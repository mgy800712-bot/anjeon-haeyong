/* 14 횡단보도 「멈춰용!」 — 학교 가는 길 네거리, 초록불. 킥보드에서 내리기(단추 고르기) → 왼쪽·오른쪽 살피기 → 하나·둘·셋 하는 동안 차가 멈춤 → 건너기
   길을 위에서 본 모습(길 터줘용의 차 그림을 옆으로 눕혀 씀). 가까운 찻길의 차는 왼쪽에서, 먼 찻길의 차는 오른쪽에서 온다(우측통행)
   「건너기」는 처음부터 보인다: 살피지 않았거나 차가 멈추기 전에 누르면 아차. 부딪히는 모습은 넣지 않고, 차가 먼저 멈춰 선다 */
(function () {
  'use strict';
  const G = window.게임;
  const 셈길이 = 3;   // 「3초 확인」 — 템포와 상관없이 늘 진짜 3초
  const 차들 = ['파랑', '노랑', '보라', '크림', '하늘'];
  const 고를 = i => ({ x: G.W * (0.05 + i * 0.46), y: G.H * 0.8, w: G.W * 0.44, h: G.H * 0.14 });
  const 살필 = i => ({ x: G.W * (0.05 + i * 0.46), y: G.H * 0.775, w: G.W * 0.44, h: G.H * 0.085 });
  const 건널 = () => ({ x: G.W * 0.05, y: G.H * 0.875, w: G.W * 0.9, h: G.H * 0.09 });
  const 가운데 = r => [r.x + r.w / 2, r.y + r.h / 2];
  const 길위 = 0.425, 길아래 = 0.65, 설곳 = 0.725, 다온곳 = 0.415;   // 화면 높이 비율
  const 살핌다 = s => s.봄[0] && s.봄[1];
  const 차멈춤 = s => s.셈 >= 셈길이;

  function 킥보드(g, x, y, h) {   // 뒤에서 본 모습: 발판 · 바퀴 · 기둥 · 손잡이. 발판 바닥이 (x, y)
    const u = h / 100;
    G.그림자(g, x, y, 17 * u, 6 * u);
    g.fillStyle = '#4B4540'; G.둥근네모(g, x - 4 * u, y - 13 * u, 8 * u, 14 * u, 4 * u); g.fill();
    g.strokeStyle = '#8D969C'; g.lineWidth = 5 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 14 * u); g.lineTo(x, y - 62 * u); g.stroke();
    g.fillStyle = '#E07B39'; G.둥근네모(g, x - 11 * u, y - 17 * u, 22 * u, 8 * u, 4 * u); g.fill();
    g.strokeStyle = '#4B4540'; g.lineWidth = 6 * u; g.beginPath(); g.moveTo(x - 17 * u, y - 62 * u); g.lineTo(x + 17 * u, y - 62 * u); g.stroke();
  }
  function 든손(g, x, y, h) {   // 차에 잘 보이게 번쩍 든 왼팔
    const u = h / 100;
    g.lineCap = 'round'; g.strokeStyle = '#D6A63E'; g.lineWidth = 13 * u; g.beginPath(); g.moveTo(x - 15 * u, y - 56 * u); g.lineTo(x - 27 * u, y - 92 * u); g.stroke();
    g.fillStyle = '#F2C9A6'; g.beginPath(); g.arc(x - 29 * u, y - 101 * u, 7.5 * u, 0, 7); g.fill();
  }
  function 나그림(g, 이름, x, y, h, 몸, 기울) {   // 나와 킥보드가 한 장인 그림. 몸 = 그림 폭에서 몸이 있는 자리(그 자리를 x에 맞춤). 그림이 없으면 false → 도형
    const im = G.그림(이름); if (!im) return false;
    const w = h * im.width / im.height;
    G.그림자(g, x + w * (0.5 - 몸), y - h * 0.03, w * 0.42, h * 0.05);
    g.save(); g.translate(x, y); g.rotate(기울); g.drawImage(im, -w * 몸, -h, w, h); g.restore(); return true;
  }
  function 차그림(g, 이름, x, y, 폭, 오른쪽) {   // 위에서 본 차. 그림은 앞이 위쪽이라 옆으로 눕힌다
    const im = G.그림('길차-' + 이름), 길이 = im ? 폭 * im.naturalHeight / im.naturalWidth : 폭 * 1.76;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(51,36,26,.18)'; G.둥근네모(g, -길이 / 2, -폭 / 2 + 5, 길이, 폭, 14); g.fill();
    g.rotate(오른쪽 ? Math.PI / 2 : -Math.PI / 2);
    if (im) g.drawImage(im, -폭 / 2, -길이 / 2, 폭, 길이);
    else { g.fillStyle = '#6E9CC7'; G.둥근네모(g, -폭 / 2, -길이 / 2, 폭, 길이, 16); g.fill(); g.fillStyle = '#3F4A55'; G.둥근네모(g, -폭 * 0.36, -길이 * 0.24, 폭 * 0.72, 길이 * 0.16, 6); g.fill(); }
    g.restore();
  }
  function 신호등(g, x, y, h) {   // 길 건너 보행 신호등: 초록불
    const u = h / 100;
    g.fillStyle = '#7D868C'; g.fillRect(x - 3 * u, y - 70 * u, 6 * u, 70 * u);
    g.fillStyle = '#3B3F42'; G.둥근네모(g, x - 17 * u, y - 128 * u, 34 * u, 62 * u, 7 * u); g.fill();
    g.fillStyle = '#6B2F2A'; g.beginPath(); g.arc(x, y - 112 * u, 11 * u, 0, 7); g.fill();
    G.빛(g, x, y - 82 * u, 34 * u, '70,220,130', 0.7);
    g.fillStyle = '#2FD07C'; g.beginPath(); g.arc(x, y - 82 * u, 12 * u, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 88 * u, 3 * u, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 84 * u); g.lineTo(x, y - 79 * u); g.lineTo(x - 4 * u, y - 74 * u); g.moveTo(x, y - 79 * u); g.lineTo(x + 4 * u, y - 74 * u); g.stroke();
  }

  const def = {
    번호: 14, 이름: '횡단보도', 분야: '교통', 시간: 6,
    문구: {
      명령어: '멈춰용!',
      상황: '킥보드를 타고 가는데 초록불이 켜졌어요',
      이렇게: ['초록불이어도 일단 멈추고, 이쪽저쪽 살피고, 3초 확인한 뒤 건너요.', '자전거와 킥보드는 내려서 끌고, 차에 잘 보이게 손을 들고 건너요.'],
      출처: '국토교통부',
      아차: {
        킥보드: '킥보드를 탄 채로 횡단보도를 건넜어요.',
        급함: '차가 멈췄는지 확인하지 않고 건넜어요.',
        시간: '길을 건너지 못했어요.'
      }
    },
    자리: s => ({ 내림: 가운데(고를(s.내림쪽)), 탐: 가운데(고를(1 - s.내림쪽)), 왼: 가운데(살필(0)), 오른: 가운데(살필(1)), 건너기: 가운데(건널()) }),

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) {
      const a = this.자리(s);
      if (s.틀림 || s.건넘) return;
      if (s.단계 === '내림') return { 점: [a.내림[0], a.내림[1] + G.H * 0.05], 늦게: true };
      if (!살핌다(s)) { const [x, y] = s.봄[0] ? a.오른 : a.왼; return { 점: [x, y + G.H * 0.02] }; }
      if (차멈춤(s)) return { 점: [a.건너기[0] + G.W * 0.3, a.건너기[1]], 옆: true };
    },
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => (s.건넘 ? '차에 잘 보이게 손을 들고 건너요.' : s.단계 === '내림' ? '초록불이에요. 킥보드를 어떻게 할까용?' : !살핌다(s) ? '일단 멈췄어요. 이쪽저쪽 살펴요.' : 차멈춤(s) ? '3초 확인했어요. 차가 멈췄으니 건너요.' : '초록불이어도 차가 멈추는지 3초 확인해요.'),
    방법: ['맞는 단추를 골라 킥보드에서 내려요.', '왼쪽과 오른쪽을 누르고, 차가 멈추면 「건너기」를 눌러요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [s.건넘 ? 4 : (s.단계 === '내림' ? 0 : 1) + (s.봄[0] ? 1 : 0) + (s.봄[1] ? 1 : 0), 4],
    준비(s) { s.t = 0; s.단계 = '내림'; s.내림쪽 = Math.random() < 0.5 ? 0 : 1; s.봄 = [false, false]; s.본때 = [-9, -9]; s.셈 = 0; s.건넘 = 0; s.틀림 = null; s.틀림t = 0; s.오른쪽 = Math.random() < 0.5; s.차 = 차들[Math.floor(Math.random() * 차들.length)]; s.바뀜 = -1; },
    누름(s, p, 판) {
      if (s.건넘 || s.틀림 || s.t - s.바뀜 < 0.45) return;   // 방금 바뀐 단추를 두 번 톡 해서 잘못 고르지 않게
      if (s.단계 === '내림') {
        const i = [0, 1].find(k => G.안(고를(k), p)); if (i === undefined) return;
        if (i !== s.내림쪽) { s.틀림 = '킥보드'; return; }
        s.단계 = '살핌'; s.바뀜 = s.t; G.소리('톡'); return;
      }
      const i = [0, 1].find(k => G.안(살필(k), p));
      if (i !== undefined) { if (!s.봄[i]) { s.봄[i] = true; s.본때[i] = G.때; G.소리('톡'); } return; }
      if (!G.안(건널(), p)) return;
      if (살핌다(s) && 차멈춤(s)) { s.건넘 = 0.001; G.소리('톡'); } else { s.틀림 = '급함'; G.소리('끼익'); }
    },
    키(s, k, 눌림, 판) {   // ← → 고르기·살피기 · ↑ 건너기
      if (!눌림) return;
      const r = k === 'ArrowUp' || k === ' ' ? (s.단계 === '살핌' ? 건널() : null) : { ArrowLeft: 0, ArrowRight: 1 }[k] === undefined ? null : (s.단계 === '내림' ? 고를 : 살필)({ ArrowLeft: 0, ArrowRight: 1 }[k]);
      if (r) { const [x, y] = 가운데(r); this.누름(s, { x, y }, 판); }
    },
    갱신(s, dt, 판) {
      s.t += dt;
      if (s.틀림) { if ((s.틀림t += dt) > 0.6) 판.아차(s.틀림); return; }
      if (s.건넘) { if ((s.건넘 += dt) > 1.1) 판.성공(); return; }
      if (s.단계 === '살핌' && s.셈 < 셈길이) { const 앞 = Math.floor(s.셈); s.셈 = Math.min(셈길이, s.셈 + dt); if (Math.floor(s.셈) > 앞) G.소리(차멈춤(s) ? '좋아' : '딸깍'); }
    },

    그리기(s, g) {
      const W = G.W, H = G.H, Y = k => H * k;
      // 뒤: 하늘 · 건너편 학교 건물과 잔디
      g.fillStyle = '#B5D2E4'; g.fillRect(0, 0, W, H);
      const 집 = G.그림('길집-낮');
      if (집) { const w = W * 1.16, h = w * 집.naturalHeight / 집.naturalWidth; g.drawImage(집, (W - w) / 2, Y(0.405) - h, w, h); }
      else { g.fillStyle = '#E9DCCB'; g.fillRect(W * 0.16, Y(0.16), W * 0.68, Y(0.22)); g.fillStyle = '#B0C3D2'; for (let i = 0; i < 8; i++) g.fillRect(W * (0.22 + (i % 4) * 0.15), Y(0.19 + (i >> 2) * 0.09), W * 0.09, Y(0.05)); g.fillStyle = '#A9B46A'; g.fillRect(0, Y(0.36), W, Y(0.05)); }
      // 길: 건너편 보도 · 찻길(두 차로) · 이쪽 보도
      g.fillStyle = '#E3D6C4'; g.fillRect(0, Y(0.4), W, Y(길위 - 0.4));
      g.fillStyle = '#C8B9A5'; g.fillRect(0, Y(길위) - 4, W, 5);
      g.fillStyle = '#8F8A86'; g.fillRect(0, Y(길위), W, Y(길아래 - 길위));
      const 중 = Y((길위 + 길아래) / 2);
      g.fillStyle = '#F0C64A'; for (const y of [-3, 2]) g.fillRect(0, 중 + y, W, 2.5);
      g.fillStyle = '#8F8A86'; g.fillRect(W * 0.31, Y(길위), W * 0.38, Y(길아래 - 길위));
      g.fillStyle = '#F6F3EC'; const 칸 = Y(길아래 - 길위) / 7; for (let i = 0; i < 7; i++) G.둥근네모(g, W * 0.33, Y(길위) + 칸 * (i + 0.22), W * 0.34, 칸 * 0.56, 2), g.fill();
      for (const [x, y] of [[0.285, 길위 + (길아래 - 길위) / 2], [0.7, 길위]]) g.fillRect(W * x, Y(y) + 4, 5, Y(길아래 - 길위) / 2 - 8);   // 정지선
      g.fillStyle = '#EADFCF'; g.fillRect(0, Y(길아래), W, H); g.fillStyle = '#C8B9A5'; g.fillRect(0, Y(길아래), W, 6);
      g.strokeStyle = 'rgba(94,74,60,.12)'; g.lineWidth = 1.5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(W * i / 6, Y(길아래) + 6); g.lineTo(W * (i / 6 + (i / 6 - 0.5) * 0.25), H); g.stroke(); }
      g.fillStyle = '#F0C64A'; for (let i = 0; i < 9; i++) { G.둥근네모(g, W * (0.33 + i * 0.038), Y(길아래) + 9, W * 0.03, 9, 2); g.fill(); }   // 점자블록
      신호등(g, W * 0.79, Y(길위) - 2, H * 0.105);

      // 차: 3초 동안 천천히 다가와 정지선 앞에 멈춘다
      const 폭 = Y(길아래 - 길위) * 0.4, 긴 = 폭 * 1.76, k = Math.min(1, s.셈 / 셈길이), e = 1 - (1 - k) * (1 - k);
      const 시작 = s.오른쪽 ? W + 긴 * 0.32 : -긴 * 0.32, 끝 = s.오른쪽 ? W * 0.72 + 긴 / 2 : W * 0.275 - 긴 / 2, 차x = 시작 + (끝 - 시작) * e, 차y = Y(길위 + (길아래 - 길위) * (s.오른쪽 ? 0.25 : 0.75));
      // 살피는 빛: 본 쪽 찻길이 밝아진다
      [0, 1].forEach(i => { const p = G.때 - s.본때[i]; if (p < 1.2) { const x = W * i, 진 = 0.5 * (1 - p / 1.2); const 빛 = g.createLinearGradient(W / 2, 0, x, 0); 빛.addColorStop(0, 'rgba(255,236,150,0)'); 빛.addColorStop(1, `rgba(255,236,150,${진})`); g.fillStyle = 빛; g.fillRect(i ? W / 2 : 0, Y(길위), W / 2, Y(길아래 - 길위)); } });
      차그림(g, s.차, 차x, 차y, 폭, !s.오른쪽);
      if (s.단계 === '살핌' && !s.건넘) [0, 1].forEach(i => {   // 본 쪽: 차가 오는지 · 멈췄는지
        if (!s.봄[i]) return; const 차쪽 = i === (s.오른쪽 ? 1 : 0);
        G.글씨(g, 차쪽 ? (차멈춤(s) ? '멈췄어요' : '차가 와요') : '차 없음', W * (i ? 0.85 : 0.15), 차쪽 ? 차y + (i ? -1 : 1) * 폭 * 0.86 : Y(길위 + (길아래 - 길위) * (i ? 0.25 : 0.75)), 18, 차쪽 && !차멈춤(s) ? '#B4301C' : '#1B6E3E');
      });

      // 나: 킥보드를 타고 있거나, 내려서 끌고 간다
      const 걷 = Math.min(1, s.건넘 / 1.0), 앞 = s.틀림 ? Math.min(1, s.틀림t / 0.5) * 0.18 : 걷, 발 = Y(설곳 + (다온곳 - 설곳) * 앞), 키 = H * (0.2 - 0.065 * 앞), 탐 = s.단계 === '내림';
      const 볼쪽 = [0, 1].find(i => G.때 - s.본때[i] < 0.7), 기울 = 볼쪽 === undefined ? 0 : 볼쪽 ? 0.09 : -0.09;
      const 걷는중 = !탐 && (s.건넘 || s.틀림), 튐 = 걷는중 ? Math.abs(Math.sin(G.때 * 10)) * 키 * 0.04 : 0;
      if (나그림(g, 탐 ? '나-킥보드' : s.건넘 ? '나-끌며손' : '나-끌기', W * 0.5, 발 - 튐, 키 * 1.12, !탐 && s.건넘 ? 0.5 : 0.385, 기울)) { /* 그림 한 장으로 끝 */ }
      else if (탐) { 킥보드(g, W * 0.5, 발, 키); G.세워(g, '나-뒤', W * 0.5, 발 - 키 * 0.13, 키) || G.사람(g, W * 0.5, 발 - 키 * 0.13, 키, { 뒤: true }); }
      else {
        킥보드(g, W * 0.5 + 키 * 0.3, 발, 키);
        G.사람(g, W * 0.5, 발, 키, { 뒤: true, t: G.때, 튐: !!(s.건넘 || s.틀림), 뒤집기: 볼쪽 === 0, 기울 });
        if (s.건넘) 든손(g, W * 0.5, 발, 키);
      }
      if (s.단계 === '살핌' && !s.건넘 && !s.틀림) {   // 하나 · 둘 · 셋
        const n = Math.min(3, Math.floor(s.셈) + (차멈춤(s) ? 0 : 1)), 말 = ['하나', '둘', '셋'];
        [0, 1, 2].forEach(i => { const x = W * (0.4 + (i - 1) * 0.17), y = Y(0.355), 켬 = i < n, r = Math.min(27, W * 0.07); g.fillStyle = 켬 ? '#1B8A4B' : 'rgba(255,255,255,.88)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.fillStyle = 켬 ? '#fff' : '#9C8470'; g.font = '800 18px system-ui, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(말[i], x, y + 1); });
      }

      // 단추
      if (탐) {
        const 글 = i => (i === s.내림쪽 ? ['내려서', '끌고 가기'] : ['킥보드', '타고 가기']);
        for (const i of [0, 1]) G.단추(g, 고를(i), 글(i), s.틀림 && i !== s.내림쪽 ? '틀림' : '');
      } else if (!s.건넘) {
        for (const i of [0, 1]) G.단추(g, 살필(i), [i ? '오른쪽 보기' : '왼쪽 보기'], s.봄[i] ? '맞음' : '');
        G.단추(g, 건널(), ['건너기'], s.틀림 ? '틀림' : 살핌다(s) && 차멈춤(s) ? '할일' : '');
      } else G.글씨(g, '손을 들고 건너요!', W / 2, Y(0.85), 23);
    }
  };
  G.미니게임(def);
})();
