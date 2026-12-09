// 유도 전류 모형(①·② 공용) — 학생에게 식을 보여 주지 않는 비교용 모형값
//  - 막대자석을 두 극(N·S)으로 보고, 코일 감은 선을 축 방향으로 고르게 놓인 고리 여러 개로 근사
//  - 고리 하나를 지나는 자기장 양 f(u) = u / √(u² + R²)  (u = 극에서 고리까지 축 거리, R = 코일 반지름)
//  - 고리 하나의 양 φ_i = f(x_i − x_N) − f(x_i − x_S), 코일 전체 Φ = Σ φ_i
//  - 상대 위치 d = (자석 중심 − 코일 중심)만 쓰므로 자석을 움직이든 코일을 움직이든 같은 결과
//  - 바늘 눈금 G = K · dΦ/dt  (이 화면의 부호 약속: N극이 코일 쪽을 향한 채 자석을 넣으면 G > 0)

export function makeCoilModel({ coilLen, coilR, magLen, loops = 9, poleInset = 0.9, refSpeed = 250, refPeak = 10 }) {
  const a = (magLen / 2) * poleInset;
  const xs = Array.from({ length: loops }, (_, i) => (i - (loops - 1) / 2) * coilLen / (loops - 1));
  const R2 = coilR * coilR;
  const f = u => u / Math.sqrt(u * u + R2);
  /** d = 자석 중심 − 코일 중심(코일 축 방향), flip=false면 N극이 자석의 왼쪽 끝(코일 쪽, 자석은 코일 오른쪽에서 출발) */
  const phi = (d, flip = false) => {
    const xN = d + (flip ? a : -a), xS = d + (flip ? -a : a);
    let s = 0;
    for (const x of xs) s += f(x - xN) - f(x - xS);
    return s;
  };
  let phiMax = 0, slopeMax = 0;
  for (let d = -600; d <= 600; d += 1) {
    phiMax = Math.max(phiMax, Math.abs(phi(d)));
    slopeMax = Math.max(slopeMax, Math.abs(phi(d + 0.5) - phi(d - 0.5)));
  }
  // 보통 빠르기(refSpeed, 단위/초)로 넣을 때 최대 눈금 ≈ refPeak
  const K = refPeak / (refSpeed * slopeMax);
  return {
    phi, phiMax, slopeMax, K,
    /** 코일 속을 지나는 자기장 선 수(0~12, 모형값) */
    lines: (d, flip) => Math.round(12 * Math.abs(phi(d, flip)) / phiMax),
  };
}

/** 표시용 눈금: |G| < 0.5면 0, 아니면 정수 반올림(±20에서 멈춤) */
export function shownG(G) {
  if (!Number.isFinite(G) || Math.abs(G) < 0.5) return 0;
  return Math.max(-20, Math.min(20, Math.round(G)));
}
export const fmtSigned = v => (v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0');
