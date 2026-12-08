// 첫 화면(/)에 그날 브리프로 공유 미리보기 정보(OG 태그)를 넣어서 돌려줌
import { loadData, pick, dinfo, description, esc } from './_brief.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  const url = new URL(req.url);
  const origin = url.origin;
  const [html, items] = await Promise.all([
    fetch(origin + (url.searchParams.get('page') === 'v2' ? '/v2.html' : '/app.html'), { cache: 'no-store' }).then((r) => r.text()),
    loadData(origin).catch(() => [])
  ]);
  const { key, items: day } = pick(items, url.searchParams.get('d'));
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
  return new Response(out, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=60' } });
}
