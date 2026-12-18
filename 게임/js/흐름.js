/* 안전해용 게임 — 흐름: 시작 → 명령어 → 미니게임 → 성공 / 아차! 3초 전 → … → 결과
   주제별 배우기: 마을(js/마을.js)에서 건물을 고르면 그 주제 게임을 차례로, 시간 넉넉히(×1.5), 성공해도 행동요령 카드
   천천히 모드(설정): 시간 1.8배 · 빨라짐 없음 · 글씨·버튼 크게. 가슴압박 박자는 그대로(게임 안 상수)
   시연 모드: 제목을 세 번 누르거나 키보드 A → 미니게임 목록에서 바로 실행
   점검 주소: index.html?mg=번호&auto=win(또는 lose) → 그 게임을 열고 저절로 성공/실패 화면까지 간다. ?선 → 바닥·가림선 보기
   설정: 소리 · 천천히 모드 · 글씨 크게 · 가벼운 화면(해상도 1배, 그림자·시차 층 생략 — 판 중에 28fps 밑이면 저절로 켬)
   결과: 점수 · 오늘 배운 행동요령(틀린 것 먼저) · 인증서(js/인증서.js, 이름은 저장·전송 없음) · 웹판(http)에서만 공유
   개인정보를 모으거나 보내지 않는다. localStorage 에는 '안전해용.게임.' 으로 시작하는 설정·최고 점수만. */
(function () {
  'use strict';

  const G = window.게임;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), g = cv.getContext('2d');
  const Q = new URLSearchParams(location.search);
  const 저장 = {
    읽기: k => { try { return localStorage.getItem('안전해용.게임.' + k); } catch (e) { return null; } },
    쓰기: (k, v) => { try { localStorage.setItem('안전해용.게임.' + k, v); } catch (e) { /* 저장 못 해도 계속 */ } }
  };
  const 성공시간 = 0.9, 아차자동 = 4, 하트수 = 3;
  const 명령시간 = () => (G.천천히 || 배움 ? 1.2 : 0.8);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const O = '<svg class="mk ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="3.4"/></svg>';
  const X = '<svg class="mk no" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
  const 하트 = on => `<svg class="heart${on ? '' : ' off'}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.6-9.2A5.3 5.3 0 0 1 12 6.1a5.3 5.3 0 0 1 9.6 5.2C19.5 15.9 12 20.5 12 20.5z"/></svg>`;

  G.소리켬 = 저장.읽기('소리') !== '0';
  G.조용히 = matchMedia('(prefers-reduced-motion: reduce)').matches;
  G.선보기 = Q.has('선');
  G.천천히 = 저장.읽기('천천히') === '1';
  G.크게 = 저장.읽기('크게') === '1';
  G.가벼움 = 저장.읽기('가벼움') === '1';
  const 설정 = window.우리시설정 || {};   // 공통/우리시-설정.js — 깨지거나 없으면 모두 빈칸처럼

  /* ── 화면 크기 ── */
  let DPR = 1;
  function 맞추기() {
    DPR = G.가벼움 ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect();
    G.W = r.width; G.H = r.height;
    cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR);
  }
  addEventListener('resize', 맞추기); 맞추기();

  /* ── 상태 ── */
  let 모드 = '시작';      // 시작 · 명령 · 판 · 성공 · 아차 · 결과 · 목록 · 마을 · 들어감
  let 모드t = 0;
  let 도전 = null;        // { 하트, 점수, 판수, 단계, 기록[], 이전 }
  let 시연 = false;
  const 자동 = Q.get('auto');   // 'win' | 'lose' | null
  let 판 = null;          // { mg, s, 시간, 남은, t, 문구, 성공(), 아차(키) }
  let 배움 = null;        // { 주제(번호), 차례 } — 주제별 배우기 중
  const 끝난주제 = new Set();
  let 들어갈 = null;      // 마을에서 고른 주제(카메라가 들어가는 중)
  let 마지막 = null;      // 마지막 도전 결과(인증서용) { 점수, 성공, 판수, 분야[], 명령어[] }

  function 보이기(id) { for (const e of document.querySelectorAll('.ov')) e.classList.toggle('on', e.id === id); }

  function 판만들기(mg, 단계) {
    // 4판마다 제한시간 ×0.9, 그 게임 기본 시간의 60% 밑으로는 줄이지 않는다. 천천히 ×1.8, 배우기 ×1.5
    const 시간 = mg.시간 * (G.천천히 ? 1.8 : 배움 ? 1.5 : 1) * Math.max(Math.pow(0.9, 단계), 0.6);
    const p = { mg, s: {}, 시간, 남은: 시간, t: 0, 문구: G.문구(mg) };
    p.성공 = () => 끝(p, null);
    p.아차 = 키 => 끝(p, 키 || '시간');
    G.카메라.줌 = 1; G.카메라.흔들 = 0;
    mg.준비(p.s, p);
    return p;
  }

  function 시작판(mg, 단계, 빨라짐) {
    판 = 판만들기(mg, 단계);
    $('cmdWord').textContent = 판.문구.명령어;
    $('cmdSit').textContent = 판.문구.상황;
    $('cmdFast').hidden = !빨라짐;
    $('hud').hidden = false; $('hearts').hidden = 시연 || !!배움; $('score').hidden = 시연;
    hud(true);
    모드 = '명령'; 모드t = 0; 보이기('cmd'); G.소리('명령');
  }

  function 다음판() {
    const 후보 = G.목록.length > 1 ? G.목록.filter(m => m !== 도전.이전) : G.목록;   // 같은 게임 연속 금지
    const mg = 후보[Math.floor(Math.random() * 후보.length)];
    도전.이전 = mg; 도전.판수++;
    const 단계 = G.천천히 ? 0 : Math.floor((도전.판수 - 1) / 4);   // 천천히 모드는 빨라지지 않는다
    시작판(mg, 단계, 단계 > 도전.단계);
    도전.단계 = 단계;
  }

  function 도전시작() {
    G.소리깨우기(); 시연 = false; 배움 = null;
    도전 = { 하트: 하트수, 점수: 0, 판수: 0, 단계: 0, 기록: [], 이전: null };
    다음판();
  }

  function 끝(p, 키) {
    if (판 !== p || 모드 !== '판') return;
    G.카메라.흔들 = 0;
    if (도전) 도전.기록.push({ mg: p.mg, 문구: p.문구, 맞음: !키 });
    if (!키 && !배움) {
      if (도전) 도전.점수 += 100 + Math.round(p.남은 * 20);
      모드 = '성공'; 모드t = 0; 보이기('ok'); G.소리('성공');
    } else {   // 아차 — 배우기에서는 성공해도 같은 카드(위에 '잘했어요!')
      if (도전) 도전.하트--;
      $('aha').classList.toggle('good', !키);
      $('ahaTag').textContent = 키 ? '아차! 3초 전' : '잘했어요!';
      $('ahaDid').textContent = 키 ? (p.문구.아차[키] || p.문구.아차.시간 || '') : '';
      $('ahaHow').innerHTML = p.문구.이렇게.map(s => `<li>${esc(s)}</li>`).join('');
      $('ahaSrc').textContent = p.문구.출처 ? '출처: ' + p.문구.출처 : '';
      $('ahaCont').textContent = 자동 ? '' : 시연 ? '눌러서 목록으로' : 배움 ? '눌러서 다음' : '눌러서 계속';
      모드 = '아차'; 모드t = 0; 보이기('aha'); G.소리(키 ? '아차' : '성공');
    }
    hud(true);
  }

  function 계속() {
    if (모드 !== '성공' && 모드 !== '아차') return;
    if (시연) return 목록열기();
    if (배움) {
      const 목록 = G.마을.게임들(배움.주제);
      if (++배움.차례 < 목록.length) return 시작판(목록[배움.차례], 0, false);
      끝난주제.add(배움.주제); return 마을열기();
    }
    if (도전.하트 <= 0) return 결과();
    다음판();
  }

  function 결과() {
    모드 = '결과'; 판 = null; $('hud').hidden = true;
    const 최고 = Math.max(도전.점수, +저장.읽기('최고') || 0);
    저장.쓰기('최고', 최고);
    // 오늘 배운 행동요령: 게임마다 한 번씩, 틀린 것 먼저
    const 모음 = new Map();
    for (const r of 도전.기록) { const o = 모음.get(r.mg) || { 문구: r.문구, 틀림: false }; o.틀림 = o.틀림 || !r.맞음; 모음.set(r.mg, o); }
    const 목록 = [...모음.values()].sort((a, b) => b.틀림 - a.틀림);
    $('resScore').textContent = 도전.점수;
    $('resBest').textContent = 최고;
    $('resRounds').textContent = 도전.기록.filter(r => r.맞음).length + ' / ' + 도전.기록.length;
    $('resList').innerHTML = 목록.map(o => `<li class="${o.틀림 ? 'no' : 'ok'}">${o.틀림 ? X : O}<div><b>${esc(o.문구.명령어)}</b> ${esc(o.문구.이렇게.join(' '))}${o.문구.출처 ? `<small class="src"> 출처: ${esc(o.문구.출처)}</small>` : ''}</div></li>`).join('');
    const 한것 = new Set(도전.기록.map(r => r.mg));
    마지막 = { 점수: 도전.점수, 성공: 도전.기록.filter(r => r.맞음).length, 판수: 도전.기록.length,
      분야: G.인증서.분야들.filter(f => [...한것].some(m => m.분야 === f)), 명령어: [...한것].map(m => G.문구(m).명령어) };
    보이기('result');
  }

  function 처음() {
    모드 = '시작'; 판 = null; 도전 = null; 시연 = false; 배움 = null; $('hud').hidden = true;
    $('best').textContent = +저장.읽기('최고') || 0;
    보이기('start');
  }

  /* ── 주제별 배우기: 마을 ── */
  function 마을열기() {
    모드 = '마을'; 판 = null; 도전 = null; 배움 = null; 시연 = false; 들어갈 = null; $('hud').hidden = true;
    G.카메라.줌 = 1;
    $('townBtns').innerHTML = G.마을.주제.map((z, i) => {
      const n = G.마을.게임들(i).length;
      return `<button class="btn" data-i="${i}" ${n ? '' : 'disabled'}>${끝난주제.has(i) ? O : ''}<span><b>${esc(z.분야)}</b> <small>${esc(z.곳)} · ${n}가지</small></span></button>`;
    }).join('');
    보이기('town');
  }
  function 주제고르기(i) {
    if (모드 !== '마을' || !G.마을.게임들(i).length) return;
    G.소리깨우기(); 들어갈 = i; 모드 = '들어감'; 모드t = 0; 보이기(null);   // 카메라가 건물로 들어간다
  }

  function 목록열기() {
    시연 = true; 도전 = null; 판 = null; 배움 = null; 모드 = '목록'; $('hud').hidden = true;
    $('demoList').innerHTML = G.목록.map((m, i) =>
      `<button class="btn" data-i="${i}"><span class="no">${m.번호}</span> ${esc(m.이름)} <small>${esc(G.문구(m).명령어)} · ${m.시간}초</small></button>`).join('');
    $('lines').checked = G.선보기;
    보이기('demo');
  }

  /* ── HUD: 하트 · 점수 · 남은 시간 ── */
  let 앞하트 = -1, 앞점수 = -1;
  function hud(강제) {
    if (!판) return;
    $('timeBar').style.transform = `scaleX(${판.남은 / 판.시간})`;
    if (배움) { $('score').textContent = G.마을.주제[배움.주제].분야 + ' ' + (배움.차례 + 1) + '/' + G.마을.게임들(배움.주제).length; return; }
    if (!도전) return;
    if (강제 || 도전.하트 !== 앞하트) { 앞하트 = 도전.하트; $('hearts').innerHTML = [0, 1, 2].map(i => 하트(i < 도전.하트)).join(''); $('hearts').setAttribute('aria-label', '하트 ' + 도전.하트 + '개'); }
    if (강제 || 도전.점수 !== 앞점수) { 앞점수 = 도전.점수; $('score').textContent = 도전.점수 + '점'; }
  }

  /* ── 매 프레임 ── */
  let 앞때 = performance.now();
  let 잰 = { n: 0, 합: 0 };   // 판 중 프레임 시간 — 90장 평균이 28fps보다 느리면 가벼운 화면으로
  function 프레임(now) {
    const 날것 = Math.min(0.25, (now - 앞때) / 1000), dt = Math.min(0.05, 날것); 앞때 = now;
    if (모드 === '판' && !G.가벼움 && 판.t > 1) {
      잰.n++; 잰.합 += 날것;
      if (잰.n >= 90) { if (잰.합 / 잰.n > 1 / 28) 가벼움적용(true, true); 잰 = { n: 0, 합: 0 }; }
    }
    모드t += dt;
    if (모드 === '명령') {
      G.카메라.줌 = 1 + 0.08 * Math.sin(Math.min(1, 모드t / 명령시간()) * Math.PI);   // 명령어가 나올 때 줌인
      if (모드t >= 명령시간()) { 모드 = '판'; 모드t = 0; G.카메라.줌 = 1; 보이기(null); }
    } else if (모드 === '판') {
      판.t += dt; 판.남은 = Math.max(0, 판.시간 - 판.t);
      판.mg.갱신(판.s, dt, 판);
      if (모드 === '판' && 자동 && 판.t > 0.4) { if (자동 === 'win') 판.성공(); else 판.아차(Object.keys(판.문구.아차)[0]); }
      if (모드 === '판' && 판.남은 <= 0) { if (판.mg.시간끝) 판.mg.시간끝(판.s, 판); else 판.아차('시간'); }
      hud(false);
    } else if (모드 === '들어감' && 모드t >= (G.조용히 ? 0.2 : 0.7)) {
      배움 = { 주제: 들어갈, 차례: 0 }; 시작판(G.마을.게임들(들어갈)[0], 0, false);
    } else if (모드 === '성공' && !자동 && 모드t >= 성공시간) 계속();
    else if (모드 === '아차' && !자동 && !배움 && 모드t >= 아차자동) 계속();   // 배우기는 카드를 다 읽고 눌러서 넘긴다
    그리기(now / 1000);
    requestAnimationFrame(프레임);
  }

  function 그리기(t) {
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (모드 === '마을' || 모드 === '들어감') {
      g.fillStyle = '#FBF4EA'; g.fillRect(0, 0, G.W, G.H);
      G.마을.그리기(g, t, 끝난주제, 모드 === '들어감' ? { 주제: 들어갈, 진행: Math.min(1, 모드t / 0.7) } : null);
      return;
    }
    if (!판) {   // 시작·결과·목록 뒤 배경
      const bg = g.createLinearGradient(0, 0, 0, G.H);
      bg.addColorStop(0, '#B0C3D2'); bg.addColorStop(0.7, '#E9CCB8'); bg.addColorStop(1, '#F0D3AD');
      g.fillStyle = bg; g.fillRect(0, 0, G.W, G.H);
      return;
    }
    g.fillStyle = '#FBF4EA'; g.fillRect(0, 0, G.W, G.H);
    const 흔 = 모드 === '판' ? G.카메라.흔들 * (G.조용히 ? 0.3 : 1) : 0;
    g.save();
    g.translate(G.W / 2 + Math.sin(t * 31) * 흔, G.H / 2 + Math.cos(t * 23) * 흔 * 0.6);
    g.scale(G.카메라.줌, G.카메라.줌);
    g.translate(-G.W / 2, -G.H / 2);
    판.mg.그리기(판.s, g, 판);
    g.restore();
  }

  /* ── 입력: 터치·마우스(포인터) ── */
  const 점 = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  let 누름 = false;
  cv.addEventListener('pointerdown', e => {
    G.소리깨우기();
    if (모드 === '마을') { const i = G.마을.고르기(점(e)); if (i >= 0) 주제고르기(i); return; }
    if (모드 !== '판') return;
    누름 = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 무시 */ }
    if (판.mg.누름) 판.mg.누름(판.s, 점(e), 판);
  });
  cv.addEventListener('pointermove', e => { if (누름 && 모드 === '판' && 판.mg.끌기) 판.mg.끌기(판.s, 점(e), 판); });
  const 뗌 = e => { if (!누름) return; 누름 = false; if (모드 === '판' && 판.mg.뗌) 판.mg.뗌(판.s, 점(e), 판); };
  cv.addEventListener('pointerup', 뗌);
  cv.addEventListener('pointercancel', 뗌);

  /* ── 입력: 키보드 ── */
  const 게임키 = k => k === ' ' || k === 'Enter' || k.startsWith('Arrow');
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input')) return;   // 인증서 이름을 쓰는 중
    const k = e.key;
    if (모드 === '판') {
      if (k === 'Escape' && 시연) return 목록열기();
      if (k === 'Escape' && 배움) return 마을열기();
      if (게임키(k)) { e.preventDefault(); if (!e.repeat && 판.mg.키) 판.mg.키(판.s, k, true, 판); }
      return;
    }
    if ((모드 === '시작' || 모드 === '결과') && (k === 'a' || k === 'A')) return 목록열기();
    if (k === 'd' || k === 'D') { G.선보기 = !G.선보기; $('lines').checked = G.선보기; }
    if (모드 === '아차' && (k === ' ' || k === 'Enter')) { e.preventDefault(); 계속(); }
    if (k === 'Escape' && (모드 === '마을' || 모드 === '목록')) 처음();
    if (k === 'Escape' && $('cert').classList.contains('on')) 보이기('result');
  });
  addEventListener('keyup', e => { if (모드 === '판' && 게임키(e.key) && 판.mg.키) 판.mg.키(판.s, e.key, false, 판); });

  /* ── 단추 ── */
  $('go').onclick = 도전시작;
  $('again').onclick = 도전시작;
  $('home').onclick = 처음;
  $('demoBack').onclick = 처음;
  $('learn').onclick = 마을열기;
  $('townBack').onclick = 처음;
  $('townBtns').onclick = e => { const b = e.target.closest('button'); if (b) 주제고르기(+b.dataset.i); };
  $('setOpen').onclick = () => 보이기('settings');
  $('setClose').onclick = 처음;
  const 천천히적용 = () => { $('stage').classList.toggle('slow', G.천천히); $('slow').checked = G.천천히; };
  $('slow').onchange = e => { G.천천히 = e.target.checked; 저장.쓰기('천천히', G.천천히 ? '1' : '0'); 천천히적용(); };
  천천히적용();
  const 크게적용 = () => { $('stage').classList.toggle('big', G.크게); $('big').checked = G.크게; };
  $('big').onchange = e => { G.크게 = e.target.checked; 저장.쓰기('크게', G.크게 ? '1' : '0'); 크게적용(); };
  크게적용();
  function 가벼움적용(켬, 저장함) { G.가벼움 = 켬; $('lite').checked = 켬; if (저장함) 저장.쓰기('가벼움', 켬 ? '1' : '0'); 맞추기(); }
  $('lite').onchange = e => 가벼움적용(e.target.checked, true);
  $('lite').checked = G.가벼움;

  /* 인증서: 이름은 이 화면의 입력칸에만 있다(저장·전송 없음). 그림 한 장으로 보여 주고 인쇄 · 저장 */
  const 인증캔버스 = document.createElement('canvas');
  const 인증그리기 = () => {
    G.인증서(Object.assign({ 이름: $('certName').value, 기관: 설정.기관표시 || '' }, 마지막), 인증캔버스);
    $('certImg').src = 인증캔버스.toDataURL('image/png');
  };
  $('certOpen').onclick = () => { if (!마지막) return; $('certName').value = ''; 인증그리기(); 보이기('cert'); };
  $('certName').oninput = 인증그리기;
  $('certPrint').onclick = () => window.print();
  $('certSave').onclick = () => { const a = document.createElement('a'); a.href = $('certImg').src; a.download = '안전해용-인증서.png'; document.body.appendChild(a); a.click(); a.remove(); };
  $('certClose').onclick = () => { $('certName').value = ''; 보이기('result'); };

  /* 공유: 웹판(http/https)에서만. 휴대폰 공유 창 → 없으면 주소 복사 */
  const 주소 = location.origin + location.pathname;
  $('share').hidden = !/^https?:$/.test(location.protocol);
  $('share').onclick = async () => {
    const 글 = `안전해용! 안전 미니게임에서 ${마지막 ? 마지막.점수 : 0}점을 받았어요.`;
    try { if (navigator.share) return await navigator.share({ title: '안전해용!', text: 글, url: 주소 }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(주소); $('share').textContent = '주소를 복사했어요'; } catch (e) { prompt('이 주소를 복사해 주세요', 주소); }
  };

  $('aha').onclick = 계속;
  $('lines').onchange = e => { G.선보기 = e.target.checked; };
  $('demoList').onclick = e => { const b = e.target.closest('button'); if (b) { G.소리깨우기(); 시작판(G.목록[+b.dataset.i], 0, false); } };
  $('snd').checked = G.소리켬;
  $('snd').onchange = e => { G.소리켬 = e.target.checked; 저장.쓰기('소리', G.소리켬 ? '1' : '0'); G.소리깨우기(); G.소리('딸깍'); };
  let 제목눌림 = [];
  $('title').addEventListener('click', () => {   // 제목 세 번 → 시연 모드
    const n = performance.now(); 제목눌림 = 제목눌림.filter(x => n - x < 1200); 제목눌림.push(n);
    if (제목눌림.length >= 3) { 제목눌림 = []; 목록열기(); }
  });
  document.addEventListener('click', e => { if (e.target.closest('button')) G.소리('딸깍'); }, true);
  addEventListener('visibilitychange', () => { if (document.hidden && 모드 === '판' && 시연) 목록열기(); });

  /* ── 시작 ── */
  $('ver').textContent = 'v' + G.버전;
  const 기관줄 = [설정.기관표시, 설정.문의처].filter(Boolean).join(' · ');   // 비어 있으면 줄을 숨김
  $('org').hidden = !기관줄; $('org').textContent = 기관줄;
  처음();
  const 주제 = G.마을.주제.findIndex(z => z.분야 === Q.get('주제'));   // ?주제=화재 → 대피계획에서 왔을 때 그 주제 배우기로 바로
  if (Q.has('마을') || 주제 >= 0) 마을열기();
  if (주제 >= 0) 주제고르기(주제);
  if (Q.has('mg')) {
    const m = G.목록.find(x => x.번호 === +Q.get('mg'));
    if (m) { 시연 = true; 시작판(m, 0, false); }
  }
  requestAnimationFrame(프레임);
})();
