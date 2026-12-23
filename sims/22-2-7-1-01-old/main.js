// 22-2-7-1-01-old 마찰 전기 — 문지르면 전자가 옮겨 가요 (① 문지르기 · ② 전기력 · ③ 빗과 고양이 털)
import { sound } from '../../lib/sound.js';
import { toast, paintRange } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import * as M from './model.js';
import { Scene, PX_PER_CM } from './scene.js';

const UNIT = '22-2-7-1-01-old';
SimBridge.init(UNIT);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ═════════════ 상태 ═════════════ */
const app = { tab: '1', paused: false, quality: 'high', locked: false, wasPaused: false, humid: false, strawSel: 'A', zoomOn: true, showCharge: true, arrows: false };
let C = M.makeCharges();
const LOG = { rubs: { A: 0, B: 0 }, brushes: 0, moved: 0, zoomMoves: 0, minA: 0, minB: 0, maxCat: 0, humidRef: null, humidDrop: false, mountedEver: false, weakShown: false };
const REC = { r2: null, r3: null, chip2: '', chip3: '', predict: '', motion: 'none' };
const NAMES = { fur: '털가죽', A: '빨대 ㉠', B: '빨대 ㉡', cat: '고양이 털', comb: '빗' };
const COLORS = { fur: '#8a5a2f', A: '#4aa6dc', B: '#e77aa6', cat: '#e08a35', comb: '#5b46b8' };
const q = (k) => M.qOf(C[k]);

/* ═════════════ 소리 ═════════════ */
const tone = (o) => sound._tone(o);
const noise = (o) => sound._noise(o);
let lastSat = 0, lastHumMsg = 0, lastRotSnd = 0, rotating = false, lastCrackle = 0;
const sfx = {
  rub(v = 0.6) { noise({ dur: 0.12, from: 900, to: 2600, vol: 0.04 + 0.08 * v }); },
  brush(v = 0.6) { noise({ dur: 0.1, from: 2600, to: 4800, vol: 0.035 + 0.06 * v }); },
  tick() { tone({ freq: 2600, freq2: 2100, type: 'sine', dur: 0.05, vol: 0.07, delay: 0.3 }); },
  thud() { sound.thud(0.7); },
  repel() { sound.swishDown(); },
  attract() { sound.swishUp(); },
  mount() { sound.record(); },
  crackle() { [0, 60, 110, 190].forEach((d) => setTimeout(() => noise({ dur: 0.025, from: 5200, to: 3000, vol: 0.13 }), d)); },
  humid() { noise({ dur: 0.7, from: 700, to: 220, vol: 0.1 }); tone({ freq: 330, freq2: 220, type: 'sine', dur: 0.4, vol: 0.08 }); },
  dry() { tone({ freq: 1760, type: 'sine', dur: 0.45, vol: 0.11 }); tone({ freq: 3520, type: 'sine', dur: 0.25, vol: 0.03 }); },
  mission() { [784, 1175].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.13, delay: i * 0.1 })); },
  big() { [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.35, vol: 0.13, delay: i * 0.1 })); tone({ freq: 1568, type: 'sine', dur: 0.6, vol: 0.05, delay: 0.32 }); },
  tab() { sound.whoosh(); tone({ freq: 740, freq2: 980, type: 'sine', dur: 0.1, vol: 0.06 }); },
  reset() { sound.reset(); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  grab() { sound.soft(); },
  drop() { sound.softLow(); },
  chip() { sound.click(); },
};

/* ═════════════ 장면 ═════════════ */
const canvas = $('#scene');
const scene = new Scene(canvas, {
  C: () => C,
  st: () => ({ tab: app.tab, strawSel: app.strawSel, zoomOn: app.zoomOn, showCharge: app.showCharge, arrows: app.arrows, paused: app.paused, locked: app.locked, quality: app.quality, humid: app.humid }),
  sfx,
  toast: (m) => toast(m, 2400),
  bubble: (t, ms) => bubble(t, ms),
  onRub, onBrush,
  onSwap: () => selectStraw(app.strawSel === 'A' ? 'B' : 'A'),
  onMount: () => { LOG.mountedEver = true; sfx.mount(); bubble('빨대 ㉠을 침핀 위에 올렸어요. 빨대 ㉡이나 털가죽을 끌어 ㉠ 끝에 가까이 해 봐요.', 3200); syncDist(); mark(); },
  onObserve,
  onWeak: () => { if (!LOG.weakShown) { LOG.weakShown = true; toast('대전되지 않은 물체도 살짝 끌려와요 — 까닭은 다음 시간에!', 4200); } },
  onHold: () => syncDist(),
  onHeldMove: () => { syncDist(); mark(); },
  onRotate: () => {
    if (rotating) return;
    rotating = true;
    const now = performance.now(), f = scene.m2.force;
    if (now - lastRotSnd > 500 && f) { lastRotSnd = now; f.kind === 'repel' ? sfx.repel() : sfx.attract(); }
  },
});

function onRub() {
  const k = app.strawSel;
  LOG.rubs[k]++;
  const r = M.rubOnce(C, k, LOG.rubs[k], app.humid);
  if (r === 'moved') {
    LOG.moved++;
    if (app.zoomOn) { scene.flyElectron(); LOG.zoomMoves++; }
    sfx.tick(); flashRow(k); flashRow('fur');
  } else if (r === 'full') {
    const now = performance.now();
    if (now - lastSat > 2500) { lastSat = now; sfx.thud(); toast('더 문질러도 더 이상 늘지 않아요 (빨대가 받을 수 있는 전자 모형은 6개까지)', 3200); }
  } else if (r === 'humid') {
    const now = performance.now();
    if (now - lastHumMsg > 4000) { lastHumMsg = now; bubble('습한 날이라 이번에는 전자가 옮겨 가지 않았어요', 2200); }
  }
  LOG.minA = Math.min(LOG.minA, q('A')); LOG.minB = Math.min(LOG.minB, q('B'));
  renderPanel(); mark();
}
function onBrush() {
  LOG.brushes++;
  const r = M.brushOnce(C, LOG.brushes, app.humid);
  if (r === 'moved') {
    flashRow('cat'); flashRow('comb');
    if (q('cat') >= 5) { scene.sparkle(); const now = performance.now(); if (now - lastCrackle > 350) { lastCrackle = now; sfx.crackle(); } }
  } else if (r === 'full') {
    const now = performance.now();
    if (now - lastSat > 2500) { lastSat = now; sfx.thud(); toast('더 빗어도 더 이상 늘지 않아요 (빗이 받을 수 있는 전자 모형은 8개까지)', 3200); }
  } else if (r === 'humid') {
    const now = performance.now();
    if (now - lastHumMsg > 4000) { lastHumMsg = now; bubble('습한 날이라 이번에는 전자가 옮겨 가지 않았어요', 2200); }
  }
  LOG.maxCat = Math.max(LOG.maxCat, q('cat'));
  trackHumid();
  renderPanel(); mark();
}
function onObserve(k, motion, deg) {
  const row = k === 'B' ? 'r2' : 'r3';
  REC[row] = { motion, deg }; REC.motion = motion;
  sound.record();
  renderRecord(); mark();
}
function trackHumid() {
  if (!app.humid) return;
  const v = q('cat');
  LOG.humidRef = LOG.humidRef == null ? v : Math.max(LOG.humidRef, v);
  if (LOG.humidRef >= 3 && LOG.humidRef - v >= 2) LOG.humidDrop = true;
}

/* ═════════════ 말풍선(장면 안) ═════════════ */
let bubbleUntil = 0, bubbleText = '';
function bubble(t, ms = 2600) { bubbleText = t; bubbleUntil = performance.now() + ms; renderBubble(); }
function renderBubble() {
  const el = $('#bubble');
  let t = performance.now() < bubbleUntil ? bubbleText : '';
  if (!t && app.tab === '2' && !scene.m2.mounted) t = '👆 빨대 ㉠을 끌어 받침대 기둥 위 침핀에 올려요';
  if (!t && app.tab === '1' && LOG.rubs.A + LOG.rubs.B === 0) t = '👆 털가죽을 빨대 위로 끌어 내린 뒤, 빨대를 따라 왔다 갔다 끌어요';
  if (!t && app.tab === '3' && LOG.brushes === 0) t = '👆 빗을 끌어 고양이 등을 따라 왔다 갔다 빗어요';
  el.hidden = !t;
  if (el.textContent !== t) el.textContent = t;
}

/* ═════════════ 계기판·기록표 ═════════════ */
const BAR_MAX = 12;
function meterHTML(k) {
  return `<div class="mrow" data-k="${k}">
    <span class="mr-name"><i style="background:${COLORS[k]}"></i>${NAMES[k]}</span>
    <span class="mr-cnt"><span class="p">원자핵의 (+)</span> <b data-f="pos">0</b>개 · <span class="e">전자</span> <b data-f="el">0</b>개</span>
    <b class="mr-q" data-f="q">0</b>
    <span class="mr-bot"><span class="mr-bar" aria-hidden="true"><i class="n"></i><i class="p"></i></span><span class="mr-w" data-f="w">전기적으로 중성</span></span>
  </div>`;
}
$('#meters12').innerHTML = ['fur', 'A', 'B'].map(meterHTML).join('');
$('#meters3').innerHTML = ['cat', 'comb'].map(meterHTML).join('');
function updMeter(k) {
  const row = document.querySelector(`.mrow[data-k="${k}"]`); if (!row) return;
  const o = C[k], v = M.qOf(o);
  row.querySelector('[data-f=pos]').textContent = o.pos;
  row.querySelector('[data-f=el]').textContent = o.el;
  const qe = row.querySelector('[data-f=q]'); qe.textContent = M.signed(v);
  qe.classList.toggle('neg', v < 0); qe.classList.toggle('pos', v > 0);
  row.querySelector('[data-f=w]').textContent = M.chargeWords(v);
  const w = Math.min(50, (Math.abs(v) / BAR_MAX) * 50) + '%';
  row.querySelector('i.n').style.width = v < 0 ? w : '0';
  row.querySelector('i.p').style.width = v > 0 ? w : '0';
}
function flashRow(k) { const r = document.querySelector(`.mrow[data-k="${k}"]`); if (!r) return; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }
function renderPanel() {
  ['fur', 'A', 'B', 'cat', 'comb'].forEach(updMeter);
  $('#sumVal').textContent = M.signed(q('fur') + q('A') + q('B'));
  $('#sumVal3').textContent = M.signed(q('cat') + q('comb'));
  $('#rubsA').textContent = LOG.rubs.A; $('#rubsB').textContent = LOG.rubs.B; $('#moved').textContent = LOG.moved;
  $('#brushes').textContent = LOG.brushes;
  const pn = $('#predNote');
  pn.textContent = !REC.predict ? '먼저 생각해 보고 골라요. 빗질한 뒤 계기판으로 확인해요.'
    : LOG.brushes >= 3 ? '내 예상과 계기판의 결과(어느 쪽이 전자를 얻었는지)를 비교해 보세요.' : '예상을 골랐어요. 이제 빗질하고 계기판을 확인해요.';
  renderBubble(); renderSteps();
  $('#weatherText').textContent = app.humid ? '지금은 습한 날이에요. 고양이 털과 계기판을 잠시 지켜봐요. 무엇이 달라지나요?' : '습한 날로 바꾸면 어떻게 될까? 위쪽 날씨 단추를 눌러 털을 잠시 지켜봐요.';
}
const recText = (r) => (r ? (r.motion === 'repel' ? `밀려남(멀어짐) ${r.deg}°` : `끌려옴 ${r.deg}°`) : '');
function renderRecord() {
  for (const n of [2, 3]) {
    const td = $('#rec' + n), r = REC['r' + n];
    td.textContent = r ? recText(r) : '— (자동 기록)';
    td.classList.toggle('empty', !r);
    $$(`.chips[data-row="${n}"] .btn`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === REC['chip' + n]));
  }
  $$('#predChips .btn').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === REC.predict));
}
let lastAngle = '';
function renderAngle() {
  const a = scene.angleDeg(), key = a + '|' + scene.m2.mounted;
  if (key === lastAngle) return;
  lastAngle = key;
  $('#angleVal').textContent = `${a}°`;
  $('#angleDir').textContent = !scene.m2.mounted ? '(받침대에 올리면 재요)' : a === 0 ? '(처음 방향)' : '(처음 방향에서 돈 각)';
  mark();
}
function syncDist() {
  const m = scene.m2, k = m.held !== 'none' ? m.held : m.last;
  $('#distName').textContent = k === 'B' ? '㉡ 거리' : '털가죽 거리';
  const d = scene.nearDist(k), el = $('#dist');
  if (d == null) { $('#distVal').textContent = '—'; return; }
  if (document.activeElement !== el || !distDragging) { el.value = String(Math.max(20, Math.min(300, Math.round(d / 5) * 5))); paintRange(el); }
  $('#distVal').textContent = d > 300 ? '멀리' : `${(d / PX_PER_CM).toFixed(1)} cm`;
}
let distDragging = false;

/* ═════════════ SimBridge 상태 (0.2초 단위로 모아 보냄) ═════════════ */
let dirty = true;
function mark() { dirty = true; }
function bridgeState() {
  const m = scene.m2;
  return {
    tab: app.tab, weather: app.humid ? 'humid' : 'dry',
    chargeFur: q('fur'), chargeA: q('A'), chargeB: q('B'), chargeSum: q('fur') + q('A') + q('B'),
    rubsA: LOG.rubs.A, rubsB: LOG.rubs.B, electronsMoved: LOG.moved, zoomOn: app.zoomOn,
    mounted: m.mounted, held: m.held === 'B' ? 'strawB' : m.held === 'F' ? 'fur' : 'none',
    angleDeg: scene.angleDeg(), motion: REC.motion,
    record2: REC.r2 ? `${REC.r2.motion}|${REC.r2.deg}` : '', record3: REC.r3 ? `${REC.r3.motion}|${REC.r3.deg}` : '',
    chip2: REC.chip2, chip3: REC.chip3, forceArrows: app.arrows, predict: REC.predict,
    chargeCat: q('cat'), chargeComb: q('comb'), brushes: LOG.brushes,
  };
}
function flush() {
  dirty = false;
  if (!app.locked) SimBridge.setState(bridgeState());
  checkMissions();
  guide && guide.refresh();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 200);

/* ═════════════ 탭·버튼 ═════════════ */
const guard = (fn) => (e) => { if (app.locked) return; fn(e); };
function setTab(t, quiet = false) {
  if (t === app.tab && !quiet) return;
  app.tab = t;
  $$('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('#ctrl .crow').forEach((r) => { r.hidden = r.dataset.for !== t; });
  $$('#panel > .card').forEach((c) => { c.hidden = !c.dataset.tabs.includes(t); });
  if (!quiet) sfx.tab();
  bubbleUntil = 0; renderBubble(); syncDist();
  requestAnimationFrame(() => { scene.resize(); });
  mark();
}
$$('.tab').forEach((b) => b.addEventListener('click', guard(() => setTab(b.dataset.tab))));

function selectStraw(k) {
  if (app.strawSel === k) return;
  app.strawSel = k; scene.flights = []; scene.dirty = true;
  $('#selA').setAttribute('aria-pressed', String(k === 'A')); $('#selB').setAttribute('aria-pressed', String(k === 'B'));
  sfx.chip(); mark();
}
$('#selA').addEventListener('click', guard(() => selectStraw('A')));
$('#selB').addEventListener('click', guard(() => selectStraw('B')));
function setZoom(on) { app.zoomOn = on; const b = $('#btnZoom'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '🔍 확대 창 끄기' : '🔍 확대 창 켜기'; scene.dirty = true; }
$('#btnZoom').addEventListener('click', guard(() => { setZoom(!app.zoomOn); sfx.chip(); mark(); }));
function setShowCharge(on) { app.showCharge = on; ['#btnCharge1', '#btnCharge2'].forEach((s) => $(s).setAttribute('aria-pressed', String(on))); scene.dirty = true; }
['#btnCharge1', '#btnCharge2'].forEach((s) => $(s).addEventListener('click', guard(() => { setShowCharge(!app.showCharge); sfx.chip(); mark(); })));
function setArrows(on) { app.arrows = on; const b = $('#btnArrows'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '➜ 힘 화살표 숨기기' : '➜ 힘 화살표 보기'; scene.dirty = true; }
$('#btnArrows').addEventListener('click', guard(() => { setArrows(!app.arrows); sfx.chip(); mark(); }));
$('#btnHome').addEventListener('click', guard(() => { scene.goHome(); syncDist(); sfx.drop(); mark(); }));
$('#btnStraighten').addEventListener('click', guard(() => {
  if (!scene.m2.mounted) { bubble('먼저 빨대 ㉠을 침핀 위에 올려요', 2200); sfx.drop(); return; }
  scene.straighten(); sfx.chip(); mark();
}));
const distEl = $('#dist');
distEl.addEventListener('pointerdown', () => { distDragging = true; });
window.addEventListener('pointerup', () => { distDragging = false; });
distEl.addEventListener('input', guard(() => {
  if (app.paused) { toast('일시정지 중이에요. ⏸ 단추(재생)를 누르면 조작할 수 있어요.'); syncDist(); return; }
  scene.setDistance(+distEl.value); paintRange(distEl);
  $('#distVal').textContent = `${(+distEl.value / PX_PER_CM).toFixed(1)} cm`;
  sound.tick(1 - (+distEl.value - 20) / 280);
  if (!scene.m2.mounted) bubble('빨대 ㉠을 침핀 위에 올려야 ㉠이 돌 수 있어요', 2400);
  mark();
}));
$$('.chips[data-row]').forEach((grp) => grp.addEventListener('click', guard((e) => {
  const b = e.target.closest('.btn'); if (!b) return;
  REC['chip' + grp.dataset.row] = b.dataset.v; sfx.chip(); renderRecord(); mark();
})));
$('#predChips').addEventListener('click', guard((e) => {
  const b = e.target.closest('.btn'); if (!b) return;
  REC.predict = b.dataset.v; sfx.chip(); renderRecord(); renderPanel(); mark();
}));
const CARDS = {
  wrap: '🍬 포장 비닐: 비닐을 뜯거나 만질 때 손과 비닐이 마찰해 전자가 옮겨 가요. 전하를 띤 비닐이 손에 달라붙어요.',
  hair: '💇 빗과 머리카락: 빗질할 때 빗과 머리카락이 마찰해 전자가 옮겨 가요. 둘 사이에 전기력이 작용해 머리카락이 빗에 달라붙어요.',
  blanket: '🛏 담요 따끔: 담요와 옷이 마찰해 쌓인 전하가 손을 대는 순간 한꺼번에 이동하면서 따끔해요.',
  mop: '🧹 마른 청소포: 바닥과 마찰한 청소포가 전하를 띠어 먼지를 끌어당겨요. 마른 헝겊으로 텔레비전 화면의 먼지를 닦는 것도 같아요.',
};
$$('.card4').forEach((b) => b.addEventListener('click', guard(() => {
  $$('.card4').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  bubble(CARDS[b.dataset.card], 6500); sound.soft(); mark();
})));
function neutralize(group) {
  if (group === 'rub') {
    for (const k of ['fur', 'A', 'B']) C[k].el = C[k].pos;
    LOG.moved = 0; LOG.rubs = { A: 0, B: 0 }; scene.flights = [];
    toast('털가죽과 두 빨대를 모두 중성으로 되돌렸어요 (문지른 횟수도 0부터)', 2800);
  } else {
    for (const k of ['cat', 'comb']) C[k].el = C[k].pos;
    LOG.brushes = 0; LOG.humidRef = app.humid ? 0 : null;
    toast('고양이 털과 빗을 중성으로 되돌렸어요', 2400);
  }
  sound.hissOut(); tone({ freq: 880, freq2: 440, type: 'triangle', dur: 0.2, vol: 0.1 }); scene.dirty = true; renderPanel(); mark();
}
$('#btnNeutral').addEventListener('click', guard(() => neutralize('rub')));
$('#btnNeutral3').addEventListener('click', guard(() => neutralize('brush')));

function setWeather(humid, quiet = false) {
  app.humid = humid;
  const b = $('#btnWeather');
  b.setAttribute('aria-pressed', String(humid));
  b.firstChild.textContent = humid ? '💧' : '☀';
  $('#weatherLbl').textContent = humid ? '습한 날' : '건조한 날';
  b.title = humid ? '지금: 습한 날 (누르면 건조한 날)' : '지금: 건조한 날 (누르면 습한 날)';
  $('#humidBadge').hidden = !humid;
  LOG.humidRef = humid ? q('cat') : null;
  if (!quiet) { humid ? sfx.humid() : sfx.dry(); toast(humid ? '💧 습한 날로 바꿨어요' : '☀ 맑고 건조한 날로 바꿨어요', 2000); }
  scene.dirty = true; renderPanel(); mark();
}
$('#btnWeather').addEventListener('click', guard(() => setWeather(!app.humid)));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생 (스페이스바)' : '일시정지 (스페이스바)';
  scene.dirty = true; mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); }));
function setQuality(qq) {
  app.quality = qq;
  const b = $('#btnQuality');
  b.title = qq === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  b.setAttribute('aria-pressed', String(qq === 'low'));
  b.textContent = qq === 'high' ? '✨' : '▫';
  scene.resize(); mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (더 가볍게)', 1800); }));
const btnMute = $('#btnMute');
const syncMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.title = sound.muted ? '소리 켜기' : '소리 끄기'; };
btnMute.addEventListener('click', () => { sound.toggleMute(); syncMute(); sound.click(); });
syncMute();
$('#btnReset').addEventListener('click', guard(() => {
  if (app.tab === '1') scene.reset1(); else if (app.tab === '2') scene.reset2(); else scene.reset3();
  sfx.reset(); syncDist(); renderBubble();
  toast('물체 위치를 처음으로 돌렸어요 (전하는 그대로예요)', 2200); mark();
}));
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || app.locked) return;
  const t = e.target; if (t && /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t.tagName)) return;
  e.preventDefault(); setPaused(!app.paused); sound.click();
});

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) {
    flush(); save.saveNow(snapshot); save.paused = true;   // 잠근 뒤에는 저장 내용을 바꾸지 않음
    app.locked = true; app.wasPaused = app.paused; scene.drag = null; closeMissions(); closeRestart(); distEl.disabled = true;
  } else { app.locked = false; save.paused = false; distEl.disabled = false; }
  mark();
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: '1', name: '① 문질러 대전시키기' },
  { tab: '2', name: '② 전기력 관찰하기' },
  { tab: '3', name: '③ 빗과 고양이 털' },
];
const MISSIONS = [
  { id: 'rubA', label: '㉠문지름', tab: '1', text: '털가죽으로 빨대 ㉠을 여러 번 문지르기', ok: () => LOG.minA <= -3 },
  { id: 'zoom', label: '전자보기', tab: '1', text: '확대 창에서 무엇이 건너가는지 보며 문지르기', ok: () => LOG.zoomMoves >= 3 },
  { id: 'rubB', label: '㉡문지름', tab: '1', text: '빨대 ㉡도 털가죽으로 문지르기', ok: () => LOG.minB <= -3 },
  { id: 'mount', label: '받침대', tab: '2', text: '빨대 ㉠을 침핀 위에 올려놓기', ok: () => LOG.mountedEver },
  { id: 'nearB', label: '㉡가까이', tab: '2', text: '문지른 빨대 ㉡을 빨대 ㉠ 끝에 가까이 가져가기', ok: () => !!REC.r2 },
  { id: 'nearF', label: '털가까이', tab: '2', text: '털가죽을 빨대 ㉠ 끝에 가까이 가져가기', ok: () => !!REC.r3 },
  { id: 'table', label: '기록표', tab: '2', text: '기록표에 두 물체의 전하가 같은 종류인지 고르기', ok: () => !!(REC.chip2 && REC.chip3) },
  { id: 'pred', label: '예상', tab: '3', text: '빗질하면 전자가 어디로 갈지 예상 고르기', ok: () => !!REC.predict },
  { id: 'brush', label: '빗질', tab: '3', text: '빗으로 고양이 털을 여러 번 빗어 털 모습 보기', ok: () => LOG.maxCat >= 5 },
  { id: 'humid', label: '습한날', tab: '3', text: '날씨를 습한 날로 바꿔 털이 어떻게 되는지 보기', ok: () => LOG.humidDrop },
];
/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js). 정답·결과는 말하지 않음 */
const P = (n) => () => scene.point(n);
const tabBtn = (t) => () => document.querySelector(`.tab[data-tab="${t}"]`);
function pausedHint() { return app.paused ? { target: '#btnPlay', action: 'click', text: '일시정지 중이에요. <b>재생</b>을 눌러요.' } : null; }
function rubHint(k) {
  if (app.strawSel !== k) return { target: k === 'A' ? '#selA' : '#selB', action: 'click', text: `먼저 <b>${NAMES[k]}</b>을 골라요.` };
  if (q(k) <= -M.STRAW_MAX) return { target: '#btnNeutral', action: 'click', text: '이 빨대는 더 문질러도 더 이상 늘지 않아요. <b>전하 없애기</b>로 처음부터 다시 문질러요.' };
  const toRight = scene.fur.x < 370;
  return { target: '#scene', point: P('fur'), action: 'drag', toPoint: P(toRight ? 'strawEnd' : 'strawStart'), text: k === 'A' ? '털가죽을 빨대를 따라 <b>왔다 갔다</b> 끌어요' : '다른 빨대도 같은 털가죽으로 <b>왔다 갔다</b> 문질러요' };
}
function nearHint(k) {
  if (!scene.m2.mounted) return HINTS.mount();
  const other = k === 'B' ? q('B') : q('fur');
  if (q('A') === 0 || other === 0) return { target: tabBtn('1'), action: 'click', text: k === 'B' ? '먼저 <b>① 문지르기</b> 탭에서 두 빨대를 문질러요' : '먼저 <b>① 문지르기</b> 탭에서 털가죽으로 빨대 ㉠을 문질러요' };
  if (k === 'F' && scene.m2.held === 'B') return { target: '#btnHome', action: 'click', text: '<b>손 자리로</b>를 눌러 빨대 ㉡을 내려놓아요' };
  return { target: '#scene', point: P(k), action: 'drag', toPoint: P('Aend'), text: k === 'B' ? '빨대 ㉡을 ㉠ 끝에 가까이 하고 <b>빨대 ㉠이 어떻게 움직이는지</b> 봐요' : '이번에는 문지를 때 쓴 <b>털가죽</b>을 ㉠ 끝에 가까이 해요' };
}
const HINTS = {
  rubA: () => pausedHint() || rubHint('A'),
  zoom: () => {
    if (!app.zoomOn) return { target: '#btnZoom', action: 'click', text: '<b>확대 창 켜기</b>를 눌러요.' };
    if (q(app.strawSel) <= -M.STRAW_MAX) {
      const o = app.strawSel === 'A' ? 'B' : 'A';
      return q(o) > -M.STRAW_MAX ? { target: o === 'A' ? '#selA' : '#selB', action: 'click', text: `<b>${NAMES[o]}</b>로 바꿔서 문질러 봐요.` }
        : { target: '#btnNeutral', action: 'click', text: '<b>전하 없애기</b>를 누르고 다시 문지르며 확대 창을 봐요.' };
    }
    return pausedHint() || { target: '#scene', point: P('zoom'), action: 'look', text: '털가죽으로 문지를 때 <b>확대 창 속 무엇이</b> 움직이는지 지켜봐요' };
  },
  rubB: () => pausedHint() || rubHint('B'),
  mount: () => pausedHint() || { target: '#scene', point: P('A'), action: 'drag', toPoint: P('pin'), text: '빨대 ㉠을 끌어 받침대 기둥 위 <b>침핀</b>에 올려요' },
  nearB: () => pausedHint() || nearHint('B'),
  nearF: () => pausedHint() || nearHint('F'),
  table: () => ({ target: !REC.chip2 ? '.chips[data-row="2"]' : '.chips[data-row="3"]', action: 'click', text: '계기판의 부호와 ㉠의 움직임을 함께 보고 골라요' }),
  pred: { target: '#predChips', action: 'click', text: '먼저 생각해 보고 골라요. 빗질 뒤에 확인해요' },
  brush: () => pausedHint() || { target: '#scene', point: P('comb'), action: 'drag', toPoint: P(scene.comb.x < 520 ? 'back1' : 'back0'), text: '빗을 고양이 등을 따라 <b>여러 번</b> 끌어요' },
  humid: () => {
    if (q('cat') < 3) return pausedHint() || { target: '#scene', point: P('comb'), action: 'drag', toPoint: P(scene.comb.x < 520 ? 'back1' : 'back0'), text: '먼저 빗으로 털을 여러 번 빗어요' };
    if (!app.humid) return { target: '#btnWeather', action: 'click', text: '<b>날씨</b>를 바꾸고 털을 잠시 지켜봐요' };
    return pausedHint() || { target: '#scene', point: P('cat'), action: 'look', text: '털과 계기판을 잠시 지켜봐요' };
  },
};
MISSIONS.forEach((m) => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map((m) => m.id));
const TABNUM = { 1: '①', 2: '②', 3: '③' };
const MDONE = new Set();
const groupDone = (g) => MISSIONS.filter((m) => m.tab === g.tab).every((m) => MDONE.has(m.id));
let missionKey = '';
function progressExtra() {
  const rt = [REC.r2 && `2:${recText(REC.r2)}`, REC.r3 && `3:${recText(REC.r3)}`].filter(Boolean).join(' / ');
  return { chargeA: q('A'), chargeFur: q('fur'), recordText: rt, bigMissions: GROUPS.map((g) => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' ') };
}
function checkMissions(quiet = false) {
  if (app.locked) return;
  const fresh = [], before = GROUPS.filter(groupDone).map((g) => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const ex = progressExtra();
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(ex);
  if (key !== missionKey) {
    missionKey = key;
    const steps = {}, labels = {};
    MISSIONS.forEach((m) => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
    SimBridge.progress(steps, labels, ex);
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter((g) => groupDone(g) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.big(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.big(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3600); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
let guide = null;
function renderSteps() {
  const el = $('#steps2'); el.hidden = app.tab !== '2';
  let nowSet = false;
  el.querySelectorAll('li').forEach((li) => { const d = MDONE.has(li.dataset.m); li.classList.toggle('done', d); li.classList.toggle('now', !d && !nowSet); if (!d) nowSet = true; });
}
function renderMissions() {
  guide && guide.refresh(); renderSteps();
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  $$('.tab').forEach((b) => { const g = GROUPS.find((x) => x.tab === b.dataset.tab), d = g && groupDone(g); b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : ''; });
  const next = MISSIONS.find((m) => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map((g) => {
    const ms = MISSIONS.filter((m) => m.tab === g.tab), k = ms.filter((m) => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map((m) => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', (e) => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', (e) => { const b = e.target.closest('.mitem'); if (!b || app.locked) return; closeMissions(); setTab(b.dataset.tab); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMissions(); });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-2-7-1-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  const el = {}; for (const k of Object.keys(C)) el[k] = C[k].el;
  return {
    tab: app.tab, weather: app.humid ? 'humid' : 'dry', quality: app.quality, missions: [...MDONE],
    el, strawSel: app.strawSel, zoomOn: app.zoomOn, arrows: app.arrows, showCharge: app.showCharge, mounted: scene.m2.mounted,
    log: { rubs: LOG.rubs, brushes: LOG.brushes, moved: LOG.moved, zoomMoves: LOG.zoomMoves, minA: LOG.minA, minB: LOG.minB, maxCat: LOG.maxCat, humidDrop: LOG.humidDrop, mountedEver: LOG.mountedEver, weakShown: LOG.weakShown },
    rec: { ...REC },
  };
}
const int = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : d);
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach((id) => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (d.keepMissions) return d;
    if (d.el) {
      const C2 = M.makeCharges();
      C2.fur.el = int(d.el.fur, 0, 16, 16); C2.A.el = int(d.el.A, 8, 8 + M.STRAW_MAX, 8); C2.B.el = int(d.el.B, 8, 8 + M.STRAW_MAX, 8);
      C2.cat.el = int(d.el.cat, 0, 16, 16); C2.comb.el = int(d.el.comb, 10, 10 + M.COMB_MAX, 10);
      const okSum = M.qOf(C2.fur) + M.qOf(C2.A) + M.qOf(C2.B) === 0 && M.qOf(C2.cat) + M.qOf(C2.comb) === 0;
      if (okSum) C = C2;
    }
    if (d.log) {
      const l = d.log;
      LOG.rubs = { A: int(l.rubs && l.rubs.A, 0, 1e6, 0), B: int(l.rubs && l.rubs.B, 0, 1e6, 0) };
      LOG.brushes = int(l.brushes, 0, 1e6, 0); LOG.moved = int(l.moved, 0, 1e6, 0); LOG.zoomMoves = int(l.zoomMoves, 0, 1e6, 0);
      LOG.minA = int(l.minA, -6, 0, 0); LOG.minB = int(l.minB, -6, 0, 0); LOG.maxCat = int(l.maxCat, 0, 16, 0);
      LOG.humidDrop = !!l.humidDrop; LOG.mountedEver = !!l.mountedEver; LOG.weakShown = !!l.weakShown;
    }
    if (d.rec) {
      const okR = (r) => (r && ['repel', 'attract'].includes(r.motion) ? { motion: r.motion, deg: int(r.deg, 0, 180, 0) } : null);
      REC.r2 = okR(d.rec.r2); REC.r3 = okR(d.rec.r3);
      REC.chip2 = ['same', 'diff'].includes(d.rec.chip2) ? d.rec.chip2 : ''; REC.chip3 = ['same', 'diff'].includes(d.rec.chip3) ? d.rec.chip3 : '';
      REC.predict = ['fur2comb', 'comb2fur'].includes(d.rec.predict) ? d.rec.predict : '';
      REC.motion = ['repel', 'attract'].includes(d.rec.motion) ? d.rec.motion : 'none';
    }
    if (d.strawSel === 'B') { app.strawSel = 'B'; $('#selA').setAttribute('aria-pressed', 'false'); $('#selB').setAttribute('aria-pressed', 'true'); }
    if (d.zoomOn === false) setZoom(false);
    if (d.arrows) setArrows(true);
    if (d.showCharge === false) setShowCharge(false);
    if (d.mounted) scene.setMounted(true);
    if (d.weather === 'humid') setWeather(true, true);
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
// [처음부터]: 고르기 — 실험만 처음으로(미션 기록 유지) / 미션 기록까지 모두 지우기
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard((e) => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  // 전하·기록표·예상·조작 상태만 지우고, 미션 완료 기록은 남김
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, keepMissions: true }));
  save.paused = true; sfx.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sfx.reset();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeRestart(); });

/* ═════════════ 주 루프 ═════════════ */
let leakAcc = 0, last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const run = !app.paused && !app.locked;
  if (run && app.humid) {
    leakAcc += dt;
    if (leakAcc >= M.LEAK_SEC) {
      leakAcc -= M.LEAK_SEC;
      const a = M.leakStep(C, 'rub'), b = M.leakStep(C, 'brush');
      if (a.length || b.length) { [...a, ...b].forEach((k) => scene.leakDots(k)); trackHumid(); renderPanel(); mark(); }
    }
  } else if (!app.humid) leakAcc = 0;
  scene.frame(dt, run);
  if (scene.m2.w === 0) rotating = false;
  if (app.tab === '2') renderAngle();
  if (bubbleUntil && now > bubbleUntil) { bubbleUntil = 0; renderBubble(); }
  requestAnimationFrame(frame);
}
new ResizeObserver(() => scene.resize()).observe($('#sceneCard'));

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
setTab(restored && ['1', '2', '3'].includes(restored.tab) ? restored.tab : '1', true);
paintRange(distEl);
renderPanel(); renderRecord(); syncDist();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: (id) => MDONE.has(id),
  prefix: (m) => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: (t) => document.querySelector(`.tab[data-tab="${t}"]`), tabName: (t) => GROUPS.find((g) => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
scene.resize(); checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})` : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 검산용 (정답 아님: 모형 상태만)
window.__sim = { app, get C() { return C; }, LOG, REC, scene, MDONE, M };
