/* 16 목 막힘 「두드려용!」 (검수 필수) — 음식이 목에 걸려 소리 나는 기침을 못 하는 어른. 등 5번 톡 → 배에서 맞는 자리 고르기 → 5번 톡(위로 밀어 올림) → 음식이 쏙
   가까이 보기: 뒤(식당 벽 · 119에 신고하는 사람) · 가운데(도움받는 사람 뒷모습 → 앞모습) · 앞(내 손). 아파하거나 쓰러지는 모습은 넣지 않는다
   아차: 가슴이나 배꼽 아래를 누름. 두드리는 빠르기는 재지 않는다 */
(function () {
  'use strict';
  const G = window.게임;
  const 번 = 5;
  const 자리들 = [{ 말: '가슴', y: 0.53 }, { 말: '명치와 배꼽 사이', y: 0.685 }, { 말: '배꼽 아래', y: 0.84 }];   // y = 어른 그림 높이에서의 비율
  const 맞는자리 = 1;
  const 어른 = () => { const h = Math.min(G.W * 1.36, G.H * 0.63); return { x: G.W * 0.5, y: G.H * 0.22, h, w: h * 0.67 }; };   // 윗몸 그림 자리: 가운데 x, 머리 위 y
  const 몸높이 = k => { const r = 어른(); return r.y + r.h * k; };
  const 자리점 = i => [G.W * 0.42, 몸높이(자리들[i].y)];
  const 등점 = () => [G.W * 0.5, 몸높이(0.56)];
  const 몸 = p => Math.abs(p.x - G.W * 0.5) < G.W * 0.4 && p.y > G.H * 0.3 && p.y < G.H * 0.82;
  const 옷 = '#7E9C86', 옷짙 = '#69866F', 살 = '#EFC7A5', 머리 = '#4A3A30';

  let 팔캔버스 = null;
  function 감싼팔() {   // 뒤에서 감싼 두 팔: 몸통 폭만 남기고, 바깥으로 갈수록 내려 눕히고, 어른의 팔 밑으로 들어가는 끝은 그늘지게. 한 번만 만든다
    const im = G.그림('감싼팔'); if (!im || 팔캔버스) return 팔캔버스;
    const c = document.createElement('canvas'), w = c.width = Math.round(im.width * 0.775), h = c.height = Math.round(im.height * 1.25), g = c.getContext('2d');
    for (const sx of [-1, 1]) {
      g.save(); g.beginPath(); g.rect(sx < 0 ? 0 : w / 2, 0, w / 2, h); g.clip();
      g.translate(w / 2, h * 0.6); g.transform(1, sx * 0.26, 0, 1, 0, 0); g.drawImage(im, -im.width / 2, -im.height * 0.72); g.restore();
    }
    g.globalCompositeOperation = 'source-atop';
    for (const [x0, x1] of [[0, w * 0.17], [w, w * 0.83]]) { const 그늘 = g.createLinearGradient(x0, 0, x1, 0); 그늘.addColorStop(0, 'rgba(70,46,22,.72)'); 그늘.addColorStop(1, 'rgba(70,46,22,0)'); g.fillStyle = 그늘; g.fillRect(Math.min(x0, x1), 0, w * 0.17, h); }
    return (팔캔버스 = c);
  }
  function 도움받는사람(g, cx, 앞, 흔들, 표정) {   // 윗몸만 크게
    const im = G.그림(!앞 ? '목막힘-뒤' : 표정 ? '목막힘-휴' : '목막힘-앞'), 자 = 어른();
    if (im) { const k = 자.h / 488; g.drawImage(im, cx - im.width * k / 2, 자.y + 흔들, im.width * k, im.height * k); return; }   // 488 = 그림 높이. 「휴」는 아래가 조금 짧아서 같은 배율로
    const W = G.W, H = G.H, r = W * 0.155, hy = H * 0.3, 어깨 = H * 0.395;
    g.save(); g.translate(0, 흔들);
    g.strokeStyle = 옷짙; g.lineWidth = W * 0.135; g.lineCap = 'round';   // 팔
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * W * 0.225, 어깨 + W * 0.09); g.quadraticCurveTo(cx + sx * W * 0.33, H * 0.56, cx + sx * W * 0.27, H * 0.76); g.stroke(); }
    g.fillStyle = 옷; g.beginPath(); g.moveTo(cx - W * 0.12, 어깨); g.quadraticCurveTo(cx - W * 0.29, 어깨 + 6, cx - W * 0.28, 어깨 + W * 0.16); g.lineTo(cx - W * 0.25, H * 0.84); g.lineTo(cx + W * 0.25, H * 0.84); g.lineTo(cx + W * 0.28, 어깨 + W * 0.16); g.quadraticCurveTo(cx + W * 0.29, 어깨 + 6, cx + W * 0.12, 어깨); g.closePath(); g.fill();
    g.fillStyle = 살; G.둥근네모(g, cx - W * 0.065, hy + r * 0.7, W * 0.13, H * 0.06, 12); g.fill();
    if (앞) {
      g.fillStyle = '#F5EEE3'; g.beginPath(); g.moveTo(cx - W * 0.075, 어깨 + 2); g.lineTo(cx, 어깨 + W * 0.13); g.lineTo(cx + W * 0.075, 어깨 + 2); g.closePath(); g.fill();
      g.strokeStyle = 옷짙; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, 어깨 + W * 0.13); g.lineTo(cx, H * 0.84); g.stroke();
    } else {   // 등: 어깨뼈 줄
      g.strokeStyle = 옷짙; g.lineWidth = 4; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * W * 0.13, 어깨 + W * 0.1); g.quadraticCurveTo(cx + sx * W * 0.075, 어깨 + W * 0.2, cx + sx * W * 0.12, 어깨 + W * 0.3); g.stroke(); }
      g.fillStyle = 옷짙; G.둥근네모(g, cx - W * 0.1, 어깨 - 4, W * 0.2, 13, 6); g.fill();
    }
    g.fillStyle = 앞 ? 살 : 머리; g.beginPath(); g.arc(cx, hy, r, 0, 7); g.fill();
    for (const sx of [-1, 1]) { g.fillStyle = 살; g.beginPath(); g.arc(cx + sx * r, hy + r * 0.12, r * 0.17, 0, 7); g.fill(); }
    g.fillStyle = 머리; g.beginPath();
    if (앞) { g.arc(cx, hy - r * 0.08, r * 1.03, Math.PI * 1.0, Math.PI * 2.0); g.quadraticCurveTo(cx + r * 0.5, hy - r * 0.62, cx - r * 0.1, hy - r * 0.45); g.quadraticCurveTo(cx - r * 0.7, hy - r * 0.4, cx - r * 1.03, hy - r * 0.08); }
    else g.arc(cx, hy - r * 0.04, r * 1.02, 0, 7);
    g.fill();
    if (앞) {
      g.strokeStyle = g.fillStyle = '#33241A'; g.lineWidth = 3.5; g.lineCap = 'round';
      for (const sx of [-1, 1]) {
        if (표정 === '휴') { g.beginPath(); g.arc(cx + sx * r * 0.4, hy + r * 0.1, r * 0.13, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
        else { g.beginPath(); g.arc(cx + sx * r * 0.4, hy + r * 0.1, r * 0.09, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx + sx * r * 0.58, hy - r * 0.16); g.lineTo(cx + sx * r * 0.24, hy - r * 0.27); g.stroke(); }
        g.fillStyle = 'rgba(232,130,110,.5)'; g.beginPath(); g.arc(cx + sx * r * 0.62, hy + r * 0.4, r * 0.16, 0, 7); g.fill(); g.fillStyle = '#33241A';
      }
      g.beginPath(); if (표정 === '휴') g.arc(cx, hy + r * 0.42, r * 0.2, 0.25, Math.PI - 0.25); else g.arc(cx, hy + r * 0.56, r * 0.12, 0, 7); g.stroke();
    }
    g.restore();
  }

  const def = {
    번호: 16, 이름: '목막힘', 분야: '응급처치', 시간: 6, 검수필수: true,
    검수메모: '등 5번과 배 5번, 배를 미는 자리(명치 끝과 배꼽 사이)를 봐 주세요. 게임에서는 한 차례만 하고 음식이 나와요. 1세 미만 아기와 임신부는 방법이 달라서, 배를 누르지 않는다고만 적었어요.',
    문구: {
      명령어: '두드려용!',
      상황: '음식이 목에 걸려 소리 나는 기침을 못 해요',
      이렇게: ['119에 신고하고, 등을 5번 두드린 다음 배를 5번 밀어 올려요. 나올 때까지 되풀이해요.', '뒤에서 감싸 안고 명치 끝과 배꼽 사이를 위로 밀어요. 아기와 임신부는 배를 누르지 않아요.'],
      출처: '소방청',
      아차: {
        자리: '배를 미는 자리가 달랐어요. 명치 끝과 배꼽 사이예요.',
        시간: '음식이 아직 나오지 않았어요.'
      }
    },
    자리: () => ({ 등: 등점(), 맞음: 자리점(맞는자리), 틀림: 자리점(0), 틀림2: 자리점(2) }),

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { if (s.끝 || s.틀림) return; if (s.단계 === '등') return { 점: 등점() }; return { 점: 자리점(맞는자리), 늦게: s.단계 === '자리' }; },
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => (s.끝 ? '음식이 나왔어요! 안 나오면 등과 배를 되풀이해요.' : { 등: '119 신고를 부탁했어요. 등을 5번 두드려요.', 자리: '뒤에서 감싸 안아요. 주먹은 어디에 댈까용?', 배: '명치 끝과 배꼽 사이를 위로 5번 밀어 올려요.' }[s.단계]),
    방법: ['등을 톡톡 5번 두드려요.', '주먹 댈 자리를 고르고, 톡톡 5번 밀어 올려요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [s.끝 ? 3 : { 등: 0, 자리: 1, 배: 2 }[s.단계], 3],
    준비(s) { s.t = 0; s.단계 = '등'; s.수 = 0; s.친때 = -9; s.바뀜 = -9; s.틀림 = 0; s.고른 = -1; s.끝 = 0; },
    누름(s, p, 판) {
      if (s.끝 || s.틀림) return;
      if (s.단계 === '자리') {
        if (s.t - s.바뀜 < 0.7) return;   // 등을 두드리던 손이 그대로 자리를 고르지 않게
        const 가까움 = 자리들.map((_, i) => { const [x, y] = 자리점(i); return p.x > x - G.W * 0.2 && p.x < G.W ? Math.abs(p.y - y) : 1e9; }), i = 가까움.indexOf(Math.min(...가까움));   // 글씨를 눌러도 된다
        if (가까움[i] > 어른().h * 0.08) return;
        s.고른 = i; if (i !== 맞는자리) { s.틀림 = 0.001; G.소리('끼익'); return; }
        s.단계 = '배'; s.수 = 0; s.친때 = -9; G.소리('톡'); return;
      }
      if (!몸(p)) return;
      s.수++; s.친때 = G.때; G.소리('누름'); G.진동(20);
      const [x, y] = s.단계 === '등' ? 등점() : 자리점(맞는자리); G.알갱이({ x: s.단계 === '등' ? x : G.W * 0.5, y, 모양: '고리', 크기: G.W * 0.2, 삶: 0.35, 색: '#fff' });
      if (s.수 < 번) return;
      if (s.단계 === '등') { s.단계 = '자리'; s.바뀜 = s.t; } else { s.끝 = 0.001; G.소리('좋아'); }
    },
    키(s, k, 눌림, 판) {   // 스페이스: 두드리기 · 자리는 ↑ 가슴, 스페이스 가운데, ↓ 배꼽 아래
      if (!눌림) return;
      const i = { ArrowUp: 0, ' ': 1, Enter: 1, ArrowDown: 2 }[k]; if (i === undefined || (s.단계 !== '자리' && i !== 1)) return;
      const [x, y] = s.단계 === '등' ? 등점() : 자리점(i); this.누름(s, { x, y }, 판);
    },
    갱신(s, dt, 판) {
      s.t += dt;
      if (s.틀림) { if ((s.틀림 += dt) > 0.6) 판.아차('자리'); return; }
      if (s.끝 && (s.끝 += dt) > 1.1) 판.성공();
    },

    그리기(s, g) {
      const W = G.W, H = G.H, t = G.때, 앞 = s.단계 !== '등', 친 = t - s.친때, 밀 = 친 < 0.22 ? Math.sin(친 / 0.22 * Math.PI) : 0;
      // 뒤: 식당 벽 · 창 · 식탁
      if (!G.덮기(g, '부엌-가까이', [0.42, 0.33], [0.5, 0.4])) {
      g.fillStyle = '#F3E4CF'; g.fillRect(0, 0, W, H); g.fillStyle = '#E3CBA9'; g.fillRect(0, H * 0.5, W, H * 0.5);
      g.fillStyle = '#C79B70'; g.fillRect(0, H * 0.495, W, 7);
      g.fillStyle = '#C79B70'; G.둥근네모(g, W * 0.66, H * 0.19, W * 0.29, H * 0.19, 10); g.fill(); g.fillStyle = '#BFDCE6'; G.둥근네모(g, W * 0.68, H * 0.2, W * 0.25, H * 0.17, 6); g.fill(); g.fillStyle = '#C79B70'; g.fillRect(W * 0.8, H * 0.2, 5, H * 0.17);
      }
      // 119에 신고하는 사람
      const x1 = W * 0.13, y1 = H * 0.6, h1 = H * 0.31;
      if (!G.세워(g, '행인-빨간모자', x1, y1, h1)) { g.fillStyle = '#C9B79F'; G.둥근네모(g, x1 - 16, y1 - h1 * 0.62, 32, h1 * 0.62, 12); g.fill(); g.fillStyle = 살; g.beginPath(); g.arc(x1, y1 - h1 * 0.8, 17, 0, 7); g.fill(); }
      G.세워(g, '휴대폰', x1 + h1 * 0.2, y1 - h1 * 0.42, h1 * 0.2); G.신호(g, x1 + h1 * 0.2, y1 - h1 * 0.68);
      // 도움받는 사람: 두드리거나 밀 때마다 몸이 조금 움직인다
      도움받는사람(g, W * 0.5, 앞, 앞 ? -밀 * 7 : 밀 * 6, s.끝 ? '휴' : '');
      const 글119 = () => G.글씨(g, '119 신고!', x1 + 12, H * 0.265, 18, '#1B6E3E');
      글119();

      if (s.단계 === '등') {
        const [x, y] = 등점(); if (!밀) G.여기(g, x, y, W * 0.115);
        const 손 = G.그림('손바닥'), 뜸 = 1 - 밀, hx = x + W * 0.03 + 뜸 * W * 0.2, hy = y + 뜸 * H * 0.1, hh = H * 0.21;
        g.save(); g.translate(hx, hy); g.rotate(-0.55);
        if (손) { const w = hh * 손.width / 손.height; g.drawImage(손, -w / 2, -hh * 0.45, w, hh); } else { g.fillStyle = 살; g.beginPath(); g.arc(0, 0, W * 0.08, 0, 7); g.fill(); }
        g.restore();
      } else {
        const 주 = s.단계 === '배' ? 맞는자리 : s.고른 >= 0 ? s.고른 : -1;
        if (주 >= 0) {   // 뒤에서 감싸 안은 내 두 팔 + 겹친 주먹
          const cy = 몸높이(자리들[주].y) - 밀 * H * 0.03, cx = W * 0.5, 팔 = 감싼팔(), 자 = 어른();
          if (팔) {   // 두 팔은 어른의 팔과 몸통 사이에서 나온다: 몸통 폭 안만 보이게
            const w = 자.w * 0.62, h = w * 팔.height / 팔.width; g.drawImage(팔, cx - w / 2, cy - h * 0.6, w, h);
          } else {
          g.lineCap = 'round'; g.strokeStyle = '#D6A63E'; g.lineWidth = W * 0.115;
          for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * W * 0.4, cy + H * 0.03); g.quadraticCurveTo(cx + sx * W * 0.24, cy + H * 0.035, cx + sx * W * 0.1, cy); g.stroke(); }
          g.fillStyle = '#F2C9A6'; g.strokeStyle = '#D9A582'; g.lineWidth = 2.5; G.둥근네모(g, cx - W * 0.095, cy - W * 0.07, W * 0.19, W * 0.14, 20); g.fill(); g.stroke();
          for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(cx - W * 0.095 + i * W * 0.0475, cy - W * 0.055); g.lineTo(cx - W * 0.095 + i * W * 0.0475, cy + W * 0.02); g.stroke(); }
          }
          if (s.단계 === '배' && !s.끝) G.겹선(g, 7, G.빨강, () => { const q = (t * 1.2) % 1, y = cy - W * 0.1 - q * 10; g.moveTo(cx, y); g.lineTo(cx, y - H * 0.045); g.moveTo(cx - 11, y - H * 0.045 + 11); g.lineTo(cx, y - H * 0.045); g.lineTo(cx + 11, y - H * 0.045 + 11); });
        } else 자리들.forEach((o, i) => {   // 고를 자리 셋
          const [x, y] = 자리점(i), 높 = 어른().h * 0.14; G.단추(g, { x: x - W * 0.075, y: y - 높 / 2, w: W * 0.62, h: 높 }, [], '');
          g.strokeStyle = G.빨강; g.lineWidth = 5; g.beginPath(); g.arc(x, y, W * 0.04 + Math.sin(t * 4) * 1.5, 0, 7); g.stroke(); g.fillStyle = G.빨강; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
          G.글씨(g, o.말, x + W * 0.295, y, 19);
        });
      }
      if (s.끝) {   // 음식이 쏙 나온다
        const p = Math.min(1, s.끝 / 0.7), x = W * (0.5 + 0.3 * p), y = H * 0.35 - Math.sin(p * Math.PI) * H * 0.12 + p * H * 0.1;
        g.fillStyle = '#F4EBDD'; g.strokeStyle = '#C9AE8C'; g.lineWidth = 3; G.둥근네모(g, x - 15, y - 9, 30, 18, 9); g.fill(); g.stroke();
      }
      // 아래: 몇 번 했는지
      if (s.단계 !== '자리') {
        const 수 = s.끝 ? 번 : s.수;
        for (let i = 0; i < 번; i++) { const x = W * (0.5 + (i - 2) * 0.145), y = H * 0.925, r = Math.min(25, W * 0.062), 켬 = i < 수; g.fillStyle = 켬 ? G.초록 : 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 켬 ? '#fff' : '#9C8470'; g.lineWidth = 3; g.stroke(); g.fillStyle = 켬 ? '#fff' : '#5E4A3C'; g.font = '800 21px system-ui, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x, y + 1); }
        G.글씨(g, s.끝 ? '음식이 쏙 나왔어요!' : s.단계 === '등' ? '등을 톡! 5번' : '위로 톡! 5번', W / 2, H * 0.855, 22);
      } else G.글씨(g, '주먹을 어디에 댈까용?', W / 2, H * 0.855, 22);
    }
  };
  G.미니게임(def);
})();
