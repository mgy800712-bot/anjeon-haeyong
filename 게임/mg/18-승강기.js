/* 18 승강기 「기다려용!」 (검수 필수) — 승강기가 멈추고 문이 안 열림. 비상 버튼 톡 → 연결이 안 되면 휴대폰으로 119 → 자세를 낮추고 손잡이를 꾹 → 구조대가 문을 열어 줌
   승강기 안을 앞에서 본 모습: 왼쪽 벽 손잡이 · 가운데 문 · 오른쪽 버튼판. 떨어지거나 어두워지는 무서운 모습은 넣지 않는다
   아차: 비상 버튼을 누르기 전에 문을 억지로 엶. 뒤 단계에서는 문을 건드려도 벌하지 않는다 */
(function () {
  'use strict';
  const G = window.게임;
  const 기다릴길이 = 2;   // 손잡이를 잡고 기다리는 시간(초). 손을 떼면 멈출 뿐 줄지 않는다
  const 바닥 = 0.7;
  const 문 = () => ({ x: G.W * 0.235, y: G.H * 0.265, w: G.W * 0.5, h: G.H * (바닥 - 0.265) });
  const 판자리 = () => ({ x: G.W * 0.77, y: G.H * 0.3, w: G.W * 0.21, h: G.H * 0.33 });
  const 비상 = () => { const r = 판자리(); return [r.x + r.w / 2, r.y + r.h - r.w * 0.52]; };
  const 비상r = () => G.W * 0.083;
  const 아래단추 = () => ({ x: G.W * 0.08, y: G.H * 0.8, w: G.W * 0.84, h: G.H * 0.14 });
  const 가운데 = r => [r.x + r.w / 2, r.y + r.h / 2];

  function 종(g, x, y, r) {   // 비상 버튼의 종 그림
    g.fillStyle = '#7A1F14'; g.beginPath(); g.moveTo(x - r * 0.5, y + r * 0.32); g.quadraticCurveTo(x - r * 0.34, y + r * 0.1, x - r * 0.34, y - r * 0.12); g.arc(x, y - r * 0.14, r * 0.34, Math.PI, 0); g.quadraticCurveTo(x + r * 0.34, y + r * 0.1, x + r * 0.5, y + r * 0.32); g.closePath(); g.fill();
    g.beginPath(); g.arc(x, y + r * 0.42, r * 0.13, 0, 7); g.fill();
  }

  const def = {
    번호: 18, 이름: '승강기', 분야: '생활', 시간: 6, 검수필수: true,
    검수메모: '비상 버튼으로 연결이 안 되는 경우를 다뤄서 119까지 연습하게 했어요. 화재나 지진 때 승강기 안에 있으면 모든 층 버튼을 누르는 내용은 넣지 않았어요. 괜찮은지 봐 주세요.',
    문구: {
      명령어: '기다려용!',
      상황: '승강기가 갑자기 멈추고 문이 열리지 않아요',
      이렇게: ['문을 억지로 열지 않아요. 비상 버튼을 누르고, 연결이 안 되면 119에 신고해요.', '숨이 막힐 걱정은 없어요. 자세를 낮추고 손잡이를 잡고 차분히 기다려요.'],
      출처: '행정안전부',
      아차: {
        문: '문을 억지로 열려고 했어요.',
        시간: '아직 도움을 부르고 기다리지 못했어요.'
      }
    },
    자리: () => ({ 비상: 비상(), 문: 가운데(문()), 아래: 가운데(아래단추()) }),

    // 할 일 손가락 힌트(흐름.js 가 처음과 멈췄을 때 그림): 점 · 끌어(끌기) · 꾹(누르고 있기) · 늦게(고르는 게 배울 내용이라 3초 멈췄을 때만)
    힌트(s) { if (s.틀림 || s.끝) return; if (s.단계 === '비상') return { 점: 비상(), 늦게: true }; const [x, y] = 가운데(아래단추()); return { 점: [x + G.W * 0.27, y + G.H * 0.02] }; },
    // 하는 중 위쪽 띠에 나오는 설명(흐름.js). 행동요령은 위 '이렇게'의 말만 쓴다
    설명: s => (s.끝 ? '구조대가 문을 열어 줬어요! 잘 기다렸어요.' : { 비상: '승강기가 멈췄어요. 무엇을 누를까용?', 신고: '비상 버튼 연결이 안 돼요. 휴대폰으로 119에 신고해요.', 기다림: '숨이 막힐 걱정은 없어요. 자세를 낮추고 손잡이를 잡아요.' }[s.단계]),
    방법: ['승강기 안에서 눌러야 할 것을 찾아 눌러요.', '119에 신고한 다음, 아래 단추를 꾹 누르고 기다려요.'],   // 게임 하는 법(손가락으로 무엇을 하는지)
    걸음: s => [s.끝 ? 3 : { 비상: 0, 신고: 1, 기다림: 2 }[s.단계], 3],
    준비(s) { s.t = 0; s.단계 = '비상'; s.바뀜 = -9; s.꾹 = false; s.참음 = 0; s.층톡 = -9; s.틀림 = null; s.틀림t = 0; s.끝 = 0; },
    누름(s, p) {
      if (s.끝 || s.틀림 || s.t - s.바뀜 < 0.5) return;   // 앞 단추를 두 번 톡 해도 다음 것이 눌리지 않게
      if (s.단계 === '비상') {
        const [bx, by] = 비상();
        if (Math.hypot(p.x - bx, p.y - by) < 비상r() * 1.35) { s.단계 = '신고'; s.바뀜 = s.t; G.소리('경보'); G.진동(20); return; }
        if (G.안(판자리(), p)) { s.층톡 = G.때; G.소리('딸깍'); return; }   // 층 버튼은 안 움직인다(벌하지 않음)
        if (G.안(문(), p)) { s.틀림 = '문'; G.소리('끼익'); }
        return;
      }
      if (!G.안(아래단추(), p)) return;
      if (s.단계 === '신고') { s.단계 = '기다림'; s.바뀜 = s.t; G.소리('좋아'); return; }
      s.꾹 = true; s.참음 += 0.2; G.소리('누름');   // 꾹이 어려우면 톡톡 여러 번 눌러도 찬다
    },
    뗌(s) { s.꾹 = false; },
    키(s, k, 눌림) {   // 스페이스: 비상 버튼 · 119 · 누르고 있기 / ↑ 문
      if (!눌림) { this.뗌(s); return; }
      const q = k === ' ' || k === 'Enter' ? (s.단계 === '비상' ? 비상() : 가운데(아래단추())) : k === 'ArrowUp' ? 가운데(문()) : null;
      if (q) this.누름(s, { x: q[0], y: q[1] });
    },
    갱신(s, dt, 판) {
      s.t += dt;
      if (s.틀림) { if ((s.틀림t += dt) > 0.6) 판.아차(s.틀림); return; }
      if (s.끝) { if ((s.끝 += dt) > 1.3) 판.성공(); return; }
      if (s.단계 === '기다림' && (s.꾹 || s.참음 >= 기다릴길이) && (s.참음 += dt) >= 기다릴길이) { s.끝 = 0.001; G.소리('좋아'); }
    },

    그리기(s, g) {
      const W = G.W, H = G.H, t = G.때, 발 = H * 바닥, d = 문(), h = Math.min(H * 0.3, W * 0.68), 열림 = s.끝 ? 1 - Math.pow(1 - Math.min(1, s.끝 / 0.8), 3) : 0, 억지 = s.틀림 ? Math.sin(s.틀림t * 40) * 2 : 0;
      // 벽 · 천장 불빛 · 바닥
      let q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, '#CDBFAE'); q.addColorStop(0.5, '#E8DDCE'); q.addColorStop(1, '#CDBFAE'); g.fillStyle = q; g.fillRect(0, 0, W, 발);
      g.strokeStyle = 'rgba(110,85,62,.28)'; g.lineWidth = 2; for (const x of [0.2, 0.755]) { g.beginPath(); g.moveTo(W * x, 0); g.lineTo(W * x, 발); g.stroke(); }
      G.빛(g, W / 2, H * 0.16, W * 0.75, '255,246,220', 0.75);
      q = g.createLinearGradient(0, 발, 0, H); q.addColorStop(0, '#A98F76'); q.addColorStop(1, '#C9B196'); g.fillStyle = q; g.fillRect(0, 발, W, H - 발);
      g.fillStyle = '#8D745C'; g.fillRect(0, 발 - 7, W, 9);
      // 문: 그림의 두 문짝만 잘라 쓴다. 다 기다리면 양쪽으로 열리고 환한 복도가 보인다
      const im = G.그림('탈출-승강기'), 반 = d.w / 2;
      g.fillStyle = '#8B8F92'; G.둥근네모(g, d.x - W * 0.022, d.y - W * 0.022, d.w + W * 0.044, d.h + W * 0.022, 6); g.fill();
      g.save(); g.beginPath(); g.rect(d.x, d.y, d.w, d.h); g.clip();
      g.fillStyle = '#FFF3D6'; g.fillRect(d.x, d.y, d.w, d.h); g.fillStyle = '#EBD3AC'; g.fillRect(d.x, d.y + d.h * 0.86, d.w, d.h * 0.14);
      if (열림) { G.빛(g, d.x + 반, d.y + d.h * 0.5, 반 * 1.6, '255,226,150', 0.8); G.세워(g, '구조대원', d.x + d.w * 0.6, 발 - 3, h * 1.2); }
      for (const i of [0, 1]) {
        const x = d.x + i * 반 + (i ? 1 : -1) * (열림 * 반 * 0.93 + 억지 * (s.틀림 ? 1 : 0) + (s.틀림 ? 2 : 0));
        if (im) g.drawImage(im, i ? 176 : 41, 42, 135, 433, x, d.y, 반 + 0.5, d.h);
        else { g.fillStyle = i ? '#A9ABAA' : '#B3B5B4'; g.fillRect(x, d.y, 반, d.h); g.strokeStyle = '#77797A'; g.lineWidth = 2; g.strokeRect(x, d.y, 반, d.h); }
      }
      g.restore();
      // 손잡이: 왼쪽 벽
      const 손y = H * 0.595, 막대 = (굵기, 색, dy) => { g.strokeStyle = 색; g.lineWidth = 굵기; g.beginPath(); g.moveTo(-6, 손y + dy); g.lineTo(W * 0.175, 손y + dy); g.stroke(); };
      g.lineCap = 'round'; g.strokeStyle = '#7C8286'; g.lineWidth = 6; g.beginPath(); g.moveTo(W * 0.145, 손y); g.lineTo(W * 0.145, 손y + 15); g.stroke();
      막대(15, '#7C8286', 0); 막대(10, '#C6CBCE', -1); 막대(3, '#F2F4F5', -3);
      // 버튼판
      const r = 판자리(), [bx, by] = 비상(), br = 비상r();
      g.fillStyle = '#9A9FA2'; G.둥근네모(g, r.x - 2, r.y - 2, r.w + 4, r.h + 6, 14); g.fill(); g.fillStyle = '#D5D9DB'; G.둥근네모(g, r.x, r.y, r.w, r.h, 12); g.fill();
      g.fillStyle = '#3B3F42'; G.둥근네모(g, r.x + r.w * 0.1, r.y + r.h * 0.04, r.w * 0.8, r.h * 0.12, 6); g.fill();   // 표시창: 멈춤
      g.fillStyle = s.끝 ? '#7BE3A4' : '#FFB95C'; g.font = `800 ${Math.round(Math.min(r.h * 0.085, r.w * 0.24))}px system-ui, "Malgun Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.끝 ? '열림' : '멈춤', r.x + r.w / 2, r.y + r.h * 0.104);
      for (let i = 0; i < 6; i++) { const x = r.x + r.w * (i % 2 ? 0.72 : 0.28), y = r.y + r.h * (0.255 + (i >> 1) * 0.145), 톡 = G.때 - s.층톡 < 0.3; g.fillStyle = 톡 ? '#E8E2D6' : '#F4F6F7'; g.strokeStyle = '#8D9498'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r.w * 0.16, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#6A7175'; g.font = `700 ${Math.round(r.w * 0.17)}px system-ui, "Malgun Gothic", sans-serif`; g.fillText(6 - (i >> 1) * 2 - (i % 2 ? 0 : 1), x, y + 1); }
      const 눌림 = s.단계 !== '비상'; g.fillStyle = '#A8650F'; g.beginPath(); g.arc(bx, by + (눌림 ? 1 : 4), br, 0, 7); g.fill(); g.fillStyle = 눌림 ? '#FFD98A' : '#FFC23D'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      종(g, bx, by, br * 0.95); G.글씨(g, '비상', bx, r.y + r.h + H * 0.022, 19);
      if (s.단계 === '신고') G.신호(g, bx, by - br * 1.1, 24, '217,43,26');

      // 나: 문 앞에 서 있다가, 아래 단추를 누르면 자세를 낮추고 손잡이를 잡는다(그림의 주먹이 막대에 오게 자리를 맞춤)
      const 뻗 = s.틀림 ? Math.min(1, s.틀림t / 0.25) : 0, 앉 = s.참음 > 0 && G.그림('나-손잡이');
      if (앉) { const hh = h * 0.84, ww = hh * 앉.width / 앉.height, x = W * 0.105 + ww * 0.38, y = 손y + hh * 0.527; G.그림자(g, x + ww * 0.1, y, h * 0.27, h * 0.07); G.세워(g, '나-손잡이', x, y, hh); }
      else G.사람(g, W * (0.36 + 0.05 * 뻗), 발 + H * 0.045, h, { 뒤: true });
      if (s.틀림) G.글씨(g, '끙!', d.x + 반, d.y + d.h * 0.24, 26, '#B4301C');

      // 아래: 할 일
      const a = 아래단추(), [ax, ay] = 가운데(a);
      if (s.끝) G.글씨(g, '문이 열렸어요!', W / 2, H * 0.87, 24);
      else if (s.단계 === '비상') G.글씨(g, '눌러야 할 것을 찾아용', W / 2, H * 0.87, 22);
      else if (s.단계 === '신고') {
        G.단추(g, a, [], '할일'); const p = G.그림('휴대폰'), ph = a.h * 0.8; if (p) { g.drawImage(p, ax - W * 0.4, ay - ph / 2, ph * p.width / p.height, ph); }
        G.글씨(g, '119에 신고하기', ax + W * 0.05, ay, 24);
      } else {
        G.단추(g, a, [], '할일'); const k = Math.min(1, s.참음 / 기다릴길이);
        g.save(); G.둥근네모(g, a.x, a.y, a.w, a.h, 18); g.clip(); g.fillStyle = '#8FD6AC'; g.fillRect(a.x, a.y, a.w * k, a.h); g.restore(); g.strokeStyle = G.초록; g.lineWidth = 5; G.둥근네모(g, a.x, a.y, a.w, a.h, 18); g.stroke();
        G.글씨(g, s.꾹 ? '구조대가 오고 있어요' : '꾹 눌러 손잡이 잡기', ax, ay, 23);
      }
    }
  };
  G.미니게임(def);
})();
