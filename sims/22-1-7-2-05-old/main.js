// 22-1-7-2-05-old 천체 망원경 관측소 — 미션·조작·안전·촬영·기록표·SimBridge
import { sound } from '../../lib/sound.js';
import { clamp, toast, FpsMonitor } from '../../lib/utils.js';
import {
  BODIES, SCENES, MISSIONS as MISSIONS_META, START_RIG, PARTS, MAIN_PARTS, FEATURES, TARGETS, TARGET_TIME, SLEW, ALT_MIN, ALT_MAX,
  FOCUS_STAR, focusAccuracy, magnification, trueFov, angSep, delta, wrap360, dirName, dirShort, DIRS8, vec, DEG,
} from './model.js';
import { renderView, targetInfo, insideCrop, fieldRadius, SKY_FOV } from './view.js';
import { makeAll } from './bodies.js';
import { Scene3D } from './scene3d.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';

SimBridge.init('22-1-7-2-05-old');
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const isLocked = () => SimBridge.locked || document.documentElement.classList.contains('sim-locked');
const r1 = v => Math.round(v * 10) / 10;

// ── 상태 ─────────────────────────────────────
const S = {
  mission: 'parts',
  scene: 'day',
  lastObs: 'parts',
  rigs: {},
  speed: 'fast',
  done: { m1Parts: false, m2Sun: false, m3Moon: false, m4Jupiter: false, m4Saturn: false, m5Record: false },
  partsSeen: new Set(), partsMatched: new Set(), partsWrong: 0, selCard: null,
  steps: { sun: {}, moon: {}, jupiter: {}, saturn: {} },
  nakedEyeMoonViewed: false,
  violations: [], violLast: {}, blocked: false,
  photos: [], photoSeq: 0,
  record: { dir: { sun: '', moon: '', jupiter: '', saturn: '' }, features: { sun: [], moon: [], jupiter: [], saturn: [] },
    photo: { sun: null, moon: null, jupiter: null, saturn: null }, jupiterMoonCount: null, memo: '' },
  quality: 'high',
  t0: performance.now(),
  highlight: null,
  sunMethods: new Set(),
};
for (const m of ['parts', 'sun', 'moon', 'planets']) S.rigs[m] = { ...START_RIG };
let R = S.rigs.parts; // 지금 미션의 망원경 상태
let imgs = null;

// ── 3D ──────────────────────────────────────
const bubble = $('#bubble');
const scene3d = new Scene3D($('#scene3d'), {
  onHover: (id, e) => { if (S.mission !== 'parts') return; if (id) showPartBubble(id, e, 'hover'); else hideBubble(); if (id) sound.tock(); },
  onHoverMove: e => moveBubble(e),
  onPick: (id, e) => onPartPick(id, e),
  onHighlightEnd: () => { S.highlight = null; requestView(); },
});

// ── 소리 보조 ─────────────────────────────────
const sfx = {
  thud() { sound._tone({ freq: 170, freq2: 110, type: 'sine', dur: 0.28, vol: 0.2 }); },
  alarm() { [0, 0.22, 0.44].forEach(d => sound._tone({ freq: 1180, type: 'square', dur: 0.13, vol: 0.05, delay: d })); },
  attach() { sound.switchClick(); sound._tone({ freq: 1500, freq2: 900, type: 'triangle', dur: 0.06, vol: 0.12, delay: 0.03 }); },
  detach() { sound.soft(); },
  metal() { sound.tap(); },
  done() { sound.rise(); },
  mission() { [523, 659, 784, 1047].forEach((f, i) => sound._tone({ freq: f, type: 'triangle', dur: 0.35, vol: 0.13, delay: i * 0.09 })); sound._tone({ freq: 1568, type: 'sine', dur: 0.6, vol: 0.05, delay: 0.36 }); },
  small() { [784, 1175].forEach((f, i) => sound._tone({ freq: f, type: 'triangle', dur: 0.22, vol: 0.12, delay: i * 0.08 })); },
  hint() { [660, 990].forEach((f, i) => sound._tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
};

// ── 대미션·소미션 (미션 목록 = 미션 카드 단계 = SimBridge.progress steps·labels) ──
const GROUPS = [
  { tab: 'parts', num: '①', name: '① 부품 익히기' },
  { tab: 'sun', num: '②', name: '② 태양 관측' },
  { tab: 'moon', num: '③', name: '③ 달 관측' },
  { tab: 'planets', num: '④', name: '④ 행성 관측' },
  { tab: 'record', num: '⑤', name: '⑤ 관측 기록' },
];
const seenN = () => MAIN_PARTS.filter(p => S.partsSeen.has(p)).length;
const MISSIONS = [
  { id: 'partsSee', label: '부품보기', tab: 'parts', text: '망원경 부품 6개를 하나씩 눌러 이름과 하는 일 알아보기',
    card: () => `망원경 부품을 하나씩 눌러 이름과 하는 일을 알아봐요 (${seenN()}/6)`, ok: () => seenN() >= 6 },
  { id: 'partsMatch', label: '이름맞히기', tab: 'parts', text: '이름 카드를 고른 뒤 그 부품을 눌러 6개 모두 맞히기',
    card: () => `이름 카드를 고른 뒤 그 부품을 눌러 맞혀요 (${S.partsMatched.size}/6)`, ok: () => S.partsMatched.size >= 6 },
  { id: 'sunCap', label: '뚜껑', tab: 'sun', text: '파인더 뚜껑 닫기',
    card: () => '파인더 뚜껑 닫기 <small>(태양은 파인더로 보지 않아요)</small>', ok: () => !!S.steps.sun.cap },
  { id: 'sunMethod', label: '관측방법', tab: 'sun', text: '관측 방법 고르기: 태양 필터 끼우기 또는 태양 투영판 달기', ok: () => !!S.steps.sun.method },
  { id: 'sunAim', label: '태양겨누기', tab: 'sun', text: '가대로 경통을 태양 쪽으로 — 경통 그림자가 가장 짧아지게', ok: () => !!S.steps.sun.aim },
  { id: 'sunCenter', label: '태양중앙', tab: 'sun', text: '접안렌즈(필터) 또는 투영판 창에서 태양을 시야 중앙에 넣고 초점 맞추기', ok: () => !!S.steps.sun.focus },
  { id: 'sunPhoto', label: '태양사진', tab: 'sun', text: '태양 촬영하기', card: () => '촬영하기', ok: () => !!S.steps.sun.photo },
  { id: 'moonGuide', label: '관측안내', tab: 'moon', text: '관측 안내 카드 확인하기', ok: () => !!S.steps.moon.guide },
  { id: 'moonNaked', label: '맨눈달', tab: 'moon', text: "'맨눈 하늘' 창에서 초승달 모양 보기", ok: () => !!S.nakedEyeMoonViewed },
  { id: 'moonFinder', label: '달파인더', tab: 'moon', text: '파인더 창에서 달을 십자선 가운데로', ok: () => !!S.steps.moon.finder },
  { id: 'moonCenter', label: '달중앙', tab: 'moon', text: '접안렌즈 창에서 달을 시야 중앙에 넣고 초점 맞추기', ok: () => !!S.steps.moon.center },
  { id: 'moonPhoto', label: '달사진', tab: 'moon', text: '달 촬영하기', card: () => '촬영하기', ok: () => !!S.steps.moon.photo },
  { id: 'jupFind', label: '목성찾기', tab: 'planets', sub: 'jupiter', text: '파인더로 목성 찾기', card: () => '파인더로 찾기', ok: () => !!S.steps.jupiter.finder },
  { id: 'jupCenter', label: '목성중앙', tab: 'planets', sub: 'jupiter', text: '접안렌즈로 목성을 시야 중앙에 넣고 초점 맞추기', card: () => '접안렌즈로 시야 중앙·초점', ok: () => !!S.steps.jupiter.center },
  { id: 'jupPhoto', label: '목성사진', tab: 'planets', sub: 'jupiter', text: '목성 촬영하기', card: () => '촬영하기', ok: () => !!S.steps.jupiter.photo },
  { id: 'satFind', label: '토성찾기', tab: 'planets', sub: 'saturn', text: '파인더로 토성 찾기', card: () => '파인더로 찾기', ok: () => !!S.steps.saturn.finder },
  { id: 'satCenter', label: '토성중앙', tab: 'planets', sub: 'saturn', text: '접안렌즈로 토성을 시야 중앙에 넣고 초점 맞추기', card: () => '접안렌즈로 시야 중앙·초점', ok: () => !!S.steps.saturn.center },
  { id: 'satPhoto', label: '토성사진', tab: 'planets', sub: 'saturn', text: '토성 촬영하기', card: () => '촬영하기', ok: () => !!S.steps.saturn.photo },
  { id: 'record', label: '기록표', tab: 'record', text: '관측 기록 정리표를 채우고 [기록 마치기] 누르기',
    card: () => '관측한 대상마다 방향·특징 2개 이상·사진을 골라 [기록 마치기]', ok: () => !!S.done.m5Record },
];

// 힌트(교사가 웹앱 결과 대시보드에서 켬, lib/sim-guide.js) — 어디를 어떻게 조작할지만. 정답·결과는 말하지 않음
const TABKO = { sky: '맨눈 하늘', finder: '파인더', eyepiece: '접안렌즈', projection: '투영판' };
const BODYKO = { sun: '태양', moon: '달', jupiter: '목성', saturn: '토성' };
const tabBtn = t => `.vtabs [data-tab="${t}"]`;
const devBtn = k => `.toggles [data-dev="${k}"]`;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 ? a : b; };
// 대상을 tab 창의 시야 가운데(+초점)로 — 지금 상태에 맞는 한 단계
function viewHint(body, tab, needFocus) {
  const nm = BODYKO[body], eul = nm + josa(nm, '을', '를');
  if (tab === 'finder' && R.finderCapOn) return { target: devBtn('finderCapOn'), text: '<b>파인더 뚜껑</b>을 눌러 열어야 파인더로 볼 수 있어요.' };
  if (R.viewTab !== tab) return { target: tabBtn(tab), text: `시야 창 위의 <b>${TABKO[tab]}</b> 탭을 눌러요.` };
  const ti = targetInfo(viewOpts(), tab);
  if (!(ti && ti.id === body && ti.centered)) {
    const how = body === 'sun' ? '경통 그림자 창도 함께 보며' : '관측 안내 카드의 방향(방위·고도)을 보고';
    return { target: '.dpad', text: `${how} 가대 단추(▲▼◀▶)로 ${eul} 시야 <b>가운데</b>로 옮겨요. 가까워지면 <b>천천히</b>로 바꿔요.` };
  }
  if (needFocus && curAccuracy() < 90) return { target: '#knob', action: 'slide', text: '<b>초점 조절 장치</b>를 돌리며 상이 가장 또렷해지는 곳을 찾아요.' };
  return null;
}
function sunViewHint(needFocus) {
  if (!R.filterOn && !R.projectionOn) return { target: '.toggles', action: 'look', text: '먼저 <b>태양 필터</b>나 <b>태양 투영판</b> 중 하나를 골라 끼워요.' };
  return viewHint('sun', R.filterOn ? 'eyepiece' : 'projection', needFocus);
}
const shootHint = h => h || { target: '#btnShoot', text: '시야 가운데·초점을 확인하고 <b>촬영</b>을 눌러요. 작은 천체는 2×·4× 확대도 써 봐요.' };
function partsSeeHint() {
  const id = MAIN_PARTS.find(p => !S.partsSeen.has(p));
  return { target: '#scene3d', point: () => {
    const r = $('#scene3d').getBoundingClientRect(), p = scene3d.screenOf(id);
    if (!p || p.behind) return null;
    return { x: r.left + p.x, y: r.top + p.y };
  }, text: '3D 망원경에서 아직 안 눌러 본 <b>부품</b>을 눌러 말풍선을 읽어요. 끌면 망원경을 돌려 볼 수 있어요.' };
}
function recordHint() {
  if ($('#recordDlg').hidden) return { target: '#missions [data-m="record"]', text: '<b>관측 기록</b>을 눌러 정리표를 열어요.' };
  for (const t of TARGETS.filter(observed)) {
    const nm = t === 'moon' ? '달' : BODIES[t].name;
    if (!S.record.dir[t]) return { target: `#rtable select[data-dir="${t}"]`, text: `${nm}${josa(nm, '을', '를')} 본 <b>방향</b>을 골라요(관측할 때 경통이 향한 방위를 떠올려요).` };
    if (S.record.features[t].length < 2) return { target: () => $(`#rtable [data-chip^="${t}:"]`)?.closest('.chips'), action: 'look', text: `사진과 시야 창에서 본 ${nm}의 <b>특징</b>을 2개 이상 골라요.` };
    if (!S.record.photo[t]) return { target: () => $(`#rtable [data-pick^="${t}:"]`)?.closest('.pick'), text: `${nm} 칸에 붙일 <b>내 사진</b>을 하나 골라요.` };
  }
  return { target: '#recDone', text: '다 채웠으면 <b>기록 마치기</b>를 눌러요.' };
}
const HINTS = {
  partsSee: partsSeeHint,
  partsMatch: () => S.selCard
    ? { target: '#scene3d', action: 'look', text: '고른 이름 카드에 맞는 부품을 3D 망원경에서 찾아 눌러요. 말풍선 설명을 떠올려 봐요.' }
    : { target: '.ncards button:not(.matched):not([disabled])', text: '아래 <b>이름 카드</b>를 하나 골라요.' },
  sunCap: { target: devBtn('finderCapOn'), text: '<b>파인더 뚜껑</b> 단추를 눌러 파인더를 덮어요.' },
  sunMethod: { target: '.toggles', action: 'look', text: '<b>태양 필터</b> 또는 <b>태양 투영판</b> 중 하나를 골라 눌러요.' },
  sunAim: { target: '.dpad', text: '가대 단추로 경통을 움직이며 오른쪽 아래 <b>경통 그림자</b>가 점선 동그라미만큼 짧아지게 해요.' },
  sunCenter: () => sunViewHint(true),
  sunPhoto: () => shootHint(sunViewHint(true)),
  moonGuide: () => $('#mcard').classList.contains('folded')
    ? { target: '.mhead', text: '<b>미션 카드</b>를 눌러 펼쳐요.' }
    : { target: '#guideOk', text: '관측 안내 카드를 읽고 <b>확인했어요</b>를 눌러요.' },
  moonNaked: () => R.viewTab !== 'sky'
    ? { target: tabBtn('sky'), text: '시야 창 위의 <b>맨눈 하늘</b> 탭을 눌러요.' }
    : { target: '.dpad', text: '관측 안내 카드의 방향으로 경통을 돌려 맨눈 하늘 창에 <b>초승달</b>이 들어오게 해요.' },
  moonFinder: () => viewHint('moon', 'finder', false),
  moonCenter: () => viewHint('moon', 'eyepiece', true),
  moonPhoto: () => shootHint(viewHint('moon', 'eyepiece', true)),
  jupFind: () => viewHint('jupiter', 'finder', false),
  jupCenter: () => viewHint('jupiter', 'eyepiece', true),
  jupPhoto: () => shootHint(viewHint('jupiter', 'eyepiece', true)),
  satFind: () => viewHint('saturn', 'finder', false),
  satCenter: () => viewHint('saturn', 'eyepiece', true),
  satPhoto: () => shootHint(viewHint('saturn', 'eyepiece', true)),
  record: recordHint,
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const GNUM = Object.fromEntries(GROUPS.map(g => [g.tab, g.num]));
const MDONE = new Set();
let booted = false, guide = null;
function groupDone(g) { return !!g && MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id)); }
function checkMissions() {
  const before = GROUPS.filter(groupDone).map(g => g.tab), fresh = [];
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  guide && guide.refresh();
  if (!fresh.length) return;
  renderMissions(); renderMissionCard(); updateHeader();
  if (!booted) return;
  const n = MDONE.size, N = MISSIONS.length, m = fresh[fresh.length - 1];
  const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
  if (n === N) { celebrate('🎉 모든 미션 완료! 확인 문제를 풀어 봐요'); }
  else if (newBig.length) {
    const g = newBig[newBig.length - 1];
    celebrate(`🏅 대미션 완료: ${g.name}!${g.tab === 'parts' ? ' 이제 ②~④를 골라요' : ''}`);
  } else { setTimeout(() => toast(`✓ 미션 완료: ${GNUM[m.tab]} ${m.text} (${n}/${N})`, 3200), 0); sfx.small(); } // 촬영 알림 뒤에 보이게
  const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
  saveAllNow();
}
let progKey = '';
function sendProgress() {
  const steps = {}, labels = {};
  MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
  const extra = { 사진: S.photos.length, 안전위반: S.violations.length, 시간: Math.floor((performance.now() - S.t0) / 60000) + '분',
    대미션: GROUPS.map(g => g.num + (groupDone(g) ? '✓' : '○')).join(' ') };
  const k = JSON.stringify([steps, extra]);
  if (k === progKey) return;
  progKey = k;
  SimBridge.progress(steps, labels, extra);
}
function renderMissions() {
  guide && guide.refresh();
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  const next = MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span>${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
}
function openMissions() {
  renderMissions();
  const cr = $('#btnMission').getBoundingClientRect(), pop = $('#missionPop');
  pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false;
  $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b || isLocked()) return;
  closeMissions(); if (b.dataset.tab !== S.mission || b.dataset.tab === 'record') setMission(b.dataset.tab);
});
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#missionPop, #btnMission')) closeMissions();
  if (!e.target.closest('#restartPop, #btnRestart')) closeRestart();
});
window.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMissions(); closeRestart(); } });
function openRestart() {
  const cr = $('#btnRestart').getBoundingClientRect(), pop = $('#restartPop');
  pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false;
  $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }

// ── 미션 ─────────────────────────────────────
function missionUnlocked(id) { return window.SimBridge.demo || id === 'parts' || id === 'record' || S.done.m1Parts; }
function setMission(id, quiet = false) {
  if (!missionUnlocked(id)) { toast('먼저 ① 부품 익히기를 끝내요'); sfx.thud(); return; }
  if (id === 'record') {
    S.mission = 'record';
    openRecord();
  } else {
    S.mission = id; S.lastObs = id;
    R = S.rigs[id];
    S.scene = MISSIONS_META.find(m => m.id === id).scene;
    scene3d.setScene(S.scene);
    if (!quiet) scene3d.camPreset('close');
  }
  scene3d.setPartsMode(S.mission === 'parts');
  scene3d.setBeam(S.lastObs !== 'parts');
  scene3d.setPinned(S.mission === 'parts' ? [...S.partsMatched] : [], Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v.name])));
  hideBubble();
  if (!quiet) sound.whoosh();
  applyRig();
  renderMissionCard();
  updateHeader();
  dirty();
}
$$('#missions button').forEach(b => b.addEventListener('click', () => { if (isLocked()) return; setMission(b.dataset.m); }));

function applyRig() {
  scene3d.setPointing(R.az, R.alt);
  scene3d.setFocus(R.focus);
  syncDevices3d();
  // 조작 패널 표시
  $$('#epSeg button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.ep === R.eyepiece)));
  $$('.toggles button').forEach(b => b.setAttribute('aria-pressed', String(!!R[b.dataset.dev])));
  $$('#zoomSeg button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.z === R.zoom)));
  updateTabs();
  updateFocusUI();
  updatePointUI();
  updateDeviceDim();
  $('#shadowWin').hidden = S.mission !== 'sun';
  $('#nameCards').hidden = S.mission !== 'parts';
  updateNameCards();
  lastCentered = false;
  requestView();
}
function syncDevices3d() {
  const sunAim = SCENES[S.scene].sunUp && angSep(R.az, R.alt, BODIES.sun.az, BODIES.sun.alt) < 1;
  scene3d.setDevices({ ...R, sunAimed: sunAim });
}

// ── 미션 카드 ─────────────────────────────────
// 미션 카드의 단계 = 그 대미션의 소미션(미션 목록과 같은 배열, ✓도 같은 판정)
function stepList(items) {
  let nowSet = false;
  return '<ul class="steps">' + items.map(([ok, text]) => {
    let cls = ok ? 'ok' : '';
    if (!ok && !nowSet) { cls = 'now'; nowSet = true; }
    return `<li class="${cls}">${text}</li>`;
  }).join('') + '</ul>';
}
const subSteps = (tab, sub) => stepList(MISSIONS.filter(m => m.tab === tab && (!sub || m.sub === sub)).map(m => [MDONE.has(m.id), m.card ? m.card() : m.text]));
// 선택 도전(미션에는 넣지 않음): 단계 목록과 구분해 한 줄로
const extraLine = (ok, text) => `<p class="extra${ok ? ' ok' : ''}"><span class="star">★</span> 선택 도전 · ${text}${ok ? ' <b>했어요 ✓</b>' : ''}</p>`;
function renderMissionCard() {
  const m = MISSIONS_META.find(x => x.id === S.mission);
  $('#mTitle').textContent = `${m.num} ${m.name}${groupDone(GROUPS.find(g => g.tab === m.id)) ? ' 🏅' : ''}`;
  $('#mTime').textContent = SCENES[S.scene].label;
  const b = $('#mBody');
  const st = S.steps;
  if (S.mission === 'parts') {
    b.innerHTML = subSteps('parts') + '<p class="note">마우스를 올리거나 눌러 보세요. 끌면 돌려 볼 수 있어요. 삼각대·균형추도 눌러 볼 수 있어요.</p>';
  } else if (S.mission === 'sun') {
    b.innerHTML = subSteps('sun') + extraLine(st.sun.both, '필터·투영판 두 방법 모두 해 보기') + '<p class="note">투영판으로 볼 때는 필터를 빼야 상이 밝게 맺혀요.</p>';
  } else if (S.mission === 'moon') {
    b.innerHTML = subSteps('moon') + extraLine(st.moon.filter, '달 필터 끼우기 <small>(권장)</small>') + `<div class="guide"><b>관측 안내 (천체 관측 프로그램)</b>초승달 — 19:00, 남서쪽 낮은 하늘(방위 230°, 고도 18°)
      <button id="guideOk">${st.moon.guide ? '✓ 확인했어요' : '확인했어요'}</button></div>`;
    $('#guideOk').addEventListener('click', () => { if (isLocked()) return; st.moon.guide = true; sound.soft(); renderMissionCard(); dirty(); });
  } else if (S.mission === 'planets') {
    b.innerHTML = `<h4>목성</h4>${subSteps('planets', 'jupiter')}<h4>토성</h4>${subSteps('planets', 'saturn')}
      ${extraLine(st.jupiter.hi && st.saturn.hi, '10 mm 접안렌즈로 바꿔 다시 초점 <small>(권장)</small>')}
      <div class="guide"><b>관측 안내 (천체 관측 프로그램) — 이름을 누르면 3D 하늘에 표시돼요</b>
      <button data-hl="saturn">토성 — 21:00, 남서쪽 하늘(방위 220°, 고도 30°)</button>
      <button data-hl="jupiter">목성 — 21:00, 동쪽 하늘(방위 80°, 고도 25°)</button></div>
      <p class="note">작은 행성은 촬영할 때 디지털 확대(2×·4×)를 써 보세요.</p>`;
    b.querySelectorAll('[data-hl]').forEach(btn => btn.addEventListener('click', () => {
      if (isLocked()) return;
      S.highlight = btn.dataset.hl; scene3d.setHighlight(btn.dataset.hl); sound.sparkle(); requestView();
    }));
  } else {
    b.innerHTML = subSteps('record') + `<p class="note" style="font-size:13px;color:var(--ink)">관측한 대상마다 방향·특징·사진을 정리해요. 태양·달·목성·토성 가운데 접안렌즈나 투영판으로 사진을 찍은 대상만 적을 수 있어요.</p>
      <button class="primary big" id="openRec">관측 기록 정리표 열기</button>`;
    $('#openRec').addEventListener('click', () => { if (isLocked()) return; openRecord(); sound.soft(); });
  }
}
function setFold(folded) {
  $('#mcard').classList.toggle('folded', folded);
  $('#btnFold').setAttribute('aria-expanded', String(!folded));
}
// 세로·좁은 화면에서는 미션 카드를 처음부터 한 줄로 접어 3D 망원경을 가리지 않게
const narrowMQ = window.matchMedia('(orientation: portrait), (max-width: 900px)');
setFold(narrowMQ.matches);
narrowMQ.addEventListener?.('change', e => setFold(e.matches));
$('.mhead').addEventListener('click', e => {
  if (e.target.closest('#btnFold') || isLocked() || !$('#mcard').classList.contains('folded')) return;
  setFold(false); sound.soft();
});
$('#btnFold').addEventListener('click', () => {
  const c = $('#mcard'); setFold(!c.classList.contains('folded'));
  sound.soft();
});

function updateHeader() {
  $$('#missions button').forEach(b => {
    const id = b.dataset.m;
    const done = groupDone(GROUPS.find(g => g.tab === id));
    b.classList.toggle('done', !!done);
    b.classList.toggle('locked', !missionUnlocked(id));
    if (S.mission === id) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    b.title = !missionUnlocked(id) ? '① 부품 익히기를 끝내면 열려요' : (done ? '대미션 완료!' : '');
  });
  const vc = S.violations.length;
  $('#violCount').textContent = vc;
  $('#violBadge').classList.toggle('has', vc > 0);
  $('#violBadge').setAttribute('aria-label', `안전 위반 횟수 ${vc}`);
  $('#albumCount').textContent = S.photos.length;
}
function celebrate(text) {
  const c = $('#celebrate'); c.textContent = text; c.classList.add('show'); sfx.mission();
  clearTimeout(celebrate.t); celebrate.t = setTimeout(() => c.classList.remove('show'), 3000);
}
function complete(key, text) {
  if (S.done[key]) return;
  S.done[key] = true; updateHeader(); dirty();
  saveAllNow();
}

// ── 부품 익히기 ──────────────────────────────
function bubbleAt(x, y, html, cls = '') {
  bubble.innerHTML = html; bubble.className = 'bubble ' + cls; bubble.hidden = false;
  const st = $('#stage').getBoundingClientRect();
  const w = bubble.offsetWidth, h = bubble.offsetHeight;
  bubble.style.left = clamp(x + 14, 6, st.width - w - 6) + 'px';
  bubble.style.top = clamp(y - h - 14, 6, st.height - h - 6) + 'px';
}
function showPartBubble(id, e, mode) {
  const st = $('#stage').getBoundingClientRect();
  const x = e ? e.clientX - st.left : scene3d.screenOf(id).x, y = e ? e.clientY - st.top : scene3d.screenOf(id).y;
  const matching = S.partsSeen.size >= 6 && MAIN_PARTS.every(p => S.partsSeen.has(p));
  if (matching && S.partsMatched.size < 6 && !PARTS[id].extra) {
    if (S.partsMatched.has(id)) bubbleAt(x, y, `<b>${PARTS[id].name}</b>${PARTS[id].desc}`, 'good');
    else bubbleAt(x, y, mode === 'hover' ? '<b>?</b>이름 카드를 고르고 눌러 보세요' : '<b>이름 카드를 먼저 골라요</b>아래 카드 중 하나를 누른 뒤 이 부품을 눌러요');
    return;
  }
  const p = PARTS[id];
  bubbleAt(x, y, `<b>${p.name}</b>${p.desc || '(이름 맞추기 대상은 아니에요)'}`);
}
function moveBubble(e) {
  if (bubble.hidden) return;
  const st = $('#stage').getBoundingClientRect();
  const w = bubble.offsetWidth, h = bubble.offsetHeight;
  bubble.style.left = clamp(e.clientX - st.left + 14, 6, st.width - w - 6) + 'px';
  bubble.style.top = clamp(e.clientY - st.top - h - 14, 6, st.height - h - 6) + 'px';
}
function hideBubble() { bubble.hidden = true; }
function onPartPick(id, e) {
  if (isLocked() || S.mission !== 'parts') return;
  if (!id) { hideBubble(); return; }
  const matching = MAIN_PARTS.every(p => S.partsSeen.has(p));
  if (matching && S.selCard && !PARTS[id].extra) {
    const st = $('#stage').getBoundingClientRect();
    const x = e.clientX - st.left, y = e.clientY - st.top;
    if (id === S.selCard) {
      S.partsMatched.add(id); S.selCard = null;
      sound.ding();
      bubbleAt(x, y, `<b>맞았어요! ${PARTS[id].name}</b>${PARTS[id].desc}`, 'good');
      scene3d.setPinned([...S.partsMatched], Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v.name])));
      if (S.partsMatched.size >= 6) complete('m1Parts', '미션 완료! ① 부품 익히기 — 이제 ②~④를 골라요');
    } else {
      S.partsWrong++;
      sfx.thud(); scene3d.wobble(id);
      bubbleAt(x, y, '<b>다시 해 보세요</b>고른 이름 카드와 다른 부품이에요', 'bad');
    }
    updateNameCards(); renderMissionCard(); updateHeader(); dirty();
    return;
  }
  if (!PARTS[id].extra && !S.partsSeen.has(id)) {
    S.partsSeen.add(id);
    if (MAIN_PARTS.every(p => S.partsSeen.has(p))) { toast('이제 이름 카드를 골라 부품 이름을 맞혀 봐요'); sound.chime(); }
  }
  sound.click();
  showPartBubble(id, e, 'click');
  updateNameCards(); renderMissionCard(); dirty();
}
function updateNameCards() {
  const ready = MAIN_PARTS.every(p => S.partsSeen.has(p));
  $('#nameHint').textContent = !ready ? `부품 6개를 모두 눌러 보면 이름 맞추기가 시작돼요 (${MAIN_PARTS.filter(p => S.partsSeen.has(p)).length}/6)`
    : S.partsMatched.size >= 6 ? '이름을 모두 맞혔어요!' : S.selCard ? `'${PARTS[S.selCard].name}' 카드를 골랐어요 — 3D 망원경에서 그 부품을 눌러요` : '이름 카드를 하나 고른 뒤, 3D 망원경에서 그 부품을 눌러요';
  $$('.ncards button').forEach(b => {
    const p = b.dataset.p;
    b.disabled = !ready || S.partsMatched.has(p);
    b.classList.toggle('matched', S.partsMatched.has(p));
    b.setAttribute('aria-pressed', String(S.selCard === p));
  });
}
$$('.ncards button').forEach(b => b.addEventListener('click', () => {
  if (isLocked()) return;
  S.selCard = S.selCard === b.dataset.p ? null : b.dataset.p;
  sound.soft(); hideBubble(); updateNameCards();
}));

// ── 가대 (경통 방향) ──────────────────────────
const DIRV = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
let slew = null, motor = null;
function nudge(dx, dy, amount) {
  R.az = wrap360(R.az + dx * amount);
  R.alt = clamp(R.alt + dy * amount, ALT_MIN, ALT_MAX);
  onPointingChanged();
}
function startSlew(d, src) {
  if (isLocked() || S.blocked) return;
  stopSlew(true);
  const [dx, dy] = DIRV[d];
  nudge(dx, dy, SLEW[S.speed].step);
  sound.click();
  slew = { dx, dy, t0: performance.now(), cont: false, src };
  $$('.dpad button').forEach(b => b.classList.toggle('active', b.dataset.d === d));
}
function stopSlew(silent) {
  if (!slew) return;
  if (slew.cont && !silent) sound.switchClick();
  slew = null;
  if (motor) { motor.stop(); motor = null; }
  $$('.dpad button').forEach(b => b.classList.remove('active'));
}
$$('.dpad button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ } startSlew(b.dataset.d, 'ptr'); });
  b.addEventListener('pointerup', () => stopSlew());
  b.addEventListener('pointercancel', () => stopSlew());
  b.addEventListener('lostpointercapture', () => { if (slew && slew.src === 'ptr') stopSlew(); });
  b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); startSlew(b.dataset.d, 'key'); } });
  b.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stopSlew(); } });
  b.addEventListener('click', e => { if (e.detail === 0 && !slew) { startSlew(b.dataset.d, 'click'); stopSlew(true); } });
});
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeTopDialog(); return; }
  const d = KEYMAP[e.key];
  if (!d || isLocked()) return;
  const t = e.target;
  if (t.closest && (t.closest('input, select, textarea, [role=slider], .dlg-back, [role=tablist]'))) return;
  e.preventDefault();
  if (e.repeat) return;
  startSlew(d, 'key');
});
window.addEventListener('keyup', e => { if (KEYMAP[e.key] && slew && slew.src === 'key') stopSlew(); });
window.addEventListener('blur', () => stopSlew(true));
$$('#speedSeg button').forEach(b => b.addEventListener('click', () => {
  if (isLocked()) return;
  S.speed = b.dataset.speed;
  $$('#speedSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  sound.soft(); dirty();
}));
function updatePointUI() {
  $('#pointOut').textContent = `방위 ${Math.round(wrap360(R.az)) % 360}° (${dirShort(R.az)}) · 고도 ${R.alt.toFixed(1)}°`;
}
function onPointingChanged() {
  scene3d.setPointing(R.az, R.alt);
  updatePointUI();
  syncDevices3d();
  checkSafety();
  evaluate();
  requestView();
  if (S.mission === 'sun') drawShadow();
  dirty();
}

// ── 초점 조절 장치 ────────────────────────────
function focusMode() {
  if (R.viewTab === 'projection' || (R.projectionOn && R.viewTab !== 'eyepiece')) return 'projection';
  return 'eyepiece';
}
const curAccuracy = () => focusAccuracy(R.focus, FOCUS_STAR[focusMode()][R.eyepiece]);
function setFocus(v, src) {
  if (isLocked()) return;
  v = clamp(Math.round(v), 0, 100);
  if (v === R.focus) return;
  const before = curAccuracy();
  R.focus = v;
  const after = curAccuracy();
  sound.tick(v / 100);
  if (before < 90 && after >= 90) setTimeout(() => sound.zing(), 40);
  scene3d.setFocus(v);
  updateFocusUI(src);
  evaluate(); requestView(); dirty();
}
function updateFocusUI(src) {
  $('#fOut').textContent = R.focus;
  if (src !== 'range') $('#fRange').value = R.focus;
  $('#knob').setAttribute('aria-valuenow', R.focus);
  $('#knob').setAttribute('aria-valuetext', `눈금 ${R.focus}`);
  $('#knobGrip').style.transform = `rotate(${R.focus * 7.2}deg)`;
}
$('#fRange').addEventListener('input', e => setFocus(+e.target.value, 'range'));
const holdRepeat = (btn, fn) => {
  let t1, t2;
  const stop = () => { clearTimeout(t1); clearInterval(t2); };
  btn.addEventListener('pointerdown', e => { e.preventDefault(); if (isLocked()) return; fn(); t1 = setTimeout(() => { t2 = setInterval(fn, 70); }, 380); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
  btn.addEventListener('click', e => { if (e.detail === 0) fn(); });
};
holdRepeat($('#fMinus'), () => setFocus(R.focus - 1));
holdRepeat($('#fPlus'), () => setFocus(R.focus + 1));
(() => {
  const k = $('#knob');
  let drag = null;
  const ang = e => { const r = k.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) / DEG; };
  k.addEventListener('pointerdown', e => { if (isLocked()) return; e.preventDefault(); try { k.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ } drag = { a: ang(e), acc: 0 }; k.style.cursor = 'grabbing'; });
  k.addEventListener('pointermove', e => {
    if (!drag) return;
    let a = ang(e), d = a - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
    drag.a = a; drag.acc += d;
    const steps = Math.trunc(drag.acc / 10);
    if (steps) { drag.acc -= steps * 10; setFocus(R.focus + steps); }
  });
  const end = () => { drag = null; k.style.cursor = ''; };
  k.addEventListener('pointerup', end); k.addEventListener('pointercancel', end);
  k.addEventListener('wheel', e => { e.preventDefault(); setFocus(R.focus + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
  k.addEventListener('keydown', e => {
    const m = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (m) { e.preventDefault(); setFocus(R.focus + m); }
    if (e.key === 'Home') setFocus(0); if (e.key === 'End') setFocus(100);
  });
})();

// ── 장치 ─────────────────────────────────────
$$('#epSeg button').forEach(b => b.addEventListener('click', () => {
  if (isLocked()) return;
  const mm = +b.dataset.ep; if (mm === R.eyepiece) return;
  R.eyepiece = mm; sfx.metal();
  $$('#epSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  syncDevices3d(); lastCentered = false; evaluate(); requestView(); dirty();
}));
$$('.toggles button').forEach(b => b.addEventListener('click', () => {
  if (isLocked()) return;
  const k = b.dataset.dev;
  R[k] = !R[k];
  b.setAttribute('aria-pressed', String(R[k]));
  R[k] ? sfx.attach() : sfx.detach();
  if (k === 'filterOn' && !R[k]) checkSafety('filterOff');
  if (k === 'projectionOn') { if (!R[k] && R.viewTab === 'projection') setTab('sky', true); updateTabs(); }
  if (k === 'filterOn' && R[k] && !SCENES[S.scene].sunUp) toast('밤에 태양 필터를 끼우면 너무 어두워요');
  if (k === 'projectionOn' && R[k]) toast("'투영판' 창에서 흰 판에 비친 모습을 볼 수 있어요");
  syncDevices3d(); checkSafety(); evaluate(); requestView(); dirty();
}));
function updateDeviceDim() {
  const need = { parts: [], sun: ['finderCapOn', 'filterOn', 'projectionOn'], moon: ['moonFilterOn'], planets: [], record: [] }[S.mission] || [];
  $$('.toggles button').forEach(b => b.classList.toggle('dim', !need.includes(b.dataset.dev)));
}
$$('#zoomSeg button').forEach(b => b.addEventListener('click', () => {
  if (isLocked()) return;
  R.zoom = +b.dataset.z;
  $$('#zoomSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  sound.soft(); requestView(); dirty();
}));

// ── 시야 탭 ───────────────────────────────────
function setTab(tab, quiet) {
  if (isLocked()) return;
  if (tab === 'projection' && !R.projectionOn) return;
  if (R.viewTab === tab) return;
  R.viewTab = tab;
  if (!quiet) sound.soft();
  lastCentered = false;
  updateTabs();
  checkSafety();
  evaluate(); requestView(); dirty();
}
function updateTabs() {
  $$('.vtabs button').forEach(b => {
    b.setAttribute('aria-selected', String(b.dataset.tab === R.viewTab));
    if (b.dataset.tab === 'projection') { b.disabled = !R.projectionOn; b.title = R.projectionOn ? '' : '태양 투영판을 달면 볼 수 있어요'; }
  });
}
$$('.vtabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

// ── 안전 ─────────────────────────────────────
const VIOL_TEXT = {
  eyepieceNoFilter: '태양 필터 없이 태양 쪽을 향한 접안렌즈를 봤어요.',
  projectionEyepiece: '태양 투영판으로 관측하는 중에 접안렌즈에 눈을 댔어요. 투영판 방법은 흰 판만 봐요.',
  finderSun: '파인더 뚜껑을 연 채 파인더로 태양 쪽을 봤어요.',
  filterRemoved: '경통이 태양을 향한 채 태양 필터를 뺐어요.',
};
function checkSafety(trigger) {
  if (S.blocked || !SCENES[S.scene].sunUp) return;
  const th = angSep(R.az, R.alt, BODIES.sun.az, BODIES.sun.alt);
  if (trigger === 'filterOff' && th <= 2 && !R.projectionOn) return violate('filterRemoved');
  if (R.viewTab === 'eyepiece') {
    if (R.projectionOn && !R.filterOn) return violate('projectionEyepiece');
    if (!R.filterOn && th <= 2) return violate('eyepieceNoFilter');
  }
  if (R.viewTab === 'finder' && !R.finderCapOn && th <= 3) return violate('finderSun');
}
function violate(kind) {
  const now = performance.now();
  if (!(S.violLast[kind] && now - S.violLast[kind] < 3000)) {
    S.violations.push(kind);
    $('#violBadge').classList.remove('pulse'); void $('#violBadge').offsetWidth; $('#violBadge').classList.add('pulse');
  }
  S.violLast[kind] = now;
  S.blocked = true;
  stopSlew(true);
  const f = $('#vflash'); f.classList.remove('on', 'shot'); void f.offsetWidth; f.classList.add('on');
  setTimeout(() => { if (S.blocked) $('#vblock').hidden = false; }, 550);
  scene3d.flashViolation();
  sfx.alarm();
  $('#warnWhy').textContent = VIOL_TEXT[kind];
  setTimeout(() => { $('#warnDlg').hidden = false; $('#warnOk').focus(); }, 320);
  updateHeader(); dirty();
}
function dismissWarn() {
  $('#warnDlg').hidden = true; $('#vblock').hidden = true;
  S.blocked = false;
  if (R.viewTab === 'eyepiece' || R.viewTab === 'finder') setTab('sky', true);
  sound.soft();
  S.violLast.dismissAt = performance.now();
  requestView();
}
$('#warnOk').addEventListener('click', dismissWarn);

// ── 단계 평가 ─────────────────────────────────
let lastCentered = false;
function viewOpts(extra = {}) {
  return { tab: R.viewTab, scene: S.scene, az0: R.az, alt0: R.alt, mm: R.eyepiece, focus: R.focus, filterOn: R.filterOn,
    moonFilterOn: R.moonFilterOn, projectionOn: R.projectionOn, finderCapOn: R.finderCapOn, zoom: R.zoom, highlight: S.highlight, ...extra };
}
function evaluate() {
  const o = viewOpts();
  const tab = R.viewTab;
  const ti = tab !== 'sky' ? targetInfo(o, tab) : null;
  const acc = curAccuracy();
  const st = S.steps;
  // 시야 중앙에 들어오는 순간 '핑'
  const cNow = !!(ti && ti.centered && !(tab === 'finder' && R.finderCapOn) && !S.blocked);
  if (cNow && !lastCentered) sound.pling(3);
  lastCentered = cNow;

  if (S.mission === 'sun') {
    if (R.finderCapOn) st.sun.cap = true;
    if (R.filterOn || R.projectionOn) st.sun.method = true;
    if (angSep(R.az, R.alt, BODIES.sun.az, BODIES.sun.alt) <= 2) st.sun.aim = true;
    const goodView = (tab === 'eyepiece' && R.filterOn) || (tab === 'projection' && !R.filterOn);
    if (goodView && ti && ti.id === 'sun' && ti.centered) { st.sun.center = true; if (acc >= 90) st.sun.focus = true; }
  }
  if (S.mission === 'moon') {
    if (tab === 'sky') {
      const d = delta(BODIES.moon.az, BODIES.moon.alt, R.az, R.alt);
      if (Math.abs(d.dx) <= SKY_FOV / 2 && Math.abs(d.dy) <= SKY_FOV / 2) S.nakedEyeMoonViewed = true;
    }
    if (tab === 'finder' && !R.finderCapOn && ti && ti.id === 'moon' && ti.centered) st.moon.finder = true;
    if (tab === 'eyepiece' && ti && ti.id === 'moon' && ti.centered && acc >= 90) st.moon.center = true;
    if (R.moonFilterOn) st.moon.filter = true;
  }
  if (S.mission === 'planets') {
    for (const id of ['jupiter', 'saturn']) {
      if (tab === 'finder' && !R.finderCapOn && ti && ti.id === id && ti.centered) st[id].finder = true;
      if (tab === 'eyepiece' && ti && ti.id === id && ti.centered && acc >= 90) { st[id].center = true; if (R.eyepiece === 10) st[id].hi = true; }
    }
  }
  if (evaluate.prev !== JSON.stringify([st, S.nakedEyeMoonViewed])) {
    evaluate.prev = JSON.stringify([st, S.nakedEyeMoonViewed]);
    renderMissionCard();
  }
  checkCompletion();
}
function checkCompletion() {
  if (S.mission === 'moon' && S.steps.moon.photo && S.nakedEyeMoonViewed) complete('m3Moon', '미션 완료! ③ 달 관측');
}

// ── 시야 창 그리기 ────────────────────────────
const vcv = $('#viewCv'), vctx = vcv.getContext('2d'), layer = document.createElement('canvas');
let viewQueued = false;
function requestView() { if (!viewQueued) { viewQueued = true; requestAnimationFrame(drawView); } }
function drawView() {
  viewQueued = false;
  const wrap = $('#vwrap'), W = wrap.clientWidth, H = wrap.clientHeight;
  if (!W || !H) return;
  const dpr = Math.min(devicePixelRatio || 1, S.quality === 'low' ? 1 : 2);
  if (vcv.width !== Math.round(W * dpr) || vcv.height !== Math.round(H * dpr)) { vcv.width = Math.round(W * dpr); vcv.height = Math.round(H * dpr); }
  vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const msgs = $('#vmsg');
  if (!imgs) { vctx.fillStyle = '#000'; vctx.fillRect(0, 0, W, H); msgs.innerHTML = '<span>하늘을 준비하는 중…</span>'; return; }
  const o = viewOpts();
  let info = { msgs: [] };
  if (S.blocked && R.viewTab !== 'sky') { vctx.fillStyle = '#6b6f78'; vctx.fillRect(0, 0, W, H); }
  else info = renderView(vctx, W, H, o, imgs, layer);
  const mlist = [...(info.msgs || [])];
  if (S.mission === 'parts' && R.viewTab === 'sky') mlist.push('미션 ②부터 여기서 천체를 찾아봐요');
  msgs.innerHTML = mlist.map(m => `<span>${m}</span>`).join('');
  // 정보·설명줄
  const tab = R.viewTab;
  const vinfo = $('#vinfo');
  if (tab === 'sky') vinfo.innerHTML = `맨눈 · 시야 약 ${SKY_FOV}°${info.enlarged ? '<br>달·태양은 크게 그렸어요' : ''}`;
  else if (tab === 'finder') vinfo.innerHTML = `파인더 ${6}배<br>실제 시야 6°`;
  else vinfo.innerHTML = `접안렌즈 ${R.eyepiece} mm · 배율 ${magnification(R.eyepiece)}배(참고)<br>실제 시야 약 ${R.eyepiece === 25 ? '1.4' : '0.56'}°`;
  const cap = $('#vcap');
  if (tab === 'sky') cap.innerHTML = `<em>${dirName(R.az)}</em>을 바라본 모습`;
  else if (tab === 'projection') cap.innerHTML = '투영판 · <em>투영판은 좌우가 바뀌어 보여요</em>';
  else cap.innerHTML = `${tab === 'finder' ? '파인더' : '접안렌즈'} · <em>상하좌우가 바뀌어 보여요</em>`;
  // 사진 범위
  const ch = $('#cropHint');
  if (R.zoom > 1 && tab !== 'sky' && !S.blocked) {
    const side = Math.min(W, H) / R.zoom;
    ch.hidden = false; ch.style.width = ch.style.height = side + 'px';
    ch.style.left = (W - side) / 2 + 'px'; ch.style.top = (H - side) / 2 + 'px'; ch.dataset.z = `사진 범위 ${R.zoom}×`;
  } else ch.hidden = true;
}
new ResizeObserver(() => requestView()).observe($('#vwrap'));

// ── 경통 그림자 창 (태양 미션) ─────────────────
function drawShadow() {
  const c = $('#shadowCv'), g = c.getContext('2d'), W = c.width, H = c.height;
  const th = angSep(R.az, R.alt, BODIES.sun.az, BODIES.sun.alt);
  const t = vec(R.az, R.alt), s = vec(BODIES.sun.az, BODIES.sun.alt);
  const ts = t[0] * s[0] + t[1] * s[1] + t[2] * s[2];
  const perp = [t[0] - s[0] * ts, t[1] - s[1] * ts, t[2] - s[2] * ts];
  // 햇빛에 수직인 판의 두 방향 (수평 e1, 그 위 e2)
  let e1 = [s[2], 0, -s[0]]; const n1 = Math.hypot(e1[0], e1[2]) || 1; e1 = [e1[0] / n1, 0, e1[2] / n1];
  const e2 = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  let px = perp[0] * e1[0] + perp[2] * e1[2], py = perp[0] * e2[0] + perp[1] * e2[1] + perp[2] * e2[2];
  const pn = Math.hypot(px, py) || 1; px /= pn; py /= pn;
  const sinT = Math.sin(Math.min(90, th) * DEG);
  const back = ts < 0;
  g.clearRect(0, 0, W, H);
  // 땅 (포장 바닥)
  g.fillStyle = '#d9d3c7'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(90,80,70,.25)'; g.lineWidth = 1;
  for (let x = 0; x < W; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const cx = W / 2, cy = H / 2, r = 11, L = back ? 86 : 86 * sinT;
  g.fillStyle = 'rgba(40,40,48,.78)';
  g.save(); g.translate(cx, cy); g.rotate(Math.atan2(-py, px));
  g.beginPath(); g.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5); g.lineTo(L, -r); g.arc(L, 0, r, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill();
  g.restore();
  g.strokeStyle = '#1f6feb'; g.setLineDash([4, 3]); g.beginPath(); g.arc(cx, cy, r + 3, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  $('#shadowBar').style.width = (back ? 100 : Math.max(2, sinT * 100)) + '%';
  const msg = $('#shadowMsg');
  if (th <= 1) { msg.textContent = '그림자가 가장 짧아요 — 태양이 시야 근처에 있어요'; msg.className = 'good'; }
  else { msg.textContent = '가대로 경통을 움직여 그림자를 점선 동그라미만큼 짧게 만들어요'; msg.className = ''; }
}

// ── 촬영·앨범 ─────────────────────────────────
$('#btnShoot').addEventListener('click', shoot);
function shoot() {
  if (isLocked()) return;
  if (!imgs) return;
  if (S.blocked) return;
  const tab = R.viewTab;
  if (tab === 'sky') { toast('파인더·접안렌즈·투영판 창을 보면서 촬영해요'); sfx.thud(); return; }
  if (tab === 'finder' && R.finderCapOn) { toast('파인더 뚜껑이 닫혀 있어요'); sfx.thud(); return; }
  const o = viewOpts();
  const ti = targetInfo(o, tab);
  const fs = tab === 'finder' ? null : FOCUS_STAR[tab === 'projection' ? 'projection' : 'eyepiece'][R.eyepiece];
  const sharp = fs == null ? 100 : focusAccuracy(R.focus, fs);
  const insideId = insideCrop(o, tab, R.zoom);
  const target = ti ? ti.id : 'none';
  const P = 420, c = document.createElement('canvas'); c.width = c.height = P;
  const g = c.getContext('2d');
  renderView(g, P, P, viewOpts({ photo: true }), imgs, document.createElement('canvas'));
  // 사진 귀퉁이 정보
  g.font = '600 13px Pretendard, "Noto Sans KR", sans-serif'; g.fillStyle = tab === 'projection' ? 'rgba(40,40,40,.75)' : 'rgba(255,255,255,.75)';
  g.fillText(`${SCENES[S.scene].label}${R.zoom > 1 ? ' · 확대 ' + R.zoom + '×' : ''}`, 10, P - 10);
  const ph = {
    n: ++S.photoSeq, target, view: tab, eyepieceMm: tab === 'finder' ? null : R.eyepiece,
    filter: R.filterOn ? 'sun' : R.moonFilterOn ? 'moon' : 'none', sharpPct: sharp,
    centered: !!(ti && ti.centered), zoom: R.zoom, time: SCENES[S.scene].time,
    inside: insideId === target && target !== 'none', projection: R.projectionOn, mission: S.mission,
    url: c.toDataURL('image/jpeg', 0.88),
  };
  S.photos.push(ph);
  if (S.photos.length > 40) S.photos.shift();
  photosChanged();
  sound.shutter();
  const f = $('#vflash'); f.classList.remove('on', 'shot'); void f.offsetWidth; f.classList.add('shot');
  // 성공 판정 (시야 안 + 선명도 80 % 이상)
  const ok = ph.inside && sharp >= 80 && (tab === 'eyepiece' || tab === 'projection');
  let note = `사진 ${ph.n} · 선명도 ${sharp} %`;
  if (ok && target === 'sun') {
    const method = tab === 'eyepiece' && R.filterOn ? 'filter' : tab === 'projection' && !R.filterOn ? 'projection' : null;
    if (method && S.mission === 'sun') {
      S.sunMethods.add(method);
      if (S.mission === 'sun') { S.steps.sun.photo = true; if (S.sunMethods.size >= 2) S.steps.sun.both = true; }
      complete('m2Sun', '미션 완료! ② 태양 안전 관측');
    }
  }
  if (ok && target === 'moon') { S.steps.moon.photo = true; checkCompletion(); if (!S.nakedEyeMoonViewed) note += " — '맨눈 하늘' 창도 봐요"; }
  if (ok && target === 'jupiter') { S.steps.jupiter.photo = true; complete('m4Jupiter', '목성 관측 완료!'); }
  if (ok && target === 'saturn') { S.steps.saturn.photo = true; complete('m4Saturn', '토성 관측 완료!'); }
  if (!ok && (tab === 'eyepiece' || tab === 'projection')) {
    if (target === 'none') note += ' — 시야에 천체가 없어요';
    else if (!ph.inside) note += ' — 천체가 사진 밖으로 잘렸어요';
    else if (sharp < 80) note += ' — 초점을 더 맞춰 봐요';
  }
  toast(note);
  renderMissionCard(); renderThumbs(); updateHeader(); dirty();
}
function photoLabel(p) {
  const nm = p.target === 'none' ? '대상 없음' : BODIES[p.target].name;
  const v = { finder: '파인더', eyepiece: `접안렌즈 ${p.eyepieceMm} mm`, projection: `투영판 (${p.eyepieceMm} mm)` }[p.view];
  return { nm, v };
}
function renderThumbs() {
  const box = $('#thumbs');
  if (!S.photos.length) { box.innerHTML = '<span class="empty">아직 찍은 사진이 없어요</span>'; return; }
  box.innerHTML = S.photos.slice(-8).reverse().map(p => `<button class="thumb" data-n="${p.n}" aria-label="사진 ${p.n} 크게 보기"><img src="${p.url}" alt=""><i>${p.sharpPct}%</i></button>`).join('');
  box.querySelectorAll('.thumb').forEach(b => b.addEventListener('click', () => { if (isLocked()) return; openPhoto(+b.dataset.n); sound.soft(); }));
}
let curPhoto = null;
function openPhoto(n) {
  const p = S.photos.find(x => x.n === n); if (!p) return;
  curPhoto = n;
  $('#photoImg').src = p.url;
  const { nm, v } = photoLabel(p);
  $('#photoMeta').innerHTML = `<b>사진 ${p.n}</b> · ${nm} · ${v} · ${p.time} · 선명도 <b>${p.sharpPct} %</b>${p.zoom > 1 ? ` · 디지털 확대 ${p.zoom}×` : ''}`;
  const i = S.photos.indexOf(p);
  $('#photoPrev').disabled = i <= 0; $('#photoNext').disabled = i >= S.photos.length - 1;
  $('#photoDlg').hidden = false;
}
$('#photoPrev').addEventListener('click', () => { const i = S.photos.findIndex(x => x.n === curPhoto); if (i > 0) openPhoto(S.photos[i - 1].n); sound.soft(); });
$('#photoNext').addEventListener('click', () => { const i = S.photos.findIndex(x => x.n === curPhoto); if (i < S.photos.length - 1) openPhoto(S.photos[i + 1].n); sound.soft(); });
$('#photoSave').addEventListener('click', () => {
  const p = S.photos.find(x => x.n === curPhoto); if (!p) return;
  const a = document.createElement('a');
  const c = document.createElement('canvas'), im = $('#photoImg'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  c.getContext('2d').drawImage(im, 0, 0);
  a.href = c.toDataURL('image/png'); a.download = `망원경사진_${p.n}.png`; a.click(); sound.record();
});
$('#photoDel').addEventListener('click', () => {
  if (isLocked()) return;
  const i = S.photos.findIndex(x => x.n === curPhoto); if (i < 0) return;
  const [p] = S.photos.splice(i, 1);
  photosChanged();
  for (const t of TARGETS) if (S.record.photo[t] === p.n) S.record.photo[t] = null;
  sound.softLow();
  $('#photoDlg').hidden = true; renderThumbs(); updateHeader(); if (!$('#albumDlg').hidden) renderAlbum(); dirty();
});
function renderAlbum() {
  $('#albumSub').textContent = `${S.photos.length}장`;
  const g = $('#agrid');
  if (!S.photos.length) { g.innerHTML = '<p class="empty">아직 찍은 사진이 없어요. 시야 창을 보면서 [촬영]을 눌러요.</p>'; return; }
  g.innerHTML = S.photos.slice().reverse().map(p => { const { nm } = photoLabel(p); return `<button data-n="${p.n}"><img src="${p.url}" alt="사진 ${p.n}"><span>${p.n}. ${nm} · ${p.sharpPct}%</span></button>`; }).join('');
  g.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { openPhoto(+b.dataset.n); sound.soft(); }));
}
const openAlbum = () => { if (isLocked()) return; renderAlbum(); $('#albumDlg').hidden = false; sound.soft(); };
$('#btnAlbum').addEventListener('click', openAlbum);
$('#btnAlbum2').addEventListener('click', openAlbum);

// ── 관측 기록 정리표 ───────────────────────────
function observed(t) { return S.photos.some(p => p.target === t && (p.view === 'eyepiece' || p.view === 'projection')); }
function openRecord() {
  renderRecord();
  $('#recMsg').textContent = ''; $('#recMsg').className = 'rmsg';
  $('#recDone').textContent = S.done.m5Record ? '기록 다시 저장' : '기록 마치기';
  $('#recordDlg').hidden = false;
}
function renderRecord() {
  const rec = S.record;
  let h = '<div class="h">대상 · 시각</div><div class="h">방향</div><div class="h">관측한 특징 (여러 개 고르기)</div><div class="h ph">내 사진 (1장 고르기)</div>';
  for (const t of TARGETS) {
    const on = observed(t), off = on ? '' : ' off';
    const nm = t === 'moon' ? '달(초승달)' : BODIES[t].name;
    h += `<div class="tname${off}"><b>${nm}</b>${on ? TARGET_TIME[t] : '아직 관측하지 않았어요'}</div>`;
    h += `<div class="${off}"><select data-dir="${t}" ${on ? '' : 'disabled'} aria-label="${nm} 방향"><option value="">방향 고르기</option>${DIRS8.map(d => `<option ${rec.dir[t] === d ? 'selected' : ''}>${d}</option>`).join('')}</select></div>`;
    h += `<div class="${off}"><div class="chips">${FEATURES[t].map(([id, txt]) => `<button data-chip="${t}:${id}" aria-pressed="${rec.features[t].includes(id)}" ${on ? '' : 'disabled'}>${txt}</button>`).join('')}</div>`;
    if (t === 'jupiter') h += `<label class="count">목성 둘레에서 본 위성 수 <input type="number" id="jupCount" min="0" max="10" step="1" inputmode="numeric" value="${rec.jupiterMoonCount ?? ''}" ${on ? '' : 'disabled'}> 개</label>`;
    h += '</div>';
    const mine = S.photos.filter(p => p.target === t && (p.view === 'eyepiece' || p.view === 'projection')).slice(-6);
    h += `<div class="ph${off}"><div class="pick">${mine.length ? mine.map(p => `<button data-pick="${t}:${p.n}" aria-pressed="${rec.photo[t] === p.n}" aria-label="사진 ${p.n} 고르기"><img src="${p.url}" alt=""></button>`).join('') : '<span>—</span>'}</div></div>`;
  }
  const box = $('#rtable'); box.innerHTML = h;
  $('#recMemo').value = rec.memo;
  box.querySelectorAll('select[data-dir]').forEach(s => s.addEventListener('change', () => { if (isLocked()) return; rec.dir[s.dataset.dir] = s.value; sound.soft(); dirty(); }));
  box.querySelectorAll('[data-chip]').forEach(b => b.addEventListener('click', () => {
    if (isLocked()) return;
    const [t, id] = b.dataset.chip.split(':'); const arr = rec.features[t];
    const i = arr.indexOf(id); if (i >= 0) arr.splice(i, 1); else arr.push(id);
    b.setAttribute('aria-pressed', String(i < 0)); sound.soft(); dirty();
  }));
  box.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
    if (isLocked()) return;
    const [t, n] = b.dataset.pick.split(':'); rec.photo[t] = rec.photo[t] === +n ? null : +n;
    box.querySelectorAll(`[data-pick^="${t}:"]`).forEach(x => x.setAttribute('aria-pressed', String(rec.photo[t] === +x.dataset.pick.split(':')[1])));
    sound.click(); dirty();
  }));
  const jc = $('#jupCount');
  if (jc) jc.addEventListener('input', () => {
    if (isLocked()) return;
    const v = jc.value === '' ? null : clamp(Math.round(+jc.value), 0, 10);
    rec.jupiterMoonCount = Number.isFinite(v) ? v : null; dirty();
  });
}
$('#recMemo').addEventListener('input', e => { if (isLocked()) return; S.record.memo = e.target.value.slice(0, 80); dirty(); });
$('#recDone').addEventListener('click', () => {
  if (isLocked()) return;
  const act = TARGETS.filter(observed);
  const msg = $('#recMsg');
  if (!act.length) { msg.className = 'rmsg'; msg.textContent = '아직 관측한 대상이 없어요. ②~④ 미션에서 접안렌즈나 투영판으로 사진을 찍어요.'; sfx.thud(); return; }
  const miss = [];
  for (const t of act) {
    const nm = BODIES[t].name, need = [];
    if (!S.record.dir[t]) need.push('방향');
    if (S.record.features[t].length < 2) need.push('특징 2개 이상');
    if (!S.record.photo[t]) need.push('사진');
    if (need.length) miss.push(`${nm}: ${need.join('·')}`);
  }
  if (miss.length) { msg.className = 'rmsg'; msg.textContent = '아직 비었어요 — ' + miss.join(' / '); sfx.thud(); return; }
  msg.className = 'rmsg good'; msg.textContent = '기록을 저장했어요. 사진을 친구들과 공유해 봐요!';
  if (!S.done.m5Record) { S.done.m5Record = true; updateHeader(); } else sound.record();
  saveAllNow();
  $('#recDone').textContent = '기록 다시 저장';
  dirty();
});

// ── 대화창 닫기 ───────────────────────────────
$$('.dlg-back [data-close]').forEach(b => b.addEventListener('click', () => { b.closest('.dlg-back').hidden = true; sound.soft(); afterDialogClose(); }));
$$('.dlg-back').forEach(d => d.addEventListener('pointerdown', e => { if (e.target === d && d.id !== 'warnDlg') { d.hidden = true; afterDialogClose(); } }));
function closeTopDialog() {
  if (!$('#warnDlg').hidden) { dismissWarn(); return; }
  for (const id of ['#photoDlg', '#albumDlg', '#infoDlg', '#recordDlg']) if (!$(id).hidden) { $(id).hidden = true; afterDialogClose(); return; }
}
function afterDialogClose() {}
$('#btnOptInfo').addEventListener('click', () => { $('#infoDlg').hidden = false; sound.soft(); });

// ── 위 띠 도구 ────────────────────────────────
$('#btnMute').setAttribute('aria-pressed', String(sound.muted));
$('#btnMute').addEventListener('click', () => { const m = sound.toggleMute(); $('#btnMute').setAttribute('aria-pressed', String(m)); if (!m) sound.click(); });
function setQuality(q, auto) {
  S.quality = q;
  scene3d.setQuality(q);
  $('#btnQuality span').textContent = q === 'high' ? '품질 높음' : '품질 낮음';
  $('#btnQuality').setAttribute('aria-label', `그래픽 품질 ${q === 'high' ? '높음' : '낮음'}, 눌러서 바꾸기`);
  if (auto) toast('화면이 느려서 그래픽 품질을 낮췄어요');
  requestView();
}
$('#btnQuality').addEventListener('click', () => { if (isLocked()) return; setQuality(S.quality === 'high' ? 'low' : 'high'); sound.click(); });
$('#btnReset').addEventListener('click', () => {
  if (isLocked()) return;
  const m = S.mission === 'record' ? S.lastObs : S.mission;
  Object.assign(S.rigs[m], START_RIG);
  stopSlew(true);
  sound.reset();
  toast('망원경을 처음 상태로 돌렸어요 (미션 기록·사진은 그대로예요)');
  applyRig(); drawShadow(); evaluate(); dirty();
});
$('#btnCamClose').addEventListener('click', () => { if (isLocked()) return; scene3d.camPreset('close'); sound.whoosh(); });
$('#btnCamSky').addEventListener('click', () => { if (isLocked()) return; scene3d.camPreset('sky'); sound.whoosh(); });
$('#btnPause').addEventListener('click', () => {
  if (isLocked()) return;
  const p = !scene3d.paused; scene3d.setPaused(p);
  $('#btnPause').setAttribute('aria-pressed', String(p));
  $('#btnPause span').textContent = p ? '재생' : '멈춤';
  sound.soft();
});

// ── SimBridge ─────────────────────────────────
let bridgeDirty = true;
function dirty() { bridgeDirty = true; saveDirty = true; checkMissions(); }
function bridgeState() {
  const inTab = R.viewTab === 'projection' ? 'projection' : 'eyepiece';
  const ti = targetInfo(viewOpts(), inTab);
  const best = t => S.photos.filter(p => p.target === t && (p.view === 'eyepiece' || p.view === 'projection')).reduce((m, p) => Math.max(m, p.sharpPct), 0);
  return {
    mission: S.mission,
    ...S.done,
    progressPct: Math.round(Object.values(S.done).filter(Boolean).length / 6 * 100),
    partsExplored: MAIN_PARTS.filter(p => S.partsSeen.has(p)).length,
    partsCorrect: S.partsMatched.size,
    partsWrong: S.partsWrong,
    pointAz: r1(wrap360(R.az)), pointAlt: r1(R.alt),
    viewTab: R.viewTab,
    inViewTarget: ti ? ti.id : 'none',
    centered: !!(ti && ti.centered),
    eyepieceMm: R.eyepiece, magnification: magnification(R.eyepiece),
    focusPos: R.focus, focusAccuracy: curAccuracy(),
    finderCapOn: R.finderCapOn, filterOn: R.filterOn, projectionOn: R.projectionOn, moonFilterOn: R.moonFilterOn,
    sunMethodsUsed: ['filter', 'projection'].filter(m => S.sunMethods.has(m)).join(','),
    safetyViolations: S.violations.length, violationLog: S.violations.slice(),
    photoCount: S.photos.length,
    photos: S.photos.slice(-20).map(p => ({ n: p.n, target: p.target, view: p.view, eyepieceMm: p.eyepieceMm, filter: p.filter,
      sharpPct: p.sharpPct, centered: p.centered, zoom: p.zoom, time: p.time })),
    bestSharpSun: best('sun'), bestSharpMoon: best('moon'), bestSharpJupiter: best('jupiter'), bestSharpSaturn: best('saturn'),
    nakedEyeMoonViewed: S.nakedEyeMoonViewed,
    recordDir: { ...S.record.dir },
    recordFeatures: Object.fromEntries(TARGETS.map(t => [t, S.record.features[t].slice()])),
    jupiterMoonCount: S.record.jupiterMoonCount,
    recordMemo: S.record.memo,
    elapsedSec: Math.floor((performance.now() - S.t0) / 1000),
  };
}
let lastSec = -1;
setInterval(() => {
  if (isLocked()) return;
  const sec = Math.floor((performance.now() - S.t0) / 1000);
  if (sec !== lastSec) { lastSec = sec; bridgeDirty = true; }
  if (saveDirty) { saveDirty = false; store.saveSoon(snapshot); }
  if (!bridgeDirty) return;
  bridgeDirty = false;
  SimBridge.setState(bridgeState());
  sendProgress();
}, 200);
// 잠금: 조작 멈춤
function applyLock() { if (isLocked()) { stopSlew(true); store.paused = true; photoStore.paused = true; closeMissions(); closeRestart(); } }
SimBridge.onLock = applyLock;
new MutationObserver(applyLock).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

// ── 매 프레임: 가대 연속 움직임 ──────────────────
const fps = new FpsMonitor(() => { if (S.quality === 'high') setQuality('low', true); }, { threshold: 28, window: 4 });
let lastT = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  if (!document.hidden) fps.update(dt);
  if (slew && !isLocked()) {
    const held = now - slew.t0;
    if (held > 300) {
      if (!slew.cont) { slew.cont = true; motor = sound.engine(S.speed === 'fast' ? 0.8 : 0.2); }
      nudge(slew.dx, slew.dy, SLEW[S.speed].rate * dt);
    }
  }
}
requestAnimationFrame(tick);

// 대화창은 위 띠 아래에만 (소리·품질 단추는 늘 누를 수 있게)
const setHdr = () => document.documentElement.style.setProperty('--hdr', $('.top').offsetHeight + 'px');
new ResizeObserver(setHdr).observe($('.top'));

// 검수용 읽기 손잡이 (정답 없음 — 상태만)
window.__telescope = { S, get rig() { return R; }, setMission, bridgeState, missions: MDONE, MISSIONS, get guide() { return guide; } };


// ── 자동 저장 (새로고침해도 기록 유지) ─────────────
// 이 기기 브라우저에 저장: 조작은 2초 모아서, 미션 완료는 바로. 사진은 용량이 커서 따로 저장.
const store = new SimSave('22-1-7-2-05-old', { version: 1 });
const photoStore = new SimSave('22-1-7-2-05-old:photos', { version: 1, delay: 500 });
let saveDirty = false;
function snapshot() {
  return {
    mission: S.mission, lastObs: S.lastObs, speed: S.speed, quality: S.quality,
    rigs: S.rigs, done: S.done,
    partsSeen: [...S.partsSeen], partsMatched: [...S.partsMatched], partsWrong: S.partsWrong,
    steps: S.steps, nakedEyeMoonViewed: S.nakedEyeMoonViewed, missions: [...MDONE],
    violations: S.violations, photoSeq: S.photoSeq,
    record: S.record, sunMethods: [...S.sunMethods],
    elapsedSec: Math.floor((performance.now() - S.t0) / 1000),
  };
}
// 사진: 다 저장 → 공간이 모자라면 최근 12장 → 최근 4장
const photoSnapshot = () => [40, 12, 4].map(k => ({ photos: S.photos.slice(-k) }));
function photosChanged() { photoStore.saveSoon(photoSnapshot); dirty(); }
function saveAllNow() { photoStore.saveNow(photoSnapshot); store.saveNow(snapshot); }
function restoreSaved() {
  const d = store.load();
  if (!d) return null;
  try {
    for (const m of ['parts', 'sun', 'moon', 'planets']) if (d.rigs && d.rigs[m]) S.rigs[m] = { ...START_RIG, ...d.rigs[m] };
    Object.assign(S.done, d.done || {});
    S.partsSeen = new Set(d.partsSeen || []); S.partsMatched = new Set(d.partsMatched || []); S.partsWrong = d.partsWrong || 0;
    for (const t of Object.keys(S.steps)) S.steps[t] = (d.steps && d.steps[t]) || {};
    S.nakedEyeMoonViewed = !!d.nakedEyeMoonViewed;
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    S.violations = d.violations || [];
    S.photoSeq = d.photoSeq || 0;
    S.sunMethods = new Set(d.sunMethods || []);
    if (d.record) {
      Object.assign(S.record.dir, d.record.dir || {});
      for (const t of TARGETS) S.record.features[t] = (d.record.features && d.record.features[t]) || [];
      Object.assign(S.record.photo, d.record.photo || {});
      S.record.jupiterMoonCount = d.record.jupiterMoonCount ?? null;
      S.record.memo = d.record.memo || '';
    }
    if (d.speed) S.speed = d.speed;
    if (d.quality) S.quality = d.quality;
    S.t0 = performance.now() - (d.elapsedSec || 0) * 1000;
    const ps = photoStore.load();
    S.photos = (ps && Array.isArray(ps.photos)) ? ps.photos.filter(p => p && p.url) : [];
    for (const t of TARGETS) if (S.record.photo[t] != null && !S.photos.some(p => p.n === S.record.photo[t])) S.record.photo[t] = null;
    S.mission = d.mission === 'record' ? (d.lastObs || 'parts') : (d.mission || 'parts');
    S.lastObs = d.lastObs || S.mission;
    R = S.rigs[S.mission] || S.rigs.parts;
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); store.clear(); photoStore.clear(); MDONE.clear(); return null; }
}
// [처음부터]: 고르기 창 — 실험만 처음으로(미션 기록 유지, 기본) / 미션 기록까지 모두 지우기 / 취소
$('#btnRestart').addEventListener('click', e => {
  if (isLocked()) return;
  e.stopPropagation(); closeMissions();
  $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow());
});
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', () => {
  if (isLocked()) return;
  // 망원경·사진·기록표·부품 맞추기 등 실험 상태는 지우고, 미션 완료(✓)·안전 위반 기록·걸린 시간·품질만 남김
  store.paused = false;
  store.saveNow(() => ({ done: S.done, missions: [...MDONE], violations: S.violations, quality: S.quality, speed: S.speed,
    elapsedSec: Math.floor((performance.now() - S.t0) / 1000), keepMissions: true }));
  store.paused = true; photoStore.paused = true; photoStore.clear();
  sound.reset();
  setTimeout(() => location.reload(), 150);
});
$('#rsAll').addEventListener('click', () => {
  if (isLocked()) return;
  store.paused = true; photoStore.paused = true;
  store.clear(); photoStore.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
});
const restored = restoreSaved();

// ── 시작 ─────────────────────────────────────
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => GNUM[m.tab], currentTab: () => S.mission,
  tabButton: t => document.querySelector(`#missions button[data-m="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => isLocked(),
  onShow: () => { if (!isLocked()) SimBridge.setState({ simHints: { ...guide.count } }); },
});
setMission(restored ? S.mission : 'parts', true);
checkMissions();
renderMissions(); renderMissionCard(); updateHeader();
booted = true;
if (restored) {
  if (S.quality !== 'high') setQuality(S.quality);
  $$('#speedSeg button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.speed === S.speed)));
  const t = new Date(restored.savedAt || Date.now()), n = MDONE.size, N = MISSIONS.length;
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${n}/${N})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${n}/${N} · 사진 ${S.photos.length}장`;
  setTimeout(() => toast(msg, 3800), 400);
}
updateFocusUI();
drawShadow();
renderThumbs();
setTimeout(() => {
  imgs = makeAll('high');
  scene3d.setMoonTexture(imgs.moon);
  requestView();
}, 30);
