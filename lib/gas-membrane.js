// 기체 단원 공통 — 풍선 고무막 물리 — 입자 충돌로 움직이는 탄성 고무막(2D)

// - 고무막: 중심에서 방향이 고정된 마디 K개(반지름만 움직임). 이웃 마디끼리 '늘어난 고무'처럼 당김(탄성) + 매끄럽게 하는 굽힘 힘 + 감쇠.
// - 풍선 속 입자·유리 종 속 공기 입자가 고무막에 부딪히면 그 자리 마디에 충격량(2mv)을 줌 → 부딪힌 쪽에서 살짝 움푹.
// - 평형: 풍선 속 입자 충돌로 미는 압력 = 유리 종 속 공기 입자 충돌로 미는 압력 + 고무가 줄어들려는 탄성 압력.
// - 온도 일정: 모든 입자가 같은 질량·같은 빠르기 분포(2차원 맥스웰 분포). 충돌해도 빠르기 크기는 그대로.
export const TAU = Math.PI * 2;
export const MEAN_SPEED = 150;                                   // 입자 평균 빠르기(px/s)
export const KT = (MEAN_SPEED / Math.sqrt(Math.PI / 2)) ** 2;     // 질량 1 기준 kT (= m σ²)
export const PR = 4;                                             // 충돌에 쓰는 입자 반지름(px)

const K = 64;                 // 고무막 마디 수
const DTH = TAU / K;
const SEG = 2 * Math.sin(Math.PI / K);  // 반지름 1일 때 마디 사이 거리
const NODE_M = 13;            // 마디 질량(작을수록 충돌에 크게 움푹)
const DAMP = 9.0;             // 이웃과 다르게 떨리는 움직임 감쇠(1/s)
const DAMP_G = 1.8;           // 풍선 전체가 커지고 작아지는 움직임 감쇠(1/s) — 만들 때 damp로 바꿀 수 있음
const BEND = 800;             // 굽힘(매끄럽게)
const RMIN = 24, RMAX = 140;

/** 2차원 맥스웰(레일리) 분포 빠르기 */
export function speedSample() {
  const s = Math.sqrt(KT), u = 1 - Math.random();
  return Math.min(s * Math.sqrt(-2 * Math.log(u)), 3.0 * s);
}
export function setMaxwell(p) {
  const v = speedSample(), a = Math.random() * TAU;
  p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
  return p;
}

/**
 * o: { cx, cy, R1(1 기압일 때 평형 반지름), Rrest(고무가 안 늘어난 반지름), elFrac(1 기압 평형에서 탄성 압력 ÷ 바깥 압력),
 *      aOut(R)(풍선 반지름 R일 때 유리 종 속 공기가 쓸 수 있는 넓이), nOut0(1 기압일 때 유리 종 속 공기 입자 수) }
 */
export class Membrane {
  constructor(o) {
    Object.assign(this, o);
    this.r = new Float64Array(K).fill(o.R1);
    this.v = new Float64Array(K);
    this.cs = []; this.sn = [];
    for (let i = 0; i < K; i++) { this.cs.push(Math.cos(i * DTH)); this.sn.push(Math.sin(i * DTH)); }
    this.F = new Float64Array(K);
    this.setN(o.nOut0);
    this.meas = { pin: 0, pout: 0, t: 0 };
    this.ema = { pin: (1 + o.elFrac) * this.P0, pout: this.P0, el: o.elFrac * this.P0 };
    this.per = TAU * o.R1;
  }
  /** 1 기압 기준 입자 수를 바꿈(그래픽 품질) — 같은 압력이면 크기도 같음 */
  setN(nOut0) {
    this.nOut0 = nOut0;
    this.P0 = nOut0 * KT / this.aOut(this.R1);            // 1 기압일 때 공기 입자 충돌 압력
    this.L0 = this.Rrest * SEG;
    const T1 = this.elFrac * this.P0 * this.R1;           // 원에서 탄성 압력 = 장력 ÷ 반지름
    this.kap = T1 / (this.R1 * SEG - this.L0);            // 고무 장력 상수
    this.nIn = Math.round((1 + this.elFrac) * this.P0 * this.aIn(this.R1) / KT);
  }
  aIn(R) { return Math.PI * (R - PR) ** 2; }
  /** 탄성 압력(원 모양일 때) */
  elP(R) { return Math.max(0, this.kap * (R * SEG - this.L0)) / R; }
  /** 유리 종 압력 비율 f(=지금 ÷ 1 기압)에서의 평형 반지름(원 모양으로 계산) */
  eqR(f) {
    let lo = RMIN, hi = RMAX;
    for (let i = 0; i < 60; i++) {
      const R = (lo + hi) / 2;
      if (this.nIn * KT / this.aIn(R) > f * this.P0 + this.elP(R)) lo = R; else hi = R;
    }
    return (lo + hi) / 2;
  }
  /** 유리 종 압력 비율 f일 때 공기 입자 수(평형 크기에서 밀도가 f배) */
  nOutFor(f) { return Math.round(f * this.P0 * this.aOut(this.eqR(f)) / KT); }

  meanR() { let s = 0; for (let i = 0; i < K; i++) s += this.r[i]; return s / K; }
  area() { let a = 0; for (let i = 0; i < K; i++) a += 0.5 * this.r[i] * this.r[(i + 1) % K] * Math.sin(DTH); return a; }
  /** 넓이가 같은 원의 반지름(움푹 들어간 곳까지 반영한 풍선 크기) */
  effR() { return Math.sqrt(this.area() / Math.PI); }
  setR(R) { this.r.fill(R); this.v.fill(0); }
  pt(i) { return { x: this.cx + this.r[i] * this.cs[i], y: this.cy + this.r[i] * this.sn[i] }; }
  get K() { return K; }
  /** 각도 방향의 고무막 반지름·바깥 방향 법선 */
  local(dx, dy) {
    let a = Math.atan2(dy, dx); if (a < 0) a += TAU;
    const f = a / DTH, i = Math.floor(f) % K, j = (i + 1) % K, t = f - Math.floor(f);
    const ri = this.r[i], rj = this.r[j];
    const rm = ri + (rj - ri) * t;
    const xi = ri * this.cs[i], yi = ri * this.sn[i], xj = rj * this.cs[j], yj = rj * this.sn[j];
    let nx = yj - yi, ny = -(xj - xi); const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }
    return { i, j, t, rm, nx, ny };
  }
  /** 충격량 J(바깥 방향 +)를 마디 i,j에 나눠 줌 */
  kick(l, J) {
    const ji = J * (1 - l.t) * (l.nx * this.cs[l.i] + l.ny * this.sn[l.i]), jj = J * l.t * (l.nx * this.cs[l.j] + l.ny * this.sn[l.j]);
    this.v[l.i] += ji / NODE_M; this.v[l.j] += jj / NODE_M;
    return ji + jj;
  }
  /** 고무막 한 걸음. 돌려주는 값 = 지금 모양의 탄성 압력 */
  /** 한 번에 넘기는 시간이 길면(느린 기기) 막이 떨려 튀므로 1/90초 아래로 나눔 */
  stepMem(dt) { const n = Math.max(1, Math.ceil(dt * 90)); let t = 0; for (let i = 0; i < n; i++) t += this.sub(dt / n); return t / n; }
  sub(dt) {
    const r = this.r, v = this.v, F = this.F; F.fill(0);
    for (let i = 0; i < K; i++) {
      const j = (i + 1) % K;
      const xi = r[i] * this.cs[i], yi = r[i] * this.sn[i], xj = r[j] * this.cs[j], yj = r[j] * this.sn[j];
      const dx = xj - xi, dy = yj - yi, L = Math.hypot(dx, dy) || 1;
      const T = Math.max(0, this.kap * (L - this.L0));
      const ux = dx / L * T, uy = dy / L * T;
      F[i] += ux * this.cs[i] + uy * this.sn[i];
      F[j] -= ux * this.cs[j] + uy * this.sn[j];
    }
    let ften = 0; for (let i = 0; i < K; i++) ften -= F[i];
    let vm = 0; for (let i = 0; i < K; i++) vm += v[i]; vm /= K;
    for (let i = 0; i < K; i++) {
      F[i] += BEND * (r[(i + K - 1) % K] + r[(i + 1) % K] - 2 * r[i]);
      v[i] += (F[i] / NODE_M - DAMP * (v[i] - vm) - (this.damp ?? DAMP_G) * vm) * dt;
    }
    let per = 0;
    for (let i = 0; i < K; i++) {
      r[i] += v[i] * dt;
      if (r[i] < RMIN) { r[i] = RMIN; v[i] = Math.max(0, v[i]); }
      if (r[i] > RMAX) { r[i] = RMAX; v[i] = Math.min(0, v[i]); }
    }
    for (let i = 0; i < K; i++) { const j = (i + 1) % K; per += Math.hypot(r[j] * this.cs[j] - r[i] * this.cs[i], r[j] * this.sn[j] - r[i] * this.sn[i]); }
    this.per = per;
    return ften / per;
  }
  un(l) { return this.v[l.i] * (1 - l.t) * (l.nx * this.cs[l.i] + l.ny * this.sn[l.i]) + this.v[l.j] * l.t * (l.nx * this.cs[l.j] + l.ny * this.sn[l.j]); }
  /** 움직이는 벽에서 되튀기(상대 속도 반전) — 온도 일정: 빠르기 크기는 그대로 */
  bounce(p, l, vrel) {
    const sp = Math.hypot(p.vx, p.vy);
    p.vx -= 2 * vrel * l.nx; p.vy -= 2 * vrel * l.ny;
    const s2 = Math.hypot(p.vx, p.vy) || 1; p.vx *= sp / s2; p.vy *= sp / s2;
  }
  /** 입자 하나와 고무막 충돌. inside=true면 풍선 속 입자. 부딪히면 {x,y,nx,ny(입자가 막을 미는 방향),J} */
  collide(p, inside) {
    const dx = p.x - this.cx, dy = p.y - this.cy, d = Math.hypot(dx, dy) || 1e-6;
    const l = this.local(dx, dy);
    let J;
    if (inside) {
      if (d <= l.rm - PR) return null;
      const k = (l.rm - PR) / d; p.x = this.cx + dx * k; p.y = this.cy + dy * k;
      const vrel = p.vx * l.nx + p.vy * l.ny - this.un(l);
      if (vrel <= 0) return null;
      this.bounce(p, l, vrel);
      J = this.kick(l, 2 * vrel); this.meas.pin += J;
    } else {
      if (d >= l.rm + PR) return null;
      const k = (l.rm + PR) / d; p.x = this.cx + dx * k; p.y = this.cy + dy * k;
      const vrel = p.vx * l.nx + p.vy * l.ny - this.un(l);
      if (vrel >= 0) return null;
      this.bounce(p, l, vrel);
      J = -this.kick(l, 2 * vrel); this.meas.pout += J;
    }
    const s = inside ? 1 : -1;
    return { x: this.cx + l.rm * dx / d, y: this.cy + l.rm * dy / d, nx: s * dx / d, ny: s * dy / d, J };
  }
  /** 측정값(움직이는 평균, 약 2초) 갱신 */
  updMeas(dt, elNow) {
    const m = this.meas; m.t += dt;
    if (m.t >= 0.25) {
      const a = 1 - Math.exp(-m.t / 2.0);
      this.ema.pin += (m.pin / (this.per * m.t) - this.ema.pin) * a;
      this.ema.pout += (m.pout / (this.per * m.t) - this.ema.pout) * a;
      m.pin = m.pout = 0; m.t = 0;
    }
    this.ema.el += (elNow - this.ema.el) * (1 - Math.exp(-dt / 0.5));
  }
  resetMeas(f) {
    const R = this.meanR();
    this.meas.pin = this.meas.pout = this.meas.t = 0;
    this.ema.pout = f * this.P0; this.ema.el = this.elP(R); this.ema.pin = this.ema.pout + this.ema.el;
  }
}
