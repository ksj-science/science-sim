// ③ 전선 만들기 — 화면용 모형 (Three.js 없이 계산만; 상태 키·날씨 카드·3D가 함께 씀)
// 좌표: x(왼쪽 −30 ~ 오른쪽 +30, 움직이는 기단은 늘 +x 쪽으로 나아감), y(위, 높이는 실제보다 크게 늘림), z(앞뒤 −12 ~ +12)
export const X_MIN = -30, X_MAX = 30, Z_HALF = 12, TOP = 15;

// 한랭: 찬 기단(왼쪽)이 밀고 들어감. 전선면 높이 h(d) = H(1 − e^(−d/L)), d = xf − x (찬 공기 쪽 거리) → 급한 면
// 온난: 따뜻한 기단(왼쪽)이 찬 기단(오른쪽)을 타고 오름. h(d) = H·tanh(d·s/H), d = x − xf → 완만한 면
export const FRONT = {
  cold: { x0: -14, x1: 6, H: 9, L: 2.6 },
  warm: { x0: -18, x1: -6, H: 9, slope: 0.34 },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** 전선 위치(전선면이 땅과 만나는 x) */
export const frontX = (type, p) => { const f = FRONT[type]; return f.x0 + (f.x1 - f.x0) * p; };
/** 전선면이 모양을 갖추는 정도(0: 두 기단이 막 맞닿은 세로 경계 → 1: 다 만들어진 면) */
export const develop = p => smooth(0, 0.4, p);
/** 구름 자람 정도 */
export const growth = p => clamp((p - 0.22) / 0.68, 0, 1);
/** 비 세기 */
export const rainAmt = p => smooth(0.55, 0.85, growth(p));

/** 찬 공기 쪽인지 */
export const isColdSide = (type, p, x) => (type === 'cold' ? x < frontX(type, p) : x > frontX(type, p));

/** x에서 전선면(찬 기단 윗면) 높이. 따뜻한 공기 쪽이면 0 */
export function surfH(type, p, x) {
  const xf = frontX(type, p), k = develop(p), f = FRONT[type];
  if (type === 'cold') {
    const d = xf - x; if (d <= 0) return 0;
    const L = 0.22 + (f.L - 0.22) * k;
    return f.H * (1 - Math.exp(-d / L));
  }
  const d = x - xf; if (d <= 0) return 0;
  const s = 6 + (f.slope - 6) * k;
  return f.H * Math.tanh(d * s / f.H);
}
/** 전선이 땅과 만나는 곳의 경사(높이/거리) */
export function baseSlope(type, p) {
  const k = develop(p), f = FRONT[type];
  return type === 'cold' ? f.H / (0.22 + (f.L - 0.22) * k) : 6 + (f.slope - 6) * k;
}

/** 비 내리는 띠, 구름 덮인 띠 (x 구간, 전선 위치 기준) */
export function bands(type, p) {
  const xf = frontX(type, p), g = growth(p);
  if (type === 'cold') return { rain: [xf - 4, xf + 0.6], cloud: [xf - 6.5, xf + 3.5], g };
  return { rain: [xf + 1, xf + 13], cloud: [xf + 0.6, xf + 0.6 + 25 * g], g };
}

/** 관측 마을 날씨 (온도 수치 없이 글로만) */
export function villageWeather(type, p, x) {
  const air = isColdSide(type, p, x) ? '찬 기단' : '따뜻한 기단';
  const b = bands(type, p), inR = x >= b.rain[0] && x <= b.rain[1], inC = x >= b.cloud[0] && x <= b.cloud[1];
  let sky = '맑음';
  if (rainAmt(p) > 0.35 && inR) sky = type === 'cold' ? '적운형 구름·소나기' : '층운형 구름·지속적인 비';
  else if (b.g > 0.25 && (inC || inR)) sky = '흐림';
  return { air, sky };
}
