/* 안전해용 게임 — 흐름: 시작 → 명령어(처음 하는 게임은 행동요령을 읽고 「시작」) → 미니게임(위쪽 띠에 단계마다 설명) → 잘했어요! / 아차! 3초 전 카드 → … → 결과(모든 게임을 다 하면 「완주!」와 인증서)
   순서: 틀.js 의 G.차례표대로 모든 게임을 한 번씩. 다음 도전은 이어서(도전할 때마다 앞 게임만 되풀이하지 않게)
   친절한 안내: 시작 전 '게임 하는 법', 손대기 전 '손대면 시작해요', 설명 띠의 단계 점, 한 단계 해낼 때마다 칭찬(반짝임), 틀려도 '괜찮아요'
   템포(제한시간 배율·빨라짐·명령어 읽는 시간)는 틀.js 의 G.템포 한곳에서 정한다
   아차 카드의 '다시 해 보기' = 같은 게임 연습 판(점수·하트 그대로, 같은 상황, 손가락 힌트가 늘 보임) — 몸에 익을 때까지 바로 반복
   판은 처음 손댈 때까지 시간이 흐르지 않고, 게임마다 '힌트'(손가락)로 할 일을 보여 준다(처음, 그리고 1.5초 동안 멈췄을 때)
   주제별 배우기: 마을(js/마을.js)에서 건물을 고르면 그 주제 게임을 차례로, 시간 넉넉히, 성공해도 행동요령 카드
   천천히 모드(설정): 시간 더 넉넉히 · 빨라짐 없음 · 글씨·버튼 크게. 가슴압박 박자는 그대로(게임 안 상수)
   시연 모드: 제목을 세 번 누르거나 키보드 A → 미니게임 목록에서 바로 실행(행사 모드에서는 막음)
   점검 주소: index.html?mg=번호&auto=win(또는 lose) → 그 게임을 열고 저절로 성공/실패 화면까지 간다. ?선 → 바닥·가림선 보기
   설정: 소리 · 천천히 모드 · 글씨 크게 · 가벼운 화면(해상도 1배, 그림자·시차 층 생략 — 판 중에 28fps 밑이면 저절로 켬)
   결과: 점수 · 오늘 배운 행동요령(틀린 것 먼저) · 인증서(js/인증서.js, 이름은 저장·전송 없음) · 웹판(http)에서만 공유
   행사 모드: 주소 끝에 ?행사 (한 판 최대 2분) 또는 ?행사=90 (초). 시간이 다 되면 그 판을 마치고 결과로.
     결과에서 별명(3~6자)으로 '오늘의 순위'(이 기기에만, 날짜가 바뀌면 새로) · 1분 동안 손대지 않으면 처음으로 · 설정에 직원용 지우기
   개인정보를 모으거나 보내지 않는다. localStorage 에는 '안전해용.게임.' 으로 시작하는 설정·최고 점수(행사 모드는 오늘의 별명 순위)만. */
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
  const T = G.템포, 하트수 = 3, 장면시간 = 0.55;   // 장면시간: 끝난 순간(미끄러짐 · 꽃가루)을 보여 준 뒤 카드가 뜬다
  let 차례 = 0;             // G.차례표에서 다음에 할 자리
  const 본 = new Set();     // 시작 전 설명을 이미 본 게임(이 화면을 연 동안)
  const 명령시간 = () => (G.천천히 || 배움 ? T.명령천천히 : T.명령);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const O = '<svg class="mk ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="3.4"/></svg>';
  const X = '<svg class="mk no" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
  const 하트 = on => `<svg class="heart${on ? '' : ' off'}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.6-9.2A5.3 5.3 0 0 1 12 6.1a5.3 5.3 0 0 1 9.6 5.2C19.5 15.9 12 20.5 12 20.5z"/></svg>`;

  G.조용히 = matchMedia('(prefers-reduced-motion: reduce)').matches;
  G.선보기 = Q.has('선');
  G.가벼움 = 저장.읽기('가벼움') === '1';
  const 설정 = window.우리시설정 || {};
  const 행사 = Q.has('행사') ? Math.max(30, +Q.get('행사') || 120) : 0;   // 한 판 최대 시간(초), 0 = 행사 모드 아님   // 공통/우리시-설정.js — 깨지거나 없으면 모두 빈칸처럼

  /* ── 화면 크기 ── */
  let DPR = 1;
  function 맞추기() {
    G.재기(cv); DPR = G.배 * (G.가벼움 ? 1 : Math.min(2, window.devicePixelRatio || 1));
    cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR);
  }
  addEventListener('resize', 맞추기); 맞추기();

  /* ── 상태 ── */
  let 모드 = '시작';      // 시작 · 명령 · 판 · 성공 · 아차 · 결과 · 목록 · 마을 · 들어감
  let 모드t = 0;
  let 도전 = null;        // { 하트, 점수, 판수, 단계, 기록[], 이전 }
  let 시연 = false;
  const 자동 = Q.get('auto');   // 'win' | 'lose' | null
  let 앞점 = null;         // 마지막으로 손댄 곳(칭찬이 나올 자리)
  let 판 = null;          // { mg, s, 시간, 남은, t, 문구, 성공(), 아차(키) }
  let 배움 = null;        // { 주제(번호), 차례 } — 주제별 배우기 중
  const 끝난주제 = new Set();
  let 들어갈 = null;      // 마을에서 고른 주제(카메라가 들어가는 중)
  let 마지막 = null;      // 마지막 도전 결과(인증서용) { 점수, 성공, 판수, 분야[], 명령어[] }

  function 보이기(id) { for (const e of document.querySelectorAll('.ov')) e.classList.toggle('on', e.id === id); }

  function 판만들기(mg, 단계, 이전) {
    const 시간 = mg.시간 * (G.천천히 ? T.천천히 : 배움 ? T.배움 : T.도전) * Math.max(Math.pow(T.빨라짐, 단계), T.가장빠름);
    const p = { mg, s: {}, 시간, 남은: 시간, t: 0, 문구: G.문구(mg), 손댐: !!자동 || !!mg.저절로, 단계, 연습: !!이전, 경우: 이전 && 이전.s.경우 };
    p.성공 = () => 끝(p, null);
    p.아차 = 키 => 끝(p, 키 || '시간');
    G.카메라.줌 = 1; G.카메라.흔들 = 0; G.효과비움(); 앞점 = null; 칭찬때 = -9;
    mg.준비(p.s, p); p.걸음 = 0;
    return p;
  }

  function 시작판(mg, 단계, 빨라짐, 이전) {
    판 = 판만들기(mg, 단계, 이전);
    $('cmdWord').textContent = 판.문구.명령어; $('cmdWord').style.setProperty('--글자', 판.문구.명령어.length);
    $('cmdSit').textContent = 이전 ? '손가락 표시를 따라 천천히 해 봐요' : 판.문구.상황;
    $('cmdFast').hidden = !빨라짐;
    $('hud').hidden = false; $('hearts').hidden = 시연 || !!배움; $('score').hidden = 시연;
    hud(true);
    판.읽기 = !이전 && !시연 && !자동 && !본.has(mg.번호); 본.add(mg.번호);   // 처음 하는 게임: 행동요령을 읽고 「시작」을 눌러야 시작
    $('cmd').classList.toggle('read', 판.읽기); $('cmdRead').hidden = !판.읽기;
    $('cmdHow').innerHTML = 판.문구.이렇게.map(s => `<li>${esc(s)}</li>`).join('');
    $('cmdPlay').innerHTML = mg.방법.map(s => `<li>${esc(s)}</li>`).join('');
    $('cmdStep').textContent = 도전 && !이전 && !시연 && !배움 ? `${도전.판수} / ${G.차례표.length}번째` : ''; $('cmdStep').hidden = !$('cmdStep').textContent;
    $('tip').hidden = true; $('pause').hidden = true;
    모드 = '명령'; 모드t = 0; 보이기('cmd'); G.소리('명령');
  }

  function 다음판() {
    const 번호 = G.차례표[차례++ % G.차례표.length], mg = G.목록.find(m => m.번호 === 번호);
    도전.판수++;
    const 단계 = G.천천히 ? 0 : Math.floor((도전.판수 - 1) / T.빨라짐간격);   // 천천히 모드는 빨라지지 않는다
    시작판(mg, 단계, 단계 > 도전.단계);
    도전.단계 = 단계;
  }

  const 다했나 = () => 도전.판수 >= G.차례표.length;   // 모든 게임을 한 번씩 다 함
  const 끝났나 = () => 도전.하트 <= 0 || 행사남은() <= 0 || 다했나();

  function 도전시작() {
    G.소리깨우기(); 시연 = false; 배움 = null;
    도전 = { 하트: 하트수, 점수: 0, 판수: 0, 단계: 0, 기록: [], 시작: performance.now() };
    다음판();
  }

  function 끝(p, 키) {
    if (판 !== p || 모드 !== '판') return;
    G.카메라.흔들 = 0;
    if (도전 && !p.연습) 도전.기록.push({ mg: p.mg, 문구: p.문구, 맞음: !키 });
    let 얻음 = 0;
    if (!키 && 도전 && !p.연습) 도전.점수 += 얻음 = 100 + Math.round(p.남은 * 20);
    // 성공해도 같은 카드(위에 '잘했어요!') — 방금 한 행동을 행동요령으로 한 번 더 새긴다
    $('tip').hidden = true; $('pause').hidden = true;
    if (도전 && !p.연습 && 키) 도전.하트--;
    $('aha').classList.toggle('good', !키);
    $('ahaTag').textContent = 키 ? '아차! 3초 전' : (p.연습 ? '해냈어요!' : '잘했어요!') + (얻음 ? ` +${얻음}점` : '');
    $('ahaDid').textContent = 키 ? (p.문구.아차[키] || p.문구.아차.시간 || '') : '';
    $('ahaHow').innerHTML = p.문구.이렇게.map(s => `<li>${esc(s)}</li>`).join('');
    $('ahaSrc').textContent = p.문구.출처 ? '출처: ' + p.문구.출처 : '';
    $('ahaNext').textContent = 시연 ? '목록으로' : 배움 ? '다음' : 끝났나() ? '결과 보기' : '계속';
    $('ahaRetry').hidden = !키;
    $('ahaCheer').hidden = !키; $('ahaCheer').textContent = 도전 ? '괜찮아요! 연습은 하트가 줄지 않아요' : '괜찮아요! 몇 번이든 다시 해 봐요';
    모드 = '아차'; 모드t = 0; 보이기(null); G.소리(키 ? '아차' : '팡');
    if (키) G.진동(180); else { G.진동([30, 50, 30]); G.꽃가루(); if (앞점) G.반짝(...앞점); }
    hud(true);
  }

  function 계속() {
    if (모드 !== '아차' || !$('aha').classList.contains('on')) return;
    if (시연) return 목록열기();
    if (배움) {
      const 목록 = G.마을.게임들(배움.주제);
      if (++배움.차례 < 목록.length) return 시작판(목록[배움.차례], 0, false);
      끝난주제.add(배움.주제); return 마을열기();
    }
    if (끝났나()) return 결과();
    다음판();
  }

  function 결과() {
    모드 = '결과'; 모드t = 0; 판 = null; $('hud').hidden = true;
    const 전최고 = +저장.읽기('최고') || 0, 최고 = Math.max(도전.점수, 전최고);
    저장.쓰기('최고', 최고);
    // 오늘 배운 행동요령: 게임마다 한 번씩, 틀린 것 먼저
    const 모음 = new Map();
    for (const r of 도전.기록) { const o = 모음.get(r.mg) || { 문구: r.문구, 틀림: false }; o.틀림 = o.틀림 || !r.맞음; 모음.set(r.mg, o); }
    const 목록 = [...모음.values()].sort((a, b) => b.틀림 - a.틀림);
    const 틀린 = 목록.filter(o => o.틀림).length;
    $('resScore').textContent = 0;   // 프레임()이 차르륵 올린다
    $('resNew').hidden = !(도전.점수 > 전최고);
    $('resMsg').textContent = 틀린 ? `× 표시 ${틀린}가지를 한 번 더 읽어 보세요. 다음엔 꼭 해낼 거예요!` : '모두 잘했어요! 배운 내용을 가족에게도 알려 주세요.';
    $('resBest').textContent = 최고;
    $('resRounds').textContent = 도전.기록.filter(r => r.맞음).length + ' / ' + 도전.기록.length;
    $('resList').innerHTML = 목록.map(o => `<li class="${o.틀림 ? 'no' : 'ok'}">${o.틀림 ? X : O}<div><b>${esc(o.문구.명령어)}</b> ${esc(o.문구.이렇게.join(' '))}${o.문구.출처 ? `<small class="src"> 출처: ${esc(o.문구.출처)}</small>` : ''}</div></li>`).join('');
    const 한것 = new Set(도전.기록.map(r => r.mg));
    마지막 = { 점수: 도전.점수, 성공: 도전.기록.filter(r => r.맞음).length, 판수: 도전.기록.length,
      분야: G.인증서.분야들.filter(f => [...한것].some(m => m.분야 === f)), 명령어: [...한것].map(m => G.문구(m).명령어) };
    const 완주 = 다했나();
    $('resTitle').textContent = 완주 ? `${G.차례표.length}가지 완주!` : '오늘의 점수'; $('resTitle').classList.toggle('done', 완주);
    // 인증서는 끝까지 한 사람에게만: 모든 게임을 다 했거나, 행사 부스에서 시간이 다 될 때까지 하트가 남음
    const 인증 = (완주 || (행사 && 도전.하트 > 0)) && 마지막.성공 > 0; $('certOpen').hidden = !인증; $('resCert').hidden = 인증;
    올린 = false; $('rankForm').hidden = !행사 || !도전.점수; $('rankName').value = ''; $('rankMsg').textContent = '';
    순위보이기();
    보이기('result');
  }

  /* ── 행사 모드: 오늘의 순위(이 기기에만) ── */
  const 오늘 = () => new Date().toLocaleDateString('en-CA');   // YYYY-MM-DD(이 기기 시각)
  const 행사남은 = () => (행사 && 도전 ? 행사 - (performance.now() - 도전.시작) / 1000 : Infinity);
  let 올린 = false, 내자리 = -1;
  function 순위() {
    try { const o = JSON.parse(저장.읽기('순위')); if (o && o.날 === 오늘() && Array.isArray(o.목록)) return o.목록; } catch (e) { /* 깨졌으면 새로 */ }
    return [];
  }
  function 순위보이기() {
    const 목록 = 행사 ? 순위() : [];
    const 줄 = 목록.slice(0, 10).map((r, i) => `<li${i === 내자리 ? ' class="me"' : ''}><b>${i + 1}등</b><span>${esc(r.별명)}</span>${r.점수}점</li>`).join('');
    for (const id of ['rankStart', 'rankList']) { $(id).innerHTML = 줄; $(id).hidden = !목록.length; }
    $('rankTitle').hidden = !목록.length;
    $('rankClear').hidden = !행사;
  }
  $('rankForm').onsubmit = e => {
    e.preventDefault();
    const 별명 = $('rankName').value.trim().replace(/\s+/g, ' ');
    if ([...별명].length < 3) { $('rankMsg').textContent = '별명은 3~6자로 써 주세요.'; return; }
    if (올린 || !도전 || !도전.점수) return;
    const 목록 = 순위(); 목록.push({ 별명, 점수: 도전.점수 });
    목록.sort((a, b) => b.점수 - a.점수);
    내자리 = 목록.findIndex(r => r.별명 === 별명 && r.점수 === 도전.점수);
    저장.쓰기('순위', JSON.stringify({ 날: 오늘(), 목록: 목록.slice(0, 10) }));
    올린 = true; $('rankForm').hidden = true;
    순위보이기(); 내자리 = -1;
  };
  $('rankClear').onclick = () => {
    if (prompt('직원용: 오늘의 순위와 최고 점수를 지워요. 지우려면 「지우기」라고 쓰세요.') !== '지우기') return;
    저장.쓰기('순위', ''); 저장.쓰기('최고', '0'); $('best').textContent = 0; 순위보이기();
  };
  // 1분 동안 손대지 않으면 처음으로(다음 사람이 앞사람 별명·점수 입력칸을 보지 않게). 판 중에는 세지 않음 — 단 손대기 전 멈춰 있는 판은 셈
  let 손댐 = performance.now();
  for (const ev of ['pointerdown', 'keydown', 'input']) addEventListener(ev, () => { 손댐 = performance.now(); }, true);
  if (행사) setInterval(() => { const 멈춘판 = 판 && (모드 === '판' && !판.손댐 || 모드 === '명령' && 판.읽기); if ((멈춘판 || !['시작', '명령', '판'].includes(모드)) && performance.now() - 손댐 > 60000) 처음(); else if (모드 === '시작' && performance.now() - 손댐 > 60000) 새사람(); }, 1000);
  function 새사람() { 설정읽기(); 본.clear(); 끝난주제.clear(); if (!$('start').classList.contains('on')) 보이기('start'); }   // 행사 부스: 앞사람이 바꾼 설정 · 본 설명을 지운다

  function 처음() {
    모드 = '시작'; 판 = null; 도전 = null; 시연 = false; 배움 = null; $('hud').hidden = true;
    $('best').textContent = +저장.읽기('최고') || 0;
    순위보이기();
    if (행사) 새사람();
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
  let 앞하트 = -1, 앞점수 = -1, 앞초 = -1;
  function hud(강제) {
    if (!판) return;
    const 비 = 판.남은 / 판.시간;
    $('timeBar').style.transform = `scaleX(${비})`; $('timeBar').style.background = 비 > 0.5 ? '#2E7D5B' : 비 > 0.25 ? '#D98A2B' : '';   // 초록 → 주황 → 빨강
    if (배움) { $('score').textContent = G.마을.주제[배움.주제].분야 + ' ' + (배움.차례 + 1) + '/' + G.마을.게임들(배움.주제).length; return; }
    if (!도전) return;
    if (강제 || 도전.하트 !== 앞하트) { 앞하트 = 도전.하트; $('hearts').innerHTML = [0, 1, 2].map(i => 하트(i < 도전.하트)).join(''); $('hearts').setAttribute('aria-label', '하트 ' + 도전.하트 + '개'); }
    const 초 = Math.max(0, Math.ceil(행사남은()));
    if (강제 || 도전.점수 !== 앞점수 || (행사 && 초 !== 앞초)) {
      앞점수 = 도전.점수; 앞초 = 초;
      $('score').textContent = (행사 ? `${Math.floor(초 / 60)}:${String(초 % 60).padStart(2, '0')} · ` : '') + 도전.점수 + '점';
    }
  }

  function 설명보이기() {   // 바뀔 때만 갈아 끼운다(톡 튀어나와 눈에 띄게)
    const 말 = 판.mg.설명(판.s), el = $('tip'), [n, 모두] = 판.mg.걸음(판.s);
    if (G.때 - 칭찬때 > 1) { $('pause').hidden = 판.손댐; $('pause').textContent = '손대면 시작해요'; $('pause').className = ''; }
    if (n > 판.걸음) 칭찬하기();
    if (n !== 판.걸음 || el.hidden) { 판.걸음 = n; $('tipPips').innerHTML = Array.from({ length: 모두 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join(''); }   // 몇 단계 중 몇 개를 했는지
    if (!el.hidden && $('tipText').textContent === 말) return;
    el.hidden = true; $('tipText').textContent = 말; void el.offsetWidth; el.hidden = false;
  }
  const 칭찬들 = ['좋아요!', '잘하고 있어요!', '바로 그거예요!'];
  let 칭찬수 = 0, 칭찬때 = -9;
  function 칭찬하기() {   // 한 단계 해냄: 손댄 곳에서 반짝임 + 맨 위 줄에 칭찬 한마디(게임 안 안내 글을 가리지 않는 자리)
    const [x, y] = 앞점 || [G.W / 2, G.H * 0.5];
    G.반짝(x, y); G.소리('좋아'); G.진동(20);
    칭찬때 = G.때;
    const el = $('pause'); el.hidden = true; el.textContent = 칭찬들[칭찬수++ % 칭찬들.length]; el.className = 'yes'; void el.offsetWidth; el.hidden = false;
  }

  /* ── 매 프레임 ── */
  let 앞때 = performance.now();
  let 잰 = { n: 0, 합: 0 };   // 판 중 프레임 시간 — 90장 평균이 28fps보다 느리면 가벼운 화면으로
  function 프레임(now) {
    const 날것 = Math.min(0.25, (now - 앞때) / 1000), dt = G.눕힘 ? 0 : Math.min(0.05, 날것); 앞때 = now;
    if (모드 === '판' && !G.가벼움 && 판.t > 1) {
      잰.n++; 잰.합 += 날것;
      if (잰.n >= 90) { if (잰.합 / 잰.n > 1 / 28) 가벼움적용(true, true); 잰 = { n: 0, 합: 0 }; }
    }
    모드t += dt; G.때 += dt; G.효과갱신(dt);
    if (모드 === '결과' && 도전) $('resScore').textContent = Math.round(도전.점수 * Math.min(1, 모드t / 0.8));
    if (모드 === '명령') {
      G.카메라.줌 = 1 + 0.08 * Math.sin(Math.min(1, 모드t / 명령시간()) * Math.PI);   // 명령어가 나올 때 줌인
      if (!판.읽기 && 모드t >= 명령시간()) { 모드 = '판'; 모드t = 0; G.카메라.줌 = 1; 보이기(null); }
    } else if (모드 === '판') {
      if (판.mg.효과) 판.mg.효과(판.s, dt);   // 불·연기·흔들림은 손대기 전에도 움직인다
      if (판.손댐) {   // 처음 손댈 때까지는 멈춰 있다(무엇을 할지 보는 동안 시간이 가지 않게)
        판.t += dt; 판.남은 = Math.max(0, 판.시간 - 판.t);
        판.mg.갱신(판.s, dt, 판);
        if (모드 === '판' && 자동 && 판.t > 0.4) { if (자동 === 'win') 판.성공(); else 판.아차(Object.keys(판.문구.아차)[0]); }
        if (모드 === '판' && 판.남은 <= 0) G.시간다됨(판);
      }
      if (모드 === '판') 설명보이기();
      hud(false);
    } else if (모드 === '아차') { if (모드t >= 장면시간 && !$('aha').classList.contains('on')) 보이기('aha');
    } else if (모드 === '들어감' && 모드t >= (G.조용히 ? 0.2 : 0.7)) {
      배움 = { 주제: 들어갈, 차례: 0 }; 시작판(G.마을.게임들(들어갈)[0], 0, false);
    }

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
    if (모드 === '시작') { g.fillStyle = '#FBF4EA'; g.fillRect(0, 0, G.W, G.H); G.마을.그리기(g, t, 끝난주제, { 주제: 0, 진행: 0 }); return; }   // 첫 화면 뒤에는 안전 마을
    if (!판) {   // 결과·목록 뒤 배경
      const bg = g.createLinearGradient(0, 0, 0, G.H);
      bg.addColorStop(0, '#B0C3D2'); bg.addColorStop(0.7, '#E9CCB8'); bg.addColorStop(1, '#F0D3AD');
      g.fillStyle = bg; g.fillRect(0, 0, G.W, G.H);
      return;
    }
    g.fillStyle = '#FBF4EA'; g.fillRect(0, 0, G.W, G.H);
    const 덜컥 = 모드 === '아차' && !$('aha').classList.contains('good') ? 8 * Math.max(0, 1 - 모드t / 0.35) : 0;   // 틀린 순간 화면이 한 번 덜컥
    const 흔 = (모드 === '판' ? G.카메라.흔들 : 덜컥) * (G.조용히 ? 0.3 : 1);
    g.save();
    g.translate(G.W / 2 + Math.sin(t * 31) * 흔, G.H / 2 + Math.cos(t * 23) * 흔 * 0.6);
    g.scale(G.카메라.줌, G.카메라.줌);
    g.translate(-G.W / 2, -G.H / 2);
    판.mg.그리기(판.s, g, 판);
    G.효과그리기(g);
    g.restore();
    G.그림('가리키는손');   // 명령 카드가 떠 있는 동안 미리 불러 둔다
    if (모드 === '판' && !누름 && 판.mg.힌트) {   // 처음엔 바로, 그다음엔 1.5초(고르는 단계는 3초) 손을 안 대면
      const h = 판.mg.힌트(판.s), 쉰 = (performance.now() - 손댐) / 1000;
      if (h && (판.연습 || 쉰 > (h.늦게 ? 3 : 판.손댐 ? 1.5 : 0))) G.손가락(g, h, t);   // 연습 판은 정답을 늘 보여 주며 따라 하게
    }
  }

  /* ── 입력: 터치·마우스(포인터) ── */
  const 점 = e => G.점(cv, e);
  let 누름 = false;
  cv.addEventListener('pointerdown', e => {
    G.소리깨우기();
    if (모드 === '마을') { const i = G.마을.고르기(점(e)); if (i >= 0) 주제고르기(i); return; }
    if (모드 !== '판') return;
    누름 = true; 판.손댐 = true; { const q = 점(e); 앞점 = [q.x, q.y]; } try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 무시 */ }
    if (판.mg.누름) 판.mg.누름(판.s, 점(e), 판);
  });
  cv.addEventListener('pointermove', e => { if (!누름 || 모드 !== '판') return; const q = 점(e); 앞점 = [q.x, q.y]; if (판.mg.끌기) 판.mg.끌기(판.s, q, 판); });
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
      if (게임키(k)) { e.preventDefault(); 판.손댐 = true; if (!e.repeat && 판.mg.키) 판.mg.키(판.s, k, true, 판); }
      return;
    }
    if (!행사 && (모드 === '시작' || 모드 === '결과') && (k === 'a' || k === 'A')) return 목록열기();
    if (!행사 && (k === 'd' || k === 'D')) { G.선보기 = !G.선보기; $('lines').checked = G.선보기; }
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
  $('setClose').onclick = () => 보이기('start');
  // 소리 · 천천히 · 크게: 행사 부스에서 바꾼 것은 저장하지 않아 다음 사람은 처음 설정으로 시작한다(직원은 ?행사 없이 열어 정해 둔다)
  const 설정적용 = () => { $('stage').classList.toggle('slow', G.천천히); $('stage').classList.toggle('big', G.크게); $('slow').checked = G.천천히; $('big').checked = G.크게; $('snd').checked = G.소리켬; };
  function 설정읽기() { G.소리켬 = 저장.읽기('소리') !== '0'; G.천천히 = 저장.읽기('천천히') === '1'; G.크게 = 저장.읽기('크게') === '1'; 설정적용(); }
  const 바꿈 = (이름, 값) => { if (!행사) 저장.쓰기(이름, 값 ? '1' : '0'); 설정적용(); };
  $('slow').onchange = e => 바꿈('천천히', G.천천히 = e.target.checked);
  $('big').onchange = e => 바꿈('크게', G.크게 = e.target.checked);
  설정읽기();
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

  $('cmdGo').onclick = () => { if (모드 === '명령' && 판 && 판.읽기) { 판.읽기 = false; 모드t = 1e9; } };   // 다음 프레임에 판으로
  $('ahaNext').onclick = 계속;
  $('ahaRetry').onclick = () => { if (모드 === '아차' && 판) 시작판(판.mg, 판.단계, false, 판); };
  $('lines').onchange = e => { G.선보기 = e.target.checked; };
  $('demoList').onclick = e => { const b = e.target.closest('button'); if (b) { G.소리깨우기(); 시작판(G.목록[+b.dataset.i], 0, false); } };
  $('snd').onchange = e => { 바꿈('소리', G.소리켬 = e.target.checked); G.소리깨우기(); G.소리('딸깍'); };
  let 제목눌림 = [];
  $('title').addEventListener('click', () => {   // 제목 세 번 → 시연 모드
    const n = performance.now(); 제목눌림 = 제목눌림.filter(x => n - x < 1200); 제목눌림.push(n);
    if (제목눌림.length >= 3 && !행사) { 제목눌림 = []; 목록열기(); }
  });
  document.addEventListener('click', e => { if (e.target.closest('button')) G.소리('딸깍'); }, true);
  addEventListener('visibilitychange', () => { if (document.hidden && 모드 === '판' && 시연) 목록열기(); });

  /* ── 시작 ── */
  if (행사) {   // 대피계획도 행사 모드로 이어 연다(1분 뒤 지우기) · 이름이 든 인증서 그림이 기기에 남지 않게 인쇄만
    for (const a of document.querySelectorAll('a[href*="대피계획/"]')) a.href += '?행사';
    $('certSave').hidden = $('certTip').hidden = true; $('certImg').style.pointerEvents = 'none';
  }
  $('games').hidden = !!행사;   // 긴 도전 게임에는 한 판 시간 제한 · 1분 뒤 처음으로가 없어 행사 부스에서는 숨긴다
  $('ver').textContent = 'v' + G.버전 + (행사 ? ` · 행사 ${행사}초` : '');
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
