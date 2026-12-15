// 대피계획 자동 점검 — 실행: node tools/점검.js
// 집 종류 × 층(2·5·12: 완강기를 안 묻는 층과 묻는 층) × 지은 때 × 피난시설(있어요/없어요/모르겠어요) × 옥상 질문 × 소화기 × 감지기 × 가족 구성을
// 모두 만들어 빈칸·이상한 글자·앞뒤가 안 맞는 문장이 없는지 봅니다. 완강기 층 경계(1~15층)와 폰 요약 그림 갈래도 따로 봅니다. (A4 한 장 넘침은 tools/인쇄시험.js 가 브라우저로 모든 경우를 잼)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['공통/우리시-설정.js', '공통/행동요령.js', '대피계획/계획.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}
const P = ctx.window.대피계획;
const T = ctx.window.행동요령.항목;

let failCount = 0;
const shown = [];
function fail(msg, a) {
  failCount++;
  if (shown.length < 25) shown.push(msg + (a ? '\n     답: ' + JSON.stringify(a) : ''));
}

/* 1. 문구 파일 모양 */
for (const id of Object.keys(T)) {
  const x = T[id];
  if (typeof x.출처 !== 'string' || !x.출처.trim()) fail(`출처 칸이 비었음: ${id}`);
  if (!['검수 전', '검수 완료'].includes(x.검수)) fail(`검수 칸은 "검수 전" 또는 "검수 완료": ${id} (${x.검수})`);
  if (!Array.isArray(x.줄)) fail(`줄 칸이 목록이 아님: ${id}`);
  else x.줄.forEach(s => { if (typeof s !== 'string' || !s.trim()) fail(`빈 문장: ${id}`); });
}
if (P.texts.fallbackUsed) fail('행동요령.js 를 읽었는데 핵심 문구가 빠져 기본 문구를 쓰고 있음');

/* 2. 모든 경우의 수 */
const HOUSES = ['아파트', '빌라', '단독', '그밖'];
const ANS = ['있어요', '없어요', '모르겠어요'];
const ASKS = ['아파트', '빌라', '그밖'];
const m = (id, 호칭, extra) => Object.assign({ id, 호칭, 동물: 호칭 === '반려동물', 도움: false, 돕는이: '' }, extra);
const FAMILIES = [
  [],
  [m('m1', '나', { 도움: true, 돕는이: '이웃' })],
  [m('m1', '엄마'), m('m2', '아빠'), m('m3', '아이')],
  [m('m1', '엄마'), m('m2', '아빠'), m('m3', '할머니', { 도움: true, 돕는이: 'm2' }), m('m4', '아기', { 도움: true, 돕는이: 'm1' }), m('m5', '반려동물', { 돕는이: 'm2' })],
  [m('m1', '할아버지', { 도움: true }), m('m2', '아이'), m('m3', '아이', { 도움: true, 돕는이: 'm2' }), m('m4', '삼촌'), m('m5', '반려동물', { 돕는이: '이웃' }), m('m6', '반려동물')],
  [m('m1', '나'), m('m2', '할머니', { 도움: true, 돕는이: 'm1' }), m('m3', '아기', { 도움: true, 돕는이: 'm9' })]   // 없는 사람을 돕는이로
];
const SETTINGS = [P.readSettings({}), P.readSettings({ 옥상대피로질문: '켬' })];
function* facilities(house) {
  if (!ASKS.includes(house)) { yield {}; return; }
  for (const a of ANS) for (const b of ANS) for (const c of ANS) for (const d of ANS)
    yield { 대피공간: a, 경량칸막이: b, 하향식피난구: c, 완강기: d };
}

const usedIds = new Set();
let n = 0;
for (const 집 of HOUSES) for (const 층 of ['2', '5', '12']) for (const 지은때 of (집 === '아파트' ? ['1992전', '1992-2005', '2005후', '모름'] : ['']))
for (const 시설 of facilities(집)) for (const s of SETTINGS)
for (const 옥상표시 of (집 === '아파트' && s.옥상대피로질문 ? ANS : [''])) for (const [소화기, 소화기위치] of [['있어요', '주방'], ['있어요', '모름'], ['없어요', '']])
for (const 감지기 of ANS) for (const 가족 of FAMILIES) {
  const a = { 집, 층, 지은때, 시설, 옥상표시, 소화기, 소화기위치, 감지기, 가족,
    만남불: n % 2 ? '놀이터 앞' : '', 만남지진: n % 3 ? '' : '○○초 운동장' };
  const p = P.build(a, { settings: s, date: new Date(2026, 11, 8) });
  p.used.forEach(id => usedIds.add(id));
  check(a, s, p);
  n++;
}

function check(a, s, p) {
  const text = P.toText(p);
  const has = t => text.includes(t);
  const asks = ASKS.includes(a.집), asked = P.askedFacilities(a);   // 1~2층·11층 이상은 완강기를 안 물음
  const anyYes = asked.some(f => a.시설[f] === '있어요');
  const fl = parseInt(a.층, 10), apt = a.집 === '아파트';

  if (/undefined|null|NaN|\[object|[{}]/.test(text)) fail('이상한 글자가 섞임', a);
  const lines = [].concat(...p.fire.map(b => b.lines), p.quake ? p.quake.lines : [], p.todo, p.family.lines);
  if (lines.some(l => typeof l !== 'string' || !l.trim())) fail('빈 문장', a);

  const fireN = a.집 === '아파트' ? 5 : 2 + (['빌라', '그밖'].includes(a.집) && anyYes ? 1 : 0);
  if (p.fire.length !== fireN) fail(`'불이 나면' 묶음이 ${p.fire.length}개 (기대 ${fireN})`, a);
  if (!p.quake || p.quake.lines.length !== 5) fail("'지진이 나면'이 이상함", a);

  // 피난시설 이름은 '있어요'로 고른 것만 나와야 한다 (없다고 했는데 "대피공간으로" 같은 문장 금지)
  for (const f of P.FACILITIES) {
    const label = P.FACILITY_LABEL[f], yes = asked.includes(f) && a.시설[f] === '있어요';
    if (has(label) !== yes) fail(`${label}: 답(${asked.includes(f) ? a.시설[f] : '안 물음'})과 계획서가 안 맞음`, a);
  }
  if ((fl <= 2 || fl >= 11) && has('완강기')) fail('1~2층·11층 이상인데 완강기 문장이 나옴', a);
  // 아파트 ④: 살피기 → 나갈 수 있으면 → 나갈 수 없으면 / 연락 칸: 119에 말할 것 + 손으로 쓰는 동·호수 빈칸 (아파트만)
  const look = text.indexOf('복도와 계단에 연기가 없는지 먼저 살펴요'), go = text.indexOf('나갈 수 있으면 ❶');
  if ((look >= 0) !== apt || (apt && !(look < go))) fail('④ 「복도와 계단에 연기가 없는지 먼저 살펴요」가 없거나 순서가 다름', a);
  if (has('119에 우리 집 동·호수와 불길·연기 상황을 말해요') !== apt || has('우리 집 동·호수 ____') !== apt) fail('119 신고 때 말할 것·동호수 빈칸이 아파트에만 있지 않음', a);
  if (has('불과 먼 방') !== (a.집 === '아파트' && !anyYes)) fail('❷ 피난시설이 없을 때 문구가 안 맞음', a);
  if (has('압력계') !== (a.소화기 === '있어요')) fail('압력계 할 일이 소화기 답과 안 맞음', a);
  if (has('찾아 두기') !== (a.소화기 === '있어요' && a.소화기위치 === '모름')) fail('소화기 위치 할 일이 안 맞음', a);
  const duty = ['빌라', '단독'].includes(a.집) && (a.소화기 === '없어요' || a.감지기 === '없어요');
  if (has('의무') !== duty) fail('설치 의무 문구가 안 맞음', a);
  const roof = a.집 === '아파트' && s.옥상대피로질문 && a.옥상표시 === '모르겠어요';
  if (has('옥상 대피로 표시') !== roof) fail('옥상 표시 할 일이 안 맞음', a);
  if (has('관리사무소') && a.집 !== '아파트') fail('아파트가 아닌데 관리사무소가 나옴', a);
  if (p.todo[p.todo.length - 1] !== '가족과 함께 한 번 연습하기') fail('마지막 할 일이 "가족과 함께 한 번 연습하기"가 아님', a);
  if (new Set(p.todo).size !== p.todo.length) fail('할 일이 겹침', a);
  if (!p.sources.length || p.sources.some(x => x.includes('검수 필요'))) fail('출처 줄이 이상함', a);
  if (!p.reviewPending) fail('검수 전 문구가 있는데 "검토 전 시안" 표시가 없음', a);
  if (p.meet.fire !== (a.만남불 || '') || p.meet.quake !== (a.만남지진 || '')) fail('만나는 곳이 안 맞음', a);

  // 가족: 도울 사람은 있는 사람이고 본인·아기·반려동물이 아님, 연락처 칸에 아기·반려동물 없음
  const names = P.displayNames(a.가족);
  if (p.family.lines.length !== a.가족.filter(x => x.동물 || x.도움).length) fail('가족 역할 줄 수가 안 맞음', a);
  for (const l of p.family.lines) {
    const who = l.split(' ← ')[0];
    const mm = l.match(/ ← (.+?)(?:이|가) (돕기|데리고 나가기)$/);
    if (!names.includes(who)) fail(`가족 역할에 없는 사람: ${l}`, a);
    if (mm) {
      const helper = mm[1] === '내' ? '나' : mm[1];
      const hm = a.가족[names.indexOf(helper)];
      if (!hm || helper === who || hm.동물 || hm.호칭 === '아기') fail(`도울 사람이 이상함: ${l}`, a);
    }
  }
  if (p.family.contacts.some(c => /^(아기|반려동물)/.test(c))) fail('연락처 칸에 아기·반려동물', a);
}

/* 2-1. 완강기 층 경계: 피난층·1~2층·11층 이상은 묻지 않고 계획서에도 없음 (소방시설법 시행령 별표 4 제3호가목) */
let ln = 0;
for (const 집 of ASKS) for (let 층 = 1; 층 <= 15; 층++) {
  const a = { 집, 층: String(층), 지은때: '', 시설: { 대피공간: '없어요', 경량칸막이: '없어요', 하향식피난구: '없어요', 완강기: '있어요' }, 가족: [] };
  const want = 층 >= 3 && 층 <= 10, asked = P.askedFacilities(a).includes('완강기');
  const shown = P.toText(P.build(a)).includes('완강기'), skipNote = !!P.screenText('화면.완강기건너뜀', a);
  if (asked !== want || shown !== want || skipNote === want) fail(`완강기 층 경계: ${집} ${층}층 → 물음 ${asked} · 계획서 ${shown} · 건너뜀 안내 ${skipNote}`);
  ln++;
}

/* 2-2. 폰 요약 그림 갈래: 아파트는 '우리 집 불' + '다른 집 불' 두 갈래, 나머지는 한 갈래 (그림 크기는 tools/인쇄시험.js) */
for (const 집 of HOUSES) {
  const a = { 집, 층: '5', 시설: {}, 가족: [] };
  const first = ['요약.첫행동.아파트', '요약.첫행동.주택'].filter(k => P.screenText(k, a));
  const other = P.screenItem('요약.다른집.아파트', a).lines;
  if (first.length !== 1 || (other.length === 2) !== (집 === '아파트') || (집 !== '아파트' && other.length)) fail(`요약 그림 갈래가 안 맞음: ${집} → 첫 행동 ${first.length}개 · 다른 집 ${other.length}줄`);
}

/* 3. 지은 때 힌트 */
let hn = 0;
for (const 집 of HOUSES) for (const 층 of ['2', '3', '4', '12']) for (const 지은때 of ['1992전', '1992-2005', '2005후', '모름']) for (const card of P.FACILITIES) {
  const h = P.hints({ 집, 층, 지은때 }, card);
  const high = 집 === '아파트' && Number(층) >= 4;
  let want = '';
  if (high && 지은때 === '1992전') want = '1992년 전';
  if (high && 지은때 === '1992-2005' && card === '경량칸막이') want = '1992~2005년';
  if (high && 지은때 === '2005후' && card !== '완강기') want = '2005년 뒤';
  const ok = want ? h.length === 2 && h[0].includes(want) && h[1].includes('무렵') : h.length === 0;
  if (!ok) fail(`힌트가 안 맞음: ${집} ${층}층 ${지은때} ${card} → ${JSON.stringify(h)}`);
  hn++;
}

/* 4. 한 번도 안 쓰이는 문구 (화면 문구는 화면.js 에서 찾음) */
const screenSrc = fs.readFileSync(path.join(ROOT, '대피계획/화면.js'), 'utf8');
for (const id of Object.keys(T)) {
  if (usedIds.has(id) || id.startsWith('화면.힌트.') || id === '화면.무렵') continue;
  if (id.startsWith('화면.시설.') && screenSrc.includes("'화면.시설.'")) continue;
  if (!screenSrc.includes(`'${id}'`)) fail(`어디에도 안 쓰이는 문구: ${id}`);
}

/* 5. 문구 파일이 깨졌을 때 */
const broken = P.readTexts(undefined);
for (const 집 of HOUSES) {
  const p = P.build({ 집, 층: '5', 시설: {}, 소화기: '없어요', 감지기: '없어요', 가족: [] }, { texts: broken });
  if (!p.fallbackUsed || !p.fire.length || !p.quake || !p.todo.length) fail(`행동요령.js 가 깨졌을 때 ${집} 계획서가 비어 있음`);
}
const half = P.readTexts({ 항목: Object.assign({}, T, { 지진: { 줄: '목록이 아님' } }) });
if (!half.fallbackUsed || P.build({ 집: '빌라', 층: '2', 시설: {}, 가족: [] }, { texts: half }).quake.lines.length !== 2) fail('지진 문구 하나만 깨졌을 때 기본 문구로 바뀌지 않음');

/* 6. 설정 주소·조사 */
const st = P.readSettings({ 게임주소: 'javascript:alert(1)', 대피소찾기주소: 'https://example.org/a' });
if (st.게임주소 !== '' || st.대피소찾기주소 !== 'https://example.org/a') fail('설정 주소 거르기가 이상함');
if (P.readSettings({ 게임주소: '../게임/index.html' }).게임주소 !== '../게임/index.html') fail('상대 주소가 지워짐');
if (P.readSettings(undefined).옥상대피로질문 !== false) fail('설정 파일이 깨졌을 때 기본값이 이상함');
if (P.build({ 집: '빌라', 층: '2', 시설: {}, 가족: [], 만남불: '가'.repeat(30) }).meet.fire.length !== 20) fail('만나는 곳이 20자에서 잘리지 않음');
const subj = { 아빠: '아빠가', 삼촌: '삼촌이', '아이 1': '아이 1이', '아이 2': '아이 2가', 나: '내가', 할머니: '할머니가', Tom: 'Tom이(가)' };
for (const k of Object.keys(subj)) if (P.subj(k) !== subj[k]) fail(`조사: ${k} → ${P.subj(k)} (기대 ${subj[k]})`);

console.log(`계획서 ${n.toLocaleString()}가지 · 완강기 층 경계 ${ln}가지 · 힌트 ${hn}가지 · 문구 ${Object.keys(T).length}개 점검`);
if (failCount) {
  console.log(`실패 ${failCount}건`);
  shown.forEach(x => console.log(' - ' + x));
  process.exit(1);
}
console.log('통과: 빈칸·이상한 글자·앞뒤가 안 맞는 문장 없음');
