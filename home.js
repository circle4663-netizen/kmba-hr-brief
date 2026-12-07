// 첫 화면(/)에 그날 브리프로 공유 미리보기 정보(OG 태그)를 넣어서 돌려줌
import { loadData, pick, dinfo, description, esc } from './_brief.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  const url = new URL(req.url);
  const origin = url.origin;
  const [html, items] = await Promise.all([
    fetch(origin + '/app.html', { cache: 'no-store' }).then((r) => r.text()),
    loadData(origin).catch(() => [])
  ]);
  const { key, items: day } = pick(items, url.searchParams.get('d'));
  const di = key ? dinfo(key) : null;
  const title = 'KMBA PEOPLE HR Issue Brief' + (di ? ' · ' + di.short : '');
  const desc = description(day);
  const v = key ? key.replace(/-/g, '') + '-' + day.length : 'none';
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
    `<meta property="og:url" content="${esc(origin + '/' + (di ? '?d=' + di.q : ''))}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="description" content="${esc(desc)}">`
  ].filter(Boolean).join('\n');
  const out = html
    .replace(/<meta (property="og:[^"]+"|name="twitter:[^"]+"|name="description")[^>]*>\n?/g, '')
    .replace('</head>', meta + '\n</head>');
  return new Response(out, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=60' } });
}
