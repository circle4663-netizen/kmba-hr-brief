// 공유 미리보기(카톡·슬랙 등)용 공통 도우미 — 파일명이 _로 시작해서 그 자체로는 주소가 생기지 않음
export const COLORS = {
  '채용/이직': '#0F7B6C', '근로문화': '#A15C07', 'HR 정책/제도': '#6D28D9',
  'AI·기술과 HR': '#2D5BE3', '글로벌 HR': '#BE185D', '사건/사고': '#C2410C'
};
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const DOW_EN = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export async function loadData(origin) {
  const res = await fetch(origin + '/data.js', { cache: 'no-store' });
  const txt = await res.text();
  const data = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  return data.items || [];
}

// d=1204 또는 d=2026-12-04 → 해당 날짜, 없으면 최신 날짜
export function pick(items, d) {
  const keys = [...new Set(items.map((i) => i.date))].sort();
  let key = keys[keys.length - 1];
  if (d) {
    const s = String(d).replace(/[^0-9]/g, '');
    const hit = s.length === 8 ? keys.find((k) => k.replace(/-/g, '') === s) : keys.filter((k) => k.slice(5).replace('-', '') === s.slice(-4)).pop();
    if (hit) key = hit;
  }
  return { key, items: key ? items.filter((i) => i.date === key) : [] };
}

export function dinfo(key) {
  const [y, m, d] = key.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { y, m, d, mmdd: String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0'), short: `${m}월 ${d}일 (${DOW[wd]})`, en: DOW_EN[wd],
    q: String(m).padStart(2, '0') + String(d).padStart(2, '0') };
}

// 제목을 짧게: 머리말 [..] 제거, 따옴표 정리, 길이 제한
export function shortTitle(t, max) {
  let s = t.replace(/^\[[^\]]*\]\s*/, '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  let cut = s.slice(0, max);
  const sp = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('…'), cut.lastIndexOf(','));
  if (sp > max * 0.6) cut = cut.slice(0, sp);
  return cut.replace(/[\s,…·]+$/, '') + '…';
}

export function description(items) {
  if (!items.length) return '매일 받는 HR 이슈 브리프를 날짜·카테고리·주제별로 정리했어요.';
  const parts = [];
  let len = 0;
  for (const it of items) {
    const t = it.short || shortTitle(it.title, 26);
    if (parts.length && len + t.length > 70) break;
    parts.push(t); len += t.length + 3;
  }
  const rest = items.length - parts.length;
  return parts.join(' · ') + (rest > 0 ? ` 외 ${rest}건` : '');
}

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
