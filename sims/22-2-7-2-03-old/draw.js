// 22-2-7-2-03-old 저항의 연결 — 무대 그리기(Canvas 2D, 가상 좌표 900×580)와 물체 위치·누르기 판정
export const VW = 900, VH = 580;
const FONT = '"Pretendard", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
// 무대가 작게 그려질 때(세로 태블릿 등) 글씨가 7~8px로 줄지 않게 살짝 키움(main.js resize에서 정함)
let TXT = 1;
export function setTextBoost(k) { TXT = k; }
const font = (px, w = 700) => `${w} ${(px * TXT).toFixed(1)}px ${FONT}`;

/* ═════════════ ① 해 보기: 위치 ═════════════ */
export const G1 = {
  plus: { x: 174, y: 176 }, minus: { x: 74, y: 176 },
  inN: { x: 300, y: 200 }, outN: { x: 300, y: 440 },
  sw: { x0: 140, x1: 240, y: 440 },
  box: { x: 330, y: 482, w: 540, h: 88 },
};
const PAR_YS = { 2: [140, 290], 3: [110, 220, 330] };
const SER_XS = { 2: [470, 670], 3: [420, 570, 720] };
export function sockets(S) {
  if (S.board === 'one') return [{ x: 570, y: 200 }];
  if (S.board === 'ser') return SER_XS[S.slots].map(x => ({ x, y: 200 }));
  return PAR_YS[S.slots].map(y => ({ x: 570, y }));
}
/** 부품 상자에 누워 있는 전구 자리(남은 개수만큼) */
export function boxBulbs(n) {
  const b = G1.box, out = [];
  for (let i = 0; i < n; i++) out.push({ x: b.x + 150 + i * 120, y: b.y + 52 });
  return out;
}
/** 전류 흐름 점이 지나는 길 (전류 방향: (+)극 → 회로 → (−)극) */
export function paths1(S, M) {
  const P = G1.plus, N = G1.minus;
  const head = [P, { x: P.x, y: 200 }, G1.inN];
  const tail = [G1.outN, { x: N.x, y: 440 }, N];
  if (S.board !== 'par') return [{ id: 'main', pts: [...head, { x: 840, y: 200 }, { x: 840, y: 440 }, ...tail], I: M.I }];
  const ys = PAR_YS[S.slots], yl = ys[ys.length - 1];
  const out = [{ id: 'in', pts: [...head, { x: 380, y: 200 }], I: M.I }];
  ys.forEach((y, k) => out.push({ id: 'b' + k, pts: [{ x: 380, y: 200 }, { x: 380, y }, { x: 760, y }, { x: 760, y: yl }], I: M.bulbs[k].A }));
  out.push({ id: 'out', pts: [{ x: 760, y: yl }, { x: 760, y: 440 }, ...tail], I: M.I });
  return out;
}

/* ═════════════ 공통 그리기 도우미 ═════════════ */
function rrect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function poly(c, pts) { c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y); }
function tag(c, x, y, txt, { bg = 'rgba(255,255,255,.95)', fg = '#1d2433', stroke = '#c9d2dc', px = 15, pad = 7 } = {}) {
  c.font = font(px); const w = c.measureText(txt).width + pad * 2, h = px + 10;
  rrect(c, x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = bg; c.fill(); c.strokeStyle = stroke; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 1);
}
function glow(c, x, y, r, rgb, a, low) {
  if (a <= 0.01) return;
  if (low) { c.fillStyle = `rgba(${rgb},${a * 0.45})`; c.beginPath(); c.arc(x, y, r * 0.75, 0, 7); c.fill(); return; }
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.45, `rgba(${rgb},${a * 0.45})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}

/** 꼬마전구(서 있는 모양). b = 밝기 0~1, lying = 상자 속에 누운 것 */
export function drawBulb(c, x, y, b, { lying = false, low = false, scale = 1, lift = false } = {}) {
  c.save(); c.translate(x, y); if (lying) c.rotate(-Math.PI / 2); c.scale(scale, scale);
  if (lift) { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 14; c.shadowOffsetY = 8; }
  // 나사(금속)
  c.fillStyle = '#b8bec6'; rrect(c, -9, -4, 18, 13, 3); c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = '#8a929c'; c.lineWidth = 1.4;
  for (const yy of [-1, 3, 7]) { c.beginPath(); c.moveTo(-9, yy); c.lineTo(9, yy); c.stroke(); }
  c.fillStyle = '#4b4f55'; c.beginPath(); c.arc(0, 10, 3.5, 0, 7); c.fill();
  // 유리알
  const on = b > 0.001, k = Math.sqrt(Math.max(0, b));
  c.beginPath(); c.arc(0, -20, 18, 0, 7);
  c.fillStyle = on ? `rgba(255,${236 - 20 * (1 - k)},${150 + 60 * (1 - k)},${0.55 + 0.4 * k})` : 'rgba(225,238,248,.75)';
  c.fill(); c.strokeStyle = on ? '#d9a520' : '#9fb3c4'; c.lineWidth = 1.6; c.stroke();
  if (!low) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-7, -27, 4, 7, -0.5, 0, 7); c.fill(); }
  // 필라멘트
  c.strokeStyle = on ? `rgb(255,${140 + 100 * k},40)` : '#6f7782'; c.lineWidth = on ? 2.2 : 1.5;
  c.beginPath(); c.moveTo(-5, -4); c.lineTo(-5, -18); c.lineTo(-3, -22); c.lineTo(-1, -18); c.lineTo(1, -22); c.lineTo(3, -18); c.lineTo(5, -22); c.lineTo(5, -4); c.stroke();
  c.restore();
}

/** 전구 끼우개(갈색 나사 받침) */
function drawSocket(c, x, y, empty) {
  c.fillStyle = 'rgba(0,0,0,.12)'; rrect(c, x - 26, y - 6, 54, 30, 8); c.fill();
  c.fillStyle = '#8b5a2b'; rrect(c, x - 28, y - 10, 56, 28, 8); c.fill();
  c.fillStyle = '#a8703a'; rrect(c, x - 28, y - 10, 56, 10, 6); c.fill();
  for (const sx of [-21, 21]) { c.fillStyle = '#d7d9dc'; c.beginPath(); c.arc(x + sx, y + 6, 5, 0, 7); c.fill(); c.strokeStyle = '#7c8189'; c.lineWidth = 1; c.stroke(); }
  c.fillStyle = '#5d3a17'; c.beginPath(); c.arc(x, y + 2, 9, 0, 7); c.fill();
  if (empty) {
    c.setLineDash([5, 4]); c.strokeStyle = '#8f9aa6'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 18, 20, 0, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#6b7684'; c.font = font(13); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('빈 자리', x, y - 18);
  }
}

function drawWire(c, pts, color = '#2f9a4e', w = 6) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  poly(c, pts); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = w + 3; c.stroke();
  poly(c, pts); c.strokeStyle = color; c.lineWidth = w; c.stroke();
  poly(c, pts); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.6; c.stroke();
}

/** 길 위의 점 (phase: 진행 거리 px) */
function drawDots(c, pts, phase, gap, skip) {
  const segs = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push([pts[i - 1], pts[i], L, d]); L += d; }
  if (L < 1) return;
  c.fillStyle = '#ffd43b'; c.strokeStyle = 'rgba(120,80,0,.55)'; c.lineWidth = 1;
  for (let s = ((phase % gap) + gap) % gap; s < L; s += gap) {
    const sg = segs.find(q => s >= q[2] && s <= q[2] + q[3]); if (!sg || sg[3] === 0) continue;
    const k = (s - sg[2]) / sg[3], x = sg[0].x + (sg[1].x - sg[0].x) * k, y = sg[0].y + (sg[1].y - sg[0].y) * k;
    if (skip && skip(x, y)) continue;
    c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); c.stroke();
  }
}

/* ═════════════ ① 해 보기: 그리기 ═════════════ */
export function drawTab1(c, S, M, V) {
  // 책상
  const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#e9ddc8'); g.addColorStop(1, '#dccbaf');
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  if (!V.low) { c.strokeStyle = 'rgba(150,110,60,.08)'; c.lineWidth = 2; for (let y = 18; y < VH; y += 34) { c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(300, y + 6, 600, y - 6, VW, y + 3); c.stroke(); } }
  // 회로판
  c.fillStyle = 'rgba(255,255,255,.55)'; rrect(c, 280, 52, 600, 420, 18); c.fill();
  c.strokeStyle = 'rgba(120,100,70,.25)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#7a6a52'; c.font = font(15); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(S.board === 'one' ? '회로판: 전구 1개 회로' : S.board === 'ser' ? `회로판: 직렬연결 (끼우개 ${S.slots}개)` : `회로판: 병렬연결 (끼우개 ${S.slots}개)`, 298, 78);

  if (!S.bulbs.some(Boolean) && !V.drag && !V.fly) { c.fillStyle = '#9a8a70'; c.font = font(14, 600); c.textAlign = 'center'; c.fillText('빈 끼우개를 누르거나, 아래 상자의 전구를 끌어 끼워요', 580, 455); }
  // 전선
  const P = paths1(S, M), socks = sockets(S);
  for (const p of P) drawWire(c, p.pts);
  // 스위치 아래 전선 끊김(열림) 표시는 스위치 그림이 덮음
  drawPower(c, M, V);
  drawSwitch(c, V.swAng, V.low);

  // 끼우개 + 전구
  socks.forEach((s, i) => {
    const has = S.bulbs[i] && V.drag?.from !== i;
    drawSocket(c, s.x, s.y, !has);
    if (has) {
      const b = M.bulbs[i].b;
      if (b > 0) glow(c, s.x, s.y - 20, 34 + 62 * Math.sqrt(b), '255,214,80', 0.35 + 0.55 * Math.sqrt(b), V.low);
      drawBulb(c, s.x, s.y, b, { low: V.low });
    }
  });
  // 전류 점
  if (S.flow) {
    const skip = (x, y) => (!S.sw && y === G1.sw.y && x > G1.sw.x0 - 4 && x < G1.sw.x1 + 4) || socks.some(s => Math.abs(x - s.x) < 20 && Math.abs(y - s.y) < 14);
    for (const p of P) drawDots(c, p.pts, V.phase[p.id] || 0, V.low ? 44 : 24, skip);
  }
  // 전압·전류 꼬리표
  if (S.meter) socks.forEach((s, i) => {
    if (!S.bulbs[i]) return;
    const m = M.bulbs[i];
    tag(c, s.x, s.y + 40, `${m.V.toFixed(1)} V · ${m.A.toFixed(2)} A`, { bg: m.A > 0 ? '#fff8db' : '#f1f3f6', stroke: m.A > 0 ? '#e5b93c' : '#c9d2dc', px: 14 });
  });
  // 부품 상자
  const b = G1.box;
  c.fillStyle = 'rgba(90,60,30,.18)'; rrect(c, b.x + 4, b.y + 6, b.w, b.h, 14); c.fill();
  c.fillStyle = '#c99a62'; rrect(c, b.x, b.y, b.w, b.h, 14); c.fill();
  c.fillStyle = '#e8cda4'; rrect(c, b.x + 8, b.y + 8, b.w - 16, b.h - 16, 10); c.fill();
  c.fillStyle = '#6d4a22'; c.font = font(15); c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText('부품 상자', b.x + 20, b.y + 30); c.font = font(13, 600); c.fillText('전구를 끌어', b.x + 20, b.y + 52); c.fillText('끼우개에 놓기', b.x + 20, b.y + 68);
  const nBox = 3 - S.bulbs.filter(Boolean).length - (V.drag && V.drag.from === 'box' ? 1 : 0) - (V.fly ? 1 : 0);
  boxBulbs(Math.max(0, nBox)).forEach(p => drawBulb(c, p.x + 12, p.y, 0, { lying: true, low: V.low }));
  // 끌고 있는 전구
  if (V.drag) {
    const d = V.drag;
    if (d.near) { c.strokeStyle = '#f0a020'; c.lineWidth = 3; c.setLineDash([6, 4]); c.beginPath(); c.arc(d.near.x, d.near.y - 18, 28, 0, 7); c.stroke(); c.setLineDash([]); }
    drawBulb(c, d.x, d.y + 14, 0, { low: V.low, scale: 1.1, lift: true });
  }
  // 날아가는 전구
  if (V.fly) drawBulb(c, V.fly.x, V.fly.y, 0, { low: V.low, scale: 1.05, lift: true });
}

function drawPower(c, M, V) {
  // 상자
  c.fillStyle = 'rgba(0,0,0,.2)'; rrect(c, 28, 30, 200, 150, 14); c.fill();
  const g = c.createLinearGradient(0, 24, 0, 170); g.addColorStop(0, '#3a414b'); g.addColorStop(1, '#22272e');
  c.fillStyle = g; rrect(c, 22, 22, 204, 150, 14); c.fill();
  c.fillStyle = '#cdd3da'; c.font = font(13); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('직류 전원 장치', 34, 38);
  // 표시창
  c.fillStyle = '#0d1a12'; rrect(c, 32, 50, 128, 82, 8); c.fill();
  c.strokeStyle = '#59616b'; c.lineWidth = 1.5; c.stroke();
  c.font = font(12, 600); c.fillStyle = '#7fbf8f'; c.fillText('전압', 40, 64); c.fillText('전류', 40, 104);
  c.font = `700 24px ui-monospace, "DejaVu Sans Mono", monospace`; c.textAlign = 'right';
  c.fillStyle = '#7dff9b'; c.fillText(M.V.toFixed(1), 128, 78);
  c.fillStyle = M.I > 0 ? '#7dff9b' : '#4fae6a'; c.fillText(M.I.toFixed(2), 128, 118);
  c.font = font(15); c.fillStyle = '#7dff9b'; c.textAlign = 'left'; c.fillText('V', 133, 79); c.fillText('A', 133, 119);
  // 손잡이(그림만)
  for (const [y, l] of [[72, '전압'], [118, '전류']]) {
    c.fillStyle = '#11151a'; c.beginPath(); c.arc(194, y - 6, 15, 0, 7); c.fill();
    c.fillStyle = '#5c6570'; c.beginPath(); c.arc(194, y - 6, 11, 0, 7); c.fill();
    c.strokeStyle = '#e6e9ed'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(194, y - 6); c.lineTo(194 + 7, y - 13); c.stroke();
    c.fillStyle = '#aab3bd'; c.font = font(11.5, 600); c.textAlign = 'center'; c.fillText(l, 194, y + 17);
  }
  // 단자
  for (const [p, col, lab] of [[G1.plus, '#d63a2f', '+'], [G1.minus, '#1b1e22', '−']]) {
    c.fillStyle = '#9aa3ad'; c.beginPath(); c.arc(p.x, p.y - 4, 12, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y - 4, 9, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = font(15, 800); c.textAlign = 'center'; c.fillText(lab, p.x, p.y - 3);
    c.fillStyle = col === '#1b1e22' ? '#3a414b' : '#c62f24'; c.font = font(13); c.fillText(lab === '+' ? '(+)극' : '(−)극', p.x + (lab === '+' ? 34 : -32), p.y + 4);
  }
}

function drawSwitch(c, ang, low) {
  const s = G1.sw, y = s.y;
  // 나무 받침
  c.fillStyle = 'rgba(0,0,0,.15)'; rrect(c, s.x0 - 18, y - 20, s.x1 - s.x0 + 40, 44, 8); c.fill();
  c.fillStyle = '#b98a55'; rrect(c, s.x0 - 22, y - 24, s.x1 - s.x0 + 44, 44, 8); c.fill();
  c.fillStyle = '#d2a774'; rrect(c, s.x0 - 22, y - 24, s.x1 - s.x0 + 44, 12, 6); c.fill();
  // 집게(접점)
  for (const x of [s.x0, s.x1]) { c.fillStyle = '#c8ccd2'; rrect(c, x - 7, y - 9, 14, 18, 3); c.fill(); c.strokeStyle = '#7c8189'; c.lineWidth = 1; c.stroke(); }
  // 칼날 (왼쪽 축에서 회전)
  c.save(); c.translate(s.x0, y); c.rotate(-ang);
  c.fillStyle = '#d9dde2'; rrect(c, -4, -5, s.x1 - s.x0 + 6, 10, 4); c.fill(); c.strokeStyle = '#6f757d'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#1f2328'; rrect(c, s.x1 - s.x0 - 2, -9, 30, 18, 7); c.fill();   // 손잡이
  c.restore();
  c.fillStyle = '#7a1f1f'; c.beginPath(); c.arc(s.x0, y, 5, 0, 7); c.fill();
  c.fillStyle = '#5b3d1c'; c.font = font(14); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(ang < 0.1 ? '스위치: 닫힘' : '스위치: 열림', (s.x0 + s.x1) / 2, y + 38);
}
/** 스위치 손잡이 끝 위치(힌트용) */
export function switchPoint(ang) { const s = G1.sw, L = s.x1 - s.x0 + 12; return { x: s.x0 + Math.cos(ang) * L, y: s.y - Math.sin(ang) * L }; }

/** ① 누르기 판정 */
export function hit1(S, x, y, swAng) {
  const socks = sockets(S);
  for (let i = 0; i < socks.length; i++) { const s = socks[i]; if (Math.hypot(x - s.x, y - (s.y - 12)) < 34) return { type: S.bulbs[i] ? 'bulb' : 'socket', i }; }
  const s = G1.sw;
  if (x > s.x0 - 26 && x < s.x1 + 40 && y > s.y - 70 && y < s.y + 30) return { type: 'switch' };
  const b = G1.box;
  if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return { type: 'box' };
  return null;
}

/* ═════════════ ② 장식용 전구 ═════════════ */
export const TREE = [
  { x: 300, y: 150, c: 'Y' }, { x: 344, y: 208, c: 'R' }, { x: 252, y: 262, c: 'Y' },
  { x: 356, y: 318, c: 'R' }, { x: 232, y: 392, c: 'Y' }, { x: 378, y: 424, c: 'R' },
];
const COL = { Y: { rgb: '255,210,60', fill: '#ffd84a', dark: '#b28a12' }, R: { rgb: '255,80,70', fill: '#ff5a4e', dark: '#a52a22' } };
export function hit2(x, y) { for (let i = 0; i < TREE.length; i++) if (Math.hypot(x - TREE[i].x, y - TREE[i].y) < 26) return i; return -1; }

export function drawTab2(c, D, L, V) {
  const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#0e1b3a'); g.addColorStop(1, '#22325c');
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  // 별
  for (let i = 0; i < 40; i++) {
    const x = (i * 137.5) % VW, y = (i * 61.3) % 230, a = V.low ? 0.6 : 0.35 + 0.35 * Math.sin(V.t * 1.5 + i);
    c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x, y, 2, 2);
  }
  // 바닥
  c.fillStyle = '#1b2a3e'; c.fillRect(0, 495, VW, VH - 495);
  c.fillStyle = '#e8eef7'; c.globalAlpha = 0.08; c.fillRect(0, 495, VW, 4); c.globalAlpha = 1;
  // 트리
  c.fillStyle = '#6b4423'; c.fillRect(284, 446, 32, 54);
  for (const [top, base, w, col] of [[230, 455, 140, '#1f6b3a'], [140, 330, 112, '#24803f'], [66, 222, 82, '#2b9447']]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(300, top); c.lineTo(300 - w, base); c.lineTo(300 + w, base); c.closePath(); c.fill();
  }
  c.fillStyle = '#ffd84a'; c.beginPath();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 16, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(300 + r * Math.cos(a), 60 + r * Math.sin(a)); }
  c.closePath(); c.fill();
  // 전선(장식 줄)
  c.strokeStyle = '#173d23'; c.lineWidth = 3; c.beginPath(); c.moveTo(130, 500);
  c.quadraticCurveTo(150, 300, TREE[0].x, TREE[0].y);
  for (let i = 1; i < TREE.length; i++) { const a = TREE[i - 1], b = TREE[i]; c.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 22, b.x, b.y); }
  c.stroke();
  c.fillStyle = '#e6e9ed'; rrect(c, 116, 494, 28, 16, 4); c.fill(); c.fillStyle = '#556'; c.font = font(13); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('전원', 130, 524);
  // 전구
  TREE.forEach((p, i) => {
    const on = L.lit[i], br = D.broken[i] && !D.challenge, col = COL[p.c];
    if (on) glow(c, p.x, p.y, 46, col.rgb, 0.75, V.low);
    c.fillStyle = '#3b4148'; rrect(c, p.x - 6, p.y - 22, 12, 9, 2); c.fill();
    c.beginPath(); c.ellipse(p.x, p.y, 12, 15, 0, 0, 7);
    c.fillStyle = on ? col.fill : br ? '#5b6068' : col.dark; c.globalAlpha = on ? 1 : 0.75; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = on ? '#fff6c8' : 'rgba(255,255,255,.35)'; c.lineWidth = 1.4; c.stroke();
    if (br) { c.strokeStyle = '#ff8c8c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(p.x - 7, p.y - 7); c.lineTo(p.x + 7, p.y + 7); c.moveTo(p.x + 7, p.y - 7); c.lineTo(p.x - 7, p.y + 7); c.stroke(); }
  });
  // 위쪽 안내
  const head = D.challenge ? `번갈아 켜기 도전 · 두 무리를 ${D.groupMode === 'ser' ? '직렬' : '병렬'}로 연결` : (D.mode === 'ser' ? '직렬 줄: 전구 6개가 한 줄로 이어짐' : '병렬 줄: 전구 6개가 여러 줄에 1개씩');
  tag(c, 690, 42, head, { bg: 'rgba(255,255,255,.95)', px: 16, pad: 10 });
  tag(c, 690, 84, `켜진 전구 ${L.litCount}개 · 고장 난 전구 ${D.challenge ? 0 : L.broken}개`, { bg: '#1d2b48', fg: '#ffe9a8', stroke: '#51658f', px: 15, pad: 10 });
  if (L.alt) tag(c, 300, 22 + 6, '✨ 번갈아 켜져요!', { bg: '#fff3c4', stroke: '#f0b429', px: 16, pad: 10 });
  drawDiagram(c, D, L);
}

/** 작은 회로도 창 */
function drawDiagram(c, D, L) {
  const X = 480, Y = 118, W = 405, H = 440;
  c.fillStyle = 'rgba(250,252,255,.96)'; rrect(c, X, Y, W, H, 14); c.fill();
  c.strokeStyle = '#9fb2cc'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#2a3b55'; c.font = font(15); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('전선 연결 모습', X + 14, Y + 20);
  const xl = X + 60, xr = X + W - 26, yb = Y + H - 34;
  const wire = pts => { c.strokeStyle = '#2f9a4e'; c.lineWidth = 3; c.lineJoin = 'round'; poly(c, pts); c.stroke(); };
  const bulb = (x, y, i) => {
    const on = L.lit[i], br = D.broken[i] && !D.challenge, col = COL[TREE[i].c];
    c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = on ? col.fill : br ? '#c9ced6' : '#fff'; c.fill();
    c.strokeStyle = TREE[i].c === 'Y' ? '#b28a12' : '#a52a22'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#333'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7); c.moveTo(x + 7, y - 7); c.lineTo(x - 7, y + 7); c.stroke();
    if (br) { c.fillStyle = '#c0392b'; c.font = font(12, 800); c.textAlign = 'center'; c.fillText('고장', x, y - 19); }
  };
  const battery = (x, y) => {   // 세로 전원 기호 (긴 선 = (+)극, 위쪽)
    c.fillStyle = 'rgba(250,252,255,1)'; c.fillRect(x - 16, y - 10, 32, 20);
    c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 15, y - 5); c.lineTo(x + 15, y - 5); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.moveTo(x - 8, y + 5); c.lineTo(x + 8, y + 5); c.stroke();
    c.fillStyle = '#555'; c.font = font(12, 700); c.textAlign = 'right'; c.fillText('전원', x - 18, y + 1);
  };
  const sw = (x1, y, closed, label, horiz = true) => {   // 가로 스위치 x1~x1+34
    c.fillStyle = 'rgba(250,252,255,1)'; c.fillRect(x1, y - 14, 36, 20);
    c.fillStyle = '#222'; c.beginPath(); c.arc(x1 + 2, y, 3, 0, 7); c.arc(x1 + 32, y, 3, 0, 7); c.fill();
    c.strokeStyle = closed ? '#1a8f5a' : '#c0392b'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x1 + 2, y);
    closed ? c.lineTo(x1 + 32, y) : c.lineTo(x1 + 28, y - 14); c.stroke();
    if (label) { c.fillStyle = closed ? '#1a8f5a' : '#c0392b'; c.font = font(12.5, 800); c.textAlign = 'center'; c.fillText(label, x1 + 17, y + 18); }
  };
  if (!D.challenge) {
    if (D.mode === 'ser') {
      const yt = Y + 140;
      wire([{ x: xl, y: yt }, { x: xr, y: yt }, { x: xr, y: yb }, { x: xl, y: yb }, { x: xl, y: yt }]);
      battery(xl, (yt + yb) / 2);
      for (let i = 0; i < 6; i++) bulb(xl + 40 + i * ((xr - xl - 60) / 5), yt, i);
      sw((xl + xr) / 2 - 17, yb, true, '스위치');
      c.fillStyle = '#41536b'; c.font = font(13.5, 600); c.textAlign = 'center';
      c.fillText('전류가 흐르는 길이 하나뿐이에요', (xl + xr) / 2, yt - 34);
    } else {
      const y0 = Y + 62, dy = 44, yl = y0 + dy * 5;
      wire([{ x: xl, y: y0 }, { x: xl, y: yb }, { x: xr, y: yb }, { x: xr, y: y0 }]);
      for (let i = 0; i < 6; i++) { const y = y0 + i * dy; wire([{ x: xl, y }, { x: xr, y }]); bulb((xl + xr) / 2 + (i % 2 ? 26 : -26), y, i); }
      battery(xl, (yl + yb) / 2 + 4);
      sw((xl + xr) / 2 - 17, yb, true, '스위치');
    }
    return;
  }
  // 도전: 무리 안 전구 3개는 병렬 (가로 가지 3개)
  const block = (x0, y, grp, idxs) => {   // 너비 100, 가지 간격 26
    const ys = [y - 26, y, y + 26], x1 = x0 + 100;
    wire([{ x: x0, y: ys[0] }, { x: x0, y: ys[2] }]); wire([{ x: x1, y: ys[0] }, { x: x1, y: ys[2] }]);
    ys.forEach((yy, k) => { wire([{ x: x0, y: yy }, { x: x1, y: yy }]); });
    ys.forEach((yy, k) => bulb(x0 + 50, yy, idxs[k]));
    c.fillStyle = grp === 'Y' ? '#9a7400' : '#a52a22'; c.font = font(13, 800); c.textAlign = 'center'; c.fillText(grp === 'Y' ? '노랑 무리' : '빨강 무리', x0 + 50, ys[0] - 24);
  };
  const YI = [0, 2, 4], RI = [1, 3, 5];
  if (D.groupMode === 'ser') {
    const yt = Y + 150;
    wire([{ x: xl, y: yt }, { x: xr, y: yt }, { x: xr, y: yb }, { x: xl, y: yb }, { x: xl, y: yt }]);
    battery(xl, (yt + yb) / 2 + 30);
    sw(xl + 14, yt, D.swY, 'S노랑'); block(xl + 58, yt, 'Y', YI);
    sw(xl + 170, yt, D.swR, 'S빨강'); block(xl + 214, yt, 'R', RI);
    c.fillStyle = '#41536b'; c.font = font(13.5, 600); c.textAlign = 'center';
    c.fillText('두 무리가 한 줄로 이어져 있어요', (xl + xr) / 2, yb - 22);
  } else {
    const ya = Y + 118, yr = Y + 268;
    wire([{ x: xl, y: ya }, { x: xl, y: yb }, { x: xr, y: yb }, { x: xr, y: ya }]);
    wire([{ x: xl, y: ya }, { x: xr, y: ya }]); wire([{ x: xl, y: yr }, { x: xr, y: yr }]);
    battery(xl, (yr + yb) / 2);
    sw(xl + 30, ya, D.swY, 'S노랑'); block(xl + 120, ya, 'Y', YI);
    sw(xl + 30, yr, D.swR, 'S빨강'); block(xl + 120, yr, 'R', RI);
    c.fillStyle = '#41536b'; c.font = font(13.5, 600); c.textAlign = 'center';
    c.fillText('두 무리가 각각 전원에 이어져 있어요', (xl + xr) / 2, yb - 22);
  }
}

/* ═════════════ ③ 우리 집 전기 ═════════════ */
export const HOLES = [400, 510, 620, 730].map(x => ({ x, y: 492 }));
export const DEV_Y = 330;
export const TAP = { x: 340, y: 474, w: 450, h: 38 };
export const BAR = { x: 330, y: 50, w: 530, h: 30, max: 20 };
export function hit3(x, y) {
  for (let i = 0; i < HOLES.length; i++) { const h = HOLES[i]; if (Math.abs(x - h.x) < 52 && y > DEV_Y - 70 && y < DEV_Y + 62) return { type: 'dev', i }; }
  for (let i = 0; i < HOLES.length; i++) { const h = HOLES[i]; if (Math.abs(x - h.x) < 40 && Math.abs(y - h.y) < 30) return { type: 'hole', i }; }
  return null;
}
export function overTap(x, y) { return x > TAP.x - 40 && x < TAP.x + TAP.w + 40 && y > 220 && y < VH; }

export function drawTab3(c, H, L, V, DEVS) {
  // 벽·바닥
  const g = c.createLinearGradient(0, 0, 0, 470); g.addColorStop(0, '#f6efe3'); g.addColorStop(1, '#ece1cf');
  c.fillStyle = g; c.fillRect(0, 0, VW, 470);
  c.fillStyle = '#b08457'; c.fillRect(0, 470, VW, VH - 470);
  if (!V.low) { c.strokeStyle = 'rgba(80,50,20,.18)'; c.lineWidth = 2; for (let x = 0; x < VW; x += 90) { c.beginPath(); c.moveTo(x, 470); c.lineTo(x - 40, VH); c.stroke(); } }
  c.fillStyle = '#d9cdb8'; c.fillRect(0, 462, VW, 10);
  // 벽 단면(왼쪽)
  c.fillStyle = '#cdbfa8'; c.fillRect(0, 0, 54, 470);
  c.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 10; y < 470; y += 26) c.fillRect(0, y, 54, 2);
  // 벽 속 배선
  c.strokeStyle = '#5a6270'; c.lineWidth = 4; c.beginPath(); c.moveTo(26, 0); c.lineTo(26, 250); c.stroke();
  c.fillStyle = '#5a6270'; c.font = font(12.5, 600); c.save(); c.translate(16, 120); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText('벽 속 전기 배선', 0, 0); c.restore();
  // 콘센트
  c.fillStyle = '#fbfbfb'; rrect(c, 36, 222, 44, 56, 8); c.fill(); c.strokeStyle = '#b7bec6'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#333'; c.beginPath(); c.arc(52, 250, 3.5, 0, 7); c.arc(64, 250, 3.5, 0, 7); c.fill();
  tag(c, 58, 200, '220 V', { bg: '#e8f0ff', stroke: '#7aa0e0', px: 15 });
  // 콘센트 → 퓨즈 → 멀티탭 전선
  const hot = L.tapA > 16 ? 2 : L.tapA >= 12 ? 1 : 0;
  const cordCol = hot === 2 ? '#e0402a' : hot === 1 ? '#e08a2a' : '#f1f1f1';
  const cord = [{ x: 80, y: 250 }, { x: 120, y: 250 }];
  drawWire(c, cord, '#f1f1f1', 7);
  const cord2 = [{ x: 236, y: 250 }, { x: 290, y: 250 }, { x: 290, y: 493 }, { x: TAP.x, y: 493 }];
  if (hot && !V.low) { poly(c, cord2); c.strokeStyle = hot === 2 ? 'rgba(255,60,30,.35)' : 'rgba(255,150,40,.25)'; c.lineWidth = 18; c.stroke(); }
  drawWire(c, cord2, cordCol, 7);
  // 퓨즈
  c.fillStyle = 'rgba(200,230,255,.55)'; rrect(c, 128, 236, 100, 28, 12); c.fill(); c.strokeStyle = '#86a9c9'; c.lineWidth = 1.5; c.stroke();
  for (const x of [120, 222]) { c.fillStyle = '#c9ced4'; rrect(c, x, 234, 16, 32, 4); c.fill(); c.strokeStyle = '#7c8189'; c.lineWidth = 1; c.stroke(); }
  c.strokeStyle = H.fuseOk ? '#6f757d' : '#555'; c.lineWidth = 2;
  if (H.fuseOk) { c.beginPath(); c.moveTo(136, 250); c.bezierCurveTo(160, 242, 196, 258, 222, 250); c.stroke(); }
  else {
    c.beginPath(); c.moveTo(136, 250); c.lineTo(166, 248); c.moveTo(192, 252); c.lineTo(222, 250); c.stroke();
    c.fillStyle = '#3b3b3b'; c.beginPath(); c.arc(168, 248, 3.5, 0, 7); c.arc(190, 252, 3.5, 0, 7); c.fill();
    c.fillStyle = 'rgba(60,60,60,.25)'; rrect(c, 150, 240, 56, 20, 8); c.fill();
  }
  tag(c, 178, 214, '퓨즈 16 A', { bg: H.fuseOk ? '#fff' : '#ffe3e0', stroke: H.fuseOk ? '#c9d2dc' : '#e0402a', fg: H.fuseOk ? '#1d2433' : '#b0281a', px: 14 });
  if (!H.fuseOk) tag(c, 178, 290, '퓨즈가 끊어졌어요!', { bg: '#e0402a', fg: '#fff', stroke: '#e0402a', px: 14 });
  // 멀티탭
  c.fillStyle = 'rgba(0,0,0,.18)'; rrect(c, TAP.x + 4, TAP.y + 6, TAP.w, TAP.h, 10); c.fill();
  c.fillStyle = '#fafafa'; rrect(c, TAP.x, TAP.y, TAP.w, TAP.h, 10); c.fill(); c.strokeStyle = '#aab2bb'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#55606c'; c.font = font(12.5, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('멀티탭', TAP.x + 8, TAP.y + 19);
  HOLES.forEach((h, i) => {
    c.fillStyle = '#e6e9ec'; c.beginPath(); c.arc(h.x, h.y, 13, 0, 7); c.fill(); c.strokeStyle = '#b5bcc4'; c.stroke();
    c.fillStyle = '#333'; c.beginPath(); c.arc(h.x - 4, h.y, 2.2, 0, 7); c.arc(h.x + 4, h.y, 2.2, 0, 7); c.fill();
  });
  // 기구
  HOLES.forEach((h, i) => {
    const id = H.plugged[i];
    if (!id) {
      if (V.dragOver === i) { c.strokeStyle = '#f0a020'; c.lineWidth = 3; c.setLineDash([6, 4]); c.beginPath(); c.arc(h.x, h.y, 22, 0, 7); c.stroke(); c.setLineDash([]); }
      return;
    }
    const dev = DEVS[id], on = !!H.on[id], pw = on && H.fuseOk;
    // 플러그 줄
    c.strokeStyle = '#3d4249'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(h.x, DEV_Y + 44); c.bezierCurveTo(h.x + 22, DEV_Y + 90, h.x - 22, h.y - 50, h.x, h.y - 12); c.stroke();
    c.fillStyle = '#2b2f35'; rrect(c, h.x - 9, h.y - 16, 18, 14, 3); c.fill();
    drawDevice(c, id, h.x, DEV_Y, on, pw, V.t, V.low);
    tag(c, h.x, DEV_Y - 62, dev.name, { px: 13.5, pad: 6, bg: pw ? '#fff8db' : '#fff', stroke: pw ? '#e5b93c' : '#c9d2dc' });
    tag(c, h.x, DEV_Y + 58, on ? (H.fuseOk ? `켜짐 · ${dev.a.toFixed(1)} A` : '켜짐(전기 안 옴)') : '꺼짐', { px: 13, pad: 6, bg: pw ? '#e7f7ec' : '#f1f3f6', stroke: pw ? '#6cc290' : '#c9d2dc', fg: pw ? '#1f6a3c' : '#5b6577' });
  });
  // 연기
  if (L.tapA > 16 && !V.low) for (let i = 0; i < 6; i++) {
    const k = (V.t * 0.7 + i / 6) % 1, x = 290 + Math.sin(i * 2 + V.t) * 10 + k * 14, y = 400 - k * 120;
    c.fillStyle = `rgba(110,110,110,${0.35 * (1 - k)})`; c.beginPath(); c.arc(x, y, 8 + k * 16, 0, 7); c.fill();
  }
  // 전체 전류 막대
  const B = BAR;
  c.fillStyle = 'rgba(255,255,255,.92)'; rrect(c, B.x - 14, B.y - 38, B.w + 28, B.h + 72, 12); c.fill(); c.strokeStyle = '#d0c4b0'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#3b3125'; c.font = font(15); c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText('멀티탭 전체 전류', B.x, B.y - 18);
  c.font = font(17, 800); c.fillStyle = hot === 2 ? '#c0281a' : hot === 1 ? '#a8600a' : '#1f6a3c'; c.textAlign = 'right';
  c.fillText(`${L.tapA.toFixed(1)} A`, B.x + B.w, B.y - 18);
  c.fillStyle = '#e9edf1'; rrect(c, B.x, B.y, B.w, B.h, 8); c.fill();
  const fw = Math.min(1, L.tapA / B.max) * B.w;
  if (fw > 0) { c.fillStyle = hot === 2 ? '#e0402a' : hot === 1 ? '#f2b62c' : '#3fb067'; rrect(c, B.x, B.y, Math.max(10, fw), B.h, 8); c.fill(); }
  const lx = B.x + B.w * 16 / B.max;
  c.strokeStyle = '#d0221a'; c.lineWidth = 3; c.beginPath(); c.moveTo(lx, B.y - 6); c.lineTo(lx, B.y + B.h + 6); c.stroke();
  c.fillStyle = '#d0221a'; c.font = font(12.5, 800); c.textAlign = 'center'; c.fillText('한계 16 A', lx, B.y - 14);
  c.fillStyle = '#6b6152'; c.font = font(12.5, 600);
  for (let a = 0; a <= 20; a += 4) c.fillText(`${a}`, B.x + B.w * a / B.max, B.y + B.h + 14);
  c.textAlign = 'right'; c.fillText('(A)', B.x + B.w + 10, B.y + B.h + 28);
}

function drawDevice(c, id, x, y, on, pw, t, low) {
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(0, 46, 40, 6, 0, 0, 7); c.fill();
  if (id === 'tv') {
    c.fillStyle = '#23262b'; rrect(c, -46, -34, 92, 62, 6); c.fill();
    const g = c.createLinearGradient(-40, -28, 40, 22);
    if (pw) { g.addColorStop(0, '#6ec3ff'); g.addColorStop(1, low ? '#6ec3ff' : `hsl(${(t * 40) % 360},70%,65%)`); } else { g.addColorStop(0, '#3a3f46'); g.addColorStop(1, '#2b2f35'); }
    c.fillStyle = g; rrect(c, -40, -28, 80, 50, 3); c.fill();
    c.fillStyle = '#23262b'; c.fillRect(-6, 28, 12, 10); c.fillRect(-22, 38, 44, 5);
  } else if (id === 'fan') {
    c.strokeStyle = '#9aa3ad'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 40); c.stroke();
    c.fillStyle = '#c9ced4'; c.beginPath(); c.ellipse(0, 42, 22, 5, 0, 0, 7); c.fill();
    c.strokeStyle = '#b5bcc4'; c.lineWidth = 2; c.beginPath(); c.arc(0, -6, 34, 0, 7); c.stroke();
    const a0 = pw ? t * 14 : 0.3;
    c.fillStyle = '#7fb6e6';
    for (let k = 0; k < 3; k++) { const a = a0 + k * 2.094; c.beginPath(); c.ellipse(Math.cos(a) * 16, -6 + Math.sin(a) * 16, 15, 7, a, 0, 7); c.fill(); }
    c.fillStyle = '#3d6a96'; c.beginPath(); c.arc(0, -6, 6, 0, 7); c.fill();
  } else if (id === 'rice') {
    c.fillStyle = '#f2f3f5'; rrect(c, -38, -16, 76, 56, 18); c.fill(); c.strokeStyle = '#b8bec6'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#dfe3e8'; c.beginPath(); c.ellipse(0, -16, 38, 12, 0, Math.PI, 0); c.fill(); c.stroke();
    c.fillStyle = pw ? '#3fb067' : '#9aa3ad'; c.beginPath(); c.arc(22, 16, 4, 0, 7); c.fill();
    if (pw && !low) for (let k = 0; k < 3; k++) { const q = (t * 0.8 + k / 3) % 1; c.fillStyle = `rgba(255,255,255,${0.8 * (1 - q)})`; c.beginPath(); c.arc(-6 + k * 6 + Math.sin(t * 3 + k) * 4, -30 - q * 26, 5 + q * 5, 0, 7); c.fill(); }
  } else if (id === 'micro') {
    c.fillStyle = '#e8eaee'; rrect(c, -50, -28, 100, 64, 6); c.fill(); c.strokeStyle = '#a9b0b8'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = pw ? '#ffd27a' : '#3a3f46'; rrect(c, -42, -20, 64, 48, 4); c.fill();
    if (pw && !low) { c.fillStyle = 'rgba(255,170,40,.5)'; c.beginPath(); c.ellipse(-10, 18 - 0, 18, 4 + 2 * Math.sin(t * 6), 0, 0, 7); c.fill(); }
    c.fillStyle = '#5b6570'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(36, -12 + k * 14, 4, 0, 7); c.fill(); }
  } else if (id === 'dryer') {
    c.fillStyle = '#e45d8a'; rrect(c, -36, -24, 56, 30, 14); c.fill();
    c.fillStyle = '#c94574'; rrect(c, 14, -20, 16, 22, 4); c.fill();
    c.fillStyle = '#d04b79'; rrect(c, -18, 0, 16, 40, 6); c.fill();
    if (pw) { c.strokeStyle = 'rgba(120,170,220,.8)'; c.lineWidth = 2.5; for (let k = 0; k < 3; k++) { const o = (t * 60 + k * 12) % 36; c.beginPath(); c.moveTo(34 + o * 0.3, -16 + k * 8); c.lineTo(46 + o * 0.6, -16 + k * 8); c.stroke(); } }
  } else if (id === 'heater') {
    c.fillStyle = '#c9ced4'; rrect(c, -40, -36, 80, 76, 8); c.fill(); c.strokeStyle = '#8f979f'; c.lineWidth = 1.5; c.stroke();
    for (let k = 0; k < 3; k++) {
      c.fillStyle = pw ? `rgb(255,${90 + (low ? 0 : 30 * Math.sin(t * 4 + k))},40)` : '#7a8088';
      rrect(c, -30, -26 + k * 20, 60, 10, 5); c.fill();
    }
    if (pw) glow(c, 0, -6, 60, '255,120,40', 0.35, low);
  }
  c.restore();
}
