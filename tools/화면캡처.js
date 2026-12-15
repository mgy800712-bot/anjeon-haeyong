/* 소개·공모전용 화면 사진: 폰(375x812, 2배 선명) 화면 7장 + A4 계획서 모양 + 폰 요약 그림
   실행:  node tools/화면캡처.js <저장할 폴더>
   엣지(없으면 크롬)를 화면 없이 띄워 대피계획/index.html 을 file:// 로 열고 실제로 답을 눌러 가며 찍는다.
   인쇄시험.js 와 같은 방식(바깥 라이브러리 없음). 입력한 내용은 이 사진에만 남는다. */
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe']
  .find(p => fs.existsSync(p));
const PORT = 9455, MM = 96 / 25.4, PLAN_W = 190;   // A4에서 좌우 여백 10mm씩 뺀 너비(mm)
const wait = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  if (!EXE) throw new Error('엣지나 크롬을 찾지 못했어요');
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), '안전해용-캡처-'));
  const proc = spawn(EXE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    let list;
    for (let i = 0; i < 100 && !list; i++) {
      try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch (e) { await wait(100); }
    }
    const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl), pending = new Map();
    let id = 0;
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    const send = (method, params = {}) => new Promise((ok, no) => {
      pending.set(++id, m => (m.error ? no(new Error(m.error.message)) : ok(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
    const ev = async expr => {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const phone = () => send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
    const shot = async name => {
      await wait(600);   // 화면 바뀜 움직임·그림 불러오기
      const s = await send('Page.captureScreenshot', {});
      fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64'));
      console.log(name);
    };

    await phone();
    await send('Page.navigate', { url: pathToFileURL(path.join(ROOT, '대피계획/index.html')).href });
    await wait(1500);
    await ev(`window.__n = s => s.replace(/\\s+/g, ' ').trim();
      window.__c = async t => {
        const b = [...document.querySelectorAll('#screen button')].find(b => __n(b.textContent).startsWith(t));
        if (!b) throw new Error(t + ' 단추 없음 @ ' + document.querySelector('h1').textContent);
        b.click(); await new Promise(r => setTimeout(r, 700)); scrollTo(0, 0);
      }; 1`);
    await shot('01 시작');
    await ev(`__c('시작하기')`); await shot('02 집 종류');
    await ev(`(async () => { await __c('아파트'); const i = document.querySelector('#floor'); i.value = '12';
      i.dispatchEvent(new Event('input', { bubbles: true })); await __c('다음'); })()`);
    await shot('03 피난시설');
    // 시연 대본과 같은 답: 아파트 12층(완강기는 안 물음) · 대피공간만 있어요 · 소화기 현관 · 감지기 있어요 · 할머니 도움 필요
    await ev(`(async () => { let g = 0; while (!/소화기/.test(document.querySelector('h1').textContent) && g++ < 12) {
      const h = document.querySelector('h1').textContent, t = [...document.querySelectorAll('#screen button')].map(b => __n(b.textContent));
      await __c(/대피공간/.test(h) ? '있어요' : t.find(x => x.startsWith('없어요')) ? '없어요' : '다음'); } })()`);
    await shot('04 소화기');
    await ev(`(async () => { await __c('있어요'); await __c('현관'); await __c('있어요');   // 위치를 고르면 바로 다음 질문(감지기)
      for (const k of ['나', '엄마', '할머니', '아이', '반려동물']) await __c(k);
      [...document.querySelectorAll('.member')].find(c => c.textContent.includes('할머니')).querySelector('input[type=checkbox]').click();
      await new Promise(r => setTimeout(r, 300)); scrollTo(0, 0); })()`);
    await shot('05 가족');
    await ev(`(async () => { await __c('다음'); await __c('단지 정문 앞'); })()`); await shot('06 만날 곳');
    await ev(`(async () => { await __c('다음'); await __c('학교 운동장'); await __c('계획서 만들기'); })()`); await shot('07 결과');

    // A4 계획서: 인쇄 모양을 쪽 나눔 없이 한 장으로
    const w = Math.round(PLAN_W * MM);
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 100, deviceScaleFactor: 2, mobile: false });
    const h = await ev('Math.ceil(document.documentElement.scrollHeight)');
    const a4 = await send('Page.captureScreenshot', { captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
    fs.writeFileSync(path.join(OUT, '08 A4 계획서.png'), Buffer.from(a4.data, 'base64'));
    console.log('08 A4 계획서');
    await send('Emulation.setEmulatedMedia', { media: '' });
    await phone();

    // 폰에 저장하는 요약 그림(1080x1920)
    const src = await ev(`(async () => { document.querySelector('[data-do="summary"]').click(); await new Promise(r => setTimeout(r, 300));
      const i = document.querySelector('.summary img'); await i.decode(); return i.src; })()`);
    fs.writeFileSync(path.join(OUT, '09 폰 요약 그림.png'), Buffer.from(src.split(',')[1], 'base64'));
    console.log('09 폰 요약 그림');
    ws.close();
  } finally {
    proc.kill();
  }
}

main().catch(e => { console.error(e.message); process.exit(1); });
