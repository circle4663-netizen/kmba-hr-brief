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
      var line = raw.replace(/\*\*/g, '').replace(/^#+\s*/, '').replace(/^```.*$/, '').trim();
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
        cur = { date: date, title: line.replace(/^■\s*/, ''), points: [], src: '', url: '', related: [] };
        if (!date) warnings.push((ln + 1) + '번째 줄: 날짜 줄(📌 MM/DD ...)보다 기사가 먼저 나왔어요.');
        return;
      }
      if (!cur) return;
      var im = line.match(/^이슈\s*[:：]\s*(.+)$/);
      if (im && !cur.points.length) { cur.issueName = im[1].trim(); return; }
      if (/^[º°•·\-ㆍ]/.test(line)) { cur.points.push(line.replace(/^[º°•·\-ㆍ]\s*/, '')); return; }
      /* 추가 매체 줄:  * 매일경제 : https://… [기사]  (콜론 형식) → 연관 기사 */
      var am = line.match(/^\*\s*([^:：()\s][^:：()]*?)\s*[:：]\s*\(?\s*(https?:\/\/[^\s)]+)/);
      if (am) {
        var as = am[1].trim(), au = cleanUrl(am[2]);
        if (!cur.url) { cur.src = as; cur.url = au; }
        else if (au !== cur.url && !cur.related.some(function (r) { return r.url === au; })) cur.related.push({ src: as, url: au });
        return;
      }
      var sm = line.match(/^\*?\s*\(([^)]+)\)\s*\(?\s*(https?:\/\/[^\s)]+)/);
      if (sm) {
        var s1 = sm[1].trim(), u1 = cleanUrl(sm[2]);
        if (!cur.url) { cur.src = s1; cur.url = u1; }
        else if (u1 !== cur.url && !cur.related.some(function (r) { return r.url === u1; })) cur.related.push({ src: s1, url: u1 }); /* 출처 줄이 여러 개 → 같은 내용 다른 매체 */
        return;
      }
      var um = line.match(/(https?:\/\/[^\s)]+)/);
      if (um) { var u2 = cleanUrl(um[1]); if (!cur.url) cur.url = u2; else if (u2 !== cur.url) cur.related.push({ src: '', url: u2 }); return; }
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

  /* 비슷한 기사 찾기: 제목·첫 요약의 글자 2개 묶음(bigram) 겹침 정도 */
  function grams(t) {
    var s = String(t || '').replace(/^\[[^\]]*\]/, '').replace(/[^0-9A-Za-z가-힣]/g, '').toLowerCase(), m = {};
    for (var i = 0; i < s.length - 1; i++) m[s.substr(i, 2)] = 1;
    return m;
  }
  function jac(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b), inter = 0;
    if (!ka.length || !kb.length) return 0;
    ka.forEach(function (k) { if (b[k]) inter++; });
    return inter / (ka.length + kb.length - inter);
  }
  function similarity(x, y) {
    var t = jac(grams(x.title), grams(y.title));
    var p = jac(grams((x.points || []).join(' ')), grams((y.points || []).join(' ')));
    return Math.max(t, p * 1.1, (t + p) / 2 + 0.05);
  }
  function findSimilar(item, pool, min) {
    var best = null, bs = 0;
    pool.forEach(function (o) { if (o === item || o.id === item.id) return; var sc = similarity(item, o); if (sc > bs) { bs = sc; best = o; } });
    return bs >= (min || 0.22) ? { item: best, score: bs } : null;
  }
  function addRelated(target, src) {
    target.related = target.related || [];
    [{ src: src.src, url: src.url }].concat(src.related || []).forEach(function (r) {
      if (!r.url || r.url === target.url || target.related.some(function (x) { return x.url === r.url; })) return;
      target.related.push({ src: r.src || '', url: r.url });
    });
    return target;
  }

  /* 카톡 발송용: AI가 붙인 #이슈 줄은 빼고 원래 브리프 양식만 남김 */
  function stripIssue(text) { return String(text).split('\n').filter(function (l) { return !/^\s*#?\s*이슈\s*[:：]/.test(l); }).join('\n'); }
  /* 화면용: 같은 issue 키끼리 묶음(목록 순서 유지) */
  function groupItems(list) {
    var out = [], at = {};
    list.forEach(function (it) {
      var k = it.issue;
      if (k && at[k] != null) { out[at[k]].push(it); return; }
      if (k) at[k] = out.length;
      out.push([it]);
    });
    return out;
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

  /* 기사 원문 → 브리프 양식 요약 지시문 (관리자 페이지 '원문으로 만들기'에서 사용) */
  function buildPrompt(mmdd, articles) {
    return [
      '[제목 양식] 📌' + mmdd + ' KMBA PEOPLE HR Issue Brief',
      '오늘자 hr 이슈브리핑에 나갈 기사들이야.',
      '',
      '중요도/시의성/관련성 기준으로 나열해주고 아래 양식으로 정리해줘',
      '요약할 때는 기사내용을 최대한 그대로 인용해서 요약해줘 서술형개조식으로',
      '중복된 기사가 있을 경우 내용이 더 충실하고 최신것으로 하나만 선택',
      '내용이 다르다면 두개다 채택 해줘',
      '',
      '[양식]',
      '■기사 헤드라인',
      'º 세줄요약',
      'º 세줄요약',
      'º 세줄요약',
      '*(출처신문명) 링크 [기사]',
      '',
      '[지켜야 할 것]',
      '- 첫 줄은 정확히 "📌' + mmdd + ' KMBA PEOPLE HR Issue Brief" 로 쓰고, 그 아래에 기사들을 양식대로 이어서 써줘.',
      '- 인사말, 설명, 마크다운(**, #, 코드블록)은 쓰지 말고 양식 텍스트만 출력해줘.',
      '- 헤드라인은 기사 원래 제목을 그대로 써줘.',
      '- 요약은 기사마다 정확히 3줄, 각 줄은 "º "로 시작하고 "~함", "~임", "~됨" 같은 개조식으로 끝내줘.',
      '- 출처 줄은 *(신문명) (https://링크) [기사] 형식으로 쓰고, 신문명과 링크는 원문에 있는 것만 써줘. 링크를 모르면 (링크 없음)이라고 써줘.',
      '- 기사와 기사 사이는 빈 줄 하나로 구분해줘.',
      '- HR 담당자에게 중요한 순서로 나열해줘.',
      '- 같은 이슈를 여러 매체가 다뤘으면 합치지 말고 매체(기사)마다 각각 헤드라인·세줄요약·출처를 따로 정리해줘. 같은 매체의 같은 기사가 두 번 들어온 경우만 하나로 남겨줘.',
      '- 같은 이슈를 다룬 기사가 2개 이상이면, 그 기사들의 헤드라인 바로 다음 줄에 "#이슈: 이슈 이름"을 똑같이 적어줘. 이슈 이름은 10~20자로 짧게. 혼자인 기사에는 이 줄을 쓰지 마.',
      '  예) ■직원 400명 심야 호출…"긴급성 없다면 직장 괴롭힘"',
      '      #이슈: DL그룹 심야 호출 논란',
      '      º 세줄요약 …',
      '',
      '[기사 원문]',
      articles.trim()
    ].join('\n');
  }

  /* 링크만 붙은 연관 기사를 매체별로 요약해 달라는 요청문 */
  function relPrompt(it, rels, issueName) {
    var md = String(it.date || '').slice(5, 7) + '/' + String(it.date || '').slice(8, 10);
    return [
      '아래 링크의 기사들을 각각 읽고, 기사마다 따로 아래 양식으로 정리해줘. 같은 이슈를 다룬 기사들이라 매체별 헤드라인·핵심 메시지 차이가 드러나게 요약해줘.',
      '요약할 때는 기사내용을 최대한 그대로 인용해서 요약해줘 서술형개조식으로',
      '',
      '[양식]',
      '■기사 헤드라인',
      '#이슈: ' + issueName,
      'º 세줄요약',
      'º 세줄요약',
      'º 세줄요약',
      '*(출처신문명) 링크 [기사]',
      '',
      '[지켜야 할 것]',
      '- 첫 줄은 정확히 "📌' + md + ' KMBA PEOPLE HR Issue Brief" 로 써줘.',
      '- 인사말, 설명, 마크다운(**, #제목, 코드블록)은 쓰지 말고 양식 텍스트만 출력해줘.',
      '- 헤드라인은 기사 원래 제목을 그대로, 헤드라인 바로 다음 줄에 "#이슈: ' + issueName + '"을 꼭 똑같이 적어줘.',
      '- 요약은 기사마다 정확히 3줄, 각 줄은 "º "로 시작하고 "~함", "~임", "~됨" 같은 개조식으로 끝내줘.',
      '- 출처 줄의 신문명과 링크는 아래 목록 그대로 써줘. 기사 사이는 빈 줄 하나.',
      '- 링크를 열 수 없는 기사는 내용을 지어내지 말고, 그 기사 자리에 "원문 확인 불가: 매체명"이라고만 적어줘.',
      '',
      '[참고: 이미 정리된 대표 기사]',
      '■' + it.title, it.points.map(function (p) { return 'º ' + p; }).join('\n'), '*(' + (it.src || '') + ') ' + (it.url || ''),
      '',
      '[요약할 기사 링크] (링크 아래에 기사 본문을 붙여 넣으면 그 본문으로 요약해줘)',
      rels.map(function (r) { return '*(' + (r.src || '매체') + ') ' + r.url + '\n(여기에 본문 붙여 넣기 — 선택)'; }).join('\n\n')
    ].join('\n');
  }

  /* 카톡 미리보기 이미지(1200×630, A안) — 관리자 페이지에서 캔버스로 그려 PNG로 올림 */
  function fit(ctx, text, max) {
    if (ctx.measureText(text).width <= max) return text;
    var s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > max) s = s.slice(0, -1);
    return s.replace(/[\s,·…]+$/, '') + '…';
  }
  /* 썸네일용 짧은 제목: 직접 적은 짧은 제목(it.short) → 원래 제목 → '…' 앞/뒤 구절 → 그래도 길면 끝을 줄임 */
  function shortHead(it, fits, firstOnly) {
    if (it.short) return it.short;
    var t = String(it.title || '').replace(/^\[[^\]]*\]\s*/, '').trim();
    if (fits(t)) return t;
    var parts = t.split(/\s*(?:…|\.\.\.|⋯)\s*/).map(function (p) { return p.trim(); }).filter(function (p) { return p.replace(/["“”'‘’]/g, '').length >= 6; });
    if (parts.length > 1) {
      for (var i = 0; i < (firstOnly ? 1 : parts.length); i++) { var p = parts[i]; var q = p; if ((p.match(/["“”]/g) || []).length % 2) q = /^["“”]/.test(p) ? p.slice(1) : /["“”]$/.test(p) ? p.slice(0, -1) : p + '"'; if (fits(q)) return q; }
    }
    return null;
  }
  function shortLen(it) { return shortHead(it, function (s) { return s.length <= 23; }, true) || shortHead(it, function (s) { return s.length <= 30; }) || ''; }
  function drawCard(canvas, key, items, list) {
    list = list || cats(null);
    var W = 1200, H = 630, CR = '#8B0029', F = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    canvas.width = W; canvas.height = H;
    var c = canvas.getContext('2d'), di = dinfo(key), shown = items.slice(0, 6), rest = items.length - shown.length;
    var DOW_EN2 = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
    c.fillStyle = CR; c.fillRect(0, 0, 380, H);
    c.textBaseline = 'alphabetic';
    // 로고
    c.fillStyle = '#FFFFFF'; c.fillRect(40, 46, 6, 30);
    c.font = '900 21px ' + F; c.fillText('KMBA PEOPLE', 58, 69);
    var lw = c.measureText('KMBA PEOPLE ').width;
    c.fillStyle = '#F2C9D3'; c.font = '700 21px ' + F; c.fillText('HR Issue Brief', 58 + lw, 69);
    // 날짜
    c.fillStyle = '#F2C9D3'; c.font = '700 24px ' + F; c.fillText(di.y + ' · ' + DOW_EN2[di.wd], 40, rest > 0 ? 404 : 420);
    c.fillStyle = '#FFFFFF'; c.font = '900 96px ' + F;
    c.fillText(('0' + di.m).slice(-2) + '.' + ('0' + di.d).slice(-2), 36, rest > 0 ? 500 : 516);
    c.font = '700 28px ' + F; c.fillText('오늘의 HR 소식 ' + items.length + '건', 40, rest > 0 ? 556 : 572);
    if (rest > 0) { c.fillStyle = '#F2C9D3'; c.font = '700 20px ' + F; c.fillText('상위 6건 · 외 ' + rest + '건', 40, 590); }
    // 기사 목록
    var x0 = 428, maxW = W - x0 - 48, rowH = shown.length > 4 ? 84 : 104, y0 = Math.round((H - shown.length * rowH) / 2);
    shown.forEach(function (it, i) {
      var y = y0 + i * rowH, mid = y + rowH / 2;
      if (i) { c.fillStyle = '#ECE6E7'; c.fillRect(x0, y, maxW, 1); }
      c.fillStyle = CR; c.font = '900 26px ' + F; c.fillText(('0' + (i + 1)).slice(-2), x0, mid + 9);
      var x1 = x0 + 48, ct = catOf(list, it.cat), col = ct.color;
      c.font = '700 15px ' + F; var cw = c.measureText(ct.name).width + 16;
      c.fillStyle = col; c.fillRect(x1, mid - 30, cw, 23);
      c.fillStyle = '#FFFFFF'; c.fillText(ct.name, x1 + 8, mid - 13);
      c.fillStyle = '#16181D'; c.font = '700 25px ' + F;
      /* 카톡 썸네일은 작게 보이니 한눈에 읽히도록 짧은 구절 우선(약 22자 폭) */
      var lim = maxW - 48, soft = Math.min(lim, 560), sh = shortHead(it, function (s) { return c.measureText(s).width <= soft; }, true) || shortHead(it, function (s) { return c.measureText(s).width <= lim; });
      c.fillText(fit(c, sh || it.title.replace(/^\[[^\]]*\]\s*/, ''), lim), x1, mid + 22);
    });
    if (!shown.length) { c.fillStyle = '#5B6270'; c.font = '700 28px ' + F; c.fillText('아직 올라온 브리프가 없어요.', x0, H / 2); }
    return canvas;
  }

  /* ---------- 카테고리 설정 (data.js의 categories) ----------
     id: 내부 이름(기사에 저장, 자동 분류 규칙과 연결 — 바꾸지 않음)
     name: 화면에 보이는 이름, color: 색  */
  function soft(hex) {
    var h = String(hex || '#8B0029').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255, k = 0.88;
    var mix = function (v) { return Math.round(v + (255 - v) * k); };
    return '#' + [mix(r), mix(g), mix(b)].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  function cats(data) {
    var list = data && data.categories && data.categories.length ? data.categories : CATS.map(function (id) { return { id: id, name: id, color: COLORS[id][0] }; });
    return list.map(function (c) { var col = c.color || (COLORS[c.id] || ['#5B6270'])[0]; return { id: c.id, name: c.name || c.id, color: col, soft: soft(col) }; });
  }
  function catOf(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return { id: id, name: id, color: '#5B6270', soft: '#EEF0F3' };
  }

  /* ---------- GitHub 자동 반영 (관리자 브라우저에서만) ---------- */
  var GKEY = 'kmba-brief-gh';
  function ghCfg() { try { return JSON.parse(localStorage.getItem(GKEY) || 'null'); } catch (e) { return null; } }
  function ghOn() { var g = ghCfg(); return !!(g && g.token && g.owner && g.repo); }
  function b64enc(str) { var bytes = new TextEncoder().encode(str), bin = ''; for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); }
  function b64dec(b64) { var bin = atob(b64.replace(/\s/g, '')), bytes = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new TextDecoder().decode(bytes); }
  function ghApi(path, opt) {
    var g = ghCfg(); opt = opt || {};
    return fetch('https://api.github.com/repos/' + encodeURIComponent(g.owner) + '/' + encodeURIComponent(g.repo) + path, {
      method: opt.method || 'GET', cache: 'no-store',
      headers: { 'Authorization': 'Bearer ' + g.token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.message || ('HTTP ' + r.status)); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  function ghErr(e) {
    if (e.status === 401) return '토큰이 올바르지 않거나 만료됐어요. 관리자 페이지 0단계에서 토큰을 다시 넣어 주세요.';
    if (e.status === 403) return '토큰에 쓰기 권한이 없어요. Contents 권한을 Read and write로 만들었는지 확인해 주세요.';
    if (e.status === 404) return '저장소나 파일을 찾지 못했어요. 계정·저장소 이름을 확인해 주세요.';
    if (e.status === 409) return '그사이 다른 곳에서 파일이 바뀌었어요. 한 번 더 시도해 주세요.';
    return 'GitHub 연결 중 문제가 생겼어요: ' + esc(e.message);
  }
  function parseDataJs(text) { var d = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); if (!d.items) throw new Error('items 없음'); return d; }
  function branch() { return (ghCfg() || {}).branch || 'main'; }
  function fetchRemote() {
    return ghApi('/contents/data.js?ref=' + encodeURIComponent(branch())).then(function (j) { return { sha: j.sha, data: parseDataJs(b64dec(j.content)) }; });
  }
  function byDate(d) { var m = {}; d.items.forEach(function (i) { (m[i.date] = m[i.date] || []).push(i); }); return m; }
  function changedDates(before, after) {
    var a = byDate(before), b = byDate(after), keys = {}, out = [];
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) { keys[k] = 1; });
    var catsChanged = JSON.stringify(before.categories || null) !== JSON.stringify(after.categories || null);
    Object.keys(keys).forEach(function (k) { if (catsChanged || JSON.stringify(a[k] || []) !== JSON.stringify(b[k] || [])) out.push(k); });
    return out;
  }
  function pngBase64(key, items, list) {
    var ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 24px "Noto Sans KR"'), document.fonts.load('700 24px "Noto Sans KR"')]).catch(function () {}) : Promise.resolve();
    return ready.then(function () { return drawCard(document.createElement('canvas'), key, items, list).toDataURL('image/png').split(',')[1]; });
  }
  /* 여러 파일을 커밋 1개로 올림 (Vercel 무료 플랜은 하루 배포 100회 제한 — 파일마다 커밋하면 금방 넘침) */
  function commitFiles(files, message) {
    var br = encodeURIComponent(branch()), head;
    return ghApi('/git/ref/heads/' + br).then(function (ref) {
      head = ref.object.sha;
      return ghApi('/git/commits/' + head);
    }).then(function (cm) {
      return files.reduce(function (p, f) {
        return p.then(function (acc) {
          return ghApi('/git/blobs', { method: 'POST', body: { content: f.b64, encoding: 'base64' } }).then(function (b) { acc.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha }); return acc; });
        });
      }, Promise.resolve([])).then(function (tree) {
        return ghApi('/git/trees', { method: 'POST', body: { base_tree: cm.tree.sha, tree: tree } });
      });
    }).then(function (t) {
      return ghApi('/git/commits', { method: 'POST', body: { message: message, tree: t.sha, parents: [head] } });
    }).then(function (c) {
      return ghApi('/git/refs/heads/' + br, { method: 'PATCH', body: { sha: c.sha } }).catch(function (e) { if (e.status === 422) e.status = 409; throw e; });
    });
  }
  function ogFiles(dates, data) {
    var g = byDate(data), list = cats(data);
    return dates.filter(function (k) { return g[k] && g[k].length; }).reduce(function (p, k) {
      return p.then(function (acc) { return pngBase64(k, g[k], list).then(function (b64) { acc.push({ path: 'og/' + k.replace(/-/g, '') + '.png', b64: b64 }); return acc; }); });
    }, Promise.resolve([]));
  }
  function updateOg(dates, data) {
    return ogFiles(dates, data).then(function (files) { if (files.length) return commitFiles(files, '카톡 미리보기 이미지 ' + files.length + '개 다시 만들기'); });
  }
  /* 항상 최신본을 받아 그 위에 변경을 적용해 올림 (data.js + 미리보기 이미지를 커밋 1개로) → { res, data, ogError } */
  function publish(mutate, label) {
    return fetchRemote().then(function (r) {
      var before = JSON.parse(JSON.stringify(r.data)), next = mutate(JSON.parse(JSON.stringify(r.data)));
      var d = new Date(); next.updated = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      next.items.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
      var body = '/* KMBA PEOPLE HR Issue Brief 데이터 — 관리자 페이지에서 자동 생성 */\nwindow.BRIEF_DATA = ' + JSON.stringify(next, null, 1) + ';\n';
      var dataFile = { path: 'data.js', b64: b64enc(body) }, ogErr = null;
      return ogFiles(changedDates(before, next), next).catch(function (e) { ogErr = e; return []; })
        .then(function (pngs) { return commitFiles([dataFile].concat(pngs), label); })
        .then(function (res) { return { res: res, data: next, ogError: ogErr }; });
    });
  }
  var GH = { KEY: GKEY, cfg: ghCfg, on: ghOn, api: ghApi, err: ghErr, fetchRemote: fetchRemote, publish: publish, updateOg: updateOg, byDate: byDate, parseDataJs: parseDataJs };

  /* ---------- 후보 기사 추천: 지금까지 고른 기사로 키워드를 배우고 점수 매기기 ---------- */
  /* 주제별 검색어 — 한 단어(보상·평가·청년·보안 등)는 엉뚱한 기사를 너무 많이 끌어와서 HR 맥락이 붙은 말로 찾음 */
  var NEWS_Q = {
    '평가·보상': ['성과급', '인사평가', '연봉 인상'], '근로감독': ['근로감독', '노동부 감독'], '노사관계': ['노조', '임단협'],
    '청년 고용': ['청년 고용', '청년 채용'], '직장 내 괴롭힘': ['직장 내 괴롭힘', '직장 갑질'], '정년연장': ['정년연장', '65세 정년'],
    '장시간 노동': ['장시간 노동', '주 52시간'], '계속고용': ['계속고용', '퇴직 후 재고용'], 'AX 전략': ['AI 일자리', 'AI 직장인'],
    '인재상': ['인재상', '신입 채용'], '육아·돌봄': ['육아휴직'], '주 4.5일제': ['4.5일제'], '평가 방식': ['채용 면접'], '반도체': [],
    '복리후생': ['사내 복지'], '최저임금': ['최저임금'], '원하청': ['원청 교섭'], '조직개편': ['조직개편 인사'], '임원인사': ['임원인사']
  };
  var NEWS_BASE = ['직장인', '채용', '노동', '임금 체불', '근무시간'];
  /* HR 기사인지 가늠하는 단어 (제목에 들어 있으면 가산) */
  var HR_WORDS = ['직장', '직원', '근로', '노동', '노조', '노사', '임금', '연봉', '성과급', '채용', '면접', '취업', '고용', '일자리', '퇴직', '정년', '인사팀', '인사제도', '인사평가', '근무', '출근', '퇴근', '휴가', '연차', '반차', '육아', '갑질', '괴롭힘', '상사', '공무원', '신입', '이직', '구직', 'HR', '인재', '노무', '산재', '해고', '징계', '52시간', 'MZ', 'Z세대', '파업', '임단협', '최저임금', '육아휴직', '재택', '처우', '승진', '근로감독', '구조조정', '희망퇴직']
  /* 겹침 비율: 짧은 쪽 제목 글자쌍 중 몇 %가 겹치나 — 같은 사건을 다르게 쓴 제목 묶기용 */
  function ovl(a, b) { var ka = Object.keys(a), kb = Object.keys(b), n = 0; if (!ka.length || !kb.length) return 0; ka.forEach(function (k) { if (b[k]) n++; }); return n / Math.min(ka.length, kb.length); }
  function newsProfile(items, beforeDate, custom) {
    custom = custom || {};
    var ex = custom.excluded || [], train = items.filter(function (i) { return !beforeDate || i.date < beforeDate; });
    var last = train.reduce(function (m, i) { return i.date > m ? i.date : m; }, '');
    train = train.filter(function (i) { return (new Date(last) - new Date(i.date)) / 864e5 <= 30; });
    var tw = {}, sw = {};
    train.forEach(function (i) {
      var r = Math.pow(0.9, (new Date(last) - new Date(i.date)) / 864e5);
      (i.topics || []).forEach(function (t) { tw[t] = (tw[t] || 0) + r; });
      if (i.src) sw[i.src] = (sw[i.src] || 0) + 1;
      (i.related || []).forEach(function (x) { if (x.src) sw[x.src] = (sw[x.src] || 0) + 0.5; });
    });
    var topics = Object.keys(tw).filter(function (t) { return ex.indexOf(t) < 0; }).sort(function (a, b) { return tw[b] - tw[a]; }).map(function (t) { return [t, tw[t]]; });
    var queries = [];
    function addQ(q) { if (q && queries.indexOf(q) < 0 && ex.indexOf(q) < 0) queries.push(q); }
    topics.slice(0, 10).forEach(function (t) { (NEWS_Q.hasOwnProperty(t[0]) ? NEWS_Q[t[0]] : [t[0]]).forEach(addQ); });
    (custom.fixed || []).forEach(addQ); NEWS_BASE.forEach(addQ);
    return { train: train, topics: topics, queries: queries.slice(0, 24), src: sw, fixed: (custom.fixed || []).concat(NEWS_BASE).filter(function (q) { return ex.indexOf(q) < 0; }) };
  }
  function scoreNews(cands, prof, posted) {
    var maxT = prof.topics.length ? prof.topics[0][1] : 1, tmap = {}, maxS = 1;
    prof.topics.forEach(function (t) { tmap[t[0]] = t[1]; });
    Object.keys(prof.src).forEach(function (k) { if (prof.src[k] > maxS) maxS = prof.src[k]; });
    var trainG = prof.train.map(function (i) { return { i: i, g: grams(i.title) }; }), postedG = (posted || []).map(function (i) { return { i: i, g: grams(i.title + ' ' + (i.points || []).join(' ')) }; });
    cands.forEach(function (c) {
      var g = grams(c.title), pseudo = { title: c.title, points: [] };
      c.topics = topicsOf(pseudo, 3);
      var ts = 0; c.topics.forEach(function (t) { ts += tmap[t] ? Math.max(0.35, tmap[t] / maxT) : 0.15; }); ts = Math.min(1, ts);
      var sim = 0, simTo = null; trainG.forEach(function (o) { var v = jac(g, o.g); if (v > sim) { sim = v; simTo = o.i; } });
      var ss = (prof.src[c.src] || 0) / maxS, qs = Math.min((c.q || []).length, 3) / 3;
      var hr = 0; HR_WORDS.forEach(function (w) { if (c.title.indexOf(w) >= 0) hr++; }); c.hr = hr; if (/AI|인공지능/.test(c.title)) hr++; hr = Math.min(hr, 2) / 2; /* AI는 점수엔 넣되 트렌드 판단(c.hr)에선 뺌 */
      if (!c.hr) ts *= 0.25; /* '보상'·'청년'처럼 HR 아닌 기사에도 걸리는 주제어만 있으면 크게 깎음 */
      c.score = Math.round(100 * (0.30 * ts + 0.30 * hr + 0.20 * Math.min(1, sim * 3.5) + 0.10 * ss + 0.10 * qs));
      c.cat = classify({ title: c.title, points: [] });
      var why = [];
      if (ts >= 0.5) why.push('자주 고른 주제'); else if (c.topics.length) why.push('관련 주제');
      if (sim >= 0.2 && simTo) why.push('지난 기사와 비슷 (' + simTo.title.slice(0, 14) + '…)');
      if (ss >= 0.4) why.push('자주 고른 매체');
      if ((c.q || []).length >= 2) why.push('검색어 ' + c.q.length + '개에 걸림');
      c.why = why;
      c.done = postedG.some(function (o) { return jac(g, o.g) >= 0.3 || jac(g, grams(o.i.title)) >= 0.35; });
    });
    cands.sort(function (a, b) { return b.score - a.score; });
    /* 같은 이슈 묶기: 제목이 비슷하면 점수 높은 기사 아래로 */
    var groups = [];
    cands.forEach(function (c) {
      var g = grams(c.title), host = null;
      groups.some(function (gr) { if (jac(g, gr.g) >= 0.3 || ovl(g, gr.g) >= 0.42) { host = gr; return true; } return false; });
      if (host) host.items.push(c); else groups.push({ g: g, items: [c] });
    });
    /* 여러 매체가 다룬 이슈는 오늘의 화제 → 가산점 */
    var out = groups.map(function (gr) {
      var srcs = {}; gr.items.forEach(function (c) { srcs[c.src] = 1; });
      var n = Object.keys(srcs).length, lead = gr.items[0];
      if (n >= 2 && lead.hr) { lead.score = Math.min(100, lead.score + Math.min(15, (n - 1) * 4)); lead.why.push(n + '개 매체 보도'); }
      return gr.items;
    });
    out.sort(function (a, b) { return b[0].score - a[0].score; });
    return out;
  }
  /* 오늘의 트렌드: 후보 기사 제목에서 여러 매체가 함께 쓴 단어 */
  var TREND_STOP = ['위해', '대한', '있는', '통해', '이번', '관련', '따라', '지난', '올해', '내년', '최근', '만에', '위한', '했다', '한다', '이상', '필요', '시대', '논란', '우려', '결국', '사실상', '본격', '추진', '도입', '발표', '공개', '전망', '가능', '정부', '기업', '회사', '사업', '제도', '시장', '국내', '한국', '대해', '결과', '기준', '마련', '단독', '종합', '속보', '오늘', '내일', '이유', '어떻게', '무슨', '우리', '모든', '이제', '다시', '역대', '최대', '최고', '첫', '강화', '개최', '추진', '선정', '수상', '활동', '변수', '대응', '확산', '영향', '미미', '유지', '강조', '주장', '요구', '경고', '방안', '대책', '문제', '상황', '사람', '이유는', '나선다', '만든다', '새로운', '경쟁력', '이어', '사상'];
  function newsTrends(groups, skip) {
    /* 여러 '이슈'에 공통으로 나온 단어 = 오늘의 흐름. 한 사건을 수십 매체가 쓴 것(예: 한 인물 기사)은 1로 셈 */
    skip = skip || []; var f = {};
    groups.forEach(function (g) {
      var hrItems = g.filter(function (c) { return c.hr >= 1; }); if (!hrItems.length) return;
      var seen = {};
      hrItems.forEach(function (c) {
        String(c.title).replace(/[\"“”‘’'…·,.\[\]()<>!?~%|:;]/g, ' ').split(/\s+/).forEach(function (w) {
          w = w.replace(/(은|는|이|가|을|를|에|의|도|로|으로|과|와|에서|까지|부터|만|께|이다|했다|한다)$/, '');
          if (w.length < 2 || /^\d/.test(w) || TREND_STOP.indexOf(w) >= 0 || seen[w]) return; seen[w] = 1;
          f[w] = (f[w] || 0) + 1;
        });
      });
    });
    return Object.keys(f).map(function (w) { return [w, f[w]]; })
      .filter(function (x) { return x[1] >= 2 && skip.indexOf(x[0]) < 0; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
  }


  root.Brief = { ovl: function (a, b) { return ovl(grams(a), grams(b)); }, newsTrends: newsTrends, newsProfile: newsProfile, scoreNews: scoreNews, dayVer: function (items) { var hv = 0, sig = items.map(function (i) { return (i.short || '') + '|' + i.title + '|' + i.cat; }).join('#') + '|og2'; for (var k = 0; k < sig.length; k++) hv = ((hv << 5) - hv + sig.charCodeAt(k)) | 0; return (hv >>> 0).toString(36); }, shortLen: shortLen, CATS: CATS, buildPrompt: buildPrompt, relPrompt: relPrompt, drawCard: drawCard, cats: cats, catOf: catOf, soft: soft, GH: GH, COLORS: COLORS, parse: parse, classify: classify, topicsOf: topicsOf, makeId: makeId,
    dinfo: dinfo, stripIssue: stripIssue, groupItems: groupItems, similarity: similarity, findSimilar: findSimilar, addRelated: addRelated, DOW: DOW, nice: nice, esc: esc, cleanUrl: cleanUrl };
})(typeof window !== 'undefined' ? window : globalThis);
