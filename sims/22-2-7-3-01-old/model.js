// 22-2-7-3-01-old 전류가 만드는 자기장 — 2D 선전류 모형 (설계서 '화면에 나오는 모든 수치와 공식' 그대로)
// 좌표: 판 가운데(코일 중심) 원점, x = 동쪽(화면 오른쪽), y = 북쪽(화면 위), 단위 cm. 판 범위 x −14~14, y −9~9.
// 자기장 값은 '지구 자기장 = 1'로 잰 모형값(정성 비교용, 화면에 숫자로 보여 주지 않음).

export const PLATE = { w: 28, h: 18 };
export const COIL = { N: 8, L: 12, R: 2.5 };
export const XS = Array.from({ length: COIL.N }, (_, i) => -6 + (i + 0.5) * 1.5);   // 고리 i의 x 위치
export const RES = 4;              // 코일 저항 Ω (고정)
export const VMAX = 12;            // 전원 장치 전압 0~12 V
export const V0 = 4;               // 처음 전압
export const WIRE_GAP = 0.6;       // 도선 0.6 cm 안에는 나침반을 놓지 못함
export const COMPASS_D = 2.4;      // 나침반 지름 cm
export const CLIP_MAX = 9, CLIP_DISH = 12;

export const SLOTS = [
  { id: 'L', name: '왼쪽 끝', x: -9, y: 0 },
  { id: 'R', name: '오른쪽 끝', x: 9, y: 0 },
  { id: 'UL', name: '위 왼쪽', x: -3, y: 5.5 },
  { id: 'UR', name: '위 오른쪽', x: 3, y: 5.5 },
  { id: 'DL', name: '아래 왼쪽', x: -3, y: -5.5 },
  { id: 'DR', name: '아래 오른쪽', x: 3, y: -5.5 },
];

// f((dx,dy), q) = q·(−dy, dx)/(dx²+dy²) — q=+1: 판 아래→위로 나오는 전류, −1: 들어가는 전류
// 기본 연결(s=+1): 북쪽 변 Nᵢ=(xᵢ, 2.5)는 들어감(−1), 남쪽 변 Sᵢ=(xᵢ, −2.5)는 나옴(+1)
function raw(x, y) {
  let bx = 0, by = 0;
  for (const xi of XS) {
    const dx = x - xi;
    let dy = y - COIL.R, r2 = dx * dx + dy * dy;      // 북쪽 변, q = −1
    bx += dy / r2; by += -dx / r2;
    dy = y + COIL.R; r2 = dx * dx + dy * dy;          // 남쪽 변, q = +1
    bx += -dy / r2; by += dx / r2;
  }
  return [bx, by];
}
// 상수 k: 오른쪽 끝 자리 (9, 0)에서 I = 1 A일 때 |B_c| = 2.0 → k ≈ 2.864
const R9 = raw(9, 0);
export const K = 2 / Math.hypot(R9[0], R9[1]);

/** 전류 I (A) — 스위치 닫힘이면 V ÷ 4 Ω, 열림이면 0 */
export const currentOf = (V, on) => (on ? V / RES : 0);

/** 코일만의 자기장 B_c = k·s·I·Σ[…] */
export function coilB(x, y, I, s) {
  const [bx, by] = raw(x, y);
  const m = K * s * I;
  return [m * bx, m * by];
}
/** 전체 자기장 B = B_c + B_E, B_E = (0, 1) (지구 자기장, 북쪽) */
export function totalB(x, y, I, s) {
  const [bx, by] = coilB(x, y, I, s);
  return [bx, by + 1];
}
/** 바늘 N극 방향: 북쪽에서 시계 방향 각(라디안), 기운 각도 θ = |atan2(Bx, By)| (도), 기운 쪽 */
export function needle(x, y, I, s) {
  const [bx, by] = totalB(x, y, I, s);
  const a = Math.atan2(bx, by);
  const raw = Math.abs(a) * 180 / Math.PI;
  const side = raw < 1 ? '·' : bx < 0 ? '←' : '→';
  return { ang: a, deg: Math.round(raw), side };
}
export const SIDE_WORD = { '←': '왼쪽(서쪽)', '→': '오른쪽(동쪽)', '·': '움직이지 않음' };

/** 도선(판을 지나는 점)까지의 가장 가까운 거리와 그 점 */
export function nearestWire(x, y) {
  let best = { d: Infinity, wx: 0, wy: 0 };
  for (const xi of XS) for (const wy of [COIL.R, -COIL.R]) {
    const d = Math.hypot(x - xi, y - wy);
    if (d < best.d) best = { d, wx: xi, wy };
  }
  return best;
}
/** 탐색 나침반 자리 다듬기: 판 안으로, 도선 0.6 cm 밖으로 살짝 밀어냄 */
export function settleProbe(x, y) {
  x = Math.max(-PLATE.w / 2 + 1.2, Math.min(PLATE.w / 2 - 1.2, x));
  y = Math.max(-PLATE.h / 2 + 1.2, Math.min(PLATE.h / 2 - 1.2, y));
  for (let k = 0; k < 4; k++) {
    const n = nearestWire(x, y);
    if (n.d >= WIRE_GAP) break;
    const ux = n.d > 1e-6 ? (x - n.wx) / n.d : 0, uy = n.d > 1e-6 ? (y - n.wy) / n.d : (n.wy > 0 ? -1 : 1);
    x = n.wx + ux * (WIRE_GAP + 0.05); y = n.wy + uy * (WIRE_GAP + 0.05);
  }
  return { x, y };
}
/** 탐색 나침반 위치 이름 */
export function whereOf(x, y) {
  if (Math.abs(x) <= 6 && Math.abs(y) <= 2.0) return '코일 속';
  if (Math.abs(y) <= 3 && x < -6) return '왼쪽 끝 밖';
  if (Math.abs(y) <= 3 && x > 6) return '오른쪽 끝 밖';
  if (Math.abs(x) <= 8 && y > 0) return '위쪽';
  if (Math.abs(x) <= 8 && y < 0) return '아래쪽';
  return '판 위';
}

/** 자기력선 (B_c만, 지구 자기장 제외) — 룽게-쿠타 간격 0.15 cm, 판 밖·시작점 복귀·도선 근처에서 멈춤 */
const SEEDS = [[0, -1.8], [0, -0.9], [0, 0], [0, 0.9], [0, 1.8], [0, 3.6], [0, -3.6], [0, 5.2], [0, -5.2], [0, 7.4], [0, -7.4]];
function dir(x, y, s) {
  const [bx, by] = raw(x, y);
  const m = Math.hypot(bx, by) || 1;
  return [s * bx / m, s * by / m];
}
function trace(x0, y0, s, sign) {
  const h = 0.15 * sign, pts = [[x0, y0]];
  let x = x0, y = y0, closed = false;
  for (let n = 0; n < 2400; n++) {
    const [ax, ay] = dir(x, y, s);
    const [bx, by] = dir(x + ax * h / 2, y + ay * h / 2, s);
    const [cx, cy] = dir(x + bx * h / 2, y + by * h / 2, s);
    const [dx, dy] = dir(x + cx * h, y + cy * h, s);
    x += h * (ax + 2 * bx + 2 * cx + dx) / 6; y += h * (ay + 2 * by + 2 * cy + dy) / 6;
    if (Math.abs(x) > PLATE.w / 2 || Math.abs(y) > PLATE.h / 2) { pts.push([x, y]); break; }
    if (nearestWire(x, y).d < 0.2) break;
    pts.push([x, y]);
    if (n > 30 && Math.hypot(x - x0, y - y0) < 0.2) { closed = true; break; }
  }
  return { pts, closed };
}
/** 선 목록: [{ pts:[[x,y]…] (B_c 방향 순서), closed }] */
export function fieldLines(s) {
  const out = [];
  for (const [x0, y0] of SEEDS) {
    const f = trace(x0, y0, s, 1);
    if (f.closed) { out.push({ pts: f.pts, closed: true }); continue; }
    const b = trace(x0, y0, s, -1);
    out.push({ pts: b.pts.slice(1).reverse().concat(f.pts), closed: false });
  }
  return out;
}

/** ④ 붙은 철 클립 수 n = 철심 있음·스위치 닫힘일 때 floor(3 × I), 최대 9 */
export const clipsOf = (I, core) => (core && I > 0 ? Math.min(CLIP_MAX, Math.floor(3 * I + 1e-9)) : 0);
