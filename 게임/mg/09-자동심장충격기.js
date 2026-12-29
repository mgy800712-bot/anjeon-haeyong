/* 9 자동심장충격기 「붙여용!」 (검수 필수) — 패드 2장을 훈련용 마네킹의 맞는 자리로 끌기
   패드마다 실제 패드처럼 '붙일 자리 그림'이 그려져 있다(마네킹 위에는 정답 표시 없음)
   자리: 오른쪽 빗장뼈 아래 · 왼쪽 젖꼭지 아래 옆구리 — 마네킹의 오른쪽 = 화면 왼쪽(머리가 위)
   아차: 틀린 자리 / 두 패드를 붙여 놓음 */
(function () {
  'use strict';
  const G = window.게임;
  const 목표 = () => {   // [오른쪽 빗장뼈 아래, 왼쪽 옆구리] — 마네킹 그림이 있으면 그림에서 잰 자리
    const m = G.마네킹틀 && G.마네킹틀();
    return m ? [[m.x + m.w * 0.28, m.y + m.h * 0.52], [m.x + m.w * 0.85, m.y + m.h * 0.72]] : [[G.W * 0.36, G.H * 0.415], [G.W * 0.71, G.H * 0.6]];
  };
  const 쟁반 = () => [[G.W * 0.27, G.H * 0.925], [G.W * 0.73, G.H * 0.925]];
  const 반 = () => Math.max(48, G.W * 0.15);   // 폰에서 손가락이 패드를 가려 넉넉히
  const 몸통 = p => p.x > G.W * 0.17 && p.x < G.W * 0.83 && p.y > G.H * 0.33 && p.y < G.H * 0.83;
  const 패드크기 = () => [G.W * 0.2, G.W * 0.13];

  function 패드(g, x, y, 몇째, 붙음) {
    const [w, h] = 패드크기(), im = G.그림('패드');
    if (im) {   // 패드 그림(위쪽 70%가 패드, 아래는 짧은 선) — 붙일 자리 그림은 아래에서 덧그린다
      const iw = w * 1.15, ih = iw * im.naturalHeight / im.naturalWidth;
      g.drawImage(im, x - iw / 2, y - ih * 0.36, iw, ih);
      if (붙음) { g.strokeStyle = '#2E7D5B'; g.lineWidth = 3; G.둥근네모(g, x - w / 2, y - h / 2, w, h, 10); g.stroke(); }
    } else {
    g.fillStyle = '#FBFBF8'; G.둥근네모(g, x - w / 2, y - h / 2, w, h, 10); g.fill();
    g.strokeStyle = 붙음 ? '#2E7D5B' : '#9C8470'; g.lineWidth = 2; g.stroke();
    }
    // 붙일 자리 그림: 작은 몸 윤곽 + 빨간 점
    const bx = x - w * 0.18, by = y, bw = w * 0.3, bh = h * 0.7;
    g.strokeStyle = '#8A6A55'; g.lineWidth = 1.5; G.둥근네모(g, bx - bw / 2, by - bh / 2, bw, bh, 5); g.stroke();
    g.beginPath(); g.arc(bx, by - bh * 0.62, bw * 0.2, 0, 7); g.stroke();
    const [dx, dy] = 몇째 === 0 ? [-0.22, -0.28] : [0.3, 0.18];
    g.fillStyle = '#D9564A'; g.beginPath(); g.arc(bx + dx * bw, by + dy * bh, 3.2, 0, 7); g.fill();
    if (!im) { g.fillStyle = '#B7B0A6'; g.beginPath(); g.arc(x + w * 0.22, y, h * 0.26, 0, 7); g.fill(); }   // 젤 부분
  }

  const def = {
    번호: 9, 이름: '자동심장충격기', 분야: '응급처치', 시간: 6, 검수필수: true,
    검수메모: '패드 자리 말(오른쪽 빗장뼈 아래 / 왼쪽 젖꼭지 아래 옆구리)과 게임 속 마네킹의 붙일 자리가 맞는지 봐 주세요. 여성 안내는 v0.8.3에서 질병관리청 보도자료에 맞춰 「속옷을 벗기지 않고, 가슴을 피해 맨살에 붙여요」로 고쳤어요. 이 말이 알맞은지도 봐 주세요.',
    문구: {
      명령어: '붙여용!',
      상황: '자동심장충격기가 왔어요',
      이렇게: ['패드 한 장은 오른쪽 빗장뼈 아래, 다른 한 장은 왼쪽 젖꼭지 아래 옆구리에 붙여요.', '음성 안내를 따르고, 분석하거나 충격할 때는 몸에서 손을 떼요. 여성은 속옷을 벗기지 않고, 가슴을 피해 맨살에 붙여요.'],
      출처: '2025 한국 심폐소생술 가이드라인',
      아차: {
        자리: '패드를 맞지 않는 자리에 붙였어요.',
        붙음: '두 패드를 너무 가까이 붙였어요.',
        시간: '패드를 다 붙이지 못했어요.'
      }
    },
    목표,
    자리: s => ({ 패드: s.패드.map(p => [p.x, p.y]), 목표: 목표(), 틀린곳: [G.W * 0.5, G.H * 0.75] }),

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { const a = this.자리(s), i = s.패드.findIndex(d => d.붙음 < 0); if (i < 0) return; return { 점: a.패드[i], 끌어: a.목표.find((q, n) => !s.패드.some(d => d.붙음 === n)), 늦게: true }; },
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명(s) { if (s.분석) return '분석하는 동안 몸에서 손을 떼요.'; const 붙인 = s.패드.find(d => d.붙음 >= 0); return !붙인 ? '오른쪽 빗장뼈 아래와 왼쪽 젖꼭지 아래 옆구리에 한 장씩 붙여요.' : 붙인.붙음 === 0 ? '다른 한 장은 왼쪽 젖꼭지 아래 옆구리에 붙여요.' : '다른 한 장은 오른쪽 빗장뼈 아래에 붙여요.'; },
    방법: ['패드를 손가락으로 끌어 몸에 붙여요.', '패드 그림의 빨간 점이 붙일 자리예요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [s.패드.filter(d => d.붙음 >= 0).length, 2],
    효과(s, dt) {   // 분석하는 동안 패드에서 퍼지는 파란 물결
      if (s.분석 && G.가끔(dt, 7)) for (const d of s.패드) G.알갱이({ x: d.x, y: d.y, 모양: '고리', 크기: G.W * 0.24, 삶: 0.7, 색: '#4A90C2' });
    },
    준비(s) { s.t = 0; s.패드 = 쟁반().map(([x, y]) => ({ x, y, 붙음: -1 })); s.끔 = -1; s.분석 = 0; s.밖 = 0; },
    누름(s, p) {
      const [w, h] = 패드크기();
      s.끔 = s.패드.findIndex(d => d.붙음 < 0 && Math.abs(p.x - d.x) < w * 0.6 && Math.abs(p.y - d.y) < Math.max(h * 0.8, 30));
    },
    끌기(s, p) { const d = s.패드[s.끔]; if (d) { d.x = p.x; d.y = p.y; } },
    뗌(s, p, 판) {
      const d = s.패드[s.끔]; s.끔 = -1; if (!d) return;
      const 남 = s.패드.find(o => o !== d && o.붙음 >= 0);
      const k = 목표().findIndex(q => G.거리(q, [d.x, d.y]) < 반());
      if (남 && G.거리([남.x, 남.y], [d.x, d.y]) < G.W * 0.17) return 판.아차('붙음');
      if (k >= 0) { d.붙음 = k; [d.x, d.y] = 목표()[k]; G.소리('톡'); if (s.패드.every(o => o.붙음 >= 0)) s.분석 = 0.001; return; }
      if (몸통(d)) return 판.아차('자리');
      const i = s.패드.indexOf(d); [d.x, d.y] = 쟁반()[i]; s.밖 = 1.5;   // 몸 밖에 놓으면 제자리로
    },
    키(s, k, 눌림, 판) {   // 스페이스: 다음 패드를 다음 자리에
      if (!눌림 || (k !== ' ' && k !== 'Enter')) return;
      const i = s.패드.findIndex(d => d.붙음 < 0); if (i < 0) return;
      const 빈 = 목표().find((q, n) => !s.패드.some(d => d.붙음 === n));
      s.끔 = i; this.끌기(s, { x: 빈[0], y: 빈[1] }); this.뗌(s, {}, 판);
    },
    갱신(s, dt, 판) { s.t += dt; if (s.분석 && (s.분석 += dt) > 1.2) 판.성공(); s.밖 = Math.max(0, s.밖 - dt); },

    그리기(s, g) {
      const W = G.W, H = G.H, t = G.때;
      if (!G.덮기(g, '공원-가까이')) { g.fillStyle = '#B7B38A'; g.fillRect(0, 0, W, H); }
      G.마네킹(g, 0);
      // 자동심장충격기 본체(주황 상자 · 하트와 번개 모양) + 선
      const ax = W * 0.86, ay = H * 0.21;
      g.strokeStyle = '#7A6A5E'; g.lineWidth = 3;
      const 불빛 = [];
      for (const d of s.패드) {
        const A = [ax - W * 0.05, ay + W * 0.08], B = [W * 0.5, H * 0.95], C = [d.x + 패드크기()[0] * 0.4, d.y];
        g.beginPath(); g.moveTo(...A); g.quadraticCurveTo(...B, ...C); g.stroke();
        if (d.붙음 >= 0) for (let i = 0; i < 3; i++) { const p = (t * 0.9 + i / 3) % 1, q = 1 - p; 불빛.push([0, 1].map(k => p * p * A[k] + 2 * p * q * B[k] + q * q * C[k])); }   // 붙인 패드에서 기계로 흐르는 불빛
      }
      for (const [x, y] of 불빛) { G.빛(g, x, y, 13, '74,144,194', 0.8); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
      if (G.세워(g, '자동심장충격기', ax, ay + W * 0.12, W * 0.27)) { /* 그림 */ } else {
      g.fillStyle = '#E07B39'; G.둥근네모(g, ax - W * 0.13, ay - W * 0.1, W * 0.26, W * 0.2, 12); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(ax, ay + W * 0.05); g.bezierCurveTo(ax - W * 0.09, ay - W * 0.01, ax - W * 0.04, ay - W * 0.07, ax, ay - W * 0.03); g.bezierCurveTo(ax + W * 0.04, ay - W * 0.07, ax + W * 0.09, ay - W * 0.01, ax, ay + W * 0.05); g.fill();
      g.strokeStyle = '#E07B39'; g.lineWidth = 3; g.beginPath(); g.moveTo(ax + 3, ay - W * 0.04); g.lineTo(ax - 4, ay); g.lineTo(ax + 4, ay); g.lineTo(ax - 3, ay + W * 0.04); g.stroke();
      }
      s.패드.forEach((d, i) => 패드(g, d.x, d.y, i, d.붙음 >= 0));
      s.패드.forEach(d => { if (d.붙음 >= 0) G.표시(g, d.x + 패드크기()[0] * 0.55, d.y - 패드크기()[1] * 0.55, true, 11); });
      const 붙인 = s.패드.filter(d => d.붙음 >= 0).length;
      G.글씨(g, s.분석 ? '분석 중이에요 · 손을 떼용' : s.밖 ? '몸 위에 놓아용' : 붙인 ? '하나 더 끌어 붙여용' : '패드를 끌어 붙여용', s.분석 ? W / 2 : W * (s.패드[0].붙음 < 0 ? 0.64 : 0.36), H * 0.84, 20);
      if (G.선보기) { g.setLineDash([6, 4]); g.strokeStyle = '#2E7D5B'; g.lineWidth = 2; for (const [x, y] of 목표()) { g.beginPath(); g.arc(x, y, 반(), 0, 7); g.stroke(); } g.strokeStyle = '#A9482F'; g.strokeRect(W * 0.17, H * 0.33, W * 0.66, H * 0.5); g.setLineDash([]); }
    }
  };
  G.미니게임(def);
})();
