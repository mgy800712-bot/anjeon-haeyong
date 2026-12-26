/* 12 블랙아이스 「줄여용!」 — 운전 화면(원근 도로: 「퇴근까지 살아남기」처럼 먼 곳일수록 작고 지평선으로 모인다)
   차는 저절로 달린다. 할 일은 하나: 반짝이는 다리(살얼음) 앞에서 「속도 줄이기」를 톡 → 차가 알아서 절반 아래로 부드럽게 줄인다
   얼음 위에서 다시 누르면 아차(급제동). 다리를 지나면 다시 저절로 달린다(시민이 폰으로 해 보니 페달 조절은 무엇을 하는지 몰랐다)
   판은 손대기 전에도 움직인다(저절로). 제한시간이 줄면 차도 그만큼 빨리 달린다(길 길이는 그대로)
   아차: 줄이지 않고 빙판 진입 / 빙판 위 급제동 */
(function () {
  'use strict';
  const G = window.게임;
  const 길이 = 60, 얼음 = [46, 56], 최고 = 18,   // 시작하자마자 줄여도(가장 느림) 시간 안에 다 건너는 길이
    절반 = 0.5;
  const 가속 = 0.55, 제동 = 0.8, 천천 = 0.42, 순항 = 0.75, 미리 = 40;   // 미리: 얼음 앞 이 거리부터 「줄이기」 안내
  const CAM = 7;
  const 지평 = () => G.H * 0.3, 바닥 = () => G.H * 0.98;
  const 원근 = z => CAM / (CAM + Math.max(0, z));
  const 화면y = z => 지평() + (바닥() - 지평()) * 원근(z);
  const 반폭 = z => G.W * 0.48 * 원근(z);
  const 브레이크 = () => [G.W * 0.5, G.H * 0.87];
  const 단추반 = () => Math.max(52, G.W * 0.17);

  const def = {
    번호: 12, 이름: '블랙아이스', 분야: '겨울', 시간: 6, 저절로: true,
    문구: {
      명령어: '줄여용!',
      상황: '겨울 아침, 다리를 건너요',
      이렇게: ['다리 위 · 그늘진 길 · 터널 출입구는 살얼음을 조심해요.', '길이 얼면 최고 속도의 절반으로 줄이고, 앞차와 거리를 넓혀요. 급제동 · 급핸들은 하지 않아요.'],
      출처: '도로교통법 시행규칙 제19조',
      아차: {
        속도: '빙판길에 빠른 속도로 들어갔어요.',
        급제동: '빙판 위에서 브레이크를 밟았어요.',
        시간: '다리를 다 건너지 못했어요.'
      }
    },
    길이, 얼음, 절반, 미리,
    자리: () => ({ 브레이크: 브레이크() }),

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { const 앞 = 얼음[0] - s.d; if (앞 > 0 && 앞 < 미리 && !s.줄임) { const [x, y] = 브레이크(); return { 점: [x, y + 단추반() * 0.75] }; } },   // 글씨를 가리지 않게 아래쪽
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => (s.d > 얼음[0] ? '길이 얼면 급제동 · 급핸들은 하지 않아요.' : s.줄임 ? '길이 얼면 최고 속도의 절반으로 줄여요.' : '다리 위 · 그늘진 길 · 터널 출입구는 살얼음을 조심해요.'),
    방법: ['차는 저절로 달려요.', '반짝이는 길이 보이면 「속도 줄이기」를 한 번만 톡 눌러요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [(s.줄임 ? 1 : 0) + (s.d >= 얼음[1] ? 1 : 0), 2],
    효과(s, dt) {   // 배기 김
      if (G.가끔(dt, 8 * s.v)) G.알갱이({ x: G.W * 0.41, y: G.H * 0.795, vx: -14, vy: 16, 크기: 5, 삶: 0.6, 모양: '연기', 색: '#fff', 진하기: 0.6 });
    },
    준비(s) { s.t = 0; s.d = 0; s.v = 순항; s.줄임 = false; },
    톡(s, 판) {
      if (s.d > 얼음[0] && s.d < 얼음[1]) { s.미끄 = G.때; G.소리('끼익'); return 판.아차('급제동'); }   // 얼음 위에서 브레이크
      if (s.d < 얼음[0]) { s.줄임 = true; G.소리('톡'); }
    },
    누름(s, p, 판) { if (G.거리([p.x, p.y], 브레이크()) < 단추반() * 1.4) this.톡(s, 판); },
    키(s, k, 눌림, 판) { if (눌림 && (k === 'ArrowDown' || k === ' ' || k === 'Enter')) this.톡(s, 판); },   // ↓ · 스페이스 · 엔터
    갱신(s, dt, 판) {
      const 빠르기 = this.시간 * G.템포.도전 / (판.시간 || this.시간 * G.템포.도전), d = dt * 빠르기;   // 도전 첫 판 빠르기 기준 · 제한시간이 짧아지면 차도 빨라진다
      s.t += dt;
      const 목표 = s.줄임 && s.d < 얼음[1] ? 천천 : 순항;   // 줄이기를 누르면 다리를 다 건널 때까지 절반 아래로
      s.v = s.v > 목표 ? Math.max(목표, s.v - 제동 * d) : Math.min(목표, s.v + 가속 * d);
      s.d += s.v * 최고 * d;
      if (s.d > 얼음[0] && !s.줄임) { s.미끄 = G.때; G.소리('끼익'); return 판.아차('속도'); }   // 줄이는 중에 들어간 건 봐줌
      if (s.d >= 길이) 판.성공();
    },

    그리기(s, g) {
      const W = G.W, H = G.H, t = s.t, hz = 지평();
      if (!G.덮기(g, '겨울하늘', [0.5, 0.6], [0.5, 0.3])) {   // 받은 그림: 지평선(그림 높이 0.6)을 화면 지평선에
      const 하늘 = g.createLinearGradient(0, 0, 0, hz); 하늘.addColorStop(0, '#C9D6E2'); 하늘.addColorStop(1, '#EDE6DD');
      g.fillStyle = 하늘; g.fillRect(0, 0, W, hz);
      g.fillStyle = '#B7BFC6'; for (const [x, r] of [[0.15, 0.2], [0.5, 0.14], [0.85, 0.22]]) { g.beginPath(); g.arc(W * x, hz, W * r, Math.PI, 0); g.fill(); }   // 먼 산
      g.fillStyle = '#F3F5F7'; g.fillRect(0, hz, W, H - hz);   // 눈 덮인 들
      }
      const 길 = (z0, z1, 색) => { const a = 화면y(z0), b = 화면y(z1); g.fillStyle = 색; g.beginPath(); g.moveTo(W / 2 - 반폭(z0), a); g.lineTo(W / 2 + 반폭(z0), a); g.lineTo(W / 2 + 반폭(z1), b); g.lineTo(W / 2 - 반폭(z1), b); g.fill(); };
      길(0, 400, '#77726D');
      // 다리: 얼음 구간 양옆 난간(기둥)
      const z0 = 얼음[0] - 3 - s.d, z1 = 얼음[1] + 3 - s.d;
      if (z1 > 0 && z0 < 200) {
        길(Math.max(0, 얼음[0] - s.d), Math.max(0, 얼음[1] - s.d), 'rgba(196,226,244,.92)');   // 살얼음(반짝이는 길)
        for (let k = 0; k < 6; k++) {
          const z = 얼음[0] + 1 + k * 1.6 - s.d; if (z <= 0.5) continue;
          const y = 화면y(z), r = 2 + 3 * 원근(z) * (0.6 + 0.4 * Math.sin(t * 2 + k)), x = W / 2 + (k % 2 ? 0.4 : -0.35) * 반폭(z);
          g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - r * 2, y); g.lineTo(x + r * 2, y); g.moveTo(x, y - r * 2); g.lineTo(x, y + r * 2); g.stroke();
        }
        for (let z = Math.max(0.5, z0); z < z1; z += 2.4) {
          const y = 화면y(z), h = 26 * 원근(z) * 4;
          g.strokeStyle = '#9C8470'; g.lineWidth = Math.max(1.5, 6 * 원근(z));
          for (const sx of [-1, 1]) { const x = W / 2 + sx * (반폭(z) + 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); }
        }
        for (const sx of [-1, 1]) {   // 난간 윗줄
          g.strokeStyle = '#8A7562'; g.lineWidth = 3; g.beginPath();
          for (let z = Math.max(0.5, z0); z < z1; z += 1) { const y = 화면y(z) - 26 * 원근(z) * 4, x = W / 2 + sx * (반폭(z) + 4); if (z === Math.max(0.5, z0)) g.moveTo(x, y); else g.lineTo(x, y); }
          g.stroke();
        }
      }
      // 차선(점선)이 다가온다
      g.fillStyle = '#F4F1EC';
      for (let k = Math.floor(s.d / 6); k < s.d / 6 + 40; k++) {
        const a = k * 6 - s.d, b = a + 2.6; if (b <= 0) continue;
        const ya = 화면y(Math.max(0, a)), yb = 화면y(b), wa = Math.max(1, 5 * 원근(Math.max(0, a))), wb = Math.max(1, 5 * 원근(b));
        g.beginPath(); g.moveTo(W / 2 - wa, ya); g.lineTo(W / 2 + wa, ya); g.lineTo(W / 2 + wb, yb); g.lineTo(W / 2 - wb, yb); g.fill();
      }
      if (!G.가벼움) for (let i = 0; i < 26; i++) {   // 앞에서 날아오는 눈: 지평선 가운데에서 바깥으로. 빠를수록 길게 늘어진다
        const p = ((s.d * 0.035 + t * 0.12 + i * 0.618) % 1) ** 2, w = i * 2.4, x = W / 2, y = hz, a = W * 0.05 + p * H * 0.75, b = a + (4 + 46 * s.v * s.v) * p;
        g.strokeStyle = `rgba(255,255,255,${0.9 * Math.min(1, p * 5)})`; g.lineWidth = 1 + 3 * p; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x + Math.cos(w) * a, y + Math.sin(w) * a); g.lineTo(x + Math.cos(w) * b, y + Math.sin(w) * b); g.stroke();
      }
      // 내 차(뒤에서 본 모습)
      const cx = W / 2, cy = H * 0.74, cw = W * 0.36, ch = H * 0.12;
      G.그림자(g, cx, cy + ch * 0.5, cw * 0.55, ch * 0.12);
      g.save();
      if (s.미끄 !== undefined) {   // 미끄러짐: 바퀴 자국을 남기며 차가 옆으로 돈다
        const k = Math.min(1, (G.때 - s.미끄) / 0.35);
        g.strokeStyle = 'rgba(70,64,60,.55)'; g.lineWidth = 7; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * cw * 0.32, H); g.quadraticCurveTo(cx + sx * cw * 0.32, cy + ch, cx + sx * cw * 0.32 + k * W * 0.08, cy + ch * 0.4); g.stroke(); }
        g.translate(cx + k * W * 0.08, cy); g.rotate(0.28 * k); g.translate(-cx, -cy);
      }
      const 차 = G.그림('내차-뒤');
      if (차) {   // 그림 + 브레이크를 밟으면 뒷등이 밝아짐(뒷등: 그림 가로 0.13·0.87, 세로 0.57)
        const w = cw * 1.15, h = w * 차.naturalHeight / 차.naturalWidth, top = cy + ch * 0.58 - h;
        g.drawImage(차, cx - w / 2, top, w, h);
        if (s.줄임 && s.v > 천천 + 0.02) for (const fx of [0.13, 0.87]) {
          const x = cx - w / 2 + w * fx, y = top + h * 0.57, 빛 = g.createRadialGradient(x, y, 0, x, y, w * 0.13);
          빛.addColorStop(0, 'rgba(255,120,90,.95)'); 빛.addColorStop(1, 'rgba(255,90,60,0)'); g.fillStyle = 빛; g.beginPath(); g.arc(x, y, w * 0.13, 0, 7); g.fill();
        }
      } else {
      g.fillStyle = '#5F7FA3'; G.둥근네모(g, cx - cw / 2, cy - ch * 0.4, cw, ch * 0.85, 14); g.fill();
      g.fillStyle = '#4A6789'; G.둥근네모(g, cx - cw * 0.38, cy - ch * 0.85, cw * 0.76, ch * 0.5, 14); g.fill();
      g.fillStyle = '#C9D6E2'; G.둥근네모(g, cx - cw * 0.32, cy - ch * 0.78, cw * 0.64, ch * 0.34, 10); g.fill();
      g.fillStyle = s.줄임 && s.v > 천천 + 0.02 ? '#E0533F' : '#9E3A2C'; for (const sx of [-1, 1]) { G.둥근네모(g, cx + sx * cw * 0.36 - cw * 0.08, cy - ch * 0.2, cw * 0.16, ch * 0.16, 5); g.fill(); }
      g.fillStyle = '#3F3934'; for (const sx of [-1, 1]) { G.둥근네모(g, cx + sx * cw * 0.32 - cw * 0.09, cy + ch * 0.38, cw * 0.18, ch * 0.16, 5); g.fill(); }
      }
      g.restore();
      // 속도 막대(절반 선)
      const bx = W * 0.2, by = Math.max(164, H * 0.2), bw = W * 0.6;
      g.fillStyle = 'rgba(255,255,255,.9)'; G.둥근네모(g, bx - 6, by - 8, bw + 12, 30, 12); g.fill();
      g.fillStyle = s.v > 절반 ? '#A9482F' : '#2E7D5B'; G.둥근네모(g, bx, by, bw * s.v, 14, 7); g.fill();
      g.strokeStyle = '#33241A'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + bw * 절반, by - 6); g.lineTo(bx + bw * 절반, by + 20); g.stroke();
      G.글씨(g, '절반', bx + bw * 절반, by + 34, 18);
      // 페달 단추
      const [rx, ry] = 브레이크(), r = 단추반();
      g.fillStyle = s.줄임 ? '#E8F1EC' : 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(rx, ry, r, 0, 7); g.fill(); g.strokeStyle = s.줄임 ? '#2E7D5B' : '#9C8470'; g.lineWidth = 3; g.stroke();
      if (this.힌트(s)) G.여기(g, rx, ry, r + 2);   // 지금 누를 때
      G.글씨(g, '속도', rx, ry - 11, 18); G.글씨(g, '줄이기', rx, ry + 11, 18);
      const 앞 = 얼음[0] - s.d, 위 = 앞 <= 0 && s.d < 얼음[1];
      if (s.미끄 !== undefined) G.글씨(g, '미끄러져용!', W / 2, H * 0.5, 26);
      else if (위) G.글씨(g, '얼음 위! 브레이크 밟지 말고 그대로', W / 2, H * 0.56, 20);
      else if (앞 > 0 && s.줄임) G.글씨(g, '좋아요! 천천히 다리를 건너요', W / 2, H * 0.56, 20);
      else if (앞 > 0 && 앞 < 미리) G.글씨(g, '반짝이는 길은 꽁꽁 언 길! 지금 톡', W / 2, H * 0.56, 20);
      else if (앞 >= 미리) G.글씨(g, '앞에 다리가 있어요', W / 2, H * 0.56, 20);
      if (G.선보기) { g.setLineDash([6, 4]); g.strokeStyle = '#A9482F'; g.lineWidth = 2; for (const z of 얼음) { const zz = z - s.d; if (zz > 0) { const y = 화면y(zz); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } } g.setLineDash([]); }
    }
  };
  G.미니게임(def);
})();
