/* 탈출해용!(불길 탈출) — 화면 · 조작 · 소리. 규칙은 탈출-규칙.js, 그림·소리 도우미는 틀.js(window.게임)
   위에서 비스듬히 본 건물: 칸 한 변 S px, 세로는 0.9로 눌러 그리고 벽을 조금 세운다. 뒤(작은 y)에서 앞으로 줄마다 그린다 */
(function () {
  'use strict';
  const G = window.게임, T = window.탈출, { 칸 } = T, $ = id => document.getElementById(id);
  const cv = $('cv'), g = cv.getContext('2d');
  G.조용히 = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const 눌 = 0.9;               // 세로 눌림
  let S = 44, DPR = 1, 벽높 = 29;
  function 맞추기() {
    G.재기(cv); DPR = G.배 * Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR);
    S = Math.max(38, Math.min(G.W / 8.4, G.H / 13)); 벽높 = S * 0.66;
  }
  addEventListener('resize', 맞추기); 맞추기();

  // 설정은 13종 게임과 같은 것(안전해용 첫 화면에서 고침)
  const 켬 = 이름 => { try { return localStorage.getItem('안전해용.게임.' + 이름) === '1'; } catch (e) { return false; } };
  G.천천히 = 켬('천천히'); G.크게 = 켬('크게'); $('stage').classList.toggle('slow', G.천천히); $('stage').classList.toggle('big', G.크게);

  /* ── 저장: 최고 기록만 ── */
  const 열쇠 = '안전해용.탈출.최고', 읽기 = () => { try { return JSON.parse(localStorage.getItem(열쇠)) || {}; } catch (e) { return {}; } };
  const 쓰기 = v => { try { localStorage.setItem(열쇠, JSON.stringify(v)); } catch (e) { /* 저장 없이 계속 */ } };
  const 오늘 = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  let s = null, 씨앗 = 0, 날마다 = true, 모드 = '처음', 카 = [0, 0], 흔들 = 0, 느림 = 0, 글들 = [], 쉼 = 0, 배운 = {}, 알림때 = 0, 심장 = 0, 밝 = [];

  /* ── 조작 ── 단추 말고 어디든 누르면 그 자리에 조이스틱이 생긴다 */
  let 손 = null; const 키 = new Set();
  cv.addEventListener('pointerdown', e => { e.preventDefault(); G.소리깨우기(); if (손) return; const { x, y } = G.점(cv, e); 손 = { id: e.pointerId, x0: x, y0: y, x, y }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 놓쳐도 된다 */ } });
  cv.addEventListener('pointermove', e => {
    if (!손 || e.pointerId !== 손.id) return; Object.assign(손, G.점(cv, e));
    const dx = 손.x - 손.x0, dy = 손.y - 손.y0, d = Math.hypot(dx, dy), 끝 = 52; if (d > 끝) { 손.x0 += dx / d * (d - 끝); 손.y0 += dy / d * (d - 끝); }   // 손가락이 멀리 가면 조이스틱이 따라온다
  });
  const 놓기 = e => { if (손 && e.pointerId === 손.id) 손 = null; };
  cv.addEventListener('pointerup', 놓기); cv.addEventListener('pointercancel', 놓기);
  const 방향키 = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  addEventListener('keydown', e => {
    if (e.repeat && !방향키[e.code]) return;
    if (방향키[e.code]) { 키.add(e.code); if (모드 === '하기') e.preventDefault(); }
    else if (모드 === '하기' && e.code === 'Space') { e.preventDefault(); 닫기(); }
    else if (모드 === '하기' && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC')) 낮추기();
  });
  addEventListener('keyup', e => 키.delete(e.code)); addEventListener('blur', () => { 키.clear(); 손 = null; });
  function 입력() {
    let x = 0, y = 0; for (const k of 키) { x += 방향키[k][0]; y += 방향키[k][1]; }
    if (손) { const dx = (손.x - 손.x0) / 40, dy = (손.y - 손.y0) / 40, d = Math.hypot(dx, dy); if (d > 0.22) { const m = Math.max(0.55, Math.min(1, d)) / d; x = dx * m; y = dy * m; } }
    const d = Math.hypot(x, y); return d > 1 ? { x: x / d, y: y / d } : { x, y };
  }
  const 누름 = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.소리깨우기(); f(); });
  누름('shut', () => 닫기()); 누름('low', () => 낮추기());
  for (const id of ['shut', 'low']) $(id).addEventListener('contextmenu', e => e.preventDefault());
  function 닫기() { if (모드 === '하기' && s) { if (T.문닫기(s)) 배운.닫기 = (배운.닫기 || 0) + 1; } }
  function 낮추기() { if (모드 !== '하기' || !s) return; s.낮춤 = !s.낮춤; if (s.낮춤) 배운.낮추기 = true; 울림(s.낮춤 ? '낮춤' : '일어섬'); }

  /* ── 판 흐름 ── */
  const 보임 = id => { for (const o of document.querySelectorAll('.ov')) o.classList.toggle('on', o.id === id); const 하는중 = 모드 === '하기' || 모드 === '층'; $('acts').hidden = !하는중; $('acts').style.display = 하는중 ? '' : 'none'; $('hud').style.display = 하는중 ? '' : 'none'; };
  function 층으로(단계, 이어) {
    s = T.시작(씨앗, 단계, { ...이어, 느림: G.천천히 ? 0.6 : 1 }); 카 = [s.x, s.y]; 글들 = []; 밝 = s.층.방들.map(r => (s.본.has(r.id) ? 1 : 0)); G.효과비움(); 바닥그림 = null;
    모드 = '층'; 쉼 = 0.9; $('floorBig').textContent = T.층수 - 단계 + '층'; $('floorMsg').textContent = 단계 === 0 ? '초록색 계단을 찾아용!' : ['', '불길이 빨라져요', '연기가 많아져요', '조금만 더!', '마지막 층이에요'][단계];
    $('tip').hidden = true; 알림때 = 0; 머리줄(); 보임('floorIn'); 울림('층'); if (!단계) 울림('벨'); $('bld').innerHTML = Array.from({ length: T.층수 }, (_, i) => `<i class="${i === 단계 ? 'on' : i < 단계 ? 'past' : ''}"></i>`).join('');
  }
  function 머리줄() { $('breathIn').style.transform = `scaleX(${s.숨})`; $('breath').classList.toggle('low', s.숨 < 0.35); $('breath').setAttribute('aria-valuenow', Math.round(s.숨 * 100)); $('score').textContent = s.점수.toLocaleString(); $('floor').textContent = T.층수 - s.층.단계 + '층'; }
  function 새판(매일) {
    날마다 = 매일; 씨앗 = 매일 ? 오늘() : 1 + Math.floor(Math.random() * 1e6); 층으로(0);
  }
  const 까닭 = {   // 이렇게 해요: 공식 자료와 대조한 2 연기대피 · 3 아파트화재의 문장을 줄여 쓴다
    불: { 왜: '불길에 닿았어요.', 줄: ['불이 나면 문을 닫고 나와 계단으로 대피해요.', '손잡이는 손등으로 먼저 만져 봐요.'], 출처: '소방청 아파트 화재 피난행동요령' },
    연기: { 왜: '연기를 너무 많이 마셨어요.', 줄: ['젖은 수건이나 옷소매로 코와 입을 막고, 몸을 낮춰 유도등을 따라가요.', '계단으로 대피해요. 엘리베이터는 절대 타지 않아요.'], 출처: '소방청' },
    승강기: { 왜: '엘리베이터를 탔어요.', 줄: ['계단으로 대피해요. 엘리베이터는 절대 타지 않아요.'], 출처: '소방청' }
  };
  function 끝(이김) {
    모드 = '끝'; 손 = null;
    const 내려감 = 이김 ? T.층수 : s.층.단계, 최고 = 읽기(), 표 = 날마다 ? (최고.날 === 오늘() ? 최고.오늘 || 0 : 0) : 최고.모두 || 0, 새 = s.점수 > 표;
    if (날마다) { 최고.날 = 오늘(); 최고.오늘 = Math.max(표, s.점수); } 최고.모두 = Math.max(최고.모두 || 0, s.점수); 쓰기(최고);
    $('end').classList.toggle('win', 이김); $('endTag').textContent = 이김 ? '탈출 성공!' : '아차!';
    const c = 이김 ? { 왜: '밖으로 무사히 나왔어요!', 줄: ['불이 나면 문을 닫고 나와 계단으로 대피해요.', '젖은 수건이나 옷소매로 코와 입을 막고, 몸을 낮춰요.'], 출처: '소방청' } : 까닭[s.끝];
    $('endWhy').textContent = 이김 ? c.왜 : `${T.층수 - s.층.단계}층에서 ${c.왜}`;
    $('stats').innerHTML = `<div><b>${s.점수.toLocaleString()}</b>${새 && s.점수 ? '새 기록!' : '점수'}</div><div><b>${내려감}</b>내려온 층</div><div><b>${s.문닫음}</b>닫은 문</div>`;
    $('endList').innerHTML = c.줄.map(x => `<li>${x}</li>`).join(''); $('endSrc').textContent = '출처: ' + c.출처;
    $('endPic').hidden = 이김 || !(window.게임그림 && 게임그림['나-기침']); if (!$('endPic').hidden) $('endPic').src = 게임그림['나-기침'];
    보임('end'); 울림(이김 ? '이김' : s.끝 === '승강기' ? '승강기' : '짐'); if (이김) G.꽃가루(); $('again').focus({ preventScroll: true });
  }
  function 배경판() { s = T.시작(오늘(), 3); for (let i = 0; i < 160 && !s.끝; i++) { s.숨 = 1; s.덴 = 1; T.갱신(s, 0.05, { x: 0, y: 0 }); } s.끝 = null; s.사건.length = 0; }
  function 불곳() { const W = s.층.W; let n = 0, x = 0, y = 0; s.불.forEach((v, k) => { if (v > 0.2) { n++; x += k % W; y += k / W | 0; } }); return n ? [x / n + 0.5, y / n + 3.5] : [s.x, s.y]; }   // 불이 화면 위쪽(제목 뒤)에 오게
  function 처음() { 모드 = '처음'; const b = 읽기(); $('best').textContent = b.모두 ? `최고 ${b.모두.toLocaleString()}점` + (b.날 === 오늘() && b.오늘 ? ` · 오늘 ${b.오늘.toLocaleString()}점` : '') : ''; 배경판(); 카 = 불곳(); 밝 = s.층.방들.map(() => 1); 바닥그림 = null; 보임('start'); }
  $('goDaily').onclick = () => { G.소리깨우기(); 새판(true); }; $('goAny').onclick = () => { G.소리깨우기(); 새판(false); };
  $('again').onclick = () => { G.소리깨우기(); 층으로(0); }; $('home').onclick = 처음;

  for (const [id, 이름] of [['start', '탈출-시작'], ['end', '탈출-성공']]) { const u = window.게임그림 && 게임그림[이름]; if (u) { $(id).style.setProperty('--art', `url("${u.startsWith('data:') ? u : new URL(u, location.href)}")`); $(id).classList.add('art'); } }
  const 울림 = (이름, x, 세기) => G.탈출소리.소리(이름, x === undefined ? 0 : Math.max(-1, Math.min(1, (x - s.x) / 6)), 세기);
  /* ── 화면 좌표 ── */
  const 화x = x => G.W / 2 + (x - 카[0]) * S, 화y = y => G.H * 0.5 + (y - 카[1]) * S * 눌;
  const 글 = (말, x, y, 색 = '#fff', 크기 = 22) => 글들.push({ 말, x, y, t: 0, 색, 크기 });

  function 사건들() {
    for (const e of s.사건) {
      const x = e.k !== undefined ? e.k % s.층.W + 0.5 : s.x, y = e.k !== undefined ? (e.k / s.층.W | 0) + 0.5 : s.y, X = 화x(x), Y = 화y(y);
      if (e.종류 === '닫음') {
        닫는때 = 0.35; 울림('문닫음', x); G.진동(20); 흔들 = Math.max(흔들, e.아슬 ? 8 : 4); for (let i = 0; i < 9; i++) G.알갱이({ x: X + (Math.random() - 0.5) * S, y: Y + (Math.random() - 0.5) * S * 0.6, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 50, 크기: 6, 삶: 0.5, 모양: '연기', 색: '#E9D3B4', 진하기: 0.55 });
        if (e.아슬) { 글('아슬아슬! +' + e.점, x, y - 0.6, '#FFD34D', 27); 느림 = 0.35; G.반짝(X, Y, '#FFD34D'); 울림('아슬', x); } else if (e.점) 글('+' + e.점, x, y - 0.5, '#BFF0D2');
      } else if (e.종류 === '열림') 울림('문열림', x);
      else if (e.종류 === '뜨거움') { 글('손잡이가 뜨거워용!', x, y - 0.8, '#FF9A5A', 22); 알림('열지 말고 다른 길로 가용!', true, 2); 울림('뜨거움', x); G.진동(30); }
      else if (e.종류 === '문탐') { if (s.본.has(s.층.방[T.문(s, e.k).a]) || s.본.has(s.층.방[T.문(s, e.k).b])) { 울림('문탐', x); 흔들 = Math.max(흔들, 5); } }
      else if (e.종류 === '뒤불') { 울림('뒤불', x); 흔들 = 6; if (s.층.단계 === 0) 알림('뒤에서 불길이 와용! 어서 움직여용', true, 3); }
      else if (e.종류 === '뎀') { 흔들 = 12; 울림('뎀'); G.진동(80); 글('앗 뜨거!', s.x, s.y - 1, '#FF7A4A', 26); }
      else if (e.종류 === '벨') { 울림('벨', x); 글('비상벨! +200', x, y - 0.6, '#FFD34D', 24); 알림('계단 가는 길이 켜졌어용!', false, 3); }
      else if (e.종류 === '수건') { 울림('수건', x); 글('젖은 수건! +50', x, y - 0.6, '#BFE6FF', 23); }
      else if (e.종류 === '계단') { 울림('계단', x); G.반짝(X, Y, '#7BE0A6', 14); }
    }
    s.사건.length = 0;
  }
  function 알림(말, 급해, 초 = 0) { const o = $('tip'); if (o.textContent !== 말 || o.hidden) { o.textContent = 말; o.hidden = false; o.classList.toggle('warn', !!급해); } 알림때 = Math.max(알림때, 초); }

  // 처음 하는 사람에게 지금 할 일 하나만 알려 준다. 해 본 것은 다시 말하지 않는다
  function 안내(dt) {
    알림때 -= dt; const 문 = T.닫을문(s), k = (s.y | 0) * s.층.W + (s.x | 0), 짙 = s.연기[k], 단추 = $('shut');
    const 쫓김 = 문 && s.불.some((v, j) => v > 0.2 && Math.hypot(j % s.층.W - 문.k % s.층.W, (j / s.층.W | 0) - (문.k / s.층.W | 0)) < 4);
    단추.classList.toggle('off', !문); 단추.classList.toggle('hot', !!쫓김); 단추.classList.toggle('pulse', !!문 && (쫓김 || !(배운.닫기 > 1)));
    $('low').classList.toggle('on', s.낮춤); $('low').setAttribute('aria-pressed', s.낮춤); $('low').lastElementChild.textContent = s.낮춤 ? '일어서기' : '낮추기';
    $('low').classList.toggle('pulse', !s.낮춤 && 짙 > 0.35);
    if (알림때 > 0) return;
    if (s.층.단계 === 0 && s.t < 0.05) 알림('화면을 밀어서 움직여용', false);
    else if (!s.낮춤 && 짙 > 0.35 && (!배운.낮추기 || s.서서마심 > 1.2)) 알림('연기예요! 낮추기를 눌러용', true, 1);
    else if (문 && !(배운.닫기 > 1) && s.t > 0.5) 알림('지나온 문을 닫아용!', !!쫓김, 0.6);
    else if (s.낮춤 && 짙 < 0.12 && s.t > 2) 알림('연기가 없어요. 일어서서 빨리 가용', false, 0.5);
    else $('tip').hidden = true;
  }

  /* ── 그리기 ── 바닥·벽은 밝은 색으로 그린 뒤 '빛 지도'를 곱해 어둡게 한다. 그래서 불·계단 둘레만 환하고 나머지는 정전된 밤 건물처럼 보인다 */
  const 난 = (k, n = 1) => { const v = Math.sin((k + 1) * 127.1 + n * 311.7 + s.층.씨앗 % 997) * 43758.5453; return v - Math.floor(v); };   // 칸마다 늘 같은 꾸밈
  const 도화지 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const 색 = { 벽위: '#7A5343', 벽끝: '#A0755F', 어둠: '#120D18' };
  const 문같음 = v => v === 칸.문 || v === 칸.바닥 || v === 칸.가구;

  // 바닥 무늬(칸 하나짜리 그림 4장씩): 마루 · 카펫 · 타일 · 복도
  const 무늬 = {};
  for (const [이름, 바탕, 그려] of [
    ['마루', '#DDB483', (q, i) => { for (let j = 0; j < 3; j++) { q.fillStyle = ['rgba(120,66,24,.10)', 'rgba(255,240,210,.16)', 'rgba(120,66,24,.04)'][(i + j) % 3]; q.fillRect(0, j * 29, 96, 29); q.fillStyle = 'rgba(94,50,20,.34)'; q.fillRect(0, j * 29, 96, 1.6); q.fillRect((i * 37 + j * 53) % 96, j * 29, 1.6, 29); q.strokeStyle = 'rgba(110,62,26,.13)'; q.lineWidth = 1.2; q.beginPath(); q.moveTo(0, j * 29 + 11); q.bezierCurveTo(30, j * 29 + 7, 60, j * 29 + 18, 96, j * 29 + 11); q.stroke(); } }],
    ['카펫', '#8E9DB0', (q, i) => { for (let n = 0; n < 260; n++) { q.fillStyle = n % 2 ? 'rgba(255,255,255,.10)' : 'rgba(30,40,64,.10)'; q.fillRect((n * 37.7 + i * 11) % 96, (n * 23.3 + i * 7) % 87, 3, 2); } if (i % 2) { q.fillStyle = 'rgba(255,255,255,.05)'; q.fillRect(0, 0, 96, 87); } }],
    ['타일', '#E4E1D8', q => { q.strokeStyle = 'rgba(96,86,78,.32)'; q.lineWidth = 2; q.strokeRect(0, 0, 48, 43.5); q.strokeRect(48, 43.5, 48, 43.5); q.strokeRect(0, 0, 96, 87); q.fillStyle = 'rgba(120,170,190,.16)'; q.fillRect(0, 0, 48, 43.5); q.fillRect(48, 43.5, 48, 43.5); q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(5, 4, 20, 4); q.fillRect(53, 47, 20, 4); }],
    ['복도', '#CFC6B6', (q, i) => { for (let n = 0; n < 70; n++) { q.fillStyle = ['rgba(120,90,70,.28)', 'rgba(255,255,255,.5)', 'rgba(90,96,104,.24)'][n % 3]; q.beginPath(); q.arc((n * 41.3 + i * 17) % 96, (n * 29.9 + i * 31) % 87, 1 + n % 3 * 0.6, 0, 7); q.fill(); } q.strokeStyle = 'rgba(90,70,56,.28)'; q.lineWidth = 1.6; q.strokeRect(0, 0, 96, 87); }]
  ]) 무늬[이름] = [0, 1, 2, 3].map(i => { const [c, q] = 도화지(96, 87); q.fillStyle = 바탕; q.fillRect(0, 0, 96, 87); 그려(q, i); return c; });
  const 바닥종류 = id => (s.층.방들[id].복도 ? '복도' : ['마루', '카펫', '타일', '마루'][Math.floor(난(id, 5) * 4)]);
  const 그늘 = 세로 => { const [c, q] = 도화지(64, 64), a = 세로 ? q.createLinearGradient(0, 0, 0, 64) : q.createLinearGradient(0, 0, 64, 0); a.addColorStop(0, 'rgba(40,18,20,.5)'); a.addColorStop(1, 'rgba(40,18,20,0)'); q.fillStyle = a; q.fillRect(0, 0, 64, 64); return c; };
  const 위그늘 = 그늘(true), 옆그늘 = 그늘(false);
  const 벽지 = (() => { const [c, q] = 도화지(64, 64), a = q.createLinearGradient(0, 0, 0, 64); a.addColorStop(0, '#FBEFD9'); a.addColorStop(1, '#E3C8A2'); q.fillStyle = a; q.fillRect(0, 0, 64, 64); q.fillStyle = '#B07F56'; q.fillRect(0, 51, 64, 13); q.fillStyle = 'rgba(255,255,255,.3)'; q.fillRect(0, 51, 64, 2.5); return c; })();

  // 불꽃 그림 10장을 미리 만들어 둔다(칸마다 새로 그리면 느린 폰에서 끊긴다)
  const 불그림 = Array.from({ length: 10 }, (_, i) => {
    const [c, q] = 도화지(112, 150), t = i / 10 * Math.PI * 2, 밑 = 138;
    const 혀 = (x, 폭, 높, 색들, 위상) => {
      const 흔 = Math.sin(t + 위상) * 폭 * 0.26, h = 높 * (0.86 + 0.14 * Math.sin(t * 2 + 위상)), a = q.createLinearGradient(0, 밑, 0, 밑 - h); 색들.forEach((v, n) => a.addColorStop(n / (색들.length - 1), v)); q.fillStyle = a;
      q.beginPath(); q.moveTo(x - 폭 / 2, 밑 - 6); q.bezierCurveTo(x - 폭 * 0.66, 밑 - h * 0.45, x - 폭 * 0.06 + 흔, 밑 - h * 0.62, x + 흔 * 1.4, 밑 - h); q.bezierCurveTo(x + 폭 * 0.2 + 흔, 밑 - h * 0.6, x + 폭 * 0.66, 밑 - h * 0.45, x + 폭 / 2, 밑 - 6); q.quadraticCurveTo(x, 밑 + 6, x - 폭 / 2, 밑 - 6); q.fill();
    };
    const 겉 = ['#FF9A2E', '#F4641F', '#D93A16'], 속 = ['#FFE27A', '#FFB52E', '#FF8420'], 심 = ['#FFFBE0', '#FFE880', '#FFD04A'];
    혀(30, 44, 84, 겉, 1); 혀(82, 44, 92, 겉, 3.4); 혀(56, 66, 130, 겉, 0); 혀(56, 44, 92, 속, 0.6); 혀(34, 24, 50, 속, 1.8); 혀(79, 24, 54, 속, 4); 혀(56, 24, 52, 심, 1);
    return c;
  });
  const 연기덩이 = [['64,56,68', .5], ['150,140,150', .3], ['92,82,94', .42]].map(([rgb, 진], i) => { const [c, q] = 도화지(96, 96); for (let n = 0; n < 8; n++) { const w = n * 0.785 + i, x = 48 + Math.cos(w) * 17 * (n % 2 ? 1 : 0.5), y = 48 + Math.sin(w) * 15, r = 24 + (n * 7 + i * 5) % 9, a = q.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, `rgba(${rgb},${진 * 0.6})`); a.addColorStop(1, `rgba(${rgb},0)`); q.fillStyle = a; q.fillRect(0, 0, 96, 96); } return c; });
  const 점빛 = rgb => { const [c, q] = 도화지(64, 64), a = q.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, `rgba(${rgb},1)`); a.addColorStop(0.4, `rgba(${rgb},.5)`); a.addColorStop(1, `rgba(${rgb},0)`); q.fillStyle = a; q.fillRect(0, 0, 64, 64); return c; };
  const 빛 = { 나: 점빛('255,236,208'), 불: 점빛('255,146,70'), 초록: 점빛('70,255,160'), 빨강: 점빛('255,80,60'), 파랑: 점빛('110,200,255') };
  const 작은판 = () => { const [c, q] = 도화지(4, 4); return { c, q, 그림: null }; };
  const 연기판 = 작은판(), 불빛판 = 작은판(), 빛판 = 작은판();
  let 바닥그림 = null, 보이는불 = [];

  // 칸 값(0~1)을 작은 그림으로 만들어 크게 늘리면 부드러운 구름이 된다
  function 구름(판, 값, rgb, 세기) {
    const { W, H } = s.층; if (판.c.width !== W || 판.c.height !== H) { 판.c.width = W; 판.c.height = H; 판.그림 = null; }
    if (!판.그림) 판.그림 = 판.q.createImageData(W, H); const d = 판.그림.data;
    for (let k = 0; k < W * H; k++) { d[k * 4] = rgb[0]; d[k * 4 + 1] = rgb[1]; d[k * 4 + 2] = rgb[2]; d[k * 4 + 3] = Math.min(255, 값(k) * 세기 * 255); }
    판.q.putImageData(판.그림, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(판.c, 화x(0), 화y(0), W * S, H * S * 눌);
  }
  const 보이는방 = k => { const id = s.층.방[k]; return id < 0 ? 0 : 밝[id]; };
  function 벽보임(k) { const { W, 판 } = s.층; let m = 0; for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (판[k + d] !== undefined) m = Math.max(m, 보이는방(k + d)); return m; }
  function 이웃연기(k) { const { W, 방 } = s.층; let a = 0, n = 0; for (const d of [1, -1, W, -W]) { const id = 방[k + d]; if (id >= 0) { a += s.연기[k + d] * 밝[id]; n++; } } return n ? a / n * 0.6 : 0; }

  // 유도등: 복도 벽에 붙은 초록 등. 가까운 계단 쪽(왼쪽·오른쪽)을 가리킨다. 불은 모른다(진짜 유도등처럼)
  function 유도등놓기() {
    const { W, 판, 방, 방들, 계단들 } = s.층, 거 = new Map(), 줄 = 계단들.map(c => c.앞); for (const k of 줄) 거.set(k, 0);
    while (줄.length) { const k = 줄.shift(); for (const d of [1, -1, W, -W]) if (!거.has(k + d) && (판[k + d] === 칸.바닥 || 판[k + d] === 칸.문)) { 거.set(k + d, 거.get(k) + 1); 줄.push(k + d); } }
    유도 = new Map();
    for (const r of 방들) if (r.복도) for (const k of r.칸들) { const w = k - W, x = k % W; if (판[w] !== 칸.벽 || x % 4 !== 2) continue; const l = 거.has(k - 1) ? 거.get(k - 1) : 99, o = 거.has(k + 1) ? 거.get(k + 1) : 99; if (l !== o) 유도.set(w, l < o ? -1 : 1); }
  }
  let 유도 = new Map();
  function 벽꾸밈(k, X, Y, h) {   // 벽 앞면에 붙는 것: 유도등 · 액자 · 게시판 · 시계
    const cx = X + S / 2, cy = Y + h * 0.4;
    if (유도.has(k)) { const w = S * 0.72, e = h * 0.56, 쪽 = 유도.get(k); g.fillStyle = '#fff'; G.둥근네모(g, cx - w / 2 - 2, cy - e / 2 - 2, w + 4, e + 4, 4); g.fill(); g.fillStyle = '#0F9A52'; G.둥근네모(g, cx - w / 2, cy - e / 2, w, e, 3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx - 쪽 * w * 0.28, cy); g.lineTo(cx + 쪽 * w * 0.26, cy); g.moveTo(cx + 쪽 * w * 0.06, cy - e * 0.26); g.lineTo(cx + 쪽 * w * 0.28, cy); g.lineTo(cx + 쪽 * w * 0.06, cy + e * 0.26); g.stroke(); return; }
    if (k < s.층.W) { if (k % 3 === 1) 그림놓기('탈출-창문', cx, Y + h * 0.84, h * 0.86, S * 0.86); return; }   // 창문은 건물 바깥벽(맨 윗줄)에만
    const v = 난(k, 2); if (v > 0.3) return;
    if (v < 0.13) { const w = S * 0.5, e = h * 0.56; g.fillStyle = '#8A5A38'; g.fillRect(cx - w / 2, cy - e / 2, w, e); g.fillStyle = ['#A9C4D6', '#E9C39A', '#B9C59A'][k % 3]; g.fillRect(cx - w / 2 + 3, cy - e / 2 + 3, w - 6, e - 6); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(cx + w * 0.14, cy - e * 0.08, e * 0.13, 0, 7); g.fill(); }
    else if (v < 0.21) { const w = S * 0.76, e = h * 0.58; g.fillStyle = '#9A6B43'; g.fillRect(cx - w / 2, cy - e / 2, w, e); g.fillStyle = '#C79A68'; g.fillRect(cx - w / 2 + 2.5, cy - e / 2 + 2.5, w - 5, e - 5); for (let i = 0; i < 3; i++) { g.fillStyle = ['#FFF6E0', '#F4C9B0', '#CFE0EA'][i]; g.fillRect(cx - w * 0.36 + i * w * 0.26, cy - e * 0.24, w * 0.18, e * 0.42); } }
    else { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, h * 0.3, 0, 7); g.fill(); g.strokeStyle = '#6B4838'; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - h * 0.18); g.moveTo(cx, cy); g.lineTo(cx + h * 0.13, cy + h * 0.06); g.stroke(); }
  }

  function 표지(x, y, 색칠, 꼴) {   // 문 위에 뜨는 네모 표지(계단·승강기·비상벨)
    const w = S * 0.8; g.fillStyle = 'rgba(20,10,16,.35)'; G.둥근네모(g, x - w / 2 - 3, y - w / 2 + 1, w + 6, w + 6, 10); g.fill(); g.fillStyle = '#fff'; G.둥근네모(g, x - w / 2 - 3, y - w / 2 - 3, w + 6, w + 6, 10); g.fill(); g.fillStyle = 색칠; G.둥근네모(g, x - w / 2, y - w / 2, w, w, 8); g.fill();
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = Math.max(3, S * 0.09); g.lineCap = g.lineJoin = 'round'; const u = w / 10;
    g.beginPath();
    if (꼴 === '계단') { g.moveTo(x - 3.4 * u, y - 2.6 * u); g.lineTo(x - 1.2 * u, y - 2.6 * u); g.lineTo(x - 1.2 * u, y - 0.2 * u); g.lineTo(x + 1.1 * u, y - 0.2 * u); g.lineTo(x + 1.1 * u, y + 2.4 * u); g.lineTo(x + 3.4 * u, y + 2.4 * u); g.stroke(); }
    else if (꼴 === '승강기') { for (const q of [-1, 1]) { g.moveTo(x - 2 * u, y + q * 0.9 * u); g.lineTo(x, y + q * 3 * u); g.lineTo(x + 2 * u, y + q * 0.9 * u); g.closePath(); } g.fill(); }
    else { g.arc(x, y - 0.3 * u, 2.4 * u, Math.PI, 0); g.lineTo(x + 3 * u, y + 2 * u); g.lineTo(x - 3 * u, y + 2 * u); g.closePath(); g.fill(); g.beginPath(); g.arc(x, y + 2.9 * u, 0.9 * u, 0, 7); g.fill(); }
  }
  // 받은 그림의 이름과 화면 높이(칸의 몇 배). 게임/img 에 없으면 도형으로 그린다
  const 그림이름 = { 가구: [['탈출-책상', 1.05], ['탈출-상자', 1.15], ['탈출-화분', 1.3], ['탈출-소파', 1.05]] };
  const 그림놓기 = (이름, x, 밑, h, 폭) => { const im = G.그림(이름); if (!im) return false; const w = 폭 || h * im.naturalWidth / im.naturalHeight, hh = h || w * im.naturalHeight / im.naturalWidth; g.drawImage(작게(이름, im, w, hh), x - w / 2, 밑 - hh, w, hh); return true; };
  // 큰 그림을 매 장면 줄여 그리면 느린 폰에서 끊긴다: 쓰는 크기로 한 번만 줄여 둔다
  const 줄인 = new Map();
  function 작게(이름, im, w, h) { const W = Math.max(1, Math.round(w * DPR)), H = Math.max(1, Math.round(h * DPR)), 열쇠 = 이름 + W + 'x' + H; if (!줄인.has(열쇠)) { if (줄인.size > 80) 줄인.clear(); const [c, q] = 도화지(W, H); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, W, H); 줄인.set(열쇠, c); } return 줄인.get(열쇠); }
  const 네모 = (x, y, w, h, r, c) => { g.fillStyle = c; G.둥근네모(g, x, y, w, h, r); g.fill(); };
  function 가구그림(f, x, y) {
    const 탐 = Math.min(1, s.탄[f.k] / 5), 검 = 탐 > 0.4, u = S / 10, 그 = 그림이름.가구[f.꼴], c = (a, b) => (검 ? b : a); G.그림자(g, x, y + 3.4 * u, 5 * u, 1.7 * u);
    if (!검 && 그림놓기(그[0], x, y + 4.2 * u, S * 그[1])) return;
    if (f.꼴 === 0) {   // 책상 + 노트북
      네모(x - 4.4 * u, y - 0.6 * u, 8.8 * u, 4.6 * u, 4, c('#8A5B36', '#2C1D18')); 네모(x - 4.7 * u, y - 4.2 * u, 9.4 * u, 5.2 * u, 5, c('#C48E58', '#46322A')); 네모(x - 4.7 * u, y - 4.2 * u, 9.4 * u, 1 * u, 3, c('#DDAD78', '#5A4238'));
      if (!검) { 네모(x - 2.3 * u, y - 6.3 * u, 4.6 * u, 3.4 * u, 3, '#3C434E'); 네모(x - 1.9 * u, y - 5.9 * u, 3.8 * u, 2.6 * u, 2, '#9FC6DC'); 네모(x - 2.6 * u, y - 2.7 * u, 5.2 * u, 1.3 * u, 2, '#C9CDD3'); 네모(x + 3 * u, y - 3.4 * u, 1.2 * u, 1.6 * u, 2, '#E9694A'); }
    } else if (f.꼴 === 1) {   // 상자 더미
      네모(x - 4 * u, y - 2.6 * u, 8 * u, 6.4 * u, 4, c('#A87643', '#2C1D18')); 네모(x - 4 * u, y - 4.6 * u, 8 * u, 4 * u, 4, c('#D2A067', '#46322A')); if (!검) { 네모(x - 0.8 * u, y - 4.6 * u, 1.6 * u, 8.4 * u, 1, 'rgba(255,240,205,.6)'); 네모(x - 2.8 * u, y - 7.6 * u, 5 * u, 4.6 * u, 4, '#BF8B54'); 네모(x - 2.8 * u, y - 8.2 * u, 5 * u, 2.4 * u, 3, '#E0B47E'); }
    } else if (f.꼴 === 3) {   // 1인 소파
      네모(x - 4.4 * u, y - 5.6 * u, 8.8 * u, 7 * u, 8, c('#5F7F78', '#33261F')); 네모(x - 3 * u, y - 2.2 * u, 6 * u, 4.4 * u, 5, c('#86A79F', '#46322A')); 네모(x - 4.8 * u, y - 2.8 * u, 2.4 * u, 6.4 * u, 6, c('#6F918A', '#3A2A24')); 네모(x + 2.4 * u, y - 2.8 * u, 2.4 * u, 6.4 * u, 6, c('#6F918A', '#3A2A24')); 네모(x - 2.6 * u, y + 1.6 * u, 5.2 * u, 2 * u, 3, c('#5F7F78', '#2C1D18'));
    } else {   // 화분
      네모(x - 2.4 * u, y - 0.2 * u, 4.8 * u, 4 * u, 5, c('#C46A48', '#2C1D18')); 네모(x - 2.9 * u, y - 1 * u, 5.8 * u, 1.6 * u, 4, c('#DB8260', '#46322A')); for (const [a, b, r] of [[-2.2, -3.4, 2.5], [2.2, -3.6, 2.5], [0, -5.4, 2.9], [0, -2.9, 2.4]]) { g.fillStyle = 검 ? '#33261F' : r > 2.6 ? '#94A05A' : '#7B8746'; g.beginPath(); g.arc(x + a * u, y + b * u, r * u, 0, 7); g.fill(); }
    }
  }

  function 문그림(m, x, y, 보, 보임) {   // 보임: 옆 방에 가 봤는지(안 가 본 문은 뜨거운지 알 수 없다)
    const { W } = s.층, 가로 = m.b - m.a !== 2, 위 = y + S * 눌 / 2 - 벽높, 밑 = y + S * 눌 / 2;   // 가로: 위아래 방을 잇는 문(가로로 놓인 벽)
    g.globalAlpha = 보; g.drawImage(무늬.마루[0], x - S / 2 - 0.4, y - S * 눌 / 2 - 0.4, S + 0.8, S * 눌 + 0.8); g.fillStyle = 'rgba(60,30,18,.35)'; g.fillRect(x - S / 2, y - S * 눌 / 2, S, S * 눌);
    const 뜨 = !m.열림 && 보임 && T.뜨거움(s, m), 문색 = m.탐 ? '#2E211C' : 뜨 ? '#D8431F' : '#C98445', 밝은 = m.탐 ? '#43322A' : 뜨 ? '#FF7A48' : '#E3A768', 진한 = 뜨 ? '#9E2A10' : '#94592B', 틀 = '#FFF1D8';
    if (m.열림) {
      if (m.탐) { g.fillStyle = 문색; g.fillRect(x - S * 0.42, y - S * 0.05, S * 0.84, S * 0.14); g.fillRect(x - S * 0.2, y + S * 0.12, S * 0.5, S * 0.1); }
      else if (가로) { 네모(x - S * 0.5, 위 - S * 0.62, S * 0.1, 벽높 + S * 0.62, 2, 틀); 네모(x + S * 0.4, 위 - S * 0.62, S * 0.1, 벽높 + S * 0.62, 2, 틀); 네모(x - S * 0.42, 위 - S * 0.95, S * 0.17, 벽높 + S * 0.75, 3, 문색); 네모(x - S * 0.42, 위 - S * 0.95, S * 0.06, 벽높 + S * 0.75, 2, 밝은); }
      else { 네모(x - S * 0.46, 위 - S * 0.34, S * 0.92, 벽높 * 0.95, 3, 문색); 네모(x - S * 0.46, 위 - S * 0.34, S * 0.92, 벽높 * 0.18, 2, 밝은); }
    } else if (가로 && 그림놓기('탈출-문', x, 밑, 0, S * 0.98)) {
      if (뜨) G.빛(g, x, 밑 - S * 0.6, S * 0.9, '255,70,20', 0.75);
    } else if (가로) {
      const t = 위 - S * 0.14, h = 밑 - t; 네모(x - S * 0.5, t - S * 0.06, S, h + S * 0.06, 4, 틀); 네모(x - S * 0.41, t, S * 0.82, h, 3, 문색); 네모(x - S * 0.41, t, S * 0.82, h * 0.12, 2, 밝은);
      g.strokeStyle = 진한; g.lineWidth = 2; G.둥근네모(g, x - S * 0.3, t + h * 0.22, S * 0.6, h * 0.27, 3); g.stroke(); G.둥근네모(g, x - S * 0.3, t + h * 0.59, S * 0.6, h * 0.27, 3); g.stroke();
    } else { 네모(x - S * 0.3, 위 - S * 0.52, S * 0.6, 밑 - 위 + S * 0.52, 4, 틀); 네모(x - S * 0.21, 위 - S * 0.47, S * 0.42, 밑 - 위 + S * 0.44, 3, 문색); 네모(x - S * 0.21, 위 - S * 0.47, S * 0.42, S * 0.5, 3, 밝은); }
    if (!m.열림 && 보임) {
      if (m.버팀 < 0.98) { const a = 1 - m.버팀; g.fillStyle = `rgba(24,8,4,${0.8 * a})`; g.fillRect(x - (가로 ? S * 0.41 : S * 0.21), 위 - S * (가로 ? 0.14 : 0.47), 가로 ? S * 0.82 : S * 0.42, (밑 - 위) + S * (가로 ? 0.14 : 0.44)); g.strokeStyle = `rgba(255,150,50,${a})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - S * 0.12, 위 - S * 0.05); g.lineTo(x + S * 0.05, 위 + 벽높 * 0.35); g.lineTo(x - S * 0.06, 위 + 벽높 * 0.6); g.lineTo(x + S * 0.1, 밑 - 2); g.stroke(); }   // 타들어 가며 금이 간다
      const kx = x + (가로 ? S * 0.29 : 0), ky = 가로 ? 위 + 벽높 * 0.46 : y + S * 0.1; if (뜨) G.빛(g, kx, ky, S * (0.62 + 0.1 * Math.sin(G.때 * 5)), '255,120,40', 0.85); g.fillStyle = 뜨 ? '#FFD9A0' : '#FFE08A'; g.beginPath(); g.arc(kx, ky, S * 0.085, 0, 7); g.fill(); g.strokeStyle = 뜨 ? '#7A1C08' : '#8A5A1E'; g.lineWidth = 1.5; g.stroke();
    }
    g.globalAlpha = 1;
  }
  function 불그리기(k, x, y) {
    const v = s.불[k]; if (v <= 0.02) return; const i = (G.때 * 12 + k * 2.7 | 0) % 10, 결 = (k * 0.618) % 1, h = S * (0.75 + 0.95 * v) * (0.85 + 0.5 * 결), w = h * (0.9 - 0.2 * 결);   // 칸마다 크기를 달리해 무늬처럼 보이지 않게
    const X = x + Math.sin(k * 7.1) * S * 0.18, Y = y + S * (0.36 + 0.1 * Math.sin(k * 3.3)); g.globalAlpha = Math.min(1, v * 1.8); g.drawImage(불그림[i], X - w / 2, Y - h * 0.94, w, h); g.globalAlpha = 1; 보이는불.push([X, Y, v, k, i, X - w / 2, Y - h * 0.94, w, h]);
  }
  function 빛비추기() {   // 어두운 푸른빛 위에 빛을 더한 작은 그림을 장면에 곱한다
    const r = 0.25, w = Math.ceil(G.W * r), h = Math.ceil(G.H * r), { c, q } = 빛판; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = 모드 === '처음' ? 'rgb(150,136,168)' : 'rgb(122,116,160)'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'lighter';
    const 놓 = (im, x, y, R, a) => { q.globalAlpha = Math.min(1, a); q.drawImage(im, (x - R) * r, (y - R * 눌) * r, R * 2 * r, R * 2 * 눌 * r); };
    if (모드 !== '처음') 놓(빛.나, 화x(s.x), 화y(s.y), S * 5.4, 0.95);
    for (const [x, y, v, k] of 보이는불) 놓(빛.불, x, y - S * 0.3, S * 2.9, 0.34 * v * (0.86 + 0.14 * Math.sin(G.때 * 9 + k)));
    for (const c2 of s.층.계단들) if (밝[c2.방] > 0.3) 놓(빛.초록, 화x(c2.k % s.층.W + 0.5), 화y((c2.k / s.층.W | 0) + 0.5), S * 2.6, 0.7);
    if (s.벨울림 > 0 && s.층.벨) 놓(빛.빨강, 화x(s.층.벨.k % s.층.W + 0.5), 화y((s.층.벨.k / s.층.W | 0) + 0.5), S * 5, 0.35 + 0.25 * Math.sin(G.때 * 5));   // 1초에 한 번이 안 되게 천천히
    if (s.수건있음 && 보이는방(s.층.수건) > 0.5) 놓(빛.파랑, 화x(s.층.수건 % s.층.W + 0.5), 화y((s.층.수건 / s.층.W | 0) + 0.5), S * 1.7, 0.6);
    g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, w / r, h / r); g.globalCompositeOperation = 'source-over';
  }

  function 그리기() {
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = 색.어둠; g.fillRect(0, 0, G.W, G.H); if (!s) return;
    const { W, H, 판, 방, 방들, 문들 } = s.층; 보이는불 = [];
    if (흔들 > 0.3 && !G.조용히) g.translate((Math.random() - 0.5) * 흔들, (Math.random() - 0.5) * 흔들);
    const x0 = Math.max(0, Math.floor(카[0] - G.W / S / 2 - 1)), x1 = Math.min(W - 1, Math.ceil(카[0] + G.W / S / 2 + 1)), y0 = Math.max(0, Math.floor(카[1] - G.H / S / 눌 / 2 - 1)), y1 = Math.min(H - 1, Math.ceil(카[1] + G.H / S / 눌 / 2 + 2));
    if (!바닥그림) { 바닥그림 = { 가구: new Map(s.층.가구들.map(f => [f.k, f])), 종류: 방들.map(r => 바닥종류(r.id)) }; 유도등놓기(); }

    // 바닥(칸 가장자리를 화소에 맞춘다: 겹치거나 벌어지면 흐린 방에 격자 줄이 생긴다)
    const 맞 = v => Math.round(v * DPR) / DPR;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = y * W + x, id = 방[k]; if (id < 0) continue; const 보 = Math.max(0.42, 밝[id]);   // 안 가 본 방은 흐릿한 밑그림(불과 연기는 안 보인다)
      const X = 맞(화x(x)), Y = 맞(화y(y)); g.globalAlpha = 보; g.drawImage(무늬[바닥그림.종류[id]][난(k) * 4 | 0], X, Y, 맞(화x(x + 1)) - X, 맞(화y(y + 1)) - Y);
      if (!문같음(판[k - W])) g.drawImage(위그늘, X - 0.4, Y - 0.4, S + 0.8, S * 0.42); if (!문같음(판[k - 1])) g.drawImage(옆그늘, X - 0.4, Y - 0.4, S * 0.34, S * 눌 + 0.8);
      if (s.탄[k] > 0 && 밝[id] > 0.3) { g.fillStyle = `rgba(30,14,10,${Math.min(0.72, s.탄[k] * 0.14)})`; g.beginPath(); g.ellipse(X + S / 2, Y + S * 눌 / 2, S * 0.72, S * 0.66, 0, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
    // 비상벨을 누르면 켜지는 길 안내
    if (s.벨울림 > 0) { const r = T.길찾기(s); if (r && r.값 < T.막힌값) r.길.forEach((k, i) => { if (!i) return; const a = r.길[i - 1], w = Math.atan2(((k / W | 0) - (a / W | 0)), k % W - a % W), p = (G.때 * 1.6 - i * 0.18) % 1; g.save(); g.translate(화x(k % W + 0.5), 화y((k / W | 0) + 0.5)); g.rotate(w); g.globalAlpha = 0.45 + 0.5 * (p < 0 ? p + 1 : p); g.strokeStyle = '#2BE07E'; g.lineWidth = S * 0.16; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-S * 0.14, -S * 0.2); g.lineTo(S * 0.12, 0); g.lineTo(-S * 0.14, S * 0.2); g.stroke(); g.restore(); }); }
    if (s.수건있음 && 보이는방(s.층.수건) > 0.5) { const X = 화x(s.층.수건 % W + 0.5), Y = 화y((s.층.수건 / W | 0) + 0.5); if (!G.세워(g, '젖은수건', X, Y + S * 0.35 - Math.abs(Math.sin(G.때 * 3)) * 4, S * 0.9)) 네모(X - S * 0.3, Y - S * 0.2, S * 0.6, S * 0.4, 6, '#8FCBEF'); }

    // 벽 · 문 · 불 · 사람: 뒤에서 앞으로
    const 나줄 = Math.floor(s.y + 0.27);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const k = y * W + x, v = 판[k], X = 화x(x), Y = 화y(y), cx = X + S / 2, cy = Y + S * 눌 / 2;
        if (v === 칸.바닥 || v === 칸.가구) { if (v === 칸.가구 && 보이는방(k) > 0.05) { g.globalAlpha = 보이는방(k); 가구그림(바닥그림.가구.get(k), cx, cy); g.globalAlpha = 1; } if (보이는방(k) > 0.3) 불그리기(k, cx, cy); continue; }
        const 보 = Math.max(0.46, 벽보임(k));
        if (v === 칸.문) { const 봄 = 벽보임(k) > 0.3; 문그림(문들.get(k), cx, cy, 보, 봄); if (봄) 불그리기(k, cx, cy); continue; }
        g.globalAlpha = 보; const 앞보임 = y + 1 < H && 문같음(판[k + W]), 앞Y = Y + S * 눌 - 벽높;
        if (앞보임) { g.drawImage(벽지, X - 0.4, 앞Y, S + 0.8, 벽높 + 0.5); if (v === 칸.벽) 벽꾸밈(k, X, 앞Y, 벽높); }
        const 문이름 = 앞보임 && (v === 칸.계단 ? '탈출-계단문' : v === 칸.승강기 ? '탈출-승강기' : ''), 있 = 문이름 && G.그림(문이름);
        if (앞보임 && !있 && v === 칸.계단) { 네모(X + S * 0.04, 앞Y - 2, S * 0.92, 벽높 + 2, 3, '#0E6B38'); 네모(X + S * 0.12, 앞Y + 2, S * 0.76, 벽높 - 2, 2, '#1FA35C'); }
        if (앞보임 && !있 && v === 칸.승강기) { 네모(X + S * 0.04, 앞Y - 2, S * 0.92, 벽높 + 2, 3, '#7D858D'); g.fillStyle = '#C6CCD1'; g.fillRect(X + S * 0.1, 앞Y + 2, S * 0.38, 벽높 - 2); g.fillRect(X + S * 0.52, 앞Y + 2, S * 0.38, 벽높 - 2); }
        g.fillStyle = v === 칸.계단 ? '#178A4B' : v === 칸.승강기 ? '#8C949C' : 색.벽위; g.fillRect(X - 0.5, Y - 벽높 + 0.5, S + 1, S * 눌 + 0.5);
        if (앞보임) { g.fillStyle = v === 칸.계단 ? '#39C27C' : 색.벽끝; g.fillRect(X - 0.5, 앞Y - 2.5, S + 1, 3); }
        g.fillStyle = 'rgba(214,160,132,.42)'; if (x > 0 && 문같음(판[k - 1])) g.fillRect(X - 0.5, Y - 벽높, 2, S * 눌); if (x + 1 < W && 문같음(판[k + 1])) g.fillRect(X + S - 1.5, Y - 벽높, 2, S * 눌);
        if (y > 0 && 문같음(판[k - W])) { g.fillStyle = 'rgba(30,12,14,.35)'; g.fillRect(X - 0.5, Y - 벽높, S + 1, 2.5); }
        if (있) 그림놓기(문이름, cx, Y + S * 눌, 0, S);
        g.globalAlpha = 1;
      }
      if (y === 나줄 && 모드 !== '처음') 나그리기();
    }

    빛비추기();
    // 연기: 부드러운 바탕 + 천천히 흐르는 덩어리(어두운 것과 밝은 것). 몸을 낮추면 연기 아래로 앞이 더 보인다
    const 흐 = s.낮춤 ? 0.3 : 0.62; 구름(연기판, k => (방[k] < 0 ? 이웃연기(k) : Math.min(1, s.연기[k]) * 밝[방[k]]), [58, 50, 62], 흐);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = y * W + x, d = 방[k] < 0 ? 0 : s.연기[k] * 밝[방[k]]; if (d < 0.18) continue; const R = S * (0.95 + 0.6 * 난(k, 3)), w = G.때 * (0.4 + 0.4 * 난(k, 4)) + k * 1.7; g.globalAlpha = Math.min(1, d) * (s.낮춤 ? 0.4 : 0.9); g.drawImage(연기덩이[k % 3], 화x(x + 0.5) - R + Math.cos(w) * S * 0.4, 화y(y + 0.35) - R + Math.sin(w * 0.8) * S * 0.3, R * 2, R * 2); }
    g.globalAlpha = 1;
    // 불은 연기를 뚫고 빛난다: 불빛을 한 번 더 더하고 불꽃을 겹쳐 그린다(연기에 묻히면 위험한 곳을 못 본다)
    g.globalCompositeOperation = 'lighter'; 구름(불빛판, k => s.불[k] * (보이는방(k) > 0.3 ? 1 : 0), [255, 96, 28], 0.42);
    for (const [, , v, , 그, X, Y, w, h] of 보이는불) { g.globalAlpha = 0.62 * Math.min(1, v * 1.8); g.drawImage(불그림[그], X, Y, w, h); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // 표지는 연기보다 앞에
    for (const [c, 색칠, 꼴] of [...s.층.계단들.map(c => [c, '#12924F', '계단']), [s.층.승강기, '#5E676F', '승강기'], [s.층.벨, s.벨눌림 ? '#8A7A70' : '#E0301C', '비상벨']]) {
      if (!c) continue; const 보 = 밝[c.방]; if (보 < 0.05) continue; const X = 화x(c.k % W + 0.5), Y = 화y((c.k / W | 0) + 0.5) - 벽높 * 0.75; g.globalAlpha = 보; if (꼴 === '계단') G.빛(g, X, Y, S * (1.6 + 0.15 * Math.sin(G.때 * 4)), '80,255,160', 0.5); 표지(X, Y, 색칠, 꼴); g.globalAlpha = 1;
    }
    if (s.미는 !== null && 모드 === '하기') { const X = 화x(s.미는 % W + 0.5), Y = 화y((s.미는 / W | 0) + 0.5) - 벽높 * 0.6; g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(X, Y, S * 0.62, 0, 7); g.stroke(); g.lineWidth = 6; g.strokeStyle = 판[s.미는] === 칸.승강기 ? '#FF5A3C' : '#fff'; g.beginPath(); g.arc(X, Y, S * 0.62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.미는때); g.stroke(); if (판[s.미는] === 칸.승강기) 작은글('엘리베이터는 안 돼용!', X, Y - S, '#FF9A5A', 21); }
    if (모드 === '하기' || 모드 === '층') 화살표();
    G.효과그리기(g);
    for (const e of 글들) { const p = e.t / 1.1, 커 = 1 + 0.35 * Math.max(0, 1 - e.t * 7); g.globalAlpha = Math.min(1, (1 - p) * 2.5); 작은글(e.말, 화x(e.x), 화y(e.y) - S * 0.9 * Math.sqrt(p), e.색, e.크기 * 커); g.globalAlpha = 1; }
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (s.숨 < 0.3 && 모드 === '하기') { const q = g.createRadialGradient(G.W / 2, G.H / 2, G.W * 0.45, G.W / 2, G.H / 2, G.H * 0.62), a = (0.3 - s.숨) * 1.6 * (0.75 + 0.25 * Math.sin(G.때 * 6)); q.addColorStop(0, 'rgba(190,30,10,0)'); q.addColorStop(1, `rgba(190,30,10,${a})`); g.fillStyle = q; g.fillRect(0, 0, G.W, G.H); }   // 1초에 한 번쯤 천천히(번쩍이지 않게)
    if (손 && 모드 === '하기') { const a = 손.x0, b = 손.y0; g.fillStyle = 'rgba(255,255,255,.14)'; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(a, b, 52, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(손.x, 손.y, 23, 0, 7); g.fill(); }
  }
  function 작은글(말, x, y, 색칠, 크기) { g.font = `900 ${크기}px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const w = g.measureText(말).width / 2 + 8; x = Math.max(w, Math.min(G.W - w, x)); g.lineWidth = 6; g.strokeStyle = 'rgba(32,12,14,.92)'; g.strokeText(말, x, y); g.fillStyle = 색칠; g.fillText(말, x, y); }

  function 나그리기() {
    const X = 화x(s.x), Y = 화y(s.y) + S * 0.24, h = S * 1.6; if (s.덴 > 0.1 && Math.sin(G.때 * 16) > 0.3) g.globalAlpha = 0.55;
    // 앞모습·낮춘 그림은 왼쪽을, 뒷모습 그림은 오른쪽을 보고 있다
    const 위로 = s.보는쪽[1] < 0, 뒤 = 위로 && !(s.낮춤 && !G.그림('나-낮춤뒤')), 달림 = s.걷는중 && !s.낮춤, 이름 = 닫는때 > 0 ? '나-문닫기' : 기침보임 > 0 && !s.낮춤 ? '나-기침' : s.수건 > 0 && !s.낮춤 && !뒤 ? '나-수건' : 달림 ? `나-달림${뒤 ? '뒤' : ''}${(G.때 * 9 | 0) % 4 + 1}` : s.낮춤 && 뒤 ? '나-낮춤뒤' : '', im = 이름 && G.그림(이름), 앞그림 = !뒤 || 이름 === '나-문닫기' || 이름 === '나-기침', 뒤집기 = 앞그림 ? s.보는쪽[0] > 0 : s.보는쪽[0] < 0;
    if (im) { const hh = h * (s.낮춤 ? 0.78 : 1), w = hh * im.naturalWidth / im.naturalHeight; G.그림자(g, X, Y, h * 0.22, h * 0.07); g.save(); g.translate(X, Y - (달림 && !G.조용히 ? Math.abs(Math.sin(G.때 * 22)) * h * 0.04 : 0)); if (뒤집기) g.scale(-1, 1); g.drawImage(작게(이름, im, w, hh), -w / 2, -hh, w, hh); g.restore(); }
    else G.사람(g, X, Y, h, { 뒤, 뒤집기, 낮춤: s.낮춤, 입막음: !s.낮춤 && s.수건 > 0, 튐: s.걷는중 && !G.조용히, 기울: s.걷는중 && !G.조용히 ? s.보는쪽[0] * 0.09 + Math.sin(G.때 * 13) * 0.05 : 0, t: G.때 * (s.낮춤 ? 0.8 : 1.3) }); g.globalAlpha = 1;
    if (s.수건 > 0) { g.strokeStyle = '#7CCBFF'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(X, Y - h * 0.4, S * 0.78, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.수건 / T.난이도.수건시간); g.stroke(); }
  }
  // 화면 밖 계단은 가장자리에 화살표로
  function 화살표() {
    const 크 = 52, 끝 = 크 * 0.95, 틈 = 크 * 1.55;   // 표지 크기 · 세모 끝까지 · 두 표지 사이
    let 지난 = null;
    for (const c of s.층.계단들) {
      const X = 화x(c.k % s.층.W + 0.5), Y = 화y((c.k / s.층.W | 0) + 0.5), 위 = 146, 밑 = G.H - 끝 - 4, 옆 = 끝 + 2, 보 = 밝[c.방];
      if (X > 10 && X < G.W - 10 && Y > 위 - 30 && Y < G.H - 10 && 보 > 0.5) continue;
      let x = Math.max(옆, Math.min(G.W - 옆, X)), y = Math.max(위, Math.min(밑, Y)); if (x > G.W - 120 - 끝 && y > G.H - 210 - 끝) x = G.W - 120 - 끝;   // 아래 단추를 가리지 않게
      if (지난 && Math.hypot(x - 지난[0], y - 지난[1]) < 틈) { if (y > G.H * 0.6 || y < G.H * 0.3) x = 지난[0] + (지난[0] - 틈 < 옆 ? 틈 : -틈); else y = 지난[1] + (지난[1] - 틈 < 위 ? 틈 : -틈); } 지난 = [x, y];
      const w = Math.atan2(Y - y, X - x), 멈 = Math.hypot(X - x, Y - y) < 8;
      if (!멈) { g.save(); g.translate(x, y); g.rotate(w); g.translate(크 * 0.4 * (1 / Math.max(Math.abs(Math.cos(w)), Math.abs(Math.sin(w))) - 1), 0); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(끝, 0); g.lineTo(크 * 0.53, 크 * -0.36); g.lineTo(크 * 0.53, 크 * 0.36); g.closePath(); g.fill(); g.restore(); }
      g.save(); g.translate(x, y); g.scale(크 / S, 크 / S); 표지(0, 0, '#12924F', '계단'); g.restore();
    }
  }

  /* ── 매 장면 ── */
  let 앞 = 0, 느린수 = 0;
  function 장면(때) {
    if (DPR > G.배 && 때 - 앞 > 26 && !document.hidden && ++느린수 > 90) { DPR = G.배; cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR); }   // 느린 폰: 조금 흐리게, 대신 끊기지 않게
    const dt0 = G.눕힘 ? 0 : Math.min(0.05, (때 - 앞) / 1000 || 0); 앞 = 때; G.때 += dt0;
    if (모드 === '층') { 쉼 -= dt0; if (쉼 <= 0) { 모드 = '하기'; 보임(''); } }
    if (모드 === '하기' && s) {
      const 움 = 입력(), 시작함 = s.t > 0 || 움.x || 움.y; 느림 = Math.max(0, 느림 - dt0);
      if (시작함) { const dt = dt0 * (느림 > 0 ? 0.35 : 1); T.갱신(s, dt, 움); 발(dt); }   // 처음 움직일 때까지 불도 기다린다
      사건들(); if (모드 === '하기') 안내(dt0);
      머리줄();
      if (s.숨 < 0.3) { 심장 -= dt0; if (심장 <= 0) { 심장 = 0.55 + s.숨 * 1.4; 울림('심장'); } }
      if (s.끝 === '계단') { const 다음 = s.층.단계 + 1, 이어 = { 숨: s.숨, 점수: s.점수, 문닫음: s.문닫음, 벨수: s.벨수, 낮춤: false }; if (다음 >= T.층수) 끝(true); else 층으로(다음, 이어); }
      else if (s.끝) 끝(false);
    }
    if (s) {
      const 앞보기 = 모드 === '하기' && s.걷는중 ? 0.9 : 0, 목 = [s.x + s.보는쪽[0] * 앞보기, s.y + s.보는쪽[1] * 앞보기 + 0.4], e = 모드 === '처음' ? 0 : 1 - Math.exp(-dt0 * 6); 카[0] += (목[0] - 카[0]) * e; 카[1] += (목[1] - 카[1]) * e;
      밝 = 밝.map((v, i) => (모드 === '처음' || s.본.has(i) ? Math.min(1, v + dt0 * 4) : v));
      if (모드 === '처음' && !G.조용히) 카[0] += Math.sin(G.때 * 0.3) * 0.004;
    }
    닫는때 = Math.max(0, 닫는때 - dt0); 기침보임 = Math.max(0, 기침보임 - dt0); 소리값(dt0); 불티(); 흔들 *= Math.exp(-dt0 * 9); for (const e of 글들) e.t += dt0; 글들 = 글들.filter(e => e.t < 1.1); G.효과갱신(dt0);
    그리기(); requestAnimationFrame(장면);
  }
  let 발때 = 0, 기침때 = 0, 닫는때 = 0, 기침보임 = 0;
  // 음악과 불 소리에 넘길 값: 가장 가까운 불(벽 너머는 작게), 연기 속이면 먹먹하게
  function 소리값(dt) {
    if (모드 !== '하기' && 모드 !== '층') return G.탈출소리.돌리기(dt, { 곡: '시작', 늦게: 모드 === '끝' ? 1.9 : 0.05, 쉬움: true, 긴장: 0, 먹먹: 모드 === '끝' ? 0.25 : 0, 불: 모드 === '처음' ? 0.18 : 0, 쪽: 0 });
    const W = s.층.W; let 가 = 99, 쪽 = 0; for (let k = 0; k < s.불.length; k++) if (s.불[k] > 0.2) { const dx = k % W + 0.5 - s.x, d = Math.hypot(dx, (k / W | 0) + 0.5 - s.y) + (보이는방(k) > 0.3 ? 0 : 3); if (d < 가) { 가 = d; 쪽 = dx / 5; } }
    const 가까움 = Math.max(0, Math.min(1, 1 - (가 - 1.5) / 8)), 짙 = Math.min(1, s.연기[(s.y | 0) * W + (s.x | 0)]);
    G.탈출소리.돌리기(dt, { 곡: s.층.단계 < 3 ? '탈출1' : '탈출2', 빠르기: 1 + 0.015 * s.층.단계, 긴장: Math.min(1, 가까움 * 0.75 + s.층.단계 * 0.07 + (s.숨 < 0.35 ? 0.2 : 0)), 먹먹: Math.max(짙 * (s.낮춤 ? 0.45 : 0.7), s.숨 < 0.3 ? 0.55 : 0), 불: 가까움 * 가까움, 쪽: Math.max(-1, Math.min(1, 쪽)) });
    if (모드 === '하기' && !s.낮춤 && 짙 > 0.4 && s.수건 <= 0) { 기침때 -= dt; if (기침때 <= 0) { 기침때 = 1.5; 기침보임 = 0.6; 울림('기침'); 글('콜록!', s.x, s.y - 1, '#E8E2EA', 20); } } else 기침때 = Math.min(기침때, 0.4);
  }
  function 불티() {   // 불 위로 날아오르는 불티
    if (G.조용히 || !보이는불.length) return; for (let i = 0; i < 2; i++) { const [x, y, v] = 보이는불[Math.random() * 보이는불.length | 0]; if (Math.random() < 0.05 + 보이는불.length * 0.012) G.알갱이({ x: x + (Math.random() - 0.5) * S * 0.6, y: y - S * 0.6 * v, vx: (Math.random() - 0.5) * 40, vy: -50 - Math.random() * 70, 무게: -20, 크기: 1.6 + Math.random() * 2, 삶: 0.7 + Math.random() * 0.6, 색: Math.random() < 0.5 ? '#FFC24A' : '#FF7A2E' }); }
  }
  function 발(dt) {
    if (!s.걷는중) return; 발때 -= dt; if (발때 <= 0) { 발때 = s.낮춤 ? 0.42 : 0.25; 울림('발', undefined, s.낮춤 ? 0.45 : 1); G.알갱이({ x: 화x(s.x), y: 화y(s.y) + S * 0.24, vx: -s.보는쪽[0] * 26, vy: -s.보는쪽[1] * 18 - 6, 크기: 4, 삶: 0.4, 모양: '연기', 색: '#B99C78', 진하기: 0.5 }); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { 손 = null; 키.clear(); G.소리재우기(); } else if (소리풀림) G.소리깨우기(); });
  // 소리: 폰은 손을 대야 소리가 풀린다. 켬·끔은 13종 게임과 같은 설정을 쓴다
  let 소리풀림 = false; const 소리열쇠 = '안전해용.게임.소리';
  try { G.소리켬 = localStorage.getItem(소리열쇠) !== '0'; } catch (e) { /* 켠 채로 */ }
  const 소리단추 = () => { $('snd').setAttribute('aria-pressed', G.소리켬); $('snd').classList.toggle('off', !G.소리켬); };
  const 풀기 = () => { if (G.소리켬) { G.소리깨우기(); 소리풀림 = true; } }; for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, 풀기);
  $('snd').addEventListener('click', e => { e.stopPropagation(); G.소리켬 = !G.소리켬; try { localStorage.setItem(소리열쇠, G.소리켬 ? '1' : '0'); } catch (err) { /* 저장 없이 */ } if (G.소리켬) 풀기(); else G.소리재우기(); 소리단추(); $('snd').blur(); }); 소리단추();
  for (const id of ['goDaily', 'goAny', 'again', 'home']) $(id).addEventListener('click', () => 울림('단추'));

  G.탈출판 = { get s() { return s; }, get 모드() { return 모드; }, 새판, 층으로, 입력하기: (x, y) => { 키.clear(); 손 = x || y ? { id: -1, x0: 0, y0: 0, x: x * 40, y: y * 40 } : null; }, 닫기, 낮추기, 씨앗정하기: n => { 씨앗 = n; } };   // 시험용 손잡이
  처음(); requestAnimationFrame(장면);
})();
