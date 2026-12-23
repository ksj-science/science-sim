// 15-3-3-1-02-old 떨어지는 물체의 빠르기는 (자유 낙하 운동)
import { sound } from '../../lib/sound.js';
import { clamp, ease, toast, FpsMonitor } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';

const UNIT = '15-3-3-1-02-old';
const G = 9.8;                 // 중력 가속도 상수 — 1초마다 속력 9.8 m/s 증가
const T_MAX = 5;               // s
const RULER = 130;             // m
const V_UNI = 24.5;            // 등속 공 속력(m/s) — 5 s에 122.5 m (자유 낙하 공과 같은 끝 위치)
const H0 = 3.969;              // [질량 비교] 처음 높이(m) — 진공에서 0.9 s에 지면
const DT_AIR = 1 / 240;        // 공기 있음 수치 계산 간격(s)
const EPS = 1e-6;

const pos = t => 0.5 * G * t * t;      // 진공 자유 낙하 위치(m) — 화면에 식은 쓰지 않음
const vel = t => G * t;                // 진공 자유 낙하 속력(m/s)

const $ = s => document.querySelector(s);
const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100;
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
const f2 = v => (Math.round(v * 100) / 100).toFixed(2);
const tStr = v => (Number.isInteger(r1(v)) ? String(r1(v)) : f1(v));   // 0.5, 1, 1.5 …
const isLocked = () => document.documentElement.classList.contains('sim-locked');
const FONT = '"Pretendard", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
const font = (px, w = 600) => `${w} ${px}px ${FONT}`;

// 물체 (교과서 값: 볼링공 5 kg, 쇠공 3 kg, 농구공 0.6 kg, 야구공 0.15 kg / 구슬·깃털은 정한 값)
// vmax: 공기 있음 계산에만 쓰는 최대 속력(화면에 보이지 않음)
const OBJ = {
  구슬: { kg: 0.02, r: 8, vmax: 20 },
  깃털: { kg: 0.001, r: 14, vmax: 0.8 },
  볼링공: { kg: 5, r: 18, vmax: 100 },
  쇠공: { kg: 3, r: 13, vmax: 90 },
  농구공: { kg: 0.6, r: 17, vmax: 20 },
  야구공: { kg: 0.15, r: 9, vmax: 33 },
};
const OBJ_ORDER = ['구슬', '깃털', '볼링공', '쇠공', '농구공', '야구공'];
const weightN = kg => Number((kg * G).toPrecision(4));      // 49, 29.4, 5.88, 1.47, 0.196, 0.0098
const kgStr = kg => String(kg);

// ── 상태 ─────────────────────────────────────────────
const S = { mode: 'record', quality: 'high', step: 1 };
const R = {                                   // 자유 낙하 기록
  t: 0, playing: false, stopAt: T_MAX, rate: 1, drops: 0, reached5: false,
  gravityOn: false, gravityShown: false, compareOn: false, compareDone: false,
  dist: Array(5).fill(''), spd: Array(5).fill(''),
  mD: Array(5).fill(null), mS: Array(5).fill(null),
  tableCorrect: 0, tableChecks: 0, cumMist: 0, brackets: new Set(),
  pts: [], ptMarks: null, vtCorrect: false, vtIntMist: 0, graphChecks: 0, lineAnim: 1, bands: false,
  erase: false, hover: null, cursor: null,
  stair: { on: false, start: 2, shown: 2, used: false, tries: new Set(), drag: false, anim: 0 },
  flashes: [], lineTag: null, meterV: 0,
};
const M = {                                   // 질량 비교
  L: '구슬', R: '깃털', air: false, flash: 0.3, rate: 0.25, pred: null,
  t: 0, playing: false, run: null, landed: [false, false],
  landTimes: [null, null], landSpeeds: [null, null], lastPred: null,
  drops: [], vacPairs: 0, airFeather: false, flashes: [], lastAirResult: null, message: null,
  flash01Done: false, airFeatherPairs: [], vacAfterAir: false,   // 미션 판정용
};

let dirty = true, needPush = true;
const mark = () => { dirty = true; };
const push = () => { needPush = true; };

// ── 캔버스 크기 맞추기 ────────────────────────────────
function fit(canvas) {
  const r = canvas.getBoundingClientRect();
  const dpr = S.quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W: r.width, H: r.height };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function arrow(ctx, x1, y1, x2, y2, color, w = 3, head = 9) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * head * 0.6, y2 - Math.sin(a) * head * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.45) * head, y2 - Math.sin(a - 0.45) * head);
  ctx.lineTo(x2 - Math.cos(a + 0.45) * head, y2 - Math.sin(a + 0.45) * head);
  ctx.closePath(); ctx.fill();
}
function tag(ctx, text, x, y, { bg = 'rgba(255,255,255,.92)', fg = '#1d2433', px = 12, align = 'left', border = null } = {}) {
  ctx.font = font(px, 700);
  const w = ctx.measureText(text).width + 10, h = px + 8;
  let x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  ctx.fillStyle = bg; roundRect(ctx, x0, y - h / 2, w, h, 5); ctx.fill();
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + 5, y + 0.5);
  return w;
}
function ball(ctx, x, y, r, c1, c2, c3, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c3);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ═════════════════════ 자유 낙하 기록 — 장면 ═════════════════════
const cvRec = $('#recScene');
function recGeom(W, H) {
  const top = 80, bot = 22;
  const ppm = (H - top - bot) / RULER;
  const xF = Math.round(W * 0.4), xC = Math.round(W - 64);
  return { W, H, top, ppm, xF, xC, Y: m => top + m * ppm };
}
function drawRecScene() {
  const { ctx, W, H } = fit(cvRec);
  const g = recGeom(W, H), { Y, xF, xC } = g;
  const hi = S.quality === 'high';
  // 탑 안쪽 배경
  let gr = ctx.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, '#e9eef6'); gr.addColorStop(0.5, '#f6f8fc'); gr.addColorStop(1, '#e4eaf3');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // 유리벽 반짝임
  if (hi) {
    ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fillRect(W - 10, 46, 3, H - 60);
    ctx.fillStyle = 'rgba(160,185,220,.25)'; ctx.fillRect(W - 6, 46, 6, H - 46);
  }
  // 머리글
  ctx.fillStyle = '#26324a'; ctx.font = font(14, 800); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('진공 낙하 탑', 10, 21);
  tag(ctx, '진공 — 공기 없음', 104, 16, { bg: '#e2ecff', fg: '#1f4fa8', px: 12 });
  // 범례
  ball(ctx, 16, 37, 6, '#f2f2f2', '#9aa0a8', '#5a6068');
  ctx.fillStyle = '#2c3547'; ctx.font = font(12, 700); ctx.textBaseline = 'middle';
  ctx.fillText('1 kg 공 (자유 낙하)', 26, 37);
  if (R.compareOn) {
    ball(ctx, W - 112, 37, 6, '#cfe2ff', '#4f8de8', '#1f4fa8');
    ctx.fillStyle = '#1f4fa8'; ctx.fillText('등속 공', W - 102, 37);
    ctx.font = font(11, 600); ctx.fillStyle = '#4d6a99'; ctx.fillText('24.5 m/s', W - 58, 37);
  }
  // 자 (이동 거리, 아래로)
  const rx = 6, rw = 36;
  ctx.save();
  if (hi) { ctx.shadowColor = 'rgba(40,40,60,.25)'; ctx.shadowBlur = 5; ctx.shadowOffsetX = 2; }
  gr = ctx.createLinearGradient(rx, 0, rx + rw, 0);
  gr.addColorStop(0, '#fff8d9'); gr.addColorStop(0.6, '#f8e7a6'); gr.addColorStop(1, '#e6cb74');
  ctx.fillStyle = gr; roundRect(ctx, rx, Y(0) - 8, rw, Y(RULER) - Y(0) + 16, 4); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#3a3324'; ctx.lineWidth = 1;
  for (let m = 0; m <= RULER; m += 5) {
    const y = Math.round(Y(m)) + 0.5, big = m % 10 === 0;
    ctx.beginPath(); ctx.moveTo(rx + rw, y); ctx.lineTo(rx + rw - (big ? 9 : 5), y); ctx.stroke();
    if (big) {
      ctx.fillStyle = '#3a3324'; ctx.font = font(11, 600); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(String(m), rx + rw - 11, y);
    }
  }
  ctx.font = font(11, 700); ctx.textAlign = 'center'; ctx.fillStyle = '#5b4a1c';
  ctx.fillText('(m)', rx + rw / 2, Y(RULER) + 13 > H - 2 ? H - 6 : Y(RULER) + 13);
  ctx.font = font(12, 700); ctx.fillStyle = '#5b4a1c'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('이동 거리(m) ↓', 6, Y(0) - 20);

  // 바닥 완충 매트
  gr = ctx.createLinearGradient(0, Y(126), 0, Y(RULER) + 8);
  gr.addColorStop(0, '#8fa6c8'); gr.addColorStop(1, '#5d7396');
  ctx.fillStyle = gr; roundRect(ctx, xF - 28, Y(126), W - xF + 18, Y(RULER) - Y(126) + 8, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(xF - 24, Y(126) + 2, W - xF + 10, 2);
  ctx.fillStyle = '#fff'; ctx.font = font(11, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('완충 매트', (xF - 28 + W - 10) / 2, (Y(126) + Y(RULER) + 8) / 2);
  // 맨 위 손잡이(전자석)
  ctx.fillStyle = '#56607a'; roundRect(ctx, xF - 14, Y(0) - 20, 28, 8, 3); ctx.fill();
  if (R.compareOn) { roundRect(ctx, xC - 13, Y(0) - 20, 26, 8, 3); ctx.fill(); }

  const t = R.t;
  const kMax = Math.floor(t + EPS);
  // 정수 초 잔상 — 빨간 점선, 'n초', 위치 값
  for (let k = 0; k <= kMax; k++) {
    const y = Y(pos(k));
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(214,48,49,.75)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(rx + rw + 38, y); ctx.lineTo(xF + 14, y); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#b3261e'; ctx.font = font(12, 800); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(`${k}초`, rx + rw + 34, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#26324a'; ctx.font = font(12, 700);
    ctx.fillText(`${f1(pos(k))} m`, xF + 16, y);
    if (k < kMax || Math.abs(t - k) > 0.02) ball(ctx, xF, y, 9, '#f5f5f5', '#a7adb6', '#646a73', 0.4);
  }
  // 누적 실수 괄호 (두 잔상 사이)
  for (const i of R.brackets) {
    if (i + 1 > kMax) continue;
    const y1 = Y(pos(i)), y2 = Y(pos(i + 1)), x = xF - 17;
    ctx.strokeStyle = '#e07a1f'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x + 5, y1 + 1); ctx.lineTo(x, y1 + 1); ctx.lineTo(x, y2 - 1); ctx.lineTo(x + 5, y2 - 1); ctx.stroke();
    ctx.fillStyle = '#c0620c'; ctx.font = font(12, 800); ctx.textAlign = 'right';
    ctx.fillText('?', x - 3, (y1 + y2) / 2);
  }
  // 등속 공
  if (R.compareOn) {
    for (let k = 0; k <= kMax; k++) {
      const y = Y(V_UNI * k);
      ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(47,111,219,.6)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(xC - 16, y); ctx.lineTo(xC + 12, y); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#1f4fa8'; ctx.font = font(12, 700); ctx.textAlign = 'left';
      ctx.fillText(`${f1(V_UNI * k)} m`, xC + 13, y);
      if (k < kMax || Math.abs(t - k) > 0.02) ball(ctx, xC, y, 8, '#e2eeff', '#6a9fee', '#2a5cb8', 0.38);
    }
    const yc = Y(V_UNI * t);
    if (hi && t > 0 && t < T_MAX) trail(ctx, xC, yc, V_UNI, g.ppm, 8, '79,141,232');
    ball(ctx, xC, yc, 8, '#e2eeff', '#4f8de8', '#1f4fa8');
  }
  // 떨어지는 1 kg 공
  const y = Y(pos(t));
  if (hi && t > 0 && t < T_MAX) trail(ctx, xF, y, vel(t), g.ppm, 9, '120,128,140');
  ctx.save();
  if (hi) { ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; }
  ball(ctx, xF, y, 9, '#ffffff', '#9aa0a8', '#50565e');
  ctx.restore();
  // 찰칵 섬광
  for (const f of R.flashes) {
    const a = 1 - f.age / 0.4;
    ctx.strokeStyle = `rgba(255,190,40,${a})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(xF, Y(pos(f.k)), 12 + f.age * 40, 0, Math.PI * 2); ctx.stroke();
  }
  // 첫 안내
  if (R.drops === 0 && t === 0) {
    tag(ctx, '▶ 떨어뜨리기를 눌러 보세요', (rx + rw + W) / 2, Y(45), { bg: 'rgba(31,111,235,.92)', fg: '#fff', px: 13, align: 'center' });
    tag(ctx, '1초마다 잔상과 위치 값이 남아요', (rx + rw + W) / 2, Y(45) + 26, { bg: 'rgba(255,255,255,.9)', fg: '#3c4658', px: 12, align: 'center' });
  }
  // 중력 화살표
  if (R.gravityOn) {
    arrow(ctx, xF, y + 11, xF, y + 46, '#d63031', 3.2, 10);
    tag(ctx, '중력', xF + 7, y + 34, { bg: 'rgba(255,240,240,.95)', fg: '#b3261e', px: 12, border: '#f3b2b2' });
  }
}
function trail(ctx, x, y, v, ppm, r, rgb) {
  const len = Math.min(v * 0.09 * ppm + 4, 70);
  const gr = ctx.createLinearGradient(0, y - len, 0, y);
  gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(1, `rgba(${rgb},.45)`);
  ctx.fillStyle = gr; ctx.beginPath();
  ctx.moveTo(x - r * 0.8, y); ctx.lineTo(x - r * 0.3, y - len); ctx.lineTo(x + r * 0.3, y - len); ctx.lineTo(x + r * 0.8, y);
  ctx.closePath(); ctx.fill();
}

// ── 속력계 ───────────────────────────────────────────
const cvMeter = $('#meter');
function drawMeter() {
  const { ctx, W, H } = fit(cvMeter);
  ctx.clearRect(0, 0, W, H);
  const open = R.vtCorrect;
  const cx = W / 2, rad = Math.max(30, Math.min(W * 0.4, H - 46, 170)), cy = Math.round((H + rad) / 2) - 6;
  const VMAX = 50;
  const ang = v => Math.PI + (clamp(v, 0, VMAX) / VMAX) * Math.PI;
  // 바탕
  ctx.save();
  if (S.quality === 'high') { ctx.shadowColor = 'rgba(20,30,60,.18)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; }
  const gr = ctx.createLinearGradient(0, cy - rad, 0, cy);
  gr.addColorStop(0, '#2b3550'); gr.addColorStop(1, '#1b2236');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, rad + 8, Math.PI, 0); ctx.lineTo(cx + rad + 8, cy + 6); ctx.lineTo(cx - rad - 8, cy + 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  // 눈금
  for (let v = 0; v <= VMAX; v += 2.5) {
    const a = ang(v), big = v % 10 === 0, mid = v % 5 === 0;
    const r0 = rad - (big ? 13 : mid ? 9 : 5);
    ctx.strokeStyle = big ? '#fff' : 'rgba(255,255,255,.6)'; ctx.lineWidth = big ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); ctx.stroke();
    if (big) {
      ctx.fillStyle = '#e8eefc'; ctx.font = font(12, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(v), cx + Math.cos(a) * (rad - 26), cy + Math.sin(a) * (rad - 26));
    }
  }
  // 바늘
  if (open) {
    const a = ang(R.meterV);
    ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (rad - 10), cy + Math.sin(a) * (rad - 10)); ctx.stroke();
  }
  ctx.fillStyle = '#c9d3ea'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  // 숫자
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (open) {
    ctx.fillStyle = '#fff'; ctx.font = font(Math.round(clamp(rad * 0.26, 16, 26)), 800);
    ctx.fillText(`${f1(vel(R.t))} m/s`, cx, cy - rad * 0.3);
  } else {
    ctx.fillStyle = 'rgba(20,26,40,.55)'; ctx.beginPath(); ctx.arc(cx, cy, rad + 8, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = font(14, 700);
    ctx.fillText('🔒 그래프를 완성하면 열려요', cx, cy - rad * 0.35);
  }
}

// ═════════════════════ 시간-속력 그래프 ═════════════════════
const cvVT = $('#vtGraph');
let GG = null;     // 그래프 기하
const VT_YMAX = 49;
function vtGeom(W, H) {
  const L = 50, Rr = 16, T = 16, B = 38;
  const pw = W - L - Rr, ph = H - T - B;
  return { W, H, L, T, pw, ph, X: t => L + (t / T_MAX) * pw, Y: v => T + ph - (v / VT_YMAX) * ph,
    tAt: x => ((x - L) / pw) * T_MAX, vAt: y => ((T + ph - y) / ph) * VT_YMAX };
}
const ptT = p => p[0] * 0.5, ptV = p => r1(p[1] * 4.9);
const isRight = p => p[0] === p[1] && p[0] % 2 === 1;   // 시간 구간 가운데이면서 그 구간 평균 속력
function drawVT() {
  const { ctx, W, H } = fit(cvVT);
  const g = GG = vtGeom(W, H), { X, Y, L, T, pw, ph } = g;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.fillRect(L, T, pw, ph);
  // 구간 띠 (가운데에 찍기 안내)
  if (R.bands && !R.vtCorrect) {
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = k % 2 ? 'rgba(31,111,235,.05)' : 'rgba(31,111,235,.1)';
      ctx.fillRect(X(k), T, X(k + 1) - X(k), ph);
      ctx.save(); ctx.setLineDash([2, 3]); ctx.strokeStyle = 'rgba(31,111,235,.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(X(k + 0.5), T); ctx.lineTo(X(k + 0.5), T + ph); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = '#1f4fa8'; ctx.font = font(12, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('구간 가운데', X(0.5), T + 3);
  }
  // 격자
  for (let i = 0; i <= 10; i++) {
    const x = Math.round(X(i * 0.5)) + 0.5;
    ctx.strokeStyle = i % 2 ? '#eef1f5' : '#dfe4ec'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke();
  }
  for (let j = 0; j <= 10; j++) {
    const y = Math.round(Y(j * 4.9)) + 0.5;
    ctx.strokeStyle = j % 2 ? '#eef1f5' : '#dfe4ec';
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke();
  }
  // 축
  ctx.strokeStyle = '#2c3547'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(L, T - 6); ctx.lineTo(L, T + ph); ctx.lineTo(L + pw + 6, T + ph); ctx.stroke();
  ctx.fillStyle = '#2c3547'; ctx.font = font(12, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let s = 0; s <= T_MAX; s++) ctx.fillText(String(s), X(s), T + ph + 5);
  ctx.fillText('시간(s)', L + pw - 22, T + ph + 20);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let j = 2; j <= 10; j += 2) ctx.fillText(f1(j * 4.9), L - 6, Y(j * 4.9));
  ctx.fillText('0', L - 6, T + ph);
  ctx.save(); ctx.translate(12, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center';
  ctx.fillText('속력(m/s)', 0, 0); ctx.restore();

  // 등속 운동 가로선
  if (R.compareOn) {
    ctx.strokeStyle = '#2f6fdb'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(X(0), Y(V_UNI)); ctx.lineTo(X(T_MAX), Y(V_UNI)); ctx.stroke();
    tag(ctx, '등속 운동', X(0.08), Y(V_UNI) - 14, { bg: 'rgba(230,239,255,.95)', fg: '#1f4fa8', px: 12 });
  }
  // 자유 낙하 직선 (그래프가 맞은 뒤)
  if (R.vtCorrect) {
    const k = ease.outCubic(R.lineAnim), tEnd = T_MAX * k;
    ctx.strokeStyle = '#d63031'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    const seg = (a, b, dash) => {
      if (tEnd <= a) return;
      const e = Math.min(b, tEnd);
      ctx.save(); if (dash) ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(X(a), Y(vel(a))); ctx.lineTo(X(e), Y(vel(e))); ctx.stroke(); ctx.restore();
    };
    seg(0, 0.5, true); seg(0.5, 4.5, false); seg(4.5, 5, true);
    if (k >= 1) tag(ctx, '자유 낙하 운동', X(3.9), Y(vel(4.6)) + 4, { bg: 'rgba(255,236,236,.95)', fg: '#b3261e', px: 12, align: 'right' });
  }
  // 지금 시각
  if (R.t > 0) {
    const x = X(R.t);
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(90,100,120,.7)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#5b6577'; ctx.font = font(11, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('지금', clamp(x, L + 14, L + pw - 14), T + ph - 3);
    if (R.vtCorrect) { ctx.fillStyle = '#d63031'; ctx.beginPath(); ctx.arc(x, Y(vel(R.t)), 4.5, 0, Math.PI * 2); ctx.fill(); }
  }
  // 1초 계단
  if (R.stair.on && R.vtCorrect) {
    const s = R.stair.shown, a = ease.outCubic(R.stair.anim);
    const xA = X(s), yA = Y(vel(s)), xB = X(s + 1), yC = Y(vel(s) + G * a);
    ctx.save();
    ctx.fillStyle = 'rgba(255,196,0,.12)'; ctx.beginPath(); ctx.moveTo(xA, yA); ctx.lineTo(xB, yA); ctx.lineTo(xB, yC); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e08a00'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(xA, yA); ctx.lineTo(xB, yA); ctx.stroke();
    if (a > 0.05) arrow(ctx, xB, yA, xB, yC, '#e08a00', 3, 9);
    ctx.restore();
    tag(ctx, '1 s', (xA + xB) / 2, yA + 13, { bg: '#fff4d6', fg: '#7a5200', px: 12, align: 'center' });
    if (a > 0.5) tag(ctx, `${f1(vel(s + 1) - vel(s))} m/s`, xB + 6, (yA + yC) / 2, { bg: '#fff4d6', fg: '#7a5200', px: 12 });
    // 손잡이
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e08a00'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(xA, yA, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e08a00'; ctx.beginPath(); ctx.arc(xA, yA, 3, 0, Math.PI * 2); ctx.fill();
  }
  // 학생 점
  R.pts.forEach((p, n) => {
    const x = X(ptT(p)), y = Y(p[1] * 4.9);
    const m = R.ptMarks && R.ptMarks[n];
    const col = m === 'ok' ? '#1a8f5a' : m === 'fix' ? '#e07a1f' : '#2c3547';
    ctx.save();
    if (S.quality === 'high') { ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1; }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.stroke();
  });
  // 미리보기(마우스·키보드)
  const hv = R.hover || R.cursor;
  if (hv && !R.vtCorrect && !isLocked()) {
    const x = X(hv[0] * 0.5), y = Y(hv[1] * 4.9);
    const has = R.pts.some(p => p[0] === hv[0] && p[1] === hv[1]);
    ctx.strokeStyle = R.erase || has ? '#c0392b' : '#1f6feb'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
    const txt = `(${tStr(hv[0] * 0.5)} s, ${f1(hv[1] * 4.9)} m/s)`;
    const right = x < L + pw - 130;
    tag(ctx, txt, right ? x + 12 : x - 12, y - 16 < T + 10 ? y + 18 : y - 16, { bg: 'rgba(29,36,51,.88)', fg: '#fff', px: 12, align: right ? 'left' : 'right' });
  }
  // 직선 위 순간 속력 꼬리표
  if (R.lineTag != null && R.vtCorrect) {
    const t = R.lineTag, x = X(t), y = Y(vel(t));
    ctx.fillStyle = '#d63031'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    const right = x < L + pw - 120;
    tag(ctx, `${f1(t)} s: ${f1(vel(t))} m/s`, right ? x + 10 : x - 10, y - 15 < T + 10 ? y + 16 : y - 15, { bg: 'rgba(179,38,30,.92)', fg: '#fff', px: 12, align: right ? 'left' : 'right' });
  }
}

// 그래프 조작
function gridAt(e) {
  const r = cvVT.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (!GG) return null;
  const t = GG.tAt(x), v = GG.vAt(y);
  if (t < -0.25 || t > T_MAX + 0.25 || v < -2.45 || v > VT_YMAX + 2.45) return { x, y, inside: false, t, v };
  return { x, y, inside: true, t, v, i: clamp(Math.round(t / 0.5), 0, 10), j: clamp(Math.round(v / 4.9), 0, 10) };
}
function togglePoint(i, j) {
  if (R.vtCorrect) { setGMsg('그래프가 완성되었어요. 직선 위에 마우스를 대 보거나 [1초 계단]을 써 보세요.', ''); return; }
  const n = R.pts.findIndex(p => p[0] === i && p[1] === j);
  if (n >= 0) { R.pts.splice(n, 1); sound.softLow(); }
  else if (R.erase) { sound.softLow(); return; }
  else if (R.pts.length >= 10) { toast('점은 10개까지 찍을 수 있어요.'); sound.soft(); return; }
  else { R.pts.push([i, j]); sound.soft(); }
  R.ptMarks = null; push(); mark();
}
function setStair(s, final = false) {
  s = clamp(Math.round(s * 2) / 2, 0, 4);
  if (s !== R.stair.start) { R.stair.start = s; R.stair.anim = 0; sound.tick(s / 4); }
  if (final) placeStair();
  mark();
}
function placeStair() {
  R.stair.used = true;
  const before = R.stair.tries.size;
  R.stair.tries.add(R.stair.start);
  sound.rise();
  stairMsg();
  if (R.stair.tries.size !== before) updateSteps();
  push();
}
function stairMsg() {
  const s = R.stair.start;
  setGMsg(`${tStr(s)} s → ${tStr(s + 1)} s: 속력 ${f1(vel(s))} m/s → ${f1(vel(s + 1))} m/s, 증가 ${f1(vel(s + 1) - vel(s))} m/s`, 'good');
}
cvVT.addEventListener('pointerdown', e => {
  if (isLocked()) return;
  const p = gridAt(e); if (!p) return;
  cvVT.focus({ preventScroll: true });
  if (R.stair.on && R.vtCorrect) {
    cvVT.setPointerCapture(e.pointerId);
    const off = p.t - R.stair.start;
    R.stair.off = off >= -0.25 && off <= 1.1 ? off : 0.5;
    R.stair.drag = true; setStair(p.t - R.stair.off);
    return;
  }
  if (!p.inside) return;
  R.cursor = null;
  togglePoint(p.i, p.j);
});
cvVT.addEventListener('pointermove', e => {
  const p = gridAt(e); if (!p) return;
  if (R.stair.drag) { setStair(p.t - R.stair.off); return; }
  const hv = p.inside && e.pointerType !== 'touch' ? [p.i, p.j] : null;
  if (String(hv) !== String(R.hover)) { R.hover = hv; mark(); }
  // 직선 위 순간 속력 꼬리표
  let lt = null;
  if (R.vtCorrect && p.t >= 0 && p.t <= T_MAX) {
    const yLine = GG.Y(vel(p.t));
    if (Math.abs(p.y - yLine) < 14) lt = r1(clamp(p.t, 0, T_MAX));
  }
  if (lt !== R.lineTag) { R.lineTag = lt; mark(); }
});
const endStair = () => { if (R.stair.drag) { R.stair.drag = false; placeStair(); mark(); } };
cvVT.addEventListener('pointerup', endStair);
cvVT.addEventListener('pointercancel', endStair);
cvVT.addEventListener('pointerleave', () => { R.hover = null; if (!R.stair.drag) R.lineTag = null; mark(); });
cvVT.addEventListener('keydown', e => {
  if (isLocked()) return;
  if (R.stair.on && R.vtCorrect) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); setStair(R.stair.start + (e.key === 'ArrowRight' ? 0.5 : -0.5), true);
    }
    return;
  }
  const c = R.cursor || [1, 1];
  let [i, j] = c;
  if (e.key === 'ArrowLeft') i--; else if (e.key === 'ArrowRight') i++;
  else if (e.key === 'ArrowUp') j++; else if (e.key === 'ArrowDown') j--;
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePoint(i, j); R.cursor = [i, j]; return; }
  else return;
  e.preventDefault();
  R.cursor = [clamp(i, 0, 10), clamp(j, 0, 10)]; sound.tick(R.cursor[0] / 10); mark();
});
cvVT.addEventListener('blur', () => { R.cursor = null; mark(); });

const gMsg = $('#gMsg');
function setGMsg(html, cls) { gMsg.innerHTML = html; gMsg.className = 'gmsg' + (cls ? ' ' + cls : ''); }
function setPressed(a, b, onA) { a.setAttribute('aria-pressed', String(onA)); b.setAttribute('aria-pressed', String(!onA)); }
$('#vtDraw').addEventListener('click', () => { if (isLocked()) return; R.erase = false; setPressed($('#vtDraw'), $('#vtErase'), true); sound.click(); mark(); });
$('#vtErase').addEventListener('click', () => { if (isLocked()) return; R.erase = true; setPressed($('#vtDraw'), $('#vtErase'), false); sound.click(); mark(); });
$('#vtCheck').addEventListener('click', () => {
  if (isLocked()) return;
  if (R.vtCorrect) { setGMsg('그래프가 이미 완성되었어요. [1초 계단]으로 속력이 얼마씩 늘어나는지 확인해 보세요.', 'good'); sound.soft(); return; }
  R.graphChecks++;
  if (!R.pts.length) { setGMsg('먼저 그래프에 점을 찍어 보세요.', 'fix'); sound.soft(); push(); return; }
  R.ptMarks = R.pts.map(p => (isRight(p) ? 'ok' : 'fix'));
  const okN = R.ptMarks.filter(m => m === 'ok').length;
  const intN = R.pts.filter(p => p[0] % 2 === 0).length;
  R.vtIntMist += intN;
  if (okN === 5 && R.pts.length === 5) {
    R.vtCorrect = true; R.lineAnim = 0; R.bands = false;
    sound.ding(); setTimeout(() => sound.swish(0.6), 150);
    setGMsg('그래프 완성! 점들이 원점을 지나는 한 직선 위에 있어요. 속력계가 열렸어요. 이제 [1초 계단]을 눌러 보세요.', 'good');
    updateTools(); updateSteps();
  } else {
    sound.soft();
    let h;
    if (intN > 0) { R.bands = true; h = `주황 점 중 ${intN}개가 정수 시각(0 s, 1 s …)에 있어요. 평균 속력은 <b>시간 구간의 가운데</b>(0.5 s, 1.5 s …)에 찍어요.`; }
    else if (R.pts.length > 5) h = '점이 너무 많아요. 시간 구간 하나에 점 하나씩, 모두 5개예요.';
    else if (R.pts.length - okN > 0) h = `주황 점 ${R.pts.length - okN}개의 높이를 표의 속력 값과 비교해 보세요.`;
    else h = `맞는 점 ${okN}개 — 아직 찍지 않은 시간 구간이 있어요.`;
    setGMsg(h, 'fix');
  }
  push(); mark();
});
const confirmVT = $('#confirmVT');
$('#vtClear').addEventListener('click', () => { if (isLocked()) return; if (R.vtCorrect) { toast('완성한 그래프는 지우지 않아요.'); return; } confirmVT.hidden = false; sound.click(); });
$('#noVT').addEventListener('click', () => { confirmVT.hidden = true; sound.click(); });
$('#yesVT').addEventListener('click', () => {
  if (isLocked()) return;
  R.pts = []; R.ptMarks = null; confirmVT.hidden = true; sound.softLow();
  setGMsg('점을 모두 지웠어요.', ''); push(); mark();
});
$('#btnStair').addEventListener('click', () => {
  if (isLocked() || !R.vtCorrect) return;
  R.stair.on = !R.stair.on; R.stair.anim = 0;
  if (R.stair.on) { placeStair(); toast('계단 손잡이를 끌거나 그래프를 눌러 옮겨 보세요.'); }
  else { sound.click(); setGMsg('직선 위에 마우스를 대면 그 순간의 속력이 보여요.', ''); }
  updateTools(); mark();
});
$('#btnCompare').addEventListener('click', () => {
  if (isLocked()) return;
  R.compareOn = !R.compareOn;
  $('#btnCompare').setAttribute('aria-pressed', String(R.compareOn));
  R.compareOn ? sound.on() : sound.off();
  if (R.compareOn) toast('파란 등속 공도 5초에 122.5 m에 닿아요. 떨어뜨려서 두 공을 비교해 보세요.', 3000);
  push(); mark();
});

function updateTools() {
  const b = $('#btnStair');
  b.disabled = !R.vtCorrect;
  b.title = R.vtCorrect ? '1초 동안 속력이 얼마나 늘어나는지 보여 줘요' : '그래프를 맞게 그리면 열려요';
  b.setAttribute('aria-pressed', String(R.stair.on && R.vtCorrect));
  $('#vtDraw').disabled = $('#vtErase').disabled = R.vtCorrect;
}

// ═════════════════════ 표 ═════════════════════
const cells = [...document.querySelectorAll('.cell')];
const cellOf = (k, i) => cells.find(c => c.dataset.k === k && +c.dataset.i === i);
const num = s => (s === '' || s == null || s === '.' ? null : Number(s));
cells.forEach((c, n) => {
  c.addEventListener('input', () => {
    if (isLocked()) return;
    let v = c.value.replace(/[^0-9.]/g, '');
    const d = v.indexOf('.');
    if (d >= 0) v = v.slice(0, d + 1) + v.slice(d + 1).replace(/\./g, '').slice(0, 1);
    v = v.slice(0, 5);
    if (v !== c.value) c.value = v;
    const i = +c.dataset.i;
    (c.dataset.k === 'd' ? R.dist : R.spd)[i] = v;
    (c.dataset.k === 'd' ? R.mD : R.mS)[i] = null;
    c.classList.remove('ok', 'fix');
    push();
  });
  c.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const next = cells[(n + 1) % cells.length];
      next.focus(); next.select(); sound.record();
    }
  });
  c.addEventListener('focus', () => sound.tick(0.4));
});
const tblMsg = $('#tblMsg');
function setTMsg(html, cls) { tblMsg.innerHTML = html; tblMsg.className = 'tmsg' + (cls ? ' ' + cls : ''); }
$('#btnTblCheck').addEventListener('click', () => {
  if (isLocked()) return;
  R.tableChecks++;
  let ok = 0, cum = 0, empty = 0, badS = 0, badD = 0;
  R.brackets.clear();
  for (let i = 0; i < 5; i++) {
    const d = num(R.dist[i]), s = num(R.spd[i]);
    const real = pos(i + 1) - pos(i);
    let md;
    if (d == null) { md = 'fix'; empty++; }
    else if (Math.abs(d - real) <= 0.1 + EPS) md = 'ok';
    else if (Math.abs(d - pos(i + 1)) <= 0.1 + EPS) { md = 'fix'; cum++; R.brackets.add(i); }
    else { md = 'fix'; badD++; }
    let ms;
    if (s == null) { ms = 'fix'; empty++; }
    else if (d != null && Math.abs(s - d / 1) <= 0.1 + EPS) ms = 'ok';
    else { ms = 'fix'; badS++; }
    R.mD[i] = md; R.mS[i] = ms;
    ok += (md === 'ok') + (ms === 'ok');
  }
  R.tableCorrect = ok; R.cumMist += cum;
  cells.forEach(c => {
    const m = (c.dataset.k === 'd' ? R.mD : R.mS)[+c.dataset.i];
    c.classList.toggle('ok', m === 'ok'); c.classList.toggle('fix', m === 'fix');
  });
  if (ok === 10) {
    sound.ding();
    setTMsg('표를 모두 맞게 채웠어요! 이제 그래프에 속력을 점으로 찍어 보세요.', 'good');
  } else {
    sound.soft();
    const hints = [];
    if (cum) hints.push('잔상 옆 숫자는 처음 위치에서 잰 거리예요. <b>구간 이동 거리 = 나중 위치 − 처음 위치</b> (장면의 주황 괄호)');
    if (empty) hints.push('빈칸이 있어요.');
    if (badD && !cum) hints.push('두 잔상 위치 값의 차이를 다시 계산해 보세요.');
    if (badS) hints.push('속력 = 이동 거리 ÷ 걸린 시간(1 s)');
    setTMsg(`고칠 칸 ${10 - ok}개 — ${hints.join(' ')}`, 'fix');
  }
  updateSteps(); push(); mark();
});
const confirmTbl = $('#confirmTbl');
$('#btnTblClear').addEventListener('click', () => { if (isLocked()) return; confirmTbl.hidden = false; sound.click(); });
$('#noTbl').addEventListener('click', () => { confirmTbl.hidden = true; sound.click(); });
$('#yesTbl').addEventListener('click', () => {
  if (isLocked()) return;
  cells.forEach(c => { c.value = ''; c.classList.remove('ok', 'fix'); });
  R.dist.fill(''); R.spd.fill(''); R.mD.fill(null); R.mS.fill(null); R.brackets.clear();
  confirmTbl.hidden = true; sound.softLow();
  setTMsg('표를 비웠어요.', ''); push(); mark();
});

// ═════════════════════ 자유 낙하 기록 — 시간 조작 ═════════════════════
const btnDrop = $('#btnDrop'), timeRange = $('#timeRange'), timeOut = $('#timeOut');
let tone = null;
function startTone(level) { stopTone(); tone = sound.engine(level); }
function stopTone() { if (tone) { tone.stop(); tone = null; } }
function startRec(stopAt) {
  if (R.t >= T_MAX - EPS) { R.t = 0; R.flashes = []; }
  if (R.t < EPS) { R.drops++; sound.click(); sound._tone({ freq: 240, freq2: 120, type: 'triangle', dur: 0.08, vol: 0.18 }); }
  R.stopAt = stopAt; R.playing = true; R.runCompare = R.compareOn;
  startTone(vel(R.t) / 49);
  updateCtrl(); push();
}
function pauseRec() { R.playing = false; stopTone(); sound.soft(); updateCtrl(); push(); }
btnDrop.addEventListener('click', () => {
  if (isLocked()) return;
  if (R.playing) pauseRec(); else startRec(T_MAX);
});
$('#btnStep1').addEventListener('click', () => {
  if (isLocked()) return;
  if (R.playing) { R.stopAt = Math.min(T_MAX, Math.floor(R.t + EPS) + 1); return; }
  const base = R.t >= T_MAX - EPS ? 0 : R.t;
  startRec(Math.min(T_MAX, Math.floor(base + EPS) + 1));
});
timeRange.addEventListener('input', () => {
  if (isLocked()) { timeRange.value = R.t; return; }
  if (R.playing) { R.playing = false; stopTone(); }
  R.t = clamp(+timeRange.value, 0, T_MAX);
  sound.tick(R.t / T_MAX);
  updateCtrl(); push(); mark();
});
for (const [id, rate] of [['#rate1', 1], ['#rate2', 0.5]]) {
  $(id).addEventListener('click', () => {
    if (isLocked()) return;
    R.rate = rate; setPressed($('#rate1'), $('#rate2'), rate === 1); sound.click();
  });
}
$('#btnGravity').addEventListener('click', () => {
  if (isLocked()) return;
  R.gravityOn = !R.gravityOn; if (R.gravityOn) R.gravityShown = true;
  $('#btnGravity').setAttribute('aria-pressed', String(R.gravityOn));
  R.gravityOn ? sound.rise() : sound.softLow();
  push(); mark();
});
function updateCtrl() {
  const end = R.t >= T_MAX - EPS;
  btnDrop.textContent = R.playing ? '⏸ 일시정지' : end ? '▶ 다시 떨어뜨리기' : R.t > EPS ? '▶ 이어 떨어뜨리기' : '▶ 떨어뜨리기';
  timeRange.value = r1(R.t);
  timeOut.textContent = `${f1(R.t)} s`;
  $('#roTime').textContent = `${f1(R.t)} s`;
  $('#roDist').textContent = `${f1(pos(R.t))} m`;
}
function onRecFrame(dt) {
  if (!R.playing) return;
  const prev = R.t;
  R.t = Math.min(R.stopAt, R.t + dt * R.rate);
  for (let k = 1; k <= T_MAX; k++) if (prev < k - EPS && R.t >= k - EPS) { R.flashes.push({ k, age: 0 }); sound.shutter(); }
  if (tone) tone.set(vel(R.t) / 49);
  if (R.t >= R.stopAt - EPS) {
    R.t = R.stopAt; R.playing = false; stopTone();
    if (R.t >= T_MAX - EPS) {
      sound.thud(0.55);
      if (!R.reached5) { R.reached5 = true; toast('5초 동안의 기록이 끝났어요. 잔상 옆 위치 값으로 표를 채워 보세요.', 3000); }
      if (R.compareOn && R.runCompare) R.compareDone = true;
      updateSteps();
    }
  }
  updateCtrl(); push(); mark();
}

// ═════════════════════ 질량 비교 ═════════════════════
const cvMass = $('#massScene'), cvMG = $('#massGraph');
const selL = $('#selL'), selR = $('#selR');
for (const sel of [selL, selR]) {
  for (const n of OBJ_ORDER) {
    const o = document.createElement('option');
    o.value = n; o.textContent = `${n} (${kgStr(OBJ[n].kg)} kg)`;
    sel.appendChild(o);
  }
}
selL.value = M.L; selR.value = M.R;

// 궤적 계산: 진공은 정확한 식, 공기 있음은 작은 시간 간격 수치 계산
function trajectory(name, air) {
  const o = OBJ[name];
  if (!air) {
    const land = Math.sqrt(H0 / (0.5 * G));
    return { land, vLand: vel(land), x: t => pos(Math.min(t, land)), v: t => (t >= land ? vel(land) : vel(t)) };
  }
  const xs = [0], vs = [0];
  let x = 0, v = 0, land = null, vLand = null;
  for (let n = 1; n < 240 * 30; n++) {
    const a = G * (1 - (v / o.vmax) ** 2);
    const v2 = v + a * DT_AIR, x2 = x + (v + v2) / 2 * DT_AIR;
    if (x2 >= H0) {
      const f = (H0 - x) / (x2 - x);
      land = (n - 1 + f) * DT_AIR; vLand = v + (v2 - v) * f;
      xs.push(H0); vs.push(vLand);
      break;
    }
    x = x2; v = v2; xs.push(x); vs.push(v);
  }
  const look = (arr, t) => {
    if (t >= land) return arr === xs ? H0 : vLand;
    const k = t / DT_AIR, i = Math.floor(k), f = k - i;
    return arr[i] + ((arr[i + 1] ?? arr[i]) - arr[i]) * f;
  };
  return { land, vLand, x: t => look(xs, t), v: t => look(vs, t) };
}
function massRun() {
  if (!M.run) M.run = [trajectory(M.L, M.air), trajectory(M.R, M.air)];
  return M.run;
}
const massTEnd = () => { const r = massRun(); return Math.max(r[0].land, r[1].land); };

function massGeom(W, H) {
  const top = 78, ground = H - 64;
  const ppm = (ground - top) / H0;
  const xs = [Math.round(68 + (W - 68) * 0.3), Math.round(68 + (W - 68) * 0.72)];
  return { W, H, top, ground, ppm, xs, Y: m => top + m * ppm };
}
let particles = null;
function drawObject(ctx, name, x, y, alpha = 1, t = 0) {
  const o = OBJ[name], r = o.r;
  ctx.save(); ctx.globalAlpha = alpha;
  const hi = S.quality === 'high' && alpha === 1;
  if (hi) { ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; }
  if (name === '깃털') {
    ctx.translate(x, y); ctx.rotate(Math.sin(t * 5) * (M.air ? 0.35 : 0) - 0.5);
    ctx.fillStyle = '#fbfbf7'; ctx.strokeStyle = '#b9b39a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -r * 1.1);
    ctx.bezierCurveTo(r * 0.75, -r * 0.6, r * 0.55, r * 0.5, 0, r * 0.95);
    ctx.bezierCurveTo(-r * 0.55, r * 0.5, -r * 0.75, -r * 0.6, 0, -r * 1.1);
    ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke();
    ctx.strokeStyle = '#8f8670'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, -r * 1.05); ctx.quadraticCurveTo(r * 0.08, 0, 0, r * 1.35); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,140,110,.45)'; ctx.lineWidth = 0.8;
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(0, k * r * 0.25); ctx.lineTo(r * 0.5, k * r * 0.25 - r * 0.2); ctx.moveTo(0, k * r * 0.25); ctx.lineTo(-r * 0.5, k * r * 0.25 - r * 0.2); ctx.stroke(); }
    ctx.restore(); return;
  }
  const pal = {
    구슬: ['#e9fbff', '#5fc2e0', '#1d6f8e'], 볼링공: ['#7f8cff', '#2c3aa8', '#121a5c'], 쇠공: ['#ffffff', '#a6adb7', '#4c525b'],
    농구공: ['#ffc58a', '#e8741c', '#93400a'], 야구공: ['#ffffff', '#f1efe8', '#b8b2a2'],
  }[name];
  ball(ctx, x, y, r, ...pal, alpha);
  ctx.shadowColor = 'transparent';
  if (name === '볼링공') {
    ctx.fillStyle = '#0b1030';
    for (const [dx, dy, rr] of [[-0.28, -0.35, 0.13], [0.05, -0.45, 0.13], [-0.05, -0.1, 0.15]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); ctx.fill(); }
  } else if (name === '농구공') {
    ctx.strokeStyle = 'rgba(60,25,5,.8)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - r * 1.25, y, r * 0.85, -0.75, 0.75); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + r * 1.25, y, r * 0.85, Math.PI - 0.75, Math.PI + 0.75); ctx.stroke();
  } else if (name === '야구공') {
    ctx.strokeStyle = '#d33'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(x - r * 1.05, y, r * 0.72, -0.8, 0.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + r * 1.05, y, r * 0.72, Math.PI - 0.8, Math.PI + 0.8); ctx.stroke();
  } else if (name === '구슬') {
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y, r * 0.55, 2.2, 4.4); ctx.stroke();
  }
  ctx.restore();
}
function drawMassScene() {
  const { ctx, W, H } = fit(cvMass);
  const g = massGeom(W, H), { Y, xs, ground } = g;
  const hi = S.quality === 'high';
  // 하늘
  let gr = ctx.createLinearGradient(0, 0, 0, ground);
  gr.addColorStop(0, '#bfe3ff'); gr.addColorStop(1, '#e9f6ff');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // 공기 입자
  if (M.air) {
    if (!particles) particles = Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 1.4, p: i }));
    ctx.fillStyle = 'rgba(80,120,170,.28)';
    const now = performance.now() / 1000;
    for (const p of particles) {
      const px = ((p.x + (hi ? Math.sin(now * 0.4 + p.p) * 0.01 : 0)) % 1) * W;
      const py = top0(g) + ((p.y + (hi ? now * 0.004 * p.s : 0)) % 1) * (ground - top0(g));
      ctx.beginPath(); ctx.arc(px, py, p.s * 1.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 지면 (모래)
  gr = ctx.createLinearGradient(0, ground, 0, H);
  gr.addColorStop(0, '#e2c58f'); gr.addColorStop(1, '#bf9a5c');
  ctx.fillStyle = gr; ctx.fillRect(0, ground, W, H - ground);
  if (hi) {
    ctx.fillStyle = 'rgba(120,85,40,.25)';
    for (let i = 0; i < 70; i++) { const x = (i * 97.13) % W, y = ground + 4 + ((i * 37.7) % (H - ground - 6)); ctx.fillRect(x, y, 2, 1.5); }
  }
  ctx.strokeStyle = '#a7834a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(W, ground); ctx.stroke();
  ctx.fillStyle = '#6b4f22'; ctx.font = font(13, 800); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText('지면', W - 10, ground + (H - ground) / 2);
  // 진공 유리 덮개
  if (!M.air) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.strokeStyle = 'rgba(70,110,160,.55)'; ctx.lineWidth = 2;
    roundRect(ctx, 60, 8, W - 70, ground - 8 + 1, 18); ctx.fill(); ctx.stroke();
    if (hi) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(W - 30, 30, 4, ground - 70); ctx.fillRect(W - 40, 30, 2, ground - 120); }
    ctx.restore();
    tag(ctx, '진공 — 공기와의 마찰 없음', W - 22, 22, { bg: '#e2ecff', fg: '#1f4fa8', px: 12, align: 'right' });
  } else {
    tag(ctx, '공기 있음 — 공기와의 마찰 있음', W - 22, 22, { bg: '#fff4d6', fg: '#7a5200', px: 12, align: 'right' });
  }
  // 자
  const rx = 8, rw = 38;
  gr = ctx.createLinearGradient(rx, 0, rx + rw, 0);
  gr.addColorStop(0, '#fff8d9'); gr.addColorStop(0.6, '#f8e7a6'); gr.addColorStop(1, '#e6cb74');
  ctx.fillStyle = gr; roundRect(ctx, rx, Y(0) - 8, rw, ground - Y(0) + 8, 4); ctx.fill();
  ctx.strokeStyle = '#3a3324'; ctx.lineWidth = 1;
  for (let k = 0; k <= 40; k++) {
    const m = k / 10, y = Math.round(Y(m)) + 0.5, big = k % 5 === 0;
    if (m > H0 + 0.001) break;
    ctx.beginPath(); ctx.moveTo(rx + rw, y); ctx.lineTo(rx + rw - (big ? 9 : 4), y); ctx.stroke();
    if (big) { ctx.fillStyle = '#3a3324'; ctx.font = font(11, 600); ctx.textAlign = 'right'; ctx.fillText(m.toFixed(1), rx + rw - 11, y); }
  }
  ctx.fillStyle = '#5b4a1c'; ctx.font = font(11, 700); ctx.textAlign = 'center'; ctx.fillText('(m)', rx + rw / 2, Y(0) - 16);
  // 레인 머리글
  ctx.textBaseline = 'middle';
  ['왼쪽', '오른쪽'].forEach((side, n) => {
    const name = n ? M.R : M.L;
    tag(ctx, `${side}: ${name} ${kgStr(OBJ[name].kg)} kg`, xs[n], 44, { bg: n ? '#e6efff' : '#fff0e0', fg: n ? '#1f4fa8' : '#9a4a00', px: 12, align: 'center' });
  });
  ctx.fillStyle = '#3c4658'; ctx.font = font(12, 700); ctx.textAlign = 'left';
  ctx.fillText('처음 높이 약 4.0 m', 54, ground + 16);

  const run = massRun(), t = M.t;
  const fl = M.flash;
  // 섬광 잔상과 시각 점선
  const nMax = Math.floor(Math.min(t, massTEnd()) / fl + EPS);
  let lastLabelY = [-99, -99];
  for (let k = 0; k <= nMax; k++) {
    const tk = r2(k * fl);
    const ys = [0, 1].map(n => (tk <= run[n].land + EPS ? Y(run[n].x(tk)) : null));
    const same = ys[0] != null && ys[1] != null && Math.abs(ys[0] - ys[1]) < 1.5;
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(214,48,49,.6)'; ctx.lineWidth = 1.2;
    if (same) { ctx.beginPath(); ctx.moveTo(rx + rw + 4, ys[0]); ctx.lineTo(W - 16, ys[0]); ctx.stroke(); }
    else ys.forEach((y, n) => { if (y != null) { ctx.beginPath(); ctx.moveTo(xs[n] - 34, y); ctx.lineTo(xs[n] + 34, y); ctx.stroke(); } });
    ctx.restore();
    ctx.font = font(12, 800); ctx.fillStyle = '#b3261e'; ctx.textBaseline = 'middle';
    ys.forEach((y, n) => {
      if (y == null || (same && n === 1)) return;
      if (Math.abs(y - lastLabelY[n]) < 14) return;
      lastLabelY[n] = y;
      const lab = `${tStr(tk)}초`;
      if (n === 0) { ctx.textAlign = 'right'; ctx.fillText(lab, xs[0] - 38, y - 7); }
      else { ctx.textAlign = 'left'; ctx.fillText(lab, xs[1] + 38, y - 7); }
    });
    [0, 1].forEach(n => {
      if (ys[n] == null) return;
      if (Math.abs(tk - t) < 0.004 && tk < run[n].land) return;
      drawObject(ctx, n ? M.R : M.L, xs[n], ys[n], 0.35, tk);
    });
  }
  // 물체와 화살표
  [0, 1].forEach(n => {
    const name = n ? M.R : M.L, x = xs[n], y = Y(run[n].x(t)), o = OBJ[name];
    drawObject(ctx, name, x, y, 1, t);
    const wN = weightN(o.kg);
    const len = 12 + (Math.log10(wN) + 2.1) * 8;
    const y0 = y + (name === '깃털' ? 10 : o.r + 2);
    arrow(ctx, x, y0, x, y0 + len, '#d63031', 2.6, 8);
    tag(ctx, '중력', x + 6, y0 + len * 0.6, { bg: 'rgba(255,240,240,.92)', fg: '#b3261e', px: 12 });
    const moving = t > 0 && t < run[n].land;
    if (M.air && name === '깃털' && moving) {
      const vv = run[n].v(t), f = clamp((vv / o.vmax) ** 2, 0, 1);
      if (f > 0.04) {
        arrow(ctx, x, y - 14, x, y - 14 - (8 + f * 22), '#2f6fdb', 2.4, 7);
        tag(ctx, '공기와의 마찰', x - 8, y - 22 - f * 12, { bg: 'rgba(230,239,255,.95)', fg: '#1f4fa8', px: 12, align: 'right' });
      }
    }
  });
  for (const f of M.flashes) {
    const a = 1 - f.age / 0.35;
    ctx.fillStyle = `rgba(255,255,255,${a * 0.35})`; ctx.fillRect(0, 0, W, ground);
  }
}
const top0 = g => g.top - 30;

function drawMassGraph() {
  const { ctx, W, H } = fit(cvMG);
  ctx.clearRect(0, 0, W, H);
  const run = massRun();
  const tEnd = massTEnd();
  const xMax = tEnd > 1.0001 ? Math.ceil(tEnd) : 1, yMax = 10;
  const L = 46, Rr = 16, T = 12, B = 36, pw = W - L - Rr, ph = H - T - B;
  const X = t => L + (t / xMax) * pw, Y = v => T + ph - (v / yMax) * ph;
  ctx.fillStyle = '#fff'; ctx.fillRect(L, T, pw, ph);
  const xStep = xMax === 1 ? 0.1 : 0.5;
  for (let t = 0; t <= xMax + EPS; t += xStep) {
    const x = Math.round(X(t)) + 0.5; ctx.strokeStyle = '#e6eaf0'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke();
  }
  for (let v = 0; v <= yMax; v += 1) {
    const y = Math.round(Y(v)) + 0.5; ctx.strokeStyle = v % 2 ? '#eef1f5' : '#dfe4ec';
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke();
  }
  ctx.strokeStyle = '#2c3547'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(L, T - 4); ctx.lineTo(L, T + ph); ctx.lineTo(L + pw + 4, T + ph); ctx.stroke();
  ctx.fillStyle = '#2c3547'; ctx.font = font(12, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const lStep = xMax === 1 ? 0.1 : 1;
  for (let t = 0; t <= xMax + EPS; t += lStep) {
    if (xMax === 1 && pw < 420 && Math.round(t * 10) % 2) continue;
    ctx.fillText(xMax === 1 ? (Math.round(t * 10) / 10).toString() : String(Math.round(t)), X(t), T + ph + 4);
  }
  ctx.textAlign = 'right'; ctx.fillText('시간(s)', L + pw, T + ph + 19);
  ctx.textBaseline = 'middle';
  for (let v = 0; v <= yMax; v += 2) ctx.fillText(String(v), L - 6, Y(v));
  ctx.save(); ctx.translate(12, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center';
  ctx.fillText('속력(m/s)', 0, 0); ctx.restore();
  // 두 선
  const cols = ['#e07a1f', '#2f6fdb'];
  [0, 1].forEach(n => {
    const tt = Math.min(M.t, run[n].land);
    if (tt <= 0) return;
    ctx.save(); ctx.strokeStyle = cols[n]; ctx.lineWidth = n ? 2.4 : 4; ctx.lineCap = 'round';
    if (n) ctx.setLineDash([7, 6]);
    ctx.beginPath();
    const steps = Math.max(8, Math.ceil(tt / 0.01));
    for (let k = 0; k <= steps; k++) { const s = tt * k / steps; const x = X(s), y = Y(run[n].v(s)); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.restore();
    ctx.fillStyle = cols[n]; ctx.beginPath(); ctx.arc(X(tt), Y(run[n].v(tt)), 4, 0, Math.PI * 2); ctx.fill();
  });
  // 범례
  ctx.font = font(12, 700); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  let lx = L + 10; const ly = T + 12;
  [0, 1].forEach(n => {
    const label = `${n ? '오른쪽' : '왼쪽'}: ${n ? M.R : M.L}`;
    ctx.save(); ctx.strokeStyle = cols[n]; ctx.lineWidth = n ? 2.4 : 4; if (n) ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 24, ly); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#2c3547'; ctx.fillText(label, lx + 30, ly);
    lx += 30 + ctx.measureText(label).width + 18;
  });
}

function massCards() {
  const run = massRun();
  [0, 1].forEach(n => {
    const name = n ? M.R : M.L, o = OBJ[name], el = n ? $('#cardR') : $('#cardL');
    const landed = M.t >= run[n].land - EPS && M.t > 0;
    const t = Math.min(M.t, run[n].land);
    el.className = 'panel card' + (n ? ' r' : '');
    el.innerHTML = `<h3>${name} <small>${n ? '오른쪽' : '왼쪽'}</small></h3>
      <dl>
        <dt>질량</dt><dd>${kgStr(o.kg)} kg</dd>
        <dt>무게 <span class="f">= 질량 × 9.8</span></dt><dd>${weightN(o.kg)} N</dd>
        <dt>${landed ? '도착 순간 속력' : '지금 속력'}</dt><dd>${f2(run[n].v(t))} m/s</dd>
        <dt>이동 거리</dt><dd>${f2(run[n].x(t))} m</dd>
        <dt>지면 도착 시간</dt><dd>${landed ? f2(run[n].land) + ' s' : '—'}</dd>
      </dl>`;
  });
}
const resultLine = $('#resultLine');
const predText = p => ({ left: '왼쪽 먼저', right: '오른쪽 먼저', same: '동시에' }[p] || '고르지 않음');
function setMassBtn() {
  const b = $('#btnMassDrop');
  const done = M.run && M.t >= massTEnd() - EPS && M.t > 0;
  b.textContent = M.playing ? '⏸ 일시정지' : done ? '▶ 다시 떨어뜨리기' : M.t > 0 ? '▶ 이어 떨어뜨리기' : '▶ 동시에 떨어뜨리기';
}
function setupChanged() {
  M.playing = false; stopTone(); M.t = 0; M.run = null; M.flashes = [];
  M.landed = [false, false]; M.landTimes = [null, null]; M.landSpeeds = [null, null];
  M.pred = null; paintPred();
  resultLine.className = 'rline';
  resultLine.textContent = M.message || '어느 것이 먼저 지면에 닿을지 예상을 고른 뒤 떨어뜨려 보세요.';
  M.message = null;
  setMassBtn(); massCards(); push(); mark();
}
function paintPred() {
  for (const [id, p] of [['#prL', 'left'], ['#prR', 'right'], ['#prS', 'same']]) $(id).setAttribute('aria-pressed', String(M.pred === p));
}
selL.addEventListener('change', () => { if (isLocked()) { selL.value = M.L; return; } M.L = selL.value; sound.click(); setupChanged(); });
selR.addEventListener('change', () => { if (isLocked()) { selR.value = M.R; return; } M.R = selR.value; sound.click(); setupChanged(); });
for (const [id, air] of [['#airVac', false], ['#airOn', true]]) {
  $(id).addEventListener('click', () => {
    if (isLocked() || M.air === air) return;
    M.air = air; setPressed($('#airVac'), $('#airOn'), !air);
    air ? sound.airIn() : sound.hissOut();
    setupChanged();
  });
}
for (const [id, fl] of [['#fl3', 0.3], ['#fl1', 0.1]]) {
  $(id).addEventListener('click', () => {
    if (isLocked()) return;
    M.flash = fl; setPressed($('#fl3'), $('#fl1'), fl === 0.3); sound.shutter(); push(); mark();
  });
}
for (const [id, rate] of [['#mr1', 1], ['#mr4', 0.25], ['#mr10', 0.1]]) {
  $(id).addEventListener('click', () => {
    if (isLocked()) return;
    M.rate = rate;
    for (const [i2, r2v] of [['#mr1', 1], ['#mr4', 0.25], ['#mr10', 0.1]]) $(i2).setAttribute('aria-pressed', String(r2v === rate));
    sound.click();
  });
}
for (const [id, p] of [['#prL', 'left'], ['#prR', 'right'], ['#prS', 'same']]) {
  $(id).addEventListener('click', () => {
    if (isLocked()) return;
    M.pred = p; paintPred(); sound.record();
    resultLine.className = 'rline';
    resultLine.textContent = `예상: ${predText(p)} — 이제 [동시에 떨어뜨리기]를 눌러 보세요.`;
    push();
  });
}
$('#btnMassDrop').addEventListener('click', () => {
  if (isLocked()) return;
  if (M.playing) { M.playing = false; stopTone(); sound.soft(); setMassBtn(); return; }
  const end = M.run && M.t >= massTEnd() - EPS && M.t > 0;
  if (end || M.t === 0) {
    M.t = 0; M.landed = [false, false]; M.landTimes = [null, null]; M.landSpeeds = [null, null]; M.flashes = [];
    massRun();
    M.lastPred = M.pred;
    if (!M.pred) toast('먼저 예상해 보세요! (이번에는 예상 없이 떨어뜨려요)', 2600);
    sound._tone({ freq: 240, freq2: 120, type: 'triangle', dur: 0.08, vol: 0.18 });
    sound.shutter();
    resultLine.className = 'rline';
    resultLine.textContent = `예상: ${predText(M.pred)} → 결과: 떨어지는 중…`;
  }
  M.playing = true;
  stopTone(); tone = M.air ? sound.sweep() : sound.engine(0);
  setMassBtn(); push();
});
function onMassFrame(dt) {
  if (M.flashes.length) { M.flashes.forEach(f => (f.age += dt)); M.flashes = M.flashes.filter(f => f.age < 0.35); mark(); }
  if (M.air && S.quality === 'high' && S.mode === 'mass') mark();
  if (!M.playing) return;
  const run = massRun(), prev = M.t, tEnd = massTEnd();
  M.t = Math.min(tEnd, M.t + dt * M.rate);
  // 섬광
  const kPrev = Math.floor(prev / M.flash + EPS), kNow = Math.floor(M.t / M.flash + EPS);
  if (kNow > kPrev && M.t < tEnd - EPS) { M.flashes.push({ age: 0 }); sound.shutter(); }
  if (tone) tone.set(clamp(Math.max(run[0].v(M.t), run[1].v(M.t)) / 9, 0, 1));
  [0, 1].forEach(n => {
    if (!M.landed[n] && M.t >= run[n].land - EPS) {
      M.landed[n] = true;
      M.landTimes[n] = r2(run[n].land); M.landSpeeds[n] = r2(run[n].vLand);
      const name = n ? M.R : M.L;
      if (name === '깃털') sound.rustle();
      else sound.thud(clamp((Math.log10(OBJ[name].kg) + 2) / 2.7, 0, 1));
    }
  });
  if (M.t >= tEnd - EPS) { M.playing = false; stopTone(); finishMass(); }
  massCards(); setMassBtn(); push(); mark();
}
function finishMass() {
  const [a, b] = M.landTimes;
  const res = a < b ? 'left' : a > b ? 'right' : 'same';
  const resText = { left: `왼쪽(${M.L})이 먼저`, right: `오른쪽(${M.R})이 먼저`, same: '동시에' }[res];
  const kgDiff = OBJ[M.L].kg !== OBJ[M.R].kg;
  if (!M.air && kgDiff) M.vacPairs++;
  const hasFeather = M.L === '깃털' || M.R === '깃털';
  if (M.air && hasFeather) M.airFeather = true;
  if (M.flash === 0.1) M.flash01Done = true;
  {
    const pk = [M.L, M.R].sort().join('+');
    if (M.air && hasFeather && kgDiff && !M.airFeatherPairs.includes(pk)) M.airFeatherPairs.push(pk);
    if (!M.air && M.airFeatherPairs.includes(pk)) M.vacAfterAir = true;
  }
  M.drops.push({ objects: [M.L, M.R], air: M.air, prediction: M.lastPred, landTimesS: [...M.landTimes] });
  if (M.drops.length > 10) M.drops.shift();
  let extra = '';
  const pairKey = [M.L, M.R].sort().join('+');
  if (M.air && res !== 'same') { extra = ' 같은 두 물체를 [진공]으로 바꿔서도 떨어뜨려 보세요.'; M.lastAirResult = { pairKey, res }; }
  else if (!M.air && M.lastAirResult && M.lastAirResult.pairKey === pairKey && M.lastAirResult.res !== res) extra = ' 질량은 바뀌지 않았는데 결과가 달라졌어요. 무엇이 달라졌을까요?';
  if (!M.air && res === 'same' && kgDiff) extra = extra || ' 질량이 달라도 속력이 똑같이 늘어나요 — 두 선이 겹쳐요.';
  resultLine.textContent = `예상: ${predText(M.lastPred)} → 결과: ${resText} 닿았어요 (${f2(a)} s, ${f2(b)} s).${extra}`;
  const match = M.lastPred === res;
  resultLine.className = 'rline ' + (match ? 'good' : M.lastPred ? 'diff' : '');
  setTimeout(() => (match ? sound.ding() : M.lastPred ? sound.curious() : sound.arrive()), 250);
  updateSteps(); push();
}

// ═════════════════════ 탭·단계·공통 ═════════════════════
function setMode(m, quiet = false) {
  if (S.mode === m) return;
  if (R.playing) { R.playing = false; }
  if (M.playing) { M.playing = false; }
  stopTone();
  S.mode = m;
  $('#viewRecord').hidden = m !== 'record'; $('#viewMass').hidden = m !== 'mass';
  document.body.className = 'mode-' + m;
  setPressed($('#tabRecord'), $('#tabMass'), m === 'record');
  const b = m === 'record' ? $('#tabRecord') : $('#tabMass');
  if (!quiet) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); sound.whoosh(); }
  updateCtrl(); setMassBtn(); massCards(); push(); mark();
}
$('#tabRecord').addEventListener('click', () => setMode('record'));
$('#tabMass').addEventListener('click', () => setMode('mass'));

function updateSteps() {
  const done = [R.reached5, R.tableCorrect === 10, R.vtCorrect, R.stair.tries.size > 0, M.drops.length > 0];
  let reach = 1;
  while (reach < 5 && done[reach - 1]) reach++;
  if (done[4]) reach = 5;
  S.step = Math.max(S.step, reach);
  push();    // 활동 순서 칩(✓)은 미션 목록과 같은 판정으로 renderSteps()가 그림
}

$('#btnReset').addEventListener('click', () => {
  if (isLocked()) return;
  R.playing = false; M.playing = false; stopTone();
  R.t = 0; R.flashes = []; R.stair.start = 2; R.stair.shown = 2; R.stair.anim = 0; R.stair.drag = false;
  M.t = 0; M.run = null; M.flashes = []; M.landed = [false, false]; M.landTimes = [null, null]; M.landSpeeds = [null, null];
  confirmTbl.hidden = true; confirmVT.hidden = true;
  resultLine.className = 'rline';
  resultLine.textContent = '어느 것이 먼저 지면에 닿을지 예상을 고른 뒤 떨어뜨려 보세요.';
  sound.whoosh();
  toast('처음 상태로 돌렸어요. 표·그래프 점·실험 기록은 그대로예요.');
  updateCtrl(); setMassBtn(); massCards(); push(); mark();
});

// 품질
const btnQuality = $('#btnQuality');
function setQuality(q) {
  S.quality = q;
  btnQuality.textContent = `품질: ${q === 'high' ? '높음' : '낮음'}`;
  mark();
}
btnQuality.addEventListener('click', () => { if (isLocked()) return; setQuality(S.quality === 'high' ? 'low' : 'high'); sound.click(); });
const fpsMon = new FpsMonitor(() => {
  if (S.quality === 'high') { setQuality('low'); toast('화면이 느려서 그래픽 품질을 낮췄어요.'); }
}, { threshold: 30, window: 4 });

// 음소거
const btnMute = $('#btnMute');
const paintMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', String(sound.muted)); };
btnMute.addEventListener('click', () => { sound.toggleMute(); paintMute(); if (!sound.muted) sound.click(); else stopTone(); });
paintMute();

// 스페이스바: 떨어뜨리기/일시정지
window.addEventListener('keydown', e => {
  if (e.key !== ' ' || isLocked()) return;
  const t = e.target;
  if (t && (['INPUT', 'BUTTON', 'SELECT', 'A', 'CANVAS', 'SUMMARY'].includes(t.tagName))) return;
  e.preventDefault();
  (S.mode === 'record' ? btnDrop : $('#btnMassDrop')).click();
});
window.addEventListener('keydown', e => { if (e.key === 'Escape') { confirmTbl.hidden = true; confirmVT.hidden = true; } });

// ── SimBridge ───────────────────────────────────────
window.SimBridge.init(UNIT);
let lockedNow = false;
function lockStop() {
  if (R.playing || M.playing) { R.playing = false; M.playing = false; stopTone(); updateCtrl(); setMassBtn(); needPush = false; sendState(); }
  onLockChange(true);
}
function onLockChange(on) {
  if (on === lockedNow) return;
  if (on) { save.saveNow(snapshotSave); closeMissions(); closeRestart(); guide && guide.hide(); }
  lockedNow = on;
  save.paused = on;            // 잠근 뒤에는 저장 내용을 바꾸지 않음
}
window.SimBridge.onLock = lockStop;
new MutationObserver(() => { if (isLocked()) lockStop(); else onLockChange(false); })
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
const numOrNull = s => { const v = num(s); return v == null || Number.isNaN(v) ? null : v; };
function sendState() {
  const kg = [OBJ[M.L].kg, OBJ[M.R].kg];
  window.SimBridge.setState({
    mode: S.mode,
    step: S.step,
    timeS: r1(R.t),
    distanceM: r1(pos(R.t)),
    speedMS: r1(vel(R.t)),
    drops: R.drops,
    tableDist: R.dist.map(numOrNull),
    tableSpeed: R.spd.map(numOrNull),
    tableCorrect: R.tableCorrect,
    tableChecks: R.tableChecks,
    cumulativeMistakes: R.cumMist,
    vtPoints: R.pts.map(p => [ptT(p), ptV(p)]),
    vtCorrect: R.vtCorrect,
    vtIntegerMistakes: R.vtIntMist,
    graphChecks: R.graphChecks,
    stepStartS: R.stair.used ? R.stair.start : null,
    stepGainMS: R.stair.used ? r1(vel(R.stair.start + 1) - vel(R.stair.start)) : null,
    stepTriesCount: R.stair.tries.size,
    compareOn: R.compareOn,
    compareDone: R.compareDone,
    gravityArrowShown: R.gravityShown,
    massObjects: [M.L, M.R],
    massKg: kg,
    weightN: kg.map(weightN),
    air: M.air,
    flashS: M.flash,
    prediction: M.run && M.t > 0 ? M.lastPred : M.pred,
    landTimesS: [...M.landTimes],
    landSpeedsMS: [...M.landSpeeds],
    massDrops: M.drops.map(d => ({ ...d, objects: [...d.objects], landTimesS: [...d.landTimesS] })),
    vacuumPairsTried: M.vacPairs,
    airFeatherTried: M.airFeather,
  });
  if (!missionsReady) return;
  checkMissions();
  if (!isLocked()) save.saveSoon(snapshotSave);
}

// ── 미션 (학생용 진행 표시 + SimBridge.progress) ─────────
var missionsReady = false;
const sfxTone = o => sound._tone(o);
const sfx = {
  mission() { [880, 1319].forEach((f, i) => sfxTone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => sfxTone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => sfxTone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); sfxTone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
};
const tabs = { record: $('#tabRecord'), mass: $('#tabMass') };
const GROUPS = [
  { tab: 'record', name: '① 자유 낙하 기록' },
  { tab: 'mass', name: '② 질량 비교' },
];
const TABNUM = { record: '①', mass: '②' };
const pairDiff = () => OBJ[M.L].kg !== OBJ[M.R].kg;
const hasFeather = () => M.L === '깃털' || M.R === '깃털';
// step: 자유 낙하 기록 탭의 '활동 순서' 칩 이름 (칩 ✓ = 미션 ✓)
const MISSIONS = [
  { id: 'drop5', label: '떨어뜨림', tab: 'record', step: '떨어뜨리기', text: '1 kg 공을 5초까지 떨어뜨려 1초마다 잔상 남기기', ok: () => R.reached5 },
  { id: 'table', label: '표', tab: 'record', step: '표', text: '구간 이동 거리·속력 표 10칸을 채우고 [표 확인]으로 완성하기', ok: () => R.tableCorrect === 10 },
  { id: 'graph', label: '그래프', tab: 'record', step: '그래프', text: '속력을 점으로 찍고 [그래프 확인]으로 시간-속력 그래프 완성하기', ok: () => R.vtCorrect },
  { id: 'stair', label: '1초계단', tab: 'record', step: '1초 계단', text: '[1초 계단]으로 1초 동안 속력이 얼마나 늘어나는지 보기', ok: () => R.stair.tries.size > 0 },
  { id: 'compare', label: '등속비교', tab: 'record', step: '등속 비교', text: '[등속 운동과 비교]를 켠 채로 5초까지 떨어뜨리기', ok: () => R.compareDone },
  { id: 'gravity', label: '중력', tab: 'record', step: '중력 방향', text: '[중력 화살표]를 켜서 공에 작용하는 중력의 방향 보기', ok: () => R.gravityShown },
  { id: 'predict', label: '예상낙하', tab: 'mass', text: '어느 것이 먼저 닿을지 예상을 고른 뒤 두 물체를 동시에 떨어뜨리기', ok: () => M.drops.some(d => d.prediction) },
  { id: 'vacPair', label: '진공비교', tab: 'mass', text: '[진공]에서 질량이 다른 두 물체를 떨어뜨려 도착 시간 비교하기', ok: () => M.vacPairs > 0 },
  { id: 'flash01', label: '섬광간격', tab: 'mass', text: '섬광 간격을 [0.1초]로 바꿔 떨어뜨리고 잔상 간격 보기', ok: () => M.flash01Done },
  { id: 'airFeather', label: '공기깃털', tab: 'mass', text: '[공기 있음]에서 깃털과 다른 물체를 함께 떨어뜨리기', ok: () => M.airFeatherPairs.length > 0 },
  { id: 'vacFeather', label: '진공깃털', tab: 'mass', text: '공기 있음에서 떨어뜨린 두 물체 그대로 [진공]에서도 떨어뜨리기', ok: () => M.vacAfterAir },
];

// 힌트(교사가 웹앱 대시보드에서 켬) — 무엇을 어떻게만 알려 주고 값·결과는 말하지 않음 (lib/sim-guide.js)
const firstCell = cls => cells.find(c => (cls ? c.classList.contains(cls) : !c.value));
const dropHint = text => (R.playing
  ? { target: '#recScene', action: 'look', text: '공이 떨어지는 동안 1초마다 잔상과 위치 값이 남는 것을 지켜봐요.' }
  : { target: '#btnDrop', action: 'click', text });
const massDone = () => M.run && M.t > 0 && M.t >= massTEnd() - EPS;
const massDropHint = (text, needPred = false) => {
  if (M.playing) return { target: '#massScene', action: 'look', text: '두 물체가 떨어지는 동안 잔상과 그래프를 지켜봐요.' };
  if (needPred && !M.pred && (M.t === 0 || massDone())) return { target: () => $('#prL').parentElement, action: 'click', text: '어느 것이 먼저 지면에 닿을지 <b>예상</b> 하나를 골라요.' };
  return { target: '#btnMassDrop', action: 'click', text };
};
const HINTS = {
  drop5: () => dropHint('<b>▶ 떨어뜨리기</b>를 눌러 5초까지 떨어뜨려요. (<b>1초씩 ▶</b>로 끊어 가도 돼요)'),
  table: () => {
    if (!R.reached5) return dropHint('먼저 <b>▶ 떨어뜨리기</b>로 5초까지의 잔상을 남겨요.');
    const fix = firstCell('fix');
    if (fix) return { target: fix, action: 'type', text: '주황 칸을 다시 계산해서 고쳐 써요. 장면의 위치 값을 다시 살펴봐요.' };
    const c = firstCell();
    if (c) return { target: c, action: 'type', text: c.dataset.k === 'd'
      ? '구간 이동 거리 = <b>나중 위치 − 처음 위치</b>로 구해 써요. (Enter로 다음 칸)'
      : '속력 = <b>구간 이동 거리 ÷ 걸린 시간(1 s)</b>으로 구해 써요.' };
    return { target: '#btnTblCheck', action: 'click', text: '다 썼으면 <b>표 확인</b>을 눌러요.' };
  },
  graph: () => {
    if (R.ptMarks && R.ptMarks.includes('fix')) return { target: '#vtGraph', at: [0.3, 0.25], action: 'click', text: '주황 점은 다시 눌러 지우고, 표의 속력을 <b>시간 구간의 가운데</b> 시각에 다시 찍어요.' };
    if (R.pts.length < 5) return { target: '#vtGraph', at: [0.3, 0.25], action: 'click', text: '표의 속력을 <b>시간 구간의 가운데</b> 시각에 맞춰 그래프를 눌러 점으로 찍어요.' };
    return { target: '#vtCheck', action: 'click', text: '점을 다 찍었으면 <b>그래프 확인</b>을 눌러요.' };
  },
  stair: () => (R.vtCorrect
    ? { target: '#btnStair', action: 'click', text: '<b>1초 계단</b>을 눌러 1초 동안 속력이 얼마나 늘어나는지 봐요.' }
    : { target: '#vtCheck', action: 'click', text: '먼저 그래프를 맞게 완성하면 <b>1초 계단</b>이 열려요.' }),
  compare: () => (!R.compareOn
    ? { target: '#btnCompare', action: 'click', text: '<b>등속 운동과 비교</b>를 눌러 켜요.' }
    : dropHint('비교를 켠 채로 <b>▶ 떨어뜨리기</b>를 눌러 5초까지 두 공을 함께 떨어뜨려요.')),
  gravity: { target: '#btnGravity', action: 'click', text: '<b>중력 화살표</b>를 눌러 공에 작용하는 중력의 방향을 봐요.' },
  predict: () => massDropHint('예상을 골랐으면 <b>▶ 동시에 떨어뜨리기</b>를 눌러요.', true),
  vacPair: () => {
    if (M.air) return { target: '#airVac', action: 'click', text: '<b>진공</b>을 골라요.' };
    if (!pairDiff()) return { target: '#selR', action: 'click', text: '두 물체의 <b>질량이 다르게</b> 골라요.' };
    return massDropHint('<b>▶ 동시에 떨어뜨리기</b>를 눌러 두 물체의 도착 시간을 비교해요.');
  },
  flash01: () => (M.flash !== 0.1
    ? { target: '#fl1', action: 'click', text: '섬광 간격 <b>0.1초</b>를 골라요.' }
    : massDropHint('<b>▶ 동시에 떨어뜨리기</b>를 눌러 촘촘한 잔상의 간격을 살펴봐요.')),
  airFeather: () => {
    if (!M.air) return { target: '#airOn', action: 'click', text: '<b>공기 있음</b>을 골라요.' };
    if (!hasFeather() || !pairDiff()) return { target: hasFeather() ? '#selL' : '#selR', action: 'click', text: '한쪽은 <b>깃털</b>, 다른 쪽은 다른 물체로 골라요.' };
    return massDropHint('<b>▶ 동시에 떨어뜨리기</b>를 눌러요.');
  },
  vacFeather: () => {
    if (!M.airFeatherPairs.length) return HINTS.airFeather();
    if (M.air) return { target: '#airVac', action: 'click', text: '물체는 그대로 두고 <b>진공</b>을 골라요.' };
    if (!M.airFeatherPairs.includes([M.L, M.R].sort().join('+'))) return { target: '#selR', action: 'click', text: '공기 있음에서 떨어뜨렸던 <b>같은 두 물체</b>를 골라요.' };
    return massDropHint('<b>▶ 동시에 떨어뜨리기</b>를 눌러 공기 있음 때와 비교해요.');
  },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
let guide = null;
function progressExtra() {
  return {
    table: `${R.tableCorrect}/10`,
    graph: R.vtCorrect ? '완성' : `점 ${R.pts.length}개`,
    massDrops: M.drops.length,
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!isLocked()) {
      const steps = {}, labels = {};
      MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      window.SimBridge.progress(steps, labels, progressExtra());
    }
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
    setTimeout(() => {
      if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 ${GROUPS.length}개·소미션 ${n}개`, 4200); sfx.fanfare(); }
      else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
      else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    }, 250);
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshotSave);
  }
}
function renderSteps() {
  const ms = MISSIONS.filter(m => m.tab === 'record');
  const next = ms.find(m => !MDONE.has(m.id));
  const num = '①②③④⑤⑥⑦⑧⑨';
  $('#steps').innerHTML = ms.map((m, i) =>
    `<span class="chip${MDONE.has(m.id) ? ' done' : ''}${next === m ? ' now' : ''}" data-step="${i + 1}">${num[i]} ${m.step}</span>`).join('');
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  for (const g of GROUPS) {
    const d = groupDone(g);
    tabs[g.tab].classList.toggle('done', d); tabs[g.tab].title = d ? '대미션 완료!' : '';
  }
  const next = MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  renderSteps();
  guide && guide.refresh();
}
function placePop(pop, btn) {
  const cr = btn.getBoundingClientRect();
  pop.style.top = `${Math.round(cr.bottom + 6)}px`;
}
function openMissions() { renderMissions(); placePop($('#missionPop'), $('#btnMission')); $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b) return;
  closeMissions();
  setMode(b.dataset.tab);
  guide && guide.refresh();
});
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#missionPop, #btnMission')) closeMissions();
  if (!e.target.closest('#restartPop, #btnRestart')) closeRestart();
});
window.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMissions(); closeRestart(); } });

// ── 이어 하기 (SimSave, 키 science-sim:save:15-3-3-1-02-old, version 1) ──
const save = new SimSave(UNIT, { version: 1 });
function snapshotSave() {
  const finished = !M.playing && massDone();
  return {
    mode: S.mode, quality: S.quality, missions: [...MDONE], step: S.step,
    R: {
      t: R.playing ? r1(R.t) : R.t, rate: R.rate, drops: R.drops, reached5: R.reached5,
      gravityOn: R.gravityOn, gravityShown: R.gravityShown, compareOn: R.compareOn, compareDone: R.compareDone,
      dist: [...R.dist], spd: [...R.spd], mD: [...R.mD], mS: [...R.mS],
      tableCorrect: R.tableCorrect, tableChecks: R.tableChecks, cumMist: R.cumMist, brackets: [...R.brackets],
      pts: R.pts.map(p => [...p]), ptMarks: R.ptMarks ? [...R.ptMarks] : null, vtCorrect: R.vtCorrect,
      vtIntMist: R.vtIntMist, graphChecks: R.graphChecks, bands: R.bands, erase: R.erase,
      stair: { on: R.stair.on, start: R.stair.start, used: R.stair.used, tries: [...R.stair.tries] },
    },
    M: {
      L: M.L, R: M.R, air: M.air, flash: M.flash, rate: M.rate, pred: M.pred, lastPred: M.lastPred,
      drops: M.drops, vacPairs: M.vacPairs, airFeather: M.airFeather, lastAirResult: M.lastAirResult,
      flash01Done: M.flash01Done, airFeatherPairs: [...M.airFeatherPairs], vacAfterAir: M.vacAfterAir,
      finished, landTimes: finished ? [...M.landTimes] : null, landSpeeds: finished ? [...M.landSpeeds] : null,
    },
    msg: {
      tbl: [tblMsg.innerHTML, tblMsg.className], g: [gMsg.innerHTML, gMsg.className],
      res: M.playing || (M.t > 0 && !finished) ? null : [resultLine.textContent, resultLine.className],
    },
  };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions) {
      if (typeof d.step === 'number') S.step = d.step;
      if (d.R) {
        const { stair, brackets, ...r } = d.R;
        Object.assign(R, r);
        R.t = clamp(+R.t || 0, 0, T_MAX);
        R.brackets = new Set(brackets || []);
        if (stair) Object.assign(R.stair, { on: !!stair.on, start: stair.start ?? 2, shown: stair.start ?? 2, used: !!stair.used, tries: new Set(stair.tries || []), anim: 1 });
        R.lineAnim = 1;
      }
      if (d.M) {
        const { finished, landTimes, landSpeeds, ...m } = d.M;
        Object.assign(M, m);
        if (!OBJ[M.L]) M.L = '구슬';
        if (!OBJ[M.R]) M.R = '깃털';
        M.run = null; M.t = 0;
        if (finished && landTimes) {
          M.t = massTEnd(); M.landed = [true, true]; M.landTimes = landTimes; M.landSpeeds = landSpeeds;
        }
      }
      if (d.msg) {
        if (d.msg.tbl) { tblMsg.innerHTML = d.msg.tbl[0]; tblMsg.className = d.msg.tbl[1]; }
        if (d.msg.g) { gMsg.innerHTML = d.msg.g[0]; gMsg.className = d.msg.g[1]; }
        if (d.msg.res) { resultLine.textContent = d.msg.res[0]; resultLine.className = d.msg.res[1]; }
      }
      // 화면 단추·칸 맞추기
      cells.forEach(c => {
        const i = +c.dataset.i, dk = c.dataset.k === 'd';
        c.value = (dk ? R.dist : R.spd)[i] || '';
        const mk = (dk ? R.mD : R.mS)[i];
        c.classList.toggle('ok', mk === 'ok'); c.classList.toggle('fix', mk === 'fix');
      });
      setPressed($('#rate1'), $('#rate2'), R.rate === 1);
      $('#btnGravity').setAttribute('aria-pressed', String(R.gravityOn));
      $('#btnCompare').setAttribute('aria-pressed', String(R.compareOn));
      setPressed($('#vtDraw'), $('#vtErase'), !R.erase);
      selL.value = M.L; selR.value = M.R;
      setPressed($('#airVac'), $('#airOn'), !M.air);
      setPressed($('#fl3'), $('#fl1'), M.flash !== 0.1);
      for (const [i2, r2v] of [['#mr1', 1], ['#mr4', 0.25], ['#mr10', 0.1]]) $(i2).setAttribute('aria-pressed', String(r2v === M.rate));
      paintPred();
    }
    if (d.mode === 'mass' || d.mode === 'record') setMode(d.mode, true);
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() { placePop($('#restartPop'), $('#btnRestart')); $('#restartPop').hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', e => { if (isLocked()) return; e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); });
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', () => {
  if (isLocked()) return;
  // 표·그래프 점·떨어뜨린 기록·도구만 지우고 미션 완료 기록은 남김
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: S.quality, mode: S.mode, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
});
$('#rsAll').addEventListener('click', () => {
  if (isLocked()) return;
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
});

const restored = restoreSaved();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => S.mode,
  tabButton: t => tabs[t], tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => isLocked(),
  onShow: () => { if (!isLocked()) window.SimBridge.setState({ simHints: { ...guide.count } }); },
});
missionsReady = true;
checkMissions(true);
renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}

// ── 반복 ────────────────────────────────────────────
let last = performance.now(), lastPush = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  fpsMon.update(dt);
  onRecFrame(dt);
  onMassFrame(dt);
  if (R.flashes.length) { R.flashes.forEach(f => (f.age += dt)); R.flashes = R.flashes.filter(f => f.age < 0.4); mark(); }
  if (R.lineAnim < 1) { R.lineAnim = Math.min(1, R.lineAnim + dt / 0.8); mark(); }
  if (R.stair.on) {
    if (R.stair.shown !== R.stair.start) {
      const d = R.stair.start - R.stair.shown, st = dt * 6;
      R.stair.shown = Math.abs(d) <= st ? R.stair.start : R.stair.shown + Math.sign(d) * st; mark();
    }
    if (R.stair.anim < 1) { R.stair.anim = Math.min(1, R.stair.anim + dt / 0.4); mark(); }
  }
  const vTarget = R.vtCorrect ? vel(R.t) : 0;
  if (Math.abs(R.meterV - vTarget) > 0.01) { R.meterV += (vTarget - R.meterV) * (1 - Math.exp(-14 * dt)); mark(); }
  if (dirty) {
    dirty = false;
    if (S.mode === 'record') { drawRecScene(); drawMeter(); drawVT(); }
    else { drawMassScene(); drawMassGraph(); }
  }
  if (needPush && (now - lastPush > 120 || (!R.playing && !M.playing))) { needPush = false; lastPush = now; sendState(); }
  requestAnimationFrame(frame);
}

const ro = new ResizeObserver(() => mark());
[cvRec, cvMeter, cvVT, cvMass, cvMG].forEach(c => ro.observe(c));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(mark);
updateCtrl(); updateTools(); updateSteps(); setMassBtn(); massCards(); sendState();
requestAnimationFrame(frame);

// 콘솔·자동 점검 확인용 (모형 상태만)
window.__sim = { S, R, M, missions: MDONE, guide };
