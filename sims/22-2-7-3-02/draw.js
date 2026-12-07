// 22-2-7-3-02 자기장 속에서 코일이 받는 힘 — Canvas 2D 무대 그리기 (전기 그네·전동기·스피커)
const FONT = '"Pretendard","Noto Sans KR","Malgun Gothic",system-ui,sans-serif';
const TAU = Math.PI * 2;
export const COL = {
  N: '#d9362b', S: '#2361c9', copper: '#c7772e', copperD: '#8a4a17', copperL: '#f0b071',
  force: '#7a3fd6', field: '#1f9e5a', cur: '#f08c00', ink: '#1b2533', muted: '#5d6878',
};

/* ───── 작은 도우미 ───── */
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
export function label(g, text, x, y, o = {}) {
  g.save();
  g.font = o.font || `700 13px ${FONT}`;
  g.textBaseline = 'middle';
  const w = g.measureText(text).width, padX = o.padX ?? 7, h = o.h || 22;
  let lx = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
  lx = Math.max(4 + padX, Math.min((o.maxX || g.canvas.width) - w - padX - 4, lx));
  if (o.bg !== null) {
    g.fillStyle = o.bg || 'rgba(255,255,255,.9)';
    rr(g, lx - padX, y - h / 2, w + padX * 2, h, h / 2); g.fill();
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 1.5; g.stroke(); }
  }
  g.fillStyle = o.color || COL.ink;
  g.textAlign = 'left';
  g.fillText(text, lx, y + 0.5);
  g.restore();
  return { x: lx - padX, w: w + padX * 2 };
}
export function arrow(g, x1, y1, x2, y2, color, w = 5) {
  const L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return;
  const ux = (x2 - x1) / L, uy = (y2 - y1) / L, hl = Math.min(L * 0.7, w * 2.4 + 5);
  g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - ux * hl * 0.8, y2 - uy * hl * 0.8); g.stroke();
  g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - ux * hl - uy * hl * 0.6, y2 - uy * hl + ux * hl * 0.6);
  g.lineTo(x2 - ux * hl + uy * hl * 0.6, y2 - uy * hl - ux * hl * 0.6); g.closePath(); g.fill();
  g.restore();
}
function poleDot(g, x, y, r, P) {
  g.save();
  g.fillStyle = P === 'N' ? COL.N : COL.S;
  g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 4;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fff'; g.font = `900 ${Math.round(r * 1.2)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(P, x, y + 1);
  g.restore();
}
function background(g, W, H, deskY, hi) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f7fafd'); bg.addColorStop(1, '#e6edf4');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (deskY == null) return;
  const dk = g.createLinearGradient(0, deskY, 0, H);
  dk.addColorStop(0, '#c9a77c'); dk.addColorStop(0.08, '#b48d60'); dk.addColorStop(1, '#9c7650');
  g.fillStyle = dk; g.fillRect(0, deskY, W, H - deskY);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, deskY, W, 2);
  if (hi) {
    g.strokeStyle = 'rgba(80,50,20,.12)'; g.lineWidth = 1;
    for (let y = deskY + 10; y < H; y += 9) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 3, W * 0.6, y - 3, W, y + 1); g.stroke(); }
  }
}

/* ═════════════ ① 전기 그네 ═════════════ */
export function geoSwing(W, H) {
  const s = Math.max(6, Math.min((H - 100) / 29.5, (W - 30) / 47, 22));
  const top = Math.max(26, H * 0.06);
  const cx = Math.max(16 + 23 * s, Math.min(W - 12 - 24.5 * s, W * 0.42));
  const pivotY = top;
  const coilR = 2 * s, coilW = 1.6 * s;
  const cy = pivotY + 25 * s + coilR;            // 제자리 코일 중심
  const deskY = Math.min(H - 8, cy + coilR + Math.max(46, 3.2 * s));
  const rulerY = cy + coilR + 18;
  const psW = 12 * s, psH = 7.5 * s;
  const ps = { x: Math.max(10, cx - 8 * s - 2.5 * s - psW), y: deskY - psH, w: psW, h: psH };
  return { W, H, s, cx, cy, pivotY, coilR, coilW, deskY, rulerY, ps, postL: cx - 8 * s, postR: cx + 8 * s, coilFace0: cx + coilW / 2, mag: 4 };
}
/** 막대자석 위치 (코일 쪽 끝 x, 길이, 높이) */
export function magnetGeom(G, d) {
  const tip = G.coilFace0 + d * G.s, len = 10 * G.s, h = 2.1 * G.s;
  return { tip, len, h, y: G.cy, end: tip + len };
}
export function coilPos(G, X) {
  const dx = X * G.s, L = 25 * G.s;
  return { x: G.cx + dx, y: G.pivotY + Math.sqrt(Math.max(0, L * L - dx * dx)) + G.coilR, ang: Math.asin(Math.max(-1, Math.min(1, X / 25))) };
}

function drawPowerSupply(g, G, v) {
  const { x, y, w, h } = G.ps, s = G.s;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = v.hi ? 12 : 0; g.shadowOffsetY = 4;
  const bg = g.createLinearGradient(x, y, x, y + h); bg.addColorStop(0, '#3a414c'); bg.addColorStop(1, '#1f242c');
  g.fillStyle = bg; rr(g, x, y, w, h, 8); g.fill();
  g.restore();
  // 숫자 창
  const wx = x + w * 0.1, wy = y + h * 0.13, ww = w * 0.5, wh = h * 0.3;
  g.fillStyle = '#0d1a12'; rr(g, wx, wy, ww, wh, 4); g.fill();
  g.fillStyle = v.on ? '#7dff9b' : '#284a33';
  g.font = `700 ${Math.round(wh * 0.62)}px "Courier New", monospace`; g.textAlign = 'right'; g.textBaseline = 'middle';
  g.fillText(v.on ? v.I.toFixed(1) : '0.0', wx + ww - wh * 0.6, wy + wh / 2 + 1);
  g.font = `700 ${Math.round(wh * 0.42)}px ${FONT}`; g.fillText('A', wx + ww - 5, wy + wh / 2 + 1);
  // 전원 스위치
  const sx = x + w * 0.72, sy = y + h * 0.16, sw = w * 0.18, sh = h * 0.24;
  g.fillStyle = '#11151a'; rr(g, sx, sy, sw, sh, 4); g.fill();
  g.fillStyle = v.on ? '#ff6b5a' : '#6c737e'; rr(g, sx + 2, v.on ? sy + 2 : sy + sh / 2, sw - 4, sh / 2 - 2, 3); g.fill();
  label(g, v.on ? '켜짐' : '꺼짐', sx + sw / 2, sy + sh + 9, { bg: null, color: v.on ? '#ffb3a8' : '#aab3be', font: `700 11px ${FONT}` });
  // 다이얼
  const dx = x + w * 0.24, dy = y + h * 0.72, dr = Math.min(h * 0.15, w * 0.1);
  g.fillStyle = '#596270'; g.beginPath(); g.arc(dx, dy, dr, 0, TAU); g.fill();
  const a = -Math.PI * 1.2 + (v.I - 0.5) / 1.5 * Math.PI * 1.4;
  g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + Math.cos(a) * dr * 0.85, dy + Math.sin(a) * dr * 0.85); g.stroke();
  // 단자
  const ty = y + h * 0.74;
  const tP = { x: x + w * 0.58, y: ty }, tM = { x: x + w * 0.82, y: ty };
  [[tP, '#d8342a', '(+)'], [tM, '#1c1f24', '(−)']].forEach(([t, c, n]) => {
    g.fillStyle = c; g.beginPath(); g.arc(t.x, t.y, Math.max(5, s * 0.55), 0, TAU); g.fill();
    g.strokeStyle = '#c8ced6'; g.lineWidth = 2; g.stroke();
    label(g, n, t.x, t.y - Math.max(12, s * 1.1), { bg: null, color: '#e8edf3', font: `800 11px ${FONT}` });
  });
  label(g, '직류 전원 장치', x + w / 2, y - 12, { font: `700 12px ${FONT}`, color: COL.muted, bg: 'rgba(255,255,255,.75)', h: 20 });
  return { tP, tM };
}

function drawCoilSide(g, cx, cy, R, Wd, ang, hi, curDir) {
  // 옆에서 본 원형 코일(축은 가로): 여러 겹 감긴 줄
  g.save(); g.translate(cx, cy); g.rotate(ang);
  const turns = hi ? 9 : 5;
  // 뒷면 반쪽
  for (let i = 0; i < turns; i++) {
    const x = -Wd / 2 + (i + 0.5) * Wd / turns;
    g.strokeStyle = COL.copperD; g.lineWidth = Math.max(2, Wd / turns * 0.9);
    g.beginPath(); g.ellipse(x, 0, R * 0.22, R, 0, Math.PI / 2, Math.PI * 1.5); g.stroke();
  }
  // 앞면 반쪽
  for (let i = 0; i < turns; i++) {
    const x = -Wd / 2 + (i + 0.5) * Wd / turns;
    const gr = g.createLinearGradient(x - R * 0.22, 0, x + R * 0.22, 0);
    gr.addColorStop(0, COL.copper); gr.addColorStop(0.5, COL.copperL); gr.addColorStop(1, COL.copper);
    g.strokeStyle = gr; g.lineWidth = Math.max(2, Wd / turns * 0.95);
    g.beginPath(); g.ellipse(x, 0, R * 0.22, R, 0, -Math.PI / 2, Math.PI / 2); g.stroke();
  }
  // 전류 방향 작은 화살표 (앞면 감긴 줄 위)
  if (curDir) {
    const t = (performance.now() / 600) % 1;
    for (let k = 0; k < 3; k++) {
      const yy = (-0.7 + ((k / 3 + t) % 1) * 1.4) * R * curDir;
      const x = R * 0.24;
      g.fillStyle = COL.cur;
      g.beginPath();
      const d = curDir * 6;
      g.moveTo(x, yy + d); g.lineTo(x - 5, yy - d * 0.4); g.lineTo(x + 5, yy - d * 0.4); g.closePath(); g.fill();
    }
  }
  g.restore();
}

function drawMagnetBar(g, x, y, len, h, nearPole, flipK, hi, strong) {
  // x = 코일 쪽 끝, 오른쪽으로 len. flipK: 1 → 정상, 0 → 옆으로 돌아 얇게 보임
  const k = Math.max(0.12, Math.abs(flipK));
  const hh = h * k;
  const far = nearPole === 'N' ? 'S' : 'N';
  g.save();
  if (hi) { g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 8; g.shadowOffsetY = 4; }
  const half = len / 2;
  [[x, nearPole], [x + half, far]].forEach(([xx, P], i) => {
    const gr = g.createLinearGradient(0, y - hh / 2, 0, y + hh / 2);
    const base = P === 'N' ? COL.N : COL.S;
    gr.addColorStop(0, P === 'N' ? '#f06a5f' : '#5a8fe8'); gr.addColorStop(0.5, base); gr.addColorStop(1, P === 'N' ? '#a8241b' : '#173f8a');
    g.fillStyle = gr;
    rr(g, xx, y - hh / 2, half + (i === 0 ? 1 : 0), hh, i === 0 ? [4, 0, 0, 4] : [0, 4, 4, 0]); g.fill();
  });
  g.restore();
  if (k > 0.5) {
    g.save(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = `900 ${Math.round(hh * 0.62)}px ${FONT}`; g.fillText(nearPole, x + hh * 0.5, y + 1);
    g.font = `800 ${Math.round(hh * 0.42)}px ${FONT}`; g.fillText(far, x + len - hh * 0.4, y + 1);
    if (strong) { g.font = `800 ${Math.round(hh * 0.36)}px ${FONT}`; g.globalAlpha = 0.85; g.fillText('센 자석', x + len / 2, y + 1); }
    g.restore();
  }
}

function drawGlove(g, x, y, s, hi) {
  // 면장갑 손: 자석 먼 쪽 끝을 위에서 감싸 쥠
  g.save();
  g.fillStyle = '#f4f2ec'; g.strokeStyle = '#b9b4a8'; g.lineWidth = 1.5;
  if (hi) { g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 6; g.shadowOffsetY = 2; }
  rr(g, x - 1.6 * s, y - 2.4 * s, 4.6 * s, 2.0 * s, 0.9 * s); g.fill(); g.stroke();       // 손등
  for (let i = 0; i < 4; i++) { rr(g, x - 1.4 * s + i * 1.0 * s, y - 0.9 * s, 0.86 * s, 2.0 * s, 0.4 * s); g.fill(); g.stroke(); }  // 손가락
  rr(g, x + 2.8 * s, y - 2.1 * s, 2.4 * s, 1.5 * s, 0.7 * s); g.fill(); g.stroke();       // 손목
  g.restore();
}

function drawRightHand(g, x, y, w, h, P, on) {
  // 오른손 작은 칸: 네 손가락 = 전류 방향, 엄지 = 자기장 방향(N극 쪽)
  g.save();
  g.fillStyle = 'rgba(255,255,255,.94)'; g.strokeStyle = '#c9d3df'; g.lineWidth = 1.5;
  rr(g, x, y, w, h, 12); g.fill(); g.stroke();
  label(g, '🖐 오른손으로 코일의 극 찾기', x + w / 2, y + 14, { bg: null, font: `800 12px ${FONT}`, color: '#33404f' });
  const cx = x + w / 2, cy = y + h * 0.52;
  if (!on) {
    label(g, '전류가 없어 극이 생기지 않아요', cx, cy, { bg: null, font: `700 12px ${FONT}`, color: '#8a5a12' });
    g.restore(); return;
  }
  const dir = P === 'N' ? 1 : -1;      // 엄지 방향: 오른쪽(+1, 자석 쪽) / 왼쪽
  // 주먹 (손가락이 감긴 모양)
  const fw = w * 0.26, fh = h * 0.36;
  g.fillStyle = '#ffd9b8'; g.strokeStyle = '#c98f62'; g.lineWidth = 1.5;
  rr(g, cx - fw / 2, cy - fh / 2, fw, fh, fh * 0.35); g.fill(); g.stroke();
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(cx - fw / 2 + 3, cy - fh / 2 + i * fh / 4); g.lineTo(cx + fw / 2 - 3, cy - fh / 2 + i * fh / 4); g.stroke(); }
  // 엄지
  rr(g, dir > 0 ? cx + fw / 2 - 4 : cx - fw / 2 - fw * 0.55 + 4, cy - fh / 2 - 2, fw * 0.55, fh * 0.32, fh * 0.16); g.fill(); g.stroke();
  // 손가락 감는 방향(전류) 둥근 화살표
  g.strokeStyle = COL.cur; g.lineWidth = 2.5;
  g.beginPath(); g.ellipse(cx, cy, fw * 0.34, fh * 0.85, 0, dir > 0 ? -2.4 : -0.7, dir > 0 ? 1.9 : 3.6, dir < 0); g.stroke();
  // 엄지 = 자기장 방향
  arrow(g, cx + dir * fw * 0.65, cy - fh * 0.42, cx + dir * w * 0.42, cy - fh * 0.42, COL.field, 3.5);
  label(g, 'N', cx + dir * w * 0.42 + dir * 8, cy - fh * 0.42, { bg: null, font: `900 13px ${FONT}`, color: COL.N });
  label(g, '네 손가락 = 전류 방향', cx, y + h - 26, { bg: null, font: `700 11.5px ${FONT}`, color: '#a35a00' });
  label(g, '엄지 = 자기장 방향', cx, y + h - 11, { bg: null, font: `700 11.5px ${FONT}`, color: COL.field });
  g.restore();
}

/** ① 장면 */
export function drawSwing(g, G, v) {
  const { W, H, s } = G;
  background(g, W, H, G.deskY, v.hi);
  // 그네 틀(기둥은 뒤쪽이라 옅게)
  const postTop = G.pivotY - 6, baseY = G.deskY;
  g.save();
  g.fillStyle = '#9aa6b4';
  [G.postL, G.postR].forEach(px => { rr(g, px - 0.35 * s, postTop, 0.7 * s, baseY - postTop, 3); g.fill(); });
  g.fillStyle = '#7d8a99'; rr(g, G.postL - 0.6 * s, postTop - 0.6 * s, G.postR - G.postL + 1.2 * s, 0.9 * s, 4); g.fill();
  g.fillStyle = '#6b7684';
  [G.postL, G.postR].forEach(px => { rr(g, px - 1.6 * s, baseY - 0.7 * s, 3.2 * s, 0.8 * s, 3); g.fill(); });
  g.restore();
  label(g, '전기 그네 실험 장치', (G.postL + G.postR) / 2, postTop - 0.6 * s - 12, { font: `700 12px ${FONT}`, color: COL.muted, bg: 'rgba(255,255,255,.75)', h: 20 });

  // 전원 장치와 집게 전선
  const T = drawPowerSupply(g, G, v);
  const sw = v.swapK;   // 0 처음 → 1 바꿔 꽂음
  const lerpP = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 26 });
  const redEnd = lerpP(T.tP, T.tM, sw), blackEnd = lerpP(T.tM, T.tP, sw);
  const wire = (from, toX, color) => {
    g.save(); g.strokeStyle = color; g.lineWidth = Math.max(3, s * 0.3); g.lineCap = 'round';
    g.beginPath(); g.moveTo(from.x, from.y);
    g.bezierCurveTo(from.x, G.deskY + 14, toX - 40, G.deskY + 14, toX, baseY - 0.8 * s); g.stroke();
    g.fillStyle = color; rr(g, from.x - 4, from.y - 8, 8, 12, 2); g.fill();   // 집게
    g.restore();
  };
  wire(blackEnd, G.postR, '#2a2d33');
  wire(redEnd, G.postL, '#d8342a');
  if (v.swapped || sw > 0) label(g, '바꿔 꽂음', G.ps.x + G.ps.w * 0.7, G.ps.y - 34, { font: `800 12px ${FONT}`, color: '#8a3d0a', bg: '#ffe8d4', border: '#e9a46a', h: 20 });

  // 매단 선과 코일
  const cp = coilPos(G, v.X);
  g.save(); g.strokeStyle = '#6b5a45'; g.lineWidth = 1.6;
  [-0.45, 0.45].forEach(o => { g.beginPath(); g.moveTo(G.cx + o * s, G.pivotY); g.lineTo(cp.x + o * s * 0.5 + Math.sin(cp.ang) * 0, cp.y - G.coilR + 1); g.stroke(); });
  g.restore();
  // 제자리 흐린 원(바닥 그림자)
  g.save(); g.fillStyle = 'rgba(60,40,20,.12)';
  g.beginPath(); g.ellipse(cp.x, G.deskY + 5, G.coilW * 1.1, 4, 0, 0, TAU); g.fill(); g.restore();

  drawCoilSide(g, cp.x, cp.y, G.coilR, G.coilW, cp.ang, v.hi, v.poleView && v.on ? (v.swapped ? -1 : 1) : 0);
  label(g, '코일', cp.x - G.coilW / 2 - 22, cp.y - G.coilR - 2, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });

  // 코일의 극
  if (v.poleView) {
    if (v.on) {
      const P = v.coilPole, Q = P === 'N' ? 'S' : 'N', r = Math.max(9, s * 0.75);
      poleDot(g, cp.x + G.coilW / 2 + r * 0.2, cp.y - G.coilR - r - 2, r, P);
      poleDot(g, cp.x - G.coilW / 2 - r * 0.2, cp.y - G.coilR - r - 2, r, Q);
      g.save(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.setLineDash([3, 3]); g.lineWidth = 1;
      g.beginPath(); g.moveTo(cp.x + G.coilW / 2, cp.y - G.coilR); g.lineTo(cp.x + G.coilW / 2 + r * 0.2, cp.y - G.coilR - 3); g.stroke(); g.restore();
    } else {
      label(g, '전류가 없어 극이 생기지 않아요', cp.x, cp.y - G.coilR - 16, { font: `700 12px ${FONT}`, color: '#8a5a12', bg: '#fff4df', border: '#f0c070', h: 22 });
    }
  }

  // 막대자석 + 레일 + 손
  const mg = magnetGeom(G, v.dVis);
  g.save(); g.strokeStyle = 'rgba(90,110,130,.4)'; g.setLineDash([6, 6]); g.lineWidth = 2;
  g.beginPath(); g.moveTo(G.coilFace0 + 2 * s, G.cy + mg.h * 0.75); g.lineTo(Math.min(W - 6, G.coilFace0 + 20.5 * s), G.cy + mg.h * 0.75); g.stroke(); g.restore();
  const shown = v.shownPole || v.pole;
  drawMagnetBar(g, mg.tip, mg.y, mg.len, mg.h, shown, v.flipK, v.hi, v.M === 2);
  drawGlove(g, mg.end - 3.2 * s, mg.y - mg.h / 2 + 0.2 * s, s, v.hi);
  if (v.hoverMag || v.dragMag) {
    g.save(); g.strokeStyle = 'rgba(37,99,201,.6)'; g.lineWidth = 2; g.setLineDash([5, 4]);
    rr(g, mg.tip - 5, mg.y - mg.h / 2 - 2.8 * s, mg.len + 10, mg.h + 3.6 * s, 10); g.stroke(); g.restore();
  }
  label(g, '막대자석', mg.tip + mg.len * 0.5, mg.y + mg.h / 2 + 15, { font: `700 12px ${FONT}`, color: COL.muted, h: 20, maxX: W });

  // 간격 표시
  const gy = G.cy - G.coilR - Math.max(10, s * 0.8);
  g.save(); g.strokeStyle = '#2563c9'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(G.coilFace0, gy); g.lineTo(mg.tip, gy); g.stroke();
  [G.coilFace0, mg.tip].forEach(xx => { g.beginPath(); g.moveTo(xx, gy - 5); g.lineTo(xx, gy + 5); g.stroke(); });
  g.restore();
  label(g, `간격 ${v.d.toFixed(1)} cm`, Math.max(G.coilFace0 + 50, (G.coilFace0 + mg.tip) / 2 + 24), gy - 14, { font: `800 12.5px ${FONT}`, color: '#0f4f9c', border: '#9cc0ee', h: 22, maxX: W });

  // 확대 눈금(×4): 코일이 움직인 거리
  const ry = G.rulerY, k = G.s * G.mag, half = 2 * k;
  g.save();
  g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, G.cx - half - 10, ry - 12, half * 2 + 20, 30, 8); g.fill();
  g.strokeStyle = '#7d8a99'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(G.cx - half, ry); g.lineTo(G.cx + half, ry); g.stroke();
  for (let i = -20; i <= 20; i++) {
    const xx = G.cx + i / 10 * k, L = i % 10 === 0 ? 8 : i % 5 === 0 ? 5 : 3;
    g.beginPath(); g.moveTo(xx, ry); g.lineTo(xx, ry + L); g.stroke();
  }
  g.fillStyle = COL.muted; g.font = `700 11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'top';
  [-2, -1, 0, 1, 2].forEach(c => g.fillText(c === 0 ? '0' : `${c > 0 ? '+' : '−'}${Math.abs(c)}`, G.cx + c * k, ry + 9));
  // 제자리 표시와 지금 위치
  g.fillStyle = 'rgba(80,90,100,.35)'; g.beginPath(); g.moveTo(G.cx, ry - 1); g.lineTo(G.cx - 6, ry - 10); g.lineTo(G.cx + 6, ry - 10); g.closePath(); g.fill();
  const mx = G.cx + Math.max(-2, Math.min(2, v.X)) * k;
  if (Math.abs(v.X) > 0.03) arrow(g, G.cx, ry - 6, mx, ry - 6, 'rgba(122,63,214,.55)', 3);
  g.fillStyle = COL.copper; g.beginPath(); g.moveTo(mx, ry - 1); g.lineTo(mx - 7, ry - 12); g.lineTo(mx + 7, ry - 12); g.closePath(); g.fill();
  g.restore();
  label(g, '코일 위치 확대 눈금(×4, cm)', G.cx - half - 14, ry + 4, { align: 'right', bg: null, font: `700 11px ${FONT}`, color: COL.muted });

  // 힘 화살표
  if (v.arrows && v.on && v.xt !== 0) {
    const dir = Math.sign(v.xt), L = 40 * Math.abs(v.xt) + 12;
    arrow(g, cp.x, cp.y, cp.x + dir * L, cp.y, COL.force, 5);
    arrow(g, mg.tip + mg.len * 0.25, mg.y + mg.h / 2 + 2.4 * s, mg.tip + mg.len * 0.25 - dir * (L * 0.6), mg.y + mg.h / 2 + 2.4 * s, 'rgba(122,63,214,.7)', 4);
    label(g, '힘의 방향', cp.x + dir * (L / 2), cp.y + G.coilR + 0.4 * s + 8, { font: `800 12px ${FONT}`, color: COL.force, h: 20 });
  }

  // 오른손 칸
  if (v.poleView) {
    const bw = Math.min(210, W * 0.28), bh = 128;
    drawRightHand(g, W - bw - 10, 10, bw, bh, v.coilPole, v.on);
  }
  // 꼬리표
  if (v.tag) label(g, v.tag.text, v.tag.x, v.tag.y, { font: `800 13px ${FONT}`, color: v.tag.warn ? '#8a3d0a' : COL.ink, bg: v.tag.warn ? '#fff1e6' : '#fff', border: v.tag.warn ? '#e9a46a' : '#c9d3df', h: 26, maxX: W });
}

/* ═════════════ ② 전동기 ═════════════ */
export function geoMotor(W, H) {
  const R = Math.max(50, Math.min(W * 0.2, H * 0.3));
  const cx = W * 0.45, cy = Math.min(H * 0.45, H - 1.55 * R - 30);
  return { W, H, R, cx, cy, deskY: null };
}
export function drawMotor(g, G, v) {
  const { W, H, R, cx, cy } = G;
  background(g, W, H, null, v.hi);
  // 자석 (안쪽 면이 오목)
  const gapR = R * 1.12, mw = R * 0.75, mh = R * 1.45;
  [[-1, 'N'], [1, 'S']].forEach(([side, P]) => {
    g.save();
    if (v.hi) { g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 10; g.shadowOffsetY = 5; }
    const x0 = cx + side * gapR, x1 = cx + side * (gapR + mw);
    const gr = g.createLinearGradient(0, cy - mh / 2, 0, cy + mh / 2);
    gr.addColorStop(0, P === 'N' ? '#f06a5f' : '#5a8fe8'); gr.addColorStop(0.5, P === 'N' ? COL.N : COL.S); gr.addColorStop(1, P === 'N' ? '#a8241b' : '#173f8a');
    g.fillStyle = gr;
    const a = Math.asin(Math.min(0.99, mh / 2 / gapR));
    g.beginPath();
    if (side < 0) { g.moveTo(x1, cy - mh / 2); g.lineTo(cx - gapR * Math.cos(a), cy - mh / 2); g.arc(cx, cy, gapR, Math.PI + a, Math.PI - a, true); g.lineTo(x1, cy + mh / 2); }
    else { g.moveTo(x1, cy - mh / 2); g.lineTo(cx + gapR * Math.cos(a), cy - mh / 2); g.arc(cx, cy, gapR, -a, a, false); g.lineTo(x1, cy + mh / 2); }
    g.closePath(); g.fill(); g.restore();
    g.save(); g.fillStyle = '#fff'; g.font = `900 ${Math.round(R * 0.42)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(P, cx + side * (gapR + mw * 0.55), cy + 2); g.restore();
    if (v.M === 2) label(g, '센 자석', cx + side * (gapR + mw * 0.5), cy + mh / 2 + 14, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });
  });
  label(g, '자석', cx - gapR - mw / 2, cy - mh / 2 - 14, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });
  label(g, '자석', cx + gapR + mw / 2, cy - mh / 2 - 14, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });

  // 전자석(코일을 감은 막대) — θ: 끝 A가 오른쪽을 향하면 0, 시계 방향 +
  const th = v.theta, L = R * 0.98, bw = R * 0.34;
  g.save(); g.translate(cx, cy); g.rotate(th);
  g.fillStyle = '#9aa3ae'; rr(g, -L, -bw * 0.42, 2 * L, bw * 0.84, 6); g.fill();     // 철심
  const turns = v.hi ? 14 : 8;
  for (const sgn of [-1, 1]) for (let i = 0; i < turns; i++) {
    const x = sgn * (R * 0.3 + (i + 0.5) * (L - R * 0.42) / turns);
    const gr = g.createLinearGradient(0, -bw / 2, 0, bw / 2);
    gr.addColorStop(0, COL.copperD); gr.addColorStop(0.45, COL.copperL); gr.addColorStop(1, COL.copperD);
    g.fillStyle = gr; rr(g, x - (L - R * 0.42) / turns * 0.45, -bw / 2, (L - R * 0.42) / turns * 0.9, bw, 3); g.fill();
  }
  // 끝 A 표시 점
  g.fillStyle = '#5b6570'; g.beginPath(); g.arc(L - 6, 0, 3, 0, TAU); g.fill();
  // 전류 화살표 (감긴 줄 위)
  if (v.on) {
    const t = (v.animT * 1.4) % 1, d = v.pA;
    g.fillStyle = COL.cur;
    for (const sgn of [-1, 1]) for (let k = 0; k < 2; k++) {
      const x = sgn * (R * 0.42 + ((k / 2 + t) % 1) * (L - R * 0.6));
      const yd = d * sgn * 5;
      g.beginPath(); g.moveTo(x, yd); g.lineTo(x - 4.5, -yd * 0.5); g.lineTo(x + 4.5, -yd * 0.5); g.closePath(); g.fill();
    }
  }
  g.restore();
  // 끝 극 글자 (전류가 흐를 때만)
  const ax = cx + Math.cos(th) * (L + 14), ay = cy + Math.sin(th) * (L + 14);
  const bx = cx - Math.cos(th) * (L + 14), by = cy - Math.sin(th) * (L + 14);
  if (v.on) {
    const PA = v.pA > 0 ? 'S' : 'N', PB = PA === 'N' ? 'S' : 'N', r = Math.max(10, R * 0.13);
    poleDot(g, ax, ay, r, PA); poleDot(g, bx, by, r, PB);
  }
  // 정류자/이어진 고리와 브러시
  const cr = R * 0.24;
  const flash = v.flash;
  if (v.comm) {
    g.save(); g.translate(cx, cy); g.rotate(th);
    g.lineWidth = cr * 0.42;
    g.strokeStyle = flash ? '#ffd23d' : '#e8902a'; g.beginPath(); g.arc(0, 0, cr, 0.12, Math.PI - 0.12); g.stroke();
    g.strokeStyle = flash ? '#ffe680' : '#a4adb8'; g.beginPath(); g.arc(0, 0, cr, Math.PI + 0.12, TAU - 0.12); g.stroke();
    g.restore();
  } else {
    g.save(); g.lineWidth = cr * 0.24;
    g.strokeStyle = '#e8902a'; g.beginPath(); g.arc(cx, cy, cr * 1.12, 0, TAU); g.stroke();
    g.strokeStyle = '#a4adb8'; g.beginPath(); g.arc(cx, cy, cr * 0.72, 0, TAU); g.stroke();
    g.restore();
  }
  g.fillStyle = '#4b5563'; g.beginPath(); g.arc(cx, cy, cr * 0.36, 0, TAU); g.fill();   // 축
  // 브러시 (왼쪽·오른쪽에서 닿음) → 아래 단자로
  const bwid = cr * 0.5, bLen = cr * 0.7;
  const termY = cy + Math.max(R * 1.12, cr + 60);
  const term = [{ x: cx - R * 0.55, P: v.swapped ? '(−)' : '(+)' }, { x: cx + R * 0.55, P: v.swapped ? '(+)' : '(−)' }];
  [-1, 1].forEach((side, i) => {
    const bx0 = cx + side * (v.comm ? cr * 1.21 : cr * 1.24);
    g.fillStyle = '#3d434b'; rr(g, side < 0 ? bx0 - bLen : bx0, cy - bwid / 2, bLen, bwid, 2); g.fill();
    g.strokeStyle = term[i].P === '(+)' ? '#d8342a' : '#2a2d33'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(bx0 + side * bLen, cy); g.lineTo(bx0 + side * bLen + side * 6, cy); g.lineTo(term[i].x, termY - 8); g.stroke();
    g.fillStyle = term[i].P === '(+)' ? '#d8342a' : '#1c1f24'; g.beginPath(); g.arc(term[i].x, termY, 8, 0, TAU); g.fill();
    label(g, term[i].P, term[i].x, termY + 20, { font: `800 12px ${FONT}`, color: term[i].P === '(+)' ? '#b0281e' : COL.ink, h: 20 });
  });
  label(g, v.on ? `전원 켜짐 · ${v.I.toFixed(1)} A` : '전원 꺼짐', cx, termY + 20, { font: `800 12px ${FONT}`, color: v.on ? '#1f6a3c' : COL.muted, bg: v.on ? '#e8f7ee' : 'rgba(255,255,255,.85)', h: 20 });
  // 이름표
  label(g, v.comm ? '정류자' : '이어진 고리', cx - R * 0.55, cy + cr + 26, { font: `800 12px ${FONT}`, color: '#a35a00', border: '#f0c070', h: 20 });
  label(g, '브러시', cx + R * 0.55, cy + cr + 26, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });
  label(g, '전자석(코일)', cx, cy - R * 1.12 - 6, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });

  // 회전 방향 화살표
  if (Math.abs(v.omega) > 0.3) {
    const d = Math.sign(v.omega), rA = R * 1.32, a0 = -Math.PI / 2 - 0.5, a1 = -Math.PI / 2 + 0.5;
    g.save(); g.strokeStyle = COL.force; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.arc(cx, cy, rA, a0, a1); g.stroke(); g.restore();
    const ea = d > 0 ? a1 : a0, ex = cx + Math.cos(ea) * rA, ey = cy + Math.sin(ea) * rA;
    arrow(g, ex - d * 10 * Math.cos(ea + Math.PI / 2), ey - d * 10 * Math.sin(ea + Math.PI / 2), ex + d * 4 * Math.cos(ea + Math.PI / 2), ey + d * 4 * Math.sin(ea + Math.PI / 2), COL.force, 5);
  }
  // 느리게 띠
  if (v.slow) label(g, '🐢 느리게(1/10) 보는 중', 14, 18, { align: 'left', font: `800 13px ${FONT}`, color: '#5b3a00', bg: '#ffe9a8', border: '#f0c040', h: 26 });
  if (v.flashTag) label(g, '전류 방향 바뀜!', cx, cy - cr - 22, { font: `900 14px ${FONT}`, color: '#7a4a00', bg: '#fff1b8', border: '#f0b429', h: 26 });
  if (v.dead) label(g, '이 자리에서는 회전력이 0이에요 — 코일을 조금 돌려 놓아요', cx, H - 18, { font: `700 12.5px ${FONT}`, color: '#8a3d0a', bg: '#fff1e6', border: '#e9a46a', h: 24 });

  // 구조 안내 (오른쪽 아래)
  const lw = Math.min(170, W * 0.24), lh = 96, lx = W - lw - 10, ly = H - lh - 10;
  if (lx > cx + gapR + mw + 6 || ly > termY + 34) {
    g.save(); g.fillStyle = 'rgba(255,255,255,.9)'; g.strokeStyle = '#d6dde6'; g.lineWidth = 1; rr(g, lx, ly, lw, lh, 10); g.fill(); g.stroke(); g.restore();
    const items = [['#d9362b', '자석 (N극·S극)'], [COL.copper, '전자석: 코일을 감은 막대'], ['#e8902a', v.comm ? '정류자: 반원 두 조각' : '이어진 고리: 끊김 없음'], ['#3d434b', '브러시: 전류를 넣는 곳']];
    items.forEach(([c, t], i) => {
      g.fillStyle = c; rr(g, lx + 10, ly + 12 + i * 20, 12, 12, 3); g.fill();
      label(g, t, lx + 28, ly + 18 + i * 20, { align: 'left', bg: null, font: `700 11.5px ${FONT}`, color: '#33404f', padX: 0 });
    });
  }
  if (v.hoverCoil && !v.on) label(g, '전원이 꺼져 있을 때 코일을 끌어 돌려 놓을 수 있어요', cx, 18, { font: `700 12px ${FONT}`, color: COL.ink, h: 22 });
}

/* ═════════════ ③ 스피커 ═════════════ */
export function geoSpk(W, H) {
  const cy = H * 0.5, u = Math.max(4, Math.min(H / 22, W / 52));
  const magX = Math.max(14, W * 0.05), magW = 6 * u, magH = 9 * u;
  const poleX = magX + magW, poleW = 2.6 * u, poleH = 3.4 * u;
  const coil0 = poleX + poleW * 0.2;              // 코일 뒤쪽 끝(가운데 자리)
  const coilW = 3.0 * u, coilH = 4.6 * u;
  const rimX = coil0 + coilW + 9 * u, rimH = 8.6 * u;
  return { W, H, u, cy, magX, magW, magH, poleX, poleW, poleH, coil0, coilW, coilH, rimX, rimH, mmPx: 2.6 * u, airX0: rimX + 2.2 * u };
}
export function drawSpeaker(g, G, v) {
  const { W, H, u, cy } = G;
  background(g, W, H, null, v.hi);
  const yPx = v.y * G.mmPx;
  // 공기 알갱이
  const cols = v.hi ? 22 : 12, rows = v.hi ? 9 : 6;
  const x0 = G.airX0, x1 = W - 14, dx = (x1 - x0) / cols;
  for (let c = 0; c <= cols; c++) {
    const lag = c / cols;           // 0 → 1 (멀수록 늦게)
    const yy = v.hist(lag) * G.mmPx * 0.9 * (1 - lag * 0.4);
    for (let r = 0; r < rows; r++) {
      const py = cy - G.rimH * 0.9 + (r + 0.5) * (G.rimH * 1.8 / rows);
      g.fillStyle = `rgba(70,110,170,${0.25 + 0.4 * (1 - lag)})`;
      g.beginPath(); g.arc(x0 + c * dx + yy, py, Math.max(2, u * 0.35), 0, TAU); g.fill();
    }
  }
  label(g, '공기 알갱이', (x0 + x1) / 2, cy - G.rimH - 14, { font: `700 12px ${FONT}`, color: COL.muted, h: 20, maxX: W });
  // 틀(바구니)
  g.save(); g.strokeStyle = '#8b96a3'; g.lineWidth = Math.max(2, u * 0.4);
  g.beginPath(); g.moveTo(G.poleX, cy - G.magH * 0.42); g.lineTo(G.rimX, cy - G.rimH); g.moveTo(G.poleX, cy + G.magH * 0.42); g.lineTo(G.rimX, cy + G.rimH); g.stroke();
  g.fillStyle = '#6b7684'; rr(g, G.rimX - u * 0.4, cy - G.rimH - u * 0.9, u * 0.9, u * 1.0, 2); g.fill(); rr(g, G.rimX - u * 0.4, cy + G.rimH - 0.1 * u, u * 0.9, u * 1.0, 2); g.fill();
  g.restore();
  // 자석(고정) + 극 조각
  g.save();
  if (v.hi) { g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 8; g.shadowOffsetY = 3; }
  const mg = g.createLinearGradient(G.magX, 0, G.magX + G.magW, 0);
  mg.addColorStop(0, COL.S); mg.addColorStop(0.48, '#5a8fe8'); mg.addColorStop(0.52, '#f06a5f'); mg.addColorStop(1, COL.N);
  g.fillStyle = mg; rr(g, G.magX, cy - G.magH / 2, G.magW, G.magH, 6); g.fill();
  g.fillStyle = '#9aa3ae'; rr(g, G.poleX - 2, cy - G.poleH / 2, G.poleW + 2, G.poleH, [0, 5, 5, 0]); g.fill();
  g.restore();
  g.save(); g.fillStyle = '#fff'; g.font = `900 ${Math.round(u * 1.8)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('S', G.magX + G.magW * 0.24, cy + 1); g.fillText('N', G.magX + G.magW * 0.76, cy + 1); g.restore();
  label(g, '자석 (고정)', G.magX + G.magW / 2, cy + G.magH / 2 + 14, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });
  // 진동판(원뿔) — 코일에 붙어 함께 움직임, 테두리는 고정
  const cxL = G.coil0 + G.coilW + yPx;
  g.save();
  const cg = g.createLinearGradient(cxL, 0, G.rimX, 0); cg.addColorStop(0, '#d9dde3'); cg.addColorStop(1, '#f5f6f8');
  g.fillStyle = cg; g.strokeStyle = '#6d7885'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cxL, cy - G.coilH / 2); g.lineTo(G.rimX + yPx * 0.25, cy - G.rimH); g.lineTo(G.rimX + yPx * 0.25, cy + G.rimH); g.lineTo(cxL, cy + G.coilH / 2); g.closePath(); g.fill(); g.stroke();
  g.restore();
  label(g, '진동판', (cxL + G.rimX) / 2 + 6, cy - G.rimH * 0.62, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });
  // 코일 (위·아래 단면)
  const kx = G.coil0 + yPx;
  [-1, 1].forEach(side => {
    const y0 = cy + side * (G.poleH / 2 + u * 0.3) - (side < 0 ? u * 1.1 : 0);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? COL.copper : COL.copperL;
      rr(g, kx + i * G.coilW / 5, y0, G.coilW / 5 - 1, u * 1.1, 2); g.fill();
    }
  });
  g.strokeStyle = '#c7a37a'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(kx, cy - G.coilH / 2); g.lineTo(kx + G.coilW, cy - G.coilH / 2); g.moveTo(kx, cy + G.coilH / 2); g.lineTo(kx + G.coilW, cy + G.coilH / 2); g.stroke();
  label(g, '코일', kx + G.coilW / 2, cy + G.poleH / 2 + u * 2.4, { font: `700 12px ${FONT}`, color: COL.muted, h: 20 });
  // 코일의 극
  if (v.poleView) {
    if (v.cur !== 0) {
      const back = v.cur > 0 ? 'N' : 'S', front = back === 'N' ? 'S' : 'N', r = Math.max(9, u * 0.9);
      poleDot(g, kx - r * 0.2, cy - G.coilH / 2 - r - 4, r, back);
      poleDot(g, kx + G.coilW + r * 0.2, cy - G.coilH / 2 - r - 4, r, front);
    } else label(g, '전류가 없어 극이 생기지 않아요', kx + G.coilW / 2, cy - G.coilH / 2 - 16, { font: `700 12px ${FONT}`, color: '#8a5a12', bg: '#fff4df', border: '#f0c070', h: 22 });
  }
  // 전류 표시
  if (v.cur !== 0) {
    label(g, v.signal ? '소리 신호 전류' : v.cur > 0 ? '전류 ⇨' : '전류 ⇦', kx + G.coilW / 2, cy + G.poleH / 2 + u * 2.4 + 22, { font: `800 12px ${FONT}`, color: '#a35a00', bg: '#fff4df', border: '#f0c070', h: 20 });
  }
  // 움직임 화살표(누르고 있을 때)
  if (!v.signal && v.cur !== 0) {
    const ay = cy - G.rimH - 2;
    arrow(g, (cxL + G.rimX) / 2 - v.cur * 6, ay + 22, (cxL + G.rimX) / 2 + v.cur * 26, ay + 22, COL.force, 4);
  }
  label(g, v.signal ? `화면은 100배 느리게 보여 줘요` : '단면 그림 (옆에서 자른 모습)', 12, 16, { align: 'left', font: `700 12px ${FONT}`, color: COL.muted, h: 22 });
}

/* 장치 카드 작은 그림 (SVG 문자열) */
export const DEVICE_SVG = {
  fan: '<svg viewBox="0 0 40 40"><circle cx="20" cy="16" r="12" fill="#e8f1fb" stroke="#5b7fa8" stroke-width="2"/><g fill="#6aa0d8"><ellipse cx="20" cy="10" rx="3.5" ry="6"/><ellipse cx="14.5" cy="19" rx="3.5" ry="6" transform="rotate(-120 14.5 19)"/><ellipse cx="25.5" cy="19" rx="3.5" ry="6" transform="rotate(120 25.5 19)"/></g><circle cx="20" cy="16" r="2.4" fill="#3b5a80"/><rect x="18.5" y="28" width="3" height="7" fill="#5b7fa8"/><rect x="12" y="34" width="16" height="3" rx="1.5" fill="#5b7fa8"/></svg>',
  washer: '<svg viewBox="0 0 40 40"><rect x="7" y="4" width="26" height="32" rx="3" fill="#f1f4f7" stroke="#6b7684" stroke-width="2"/><circle cx="20" cy="22" r="8.5" fill="#cfe3f5" stroke="#6b7684" stroke-width="2"/><path d="M14 23q3-3 6 0t6 0" stroke="#4a86c5" stroke-width="2" fill="none"/><circle cx="12" cy="9" r="1.6" fill="#6b7684"/><rect x="22" y="7.5" width="8" height="3" rx="1" fill="#9aa6b4"/></svg>',
  speaker: '<svg viewBox="0 0 40 40"><rect x="8" y="4" width="24" height="32" rx="4" fill="#3d434b"/><circle cx="20" cy="25" r="7.5" fill="#6b7684" stroke="#9aa6b4" stroke-width="2"/><circle cx="20" cy="25" r="2.5" fill="#2a2d33"/><circle cx="20" cy="11" r="3.5" fill="#6b7684"/></svg>',
  headphone: '<svg viewBox="0 0 40 40"><path d="M8 24v-4a12 12 0 0 1 24 0v4" stroke="#3d434b" stroke-width="3" fill="none"/><rect x="5" y="22" width="8" height="12" rx="3" fill="#d24f63"/><rect x="27" y="22" width="8" height="12" rx="3" fill="#d24f63"/></svg>',
  maglev: '<svg viewBox="0 0 40 40"><path d="M4 24h26q6 0 7-6l-3-6H10q-6 0-6 6z" fill="#e8f1fb" stroke="#3b5a80" stroke-width="2"/><rect x="9" y="14" width="5" height="4" fill="#6aa0d8"/><rect x="16" y="14" width="5" height="4" fill="#6aa0d8"/><rect x="23" y="14" width="5" height="4" fill="#6aa0d8"/><rect x="3" y="30" width="34" height="4" rx="1" fill="#6b7684"/><path d="M8 27v2M16 27v2M24 27v2M32 27v2" stroke="#4a86c5" stroke-width="1.5"/></svg>',
  drone: '<svg viewBox="0 0 40 40"><rect x="15" y="17" width="10" height="7" rx="2" fill="#3d434b"/><path d="M15 18L8 12M25 18l7-6M15 23l-7 6M25 23l7 6" stroke="#3d434b" stroke-width="2"/><g fill="#9aa6b4"><ellipse cx="8" cy="11" rx="6" ry="1.6"/><ellipse cx="32" cy="11" rx="6" ry="1.6"/><ellipse cx="8" cy="29" rx="6" ry="1.6"/><ellipse cx="32" cy="29" rx="6" ry="1.6"/></g></svg>',
  kettle: '<svg viewBox="0 0 40 40"><path d="M11 14h17l2 18H9z" fill="#f1f4f7" stroke="#6b7684" stroke-width="2"/><path d="M28 17q6 1 5 7l-3 3" stroke="#6b7684" stroke-width="2.5" fill="none"/><path d="M11 16l-5-4" stroke="#6b7684" stroke-width="2.5"/><rect x="8" y="32" width="24" height="4" rx="1.5" fill="#3d434b"/><rect x="16" y="10" width="7" height="4" rx="1" fill="#6b7684"/></svg>',
  led: '<svg viewBox="0 0 40 40"><path d="M20 4a10 10 0 0 0-6 18v4h12v-4A10 10 0 0 0 20 4z" fill="#fff6c2" stroke="#c9a21a" stroke-width="2"/><rect x="14" y="27" width="12" height="3" fill="#9aa6b4"/><rect x="15" y="31" width="10" height="3" fill="#9aa6b4"/><path d="M17 15h6M18 19h4" stroke="#e0b400" stroke-width="2"/></svg>',
};
