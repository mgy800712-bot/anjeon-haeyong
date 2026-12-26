/* A4 인쇄 · 폰 요약 그림 · 검수표 · 화면 접근성 시험
   실행:  node tools/인쇄시험.js [결과를 둘 폴더]
   - 컴퓨터에 있는 엣지·크롬마다 화면 없이 띄워 아래를 모두 한다(결과는 브라우저 이름 폴더에).
   - 경우마다 실제로 답을 눌러 결과 화면까지 가서, 계획서를 PDF로 인쇄해 A4 1쪽인지 보고, PDF·인쇄 모양(PNG)·폰 요약 그림(PNG)을 저장한다.
   - 폰 요약 그림은 여러 경우로 그려 1080x1920 안에 다 들어가는지, 아파트만 두 갈래인지 본다.
   - 모든 경우 A4: 답의 모든 조합으로 계획서를 만들어(가장 긴 가족·만나는 곳·기관 표시) 인쇄 높이를 재고, 가장 긴 것을 PDF로 뽑는다.
   - 검수표(tools/검수표.html)도 PDF로 뽑아 쪽수를 알려 준다.
   - 폰 크기(320·375px)에서 보통 글씨·글씨 크게로 모든 화면을 지나가며 가로 넘침, 48px보다 작은 누르는 곳,
     18px보다 작은 글씨, 이름표 없는 단추·칸·그림을 찾는다. 그림 파일이 하나도 없을 때도 끝까지 가는지 본다.
   - 키보드만으로(Tab·Enter·스페이스) 끝까지 가는지, 공통/행동요령.js·우리시-설정.js 가 깨져도 끝까지 가는지 본다.
   - 행사 모드(?행사)에서 40초 알림 · 60초 뒤 처음으로 · 앞사람 답이 지워지는지, 기기 점검(?점검)에서 오류 알림이 뜨는지 본다.
   - 설정에 게임 주소를 넣으면 결과 화면 위쪽에 「게임으로 연습하기」가 새 창 링크로 나오고, 행사 모드엔 없는지 본다.
   - 배포/교육용(py -3 tools/배포.py)이 있으면 인터넷을 끊고 file:// 로 열어 끝까지 간다.
   - 바깥 주소로 나간 요청이 0개인지, 저장한 것이 '글씨 크게' 하나뿐인지 본다. 콘솔 오류가 하나라도 있으면 실패.
   - 폴더를 안 주면 컴퓨터 임시 폴더의 '안전해용-시험'에 둔다. 하나라도 걸리면 실패(종료 코드 1). */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(os.tmpdir(), '안전해용-시험'));
const PORT = 9333;
const MM = 96 / 25.4;              // 1mm = 3.78px
const PLAN_PAGE = [210 - 20, 297 - 16];   // A4에서 대피계획.css @page 여백(위아래 8mm, 좌우 10mm)을 뺀 크기(mm)
const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'
];

// 계획서가 가장 길어지는 가족: 사람 n명이 모두 직접 입력한 8자 호칭이고, 모두 도움이 필요하며, 돕는 이는 줄이 가장 긴 '이웃'.
// 글씨 크기가 가족 수로 나뉘므로(6명까지 10.5pt, 7명부터 10pt) 6명·10명을 모두 본다.
const MOST = n => Array.from({ length: n }, (_, i) => '외증조할아버지' + i);
const family = n => MOST(n).map((호칭, i) => ({ id: 'm' + i, 호칭, 동물: false, 도움: true, 돕는이: '이웃' }));   // 같은 가족을 계획.js 모양으로
// 시가 채택한 뒤 공통/우리시-설정.js 에 넣을 기관 표시·문의처 자리(길이만 맞춘 가짜 값). 계획서 맨 아래 한 줄이 는다
const ORG = { 기관표시: '○○○○시 안전정책과', 문의처: '031-000-0000' };
const PETS = ['나', '엄마', '아빠', '할머니', '할아버지', '아이', '아이', '아기', '반려동물', '반려동물'];
const LONG = { 만남불: '아파트 정문 앞 놀이터 미끄럼틀 옆쪽', 만남지진: '○○초등학교 운동장 가운데 국기봉 앞' };   // 칸에 들어가는 최대 20자
const APT = { 집: '아파트', 층: 10, 지은때: '2005년 뒤', 시설: ['있어요', '있어요', '있어요', '있어요'],
  소화기: '있어요', 소화기위치: '모름', 감지기: '모르겠어요', 도움: true, 돕는이: '이웃', ...LONG };   // 불이 나면·할 일이 가장 긴 아파트(완강기까지 묻는 3~10층)
const CASES = [
  { 이름: '아파트-10명-옥상질문', ...APT, 가족: MOST(10), 옥상질문: true },   // 우리시-설정.js 에서 옥상 질문을 켜면 할 일이 한 줄 는다
  { 이름: '아파트-6명', ...APT, 가족: MOST(6) },
  { 이름: '아파트-시설모름-반려동물', ...APT, 지은때: '1992~2005년', 시설: ['있어요', '있어요', '있어요', '모르겠어요'], 가족: PETS },
  { 이름: '빌라-10명', ...APT, 집: '빌라', 층: 3, 지은때: '', 가족: MOST(10) },
  { 이름: '아파트-보통', 집: '아파트', 층: 15, 지은때: '2005년 뒤', 시설: ['있어요', '있어요', '없어요'], 소화기: '있어요', 소화기위치: '현관',   // 15층: 완강기는 안 물음
    감지기: '있어요', 가족: ['나', '엄마', '아이', '아기'], 도움: false, 돕는이: '엄마', 만남불: '놀이터 앞', 만남지진: '○○초등학교 운동장' },
  { 이름: '단독-가장-짧은', 집: '단독주택', 층: 1, 시설: [], 소화기: '있어요', 소화기위치: '주방', 감지기: '있어요',
    가족: ['나'], 도움: false, 돕는이: '', 만남불: '', 만남지진: '' }
];
// 화면 시험은 화면이 가장 많은 첫 경우(아파트·옥상 질문·직접 입력·도움 칸)로 지나간다
const SCREENS = [
  { 이름: '폰 320 보통', 폭: 320, 높이: 568 }, { 이름: '폰 320 글씨 크게', 폭: 320, 높이: 568, 크게: true },
  { 이름: '폰 375 보통', 폭: 375, 높이: 812 }, { 이름: '폰 375 글씨 크게', 폭: 375, 높이: 812, 크게: true },
  { 이름: '그림 없음', 폭: 375, 높이: 812, 그림없음: true }
].map(s => ({ ...CASES[0], ...s, 점검: true }));
// '그림 없음' 시험: 페이지 스크립트보다 먼저 돌아, 모든 그림 주소를 없는 파일로 바꾼다
const NO_IMAGES = `Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true,
  get() { return this.getAttribute('src'); }, set() { this.setAttribute('src', 'img/no-such-image.webp'); } });`;

// 브라우저 안에서 돌아가는 함수: 지금 화면에서 가로 넘침·작은 누르는 곳·작은 글씨를 찾는다
function audit() {
  const out = [], vw = document.documentElement.clientWidth;
  const name = el => (el.textContent || el.getAttribute('aria-label') || el.id).replace(/\s+/g, ' ').trim().slice(0, 14);
  const shown = el => el.getClientRects().length && !el.closest('.sr-only');
  if (document.documentElement.scrollWidth > vw) out.push(`가로 넘침 ${document.documentElement.scrollWidth}px`);
  for (const el of document.querySelectorAll('button, a[href], input:not([type=checkbox]), label.check')) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 47.5 || r.height < 47.5) out.push(`작은 누르는 곳 ${Math.round(r.width)}x${Math.round(r.height)} '${name(el)}'`);
    if (r.left < -0.5 || r.right > vw + 0.5) out.push(`화면 밖 '${name(el)}'`);
  }
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !shown(el) || el.closest('noscript, script')) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < 17.5) out.push(`작은 글씨 ${size}px '${n.textContent.trim().slice(0, 14)}'`);
  }
  for (const el of document.querySelectorAll('button, a[href], input, img')) {   // 화면 읽기 프로그램이 읽을 이름
    if (!shown(el)) continue;
    const label = el.tagName === 'IMG' ? el.hasAttribute('alt') : el.tagName === 'INPUT' ? el.labels.length || el.getAttribute('aria-label')
      : el.textContent.trim() || el.getAttribute('aria-label');
    if (!label) out.push(`이름표 없음 ${el.tagName.toLowerCase()} '${name(el)}'`);
  }
  return out;
}

// 브라우저 안에서 돌아가는 함수: 답의 모든 조합(집 × 층 × 지은 때 × 피난시설 × 옥상 표시 × 소화기 × 감지기 × 가족)으로 계획서를 만들어
// 인쇄 모양에서 높이(px)를 잰다. 같은 계획서는 한 번만 재고, 가족 수마다 가장 높은 것을 돌려준다.
function allA4(families, meet, org) {
  const P = window.대피계획, ANS = ['있어요', '없어요', '모르겠어요'], box = document.getElementById('screen');
  const hash = s => { let a = 0x811c9dc5, b = 7; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619); b = Math.imul(b ^ s.charCodeAt(i), 2654435761); } return a + ':' + b; };
  let grid = [{}];
  for (const f of P.FACILITIES) grid = [].concat(...grid.map(g => ANS.map(v => Object.assign({}, g, { [f]: v }))));
  const sets = ['', '켬'].map(v => P.readSettings(Object.assign({ 옥상대피로질문: v }, org)));
  const seen = new Set(), worst = {};
  let n = 0;
  for (const 집 of ['아파트', '빌라', '단독', '그밖']) for (const 층 of ['3', '99'])
  for (const 지은때 of 집 === '아파트' ? ['1992전', '1992-2005', '2005후', '모름'] : [''])
  for (const 시설 of 집 === '단독' ? [{}] : grid) for (const s of sets) for (const 옥상표시 of 집 === '아파트' && s.옥상대피로질문 ? ANS : [''])
  for (const [소화기, 소화기위치] of [['있어요', '모름'], ['있어요', '현관'], ['없어요', '']]) for (const 감지기 of ANS)
  for (const 가족 of families) {
    n++;
    const html = P.planHtml(P.build(Object.assign({ 집, 층, 지은때, 시설, 옥상표시, 소화기, 소화기위치, 감지기, 가족 }, meet), { settings: s }));
    const key = hash(html);
    if (seen.has(key)) continue;
    seen.add(key);
    box.innerHTML = html;
    const h = document.documentElement.scrollHeight, k = 가족.length;
    if (!worst[k] || h > worst[k].h) worst[k] = { k, h, html, 답: [집, 층 + '층', 지은때, Object.values(시설).join('/'), 옥상표시 && '옥상 ' + 옥상표시,
      '소화기 ' + 소화기 + (소화기위치 ? '·' + 소화기위치 : ''), '감지기 ' + 감지기].filter(Boolean).join(' ') };
  }
  return { n, uniq: seen.size, worst: Object.values(worst) };
}

// 브라우저 안에서 돌아가는 함수: 폰 요약 그림(1080x1920)을 집 × 층 × 만나는 곳(가장 긴/안 정함) × 기관 표시 있음/없음으로 그려
// 119 위에 다 들어가는지, 아파트만 두 갈래('다른 집에 불이 나면')인지 보고, 가장 작은 큰 글씨 크기를 돌려준다
function allSummary(meet, org) {
  const P = window.대피계획, out = [];
  let n = 0, min = 99, max = 0;
  for (const 집 of ['아파트', '빌라', '단독', '그밖']) for (const 층 of ['1', '5', '12', '99']) for (const m of [meet, {}]) for (const o of [org, {}]) {
    const a = Object.assign({ 집, 층, 지은때: '', 시설: {}, 가족: [] }, m), s = P.summary(P.build(a, { settings: P.readSettings(o) }), a);
    n++; min = Math.min(min, s.size); max = Math.max(max, s.size);
    if (!s.fits) out.push(`${집} ${층}층 ${m.만남불 ? '긴 만나는 곳' : '안 정함'} ${o.기관표시 ? '기관 표시' : ''}: 48px로도 119 위에 안 들어감`);
    if (s.alt.includes('다른 집에 불이 나면') !== (집 === '아파트')) out.push(`${집}: 두 갈래가 ${집 === '아파트' ? '없음' : '나옴'}`);
  }
  return { n, min, max, out };
}

// 브라우저 안에서 돌아가는 함수: 답을 눌러 결과 화면까지 간다. a.점검이면 화면마다 audit 결과를 모은다
async function drive(a, audit) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const find = (t, root) => [...(root || document).querySelectorAll('#screen button')].find(b => norm(b.textContent).startsWith(t));
  const seen = new Set();
  const look = async () => {
    if (!a.점검) return;
    await sleep(40);   // 그림을 못 찾았을 때 대신 보여 주기까지 기다림
    const h = norm(document.querySelector('h1').textContent).slice(0, 16);
    audit().forEach(p => seen.add(`${h} — ${p}`));
    if (a.그림없음 && document.querySelector('#screen img:not(.summary img)')) seen.add(`${h} — 그림이 없는데 그림 자리가 남음`);
  };
  const click = async (t, root) => {
    await look();
    const b = find(t, root);
    if (!b) throw new Error(`'${t}' 단추가 없음 (화면: ${document.querySelector('h1').textContent})`);
    b.click(); await sleep(15);
  };
  const type = async (sel, v) => {
    const i = document.querySelector(sel);
    i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); await sleep(10);
  };
  if (!!a.크게 !== document.documentElement.classList.contains('big')) document.getElementById('big').click();
  if (a.옥상질문) window.대피계획.settings.옥상대피로질문 = true;
  if (a.게임) window.대피계획.settings.게임주소 = a.게임;
  await click('시작하기');
  await click(a.집);
  await type('#floor', String(a.층));
  if (a.지은때) await click(a.지은때);
  await click('다음');
  for (const v of a.시설) await click(v);
  if (document.querySelector('h1').textContent.includes('옥상')) await click('모르겠어요');   // 설정에서 옥상 질문을 켰을 때
  await click(a.소화기);
  if (a.소화기 === '있어요') await click(a.소화기위치);
  await click(a.감지기);
  for (const k of a.가족) {
    if (find(k)) { await click(k); continue; }
    await click('직접 입력');
    document.querySelector('#custom-name').value = k;
    await click('더하기');
  }
  for (let i = 0; i < a.가족.length; i++) {
    const card = () => document.querySelectorAll('.member')[i];
    const cb = card().querySelector('input[type=checkbox]');
    if (cb && a.도움 && !cb.checked) { cb.click(); await sleep(15); }
    if (a.돕는이 && card().querySelector('.pill')) await click(a.돕는이, card());
  }
  await click('다음');
  await type('#meet-fire', a.만남불);
  await click('다음');
  await type('#meet-quake', a.만남지진);
  await click('계획서 만들기');
  if (a.점검) { await click('폰에 저장할 요약 그림'); await look(); }
  return { h1: document.querySelector('h1').textContent, problems: [...seen] };
}

// 브라우저 안에서 돌아가는 함수: 행사 모드 결과 화면에서 시작. Date.now 를 앞으로 돌려 60초를 기다리지 않고 본다
async function eventMode() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const real = Date.now.bind(Date), bar = document.getElementById('idle'), out = [];
  let skew = 0;
  Date.now = () => real() + skew;
  const start = () => [...document.querySelectorAll('#screen button')].find(b => b.textContent.trim() === '시작하기');
  if (document.querySelector('[data-do="summary"]')) out.push('결과 화면에 폰 그림 단추가 있음(기기에 파일이 남음)');
  if (document.querySelector('[data-do="print"]').textContent.trim() !== 'A4로 인쇄') out.push('인쇄 단추 이름이 다름');
  skew = 41000; await sleep(1200);
  if (bar.hidden) out.push('40초에 알림이 안 뜸');
  skew = 61000; await sleep(1200);
  if (!bar.hidden) out.push('60초 뒤에도 알림이 남음');
  if (!start()) out.push('60초 뒤 처음 화면으로 안 돌아감');
  skew = 300000; await sleep(1200);
  if (!bar.hidden) out.push('처음 화면 그대로인데 알림이 뜸');
  if (!document.querySelector('#screen .note')) out.push('처음 화면에 행사 안내가 없음');
  if (start()) { start().click(); await sleep(30); }
  if (document.querySelector('#screen [aria-pressed="true"]')) out.push('앞사람 답이 남아 있음');
  Date.now = real;
  return out;
}

function connect(url) {
  const ws = new WebSocket(url), wait = new Map(), on = [];
  let id = 0;
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result); }
    else on.forEach(h => h(m));
  };
  return {
    ready: new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; }),
    send: (method, params = {}) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); }),
    once: method => new Promise(ok => { const h = m => { if (m.method === method) { on.splice(on.indexOf(h), 1); ok(m.params); } }; on.push(h); }),
    listen: h => on.push(h),
    close: () => ws.close()
  };
}

const pages = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) || []).length;

async function main() {
  const exes = BROWSERS.filter(p => fs.existsSync(p));
  if (!exes.length) { console.log('엣지나 크롬을 찾지 못했어요.'); return 1; }
  let fail = 0;
  for (const [i, exe] of exes.entries()) {
    const name = /edge/i.test(exe) ? '엣지' : '크롬';
    console.log(`== ${name} ==`);
    fail += await run(exe, PORT + i, path.join(OUT, name));
  }
  console.log(`결과 폴더: ${OUT}`);
  return fail ? 1 : 0;
}

// 브라우저 하나로 모든 시험을 하고, 걸린 개수를 돌려준다
async function run(exe, port, out) {
  fs.mkdirSync(out, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), '안전해용-브라우저-'));
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', 'about:blank'], { stdio: 'ignore' });
  let fail = 0, c;
  try {
    let list;
    for (let i = 0; i < 100 && !list; i++) {
      try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch (e) { await new Promise(r => setTimeout(r, 100)); }
    }
    c = connect(list.find(t => t.type === 'page').webSocketDebuggerUrl);
    await c.ready;
    const errors = [], ext = [];
    c.listen(m => {
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(m.params.type)) errors.push('console.' + m.params.type + ': ' + m.params.args.map(x => x.value ?? x.description).join(' '));
      const e = m.params && m.params.entry;
      if (m.method === 'Log.entryAdded' && e.level === 'error' && !String(e.url).includes('no-such-image')) errors.push(e.text + ' ' + (e.url || ''));
      if (m.method === 'Network.requestWillBeSent' && !/^(file|data|blob):/i.test(m.params.request.url)) ext.push(m.params.request.url);
    });
    await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map(x => c.send(x)));
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const open = async (file, query = '') => {
      const done = c.once('Page.loadEventFired');
      await c.send('Page.navigate', { url: pathToFileURL(path.resolve(ROOT, file)).href + query });
      await done;
    };
    const evaluate = async expr => {
      const r = await c.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const pdf = async () => Buffer.from((await c.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true })).data, 'base64');
    // 인쇄 모양을 쪽 나눔 없이 한 장 그림으로 찍고, 내용 높이(mm)를 돌려준다. width: 종이 너비에서 좌우 여백을 뺀 mm
    const printShot = async (file, width) => {
      const w = Math.round(width * MM);
      await c.send('Emulation.setEmulatedMedia', { media: 'print' });
      await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: 100, deviceScaleFactor: 1, mobile: false });
      const h = await evaluate('Math.ceil(document.documentElement.scrollHeight)');
      const shot = await c.send('Page.captureScreenshot', { captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      fs.writeFileSync(path.join(out, file), Buffer.from(shot.data, 'base64'));
      await c.send('Emulation.setEmulatedMedia', { media: '' });
      await c.send('Emulation.clearDeviceMetricsOverride');
      return Math.round(h / MM);
    };

    for (const k of CASES) {
      await open('대피계획/index.html');
      const { h1 } = await evaluate(`(${drive})(${JSON.stringify(k)})`);
      const doc = await pdf(), n = pages(doc);
      fs.writeFileSync(path.join(out, k.이름 + '.pdf'), doc);
      const used = await printShot(k.이름 + '-인쇄모양.png', PLAN_PAGE[0]);
      // 폰 요약 그림
      const png = await evaluate(`(async () => { document.querySelector('[data-do="summary"]').click(); await new Promise(r => setTimeout(r, 50));
        const i = document.querySelector('.summary img'); await i.decode(); return [i.src, i.naturalWidth, i.naturalHeight, i.alt.includes('다른 집에 불이 나면')]; })()`);
      fs.writeFileSync(path.join(out, k.이름 + '-요약.png'), Buffer.from(png[0].split(',')[1], 'base64'));
      const two = png[3] === (k.집 === '아파트');   // 아파트만 두 갈래
      const ok = n === 1 && png[1] === 1080 && png[2] === 1920 && two;
      if (!ok) fail++;
      console.log(`${ok ? '통과' : '실패'}  ${k.이름}: 계획서 A4 ${n}쪽 (내용 ${used}mm / ${PLAN_PAGE[1]}mm) · 요약 그림 ${png[1]}x${png[2]} ${png[3] ? '두 갈래' : '한 갈래'}${two ? '' : '(틀림)'} · ${h1}`);
    }

    // 모든 경우 A4: 답의 모든 조합을 가장 긴 가족(6명·10명)·만나는 곳·기관 표시로 재고, 가족 수마다 가장 긴 것을 PDF로 뽑아 쪽수를 본다
    await open('대피계획/index.html');
    await c.send('Emulation.setEmulatedMedia', { media: 'print' });
    await c.send('Emulation.setDeviceMetricsOverride', { width: Math.round(PLAN_PAGE[0] * MM), height: 100, deviceScaleFactor: 1, mobile: false });
    const t0 = Date.now();
    const all = await evaluate(`(${allA4})(${JSON.stringify([family(6), family(10)])}, ${JSON.stringify(LONG)}, ${JSON.stringify(ORG)})`);
    await c.send('Emulation.setEmulatedMedia', { media: '' });
    await c.send('Emulation.clearDeviceMetricsOverride');
    for (const w of all.worst) {
      await evaluate(`document.getElementById('screen').innerHTML = ${JSON.stringify(w.html)}`);
      const doc = await pdf(), n = pages(doc), ok = n === 1 && w.h <= PLAN_PAGE[1] * MM;
      fs.writeFileSync(path.join(out, `모든경우-가장긴-${w.k}명.pdf`), doc);
      await printShot(`모든경우-가장긴-${w.k}명-인쇄모양.png`, PLAN_PAGE[0]);
      if (!ok) fail++;
      console.log(`${ok ? '통과' : '실패'}  모든 경우 A4 · 가족 ${w.k}명: 가장 긴 계획서 ${(w.h / MM).toFixed(1)}mm / ${PLAN_PAGE[1]}mm · PDF ${n}쪽 (${w.답})`);
    }
    console.log(`      계획서 ${all.n.toLocaleString()}가지 · 모양이 다른 ${all.uniq.toLocaleString()}가지를 잼 (${Math.round((Date.now() - t0) / 1000)}초)`);

    // 폰 요약 그림 모든 경우: 119 위에 다 들어가는지·아파트만 두 갈래인지
    await open('대피계획/index.html');
    const sum = await evaluate(`(${allSummary})(${JSON.stringify(LONG)}, ${JSON.stringify(ORG)})`);
    if (sum.out.length) fail++;
    console.log(`${sum.out.length ? '실패' : '통과'}  요약 그림 ${sum.n}가지: 큰 글씨 ${sum.min}~${sum.max}px · 넘침 ${sum.out.filter(x => x.includes('안 들어감')).length}개${sum.out.length ? '\n    ' + sum.out.join('\n    ') : ''}`);

    for (const s of SCREENS) {
      await c.send('Emulation.setDeviceMetricsOverride', { width: s.폭, height: s.높이, deviceScaleFactor: 2, mobile: true });
      const block = s.그림없음 && await c.send('Page.addScriptToEvaluateOnNewDocument', { source: NO_IMAGES });
      await open('대피계획/index.html');
      const { problems } = await evaluate(`(${drive})(${JSON.stringify(s)}, ${audit})`);
      if (block) await c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: block.identifier });
      await c.send('Emulation.clearDeviceMetricsOverride');
      if (problems.length) fail++;
      console.log(problems.length ? `실패  화면 ${s.이름}:\n    ${problems.join('\n    ')}` : `통과  화면 ${s.이름}: 넘침·작은 단추·작은 글씨·빠진 이름표 없음`);
    }

    // 키보드만으로: Tab 으로 옮겨 다니며 Enter(단추)·스페이스(체크 칸)로 누르고 글자를 쳐서 결과까지 간다
    await open('대피계획/index.html');
    const KEYS = { Tab: [9, ''], Enter: [13, '\r'], ' ': [32, ' '] };
    const key = async k => {
      for (const type of ['keyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent',
        { type, key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: KEYS[k][0], ...(type === 'keyDown' && KEYS[k][1] ? { text: KEYS[k][1] } : {}) });
      await wait(20);
    };
    const at = () => evaluate(`(e => e.tagName === 'INPUT' ? '#' + (e.id || e.dataset.key) : e.textContent.replace(/\\s+/g, ' ').trim())(document.activeElement)`);
    let kb = '';
    try {
      for (const [t, k, text] of [['시작하기'], ['빌라'], ['#floor', 'Enter', '3'], ['있어요'], ['없어요'], ['모르겠어요'], ['없어요'], ['있어요'], ['현관'],
        ['있어요'], ['나'], ['할머니'], ['#need=', ' '], ['다음'], ['#meet-fire', '', '놀이터 앞'], ['다음'], ['#meet-quake', '', '○○초 운동장'], ['계획서 만들기']]) {
        for (let i = 0; i < 80 && !(await at()).startsWith(t); i++) await key('Tab');
        if (!(await at()).startsWith(t)) throw new Error(`Tab 으로 '${t}'에 못 감`);
        if (text) await c.send('Input.insertText', { text });
        if (k !== '') await key(k || 'Enter');
      }
      kb = await evaluate(`document.querySelector('h1').textContent + (document.querySelector('.plan').textContent.includes('놀이터 앞') ? '' : ' (만나는 곳 빠짐)')`);
    } catch (e) { kb = e.message; }
    const okK = kb === '우리 가족 대피계획이 나왔어요';
    if (!okK) fail++;
    console.log(`${okK ? '통과' : '실패'}  키보드만으로: ${kb}`);

    // 담당자가 공통/행동요령.js·우리시-설정.js 를 고치다 깨뜨려도(따옴표·괄호 빠짐) 기본 문구로 끝까지 가고 계획서에 알림이 나와야 한다
    const broken = path.join(out, '깨진-파일');
    fs.rmSync(broken, { recursive: true, force: true });
    for (const d of ['대피계획', '공통']) fs.cpSync(path.join(ROOT, d), path.join(broken, d), { recursive: true });
    fs.writeFileSync(path.join(broken, '공통/행동요령.js'), "window.행동요령 = { 버전: '깨짐', 항목: {");
    fs.writeFileSync(path.join(broken, '공통/우리시-설정.js'), 'window.우리시설정 = { 기관표시: "');
    const mark = errors.length;
    await open(path.join(broken, '대피계획/index.html'));
    const br = await evaluate(`(${drive})(${JSON.stringify(CASES[0])})`);
    const warn = await evaluate(`!!document.querySelector('.plan .warn')`);
    const syntax = errors.splice(mark);   // 깨진 두 파일의 문법 오류는 일부러 낸 것
    const okB = br.h1.includes('나왔어요') && warn && syntax.length === 2 && syntax.every(e => e.includes('SyntaxError'));
    if (!okB) fail++;
    console.log(`${okB ? '통과' : '실패'}  깨진 문구·설정 파일: ${br.h1} · 계획서 알림 ${warn ? '나옴' : '안 나옴'} · 문법 오류 ${syntax.length}개${okB ? '' : '\n    ' + syntax.join('\n    ')}`);

    // 행사 모드(?행사): 결과까지 간 뒤 시계를 앞으로 돌려 40초 알림 · 60초 처음으로 · 앞사람 답 지움을 본다
    await open('대피계획/index.html', '?행사');
    await evaluate(`(${drive})(${JSON.stringify(CASES[4])})`);
    const ev = await evaluate(`(${eventMode})()`);
    if (ev.length) fail++;
    console.log(ev.length ? `실패  행사 모드:\n    ${ev.join('\n    ')}` : '통과  행사 모드: 인쇄만 · 40초 알림 · 60초 뒤 처음으로 · 앞사람 답 지움');

    // 게임으로 연습하기: 설정에 게임 주소가 있으면 결과 위쪽(계획서 앞)에 새 창 링크(이 창의 계획서가 남게), 행사 모드엔 없음
    const GAME = '../게임/index.html?주제=화재', gameCase = JSON.stringify(Object.assign({}, CASES[4], { 게임: GAME }));
    const gameLink = `(a => a ? [a.getAttribute('href'), a.target, a.rel, !!(a.compareDocumentPosition(document.querySelector('.plan')) & 4)] : null)([...document.querySelectorAll('#screen a')].find(x => x.textContent.includes('게임으로 연습하기')))`;
    await open('대피계획/index.html');
    await evaluate(`(${drive})(${gameCase})`);
    const gm = await evaluate(gameLink);
    await open('대피계획/index.html', '?행사');
    await evaluate(`(${drive})(${gameCase})`);
    const gmEv = await evaluate(gameLink);
    const okG = !!gm && gm[0] === GAME && gm[1] === '_blank' && gm[2].includes('noopener') && gm[3] && !gmEv;
    if (!okG) fail++;
    console.log(`${okG ? '통과' : '실패'}  게임 단추: ${gm ? `${gm[0]} · ${gm[1] === '_blank' ? '새 창' : '같은 창'} · ${gm[3] ? '계획서 앞' : '계획서 뒤'}` : '없음'} · 행사 모드 ${gmEv ? '있음' : '없음'}`);

    // 기기 점검(?점검, 콘솔이 없는 폰용): 맨 아래에 '점검 중'이 나오고, 스크립트 오류가 나면 알림 창이 뜬다
    await open('대피계획/index.html', '?점검');
    const credit = await evaluate("document.querySelector('.credit').textContent");
    const dialog = c.once('Page.javascriptDialogOpening');
    await evaluate("setTimeout(() => { throw new Error('점검 시험') }, 0)");
    const d = await Promise.race([dialog, wait(3000)]);
    if (d) await c.send('Page.handleJavaScriptDialog', { accept: true });
    await wait(300);
    for (let i = errors.length - 1; i >= 0; i--) if (errors[i].includes('점검 시험')) errors.splice(i, 1);   // 일부러 낸 오류
    const okC = credit.includes('점검 중') && !!d && d.message.includes('점검 시험');
    if (!okC) fail++;
    console.log(`${okC ? '통과' : '실패'}  기기 점검(?점검): 맨 아래 '${credit}' · 오류 알림 ${d ? `"${d.message}"` : '안 뜸'}`);

    // 교육용 배포본(py -3 tools/배포.py → 배포/교육용): 인터넷을 끊고 여는 파일 두 개로 열어, 끝까지 가고 바깥 요청이 0개인지 본다
    const EDU = '배포/교육용';
    if (fs.existsSync(path.join(ROOT, EDU, '대피계획/index.html'))) {
      await c.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      const where = `[decodeURIComponent(location.pathname).split('/').slice(-2).join('/') + decodeURIComponent(location.search),
        !!document.querySelector('#screen .note'), (document.querySelector('.ver') || {}).textContent,
        !!document.querySelector('.art img') && document.querySelector('.art img').naturalWidth > 0]`;
      await open(EDU + '/우리 집 대피계획 열기.html'); await wait(800);
      const [page, note, ver, art] = await evaluate(where);
      await open(EDU + '/행사 부스용 열기 (1분 뒤 처음으로).html'); await wait(800);
      const [page2, note2] = await evaluate(where);
      const { h1 } = await evaluate(`(${drive})(${JSON.stringify(CASES[0])})`);
      const ok = page === '대피계획/index.html' && !note && art && page2 === '대피계획/index.html?행사' && note2 && !ext.length && h1.includes('나왔어요');
      if (!ok) fail++;
      console.log(`${ok ? '통과' : '실패'}  교육용(인터넷 끊고 file://): 여는 파일 → ${page} · 행사 부스용 → ${page2}${note2 ? '(안내 나옴)' : ''} · ${ver}` +
        ` · 시작 그림 ${art ? '나옴' : '안 나옴'} · 바깥 요청 ${ext.length}개${ext.length ? ' ' + ext.join(' ') : ''} · ${h1}`);
      await c.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    } else console.log('건너뜀  교육용: 배포/교육용 이 없어요 (py -3 tools/배포.py 를 먼저)');

    await open('tools/검수표.html');
    await evaluate('Promise.all([...document.images].map(i => i.decode().catch(() => 0)))');
    const sheet = await pdf();
    fs.writeFileSync(path.join(out, '검수표.pdf'), sheet);
    await printShot('검수표-인쇄모양.png', 297 - 20);
    console.log(`검수표: A4 가로 ${pages(sheet)}쪽 · ${await evaluate("document.getElementById('summary').textContent")}`);

    // 개인정보: 지금까지 모든 시험에서 바깥 주소로 나간 요청, 브라우저에 남은 것(file:// 은 저장소를 같이 씀)
    const [keys, session, cookie] = await evaluate('[Object.keys(localStorage), sessionStorage.length, document.cookie]');
    const okP = !ext.length && keys.every(k => k === '대피계획.글씨크게') && !session && !cookie;
    if (!okP) fail++;
    console.log(`${okP ? '통과' : '실패'}  개인정보: 바깥 요청 ${ext.length}개${ext.length ? ' ' + ext.join(' ') : ''} · localStorage ${keys.join(', ') || '비어 있음'}` +
      ` · sessionStorage ${session}개 · 쿠키 ${cookie ? '있음' : '없음'}`);
    console.log(errors.length ? `실패  콘솔 오류 ${errors.length}개:\n  ${errors.join('\n  ')}` : '통과  콘솔 오류 0개');
    if (errors.length) fail++;
  } finally {
    // 새 엣지(158~)는 띄운 프로그램이 바로 끝나고 브라우저가 따로 돌아 proc.kill() 로는 안 닫힌다: 디버깅 연결로 닫는다
    try {
      const b = connect((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl);
      await b.ready;
      await Promise.race([b.send('Browser.close'), new Promise(r => setTimeout(r, 2000))]);
      b.close();
    } catch (e) { /* 이미 닫힘 */ }
    if (c) c.close();
    proc.kill();
    await new Promise(r => setTimeout(r, 500));
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 브라우저가 늦게 닫히면 남을 수 있음 */ }
  }
  return fail ? 1 : 0;
}

main().then(code => process.exit(code), e => { console.error(e); process.exit(1); });
