// 22-1-6-2-01-old 기체의 온도와 부피 관계 — ① 빨대 실험 ② 입자 모형 ③ 오줌싸개 인형
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createStraw, TEMPS } from './straw.js';
import { createModel } from './model.js';
import { createDoll } from './doll.js';

const UNIT = '22-1-6-2-01-old';
SimBridge.init(UNIT);
const $ = (s) => document.querySelector(s);
const app = { tab: 'straw', paused: false, fast: false, quality: 'high', locked: false };

/* ═════════════ 소리 (Web Audio 합성, 첫 입력 뒤 시작) ═════════════ */
const tone = (o) => sound._tone(o);
const noise = (o) => sound._noise(o);
const sfx = {
  tok() { sound.soft(); },
  softLow() { tone({ freq: 480, freq2: 400, type: 'sine', dur: 0.08, vol: 0.12 }); },
  ding() { sound.ding(); },
  wrong() { tone({ freq: 230, freq2: 190, type: 'triangle', dur: 0.3, vol: 0.16 }); },
  clack() { tone({ freq: 2400, freq2: 1500, type: 'triangle', dur: 0.04, vol: 0.2 }); noise({ dur: 0.04, from: 4000, to: 2400, vol: 0.12 }); tone({ freq: 900, type: 'square', dur: 0.03, vol: 0.05, delay: 0.05 }); },
  boop() { tone({ freq: 220, freq2: 420, type: 'sine', dur: 0.22, vol: 0.14 }); },
  beep() { tone({ freq: 1760, type: 'square', dur: 0.09, vol: 0.06 }); tone({ freq: 1760, type: 'square', dur: 0.09, vol: 0.06, delay: 0.14 }); },
  scribble() { noise({ dur: 0.12, from: 2500, to: 5200, vol: 0.09 }); setTimeout(() => noise({ dur: 0.1, from: 3000, to: 5600, vol: 0.07 }), 110); },
  flip() { tone({ freq: 500, freq2: 900, type: 'triangle', dur: 0.12, vol: 0.1 }); },
  dot(k = 0.5) { tone({ freq: 520 + k * 600, type: 'sine', dur: 0.08, vol: 0.13 }); },
  tickT(k) { tone({ freq: 380 + k * 900, type: 'sine', dur: 0.035, vol: 0.06 }); },
  slide(up) { tone({ freq: up ? 140 : 190, freq2: up ? 190 : 140, type: 'triangle', dur: 0.35, vol: 0.06 }); },
  hit(k) { tone({ freq: 2200 + k * 1400, type: 'sine', dur: 0.018, vol: 0.015 + k * 0.035 }); },
  shutter() { noise({ dur: 0.05, from: 3000, to: 1200, vol: 0.16 }); tone({ freq: 1500, freq2: 900, type: 'square', dur: 0.03, vol: 0.05, delay: 0.07 }); noise({ dur: 0.04, from: 2600, to: 1400, vol: 0.1 }); },
  on() { tone({ freq: 660, freq2: 990, type: 'sine', dur: 0.1, vol: 0.12 }); },
  off() { tone({ freq: 800, freq2: 520, type: 'sine', dur: 0.1, vol: 0.1 }); },
  plop() { tone({ freq: 680, freq2: 160, type: 'sine', dur: 0.18, vol: 0.2 }); noise({ dur: 0.2, from: 1800, to: 600, vol: 0.08 }); },
  blub() { const f = 380 + Math.random() * 260; tone({ freq: f, freq2: f * 1.8, type: 'sine', dur: 0.07, vol: 0.1 }); },
  gurgle() { [0, 0.07, 0.15].forEach((d, i) => tone({ freq: 300 + i * 70, freq2: 520 + i * 60, type: 'sine', dur: 0.06, vol: 0.07, delay: d })); },
  hiss(k = 0.5) { noise({ dur: 0.3, from: 3000, to: 6000, vol: 0.03 + 0.06 * k }); },
  pourStart() { const s = sound.sweep(); s.set(0.25); return s; },
  whoosh() { sound.whoosh(); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
};

/* ═════════════ 공통 도우미 ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
const bubbleTimers = new Map();
function bubble(el, html, cls = '', ms = 4200) {
  if (!el) return;
  el.innerHTML = html; el.className = 'bubble ' + cls; el.hidden = false;
  clearTimeout(bubbleTimers.get(el)); bubbleTimers.set(el, setTimeout(() => { el.hidden = true; }, ms));
}
let guide = null;
const C = { sfx, sound, mark, bubble, locked: () => app.locked, isLow: () => app.quality === 'low', refresh: () => guide && guide.refresh() };
const straw = createStraw(C);
const model = createModel(C);
const doll = createDoll(C);
const MODS = { straw, model, doll };

/* ═════════════ 미션 ═════════════ */
const GROUPS = [
  { tab: 'straw', name: '① 빨대 실험' },
  { tab: 'model', name: '② 입자 모형' },
  { tab: 'doll', name: '③ 오줌싸개 인형' },
];
const TABNUM = { straw: '①', model: '②', doll: '③' };
const KEY_T = [0, 273, 546];
const MISSIONS = [
  { id: 'setup', label: '준비', tab: 'straw', step: '준비', text: '빨대를 막힌 끝이 아래로 가게 눈금실린더에 넣기', ok: () => straw.S.fixed },
  { id: 'mark', label: '표시', tab: 'straw', step: '표시 6곳', text: '50 ℃부터 5 ℃마다 방울 위치를 유성펜으로 6번 표시하기', ok: () => TEMPS.every((t) => t in straw.S.marks),
    extra: () => `<span class="dots">${TEMPS.map((t) => `<b class="${t in straw.S.marks ? 'on' : ''}" title="${t} ℃">${t in straw.S.marks ? '✓' : '○'}</b>`).join('')}</span>` },
  { id: 'record', label: '기록', tab: 'straw', step: '기록', text: '돋보기로 눈금을 세어 기록표 6칸 채우고 확인', ok: () => straw.tableOk() === 6 },
  { id: 'graph', label: '그래프', tab: 'straw', step: '그래프', text: '그래프에 점 6개를 찍고 확인', ok: () => straw.S.graphOk },
  { id: 'groups', label: '모둠비교', tab: 'straw', step: '모둠 비교', text: '다른 모둠 결과와 비교해 공통점 고르기', ok: () => straw.S.groupsOk && straw.S.groupsShown },
  { id: 'snap3', label: '스냅샷', tab: 'model', step: '스냅샷 3장', text: '0 ℃, 273 ℃, 546 ℃에서 모습을 하나씩 남기기', ok: () => KEY_T.every((t) => model.S.snaps.some((s) => s.T === t)),
    extra: () => `<span class="dots">${KEY_T.map((t) => `<b class="${model.S.snaps.some((s) => s.T === t) ? 'on' : ''}">${t}</b>`).join('')}</span>` },
  { id: 'track', label: '따라가기', tab: 'model', step: '입자 따라가기', text: '입자 하나 따라가기를 켜고 낮은 온도·높은 온도에서 3초씩 보기', ok: () => model.S.trackSec.low >= 3 && model.S.trackSec.high >= 3 },
  { id: 'model', label: '모형확인', tab: 'model', step: '모형 확인표', text: '"온도를 높이면?" 확인표 4줄 고르고 확인', ok: () => model.S.modelOk },
  { id: 'hotDip', label: '뜨거운물', tab: 'doll', step: '뜨거운 물', text: '인형을 뜨거운 물에 넣어 보기', ok: () => doll.S.hotDone },
  { id: 'coldDip', label: '찬물', tab: 'doll', step: '찬물', text: '인형을 찬물로 옮겨 물이 들어가게 하기', ok: () => doll.S.coldDone },
  { id: 'squirt', label: '뿜기', tab: 'doll', step: '뜨거운 물 붓기', text: '인형을 쟁반에 세우고 머리에 뜨거운 물 붓기', ok: () => doll.S.squirtDone },
  { id: 'dollWhy', label: '인형까닭', tab: 'doll', step: '까닭 고르기', text: '물이 뿜어져 나온 까닭을 고르고 확인', ok: () => doll.S.whyOk },
];

/* 힌트(교사가 웹앱 대시보드에서 켬) — 강조할 곳·손가락 동작·말풍선 (정답은 말하지 않음) */
const firstInput = () => [...document.querySelectorAll('#recTable input')].find((i) => !i.disabled && (i.value === '' || i.parentElement.classList.contains('bad')));
const HINTS = {
  setup: () => (straw.S.closedUp
    ? { target: '#sFlip', action: 'click', text: '막힌 끝(납작한 쪽)이 어느 쪽인지 살펴봐요. <b>[↕ 뒤집기]</b>로 위아래를 바꿀 수 있어요.' }
    : { target: '#cvStraw', point: straw.pt.straw, action: 'drag', toPoint: straw.pt.cylinder, text: '빨대를 끌어 <b>눈금실린더 속</b>에 세워요. ([⬇ 빨대 넣기]도 돼요)' }),
  mark: () => (straw.S.waiting == null
    ? { target: '#cvStraw', point: straw.pt.thermo, action: 'look', text: '목표 온도가 될 때까지 <b>온도계</b>를 지켜봐요. (위쪽 ⏩ 빠르게도 돼요)' }
    : { target: '#sMark', action: 'click', text: '<b>방울 아래쪽 경계</b>에 표시해요. (유성펜을 끌어 대도 돼요)' }),
  record: () => {
    if (!straw.S.lensUsed) return { target: '#cvStraw', point: straw.pt.lens, action: 'drag', toPoint: straw.pt.firstMark, text: '돋보기를 끌어 <b>표시 선</b> 위에 대요. 막힌 끝(눈금 10)부터 세어요.' };
    const i = firstInput();
    if (i) return { target: i, action: 'type', text: '가장 작은 눈금 수를 <b>어림해</b> 적어요. (소수 첫째 자리까지)' };
    return { target: '#sRecCheck', action: 'click', text: '다 적었으면 <b>확인</b>을 눌러요.' };
  },
  graph: () => (TEMPS.some((t) => straw.S.pts[t] == null)
    ? { target: '#graph', point: straw.pt.graphCol, action: 'click', text: '기록표 값을 보고 <b>그 온도 칸</b>에 점을 찍어요.' }
    : { target: '#sGraphCheck', action: 'click', text: '점 6개를 다 찍었으면 <b>확인</b>을 눌러요.' }),
  groups: () => (!straw.S.groupsShown
    ? { target: '#sGroups', action: 'click', text: '<b>다른 모둠 결과</b>를 그래프에 겹쳐 봐요.' }
    : !straw.S.groupsAnswer
      ? { target: '#groupOpts', action: 'click', text: '세 선이 어떻게 <b>기울어 있는지</b> 봐요.' }
      : { target: '#sGroupCheck', action: 'click', text: '골랐으면 <b>확인</b>을 눌러요.' }),
  snap3: () => {
    const t = model.pt.nextKey();
    if (t == null) return { target: '#mSnap', action: 'look' };
    if (model.S.T !== t) return { target: model.pt.quick, action: 'click', bubble: 'above', text: `<b>[${t} ℃]</b> 단추를 누르고 피스톤이 오르내리다 자리를 잡으면 모습을 남겨요.` };
    return { target: '#mSnap', action: 'click', bubble: 'above', text: '피스톤이 <b>자리를 잡을 때까지</b>(오른쪽 ◀ 평균 높이 화살표가 멈출 때까지) 기다렸다 남겨요.' };
  },
  track: () => (!model.S.track
    ? { target: '#mTrack', action: 'click', bubble: 'above', text: '<b>입자 하나 따라가기</b>를 켜요.' }
    : { target: '#mTemp', action: 'slide', text: '<b>50 ℃ 아래</b>와 <b>400 ℃ 위</b>에서 주황 입자의 자취를 비교해요.' }),
  model: () => {
    if (model.S.snaps.length < 2) return { target: '#mSnap', action: 'click', text: '먼저 스냅샷을 2장 이상 남겨요.' };
    const row = [...document.querySelectorAll('#mTable .mrow')].find((r) => !model.S.answer[r.dataset.row] || r.classList.contains('bad'));
    if (row) return { target: row, action: 'click', text: '입자 수·입자 확대·스냅샷을 보고 골라요.' };
    return { target: '#mCheck', action: 'click', text: '4줄을 다 골랐으면 <b>확인</b>을 눌러요.' };
  },
  hotDip: () => (doll.S.place !== 'hot'
    ? { target: '#cvDoll', point: doll.pt.doll, action: 'drag', toPoint: doll.pt.hot, text: '인형을 끌어 <b>뜨거운 물</b>에 넣고, 구멍에서 무엇이 나오는지 봐요.' }
    : { target: '#cvDoll', point: doll.pt.tag, action: 'look', text: '인형 속 공기 <b>온도</b>와 구멍을 지켜봐요.' }),
  coldDip: () => (doll.S.place !== 'cold'
    ? { target: '#cvDoll', point: doll.pt.doll, action: 'drag', toPoint: doll.pt.cold, text: '인형을 끌어 <b>찬물</b>로 옮겨요. 인형 속 공기는 어떻게 될까요?' }
    : { target: '#cvDoll', point: doll.pt.doll, action: 'look', text: '인형 속을 지켜봐요.' }),
  squirt: () => {
    if (doll.water() < 0.1 && doll.S.place !== 'tray') return { target: '#cvDoll', point: doll.pt.hot, action: 'look', text: '먼저 인형 속에 <b>물을 채워요</b>. (뜨거운 물 → 찬물)' };
    if (doll.S.place !== 'tray') return { target: '#cvDoll', point: doll.pt.doll, action: 'drag', toPoint: doll.pt.stand, text: '인형을 끌어 <b>쟁반 받침</b>에 세워요.' };
    if (doll.water() < 0.05) return { target: '#cvDoll', point: doll.pt.hot, action: 'look', text: '인형 속에 물이 없어요. 먼저 <b>물을 채워요</b>. (뜨거운 물 → 찬물)' };
    return { target: '#cvDoll', point: doll.pt.kettle, action: 'drag', toPoint: doll.pt.headTop, text: '주전자를 끌어 <b>인형 머리 위</b>에 대고 누르고 있어요. [⚬ 입자로 보기]를 켜고 부어 봐요.' };
  },
  dollWhy: () => (!doll.S.whyAnswer
    ? { target: '#whyOpts', action: 'click', text: '머리 속 <b>공기 입자</b>가 어떻게 변했는지 떠올려요.' }
    : { target: '#dWhyCheck', action: 'click', text: '골랐으면 <b>확인</b>을 눌러요.' }),
};
MISSIONS.forEach((m) => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map((m) => m.id));
const MDONE = new Set();
const groupDone = (g) => MISSIONS.filter((m) => m.tab === g.tab).every((m) => MDONE.has(m.id));
function progressExtra() {
  const b = doll.bridge();
  return {
    대미션: GROUPS.map((g) => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
    기록칸: `${straw.tableOk()}/6`,
    그래프: straw.S.graphOk ? '✓' : '○',
    인형물: `${b.squirted}%`,
  };
}
let missionKey = '';
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map((g) => g.tab);
  if (!app.locked) for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!app.locked) {
      const steps = {}, labels = {};
      MISSIONS.forEach((m) => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      SimBridge.progress(steps, labels, progressExtra());
    }
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter((g) => groupDone(g) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function renderSteps() {
  for (const g of GROUPS) {
    const el = document.querySelector(`.steps[data-steps="${g.tab}"]`); if (!el) continue;
    const ms = MISSIONS.filter((m) => m.tab === g.tab), next = ms.find((m) => !MDONE.has(m.id));
    el.innerHTML = ms.map((m, i) => `<li class="${MDONE.has(m.id) ? 'done' : ''}${next === m ? ' now' : ''}"><i>${MDONE.has(m.id) ? '✓' : i + 1}</i><span>${m.step}</span>${m.extra ? m.extra() : ''}</li>`).join('');
  }
}
let stepsKey = '';
function renderStepsSoon() {
  const k = [...MDONE].join() + '|' + Object.keys(straw.S.marks).join() + '|' + model.S.snaps.map((s) => s.T).join();
  if (k !== stepsKey) { stepsKey = k; renderSteps(); }
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tab').forEach((b) => {
    const g = GROUPS.find((x) => x.tab === b.dataset.tab), d = g && groupDone(g);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = MISSIONS.find((m) => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map((g) => {
    const ms = MISSIONS.filter((m) => m.tab === g.tab), k = ms.filter((m) => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map((m) => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  renderSteps();
  guide && guide.refresh();
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', (e) => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sfx.softLow()); });
$('#mpList').addEventListener('click', (e) => { const b = e.target.closest('.mitem'); if (!b) return; closeMissions(); setTab(b.dataset.tab); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

/* ═════════════ SimBridge 상태 (0.3초마다 모아서) ═════════════ */
function bridgeState() {
  return { tab: app.tab, ...straw.bridge(), ...model.bridge(), ...doll.bridge(), missionsDone: MDONE.size };
}
function flush() {
  dirty = false;
  if (!app.locked) SimBridge.setState(bridgeState());
  checkMissions();
  renderStepsSoon();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 300);

/* ═════════════ 탭·공통 조작 ═════════════ */
const guard = (fn) => (...a) => { if (!app.locked) fn(...a); };
function setTab(t, quiet = false) {
  if (!MODS[t]) return;
  if (t === app.tab) { if (!quiet) sfx.tok(); return; }
  if (app.tab === 'doll') doll.onHide();
  app.tab = t;
  document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === t));
  document.querySelectorAll('.pane').forEach((p) => { p.hidden = p.dataset.pane !== t; });
  $('#sheetPop').hidden = true;
  MODS[t].onShow();
  renderSteps();
  if (!quiet) sfx.whoosh();
  mark(); guide && guide.refresh();
}
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생' : '일시정지';
  document.body.classList.toggle('paused', p);
  mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); toast(app.paused ? '멈췄어요 (▶로 다시 재생)' : '다시 움직여요', 1800); }));
function setFast(f) {
  app.fast = f;
  $('#btnFast').setAttribute('aria-pressed', f);
  $('#btnFast').title = f ? '빠르게 켜짐 (누르면 보통 빠르기)' : '빠르게 (① 물 식는 속도 ×4, ②③ ×2)';
  mark();
}
$('#btnFast').addEventListener('click', guard(() => { setFast(!app.fast); sound.click(); toast(app.fast ? '⏩ 빠르게: ① 물 식는 속도 ×4 · ②③ ×2' : '보통 빠르기', 1800); }));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', q === 'low');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  Object.values(MODS).forEach((m) => m.setQuality && m.setQuality(q));
  mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (김·빛 효과를 줄여요)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  MODS[app.tab].reset();
  sfx.whoosh(); sfx.off();
  toast('이 탭의 실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요', 2600);
  mark();
}));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); $('#sheetPop').hidden = true; }
  if (app.locked) return;
  MODS[app.tab].onKey && MODS[app.tab].onKey(e);
});
window.addEventListener('keyup', (e) => { if (app.tab === 'doll') doll.onKeyUp(e); });

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;
  if (on) { closeMissions(); closeRestart(); Object.values(MODS).forEach((m) => m.cancelDrag && m.cancelDrag()); }
  document.querySelectorAll('.pane input').forEach((i) => { i.disabled = on || i.dataset.off === '1'; });
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-1-6-2-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  const base = { tab: app.tab, quality: app.quality, fast: app.fast, missions: [...MDONE], straw: straw.snapshot(), doll: doll.snapshot() };
  const m = model.snapshot();
  return [{ ...base, model: m }, { ...base, model: { ...m, snaps: m.snaps.map((s) => ({ ...s, p: [] })) } }];
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach((id) => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (d.fast) setFast(true);
    if (!d.keepMissions) { straw.restore(d.straw); model.restore(d.model); doll.restore(d.doll); }
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard((e) => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sfx.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sfx.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, fast: app.fast, tab: app.tab, keepMissions: true }));
  save.paused = true; sfx.whoosh();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sfx.whoosh();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#restartPop, #btnRestart')) closeRestart();
  if (!e.target.closest('#sheetPop, #sSheet')) $('#sheetPop').hidden = true;
});

/* ═════════════ 애니메이션 ═════════════ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const mod = MODS[app.tab];
  if (!app.paused && !app.locked) mod.update(dt, app.fast ? (app.tab === 'straw' ? 4 : 2) : 1);
  try { mod.draw(); } catch (e) { console.warn(e); }
  requestAnimationFrame(frame);
}

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
Object.values(MODS).forEach((m) => m.init());
if (restored && MODS[restored.tab] && restored.tab !== 'straw') setTab(restored.tab, true);
else straw.onShow();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: (id) => MDONE.has(id),
  prefix: (m) => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: (t) => document.querySelector(`.tab[data-tab="${t}"]`), tabName: (t) => GROUPS.find((g) => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔·자동 점검용 (모형 상태만)
window.__sim = { app, straw, model, doll, missions: MDONE, bridgeState, guide, setTab };
