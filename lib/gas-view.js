// 기체 단원 공통 — 880×600 가상 좌표(바닥 y = 560)를 화면에 맞춰 늘리는 보기
import { rand, makeP, airKind } from './gas.js';
export const FLOOR = 560;
export class GasView {
  constructor(W, low = 14) { this.W = W; this.low = low; this.fit(); }
  fit() { const W = this.W, y1 = W.ty + this.low * W.k, s = this.s = Math.min(W.W / 880, (y1 - W.top + 16) / FLOOR); this.ox = W.W / 2 - 440 * s; this.oy = y1 - FLOOR * s; }
  P(x, y) { return { x: this.ox + x * this.s, y: this.oy + y * this.s }; }
  U(x, y) { return { x: (x - this.ox) / this.s, y: (y - this.oy) / this.s }; }
  box() { return { x0: -this.ox / this.s, x1: (this.W.W - this.ox) / this.s, y0: (this.W.top - 26 - this.oy) / this.s }; }
  /** 화면 가장자리·바닥에서 되튀기 */
  cage(p, r) { const b = this.box(); if (p.x < b.x0 + r) { p.x = b.x0 + r; p.vx = Math.abs(p.vx); } else if (p.x > b.x1 - r) { p.x = b.x1 - r; p.vx = -Math.abs(p.vx); } if (p.y < b.y0 + r) { p.y = b.y0 + r; p.vy = Math.abs(p.vy); } else if (p.y > FLOOR - r) { p.y = FLOOR - r; p.vy = -Math.abs(p.vy); } }
  /** 넓이 10만마다 per개 */
  count(per) { const b = this.box(); return Math.round(Math.min(330, per * (b.x1 - b.x0) * (FLOOR - b.y0) / 1e5)); }
  scatter(n, ok) { const b = this.box(), a = []; for (let i = 0, g = 0; i < n && g < 20000; g++) { const x = rand(b.x0 + 8, b.x1 - 8), y = rand(b.y0 + 8, FLOOR - 8); if (!ok(x, y)) continue; a.push(makeP(x, y, airKind())); i++; } return a; }
  begin(c) { c.save(); c.translate(this.ox, this.oy); c.scale(this.s, this.s); }
}
