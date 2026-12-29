/* 안전해용 게임 — 공통 틀: 2.5D 투영 · 그리기 도우미 · 소리 · 그림 · 문구 · 미니게임 등록
   화면(DOM)은 건드리지 않는다. 그래서 점검 도구(tools/게임점검.js)가 node에서 그대로 읽는다. 화면 연결은 흐름.js. */
(function () {
  'use strict';

  const G = window.게임 = {
    버전: '0.11.2',
    W: 360, H: 640,            // 게임 화면 크기(css px). 흐름.js 가 화면에 맞춰 바꾼다
    목록: [],                  // 등록된 미니게임(번호 순)
    카메라: { 줌: 1, 흔들: 0 }, // 흔들: 지진 때 화면 흔들림 크기(px)
    선보기: false,             // 시연 모드: 걸을 수 있는 바닥·가림 경계·깊이 번호를 선으로
    조용히: false,             // 기기에서 '움직임 줄이기'를 켰으면 흔들림을 줄인다
    천천히: false              // 천천히 모드(어르신·저학년): 글씨를 키운다. 시간 1.8배는 흐름.js
  };

  /* ── 미니게임 등록: mg/ 파일마다 G.미니게임({...}) 한 번. 파일만 추가하면 새 게임이 들어온다 ──
     번호·이름·분야·시간(초, 3~6) · 문구{명령어, 상황, 이렇게[], 출처, 아차{키: 문장}}
     준비(s, 판) · 갱신(s, dt, 판) · 그리기(s, g, 판) · 누름/끌기/뗌(s, 점, 판) · 키(s, 키이름, 눌림, 판) · 시간끝(s, 판)
     방법[](손가락으로 무엇을 하는지, 1~2줄) · 걸음(s) → [해낸 수, 모두](설명 띠의 점과 칭찬. 다 해냈으면 시간이 끝나도 성공)
     효과(s, dt)(없어도 됨: 특수효과만. 손대기 전에도 불리니 판정에 쓰는 값은 바꾸지 않는다)
     게임 안에서는 판.성공() 이나 판.아차('키') 만 부르면 하트·행동요령 카드·다음 판은 흐름.js 가 한다. */
  /* ── 템포: 제한시간은 각 게임의 기본 시간(3~6초) × 아래 배율. 시민 누구나 할 수 있게 넉넉히. 템포를 고칠 땐 여기만 ──
     빨라짐간격판마다 ×빨라짐, 기본의 '도전×가장빠름' 밑으로는 줄지 않음 · 명령: 명령어·상황을 읽는 시간(초)
     가슴압박 박자(1분에 100~120번)는 배율과 상관없이 늘 같다 */
  G.템포 = { 도전: 1.5, 천천히: 2.5, 배움: 2.0, 빨라짐간격: 5, 빨라짐: 0.92, 가장빠름: 0.75, 명령: 1.6, 명령천천히: 2.2 };
  // 도전 순서: 모든 게임을 한 번씩. 화재·지진·응급처치·겨울·교통·생활이 번갈아 나오고, 주제 안에서는 실제 순서대로(신고 → 압박 → 충격기)
  G.차례표 = [11, 1, 4, 13, 7, 2, 14, 5, 8, 17, 12, 3, 6, 9, 10, 15, 18, 16];
  G.미니게임 = def => { G.목록.push(def); G.목록.sort((a, b) => a.번호 - b.번호); };

  /* ── 화면 재기(세 페이지가 함께 씀. 부를 때만 화면을 만진다) ──
     폭 480보다 넓은 화면(전시관 세로 화면 · 태블릿 · 큰 PC)은 폰에서 보던 모습을 통째로 키운다: 그림은 G.배, 글·단추는 CSS 변수 --배(zoom)
     폰을 가로로 눕히면 G.눕힘: 게임을 멈추고 「세로로 돌려 주세요」(#turn)를 보인다 */
  G.배 = 1; G.눕힘 = false;
  G.재기 = cv => {
    const r = cv.getBoundingClientRect(); G.배 = Math.max(1, r.width / 480); G.W = r.width / G.배; G.H = r.height / G.배;
    cv.parentNode.style.setProperty('--배', G.배);
    G.눕힘 = innerHeight <= 480 && innerWidth >= innerHeight * 1.5; document.body.classList.toggle('눕힘', G.눕힘);
  };
  G.점 = (cv, e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / G.배, y: (e.clientY - r.top) / G.배 }; };   // 손댄 곳 → 게임 화면 좌표

  // 시간이 다 됐을 때. 할 일을 다 해 놓고 마무리 장면이 도는 중이면 성공이다
  G.시간다됨 = 판 => {
    const m = 판.mg, [n, 모두] = m.걸음(판.s);
    if (n >= 모두) 판.성공(); else if (m.시간끝) m.시간끝(판.s, 판); else 판.아차('시간');
  };

  /* ── 문구: 공통/행동요령.js 에 '게임.<이름>' 아이디가 있으면 그 문구, 없거나 깨졌으면 게임 파일 안 기본 문구 ──
     게임.<이름>        제목 → 명령어, 줄 → 이렇게 해요, 출처
     게임.<이름>.상황   줄[0]
     게임.<이름>.아차.<키>  줄[0]
     기본 문구 안에 { 공통: '지진', 줄: 0, 기본: '...' } 처럼 쓰면 대피계획과 같은 문장을 함께 쓴다 */
  const 글 = s => (typeof s === 'string' && s.trim() ? s : null);
  const 항목 = id => { try { const x = window.행동요령.항목[id]; return x && typeof x === 'object' ? x : null; } catch (e) { return null; } };
  const 줄 = (id, i) => { const x = 항목(id); return x && Array.isArray(x.줄) ? 글(x.줄[i]) : null; };
  const 출처 = id => { const s = 글((항목(id) || {}).출처); return s && s !== '검수 필요' ? s : null; };
  const 풀기 = v => (typeof v === 'string' ? v : ((v.줄 !== undefined ? 줄(v.공통, v.줄) : 출처(v.공통)) || v.기본));

  G.문구 = mg => {
    const d = mg.문구, id = '게임.' + mg.이름, me = 항목(id);
    const 내줄 = me && Array.isArray(me.줄) && me.줄.length && me.줄.every(글) ? me.줄 : null;
    const 아차 = {};
    for (const k in d.아차) 아차[k] = 줄(id + '.아차.' + k, 0) || d.아차[k];
    return {
      명령어: (me && 글(me.제목)) || d.명령어,
      상황: 줄(id + '.상황', 0) || d.상황,
      이렇게: 내줄 || d.이렇게.map(풀기),
      출처: 출처(id) || 풀기(d.출처),
      아차
    };
  };

  /* ── 2.5D 쿼터뷰 ──
     바닥 x·y(칸) + 높이 z(칸) → 화면. 바닥을 45도 돌려 마름모로 놓고 '내려봄' 각도만큼 위에서 내려다본다.
     x는 화면 오른쪽 아래로, y는 왼쪽 아래로 커진다. (0,0)이 맨 뒤 꼭짓점. 3D 게임으로 옮길 때도 이 좌표를 그대로 쓴다.
     내려봄: 마을 약 20도(시리즈 기준 그림), 방 약 40도(손가락으로 끌 바닥을 넓게). 그림을 받으면 시연 모드에서 숫자를 맞춘다.
     크기: 바닥 한 변(칸) · 가운데: 방 전체(벽 꼭대기~바닥 앞 꼭짓점)를 놓을 화면 높이 비율 · 벽: 벽 높이(칸) */
  G.쿼터뷰 = (내려봄, 크기, 가운데 = 0.5, 벽 = 0) => {
    const r = 내려봄 * Math.PI / 180, s = Math.sin(r), c = Math.cos(r), h = Math.SQRT1_2;
    const k = G.W * 0.94 / (2 * 크기 * h);
    const 바닥높이 = 2 * 크기 * h * s * k, 벽높이 = 벽 * c * k;
    const cx = G.W / 2, cy = G.H * 가운데 - (바닥높이 - 벽높이) / 2;
    return {
      k, c,
      점: (x, y, z = 0) => [cx + (x - y) * h * k, cy + (x + y) * h * s * k - z * c * k],
      바닥: (sx, sy) => { const u = (sx - cx) / (h * k), v = (sy - cy) / (h * s * k); return [(u + v) / 2, (v - u) / 2]; }
    };
  };
  // 자유 시점: 바닥 점 (중심x, 중심y)을 화면 (가운데, 화면y)에 두는 쿼터뷰. 폭 = 화면 가로에 들어갈 바닥 칸 수(쿼터뷰의 크기와 같은 뜻)
  // 복도·길처럼 정사각형이 아닌 장면용
  G.시점 = (내려봄, 폭, 중심x, 중심y, 화면y = 0.55) => {
    const v = G.쿼터뷰(내려봄, 폭, 0.5, 0), [ox, oy] = v.점(중심x, 중심y), dx = G.W / 2 - ox, dy = G.H * 화면y - oy;
    return { k: v.k, c: v.c, 점: (x, y, z = 0) => { const p = v.점(x, y, z); return [p[0] + dx, p[1] + dy]; }, 바닥: (sx, sy) => v.바닥(sx - dx, sy - dy) };
  };

  /* ── 받은 배경 그림에 맞춘 쿼터뷰 ──
     img/목록.js 에 그 그림이 있으면, 그림에서 잰 바닥 꼭짓점(그림 픽셀)으로 바닥 칸 → 화면을 맞춘다. 없으면 null(부르는 쪽이 도형 뷰)
     재기: { 크기: [X, Y], 뒤: (0,0) 꼭짓점, 오른: (X,0), 왼: (0,Y), 높이: 높이 1칸의 그림 픽셀(없으면 바닥 폭으로 어림), 배: 더 키울 배율(여백이 큰 그림) }
     그림은 화면 가로에 맞추고(넘치면 세로에 맞춤), 그림 세로 가운데를 화면 높이의 y 비율에 둔다. 자리 계산은 그림이 불러와지기 전에도 같다
     v.그림점(px, py): 그림 픽셀 → 화면 (벽에 붙은 밸브·창문처럼 바닥 좌표로 말하기 어려운 곳) */
  G.그림있음 = 이름 => !!(window.게임그림 || {})[이름];
  G.그림뷰 = (이름, 재기, y = 0.5) => {
    const 크기 = (window.게임그림크기 || {})[이름];
    if (!크기 || !G.그림있음(이름)) return null;
    const [iw, ih, 바탕] = 크기, s = Math.min(G.W / iw, G.H / ih) * (재기.배 || 1), ox = (G.W - iw * s) / 2, oy = G.H * y - ih * s / 2;
    const [X, Y] = 재기.크기, B = 재기.뒤, h = Math.SQRT1_2;
    const ex = [(재기.오른[0] - B[0]) / X, (재기.오른[1] - B[1]) / X], ey = [(재기.왼[0] - B[0]) / Y, (재기.왼[1] - B[1]) / Y];
    const ez = 재기.높이 || ex[0] * 1.13, det = ex[0] * ey[1] - ex[1] * ey[0];
    const 그림점 = (px, py) => [ox + px * s, oy + py * s];
    return {
      k: s * ex[0] / h, c: ez * h / ex[0], 그림: 이름, 바탕: 바탕 || '#FBF4EA', 자리: [ox, oy, iw * s, ih * s], 그림점,
      점: (x, y, z = 0) => 그림점(B[0] + x * ex[0] + y * ey[0], B[1] + x * ex[1] + y * ey[1] - z * ez),
      바닥: (sx, sy) => { const u = (sx - ox) / s - B[0], v = (sy - oy) / s - B[1]; return [(u * ey[1] - v * ey[0]) / det, (v * ex[0] - u * ex[1]) / det]; }
    };
  };
  G.배경 = (g, v) => { g.fillStyle = v.바탕; g.fillRect(0, 0, G.W, G.H); const im = G.그림(v.그림); if (im) g.drawImage(im, ...v.자리); };
  /* 가까이 보기 배경: 그림이 화면을 꽉 덮게(넘치는 곳은 잘림). 그림의 '기준'(비율 점)을 화면의 '화면'(비율 점)에 맞추고,
     어느 쪽도 빈 곳이 안 보이게 필요한 만큼 키운다. 양옆 30px 여유 → 층을 좌우로 흔들어도 괜찮다
     덮기자리: 그림을 아직 안 불러왔어도(목록 크기로) {x, y, w, h, 점(비율x, 비율y) → 화면}. 목록에 없으면 null · 덮기: 그리고 자리를 돌려줌 */
  G.덮기자리 = (이름, 기준 = [0.5, 0.5], 화면 = [0.5, 0.5]) => {
    const k = G.그림있음(이름) && (window.게임그림크기 || {})[이름]; if (!k) return null;
    const [iw, ih] = k, [bx, by] = 기준, X = G.W * 화면[0], Y = G.H * 화면[1], m = 30;
    const s = Math.max((G.W + 2 * m) / iw, G.H / ih, (X + m) / (bx * iw), (G.W - X + m) / ((1 - bx) * iw), Y / (by * ih), (G.H - Y) / ((1 - by) * ih));
    const r = { x: X - bx * iw * s, y: Y - by * ih * s, w: iw * s, h: ih * s };
    r.점 = (fx, fy) => [r.x + fx * r.w, r.y + fy * r.h];
    return r;
  };
  G.덮기 = (g, 이름, 기준, 화면) => {
    const im = G.그림(이름), r = im && G.덮기자리(이름, 기준, 화면); if (!r) return null;
    g.drawImage(im, r.x, r.y, r.w, r.h); return r;
  };
  // 투명 그림 하나를 발끝(x, y) 기준 높이 h로 세워 그린다. 목록에 없거나 아직 안 불러졌으면 false → 부르는 쪽이 도형으로
  G.세워 = (g, 이름, x, y, h, 뒤집기, 테두리) => {   // 테두리 = 둘레에 두를 색(없어도 됨)
    const im = 테두리 ? G.두른그림(이름, 테두리) : G.그림(이름); if (!im) return false;
    const w = h * im.width / im.height;
    g.save(); g.translate(x, y); if (뒤집기) g.scale(-1, 1); g.drawImage(im, -w / 2, -h, w, h); g.restore(); return true;
  };

  /* ── 그리기 도우미 ── */
  G.다각형 = (g, pts, fill, stroke, lw = 2) => {
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  };
  // 쿼터뷰 상자: 보이는 세 면. 색 = [위, 왼쪽 앞(빛 받는 면), 오른쪽 앞(조금 어두운 면)]
  G.상자 = (g, v, x0, y0, z0, x1, y1, z1, 색) => {
    const P = v.점;
    G.다각형(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], 색[1]);
    G.다각형(g, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], 색[2]);
    G.다각형(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], 색[0]);
  };
  G.그림자 = (g, x, y, rx, ry) => { if (G.가벼움) return;   // 가벼운 화면: 바닥 그림자 생략
    g.fillStyle = 'rgba(51,36,26,.16)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  G.둥근네모 = (g, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  };
  // 화면 위 안내 글씨: 흰 테두리를 둘러 어떤 배경에서도 읽히게. 360px 폭에서 18px 이상
  G.글씨 = (g, t, x, y, 크기 = 20, 색 = '#33241A') => {
    g.font = `800 ${Math.max(18, 크기) * (G.천천히 || G.크게 ? 1.15 : 1)}px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
    { const 넘침 = g.measureText(t).width / (G.W - 16); if (넘침 > 1) g.font = g.font.replace(/[\d.]+px/, v => parseFloat(v) / 넘침 + 'px'); }   // 좁은 화면에서 글이 잘리지 않게
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(t, x, y);
    g.fillStyle = 색; g.fillText(t, x, y);
  };
  /* ── 눈에 띄는 표시 ── 배경의 나무·살구색과 뚜렷이 다른 빨강 + 흰 테두리: 밝은 곳·어두운 곳, 아이·어르신 모두에게 보이게 */
  G.빨강 = '#D92B1A'; G.초록 = '#1B8A4B';
  // 두 겹 선: 길()이 놓은 선을 흰 테두리 위에 진한 색으로
  G.겹선 = (g, 굵기, 색, 길) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); 길(); g.lineWidth = 굵기 + 7; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 굵기; g.strokeStyle = 색; g.stroke(); };
  // '여기예요': 천천히 숨 쉬는 굵은 고리 + 이름표(말). r = 반지름 또는 [가로, 세로] · 아래 = 이름표를 고리 아래에
  G.여기 = (g, x, y, r, 말, 아래) => {
    const [rx, ry] = Array.isArray(r) ? r : [r, r], 숨 = 2.5 * Math.sin(G.때 * 4);
    g.save();
    G.겹선(g, 6, G.빨강, () => g.ellipse(x, y, rx + 숨, ry + 숨, 0, 0, 7));
    if (말) {
      const 크기 = 20 * (G.천천히 || G.크게 ? 1.15 : 1), 쪽 = 아래 ? 1 : -1, 끝 = y + 쪽 * (ry + 9 + (G.조용히 ? 0 : 4 * Math.abs(Math.sin(G.때 * 3))));
      g.font = `800 ${크기}px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(말).width + 22, h = 크기 + 13, cx = Math.min(G.W - w / 2 - 5, Math.max(w / 2 + 5, x)), cy = 끝 + 쪽 * (10 + h / 2);
      const 꼴 = [() => G.둥근네모(g, cx - w / 2, cy - h / 2, w, h, 10), () => { g.beginPath(); g.moveTo(x - 9, 끝 + 쪽 * 11); g.lineTo(x, 끝); g.lineTo(x + 9, 끝 + 쪽 * 11); g.closePath(); }];
      g.strokeStyle = '#fff'; g.lineWidth = 6; for (const f of 꼴) { f(); g.stroke(); }
      g.fillStyle = G.빨강; for (const f of 꼴) { f(); g.fill(); }
      g.fillStyle = '#fff'; g.fillText(말, cx, cy + 1);
    }
    g.restore();
  };
  // 게임 속 네모 단추 r = {x, y, w, h}: 글 1~2줄. 꼴 = '' · '맞음'(O) · '틀림'(붉은 테두리) · '할일'(지금 누를 것: 초록 바탕)
  G.안 = (r, p) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
  G.단추 = (g, r, 글, 꼴) => {
    g.fillStyle = 꼴 === '할일' ? '#CFEFDB' : 꼴 === '틀림' ? '#F7E3D6' : 꼴 === '맞음' ? '#EAF5EE' : '#fff'; G.둥근네모(g, r.x, r.y, r.w, r.h, 18); g.fill();
    g.strokeStyle = 꼴 === '틀림' ? '#A9482F' : 꼴 ? G.초록 : '#9C8470'; g.lineWidth = 꼴 === '할일' ? 5 : 3; g.stroke();
    글.forEach((t, i) => G.글씨(g, t, r.x + r.w / 2 + (꼴 === '맞음' ? 12 : 0), r.y + r.h * (글.length > 1 ? 0.33 + i * 0.34 : 0.5), 21));
    if (꼴 === '맞음') G.표시(g, r.x + 20, r.y + r.h / 2, true, 9);
  };
  // 할 일 손가락 힌트 h = { 점, 끌어?, 왕복?, 옆?(손을 오른쪽에 눕힘) }: 누를 곳을 손이 톡 누르고 고리가 퍼진다. 끌기면 굵은 화살표를 따라 손이 움직인다(1.6초에 한 번 — 깜빡임 기준 아래)
  G.손가락 = (g, h, t) => {
    const p = (t % 1.6) / 1.6, [x0, y0] = h.점, [x1, y1] = h.끌어 || h.점, k = Math.min(1.5, Math.max(0.85, G.W / 430));
    const e = !h.끌어 ? 0 : h.왕복 ? (1 - Math.cos(p * 6.283)) / 2 : Math.min(1, Math.max(0, (p - 0.15) / 0.6)), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e;
    g.save();
    if (h.끌어) {   // 몸통 + 둥근 세모 촉. 촉은 손끝보다 조금 앞에 있어 손에 가리지 않는다
      const w = Math.atan2(y1 - y0, x1 - x0), 자리 = (x, y, w, d, 옆) => [x + d * Math.cos(w) - 옆 * Math.sin(w), y + d * Math.sin(w) + 옆 * Math.cos(w)];
      const 촉들 = h.왕복 ? [[x1, y1, w], [x0, y0, w + Math.PI]] : [[x1, y1, w]];
      const 길 = () => { g.beginPath(); g.moveTo(...(h.왕복 ? 자리(x0, y0, w, 4, 0) : [x0, y0])); g.lineTo(...자리(x1, y1, w, -4, 0)); };
      const 촉 = () => { g.beginPath(); for (const [x, y, w] of 촉들) { g.moveTo(...자리(x, y, w, 24, 0)); g.lineTo(...자리(x, y, w, 0, 13)); g.lineTo(...자리(x, y, w, 0, -13)); g.closePath(); } };
      g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff';
      if (!G.가벼움) { g.shadowColor = 'rgba(70,40,24,.35)'; g.shadowBlur = 8; g.shadowOffsetY = 4; }
      길(); g.lineWidth = 18; g.stroke(); 촉(); g.lineWidth = 13; g.stroke(); g.shadowColor = 'transparent';
      g.strokeStyle = g.fillStyle = G.빨강; 길(); g.lineWidth = 11; g.stroke(); 촉(); g.lineWidth = 6; g.stroke(); g.fill();
    } else { g.globalAlpha = 1 - p; G.겹선(g, 5, G.빨강, () => g.arc(x0, y0, 14 + 34 * p, 0, 7)); g.globalAlpha = 1; }
    const 손 = G.그림('가리키는손');   // 손끝 = 그림의 (0.365, 0.1)
    if (손) {
      const 높 = 128 * k * (h.끌어 ? 1 : 1 - 0.1 * Math.sin(p * Math.PI)), 폭 = 높 * 손.width / 손.height;
      g.translate(x, y); if (!h.옆 && Math.max(x0, x1) > G.W * 0.62) g.scale(-1, 1);   // 오른쪽을 가리킬 땐 왼손으로(화면 밖으로 나가지 않고 옆 표시를 덜 가리게)
      g.rotate(h.옆 ? -1.45 : y0 > G.H * 0.8 ? -1.05 : -0.35);   // 화면 아래쪽에서는 옆에서 가리킨다(손이 화면 밖으로 나가지 않게)
      g.drawImage(손, -폭 * 0.365, -높 * 0.1, 폭, 높);
    }
    g.restore();
  };
  // 그림 둘레에 테두리를 두른 것(한 번만 만들어 둔다): 배경과 색이 비슷한 그림을 도드라지게
  const 두른것 = {};
  G.두른그림 = (이름, 색 = '#fff') => {
    const im = G.그림(이름), 열쇠 = 이름 + 색; if (!im || 두른것[열쇠]) return im && 두른것[열쇠];
    const c = document.createElement('canvas'), 폭 = Math.round(im.naturalHeight * 0.022); c.width = im.naturalWidth + 폭 * 2; c.height = im.naturalHeight + 폭 * 2;
    const q = c.getContext('2d'); for (let i = 0; i < 20; i++) q.drawImage(im, 폭 + 폭 * Math.cos(i * 0.314), 폭 + 폭 * Math.sin(i * 0.314));
    q.globalCompositeOperation = 'source-in'; q.fillStyle = 색; q.fillRect(0, 0, c.width, c.height);
    q.globalCompositeOperation = 'source-over'; q.drawImage(im, 폭, 폭); return (두른것[열쇠] = c);
  };
  // 정답·오답 표시: 색만이 아니라 O·X 모양으로도
  G.표시 = (g, x, y, 맞음, r = 16) => {
    g.lineCap = 'round'; g.lineWidth = r * 0.42 + 4; g.strokeStyle = 'rgba(255,255,255,.95)';
    const 그림 = () => { g.beginPath(); if (맞음) g.arc(x, y, r, 0, 7); else { g.moveTo(x - r * 0.8, y - r * 0.8); g.lineTo(x + r * 0.8, y + r * 0.8); g.moveTo(x + r * 0.8, y - r * 0.8); g.lineTo(x - r * 0.8, y + r * 0.8); } g.stroke(); };
    그림(); g.lineWidth = r * 0.42; g.strokeStyle = 맞음 ? '#2E7D5B' : '#A9482F'; 그림();
  };
  /* ── 특수효과 ── 알갱이(별·연기·종이) · 퍼지는 고리. 흐름.js 가 돌리고 판 위에 그린다. 게임은 G.알갱이 · G.반짝 을 부르기만
     가벼운 화면: 고리만 남긴다 · '움직임 줄이기': 알갱이를 줄인다 · 번쩍이는 효과는 쓰지 않는다(광과민) */
  const 알들 = [];
  G.때 = 0;   // 그림이 움직이는 시계(흐름.js 가 늘 돌린다). 판 시계 s.t 는 손대기 전에 멈춰 있어, 불·연기·눈은 이걸로 움직인다
  G.가끔 = (dt, 초당) => Math.random() < dt * 초당;
  G.알갱이 = o => {
    if (o.모양 !== '고리' && (G.가벼움 || 알들.length > 140 || (G.조용히 && Math.random() < 0.6))) return;
    알들.push({ vx: 0, vy: 0, 무게: 0, 크기: 3, 삶: 0.8, 색: '#fff', 진하기: 1, 모양: '원', 돌: Math.random() * 6.28, t: 0, ...o });
  };
  G.효과비움 = () => { 알들.length = 0; };
  G.효과갱신 = dt => {
    for (const a of 알들) { a.t += dt; a.vy += a.무게 * dt; a.x += a.vx * dt; a.y += a.vy * dt; }
    for (let i = 알들.length - 1; i >= 0; i--) if (알들[i].t >= 알들[i].삶) 알들.splice(i, 1);
  };
  G.효과그리기 = g => {
    for (const a of 알들) {
      const p = a.t / a.삶, r = a.크기;
      g.save(); g.translate(a.x, a.y); g.globalAlpha = a.진하기 * Math.min(1, (1 - p) * 2); g.fillStyle = g.strokeStyle = a.색;
      if (a.모양 === '고리') { g.lineWidth = 1 + 6 * (1 - p); g.beginPath(); g.arc(0, 0, r * (0.3 + 0.7 * Math.sqrt(p)), 0, 7); g.stroke(); }
      else if (a.모양 === '종이') { g.rotate(a.돌 + a.t * 4); g.scale(1, Math.cos(a.돌 + a.t * 7)); g.fillRect(-r, -r * 0.6, r * 2, r * 1.2); }
      else if (a.모양 === '별') { g.rotate(a.돌); g.beginPath(); for (let i = 0; i < 8; i++) { const q = r * (i % 2 ? 0.32 : 1), w = i * Math.PI / 4; g.lineTo(Math.cos(w) * q, Math.sin(w) * q); } g.fill(); }
      else { g.beginPath(); g.arc(0, 0, a.모양 === '연기' ? r * (1 + p * 1.6) : r, 0, 7); g.fill(); }
      g.restore();
    }
  };
  G.반짝 = (x, y, 색 = '#FFC83D', 수 = 10) => {
    G.알갱이({ x, y, 모양: '고리', 크기: 54, 삶: 0.5, 색 });
    for (let i = 0; i < 수; i++) { const w = i / 수 * 6.28 + Math.random() * 0.4, v = 90 + Math.random() * 90; G.알갱이({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, 무게: 120, 크기: 5 + Math.random() * 5, 삶: 0.55 + Math.random() * 0.3, 모양: '별', 색: i % 3 ? 색 : '#fff' }); }
  };
  G.꽃가루 = () => { for (let i = 0; i < 70; i++) G.알갱이({ x: Math.random() * G.W, y: -10 - Math.random() * G.H * 0.25, vx: (Math.random() - 0.5) * 70, vy: 120 + Math.random() * 150, 무게: 60, 크기: 4 + Math.random() * 4, 삶: 2 + Math.random(), 모양: '종이', 색: ['#EE8A4F', '#F6C35E', '#5BA67C', '#6E9CC7', '#E58A8A', '#fff'][i % 6] }); };
  // 내리는 눈: 알갱이를 쌓지 않고 시계로 자리를 셈한다(처음부터 하늘 가득). 크고 가까운 눈일수록 빨리 떨어진다
  G.눈내림 = (g, 수 = 40) => {
    if (G.가벼움) return; if (G.조용히) 수 /= 3;
    g.fillStyle = 'rgba(255,255,255,.9)'; g.strokeStyle = 'rgba(120,145,175,.35)'; g.lineWidth = 1;
    for (let i = 0; i < 수; i++) {
      const a = (i * 0.618) % 1, 가까움 = 0.4 + 0.6 * ((i * 0.377) % 1), y = (a * 7 % 1 * G.H + G.때 * (40 + 60 * 가까움)) % (G.H + 20) - 10, x = (a * G.W + Math.sin(G.때 * 0.8 + i) * 16 + G.W) % G.W;
      g.beginPath(); g.arc(x, y, 1.4 + 2.6 * 가까움, 0, 7); g.fill(); g.stroke();
    }
  };
  // 전화·알림 신호: (x, y)에서 위로 퍼지는 호 세 줄
  G.신호 = (g, x, y, 크기 = 26, 색 = '46,125,91') => {
    g.lineCap = 'round'; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const p = (G.때 * 0.8 + i / 3) % 1; g.strokeStyle = `rgba(${색},${1 - p})`; g.beginPath(); g.arc(x, y, 6 + 크기 * p, -2.3, -0.84); g.stroke(); }
  };
  // 불빛 번짐: 가운데가 진하고 가장자리가 투명한 동그라미. 색 = 'r,g,b'
  G.빛 = (g, x, y, r, 색, 진하기) => { const 빛 = g.createRadialGradient(x, y, 0, x, y, r); 빛.addColorStop(0, `rgba(${색},${진하기})`); 빛.addColorStop(1, `rgba(${색},0)`); g.fillStyle = 빛; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  // 거리
  G.거리 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // 깊이 정렬: [깊이, 그리기함수] 목록을 뒤(작은 깊이)부터 그린다 → 앞의 것이 위에 덮인다
  G.깊이그리기 = 목록 => { 목록.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f()); };

  /* ── 주인공 '나' ── 대피계획 가족 카드의 '나'(짧은 갈색 머리, 겨자색 후드티)
     그림(나-앞 · 나-뒤)이 있으면 그림, 없으면 도형. 발끝(x, y)에 맞춰 키 h(px)로 그린다.
     움직임은 그림 한 장을 통통 튀기고 기울이기만 한다(동작 그림 여러 장 X). 좌우 뒤집기로 4방향
     가슴손 = 두 손을 가슴 앞에 모은 그림(인파 밀집)
     자세 덧그림(그림이 있어도 위에 얹는다): 입막음(소매로 코·입) · 가방(머리 위) · 손(주머니에서 뺀 두 손) · 낮춤(몸 낮추기) */
  G.사람 = (g, x, y, h, o = {}) => {
    const 튐 = o.튐 ? Math.abs(Math.sin((o.t || 0) * 10)) * h * 0.06 : 0;
    // 자세 그림(겨울옷 · 웅크림 · 낮춤 · 가방)이 있으면 그 그림 한 장, 없으면 앞·뒤 그림(또는 도형) + 덧그림
    const 자세 = o.가슴손 ? '나-가슴손' : o.겨울 ? (o.손 ? '나-겨울-손' : '나-겨울-주머니') : o.웅크림 ? '나-웅크림' : (o.낮춤 || o.입막음) ? '나-낮춤' : o.가방 ? '나-가방' : null;   // 나-낮춤 = 소매로 코·입을 막은 그림
    const 자세그림 = 자세 && G.그림(자세);
    const im = 자세그림 || G.그림(o.뒤 ? '나-뒤' : '나-앞');
    G.그림자(g, x, y, h * 0.22, h * 0.07);
    g.save(); g.translate(x, y - 튐); g.rotate(o.기울 || 0);
    if (o.뒤집기) g.scale(-1, 1);
    if (자세그림) { const hh = h * (o.웅크림 ? 0.66 : o.낮춤 ? 0.78 : o.입막음 ? 0.88 : o.가방 ? 1.1 : 1), w = hh * im.naturalWidth / im.naturalHeight; g.drawImage(im, -w / 2, -hh, w, hh); g.restore(); return; }
    if (o.웅크림) g.scale(1.08, 0.62);
    else if (o.낮춤) { g.rotate(o.뒤집기 ? -0.35 : 0.35); g.scale(1, 0.72); }
    if (im) { const w = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, -w / 2, -h, w, h); }
    else {
      const u = h / 100;
      g.fillStyle = '#F4F1EC'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 9 * u, -3 * u, 8 * u, 4 * u, 0, 0, 7); g.fill(); }   // 흰 운동화
      g.fillStyle = '#CDB896'; for (const sx of [-1, 1]) { G.둥근네모(g, sx * 9 * u - 6 * u, -32 * u, 12 * u, 30 * u, 5 * u); g.fill(); } // 베이지 바지
      g.fillStyle = '#D6A63E'; G.둥근네모(g, -21 * u, -64 * u, 42 * u, 36 * u, 13 * u); g.fill();                                   // 겨자색 후드티
      g.fillStyle = '#C39231'; G.둥근네모(g, -21 * u, -36 * u, 42 * u, 7 * u, 3 * u); g.fill();
      g.fillStyle = '#F2C9A6'; g.beginPath(); g.arc(0, -80 * u, 19 * u, 0, 7); g.fill();                                              // 얼굴
      g.fillStyle = '#6B4A2E'; g.beginPath();                                                                                         // 머리카락
      if (o.뒤) g.arc(0, -81 * u, 19.5 * u, 0, 7); else { g.arc(0, -83 * u, 19.5 * u, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); }
      g.fill();
      if (o.뒤) { g.fillStyle = '#C39231'; G.둥근네모(g, -13 * u, -66 * u, 26 * u, 12 * u, 6 * u); g.fill(); }                        // 후드
      else {
        g.fillStyle = '#33241A'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 7 * u, -79 * u, 2.2 * u, 0, 7); g.fill(); }   // 눈
        g.fillStyle = 'rgba(232,140,130,.45)'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 11 * u, -73 * u, 3.5 * u, 0, 7); g.fill(); }
      }
    }
    const u = h / 100;
    if (o.손) for (const sx of [-1, 1]) {   // 주머니에서 뺀 두 팔: 몸 옆으로 살짝 벌려 균형
      g.fillStyle = '#D6A63E'; g.save(); g.translate(sx * 20 * u, -60 * u); g.rotate(-sx * 0.5); G.둥근네모(g, -5 * u, 0, 10 * u, 28 * u, 5 * u); g.fill();
      g.fillStyle = '#F2C9A6'; g.beginPath(); g.arc(0, 30 * u, 5.5 * u, 0, 7); g.fill(); g.restore();
    }
    if (o.입막음) {   // 소매로 코와 입을 막은 팔
      g.fillStyle = '#C39231'; g.beginPath(); g.ellipse(2 * u, -72 * u, 15 * u, 8 * u, -0.15, 0, 7); g.fill();
      g.strokeStyle = '#C39231'; g.lineWidth = 9 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(16 * u, -70 * u); g.lineTo(20 * u, -48 * u); g.stroke();
    }
    if (o.가방) {   // 가방을 머리 위로
      g.strokeStyle = '#D6A63E'; g.lineWidth = 8 * u; g.lineCap = 'round';
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 18 * u, -60 * u); g.lineTo(sx * 22 * u, -100 * u); g.stroke(); }
      g.fillStyle = '#5F7FA3'; G.둥근네모(g, -27 * u, -116 * u, 54 * u, 22 * u, 7 * u); g.fill();
      g.fillStyle = '#4A6789'; g.fillRect(-27 * u, -100 * u, 54 * u, 6 * u);
    }
    g.restore();
  };

  /* ── 그림: img/목록.js(window.게임그림)에 있는 것만 부른다. 없으면 null → 부르는 쪽이 도형으로 그린다 ── */
  const 그림들 = {};
  G.그림 = 이름 => {
    if (!(이름 in 그림들)) {
      그림들[이름] = null;
      const src = (window.게임그림 || {})[이름];
      if (src && typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { 그림들[이름] = im; }; im.src = src; }
    }
    return 그림들[이름];
  };

  /* ── 짧은 효과음: 파일 없이 WebAudio로 만든다(성공·아차·버튼·박자). 첫 터치 때 깨운다 ── */
  let ac = null;
  G.소리켬 = true;
  G.소리깨우기 = () => {
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* 소리 없이 계속 */ }
  };
  G.소리통 = () => (G.소리켬 && ac && ac.state === 'running' ? ac : null);   // 탈출-소리.js 가 음악을 얹는 곳
  G.소리재우기 = () => { try { if (ac) ac.suspend(); } catch (e) { /* 무시 */ } };
  function 음(f, at, len, type, vol, f2) {
    const o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + len);
    v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(vol, at + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(v); v.connect(ac.destination); o.start(at); o.stop(at + len + 0.03);
  }
  let 잡음판 = null;
  function 잡음(at, len, vol, f, type = 'lowpass') {   // 우르르(낮은 소리) · 치익(높은 소리)
    if (!잡음판) { 잡음판 = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = 잡음판.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const n = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain();
    n.buffer = 잡음판; n.loop = true; q.type = type; q.frequency.value = f;
    v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(vol, at + len * 0.3); v.gain.linearRampToValueAtTime(0.0001, at + len);
    n.connect(q); q.connect(v); v.connect(ac.destination); n.start(at); n.stop(at + len + 0.03);
  }
  const 소리표 = {
    좋아: at => { 음(784, at, 0.09, 'triangle', 0.18); 음(1175, at + 0.08, 0.16, 'triangle', 0.18); },
    팡: at => { [523, 659, 784, 1047].forEach((f, i) => 음(f, at + i * 0.08, 0.22, 'triangle', 0.18)); 잡음(at + 0.24, 0.35, 0.05, 5000, 'highpass'); },
    우르르: at => 잡음(at, 0.9, 0.5, 90),
    치익: at => 잡음(at, 0.25, 0.09, 3500, 'highpass'),
    뽀득: at => 잡음(at, 0.09, 0.16, 1800, 'bandpass'),
    끼익: at => 음(980, at, 0.35, 'sawtooth', 0.05, 620),
    박: at => { 음(1250, at, 0.05, 'triangle', 0.32); 음(625, at, 0.08, 'sine', 0.2); },   // 가슴압박 박자(나무 딱 소리)
    누름: at => 음(190, at, 0.1, 'sine', 0.32, 95),
    핀: at => 음(1400, at, 0.08, 'triangle', 0.2, 2600),
    명령: at => { 음(523, at, 0.1, 'triangle', 0.2); 음(659, at + 0.08, 0.1, 'triangle', 0.2); 음(784, at + 0.16, 0.16, 'triangle', 0.2); },
    성공: at => { 음(660, at, 0.12, 'triangle', 0.22); 음(990, at + 0.1, 0.2, 'triangle', 0.22); },
    아차: at => 음(330, at, 0.42, 'triangle', 0.22, 196),
    딸깍: at => 음(900, at, 0.03, 'square', 0.05),
    톡: at => 음(520, at, 0.06, 'triangle', 0.22, 380),
    쓱: at => 음(2000, at, 0.07, 'sawtooth', 0.04, 900),
    경보: at => { for (let i = 0; i < 3; i++) 음(880, at + i * 0.32, 0.16, 'square', 0.06); }   // 화재경보(짧게 세 번, 1초에 3번 이하)
  };
  // 짧은 떨림(되는 휴대폰만). 소리를 끄면 떨림도 꺼진다
  G.진동 = ms => { try { if (G.소리켬 && ac && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* 떨림 없이 계속 */ } };
  G.소리 = (이름, 뒤 = 0) => {
    if (!G.소리켬 || !ac || ac.state !== 'running') return;
    try { 소리표[이름](ac.currentTime + Math.max(0, 뒤)); } catch (e) { /* 무시 */ }
  };
})();
