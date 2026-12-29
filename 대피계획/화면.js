/* 우리 집 대피계획 — 화면 (시작 · 질문 · 결과)
   입력값은 이 화면 안에서만 씁니다. 저장·전송하지 않습니다. (localStorage 에는 '글씨 크게'만) */
(function () {
  'use strict';

  const P = window.대피계획;
  const VERSION = '0.8.3';
  const KINSHIP = ['나', '엄마', '아빠', '할머니', '할아버지', '아이', '아기', '반려동물'];   // 그림: img/가족-○○
  // 위 진행 막대의 5단계 (화면 이름 앞부분으로 찾음). 단독주택은 피난시설 단계를 건너뛴다
  const STAGES = [['우리 집', ['집', '층']], ['피난시설', ['시설', '옥상']], ['소방시설', ['소화기', '감지기']], ['가족', ['가족']], ['만날 곳', ['만남']]];
  // 만날 곳 그림 카드: 누르면 칸에 이름이 들어가고 고쳐 쓸 수 있다. 지진은 건물에서 떨어진 넓은 곳만
  const PLACE_ART = { 놀이터: '장소-놀이터', '단지 정문 앞': '장소-정문', 공원: '장소-공원', '학교 운동장': '장소-학교운동장' };
  const MAX_FAMILY = 10;
  const BIG_KEY = '대피계획.글씨크게';
  // 행사 모드: 주소 끝에 ?행사 를 붙여 연다(예: index.html?행사). 설정 파일로 켜면 웹판을 쓰는 모든 시민에게
  // 시간 제한이 걸리므로, 부스 기기 한 대만 켜지도록 주소로 켠다. (아래 '행사 모드' 참고)
  const EVENT = new URLSearchParams(location.search).has('행사');

  const $ = id => document.getElementById(id);
  const main = $('screen'), backBtn = $('back'), bigBtn = $('big'), live = $('live');
  const progressWrap = $('progress-wrap'), stagesEl = $('stages'), progressText = $('progress-text');

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 12.5l4 4L18 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PLUS = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const LOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const ico = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const FLAME = ico('M12 3c1 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.6 1.4-4.2 2.6-5.3 0 2 .9 3.2 2.1 3.2 0-3.1-1.2-5.6.3-8.4z');
  const PIN = ico('M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z');
  const PHONE = ico('M7 3.5h3l1.5 4.2-2.1 1.5a11.5 11.5 0 0 0 5.4 5.4l1.5-2.1 4.2 1.5v3a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 5 5.6a2 2 0 0 1 2-2.1z');
  // 있어요·없어요·모르겠어요 단추의 큰 기호(○ ✕ ?): 고르면 기호가 칠해져 색이 아니라 모양으로도 보인다
  const SYM = {
    있어요: '<svg viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
    없어요: '<svg viewBox="0 0 24 24" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    모르겠어요: '<svg viewBox="0 0 24 24" focusable="false"><path d="M8.8 9.2a3.3 3.3 0 1 1 4.6 3c-.9.4-1.4 1.1-1.4 2v.8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="19" r="1.7" fill="currentColor"/></svg>'
  };
  // 그림 칸(카드 위 그림). 파일이 없으면 칸째 지워져 글자만 남는다(loadImage)
  const pic = (name, cls) => `<span class="pic${cls ? ' ' + cls : ''}"><img data-src="img/${esc(name)}" alt=""></span>`;

  let S, pushed = 0;

  function reset() {
    S = {
      cur: '시작', seq: 0, custom: false, error: '', focusSel: '', summary: '',
      a: { 집: '', 층: '', 지은때: '', 시설: {}, 옥상표시: '', 소화기: '', 소화기위치: '', 감지기: '', 가족: [], 만남불: '', 만남지진: '' }
    };
  }

  // 지금 답에 맞는 화면 순서 (단독주택은 피난시설 카드를, 1~2층·11층 이상은 완강기 카드를 건너뜀)
  function order() {
    const a = S.a, list = ['시작', '집', '층'];
    P.askedFacilities(a).forEach(n => list.push('시설:' + n));
    if (a.집 === '아파트' && P.settings.옥상대피로질문) list.push('옥상');
    return list.concat(['소화기', '감지기', '가족', '만남:불', '만남:지진', '결과']);
  }

  const getAns = k => { const p = k.split('.'); return p.length > 1 ? S.a[p[0]][p[1]] : S.a[k]; };
  const setAns = (k, v) => { const p = k.split('.'); if (p.length > 1) S.a[p[0]][p[1]] = v; else S.a[k] = v; };
  const showBuilt = () => S.a.집 === '아파트' && parseInt(S.a.층, 10) >= 4;
  const cleanName = v => String(v).replace(/\s+/g, ' ').trim().slice(0, 8);

  /* ── 화면 조각 ── */
  // 피난시설 그림. 경량칸막이는 문처럼 보일 수 있어 판 둘레 점선과 이름표를 코드로 얹는다(그림 안엔 글자 없음).
  // 이름표는 그림 아래쪽(판 바로 밑)에 걸치고, 글씨가 커져 길어지면 아래 내용을 밀어낸다(CSS .fac-art .tag).
  function facArt(n, label) {
    const [w, h] = P.ART[n];
    let mark = '', tag = '';
    if (P.ART_MARK[n]) {
      const [name, act] = P.screenText('화면.그림표.경량칸막이', S.a).split(' — ');
      mark = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><polygon points="${P.ART_MARK[n]}"/></svg>`;
      const below = 1 - Math.max(...P.ART_MARK[n].split(' ').map(pt => +pt.split(',')[1])) / h;   // 판 아래 끝 ~ 그림 아래 끝
      if (name) tag = `<p class="tag" style="--below:${below.toFixed(4)}"><b>${esc(name)}</b>${act ? ' ' + esc(act) : ''}</p>`;
    }
    return `<figure class="fac-art" style="--r:${(w / h).toFixed(4)}"><div class="frame">` +
      `<img data-src="img/${esc(n)}" alt="${esc(label)} 그림" width="${w}" height="${h}">${mark}</div>${tag}</figure>`;
  }

  // 고르는 단추. opt.art: 그림 카드 · opt.sym: 큰 기호 단추(○ ✕ ?) · opt.next: 고르면 바로 다음 화면
  function choice(k, v, label, opt) {
    opt = opt || {};
    const text = `<span>${esc(label)}${opt.sub ? `<small>${esc(opt.sub)}</small>` : ''}</span>`;
    const body = opt.sym ? `<span class="sym" aria-hidden="true">${SYM[opt.sym]}</span>${text}`
      : opt.art ? `${pic(opt.art)}<span class="row">${TICK}${text}</span>` : TICK + text;
    return `<button type="button" class="choice${opt.sym ? ' tile' : opt.art ? ' card' : ''}" data-do="${opt.act || 'set'}" data-k="${esc(k)}" data-v="${esc(v)}"${opt.next ? ' data-next="1"' : ''}` +
      ` data-key="${esc(k + '=' + v)}" aria-pressed="${getAns(k) === v}">${body}</button>`;
  }
  const choicesQ = (k, vs, cls, labelId, next) =>
    `<div class="choices ${cls}" role="group" aria-labelledby="${labelId}">${vs.map(v => choice(k, v, v, { next: next !== false })).join('')}</div>`;
  const tilesQ = (k, vs, labelId) =>
    `<div class="choices tiles" role="group" aria-labelledby="${labelId}">${vs.map(v => choice(k, v, v, { next: true, sym: v })).join('')}</div>`;
  // 소화기·감지기 그림 (없으면 자리째 지움)
  const objArt = (name, alt) => `<figure class="obj-art"><img data-src="img/${esc(name)}" alt="${esc(alt)}"></figure>`;
  const nextBtn = (label, show) => (show === false ? '' : `<button type="button" class="primary" data-do="next" data-key="next">${esc(label || '다음')}</button>`);
  const note = (title, text, art) => (text ? `<div class="note" role="note">${art ? pic(art, 'note-art') : ''}<strong>${esc(title)}</strong><p>${esc(text)}</p></div>` : '');
  const chip = (act, v, label, full) =>
    `<button type="button" class="chip" data-do="${act}" data-v="${esc(v)}" data-key="${esc(act + '=' + label)}"${full ? ' aria-disabled="true"' : ''}>${PLUS}${esc(label)}</button>`;

  function member(m, i, names) {
    const list = S.a.가족, name = names[i];
    const helpers = list.filter(h => h !== m && !h.동물 && h.호칭 !== '아기');
    const pill = (v, label) => `<button type="button" class="pill" data-do="helper" data-id="${esc(m.id)}" data-v="${esc(v)}"` +
      ` data-key="${esc('helper=' + m.id + '=' + v)}" aria-pressed="${m.돕는이 === v}">${TICK}${esc(label)}</button>`;
    return `<li class="member">
      <div class="member-head">${KINSHIP.includes(m.호칭) ? pic('가족-' + m.호칭, 'face sm') : ''}<strong>${esc(name)}</strong>
        <button type="button" class="link-btn" data-do="remove" data-id="${esc(m.id)}" data-key="${esc('remove=' + m.id)}">빼기<span class="sr-only"> (${esc(name)})</span></button></div>
      ${m.동물 ? '' : `<label class="check"><input type="checkbox" data-do="need" data-id="${esc(m.id)}" data-key="${esc('need=' + m.id)}"${m.도움 ? ' checked' : ''}><span>대피할 때 도움이 필요해요</span></label>`}
      ${m.동물 || m.도움 ? `<fieldset class="helpers"><legend>${m.동물 ? '누가 데리고 나가요?' : '누가 도와요?'}</legend>
        ${helpers.map(h => pill(h.id, names[list.indexOf(h)])).join('')}${pill('이웃', S.a.집 === '아파트' ? '이웃·관리사무소' : '이웃')}</fieldset>` : ''}
    </li>`;
  }

  /* ── 계획서 ── */
  const BLANK_HTML = '<span class="blank"><span class="sr-only">빈칸</span></span>';
  const lineHtml = t => esc(t).replace(/_{4,}/g, BLANK_HTML).replace(/ ← /g, '<span aria-hidden="true"> ← </span><span class="sr-only">, </span>');
  function blockHtml(b) {
    const tag = b.numbered ? 'ol' : 'ul';
    return `<div class="blk">${b.title ? `<h4>${esc(b.title)}</h4>` : ''}<${tag}>${b.lines.map(l => `<li>${lineHtml(l)}</li>`).join('')}</${tag}></div>`;
  }
  function planHtml(p) {
    const wide = '<span class="blank wide"><span class="sr-only">빈칸</span></span>';
    const contacts = p.family.contacts.length ? p.family.contacts : ['', '', ''];
    // 가족이 7명 이상이면 인쇄 글씨를 10pt로 줄여 A4 한 장에 맞춘다 (tools/인쇄시험.js 가 모든 경우로 확인)
    return `<article class="plan${p.family.size >= 7 ? ' dense' : ''}" aria-labelledby="plan-title">
      <header class="plan-head">
        <h2 id="plan-title">우리 가족 대피계획</h2>
        <p class="plan-meta"><span>만든 날 ${esc(p.date)}</span><span>우리 집: ${esc(p.house)}</span>${p.ext ? `<span>${esc(p.ext)}</span>` : ''}</p>
      </header>
      <section class="plan-sec fire"><h3>불이 나면</h3>${p.fire.map(blockHtml).join('')}</section>
      ${p.quake ? `<section class="plan-sec quake"><h3>${esc(p.quake.title)}</h3>${blockHtml(Object.assign({}, p.quake, { title: '' }))}</section>` : ''}
      <section class="plan-sec family"><h3>우리 가족</h3>
        <p>${p.family.summary ? esc(p.family.summary) : wide}</p>
        ${p.family.lines.length ? `<ul>${p.family.lines.map(l => `<li>${lineHtml(l)}</li>`).join('')}</ul>` : ''}
      </section>
      <section class="plan-sec meet"><h3>만나는 곳</h3>
        <dl>
          <div><dt>불이 나면</dt><dd>${p.meet.fire ? esc(p.meet.fire) : wide}</dd></div>
          <div><dt>지진이 나면</dt><dd>${p.meet.quake ? esc(p.meet.quake) : wide}</dd></div>
        </dl>
      </section>
      <section class="plan-sec call"><h3>연락</h3>
        <p class="call-119"><strong>119</strong> 불·구조·구급</p>
        ${p.call.map(l => `<p class="call-tip">${lineHtml(l)}</p>`).join('')}
        <ul class="contacts">${contacts.map(n => `<li>${n ? `<span class="who">${esc(n)}</span>` : ''}${wide}</li>`).join('')}</ul>
      </section>
      <section class="plan-sec todo"><h3>이번 주 할 일</h3>
        <ul class="checklist">${p.todo.map(t => `<li><span class="box" aria-hidden="true"></span><span>${esc(t)}</span></li>`).join('')}</ul>
      </section>
      <footer class="plan-foot">
        ${p.sources.length ? `<p>출처: ${esc(p.sources.join(' · '))}</p>` : ''}
        ${p.fallbackUsed ? '<p class="warn">안내 문구 파일(공통/행동요령.js)을 읽지 못해 꼭 필요한 문구만 넣었어요. 담당자에게 알려 주세요.</p>' : ''}
        ${p.reviewPending ? '<p class="draft">이 계획서의 안내 문구는 전문가 검토 전 시안이에요.</p>' : ''}
        ${p.org ? `<p class="org">${esc(p.org)}${p.contact ? ` · ${esc(p.contact)}` : ''}</p>` : ''}
      </footer>
    </article>`;
  }
  P.planHtml = planHtml;   // tools/인쇄시험.js 가 모든 답의 조합으로 계획서를 만들어 A4에 재어 본다

  // 불이 나면 먼저 할 일 한 줄 (집 종류에 맞는 하나) — 결과 화면 맨 위 카드와 폰 요약 그림에 같이 쓴다
  const firstId = (a = S.a) => ['요약.첫행동.아파트', '요약.첫행동.주택'].find(k => P.screenText(k, a));

  /* ── 폰 요약 그림 1080x1920: 불이 나면 먼저 할 일(아파트는 우리 집 불·다른 집 불 두 갈래) · 만나는 곳 · 119 를
     사진첩에서 보기 좋게 큰 글씨로. 글자와 도형만 그려서 file:// 로 열어도 저장된다.
     돌려주는 것: { url, alt, size(큰 글씨 px), fits(119 위에 다 들어갔나) } ── */
  function summary(p, a = S.a) {
    const W = 1080, H = 1920, X = 64, IN = 44, TOP = 240, BOTTOM = H - 460, GAP = 28;
    const id = firstId(a), first = id ? P.screenText(id, a) : '';
    const mine = id ? P.screenItem(id, a) : { title: '', lines: [] }, other = P.screenItem('요약.다른집.아파트', a);
    const pending = p.reviewPending || !id || [id, other.lines.length && '요약.다른집.아파트'].some(k => k && P.texts.items[k].검수 !== '검수 완료');
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const cs = getComputedStyle(document.documentElement), C = n => cs.getPropertyValue('--' + n).trim();
    const FAM = getComputedStyle(document.body).fontFamily;
    const font = (size, bold) => `${bold ? 800 : 500} ${Math.round(size)}px ${FAM}`;
    const wrap = (text, width) => {
      const out = [];
      let cur = '';
      for (const word of String(text).split(' ')) {
        const next = cur ? cur + ' ' + word : word;
        if (g.measureText(next).width <= width) { cur = next; continue; }
        if (cur) out.push(cur);
        cur = '';
        for (const ch of word) { if (cur && g.measureText(cur + ch).width > width) { out.push(cur); cur = ''; } cur += ch; }
      }
      if (cur) out.push(cur);
      return out;
    };
    const box = (x, y, w, h, r, fill, stroke) => {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
      g.fillStyle = fill; g.fill();
      if (stroke) { g.lineWidth = 3; g.strokeStyle = stroke; g.stroke(); }
    };

    const none = '가족과 정해 두세요';
    // 아파트(다른 집 불 문구가 있을 때)는 카드 한 장을 줄로 나눠 두 갈래로: '…면'까지는 조건(굵은 색 글씨)으로 떼고 할 일만 큰 글씨
    const branch = other.lines.length > 0;
    const row = (t, color) => { const m = branch && t.match(/^(.+?면) (.+)$/); return m ? { label: m[1], key: color, t: m[2] } : { t }; };
    const fire = mine.lines.length ? mine.lines.map(t => row(t, C('accent'))) : [{ t: 'A4 계획서의 「불이 나면」을 보세요' }];
    if (branch) fire.push({ head: other.title, color: C('focus') }, ...other.lines.map(t => row(t, C('focus'))));
    const cards = [
      { title: mine.title || '불이 나면 먼저', color: C('accent'), rows: fire },
      { title: '만나는 곳', color: C('leaf'), rows: [
        { label: '불이 나면', t: p.meet.fire || none, soft: !p.meet.fire },
        { label: '지진이 나면', t: p.meet.quake || none, soft: !p.meet.quake }] }
    ];
    // 큰 글씨(84px)부터 2px씩 줄여 119 위에 들어가는 크기를 찾는다 (48px에서도 넘치면 fits=false — tools/인쇄시험.js 요약 그림)
    const layout = size => {
      const ops = [], lh = Math.round(size * 1.3), ls = Math.max(40, Math.round(size * .6));   // 제목·조건 글씨는 40px 아래로 안 줄임
      let y = TOP;
      for (const c of cards) {
        const y0 = y;
        y += IN;
        ops.push({ y, t: c.title, f: font(ls, true), color: c.color, pill: true });   // 카드 제목은 색 띠에 흰 글씨
        y += Math.round(ls * 1.5) + 6;
        c.rows.forEach((r, i) => {
          if (i && !c.rows[i - 1].head) y += Math.round(size * .35);
          if (r.head) {   // 한 카드 안에서 갈래를 나누는 줄과 작은 제목
            y += Math.round(size * .2); ops.push({ rule: y }); y += Math.round(size * .55);
            ops.push({ y, t: r.head, f: font(ls, true), color: r.color, pill: true }); y += Math.round(ls * 1.5) + 6;
            return;
          }
          if (r.label) { ops.push({ y, t: r.label, f: font(ls, !!r.key), color: r.key || C('ink-soft') }); y += Math.round(ls * 1.35); }
          g.font = font(size, !r.soft);
          const lines = wrap(r.t, W - 2 * X - 2 * IN);
          lines.forEach((t, j) => { ops.push({ y, t, f: font(size, !r.soft), color: C(r.soft ? 'ink-soft' : 'ink') }); y += j < lines.length - 1 ? lh : size; });
        });
        y += IN;
        ops.unshift({ card: [y0, y] });
        y += GAP;
      }
      return { ops, end: y - GAP };
    };
    let L, size;
    for (size = 84; size >= 48; size -= 2) if ((L = layout(size)).end <= BOTTOM) break;

    g.fillStyle = C('bg'); g.fillRect(0, 0, W, H);
    g.fillStyle = C('accent'); g.fillRect(0, 0, W, 16);
    g.textBaseline = 'top';
    g.font = font(80, true); g.fillStyle = C('ink'); g.fillText('우리 가족 대피계획', X, 60);
    g.font = font(42, false); g.fillStyle = C('ink-soft'); g.fillText(`${p.house} · 만든 날 ${p.date}`, X, 160);
    L.ops.forEach(o => {
      if (o.card) return box(X, o.card[0], W - 2 * X, o.card[1] - o.card[0], 32, C('surface'), C('line'));
      if (o.rule) { g.fillStyle = C('line'); return g.fillRect(X + IN, o.rule, W - 2 * X - 2 * IN, 4); }
      if (o.pill) {
        g.font = o.f; const h = parseInt(o.f.split(' ')[1], 10) + 20;
        box(X + IN - 18, o.y - 10, g.measureText(o.t).width + 36, h, h / 2, o.color);
        g.fillStyle = '#fff'; return g.fillText(o.t, X + IN, o.y);
      }
      g.font = o.f; g.fillStyle = o.color; g.fillText(o.t, X + IN, o.y);
    });
    const by = BOTTOM + 40;
    box(X, by, W - 2 * X, 260, 32, C('accent'));
    g.fillStyle = '#fff'; g.font = font(190, true); g.fillText('119', X + 60, by + 38);
    const w119 = g.measureText('119').width;
    g.font = font(64, true); g.fillText('불·구조·구급', X + 60 + w119 + 44, by + 96);
    g.font = font(34, false); g.fillStyle = C('ink-soft');
    [pending ? '안내 문구는 전문가 검토 전 시안이에요.' : '', p.org].filter(Boolean).forEach((t, i) => g.fillText(t, X, by + 300 + i * 46));

    const meet = (k, v) => `${k} ${v || '아직 정하지 않음'}`;
    return {
      url: cv.toDataURL('image/png'),
      alt: `우리 가족 대피계획 요약 그림. ${mine.title || '불이 나면 먼저'}: ${first || 'A4 계획서를 보세요.'} ` +
        (other.lines.length ? `${other.title}: ${other.lines.join(' ')} ` : '') +
        `만나는 곳: ${meet('불이 나면', p.meet.fire)}, ${meet('지진이 나면', p.meet.quake)}. 119 불·구조·구급.`,
      size: Math.max(size, 48), fits: L.end <= BOTTOM
    };
  }
  P.summary = summary;   // tools/인쇄시험.js 가 답 조합마다 요약 그림이 1080x1920 안에 들어가는지 본다

  /* ── 화면들 ── */
  const SCREENS = {
    시작() {
      const s = P.settings;
      return `<section class="start">
        <figure class="art" data-fallback="1">
          <img data-src="../공통/img/시작-가족" alt="" width="1200" height="800">
          <figcaption>시작 그림 — 아파트 단지 앞에서 대피계획을 함께 보는 가족</figcaption>
        </figure>
        <h1 id="q" tabindex="-1">우리 가족 대피계획,<br>5분이면 만들어요</h1>
        <p class="lead">질문에 답하면 우리 가족에게 맞는 대피계획서 한 장이 나와요. 인쇄해서 냉장고에 붙여 두세요.</p>
        <p class="safe">${LOCK}<span>입력한 내용은 저장하지도 보내지도 않아요.</span></p>
        ${EVENT ? '<p class="note"><b>행사용 화면이에요.</b><br>1분 동안 손대지 않으면 입력한 내용이 지워지고 처음 화면으로 돌아가요.</p>' : ''}
        ${nextBtn('시작하기')}
        ${s.기관표시 ? `<p class="org">${esc(s.기관표시)}${s.문의처 ? ` · ${esc(s.문의처)}` : ''}</p>` : ''}
        <p class="ver">v${VERSION}</p>
      </section>`;
    },

    집() {
      return `<h1 id="q" tabindex="-1">우리 집은 어떤 집이에요?</h1>
        <p class="help">고르면 바로 다음 질문으로 넘어가요.</p>
        <div class="choices cards" role="group" aria-labelledby="q">
          ${choice('집', '아파트', '아파트', { next: 1, art: '집-아파트' })}
          ${choice('집', '빌라', '빌라', { next: 1, sub: '연립·다세대', art: '집-빌라' })}
          ${choice('집', '단독', '단독주택', { next: 1, sub: '다가구 포함', art: '집-단독' })}
          ${choice('집', '그밖', '그 밖', { next: 1, sub: '상가주택 등', art: '집-그밖' })}
        </div>
        ${nextBtn('다음', !!S.a.집)}`;
    },

    층() {
      return `<h1 id="q" tabindex="-1">우리 집은 몇 층이에요?</h1>
        <div class="stepper">
          <button type="button" class="step" data-do="floor" data-v="-1" data-key="floor-" aria-label="한 층 내리기">−</button>
          <label class="floor"><input id="floor" type="number" inputmode="numeric" min="1" max="99" value="${esc(S.a.층)}" data-key="floor" autocomplete="off" aria-describedby="floor-err"><span>층</span></label>
          <button type="button" class="step" data-do="floor" data-v="1" data-key="floor+" aria-label="한 층 올리기">+</button>
        </div>
        <p id="floor-err" class="err" role="alert">${esc(S.error)}</p>
        <section id="built" class="sub"${showBuilt() ? '' : ' hidden'}>
          <h2 id="q2">언제 지은 아파트예요?</h2>
          <p class="help">입주한 해를 떠올려 보세요. 잘 모르면 '모름'을 고르세요.</p>
          <div class="choices two" role="group" aria-labelledby="q2">
            ${choice('지은때', '1992전', '1992년 전')}${choice('지은때', '1992-2005', '1992~2005년')}${choice('지은때', '2005후', '2005년 뒤')}${choice('지은때', '모름', '모름')}
          </div>
        </section>
        ${nextBtn()}`;
    },

    시설(n) {
      // 그림 → 답 단추가 스크롤 없이 한 화면에. 설명·참고는 '○○이 뭐예요?'를 눌러 펼친다
      const label = P.FACILITY_LABEL[n], desc = P.screenItem('화면.시설.' + n, S.a).lines, fs = P.askedFacilities(S.a);
      return `<p class="kicker">우리 집 피난시설 찾기 · ${fs.indexOf(n) + 1} / ${fs.length}</p>
        <h1 id="q" tabindex="-1">우리 집에 ${esc(P.subj(label))} 있나요?</h1>
        ${facArt(n, label)}
        <details class="more"><summary>${esc(P.subj(label))} 뭐예요?</summary>
          ${desc.length ? `<div class="card"><p>${desc.map(esc).join('<br>')}</p></div>` : ''}
          ${note('참고', P.hints(S.a, n).join(' '))}
          <p class="help">발코니와 창가를 직접 살펴보세요.</p>
        </details>
        ${tilesQ('시설.' + n, ['있어요', '없어요', '모르겠어요'], 'q')}
        ${n === fs[fs.length - 1] ? note('알아 두세요', P.screenText('화면.완강기건너뜀', S.a)) : ''}
        ${nextBtn('다음', !!S.a.시설[n])}`;
    },

    옥상() {
      return `<h1 id="q" tabindex="-1">계단에 '옥상 대피로' 표시가 있나요?</h1>
        <p class="help">계단 벽에 옥상으로 가는 길을 알려 주는 표시가 있는지 떠올려 보세요.</p>
        ${tilesQ('옥상표시', ['있어요', '없어요', '모르겠어요'], 'q')}
        ${nextBtn('다음', !!S.a.옥상표시)}`;
    },

    소화기() {
      const a = S.a;
      const tip = P.screenText('화면.소방시설.주택', a) || P.screenText('화면.소방시설.아파트', a);
      return `<h1 id="q" tabindex="-1">우리 집에 소화기가 있나요?</h1>
        ${objArt('소화기', '소화기 그림')}
        <div class="choices tiles" role="group" aria-labelledby="q">${choice('소화기', '있어요', '있어요', { sym: '있어요' })}${choice('소화기', '없어요', '없어요', { next: 1, sym: '없어요' })}</div>
        ${a.소화기 === '있어요' ? `<section class="sub"><h2 id="q2" tabindex="-1">소화기는 어디에 있어요?</h2>
          ${choicesQ('소화기위치', ['현관', '주방', '거실', '모름'], 'two', 'q2')}</section>` : ''}
        ${note('알아 두세요', tip, tip.includes('압력계') ? '소화기-압력계' : '')}
        ${nextBtn('다음', a.소화기 === '없어요' || (a.소화기 === '있어요' && !!a.소화기위치))}`;
    },

    감지기() {
      const a = S.a, desc = P.screenText('화면.감지기설명', a);
      return `<h1 id="q" tabindex="-1">천장에 화재감지기가 있나요?</h1>
        ${objArt('화재감지기', '천장의 화재감지기 그림')}
        ${desc ? `<p class="help">${esc(desc)}</p>` : ''}
        ${tilesQ('감지기', ['있어요', '없어요', '모르겠어요'], 'q')}
        ${note('알아 두세요', P.screenText('화면.소방시설.주택', a))}
        ${nextBtn('다음', !!a.감지기)}`;
    },

    가족() {
      const list = S.a.가족, names = P.displayNames(list), full = list.length >= MAX_FAMILY;
      // 얼굴 그림 카드. 같은 호칭을 여러 번 더할 수 있어 더한 수를 이름 밑에 보여 준다
      const fam = k => {
        const n = list.filter(m => m.호칭 === k).length;
        return `<button type="button" class="chip fam" data-do="add" data-v="${esc(k)}" data-key="${esc('add=' + k)}"${full ? ' aria-disabled="true"' : ''}>` +
          `${pic('가족-' + k, 'face')}<span>${esc(k)}</span>${n ? `<span class="count">${n}명</span>` : ''}</button>`;
      };
      return `<h1 id="q" tabindex="-1">우리 가족은 누구예요?</h1>
        <p class="help">같이 사는 사람을 눌러 더하세요. 이름 대신 호칭을 써요.</p>
        <div class="fam-cards" role="group" aria-labelledby="q">${KINSHIP.map(fam).join('')}${chip('custom', '', '직접 입력', full).replace('class="chip"', 'class="chip fam"')}</div>
        ${S.custom ? `<div class="custom">
          <label for="custom-name">직접 입력할 호칭</label>
          <div class="custom-row">
            <input id="custom-name" type="text" maxlength="8" placeholder="예: 삼촌, 이모" data-key="custom-name" autocomplete="off" aria-describedby="custom-help">
            <button type="button" class="add-btn" data-do="add-custom" data-key="add-custom">더하기</button>
          </div>
          <p id="custom-help" class="help">실명 대신 호칭을 권해요.</p>
        </div>` : ''}
        <p class="err" role="alert">${esc(S.error)}</p>
        <h2 id="members" class="list-title" tabindex="-1">더한 가족 (${list.length})</h2>
        ${list.length ? `<ul class="members">${list.map((m, i) => member(m, i, names)).join('')}</ul>`
          : '<p class="help">아직 없어요. 비워 두면 계획서에 손으로 적을 칸이 생겨요.</p>'}
        ${nextBtn()}`;
    },

    // 만날 곳: 불(만남:불) → 지진(만남:지진) 두 화면. 그림 카드를 누르면 칸에 이름이 들어가고, '101동 앞'처럼 고쳐 쓸 수 있다
    만남(kind) {
      const a = S.a, fire = kind === '불', k = fire ? '만남불' : '만남지진', id = fire ? 'meet-fire' : 'meet-quake';
      const when = fire ? '불이 나면' : '지진이 나면';
      const places = fire ? ['놀이터', ...(a.집 === '아파트' ? ['단지 정문 앞'] : []), '공원', '학교 운동장'] : ['학교 운동장', '공원'];
      const tip = fire ? '' : P.screenText('화면.만남.지진', a), url = fire ? '' : P.settings.대피소찾기주소;
      return `<p class="kicker">만날 곳 정하기 · ${fire ? 1 : 2} / 2</p>
        <h1 id="q" tabindex="-1">${when} 가족이 어디서 만날까요?</h1>
        <p class="help">${fire ? '밖으로 나온 뒤 가족이 모일 곳이에요. ' : ''}그림을 누르고 '101동 앞'처럼 고쳐 써도 돼요.</p>
        <div class="choices cards places" role="group" aria-labelledby="q">${places.map(pl => choice(k, pl, pl, { act: 'place', art: PLACE_ART[pl] })).join('')}</div>
        <div class="field"><label for="${id}">${when} 만날 곳</label>
          <input id="${id}" type="text" maxlength="20" placeholder="${fire ? '예: 놀이터 앞' : '예: ○○초등학교 운동장'}" value="${esc(a[k])}" data-key="${id}" autocomplete="off" aria-describedby="${id}-help">
          <p id="${id}-help" class="help">${tip ? esc(tip) + ' ' : ''}비워 두면 계획서에 손으로 적을 칸이 생겨요.</p></div>
        ${url ? `<p><a class="ext-link" href="${esc(url)}" target="_blank" rel="noopener">가까운 대피소 찾기<span class="sr-only"> (새 창)</span></a></p>` : ''}
        ${nextBtn(fire ? '다음' : '계획서 만들기')}`;
    },

    결과() {
      // 맨 위에 '완성!'과 꼭 기억할 세 가지, 그 아래 인쇄되는 계획서 전체
      const game = P.settings.게임주소, p = P.build(S.a), id = firstId(), none = '가족과 정해 두세요';
      return `<section class="done no-print">
        <figure class="art"><img data-src="img/완성-가족" alt="" width="1536" height="1024"></figure>
        <p class="kicker">완성!</p>
        <h1 id="q" tabindex="-1">우리 가족 대피계획이 나왔어요</h1>
        <ul class="key3">
          <li>${FLAME}<div>${id ? pic(id.replace('요약.', '').replace('.', '-'), 'act') : ''}<span>불이 나면 먼저</span><b>${esc(id ? P.screenText(id, S.a) : 'A4 계획서의 「불이 나면」을 보세요')}</b></div></li>
          <li>${PIN}<div><span>만나는 곳</span><b>불: ${esc(p.meet.fire || none)}</b><b>지진: ${esc(p.meet.quake || none)}</b></div></li>
          <li>${PHONE}<div><span>전화</span><b>119 불·구조·구급</b></div></li>
        </ul>
        <p class="lead">가족과 같이 읽고 한 번 연습해 보세요. 냉장고에 붙여 두면 좋아요.</p>
        </section>
        <div class="actions no-print">
          <button type="button" class="primary" data-do="print" data-key="print">${EVENT ? 'A4로 인쇄' : 'A4로 인쇄 · PDF 저장'}</button>
          ${EVENT ? '' /* 행사 기기에 파일(PDF·그림)이 남지 않게 인쇄만 */ : `<p class="help">인쇄 창에서 'PDF로 저장'을 고르면 파일로 저장돼요.</p>
          <button type="button" class="secondary" data-do="summary" data-key="summary">폰에 저장할 요약 그림 만들기</button>
          ${game ? /* 새 창: 이 창의 계획서는 저장되지 않으니 그대로 둔다. 행사 기기는 1분 뒤 지워지는 이 창만 쓰게 숨김 */
            `<a class="secondary" href="${esc(game)}" target="_blank" rel="noopener">게임으로 연습하기<span class="sr-only"> (새 창)</span></a>` : ''}`}
        </div>
        ${S.summary ? `<figure class="summary no-print">
          <figcaption id="summary-title" tabindex="-1"><b>폰 요약 그림</b> — 그림을 길게 눌러 사진에 저장하거나 아래 단추로 내려받으세요.</figcaption>
          <img src="${S.summary.url}" alt="${esc(S.summary.alt)}" width="1080" height="1920">
          <a class="secondary" href="${S.summary.url}" download="우리집-대피계획.png">그림 내려받기</a>
        </figure>` : ''}
        <h2 class="plan-intro no-print">계획서 전체<small>A4 한 장으로 인쇄돼요</small></h2>
        ${planHtml(p)}
        <div class="actions no-print">
          <button type="button" class="secondary" data-do="restart" data-key="restart">처음부터</button>
        </div>`;
    }
  };

  /* ── 그리기 · 이동 ── */
  // how: 'screen' 새 화면(제목에 초점) · 'keep' 같은 화면 다시 그림(초점 유지) · 'none' 처음 열 때
  const TITLE = document.title;
  function render(how) {
    const active = document.activeElement;
    const key = how === 'keep' && active && active.dataset ? active.dataset.key : '';
    const parts = S.cur.split(':'), si = STAGES.findIndex(s => s[1].includes(parts[0]));
    backBtn.hidden = S.cur === '시작';
    progressWrap.hidden = si === -1;
    if (si !== -1) {   // 단계 수가 집 종류에 따라 바뀌지 않게 5단계로 보여 준다(질문 수로 세면 1/6 → 2/10 처럼 늘어나 보임)
      [...stagesEl.children].forEach((li, i) => { li.className = i < si ? 'done' : i === si ? 'now' : ''; });
      progressText.innerHTML = `<b>${esc(STAGES[si][0])}</b> ${si + 1}/${STAGES.length}<span class="sr-only">단계</span>`;
    }
    main.innerHTML = SCREENS[parts[0]](parts[1]);
    main.querySelectorAll('img[data-src]').forEach(loadImage);
    // 탭 제목: 질문 화면은 질문을 앞에. 시작·결과는 그대로(인쇄 'PDF로 저장' 때 파일 이름이 됨)
    document.title = si === -1 ? TITLE : `${main.querySelector('h1').textContent.replace(/\s+/g, ' ').trim()} — ${TITLE}`;
    if (how === 'none') return;
    let el = S.focusSel ? main.querySelector(S.focusSel) : null;
    if (!el && key) el = main.querySelector(`[data-key="${CSS.escape(key)}"]`);
    S.focusSel = '';
    if (how === 'screen') window.scrollTo(0, 0);
    (el || main.querySelector('h1')).focus({ preventScroll: how === 'keep' });
  }

  // 그림: img/목록.js(tools/그림-변환.py 가 만듦)에 있는 그림만 그 확장자로 불러온다. 목록에 없으면 그림 자리를
  // 이름·설명으로 바꾸거나 지운다(카드는 글자만 남음) — 아직 안 넣은 그림 때문에 콘솔 오류가 나지 않게.
  // 목록 파일이 없거나 깨졌으면 .webp → .png 순서로 찾아보고, 찾은 결과를 기억해 다시 그릴 때 또 찾지 않는다
  const LIST = window.그림목록 && typeof window.그림목록 === 'object' ? window.그림목록 : null;
  const artExt = {};
  function loadImage(img) {
    const name = img.dataset.src;
    if (LIST) artExt[name] = LIST[name] || '';
    const exts = artExt[name] ? [artExt[name]] : ['webp', 'png'];
    const gone = () => {
      const box = img.closest('figure, .pic');
      if (!box) img.remove();
      else if (box.dataset.fallback) { box.classList.add('no-art'); img.remove(); } else box.remove();
    };
    if (artExt[name] === '') return gone();
    let i = 0;
    img.onload = () => { artExt[name] = exts[i]; };
    img.onerror = () => {
      if (++i < exts.length) { img.src = `${name}.${exts[i]}`; return; }
      artExt[name] = '';
      gone();
    };
    img.src = `${name}.${exts[0]}`;
  }

  function go(id) { S.cur = id; S.error = ''; S.custom = false; S.summary = ''; render('screen'); }
  function forward() {
    const o = order(), next = o[o.indexOf(S.cur) + 1];
    if (!next) return;
    try { history.pushState({ 대피계획: 1 }, ''); pushed++; } catch (e) { /* file:// 등에서 막히면 [이전] 단추만 */ }
    go(next);
  }
  function backward() {
    const o = order(), i = o.indexOf(S.cur);
    if (i > 0) go(o[i - 1]);
  }
  const announce = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 60); };
  const findMember = id => S.a.가족.find(m => m.id === id);

  function addMember(k) {
    if (S.a.가족.length >= MAX_FAMILY) { S.error = `가족은 ${MAX_FAMILY}명까지 넣을 수 있어요.`; return false; }
    S.a.가족.push({ id: 'm' + (++S.seq), 호칭: k, 동물: k === '반려동물', 도움: k === '아기', 돕는이: '' });
    announce(`${k} 더했어요. 지금 ${S.a.가족.length}명이에요.`);
    return true;
  }
  function removeMember(id) {
    const list = S.a.가족, i = list.findIndex(m => m.id === id);
    if (i === -1) return;
    const name = P.displayNames(list)[i];
    list.splice(i, 1);
    list.forEach(m => { if (m.돕는이 === id) m.돕는이 = ''; });
    announce(`${name} 뺐어요.`);
    S.focusSel = '#members';
  }

  function tryNext() {
    if (S.cur === '층') {
      const n = parseInt(S.a.층, 10);
      if (!(n >= 1 && n <= 99)) { S.error = '몇 층인지 숫자로 적어 주세요. (1~99)'; S.focusSel = '#floor'; return render('keep'); }
      S.a.층 = String(n);
    }
    if (S.cur === '가족' && S.custom) {        // 직접 입력 칸에 적고 [더하기] 없이 넘어가도 넣어 준다
      const inp = main.querySelector('#custom-name'), v = inp ? cleanName(inp.value) : '';
      if (v && !addMember(v)) return render('keep');
    }
    forward();
  }

  function stepFloor(d) {
    S.a.층 = String(Math.min(99, Math.max(1, (parseInt(S.a.층, 10) || 0) + d)));
    const inp = main.querySelector('#floor');
    if (inp) inp.value = S.a.층;
    syncFloor();
  }
  function syncFloor() {
    const box = main.querySelector('#built'), err = main.querySelector('#floor-err');
    if (box) box.hidden = !showBuilt();
    if (err && err.textContent) { err.textContent = ''; S.error = ''; }
  }

  main.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (!b || b.tagName === 'INPUT') return;
    const act = b.dataset.do, v = b.dataset.v;
    S.error = '';
    if (act === 'next') return tryNext();
    if (act === 'set') {
      setAns(b.dataset.k, v);
      if (b.dataset.next) return forward();
      if (b.dataset.k === '소화기' && v === '있어요') S.focusSel = '#q2';
      return render('keep');
    }
    if (act === 'place') { setAns(b.dataset.k, v); return render('keep'); }   // 만날 곳 그림 카드 → 칸에 이름
    if (act === 'floor') return stepFloor(Number(v));
    if (act === 'add') { addMember(v); return render('keep'); }
    if (act === 'custom') {
      if (S.a.가족.length >= MAX_FAMILY) addMember('');
      else { S.custom = true; S.focusSel = '#custom-name'; }
      return render('keep');
    }
    if (act === 'add-custom') {
      const inp = main.querySelector('#custom-name'), name = inp ? cleanName(inp.value) : '';
      if (!name) { S.error = '호칭을 적어 주세요.'; S.focusSel = '#custom-name'; return render('keep'); }
      if (addMember(name)) S.custom = false;
      return render('keep');
    }
    if (act === 'remove') { removeMember(b.dataset.id); return render('keep'); }
    if (act === 'helper') { const m = findMember(b.dataset.id); if (m) m.돕는이 = v; return render('keep'); }
    if (act === 'print') return window.print();
    if (act === 'summary') { S.summary = summary(P.build(S.a)); S.focusSel = '#summary-title'; return render('keep'); }
    if (act === 'restart' && window.confirm('처음부터 다시 할까요? 입력한 내용이 모두 지워져요.')) { reset(); go('시작'); }
  });

  main.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.do !== 'need') return;
    const m = findMember(t.dataset.id);
    if (m) { m.도움 = t.checked; render('keep'); }
  });

  main.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'floor') { S.a.층 = t.value; syncFloor(); }
    else if (t.id === 'meet-fire') S.a.만남불 = t.value;
    else if (t.id === 'meet-quake') S.a.만남지진 = t.value;
  });

  main.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;   // 한글 조합 중인 Enter 는 무시
    const id = e.target.id;
    if (id === 'custom-name') { e.preventDefault(); main.querySelector('[data-do="add-custom"]').click(); }
    else if (id === 'floor' || id === 'meet-fire' || id === 'meet-quake') { e.preventDefault(); tryNext(); }
  });

  // [이전]: 브라우저 기록과 맞춰 둔다(폰의 뒤로 가기 단추도 한 화면씩 돌아가게)
  backBtn.addEventListener('click', () => { if (pushed > 0) history.back(); else backward(); });
  window.addEventListener('popstate', () => { if (pushed > 0) pushed--; backward(); });

  /* ── 글씨 크게 (localStorage 에 이것 하나만 저장) ── */
  function setBig(on) {
    document.documentElement.classList.toggle('big', on);
    bigBtn.setAttribute('aria-pressed', String(on));
    try { if (on) localStorage.setItem(BIG_KEY, '1'); else localStorage.removeItem(BIG_KEY); } catch (e) { /* 저장 못 해도 이번 화면에서는 동작 */ }
  }
  bigBtn.addEventListener('click', () => setBig(!document.documentElement.classList.contains('big')));
  let big = false;
  try { big = localStorage.getItem(BIG_KEY) === '1'; } catch (e) { /* 무시 */ }
  setBig(big);

  reset();
  render('none');

  /* ── 행사 모드: 1분 동안 손대지 않으면 입력을 지우고 처음으로(다음 사람이 앞사람 내용을 보지 않게).
     40초에 아래 알림을 띄워 20초 안에 아무 곳이나 누르면 이어 한다. 처음 화면 그대로일 때는 세지 않는다.
     알림은 1초마다 다시 그려서 숨긴다(누르는 순간 숨기면 그 손가락이 알림 밑 단추를 누르게 됨) ── */
  if (EVENT) {
    const WARN = 40, LIMIT = 60, bar = $('idle'), sec = $('idle-sec'), EMPTY = JSON.stringify(S.a);
    const BACK = document.referrer.startsWith(location.origin + '/') ? document.referrer : '';   // 게임이나 고르는 화면에서 왔으면 그리로 돌려보낸다(부스 기기가 이 화면에 머물지 않게)
    let last = Date.now();
    ['pointerdown', 'keydown', 'wheel', 'scroll', 'input', 'afterprint'].forEach(t =>
      window.addEventListener(t, () => { last = Date.now(); }, { capture: true, passive: true }));
    $('idle-keep').addEventListener('click', () => { bar.hidden = true; });
    setInterval(() => {
      if (!BACK && S.cur === '시작' && JSON.stringify(S.a) === EMPTY) last = Date.now();
      const left = LIMIT - Math.floor((Date.now() - last) / 1000);
      if (left <= 0) {
        bar.hidden = true; reset(); go('시작');
        if (BACK) location.replace(BACK);
        return;
      }
      const warn = left <= LIMIT - WARN;
      if (warn && bar.hidden) announce(`${left}초 뒤 처음 화면으로 돌아가요. 이어 하려면 화면을 누르세요.`);
      bar.hidden = !warn;
      sec.textContent = left;
    }, 1000);
  }
})();
