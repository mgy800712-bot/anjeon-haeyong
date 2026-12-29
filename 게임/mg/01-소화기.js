/* 1 소화기 「꺼용!」 — 안전핀을 끌어 뽑고 → 손잡이를 누른 채 불의 아래쪽을 좌우로 쓸기
   손 동작형 가까이 보기: 뒤(부엌 벽) · 가운데(불) · 앞(소화기) 세 층이 겨눈 곳을 따라 서로 다르게 밀려 깊이가 느껴진다.
   아차: 핀을 안 뽑고 손잡이를 누름 / 불꽃 윗부분·연기에 뿌림 / 시간 안에 못 끔 */
(function () {
  'use strict';
  const G = window.게임;
  const 핀비 = [0.7, 0.64], 노즐비 = [0.42, 0.86];   // 화면 비율 자리

  // 받은 그림(img/부엌-가까이): 가스레인지·냄비 (0.42, 0.41)을 화면 (0.5, 0.5)에 → 불도 그 높이
  const 부엌 = [[0.42, 0.41], [0.5, 0.5]];
  const 불판 = () => ({ x: G.W * 0.5, y: G.H * (G.그림있음('부엌-가까이') ? 0.5 : 0.56), 간: G.W * 0.15, 폭: G.W * 0.14, 높: G.H * 0.17 });
  const 핀 = () => [G.W * 핀비[0], G.H * 핀비[1]];
  const 노즐 = () => [G.W * 노즐비[0], G.H * 노즐비[1]];

  function 뽑기(s) { s.핀 = true; s.당김 = null; s.날림 = 0.001; G.소리('핀'); }

  function 불꽃(g, x, y, w, h, t) {
    const 흔 = Math.sin(t * 6) * w * 0.1, hh = h * (0.93 + 0.07 * Math.sin(t * 7.3));
    const 모양 = (ww, hgt, 색) => {
      g.fillStyle = 색; g.beginPath(); g.moveTo(x - ww / 2, y);
      g.quadraticCurveTo(x - ww * 0.55, y - hgt * 0.55, x + 흔, y - hgt);
      g.quadraticCurveTo(x + ww * 0.55, y - hgt * 0.55, x + ww / 2, y);
      g.quadraticCurveTo(x, y + ww * 0.18, x - ww / 2, y); g.fill();
    };
    모양(w, hh, '#EE8A4F'); 모양(w * 0.62, hh * 0.62, '#F6C35E'); 모양(w * 0.3, hh * 0.3, '#FBE7A4');
  }

  const def = {
    번호: 1, 이름: '소화기', 분야: '화재', 시간: 6,
    검수메모: '배경이 부엌이고 프라이팬 옆에서 불이 나요. 식용유 불로 보일 수 있는데, 일반 소화기로 끄는 장면을 써도 될까요? 불이 난 물건이나 장소를 바꿔야 할까요? 또 v0.8.3에서 「바람은 등져요」를 「집 안에서는 문을, 밖에서는 바람을 등져요」로 고쳤어요.',
    문구: {
      명령어: '꺼용!',
      상황: '부엌에 작은 불이 났어요',
      이렇게: ['안전핀을 뽑고, 노즐을 불 쪽으로 향해요.', '손잡이를 꽉 쥐고 불 아래쪽을 빗자루로 쓸듯이 뿌려요. 집 안에서는 문을, 밖에서는 바람을 등져요.'],
      출처: '소방청',
      아차: {
        핀: '안전핀을 안 뽑아서 소화기가 나오지 않았어요.',
        위: '불꽃 윗부분과 연기에 뿌렸어요.',
        시간: '머뭇거리다 불을 끄지 못했어요.'
      }
    },
    자리: s => ({ 핀: 핀(), 불: s.불.map(c => [불판().x + c.i * 불판().간, 불판().y - 4, c.hp]) }),

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { const a = this.자리(s), 안 = x => Math.max(24, Math.min(G.W - 24, x)); if (!s.핀) return { 점: a.핀, 끌어: [a.핀[0] - 100, a.핀[1] - 40] }; const 남 = a.불.filter(c => c[2] > 0); return 남.length ? { 점: [안(남[0][0] - 40), 남[0][1]], 끌어: [안(남[남.length - 1][0] + 40), 남[0][1]], 왕복: true } : null; },
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => (!s.핀 ? '먼저 안전핀을 뽑아요.' : '손잡이를 꽉 쥐고, 불 아래쪽을 빗자루로 쓸듯이 뿌려요.'),
    방법: ['소화기 고리(안전핀)를 손가락으로 끌어 뽑아요.', '불 아래쪽을 꾹 누른 채 좌우로 움직여요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [s.핀 ? 1 + s.불.filter(c => c.hp <= 0).length : 0, 4],
    효과(s, dt) {   // 불티 · 꺼진 자리의 흰 김 · 약제 구름
      const f = 불판(), 이리 = n => (Math.random() - 0.5) * n;
      for (const c of s.불) {
        const x = f.x + c.i * f.간;
        if (c.hp > 0) { if (G.가끔(dt, 5 * c.hp)) G.알갱이({ x: x + 이리(f.폭), y: f.y - f.높 * 0.5 * c.hp, vx: 이리(40), vy: -G.H * 0.14, 크기: 1.6 + Math.random() * 1.8, 삶: 1.1, 색: '#FFB347' }); }
        else if (!c.김) { c.김 = true; for (let i = 0; i < 9; i++) G.알갱이({ x: x + 이리(f.폭), y: f.y - 10, vx: 이리(30), vy: -50 - Math.random() * 50, 크기: 12, 삶: 1.2, 모양: '연기', 색: '#fff', 진하기: 0.55 }); }
      }
      if (s.뿌림 && s.겨눔) {
        if (G.가끔(dt, 26)) G.알갱이({ x: s.겨눔[0] + 이리(30), y: s.겨눔[1] + 이리(16), vx: 이리(120), vy: -20 - Math.random() * 40, 크기: 11, 삶: 0.7, 모양: '연기', 색: '#fff', 진하기: 0.6 });
        if (G.가끔(dt, 6)) G.소리('치익');
      }
    },
    준비(s) {
      s.t = 0; s.핀 = false; s.당김 = null; s.날림 = 0; s.뿌림 = false; s.헛 = -1; s.위 = 0;
      s.겨눔 = null; s.키 = {}; s.가루 = [];
      s.불 = [-1, 0, 1].map(i => ({ i, hp: 1 }));
    },

    누름(s, p) {
      const [px, py] = 핀();
      if (!s.핀 && Math.hypot(p.x - px, p.y - py) < Math.max(52, G.W * 0.15)) { s.당김 = [p.x, p.y, p.x, p.y]; return; }
      if (!s.핀) { const f = 불판(); if (Math.abs(p.x - f.x) < f.간 * 2 && p.y < f.y + G.H * 0.05 && p.y > f.y - f.높 * 1.2) s.헛 = 0; return; }   // 핀을 안 뽑고 불에 대고 뿌리려 함 → 잠깐 뒤 아차(다른 곳은 벌하지 않음)
      s.뿌림 = true; s.겨눔 = [p.x, p.y];
    },
    끌기(s, p) {
      if (s.당김) {
        s.당김[2] = p.x; s.당김[3] = p.y;
        if (Math.hypot(p.x - s.당김[0], p.y - s.당김[1]) > Math.max(56, G.W * 0.15)) 뽑기(s);
        return;
      }
      if (s.뿌림) s.겨눔 = [p.x, p.y];
    },
    뗌(s) { s.당김 = null; s.뿌림 = false; s.헛 = -1; },
    키(s, k, 눌림) {   // 스페이스: 처음엔 핀 뽑기, 그다음엔 누르는 동안 뿌리기. 화살표: 겨누기
      if (k === ' ' || k === 'Enter') {
        if (눌림 && !s.핀) return 뽑기(s);
        s.뿌림 = 눌림 && s.핀;
        if (s.뿌림 && !s.겨눔) { const f = 불판(); s.겨눔 = [f.x - f.간, f.y - 6]; }
        return;
      }
      s.키[k] = 눌림;
    },

    갱신(s, dt, 판) {
      s.t += dt;
      if (s.날림) s.날림 += dt;
      if (s.헛 >= 0 && (s.헛 += dt) > 0.35) return 판.아차('핀');
      const K = s.키, sp = G.W * 0.8 * dt;
      if (K.ArrowLeft || K.ArrowRight || K.ArrowUp || K.ArrowDown) {
        const f = 불판(); s.겨눔 = s.겨눔 || [f.x, f.y - 6];
        s.겨눔[0] += ((K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)) * sp;
        s.겨눔[1] += ((K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0)) * sp;
      }
      const f = 불판();
      if (s.뿌림 && s.겨눔) {
        const [ax, ay] = s.겨눔, [nx, ny] = 노즐();
        for (let i = 0; i < 3 && s.가루.length < 90; i++) {   // 소화 약제 가루
          const a = Math.atan2(ay - ny, ax - nx) + (Math.random() - 0.5) * 0.35, v = G.W * (1.3 + Math.random() * 0.5);
          s.가루.push({ x: nx, y: ny, vx: Math.cos(a) * v, vy: Math.sin(a) * v, 삶: 0.45 });
        }
        let 맞음 = false;
        for (const c of s.불) {
          if (c.hp <= 0) continue;
          const cx = f.x + c.i * f.간, h = f.높 * (0.35 + 0.65 * c.hp);
          if (Math.abs(ax - cx) < f.폭 * 0.65 && ay > f.y - h * 0.45 && ay < f.y + G.H * 0.05) { c.hp -= dt * 1.5; 맞음 = true; }
        }
        if (!맞음 && ay < f.y - f.높 * 0.6 && Math.abs(ax - f.x) < f.간 * 2.2) { if ((s.위 += dt) > 1) return 판.아차('위'); }
        else s.위 = 0;
      } else {
        for (const c of s.불) if (c.hp > 0) c.hp = Math.min(1, c.hp + dt * 0.06);   // 안 뿌리면 조금씩 다시 커진다
      }
      for (const d of s.가루) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += G.H * 0.2 * dt; d.삶 -= dt; }
      s.가루 = s.가루.filter(d => d.삶 > 0);
      if (s.불.every(c => c.hp <= 0)) 판.성공();
    },

    그리기(s, g) {
      const W = G.W, H = G.H, t = G.때, f = 불판(), a = s.겨눔 || [f.x, f.y];
      const dx = (a[0] - W / 2) / W, dy = (a[1] - H * 0.6) / H;
      const 층 = (깊, fn) => { if (G.가벼움) 깊 = 0; g.save(); g.translate(-dx * W * 깊, -dy * H * 깊); fn(); g.restore(); };

      const 그림 = G.그림('부엌-가까이');
      층(0.03, () => {   // 뒤: 부엌 벽 · 창문 · 찬장 · 조리대
        if (G.덮기(g, '부엌-가까이', ...부엌)) return;
        g.fillStyle = '#F3DFC6'; g.fillRect(-30, -30, W + 60, H * 0.62 + 30);
        g.strokeStyle = 'rgba(156,132,112,.16)'; g.lineWidth = 1;
        for (let x = -30; x < W + 30; x += W * 0.1) { g.beginPath(); g.moveTo(x, H * 0.36); g.lineTo(x, H * 0.62); g.stroke(); }
        for (let y = H * 0.36; y < H * 0.62; y += W * 0.1) { g.beginPath(); g.moveTo(-30, y); g.lineTo(W + 30, y); g.stroke(); }
        g.fillStyle = '#B0C3D2'; G.둥근네모(g, W * 0.08, H * 0.12, W * 0.3, H * 0.18, 12); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke();
        g.fillStyle = '#E8B98F'; G.둥근네모(g, W * 0.52, H * 0.1, W * 0.44, H * 0.15, 10); g.fill();
        g.strokeStyle = 'rgba(126,80,50,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * 0.74, H * 0.1); g.lineTo(W * 0.74, H * 0.25); g.stroke();
        g.fillStyle = '#C8AD93'; g.fillRect(-30, H * 0.6, W + 60, H * 0.035);
        g.fillStyle = '#E2C29C'; g.fillRect(-30, H * 0.635, W + 60, H * 0.4);
        g.strokeStyle = 'rgba(126,80,50,.2)';
        for (let x = W * 0.05; x < W; x += W * 0.3) { G.둥근네모(g, x, H * 0.66, W * 0.27, H * 0.3, 8); g.stroke(); }
      });

      층(0.07, () => {   // 가운데: 가스레인지 · 냄비 · 불 · 연기
        if (!그림) {
        g.fillStyle = '#7A6A5E'; G.둥근네모(g, f.x - W * 0.34, f.y + 2, W * 0.68, H * 0.03, 8); g.fill();
        g.fillStyle = '#5E4A3C'; g.beginPath(); g.ellipse(f.x, f.y + 2, W * 0.3, H * 0.016, 0, 0, 7); g.fill();
        }
        const 세기 = s.불.reduce((n, c) => n + Math.max(0, c.hp), 0) / 3;
        if (세기) G.빛(g, f.x, f.y - f.높 * 0.4, W * 0.55, '255,160,70', (0.34 + 0.05 * Math.sin(t * 5)) * 세기);   // 벽에 비친 불빛
        for (let i = 0; i < 4; i++) {   // 연기: 옅은 회색 덩어리가 천천히 올라간다
          const ph = (t * 0.22 + i / 4) % 1;
          g.fillStyle = `rgba(150,140,132,${0.24 * (1 - ph) * 세기})`;
          g.beginPath(); g.arc(f.x + Math.sin(i * 2 + t) * W * 0.07, f.y - f.높 * (1 + ph * 1.3), W * (0.06 + ph * 0.07), 0, 7); g.fill();
        }
        for (const c of s.불) {
          const cx = f.x + c.i * f.간;
          if (c.hp > 0) 불꽃(g, cx, f.y, f.폭 * (0.6 + 0.4 * c.hp), f.높 * (0.35 + 0.65 * c.hp), t + c.i);
        }
        if (G.선보기) {   // 맞는 곳(초록) · 아차 구역(빨강)
          g.setLineDash([6, 4]); g.lineWidth = 2;
          g.strokeStyle = '#2E7D5B'; for (const c of s.불) g.strokeRect(f.x + c.i * f.간 - f.폭 * 0.65, f.y - f.높 * 0.45, f.폭 * 1.3, f.높 * 0.45 + G.H * 0.05);
          g.strokeStyle = '#A9482F'; g.strokeRect(f.x - f.간 * 2.2, 0, f.간 * 4.4, f.y - f.높 * 0.6);
          g.setLineDash([]);
        }
      });

      for (const d of s.가루) {   // 소화 약제
        g.fillStyle = `rgba(255,255,255,${Math.min(0.85, d.삶 * 2)})`;
        g.beginPath(); g.arc(d.x, d.y, 4 + (0.45 - d.삶) * 18, 0, 7); g.fill();
      }

      층(-0.02, () => {   // 앞: 호스 · 노즐 · 소화기 (가까울수록 반대로 조금 따라온다)
        const bx = W * 0.7, bw = W * 0.22, by = H * 0.69, bh = H * 0.33;
        const [nx, ny] = 노즐(), an = Math.atan2(a[1] - ny, a[0] - nx);
        g.strokeStyle = '#3F3934'; g.lineWidth = Math.max(9, W * 0.03); g.lineCap = 'round';
        g.beginPath(); g.moveTo(bx + bw * 0.25, by - H * 0.02); g.quadraticCurveTo(bx - W * 0.06, H * 1.02, nx - Math.cos(an) * 10, ny - Math.sin(an) * 10); g.stroke();
        g.save(); g.translate(nx, ny); g.rotate(an);
        g.fillStyle = '#3F3934'; g.beginPath(); g.moveTo(-14, -9); g.lineTo(W * 0.07, -5); g.lineTo(W * 0.07, 5); g.lineTo(-14, 9); g.closePath(); g.fill();
        g.restore();
        const 몸 = G.그림('소화기-몸통');
        if (몸) {   // 그림(손잡이·압력계 포함). 몸통 가운데가 그림 가로 0.42 쯤 · 손잡이를 누르면 조금 내려앉는다
          const sh = H * 0.43, sw = sh * 몸.naturalWidth / 몸.naturalHeight;
          g.drawImage(몸, bx + bw / 2 - sw * 0.42, by + bh - sh + (s.뿌림 ? 3 : 0), sw, sh);
        } else {
        const gr = g.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#DA6A50'); gr.addColorStop(1, '#A9432F');
        g.fillStyle = gr; G.둥근네모(g, bx, by, bw, bh, bw * 0.4); g.fill();
        g.fillStyle = '#B9B2AA'; g.fillRect(bx + bw * 0.32, by - H * 0.035, bw * 0.36, H * 0.04);
        g.fillStyle = '#F4F1EC'; g.beginPath(); g.arc(bx + bw * 0.5, by + H * 0.035, bw * 0.13, 0, 7); g.fill();
        g.strokeStyle = '#6E6C33'; g.lineWidth = 3; g.beginPath(); g.arc(bx + bw * 0.5, by + H * 0.035, bw * 0.09, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
        g.strokeStyle = '#4A4440'; g.lineWidth = Math.max(9, W * 0.028);   // 손잡이(위·아래)
        g.beginPath(); g.moveTo(bx + bw * 0.25, by - H * 0.045); g.lineTo(bx + bw * 1.05, by - H * (s.뿌림 ? 0.05 : 0.075)); g.stroke();
        g.beginPath(); g.moveTo(bx + bw * 0.35, by - H * 0.025); g.lineTo(bx + bw * 1.05, by - H * 0.03); g.stroke();
        }
        const [px, py] = 핀();   // 안전핀 고리
        if (!s.핀 || s.날림 < 0.6) {
          let rx = px, ry = py;
          if (s.당김) { rx += s.당김[2] - s.당김[0]; ry += s.당김[3] - s.당김[1]; }
          if (s.날림) { rx -= s.날림 * W * 0.5; ry -= s.날림 * H * 0.4 - s.날림 * s.날림 * H * 0.6; }
          g.globalAlpha = s.날림 ? Math.max(0, 1 - s.날림 / 0.6) : 1;
          g.lineCap = 'round';   // 노란 고리에 진한 테두리: 회색 손잡이 위에서도 보이게
          for (const [색, 덧] of [['#33241A', 5], ['#FFC31F', 0]]) {
            g.strokeStyle = 색; g.lineWidth = 4 + 덧; g.beginPath(); g.moveTo(px + W * 0.08, py + 2); g.lineTo(rx + 15, ry); g.stroke();
            g.lineWidth = 7 + 덧; g.beginPath(); g.arc(rx, ry, 15, 0, 7); g.stroke();
          }
          g.globalAlpha = 1;
          if (!s.핀 && !s.당김) G.여기(g, px, py, 32, '안전핀');
        }
      });

      if (s.핀 && s.겨눔) G.겹선(g, 5, G.빨강, () => g.arc(a[0], a[1], 24, 0, 7));   // 겨눈 곳
      const 말 = !s.핀 ? '안전핀을 당겨 뽑아용' : !s.뿌림 ? '꾹 누른 채 불 아래쪽을 좌우로!' : s.위 > 0.1 ? '너무 높아용! 더 아래쪽으로' : '그대로 좌우로 쓸어용!';
      if (말) G.글씨(g, 말, W / 2, H * 0.31, 21);
    }
  };
  G.미니게임(def);
})();
