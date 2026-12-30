// 첫 화면(/)에 그날 브리프로 공유 미리보기 정보(OG 태그)를 넣어서 돌려줌
import { loadData, pick, dinfo, description, esc } from './_brief.js';

export const config = { runtime: 'edge' };
const OWNER = process.env.VERCEL_GIT_REPO_OWNER || 'circle4663-netizen';
const REPO = process.env.VERCEL_GIT_REPO_SLUG || 'kmba-hr-brief';
const RAW = `https://raw.githubusercontent.com/${OWNER}/${REPO}/main`;
/* 사이트 반영(배포)이 끝나기 전이라도 저장소(GitHub)에 막 올라간 브리프로 미리보기를 만들기 위해 */
async function loadRaw() {
  const txt = await fetch(RAW + '/data.js?t=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''));
  if (!txt) return [];
  const data = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  return data.items || [];
}

export default async function handler(req) {
  const url = new URL(req.url);
  const origin = url.origin;
  const [html, items] = await Promise.all([
    fetch(origin + (url.searchParams.get('page') === 'v2' ? '/v2.html' : '/app.html'), { cache: 'no-store' }).then((r) => r.text()),
    loadData(origin).catch(() => [])
  ]);
  const want = (url.searchParams.get('d') || '').replace(/[^0-9]/g, '');
  let { key, items: day } = pick(items, want);
  let fresh = false;
  /* 요청한 날짜가 아직 사이트에 없으면(방금 올려서 배포 중) → 저장소에서 바로 읽음 */
  if (want && key && key.replace(/-/g, '').slice(-want.length) !== want) {
    const rawItems = await loadRaw().catch(() => []);
    const p2 = pick(rawItems, want);
    if (p2.key && p2.key.replace(/-/g, '').slice(-want.length) === want) { key = p2.key; day = p2.items; fresh = true; }
  }
  const di = key ? dinfo(key) : null;
  const title = 'KMBA PEOPLE HR Issue Brief' + (di ? ' · ' + di.short : '');
  const desc = description(day);
  // 내용이 바뀌면 주소도 바뀌게(카톡이 예전 이미지를 계속 쓰지 않도록): 제목·짧은 제목·카테고리로 만든 짧은 값
  let hv = 0; const sig = day.map((i) => (i.short || '') + '|' + i.title + '|' + i.cat).join('#') + '|og2';
  for (let k = 0; k < sig.length; k++) hv = ((hv << 5) - hv + sig.charCodeAt(k)) | 0;
  const v = key ? key.replace(/-/g, '') + '-' + (hv >>> 0).toString(36) : 'none';
  let img = '';
  if (key) {
    const png = `/og/${key.replace(/-/g, '')}.png`;
    const ok = await fetch(origin + png, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok).catch(() => false);
    if (ok) img = `${origin}${png}?v=${v}`;
    else {
      const rawOk = await fetch(RAW + png + '?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok).catch(() => false);
      if (rawOk) { img = `${RAW}${png}?v=${v}`; fresh = true; }
    }
  }
  const meta = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="KMBA PEOPLE HR Issue Brief">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    img ? `<meta property="og:image" content="${esc(img)}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">` : '',
    `<meta property="og:url" content="${esc(origin + (url.searchParams.get('page') === 'v2' ? '/v2' : '/') + (di ? '?d=' + di.q : ''))}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="description" content="${esc(desc)}">`
  ].filter(Boolean).join('\n');
  const out = html
    .replace(/<meta (property="og:[^"]+"|name="twitter:[^"]+"|name="description")[^>]*>\n?/g, '')
    .replace('</head>', meta + '\n</head>');
  return new Response(out, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': fresh ? 'no-store' : 'public, max-age=0, s-maxage=60' } });
}
