/* 7 도움 요청 「불러용!」 — 공원에서 사람이 쓰러짐. 말풍선 고르기 → 119 신고를 맡길 사람 콕 → 자동심장충격기를 맡길 다른 사람 콕
   쓰러진 사람은 실제 사람(편히 누운 모습, 다친 곳 없음). 손 동작형 가까이 보기: 뒤(호수·나무) · 가운데(주변 사람) · 앞(쓰러진 사람·말풍선)
   아차: "누가 신고 좀 해 주세요!"처럼 아무에게나 외침 */
(function () {
  'use strict';
  const G = window.게임;
  const 사람들 = [
    { 이름: '빨간 모자 쓰신 분', 옷: '#C9B79F', 모자: '#C8463A', 그림: '행인-빨간모자' },
    { 이름: '파란 옷 입으신 분', 옷: '#5F7FA3', 그림: '행인-파란옷' },
    { 이름: '안경 쓰신 분', 옷: '#B7B38A', 안경: true, 그림: '행인-안경' }
  ];
  const 서있는곳 = i => [G.W * (0.2 + i * 0.3), G.H * 0.5];
  const 말풍선 = i => ({ x: G.W * 0.05, y: G.H * (0.73 + i * 0.12), w: G.W * 0.9, h: G.H * 0.105 });
  const 풍선글 = { 아무나: ['"누가 신고 좀', '해 주세요!"'], 콕: ['"(이분!) ○○ 분,', '119에 신고해 주세요!"'] };
  const 안 = (r, p) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
  const 누구 = p => 사람들.findIndex((_, i) => { const [x, y] = 서있는곳(i); return Math.abs(p.x - x) < G.W * 0.13 && p.y > y - G.H * 0.25 && p.y < y + G.H * 0.03; });

  function 서있는사람(g, x, y, h, o, t) {
    G.그림자(g, x, y, h * 0.2, h * 0.06);
    const u = h / 100;
    if (G.세워(g, o.그림, x, y, h)) {   // 그림이 있으면 그림 + 손에 든 휴대폰·자동심장충격기
      if (o.폰 && !G.세워(g, '휴대폰', x + 20 * u, y - 44 * u, 20 * u)) { g.fillStyle = '#3F3934'; G.둥근네모(g, x + 14 * u, y - 70 * u, 10 * u, 17 * u, 2 * u); g.fill(); }
      if (o.충격기 && !G.세워(g, '자동심장충격기', x - 24 * u, y - 26 * u, 28 * u)) { g.fillStyle = '#E07B39'; G.둥근네모(g, x - 30 * u, y - 52 * u, 22 * u, 18 * u, 4 * u); g.fill(); }
      return;
    }
    g.fillStyle = '#6E6258'; for (const sx of [-1, 1]) { G.둥근네모(g, x + sx * 8 * u - 6 * u, y - 34 * u, 12 * u, 33 * u, 5 * u); g.fill(); }
    g.fillStyle = o.옷; G.둥근네모(g, x - 20 * u, y - 68 * u, 40 * u, 38 * u, 12 * u); g.fill();
    g.fillStyle = '#EFC7A5'; g.beginPath(); g.arc(x, y - 82 * u, 15 * u, 0, 7); g.fill();
    g.fillStyle = '#5A4232'; g.beginPath(); g.arc(x, y - 85 * u, 15.5 * u, Math.PI * 1.05, Math.PI * 1.95); g.fill();
    if (o.모자) { g.fillStyle = o.모자; g.beginPath(); g.arc(x, y - 88 * u, 15.5 * u, Math.PI, 0); g.fill(); G.둥근네모(g, x - 4 * u, y - 92 * u, 26 * u, 6 * u, 3 * u); g.fill(); }
    if (o.안경) { g.strokeStyle = '#33241A'; g.lineWidth = 2; for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * 6 * u, y - 82 * u, 4.5 * u, 0, 7); g.stroke(); } }
    g.fillStyle = '#33241A'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * 5 * u, y - 81 * u, 1.8 * u, 0, 7); g.fill(); }
    if (o.폰) { g.fillStyle = '#3F3934'; G.둥근네모(g, x + 14 * u, y - 70 * u, 10 * u, 17 * u, 2 * u); g.fill(); g.fillStyle = '#2E7D5B'; g.fillRect(x + 15.5 * u, y - 68 * u, 7 * u, 11 * u); }
    if (o.충격기) { g.fillStyle = '#E07B39'; G.둥근네모(g, x - 30 * u, y - 52 * u, 22 * u, 18 * u, 4 * u); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 19 * u, y - 43 * u, 4 * u, 0, 7); g.fill(); }
  }

  const def = {
    번호: 7, 이름: '도움요청', 분야: '응급처치', 시간: 6,
    문구: {
      명령어: '불러용!',
      상황: '공원에서 사람이 쓰러졌어요',
      이렇게: ['반응이 없으면 한 사람을 콕 집어 "빨간 모자 쓰신 분, 119에 신고해 주세요!" 하고 부탁해요.', '다른 한 사람에게는 자동심장충격기를 가져다 달라고 해요.'],
      출처: '2025 한국 심폐소생술 가이드라인',
      아차: {
        누구: '"누가 신고 좀 해 주세요!" 하고 아무에게나 외쳤어요.',
        시간: '도움을 부탁하지 못했어요.'
      }
    },
    자리: s => { const r = 말풍선(s.순서.indexOf('콕')), w = 말풍선(s.순서.indexOf('아무나')); return { 콕: [r.x + r.w / 2, r.y + r.h / 2], 아무나: [w.x + w.w / 2, w.y + w.h / 2], 사람: 사람들.map((_, i) => { const [x, y] = 서있는곳(i); return [x, y - G.H * 0.1]; }) }; },

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { const a = this.자리(s); if (s.단계 === '말') return { 점: [a.콕[0] + 말풍선(0).w * 0.35, a.콕[1]], 옆: true, 늦게: true }; if (s.단계 === '신고') return { 점: a.사람[0] }; if (s.단계 === '충격기') return { 점: a.사람[s.신고 === 0 ? 1 : 0] }; },
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => ({ 말: '쓰러진 사람이 반응이 없어요. 뭐라고 외칠까용?', 신고: '한 사람을 콕 집어 119 신고를 부탁해요.', 충격기: '다른 한 사람에게 자동심장충격기를 부탁해요.', 끝: '119 신고와 자동심장충격기를 다른 사람에게 하나씩 부탁했어요.' })[s.단계],
    방법: ['알맞은 말풍선을 눌러요.', '도와줄 사람을 한 명씩 톡 눌러요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [['말', '신고', '충격기', '끝'].indexOf(s.단계), 3],
    준비(s) { s.t = 0; s.단계 = '말'; s.순서 = Math.random() < 0.5 ? ['아무나', '콕'] : ['콕', '아무나']; s.신고 = -1; s.충격기 = -1; s.끝t = 0; s.힌트 = 0; },
    누름(s, p, 판) {
      if (s.단계 === '말') {
        const i = [0, 1].find(k => 안(말풍선(k), p)); if (i === undefined) return;
        if (s.순서[i] === '아무나') return 판.아차('누구');
        s.단계 = '신고'; G.소리('톡'); return;
      }
      const i = 누구(p); if (i < 0) return;
      if (s.단계 === '신고') { s.신고 = i; s.콕때 = G.때; s.단계 = '충격기'; G.소리('톡'); }
      else if (s.단계 === '충격기') { if (i === s.신고) { s.힌트 = 1; return; } s.충격기 = i; s.콕때 = G.때; s.단계 = '끝'; G.소리('톡'); }
    },
    키(s, k, 눌림, 판) {   // ↑↓ 말풍선 · ← ↑ → 사람(왼쪽·가운데·오른쪽)
      if (!눌림) return;
      if (s.단계 === '말') { const r = 말풍선(k === 'ArrowUp' ? 0 : k === 'ArrowDown' ? 1 : -9); if (r.y > 0) this.누름(s, { x: r.x + 9, y: r.y + 9 }, 판); return; }
      const i = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 }[k]; if (i === undefined) return;
      const [x, y] = 서있는곳(i); this.누름(s, { x, y: y - G.H * 0.1 }, 판);
    },
    갱신(s, dt, 판) { s.t += dt; s.힌트 = Math.max(0, s.힌트 - dt); if (s.단계 === '끝' && (s.끝t += dt) > 0.7) 판.성공(); },

    그리기(s, g) {
      const W = G.W, H = G.H, t = G.때, 흔 = Math.sin(t * 0.7) * W * 0.01;
      g.save(); g.translate(-흔 * 0.5, 0);   // 뒤: 하늘 · 호수 · 나무 · 잔디
      if (!G.덮기(g, '공원-가까이')) {
      g.fillStyle = '#D9E4EA'; g.fillRect(-20, 0, W + 40, H * 0.3);
      g.fillStyle = '#A9C2C9'; g.fillRect(-20, H * 0.22, W + 40, H * 0.07);
      g.fillStyle = '#868842'; for (const [x, r] of [[0.05, 0.09], [0.32, 0.07], [0.68, 0.08], [0.97, 0.1]]) { g.beginPath(); g.arc(W * x, H * 0.22, W * r, Math.PI, 0); g.fill(); }
      g.fillStyle = '#B7B38A'; g.fillRect(-20, H * 0.29, W + 40, H * 0.71);
      }
      g.restore();
      g.save(); g.translate(흔 * 0.3, 0);   // 가운데: 주변 사람 셋
      사람들.forEach((o, i) => { const [x, y] = 서있는곳(i); 
        const 콕 = i === (s.충격기 >= 0 ? s.충격기 : s.신고), k = G.때 - s.콕때, 뜀 = 콕 && k < 0.6 ? Math.abs(Math.sin(k * 10)) * H * 0.02 : 0;   // 콕 집힌 사람이 '저요!' 하고 폴짝
        if (콕) G.빛(g, x, y - H * 0.1, W * 0.24, '255,240,170', 0.75);
        서있는사람(g, x, y - 뜀, H * 0.22, { ...o, 폰: s.신고 === i, 충격기: s.충격기 === i }, t);
        if (s.신고 === i) G.신호(g, x + H * 0.045, y - H * 0.15);   // 119에 전화하는 중
      });
      if (s.단계 === '신고' || s.단계 === '충격기') 사람들.forEach((o, i) => {
        if (i === s.신고) return; const [x, y] = 서있는곳(i);
        G.여기(g, x, y - H * 0.1, [W * 0.125, H * 0.13]);
      });
      g.restore();
      g.save(); g.translate(흔, 0);   // 앞: 편히 누운 사람(눈 감음, 다친 곳 없음)
      const y = H * 0.62;
      G.그림자(g, W * 0.5, y + H * 0.035, W * 0.36, H * 0.02);
      const 누운 = G.그림('쓰러진사람');
      if (누운) { const w = W * 0.72, h = w * 누운.naturalHeight / 누운.naturalWidth; g.drawImage(누운, W * 0.5 - w / 2, y - h * 0.55, w, h); }
      else {
      g.fillStyle = '#6E6258'; G.둥근네모(g, W * 0.48, y - H * 0.012, W * 0.34, H * 0.04, 10); g.fill();
      g.fillStyle = '#7FA67A'; G.둥근네모(g, W * 0.27, y - H * 0.025, W * 0.27, H * 0.055, 14); g.fill();
      g.fillStyle = '#EFC7A5'; g.beginPath(); g.arc(W * 0.21, y, W * 0.055, 0, 7); g.fill();
      g.fillStyle = '#5A4232'; g.beginPath(); g.arc(W * 0.19, y, W * 0.056, Math.PI * 0.5, Math.PI * 1.5); g.fill();
      g.strokeStyle = '#8A6A55'; g.lineWidth = 2; g.beginPath(); g.arc(W * 0.225, y - W * 0.012, W * 0.012, 0.2, Math.PI - 0.2); g.stroke();
      }
      g.restore();
      // 앞: 말풍선 또는 내가 한 말
      if (s.단계 === '말') [0, 1].forEach(i => {
        const r = 말풍선(i), 줄 = 풍선글[s.순서[i]];
        g.fillStyle = 'rgba(255,255,255,.96)'; G.둥근네모(g, r.x, r.y, r.w, r.h, 18); g.fill(); g.strokeStyle = '#9C8470'; g.lineWidth = 2; g.stroke();
        G.글씨(g, 줄[0], W / 2, r.y + r.h * 0.32, 19); G.글씨(g, 줄[1], W / 2, r.y + r.h * 0.7, 19);
      });
      else {
        const 말 = s.충격기 >= 0 ? [사람들[s.충격기].이름 + ',', '자동심장충격기를 가져다 주세요!'] : s.신고 >= 0 ? [사람들[s.신고].이름 + ',', '119에 신고해 주세요!'] : null;
        if (말) { const r = 말풍선(0); g.fillStyle = 'rgba(255,255,255,.96)'; G.둥근네모(g, r.x, r.y, r.w, r.h, 18); g.fill(); G.글씨(g, 말[0], W / 2, r.y + r.h * 0.32, 19); G.글씨(g, 말[1], W / 2, r.y + r.h * 0.7, 19); }
        const 안내 = s.힌트 ? '다른 사람에게 부탁해용' : s.단계 === '신고' ? '119 신고를 맡길 사람을 콕!' : s.단계 === '충격기' ? '자동심장충격기를 맡길 다른 사람을 콕!' : '';
        if (안내) G.글씨(g, 안내, W / 2, H * 0.9, 20);
      }
    }
  };
  G.미니게임(def);
})();
