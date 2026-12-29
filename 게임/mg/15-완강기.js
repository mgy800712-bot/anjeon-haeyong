/* 15 완강기 「내려가용!」 (검수 필수) — 계단으로 못 나갈 때 창문으로 천천히 내려오기. 걸고(고리) → 던지고(줄) → 조이고(벨트) → 내려가기(벽 짚기)
   아래 물건 세 개를 순서대로 톡(자리는 판마다 섞임). 순서가 틀리면 벌하지 않고 「이것 먼저」만 알려 준다. 마지막 자세는 단추 고르기
   아차: 두 팔을 번쩍 듦(벨트가 빠질 수 있음). 떨어지는 모습은 넣지 않는다 */
(function () {
  'use strict';
  const G = window.게임;
  const 물건 = ['고리', '줄', '벨트'], 외침 = ['걸고!', '던지고!', '조이고!'];
  const 칸 = i => ({ x: G.W * (0.04 + i * 0.315), y: G.H * 0.79, w: G.W * 0.29, h: G.H * 0.16 });
  const 고를 = i => ({ x: G.W * (0.05 + i * 0.46), y: G.H * 0.8, w: G.W * 0.44, h: G.H * 0.14 });
  const 가운데 = r => [r.x + r.w / 2, r.y + r.h / 2];
  const 방자리 = () => G.덮기자리('완강기-방', [0.708, 0.43], [0.6, 0.4]);   // 그림 속 창 가운데 → 화면
  const 창 = () => {   // 창의 뚫린 곳(줄이 여기로 나간다)
    const r = 방자리(); if (!r) return { x: G.W * 0.3, y: G.H * 0.235, w: G.W * 0.62, h: G.H * 0.33 };
    const [x, y] = r.점(0.555, 0.29), [x1, y1] = r.점(0.875, 0.575); return { x, y, w: x1 - x, h: y1 - y };
  };
  const 걸곳 = () => [G.W * 0.56, G.H * 0.285];   // 지지대 끝의 고리
  const 날기 = 0.4;   // 물건이 제자리로 가는 시간(초)

  function 고리그림(g, x, y, k) {   // 고정고리(후크) + 속도 조절기
    g.strokeStyle = '#7D868C'; g.lineWidth = 6 * k; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, 9 * k, 13 * k, 0, 0, 7); g.stroke();
    g.fillStyle = '#A9B1B6'; G.둥근네모(g, x - 6 * k, y + 11 * k, 12 * k, 10 * k, 3 * k); g.fill();
    g.fillStyle = '#C8463A'; G.둥근네모(g, x - 17 * k, y + 19 * k, 34 * k, 27 * k, 8 * k); g.fill();
    g.fillStyle = '#F6E9DC'; g.beginPath(); g.arc(x, y + 32 * k, 7 * k, 0, 7); g.fill();
  }
  function 줄그림(g, x, y, k) {   // 로프릴(줄 얼레)
    g.fillStyle = '#E0A43B'; G.둥근네모(g, x - 25 * k, y - 19 * k, 50 * k, 38 * k, 7 * k); g.fill();
    g.strokeStyle = '#B97F22'; g.lineWidth = 2.5 * k; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 9 * k, y - 18 * k); g.lineTo(x + i * 9 * k, y + 18 * k); g.stroke(); }
    g.fillStyle = '#5E4A3C'; for (const sx of [-1, 1]) { G.둥근네모(g, x + sx * 28 * k - 5 * k, y - 25 * k, 10 * k, 50 * k, 5 * k); g.fill(); }
  }
  function 벨트그림(g, x, y, k) {   // 가슴벨트
    g.strokeStyle = '#3E6E9E'; g.lineWidth = 10 * k; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y + 6 * k, 25 * k, 14 * k, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(x - 20 * k, y - 2 * k); g.lineTo(x, y - 25 * k); g.lineTo(x + 20 * k, y - 2 * k); g.lineWidth = 6 * k; g.stroke();
    g.fillStyle = '#E8E2D8'; G.둥근네모(g, x - 9 * k, y + 12 * k, 18 * k, 14 * k, 3 * k); g.fill(); g.strokeStyle = '#7D868C'; g.lineWidth = 2; g.stroke();
  }
  const 도형 = [고리그림, 줄그림, 벨트그림];
  function 물건그림(g, n, x, y, 폭, 높) {   // 가운데(x, y), 폭 × 높 안에 꽉 차게
    const im = G.그림('완강기-' + 물건[n]); if (!im) return 도형[n](g, x, y - (n ? 0 : 높 * 0.2), 높 / 80);
    const k = Math.min(폭 / im.width, 높 / im.height); g.drawImage(im, x - im.width * k / 2, y - im.height * k / 2, im.width * k, im.height * k);
  }
  function 밧줄(g, 폭, 길) {   // 꼬인 줄: 노란 줄 위에 짙은 점선
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#E0A93F'; g.lineWidth = 폭; g.beginPath(); 길(); g.stroke();
    g.lineCap = 'butt'; g.strokeStyle = 'rgba(150,98,24,.55)'; g.lineWidth = 폭 * 0.8; g.setLineDash([폭 * 0.35, 폭 * 0.75]); g.beginPath(); 길(); g.stroke(); g.setLineDash([]);
  }
  function 찬벨트(g, x, y, h) {   // 그림이 없을 때만: 겨드랑이에 맨 벨트. (x, y) = 발끝, h = 키
    const u = h / 100, by = y - 51 * u;
    g.strokeStyle = '#3E6E9E'; g.lineWidth = 8 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 17 * u, by); g.quadraticCurveTo(x, by + 6 * u, x + 17 * u, by); g.stroke();
  }

  const def = {
    번호: 15, 이름: '완강기', 분야: '화재', 시간: 6, 검수필수: true,
    검수메모: '순서(걸고 → 던지고 → 조이고 → 내려가기)와 자세(벽 짚기, 팔을 위로 들지 않기)를 봐 주세요. 게임이 짧아서 지지대 흔들어 보기, 아래에 사람이 있는지 보기는 그림으로 나오지 않아요. 「계단으로 못 나갈 때」라는 상황도 맞는지 봐 주세요.',
    문구: {
      명령어: '내려가용!',
      상황: '불이 나서 계단으로 못 나가요',
      이렇게: ['고리를 지지대에 걸어 잠그고, 줄을 창밖으로 던지고, 벨트를 겨드랑이에 꽉 조여요.', '다리부터 나가 벽을 짚으며 내려가요. 팔을 위로 들면 벨트가 빠질 수 있어요.'],
      출처: '대한민국 정책브리핑',
      아차: {
        팔: '두 팔을 번쩍 들었어요. 벨트에서 몸이 빠질 수 있어요.',
        시간: '완강기를 다 쓰지 못했어요.'
      }
    },
    자리: s => ({ 물건: 물건.map((_, i) => 가운데(칸(s.순서.indexOf(i)))), 맞음: 가운데(고를(s.벽쪽)), 틀림: 가운데(고를(1 - s.벽쪽)) }),

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { if (s.나감 || s.틀림) return; const a = this.자리(s), [x, y] = s.단계 < 3 ? a.물건[s.단계] : a.맞음; return { 점: [x, y + G.H * 0.045], 늦게: s.단계 === 3 }; },
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => (s.나감 ? '벽을 짚으며 천천히 내려가요.' : ['먼저 고리를 지지대에 걸어 잠가요.', '고리를 걸었어요. 이제 줄을 창밖으로 던져요.', '벨트를 겨드랑이에 꽉 조여요.', '다리부터 나가요. 두 팔은 어떻게 할까용?'][s.단계]),
    방법: ['물건 세 개를 순서대로 눌러요.', '마지막에 맞는 자세를 골라요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [s.나감 ? 4 : s.단계, 4],
    준비(s) { s.t = 0; s.단계 = 0; s.순서 = [0, 1, 2].sort(() => Math.random() - 0.5); s.벽쪽 = Math.random() < 0.5 ? 0 : 1; s.건때 = [-9, -9, -9]; s.나감 = 0; s.틀림 = 0; s.아직 = 0; s.바뀜 = -1; },
    누름(s, p, 판) {
      if (s.나감 || s.틀림 || (s.단계 === 3 && s.t - s.바뀜 < 0.45)) return;   // 자세 단추가 막 나왔을 때 잘못 고르지 않게
      if (s.단계 === 3) {
        const i = [0, 1].find(k => G.안(고를(k), p)); if (i === undefined) return;
        if (i === s.벽쪽) { s.나감 = 0.001; G.소리('톡'); } else { s.틀림 = 0.001; G.소리('끼익'); }
        return;
      }
      const i = [0, 1, 2].find(k => G.안(칸(k), p)); if (i === undefined) return;
      const n = s.순서[i]; if (n < s.단계) return;
      if (n !== s.단계) { s.아직 = 1.2; G.소리('딸깍'); return; }
      s.건때[n] = G.때; s.단계++; s.바뀜 = s.t; s.아직 = 0; G.소리(n === 0 ? '핀' : n === 1 ? '쓱' : '톡');
    },
    키(s, k, 눌림, 판) {   // ← ↑ → 물건(왼쪽·가운데·오른쪽) · 자세는 ← →
      const i = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 }[k]; if (!눌림 || i === undefined) return;
      const [x, y] = 가운데(s.단계 === 3 ? 고를(i ? 1 : 0) : 칸(i)); this.누름(s, { x, y }, 판);
    },
    갱신(s, dt, 판) {
      s.t += dt; s.아직 = Math.max(0, s.아직 - dt);
      if (s.틀림 && (s.틀림 += dt) > 0.9) return 판.아차('팔');
      if (s.나감 && (s.나감 += dt) > 1.4) 판.성공();
    },

    그리기(s, g) {
      const W = G.W, H = G.H, t = G.때;
      if (s.나감 || s.틀림) return this.바깥(s, g);
      // 뒤: 벽 · 열린 창 · 마루
      const c = 창(), 방 = 방자리() && G.덮기(g, '완강기-방', [0.708, 0.43], [0.6, 0.4]);
      if (!방) {
        g.fillStyle = '#F1E6D8'; g.fillRect(0, 0, W, H); g.fillStyle = '#D9C3A5'; g.fillRect(0, H * 0.7, W, H * 0.3);
        g.fillStyle = '#CFE2EA'; g.fillRect(c.x, c.y, c.w, c.h); g.strokeStyle = '#C79B70'; g.lineWidth = 12; g.strokeRect(c.x, c.y, c.w, c.h);
      }
      const [hx, hy] = 걸곳(), 통높 = H * 0.125, 통밑 = hy + 통높 * 0.93;   // 통 = 고리에 매달린 속도 조절기
      if (s.단계 > 1) {   // 창밖으로 내려뜨린 줄
        const 던 = Math.min(1, (t - s.건때[1]) / 날기);
        g.save(); g.beginPath(); g.rect(c.x, 0, c.w, c.y + c.h); g.clip();
        밧줄(g, 7, () => { g.moveTo(hx + 7, 통밑 - 8); g.quadraticCurveTo(hx + W * 0.13, 통밑 + 4, hx + W * 0.13, 통밑 + (c.y + c.h - 통밑 + 9) * 던); });
        g.restore();
      }
      // 지지대: 벽에 박힌 기둥 + 창 쪽으로 뻗은 팔. 그림 속 쇠고리(0.885, 0.39)를 걸 곳에 맞춘다
      const 대 = G.그림('완강기-지지대'), 대폭 = W * 0.47;
      if (대) { const h = 대폭 * 대.height / 대.width; g.drawImage(대, hx - 대폭 * 0.885, hy - h * 0.39, 대폭, h); }
      else { g.strokeStyle = '#8D969C'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.15, H * 0.4); g.lineTo(W * 0.15, hy - 16); g.lineTo(hx, hy - 16); g.stroke(); }
      // 나: 창 앞에 서 있다. 벨트를 매면 벨트를 두 손으로 잡은 그림
      const nx = W * 0.33, ny = H * 0.775, nh = H * 0.36, 맸 = s.단계 > 2 && t - s.건때[2] >= 날기;
      if (맸) 밧줄(g, 7, () => { g.moveTo(hx - 5, 통밑 - 8); g.lineTo(nx, ny - nh * 0.6); });
      if (맸 && G.그림('나-벨트')) { G.그림자(g, nx, ny, nh * 0.22, nh * 0.07); G.세워(g, '나-벨트', nx, ny, nh); }
      else { G.사람(g, nx, ny, nh, { t }); if (맸) 찬벨트(g, nx, ny, nh); }
      // 물건: 아래 칸 또는 제자리. 날아가는 중이면 그 사이
      const 간곳 = [[hx, hy + 통높 * 0.45, W * 0.2, 통높], [c.x + c.w * 0.6, c.y + c.h * 0.8, W * 0.16, H * 0.07], [nx, ny - nh * 0.45, nh * 0.42, nh * 0.36]];
      const 칸속 = r => [r.x + r.w / 2, r.y + r.h * 0.4, r.w * 0.74, r.h * 0.6];
      if (!맸) for (let i = 0; i < 3; i++) { const r = 칸(i), n = s.순서[i], 함 = n < s.단계; G.단추(g, r, [], 함 ? '맞음' : s.아직 && n === s.단계 ? '할일' : ''); g.globalAlpha = 함 ? 0.3 : 1; 물건그림(g, n, ...칸속(r)); g.globalAlpha = 1; G.글씨(g, 물건[n], r.x + r.w / 2 + (함 ? 8 : 0), r.y + r.h * 0.84, 20); }
      for (let n = 0; n < s.단계; n++) {
        const p = Math.min(1, (t - s.건때[n]) / 날기), e = 1 - (1 - p) * (1 - p), a = 칸속(칸(s.순서.indexOf(n)));
        if (p >= 1 && n > 0) continue;   // 줄은 창밖으로, 벨트는 몸에(따로 그림)
        const [x, y, w, h] = a.map((v, i) => v + (간곳[n][i] - v) * e); 물건그림(g, n, x, y - Math.sin(p * Math.PI) * 40, w, h);
      }
      const 방금 = s.단계 > 0 ? t - s.건때[s.단계 - 1] : 9;
      if (방금 < 0.9) G.글씨(g, 외침[s.단계 - 1], W * 0.72, H * 0.665 - Math.min(1, 방금 / 0.2) * 6, 32, G.빨강);
      else if (s.아직) G.글씨(g, `「${물건[s.단계]}」 먼저예용`, W * 0.72, H * 0.665, 22);
      if (맸) for (const i of [0, 1]) G.단추(g, 고를(i), i === s.벽쪽 ? ['벽을 짚고', '내려가기'] : ['두 팔 번쩍', '내려가기'], '');
    },
    // 건물 바깥: 벽을 보고 천천히 내려간다. 창문이 위로 지나간다
    바깥(s, g) {
      const W = G.W, H = G.H, 틀 = !!s.틀림, d = 틀 ? s.틀림 * 20 : s.나감 * H * 0.42;
      const 벽 = G.그림('완강기-벽'), 층 = 벽 ? W * 벽.height / 벽.width : H * 0.46;
      g.fillStyle = '#EADBC6'; g.fillRect(0, 0, W, H);
      for (let y = -((d + 층 * 0.3) % 층); y < H; y += 층) {
        if (벽) g.drawImage(벽, 0, y, W, 층 + 1);
        else for (const x of [0.04, 0.72]) { g.fillStyle = '#C79B70'; G.둥근네모(g, W * x - 5, y + 45, W * 0.24 + 10, H * 0.19 + 10, 6); g.fill(); g.fillStyle = '#B9D6E2'; g.fillRect(W * x, y + 50, W * 0.24, H * 0.19); }
      }
      const x = W * 0.5 + Math.sin(G.때 * 2) * 3, h = H * 0.36, y = H * 0.76;
      밧줄(g, 5, () => { g.moveTo(x + 26, 0); g.lineTo(x + 28, H); });
      밧줄(g, 8, () => { g.moveTo(x, 0); g.lineTo(x, y - h * 0.6); });
      if (!G.세워(g, 틀 ? '나-팔번쩍' : '나-벽짚기', x, y, h)) {
        const u = h / 100; G.사람(g, x, y, h, { 뒤: true }); 찬벨트(g, x, y, h); g.lineCap = 'round'; g.strokeStyle = '#D6A63E'; g.lineWidth = 12 * u;
        for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(x + sx * 16 * u, y - 55 * u); g.lineTo(x + sx * (틀 ? 22 : 40) * u, y - (틀 ? 104 : 66) * u); g.stroke(); }
      }
      G.글씨(g, 틀 ? '팔을 들면 벨트가 빠져용!' : '벽을 짚으며 천천히', W / 2, H * 0.87, 23, 틀 ? '#B4301C' : undefined);
    }
  };
  G.미니게임(def);
})();
