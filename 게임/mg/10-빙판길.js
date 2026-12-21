/* 10 빙판길 「종종걸어용!」 — 나를 톡(주머니에서 손 빼기) → 왼발·오른발 단추를 번갈아 짧게 톡톡 → 반짝이는 빙판은 나를 옆으로 끌어 비켜 가기
   중간에 휴대폰 알림이 뜨면 누르지 않고 무시. 쿼터뷰 겨울 보도(나는 앞을 보고 다가온다)
   아차: 손 넣고 걷기 / 길게 눌러 큰 보폭 / 휴대폰 보기 / 빙판 밟기 */
(function () {
  'use strict';
  const G = window.게임;
  const 시작x = 1.0, 끝x = 7.4, 보폭 = 0.8, 길이 = 0.35;
  const 빙판 = { x0: 3.5, x1: 4.9, y0: 0, y1: 1.15 };
  // 받은 그림(img/겨울보도): 담 앞 보도 왼쪽 끝(0,0) · 담 따라 오른쪽 끝(8.4,0) · 보도 앞 가장자리(0,2)
  const 재기 = { 크기: [8.4, 2], 뒤: [250, 270], 오른: [555, 420], 왼: [180, 310] };
  const 뷰 = () => G.그림뷰('겨울보도', 재기, 0.42) || G.시점(38, 6, 4.4, 1.0, 0.45);
  const 발단추 = () => ({ 왼발: [G.W * 0.2, G.H * 0.88], 오른발: [G.W * 0.8, G.H * 0.88] });
  const 발반 = () => Math.max(42, G.W * 0.13);
  const 알림자리 = () => ({ x: G.W * 0.08, y: G.H * 0.1, w: G.W * 0.84, h: G.H * 0.085 });
  const 안 = (r, x, y) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;

  const def = {
    번호: 10, 이름: '빙판길', 분야: '겨울', 시간: 6,
    문구: {
      명령어: '종종걸어용!',
      상황: '길이 꽁꽁 얼었어요',
      이렇게: ['주머니에서 손을 빼고, 보폭을 줄여 종종걸음으로 걸어요.', '걸을 때는 스마트폰을 보지 않고, 미끄럼 방지 신발을 신어요.'],
      출처: '행정안전부 · 교육부',
      아차: {
        주머니: '주머니에 손을 넣은 채 걸었어요.',
        보폭: '성큼성큼 큰 걸음으로 걸었어요.',
        휴대폰: '걸으면서 휴대폰을 봤어요.',
        빙판: '반짝이는 빙판을 밟았어요.',
        시간: '길을 다 건너지 못했어요.'
      }
    },
    빙판,
    자리: s => { const v = 뷰(), a = 알림자리(); return { 나: v.점(s.x, s.y, 1.0), 발: v.점(s.x, s.y), 왼발: 발단추().왼발, 오른발: 발단추().오른발, 알림: [a.x + a.w / 2, a.y + a.h / 2], 점: v.점 }; },

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { const a = this.자리(s); if (!s.손) return { 점: a.나 }; if (s.x < 빙판.x0 && s.y < 빙판.y1) return { 점: a.나, 끌어: a.점(s.x, 1.6, 1.0) }; return { 점: s.마지막 === '왼발' ? a.오른발 : a.왼발 }; },
    준비(s, 판) { s.t = 0; s.x = 시작x; s.y = 0.6; s.손 = false; s.마지막 = null; s.누른발 = null; s.누른t = 0; s.끔 = false; s.폰 = 0; s.폰때 = (판.시간 || 6) * 0.3; s.힌트 = 0; },
    누름(s, p, 판) {
      const a = 알림자리();
      if (s.폰 > 0 && p.x > a.x && p.x < a.x + a.w && p.y > a.y && p.y < a.y + a.h) return 판.아차('휴대폰');
      const 단 = 발단추(), 발 = ['왼발', '오른발'].find(k => G.거리([p.x, p.y], 단[k]) < 발반());
      if (발) return this.딛기(s, 발, 판);
      const v = 뷰(), [nx, ny] = v.점(s.x, s.y, 1.0);
      if (G.거리([p.x, p.y], [nx, ny]) < Math.max(44, v.k * 1.3)) { if (!s.손) { s.손 = true; G.소리('톡'); } else s.끔 = true; }
    },
    딛기(s, 발, 판) {
      s.누른발 = 발; s.누른t = 0;
      if (s.마지막 === 발) { s.힌트 = 0.8; return; }   // 같은 발 두 번: 걸음 없음(번갈아!)
      if (!s.손) return 판.아차('주머니');
      s.마지막 = 발; s.x = Math.min(끝x, s.x + 보폭); G.소리('톡');
      if (안(빙판, s.x, s.y)) return 판.아차('빙판');
      if (s.x >= 끝x) 판.성공();
    },
    끌기(s, p) {   // 옆으로만 움직인다: 끈 점에서 가장 가까운, 지금 줄(x)의 y
      if (!s.끔) return;
      const v = 뷰(), [ax, ay] = v.점(s.x, 0), [bx, by] = v.점(s.x, 1), dx = bx - ax, dy = by - ay;
      const y = ((p.x - ax) * dx + (p.y + v.c * v.k * 1.0 - ay) * dy) / (dx * dx + dy * dy);   // 손가락은 몸 가운데쯤을 잡는다
      s.y = Math.min(1.85, Math.max(0.25, y));
    },
    뗌(s) { s.누른발 = null; s.끔 = false; },
    키(s, k, 눌림, 판) {   // ← 왼발 · → 오른발 · ↑↓ 옆으로 비켜 가기 · 스페이스 손 빼기
      if (k === ' ' || k === 'Enter') { if (눌림) s.손 = true; return; }
      if (k === 'ArrowUp' || k === 'ArrowDown') { if (눌림) s.y = Math.min(1.85, Math.max(0.25, s.y + (k === 'ArrowDown' ? 0.5 : -0.5))); return; }
      const 발 = k === 'ArrowLeft' ? '왼발' : k === 'ArrowRight' ? '오른발' : null; if (!발) return;
      if (눌림) this.딛기(s, 발, 판); else s.누른발 = null;
    },
    갱신(s, dt, 판) {
      s.t += dt; s.힌트 = Math.max(0, s.힌트 - dt);
      if (s.누른발 && (s.누른t += dt) > 길이) return 판.아차('보폭');   // 길게 누르면 큰 보폭
      if (!s.폰 && s.t > s.폰때 && s.t < s.폰때 + 0.1) s.폰 = 1.8;
      if (s.폰 > 0) s.폰 = Math.max(0, s.폰 - dt) || -1;
    },

    그리기(s, g) {
      const v = 뷰(), P = v.점, t = s.t, W = G.W, H = G.H;
      if (v.그림) G.배경(g, v);
      else {
      g.fillStyle = '#E8EEF2'; g.fillRect(0, 0, W, H);
      G.다각형(g, [P(-1, 2.0), P(9, 2.0), P(9, 6), P(-1, 6)], '#F6F8FA');                // 눈 덮인 길가
      G.다각형(g, [P(-1, 0), P(9, 0), P(9, 2.0), P(-1, 2.0)], '#C9C3BC');                // 보도
      g.strokeStyle = 'rgba(94,74,60,.18)'; g.lineWidth = 1;
      for (let x = -1; x < 9; x += 0.7) { const [a, b] = P(x, 0), [c, d] = P(x, 2); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      G.다각형(g, [P(-1, 0, 0), P(9, 0, 0), P(9, 0, 1.1), P(-1, 0, 1.1)], '#D8C7B2');     // 낮은 담 + 눈
      G.다각형(g, [P(-1, 0, 1.1), P(9, 0, 1.1), P(9, 0.25, 1.2), P(-1, 0.25, 1.2)], '#FFFFFF');
      }
      // 반짝이는 빙판: 옅은 하늘색 + 천천히 빛나는 별 모양(깜빡임 X)
      G.다각형(g, [P(빙판.x0, 빙판.y0 + 0.1), P(빙판.x1, 빙판.y0 + 0.1), P(빙판.x1 - 0.1, 빙판.y1), P(빙판.x0 + 0.15, 빙판.y1)], 'rgba(176,210,232,.85)');
      for (let i = 0; i < 5; i++) {
        const [a, b] = P(빙판.x0 + 0.2 + i * 0.27, 0.25 + (i % 3) * 0.3), r = 3 + 2 * (0.5 + 0.5 * Math.sin(t * 2 + i));
        g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(a - r, b); g.lineTo(a + r, b); g.moveTo(a, b - r); g.lineTo(a, b + r); g.stroke();
      }
      const [nx, ny] = P(s.x, s.y);
      G.사람(g, nx, ny, 2.1 * v.c * v.k, { t, 겨울: true, 손: s.손, 기울: s.누른발 ? (s.누른발 === '왼발' ? -0.06 : 0.06) : 0 });
      if (!s.손) { const [a, b] = P(s.x, s.y, 1.0); g.strokeStyle = 'rgba(169,72,47,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(a, b, 26 + 4 * Math.sin(t * 4), 0, 7); g.stroke(); }
      // 발 단추
      const 단 = 발단추(), r = 발반();
      for (const k of ['왼발', '오른발']) {
        const [x, y] = 단[k], 눌 = s.누른발 === k;
        g.fillStyle = 눌 ? '#F7E3D6' : 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.strokeStyle = s.마지막 && s.마지막 !== k ? '#2E7D5B' : '#9C8470'; g.lineWidth = 3; g.stroke();
        g.fillStyle = '#5E4A3C'; g.save(); g.translate(x, y - r * 0.15); if (k === '오른발') g.scale(-1, 1);
        g.beginPath(); g.ellipse(0, 0, r * 0.22, r * 0.36, -0.15, 0, 7); g.fill();
        for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-r * 0.12 + i * r * 0.09, -r * 0.45 - (i === 0 ? 3 : 0), r * 0.06, 0, 7); g.fill(); }
        g.restore();
        G.글씨(g, k, x, y + r * 0.55, 18);
      }
      if (s.폰 > 0) {   // 휴대폰 알림(누르지 말 것)
        const a = 알림자리();
        g.fillStyle = 'rgba(51,36,26,.9)'; G.둥근네모(g, a.x, a.y, a.w, a.h, 14); g.fill();
        g.fillStyle = '#B0C3D2'; G.둥근네모(g, a.x + 12, a.y + a.h * 0.2, a.h * 0.6, a.h * 0.6, 8); g.fill();
        g.fillStyle = '#fff'; g.font = '700 18px system-ui'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('새 메시지가 왔어요', a.x + a.h * 0.6 + 24, a.y + a.h / 2);
      }
      if (G.선보기) { g.setLineDash([6, 4]); G.다각형(g, [P(빙판.x0, 빙판.y0), P(빙판.x1, 빙판.y0), P(빙판.x1, 빙판.y1), P(빙판.x0, 빙판.y1)], null, '#A9482F', 2); G.다각형(g, [P(시작x, 0.25), P(끝x, 0.25), P(끝x, 1.85), P(시작x, 1.85)], null, '#1D5FB8', 2); g.setLineDash([]); }
      const 말 = !s.손 ? '나를 톡! 주머니에서 손을 빼용' : s.힌트 ? '왼발 · 오른발 번갈아 톡톡' : s.x < 빙판.x0 && s.y < 빙판.y1 ? '반짝이는 빙판! 나를 옆으로 끌어 비켜 가용' : '왼발 · 오른발 번갈아 짧게 톡톡';
      G.글씨(g, 말, W / 2, H * 0.74, 19);
    }
  };
  G.미니게임(def);
})();
