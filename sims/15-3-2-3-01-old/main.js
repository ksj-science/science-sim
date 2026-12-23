// 15-3-2-3-01-old 기압 차이는 바람을 만들어 — 물·모래 가열과 바람 / 토리첼리 실험
import { sound } from '../../lib/sound.js';
import { clamp, lerp, paintRange, toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createFrontsUI } from './fronts.js';

const UNIT = '15-3-2-3-01-old';
SimBridge.init(UNIT);

/* ═════════════ 모형 (설계서 그대로) ═════════════ */
const ROOM = 20;                                     // 실내 온도, °C
const HEAT = { 모래: { eq: 42, tau: 8 }, 물: { eq: 25, tau: 8 } };   // 등 켬: Teq, τ(분)
const COOL = { 모래: { eq: ROOM, tau: 6 }, 물: { eq: ROOM, tau: 30 } }; // 등 끔
const MIN_PER_SEC = 0.5;                             // 화면 1초 = 실험 30초
const T_MAX = 30;                                    // 최대 30분
/** dT/dt = (Teq − T)/τ 의 정확한 해로 dtMin 분만큼 진행 */
const stepTemp = (T, mat, lampOn, dtMin) => {
  const p = (lampOn ? HEAT : COOL)[mat];
  return p.eq + (T - p.eq) * Math.exp(-dtMin / p.tau);
};
/** 높이 h(km)에서 기압 P = 1013 × e^(−h/7.5) hPa */
const pressureAt = h => 1013 * Math.exp(-h / 7.5);
/** 수은 기둥 수직 높이 H = 76 × P/1013 cm */
const hgHeight = P => 76 * P / 1013;

/* ═════════════ 표시 도우미 ═════════════ */
const r1 = v => Math.round(v * 10) / 10;
const f1 = v => { const x = r1(v) || 0; return (x < 0 ? '−' : '') + Math.abs(x).toFixed(1); };
const $ = s => document.querySelector(s);
const fmtClock = m => { const s = Math.round(m * 60); return `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`; };

/* ═════════════ 상태 ═════════════ */
const app = { tab: 'wind', paused: false, quality: 'high', locked: false, wasPaused: false };
const W = {
  left: '물', right: '모래', lamp: false, fast: false, t: 0, TL: ROOM, TR: ROOM, hist: [[0, ROOM, ROOM]],
  incense: false, incenseX: 0.5, predicted: false, predChoice: null, observe: -1, revealed: false,
  record10: '', rec10: null, recDir: '', reached10: false, lastMin: 0,
  ov: { flow: false, pressure: false, particles: false }, glow: 0,
};
const LOG = { predict: [], correct: 0, materials: [], overlays: new Set(), tilts: new Set([0]), alts: new Set([0]), smoke10: 0 };
const T = { tilt: 0, wide: false, alt: 0, tiltShown: 0, hShown: 76 };

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  switch() { tone({ freq: 2200, freq2: 1500, type: 'square', dur: 0.025, vol: 0.06 }); tone({ freq: 520, type: 'triangle', dur: 0.06, vol: 0.12, delay: 0.02 }); },
  minute() { tone({ freq: 1500, type: 'sine', dur: 0.035, vol: 0.06 }); },
  dingdong() { tone({ freq: 880, type: 'sine', dur: 0.5, vol: 0.15 }); tone({ freq: 698, type: 'sine', dur: 0.7, vol: 0.15, delay: 0.28 }); },
  ignite() { noise({ dur: 0.06, from: 5000, to: 3000, vol: 0.14 }); setTimeout(() => noise({ dur: 0.45, from: 400, to: 1600, vol: 0.08 }), 80); },
  mission() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.35, vol: 0.13, delay: i * 0.09 })); tone({ freq: 1568, type: 'sine', dur: 0.6, vol: 0.05, delay: 0.36 }); },
  right() { [784, 988, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.12, delay: i * 0.08 })); },
  wrong() { tone({ freq: 220, freq2: 185, type: 'triangle', dur: 0.35, vol: 0.18 }); },
  sand() { noise({ dur: 0.35, from: 3000, to: 900, vol: 0.09 }); },
  water() { sound.bubble(); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
};
/* ③ 전선 만들기 (3D는 탭을 처음 열 때 불러옴) */
const fronts = createFrontsUI({
  app, sfx, mark: () => mark(), setPaused: p => setPaused(p),
  onEvent: () => mark(),
  missionDone: (t, k) => MDONE.has(FRONT_MID[t] + FRONT_SUFFIX[k]),
  onLowFps: () => { setQuality('low'); toast('3D 화면이 느려서 그래픽 품질을 낮췄어요 (✨ 단추로 다시 높일 수 있어요)', 3800); },
});

let hum = null;
function humOn() {
  if (hum || !sound.ctx) return;
  const ctx = sound.ctx, t = ctx.currentTime;
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = 60; o2.type = 'sine'; o2.frequency.value = 120;
  lp.type = 'lowpass'; lp.frequency.value = 260;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.4);
  o.connect(lp); o2.connect(lp); lp.connect(g).connect(sound.master);
  o.start(t); o2.start(t);
  hum = { pause(p) { g.gain.setTargetAtTime(p ? 0.0001 : 0.012, ctx.currentTime, 0.08); },
    stop() { const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0.0001, n, 0.06); o.stop(n + 0.4); o2.stop(n + 0.4); } };
}
function humOff() { if (hum) { hum.stop(); hum = null; } }
function humSync() { if (W.lamp && app.tab === 'wind') { humOn(); if (hum) hum.pause(app.paused || app.locked); } else humOff(); }

/* ═════════════ 바람(흐름) 모형 ═════════════ */
// 상자 좌표: u(0 왼쪽 벽 ~ 1 오른쪽 벽), v(0 지표 ~ 1 위쪽). 왼쪽 접시 가운데 u=0.25, 오른쪽 0.75.
const UC_L = 0.25, UC_R = 0.75, KX = 0.065, FLOW_C = 0.1;
const sig = x => 1 / (1 + Math.exp(-x));
const hx = u => sig((u - UC_L) / KX) * sig((UC_R - u) / KX);
const dT = () => r1(W.TR) - r1(W.TL);                          // 오른쪽 − 왼쪽 (표시 값끼리)
const flowS = () => { const d = W.TR - W.TL; return Math.abs(d) < 0.5 ? 0 : clamp(d / 12, -1, 1); };
/** 흐름 함수 ψ = s·hx(u)·sin(πv) → du/dt = C·∂ψ/∂v, dv/dt = −C·∂ψ/∂u */
function flowVel(u, v, s) {
  if (!s) return [0, 0];
  const e = 0.002, vv = clamp(v, 0, 1);
  const h = hx(u), dh = (hx(u + e) - hx(u - e)) / (2 * e);
  return [FLOW_C * s * h * Math.PI * Math.cos(Math.PI * vv), -FLOW_C * s * dh * Math.sin(Math.PI * vv)];
}
const matNames = () => (W.left === W.right ? ['왼쪽', '오른쪽'] : [W.left, W.right]);
/** 지표 부근 연기 이동 방향 */
function smokeDir() {
  const s = flowS(); const [a, b] = matNames();
  if (s > 0) return `${a}→${b}`; if (s < 0) return `${b}→${a}`; return '위로';
}
const dirText = d => d === '위로' ? '곧게 위로' : d.replace('→', ' → ');
function highSide() { const s = flowS(); return s > 0 ? 'left' : s < 0 ? 'right' : 'none'; }

/* ═════════════ SimBridge ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
function bridgeState() {
  const P = pressureAt(T.alt), H = hgHeight(P);
  const pick = m => (W.left === m ? r1(W.TL) : W.right === m ? r1(W.TR) : '');
  return {
    tab: app.tab, leftMaterial: W.left, rightMaterial: W.right, lampOn: W.lamp, heatMin: r1(W.t),
    tempLeftC: r1(W.TL), tempRightC: r1(W.TR), tempWaterC: pick('물'), tempSandC: pick('모래'), tempDiffC: r1(dT()),
    record10: W.record10, highPressureSide: highSide(), incenseLit: W.incense, incenseX: Math.round(W.incenseX * 100) / 100,
    smokeDir: W.incense ? smokeDir() : '', predictLog: LOG.predict.join(','), predictCorrect: LOG.correct,
    materialsTried: LOG.materials.join(','), overlays: ['flow', 'pressure', 'particles'].filter(k => LOG.overlays.has(k)).join(','),
    tiltDeg: T.tilt, tubeWidth: T.wide ? '굵은 관' : '가는 관', altitudeKm: T.alt, pressureHpa: Math.round(P),
    hgHeightCm: r1(H), hgLengthCm: r1(H / Math.cos(T.tilt * Math.PI / 180)),
    tiltsTried: [...LOG.tilts].sort((a, b) => a - b).join(','), altitudesTried: [...LOG.alts].sort((a, b) => a - b).join(','),
    ...fronts.bridge(),
  };
}
function flush() {
  dirty = false;
  SimBridge.setState(bridgeState());
  checkMissions();
  guide && guide.refresh();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 200);

/* ═════════════ 캔버스 ═════════════ */
const cvs = { scene: $('#scene'), tgraph: $('#tgraph'), mini: $('#mini'), torr: $('#torr'), pgraph: $('#pgraph') };
const ctxs = {}; const size = {};
for (const k in cvs) ctxs[k] = cvs[k].getContext('2d');
let dpr = 1;
function resize() {
  dpr = app.quality === 'high' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  for (const k in cvs) {
    const r = cvs[k].getBoundingClientRect();
    size[k] = { w: Math.max(10, r.width), h: Math.max(10, r.height) };
    cvs[k].width = Math.round(size[k].w * dpr); cvs[k].height = Math.round(size[k].h * dpr);
  }
  makeSand();
}
const ro = new ResizeObserver(() => resize());
Object.values(cvs).forEach(c => ro.observe(c));
const begin = k => { const g = ctxs[k]; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size[k].w, size[k].h); return [g, size[k].w, size[k].h]; };
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
function arrow(g, x0, y0, x1, y1, col, lw = 3, head = 10, dash = null) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - Math.cos(a) * head * 0.6, y1 - Math.sin(a) * head * 0.6); g.stroke();
  g.setLineDash([]);
  g.beginPath(); g.moveTo(x1, y1);
  g.lineTo(x1 - Math.cos(a - 0.45) * head, y1 - Math.sin(a - 0.45) * head);
  g.lineTo(x1 - Math.cos(a + 0.45) * head, y1 - Math.sin(a + 0.45) * head); g.closePath(); g.fill();
  g.restore();
}
function label(g, txt, x, y, { font = '700 13px sans-serif', col = '#fff', bg = 'rgba(0,0,0,.55)', align = 'center', pad = 5 } = {}) {
  g.save(); g.font = font; const w = g.measureText(txt).width; const h = parseInt(font.match(/(\d+)px/)[1], 10) + 6;
  const x0 = align === 'center' ? x - w / 2 - pad : align === 'left' ? x - pad : x - w - pad;
  if (bg) { g.fillStyle = bg; rr(g, x0, y - h / 2, w + pad * 2, h, 6); g.fill(); }
  g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(txt, x, y + 0.5); g.restore();
}

/* ═════════════ ① 장면 기하 ═════════════ */
function geomW() {
  const { w, h } = size.scene;
  const ground = h * 0.86;
  const bx0 = w * 0.09, bx1 = w * 0.91;
  const surf = ground - Math.max(18, h * 0.1);            // 접시 속 물·모래 표면
  const top = h * 0.31;                                     // 흐름 상자 위
  const wallTop = h * 0.30;                                 // 바람막이 위
  const lampY = h * 0.035, lampH = h * 0.15;
  const uToX = u => bx0 + u * (bx1 - bx0), vToY = v => surf - v * (surf - top);
  const plateW = (bx1 - bx0) * 0.36;
  return { w, h, ground, bx0, bx1, surf, top, wallTop, lampY, lampH, uToX, vToY, plateW };
}
const incenseU = () => 0.05 + W.incenseX * 0.9;

/* 연기 퍼프 그림 (미리 그림) */
const puff = document.createElement('canvas'); puff.width = puff.height = 64;
{ const g = puff.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(235,235,240,0.9)'); gr.addColorStop(0.5, 'rgba(220,222,230,0.4)'); gr.addColorStop(1, 'rgba(220,222,230,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
/* 모래 알갱이 무늬 */
let sandDots = [];
function makeSand() { sandDots = Array.from({ length: 140 }, () => [Math.random(), Math.random(), Math.random()]); }

/* ═════════════ 입자 ═════════════ */
const smoke = [];
let smokeAcc = 0;
const air = Array.from({ length: 120 }, () => ({ u: 0.03 + Math.random() * 0.94, v: Math.random() * 0.96 + 0.02 }));
function updateSmoke(dt) {
  const s = flowS(), hq = app.quality === 'high', maxN = hq ? 220 : 110;
  if (W.incense) {
    smokeAcc += dt * (hq ? 34 : 17);
    while (smokeAcc >= 1) {
      smokeAcc -= 1;
      if (smoke.length < maxN) smoke.push({ u: incenseU() + (Math.random() - 0.5) * 0.004, v: 0.27, age: 0, life: 6 + Math.random() * 2.5, sz: 0.6 + Math.random() * 0.5 });
    }
  }
  for (let i = smoke.length - 1; i >= 0; i--) {
    const p = smoke[i];
    const [du, dv] = flowVel(p.u, p.v, s);
    p.u += (du + (Math.random() - 0.5) * 0.03) * dt;
    p.v += (dv + 0.075 + (Math.random() - 0.5) * 0.03) * dt;
    p.u = clamp(p.u, 0.01, 0.99); if (p.v < 0.02) p.v = 0.02;
    p.age += dt;
    if (p.age > p.life || p.v > 1.25) smoke.splice(i, 1);
  }
}
function updateAir(dt) {
  const s = flowS();
  for (const p of air) {
    const [du, dv] = flowVel(p.u, p.v, s);
    p.u += (du * 1.2 + (Math.random() - 0.5) * 0.04) * dt;
    p.v += (dv * 1.2 + (Math.random() - 0.5) * 0.06) * dt;
    if (p.u < 0.02) p.u = 0.02 + Math.random() * 0.01; if (p.u > 0.98) p.u = 0.97 + Math.random() * 0.01;
    if (p.v < 0.01) p.v = 0.02; if (p.v > 0.99) p.v = 0.98;
  }
}

/* ═════════════ ① 시간·온도 진행 ═════════════ */
function updateWind(dtSec) {
  if (W.t >= T_MAX) return;
  const started = W.lamp || W.t > 0;
  if (!started) return;
  let dm = dtSec * MIN_PER_SEC * (W.fast ? 2 : 1);
  // 10분에 정확히 멈추기
  if (!W.reached10 && W.t < 10 && W.t + dm >= 10) dm = 10 - W.t;
  if (W.t + dm > T_MAX) dm = T_MAX - W.t;
  W.TL = stepTemp(W.TL, W.left, W.lamp, dm);
  W.TR = stepTemp(W.TR, W.right, W.lamp, dm);
  W.t += dm;
  const lastH = W.hist[W.hist.length - 1];
  if (W.t - lastH[0] >= 0.1 || Math.abs(W.t - 10) < 1e-9 || W.t >= T_MAX) W.hist.push([W.t, W.TL, W.TR]);
  const m = Math.floor(W.t + 1e-9);
  if (m > W.lastMin) { W.lastMin = m; if (W.lamp && m !== 10) sfx.minute(); }
  if (!W.reached10 && Math.abs(W.t - 10) < 1e-9) reach10();
  if (W.t >= T_MAX - 1e-9) { setPaused(true); toast('30분까지 관찰했어요. 재료를 바꾸거나 초기화해서 다시 해 보세요.', 3200); }
  mark();
}
function reach10() {
  W.reached10 = true;
  W.rec10 = [r1(W.TL), r1(W.TR)];
  W.record10 = `${W.left}:${W.rec10[0].toFixed(1)},${W.right}:${W.rec10[1].toFixed(1)}`;
  if (W.left !== W.right) LOG.lastRec = r1(W.left === '모래' ? W.rec10[0] - W.rec10[1] : W.rec10[1] - W.rec10[0]);
  const combo = `${W.left}-${W.right}`;
  if (!LOG.materials.includes(combo)) LOG.materials.push(combo);
  // 실험 순서는 10분 가열 → 예상 → 관찰. 10분 전에 한 예상은 10분에 다시 하게 함(향도 끔)
  if (W.predicted && W.observe <= 0) {
    W.predicted = false; W.predChoice = null; W.revealed = false;
    if (W.incense) { W.incense = false; $('#btnIncense').setAttribute('aria-pressed', 'false'); }
  }
  setPaused(true);
  sfx.dingdong();
  showBubble('10분이 지났어요. 물과 모래의 온도를 기록해 보세요. (재생을 누르면 계속 가열해요)', '', 6000);
  ['#recL', '#recR'].forEach(s => { const e = $(s); e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); });
  renderRecord(); mark();
}

/* 말풍선 */
let bubbleTimer = 0;
function showBubble(txt, cls = '', ms = 4000) {
  const b = $('#bubble'); b.textContent = txt; b.className = 'bubble ' + cls; b.hidden = false;
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.hidden = true; }, ms);
}

/* ═════════════ ① 그리기 ═════════════ */
function drawScene(now) {
  const [g, w, h] = begin('scene'); const G = geomW(); const hq = app.quality === 'high';
  // 배경
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#151a23'); bg.addColorStop(1, '#232a35');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // 탁자
  const tb = g.createLinearGradient(0, G.ground, 0, h); tb.addColorStop(0, '#6b4e36'); tb.addColorStop(1, '#3d2c1f');
  g.fillStyle = tb; g.fillRect(0, G.ground, w, h - G.ground);
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, G.ground, w, 2);
  // 바람막이 뒤판
  const bw0 = G.bx0 + 18, bw1 = G.bx1 - 18;
  const card = g.createLinearGradient(0, G.wallTop, 0, G.ground); card.addColorStop(0, '#a98a62'); card.addColorStop(1, '#8c6f4c');
  g.fillStyle = card; g.fillRect(bw0, G.wallTop, bw1 - bw0, G.ground - G.wallTop);
  g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1;
  for (let x = bw0 + 6; x < bw1; x += 7) { g.beginPath(); g.moveTo(x, G.wallTop + 2); g.lineTo(x, G.ground); g.stroke(); }
  // 등 빛
  const glow = W.glow;
  if (glow > 0.01) {
    const lx = w / 2, ly = G.lampY + G.lampH;
    g.save(); g.globalAlpha = glow;
    const cone = g.createLinearGradient(0, ly, 0, G.surf);
    cone.addColorStop(0, 'rgba(255,90,50,.55)'); cone.addColorStop(1, 'rgba(255,70,40,.12)');
    g.fillStyle = cone; g.beginPath(); g.moveTo(lx - G.lampH * 0.55, ly); g.lineTo(lx + G.lampH * 0.55, ly);
    g.lineTo(G.bx1 - 10, G.surf); g.lineTo(G.bx0 + 10, G.surf); g.closePath(); g.fill();
    if (hq) {
      const rg = g.createRadialGradient(lx, ly, 10, lx, ly + h * 0.2, h * 0.7);
      rg.addColorStop(0, 'rgba(255,110,60,.45)'); rg.addColorStop(1, 'rgba(255,60,30,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
    }
    g.restore();
  }
  // 옆판 (원근 느낌)
  const side = (x, dir) => {
    g.fillStyle = '#7a5f40'; g.beginPath(); g.moveTo(x, G.wallTop); g.lineTo(x + dir * 18, G.wallTop + 16);
    g.lineTo(x + dir * 18, G.ground + 6); g.lineTo(x, G.ground); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(Math.min(x, x + dir * 18), G.wallTop + 8, 18, 3);
  };
  side(bw0, -1); side(bw1, 1);
  label(g, '바람막이', bw0 + 44, G.wallTop + 14, { font: '700 12px sans-serif', bg: 'rgba(0,0,0,.35)', col: '#f2e3cf' });

  // 공기 입자 (뒤)
  if (W.ov.particles) drawAir(g, G);
  // 공기 흐름
  if (W.ov.flow) drawFlow(g, G);

  // 접시
  const s = flowS();
  drawPlate(g, G, 0, W.left, W.TL, now, hq);
  drawPlate(g, G, 1, W.right, W.TR, now, hq);
  // 연기
  drawSmoke(g, G);
  // 향
  drawIncense(g, G, now);
  // 기압 표시기
  if (W.ov.pressure) drawPressure(g, G);
  // 적외선등
  drawLamp(g, G);
  void s;
}
function plateBox(G, i) {
  const cx = G.uToX(i ? UC_R : UC_L), pw = G.plateW;
  return { x0: cx - pw / 2, x1: cx + pw / 2, cx, top: G.surf - 6, bot: G.ground };
}
function drawPlate(g, G, i, mat, Tc, now, hq) {
  const P = plateBox(G, i);
  const inset = 8;
  // 접시 몸통 (사다리꼴)
  const met = g.createLinearGradient(0, P.top, 0, P.bot); met.addColorStop(0, '#c9d0d8'); met.addColorStop(1, '#7d8792');
  g.fillStyle = met; g.beginPath(); g.moveTo(P.x0, P.top); g.lineTo(P.x1, P.top); g.lineTo(P.x1 - inset, P.bot); g.lineTo(P.x0 + inset, P.bot); g.closePath(); g.fill();
  // 내용물
  const cy = G.surf, ch = (P.bot - cy) - 5;
  if (mat === '물') {
    const k = clamp((Tc - ROOM) / 8, 0, 1);
    const wg = g.createLinearGradient(0, cy, 0, cy + ch);
    wg.addColorStop(0, `rgb(${lerp(70, 110, k)},${lerp(150, 150, k)},${lerp(225, 215, k)})`); wg.addColorStop(1, '#1f5d9e');
    g.fillStyle = wg; g.fillRect(P.x0 + 4, cy, P.x1 - P.x0 - 8, ch);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6; g.beginPath();
    for (let x = P.x0 + 6; x <= P.x1 - 6; x += 3) { const y = cy + 1.5 + Math.sin(x * 0.09 + now * 0.002) * 1.2; x === P.x0 + 6 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  } else {
    const k = hq ? clamp((Tc - ROOM) / 22, 0, 1) : 0;
    const sg = g.createLinearGradient(0, cy, 0, cy + ch);
    sg.addColorStop(0, `rgb(${Math.round(lerp(222, 240, k))},${Math.round(lerp(186, 130, k))},${Math.round(lerp(122, 80, k))})`); sg.addColorStop(1, '#a9844e');
    g.fillStyle = sg;
    g.beginPath(); g.moveTo(P.x0 + 4, cy + 3); g.quadraticCurveTo(P.cx, cy - 4, P.x1 - 4, cy + 3); g.lineTo(P.x1 - 4, cy + ch); g.lineTo(P.x0 + 4, cy + ch); g.closePath(); g.fill();
    if (hq) {
      for (const [a, b, c] of sandDots) {
        const x = P.x0 + 8 + a * (P.x1 - P.x0 - 16), y = cy + 3 + b * (ch - 5);
        g.fillStyle = c < 0.5 ? 'rgba(120,85,40,.35)' : 'rgba(255,245,220,.35)'; g.fillRect(x, y, 1.6, 1.6);
      }
    }
  }
  g.strokeStyle = '#59626d'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(P.x0, P.top); g.lineTo(P.x1, P.top); g.stroke();
  // 이름표
  label(g, mat, P.cx, P.bot + Math.min(18, (G.h - P.bot) * 0.5), { font: '700 15px sans-serif', bg: mat === '물' ? 'rgba(42,127,214,.9)' : 'rgba(196,110,30,.92)' });
  // 디지털 온도계 (바깥쪽 모서리)
  const outer = i ? P.x1 - 14 : P.x0 + 14;
  const bw = 66, bh = 34, bx = i ? outer - bw + 30 : outer - 30, by = G.surf - bh - 46;
  g.strokeStyle = '#d6d9de'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(outer, by + bh); g.lineTo(outer, G.surf + 10); g.stroke();
  g.fillStyle = '#e9ecef'; rr(g, bx, by, bw, bh, 6); g.fill();
  g.fillStyle = '#20302a'; rr(g, bx + 4, by + 4, bw - 8, bh - 14, 3); g.fill();
  g.fillStyle = '#9cf5b8'; g.font = '700 13px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(f1(Tc) + '°C', bx + bw / 2, by + 4 + (bh - 14) / 2 + 0.5);
  g.fillStyle = '#5b6577'; g.font = '700 9px sans-serif'; g.fillText('온도계', bx + bw / 2, by + bh - 5);
}
function drawLamp(g, G) {
  const lx = G.w / 2, y0 = G.lampY, lh = G.lampH;
  g.strokeStyle = '#555c66'; g.lineWidth = 4; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, y0 + lh * 0.2); g.stroke();
  const sh = g.createLinearGradient(lx - lh, 0, lx + lh, 0); sh.addColorStop(0, '#3b4350'); sh.addColorStop(0.5, '#808a98'); sh.addColorStop(1, '#3b4350');
  g.fillStyle = sh; g.beginPath(); g.moveTo(lx - lh * 0.25, y0 + lh * 0.15); g.lineTo(lx + lh * 0.25, y0 + lh * 0.15);
  g.lineTo(lx + lh * 0.62, y0 + lh); g.lineTo(lx - lh * 0.62, y0 + lh); g.closePath(); g.fill();
  // 전구
  g.fillStyle = W.lamp ? `rgba(255,${Math.round(120 - 40 * W.glow)},60,1)` : '#6a6f78';
  g.beginPath(); g.ellipse(lx, y0 + lh * 0.98, lh * 0.45, lh * 0.16, 0, 0, Math.PI); g.fill();
  label(g, W.lamp ? '적외선등 켜짐' : '적외선등', lx + lh * 0.75, y0 + lh * 1.2, { font: '700 12px sans-serif', align: 'left', bg: W.lamp ? 'rgba(200,54,29,.85)' : 'rgba(0,0,0,.4)' });
}
function drawIncense(g, G, now) {
  const x = G.uToX(incenseU()), yb = G.ground, yt = G.vToY(0.27);
  // 받침
  g.fillStyle = '#4b4f57'; rr(g, x - 13, yb - 9, 26, 9, 3); g.fill();
  g.strokeStyle = '#8a5a3c'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, yb - 8); g.lineTo(x, yt); g.stroke();
  if (W.incense) {
    const f = 0.7 + 0.3 * Math.sin(now * 0.012);
    g.fillStyle = `rgba(255,${Math.round(80 + 60 * f)},40,1)`; g.beginPath(); g.arc(x, yt, 3.2, 0, Math.PI * 2); g.fill();
    if (app.quality === 'high') { g.fillStyle = 'rgba(255,120,50,.3)'; g.beginPath(); g.arc(x, yt, 8 * f, 0, Math.PI * 2); g.fill(); }
  } else { g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(x, yt, 2.5, 0, Math.PI * 2); g.fill(); }
  // 끌기 손잡이 표시
  g.fillStyle = dragging ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.45)';
  g.font = '700 12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('◂ 향 ▸', x, yb - 20);
}
function drawSmoke(g, G) {
  const span = G.bx1 - G.bx0;
  for (const p of smoke) {
    const k = p.age / p.life, a = (1 - k) * (k < 0.08 ? k / 0.08 : 1) * 0.55;
    const r = (5 + 22 * k) * p.sz * clamp(span / 700, 0.7, 1.3);
    g.globalAlpha = a; g.drawImage(puff, G.uToX(p.u) - r, G.vToY(p.v) - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
}
function drawAir(g, G) {
  const s = flowS(), uc = s > 0 ? UC_L : UC_R, mag = Math.abs(s);
  const span = Math.max(1, Math.abs(W.TR - W.TL));
  for (const p of air) {
    const wgt = Math.max(0, 1 - p.v / 0.5);
    const u = p.u + (uc - p.u) * 0.35 * mag * wgt;
    // 그 자리 온도: 두 접시 사이를 부드럽게 섞음
    const tHere = lerp(W.TL, W.TR, sig((u - 0.5) / 0.08)) * (1 - p.v * 0.5) + ((W.TL + W.TR) / 2) * p.v * 0.5;
    const k = clamp((tHere - ROOM) / 15, 0, 1);
    void span;
    g.fillStyle = `rgba(${Math.round(lerp(90, 255, k))},${Math.round(lerp(170, 150, k))},${Math.round(lerp(255, 70, k))},.9)`;
    g.beginPath(); g.arc(G.uToX(u), G.vToY(p.v), 3.2, 0, Math.PI * 2); g.fill();
  }
}
function drawFlow(g, G) {
  const s = flowS();
  if (!s) { label(g, '두 접시의 온도가 같아 공기 흐름이 거의 없어요', G.w / 2, G.vToY(0.55), { font: '700 13px sans-serif' }); return; }
  const dir = Math.sign(s), m = Math.abs(s);
  const xL = G.uToX(UC_L), xR = G.uToX(UC_R), yLo = G.vToY(0.13), yHi = G.vToY(0.86);
  const warmX = dir > 0 ? xR : xL, coldX = dir > 0 ? xL : xR;
  const a = 0.35 + 0.55 * m, lw = 3 + 5 * m;
  // 지표 부근 (굵게)
  arrow(g, coldX + dir * 40, yLo, warmX - dir * 40, yLo, `rgba(120,220,255,${a})`, lw, 18);
  label(g, '지표 부근 바람', (xL + xR) / 2, yLo + 20, { font: '700 12px sans-serif', bg: 'rgba(0,60,90,.7)' });
  // 따뜻한 쪽 상승
  arrow(g, warmX, G.vToY(0.22), warmX, G.vToY(0.78), `rgba(255,120,80,${a})`, lw * 0.8, 16);
  // 위쪽 (점선)
  arrow(g, warmX - dir * 40, yHi, coldX + dir * 40, yHi, `rgba(255,200,170,${a * 0.9})`, 2.5 + 2 * m, 14, [10, 7]);
  label(g, '위쪽', (xL + xR) / 2, yHi - 16, { font: '700 12px sans-serif', bg: 'rgba(0,0,0,.45)' });
  // 차가운 쪽 하강
  arrow(g, coldX, G.vToY(0.78), coldX, G.vToY(0.22), `rgba(110,210,230,${a})`, lw * 0.8, 16);
}
function drawPressure(g, G) {
  const mean = (W.TL + W.TR) / 2, same = flowS() === 0;
  [[UC_L, W.TL], [UC_R, W.TR]].forEach(([u, Tc]) => {
    const x = G.uToX(u) + G.plateW * 0.22, yb = G.surf - 12, gh = Math.min(70, (G.surf - G.top) * 0.36), gw = 16;
    const lvl = same ? 0.5 : 0.5 + 0.42 * clamp(-(Tc - mean) / 6, -1, 1);
    g.fillStyle = 'rgba(255,255,255,.9)'; rr(g, x - gw / 2 - 2, yb - gh - 2, gw + 4, gh + 4, 5); g.fill();
    g.fillStyle = '#e3e8ee'; g.fillRect(x - gw / 2, yb - gh, gw, gh);
    const hi = !same && Tc < mean;
    g.fillStyle = same ? '#8b95a5' : hi ? '#2f6fe0' : '#e0532f';
    g.fillRect(x - gw / 2, yb - gh * lvl, gw, gh * lvl);
    const txt = same ? '기압이 같다' : hi ? '기압이 높다' : '기압이 낮다';
    label(g, txt, x, yb - gh - 16, { font: '700 13px sans-serif', bg: same ? 'rgba(70,80,95,.9)' : hi ? 'rgba(30,90,200,.92)' : 'rgba(200,70,40,.92)' });
  });
}

/* 온도-시간 그래프 */
function drawTGraph() {
  const [g, w, h] = begin('tgraph');
  const L = 38, R = 12, Tp = 8, B = 36, pw = w - L - R, ph = h - Tp - B;
  const xMax = W.t <= 10 + 1e-9 ? 10 : W.t <= 20 ? 20 : 30;
  const X = m => L + (m / xMax) * pw, Y = c => Tp + (1 - (c - 15) / 30) * ph;
  g.font = '12px sans-serif'; g.fillStyle = '#5b6577'; g.strokeStyle = '#e3e8ee'; g.lineWidth = 1;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let c = 15; c <= 45; c += 5) { g.beginPath(); g.moveTo(L, Y(c)); g.lineTo(L + pw, Y(c)); g.stroke(); g.fillText(c, L - 5, Y(c)); }
  g.textAlign = 'center'; g.textBaseline = 'top';
  const stepX = xMax === 10 ? 2 : 5;
  for (let m = 0; m <= xMax; m += stepX) { g.beginPath(); g.moveTo(X(m), Tp); g.lineTo(X(m), Tp + ph); g.stroke(); g.fillText(m, X(m), Tp + ph + 4); }
  g.save(); g.translate(11, Tp + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText('온도(°C)', 0, 0); g.restore();
  g.textAlign = 'center'; g.fillText('가열 시간(분)', L + pw / 2, Tp + ph + 20);
  // 10분 점선
  g.save(); g.setLineDash([5, 4]); g.strokeStyle = '#c8361d'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(10), Tp); g.lineTo(X(10), Tp + ph); g.stroke(); g.restore();
  g.fillStyle = '#c8361d'; g.textBaseline = 'top'; g.font = '700 12px sans-serif';
  if (X(10) > L + pw - 40) { g.textAlign = 'right'; g.fillText('10분', X(10) - 4, Tp + 2); } else { g.textAlign = 'left'; g.fillText('10분', X(10) + 3, Tp + 2); }
  g.strokeStyle = '#b8c2ce'; g.lineWidth = 1.2; g.strokeRect(L, Tp, pw, ph);
  const col = (mat, i) => (W.left === W.right ? (mat === '물' ? ['#1d5fa8', '#6aa9ea'] : ['#b05a10', '#f2a35a'])[i] : mat === '물' ? '#2a7fd6' : '#e0822c');
  [[1, W.left], [2, W.right]].forEach(([k, mat], i) => {
    g.strokeStyle = col(mat, i); g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath();
    W.hist.forEach((p, j) => { const x = X(p[0]), y = Y(clamp(p[k], 15, 45)); j ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
    const p = W.hist[W.hist.length - 1];
    g.fillStyle = col(mat, i); g.beginPath(); g.arc(X(p[0]), Y(clamp(p[k], 15, 45)), 4, 0, Math.PI * 2); g.fill();
  });
}
/* 원리 미니 그림 */
function drawMini() {
  const [g, w, h] = begin('mini');
  const s = flowS(), gy = h * 0.66, mid = w / 2;
  const matCol = m => (m === '물' ? '#3a8ee0' : '#e0b070');
  // 하늘
  g.fillStyle = '#f3f7fc'; g.fillRect(0, 0, w, gy);
  // 지표 두 곳
  g.fillStyle = matCol(W.left); g.fillRect(6, gy, mid - 10, h * 0.13);
  g.fillStyle = matCol(W.right); g.fillRect(mid + 4, gy, mid - 10, h * 0.13);
  const tL = s ? (s > 0 ? '차가운 지표' : '따뜻한 지표') : '지표', tR = s ? (s > 0 ? '따뜻한 지표' : '차가운 지표') : '지표';
  const fs = Math.max(12, Math.min(13, w / 30));
  label(g, `${W.left} · ${tL}`, mid * 0.5, gy + h * 0.065, { font: `700 ${fs}px sans-serif`, bg: null, col: W.left === '물' ? '#fff' : '#5a3a10' });
  label(g, `${W.right} · ${tR}`, mid * 1.5, gy + h * 0.065, { font: `700 ${fs}px sans-serif`, bg: null, col: W.right === '물' ? '#fff' : '#5a3a10' });
  const pL = s ? (s > 0 ? '기압이 높다' : '기압이 낮다') : '기압이 같다', pR = s ? (s > 0 ? '기압이 낮다' : '기압이 높다') : '기압이 같다';
  const pc = t => (t.includes('높') ? '#1e5ac8' : t.includes('낮') ? '#c8401f' : '#5b6577');
  label(g, pL, mid * 0.5, h * 0.9, { font: `700 ${fs}px sans-serif`, bg: null, col: pc(pL) });
  label(g, pR, mid * 1.5, h * 0.9, { font: `700 ${fs}px sans-serif`, bg: null, col: pc(pR) });
  if (s) {
    const warmX = s > 0 ? mid * 1.5 : mid * 0.5, coldX = s > 0 ? mid * 0.5 : mid * 1.5;
    arrow(g, warmX, gy - 8, warmX, h * 0.2, '#e0532f', 3, 10);
    arrow(g, warmX, h * 0.2, warmX - 28, h * 0.1, '#e0532f', 2.5, 8); arrow(g, warmX, h * 0.2, warmX + 28, h * 0.1, '#e0532f', 2.5, 8);
    arrow(g, coldX - 26, h * 0.08, coldX, h * 0.2, '#149a9a', 2.5, 8); arrow(g, coldX + 26, h * 0.08, coldX, h * 0.2, '#149a9a', 2.5, 8);
    arrow(g, coldX, h * 0.2, coldX, gy - 8, '#149a9a', 3, 10);
    label(g, '공기 상승', warmX + (s > 0 ? -1 : 1) * 40, h * 0.4, { font: `700 ${fs}px sans-serif`, bg: '#ffe6dc', col: '#b0381a' });
    label(g, '공기 하강', coldX + (s > 0 ? 1 : -1) * 40, h * 0.4, { font: `700 ${fs}px sans-serif`, bg: '#dcf4f2', col: '#0e6f6f' });
  }
  // 가운데 원
  const cy = gy - h * 0.15, r = Math.min(h * 0.13, 22);
  g.strokeStyle = '#d63a2a'; g.lineWidth = 2.5; g.beginPath(); g.arc(mid, cy, r, 0, Math.PI * 2); g.stroke();
  if (W.revealed) {
    if (s) arrow(g, mid - Math.sign(s) * r * 0.7, cy, mid + Math.sign(s) * r * 0.7, cy, '#d63a2a', 3.5, 10);
    else { g.fillStyle = '#d63a2a'; g.font = `700 ${fs}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('없음', mid, cy); }
  } else { g.fillStyle = '#d63a2a'; g.font = '700 18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', mid, cy + 1); }
  label(g, '바람이 부는 방향', mid, cy - r - 11, { font: '700 12px sans-serif', bg: null, col: '#a02a1c' });
}

/* ═════════════ ② 토리첼리 그리기 ═════════════ */
function drawTorr() {
  const [g, w, h] = begin('torr');
  const P = pressureAt(T.alt), Hc = hgHeight(P), th = T.tiltShown * Math.PI / 180;
  const dishY = h * 0.86, dishW = Math.min(w * 0.62, 260), dishH = Math.min(52, h * 0.08);
  const ppc = Math.min((dishY - 24) / 124, w / 150);       // cm → px
  const pivX = w * 0.40, depth = 6, pivY = dishY + depth * ppc * 0.6;
  const tw = (T.wide ? 34 : 20) * clamp(ppc / 4, 0.75, 1.2), tubeLen = 120 * ppc;
  // 그릇
  const dx0 = pivX - dishW / 2;
  g.fillStyle = '#c9d1db'; rr(g, dx0 - 6, dishY - 10, dishW + 12, dishH + 16, 10); g.fill();
  const hgG = g.createLinearGradient(0, dishY, 0, dishY + dishH); hgG.addColorStop(0, '#e3e7ec'); hgG.addColorStop(0.3, '#a8b0ba'); hgG.addColorStop(1, '#6c7480');
  g.fillStyle = hgG; g.fillRect(dx0, dishY, dishW, dishH);
  label(g, '수은', dx0 + 30, dishY + dishH * 0.55, { font: '700 12px sans-serif', bg: null, col: '#2c333c' });
  // 처음(곧은 관) 높이 옅은 점선 = 76 cm
  const y76 = dishY - 76 * ppc;
  g.save(); g.setLineDash([3, 5]); g.strokeStyle = 'rgba(80,90,110,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(pivX - 80, y76); g.lineTo(w - 8, y76); g.stroke(); g.restore();
  // 기울인 관이 있으면 곧은 관 자리 옅게
  if (T.tiltShown > 0.5) {
    g.save(); g.strokeStyle = 'rgba(90,110,140,.25)'; g.lineWidth = 1.2; g.setLineDash([4, 4]);
    g.strokeRect(pivX - tw / 2, pivY - tubeLen, tw, tubeLen); g.restore();
  }
  // 관 (회전)
  const Lfull = (T.hShown + depth * 0.6) / Math.cos(th);   // 관 속 수은 (그릇 속 부분 포함)
  g.save(); g.translate(pivX, pivY); g.rotate(th);
  g.fillStyle = 'rgba(215,235,255,.6)'; g.fillRect(-tw / 2, -tubeLen, tw, tubeLen);
  const mg = g.createLinearGradient(-tw / 2, 0, tw / 2, 0); mg.addColorStop(0, '#2e343c'); mg.addColorStop(0.3, '#dfe3e8'); mg.addColorStop(0.55, '#8a929c'); mg.addColorStop(1, '#262b32');
  g.fillStyle = mg; g.fillRect(-tw / 2 + 2, -Lfull * ppc, tw - 4, Lfull * ppc);
  g.strokeStyle = 'rgba(80,110,150,.75)'; g.lineWidth = 2; g.beginPath();
  g.moveTo(-tw / 2, 0); g.lineTo(-tw / 2, -tubeLen); g.arc(0, -tubeLen, tw / 2, Math.PI, 0); g.lineTo(tw / 2, 0); g.stroke();
  g.restore();
  // 그릇 안 수은 다시 덮기 (관 아래 끝이 수은 속)
  g.fillStyle = 'rgba(150,158,168,.85)'; g.fillRect(dx0, dishY, dishW, Math.min(dishH, (pivY - dishY) + 6));
  g.strokeStyle = '#7a828d'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx0, dishY); g.lineTo(dx0 + dishW, dishY); g.stroke();
  // 수은 꼭대기 위치
  const topX = pivX + Math.sin(th) * (T.hShown / Math.cos(th) + depth * 0.6 / Math.cos(th)) * ppc;
  const topY = dishY - T.hShown * ppc;
  // 진공 꼬리표
  const vacR = (Lfull + (120 - Lfull) * 0.5);
  const vx = pivX + Math.sin(th) * vacR * ppc, vy = pivY - Math.cos(th) * vacR * ppc;
  label(g, '진공', vx + tw / 2 + 24, vy, { font: '700 13px sans-serif', bg: 'rgba(255,255,255,.9)', col: '#33465c' });
  // 가로 점선 (수은 꼭대기)
  g.save(); g.setLineDash([7, 5]); g.strokeStyle = '#c8361d'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(pivX - 70, topY); g.lineTo(w - 8, topY); g.stroke(); g.restore();
  // 세로 자
  const rx = pivX - Math.max(70, dishW / 2 - 20);
  g.strokeStyle = '#33465c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(rx, dishY); g.lineTo(rx, dishY - 110 * ppc); g.stroke();
  g.font = '11px sans-serif'; g.fillStyle = '#4d5a6b'; g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let c = 0; c <= 110; c += 10) { const y = dishY - c * ppc; g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + (c % 50 ? 5 : 9), y); g.stroke(); if (c % 20 === 0) g.fillText(c, rx - 4, y); }
  g.fillStyle = '#c8361d'; g.fillRect(rx + 1, topY, 5, dishY - topY);
  label(g, `수직 높이 ${f1(Hc)} cm`, rx + 10, Math.max(16, (topY + dishY) / 2), { font: '700 13px sans-serif', align: 'left', bg: 'rgba(200,54,29,.9)' });
  g.fillStyle = '#4d5a6b'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.fillText('(cm)', rx - 12, dishY - 116 * ppc);
  // 기압 화살표
  const aLen = 18 + 34 * (P / 1013);
  [dx0 + dishW * 0.78, dx0 + dishW * 0.92].forEach(x => arrow(g, x, dishY - 8 - aLen, x, dishY - 3, '#e0412b', 3, 9));
  label(g, '기압', dx0 + dishW * 0.85, dishY - 18 - aLen, { font: '700 12px sans-serif', bg: null, col: '#c8361d' });
  // 수은 기둥의 압력 / 기압 (관 아래)
  const bx = pivX + 1, by = dishY + dishH + 4;
  arrow(g, bx - 8, by - 2, bx - 8, by + 18, '#2a6fd6', 3, 8);
  arrow(g, bx + 8, by + 20, bx + 8, by, '#e0412b', 3, 8);
  label(g, '수은 기둥의 압력', bx - 14, by + 10, { font: '700 12px sans-serif', bg: null, col: '#1f5fb8', align: 'right' });
  label(g, '기압', bx + 16, by + 10, { font: '700 12px sans-serif', bg: null, col: '#c8361d', align: 'left' });
  // 기울기 표시
  if (T.tiltShown > 0.5) label(g, `기울기 ${Math.round(T.tiltShown)}°`, Math.min(w - 50, topX + 40), topY - 18, { font: '700 12px sans-serif', bg: 'rgba(40,60,90,.8)' });
}
function drawPGraph() {
  const [g, w, h] = begin('pgraph');
  const gw = w * 0.6, L = 40, R = 18, Tp = 10, B = 34, pw = gw - L - R, ph = h - Tp - B;
  const X = p => L + (p / 1200) * pw, Y = km => Tp + (1 - km / 40) * ph;
  g.font = '12px sans-serif'; g.fillStyle = '#5b6577'; g.strokeStyle = '#e3e8ee'; g.lineWidth = 1;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let k = 0; k <= 40; k += 10) { g.beginPath(); g.moveTo(L, Y(k)); g.lineTo(L + pw, Y(k)); g.stroke(); g.fillText(k, L - 5, Y(k)); }
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let p = 0; p <= 1200; p += 400) { g.beginPath(); g.moveTo(X(p), Tp); g.lineTo(X(p), Tp + ph); g.stroke(); g.fillText(p, X(p), Tp + ph + 3); }
  g.fillText('기압(hPa)', L + pw / 2, Tp + ph + 18);
  g.save(); g.translate(12, Tp + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText('높이(km)', 0, 0); g.restore();
  g.strokeStyle = '#b8c2ce'; g.strokeRect(L, Tp, pw, ph);
  g.strokeStyle = '#d6322a'; g.lineWidth = 2.6; g.beginPath();
  for (let k = 0; k <= 40; k += 0.25) { const x = X(pressureAt(k)), y = Y(k); k ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  const P = pressureAt(T.alt), px = X(P), py = Y(T.alt);
  g.save(); g.setLineDash([4, 4]); g.strokeStyle = '#33465c'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(L, py); g.lineTo(px, py); g.lineTo(px, Tp + ph); g.stroke(); g.restore();
  g.fillStyle = '#d6322a'; g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  label(g, `${Math.round(P)} hPa`, Math.min(px + 10, L + pw - 70), py - 14, { font: '700 12px sans-serif', align: 'left', bg: 'rgba(214,50,42,.92)' });
  // 산 단면 (0~10 km)
  const mx0 = gw + 6, mx1 = w - 6, mBot = Tp + ph, mTop = Tp + 30, KM = km => mBot - (km / 10) * (mBot - mTop);
  const sea = g.createLinearGradient(0, mTop, 0, mBot); sea.addColorStop(0, '#e9f2fb'); sea.addColorStop(1, '#f7fbff');
  g.fillStyle = sea; g.fillRect(mx0, Tp, mx1 - mx0, ph);
  const peakX = mx0 + (mx1 - mx0) * 0.62;
  g.fillStyle = '#5d9e58'; g.beginPath(); g.moveTo(mx0 + (mx1 - mx0) * 0.18, mBot); g.lineTo(peakX, KM(10)); g.lineTo(mx1, mBot); g.closePath(); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(peakX, KM(10)); g.lineTo(peakX - (peakX - mx0 - (mx1 - mx0) * 0.18) * 0.15, KM(8.5)); g.lineTo(peakX + (mx1 - peakX) * 0.15, KM(8.5)); g.closePath(); g.fill();
  g.fillStyle = '#3d8fd8'; g.fillRect(mx0, mBot - 6, (mx1 - mx0) * 0.2, 6);
  g.fillStyle = '#5b6577'; g.font = '11px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const k of [5, 10]) { g.fillText(k + ' km', mx0 + 2, KM(k) - (k ? 0 : 12)); }
  // 지금 높이 표시 (산 왼쪽 경사)
  const footX = mx0 + (mx1 - mx0) * 0.18, sx = footX + (peakX - footX) * (T.alt / 10), sy = KM(T.alt);
  const kmTop = 10 * (mBot - Tp - 4) / (mBot - mTop);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const column = (cx, a, strong) => {
    const yA = KM(a), colW = 20, eA = Math.exp(-a / 7.5), eT = Math.exp(-kmTop / 7.5);
    g.fillStyle = strong ? 'rgba(120,160,220,.2)' : 'rgba(120,160,220,.1)'; g.fillRect(cx - colW / 2, Tp + 4, colW, yA - Tp - 4);
    const n = Math.round(110 * (eA - eT)); seed = 7 + Math.round(a * 10);
    g.fillStyle = strong ? '#3f6fc0' : 'rgba(63,111,192,.45)';
    for (let i = 0; i < n; i++) {
      const z = -7.5 * Math.log(eA - rnd() * (eA - eT));          // 낮은 곳일수록 촘촘
      g.beginPath(); g.arc(cx - colW / 2 + 3 + rnd() * (colW - 6), KM(z), 1.7, 0, Math.PI * 2); g.fill();
    }
  };
  const seaX = mx0 + (mx1 - mx0) * 0.09;
  column(seaX, 0, T.alt === 0);
  if (T.alt > 0) column(sx, T.alt, true);
  if (T.alt > 0) label(g, '해수면', seaX + 4, mBot - 14, { font: '700 11px sans-serif', bg: 'rgba(40,110,190,.85)', align: 'left' });
  const colX = T.alt > 0 ? sx : seaX;
  g.fillStyle = '#d6322a'; g.beginPath(); g.arc(sx, sy, 5, 0, Math.PI * 2); g.fill();
  label(g, '공기의 양', colX, Tp + 12, { font: '700 12px sans-serif', bg: 'rgba(255,255,255,.9)', col: '#2c4f86' });
  label(g, T.alt > 0 ? `지금 ${T.alt.toFixed(1)} km` : '지금 해수면 0 km', Math.min(mx1 - 52, Math.max(mx0 + 52, sx + 4)), T.alt < 1.5 ? sy - 16 : sy + 14, { font: '700 12px sans-serif', bg: 'rgba(30,50,80,.85)' });
}

/* ═════════════ HTML 갱신 ═════════════ */
const setT = (sel, t) => { const e = $(sel); if (e.textContent !== t) e.textContent = t; };
let legendKey = '';
function renderWindHTML() {
  setT('#clockVal', fmtClock(W.t));
  const nm = (side, mat) => `${side} 접시 · ${mat}`;
  setT('#tmLName', nm('왼쪽', W.left)); setT('#tmRName', nm('오른쪽', W.right));
  $('#tmL').className = 'tm ' + (W.left === '물' ? 'water' : 'sand'); $('#tmR').className = 'tm ' + (W.right === '물' ? 'water' : 'sand');
  setT('#tmLVal', f1(W.TL) + ' °C'); setT('#tmRVal', f1(W.TR) + ' °C');
  if (W.left !== W.right) {
    const sandMinusWater = W.left === '모래' ? r1(W.TL) - r1(W.TR) : r1(W.TR) - r1(W.TL);
    setT('#diffName', '온도 차 (모래 − 물)'); setT('#diffVal', f1(sandMinusWater) + ' °C');
  } else { setT('#diffName', '온도 차 (오른쪽 − 왼쪽)'); setT('#diffVal', f1(dT()) + ' °C'); }
  const key = `${W.left}|${W.right}`;
  if (legendKey !== key) {
    legendKey = key;
    const c = W.left === W.right ? (W.left === '물' ? ['#1d5fa8', '#6aa9ea'] : ['#b05a10', '#f2a35a']) : [W.left === '물' ? '#2a7fd6' : '#e0822c', W.right === '물' ? '#2a7fd6' : '#e0822c'];
    $('#graphLegend').innerHTML = `<i style="color:${c[0]}">●</i> 왼쪽 ${W.left} &nbsp;<i style="color:${c[1]}">●</i> 오른쪽 ${W.right}`;
  }
  // 실험 순서
  // 실험 순서 ✓ = 미션 ✓ (1·2·3 → 가열, ? → 예상, 4 → 연기, 5 → 변인)
  const nextWind = ['heat', 'predict', 'smoke', 'same'].find(id => !MDONE.has(id));
  document.querySelectorAll('#steps li').forEach(li => {
    const id = STEP_MISSION[li.dataset.step], d = MDONE.has(id);
    li.className = d ? 'done' : id === nextWind ? 'now' : '';
  });
  setT('#btnLamp', W.lamp ? '💡 적외선등 끄기' : '💡 적외선등 켜기');
  setT('#btnIncense', W.incense ? '🔥 향 끄기' : '🔥 향 피우기');
}
function renderRecord() {
  const same = W.left === W.right;
  setT('#recHL', same ? `${W.left}(왼쪽)` : W.left); setT('#recHR', same ? `${W.right}(오른쪽)` : W.right);
  const a = $('#recL'), b = $('#recR'), d = $('#recDir');
  a.textContent = W.rec10 ? W.rec10[0].toFixed(1) : '—'; b.textContent = W.rec10 ? W.rec10[1].toFixed(1) : '—';
  a.classList.toggle('empty', !W.rec10); b.classList.toggle('empty', !W.rec10);
  d.textContent = W.recDir ? `지표 부근: ${dirText(W.recDir)}` : '—'; d.classList.toggle('empty', !W.recDir);
}
function renderTorrHTML() {
  const P = pressureAt(T.alt), H = hgHeight(P), L = H / Math.cos(T.tilt * Math.PI / 180);
  setT('#rdP', `${Math.round(P)} hPa`); setT('#rdH', `${f1(H)} cm`); setT('#rdL', `${f1(L)} cm`); setT('#rdT', `${T.tilt}°`);
  setT('#tiltOut', `${T.tilt}°`); setT('#altOut', `${T.alt.toFixed(1)} km`);
}

/* ═════════════ ① 조작 ═════════════ */
function resetRun() {
  Object.assign(W, { t: 0, TL: ROOM, TR: ROOM, hist: [[0, ROOM, ROOM]], lamp: false, incense: false, reached10: false, lastMin: 0,
    predicted: false, predChoice: null, observe: -1, revealed: false, record10: '', rec10: null, recDir: '' });
  smoke.length = 0; $('#predict').hidden = true;
  $('#btnLamp').setAttribute('aria-pressed', 'false'); $('#btnIncense').setAttribute('aria-pressed', 'false');
  humSync(); renderRecord(); mark();
}
function setMaterial(side, mat, silent) {
  if (W[side] === mat && !silent) return;
  W[side] = mat;
  syncMatButtons(); resetRun();
  if (!silent) { mat === '모래' ? sfx.sand() : sfx.water(); toast('재료를 바꾸면 시간과 온도가 처음(20.0 °C)으로 돌아가요'); }
}
function syncMatButtons() {
  $('#lWater').setAttribute('aria-pressed', W.left === '물'); $('#lSand').setAttribute('aria-pressed', W.left === '모래');
  $('#rWater').setAttribute('aria-pressed', W.right === '물'); $('#rSand').setAttribute('aria-pressed', W.right === '모래');
}
function toggleLamp() {
  if (W.t >= T_MAX - 1e-9) { toast('30분이 지났어요. 초기화하거나 재료를 바꿔 다시 해 보세요.'); return; }
  W.lamp = !W.lamp; $('#btnLamp').setAttribute('aria-pressed', W.lamp);
  sfx.switch(); if (W.lamp && app.paused) setPaused(false);
  humSync(); mark();
}
function toggleIncense() {
  if (W.incense) { W.incense = false; W.observe = -1; $('#btnIncense').setAttribute('aria-pressed', 'false'); sound.off(); mark(); return; }
  if (!W.predicted) { openPredict(); return; }
  lightIncense();
}
function openPredict() {
  const [a, b] = matNames();
  $('#pr0').textContent = `${a} 쪽 → ${b} 쪽`; $('#pr1').textContent = `${b} 쪽 → ${a} 쪽`;
  $('#pr0').dataset.v = `${a}→${b}`; $('#pr1').dataset.v = `${b}→${a}`; $('#pr2').dataset.v = '위로';
  $('#predict').hidden = false; sound.soft();
}
function choosePredict(v) {
  W.predicted = true; W.predChoice = v; $('#predict').hidden = true;
  W.observe = 4; lightIncense();
}
function lightIncense() {
  W.incense = true; $('#btnIncense').setAttribute('aria-pressed', 'true'); sfx.ignite();
  if (app.paused) { setPaused(false); toast('향을 피워서 다시 재생했어요'); }
  mark();
}
function finishObserve() {
  W.observe = -1;
  const actual = smokeDir();
  LOG.predict.push(`${W.predChoice}:${actual}`);
  const ok = W.predChoice === actual;
  if (ok) LOG.correct++;
  if (W.reached10) LOG.smoke10++;
  W.revealed = true; W.recDir = actual; renderRecord();
  const e = $('#recDir'); e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash');
  if (ok) { showBubble(`예상이 맞았어요! 지표 부근 연기: ${dirText(actual)}`, 'ok', 5000); sfx.right(); }
  else { showBubble(`실제로는 지표 부근 연기가 ${dirText(actual)}${actual === '위로' ? ' 올라가요' : ' 쪽으로 가요'}. 위쪽 연기도 살펴보세요.`, 'no', 6000); sfx.wrong(); }
  mark();
}
function setOverlay(k, btn) {
  W.ov[k] = !W.ov[k]; btn.setAttribute('aria-pressed', W.ov[k]);
  if (W.ov[k]) LOG.overlays.add(k);
  W.ov[k] ? sound.soft() : sound.softLow(); mark();
}

/* 향 끌기 (Pointer Events) */
let dragging = false;
function sceneHit(e) {
  const r = cvs.scene.getBoundingClientRect(), G = geomW();
  const x = e.clientX - r.left, y = e.clientY - r.top, ix = G.uToX(incenseU());
  return { x, near: Math.abs(x - ix) < 30 && y > G.vToY(0.45) && y < G.ground + 4, G };
}
cvs.scene.addEventListener('pointerdown', e => {
  if (app.locked) return;
  const hit = sceneHit(e);
  if (!hit.near) return;
  e.preventDefault(); cvs.scene.setPointerCapture(e.pointerId); dragging = true; sound.soft();
});
cvs.scene.addEventListener('pointermove', e => {
  const hit = sceneHit(e);
  cvs.scene.style.cursor = dragging ? 'grabbing' : hit.near ? 'grab' : 'default';
  if (!dragging || app.locked) return;
  const u = (hit.x - hit.G.bx0) / (hit.G.bx1 - hit.G.bx0);
  const nx = clamp((u - 0.05) / 0.9, 0, 1);
  if (Math.abs(nx - W.incenseX) > 0.04) sound.tick(nx);
  W.incenseX = nx; mark();
});
const endDrag = () => { if (dragging) { dragging = false; sound.soft(); mark(); } };
cvs.scene.addEventListener('pointerup', endDrag); cvs.scene.addEventListener('pointercancel', endDrag);
cvs.scene.addEventListener('keydown', e => {
  if (app.locked) return;
  const d = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key]; if (!d) return;
  e.preventDefault(); W.incenseX = clamp(Math.round((W.incenseX + d) * 20) / 20, 0, 1); sound.tick(W.incenseX); mark();
});

/* ═════════════ ② 조작 ═════════════ */
const elTilt = $('#tilt'), elAlt = $('#alt');
function setTilt(v) { if (v === T.tilt) return; T.tilt = v; LOG.tilts.add(v); sound.tick(v / 45); renderTorrHTML(); mark(); }
function setAlt(v) { if (v === T.alt) return; T.alt = v; LOG.alts.add(v); sound.tick(v / 10); renderTorrHTML(); mark(); }
function setWide(w) { if (T.wide === w) return; T.wide = w; $('#thin').setAttribute('aria-pressed', !w); $('#thick').setAttribute('aria-pressed', w); sound.soft(); mark(); }

/* ═════════════ 공통 조작 ═════════════ */
const guard = fn => (...a) => { if (!app.locked) fn(...a); };
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸'; $('#playLbl').textContent = p ? '재생' : '일시정지';
  humSync(); mark();
}
function setTab(t, quiet = false) {
  if (t === app.tab) return;
  app.tab = t; dragging = false;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  document.querySelectorAll('.pane').forEach(p => { p.hidden = p.dataset.pane !== t; });
  $('#predict').hidden = true;
  if (t === 'fronts') fronts.activate(); else fronts.deactivate();
  humSync(); if (!quiet) sound.ding(); requestAnimationFrame(resize); mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); }));
$('#btnQuality').addEventListener('click', guard(() => {
  setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click();
}));
function setQuality(q) {
  app.quality = q;
  $('#qualityLbl').textContent = q === 'high' ? '품질 높음' : '품질 낮음';
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', q === 'low');
  if (q === 'low' && smoke.length > 110) smoke.splice(0, smoke.length - 110);
  fronts.setQuality(q); resize(); mark();
}
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  if (app.tab === 'wind') {
    resetRun(); W.incenseX = 0.5; W.fast = false; $('#btnFast').setAttribute('aria-pressed', 'false');
  } else if (app.tab === 'fronts') {
    fronts.reset();
  } else {
    T.tilt = 0; T.alt = 0; T.wide = false; elTilt.value = 0; elAlt.value = 0; [elTilt, elAlt].forEach(paintRange);
    $('#thin').setAttribute('aria-pressed', 'true'); $('#thick').setAttribute('aria-pressed', 'false'); renderTorrHTML();
  }
  $('#bubble').hidden = true; setPaused(false); sound.reset(); mark();
}));
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', guard(() => setTab(b.dataset.tab))));
$('#lWater').addEventListener('click', guard(() => setMaterial('left', '물')));
$('#lSand').addEventListener('click', guard(() => setMaterial('left', '모래')));
$('#rWater').addEventListener('click', guard(() => setMaterial('right', '물')));
$('#rSand').addEventListener('click', guard(() => setMaterial('right', '모래')));
$('#btnSwap').addEventListener('click', guard(() => {
  const l = W.left; W.left = W.right; W.right = l; syncMatButtons(); resetRun();
  sfx.sand(); setTimeout(() => sfx.water(), 120); toast('접시 위치를 바꿨어요. 시간과 온도가 처음으로 돌아가요');
}));
$('#btnLamp').addEventListener('click', guard(toggleLamp));
$('#btnIncense').addEventListener('click', guard(toggleIncense));
$('#btnFast').addEventListener('click', guard(() => { W.fast = !W.fast; $('#btnFast').setAttribute('aria-pressed', W.fast); sound.click(); mark(); }));
['pr0', 'pr1', 'pr2'].forEach(id => $('#' + id).addEventListener('click', guard(e => choosePredict(e.currentTarget.dataset.v))));
$('#prClose').addEventListener('click', guard(() => { $('#predict').hidden = true; sound.softLow(); }));
$('#ovFlow').addEventListener('click', guard(e => setOverlay('flow', e.currentTarget)));
$('#ovPressure').addEventListener('click', guard(e => setOverlay('pressure', e.currentTarget)));
$('#ovParticles').addEventListener('click', guard(e => setOverlay('particles', e.currentTarget)));
elTilt.addEventListener('input', guard(() => { setTilt(+elTilt.value); paintRange(elTilt); }));
elAlt.addEventListener('input', guard(() => { setAlt(+elAlt.value); paintRange(elAlt); }));
$('#thin').addEventListener('click', guard(() => setWide(false)));
$('#thick').addEventListener('click', guard(() => setWide(true)));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#predict').hidden) { $('#predict').hidden = true; return; }
  if (e.code !== 'Space' || app.locked) return;
  const t = e.target; if (t && /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t.tagName)) return;
  e.preventDefault(); setPaused(!app.paused); sound.click();
});

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  app.locked = on;
  if (on) {
    flush(); save.saveNow(snapshot); save.paused = true;   // 잠근 뒤에는 저장 내용을 바꾸지 않음
    app.wasPaused = app.paused; setPaused(true); dragging = false; $('#predict').hidden = true; closeMissions();
    [elTilt, elAlt, $('#fProg'), $('#fVillage')].forEach(e => { e.disabled = true; });
    fronts.setLocked(true);
  } else { [elTilt, elAlt, $('#fProg'), $('#fVillage')].forEach(e => { e.disabled = false; }); fronts.setLocked(false); save.paused = false; setPaused(app.wasPaused); }
  flush();
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 주 루프 ═════════════ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const run = !app.paused && !app.locked;
  if (app.tab === 'wind') {
    if (size.scene.w < 20) resize();
    if (run) {
      updateWind(dt);
      updateSmoke(dt);
      if (W.ov.particles) updateAir(dt);
      if (W.observe > 0) { W.observe -= dt; if (W.observe <= 0) finishObserve(); }
    }
    W.glow += ((W.lamp ? 1 : 0) - W.glow) * (1 - Math.exp(-dt * 5));
    drawScene(now); drawTGraph(); drawMini(); renderWindHTML();
  } else if (app.tab === 'fronts') {
    fronts.frame(dt, run);
  } else {
    if (size.torr.w < 20) resize();
    const k = 1 - Math.exp(-dt * 8);
    T.tiltShown += (T.tilt - T.tiltShown) * k;
    T.hShown += (hgHeight(pressureAt(T.alt)) - T.hShown) * k;
    drawTorr(); drawPGraph();
  }
  requestAnimationFrame(frame);
}

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const FRONT_MID = { cold: 'cold', warm: 'warm' }, FRONT_SUFFIX = { full: 'Full', cut: 'Cut', rain: 'Rain', tag: 'Tag' };
const fstep = (t, k) => () => fronts.stepDone(t, k);
// 대미션(탭) → 소미션. 소미션 목록 = SimBridge.progress의 steps·labels
const STEP_MISSION = { 1: 'heat', 2: 'heat', 3: 'heat', p: 'predict', 4: 'smoke', v: 'same' };
const GROUPS = [
  { tab: 'wind', name: '① 바람 만들기' },
  { tab: 'torricelli', name: '② 토리첼리 실험' },
  { tab: 'fronts', name: '③ 전선 만들기' },
];
const MISSIONS = [
  { id: 'heat', label: '가열', tab: 'wind', text: '물과 모래를 10분 동안 가열해 온도 기록하기', ok: () => LOG.materials.some(c => c === '물-모래' || c === '모래-물') },
  { id: 'predict', label: '예상', tab: 'wind', text: '10분 가열 뒤 지표 부근 바람 방향 예상하기', ok: () => (W.predicted && W.reached10) || LOG.smoke10 > 0 },
  { id: 'smoke', label: '연기', tab: 'wind', text: '10분 가열 뒤 향을 피워 연기가 움직이는 방향 관찰하기', ok: () => LOG.smoke10 > 0 },
  { id: 'same', label: '변인', tab: 'wind', text: '두 접시에 같은 재료를 담고 10분 가열해 보기', ok: () => LOG.materials.some(c => c === '물-물' || c === '모래-모래') },
  { id: 'tilt', label: '기울기', tab: 'torricelli', text: '유리관을 30° 이상 기울여 보기', ok: () => [...LOG.tilts].some(v => v >= 30) },
  { id: 'alt', label: '높이', tab: 'torricelli', text: '높이를 3 km 이상으로 올려 보기', ok: () => [...LOG.alts].some(v => v >= 3) },
  { id: 'coldFull', label: '한랭완성', tab: 'fronts', text: '한랭 전선을 끝까지(100 %) 만들기', ok: fstep('cold', 'full') },
  { id: 'coldCut', label: '한랭단면', tab: 'fronts', text: '한랭 전선 단면으로 전선면 경사 보기', ok: fstep('cold', 'cut') },
  { id: 'coldRain', label: '한랭비', tab: 'fronts', text: '한랭 전선에서 마을을 비 내리는 곳으로 옮기기', ok: fstep('cold', 'rain') },
  { id: 'coldTag', label: '한랭구름', tab: 'fronts', text: '한랭 전선 구름에 알맞은 이름표 붙이기', ok: fstep('cold', 'tag') },
  { id: 'warmFull', label: '온난완성', tab: 'fronts', text: '온난 전선을 끝까지(100 %) 만들기', ok: fstep('warm', 'full') },
  { id: 'warmCut', label: '온난단면', tab: 'fronts', text: '온난 전선 단면으로 전선면 경사 보기', ok: fstep('warm', 'cut') },
  { id: 'warmRain', label: '온난비', tab: 'fronts', text: '온난 전선에서 마을을 비 내리는 곳으로 옮기기', ok: fstep('warm', 'rain') },
  { id: 'warmTag', label: '온난구름', tab: 'fronts', text: '온난 전선 구름에 알맞은 이름표 붙이기', ok: fstep('warm', 'tag') },
];
/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js). 정답·결과는 말하지 않음 */
const FT = { cold: '❄ 한랭 전선', warm: '☀ 온난 전선' };
function heatHint(needDiff) {
  if (needDiff && W.left === W.right) return { target: W.left === '물' ? '#rSand' : '#rWater', text: '두 접시에 <b>물</b>과 <b>모래</b>를 하나씩 담아요.' };
  if (!needDiff && W.left !== W.right) return { target: W.left === '물' ? '#rWater' : '#rSand', text: '오른쪽 접시도 왼쪽과 <b>같은 재료</b>로 바꿔요.' };
  if (W.reached10) return { target: '#btnReset', text: '<b>초기화</b>를 눌러 처음부터 다시 가열해요.' };
  if (!W.lamp) return { target: '#btnLamp', text: '<b>적외선등 켜기</b>를 눌러 두 접시를 데워요.' };
  if (app.paused) return { target: '#btnPlay', text: '<b>재생</b>을 눌러 계속 가열해요.' };
  return { target: '#btnFast', text: '실험 시간이 <b>10분</b>이 될 때까지 기다려요. <b>빨리 감기</b>를 누르면 빨라져요.' };
}
function smokeHint() {
  if (!W.reached10) return heatHint(true);
  if (!$('#predict').hidden) return { target: '#predict .pbtns', action: 'look', text: '지표 부근에서 연기가 어느 쪽으로 갈지 <b>예상</b>을 하나 골라요.' };
  if (!W.predicted) return W.incense
    ? { target: '#btnIncense', text: '<b>향 끄기</b>를 누른 뒤 다시 눌러 예상부터 골라요.' }
    : { target: '#btnIncense', text: '<b>향 피우기</b>를 누르고 바람 방향을 먼저 예상해요.' };
  if (W.observe > 0) return { target: '#scene', at: [0.5, 0.75], action: 'look', text: '지표 부근 향 연기가 <b>어느 쪽으로</b> 움직이는지 지켜봐요.' };
  return { target: '#btnReset', text: '<b>초기화</b>를 누르고 다시 10분 가열한 뒤 향을 피워요.' };
}
function frontHint(t, k) {
  const F = fronts.F, pp = F.prog[t];
  if (F.type !== t) return { target: t === 'cold' ? '#fTypeCold' : '#fTypeWarm', text: `<b>${FT[t]}</b> 단추를 눌러 이 전선으로 바꿔요.` };
  if (k === 'full' || pp < 1) {
    if (F.pushing) return { target: '#fProg', action: 'look', text: '기단이 밀려 전선이 <b>100 %</b>까지 만들어지는 것을 지켜봐요.' };
    return { target: '#btnPush', text: '<b>기단 밀기</b>를 눌러 전선을 끝까지(100 %) 만들어요. (진행 슬라이더로 밀어도 돼요)' };
  }
  if (k === 'cut') return F.cut
    ? { target: '#camFront', text: '<b>앞에서 보기</b>로 잘린 면에서 전선면의 기울기를 살펴요.' }
    : { target: '#btnCut', text: '<b>단면 자르기</b>를 눌러 전선 속을 잘라 봐요.' };
  if (k === 'rain') return { target: '#fVillage', action: 'slide', text: '관측 마을을 왼쪽·오른쪽으로 옮기며 <b>하늘</b> 날씨가 비로 바뀌는 곳을 찾아요.' };
  return !$('#tagTray').hidden
    ? { target: '#tagTray', action: 'drag', to: '#fHost', toPoint: () => fronts.cloudPoint(), text: '두 이름표 중 이 전선 구름에 알맞은 것을 골라 <b>구름 위로</b> 끌어 놓아요.' }
    : { target: '#fHost', action: 'look', text: '구름의 모양(위로 솟는지, 옆으로 퍼지는지)을 살펴보고 이름표를 붙여요.' };
}
const HINTS = {
  heat: () => heatHint(true),
  predict: () => smokeHint(),
  smoke: () => smokeHint(),
  same: () => heatHint(false),
  tilt: { target: '#tilt', action: 'slide', text: '<b>유리관 기울기</b> 슬라이더를 오른쪽으로 밀어 30° 이상 기울여요. 수은 기둥 높이를 지켜봐요.' },
  alt: { target: '#alt', action: 'slide', text: '<b>높이(장소)</b> 슬라이더를 밀어 3 km 이상 올라가 봐요. 기압과 수은 기둥이 어떻게 되는지 봐요.' },
};
['cold', 'warm'].forEach(t => ['Full', 'Cut', 'Rain', 'Tag'].forEach(k => { HINTS[t + k] = () => frontHint(t, k.toLowerCase()); }));
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const TABNUM = { wind: '①', torricelli: '②', fronts: '③' };
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const n = MDONE.size, key = [...MDONE].sort().join(',') + '|' + progressExtraKey();
  if (key !== missionKey) {
    missionKey = key;
    const steps = {}, labels = {};
    MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
    SimBridge.progress(steps, labels, progressExtra());
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.mission(); setTimeout(() => sfx.right(), 450); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.mission(); setTimeout(() => sfx.right(), 450); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3600); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    if (fresh.some(x => x.tab === 'fronts')) fronts.refreshSteps();
    save.saveNow(snapshot);
  }
}
function progressExtra() {
  const rec = LOG.lastRec;
  const fb = fronts.bridge();
  return { tempDiffC: rec != null ? rec : '', smokeDir: W.recDir || '', cloudLabels: fb.cloudLabels, bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' ') };
}
const progressExtraKey = () => JSON.stringify(progressExtra());
let guide = null;
function renderMissions() {
  guide && guide.refresh();
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`; $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tab').forEach(b => {
    const g = GROUPS.find(x => x.tab === b.dataset.tab), d = g && groupDone(g);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b || app.locked) return;
  closeMissions(); setTab(b.dataset.tab);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeMissions(); });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-2-3-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return {
    tab: app.tab, quality: app.quality, missions: [...MDONE],
    wind: { left: W.left, right: W.right, rec10: W.rec10, record10: W.record10, recDir: W.recDir },
    log: { predict: LOG.predict, correct: LOG.correct, materials: LOG.materials, overlays: [...LOG.overlays], tilts: [...LOG.tilts], alts: [...LOG.alts], smoke10: LOG.smoke10, lastRec: LOG.lastRec ?? null },
    torr: { tilt: T.tilt, alt: T.alt, wide: T.wide },
    fronts: fronts.snapshot(),
  };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    if (d.wind) {
      if (['물', '모래'].includes(d.wind.left)) W.left = d.wind.left;
      if (['물', '모래'].includes(d.wind.right)) W.right = d.wind.right;
      W.rec10 = Array.isArray(d.wind.rec10) ? d.wind.rec10 : null; W.record10 = d.wind.record10 || ''; W.recDir = d.wind.recDir || '';
    }
    if (d.log) {
      LOG.predict = d.log.predict || []; LOG.correct = d.log.correct || 0; LOG.materials = d.log.materials || [];
      LOG.overlays = new Set(d.log.overlays || []); LOG.tilts = new Set(d.log.tilts || [0]); LOG.alts = new Set(d.log.alts || [0]);
      LOG.smoke10 = d.log.smoke10 || 0; LOG.lastRec = d.log.lastRec ?? null;
    }
    if (d.torr) {
      T.tilt = clamp(+d.torr.tilt || 0, 0, 45); T.alt = clamp(+d.torr.alt || 0, 0, 10); T.wide = !!d.torr.wide;
      elTilt.value = T.tilt; elAlt.value = T.alt; T.tiltShown = T.tilt; T.hShown = hgHeight(pressureAt(T.alt));
      $('#thin').setAttribute('aria-pressed', !T.wide); $('#thick').setAttribute('aria-pressed', T.wide);
    }
    fronts.restore(d.fronts);
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
// [처음부터]: 고르기 — 실험만 처음으로(미션 기록 유지) / 미션 기록까지 모두 지우기
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  // 실험 값·기록표·조작 상태만 지우고, 미션 완료 기록은 남김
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
[elTilt, elAlt].forEach(paintRange);
syncMatButtons(); renderRecord(); renderTorrHTML(); fronts.init();
if (restored && ['wind', 'torricelli', 'fronts'].includes(restored.tab) && restored.tab !== 'wind') setTab(restored.tab, true);
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: t => document.querySelector(`.tab[data-tab="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
resize(); checkMissions(true); flush();
renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})` : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 검산용 (정답 아님: 모형 함수와 현재 상태만)
window.__sim = { W, T, app, LOG, stepTemp, pressureAt, hgHeight, flowS, smokeDir, bridgeState, fronts: fronts.F, missions: MDONE };
