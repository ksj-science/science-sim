// 22-2-7-3-02-old 자기장 속에서 코일이 받는 힘 — ① 전기 그네 · ② 전동기 · ③ 스피커·장치 찾기
import { sound } from '../../lib/sound.js';
import { clamp, paintRange, toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { geoSwing, magnetGeom, coilPos, drawSwing, geoMotor, drawMotor, geoSpk, drawSpeaker, DEVICE_SVG } from './draw.js';

const UNIT = '22-2-7-3-02-old';
SimBridge.init(UNIT);
const DEG = Math.PI / 180, TAU = Math.PI * 2;

/* ═════════════ 모형 (설계서 '화면에 나오는 모든 수치' 그대로, 모두 비교용 모형값) ═════════════ */
const D_MIN = 2, D_MAX = 10, NEAR = 4;          // ① 간격 d (cm), 0.5 cm 단위 / '가까이' = 4.0 cm 이하
const r1 = v => Math.sign(v) * Math.round(Math.abs(v) * 10 + 1e-9) / 10;   // 소수 첫째 자리(0.05는 올림)
const f1 = v => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(1);
const snapHalf = v => Math.round(v * 2) / 2;
/** ① 코일이 움직인 거리 x (cm) = 0.4 × I × M × (3 ÷ (d + 1))² */
const swingX = (I, M, d) => 0.4 * I * M * (3 / (d + 1)) ** 2;
/** ② 각가속도 α = K × I × M × p × sin θ − ω ÷ τ (K: 평균 회전 속도 ≈ 50 × I × M 회/분이 되도록 고른 값) */
const K_MOTOR = 13.85, TAU_M = 0.6, START_TH = 50 * DEG;
/** ③ 진동판 변위 크기 A (mm), 소리 신호 진동수 (Hz) — 화면은 100배 느리게 */
const SPK_A = { weak: 0.5, strong: 1.0 }, SPK_VOL = { weak: 0.04, strong: 0.10 };

/* ═════════════ 상태 ═════════════ */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const app = { tab: '1', paused: false, quality: 'high', locked: false, wasPaused: false };
const freshSwing = () => ({ on: false, I: 1.0, M: 1, pole: 'N', swapped: false, d: 8.0, arrows: false, poleView: false });
const freshMotor = () => ({ on: false, I: 1, M: 1, swapped: false, comm: true, slow: false, theta: START_TH, omega: 0, cum: 0, flips: 0, maxRpm: 0 });
const freshSpk = () => ({ level: 'weak', signal: false, freq: 200, poleView: false, pushedA: false, pushedB: false, sigTime: 0, freqChanged: false });
const freshS = () => ({
  swing: freshSwing(),
  rec: ['', '', '', '', ''],
  log: [],
  seen: { off: false, pN: false, pS: false, swap: false, both: false, pole: false },
  sub: 'rec',
  motor: freshMotor(),
  mf: { mOn: false, slow: false, rev: false, noC: false, fast: false },
  spk: freshSpk(),
  sort: { placed: {}, tries: 0, ok: false, result: {} },
  introClosed: false,
});
let S = freshS();
/* 화면 움직임(저장 안 함) */
const V = {
  X: 0, Xv: 0, settled: true, lastDir: 0, swayAt: 0,
  flip: null, swapK: 0,
  magDrag: null, hoverMag: false, tag: null, warnAt: 0, logFresh: false,
  // 전동기
  mt: 0, buf: [], rpm: 0, lastPA: 0, flashUntil: 0, accOn: 0, accSlow: 0, accRev: 0, noCMoved: false, noCStill: 0, fastT: 0, coilDrag: false, hoverCoil: false,
  // 스피커
  hold: 0, holdT: 0, y: 0, yv: 0, phase: 0, st: 0, hist: [],
};

function swingNow() {
  const w = S.swing, P = w.swapped ? 'S' : 'N';           // 처음 연결이면 코일의 자석 쪽 끝이 N극(감은 방향을 정해 둠)
  const sign = P !== w.pole ? 1 : -1;                     // 다르면 끌림(+), 같으면 밀림(−)
  const xMag = w.on ? r1(swingX(w.I, w.M, w.d)) : 0;
  const xt = xMag === 0 ? 0 : sign * xMag;
  return { on: w.on, I: w.on ? w.I : 0, M: w.M, d: w.d, P, Q: w.pole, sign, xMag, xt, dir: xt > 0 ? '끌림' : xt < 0 ? '밀림' : '없음' };
}
/** ② 끝 A의 극: +1 = S극(회전력 +sinθ), −1 = N극 */
function motorPA() {
  const m = S.motor;
  if (m.comm) return (Math.sin(m.theta) >= 0 ? 1 : -1) * (m.swapped ? -1 : 1);
  return m.swapped ? 1 : -1;
}
const motorDrive = () => { const m = S.motor; return m.on ? K_MOTOR * m.I * m.M * motorPA() * Math.sin(m.theta) : 0; };
const spkCur = () => (S.spk.signal ? (Math.sin(V.phase) >= 0 ? 1 : -1) : V.hold);

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  power(on) { tone({ freq: 2200, freq2: 1400, type: 'square', dur: 0.03, vol: 0.07 }); if (on) tone({ freq: 100, type: 'sawtooth', dur: 0.2, vol: 0.035, delay: 0.03 }); },
  clip() { [0, 0.12].forEach(d => { noise({ dur: 0.03, from: 4200, to: 2600, vol: 0.12 }); tone({ freq: 1700, freq2: 1100, type: 'square', dur: 0.025, vol: 0.05, delay: d }); }); },
  grab() { tone({ freq: 700, freq2: 820, type: 'sine', dur: 0.06, vol: 0.1 }); },
  release() { tone({ freq: 820, freq2: 640, type: 'sine', dur: 0.07, vol: 0.1 }); },
  flip() { noise({ dur: 0.22, from: 500, to: 2400, vol: 0.1 }); },
  limit() { tone({ freq: 200, type: 'sine', dur: 0.22, vol: 0.14 }); },
  attract() { [520, 780].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.14, vol: 0.11, delay: i * 0.09 })); },
  repel() { [780, 520].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.14, vol: 0.11, delay: i * 0.09 })); },
  jingle() { noise({ dur: 0.18, from: 5000, to: 7000, vol: 0.025 }); },
  ring() { tone({ freq: 1500, freq2: 1100, type: 'triangle', dur: 0.05, vol: 0.14 }); },
  thump(d) { tone({ freq: d > 0 ? 150 : 105, freq2: d > 0 ? 80 : 60, type: 'sine', dur: 0.16, vol: 0.3 }); },
  place() { tone({ freq: 1500, freq2: 900, type: 'triangle', dur: 0.05, vol: 0.16 }); noise({ dur: 0.04, from: 3000, to: 1800, vol: 0.06 }); },
  right() { [784, 1175].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.28, vol: 0.13, delay: i * 0.1 })); },
  wrong() { tone({ freq: 240, freq2: 200, type: 'triangle', dur: 0.32, vol: 0.16 }); },
  mission() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.32, vol: 0.12, delay: i * 0.08 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.42, vol: 0.13, delay: i * 0.09 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.45 }); },
  tab() { sound.whoosh(); tone({ freq: 740, freq2: 980, type: 'sine', dur: 0.08, vol: 0.06 }); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
};
/* 모터 '윙' (속도 0이면 꺼짐) */
let motorSnd = null;
function motorSound(level) {
  const on = level > 0.01 && app.tab === '2' && !app.paused && !app.locked;
  if (on && !motorSnd && sound.ready) motorSnd = sound.engine(level);
  if (motorSnd) { if (on) motorSnd.set(clamp(level, 0, 1)); else { motorSnd.stop(); motorSnd = null; } }
}
/* 스피커 소리 신호: 실제 사인파 200/400 Hz */
let sig = null;
function signalSound() {
  const want = S.spk.signal && app.tab === '3' && !app.paused && !app.locked && sound.ready;
  if (want && !sig) {
    const ctx = sound.ctx, o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = 'sine'; o.frequency.value = S.spk.freq; gn.gain.value = 0.0001;
    o.connect(gn).connect(sound.master); o.start();
    sig = { o, gn };
  }
  if (sig) {
    const t = sound.ctx.currentTime;
    if (want) {
      sig.o.frequency.setTargetAtTime(S.spk.freq, t, 0.02);
      sig.gn.gain.setTargetAtTime(SPK_VOL[S.spk.level], t, 0.03);
    } else {
      sig.gn.gain.setTargetAtTime(0.0001, t, 0.03); const o = sig.o; setTimeout(() => { try { o.stop(); } catch { /* 이미 멈춤 */ } }, 200); sig = null;
    }
  }
}

/* ═════════════ 캔버스 ═════════════ */
const cv = $('#stage'), g = cv.getContext('2d');
let CW = 0, CH = 0, dpr = 1, needDraw = true;
function resize() {
  const r = $('#stageWrap').getBoundingClientRect();
  dpr = app.quality === 'high' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  CW = Math.max(10, r.width); CH = Math.max(10, r.height);
  cv.width = Math.round(CW * dpr); cv.height = Math.round(CH * dpr);
  needDraw = true;
}
new ResizeObserver(() => { resize(); draw(performance.now()); }).observe($('#stageWrap'));
const GW = () => geoSwing(CW, CH), GM = () => geoMotor(CW, CH), GP = () => geoSpk(CW, CH);
const toView = p => { const r = cv.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; };

function flipState(now) {
  const w = S.swing;
  if (!V.flip) return { shownPole: w.pole, flipK: 1 };
  const p = clamp((now - V.flip.t0) / 450, 0, 1);
  if (p >= 1) { V.flip = null; return { shownPole: w.pole, flipK: 1 }; }
  return { shownPole: p < 0.5 ? V.flip.from : w.pole, flipK: Math.abs(Math.cos(Math.PI * p)) };
}
function draw(now) {
  if (CW < 20) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const hi = app.quality === 'high';
  if (app.tab === '1') {
    const sw = swingNow(), w = S.swing, fs = flipState(now);
    drawSwing(g, GW(), {
      hi, on: w.on, I: w.I, M: w.M, d: w.d, dVis: w.d, pole: w.pole, ...fs, swapped: w.swapped, swapK: V.swapK,
      X: V.X, xt: sw.xt, arrows: w.arrows, poleView: w.poleView, coilPole: sw.P,
      hoverMag: V.hoverMag, dragMag: !!V.magDrag, tag: V.tag && V.tag.until > now ? V.tag : null,
    });
  } else if (app.tab === '2') {
    const m = S.motor;
    drawMotor(g, GM(), {
      hi, on: m.on, I: m.I, M: m.M, swapped: m.swapped, comm: m.comm, slow: m.slow, theta: m.theta, omega: m.omega,
      pA: motorPA(), animT: now / 1000 * (m.slow ? 0.25 : 1), flash: now < V.flashUntil, flashTag: now < V.flashUntil + 500 && m.slow,
      dead: m.on && m.comm && m.omega === 0 && Math.abs(motorDrive()) < 0.3, hoverCoil: V.hoverCoil,
    });
  } else {
    const sp = S.spk;
    drawSpeaker(g, GP(), { hi, y: V.y, cur: spkCur(), signal: sp.signal, poleView: sp.poleView, hist: histAt });
  }
  needDraw = false;
}
function histAt(lag) {
  const h = V.hist; if (!h.length) return V.y;
  const t = V.st - lag * 1.1;
  for (let i = h.length - 1; i >= 0; i--) if (h[i][0] <= t) return h[i][1];
  return 0;
}

/* ═════════════ ① 자석 끌기 (Pointer Events)·② 코일 돌려 놓기 ═════════════ */
const ptr = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function hitMagnet(p) {
  const G = GW(), mg = magnetGeom(G, S.swing.d), padY = Math.max(24, mg.h / 2 + 2.6 * G.s);
  return p.x > mg.tip - 10 && p.x < mg.end + 3 * G.s && Math.abs(p.y - mg.y + 0.6 * G.s) < padY;
}
function hitCoilM(p) { const G = GM(); return Math.hypot(p.x - G.cx, p.y - G.cy) < G.R * 1.05; }
function warnTouch() {
  const now = performance.now(), G = GW(), mg = magnetGeom(G, S.swing.d);
  V.tag = { text: '코일에 닿지 않게!', x: mg.tip, y: mg.y - mg.h / 2 - 2.6 * G.s - 18, until: now + 1500, warn: true };
  if (now - V.warnAt > 600) { sfx.limit(); V.warnAt = now; }
  needDraw = true;
}
function setGap(v, fromUser = true) {
  const w = S.swing;
  if (v < D_MIN - 0.01 && fromUser) warnTouch();
  v = clamp(snapHalf(v), D_MIN, D_MAX);
  if (v === w.d) return;
  w.d = v;
  sound.tick(1 - (v - D_MIN) / (D_MAX - D_MIN));
  syncSliders(); changed();
}
cv.addEventListener('pointerdown', e => {
  if (app.locked) return;
  const p = ptr(e);
  if (app.tab === '1' && hitMagnet(p)) {
    const G = GW(), mg = magnetGeom(G, S.swing.d);
    V.magDrag = { dx: p.x - mg.tip };
    cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); sfx.grab(); needDraw = true;
  } else if (app.tab === '2' && hitCoilM(p)) {
    if (S.motor.on) { toast('전원을 끈 뒤에 코일을 돌려 놓을 수 있어요'); sound.softLow(); return; }
    V.coilDrag = true; cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); sfx.grab(); rotateTo(p);
  }
});
function rotateTo(p) {
  const G = GM(), m = S.motor;
  let a = Math.atan2(p.y - G.cy, p.x - G.cx); if (a < 0) a += TAU;
  m.theta = a; m.omega = 0; V.lastPA = motorPA(); changed();
}
cv.addEventListener('pointermove', e => {
  const p = ptr(e);
  if (V.magDrag) {
    const G = GW(), tip = p.x - V.magDrag.dx;
    setGap((tip - G.coilFace0) / G.s); return;
  }
  if (V.coilDrag) { rotateTo(p); return; }
  const hm = app.tab === '1' && hitMagnet(p), hc = app.tab === '2' && hitCoilM(p) && !S.motor.on;
  if (hm !== V.hoverMag || hc !== V.hoverCoil) { V.hoverMag = hm; V.hoverCoil = hc; needDraw = true; }
  cv.classList.toggle('grab', (hm || hc) && !app.locked);
});
function endDrag() {
  if (V.magDrag) { V.magDrag = null; cv.classList.remove('grabbing'); sfx.release(); needDraw = true; }
  if (V.coilDrag) { V.coilDrag = false; cv.classList.remove('grabbing'); sfx.release(); needDraw = true; }
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('pointerleave', () => { if (V.hoverMag || V.hoverCoil) { V.hoverMag = V.hoverCoil = false; needDraw = true; } });
cv.addEventListener('keydown', e => {
  if (app.locked) return;
  if (app.tab === '1') {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setGap(S.swing.d - 0.5); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setGap(S.swing.d + 0.5); }
  } else if (app.tab === '2' && !S.motor.on && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault(); const m = S.motor; m.theta = ((m.theta + (e.key === 'ArrowRight' ? 15 : -15) * DEG) % TAU + TAU) % TAU; m.omega = 0; sound.tick(0.5); changed();
  }
});

/* ═════════════ ① 패널 ═════════════ */
const elCur = $('#swCur'), elGap = $('#gap'), elMCur = $('#mCur');
function syncSliders() {
  elCur.value = S.swing.I; elGap.value = S.swing.d; elMCur.value = S.motor.I;
  $('#swCurOut').textContent = `${S.swing.I.toFixed(1)} A`;
  $('#gapOut').textContent = `${f1(S.swing.d)} cm`;
  $('#mCurOut').textContent = `${S.motor.I.toFixed(1)} A`;
  [elCur, elGap, elMCur].forEach(paintRange);
}
elCur.addEventListener('input', guard(() => { S.swing.I = clamp(+elCur.value, 0.5, 2); sound.tick((S.swing.I - 0.5) / 1.5); syncSliders(); changed(); }));
elGap.addEventListener('input', guard(() => setGap(+elGap.value)));
$('#btnPower').addEventListener('click', guard(() => { S.swing.on = !S.swing.on; sfx.power(S.swing.on); changed(); }));
$('#btnSwap').addEventListener('click', guard(() => { S.swing.swapped = !S.swing.swapped; sfx.clip(); changed(); }));
function setPole(P) {
  const w = S.swing; if (w.pole === P) return;
  V.flip = { t0: performance.now(), from: w.pole }; w.pole = P; sfx.flip(); changed();
}
$('#btnPoleN').addEventListener('click', guard(() => setPole('N')));
$('#btnPoleS').addEventListener('click', guard(() => setPole('S')));
$('#btnMag1').addEventListener('click', guard(() => { if (S.swing.M !== 1) { S.swing.M = 1; sound.soft(); changed(); } }));
$('#btnMag2').addEventListener('click', guard(() => { if (S.swing.M !== 2) { S.swing.M = 2; sound.soft(); changed(); } }));
$('#btnArrows').addEventListener('click', guard(() => { S.swing.arrows = !S.swing.arrows; S.swing.arrows ? sound.rise() : sound.softLow(); changed(); }));
$('#btnPoleView').addEventListener('click', guard(() => { S.swing.poleView = !S.swing.poleView; S.swing.poleView ? sound.zing() : sound.softLow(); changed(); }));
function setSub(t) { S.sub = t; if (t === 'cmp') V.logFresh = false; sound.soft(); changed(); }
$('#subRec').addEventListener('click', guard(() => setSub('rec')));
$('#subCmp').addEventListener('click', guard(() => setSub('cmp')));
$('#btnClearLog').addEventListener('click', guard(() => { S.log = []; sound.softLow(); changed(); }));

const REC = [
  { id: 'off', t: '⓪ 전원 끔 · N극', sub: '전류 없음 · 자기장 방향 처음' },
  { id: 'pN', t: '① 처음 연결 · N극 (과정 2)', sub: '전류 방향 처음 · 자기장 방향 처음' },
  { id: 'pS', t: '② 처음 연결 · S극 (과정 3)', sub: '전류 방향 처음 · 자기장 방향 바뀜' },
  { id: 'swap', t: '③ 바꿔 꽂음 · N극 (과정 4)', sub: '전류 방향 바뀜 · 자기장 방향 처음' },
  { id: 'both', t: '④ 바꿔 꽂음 · S극 (둘 다 바뀜)', sub: '전류 방향 바뀜 · 자기장 방향 바뀜' },
];
const CHOICES = ['끌려온다', '밀려난다', '움직이지 않는다'];
$('#recBox').innerHTML = REC.map((r, i) => `<div class="recrow" data-i="${i}" id="rec${i}"><div class="rl">${r.t}<small>${r.sub}</small></div>
  <div class="chips">${CHOICES.map(c => `<button class="chip" data-v="${c}">${c}</button>`).join('')}</div></div>`).join('');
$$('.recrow').forEach(row => row.querySelectorAll('.chip').forEach(c => c.addEventListener('click', guard(() => {
  const i = +row.dataset.i;
  S.rec[i] = S.rec[i] === c.dataset.v ? '' : c.dataset.v;
  sound.record(); changed();
}))));

/** 세기 비교표: 코일이 멈출 때 한 줄 (같은 줄은 겹치지 않게 맨 위로) */
function addLog() {
  const sw = swingNow(); if (!sw.on) return;
  const row = { I: S.swing.I, M: S.swing.M, d: S.swing.d, pole: S.swing.pole, sw: S.swing.swapped ? 1 : 0, x: sw.xt };
  const key = r => [r.I, r.M, r.d, r.pole, r.sw].join('|');
  S.log = [row, ...S.log.filter(r => key(r) !== key(row))].slice(0, 6);
  if (S.sub !== 'cmp') V.logFresh = true;
  V.freshKey = key(row);
}
function cmpPairs() {
  const L = S.log; let cur = false, mag = false;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j];
    if (a.d !== b.d || a.pole !== b.pole || a.sw !== b.sw) continue;
    if (a.M === b.M && a.I !== b.I) cur = true;
    if (a.I === b.I && a.M !== b.M) mag = true;
  }
  return { cur, mag };
}

/* ═════════════ ② 패널 ═════════════ */
$('#btnMPower').addEventListener('click', guard(() => { const m = S.motor; m.on = !m.on; V.lastPA = motorPA(); sfx.power(m.on); changed(); }));
$('#btnMSwap').addEventListener('click', guard(() => { S.motor.swapped = !S.motor.swapped; V.lastPA = motorPA(); sfx.clip(); changed(); }));
elMCur.addEventListener('input', guard(() => { S.motor.I = clamp(Math.round(+elMCur.value), 1, 3); sound.tick((S.motor.I - 1) / 2); syncSliders(); changed(); }));
$('#btnMM1').addEventListener('click', guard(() => { if (S.motor.M !== 1) { S.motor.M = 1; sound.soft(); changed(); } }));
$('#btnMM2').addEventListener('click', guard(() => { if (S.motor.M !== 2) { S.motor.M = 2; sound.soft(); changed(); } }));
function setComm(c) { const m = S.motor; if (m.comm === c) return; m.comm = c; V.lastPA = motorPA(); sound.switchClick(); changed(); }
$('#btnComm').addEventListener('click', guard(() => setComm(true)));
$('#btnRing').addEventListener('click', guard(() => setComm(false)));
$('#btnSlow').addEventListener('click', guard(() => { S.motor.slow = !S.motor.slow; V.accSlow = 0; S.motor.slow ? sound.rise() : sound.softLow(); changed(); }));
$('#btnHome').addEventListener('click', guard(() => { const m = S.motor; m.theta = START_TH; m.omega = 0; V.lastPA = motorPA(); sound.arrive(); changed(); }));
$('#btnZero').addEventListener('click', guard(() => { const m = S.motor; m.cum = 0; m.flips = 0; V.buf = []; sound.softLow(); changed(); }));

/* ═════════════ ③ 패널 ═════════════ */
function holdStart(d) {
  if (app.locked) return;
  if (S.spk.signal) { toast('소리 신호를 끈 뒤에 눌러요'); sound.softLow(); return; }
  if (V.hold === d) return;
  V.hold = d; V.holdT = 0; sfx.thump(d);
  $('#btnPushA').classList.toggle('on', d === 1); $('#btnPushB').classList.toggle('on', d === -1);
  changed();
}
function holdEnd() {
  if (!V.hold) return;
  V.hold = 0; V.holdT = 0; $('#btnPushA').classList.remove('on'); $('#btnPushB').classList.remove('on'); changed();
}
[['#btnPushA', 1], ['#btnPushB', -1]].forEach(([sel, d]) => {
  const b = $(sel);
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 무시 */ } holdStart(d); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, holdEnd));
  b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); holdStart(d); } });
  b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') holdEnd(); });
  b.addEventListener('contextmenu', e => e.preventDefault());
});
function setLevel(l) { if (S.spk.level !== l) { S.spk.level = l; sound.soft(); changed(); } }
$('#btnLvW').addEventListener('click', guard(() => setLevel('weak')));
$('#btnLvS').addEventListener('click', guard(() => setLevel('strong')));
$('#btnSignal').addEventListener('click', guard(() => { const s = S.spk; s.signal = !s.signal; holdEnd(); V.phase = 0; s.signal ? sound.rise() : sound.softLow(); changed(); }));
function setFreq(f) { const s = S.spk; if (s.freq === f) return; s.freq = f; if (s.signal) s.freqChanged = true; sound.soft(); changed(); }
$('#btnLow').addEventListener('click', guard(() => setFreq(200)));
$('#btnHigh').addEventListener('click', guard(() => setFreq(400)));
$('#btnSpkPole').addEventListener('click', guard(() => { S.spk.poleView = !S.spk.poleView; S.spk.poleView ? sound.zing() : sound.softLow(); changed(); }));

/* 장치 찾기: 카드 8장 → 두 상자. 카드의 속 구조(코일·자석으로 움직이는지)로 [확인] */
const DEVICES = [
  { id: 'fan', name: '선풍기', cm: 1, why: '선풍기: 전동기 속 코일과 자석이 날개를 돌려요.' },
  { id: 'kettle', name: '전기 주전자', cm: 0, why: '전기 주전자: 전류가 흐를 때 생기는 열로 물을 데워요.' },
  { id: 'speaker', name: '스피커', cm: 1, why: '스피커: 코일과 자석이 밀고 당겨 진동판을 떨게 해요.' },
  { id: 'drone', name: '드론', cm: 1, why: '드론: 날개마다 작은 전동기가 들어 있어요.' },
  { id: 'led', name: 'LED 전등', cm: 0, why: 'LED 전등: 전기 에너지로 빛을 내요. 움직이는 코일이 없어요.' },
  { id: 'headphone', name: '헤드폰', cm: 1, why: '헤드폰: 작은 스피커처럼 코일과 자석이 진동판을 떨게 해요.' },
  { id: 'washer', name: '세탁기', cm: 1, why: '세탁기: 전동기가 세탁통을 돌려요.' },
  { id: 'maglev', name: '자기 부상 열차', cm: 1, why: '자기 부상 열차: 전자석과 자석 사이 밀고 당기는 힘으로 떠서 나아가요.' },
];
const DEV = Object.fromEntries(DEVICES.map(d => [d.id, d]));
let selCard = null, cardDrag = null, sortMsg = { text: '', cls: '' };
function cardEl(d) {
  const b = document.createElement('button');
  b.className = 'dcard'; b.dataset.id = d.id; b.innerHTML = `${DEVICE_SVG[d.id]}<span>${d.name}</span>`;
  b.setAttribute('aria-label', `${d.name} 카드`);
  b.addEventListener('pointerdown', e => {
    if (app.locked) return;
    cardDrag = { id: d.id, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
    try { b.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
  });
  b.addEventListener('pointermove', e => {
    if (!cardDrag || cardDrag.id !== d.id) return;
    if (!cardDrag.moved && Math.hypot(e.clientX - cardDrag.x0, e.clientY - cardDrag.y0) > 6) {
      cardDrag.moved = true;
      const gh = b.cloneNode(true); gh.classList.add('drag-ghost'); document.body.appendChild(gh); cardDrag.ghost = gh; sfx.grab();
    }
    if (cardDrag.ghost) {
      Object.assign(cardDrag.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
      $$('.sbin').forEach(s => s.classList.remove('over'));
      const o = binAt(e.clientX, e.clientY); if (o) o.classList.add('over');
    }
  });
  const up = e => {
    if (!cardDrag || cardDrag.id !== d.id) return;
    const cd = cardDrag; cardDrag = null;
    $$('.sbin').forEach(s => s.classList.remove('over'));
    if (cd.ghost) {
      cd.ghost.remove();
      const bin = binAt(e.clientX, e.clientY);
      if (bin) placeCard(d.id, bin.dataset.bin); else sound.softLow();
      selCard = null; renderSort();
      b.dataset.dragged = '1'; setTimeout(() => { delete b.dataset.dragged; }, 50);
    }
  };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.addEventListener('click', guard(e => {
    e.stopPropagation();
    if (b.dataset.dragged) return;
    const myBin = S.sort.placed[d.id] || '';
    if (selCard && selCard !== d.id && (S.sort.placed[selCard] || '') !== myBin) { placeCard(selCard, myBin); selCard = null; renderSort(); return; }
    if (S.sort.result[d.id] === true) { sortMsg = { text: '💡 ' + d.why, cls: 'info' }; }
    selCard = selCard === d.id ? null : d.id; sound.soft(); renderSort();
  }));
  return b;
}
const CARD_EL = Object.fromEntries(DEVICES.map(d => [d.id, cardEl(d)]));
function binAt(x, y) { return $$('.sbin').find(s => { const r = s.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null; }
function placeCard(id, bin) {
  const P = S.sort.placed;
  if ((P[id] || '') === bin) return;
  if (bin) P[id] = bin; else delete P[id];
  delete S.sort.result[id];
  sortMsg = { text: '', cls: '' };
  sfx.place(); changed();
}
$$('.sbin').forEach(bx => bx.addEventListener('click', guard(() => {
  if (!selCard) { if (bx.dataset.bin) { toast('먼저 카드를 누르거나 끌어 와요'); sound.softLow(); } return; }
  placeCard(selCard, bx.dataset.bin); selCard = null; renderSort();
})));
$('#btnSortCheck').addEventListener('click', guard(e => {
  e.stopPropagation();
  const P = S.sort.placed, n = DEVICES.filter(d => P[d.id]).length;
  if (n < DEVICES.length) { sortMsg = { text: `카드 ${DEVICES.length}장을 모두 상자에 넣고 확인해요 (지금 ${n}장)`, cls: 'no' }; sound.softLow(); renderSort(); return; }
  S.sort.tries++;
  let ok = 0;
  DEVICES.forEach(d => { const good = P[d.id] === (d.cm ? 'use' : 'no'); S.sort.result[d.id] = good; if (good) ok++; });
  S.sort.ok = ok === DEVICES.length;
  sortMsg = S.sort.ok ? { text: `${DEVICES.length}개 중 ${ok}개 맞았어요! 카드를 누르면 한 줄 설명이 나와요`, cls: 'ok' }
    : { text: `${DEVICES.length}개 중 ${ok}개 맞았어요. 흔들린 카드를 다시 생각해 봐요`, cls: 'no' };
  S.sort.ok ? sfx.right() : sfx.wrong();
  renderSort();
  DEVICES.forEach(d => { if (!S.sort.result[d.id]) { const el = CARD_EL[d.id]; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } });
  changed();
}));
function renderSort() {
  const P = S.sort.placed;
  const pool = $('#sortPool'), bu = $('#boxUse .bcards'), bn = $('#boxNo .bcards');
  DEVICES.forEach(d => {
    const el = CARD_EL[d.id], want = P[d.id] === 'use' ? bu : P[d.id] === 'no' ? bn : pool;
    if (el.parentElement !== want) want.appendChild(el);
    el.classList.toggle('sel', selCard === d.id);
    el.classList.toggle('good', S.sort.result[d.id] === true);
  });
  const m = $('#sortMsg');
  m.textContent = sortMsg.cls === 'info' ? '맞은 카드를 누르면 아래에 설명이 나와요' : sortMsg.text || (selCard ? `${DEV[selCard].name} 카드를 골랐어요. 넣을 상자를 눌러요.` : '카드를 끌어 상자에 넣거나, 카드 → 상자 차례로 눌러요.');
  m.className = sortMsg.cls === 'ok' ? 'ok' : sortMsg.cls === 'no' ? 'no' : '';
  $('#sortInfo').textContent = sortMsg.cls === 'info' ? sortMsg.text : S.sort.ok ? '모두 맞았어요 — 카드를 눌러 어디에 코일과 자석이 있는지 봐요.' : '';
}

/* ═════════════ 탭·위 띠 단추 ═════════════ */
function setTab(t, quiet = false) {
  if (!['1', '2', '3'].includes(t)) return;
  app.tab = t;
  $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('.t1').forEach(el => { el.hidden = t !== '1'; });
  $$('.t2').forEach(el => { el.hidden = t !== '2'; });
  $$('.t3').forEach(el => { el.hidden = t !== '3'; });
  $$('.p1only').forEach(el => { el.hidden = t !== '1'; });
  $('#sortBoard').hidden = t !== '3';
  holdEnd(); endDrag();
  motorSound(0); signalSound();
  if (!quiet) sfx.tab();
  syncSliders(); changed();
}
$$('.tab').forEach(b => b.addEventListener('click', guard(() => { if (b.dataset.tab !== app.tab) setTab(b.dataset.tab); })));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생 (스페이스바)' : '일시정지 (스페이스바)';
  $('#btnPlay').setAttribute('aria-pressed', String(p));
  if (p) { motorSound(0); holdEnd(); }
  signalSound();
  needDraw = true;
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); changed(); }));
function setQuality(q) {
  app.quality = q;
  const b = $('#btnQuality');
  b.setAttribute('aria-pressed', String(q === 'low'));
  b.title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  b.textContent = q === 'high' ? '✨' : '🔅';
  resize();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (더 가볍게)'); changed(); }));
function syncMute() { $('#btnMute').textContent = sound.muted ? '🔇' : '🔊'; $('#btnMute').setAttribute('aria-pressed', String(sound.muted)); }
$('#btnMute').addEventListener('click', () => { sound.toggleMute(); syncMute(); if (!sound.muted) sound.click(); motorSound(0); signalSound(); });
$('#btnReset').addEventListener('click', guard(() => {
  const t = app.tab;
  if (t === '1') { S.swing = freshSwing(); V.X = 0; V.Xv = 0; V.settled = true; V.lastDir = 0; V.flip = null; V.tag = null; }
  if (t === '2') { const m = S.motor, f = freshMotor(); S.motor = { ...f, cum: m.cum, flips: m.flips, maxRpm: m.maxRpm }; V.lastPA = motorPA(); }
  if (t === '3') { S.spk = { ...freshSpk(), pushedA: S.spk.pushedA, pushedB: S.spk.pushedB, sigTime: S.spk.sigTime, freqChanged: S.spk.freqChanged }; holdEnd(); V.y = 0; V.yv = 0; signalSound(); }
  sound.reset(); toast('지금 탭의 조작 상태를 처음으로 돌렸어요 (기록표·비교표·분류는 그대로)'); syncSliders(); changed();
}));
$('#introClose').addEventListener('click', () => { S.introClosed = true; $('#intro').hidden = true; sound.softLow(); changed(); });
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || app.locked) return;
  const t = e.target; if (t && /^(BUTTON|INPUT|SELECT|TEXTAREA|A|CANVAS|SUMMARY)$/.test(t.tagName)) return;
  e.preventDefault(); setPaused(!app.paused); sound.click();
});
function guard(fn) { return (...a) => { if (app.locked) return; return fn(...a); }; }

/* ═════════════ 화면 글자 갱신 ═════════════ */
const pressed = (sel, on) => $(sel).setAttribute('aria-pressed', String(!!on));
function renderPanel() {
  const w = S.swing, sw = swingNow();
  pressed('#btnPower', w.on); $('#btnPower').textContent = w.on ? '⏻ 전원 끄기' : '⏻ 전원 켜기';
  $('#wireTag').textContent = w.swapped ? '바꿔 꽂음' : '처음 연결'; $('#wireTag').classList.toggle('sw', w.swapped);
  pressed('#btnPoleN', w.pole === 'N'); pressed('#btnPoleS', w.pole === 'S');
  pressed('#btnMag1', w.M === 1); pressed('#btnMag2', w.M === 2);
  pressed('#btnArrows', w.arrows); pressed('#btnPoleView', w.poleView);
  $('#mI').textContent = `${f1(sw.I)} A`;
  $('#mD').textContent = `${f1(w.d)} cm`;
  if (!V.settled) { $('#mX').textContent = '—'; $('#mXdir').textContent = '흔들리는 중…'; }
  else {
    $('#mX').textContent = `${f1(Math.abs(sw.xt))} cm`;
    $('#mXdir').textContent = (sw.xt !== 0 && Math.abs(sw.xt) < 0.05) ? '아주 조금 움직임 (자석이 멀어요)' : sw.xt > 0 ? '자석 쪽으로 끌려옴' : sw.xt < 0 ? '자석에서 밀려남' : '움직이지 않음';
  }
  const mp = $('#mP');
  mp.textContent = !w.poleView ? '?' : w.on ? `${sw.P}극` : '없음 (전류 없음)';
  mp.className = w.poleView && w.on ? `p${sw.P}` : '';
  // 기록표
  $('#subRec').setAttribute('aria-selected', String(S.sub === 'rec')); $('#subCmp').setAttribute('aria-selected', String(S.sub === 'cmp'));
  $('#recBox').hidden = S.sub !== 'rec'; $('#cmpBox').hidden = S.sub !== 'cmp';
  $('#cmpNew').hidden = !V.logFresh;
  $('#recNote').textContent = S.sub === 'rec' ? '해 본 실험만 고를 수 있어요' : '한 가지만 바꾸어 비교해요';
  REC.forEach((r, i) => {
    const ok = MDONE.has(r.id), row = $(`#rec${i}`);
    row.classList.toggle('locked', !ok);
    row.querySelectorAll('.chip').forEach(c => { c.disabled = !ok; c.setAttribute('aria-pressed', String(S.rec[i] === c.dataset.v)); c.title = ok ? '' : '먼저 이 실험을 해 봐요'; });
  });
  const key = r => [r.I, r.M, r.d, r.pole, r.sw].join('|');
  $('#cmpRows').innerHTML = S.log.length ? S.log.map(r => `<tr class="${key(r) === V.freshKey ? 'fresh' : ''}"><td>${r.I.toFixed(1)} A</td><td>${r.M === 2 ? '셈' : '보통'}</td><td>${f1(r.d)} cm</td><td>${r.pole}극</td><td>${r.sw ? '바꿈' : '처음'}</td>
    <td class="${r.x > 0 ? 'at' : r.x < 0 ? 'rp' : ''}">${f1(Math.abs(r.x))} cm ${r.x > 0 ? '끌림' : r.x < 0 ? '밀림' : '없음'}</td></tr>`).join('')
    : '<tr><td colspan="6" class="empty">전원을 켜고 코일이 멈추면 여기에 쌓여요</td></tr>';
  // ② 전동기
  const m = S.motor;
  pressed('#btnMPower', m.on); $('#btnMPower').textContent = m.on ? '⏻ 전원 끄기' : '⏻ 전원 켜기';
  $('#mWireTag').textContent = m.swapped ? '바꿔 꽂음' : '처음 연결'; $('#mWireTag').classList.toggle('sw', m.swapped);
  pressed('#btnMM1', m.M === 1); pressed('#btnMM2', m.M === 2);
  pressed('#btnComm', m.comm); pressed('#btnRing', !m.comm); pressed('#btnSlow', m.slow);
  $('#mRpm').textContent = `${V.rpm} 회/분`;
  $('#mDir').textContent = rotDirTxt();
  $('#mTurns').textContent = `${Math.floor(Math.abs(m.cum) / TAU)} 바퀴`;
  $('#mFlips').textContent = `${m.flips} 번`;
  $('#mMaxTxt').textContent = `가장 빨랐던 회전 속도: ${m.maxRpm} 회/분`;
  // ③ 스피커
  const sp = S.spk;
  pressed('#btnLvW', sp.level === 'weak'); pressed('#btnLvS', sp.level === 'strong');
  pressed('#btnSignal', sp.signal); $('#btnSignal').textContent = sp.signal ? '🔇 소리 신호 끄기' : '🔊 소리 신호 보내기';
  pressed('#btnLow', sp.freq === 200); pressed('#btnHigh', sp.freq === 400); pressed('#btnSpkPole', sp.poleView);
  const A = SPK_A[sp.level];
  $('#mCone').textContent = sp.signal ? '앞뒤로 떨림' : V.y > 0.15 * A ? '앞으로' : V.y < -0.15 * A ? '뒤로' : '가운데';
  $('#mHz').textContent = sp.signal ? `${sp.freq} Hz` : '— (소리 신호를 켜요)';
  renderSort(); renderSteps();
}
function rotDirTxt() { const m = S.motor; return V.rpm === 0 ? '멈춤' : V.rdir > 0 ? '시계 방향' : '시계 반대 방향'; }

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: '1', name: '① 전기 그네' },
  { tab: '2', name: '② 전동기' },
  { tab: '3', name: '③ 활용 장치' },
];
const TABNUM = { 1: '①', 2: '②', 3: '③' };
const MISSIONS = [
  { id: 'off', label: '전원끔', step: '전원 끔', tab: '1', text: '전원을 끈 채 N극을 코일에 가까이(4 cm 안) 해 보기', ok: () => S.seen.off },
  { id: 'pN', label: 'N극', step: 'N극', tab: '1', text: '전원을 켜고 N극을 코일에 가까이(4 cm 안) 하기 (과정 2)', ok: () => S.seen.pN },
  { id: 'pS', label: 'S극', step: 'S극', tab: '1', text: 'S극을 코일에 가까이 하기 (과정 3)', ok: () => S.seen.pS },
  { id: 'swap', label: '단자바꿈', step: '바꿔 꽂기', tab: '1', text: '전선을 바꿔 꽂고 N극을 가까이 하기 (과정 4)', ok: () => S.seen.swap },
  { id: 'both', label: '둘다', step: '둘 다', tab: '1', text: '전선을 바꿔 꽂은 채 S극을 가까이 하기 (둘 다 바뀜)', ok: () => S.seen.both },
  { id: 'rec', label: '기록표', step: '기록표', tab: '1', text: '관찰 기록표 다섯 줄 고르기', ok: () => S.rec.every(v => !!v) },
  { id: 'pole', label: '코일극', step: '코일의 극', tab: '1', text: '코일의 극 보기를 켜고 자석과 마주 보는 극 확인하기', ok: () => S.seen.pole },
  { id: 'big', label: '세기비교', step: '세기 비교', tab: '1', text: '전류 세기와 자석 세기를 바꿔 움직인 거리 비교하기', ok: () => { const c = cmpPairs(); return c.cur && c.mag; } },
  { id: 'mOn', label: '돌리기', step: '돌리기', tab: '2', text: '전원을 켜서 전동기 돌리기', ok: () => S.mf.mOn },
  { id: 'slow', label: '느리게', step: '느리게 보기', tab: '2', text: '느리게 보기로 한 바퀴 동안 전류 방향이 바뀌는 것 보기', ok: () => S.mf.slow },
  { id: 'rev', label: '반대로', step: '반대로', tab: '2', text: '전동기를 반대 방향으로 돌리기', ok: () => S.mf.rev },
  { id: 'noC', label: '고리', step: '이어진 고리', tab: '2', text: '정류자를 이어진 고리로 바꾸고 전동기 켜 보기', ok: () => S.mf.noC },
  { id: 'fast', label: '빠르게', step: '빠르게', tab: '2', text: '회전 속도를 처음(1.0 A·보통 자석)의 2배 이상으로 빠르게 하기', ok: () => S.mf.fast },
  { id: 'push', label: '밀고당김', step: '밀고 당기기', tab: '3', text: '스피커 코일에 두 방향 전류를 흘려 진동판 움직임 보기', ok: () => S.spk.pushedA && S.spk.pushedB },
  { id: 'sound', label: '소리', step: '소리 신호', tab: '3', text: '소리 신호를 보내 진동판 떨림과 소리 확인하기', ok: () => S.spk.sigTime >= 2 && S.spk.freqChanged },
  { id: 'sort', label: '장치찾기', step: '장치 찾기', tab: '3', text: '장치 카드 8장을 나누고 확인하기', ok: () => S.sort.ok },
];
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = gr => MISSIONS.filter(m => m.tab === gr.tab).every(m => MDONE.has(m.id));

/* 화면 상태 → 관찰 기록(한 번 보면 남음). 판정은 화면에 보이는 값과 같은 조건 */
function observe() {
  const w = S.swing, near = w.d <= NEAR + 1e-9;
  if (!w.on && w.pole === 'N' && near) S.seen.off = true;
  if (w.on && near && V.settled) {
    if (!w.swapped && w.pole === 'N') S.seen.pN = true;
    if (!w.swapped && w.pole === 'S') S.seen.pS = true;
    if (w.swapped && w.pole === 'N') S.seen.swap = true;
    if (w.swapped && w.pole === 'S') S.seen.both = true;
  }
  if (w.poleView && w.on && near && app.tab === '1') S.seen.pole = true;
}

let missionKey = '';
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(x => x.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const n = MDONE.size, key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    const steps = {}, labels = {};
    MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
    SimBridge.progress(steps, labels, progressExtra());
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(x => groupDone(x) && !before.includes(x.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3600); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
const recShort = v => ({ 끌려온다: '끌림', 밀려난다: '밀림', '움직이지 않는다': '움직X' }[v] || '');
function progressExtra() {
  return {
    bigMissions: GROUPS.map(x => TABNUM[x.tab] + (groupDone(x) ? '✓' : '○')).join(' '),
    recRows: S.rec.map(recShort).join(','), maxRpm: S.motor.maxRpm, sortTries: S.sort.tries,
  };
}
let guide = null;
function renderSteps() {
  const nx = guide ? guide.next() : null;
  $('#steps').innerHTML = MISSIONS.filter(m => m.tab === app.tab).map((m, i) => {
    const d = MDONE.has(m.id), now = !d && nx && nx.id === m.id;
    return `<li class="${d ? 'done' : ''}${now ? ' now' : ''}" title="${m.text}"><i>${d ? '✓' : i + 1}</i>${m.step}</li>`;
  }).join('');
}
function renderMissions() {
  guide && guide.refresh();
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  $$('.tab').forEach(b => {
    const gr = GROUPS.find(x => x.tab === b.dataset.tab), d = gr && groupDone(gr);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = guide ? guide.next() : MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(gr => {
    const ms = MISSIONS.filter(m => m.tab === gr.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span>${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${gr.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  renderSteps();
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b || app.locked) return;
  closeMissions(); if (b.dataset.tab !== app.tab) setTab(b.dataset.tab);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeMissions(); });

/* ═════════════ 힌트 (교사가 웹앱에서 켬) — 강조할 곳·손가락 동작. 결과(끌림/밀림, 빨라지는 방법)는 말하지 않음 ═════════════ */
const ST = '#stage';
const ptMagnet = () => { const G = GW(), mg = magnetGeom(G, S.swing.d); return toView({ x: Math.min(CW - 16, mg.end - 1.2 * G.s), y: mg.y }); };
const ptMagnetAt = d => () => { const G = GW(), mg = magnetGeom(G, d); return toView({ x: Math.min(CW - 16, mg.end - 1.2 * G.s), y: mg.y }); };
const ptCoil = () => { const G = GW(), c = coilPos(G, V.X); return toView({ x: c.x, y: c.y }); };
const ptMotorCoil = () => { const G = GM(); return toView({ x: G.cx + Math.cos(S.motor.theta) * G.R * 0.7, y: G.cy + Math.sin(S.motor.theta) * G.R * 0.7 }); };
const ptComm = () => { const G = GM(); return toView({ x: G.cx, y: G.cy }); };
const ptCone = () => { const G = GP(); return toView({ x: (G.coil0 + G.rimX) / 2 + 10, y: G.cy }); };
const click = (target, text) => ({ target, action: 'click', text });
const look = (target, text, extra = {}) => ({ target, action: 'look', text, ...extra });
const magHint = text => (S.swing.d > NEAR ? { target: ST, point: ptMagnet, action: 'drag', toPoint: ptMagnetAt(3), text } : look(ST, '코일이 흔들리다 멈출 때까지 <b>코일</b>을 지켜봐요.', { point: ptCoil }));
function swingHint(on, swapped, pole, text) {
  const w = S.swing;
  if (w.on !== on) return click('#btnPower', on ? '<b>⏻ 전원 켜기</b>를 눌러요.' : '전원은 끈 채로 해요. <b>⏻ 전원 끄기</b>를 눌러요.');
  if (w.swapped !== swapped) return click('#btnSwap', '(+)단자와 (−)단자의 <b>전선을 바꿔 꽂아</b> 봐요.');
  if (w.pole !== pole) return click(pole === 'N' ? '#btnPoleN' : '#btnPoleS', pole === 'N' ? '<b>N극 → 코일</b> 단추로 N극을 코일 쪽으로 돌려요.' : '<b>S극 → 코일</b> 단추로 자석을 뒤집어 봐요.');
  return magHint(text);
}
const HINTS = {
  off: () => swingHint(false, S.swing.swapped, 'N', '전원은 끈 채로 <b>자석</b>을 끌어 코일 가까이(4 cm 안) 옮겨 봐요.'),
  pN: () => swingHint(true, false, 'N', '<b>N극</b>을 코일 가까이 가져가 코일을 잘 봐요.'),
  pS: () => swingHint(true, false, 'S', '<b>S극</b>을 코일 가까이 가져가 코일을 잘 봐요.'),
  swap: () => swingHint(true, true, 'N', '전선을 바꿔 꽂은 채 <b>N극</b>을 가까이 가져가요.'),
  both: () => swingHint(true, true, 'S', '이번에는 자석도 뒤집어 <b>S극</b>을 가까이 가져가요.'),
  rec: () => {
    if (S.sub !== 'rec') return click('#subRec', '<b>관찰 기록표</b>를 열어요.');
    const i = S.rec.findIndex(v => !v);
    return click(`#rec${Math.max(0, i)} .chips`, '해 본 실험마다 코일이 어떻게 움직였는지 골라요.');
  },
  pole: () => {
    const w = S.swing;
    if (!w.poleView) return click('#btnPoleView', '<b>🖐 코일의 극 보기</b>를 눌러요.');
    if (!w.on) return click('#btnPower', '<b>⏻ 전원 켜기</b>를 눌러요. 전류가 흘러야 코일에 극이 생겨요.');
    if (w.d > NEAR) return { target: ST, point: ptMagnet, action: 'drag', toPoint: ptMagnetAt(3), text: '자석을 코일 가까이(4 cm 안) 옮겨요.' };
    return look(ST, '오른손 그림과 코일 끝 글자를 <b>자석 끝</b>과 비교해 봐요.', { point: ptCoil });
  },
  big: () => {
    const w = S.swing, c = cmpPairs();
    if (!w.on) return click('#btnPower', '<b>⏻ 전원 켜기</b>를 눌러요.');
    if (!c.cur) return { target: '#swCur', action: 'slide', text: '한 가지만 바꾸고 나머지는 그대로 두어 비교해요. <b>전류 세기</b>를 바꾸고 코일이 멈출 때까지 기다려요.' };
    if (!c.mag) return click(w.M === 1 ? '#btnMag2' : '#btnMag1', '이번에는 전류는 그대로 두고 <b>자석 세기</b>만 바꿔요.');
    return S.sub !== 'cmp' ? click('#subCmp', '<b>세기 비교표</b>를 열어 봐요.') : look('#cmpBox', '세기 비교표의 움직인 거리를 비교해요.');
  },
  mOn: () => {
    const m = S.motor;
    if (!m.comm) return click('#btnComm', '<b>정류자</b>로 바꿔요.');
    if (!m.on) return click('#btnMPower', '스위치를 켜고 코일을 지켜봐요.');
    if (m.omega === 0) return click('#btnHome', '<b>코일 처음 자리로</b>를 눌러 코일을 비스듬히 놓아요.');
    return look(ST, '코일이 도는 것을 지켜봐요.', { point: ptMotorCoil });
  },
  slow: () => {
    const m = S.motor;
    if (!m.comm) return click('#btnComm', '<b>정류자</b>로 바꿔요.');
    if (!m.on) return click('#btnMPower', '<b>⏻ 전원 켜기</b>를 눌러요.');
    if (!m.slow) return click('#btnSlow', '<b>🐢 느리게 보기</b>를 눌러요.');
    return look(ST, '정류자와 코일 끝 글자를 지켜보며 <b>계수기</b>를 봐요.', { point: ptComm });
  },
  rev: () => (S.motor.on ? look('#panel', '회전 방향을 바꾸려면 무엇을 바꿔 볼까요? 전기 그네 실험을 떠올려요.')
    : click('#btnMPower', '<b>⏻ 전원 켜기</b>를 누르고, 회전 방향을 바꾸려면 무엇을 바꿀지 생각해요.')),
  noC: () => {
    const m = S.motor;
    if (m.comm) return click('#btnRing', '정류자가 없으면 어떻게 될지 예상하고 <b>이어진 고리</b>로 바꿔요.');
    if (!m.on) return Math.abs(Math.sin(m.theta)) < 0.25 ? click('#btnHome', '<b>코일 처음 자리로</b>를 눌러요.') : click('#btnMPower', '<b>⏻ 전원 켜기</b>를 누르고 코일을 지켜봐요.');
    if (!V.noCMoved && m.omega === 0) return click('#btnHome', '<b>코일 처음 자리로</b>를 눌러 다시 지켜봐요.');
    return look(ST, '코일이 어떻게 되는지 끝까지 지켜봐요.', { point: ptMotorCoil });
  },
  fast: () => {
    const m = S.motor;
    if (!m.comm) return click('#btnComm', '<b>정류자</b>로 바꿔요.');
    if (!m.on) return click('#btnMPower', '<b>⏻ 전원 켜기</b>를 눌러요.');
    return look('#panel', '패널에서 무엇을 바꾸면 빨라질지 하나씩 바꿔 보며 <b>회전 속도</b> 숫자를 봐요.');
  },
  push: () => {
    const s = S.spk;
    if (s.signal) return click('#btnSignal', '먼저 소리 신호를 꺼요.');
    if (!s.pushedA) return click('#btnPushA', '<b>전류 ⇨</b> 단추를 누르고 있는 동안 코일과 진동판을 봐요.');
    return click('#btnPushB', '이번에는 <b>전류 ⇦</b> 단추를 누르고 있어요.');
  },
  sound: () => {
    const s = S.spk;
    if (!s.signal) return click('#btnSignal', '<b>🔊 소리 신호 보내기</b>를 눌러요.');
    if (!s.freqChanged) return click(s.freq === 200 ? '#btnHigh' : '#btnLow', '소리 높낮이를 바꿔 진동판과 <b>공기 알갱이</b>를 봐요.');
    return look(ST, '진동판과 공기 알갱이를 지켜봐요.', { point: ptCone });
  },
  sort: () => {
    const P = S.sort.placed;
    const free = DEVICES.find(d => !P[d.id]);
    if (free) return { target: () => CARD_EL[free.id], action: 'drag', to: '#sortBoxes', text: '자석과 코일이 들어 있어 움직이는 장치인지 생각해요. 카드를 끌어 상자에 넣어요.' };
    const wrong = DEVICES.find(d => S.sort.result[d.id] === false);
    if (wrong) return { target: () => CARD_EL[wrong.id], action: 'drag', to: '#sortBoxes', text: '흔들린 카드는 다시 생각해 봐요. 그 장치 안에 무엇이 들어 있을까요?' };
    return click('#btnSortCheck', '카드를 다 넣었으면 <b>확인</b>을 눌러요.');
  },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });

/* ═════════════ SimBridge ═════════════ */
let dirty = true;
function changed() { dirty = true; needDraw = true; }
function bridgeState() {
  const sw = swingNow(), w = S.swing, m = S.motor, sp = S.spk;
  const st = {
    tab: app.tab,
    swingOn: w.on, swingCurrentA: sw.I, magnetPole: w.pole, magnetStrength: w.M === 2 ? '셈' : '보통', swingWiring: w.swapped ? '바꿈' : '처음',
    gapCm: w.d, coilMoveCm: V.settled ? Math.abs(sw.xt) : null, coilMoveDir: V.settled ? sw.dir : '흔들리는 중', coilPole: w.on ? sw.P : '없음',
    poleView: w.poleView, forceArrows: w.arrows,
    motorOn: m.on, motorCurrentA: m.I, motorMagnet: m.M === 2 ? '셈' : '보통', motorWiring: m.swapped ? '바꿈' : '처음',
    commutator: m.comm ? '정류자' : '이어진 고리', slowView: m.slow,
    rpm: V.rpm, rotDir: V.rpm === 0 ? '멈춤' : V.rdir > 0 ? '시계' : '반시계', turns: Math.floor(Math.abs(m.cum) / TAU), flips: m.flips, maxRpm: m.maxRpm,
    spkCurrent: sp.signal ? '신호' : V.hold > 0 ? '⇨' : V.hold < 0 ? '⇦' : '없음', spkLevel: sp.level === 'strong' ? '세게' : '약하게', spkFreqHz: sp.signal ? sp.freq : 0,
    sortPlaced: Object.keys(S.sort.placed).length, sortCorrect: Object.values(S.sort.result).filter(Boolean).length, sortTries: S.sort.tries,
    paused: app.paused, quality: app.quality,
  };
  S.rec.forEach((v, i) => { st[`rec${i}`] = v; });
  return st;
}
function flush() {
  dirty = false;
  observe();
  SimBridge.setState(bridgeState());
  checkMissions();
  renderPanel();
  guide && guide.refresh();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 150);

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) {
    app.wasPaused = app.paused; setPaused(true); endDrag(); holdEnd(); cardDrag = null;
    closeMissions(); closeRestart(); [elCur, elGap, elMCur].forEach(e => { e.disabled = true; });
  } else { [elCur, elGap, elMCur].forEach(e => { e.disabled = false; }); setPaused(app.wasPaused); }
  motorSound(0); signalSound();
  needDraw = true;
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 움직임 ═════════════ */
function stepSwing(dt) {
  const sw = swingNow(), xt = sw.xt;
  const dir = Math.sign(xt);
  if (xt !== V.lastXt) {
    if (Math.abs(xt - (V.lastXt ?? xt)) >= 0.05) { V.settled = false; const now = performance.now(); if (now - V.swayAt > 400) { sfx.jingle(); V.swayAt = now; } }
    if (dir !== 0 && dir !== V.lastDir) (dir > 0 ? sfx.attract : sfx.repel)();
    V.lastDir = dir; V.lastXt = xt;
    if (!V.settled) changed();
  }
  const w0 = TAU * 1.0, z = 0.35, n = Math.ceil(dt / 0.01), h = dt / n;
  for (let i = 0; i < n; i++) {
    V.Xv += (-w0 * w0 * (V.X - xt) - 2 * z * w0 * V.Xv) * h;
    V.X += V.Xv * h;
  }
  const close = Math.abs(V.X - xt) < 0.01 && Math.abs(V.Xv) < 0.05;
  if (close && !V.settled) { V.settled = true; V.X = xt; V.Xv = 0; addLog(); changed(); }
  else if (!close && V.settled && Math.abs(V.X - xt) > 0.02) { V.settled = false; changed(); }
  return !(close && V.X === xt);
}
function stepMotor(dtReal) {
  const m = S.motor, k = m.slow ? 0.1 : 1, dt = dtReal * k;
  const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n;
  for (let i = 0; i < n; i++) {
    const pA = motorPA();
    if (pA !== V.lastPA) {
      if (m.on && m.comm) { m.flips++; V.flashUntil = performance.now() + 300; if (m.slow) sound.tock(); changed(); }
      V.lastPA = pA;
    }
    const drive = motorDrive();
    m.omega += (drive - m.omega / TAU_M) * h;
    if (Math.abs(m.omega) < 0.05 && Math.abs(drive) < 0.3) m.omega = 0;
    const dth = m.omega * h;
    m.theta = ((m.theta + dth) % TAU + TAU) % TAU; m.cum += dth;
    // 미션 판정용 누적(한 방향으로 돈 각도)
    if (m.on && m.comm) V.accOn += Math.abs(dth); else V.accOn = 0;
    if (m.on && m.comm && m.slow) V.accSlow += Math.abs(dth); else V.accSlow = 0;
    if (m.on && m.omega < 0) V.accRev += -dth; else if (m.omega > 0.05 || !m.on) V.accRev = 0;
  }
  V.mt += dt;
  V.buf.push([V.mt, m.cum]);
  while (V.buf.length > 2 && V.buf[1][0] <= V.mt - 1) V.buf.shift();
  const b0 = V.buf[0], span = V.mt - b0[0];
  const rate = span > 0.05 ? (m.cum - b0[1]) / span : 0;
  const rpm = Math.round(Math.abs(rate) / TAU * 60);
  if (rpm !== V.rpm) { V.rpm = rpm; changed(); }
  V.rdir = Math.sign(rate);
  if (m.comm && rpm > m.maxRpm) { m.maxRpm = rpm; changed(); }
  const mf = S.mf;
  if (!mf.mOn && V.accOn >= TAU) { mf.mOn = true; changed(); }
  if (!mf.slow && V.accSlow >= TAU) { mf.slow = true; changed(); }
  if (!mf.rev && V.accRev >= TAU) { mf.rev = true; changed(); }
  if (m.on && !m.comm) {
    if (Math.abs(m.omega) > 0.3) V.noCMoved = true;
    if (V.noCMoved && m.omega === 0) V.noCStill += dtReal; else V.noCStill = 0;
    if (!mf.noC && V.noCStill >= 2) { mf.noC = true; changed(); }
  } else { V.noCMoved = false; V.noCStill = 0; }
  if (m.comm && rpm >= 100) V.fastT += dtReal; else V.fastT = 0;
  if (!mf.fast && V.fastT >= 1) { mf.fast = true; changed(); }
  motorSound(rpm > 0 ? clamp(rpm / 300, 0.05, 1) : 0);
  return m.omega !== 0 || rpm !== 0;
}
function stepSpk(dt) {
  const sp = S.spk, A = SPK_A[sp.level];
  V.st += dt;
  if (sp.signal) {
    V.phase += TAU * (sp.freq / 100) * dt;
    V.y = A * Math.sin(V.phase); V.yv = 0;
    sp.sigTime += dt;
  } else {
    const w0 = TAU * 2.5, z = 0.55, n = Math.ceil(dt / 0.005), h = dt / n, tgt = V.hold * A;
    for (let i = 0; i < n; i++) { V.yv += (-w0 * w0 * (V.y - tgt) - 2 * z * w0 * V.yv) * h; V.y += V.yv * h; }
    if (V.hold) {
      V.holdT += dt;
      if (V.holdT >= 0.3) { if (V.hold > 0 && !sp.pushedA) { sp.pushedA = true; changed(); } if (V.hold < 0 && !sp.pushedB) { sp.pushedB = true; changed(); } }
    }
  }
  V.hist.push([V.st, V.y]);
  while (V.hist.length > 2 && V.hist[0][0] < V.st - 1.3) V.hist.shift();
  signalSound();
  const moving = sp.signal || V.hold || Math.abs(V.yv) > 1e-3 || Math.abs(V.y) > 1e-3 || V.hist.some(h => Math.abs(h[1]) > 1e-3);
  return moving;
}
let last = performance.now(), lastUi = 0, lastSlow = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const run = !app.paused && !app.locked;
  if (CW < 20) resize();
  let anim = false;
  if (run) {
    if (app.tab === '1') anim = stepSwing(dt);
    else if (app.tab === '2') anim = stepMotor(dt);
    else anim = stepSpk(dt);
    if (app.tab === '3' && (S.spk.signal || V.hold) && now - lastUi > 200) { lastUi = now; changed(); }
  }
  // 그네 흔들림·전동기 회전·진동판 떨림·꼬리표·애니메이션 중에만 다시 그림
  const extra = V.flip || V.magDrag || V.coilDrag || (V.tag && V.tag.until > now) || now < V.flashUntil + 600
    || (app.tab === '1' && S.swing.on && S.swing.poleView) || (app.tab === '2' && S.motor.on);
  const sk = S.swing.swapped ? 1 : 0;
  if (Math.abs(V.swapK - sk) > 0.001) { V.swapK += clamp(sk - V.swapK, -dt * 2.4, dt * 2.4); anim = true; } else V.swapK = sk;
  if (V.tag && V.tag.until <= now) { V.tag = null; needDraw = true; }
  if (needDraw || anim || (extra && now - lastSlow > 33)) { lastSlow = now; draw(now); }
  requestAnimationFrame(frame);
}

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-2-7-3-02-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return { tab: app.tab, quality: app.quality, missions: [...MDONE], s: { ...S, motor: { ...S.motor, omega: 0 } } };
}
/** 저장값을 기본값 모양에 맞춰 넣기(모양이 다른 값은 버림) */
function mergeShape(base, src) {
  if (!src || typeof src !== 'object') return base;
  for (const k of Object.keys(base)) {
    const b = base[k], s = src[k];
    if (s === undefined || s === null) continue;
    if (Array.isArray(b)) { if (Array.isArray(s)) base[k] = s; }
    else if (b && typeof b === 'object') base[k] = Object.keys(b).length ? mergeShape(b, s) : (typeof s === 'object' ? s : b);
    else if (typeof s === typeof b) base[k] = s;
  }
  return base;
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    if (d.s && !d.keepMissions) {
      const b = mergeShape(freshS(), d.s);
      const w = b.swing;
      w.I = clamp(Math.round(w.I * 2) / 2, 0.5, 2); w.d = clamp(snapHalf(w.d), D_MIN, D_MAX); w.M = w.M === 2 ? 2 : 1; w.pole = w.pole === 'S' ? 'S' : 'N';
      b.rec = [0, 1, 2, 3, 4].map(i => (CHOICES.includes(b.rec[i]) ? b.rec[i] : ''));
      b.log = b.log.filter(r => r && typeof r.I === 'number' && typeof r.d === 'number').slice(0, 6);
      const m = b.motor; m.I = clamp(Math.round(m.I), 1, 3); m.M = m.M === 2 ? 2 : 1; m.omega = 0; m.theta = ((+m.theta || START_TH) % TAU + TAU) % TAU;
      b.spk.level = b.spk.level === 'strong' ? 'strong' : 'weak'; b.spk.freq = b.spk.freq === 400 ? 400 : 200;
      Object.keys(b.sort.placed).forEach(k => { if (!DEV[k] || !['use', 'no'].includes(b.sort.placed[k])) delete b.sort.placed[k]; });
      b.sub = b.sub === 'cmp' ? 'cmp' : 'rec';
      S = b;
      const sw = swingNow(); V.X = sw.xt; V.lastXt = sw.xt; V.lastDir = Math.sign(sw.xt);
    }
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
// [처음부터]: 고르기 — 실험만 처음으로(미션 기록 유지) / 미션 기록까지 모두 지우기 / 취소
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeRestart(); });

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
$('#intro').hidden = S.introClosed;
syncMute();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: t => document.querySelector(`.tab[data-tab="${t}"]`), tabName: t => GROUPS.find(x => x.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
V.lastPA = motorPA();
if (V.lastXt === undefined) { V.lastXt = 0; }
setTab(restored && ['1', '2', '3'].includes(restored.tab) ? restored.tab : '1', true);
resize(); observe(); checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 점검용 (모형 함수와 현재 상태만)
window.__sim = { get guide() { return guide; }, app, get S() { return S; }, V, MDONE, swingX, swingNow, motorPA, motorDrive, bridgeState, setTab, setGap, GW, GM, GP, magnetGeom, coilPos, CARD_EL, cmpPairs };
