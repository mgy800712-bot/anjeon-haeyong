/* 탈출해용!(불길 탈출) — 규칙: 층 만들기 · 불과 연기 · 주인공 · 문.
   화면(DOM·캔버스)은 건드리지 않는다. 그래서 tools/탈출점검.js 가 node에서 자동 플레이로 난이도를 잰다. 그리기·조작은 탈출.js.
   좌표는 칸(타일). x는 오른쪽, y는 아래. 한 칸 = 1. 칸 (x, y)의 가운데는 (x + .5, y + .5) */
(function (뿌리) {
  'use strict';

  const 칸 = { 바닥: 0, 벽: 1, 문: 2, 계단: 3, 승강기: 4, 비상벨: 5, 가구: 6 };
  const 층수 = 5;   // 시험판: 5층 → 1층
  /* ── 난이도는 여기만 ── 값 5개는 5층 → 1층 순서 */
  const 난이도 = {
    번짐: [0.24, 0.29, 0.33, 0.37, 0.41],     // 불이 옆 칸으로 옮겨붙는 빠르기(1초에 한 칸으로 옮을 확률)
    불씨: [1, 1, 2, 2, 2],                     // 들어갈 때 이미 타고 있는 곳
    연기방: [1, 1, 2, 2, 2],                   // 들어갈 때 이미 연기가 찬 방
    뒤불: [5, 3.6, 3.2, 2.8, 2.5],             // 들어온 자리 뒤에서 쫓는 불길이 붙기까지(초)
    쫓기: [1.1, 1.8, 2.3, 2.8, 3.3],           // 쫓는 불길이 옆 칸으로 옮겨붙는 빠르기. 닫힌 문 앞에서는 멈춘다(문버팀)
    닫힌문: [0.4, 0.5, 0.55, 0.6, 0.65],       // 처음에 닫혀 있는 문의 비율
    달리기: 3.7, 낮추기: 2.1,                   // 1초에 가는 칸 수
    연기숨: 0.36, 낮춤덕: 0.24, 수건덕: 0.5,     // 짙은 연기 속에서 1초에 줄어드는 숨 · 낮추면/수건이 있으면 곱하는 값
    쉬기: 0.05, 층쉼: 0.3, 불데임: 0.28,        // 맑은 곳에서 1초에 차는 숨 · 계단에서 차는 숨 · 불에 닿으면 줄어드는 숨
    문버팀: 18, 문열기: 0.45, 수건시간: 16
  };

  // 씨앗이 같으면 늘 같은 수가 나오는 난수 → '오늘의 건물'은 모두에게 같다
  const 난수 = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const 옆 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  /* ── 층 만들기 ── 방 줄과 복도 줄을 번갈아 쌓고, 모든 방이 이어지게 문을 단다(고리도 조금 있어 돌아갈 길이 생긴다) */
  function 만들기(씨앗, 단계) {   // 계단이 너무 가까운 층은 버리고 다시 뽑는다
    for (let i = 0; ; i++) { const 층 = 지어보기(씨앗 + i * 1009, 단계); if (i > 30 || 거리재기(층) >= [13, 16, 18, 20, 22][단계]) return 층; }
  }
  function 거리재기(층) {   // 들어온 자리에서 가장 가까운 계단까지 걷는 칸 수
    const 거 = new Map([[층.시작, 0]]), 줄 = [층.시작];
    while (줄.length) { const k = 줄.shift(); for (const d of [1, -1, 층.W, -층.W]) { const v = 층.판[k + d]; if (v === 칸.계단) return 거.get(k) + 1; if (!거.has(k + d) && (v === 칸.바닥 || v === 칸.문)) { 거.set(k + d, 거.get(k) + 1); 줄.push(k + d); } } }
    return 0;
  }
  function 지어보기(씨앗, 단계) {
    const 뽑 = 난수(씨앗 * 31 + 단계 * 7919 + 1), 정 = (a, b) => a + Math.floor(뽑() * (b - a + 1)), 골라 = a => a[Math.floor(뽑() * a.length)];
    const 줄들 = [['방', '복', '방', '방'], ['방', '방', '복', '방', '방'], ['방', '복', '방', '방', '복', '방'], ['방', '방', '복', '방', '복', '방'], ['방', '복', '방', '방', '복', '방', '방']][단계];
    const 안폭 = [11, 11, 12, 13, 13][단계], 눕힘 = 뽑() < 0.3;
    const 높이들 = 줄들.map(z => (z === '복' ? 2 : 줄들.length > 4 ? 3 : 정(3, 4)));
    const w0 = 안폭 + 2, h0 = 높이들.reduce((a, b) => a + b + 1, 1), W = 눕힘 ? h0 : w0, H = 눕힘 ? w0 : h0;
    const 판 = new Uint8Array(W * H).fill(칸.벽), 방 = new Int16Array(W * H).fill(-1), 방들 = [];
    const 자리 = (x, y) => (눕힘 ? x * W + y : y * W + x);   // 눕힌 층은 가로세로를 바꿔 놓는다
    let y = 1;
    줄들.forEach((z, r) => {
      const h = 높이들[r], 폭들 = [];
      if (z === '복') 폭들.push(안폭);
      else { let 남 = 안폭; while (남 >= 7) { const w = Math.min(남 - 4, 정(3, 5)); 폭들.push(w); 남 -= w + 1; } 폭들.push(남); if (뽑() < 0.5) 폭들.reverse(); }
      let x = 1;
      for (const w of 폭들) {
        const id = 방들.length, 칸들 = [];
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = 자리(x + i, y + j); 판[k] = 칸.바닥; 방[k] = id; 칸들.push(k); }
        방들.push({ id, 복도: z === '복', 칸들, 줄: r, 가운데: 자리(x + (w >> 1), y + (h >> 1)) });
        x += w + 1;
      }
      y += h + 1;
    });
    const 바닥임 = k => 판[k] === 칸.바닥, 안 = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

    // 문 자리 후보: 양쪽이 서로 다른 방인 벽
    const 짝 = new Map();
    for (let Y = 1; Y < H - 1; Y++) for (let X = 1; X < W - 1; X++) {
      const k = Y * W + X; if (판[k] !== 칸.벽) continue;
      for (const [a, b] of [[k - 1, k + 1], [k - W, k + W]]) if (바닥임(a) && 바닥임(b) && 방[a] !== 방[b]) {
        const 열쇠 = Math.min(방[a], 방[b]) + '-' + Math.max(방[a], 방[b]); if (!짝.has(열쇠)) 짝.set(열쇠, []); 짝.get(열쇠).push([k, a, b]);
      }
    }
    const 문들 = new Map(), 조상 = 방들.map((_, i) => i), 뿌 = i => (조상[i] === i ? i : (조상[i] = 뿌(조상[i])));
    const 잇기 = 방들.map(() => []);
    const 순서 = [...짝.values()].map(v => [뽑() - (v.some(([, a, b]) => 방들[방[a]].복도 || 방들[방[b]].복도) ? 0.35 : 0), v]).sort((a, b) => a[0] - b[0]);
    for (const [, v] of 순서) {
      const [k, a, b] = 골라(v), A = 방[a], B = 방[b], 새 = 뿌(A) !== 뿌(B);
      if (!새 && 뽑() > 0.38) continue;
      조상[뿌(A)] = 뿌(B); 잇기[A].push(B); 잇기[B].push(A);
      판[k] = 칸.문; 문들.set(k, { k, a, b, 열림: 뽑() > 난이도.닫힌문[단계], 버팀: 1, 탐: false, 닫은적: false });
    }

    // 들어온 곳(첫 줄)과 계단 두 곳. 계단은 문을 여러 개 지나야 나오는 방의 벽에
    const 첫방 = 골라(방들.filter(r => r.줄 === 0));
    const 걸음 = 방들.map(() => 99); 걸음[첫방.id] = 0;
    for (const 줄 = [첫방.id]; 줄.length;) { const a = 줄.shift(); for (const b of 잇기[a]) if (걸음[b] === 99) { 걸음[b] = 걸음[a] + 1; 줄.push(b); } }
    const 벽자리 = (id, 바깥만) => {   // 그 방에 붙은 벽 중 뒤가 비지 않은 곳: [벽 칸, 앞에 서는 바닥 칸]
      const 답 = [];
      for (const k of 방들[id].칸들) for (const [dx, dy] of 옆) {
        const X = k % W, Y = (k / W | 0), b = (Y + dy) * W + X + dx; if (판[b] !== 칸.벽) continue;
        const 뒤X = X + 2 * dx, 뒤Y = Y + 2 * dy; if (바깥만 && 안(뒤X, 뒤Y)) continue;
        if (옆.some(([ex, ey]) => { const c = (Y + dy + ey) * W + X + dx + ex; return 안(X + dx + ex, Y + dy + ey) && 판[c] >= 칸.문 && 판[c] <= 칸.비상벨; })) continue;   // 문·계단과 나란히 붙이지 않는다
        답.push([b, k]);
      }
      return 답;
    };
    const 달기 = (id, 종류, 바깥만) => { let c = 벽자리(id, 바깥만); if (!c.length && 바깥만) c = 벽자리(id); if (!c.length) return null; const [k, 앞] = 골라(c); 판[k] = 종류; return { k, 앞, 방: id }; };
    const 먼순 = 방들.filter(r => r.id !== 첫방.id).sort((a, b) => 걸음[b.id] - 걸음[a.id] || b.줄 - a.줄);
    const 먼곳 = 먼순.filter(r => 걸음[r.id] >= Math.max(2, 걸음[먼순[0].id] - 1)), 계단들 = [];
    { const r = 골라(먼곳.length ? 먼곳 : 먼순.slice(0, 1)), a = 달기(r.id, 칸.계단, true); if (a) 계단들.push(a);
      const 둘째 = 먼순.filter(q => q.id !== r.id && 걸음[q.id] >= 3); if (둘째.length) { const b = 달기(골라(둘째).id, 칸.계단, true); if (b) 계단들.push(b); } }
    const 복도들 = 방들.filter(r => r.복도), 승강기 = 달기(골라(복도들).id, 칸.승강기), 벨 = 달기(골라(복도들).id, 칸.비상벨);

    // 가구: 막지 않고 불만 빨리 옮긴다(책상·상자). 문 앞과 들어온 자리는 비운다
    const 비울 = new Set([첫방.가운데, ...계단들.map(c => c.앞), 승강기 && 승강기.앞, 벨 && 벨.앞]); for (const d of 문들.values()) { 비울.add(d.a); 비울.add(d.b); }
    const 가구들 = [];
    for (const r of 방들) if (!r.복도) for (let i = 정(1, 2); i > 0; i--) { const k = 골라(r.칸들); if (!비울.has(k) && 판[k] === 칸.바닥) { 판[k] = 칸.가구; 가구들.push({ k, 꼴: 정(0, 3) }); if (!이어짐()) { 판[k] = 칸.바닥; 가구들.pop(); } } }
    function 이어짐() {   // 방 안 바닥이 가구로 갈라지지 않았는지
      const 본 = new Set([첫방.가운데]), 줄 = [첫방.가운데]; let 수 = 0; for (const v of 판) if (v === 칸.바닥 || v === 칸.문) 수++;
      while (줄.length) { const k = 줄.pop(); for (const d of [1, -1, W, -W]) if (!본.has(k + d) && (판[k + d] === 칸.바닥 || 판[k + d] === 칸.문)) { 본.add(k + d); 줄.push(k + d); } }
      return 본.size === 수;
    }
    const 수건방 = 골라(방들.filter(r => !r.복도 && r.id !== 첫방.id)), 수건 = 골라(수건방.칸들.filter(k => 판[k] === 칸.바닥 && !비울.has(k)).concat(수건방.칸들.filter(k => 판[k] === 칸.바닥)).slice(0, 4));

    // 불씨: 들어온 방에서 문 둘 넘어(1층 쪽일수록 계단 가는 길목에). 뒤불: 들어온 방 구석
    const 불방 = 방들.filter(r => 걸음[r.id] >= 2 && !계단들.some((c, i) => i === 0 && c.방 === r.id)), 불씨 = [];
    // 불난 방을 모두 피해서도 계단에 갈 수 있는 방에만 불을 놓는다(운이 나빠서 못 나가는 층이 없게)
    const 불난 = new Set(), 갈길있음 = () => { const 본 = new Set([첫방.id]), 줄 = [첫방.id]; while (줄.length) for (const b of 잇기[줄.pop()]) if (!본.has(b) && !불난.has(b)) { 본.add(b); 줄.push(b); } return 계단들.some(c => 본.has(c.방)); };
    for (const r of 불방.map(r => [뽑(), r]).sort((a, b) => a[0] - b[0]).map(a => a[1])) { if (불씨.length >= 난이도.불씨[단계]) break; 불난.add(r.id); if (갈길있음()) 불씨.push(골라(r.칸들)); else 불난.delete(r.id); }
    for (const m of 문들.values()) if (불난.has(방[m.a]) !== 불난.has(방[m.b]) && 뽑() < 0.75) m.열림 = false;
    const 첫x = 첫방.가운데 % W, 첫y = 첫방.가운데 / W | 0, 뒤불 = 첫방.칸들.slice().sort((a, b) => Math.hypot(b % W - 첫x, (b / W | 0) - 첫y) - Math.hypot(a % W - 첫x, (a / W | 0) - 첫y))[0];
    const 연기방 = 방들.filter(r => 걸음[r.id] >= 2).map(r => [뽑(), r.id]).sort((a, b) => a[0] - b[0]).slice(0, 난이도.연기방[단계]).map(a => a[1]);
    return { 연기방, 씨앗, 단계, W, H, 판, 방, 방들, 문들, 첫방: 첫방.id, 시작: 첫방.가운데, 계단들, 승강기, 벨, 수건, 가구들, 불씨, 뒤불 };
  }

  /* ── 한 층의 상태 ── 숨과 점수는 층을 넘어 이어진다 */
  function 시작(씨앗, 단계 = 0, 이어 = {}) {   // 들어선 순간 이미 불길이나 뜨거운 문으로 길이 막힌 층은 버리고 다시 뽑는다
    for (let i = 0; ; i++) { const s = 들어서기(씨앗 + i * 50021, 단계, 이어); if (i > 20 || !막혔나(s)) return s; }
  }
  const 막혔나 = s => 길찾기(s, (j, k) => (s.불[j] > 0.35 || 잠긴(s, j, k) ? 막힌값 : 1)).값 >= 막힌값;
  function 들어서기(씨앗, 단계, 이어) {
    const 층 = 만들기(씨앗, 단계), n = 층.W * 층.H;
    const s = {
      층, t: 0, 숨: 1, 점수: 0, 문닫음: 0, 벨수: 0, 느림: 1, ...이어,   // 느림: 천천히 모드면 불·연기가 그만큼 천천히(걷기는 그대로)
      x: 층.시작 % 층.W + 0.5, y: (층.시작 / 층.W | 0) + 0.5, vx: 0, vy: 0, 보는쪽: [0, 1], 낮춤: !!이어.낮춤, 걷는중: false,
      불: new Float32Array(n), 탄: new Float32Array(n), 쫓: new Uint8Array(n), 연기: new Float32Array(n), 새연기: new Float32Array(n),
      본: new Set(), 미는: null, 미는때: 0, 닫는: 0, 덴: 0, 뜨알림: 0, 수건: 0, 수건있음: true, 벨울림: 0, 끝: null, 셈: 0, 사건: [], 뽑: 난수(씨앗 * 131 + 단계 * 17 + 5)
    };
    for (const k of 층.불씨) s.불[k] = 0.7;
    for (const id of 층.연기방) for (const k of 층.방들[id].칸들) s.연기[k] = 1.2;
    for (let i = 0; i < 40; i++) 번지기(s, 0.1);   // 들어섰을 때 이미 4초쯤 탄 불
    보기(s);
    return s;
  }
  const 문 = (s, k) => s.층.문들.get(k);
  const 뚫림 = (s, k) => { const v = s.층.판[k]; return v === 칸.바닥 || v === 칸.가구 || (v === 칸.문 && 문(s, k).열림); };   // 불·연기가 지나는 칸
  const 갈수 = (s, k) => { const v = s.층.판[k]; return v === 칸.바닥 || (v === 칸.문 && 문(s, k).열림); };                       // 사람이 서는 칸

  // 불 · 연기 한 걸음(0.1초). 닫힌 문은 불을 버티고 연기를 거의 막는다
  function 번지기(s, dt) {
    const { 층, 불, 연기, 새연기, 탄, 쫓 } = s, { W, 판, 문들, 단계 } = 층, n = 판.length, p = 난이도.번짐[단계] * s.느림;
    for (let k = 0; k < n; k++) {
      if (불[k] <= 0) continue;
      탄[k] += dt; 불[k] = 탄[k] > 26 ? Math.max(0, 불[k] - dt * 0.25) : Math.min(1, 불[k] + dt * (쫓[k] ? 3.5 : 0.7));
      if (불[k] < 0.6) continue;
      for (const d of [1, -1, W, -W]) {
        const j = k + d, v = 판[j];
        if (v === 칸.문 && !문들.get(j).열림) { const m = 문들.get(j); m.버팀 -= dt / 난이도.문버팀; if (m.버팀 <= 0) { m.열림 = m.탐 = true; 불[j] = 0.5; 쫓[j] = 쫓[k]; s.사건.push({ 종류: '문탐', k: j }); } continue; }
        if (불[j] > 0 || 탄[j] > 0 || !(v === 칸.바닥 || v === 칸.가구 || v === 칸.문)) continue;
        if (s.뽑() < (쫓[k] ? 난이도.쫓기[단계] * s.느림 : p) * dt * (v === 칸.가구 ? 2 : 1)) { 불[j] = 0.15; 쫓[j] = 쫓[k]; }
      }
    }
    for (let k = 0; k < n; k++) {
      if (!뚫림(s, k)) { 새연기[k] = 0; continue; }
      let 흐름 = 0; for (const d of [1, -1, W, -W]) if (뚫림(s, k + d)) 흐름 += 연기[k + d] - 연기[k];
      새연기[k] = Math.max(0, Math.min(1.5, 연기[k] + 흐름 * 2.2 * dt + 불[k] * 1.5 * dt - 연기[k] * 0.035 * dt));
    }
    for (const m of 문들.values()) if (!m.열림) { const f = (연기[m.a] - 연기[m.b]) * 0.12 * dt; 새연기[m.a] -= f; 새연기[m.b] += f; }   // 문틈으로 조금
    s.연기 = 새연기; s.새연기 = 연기;
  }

  // 보이는 방: 내가 있는 방 + 열린 문 너머 한 방
  function 보기(s) {
    const { 층 } = s, k = (s.y | 0) * 층.W + (s.x | 0), 여기 = new Set();
    if (층.방[k] >= 0) 여기.add(층.방[k]); else if (문(s, k)) { 여기.add(층.방[문(s, k).a]); 여기.add(층.방[문(s, k).b]); }
    for (const id of [...여기]) { s.본.add(id); for (const m of 층.문들.values()) if (m.열림) { if (층.방[m.a] === id) s.본.add(층.방[m.b]); if (층.방[m.b] === id) s.본.add(층.방[m.a]); } }
  }
  // 문 너머가 위험한지(손잡이가 뜨거움): 내 반대쪽 문 앞 두 칸 안에 불. 이런 문은 열리지 않는다(행정안전부: 뜨거우면 열지 말고 다른 길). 나 = 문을 만지는 칸
  function 뜨거움(s, m, 나 = (s.y | 0) * s.층.W + (s.x | 0)) {
    const { 층 } = s, 너머 = 층.방[나] === 층.방[m.a] ? m.b : m.a, X = 너머 % 층.W, Y = 너머 / 층.W | 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = (Y + j) * 층.W + X + i; if (Math.abs(i) + Math.abs(j) <= 2 && 층.방[k] === 층.방[너머] && s.불[k] > 0.3) return true; }
    return false;
  }
  // 지금 닫을 수 있는 문(가까운 열린 문. 문간에 서 있거나 이미 탄 문은 안 됨)
  function 닫을문(s) {
    let 답 = null, 가장 = 1.55;
    for (const m of s.층.문들.values()) {
      if (!m.열림 || m.탐 || s.불[m.k] > 0.05) continue;
      const dx = m.k % s.층.W + 0.5 - s.x, dy = (m.k / s.층.W | 0) + 0.5 - s.y, d = Math.hypot(dx, dy);
      if (Math.abs(dx) < 0.78 && Math.abs(dy) < 0.78) continue;
      if (d < 가장) { 가장 = d; 답 = m; }
    }
    return 답;
  }
  function 문닫기(s) {
    const m = 닫을문(s); if (!m || s.끝) return null;
    const { 층 } = s, 나 = 층.방[(s.y | 0) * 층.W + (s.x | 0)], 너머 = 층.방[m.a] === 나 ? m.b : m.a, X = 너머 % 층.W, Y = 너머 / 층.W | 0;
    let 위험 = 9; for (const k of 층.방들[층.방[너머]].칸들) if (s.불[k] > 0.2) 위험 = Math.min(위험, Math.hypot(k % 층.W - X, (k / 층.W | 0) - Y));
    m.열림 = false; s.닫는 = 0.22;
    let 점 = 0; if (!m.닫은적) { m.닫은적 = true; s.문닫음++; 점 = 위험 <= 2.3 ? 150 : 40; s.점수 += 점; }
    s.사건.push({ 종류: '닫음', k: m.k, 점, 아슬: 위험 <= 2.3 && 점 > 0 });
    return m;
  }

  const 끝내기 = (s, 왜) => { if (!s.끝) { s.끝 = 왜; s.사건.push({ 종류: '끝', 왜 }); } };

  /* ── 한 걸음 ── 입력 {x, y}: -1~1. dt 는 0.05초를 넘지 않게 부른다 */
  function 갱신(s, dt, 입력) {
    if (s.끝) return;
    const { 층 } = s, { W, 판 } = 층, 세기 = Math.min(1, Math.hypot(입력.x, 입력.y));
    s.t += dt; s.닫는 = Math.max(0, s.닫는 - dt); s.덴 = Math.max(0, s.덴 - dt); s.뜨알림 = Math.max(0, s.뜨알림 - dt); s.수건 = Math.max(0, s.수건 - dt); s.벨울림 = Math.max(0, s.벨울림 - dt);
    // 불·연기
    s.셈 += dt; while (s.셈 >= 0.1) { s.셈 -= 0.1; const 앞 = s.t - s.셈; if (!s.뒤불붙음 && 앞 >= 난이도.뒤불[층.단계] / s.느림) { s.뒤불붙음 = true; s.불[층.뒤불] = Math.max(0.6, s.불[층.뒤불]); s.쫓[층.뒤불] = 1; s.사건.push({ 종류: '뒤불', k: 층.뒤불 }); } 번지기(s, 0.1); }

    // 걷기
    const 빠르기 = s.닫는 > 0 ? 0 : (s.낮춤 ? 난이도.낮추기 : 난이도.달리기) * 세기, r = 0.27;
    s.걷는중 = 세기 > 0.12 && 빠르기 > 0;
    let dx = 0, dy = 0;
    if (s.걷는중) { const m = Math.hypot(입력.x, 입력.y); dx = 입력.x / m * 빠르기 * dt; dy = 입력.y / m * 빠르기 * dt; s.보는쪽 = Math.abs(입력.x) > Math.abs(입력.y) ? [Math.sign(입력.x), 0] : [0, Math.sign(입력.y)]; }
    const 막힘 = (x, y) => { for (const [i, j] of [[-r, -r], [r, -r], [-r, r], [r, r]]) if (!갈수(s, (y + j | 0) * W + (x + i | 0))) return true; return false; };
    const 비켜 = (주, 부호) => {   // 벽 모서리에 살짝 걸리면 문·통로 쪽으로 미끄러진다(손가락 조작이 답답하지 않게)
      const cx = s.x | 0, cy = s.y | 0, 앞 = 주 === 'x' ? cy * W + cx + 부호 : (cy + 부호) * W + cx; if (!갈수(s, 앞)) return;
      const 축 = 주 === 'x' ? 'y' : 'x', 차 = Math.floor(s[축]) + 0.5 - s[축], 간 = Math.sign(차) * Math.min(Math.abs(차), 빠르기 * dt), 새 = 축 === 'x' ? [s.x + 간, s.y] : [s.x, s.y + 간];
      if (!막힘(...새)) s[축] += 간;
    };
    if (dx) { if (!막힘(s.x + dx, s.y)) s.x += dx; else if (Math.abs(dx) >= Math.abs(dy)) 비켜('x', Math.sign(dx)); }
    if (dy) { if (!막힘(s.x, s.y + dy)) s.y += dy; else if (Math.abs(dy) >= Math.abs(dx)) 비켜('y', Math.sign(dy)); }

    // 밀기: 닫힌 문·계단 문·비상벨·승강기 앞에서 그쪽으로 계속 밀면 열린다(누른다)
    const 나x = s.x | 0, 나y = s.y | 0, 앞칸 = (나y + s.보는쪽[1]) * W + 나x + s.보는쪽[0], 앞 = 판[앞칸];
    // 문에 닿았는지. 느린 폰은 한 걸음이 커서 문에 덜 붙은 채 멈추므로, 한 걸음 안이면 닿은 것으로 본다
    const 붙음 = Math.abs(s.보는쪽[0] ? s.x - (나x + 0.5) : s.y - (나y + 0.5)) > Math.min(0.13, 0.229 - 빠르기 * dt) && (s.보는쪽[0] ? Math.sign(s.x - 나x - 0.5) === s.보는쪽[0] : Math.sign(s.y - 나y - 0.5) === s.보는쪽[1]);
    const 밀것 = 앞 === 칸.문 && !문(s, 앞칸).열림 ? 난이도.문열기 : 앞 === 칸.계단 ? 0.5 : 앞 === 칸.비상벨 && !s.벨눌림 ? 0.5 : 앞 === 칸.승강기 ? 1.1 : 0;
    if (s.걷는중 && 밀것 && 붙음 && 앞 === 칸.문 && 뜨거움(s, 문(s, 앞칸))) {   // 뜨거운 문: 열리지 않고 알려 주기만 한다
      s.미는 = null; s.미는때 = 0; if (s.뜨알림 <= 0) { s.뜨알림 = 1.3; s.사건.push({ 종류: '뜨거움', k: 앞칸 }); }
    } else if (s.걷는중 && 밀것 && 붙음) {
      if (s.미는 !== 앞칸) { s.미는 = 앞칸; s.미는때 = 0; }
      s.미는때 += dt / 밀것;
      if (s.미는때 >= 1) {
        s.미는 = null; s.미는때 = 0;
        if (앞 === 칸.문) { 문(s, 앞칸).열림 = true; s.사건.push({ 종류: '열림', k: 앞칸 }); }
        else if (앞 === 칸.계단) { const 빠름 = Math.max(0, Math.round((45 - s.t) * 10)); s.점수 += 500 + 빠름 + Math.round(s.숨 * 200); s.숨 = Math.min(1, s.숨 + 난이도.층쉼); s.끝 = '계단'; s.사건.push({ 종류: '계단', k: 앞칸, 빠름 }); return; }
        else if (앞 === 칸.비상벨) { s.벨눌림 = true; s.벨울림 = 7; s.벨수++; s.점수 += 200; s.사건.push({ 종류: '벨', k: 앞칸 }); }
        else return 끝내기(s, '승강기');
      }
    } else { s.미는 = null; s.미는때 = 0; }

    const k = (s.y | 0) * W + (s.x | 0);
    if (s.수건있음 && k === 층.수건) { s.수건있음 = false; s.수건 = 난이도.수건시간; s.점수 += 50; s.사건.push({ 종류: '수건', k }); }

    // 숨
    const 짙음 = Math.min(1, s.연기[k]);
    if (s.불[k] > 0.35 && s.덴 <= 0) { s.숨 -= 난이도.불데임; s.덴 = 1.1; s.탓 = '불'; s.사건.push({ 종류: '뎀', k }); }
    if (짙음 > 0.1) { s.숨 -= dt * 난이도.연기숨 * s.느림 * 짙음 * (s.낮춤 ? 난이도.낮춤덕 : 1) * (s.수건 > 0 ? 난이도.수건덕 : 1); if (s.덴 <= 0) s.탓 = '연기'; if (!s.낮춤) s.서서마심 = (s.서서마심 || 0) + dt * 짙음; }
    else s.숨 = Math.min(1, s.숨 + dt * 난이도.쉬기);
    if (s.숨 <= 0) { s.숨 = 0; return 끝내기(s, s.탓 || '연기'); }
    보기(s);
  }

  // 가까운 계단까지의 길(칸 목록). 불난 칸과 뜨거운 문은 피한다. 비상벨을 누르면 바닥에 켜지는 길 안내와 자동 플레이가 쓴다
  const 막힌값 = 1000, 잠긴 = (s, j, k) => 문(s, j) && !문(s, j).열림 && 뜨거움(s, 문(s, j), k);   // 길의 값이 이보다 크면 뜨거운 문을 지나야만 하는 길(지금은 못 감)
  function 길찾기(s, 값 = (j, k) => (잠긴(s, j, k) ? 막힌값 : s.불[j] > 0 ? 40 : 1)) {
    const { 층 } = s, { W, 판 } = 층, 처음 = (s.y | 0) * W + (s.x | 0), 끝들 = new Set(층.계단들.map(c => c.k));
    const 거 = new Map([[처음, 0]]), 온 = new Map(), 줄 = [[0, 처음]], 끝난 = new Set();   // shortcut: 줄을 매번 훑는 다익스트라. 층이 30×30을 넘으면 힙으로
    while (줄.length) {
      let b = 0; for (let i = 1; i < 줄.length; i++) if (줄[i][0] < 줄[b][0]) b = i;
      const [d, k] = 줄.splice(b, 1)[0]; if (끝난.has(k)) continue; 끝난.add(k);
      if (끝들.has(k)) { const 길 = [k]; for (let c = k; 온.has(c);) 길.unshift(c = 온.get(c)); return { 길, 값: d }; }
      for (const e of [1, -1, W, -W]) {
        const j = k + e, v = 판[j]; if (v !== 칸.바닥 && v !== 칸.문 && !끝들.has(j)) continue;
        const nd = d + 값(j, k) + (v === 칸.문 && !문(s, j).열림 ? 2 : 0); if (nd < (거.has(j) ? 거.get(j) : 1e9)) { 거.set(j, nd); 온.set(j, k); 줄.push([nd, j]); }
      }
    }
    return null;
  }

  const 탈출 = { 칸, 층수, 난이도, 난수, 만들기, 시작, 갱신, 문닫기, 닫을문, 뜨거움, 길찾기, 막힌값, 잠긴, 막혔나, 갈수, 뚫림, 문 };
  if (typeof module !== 'undefined' && module.exports) module.exports = 탈출; else 뿌리.탈출 = 탈출;
})(this);
