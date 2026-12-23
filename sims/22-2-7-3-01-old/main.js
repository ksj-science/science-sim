// 22-2-7-3-01-old 전류가 만드는 자기장 — 코일 주위 나침반은 어느 쪽을 가리킬까?
// ① 나침반 관찰 · ② 전류 방향 바꾸기 · ③ 전류 세기 키우기 · ④ 전자석 만들기
import { sound } from '../../lib/sound.js';
import { toast, paintRange } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import * as M from './model.js';
import { Scene } from './scene.js';

const UNIT = '22-2-7-3-01-old';
SimBridge.init(UNIT);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ═════════════ 상태 ═════════════ */
// s: 연결 부호(기본 +1, 바꿔 꽂음 −1). 스위치는 저장하지 않음(다시 열면 늘 열림).
const app = { tab: '1', V: M.V0, on: false, s: 1, lines: false, core: false, paused: false, quality: 'high', locked: false, hot: false };
const blankR1 = () => Object.fromEntries(M.SLOTS.map((s) => [s.id, '']));
const REC = {
  r1: blankR1(), r1Ok: false, r1Tries: 0, r1Bad: [],
  pred: '', predS: 0, predOk: '', s2start: null, swap2: false,
  hand: '', handOk: false,
  t3: { 2: null, 6: null, 10: null }, t3s: 0, trend: '', trendOk: '',
};
const LOG = { clips: 0, maxClips: 0, dropped: false, hotWarn: 0, onFor: 0 };
const I = () => M.currentOf(app.V, app.on);
const insideSide = (s) => M.needle(0, 0, 1, s).side;   // 코일 속 바늘이 기우는 쪽(연결 s에서)

/* ═════════════ 소리 ═════════════ */
const tone = (o) => sound._tone(o);
const noise = (o) => sound._noise(o);
let tickWin = [];
const sfx = {
  pick() { sound.soft(); },
  snap() { sound.record(); },
  back() { sound.softLow(); },
  closeSw() { noise({ dur: 0.04, from: 4200, to: 2400, vol: 0.14 }); tone({ freq: 1500, freq2: 900, type: 'square', dur: 0.03, vol: 0.06 }); tone({ freq: 120, type: 'sine', dur: 0.3, vol: 0.05, delay: 0.03 }); },
  openSw() { noise({ dur: 0.04, from: 2400, to: 1200, vol: 0.12 }); tone({ freq: 700, freq2: 420, type: 'square', dur: 0.03, vol: 0.05 }); },
  needle() {
    const now = performance.now(); tickWin = tickWin.filter((t) => now - t < 400);
    if (tickWin.length >= 5) return; tickWin.push(now);
    tone({ freq: 3200, freq2: 2600, type: 'triangle', dur: 0.025, vol: 0.04 });
  },
  knob(v) { tone({ freq: 520 + v * 55, type: 'square', dur: 0.025, vol: 0.05 }); },
  clamp2() { [0, 0.16].forEach((d) => { noise({ dur: 0.035, from: 3600, to: 2200, vol: 0.13 }); tone({ freq: 1900, freq2: 1300, type: 'square', dur: 0.025, vol: 0.05, delay: d }); }); },
  warn() { tone({ freq: 220, type: 'square', dur: 0.22, vol: 0.06 }); },
  hiss() { noise({ dur: 0.5, from: 5200, to: 2600, vol: 0.06 }); },
  clink(d = 0) { tone({ freq: 2600 + Math.random() * 900, freq2: 1800, type: 'triangle', dur: 0.08, vol: 0.07, delay: d }); tone({ freq: 4200, type: 'sine', dur: 0.05, vol: 0.03, delay: d }); },
  clatter() { for (let k = 0; k < 6; k++) setTimeout(() => noise({ dur: 0.05, from: 4000, to: 2200, vol: 0.08 }), k * 45); tone({ freq: 300, freq2: 180, type: 'triangle', dur: 0.2, vol: 0.06, delay: 0.15 }); },
  chip() { sound.click(); },
  ok() { [880, 1320].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.22, vol: 0.12, delay: i * 0.1 })); },
  no() { tone({ freq: 300, freq2: 260, type: 'triangle', dur: 0.25, vol: 0.12 }); },
  mission() { [784, 1175].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.13, delay: i * 0.1 })); },
  big() { [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.35, vol: 0.13, delay: i * 0.1 })); tone({ freq: 1568, type: 'sine', dur: 0.6, vol: 0.05, delay: 0.32 }); },
  tab() { sound.whoosh(); tone({ freq: 740, freq2: 980, type: 'sine', dur: 0.1, vol: 0.06 }); },
  reset() { sound.reset(); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  core() { noise({ dur: 0.25, from: 900, to: 400, vol: 0.08 }); tone({ freq: 500, freq2: 700, type: 'triangle', dur: 0.12, vol: 0.06, delay: 0.2 }); },
};
// 전류가 흐르는 동안 아주 작은 '웅' (전류에 비례해 조금 커짐, 음소거·일시정지·잠금 때 끔)
const hum = { osc: null, g: null };
function syncHum() {
  const want = I() > 0 && !app.paused && !app.locked && !sound.muted && sound.ctx;
  const ctx = sound.ctx;
  if (want && !hum.osc) {
    hum.osc = ctx.createOscillator(); hum.osc.type = 'triangle'; hum.osc.frequency.value = 100;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
    hum.g = ctx.createGain(); hum.g.gain.value = 0.0001;
    hum.osc.connect(lp).connect(hum.g).connect(sound.master); hum.osc.start();
  }
  if (hum.osc) {
    const v = want ? 0.012 + 0.008 * Math.min(3, I()) : 0.0001;
    hum.g.gain.setTargetAtTime(v, ctx.currentTime, 0.08);
    if (!want) { const o = hum.osc; hum.osc = null; o.stop(ctx.currentTime + 0.4); }
  }
}

/* ═════════════ 장면 ═════════════ */
const scene = new Scene($('#scene'), {
  st: () => ({ tab: app.tab, V: app.V, on: app.on, s: app.s, lines: app.lines, core: app.core, quality: app.quality, locked: app.locked, hot: app.hot }),
  onPick: () => { sfx.pick(); },
  onPlaced: (c, how) => {
    if (how === 'snap') sfx.snap(); else if (how === 'probe') sfx.snap(); else if (how === 'pushed') { sfx.snap(); bubble('도선 바로 위에는 놓을 수 없어서 살짝 옆으로 옮겼어요', 2400); }
    else { sfx.back(); if (how === 'back' && c.kind !== 'probe') bubble('점선 동그라미 가까이에 놓으면 자리에 딱 붙어요', 2400); }
    renderAll(); mark();
  },
  onSwitch: () => toggleSwitch(),
  onVoltage: (v) => setVoltage(v),
  onCore: () => toggleCore(),
  onClipGrab: () => { if (app.on) { blockedSwap(); return; } sfx.pick(); },
  onClipBlocked: () => blockedSwap(),
  onClipSwap: () => doSwap(true),
  onClipBack: () => { sfx.back(); },
  onSwapDone: () => { renderAll(); mark(); },
  onNeedleTick: () => sfx.needle(),
});

/* ═════════════ 조작 ═════════════ */
const guard = (fn) => (e) => { if (app.locked) return; fn(e); };
function setSwitch(on) {
  if (on === app.on) return;
  const before = LOG.clips;
  app.on = on;
  if (on) { sfx.closeSw(); LOG.onFor = 0; if (app.V === 0) bubble('전압이 0 V라서 전류가 흐르지 않아요. 전압을 올려 봐요.', 2800); }
  else { sfx.openSw(); app.hot = false; LOG.onFor = 0; }
  updateClips(before);
  if (on) judgeOn2();
  syncHum(); renderAll(); mark();
}
function toggleSwitch() { setSwitch(!app.on); }
function setVoltage(v, quiet = false) {
  v = Math.max(0, Math.min(M.VMAX, Math.round(v)));
  if (v === app.V) return;
  const before = LOG.clips;
  app.V = v;
  if (!quiet) sfx.knob(v);
  updateClips(before);
  if (app.on) judgeOn2();
  syncHum(); renderAll(); mark();
}
function blockedSwap() {
  sfx.warn(); bubble('스위치를 먼저 열어요. 전류가 흐를 때는 전선을 바꾸지 않아요.', 2600);
}
function doSwap(fromDrag = false) {
  if (app.on) { blockedSwap(); return; }
  if (scene.swapAnim) return;
  const from = app.s;
  app.s = -app.s;
  scene.startSwap(from);
  sfx.clamp2();
  if (app.tab === '2' && REC.s2start != null && app.s !== REC.s2start) REC.swap2 = true;
  renderAll(); mark();
}
function setLines(on) {
  app.lines = on;
  const b = $('#btnLines'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '🧲 자기력선 숨기기' : '🧲 자기력선 보기';
  scene.dirty = true;
}
function setCore(on) {
  app.core = on;
  for (const b of [$('#btnCore'), $('#btnCore2')]) { b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '🔩 철심 빼기' : '🔩 철심 넣기'; }
  scene.dirty = true;
}
function toggleCore() {
  const before = LOG.clips;
  setCore(!app.core); sfx.core();
  updateClips(before);
  renderAll(); mark();
}
/** ④ 붙은 클립 수 갱신: 늘면 하나씩 짤그랑, 떨어지면 와르르 */
const clipTarget = () => M.clipsOf(I(), app.core && app.tab === '4');   // 철심 코일은 ④ 실험대에만 있음
function updateClips(before) {
  const n = clipTarget();
  LOG.clips = n; LOG.maxClips = Math.max(LOG.maxClips, n);
  if (app.tab !== '4') { scene.snapClips(n); return; }
  if (n > before) for (let k = 0; k < n - before; k++) sfx.clink(k * 0.09 + 0.05);
  if (n < before) sfx.clatter();
  if (before > 0 && n === 0 && !app.on) LOG.dropped = true;
  scene.setClips(n);
}

$('#btnSwitch').addEventListener('click', guard(() => toggleSwitch()));
$('#btnSwap').addEventListener('click', guard(() => doSwap()));
$('#btnSwap2').addEventListener('click', guard(() => doSwap()));
$('#btnLines').addEventListener('click', guard(() => { setLines(!app.lines); sfx.chip(); if (app.lines && I() === 0) bubble('전류가 흐를 때 자기력선이 보여요. 스위치를 닫아 봐요.', 2600); renderAll(); mark(); }));
$('#btnCore').addEventListener('click', guard(() => toggleCore()));
$('#btnCore2').addEventListener('click', guard(() => toggleCore()));
const volt = $('#volt');
volt.addEventListener('input', guard(() => setVoltage(+volt.value)));
$('#btnVup').addEventListener('click', guard(() => setVoltage(app.V + 1)));
$('#btnVdn').addEventListener('click', guard(() => setVoltage(app.V - 1)));
$$('.vq').forEach((b) => b.addEventListener('click', guard(() => { setVoltage(+b.dataset.v); sfx.chip(); })));
$('#scene').addEventListener('keydown', guard((e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setVoltage(app.V + 1); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setVoltage(app.V - 1); }
  else if (e.key === 'Enter' && app.tab !== '4') { e.preventDefault(); if (!scene.placeNext()) bubble('나침반 6개를 모두 놓았어요', 1800); }
}));

/* ═════════════ ① 기록표 ═════════════ */
const SIDE_BTN = [['←', '← 왼쪽'], ['→', '→ 오른쪽'], ['·', '움직이지 않음']];
$('#r1grid').innerHTML = M.SLOTS.map((s) => `<div class="r1row" data-k="${s.id}"><span class="r1n">${s.name}</span>
  <div class="seg chips" role="group" aria-label="${s.name} 나침반 N극이 기운 쪽">${SIDE_BTN.map(([v, t]) => `<button class="btn" data-v="${v}" aria-pressed="false">${t}</button>`).join('')}</div></div>`).join('');
$('#r1grid').addEventListener('click', guard((e) => {
  const b = e.target.closest('.btn'); if (!b) return;
  const k = b.closest('.r1row').dataset.k;
  REC.r1[k] = b.dataset.v; REC.r1Bad = REC.r1Bad.filter((x) => x !== k);
  sfx.chip(); renderRec1(); mark();
}));
$('#btnRec1').addEventListener('click', guard(() => {
  const msg = $('#r1msg');
  const placed = placedCount();
  if (placed < 6) { msg.textContent = '먼저 나침반 6개를 모두 자리에 놓아요.'; sfx.no(); return; }
  if (!(I() > 0)) { msg.textContent = '스위치를 닫아 전류가 흐를 때 바늘을 보고 확인해요.'; sfx.no(); return; }
  const blank = M.SLOTS.filter((s) => !REC.r1[s.id]);
  if (blank.length) { msg.textContent = `빈 칸이 ${blank.length}개 있어요.`; sfx.no(); return; }
  REC.r1Tries++;
  REC.r1Bad = M.SLOTS.filter((s) => REC.r1[s.id] !== M.needle(s.x, s.y, I(), app.s).side).map((s) => s.id);
  if (!REC.r1Bad.length) { REC.r1Ok = true; msg.textContent = '모두 맞아요! 나침반마다 N극이 가리키는 쪽이 그 자리의 자기장 방향이에요.'; sfx.ok(); }
  else { msg.textContent = `다시 볼 칸이 ${REC.r1Bad.length}개 있어요. 빨간 N극을 다시 살펴봐요.`; sfx.no(); }
  renderRec1(); mark();
  $$('.r1row.bad').forEach((r) => { r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); });
}));
function renderRec1() {
  $$('.r1row').forEach((row) => {
    const k = row.dataset.k;
    row.querySelectorAll('.btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === REC.r1[k])));
    row.classList.toggle('bad', REC.r1Bad.includes(k));
  });
}

/* ═════════════ ② 예측·오른손 ═════════════ */
$('#predChips').addEventListener('click', guard((e) => {
  const b = e.target.closest('.btn'); if (!b) return;
  if (!REC.swap2) { $('#predNote').textContent = '먼저 위의 [전선 바꿔 꽂기]로 전선을 바꿔요.'; sfx.no(); return; }
  if (app.on) { $('#predNote').textContent = '스위치를 연 채로, 닫기 전에 먼저 생각해서 골라요.'; sfx.no(); return; }
  REC.pred = b.dataset.v; REC.predS = app.s; REC.predOk = '';
  sfx.chip(); renderPred(); mark();
}));
function judgeOn2() {
  if (app.tab !== '2' || !REC.pred || !(I() > 0) || app.s !== REC.predS || REC.predOk !== '') return;
  REC.predOk = REC.pred === insideSide(app.s);
  REC.predOk ? sfx.ok() : sfx.no();
  renderPred();
}
function renderPred() {
  $$('#predChips .btn').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.v === REC.pred));
    b.classList.toggle('res-ok', REC.predOk === true && b.dataset.v === REC.pred);
    b.classList.toggle('res-no', REC.predOk === false && b.dataset.v === REC.pred);
  });
  $('#predNote').textContent = !REC.swap2 ? '먼저 전선을 바꿔 꽂아요.'
    : !REC.pred ? '스위치를 닫기 전에 골라요. 탐색 나침반을 코일 속에 넣어 두면 확인하기 좋아요.'
      : REC.predOk === '' ? '예측했어요. 이제 스위치를 닫고 나침반 6개를 아까와 비교해요.'
        : REC.predOk ? '예측과 같아요! 전류의 방향을 바꾸면 바늘은 어떻게 되었나요?' : '예측과 달라요. 바늘이 실제로 어느 쪽을 가리키는지 살펴봐요.';
}
const HAND_SVG = `<svg viewBox="0 0 200 96" aria-hidden="true">
  <g class="hg">
    <rect x="14" y="38" width="172" height="22" rx="11" fill="#e9c9a8"/>
    ${[30, 48, 66, 134, 152, 170].map((x) => `<rect x="${x - 4}" y="30" width="8" height="38" rx="4" fill="#c97a3c"/>`).join('')}
    <path d="M66 49 h-46" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/><path d="M12 49 l12 -8 v16z" fill="#16a34a"/>
    <rect x="54" y="42" width="40" height="14" rx="7" fill="#f2c9a0" stroke="#b9855a" stroke-width="1.5"/>
    <rect x="84" y="16" width="44" height="66" rx="14" fill="#f2c9a0" stroke="#b9855a" stroke-width="1.5"/>
    ${[90, 100, 110, 120].map((x) => `<rect x="${x - 4}" y="12" width="9" height="58" rx="4.5" fill="#f6d4b0" stroke="#b9855a" stroke-width="1.2"/><ellipse cx="${x + 0.5}" cy="17" rx="3" ry="3.5" fill="#fbe7d3"/>`).join('')}
    <path d="M142 74 C152 60, 152 34, 142 20" fill="none" stroke="#e02424" stroke-width="4" stroke-linecap="round"/><path d="M142 12 l-6 12 h12z" fill="#e02424"/>
  </g></svg>`;
$$('.hcard').forEach((b) => {
  b.innerHTML = `${HAND_SVG}<span class="hl">${b.dataset.v === 'thumbL' ? '엄지 ← 왼쪽' : '엄지 → 오른쪽'}</span>`;
  if (b.dataset.v === 'thumbR') b.querySelector('.hg').setAttribute('transform', 'rotate(180 100 48)');
});
$('#hands').addEventListener('click', guard((e) => {
  const b = e.target.closest('.hcard'); if (!b) return;
  REC.hand = b.dataset.v;
  const ok = REC.hand === (insideSide(app.s) === '←' ? 'thumbL' : 'thumbR');
  if (ok) { REC.handOk = true; sfx.ok(); } else sfx.no();
  $('#handNote').textContent = ok ? '맞아요! 오른손 네 손가락을 전류의 방향으로 감아쥐면 엄지가 코일 속 자기장 방향을 가리켜요. 탐색 나침반으로도 확인해 봐요.'
    : '다시 봐요. 손 위 빨간 화살표(네 손가락)가 코일 위 빨간 화살표(전류)와 같은 쪽인가요?';
  renderHands(); mark();
}));
function renderHands() { $$('.hcard').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === REC.hand))); }
function renderWire() {
  const sw = app.s === -1;
  $('#wireTag').textContent = sw ? '바꿔 꽂음' : '기본 연결';
  $('#wireRed').textContent = `빨간 전선: ${sw ? '(−)단자' : '(+)단자'} → 코일 오른쪽 끝`;
  $('#wireBlk').textContent = `검은 전선: ${sw ? '(+)단자' : '(−)단자'} → 스위치 → 코일 왼쪽 끝`;
}

/* ═════════════ ③ 전류 세기 기록표 ═════════════ */
const ROWS3 = [2, 6, 10];
function renderT3() {
  $('#t3 tbody').innerHTML = ROWS3.map((v) => {
    const r = REC.t3[v], cur = app.V === v;
    return `<tr class="${cur ? 'cur' : ''}"><th>${v} V</th><td>${r ? r.I.toFixed(2) + ' A' : '—'}</td><td>${r ? r.deg + '°' : '—'}</td><td>${r ? (r.side === '←' ? '← 왼쪽' : r.side === '→' ? '→ 오른쪽' : '그대로') : '—'}</td></tr>`;
  }).join('');
  $$('.vq').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === app.V)));
}
$('#btnRec3').addEventListener('click', guard(() => {
  const msg = $('#t3msg');
  const rc = scene.comps.find((c) => c.slot === 1);
  const no = (t) => { msg.textContent = t; sfx.no(); };
  if (!rc) return no('오른쪽 끝에 나침반을 놓아요.');
  if (!ROWS3.includes(app.V)) return no('2 V, 6 V, 10 V 중 하나로 맞춰요.');
  if (!(I() > 0)) return no('스위치를 닫아요.');
  if (Math.abs(rc.w) > 0.08) return no('바늘이 멈출 때까지 잠깐 기다려요.');
  const filled = ROWS3.filter((v) => REC.t3[v]);
  if (filled.length && REC.t3s && REC.t3s !== app.s && !(filled.length === 1 && REC.t3[app.V])) return no('앞에서 기록할 때와 전선 연결이 달라요. 같은 연결로 기록해요.');
  const n = M.needle(9, 0, I(), app.s);
  REC.t3[app.V] = { V: app.V, I: I(), deg: n.deg, side: n.side }; REC.t3s = app.s;
  msg.textContent = `${app.V} V 줄에 기록했어요.`;
  sound.record(); renderT3(); renderTrend(); mark();
}));
const rowsDone = () => ROWS3.every((v) => REC.t3[v]);
const TREND_TEST = {   // 기록표 값으로 각 칩이 기록과 맞는지 판단(정답을 따로 적지 않고 기록을 비교)
  more: (r) => r[0].side === r[1].side && r[1].side === r[2].side && r[0].deg < r[1].deg && r[1].deg < r[2].deg,
  flip: (r) => r[0].side !== r[1].side || r[1].side !== r[2].side,
  less: (r) => r[0].deg > r[1].deg && r[1].deg > r[2].deg,
};
$('#trendChips').addEventListener('click', guard((e) => {
  const b = e.target.closest('.btn'); if (!b) return;
  REC.trend = b.dataset.v; REC.trendOk = ''; sfx.chip(); renderTrend(); mark();
}));
$('#btnTrend').addEventListener('click', guard(() => {
  const note = $('#trendNote');
  if (!rowsDone()) { note.textContent = '기록표 3줄을 먼저 채워요.'; sfx.no(); return; }
  if (!REC.trend) { note.textContent = '결론을 하나 골라요.'; sfx.no(); return; }
  const rows = ROWS3.map((v) => REC.t3[v]);
  REC.trendOk = TREND_TEST[REC.trend](rows);
  REC.trendOk ? sfx.ok() : sfx.no();
  renderTrend(); mark();
}));
function renderTrend() {
  $$('#trendChips .btn').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.v === REC.trend));
    b.classList.toggle('res-ok', REC.trendOk === true && b.dataset.v === REC.trend);
  });
  $('#trendNote').textContent = !rowsDone() ? '기록표 3줄을 채운 뒤 골라요.'
    : REC.trendOk === true ? '맞아요! 전류가 셀수록 코일 주위 자기장이 세져요.'
      : REC.trendOk === false ? '기록표의 기운 쪽과 각도를 다시 비교해 봐요.' : '기록표를 보고 골라 [확인]을 눌러요.';
}

/* ═════════════ 말풍선(장면 안) ═════════════ */
let bubbleUntil = 0, bubbleText = '';
function bubble(t, ms = 2600) { bubbleText = t; bubbleUntil = performance.now() + ms; renderBubble(); }
function renderBubble() {
  const el = $('#bubble');
  let t = performance.now() < bubbleUntil ? bubbleText : '';
  if (!t && app.hot && I() > 0) t = '🔥 코일이 뜨거워져요. 관찰했으면 스위치를 열어요!';
  if (!t && app.paused) t = '⏸ 일시정지 중 — 바늘과 전류 화살표가 멈춰 있어요';
  if (!t && app.tab !== '4' && placedCount() === 0) t = '👆 나침반 통의 나침반을 끌어 판 위 점선 동그라미에 놓아요';
  if (!t && app.tab === '4' && !app.core) t = '👆 철심을 눌러 코일 속에 넣어요';
  el.hidden = !t;
  el.classList.toggle('hot', !!(app.hot && I() > 0 && t.startsWith('🔥')));
  if (el.textContent !== t) el.textContent = t;
}

/* ═════════════ 화면 갱신 ═════════════ */
const placedCount = () => scene.comps.filter((c) => c.slot != null).length;
function probeInfo() {
  const p = scene.probe;
  if (!p.onPlate) return { where: '통', deg: '', side: '·' };
  const n = M.needle(p.x, p.y, I(), app.s);
  return { where: M.whereOf(p.x, p.y), deg: n.deg, side: n.side };
}
function renderCtrl() {
  volt.value = String(app.V); paintRange(volt);
  $('#voltOut').textContent = `${app.V} V`;
  const bs = $('#btnSwitch');
  bs.setAttribute('aria-pressed', String(app.on));
  bs.textContent = app.on ? '🔌 스위치 열기' : '🔌 스위치 닫기';
  $('#btnSwap').classList.toggle('dim', app.on);
  $('#btnSwap2').classList.toggle('dim', app.on);
  $$('[data-hide4]').forEach((el) => { el.hidden = app.tab === '4'; });
  $$('[data-only4]').forEach((el) => { el.hidden = app.tab !== '4'; });
}
function renderProbe() {
  const p = probeInfo(), el = $('#probeLine');
  if (p.where === '통') el.textContent = '통 안에 있어요 — 판 위 어디든, 코일 속에도 넣을 수 있어요';
  else if (!(I() > 0)) el.textContent = `${p.where} · 전류가 흐르지 않아 북쪽을 가리켜요`;
  else el.textContent = `${p.where} · 북쪽에서 ${p.deg}° 기욺${p.side === '·' ? '' : `, ${p.side === '←' ? '왼쪽' : '오른쪽'}으로`}`;
}
function renderClipCard() {
  $('#clipNum').textContent = LOG.clips;
  $('#clipNote').textContent = !app.core ? '철심을 코일 속에 넣고 스위치를 닫아 봐요.'
    : !app.on ? (LOG.dropped ? '스위치를 열었더니 클립이 어떻게 되었나요?' : '스위치를 닫아 봐요.')
      : `전압 ${app.V} V · 전류 ${I().toFixed(2)} A — 전압을 바꿔 보며 클립 수를 비교해요.`;
}
function renderAll() {
  renderCtrl(); renderWire(); renderProbe(); renderClipCard(); renderT3(); renderBubble(); renderSteps();
  scene.dirty = true;
}

/* ═════════════ SimBridge 상태 (0.15초 단위로 모아 보냄) ═════════════ */
let dirty = true;
function mark() { dirty = true; }
function needlesStr() {
  return M.SLOTS.map((s, k) => {
    const has = scene.comps.some((c) => c.slot === k);
    return `${s.id}:${has && I() > 0 ? M.needle(s.x, s.y, I(), app.s).side : '·'}`;
  }).join(',');
}
function bridgeState() {
  const p = probeInfo(), rc = scene.comps.some((c) => c.slot === 1);
  return {
    tab: app.tab, placed: placedCount(), switchOn: app.on, voltage: app.V, current: +I().toFixed(2),
    wiring: app.s === 1 ? 'normal' : 'swapped', needles: needlesStr(),
    rightEndDeg: rc ? M.needle(9, 0, I(), app.s).deg : '',
    probeWhere: p.where, probeDeg: p.deg, probeSide: p.side, fieldLines: app.lines,
    rec1: M.SLOTS.map((s) => `${s.id}:${REC.r1[s.id] || '-'}`).join(','), rec1Ok: REC.r1Ok, rec1Tries: REC.r1Tries,
    prediction: REC.pred, predictionOk: REC.predOk, handPick: REC.hand,
    table3: ROWS3.map((v) => { const r = REC.t3[v]; return r ? `${v}V:${r.I.toFixed(2)}A:${r.deg}°${r.side}` : '-'; }).join('|'),
    trendPick: REC.trend, trendOk: REC.trendOk,
    ironCore: app.core, clips: LOG.clips, maxClips: LOG.maxClips, hotWarn: LOG.hotWarn,
    paused: app.paused, quality: app.quality,
  };
}
function flush() {
  dirty = false;
  if (app.tab === '2' && REC.s2start != null && app.s !== REC.s2start) REC.swap2 = true;
  if (!app.locked) SimBridge.setState(bridgeState());
  checkMissions();
  renderProbe(); renderBubble();
  guide && guide.refresh();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 150);

/* ═════════════ 탭·공통 단추 ═════════════ */
function setTab(t, quiet = false) {
  if (t === app.tab && !quiet) return;
  const was = app.tab;
  app.tab = t;
  $$('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('#panel > .card[data-tabs]').forEach((c) => { c.hidden = !c.dataset.tabs.includes(t); });
  if (t === '2' && !MDONE.has('swap') && !REC.swap2) REC.s2start = app.s;
  if (t === '4' || was === '4') { LOG.clips = clipTarget(); LOG.maxClips = Math.max(LOG.maxClips, LOG.clips); scene.snapClips(LOG.clips); }
  if (!quiet) sfx.tab();
  bubbleUntil = 0;
  document.body.dataset.tab = t;
  renderAll(); renderPred(); renderTrend();
  requestAnimationFrame(() => scene.resize());
  mark();
}
$$('.tab').forEach((b) => b.addEventListener('click', guard(() => {
  if (b.dataset.tab !== app.tab) { setTab(b.dataset.tab); return; }
  sound.soft(); const c = $('#stepsCard'); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');   // 지금 탭: 실험 순서 카드 반짝
})));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생 (스페이스바)' : '일시정지 (스페이스바)';
  syncHum(); scene.dirty = true; renderBubble(); mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); }));
function setQuality(q) {
  app.quality = q;
  const b = $('#btnQuality');
  b.title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  b.setAttribute('aria-pressed', String(q === 'low'));
  b.textContent = q === 'high' ? '✨' : '▫';
  scene.resize(); mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (더 가볍게)', 1800); }));
const btnMute = $('#btnMute');
const syncMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.title = sound.muted ? '소리 켜기' : '소리 끄기'; };
btnMute.addEventListener('click', () => { sound.toggleMute(); syncMute(); syncHum(); sound.click(); });
syncMute();
function resetOps() {
  // 지금 조작 상태만 처음으로: 스위치 열기, 전압 4 V, 기본 연결, 탐색 나침반 통으로, 철심 빼기 (기록표·미션은 그대로)
  const before = LOG.clips;
  app.on = false; app.hot = false; app.V = M.V0; app.s = 1; scene.swapAnim = null;
  scene.probe.onPlate = false; setCore(false);
  updateClips(before);
  syncHum();
}
$('#btnReset').addEventListener('click', guard(() => {
  resetOps(); sfx.reset(); renderAll(); renderPred();
  toast('스위치·전압·전선·탐색 나침반·철심을 처음으로 돌렸어요 (기록표·미션은 그대로예요)', 2600); mark();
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
    app.locked = true; scene.drag = null; closeMissions(); closeRestart(); volt.disabled = true;
  } else { app.locked = false; save.paused = false; volt.disabled = false; }
  syncHum(); mark();
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: '1', name: '① 나침반 관찰' },
  { tab: '2', name: '② 전류 방향 바꾸기' },
  { tab: '3', name: '③ 전류 세기 키우기' },
  { tab: '4', name: '④ 전자석 만들기' },
];
const MISSIONS = [
  { id: 'place', label: '나침반', tab: '1', text: '나침반 6개를 코일 둘레 자리에 놓기', ok: () => placedCount() === 6 },
  { id: 'on1', label: '닫기', tab: '1', text: '스위치를 닫아 나침반 바늘 관찰하기', ok: () => placedCount() === 6 && app.on && I() > 0 },
  { id: 'rec1', label: '기록', tab: '1', text: '나침반 6개의 N극이 기운 쪽을 기록표에 적고 확인하기', ok: () => REC.r1Ok },
  { id: 'probe', label: '코일속', tab: '1', text: '탐색 나침반을 코일 속에 넣어 보기', ok: () => I() > 0 && probeInfo().where === '코일 속' },
  { id: 'lines', label: '자기력선', tab: '1', text: '자기력선을 켜서 막대자석과 비교하기', ok: () => I() > 0 && app.lines && app.tab !== '4' },
  { id: 'swap', label: '바꿔꽂기', tab: '2', text: '(+)단자와 (−)단자의 전선을 바꿔 꽂기', ok: () => REC.swap2 },
  { id: 'predict', label: '예측', tab: '2', text: '스위치를 닫기 전에 코일 속 나침반 N극 방향 예측하기', ok: () => !!REC.pred },
  { id: 'on2', label: '확인', tab: '2', text: '스위치를 닫아 바늘이 어떻게 바뀌는지 확인하기', ok: () => REC.predOk !== '' },
  { id: 'hand', label: '오른손', tab: '2', text: '오른손 도우미에서 지금 전류에 맞는 손 고르기', ok: () => REC.handOk },
  { id: 'rows', label: '세기기록', tab: '3', text: '2 V, 6 V, 10 V에서 스위치를 닫고 기운 각도 기록하기', ok: () => rowsDone() },
  { id: 'trend', label: '결론', tab: '3', text: '전류가 셀수록 바늘이 어떻게 되는지 고르기', ok: () => REC.trendOk === true },
  { id: 'clip', label: '전자석', tab: '4', text: '철심을 넣고 스위치를 닫아 철 클립 붙이기', ok: () => LOG.clips >= 1 },
  { id: 'more', label: '더많이', tab: '4', text: '전압을 높여 클립을 8개 이상 붙이기', ok: () => LOG.clips >= 8 },
  { id: 'drop', label: '떼기', tab: '4', text: '스위치를 열어 클립이 어떻게 되는지 보기', ok: () => LOG.dropped },
];
/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js). 정답·결과는 말하지 않음 */
const P = (n) => () => scene.point(n);
const pausedHint = () => (app.paused ? { target: '#btnPlay', action: 'click', text: '일시정지 중이에요. <b>재생</b>을 눌러요.' } : null);
const swHint = (text) => ({ target: '#scene', point: P('switch'), action: 'click', text });
const voltHint = (text = '전원 장치 <b>전압</b>을 올려요') => ({ target: '#volt', action: 'slide', text });
const placeHint = () => ({ target: '#scene', point: P('tray'), action: 'drag', toPoint: P('slot'), text: '나침반을 끌어 <b>점선 동그라미</b>에 놓아요. 6곳 모두!' });
const needCurrent = (text) => (app.V === 0 ? voltHint() : !app.on ? swHint(text) : null);
const HINTS = {
  place: () => placeHint(),
  on1: () => (placedCount() < 6 ? placeHint() : needCurrent('<b>스위치</b>를 눌러 닫고 바늘을 지켜봐요') || pausedHint() || { target: '#scene', point: P('coil'), action: 'look', text: '나침반 바늘이 어떻게 움직이는지 지켜봐요' }),
  rec1: () => {
    if (placedCount() < 6) return placeHint();
    const nc = needCurrent('바늘을 보려면 <b>전류가 흘러야</b> 해요. 스위치를 닫아요'); if (nc) return nc;
    const blank = M.SLOTS.find((s) => !REC.r1[s.id]);
    if (blank) return { target: `.r1row[data-k="${blank.id}"] .seg`, action: 'click', text: `무대의 <b>${blank.name}</b> 나침반에서 빨간 N극이 어느 쪽으로 기울었는지 골라요` };
    return { target: '#btnRec1', action: 'click', text: '다 골랐으면 <b>확인</b>을 눌러요' };
  },
  probe: () => {
    if (probeInfo().where === '코일 속') return needCurrent('스위치를 닫아 <b>코일 속</b> 나침반을 봐요') || { target: '#scene', point: P('probe'), action: 'look', text: '코일 속 바늘을 지켜봐요' };
    return { target: '#scene', point: P('probe'), action: 'drag', toPoint: P('coil'), text: '노란 테 나침반을 코일 고리 <b>안쪽</b>으로 넣어 봐요' };
  },
  lines: () => needCurrent('스위치를 닫아 <b>전류</b>가 흐르게 해요') || { target: '#btnLines', action: 'click', text: '<b>자기력선</b>을 켜고 나침반 바늘과 겹쳐 봐요' },
  swap: () => (app.on ? swHint('전선을 바꾸기 전에 <b>스위치를 먼저 열어요</b>') : { target: '#btnSwap2', action: 'click', text: '두 전선의 자리를 <b>서로 바꿔요</b>' }),
  predict: () => (app.on ? swHint('먼저 <b>스위치를 열어요</b>') : { target: '#predChips', action: 'click', text: '닫기 전에 <b>먼저 생각해서</b> 골라요' }),
  on2: () => (app.V === 0 ? voltHint() : swHint('<b>스위치</b>를 닫고 나침반 6개를 아까와 비교해요')),
  hand: () => ({ target: '#hands', action: 'click', text: '네 손가락을 코일의 <b>전류 화살표 방향</b>으로 감아쥔 손을 골라요' }),
  rows: () => {
    if (!scene.comps.some((c) => c.slot === 1)) return { target: '#scene', point: P('trayR'), action: 'drag', toPoint: P('slotR'), text: '나침반을 <b>오른쪽 끝</b> 자리에 놓아요' };
    const v = ROWS3.find((x) => !REC.t3[x]);
    if (v != null && app.V !== v) return { target: `.vq[data-v="${v}"]`, action: 'click', text: `<b>${v} V</b> 단추를 눌러요` };
    if (!app.on) return swHint('<b>스위치</b>를 닫아요');
    return { target: '#btnRec3', action: 'click', text: '바늘이 멈추면 <b>기록</b>해요' };
  },
  trend: () => {
    if (!rowsDone()) return HINTS.rows();
    if (!REC.trend || REC.trendOk === false) return { target: '#trendChips', action: 'click', text: '기록표의 각도를 <b>위에서 아래로</b> 비교해 보고 골라요' };
    return { target: '#btnTrend', action: 'click', text: '<b>확인</b>을 눌러요' };
  },
  clip: () => (!app.core ? { target: '#btnCore2', action: 'click', text: '코일 속에 <b>철심</b>을 넣어요' } : needCurrent('<b>스위치</b>를 닫아요') || voltHint()),
  more: () => (!app.core ? { target: '#btnCore2', action: 'click', text: '코일 속에 <b>철심</b>을 넣어요' } : !app.on ? swHint('<b>스위치</b>를 닫아요') : voltHint('전류를 세게 하면 어떻게 될까요? <b>전압</b>을 바꿔 봐요')),
  drop: () => (LOG.clips === 0 ? HINTS.clip() : swHint('<b>스위치</b>를 열고 클립을 지켜봐요')),
};
MISSIONS.forEach((m) => { m.hint = () => (['on1', 'probe', 'rows'].includes(m.id) && pausedHint()) || HINTS[m.id](); });
const MIDS = new Set(MISSIONS.map((m) => m.id));
const TABNUM = { 1: '①', 2: '②', 3: '③', 4: '④' };
const MDONE = new Set();
const groupDone = (g) => MISSIONS.filter((m) => m.tab === g.tab).every((m) => MDONE.has(m.id));
let missionKey = '';
function progressExtra() {
  return {
    대미션: GROUPS.map((g) => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
    연결: app.s === 1 ? '기본' : '바꿈', 전압: `${app.V} V`, 클립: LOG.maxClips,
  };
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
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 4개·소미션 ${n}개`, 4200); sfx.big(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.big(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3600); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
let guide = null;
function renderSteps() {
  const ms = MISSIONS.filter((m) => m.tab === app.tab);
  $('#stepsTitle').textContent = app.tab === '4' ? '활동 순서' : '실험 순서';
  $('#stepsSum').textContent = `${ms.filter((m) => MDONE.has(m.id)).length}/${ms.length}`;
  let nowSet = false;
  const html = ms.map((m) => {
    const d = MDONE.has(m.id), now = !d && !nowSet; if (now) nowSet = true;
    return `<li class="${d ? 'done' : ''}${now ? ' now' : ''}">${m.text}</li>`;
  }).join('');
  const el = $('#stepList'); if (el.innerHTML !== html) el.innerHTML = html;
}
function renderMissions() {
  guide && guide.refresh(); renderSteps();
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  $$('.tab').forEach((b) => { const g = GROUPS.find((x) => x.tab === b.dataset.tab), d = g && groupDone(g); b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : ''; });
  const next = guide ? guide.next() : MISSIONS.find((m) => !MDONE.has(m.id));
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

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-2-7-3-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return {
    tab: app.tab, quality: app.quality, missions: [...MDONE],
    slots: scene.comps.map((c) => c.slot), probe: scene.probe.onPlate ? [+scene.probe.x.toFixed(2), +scene.probe.y.toFixed(2)] : null,
    V: app.V, s: app.s, lines: app.lines, core: app.core,
    rec: { r1: REC.r1, r1Ok: REC.r1Ok, r1Tries: REC.r1Tries, pred: REC.pred, predS: REC.predS, predOk: REC.predOk, s2start: REC.s2start, swap2: REC.swap2, hand: REC.hand, handOk: REC.handOk, t3: REC.t3, t3s: REC.t3s, trend: REC.trend, trendOk: REC.trendOk },
    log: { maxClips: LOG.maxClips, dropped: LOG.dropped, hotWarn: LOG.hotWarn },
  };
}
const num = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : d);
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach((id) => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (d.keepMissions) return d;
    if (Array.isArray(d.slots)) {
      const used = new Set();
      d.slots.slice(0, 6).forEach((k, i) => { if (Number.isInteger(k) && k >= 0 && k < 6 && !used.has(k)) { used.add(k); scene.comps[i].slot = k; } });
    }
    if (Array.isArray(d.probe)) { const p = M.settleProbe(num(d.probe[0], -14, 14, 0), num(d.probe[1], -9, 9, 0)); Object.assign(scene.probe, { onPlate: true, x: p.x, y: p.y }); }
    app.V = Math.round(num(d.V, 0, M.VMAX, M.V0)); app.s = d.s === -1 ? -1 : 1;
    if (d.lines) setLines(true);
    if (d.core) setCore(true);
    const r = d.rec || {};
    const side = (v) => (['←', '→', '·'].includes(v) ? v : '');
    if (r.r1) M.SLOTS.forEach((s) => { REC.r1[s.id] = side(r.r1[s.id]); });
    REC.r1Ok = !!r.r1Ok; REC.r1Tries = Math.round(num(r.r1Tries, 0, 1e5, 0));
    REC.pred = ['←', '→'].includes(r.pred) ? r.pred : ''; REC.predS = r.predS === -1 ? -1 : r.predS === 1 ? 1 : 0;
    REC.predOk = typeof r.predOk === 'boolean' ? r.predOk : '';
    REC.s2start = r.s2start === -1 || r.s2start === 1 ? r.s2start : null; REC.swap2 = !!r.swap2;
    REC.hand = ['thumbL', 'thumbR'].includes(r.hand) ? r.hand : ''; REC.handOk = !!r.handOk;
    if (r.t3) ROWS3.forEach((v) => { const x = r.t3[v]; REC.t3[v] = x && Number.isFinite(+x.deg) ? { V: v, I: v / M.RES, deg: Math.round(num(x.deg, 0, 180, 0)), side: side(x.side) || '·' } : null; });
    REC.t3s = r.t3s === -1 || r.t3s === 1 ? r.t3s : 0;
    REC.trend = ['more', 'flip', 'less'].includes(r.trend) ? r.trend : ''; REC.trendOk = typeof r.trendOk === 'boolean' ? r.trendOk : '';
    const l = d.log || {};
    LOG.maxClips = Math.round(num(l.maxClips, 0, M.CLIP_MAX, 0)); LOG.dropped = !!l.dropped; LOG.hotWarn = Math.round(num(l.hotWarn, 0, 1e5, 0));
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
// [처음부터]: 고르기 — 실험만 처음으로(미션 기록 유지) / 미션 기록까지 모두 지우기
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard((e) => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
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
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const run = !app.paused && !app.locked;
  if (run && app.on && I() > 0) {
    LOG.onFor += dt;
    if (!app.hot && LOG.onFor >= 15) { app.hot = true; LOG.hotWarn++; sfx.hiss(); renderBubble(); scene.dirty = true; mark(); }
  }
  scene.frame(dt, run);
  if (bubbleUntil && now > bubbleUntil) { bubbleUntil = 0; renderBubble(); }
  requestAnimationFrame(frame);
}
new ResizeObserver(() => scene.resize()).observe($('#sceneCard'));
window.addEventListener('pointerdown', () => setTimeout(syncHum, 50), { once: true });

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
LOG.clips = 0;
// 바늘은 처음부터 지금 상태 방향으로 (스위치는 늘 열림 → 북쪽)
setTab(restored && ['1', '2', '3', '4'].includes(restored.tab) ? restored.tab : '1', true);
renderRec1(); renderPred(); renderHands(); renderT3(); renderTrend(); renderAll();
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

// 콘솔 검산용 (모형 상태만)
window.__sim = { app, REC, LOG, scene, MDONE, M, I, setTab, setVoltage, setSwitch, doSwap, MISSIONS, get guide() { return guide; } };
