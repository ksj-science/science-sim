// 일식·월식 모형 계산 (화면 그리기와 무관한 순수 계산)
// 설계서 22-1-7-2-04-old '화면에 나오는 모든 수치와 공식·단위' 절을 따른다.
// 시각은 모두 '첫날 0시부터 지난 초'로 다룬다.

// ── 3D 모형 치수 (모형 단위, 실제 비율 아님) ──
// 관측소 O = 지구에서 태양을 똑바로 마주 보는 지점 (−earthR, 0, 0)
export const M = {
  earthR: 0.9,
  moonR: 0.27,
  orbitR: 3.0,
  sunX: -15,
  hScale: 0.36,          // 달의 높낮이 1 모형 단위 → 3D 높이
};
// 관측소에서 본 달 겉보기 반지름 ÷ 태양 겉보기 반지름 (달이 태양 바로 앞에 왔을 때).
// 73/71 ≈ 1.028 — 달이 아주 조금 커서 개기 일식이 될 수 있고, 아래 시간 모형에서 개기 일식이 딱 2분이 되는 값
export const SIZE_RATIO = 73 / 71;
const MOON_ANG0 = Math.asin(M.moonR / (M.orbitR - M.earthR));   // 관측소에서 본 달 겉보기 반지름(rad, 정렬 때)
export const SUN_ANG = MOON_ANG0 / SIZE_RATIO;                    // 관측소에서 본 태양 겉보기 반지름(rad)
M.sunR = Math.sin(SUN_ANG) * (Math.abs(M.sunX) - M.earthR);        // 그 겉보기 크기가 되게 정한 태양 반지름 (≈ 1.76)
export const OBS = [-M.earthR, 0, 0];

// 큰 구(광원, 중심 거리 D, 반지름 R)가 작은 구(반지름 r)를 비출 때 생기는 그림자 원뿔 (접선 기하)
// 본그림자: 바깥 접선 → 꼭짓점이 작은 구 뒤 L, 반지름 rU(t) = (L − t)·tanβ
// 반그림자: 안쪽 접선 → 꼭짓점이 작은 구 앞 P, 반지름 rP(t) = (P + t)·tanγ   (t = 작은 구 중심에서 그림자 쪽으로 잰 거리)
export function cones(D, R, r) {
  const sb = (R - r) / D, sg = (R + r) / D;
  return {
    L: D * r / (R - r), tanU: sb / Math.sqrt(1 - sb * sb),
    P: D * r / (R + r), tanP: sg / Math.sqrt(1 - sg * sg),
  };
}
// 지구의 본그림자 (태양 → 지구)
export const EARTH_SH = cones(Math.abs(M.sunX), M.sunR, M.earthR);
export const earthUmbraR = t => (EARTH_SH.L - t) * EARTH_SH.tanU;
// 달 거리에서 지구 본그림자 반지름 ÷ 달 반지름 (≈ 2.70) — 월식 하늘 보기의 그림자 크기
export const SHADOW_RATIO = earthUmbraR(M.orbitR) / M.moonR;
// 하늘 보기(달 반지름 = 1) 상수 k: 달이 궤도에서 1 rad 비켜날 때의 중심 간격 (월식 교과서 모드)
export const K = M.orbitR / M.moonR;

// ── 시간 ──
const hm = (h, m, s = 0) => h * 3600 + m * 60 + s;
export const EVENTS = {
  solar: {
    date: [2035, 9, 2], tMin: hm(8, 0), tMax: hm(13, 50),
    // 교과서: 지구 전체에서 일식이 진행된 시간
    start: hm(8, 15), end: hm(13, 35),
    // 모형 관측소 한 곳에서 보이는 부분 일식 (모형 값, 우리나라 실제 시각 아님)
    obsStart: hm(9, 45), obsEnd: hm(12, 9), mid: hm(10, 57),
  },
  lunar: {
    date: [2032, 4, 25], tMin: hm(22, 0), tMax: hm(26, 15),
    start: hm(22, 27), end: hm(26, 0),
  },
};
// 관측소 기준 시작·끝 (월식은 교과서 진행 시간 그대로)
export const obsSpan = mode => {
  const ev = EVENTS[mode];
  return mode === 'solar' ? [ev.obsStart, ev.obsEnd] : [ev.start, ev.end];
};
// 하늘 보기에서 달의 빠르기 (태양 반지름 단위 ÷ 초): 첫 접촉~마지막 접촉 동안 (1 + SIZE_RATIO) × 2 만큼 움직임
const SOLAR_V = 2 * (1 + SIZE_RATIO) / (EVENTS.solar.obsEnd - EVENTS.solar.obsStart);
// 개기 일식 지속 시간(초) = 2 × (SIZE_RATIO − 1) ÷ 빠르기 → 120초
export const TOTAL_SOLAR_SEC = Math.round(2 * (SIZE_RATIO - 1) / SOLAR_V);

const pad = n => String(n).padStart(2, '0');
export function timeParts(mode, sec) {
  const ev = EVENTS[mode];
  const day = Math.floor(sec / 86400);
  const d = new Date(Date.UTC(ev.date[0], ev.date[1] - 1, ev.date[2]) + day * 86400000);
  const s = ((sec % 86400) + 86400) % 86400;
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: Math.floor(s / 3600), mi: Math.floor(s / 60) % 60, s: s % 60 };
}
// 일식은 초까지(개기 일식 2분을 보려고), 월식은 분까지
export const timeStr = (mode, sec) => {
  const t = timeParts(mode, sec);
  return `${t.y}-${pad(t.mo)}-${pad(t.d)} ${pad(t.h)}:${pad(t.mi)}` + (mode === 'solar' ? `:${pad(t.s)}` : '');
};
export const timeDisplay = (mode, sec) => {
  const t = timeParts(mode, sec);
  return { date: `${t.y}. ${t.mo}. ${t.d}.`, clock: `${pad(t.h)}:${pad(t.mi)}` + (mode === 'solar' ? `:${pad(t.s)}` : '') };
};
export const clockOf = sec => `${pad(Math.floor((sec % 86400) / 3600))}:${pad(Math.floor(sec / 60) % 60)}`;

// ── 가림 계산 ──
// 두 원의 겹친 넓이
export function overlapArea(r1, r2, d) {
  d = Math.abs(d);
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  const a1 = Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const a2 = Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  const k = Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  return r1 * r1 * a1 + r2 * r2 * a2 - 0.5 * k;
}
// 가린 비율(%) = 겹친 넓이 ÷ 대상 원 넓이 × 100
export function coverPct(rOcc, rTarget, d) {
  const v = overlapArea(rOcc, rTarget, d) / (Math.PI * rTarget * rTarget) * 100;
  return Math.min(100, Math.max(0, v));          // 부동소수 오차로 −0.0 이 나오지 않게
}

// 하늘 보기 기하. moonRel = 가림 기준(태양 또는 그림자 중심)에 대한 달의 위치, x(+)=서쪽(화면 오른쪽)
// 일식: 태양 반지름 = 1, rOcc = 달 반지름 / 월식: 달 반지름 = 1, rOcc = 그림자 반지름
function finishGeom(view, moonRelX, moonRelY, rOcc) {
  const d = Math.hypot(moonRelX, moonRelY);
  // 개기 = 대상(태양 또는 달) 원이 가림 원 안에 완전히 들어감
  const total = d <= rOcc - 1 + 1e-9;
  let cover = total ? 100 : coverPct(rOcc, 1, d);
  if (!total) cover = Math.min(cover, 99.94);       // 완전히 들어가기 전에는 100.0 %로 보이지 않게
  const occX = view === 'solar' ? moonRelX : -moonRelX;
  const occY = view === 'solar' ? moonRelY : -moonRelY;
  return { view, moonRelX, moonRelY, occX, occY, d, rOcc, cover, total };
}

// 교과서 날짜 모드: 시각(초) → 하늘 보기 기하
export function bookGeom(mode, sec) {
  const ev = EVENTS[mode];
  if (mode === 'solar') {
    // 모형 관측소: 달이 일정한 빠르기로 서→동. 10:57:00에 태양 한가운데
    return finishGeom('solar', (ev.mid - sec) * SOLAR_V, 0, SIZE_RATIO);
  }
  const p = (sec - ev.start) / (ev.end - ev.start);              // 진행 비율 (0~1 밖으로도 이어짐)
  const moonRelX = (1 - 2 * p) * (SHADOW_RATIO + 1);             // d = (1 − 2p)(R그림자 + R달)
  return finishGeom('lunar', moonRelX, 0, SHADOW_RATIO);
}

// 달의 위치 각도(°)·높낮이 → 3D 위치 [x, y, z]
export function moonPos(angleDeg, h) {
  const a = angleDeg * Math.PI / 180;
  return [-M.orbitR * Math.cos(a), h * M.hScale, M.orbitR * Math.sin(a)];
}

// 자유 배치: 3D 배치에서 바로 계산 (일식 = 관측소에서 본 모습, 월식 = 지구 본그림자 원뿔과 달)
export function freeGeom(angleDeg, height) {
  const a = ((angleDeg % 360) + 360) % 360;
  const view = (a < 90 || a > 270) ? 'solar' : 'lunar';
  const P = moonPos(a, height);
  if (view === 'solar') {
    // 관측소에서 달로 가는 방향과 태양 방향(−x) 사이 각
    const vx = P[0] - OBS[0], vy = P[1], vz = P[2];
    const dist = Math.hypot(vx, vy, vz);
    const side = Math.hypot(vy, vz);
    const phi = Math.atan2(side, -vx);                            // 태양 중심에서 떨어진 각
    const s = phi / SUN_ANG;                                       // 태양 반지름 단위
    const x = side > 0 ? -s * vz / side : 0;                       // 동쪽(z+)으로 간 달 → 화면 왼쪽(−)
    const y = side > 0 ? s * vy / side : 0;
    return finishGeom('solar', x, y, Math.asin(M.moonR / dist) / SUN_ANG);
  }
  // 월식: 달 중심이 지구 본그림자 축(+x)에서 떨어진 거리, 그 자리의 그림자 반지름
  const rU = Math.max(0, earthUmbraR(P[0]));
  return finishGeom('lunar', P[2] / M.moonR, P[1] / M.moonR, rU / M.moonR);
}

// 교과서 날짜 모드의 시각 → 3D 달 위치 각도(°)
export function bookAngle(mode, sec) {
  const g = bookGeom(mode, sec);
  if (mode === 'solar') {
    // 관측소에서 태양 중심과 φ 만큼 떨어져 보이는 궤도 위 점 (시선과 궤도 원의 교점)
    const phi = Math.abs(g.moonRelX) * SUN_ANG;
    const Re = M.earthR, a = M.orbitR;
    const s = -Re * Math.cos(phi) + Math.sqrt(a * a - Re * Re * Math.sin(phi) ** 2);
    const px = -Re - s * Math.cos(phi);
    const pz = -Math.sign(g.moonRelX) * s * Math.sin(phi);         // 서쪽(+) = 공전 방향 뒤쪽(z−)
    return ((Math.atan2(pz, -px) * 180 / Math.PI) + 360) % 360;
  }
  const delta = Math.asin(Math.max(-1, Math.min(1, -g.moonRelX / K))) * 180 / Math.PI;
  return 180 + delta;
}

// 식 상태
export function eclipseState(g) {
  if (g.cover <= 0.0001) return 'none';
  if (g.view === 'solar') return g.total ? 'totalSolar' : 'partialSolar';
  return g.total ? 'totalLunar' : 'partialLunar';
}
export const STATE_KO = {
  none: '식 없음', partialSolar: '부분 일식', totalSolar: '개기 일식',
  partialLunar: '부분 월식', totalLunar: '개기 월식',
};
