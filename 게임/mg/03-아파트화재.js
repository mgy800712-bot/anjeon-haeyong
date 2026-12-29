/* 3 아파트 화재 「살펴용!」 (검수 필수) — 경보가 울리고 상황이 둘 중 하나
   ㉠ 우리 집 부엌에서 불 → 손등으로 손잡이 살피기 → 현관문으로 나가며 문 닫기
   ㉡ 다른 층 화재, 현관 밖 복도에 연기(문 아래 틈으로 연기) → 손등으로 손잡이(뜨거움) → 문 닫은 채 젖은 수건으로 문틈 막고 119
   손 동작형 가까이 보기: 뒤(벽·부엌) · 가운데(현관문) · 앞(손·물건) 층이 천천히 다르게 흔들린다
   아차: 손바닥으로 손잡이 / 연기 찬 복도로 나감 / 우리 집 불인데 집 안에 머묾 */
(function () {
  'use strict';
  const G = window.게임;
  // 받은 그림(img/현관-안): 현관문 가운데 (0.485, 0.45)를 화면 (0.67, 0.42)에. 문 (0.33~0.64, 0.21~0.69) · 손잡이 (0.40, 0.47)
  const 현관 = () => G.덮기자리('현관-안', [0.485, 0.45], [0.67, 0.42]);
  const 문 = () => { const r = 현관(); if (!r) return { x: G.W * 0.44, y: G.H * 0.13, w: G.W * 0.46, h: G.H * 0.57 }; const [x0, y0] = r.점(0.33, 0.21), [x1, y1] = r.점(0.64, 0.69); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
  const 손잡이 = () => { const r = 현관(); return r ? r.점(0.40, 0.47) : [G.W * 0.495, G.H * 0.43]; };
  const 카드 = () => ({ 손등: [G.W * 0.28, G.H * 0.84], 손바닥: [G.W * 0.72, G.H * 0.84] });
  const 수건 = () => [G.W * 0.22, G.H * 0.84];
  const 반 = () => Math.max(44, G.W * 0.14);
  const 문안 = p => { const d = 문(); return p.x > d.x && p.x < d.x + d.w && p.y > d.y && p.y < d.y + d.h; };

  function 손(g, x, y, 크기, 등) {   // 손등: 손톱·마디가 보이는 쪽(조금 진한 색) · 손바닥: 손금
    const im = G.그림(등 ? '손등' : '손바닥');
    if (im) { const h = 크기 * 1.45, w = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, x - w / 2, y + 크기 * 0.45 - h, w, h); return; }
    g.fillStyle = 등 ? '#E2AE88' : '#F4CFAF';
    G.둥근네모(g, x - 크기 * 0.42, y - 크기 * 0.3, 크기 * 0.84, 크기 * 0.75, 크기 * 0.22); g.fill();
    for (let i = 0; i < 4; i++) { G.둥근네모(g, x - 크기 * 0.4 + i * 크기 * 0.21, y - 크기 * 0.72, 크기 * 0.17, 크기 * 0.5, 크기 * 0.08); g.fill(); }
    G.둥근네모(g, x + 크기 * 0.3, y - 크기 * 0.15, 크기 * 0.38, 크기 * 0.16, 크기 * 0.08); g.fill();   // 엄지
    g.strokeStyle = 등 ? 'rgba(126,80,50,.35)' : 'rgba(170,110,80,.45)'; g.lineWidth = 2;
    if (등) for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - 크기 * 0.31 + i * 크기 * 0.21, y - 크기 * 0.3, 크기 * 0.05, 0, 7); g.stroke(); }
    else { g.beginPath(); g.moveTo(x - 크기 * 0.3, y - 크기 * 0.05); g.quadraticCurveTo(x, y + 크기 * 0.12, x + 크기 * 0.25, y - 크기 * 0.1); g.moveTo(x - 크기 * 0.25, y + 크기 * 0.15); g.quadraticCurveTo(x, y + 크기 * 0.05, x + 크기 * 0.2, y + 크기 * 0.22); g.stroke(); }
  }

  // 경보등: 천천히 밝아졌다 어두워지고(1초에 0.4번) 붉은 빛줄기 두 개가 천천히 돈다. 위쪽 설명 띠에 가리지 않는 높이
  function 경보등(g, t) {
    const x = G.W * 0.15, y = Math.max(178, G.H * 0.22), r = G.W * 0.04;
    if (!G.조용히) for (const w of [t * 1.6, t * 1.6 + Math.PI]) { g.fillStyle = 'rgba(217,86,74,.13)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, G.W * 0.8, w - 0.22, w + 0.22); g.closePath(); g.fill(); }
    G.빛(g, x, y, r * 3, '217,86,74', 0.35 + 0.2 * Math.sin(t * 2.5));
    g.fillStyle = '#D9564A'; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill(); g.fillStyle = '#B9B2AA'; G.둥근네모(g, x - r * 1.3, y, r * 2.6, r * 0.5, 3); g.fill();
  }

  const def = {
    번호: 3, 이름: '아파트화재', 분야: '화재', 시간: 6, 검수필수: true,
    검수메모: '두 경우(우리 집 불 → 문 닫고 대피 / 복도에 연기 → 문 닫고 문틈 막고 119)를 피난행동요령 원문과 맞춰 봤어요. 이렇게 줄여 써도 되는지 봐 주세요. 이렇게 해요 둘째 줄이 세 문장이라 길어요. 줄일 수 있으면 남길 말을 골라 주세요.',
    문구: {
      명령어: '살펴용!',
      상황: '불이야! 경보가 울려요',
      이렇게: ['우리 집에 불이 나면 현관문을 닫고 나와 계단으로 대피해요.', '복도에 연기가 차 있으면 문을 닫은 채 젖은 수건으로 문틈을 막고 119에 알려요. 손잡이는 손등으로 먼저 만져 봐요.'],
      출처: '소방청 아파트 화재 피난행동요령',
      아차: {
        손바닥: '손바닥으로 손잡이를 덥석 잡았어요.',
        연기: '연기가 찬 복도로 뛰쳐나갔어요.',
        머묾: '우리 집에 불이 났는데 집 안에 머물렀어요.',
        시간: '머뭇거리다 아무것도 하지 못했어요.'
      }
    },
    자리: s => ({ 경우: s.경우, 손등: 카드().손등, 손바닥: 카드().손바닥, 문: [문().x + 문().w * 0.6, 문().y + 문().h * 0.45], 수건: 수건() }),

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { const a = this.자리(s), 밑 = ([x, y], d) => ({ 점: [x, Math.min(G.H - 12, y + d)], 늦게: true }); if (s.단계 === '살피기' && !s.손) return 밑(a.손등, 반() * 1.45); if (s.단계 === '고르기') return s.경우 === '우리집' ? 밑(a.문, G.H * 0.11) : 밑(a.수건, 반()); },   // 글씨를 가리지 않게 아래쪽
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => (s.끝 === '문' ? '현관문을 닫고 나와 계단으로 대피해요.' : s.끝 === '수건' ? '문을 닫은 채 젖은 수건으로 문틈을 막고 119에 알려요.' : s.힌트 ? '먼저 손잡이를 살펴용' : s.단계 === '살피기' ? '어느 손으로 손잡이를 만져 볼까용?' : '손등으로 먼저 만져 봤어요. 나갈까용, 기다릴까용?'),
    방법: ['손 그림을 눌러 문손잡이를 만져 봐요.', '문과 젖은 수건 가운데 하나를 눌러요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [(s.단계 === '살피기' ? 0 : 1) + (s.끝 ? 1 : 0), 2],
    효과(s, dt) {   // 젖은 수건의 물방울
      if (s.끝 === '수건' && G.가끔(dt, 24)) { const d = 문(); G.알갱이({ x: d.x + Math.random() * d.w, y: d.y + d.h, vx: (Math.random() - 0.5) * 60, vy: -70, 무게: 300, 크기: 3, 삶: 0.6, 색: '#7DB4D6' }); }
    },
    준비(s, 판) {
      s.t = 0; s.경우 = 판.경우 || (Math.random() < 0.5 ? '우리집' : '복도');
      s.단계 = '살피기'; s.손 = null; s.손t = 0; s.끝 = null; s.끝t = 0; s.힌트 = 0;
      if (판.문구) 판.문구.상황 = s.경우 === '우리집' ? '우리 집 부엌에서 불이 났어요' : '다른 층에서 불이 났대요';
      G.소리('경보');
    },
    누름(s, p, 판) {
      const q = [p.x, p.y], c = 카드();
      if (s.단계 === '살피기') {
        if (s.손) return;
        if (G.거리(q, c.손등) < 반()) { s.손 = '손등'; G.소리('톡'); }
        else if (G.거리(q, c.손바닥) < 반()) { s.손 = '손바닥'; G.소리('톡'); }
        else if (문안(p)) s.힌트 = 1.2;   // 살피기 전에 문부터: 안내만
        return;
      }
      if (s.단계 !== '고르기') return;
      if (G.거리(q, 수건()) < 반()) { if (s.경우 === '복도') { s.단계 = '끝'; s.끝 = '수건'; G.소리('톡'); } else 판.아차('머묾'); }
      else if (문안(p)) { if (s.경우 === '우리집') { s.단계 = '끝'; s.끝 = '문'; G.소리('톡'); } else 판.아차('연기'); }
    },
    키(s, k, 눌림, 판) {   // ← 손등 · → 손바닥 · ↑ 문 · ↓ 수건
      if (!눌림) return;
      const c = 카드(), d = 문(), 점 = { ArrowLeft: c.손등, ArrowRight: c.손바닥, ArrowUp: [d.x + d.w * 0.6, d.y + d.h * 0.45], ArrowDown: 수건() }[k];
      if (점) this.누름(s, { x: 점[0], y: 점[1] }, 판);
    },

    갱신(s, dt, 판) {
      s.t += dt; s.힌트 = Math.max(0, s.힌트 - dt);
      if (s.손) {
        s.손t += dt;
        if (s.단계 === '살피기' && s.손t > 0.3) { if (s.손 === '손바닥') return 판.아차('손바닥'); s.단계 = '고르기'; }
      }
      if (s.끝 && (s.끝t += dt) > 0.6) 판.성공();
    },

    그리기(s, g) {
      const W = G.W, H = G.H, t = G.때, d = 문(), [hx, hy] = 손잡이(), 흔 = Math.sin(t * 0.8) * W * 0.012;
      const 층 = (깊, fn) => { if (G.가벼움) 깊 = 0; g.save(); g.translate(흔 * 깊, 0); fn(); g.restore(); };
      const 불 = s.경우 === '우리집';

      const 그림 = G.그림('현관-안');
      층(0.4, () => {   // 뒤: 벽 · 부엌 쪽 · 경보등
        if (G.덮기(g, '현관-안', [0.485, 0.45], [0.67, 0.42])) {   // 그림: 부엌은 화면 왼쪽 밖 → 우리 집 불이면 왼쪽에서 주황 불빛·연기
          if (불) {
            const 빛 = g.createRadialGradient(-W * 0.05, H * 0.42, 0, -W * 0.05, H * 0.42, W * 0.55);
            빛.addColorStop(0, `rgba(238,138,79,${0.55 + 0.1 * Math.sin(t * 6)})`); 빛.addColorStop(1, 'rgba(238,138,79,0)');
            g.fillStyle = 빛; g.fillRect(-30, 0, W * 0.7, H);
            for (let i = 0; i < 4; i++) { const ph = (t * 0.3 + i / 4) % 1; g.fillStyle = `rgba(140,132,126,${0.3 * (1 - ph)})`; g.beginPath(); g.arc(W * (0.02 + ph * 0.15), H * (0.4 - ph * 0.3), W * (0.05 + ph * 0.06), 0, 7); g.fill(); }
          }
          경보등(g, t);
          return;
        }
        g.fillStyle = '#F3E1C9'; g.fillRect(-30, 0, W + 60, H);
        g.fillStyle = '#E2C29C'; g.fillRect(-30, H * 0.7, W + 60, H * 0.3);
        g.fillStyle = 불 ? '#F7DCC0' : '#EADCCB'; G.둥근네모(g, W * 0.03, H * 0.22, W * 0.34, H * 0.42, 8); g.fill();
        g.fillStyle = '#D8C7B2'; g.fillRect(W * 0.03, H * 0.5, W * 0.34, H * 0.14);
        g.fillStyle = '#5E4A3C'; g.fillRect(W * 0.08, H * 0.49, W * 0.24, H * 0.015);
        if (불) for (let i = 0; i < 3; i++) {   // 부엌 불(작고 둥글게)
          const x = W * (0.12 + i * 0.08), h = H * (0.07 + 0.015 * Math.sin(t * 6 + i));
          g.fillStyle = '#EE8A4F'; g.beginPath(); g.ellipse(x, H * 0.49 - h / 2, W * 0.035, h / 2, 0, 0, 7); g.fill();
          g.fillStyle = '#F6C35E'; g.beginPath(); g.ellipse(x, H * 0.49 - h / 3, W * 0.02, h / 3, 0, 0, 7); g.fill();
        }
        경보등(g, t);
      });

      층(1, () => {   // 가운데: 현관문
        const 열림 = s.끝 === '문' ? Math.sin(Math.min(1, s.끝t / 0.6) * Math.PI) : 0;   // 열렸다가(나가고) 다시 닫힘
        if (!그림 || 열림) {
          g.fillStyle = '#F7EEDC'; g.fillRect(d.x, d.y, d.w, d.h);   // 문 너머 복도(밝음)
          g.fillStyle = 그림 ? '#EDE3D3' : '#B98A62'; g.fillRect(d.x + d.w * 열림 * 0.8, d.y, d.w * (1 - 열림 * 0.8), d.h);
          g.strokeStyle = 그림 ? '#D9CDBB' : '#8A6040'; g.lineWidth = 6; g.strokeRect(d.x, d.y, d.w, d.h);
        }
        if (!그림) { g.fillStyle = '#5E4A3C'; g.beginPath(); g.arc(d.x + d.w * 0.5, d.y + d.h * 0.3, 5, 0, 7); g.fill(); }   // 문 구멍
        if (!열림) {
          if (s.경우 === '복도' && s.단계 !== '살피기') { g.fillStyle = 'rgba(238,138,79,.35)'; g.beginPath(); g.arc(hx, hy, W * 0.07, 0, 7); g.fill(); }
          if (!그림) {
          g.fillStyle = '#D8D2C8'; G.둥근네모(g, hx - 7, hy - 7, W * 0.12, 14, 7); g.fill();   // 레버 손잡이
          g.fillStyle = '#B9B2AA'; g.beginPath(); g.arc(hx, hy, 10, 0, 7); g.fill();
          }
        }
        if (!열림 && s.경우 === '복도' && s.단계 !== '살피기') for (let i = -1; i < 2; i++) {   // 뜨거운 손잡이: 아지랑이
          g.strokeStyle = 'rgba(217,86,74,.75)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
          for (let k = 0; k <= 8; k++) { const y = hy - 16 - k * 4, x = hx + i * 13 + Math.sin(k * 0.9 + t * 5) * 3; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
        }
        if (s.경우 === '복도' && s.끝 !== '수건') for (let i = 0; i < 6; i++) {   // 문 아래 틈으로 스며드는 연기
          const ph = (t * 0.5 + i / 6) % 1;
          g.fillStyle = `rgba(140,132,126,${0.35 * (1 - ph)})`;
          g.beginPath(); g.arc(d.x + d.w * (0.1 + i * 0.16), d.y + d.h - ph * H * 0.08, W * (0.03 + ph * 0.04), 0, 7); g.fill();
        }
        if (s.끝 === '수건') {   // 젖은 수건으로 문 아래 틈을 막음
          const im = G.그림('젖은수건');
          if (im) { const w = d.w + 16, h = w * im.naturalHeight / im.naturalWidth * 0.45; g.drawImage(im, d.x - 8, d.y + d.h - h * 0.75, w, h); }
          else { g.fillStyle = '#8FB7C9'; G.둥근네모(g, d.x - 4, d.y + d.h - 12, d.w + 8, 18, 8); g.fill(); }
        }
        if (s.단계 === '고르기' && !s.끝) G.글씨(g, '나가며 문 닫기', d.x + d.w / 2, d.y + d.h * 0.62, 19);
      });

      층(-0.6, () => {   // 앞: 손 카드 → 고르기 물건(젖은 수건 + 휴대폰)
        const c = 카드(), r = 반();
        if (s.단계 === '살피기' && !s.손) {
          for (const k of ['손등', '손바닥']) {
            const [x, y] = c[k];
            g.fillStyle = 'rgba(255,255,255,.92)'; G.둥근네모(g, x - r, y - r * 0.95, r * 2, r * 1.9, 16); g.fill();
            손(g, x, y + r * 0.15, r * 0.95, k === '손등');
            G.글씨(g, k, x, y + r * 0.72, 19);
          }
        }
        if (s.손) {   // 고른 손이 손잡이로
          const k = Math.min(1, s.손t / 0.25), x = (s.손 === '손등' ? c.손등[0] : c.손바닥[0]) * (1 - k) + hx * k, y = c.손등[1] * (1 - k) + (hy + 20) * k;
          if (s.단계 === '살피기' || s.손t < 0.9) 손(g, x, y, r * 0.95, s.손 === '손등');
        }
        if (s.단계 === '고르기' || s.끝 === '수건') {
          const [x, y] = 수건();
          g.fillStyle = 'rgba(255,255,255,.92)'; G.둥근네모(g, x - r * 1.1, y - r, r * 2.2, r * 1.95, 16); g.fill();
          const 수 = G.그림('젖은수건'), 폰 = G.그림('휴대폰');
          if (s.끝 !== '수건') {
            if (수) { const w = r * 1.15, h = w * 수.naturalHeight / 수.naturalWidth; g.drawImage(수, x - r * 0.82, y - r * 0.2 - h / 2, w, h); }
            else { g.fillStyle = '#8FB7C9'; G.둥근네모(g, x - r * 0.75, y - r * 0.55, r * 0.95, r * 0.75, 8); g.fill(); }
          }
          if (폰) { const h = r * 1.05, w = h * 폰.naturalWidth / 폰.naturalHeight; g.drawImage(폰, x + r * 0.55 - w / 2, y - r * 0.75, w, h); if (s.끝 === '수건') { g.fillStyle = '#2E7D5B'; G.둥근네모(g, x + r * 0.55 - w * 0.32, y - r * 0.62, w * 0.64, h * 0.72, 4); g.fill(); } }
          else {
          g.fillStyle = '#3F3934'; G.둥근네모(g, x + r * 0.3, y - r * 0.7, r * 0.5, r * 0.95, 6); g.fill();
          g.fillStyle = s.끝 === '수건' ? '#2E7D5B' : '#B0C3D2'; g.fillRect(x + r * 0.36, y - r * 0.6, r * 0.38, r * 0.66);
          }
          if (s.끝 === '수건') { g.fillStyle = '#fff'; g.font = `800 ${Math.round(r * 0.22)}px system-ui`; g.textAlign = 'center'; g.fillText('119', x + r * 0.55, y - r * 0.22); }
          if (s.끝 === '수건') G.신호(g, x + r * 0.55, y - r * 0.8);   // 119에 전화하는 중
          G.글씨(g, '문틈 막고 119', x + r * 0.1, y + r * 0.62, 18);
        }
      });

      if (s.단계 === '고르기' && !s.끝) {   // 살핀 결과
        G.표시(g, hx + W * 0.1, hy - 24, s.경우 === '우리집', 13);
        G.글씨(g, s.경우 === '우리집' ? '안 뜨거워요 · 복도에 연기 없음' : '뜨거워요! 복도에 연기', W / 2, H * 0.74, 19);
      }
      if (G.선보기) { g.setLineDash([6, 4]); g.strokeStyle = '#1D5FB8'; g.lineWidth = 2; g.strokeRect(d.x, d.y, d.w, d.h); g.setLineDash([]); }
    }
  };
  G.미니게임(def);
})();
