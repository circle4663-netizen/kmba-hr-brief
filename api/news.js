// 후보 기사 가져오기 — 구글 뉴스 RSS (가입·키 없이 무료)
//   GET /api/news?q=노조&q=성과급&date=2026-12-10   → 그날 기사 목록
//   GET /api/news?body=<기사 주소>                  → 원문 주소와 본문 텍스트
// 관리자 페이지에서만 씀: GitHub 토큰이 이 저장소에 쓰기 권한이 있는지 확인한 뒤 실행 (아무나 쓰는 프록시가 되지 않게)
const OWNER = process.env.VERCEL_GIT_REPO_OWNER || 'circle4663-netizen';
const REPO = process.env.VERCEL_GIT_REPO_SLUG || 'kmba-hr-brief';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const json = (obj, status) => new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function canWrite(token) {
  if (!token) return false;
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}`, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'kmba-hr-brief' } });
  if (!r.ok) return false;
  const j = await r.json();
  return !!(j.permissions && j.permissions.push);
}
const dec = (s) => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&quot;/g, '"').replace(/&#39;|&apos;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
async function get(url, opt) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), (opt && opt.timeout) || 8000);
  try { return await fetch(url, Object.assign({ redirect: 'follow', signal: ctl.signal, headers: { 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9' } }, opt || {})); }
  finally { clearTimeout(t); }
}
function shift(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }

/* 구글 뉴스 RSS 한 검색어 */
async function search(q, date) {
  const query = date ? `${q} after:${shift(date, -1)} before:${shift(date, 1)}` : `${q} when:1d`;
  const r = await get('https://news.google.com/rss/search?q=' + encodeURIComponent(query) + '&hl=ko&gl=KR&ceid=KR:ko');
  if (!r.ok) return [];
  const xml = await r.text(), out = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const x = m[1], tag = (n) => { const k = x.match(new RegExp('<' + n + '[^>]*>([\\s\\S]*?)</' + n + '>')); return k ? dec(k[1]) : ''; };
    const src = tag('source'); let title = tag('title');
    if (src && title.endsWith(' - ' + src)) title = title.slice(0, -(src.length + 3));
    const pub = tag('pubDate');
    out.push({ title, src, url: tag('link'), pub: pub ? new Date(pub).toISOString() : '' });
  }
  return out;
}

/* 구글 뉴스 주소 → 언론사 원문 주소 (구글이 바꾸면 실패할 수 있음 → 그때는 구글 주소 그대로) */
async function resolveGoogle(url) {
  const id = (url.match(/\/(?:rss\/)?articles\/([^?/#]+)/) || [])[1];
  if (!id) return url;
  try {
    const page = await (await get('https://news.google.com/rss/articles/' + id)).text();
    const sg = (page.match(/data-n-a-sg="([^"]+)"/) || [])[1], ts = (page.match(/data-n-a-ts="([^"]+)"/) || [])[1];
    if (!sg || !ts) return url;
    const inner = `["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],"${id}",${ts},"${sg}"]`;
    const body = 'f.req=' + encodeURIComponent(JSON.stringify([[['Fbv4je', inner, null, 'generic']]]));
    const r = await get('https://news.google.com/_/DotsSplashUi/data/batchexecute', { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'User-Agent': UA } });
    const text = await r.text(), part = text.split('\n\n')[1];
    const arr = JSON.parse(part); const real = JSON.parse(arr[0][2])[1];
    return /^https?:\/\//.test(real) ? real : url;
  } catch (e) { return url; }
}
/* 본문 뽑기: 네이버 뉴스 본문 → <article> → 긴 <p> 문단 → og:description */
function bodyText(html) {
  const strip = (s) => dec(s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '));
  let m = html.match(/id="dic_area"[^>]*>([\s\S]*?)<\/article>/i) || html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  let text = m ? strip(m[1]) : '';
  if (text.length < 200) {
    const ps = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((x) => strip(x[1])).filter((t) => t.length >= 40);
    if (ps.join(' ').length > text.length) text = ps.join(' ');
  }
  if (text.length < 80) { const d = html.match(/<meta[^>]+property=["']og:description["'][^>]*content=["']([^"']*)["']/i); if (d) text = dec(d[1]); }
  return text.slice(0, 3500);
}

export async function GET(request) {
  const u = new URL(request.url);
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!(await canWrite(token))) return json({ error: 'unauthorized' }, 401);

  const bodyUrl = u.searchParams.get('body');
  if (bodyUrl) {
    if (!/^https?:\/\/[^\s]+$/.test(bodyUrl)) return json({ error: 'bad_url' }, 400);
    const real = /news\.google\.com/.test(bodyUrl) ? await resolveGoogle(bodyUrl) : bodyUrl;
    try {
      const r = await get(real, { timeout: 9000 });
      const html = (await r.text()).slice(0, 800000);
      return json({ url: r.url || real, text: bodyText(html) });
    } catch (e) { return json({ url: real, text: '', error: 'fetch_failed' }); }
  }

  const qs = u.searchParams.getAll('q').map((s) => s.trim()).filter(Boolean).slice(0, 24);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get('date') || '') ? u.searchParams.get('date') : '';
  if (!qs.length) return json({ error: 'no_query' }, 400);
  const res = await Promise.all(qs.map((q) => search(q, date).catch(() => [])));
  const map = new Map();
  res.forEach((list, i) => list.forEach((it) => {
    const k = it.title.replace(/\s+/g, '') + '|' + it.src;
    if (!map.has(k)) map.set(k, Object.assign(it, { q: [] }));
    if (map.get(k).q.indexOf(qs[i]) < 0) map.get(k).q.push(qs[i]);
  }));
  return json({ date, queries: qs, total: res.reduce((a, l) => a + l.length, 0), items: [...map.values()] });
}
