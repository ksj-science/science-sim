// 22-2-7-1-02-old 정전기 유도 — Canvas 2D 무대 그리기 (스탠드·금속 구·막대·돋보기·깡통)
const FONT = '"Pretendard","Noto Sans KR","Malgun Gothic",system-ui,sans-serif';
const TAU = Math.PI * 2;
const C = { plus: '#d23b2f', minus: '#1f63d6', pull: '#e8590c', push: '#7048e8', net: '#1f8f4e' };

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ───── 배치 ───── */
export function geoSphere(W, H) {
  const bx = W * 0.3;
  const s = Math.max(8, Math.min((W - bx - 24) / 24, H * 0.031));
  const ballY = H * 0.7, br = 2 * s, pivotY = ballY - 20 * s;
  const deskY = Math.min(H - 16, ballY + br + Math.max(30, H * 0.1));
  const R = Math.max(70, Math.min(130, H * 0.24, W * 0.19));
  return { W, H, bx, s, ballY, br, pivotY, deskY, poleX: bx - 8 * s, zc: { x: W - R - 14, y: R + 24, R }, deskBall: { x: bx + 9 * s, y: deskY - br } };
}
export function geoCan(W, H) {
  const s = Math.max(8, Math.min((W - 34) / 42, H * 0.032));
  const deskY = H * 0.64, cr = 3 * s, cx0 = 22 + cr;
  return { W, H, s, deskY, cr, cx0, cy: deskY - cr, canRight0: cx0 + cr };
}

/* ───── 작은 도우미 ───── */
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
function label(g, text, x, y, o = {}) {
  g.save();
  g.font = o.font || `700 13px ${FONT}`;
  g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width, padX = 7, h = o.h || 22;
  let lx = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
  lx = Math.max(4, Math.min((o.maxX || 1e9) - w - padX - 2, lx));
  if (o.bg !== null) {
    g.fillStyle = o.bg || 'rgba(255,255,255,.88)';
    rr(g, lx - padX, y - h / 2, w + padX * 2, h, h / 2); g.fill();
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 1.5; g.stroke(); }
  }
  g.fillStyle = o.color || '#1b2533';
  g.textAlign = 'left';
  g.fillText(text, lx, y + 0.5);
  g.restore();
}
function arrow(g, x1, y1, x2, y2, color, w = 5) {
  const L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return;
  const ux = (x2 - x1) / L, uy = (y2 - y1) / L, hl = Math.min(L * 0.6, w * 2.6 + 4);
  g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - ux * hl * 0.8, y2 - uy * hl * 0.8); g.stroke();
  g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - ux * hl - uy * hl * 0.55, y2 - uy * hl + ux * hl * 0.55);
  g.lineTo(x2 - ux * hl + uy * hl * 0.55, y2 - uy * hl - ux * hl * 0.55); g.closePath(); g.fill();
  g.restore();
}
function chargeDot(g, x, y, r, sign) {
  g.fillStyle = sign === '+' ? C.plus : C.minus;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.4, r * 0.28); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - r * 0.5, y); g.lineTo(x + r * 0.5, y);
  if (sign === '+') { g.moveTo(x, y - r * 0.5); g.lineTo(x, y + r * 0.5); }
  g.stroke();
}

function background(g, W, H, deskY, hi) {
  const bg = g.createLinearGradient(0, 0, 0, deskY);
  bg.addColorStop(0, '#f4f7fb'); bg.addColorStop(1, '#e2e9f1');
  g.fillStyle = bg; g.fillRect(0, 0, W, deskY);
  if (hi) { g.strokeStyle = 'rgba(120,140,165,.08)'; g.lineWidth = 1; for (let x = 0; x < W; x += 46) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, deskY); g.stroke(); } }
  // 책상
  g.fillStyle = '#d9b083'; g.fillRect(0, deskY, W, 9);
  const dk = g.createLinearGradient(0, deskY + 9, 0, H);
  dk.addColorStop(0, '#b98552'); dk.addColorStop(1, '#94663a');
  g.fillStyle = dk; g.fillRect(0, deskY + 9, W, H - deskY - 9);
  if (hi) {
    g.strokeStyle = 'rgba(80,45,15,.18)'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) { const y = deskY + 16 + i * 9; if (y > H) break; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 3, W * 0.6, y - 3, W, y + 1); g.stroke(); }
  }
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, deskY, W, 2);
}

/* 은박지 금속 구 */
const CRINKLE = (() => { const r = mulberry32(11), out = []; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * 0.8, L = 0.18 + r() * 0.3, b = a + (r() - 0.5) * 2.4; out.push([Math.cos(a) * d, Math.sin(a) * d, Math.cos(b) * L, Math.sin(b) * L, r()]); } return out; })();
function foilBall(g, x, y, r, hi) {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#d9dee5'); gr.addColorStop(0.8, '#9aa4b1'); gr.addColorStop(1, '#6f7986');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  if (hi) {
    g.save(); g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.clip();
    for (const [a, b, c, d, k] of CRINKLE) {
      g.strokeStyle = k > 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(70,80,95,.28)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x + a * r, y + b * r); g.lineTo(x + (a + c * 0.5) * r, y + (b + d * 0.5 + 0.06) * r); g.lineTo(x + (a + c) * r, y + (b + d) * r); g.stroke();
    }
    g.restore();
  }
  g.strokeStyle = 'rgba(60,70,85,.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
}

/* 대전체 막대 + 손 */
function rodAndHand(g, tip, y, s, rod, q, W, hi, now, dragging) {
  if (rod === 'none') return;
  const glass = rod === 'glass', th = glass ? 0.85 * s : 0.6 * s, len = 14 * s;
  // 막대
  const gr = g.createLinearGradient(0, y - th / 2, 0, y + th / 2);
  if (glass) { gr.addColorStop(0, 'rgba(210,225,240,.95)'); gr.addColorStop(0.4, 'rgba(250,253,255,.95)'); gr.addColorStop(1, 'rgba(150,170,195,.95)'); }
  else { gr.addColorStop(0, '#9fe9d6'); gr.addColorStop(0.45, '#d8fbf1'); gr.addColorStop(1, '#3fae94'); }
  g.fillStyle = gr; rr(g, tip, y - th / 2, len, th, th / 2); g.fill();
  g.strokeStyle = glass ? 'rgba(110,130,155,.8)' : '#2f927a'; g.lineWidth = 1.2; g.stroke();
  // 전하 표시
  if (q !== 0) for (let i = 0; i < 5; i++) chargeDot(g, tip + (0.9 + i * 1.25) * s, y, Math.max(5, 0.32 * s), q > 0 ? '+' : '−');
  // 손
  const hx = tip + 8.5 * s, hw = 2.8 * s, hh = 2.3 * s;
  g.fillStyle = '#3b5ba5'; rr(g, hx + hw * 0.55, y - hh * 0.55, W - hx, hh * 1.1, 6); g.fill();               // 소매
  const sk = g.createLinearGradient(0, y - hh / 2, 0, y + hh / 2);
  sk.addColorStop(0, '#f6cfaa'); sk.addColorStop(1, '#dca57c');
  g.fillStyle = sk; rr(g, hx - hw / 2, y - hh / 2, hw, hh, hh * 0.35); g.fill();
  g.strokeStyle = 'rgba(140,90,55,.6)'; g.lineWidth = 1.2; g.stroke();
  g.beginPath(); for (let i = 1; i < 4; i++) { const fx = hx - hw / 2 + (hw * i) / 4; g.moveTo(fx, y - hh / 2 + 3); g.lineTo(fx, y - th / 2 - 1); } g.stroke();
  g.fillStyle = sk; rr(g, hx - hw / 2 - 0.5 * s, y - th / 2 - 0.55 * s, 1.4 * s, 0.75 * s, 0.35 * s); g.fill(); g.stroke();   // 엄지
  // 끌기 표시
  if (!dragging) {
    g.save(); g.globalAlpha = 0.85;
    label(g, '↔ 끌기', hx, y - hh / 2 - 15, { font: `700 12px ${FONT}`, bg: 'rgba(255,255,255,.9)', color: '#2b4fb3', h: 20, maxX: W - 4 });
    g.restore();
  }
}

function tagDraw(g, V, W, now) {
  if (!V.tag || V.tag.until <= now) return;
  const a = Math.min(1, (V.tag.until - now) / 300);
  g.save(); g.globalAlpha = a;
  label(g, V.tag.text, V.tag.x, V.tag.y, { font: `800 14px ${FONT}`, bg: V.tag.warn ? '#fff1e6' : '#1f2937', color: V.tag.warn ? '#a4400a' : '#fff', border: V.tag.warn ? '#e9a46a' : null, h: 28, maxX: W - 4 });
  g.restore();
}

/* ───── 원자 모형 (돋보기) — 원자핵 (+) 16개 고정, 전자 (−) 16개 이동 ───── */
export function makeElectronField() {
  const rnd = mulberry32(2027);
  const nuclei = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) nuclei.push({ x: (i - 1.5) * 0.38, y: (j - 1.5) * 0.38, ph: rnd() * TAU });
  const cand = { L: [], R: [] };
  for (const side of ['L', 'R']) {
    const list = cand[side];
    for (let t = 0; t < 20000 && list.length < 24; t++) {
      const ax = 0.05 + rnd() * 0.78, x = side === 'L' ? -ax : ax, y = (rnd() * 2 - 1) * 0.8;
      if (x * x + y * y > 0.79 * 0.79) continue;
      if (nuclei.some(n => (n.x - x) ** 2 + (n.y - y) ** 2 < 0.13 * 0.13)) continue;
      if (list.some(c => (c.x - x) ** 2 + (c.y - y) ** 2 < 0.1 * 0.1)) continue;
      list.push({ x, y });
    }
    list.sort((a, b) => (side === 'L' ? a.x - b.x : b.x - a.x));   // 바깥(가장자리)부터
  }
  /** 한쪽 절반에 k개: 8개 이하면 고르게, 많을수록 가장자리 쪽으로 몰림 */
  const slots = (list, k) => {
    const N = list.length, M = k <= 8 ? N : Math.min(N, Math.max(k, Math.round(N - (k - 8) * 3)));
    const out = []; for (let j = 0; j < k; j++) out.push(list[Math.min(N - 1, Math.floor((j * M) / k))]); return out;
  };
  const electrons = Array.from({ length: 16 }, () => ({ x: 0, y: 0, tx: 0, ty: 0, ph: rnd() * TAU, f: 0.6 + rnd() * 0.8 }));
  let key = '', t = 0;
  function retarget(far, near) {
    const k = far + '/' + near; if (k === key) return; key = k;
    const T = [...slots(cand.L, far), ...slots(cand.R, near)];
    const pairs = [];
    electrons.forEach((e, i) => T.forEach((p, j) => pairs.push([(e.x - p.x) ** 2 + (e.y - p.y) ** 2, i, j])));
    pairs.sort((a, b) => a[0] - b[0]);
    const ue = new Set(), ut = new Set();
    for (const [, i, j] of pairs) { if (ue.has(i) || ut.has(j)) continue; ue.add(i); ut.add(j); electrons[i].tx = T[j].x; electrons[i].ty = T[j].y; }
  }
  retarget(8, 8); electrons.forEach(e => { e.x = e.tx; e.y = e.ty; });
  return {
    nuclei, electrons,
    update(dt, far, near) {
      retarget(far, near); t += dt;
      const k = 1 - Math.exp(-dt * 2.4);
      for (const e of electrons) { e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; }
    },
    pick(ux, uy) {
      for (const e of electrons) if ((e.x - ux) ** 2 + (e.y - uy) ** 2 < 0.085 ** 2) return 'electron';
      for (const n of nuclei) if ((n.x - ux) ** 2 + (n.y - uy) ** 2 < 0.11 ** 2) return 'nucleus';
      return null;
    },
    counts() { let l = 0; for (const e of electrons) if (e.x < 0) l++; return { left: l, right: 16 - l }; },
    draw(g, cx, cy, R, run) {
      for (const n of nuclei) {
        const jx = run ? Math.sin(t * 9 + n.ph) * R * 0.006 : 0, jy = run ? Math.cos(t * 8 + n.ph) * R * 0.006 : 0;
        chargeDot(g, cx + n.x * R + jx, cy + n.y * R + jy, R * 0.085, '+');
      }
      for (const e of electrons) {
        const wx = Math.sin(t * 3.1 * e.f + e.ph) * R * 0.022, wy = Math.cos(t * 2.7 * e.f + e.ph * 1.3) * R * 0.022;
        chargeDot(g, cx + e.x * R + wx, cy + e.y * R + wy, R * 0.048, '−');
      }
    },
  };
}

function drawZoom(g, G, vs, ball) {
  const { zc } = G, { R } = zc, F = vs.V.field, sp = vs.sp;
  // 돋보기 연결선(렌즈 → 큰 원)
  const lr = G.br + 6;
  g.save();
  g.fillStyle = 'rgba(37,99,201,.07)';
  g.beginPath(); g.moveTo(ball.x - lr * 0.7, ball.y - lr * 0.7); g.lineTo(zc.x - R * 0.95, zc.y + R * 0.3); g.lineTo(zc.x - R * 0.2, zc.y + R * 0.98); g.lineTo(ball.x + lr * 0.7, ball.y - lr * 0.7); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(37,99,201,.45)'; g.lineWidth = 1.5; g.setLineDash([5, 4]);
  g.beginPath(); g.moveTo(ball.x - lr * 0.7, ball.y - lr * 0.7); g.lineTo(zc.x - R * 0.95, zc.y + R * 0.3);
  g.moveTo(ball.x + lr * 0.7, ball.y - lr * 0.7); g.lineTo(zc.x - R * 0.2, zc.y + R * 0.98); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#2563c9'; g.lineWidth = 3; g.beginPath(); g.arc(ball.x, ball.y, lr, 0, TAU); g.stroke();
  // 큰 원
  g.shadowColor = 'rgba(20,40,80,.3)'; g.shadowBlur = vs.quality === 'high' ? 14 : 0;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(zc.x, zc.y, R + 6, 0, TAU); g.fill();
  g.shadowBlur = 0;
  g.save(); g.beginPath(); g.arc(zc.x, zc.y, R, 0, TAU); g.clip();
  const mg = g.createRadialGradient(zc.x - R * 0.3, zc.y - R * 0.3, R * 0.1, zc.x, zc.y, R);
  mg.addColorStop(0, '#f3f5f8'); mg.addColorStop(1, '#c9d0d9');
  g.fillStyle = mg; g.fillRect(zc.x - R, zc.y - R, 2 * R, 2 * R);
  // 먼 쪽 | 가까운 쪽
  g.strokeStyle = 'rgba(60,70,90,.45)'; g.lineWidth = 1.5; g.setLineDash([6, 5]);
  g.beginPath(); g.moveTo(zc.x, zc.y - R); g.lineTo(zc.x, zc.y + R); g.stroke(); g.setLineDash([]);
  F.draw(g, zc.x, zc.y, R, !vs.paused);
  g.restore();
  g.strokeStyle = '#2563c9'; g.lineWidth = 4; g.beginPath(); g.arc(zc.x, zc.y, R + 2, 0, TAU); g.stroke();
  // 글자
  const f = `800 12.5px ${FONT}`;
  label(g, '먼 쪽', zc.x - R * 0.42, zc.y - R - 2, { font: f, bg: '#fff', border: '#9fb6e0', color: '#33404f', h: 22 });
  label(g, '가까운 쪽 →막대', zc.x + R * 0.38, zc.y - R - 2, { font: f, bg: '#fff', border: '#9fb6e0', color: '#33404f', h: 22, maxX: G.W - 2 });
  label(g, `전자 ${sp.far}개`, zc.x - R * 0.42, zc.y + R + 2, { font: f, bg: '#eef3ff', border: '#9dbbf0', color: '#163e8f', h: 22 });
  label(g, `전자 ${sp.near}개`, zc.x + R * 0.42, zc.y + R + 2, { font: f, bg: '#eef3ff', border: '#9dbbf0', color: '#163e8f', h: 22, maxX: G.W - 2 });
  label(g, '원자 모형', zc.x - R * 0.95, zc.y - R * 0.86, { font: `800 12px ${FONT}`, bg: '#2563c9', color: '#fff', h: 20 });
  g.restore();
}

function forceArrows(g, x, y, r, n, d, vs, W) {
  const [L1, L2] = vs.arrowLens(n, d);
  if (L1 < 1) { label(g, '전기력이 거의 없어요', x, y - r - 30, { font: `700 12.5px ${FONT}`, color: '#555', h: 22 }); return; }
  arrow(g, x + r + 3, y, x + r + 3 + L1, y, C.pull, 5);
  if (L2 >= 1) arrow(g, x - r - 3, y, x - r - 3 - L2, y, C.push, 5);
  label(g, '끌어당기는 힘', x + r + 6, y - 20, { font: `700 12px ${FONT}`, color: C.pull, align: 'left', h: 20, maxX: W - 4 });
  label(g, '밀어내는 힘', x - r - 6, y - 20, { font: `700 12px ${FONT}`, color: C.push, align: 'right', h: 20 });
  const ny = y - r - 26, net = L1 - L2;
  arrow(g, x, ny, x + net, ny, C.net, 6);
  label(g, '합친 힘', x - 8, ny, { font: `800 12px ${FONT}`, color: C.net, align: 'right', h: 20 });
}

/* ① 활동 길잡이 카드 */
function guideCard(g, G) {
  const w = Math.min(300, G.W * 0.4), x = G.W - w - 14, y = 14, lines = ['건조한 날에 실험해요.', '빨대와 금속 구가 서로 닿지 않게 해요.', '금속 구가 어떻게 되는지 잘 봐요.'];
  g.save();
  g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = '#d6dde6'; g.lineWidth = 1;
  rr(g, x, y, w, 30 + lines.length * 21, 12); g.fill(); g.stroke();
  g.fillStyle = '#2b4fb3'; g.font = `800 13.5px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText('📋 활동 길잡이', x + 12, y + 17);
  g.fillStyle = '#33404f'; g.font = `600 13px ${FONT}`;
  lines.forEach((t, i) => g.fillText('• ' + t, x + 12, y + 40 + i * 21, w - 20));
  g.restore();
}

/* ───── ①② 매단 금속 구 장면 ───── */
export function drawSphereScene(g, G, vs) {
  const { W, H, s, bx, br, ballY, pivotY, deskY } = G, hi = vs.quality === 'high', V = vs.V, S = vs.S, now = vs.now;
  background(g, W, H, deskY, hi);
  // 스탠드
  const px = G.poleX, pw = Math.max(6, 0.55 * s), barY = pivotY - 0.7 * s;
  g.fillStyle = '#3d4450'; rr(g, px - 4.5 * s, deskY - 0.9 * s, 8 * s, 0.9 * s, 4); g.fill();
  const pg = g.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0);
  pg.addColorStop(0, '#8a939f'); pg.addColorStop(0.5, '#e6eaef'); pg.addColorStop(1, '#7c8591');
  g.fillStyle = pg; g.fillRect(px - pw / 2, barY - 1.2 * s, pw, deskY - 0.9 * s - (barY - 1.2 * s));
  g.fillStyle = pg; rr(g, px, barY - pw / 2, bx - px + 0.6 * s, pw, pw / 2); g.fill();
  g.fillStyle = '#2f3540'; rr(g, px - 0.75 * s, barY - 0.75 * s, 1.5 * s, 1.5 * s, 4); g.fill();
  g.strokeStyle = '#59606b'; g.lineWidth = 2; g.beginPath(); g.arc(bx, pivotY - 0.1 * s, 0.35 * s, 0, TAU); g.stroke();
  label(g, '스탠드', px, deskY - 1.9 * s, { font: `700 12px ${FONT}`, h: 20 });

  // 금속 구 위치
  let ball;
  if (S.hung) {
    const dx = V.X * s, L = 20 * s;
    ball = { x: bx + dx, y: pivotY + Math.sqrt(Math.max(0, L * L - dx * dx)) };
  } else ball = V.ballPos || G.deskBall;
  // 실
  g.strokeStyle = '#5d5547'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(bx, pivotY);
  if (S.hung) g.lineTo(ball.x, ball.y - br * 0.9);
  else g.lineTo(bx, ballY - br);
  g.stroke();
  if (!S.hung) {
    // 고리 + 매달 자리 표시
    g.strokeStyle = '#5d5547'; g.lineWidth = 2; g.beginPath(); g.arc(bx, ballY - br + 4, 4, Math.PI * 1.1, Math.PI * 2.9); g.stroke();
    const pulse = 0.5 + 0.5 * Math.sin(now / 260);
    g.strokeStyle = `rgba(37,99,201,${0.35 + 0.4 * pulse})`; g.lineWidth = 2; g.setLineDash([6, 5]);
    g.beginPath(); g.arc(bx, ballY, br, 0, TAU); g.stroke(); g.setLineDash([]);
    label(g, '여기에 매달아요', bx, ballY + br + 16, { font: `700 12.5px ${FONT}`, color: '#2b4fb3', h: 22 });
  }
  // 원래 자리(흐린 점선 원)
  if (S.hung && Math.abs(V.X) > 0.03) {
    g.strokeStyle = 'rgba(90,100,115,.5)'; g.lineWidth = 1.3; g.setLineDash([4, 4]);
    g.beginPath(); g.arc(bx, ballY, br, 0, TAU); g.stroke(); g.setLineDash([]);
  }
  // 그림자
  if (hi) {
    const sh = g.createRadialGradient(ball.x, deskY + 2, 1, ball.x, deskY + 2, br * 1.3);
    sh.addColorStop(0, 'rgba(60,35,10,.28)'); sh.addColorStop(1, 'rgba(60,35,10,0)');
    g.fillStyle = sh; g.beginPath(); g.ellipse(ball.x, deskY + 3, br * 1.3, br * 0.3, 0, 0, TAU); g.fill();
  }
  foilBall(g, ball.x, ball.y, br, hi);
  if (S.hung) label(g, '금속 구', ball.x - br - 8, ball.y + br * 0.2, { font: `700 12px ${FONT}`, align: 'right', h: 20 });
  else label(g, '금속 구 (끌어요)', ball.x, ball.y - br - 14, { font: `700 12px ${FONT}`, color: '#2b4fb3', h: 20 });
  if (S.hung) label(g, '실', bx - 10, pivotY + 6 * s, { font: `700 12px ${FONT}`, align: 'right', h: 20 });

  // 막대·레일·간격 자
  const R = S.rods[vs.tab], sp = vs.sp;
  if (S.hung && R.rod !== 'none') {
    const tip = bx + br + R.d * s;
    g.strokeStyle = 'rgba(80,95,115,.35)'; g.lineWidth = 1.5; g.setLineDash([3, 6]);
    g.beginPath(); g.moveTo(bx + br + 2.6 * s, ballY + 1.2 * s); g.lineTo(W - 6, ballY + 1.2 * s); g.stroke(); g.setLineDash([]);
    // 간격 자
    const ry = ballY + 2.6 * s, x0 = bx + br;
    g.strokeStyle = '#4a5566'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x0, ry); g.lineTo(tip, ry); g.stroke();
    for (let c = 0; c <= R.d + 1e-6; c += 1) { const x = x0 + c * s, big = c % 5 === 0; g.beginPath(); g.moveTo(x, ry - (big ? 7 : 4)); g.lineTo(x, ry + (big ? 7 : 4)); g.stroke(); }
    g.beginPath(); g.moveTo(tip, ry - 9); g.lineTo(tip, ry + 9); g.stroke();
    label(g, `d = ${R.d.toFixed(1)} cm`, (x0 + tip) / 2, ry + 17, { font: `800 13px ${FONT}`, color: '#10304f', h: 22 });
    rodAndHand(g, tip, ballY, s, R.rod, vs.rodQ, W, hi, now, !!V.rodDrag);
    // 끌려온 거리 x
    if (sp.x >= 0.1) {
      const yy = ballY - br - 12;
      g.strokeStyle = '#b4361d'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(bx, yy - 5); g.lineTo(bx, yy + 5); g.moveTo(bx, yy); g.lineTo(ball.x, yy); g.moveTo(ball.x, yy - 5); g.lineTo(ball.x, yy + 5); g.stroke();
      if (!vs.arrows) label(g, `x = ${sp.x.toFixed(1)} cm`, ball.x + 10, yy - 14, { font: `800 12.5px ${FONT}`, color: '#b4361d', align: 'left', h: 22 });
    }
  }
  if (vs.arrows && S.hung) forceArrows(g, ball.x, ball.y, br, sp.n, sp.d, vs, W);
  if (vs.zoom && S.hung) drawZoom(g, G, { ...vs, paused: false }, ball);
  else if (vs.tab === '2') {
    const z = G.zc;
    g.save(); g.strokeStyle = 'rgba(37,99,201,.35)'; g.lineWidth = 2; g.setLineDash([8, 7]);
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(z.x, z.y, z.R, 0, TAU); g.fill(); g.stroke(); g.restore();
    label(g, '🔍 돋보기를 켜면', z.x, z.y - 12, { font: `700 13px ${FONT}`, color: '#2b4fb3', bg: null });
    label(g, '금속 구 속 원자 모형이 보여요', z.x, z.y + 12, { font: `700 13px ${FONT}`, color: '#2b4fb3', bg: null });
  } else if (vs.tab === '1') guideCard(g, G);
  if (vs.tab === '1' && S.hung && R.rod === 'none') label(g, '오른쪽 패널에서 대전체 카드를 골라요 →', W - 12, ballY - 2 * s, { font: `700 13px ${FONT}`, align: 'right', color: '#2b4fb3', h: 24 });
  tagDraw(g, V, W, now);
}

/* ───── ③ 금속 깡통 장면 ───── */
export function drawCanScene(g, G, vs) {
  const { W, H, s, deskY, cr, cx0, cy } = G, hi = vs.quality === 'high', S = vs.S, V = vs.V, cn = vs.cn, now = vs.now;
  background(g, W, H, deskY, hi);
  // 책상 위 자 (깡통 처음 자리 = 0)
  const zx = G.canRight0, ry = deskY + 22;
  g.strokeStyle = 'rgba(255,240,215,.85)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(zx, ry); g.lineTo(zx + 25 * s, ry); g.stroke();
  g.font = `700 12px ${FONT}`; g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'top';
  for (let c = 0; c <= 25; c++) { const x = zx + c * s, big = c % 5 === 0; g.beginPath(); g.moveTo(x, ry - (big ? 7 : 4)); g.lineTo(x, ry + (big ? 7 : 3)); g.stroke(); if (big) g.fillText(c === 0 ? '0' : String(c), x, ry + 9); }
  g.textAlign = 'left'; g.fillText('cm', zx + 25 * s + 8, ry + 9);
  // 처음 자리
  const roll = S.can.roll, cx = cx0 + roll * s;
  if (roll > 0.05) {
    g.strokeStyle = 'rgba(90,100,115,.45)'; g.lineWidth = 1.3; g.setLineDash([4, 4]);
    g.beginPath(); g.arc(cx0, cy, cr, 0, TAU); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#b4361d'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(zx, ry - 12); g.lineTo(zx + roll * s, ry - 12); g.stroke();
    arrow(g, zx, ry - 12, zx + roll * s, ry - 12, '#b4361d', 2.5);
    label(g, `굴러온 거리 ${roll.toFixed(1)} cm`, zx + roll * s / 2, ry + 44, { font: `800 12.5px ${FONT}`, color: '#b4361d', h: 22, maxX: W - 4 });
  }
  // 그림자
  if (hi) {
    const sh = g.createRadialGradient(cx, deskY + 2, 1, cx, deskY + 2, cr * 1.2);
    sh.addColorStop(0, 'rgba(60,35,10,.3)'); sh.addColorStop(1, 'rgba(60,35,10,0)');
    g.fillStyle = sh; g.beginPath(); g.ellipse(cx, deskY + 3, cr * 1.2, cr * 0.22, 0, 0, TAU); g.fill();
  }
  // 깡통 (옆으로 누운 원통: 앞 뚜껑 + 뒤로 이어진 몸통)
  const ox = 0.9 * s, oy = -0.9 * s, ang = roll / 3;
  const body = g.createLinearGradient(cx, cy - cr, cx, cy + cr);
  body.addColorStop(0, '#eef1f4'); body.addColorStop(0.45, '#aab3bd'); body.addColorStop(1, '#6c7682');
  const k = cr / Math.SQRT2, bx2 = cx + ox, by2 = cy + oy;
  g.fillStyle = body; g.strokeStyle = 'rgba(60,70,85,.6)'; g.lineWidth = 1.2;
  g.beginPath(); g.arc(bx2, by2, cr, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(cx + k, cy + k); g.lineTo(bx2 + k, by2 + k); g.lineTo(bx2 - k, by2 - k); g.lineTo(cx - k, cy - k); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(cx + k, cy + k); g.lineTo(bx2 + k, by2 + k); g.moveTo(cx - k, cy - k); g.lineTo(bx2 - k, by2 - k); g.stroke();
  const face = g.createRadialGradient(cx - cr * 0.3, cy - cr * 0.3, cr * 0.1, cx, cy, cr);
  face.addColorStop(0, '#ffffff'); face.addColorStop(0.6, '#c8cfd8'); face.addColorStop(1, '#8a949f');
  g.fillStyle = face; g.beginPath(); g.arc(cx, cy, cr, 0, TAU); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(90,100,115,.55)'; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, cr * 0.88, 0, TAU); g.stroke();
  if (hi) { g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, cr * 0.6, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, cr * 0.35, 0, TAU); g.stroke(); }
  // 구르는 것이 보이게 뚜껑 고리 표시
  g.fillStyle = '#5d6672'; g.beginPath(); g.ellipse(cx + Math.cos(ang - 1.2) * cr * 0.6, cy + Math.sin(ang - 1.2) * cr * 0.6, cr * 0.16, cr * 0.09, ang - 1.2, 0, TAU); g.fill();
  label(g, '금속 깡통', cx, cy - cr - 0.9 * s - 16, { font: `700 12.5px ${FONT}`, h: 22 });

  // 돋보기: 깡통 양 끝의 전하
  if (vs.zoom && cn.q !== 0 && cn.n > 0) {
    const k = cn.n, nearSign = cn.q > 0 ? '−' : '+', farSign = cn.q > 0 ? '+' : '−';
    for (let i = 0; i < k; i++) {
      const a = (i - (k - 1) / 2) * 0.32;
      chargeDot(g, cx + Math.cos(a) * cr * 0.78, cy + Math.sin(a) * cr * 0.78, Math.max(6, cr * 0.1), nearSign);
      chargeDot(g, cx - Math.cos(a) * cr * 0.78, cy + Math.sin(a) * cr * 0.78, Math.max(6, cr * 0.1), farSign);
    }
    label(g, '🔍 깡통 양 끝의 전하', cx, cy - cr - 0.9 * s - 42, { font: `700 12px ${FONT}`, color: '#2b4fb3', h: 20, maxX: W - 4 });
  } else if (vs.zoom) label(g, '🔍 전하가 나뉘지 않았어요', cx, cy - cr - 0.9 * s - 42, { font: `700 12px ${FONT}`, color: '#555', h: 20, maxX: W - 4 });

  // 막대
  const R = S.rods[3];
  if (R.rod !== 'none') {
    const tip = G.canRight0 + R.p * s;
    // 틈 g 표시
    const gy = cy - cr - 0.9 * s - 2, x1 = cx + cr;
    if (tip - x1 > 4) {
      g.strokeStyle = '#4a5566'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x1, gy); g.lineTo(tip, gy); g.moveTo(x1, gy - 5); g.lineTo(x1, gy + 5); g.moveTo(tip, gy - 5); g.lineTo(tip, gy + 5); g.stroke();
      g.setLineDash([3, 4]); g.beginPath(); g.moveTo(tip, gy); g.lineTo(tip, cy - 0.5 * s); g.stroke(); g.setLineDash([]);
      label(g, `틈 g = ${Math.max(0, cn.g).toFixed(1)} cm`, Math.max(x1 + 60, (x1 + tip) / 2 + 30), gy - 14, { font: `800 12.5px ${FONT}`, color: '#10304f', h: 22, maxX: W - 4 });
    }
    rodAndHand(g, tip, cy, s, R.rod, vs.rodQ, W, hi, now, !!V.rodDrag);
    if (vs.arrows && cn.q !== 0 && cn.n > 0) {
      const [L1, L2] = vs.arrowLens(cn.n, Math.max(1, cn.g));
      const l1 = Math.min(L1, 4 * s), l2 = Math.min(L2, 4 * s);
      arrow(g, cx + cr + 3, cy + cr * 0.45, cx + cr + 3 + l1, cy + cr * 0.45, C.pull, 5);
      if (l2 >= 1) arrow(g, cx - cr - 3, cy + cr * 0.45, cx - cr - 3 - l2, cy + cr * 0.45, C.push, 5);
      arrow(g, cx, cy + cr * 0.15, cx + (l1 - l2), cy + cr * 0.15, C.net, 6);
    }
  } else label(g, '오른쪽 패널에서 대전체 카드를 골라요 →', W - 12, cy - cr - 2 * s, { font: `700 13px ${FONT}`, align: 'right', color: '#2b4fb3', h: 24 });
  tagDraw(g, V, W, now);
}
