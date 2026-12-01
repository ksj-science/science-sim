// 천체 화상 — 캔버스에 절차적으로 그림 (교과서 사진을 쓰지 않음)
// 모든 그림은 '맨눈 방향' 기준(오른쪽 = 방위가 커지는 쪽, 위 = 고도가 높은 쪽)으로 그림.
// 시야 창에서 파인더·접안렌즈는 180° 돌리고, 투영판은 좌우를 뒤집어 그림.
import { DEG, BODIES, moonBrightAngle, rng, SATURN_AXIS_TILT, JUPITER_EQ_TILT } from './model.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 시드 값 잡음 (0~1)
function valueNoise(seed, n = 64) {
  const r = rng(seed), g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x, y) => g[((y % n + n) % n) * n + ((x % n + n) % n)];
  return (u, v) => {
    const xi = Math.floor(u), yi = Math.floor(v), fx = u - xi, fy = v - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
    return a + (b - a) * sy;
  };
}
function fbm(noise, u, v, oct = 4) {
  let s = 0, a = 0.5, f = 1, w = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(u * f, v * f); w += a; a *= 0.5; f *= 2.03; }
  return s / w;
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ── 태양 ───────────────────────────────────────
// 흑점 3무리 — 태양 원판 좌표(반지름 1, 오른쪽 x, 위 y)로 고정
export const SUNSPOTS = [
  // 큰 흑점 무리 (어두운 가운데 + 옅은 테두리)
  { x: -0.33, y: 0.22, u: 0.046, p: 0.098, e: 1.25, rot: 0.4 },
  { x: -0.21, y: 0.185, u: 0.022, p: 0.048, e: 1.2, rot: -0.3 },
  { x: -0.175, y: 0.245, u: 0.011, p: 0.022, e: 1, rot: 0 },
  { x: -0.415, y: 0.245, u: 0.009, p: 0.019, e: 1, rot: 0 },
  { x: -0.255, y: 0.255, u: 0.0, p: 0.012, e: 1, rot: 0 },
  // 작은 흑점 무리 1
  { x: 0.39, y: -0.12, u: 0.021, p: 0.044, e: 1.15, rot: 0.8 },
  { x: 0.455, y: -0.1, u: 0.011, p: 0.024, e: 1, rot: 0 },
  // 작은 흑점 무리 2
  { x: 0.07, y: -0.46, u: 0.015, p: 0.033, e: 1.1, rot: -0.5 },
  { x: 0.13, y: -0.475, u: 0.009, p: 0.019, e: 1, rot: 0 },
  { x: 0.025, y: -0.44, u: 0.0, p: 0.013, e: 1, rot: 0 },
];
// mode: 'filter'(태양 필터, 주황) | 'proj'(투영판, 흰 원·회색 흑점)
export function makeSun(size, mode) {
  const c = makeCanvas(size, size), ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  const R = size / 2, gran = valueNoise(11, 128), edge = valueNoise(37, 64);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + 0.5 - R) / R, y = -(j + 0.5 - R) / R, rr = x * x + y * y;
    const k = (j * size + i) * 4;
    if (rr > 1) { d[k + 3] = 0; continue; }
    const rho = Math.sqrt(rr);
    // 주연 감광: 밝기 = 1 − 0.6 × (1 − √(1 − (r/R)²))
    let b = 1 - 0.6 * (1 - Math.sqrt(1 - rr));
    // 쌀알 무늬(아주 옅게)
    b *= 0.975 + 0.05 * fbm(gran, x * 38 + 50, y * 38 + 50, 2);
    // 흑점 (가운데 어둡고 테두리 옅음)
    const mu = Math.sqrt(1 - rr);
    for (const s of SUNSPOTS) {
      let dx = x - s.x, dy = y - s.y;
      const cr = Math.cos(s.rot), sr = Math.sin(s.rot);
      const ax = (dx * cr + dy * sr) / s.e, ay = -dx * sr + dy * cr;
      const dist = Math.hypot(ax, ay);
      if (dist > s.p * 1.4) continue;
      const wob = 1 + 0.18 * (edge(x * 60 + 9, y * 60 + 3) - 0.5) * 2;
      const pen = 1 - smooth(s.p * wob * 0.82, s.p * wob, dist);
      const umb = s.u > 0 ? 1 - smooth(s.u * wob * 0.75, s.u * wob, dist) : 0;
      b *= 1 - 0.4 * pen;
      b *= 1 - 0.72 * umb;
    }
    // 흑점 둘레 밝은 무늬(백반) — 가장자리 쪽에서만 아주 조금
    if (rho > 0.55) b *= 1 + 0.05 * smooth(0.55, 0.92, rho) * smooth(0.55, 0.8, gran(x * 9 + 3, y * 9 + 1));
    const a = Math.min(1, (1 - rho) * R * 1.2 + 0.1);
    let r, g, bl;
    if (mode === 'filter') {
      const f = 0.08 + b;               // #f28c28 계열 주황
      r = 242 * f; g = 140 * f; bl = 40 * f;
    } else {
      const f = 0.25 + 0.75 * b;        // 흰 원(아주 옅은 노란빛), 회색 흑점
      r = 255 * f; g = 251 * f; bl = 234 * f;
    }
    d[k] = Math.min(255, r); d[k + 1] = Math.min(255, g); d[k + 2] = Math.min(255, bl); d[k + 3] = a * 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ── 초승달 ─────────────────────────────────────
// 밝은 부분 약 17 % (위상각 약 131°), 밝은 가장자리가 태양 쪽(맨눈 화면에서 오른쪽 아래)을 향함
export function makeMoon(size) {
  const c = makeCanvas(size, size), ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  const R = size / 2;
  const phi = moonBrightAngle();
  const iPh = Math.acos(2 * BODIES.moon.lit - 1);
  const L = [Math.sin(iPh) * Math.cos(phi), Math.sin(iPh) * Math.sin(phi), Math.cos(iPh)];
  const E = [Math.cos(phi), Math.sin(phi), 0];           // 달의 동쪽 가장자리(밝은 쪽)
  const N = [-Math.sin(phi), Math.cos(phi), 0];           // 달의 북쪽
  const sel = (lon, lat) => {
    const cl = Math.cos(lat * DEG), x = Math.sin(lon * DEG) * cl, y = Math.sin(lat * DEG), z = Math.cos(lon * DEG) * cl;
    return [E[0] * x + N[0] * y, E[1] * x + N[1] * y, z];
  };
  // 바다(현무암 지대) — 셀레노그래픽 경도·위도, 반지름(°)
  const MARIA = [
    [59, 17, 9, 7, 0.5], [51, -6, 9, 12, 0.4], [34, -15, 6, 7, 0.42], [31, 8, 12, 9, 0.4], [18, 27, 10, 9, 0.38],
    [-16, 33, 17, 13, 0.4], [-55, 15, 16, 22, 0.42], [-17, -21, 11, 9, 0.38], [-39, -24, 6, 6, 0.45], [5, 55, 30, 5, 0.32],
    [3, 13, 6, 5, 0.32], [-27, -8, 10, 8, 0.36], [60, -2, 4, 4, 0.36],
  ].map(([lon, lat, rx, ry, k]) => ({ lon, lat, rx, ry, k }));
  // 충돌구: 눈에 띄는 것 몇 개(명암 경계선 근처) + 시드 난수로 많이
  const r = rng(4242);
  const cr = [];
  const add = (lon, lat, rDeg) => {
    const v = sel(lon, lat);
    if (v[2] < -0.05) return;
    const rc = rDeg * DEG;
    cr.push({ c: v, rc, depth: rc * (rDeg > 2 ? 0.13 : 0.2), rim: rc * (rDeg > 2 ? 0.045 : 0.05), peak: rDeg > 2.2 ? rc * 0.06 : 0 });
  };
  [[46, 30, 3.2], [47, -20, 3.6], [49, 5, 2.4], [53, -36, 4.2], [44, 50, 3], [56, 26, 2.6], [61, -9, 3.1], [60, -26, 3.4],
   [44, -3, 1.8], [42, 18, 1.6], [47, 40, 2.2], [52, 14, 1.4], [43, -30, 2.4], [66, 32, 2.5], [70, -15, 2.2], [45, -45, 2.6], [50, 58, 2.6]]
    .forEach(([lo, la, rd]) => add(lo, la, rd));
  for (let k = 0; k < 1500; k++) {
    const lon = (r() * 2 - 1) * 92, lat = Math.asin(r() * 2 - 1) / DEG;
    const rd = 0.3 + 3.2 * Math.pow(r(), 3.2);
    add(lon, lat, rd);
  }
  // 화면 칸에 나눠 넣기
  const G = 28, cells = Array.from({ length: G * G }, () => []);
  for (const q of cr) {
    const ext = q.rc * 1.7;
    const x0 = Math.max(0, Math.floor((q.c[0] - ext + 1) / 2 * G)), x1 = Math.min(G - 1, Math.floor((q.c[0] + ext + 1) / 2 * G));
    const y0 = Math.max(0, Math.floor((q.c[1] - ext + 1) / 2 * G)), y1 = Math.min(G - 1, Math.floor((q.c[1] + ext + 1) / 2 * G));
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) cells[yy * G + xx].push(q);
  }
  // 크레이터마다 미리: 태양 고도, 태양 방향(접평면)
  for (const q of cr) {
    const cl = q.c[0] * L[0] + q.c[1] * L[1] + q.c[2] * L[2];
    q.tanE = cl > 0 ? Math.tan(Math.asin(Math.min(1, cl))) : 0;
    const ls = [L[0] - q.c[0] * cl, L[1] - q.c[1] * cl, L[2] - q.c[2] * cl];
    const n = Math.hypot(ls[0], ls[1], ls[2]) || 1;
    q.ls = [ls[0] / n, ls[1] / n, ls[2] / n];
  }
  const nz = valueNoise(91, 128), nz2 = valueNoise(17, 64);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const X = (i + 0.5 - R) / R, Y = -(j + 0.5 - R) / R, rr = X * X + Y * Y;
    const k = (j * size + i) * 4;
    if (rr > 1) { d[k + 3] = 0; continue; }
    const Z = Math.sqrt(1 - rr), p = [X, Y, Z];
    // 셀레노그래픽 좌표
    const pe = X * E[0] + Y * E[1], pn = X * N[0] + Y * N[1];
    const lat = Math.asin(Math.max(-1, Math.min(1, pn))) / DEG, lon = Math.atan2(pe, Z) / DEG;
    // 반사율(바다는 어둡게, 경계는 잡음으로 울퉁불퉁)
    let alb = 0.9 + 0.12 * (fbm(nz, lon * 0.18 + 40, lat * 0.18 + 40, 4) - 0.5);
    for (const m of MARIA) {
      const dd = Math.hypot((lon - m.lon) * Math.cos(lat * DEG) / m.rx, (lat - m.lat) / m.ry);
      const wob = 0.25 * (fbm(nz2, lon * 0.12 + m.lon, lat * 0.12 + m.lat, 3) - 0.5);
      alb -= m.k * (1 - smooth(0.75, 1.15, dd + wob));
    }
    alb = Math.max(0.36, alb);
    // 충돌구 기울기·그림자
    const cell = cells[Math.min(G - 1, Math.floor((Y + 1) / 2 * G)) * G + Math.min(G - 1, Math.floor((X + 1) / 2 * G))];
    let gx = 0, gy = 0, gz = 0, shadow = 1;
    for (const q of cell) {
      const pc = p[0] * q.c[0] + p[1] * q.c[1] + p[2] * q.c[2];
      const dist = Math.acos(Math.min(1, pc));
      const x = dist / q.rc;
      if (x > 1.6 || dist < 1e-6) continue;
      let dh, h;
      if (x < 1) {
        h = q.depth * (x * x - 1) + q.rim;
        dh = q.depth * 2 * x / q.rc;
        if (q.peak) { const e = Math.exp(-((x / 0.16) ** 2)); h += q.peak * e; dh += q.peak * e * (-2 * x / 0.0256) / q.rc; }
      } else {
        const e = Math.exp(-(((x - 1) / 0.3) ** 2));
        h = q.rim * e; dh = q.rim * e * (-2 * (x - 1) / 0.09) / q.rc;
      }
      // 크레이터 가운데에서 멀어지는 접선 방향
      let ax = p[0] * pc - q.c[0], ay = p[1] * pc - q.c[1], az = p[2] * pc - q.c[2];
      const an = Math.hypot(ax, ay, az) || 1;
      gx += dh * ax / an; gy += dh * ay / an; gz += dh * az / an;
      // 그림자: 태양 쪽 테두리가 가리는지
      if (x < 1 && q.tanE > 0) {
        const qx = p[0] - q.c[0] * pc, qy = p[1] - q.c[1] * pc, qz = p[2] - q.c[2] * pc;
        const u = (qx * q.ls[0] + qy * q.ls[1] + qz * q.ls[2]) / q.rc;
        const w2 = Math.max(0, (qx * qx + qy * qy + qz * qz) / (q.rc * q.rc) - u * u);
        if (w2 < 1) {
          const ur = Math.sqrt(1 - w2);
          const need = (q.rim - h) - (ur - u) * q.rc * q.tanE;
          if (need > 0) shadow = Math.min(shadow, 1 - smooth(0, q.depth * 0.12, need) * 0.94);
        }
      }
    }
    // 가장자리 쪽은 납작하게 보여 충돌구가 잘 안 보임
    const wash = smooth(0.05, 0.45, Z);
    let nx = X - gx * wash, ny = Y - gy * wash, nzz = Z - gz * wash;
    const nn = Math.hypot(nx, ny, nzz); nx /= nn; ny /= nn; nzz /= nn;
    const mu0g = X * L[0] + Y * L[1] + Z * L[2];        // 매끈한 구에서 태양 고도
    let mu0 = nx * L[0] + ny * L[1] + nzz * L[2];
    // 어두운 쪽은 지구에서 반사된 빛으로 아주 옅게
    const earth = 0.045 * alb;
    let I;
    if (mu0g < -0.08) I = earth;
    else {
      mu0 = Math.max(0, mu0) * shadow;
      const lit = alb * Math.pow(mu0, 0.72) * 1.18;
      const t = smooth(-0.08, 0.03, mu0g);
      I = earth * (1 - t) + Math.max(earth, lit) * t;
    }
    const a = Math.min(1, (1 - Math.sqrt(rr)) * R * 1.2 + 0.05);
    const v = Math.min(1, I);
    const gam = Math.pow(v, 0.9) * 255;
    d[k] = gam * 1.0; d[k + 1] = gam * 0.985; d[k + 2] = gam * 0.95; d[k + 3] = a * 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ── 목성 ───────────────────────────────────────
// 약간 납작한 원, 적도 방향 줄무늬(갈색) 2줄 — 적도가 지평선에 대해 20° 기울어짐
export function makeJupiter(size) {
  const c = makeCanvas(size, size), ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  const R = size / 2, flat = 0.935, t = JUPITER_EQ_TILT * DEG, ct = Math.cos(t), st = Math.sin(t);
  const nz = valueNoise(5, 64);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const X = (i + 0.5 - R) / R, Y = -(j + 0.5 - R) / R;
    const u = X * ct + Y * st, v = (-X * st + Y * ct) / flat;   // u: 적도 방향, v: 극 방향
    const rr = u * u + v * v, k = (j * size + i) * 4;
    if (rr > 1) { d[k + 3] = 0; continue; }
    const mu = Math.sqrt(1 - rr);
    const lat = v + 0.025 * (nz(u * 9 + 3, v * 5) - 0.5);
    let col = [236, 222, 192];                                   // 밝은 띠(대)
    const belt = (a, b, w) => smooth(a - w, a, lat) * (1 - smooth(b, b + w, lat));
    const neb = belt(0.1, 0.3, 0.035), seb = belt(-0.31, -0.1, 0.035);
    const ntb = belt(0.42, 0.48, 0.02) * 0.45, stb = belt(-0.5, -0.43, 0.02) * 0.4;
    const pole = smooth(0.6, 0.85, Math.abs(lat)) * 0.6;
    const bw = Math.min(1, neb + seb), dark = [168, 112, 74];
    col = col.map((cc, n) => cc + (dark[n] - cc) * bw);
    col = col.map((cc, n) => cc + ([190, 150, 115][n] - cc) * (ntb + stb));
    col = col.map((cc, n) => cc + ([170, 160, 145][n] - cc) * pole);
    // 대적점(작게)
    const grs = Math.hypot((u - 0.32) / 0.13, (lat + 0.33) / 0.065);
    if (grs < 1) col = col.map((cc, n) => cc + ([200, 120, 90][n] - cc) * (1 - grs) * 0.8);
    const ld = 0.5 + 0.5 * Math.pow(mu, 0.6);
    const a = Math.min(1, (1 - Math.sqrt(rr)) * R * 1.3 + 0.05);
    d[k] = col[0] * ld; d[k + 1] = col[1] * ld; d[k + 2] = col[2] * ld; d[k + 3] = a * 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ── 토성 ───────────────────────────────────────
// 그림 크기 = 고리 지름(39″). 본체 17″, 고리 기울기 15°, 본체 앞을 지나는 고리와 본체 그림자
export function makeSaturn(size) {
  const c = makeCanvas(size, size), ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  const R = size / 2, B = BODIES.saturn.ringTilt * DEG, sB = Math.sin(B);
  const Req = BODIES.saturn.diam / BODIES.saturn.ringDiam, Rpol = Req * Math.sqrt(0.81 * Math.cos(B) ** 2 + Math.sin(B) ** 2);
  const t = SATURN_AXIS_TILT * DEG, ct = Math.cos(t), st = Math.sin(t);
  const ringAt = rho => {
    // 반지름은 A 고리 바깥 = 1 (C 0.546~0.674, B 0.674~0.859, 카시니 틈 0.859~0.894, A 0.894~1, 엥케 틈 0.97)
    if (rho < 0.546 || rho > 1) return null;
    if (rho < 0.674) return { col: [150, 138, 115], a: 0.3 };
    if (rho < 0.859) { const g = 0.92 + 0.08 * Math.sin(rho * 90); return { col: [236 * g, 220 * g, 180 * g], a: 0.96 }; }
    if (rho < 0.894) return { col: [40, 36, 30], a: 0.15 };
    if (Math.abs(rho - 0.97) < 0.006) return { col: [60, 55, 45], a: 0.4 };
    return { col: [212, 196, 158], a: 0.85 };
  };
  const inBody = (u, v) => (u / Req) ** 2 + (v / Rpol) ** 2 <= 1;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const X = (i + 0.5 - R) / R, Y = -(j + 0.5 - R) / R;
    const u = X * ct + Y * st, v = -X * st + Y * ct;
    const k = (j * size + i) * 4;
    const rho = Math.hypot(u, v / sB);
    const ring = ringAt(rho);
    let out = null;
    // 본체
    let body = null;
    if (inBody(u, v)) {
      const nu = u / Req, nv = v / Rpol, mu = Math.sqrt(Math.max(0, 1 - nu * nu - nv * nv));
      const lat = nv;
      let col = [232, 210, 152];
      const eb = smooth(0.12, 0.2, Math.abs(lat + 0.05)) * (1 - smooth(0.3, 0.38, Math.abs(lat + 0.05)));
      col = col.map((cc, n) => cc + ([200, 168, 112][n] - cc) * eb * 0.8);
      const pole = smooth(0.55, 0.9, lat);
      col = col.map((cc, n) => cc + ([178, 170, 140][n] - cc) * pole);
      const ld = 0.45 + 0.55 * Math.pow(mu, 0.55);
      col = col.map(cc => cc * ld);
      // 고리 그림자가 본체에 드리움 (고리 바로 위쪽 가는 띠)
      const rs = Math.hypot(u, (v - 0.035) / sB);
      const rsh = ringAt(rs);
      if (rsh && v > 0 && rsh.a > 0.5) col = col.map(cc => cc * 0.35);
      body = col;
    }
    const front = v < 0; // 고리의 가까운 쪽(화면 아래)이 본체 앞을 지남
    if (body && ring && front) {
      out = body.map((cc, n) => cc * (1 - ring.a) + ring.col[n] * ring.a); out.push(1);
    } else if (body) {
      out = [...body, 1];
    } else if (ring) {
      let col = ring.col;
      // 본체 그림자가 뒤쪽 고리에 드리움
      if (!front && inBody(u + 0.075, v + 0.01)) col = col.map(cc => cc * 0.12);
      out = [...col, ring.a];
    }
    if (!out) { d[k + 3] = 0; continue; }
    d[k] = out[0]; d[k + 1] = out[1]; d[k + 2] = out[2]; d[k + 3] = out[3] * 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ── 이미지 모음 (품질에 따라 크기) ─────────────────
export function makeAll(quality) {
  const hi = quality !== 'low';
  return {
    sunFilter: makeSun(hi ? 512 : 300, 'filter'),
    sunProj: makeSun(hi ? 512 : 300, 'proj'),
    moon: makeMoon(hi ? 560 : 320),
    jupiter: makeJupiter(hi ? 192 : 128),
    saturn: makeSaturn(hi ? 320 : 200),
  };
}
