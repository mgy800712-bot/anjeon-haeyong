/* 우리 집 대피계획 — 답을 받아 계획서 내용을 계산합니다.
   화면(document) 없이 돌아갑니다. tools/점검.js 가 이 파일로 모든 경우를 점검합니다.
   문구는 공통/행동요령.js 에서 읽고, 조건(어떤 답일 때 나오는지)도 그 파일에 적혀 있습니다. */
(function (w) {
  'use strict';

  const FACILITIES = ['대피공간', '경량칸막이', '하향식피난구', '완강기'];
  const FACILITY_LABEL = { 대피공간: '대피공간', 경량칸막이: '경량칸막이', 하향식피난구: '하향식 피난구', 완강기: '완강기' };
  const HOUSE_LABEL = { 아파트: '아파트', 빌라: '빌라', 단독: '단독주택', 그밖: '상가주택 등' };
  const ASKS_FACILITIES = ['아파트', '빌라', '그밖'];
  const BLANK = '________';
  // 완강기(피난기구)는 피난층·지상 1~2층·11층 이상인 층이 설치 대상에서 빠진다 (소방시설법 시행령 별표 4 제3호가목) → 묻지 않음
  const noLifeline = a => { const n = parseInt(a.층, 10) || 0; return n > 0 && (n <= 2 || n >= 11); };
  const askedFacilities = a => ASKS_FACILITIES.includes(a.집) ? FACILITIES.filter(n => n !== '완강기' || !noLifeline(a)) : [];
  // 피난시설 그림 크기(가로, 세로 px)와 경량칸막이 판 둘레 점선 자리(그림 좌표). 화면과 검수표가 함께 쓴다.
  // 그림을 바꾸면 tools/그림-변환.py 가 찍어 주는 크기로 고치고, 점선 자리는 다시 잰다.
  const ART = { 대피공간: [721, 732], 경량칸막이: [721, 732], 하향식피난구: [568, 845], 완강기: [784, 764] };
  const ART_MARK = { 경량칸막이: '332,300 416,343 416,562 332,518' };

  // 행동요령.js 가 깨졌거나 핵심 문구가 빠졌을 때만 쓰는 최소 안전 문구
  const FALLBACK = {
    '불.아파트.상황1': { 제목: '❶ 우리 집에 불이 났고, 현관으로 나갈 수 있으면 → 대피', 줄: ['현관문을 닫고 계단으로 땅까지 내려가요.', '엘리베이터는 타지 않아요.'], 조건: { 집: '아파트' }, 출처: '소방청 아파트 화재 피난행동요령', 검수: '검수 전' },
    '불.아파트.공통': { 제목: '늘 기억해요', 줄: ['젖은 수건으로 코와 입을 막고, 몸을 낮춰 움직여요.', '밖으로 나온 뒤 119에 신고해요.'], 조건: { 집: '아파트' }, 출처: '소방청 아파트 화재 피난행동요령', 검수: '검수 전' },
    '불.주택.순서': { 제목: '불이 나면 이 순서로', 줄: ['"불이야!" 크게 외쳐 알려요.', '문을 닫고 계단으로 밖에 나가요.', '밖으로 나온 뒤 119에 신고해요.'], 조건: { 집: ['빌라', '단독', '그밖'] }, 출처: '화재 시 국민행동요령', 검수: '검수 전' },
    '지진': { 제목: '지진이 나면', 줄: ['흔들리는 동안에는 튼튼한 탁자 밑으로 들어가요.', '흔들림이 멈추면 계단으로 밖에 나가 넓은 곳으로 가요.'], 출처: '행정안전부 지진 국민행동요령', 검수: '검수 전' },
    '할일.연습': { 줄: ['가족과 함께 한 번 연습하기'], 출처: '검수 필요', 검수: '검수 전' }
  };

  const str = v => (typeof v === 'string' ? v.trim() : '');

  // 설정의 주소는 http(s) 또는 상대 주소만 (javascript: 같은 것은 버림)
  function safeUrl(u) {
    u = str(u);
    return /^https?:\/\//i.test(u) || (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) ? u : '';
  }

  function readSettings(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    return {
      기관표시: str(raw.기관표시),
      문의처: str(raw.문의처),
      대피소찾기주소: safeUrl(raw.대피소찾기주소),
      게임주소: safeUrl(raw.게임주소),
      옥상대피로질문: str(raw.옥상대피로질문) === '켬'
    };
  }

  // 모양이 맞는 문구만 받고, 빠진 핵심 문구는 FALLBACK 으로 채운다 (파일 순서 유지)
  function readTexts(src) {
    const items = src && typeof src === 'object' && src.항목 && typeof src.항목 === 'object' ? src.항목 : {};
    const ok = {};
    Object.keys(items).forEach(id => {
      const x = items[id];
      if (x && typeof x === 'object' && Array.isArray(x.줄) && x.줄.every(s => typeof s === 'string')) ok[id] = x;
    });
    const missing = Object.keys(FALLBACK).filter(id => !ok[id]);
    missing.forEach(id => { ok[id] = FALLBACK[id]; });
    return { items: ok, fallbackUsed: missing.length > 0 };
  }

  const matches = (cond, facts) => !cond || Object.keys(cond).every(k => [].concat(cond[k]).includes(facts[k]));

  // 답 → 조건 비교용 사실. 묻지 않은 답(예: 단독주택의 피난시설)은 비워서 절대 쓰이지 않게 한다.
  function makeFacts(a, s) {
    const asks = ASKS_FACILITIES.includes(a.집), asked = askedFacilities(a);
    const floor = parseInt(a.층, 10) || 0;
    const low = floor > 0 && floor <= 3;
    const f = {
      집: a.집,
      저층: low,
      지은때: a.집 === '아파트' && !low ? (a.지은때 || '모름') : undefined,
      소화기: a.소화기,
      소화기위치: a.소화기 === '있어요' ? (a.소화기위치 || '모름') : undefined,
      감지기: a.감지기,
      옥상표시: a.집 === '아파트' && s.옥상대피로질문 ? a.옥상표시 : undefined,
      카드: a.카드,
      완강기제외: asks && noLifeline(a)
    };
    FACILITIES.forEach(n => { f[n] = asked.includes(n) ? (a.시설 || {})[n] : undefined; });
    f.시설있음 = FACILITIES.some(n => f[n] === '있어요');
    f.시설모름 = FACILITIES.some(n => f[n] === '모르겠어요');
    return f;
  }

  // 이름 + 이/가 ("나" → "내가")
  function subj(name) {
    if (name === '나') return '내가';
    const last = name.charAt(name.length - 1), c = last.charCodeAt(0);
    let batchim = null;
    if (c >= 0xAC00 && c <= 0xD7A3) batchim = (c - 0xAC00) % 28 > 0;
    else if ('013678'.includes(last)) batchim = true;
    else if ('2459'.includes(last)) batchim = false;
    return name + (batchim === null ? '이(가)' : batchim ? '이' : '가');
  }

  // 같은 호칭이 둘 이상이면 "아이 1", "아이 2"
  function displayNames(list) {
    const total = {}, seen = {};
    list.forEach(m => { total[m.호칭] = (total[m.호칭] || 0) + 1; });
    return list.map(m => (total[m.호칭] > 1 ? m.호칭 + ' ' + (seen[m.호칭] = (seen[m.호칭] || 0) + 1) : m.호칭));
  }

  const canHelp = (h, m) => !!h && h !== m && !h.동물 && h.호칭 !== '아기';

  function familyPart(list, house) {
    const names = displayNames(list);
    const people = list.filter(m => !m.동물).length, pets = list.length - people;
    const lines = [];
    list.forEach((m, i) => {
      if (!m.동물 && !m.도움) return;
      const who = names[i], hi = list.findIndex(x => x.id === m.돕는이);
      let line;
      if (m.돕는이 === '이웃') {
        line = m.동물 ? `${who} ← 데리고 나갈 이웃 ${BLANK}`
          : `${who} ← 도와줄 이웃 ${BLANK}${house === '아파트' ? ` · 관리사무소 ${BLANK}` : ''} · 119`;
      } else if (hi !== -1 && canHelp(list[hi], m)) {
        line = `${who} ← ${subj(names[hi])} ${m.동물 ? '데리고 나가기' : '돕기'}`;
      } else {
        line = `${who} ← ${m.동물 ? '데리고 나갈' : '도와줄'} 사람 ${BLANK}`;
      }
      if (m.동물) line += ` · 이동장 위치 ${BLANK}`;
      lines.push(line);
    });
    return {
      summary: list.length ? `${names.join(' · ')} (사람 ${people}명${pets ? ` · 반려동물 ${pets}` : ''})` : '',
      lines,
      contacts: list.map((m, i) => (!m.동물 && m.호칭 !== '아기' ? names[i] : '')).filter(Boolean),
      size: list.length
    };
  }

  const formatDate = d => `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;

  // 답 → 계획서 내용. opt: { settings, texts, date } (점검용으로 바꿔 끼울 수 있게)
  function build(a, opt) {
    opt = opt || {};
    const s = opt.settings || settings, tx = opt.texts || texts, T = tx.items;
    const f = makeFacts(a, s), used = [];
    const get = id => { const x = T[id]; if (x && matches(x.조건, f)) { used.push(id); return x; } return null; };
    const pick = prefix => Object.keys(T).filter(id => id.indexOf(prefix) === 0).map(get).filter(Boolean);
    const flat = xs => [].concat.apply([], xs.map(x => x.줄));
    const block = (id, extra, numbered) => {
      const x = get(id);
      if (!x) return null;
      const lines = x.줄.concat(extra || [], flat(pick(id + '.')));
      return lines.length ? { id, title: x.제목 || '', lines, numbered: !!numbered } : null;
    };

    const facLines = flat(FACILITIES.map(n => get('시설사용.' + n)).filter(Boolean));
    const fire = (f.집 === '아파트'
      ? [block('불.아파트.상황1'), block('불.아파트.상황2', facLines), block('불.아파트.상황3'), block('불.아파트.상황4'), block('불.아파트.공통')]
      : [block('불.주택.순서', null, true), block('불.주택.시설', facLines), block('불.주택.기억')]
    ).filter(Boolean);
    const quake = block('지진', null, true);
    // 연락 칸: 119 신고 때 말할 것 + 손으로 쓰는 동·호수 빈칸 (아파트만 — 주소는 입력받지 않는다)
    const tip = get('연락.신고.아파트'), call = tip ? tip.줄.concat([`우리 집 동·호수 ${BLANK}`]) : [];
    const todo = flat(pick('할일.'));

    const floor = parseInt(a.층, 10);
    const sources = [];
    used.forEach(id => {
      const src = str(T[id].출처);
      if (src && src.indexOf('검수 필요') === -1 && !sources.includes(src)) sources.push(src);
    });

    return {
      date: formatDate(opt.date || new Date()),
      house: (HOUSE_LABEL[a.집] || '') + (floor > 0 ? ` ${floor}층` : ''),
      ext: a.소화기 === '있어요' ? (f.소화기위치 === '모름' ? '소화기: 위치 확인 필요' : `소화기: ${f.소화기위치}`)
        : a.소화기 === '없어요' ? '소화기: 없음' : '',
      fire, quake, todo, call,
      family: familyPart(a.가족 || [], a.집),
      // 화면 칸의 maxlength(20)는 손으로 치는 것만 막으므로 여기서도 잘라, 계획서가 A4 한 장을 넘지 않게 한다
      meet: { fire: str(a.만남불).slice(0, 20), quake: str(a.만남지진).slice(0, 20) },
      sources,
      reviewPending: used.some(id => T[id].검수 !== '검수 완료'),
      fallbackUsed: tx.fallbackUsed,
      org: s.기관표시, contact: s.문의처,
      used
    };
  }

  // 3번 화면 카드의 '지은 때' 힌트
  function hints(a, card, opt) {
    opt = opt || {};
    const T = (opt.texts || texts).items;
    const f = makeFacts(Object.assign({}, a, { 카드: card }), opt.settings || settings);
    const out = Object.keys(T).filter(id => id.indexOf('화면.힌트.') === 0 && matches(T[id].조건, f)).map(id => T[id].줄.join(' '));
    if (out.length && T['화면.무렵']) out.push(T['화면.무렵'].줄.join(' '));
    return out;
  }

  // 화면 문구 하나 (조건이 맞을 때만)
  function screenItem(id, a) {
    const x = texts.items[id];
    return x && matches(x.조건, makeFacts(a || {}, settings)) ? { title: x.제목 || '', lines: x.줄 } : { title: '', lines: [] };
  }
  const screenText = (id, a) => screenItem(id, a).lines.join(' ');

  // 계획서 글자 전체 (점검·요약 그림용)
  function toText(p) {
    const out = [p.date, p.house, p.ext];
    p.fire.concat(p.quake || []).forEach(b => { out.push(b.title); out.push.apply(out, b.lines); });
    out.push(p.family.summary);
    out.push.apply(out, p.family.lines);
    out.push(p.meet.fire, p.meet.quake);
    out.push.apply(out, p.call);
    out.push.apply(out, p.family.contacts);
    out.push.apply(out, p.todo);
    out.push(p.sources.join(' · '), p.org, p.contact);
    return out.filter(Boolean).join('\n');
  }

  const settings = readSettings(w.우리시설정);
  const texts = readTexts(w.행동요령);

  w.대피계획 = {
    FACILITIES, FACILITY_LABEL, HOUSE_LABEL, BLANK, ART, ART_MARK, settings, texts, askedFacilities,
    readSettings, readTexts, makeFacts, build, hints, screenItem, screenText, subj, displayNames, toText
  };
})(window);
