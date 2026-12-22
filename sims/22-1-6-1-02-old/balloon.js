// ② 풍선 물리 — 입자 충돌로 움직이는 탄성 고무막(2D)
// - 고무막: 중심에서 방향이 고정된 마디 K개(반지름만 움직임). 마디끼리 '늘어난 고무'처럼 당김(탄성) + 매끄럽게 하는 굽힘 힘 + 감쇠.
// - 풍선 속 입자·용기 속 공기 입자가 고무막에 부딪히면 그 자리 마디에 충격량(2mv)을 줌 → 부딪힌 쪽에서 움푹 들어감.
// - 평형: 풍선 속 입자 충돌로 미는 압력 = 용기 속 공기 입자 충돌로 미는 압력 + 고무가 줄어들려는 탄성 압력.
// - 온도 일정: 모든 기체의 평균 운동 에너지가 같음(kT 같음) → 가벼운 입자(헬륨)일수록 빠름. 빠르기 분포는 2차원 맥스웰 분포.
export const TAU = Math.PI * 2;
export const AIR_MEAN = 165;                                    // 공기 입자 평균 빠르기(px/s)
export const KT = (AIR_MEAN / Math.sqrt(Math.PI / 2)) ** 2;     // 공기 질량 1 기준 kT (= m σ²)
export const GAS = {
  he: { key: 'he', name: '헬륨', m: 4 / 29, r: 3.2 },          // 헬륨 4 : 공기 약 29 (질량 비)
  air: { key: 'air', name: '공기', m: 1, r: 5 },
};
export const meanSpeed = m => Math.sqrt(KT / m) * Math.sqrt(Math.PI / 2);

const K = 64;                 // 고무막 마디 수
const DTH = TAU / K;
const SEG = 2 * Math.sin(Math.PI / K);  // 반지름 1일 때 마디 사이 거리
const NODE_M = 13;           // 마디 질량(작을수록 충돌에 크게 움푹)
const DAMP = 9.0;             // 이웃과 다르게 떨리는 움직임 감쇠(1/s)
const DAMP_G = 1.6;           // 풍선 전체가 커지고 작아지는 움직임 감쇠(1/s)
const BEND = 800;             // 굽힘(매끄럽게)

export function speedSample(m) {
  const s = Math.sqrt(KT / m), u = 1 - Math.random();
  return Math.min(s * Math.sqrt(-2 * Math.log(u)), 3.0 * s);
}
export function makeGasP(x, y, gas) {
  const v = speedSample(gas.m), a = Math.random() * TAU;
  return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, m: gas.m, r: gas.r };
}

/**
 * opt: { cx, cy, box:{x0,x1,y0,y1}, R1(101.3 kPa 기준 평형 반지름), Rrest(고무가 안 늘어난 반지름), elFrac(처음 탄성 압력 ÷ 바깥 압력), nOut0(처음 바깥 입자 수) }
 */
export class Balloon {
  constructor(o) {
    Object.assign(this, o);
    this.r = new Float64Array(K).fill(o.R1);
    this.v = new Float64Array(K);
    this.th = Array.from({ length: K }, (_, i) => i * DTH);
    this.cs = this.th.map(Math.cos); this.sn = this.th.map(Math.sin);
    const bx = o.box, pr = GAS.air.r;
    this.Abox = (bx.x1 - bx.x0 - 2 * pr) * (bx.y1 - bx.y0 - 2 * pr);
    // 기준: 처음(바깥 nOut0개, 반지름 R1)일 때 바깥 압력 P0, 탄성 압력 = elFrac·P0
    this.P0 = o.nOut0 * KT / this.aOut(o.R1);
    this.L0 = o.Rrest * SEG;
    const T1 = o.elFrac * this.P0 * o.R1;           // 원에서 탄성 압력 = 장력 ÷ 반지름
    this.kap = T1 / (o.R1 * SEG - this.L0);           // 고무 장력 상수
    // 처음 평형이 되도록 풍선 속 입자 수(기체 종류와 관계없이 같음 — 같은 온도·같은 압력이면 같은 수)
    this.nIn = Math.round((1 + o.elFrac) * this.P0 * this.aIn(o.R1, GAS.he.r) / KT);
    this.inb = []; this.out = [];
    this.meas = { pin: 0, pout: 0, hitIn: 0, hitOut: 0, t: 0 };
    this.ema = { pin: (1 + o.elFrac) * this.P0, pout: this.P0, el: o.elFrac * this.P0 };
  }
  aIn(R, pr) { return Math.PI * (R - pr) ** 2; }
  aOut(R) { return this.Abox - Math.PI * (R + GAS.air.r) ** 2; }
  /** 탄성 압력(원 모양일 때) */
  elP(R) { return Math.max(0, this.kap * (R * SEG - this.L0)) / R; }
  /** 바깥 압력 비율 f(=용기 속 압력 ÷ 처음)에서의 평형 반지름(원 모양으로 계산) */
  eqR(f, pr) {
    let lo = 20, hi = 200;
    for (let i = 0; i < 60; i++) {
      const R = (lo + hi) / 2;
      const pin = this.nIn * KT / this.aIn(R, pr), rhs = f * this.P0 + this.elP(R);
      if (pin > rhs) lo = R; else hi = R;
    }
    return (lo + hi) / 2;
  }
  /** 용기 속 압력 비율 f일 때 바깥 공기 입자 수(평형 크기에서 밀도가 f배) */
  nOutFor(f, pr) { return Math.round(f * this.P0 * this.aOut(this.eqR(f, pr)) / KT); }

  meanR() { let s = 0; for (let i = 0; i < K; i++) s += this.r[i]; return s / K; }
  area() { let a = 0; for (let i = 0; i < K; i++) { const j = (i + 1) % K; a += 0.5 * this.r[i] * this.r[j] * Math.sin(DTH); } return a; }
  setR(R) { this.r.fill(R); this.v.fill(0); }
  pt(i) { return { x: this.cx + this.r[i] * this.cs[i], y: this.cy + this.r[i] * this.sn[i] }; }
  /** 각도 방향의 고무막 반지름·바깥 방향 법선 */
  local(dx, dy) {
    let a = Math.atan2(dy, dx); if (a < 0) a += TAU;
    const f = a / DTH, i = Math.floor(f) % K, j = (i + 1) % K, t = f - Math.floor(f);
    const ri = this.r[i], rj = this.r[j];
    const rm = ri + (rj - ri) * t;
    // 마디 i→j 선분의 바깥 법선
    const xi = ri * this.cs[i], yi = ri * this.sn[i], xj = rj * this.cs[j], yj = rj * this.sn[j];
    let nx = yj - yi, ny = -(xj - xi); const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }
    return { i, j, t, rm, nx, ny };
  }
  /** 충격량 J(바깥 방향 +)를 마디 i,j에 나눠 줌 */
  kick(l, J) {
    const ji = J * (1 - l.t) * (l.nx * this.cs[l.i] + l.ny * this.sn[l.i]), jj = J * l.t * (l.nx * this.cs[l.j] + l.ny * this.sn[l.j]);
    this.v[l.i] += ji / NODE_M; this.v[l.j] += jj / NODE_M;
    return ji + jj;                       // 고무막을 반지름 방향으로 민 충격량
  }
  /** 고무막 한 걸음 */
  stepMem(dt) {
    const r = this.r, v = this.v, F = new Float64Array(K);
    for (let i = 0; i < K; i++) {
      const j = (i + 1) % K;
      const xi = r[i] * this.cs[i], yi = r[i] * this.sn[i], xj = r[j] * this.cs[j], yj = r[j] * this.sn[j];
      const dx = xj - xi, dy = yj - yi, L = Math.hypot(dx, dy) || 1;
      const T = Math.max(0, this.kap * (L - this.L0));
      const ux = dx / L * T, uy = dy / L * T;
      F[i] += ux * this.cs[i] + uy * this.sn[i];
      F[j] -= ux * this.cs[j] + uy * this.sn[j];
    }
    let ften = 0; for (let i = 0; i < K; i++) ften -= F[i];   // 고무 장력이 안쪽으로 당기는 힘의 합
    let vm = 0; for (let i = 0; i < K; i++) vm += v[i]; vm /= K;
    for (let i = 0; i < K; i++) {
      const a = r[(i + K - 1) % K], b = r[(i + 1) % K];
      F[i] += BEND * (a + b - 2 * r[i]);
      v[i] += (F[i] / NODE_M - DAMP * (v[i] - vm) - DAMP_G * vm) * dt;
    }
    for (let i = 0; i < K; i++) { r[i] += v[i] * dt; if (r[i] < 24) { r[i] = 24; v[i] = Math.max(0, v[i]); } if (r[i] > 165) { r[i] = 165; v[i] = Math.min(0, v[i]); } }
    // 탄성 압력(지금 모양) — 장력이 안쪽으로 당기는 힘 ÷ 둘레(충돌 압력과 같은 기준)
    let per = 0;
    for (let i = 0; i < K; i++) { const j = (i + 1) % K; per += Math.hypot(r[j] * this.cs[j] - r[i] * this.cs[i], r[j] * this.sn[j] - r[i] * this.sn[i]); }
    this.per = per;
    return ften / per;
  }
  /** 부딪힌 곳 고무막의 법선 방향 빠르기 */
  un(l) { return this.v[l.i] * (1 - l.t) * (l.nx * this.cs[l.i] + l.ny * this.sn[l.i]) + this.v[l.j] * l.t * (l.nx * this.cs[l.j] + l.ny * this.sn[l.j]); }
  /** 움직이는 벽에서 되튀기(상대 속도 반전) — 온도 일정: 빠르기 크기는 그대로 둠 */
  bounce(p, l, vrel) {
    const sp = Math.hypot(p.vx, p.vy);
    p.vx -= 2 * vrel * l.nx; p.vy -= 2 * vrel * l.ny;
    const s2 = Math.hypot(p.vx, p.vy) || 1; p.vx *= sp / s2; p.vy *= sp / s2;
  }
  /** 입자 한 개를 고무막과 충돌 처리. inside=true면 풍선 속 입자. 부딪히면 부딪힌 점 반환 */
  collide(p, inside) {
    const dx = p.x - this.cx, dy = p.y - this.cy, d = Math.hypot(dx, dy) || 1e-6;
    const l = this.local(dx, dy);
    if (inside) {
      if (d <= l.rm - p.r) return null;
      const k = (l.rm - p.r) / d; p.x = this.cx + dx * k; p.y = this.cy + dy * k;
      const vrel = p.vx * l.nx + p.vy * l.ny - this.un(l);
      if (vrel <= 0) return null;
      this.bounce(p, l, vrel);
      this.meas.pin += this.kick(l, 2 * p.m * vrel); this.meas.hitIn++;
    } else {
      if (d >= l.rm + p.r) return null;
      const k = (l.rm + p.r) / d; p.x = this.cx + dx * k; p.y = this.cy + dy * k;
      const vrel = p.vx * l.nx + p.vy * l.ny - this.un(l);
      if (vrel >= 0) return null;
      this.bounce(p, l, vrel);
      this.meas.pout -= this.kick(l, 2 * p.m * vrel); this.meas.hitOut++;
    }
    return { x: this.cx + l.rm * dx / d, y: this.cy + l.rm * dy / d };
  }
  /** 측정값(움직이는 평균) 갱신 */
  updMeas(dt, elNow) {
    const m = this.meas; m.t += dt;
    if (m.t >= 0.25) {
      const per = this.per || TAU * this.meanR(), a = 1 - Math.exp(-m.t / 2.0);
      this.ema.pin += (m.pin / (per * m.t) - this.ema.pin) * a;
      this.ema.pout += (m.pout / (per * m.t) - this.ema.pout) * a;
      m.pin = m.pout = 0; m.t = 0;
    }
    this.ema.el += (elNow - this.ema.el) * (1 - Math.exp(-dt / 0.5));
  }
}
export { K as MEM_K };
