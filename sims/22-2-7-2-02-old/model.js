// 22-2-7-2-02-old 전하의 이동 — 화면 배치(기하)와 모형 수식
// 모든 길이는 캔버스 CSS 픽셀, 물 높이는 cm.

export const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
export const r1 = v => Math.round(v * 10) / 10;

/* ───── 네모난 고리 회로 길: 왼쪽 위 모서리에서 시작해 시계 방향(화면 기준)으로 s가 늘어남 ───── */
export function makeLoop(l, t, r, b) {
  const w = r - l, h = b - t, L = 2 * (w + h);
  const wrap = s => ((s % L) + L) % L;
  const at = s0 => {
    let s = wrap(s0);
    if (s < w) return { x: l + s, y: t, tx: 1, ty: 0, edge: 'top' };
    s -= w; if (s < h) return { x: r, y: t + s, tx: 0, ty: 1, edge: 'right' };
    s -= h; if (s < w) return { x: r - s, y: b, tx: -1, ty: 0, edge: 'bottom' };
    s -= w; return { x: l, y: b - s, tx: 0, ty: -1, edge: 'left' };
  };
  /** 점에서 가장 가까운 길 위 위치 {s, d} */
  const nearest = (px, py) => {
    const c = [
      { s: clampN(px - l, 0, w), d: Math.hypot(px - clampN(px, l, r), py - t) },
      { s: w + clampN(py - t, 0, h), d: Math.hypot(px - r, py - clampN(py, t, b)) },
      { s: w + h + clampN(r - px, 0, w), d: Math.hypot(px - clampN(px, l, r), py - b) },
      { s: 2 * w + h + clampN(b - py, 0, h), d: Math.hypot(px - l, py - clampN(py, t, b)) },
    ];
    return c.reduce((a, x) => (x.d < a.d ? x : a));
  };
  return { l, t, r, b, w, h, L, at, wrap, nearest, cx: (l + r) / 2, cy: (t + b) / 2 };
}
/** s가 [a, b] 구간(고리를 감아 도는 것 포함) 안인지 */
export function inSpan(loop, s, a, b) {
  const L = loop.L; s = loop.wrap(s); a = loop.wrap(a); b = loop.wrap(b);
  return a <= b ? s >= a && s <= b : s >= a || s <= b;
}

/* ───── ① 회로판: 자리 6칸 (위 왼쪽·위 오른쪽·오른쪽·아래 오른쪽·아래 왼쪽·왼쪽) ───── */
export const SLOT_NAMES = ['위 왼쪽', '위 오른쪽', '오른쪽', '아래 오른쪽', '아래 왼쪽', '왼쪽'];
export function geo1(W, H) {
  const portrait = W / H < 1.15;
  const lw = Math.min(W * (portrait ? 0.74 : 0.7), H * 1.5);
  const lh = Math.min(H * 0.6, lw * 0.66);
  const cx = W / 2, cy = H * 0.54;
  const loop = makeLoop(cx - lw / 2, cy - lh / 2, cx + lw / 2, cy + lh / 2);
  const SL = Math.min(lw * 0.27, lh * 0.52, 150);
  const w = loop.w, h = loop.h;
  const sc = [w * 0.27, w * 0.73, w + h / 2, w + h + w * 0.27, w + h + w * 0.73, 2 * w + h + h / 2];
  const slots = sc.map((s, i) => {
    const p = loop.at(s);
    return { i, s, x: p.x, y: p.y, tx: p.tx, ty: p.ty, nx: p.ty, ny: -p.tx, a: s - SL / 2, b: s + SL / 2, horiz: p.ty === 0 };
  });
  const k = SL / 130;
  return { W, H, loop, slots, SL, k, chip: { x: loop.r, y: Math.max(16, loop.t - 58 * Math.max(0.8, k)) } };
}
/** ① 전지 ⟲ 단추 위치(전지 가운데에서 고리 안쪽으로) */
export function flipBtnPos(G, slot) {
  const d = 40 * Math.max(0.85, G.k);
  return { x: slot.x - slot.nx * d, y: slot.y - slot.ny * d, r: 19 };
}

/* ───── ② 표준 회로: 왼쪽 세로 전지((+) 위), 위 스위치, 아래 전구, 오른쪽 전선 ───── */
export function geo2(W, H) {
  const portrait = W / H < 1.25;
  const loop = makeLoop(W * 0.08, H * 0.2, W * (portrait ? 0.53 : 0.55), H * 0.8);
  const w = loop.w, h = loop.h, L = loop.L;
  const k = clampN(Math.min(w / 330, h / 300), 0.7, 1.25);
  const sw = { s: w / 2, half: Math.min(w * 0.16, 56 * k) };
  const bulb = { s: w + h + w / 2, half: 30 * k };
  const bat = { s: 2 * w + h + h / 2, half: Math.min(h * 0.2, 58 * k) };
  const R = Math.min(W * 0.2, H * 0.3, 130);
  const Z = { x: Math.min(W - R - 14, W * 0.785), y: Math.max(R + 14, H * 0.37), R };
  return { W, H, loop, k, sw, bulb, bat, Z, N: 40, L };
}
/** ② 길 위 위치 → 구간 이름과 전구 앞/뒤 (전류는 시계 방향: (+)극 → 스위치 → 전구 → (−)극) */
export function zone2(G, s) {
  const { loop, sw, bulb, bat } = G;
  s = loop.wrap(s);
  if (inSpan(loop, s, bulb.s + bulb.half, bat.s - bat.half)) return { name: '전구와 전지 (−)극 사이 전선', side: '전구 뒤' };
  if (inSpan(loop, s, sw.s + sw.half, bulb.s - bulb.half)) return { name: '스위치와 전구 사이 전선', side: '전구 앞' };
  if (inSpan(loop, s, bat.s + bat.half, sw.s - sw.half)) return { name: '전지 (+)극과 스위치 사이 전선', side: '전구 앞' };
  return { name: '', side: '' };
}
/** ② 부품 위가 아닌 전선 위인지 (여유 m px) */
export function onWire2(G, s, m = 10) {
  const { loop, sw, bulb, bat } = G;
  return ![sw, bulb, bat].some(c => inSpan(loop, s, c.s - c.half - m, c.s + c.half + m));
}
/** 부품 위에 놓으려 하면 가장 가까운 전선 쪽으로 밀어냄 */
export function snapWire2(G, s) {
  const { loop } = G;
  s = loop.wrap(s);
  for (const c of [G.sw, G.bulb, G.bat]) {
    const m = 14;
    if (inSpan(loop, s, c.s - c.half - m, c.s + c.half + m)) {
      const d = loop.wrap(s - c.s + loop.L / 2) - loop.L / 2;   // 부품 가운데에서 떨어진 거리(부호)
      return loop.wrap(c.s + (d < 0 ? -(c.half + m + 2) : c.half + m + 2));
    }
  }
  return s;
}

/* ───── ③ 물통 2개 ───── */
export const TANK_MAX = 26;   // 물통 높이(cm)
export function geo3t(W, H) {
  const portrait = W / H < 1.25;
  const bottom = H * 0.86, top = H * 0.2;
  const cm = (bottom - top) / TANK_MAX;
  const tw = Math.min(W * 0.13, 104);
  const xL = W * (portrait ? 0.24 : 0.22), xR = W * (portrait ? 0.6 : 0.56);
  return { W, H, bottom, top, cm, tw, xL, xR, pipeY: bottom - 14, pumpX: Math.min(W - 40, xR + tw / 2 + W * 0.13), overY: H * 0.09 };
}
/** ③ 물 흐름 장치(왼쪽) + 전기 회로(오른쪽) */
export function geo3r(W, H) {
  const portrait = W / H < 1.25;
  const u = { l: W * 0.12, r: W * 0.33, t: H * 0.14, b: H * 0.3 };     // 위 수조
  const lo = { l: W * 0.07, r: W * 0.47, t: H * 0.73, b: H * 0.9 };   // 아래 수조
  const wheel = { x: W * 0.39, y: H * 0.5, R: Math.min(H * 0.11, W * 0.075) };
  const pipeX = W * 0.04;
  const valve = { x: pipeX, y: H * 0.42 };
  const pump = { x: pipeX, y: H * 0.62 };
  const loop = makeLoop(W * (portrait ? 0.62 : 0.63), H * 0.3, W * 0.92, H * 0.72);
  const w = loop.w, h = loop.h;
  const k = clampN(Math.min(w / 300, h / 280), 0.55, 1);
  return {
    W, H, u, lo, wheel, pipeX, valve, pump, loop, k,
    sw: { s: w / 2, half: Math.min(w * 0.17, 44 * k) }, bulb: { s: w + h + w / 2, half: 26 * k }, bat: { s: 2 * w + h + h / 2, half: Math.min(h * 0.22, 48 * k) },
  };
}

/* ───── 물 모형 (설계서 '화면 수치와 공식') ───── */
export const K_FLOW = 0.8;          // dhL/dt = −k(hL − hR) (1/s)
export const PUMP_DH = 8;           // 펌프가 유지하는 높이차 목표(cm)
/** 물통 2개 한 걸음: 집게 열림이면 흐름, 펌프는 높이차를 8 cm 쪽으로 */
export function stepTanks(w, dt) {
  if (!w.clamp) return 0;
  let flow = K_FLOW * (w.hL - w.hR);                       // 왼쪽 → 오른쪽 흐름 (cm/s, 높이 기준)
  let pump = 0;
  if (w.pump) pump = Math.max(0, K_FLOW * (w.hL - w.hR) + K_FLOW * (PUMP_DH - (w.hL - w.hR)));
  if (w.hL >= TANK_MAX - 0.6) pump = Math.min(pump, Math.max(0, flow));   // 넘치지 않게
  if (w.hR - (pump - flow) * dt < 0.5) pump = flow;                       // 오른쪽 물이 바닥나지 않게
  const d = (-flow + pump) * dt;
  w.hL += d; w.hR -= d;
  if (!w.pump && Math.abs(w.hL - w.hR) < 0.05) { const m = (w.hL + w.hR) / 2; w.hL = m; w.hR = m; }
  return flow;
}
