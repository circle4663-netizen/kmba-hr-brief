// 연관 기사 링크의 헤드라인·요지 가져오기 — /api/meta?url=...
// 관리자 페이지에서만 씀: GitHub 토큰이 이 저장소에 쓰기 권한이 있는지 확인한 뒤 실행 (아무나 쓰는 프록시가 되지 않게)
const OWNER = process.env.VERCEL_GIT_REPO_OWNER || 'circle4663-netizen';
const REPO = process.env.VERCEL_GIT_REPO_SLUG || 'kmba-hr-brief';
const json = (obj, status) => new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function canWrite(token) {
  if (!token) return false;
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}`, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'kmba-hr-brief' } });
  if (!r.ok) return false;
  const j = await r.json();
  return !!(j.permissions && j.permissions.push);
}
const dec = (s) => String(s || '').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();
function meta(html, prop) {
  const re = new RegExp('<meta[^>]+(?:property|name)=["\']' + prop + '["\'][^>]*content=["\']([^"\']*)["\']', 'i');
  const re2 = new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + prop + '["\']', 'i');
  const m = html.match(re) || html.match(re2);
  return m ? dec(m[1]) : '';
}

export async function GET(request) {
  const url = new URL(request.url).searchParams.get('url') || '';
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!/^https?:\/\/[^\s]+$/.test(url)) return json({ error: 'bad_url' }, 400);
  if (!(await canWrite(token))) return json({ error: 'unauthorized' }, 401);
  try {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(url, { signal: ctl.signal, redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KMBA-HR-Brief/1.0)', 'Accept-Language': 'ko-KR,ko' } });
    clearTimeout(timer);
    const html = (await r.text()).slice(0, 400000);
    const title = meta(html, 'og:title') || dec((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]);
    const lead = meta(html, 'og:description') || meta(html, 'description');
    const press = meta(html, 'og:article:author') || meta(html, 'twitter:creator') || meta(html, 'og:site_name');
    return json({ title, lead, press });
  } catch (e) {
    return json({ error: 'fetch_failed' }, 502);
  }
}
