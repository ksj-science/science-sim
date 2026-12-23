// 22-2-7-2-01-old 그리기 — 모든 장면은 가상 좌표 800×520 안에서 그림(main.js가 크기에 맞춰 늘리고 줄임)
export const VW = 800, VH = 520;

/* ═════════════ 배치 (가상 좌표) ═════════════ */
// ① 니크롬선 측정 실험대
export const L1 = {
  ps: { x: 20, y: 26, w: 232, h: 150 }, disp: { x: 36, y: 50, w: 140, h: 60 }, knob: { x: 216, y: 84, r: 24 },
  tMinus: { x: 60, y: 150 }, tPlus: { x: 120, y: 150 },
  topY: 205, sw: { x1: 560, x2: 640 }, rightX: 720, lowY: 436,
  wireY: 390, Lx: 220, Rx: { long: 680, short: 450 }, base: { x: 196, y: 372, w: 508, h: 40 },
  slotA: { x: 140, y: 390, w: 78, h: 58 },
  slotV: wire => ({ x: (220 + L1.Rx[wire]) / 2, y: 296, w: 84, h: 58 }),
  home: { A: { x: 90, y: 483 }, V: { x: 214, y: 483 } }, shelf: { x: 12, y: 451, w: 300, h: 64 },
  swHit: { x: 548, y: 172, w: 104, h: 50 },
};
L1.path = wire => [[60, 150], [60, 390], [220, 390], [L1.Rx[wire], 390], [L1.Rx[wire], 436], [720, 436], [720, 205], [640, 205], [560, 205], [120, 205], [120, 150]];

// ② 간단한 회로 + 돋보기
export const L2 = {
  card: { x: 14, y: 10, w: 772, h: 160 },
  ps: { x: 34, y: 40, w: 128, h: 96 }, am: { x: 262, y: 98, r: 36 },
  wire0: 380, wireY: 122, wireLen: { long: 300, short: 150 },
  zoom: { y: 186, cy: 352 },
};
export const zoomGeo = (len, thick) => {
  const L = len === 'long' ? 640 : 320, rr = thick === 'thick' ? 112 : 56;
  const x0 = 400 - L / 2;
  return { x0, x1: x0 + L, L, rr, cy: L2.zoom.cy, cols: len === 'long' ? 12 : 6, rows: thick === 'thick' ? 6 : 3 };
};

// ③ 물질과 저항
export const L3 = {
  bat: { x: 40, y: 52, w: 210, h: 56 }, am: { x: 326, y: 44, w: 132, h: 72 }, sw: { x1: 540, x2: 620 }, topY: 80, rightX: 740,
  lowY: 420, res: { x: 120, y: 398, w: 110, h: 44 }, clipL: 310, clipR: 490,
  drop: { x: 270, y: 340, w: 260, h: 150 }, swHit: { x: 528, y: 46, w: 104, h: 50 },
};
L3.path = [[40, 80], [40, 420], [310, 420], [490, 420], [740, 420], [740, 80], [620, 80], [540, 80], [458, 80], [326, 80], [250, 80]];

/* ═════════════ 공통 그리기 도구 ═════════════ */
export function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const FONT = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
function txt(g, s, x, y, { size = 14, w = 700, color = '#1b2533', align = 'center', base = 'middle', font = FONT } = {}) {
  g.font = `${w} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y);
}
function pill(g, s, x, y, { size = 13, bg = 'rgba(255,255,255,.95)', color = '#23314a', border = 'rgba(37,99,201,.35)' } = {}) {
  g.font = `700 ${size}px ${FONT}`;
  const w = g.measureText(s).width + 18, h = size + 12;
  rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = bg; g.fill(); g.strokeStyle = border; g.lineWidth = 1.2; g.stroke();
  txt(g, s, x, y + 1, { size, color });
}
function polyline(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); }
function wire(g, pts, color = '#2a2f38', w = 4) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  polyline(g, pts); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = w + 3; g.stroke();
  polyline(g, pts); g.strokeStyle = color; g.lineWidth = w; g.stroke();
}
/** 꺾은선 위 길이 d 지점 */
function along(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
    if (d <= L) return [ax + (bx - ax) * d / L, ay + (by - ay) * d / L];
    d -= L;
  }
  return pts[pts.length - 1];
}
const plen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
/** 전자 점 흐름: phase(px)만큼 밀린 점들, skip(d)=true인 구간은 그리지 않음 */
function electronDots(g, pts, phase, { gap = 24, r = 3.6, skip = null } = {}) {
  const L = plen(pts);
  g.fillStyle = '#2a7bff';
  for (let d = ((phase % gap) + gap) % gap; d < L; d += gap) {
    if (skip && skip(d)) continue;
    const [x, y] = along(pts, d);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
}
function bg(g, tableY) {
  const w = g.createLinearGradient(0, 0, 0, tableY);
  w.addColorStop(0, '#f4f7fb'); w.addColorStop(1, '#e3e9f1');
  g.fillStyle = w; g.fillRect(-400, -300, VW + 800, tableY + 300);
  const t = g.createLinearGradient(0, tableY, 0, VH);
  t.addColorStop(0, '#d9c3a0'); t.addColorStop(1, '#c6a97f');
  g.fillStyle = t; g.fillRect(-400, tableY, VW + 800, VH - tableY + 400);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-400, tableY, VW + 800, 3);
}
function lcd(g, x, y, w, h, s, { color = '#7dffb0', bgc = '#0f2a1e', size = 30, unit = '' } = {}) {
  rr(g, x, y, w, h, 6); g.fillStyle = bgc; g.fill();
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.stroke();
  g.save(); g.shadowColor = color; g.shadowBlur = 6;
  txt(g, s, x + w - (unit ? 26 : 10), y + h / 2 + 2, { size, w: 800, color, align: 'right', font: '"DejaVu Sans Mono","Consolas",monospace' });
  g.restore();
  if (unit) txt(g, unit, x + w - 8, y + h / 2 + 4, { size: Math.round(size * 0.55), color, align: 'right' });
}
function terminal(g, x, y, plus) {
  g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = plus ? '#d23b2f' : '#222'; g.fill();
  g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = '#c9ced6'; g.fill();
  txt(g, plus ? '(+)' : '(−)', x, y - 17, { size: 12, color: plus ? '#ffb3ab' : '#dfe4ea' });
}
function knifeSwitch(g, x1, x2, y, on, ang) {
  rr(g, x1 - 10, y - 9, x2 - x1 + 20, 18, 5); g.fillStyle = '#5b4632'; g.fill();
  g.fillStyle = '#c7a25a'; g.fillRect(x1 - 4, y - 14, 8, 14); g.fillRect(x2 - 4, y - 14, 8, 14);
  const a = ang, L = x2 - x1;
  g.save(); g.translate(x1, y - 10); g.rotate(-a);
  rr(g, 0, -4, L + 4, 8, 4); g.fillStyle = on ? '#d9b45f' : '#bfa060'; g.fill();
  g.beginPath(); g.arc(L + 4, 0, 6, 0, Math.PI * 2); g.fillStyle = '#d23b2f'; g.fill();
  g.restore();
  g.beginPath(); g.arc(x1, y - 10, 5, 0, Math.PI * 2); g.fillStyle = '#8a6a2c'; g.fill();
  pill(g, on ? '스위치 닫힘' : '스위치 열림 (눌러요)', (x1 + x2) / 2, y + 26, { size: 12, bg: on ? '#fff4df' : '#fff', border: on ? '#e0901a' : 'rgba(0,0,0,.2)' });
}
function coil(g, x1, x2, y, color, thick = 3, glow = 0, hq = true) {
  g.save();
  if (glow > 0 && hq) { g.shadowColor = `rgba(255,90,30,${0.85 * glow})`; g.shadowBlur = 16 * glow; }
  g.beginPath(); g.moveTo(x1, y);
  const n = Math.max(6, Math.round((x2 - x1) / 9));
  for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n; g.lineTo(x, y + (i % 2 ? -6 : 6) * (thick / 3)); }
  g.lineTo(x2, y);
  g.strokeStyle = color; g.lineWidth = thick; g.lineJoin = 'round'; g.stroke();
  g.restore();
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
function clip(g, x, y, color = '#30343b') {
  g.save(); g.translate(x, y);
  g.fillStyle = color; rr(g, -7, -14, 14, 14, 3); g.fill();
  g.fillStyle = '#9aa3ad'; g.fillRect(-6, -3, 12, 4);
  g.restore();
}
function sensorBox(g, kind, x, y, val, { lift = false, on = false } = {}) {
  const w = 78, h = 58, c = kind === 'A' ? ['#2f6fd6', '#1d4f9f'] : ['#2f9a5c', '#1d6b3d'];
  g.save();
  if (lift) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 8; }
  rr(g, x - w / 2, y - h / 2, w, h, 10);
  const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
  g.fillStyle = gr; g.fill();
  g.restore();
  txt(g, kind, x - w / 2 + 13, y - 11, { size: 18, w: 900, color: '#fff' });
  txt(g, kind === 'A' ? '전류' : '전압', x - w / 2 + 13, y + 12, { size: 11, color: '#e6f0ff' });
  rr(g, x - w / 2 + 25, y - 17, w - 30, 34, 5); g.fillStyle = on ? '#eaffef' : '#c7d2cc'; g.fill();
  txt(g, on ? val : '- - -', x + 12, y + 1, { size: 15, w: 800, color: on ? '#0f2a1e' : '#6c7a72', font: '"DejaVu Sans Mono","Consolas",monospace' });
  txt(g, '−', x - w / 2 + 4, y + h / 2 - 8, { size: 12, w: 900, color: '#fff', align: 'left' });
  txt(g, '+', x + w / 2 - 4, y + h / 2 - 8, { size: 12, w: 900, color: '#ffd1cc', align: 'right' });
}
function slotBox(g, s, label, sub, hot) {
  g.save(); g.setLineDash([6, 5]);
  rr(g, s.x - s.w / 2 - 4, s.y - s.h / 2 - 4, s.w + 8, s.h + 8, 10);
  g.fillStyle = hot ? 'rgba(255,214,102,.35)' : 'rgba(255,255,255,.55)'; g.fill();
  g.strokeStyle = hot ? '#e0901a' : '#7d8ea6'; g.lineWidth = 2; g.stroke(); g.restore();
  txt(g, label, s.x, s.y - 8, { size: 13, w: 800, color: '#36455c' });
  txt(g, sub, s.x, s.y + 11, { size: 10.5, color: '#566274' });
}
export function drawTag(g, tag) {
  if (!tag) return;
  g.font = `700 13px ${FONT}`;
  const w = Math.min(380, g.measureText(tag.text).width + 22), h = 28;
  const x = Math.max(4 + w / 2, Math.min(VW - 4 - w / 2, tag.x)), y = Math.max(18, tag.y);
  rr(g, x - w / 2, y - h / 2, w, h, 9);
  g.fillStyle = tag.warn ? '#fff1e6' : 'rgba(31,41,55,.94)'; g.fill();
  if (tag.warn) { g.strokeStyle = '#e9a46a'; g.lineWidth = 1.5; g.stroke(); }
  txt(g, tag.text, x, y + 1, { size: 13, color: tag.warn ? '#8a3d0a' : '#fff' });
}

/* ═════════════ ① 측정 실험대 ═════════════ */
export function drawLab(g, s) {
  const { wire: wr, V, on, sensA, sensV, drag, I, hq, now, swAng, phase, glow, hotSlot, paused } = s;
  bg(g, 330);
  const Rx = L1.Rx[wr], Y = L1.wireY;
  // 받침대
  g.save(); if (hq) { g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 10; g.shadowOffsetY = 4; }
  rr(g, L1.base.x, L1.base.y, L1.base.w, L1.base.h, 8); g.fillStyle = '#efe9df'; g.fill(); g.restore();
  g.strokeStyle = '#c9bfae'; g.lineWidth = 1.5; rr(g, L1.base.x, L1.base.y, L1.base.w, L1.base.h, 8); g.stroke();
  for (let x = L1.base.x + 30; x < L1.base.x + L1.base.w; x += 50) { g.fillStyle = '#d8cfbf'; g.fillRect(x, L1.base.y + L1.base.h - 8, 1.5, 6); }
  txt(g, wr === 'long' ? '긴 니크롬선' : '짧은 니크롬선', (L1.Lx + Rx) / 2, L1.base.y + L1.base.h + 13, { size: 12.5, color: '#5b4a33' });

  // 전선: (−)단자 → ㉮ 자리 → 니크롬선 왼끝
  const sA = L1.slotA, ax1 = sA.x - sA.w / 2, ax2 = sA.x + sA.w / 2;
  wire(g, [[60, 150], [60, Y], [ax1, Y]], '#2a2f38');
  wire(g, [[ax2, Y], [L1.Lx, Y]], '#2a2f38');
  // 니크롬선 오른끝 → 아래 → 오른쪽 위 → 스위치 → (+)단자
  wire(g, [[Rx, Y], [Rx, L1.lowY], [L1.rightX, L1.lowY], [L1.rightX, L1.topY], [L1.sw.x2, L1.topY]], '#c8382c');
  wire(g, [[L1.sw.x1, L1.topY], [120, L1.topY], [120, 150]], '#c8382c');
  // 니크롬선
  const base = [140, 146, 156], hot = [255, 96, 40];
  coil(g, L1.Lx, Rx, Y, rgb(mix(base, hot, glow)), 3, glow, hq);
  clip(g, L1.Lx, Y + 2); clip(g, Rx, Y + 2, '#b8322a');

  // 전자 흐름
  if (on && I > 0) {
    const pts = L1.path(wr);
    // ㉮ 자리(전류 센서 상자 안)는 건너뜀
    const d1 = 240, d2 = 240 + (ax1 - 60), d3 = d2 + sA.w;
    electronDots(g, pts, phase, { skip: d => d > d2 - 2 && d < d3 + 2 && d1 > 0 });
  }

  // 스위치
  knifeSwitch(g, L1.sw.x1, L1.sw.x2, L1.topY, on, swAng);

  // 직류 전원 장치
  const P = L1.ps;
  g.save(); if (hq) { g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 14; g.shadowOffsetY = 6; }
  rr(g, P.x, P.y, P.w, P.h, 12);
  const pg = g.createLinearGradient(0, P.y, 0, P.y + P.h); pg.addColorStop(0, '#3a4048'); pg.addColorStop(1, '#22262c');
  g.fillStyle = pg; g.fill(); g.restore();
  txt(g, '직류 전원 장치', P.x + 12, P.y + 13, { size: 12, color: '#c9d1db', align: 'left' });
  lcd(g, L1.disp.x, L1.disp.y, L1.disp.w, L1.disp.h, V.toFixed(1), { unit: 'V', size: 32 });
  txt(g, '전압', L1.disp.x + 8, L1.disp.y + 10, { size: 11, color: '#7dffb0', align: 'left' });
  // 손잡이
  const K = L1.knob, ka = (-135 + (V / 6) * 270) * Math.PI / 180;
  for (let i = 0; i <= 4; i++) {
    const a = (-135 + i * 67.5) * Math.PI / 180;
    g.strokeStyle = '#9aa6b6'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(K.x + Math.sin(a) * (K.r + 4), K.y - Math.cos(a) * (K.r + 4)); g.lineTo(K.x + Math.sin(a) * (K.r + 9), K.y - Math.cos(a) * (K.r + 9)); g.stroke();
  }
  g.beginPath(); g.arc(K.x, K.y, K.r, 0, Math.PI * 2);
  const kg = g.createRadialGradient(K.x - 8, K.y - 8, 4, K.x, K.y, K.r); kg.addColorStop(0, '#9aa3ad'); kg.addColorStop(1, '#3d434b');
  g.fillStyle = kg; g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(K.x, K.y); g.lineTo(K.x + Math.sin(ka) * (K.r - 5), K.y - Math.cos(ka) * (K.r - 5)); g.stroke();
  txt(g, '전압 조절', K.x, K.y + K.r + 13, { size: 11, color: '#c9d1db' });
  terminal(g, L1.tMinus.x, L1.tMinus.y, false); terminal(g, L1.tPlus.x, L1.tPlus.y, true);

  // 선반
  const sh = L1.shelf;
  rr(g, sh.x, sh.y, sh.w, sh.h, 8); g.fillStyle = 'rgba(120,90,50,.18)'; g.fill();
  txt(g, '센서 선반', sh.x + sh.w - 8, sh.y + sh.h - 9, { size: 11, color: '#6b5636', align: 'right' });

  // 자리 ㉮·㉯
  const sV = L1.slotV(wr);
  if (!sensA) slotBox(g, sA, '자리 ㉮', '니크롬선과 한 줄로', hotSlot === 'A');
  if (!sensV) slotBox(g, sV, '자리 ㉯', '니크롬선 양 끝에', hotSlot === 'V');

  // 센서
  const sensorAt = k => {
    if (drag && drag.kind === k) return { x: drag.x, y: drag.y, lift: true };
    if (k === 'A' && sensA) return { x: sA.x, y: sA.y };
    if (k === 'V' && sensV) return { x: sV.x, y: sV.y };
    return L1.home[k];
  };
  const pa = sensorAt('A'), pv = sensorAt('V');
  if (sensV && !(drag && drag.kind === 'V')) {
    // 전압 센서 집게선: 니크롬선 양 끝
    g.lineWidth = 3; g.lineCap = 'round';
    g.strokeStyle = '#222'; g.beginPath(); g.moveTo(pv.x - 30, pv.y + 26); g.bezierCurveTo(pv.x - 50, pv.y + 70, L1.Lx, Y - 50, L1.Lx, Y - 12); g.stroke();
    g.strokeStyle = '#c8382c'; g.beginPath(); g.moveTo(pv.x + 30, pv.y + 26); g.bezierCurveTo(pv.x + 50, pv.y + 70, Rx, Y - 50, Rx, Y - 12); g.stroke();
    clip(g, L1.Lx, Y - 6); clip(g, Rx, Y - 6, '#b8322a');
  }
  const vRead = on ? V : 0, iRead = on ? I : 0;
  sensorBox(g, 'A', pa.x, pa.y, `${iRead.toFixed(2)} A`, { lift: pa.lift, on: sensA && !pa.lift });
  sensorBox(g, 'V', pv.x, pv.y, `${vRead.toFixed(1)} V`, { lift: pv.lift, on: sensV && !pv.lift });
  if (!sensA && !(drag && drag.kind === 'A')) txt(g, '전류 센서', pa.x, pa.y - 36, { size: 11.5, color: '#1d4f9f' });
  if (!sensV && !(drag && drag.kind === 'V')) txt(g, '전압 센서', pv.x, pv.y - 36, { size: 11.5, color: '#1d6b3d' });

  if (paused) pill(g, '⏸ 일시정지', VW - 70, 24, { size: 12 });
  drawTag(g, s.tag && s.tag.until > now ? s.tag : null);
}

/* ═════════════ ② 저항과 돋보기 ═════════════ */
export function makeZoom() {
  const Z = { els: [], atoms: [], key: '', inN: 0, flash: new Map() };
  Z.setup = (geo, count) => {
    const key = `${geo.cols}|${geo.rows}|${count}`;
    if (key === Z.key) return;
    Z.key = key; Z.atoms = [];
    const dx = geo.L / geo.cols, dy = 2 * geo.rr / geo.rows;
    for (let i = 0; i < geo.cols; i++) for (let j = 0; j < geo.rows; j++)
      Z.atoms.push({ x: geo.x0 + dx * (i + 0.5), y: geo.cy - geo.rr + dy * (j + 0.5), ph: Math.random() * 6.28, f: 0 });
    Z.els = [];
    for (let k = 0; k < count; k++) Z.els.push(Z.spawn(geo, geo.x0 + Math.random() * geo.L));
  };
  Z.spawn = (geo, x) => {
    let y, t = 0;
    do { y = geo.cy - geo.rr + 8 + Math.random() * (2 * geo.rr - 16); t++; }
    while (t < 10 && Z.atoms.some(a => Math.hypot(a.x - x, a.y - y) < 18));
    return { x, y, vy: (Math.random() - 0.5) * 30, stall: 0, skip: null, ph: Math.random() * 6.28 };
  };
  Z.update = (geo, vd, dt) => {
    let out = 0;
    for (const e of Z.els) {
      e.ph += dt * 9;
      if (vd <= 0) continue;
      const fwd = e.stall > 0 ? vd * 0.25 : vd;
      e.stall = Math.max(0, e.stall - dt);
      e.x += fwd * dt; e.y += e.vy * dt;
      e.vy *= Math.pow(0.25, dt);
      const top = geo.cy - geo.rr + 6, bot = geo.cy + geo.rr - 6;
      if (e.y < top) { e.y = top; e.vy = Math.abs(e.vy); }
      if (e.y > bot) { e.y = bot; e.vy = -Math.abs(e.vy); }
      if (e.skip && Math.hypot(e.x - e.skip.x, e.y - e.skip.y) > 22) e.skip = null;
      for (const a of Z.atoms) {
        if (a === e.skip) continue;
        const dx = e.x - a.x, dy = e.y - a.y, d = Math.hypot(dx, dy);
        if (d < 16 && d > 0.01) {
          e.x = a.x + dx / d * 16.5; e.y = a.y + dy / d * 16.5;
          e.vy = (dy >= 0 ? 1 : -1) * (30 + vd * (0.4 + Math.random() * 0.5));
          e.stall = 0.06; e.skip = a; a.f = 1;
          break;
        }
      }
      if (e.x > geo.x1) { Object.assign(e, Z.spawn(geo, geo.x0 + Math.random() * 6)); out++; }
    }
    for (const a of Z.atoms) { a.ph += dt * 14; a.f = Math.max(0, a.f - dt * 3); }
    return out;
  };
  Z.pick = (x, y) => {
    for (const e of Z.els) if (Math.hypot(e.x - x, e.y - y) < 12) return 'e';
    for (const a of Z.atoms) if (Math.hypot(a.x - x, a.y - y) < 16) return 'a';
    return null;
  };
  return Z;
}

export function drawZoom(g, s) {
  const { len, thick, V, I, Z, geo, inN, outN, hq, now, paused, Rtxt } = s;
  bg(g, 600);
  // 위: 간단한 회로
  const C = L2.card;
  rr(g, C.x, C.y, C.w, C.h, 14); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#d6dde6'; g.lineWidth = 1.2; g.stroke();
  const P = L2.ps, A = L2.am, w0 = L2.wire0, wl = L2.wireLen[len], wy = L2.wireY, w1 = w0 + wl, tk = thick === 'thick' ? 7 : 3.5;
  const vmX = (w0 + w1) / 2, vmY = 52;
  wire(g, [[P.x + P.w, P.y + 30], [A.x - A.r, P.y + 30]], '#2a2f38', 3);
  wire(g, [[A.x + A.r, A.y - 0], [w0 - 20, A.y], [w0 - 20, wy], [w0, wy]], '#2a2f38', 3);
  wire(g, [[w1, wy], [w1 + 30, wy], [w1 + 30, 156], [P.x + P.w / 2, 156], [P.x + P.w / 2, P.y + P.h]], '#c8382c', 3);
  g.lineWidth = 2.2; g.strokeStyle = '#3d4756';
  g.beginPath(); g.moveTo(vmX - 26, vmY + 18); g.lineTo(w0 + 2, wy - 8); g.stroke();
  g.beginPath(); g.moveTo(vmX + 26, vmY + 18); g.lineTo(w1 - 2, wy - 8); g.stroke();
  rr(g, w0 - 12, wy - 10, wl + 24, 20, 6); g.fillStyle = '#efe9df'; g.fill();
  coil(g, w0, w1, wy, '#8c929c', tk, 0, hq);
  txt(g, `${len === 'long' ? '긴' : '짧은'}·${thick === 'thick' ? '굵은' : '가는'} 니크롬선`, (w0 + w1) / 2, wy + 22, { size: 12, color: '#5b4a33' });
  rr(g, P.x, P.y, P.w, P.h, 10); g.fillStyle = '#2b3037'; g.fill();
  txt(g, '전원 장치', P.x + P.w / 2, P.y + 14, { size: 11.5, color: '#c9d1db' });
  lcd(g, P.x + 10, P.y + 28, P.w - 20, 48, V.toFixed(1), { unit: 'V', size: 26 });
  const meter = (x, y, r, k, val, col) => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    txt(g, k, x, y - r * 0.42, { size: 14, w: 900, color: col });
    txt(g, val, x, y + r * 0.18, { size: r > 34 ? 17 : 15, w: 800, color: '#10304f' });
  };
  meter(A.x, A.y, A.r, 'A', `${I.toFixed(2)} A`, '#2f6fd6');
  meter(vmX, vmY, 30, 'V', `${V.toFixed(1)} V`, '#2f9a5c');
  pill(g, `저항 ${Rtxt}`, 700, 52, { size: 13 });
  // 돋보기 연결 점선
  g.save(); g.setLineDash([5, 5]); g.strokeStyle = 'rgba(43,79,179,.45)'; g.lineWidth = 1.5;
  const mx = (w0 + w1) / 2;
  g.beginPath(); g.moveTo(mx - 18, wy + 8); g.lineTo(geo.x0, geo.cy - geo.rr - 4); g.moveTo(mx + 18, wy + 8); g.lineTo(geo.x1, geo.cy - geo.rr - 4); g.stroke();
  g.restore();
  g.beginPath(); g.arc(mx, wy, 15, 0, Math.PI * 2); g.strokeStyle = 'rgba(43,79,179,.7)'; g.lineWidth = 2; g.stroke();

  // 아래: 돋보기 원통
  const { x0, x1, rr: R, cy } = geo;
  g.save();
  rr(g, x0, cy - R, x1 - x0, 2 * R, Math.min(R, 26));
  const cg = g.createLinearGradient(0, cy - R, 0, cy + R);
  cg.addColorStop(0, '#d9dde3'); cg.addColorStop(0.18, '#f6f7f9'); cg.addColorStop(0.82, '#eef0f3'); cg.addColorStop(1, '#c3c9d1');
  g.fillStyle = cg; g.fill(); g.strokeStyle = '#8f98a6'; g.lineWidth = 2; g.stroke();
  g.clip();
  // 원자
  for (const a of Z.atoms) {
    const jx = Math.sin(a.ph) * 1.6, jy = Math.cos(a.ph * 1.3) * 1.6;
    if (a.f > 0 && hq) { g.beginPath(); g.arc(a.x + jx, a.y + jy, 12 + 9 * a.f, 0, Math.PI * 2); g.fillStyle = `rgba(255,200,80,${0.55 * a.f})`; g.fill(); }
    g.beginPath(); g.arc(a.x + jx, a.y + jy, 12, 0, Math.PI * 2);
    if (hq) { const rg = g.createRadialGradient(a.x + jx - 4, a.y + jy - 4, 2, a.x + jx, a.y + jy, 12); rg.addColorStop(0, '#ff8f84'); rg.addColorStop(1, '#c92f25'); g.fillStyle = rg; }
    else g.fillStyle = '#d9473c';
    g.fill();
    txt(g, '+', a.x + jx, a.y + jy + 1, { size: 15, w: 900, color: '#fff' });
  }
  // 전자
  for (const e of Z.els) {
    const wob = V > 0 ? 0 : Math.sin(e.ph) * 1.5;
    g.beginPath(); g.arc(e.x + wob, e.y + Math.cos(e.ph) * (V > 0 ? 0 : 1.5), 5, 0, Math.PI * 2);
    g.fillStyle = '#2a7bff'; g.fill();
    if (hq) { g.strokeStyle = '#0d47b8'; g.lineWidth = 1; g.stroke(); }
  }
  g.restore();
  // 끝 표시·계수기
  txt(g, '(−)', x0 - 22, cy, { size: 16, w: 900, color: '#1b2533' });
  txt(g, '(+)', x1 + 22, cy, { size: 16, w: 900, color: '#c8382c' });
  txt(g, '🔍 니크롬선 속 (돋보기)', 22, L2.zoom.y + 8, { size: 13.5, w: 800, color: '#23439a', align: 'left' });
  txt(g, V > 0 ? '전자 흐름 →' : '전압 0 V: 전자가 한쪽으로 흐르지 않아요', 400, L2.zoom.y + 8, { size: 13, color: '#1d4f9f' });
  pill(g, `들어간 전자 ${inN}개`, Math.max(80, x0 + 40), cy + R + 20, { size: 12.5, bg: '#eef4ff', border: '#9dbbf0' });
  pill(g, `나온 전자 ${outN}개`, Math.min(720, x1 - 40), cy + R + 20, { size: 12.5, bg: '#eef4ff', border: '#9dbbf0' });
  // 범례
  g.beginPath(); g.arc(608, L2.zoom.y + 8, 7, 0, Math.PI * 2); g.fillStyle = '#d9473c'; g.fill();
  txt(g, '원자', 620, L2.zoom.y + 8, { size: 12, align: 'left', color: '#33404f' });
  g.beginPath(); g.arc(668, L2.zoom.y + 8, 5, 0, Math.PI * 2); g.fillStyle = '#2a7bff'; g.fill();
  txt(g, '전자', 678, L2.zoom.y + 8, { size: 12, align: 'left', color: '#33404f' });
  if (paused) pill(g, '⏸ 일시정지', VW - 70, L2.zoom.y + 34, { size: 12 });
  drawTag(g, s.tag && s.tag.until > now ? s.tag : null);
}

/* ═════════════ ③ 물질과 저항 ═════════════ */
export const SAMPLE_LOOK = {
  은: { fill: '#d7dbe0', edge: '#9aa1ab', pat: 'metal' },
  구리: { fill: '#d98a52', edge: '#a5521f', pat: 'metal' },
  철: { fill: '#8b929b', edge: '#5d636b', pat: 'metal' },
  알루미늄: { fill: '#c9ced6', edge: '#8f98a6', pat: 'metal' },
  고무: { fill: '#d6453a', edge: '#9c2a22', pat: 'plain' },
  플라스틱: { fill: '#3f7fd6', edge: '#2a5aa0', pat: 'dots' },
  나무: { fill: '#c99a62', edge: '#8a6333', pat: 'grain' },
  유리: { fill: 'rgba(190,225,245,.75)', edge: '#7fb2cf', pat: 'shine' },
  규소: { fill: '#4b566a', edge: '#2c3443', pat: 'grid' },
};
export function drawMat(g, s) {
  const { on, sample, I, hq, now, swAng, phase, paused, hover, level } = s;
  bg(g, 300);
  const Y = L3.lowY;
  // 전선
  wire(g, [[40, 80], [40, Y], [L3.res.x, Y]], '#2a2f38');
  wire(g, [[L3.res.x + L3.res.w, Y], [L3.clipL, Y]], '#2a2f38');
  wire(g, [[L3.clipR, Y], [L3.rightX, Y], [L3.rightX, L3.topY], [L3.sw.x2, L3.topY]], '#c8382c');
  wire(g, [[L3.sw.x1, L3.topY], [L3.am.x + L3.am.w, L3.topY]], '#c8382c');
  wire(g, [[L3.am.x, L3.topY], [L3.bat.x + L3.bat.w, L3.topY]], '#c8382c');
  if (on && I > 0) {
    const pts = L3.path;
    const L0 = 340; // (40,80)→(40,420)
    const dRes1 = L0 + (L3.res.x - 40), dRes2 = dRes1 + L3.res.w;
    let tot = L0 + (L3.rightX - 40) + 340 + (L3.rightX - L3.sw.x2);
    const dSw = [tot, tot + (L3.sw.x2 - L3.sw.x1)];
    tot = dSw[1] + (L3.sw.x1 - L3.am.x - L3.am.w);
    const dAm = [tot, tot + L3.am.w];
    electronDots(g, pts, phase, { skip: d => (d > dRes1 && d < dRes2) || (d > dAm[0] && d < dAm[1]) });
  }
  // 보호 저항
  const R = L3.res;
  rr(g, R.x, R.y, R.w, R.h, 8); g.fillStyle = '#9aa3ad'; g.fill(); g.strokeStyle = '#6b7480'; g.lineWidth = 1.5; g.stroke();
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#7a4b2a', '#1b1b1b', '#1b1b1b', '#c9a227'][i]; g.fillRect(R.x + 22 + i * 18, R.y + 4, 7, R.h - 8); }
  txt(g, '보호 저항 10 Ω', R.x + R.w / 2, R.y + R.h + 14, { size: 12.5, color: '#33404f' });
  // 전지 묶음
  const B = L3.bat;
  rr(g, B.x - 6, B.y - 6, B.w + 12, B.h + 12, 10); g.fillStyle = '#3b4250'; g.fill();
  for (let i = 0; i < 2; i++) {
    const cx = B.x + 6 + i * (B.w / 2), cw = B.w / 2 - 12;
    rr(g, cx, B.y + 6, cw, B.h - 12, 8);
    const cg = g.createLinearGradient(0, B.y, 0, B.y + B.h); cg.addColorStop(0, '#f3c443'); cg.addColorStop(1, '#c99412');
    g.fillStyle = cg; g.fill();
    g.fillStyle = '#2b2b2b'; g.fillRect(cx, B.y + 6, cw * 0.28, B.h - 12);
    g.fillStyle = '#d6d9de'; g.fillRect(cx + cw, B.y + B.h / 2 - 6, 5, 12);
    txt(g, '1.5 V', cx + cw * 0.64, B.y + B.h / 2 + 1, { size: 13, w: 800, color: '#3d2a00' });
  }
  txt(g, '전지 3.0 V', B.x + B.w / 2, B.y + B.h + 20, { size: 13, w: 800, color: '#33404f' });
  txt(g, '(−)', B.x - 4, B.y - 16, { size: 12, color: '#1b2533' });
  txt(g, '(+)', B.x + B.w + 4, B.y - 16, { size: 12, color: '#c8382c' });
  // 전류계
  const A = L3.am;
  rr(g, A.x, A.y, A.w, A.h, 12); g.fillStyle = '#2f6fd6'; g.fill();
  txt(g, 'A', A.x + 16, A.y + 18, { size: 18, w: 900, color: '#fff' });
  txt(g, '전류계', A.x + 16, A.y + 40, { size: 10.5, color: '#e6f0ff' });
  rr(g, A.x + 32, A.y + 12, A.w - 42, A.h - 24, 6); g.fillStyle = '#eaffef'; g.fill();
  txt(g, `${I.toFixed(2)} A`, A.x + 32 + (A.w - 42) / 2, A.y + A.h / 2 + 1, { size: 20, w: 800, color: '#0f2a1e', font: '"DejaVu Sans Mono","Consolas",monospace' });
  // 전류의 흐름 막대
  const bx = A.x - 20, by = A.y + A.h + 22, bw = A.w + 40;
  txt(g, '전류의 흐름', bx, by - 9, { size: 12, color: '#33404f', align: 'left' });
  rr(g, bx, by, bw, 14, 7); g.fillStyle = '#e3e8ee'; g.fill();
  const f = Math.min(1, I / 0.3);
  if (f > 0) { rr(g, bx, by, Math.max(14, bw * f), 14, 7); g.fillStyle = f > 0.8 ? '#2f9a5c' : '#e0a21a'; g.fill(); }
  txt(g, level, bx + bw, by - 9, { size: 12, w: 800, color: f > 0.8 ? '#1f6a3c' : f > 0 ? '#9a5c00' : '#6b7686', align: 'right' });
  // 스위치
  knifeSwitch(g, L3.sw.x1, L3.sw.x2, L3.topY, on, swAng);
  // 집게·시료 자리
  const D = L3.drop;
  if (!sample) {
    g.save(); g.setLineDash([7, 5]); rr(g, D.x, D.y, D.w, D.h, 14);
    g.fillStyle = hover ? 'rgba(255,214,102,.35)' : 'rgba(255,255,255,.4)'; g.fill();
    g.strokeStyle = hover ? '#e0901a' : '#8d7a5a'; g.lineWidth = 2; g.stroke(); g.restore();
    txt(g, '시료를 끌어 와 집게 사이에 놓아요', 400, D.y + 22, { size: 13, color: '#5b4a33' });
  } else {
    const lk = SAMPLE_LOOK[sample];
    const sx = L3.clipL - 4, sw = L3.clipR - L3.clipL + 8, sy = Y - 16, sh = 32;
    g.save(); if (hq) { g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 8; g.shadowOffsetY = 4; }
    rr(g, sx, sy, sw, sh, 8); g.fillStyle = lk.fill; g.fill(); g.restore();
    g.save(); rr(g, sx, sy, sw, sh, 8); g.clip();
    if (lk.pat === 'metal' && hq) { const mg = g.createLinearGradient(0, sy, 0, sy + sh); mg.addColorStop(0, 'rgba(255,255,255,.55)'); mg.addColorStop(0.5, 'rgba(255,255,255,0)'); mg.addColorStop(1, 'rgba(0,0,0,.15)'); g.fillStyle = mg; g.fillRect(sx, sy, sw, sh); }
    if (lk.pat === 'grain') { g.strokeStyle = 'rgba(110,70,30,.45)'; g.lineWidth = 1.2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(sx, sy + 6 + k * 7); g.bezierCurveTo(sx + sw * .3, sy + 2 + k * 7, sx + sw * .7, sy + 11 + k * 7, sx + sw, sy + 5 + k * 7); g.stroke(); } }
    if (lk.pat === 'dots') { g.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(sx + 18 + k * 30, sy + 9, 5, 0, 7); g.fill(); } }
    if (lk.pat === 'grid') { g.strokeStyle = 'rgba(160,180,210,.5)'; g.lineWidth = 1; for (let k = sx + 8; k < sx + sw; k += 10) { g.beginPath(); g.moveTo(k, sy); g.lineTo(k, sy + sh); g.stroke(); } }
    if (lk.pat === 'shine') { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(sx + 10, sy + 6, sw - 20, 4); }
    g.restore();
    g.strokeStyle = lk.edge; g.lineWidth = 1.5; rr(g, sx, sy, sw, sh, 8); g.stroke();
    pill(g, sample, 400, Y + 36, { size: 14, bg: '#fff', border: lk.edge });
  }
  clip(g, L3.clipL, Y + 8, '#30343b'); clip(g, L3.clipR, Y + 8, '#b8322a');
  txt(g, '집게', L3.clipL, Y - 24, { size: 11, color: '#5b4a33' }); txt(g, '집게', L3.clipR, Y - 24, { size: 11, color: '#5b4a33' });
  if (paused) pill(g, '⏸ 일시정지', VW - 70, 24, { size: 12 });
  drawTag(g, s.tag && s.tag.until > now ? s.tag : null);
}

/* ═════════════ 전압-전류 그래프 (① 앱) ═════════════ */
export function drawGraph(g, W, H, { long, short, live, liveWire }) {
  g.clearRect(0, 0, W, H);
  const ml = 44, mr = 12, mt = 22, mb = 34, pw = W - ml - mr, ph = H - mt - mb;
  const X = v => ml + (v / 7.5) * pw, Y = i => mt + ph - (i / 0.3) * ph;
  g.fillStyle = '#fbfcfe'; g.fillRect(ml, mt, pw, ph);
  g.lineWidth = 1;
  for (let v = 0; v <= 7.5 + 1e-9; v += 1.5) { g.strokeStyle = '#e3e8ee'; g.beginPath(); g.moveTo(X(v), mt); g.lineTo(X(v), mt + ph); g.stroke(); txt(g, v.toFixed(1), X(v), mt + ph + 10, { size: 12, w: 600, color: '#566274' }); }
  for (let k = 0; k <= 6; k++) { const i = k * 0.05; g.strokeStyle = '#e3e8ee'; g.beginPath(); g.moveTo(ml, Y(i)); g.lineTo(ml + pw, Y(i)); g.stroke(); txt(g, i.toFixed(2), ml - 4, Y(i), { size: 12, w: 600, color: '#566274', align: 'right' }); }
  g.strokeStyle = '#33404f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, mt + ph); g.lineTo(ml + pw, mt + ph); g.stroke();
  txt(g, '전압 (V)', ml + pw, mt + ph + 25, { size: 12, color: '#33404f', align: 'right' });
  txt(g, '전류 (A)', 4, 8, { size: 12, color: '#33404f', align: 'left' });
  const series = [[long, '#2f6fd6', '긴 니크롬선'], [short, '#d23b2f', '짧은 니크롬선']];
  for (const [arr, col, name] of series) {
    const pts = arr.map((i, k) => (i == null ? null : [1.5 * (k + 1), i])).filter(Boolean);
    if (pts.length === 4) {
      const [vl, il] = pts[3], k = il / vl, vEnd = Math.min(7.2, 0.3 / k * 0.98);
      g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(vEnd), Y(k * vEnd)); g.stroke();
      g.font = `800 12px ${FONT}`;
      const tw = g.measureText(name).width;
      const lx = Math.min(X(vEnd) - tw / 2 - 2, ml + pw - tw / 2 - 2), ly = Y(k * vEnd) + (name.startsWith('짧') ? -10 : -10);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(lx - tw / 2 - 3, ly - 8, tw + 6, 16);
      txt(g, name, lx, ly, { size: 12, w: 800, color: col });
    }
    for (const [v, i] of pts) { g.beginPath(); g.arc(X(v), Y(i), 5, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
  }
  g.beginPath(); g.arc(X(0), Y(0), 4, 0, Math.PI * 2); g.fillStyle = '#566274'; g.fill();
  if (live) {
    const col = liveWire === 'long' ? '#2f6fd6' : '#d23b2f';
    g.beginPath(); g.arc(X(live[0]), Y(live[1]), 8, 0, Math.PI * 2); g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
  }
}
