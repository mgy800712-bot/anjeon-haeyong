/* 길 터줘용!(소방차 길 열기) — 화면 · 조작 · 소리. 규칙과 판 만들기는 길터줘-규칙.js, 그림 도우미는 틀.js(window.게임), 소리 장치는 탈출-소리.js
   위에서 본 주차장: 칸 한 변 S px, 판 왼쪽 위 = (ox, oy). 차는 그림자·옆면·윗면을 겹쳐 조금 솟아 보이게 그린다 */
(function () {
  'use strict';
  const G = window.게임, T = window.길터줘, $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d');
  G.조용히 = matchMedia('(prefers-reduced-motion: reduce)').matches; G.곡차례 = ['시작'];
  const 저장된 = (이름, 값) => { try { return 값 === undefined ? localStorage.getItem('안전해용.' + 이름) : localStorage.setItem('안전해용.' + 이름, 값); } catch (e) { return null; } };
  G.천천히 = 저장된('게임.천천히') === '1'; G.크게 = 저장된('게임.크게') === '1'; $('stage').classList.toggle('slow', G.천천히); $('stage').classList.toggle('big', G.크게);
  const 읽기 = () => { try { const b = JSON.parse(저장된('길터줘.최고')); return b && b.별 ? b : { 단계: 0, 별: {} }; } catch (e) { return { 단계: 0, 별: {} }; } };   // 최고 단계와 단계마다의 별만

  let s = null, 모드 = '처음', S = 44, DPR = 1, ox = 0, oy = 0, 집밑 = 0, 바탕 = null, 창들 = [], 움직임 = [], 글들 = [], 튕김 = new Map(), 출동 = null, 쉼 = 0, 시작함 = false, 놀때 = 0, 알림때 = 0, 고른 = null, 차길 = null, 삑 = 0;

  function 맞추기() {
    G.재기(cv); DPR = G.배 * Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR);
    if (!s) return; const { W, H } = s.판, 밑 = Math.max(38, G.H * 0.06), 집 = Math.max(62, G.H * 0.13);
    S = Math.min(Math.max(62, G.W * 0.16), (G.W - 22) / W, (G.H - 100 - 집 - 밑) / (H + 0.95)); ox = (G.W - W * S) / 2; oy = G.H - 밑 - H * S; 집밑 = oy - 0.95 * S; 바탕 = null; 그림들.clear();
  }
  const 화 = (x, y) => [ox + x * S, oy + y * S], 도화지 = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); const q = c.getContext('2d'); q.scale(DPR, DPR); return [c, q]; };
  const 난 = (a, b = 1) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  /* ── 길 따라가기 ── 점들을 잇는 선 위의 거리 d → 자리. 차는 앞바퀴·뒷바퀴가 같은 선을 따라가서 모퉁이를 자연스럽게 돈다 */
  function 선(점들) {
    const 굽 = [점들[0]]; for (let i = 1; i < 점들.length - 1; i++) {   // 꺾인 곳을 둥글게
      const [a, b, c] = [점들[i - 1], 점들[i], 점들[i + 1]], ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(0.5, ab / 2, bc / 2), p = [b[0] + (a[0] - b[0]) / ab * r, b[1] + (a[1] - b[1]) / ab * r], q = [b[0] + (c[0] - b[0]) / bc * r, b[1] + (c[1] - b[1]) / bc * r];
      for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; 굽.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); }
    } 굽.push(점들[점들.length - 1]);
    const 합 = [0]; for (let i = 1; i < 굽.length; i++) 합.push(합[i - 1] + Math.hypot(굽[i][0] - 굽[i - 1][0], 굽[i][1] - 굽[i - 1][1]));
    return { 길이: 합[합.length - 1], 점(d) { d = Math.max(0, Math.min(this.길이, d)); let i = 1; while (i < 합.length - 1 && 합[i] < d) i++; const t = (d - 합[i - 1]) / (합[i] - 합[i - 1] || 1); return [굽[i - 1][0] + (굽[i][0] - 굽[i - 1][0]) * t, 굽[i - 1][1] + (굽[i][1] - 굽[i - 1][1]) * t]; } };
  }
  function 나가는선(c) {
    const { W } = s.판, [dx, dy] = T.방[c.쪽], X = c.x + 0.5, Y = c.y + 0.5, 꼬리 = [X - dx * (c.길이 - 1), Y - dy * (c.길이 - 1)];
    return 선(c.쪽 === 0 ? [꼬리, [X, -0.48], [X < W / 2 ? -7 : W + 7, -0.48]] : [꼬리, [X + dx * 20, Y + dy * 20]]);   // 위로 나가면 불난 집 앞길에서 옆으로 꺾는다
  }

  /* ── 차 그림 ── 위를 보는 모습으로 한 번 그려 두고 돌려 쓴다. 빨간색은 소방차만 */
  const 그림들 = new Map(), 색들 = [['#F6EFE2', '#B9A98F'], ['#5E96D6', '#2F5C91'], ['#F4BE4E', '#A87516'], ['#9582D2', '#5A4893'], ['#74C8D8', '#377F8E'], ['#E2422A', '#8E1F10']], 소방 = 5;
  const 차이름 = (색, 길이) => '길차-' + (색 === 소방 ? '소방차' : 길이 > 2 ? (색 % 2 ? '짐차' : '버스') : ['크림', '파랑', '노랑', '보라', '하늘'][색]);
  function 차그림(색, 길이) {
    const 열쇠 = 색 + '/' + 길이; if (그림들.has(열쇠)) return 그림들.get(열쇠);
    const 사진 = G.그림(차이름(색, 길이)), w = S * (사진 ? 0.95 : 0.76), L = 사진 ? w * 사진.height / 사진.width : (길이 - 0.2) * S, m = 6, [c, q] = 도화지(w + m * 2, L + m * 2), [밝, 어] = 색들[색], 소 = 색 === 소방, u = w / 40;
    const 네 = (x, y, a, b, r, f) => { G.둥근네모(q, x, y, a, b, r); q.fillStyle = f; q.fill(); }; q.translate(m, m);
    if (사진) { if (소) { q.shadowColor = '#fff'; q.shadowBlur = 5 * DPR; for (let i = 0; i < 3; i++) q.drawImage(사진, 0, 0, w, L); q.shadowBlur = 0; } q.drawImage(사진, 0, 0, w, L); }   // 소방차는 빨간 길 위에서도 또렷하게 흰 테두리
    else {
    for (const x of [-3 * u, w - 3 * u]) 네(x, L * (길이 > 2 ? 0.13 : 0.26), 6 * u, 5 * u, 2 * u, 어);   // 옆거울
    const 결 = q.createLinearGradient(0, 0, w, 0); 결.addColorStop(0, 어); 결.addColorStop(0.14, 밝); 결.addColorStop(0.86, 밝); 결.addColorStop(1, 어); 네(0, 0, w, L, 9 * u, 결);
    네(3 * u, 1.5 * u, w - 6 * u, L - 3 * u, 8 * u, 'rgba(255,255,255,.16)');
    for (const x of [4 * u, w - 12 * u]) { 네(x, 1 * u, 8 * u, 4.5 * u, 2 * u, '#FFF4BF'); 네(x, L - 4.5 * u, 8 * u, 3.5 * u, 1.5 * u, '#C92A17'); }
    const 유리 = (y, h, 앞) => { q.beginPath(); const a = 앞 ? 4 : 7, b = 앞 ? 7 : 4; q.moveTo(a * u, y); q.quadraticCurveTo(w / 2, y - (앞 ? 4 : -2) * u, w - a * u, y); q.lineTo(w - b * u, y + h); q.lineTo(b * u, y + h); q.closePath(); q.fillStyle = '#34485A'; q.fill(); q.fillStyle = 'rgba(190,225,240,.4)'; q.beginPath(); q.moveTo((a + 4) * u, y + 1); q.lineTo((a + 11) * u, y); q.lineTo((b + 6) * u, y + h - 1); q.lineTo((b + 2) * u, y + h - 1); q.fill(); };
    if (소) {   // 소방차: 앞 유리 · 흰 띠 · 사다리
      유리(6 * u, 11 * u, true); 네(3 * u, 26 * u, w - 6 * u, 4 * u, 1, '#fff'); 네(3 * u, L - 12 * u, w - 6 * u, 4 * u, 1, '#fff');
      네(11 * u, 34 * u, w - 22 * u, L - 50 * u, 3 * u, '#8E9299'); q.strokeStyle = '#E9EDF0'; q.lineWidth = 2 * u; for (const x of [13 * u, w - 13 * u]) { q.beginPath(); q.moveTo(x, 36 * u); q.lineTo(x, L - 18 * u); q.stroke(); } for (let y = 40 * u; y < L - 18 * u; y += 8 * u) { q.beginPath(); q.moveTo(13 * u, y); q.lineTo(w - 13 * u, y); q.stroke(); }
    } else {
      if (길이 > 2) {
        유리(5 * u, 9 * u, true);
        if (색 % 2) { 네(4 * u, 20 * u, w - 8 * u, L - 28 * u, 3 * u, '#FBF6EC'); q.strokeStyle = 'rgba(120,95,70,.3)'; q.lineWidth = 1.2; for (let y = 30 * u; y < L - 12 * u; y += 9 * u) { q.beginPath(); q.moveTo(5 * u, y); q.lineTo(w - 5 * u, y); q.stroke(); } }   // 짐차
        else { for (const x of [2.5 * u, w - 6 * u]) for (let y = 20 * u; y < L - 16 * u; y += 13 * u) 네(x, y, 3.5 * u, 9 * u, 1, '#34485A'); 네(12 * u, 21 * u, w - 24 * u, 9 * u, 2 * u, 'rgba(255,255,255,.55)'); 네(12 * u, L - 20 * u, w - 24 * u, 9 * u, 2 * u, 'rgba(255,255,255,.55)'); }   // 버스
      } else { 유리(L * 0.25, 10 * u, true); 네(6 * u, L * 0.25 + 10 * u, w - 12 * u, L * 0.36, 4 * u, 'rgba(255,255,255,.28)'); 유리(L * 0.8, 6 * u, false); }
    }
    if (소) { G.둥근네모(q, 0, 0, w, L, 9 * u); q.strokeStyle = '#fff'; q.lineWidth = 3 * u; q.stroke(); }
    }
    if (!소) {   // 머리 쪽을 알리는 화살표: 차 색과 상관없이 보이게 흰색 + 진한 테두리
      const cx = w / 2, cy = L * (사진 ? (길이 < 3 ? 0.6 : 색 % 2 ? 0.63 : 0.5) : 길이 > 2 ? 0.5 : 0.57), a = 9 * u; q.beginPath(); q.moveTo(cx, cy - a * 1.15); q.lineTo(cx + a, cy); q.lineTo(cx + a * 0.4, cy); q.lineTo(cx + a * 0.4, cy + a); q.lineTo(cx - a * 0.4, cy + a); q.lineTo(cx - a * 0.4, cy); q.lineTo(cx - a, cy); q.closePath(); q.lineJoin = 'round'; q.strokeStyle = '#33241A'; q.lineWidth = 5 * u; q.stroke(); q.fillStyle = '#fff'; q.fill();
    }
    const [d, z] = 도화지(w + m * 2, L + m * 2); z.setTransform(1, 0, 0, 1, 0, 0); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = 사진 && !소 && 길이 > 2 ? (색 % 2 ? '#33456A' : '#A35F22') : 어; z.fillRect(0, 0, d.width, d.height);
    const 답 = { 사진, 윗: c, 옆: d, w: w + m * 2, h: L + m * 2 }; 그림들.set(열쇠, 답); return 답;
  }
  // 앞바퀴·뒷바퀴 자리(칸)로 차 한 대
  function 차놓기(앞, 뒤, 색, 길이, 들 = 0) {
    const im = 차그림(색, 길이), [x, y] = 화((앞[0] + 뒤[0]) / 2, (앞[1] + 뒤[1]) / 2), w = Math.atan2(앞[1] - 뒤[1], 앞[0] - 뒤[0]) + Math.PI / 2, 높 = S * (im.사진 ? 0.05 : 0.13) + 들;
    const 놓 = (그, X, Y, 진 = 1) => { g.save(); g.globalAlpha = 진; g.translate(X, Y); g.rotate(w); g.drawImage(그, -im.w / 2, -im.h / 2, im.w, im.h); g.restore(); };
    놓(im.옆, x + S * 0.05, y + S * 0.13, 0.3); for (let i = 0; i < 4; i++) 놓(im.옆, x, y - 높 * i / 4); 놓(im.윗, x, y - 높);
    return [x, y - 높, w];
  }

  /* ── 바탕 ── 하늘 · 불난 집 · 길 · 주차장 바닥 · 소방차 길. 판마다 한 번 그려 둔다 */
  // 아파트 앞모습(3:2)의 창문 자리: [창 가운데 x들, 창 아래 y들, 창 폭, 창 높이, 보도 아래 끝 y], 그림 크기에 대한 비율
  const 집창 = [[0.272, 0.385, 0.5, 0.617, 0.731], [0.459, 0.643, 0.826], 0.05, 0.1, 0.985], 집때 = () => (Math.floor((s.단계 - 1) / 5) % 2 ? '저녁' : '낮');   // 다섯 단계마다 낮·저녁
  const 물건 = k => G.그림('길물건-' + (s.판.막힘.get(k) === '소화전' ? '소화전' : ['꽃화단', '덤불화단', '고깔'][Math.floor(난(k, s.단계) * 3)]));
  let 온그림 = 0; const 쓸그림 = [...[0, 1, 2, 3, 4].map(i => 차이름(i, 2)), 차이름(0, 3), 차이름(1, 3), 차이름(소방, 3), '길집-낮', '길집-저녁', '길물건-소화전', '길물건-꽃화단', '길물건-덤불화단', '길물건-고깔'];
  function 바탕그리기() {
    const [c, q] = 도화지(G.W, G.H), { W, H, 길, 비울, 막힘, 전용칸, 모퉁이칸, 소화전, 차들 } = s.판, 네 = (x, y, w, h, r, f) => { G.둥근네모(q, x, y, w, h, r); q.fillStyle = f; q.fill(); }, 원 = (x, y, r, f) => { q.fillStyle = f; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); };
    const 하늘 = q.createLinearGradient(0, 0, 0, 집밑); 하늘.addColorStop(0, '#A9D6E8'); 하늘.addColorStop(1, '#FCEBCF'); q.fillStyle = 하늘; q.fillRect(0, 0, G.W, G.H);
    for (const [x, y, r] of [[0.14, 0.13, 15], [0.86, 0.17, 18]]) for (let i = -1; i < 2; i++) 원(G.W * x + i * r, G.H * y + Math.abs(i) * r * 0.3, r * (i ? 0.75 : 1), 'rgba(255,255,255,.85)');
    const 때 = 집때(), 집 = G.그림('길집-' + 때); 창들 = [];
    if (집) {   // 그림: 보도 아래 끝을 길에 맞추고 화면 폭(모자라면 높이)을 채운다
      const [xs, ys, cw, ch, 끝] = 집창, 배 = Math.max(G.W / 집.width, 집밑 / (집.height * 끝)), w = 집.width * 배, h = 집.height * 배, X = (G.W - w) / 2, Y = 집밑 - h * 끝; q.drawImage(집, X, Y, w, h);
      ys.forEach((y, j) => xs.forEach((x, i) => { if (j < ys.length - 1 || i !== 2) 창들.push([X + x * w, Y + y * h, cw * w, ch * h]); }));
    } else {
    // 집
    const 폭 = Math.min(G.W * 0.74, 420), 높 = Math.min(집밑 - 62, 270), x0 = (G.W - 폭) / 2, y0 = 집밑 - 높 - 6, 열 = 5, 줄수 = Math.max(1, Math.floor((높 - 20) / 50)), cw = 폭 / 열, ch = (높 - 18) / 줄수;
    for (const [x, r] of [[0.03, 26], [0.1, 20], [0.9, 21], [0.98, 27]]) { q.fillStyle = '#8A6242'; q.fillRect(G.W * x - 3, 집밑 - 24, 6, 22); for (const [i, j, k] of [[0, 0, 1], [-0.5, 0.45, 0.75], [0.5, 0.45, 0.75]]) 원(G.W * x + i * r, 집밑 - r * 1.5 + j * r, r * k, i ? '#6E9E58' : '#7FB066'); }
    네(x0, y0, 폭, 높 + 6, 6, '#F1DDBD'); q.fillStyle = 'rgba(150,100,60,.13)'; q.fillRect(x0 + 폭 * 0.8, y0, 폭 * 0.2, 높 + 6); 네(x0 - 6, y0 - 6, 폭 + 12, 16, 5, '#CB6B4C'); 네(x0 - 6, y0 + 6, 폭 + 12, 4, 2, '#A64F34');
    for (let j = 0; j < 줄수; j++) for (let i = 0; i < 열; i++) {
      const w = cw * 0.62, h = Math.min(ch * 0.62, w * 0.95), x = x0 + cw * (i + 0.5) - w / 2, y = y0 + 18 + ch * j + (ch - h) / 2;
      if (j === 줄수 - 1 && i === 2 && 줄수 > 1) { 네(x - 2, y - 2, w + 4, 집밑 - y + 2, 3, '#A9714A'); 네(x + 2, y + 2, w / 2 - 3, 집밑 - y - 2, 2, '#6D8FA0'); 네(x + w / 2 + 1, y + 2, w / 2 - 3, 집밑 - y - 2, 2, '#6D8FA0'); continue; }
      네(x - 3, y - 3, w + 6, h + 6, 3, '#FFF8EA'); 네(x, y, w, h, 2, '#86B4C9'); q.fillStyle = 'rgba(255,255,255,.4)'; q.beginPath(); q.moveTo(x + w * 0.15, y + h); q.lineTo(x + w * 0.45, y); q.lineTo(x + w * 0.65, y); q.lineTo(x + w * 0.35, y + h); q.fill(); q.fillStyle = '#FFF8EA'; q.fillRect(x + w / 2 - 1.2, y, 2.4, h); 네(x - 5, y + h + 2, w + 10, 5, 2, '#D9A87C'); 창들.push([x + w / 2, y + h, w, h]);
    }
    }
    // 길과 주차장
    q.fillStyle = '#8E8580'; q.fillRect(0, 집밑, G.W, G.H - 집밑); q.fillStyle = '#E8DDCB'; q.fillRect(0, 집밑 - 3, G.W, 7); q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(0, 집밑 + 4, G.W, 3);
    q.strokeStyle = 'rgba(255,255,255,.75)'; q.lineWidth = 3; q.setLineDash([16, 12]); for (const y of [oy - S * 0.47, oy + H * S + Math.min(S * 0.5, (G.H - oy - H * S) / 2)]) { q.beginPath(); q.moveTo(0, y); q.lineTo(G.W, y); q.stroke(); } q.setLineDash([]);
    네(ox - 6, oy - 5, W * S + 12, H * S + 12, 9, 'rgba(0,0,0,.2)'); 네(ox - 6, oy - 6, W * S + 12, H * S + 12, 9, '#EFE6D6'); 네(ox - 1, oy - 1, W * S + 2, H * S + 2, 5, '#C9C1B4');
    for (let i = 0; i < 260; i++) { q.fillStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(90,75,60,.14)'; q.fillRect(ox + 난(i) * W * S, oy + 난(i, 2) * H * S, 2, 2); }
    const 칸 = k => 화(k % W, k / W | 0), 채움 = (k, f) => { const [x, y] = 칸(k); q.fillStyle = f; q.fillRect(x, y, S + 0.5, S + 0.5); }, 둘레 = (안, 색, 굵, 점선 = []) => { q.strokeStyle = 색; q.lineWidth = 굵; q.lineCap = 'round'; q.setLineDash(점선); for (const k of 안) { const x = k % W, y = k / W | 0; for (const [i, j, a, b, c1, d] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && 안.includes(Y * W + X)) continue; q.beginPath(); q.moveTo(...화(x + a, y + b)); q.lineTo(...화(x + c1, y + d)); q.stroke(); } } q.setLineDash([]); q.lineCap = 'butt'; };
    const 빗금 = (k, 색) => { const [x, y] = 칸(k); q.save(); q.beginPath(); q.rect(x, y, S, S); q.clip(); q.strokeStyle = 색; q.lineWidth = S * 0.09; for (let i = -1; i < 4; i++) { q.beginPath(); q.moveTo(x + i * S * 0.33, y + S); q.lineTo(x + i * S * 0.33 + S, y); q.stroke(); } q.restore(); };
    for (const c1 of 차들) { const m = T.몸(c1, W).map(k => [k % W, k / W | 0]), xs = m.map(p => p[0]), ys = m.map(p => p[1]), [x, y] = 화(Math.min(...xs), Math.min(...ys)); q.strokeStyle = 'rgba(255,255,255,.55)'; q.lineWidth = 2; q.strokeRect(x + 2, y + 2, (Math.max(...xs) - Math.min(...xs) + 1) * S - 4, (Math.max(...ys) - Math.min(...ys) + 1) * S - 4); }   // 주차 칸
    for (const k of 길) 채움(k, '#E8704F'); 둘레(길, '#fff', 3.5);
    if (소화전) { for (const k of 소화전.칸들) 채움(k, 'rgba(226,64,31,.34)'); 둘레(소화전.칸들, '#D92B1A', 3, [7, 7]); }
    for (const k of 모퉁이칸) { 채움(k, '#E8704F'); 빗금(k, '#FFD84A'); 둘레([k], '#FFD84A', 3); }
    if (전용칸.length) {
      const ys = 전용칸.map(k => k / W | 0), [x, y] = 화(전용칸[0] % W, Math.min(...ys)), h = S * 3; q.fillStyle = '#C23A20'; q.fillRect(x, y, S, h); q.strokeStyle = '#FFD84A'; q.lineWidth = S * 0.09; q.strokeRect(x + S * 0.07, y + S * 0.07, S * 0.86, h - S * 0.14);
      q.fillStyle = '#FFE27A'; q.font = `900 ${S * 0.5}px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; [...'소방차전용'].forEach((t, i) => q.fillText(t, x + S / 2, y + h * (0.13 + i * 0.187)));
    }
    for (const [k, 무엇] of 막힘) {
      const [x, y] = 칸(k), 사 = 물건(k); if (사) { const 배 = S * 0.98 / Math.max(사.width, 사.height), w = 사.width * 배, h = 사.height * 배; q.save(); q.shadowColor = 'rgba(60,40,20,.45)'; q.shadowBlur = 5 * DPR; q.shadowOffsetY = 3 * DPR; q.drawImage(사, x + (S - w) / 2, y + (S - h) / 2 - S * 0.03, w, h); q.restore(); continue; }
      네(x + 2, y + 4, S - 4, S - 4, 6, 'rgba(0,0,0,.2)'); 네(x + 2, y + 1, S - 4, S - 4, 6, '#F2E8D6');
      if (무엇 === '화단') { 네(x + 6, y + 5, S - 12, S - 12, 5, '#8B6B4A'); for (let i = 0; i < 5; i++) 원(x + S * (0.3 + 0.4 * 난(k, i)), y + S * (0.28 + 0.36 * 난(k, i + 9)), S * 0.17, ['#6E9E58', '#83B56A', '#5F8F4C'][i % 3]); for (let i = 0; i < 4; i++) 원(x + S * (0.25 + 0.5 * 난(k, i + 20)), y + S * (0.22 + 0.45 * 난(k, i + 30)), S * 0.055, ['#FFE27A', '#fff', '#F7B6C8'][i % 3]); }
      else { const u = S / 44, X = x + S / 2, Y = y + S * 0.44; q.fillStyle = 'rgba(0,0,0,.2)'; q.beginPath(); q.ellipse(X, Y + 15 * u, 13 * u, 4 * u, 0, 0, 7); q.fill(); 네(X - 11 * u, Y + 10 * u, 22 * u, 5 * u, 2, '#A81F10'); 네(X - 14 * u, Y - 4 * u, 28 * u, 8 * u, 3 * u, '#B92714'); 네(X - 8 * u, Y - 9 * u, 16 * u, 21 * u, 3 * u, '#E2422A'); q.fillStyle = '#E2422A'; q.beginPath(); q.arc(X, Y - 9 * u, 8 * u, Math.PI, 0); q.fill(); 네(X - 10 * u, Y - 10 * u, 20 * u, 3.5 * u, 1, '#B92714'); 원(X, Y + 1 * u, 4 * u, '#FFE27A'); 네(X - 5 * u, Y - 8 * u, 3 * u, 16 * u, 1, 'rgba(255,255,255,.35)'); }
    }
    return c;
  }

  /* ── 소리 ── */
  { const { 표, 톤, 잡음 } = G.탈출소리; Object.assign(표, {
    출발(t, o, a) { 톤(t, o, a, { f: 78, f2: 205, len: 0.36, 꼴: 'sawtooth', vol: 0.34, 붙: 0.03 }); 톤(t, o, a, { f: 156, f2: 390, len: 0.3, 꼴: 'triangle', vol: 0.24, 붙: 0.03 }); 잡음(t, o, a, { f: 380, f2: 1300, 꼴: 'bandpass', len: 0.42, vol: 0.75, 붙: 0.08 }); },
    트임(t, o, a, n = 1) { const f = 587 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n - 1)] / 12); 톤(t, o, a + 0.05, { f, len: 0.4, 꼴: 'triangle', vol: 0.28 }); 톤(t, o, a + 0.13, { f: f * 1.5, len: 0.45, 꼴: 'triangle', vol: 0.2 }); },
    끼익(t, o, a) { 잡음(t, o, a, { f: 2900, f2: 1700, 꼴: 'bandpass', q: 7, len: 0.2, vol: 1.1 }); for (const w of [0.2, 0.38]) for (const f of [392, 494]) 톤(t, o, a + w, { f, len: 0.13, 꼴: 'square', vol: 0.1 }); 톤(t, o, a + 0.05, { f: 130, f2: 60, len: 0.18, vol: 0.6 }); },
    사이렌(t, o, a) { for (let i = 0; i < 6; i++) 톤(t, o, a + i * 0.42, { f: i % 2 ? 1180 : 640, f2: i % 2 ? 640 : 1180, len: 0.46, 꼴: 'triangle', vol: 0.2, 붙: 0.02 }); 톤(t, o, a, { f: 70, f2: 130, len: 1.8, 꼴: 'sawtooth', vol: 0.12, 붙: 0.2 }); },
    물(t, o, a) { 잡음(t, o, a, { f: 1500, f2: 2600, 꼴: 'bandpass', len: 1.9, vol: 0.6, 붙: 0.2 }); 잡음(t, o, a + 0.4, { f: 5200, 꼴: 'highpass', len: 1.6, vol: 0.2, 붙: 0.4 }); }
  }); }
  const 울림 = (이름, x, 세기) => G.탈출소리.소리(이름, x === undefined ? 0 : (x / s.판.W - 0.5) * 1.4, 세기);

  /* ── 판 흐름 ── */
  const 보임 = id => { for (const o of document.querySelectorAll('.ov')) o.classList.toggle('on', o.id === id); $('hud').hidden = 모드 === '처음' || 모드 === '끝'; };
  const 하트 = '<svg viewBox="0 0 24 24"><path d="M12 21S3 14.500 3 8.500A4.800 4.800 0 0 1 12 6a4.800 4.800 0 0 1 9 2.500C21 14.500 12 21 12 21z"/></svg>', 별꼴 = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.600 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z"/></svg>';
  const 소개 = { 1: '차를 톡 누르면 앞으로 나가용!', 3: '앞이 빈 차부터 빼용!', [T.처음.전용]: '소방차 전용구역을 비워용!', [T.처음.모퉁이]: '길모퉁이도 비워용!', [T.처음.소화전]: '소화전 앞도 비워용!', [T.처음.긴차]: '긴 차가 나와용!' }, 보통말 = ['빨간 길을 열어용!', '꼭 필요한 차만 빼용!', '서둘러용! 불이 번져용'];
  const 사실 = {   // 꼭 기억해용: 법령·공공기관 원문과 대조한 문장(2026-12-27)
    전용: { 말: '소방차 전용구역에는 차를 세우거나 물건을 쌓지 않아요.', 출처: '소방기본법 제21조의2, 인천소방본부' },
    모퉁이: { 말: '길모퉁이에서 5m 안에는 차를 세우지 않아요.', 출처: '도로교통법 제32조' },
    소화전: { 말: '소화전에서 5m 안에는 차를 잠깐도 세우지 않아요.', 출처: '도로교통법 제32조' },
    양보: { 말: '좁은 길에서 소방차가 오면 차를 오른쪽 가장자리로 비켜요.', 출처: '서울시 내 손안에 서울' }
  };
  const 늘 = { 말: '소화전 앞과 소방차 전용구역은 평소에 늘 비워 두어요.', 출처: '나의 경기도 2026년 12월호' };   // 판마다 나온다: 불난 뒤에 차를 빼라는 뜻으로 오해하지 않게
  const 이번사실 = n => 사실[n === T.처음.모퉁이 ? '모퉁이' : n === T.처음.소화전 ? '소화전' : n >= T.처음.전용 && n < T.처음.모퉁이 ? '전용' : n < 3 ? '양보' : ['소화전', '양보', '전용', '모퉁이'][n % 4]];

  function 단계로(n) {
    s = T.시작(n, G.천천히 ? 1.8 : 1); 움직임 = []; 글들 = []; 튕김.clear(); 출동 = null; 고른 = null; 시작함 = false; 놀때 = 0; 알림때 = 0; G.효과비움(); 맞추기(); 소방차길();
    모드 = '단계'; 쉼 = 소개[n] ? 1.7 : 1.1; $('stageBig').textContent = n + '단계'; $('stageMsg').textContent = 소개[n] || 보통말[n % 3]; $('tip').hidden = true; 머리줄(); 보임('stageIn'); 울림('층');
  }
  function 소방차길() { const { W, H, 길 } = s.판, 점 = 길.map(k => [k % W + 0.5, (k / W | 0) + 0.5]); 차길 = 선([[점[0][0], H + 6], ...점.filter((p, i) => !i || i === 점.length - 1 || (점[i - 1][0] !== 점[i + 1][0] && 점[i - 1][1] !== 점[i + 1][1]))]); }
  function 머리줄() {
    const p = Math.max(0, 1 - s.t / s.시간); $('no').textContent = s.단계 + '단계'; $('timeIn').style.transform = `scaleX(${p})`; $('time').classList.toggle('low', p < 0.3); $('time').setAttribute('aria-valuenow', Math.round(p * 100));
    if ($('lives').dataset.n !== '' + s.기회) { $('lives').dataset.n = s.기회; $('lives').setAttribute('aria-label', `남은 기회 ${s.기회}번`); $('lives').innerHTML = [0, 1, 2].map(i => 하트.replace('<svg', `<svg class="${i < s.기회 ? '' : 'no'}"`)).join(''); }
  }
  function 처음() { const b = 읽기(), 별합 = Object.values(b.별).reduce((a, x) => a + x, 0); s = T.시작(10); 움직임 = []; 글들 = []; 튕김.clear(); 출동 = null; G.효과비움(); 맞추기(); 소방차길(); 모드 = '처음'; $('go').textContent = b.단계 ? `${b.단계 + 1}단계 하기` : '시작'; $('first').hidden = !b.단계; $('best').textContent = b.단계 ? `${b.단계}단계까지 열었어요 · 별 ${별합}개` : ''; 보임('start'); }
  function 끝() {
    const 이김 = s.끝 === '이김', 별 = T.별(s), b = 읽기(), f = 이번사실(s.단계); 모드 = '끝';
    if (이김) { b.단계 = Math.max(b.단계, s.단계); b.별[s.단계] = Math.max(b.별[s.단계] || 0, 별); 저장된('길터줘.최고', JSON.stringify(b)); }
    $('end').classList.toggle('win', 이김); $('endTag').textContent = 이김 ? '길이 열렸어요!' : '아차!'; $('stars').hidden = $('starWhy').hidden = !이김; $('endWhy').hidden = 이김;
    $('stars').innerHTML = [0, 1, 2].map(i => 별꼴.replace('<svg', `<svg class="${i < 별 ? 'on' : ''}"`)).join(''); $('stars').setAttribute('aria-label', `별 ${별}개`);
    $('starWhy').firstElementChild.innerHTML = [[true, '소방차가 제때 지나갔어요'], [s.기회 === T.기회, '막힌 차를 한 번도 안 눌렀어요'], [!s.헛, s.헛 ? `안 빼도 되는 차 ${s.헛}대를 뺐어요` : '꼭 필요한 차만 뺐어요']].map(([됨, 말]) => `<li class="${됨 ? 'on' : ''}">${별꼴}<span>${됨 ? 말 : 말.replace('한 번도 안 눌렀어요', '눌렀어요')}</span></li>`).join('');
    $('endWhy').innerHTML = s.끝 === '시간' ? '길이 막힌 사이에<br>불이 번졌어요.' : '막힌 차를<br>세 번 눌렀어요.'; $('endList').innerHTML = `<li><b>${늘.말}</b></li><li>${f.말}</li>`; $('endSrc').textContent = `출처: ${늘.출처}, ${f.출처}`;
    $('again').textContent = 이김 ? '다음 단계' : '바로 다시'; 보임('end'); 울림(이김 ? '이김' : '짐'); $('again').focus({ preventScroll: true });
  }
  $('go').onclick = () => { G.소리깨우기(); 단계로(읽기().단계 + 1); }; $('first').onclick = () => { G.소리깨우기(); 단계로(1); };
  $('again').onclick = () => { G.소리깨우기(); 단계로(s.끝 === '이김' ? s.단계 + 1 : s.단계); }; $('home').onclick = 처음;

  /* ── 조작 ── 차를 누르면 바로 나간다. 살짝 빗나가도 가까운 차로 본다 */
  const 가운데 = c => { const [dx, dy] = T.방[c.쪽]; return [c.x + 0.5 - dx * (c.길이 - 1) / 2, c.y + 0.5 - dy * (c.길이 - 1) / 2]; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); G.소리깨우기(); if (모드 === '단계') { 쉼 = 0; return; } if (모드 !== '하기') return;
    const 손 = G.점(cv, e), x = (손.x - ox) / S, y = (손.y - oy) / S + 0.07; let 답 = null, 가장 = 0.45;
    for (const c of s.판.차들) { if (c.나감) continue; const [dx, dy] = T.방[c.쪽], [X, Y] = 가운데(c), a = Math.abs(dx) * c.길이 / 2 + Math.abs(dy) / 2, b = Math.abs(dy) * c.길이 / 2 + Math.abs(dx) / 2, d = Math.hypot(Math.max(0, Math.abs(x - X) - a), Math.max(0, Math.abs(y - Y) - b)); if (d < 가장) { 가장 = d; 답 = c; } }
    if (답) 누름(답);
  });
  addEventListener('keydown', e => {   // 자판: 방향키로 고르고 스페이스·엔터로 누른다
    if (모드 !== '하기' || e.target.closest('button, a')) return; const 쪽 = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.code], 남 = s.판.차들.filter(c => !c.나감);
    if (쪽 !== undefined) { e.preventDefault(); if (!고른 || 고른.나감) { 고른 = 남[0]; return; } const [dx, dy] = T.방[쪽], [x, y] = 가운데(고른); let 가장 = 1e9, 답 = null; for (const c of 남) { const [X, Y] = 가운데(c), 앞 = (X - x) * dx + (Y - y) * dy, 옆 = Math.abs((X - x) * dy) + Math.abs((Y - y) * dx); if (c !== 고른 && 앞 > 0.3 && 앞 + 옆 * 2 < 가장) { 가장 = 앞 + 옆 * 2; 답 = c; } } if (답) 고른 = 답; }
    else if ((e.code === 'Space' || e.code === 'Enter') && 고른 && !고른.나감 && !e.repeat) { e.preventDefault(); 누름(고른); }
  });
  const 글 = (말, x, y, 색 = '#1B8A4B', 크기 = 22) => 글들.push({ 말, x, y, 색, 크기, t: 0 });
  function 알림(말, 급해, 초 = 0) { const o = $('tip'); o.textContent = 말; o.hidden = false; o.classList.toggle('warn', !!급해); 알림때 = 초; }
  function 누름(c) {
    const e = T.누르기(s, c); if (!e) return; const [x, y] = 가운데(c); 시작함 = true; 놀때 = 0;
    if (e.종류 === '나감') {
      움직임.push({ c, 선: 나가는선(c), d: 0, v: 2 }); 울림('출발', x); G.진동(15); const [X, Y] = 화(x, y);
      if (e.꼭) { 울림('트임', x, s.콤보); 글(e.자리 ? { 길: '길 트임!', 전용: '전용구역 비움!', 모퉁이: '모퉁이 비움!', 소화전: '소화전 앞 비움!' }[e.자리] : s.콤보 > 1 ? s.콤보 + '번 연달아!' : '좋아용!', x, y); if (e.자리) G.반짝(X, Y, '#FFC83D', 8); } else 글('안 빼도 돼용', x, y, '#6B5A4D', 19);
      if (s.끝 === '이김') { 모드 = '출동'; 출동 = { t: 0, 간: 0, 물: 0 }; 알림('소방차 출동!', false); }
    } else {
      튕김.set(c, { t: 0, 거리: e.거리 }); if (typeof e.막음 === 'object') { 튕김.set(e.막음, { t: -0.12, 떨림: true }); const [a, b] = 가운데(e.막음); 글('여기가 막혔어용', a, b, '#D92B1A', 21); }
      울림('끼익', x); G.진동(70); 알림('앞이 막힌 차예용!', true, 1.6); if (s.끝) setTimeout(끝, 900);
    }
    머리줄();
  }

  /* ── 매 장면 ── */
  function 움직이기(dt) {
    움직임.forEach((m, i) => {   // 먼저 나간 차가 지나갈 자리에는 들어가지 않고 기다린다(차끼리 겹쳐 지나가지 않게)
      const 앞 = m.c.길이 - 1, [x, y] = m.선.점(m.d + 앞 + 0.62), 막 = 움직임.slice(0, i).some(o => { for (let d = o.d; d < o.선.길이; d += 0.4) { const [a, b] = o.선.점(d); if (Math.hypot(a - x, b - y) < 0.86) return true; } return false; });
      m.v = 막 ? Math.max(0, m.v - dt * 60) : Math.min(17, m.v + dt * 26); m.d += m.v * dt;
      if (!G.조용히 && G.가끔(dt, 26)) { const [a, b] = 화(...m.선.점(m.d)); G.알갱이({ x: a, y: b, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, 크기: S * 0.1, 삶: 0.45, 모양: '연기', 색: '#EDE7DD', 진하기: 0.6 }); }
    });
    움직임 = 움직임.filter(m => { const [x, y] = 화(...m.선.점(m.d)); return m.d < m.선.길이 - 0.1 && x > -S * 2 && x < G.W + S * 2 && y < G.H + S * 2; });
    for (const [c, t] of 튕김) { t.t += dt; if (t.t > 0.55) 튕김.delete(c); }
  }
  const 기다림 = 5.4;   // 소방차 앞바퀴가 기다리는 자리(차길 시작에서 칸)
  function 출동하기(dt) {
    출동.t += dt; if (움직임.length && 출동.t < 1.6 && !출동.간) return;
    if (!출동.울림) { 출동.울림 = true; 울림('사이렌'); }
    const 끝자리 = 차길.길이 - 0.1, 걸릴 = Math.max(1.3, Math.min(2.4, (끝자리 - 기다림) / 6)); 출동.간 = Math.min(1, 출동.간 + dt / 걸릴);
    if (출동.간 >= 1) { if (!출동.물) { 울림('물'); 알림('불을 꺼용!', false); } 출동.물 += dt; if (출동.물 > 1.1 && !출동.꽃) { 출동.꽃 = true; G.꽃가루(); } if (출동.물 > 2.3) 끝(); }
  }
  const 불세기 = () => (모드 === '처음' ? 0.45 : Math.min(1, s.t / s.시간)) * (출동 ? Math.max(0, 1 - 출동.물 / 1.5) : 1), 불꺼짐 = () => 출동 && 출동.물 > 1.5;
  let 앞때 = 0, 느린수 = 0;
  function 장면(때) {
    if (DPR > G.배 && 때 - 앞때 > 26 && !document.hidden && ++느린수 > 90) { DPR = G.배; cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR); 바탕 = null; 그림들.clear(); }   // 느린 폰: 조금 흐리게, 대신 끊기지 않게
    const dt = G.눕힘 ? 0 : Math.min(0.05, (때 - 앞때) / 1000 || 0); 앞때 = 때; G.때 += dt;
    if (모드 === '단계') { 쉼 -= dt; if (쉼 <= 0) { 모드 = '하기'; 보임(''); if (s.단계 > 3) 시작함 = true; } }
    if (모드 === '하기') {
      if (시작함) T.갱신(s, dt); 놀때 += dt; 알림때 -= dt; const 남 = 1 - s.t / s.시간; if (s.끝 === '시간') 끝(); else {
        if (알림때 <= 0) { if (!시작함) 알림(소개[s.단계] || 보통말[0]); else if (남 < 0.3) 알림('불이 번져용! 서둘러용', true); else if (s.단계 < 3) 알림('빨간 길 위의 차를 빼용'); else $('tip').hidden = true; }
        if (남 < 0.25) { 삑 -= dt; if (삑 <= 0) { 삑 = 0.4 + 남 * 2; 울림('심장'); } } 머리줄(); }
    }
    움직이기(dt); if (모드 === '출동') 출동하기(dt);
    G.탈출소리.돌리기(dt, { 곡: '시작', 쉬움: true, 빠르기: 모드 === '하기' && s.t / s.시간 > 0.7 ? 1.12 : 1, 늦게: 0.05, 긴장: 0, 먹먹: 모드 === '끝' ? 0.25 : 0, 불: 모드 === '하기' ? 0.12 + 0.3 * 불세기() : 0, 쪽: 0 });
    for (const e of 글들) e.t += dt; 글들 = 글들.filter(e => e.t < 1.1); G.효과갱신(dt); 그리기(dt); requestAnimationFrame(장면);
  }

  function 불꽃(x, y, h, n) {
    if (h < 2) return; G.빛(g, x, y - h * 0.4, h * 1.5, '255,140,40', 0.45);
    for (const [색, 크, i] of [['#E8431C', 1, 0], ['#FF8A1F', 0.72, 1], ['#FFE066', 0.42, 2]]) { const 흔 = Math.sin(G.때 * 7 + n * 2 + i) * h * 0.12, a = h * 크, w = a * 0.46; g.fillStyle = 색; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.25, y - a * 0.5, x - w * 0.2 + 흔, y - a * 0.62, x + 흔, y - a * (1 + 0.08 * Math.sin(G.때 * 11 + n))); g.bezierCurveTo(x + w * 0.35 + 흔, y - a * 0.66, x + w * 1.25, y - a * 0.5, x + w, y); g.quadraticCurveTo(x, y + a * 0.12, x - w, y); g.fill(); }
  }
  const 불자리 = [7, 6, 8, 2, 11, 5, 1, 3, 12, 9];
  function 그리기(dt) {
    { const 수 = 쓸그림.filter(x => G.그림(x)).length; if (수 !== 온그림) { 온그림 = 수; 바탕 = null; 그림들.clear(); } }   // 그림이 뒤늦게 다 불러와지면 다시 그린다
    if (!바탕) 바탕 = 바탕그리기(); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.drawImage(바탕, 0, 0, G.W, G.H); const { W, H, 비울, 길, 소화전 } = s.판;
    // 불난 창문: 시간이 갈수록 번진다
    const 세 = 불세기(), 탈창 = 불자리.map(i => 창들[i % 창들.length]).filter((w, i, a) => a.indexOf(w) === i).slice(0, 1 + Math.floor(세 * 5.5));
    탈창.forEach((w, i) => { g.fillStyle = 'rgba(40,20,14,.75)'; g.fillRect(w[0] - w[2] / 2, w[1] - w[3], w[2], w[3]); if (불꺼짐()) return; const 크 = w[3] * (G.그림('길집-낮') ? 1.3 : 1) * (0.75 + 0.75 * Math.min(1, Math.max(0, 세 * 5.5 - i) * 0.6 + (i ? 0 : 0.25))) * (출동 && 출동.물 ? Math.max(0, 1 - 출동.물 / 1.5) : 1); 불꽃(w[0], w[1], 크, i); if (!G.조용히 && G.가끔(dt, 5)) G.알갱이({ x: w[0], y: w[1] - w[3], vx: 8 + Math.random() * 14, vy: -26 - Math.random() * 20, 크기: 6 + Math.random() * 6, 삶: 1.6, 모양: '연기', 색: 출동 && 출동.물 ? '#F2F2F2' : '#6A5F5E', 진하기: 0.42 }); });
    // 소방차 길: 앞으로 흐르는 화살표
    { const n = 길.length, 길선 = 차길; for (let i = 0; i < n; i++) { const d = 길선.길이 - n + ((i + G.때 * (G.조용히 ? 0 : 1.1)) % n), [x, y] = 길선.점(d), [x2, y2] = 길선.점(d + 0.05), [X, Y] = 화(x, y), w = Math.atan2(y2 - y, x2 - x), 끝쪽 = Math.min(1, (길선.길이 - d) * 1.2, (d - 길선.길이 + n) * 1.5); if (s.판.전용칸.length && 길선.길이 - d < 2.7) continue; g.save(); g.translate(X, Y); g.rotate(w); g.globalAlpha = 0.85 * Math.max(0, 끝쪽); g.strokeStyle = '#fff'; g.lineWidth = S * 0.11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-S * 0.12, -S * 0.2); g.lineTo(S * 0.1, 0); g.lineTo(-S * 0.12, S * 0.2); g.stroke(); g.restore(); } }
    // 비울 자리에 선 차: 바닥에 빨간 빛
    const 숨 = 0.5 + 0.5 * Math.sin(G.때 * 4); if (모드 !== '끝') for (const c of T.남은비울(s.판)) { if (튕김.has(c)) continue; const [x, y] = 가운데(c), [X, Y] = 화(x, y), 세로 = c.쪽 % 2 === 0, a = S * (세로 ? 0.94 : c.길이), b = S * (세로 ? c.길이 : 0.94); G.둥근네모(g, X - a / 2, Y - b / 2, a, b, S * 0.2); g.fillStyle = `rgba(217,43,26,${0.35 + 0.3 * 숨})`; g.fill(); }
    // 차들과 소방차: 위(뒤)에서 아래(앞) 차례로
    const 줄 = []; for (const c of s.판.차들) {
      if (c.나감) continue; const [dx, dy] = T.방[c.쪽], t = 튕김.get(c); let 밀 = 0, 흔 = 0; if (t && t.떨림) 흔 = t.t > 0 ? Math.sin(t.t * 60) * 0.05 * (1 - t.t / 0.55) : 0; else if (t) 밀 = Math.max(0.1, t.거리 - 0.02) * Math.sin(Math.PI * Math.min(1, t.t / 0.5));
      const 앞 = [c.x + 0.5 + dx * 밀 + 흔 * Math.abs(dy), c.y + 0.5 + dy * 밀 + 흔 * Math.abs(dx)], 뒤 = [앞[0] - dx * (c.길이 - 1), 앞[1] - dy * (c.길이 - 1)]; 줄.push([Math.max(앞[1], 뒤[1]), () => { 차놓기(앞, 뒤, c.색, c.길이); if (c === 고른) { const [X, Y] = 화(...가운데(c)); G.겹선(g, 4, '#1D6FA8', () => g.ellipse(X, Y, S * 0.85, S * 0.85, 0, 0, 7)); } }]);
    }
    for (const m of 움직임) { const 앞 = m.선.점(m.d + m.c.길이 - 1), 뒤 = m.선.점(m.d); 줄.push([Math.max(앞[1], 뒤[1]) + 0.01, () => 차놓기(앞, 뒤, m.c.색, m.c.길이)]); }
    { const 부 = 출동 ? 출동.간 * 출동.간 * (3 - 2 * 출동.간) : 0, d = 기다림 + (차길.길이 - 0.1 - 기다림) * 부, 앞 = 차길.점(d), 뒤 = 차길.점(d - 1.65); 줄.push([Math.max(앞[1], 뒤[1]), () => { const [x, y, w] = 차놓기(앞, 뒤, 소방, 2.75, 1); g.save(); g.translate(x, y); g.rotate(w); const 켬 = Math.sin(G.때 * 8) > 0; for (const i of [-1, 1]) { const 색 = (i > 0) === 켬 ? '60,140,255' : '255,70,40'; G.빛(g, i * S * 0.17, -S * 0.83, S * 0.42, 색, 0.7); g.fillStyle = `rgb(${색})`; G.둥근네모(g, i * S * 0.17 - S * 0.11, -S * 0.88, S * 0.22, S * 0.1, 3); g.fill(); } g.restore(); if (출동 && 출동.물 > 0 && 출동.물 < 1.8) 물줄기(x, y - S * 0.6, 탈창); }]); }
    줄.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    G.효과그리기(g);
    for (const e of 글들) { const [x, y] = 화(e.x, e.y); g.globalAlpha = Math.min(1, (1.1 - e.t) * 3); const w = e.크기 * e.말.length * 0.5; G.글씨(g, e.말, Math.max(w + 6, Math.min(G.W - w - 6, x)), y - S * 0.3 - 34 * (1 - Math.pow(1 - Math.min(1, e.t / 0.7), 3)), e.크기, e.색); g.globalAlpha = 1; }
    if (모드 === '하기') {
      const 첫 = s.단계 === T.처음.소화전 && 소화전 ? [소화전.x + 0.5, 소화전.y + 0.5, '소화전'] : s.단계 === T.처음.모퉁이 && s.판.모퉁이칸[0] !== undefined ? [s.판.모퉁이칸[0] % W + 0.5, (s.판.모퉁이칸[0] / W | 0) + 0.5, '모퉁이'] : null; if (첫 && s.t < 4) { const [x, y] = 화(첫[0], 첫[1]); G.여기(g, x, y, S * 0.62, 첫[2]); }
      if ((!시작함 && s.단계 < 3) || (놀때 > 7 && (s.단계 < 5 || G.천천히))) { const c = [...T.필요한차(s.판).keys()].find(x => !T.막은것(s.판, x).막음); if (c) G.손가락(g, { 점: 화(...가운데(c)) }, G.때); }   // 오래 멈춰 있으면 뺄 차를 짚어 준다
    }
  }
  function 물줄기(x, y, 창) {
    창.slice(0, 3).forEach((w, i) => { const tx = w[0], ty = w[1] - w[3] * 0.4, 위 = Math.min(y, ty) - 40 - i * 8, 길 = () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + tx) / 2, 위, tx, ty); }; g.lineCap = 'round'; for (const [색, 굵] of [['rgba(120,190,235,.55)', 11], ['rgba(225,245,255,.9)', 5]]) { g.strokeStyle = 색; g.lineWidth = 굵; g.setLineDash([26, 7]); g.lineDashOffset = -G.때 * 420; 길(); g.stroke(); } g.setLineDash([]); if (!G.조용히) G.알갱이({ x: tx, y: ty, vx: (Math.random() - 0.5) * 130, vy: -30 - Math.random() * 60, 무게: 320, 크기: 2 + Math.random() * 3, 삶: 0.5, 색: '#CDEBFA' }); });
  }

  /* ── 소리 켬·끔: 13종 게임과 같은 설정 ── 폰은 손을 대야 소리가 풀린다 */
  let 소리풀림 = false; G.소리켬 = 저장된('게임.소리') !== '0'; const 소리단추 = () => { $('snd').setAttribute('aria-pressed', G.소리켬); $('snd').classList.toggle('off', !G.소리켬); }, 풀기 = () => { if (G.소리켬) { G.소리깨우기(); 소리풀림 = true; } };
  for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, 풀기);
  $('snd').addEventListener('click', e => { e.stopPropagation(); G.소리켬 = !G.소리켬; 저장된('게임.소리', G.소리켬 ? '1' : '0'); if (G.소리켬) 풀기(); else G.소리재우기(); 소리단추(); $('snd').blur(); }); 소리단추();
  for (const id of ['go', 'first', 'again', 'home']) $(id).addEventListener('click', () => 울림('단추'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.소리재우기(); else if (소리풀림) G.소리깨우기(); });
  addEventListener('resize', 맞추기);

  G.길터줘판 = { get s() { return s; }, get 모드() { return 모드; }, get 고른() { return 고른; }, get 자리() { return { S, ox, oy, 집밑 }; }, 단계로, 누름, 가운데, 화, 처음, get 움직임() { return 움직임; }, get 출동() { return 출동; } };   // 시험용 손잡이
  처음(); requestAnimationFrame(장면);
})();
