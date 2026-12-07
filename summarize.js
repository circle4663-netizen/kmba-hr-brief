// 기사 원문 → KMBA 브리프 양식 요약
// 필요: Vercel 환경변수 GEMINI_API_KEY (Google AI Studio 무료 키)  ※ ANTHROPIC_API_KEY가 있으면 Claude를 대신 씀
// 보안: 관리자 페이지의 GitHub 토큰이 이 저장소에 쓰기 권한이 있는지 확인한 뒤에만 실행
const OWNER = process.env.VERCEL_GIT_REPO_OWNER || 'circle4663-netizen';
const REPO = process.env.VERCEL_GIT_REPO_SLUG || 'kmba-hr-brief';
const GEMINI_MODELS = (process.env.GEMINI_MODEL || 'gemini-3.8-flash,gemini-3.6-flash,gemini-2.5-flash').split(',').map((s) => s.trim()).filter(Boolean);
const CLAUDE_MODEL = process.env.BRIEF_MODEL || 'claude-sonnet-5-5';
const hasKey = () => !!(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY);

const json = (obj, status) => new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export async function GET() {
  return json({ ready: hasKey(), engine: process.env.GEMINI_API_KEY ? 'gemini' : (process.env.ANTHROPIC_API_KEY ? 'claude' : null) });
}

async function canWrite(token) {
  if (!token) return false;
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}`, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'kmba-hr-brief' }
  });
  if (!r.ok) return false;
  const j = await r.json();
  return !!(j.permissions && j.permissions.push);
}

// 링크만 있는 줄은 기사 본문을 가져와서 붙임 (네이버 뉴스 등)
function htmlToText(html) {
  const pick = (re) => { const m = html.match(re); return m ? m[1] : ''; };
  const title = pick(/<meta property="og:title" content="([^"]*)"/i) || pick(/<title>([\s\S]*?)<\/title>/i);
  const press = pick(/<meta property="og:article:author" content="([^"]*)"/i) || pick(/<meta name="twitter:creator" content="([^"]*)"/i);
  let body = pick(/<article[^>]*id="dic_area"[^>]*>([\s\S]*?)<\/article>/i) || pick(/<div[^>]*id="newsct_article"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) ||
    pick(/<article[^>]*>([\s\S]*?)<\/article>/i) || html;
  body = body.replace(/<(script|style|noscript|figure|figcaption)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  const dec = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  return { title: dec(title), press: dec(press), body: body.slice(0, 6000) };
}
async function expandLinks(text) {
  const lines = text.split('\n');
  const out = [];
  let fetched = 0;
  for (const line of lines) {
    const t = line.trim();
    if (/^https?:\/\/\S+$/.test(t) && fetched < 15) {
      fetched++;
      try {
        const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 8000);
        const r = await fetch(t, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KMBA-HR-Brief/1.0)', 'Accept-Language': 'ko-KR,ko' } });
        clearTimeout(timer);
        const a = htmlToText(await r.text());
        out.push(`\n[기사] ${a.title}\n[매체] ${a.press}\n[링크] ${t}\n[본문]\n${a.body}\n`);
        continue;
      } catch (e) { out.push(`\n[링크] ${t}\n(본문을 가져오지 못함)\n`); continue; }
    }
    out.push(line);
  }
  return out.join('\n');
}

export async function POST(request) {
  if (!hasKey()) return json({ error: 'no_key' }, 503);
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!(await canWrite(token))) return json({ error: 'unauthorized' }, 401);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'bad_request' }, 400); }
  const prompt = String(body.prompt || '');
  if (!prompt.trim() || prompt.length > 200000) return json({ error: 'bad_request' }, 400);
  const content = await expandLinks(prompt);
  try {
    const text = process.env.GEMINI_API_KEY ? await gemini(content) : await claude(content);
    if (!text) return json({ error: 'api', detail: '빈 응답' }, 502);
    return json({ text });
  } catch (e) {
    return json({ error: 'api', detail: e.message }, 502);
  }
}

async function gemini(content) {
  let last = '';
  for (const model of GEMINI_MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: content }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 8192 } })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
      return parts.filter((p) => p.text && !p.thought).map((p) => p.text).join('').trim();
    }
    last = (j.error && j.error.message) || ('HTTP ' + r.status);
    if (r.status !== 404 && r.status !== 400) break; // 모델 이름 문제일 때만 다음 모델로
  }
  throw new Error(last);
}

async function claude(content) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: 4000, messages: [{ role: 'user', content }] })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status));
  return (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();

}
