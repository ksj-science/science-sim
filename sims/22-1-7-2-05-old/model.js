// 22-1-7-2-05-old 천체 망원경 관측소 — 하늘·광학 모델 (화면과 무관한 계산만)
// 수치는 단원설계서 '하늘·천체 모델', '광학 모델'과 같음.
export const DEG = Math.PI / 180;

// ── 망원경 (모형 값) ─────────────────────────────
export const SCOPE = { aperture: 90, focal: 900, afov: 50, finderMag: 6, finderFov: 6 };
export const EYEPIECES = [25, 10];
// 배율 = 대물렌즈 초점 거리 ÷ 접안렌즈 초점 거리 (참고)
export const magnification = mm => Math.round(SCOPE.focal / mm);
// 실제 시야(°, 지름) = 겉보기 시야 ÷ 배율
export const trueFov = mm => SCOPE.afov / (SCOPE.focal / mm);
// 초점이 맞는 눈금 f*
export const FOCUS_STAR = { eyepiece: { 25: 40, 10: 46 }, projection: { 25: 58, 10: 64 } };
// 초점 정확도(%) = max(0, 100 − 5 × |f − f*|)
export const focusAccuracy = (f, fs) => Math.max(0, Math.round(100 - 5 * Math.abs(f - fs)));
// 흐림 반지름(px) = 0.9 × |f − f*| × (시야 원 지름 ÷ 300)
export const blurPx = (f, fs, circleDiam) => 0.9 * Math.abs(f - fs) * (circleDiam / 300);

// 가대 움직임 (°/s, 짧게 누름 °)
export const SLEW = { fast: { rate: 3, step: 0.5 }, slow: { rate: 0.2, step: 0.02 } };
export const ALT_MIN = 0, ALT_MAX = 85;

// ── 장면(미션 시각) ─────────────────────────────
export const SCENES = {
  day: { time: '10:30', label: '오전 10:30', sunUp: true },
  dusk: { time: '19:00', label: '19:00', sunUp: false },
  night: { time: '21:00', label: '21:00', sunUp: false },
};

// ── 천체 (방위 북0·동90·남180·서270, 고도 °, 겉보기 지름 °) ──
export const BODIES = {
  sun: { name: '태양', az: 150, alt: 22, diam: 0.53, scene: 'day' },
  moon: { name: '달', az: 230, alt: 18, diam: 0.52, scene: 'dusk', lit: 0.17 },
  jupiter: { name: '목성', az: 80, alt: 25, diam: 44 / 3600, scene: 'night' },
  saturn: { name: '토성', az: 220, alt: 30, diam: 17 / 3600, ringDiam: 39 / 3600, ringTilt: 15, scene: 'night' },
};
// 19:00의 태양 (서쪽 지평선 아래)
export const SUN_AT_DUSK = { az: 250, alt: -20 };

// 목성 갈릴레이 위성 — 목성 적도 방향 한 줄(지평선에 대해 20° 기울어짐) 위, 맨눈 방향 기준
// 목성 반지름 단위: 왼쪽 18, 왼쪽 4, 오른쪽 7, 오른쪽 12 (줄에서 아주 조금씩 벗어남)
export const JUPITER_EQ_TILT = 20;
const JUP_R = 22 / 3600;
export const JUPITER_MOONS = [
  { k: -18, off: 0.5 }, { k: -4, off: -0.3 }, { k: 7, off: 0.35 }, { k: 12, off: -0.45 },
].map(({ k, off }) => {
  const c = Math.cos(JUPITER_EQ_TILT * DEG), s = Math.sin(JUPITER_EQ_TILT * DEG);
  return { dx: (k * c - off * s) * JUP_R, dy: (k * s + off * c) * JUP_R, mag: 5.4 };
});
// 토성 고리 긴 축의 기울기(맨눈 화면 기준)와 위성 하나(오른쪽 위 약 3′)
export const SATURN_AXIS_TILT = 14;
export const SATURN_MOON = { dx: 180 / 3600 * Math.cos(34 * DEG), dy: 180 / 3600 * Math.sin(34 * DEG), mag: 8.3 };

// ── 각도 계산 ─────────────────────────────────
export const wrap360 = a => ((a % 360) + 360) % 360;
export const wrap180 = a => wrap360(a + 180) - 180;
export function vec(az, alt) {
  const A = az * DEG, h = alt * DEG;
  return [Math.sin(A) * Math.cos(h), Math.sin(h), -Math.cos(A) * Math.cos(h)];
}
export function angSep(az1, alt1, az2, alt2) {
  const a = vec(az1, alt1), b = vec(az2, alt2);
  const d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  return Math.acos(d) / DEG;
}
// 시야 속 위치 (작은 각 근사): dx = (A − A₀) × cos h₀, dy = h − h₀
export function delta(az, alt, az0, alt0) {
  return { dx: wrap180(az - az0) * Math.cos(alt0 * DEG), dy: alt - alt0 };
}

// 맨눈 화면(오른쪽 = 방위 증가, 위 = 고도 증가)에서 달의 밝은 가장자리가 향하는 각(라디안, 수학 각)
export function moonBrightAngle() {
  const m = BODIES.moon, A = m.az * DEG, h = m.alt * DEG;
  const eAz = [Math.cos(A), 0, Math.sin(A)];                                   // 방위가 커지는 쪽
  const eAlt = [-Math.sin(A) * Math.sin(h), Math.cos(h), Math.cos(A) * Math.sin(h)]; // 고도가 높아지는 쪽
  const s = vec(SUN_AT_DUSK.az, SUN_AT_DUSK.alt);
  const px = s[0] * eAz[0] + s[1] * eAz[1] + s[2] * eAz[2];
  const py = s[0] * eAlt[0] + s[1] * eAlt[1] + s[2] * eAlt[2];
  return Math.atan2(py, px);
}

// ── 8방위 ────────────────────────────────────
export const DIRS8 = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
export const DIRS8_SHORT = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
export const dirName = az => DIRS8[Math.round(wrap360(az) / 45) % 8];
export const dirShort = az => DIRS8_SHORT[Math.round(wrap360(az) / 45) % 8];

// ── 시드 난수 ─────────────────────────────────
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash2 = (i, j) => (Math.imul(i * 73856093 ^ j * 19349663, 0x9E3779B1) >>> 0) ^ 0x5bd1e995;

// 맨눈으로 보이는 밝은 별 (전천, 시드 고정) — 3D 하늘과 '맨눈 하늘' 창이 같이 씀
export const BRIGHT_STARS = (() => {
  const r = rng(20261201), out = [];
  for (let i = 0; i < 420; i++) {
    const az = r() * 360, alt = Math.asin(r()) / DEG; // 반구에 고르게
    const mag = 0.6 + 4.2 * Math.pow(r(), 0.55);
    const tint = r();
    out.push({ az, alt, mag, tint });
  }
  return out;
})();

// 망원경 시야용 어두운 별 — 1°×1° 칸마다 시드로 만들어 둠 (목성 둘레 10′, 토성 둘레 5′ 안에는 두지 않음)
const cellCache = new Map();
const EXCL = [
  { b: BODIES.jupiter, r: 10 / 60 },
  { b: BODIES.saturn, r: 5 / 60 },
];
function cellStars(i, j) {
  const key = i * 1000 + j;
  let list = cellCache.get(key);
  if (list) return list;
  const r = rng(hash2(i, j));
  list = [];
  const n = 5 + Math.floor(r() * 6);
  for (let k = 0; k < n; k++) {
    const az = i + r(), alt = j + r();
    const mag = 6 + 5 * Math.sqrt(r());
    const tint = r();
    let ok = true;
    for (const e of EXCL) {
      const d = delta(az, alt, e.b.az, e.b.alt);
      if (Math.hypot(d.dx, d.dy) < e.r) { ok = false; break; }
    }
    if (ok) list.push({ az, alt, mag, tint });
  }
  cellCache.set(key, list);
  return list;
}
// 방향(az0, alt0) 둘레 반지름 rDeg 안의 어두운 별
export function faintStars(az0, alt0, rDeg, magLimit = 11) {
  const out = [];
  const span = rDeg / Math.max(0.15, Math.cos(Math.min(80, alt0 + rDeg) * DEG)) + 1;
  const i0 = Math.floor(az0 - span), i1 = Math.floor(az0 + span);
  const j0 = Math.floor(Math.max(-2, alt0 - rDeg - 1)), j1 = Math.floor(Math.min(89, alt0 + rDeg + 1));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    for (const s of cellStars(((i % 360) + 360) % 360, j)) {
      if (s.mag > magLimit) continue;
      const d = delta(s.az, s.alt, az0, alt0);
      if (Math.abs(d.dx) <= rDeg * 1.5 && Math.abs(d.dy) <= rDeg * 1.5) out.push({ ...s, dx: d.dx, dy: d.dy });
    }
  }
  return out;
}

// ── 미션 ─────────────────────────────────────
export const MISSIONS = [
  { id: 'parts', num: '①', name: '부품 익히기', scene: 'day' },
  { id: 'sun', num: '②', name: '태양 관측', scene: 'day' },
  { id: 'moon', num: '③', name: '달 관측', scene: 'dusk' },
  { id: 'planets', num: '④', name: '행성 관측', scene: 'night' },
  { id: 'record', num: '⑤', name: '관측 기록', scene: null },
];
// 미션 시작 상태 (설계서: 태양 미션은 파인더 뚜껑 열림·필터·투영판 없음·남쪽 35°·초점 20)
export const START_RIG = { az: 180, alt: 35, focus: 20, eyepiece: 25, finderCapOn: false, filterOn: false,
  projectionOn: false, moonFilterOn: false, viewTab: 'sky', zoom: 1 };

// 부품 (교과서 그림 Ⅶ-12 설명 요약)
export const PARTS = {
  objective: { name: '대물렌즈', desc: '천체에서 오는 빛을 모아요.' },
  tube: { name: '경통', desc: '대물렌즈와 접안렌즈를 연결하는 통이에요.' },
  finder: { name: '파인더', desc: '관찰할 대상을 찾는 데 이용해요.' },
  mount: { name: '가대', desc: '경통의 방향을 조절하게 해 주고 경통을 받쳐 줘요.' },
  eyepiece: { name: '접안렌즈', desc: '눈을 대고 관찰하는 부분이에요.' },
  focuser: { name: '초점 조절 장치', desc: '초점을 맞출 때 사용해요.' },
  tripod: { name: '삼각대', desc: '', extra: true },
  counterweight: { name: '균형추', desc: '', extra: true },
};
export const MAIN_PARTS = ['objective', 'tube', 'finder', 'mount', 'eyepiece', 'focuser'];

// 기록표 특징 칩 (맞는 것·틀린 것이 섞여 있음 — 고른 ID만 기록)
export const FEATURES = {
  sun: [
    ['sun_spots', '어두운 흑점이 보인다'], ['sun_limb', '가장자리가 가운데보다 어둡다'],
    ['sun_orange', '태양 필터로 보면 주황색이다'], ['sun_white', '투영판에서는 흰 원으로 보인다'],
    ['sun_crater', '운석 충돌구가 보인다'], ['sun_ring', '고리가 보인다'],
  ],
  moon: [
    ['moon_crater', '운석 충돌구가 보인다'], ['moon_term', '밝은 부분과 어두운 부분의 경계 근처에서 운석 충돌구가 뚜렷하다'],
    ['moon_naked', '맨눈으로 볼 때 밝은 쪽이 오른쪽 아래(해가 진 쪽)를 향한다'], ['moon_eyep', '접안렌즈로 보면 밝은 쪽이 왼쪽 위로 보인다'],
    ['moon_self', '달이 스스로 빛을 낸다'],
  ],
  jupiter: [
    ['jup_band', '줄무늬가 보인다'], ['jup_moons', '둘레에 작은 위성이 거의 한 줄로 보인다'],
    ['jup_ring', '뚜렷한 고리가 보인다'], ['jup_big', '달만큼 크게 보인다'],
  ],
  saturn: [
    ['sat_ring', '고리가 보인다'], ['sat_moon', '가까이에 작은 위성 하나가 보인다'], ['sat_big', '달만큼 크게 보인다'],
  ],
};
export const TARGETS = ['sun', 'moon', 'jupiter', 'saturn'];
export const TARGET_TIME = { sun: '오전 10:30', moon: '19:00', jupiter: '21:00', saturn: '21:00' };
