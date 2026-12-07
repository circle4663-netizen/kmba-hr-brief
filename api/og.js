// 카톡 미리보기 이미지(1200×630) — /api/og?d=1204
import { ImageResponse } from '@vercel/og';
import { COLORS, loadData, pick, dinfo, shortTitle } from './_brief.js';


const CRIMSON = '#8B0029';
const h = (type, style, children) => ({ type, props: { style, children } });

async function googleFont(weight, text) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
  const m = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
  if (!m) throw new Error('font');
  return (await fetch(m[1])).arrayBuffer();
}

export function card(key, items) {
  const di = key ? dinfo(key) : null;
  const shown = items.slice(0, 6);
  const rest = items.length - shown.length;
  const rowH = shown.length > 4 ? 84 : 104;
  const logo = h('div', { display: 'flex', alignItems: 'center', gap: 10 }, [
    h('div', { width: 8, height: 30, background: '#FFFFFF' }, ''),
    h('div', { display: 'flex', fontSize: 21, fontWeight: 900, color: '#FFFFFF' }, [
      h('span', {}, 'KMBA PEOPLE'), h('span', { fontWeight: 700, color: '#F2C9D3', marginLeft: 6 }, 'HR Issue Brief')])
  ]);
  const left = h('div', { width: 380, height: '100%', background: CRIMSON, color: '#FFFFFF', padding: '48px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }, [
    logo,
    h('div', { display: 'flex', flexDirection: 'column' }, [
      h('div', { fontSize: 24, fontWeight: 700, color: '#F2C9D3' }, di ? `${di.y} · ${di.en}` : 'DAILY BRIEF'),
      h('div', { fontSize: 96, fontWeight: 900, lineHeight: 1, marginTop: 6 }, di ? di.mmdd : '—'),
      h('div', { fontSize: 28, fontWeight: 700, marginTop: 20 }, `오늘의 HR 소식 ${items.length}건`),
      rest > 0 ? h('div', { fontSize: 20, fontWeight: 700, color: '#F2C9D3', marginTop: 8 }, `상위 6건 · 외 ${rest}건`) : null
    ].filter(Boolean))
  ]);
  const rows = shown.map((it, i) => h('div', { display: 'flex', alignItems: 'center', height: rowH, borderTop: i ? '1px solid #ECE6E7' : '0px solid #FFFFFF' }, [
    h('div', { width: 48, fontSize: 26, fontWeight: 900, color: CRIMSON }, String(i + 1).padStart(2, '0')),
    h('div', { display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }, [
      h('div', { display: 'flex' }, [h('div', { fontSize: 15, fontWeight: 700, color: '#FFFFFF', background: COLORS[it.cat] || CRIMSON, padding: '2px 8px' }, it.cat)]),
      h('div', { fontSize: 23, fontWeight: 700, color: '#16181D', marginTop: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, shortTitle(it.title, 30))
    ])
  ]));
  const right = h('div', { flex: 1, height: '100%', padding: '30px 48px', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#FFFFFF' },
    rows.length ? rows : [h('div', { fontSize: 28, color: '#5B6270' }, '아직 올라온 브리프가 없어요.')]);
  return h('div', { width: 1200, height: 630, display: 'flex', fontFamily: 'Noto Sans KR', background: '#FFFFFF' }, [left, right]);
}

function collectText(node, out) {
  if (node == null) return out;
  if (typeof node === 'string') return out + node;
  const c = node.props && node.props.children;
  if (Array.isArray(c)) return c.reduce((o, n) => collectText(n, o), out);
  return collectText(c, out);
}

export async function GET(req) {
  const url = new URL(req.url);
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || url.host;
  const origin = host ? proto + '://' + host : url.origin;
  try {
  const { key, items } = pick(await loadData(origin), url.searchParams.get('d'));
  const el = card(key, items);
  const text = collectText(el, '') + '0123456789·…';
  const [w700, w900] = await Promise.all([googleFont(700, text), googleFont(900, text)]);
  return new ImageResponse(el, {
    width: 1200, height: 630,
    fonts: [{ name: 'Noto Sans KR', data: w700, weight: 700, style: 'normal' }, { name: 'Noto Sans KR', data: w900, weight: 900, style: 'normal' }],
    headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' }
  });
  } catch (e) {
    return new Response('미리보기 이미지를 만들지 못했어요: ' + (e && e.message), { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
}
