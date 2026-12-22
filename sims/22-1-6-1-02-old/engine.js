// 22-1-6-1-02-old 공통 입자 엔진 — 2D 원형 입자(청록), 벽과만 탄성 충돌(입자끼리 충돌 무시), 충돌 반짝임
// 온도 일정: 모든 장면·모든 압력에서 같은 빠르기 분포(평균 SPEED, ±20 %)
export const W = 880, H = 620;            // 장면(세계) 좌표 크기
export const SPEED = 160;                 // 평균 빠르기(px/s)
export const PR = 5;                      // 입자 반지름(px) — 장면·압력과 관계없이 늘 같음
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const FONT = "Pretendard, 'Noto Sans KR', 'Malgun Gothic', sans-serif";

export function makeP(x, y) {
  const s = SPEED * (1 + rand(-0.2, 0.2)), a = Math.random() * Math.PI * 2;
  return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s };
}
export function move(p, dt) { p.x += p.vx * dt; p.y += p.vy * dt; }

/** 상자 안에 가두기. 부딪힌 벽 이름('l','r','t','b')을 돌려줌. 벽이 움직여도 위치만 밀어냄(빠르기 그대로) */
export function keepInBox(p, b, r = PR) {
  let w = null;
  if (p.x < b.x0 + r) { p.x = b.x0 + r; p.vx = Math.abs(p.vx); w = 'l'; }
  else if (p.x > b.x1 - r) { p.x = b.x1 - r; p.vx = -Math.abs(p.vx); w = 'r'; }
  if (p.y < b.y0 + r) { p.y = b.y0 + r; p.vy = Math.abs(p.vy); w = 't'; }
  else if (p.y > b.y1 - r) { p.y = b.y1 - r; p.vy = -Math.abs(p.vy); w = 'b'; }
  return w;
}
/** 원 안에 가두기 — 부딪히면 벽 위 점을 돌려줌 */
export function keepInCircle(p, cx, cy, R, r = PR) {
  const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
  if (d <= R - r) return null;
  const nx = dx / d, ny = dy / d;
  p.x = cx + nx * (R - r); p.y = cy + ny * (R - r);
  const dot = p.vx * nx + p.vy * ny;
  if (dot > 0) { p.vx -= 2 * dot * nx; p.vy -= 2 * dot * ny; }
  return { x: cx + nx * R, y: cy + ny * R };
}
/** 원 밖으로 밀어내기 */
export function keepOutCircle(p, cx, cy, R, r = PR) {
  const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
  if (d >= R + r) return false;
  const nx = dx / d, ny = dy / d;
  p.x = cx + nx * (R + r); p.y = cy + ny * (R + r);
  const dot = p.vx * nx + p.vy * ny;
  if (dot < 0) { p.vx -= 2 * dot * nx; p.vy -= 2 * dot * ny; }
  return true;
}

/* ───── 반짝임 ───── */
export class FX {
  constructor() { this.sp = []; }
  clear() { this.sp.length = 0; }
  add(x, y, color = '#7dd3c8', strong = 0.7) { if (this.sp.length < 200) this.sp.push({ x, y, t: 0, c: color, s: strong }); }
  step(dt) { for (const s of this.sp) s.t += dt; this.sp = this.sp.filter(s => s.t < 0.25); }
  draw(g, low) {
    for (const s of this.sp) {
      const k = 1 - s.t / 0.25, rr = (3 + 8 * (1 - k)) * s.s;
      g.globalAlpha = Math.max(0, k);
      g.strokeStyle = s.c; g.lineWidth = s.s > 0.9 ? 2.6 : 1.6;
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 4, c = Math.cos(a), n = Math.sin(a);
        g.moveTo(s.x + c * rr * 0.35, s.y + n * rr * 0.35); g.lineTo(s.x + c * rr, s.y + n * rr);
        g.moveTo(s.x - c * rr * 0.35, s.y - n * rr * 0.35); g.lineTo(s.x - c * rr, s.y - n * rr);
      }
      g.stroke();
      if (!low && s.s > 0.9) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, 2.5 * k + 0.5, 0, 6.283); g.fill(); }
    }
    g.globalAlpha = 1;
  }
}

/* ───── 입자 그리기 (청록 공) ───── */
const sprites = new Map();
function sprite(r, dpr, col, hi) {
  const key = `${r}|${dpr}|${col}`;
  let c = sprites.get(key);
  if (c) return c;
  const sz = Math.ceil(r * 2.4 * dpr) + 4;
  c = document.createElement('canvas'); c.width = c.height = sz;
  const g = c.getContext('2d'), m = sz / 2 / dpr;
  g.scale(dpr, dpr);
  const gr = g.createRadialGradient(m - r * 0.35, m - r * 0.4, r * 0.1, m, m, r);
  gr.addColorStop(0, hi); gr.addColorStop(0.55, col); gr.addColorStop(1, col);
  g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, 6.283); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.8; g.stroke();
  sprites.set(key, c);
  return c;
}
export const TEAL = ['#0f9e94', '#b4f0e8'];
export function drawP(g, p, dpr, low, r = PR, col = TEAL) {
  if (low) { g.fillStyle = col[0]; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill(); return; }
  const sp = sprite(r, dpr, col[0], col[1]), w = sp.width / dpr;
  g.drawImage(sp, p.x - w / 2, p.y - w / 2, w, w);
}

/* ───── 그리기 도우미 ───── */
export function roundRect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function tag(g, x, y, text, opt = {}) {
  g.save();
  g.font = `${opt.w || 700} ${opt.fs || 15}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(text).width + (opt.pad || 16), h = (opt.fs || 15) + 10;
  let cx = x;
  if (opt.align === 'left') cx = x + tw / 2; else if (opt.align === 'right') cx = x - tw / 2;
  if (opt.bg !== null) {
    g.fillStyle = opt.bg || 'rgba(255,255,255,.94)'; roundRect(g, cx - tw / 2, y - h / 2, tw, h, h / 2); g.fill();
    if (opt.border) { g.strokeStyle = opt.border; g.lineWidth = 1.3; g.stroke(); }
  }
  g.fillStyle = opt.ink || '#1f2937'; g.fillText(text, cx, y + 0.5);
  g.restore();
}
export function arrow(g, x0, y0, x1, y1, color, w = 3) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = Math.min(12, L * 0.5);
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * h * 0.6, y1 - uy * h * 0.6); g.stroke();
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * h - uy * h * 0.6, y1 - uy * h + ux * h * 0.6);
  g.lineTo(x1 - ux * h + uy * h * 0.6, y1 - uy * h - ux * h * 0.6); g.closePath(); g.fill();
}
/** 바늘 압력계. v=값, max=눈금 끝, step=숫자 간격 */
export function gauge(g, x, y, R, v, max, step, label, opt = {}) {
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  g.save();
  g.fillStyle = '#fff'; g.strokeStyle = opt.ring || '#475569'; g.lineWidth = 4;
  if (!opt.low) { g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 8; g.shadowOffsetY = 2; }
  g.beginPath(); g.arc(x, y, R, 0, 6.283); g.fill(); g.shadowColor = 'transparent'; g.stroke();
  g.font = `700 ${Math.round(R * 0.2)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= max; i += step / 2) {
    const a = a0 + (a1 - a0) * i / max, big = Math.abs(i / step - Math.round(i / step)) < 1e-6;
    g.strokeStyle = '#64748b'; g.lineWidth = big ? 2 : 1;
    g.beginPath(); g.moveTo(x + Math.cos(a) * R * (big ? 0.76 : 0.82), y + Math.sin(a) * R * (big ? 0.76 : 0.82));
    g.lineTo(x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.92); g.stroke();
    if (big) { g.fillStyle = '#334155'; g.fillText(String(i), x + Math.cos(a) * R * 0.58, y + Math.sin(a) * R * 0.58); }
  }
  if (opt.unit) { g.fillStyle = '#64748b'; g.font = `700 ${Math.round(R * 0.18)}px ${FONT}`; g.fillText(opt.unit, x, y + R * 0.42); }
  const a = a0 + (a1 - a0) * clamp(v / max, 0, 1.02);
  g.strokeStyle = opt.needle || '#dc2626'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R * 0.84, y + Math.sin(a) * R * 0.84); g.stroke();
  g.fillStyle = '#111827'; g.beginPath(); g.arc(x, y, 4, 0, 6.283); g.fill();
  if (label) tag(g, x, y + R + 18, label, { fs: 15, border: opt.ring || '#475569', w: 800 });
  g.restore();
}
/** 빈 곳 무작위 위치 */
export function spawnIn(ok, x0, y0, x1, y1, tries = 300) {
  for (let i = 0; i < tries; i++) { const x = rand(x0, x1), y = rand(y0, y1); if (ok(x, y)) return { x, y }; }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

/** 단조 3차 보간(Fritsch–Carlson) — 점 [{x,y}](x 오름차순) → t(0~1)까지 그린 경로의 점 목록 */
export function monoCurve(pts, seg = 24) {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const dx = [], m = [], d = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1].x - pts[i].x; d[i] = (pts[i + 1].y - pts[i].y) / (dx[i] || 1e-9); }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const t = k / seg, h = dx[i], t2 = t * t, t3 = t2 * t;
      const y = (2 * t3 - 3 * t2 + 1) * pts[i].y + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1].y + (t3 - t2) * h * m[i + 1];
      out.push({ x: pts[i].x + t * h, y });
    }
  }
  out.push(pts[n - 1]);
  return out;
}

/** 작은 그래프(가로 압력·세로 부피) 그리기. ax = {x0,x1,y0,y1, xs, ys, xl, yl, xt:[], yt:[]} */
export function plot(g, box, ax, sets, opt = {}) {
  const { x, y, w, h } = box;
  const px = v => x + (v - ax.x0) / (ax.x1 - ax.x0) * w, py = v => y + h - (v - ax.y0) / (ax.y1 - ax.y0) * h;
  const fs = opt.fs || 13;
  g.save();
  g.fillStyle = opt.bg || '#fff'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 1;
  g.font = `600 ${fs}px ${FONT}`; g.fillStyle = '#475569';
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (const t of ax.xt) { g.beginPath(); g.moveTo(px(t), y); g.lineTo(px(t), y + h); g.stroke(); g.fillText(String(t), px(t), y + h + 4); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (const t of ax.yt) { g.beginPath(); g.moveTo(x, py(t)); g.lineTo(x + w, py(t)); g.stroke(); g.fillText(String(t), x - 5, py(t)); }
  g.strokeStyle = '#334155'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.lineTo(x + w, y + h); g.stroke();
  g.fillStyle = '#334155'; g.font = `700 ${fs}px ${FONT}`;
  g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText(ax.xl, x + w, y + h + fs + 8);
  g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(ax.yl, x - (opt.ylPad ?? 30), y - 6);
  // 데이터
  g.beginPath(); g.rect(x - 8, y - 8, w + 16, h + 16); g.clip();
  for (const s of sets) {
    const pts = s.pts.filter(p => p.x != null && p.y != null).sort((a, b) => a.x - b.x);
    if (s.curve && pts.length >= 2) {
      const c = monoCurve(pts.map(p => ({ x: p.x, y: p.y })));
      const nn = Math.max(1, Math.round(c.length * clamp(s.curve, 0, 1)));
      g.strokeStyle = s.color; g.lineWidth = s.lw || 3; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); c.slice(0, nn).forEach((p, i) => (i ? g.lineTo(px(p.x), py(p.y)) : g.moveTo(px(p.x), py(p.y)))); g.stroke();
    }
    if (s.dash) {
      g.setLineDash([4, 4]); g.strokeStyle = s.color; g.lineWidth = 1.2;
      for (const p of pts) { g.beginPath(); g.moveTo(x, py(p.y)); g.lineTo(px(p.x), py(p.y)); g.lineTo(px(p.x), y + h); g.stroke(); }
      g.setLineDash([]);
    }
    for (const p of pts) {
      g.fillStyle = s.dot || s.color; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(px(p.x), py(p.y), s.r || 5, 0, 6.283); g.fill(); g.stroke();
    }
  }
  g.restore();
  return { px, py };
}
