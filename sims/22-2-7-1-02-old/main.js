// 22-2-7-1-02-old 정전기 유도 — 매단 금속 구 + 원자 모형 돋보기 + 금속 깡통
import { sound } from '../../lib/sound.js';
import { clamp, paintRange, toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { drawSphereScene, drawCanScene, geoSphere, geoCan, makeElectronField } from './draw.js';

const UNIT = '22-2-7-1-02-old';
SimBridge.init(UNIT);

/* ═════════════ 모형 (설계서 '화면에 나오는 모든 수치' 그대로) ═════════════ */
const D_MIN = 3, D_MAX = 15;                  // 간격 d (cm), 0.5 cm 단위
const P_MIN = 1, P_MAX = 25;                  // ③ 막대 끝 ~ 깡통 처음 자리 (cm)
const r1 = v => Math.round(v * 10) / 10;      // 소수 첫째 자리(0.5는 올림)
const f1 = v => (r1(v) || 0).toFixed(1);
const snapHalf = v => Math.round(v * 2) / 2;
/** 이동 전자 수 n = round(6 × (3 ÷ d)²), 최대 6 (q = 0이면 0) */
const movedE = (q, d) => (q === 0 ? 0 : Math.min(6, Math.round(6 * (3 / d) ** 2)));
/** 끌려온 거리 x = 2.0 × (3 ÷ d)³ cm (q = 0이면 0) */
const pullRaw = (q, d) => (q === 0 ? 0 : 2 * (3 / d) ** 3);
const pullCm = (q, d) => r1(pullRaw(q, d));
/** 가까운 쪽 전자 수 = 8 − n (q = −1) / 8 + n (q = +1), 먼 쪽 = 16 − 가까운 쪽 */
const nearCount = (q, n) => (q < 0 ? 8 - n : q > 0 ? 8 + n : 8);
/** 전기력 화살표 길이(px): 끌어당김 L₁ = 60·n/(d+1)²·9/6, 밀어냄 L₂ = 60·n/(d+5)²·9/6 */
const arrowLens = (n, d) => [60 * n / (d + 1) ** 2 * 9 / 6, 60 * n / (d + 5) ** 2 * 9 / 6];
/** ③ 깡통 당김 가속도 a = 30 × (3 ÷ g)³ cm/s² (g ≤ 12, 그 밖 0) */
const canAccel = g => (g <= 12 ? 30 * (3 / Math.max(1, g)) ** 3 : 0);
const CAN_START = 3, CAN_DECEL = 2;           // 구르기 시작 a > 3 cm/s², 구르는 동안 감속 2 cm/s²

/* ═════════════ 상태 ═════════════ */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const app = { tab: '1', paused: false, quality: 'high', locked: false, wasPaused: false };
const freshS = () => ({
  hung: false, strawCharged: false, rubCount: 0, halfStrokes: 0,
  rods: { 1: { rod: 'none', d: D_MAX }, 2: { rod: 'none', d: D_MAX }, 3: { rod: 'none', p: P_MAX } },
  zoom: false, arrows: false,
  obs: { no: '', ch: '' }, tried0: false, tried1: false,
  labels: { neg: { far: '', near: '', ok: false, msg: '' }, pos: { far: '', near: '', ok: false, msg: '' } }, labelTries: 0,
  zoomSeen: false, induceArmed: false, seenNeg: false, seenPos: false, forceSeen: false, inducedSeen: false, removedAfterInduce: false,
  can: { roll: 0, v: 0, max: 0, run: { q: 0, start: 0 }, best: { '1': 0, '-1': 0 }, lastRod: '' },
  introClosed: false,
});
let S = freshS();
/* 화면 움직임(저장 안 함) */
const V = {
  X: 0, Xv: 0,                       // 금속 구 화면 변위(cm)와 속도
  ballDrag: null, ballPos: null,     // 매달기 전 끌기
  rodDrag: null, tag: null, hover: false,
  field: makeElectronField(),
  lastN: 0, swung: false, warnAt: 0,
};

const curRod = () => S.rods[app.tab].rod;
const qOf = rod => (rod === 'glass' ? 1 : rod === 'straw' ? (S.strawCharged ? -1 : 0) : 0);
const sphereTab = () => (app.tab === '3' ? '2' : app.tab);   // ③에서 보낼 금속 구 값은 ② 탭 기준
function sphereNow(tab = sphereTab()) {
  const R = S.rods[tab], q = R.rod === 'none' ? 0 : qOf(R.rod), d = R.d;
  const n = movedE(q, d), near = nearCount(q, n);
  return { rod: R.rod, q, d, n, near, far: 16 - near, x: pullCm(q, d), xr: pullRaw(q, d) };
}
function canNow() {
  const R = S.rods[3], q = R.rod === 'none' ? 0 : qOf(R.rod), g = R.p - S.can.roll;
  return { rod: R.rod, q, p: R.p, g, n: q ? movedE(q, Math.max(1, g)) : 0 };
}
const zoomOn = () => S.zoom && app.tab !== '1';
const ROD_NAME = { none: '없음', straw0: '빨대(문지르지 않음)', straw: '문지른 빨대', glass: '(+)유리 막대' };
const rodName = rod => (rod === 'straw' && !S.strawCharged ? '빨대(아직 안 문지름)' : ROD_NAME[rod]);
const chargeTxt = q => (q < 0 ? '−' : q > 0 ? '+' : '0');

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  hang() { tone({ freq: 2100, freq2: 1300, type: 'square', dur: 0.03, vol: 0.07 }); tone({ freq: 900, type: 'triangle', dur: 0.09, vol: 0.14, delay: 0.03 }); },
  card() { sound.soft(); },
  grab() { tone({ freq: 700, freq2: 820, type: 'sine', dur: 0.06, vol: 0.1 }); },
  release() { tone({ freq: 820, freq2: 640, type: 'sine', dur: 0.07, vol: 0.1 }); },
  rub() { noise({ dur: 0.22, from: 900, to: 2400, vol: 0.1 }); },
  zap() { for (let i = 0; i < 4; i++) setTimeout(() => noise({ dur: 0.03, from: 6000, to: 3500, vol: 0.12 }), i * 45); tone({ freq: 2600, freq2: 1200, type: 'square', dur: 0.06, vol: 0.03, delay: 0.05 }); },
  electrons(k) { const n = Math.min(6, k); for (let i = 0; i < n; i++) tone({ freq: 1900 + i * 170, type: 'sine', dur: 0.05, vol: 0.05, delay: i * (0.3 / n) }); },
  swing() { noise({ dur: 0.4, from: 300, to: 700, vol: 0.08 }); tone({ freq: 160, freq2: 120, type: 'sine', dur: 0.35, vol: 0.06 }); },
  limit() { tone({ freq: 220, type: 'square', dur: 0.16, vol: 0.05 }); tone({ freq: 220, type: 'sine', dur: 0.18, vol: 0.12 }); },
  place() { tone({ freq: 1500, freq2: 900, type: 'triangle', dur: 0.05, vol: 0.16 }); noise({ dur: 0.04, from: 3000, to: 1800, vol: 0.06 }); },
  right() { [784, 1175].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.28, vol: 0.13, delay: i * 0.1 })); },
  wrong() { tone({ freq: 240, freq2: 200, type: 'triangle', dur: 0.32, vol: 0.16 }); },
  mission() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.32, vol: 0.12, delay: i * 0.08 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.42, vol: 0.13, delay: i * 0.09 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.45 }); },
  tab() { sound.whoosh(); tone({ freq: 740, freq2: 980, type: 'sine', dur: 0.08, vol: 0.06 }); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
};
let rollSnd = null;
function rollSound(v) {
  const on = v > 0.2 && app.tab === '3' && !app.paused && !app.locked;
  if (on && !rollSnd && sound.ready) rollSnd = sound.engine(0);
  if (rollSnd) { if (on) rollSnd.set(clamp(v / 18, 0, 1)); else { rollSnd.stop(); rollSnd = null; } }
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
const GS = () => geoSphere(CW, CH);
const GC = () => geoCan(CW, CH);
const toView = p => { const r = cv.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; };

function viewState(now) {
  const sp = sphereNow(app.tab === '3' ? '2' : app.tab), cn = canNow();
  return {
    tab: app.tab, quality: app.quality, now, S, V, sp, cn, zoom: zoomOn(), arrows: S.arrows && app.tab !== '1',
    rodQ: qOf(curRod()), arrowLens, nearCount,
  };
}
function draw(now) {
  if (CW < 20) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vs = viewState(now);
  if (app.tab === '3') drawCanScene(g, GC(), vs); else drawSphereScene(g, GS(), vs);
  needDraw = false;
}

/* ═════════════ 금속 구 매달기·막대 끌기 (Pointer Events) ═════════════ */
const ptr = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function ballCenterNow(G) {
  if (!S.hung) return V.ballPos || G.deskBall;
  const dx = V.X * G.s, L = 20 * G.s;
  return { x: G.bx + dx, y: G.pivotY + Math.sqrt(Math.max(0, L * L - dx * dx)) };
}
function rodGeom() {
  if (app.tab === '3') {
    const G = GC(), R = S.rods[3];
    return { tip: G.canRight0 + R.p * G.s, y: G.cy, s: G.s, G };
  }
  const G = GS(), R = S.rods[app.tab];
  return { tip: G.bx + G.br + R.d * G.s, y: G.ballY, s: G.s, G };
}
const handX = rg => rg.tip + 8.5 * rg.s;
function hitRod(p) {
  if (curRod() === 'none') return false;
  const rg = rodGeom(), half = Math.max(24, rg.s * 1.4);
  return Math.abs(p.y - rg.y) < half && p.x > rg.tip - 12 && p.x < CW;
}
function warnTouch(x, y) {
  const now = performance.now();
  V.tag = { text: '닿지 않게! (활동 길잡이)', x, y, until: now + 1500, warn: true };
  if (now - V.warnAt > 600) { sfx.limit(); V.warnAt = now; }
  needDraw = true;
}
/** 막대 위치 바꾸기 (값: ①② d, ③ p) — 3 cm(③은 틈 1 cm)보다 가까이 못 감 */
function setRodPos(v, fromUser = true) {
  const R = S.rods[app.tab];
  if (app.tab === '3') {
    const min = Math.ceil((S.can.roll + 1) * 2) / 2;
    if (v < min - 0.01) { if (fromUser) { const rg = rodGeom(); warnTouch(rg.tip, rg.y - 3 * rg.s); } v = min; }
    v = clamp(snapHalf(v), Math.max(P_MIN, min), P_MAX);
    if (v === R.p) return;
    R.p = v;
  } else {
    if (v < D_MIN - 0.01 && fromUser) { const rg = rodGeom(); warnTouch(rg.tip, rg.y - 3 * rg.s); }
    v = clamp(snapHalf(v), D_MIN, D_MAX);
    if (v === R.d) return;
    R.d = v;
  }
  sound.tick(app.tab === '3' ? 1 - (v - P_MIN) / (P_MAX - P_MIN) : 1 - (v - D_MIN) / (D_MAX - D_MIN));
  syncSlider(); changed();
}
cv.addEventListener('pointerdown', e => {
  if (app.locked) return;
  const p = ptr(e);
  if (app.tab !== '3') {
    const G = GS();
    // 돋보기 속 원자핵·전자 누르기
    if (zoomOn()) {
      const z = G.zc, dx = p.x - z.x, dy = p.y - z.y;
      if (dx * dx + dy * dy < z.R * z.R) {
        const hit = V.field.pick((p.x - z.x) / z.R, (p.y - z.y) / z.R);
        if (hit) {
          V.tag = { text: hit === 'nucleus' ? '원자핵은 제자리에 있어요' : '전자는 금속 안을 움직일 수 있어요', x: p.x, y: p.y - 18, until: performance.now() + 1500 };
          sound.soft(); needDraw = true;
        }
        return;
      }
    }
    if (!S.hung) {
      const b = ballCenterNow(G);
      if (Math.hypot(p.x - b.x, p.y - b.y) < G.br + 16) {
        V.ballDrag = { dx: p.x - b.x, dy: p.y - b.y }; V.ballPos = { x: b.x, y: b.y };
        cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); sfx.grab(); needDraw = true;
        return;
      }
    }
  }
  if (hitRod(p)) {
    const rg = rodGeom();
    V.rodDrag = { dx: p.x - rg.tip };
    cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); sfx.grab(); needDraw = true;
  }
});
cv.addEventListener('pointermove', e => {
  const p = ptr(e);
  if (V.ballDrag) {
    V.ballPos = { x: clamp(p.x - V.ballDrag.dx, 10, CW - 10), y: clamp(p.y - V.ballDrag.dy, 10, CH - 10) };
    needDraw = true; return;
  }
  if (V.rodDrag) {
    const rg = rodGeom(), tip = p.x - V.rodDrag.dx;
    const v = app.tab === '3' ? (tip - rg.G.canRight0) / rg.s : (tip - rg.G.bx - rg.G.br) / rg.s;
    setRodPos(v); return;
  }
  const over = (!S.hung && app.tab !== '3' && (() => { const G = GS(), b = ballCenterNow(G); return Math.hypot(p.x - b.x, p.y - b.y) < G.br + 16; })()) || hitRod(p);
  cv.classList.toggle('grab', !!over && !app.locked);
});
function endDrag() {
  if (V.ballDrag) {
    V.ballDrag = null; cv.classList.remove('grabbing');
    const G = GS(), hook = { x: G.bx, y: G.ballY - G.br };
    const b = V.ballPos;
    if (b && Math.hypot(b.x - hook.x, (b.y - G.br) - hook.y) < Math.max(46, G.br * 1.4)) {
      S.hung = true; V.ballPos = null; V.X = 0; V.Xv = 0; sfx.hang();
      toast('금속 구를 실에 매달았어요');
      changed();
    } else { V.ballPos = null; sfx.release(); toast('금속 구를 실 끝 고리(점선 원)까지 끌어 놓아요'); }
    needDraw = true;
  }
  if (V.rodDrag) { V.rodDrag = null; cv.classList.remove('grabbing'); sfx.release(); needDraw = true; }
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('keydown', e => {
  if (app.locked || curRod() === 'none') return;
  const R = S.rods[app.tab], v = app.tab === '3' ? R.p : R.d;
  if (e.key === 'ArrowLeft') { e.preventDefault(); setRodPos(v - 0.5); }
  if (e.key === 'ArrowRight') { e.preventDefault(); setRodPos(v + 0.5); }
});

/* ═════════════ 패널: 대전체·문지르기·간격·켜고 끄기 ═════════════ */
const elGap = $('#gap');
function syncSlider() {
  if (app.tab === '3') {
    elGap.min = P_MIN; elGap.max = P_MAX; elGap.value = S.rods[3].p;
    $('#gapLabel').textContent = '막대 끝 ↔ 깡통 처음 자리';
    $('#gapOut').textContent = `${f1(S.rods[3].p)} cm`;
    $('#gapMin').textContent = '1 cm (가까이)'; $('#gapMax').textContent = '25 cm (멀리)';
    elGap.setAttribute('aria-label', '막대 끝과 깡통 처음 자리 사이 거리 (cm)');
  } else {
    elGap.min = D_MIN; elGap.max = D_MAX; elGap.value = S.rods[app.tab].d;
    $('#gapLabel').textContent = '막대 끝 ↔ 금속 구';
    $('#gapOut').textContent = `${f1(S.rods[app.tab].d)} cm`;
    $('#gapMin').textContent = '3 cm (가까이)'; $('#gapMax').textContent = '15 cm (멀리)';
    elGap.setAttribute('aria-label', '막대 끝과 금속 구 사이 간격 (cm)');
  }
  paintRange(elGap);
}
elGap.addEventListener('input', guard(() => {
  if (curRod() === 'none') { toast('먼저 위에서 대전체 카드를 골라요'); syncSlider(); sound.softLow(); return; }
  if (app.tab !== '3' && !S.hung) { toast('먼저 금속 구를 실에 매달아요'); syncSlider(); return; }
  setRodPos(+elGap.value);
}));

function chooseRod(rod) {
  if (app.tab !== '3' && !S.hung) { toast('먼저 금속 구를 끌어 스탠드 실 끝에 매달아요'); sound.softLow(); flashBall(); return; }
  if (rod === 'glass' && app.tab === '1') { toast('유리 막대는 ② 원자 모형 탭부터 써요'); sound.softLow(); return; }
  const R = S.rods[app.tab];
  if (R.rod === rod) return;
  R.rod = rod; if (app.tab === '2') S.induceArmed = false;
  if (app.tab === '3') R.p = P_MAX; else R.d = D_MAX;
  sfx.card(); syncSlider(); changed();
}
function flashBall() { V.tag = { text: '먼저 이 금속 구를 실 끝에 매달아요', x: GS().deskBall.x, y: GS().deskBall.y - GS().br - 16, until: performance.now() + 1800 }; needDraw = true; }
$$('.rcard').forEach(b => b.addEventListener('click', guard(() => chooseRod(b.dataset.rod))));

/* 털가죽 문지르기: 털가죽을 좌우로 끌기(왼쪽 끝 ↔ 오른쪽 끝 = 반 번), 왕복 3번이면 빨대가 (−) */
const fur = $('#fur'), track = $('#rubTrack');
let furX = 8, furDrag = null, zone = 'L', rubAnim = false;
const furRange = () => Math.max(20, track.clientWidth - fur.offsetWidth - 16);
function setFur(x) { furX = clamp(x, 8, 8 + furRange()); fur.style.transform = `translateX(${furX}px)`; }
function furZone() { const k = (furX - 8) / furRange(); return k < 0.22 ? 'L' : k > 0.78 ? 'R' : zone; }
function halfStroke() {
  S.halfStrokes++;
  sfx.rub();
  if (S.halfStrokes % 2 === 0) {
    S.rubCount++;
    if (S.rubCount >= 3 && !S.strawCharged) {
      S.strawCharged = true; sfx.zap();
      toast('빨대가 (−)전하를 띠었어요');
    }
  }
  renderRub(); changed();
}
function furMoved() { const z = furZone(); if (z !== zone) { zone = z; halfStroke(); } }
fur.addEventListener('pointerdown', e => {
  if (app.locked || rubAnim) return;
  furDrag = { x0: e.clientX - furX }; fur.setPointerCapture(e.pointerId); fur.style.cursor = 'grabbing';
});
fur.addEventListener('pointermove', e => { if (!furDrag) return; setFur(e.clientX - furDrag.x0); furMoved(); });
const furUp = () => { furDrag = null; fur.style.cursor = ''; };
fur.addEventListener('pointerup', furUp); fur.addEventListener('pointercancel', furUp);
$('#btnRub').addEventListener('click', guard(() => {
  if (rubAnim) return;
  rubAnim = true; fur.classList.add('anim');
  const L = 8, Rr = 8 + furRange();
  setFur(Rr); setTimeout(() => { zone = 'R'; halfStroke(); setFur(L);
    setTimeout(() => { zone = 'L'; halfStroke(); fur.classList.remove('anim'); rubAnim = false; }, 340); }, 340);
}));
function renderRub() {
  const k = Math.min(3, S.rubCount);
  $('#rubMarks').innerHTML = S.strawCharged ? '<i>−</i>'.repeat(6) : '<i>−</i>'.repeat(k * 2);
  const c = $('#rubCount');
  c.textContent = S.strawCharged ? '(−)전하 ✓' : `왕복 ${k}/3`;
  c.classList.toggle('ok', S.strawCharged);
  $('#strawQ').textContent = S.strawCharged ? '(−)' : '전하 없음';
  $('#strawQ').classList.toggle('minus', S.strawCharged);
}

$('#btnZoom').addEventListener('click', guard(() => {
  if (app.tab === '1') { toast('돋보기는 ② 원자 모형 탭에서 써요. 지금은 금속 구의 움직임을 관찰해요'); sound.softLow(); return; }
  S.zoom = !S.zoom; S.zoom ? sound.zing() : sound.softLow(); changed();
}));
$('#btnArrows').addEventListener('click', guard(() => {
  if (app.tab === '1') { toast('전기력 화살표는 ② 원자 모형 탭에서 써요'); sound.softLow(); return; }
  S.arrows = !S.arrows; S.arrows ? sound.rise() : sound.softLow(); changed();
}));

/* 관찰 기록표 (맞고 틀림 없음) */
$$('.obsrow').forEach(row => row.querySelectorAll('.chip').forEach(c => c.addEventListener('click', guard(() => {
  const k = row.dataset.key;
  S.obs[k] = S.obs[k] === c.dataset.v ? '' : c.dataset.v;
  sound.record(); changed();
}))));

/* 전하 표지 붙이기: 끌어 놓기 또는 표지 → 칸 차례로 누르기 */
let selSign = null, tokDrag = null;
function placeSign(cs, side, sign) {
  const L = S.labels[cs];
  L[side] = sign; L.ok = false; L.msg = ''; labMsg = { text: '', ok: false };
  sfx.place(); changed();
}
$$('.token').forEach(t => {
  t.addEventListener('pointerdown', e => {
    if (app.locked) return;
    tokDrag = { sign: t.dataset.sign, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, el: t };
    t.setPointerCapture(e.pointerId);
  });
  t.addEventListener('pointermove', e => {
    if (!tokDrag) return;
    if (!tokDrag.moved && Math.hypot(e.clientX - tokDrag.x0, e.clientY - tokDrag.y0) > 6) {
      tokDrag.moved = true;
      const gh = t.cloneNode(true); gh.classList.add('drag-ghost'); gh.removeAttribute('id'); document.body.appendChild(gh); tokDrag.ghost = gh;
    }
    if (tokDrag.ghost) {
      Object.assign(tokDrag.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
      $$('.slot').forEach(s => s.classList.remove('over'));
      const over = slotAt(e.clientX, e.clientY); if (over) over.classList.add('over');
    }
  });
  const up = e => {
    if (!tokDrag) return;
    const d = tokDrag; tokDrag = null;
    $$('.slot').forEach(s => s.classList.remove('over'));
    if (d.ghost) {
      d.ghost.remove();
      const s = slotAt(e.clientX, e.clientY);
      if (s) placeSign(s.closest('.lbrow').dataset.case, s.dataset.side, d.sign); else sound.softLow();
      selSign = null; renderLabels();
    }
  };
  t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
  t.addEventListener('click', guard(() => {   // 끌지 않고 누르면 고르기
    selSign = selSign === t.dataset.sign ? null : t.dataset.sign; sound.soft(); renderLabels();
  }));
});
function slotAt(x, y) {
  return $$('.slot').find(s => { const r = s.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null;
}
$$('.slot').forEach(s => s.addEventListener('click', guard(() => {
  const cs = s.closest('.lbrow').dataset.case, side = s.dataset.side;
  if (selSign) { placeSign(cs, side, selSign); selSign = null; }
  else if (S.labels[cs][side]) { S.labels[cs][side] = ''; S.labels[cs].ok = false; S.labels[cs].msg = ''; sound.softLow(); changed(); }
  else { toast('위의 (+) 또는 (−) 표지를 먼저 누르거나 끌어 와요'); sound.softLow(); }
  renderLabels();
})));
/** 모형에서 그 쪽이 띠는 전하(전자가 8개보다 많으면 −, 적으면 +) — 대전체를 가장 가까이(3 cm) 했을 때 */
function modelSign(q, side) {
  const near = nearCount(q, movedE(q, D_MIN)), e = side === 'near' ? near : 16 - near;
  return e > 8 ? '−' : e < 8 ? '+' : '';
}
$$('.lbcheck').forEach(b => b.addEventListener('click', guard(() => {
  const cs = b.closest('.lbrow').dataset.case, L = S.labels[cs], q = cs === 'neg' ? -1 : 1;
  const seen = cs === 'neg' ? S.seenNeg : S.seenPos;
  if (!seen) { L.msg = cs === 'neg' ? '먼저 (−)빨대를 가까이 하고 돋보기 속 전자를 봐요.' : '먼저 (+)유리 막대를 가까이 하고 돋보기 속 전자를 봐요.'; L.ok = false; sound.softLow(); }
  else if (!L.far || !L.near) { L.msg = '먼 쪽·가까운 쪽 두 칸을 모두 채워요.'; sound.softLow(); }
  else {
    S.labelTries++;
    L.ok = L.far === modelSign(q, 'far') && L.near === modelSign(q, 'near');
    L.msg = L.ok ? '✓ 돋보기 속 전자 배치와 맞아요' : '돋보기 속 전자가 어느 쪽에 많은지 다시 봐요';
    L.ok ? sfx.right() : sfx.wrong();
  }
  labMsg = { text: (cs === 'neg' ? '(−)빨대: ' : '(+)유리 막대: ') + L.msg, ok: L.ok };
  renderLabels(); changed();
})));
let labMsg = { text: '', ok: false };
function renderLabels() {
  $$('.token').forEach(t => t.classList.toggle('sel', selSign === t.dataset.sign));
  $$('.lbrow').forEach(row => {
    const L = S.labels[row.dataset.case];
    row.classList.toggle('ok', L.ok);
    row.querySelectorAll('.slot').forEach(sl => {
      const v = L[sl.dataset.side];
      sl.querySelector('b').textContent = v ? `(${v})` : '';
      sl.classList.toggle('f-plus', v === '+'); sl.classList.toggle('f-minus', v === '−');
    });
    const b = row.querySelector('.lbcheck');
    b.textContent = L.ok ? '✓ 맞음' : '확인'; b.classList.toggle('ok', L.ok);
  });
  const m = $('#labMsg');
  m.textContent = labMsg.text || (selSign ? `(${selSign}) 표지를 골랐어요. 놓을 칸을 눌러요.` : '표지를 끌어 칸에 놓거나, 표지 → 칸 차례로 눌러요.');
  m.className = 'soft' + (labMsg.text ? (labMsg.ok ? ' ok' : ' no') : '');
}

/* ③ 깡통 제자리 */
$('#btnCanReset').addEventListener('click', guard(() => {
  S.can.roll = 0; S.can.v = 0; S.can.run = { q: canNow().q, start: 0 };
  sound.arrive(); changed();
}));

/* ═════════════ 탭·위 띠 단추 ═════════════ */
function setTab(t, quiet = false) {
  if (!['1', '2', '3'].includes(t)) return;
  app.tab = t;
  $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $('#obsCard').hidden = t !== '1'; $('#labCard').hidden = t !== '2'; $('#canCard').hidden = t !== '3';
  $('#readsSphere').hidden = t === '3'; $('#readsCan').hidden = t !== '3';
  $('#cardGlass').classList.toggle('dim', t === '1');
  $('#btnZoom').classList.toggle('dim', t === '1'); $('#btnArrows').classList.toggle('dim', t === '1');
  $('#btnZoom').disabled = false;
  if (t !== '3') { const sp = sphereNow(t); V.X = sp.xr; V.Xv = 0; V.lastN = sp.n; }
  rollSound(0);
  if (!quiet) sfx.tab();
  syncSlider(); changed();
}
$$('.tab').forEach(b => b.addEventListener('click', guard(() => { if (b.dataset.tab !== app.tab) setTab(b.dataset.tab); })));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생 (스페이스바)' : '일시정지 (스페이스바)';
  $('#btnPlay').setAttribute('aria-pressed', String(p));
  if (p) rollSound(0);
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
$('#btnMute').addEventListener('click', () => { sound.toggleMute(); syncMute(); if (!sound.muted) sound.click(); });
$('#btnReset').addEventListener('click', guard(() => {
  const t = app.tab;
  S.rods[t] = t === '3' ? { rod: 'none', p: P_MAX } : { rod: 'none', d: D_MAX };
  S.zoom = false; S.arrows = false;
  if (t === '3') { S.can.roll = 0; S.can.v = 0; S.can.run = { q: 0, start: 0 }; }
  V.X = 0; V.Xv = 0; V.tag = null;
  sound.reset(); toast('지금 탭의 장면을 처음으로 돌렸어요 (기록은 그대로)'); syncSlider(); changed();
}));
$('#introClose').addEventListener('click', () => { S.introClosed = true; $('#intro').hidden = true; sound.softLow(); changed(); });
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || app.locked) return;
  const t = e.target; if (t && /^(BUTTON|INPUT|SELECT|TEXTAREA|A|CANVAS)$/.test(t.tagName)) return;
  e.preventDefault(); setPaused(!app.paused); sound.click();
});
function guard(fn) { return (...a) => { if (app.locked) return; return fn(...a); }; }

/* ═════════════ 화면 글자 갱신 ═════════════ */
function renderPanel() {
  const rod = curRod();
  $$('.rcard').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rod === rod)));
  const showRub = rod === 'straw';
  $('#rubBox').hidden = !showRub; $('#rubOff').hidden = showRub;
  $('#rodNote').textContent = app.tab !== '3' && !S.hung ? '먼저 금속 구를 매달아요' : rod === 'none' ? '카드를 누르면 막대가 나타나요' : `지금: ${rodName(rod)}`;
  $('#btnZoom').setAttribute('aria-pressed', String(zoomOn()));
  $('#btnArrows').setAttribute('aria-pressed', String(S.arrows && app.tab !== '1'));
  if (app.tab === '3') {
    const c = canNow();
    $('#mCanGap').textContent = rod === 'none' ? '—' : `${f1(c.g)} cm`;
    $('#mRoll').textContent = `${f1(S.can.roll)} cm`;
    $('#mRollMax').textContent = `${f1(S.can.max)} cm`;
    const run = r1(S.can.roll - S.can.run.start);
    $('#canRodName').textContent = rod === 'none' ? '—' : rodName(rod);
    $('#canRodName').className = rod === 'none' ? 'empty' : '';
    $('#canRun').textContent = rod === 'none' ? '—' : `${f1(Math.max(0, run))} cm`;
    $('#canRun').className = rod === 'none' ? 'empty' : '';
    const bb = S.can.best;
    $('#canLog').textContent = `가장 멀리 — (+)유리 막대: ${bb['1'] ? f1(bb['1']) + ' cm' : '—'} · (−)빨대: ${bb['-1'] ? f1(bb['-1']) + ' cm' : '—'}`;
  } else {
    const sp = sphereNow(app.tab);
    $('#mGap').textContent = rod === 'none' ? '—' : `${f1(sp.d)} cm`;
    $('#mPull').textContent = `${f1(sp.x)} cm`;
    const e = $('#mE');
    if (zoomOn()) { e.textContent = `${sp.near}개 / ${sp.far}개`; e.className = ''; }
    else { e.textContent = app.tab === '1' ? '② 탭 돋보기에서 봐요' : '돋보기를 켜 보세요'; e.className = 'off'; }
  }
  // 관찰 기록표
  [['no', '#obsNo', S.tried0 || MDONE.has('s0')], ['ch', '#obsCh', S.tried1 || MDONE.has('s1')]].forEach(([k, sel, ok]) => {
    $(sel).querySelectorAll('.chip').forEach(c => { c.disabled = !ok; c.setAttribute('aria-pressed', String(S.obs[k] === c.dataset.v)); c.title = ok ? '' : '먼저 이 실험을 해 봐요'; });
  });
  renderRub(); renderLabels(); renderSteps();
}

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: '1', name: '① 해 보기' },
  { tab: '2', name: '② 원자 모형' },
  { tab: '3', name: '③ 금속 깡통' },
];
const TABNUM = { 1: '①', 2: '②', 3: '③' };
const MISSIONS = [
  { id: 'hang', label: '매달기', step: '금속 구 매달기', tab: '1', text: '금속 구를 끌어 스탠드 실 끝에 매달기', ok: () => S.hung },
  { id: 's0', label: '빨대', step: '빨대 가까이', tab: '1', text: '문지르지 않은 빨대를 금속 구에 가까이 가져가기', ok: () => S.tried0 },
  { id: 'rub', label: '문지르기', step: '털가죽 문지르기', tab: '1', text: '빨대를 털가죽으로 문지르기', ok: () => S.strawCharged },
  { id: 's1', label: '대전빨대', step: '문지른 빨대 가까이', tab: '1', text: '문지른 빨대를 금속 구에 가까이 가져가기', ok: () => S.tried1 },
  { id: 'obs', label: '기록표', step: '기록표 쓰기', tab: '1', text: '관찰 기록표 두 줄 고르기', ok: () => !!(S.obs.no && S.obs.ch) },
  { id: 'zoom', label: '돋보기', step: '돋보기 켜기', tab: '2', text: '돋보기를 켜 금속 구 속 원자 모형 보기', ok: () => S.zoomSeen },
  { id: 'neg', label: '(−)빨대', step: '(−)빨대 가까이', tab: '2', text: '(−)전하를 띤 빨대를 가까이 하고 전자 움직임 보기', ok: () => S.seenNeg },
  { id: 'pos', label: '(+)유리', step: '(+)유리 가까이', tab: '2', text: '(+)전하를 띤 유리 막대를 가까이 하고 전자 움직임 보기', ok: () => S.seenPos },
  { id: 'lab', label: '전하표지', step: '전하 표지', tab: '2', text: '두 경우의 가까운 쪽·먼 쪽 전하 표지를 붙이고 확인하기', ok: () => S.labels.neg.ok && S.labels.pos.ok },
  { id: 'force', label: '힘화살표', step: '힘 화살표', tab: '2', text: '전기력 화살표를 켜고 끌려오는 까닭 보기', ok: () => S.forceSeen },
  { id: 'away', label: '치우기', step: '멀리 치우기', tab: '2', text: '대전체를 멀리 치우고 전자가 어떻게 되는지 보기', ok: () => S.removedAfterInduce },
  { id: 'canP', label: '깡통+', step: '(+)유리로 굴리기', tab: '3', text: '(+)유리 막대로 금속 깡통을 3 cm 이상 굴려 오기', ok: () => r1(S.can.best['1']) >= 3 },
  { id: 'canN', label: '깡통−', step: '(−)빨대로 굴리기', tab: '3', text: '(−)빨대로도 금속 깡통 굴려 오기', ok: () => r1(S.can.best['-1']) >= 3 },
];
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = gr => MISSIONS.filter(m => m.tab === gr.tab).every(m => MDONE.has(m.id));

/* 화면 상태 → 관찰 기록(한 번 보면 남음). 미션 판정은 화면에 보이는 값과 같은 조건 */
function observe() {
  if (app.tab === '1' && S.hung) {
    const sp = sphereNow('1');
    if (sp.rod === 'straw0' && sp.d <= 5) S.tried0 = true;
    if (sp.rod === 'straw' && sp.q === -1 && sp.d <= 5 && sp.x >= 0.4) S.tried1 = true;
  }
  if (app.tab === '2' && S.hung) {
    const sp = sphereNow('2');
    if (S.zoom) {
      S.zoomSeen = true;
      if (sp.n >= 3 && sp.q === -1) S.seenNeg = true;
      if (sp.n >= 3 && sp.q === 1) S.seenPos = true;
      if (sp.n >= 3) S.inducedSeen = true;
      if (sp.n >= 3) S.induceArmed = true;
      if (S.induceArmed && sp.rod !== 'none' && sp.d >= 12 && sp.n === 0) S.removedAfterInduce = true;
    }
    if (S.arrows && sp.n >= 3) S.forceSeen = true;
  }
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
    bigMissions: GROUPS.map(x => TABNUM[x.tab] + (groupDone(x) ? '✓' : '○')).join(' '),
    obsNoCharge: S.obs.no, obsCharged: S.obs.ch, labelTries: S.labelTries, canRollMax: r1(S.can.max),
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
const ptBall = () => { const G = GS(); return toView(ballCenterNow(G)); };
const ptHook = () => { const G = GS(); return toView({ x: G.bx, y: G.ballY }); };
const ptHand = () => { const rg = rodGeom(); return toView({ x: Math.min(CW - 20, handX(rg)), y: rg.y }); };
/** 막대를 d(또는 ③ p)에 두었을 때 손 위치 */
const ptHandAt = v => () => {
  const rg = rodGeom(), tip = app.tab === '3' ? rg.G.canRight0 + v * rg.s : rg.G.bx + rg.G.br + v * rg.s;
  return toView({ x: Math.min(CW - 20, tip + 8.5 * rg.s), y: rg.y });
};
const ptFur = () => { const r = fur.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const hangHint = { target: ST, point: ptBall, action: 'drag', toPoint: ptHook, text: '책상 위 <b>금속 구</b>를 끌어 실 끝 <b>고리</b>까지 옮겨 놓아요.' };
const cardHint = (rod, text) => ({ target: rod === 'straw0' ? '#cardStraw0' : rod === 'straw' ? '#cardStraw' : '#cardGlass', action: 'click', text });
const furHint = () => ({ target: '#rubTrack', point: ptFur, action: 'slide', text: '<b>털가죽</b>을 빨대 위에서 왼쪽 끝 ↔ 오른쪽 끝으로 왔다 갔다 문질러요. (🧶 문지르기 단추도 돼요)' });
const rodHint = (to, text) => ({ target: ST, point: ptHand, action: 'drag', toPoint: ptHandAt(to), text });
function chargedStrawHint(text) {
  if (curRod() !== 'straw') return cardHint('straw', '<b>빨대 + 털가죽</b> 카드를 눌러요.');
  if (!S.strawCharged) return furHint();
  return rodHint(3.5, text);
}
const HINTS = {
  hang: hangHint,
  s0: () => !S.hung ? hangHint : curRod() !== 'straw0' ? cardHint('straw0', '<b>빨대(문지르지 않음)</b> 카드를 눌러요.')
    : rodHint(4, '손에 든 빨대를 끌어 금속 구 가까이(5 cm 안) 천천히 옮겨요. 닿지 않게!'),
  rub: () => !S.hung ? hangHint : curRod() !== 'straw' ? cardHint('straw', '<b>빨대 + 털가죽</b> 카드를 눌러 털가죽을 꺼내요.') : furHint(),
  s1: () => !S.hung ? hangHint : chargedStrawHint('문지른 빨대를 같은 방법으로 가까이 가져가 <b>금속 구</b>를 잘 봐요.'),
  obs: () => {
    const row = !S.obs.no ? '#obsNo' : '#obsCh';
    return { target: `${row} .chips`, action: 'click', text: '두 번의 실험에서 금속 구가 어떻게 됐는지 골라요.' };
  },
  zoom: () => !S.hung ? hangHint : { target: '#btnZoom', action: 'click', text: '<b>🔍 돋보기</b>를 눌러 금속 구 속을 들여다봐요.' },
  neg: () => !S.hung ? hangHint : !S.zoom ? { target: '#btnZoom', action: 'click', text: '<b>🔍 돋보기</b>를 먼저 켜요.' }
    : chargedStrawHint('가까이 가져가며 파란 <b>전자</b>와 빨간 <b>원자핵</b>을 봐요.'),
  pos: () => !S.hung ? hangHint : !S.zoom ? { target: '#btnZoom', action: 'click', text: '<b>🔍 돋보기</b>를 먼저 켜요.' }
    : curRod() !== 'glass' ? cardHint('glass', '<b>(+)유리 막대</b> 카드를 눌러요.')
      : rodHint(3.5, '이번에는 유리 막대예요. 가까이 가져가며 <b>전자</b>가 어느 쪽으로 가는지 봐요.'),
  lab: () => {
    const cs = !S.labels.neg.ok ? 'neg' : 'pos', L = S.labels[cs], row = `.lbrow[data-case="${cs}"]`;
    const empty = !L.far ? 'far' : !L.near ? 'near' : null;
    if (empty) return { target: '#tokens', action: 'drag', to: `${row} .slot[data-side="${empty}"]`, text: '전자가 많이 모인 쪽은 어떤 전하를 띨까요? <b>표지</b>를 끌어 칸에 놓아요.' };
    return { target: `${row} .lbcheck`, action: 'click', text: '두 칸을 채웠으면 <b>확인</b>을 눌러요.' };
  },
  force: () => {
    const sp = sphereNow('2');
    if (!S.hung) return hangHint;
    if (sp.n < 3) return sp.rod === 'none' || sp.q === 0 ? cardHint('glass', '전하를 띤 대전체 카드를 골라요.') : rodHint(3.5, '대전체를 금속 구 가까이 가져가요.');
    return { target: '#btnArrows', action: 'click', text: '<b>→ 전기력 화살표</b>를 켜고 두 화살표의 길이를 비교해 봐요.' };
  },
  away: () => {
    const sp = sphereNow('2');
    if (!S.hung) return hangHint;
    if (!S.zoom) return { target: '#btnZoom', action: 'click', text: '<b>🔍 돋보기</b>를 켜요.' };
    if (!S.induceArmed || sp.rod === 'none' || sp.q === 0) return sp.rod !== 'none' && sp.q !== 0 ? rodHint(3.5, '먼저 대전체를 가까이 해 전자가 움직이게 해요.') : cardHint('glass', '전하를 띤 대전체 카드를 골라요.');
    return rodHint(15, '막대를 오른쪽 끝으로 멀리 치우고 <b>돋보기</b> 속을 봐요.');
  },
  canP: () => curRod() !== 'glass' ? cardHint('glass', '<b>(+)유리 막대</b> 카드를 눌러요.')
    : rodHint(Math.max(S.can.roll + 4, 5), '막대를 깡통 쪽으로 <b>천천히</b> 가져가요. 닿지 않게!'),
  canN: () => {
    if (curRod() !== 'straw') return cardHint('straw', '이번에는 <b>빨대 + 털가죽</b> 카드를 눌러요.');
    if (!S.strawCharged) return furHint();
    if (S.can.roll > 14 && S.can.v === 0) return { target: '#btnCanReset', action: 'click', text: '<b>깡통 제자리</b>를 눌러 깡통을 처음 자리로 돌려요.' };
    return rodHint(Math.max(S.can.roll + 4, 5), '(−)빨대로 해 봐요. 깡통이 어느 쪽으로 가나요?');
  },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });

/* ═════════════ SimBridge ═════════════ */
let dirty = true;
function changed() { dirty = true; needDraw = true; }
function bridgeState() {
  const sp = sphereNow(), cn = canNow(), rod = curRod(), q = qOf(rod);
  const lb = c => `먼:${S.labels[c].far || ''},가까운:${S.labels[c].near || ''}`;
  return {
    tab: app.tab, hung: S.hung, rod: rod === 'straw' && !S.strawCharged ? 'straw' : rod, rodCharge: rod === 'none' ? '0' : chargeTxt(q),
    rubCount: S.rubCount, gapCm: sp.d, pullCm: sp.x, movedE: sp.n, nearE: sp.near, farE: sp.far, totalPlus: 16, totalMinus: 16,
    zoom: S.zoom, forceArrows: S.arrows, obsNoCharge: S.obs.no, obsCharged: S.obs.ch,
    labelNeg: lb('neg'), labelPos: lb('pos'), labelNegOk: S.labels.neg.ok, labelPosOk: S.labels.pos.ok, labelTries: S.labelTries,
    removedAfterInduce: S.removedAfterInduce,
    canGapCm: r1(cn.g), canRollCm: r1(S.can.roll), canRollMax: r1(S.can.max), canRod: S.can.lastRod,
    paused: app.paused, quality: app.quality,
  };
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
    app.wasPaused = app.paused; setPaused(true); V.rodDrag = null; V.ballDrag = null; furDrag = null; tokDrag = null;
    closeMissions(); closeRestart(); elGap.disabled = true;
  } else { elGap.disabled = false; setPaused(app.wasPaused); }
  needDraw = true;
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 움직임 ═════════════ */
function stepSphere(dt) {
  const sp = sphereNow(app.tab);
  // 감쇠 진동: 약 1초 안에 새 자리에 멈춤
  const w = 2 * Math.PI * 1.1, z = 0.5;
  V.Xv += (-w * w * (V.X - sp.xr) - 2 * z * w * V.Xv) * dt;
  V.X += V.Xv * dt;
  if (Math.abs(V.X - sp.xr) < 1e-4 && Math.abs(V.Xv) < 1e-4) { V.X = sp.xr; V.Xv = 0; }
  if (sp.x >= 0.3 && !V.swung) { V.swung = true; sfx.swing(); }
  if (sp.x < 0.3) V.swung = false;
  if (zoomOn() && sp.n !== V.lastN) { sfx.electrons(Math.abs(sp.n - V.lastN)); }
  V.lastN = sp.n;
  if (zoomOn()) V.field.update(dt, sp.far, sp.near);
}
function stepCan(dt) {
  const c = canNow(), C = S.can;
  if (c.q !== C.run.q) C.run = { q: c.q, start: C.roll };
  if (c.rod !== 'none') C.lastRod = c.rod === 'straw' && !S.strawCharged ? 'straw0' : c.rod;
  const a = c.q !== 0 ? canAccel(c.g) : 0;
  if (C.v > 0 || a > CAN_START) {
    C.v = Math.max(0, C.v + (a - CAN_DECEL) * dt);
    C.roll += C.v * dt;
    if (S.rods[3].p - C.roll <= 1) { C.roll = S.rods[3].p - 1; C.v = 0; }
    C.max = Math.max(C.max, C.roll);
    if (c.q !== 0) { const k = String(c.q); C.best[k] = Math.max(C.best[k], C.roll - C.run.start); }
    changed();
  }
  rollSound(C.v);
  if (zoomOn()) V.field.update(dt, 8, 8);
}
let last = performance.now(), lastField = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const run = !app.paused && !app.locked;
  if (CW < 20) resize();
  let anim = false;
  if (run) {
    if (app.tab === '3') { stepCan(dt); anim = S.can.v > 0 || zoomOn(); }
    else { stepSphere(dt); anim = Math.abs(V.Xv) > 1e-4 || Math.abs(V.X - sphereNow(app.tab).xr) > 1e-4; }
  }
  const slow = (zoomOn() && run) || (!S.hung && app.tab !== '3') || (V.tag && V.tag.until > now);
  if (V.tag && V.tag.until <= now) { V.tag = null; needDraw = true; }
  if (needDraw || anim || V.ballDrag || V.rodDrag || (slow && now - lastField > 33)) { lastField = now; draw(now); }
  requestAnimationFrame(frame);
}

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-2-7-1-02-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  const C = S.can;
  return {
    tab: app.tab, quality: app.quality, missions: [...MDONE],
    s: { ...S, can: { roll: C.roll, max: C.max, best: C.best, lastRod: C.lastRod, run: C.run, v: 0 } },
  };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    if (d.s && !d.keepMissions) {
      const b = freshS(), s = d.s;
      ['hung', 'strawCharged', 'zoom', 'arrows', 'tried0', 'tried1', 'zoomSeen', 'seenNeg', 'seenPos', 'forceSeen', 'inducedSeen', 'induceArmed', 'removedAfterInduce', 'introClosed']
        .forEach(k => { b[k] = !!s[k]; });
      b.rubCount = +s.rubCount || 0; b.halfStrokes = +s.halfStrokes || 0; b.labelTries = +s.labelTries || 0;
      const okRod = r => ['none', 'straw0', 'straw', 'glass'].includes(r);
      ['1', '2'].forEach(t => { const r = s.rods && s.rods[t]; if (r && okRod(r.rod)) b.rods[t] = { rod: t === '1' && r.rod === 'glass' ? 'none' : r.rod, d: clamp(snapHalf(+r.d || D_MAX), D_MIN, D_MAX) }; });
      const r3 = s.rods && s.rods[3]; if (r3 && okRod(r3.rod)) b.rods[3] = { rod: r3.rod, p: clamp(snapHalf(+r3.p || P_MAX), P_MIN, P_MAX) };
      if (s.obs) b.obs = { no: String(s.obs.no || ''), ch: String(s.obs.ch || '') };
      if (s.labels) ['neg', 'pos'].forEach(c => { const L = s.labels[c]; if (L) b.labels[c] = { far: L.far || '', near: L.near || '', ok: !!L.ok, msg: L.msg || '' }; });
      if (s.can) {
        b.can.roll = clamp(+s.can.roll || 0, 0, P_MAX - 1); b.can.max = +s.can.max || 0; b.can.lastRod = s.can.lastRod || '';
        b.can.best = { '1': +(s.can.best && s.can.best['1']) || 0, '-1': +(s.can.best && s.can.best['-1']) || 0 };
        b.can.run = s.can.run && typeof s.can.run.start === 'number' ? { q: +s.can.run.q || 0, start: s.can.run.start } : { q: 0, start: b.can.roll };
        if (b.rods[3].p - b.can.roll < 1) b.can.roll = Math.max(0, b.rods[3].p - 1);
      }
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
window.__sim = { get guide() { return guide; }, app, get S() { return S; }, V, MDONE, movedE, pullCm, nearCount, canAccel, sphereNow, canNow, bridgeState, setTab, setRodPos, GS, GC, rodGeom, ballCenterNow };
