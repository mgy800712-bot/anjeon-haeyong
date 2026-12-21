/* 5 흔들림이 멈추면 「잠가용!」 — 4번과 같은 거실에서 가스 밸브 잠그기 · 전기 차단기 내리기 · 현관문 열기, 세 곳 터치(순서 자유)
   맞는 곳은 그 자리에서 바뀌고(밸브 손잡이가 관과 직각, 차단기 내림, 문 열림) O 표시. 다른 곳은 X만 잠깐 — 아차는 시간이 다 됐을 때 */
(function () {
  'use strict';
  const G = window.게임;
  // 누를 곳(바닥 칸 좌표 x, y, z) — 거실 그림(04-지진.js)의 같은 물건 자리
  const 곳 = {
    밸브잠김: [2.67, 0, 1.76],
    차단기내림: [5.0, 0, 2.75],
    문열림: [3.9, 0, 1.6]
  };
  const 헛곳 = [[0.35, 4.1, 2.2], [0, 1.85, 2.3], [3.9, 3.8, 1.6]];   // 책장 · 창문 · 탁자
  const 반지름 = v => Math.max(30, v.k * 0.6);

  const def = {
    번호: 5, 이름: '잠가용', 분야: '지진', 시간: 5,
    문구: {
      명령어: '잠가용!',
      상황: '흔들림이 멈췄어요',
      이렇게: [{ 공통: '지진', 줄: 1, 기본: '흔들림이 멈추면 전기와 가스를 끄고, 문을 열어 나갈 길을 만들어요.' }],
      출처: { 공통: '지진', 기본: '행정안전부 지진 국민행동요령' },
      아차: { 시간: '가스·전기를 끄고 문을 여는 일을 다 하지 못했어요.' }
    },
    자리: () => { const v = G.거실뷰(); const o = {}; for (const k in 곳) o[k] = v.점(...곳[k]); o.헛 = v.점(...헛곳[0]); return o; },

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { const a = this.자리(), k = ['밸브잠김', '차단기내림', '문열림'].find(x => !s.상태[x]); return k && { 점: a[k] }; },
    준비(s) { s.t = 0; s.상태 = {}; s.표시 = []; },
    누름(s, p, 판) {
      const v = G.거실뷰();
      for (const k in 곳) {
        const q = v.점(...곳[k]);
        if (!s.상태[k] && G.거리(q, [p.x, p.y]) < 반지름(v)) {
          s.상태[k] = true; s.표시.push({ 자리: q, 맞음: true, t: 99 }); G.소리('톡');
          if (Object.keys(곳).every(x => s.상태[x])) 판.성공();
          return;
        }
      }
      s.표시.push({ 자리: [p.x, p.y], 맞음: false, t: 0.6 });   // 다른 곳: X가 잠깐 떴다 사라진다
    },
    키(s, k, 눌림, 판) {   // 스페이스: 아직 안 한 곳을 차례로
      if (!눌림 || (k !== ' ' && k !== 'Enter')) return;
      const 남은 = Object.keys(곳).find(x => !s.상태[x]); if (!남은) return;
      const [x, y] = G.거실뷰().점(...곳[남은]); this.누름(s, { x, y }, 판);
    },
    갱신(s, dt) {
      s.t += dt;
      G.카메라.흔들 = Math.max(0, 2.5 - s.t * 5);   // 막 멈춘 흔들림이 잦아든다
      for (const m of s.표시) m.t -= dt;
      s.표시 = s.표시.filter(m => m.t > 0);
    },

    그리기(s, g) {
      const v = G.거실뷰(), t = s.t;
      const 목록 = G.거실(g, t, 0, s.상태, [[2.3 + 5.0 + 0.02, () => { const [x, y] = v.점(2.3, 5.0); G.사람(g, x, y, 2.1 * v.c * v.k, { t }); }]]);
      const r = 반지름(v);
      for (const k in 곳) if (!s.상태[k]) {   // 아직 안 한 곳: 천천히 숨 쉬는 고리(깜빡임 없음)
        const [x, y] = v.점(...곳[k]);
        g.strokeStyle = 'rgba(169,72,47,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r * (0.75 + 0.08 * Math.sin(t * 3)), 0, 7); g.stroke();
      }
      for (const m of s.표시) G.표시(g, m.자리[0], m.자리[1], m.맞음, 15);
      if (G.선보기) {
        g.setLineDash([6, 4]); g.lineWidth = 2;
        for (const k in 곳) { const [x, y] = v.점(...곳[k]); g.strokeStyle = '#2E7D5B'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
        g.setLineDash([]);
        g.font = '700 12px system-ui'; g.fillStyle = '#1D5FB8'; g.textAlign = 'left';
        목록.forEach(([d], i) => g.fillText(i + 1 + ': ' + d.toFixed(2), 8, G.H * 0.82 + i * 14));
      }
      const n = Object.values(s.상태).filter(Boolean).length;
      G.글씨(g, `가스 · 전기 · 문 (${n}/3)`, G.W / 2, G.H * 0.86, 21);
    }
  };
  G.미니게임(def);
})();
