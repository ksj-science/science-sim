// 15-3-5-2-02-old 사람의 유전 — ① 혀 말기·ABO식 혈액형 가계도 ② 적록 색맹 가계도(반성유전) ③ 유전 현상 모의 활동
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createPedTab } from './pedigree.js';
import { createMock } from './mock.js';

const UNIT = '15-3-5-2-02-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);
const app = { tab: 'auto', paused: false, quality: 'high', locked: false };

/* ═════════════ 애니메이션 시계 (일시정지하면 멈춤) ═════════════ */
let clock = 0;
const tweens = new Set();
const easeIO = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
function tween(ms, fn, owner, ease = easeIO) {
  return new Promise(res => {
    const tw = { t0: clock, ms: Math.max(1, ms), fn, res, owner, ease };
    tweens.add(tw);
    try { fn(0); } catch (e) { console.warn(e); }
  });
}
const wait = (ms, owner) => tween(ms, () => {}, owner, t => t);
function cancelTweens(owner) { for (const tw of [...tweens]) if (tw.owner === owner) { tweens.delete(tw); tw.res(); } }
let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last); last = now;
  if (!app.paused && !app.locked) clock += dt;
  for (const tw of [...tweens]) {
    const k = Math.min(1, Math.max(0, (clock - tw.t0) / tw.ms));
    try { tw.fn(tw.ease(k)); } catch (e) { console.warn(e); }
    if (k >= 1) { tweens.delete(tw); tw.res(); }
  }
  requestAnimationFrame(frame);
}

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  tok() { tone({ freq: 1250, freq2: 900, type: 'sine', dur: 0.05, vol: 0.12 }); },
  click() { tone({ freq: 2100, freq2: 1500, type: 'triangle', dur: 0.035, vol: 0.13 }); },
  ding() { sound.ding(); },
  wrong() { tone({ freq: 230, freq2: 190, type: 'triangle', dur: 0.3, vol: 0.16 }); },
  chord() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.32, vol: 0.11, delay: i * 0.08 })); },
  swoosh() { noise({ dur: 0.3, from: 900, to: 3200, vol: 0.06 }); tone({ freq: 500, freq2: 900, type: 'sine', dur: 0.2, vol: 0.04 }); },
  ticks(n = 10) { for (let i = 0; i < n; i++) tone({ freq: 1700 + (i % 3) * 140, type: 'sine', dur: 0.025, vol: 0.035, delay: i * 0.055 }); },
  throwUp() { noise({ dur: 0.32, from: 500, to: 2600, vol: 0.09 }); },
  clack(i = 0) { const f = 900 + i * 90; tone({ freq: f, freq2: f * 0.7, type: 'triangle', dur: 0.06, vol: 0.18 }); noise({ dur: 0.04, from: 3000, to: 1800, vol: 0.08 }); },
  pop() { tone({ freq: 420, freq2: 840, type: 'sine', dur: 0.14, vol: 0.16 }); },
  sparkle() { [1319, 1568, 1976, 2637].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.16, vol: 0.07, delay: i * 0.06 })); },
  rattle() { for (let i = 0; i < 6; i++) tone({ freq: 700 + Math.random() * 600, type: 'triangle', dur: 0.03, vol: 0.08, delay: i * 0.04 }); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
  whoosh() { sound.whoosh(); },
};

/* ═════════════ 공통 도우미 ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
const bubbleTimers = new Map();
function bubble(el, txt, cls = '', ms = 4200) {
  if (!el) return;
  el.innerHTML = txt; el.className = 'bubble ' + cls; el.hidden = false;
  clearTimeout(bubbleTimers.get(el)); bubbleTimers.set(el, setTimeout(() => { el.hidden = true; }, ms));
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.getBoundingClientRect(); el.classList.add('shake'); }
function svgPt(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}
const ctx = { app, sfx, sound, toast, tween, wait, cancelTweens, mark, bubble, shake, svgPt, isLow: () => app.quality === 'low', save: () => { if (!app.locked) save.saveSoon(snapshot); }, lastSim: null };

const auto = createPedTab(ctx, {
  tab: 'auto', svg: $('#autoSvg'), pop: $('#autoPop'), bubble: $('#autoBubble'), views: ['tongue', 'abo'],
  viewBtns: [$('#vTongue'), $('#vAbo')],
  els: {
    domCard: $('#aDomCard'), dom: $('#aDom'), domFb: $('#aDomFb'), check: $('#aCheck'), checkFb: $('#aCheckFb'),
    kidsCard: $('#aKidsCard'), kids: $('#aKids'), kidsBtn: $('#aKidsBtn'), kidsFb: $('#aKidsFb'),
    probQ: $('#aProbQ'), prob: $('#aProb'), probFb: $('#aProbFb'), pairs: $('#aPairs'),
    simBtn: $('#aSimBtn'), simSub: $('#aSimSub'), sim: $('#aSim'),
  },
});
const xlink = createPedTab(ctx, {
  tab: 'xlink', svg: $('#xSvg'), pop: $('#xPop'), bubble: $('#xBubble'), views: ['color'],
  els: {
    domCard: $('#xDomCard'), dom: $('#xDom'), domFb: $('#xDomFb'), check: $('#xCheck'), checkFb: $('#xCheckFb'),
    probQ: $('#xProbQ'), prob: $('#xProb'), probFb: $('#xProbFb'), pairs: $('#xPairs'),
    simBtn: $('#xSimBtn'), simSub: $('#xSimSub'), sim: $('#xSim'),
  },
});
const mock = createMock(ctx, {
  svg: $('#mockSvg'), bubble: $('#mBubble'), table: $('#mTable'), tableSub: $('#mTableSub'), pop: $('#mPop'), random: $('#mRandom'),
  stepT: $('#mStepT'), stepSub: $('#mStepSub'), step: $('#mStep'),
  throwBtn: $('#mThrowBtn'), joinBtn: $('#mJoinBtn'), againBtn: $('#mAgainBtn'), status: $('#mStatus'),
  manyBtn: $('#mManyBtn'), manyN: $('#mManyN'), many: $('#mMany'),
});
const MODS = { auto, xlink, mock };
// ① 탭 우열 카드 번호(혀 말기 1, ABO 없음) · 확률 카드 번호 맞추기
const syncAutoNums = () => {
  $('#aProbN').textContent = auto.view === 'abo' ? '6' : '3';
  $('#aNote').innerHTML = auto.view === 'abo' ? '대립유전자 A·B·O <b>3가지</b> 중 한 사람이 <b>2개</b> · A·B는 O에 우성, A와 B는 우열 없음' : '상염색체 유전 — 성별에 따른 빈도 차이 없음';
};

/* ① 사람의 다양한 유전 형질 카드 (미션 아님) */
const TRAITS6 = [
  ['👅', '혀 말기', '가능', '불가능'], ['👁', '눈꺼풀', '쌍꺼풀', '외까풀'], ['👂', '귓불 모양', '분리형', '부착형'],
  ['🙂', '이마 모양', 'V자형', '일자형'], ['👍', '엄지 모양', '굽는 엄지', '굽지 않는 엄지'], ['😊', '보조개', '있음', '없음'],
];
$('#traits6').innerHTML = TRAITS6.map(([e, n, a, b], i) => `<button class="btn t6" data-i="${i}" aria-pressed="false"><span class="fr"><i>${e}</i>${n}</span><span class="bk"><b>${a}</b><small>또는</small><b>${b}</b></span></button>`).join('');
$('#traits6').addEventListener('click', e => { const b = e.target.closest('.t6'); if (!b) return; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); sfx.tok(); });
$('#traitsBtn').addEventListener('click', () => {
  const box = $('#traits6'), open = box.hidden;
  box.hidden = !open; $('#traitsBtn').setAttribute('aria-expanded', open); $('#traitsBtn span').textContent = open ? '▴' : '▾';
  sound.soft();
});
document.addEventListener('pointerdown', e => {
  if (!$('#traits6').hidden && !e.target.closest('.tcard')) { $('#traits6').hidden = true; $('#traitsBtn').setAttribute('aria-expanded', 'false'); $('#traitsBtn span').textContent = '▾'; }
});

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: 'auto', name: '① 혀 말기·ABO식 혈액형' },
  { tab: 'xlink', name: '② 적록 색맹' },
  { tab: 'mock', name: '③ 유전 현상 모의 활동' },
];
const T = () => auto.S.tongue, A = () => auto.S.abo, C = () => xlink.S.color, M = () => mock.S;
const MISSIONS = [
  { id: 'tDom', label: '혀우열', tab: 'auto', view: 'tongue', step: '혀 말기 우열', text: '혀 말기 가능이 우성인지 열성인지 근거와 함께 고르기', ok: () => T().domOk },
  { id: 'tGeno', label: '혀유전자형', tab: 'auto', view: 'tongue', step: '혀 말기 유전자형', text: '8명의 혀 말기 유전자형을 쓰고 [가계도 확인]', ok: () => T().passed },
  { id: 'tProb', label: '혀확률', tab: 'auto', view: 'tongue', step: '혀 말기 확률', text: '8의 동생이 혀 말기가 가능할 확률 고르기', ok: () => T().probOk },
  { id: 'aGeno', label: '혈액형유전자형', tab: 'auto', view: 'abo', step: 'ABO 유전자형', text: 'ABO식 혈액형 가계도로 바꿔 8명 유전자형 쓰고 확인', ok: () => A().passed },
  { id: 'aKids', label: '자손혈액형', tab: 'auto', view: 'abo', step: '자손 혈액형', text: '6과 7 사이에서 태어날 수 있는 혈액형 모두 고르기', ok: () => A().kidsOk },
  { id: 'aProb', label: '혈액형확률', tab: 'auto', view: 'abo', step: 'ABO 확률', text: '8의 동생이 3과 같은 혈액형일 확률 고르기', ok: () => A().probOk },
  { id: 'cDom', label: '색맹우열', tab: 'xlink', step: '색맹 우열', text: '적록 색맹이 우성인지 열성인지 근거와 함께 고르기', ok: () => C().domOk },
  { id: 'cGeno', label: '색맹유전자형', tab: 'xlink', step: '색맹 유전자형', text: '10명의 유전자형을 X, X′, Y로 쓰고 확인', ok: () => C().passed },
  { id: 'cProb', label: '색맹확률', tab: 'xlink', step: '색맹 확률', text: '(가)와 정상 남자 사이에서 적록 색맹인 아들이 태어날 확률 고르기', ok: () => C().probOk },
  { id: 'cMany', label: '자녀100명', tab: 'xlink', step: '자녀 100명', text: '자녀 100명을 태어나게 해 딸과 아들 비교하기', ok: () => !!C().sim },
  { id: 'mParent', label: '부모정하기', tab: 'mock', step: '부모 정하기', text: '부모의 다섯 형질 유전자형을 모두 정하기', ok: () => mock.parentsSet() },
  { id: 'mThrow', label: '던지기', tab: 'mock', step: '염색체 던지기', text: '부모의 염색체를 던져 정자와 난자 만들고 뜻 고르기', ok: () => M().qThrowOk },
  { id: 'mKid1', label: '첫째', tab: 'mock', step: '첫째 아이', text: '정자와 난자를 짝지어 첫째 아이 얼굴 완성하기', ok: () => M().qJoinOk && !!(M().kids[0] && M().kids[0].done) },
  { id: 'mKid2', label: '둘째', tab: 'mock', step: '둘째 아이', text: '다시 던지고 짝지어 둘째 아이 얼굴 완성하기', ok: () => !!(M().kids[1] && M().kids[1].done) },
  { id: 'mCompare', label: '형제비교', tab: 'mock', step: '형제 비교', text: '첫째와 둘째가 다를 수 있는 까닭 고르기', ok: () => M().compareOk },
  { id: 'mMany', label: '20명', tab: 'mock', step: '아이 20명', text: '아이 20명 더 만들어 비율 보기', ok: () => M().many.M >= 20 },
];

/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js) */
const viewFirst = v => ((v === 'tongue' || v === 'abo') && auto.view !== v ? { target: v === 'abo' ? '#vAbo' : '#vTongue', text: `먼저 위쪽 <b>${v === 'abo' ? '🩸 ABO식 혈액형 가계도' : '👅 혀 말기 가계도'}</b> 단추를 눌러 가계도를 바꿔요.` } : null);
const genoHint = (mod, v, txt) => () => viewFirst(v) || (
  mod.firstWrong() ? { target: () => mod.firstWrong(), text: '주황 테두리(또는 ?)인 사람을 눌러 다시 골라요. 이 사람의 부모나 자녀를 함께 살펴봐요.' }
    : mod.allFilled() ? { target: v === 'color' ? '#xCheck' : '#aCheck', text: '다 썼으면 <b>가계도 확인</b>을 눌러요.' }
      : { target: () => mod.firstEmpty(), text: txt });
const HINTS = {
  tDom: () => viewFirst('tongue') || { target: () => auto.personEl(6), action: 'look', text: '1·2와 그 자녀 <b>6</b>의 혀 말기를 비교해 보고, 오른쪽 <b>우열 판단</b>에서 하나 골라요.' },
  tGeno: genoHint(auto, 'tongue', '사람을 눌러 유전자형을 골라요. <b>확실히 정할 수 없는 사람</b>도 있어요.'),
  tProb: () => viewFirst('tongue') || { target: '#aSimBtn', text: '6과 7이 줄 수 있는 유전자를 떠올리거나 <b>동생을 여러 명</b> 태어나게 해 보고, 위 확률 칩을 골라요.' },
  aGeno: genoHint(auto, 'abo', '사람을 눌러 유전자형을 골라요. <b>O형 8</b>이 받은 유전자는 어디서 왔을까요?'),
  aKids: () => viewFirst('abo') || { target: A().kids.length ? '#aKidsBtn' : '#aKids', text: '6과 7이 각각 줄 수 있는 유전자 두 가지를 짝지어 보고, 나올 수 있는 혈액형을 <b>모두</b> 고른 뒤 확인해요.' },
  aProb: () => viewFirst('abo') || { target: () => auto.personEl(3), action: 'look', text: '<b>3</b>의 혈액형을 먼저 확인하고, 오른쪽 확률 칩을 골라요.' },
  cDom: { target: () => xlink.personEl(7), action: 'look', text: '정상인 부모 <b>3·4</b>에게서 태어난 자녀 <b>7</b>을 보고, 오른쪽 우열 판단에서 하나 골라요.' },
  cGeno: genoHint(xlink, 'color', '사람을 눌러 유전자형을 골라요. 남자는 X를 <b>어머니</b>에게서, Y를 <b>아버지</b>에게서 받아요.'),
  cProb: { target: '#xCouple', action: 'look', text: '(가)가 줄 수 있는 X 두 가지와 남자가 줄 수 있는 X·Y를 짝지어 보고, 오른쪽 확률 칩을 골라요.' },
  cMany: { target: '#xSimBtn', text: '<b>자녀 100명 태어나게 하기</b>를 누르고 딸과 아들의 막대를 비교해 봐요.' },
  mParent: () => ({ target: () => mock.firstEmptyCell(), text: '기록표의 <b>부·모 칸</b>을 눌러 유전자형을 하나씩 골라요. (🎲 무작위도 돼요)' }),
  mThrow: () => (mock.allThrown()
    ? { target: '#mStep', action: 'look', text: '윗면 하나만 생식세포로 가는 것은 무엇을 뜻할까요? 오른쪽에서 골라요.' }
    : { target: () => mock.firstStick(), action: 'drag', to: () => mock.firstStick(), toPoint: () => { const e = mock.firstStick(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - 70 }; }, text: '염색체 막대를 <b>위로 휙</b> 끌어 던져요. (눌러도 되고, 아래 🤾 모두 던지기도 돼요)' }),
  mKid1: () => mockKidHint(0),
  mKid2: () => mockKidHint(1),
  mCompare: { target: '#mStep', action: 'look', text: '같은 부모인데 왜 다를 수 있을까요? 두 얼굴 카드를 보고 오른쪽에서 골라요.' },
  mMany: { target: '#mManyBtn', text: '<b>아이 20명 더</b>를 눌러 여러 명이 되면 비율이 어떻게 보이는지 살펴봐요.' },
};
function mockKidHint(idx) {
  const ph = mock.phase();
  if (ph === 'parents') return HINTS.mParent();
  if (ph === 'next') return { target: '#mAgainBtn', text: '<b>둘째 아이 만들기</b>를 눌러요. 둘째는 염색체를 새로 던져요.' };
  if (ph === 'throw' || ph === 'qthrow') return HINTS.mThrow();
  if (ph === 'join') return { target: '#mSperm', action: 'drag', to: '#mEgg', text: '정자를 끌어 <b>난자</b>에 놓아 같은 번호끼리 짝지어요.' };
  if (ph === 'qjoin') return { target: '#mStep', action: 'look', text: '정자와 난자를 짝 짓는 것은 무엇을 뜻할까요?' };
  if (ph === 'pheno') return { target: Object.keys(mock.S.pick).length >= 6 ? '#mFaceBtn' : '#mStep', action: Object.keys(mock.S.pick).length >= 6 ? 'click' : 'look', text: '기록표의 유전자형을 보고 표현형을 골라 <b>얼굴 완성</b>을 눌러요.' };
  void idx;
  return { target: '#mStep', action: 'look' };
}
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const TABNUM = { auto: '①', xlink: '②', mock: '③' };
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!app.locked) {
      const steps = {}, labels = {};
      MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      SimBridge.progress(steps, labels, progressExtra());
    }
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); setTimeout(() => sfx.mission(), 250); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    if (!app.locked) save.saveNow(snapshot);
  }
}
function genoTries() { return (T().tries || 0) + (A().tries || 0) + (C().tries || 0); }
function progressExtra() {
  return {
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
    genoTries: genoTries(),
    kidsTotal: M().many.M,
    parentSet: mock.summary(),
  };
}
function renderSteps() {
  const ms = MISSIONS.filter(m => m.tab === app.tab);
  const next = ms.find(m => !MDONE.has(m.id));
  $('#steps').innerHTML = ms.map((m, i) => `<li class="${MDONE.has(m.id) ? 'done' : ''}${next === m ? ' now' : ''}" title="${m.text}"><i>${MDONE.has(m.id) ? '✓' : i + 1}</i><span>${m.step}</span></li>`).join('');
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tab').forEach(b => {
    const g = GROUPS.find(x => x.tab === b.dataset.tab), d = g && groupDone(g);
    b.classList.toggle('done', !!d); b.title = (d ? '대미션 완료! — ' : '') + g.name;
  });
  const next = MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-id="${m.id}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  renderSteps();
  guide && guide.refresh();
}
let guide = null;
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b) return;
  const m = MISSIONS.find(x => x.id === b.dataset.id);
  closeMissions(); setTab(m.tab);
  if (m.view && !app.locked) auto.setView(m.view);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

/* ═════════════ SimBridge 상태 ═════════════ */
function bridgeState() {
  return {
    tab: app.tab, autoView: auto.view, ...auto.bridge(), ...xlink.bridge(), ...mock.bridge(),
    genoTries: { tongue: T().tries || 0, abo: A().tries || 0, color: C().tries || 0 },
    sim100: ctx.lastSim,
  };
}
function flush() {
  dirty = false;
  if (!app.locked) SimBridge.setState(bridgeState());
  syncAutoNums();
  checkMissions();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 200);

/* ═════════════ 탭·공통 조작 ═════════════ */
const guard = fn => (...a) => { if (!app.locked) fn(...a); };
function setTab(t, quiet = false) {
  if (!MODS[t]) return;
  if (t === app.tab) { if (!quiet) { sfx.tok(); const st = $('#steps'); st.classList.remove('flash'); void st.offsetWidth; st.classList.add('flash'); } return; }
  Object.values(MODS).forEach(m => m.closePop && m.closePop());
  app.tab = t;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  document.querySelectorAll('.pane').forEach(p => { p.hidden = p.dataset.pane !== t; });
  MODS[t].onShow && MODS[t].onShow();
  renderSteps();
  if (!quiet) sfx.whoosh();
  mark();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '애니메이션 재생' : '애니메이션 일시정지';
  document.body.classList.toggle('paused', p);
  mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); toast(app.paused ? '애니메이션을 멈췄어요 (▶로 다시 재생)' : '애니메이션을 다시 재생해요', 2000); }));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', q === 'low');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  Object.values(MODS).forEach(m => m.setQuality && m.setQuality(q));
  mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (그림자·움직임을 줄여요)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  MODS[app.tab].reset();
  sfx.whoosh(); sound.reset();
  toast(app.tab === 'auto' ? '지금 보이는 가계도의 입력을 처음으로 돌렸어요 · 미션 기록은 그대로예요' : '이 탭의 조작을 처음으로 돌렸어요 · 미션 기록은 그대로예요', 2600);
  mark(); ctx.save();
}));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); Object.values(MODS).forEach(m => m.closePop && m.closePop()); }
});

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { closeMissions(); closeRestart(); Object.values(MODS).forEach(m => m.closePop && m.closePop()); }
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-5-2-02-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  const a = auto.snapshot(), x = xlink.snapshot();
  return {
    tab: app.tab, autoView: a.view, quality: app.quality, missions: [...MDONE],
    tongue: a.tongue, abo: a.abo, color: x.color, mock: mock.snapshot(), lastSim: ctx.lastSim,
    tries: { tongue: T().tries || 0, abo: A().tries || 0, color: C().tries || 0 },
  };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions) {
      auto.restore({ view: d.autoView, tongue: d.tongue, abo: d.abo });
      xlink.restore({ color: d.color });
      mock.restore(d.mock);
      ctx.lastSim = d.lastSim || null;
    }
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, tab: app.tab, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
Object.values(MODS).forEach(m => m.init());
if (restored && MODS[restored.tab] && restored.tab !== 'auto') setTab(restored.tab, true);
else MODS.auto.onShow();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: t => document.querySelector(`.tab[data-tab="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
syncAutoNums();
checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 확인용 (모형 상태만)
window.__sim = { app, auto, xlink, mock, missions: MDONE, bridgeState, guide, setTab };
