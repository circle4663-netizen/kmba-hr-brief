/* KMBA PEOPLE HR Issue Brief — 공통 로직 (파싱·자동분류·표시 도우미) */
(function (root) {
  var CATS = ['채용/이직', '근로문화', 'HR 정책/제도', 'AI·기술과 HR', '글로벌 HR', '사건/사고'];

  var COLORS = {
    '채용/이직': ['#0F7B6C', '#E3F4F1'], '근로문화': ['#A15C07', '#FBF0DC'], 'HR 정책/제도': ['#6D28D9', '#F1EBFD'],
    'AI·기술과 HR': ['#2D5BE3', '#EEF2FD'], '글로벌 HR': ['#BE185D', '#FCE8F1'], '사건/사고': ['#C2410C', '#FDEDE4']
  };

  /* 카테고리 자동 분류 규칙: 제목은 가중치 3, 요약은 1. 동점이면 아래 순서가 우선 */
  var CAT_RULES = [
    ['사건/사고', ['기획감독', '감독 착수', '괴롭힘', '갑질', '사고', '산재', '사망', '중대재해', '논란', '소송', '체불', '부당해고', '징계', '폭행', '심야 호출']],
    ['HR 정책/제도', ['법제화', '입법', '법안', '개정안', '시행령', '로드맵', '고용노동부', '노동부', '정부', '국회', '특위', '정년', '최저임금', '제도', '법 개정', '동일임금', '동일가치']],
    ['AI·기술과 HR', ['AI', 'AX', '인공지능', 'HR테크', '디지털 전환', '자동화', '에이전트', '생성형', '피지컬']],
    ['근로문화', ['근로시간', '초과근무', '장시간', '주 4.5일', '4.5일제', '워라밸', '조직문화', '야근', '재택', '유연근무', '휴가', '50시간', '숨은 노동', '번아웃', '회식']],
    ['채용/이직', ['채용', '구직', '취업', '이직', '신입', '지원자', '재고용', '퇴사', '고용률', '고용 인원', '스카우트', '인재 확보', '쉬었음']],
    ['글로벌 HR', ['미국', '영국', '일본', '중국', '유럽', '독일', '프랑스', '인도', '베트남', '인도네시아', '필리핀', '해외', '글로벌', '토요타', '구글', '아마존', '메타', 'BMW', '르노']]
  ];
  var CAT_PRIORITY = ['사건/사고', 'HR 정책/제도', '근로문화', '채용/이직', 'AI·기술과 HR', '글로벌 HR'];

  /* 주제 태그 사전: [태그, 찾을 단어들] */
  var TOPIC_RULES = [
    ['정년연장', ['정년']], ['계속고용', ['재고용', '계속고용', '단계적 은퇴']], ['직장 내 괴롭힘', ['괴롭힘', '갑질']],
    ['근로감독', ['기획감독', '근로감독', '감독에 착수', '감독 착수']], ['AX 전략', ['AX', 'AI 전환']], ['AI 교육', ['AI 교육']],
    ['청년 고용', ['청년']], ['장애인 고용', ['장애인']], ['반도체', ['반도체', '소부장']], ['동일임금', ['동일임금', '동일가치']],
    ['직무급', ['직무기술서', '직무급']], ['장시간 노동', ['초과근무', '50시간', '장시간', '연장근로']], ['복리후생', ['복지', '검진', '출산장려금']],
    ['평가·보상', ['보상', '성과급', '평가']], ['공정성', ['공정성']], ['인재상', ['인재상', '인문학', '비판적 사고']],
    ['조직개편', ['조직개편', '조직을 신설', '조직 신설', '전담 조직']], ['인재 육성', ['인재 육성', '실무 교육']], ['원하청', ['하청', '협력업체', '협력사']],
    ['유학생', ['유학생']], ['인재 다양성', ['다양성']], ['인재 유지', ['인력 유지', '스카우트', '이탈 방지']], ['스킬 기반 직무', ['스킬']],
    ['노사관계', ['노조', '노총', '노란봉투법', '교섭']], ['최저임금', ['최저임금']], ['육아·돌봄', ['육아', '출산']], ['주 4.5일제', ['4.5일']],
    ['국민취업지원제도', ['국민취업지원제도']], ['커리어', ['부사장', '커리어', '경력 개발']], ['정보 공개', ['투명한 공개', '공시']],
    ['평가 방식', ['면접', '평가 방식', '서·논술형']], ['고령화', ['고령']], ['임원인사', ['임원인사']], ['근로기준법', ['근로기준법']]
  ];

  function count(text, word) { var n = 0, i = 0; while ((i = text.indexOf(word, i)) >= 0) { n++; i += word.length; } return n; }

  function classify(item) {
    var body = item.points.join(' '), best = null, bestScore = 0, scores = {};
    CAT_RULES.forEach(function (r) {
      var sc = 0;
      r[1].forEach(function (w) { sc += count(item.title, w) * 3 + count(body, w); });
      scores[r[0]] = sc;
    });
    CAT_PRIORITY.forEach(function (c) { if (scores[c] > bestScore) { bestScore = scores[c]; best = c; } });
    return best || '채용/이직';
  }

  function topicsOf(item, max) {
    var text = item.title + ' ' + item.points.join(' '), found = [];
    TOPIC_RULES.forEach(function (r) {
      var sc = 0;
      r[1].forEach(function (w) { sc += count(item.title, w) * 3 + count(text, w); });
      if (sc > 0) found.push([r[0], sc]);
    });
    found.sort(function (a, b) { return b[1] - a[1]; });
    return found.slice(0, max || 3).map(function (f) { return f[0]; });
  }

  function cleanUrl(u) {
    try {
      var url = new URL(u);
      ['lfrom', 'ntype', 'cds', 'cid', 'utm_source', 'utm_medium', 'utm_campaign'].forEach(function (p) { url.searchParams.delete(p); });
      var s = url.toString();
      return s.replace(/\?$/, '');
    } catch (e) { return u; }
  }

  /* 브리프 원문 파싱. 여러 날짜가 섞여 있어도 됨. year: 기본 연도 */
  function parse(text, year) {
    var lines = text.replace(/\r/g, '').split('\n'), out = [], date = null, cur = null, warnings = [];
    function push() { if (cur) { out.push(cur); cur = null; } }
    lines.forEach(function (raw, ln) {
      var line = raw.trim();
      if (!line) return;
      var dm = line.match(/(\d{1,2})\s*[\/.]\s*(\d{1,2}).*Issue\s*Brief/i) || line.match(/^📌\s*(\d{1,2})\s*[\/.]\s*(\d{1,2})/);
      if (dm) {
        push();
        var m = parseInt(dm[1], 10), d = parseInt(dm[2], 10);
        date = year + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
        return;
      }
      if (/^■/.test(line)) {
        push();
        cur = { date: date, title: line.replace(/^■\s*/, ''), points: [], src: '', url: '' };
        if (!date) warnings.push((ln + 1) + '번째 줄: 날짜 줄(📌 MM/DD ...)보다 기사가 먼저 나왔어요.');
        return;
      }
      if (!cur) return;
      if (/^[º°•·\-ㆍ]/.test(line)) { cur.points.push(line.replace(/^[º°•·\-ㆍ]\s*/, '')); return; }
      var sm = line.match(/^\*?\s*\(([^)]+)\)\s*\(?\s*(https?:\/\/[^\s)]+)/);
      if (sm) { cur.src = sm[1].trim(); cur.url = cleanUrl(sm[2]); return; }
      var um = line.match(/(https?:\/\/[^\s)]+)/);
      if (um) { cur.url = cleanUrl(um[1]); return; }
      if (cur.points.length) cur.points[cur.points.length - 1] += ' ' + line; else cur.title += ' ' + line;
    });
    push();
    out.forEach(function (it) {
      it.cat = classify(it);
      it.topics = topicsOf(it, 3);
      if (!it.points.length) warnings.push('“' + it.title.slice(0, 20) + '…” 요약 줄(º)이 없어요.');
      if (!it.url) warnings.push('“' + it.title.slice(0, 20) + '…” 기사 링크가 없어요.');
    });
    return { items: out, warnings: warnings };
  }

  function makeId(it) {
    var s = it.date + '|' + it.title, h = 0;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
    return it.date.replace(/-/g, '') + '-' + (h >>> 0).toString(36);
  }

  /* 날짜 표시 */
  var DOW = ['일', '월', '화', '수', '목', '금', '토'], DOW_EN = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  function dinfo(key) {
    var p = key.split('-'), y = +p[0], m = +p[1], d = +p[2], wd = new Date(y, m - 1, d).getDay();
    return { y: y, m: m, d: d, wd: wd, long: y + '년 ' + m + '월 ' + d + '일 (' + DOW[wd] + ')', full: m + '월 ' + d + '일 ' + DOW[wd] + '요일',
      stamp: y + '.' + p[1] + '.' + p[2] + ' · ' + DOW_EN[wd] };
  }

  /* 따옴표·괄호 속 짧은 표현은 줄바꿈 없이 한 덩어리로 */
  var QUOTE = /(“[^”]{1,18}”|"[^"]{1,18}"|‘[^’]{1,18}’|'[^']{1,18}'|\[[^\]]{1,22}\]|\([^)]{1,16}\))/;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nice(str) {
    return String(str).split(QUOTE).filter(Boolean).map(function (t) {
      return QUOTE.test(t) && t.length <= 24 ? '<span class="nw">' + esc(t) + '</span>' : esc(t).replace(/…/g, '…<wbr>');
    }).join('');
  }

  root.Brief = { CATS: CATS, COLORS: COLORS, parse: parse, classify: classify, topicsOf: topicsOf, makeId: makeId,
    dinfo: dinfo, DOW: DOW, nice: nice, esc: esc, cleanUrl: cleanUrl };
})(typeof window !== 'undefined' ? window : globalThis);
