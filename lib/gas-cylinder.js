// 기체 단원 공통 — 피스톤 물리: 입자 충돌로 움직이는 피스톤(2D)
// - 원통 속 공기 입자(맥스웰 빠르기)가 피스톤 아랫면에 부딪히면 충격량(2mv)을 줘 피스톤을 밀어 올림.
// - 피스톤 위에서는 용기 밖 압력 × 피스톤 너비만큼 일정한 힘이 내리누름. 피스톤에는 마찰(감쇠)이 있음.
// - 온도 일정: 원통 바닥·옆벽은 일정한 온도의 벽(부딪힌 입자를 같은 온도 빠르기로 내보냄).
// - 평형: 안쪽 입자 충돌로 미는 압력 = 용기 밖에서 가해지는 압력. 입자 수가 유한해서 피스톤이 조금씩 들썩임(모형의 한계).
import { KT, speedSample } from './gas-membrane.js';

// 온도가 일정한 벽(원통 바닥·옆벽): 부딪힌 입자를 같은 온도의 빠르기로 다시 내보냄(벽 쪽 성분은 레일리, 벽과 나란한 성분은 정규 분포)
let SIG = Math.sqrt(KT);             // 공기(질량 1)의 σ
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.PI * 2 * Math.random());
const TF = 0.5; let CF = 4; let THERMAL_PISTON = true;              // 충돌 힘을 평균하는 시간(s), 마찰 세기 — 피스톤이 들썩이는 빠르기를 줄여 평형 부피가 4·2·1 L에 ±2 % 안으로 맞음
const outward = () => Math.min(SIG * Math.sqrt(-2 * Math.log(1 - Math.random())), 3 * SIG);

export class Cylinder {
  /** o: { x0, x1, bot, lpx(1 L 높이 px), n(입자 수), r(입자 반지름), vMax(L, 처음 기준 부피 = 1 기압 부피) } */
  constructor(o) {
    Object.assign(this, o);
    if (o.cf) CF = o.cf; if (o.tp != null) THERMAL_PISTON = o.tp;
    this.kt = KT * (o.spd || 1) ** 2;               // 이 장면 온도(빠르기 배수 spd)
    SIG = Math.sqrt(this.kt);
    this.w = o.x1 - o.x0 - 2 * o.r;                 // 입자 중심이 움직이는 너비
    this.P1 = o.n * this.kt / (this.w * o.vMax * o.lpx);  // 1 기압(입자 충돌 압력, 2D) — 1 기압에서 부피 vMax
    this.M = o.M || 20;                                     // 피스톤 질량(입자 질량 1 기준)
    this.y = o.bot - o.vMax * o.lpx - 2 * o.r;       // 피스톤 아랫면 y
    this.v = 0;
    this.parts = [];
    this.meas = { imp: 0, t: 0, hits: 0 };
    this.pin = this.P1;                              // 잰 안쪽 압력(움직이는 평균)
  }
  /** 온도 바꾸기: f = 처음 온도에 대한 절대 온도 비(누르는 압력 P1은 그대로) */
  setT(f) {
    const s = Math.sqrt(f / (this.f || 1)); if (s === 1) return; this.f = f; SIG = Math.sqrt(this.kt * f); for (const p of this.parts) { p.vx *= s; p.vy *= s; }
  }
  /** 부피(L) — 입자 중심이 닿는 높이 기준 */
  vol(y = this.y) { return (this.bot - y - 2 * this.r) / this.lpx; }
  yFor(V) { return this.bot - V * this.lpx - 2 * this.r; }
  fill() {
    this.parts = [];
    for (let i = 0; i < this.n; i++) {
      const x = this.x0 + this.r + Math.random() * this.w, y = this.y + this.r + Math.random() * (this.bot - this.y - 2 * this.r);
      const v = speedSample() * (this.spd || 1), a = Math.random() * Math.PI * 2; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, m: 1 });
    }
  }
  /** 한 걸음. pOut = 용기 밖 압력(기압). 피스톤에 부딪힌 입자 수를 돌려줌 */
  step(dt, pOut, onHit) {
    if (!(dt > 0)) return 0;   // 잠깐 멈춤
    const r = this.r, F = pOut * this.P1 * this.w;
    let hits = 0; this.stepImp = 0;
    for (const p of this.parts) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < this.x0 + r) { p.x = this.x0 + r; p.vx = outward(); p.vy = SIG * gauss(); }
      else if (p.x > this.x1 - r) { p.x = this.x1 - r; p.vx = -outward(); p.vy = SIG * gauss(); }
      if (p.y > this.bot - r) { p.y = this.bot - r; p.vy = -outward(); p.vx = SIG * gauss(); }
      if (p.y < this.y + r) {
        p.y = this.y + r;
        const vrel = p.vy - this.v;                  // 피스톤에 대한 상대 속도(위로 움직이면 음수)
        if (vrel < 0) {
          const vy0 = p.vy;
          if (THERMAL_PISTON) { p.vy = this.v + outward(); p.vx = SIG * gauss(); }   // 피스톤 면도 일정한 온도
          else p.vy = this.v - vrel;
          const J = p.m * (p.vy - vy0);              // 피스톤을 위로 미는 충격량(입자 운동량 변화)
          this.stepImp += J; this.meas.imp += J; hits++;
          if (onHit) onHit(p);
        }
      }
    }
    // 피스톤: 입자 충돌로 위로 미는 힘(짧은 시간 평균 — 무거운 피스톤은 충돌 하나하나보다 그 평균에 반응) − 밖에서 누르는 힘 − 마찰
    this.fIn = this.fIn == null ? F : this.fIn + (this.stepImp / dt - this.fIn) * (1 - Math.exp(-dt / TF));
    const h = Math.max(20, this.bot - this.y), k = F / h, c = CF * Math.sqrt(k * this.M);
    this.v += ((F - this.fIn) / this.M - c / this.M * this.v) * dt;
    this.y += this.v * dt;
    const yMin = this.bot - 4.6 * this.lpx, yMax = this.bot - 0.35 * this.lpx;
    if (this.y < yMin) { this.y = yMin; this.v = Math.max(0, this.v); }
    if (this.y > yMax) { this.y = yMax; this.v = Math.min(0, this.v); }
    // 잰 압력(움직이는 평균, 기압)
    const m = this.meas; m.t += dt;
    if (m.t >= 0.25) { this.pin += (m.imp / (this.w * m.t) - this.pin) * (1 - Math.exp(-m.t / 1.5)); m.imp = 0; m.t = 0; }
    return hits;
  }
  pinAtm() { return this.pin / this.P1; }
}
