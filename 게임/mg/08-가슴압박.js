/* 8 가슴압박 「눌러용!」 — 훈련용 마네킹의 가슴 한가운데를 박자에 맞춰 연타
   박자 원 + 박자 소리. 목표 분당 100~120회(0.5~0.6초 간격). 평균 간격과 횟수로 판정, 횟수는 제한시간에 맞춰 줄어든다.
   박자(110회/분)는 천천히 모드·빨라짐 어디에서도 바꾸지 않는다 — 박자 자체가 배울 내용이다.
   손 동작형: 뒤(공원 잔디) · 가운데(마네킹) · 앞(두 손)이 서로 다르게 흔들려 깊이가 느껴진다. */
(function () {
  'use strict';
  const G = window.게임;
  const 박자 = 60 / 110, 첫박 = 0.4;
  // ponytail: 허용폭은 어림값. 아이·어르신이 실제 폰으로 눌러 보고 맞출 손잡이
  const 빠름한계 = 0.5 - 0.03, 느림한계 = 0.6 + 0.04, 멈춤간격 = 1.3, 첫누름한계 = 1.8;

  // 누른 시각들(판 시작부터 초)과 제한시간 → null(성공) 또는 아차 키
  function 판정(시각, 시간) {
    if (!시각.length || 시각[0] > 첫누름한계) return '멈춤';
    const 간격 = 시각.slice(1).map((v, i) => v - 시각[i]);
    if (Math.max(0, ...간격) > 멈춤간격 || 시간 - 시각[시각.length - 1] > 멈춤간격) return '멈춤';
    if (간격.length < 2) return '느림';
    const 평균 = 간격.reduce((a, b) => a + b, 0) / 간격.length;
    if (평균 < 빠름한계) return '빠름';
    if (평균 > 느림한계) return '느림';
    if (시각.length < Math.max(3, Math.floor((시간 - 1.2) / 0.6))) return '느림';
    return null;
  }

  const 가슴 = () => ({ x: G.W / 2, y: G.H * 0.5, r: Math.max(40, G.W * 0.14) });

  /* 매트 + 훈련용 마네킹(8·9번이 같이 씀). 가슴 한가운데 = (W/2, H·0.5). 그림 '마네킹'이 있으면 그림
     마네킹틀: 그림이 놓일 자리 {x, y, w, h}. 그림에서 잰 자리(비율): 가슴 누르는 곳 (0.5, 0.63) · 오른쪽 빗장뼈 아래 (0.28, 0.52) · 왼쪽 젖꼭지 아래 옆구리 (0.85, 0.72) */
  G.마네킹틀 = () => {
    const k = G.그림있음('마네킹') && (window.게임그림크기 || {})['마네킹']; if (!k) return null;
    const c = 가슴(), h = G.H * 0.66, w = h * k[0] / k[1];
    return { x: (G.W - w) / 2, y: c.y - h * 0.63, w, h };
  };
  function 마네킹(g, 눌 = 0) {
    const W = G.W, H = G.H, c = 가슴(), m = G.마네킹틀(), im = G.그림('마네킹');
    if (m) {
      g.fillStyle = 'rgba(143,169,184,.92)'; G.둥근네모(g, m.x - W * 0.07, m.y + m.h * 0.36, m.w + W * 0.14, m.h * 0.7, 18); g.fill();   // 매트(어깨부터)
      if (im) g.drawImage(im, m.x, m.y, m.w, m.h);
      return;
    }
    g.fillStyle = '#8FA9B8'; G.둥근네모(g, W * 0.08, H * 0.2, W * 0.84, H * 0.66, 18); g.fill();
    {
      g.fillStyle = '#EFCBB0'; g.beginPath(); g.arc(W / 2, H * 0.29, W * 0.115, 0, 7); g.fill();              // 머리
      g.strokeStyle = '#8A6A55'; g.lineWidth = 2.5;
      for (const sx of [-1, 1]) { g.beginPath(); g.arc(W / 2 + sx * W * 0.04, H * 0.29, W * 0.02, 0.2, Math.PI - 0.2); g.stroke(); }   // 감은 눈
      const tg = g.createLinearGradient(W * 0.15, 0, W * 0.85, 0); tg.addColorStop(0, '#F5D7BF'); tg.addColorStop(1, '#E2B597');
      g.fillStyle = tg; G.둥근네모(g, W * 0.17, H * 0.36, W * 0.66, H * (0.46 - 눌 * 0.01), W * 0.14); g.fill();   // 몸통
      g.strokeStyle = 'rgba(138,106,85,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, H * 0.4); g.lineTo(W / 2, H * 0.58); g.stroke();
    }
  }
  G.마네킹 = 마네킹;

  function 누르기(s) {   // 박자가 맞으면 초록 물결 + 반짝임, 어긋나면 주황 물결
    const n = s.시각.length, 간격 = n ? s.t - s.시각[n - 1] : 0, 맞음 = 간격 >= 빠름한계 && 간격 <= 느림한계, c = 가슴();
    s.시각.push(s.t); s.눌림 = 0.14; G.소리('누름'); G.진동(15);
    if (맞음) s.잘++;
    G.알갱이({ x: c.x, y: c.y, 모양: '고리', 크기: c.r * 2.6, 삶: 0.6, 색: 맞음 || !n ? '#2E9E5B' : '#E0853A' });
    if (맞음) for (let i = 0; i < 5; i++) { const w = Math.random() * 6.28; G.알갱이({ x: c.x + Math.cos(w) * c.r, y: c.y + Math.sin(w) * c.r, vx: Math.cos(w) * 90, vy: Math.sin(w) * 90, 크기: 6, 삶: 0.45, 모양: '별', 색: '#FFC83D' }); }
  }

  const def = {
    번호: 8, 이름: '가슴압박', 분야: '응급처치', 시간: 6,
    문구: {
      명령어: '눌러용!',
      상황: '가슴 한가운데를 박자에 맞춰 눌러요',
      이렇게: ['가슴 한가운데를 약 5cm 깊이로, 1분에 100~120번 눌러요.', '구급대가 올 때까지 멈추지 않아요. 인공호흡을 모르면 가슴압박만 해도 돼요.'],
      출처: '2025 한국 심폐소생술 가이드라인',
      아차: {
        느림: '너무 느리게 눌렀어요.',
        빠름: '너무 빠르게 눌렀어요.',
        멈춤: '누르다가 멈췄어요.'
      }
    },
    박자, 판정,
    자리: () => { const c = 가슴(); return { 가슴: [c.x, c.y] }; },

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트() { const c = 가슴(); return { 점: [c.x + c.r, c.y], 옆: true }; },   // 누르는 두 손과 겹치지 않게 오른쪽에서 가리킨다
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => (s.시각.length < 1 ? '가슴 한가운데를 약 5cm 깊이로 눌러요.' : s.시각.length < 7 ? '1분에 100~120번 빠르기로 눌러요.' : '구급대가 올 때까지 멈추지 않아요.'),
    방법: ['큰 고리가 작아져 손에 닿을 때 톡 눌러요.', '딱딱 소리에 맞춰 끝까지 계속 눌러요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [Math.min(2, Math.floor(s.잘 / 4)), 3],
    준비(s) { s.t = 0; s.시각 = []; s.잘 = 0; s.다음박 = 첫박; s.눌림 = 0; s.빗맞음 = 0; },
    누름(s, p) { const c = 가슴(); if (Math.hypot(p.x - c.x, p.y - c.y) < c.r * 1.2) 누르기(s); else s.빗맞음 = 0.9; },
    키(s, k, 눌림) { if (눌림 && (k === ' ' || k === 'Enter')) 누르기(s); },

    갱신(s, dt, 판) {
      s.t += dt; s.눌림 = Math.max(0, s.눌림 - dt); s.빗맞음 = Math.max(0, s.빗맞음 - dt);
      while (s.다음박 <= s.t + 0.08) { G.소리('박', s.다음박 - s.t); s.다음박 += 박자; }   // 조금 앞서 예약해 박자가 고르게
      const n = s.시각.length;
      if ((!n && s.t > 첫누름한계) || (n && s.t - s.시각[n - 1] > 멈춤간격)) 판.아차('멈춤');
    },
    시간끝(s, 판) { const r = 판정(s.시각, 판.t); if (r) 판.아차(r); else 판.성공(); },

    그리기(s, g) {
      const W = G.W, H = G.H, t = G.때, c = 가슴(), 흔 = Math.sin(t * 0.9) * W * 0.012, 눌 = s.눌림 > 0 ? 1 : 0;
      g.save(); g.translate(-흔 * 0.5, 0);   // 뒤: 공원 잔디 · 길 · 나무
      if (!G.덮기(g, '공원-가까이')) {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#B7B38A'); gr.addColorStop(1, '#A39B56');
      g.fillStyle = gr; g.fillRect(-30, 0, W + 60, H);
      g.fillStyle = '#C8AD93'; g.beginPath(); g.moveTo(-30, H * 0.12); g.quadraticCurveTo(W * 0.5, H * 0.2, W + 30, H * 0.1); g.lineTo(W + 30, H * 0.17); g.quadraticCurveTo(W * 0.5, H * 0.27, -30, H * 0.19); g.fill();
      g.fillStyle = '#868842'; for (const [x, y, r] of [[0.05, 0.3, 0.12], [0.95, 0.34, 0.14], [0.9, 0.9, 0.12], [0.06, 0.92, 0.13]]) { g.beginPath(); g.arc(W * x, H * y, W * r, 0, 7); g.fill(); }
      }
      g.restore();

      g.save(); g.translate(흔 * 0.2, 눌 * 3);   // 가운데: 매트 · 훈련용 마네킹 (그림이 있으면 그림)
      마네킹(g, 눌);
      g.restore();

      // 박자 원: 큰 고리가 줄어들다가 손에 닿는 순간이 '지금 누르기' (밝기는 그대로 — 깜빡임 없음)
      const ph = s.t < 첫박 ? 1 - (첫박 - s.t) / 박자 : ((s.t - 첫박) % 박자) / 박자;
      const R = c.r * 1.2;   // 누를 곳: 노란 바탕 + 초록 고리(살색 마네킹·손과 뚜렷이 다르게)
      g.fillStyle = 'rgba(255,226,110,.75)'; g.beginPath(); g.arc(c.x, c.y, R, 0, 7); g.fill();
      G.겹선(g, 6, G.초록, () => g.arc(c.x, c.y, R, 0, 7));
      g.globalAlpha = 0.45 + 0.55 * ph; G.겹선(g, 9, G.빨강, () => g.arc(c.x, c.y, R * (1 + 1.1 * (1 - ph)), 0, 7)); g.globalAlpha = 1;

      g.save(); g.translate(흔, 눌 * 9);   // 앞: 깍지 낀 두 손
      const 손 = G.두른그림('두손-압박');
      if (손) {   // 그림: 손꿈치가 그림 위쪽 0.3 쯤 → 가슴 한가운데에 맞추고, 팔은 화면 아래로 빠진다
        const w = Math.min(W * 0.62, c.r * 3.6), h = w * 손.height / 손.width;
        G.그림자(g, c.x, c.y + 6, c.r * 0.7, c.r * 0.25);
        g.drawImage(손, c.x - w / 2, c.y - h * 0.3, w, h);
      } else {
      g.strokeStyle = '#D6A63E'; g.lineWidth = c.r * 0.55; g.lineCap = 'round';   // 화면 아래(내 쪽)에서 뻗은 두 팔(겨자색 후드티)
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(c.x + sx * W * 0.32, H + 20); g.lineTo(c.x + sx * c.r * 0.25, c.y + c.r * 0.35); g.stroke(); }
      G.그림자(g, c.x, c.y + 10, c.r * 0.8, c.r * 0.3);
      g.fillStyle = '#E9B892'; g.beginPath(); g.ellipse(c.x - 6, c.y - 4, c.r * 0.62, c.r * 0.42, -0.3, 0, 7); g.fill();
      g.fillStyle = '#F2C9A6'; g.beginPath(); g.ellipse(c.x + 4, c.y - 10, c.r * 0.6, c.r * 0.4, 0.25, 0, 7); g.fill();
      }
      g.restore();

      const n = s.시각.length;
      G.글씨(g, n + '번', W / 2, H * 0.8, 34 + s.눌림 * 70);
      let 말 = '';
      if (s.빗맞음) 말 = '가슴 한가운데를 눌러용';
      else if (n >= 4) {
        const 최근 = (s.시각[n - 1] - s.시각[n - 4]) / 3;
        말 = 최근 < 빠름한계 ? '조금 천천히' : 최근 > 느림한계 ? '조금 더 빠르게' : '좋아요! 그대로';
      } else 말 = '고리가 손에 닿을 때 눌러용';
      G.글씨(g, 말, W / 2, H * 0.88, 21);
    }
  };
  G.미니게임(def);
})();
