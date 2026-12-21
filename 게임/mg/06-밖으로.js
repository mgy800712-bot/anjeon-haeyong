/* 6 밖으로 「피해용!」 — 학교 건물에서 막 나온 나. 가방으로 머리 가리기(가방 단추) → 건물·간판·유리창 아래를 피해 운동장 가운데로 끌기
   쿼터뷰 운동장(뒤 벽 = 학교 건물). 건물 바로 옆을 따라 걸으면 아차, 차 위에 놓으면 아차
   아차: 머리를 안 가림 / 건물 바로 옆으로 걷기 / 차에 타기 */
(function () {
  'use strict';
  const G = window.게임;
  const 크기 = 8, 시작 = [2.5, 2.3], 목표 = [5.9, 6.0], 목표반 = 1.1;   // 목표 = 그림의 흰 동그라미
  const 구역 = {
    건물옆: { x0: 2.4, x1: 크기, y0: 0, y1: 1.8 },
    차: { x0: 6.0, x1: 7.6, y0: 2.2, y1: 3.6 }
  };
  const 안 = (r, x, y) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
  const 재기 = { 크기: [크기, 크기], 뒤: [282, 244], 오른: [562, 417], 왼: [12, 427] };   // 받은 그림(img/학교운동장)의 땅 꼭짓점
  const 뷰 = () => G.그림뷰('학교운동장', 재기, 0.48) || G.쿼터뷰(35, 크기, 0.5, 3.5);
  const 가방단추 = () => [G.W * 0.17, G.H * 0.88];
  const 맞춤 = v => Math.min(크기 - 0.3, Math.max(0.3, v));

  function 놓기(s, 판) {
    if (안(구역.차, s.나.x, s.나.y)) 판.아차('차');
    else if (G.거리([s.나.x, s.나.y], 목표) < 목표반) 판.성공();
  }

  const def = {
    번호: 6, 이름: '밖으로', 분야: '지진', 시간: 6,
    문구: {
      명령어: '피해용!',
      상황: '학교 건물 밖으로 나왔어요',
      이렇게: [{ 공통: '지진', 줄: 3, 기본: '가방이나 손으로 머리를 보호하고, 건물에서 떨어진 넓은 곳(만나는 곳)으로 가요. 차는 타지 않아요.' }],
      출처: { 공통: '지진', 기본: '행정안전부 지진 국민행동요령' },
      아차: {
        머리: '머리를 가리지 않고 나갔어요.',
        건물: '건물 바로 옆으로 걸었어요.',
        차: '차에 탔어요.',
        시간: '넓은 곳으로 피하지 못했어요.'
      }
    },
    구역,
    자리: s => { const v = 뷰(); return { 나: v.점(s.나.x, s.나.y, 0.9), 발: v.점(s.나.x, s.나.y), 가방: 가방단추(), 목표: v.점(...목표), 차: v.점(6.8, 2.9), 옆: v.점(5.5, 1.2), 점: v.점 }; },

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { const a = this.자리(s); return s.가방 ? { 점: a.나, 끌어: a.목표 } : { 점: a.가방 }; },
    준비(s) { s.t = 0; s.나 = { x: 시작[0], y: 시작[1] }; s.가방 = false; s.끔 = false; s.오프 = [0, 0]; s.옆 = 0; s.키 = {}; s.뒤집기 = false; s.조각 = []; },
    누름(s, p) {
      if (!s.가방 && G.거리([p.x, p.y], 가방단추()) < Math.max(40, G.W * 0.12)) { s.가방 = true; G.소리('톡'); return; }
      const v = 뷰(), [sx, sy] = v.점(s.나.x, s.나.y, 0.9);
      if (G.거리([p.x, p.y], [sx, sy]) < Math.max(44, v.k * 1.4)) { s.끔 = true; const [fx, fy] = v.점(s.나.x, s.나.y); s.오프 = [fx - p.x, fy - p.y]; }
    },
    끌기(s, p, 판) {
      if (!s.끔) return;
      const [x, y] = 뷰().바닥(p.x + s.오프[0], p.y + s.오프[1]);
      if (x - y < s.나.x - s.나.y - 0.05) s.뒤집기 = true; else if (x - y > s.나.x - s.나.y + 0.05) s.뒤집기 = false;
      s.나.x = 맞춤(x); s.나.y = 맞춤(y);
      if (!s.가방 && G.거리([s.나.x, s.나.y], 시작) > 0.4) 판.아차('머리');
    },
    뗌(s, p, 판) { if (s.끔) { s.끔 = false; 놓기(s, 판); } },
    키(s, k, 눌림, 판) {   // 스페이스: 가방 · 화살표: 걷기(떼면 그 자리)
      if (k === ' ' || k === 'Enter') { if (눌림) s.가방 = true; return; }
      s.키[k] = 눌림;
      if (!눌림 && !Object.values(s.키).some(Boolean)) 놓기(s, 판);
    },

    갱신(s, dt, 판) {
      s.t += dt;
      G.카메라.흔들 = 1.2 + Math.sin(s.t * 2) * 0.6;   // 약한 여진
      const K = s.키;
      if (K.ArrowLeft || K.ArrowRight || K.ArrowUp || K.ArrowDown) {
        const sx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), sy = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0), sp = 3 * dt * 0.7;
        s.나.x = 맞춤(s.나.x + (sx + sy) * sp); s.나.y = 맞춤(s.나.y + (sy - sx) * sp);
        if (!s.가방 && G.거리([s.나.x, s.나.y], 시작) > 0.4) return 판.아차('머리');
      }
      if ((s.끔 || K.ArrowLeft || K.ArrowRight || K.ArrowUp || K.ArrowDown) && 안(구역.건물옆, s.나.x, s.나.y)) { if ((s.옆 += dt) > 0.25) return 판.아차('건물'); }
      else s.옆 = 0;
      if (Math.random() < dt * 3) s.조각.push({ x: 2.6 + Math.random() * 5, z: 2.6, vz: 0 });   // 유리창에서 떨어지는 작은 조각(하늘색)
      for (const c of s.조각) { c.vz -= 6 * dt; c.z += c.vz * dt; }
      s.조각 = s.조각.filter(c => c.z > 0);
    },

    그리기(s, g) {
      const v = 뷰(), P = v.점, t = s.t, W = G.W, H = G.H;
      if (v.그림) G.배경(g, v);   // 그림 안에 운동장·학교·차·흰 동그라미가 있다
      else {
      g.fillStyle = '#DCE6EC'; g.fillRect(0, 0, W, H);
      // 운동장 · 트랙 · 모이는 곳
      G.다각형(g, [P(0, 0), P(크기, 0), P(크기, 크기), P(0, 크기)], '#E2C29C');
      G.다각형(g, Array.from({ length: 32 }, (_, i) => P(4.6 + Math.cos(i / 32 * 6.283) * 2.6, 5.4 + Math.sin(i / 32 * 6.283) * 1.9)), null, 'rgba(255,255,255,.7)', 3);
      G.다각형(g, Array.from({ length: 28 }, (_, i) => P(목표[0] + Math.cos(i / 28 * 6.283) * 목표반, 목표[1] + Math.sin(i / 28 * 6.283) * 목표반)), 'rgba(46,125,91,.18)', '#2E7D5B', 3);
      // 왼쪽: 낮은 담 + 나무 울타리 · 뒤: 학교 건물(창문 · 간판 자리 · 현관)
      G.다각형(g, [P(0, 0, 0), P(0, 크기, 0), P(0, 크기, 0.9), P(0, 0, 0.9)], '#C9B79F');
      G.다각형(g, [P(0, 0, 0), P(크기, 0, 0), P(크기, 0, 3.5), P(0, 0, 3.5)], '#EAD9C2');
      for (let 층 = 0; 층 < 2; 층++) for (let x = 2.6; x < 7.8; x += 1.0) G.다각형(g, [P(x, 0, 0.7 + 층 * 1.4), P(x + 0.7, 0, 0.7 + 층 * 1.4), P(x + 0.7, 0, 1.6 + 층 * 1.4), P(x, 0, 1.6 + 층 * 1.4)], '#B0C3D2', '#fff', 2);
      G.다각형(g, [P(3.4, 0, 2.95), P(6.0, 0, 2.95), P(6.0, 0, 3.4), P(3.4, 0, 3.4)], '#A9482F');   // 간판(글자 없음)
      G.다각형(g, [P(0.9, 0, 0), P(2.1, 0, 0), P(2.1, 0, 2.0), P(0.9, 0, 2.0)], '#8A6040');
      }
      if (v.그림) G.다각형(g, Array.from({ length: 28 }, (_, i) => P(목표[0] + Math.cos(i / 28 * 6.283) * 목표반, 목표[1] + Math.sin(i / 28 * 6.283) * 목표반)), 'rgba(46,125,91,.16)', 'rgba(46,125,91,.7)', 2);   // 모이는 곳 표시
      // 깊이 정렬: 차 · 나 · 떨어지는 조각
      const 목록 = [];
      const c = 구역.차;
      if (!v.그림) 목록.push([c.x1 + c.y1, () => {   // 차(문이 열린 채 서 있음 — 타면 안 돼요)
        G.상자(g, v, c.x0, c.y0, 0.2, c.x1, c.y1, 0.75, ['#9FB4C8', '#7F9AB5', '#6B86A2']);
        G.상자(g, v, c.x0 + 0.4, c.y0 + 0.15, 0.75, c.x1 - 0.4, c.y1 - 0.15, 1.2, ['#C9D6E2', '#B0C3D2', '#97ABBE']);
        g.fillStyle = '#3F3934'; for (const x of [c.x0 + 0.4, c.x1 - 0.4]) { const [a, b] = P(x, c.y1, 0.2); g.beginPath(); g.arc(a, b, v.k * 0.22, 0, 7); g.fill(); }
      }]);
      목록.push([s.나.x + s.나.y + 0.02, () => { const [x, y] = P(s.나.x, s.나.y); G.사람(g, x, y, 2.1 * v.c * v.k, { t, 튐: s.끔, 뒤집기: s.뒤집기, 가방: s.가방 }); }]);
      for (const c of s.조각) 목록.push([c.x + 0.3, () => { const [a, b] = P(c.x, v.그림 ? 1.6 : 0.3, c.z); g.fillStyle = 'rgba(176,195,210,.9)'; g.beginPath(); g.moveTo(a, b - 4); g.lineTo(a + 3, b); g.lineTo(a, b + 4); g.lineTo(a - 3, b); g.fill(); }]);
      G.깊이그리기(목록);
      // 가방 단추
      if (!s.가방) {
        const [bx, by] = 가방단추(), r = Math.max(40, G.W * 0.12);
        g.fillStyle = 'rgba(255,255,255,.94)'; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
        g.strokeStyle = 'rgba(169,72,47,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(bx, by, r + 3 * Math.sin(t * 4), 0, 7); g.stroke();
        g.fillStyle = '#5F7FA3'; G.둥근네모(g, bx - r * 0.45, by - r * 0.35, r * 0.9, r * 0.65, 8); g.fill();
        g.strokeStyle = '#4A6789'; g.lineWidth = 4; g.beginPath(); g.arc(bx, by - r * 0.35, r * 0.22, Math.PI, 0); g.stroke();
        G.글씨(g, '가방', bx, by + r * 0.62, 18);
      }
      if (G.선보기) {
        g.setLineDash([6, 4]);
        const 네모 = (r, 색) => G.다각형(g, [P(r.x0, r.y0), P(r.x1, r.y0), P(r.x1, r.y1), P(r.x0, r.y1)], null, 색, 2);
        네모({ x0: 0.3, x1: 크기 - 0.3, y0: 0.3, y1: 크기 - 0.3 }, '#1D5FB8'); 네모(구역.건물옆, '#A9482F'); 네모(구역.차, '#A9482F');
        g.setLineDash([]);
      }
      G.글씨(g, !s.가방 ? '가방으로 머리를 가려용' : '건물에서 떨어진 운동장 가운데로!', W / 2, H * 0.78, 20);
    }
  };
  G.미니게임(def);
})();
