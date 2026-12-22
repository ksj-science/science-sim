// ② 입자 모형 — 온도를 바꾸면 입자는? (교과서 그림 Ⅵ-8을 움직이게)
import { makeView, rrect, label, arrow } from './view.js';

const VW = 880, VH = 700;
const N = 400;
const X0 = 250, X1 = 510, FLOOR = 440, CYL_TOP = 86;   // 원통 안쪽
const hOf = (t) => 100 * (273 + t) / 273;               // 평형 높이(px): 0 ℃ 100, 273 ℃ 200, 546 ℃ 300 (추 무게를 273 ℃에서 200 px이 되게 맞춤)
const vOf = (t) => 240 * Math.sqrt((273 + t) / 273);    // 입자 평균 빠르기(px/s) ∝ √(273+t)
const H_MIN = 34, H_MAX = 350;                           // 피스톤이 갈 수 있는 범위
const MIX = 3;                                         // 입자끼리 부딪쳐 방향이 바뀌는 효과(1초에 이 비율만큼 방향을 새로 고름)
const SPEED_TAU = 0.6;                                   // 가열판 온도를 따라 입자 빠르기가 바뀌는 시간(s)
const OMEGA = 1.6, FRIC = 0.8;                           // 피스톤 고유 진동(rad/s, 273 ℃ 기준)·마찰(1/s)
const rayleigh = () => Math.min(2.4, Math.sqrt(-Math.log(1 - Math.random() * 0.999)) / 0.8862);   // 2차원 빠르기 분포(평균 1)
const KEY_T = [0, 273, 546];
const ROWS = [
  { k: 'count', t: '입자 수', o: ['늘어난다', '변하지 않는다', '줄어든다'] },
  { k: 'size', t: '입자 크기', o: ['커진다', '변하지 않는다', '작아진다'] },
  { k: 'speed', t: '입자 운동 빠르기', o: ['빨라진다', '변하지 않는다', '느려진다'] },
  { k: 'volume', t: '기체의 부피', o: ['커진다', '변하지 않는다', '작아진다'] },
];
const VAL = ['up', 'same', 'down'];
const FACT = { count: 'same', size: 'same', speed: 'up', volume: 'up' };   // 화면에 보이는 결과(판정용)

function heatColor(t) {
  const stops = [[0, [86, 150, 220]], [150, [160, 166, 174]], [350, [240, 150, 50]], [546, [225, 50, 35]]];
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) {
    const [a, ca] = stops[i - 1], [b, cb] = stops[i], k = (t - a) / (b - a);
    return ca.map((x, j) => Math.round(x + (cb[j] - x) * k));
  }
  return stops[stops.length - 1][1];
}

export function createModel(C) {
  const $ = (s) => document.querySelector(s);
  const cv = $('#cvModel');
  const v = makeView(cv, VW, VH);
  const S = {
    T: 273, snaps: [], track: false, hits: false, zoom: false, trackSec: { low: 0, high: 0 },
    answer: { count: '', size: '', speed: '', volume: '' }, modelOk: false, modelTries: 0, rowStat: {}, pin: false,
  };
  let sp = vOf(273), h = hOf(273), V = 0, hAvg = h, time = 0, tChange = -99;
  let Mp = 1, G = 1, Iref = 1, rateRef = 1;               // 피스톤 질량·중력 가속도(추 무게 = Mp·G)·기준 세기·기준 횟수
  const hitLog = [];                                       // 피스톤 충돌 기록 [시각, 충격량]
  let rateNow = 0, Fnow = 0, Fema = 0, strength = 0;
  let P = [];
  const trail = [];
  const hitsFx = [];
  const zp = [];
  let lastTick = 0, lastHitSnd = 0, pistonSnd = 0;
  const R = () => 3;

  function seed() {
    P = [];
    let sf2 = 0;
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, f = rayleigh();
      sf2 += f * f;
      P.push({ x: X0 + 6 + Math.random() * (X1 - X0 - 12), y: FLOOR - 6 - Math.random() * (h - 12), dx: Math.cos(a), dy: Math.sin(a), f });
    }
    // 추 무게: 273 ℃ 기체가 평균적으로 피스톤을 미는 힘(입자 질량 1) = Σ v_y² / h 와 같게 → 평형 높이 220 px
    const v273 = vOf(273), W = v273 * v273 * sf2 * 0.5 / hOf(273);
    const k = W / hOf(273);                       // 높이가 조금 변할 때 힘이 변하는 정도
    Mp = k / (OMEGA * OMEGA); G = W / Mp;
    rateRef = N * v273 * (2 / Math.PI) / (2 * hOf(273));   // 평균 |v_y| = 평균 빠르기 × 2/π
    Iref = W / rateRef;
    Fema = W; hitLog.length = 0;
    trail.length = 0;
    zp.length = 0;
    for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; zp.push({ x: (Math.random() - 0.5) * 60, y: (Math.random() - 0.5) * 60, dx: Math.cos(a), dy: Math.sin(a) }); }
  }

  /* ───────── 시간 흐름 ───────── */
  const W = () => Mp * G;
  function update(dt, mult) {
    dt = Math.min(dt * mult, 0.25);
    const n = Math.max(1, Math.ceil(dt / 0.0055)), d = dt / n;
    const mixP = MIX * dt;                              // 입자끼리 부딪쳐 방향이 바뀌는 것(프레임마다 한 번)
    for (const p of P) if (Math.random() < mixP) { const a = Math.random() * 6.2832; p.dx = Math.cos(a); p.dy = Math.sin(a); }
    const r = R(), target = vOf(S.T);
    let hitN = 0;
    for (let k = 0; k < n; k++) {
      time += d;
      sp += (target - sp) * (1 - Math.exp(-d / SPEED_TAU));
      // 피스톤: 추 무게(아래) + 마찰, 입자 충돌은 아래에서 하나씩 더함
      if (S.pin) V = 0;
      else {
        V += (-G - FRIC * V) * d;
        h += V * d;
        if (h < H_MIN) { h = H_MIN; if (V < 0) V = 0; }
        if (h > H_MAX) { h = H_MAX; if (V > 0) V = 0; }
      }
      const top = FLOOR - h;
      for (const p of P) {
        const s = sp * p.f;
        p.x += p.dx * s * d; p.y += p.dy * s * d;
        let hit = null;
        if (p.x < X0 + r) { p.x = X0 + r; p.dx = Math.abs(p.dx); hit = [X0, p.y, -1, 0]; }
        if (p.x > X1 - r) { p.x = X1 - r; p.dx = -Math.abs(p.dx); hit = [X1, p.y, 1, 0]; }
        if (p.y > FLOOR - r) { p.y = FLOOR - r; p.dy = -Math.abs(p.dy); hit = [p.x, FLOOR, 0, 1]; }
        if (p.y < top - r) {                             // 입자 중심이 피스톤 면을 r만큼 넘으면 충돌(바닥 쪽 r과 합쳐 움직일 수 있는 길이 = h)
          p.y = top - r;
          const vy = p.dy * s, Vy = -V;                 // 화면 좌표(아래 +)
          if (vy < Vy) {                                 // 피스톤 쪽으로 다가가는 입자만 충돌
            const vy2 = ((1 - Mp) * vy + 2 * Mp * Vy) / (1 + Mp);
            const Vy2 = ((Mp - 1) * Vy + 2 * vy) / (1 + Mp);
            const J = Mp * (Vy - Vy2);                   // 피스톤이 위로 받은 충격량
            if (!S.pin) V = -Vy2;
            hitLog.push(time, J);
            const vx = p.dx * s, L = Math.hypot(vx, vy2) || 1;   // 빠르기는 가열판 온도에 맞춰 그대로(열을 주고받음)
            p.dx = vx / L; p.dy = vy2 / L;
            if (p.dy <= 0) p.dy = 0.05;
            hit = [p.x, top, 0, -1];
          }
          else p.y = top - r;
        }
        if (hit && S.hits && (hit[3] === -1 || Math.random() < 0.15)) { hitN++; if (hitsFx.length < 50) hitsFx.push({ x: hit[0], y: hit[1], nx: hit[2], ny: hit[3], len: s * 0.06, age: 0 }); }
      }
    }
    // 1초 동안 피스톤에 부딪친 횟수와 미는 힘
    while (hitLog.length && time - hitLog[0] > 1) hitLog.splice(0, 2);
    let J = 0; for (let i = 1; i < hitLog.length; i += 2) J += hitLog[i];
    rateNow = hitLog.length / 2; Fnow = J;
    Fema += (Fnow - Fema) * (1 - Math.exp(-dt / 0.5));
    strength = rateNow ? J / rateNow : 0;
    hAvg += (h - hAvg) * (1 - Math.exp(-dt / 1.2));
    if (Math.abs(V) > 40 && time - pistonSnd > 0.6) { pistonSnd = time; C.sfx.slide(V > 0); }
    if (S.hits && hitN && time - lastHitSnd > 0.125) { lastHitSnd = time; C.sfx.hit(S.T / 546); }
    for (let i = hitsFx.length - 1; i >= 0; i--) { hitsFx[i].age += dt; if (hitsFx[i].age > 0.25) hitsFx.splice(i, 1); }
    if (S.track) {
      trail.push({ x: P[0].x, y: P[0].y, t: time });
      while (trail.length && time - trail[0].t > 0.7) trail.shift();
      if (S.T <= 50) S.trackSec.low += dt;
      if (S.T >= 400) S.trackSec.high += dt;
      C.mark();
    }
    for (const q of zp) {
      const s = sp * 0.15; q.x += q.dx * s * dt; q.y += q.dy * s * dt;
      const lim = 46;
      if (Math.hypot(q.x, q.y) > lim) { const a = Math.atan2(q.y, q.x); q.x = Math.cos(a) * lim; q.y = Math.sin(a) * lim; const nx = Math.cos(a), ny = Math.sin(a), dd = q.dx * nx + q.dy * ny; q.dx -= 2 * dd * nx; q.dy -= 2 * dd * ny; }
    }
  }

  /* ───────── 그리기 ───────── */
  function drawCyl(c, o) {
    // o: { ox, oy, k, h, T, parts, tails } — 작은 그림(스냅샷)에도 같은 함수 사용
    const { k, hh, T, parts } = o;
    c.save(); c.translate(o.ox, o.oy); c.scale(k, k);
    const top = FLOOR - hh, col = heatColor(T);
    // 가열판
    c.fillStyle = `rgb(${col})`; rrect(c, X0 - 24, FLOOR + 10, X1 - X0 + 48, 22, 6); c.fill();
    if (!o.small && !C.isLow()) { c.shadowColor = `rgba(${col},.8)`; c.shadowBlur = 18; c.fillRect(X0, FLOOR + 6, X1 - X0, 6); c.shadowBlur = 0; }
    c.fillStyle = '#4b535c'; rrect(c, X0 - 30, FLOOR + 30, X1 - X0 + 60, 14, 4); c.fill();
    // 기체 칸
    c.fillStyle = 'rgba(214,240,246,.65)'; c.fillRect(X0, top, X1 - X0, hh);
    // 입자
    const r = o.small ? 7 : R();
    if (o.tails) {
      c.strokeStyle = 'rgba(20,120,130,.4)'; c.lineWidth = 4; c.beginPath();
      for (const p of parts) { const s = vOf(T) * p.f * 0.07; c.moveTo(p.x, p.y); c.lineTo(p.x - p.dx * s, p.y - p.dy * s); }
      c.stroke();
    }
    c.fillStyle = '#1aa3a8'; c.beginPath();
    for (const p of parts) { c.moveTo(p.x + r, p.y); c.arc(p.x, p.y, r, 0, Math.PI * 2); }
    c.fill();
    if (!o.small && !C.isLow()) {
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath();
      for (const p of parts) { c.moveTo(p.x - r * 0.35 + r * 0.33, p.y - r * 0.35); c.arc(p.x - r * 0.35, p.y - r * 0.35, r * 0.33, 0, Math.PI * 2); }
      c.fill();
    }
    if (S.track && !o.small && parts[0]) { c.fillStyle = '#f08a1c'; c.beginPath(); c.arc(parts[0].x, parts[0].y, r + 1.5, 0, Math.PI * 2); c.fill(); }
    // 피스톤·추
    const pg = c.createLinearGradient(0, top - 22, 0, top);
    pg.addColorStop(0, '#aeb7c0'); pg.addColorStop(1, '#7d8792');
    c.fillStyle = pg; c.fillRect(X0, top - 22, X1 - X0, 22);
    if (o.pin) { c.fillStyle = '#c0392b'; for (const x of [X0 - 14, X1 + 2]) { rrect(c, x, top - 16, 12, 10, 2); c.fill(); } }
    c.fillStyle = '#5b646e'; c.fillRect(X0 + 100, top - 30, 60, 8);
    c.fillStyle = '#3a4048'; rrect(c, X0 + 70, top - 80, 120, 50, 8); c.fill();
    if (!o.small) label(c, '추', X0 + 130, top - 55, { size: 18, weight: 800, color: '#fff' });
    arrow(c, X0 + 220, top - 78, X0 + 220, top - 26, { color: '#f2b705', w: o.small ? 8 : 6, head: o.small ? 22 : 16 });
    // 원통 벽
    c.strokeStyle = '#6f8494'; c.lineWidth = o.small ? 6 : 4;
    c.beginPath(); c.moveTo(X0 - 2, CYL_TOP); c.lineTo(X0 - 2, FLOOR + 4); c.lineTo(X1 + 2, FLOOR + 4); c.lineTo(X1 + 2, CYL_TOP); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(X0 - 2, CYL_TOP, 8, FLOOR - CYL_TOP);
    c.restore();
  }
  function drawRuler(c) {
    const x = X1 + 22;
    c.fillStyle = '#fff7df'; rrect(c, x - 8, FLOOR - 352, 26, 356, 4); c.fill();
    c.strokeStyle = '#c6b27a'; c.lineWidth = 1; c.stroke();
    c.strokeStyle = '#6b5a2a';
    for (let i = 0; i <= 32; i++) { const y = FLOOR - i * 11; c.lineWidth = i % 5 === 0 ? 1.6 : 1; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - 8 + (i % 5 === 0 ? 14 : 8), y); c.stroke(); }
    const y = FLOOR - hAvg - 22;
    c.fillStyle = '#d9541f'; c.beginPath(); c.moveTo(x + 22, y - 7); c.lineTo(x + 12, y); c.lineTo(x + 22, y + 7); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(217,84,31,.5)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X1 + 2, y); c.lineTo(x - 8, y); c.stroke(); c.setLineDash([]);
    label(c, '자', x + 5, FLOOR - 364, { size: 13, color: '#6b5a2a' });
    label(c, '평균 높이', x + 25, y, { size: 11.5, weight: 700, color: '#d9541f', align: 'left' });
  }
  function drawBars(c) {
    const x = 618, w0 = 120, Wt = W();
    label(c, `입자 수 ${N}개`, x, 180, { size: 16, weight: 800, color: '#0f6f73', align: 'left', bg: 'rgba(255,255,255,.9)', pad: 6 });
    label(c, '피스톤에 부딪친 횟수', x, 208, { size: 13.5, weight: 800, color: '#33404f', align: 'left' });
    label(c, `1초에 ${Math.round(rateNow)}번`, x + 250, 208, { size: 15, weight: 800, color: '#0f6f73', align: 'right' });
    c.fillStyle = '#e8edf2'; rrect(c, x, 218, 250, 10, 3); c.fill();
    c.fillStyle = '#1aa3a8'; rrect(c, x, 218, Math.min(250, 120 * rateNow / rateRef), 10, 3); c.fill();
    label(c, '한 번 부딪칠 때 세기', x, 244, { size: 13.5, weight: 800, color: '#33404f', align: 'left' });
    c.fillStyle = '#e8edf2'; rrect(c, x, 254, 250, 10, 3); c.fill();
    c.fillStyle = '#e2452f'; rrect(c, x, 254, Math.min(250, 120 * strength / Iref), 10, 3); c.fill();
    label(c, '기체가 미는 힘 = 부딪친 횟수 × 세기', x, 280, { size: 12.5, weight: 700, color: '#4a5563', align: 'left' });
    label(c, '피스톤에 작용하는 힘', x, 304, { size: 13.5, weight: 800, color: '#33404f', align: 'left' });
    c.fillStyle = '#f2b705'; rrect(c, x, 314, w0, 14, 4); c.fill();
    label(c, '추가 누르는 힘 — 일정', x, 332, { size: 12.5, weight: 700, color: '#7a5a00', align: 'left', base: 'top' });
    const ratio = Fema / Wt;
    const w1 = Math.max(6, Math.min(250, w0 * ratio));
    c.fillStyle = '#1aa3a8'; rrect(c, x, 352, w1, 14, 4); c.fill();
    if (w0 * ratio > 250) arrow(c, x + 236, 359, x + 262, 359, { color: '#0f6f73', w: 3, head: 8 });
    c.strokeStyle = '#7a5a00'; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x + w0, 310); c.lineTo(x + w0, 331); c.moveTo(x + w0, 348); c.lineTo(x + w0, 370); c.stroke(); c.setLineDash([]);
    label(c, '기체가 미는 힘', x, 370, { size: 12.5, weight: 700, color: '#0f6f73', align: 'left', base: 'top' });
    let msg;
    if (S.pin) msg = ratio > 1.06 ? ['📌 부피가 그대로인데 더 자주·더 세게', '부딪쳐 미는 힘(압력)이 커졌어요'] : ratio < 0.94 ? ['📌 부피가 그대로인데 덜 자주·약하게', '부딪쳐 미는 힘(압력)이 작아졌어요'] : ['📌 피스톤 고정 — 두 힘이 비슷해요', ''];
    else msg = ratio > 1.06 ? ['미는 힘이 더 커요', '→ 피스톤이 올라가요'] : ratio < 0.94 ? ['미는 힘이 더 작아요', '→ 피스톤이 내려가요'] : ['두 힘이 같아요(평형)', '피스톤이 제자리 근처에서 오르내려요'];
    label(c, msg[0], x, 390, { size: 12.5, weight: 700, color: '#4a5563', align: 'left', base: 'top' });
    if (msg[1]) label(c, msg[1], x, 406, { size: 12.5, weight: 700, color: '#4a5563', align: 'left', base: 'top' });
    label(c, '입자 평균 빠르기', x, 440, { size: 13.5, weight: 800, color: '#33404f', align: 'left' });
    const sw = 250 * (sp / vOf(546));
    c.fillStyle = '#e8edf2'; rrect(c, x, 450, 250, 12, 4); c.fill();
    const g = c.createLinearGradient(x, 0, x + 250, 0); g.addColorStop(0, '#5b9bd5'); g.addColorStop(1, '#e2452f');
    c.fillStyle = g; rrect(c, x, 450, Math.min(250, sw), 12, 4); c.fill();
  }
  function drawZoom(c) {
    const cx = 760, cy = 72, rr = 58;
    c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3a3f46'; c.lineWidth = 4; c.stroke();
    const big = 16;
    c.save(); c.beginPath(); c.arc(cx, cy, rr - 2, 0, Math.PI * 2); c.clip();
    zp.forEach((q, i) => {
      const x = cx + q.x * 0.8, y = cy + q.y * 0.8;
      c.fillStyle = '#1aa3a8'; c.beginPath(); c.arc(x, y, big, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - 5, y - 5, 5, 0, Math.PI * 2); c.fill();
      if (i === 0) {
        c.strokeStyle = '#d9541f'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x - big, y); c.lineTo(x + big, y); c.stroke();
        c.beginPath(); c.moveTo(x - big, y - 4); c.lineTo(x - big, y + 4); c.moveTo(x + big, y - 4); c.lineTo(x + big, y + 4); c.stroke();
      }
    });
    c.restore();
    label(c, '🔍 입자 확대 — 빨간 선: 입자 크기', cx - 4, cy + rr + 14, { size: 12.5, weight: 700, color: '#33404f', bg: 'rgba(255,255,255,.9)' });
    c.strokeStyle = 'rgba(58,63,70,.35)'; c.setLineDash([3, 4]); c.lineWidth = 1.5;
    const p = P[1]; if (p) { c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(cx - rr * 0.7, cy + rr * 0.7); c.stroke(); }
    c.setLineDash([]);
  }
  function snapSlot(i) { return { x: 22 + i * 284, y: 534, w: 268, h: 154 }; }
  function drawSnaps(c) {
    c.fillStyle = 'rgba(255,255,255,.75)'; rrect(c, 10, 506, 860, 190, 12); c.fill();
    c.strokeStyle = '#d5dde6'; c.lineWidth = 1; c.stroke();
    label(c, '📷 스냅샷 — 남긴 모습을 온도 순서로 놓아요', 24, 520, { size: 13, weight: 800, color: '#33404f', align: 'left' });
    for (let i = 0; i < 3; i++) {
      const b = snapSlot(i), s = S.snaps[i];
      c.strokeStyle = s ? '#9fb5c4' : '#c7d1da'; c.setLineDash(s ? [] : [6, 5]); c.lineWidth = 1.5;
      rrect(c, b.x, b.y, b.w, b.h, 10); c.stroke(); c.setLineDash([]);
      if (!s) { label(c, '빈 칸', b.x + b.w / 2, b.y + b.h / 2, { size: 13, color: '#9aa6b2' }); continue; }
      const k = 0.3;
      // 원통 그림의 기준점: 원통 아래(가열판 끝)가 칸 바닥에 오게
      const ox = b.x + 78 - X0 * k, oy = b.y + b.h - 8 - (FLOOR + 44) * k;
      drawCyl(c, { ox, oy, k, hh: s.h, T: s.T, parts: s.p, tails: true, small: true });
      label(c, `${s.T} ℃`, b.x + b.w - 14, b.y + 22, { size: 18, weight: 800, color: '#1d2433', align: 'right' });
      label(c, `입자 ${s.p.length}개`, b.x + b.w - 14, b.y + 46, { size: 12.5, weight: 700, color: '#0f6f73', align: 'right' });
    }
  }
  function draw() {
    if (!v.visible() || !v.begin()) return;
    const c = v.ctx;
    const g = c.createLinearGradient(0, v.T, 0, v.B); g.addColorStop(0, '#f3f6fa'); g.addColorStop(1, '#e4ebf2');
    c.fillStyle = g; c.fillRect(v.L, v.T, v.R - v.L, v.B - v.T);
    drawCyl(c, { ox: 0, oy: 0, k: 1, hh: h, T: S.T, parts: P, tails: false, pin: S.pin });
    if (S.track && trail.length > 1) {
      c.strokeStyle = 'rgba(240,138,28,.85)'; c.lineWidth = 2.2; c.beginPath();
      trail.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.stroke();
    }
    if (S.hits) for (const f of hitsFx) {
      const a = 1 - f.age / 0.28;
      c.globalAlpha = a;
      arrow(c, f.x - f.nx * 2, f.y - f.ny * 2, f.x + f.nx * f.len, f.y + f.ny * f.len, { color: '#e2452f', w: 3, head: 7 });
      c.globalAlpha = 1;
    }
    drawRuler(c);
    label(c, `가열판 ${S.T} ℃`, X0 - 40, FLOOR + 27, { size: 16, weight: 800, color: '#a0300c', align: 'right' });
    label(c, '추가 누르는 힘', X0 + 62, FLOOR - h - 55, { size: 13, weight: 700, color: '#7a5a00', align: 'right', bg: 'rgba(255,255,255,.8)' });
    drawBars(c);
    if (S.zoom) drawZoom(c);
    drawSnaps(c);
  }

  /* ───────── 조작 ───────── */
  function setT(t, quiet) {
    t = Math.max(0, Math.min(546, Math.round(t)));
    if (t === S.T) return;
    S.T = t; tChange = time;
    const r = $('#mTemp'); if (+r.value !== t) r.value = t;
    paint();
    if (!quiet) {
      const now = performance.now();
      if (now - lastTick > 100) { lastTick = now; C.sfx.tickT(t / 546); }
    }
    C.mark(); render();
  }
  function paint() {
    const r = $('#mTemp');
    r.style.setProperty('--fill', `${(S.T / 546) * 100}%`);
    $('#mTval').textContent = `${S.T} ℃`;
  }
  function snap() {
    if (C.locked()) return;
    if (S.pin) { C.bubble($('#modelBubble'), '📌 피스톤 고정을 풀고, 피스톤이 자리를 잡으면 남겨요.', 'warn'); C.sfx.wrong(); return; }
    if (time - tChange < 4 || Math.abs(hAvg - hOf(S.T)) > 0.08 * hOf(S.T)) { C.bubble($('#modelBubble'), '피스톤이 오르내리다 자리를 잡으면 남겨요. 조금만 기다려요.', 'warn'); C.sfx.wrong(); return; }
    const hh = Math.round(h), dy = hh - h;
    const shot = { T: S.T, h: hh, p: P.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y + dy * (FLOOR - p.y) / Math.max(1, h)), dx: +p.dx.toFixed(2), dy: +p.dy.toFixed(2), f: +p.f.toFixed(2) })) };
    let arr = S.snaps.filter((s) => s.T !== S.T);
    if (arr.length >= 3) {
      const drop = arr.find((s) => !KEY_T.includes(s.T)) || arr[0];
      arr = arr.filter((s) => s !== drop);
    }
    arr.push(shot); arr.sort((a, b) => a.T - b.T);
    S.snaps = arr;
    C.sfx.shutter();
    C.bubble($('#modelBubble'), `${S.T} ℃ 모습을 남겼어요.`, 'ok', 2000);
    C.mark(); render();
  }
  function toggle(key, btn) {
    if (C.locked()) return;
    S[key] = !S[key];
    if (key === 'track') trail.length = 0;
    if (key === 'pin') { V = 0; Fema = Fnow; }
    btn.setAttribute('aria-pressed', S[key]);
    S[key] ? C.sfx.on() : C.sfx.off();
    C.mark(); render();
  }
  function buildTable() {
    $('#mTable').innerHTML = ROWS.map((r) => `<div class="mrow" data-row="${r.k}"><span class="mn">${r.t}</span><div class="seg">${r.o.map((o, i) => `<button class="btn" data-v="${VAL[i]}" aria-pressed="false">${o}</button>`).join('')}</div><i class="mk"></i></div>`).join('');
    $('#mTable').addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b || C.locked() || S.modelOk || b.disabled) return;
      const k = b.closest('[data-row]').dataset.row;
      S.answer[k] = b.dataset.v; delete S.rowStat[k];
      $('#mFb').textContent = '';
      C.sfx.tok(); C.mark(); render();
    });
    $('#mCheck').addEventListener('click', () => {
      if (C.locked() || S.modelOk) return;
      S.modelTries++;
      let bad = 0;
      for (const r of ROWS) { const ok = S.answer[r.k] === FACT[r.k]; S.rowStat[r.k] = ok ? 'ok' : 'bad'; if (!ok) bad++; }
      const fb = $('#mFb');
      if (!bad) {
        S.modelOk = true; fb.className = 'fb good';
        fb.textContent = '✓ 온도가 높아지면 입자 수·크기는 그대로, 입자 운동이 빨라져 벽에 세게 충돌하므로 부피가 커져요.';
        C.sfx.ding();
      } else { fb.className = 'fb warn'; fb.textContent = '✗ 표시한 줄은 입자 확대·입자 수·스냅샷을 보며 다시 생각해요.'; C.sfx.wrong(); }
      C.mark(); render();
    });
  }
  function render() {
    const can = S.snaps.length >= 2;
    $('#mCheckLock').textContent = S.modelOk ? '확인 완료' : can ? '줄마다 하나씩 골라요' : `스냅샷 2장 뒤 열림 (${S.snaps.length}/2)`;
    document.querySelectorAll('#mTable .mrow').forEach((row) => {
      const k = row.dataset.row;
      row.classList.toggle('ok', S.rowStat[k] === 'ok' && S.modelOk);
      row.classList.toggle('bad', S.rowStat[k] === 'bad');
      row.querySelector('.mk').textContent = S.rowStat[k] === 'bad' ? '✗' : S.modelOk ? '✓' : '';
      row.querySelectorAll('[data-v]').forEach((b) => { b.setAttribute('aria-pressed', S.answer[k] === b.dataset.v); b.disabled = !can || S.modelOk; });
    });
    $('#mCheck').disabled = !can || S.modelOk || ROWS.some((r) => !S.answer[r.k]);
    if (S.modelOk && !$('#mFb').textContent) { $('#mFb').className = 'fb good'; $('#mFb').textContent = '✓ 모형 확인 완료!'; }
    const lo = Math.min(3, S.trackSec.low), hi = Math.min(3, S.trackSec.high);
    $('#mTrackSt').textContent = S.track ? `따라가기: 50 ℃ 이하 ${lo.toFixed(1)}초 · 400 ℃ 이상 ${hi.toFixed(1)}초 (각 3초)` : '';
    ['track', 'hits', 'zoom', 'pin'].forEach((k) => { const id = { track: '#mTrack', hits: '#mHits', zoom: '#mZoom', pin: '#mPin' }[k]; $(id).setAttribute('aria-pressed', S[k]); });
    document.querySelectorAll('[data-quick]').forEach((b) => b.classList.toggle('done', S.snaps.some((s) => s.T === +b.dataset.quick)));
    C.refresh && C.refresh();
  }
  let lastTrackRender = 0;
  function tickRender() { if (S.track && performance.now() - lastTrackRender > 250) { lastTrackRender = performance.now(); render(); } }

  function snapshot() {
    return { T: S.T, snaps: S.snaps, track: S.track, hits: S.hits, zoom: S.zoom, trackSec: { low: +S.trackSec.low.toFixed(1), high: +S.trackSec.high.toFixed(1) },
      answer: S.answer, modelOk: S.modelOk, modelTries: S.modelTries, rowStat: S.rowStat };
  }
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    S.answer = { count: '', size: '', speed: '', volume: '', ...(d.answer || {}) };
    S.trackSec = { low: 0, high: 0, ...(d.trackSec || {}) };
    S.snaps = Array.isArray(d.snaps) ? d.snaps : [];
    S.rowStat = d.rowStat || {};
    S.pin = false;
    sp = vOf(S.T); h = hAvg = hOf(S.T); V = 0;
  }
  function reset() {
    Object.assign(S, { T: 273, snaps: [], track: false, hits: false, zoom: false, trackSec: { low: 0, high: 0 }, answer: { count: '', size: '', speed: '', volume: '' }, modelOk: false, rowStat: {}, pin: false });
    sp = vOf(273); h = hAvg = hOf(273); V = 0; $('#mTemp').value = 273; paint(); seed();
    $('#mFb').textContent = ''; render();
  }
  function bridge() {
    return { modelTemp: S.T, snapshots: S.snaps.map((s) => s.T), trackSeconds: { low: +S.trackSec.low.toFixed(1), high: +S.trackSec.high.toFixed(1) },
      modelAnswer: { ...S.answer }, modelTries: S.modelTries, pistonHitsPerSec: Math.round(rateNow), pistonPinned: S.pin };
  }
  const pt = {
    quick: () => { const t = KEY_T.find((x) => !S.snaps.some((s) => s.T === x)); return t == null ? null : document.querySelector(`[data-quick="${t}"]`); },
    nextKey: () => KEY_T.find((x) => !S.snaps.some((s) => s.T === x)),
    snaps: () => v.toS(440, 610),
  };
  function init() {
    seed();
    const r = $('#mTemp'); r.value = S.T; paint();
    r.addEventListener('input', () => { if (C.locked()) { r.value = S.T; return; } setT(+r.value); });
    document.querySelectorAll('[data-quick]').forEach((b) => b.addEventListener('click', () => { if (!C.locked()) { setT(+b.dataset.quick, true); C.sfx.tok(); } }));
    $('#mSnap').addEventListener('click', snap);
    $('#mTrack').addEventListener('click', (e) => toggle('track', e.currentTarget));
    $('#mHits').addEventListener('click', (e) => toggle('hits', e.currentTarget));
    $('#mZoom').addEventListener('click', (e) => toggle('zoom', e.currentTarget));
    $('#mPin').addEventListener('click', (e) => toggle('pin', e.currentTarget));
    buildTable(); render();
  }
  function onShow() { v.fit(); render(); }
  function setQuality(q) { v.low = q === 'low'; v.fit(); }
  function onKey(e) { if (e.key === 'Enter' && e.target === document.body) snap(); }
  return { S, init, onShow, update: (dt, m) => { update(dt, m); tickRender(); }, draw, render, reset, snapshot, restore, bridge, setQuality, onKey, pt, v, h: () => h, hTarget: () => hOf(S.T), dbg: () => ({ h, hAvg, V, rate: rateNow, F: Fema / W(), sp, time }) };
}
