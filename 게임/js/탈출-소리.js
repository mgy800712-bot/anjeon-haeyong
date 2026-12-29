/* 탈출해용!(불길 탈출) — 배경음악 · 효과음 · 불 소리
   음악: audio/*.js(Gemini 곡에서 자른 토막, tools/게임음악.py). 같은 박자의 '차분'과 '급함'을 함께 틀어 놓고, 불길이 가까우면 급함을 키운다.
         파일이 없으면 코드로 만든 음악(마림바 + 낮은 현 + 북)이 대신 난다. 연기를 마시면 물속처럼 먹먹해진다
   효과음: 소리 파일 없이 WebAudio 로 만든다
   불 소리: 가장 가까운 불의 거리만큼 커지고, 불이 있는 쪽(왼쪽·오른쪽)에서 들린다 */
(function () {
  'use strict';
  const G = window.게임;
  let 통 = null;   // 이 소리 장치(ctx)에 붙인 것들: 음악 → 거르개 → 모음, 효과음 → 모음

  function 준비(ctx) {
    if (통 && 통.ctx === ctx) return 통;
    const 모음 = ctx.createGain(), 누르개 = ctx.createDynamicsCompressor(), 거르개 = ctx.createBiquadFilter(), 음악 = ctx.createGain(), 효과 = ctx.createGain();
    모음.gain.value = 1.5; 누르개.threshold.value = -14; 누르개.ratio.value = 6; 거르개.type = 'lowpass'; 거르개.frequency.value = 18000; 음악.gain.value = 0.5; 효과.gain.value = 0.9;
    음악.connect(거르개); 거르개.connect(모음); 효과.connect(모음); 모음.connect(누르개); 누르개.connect(ctx.destination);
    const 잡 = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = 잡.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    통 = { ctx, 음악, 거르개, 효과, 잡, 불: null, 다음: 0, 칸: 0, 긴장: 0 };
    return 통;
  }
  const 쪽으로 = (t, 쪽, 곳) => { if (!쪽 || !t.ctx.createStereoPanner) return 곳; const p = t.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, 쪽)); p.connect(곳); return p; };
  function 감쇠(t, 노드, 곳, at, len, vol, 붙 = 0.005) { const v = t.ctx.createGain(); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(vol, at + 붙); v.gain.exponentialRampToValueAtTime(0.0001, at + len); 노드.connect(v); v.connect(곳); }
  function 톤(t, 곳, at, { f, f2, len, 꼴 = 'sine', vol, 붙 }) { const o = t.ctx.createOscillator(); o.type = 꼴; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + len); 감쇠(t, o, 곳, at, len, vol, 붙); o.start(at); o.stop(at + len + 0.02); }
  function 잡음(t, 곳, at, { f, f2, len, 꼴 = 'lowpass', q = 0.8, vol, 붙 }) { const n = t.ctx.createBufferSource(), b = t.ctx.createBiquadFilter(); n.buffer = t.잡; n.loop = true; b.type = 꼴; b.Q.value = q; b.frequency.setValueAtTime(f, at); if (f2) b.frequency.exponentialRampToValueAtTime(f2, at + len); n.connect(b); 감쇠(t, b, 곳, at, len, vol, 붙); n.start(at, Math.random()); n.stop(at + len + 0.02); }

  /* ── 음악 ── 한 마디 16칸, 여덟 마디 반복(라단조 느낌의 살금살금 → 쫓기는 가락) */
  const 높이 = m => 440 * Math.pow(2, (m - 69) / 12);
  const 뿌리 = [45, 41, 38, 40, 45, 43, 41, 40], 화음 = [[57, 60, 64], [57, 60, 65], [57, 62, 65], [56, 59, 64], [57, 60, 64], [55, 59, 62], [57, 60, 65], [56, 59, 64]];
  const 가락 = [
    [69, 0, 0, 72, 0, 0, 76, 0, 75, 0, 76, 0, 72, 0, 69, 0], [69, 0, 0, 72, 0, 0, 77, 0, 76, 0, 77, 0, 72, 0, 69, 0],
    [65, 0, 0, 69, 0, 0, 74, 0, 73, 0, 74, 0, 69, 0, 65, 0], [68, 0, 0, 71, 0, 0, 76, 0, 75, 0, 76, 0, 74, 0, 71, 0],
    [76, 0, 76, 0, 0, 72, 0, 69, 0, 0, 72, 0, 76, 0, 0, 0], [74, 0, 74, 0, 0, 71, 0, 67, 0, 0, 71, 0, 74, 0, 0, 0],
    [72, 0, 72, 0, 0, 69, 0, 65, 0, 0, 69, 0, 72, 0, 0, 0], [71, 0, 0, 74, 0, 0, 76, 0, 0, 80, 0, 0, 83, 0, 80, 0]];
  const 낮은 = [0, null, null, 0, null, null, 12, null, 0, null, null, 7, null, null, 12, null];
  function 한칸(t, at, 칸, 긴, 쉬움) {   // 쉬움: 시작·끝 화면(마림바와 낮은음만)
    const 마디 = (칸 >> 4) % 8, i = 칸 % 16, 곳 = t.음악, m = 가락[마디][i];
    if (m) { 톤(t, 곳, at, { f: 높이(m), len: 0.42, vol: 쉬움 ? 0.16 : 0.2 }); 톤(t, 곳, at, { f: 높이(m) * 4, len: 0.07, vol: 0.05 }); if (긴 > 0.7) 톤(t, 곳, at, { f: 높이(m + 12), len: 0.2, 꼴: 'triangle', vol: 0.05 }); }
    if (낮은[i] !== null) 톤(t, 곳, at, { f: 높이(뿌리[마디] + 낮은[i]), len: 0.24, 꼴: 'triangle', vol: 쉬움 ? 0.16 : 0.27 });
    if (쉬움) return;
    if (i % 8 === 0 || (긴 > 0.45 && i % 4 === 0) || (긴 > 0.75 && i === 14)) 톤(t, 곳, at, { f: 150, f2: 44, len: 0.16, vol: 0.55 });
    if (긴 > 0.25 && i % 8 === 4) { 잡음(t, 곳, at, { f: 1900, 꼴: 'bandpass', len: 0.12, vol: 0.2 + 0.12 * 긴 }); 톤(t, 곳, at, { f: 210, f2: 150, len: 0.09, 꼴: 'triangle', vol: 0.16 }); }
    if (i % (긴 > 0.6 ? 1 : 긴 > 0.12 ? 2 : 4) === 0) 잡음(t, 곳, at, { f: 7500, 꼴: 'highpass', len: i % 4 === 2 ? 0.06 : 0.03, vol: 0.05 + 0.05 * 긴 });
    if (긴 > 0.3 && i % 2 === 0) for (const n of 화음[마디]) 톤(t, 곳, at, { f: 높이(n), len: 0.11, 꼴: 'sawtooth', vol: 0.022 * 긴 * (i % 4 === 0 ? 1.4 : 1), 붙: 0.02 });
  }
  function 예약(t, 까지, 쉬움) { while (t.다음 < 까지) { 한칸(t, t.다음, t.칸, t.긴장, 쉬움); t.다음 += 60 / (쉬움 ? 96 : 108 + 34 * t.긴장) / 4; t.칸++; } }

  /* ── 음악 파일 ── */
  const 곡판 = 'v=0.11.2', 곡들 = {};   // 이름 → { 상태: '받는중' | '없음' | '됨', 길이, 앞, 부분: { 차분: AudioBuffer, 급함 } }
  const 차례 = ['탈출1', '탈출2'];   // 미리 받아 둘 곡. 다른 게임은 G.곡차례 로 바꾼다
  let 트는 = null;   // 지금 나오는 곡 { 이름, 통, 줄: { 차분: { n, v }, 급함 }, v }
  function 받기(이름) {
    if (곡들[이름]) return; const 곡 = 곡들[이름] = { 상태: '받는중' }, 없음 = () => { 곡.상태 = '없음'; };
    const 풀기 = () => {
      const o = (window.탈출음악 || {})[이름], ctx = G.소리통(); if (!o) return 없음(); if (!ctx) return setTimeout(풀기, 300);   // 손을 대서 소리가 풀린 뒤에
      곡.길이 = o.길이; 곡.앞 = o.앞; 곡.부분 = {}; let 남 = Object.keys(o.부분).length;
      for (const k of Object.keys(o.부분)) { const b = atob(o.부분[k]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); ctx.decodeAudioData(a.buffer, 소 => { 곡.부분[k] = 소; if (!--남) 곡.상태 = '됨'; }, 없음); }
      delete window.탈출음악[이름];
    };
    if ((window.탈출음악 || {})[이름]) return 풀기();
    const el = document.createElement('script'); el.src = `audio/${encodeURIComponent(이름)}.js?${곡판}`; el.onload = 풀기; el.onerror = 없음; document.head.appendChild(el);
  }
  function 멈추기(때, 걸림 = 0.35) { if (!트는) return; 트는.v.gain.setTargetAtTime(0, 때, 걸림 / 3); for (const k in 트는.줄) 트는.줄[k].n.stop(때 + 걸림 * 2); 트는 = null; }
  function 틀기(t, 이름, 때) {
    const 곡 = 곡들[이름], v = t.ctx.createGain(), 줄 = {}; v.gain.setValueAtTime(0.0001, 때); v.gain.exponentialRampToValueAtTime(0.5, 때 + 0.25); v.connect(t.음악);
    for (const k in 곡.부분) { const n = t.ctx.createBufferSource(), w = t.ctx.createGain(); n.buffer = 곡.부분[k]; n.loop = true; n.loopStart = 곡.앞; n.loopEnd = 곡.앞 + 곡.길이; w.gain.value = k === '차분' ? 1 : 0; n.connect(w); w.connect(v); n.start(때, 곡.앞); 줄[k] = { n, v: w }; }
    트는 = { 이름, 통: t, 줄, v, 급: false };
  }
  addEventListener('load', () => { if (G.소리켬) 받기((G.곡차례 || 차례)[0]); });   // 시작을 누르자마자 나오게 미리 받아 둔다(소리를 꺼 둔 사람은 받지 않는다)
  // 곡 고르고 섞기. 파일 음악이 나거나 곧 날 거면 true
  function 음악(t, o, 지금) {
    for (const 이름 of [o.곡, ...(G.곡차례 || 차례)]) { 받기(이름); if (곡들[이름].상태 === '받는중') break; }   // 하나씩 차례로 받는다
    const 곡 = 곡들[o.곡]; if (트는 && 트는.통 !== t) 트는 = null;
    if (곡.상태 !== '됨') { if (트는 && 트는.이름 !== o.곡) 멈추기(지금); return 곡.상태 !== '없음'; }
    if (!트는 || 트는.이름 !== o.곡) { 멈추기(지금); 틀기(t, o.곡, 지금 + (o.늦게 || 0.05)); }
    const 줄 = 트는.줄; if (줄.급함) {
      트는.급 = o.긴장 > (트는.급 ? 0.3 : 0.5);   // 자꾸 왔다 갔다 하지 않게 켜는 자리와 끄는 자리를 달리한다
      줄.차분.v.gain.setTargetAtTime(트는.급 ? 0 : 1, 지금, 0.35); 줄.급함.v.gain.setTargetAtTime(트는.급 ? 1 : 0, 지금, 0.3);
    }
    for (const k in 줄) 줄[k].n.playbackRate.setTargetAtTime(o.빠르기 || 1, 지금, 0.4);
    return true;
  }

  /* ── 효과음 ── */
  const 표 = {
    문닫음(t, o, a) { 잡음(t, o, a, { f: 700, f2: 110, len: 0.22, vol: 1.35 }); 톤(t, o, a, { f: 120, f2: 46, len: 0.24, vol: 1.27 }); 톤(t, o, a, { f: 340, f2: 190, len: 0.05, 꼴: 'square', vol: 0.18 }); 잡음(t, o, a + 0.09, { f: 2600, 꼴: 'highpass', len: 0.03, vol: 0.45 }); },
    문열림(t, o, a) { 잡음(t, o, a, { f: 2800, 꼴: 'highpass', len: 0.03, vol: 0.9 }); 톤(t, o, a + 0.03, { f: 210, f2: 320, len: 0.17, 꼴: 'sawtooth', vol: 0.15, 붙: 0.04 }); 잡음(t, o, a + 0.04, { f: 500, f2: 900, 꼴: 'bandpass', len: 0.16, vol: 0.42 }); },
    문탐(t, o, a) { 잡음(t, o, a, { f: 1100, f2: 160, len: 0.7, vol: 1.04 }); 톤(t, o, a, { f: 90, f2: 38, len: 0.5, vol: 0.78 }); for (let i = 0; i < 7; i++) 잡음(t, o, a + 0.05 + Math.random() * 0.6, { f: 2200 + Math.random() * 2500, 꼴: 'bandpass', len: 0.03, vol: 0.52 }); },
    발(t, o, a, 세 = 1) { 발번 ^= 1; 잡음(t, o, a, { f: 발번 ? 430 : 350, 꼴: 'bandpass', q: 1.2, len: 0.06, vol: 1.2 * 세 }); 톤(t, o, a, { f: 발번 ? 120 : 104, f2: 60, len: 0.05, vol: 0.64 * 세 }); },
    낮춤(t, o, a) { 잡음(t, o, a, { f: 1300, f2: 380, 꼴: 'bandpass', len: 0.18, vol: 0.72, 붙: 0.04 }); },
    일어섬(t, o, a) { 잡음(t, o, a, { f: 420, f2: 1400, 꼴: 'bandpass', len: 0.16, vol: 0.73, 붙: 0.04 }); },
    기침(t, o, a) { for (const [w, v] of [[0, 1], [0.19, 0.75]]) { 잡음(t, o, a + w, { f: 1050, f2: 600, 꼴: 'bandpass', q: 1.6, len: 0.11, vol: 1.8 * v }); 톤(t, o, a + w, { f: 270, f2: 180, len: 0.1, 꼴: 'sawtooth', vol: 0.3 * v }); } },
    뎀(t, o, a) { 잡음(t, o, a, { f: 3000, 꼴: 'highpass', len: 0.4, vol: 0.42 }); 톤(t, o, a, { f: 620, f2: 240, len: 0.2, 꼴: 'square', vol: 0.17 }); 톤(t, o, a, { f: 130, f2: 60, len: 0.2, vol: 0.7 }); },
    뜨거움(t, o, a) { 잡음(t, o, a, { f: 4200, 꼴: 'highpass', len: 0.35, vol: 0.31, 붙: 0.03 }); },
    뒤불(t, o, a) { 잡음(t, o, a, { f: 160, f2: 900, len: 0.55, vol: 0.9, 붙: 0.3 }); 잡음(t, o, a + 0.4, { f: 1400, f2: 180, len: 0.8, vol: 0.6 }); },
    수건(t, o, a) { 톤(t, o, a, { f: 600, f2: 1350, len: 0.09, vol: 0.3 }); 톤(t, o, a + 0.1, { f: 850, f2: 1800, len: 0.11, vol: 0.28 }); },
    아슬(t, o, a) { 잡음(t, o, a, { f: 500, f2: 3600, 꼴: 'bandpass', len: 0.28, vol: 0.3, 붙: 0.12 }); 톤(t, o, a + 0.08, { f: 1319, len: 0.5, 꼴: 'triangle', vol: 0.2 }); 톤(t, o, a + 0.15, { f: 1976, len: 0.6, 꼴: 'triangle', vol: 0.18 }); },
    심장(t, o, a) { 톤(t, o, a, { f: 150, f2: 90, len: 0.09, 꼴: 'triangle', vol: 0.45 }); 톤(t, o, a + 0.17, { f: 130, f2: 80, len: 0.09, 꼴: 'triangle', vol: 0.3 }); 톤(t, o, a, { f: 66, f2: 42, len: 0.14, vol: 0.95 }); 톤(t, o, a + 0.17, { f: 58, f2: 40, len: 0.14, vol: 0.65 }); },
    벨(t, o, a) { for (let i = 0; i < 34; i++) { const w = i * 0.05 + (i > 16 ? 0.25 : 0); 톤(t, o, a + w, { f: i % 2 ? 1850 : 2320, len: 0.07, 꼴: 'triangle', vol: 0.17 }); } },
    계단(t, o, a) { for (let i = 0; i < 5; i++) { 잡음(t, o, a + i * 0.11, { f: 420 - i * 45, 꼴: 'bandpass', len: 0.07, vol: 0.5 - i * 0.07 }); } [784, 988, 1319].forEach((f, i) => 톤(t, o, a + 0.05 + i * 0.09, { f, len: 0.35, 꼴: 'triangle', vol: 0.2 })); },
    층(t, o, a) { 톤(t, o, a, { f: 98, f2: 55, len: 0.7, vol: 0.7 }); 잡음(t, o, a, { f: 900, f2: 200, len: 0.35, vol: 0.35 }); },
    승강기(t, o, a) { 톤(t, o, a, { f: 988, len: 0.7, 꼴: 'triangle', vol: 0.25 }); 톤(t, o, a + 0.25, { f: 784, len: 0.8, 꼴: 'triangle', vol: 0.25 }); },
    단추(t, o, a) { 톤(t, o, a, { f: 520, f2: 760, len: 0.07, 꼴: 'triangle', vol: 0.5 }); },
    이김(t, o, a) { [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.54], [1047, 0.66]].forEach(([f, w]) => { 톤(t, o, a + w, { f, len: w > 0.6 ? 1.1 : 0.26, 꼴: 'triangle', vol: 0.3 }); 톤(t, o, a + w, { f: f / 2, len: 0.3, vol: 0.2 }); }); for (const f of [659, 784]) 톤(t, o, a + 0.66, { f, len: 1.1, 꼴: 'triangle', vol: 0.16 }); 잡음(t, o, a + 0.66, { f: 6000, 꼴: 'highpass', len: 0.9, vol: 0.09 }); },
    짐(t, o, a) { [[440, 0], [392, 0.2], [330, 0.4], [262, 0.62]].forEach(([f, w]) => 톤(t, o, a + w, { f, f2: f * 0.97, len: w > 0.5 ? 0.9 : 0.28, 꼴: 'triangle', vol: 0.26 })); 톤(t, o, a + 0.62, { f: 70, f2: 40, len: 0.6, vol: 0.5 }); }
  };
  let 발번 = 0;

  // 불 소리: 우르르(낮게) + 화르르(중간) 두 줄기를 켜 두고 크기와 쪽만 바꾼다
  function 불줄기(t) {
    const n = t.ctx.createBufferSource(), 낮 = t.ctx.createBiquadFilter(), 중 = t.ctx.createBiquadFilter(), v = t.ctx.createGain(), 중v = t.ctx.createGain(); n.buffer = t.잡; n.loop = true; 낮.type = 'lowpass'; 낮.frequency.value = 260; 중.type = 'bandpass'; 중.frequency.value = 850; 중.Q.value = 0.6; 중v.gain.value = 0.28; v.gain.value = 0;
    const p = t.ctx.createStereoPanner ? t.ctx.createStereoPanner() : t.ctx.createGain(); n.connect(낮); n.connect(중); 낮.connect(v); 중.connect(중v); 중v.connect(v); v.connect(p); p.connect(t.효과); n.start();
    return { v, 쪽: p.pan || null };
  }

  G.탈출소리 = {
    소리(이름, 쪽 = 0, 세기) { const ctx = G.소리통(); if (!ctx) return; const t = 준비(ctx); try { 표[이름](t, 쪽으로(t, 쪽, t.효과), ctx.currentTime + 0.005, 세기); } catch (e) { /* 소리 없이 계속 */ } },
    /* 매 장면 부른다. o = { 곡, 빠르기, 늦게(초), 쉬움(시작·끝 화면), 긴장 0~1, 먹먹 0~1, 불 0~1, 쪽 -1~1 } */
    돌리기(dt, o) {
      const ctx = G.소리통(); if (!ctx) return; const t = 준비(ctx), 지금 = ctx.currentTime;
      t.긴장 += (o.긴장 - t.긴장) * Math.min(1, dt * 1.6);
      if (!음악(t, { ...o, 긴장: t.긴장 }, 지금)) { if (t.다음 < 지금 - 0.1) t.다음 = 지금 + 0.06; 예약(t, 지금 + 0.16, o.쉬움); }   // 다음 < 지금: 처음이거나 화면을 내렸다 올렸을 때
      t.거르개.frequency.setTargetAtTime(18000 * Math.pow(0.035, Math.min(1, o.먹먹)), 지금, 0.15);
      if (!t.불) t.불 = 불줄기(t); t.불.v.gain.setTargetAtTime(o.불 * 0.75, 지금, 0.12); if (t.불.쪽) t.불.쪽.setTargetAtTime(o.쪽 * 0.8, 지금, 0.1);
      if (o.불 > 0.05 && Math.random() < dt * 11 * o.불) 잡음(t, 쪽으로(t, o.쪽 + (Math.random() - 0.5) * 0.4, t.효과), 지금, { f: 1500 + Math.random() * 3500, 꼴: 'bandpass', q: 2, len: 0.015 + Math.random() * 0.03, vol: 0.5 * o.불 });   // 타닥타닥
    },
    표, 톤, 잡음,   // 다른 게임이 제 효과음을 더할 때 쓴다(길터줘.js)
    시험: { 준비, 예약, 표, 곡들, 받기, 틀기, 트는것: () => 트는, 버림: () => { 통 = null; } }
  };
})();
