/* 게임 화면 사진(웹판 카톡 미리보기·소개용): 폰(390x844, 2배 선명)으로 게임을 열어 실제 화면을 찍는다
   실행:  node tools/게임캡처.js <저장할 폴더> [--교육용] [이름=주소뒤 ...]
          이름을 안 주면 시작 · 마을 · 미니게임 18종(mg01~mg18, 시작하고 2초 뒤)을 찍는다.  예) mg01=?mg=1  마을=?마을  대피=../대피계획/index.html
          --교육용: 배포/게임교육용(tools/게임배포.py 가 만듦)을 인터넷을 끊고 연다. 스크립트 오류가 하나라도 나면 실패
   엣지(없으면 크롬)를 화면·소리 없이 띄워 게임/index.html 을 file:// 로 연다(화면캡처.js 와 같은 방식). */
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe']
  .find(p => fs.existsSync(p));
const PORT = 9456;
const wait = ms => new Promise(r => setTimeout(r, ms));
const 교육용 = process.argv.includes('--교육용'), 인자 = process.argv.slice(3).filter(a => a !== '--교육용');
const 찍을것 = 인자.length
  ? 인자.map(a => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)])   // 첫 '=' 에서만 나눔(?mg=1)
  : [['시작', ''], ['마을', '?마을'], ...Array.from({ length: 18 }, (_, i) => [`mg${String(i + 1).padStart(2, '0')}`, `?mg=${i + 1}`])];

async function main() {
  if (!EXE) throw new Error('엣지나 크롬을 찾지 못했어요');
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), '안전해용-게임캡처-'));
  const proc = spawn(EXE, ['--headless=new', '--mute-audio', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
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
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send('Runtime.enable');
    if (교육용) { await send('Network.enable'); await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); }
    const 오류 = [];
    ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') 오류.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); });
    const 쪽 = pathToFileURL(path.join(ROOT, 교육용 ? '배포/게임교육용' : '', '게임/index.html')).href;
    for (const [이름, 뒤] of 찍을것) {
      await send('Page.navigate', { url: new URL(뒤 || '', 쪽).href });
      await wait(+(process.env.WAIT || 3500));   // 명령어(1.6초) 지나 판이 뜬 때 · 그림 불러오기
      const s = await send('Page.captureScreenshot', {});
      fs.writeFileSync(path.join(OUT, 이름 + '.png'), Buffer.from(s.data, 'base64'));
      console.log(이름);
    }
    ws.close();
    if (오류.length) throw new Error('스크립트 오류:\n  ' + 오류.join('\n  '));
  } finally {   // 엣지 끄기: 띄운 프로세스만 끄면 자식 프로세스가 남아 다음 실행이 옛 창에 붙는다 → 브라우저에 닫으라고 한다
    try {
      const b = new WebSocket((await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl);
      await new Promise((ok, no) => { b.onopen = ok; b.onerror = no; });
      b.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
      await wait(800);
    } catch (e) { /* 이미 꺼짐 */ }
    proc.kill();
  }
}

main().catch(e => { console.error(e.message); process.exit(1); });
