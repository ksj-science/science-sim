// 15-3-2-1-01-old 지구의 온도는 변할까 — 복사 평형과 온실 효과
import { sound } from '../../lib/sound.js';
import { clamp, lerp, paintRange, toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';

const UNIT = '15-3-2-1-01-old';
SimBridge.init(UNIT);

/* ═════════════ ① 컵 모형 (설계서 그대로) ═════════════ */
const T0 = 20.0;          // 실내 온도, °C
const TAU = 4;            // 시간 상수, 분
const DT_EQ = 14.0;       // 30 cm·검은색일 때 평형 온도 상승, °C
const ABS = { black: 1.0, white: 0.4 };
const SEC_PER_MIN = 1.5;  // 시간 흐름: 1분 = 1.5초
const END_MIN = 20;
/** 평형 온도 상승 ΔTeq = 14.0 × a × (30/d)² */
const dTeq = (d, color) => DT_EQ * ABS[color] * (30 / d) ** 2;
/** 흡수량(상대값) A = 100 × a × (30/d)² (가열 장치 꺼지면 0) */
const absorbOf = (d, color, on) => (on ? 100 * ABS[color] * (30 / d) ** 2 : 0);
/** 방출량(상대값) E = 100 × (T − T0) / 14.0 */
const emitOf = T => 100 * (T - T0) / DT_EQ;

/* ═════════════ ② 지구 모형 ═════════════ */
const E_ABS = 70;                       // 지구가 흡수하는 에너지(태양 100 기준)
const LN51 = Math.log(51);
/** 평형 기온 Teq(g) = −18 + 33 × ln(1 + 50g) / ln 51, 대기 없음이면 −18 */
const TeqOf = (atm, g) => (atm ? -18 + 33 * Math.log(1 + 50 * g) / LN51 : -18);
/** 지표면 방출 S(T) = 70 × ((T + 273)/255)⁴ */
const Sof = T => 70 * ((T + 273) / 255) ** 4;
/** 대기가 흡수하는 비율 ε = 2 × (1 − 70 / S(Teq)) */
const epsOf = (atm, g) => (atm && g > 0 ? 2 * (1 - 70 / Sof(TeqOf(atm, g))) : 0);
const K_EARTH = 0.8;                    // dT/dt = k × (70 − Out), 화면용

/* ═════════════ 표시 도우미 ═════════════ */
const r1 = v => Math.round(v * 10) / 10;
const f1 = v => { const x = r1(v) || 0; return (x < 0 ? '−' : '') + Math.abs(x).toFixed(1); };
const fi = v => { const x = Math.round(v) || 0; return (x < 0 ? '−' : '') + Math.abs(x); };
const pad2 = n => String(n).padStart(2, '0');
const $ = s => document.querySelector(s);
const COLOR_KO = { black: '검은색', white: '흰색' };
const RUN_COLORS = ['#3b78d8', '#2a9d6a', '#8e5cc9', '#d48a12', '#5a6b80', '#c2477a'];

/* ═════════════ 상태 ═════════════ */
const app = { mode: 'cup', paused: false, quality: 'high', locked: false, wasPaused: false };
const C = {
  d: 30, color: 'black', phase: 'ready',  // ready | run | done
  heaterOn: false, fast: false, t: 0, T: T0, rec: [], // rec[i] = 온도 (i*2분)
  eqShown: false, eqReached: false, offAfterEq: false, cooling: false, // cooling: 측정 끝 뒤 가열 장치를 꺼서 식는 중
  runs: [], // { d, color, temps:[...] }
  hx: 30, glow: 0, // 장면 애니메이션(가열 장치 위치·빛)
};
const E = {
  atm: true, ghgPct: 100, fossilExtra: 0, fossilClicks: 0, T: 15, flowing: true, detail: false,
  t: 0, hist: [], marks: [], eq: true, eqLog: [], freshKey: '', lastHalf: 30, atmFade: 1, smoke: [], ghgShown: 5,
};
const eqCurrent = () => ({ g: E.ghgPct / 100, Teq: TeqOf(E.atm, E.ghgPct / 100), eps: epsOf(E.atm, E.ghgPct / 100) });
const earthOut = T => Sof(T) * (1 - eqCurrent().eps / 2);

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const sfx = {
  switchOn() { tone({ freq: 1600, freq2: 900, type: 'square', dur: 0.03, vol: 0.07 }); tone({ freq: 140, freq2: 110, type: 'triangle', dur: 0.4, vol: 0.12, delay: 0.03 }); },
  switchOff() { tone({ freq: 1400, freq2: 700, type: 'square', dur: 0.03, vol: 0.07 }); },
  beep() { tone({ freq: 2200, type: 'square', dur: 0.05, vol: 0.05 }); setTimeout(() => sound.soft(), 90); },
  eq() { tone({ freq: 784, type: 'sine', dur: 0.5, vol: 0.14 }); tone({ freq: 1175, type: 'sine', dur: 0.7, vol: 0.13, delay: 0.18 }); },
  end() { [988, 1319, 1568].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.35, vol: 0.13, delay: i * 0.11 })); },
  puff() { sound._noise({ dur: 0.38, from: 900, to: 160, vol: 0.14 }); tone({ freq: 90, freq2: 60, type: 'sine', dur: 0.3, vol: 0.1 }); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
  ting(up, T) { const f = 520 + (T + 20) * 14; tone({ freq: f, freq2: up ? f * 1.06 : f * 0.94, type: 'sine', dur: 0.12, vol: 0.06 }); },
};
// 가열 장치가 켜져 있는 동안 아주 작게 '웅—'
let hum = null;
function humSync() {
  const want = C.heaterOn && C.phase === 'run' && app.mode === 'cup' && !app.paused && !app.locked;
  if (want && !hum && sound.ctx) {
    const ctx = sound.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 60; o2.type = 'sine'; o2.frequency.value = 120;
    lp.type = 'lowpass'; lp.frequency.value = 300;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018, t + 0.3);
    o.connect(lp); o2.connect(lp); lp.connect(g).connect(sound.master); o.start(); o2.start();
    hum = { stop() { const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0.0001, n, 0.08); o.stop(n + 0.5); o2.stop(n + 0.5); } };
  } else if (!want && hum) { hum.stop(); hum = null; }
}

/* ═════════════ SimBridge ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
function cupAE() { return { A: absorbOf(C.d, C.color, C.heaterOn), Em: emitOf(C.T) }; }
function cupEq() { const { A, Em } = cupAE(); return Math.abs(Math.round(A) - Math.round(Em)) <= 1 && (A >= 1 || Em >= 1); }
function bridgeState() {
  const { A, Em } = cupAE();
  const out = earthOut(E.T);
  return {
    mode: app.mode,
    cupDistanceCm: C.d, cupColor: C.color, heaterOn: C.heaterOn,
    cupTimeMin: r1(C.t), cupTempC: r1(C.T),
    cupAbsorb: Math.round(A), cupEmit: Math.round(Em), cupEquilibrium: cupEq(),
    cupRecords: C.rec.map((v, i) => `${i * 2}:${r1(v).toFixed(1)}`).join(','),
    cupRuns: C.runs.slice(-6).map(r => `${r.d}:${r.color}:${r1(r.temps[10]).toFixed(1)}`).join(','),
    heaterOffAfterEq: C.offAfterEq,
    earthAtmosphere: E.atm, ghgPercent: E.ghgPct, earthTempC: r1(E.T),
    earthAbsorb: E_ABS, earthEmit: Math.round(out), earthEquilibrium: E.eq,
    earthEqLog: E.eqLog.map(e => `${e.atm ? 1 : 0}:${e.g}:${r1(e.T).toFixed(1)}`).join(','),
    fossilClicks: E.fossilClicks,
  };
}
function flush() {
  dirty = false;
  if (!app.locked) SimBridge.setState(bridgeState());
  checkMissions();
  if (!app.locked) save.saveSoon(snapshot);
  guide && guide.refresh();
}
setInterval(() => { if (dirty) flush(); }, 200);

/* ═════════════ 캔버스 ═════════════ */
const sceneCv = $('#scene'), sctx = sceneCv.getContext('2d');
const graphCv = $('#graph'), gctx = graphCv.getContext('2d');
let dpr = 1, SW = 0, SH = 0, GW = 0, GH = 0;
function resize() {
  dpr = app.quality === 'high' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  const a = sceneCv.getBoundingClientRect(), b = graphCv.getBoundingClientRect();
  SW = Math.max(10, a.width); SH = Math.max(10, a.height);
  GW = Math.max(10, b.width); GH = Math.max(10, b.height);
  sceneCv.width = Math.round(SW * dpr); sceneCv.height = Math.round(SH * dpr);
  graphCv.width = Math.round(GW * dpr); graphCv.height = Math.round(GH * dpr);
  stars = null;
}
new ResizeObserver(() => resize()).observe($('#sceneCard'));
new ResizeObserver(() => resize()).observe($('#graphCard .cv'));

function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function pill(g, text, x, y, { bg = 'rgba(255,255,255,.92)', fg = '#1b2535', font = '700 13px', align = 'center', border = null, padX = 8, h = 22 } = {}) {
  g.font = `${font} "Pretendard","Noto Sans KR",system-ui,sans-serif`;
  const w = g.measureText(text).width + padX * 2;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  rrect(g, x0, y - h / 2, w, h, h / 2); g.fillStyle = bg; g.fill();
  if (border) { g.strokeStyle = border; g.lineWidth = 1.2; g.stroke(); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x0 + w / 2, y + 0.5);
  return { x0, w };
}
// 물결 모양 선 하나(빛 다발) — (x,y)에서 방향 (ux,uy)로 길이 len
function squiggle(g, x, y, ux, uy, len, amp, waves, color, width, alpha) {
  const nx = -uy, ny = ux, n = 22;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const s = i / n, w = Math.sin(s * Math.PI * 2 * waves) * amp * Math.sin(s * Math.PI);
    const px = x + ux * len * s + nx * w, py = y + uy * len * s + ny * w;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.stroke(); g.globalAlpha = 1;
}
function arrow(g, x1, y1, x2, y2, w, color, { head = 1, alpha = 1, glow = false } = {}) {
  if (w <= 0.2) return;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const hl = Math.min(L * 0.45, (w * 1.1 + 10) * head), hw = w * 0.5 + 7;
  const bx = x2 - ux * hl, by = y2 - uy * hl;
  g.save(); g.globalAlpha = alpha;
  if (glow) { g.shadowColor = color; g.shadowBlur = 12; }
  g.beginPath();
  g.moveTo(x1 + nx * w / 2, y1 + ny * w / 2); g.lineTo(bx + nx * w / 2, by + ny * w / 2);
  g.lineTo(bx + nx * hw, by + ny * hw); g.lineTo(x2, y2); g.lineTo(bx - nx * hw, by - ny * hw);
  g.lineTo(bx - nx * w / 2, by - ny * w / 2); g.lineTo(x1 - nx * w / 2, y1 - ny * w / 2); g.closePath();
  g.fillStyle = color; g.fill();
  g.restore();
}
const arrowW = v => (v <= 0.05 ? 0 : 2 + v * 0.17);

/* ═════════════ ① 장면: 컵·가열 장치 ═════════════ */
function cupGeom() {
  const W = SW, H = SH;
  const bench = H * 0.79;
  const cw = clamp(Math.min(W * 0.14, H * 0.2), 34, 84), ch = cw * 1.12;
  const cx = W * 0.24;
  const gauzeY = bench - clamp(H * 0.17, 36, 82);
  const cupBot = gauzeY - 2, cupTop = cupBot - ch, cupMid = (cupTop + cupBot) / 2;
  const shade = clamp(W * 0.09, 34, 60);
  const ppc = (W * 0.93 - shade - (cx + cw / 2)) / 50;
  const lampX = d => cx + cw / 2 + d * ppc; // 가열 장치 앞면(빛 나오는 곳)
  return { W, H, bench, cw, ch, cx, gauzeY, cupBot, cupTop, cupMid, shade, ppc, lampX };
}
function drawCupScene(now) {
  const g = sctx, G = cupGeom(), { W, H } = G, hq = app.quality === 'high';
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // 벽
  const wall = g.createLinearGradient(0, 0, 0, G.bench);
  wall.addColorStop(0, '#e9eef5'); wall.addColorStop(1, '#d7dfea');
  g.fillStyle = wall; g.fillRect(0, 0, W, G.bench);
  g.strokeStyle = 'rgba(150,165,185,.18)'; g.lineWidth = 1;
  for (let y = G.bench - 34; y > 0; y -= 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = 'rgba(120,135,155,.12)'; g.fillRect(0, G.bench - 10, W, 10);
  // 실험대
  const top = g.createLinearGradient(0, G.bench, 0, H);
  top.addColorStop(0, '#c99b6a'); top.addColorStop(0.08, '#b5845a'); top.addColorStop(1, '#8a5f3b');
  g.fillStyle = top; g.fillRect(0, G.bench, W, H - G.bench);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, G.bench, W, 2);

  // 가열 장치 위치(부드럽게 이동)
  const Lx = G.lampX(C.hx), Ly = G.cupMid - G.ch * 0.05;
  const glow = C.glow;

  // 자 눈금(컵 중심 ~ 가열 장치 앞면)
  const rx0 = G.cx + G.cw / 2, ry = G.bench + (H - G.bench) * 0.42;
  g.fillStyle = '#f4e7b8'; g.strokeStyle = '#a08a4a'; g.lineWidth = 1;
  rrect(g, rx0 - 6, ry - 9, G.lampX(50) - rx0 + 12, 18, 3); g.fill(); g.stroke();
  g.strokeStyle = '#6b5a2a';
  for (let cm = 0; cm <= 50; cm++) {
    const x = rx0 + cm * G.ppc, l = cm % 10 === 0 ? 10 : cm % 5 === 0 ? 7 : 3.5;
    g.lineWidth = cm % 5 === 0 ? 1.2 : 0.7;
    g.beginPath(); g.moveTo(x, ry - 9); g.lineTo(x, ry - 9 + l); g.stroke();
  }
  // 거리 꼬리표
  g.strokeStyle = '#1c4fa8'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(rx0, ry + 4); g.lineTo(Lx, ry + 4); g.stroke();
  [rx0, Lx].forEach(x => { g.beginPath(); g.moveTo(x, ry - 3); g.lineTo(x, ry + 11); g.stroke(); });
  pill(g, `${C.d} cm`, (rx0 + Lx) / 2, Math.min(ry + 23, H - 12), { bg: '#1c4fa8', fg: '#fff', font: '800 13px' });

  // 삼발이·쇠그물
  const gw = G.cw * 1.75;
  g.strokeStyle = '#4a4f57'; g.lineWidth = 3; g.lineCap = 'round';
  [[-0.42, -0.5], [0.42, 0.5], [0, 0.08]].forEach(([a, b]) => {
    g.beginPath(); g.moveTo(G.cx + a * gw * 0.9, G.gauzeY + 3); g.lineTo(G.cx + b * gw * 0.95, G.bench + 1); g.stroke();
  });
  g.fillStyle = '#6c727c'; g.fillRect(G.cx - gw / 2, G.gauzeY, gw, 4);
  g.strokeStyle = 'rgba(220,225,232,.8)'; g.lineWidth = 1;
  for (let x = G.cx - gw / 2 + 3; x < G.cx + gw / 2; x += 5) { g.beginPath(); g.moveTo(x, G.gauzeY); g.lineTo(x + 2, G.gauzeY + 4); g.stroke(); }

  // 방출 빛(빨간 물결) — 컵에서 사방으로
  const { A, Em } = cupAE();
  const NP = hq ? 20 : 10, tt = now / 1000;
  const eCount = Math.round(NP * clamp(Em / 120, 0, 1));
  const eW = 1.2 + Math.max(0, Em) / 45;
  for (let i = 0; i < eCount; i++) {
    const ang = -Math.PI * 0.05 - (i * 2.39996) % (Math.PI * 1.1); // 위·옆쪽 반원
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const ph = (tt * 0.45 + i / eCount) % 1;
    const r0 = G.cw * 0.62 + ph * G.cw * 1.6;
    const sx = G.cx + ux * r0, sy = G.cupMid + uy * r0 * 0.9;
    squiggle(g, sx, sy, ux, uy, G.cw * 0.42, 3.2, 2.5, '#e2472a', eW, 0.85 * (1 - ph) * 0.9 + 0.08);
  }

  // 컵
  const black = C.color === 'black';
  const body = g.createLinearGradient(G.cx - G.cw / 2, 0, G.cx + G.cw / 2, 0);
  if (black) { body.addColorStop(0, '#16181c'); body.addColorStop(0.35, '#3a3f47'); body.addColorStop(0.55, '#24272d'); body.addColorStop(1, '#0d0e10'); }
  else { body.addColorStop(0, '#c8cdd4'); body.addColorStop(0.35, '#ffffff'); body.addColorStop(0.6, '#e8ebef'); body.addColorStop(1, '#b4bac3'); }
  g.fillStyle = body;
  rrect(g, G.cx - G.cw / 2, G.cupTop, G.cw, G.ch, 5); g.fill();
  g.strokeStyle = black ? '#000' : '#9aa1ab'; g.lineWidth = 1; g.stroke();
  // 데워진 정도(빨간 기운)
  const heat = clamp((C.T - T0) / 30, 0, 1);
  if (heat > 0.02) { g.globalAlpha = heat * 0.35; g.fillStyle = '#ff6a3d'; rrect(g, G.cx - G.cw / 2, G.cupTop, G.cw, G.ch, 5); g.fill(); g.globalAlpha = 1; }
  // 뚜껑
  g.fillStyle = black ? '#2b2e34' : '#d9dde3';
  rrect(g, G.cx - G.cw / 2 - 4, G.cupTop - 7, G.cw + 8, 9, 3); g.fill();
  g.strokeStyle = black ? '#000' : '#9aa1ab'; g.stroke();
  // 디지털 온도계(막대 + 표시창)
  const px = G.cx + G.cw * 0.12;
  g.strokeStyle = '#9aa3ae'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(px, G.cupTop + G.ch * 0.55); g.lineTo(px, G.cupTop - G.ch * 0.42); g.stroke();
  g.setLineDash([2, 3]); g.strokeStyle = 'rgba(200,210,220,.6)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(px, G.cupTop + 3); g.lineTo(px, G.cupTop + G.ch * 0.55); g.stroke(); g.setLineDash([]);
  const dw = clamp(G.cw * 1.25, 70, 96), dh = 30, dx = px - dw / 2, dy = G.cupTop - G.ch * 0.42 - dh;
  g.fillStyle = '#2d3a4b'; rrect(g, dx, dy, dw, dh, 6); g.fill();
  g.fillStyle = '#c9f5d6'; rrect(g, dx + 4, dy + 4, dw - 8, dh - 8, 4); g.fill();
  g.fillStyle = '#0f3b23'; g.font = `800 15px ui-monospace,"Consolas",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`${f1(C.T)} °C`, dx + dw / 2, dy + dh / 2 + 1);

  // 흡수 빛(노란 물결) — 가열 장치 → 컵
  if (A > 0 && glow > 0.05) {
    const aCount = Math.round(NP * clamp(A / 120, 0.25, 1));
    const aW = 1.2 + A / 45;
    const fx = G.cx + G.cw / 2 + 2, span = Lx - fx;
    for (let i = 0; i < aCount; i++) {
      const ph = (tt * 0.55 + i / aCount) % 1;
      const off = ((i * 7) % 5 - 2) / 2;
      const sy = Ly + off * G.ch * 0.2, ty = G.cupMid + off * G.ch * 0.3;
      const x = Lx - span * ph, y = lerp(sy, ty, ph);
      const len = Math.min(G.cw * 0.5, span * 0.28);
      const ux = -span, uy = ty - sy, L = Math.hypot(ux, uy);
      squiggle(g, x, y, ux / L, uy / L, len, 3, 2.5, '#f2a900', aW, glow * (0.4 + 0.6 * Math.sin(ph * Math.PI)));
    }
  }

  // 가열 장치(스탠드 + 갓)
  const poleX = Lx + G.shade * 0.95;
  g.fillStyle = '#3b3f46'; rrect(g, poleX - G.shade * 0.55, G.bench - 8, G.shade * 1.1, 10, 4); g.fill();
  g.strokeStyle = '#59606a'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(poleX, G.bench - 6); g.lineTo(poleX, Ly - G.ch * 0.1); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(poleX, Ly - G.ch * 0.1); g.lineTo(Lx + G.shade * 0.55, Ly); g.stroke();
  // 갓(왼쪽을 향함)
  const sh = G.ch * 1.05;
  if (glow > 0.05 && hq) {
    const rg = g.createRadialGradient(Lx, Ly, 2, Lx, Ly, G.shade * 2.4);
    rg.addColorStop(0, `rgba(255,170,60,${0.45 * glow})`); rg.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(Lx, Ly, G.shade * 2.4, 0, Math.PI * 2); g.fill();
  }
  g.beginPath();
  g.moveTo(Lx, Ly - sh / 2); g.lineTo(Lx + G.shade * 0.7, Ly - sh * 0.2); g.lineTo(Lx + G.shade * 0.7, Ly + sh * 0.2); g.lineTo(Lx, Ly + sh / 2); g.closePath();
  const sg = g.createLinearGradient(Lx, Ly - sh / 2, Lx, Ly + sh / 2);
  sg.addColorStop(0, '#f08a24'); sg.addColorStop(0.5, '#ffb357'); sg.addColorStop(1, '#c96410');
  g.fillStyle = sg; g.fill(); g.strokeStyle = '#8a4307'; g.lineWidth = 1.2; g.stroke();
  // 갓 안쪽(켜지면 빛남)
  g.beginPath(); g.ellipse(Lx, Ly, 5, sh / 2 - 3, 0, 0, Math.PI * 2);
  g.fillStyle = glow > 0.05 ? `rgba(255,${190 + 50 * glow},${80 + 120 * glow},1)` : '#6a4a30';
  if (glow > 0.05 && hq) { g.shadowColor = '#ffb347'; g.shadowBlur = 18 * glow; }
  g.fill(); g.shadowBlur = 0;
  g.font = '700 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.fillStyle = '#3b3f46'; g.textAlign = 'center'; g.textBaseline = 'top';
  g.textBaseline = 'bottom';
  const labelX = Math.min(W - 60, Lx + G.shade * 0.4);
  g.fillText('적외선 가열 장치', labelX, Ly - sh / 2 - 22);
  g.fillStyle = C.heaterOn ? '#c2361b' : '#7a8595';
  g.fillText(C.heaterOn ? '● 켜짐' : '○ 꺼짐', labelX, Ly - sh / 2 - 6);

  // 초시계
  const sx = 34, sy = 38, sr = 22;
  g.fillStyle = '#fff'; g.strokeStyle = '#3b4656'; g.lineWidth = 3;
  g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#3b4656'; g.fillRect(sx - 4, sy - sr - 7, 8, 5);
  const secs = C.t * 60, ang = (secs % 60) / 60 * Math.PI * 2 - Math.PI / 2;
  g.strokeStyle = '#dd4a2e'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(ang) * (sr - 5), sy + Math.sin(ang) * (sr - 5)); g.stroke();
  g.fillStyle = '#1b2535'; g.font = '800 16px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  const mm = Math.floor(secs / 60 + 1e-9), ss = Math.floor(secs % 60 + 1e-9);
  g.fillText(`${pad2(mm)}분 ${pad2(ss)}초`, sx + sr + 10, sy - 6);
  g.font = '600 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.fillStyle = '#586579';
  g.fillText(C.phase === 'ready' ? '측정 전' : C.phase === 'done' ? (C.cooling ? '측정 끝 · 식는 중' : '측정 끝') : C.fast ? '빨리 감기 ×4' : '측정 중', sx + sr + 10, sy + 12);
  // 실내 온도
  g.textAlign = 'right'; g.font = '600 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.fillStyle = '#586579';
  g.fillText(`실내 온도 ${T0.toFixed(1)} °C`, W - 10, 18);
  // 이름표
  g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#3b3f46'; g.font = '700 12px "Pretendard","Noto Sans KR",system-ui,sans-serif';
  g.fillText(`${COLOR_KO[C.color]}`, G.cx - G.cw / 2 - 10, G.cupMid - 8);
  g.fillText('알루미늄 컵', G.cx - G.cw / 2 - 10, G.cupMid + 8);
}

/* ═════════════ ② 장면: 태양·지구 ═════════════ */
let stars = null;
function earthGeom() {
  const W = SW, H = SH;
  const R = Math.max(W * 1.05, H * 1.2), cx = W * 0.6, sTop = H * 0.64, cy = sTop + R;
  const th = clamp(H * 0.15, 30, 70);
  const surfY = x => cy - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
  const atmY = x => cy - Math.sqrt(Math.max(0, (R + th) ** 2 - (x - cx) ** 2));
  return { W, H, R, cx, cy, th, surfY, atmY };
}
function drawEarthScene(now) {
  const g = sctx, G = earthGeom(), { W, H } = G, hq = app.quality === 'high', tt = now / 1000;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#060b1f'); sky.addColorStop(1, '#14204a');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (!stars) { stars = []; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 70; i++) stars.push([rnd() * W, rnd() * H * 0.7, rnd() * 1.2 + 0.3, rnd() * 6]); }
  for (const [x, y, r, p] of stars) { g.globalAlpha = 0.45 + 0.4 * Math.sin(tt * 1.3 + p); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  // 태양
  const sx = W * 0.085, sy = H * 0.13, sr = clamp(H * 0.075, 16, 34);
  if (hq) { const rg = g.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 2.6); rg.addColorStop(0, 'rgba(255,210,80,.55)'); rg.addColorStop(1, 'rgba(255,210,80,0)'); g.fillStyle = rg; g.beginPath(); g.arc(sx, sy, sr * 2.6, 0, Math.PI * 2); g.fill(); }
  const sg = g.createRadialGradient(sx - sr * 0.3, sy - sr * 0.3, 2, sx, sy, sr);
  sg.addColorStop(0, '#fff6c2'); sg.addColorStop(0.6, '#ffc93a'); sg.addColorStop(1, '#f39a12');
  g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffe9a6'; g.font = '700 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
  g.fillText('태양', sx, sy + sr + 4);

  // 대기 띠
  const fa = E.atmFade;
  if (fa > 0.01) {
    g.save(); g.globalAlpha = fa;
    const ag = g.createRadialGradient(G.cx, G.cy, G.R, G.cx, G.cy, G.R + G.th);
    ag.addColorStop(0, 'rgba(120,200,255,.75)'); ag.addColorStop(1, 'rgba(120,200,255,.05)');
    g.fillStyle = ag; g.beginPath(); g.arc(G.cx, G.cy, G.R + G.th, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // 지구(지표면)
  g.save();
  g.beginPath(); g.arc(G.cx, G.cy, G.R, 0, Math.PI * 2); g.clip();
  const eg = g.createLinearGradient(0, H * 0.6, 0, H);
  const warm = clamp((E.T - 15) / 8, -1, 1);
  eg.addColorStop(0, warm > 0 ? `rgb(${40 + 40 * warm},${110 - 20 * warm},${190 - 60 * warm})` : '#2f6fc4'); eg.addColorStop(1, '#173f7d');
  g.fillStyle = eg; g.fillRect(0, 0, W, H);
  // 땅(직접 그린 단순한 대륙)
  const land = [[0.05, 0.02, 0.16], [0.3, 0.06, 0.12], [0.52, 0.0, 0.1], [0.74, 0.05, 0.17]];
  g.fillStyle = warm > 0.3 ? '#8f9a45' : '#4f9a4f';
  for (const [fx, fy, fw] of land) {
    const x = W * fx, y = G.surfY(x + W * fw / 2) + H * fy + 6;
    g.beginPath(); g.ellipse(x + W * fw / 2, y + H * 0.08, W * fw / 2, H * 0.09, -0.05, 0, Math.PI * 2); g.fill();
  }
  // 극지방 얼음(기온이 오르면 줄어듦)
  const ice = clamp(1 - (E.T - 15) / 6, 0.15, 1.3);
  g.fillStyle = 'rgba(245,250,255,.92)';
  g.beginPath(); g.ellipse(G.cx + W * 0.02, G.cy - G.R + 3, W * 0.11 * ice, 9 * ice, 0, 0, Math.PI * 2); g.fill();
  if (E.T < -5) { g.fillStyle = `rgba(235,245,255,${clamp((-5 - E.T) / 12, 0, 0.6)})`; g.fillRect(0, 0, W, H); }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(G.cx, G.cy, G.R, Math.PI, Math.PI * 2); g.stroke();

  // 공장·자동차(지표 왼쪽)
  const fx = W * 0.15, fy = G.surfY(fx);
  g.fillStyle = '#5b5f66'; g.fillRect(fx - 14, fy - 14, 26, 16); g.fillRect(fx + 4, fy - 30, 6, 18);
  g.fillStyle = '#7a3d0c'; g.fillRect(fx - 14, fy - 16, 26, 3);
  const carX = W * 0.24, carY = G.surfY(carX);
  g.fillStyle = '#d9472b'; rrect(g, carX - 12, carY - 10, 24, 8, 3); g.fill(); rrect(g, carX - 7, carY - 15, 13, 6, 2); g.fill();
  g.fillStyle = '#222'; g.beginPath(); g.arc(carX - 7, carY - 2, 2.6, 0, Math.PI * 2); g.arc(carX + 7, carY - 2, 2.6, 0, Math.PI * 2); g.fill();
  for (const p of E.smoke) {
    g.globalAlpha = clamp(1 - p.age / p.life, 0, 1) * 0.75; g.fillStyle = '#9aa0a8';
    g.beginPath(); g.arc(p.x * W, p.y, p.r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;

  // 온실 기체 아이콘(대기 띠 안)
  const nIcon = E.atm ? Math.round(E.ghgShown) : 0;
  const nCO2 = Math.min(nIcon, Math.round(E.fossilExtra / 20));
  const names = ['수증기', '이산화 탄소', '메테인'];
  // 자리: 화살표 줄기(흡수 0.33~0.41, 지표 방출 0.56, 되돌림 0.67, 우주 방출 0.86~0.88)와 '흡수' 꼬리표를 비켜 둠
  const SLOTS = [[0.05, 0], [0.17, 0], [0.615, 0], [0.74, 0], [0.925, 0], [0.11, 1], [0.285, 1], [0.80, 1], [0.965, 1], [0.23, 1]];
  for (let i = 0; i < nIcon; i++) {
    const [fxI, up] = SLOTS[i % SLOTS.length];
    const x = W * fxI, mid = (G.surfY(x) + G.atmY(x)) / 2;
    const y = mid + (up ? -G.th * 0.2 : G.th * 0.14) + Math.sin(tt * 0.8 + i) * 2;
    const co2 = i >= nIcon - nCO2;
    g.globalAlpha = fa * 0.95;
    g.fillStyle = co2 ? '#59606b' : '#eef4fa';
    g.beginPath(); g.arc(x - 9, y, 7, 0, Math.PI * 2); g.arc(x, y - 4, 9, 0, Math.PI * 2); g.arc(x + 9, y, 7, 0, Math.PI * 2); g.rect(x - 9, y - 1, 18, 8); g.fill();
    g.fillStyle = co2 ? '#fff' : '#2a4766'; g.font = '700 10.5px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(co2 || names[i % 3] === '이산화 탄소' ? 'CO₂' : names[i % 3], x, y + 1);
    g.globalAlpha = 1;
  }

  // 에너지 화살표
  const Tnow = E.T, { eps } = eqCurrent();
  const S = Sof(Tnow), out = S * (1 - eps / 2), back = S * eps / 2;
  const glow = hq;
  const rX = W * 0.33, rY = G.atmY(rX);
  const inX0 = sx + sr * 0.8, inY0 = sy + sr * 0.6;
  arrow(g, inX0, inY0, rX, rY, arrowW(100), '#ffd23f', { head: 0.01, glow });
  arrow(g, rX, rY, W * 0.52, H * 0.05, arrowW(30), '#ff5a3c', { glow });
  const aX = W * 0.41, aY = G.surfY(aX) - 2;
  arrow(g, rX, rY, aX, aY, arrowW(70), '#ffd23f', { glow });
  const oX0 = W * 0.86, oY0 = G.surfY(oX0) - 2, oX1 = W * 0.95, oY1 = H * 0.07;
  if (E.detail) {
    const uX = W * 0.56, uY0 = G.surfY(uX) - 2, uY1 = G.atmY(uX) + G.th * 0.15;
    arrow(g, uX, uY0, uX - 4, uY1 - (E.atm ? 0 : G.th * 0.6), arrowW(S) * 0.85, '#ff9a3c', { glow, alpha: 0.95 });
    if (E.atm && back > 0.3) {
      const dX = W * 0.67, dY0 = G.atmY(dX) + G.th * 0.15, dY1 = G.surfY(dX) - 2;
      arrow(g, dX + 4, dY0, dX, dY1, arrowW(back) * 0.85, '#ff9a3c', { glow, alpha: 0.95 });
    }
  }
  arrow(g, oX0, oY0, oX1, oY1, arrowW(out), '#4aa3ff', { glow });

  // 숫자 꼬리표(자리 고정)
  const lf = '800 12.5px';
  pill(g, '태양 복사 에너지 100', sx + sr + 8, sy - 8, { bg: 'rgba(255,214,70,.95)', fg: '#3d2c00', font: lf, align: 'left' });
  pill(g, '반사 30', W * 0.52 + 10, H * 0.05 + 4, { bg: 'rgba(255,100,70,.95)', fg: '#fff', font: lf, align: 'left' });
  pill(g, '흡수 70', aX + 10, aY - 22, { bg: 'rgba(255,214,70,.95)', fg: '#3d2c00', font: lf, align: 'left' });
  const oLy = H * 0.33, oLx = oX0 + (oX1 - oX0) * (oY0 - oLy) / (oY0 - oY1) - arrowW(out) / 2 - 12;
  pill(g, `지구 복사 에너지(우주로 방출) ${fi(out)}`, oLx, oLy, { bg: 'rgba(74,163,255,.95)', fg: '#fff', font: lf, align: 'right' });
  if (E.detail) {
    // 반올림한 값끼리 '지표면 방출 − 되돌림 = 우주로 방출'이 맞도록 지표면 방출은 두 값의 합으로 표시
    const nOut = Math.round(out), nBack = E.atm ? Math.round(back) : 0, nS = nOut + nBack;
    const uX = W * 0.56;
    pill(g, `지표면 방출 ${fi(nS)}`, uX, G.surfY(uX) + 18, { bg: 'rgba(255,154,60,.95)', fg: '#3a1c00', font: lf });
    if (E.atm) { const dX = W * 0.67; pill(g, `대기가 지표로 되돌려 보냄 ${fi(nBack)}`, dX, G.surfY(dX) + 44, { bg: 'rgba(255,154,60,.95)', fg: '#3a1c00', font: lf }); }
    E._hint = E.atm && nBack > 0
      ? `💡 지표면이 내보낸 ${nS} 중 ${nBack}만큼은 대기가 다시 지표로 되돌려 보내서, 우주로는 ${nOut}만 나가요.`
      : `💡 대기가 없으면 지표면이 내보낸 ${nS}만큼이 모두 우주로 나가요.`;
  }
  // 기온 판
  const bx = W * 0.66, by = H * 0.21;
  g.save();
  rrect(g, bx - 88, by - 22, 176, 44, 12); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill();
  g.fillStyle = '#586579'; g.font = '700 11.5px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('지구 평균 기온', bx, by - 10);
  g.fillStyle = E.T > 15.5 ? '#c2361b' : E.T < 14.5 ? '#1a4f9c' : '#1b2535'; g.font = '800 19px "Pretendard","Noto Sans KR",system-ui,sans-serif';
  g.fillText(`${f1(E.T)} °C`, bx, by + 9);
  g.restore();
  // 대기 이름표
  if (fa > 0.3) { g.globalAlpha = fa; g.fillStyle = '#cfeaff'; g.font = '700 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('대기', 8, G.atmY(8) + 12); g.globalAlpha = 1; }
  g.fillStyle = '#e8f2ff'; g.font = '700 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('지표면', 8, G.surfY(8) + 16);
  // 안내
  g.fillStyle = 'rgba(220,232,255,.85)'; g.font = '600 11.5px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'bottom';
  if (!E.detail) g.fillText('※ 온실 기체 양과 기온의 관계는 보여 주기 위한 모형이에요', 8, H - 6);
  else {
    // 자세히 보기: 맨 아래 줄에 한 줄 힌트(실시간 값)
    const hint = E._hint;
    let fs = 12.5; g.font = `700 ${fs}px "Pretendard","Noto Sans KR",system-ui,sans-serif`;
    while (fs > 9.5 && g.measureText(hint).width > W - 36) { fs -= 0.5; g.font = `700 ${fs}px "Pretendard","Noto Sans KR",system-ui,sans-serif`; }
    const hw = Math.min(g.measureText(hint).width, W - 36), hh = fs + 8, hx = (W - hw) / 2 - 8, hy = H - hh - 4;
    rrect(g, hx, hy, hw + 16, hh, hh / 2); g.fillStyle = 'rgba(10,20,45,.85)'; g.fill();
    g.fillStyle = '#fff3d6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(hint, W / 2, hy + hh / 2 + 0.5, W - 36);
  }
  if (E.T > 17) {
    const t = '🧊 빙하가 녹고 해수면이 높아져요';
    pill(g, t, W - 10, H - 34 - (E.detail ? 8 : 0), { bg: 'rgba(255,240,214,.96)', fg: '#7a3d0c', font: '800 12.5px', align: 'right', border: '#e7b88e', h: 26 });
  }
}

/* ═════════════ 그래프 ═════════════ */
function graphFrame(g, yMin, yMax, xLab, yLab) {
  const W = GW, H = GH;
  const pad = { l: 46, r: 14, t: 12, b: 34 };
  const X0 = pad.l, X1 = W - pad.r, Y0 = H - pad.b, Y1 = pad.t;
  const yOf = v => Y0 - (v - yMin) / (yMax - yMin) * (Y0 - Y1);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.save();
  g.font = '600 12px "Pretendard","Noto Sans KR",system-ui,sans-serif';
  g.translate(13, (Y0 + Y1) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#586579';
  g.fillText(yLab, 0, 0); g.restore();
  g.font = '600 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.fillStyle = '#586579'; g.textAlign = 'right'; g.textBaseline = 'bottom';
  g.fillText(xLab, X1, H - 2);
  return { X0, X1, Y0, Y1, yOf };
}
function drawCupGraph() {
  const g = gctx; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const F = graphFrame(g, 0, 55, '시간(분)', '컵 속 온도(°C)');
  const xOf = m => F.X0 + m / 20 * (F.X1 - F.X0);
  g.lineWidth = 1; g.font = '600 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.fillStyle = '#586579';
  for (let v = 0; v <= 50; v += 10) {
    const y = F.yOf(v); g.strokeStyle = '#e8ecf2'; g.beginPath(); g.moveTo(F.X0, y); g.lineTo(F.X1, y); g.stroke();
    g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(String(v), F.X0 - 6, y);
  }
  for (let m = 0; m <= 20; m += 2) {
    const x = xOf(m); g.strokeStyle = '#eef1f5'; g.beginPath(); g.moveTo(x, F.Y0); g.lineTo(x, F.Y1); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(String(m), x, F.Y0 + 5);
  }
  g.strokeStyle = '#8a95a5'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(F.X0, F.Y1); g.lineTo(F.X0, F.Y0); g.lineTo(F.X1, F.Y0); g.stroke();
  // 실내 온도 선
  g.setLineDash([5, 4]); g.strokeStyle = '#9aa6b5'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(F.X0, F.yOf(T0)); g.lineTo(F.X1, F.yOf(T0)); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#7a8595'; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('실내 온도', F.X1 - 4, F.yOf(T0) + 3);
  // 지난 실험(최근 3개)
  const past = C.runs.slice(-3);
  past.forEach((r, k) => {
    const col = RUN_COLORS[(C.runs.length - past.length + k) % RUN_COLORS.length];
    g.globalAlpha = 0.5; g.strokeStyle = col; g.lineWidth = 2;
    g.beginPath(); r.temps.forEach((v, i) => { const x = xOf(i * 2), y = F.yOf(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    g.fillStyle = col; r.temps.forEach((v, i) => { g.beginPath(); g.arc(xOf(i * 2), F.yOf(v), 2.6, 0, Math.PI * 2); g.fill(); });
    g.globalAlpha = 1;
  });
  // 지금 실험
  if (C.rec.length) {
    g.strokeStyle = '#dd4a2e'; g.lineWidth = 2.6;
    g.beginPath(); C.rec.forEach((v, i) => { const x = xOf(i * 2), y = F.yOf(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    if (C.phase === 'run') {
      const li = C.rec.length - 1;
      g.setLineDash([3, 3]); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(xOf(li * 2), F.yOf(C.rec[li])); g.lineTo(xOf(C.t), F.yOf(C.T)); g.stroke(); g.setLineDash([]);
      g.strokeStyle = '#dd4a2e'; g.fillStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.arc(xOf(C.t), F.yOf(C.T), 4, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    C.rec.forEach((v, i) => { g.fillStyle = '#dd4a2e'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(xOf(i * 2), F.yOf(v), 4.5, 0, Math.PI * 2); g.fill(); g.stroke(); });
  }
  // 측정 끝 뒤 가열 장치를 껐을 때: 20분 점에서 지금 온도까지 식는 화살표
  if (C.phase === 'done' && C.cooling && C.rec.length === 11) {
    const x = xOf(20), y0 = F.yOf(C.rec[10]), y1 = F.yOf(C.T);
    g.setLineDash([4, 3]); g.strokeStyle = '#2f7fe0'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x - 1, y0); g.lineTo(x - 1, y1); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#2f7fe0'; g.beginPath(); g.arc(x - 1, y1, 4.5, 0, Math.PI * 2); g.fill();
    pill(g, `가열 장치 끔 → 식는 중 ${f1(C.T)} °C`, x - 10, clamp(y1, F.Y1 + 12, F.Y0 - 14), { bg: 'rgba(47,127,224,.95)', fg: '#fff', font: '800 12px', align: 'right' });
  }
  // 범례
  const items = past.map((r, k) => ({ t: `${r.d} cm·${COLOR_KO[r.color]}`, c: RUN_COLORS[(C.runs.length - past.length + k) % RUN_COLORS.length], a: 0.6 }));
  items.push({ t: `지금: ${C.d} cm·${COLOR_KO[C.color]}`, c: '#dd4a2e', a: 1 });
  g.font = '700 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  let ly = F.Y1 + 10;
  for (const it of items) {
    g.globalAlpha = it.a; g.fillStyle = it.c; g.fillRect(F.X0 + 10, ly - 2, 18, 4); g.globalAlpha = 1;
    g.fillStyle = '#334055'; g.fillText(it.t, F.X0 + 34, ly); ly += 17;
  }
}
const E_WIN = 40; // 그래프에 보이는 시간(초)
function drawEarthGraph() {
  const g = gctx; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const F = graphFrame(g, -25, 30, '시간 →', '지구 평균 기온(°C)');
  const tR = Math.max(E.t, E_WIN), tL = tR - E_WIN;
  const xOf = t => F.X0 + (t - tL) / E_WIN * (F.X1 - F.X0);
  g.lineWidth = 1; g.font = '600 12px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.fillStyle = '#586579';
  for (let v = -20; v <= 30; v += 10) {
    const y = F.yOf(v); g.strokeStyle = '#e8ecf2'; g.beginPath(); g.moveTo(F.X0, y); g.lineTo(F.X1, y); g.stroke();
    g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(v < 0 ? '−' + -v : String(v), F.X0 - 6, y);
  }
  g.strokeStyle = '#8a95a5'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(F.X0, F.Y1); g.lineTo(F.X0, F.Y0); g.lineTo(F.X1, F.Y0); g.stroke();
  // 기준선
  // 현재값 꼬리표 자리(기준선 꼬리표가 피할 곳)
  const cX = xOf(E.t), cY = F.yOf(E.T);
  g.font = '800 13px "Pretendard","Noto Sans KR",system-ui,sans-serif';
  const cLab = `${f1(E.T)} °C`, cW = g.measureText(cLab).width + 12;
  const cLx = clamp(cX - cW - 8, F.X0 + 2, F.X1 - cW), cLy = clamp(cY - 22, F.Y1 + 14, F.Y0 - 12);
  const cBox = [Math.min(cLx, cX - 6), Math.min(cLy - 10, cY - 6), Math.max(cLx + cW, cX + 6), Math.max(cLy + 10, cY + 6)];
  const pts = E.hist.filter(([t]) => t >= tL - 0.2).map(([t, v]) => [xOf(t), F.yOf(v)]);
  const hits = (b) => {
    let n = 0;
    const [x0, y0, x1, y1] = b;
    if (!(cBox[2] < x0 || cBox[0] > x1 || cBox[3] < y0 || cBox[1] > y1)) n += 1000;
    for (let k = 0; k < pts.length; k++) {
      const [px, py] = pts[k];
      if (px >= x0 && px <= x1 && py >= y0 && py <= y1) n++;
      if (k) { // 선분이 상자를 가로지르는 경우(세로로 빠르게 지나는 곡선)
        const [qx, qy] = pts[k - 1];
        if (Math.max(px, qx) >= x0 && Math.min(px, qx) <= x1 && Math.min(py, qy) <= y1 && Math.max(py, qy) >= y0) n++;
      }
    }
    return n;
  };
  [[15, '지금 지구 약 15 °C', '#16935a'], [-18, '대기가 없으면 약 −18 °C', '#2f7fe0']].forEach(([v, t, c]) => {
    const y = F.yOf(v); g.setLineDash([5, 4]); g.strokeStyle = c; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(F.X0, y); g.lineTo(F.X1, y); g.stroke(); g.setLineDash([]);
    g.font = '700 12px "Pretendard","Noto Sans KR",system-ui,sans-serif';
    const tw = g.measureText(t).width, th = 14, pad = 3;
    // 후보: 왼쪽 위 → 오른쪽 위 → 왼쪽 아래 → 오른쪽 아래 → 가운데 위·아래, 곡선·현재값과 덜 겹치는 곳
    const xs = [F.X0 + 6, F.X1 - 6 - tw, (F.X0 + F.X1 - tw) / 2];
    const cands = [];
    for (const yTop of [y - 3 - th, y + 3]) for (const lx of xs) cands.push([lx, yTop]);
    let best = cands[0], bestN = Infinity;
    for (const [lx, yTop] of cands) {
      const n = hits([lx - pad, yTop - pad, lx + tw + pad, yTop + th + pad]);
      if (n < bestN) { bestN = n; best = [lx, yTop]; if (!n) break; }
    }
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(best[0] - 2, best[1], tw + 4, th);
    g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText(t, best[0], best[1] + 1);
  });
  // 조건을 바꾼 순간
  g.save(); g.beginPath(); g.rect(F.X0, F.Y1 - 2, F.X1 - F.X0, F.Y0 - F.Y1 + 4); g.clip();
  const vis = E.marks.filter(m => m.t >= tL);
  vis.forEach((m, k) => {
    const x = xOf(m.t); g.setLineDash([3, 4]); g.strokeStyle = '#8a95a5'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, F.Y1); g.lineTo(x, F.Y0); g.stroke(); g.setLineDash([]);
    if (k === vis.length - 1) { g.fillStyle = '#586579'; g.font = '700 11.5px "Pretendard","Noto Sans KR",system-ui,sans-serif'; g.textAlign = x > F.X1 - 110 ? 'right' : 'left'; g.textBaseline = 'top'; g.fillText(m.label, x + (g.textAlign === 'right' ? -4 : 4), F.Y1 + 2); }
  });
  // 기온 곡선
  g.strokeStyle = '#dd4a2e'; g.lineWidth = 2.6; g.lineJoin = 'round';
  g.beginPath(); let first = true;
  for (const [t, v] of E.hist) { if (t < tL - 0.2) continue; const x = xOf(t), y = F.yOf(v); first ? g.moveTo(x, y) : g.lineTo(x, y); first = false; }
  g.stroke();
  g.restore();
  const x = xOf(E.t), y = F.yOf(E.T);
  g.fillStyle = '#dd4a2e'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); g.stroke();
  const lab = `${f1(E.T)} °C`;
  g.font = '800 13px "Pretendard","Noto Sans KR",system-ui,sans-serif';
  const w = g.measureText(lab).width + 12;
  const lx = clamp(x - w - 8, F.X0 + 2, F.X1 - w), lyy = clamp(y - 22, F.Y1 + 14, F.Y0 - 12);
  rrect(g, lx, lyy - 10, w, 20, 10); g.fillStyle = 'rgba(221,74,46,.95)'; g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, lx + w / 2, lyy + 1);
}

/* ═════════════ HTML 갱신 ═════════════ */
const el = {
  barA: $('#barA'), barE: $('#barE'), valA: $('#valA'), valE: $('#valE'), lblA: $('#lblA'), lblE: $('#lblE'), swE: $('#swE'),
  eqTag: $('#eqTag'), dist: $('#dist'), distOut: $('#distOut'), ghg: $('#ghg'), ghgOut: $('#ghgOut'), ghgField: $('#ghgField'),
  btnMeasure: $('#btnMeasure'), btnHeater: $('#btnHeater'), btnFast: $('#btnFast'), btnBlack: $('#btnBlack'), btnWhite: $('#btnWhite'),
  btnAtmOn: $('#btnAtmOn'), btnAtmOff: $('#btnAtmOff'), btnFlow: $('#btnFlow'), btnDetail: $('#btnDetail'), btnFossil: $('#btnFossil'),
  cupHint: $('#cupHint'), rowT: $('#rowT'), rowC: $('#rowC'), runList: $('#runList'), runLabel: $('#runLabel'), eqBody: $('#eqTable tbody'),
};
let lastTag = '';
function setTag(cls, text) {
  const key = cls + text;
  if (key === lastTag) return;
  const popIt = cls === 'eq';
  lastTag = key; el.eqTag.className = 'eqtag ' + cls; el.eqTag.textContent = text;
  if (popIt) { void el.eqTag.offsetWidth; el.eqTag.classList.add('pop'); }
}
function renderBars() {
  if (app.mode === 'cup') {
    const { A, Em } = cupAE(), MAX = 230;
    el.barA.style.width = `${clamp(A / MAX, 0, 1) * 100}%`;
    el.barE.style.width = `${clamp(Em / MAX, 0, 1) * 100}%`;
    el.valA.textContent = fi(A); el.valE.textContent = fi(Math.max(0, Em));
    if (cupEq()) setTag('eq', '흡수 = 방출 → 복사 평형');
    else if (A > Em) setTag('up', '흡수 > 방출 → 온도 오름');
    else if (Em > A + 1) setTag('down', '방출 > 흡수 → 온도 내림');
    else setTag('', '');
  } else {
    const out = earthOut(E.T), MAX = 130;
    el.barA.style.width = `${E_ABS / MAX * 100}%`;
    el.barE.style.width = `${clamp(out / MAX, 0, 1) * 100}%`;
    el.valA.textContent = String(E_ABS); el.valE.textContent = fi(out);
    if (E.eq) setTag('eq', '흡수 = 방출 → 복사 평형');
    else if (out < E_ABS) setTag('up', '흡수 > 방출 → 기온 오름');
    else setTag('down', '방출 > 흡수 → 기온 내림');
  }
}
function renderModeUI() {
  const cup = app.mode === 'cup';
  el.lblA.textContent = cup ? '흡수하는 복사 에너지' : '지구가 흡수하는 에너지';
  el.lblE.textContent = cup ? '방출하는 복사 에너지' : '우주로 방출하는 에너지';
  el.swE.className = 'sw' + (cup ? '' : ' blue');
  el.barE.className = 'fill ' + (cup ? 'red' : 'blue');
  el.valE.className = 'num' + (cup ? '' : ' blue');
  $('#graphTitle').textContent = cup ? '컵 속 온도 변화' : '지구 평균 기온 변화';
  $('#graphSub').textContent = cup ? '2분마다 기록한 온도 · 흐린 선은 지난 실험' : '세로 점선은 조건을 바꾼 순간';
  sceneCv.setAttribute('aria-label', cup ? '적외선 가열 장치와 검은색 알루미늄 컵 실험 장면' : '태양과 지구의 에너지 화살표 장면');
  graphCv.setAttribute('aria-label', cup ? '컵 속 온도-시간 그래프' : '지구 평균 기온-시간 그래프');
}
function renderCupUI() {
  const ready = C.phase === 'ready';
  el.dist.disabled = !ready; el.btnBlack.disabled = !ready; el.btnWhite.disabled = !ready;
  $('#dist').closest('.field').classList.toggle('dim', !ready);
  el.distOut.textContent = `${C.d} cm`;
  el.btnBlack.setAttribute('aria-pressed', C.color === 'black'); el.btnWhite.setAttribute('aria-pressed', C.color === 'white');
  el.btnMeasure.textContent = ready ? '▶ 측정 시작' : C.phase === 'run' ? '■ 측정 그만두기' : '↻ 다시 측정';
  el.btnMeasure.classList.toggle('stop', C.phase === 'run');
  el.btnHeater.disabled = !(C.phase === 'run' || (C.phase === 'done' && C.heaterOn && C.eqReached));
  el.btnHeater.textContent = C.heaterOn ? '🔥 가열 장치 끄기' : '🔥 가열 장치 켜기';
  el.btnHeater.classList.toggle('heat-off', C.phase === 'run' && !C.heaterOn);
  el.btnFast.setAttribute('aria-pressed', C.fast);
  el.cupHint.innerHTML = ready ? '거리와 컵 색을 정하고 <b>[측정 시작]</b>을 누르세요. 2분마다 온도가 자동으로 기록돼요.'
    : C.phase === 'run' ? (C.heaterOn ? '흡수·방출 막대를 보세요. 온도가 일정해질 때 두 막대는 어떻게 되나요?' : '가열 장치를 껐어요. 흡수는 0인데 방출은 어떻게 되나요?')
    : C.cooling ? '가열 장치를 껐어요. 흡수는 0인데 방출은 어떻게 되나요? <b>[다시 측정]</b>으로 조건을 바꿔 비교할 수도 있어요.'
      : '측정 끝! <b>[다시 측정]</b>으로 거리나 컵 색을 바꿔 비교해 보세요.';
  el.runLabel.textContent = `지금 실험: ${C.d} cm · ${COLOR_KO[C.color]}`;
}
function buildCupTable() {
  el.rowT.innerHTML = '<th>시간(분)</th>' + Array.from({ length: 11 }, (_, i) => `<td>${i * 2}</td>`).join('');
  el.rowC.innerHTML = '<th>온도(°C)</th>' + Array.from({ length: 11 }, (_, i) => `<td class="empty" data-i="${i}">—</td>`).join('');
}
function renderCupTable() {
  el.rowC.querySelectorAll('td').forEach((td, i) => {
    const has = i < C.rec.length;
    const txt = has ? f1(C.rec[i]) : '—';
    if (td.textContent !== txt) { td.textContent = txt; td.className = has ? 'fill' : 'empty'; }
  });
}
function renderRunList() {
  if (!C.runs.length) { el.runList.innerHTML = '<span>끝난 실험이 그래프에 흐린 선으로 남아요(최근 3개).</span>'; return; }
  const past = C.runs.slice(-3);
  el.runList.innerHTML = '<span>지난 실험:</span>' + past.map((r, k) => {
    const col = RUN_COLORS[(C.runs.length - past.length + k) % RUN_COLORS.length];
    return `<span><i style="background:${col}"></i>${r.d} cm · ${COLOR_KO[r.color]}</span>`;
  }).join('');
}
function renderEqTable() {
  const rows = E.eqLog.slice(-6);
  const fill = rows.map(e => `<tr class="${e.key === E.freshKey ? 'fresh' : ''}"><td>${e.atm ? '있음' : '없음'}</td><td>${e.atm ? e.g + ' %' : '—'}</td><td><b>${f1(e.T)}</b></td></tr>`);
  while (fill.length < 6) fill.push('<tr><td class="empty">·</td><td class="empty">·</td><td class="empty">·</td></tr>');
  el.eqBody.innerHTML = fill.join('');
  E.freshKey = '';
}
function renderEarthUI() {
  el.btnAtmOn.setAttribute('aria-pressed', E.atm); el.btnAtmOff.setAttribute('aria-pressed', !E.atm);
  el.ghg.disabled = !E.atm; el.ghgField.classList.toggle('dim', !E.atm);
  el.ghg.value = E.ghgPct; paintRange(el.ghg); el.ghgOut.textContent = `${E.ghgPct} %`;
  el.btnFossil.disabled = !E.atm || E.ghgPct >= 200;
  el.btnFlow.setAttribute('aria-pressed', E.flowing); el.btnFlow.textContent = E.flowing ? '⏸ 시간 멈춤' : '▶ 시간 흐르기';
  el.btnDetail.setAttribute('aria-pressed', E.detail);
}

/* ═════════════ ① 동작 ═════════════ */
function cupSetup() {
  Object.assign(C, { phase: 'ready', heaterOn: false, t: 0, T: T0, rec: [], eqShown: false, eqReached: false, cooling: false });
  renderCupTable(); renderCupUI(); humSync(); mark();
}
function cupStart() {
  Object.assign(C, { phase: 'run', heaterOn: true, t: 0, T: T0, rec: [T0], eqShown: false, eqReached: false, cooling: false });
  sfx.switchOn(); setTimeout(() => sound.record(), 120);
  renderCupTable(); renderCupUI(); humSync(); mark();
}
function cupFinish() {
  C.phase = 'done';
  C.runs.push({ d: C.d, color: C.color, temps: C.rec.slice() });
  if (C.runs.length > 6) C.runs.shift();
  sfx.end(); toast('측정 끝! 20분 동안의 기록이 표와 그래프에 남았어요.');
  renderRunList(); renderCupUI(); humSync(); mark();
}
function cupRecord() {
  C.rec.push(C.T); sfx.beep(); renderCupTable(); mark();
}
// 정확한 지수 갱신 — 2분 기록 시각에서 나누어 계산(프레임 속도와 관계없이 같은 기록값)
function updateCup(dtSec) {
  if (C.phase === 'done' && C.cooling) {
    // 측정 끝 뒤 가열 장치를 끈 경우: 기록 표는 그대로, 컵만 실내 온도 쪽으로 계속 식음(같은 지수 모형)
    const dm = dtSec / SEC_PER_MIN * (C.fast ? 4 : 1);
    C.T = T0 + (C.T - T0) * Math.exp(-dm / TAU); C.t += dm; mark();
    return;
  }
  if (C.phase !== 'run') return;
  let dm = dtSec / SEC_PER_MIN * (C.fast ? 4 : 1);
  while (dm > 1e-12 && C.phase === 'run') {
    const next = C.rec.length * 2;
    const step = Math.min(dm, next - C.t);
    const Tt = T0 + (C.heaterOn ? dTeq(C.d, C.color) : 0);
    C.T = Tt + (C.T - Tt) * Math.exp(-step / TAU);
    C.t += step; dm -= step;
    if (C.t >= next - 1e-9) { C.t = next; cupRecord(); if (C.t >= END_MIN - 1e-9) cupFinish(); }
  }
  const eq = cupEq();
  if (eq && !C.eqShown) { C.eqShown = true; if (C.heaterOn) { C.eqReached = true; sfx.eq(); } }
  if (!eq) C.eqShown = false;
  mark();
}
function toggleHeater() {
  if (C.phase === 'done') {
    // 측정이 끝난 뒤에는 (복사 평형을 본 측정에서) 끄기만 할 수 있음 → 식는 모습이 이어짐
    if (!C.heaterOn || !C.eqReached) return;
    C.heaterOn = false; C.cooling = true; C.offAfterEq = true;
    sfx.switchOff(); renderCupUI(); humSync(); mark();
    return;
  }
  if (C.phase !== 'run') return;
  C.heaterOn = !C.heaterOn;
  if (!C.heaterOn && C.eqReached) C.offAfterEq = true;
  C.heaterOn ? sfx.switchOn() : sfx.switchOff();
  renderCupUI(); humSync(); mark();
}

/* ═════════════ ② 동작 ═════════════ */
function earthMark(label) { E.marks.push({ t: E.t, label }); if (E.marks.length > 20) E.marks.shift(); }
function logEq() {
  const g = E.ghgPct, key = `${E.atm ? 1 : 0}:${g}`;
  if (E.eqLog.some(e => e.key === key)) return;
  E.eqLog.push({ key, atm: E.atm, g, T: TeqOf(E.atm, g / 100) });
  if (E.eqLog.length > 6) E.eqLog.shift();
  E.freshKey = key; renderEqTable();
}
function checkEarthEq(silent) {
  const out = earthOut(E.T);
  const eq = Math.abs(E_ABS - out) <= 0.5;
  if (eq && !E.eq) { if (!silent) sfx.eq(); logEq(); }
  E.eq = eq;
}
function updateEarth(dt) {
  if (!E.flowing) return;
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
  const Teq = eqCurrent().Teq;
  for (let i = 0; i < n; i++) E.T += K_EARTH * (E_ABS - earthOut(E.T)) * h;
  if (Math.abs(E.T - Teq) < 0.004) E.T = Teq;
  E.t += dt;
  const last = E.hist[E.hist.length - 1];
  if (!last || E.t - last[0] >= 0.1) { E.hist.push([E.t, E.T]); while (E.hist.length && E.hist[0][0] < E.t - E_WIN - 2) E.hist.shift(); }
  const half = Math.round(E.T * 2);
  if (half !== E.lastHalf) { if (!E.eq) sfx.ting(half > E.lastHalf, E.T); E.lastHalf = half; }
  checkEarthEq(false);
  mark();
}
function setAtm(on) {
  if (E.atm === on) { sound.soft(); return; }
  E.atm = on; sound.whoosh(); sound.softLow();
  earthMark(on ? '대기 있음' : '대기 없음');
  checkEarthEq(true); renderEarthUI(); mark();
}
function setGhg(p, label) {
  p = clamp(Math.round(p / 10) * 10, 0, 200);
  if (p === E.ghgPct) return false;
  E.ghgPct = p; E.fossilExtra = Math.min(E.fossilExtra, p);
  earthMark(label || `온실 기체 ${p} %`);
  checkEarthEq(true); renderEarthUI(); mark();
  return true;
}
function earthInit() {
  Object.assign(E, { atm: true, ghgPct: 100, fossilExtra: 0, T: 15, flowing: true, eq: true, lastHalf: 30, smoke: [] });
  E.hist = []; E.marks = []; E.t = 0;
  if (!E.eqLog.length) logEq();
  renderEarthUI(); mark();
}
function fossil() {
  if (!E.atm || E.ghgPct >= 200) return;
  E.fossilClicks++; E.fossilExtra += 10;
  setGhg(E.ghgPct + 10, `화석 연료 → ${E.ghgPct + 10} %`);
  sfx.puff();
  const max = app.quality === 'high' ? 20 : 10;
  for (let i = 0; i < 5; i++) {
    if (E.smoke.length >= max) E.smoke.shift();
    E.smoke.push({ x: (i < 3 ? 0.15 + 0.007 : 0.24 - 0.02) + Math.random() * 0.01, y: 0, r: 3 + Math.random() * 2, age: -i * 0.12, life: 1.6 + Math.random() * 0.6, vx: 0.004 + Math.random() * 0.006, src: i < 3 ? 'f' : 'c' });
  }
  mark();
}
function updateSmoke(dt) {
  const G = earthGeom();
  for (const p of E.smoke) {
    p.age += dt;
    if (p.age < 0) { p.y = p.src === 'f' ? G.surfY(SW * 0.15) - 30 : G.surfY(SW * 0.24) - 6; continue; }
    if (!p.y) p.y = p.src === 'f' ? G.surfY(SW * 0.15) - 30 : G.surfY(SW * 0.24) - 6;
    p.y -= dt * 26; p.x += p.vx * dt; p.r += dt * 4;
  }
  E.smoke = E.smoke.filter(p => p.age < p.life);
}

/* ═════════════ 조작 연결 ═════════════ */
const guard = fn => (...a) => { if (!app.locked) fn(...a); };
function setPaused(p) {
  app.paused = p;
  $('#btnPlay .ic').textContent = p ? '▶' : '⏸';
  $('#playLbl').textContent = p ? '재생' : '일시정지';
  $('#btnPlay').setAttribute('aria-pressed', p);
  humSync(); mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); }));
function setQuality(q) {
  app.quality = q;
  $('#qualityLbl').textContent = app.quality === 'high' ? '품질 높음' : '품질 낮음';
  $('#btnQuality .ic').textContent = app.quality === 'high' ? '✨' : '⚡';
  $('#btnQuality').setAttribute('aria-pressed', app.quality === 'low');
  resize(); mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  if (app.mode === 'cup') cupSetup(); else earthInit();
  sound.reset();
}));
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', guard(() => setMode(t.dataset.mode))));
function setMode(m, quiet = false) {
  if (m === app.mode) { if (quiet) return; sound.soft(); toast(m === 'cup' ? '지금 ① 복사 평형 실험을 하고 있어요' : '지금 ② 지구의 복사 평형을 보고 있어요', 1400); return; }
  app.mode = m;
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.mode === m));
  document.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== m; });
  renderModeUI(); lastTag = ''; renderBars(); humSync();
  if (m === 'earth') renderEqTable();
  if (!quiet) sound.ding();
  renderMissions(); mark();
}
// ①
let lastD = C.d;
el.dist.addEventListener('input', guard(() => {
  if (C.phase !== 'ready') return;
  C.d = +el.dist.value; paintRange(el.dist);
  if (C.d !== lastD) { sound.tick((C.d - 20) / 30); lastD = C.d; }
  renderCupUI(); mark();
}));
const setColor = c => { if (C.phase !== 'ready' || C.color === c) return; C.color = c; sound.soft(); renderCupUI(); mark(); };
el.btnBlack.addEventListener('click', guard(() => setColor('black')));
el.btnWhite.addEventListener('click', guard(() => setColor('white')));
el.btnMeasure.addEventListener('click', guard(() => {
  if (C.phase === 'ready') cupStart();
  else if (C.phase === 'run') { cupSetup(); sfx.switchOff(); toast('측정을 그만두었어요. 다시 [측정 시작]을 누르세요.'); }
  else { cupSetup(); sound.whoosh(); }
}));
el.btnHeater.addEventListener('click', guard(toggleHeater));
el.btnFast.addEventListener('click', guard(() => { C.fast = !C.fast; sound.click(); renderCupUI(); mark(); }));
// ②
el.btnAtmOn.addEventListener('click', guard(() => setAtm(true)));
el.btnAtmOff.addEventListener('click', guard(() => setAtm(false)));
el.ghg.addEventListener('input', guard(() => {
  if (setGhg(+el.ghg.value)) sound.tick(E.ghgPct / 200);
}));
el.btnFossil.addEventListener('click', guard(fossil));
el.btnDetail.addEventListener('click', guard(() => { E.detail = !E.detail; sound.soft(); renderEarthUI(); mark(); }));
el.btnFlow.addEventListener('click', guard(() => { E.flowing = !E.flowing; sound.click(); renderEarthUI(); mark(); }));
$('#btnEarthInit').addEventListener('click', guard(() => { earthInit(); sound.reset(); }));
// 키보드: 스페이스바 = 일시정지/재생
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || app.locked) return;
  const t = e.target; if (t && /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t.tagName)) return;
  e.preventDefault(); setPaused(!app.paused); sound.click();
});

/* ═════════════ 잠금 (웹앱 제출 후) ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); closeMissions(); closeRestart(); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { app.wasPaused = app.paused; setPaused(true); }
  else setPaused(app.wasPaused);
  flush();
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 주 루프 ═════════════ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (SW < 20) resize();
  const run = !app.paused && !app.locked;
  // 장면 애니메이션(이징)
  C.hx += (C.d - C.hx) * (1 - Math.exp(-dt * 9));
  C.glow += ((C.heaterOn ? 1 : 0) - C.glow) * (1 - Math.exp(-dt * 6));
  E.atmFade += ((E.atm ? 1 : 0) - E.atmFade) * (1 - Math.exp(-dt * 5));
  E.ghgShown += (E.ghgPct / 20 - E.ghgShown) * (1 - Math.exp(-dt * 8));
  if (run) {
    if (app.mode === 'cup') updateCup(dt);
    else { updateEarth(dt); updateSmoke(dt); }
  }
  if (app.mode === 'cup') { drawCupScene(run ? now : frozen); drawCupGraph(); }
  else { drawEarthScene(run ? now : frozen); drawEarthGraph(); }
  if (run) frozen = now;
  renderBars();
  requestAnimationFrame(frame);
}
let frozen = performance.now();

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: 'cup', name: '① 복사 평형 실험' },
  { tab: 'earth', name: '② 지구의 복사 평형' },
];
const TABNUM = { cup: '①', earth: '②' };
const isStd = r => r.d === 30 && r.color === 'black';
const MISSIONS = [
  { id: 'start', label: '측정시작', tab: 'cup', text: '[측정 시작]을 눌러 2분마다 컵 속 온도 기록하기', ok: () => C.rec.length >= 2 || C.runs.length > 0 },
  { id: 'eq', label: '평형보기', tab: 'cup', text: '흡수·방출 막대로 \'복사 평형\'이 되는 순간 확인하기', ok: () => C.eqReached },
  { id: 'run20', label: '20분', tab: 'cup', text: '30 cm·검은색 컵으로 20분 측정을 끝까지 하기', ok: () => C.runs.some(isStd) },
  { id: 'heatOff', label: '끄기', tab: 'cup', text: '복사 평형이 된 뒤 가열 장치를 꺼 보기', ok: () => C.offAfterEq },
  { id: 'compare', label: '조건비교', tab: 'cup', text: '거리나 컵 색을 바꿔 20분 측정 한 번 더 하기', ok: () => C.runs.some(r => !isStd(r)) },
  { id: 'noAtm', label: '대기없음', tab: 'earth', text: '[대기 없음]으로 바꾸고 복사 평형이 될 때까지 기다리기', ok: () => !E.atm && E.eq },
  { id: 'detail', label: '자세히', tab: 'earth', text: '대기 있음에서 [자세히 보기]로 대기가 되돌려 보내는 에너지 보기', ok: () => E.atm && E.detail },
  { id: 'fossil', label: '화석연료', tab: 'earth', text: '[화석 연료 사용]을 눌러 온실 기체 늘리기', ok: () => E.fossilClicks > 0 },
  { id: 'newEq', label: '새평형', tab: 'earth', text: '온실 기체가 늘어난 뒤 새로운 복사 평형까지 기다리기', ok: () => E.atm && E.ghgPct > 100 && E.eq },
];
/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js) */
// 기다려야 하는 단계: 일시정지 중이면 재생 단추부터
const waitFor = (target, text) => (app.paused
  ? { target: '#btnPlay', text: '지금 일시정지 중이에요. <b>재생</b>을 눌러 시간을 흐르게 해요.' }
  : { target, action: 'look', text });
const cupGo = text => ({ target: '#btnMeasure', text });
const HINTS = {
  start: () => (C.phase === 'run'
    ? waitFor('#tableCard', '초시계가 흐르면 2분마다 <b>기록 표</b>에 온도가 채워져요. 지켜봐요.')
    : cupGo('<b>[측정 시작]</b>을 눌러 가열 장치를 켜요.')),
  eq: () => {
    if (C.phase !== 'run') return cupGo(C.phase === 'done' ? '<b>[다시 측정]</b>을 누른 뒤 <b>[측정 시작]</b>으로 다시 재 봐요.' : '<b>[측정 시작]</b>을 누르고 흡수·방출 막대를 지켜봐요.');
    if (!C.heaterOn) return { target: '#btnHeater', text: '가열 장치가 꺼져 있어요. <b>[가열 장치 켜기]</b>를 눌러요.' };
    return waitFor('#barsCard', '노란 <b>흡수</b> 막대와 빨간 <b>방출</b> 막대의 길이를 비교하며 기다려요. (⏩ 빨리 감기를 써도 돼요)');
  },
  run20: () => {
    if (C.phase === 'ready') {
      if (C.d !== 30) return { target: '#dist', action: 'slide', text: '거리 슬라이더를 <b>30 cm</b>에 맞춰요.' };
      if (C.color !== 'black') return { target: '#btnBlack', text: '컵 색을 <b>검은색</b>으로 골라요.' };
      return cupGo('<b>[측정 시작]</b>을 눌러요.');
    }
    if (C.phase === 'done') return cupGo('<b>[다시 측정]</b>을 눌러 30 cm·검은색으로 다시 준비해요.');
    if (!isStd(C)) return cupGo('지금은 다른 조건이에요. <b>[측정 그만두기]</b> 뒤 30 cm·검은색으로 다시 시작해요.');
    return waitFor('#graphCard', '20분이 될 때까지 그래프를 지켜봐요. (⏩ 빨리 감기를 써도 돼요)');
  },
  heatOff: () => {
    if (C.phase !== 'ready' && C.eqReached && C.heaterOn) return { target: '#btnHeater', text: '\'복사 평형\'을 봤어요. <b>[가열 장치 끄기]</b>를 눌러 컵 온도가 어떻게 되는지 봐요. (측정이 끝난 뒤에 눌러도 돼요)' };
    if (C.phase === 'run' && !C.heaterOn) return { target: '#btnHeater', text: '<b>[가열 장치 켜기]</b>로 다시 켜고 복사 평형이 될 때까지 기다려요.' };
    if (C.phase === 'run') return waitFor('#barsCard', '\'복사 평형\' 꼬리표가 뜰 때까지 기다렸다가 가열 장치를 꺼 봐요.');
    return cupGo(C.phase === 'done' ? '<b>[다시 측정]</b>을 누른 뒤 다시 시작해요. 이번엔 복사 평형이 되면 가열 장치를 꺼 봐요.' : '<b>[측정 시작]</b>을 눌러요. 복사 평형이 되면 가열 장치를 꺼 볼 거예요.');
  },
  compare: () => {
    if (C.phase === 'ready') {
      if (isStd(C)) return { target: '#dist', action: 'slide', text: '거리 슬라이더를 옮기거나 컵 색 단추를 눌러 <b>조건을 바꿔요</b>.' };
      return cupGo('바꾼 조건으로 <b>[측정 시작]</b>을 눌러요.');
    }
    if (C.phase === 'done') return cupGo('<b>[다시 측정]</b>을 눌러 거리나 컵 색을 바꿀 준비를 해요.');
    if (isStd(C)) return waitFor('#graphCard', '이번 측정이 끝나면 거리나 컵 색을 바꿔 한 번 더 재요.');
    return waitFor('#graphCard', '20분이 될 때까지 지켜보고 흐린 선(지난 실험)과 비교해요.');
  },
  noAtm: () => (E.atm ? { target: '#btnAtmOff', text: '<b>[대기 없음]</b>을 눌러요.' }
    : !E.flowing ? { target: '#btnFlow', text: '<b>[시간 흐르기]</b>를 눌러 기온이 바뀌게 해요.' }
      : waitFor('#barsCard', '두 막대가 같아져 \'복사 평형\'이 뜰 때까지 기다려요.')),
  detail: () => (!E.atm ? { target: '#btnAtmOn', text: '먼저 <b>[대기 있음]</b>을 눌러요.' }
    : { target: '#btnDetail', text: '<b>[자세히 보기]</b>를 눌러 지표면과 대기 사이의 화살표를 봐요.' }),
  fossil: () => (!E.atm ? { target: '#btnAtmOn', text: '먼저 <b>[대기 있음]</b>을 눌러요.' }
    : { target: '#btnFossil', text: '<b>[화석 연료 사용]</b>을 눌러 온실 기체를 늘려요.' }),
  newEq: () => (!E.atm ? { target: '#btnAtmOn', text: '먼저 <b>[대기 있음]</b>을 눌러요.' }
    : E.ghgPct <= 100 ? { target: '#btnFossil', text: '<b>[화석 연료 사용]</b>으로 온실 기체를 100 %보다 늘려요.' }
      : !E.flowing ? { target: '#btnFlow', text: '<b>[시간 흐르기]</b>를 눌러 기온이 바뀌게 해요.' }
        : waitFor('#barsCard', '방출 막대와 기온 변화를 보며 \'복사 평형\'이 다시 뜰 때까지 기다려요.')),
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '', guide = null;
function progressExtra() {
  const std = C.runs.filter(isStd).pop();
  return {
    cup20min: std ? r1(std.temps[10]).toFixed(1) : '',
    cupRunsDone: C.runs.length,
    earthTempC: r1(E.T),
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
function checkMissions(quiet = false) {
  if (app.locked) return;
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    const changedDone = !missionKey || missionKey.split('|')[0] !== key.split('|')[0];
    missionKey = key;
    const steps = {}, labels = {};
    MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
    SimBridge.progress(steps, labels, progressExtra());
    if (changedDone) renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 2개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tab').forEach(b => {
    const g = GROUPS.find(x => x.tab === b.dataset.mode), d = g && groupDone(g);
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
  guide && guide.refresh();
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b) return;
  closeMissions(); if (!app.locked) setMode(b.dataset.tab);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMissions(); closeRestart(); } });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-2-1-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return {
    mode: app.mode, quality: app.quality, missions: [...MDONE],
    cup: {
      d: C.d, color: C.color, phase: C.phase, heaterOn: C.heaterOn, fast: C.fast, t: C.t, T: C.T, rec: C.rec,
      eqShown: C.eqShown, eqReached: C.eqReached, offAfterEq: C.offAfterEq, cooling: C.cooling, runs: C.runs,
    },
    earth: {
      atm: E.atm, ghgPct: E.ghgPct, fossilExtra: E.fossilExtra, fossilClicks: E.fossilClicks, T: E.T,
      flowing: E.flowing, detail: E.detail, eqLog: E.eqLog.map(({ key, atm, g, T }) => ({ key, atm, g, T })),
    },
  };
}
const num = (v, lo, hi, dflt) => (Number.isFinite(v) ? clamp(v, lo, hi) : dflt);
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions) {
      const c = d.cup || {}, e = d.earth || {};
      const dd = num(c.d, 20, 50, 30);
      Object.assign(C, {
        d: Math.round(dd / 5) * 5, color: c.color === 'white' ? 'white' : 'black',
        phase: ['ready', 'run', 'done'].includes(c.phase) ? c.phase : 'ready',
        heaterOn: !!c.heaterOn, fast: !!c.fast, t: num(c.t, 0, 1e4, 0), T: num(c.T, -50, 100, T0),
        rec: Array.isArray(c.rec) ? c.rec.filter(Number.isFinite).slice(0, 11) : [],
        eqShown: !!c.eqShown, eqReached: !!c.eqReached, offAfterEq: !!c.offAfterEq, cooling: c.phase === 'done' && !!c.cooling,
        runs: Array.isArray(c.runs) ? c.runs.filter(r => r && Array.isArray(r.temps) && r.temps.length === 11).slice(-6) : [],
      });
      if (C.phase === 'ready') Object.assign(C, { heaterOn: false, t: 0, T: T0, rec: [] });
      C.hx = C.d; el.dist.value = C.d; lastD = C.d;
      Object.assign(E, {
        atm: e.atm !== false, ghgPct: Math.round(num(e.ghgPct, 0, 200, 100) / 10) * 10,
        fossilExtra: num(e.fossilExtra, 0, 200, 0), fossilClicks: num(e.fossilClicks, 0, 1e6, 0),
        T: num(e.T, -40, 40, 15), flowing: e.flowing !== false, detail: !!e.detail,
        eqLog: Array.isArray(e.eqLog) ? e.eqLog.filter(x => x && typeof x.key === 'string').slice(-6) : E.eqLog,
      });
      E.atmFade = E.atm ? 1 : 0; E.ghgShown = E.ghgPct / 20; E.lastHalf = Math.round(E.T * 2);
      E.eq = Math.abs(E_ABS - earthOut(E.T)) <= 0.5;
      E.hist = []; E.marks = []; E.t = 0;
      paintRange(el.dist); renderCupTable(); renderRunList(); renderCupUI(); renderEarthUI(); renderEqTable();
    }
    return d;
  } catch (err) { console.warn('저장된 기록 복원 실패', err); save.clear(); return null; }
}
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  // 실험 조작·기록만 지우고 미션 완료 기록은 남김
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, mode: app.mode, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });

/* ═════════════ 시작 ═════════════ */
buildCupTable(); renderCupTable(); renderRunList(); renderCupUI();
earthInit(); renderEqTable();
paintRange(el.dist); renderModeUI(); renderBars();
const restored = restoreSaved();
if (restored && restored.mode === 'earth') setMode('earth', true);
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => app.mode,
  tabButton: t => document.querySelector(`.tab[data-mode="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
resize(); checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 검산용 (모형 함수와 현재 상태만)
window.__sim = { C, E, app, dTeq, absorbOf, emitOf, TeqOf, Sof, epsOf, earthOut, bridgeState, missions: MDONE, guide };
