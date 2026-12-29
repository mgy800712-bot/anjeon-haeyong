/* 길 터줘용!(소방차 길 열기) — 규칙과 판 만들기. 화면(DOM)은 건드리지 않아 점검 도구(tools/길터줘점검.js)가 node에서 그대로 읽는다
   차를 누르면 머리 쪽으로 곧장 나가 판을 떠난다. 앞이 막혔으면 못 나가고 기회가 하나 줄어든다.
   소방차가 지나갈 칸(길 · 전용구역 · 모퉁이 · 소화전 둘레)에 차가 하나도 없으면 이긴다.
   판은 거꾸로 만든다: 빈 판에 '지금 바로 나갈 수 있는 차'만 하나씩 넣는다 → 넣은 차례를 뒤집으면 언제나 풀린다. 막다른 판은 생기지 않는다 */
(function (뿌리) {
  'use strict';
  const 방 = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // 위 · 오른쪽 · 아래 · 왼쪽
  const 기회 = 3;
  const 난수 = 씨 => () => { 씨 = 씨 + 0x6D2B79F5 | 0; let t = Math.imul(씨 ^ 씨 >>> 15, 1 | 씨); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ── 난이도 ── 고칠 땐 여기만. 처음 = 그 규칙이 처음 나오는 단계 */
  const 처음 = { 전용: 2, 모퉁이: 4, 소화전: 6, 긴차: 8 };
  function 단계값(n) {
    const 쉼 = n > 5 && n % 5 === 1 ? 2 : 0;   // 다섯 단계마다 한 번 숨 돌리기
    const 필요 = n < 4 ? n + 1 : Math.min(20, Math.round(4 + (n - 3) * 0.95) - 쉼);   // 꼭 빼야 하는 차
    return {
      W: n < 2 ? 5 : n < 5 ? 6 : n < 9 ? 7 : 8, H: n < 2 ? 7 : n < 5 ? 8 : n < 9 ? 9 : 11,
      필요, 딴: n < 2 ? 1 : Math.min(8, 1 + Math.round(n * 0.45)),              // 안 빼도 되는 차
      전용: n >= 처음.전용, 모퉁이: n >= 처음.모퉁이, 소화전: n >= 처음.소화전 && n % 3 !== 2, 긴차: n < 처음.긴차 ? 0 : 0.22, 화단: n < 4 ? 0 : 1 + n % 3,
      시간: Math.round(8 + 필요 * Math.max(2.55, 4.2 - n * 0.11))               // 불이 다 번질 때까지(초)
    };
  }

  const 몸 = (차, W) => { const [dx, dy] = 방[차.쪽], r = []; for (let i = 0; i < 차.길이; i++) r.push((차.y - dy * i) * W + 차.x - dx * i); return r; };   // x, y = 머리 칸
  const 앞길 = (차, W, H) => { const [dx, dy] = 방[차.쪽], r = []; for (let x = 차.x + dx, y = 차.y + dy; x >= 0 && y >= 0 && x < W && y < H; x += dx, y += dy) r.push(y * W + x); return r; };

  // 꼭 빼야 하는 차: 비울 칸에 걸친 차 + 그 차의 앞을 막은 차 + … (어느 차례로 빼도 이보다 적게는 안 된다). 깊이 = 몇 겹으로 막혔는지
  function 필요한차(판) {
    const { W, H, 비울, 차들 } = 판, 칸 = new Map(); for (const c of 차들) if (!c.나감) for (const k of 몸(c, W)) 칸.set(k, c);
    const 답 = new Map(), 줄 = 차들.filter(c => !c.나감 && 몸(c, W).some(k => 비울.has(k))).map(c => [c, 1]);
    while (줄.length) { const [c, d] = 줄.pop(); if ((답.get(c) || 0) >= d) continue; 답.set(c, d); for (const k of 앞길(c, W, H)) { const o = 칸.get(k); if (o && o !== c) 줄.push([o, d + 1]); } }
    return 답;
  }

  function 뽑기(n, 씨) {
    const v = 단계값(n), { W, H } = v, 뽑 = 난수(씨), 수 = m => Math.floor(뽑() * m), 고르기 = a => a[수(a.length)], k = (x, y) => y * W + x;
    // 소방차 길: 아래에서 들어와 위의 불난 집 앞까지. 모퉁이가 나온 뒤로는 한 번 옆으로 꺾는다
    const 꺾 = v.모퉁이, a = 꺾 ? 고르기([0, 1, W - 2, W - 1]) : 1 + 수(W - 2), 쪽 = a < W / 2 ? 1 : -1, b = 꺾 ? a + 쪽 * (2 + 수(W - 4)) : a, r = 꺾 ? 4 + 수(H - 6) : 0, 길 = [];
    for (let y = H - 1; y >= r; y--) 길.push(k(a, y)); for (let x = a; x !== b; ) 길.push(k(x += 쪽, r)); if (꺾) for (let y = r - 1; y >= 0; y--) 길.push(k(b, y));
    const 비울 = new Map(길.map(c => [c, '길'])), 막힘 = new Map(), 전용칸 = v.전용 ? 길.slice(-3) : [], 모퉁이칸 = 꺾 ? [k(a + 쪽, r + 1), k(b - 쪽, r - 1)].filter(c => !비울.has(c)) : [];
    for (const c of 전용칸) 비울.set(c, '전용'); for (const c of 모퉁이칸) 비울.set(c, '모퉁이');
    let 소화전 = null; if (v.소화전) {
      const 곳 = []; for (const x of [0, W - 1]) for (let y = 1; y < H - 1; y++) if (!비울.has(k(x, y)) && !길.some(c => Math.hypot(c % W - x, (c / W | 0) - y) < 2)) 곳.push([x, y]);
      if (!곳.length) return null; const [x, y] = 고르기(곳); 소화전 = { x, y, 칸들: [] }; 막힘.set(k(x, y), '소화전');
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if ((i || j) && Math.hypot(i, j) < 1.5 + (i ? 0 : 0.6) && X >= 0 && Y >= 0 && X < W && Y < H && !비울.has(k(X, Y))) { 비울.set(k(X, Y), '소화전'); 소화전.칸들.push(k(X, Y)); } }
    }
    for (let i = 0; i < v.화단; i++) { const c = 수(W * H); if (!비울.has(c) && !막힘.has(c) && !(소화전 && Math.abs(c % W - 소화전.x) < 2 && Math.abs((c / W | 0) - 소화전.y) < 3)) 막힘.set(c, '화단'); }

    const 판 = { 단계: n, 씨, W, H, 길, 비울, 막힘, 전용칸, 모퉁이칸, 소화전, 차들: [], 시간: v.시간 }, 찬 = new Set(막힘.keys());
    const 들어갈 = c => { const m = 몸(c, W); if (m.some((q, i) => { const [dx, dy] = 방[c.쪽], x = c.x - dx * i, y = c.y - dy * i; return x < 0 || y < 0 || x >= W || y >= H || 찬.has(q); })) return false; return !앞길(c, W, H).some(q => 찬.has(q)); };
    const 모두 = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let 쪽 = 0; 쪽 < 4; 쪽++) for (const 길이 of [2, 3]) 모두.push({ x, y, 쪽, 길이 });
    const 넣기 = (맞, 몇 = 1) => {   // 조건에 맞는 자리 가운데 하나. 몇 개를 뽑아 점수가 가장 높은 것
      const 길이 = 뽑() < v.긴차 ? 3 : 2, 곳 = 모두.filter(c => c.길이 === 길이 && 들어갈(c)); let 답 = null, 가장 = 0;
      for (let i = 0; i < 몇 * 12 && 곳.length; i++) { const c = 고르기(곳), 점 = 맞(c, 몸(c, W)); if (점 > 가장) { 가장 = 점; 답 = c; } }
      if (!답) return false; const 차 = { ...답, id: 판.차들.length, 색: 수(5), 나감: false }; 판.차들.push(차); for (const q of 몸(차, W)) 찬.add(q); return true;
    };
    const 걸침 = (m, 종류) => m.some(q => 비울.get(q) === 종류), 종류들 = ['길', ...(v.전용 ? ['전용'] : []), ...(모퉁이칸.length ? ['모퉁이'] : []), ...(소화전 ? ['소화전'] : [])];
    // 먼저 비울 칸 종류마다 한 대씩, 그다음은 '이미 있는 꼭 빼야 할 차'의 앞을 막는 차(깊이 막힐수록 좋다)와 길 위의 차, 사이사이 상관없는 차
    const 할 = [...종류들.slice(0, v.필요)]; let 딴 = 0, 헛 = 0;
    while (헛 < 60) {
      const 필 = 필요한차(판); if (필.size >= v.필요 && 딴 >= v.딴) break;
      const 앞들 = new Map(); for (const [c, d] of 필) for (const q of 앞길(c, W, H)) 앞들.set(q, Math.max(앞들.get(q) || 0, d));
      const 딴차례 = 딴 < v.딴 && (필.size >= v.필요 || 뽑() < v.딴 / (v.딴 + v.필요));
      const 됨 = 할.length ? 넣기((c, m) => (걸침(m, 할[0]) ? 1 + 뽑() : 0), 3) && 할.shift()
        : 딴차례 ? 넣기((c, m) => (m.some(q => 비울.has(q) || 앞들.has(q)) ? 0 : 1 + 뽑())) && ++딴
        : 필.size < v.필요 ? 넣기((c, m) => { const d = Math.max(0, ...m.map(q => 앞들.get(q) || 0)); return d ? d + 뽑() * 2 : m.some(q => 비울.has(q)) ? 0.5 + 뽑() : 0; }, 2) : false;
      if (!됨) { 헛++; if (할.length && 헛 > 20) return null; }
    }
    const 필 = 필요한차(판); 판.필요 = 필.size; 판.깊이 = Math.max(0, ...필.values()); 판.바로 = 판.차들.filter(c => !막은것(판, c).막음).length;
    return 판;
  }
  // 단계마다 늘 같은 판. 여러 번 뽑아 '꼭 빼야 하는 차' 수가 맞고 가장 깊이 막힌 것을 고른다
  const 만든것 = new Map();
  function 만들기(n) {
    if (만든것.has(n)) return 만든것.get(n);
    const v = 단계값(n); let 답 = null, 가장 = -1e9;
    for (let i = 0; i < (n < 4 ? 30 : 14); i++) { const p = 뽑기(n, n * 7919 + i * 104729); if (!p) continue; const 점 = -Math.abs(p.필요 - v.필요) * 10 + Math.min(p.깊이, 2 + n * 0.6) * 2 - p.바로 * 1.2; if (점 > 가장) { 가장 = 점; 답 = p; } }
    만든것.set(n, 답); return 답;
  }

  // 이 차의 앞에서 처음 만나는 것. 거리 = 그 앞까지 빈 칸 수. 막음 = 차 | '화단' | '소화전' | null(나갈 수 있음)
  function 막은것(판, 차) {
    const 길 = 앞길(차, 판.W, 판.H); for (let i = 0; i < 길.length; i++) { const o = 판.막힘.get(길[i]) || 판.차들.find(c => c !== 차 && !c.나감 && 몸(c, 판.W).includes(길[i])); if (o) return { 거리: i, 막음: o }; }
    return { 거리: 길.length, 막음: null };
  }

  function 시작(n, 배수 = 1) {
    const 판 = 만들기(n); 판.차들.forEach(c => { c.나감 = false; });
    return { 판, 단계: n, t: 0, 시간: 판.시간 * 배수, 기회, 뺀: 0, 헛: 0, 콤보: 0, 콤보때: -9, 끝: null };
  }
  const 남은비울 = 판 => 판.차들.filter(c => !c.나감 && 몸(c, 판.W).some(k => 판.비울.has(k)));
  // 차 누르기 → 일어난 일 하나를 돌려준다
  function 누르기(s, 차) {
    if (s.끝 || 차.나감) return null;
    const 앞 = 막은것(s.판, 차);
    if (앞.막음) { s.기회--; s.콤보 = 0; if (s.기회 <= 0) s.끝 = '기회'; return { 종류: '막힘', 차, 거리: 앞.거리, 막음: 앞.막음 }; }
    const 꼭 = 필요한차(s.판).has(차), 곳 = 몸(차, s.판.W).map(k => s.판.비울.get(k)).filter(Boolean), 자리 = ['소화전', '전용', '모퉁이', '길'].find(x => 곳.includes(x)) || null;
    차.나감 = true; s.뺀++; if (!꼭) s.헛++; s.콤보 = s.t - s.콤보때 < 2 ? s.콤보 + 1 : 1; s.콤보때 = s.t;
    if (!남은비울(s.판).length) s.끝 = '이김';
    return { 종류: '나감', 차, 꼭, 자리 };
  }
  function 갱신(s, dt) { if (s.끝) return; s.t += dt; if (s.t >= s.시간) { s.t = s.시간; s.끝 = '시간'; } }
  const 별 = s => (s.끝 === '이김' ? 1 + (s.기회 === 기회 ? 1 : 0) + (s.헛 === 0 ? 1 : 0) : 0);   // 길 열기 · 막힌 차를 안 누름 · 꼭 필요한 차만 뺌

  const 것 = { 방, 기회, 처음, 난수, 단계값, 만들기, 뽑기, 시작, 누르기, 갱신, 별, 몸, 앞길, 막은것, 필요한차, 남은비울 };
  if (typeof module !== 'undefined' && module.exports) module.exports = 것; else 뿌리.길터줘 = 것;
})(this);
