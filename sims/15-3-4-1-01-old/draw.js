// 15-3-4-1-01-old 그림 그리기 — 눈 단면(옆에서 본 오른쪽 눈), 앞에서 본 눈, 보이는 장면
// 단면 좌표는 mm 단위(눈 중심 0,0 · 위가 +y). 빛은 왼쪽에서 들어와 오른쪽 망막으로 간다.

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// 그림 범위 (mm)
export const VB = { x0: -24, x1: 20.5, y0: -15, y1: 15 };

export const G = {
  R: 12,           // 공막 바깥 반지름
  Rin: 11.25,      // 망막 안쪽 면
  corneaC: -5.39,  // 각막 곡면 중심 x
  corneaR: 7.81,   // 각막 곡률 반지름
  irisX: -10.2,    // 홍채 자리
  irisOuter: 6.3,  // 홍채 뿌리(그림)
  lensX: -6.6,     // 수정체 중심 (고정)
  lensH: 4.6,      // 수정체 세로 반지름(이완)
  nerveA: -14,     // 시각 신경이 나가는 각도(°)
};

// 그림에서만 두께 변화를 3배로 키워 보이게 함 (수치판 값은 그대로)
export const lensVis = mm => 3.6 + (mm - 3.6) * 3;
export const lensHalfH = c => G.lensH - 0.35 * c;
export const corneaX = y => G.corneaC - Math.sqrt(G.corneaR ** 2 - y * y);
const polar = (r, deg) => [r * Math.cos(deg * DEG), r * Math.sin(deg * DEG)];

// 구조 8개: 표시 자리(pt)와 이름표 자리(tag)
export const STRUCTS = [
  { key: 'cornea', name: '각막', pt: [-12.75, 2.6], tag: [-18.6, 6.6],
    desc: '눈 앞쪽의 투명한 막. 빛이 가장 먼저 지나가요.' },
  { key: 'iris', name: '홍채', pt: [-10.2, 4.7], tag: [-15.6, 11.4],
    desc: '동공 둘레의 막. 늘어나고 줄어들어 동공의 크기를 바꿔요.' },
  { key: 'pupil', name: '동공', pt: [-10.2, 0], tag: [-19.2, -1.6],
    desc: '홍채 가운데에 있는, 빛이 들어가는 구멍이에요.' },
  { key: 'lens', name: '수정체', pt: [-6.6, -2.3], tag: [-2.2, -13.9],
    desc: '볼록 렌즈 모양의 투명한 구조. 빛을 모아 상이 망막에 맺히게 해요.' },
  { key: 'ciliary', name: '섬모체', pt: [-8.4, -7.8], tag: [-16.2, -11.2],
    desc: '수정체에 연결된 근육. 수축·이완하여 수정체 두께를 바꿔요.' },
  { key: 'vitreous', name: '유리체', pt: [2.2, 3.6], tag: [2.2, 3.6],
    desc: '눈 속을 채운 투명한 물질. 눈의 모양을 유지해요.' },
  { key: 'retina', name: '망막', pt: [8.55, 7.3], tag: [14.6, 11.2],
    desc: '눈의 가장 안쪽 막. 상이 맺히는 곳, 시각 세포가 있어요.' },
  { key: 'nerve', name: '시각 신경', pt: [15.6, -3.6], tag: [16.3, -8.8],
    desc: '망막에서 받아들인 자극을 뇌로 전달해요.' },
];

// 빛의 길 (구조를 지나는 점)
export const PATH = [
  { p: [-23, 1.3] },
  { p: [corneaX(1.3), 1.3], key: 'cornea' },
  { p: [-10.2, 1.1], key: 'pupil' },
  { p: [-6.6, 0.8], key: 'lens' },
  { p: [2.4, 0.3], key: 'vitreous' },
  { p: [11.2, -0.2], key: 'retina' },
  { p: [12.4, -2.6] },
  { p: [19.8, -4.4], key: 'nerve' },
];

export function makeView(W, H) {
  const s = Math.min(W / (VB.x1 - VB.x0), H / (VB.y1 - VB.y0));
  const ox = W / 2 - s * (VB.x0 + VB.x1) / 2;
  const oy = H / 2 + s * (VB.y0 + VB.y1) / 2;
  return { W, H, s, ox, oy, X: x => ox + x * s, Y: y => oy - y * s, inv: (px, py) => [(px - ox) / s, (oy - py) / s] };
}

function arcPts(cx, cy, r, a0, a1, n = 60) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n) * DEG; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}
function poly(ctx, v, pts, close = false) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(v.X(x), v.Y(y)) : ctx.moveTo(v.X(x), v.Y(y))));
  if (close) ctx.closePath();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const FONT = '"Pretendard","Noto Sans KR","Malgun Gothic",system-ui,sans-serif';

// 이름표(꼬리표) 그리기: 글자 상자 + 지시선
export function drawTag(ctx, v, text, tag, pt, o = {}) {
  const fs = o.size || 14;
  ctx.save();
  ctx.font = `700 ${fs}px ${FONT}`;
  const w = ctx.measureText(text).width + 14, h = fs + 10;
  const tx = v.X(tag[0]), ty = v.Y(tag[1]);
  let bx = clamp(tx - w / 2, 2, v.W - w - 2), by = clamp(ty - h / 2, 2, v.H - h - 2);
  if (pt && (pt[0] !== tag[0] || pt[1] !== tag[1])) {
    const px = v.X(pt[0]), py = v.Y(pt[1]);
    const cx = clamp(px, bx, bx + w), cy = clamp(py, by, by + h);
    ctx.strokeStyle = o.line || 'rgba(30,40,60,.75)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = o.line || 'rgba(30,40,60,.85)';
    ctx.beginPath(); ctx.arc(px, py, 3.2, 0, TAU); ctx.fill();
  }
  if (o.glow) { ctx.shadowColor = 'rgba(255,200,40,.95)'; ctx.shadowBlur = 16; }
  roundRect(ctx, bx, by, w, h, 7);
  ctx.fillStyle = o.bg || 'rgba(255,255,255,.95)'; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = o.glow ? 2.5 : 1.3; ctx.strokeStyle = o.glow ? '#f0a400' : (o.border || '#3d4a63'); ctx.stroke();
  ctx.fillStyle = o.color || '#1d2433'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, by + h / 2 + 1);
  ctx.restore();
  return { x: bx, y: by, w, h };
}

// ── 눈 단면 ─────────────────────────────────────────────
// p = { pupilMm, lensMm, c(0~1), hi:{key:true}, quality, tab, bgTop, bgBot, cilArrows }
export function drawEye(ctx, v, p) {
  const s = v.s, hq = p.quality !== 'low';
  const c = clamp(p.c || 0, 0, 1);
  const rp = p.pupilMm / 2;
  const hi = p.hi || {};

  // 유리체 (눈 속)
  ctx.save();
  const vg = ctx.createRadialGradient(v.X(1), v.Y(1), s * 1, v.X(0), v.Y(0), s * G.Rin);
  vg.addColorStop(0, '#f4f8fb'); vg.addColorStop(1, '#dfe9f0');
  ctx.beginPath(); ctx.arc(v.X(0), v.Y(0), s * G.Rin, 0, TAU); ctx.fillStyle = vg; ctx.fill();
  if (hi.vitreous) { ctx.fillStyle = 'rgba(255,214,90,.28)'; ctx.fill(); }

  // 앞방(각막과 홍채 사이)
  poly(ctx, v, arcPts(G.corneaC, 0, G.corneaR, 129.8, 230.2), true);
  ctx.fillStyle = '#eaf6fc'; ctx.fill();

  // 시각 신경
  const [ex, ey] = polar(G.R - 0.4, G.nerveA);
  const ang = G.nerveA * DEG, nx = -Math.sin(ang), ny = Math.cos(ang);
  const w0 = 1.45, endX = 21, endY = ey - 2.0;
  const nerve = [[ex + nx * w0 - 0.6, ey + ny * w0], [endX, endY + w0], [endX, endY - w0], [ex - nx * w0 - 0.6, ey - ny * w0]];
  poly(ctx, v, nerve, true);
  ctx.fillStyle = hi.nerve ? '#ffd76a' : '#f0d49c'; ctx.fill();
  ctx.strokeStyle = '#c4a466'; ctx.lineWidth = 1.2; ctx.stroke();
  if (hq) {
    ctx.strokeStyle = 'rgba(170,130,60,.35)'; ctx.lineWidth = 1;
    for (const k of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.moveTo(v.X(ex + 0.8), v.Y(ey + k)); ctx.quadraticCurveTo(v.X((ex + endX) / 2), v.Y((ey + endY) / 2 + k + 0.3), v.X(endX), v.Y(endY + k)); ctx.stroke(); }
  }

  // 맥락막(얇은 어두운 층) · 망막
  ctx.lineCap = 'butt';
  poly(ctx, v, arcPts(0, 0, 11.62, -122, 122, 90));
  ctx.strokeStyle = '#8c4a42'; ctx.lineWidth = s * 0.26; ctx.stroke();
  poly(ctx, v, arcPts(0, 0, 11.42, -118, 118, 90));
  ctx.strokeStyle = hi.retina ? '#ff9f3a' : '#e8856f'; ctx.lineWidth = s * (hi.retina ? 0.42 : 0.32); ctx.stroke();

  // 공막
  poly(ctx, v, arcPts(0, 0, G.R - 0.12, -150, 150, 110));
  ctx.strokeStyle = '#b9ab9c'; ctx.lineWidth = s * 0.5 + 2; ctx.stroke();
  ctx.strokeStyle = '#fbf8f3'; ctx.lineWidth = s * 0.5; ctx.stroke();

  // 각막
  poly(ctx, v, arcPts(G.corneaC, 0, G.corneaR - 0.2, 129.8, 230.2, 60));
  ctx.strokeStyle = hi.cornea ? '#f0a400' : 'rgba(96,160,205,.85)'; ctx.lineWidth = s * 0.46 + 2; ctx.stroke();
  ctx.strokeStyle = hi.cornea ? '#ffe9a0' : 'rgba(208,236,250,.98)'; ctx.lineWidth = s * 0.46; ctx.stroke();

  // 섬모체(위·아래) + 진대(가는 실)
  const lH = lensHalfH(c), la = lensVis(p.lensMm) / 2;
  for (const sg of [1, -1]) {
    const w1 = polar(11.7, 148), w2 = polar(11.7, 122);
    const apex = [-8.0, 6.35 - 0.75 * c];
    const mid = [-9.3, 6.75 - 0.35 * c];
    const pts = [[w1[0], w1[1] * sg], [mid[0], mid[1] * sg], [apex[0], apex[1] * sg], [-6.9, (7.6 - 0.4 * c) * sg], [w2[0], w2[1] * sg]];
    ctx.beginPath();
    ctx.moveTo(v.X(pts[0][0]), v.Y(pts[0][1]));
    ctx.quadraticCurveTo(v.X(pts[1][0]), v.Y(pts[1][1]), v.X(pts[2][0]), v.Y(pts[2][1]));
    ctx.quadraticCurveTo(v.X(pts[3][0]), v.Y(pts[3][1]), v.X(pts[4][0]), v.Y(pts[4][1]));
    ctx.closePath();
    const r = Math.round(lerp(196, 226, c)), g = Math.round(lerp(140, 62, c)), b = Math.round(lerp(122, 52, c));
    ctx.fillStyle = hi.ciliary ? '#ffc24a' : `rgb(${r},${g},${b})`; ctx.fill();
    ctx.strokeStyle = 'rgba(110,50,40,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    if (hq) { // 근육 결
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1;
      for (let k = 0.25; k < 1; k += 0.25) {
        ctx.beginPath(); ctx.moveTo(v.X(lerp(w1[0], w2[0], k)), v.Y(lerp(w1[1], w2[1], k) * sg));
        ctx.lineTo(v.X(lerp(apex[0], -7.2, k * 0.6)), v.Y(lerp(apex[1] + 0.3, 7.4, k * 0.5) * sg)); ctx.stroke();
      }
    }
    // 진대: 이완 때 팽팽(직선), 수축 때 느슨(휘어짐)
    ctx.strokeStyle = 'rgba(150,128,100,.85)'; ctx.lineWidth = 1.1;
    for (const dx of [-0.75, 0, 0.75]) {
      const sx = apex[0] + dx * 0.6, sy = (apex[1] - 0.05) * sg;
      const tx = G.lensX + dx * la * 0.55, ty = (lH * Math.sqrt(1 - (dx * 0.55) ** 2) - 0.02) * sg;
      const mx = (sx + tx) / 2 + 0.9 * c * (dx >= 0 ? 1 : -1) * 0.6 + 0.5 * c, my = (sy + ty) / 2;
      ctx.beginPath(); ctx.moveTo(v.X(sx), v.Y(sy)); ctx.quadraticCurveTo(v.X(mx), v.Y(my), v.X(tx), v.Y(ty)); ctx.stroke();
    }
  }

  // 수정체 (중심 고정, 두께만 변함)
  ctx.beginPath(); ctx.ellipse(v.X(G.lensX), v.Y(0), la * s, lH * s, 0, 0, TAU);
  const lg = ctx.createRadialGradient(v.X(G.lensX - la * 0.3), v.Y(lH * 0.3), 1, v.X(G.lensX), v.Y(0), lH * s);
  lg.addColorStop(0, 'rgba(255,253,240,.98)'); lg.addColorStop(1, hi.lens ? 'rgba(255,214,90,.95)' : 'rgba(236,214,166,.95)');
  ctx.fillStyle = lg; ctx.fill();
  ctx.strokeStyle = hi.lens ? '#f0a400' : '#b8955a'; ctx.lineWidth = hi.lens ? 3 : 1.6; ctx.stroke();
  if (hq) {
    ctx.beginPath(); ctx.ellipse(v.X(G.lensX - la * 0.35), v.Y(lH * 0.35), la * s * 0.22, lH * s * 0.28, -0.3, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
  }
  if (p.tab === 'focus') { // 중심 기준선
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(60,80,120,.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(v.X(G.lensX), v.Y(lH + 0.5)); ctx.lineTo(v.X(G.lensX), v.Y(-lH - 0.5)); ctx.stroke();
    ctx.setLineDash([]);
  }

  // 홍채 (위·아래 막). 가운데 틈이 동공
  const th = 0.42 + 0.16 * clamp((p.pupilMm - 2) / 6, 0, 1);
  for (const sg of [1, -1]) {
    const y0 = rp, y1 = G.irisOuter + 0.25;
    ctx.beginPath();
    ctx.moveTo(v.X(G.irisX - th * 0.7), v.Y(y1 * sg));
    ctx.lineTo(v.X(G.irisX - th * 0.55), v.Y((y0 + 0.2) * sg));
    ctx.quadraticCurveTo(v.X(G.irisX), v.Y((y0 - 0.25) * sg), v.X(G.irisX + th * 0.55), v.Y((y0 + 0.2) * sg));
    ctx.lineTo(v.X(G.irisX + th * 0.75), v.Y(y1 * sg));
    ctx.closePath();
    const ig = ctx.createLinearGradient(v.X(G.irisX - 0.5), 0, v.X(G.irisX + 0.5), 0);
    ig.addColorStop(0, hi.iris ? '#ffb02e' : '#9a6436'); ig.addColorStop(1, hi.iris ? '#e08a00' : '#5e3519');
    ctx.fillStyle = ig; ctx.fill();
    ctx.strokeStyle = hi.iris ? '#b36b00' : '#3f220f'; ctx.lineWidth = hi.iris ? 2.2 : 1; ctx.stroke();
  }
  if (hi.pupil) {
    ctx.fillStyle = 'rgba(255,200,40,.45)';
    ctx.fillRect(v.X(G.irisX - 0.5), v.Y(rp), s, rp * 2 * s);
  }
  ctx.restore();
}

// 섬모체 수축·이완 화살표 (초점 조절 탭)
export function drawCiliaryArrows(ctx, v, c, t) {
  ctx.save();
  const contracting = c > 0.005;
  const col = contracting ? '#d63a2b' : '#6b7a90';
  for (const sg of [1, -1]) {
    const x = -8.0, yA = (8.6 - 0.4 * c) * sg;
    const dir = contracting ? -sg : sg; // 수축: 안쪽(축 쪽)으로
    const wob = Math.sin(t * 4) * 0.12;
    const y1 = yA + dir * (0.2 + wob), y2 = yA + dir * (1.3 + wob);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(v.X(x - 1.6), v.Y(y1)); ctx.lineTo(v.X(x - 1.6), v.Y(y2)); ctx.stroke();
    const hy = v.Y(y2), hx = v.X(x - 1.6), d = dir > 0 ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(hx, hy + d * 1); ctx.lineTo(hx - 5, hy - d * 7 + d); ctx.lineTo(hx + 5, hy - d * 7 + d); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ② 빛의 양: 평행한 빛 줄기 — 동공을 지나는 것만 들어감
export function drawLightRays(ctx, v, p) {
  const s = v.s, rp = p.pupilMm / 2;
  ctx.save();
  if (p.covered) { // 손으로 가림
    ctx.fillStyle = 'rgba(255,230,140,.25)';
    for (let y = -5.6; y <= 5.61; y += 0.8) ctx.fillRect(v.X(-24), v.Y(y) - 1, (v.X(-19.6) - v.X(-24)), 2);
    drawHand(ctx, v.X(-18.6), v.Y(0), s);
    ctx.restore();
    return;
  }
  const flash = !!p.flash;
  const amt = flash ? 1 : p.bright; // 바깥 빛의 세기(그림)
  const baseA = 0.18 + 0.75 * amt;
  const col = flash ? '255,226,120' : '255,214,90';
  const x0 = flash ? -17.4 : -24;
  const passW = 1.2 + p.pupilMm * 0.32;
  const lensF = G.lensX - lensVis(p.lensMm) / 2, lensB = G.lensX + lensVis(p.lensMm) / 2;
  // 들어간 빛 묶음(옅은 원뿔)
  if (rp > 0.3) {
    ctx.beginPath();
    ctx.moveTo(v.X(G.irisX), v.Y(rp)); ctx.lineTo(v.X(lensB), v.Y(rp * 0.82));
    ctx.lineTo(v.X(G.Rin - 0.1), v.Y(0.12)); ctx.lineTo(v.X(G.Rin - 0.1), v.Y(-0.12));
    ctx.lineTo(v.X(lensB), v.Y(-rp * 0.82)); ctx.lineTo(v.X(G.irisX), v.Y(-rp)); ctx.closePath();
    ctx.fillStyle = `rgba(${col},${0.08 + 0.22 * (p.pupilMm / 8)})`; ctx.fill();
  }
  const rays = [];
  for (let y = -5.6; y <= 5.61; y += 0.8) rays.push(+y.toFixed(2));
  ctx.lineCap = 'round';
  for (const y of rays) {
    const xc = corneaX(clamp(y, -6, 6));
    const pass = Math.abs(y) < rp - 0.05;
    ctx.strokeStyle = `rgba(${col},${baseA})`; ctx.lineWidth = passW;
    ctx.beginPath(); ctx.moveTo(v.X(x0), v.Y(y)); ctx.lineTo(v.X(xc), v.Y(y));
    if (pass) {
      ctx.lineTo(v.X(G.irisX), v.Y(y * 0.97));
      ctx.lineTo(v.X(lensF), v.Y(y * 0.93));
      ctx.lineTo(v.X(lensB), v.Y(y * 0.8));
      ctx.lineTo(v.X(G.Rin - 0.15), v.Y(-y * 0.03));
    } else {
      ctx.lineTo(v.X(G.irisX - 0.35), v.Y(y * 0.99));
    }
    ctx.stroke();
    if (pass && p.quality !== 'low') { // 흐르는 빛 알갱이
      ctx.save();
      ctx.setLineDash([3, 14]); ctx.lineDashOffset = -p.time * 60;
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1.2, passW * 0.6);
      ctx.stroke();
      ctx.restore();
    } else if (!pass) { // 홍채에 막힘
      ctx.fillStyle = `rgba(${col},${baseA * 0.8})`;
      ctx.beginPath(); ctx.arc(v.X(G.irisX - 0.45), v.Y(y), 2.2, 0, TAU); ctx.fill();
    }
  }
  // 망막에 모인 빛
  const glow = ctx.createRadialGradient(v.X(G.Rin - 0.2), v.Y(0), 0, v.X(G.Rin - 0.2), v.Y(0), s * (0.6 + rp * 0.35));
  glow.addColorStop(0, `rgba(255,235,150,${0.35 + 0.6 * p.pupilMm / 8})`); glow.addColorStop(1, 'rgba(255,235,150,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(v.X(G.Rin - 0.2), v.Y(0), s * (0.6 + rp * 0.35), 0, TAU); ctx.fill();
  if (flash) drawFlashlight(ctx, v.X(-20.2), v.Y(0), s);
  ctx.restore();
}

function drawHand(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  const u = s;
  ctx.fillStyle = '#f2c4a0'; ctx.strokeStyle = '#b98663'; ctx.lineWidth = 1.5;
  // 손바닥(옆모습): 세로로 긴 둥근 모양 + 손가락 마디
  roundRect(ctx, -1.1 * u, -7.2 * u, 2.2 * u, 14.4 * u, 1.1 * u); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,110,80,.6)';
  for (const k of [-3.6, -1.2, 1.2, 3.6]) { ctx.beginPath(); ctx.moveTo(-1.1 * u, k * u); ctx.lineTo(0.2 * u, k * u); ctx.stroke(); }
  ctx.fillStyle = '#5b6577'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('손으로 가림', 0, -7.9 * u);
  ctx.restore();
}

function drawFlashlight(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  const u = s;
  // 몸통
  const g = ctx.createLinearGradient(0, -1.3 * u, 0, 1.3 * u);
  g.addColorStop(0, '#6c7a90'); g.addColorStop(0.5, '#9fb0c6'); g.addColorStop(1, '#4b5668');
  ctx.fillStyle = g; roundRect(ctx, -4 * u, -1.0 * u, 3.6 * u, 2.0 * u, 0.4 * u); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-0.5 * u, -1.0 * u); ctx.lineTo(0.9 * u, -1.9 * u); ctx.lineTo(0.9 * u, 1.9 * u); ctx.lineTo(-0.5 * u, 1.0 * u); ctx.closePath(); ctx.fill();
  // 앞에 붙인 종이(빛을 약하게)
  ctx.fillStyle = 'rgba(255,255,250,.95)'; ctx.strokeStyle = '#c8c2b0'; ctx.lineWidth = 1;
  ctx.fillRect(0.9 * u, -2.0 * u, 0.35 * u, 4.0 * u); ctx.strokeRect(0.9 * u, -2.0 * u, 0.35 * u, 4.0 * u);
  ctx.fillStyle = 'rgba(200,220,255,.8)'; ctx.fillRect(0.82 * u, -2.2 * u, 0.5 * u, 0.5 * u); ctx.fillRect(0.82 * u, 1.7 * u, 0.5 * u, 0.5 * u);
  ctx.fillStyle = '#3d4a63'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('종이를 붙인 손전등', -1.4 * u, -2.6 * u);
  ctx.restore();
}

// ③ 물체 그리기 (단면 왼쪽)
export function drawObject(ctx, v, kind, xo, sel) {
  ctx.save();
  const s = v.s;
  if (kind === 'book') {
    const h = 3.2, w = 1.1, x = v.X(xo - w / 2), y = v.Y(h - 1.4);
    ctx.fillStyle = '#2f6fd6'; roundRect(ctx, x, y, w * s, h * s, 2); ctx.fill();
    ctx.fillStyle = '#f6f2e6'; ctx.fillRect(x + w * s * 0.72, y + 2, w * s * 0.2, h * s - 4);
    ctx.fillStyle = '#ffd34d'; ctx.fillRect(x + 2, y + h * s * 0.2, w * s * 0.6, 3);
  } else {
    const xT = v.X(xo), base = v.Y(-2.6);
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(xT - 0.35 * s, v.Y(0.6), 0.7 * s, base - v.Y(0.6));
    ctx.fillStyle = '#3f9a4d';
    for (const [dx, dy, r] of [[0, 2.6, 1.7], [-1.1, 1.4, 1.3], [1.1, 1.4, 1.3]]) { ctx.beginPath(); ctx.arc(v.X(xo + dx), v.Y(dy), r * s, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(v.X(xo - 0.5), v.Y(3.2), 0.6 * s, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ③ 초점: 물체 끝 한 점에서 나온 빛 두 줄 → 각막·수정체에서 꺾여 한 점(P)으로
// 반환: { P, onRetina:[[x,y],[x,y]] }
export function drawFocusRays(ctx, v, p) {
  const s = v.s;
  const O = p.O; // 물체 끝 점
  const la = lensVis(p.lensMm) / 2, lH = lensHalfH(p.c);
  const K = 12;
  const xP = G.Rin - p.diff * K, yP = -0.55;
  const P = [xP, yP];
  const hits = [];
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const yA of [1.95, -1.95]) {
    const A = [corneaX(yA), yA];
    const yB = lerp(yA, yP, 0.12) * 0.98;
    const B = [G.lensX - la * Math.sqrt(Math.max(0, 1 - (yB / lH) ** 2)), yB];
    // B→P 선이 망막(원 Rin)과 만나는 곳
    const dx = P[0] - B[0], dy = P[1] - B[1];
    const a = dx * dx + dy * dy, b = 2 * (B[0] * dx + B[1] * dy), cc = B[0] ** 2 + B[1] ** 2 - G.Rin ** 2;
    const tHit = (-b + Math.sqrt(b * b - 4 * a * cc)) / (2 * a);
    const H = [B[0] + dx * tHit, B[1] + dy * tHit];
    hits.push(H);
    ctx.strokeStyle = 'rgba(255,170,30,.95)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(v.X(O[0]), v.Y(O[1])); ctx.lineTo(v.X(A[0]), v.Y(A[1])); ctx.lineTo(v.X(B[0]), v.Y(B[1])); ctx.lineTo(v.X(H[0]), v.Y(H[1])); ctx.stroke();
    if (p.quality !== 'low') {
      ctx.save(); ctx.setLineDash([3, 13]); ctx.lineDashOffset = -p.time * 55;
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
    }
    if (tHit < 1) { // 망막 뒤: 점선으로 모이는 곳까지
      const Px = Math.min(P[0], VB.x1 - 0.6);
      const tt = (Px - B[0]) / dx;
      ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(230,120,20,.75)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(v.X(H[0]), v.Y(H[1])); ctx.lineTo(v.X(B[0] + dx * tt), v.Y(B[1] + dy * tt)); ctx.stroke(); ctx.restore();
    }
  }
  // 망막에 닿은 빛의 퍼짐(흐린 상)
  const [h1, h2] = hits;
  const spread = Math.hypot(h1[0] - h2[0], h1[1] - h2[1]);
  ctx.strokeStyle = 'rgba(255,150,20,.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(v.X(h1[0]), v.Y(h1[1])); ctx.lineTo(v.X(h2[0]), v.Y(h2[1])); ctx.stroke();
  // 모이는 점 표시 (작은 거꾸로 선 상)
  const inEye = P[0] <= G.Rin + 0.05;
  const Pd = [Math.min(P[0], VB.x1 - 1.2), P[1]];
  ctx.save();
  ctx.translate(v.X(Pd[0]), v.Y(Pd[1]));
  if (!inEye) ctx.globalAlpha = 0.6;
  ctx.fillStyle = p.inFocus ? '#18a058' : '#e8791e';
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill();
  // 거꾸로 선 작은 화살표
  ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 0.9 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0.9 * s + 5); ctx.lineTo(-4, 0.9 * s - 2); ctx.lineTo(4, 0.9 * s - 2); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  return { P: Pd, spread, inEye };
}

// ── 앞에서 본 눈 ─────────────────────────────────────────
// o = { pupilMm, covered, flash, bright(0~1), labels, hoverIris, quality }
export function drawFront(ctx, W, H, o) {
  const hq = o.quality !== 'low';
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  // 피부
  const sk = ctx.createLinearGradient(0, 0, 0, H);
  sk.addColorStop(0, '#f3cfb2'); sk.addColorStop(1, '#e8b996');
  ctx.fillStyle = sk; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2 + (o.labels ? -H * 0.03 : 0);
  const ew = W * 0.46, eh = Math.min(H * 0.33, ew * 0.62);
  const almond = () => {
    ctx.beginPath();
    ctx.moveTo(cx - ew, cy);
    ctx.bezierCurveTo(cx - ew * 0.5, cy - eh * 1.35, cx + ew * 0.5, cy - eh * 1.35, cx + ew, cy);
    ctx.bezierCurveTo(cx + ew * 0.5, cy + eh * 1.25, cx - ew * 0.5, cy + eh * 1.25, cx - ew, cy);
    ctx.closePath();
  };
  const Ri = Math.min(ew * 0.56, eh * 1.12);
  const rp = Ri * (o.pupilMm / 12);
  if (o.covered) {
    almond(); ctx.fillStyle = '#e4ad88'; ctx.fill();
    ctx.strokeStyle = '#7a4b33'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - ew, cy); ctx.quadraticCurveTo(cx, cy + eh * 0.55, cx + ew, cy); ctx.stroke();
    for (let i = 1; i < 9; i++) { const t = i / 9, x = lerp(cx - ew, cx + ew, t), y = cy + eh * 0.55 * 4 * t * (1 - t) * 0.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (t - 0.5) * 6, y + 6); ctx.stroke(); }
    // 손
    ctx.fillStyle = 'rgba(240,190,150,.94)'; ctx.strokeStyle = '#b98663'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { roundRect(ctx, W * 0.08 + i * W * 0.0, H * 0.12 + i * H * 0.16, W * 0.84, H * 0.15, H * 0.07); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#5b3d2b'; ctx.font = `700 ${Math.max(12, Math.round(W * 0.075))}px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('눈을 감고 가렸어요', cx, H * 0.86 + 6);
    ctx.restore();
    return;
  }
  ctx.save();
  almond(); ctx.clip();
  const sc = ctx.createRadialGradient(cx, cy, Ri * 0.6, cx, cy, ew);
  sc.addColorStop(0, '#ffffff'); sc.addColorStop(1, '#e4dcd6');
  ctx.fillStyle = sc; ctx.fillRect(0, 0, W, H);
  // 홍채
  const ig = ctx.createRadialGradient(cx, cy, rp, cx, cy, Ri);
  ig.addColorStop(0, '#3b220f'); ig.addColorStop(0.25, '#7a4a24'); ig.addColorStop(0.75, '#8e5a2e'); ig.addColorStop(1, '#4a2a14');
  ctx.beginPath(); ctx.arc(cx, cy, Ri, 0, TAU); ctx.fillStyle = ig; ctx.fill();
  const n = hq ? 72 : 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (i % 2) * 0.02;
    const r0 = rp + 1, r1 = Ri * (0.9 + 0.08 * Math.sin(i * 7.3));
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(200,150,90,.45)' : 'rgba(40,20,8,.35)';
    ctx.lineWidth = i % 3 === 0 ? 1.3 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    const am = a + 0.06 * Math.sin(i);
    ctx.quadraticCurveTo(cx + Math.cos(am) * (r0 + r1) / 2, cy + Math.sin(am) * (r0 + r1) / 2, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  // 동공 둘레의 주름 고리
  const rc = rp + (Ri - rp) * 0.33;
  ctx.strokeStyle = 'rgba(210,160,100,.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, r = rc + Math.sin(i * 2.7) * 1.6; i ? ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = '#2a170a'; ctx.beginPath(); ctx.arc(cx, cy, Ri, 0, TAU); ctx.stroke();
  if (o.hoverIris) { ctx.beginPath(); ctx.arc(cx, cy, Ri, 0, TAU); ctx.arc(cx, cy, rp, 0, TAU, true); ctx.fillStyle = 'rgba(255,190,40,.35)'; ctx.fill(); }
  // 동공
  ctx.beginPath(); ctx.arc(cx, cy, rp, 0, TAU); ctx.fillStyle = '#050505'; ctx.fill();
  // 반사광
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.ellipse(cx - Ri * 0.34, cy - Ri * 0.34, Ri * 0.11, Ri * 0.08, -0.6, 0, TAU); ctx.fill();
  // 주변 밝기
  const dark = o.flash ? 0 : (1 - o.bright) * 0.45;
  if (dark > 0) { ctx.fillStyle = `rgba(10,15,35,${dark})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
  // 눈꺼풀 선·속눈썹
  almond(); ctx.strokeStyle = '#7a4b33'; ctx.lineWidth = 2.2; ctx.stroke();
  if (hq) {
    ctx.strokeStyle = '#3d2618'; ctx.lineWidth = 1.6;
    for (let i = 1; i < 12; i++) {
      const t = i / 12, x = lerp(cx - ew, cx + ew, t);
      const y = cy - eh * 1.35 * 0.75 * 4 * t * (1 - t);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (t - 0.5) * 10, y - 7); ctx.stroke();
    }
  }
  const darkAll = o.flash ? 0 : (1 - o.bright) * 0.35;
  if (darkAll > 0) { ctx.fillStyle = `rgba(10,15,35,${darkAll})`; ctx.fillRect(0, 0, W, H); }
  if (o.flash) {
    const fg = ctx.createRadialGradient(-W * 0.1, cy, 4, -W * 0.1, cy, W * 0.9);
    fg.addColorStop(0, 'rgba(255,245,190,.85)'); fg.addColorStop(1, 'rgba(255,245,190,0)');
    ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
  }
  if (o.labels) {
    const lbl = (txt, x, y, px, py) => {
      ctx.save();
      ctx.font = `700 13px ${FONT}`;
      const w = ctx.measureText(txt).width + 12, h = 21;
      ctx.strokeStyle = 'rgba(30,40,60,.8)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, py); ctx.stroke();
      ctx.fillStyle = 'rgba(30,40,60,.9)'; ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU); ctx.fill();
      roundRect(ctx, x - w / 2, y - h / 2, w, h, 6); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1d2433'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1);
      ctx.restore();
    };
    const ra = (rp + Ri) / 2;
    lbl('홍채', W * 0.84, H * 0.1 + 6, cx + ra * 0.7, cy - ra * 0.7);
    lbl('동공', W * 0.16, H * 0.9 - 4, cx - rp * 0.35, cy + rp * 0.35);
  }
  ctx.restore();
}

// ── 보이는 장면 ──────────────────────────────────────────
// 층(먼 쪽·가까운 쪽)을 따로 그려 흐림을 다르게 줌
export function paintFar(ctx, W, H, treeCm) {
  ctx.clearRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, '#8cc4f0'); sky.addColorStop(1, '#d8eefb');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const [x, y, r] of [[0.18, 0.16, 0.05], [0.24, 0.13, 0.065], [0.31, 0.17, 0.045], [0.82, 0.22, 0.05], [0.88, 0.19, 0.06]]) { ctx.beginPath(); ctx.arc(W * x, H * y, H * r * 1.6, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#a8cf8a'; ctx.beginPath(); ctx.moveTo(0, H * 0.6);
  ctx.quadraticCurveTo(W * 0.3, H * 0.48, W * 0.6, H * 0.57); ctx.quadraticCurveTo(W * 0.8, H * 0.52, W, H * 0.56); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = '#7fb468'; ctx.fillRect(0, H * 0.66, W, H);
  // 나무 (2 m면 크게, 6 m 이상이면 작게)
  const k = treeCm <= 200 ? 1.35 : 0.85;
  const tx = W * 0.68, base = H * 0.78;
  ctx.fillStyle = '#7a4e2c'; ctx.fillRect(tx - H * 0.035 * k, base - H * 0.3 * k, H * 0.07 * k, H * 0.3 * k);
  ctx.fillStyle = '#2f8a43';
  for (const [dx, dy, r] of [[0, -0.46, 0.2], [-0.15, -0.33, 0.15], [0.15, -0.33, 0.15], [0, -0.3, 0.16]]) { ctx.beginPath(); ctx.arc(tx + H * dx * k, base + H * dy * k, H * r * k, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#5bb36b';
  for (const [dx, dy, r] of [[-0.06, -0.52, 0.07], [0.09, -0.4, 0.05], [-0.14, -0.36, 0.045]]) { ctx.beginPath(); ctx.arc(tx + H * dx * k, base + H * dy * k, H * r * k, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#d4453a';
  for (const [dx, dy] of [[0.05, -0.5], [-0.1, -0.3], [0.13, -0.28], [-0.02, -0.38]]) { ctx.beginPath(); ctx.arc(tx + H * dx * k, base + H * dy * k, H * 0.018 * k, 0, TAU); ctx.fill(); }
  return { x: tx, y: base - H * 0.42 * k, r: H * 0.3 * k };
}

export function paintNear(ctx, W, H, bookCm) {
  ctx.clearRect(0, 0, W, H);
  // 책상
  ctx.fillStyle = '#c99a66'; ctx.fillRect(0, H * 0.86, W, H * 0.14);
  ctx.fillStyle = '#b5844f'; ctx.fillRect(0, H * 0.86, W, 3);
  const k = bookCm <= 25 ? 1 : bookCm <= 50 ? 0.72 : 0.5;
  const bh = H * 0.7 * k, bw = bh * 0.72;
  const bx = W * 0.2 - bw / 2 + (1 - k) * W * 0.06, by = H * 0.88 - bh;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(bx + 5, by + 5, bw, bh);
  ctx.fillStyle = '#2f6fd6'; roundRect(ctx, bx, by, bw, bh, 4); ctx.fill();
  ctx.fillStyle = '#245bb3'; ctx.fillRect(bx, by, bw * 0.1, bh);
  ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(bh * 0.17)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('과학', bx + bw * 0.55, by + bh * 0.3);
  ctx.fillStyle = '#ffd34d'; ctx.fillRect(bx + bw * 0.22, by + bh * 0.46, bw * 0.66, bh * 0.05);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 3; i++) ctx.fillRect(bx + bw * 0.22, by + bh * (0.6 + i * 0.08), bw * (0.6 - i * 0.12), bh * 0.025);
  // 별 모양 그림
  ctx.fillStyle = '#ffd34d'; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.04 : 0.09) * bh; const x = bx + bw * 0.7 + Math.cos(a) * r, y = by + bh * 0.86 + Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.fill();
  return { x: bx + bw / 2, y: by + bh / 2, w: bw, h: bh };
}

export function drawLook(ctx, box) { // 보고 있는 물체 표시(모서리 괄호)
  const { x, y, w, h } = box, m = 8, l = 14;
  const L = x - w / 2 - m, R = x + w / 2 + m, T = y - h / 2 - m, B = y + h / 2 + m;
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3;
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 3;
  for (const [px, py, dx, dy] of [[L, T, 1, 1], [R, T, -1, 1], [L, B, 1, -1], [R, B, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(px + dx * l, py); ctx.lineTo(px, py); ctx.lineTo(px, py + dy * l); ctx.stroke();
  }
  ctx.restore();
}
