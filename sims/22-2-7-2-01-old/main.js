// 22-2-7-2-01-old 옴의 법칙 — 니크롬선 측정 실험대 + 전자 충돌 돋보기 + 물질 분류
import { sound } from '../../lib/sound.js';
import { clamp, paintRange, toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { VW, VH, L1, L3, drawLab, drawZoom, drawMat, drawGraph, makeZoom, zoomGeo } from './draw.js';

const UNIT = '22-2-7-2-01-old';
SimBridge.init(UNIT);

/* ═════════════ 모형 (설계서 '화면에 나오는 모든 수치' 그대로) ═════════════ */
const STEP = 1.5, VMAX = 6;                                   // 전원 전압 0~6.0 V, 1.5 V 단계
const VOLTS = [1.5, 3.0, 4.5, 6.0];                           // 기록표 행
const R_WIRE = { long: { thin: 50, thick: 25 }, short: { thin: 25, thick: 12.5 } };   // 니크롬선 모형 저항 (Ω)
const r2 = v => Math.round(v * 100) / 100;
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
const f2 = v => r2(v).toFixed(2);
/** 옴의 법칙: 전류의 세기 = 전압 ÷ 저항 (A, 소수 둘째 자리 반올림 표시) */
const current = (V, R) => (R > 0 && isFinite(R) ? V / R : 0);
const fmtR = R => (Number.isInteger(R) ? String(R) : R.toFixed(1));
// ③ 시료 — 전지 3.0 V + 보호 저항 10 Ω + 시료 (시료 저항은 모형값, 화면에는 숫자로 안 보임)
const BAT = 3.0, R_PROTECT = 10;
const SAMPLES = [   // 선반 순서(무리 짓지 않음)
  { n: '은', R: 0 }, { n: '고무', R: Infinity }, { n: '구리', R: 0 }, { n: '나무', R: Infinity }, { n: '규소', R: 20 },
  { n: '철', R: 0 }, { n: '플라스틱', R: Infinity }, { n: '알루미늄', R: 0 }, { n: '유리', R: Infinity },
];
const SNAMES = SAMPLES.map(s => s.n);
const sampleI = n => { const s = SAMPLES.find(x => x.n === n); return s ? current(BAT, R_PROTECT + s.R) : 0; };
/** '흐름' 막대 단계: I ≥ 0.25 잘 흐름, 0.05 ≤ I < 0.25 조금 흐름, I < 0.05 거의 흐르지 않음 */
const flowLevel = I => (I >= 0.25 ? '잘 흐름' : I >= 0.05 ? '조금 흐름' : '거의 흐르지 않음');
const BOX_OF_LEVEL = { '잘 흐름': '도체', '조금 흐름': '반도체', '거의 흐르지 않음': '부도체' };   // 교과서 정의(전류가 잘/거의/중간)
const boxOf = n => BOX_OF_LEVEL[flowLevel(r2(sampleI(n)))];

/* ═════════════ 상태 ═════════════ */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const app = { tab: '1', paused: false, quality: 'high', locked: false, wasPaused: false };
const freshS = () => ({
  sensA: false, sensV: false, wire: 'long', V1: 0, sw1: false, onSeen: false,
  table: { long: [null, null, null, null], short: [null, null, null, null] },
  sum: ['', '', ''], sumOk: [false, false, false], sumDone: false, sumTries: 0,
  ohmInput: '', ohmOk: false, ohmTries: 0,
  zLen: 'long', zThick: 'thin', V2: 0, zSeen: {}, lenOk: false, thickOk: false, zoomT: 0, zoomSeen: false, eIn: 0,
  sw3: false, sample: '', tested: [], sortBox: {}, sortOk: false, sortTries: 0, retry: [],
  cable: { core: '', skin: '' }, cableOk: false,
  introClosed: false, glowTold: false,
});
let S = freshS();
const V = {   // 화면 움직임(저장 안 함)
  drag: null, knob: null, tag: null, hotSlot: null, phase: 0, glow: 0, sw1Ang: 0.7, sw3Ang: 0.7,
  Z: makeZoom(), hover3: false, zoomSnd: false,
};
const R1 = () => R_WIRE[S.wire].thin;
const I1 = () => r2(current(S.V1, R1()));                       // ① 전류 센서 값(스위치 닫힘일 때)
const circuit1 = () => S.sw1 && S.sensA && S.sensV;
const R2 = () => R_WIRE[S.zLen][S.zThick];
const I2 = () => r2(current(S.V2, R2()));
const I3 = () => (S.sw3 && S.sample ? r2(sampleI(S.sample)) : 0);
const colFull = w => S.table[w].every(v => v != null);

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  grab() { tone({ freq: 700, freq2: 820, type: 'sine', dur: 0.06, vol: 0.1 }); },
  snap() { tone({ freq: 2100, freq2: 1300, type: 'square', dur: 0.03, vol: 0.07 }); [880, 1320].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.1, vol: 0.12, delay: 0.03 + i * 0.06 })); },
  bad() { tone({ freq: 220, type: 'sine', dur: 0.2, vol: 0.16 }); },
  sw(on) { tone({ freq: on ? 1900 : 1300, freq2: on ? 800 : 600, type: 'square', dur: 0.03, vol: 0.09 }); noise({ dur: 0.05, from: 3500, to: 1500, vol: 0.12 }); },
  dial(v) { tone({ freq: 1200 + v * 120, type: 'square', dur: 0.015, vol: 0.05 }); tone({ freq: 900 + v * 80, type: 'triangle', dur: 0.04, vol: 0.08 }); },
  rec() { sound.shutter(); tone({ freq: 1400, type: 'sine', dur: 0.06, vol: 0.12, delay: 0.12 }); },
  line() { noise({ dur: 0.45, from: 500, to: 2600, vol: 0.08 }); },
  swap() { tone({ freq: 1700, freq2: 1100, type: 'triangle', dur: 0.05, vol: 0.16 }); noise({ dur: 0.05, from: 2600, to: 1200, vol: 0.08 }); },
  sizzle() { noise({ dur: 0.5, from: 5000, to: 2500, vol: 0.05 }); },
  taps() { for (let i = 0; i < 4; i++) tone({ freq: 1500 + i * 120, type: 'triangle', dur: 0.03, vol: 0.06, delay: i * 0.11 }); },
  clack() { tone({ freq: 1800, freq2: 900, type: 'square', dur: 0.025, vol: 0.07 }); tone({ freq: 700, type: 'triangle', dur: 0.08, vol: 0.12, delay: 0.02 }); },
  drop() { tone({ freq: 360, freq2: 260, type: 'sine', dur: 0.1, vol: 0.18 }); },
  right() { [784, 1175].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.28, vol: 0.13, delay: i * 0.1 })); },
  wrong() { tone({ freq: 240, freq2: 200, type: 'triangle', dur: 0.32, vol: 0.16 }); },
  mission() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.32, vol: 0.12, delay: i * 0.08 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.42, vol: 0.13, delay: i * 0.09 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.45 }); },
  tab() { sound.whoosh(); tone({ freq: 740, freq2: 980, type: 'sine', dur: 0.08, vol: 0.06 }); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
};
// 전류가 흐르는 동안 아주 작은 웅웅거림(음량 ∝ 전류)
let hum = null;
function humSet(level) {
  const ctx = sound.ctx;
  if (level > 0 && sound.ready && !app.paused && !app.locked) {
    if (!hum) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 100;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
      const gg = ctx.createGain(); gg.gain.value = 0.0001;
      o.connect(lp).connect(gg).connect(sound.master); o.start(); hum = { o, gg };
    }
    hum.gg.gain.setTargetAtTime(0.004 + 0.028 * Math.min(1, level), ctx.currentTime, 0.1);
  } else if (hum) {
    const n = ctx.currentTime; hum.gg.gain.setTargetAtTime(0.0001, n, 0.05); hum.o.stop(n + 0.35); hum = null;
  }
}

/* ═════════════ 캔버스 (가상 좌표 800×520 → 화면) ═════════════ */
const cv = $('#stage'), g = cv.getContext('2d');
let CW = 0, CH = 0, dpr = 1, K = 1, OX = 0, OY = 0, needDraw = true;
function resize() {
  const r = $('#stageWrap').getBoundingClientRect();
  dpr = app.quality === 'high' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  CW = Math.max(10, r.width); CH = Math.max(10, r.height);
  cv.width = Math.round(CW * dpr); cv.height = Math.round(CH * dpr);
  K = Math.min(CW / VW, CH / VH); OX = (CW - VW * K) / 2; OY = (CH - VH * K) / 2;
  needDraw = true;
}
new ResizeObserver(() => { resize(); draw(performance.now()); }).observe($('#stageWrap'));
const toVirt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - OX) / K, y: (e.clientY - r.top - OY) / K }; };
const toView = (x, y) => { const r = cv.getBoundingClientRect(); return { x: r.left + OX + x * K, y: r.top + OY + y * K }; };

function draw(now) {
  if (CW < 20) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#e6ecf3'; g.fillRect(0, 0, CW, CH);
  g.setTransform(dpr * K, 0, 0, dpr * K, dpr * OX, dpr * OY);
  const hq = app.quality === 'high';
  if (app.tab === '1') {
    drawLab(g, { wire: S.wire, V: S.V1, on: circuit1(), sensA: S.sensA, sensV: S.sensV, drag: V.drag, I: I1(), hq, now,
      swAng: V.sw1Ang, phase: V.phase, glow: V.glow, hotSlot: V.hotSlot, paused: app.paused, tag: V.tag });
  } else if (app.tab === '2') {
    const geo = zoomGeo(S.zLen, S.zThick);
    V.Z.setup(geo, zoomCount());
    drawZoom(g, { len: S.zLen, thick: S.zThick, V: S.V2, I: I2(), Z: V.Z, geo, inN: S.eIn, outN: S.eIn, hq, now,
      paused: app.paused, tag: V.tag, Rtxt: S.ohmOk ? `${fmtR(R2())} Ω` : '? Ω' });
  } else {
    drawMat(g, { on: S.sw3, sample: S.sample, I: I3(), hq, now, swAng: V.sw3Ang, phase: V.phase, paused: app.paused,
      hover: V.hover3, level: S.sw3 && S.sample ? flowLevel(I3()) : '—', tag: V.tag });
  }
  needDraw = false;
}
const zoomCount = () => { const geo = zoomGeo(S.zLen, S.zThick); const n = Math.round(geo.cols * geo.rows * 0.6); return app.quality === 'high' ? n : Math.ceil(n / 2); };
function tagAt(text, x, y, ms = 1600, warn = false) { V.tag = { text, x, y, until: performance.now() + ms, warn }; needDraw = true; }

/* ═════════════ 그래프 캔버스 ═════════════ */
const gcv = $('#graph'), gg2 = gcv.getContext('2d');
let GW = 0, GH = 0, gdpr = 1;
function resizeGraph() {
  const r = gcv.parentElement.getBoundingClientRect();
  gdpr = Math.min(2, window.devicePixelRatio || 1);
  GW = Math.max(10, r.width); GH = Math.max(10, r.height);
  gcv.width = Math.round(GW * gdpr); gcv.height = Math.round(GH * gdpr);
  drawG();
}
new ResizeObserver(resizeGraph).observe(gcv.parentElement);
function drawG() {
  if (GW < 30 || GH < 30) return;
  gg2.setTransform(gdpr, 0, 0, gdpr, 0, 0);
  drawGraph(gg2, GW, GH, { long: S.table.long, short: S.table.short, live: circuit1() && S.V1 > 0 ? [S.V1, I1()] : null, liveWire: S.wire });
}

/* ═════════════ ① 조작 ═════════════ */
const inBox = (p, b, pad = 0) => Math.abs(p.x - b.x) <= b.w / 2 + pad && Math.abs(p.y - b.y) <= b.h / 2 + pad;
const sensorPos = k => (k === 'A' && S.sensA ? L1.slotA : k === 'V' && S.sensV ? L1.slotV(S.wire) : { ...L1.home[k], w: 78, h: 58 });
function setV1(v, user = true) {
  v = clamp(Math.round(v / STEP) * STEP, 0, VMAX);
  if (v === S.V1) { if (user) sound.softLow(); return; }
  S.V1 = v; sfx.dial(v); changed();
}
function setSw1(on) {
  if (on && !(S.sensA && S.sensV)) {
    toast('센서를 먼저 연결해요'); sfx.bad();
    tagAt('센서를 먼저 연결해요', (L1.sw.x1 + L1.sw.x2) / 2, L1.topY - 40, 1600, true); return;
  }
  if (S.sw1 === on) return;
  S.sw1 = on; sfx.sw(on); changed();
}
function chooseWire(w) {
  if (w === S.wire) return;
  const was = S.sw1 || S.V1 > 0;
  S.wire = w; S.sw1 = false; S.V1 = 0;
  sfx.swap();
  toast(was ? '니크롬선을 바꿀 때는 스위치를 열어요 — 스위치를 열고 전압을 0 V로 돌렸어요' : `${w === 'long' ? '긴' : '짧은'} 니크롬선으로 바꿨어요`, 3000);
  changed();
}
function record() {
  if (!circuit1() || S.V1 < STEP) { sound.softLow(); return; }
  const k = VOLTS.indexOf(S.V1); if (k < 0) return;
  const was = colFull(S.wire);
  S.table[S.wire][k] = I1();
  sfx.rec();
  flashCell = `${S.wire}-${k}`;
  if (!was && colFull(S.wire)) { setTimeout(() => sfx.line(), 250); toast(`${S.wire === 'long' ? '긴' : '짧은'} 니크롬선 4점 완료 — 그래프에 직선이 그려졌어요`, 2800); }
  changed(); save.saveNow(snapshot);
}
let flashCell = '';
$$('.wchip').forEach(b => b.addEventListener('click', guard(() => chooseWire(b.dataset.wire))));
$('#btnSw1').addEventListener('click', guard(() => setSw1(!S.sw1)));
$('#vDown').addEventListener('click', guard(() => setV1(S.V1 - STEP)));
$('#vUp').addEventListener('click', guard(() => setV1(S.V1 + STEP)));
$('#volt1').addEventListener('input', guard(e => setV1(+e.target.value)));
$('#btnRec').addEventListener('click', guard(record));

// 캔버스: 센서 끌기, 스위치, 손잡이, 돋보기 누르기, ③ 스위치
cv.addEventListener('pointerdown', e => {
  if (app.locked) return;
  cv.focus({ preventScroll: true });
  const p = toVirt(e);
  if (app.tab === '1') {
    for (const k of ['A', 'V']) {
      const b = sensorPos(k);
      if (inBox(p, b, 6)) {
        const att = k === 'A' ? S.sensA : S.sensV;
        if (att) {
          tagAt(k === 'A' ? '전류 센서: 니크롬선 앞뒤 어디에 달아도 같은 값이에요' : '전압 센서: 니크롬선 양 끝 사이의 전압을 재요', b.x, b.y - 46, 2200);
          sound.soft(); return;
        }
        V.drag = { kind: k, x: b.x, y: b.y, dx: p.x - b.x, dy: p.y - b.y };
        cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); sfx.grab(); needDraw = true; return;
      }
    }
    if (inBox(p, { x: L1.swHit.x + L1.swHit.w / 2, y: L1.swHit.y + L1.swHit.h / 2, w: L1.swHit.w, h: L1.swHit.h }, 4)) { setSw1(!S.sw1); return; }
    const k = L1.knob;
    if (Math.hypot(p.x - k.x, p.y - k.y) < k.r + 10) {
      V.knob = { x0: p.x, y0: p.y, v0: S.V1 }; cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); return;
    }
  } else if (app.tab === '2') {
    const hit = V.Z.pick(p.x, p.y);
    if (hit) {
      tagAt(hit === 'a' ? '원자는 제자리에서 떨기만 해요' : '전자는 원자와 부딪히며 (+)쪽으로 나아가요', p.x, p.y - 26, 1600);
      sound.soft(); S.zoomPicked = true; changed();
    }
  } else {
    if (inBox(p, { x: L3.swHit.x + L3.swHit.w / 2, y: L3.swHit.y + L3.swHit.h / 2, w: L3.swHit.w, h: L3.swHit.h }, 4)) { setSw3(!S.sw3); return; }
    const D = L3.drop;
    if (selCard && p.x > D.x && p.x < D.x + D.w && p.y > D.y && p.y < D.y + D.h) { placeSample(selCard); selCard = null; renderShelf(); }
  }
});
cv.addEventListener('pointermove', e => {
  const p = toVirt(e);
  if (V.drag) {
    V.drag.x = clamp(p.x - V.drag.dx, 30, VW - 30); V.drag.y = clamp(p.y - V.drag.dy, 30, VH - 30);
    const sA = L1.slotA, sV = L1.slotV(S.wire);
    V.hotSlot = !S.sensA && inBox(V.drag, sA, 40) ? 'A' : !S.sensV && inBox(V.drag, sV, 40) ? 'V' : null;
    needDraw = true; return;
  }
  if (V.knob) {
    const d = (p.x - V.knob.x0) - (p.y - V.knob.y0);
    setV1(V.knob.v0 + Math.round(d / 26) * STEP, false); return;
  }
  if (app.tab === '1') {
    const over = ['A', 'V'].some(k => inBox(p, sensorPos(k), 6) && !(k === 'A' ? S.sensA : S.sensV));
    const pt = inBox(p, { x: L1.swHit.x + L1.swHit.w / 2, y: L1.swHit.y + L1.swHit.h / 2, w: L1.swHit.w, h: L1.swHit.h }) || Math.hypot(p.x - L1.knob.x, p.y - L1.knob.y) < L1.knob.r + 10;
    cv.classList.toggle('grab', over && !app.locked); cv.classList.toggle('point', pt && !over && !app.locked);
  } else if (app.tab === '3') {
    cv.classList.toggle('point', inBox(p, { x: L3.swHit.x + L3.swHit.w / 2, y: L3.swHit.y + L3.swHit.h / 2, w: L3.swHit.w, h: L3.swHit.h }) && !app.locked);
  } else cv.classList.remove('grab', 'point');
});
function endDrag() {
  if (V.knob) { V.knob = null; cv.classList.remove('grabbing'); }
  if (!V.drag) return;
  const d = V.drag; V.drag = null; V.hotSlot = null; cv.classList.remove('grabbing');
  const sA = L1.slotA, sV = L1.slotV(S.wire);
  const nearA = !S.sensA && inBox(d, sA, 40), nearV = !S.sensV && inBox(d, sV, 40);
  if (d.kind === 'A' && nearA) { S.sensA = true; sfx.snap(); toast('전류 센서를 니크롬선과 한 줄로(직렬) 연결했어요'); }
  else if (d.kind === 'V' && nearV) { S.sensV = true; sfx.snap(); toast('전압 센서를 니크롬선 양 끝에(병렬) 연결했어요'); }
  else if (d.kind === 'A' && nearV) { sfx.bad(); tagAt('전류 센서는 니크롬선과 한 줄로(직렬) 연결해요', sV.x, sV.y - 50, 2400, true); }
  else if (d.kind === 'V' && nearA) { sfx.bad(); tagAt('전압 센서는 니크롬선 양 끝에(병렬) 연결해요', sA.x + 80, sA.y - 50, 2400, true); }
  else { sound.softLow(); }
  changed();
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('keydown', e => {
  if (app.locked) return;
  const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  if (app.tab === '1') setV1(S.V1 + d * STEP);
  else if (app.tab === '2') setV2(S.V2 + d * STEP);
});

/* ═════════════ ① 정리하기 ═════════════ */
const SUM_OPTS = [['긴 니크롬선', '짧은 니크롬선', '같다'], ['그대로', '2배', '4배', '절반'], ['커진다', '작아진다', '같다']];
/** 기록표 값으로 판정(화면에 보이는 측정값과 같은 근거) */
function sumJudge() {
  const L = S.table.long, Sh = S.table.short, k = 1;    // 3.0 V 행으로 비교, 비율은 1.5 V → 3.0 V
  const cmp = (a, b) => (a > b ? 1 : a < b ? -1 : 0);
  const c = cmp(Sh[k], L[k]);
  const ratio = L[1] / L[0];
  const near = [['그대로', 1], ['2배', 2], ['4배', 4], ['절반', 0.5]].sort((a, b) => Math.abs(Math.log(a[1] / ratio)) - Math.abs(Math.log(b[1] / ratio)))[0][0];
  return [
    S.sum[0] === (c > 0 ? SUM_OPTS[0][1] : c < 0 ? SUM_OPTS[0][0] : SUM_OPTS[0][2]),
    S.sum[1] === near,
    S.sum[2] === (c > 0 ? SUM_OPTS[2][1] : c < 0 ? SUM_OPTS[2][0] : SUM_OPTS[2][2]),
  ];
}
let sumMsg = { text: '', ok: false };
$$('.sumrow').forEach(row => row.querySelectorAll('.chip').forEach(c => c.addEventListener('click', guard(() => {
  const q = +row.dataset.q;
  if (!(colFull('long') && colFull('short'))) { toast('두 니크롬선을 4번씩 기록하면 고를 수 있어요'); sound.softLow(); return; }
  if (S.sumDone) return;
  S.sum[q] = S.sum[q] === c.dataset.v ? '' : c.dataset.v; S.sumOk[q] = false; sumMsg = { text: '', ok: false };
  sound.record(); changed();
}))));
$('#btnSum').addEventListener('click', guard(() => {
  if (!(colFull('long') && colFull('short'))) { sumMsg = { text: '먼저 두 니크롬선을 4번씩 기록해요.', ok: false }; sound.softLow(); changed(); return; }
  if (S.sumDone) return;
  if (S.sum.some(v => !v)) { sumMsg = { text: '세 줄을 모두 골라요.', ok: false }; sound.softLow(); changed(); return; }
  S.sumTries++;
  const res = sumJudge(); S.sumOk = res;
  if (res.every(Boolean)) { S.sumDone = true; sumMsg = { text: '✓ 그래프와 기록표에 맞게 정리했어요!', ok: true }; sfx.right(); }
  else {
    sumMsg = { text: '그래프에서 두 선을 다시 비교해 봐요.', ok: false }; sfx.wrong();
    $$('.sumrow').forEach((r, i) => { if (!res[i]) { r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); } });
  }
  changed(); save.saveNow(snapshot);
}));

/* ═════════════ ② 조작 ═════════════ */
function setV2(v) {
  v = clamp(Math.round(v / STEP) * STEP, 0, VMAX);
  if (v === S.V2) return;
  S.V2 = v; sfx.dial(v); changed();
}
$('#volt2').addEventListener('input', guard(e => setV2(+e.target.value)));
$$('.zl').forEach(b => b.addEventListener('click', guard(() => { if (S.zLen !== b.dataset.len) { S.zLen = b.dataset.len; sfx.swap(); changed(); } })));
$$('.zt').forEach(b => b.addEventListener('click', guard(() => { if (S.zThick !== b.dataset.thick) { S.zThick = b.dataset.thick; sfx.swap(); changed(); } })));
let ohmMsg = { text: '', ok: false };
$('#ohmInput').addEventListener('input', guard(e => { S.ohmInput = e.target.value.trim(); ohmMsg = { text: '', ok: false }; changed(); }));
$('#ohmInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#btnOhm').click(); } });
/** 기록표(긴 니크롬선)의 전압 ÷ 전류 — 측정값에서 바로 계산 */
const ohmRows = () => S.table.long.map((I, k) => (I ? VOLTS[k] / I : null));
$('#btnOhm').addEventListener('click', guard(() => {
  if (!colFull('long')) { ohmMsg = { text: '① 탭에서 긴 니크롬선을 먼저 4번 기록해요.', ok: false }; sound.softLow(); changed(); return; }
  if (S.ohmOk) return;
  const x = parseFloat(String(S.ohmInput).replace(',', '.'));
  if (!isFinite(x)) { ohmMsg = { text: '계산한 값을 숫자로 넣어요.', ok: false }; sound.softLow(); changed(); return; }
  S.ohmTries++;
  const rows = ohmRows(), e = rows.reduce((a, b) => a + b, 0) / rows.length;
  if (Math.abs(x - e) <= 1) { S.ohmOk = true; ohmMsg = { text: '✓ 맞아요! 네 줄 모두 같은 값이에요 — 전압을 바꿔도 저항은 그대로예요.', ok: true }; sfx.right(); }
  else { ohmMsg = { text: '다시 계산해 봐요. 전압(V)을 전류(A)로 나누어요. 단위는 Ω', ok: false }; sfx.wrong(); }
  changed(); save.saveNow(snapshot);
}));

/* ═════════════ ③ 시료 선반·분류·도선 ═════════════ */
const ICONS = {
  은: '<circle cx="17" cy="15" r="9" fill="none" stroke="#a7afb9" stroke-width="4"/><circle cx="17" cy="6" r="3" fill="#e8f4ff" stroke="#9aa1ab"/>',
  구리: '<g fill="none" stroke="#c46a32" stroke-width="2.4"><ellipse cx="17" cy="15" rx="12" ry="9"/><ellipse cx="17" cy="15" rx="8" ry="6"/><ellipse cx="17" cy="15" rx="4" ry="3"/></g>',
  철: '<g fill="#7d848d"><rect x="6" y="13" width="20" height="4" rx="1"/><rect x="25" y="10" width="4" height="10" rx="1"/><path d="M6 13 L1 15 L6 17Z"/></g>',
  알루미늄: '<rect x="8" y="3" width="18" height="24" rx="4" fill="#c9ced6" stroke="#8f98a6" stroke-width="1.5"/><rect x="8" y="10" width="18" height="8" fill="#e05050" opacity=".7"/>',
  고무: '<path d="M9 27 V12 a3 3 0 0 1 6 0 V8 a3 3 0 0 1 6 0 V12 a3 3 0 0 1 6 0 V22 q0 5 -6 5Z" fill="#d6453a"/>',
  플라스틱: '<rect x="4" y="10" width="26" height="15" rx="2" fill="#3f7fd6"/><g fill="#6ea0e6"><rect x="7" y="5" width="6" height="6" rx="1"/><rect x="21" y="5" width="6" height="6" rx="1"/></g>',
  나무: '<rect x="3" y="8" width="28" height="16" rx="2" fill="#c99a62"/><g fill="none" stroke="#8a6333" stroke-width="1.2"><path d="M3 13 q14 -4 28 1"/><path d="M3 19 q14 3 28 -1"/></g>',
  유리: '<path d="M9 4 H25 L23 27 H11Z" fill="rgba(190,225,245,.8)" stroke="#7fb2cf" stroke-width="1.5"/><rect x="12" y="7" width="3" height="16" fill="#fff" opacity=".7"/>',
  규소: '<circle cx="17" cy="15" r="12" fill="#4b566a"/><g stroke="#8ea0bf" stroke-width=".8"><path d="M9 9 H25 M7 13 H27 M7 17 H27 M9 21 H25 M11 5 V25 M15 3 V27 M19 3 V27 M23 5 V25"/></g>',
};
const cardEl = {};
SAMPLES.forEach(s => {
  const b = document.createElement('button');
  b.className = 'scard'; b.dataset.s = s.n; b.setAttribute('aria-label', `시료 ${s.n} 카드`);
  b.innerHTML = `<svg viewBox="0 0 34 30" aria-hidden="true">${ICONS[s.n]}</svg><span>${s.n}</span>`;
  cardEl[s.n] = b;
});
let selCard = null, cardDrag = null;
function placeSample(n) {
  if (S.sample === n) return;
  S.sample = n; sfx.clack();
  if (!S.sw3) toast('스위치를 닫으면 전류계에 값이 나와요');
  changed();
}
function setSw3(on) { if (S.sw3 === on) return; S.sw3 = on; sfx.sw(on); changed(); }
function putInBox(n, box) {
  if (!S.tested.includes(n)) { toast('먼저 집게에 끼워 전류를 재어 봐요'); sfx.bad(); return false; }
  if (S.sortOk) return false;
  if (box) S.sortBox[n] = box; else delete S.sortBox[n];
  S.retry = S.retry.filter(x => x !== n); sortMsg = { text: '', ok: false };
  sfx.drop(); changed(); return true;
}
const overEl = (sel, x, y) => $$(sel).find(el => { const r = el.getBoundingClientRect(); return r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null;
function overDrop(x, y) {
  const r = cv.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
  const p = toVirt({ clientX: x, clientY: y }), D = L3.drop;
  return p.x > D.x - 40 && p.x < D.x + D.w + 40 && p.y > D.y - 60 && p.y < D.y + D.h + 30;
}
Object.values(cardEl).forEach(b => {
  b.addEventListener('pointerdown', e => {
    if (app.locked) return;
    cardDrag = { n: b.dataset.s, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
    b.setPointerCapture(e.pointerId);
  });
  b.addEventListener('pointermove', e => {
    if (!cardDrag) return;
    if (!cardDrag.moved && Math.hypot(e.clientX - cardDrag.x0, e.clientY - cardDrag.y0) > 6) {
      cardDrag.moved = true;
      const gh = b.cloneNode(true); gh.classList.add('ghost'); gh.classList.remove('sel', 'inclip', 'retry'); document.body.appendChild(gh); cardDrag.ghost = gh;
      sfx.grab();
    }
    if (cardDrag.ghost) {
      Object.assign(cardDrag.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
      $$('.sbox').forEach(s => s.classList.remove('over'));
      const bx = overEl('.sbox', e.clientX, e.clientY); if (bx) bx.classList.add('over');
      const h = overDrop(e.clientX, e.clientY); if (h !== V.hover3) { V.hover3 = h; needDraw = true; }
    }
  });
  const up = e => {
    if (!cardDrag) return;
    const d = cardDrag; cardDrag = null;
    $$('.sbox').forEach(s => s.classList.remove('over'));
    if (V.hover3) { V.hover3 = false; needDraw = true; }
    if (!d.moved) return;
    d.ghost.remove(); b.dataset.noclick = '1'; setTimeout(() => { delete b.dataset.noclick; }, 0);
    const bx = overEl('.sbox', e.clientX, e.clientY);
    if (bx) putInBox(d.n, bx.dataset.box);
    else if (overDrop(e.clientX, e.clientY)) placeSample(d.n);
    else if (overEl('#shelf', e.clientX, e.clientY) && S.sortBox[d.n]) putInBox(d.n, null);
    else sound.softLow();
    selCard = null; renderShelf();
  };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.addEventListener('click', guard(() => {
    if (b.dataset.noclick) return;
    selCard = selCard === b.dataset.s ? null : b.dataset.s; sound.soft();
    if (selCard) toast(`${selCard} — 집게 사이(점선)나 분류 상자를 눌러 놓아요`);
    renderShelf();
  }));
});
$$('.sbox').forEach(bx => bx.addEventListener('click', guard(e => {
  if (e.target.closest('.scard')) return;
  if (!selCard) { toast('선반의 잰 시료 카드를 끌어 와요'); sound.softLow(); return; }
  putInBox(selCard, bx.dataset.box); selCard = null; renderShelf();
})));
$('#shelf').addEventListener('click', guard(e => {
  if (e.target.closest('.scard') || !selCard || !S.sortBox[selCard]) return;
  putInBox(selCard, null); selCard = null; renderShelf();
}));
$('#btnSw3').addEventListener('click', guard(() => setSw3(!S.sw3)));
$('#btnUnclip').addEventListener('click', guard(() => { if (!S.sample) { sound.softLow(); toast('집게에 끼운 시료가 없어요'); return; } S.sample = ''; sfx.drop(); changed(); }));
let sortMsg = { text: '', ok: false };
$('#btnSort').addEventListener('click', guard(() => {
  if (S.sortOk) return;
  const inBoxN = SNAMES.filter(n => S.sortBox[n]).length;
  if (inBoxN < SNAMES.length) { sortMsg = { text: `9가지를 모두 상자에 넣고 확인해요 (지금 ${inBoxN}/9)`, ok: false }; sound.softLow(); changed(); return; }
  S.sortTries++;
  const bad = SNAMES.filter(n => S.sortBox[n] !== boxOf(n));
  if (!bad.length) { S.sortOk = true; S.retry = []; sortMsg = { text: '✓ 모두 맞아요! 전류가 흐르는 정도로 물질을 나눴어요.', ok: true }; sfx.right(); }
  else {
    bad.forEach(n => { delete S.sortBox[n]; }); S.retry = bad;
    sortMsg = { text: `다시 생각해 봐요 — 선반으로 돌아간 ${bad.length}장의 전류를 다시 보세요.`, ok: false }; sfx.wrong();
  }
  changed(); save.saveNow(snapshot);
}));
// 도선 단면 이름표
let selTok = null, tokDrag = null;
function placeTok(part, name) {
  if (S.cableOk) return;
  S.cable[part] = name; sfx.clack();
  if (S.cable.core && S.cable.skin) {
    const ok = S.cable.core === boxOf('구리') && S.cable.skin === boxOf('플라스틱');
    if (ok) { S.cableOk = true; useMsg = { text: '✓ 도선은 전류가 잘 흐르는 구리로, 겉은 전류가 밖으로 흐르지 않게 플라스틱으로 감싸요.', ok: true }; sfx.right(); }
    else { useMsg = { text: '전류가 흐르는 곳과 감싸는 곳은 어떤 물질일까요? 다시 붙여 봐요.', ok: false }; sfx.wrong(); }
  } else useMsg = { text: '', ok: false };
  changed();
}
let useMsg = { text: '', ok: false };
$$('.token').forEach(t => {
  t.addEventListener('pointerdown', e => { if (app.locked) return; tokDrag = { name: t.dataset.name, x0: e.clientX, y0: e.clientY, moved: false, ghost: null }; t.setPointerCapture(e.pointerId); });
  t.addEventListener('pointermove', e => {
    if (!tokDrag) return;
    if (!tokDrag.moved && Math.hypot(e.clientX - tokDrag.x0, e.clientY - tokDrag.y0) > 6) {
      tokDrag.moved = true; const gh = t.cloneNode(true); gh.classList.add('ghost'); document.body.appendChild(gh); tokDrag.ghost = gh;
    }
    if (tokDrag.ghost) {
      Object.assign(tokDrag.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
      $$('.slot2').forEach(s => s.classList.remove('over'));
      const s = overEl('.slot2', e.clientX, e.clientY); if (s) s.classList.add('over');
    }
  });
  const up = e => {
    if (!tokDrag) return;
    const d = tokDrag; tokDrag = null; $$('.slot2').forEach(s => s.classList.remove('over'));
    if (!d.moved) return;
    d.ghost.remove(); t.dataset.noclick = '1'; setTimeout(() => { delete t.dataset.noclick; }, 0);
    const s = overEl('.slot2', e.clientX, e.clientY);
    if (s) placeTok(s.dataset.part, d.name); else sound.softLow();
    selTok = null; renderUse();
  };
  t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
  t.addEventListener('click', guard(() => { if (t.dataset.noclick) return; selTok = selTok === t.dataset.name ? null : t.dataset.name; sound.soft(); renderUse(); }));
});
$$('.slot2').forEach(s => s.addEventListener('click', guard(() => {
  const part = s.dataset.part;
  if (selTok) { placeTok(part, selTok); selTok = null; }
  else if (S.cable[part] && !S.cableOk) { S.cable[part] = ''; useMsg = { text: '', ok: false }; sound.softLow(); changed(); }
  else { toast('위의 [도체]·[부도체] 이름표를 끌어 오거나, 이름표 → 칸 차례로 눌러요'); sound.softLow(); }
  renderUse();
})));

/* ═════════════ 탭·위 띠 단추 ═════════════ */
function setTab(t, quiet = false) {
  if (!['1', '2', '3'].includes(t)) return;
  app.tab = t;
  $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('.tabcard').forEach(c => { c.hidden = !c.classList.contains('t' + t); });
  $('#bar1').hidden = t !== '1'; $('#bar3').hidden = t !== '3';
  V.drag = null; V.knob = null; V.tag = null; selCard = null;
  if (!quiet) sfx.tab();
  if (t === '2' && !V.zoomSnd && !quiet) { V.zoomSnd = true; setTimeout(() => sfx.taps(), 250); }
  changed();
  requestAnimationFrame(() => { resize(); resizeGraph(); draw(performance.now()); });
}
$$('.tab').forEach(b => b.addEventListener('click', guard(() => {
  if (b.dataset.tab !== app.tab) { setTab(b.dataset.tab); return; }
  const left = MISSIONS.filter(m => m.tab === app.tab && !MDONE.has(m.id));   // 지금 탭을 또 누르면 남은 할 일 알림
  toast(left.length ? `지금 ${GROUPS.find(x => x.tab === app.tab).name} 탭이에요 · 남은 할 일 ${left.length}개` : `${GROUPS.find(x => x.tab === app.tab).name} 🏅 완료한 탭이에요`);
  sound.soft(); const st = $('#steps'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake');
})));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생 (스페이스바)' : '일시정지 (스페이스바)';
  $('#btnPlay').setAttribute('aria-pressed', String(p));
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
$('#btnMute').addEventListener('click', () => { sound.toggleMute(); syncMute(); if (!sound.muted) sound.click(); changed(); });
$('#btnReset').addEventListener('click', guard(() => {
  const t = app.tab;
  if (t === '1') { S.sw1 = false; S.V1 = 0; S.wire = 'long'; }
  if (t === '2') { S.zLen = 'long'; S.zThick = 'thin'; S.V2 = 0; }
  if (t === '3') { S.sw3 = false; S.sample = ''; }
  V.tag = null; V.drag = null;
  sound.reset(); toast('지금 탭의 장치를 처음으로 돌렸어요 (기록은 그대로)'); changed();
}));
$('#introClose').addEventListener('click', () => { S.introClosed = true; $('#intro').hidden = true; sound.softLow(); changed(); });
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || app.locked) return;
  const t = e.target; if (t && /^(BUTTON|INPUT|SELECT|TEXTAREA|A|CANVAS)$/.test(t.tagName)) return;
  e.preventDefault(); setPaused(!app.paused); sound.click();
});
function guard(fn) { return (...a) => { if (app.locked) return; return fn(...a); }; }

/* ═════════════ 화면 글자 갱신 ═════════════ */
function renderShelf() {
  const shelf = $('#shelf'), bins = {}; $$('.sbox').forEach(b => { bins[b.dataset.box] = b.querySelector('.bin'); });
  SAMPLES.forEach(s => {
    const el = cardEl[s.n], box = S.sortBox[s.n], parent = box ? bins[box] : shelf;
    if (el.parentElement !== parent) parent.appendChild(el);
    el.classList.toggle('tested', S.tested.includes(s.n));
    el.classList.toggle('inclip', S.sample === s.n && !box);
    el.classList.toggle('sel', selCard === s.n);
    el.classList.toggle('retry', S.retry.includes(s.n));
    el.title = S.tested.includes(s.n) ? `${s.n}: 잰 시료 — 분류 상자로 끌어요` : `${s.n}: 집게 사이로 끌어 전류를 재요`;
  });
  // 선반 순서 유지
  SAMPLES.forEach(s => { if (cardEl[s.n].parentElement === shelf) shelf.appendChild(cardEl[s.n]); });
  shelf.classList.toggle('empty', !SAMPLES.some(s => cardEl[s.n].parentElement === shelf));
}
function renderUse() {
  $$('.token').forEach(t => t.classList.toggle('sel', selTok === t.dataset.name));
  $$('.slot2').forEach(s => {
    const v = S.cable[s.dataset.part];
    s.querySelector('b').textContent = v || '';
    s.classList.toggle('filled', !!v); s.classList.toggle('good', S.cableOk);
  });
  const m = $('#useMsg');
  m.textContent = useMsg.text || (S.cableOk ? '✓ 도선의 두 부분에 이름표를 붙였어요.' : selTok ? `[${selTok}] 이름표를 골랐어요. 붙일 칸을 눌러요.` : '');
  m.className = 'soft' + (useMsg.text || S.cableOk ? (useMsg.ok || S.cableOk ? ' ok' : ' no') : '');
}
function renderPanel() {
  // ①
  $$('.wchip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wire === S.wire)));
  const sw = $('#btnSw1'); sw.setAttribute('aria-pressed', String(S.sw1)); sw.textContent = S.sw1 ? '⏻ 스위치 열기' : '⏻ 스위치 닫기';
  const v1 = $('#volt1'); v1.value = S.V1; paintRange(v1); $('#volt1Out').textContent = `${f1(S.V1)} V`;
  const canRec = circuit1() && S.V1 >= STEP;
  $('#btnRec').disabled = !canRec;
  $('#appNote').textContent = !(S.sensA && S.sensV) ? '먼저 센서를 연결해요' : !S.sw1 ? '스위치를 닫아요' : S.V1 < STEP ? '전압을 1.5 V 이상으로' : `지금: ${S.wire === 'long' ? '긴' : '짧은'} 니크롬선 ${f1(S.V1)} V → [기록]`;
  $('#measRows').innerHTML = VOLTS.map((v, k) => {
    const cell = w => {
      const x = S.table[w][k], now = canRec && S.wire === w && S.V1 === v;
      const cls = (w === 'long' ? 'cl' : 'cs') + (x == null ? ' empty' : '') + (now ? ' now' : '') + (flashCell === `${w}-${k}` ? ' flash' : '');
      return `<td class="${cls}">${x == null ? '—' : f2(x) + ' A'}</td>`;
    };
    return `<tr><td>${f1(v)} V</td>${cell('long')}${cell('short')}</tr>`;
  }).join('');
  flashCell = '';
  const open = colFull('long') && colFull('short');
  $('#sumCard').classList.toggle('collapsed', !open);
  $('#sumNote').textContent = S.sumDone ? '완료! 🎉' : open ? '그래프를 보고 골라요' : '두 니크롬선을 4번씩 기록하면 열려요';
  $$('.sumrow').forEach((row, q) => {
    row.classList.toggle('ok', S.sumOk[q]);
    row.querySelectorAll('.chip').forEach(c => { c.disabled = !open || S.sumDone; c.setAttribute('aria-pressed', String(S.sum[q] === c.dataset.v)); c.classList.toggle('ok', S.sumOk[q] && S.sum[q] === c.dataset.v); });
  });
  const bs = $('#btnSum'); bs.disabled = !open || S.sumDone; bs.textContent = S.sumDone ? '✓ 완료' : '확인'; bs.classList.toggle('ok', S.sumDone);
  const sm = $('#sumMsg'); sm.textContent = sumMsg.text || (S.sumDone ? '✓ 그래프와 기록표에 맞게 정리했어요!' : ''); sm.className = 'soft' + (sumMsg.text || S.sumDone ? (sumMsg.ok || S.sumDone ? ' ok' : ' no') : '');
  // ②
  $$('.zl').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.len === S.zLen)));
  $$('.zt').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.thick === S.zThick)));
  const v2 = $('#volt2'); v2.value = S.V2; paintRange(v2); $('#volt2Out').textContent = `${f1(S.V2)} V`;
  $('#zV').textContent = `${f1(S.V2)} V`; $('#zI').textContent = `${f2(I2())} A`;
  $('#zR').textContent = S.ohmOk ? `${fmtR(R2())} Ω` : '? Ω';
  const haveLong = colFull('long');
  $('#ohmWait').hidden = haveLong; $('#ohmBody').hidden = !haveLong;
  if (haveLong) {
    const rows = ohmRows();
    $('#ohmRows').innerHTML = VOLTS.map((v, k) => `<tr><td>${f1(v)} V</td><td>${f2(S.table.long[k])} A</td><td class="${S.ohmOk ? 'res' : 'empty'}">${S.ohmOk ? `${f1(v)} ÷ ${f2(S.table.long[k])} = ${fmtR(Math.round(rows[k] * 10) / 10)} Ω` : '?'}</td></tr>`).join('');
  }
  const oi = $('#ohmInput'); if (document.activeElement !== oi) oi.value = S.ohmInput; oi.disabled = S.ohmOk;
  const bo = $('#btnOhm'); bo.disabled = S.ohmOk; bo.textContent = S.ohmOk ? '✓ 맞음' : '확인';
  const om = $('#ohmMsg'); om.textContent = ohmMsg.text || (S.ohmOk ? '✓ 맞아요! 네 줄 모두 같은 값이에요.' : ''); om.className = 'soft' + (ohmMsg.text || S.ohmOk ? (ohmMsg.ok || S.ohmOk ? ' ok' : ' no') : '');
  // ③
  const s3 = $('#btnSw3'); s3.setAttribute('aria-pressed', String(S.sw3)); s3.textContent = S.sw3 ? '⏻ 스위치 열기' : '⏻ 스위치 닫기';
  renderShelf(); renderUse();
  const bsr = $('#btnSort'); bsr.disabled = S.sortOk; bsr.textContent = S.sortOk ? '✓ 완료' : '확인'; bsr.classList.toggle('ok', S.sortOk);
  const srm = $('#sortMsg'); srm.textContent = sortMsg.text || (S.sortOk ? '✓ 모두 맞아요!' : `잰 시료 ${S.tested.length}/9 · 상자에 ${SNAMES.filter(n => S.sortBox[n]).length}/9`);
  srm.className = 'soft' + (sortMsg.text || S.sortOk ? (sortMsg.ok || S.sortOk ? ' ok' : ' no') : '');
  renderSteps(); drawG();
}

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: '1', name: '① 전압·전류 측정' },
  { tab: '2', name: '② 저항과 옴의 법칙' },
  { tab: '3', name: '③ 물질과 저항' },
];
const TABNUM = { 1: '①', 2: '②', 3: '③' };
const MISSIONS = [
  { id: 'wire', label: '센서연결', step: '센서 연결', tab: '1', text: '전류 센서와 전압 센서를 알맞은 자리에 연결하기', ok: () => S.sensA && S.sensV },
  { id: 'on', label: '스위치', step: '스위치·전압', tab: '1', text: '스위치를 닫고 전원 전압을 1.5 V로 맞추기', ok: () => S.onSeen },
  { id: 'long4', label: '긴선기록', step: '긴 선 4번', tab: '1', text: '전압을 1.5 V씩 높이며 긴 니크롬선 4번 기록하기', ok: () => colFull('long') },
  { id: 'short4', label: '짧은선기록', step: '짧은 선 4번', tab: '1', text: '짧은 니크롬선으로 바꾸어 4번 기록하기', ok: () => colFull('short') },
  { id: 'sum1', label: '정리하기', step: '정리하기', tab: '1', text: '그래프를 보고 정리하기 세 줄 고르고 확인하기', ok: () => S.sumDone },
  { id: 'ohm', label: '저항구하기', step: '저항 구하기', tab: '2', text: '긴 니크롬선의 전압 ÷ 전류를 계산해 저항 구하기', ok: () => S.ohmOk },
  { id: 'zoom', label: '충돌보기', step: '충돌 보기', tab: '2', text: '전압을 높이고 돋보기 속 전자와 원자의 충돌 보기', ok: () => S.zoomSeen },
  { id: 'len', label: '길이비교', step: '길이 비교', tab: '2', text: '같은 전압에서 긴 니크롬선과 짧은 니크롬선의 전류 비교하기', ok: () => S.lenOk },
  { id: 'thick', label: '굵기비교', step: '굵기 비교', tab: '2', text: '같은 전압에서 가는 니크롬선과 굵은 니크롬선의 전류 비교하기', ok: () => S.thickOk },
  { id: 'test', label: '시료측정', step: '시료 9가지', tab: '3', text: '시료 9가지를 차례로 집게에 끼워 전류 재기', ok: () => S.tested.length >= SNAMES.length },
  { id: 'sort', label: '분류하기', step: '분류하기', tab: '3', text: '측정한 시료를 도체·부도체·반도체 상자에 나누어 넣고 확인하기', ok: () => S.sortOk },
  { id: 'cable', label: '도선쓰임', step: '도선 이름표', tab: '3', text: '전기 도선의 두 부분에 도체·부도체 이름표 붙이기', ok: () => S.cableOk },
];
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = gr => MISSIONS.filter(m => m.tab === gr.tab).every(m => MDONE.has(m.id));

/* 화면 상태 → 관찰 기록(한 번 보면 남음). 미션 판정은 화면에 보이는 값과 같은 조건 */
function observe() {
  if (circuit1() && S.V1 >= STEP) S.onSeen = true;
  if (app.tab === '2' && S.V2 >= STEP) {
    S.zSeen[`${S.zThick}|${f1(S.V2)}|${S.zLen}`] = 1;
    const ks = Object.keys(S.zSeen);
    S.lenOk = S.lenOk || ks.some(k => { const [t, v] = k.split('|'); return ks.includes(`${t}|${v}|long`) && ks.includes(`${t}|${v}|short`); });
    S.thickOk = S.thickOk || ks.some(k => { const [, v, l] = k.split('|'); return ks.includes(`thin|${v}|${l}`) && ks.includes(`thick|${v}|${l}`); });
  }
  if (S.zoomPicked) { S.zoomSeen = true; delete S.zoomPicked; }
  if (app.tab === '3' && S.sw3 && S.sample && !S.tested.includes(S.sample)) S.tested.push(S.sample);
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
function progressExtra() {
  return {
    대미션: GROUPS.map(x => TABNUM[x.tab] + (groupDone(x) ? '✓' : '○')).join(' '),
    긴선6V: S.table.long[3] == null ? '-' : `${f2(S.table.long[3])} A`,
    저항입력: S.ohmInput || '-',
    분류시도: S.sortTries,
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

/* ═════════════ 힌트 (교사가 웹앱에서 켬) — 강조할 곳·손가락 동작. 정답·결과는 말하지 않음 ═════════════ */
const ST = '#stage';
const ptV = (x, y) => () => toView(x, y);
const ptSensor = k => () => { const b = sensorPos(k); return toView(b.x, b.y); };
const ptSlot = k => () => { const b = k === 'A' ? L1.slotA : L1.slotV(S.wire); return toView(b.x, b.y); };
const ptZoom = () => { const geo = zoomGeo(S.zLen, S.zThick); return toView(400, geo.cy); };
const ptClip = () => toView(400, L3.lowY);
/** ①: 지금 니크롬선(w)의 빈 행을 채우는 단계 */
function recordHint(w, text) {
  if (!(S.sensA && S.sensV)) return HINTS.wire();
  if (S.wire !== w) return { target: `.wchip[data-wire="${w}"]`, action: 'click', text: `<b>${w === 'long' ? '긴' : '짧은'} 니크롬선</b>을 골라요.` };
  if (!S.sw1) return { target: '#btnSw1', action: 'click', text: '<b>스위치</b>를 닫아요.' };
  const k = S.table[w].findIndex(v => v == null), want = VOLTS[k];
  if (S.V1 !== want) return { target: S.V1 < want ? '#vUp' : '#vDown', action: 'click', text: `전원 전압을 <b>${f1(want)} V</b>로 맞춰요. ${text}` };
  return { target: '#btnRec', action: 'click', text: `<b>📸 기록</b>을 눌러요. ${text}` };
}
const HINTS = {
  wire: () => {
    const k = !S.sensA ? 'A' : 'V';
    return { target: ST, point: ptSensor(k), action: 'drag', toPoint: ptSlot(k), text: '전류 센서는 니크롬선과 <b>한 줄로</b>, 전압 센서는 니크롬선 <b>양 끝에</b> 달아요. 센서를 끌어 점선 자리에 놓아요.' };
  },
  on: () => {
    if (!(S.sensA && S.sensV)) return HINTS.wire();
    if (!S.sw1) return { target: '#btnSw1', action: 'click', text: '<b>스위치</b>를 닫고 전원 손잡이를 한 칸 올려요.' };
    return { target: '#vUp', action: 'click', text: '전원 전압을 <b>한 칸(1.5 V)</b> 올려요.' };
  },
  long4: () => recordHint('long', '전압을 한 칸씩 올리며 그때마다 기록해요.'),
  short4: () => recordHint('short', '니크롬선을 바꾸고 같은 방법으로 재어요.'),
  sum1: () => {
    if (!colFull('long')) return HINTS.long4();
    if (!colFull('short')) return HINTS.short4();
    const q = S.sum.findIndex(v => !v);
    if (q >= 0) return { target: `.sumrow[data-q="${q}"] .chips`, action: 'click', text: '그래프의 두 직선을 비교해 골라요.' };
    return { target: '#btnSum', action: 'click', text: '세 줄을 다 골랐으면 <b>확인</b>을 눌러요.' };
  },
  ohm: () => {
    if (!colFull('long')) return { target: '.tab[data-tab="1"]', action: 'click', text: '① 탭에서 긴 니크롬선을 먼저 4번 기록해요.' };
    if (!S.ohmInput) return { target: '#ohmInput', action: 'type', text: '표의 한 줄을 골라 <b>전압을 전류로 나누어</b> 봐요. 단위는 Ω' };
    return { target: '#btnOhm', action: 'click', text: '계산한 값을 넣었으면 <b>확인</b>을 눌러요.' };
  },
  zoom: () => (S.V2 < 3 ? { target: '#volt2', action: 'slide', text: '전압 슬라이더를 <b>오른쪽</b>으로 밀어 3.0 V 이상으로 올려요.' }
    : { target: ST, point: ptZoom, action: 'look', text: '돋보기 속 <b>전자</b>가 무엇에 부딪히는지 지켜봐요. (전자나 원자를 눌러 봐도 돼요)' }),
  len: () => (S.V2 < STEP ? { target: '#volt2', action: 'slide', text: '먼저 전압을 1.5 V 이상으로 올려요.' }
    : { target: `.zl[data-len="${S.zLen === 'long' ? 'short' : 'long'}"]`, action: 'click', text: '전압은 그대로 두고 <b>길이</b>만 바꿔 전류를 봐요.' }),
  thick: () => (S.V2 < STEP ? { target: '#volt2', action: 'slide', text: '먼저 전압을 1.5 V 이상으로 올려요.' }
    : { target: `.zt[data-thick="${S.zThick === 'thin' ? 'thick' : 'thin'}"]`, action: 'click', text: '이번에는 <b>굵기</b>만 바꿔 봐요. 돋보기 속 전자 길도 봐요.' }),
  test: () => {
    if (!S.sw3) return { target: '#btnSw3', action: 'click', text: '<b>스위치</b>를 닫아요.' };
    const n = SNAMES.find(x => !S.tested.includes(x) && x !== S.sample) || SNAMES.find(x => !S.tested.includes(x));
    return { target: () => cardEl[n], action: 'drag', toPoint: ptClip, text: '시료를 <b>집게 사이</b>에 끼우고 전류계를 봐요.' };
  },
  sort: () => {
    if (S.tested.length < SNAMES.length) return HINTS.test();
    const n = SNAMES.find(x => !S.sortBox[x]);
    if (n) return { target: () => cardEl[n], action: 'drag', to: '.boxes', text: '전류가 잘 흐른 것, 거의 안 흐른 것, 중간인 것으로 나눠요.' };
    return { target: '#btnSort', action: 'click', text: '9장을 다 넣었으면 <b>확인</b>을 눌러요.' };
  },
  cable: () => {
    const part = !S.cable.core ? 'core' : !S.cable.skin ? 'skin' : 'core';
    return { target: '#tokens', action: 'drag', to: `.slot2[data-part="${part}"]`, text: '전류가 흐르는 곳과 감싸는 곳은 어떤 물질일까요? <b>이름표</b>를 끌어 붙여요.' };
  },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });

/* ═════════════ SimBridge ═════════════ */
let dirty = true;
function changed() { dirty = true; needDraw = true; }
function bridgeState() {
  const col = w => S.table[w].map(v => (v == null ? '' : f2(v))).join(',');
  const boxes = ['도체', '부도체', '반도체'].map(b => `${b}:${SNAMES.filter(n => S.sortBox[n] === b).join(',')}`).join(';');
  return {
    tab: app.tab, sensorA: S.sensA, sensorV: S.sensV, switchOn: S.sw1, wire: S.wire, voltage: S.V1, currentA: circuit1() ? I1() : 0,
    tableLong: col('long'), tableShort: col('short'), sumAnswers: S.sum.join(','), sumOk: S.sumDone,
    ohmInput: S.ohmInput, ohmOk: S.ohmOk, ohmTries: S.ohmTries,
    zLen: S.zLen, zThick: S.zThick, zVoltage: S.V2, zCurrentA: I2(), zResistance: R2(),
    electronsIn: S.eIn, electronsOut: S.eIn,
    switch3On: S.sw3, sample: S.sample, sampleCurrentA: I3(), tested: S.tested.length,
    sortResult: boxes, sortOk: S.sortOk, sortTries: S.sortTries, cableOk: S.cableOk,
    paused: app.paused, quality: app.quality, muted: sound.muted,
  };
}
let lastBridge = '';
function flush() {
  dirty = false;
  observe();
  const st = bridgeState(), js = JSON.stringify(st);
  if (js !== lastBridge) { lastBridge = js; SimBridge.setState(st); }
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
    app.wasPaused = app.paused; setPaused(true); V.drag = null; V.knob = null; cardDrag = null; tokDrag = null;
    closeMissions(); closeRestart(); $$('#pane input').forEach(i => { i.disabled = true; });
    humSet(0);
  } else { $$('#pane input').forEach(i => { i.disabled = false; }); setPaused(app.wasPaused); changed(); }
  needDraw = true;
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 움직임 ═════════════ */
let last = performance.now(), lastSlow = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const run = !app.paused && !app.locked;
  if (CW < 20) resize();
  let anim = false;
  // 스위치 손잡이
  const a1 = S.sw1 ? 0 : 0.7, a3 = S.sw3 ? 0 : 0.7;
  if (Math.abs(V.sw1Ang - a1) > 0.002) { V.sw1Ang += (a1 - V.sw1Ang) * Math.min(1, dt * 14); anim = true; } else V.sw1Ang = a1;
  if (Math.abs(V.sw3Ang - a3) > 0.002) { V.sw3Ang += (a3 - V.sw3Ang) * Math.min(1, dt * 14); anim = true; } else V.sw3Ang = a3;
  // 니크롬선 빛남 (4.5 V 이상, 안전 안내용 연출)
  const gT = app.tab === '1' && circuit1() && S.V1 >= 4.5 ? (S.V1 >= 6 ? 1 : 0.6) : 0;
  if (Math.abs(V.glow - gT) > 0.01) { V.glow += (gT - V.glow) * Math.min(1, dt * 3); anim = true; } else V.glow = gT;
  if (gT > 0 && !S.glowTold && app.tab === '1') {
    S.glowTold = true; sfx.sizzle();
    tagAt('🔥 뜨거워진 니크롬선은 맨손으로 만지지 않아요', 450, L1.wireY - 120, 3200, true); changed();
  }
  let Inow = 0;
  if (app.tab === '1') Inow = circuit1() ? I1() : 0;
  else if (app.tab === '2') Inow = I2();
  else Inow = I3();
  if (run) {
    if (app.tab !== '2' && Inow > 0) { V.phase += 1000 * Inow * dt; anim = true; }
    if (app.tab === '2') {
      const geo = zoomGeo(S.zLen, S.zThick); V.Z.setup(geo, zoomCount());
      const vd = Math.min(480, 1000 * I2() / (S.zThick === 'thick' ? 2 : 1));   // 전자 이동 속도 ∝ 전류 ÷ 전자 길 수(굵은 선은 단면 2배) → 나온 전자 수 ∝ 전류
      const out = V.Z.update(geo, vd, dt);
      if (out) { S.eIn += out; changed(); }
      if (S.V2 >= 3) { S.zoomT += dt; if (S.zoomT >= 2 && !S.zoomSeen) { S.zoomSeen = true; changed(); } }
      anim = true;
    }
  }
  humSet(run ? Inow / 0.3 : 0);
  const tagLive = V.tag && V.tag.until > now;
  if (V.tag && !tagLive) { V.tag = null; needDraw = true; }
  if (needDraw || V.drag || (anim && (app.quality === 'high' || now - lastSlow > 33))) { lastSlow = now; draw(now); }
  requestAnimationFrame(frame);
}

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-2-7-2-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  const { zoomPicked, ...rest } = S; void zoomPicked;
  return { tab: app.tab, quality: app.quality, missions: [...MDONE], s: { ...rest, sw1: false, sw3: false } };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    if (d.s && !d.keepMissions) {
      const b = freshS(), s = d.s;
      ['sensA', 'sensV', 'onSeen', 'sumDone', 'ohmOk', 'lenOk', 'thickOk', 'zoomSeen', 'sortOk', 'cableOk', 'introClosed', 'glowTold'].forEach(k => { b[k] = !!s[k]; });
      if (s.wire === 'short') b.wire = 'short';
      b.V1 = clamp(Math.round((+s.V1 || 0) / STEP) * STEP, 0, VMAX);
      b.V2 = clamp(Math.round((+s.V2 || 0) / STEP) * STEP, 0, VMAX);
      const num = v => (v == null || !isFinite(+v) ? null : r2(+v));
      if (s.table) ['long', 'short'].forEach(w => { if (Array.isArray(s.table[w])) b.table[w] = [0, 1, 2, 3].map(k => num(s.table[w][k])); });
      if (Array.isArray(s.sum)) b.sum = [0, 1, 2].map(k => (SUM_OPTS[k].includes(s.sum[k]) ? s.sum[k] : ''));
      if (Array.isArray(s.sumOk)) b.sumOk = [0, 1, 2].map(k => !!s.sumOk[k]);
      b.sumTries = +s.sumTries || 0; b.ohmTries = +s.ohmTries || 0; b.sortTries = +s.sortTries || 0;
      b.ohmInput = String(s.ohmInput || '').slice(0, 12);
      if (s.zLen === 'short') b.zLen = 'short';
      if (s.zThick === 'thick') b.zThick = 'thick';
      if (s.zSeen && typeof s.zSeen === 'object') b.zSeen = { ...s.zSeen };
      b.zoomT = +s.zoomT || 0; b.eIn = Math.max(0, Math.floor(+s.eIn || 0));
      if (SNAMES.includes(s.sample)) b.sample = s.sample;
      if (Array.isArray(s.tested)) b.tested = s.tested.filter(n => SNAMES.includes(n));
      if (s.sortBox) SNAMES.forEach(n => { if (['도체', '부도체', '반도체'].includes(s.sortBox[n]) && b.tested.includes(n)) b.sortBox[n] = s.sortBox[n]; });
      if (Array.isArray(s.retry)) b.retry = s.retry.filter(n => SNAMES.includes(n));
      if (s.cable) ['core', 'skin'].forEach(p => { if (['도체', '부도체'].includes(s.cable[p])) b.cable[p] = s.cable[p]; });
      S = b;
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
setTab(restored && ['1', '2', '3'].includes(restored.tab) ? restored.tab : '1', true);
resize(); observe(); checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 점검용 (모형 함수와 현재 상태만 — 정답 아님)
window.__sim = { get guide() { return guide; }, app, get S() { return S; }, V, MDONE, MISSIONS, current, R_WIRE, sampleI, flowLevel, bridgeState, setTab, L1, L3, toView, sensorPos };
