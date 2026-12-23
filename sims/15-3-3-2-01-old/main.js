// 15-3-3-2-01-old 중력이 일을 하면 에너지가 생겨 (운동 에너지)
import { sound } from '../../lib/sound.js';
import { clamp, lerp, ease, toast, FpsMonitor } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';

const UNIT = '15-3-3-2-01-old';
const G = 9.8;                     // 교과서: 중력이 한 일 = 9.8 × 질량 × 낙하한 거리
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const isLocked = () => document.documentElement.classList.contains('sim-locked');
const r1 = v => Math.round(v * 10 + 1e-9) / 10;
const r2 = v => Math.round(v * 100 + 1e-9) / 100;
const f1 = v => r1(v).toFixed(1);
const f2 = v => r2(v).toFixed(2);
const fJ = v => {   // 학생 값 표시용 (불필요한 0 없이, 최대 소수 넷째 자리)
  const s = (Math.round(v * 10000) / 10000).toString();
  return s;
};

window.SimBridge && SimBridge.init(UNIT);

// ── 공통 상태 ───────────────────────────────────────────
const S = { tab: 'cart', paused: false, quality: 'high' };
let needPush = true;
const push = () => { needPush = true; };
const dirty = { cart: true, graph: true, fall: true, bars: true };

// ════════════════════════════════════════════════════════
//  실험 1 — 수레와 나무 도막
// ════════════════════════════════════════════════════════
// 세계 좌표(cm): 나무 도막 앞 모서리의 처음 위치 = 0, 오른쪽이 +
const CART_L = 22;         // 수레 길이
const BLOCK_W = 12;        // 나무 도막 길이
const BLOCK_H = 9;
const CF0 = -74;           // 수레 앞 끝 처음 위치
const METER_X = -40;       // 속력 측정기 위치
const CONTACT = -BLOCK_W;  // 수레 앞 끝이 나무 도막에 닿는 위치
const SLOW1 = 4;           // 화면 속도 = 실제의 1/4
const PUSH_T = 0.45;       // 손이 미는 시간(화면 s)
const MASS_COL = { 300: '#2f6fdb', 600: '#1a8f5a', 900: '#e07b00' };

const C = {
  mass: 300, speed: 1,
  phase: 'idle',           // idle | push | roll | slide | stopped | return
  t: 0, cf: CF0, disp: 0, handX: CF0 - CART_L,
  meter: null, meterFlash: 0, beam: 0,
  live: null,              // 미끄러지는 동안 이동 거리
  lastDist: null,
  table: {}, lastKey: null, pushes: 0,
  graphX: 'speed', graphXUsed: ['speed'], showF: false,
  ret: null, pendingPush: false, hl: 0, discAnim: 1,
  slideT: 0, slideA: 0,
};
let engineSnd = null;
const vsOf = v => v * 100 / SLOW1;                 // 화면 속 cm/s
const distOf = (m, v) => 4 * (m / 300) * v * v;     // = ½mv² ÷ 3.75 N × 100
const cartEk = () => 0.5 * (C.mass / 1000) * C.speed * C.speed;

function stopEngine() { if (engineSnd) { engineSnd.stop(); engineSnd = null; } }

function cartStartPush() {
  C.phase = 'push'; C.t = 0; C.cf = CF0; C.disp = 0; C.meter = null; C.live = null;
  C.pushes++; push();
  sound.whoosh();
  stopEngine();
  engineSnd = sound.engine(C.speed / 3);
  if (S.paused) setPaused(false);
  dirty.cart = true;
}
function cartReturn(thenPush = false) {
  stopEngine();
  const atStart = Math.abs(C.cf - CF0) < 0.01 && C.disp < 0.01;
  C.pendingPush = thenPush;
  if (atStart && (C.phase === 'idle' || C.phase === 'return')) {
    C.phase = 'idle'; C.ret = null;
    if (thenPush) cartStartPush();
    return;
  }
  C.ret = { cf: C.cf, disp: C.disp, hand: C.handX };
  C.phase = 'return'; C.t = 0; C.live = null;
  dirty.cart = true;
}
function cartPush() {
  if (isLocked()) return;
  if (C.phase === 'idle') cartStartPush();
  else cartReturn(true);
  if (S.paused) setPaused(false);
}

function cartFinish() {
  const d = r1(distOf(C.mass, C.speed));
  C.disp = d; C.cf = CONTACT + d;
  C.phase = 'stopped'; C.live = d; C.lastDist = d;
  const key = `${C.mass}-${C.speed}`;
  C.table[key] = d; C.lastKey = key;
  stopEngine();
  sound.arrive();
  renderCartTable(true);
  dirty.graph = true; push();
}

function updateCart(dt) {
  const vs = vsOf(C.speed);
  if (C.hl > 0) { C.hl = Math.max(0, C.hl - dt); dirty.cart = true; }
  if (C.meterFlash > 0) { C.meterFlash = Math.max(0, C.meterFlash - dt); dirty.cart = true; }
  if (C.beam > 0) C.beam = Math.max(0, C.beam - dt);
  if (C.discAnim < 1) { C.discAnim = Math.min(1, C.discAnim + dt * 3); dirty.cart = true; }
  switch (C.phase) {
    case 'push': {
      C.t += dt;
      const dp = vs * PUSH_T / 2;
      const k = Math.min(1, C.t / PUSH_T);
      C.cf = CF0 + dp * k * k;
      C.handX = C.cf - CART_L;
      if (C.t >= PUSH_T) { C.phase = 'roll'; C.t = 0; }
      dirty.cart = true; break;
    }
    case 'roll': {
      const prev = C.cf;
      C.cf += vs * dt;
      if (prev < METER_X && C.cf >= METER_X) {
        C.meter = C.speed; C.meterFlash = 0.6; C.beam = 0.25; sound.beep(1900);
      }
      if (C.cf >= CONTACT) {
        const over = C.cf - CONTACT;
        C.cf = CONTACT; C.phase = 'slide';
        const d = distOf(C.mass, C.speed);
        C.slideA = vs * vs / (2 * d);
        C.slideT = over / vs;
        sound.thud((C.mass - 300) / 600);
        sound.swish(Math.min(2.5, 2 * d / vs));
      }
      dirty.cart = true; break;
    }
    case 'slide': {
      C.slideT += dt;
      const d = distOf(C.mass, C.speed), T = vs / C.slideA;
      if (C.slideT >= T) { cartFinish(); break; }
      const s = vs * C.slideT - 0.5 * C.slideA * C.slideT * C.slideT;
      C.disp = Math.min(d, s); C.cf = CONTACT + C.disp; C.live = C.disp;
      if (engineSnd) engineSnd.set(C.speed / 3 * (1 - C.slideT / T));
      dirty.cart = true; break;
    }
    case 'return': {
      C.t += dt;
      const k = ease.inOutCubic(Math.min(1, C.t / 0.7));
      C.cf = lerp(C.ret.cf, CF0, k); C.disp = lerp(C.ret.disp, 0, k);
      C.handX = lerp(C.ret.hand, CF0 - CART_L, k);
      if (C.t >= 0.7) {
        C.phase = 'idle'; C.cf = CF0; C.disp = 0; C.handX = CF0 - CART_L; C.ret = null; C.meter = null;
        if (C.pendingPush) { C.pendingPush = false; cartStartPush(); }
      }
      dirty.cart = true; break;
    }
  }
  // 손: 밀고 난 뒤에는 조금 물러남
  if (C.phase === 'roll' || C.phase === 'slide' || C.phase === 'stopped') {
    const target = CF0 - CART_L + vsOf(C.speed) * PUSH_T / 2 - 6;
    const nx = C.handX + (target - C.handX) * Math.min(1, dt * 6);
    if (Math.abs(nx - C.handX) > 0.01) { C.handX = nx; dirty.cart = true; }
  }
}

function setCartMass(m) {
  if (isLocked()) return;
  sound.click();
  const same = m === C.mass;
  if (!same) { C.mass = m; C.discAnim = 0; if (C.phase !== 'idle') cartReturn(); }
  C.hl = 0.8; dirty.cart = true;
  updateSegs(); updateFormula(); renderCartTable(false); push();
}
function setCartSpeed(v) {
  if (isLocked()) return;
  sound.tick(v / 3);
  const same = v === C.speed;
  if (!same) { C.speed = v; if (C.phase !== 'idle') cartReturn(); }
  C.hl = 0.8; dirty.cart = true;
  updateSegs(); updateFormula(); renderCartTable(false); push();
}
function setGraphX(x) {
  if (isLocked()) return;
  sound.tick(x === 'mass' ? 0.2 : x === 'speed' ? 0.5 : 0.8);
  C.graphX = x;
  if (!C.graphXUsed.includes(x)) C.graphXUsed.push(x);
  pulse($('#cartGraphPanel'));
  updateSegs(); dirty.graph = true; push();
}
function updateFormula() {
  const el = $('#cartFormula');
  el.parentElement.classList.toggle('on', C.showF);
  if (C.showF) {
    el.innerHTML = `수레의 운동 에너지 = ½ × ${(C.mass / 1000).toFixed(1)} kg × (${C.speed} m/s)² = <b>${f2(cartEk())} J</b>`;
  } else {
    el.textContent = '버튼을 켜면 지금 고른 수레의 운동 에너지를 식으로 볼 수 있어요.';
  }
}

// 결과 표
function renderCartTable(flashNew) {
  const tb = $('#cartTable tbody');
  let html = '';
  for (const m of [300, 600, 900]) {
    html += `<tr class="m${m}"><th scope="row">${m} g</th>`;
    for (const v of [1, 2, 3]) {
      const key = `${m}-${v}`, val = C.table[key];
      const cls = [];
      if (v === 1 || m === 300) cls.push('tb');
      if (m === C.mass && v === C.speed) cls.push('cur');
      if (flashNew && key === C.lastKey) cls.push('flash');
      let inner;
      if (val == null) inner = '<div class="val empty">–</div>';
      else {
        const tags = [];
        const left = C.table[`${m}-1`], up = C.table[`300-${v}`];
        if (v > 1 && left != null) tags.push(`<span class="tr">←×${trimNum(val / left)}</span>`);
        if (m > 300 && up != null) tags.push(`<span class="td">↑×${trimNum(val / up)}</span>`);
        inner = `<div class="val">${f1(val)}</div>` + (tags.length ? `<div class="tags">${tags.join('')}</div>` : '');
      }
      html += `<td class="${cls.join(' ')}" aria-label="${m} g, ${v} m/s: ${val == null ? '아직 안 잼' : f1(val) + ' cm'}">${inner}</td>`;
    }
    html += '</tr>';
  }
  tb.innerHTML = html;
}
const trimNum = x => { const r = Math.round(x * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };

// ── 실험 1 그리기 ───────────────────────────────────────
const cvCart = $('#cvCart'), cxCart = cvCart.getContext('2d');
function fit(cv) {
  const r = cv.getBoundingClientRect();
  const dpr = S.quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return { W: r.width, H: r.height, dpr };
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function arrow(ctx, x1, y1, x2, y2, color, w = 3, head = 10) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 2) return;
  const hh = Math.min(head, L * 0.6);
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * hh * 0.8, y2 - Math.sin(a) * hh * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.42) * hh, y2 - Math.sin(a - 0.42) * hh);
  ctx.lineTo(x2 - Math.cos(a + 0.42) * hh, y2 - Math.sin(a + 0.42) * hh);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function dimArrow(ctx, x1, y1, x2, y2, color, w = 1.6) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), h = Math.min(7, L / 2.5);
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  for (const [px, py, s] of [[x1, y1, 1], [x2, y2, -1]]) {
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.lineTo(px + s * Math.cos(a - 0.45) * h, py + s * Math.sin(a - 0.45) * h);
    ctx.lineTo(px + s * Math.cos(a + 0.45) * h, py + s * Math.sin(a + 0.45) * h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function pill(ctx, text, x, y, { color = '#1d2433', bg = 'rgba(255,255,255,.92)', border = null, align = 'center', size = 13, weight = 700, W = Infinity } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px Pretendard, "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`;
  const tw = ctx.measureText(text).width, ph = size + 8, pw = tw + 12;
  let left = align === 'center' ? x - pw / 2 : align === 'left' ? x : x - pw;
  left = clamp(left, 3, W - pw - 3);
  ctx.fillStyle = bg; rr(ctx, left, y - ph / 2, pw, ph, ph / 2); ctx.fill();
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, left + 6, y + 0.5);
  ctx.restore();
  return { left, right: left + pw, top: y - ph / 2, bottom: y + ph / 2 };
}
function fitText(ctx, text, x, y, maxW, size) {
  let sz = size;
  ctx.font = FONT(800, sz);
  while (sz > 9 && ctx.measureText(text).width > maxW) { sz -= 0.5; ctx.font = FONT(800, sz); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
const FONT = (w, s) => `${w} ${s}px Pretendard, "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`;

function cartGeom(W, H) {
  const xmin = -103, xmax = 121;
  const ppc = W / (xmax - xmin);
  const trackY = Math.round(clamp(H * 0.62, 150, H - 110));
  const X = cm => (cm - xmin) * ppc;
  const Y = cm => trackY - cm * ppc;
  const rulerTop = trackY + 12, rulerH = clamp(ppc * 7, 22, 34);
  const front = rulerTop + rulerH + 46;
  let zh = Math.min(clamp(W * 0.3, 160, 300) * 0.56, trackY - 14 * ppc - 44);
  zh = Math.max(70, zh);
  const zw = zh / 0.56;
  return { W, H, ppc, trackY, X, Y, rulerTop, rulerH, front, zoom: { x: W - zw - 10, y: 10, w: zw, h: zh, k: 3 } };
}

function drawCartWorld(ctx, g, zoom) {
  const { W, H, X, Y, ppc, trackY, rulerTop, rulerH, front } = g;
  const hi = S.quality === 'high';
  // 벽
  let gr = ctx.createLinearGradient(0, 0, 0, trackY);
  gr.addColorStop(0, '#dfe7f2'); gr.addColorStop(1, '#f1f5fa');
  ctx.fillStyle = gr; ctx.fillRect(-W, -H, W * 3, trackY - 6 + H);
  // 책상 윗면
  gr = ctx.createLinearGradient(0, trackY - 6, 0, front);
  gr.addColorStop(0, '#c9a37b'); gr.addColorStop(0.2, '#dab68e'); gr.addColorStop(1, '#cfa476');
  ctx.fillStyle = gr; ctx.fillRect(-W, trackY - 6, W * 3, front - trackY + 6);
  if (hi && !zoom) {
    ctx.save(); ctx.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      const y = trackY + 2 + ((Math.sin(i * 91.7) + 1) / 2) * (front - trackY - 6);
      ctx.strokeStyle = `rgba(120,78,40,${0.05 + ((Math.sin(i * 13.3) + 1) / 2) * 0.07})`;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x / 80 + i) * 1.8);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-W, trackY - 6, W * 3, 1.5);
  // 책상 앞면
  gr = ctx.createLinearGradient(0, front, 0, H);
  gr.addColorStop(0, '#9a6a3e'); gr.addColorStop(1, '#6d4524');
  ctx.fillStyle = gr; ctx.fillRect(-W, front, W * 3, H * 2);

  // 쇠자 0~110 cm
  const x0 = X(-3), x1 = X(118.5);
  ctx.save();
  if (hi && !zoom) { ctx.shadowColor = 'rgba(60,40,20,.3)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; }
  gr = ctx.createLinearGradient(0, rulerTop, 0, rulerTop + rulerH);
  gr.addColorStop(0, '#f4f6f9'); gr.addColorStop(0.5, '#dfe4ea'); gr.addColorStop(1, '#c3cad3');
  ctx.fillStyle = gr; rr(ctx, x0, rulerTop, x1 - x0, rulerH, 3); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#8b949f'; ctx.lineWidth = zoom ? 0.5 : 1; rr(ctx, x0, rulerTop, x1 - x0, rulerH, 3); ctx.stroke();
  ctx.strokeStyle = '#2b3340';
  for (let c = 0; c <= 110; c++) {
    const L = c % 10 === 0 ? 0.5 : c % 5 === 0 ? 0.36 : 0.22;
    ctx.lineWidth = zoom ? 0.45 : (c % 10 === 0 ? 1.2 : 0.8);
    const x = X(c);
    ctx.beginPath(); ctx.moveTo(x, rulerTop); ctx.lineTo(x, rulerTop + rulerH * L); ctx.stroke();
  }
  ctx.fillStyle = '#1f2632';
  ctx.font = FONT(700, clamp(rulerH * 0.4, 10, 13)); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  for (let c = 0; c <= 110; c += 10) ctx.fillText(String(c), X(c), rulerTop + rulerH - 1.5);
  ctx.textAlign = 'left'; ctx.font = FONT(600, clamp(rulerH * 0.36, 10, 12));
  ctx.fillText('(cm)', X(112.2), rulerTop + rulerH - 1.5);

  // 속력 측정기 스탠드 (수레 뒤쪽)
  const rodX = X(METER_X - 13);
  ctx.fillStyle = '#7c8594';
  rr(ctx, rodX - 9 * ppc / 3.9, trackY - 9, 18 * ppc / 3.9 + 4, 5, 2); ctx.fill();
  gr = ctx.createLinearGradient(rodX - 3, 0, rodX + 3, 0);
  gr.addColorStop(0, '#a9b1bd'); gr.addColorStop(0.5, '#e8ecf1'); gr.addColorStop(1, '#8e97a4');
  ctx.fillStyle = gr; ctx.fillRect(rodX - 2.5, Y(40), 5, trackY - 6 - Y(40));
  ctx.fillStyle = '#9aa3af'; ctx.fillRect(rodX - 2, Y(36.6), X(METER_X) - rodX + 2, 4);
  ctx.fillStyle = '#5d6673'; rr(ctx, rodX - 5, Y(37.4), 10, 8, 2); ctx.fill();
  ctx.fillStyle = '#9aa3af'; ctx.fillRect(X(METER_X) - 1.5, Y(36.6), 3, Y(31) - Y(36.6));
  // 측정기 상자
  const mx = X(METER_X - 9), mw = 18 * ppc, my = Y(31), mh = 10 * ppc;
  ctx.save();
  if (hi && !zoom) { ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; }
  ctx.fillStyle = '#252a33'; rr(ctx, mx, my, mw, mh, 5); ctx.fill();
  ctx.restore();
  const sx = mx + mw * 0.09, sw = mw * 0.82, sy = my + mh * 0.18, sh = mh * 0.55;
  ctx.fillStyle = C.meterFlash > 0 ? '#264d2c' : '#1a2b1d'; rr(ctx, sx, sy, sw, sh, 3); ctx.fill();
  ctx.fillStyle = C.meter != null ? '#7dff9a' : '#4f7a58';
  fitText(ctx, C.meter != null ? `${C.meter.toFixed(1)} m/s` : '-.- m/s', sx + sw / 2, sy + sh / 2 + 1, sw - 6, clamp(sh * 0.62, 11, 17));
  ctx.fillStyle = '#e5533d'; ctx.beginPath(); ctx.arc(X(METER_X), my + mh - 2, 2.4, 0, Math.PI * 2); ctx.fill();
  // 감지 빛줄기
  ctx.save();
  ctx.strokeStyle = C.beam > 0 ? 'rgba(255,70,50,.85)' : 'rgba(229,83,61,.28)';
  ctx.lineWidth = C.beam > 0 ? 2 : 1; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(X(METER_X), my + mh); ctx.lineTo(X(METER_X), trackY - 2); ctx.stroke();
  ctx.restore();
  if (!zoom) {
    ctx.fillStyle = '#3c4658'; ctx.font = FONT(700, 12); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('속력 측정기', mx + mw + 6, my + mh / 2);
  }

  // 나무 도막
  const bx = X(C.disp - BLOCK_W), bw = BLOCK_W * ppc, by = Y(BLOCK_H), bh = BLOCK_H * ppc;
  ctx.save();
  if (hi && !zoom) { ctx.shadowColor = 'rgba(70,40,10,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; }
  gr = ctx.createLinearGradient(0, by, 0, by + bh);
  gr.addColorStop(0, '#e3b779'); gr.addColorStop(1, '#b9844a');
  ctx.fillStyle = gr; rr(ctx, bx, by, bw, bh, 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1; rr(ctx, bx, by, bw, bh, 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,70,25,.35)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(bx + 2, by + bh * i / 4);
    ctx.bezierCurveTo(bx + bw * 0.3, by + bh * i / 4 - 2, bx + bw * 0.7, by + bh * i / 4 + 2, bx + bw - 2, by + bh * i / 4);
    ctx.stroke();
  }

  // 수레
  drawCart(ctx, g, zoom);
}

function drawCart(ctx, g, zoom) {
  const { X, Y, ppc } = g;
  const hi = S.quality === 'high';
  const rear = X(C.cf - CART_L), len = CART_L * ppc;
  const bodyTop = Y(8), bodyBot = Y(2.6);
  // 원판 추
  const n = C.mass / 300 - 1;
  for (let i = 0; i < n; i++) {
    const drop = i === n - 1 ? (1 - ease.outCubic(C.discAnim)) * 6 * ppc : 0;
    const dy = Y(8 + 1.9 * (i + 1)) - drop;
    const dx = rear + len * 0.16, dw = len * 0.68, dh = 1.9 * ppc;
    const gr = ctx.createLinearGradient(0, dy, 0, dy + dh);
    gr.addColorStop(0, '#d9dde3'); gr.addColorStop(0.5, '#9aa2ad'); gr.addColorStop(1, '#6f7783');
    ctx.fillStyle = gr; rr(ctx, dx, dy, dw, dh - 0.6, dh / 2.2); ctx.fill();
    ctx.strokeStyle = '#59606b'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  // 몸체
  ctx.save();
  if (hi && !zoom) { ctx.shadowColor = 'rgba(20,40,90,.35)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3; }
  const gr = ctx.createLinearGradient(0, bodyTop, 0, bodyBot);
  gr.addColorStop(0, '#5a8ff0'); gr.addColorStop(1, '#2554b8');
  ctx.fillStyle = gr; rr(ctx, rear, bodyTop, len, bodyBot - bodyTop, 4); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#1c3f8c'; ctx.lineWidth = 1; rr(ctx, rear, bodyTop, len, bodyBot - bodyTop, 4); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(rear + 4, bodyTop + 2, len - 8, 2);
  // 범퍼
  ctx.fillStyle = '#1c2a44'; rr(ctx, rear + len - 3, bodyTop + 3, 4, bodyBot - bodyTop - 6, 1.5); ctx.fill();
  // 바퀴
  const rot = (C.cf / 2) % (Math.PI * 2);
  for (const wx of [rear + 4.2 * ppc, rear + len - 4.2 * ppc]) {
    const wy = Y(2.1), r = 2.1 * ppc;
    ctx.fillStyle = '#2a2f37'; ctx.beginPath(); ctx.arc(wx, wy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#aab2bd'; ctx.beginPath(); ctx.arc(wx, wy, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5b636e'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(wx + Math.cos(rot) * r * 0.42, wy + Math.sin(rot) * r * 0.42);
    ctx.lineTo(wx - Math.cos(rot) * r * 0.42, wy - Math.sin(rot) * r * 0.42); ctx.stroke();
  }
  if (!zoom) {
    ctx.fillStyle = '#fff'; ctx.font = FONT(800, clamp(ppc * 3.2, 11, 14)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`수레 ${C.mass} g`, rear + len / 2, (bodyTop + bodyBot) / 2 + 0.5);
  }
  if (C.hl > 0 && !zoom) {
    const a = Math.min(1, C.hl / 0.4);
    ctx.save(); ctx.strokeStyle = `rgba(255,190,40,${0.85 * a})`; ctx.lineWidth = 3;
    rr(ctx, rear - 4, Y(8 + 1.9 * n) - 6, len + 8, bodyBot - Y(8 + 1.9 * n) + 2.1 * ppc + 12, 8); ctx.stroke();
    ctx.restore();
  }
}

function drawHand(ctx, g) {
  const { Y, X, ppc } = g;
  const hx = X(C.handX) - 1, hy = Y(5.2);
  const s = ppc / 3.9;
  ctx.save();
  // 소매
  ctx.fillStyle = '#4b5a78';
  rr(ctx, -20, hy - 9 * s, hx - 18 * s + 20, 18 * s, 6 * s); ctx.fill();
  ctx.fillStyle = '#3a4762'; ctx.fillRect(hx - 22 * s, hy - 10 * s, 6 * s, 20 * s);
  // 손바닥
  ctx.fillStyle = '#f2c6a0'; ctx.strokeStyle = '#c98e66'; ctx.lineWidth = 1.2;
  rr(ctx, hx - 17 * s, hy - 11 * s, 17 * s, 22 * s, 7 * s); ctx.fill(); ctx.stroke();
  // 엄지
  ctx.beginPath(); ctx.ellipse(hx - 9 * s, hy - 12 * s, 7 * s, 3.6 * s, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // 손가락 마디선
  ctx.strokeStyle = 'rgba(170,110,70,.6)'; ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(hx - 6 * s, hy + i * 5 * s); ctx.lineTo(hx - 1, hy + i * 5 * s); ctx.stroke(); }
  ctx.restore();
}

function drawCartScene() {
  const { W, H, dpr } = fit(cvCart);
  const ctx = cxCart;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = cartGeom(W, H);
  drawCartWorld(ctx, g, false);
  drawHand(ctx, g);
  const { X, Y, ppc, trackY, rulerTop, rulerH } = g;

  // 처음 위치 점선
  ctx.save(); ctx.strokeStyle = 'rgba(60,70,90,.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
  const yA = rulerTop + rulerH + 10;
  ctx.beginPath(); ctx.moveTo(X(0), Y(BLOCK_H + 3)); ctx.lineTo(X(0), yA + 6); ctx.stroke(); ctx.restore();
  pill(ctx, '처음 위치', X(0) - 4, yA, { size: 12, color: '#4a5468', align: 'right', bg: 'rgba(255,255,255,.88)', W });

  // 운동 방향 (수레가 움직이는 동안)
  const moving = C.phase === 'push' || C.phase === 'roll' || C.phase === 'slide';
  const cxm = X(C.cf - CART_L / 2);
  if (moving) {
    const ax1 = cxm - 6 * ppc, ax2 = cxm + 8 * ppc, ay = Y(16.5);
    arrow(ctx, ax1, ay, ax2, ay, '#1f6feb', 3.5, 11);
    pill(ctx, '운동 방향', ax1 - 4, ay, { size: 12, color: '#1f4fb8', align: 'right', bg: 'rgba(255,255,255,.88)', W });
  }
  // 수레가 나무 도막을 미는 힘
  if (C.phase === 'slide') {
    const bx = X(C.disp - BLOCK_W);
    arrow(ctx, bx, Y(BLOCK_H / 2), bx + Math.max(BLOCK_W * ppc + 10, 64), Y(BLOCK_H / 2), '#e0352b', 4, 12);
    pill(ctx, '수레가 나무 도막을 미는 힘', bx, Y(BLOCK_H) - 13, { size: 12, color: '#b32018', align: 'left', bg: 'rgba(255,255,255,.9)', W });
  }
  if (C.phase === 'stopped') {
    pill(ctx, '정지', cxm, Y(8 + 1.9 * (C.mass / 300 - 1)) - 14, { size: 13, color: '#fff', bg: '#4a5468', W });
  }
  // 나무 도막의 이동 거리
  if (C.live != null && C.live > 0.05) {
    dimArrow(ctx, X(0), yA, X(C.live), yA, '#b32018', 1.8);
    ctx.save(); ctx.strokeStyle = 'rgba(179,32,24,.6)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(X(C.live), Y(0)); ctx.lineTo(X(C.live), yA + 4); ctx.stroke(); ctx.restore();
    pill(ctx, `나무 도막의 이동 거리 ${f1(C.live)} cm`, Math.max(X(C.live / 2), X(0) + 4 + 105), yA + 23,
      { size: 13, color: '#8f1d14', bg: '#fff', border: '#e8b4ad', W });
  }
  // 느린 화면 표시
  pill(ctx, '느린 화면 · 실제의 1/4 빠르기', 10, 18, { size: 12, color: '#4a5468', align: 'left', bg: 'rgba(255,255,255,.85)', W });
  if (C.phase === 'idle' && C.pushes === 0) {
    pill(ctx, '질량과 속력을 고르고 [밀기]를 눌러 보세요', 10, 44, { size: 13, color: '#1f4fb8', align: 'left', bg: '#eaf1ff', W });
  }

  // 확대 창
  const z = g.zoom, cxw = X(C.disp), cyw = (trackY + rulerTop + rulerH * 0.7) / 2 + 2;
  // 확대 영역 표시
  ctx.save(); ctx.strokeStyle = 'rgba(31,111,235,.55)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
  ctx.strokeRect(cxw - z.w / z.k / 2, cyw - z.h / z.k / 2, z.w / z.k, z.h / z.k); ctx.restore();
  ctx.save();
  if (S.quality === 'high') { ctx.shadowColor = 'rgba(20,30,60,.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; }
  ctx.fillStyle = '#fff'; rr(ctx, z.x - 3, z.y - 3, z.w + 6, z.h + 6, 10); ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, z.x, z.y, z.w, z.h, 8); ctx.clip();
  ctx.translate(z.x + z.w / 2, z.y + z.h / 2); ctx.scale(z.k, z.k); ctx.translate(-cxw, -cyw);
  drawCartWorld(ctx, g, true);
  ctx.strokeStyle = '#e0352b'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(cxw, Y(BLOCK_H) - 4); ctx.lineTo(cxw, rulerTop + rulerH); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#1f6feb'; ctx.lineWidth = 2; rr(ctx, z.x, z.y, z.w, z.h, 8); ctx.stroke();
  pill(ctx, '확대 ×3 · 나무 도막 앞 모서리', z.x + 6, z.y + 14, { size: 12, color: '#1f4fb8', align: 'left', bg: 'rgba(255,255,255,.9)', W });
  dirty.cart = false;
}

// ── 결과 그래프 ─────────────────────────────────────────
const cvGraph = $('#cvGraph'), cxGraph = cvGraph.getContext('2d');
function drawGraph() {
  const { W, H, dpr } = fit(cvGraph);
  const ctx = cxGraph;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const L = 50, R = 14, T = 30, B = 40;
  const pw = W - L - R, ph = H - T - B;
  const mode = C.graphX;
  const xr = mode === 'mass' ? { max: 1000, step: 200, lab: '수레의 질량 (g)', fmt: v => v }
    : mode === 'speed' ? { max: 3.5, step: 0.5, lab: '수레의 속력 (m/s)', fmt: v => (Number.isInteger(v) ? v : v.toFixed(1)) }
      : { max: 10, step: 1, lab: '(수레의 속력)² ((m/s)²)', fmt: v => v };
  const PX = x => L + (x / xr.max) * pw, PY = y => T + ph - (y / 120) * ph;
  // 격자
  ctx.strokeStyle = '#e8ecf2'; ctx.lineWidth = 1;
  ctx.font = FONT(600, 12); ctx.fillStyle = '#5b6577';
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let y = 0; y <= 120; y += 20) {
    ctx.beginPath(); ctx.moveTo(L, PY(y)); ctx.lineTo(L + pw, PY(y)); ctx.stroke();
    ctx.fillText(String(y), L - 6, PY(y));
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let x = 0; x <= xr.max + 1e-9; x += xr.step) {
    const xx = r2(x);
    ctx.beginPath(); ctx.moveTo(PX(xx), T); ctx.lineTo(PX(xx), T + ph); ctx.stroke();
    if (mode === 'speed2' && xx % 2 !== 0 && pw < 320) continue;
    ctx.fillText(String(xr.fmt(xx)), PX(xx), T + ph + 5);
  }
  ctx.strokeStyle = '#7b8494'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(L, T - 4); ctx.lineTo(L, T + ph); ctx.lineTo(L + pw + 4, T + ph); ctx.stroke();
  ctx.fillStyle = '#3c4658'; ctx.font = FONT(700, 12.5);
  ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
  ctx.fillText(xr.lab, L + pw, H - 2);
  ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  ctx.fillText('나무 도막의 이동 거리 (cm)', 6, T - 9);
  // 범례
  ctx.font = FONT(700, 12); ctx.textBaseline = 'middle';
  let lx = W - R - 3 * 64 + 6;
  for (const m of [300, 600, 900]) {
    ctx.fillStyle = MASS_COL[m]; ctx.beginPath(); ctx.arc(lx, T - 15, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3c4658'; ctx.textAlign = 'left'; ctx.fillText(`${m} g`, lx + 8, T - 15);
    lx += 64;
  }
  const xOf = (m, v) => (mode === 'mass' ? m : mode === 'speed' ? v : v * v);
  // (속력)² 모드: 같은 질량 점과 원점을 잇는 옅은 직선
  if (mode === 'speed2') {
    for (const m of [300, 600, 900]) {
      const pts = [1, 2, 3].filter(v => C.table[`${m}-${v}`] != null);
      if (pts.length < 2) continue;
      const vmax = Math.max(...pts), k = C.table[`${m}-${vmax}`] / (vmax * vmax);
      let xe = xr.max, ye = k * xe;
      if (ye > 120) { ye = 120; xe = 120 / k; }
      ctx.save(); ctx.strokeStyle = MASS_COL[m]; ctx.globalAlpha = 0.35; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(PX(0), PY(0)); ctx.lineTo(PX(xe), PY(ye)); ctx.stroke(); ctx.restore();
    }
  }
  // 점
  let count = 0;
  for (const m of [300, 600, 900]) for (const v of [1, 2, 3]) {
    const d = C.table[`${m}-${v}`]; if (d == null) continue;
    count++;
    const px = PX(xOf(m, v)), py = PY(d);
    ctx.fillStyle = MASS_COL[m]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (`${m}-${v}` === C.lastKey) {
      ctx.strokeStyle = MASS_COL[m]; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const msg = $('#graphMsg');
  msg.textContent = count === 0 ? '수레를 밀면 결과가 점으로 찍혀요.'
    : mode === 'speed2' ? '같은 색 점들이 원점을 지나는 곧은 선 위에 놓이는지 살펴보세요.'
      : mode === 'speed' ? '같은 색(같은 질량) 점들이 어떤 모양으로 늘어서는지 살펴보세요. 가로축을 바꿔 비교해 봐요.'
        : '같은 속력에서 질량이 2배, 3배일 때 이동 거리를 비교해 보세요.';
  dirty.graph = false;
}

// ════════════════════════════════════════════════════════
//  실험 2 — 자유 낙하
// ════════════════════════════════════════════════════════
const TUBE_H = 35, TUBE_R = 2, CUP_TOP = -8, CUP_BOT = -18, HAND_Y = 41;
const GCM = 980;                   // cm/s² (화면 움직임 계산용)
const wLen = m => (m === 100 ? 2.5 : 5);
const W_R = 1.25;
const F = {
  mass: 100, h: 10, slow: true, transfer: false,
  phase: 'hang',                   // hang | fall | landed | return
  y: 10, v: 0, x: 0, crossed: false, reading: null, meter: null, meterFlash: 0,
  bumpThis: false, bumped: false, bumpAt: 2 + Math.floor(Math.random() * 5), bumpHappened: false,
  yb: 0, bumpC: 1, wobT: 0, bumpTag: 0,
  trail: [], trailT: 0, ret: null, t: 0, hl: 0,
  drag: null,
  pending: null,                   // { v, bump, key }
  rec: {},                         // key → [{ v, bump }]
  sel: null,                       // { key, i }
  drops: 0, bumpRecorded: 0, bumpDiscarded: 0, bumpFixed: 0,
  work: {}, ek: {}, correct: {}, unitMistakes: 0, transferUsed: 0,
  lastMeter: null, landT: 0,
};
const fKey = (m = F.mass, h = F.h) => `${m}-${h}`;
const theoryV = h => Math.sqrt(2 * G * h / 100);   // m/s (화면에 숫자로 나오지 않음)
function avgOf(key) {
  const a = F.rec[key];
  if (!a || a.length < 5) return null;
  return r2(a.reduce((s, r) => s + r.v, 0) / a.length);
}
function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function fallSetHang() {
  F.phase = 'hang'; F.y = F.h; F.v = 0; F.x = 0; F.crossed = false; F.bumped = false; F.bumpThis = false;
  F.trail = []; F.ret = null; F.wobT = 0;
  dirty.fall = true;
}
function fallReturn() {
  if (F.phase === 'hang') { F.y = F.h; dirty.fall = true; return; }
  if (F.phase === 'fall') { fallSetHang(); return; }
  F.ret = { y: F.y }; F.phase = 'return'; F.t = 0; F.trail = []; F.x = 0;
  dirty.fall = true;
}
function drop() {
  if (isLocked()) return;
  if (F.phase === 'fall') return;
  if (F.pending) { F.pending = null; setJbMsg('기록하지 않은 값은 버렸어요.', ''); }
  fallSetHang();
  F.drops++;
  const th = theoryV(F.h);
  let val;
  if (!F.bumpHappened && F.drops >= F.bumpAt && !F.transfer) {
    F.bumpThis = true; F.bumpHappened = true;
    val = th * (0.82 + Math.random() * 0.06);
  } else {
    val = th + clamp(gauss() * 0.015, -0.04, 0.04);
  }
  F.reading = r2(val);
  if (F.bumpThis) {
    const f = F.reading / th;
    F.yb = F.h * 0.5;
    F.bumpC = Math.sqrt(Math.max(0.05, 2 * f * f - 1));
  }
  F.phase = 'fall'; F.meter = null; F.trailT = 0;
  sound.tick(0.9);
  const fallReal = Math.sqrt(2 * (F.h - CUP_BOT) / GCM);
  sound.swish(Math.min(2.4, fallReal * (F.slow ? 10 : 1)));
  if (F.transfer) { F.transferUsed++; sound.rise(); }
  if (S.paused) setPaused(false);
  renderJustBox(); push();
}
function updateFall(dt) {
  if (F.hl > 0) { F.hl = Math.max(0, F.hl - dt); dirty.fall = true; }
  if (F.meterFlash > 0) { F.meterFlash = Math.max(0, F.meterFlash - dt); dirty.fall = true; }
  if (F.bumpTag > 0) { F.bumpTag = Math.max(0, F.bumpTag - dt); dirty.fall = true; }
  if (F.phase === 'fall') {
    let real = dt * (F.slow ? 0.1 : 1);
    // 잘게 나누어 계산 (측정기·부딪침 순간을 놓치지 않게)
    const n = Math.max(1, Math.ceil(real / 0.002));
    const h = real / n;
    for (let i = 0; i < n && F.phase === 'fall'; i++) {
      F.y -= F.v * h + 0.5 * GCM * h * h; F.v += GCM * h;
      if (F.bumpThis && !F.bumped && F.y <= F.yb) {
        F.bumped = true; F.v *= F.bumpC; F.wobT = 0; F.bumpTag = 2; sound.tap();
      }
      if (F.bumped) F.wobT += h;
      if (F.slow && F.y > CUP_TOP + 1) {
        F.trailT += h;
        if (F.trailT >= 0.02) { F.trailT -= 0.02; F.trail.push({ y: F.y, x: F.x }); }
      }
      if (!F.crossed && F.y <= 0) {
        F.crossed = true; F.meter = F.reading; F.lastMeter = F.reading; F.meterFlash = 0.8;
        sound.beep(2100); push();
      }
      if (F.y <= CUP_BOT + 0.6) {
        F.y = CUP_BOT + 0.6; F.phase = 'landed'; F.v = 0; F.landT = 0;
        sound.softLow();
        F.pending = { v: F.reading, bump: F.bumpThis, key: fKey() };
        renderJustBox(); push();
      }
    }
    F.x = F.bumped ? 0.55 * Math.exp(-22 * F.wobT) * Math.sin(140 * F.wobT) : 0;
    if (F.y < 0) F.x *= Math.max(0, 1 + F.y / 4);
    dirty.fall = true; dirty.bars = true;
  } else if (F.phase === 'return') {
    F.t += dt;
    const k = ease.inOutCubic(Math.min(1, F.t / 0.55));
    F.y = lerp(F.ret.y, F.h, k);
    if (F.t >= 0.55) fallSetHang();
    dirty.fall = true;
  } else if (F.phase === 'hang' && !F.drag) {
    if (Math.abs(F.y - F.h) > 0.01) { F.y += (F.h - F.y) * Math.min(1, dt * 12); dirty.fall = true; }
  }
}

function setFallMass(m) {
  if (isLocked()) return;
  sound.click();
  if (m !== F.mass) {
    F.mass = m; F.sel = null;
    if (F.pending) { F.pending = null; setJbMsg('추를 바꿔서 기록하지 않은 값은 버렸어요.', ''); }
    fallReturn();
    renderMeasure(); renderSummary(); dirty.bars = true;
  }
  F.hl = 0.8; dirty.fall = true;
  pulse($('#measurePanel'));
  updateSegs(); renderJustBox(); updateTransferBtn(); push();
}
function setFallH(h, quiet) {
  if (isLocked()) return;
  if (!quiet) sound.tick(h / 30);
  if (h !== F.h) {
    F.h = h;
    if (F.pending) { F.pending = null; setJbMsg('높이를 바꿔서 기록하지 않은 값은 버렸어요.', ''); }
    if (F.phase !== 'hang') fallReturn();
    renderMeasure();
  }
  F.hl = 0.8; dirty.fall = true;
  updateSegs(); renderJustBox(); updateTransferBtn(); push();
}

// ── 측정 표 ─────────────────────────────────────────────
function renderMeasure() {
  const tb = $('#measureTable tbody');
  let html = '';
  for (let i = 0; i < 5; i++) {
    html += `<tr><th scope="row">${i + 1}회</th>`;
    for (const h of [10, 20, 30]) {
      const key = fKey(F.mass, h), a = F.rec[key] || [], r = a[i];
      const cur = h === F.h ? ' class="colcur"' : '';
      if (r) {
        const sel = F.sel && F.sel.key === key && F.sel.i === i ? ' sel' : '';
        const isNew = F.justAdded && F.justAdded.key === key && F.justAdded.i === i ? ' new' : '';
        html += `<td${cur}><button class="rec${sel}${isNew}" data-key="${key}" data-i="${i}" aria-label="${h} cm ${i + 1}회 ${f2(r.v)} m/s${r.bump ? ', 관에 부딪친 값' : ''}">${f2(r.v)}${r.bump ? '<span class="bang" aria-hidden="true">!</span>' : ''}</button></td>`;
      } else html += `<td${cur}><span class="emp">·</span></td>`;
    }
    html += '</tr>';
  }
  html += '<tr class="avg"><th scope="row">평균</th>';
  for (const h of [10, 20, 30]) {
    const a = avgOf(fKey(F.mass, h));
    html += `<td${h === F.h ? ' class="colcur"' : ''}>${a == null ? '<span class="emp">·</span>' : f2(a)}</td>`;
  }
  html += '</tr>';
  tb.innerHTML = html;
  F.justAdded = null;
  $('#sumMassLbl').textContent = `추 ${F.mass} g`;
}
function setJbMsg(text, kind) {
  const el = $('#jbMsg'); el.textContent = text; el.className = 'jb-msg' + (kind ? ' ' + kind : '');
}
function renderJustBox() {
  const p = F.pending;
  const val = $('#jbVal'), sub = $('#jbSub');
  if (p) {
    val.textContent = `${f2(p.v)} m/s`;
    val.classList.toggle('bump', !!p.bump);
    const [m, h] = p.key.split('-');
    sub.textContent = `추 ${m} g · 낙하 높이 ${h} cm`;
    $('#jbBtns').hidden = false;
  } else {
    val.textContent = F.phase === 'fall' ? '재는 중…' : (F.lastMeter != null ? `${f2(F.lastMeter)} m/s` : '–');
    val.classList.remove('bump');
    sub.textContent = F.phase === 'fall' ? '추가 떨어지고 있어요.' : '추를 떨어뜨려 재 보세요.';
    $('#jbBtns').hidden = true;
  }
  const sel = F.sel && F.rec[F.sel.key] && F.rec[F.sel.key][F.sel.i];
  $('#jbSel').hidden = !sel;
  if (sel) {
    const h = F.sel.key.split('-')[1];
    $('#jbSelTxt').textContent = `${h} cm ${F.sel.i + 1}회 (${f2(sel.v)} m/s)`;
  }
}
function record() {
  if (isLocked() || !F.pending) return;
  const p = F.pending;
  const a = F.rec[p.key] || (F.rec[p.key] = []);
  if (a.length >= 5) {
    setJbMsg('이 높이는 5회를 모두 채웠어요. 표의 칸을 눌러 지운 뒤 다시 잴 수 있어요.', 'warn');
    sound.soft(); return;
  }
  a.push({ v: p.v, bump: p.bump });
  F.justAdded = { key: p.key, i: a.length - 1 };
  F.pending = null;
  sound.record();
  if (p.bump) {
    F.bumpRecorded++;
    setJbMsg('실험 길잡이: 관에 부딪친 결과는 버리고 다시 실험해요. (표의 ! 칸을 눌러 지울 수 있어요)', 'warn');
  } else if (a.length === 5) {
    setJbMsg('5회를 모두 재서 평균이 나왔어요! 정리 표를 채워 보세요.', 'good');
    setTimeout(() => sound.chime(), 160);
  } else setJbMsg(`${a.length}회째를 기록했어요. 같은 높이에서 ${5 - a.length}번 더 재요.`, '');
  if (p.bump && a.length === 5) setTimeout(() => sound.chime(), 160);
  delete F.correct[p.key];
  fallReturn();
  renderMeasure(); renderJustBox(); renderSummary(); updateTransferBtn(); dirty.bars = true; push();
}
function discard() {
  if (isLocked() || !F.pending) return;
  if (F.pending.bump) F.bumpDiscarded++;
  F.pending = null;
  sound.softLow();
  setJbMsg('버렸어요. 같은 높이에서 다시 떨어뜨려 보세요.', '');
  fallReturn();
  renderJustBox(); push();
}
function deleteSel() {
  if (isLocked() || !F.sel) return;
  const a = F.rec[F.sel.key];
  if (a && a[F.sel.i] && a[F.sel.i].bump) F.bumpFixed++;
  if (a) a.splice(F.sel.i, 1);
  delete F.correct[F.sel.key];
  F.sel = null;
  sound.softLow();
  setJbMsg('지웠어요. 다시 재서 채워 보세요.', '');
  renderMeasure(); renderJustBox(); renderSummary(); updateTransferBtn(); dirty.bars = true; push();
}

// ── 정리 표 ─────────────────────────────────────────────
const num = s => (s == null || s === '' || s === '.' ? null : parseFloat(s));
function renderSummary() {
  for (const th of $$('#summaryTable thead th[data-h]')) {
    const a = avgOf(fKey(F.mass, +th.dataset.h));
    th.querySelector('small').textContent = a == null ? '먼저 5번 재요' : `평균 ${f2(a)} m/s`;
  }
  for (const inp of $$('#summaryTable .cell')) {
    const key = fKey(F.mass, +inp.dataset.h), r = inp.dataset.r;
    const hasAvg = avgOf(key) != null;
    inp.disabled = !hasAvg;
    inp.placeholder = hasAvg ? '' : '–';
    const store = r === 'work' ? F.work : F.ek;
    const v = store[key] ?? '';
    if (document.activeElement !== inp) inp.value = v;
    const c = F.correct[key];
    inp.classList.toggle('ok', !!(c && c[r] === true));
    inp.classList.toggle('fix', !!(c && c[r] === false && c.checked && (store[key] ?? '') !== ''));
  }
}
function onCellInput(e) {
  const inp = e.target;
  if (!inp.classList.contains('cell')) return;
  if (isLocked()) return;
  let s = inp.value.replace(/[^0-9.]/g, '');
  const dot = s.indexOf('.');
  if (dot >= 0) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, '');
  if (s.length > 9) s = s.slice(0, 9);
  const key = fKey(F.mass, +inp.dataset.h), r = inp.dataset.r;
  const store = r === 'work' ? F.work : F.ek;
  inp.value = s;
  if (s === '') delete store[key]; else store[key] = s;
  if (F.correct[key]) { F.correct[key][r] = false; F.correct[key].checked = false; }
  inp.classList.remove('ok', 'fix');
  updateTransferBtn(); dirty.bars = true; push();
}
function nearRatio(x, ref) {
  if (x == null || !(ref > 0) || !(x > 0)) return false;
  const q = x / ref;
  return [10, 100, 1000, 10000, 100000].some(k => Math.abs(q / k - 1) < 0.08);
}
function checkSummary() {
  if (isLocked()) return;
  const m = F.mass, hints = new Set();
  let avail = 0, ok = 0;
  for (const h of [10, 20, 30]) {
    const key = fKey(m, h), avg = avgOf(key);
    if (avg == null) continue;
    avail += 2;
    const W = G * (m / 1000) * (h / 100);
    const E = 0.5 * (m / 1000) * avg * avg;
    const w = num(F.work[key]), e = num(F.ek[key]);
    const res = { work: w != null && Math.abs(w - W) <= 0.001 + 1e-9, ek: e != null && Math.abs(e - E) <= 0.005 + 1e-9, checked: true };
    for (const [part, val, ref] of [['work', w, W], ['ek', e, E]]) {
      if (res[part]) { ok++; continue; }
      if (val == null) { hints.add('빈 칸을 채워요.'); continue; }
      if (nearRatio(val, ref) || val > 10) { F.unitMistakes++; hints.add('질량은 kg, 거리는 m로 바꿔 넣어요 (100 g = 0.1 kg, 20 cm = 0.2 m).'); continue; }
      if (part === 'work') hints.add('중력이 한 일 = 9.8 × 질량(kg) × 낙하한 거리(m)');
      else hints.add('운동 에너지 = ½ × 질량(kg) × (평균 속력)² — 측정 표의 평균 속력을 써요.');
    }
    F.correct[key] = res;
  }
  const msg = $('#sumMsg');
  if (!avail) {
    msg.textContent = '먼저 측정 표에서 한 높이를 5회 재어 평균을 구해요.'; msg.className = 'smsg fix'; sound.soft();
  } else if (ok === avail) {
    msg.textContent = '모두 맞았어요! 아래 막대에서 두 값을 비교해 보세요. [전환 보기]도 켤 수 있어요.'; msg.className = 'smsg good'; sound.ding();
  } else {
    msg.textContent = `고칠 칸이 있어요 (주황색). ${[...hints].join(' · ')}`; msg.className = 'smsg fix'; sound.soft();
  }
  renderSummary(); updateTransferBtn(); dirty.bars = true; push();
}
function transferOk() {
  const c = F.correct[fKey()];
  return !!(c && c.work && c.ek);
}
function updateTransferBtn() {
  const b = $('#btnTransfer');
  const ok = transferOk();
  b.disabled = !ok;
  if (!ok && F.transfer) { F.transfer = false; dirty.fall = true; }
  b.setAttribute('aria-pressed', String(F.transfer));
  b.title = ok ? '떨어지는 동안 중력이 한 일과 운동 에너지가 함께 차오르는 모습을 봐요' : '정리 표에서 지금 고른 높이의 두 칸을 맞게 쓰면 열려요';
}

// ── 실험 2 그리기 ───────────────────────────────────────
const cvFall = $('#cvFall'), cxFall = cvFall.getContext('2d');
function fallGeom(W, H) {
  const top = 51, bot = -22;
  const ppc = Math.min((H - 14) / (top - bot), W / 34);
  const tubeX = W < 420 ? W * 0.5 : W * 0.33;
  const Y = cm => 8 + (top - cm) * ppc;
  const X = cm => tubeX + cm * ppc;
    const bx = X(TUBE_R + 6.2) + 140;
  const bars = W - bx > 120 ? { x: bx, w: Math.min(190, W - bx - 14) } : { x: 6, w: Math.max(60, X(-13.5) - 14) };
  return { W, H, ppc, tubeX, X, Y, bars };
}
function drawWeight(ctx, g, y, x, alpha = 1) {
  const { X, Y, ppc } = g;
  const len = wLen(F.mass);
  const left = X(x - W_R), w = W_R * 2 * ppc, top = Y(y + len), h = len * ppc;
  ctx.save(); ctx.globalAlpha = alpha;
  const gr = ctx.createLinearGradient(left, 0, left + w, 0);
  gr.addColorStop(0, '#8a6420'); gr.addColorStop(0.35, '#f3d27a'); gr.addColorStop(0.6, '#d6a840'); gr.addColorStop(1, '#7d5a1a');
  ctx.fillStyle = gr; rr(ctx, left, top, w, h, 2.5); ctx.fill();
  if (alpha === 1) {
    ctx.strokeStyle = '#6b4c15'; ctx.lineWidth = 1; rr(ctx, left, top, w, h, 2.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,60,10,.45)';
    ctx.beginPath(); ctx.moveTo(left, top + h * 0.2); ctx.lineTo(left + w, top + h * 0.2); ctx.stroke();
    // 고리
    ctx.strokeStyle = '#6b4c15'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(X(x), top - 0.5 * ppc, 0.5 * ppc, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function drawFallScene() {
  const { W, H, dpr } = fit(cvFall);
  const ctx = cxFall;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = fallGeom(W, H); FG = g;
  const { X, Y, ppc } = g;
  const hi = S.quality === 'high';
  // 배경
  let gr = ctx.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#e4ebf4'); gr.addColorStop(1, '#f4f7fb');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // 책상
  const deskY = Y(-20.6);
  gr = ctx.createLinearGradient(0, deskY, 0, H);
  gr.addColorStop(0, '#d7b28a'); gr.addColorStop(1, '#b88a5c');
  ctx.fillStyle = gr; ctx.fillRect(0, deskY, W, H - deskY);
  // 스탠드 받침·기둥
  ctx.save();
  if (hi) { ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; }
  ctx.fillStyle = '#4a515c'; rr(ctx, X(-17), Y(-18.2), 30 * ppc, 2.4 * ppc, 4); ctx.fill();
  ctx.restore();
  const rodX = X(-12);
  gr = ctx.createLinearGradient(rodX - 4, 0, rodX + 4, 0);
  gr.addColorStop(0, '#9aa3af'); gr.addColorStop(0.5, '#eef1f5'); gr.addColorStop(1, '#848d99');
  ctx.fillStyle = gr; ctx.fillRect(rodX - 0.45 * ppc, Y(45), 0.9 * ppc, Y(-18.2) - Y(45));
  // 집게 3개
  for (const cy of [31, 16, -2.6]) {
    ctx.fillStyle = '#6b7380'; ctx.fillRect(rodX, Y(cy) - 0.45 * ppc, X(-TUBE_R) - rodX, 0.9 * ppc);
    ctx.fillStyle = '#3f4651'; rr(ctx, rodX - 0.9 * ppc, Y(cy) - 1.1 * ppc, 1.8 * ppc, 2.2 * ppc, 2); ctx.fill();
    ctx.fillStyle = '#c0392b'; rr(ctx, X(-TUBE_R) - 1.2 * ppc, Y(cy) - 1.1 * ppc, 1.3 * ppc, 2.2 * ppc, 2); ctx.fill();
  }
  // 종이컵
  const cupTopW = 7.5, cupBotW = 5.4;
  ctx.beginPath();
  ctx.moveTo(X(-cupTopW / 2), Y(CUP_TOP)); ctx.lineTo(X(cupTopW / 2), Y(CUP_TOP));
  ctx.lineTo(X(cupBotW / 2), Y(CUP_BOT)); ctx.lineTo(X(-cupBotW / 2), Y(CUP_BOT)); ctx.closePath();
  gr = ctx.createLinearGradient(X(-cupTopW / 2), 0, X(cupTopW / 2), 0);
  gr.addColorStop(0, '#e9e4d8'); gr.addColorStop(0.4, '#fffdf7'); gr.addColorStop(1, '#ddd6c6');
  ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#b7ad98'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#d7cdb8'; ctx.fillRect(X(-cupTopW / 2) - 1, Y(CUP_TOP) - 1.5, cupTopW * ppc + 2, 3);

  // 세로 자 0~30 cm (관 아래 끝 = 0)
  const rx0 = X(-TUBE_R - 3.1), rw = 2.8 * ppc;
  ctx.save();
  if (hi) { ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 4; ctx.shadowOffsetX = 1; }
  gr = ctx.createLinearGradient(rx0, 0, rx0 + rw, 0);
  gr.addColorStop(0, '#fff8d9'); gr.addColorStop(1, '#efd98f');
  ctx.fillStyle = gr; rr(ctx, rx0, Y(31.2), rw, Y(-0.8) - Y(31.2), 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#b89a4c'; ctx.lineWidth = 1; rr(ctx, rx0, Y(31.2), rw, Y(-0.8) - Y(31.2), 2); ctx.stroke();
  ctx.strokeStyle = '#3a3324';
  for (let c = 0; c <= 30; c++) {
    const L = c % 5 === 0 ? 0.5 : 0.25;
    ctx.lineWidth = c % 5 === 0 ? 1.2 : 0.8;
    ctx.beginPath(); ctx.moveTo(rx0 + rw, Y(c)); ctx.lineTo(rx0 + rw - rw * L, Y(c)); ctx.stroke();
  }
  ctx.fillStyle = '#2b2618'; ctx.font = FONT(700, clamp(ppc * 1.25, 10, 12)); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (let c = 0; c <= 30; c += 5) ctx.fillText(String(c), rx0 + 2, Y(c));
  ctx.font = FONT(600, 11); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText('(cm)', rx0 + rw / 2, Y(31.2) - 2);

  // 잔상
  for (const t of F.trail) drawWeight(ctx, g, t.y, t.x, 0.16);
  // 추 (관 뒤쪽 면 다음, 앞쪽 유리 전에)
  const tubeL = X(-TUBE_R), tubeW = TUBE_R * 2 * ppc;
  ctx.fillStyle = 'rgba(160,205,235,.22)'; ctx.fillRect(tubeL, Y(TUBE_H), tubeW, Y(0) - Y(TUBE_H));
  // 실
  const len = wLen(F.mass);
  const hookY = Y(F.y + len) - 1 * ppc;
  ctx.strokeStyle = '#efe9dc'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (F.phase === 'hang' || F.phase === 'return') {
    ctx.moveTo(X(0), Y(HAND_Y - 1)); ctx.lineTo(X(F.x), hookY);
  } else {
    ctx.moveTo(X(F.x), hookY);
    ctx.quadraticCurveTo(X(F.x + 1.2), hookY - 2 * ppc, X(F.x + 0.4), hookY - 4 * ppc);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,80,60,.5)'; ctx.lineWidth = 0.6; ctx.stroke();
  drawWeight(ctx, g, F.y, F.x);
  if (F.hl > 0) {
    const a = Math.min(1, F.hl / 0.4);
    ctx.save(); ctx.strokeStyle = `rgba(255,190,40,${0.9 * a})`; ctx.lineWidth = 3;
    rr(ctx, X(F.x - W_R) - 5, Y(F.y + len) - 1.6 * ppc - 4, W_R * 2 * ppc + 10, (len + 1.6) * ppc + 9, 6); ctx.stroke();
    ctx.restore();
  }
  // 관 앞면 (투명)
  gr = ctx.createLinearGradient(tubeL, 0, tubeL + tubeW, 0);
  gr.addColorStop(0, 'rgba(120,180,220,.35)'); gr.addColorStop(0.18, 'rgba(255,255,255,.45)');
  gr.addColorStop(0.3, 'rgba(170,215,240,.12)'); gr.addColorStop(0.85, 'rgba(150,200,230,.16)'); gr.addColorStop(1, 'rgba(100,160,205,.4)');
  ctx.fillStyle = gr; ctx.fillRect(tubeL, Y(TUBE_H), tubeW, Y(0) - Y(TUBE_H));
  ctx.strokeStyle = 'rgba(80,140,185,.7)'; ctx.lineWidth = 1.2;
  ctx.strokeRect(tubeL, Y(TUBE_H), tubeW, Y(0) - Y(TUBE_H));
  ctx.fillStyle = 'rgba(80,140,185,.35)'; ctx.fillRect(tubeL - 1, Y(TUBE_H) - 2, tubeW + 2, 3);
  // 관 위쪽 집게(빨간 턱)는 앞에 다시
  for (const cy of [31, 16]) { ctx.fillStyle = '#c0392b'; rr(ctx, X(-TUBE_R) - 1.2 * ppc, Y(cy) - 1.1 * ppc, 1.3 * ppc, 2.2 * ppc, 2); ctx.fill(); }

  // 속력 측정기 (관 아래 끝)
  const mL = X(-TUBE_R - 1.4), mR = X(TUBE_R + 10.5), mT = Y(0), mB = Y(-5);
  ctx.save();
  if (hi) { ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; }
  ctx.fillStyle = '#23272e'; rr(ctx, mL, mT, mR - mL, mB - mT, 4); ctx.fill();
  ctx.restore();
  // 추가 지나가는 구멍
  ctx.fillStyle = '#0e1013'; ctx.fillRect(tubeL + 1, mT, tubeW - 2, mB - mT);
  if (F.y < 0 && F.y > -5 - wLen(F.mass)) drawWeight(ctx, g, F.y, F.x, 0.9);
  ctx.fillStyle = '#e5533d'; ctx.beginPath(); ctx.arc(tubeL - 0.6 * ppc, mT + 1.2 * ppc, 1.8, 0, Math.PI * 2); ctx.fill();
  const dX = X(TUBE_R + 1.1), dW = mR - dX - 0.8 * ppc, dY = mT + 0.8 * ppc, dH = mB - mT - 1.6 * ppc;
  ctx.fillStyle = F.meterFlash > 0 ? '#2b5630' : '#17261a'; rr(ctx, dX, dY, dW, dH, 3); ctx.fill();
  ctx.fillStyle = F.meter != null ? '#7dff9a' : '#4f7a58';
  fitText(ctx, F.meter != null ? `${f2(F.meter)} m/s` : '-.-- m/s', dX + dW / 2, dY + dH / 2 + 1, dW - 8, clamp(dH * 0.62, 11, 18));
  ctx.fillStyle = '#3c4658'; ctx.font = FONT(700, 12); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('속력 측정기', (mL + mR) / 2 + 2 * ppc, mB + 3);
  // 컵에 떨어진 추는 컵 안에 보이게 (컵 앞면 일부를 다시)
  if (F.y < CUP_TOP) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(X(-cupTopW / 2), Y(CUP_TOP)); ctx.lineTo(X(cupTopW / 2), Y(CUP_TOP));
    ctx.lineTo(X(cupBotW / 2), Y(CUP_BOT)); ctx.lineTo(X(-cupBotW / 2), Y(CUP_BOT)); ctx.closePath();
    ctx.fillStyle = 'rgba(250,247,238,.82)'; ctx.fill(); ctx.strokeStyle = '#b7ad98'; ctx.stroke();
    ctx.restore();
  }

  // 손 (장갑)
  const hx = X(0), hy = Y(HAND_Y);
  const open = F.phase === 'fall' || F.phase === 'landed';
  ctx.save();
  ctx.fillStyle = '#5b6b8a'; rr(ctx, hx - 1.5 * ppc, hy - 9 * ppc, 9 * ppc, 5 * ppc, 2 * ppc);
  ctx.fill();
  ctx.fillStyle = '#dfe6f0'; ctx.strokeStyle = '#9aa8bd'; ctx.lineWidth = 1.2;
  rr(ctx, hx - 2.6 * ppc, hy - 5 * ppc, 5.6 * ppc, 4.4 * ppc, 1.6 * ppc); ctx.fill(); ctx.stroke();
  // 엄지·검지
  const gap = open ? 1.4 * ppc : 0;
  ctx.beginPath(); ctx.ellipse(hx - 1.0 * ppc - gap, hy - 0.6 * ppc, 1 * ppc, 1.6 * ppc, open ? 0.5 : 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(hx + 1.0 * ppc + gap, hy - 0.6 * ppc, 1 * ppc, 1.6 * ppc, open ? -0.5 : -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // 낙하 높이 표시 (매달려 있을 때)
  const lineEnd = X(TUBE_R + 3.4);
  if (F.phase === 'hang' || F.phase === 'return') {
    ctx.save(); ctx.strokeStyle = 'rgba(40,60,110,.75)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(rx0 + rw, Y(F.y)); ctx.lineTo(lineEnd, Y(F.y)); ctx.stroke(); ctx.restore();
    pill(ctx, `낙하 높이 ${Math.round(F.y)} cm`, lineEnd + 4, Y(F.y), { size: 13, color: '#1f3f8a', align: 'left', bg: '#eef4ff', border: '#b9cdf2', W });
    pill(ctx, `추 ${F.mass} g`, lineEnd + 4, Y(F.y + wLen(F.mass)) - 16, { size: 12, color: '#7a5200', align: 'left', bg: '#fff6dc', W });
  }
  // 낙하 중: 중력 화살표 + 낙하한 거리
  if (F.phase === 'fall' && F.y > -4) {
    const ax = X(F.x), ay = Y(F.y);
    arrow(ctx, ax, ay, ax, ay + 6 * ppc, '#e0352b', 3.2, 10);
    pill(ctx, '중력', ax + TUBE_R * ppc + 3, ay + 4 * ppc, { size: 12, color: '#b32018', align: 'left', bg: 'rgba(255,255,255,.9)', W });
  }
  if ((F.phase === 'fall' || F.phase === 'landed')) {
    const yCur = Math.max(0, F.y);
    const dx = X(TUBE_R + 6.2);
    if (F.h - yCur > 0.4) {
      ctx.save(); ctx.strokeStyle = 'rgba(40,60,110,.5)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(X(TUBE_R), Y(F.h)); ctx.lineTo(dx + 4, Y(F.h)); ctx.stroke(); ctx.restore();
      dimArrow(ctx, dx, Y(F.h), dx, Y(yCur), '#1f3f8a', 1.6);
      pill(ctx, `낙하한 거리 ${f1(F.h - yCur)} cm`, dx + 5, (Y(F.h) + Y(yCur)) / 2, { size: 12, color: '#1f3f8a', align: 'left', bg: 'rgba(255,255,255,.92)', W });
    }
  }
  // 전환 보기 막대
  if (F.transfer) drawTransferBars(ctx, g);
  // 표시들
  let ty = 16;
  if (F.slow) { pill(ctx, '느린 동작 · 실제의 1/10 빠르기', 8, ty, { size: 12, color: '#7a5200', align: 'left', bg: '#fff4d6', W }); ty += 26; }
  if (F.bumpTag > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, F.bumpTag / 0.3);
    pill(ctx, '관에 부딪쳤어요!', X(TUBE_R) + 6, Y(F.yb + 2), { size: 14, color: '#fff', align: 'left', bg: '#e0552b', W });
    ctx.restore();
  }
  if (F.drops === 0 && F.phase === 'hang') {
    pill(ctx, '추를 위아래로 끌어 높이를 고를 수 있어요', 8, ty, { size: 12, color: '#1f4fb8', align: 'left', bg: '#eaf1ff', W });
  }
  dirty.fall = false;
}
let FG = null;
function drawTransferBars(ctx, g) {
  const { bars, H, ppc, Y } = g;
  const m = F.mass / 1000;
  let d = 0, v2 = 0;
  if (F.phase === 'fall' || F.phase === 'landed') {
    d = clamp(F.h - Math.max(0, F.y), 0, F.h) / 100;
    v2 = 2 * G * d;                                    // 이론값 (공기 저항 없음)
  }
  const work = G * m * d, ek = 0.5 * m * v2;
  const top = Y(30), bot = Y(0), hgt = bot - top;
  const x0 = bars.x, w = bars.w;
  const bw = Math.min(34, (w - 30) / 2.6);
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(ctx, x0 - 6, top - 44, w + 8, hgt + 96, 10); ctx.fill();
  ctx.strokeStyle = '#d9dee7'; ctx.stroke();
  ctx.fillStyle = '#3c4658'; ctx.font = FONT(800, 12); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('전환 보기', x0 + w / 2 - 2, top - 38);
  // 눈금 0~0.6 J
  ctx.font = FONT(600, 11); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5b6577';
  const axX = x0 + 26;
  for (let j = 0; j <= 6; j++) {
    const yy = bot - hgt * j / 6;
    ctx.strokeStyle = '#e6eaf0'; ctx.beginPath(); ctx.moveTo(axX, yy); ctx.lineTo(x0 + w - 4, yy); ctx.stroke();
    if (j % 2 === 0) ctx.fillText((j / 10).toFixed(1), axX - 3, yy);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('(J)', axX - 10, top - 6);
  const cols = [['중력이', '한 일', work, '#7c3aed'], ['운동', '에너지', ek, '#ea7a12']];
  cols.forEach(([a, b, val, col], i) => {
    const bx = axX + 8 + i * (bw + 10);
    const hh = hgt * clamp(val / 0.6, 0, 1);
    ctx.fillStyle = '#f1f3f7'; ctx.fillRect(bx, top, bw, hgt);
    ctx.fillStyle = col; ctx.fillRect(bx, bot - hh, bw, hh);
    ctx.fillStyle = '#2c3547'; ctx.font = FONT(700, 11); ctx.textBaseline = 'top';
    ctx.fillText(a, bx + bw / 2, bot + 4); ctx.fillText(b, bx + bw / 2, bot + 17);
    ctx.font = FONT(800, 11); ctx.fillStyle = col; ctx.textBaseline = 'bottom';
    ctx.fillText(val.toFixed(3), bx + bw / 2, bot - hh - 2);
  });
  ctx.fillStyle = '#5b6577'; ctx.font = FONT(600, 11); ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  wrapText(ctx, '실제 측정값은 조금씩 달라서 표의 두 값이 완전히 같지는 않아요.', x0, bot + 34, w - 4, 14);
  ctx.restore();
  void H; void ppc;
}
function wrapText(ctx, text, x, y, maxW, lh) {
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = ch; }
    else line += ch;
  }
  if (line) ctx.fillText(line, x, y);
}

// ── 에너지 막대 그림 ────────────────────────────────────
const cvBars = $('#cvBars'), cxBars = cvBars.getContext('2d');
function drawBars() {
  const { W, H, dpr } = fit(cvBars);
  const ctx = cxBars;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const L = 46, R = 10, T = 14, B = 22;
  const pw = W - L - R, ph = H - T - B;
  const PY = v => T + ph - clamp(v / 0.6, 0, 1.04) * ph;
  ctx.font = FONT(600, 12); ctx.fillStyle = '#5b6577'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let j = 0; j <= 6; j++) {
    const v = j / 10, y = PY(v);
    ctx.strokeStyle = j === 0 ? '#7b8494' : '#e8ecf2'; ctx.lineWidth = j === 0 ? 1.4 : 1;
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke();
    if (ph > 90 || j % 2 === 0) ctx.fillText(v.toFixed(1), L - 6, y);
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#3c4658'; ctx.font = FONT(700, 12);
  ctx.fillText('(J)', 4, 0);
  const other = F.mass === 100 ? 200 : 100;
  $('#lgOther').textContent = `${other} g`;
  const gw = pw / 3;
  let any = false;
  [10, 20, 30].forEach((h, gi) => {
    const cx = L + gw * (gi + 0.5);
    const key = fKey(F.mass, h), okey = fKey(other, h);
    const cMain = F.correct[key], cOther = F.correct[okey];
    const bothOk = cMain && cMain.work && cMain.ek && cOther && cOther.work && cOther.ek;
    const bw = Math.min(44, gw * (bothOk ? 0.17 : 0.24));
    const items = [
      [num(F.work[key]), '#7c3aed', false, cMain && cMain.work],
      [num(F.ek[key]), '#ea7a12', false, cMain && cMain.ek],
    ];
    if (bothOk) items.push([num(F.work[okey]), '#7c3aed', true, true], [num(F.ek[okey]), '#ea7a12', true, true]);
    const total = items.length * bw + (items.length - 1) * 6 + (bothOk ? 8 : 0);
    let x = cx - total / 2;
    items.forEach(([val, col, striped, ok], i) => {
      if (bothOk && i === 2) x += 8;
      if (val != null) {
        any = true;
        const y = PY(val), hh = T + ph - y;
        ctx.fillStyle = striped ? stripe(ctx, col) : col;
        ctx.globalAlpha = striped ? 0.9 : 1;
        ctx.fillRect(x, y, bw, hh);
        ctx.globalAlpha = 1;
        if (ok) { ctx.strokeStyle = '#1a8f5a'; ctx.lineWidth = 2.2; ctx.strokeRect(x - 1, y - 1, bw + 2, hh + 1); }
        if (val > 0.62) { ctx.fillStyle = '#b25a12'; ctx.font = FONT(800, 12); ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('↑ 너무 큼', x + bw / 2, T + 2); }
        else if (!striped) {
          ctx.fillStyle = '#2c3547'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          let fs = 11.5; ctx.font = FONT(700, fs);
          while (fs > 9 && ctx.measureText(fJ(val)).width > bw + 4) { fs -= 0.5; ctx.font = FONT(700, fs); }
          ctx.fillText(fJ(val), x + bw / 2, y - 2);
        }
      }
      x += bw + 6;
    });
    ctx.fillStyle = '#3c4658'; ctx.font = FONT(700, 12); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(`${h} cm`, cx, T + ph + 4);
  });
  if (!any) {
    ctx.fillStyle = '#7a8394'; ctx.font = FONT(600, 13); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('정리 표에 값을 쓰면 막대로 비교할 수 있어요.', L + pw / 2, T + ph * 0.45);
  }
  dirty.bars = false;
}
const stripeCache = {};
function stripe(ctx, col) {
  const k = col;
  if (!stripeCache[k]) {
    const c = document.createElement('canvas'); c.width = 8; c.height = 8;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 8, 8);
    x.strokeStyle = col; x.lineWidth = 3;
    x.beginPath(); x.moveTo(-2, 10); x.lineTo(10, -2); x.moveTo(-2, 2); x.lineTo(2, -2); x.moveTo(6, 10); x.lineTo(10, 6); x.stroke();
    stripeCache[k] = c;
  }
  return ctx.createPattern(stripeCache[k], 'repeat');
}

// ════════════════════════════════════════════════════════
//  공통 조작
// ════════════════════════════════════════════════════════
function pulse(el) { if (!el) return; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
function updateSegs() {
  const set = (sel, attr, val) => $$(`${sel} button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))));
  set('#segCartMass', 'm', C.mass); set('#segCartSpeed', 'v', C.speed); set('#segGraphX', 'x', C.graphX);
  set('#segFallMass', 'm', F.mass); set('#segTableMass', 'm', F.mass); set('#segFallH', 'h', F.h);
  $('#btnFormula').setAttribute('aria-pressed', String(C.showF));
  $('#btnSlow').setAttribute('aria-pressed', String(F.slow));
  $('#btnTransfer').setAttribute('aria-pressed', String(F.transfer));
  $('#tabCart').setAttribute('aria-pressed', String(S.tab === 'cart'));
  $('#tabFall').setAttribute('aria-pressed', String(S.tab === 'fall'));
}
function setTab(t, quiet = false) {
  if (t === S.tab) { if (!quiet) { pulse($(t === 'cart' ? '#tabCart' : '#tabFall')); sound.soft(); } return; }
  S.tab = t; if (!quiet) { sound.whoosh(); sound.tick(0.5); }
  $('#app').className = 'mode-' + t;
  closeCalc();
  Object.keys(dirty).forEach(k => { dirty[k] = true; });
  updateSegs(); push();
  guide && guide.refresh();
}
function setPaused(p) {
  S.paused = p;
  const b = $('#btnPlay');
  b.innerHTML = p ? '▶ <span class="lbl">재생</span>' : '⏸ <span class="lbl">일시정지</span>';
  b.classList.toggle('paused', p);
  if (p) stopEngine();
  else if (C.phase === 'roll' || C.phase === 'slide' || C.phase === 'push') engineSnd = engineSnd || sound.engine(C.speed / 3);
}
function resetScene() {
  if (isLocked()) return;
  sound.reset();
  if (S.tab === 'cart') {
    stopEngine();
    C.mass = 300; C.speed = 1; C.discAnim = 1; C.pendingPush = false;
    C.phase = 'idle'; C.cf = CF0; C.disp = 0; C.handX = CF0 - CART_L; C.meter = null; C.live = null; C.ret = null;
    renderCartTable(false); updateFormula();
    dirty.cart = true;
  } else {
    F.mass = 100; F.h = 10; F.slow = true; F.transfer = false; F.pending = null; F.sel = null; F.meter = null; F.bumpTag = 0;
    fallSetHang(); renderMeasure(); renderSummary(); renderJustBox(); updateTransferBtn(); setJbMsg('', '');
    dirty.bars = true;
  }
  if (S.paused) setPaused(false);
  toast('장면을 처음으로 되돌렸어요 (표의 기록은 그대로예요)');
  updateSegs(); push();
}

// 버튼 연결
$('#tabCart').addEventListener('click', () => setTab('cart'));
$('#tabFall').addEventListener('click', () => setTab('fall'));
$('#btnPlay').addEventListener('click', () => { if (isLocked()) return; setPaused(!S.paused); sound.soft(); });
$('#btnReset').addEventListener('click', resetScene);
$('#btnQuality').addEventListener('click', () => setQuality(S.quality === 'high' ? 'low' : 'high', true));
$('#btnMute').addEventListener('click', () => {
  const m = sound.toggleMute();
  $('#btnMute').textContent = m ? '🔇' : '🔊';
  if (!m) sound.soft();
});
$('#btnMute').textContent = sound.muted ? '🔇' : '🔊';
function setQuality(q, byUser) {
  S.quality = q;
  $('#qualityLbl').textContent = q === 'high' ? '품질: 높음' : '품질: 낮음';
  Object.keys(dirty).forEach(k => { dirty[k] = true; });
  if (byUser) sound.click();
}

$('#segCartMass').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCartMass(+b.dataset.m); });
$('#segCartSpeed').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCartSpeed(+b.dataset.v); });
$('#segGraphX').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setGraphX(b.dataset.x); });
$('#btnPush').addEventListener('click', cartPush);
$('#btnPlace').addEventListener('click', () => {
  if (isLocked()) return;
  sound.soft();
  if (C.phase === 'idle') { C.hl = 0.8; dirty.cart = true; return; }
  cartReturn(false);
});
$('#btnFormula').addEventListener('click', () => {
  if (isLocked()) return;
  C.showF = !C.showF; sound.soft(); updateFormula(); updateSegs(); push();
});
$('#btnCartClear').addEventListener('click', () => { if (isLocked()) return; $('#cartConfirm').hidden = false; sound.soft(); });
$('#cartNo').addEventListener('click', () => { $('#cartConfirm').hidden = true; sound.soft(); });
$('#cartYes').addEventListener('click', () => {
  if (isLocked()) return;
  C.table = {}; C.lastKey = null; $('#cartConfirm').hidden = true; sound.softLow();
  renderCartTable(false); dirty.graph = true; push();
});

$('#segFallMass').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFallMass(+b.dataset.m); });
$('#segTableMass').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFallMass(+b.dataset.m); });
$('#segFallH').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFallH(+b.dataset.h); });
$('#btnDrop').addEventListener('click', drop);
$('#btnSlow').addEventListener('click', () => {
  if (isLocked()) return;
  F.slow = !F.slow; sound.soft(); updateSegs(); dirty.fall = true; push();
});
$('#btnTransfer').addEventListener('click', () => {
  if (isLocked() || !transferOk()) return;
  F.transfer = !F.transfer; F.transfer ? sound.rise() : sound.soft();
  updateSegs(); dirty.fall = true; push();
});
$('#btnRecord').addEventListener('click', record);
$('#btnDiscard').addEventListener('click', discard);
$('#btnDelCell').addEventListener('click', deleteSel);
$('#measureTable').addEventListener('click', e => {
  const b = e.target.closest('.rec'); if (!b || isLocked()) return;
  const key = b.dataset.key, i = +b.dataset.i;
  F.sel = F.sel && F.sel.key === key && F.sel.i === i ? null : { key, i };
  sound.soft(); renderMeasure(); renderJustBox();
});
$('#btnFallClear').addEventListener('click', () => {
  if (isLocked()) return;
  $('#fallConfirmTxt').textContent = `추 ${F.mass} g 측정 표와 정리 표를 비울까요?`;
  $('#fallConfirm').hidden = false; sound.soft();
});
$('#fallNo').addEventListener('click', () => { $('#fallConfirm').hidden = true; sound.soft(); });
$('#fallYes').addEventListener('click', () => {
  if (isLocked()) return;
  for (const h of [10, 20, 30]) { const k = fKey(F.mass, h); delete F.rec[k]; delete F.work[k]; delete F.ek[k]; delete F.correct[k]; }
  F.sel = null; $('#fallConfirm').hidden = true; sound.softLow();
  $('#sumMsg').textContent = '측정 표의 평균이 나온 높이만 쓸 수 있어요.'; $('#sumMsg').className = 'smsg';
  renderMeasure(); renderSummary(); renderJustBox(); updateTransferBtn(); dirty.bars = true; push();
});
$('#summaryTable').addEventListener('input', onCellInput);
$('#summaryTable').addEventListener('keydown', e => { if (e.key === 'Enter') checkSummary(); });
$('#btnCheck').addEventListener('click', checkSummary);

// ── 계산기 ──────────────────────────────────────────────
let calcExpr = '';
function openCalc() {
  if (isLocked()) return;
  const c = $('#calc');
  if (!c.hidden) { closeCalc(); return; }
  c.hidden = false; $('#btnCalc').setAttribute('aria-pressed', 'true'); sound.rise();
  const r = $('#summaryPanel').getBoundingClientRect();
  const cw = 236, chh = 300;
  let left = r.right - cw - 8, top = r.top - chh + 40;
  if (innerWidth < 900) { left = innerWidth - cw - 12; top = Math.max(60, r.top - chh - 6); }
  c.style.left = clamp(left, 8, innerWidth - cw - 8) + 'px';
  c.style.top = clamp(top, 56, innerHeight - chh - 8) + 'px';
  c.style.right = 'auto'; c.style.bottom = 'auto';
}
function closeCalc() { $('#calc').hidden = true; $('#btnCalc').setAttribute('aria-pressed', 'false'); }
function calcEval(expr) {
  const toks = expr.match(/(\d*\.?\d+(?:e[-+]?\d+)?|[+\-*/])/g);
  if (!toks) return null;
  const nums = [], ops = [];
  let expectNum = true, neg = false;
  for (const t of toks) {
    if (expectNum) {
      if (t === '-') { neg = !neg; continue; }
      if ('+*/'.includes(t)) return null;
      nums.push(neg ? -parseFloat(t) : parseFloat(t)); neg = false; expectNum = false;
    } else { ops.push(t); expectNum = true; }
  }
  if (expectNum) ops.pop();
  // × ÷ 먼저
  const n2 = [nums[0]], o2 = [];
  for (let i = 0; i < ops.length; i++) {
    if (nums[i + 1] == null) break;
    if (ops[i] === '*') n2[n2.length - 1] *= nums[i + 1];
    else if (ops[i] === '/') n2[n2.length - 1] /= nums[i + 1];
    else { o2.push(ops[i]); n2.push(nums[i + 1]); }
  }
  let v = n2[0];
  for (let i = 0; i < o2.length; i++) v = o2[i] === '+' ? v + n2[i + 1] : v - n2[i + 1];
  return Number.isFinite(v) ? v : null;
}
const calcShow = s => s.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
const calcFmt = v => String(Math.round(v * 1e9) / 1e9);
$('#btnCalc').addEventListener('click', openCalc);
$('#calcClose').addEventListener('click', () => { closeCalc(); sound.soft(); });
$('#calcKeys').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || isLocked()) return;
  const k = b.dataset.k;
  sound.tick(0.6);
  if (k === 'C') calcExpr = '';
  else if (k === 'B') calcExpr = calcExpr.slice(0, -1);
  else if (k === '=') { const v = calcEval(calcExpr); calcExpr = v == null ? '' : calcFmt(v); if (v == null) { $('#calcOut').textContent = '식을 확인해요'; return; } }
  else if (k === 'sq') {
    const mm = calcExpr.match(/(\d*\.?\d+)$/);
    if (mm) calcExpr = calcExpr.slice(0, -mm[1].length) + calcFmt(parseFloat(mm[1]) ** 2);
  } else {
    if ('+-*/'.includes(k) && /[+\-*/]$/.test(calcExpr) && k !== '-') calcExpr = calcExpr.slice(0, -1);
    if (k === '.') { const last = calcExpr.split(/[+\-*/]/).pop(); if (last.includes('.')) return; }
    if (calcExpr.length < 40) calcExpr += k;
  }
  $('#calcOut').textContent = calcExpr ? calcShow(calcExpr) : '0';
});

// ── 장면 끌기 (실험 2: 추 높이) ──────────────────────────
function fallPointer(e) {
  const r = cvFall.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function overWeight(p) {
  if (!FG || F.phase !== 'hang') return false;
  const { X, Y, ppc } = FG;
  const len = wLen(F.mass);
  return p.x > X(-W_R) - 14 && p.x < X(W_R) + 14 && p.y > Y(F.y + len) - 2 * ppc - 8 && p.y < Y(F.y) + 12;
}
cvFall.addEventListener('pointerdown', e => {
  if (isLocked()) return;
  const p = fallPointer(e);
  if (!overWeight(p)) return;
  F.drag = { id: e.pointerId, y0: p.y, h0: F.y };
  cvFall.setPointerCapture(e.pointerId);
  cvFall.classList.add('dragging');
  sound.click();
  e.preventDefault();
});
cvFall.addEventListener('pointermove', e => {
  const p = fallPointer(e);
  if (F.drag && e.pointerId === F.drag.id && FG) {
    const ny = clamp(F.drag.h0 - (p.y - F.drag.y0) / FG.ppc, 5, 30);
    const snap = [10, 20, 30].reduce((a, b) => (Math.abs(b - ny) < Math.abs(a - ny) ? b : a));
    F.y = ny; dirty.fall = true;
    if (snap !== F.h) { setFallH(snap, true); sound.tick(snap / 30); F.y = ny; }
  } else cvFall.classList.toggle('can-drag', overWeight(p));
});
const endDrag = e => {
  if (!F.drag || e.pointerId !== F.drag.id) return;
  F.drag = null; cvFall.classList.remove('dragging');
  sound.tick(F.h / 30); dirty.fall = true;
};
cvFall.addEventListener('pointerup', endDrag);
cvFall.addEventListener('pointercancel', endDrag);
cvFall.addEventListener('keydown', e => {
  if (isLocked()) return;
  const hs = [10, 20, 30], i = hs.indexOf(F.h);
  if (e.key === 'ArrowUp') { setFallH(hs[Math.min(2, i + 1)]); e.preventDefault(); }
  else if (e.key === 'ArrowDown') { setFallH(hs[Math.max(0, i - 1)]); e.preventDefault(); }
  else if (e.key === 'Enter') { drop(); e.preventDefault(); }
});
cvCart.addEventListener('keydown', e => {
  if (isLocked()) return;
  const ms = [300, 600, 900], vs = [1, 2, 3];
  if (e.key === 'ArrowRight') { setCartSpeed(vs[Math.min(2, vs.indexOf(C.speed) + 1)]); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { setCartSpeed(vs[Math.max(0, vs.indexOf(C.speed) - 1)]); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { setCartMass(ms[Math.min(2, ms.indexOf(C.mass) + 1)]); e.preventDefault(); }
  else if (e.key === 'ArrowDown') { setCartMass(ms[Math.max(0, ms.indexOf(C.mass) - 1)]); e.preventDefault(); }
  else if (e.key === 'Enter') { cartPush(); e.preventDefault(); }
});
cvCart.addEventListener('pointerdown', () => { if (!isLocked()) cvCart.focus(); });

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeCalc(); $('#cartConfirm').hidden = true; $('#fallConfirm').hidden = true; closeMissions(); closeRestart();
    return;
  }
  if (e.code === 'Space') {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'BUTTON' || t.tagName === 'TEXTAREA')) return;
    if (isLocked()) return;
    e.preventDefault();
    setPaused(!S.paused); sound.soft();
  }
});

// 잠금 신호
if (window.SimBridge) SimBridge.onLock = () => {
  closeCalc(); stopEngine();
  $$('#summaryTable .cell').forEach(i => { i.readOnly = true; i.blur(); });
};

// ── 웹앱으로 보내기 ─────────────────────────────────────
function pushState() {
  needPush = false;
  if (!window.SimBridge) { checkMissions(); return; }
  const records = {}, avg = {}, work = {}, ek = {}, corr = {};
  for (const [k, a] of Object.entries(F.rec)) if (a.length) records[k] = a.map(r => r.v);
  for (const k of Object.keys(F.rec)) { const v = avgOf(k); if (v != null) avg[k] = v; }
  for (const [k, s] of Object.entries(F.work)) { const v = num(s); if (v != null) work[k] = v; }
  for (const [k, s] of Object.entries(F.ek)) { const v = num(s); if (v != null) ek[k] = v; }
  for (const [k, c] of Object.entries(F.correct)) corr[k] = { work: !!c.work, ek: !!c.ek };
  if (!isLocked()) SimBridge.setState({
    tab: S.tab,
    cartMassG: C.mass, cartSpeed: C.speed, lastBlockDist: C.lastDist,
    cartTable: { ...C.table }, cartPushes: C.pushes,
    graphX: C.graphX, graphXUsed: [...C.graphXUsed],
    showEkFormula: C.showF, cartEk: C.showF ? r2(cartEk()) : null,
    fallMassG: F.mass, fallHeightCm: F.h, lastMeterSpeed: F.lastMeter,
    fallRecords: records, fallAvg: avg, drops: F.drops,
    bumpHappened: F.bumpHappened, bumpRecorded: F.bumpRecorded, bumpDiscarded: F.bumpDiscarded,
    workInput: work, ekInput: ek, summaryCorrect: corr, unitMistakes: F.unitMistakes,
    transferViewUsed: F.transferUsed, slowMotion: F.slow,
  });
  checkMissions();
  if (!isLocked()) save.saveSoon(snapshot);
}

// ════════════════════════════════════════════════════════
//  미션 (학생 진행 표시 + SimBridge.progress) · 지금 할 일·힌트 · 이어 하기
// ════════════════════════════════════════════════════════
const sfx = {
  mission() { [880, 1319].forEach((f, i) => sound._tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => sound._tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => sound._tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); },
};
const HS = [10, 20, 30];
const hasCart = k => C.table[k] != null;
const avgCount = m => HS.filter(h => avgOf(fKey(m, h)) != null).length;
const okCell = k => !!(F.correct[k] && F.correct[k].work && F.correct[k].ek);
const anyRec = () => Object.values(F.rec).some(a => a && a.length);
const anyAvg = () => Object.keys(F.rec).some(k => avgOf(k) != null);
const fullSum = m => HS.every(h => okCell(fKey(m, h)));

const GROUPS = [
  { tab: 'cart', name: '① 수레와 나무 도막' },
  { tab: 'fall', name: '② 자유 낙하' },
];
const TABNUM = { cart: '①', fall: '②' };
const MISSIONS = [
  { id: 'cFirst', label: '첫밀기', tab: 'cart', text: '수레를 밀어 나무 도막의 이동 거리 재기', ok: () => Object.keys(C.table).length > 0 },
  { id: 'cSpeed', label: '속력바꿈', tab: 'cart', text: '300 g 수레를 1·2·3 m/s로 모두 밀어 보기', ok: () => [1, 2, 3].every(v => hasCart(`300-${v}`)) },
  { id: 'cMass', label: '질량바꿈', tab: 'cart', text: '1 m/s로 300·600·900 g 수레를 모두 밀어 보기', ok: () => [300, 600, 900].every(m => hasCart(`${m}-1`)) },
  { id: 'cGraph', label: '그래프', tab: 'cart', text: '그래프 가로축을 질량·(속력)²으로 바꿔 보기', ok: () => C.graphXUsed.includes('mass') && C.graphXUsed.includes('speed2') },
  { id: 'cFormula', label: '식보기', tab: 'cart', text: '운동 에너지 식 보기를 켜서 수레의 운동 에너지 보기', ok: () => C.showF },
  { id: 'fDrop', label: '첫낙하', tab: 'fall', text: '추를 떨어뜨려 속력 측정기 값을 표에 기록하기', ok: anyRec },
  { id: 'fFive', label: '5회평균', tab: 'fall', text: '한 높이에서 5회 재어 평균 구하기', ok: anyAvg },
  { id: 'fBump', label: '부딪침', tab: 'fall', text: '관에 부딪친 결과는 버리고 다시 재기', ok: () => F.bumpDiscarded > 0 || F.bumpFixed > 0 },
  { id: 'fSum', label: '정리표', tab: 'fall', text: '정리 표에 한 높이의 두 값을 계산해 쓰고 확인하기', ok: () => Object.keys(F.correct).some(okCell) },
  { id: 'fTransfer', label: '전환보기', tab: 'fall', text: '[전환 보기]를 켜고 추 떨어뜨리기', ok: () => F.transferUsed > 0 },
  { id: 'fHeights', label: '세높이', tab: 'fall', text: '같은 추로 10·20·30 cm 모두 평균 구하기', ok: () => avgCount(100) === 3 || avgCount(200) === 3 },
  { id: 'fSumAll', label: '정리완성', tab: 'fall', text: '정리 표 세 높이를 모두 맞게 채우기', ok: () => fullSum(100) || fullSum(200) },
  { id: 'f200', label: '200g', tab: 'fall', text: '200 g 추로도 한 높이에서 5회 재어 평균 구하기', ok: () => avgCount(200) > 0 },
];

/* 힌트 — 무엇을 어떻게만 (정답·결과는 말하지 않음) */
const dropOrRecord = (txt) => F.pending
  ? { target: '#btnRecord', text: '방금 잰 값을 <b>[표에 기록]</b>해요.' }
  : { target: '#btnDrop', text: txt };
const btn = (seg, attr, v) => () => $(`${seg} [data-${attr}="${v}"]`);
function cartRowHint(kind) {
  // kind 'speed': 300 g 고정, 속력 바꾸기 / 'mass': 1 m/s 고정, 질량 바꾸기
  if (kind === 'speed' && C.mass !== 300) return { target: btn('#segCartMass', 'm', 300), text: '수레의 질량을 <b>300 g</b>으로 골라요.' };
  if (kind === 'mass' && C.speed !== 1) return { target: btn('#segCartSpeed', 'v', 1), text: '밀기 속력을 <b>1 m/s</b>로 골라요.' };
  if (!hasCart(`${C.mass}-${C.speed}`)) return { target: '#btnPush', text: '<b>[밀기]</b>를 눌러 나무 도막이 얼마나 밀려나는지 봐요.' };
  if (kind === 'speed') {
    const v = [1, 2, 3].find(x => !hasCart(`300-${x}`));
    return { target: btn('#segCartSpeed', 'v', v), text: '아직 안 민 <b>속력</b>을 골라 다시 밀어요.' };
  }
  const m = [300, 600, 900].find(x => !hasCart(`${x}-1`));
  return { target: btn('#segCartMass', 'm', m), text: '아직 안 민 <b>질량</b>(추 얹기)을 골라 다시 밀어요.' };
}
function sumHint(allH) {
  const m = F.mass;
  const cols = HS.filter(h => avgOf(fKey(m, h)) != null && !okCell(fKey(m, h)));
  if (!cols.length) {
    if (allH) {
      const h = HS.find(x => avgOf(fKey(m, x)) == null);
      if (h != null && h !== F.h && !F.pending) return { target: btn('#segFallH', 'h', h), text: '평균이 아직 없는 <b>높이</b>를 골라 5회 재요.' };
    }
    return dropOrRecord('먼저 측정 표에서 5회 재어 <b>평균</b>을 구해요.');
  }
  const inp = cols.flatMap(h => [`#summaryTable .cell[data-h="${h}"][data-r="work"]`, `#summaryTable .cell[data-h="${h}"][data-r="ek"]`])
    .map(s => $(s)).find(i => i && !i.disabled && (i.value === '' || i.classList.contains('fix')));
  if (inp) return { target: inp, action: 'type', text: '질량은 kg, 거리는 m로 바꿔 <b>계산한 값</b>을 써요. (🧮 계산기를 써도 돼요)' };
  return { target: '#btnCheck', text: '다 썼으면 <b>[계산 확인]</b>을 눌러요.' };
}
const HINTS = {
  cFirst: () => (C.phase !== 'idle'
    ? { target: '#btnPush', text: '<b>[밀기]</b>를 누르고 나무 도막이 멈출 때까지 봐요.' }
    : { target: '#btnPush', text: '질량과 속력을 고르고 <b>[밀기]</b>를 눌러요.' }),
  cSpeed: () => cartRowHint('speed'),
  cMass: () => cartRowHint('mass'),
  cGraph: () => ({ target: btn('#segGraphX', 'x', C.graphXUsed.includes('mass') ? 'speed2' : 'mass'), text: '결과 그래프의 <b>가로축</b> 단추를 바꿔 점이 어떻게 놓이는지 비교해요.' }),
  cFormula: { target: '#btnFormula', text: '<b>[운동 에너지 식 보기]</b>를 눌러 켜요.' },
  fDrop: () => dropOrRecord('높이를 고르고 <b>[떨어뜨리기]</b>를 눌러요.'),
  fFive: () => {
    const n = (F.rec[fKey()] || []).length;
    return dropOrRecord(`같은 높이에서 계속 떨어뜨려 <b>5회</b> 기록해요. (지금 높이 ${n}/5)`);
  },
  fBump: () => {
    if (F.pending && F.pending.bump) return { target: '#justBox', action: 'look', text: '추가 관에 부딪쳤어요. 실험 길잡이대로 이 값을 어떻게 할지 골라요.' };
    const s = F.sel && F.rec[F.sel.key] && F.rec[F.sel.key][F.sel.i];
    if (s && s.bump) return { target: '#btnDelCell', text: '<b>[이 값 지우기]</b>를 눌러요.' };
    const b = $('#measureTable .rec .bang');
    if (b) return { target: b.closest('.rec'), text: '<b>!</b> 표시 칸은 관에 부딪친 값이에요. 눌러서 지워요.' };
    return dropOrRecord('계속 재다가 추가 <b>관에 부딪치면</b> 그 값은 표에 넣지 않아요.');
  },
  fSum: () => sumHint(false),
  fTransfer: () => {
    if (transferOk()) return F.transfer ? { target: '#btnDrop', text: '<b>[떨어뜨리기]</b>를 눌러 두 막대가 차오르는 모습을 봐요.' } : { target: '#btnTransfer', text: '<b>[전환 보기]</b>를 켜요.' };
    const h = HS.find(x => okCell(fKey(F.mass, x)));
    if (h != null) return { target: btn('#segFallH', 'h', h), text: '정리 표를 맞게 쓴 <b>높이</b>를 고르면 [전환 보기]가 열려요.' };
    return sumHint(false);
  },
  fHeights: () => {
    const h = HS.find(x => avgOf(fKey(F.mass, x)) == null);
    if (h != null && h !== F.h && !F.pending && avgOf(fKey()) != null) return { target: btn('#segFallH', 'h', h), text: '평균이 아직 없는 <b>낙하 높이</b>를 골라요.' };
    const n = (F.rec[fKey()] || []).length;
    return dropOrRecord(`이 높이에서 <b>5회</b> 재어 기록해요. (지금 ${n}/5)`);
  },
  fSumAll: () => sumHint(true),
  f200: () => {
    if (F.mass !== 200 && !F.pending) return { target: btn('#segFallMass', 'm', 200), text: '추를 <b>200 g</b>으로 바꿔요.' };
    const n = (F.rec[fKey()] || []).length;
    return dropOrRecord(`200 g 추로 한 높이에서 <b>5회</b> 재어 기록해요. (지금 ${n}/5)`);
  },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
let guide = null;
function progressExtra() {
  const fAvg = Object.keys(F.rec).filter(k => avgOf(k) != null).length;
  return {
    cartCells: `${Object.keys(C.table).length}/9`,
    fallAvgs: `${fAvg}/6`,
    sumOk: `${Object.keys(F.correct).filter(okCell).length}/6`,
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  if (!isLocked()) for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!isLocked() && window.SimBridge) {
      const steps = {}, labels = {};
      MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      SimBridge.progress(steps, labels, progressExtra());
    }
    renderMissions();
  } else if (guide) guide.refresh();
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
  for (const g of GROUPS) {
    const b = $(g.tab === 'cart' ? '#tabCart' : '#tabFall'), d = groupDone(g);
    b.classList.toggle('done', d); b.title = d ? '대미션 완료!' : '';
  }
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
function openMissions() {
  renderMissions();
  const cr = $('#btnMission').getBoundingClientRect();
  const pop = $('#missionPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.style.left = `${Math.round(Math.max(8, cr.left))}px`;
  pop.hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => { const b = e.target.closest('.mitem'); if (!b) return; closeMissions(); setTab(b.dataset.tab); });
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#missionPop, #btnMission')) closeMissions();
  if (!e.target.closest('#restartPop, #btnRestart')) closeRestart();
});

/* 이어 하기 (SimSave, 키 science-sim:save:15-3-3-2-01-old, version 1) */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return {
    tab: S.tab, quality: S.quality, missions: [...MDONE],
    cart: { mass: C.mass, speed: C.speed, table: { ...C.table }, lastKey: C.lastKey, lastDist: C.lastDist, pushes: C.pushes,
      graphX: C.graphX, graphXUsed: [...C.graphXUsed], showF: C.showF },
    fall: { mass: F.mass, h: F.h, slow: F.slow, rec: F.rec, drops: F.drops, bumpAt: F.bumpAt, bumpHappened: F.bumpHappened,
      bumpRecorded: F.bumpRecorded, bumpDiscarded: F.bumpDiscarded, bumpFixed: F.bumpFixed, work: F.work, ek: F.ek, correct: F.correct,
      unitMistakes: F.unitMistakes, transferUsed: F.transferUsed, lastMeter: F.lastMeter },
  };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions && d.cart && d.fall) {
      const c = d.cart, f = d.fall, pick = (v, ok, def) => (ok.includes(v) ? v : def);
      C.mass = pick(c.mass, [300, 600, 900], 300); C.speed = pick(c.speed, [1, 2, 3], 1);
      C.table = c.table || {}; C.lastKey = c.lastKey || null; C.lastDist = c.lastDist ?? null; C.pushes = c.pushes || 0;
      C.graphX = pick(c.graphX, ['mass', 'speed', 'speed2'], 'speed'); C.graphXUsed = Array.isArray(c.graphXUsed) ? c.graphXUsed : ['speed'];
      C.showF = !!c.showF;
      F.mass = pick(f.mass, [100, 200], 100); F.h = pick(f.h, HS, 10); F.slow = f.slow !== false;
      F.rec = f.rec || {}; F.drops = f.drops || 0; F.bumpAt = f.bumpAt || F.bumpAt; F.bumpHappened = !!f.bumpHappened;
      F.bumpRecorded = f.bumpRecorded || 0; F.bumpDiscarded = f.bumpDiscarded || 0; F.bumpFixed = f.bumpFixed || 0;
      F.work = f.work || {}; F.ek = f.ek || {}; F.correct = f.correct || {};
      F.unitMistakes = f.unitMistakes || 0; F.transferUsed = f.transferUsed || 0; F.lastMeter = f.lastMeter ?? null;
      fallSetHang();
      dirty.graph = true;
    }
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() {
  const cr = $('#btnRestart').getBoundingClientRect(), pop = $('#restartPop');
  pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', e => { if (isLocked()) return; e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); });
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', () => {
  if (isLocked()) return;
  // 실험 조작·표만 지우고 미션 완료 기록은 남김
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: S.quality, tab: S.tab, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
});
$('#rsAll').addEventListener('click', () => {
  if (isLocked()) return;
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
});

/* 잠금 뒤에는 저장 내용을 바꾸지 않음 */
let lockedNow = false;
function applyLock(on) {
  if (on === lockedNow) return;
  if (on) { save.saveNow(snapshot); closeMissions(); closeRestart(); }
  lockedNow = on; save.paused = on;
}
new MutationObserver(() => applyLock(isLocked())).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

// ── 반복 ────────────────────────────────────────────────
const fpsMon = new FpsMonitor(() => {
  if (S.quality === 'high') { setQuality('low'); toast('화면이 느려서 그래픽 품질을 낮췄어요 (위쪽 버튼으로 바꿀 수 있어요)'); }
}, { threshold: 32, window: 4 });
const ro = new ResizeObserver(() => { Object.keys(dirty).forEach(k => { dirty[k] = true; }); });
[cvCart, cvGraph, cvFall, cvBars].forEach(c => ro.observe(c));

let last = performance.now();
let lastFallPhase = F.phase;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!document.hidden) fpsMon.update(dt);
  if (!S.paused) { updateCart(dt); updateFall(dt); }
  if (F.phase !== lastFallPhase) { lastFallPhase = F.phase; renderJustBox(); }
  if (S.tab === 'cart') {
    if (dirty.cart) drawCartScene();
    if (dirty.graph) drawGraph();
  } else {
    if (dirty.fall) drawFallScene();
    if (dirty.bars) drawBars();
  }
  if (needPush) pushState();
  requestAnimationFrame(frame);
}

// 시작
const restored = restoreSaved();
renderCartTable(false); updateFormula(); renderMeasure(); renderSummary(); renderJustBox(); updateTransferBtn(); updateSegs();
if (restored && restored.tab === 'fall') setTab('fall', true);
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => S.tab,
  tabButton: t => $(t === 'cart' ? '#tabCart' : '#tabFall'), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => isLocked(),
  onShow: () => { if (!isLocked() && window.SimBridge) SimBridge.setState({ simHints: { ...guide.count } }); },
});
checkMissions(true); pushState(); renderMissions();
const hasData = MDONE.size || Object.keys(C.table).length || Object.keys(F.rec).length;
if (restored && (restored.keepMissions || hasData)) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 확인용
window.__sim = { S, C, F, missions: MDONE, guide, save };
