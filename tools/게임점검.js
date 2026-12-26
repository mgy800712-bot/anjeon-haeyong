// 게임 점검 — 브라우저 없이 미니게임 등록·문구·투영·판정을 확인하고, 게임마다 봇으로 성공·아차 길을 끝까지 돌려 본다.
//   node tools/게임점검.js            (--검수표: 봇이 돌며 화면에 쓴 글까지 모아 tools/게임검수표.html 을 새로 만든다)
// 그리기도 가짜 캔버스로 매 프레임 불러서, 그리다가 나는 오류까지 잡는다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ctx = { console, Math, JSON, Object, Array, Number, String, Map, Set };
ctx.window = ctx; vm.createContext(ctx);
const mgFiles = fs.readdirSync(path.join(ROOT, '게임/mg')).filter(f => f.endsWith('.js')).sort().map(f => '게임/mg/' + f);
for (const f of ['공통/행동요령.js', '게임/img/목록.js', '게임/js/틀.js', '게임/js/마을.js', '게임/js/인증서.js', ...mgFiles]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const G = ctx.게임;

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('  ✗ ' + m); } };

// 가짜 캔버스: 어떤 그리기 함수를 불러도 받아 준다
const 캔버스 = new Proxy({}, {
  get: (t, k) => (k in t ? t[k] : (t[k] = /Gradient$|Pattern$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => ({ width: 10 }))),
  set: (t, k, v) => ((t[k] = v), true)
});
// 캔버스에 쓴 글을 모은다(검수표용). 바뀌는 숫자 괄호 '(2/3)' '(40%)'는 떼고, 한두 자리 숫자만 있는 글은 뺀다
const 모은글 = new Map(); let 모음 = null;
const 모으기 = 이름 => (모음 = 모은글.get(이름) || 모은글.set(이름, new Set()).get(이름));
캔버스.fillText = t => { t = String(t).replace(/\s*\([\d\s/%.]+\)/g, '').trim(); if (모음 && t && !/^\d+번?$/.test(t)) 모음.add(t); };   // 가슴압박 '12번' 같은 셈 글도 뺀다

/* 0. 인증서 · 저장 규칙 */
{
  const cv = { getContext: () => 캔버스 };
  for (const 이름 of ['', '아주아주아주아주긴이름입니다']) {
    모으기('인증서');
    try { G.인증서({ 이름, 점수: 1234, 성공: 7, 판수: 9, 분야: ['화재'], 명령어: G.목록.map(m => G.문구(m).명령어), 기관: '' }, cv); ok(cv.width === 1000 && cv.height === 1414, '인증서는 1000x1414(A4 세로)'); }
    catch (e) { ok(false, '인증서 그리기 오류: ' + e.message); }
  }
  ok(G.인증서.분야들.every(f => G.목록.some(m => m.분야 === f)) && G.목록.every(m => G.인증서.분야들.includes(m.분야)), '인증서 분야 넷이 게임 분야와 같아야 함');
  // localStorage 에는 설정과 최고 점수만 — 이름 같은 입력값을 저장하는 줄이 생기면 여기서 걸린다
  const 흐름 = fs.readFileSync(path.join(ROOT, '게임/js/흐름.js'), 'utf8');
  const 키들 = [...흐름.matchAll(/저장\.쓰기\('([^']+)'/g)].map(m => m[1]);
  ok(키들.length && 키들.every(k => ['최고', '소리', '천천히', '크게', '가벼움', '순위'].includes(k)), 'localStorage 키는 설정·최고 점수·행사 순위만: ' + 키들);
  ok(!/localStorage\.setItem\((?!'안전해용\.게임\.' \+ k)/.test(흐름) && !/fetch\(|XMLHttpRequest|sendBeacon/.test(흐름), '저장·전송은 저장.쓰기 한 곳만, 바깥 전송 없음');
}

/* 1. 등록·문구 모양 */
const 번호들 = G.목록.map(m => m.번호);
ok(new Set(번호들).size === 번호들.length, '미니게임 번호가 겹침: ' + 번호들);
for (const m of G.목록) {
  const n = `${m.번호} ${m.이름}`;
  ok(m.시간 >= 3 && m.시간 <= 6, n + ': 시간은 3~6초');
  for (const f of ['준비', '갱신', '그리기', '힌트', '설명', '걸음']) ok(typeof m[f] === 'function', `${n}: ${f} 없음`);
  ok(Array.isArray(m.방법) && m.방법.length >= 1 && m.방법.length <= 3 && m.방법.every(x => x.trim() && x.length <= 35), n + ': 게임 하는 법은 1~3줄, 한 줄 35자까지');
  const T = G.문구(m);
  ok(/용!$/.test(T.명령어), `${n}: 명령어는 '~용!'으로 끝남 (${T.명령어})`);
  ok(T.상황 && T.출처, n + ': 상황·출처 비었음');
  ok(T.이렇게.length >= 1 && T.이렇게.length <= 2 && T.이렇게.every(s => typeof s === 'string' && s.trim()), n + ': 이렇게 해요는 1~2줄');
  ok(Object.keys(T.아차).length >= 1 && Object.values(T.아차).every(s => s && s.trim()), n + ': 아차 문구 비었음');
  ok(T.아차.시간 || m.시간끝, n + ': 시간이 다 됐을 때 문구(아차.시간) 또는 시간끝 필요');
}
const 지진줄 = ctx.행동요령.항목['지진'].줄;
for (const [이름, i] of [['지진', 0], ['잠가용', 1], ['밖으로', 3]]) {
  const m = G.목록.find(x => x.이름 === 이름);
  ok(m && G.문구(m).이렇게[0] === 지진줄[i], `${이름} 이렇게 해요가 공통/행동요령.js 지진 줄[${i}]과 다름`);
}
ok(번호들.join() === '1,2,3,4,5,6,7,8,9,10,11,12,13', '미니게임은 1~13번이 다 있어야 함: ' + 번호들);
G.마을.주제.forEach((z, i) => {
  const 들 = G.마을.게임들(i);
  ok(들.length === z.번호.length && 들.every(m => m.분야 === z.분야), `마을 ${z.곳}: 게임 분야가 '${z.분야}'와 다름`);
});

/* 2. 쿼터뷰 투영 ↔ 바닥 되돌리기 */
for (const [W, H] of [[360, 640], [390, 844], [576, 1024]]) {
  G.W = W; G.H = H;
  const v = G.쿼터뷰(40, 6, 0.55, 4);
  for (const [x, y] of [[0, 0], [6, 6], [1.5, 4.2], [5, 0.3]]) {
    const [bx, by] = v.바닥(...v.점(x, y));
    ok(Math.abs(bx - x) < 1e-9 && Math.abs(by - y) < 1e-9, `투영 되돌리기 틀림 ${W}x${H} (${x},${y})`);
  }
}

/* 3. 가슴압박 판정 */
const 압 = G.목록.find(m => m.이름 === '가슴압박');
const 두드림 = (첫, 간격, 끝) => { const a = []; for (let t = 첫; t <= 끝; t += 간격) a.push(+t.toFixed(3)); return a; };
const 템 = G.템포, 가장짧음 = 템.도전 * 템.가장빠름;
{ // 도전 순서: 13종이 꼭 한 번씩, 같은 주제가 잇달아 나오지 않음(끝 → 처음 포함)
  const 표 = G.차례표, 분야 = 표.map(n => (G.목록.find(m => m.번호 === n) || {}).분야);
  ok([...표].sort((a, b) => a - b).join() === G.목록.map(m => m.번호).join(), 'G.차례표에 모든 게임이 꼭 한 번씩 있어야 함');
  분야.forEach((b, i) => ok(b !== 분야[(i + 1) % 분야.length], `G.차례표 ${i + 1}번째와 다음이 같은 주제(${b})`));
}
ok(가장짧음 >= 1, `가장 빨라져도 기본 시간 밑으로는 줄지 않아야 함(도전×가장빠름 = ${가장짧음})`);
for (const 배 of [1, 가장짧음, 템.도전, 템.배움, 템.천천히]) { const t = 압.시간 * 배; ok(압.판정(두드림(0.4, 압.박자, t), t) === null, `박자대로 ${t.toFixed(1)}초(×${배}) → 성공이어야 함`); }
ok(압.판정(두드림(0.4, 0.7, 6), 6) === '느림', '0.7초 간격 → 느림');
ok(압.판정(두드림(0.4, 0.4, 6), 6) === '빠름', '0.4초 간격 → 빠름');
ok(압.판정([...두드림(0.4, 0.55, 2.6), ...두드림(4.1, 0.55, 6)], 6) === '멈춤', '중간에 1.5초 쉼 → 멈춤');
ok(압.판정(두드림(2.0, 0.55, 6), 6) === '멈춤', '2초 늦게 시작 → 멈춤');
ok(압.판정([], 6) === '멈춤', '안 누름 → 멈춤');
ok(Math.abs(60 / 압.박자 - 110) < 1e-9, '박자는 분당 110회여야 함');

/* 4. 봇으로 끝까지: 성공 길 · 아차 길 */
const 봇 = {
  소화기: {
    성공: (m, s, 판) => {
      const a = m.자리(s);
      if (!s.핀) { if (!s.당김) m.누름(s, { x: a.핀[0], y: a.핀[1] }, 판); else { m.끌기(s, { x: a.핀[0] + 90, y: a.핀[1] - 40 }, 판); } return; }
      const 살아있음 = a.불.find(c => c[2] > 0); if (!살아있음) return;
      const p = { x: 살아있음[0], y: 살아있음[1] };
      if (!s.뿌림) m.누름(s, p, 판); else m.끌기(s, p, 판);
    },
    핀: (m, s, 판) => { if (!s.뿌림 && s.헛 < 0) { const c = m.자리(s).불[1]; m.누름(s, { x: c[0], y: c[1] }, 판); } },
    위: (m, s, 판) => {
      const a = m.자리(s);
      if (!s.핀) { if (!s.당김) m.누름(s, { x: a.핀[0], y: a.핀[1] }, 판); else m.끌기(s, { x: a.핀[0] + 90, y: a.핀[1] - 40 }, 판); return; }
      if (!s.뿌림) m.누름(s, { x: G.W * 0.5, y: G.H * 0.2 }, 판);
    },
    시간: () => {}
  },
  지진: {
    성공: (m, s, 판) => {
      const a = m.자리(s);
      if (!s.밑) { if (!s.끔) m.누름(s, { x: a.나[0], y: a.나[1] }, 판); else { m.끌기(s, { x: a.탁자밑[0] - s.오프[0], y: a.탁자밑[1] - s.오프[1] }, 판); m.뗌(s, {}, 판); } return; }
      if (!s.누름) m.누름(s, { x: a.다리[0], y: a.다리[1] }, 판);
    },
    창가: (m, s, 판) => {
      const a = m.자리(s), [wx, wy] = G.거실뷰().점(0.8, 3.0);
      if (!s.끔) m.누름(s, { x: a.나[0], y: a.나[1] }, 판); else { m.끌기(s, { x: wx - s.오프[0], y: wy - s.오프[1] }, 판); m.뗌(s, {}, 판); }
    },
    밖: (m, s, 판) => {
      const a = m.자리(s), [wx, wy] = G.거실뷰().점(4.0, 0.7);
      if (!s.끔) m.누름(s, { x: a.나[0], y: a.나[1] }, 판); else { m.끌기(s, { x: wx - s.오프[0], y: wy - s.오프[1] }, 판); m.뗌(s, {}, 판); }
    },
    다리: (m, s, 판) => {
      const a = m.자리(s);
      if (!s.밑) { if (!s.끔) m.누름(s, { x: a.나[0], y: a.나[1] }, 판); else { m.끌기(s, { x: a.탁자밑[0] - s.오프[0], y: a.탁자밑[1] - s.오프[1] }, 판); m.뗌(s, {}, 판); } }
    },
    시간: () => {}
  },
  가슴압박: {
    성공: (m, s, 판) => { const n = s.시각.length; if (s.t >= 0.4 + n * m.박자) { const [x, y] = m.자리().가슴; m.누름(s, { x, y }, 판); } },
    빠름: (m, s, 판) => { const n = s.시각.length; if (s.t >= 0.4 + n * 0.38) { const [x, y] = m.자리().가슴; m.누름(s, { x, y }, 판); } },
    느림: (m, s, 판) => { const n = s.시각.length; if (s.t >= 0.4 + n * 0.75) { const [x, y] = m.자리().가슴; m.누름(s, { x, y }, 판); } },
    멈춤: () => {}
  }
};


const 점 = ([x, y]) => ({ x, y });
const 톡 = (m, s, 판, q) => { m.누름(s, 점(q), 판); if (m.뗌) m.뗌(s, 점(q), 판); };
// 쿼터뷰에서 '나'를 끌어 목표들(바닥 칸)로 한 걸음씩(0.25칸) 옮긴다. 다 가면 놓는다
const 끌고가기 = (m, s, 판, 길목) => {
  const a = m.자리(s);
  if (!s.끔) return m.누름(s, 점(a.나), 판);
  s.봇목 = s.봇목 || 0;
  if (s.봇목 < 길목.length && Math.hypot(s.나.x - 길목[s.봇목][0], s.나.y - 길목[s.봇목][1]) < 0.05) s.봇목++;
  const 다음 = 길목[s.봇목];
  if (!다음) return m.뗌(s, {}, 판);
  const dx = 다음[0] - s.나.x, dy = 다음[1] - s.나.y, d = Math.hypot(dx, dy), k = Math.min(1, 0.25 / d);
  const [px, py] = a.점(s.나.x + dx * k, s.나.y + dy * k);
  m.끌기(s, { x: px - s.오프[0], y: py - s.오프[1] }, 판);
};
Object.assign(봇, {
  연기대피: {   // 단추 고르기 세 번. 틀리는 길은 앞 단계까지 맞게 고르고 틀린 단추
    성공: (m, s, 판, t) => { if (t < 0.2) return 톡(m, s, 판, [G.W / 2, G.H * 0.3]); 톡(m, s, 판, m.자리(s).맞음); },   // 단추 밖을 눌러도 벌하지 않음
    코: (m, s, 판) => 톡(m, s, 판, m.자리(s).틀림),
    서서: (m, s, 판) => 톡(m, s, 판, m.자리(s)[s.단계 === 1 ? '틀림' : '맞음']),
    엘리베이터: (m, s, 판) => 톡(m, s, 판, m.자리(s)[s.단계 === 2 ? '틀림' : '맞음']),
    시간: () => {}
  },
  아파트화재: Object.fromEntries([['성공@우리집', '손등', '문'], ['성공@복도', '손등', '수건'], ['손바닥@복도', '손바닥'], ['손바닥@우리집', '손바닥'], ['연기@복도', '손등', '문'], ['머묾@우리집', '손등', '수건'], ['시간@복도']].map(([길, 손, 고름]) => [길, (m, s, 판) => {
    const a = m.자리(s);
    if (!손) return;
    if (s.단계 === '살피기' && !s.손) return 톡(m, s, 판, a[손]);
    if (s.단계 === '고르기' && 고름) 톡(m, s, 판, a[고름]);
  }])),
  잠가용: {
    성공: (m, s, 판, t) => { const a = m.자리(); if (t < 0.2) return 톡(m, s, 판, a.헛); const k = ['밸브잠김', '차단기내림', '문열림'].find(x => !s.상태[x]); if (k) 톡(m, s, 판, a[k]); },
    시간: (m, s, 판) => 톡(m, s, 판, m.자리().헛)
  },
  밖으로: {
    성공: (m, s, 판) => { if (!s.가방) return 톡(m, s, 판, m.자리(s).가방); 끌고가기(m, s, 판, [[1.5, 3.5], [5.0, 6.0]]); },
    머리: (m, s, 판) => 끌고가기(m, s, 판, [[1.5, 3.5], [5.0, 6.0]]),
    건물: (m, s, 판) => { if (!s.가방) return 톡(m, s, 판, m.자리(s).가방); if (s.나.x < 5.4) 끌고가기(m, s, 판, [[5.5, 0.9]]); },
    차: (m, s, 판) => { if (!s.가방) return 톡(m, s, 판, m.자리(s).가방); 끌고가기(m, s, 판, [[1.5, 3.2], [6.9, 3.2]]); },
    시간: () => {}
  },
  도움요청: {
    성공: (m, s, 판) => { const a = m.자리(s); if (s.단계 === '말') return 톡(m, s, 판, a.콕); if (s.단계 === '신고') return 톡(m, s, 판, a.사람[0]); if (s.단계 === '충격기') 톡(m, s, 판, a.사람[s.충격기 < 0 && s.신고 === 0 ? 1 : 0]); },
    누구: (m, s, 판) => 톡(m, s, 판, m.자리(s).아무나),
    시간: () => {}
  },
  자동심장충격기: {
    성공: (m, s, 판) => { const i = s.패드.findIndex(d => d.붙음 < 0); if (i < 0) return; const a = m.자리(s), 빈 = a.목표.find((q, n) => !s.패드.some(d => d.붙음 === n)); m.누름(s, 점(a.패드[i]), 판); m.끌기(s, 점(빈), 판); m.뗌(s, {}, 판); },
    자리: (m, s, 판) => { const a = m.자리(s); m.누름(s, 점(a.패드[0]), 판); m.끌기(s, 점(a.틀린곳), 판); m.뗌(s, {}, 판); },
    붙음: (m, s, 판) => { const a = m.자리(s), i = s.패드.findIndex(d => d.붙음 < 0); m.누름(s, 점(a.패드[i]), 판); m.끌기(s, 점(a.목표[0]), 판); m.뗌(s, {}, 판); },
    시간: () => {}
  },
  빙판길: {
    성공: (m, s, 판, t) => {
      const a = m.자리(s);
      if (!s.손) return 톡(m, s, 판, a.나);
      if (s.y < 1.5) { m.누름(s, 점(a.나), 판); m.끌기(s, 점(a.점(s.x, 1.6, 1.0)), 판); return m.뗌(s, {}, 판); }
      톡(m, s, 판, s.마지막 === '왼발' ? a.오른발 : a.왼발);
    },
    주머니: (m, s, 판) => 톡(m, s, 판, m.자리(s).왼발),
    보폭: (m, s, 판) => { const a = m.자리(s); if (!s.손) return 톡(m, s, 판, a.나); if (!s.누른발) m.누름(s, 점(a.왼발), 판); },
    휴대폰: (m, s, 판) => { const a = m.자리(s); if (!s.손) return 톡(m, s, 판, a.나); if (s.폰 > 0) 톡(m, s, 판, a.알림); },
    빙판: (m, s, 판) => { const a = m.자리(s); if (!s.손) return 톡(m, s, 판, a.나); 톡(m, s, 판, s.마지막 === '왼발' ? a.오른발 : a.왼발); },
    시간: (m, s, 판) => { if (!s.손) 톡(m, s, 판, m.자리(s).나); }
  },
  난방기: {
    성공: (m, s, 판, t) => { const a = m.자리(); if (t < 0.2) return 톡(m, s, 판, a.안전); const k = ['빨래', '멀티탭', '전기장판'].find(x => !s.찾음[x]); if (k) 톡(m, s, 판, a[k]); },
    시간: (m, s, 판) => 톡(m, s, 판, m.자리().안전)
  },
  블랙아이스: {   // 다리 앞에서 「속도 줄이기」 톡 한 번
    성공: (m, s, 판) => { const 앞 = m.얼음[0] - s.d; if (앞 > 0 && 앞 < m.미리 && !s.줄임) 톡(m, s, 판, m.자리().브레이크); },
    '성공@일찍': (m, s, 판) => { if (!s.줄임) 톡(m, s, 판, m.자리().브레이크); },   // 시작하자마자 줄여도 시간이 모자라지 않아야 함
    속도: () => {},
    급제동: (m, s, 판) => { const 앞 = m.얼음[0] - s.d; if ((앞 > 0 && 앞 < m.미리 && !s.줄임) || (앞 < -2 && s.d < m.얼음[1])) 톡(m, s, 판, m.자리().브레이크); }
  },
  눈치우기: {
    성공: (m, s, 판) => {
      const a = m.자리(s);
      if (m.치움(s) < 0.9) { const q = a.남은칸[0]; if (!s.문지름) m.누름(s, 점(q), 판); else m.끌기(s, 점(q), 판); return; }
      m.뗌(s, {}, 판); 톡(m, s, 판, a.경사로);
    },
    시간: (m, s, 판) => 톡(m, s, 판, m.자리(s).경사로)
  }
});

function 한판(m, 길, 배율 = 1) {
  const 결과 = { 끝: null };
  const 판 = { mg: m, 경우: 길.split('@')[1], 시간: m.시간 * 배율, t: 0, 남은: m.시간 * 배율, 성공: () => { 결과.끝 = 결과.끝 || '성공'; }, 아차: k => { 결과.끝 = 결과.끝 || k; } };
  const s = {}; G.효과비움(); m.준비(s, 판); ok(m.걸음(s)[0] === 0, m.이름 + ': 처음 걸음은 0이어야 함');
  const dt = 1 / 30;
  while (!결과.끝 && 판.t < 판.시간) {
    판.t += dt; 판.남은 = 판.시간 - 판.t;
    봇[m.이름][길](m, s, 판, 판.t);
    m.갱신(s, dt, 판);
    G.때 += dt; if (m.효과) m.효과(s, dt); G.효과갱신(dt);
    m.그리기(s, 캔버스, 판); G.효과그리기(캔버스);
    const [n, 모두] = m.걸음(s); if (!(n >= 0 && n <= 모두 && 모두 <= 5)) { ok(false, `${m.이름} ${길}: 걸음이 이상함 (${n}/${모두})`); 판.t = 1e9; }
    const 말 = m.설명(s); if (typeof 말 !== 'string' || !말.trim() || 말.length > 45) { ok(false, `${m.이름} ${길}: 설명이 비었거나 너무 김 (${말})`); 판.t = 1e9; } else 캔버스.fillText(말);   // 검수표에도 모은다
    const h = m.힌트(s);   // 힌트가 있으면 화면 안의 점이어야 함
    if (h) for (const q of [h.점, h.끌어].filter(Boolean)) if (!(q[0] >= 0 && q[0] <= G.W && q[1] >= 0 && q[1] <= G.H)) { ok(false, `${m.이름} ${길}: 힌트가 화면 밖 (${q})`); 판.t = 1e9; break; }
  }
  if (!결과.끝) { 판.s = s; G.시간다됨(판); }
  return { 끝: 결과.끝, 걸림: 판.t };
}

for (const [W, H] of [[360, 640], [390, 844]]) {
  G.W = W; G.H = H;
  for (const m of G.목록) {
    모으기(m.이름);
    const 길들 = 봇[m.이름];
    ok(길들, `${m.이름}: 봇이 없음 (tools/게임점검.js 에 추가)`);
    if (!길들) continue;
    for (const 길 of Object.keys(길들)) {
      if (길 === '성공' && !m.저절로) { const s0 = {}; m.준비(s0, { 시간: m.시간 }); ok(m.힌트(s0), `${m.이름}: 처음 힌트가 없음`); }   // 저절로 움직이는 판은 때가 되면 힌트
      for (const 배율 of 길 === '성공' ? [템.도전, 가장짧음] : [템.도전]) {   // 성공은 가장 빨라졌을 때도 되는지
        let r;
        try { r = 한판(m, 길, 배율); } catch (e) { ok(false, `${m.이름} ${길}: 오류 ${e.stack.split('\n').slice(0, 2).join(' / ')}`); continue; }
        ok(r.끝 === 길.split('@')[0], `${W}x${H} ${m.이름} 봇 '${길}'(시간 ×${배율}) → '${r.끝}' (${r.걸림.toFixed(2)}초)`);
      }
    }
  }
}

// 할 일을 다 하고 마무리 장면이 도는 동안 시간이 끝나도 성공이어야 함(패드를 다 붙였는데 시간이 끝나 아차가 되던 것)
for (const 이름 of ['연기대피', '아파트화재', '도움요청', '자동심장충격기', '눈치우기']) {
  const m = G.목록.find(x => x.이름 === 이름), 길 = Object.keys(봇[이름]).find(k => k.startsWith('성공')), s = {};
  let 끝 = null; const 판 = { mg: m, s, 경우: 길.split('@')[1], 시간: 9, t: 0, 성공: () => { 끝 = 끝 || '성공'; }, 아차: k => { 끝 = 끝 || k; } };
  m.준비(s, 판);
  while (!끝 && 판.t < 9) { 판.t += 1 / 30; 봇[이름][길](m, s, 판, 판.t); if (끝) break; const [n, 모두] = m.걸음(s); if (n >= 모두) { G.시간다됨(판); break; } m.갱신(s, 1 / 30, 판); }
  ok(끝 === '성공' && 판.t < 9, `${이름}: 다 해낸 뒤 시간이 끝나면 성공이어야 함 (${끝})`);
}

모음 = null;
if (process.argv.includes('--검수표') && !fail) console.log('검수표: ' + 검수표());

/* 검수표: 게임마다 화면 문구(명령어·상황·이렇게 해요·아차·게임 속 안내 글) + 출처 + 검수 상태 + 의견 칸. A4 가로로 인쇄 */
function 검수표() {
  const 근거 = require('./게임근거.js');
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const 칸 = '<span class="box"></span>맞음 <span class="box"></span>고침';
  const 줄 = (구분, 글) => `<tr><th>${구분}</th><td>${글}</td><td class="chk">${칸}</td><td></td></tr>`;
  let 개수 = 0;
  const 표 = G.목록.map(m => {
    const T = G.문구(m), 상태 = (ctx.행동요령.항목['게임.' + m.이름] || {}).검수 || '검수 전';
    const 안내 = [...(모은글.get(m.이름) || [])];
    개수 += 2 + m.방법.length + T.이렇게.length + Object.keys(T.아차).length + 안내.length;
    return `<tbody class="game"><tr class="sec"><td colspan="4">${m.번호}. ${e(m.이름)} 「${e(T.명령어)}」 · ${e(m.분야)} · 출처: ${e(T.출처)} · <span class="${상태 === '검수 완료' ? 'done' : ''}">${e(상태)}</span>${m.검수필수 ? ' <span class="must">검수 필수</span>' : ''}</td></tr>`
      + 줄('명령어', e(T.명령어)) + 줄('상황', e(T.상황))
      + m.방법.map((s, i) => 줄('게임 하는 법 ' + (i + 1), e(s))).join('')
      + T.이렇게.map((s, i) => 줄('이렇게 해요 ' + (i + 1), e(s))).join('')
      + Object.entries(T.아차).map(([k, s]) => 줄(`아차 (${e(k)})`, e(s))).join('')
      + 줄('게임 속 안내 글', 안내.length ? '<ul>' + 안내.map(s => `<li>${e(s)}</li>`).join('') + '</ul>' : '(없음)')
      + `<tr><th>근거 자료</th><td colspan="3"><ul class="src">${근거[m.번호].map(([이름, 글, 주소]) => `<li><b>${e(이름)}</b> “${e(글)}” <small>${e(주소)}</small></li>`).join('')}</ul></td></tr>`
      + (m.검수메모 ? `<tr><th class="need">확인해 주실 점</th><td colspan="3">${e(m.검수메모)}<span class="write"></span></td></tr>` : '')
      + '</tbody>';
  }).join('\n');
  // 시작·설정·결과 화면(index.html 의 글)과 인증서 그림에 쓰는 글
  const 쪽 = fs.readFileSync(path.join(ROOT, '게임/index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<head>[\s\S]*?<\/head>/g, '');
  const 화면글 = [...new Set([...쪽.matchAll(/>([^<>]*[가-힣][^<>]*)</g)].map(x => x[1].replace(/\s+/g, ' ').trim()))];
  const 인증서글 = [...(모은글.get('인증서') || [])].filter(s => !/아주아주|1234|\d+ \/ \d+|\d{4}년/.test(s));   // 점검용 이름·점수·날짜는 뺀다
  const 오늘 = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const 틀 = fs.readFileSync(path.join(ROOT, 'tools/검수표.html'), 'utf8').match(/<style>[\s\S]*?<\/style>/)[0];
  const 쪽글 = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>「안전해용!」 게임 문구 검수표</title>
<!-- node tools/게임점검.js --검수표 가 만든다(손으로 고치지 말 것). 문구는 게임/mg/*.js 와 공통/행동요령.js, 게임 속 안내 글은 점검 봇이 끝까지 해 보며 화면에 쓴 글. 브라우저로 열어 Ctrl+P(A4 가로) -->
${틀.replace('</style>', '  .chk { white-space: nowrap; font-size: 10pt; }\n  tbody.game { break-inside: auto; }\n  td ul { columns: 2; }\n  td ul.src { columns: 1; }\n  .src small { word-break: break-all; color: #555; }\n</style>')}
</head>
<body>
<h1>「안전해용!」 게임 문구 검수표</h1>
<p class="meta">안전정책과·용인소방서 검토용 · 게임 v${e(G.버전)} · 만든 날 ${오늘} · 미니게임 ${G.목록.length}종, 문구 ${개수}개</p>
<div class="how">
  <b>보는 법</b>
  <ol>
    <li>문구마다 <span class="box"></span>맞음 / <span class="box"></span>고침 에 표시하고, 오른쪽 칸에 의견(고칠 점)을 적어 주세요. 초등 3학년이 읽을 수 있는 쉬운 말인지도 봐 주세요.</li>
    <li><span class="must">검수 필수</span> 게임(${G.목록.filter(m => m.검수필수).map(m => m.번호).join('·')}번)은 꼭 확인해 주세요. <b class="need">확인해 주실 점</b> 줄에 여쭐 것을 적었어요.</li>
    <li><b>근거 자료</b> 줄은 만든 사람이 공식 자료를 열어 대조한 것이에요(원문 구절과 주소). 전문가 검수를 대신하지 않아요.</li>
    <li>「아차」는 실패했을 때 「아차! 3초 전」 화면 왼쪽에 나오는 글, 「이렇게 해요」는 오른쪽에 출처와 함께 나오는 글이에요.</li>
    <li>「게임 속 안내 글」은 점검 프로그램이 게임을 끝까지 해 보며 화면에 나온 글을 모은 것이에요(바뀌는 숫자는 뺌).</li>
    <li>확인이 끝나면 담당자가 <code>공통/행동요령.js</code>에 게임 문구를 옮기고 검수를 "검수 완료"로 바꿉니다.</li>
  </ol>
  <p class="screen-only">인쇄: Ctrl+P → 용지 A4 가로.</p>
</div>

<h2>1. 미니게임 ${G.목록.length}종 — 내용과 출처가 맞나요?</h2>
<table>
  <colgroup><col style="width:13%"><col style="width:52%"><col style="width:11%"><col style="width:24%"></colgroup>
  <thead><tr><th>구분</th><th>화면 문구</th><th>확인</th><th>의견(고칠 점)</th></tr></thead>
${표}
</table>

<h2 class="page">2. 시작·설정·결과 화면과 인증서의 글</h2>
<table>
  <colgroup><col style="width:13%"><col style="width:52%"><col style="width:11%"><col style="width:24%"></colgroup>
  <thead><tr><th>구분</th><th>화면 문구</th><th>확인</th><th>의견(고칠 점)</th></tr></thead>
  <tbody>
${줄('화면 글', '<ul>' + 화면글.map(s => `<li>${e(s)}</li>`).join('') + '</ul>')}
${줄('인증서', '<ul>' + 인증서글.map(s => `<li>${e(s)}</li>`).join('') + '</ul>')}
  </tbody>
</table>

<p class="sign">확인한 곳 <span class="box"></span>안전정책과 <span class="box"></span>용인소방서 · 확인한 날 <span class="blank"></span> · 확인한 분 <span class="blank"></span></p>
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, 'tools/게임검수표.html'), 쪽글);
  return `tools/게임검수표.html (문구 ${개수}개, 화면 글 ${화면글.length}개, 인증서 글 ${인증서글.length}개)`;
}

console.log('검수 필수: ' + G.목록.filter(m => m.검수필수).map(m => m.번호 + ' ' + m.이름).join(', '));
console.log(fail ? `\n점검 실패 ${fail}건` : `점검 통과 — 미니게임 ${G.목록.length}종 (${G.목록.map(m => m.번호 + ' ' + m.이름).join(', ')})`);
process.exit(fail ? 1 : 0);
