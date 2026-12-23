// 22-2-7-2-02-old 전하의 이동 — Canvas 2D 그리기 (설계서 글만 보고 새로 그림)
import { geo1, geo2, geo3t, geo3r, flipBtnPos, TANK_MAX, clampN } from './model.js';

const FONT = 'system-ui, -apple-system, "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const font = (px, w = 700) => `${w} ${Math.round(px)}px ${FONT}`;
const WIRE = '#6b47b8', WIRE_HI = '#a98be6', RED = '#d8372b', BLUE = '#1f63d6';

function rr(g, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function text(g, s, x, y, { size = 13, weight = 700, color = '#1b2533', align = 'center', base = 'middle', halo = null } = {}) {
  g.font = font(size, weight); g.textAlign = align; g.textBaseline = base;
  if (halo) { g.lineWidth = 4; g.strokeStyle = halo; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
}
function pill(g, s, x, y, { size = 13, bg = '#fff', fg = '#1b2533', border = '#cfd8e3', pad = 8, align = 'center' } = {}) {
  g.font = font(size, 800);
  const w = g.measureText(s).width + pad * 2, h = size + 10;
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  rr(g, x0, y - h / 2, w, h, h / 2); g.fillStyle = bg; g.fill(); g.lineWidth = 1.5; g.strokeStyle = border; g.stroke();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x0 + w / 2, y + 0.5);
  return { x: x0, y: y - h / 2, w, h };
}
function arrowHead(g, x, y, ang, size, color) {
  g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(size, 0); g.lineTo(-size * 0.7, -size * 0.75); g.lineTo(-size * 0.35, 0); g.lineTo(-size * 0.7, size * 0.75); g.closePath();
  g.fillStyle = color; g.fill(); g.restore();
}

/* ───── 전선: 고리 위 s=a에서 b까지(앞으로) ───── */
function wirePts(loop, a, b) {
  const len = loop.wrap(b - a) || (b !== a ? loop.L : 0);
  const pts = [loop.at(a)];
  const corners = [0, loop.w, loop.w + loop.h, 2 * loop.w + loop.h];
  const cs = corners.map(c => ({ c, d: loop.wrap(c - a) })).filter(o => o.d > 0 && o.d < len).sort((p, q) => p.d - q.d);
  cs.forEach(o => pts.push(loop.at(o.c)));
  pts.push(loop.at(a + len));
  return pts;
}
function strokeWire(g, loop, a, b, k = 1, color = WIRE, hi = WIRE_HI) {
  const pts = wirePts(loop, a, b);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  g.strokeStyle = color; g.lineWidth = 7 * k; g.stroke();
  g.strokeStyle = hi; g.lineWidth = 2 * k; g.globalAlpha = 0.75; g.stroke(); g.globalAlpha = 1;
}
function inFrame(g, p, fn) {
  g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.ty, p.tx)); fn(); g.restore();
}

/* ───── 부품 (지역 좌표: x = 길 방향, −y = 고리 바깥쪽) ───── */
export function drawBattery(g, len, k, flip, dim = false) {
  const rb = 15 * k, L = len - 6 * k;
  g.save();
  if (flip) g.scale(-1, 1);
  g.globalAlpha = dim ? 0.35 : 1;
  // 몸통
  const body = g.createLinearGradient(0, -rb, 0, rb);
  body.addColorStop(0, '#59667a'); body.addColorStop(0.35, '#d5dbe4'); body.addColorStop(0.6, '#3a4556'); body.addColorStop(1, '#1f2733');
  rr(g, -L / 2, -rb, L - 7 * k, rb * 2, 4 * k); g.fillStyle = body; g.fill();
  const band = g.createLinearGradient(0, -rb, 0, rb);
  band.addColorStop(0, '#b8741a'); band.addColorStop(0.35, '#ffd27a'); band.addColorStop(1, '#8a520c');
  rr(g, L / 2 - 7 * k - L * 0.34, -rb, L * 0.34, rb * 2, 3 * k); g.fillStyle = band; g.fill();
  // (+)극 돌기
  rr(g, L / 2 - 8 * k, -rb * 0.42, 8 * k, rb * 0.84, 2 * k); g.fillStyle = '#c9ced6'; g.fill(); g.strokeStyle = '#6b7380'; g.lineWidth = 1; g.stroke();
  // (−)극 판
  g.fillStyle = '#9aa3b0'; g.fillRect(-L / 2 - 2 * k, -rb * 0.8, 3 * k, rb * 1.6);
  g.restore();
}
export function drawBulb(g, len, k, glow, quality = 'high') {
  const rg = 17 * k;
  // 받침
  g.fillStyle = '#7a5a3a'; rr(g, -len / 2 + 4 * k, 3 * k, len - 8 * k, 9 * k, 3 * k); g.fill();
  g.fillStyle = '#b9bec6'; g.beginPath(); g.arc(-len / 2 + 9 * k, 0, 4 * k, 0, 7); g.arc(len / 2 - 9 * k, 0, 4 * k, 0, 7); g.fill();
  // 소켓(나사)
  g.fillStyle = '#a7adb6'; rr(g, -rg * 0.55, -rg * 0.55, rg * 1.1, rg * 0.75, 2 * k); g.fill();
  g.strokeStyle = '#7d848f'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-rg * 0.55, -rg * 0.45 + i * rg * 0.2); g.lineTo(rg * 0.55, -rg * 0.35 + i * rg * 0.2); g.stroke(); }
  const cy = -rg * 1.45;
  if (glow > 0.01 && quality === 'high') {
    const gr = g.createRadialGradient(0, cy, rg * 0.2, 0, cy, rg * 3.4);
    gr.addColorStop(0, `rgba(255,236,120,${0.85 * glow})`); gr.addColorStop(0.45, `rgba(255,214,80,${0.35 * glow})`); gr.addColorStop(1, 'rgba(255,214,80,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, cy, rg * 3.4, 0, 7); g.fill();
  }
  // 유리
  g.beginPath(); g.arc(0, cy, rg, 0, Math.PI * 2);
  g.fillStyle = glow > 0.01 ? `rgba(255,${235 - 20 * glow},${150 - 90 * glow},${0.55 + 0.4 * glow})` : 'rgba(225,236,246,.75)'; g.fill();
  g.strokeStyle = glow > 0.01 ? '#e0a21a' : '#8ea3b8'; g.lineWidth = 1.6; g.stroke();
  // 필라멘트
  g.strokeStyle = glow > 0.01 ? '#fff3b0' : '#6b6f78'; g.lineWidth = glow > 0.01 ? 2.2 : 1.4;
  g.beginPath(); g.moveTo(-rg * 0.3, -rg * 0.5); g.lineTo(-rg * 0.3, cy + rg * 0.1);
  for (let i = 0; i <= 6; i++) g.lineTo(-rg * 0.3 + (rg * 0.6 * i) / 6, cy + rg * 0.1 + (i % 2 ? -rg * 0.18 : 0));
  g.lineTo(rg * 0.3, -rg * 0.5); g.stroke();
  // 반짝임
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-rg * 0.42, cy - rg * 0.4, rg * 0.18, rg * 0.32, -0.5, 0, 7); g.fill();
}
/** 칼날 스위치: ang 0 = 닫힘(누움), 1 = 열림(들림) */
export function drawSwitch(g, len, k, openAmt) {
  const p = len / 2 - 11 * k;
  g.fillStyle = '#e9dcc4'; rr(g, -len / 2 + 3 * k, 2 * k, len - 6 * k, 11 * k, 3 * k); g.fill();
  g.strokeStyle = '#c2ad86'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#9aa1ab';
  g.beginPath(); g.arc(-p, 0, 5 * k, 0, 7); g.fill();
  g.beginPath(); g.arc(p, 0, 5 * k, 0, 7); g.fill();
  // 받이(오른쪽 집게)
  g.fillStyle = '#7d848f'; g.fillRect(p - 2 * k, -8 * k, 4 * k, 8 * k);
  const a = -0.62 * openAmt;
  g.save(); g.translate(-p, 0); g.rotate(a);
  const bl = g.createLinearGradient(0, -3 * k, 0, 3 * k); bl.addColorStop(0, '#f2f4f7'); bl.addColorStop(1, '#8c949f');
  rr(g, 0, -3 * k, 2 * p + 4 * k, 6 * k, 2 * k); g.fillStyle = bl; g.fill(); g.strokeStyle = '#5f6670'; g.lineWidth = 0.8; g.stroke();
  // 손잡이
  rr(g, 2 * p - 2 * k, -12 * k, 10 * k, 12 * k, 3 * k); g.fillStyle = '#d23b2f'; g.fill();
  g.restore();
  g.fillStyle = '#4f5660'; g.beginPath(); g.arc(-p, 0, 2.4 * k, 0, 7); g.fill();
}
function electron(g, x, y, r, sel = false) {
  if (sel) { g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.strokeStyle = '#ffc53d'; g.lineWidth = 3; g.stroke(); }
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  gr.addColorStop(0, '#8fc0ff'); gr.addColorStop(1, BLUE);
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = gr; g.fill();
}
function currentArrow(g, loop, s, dir, off, k) {
  const p = loop.at(s), nx = p.ty, ny = -p.tx;
  const x = p.x + nx * off, y = p.y + ny * off;
  const ang = Math.atan2(p.ty * dir, p.tx * dir);
  g.save(); g.translate(x, y); g.rotate(ang);
  g.strokeStyle = RED; g.lineWidth = 3 * k; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-9 * k, 0); g.lineTo(5 * k, 0); g.stroke();
  g.restore();
  arrowHead(g, x + Math.cos(ang) * 6 * k, y + Math.sin(ang) * 6 * k, ang, 6 * k, RED);
}
function partIcon(g, kind, x, y, k, opt = {}) {
  const len = 110 * k;
  g.save(); g.translate(x, y);
  if (kind === 'wire') { g.strokeStyle = WIRE; g.lineWidth = 7 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke(); }
  if (kind === 'battery') drawBattery(g, len, k, !!opt.flip);
  if (kind === 'bulb') { g.translate(0, 10 * k); drawBulb(g, len, k, 0); }
  if (kind === 'switch') drawSwitch(g, len, k, 1);
  g.restore();
}

/* ═════════════ ① 회로 만들기 ═════════════ */
export function drawTab1(g, W, H, vs) {
  const G = geo1(W, H), { loop, slots, SL, k } = G, c = vs.c1, t = vs.now / 1000;
  // 회로판
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#eef8e4'); bg.addColorStop(1, '#dcefcc');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(80,130,60,.13)';
  for (let x = 18; x < W; x += 28) for (let y = 18; y < H; y += 28) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
  text(g, '회로판', 16, 18, { size: 13, color: '#4d7a3a', align: 'left' });
  // 주황 점선 테두리(회로 자리)
  g.setLineDash([6, 6]); g.strokeStyle = 'rgba(230,140,40,.45)'; g.lineWidth = 2;
  rr(g, loop.l - 34 * k, loop.t - 34 * k, loop.w + 68 * k, loop.h + 68 * k, 18); g.stroke(); g.setLineDash([]);

  const slotsV = c.slots.map((v, i) => (vs.dragFrom === i ? '' : v));
  // 고정 전선(칸 사이)
  for (let i = 0; i < 6; i++) { const a = slots[i].b, b = slots[(i + 1) % 6].a; strokeWire(g, loop, a, b, k); }
  // 칸
  const anyPlaced = slotsV.some(v => v);
  slots.forEach((sl, i) => {
    const v = slotsV[i];
    if (v === 'wire' || v === 'battery' || v === 'bulb' || v === 'switch') {
      if (v === 'wire') strokeWire(g, loop, sl.a, sl.b, k);
      else { strokeWire(g, loop, sl.a, sl.a + 14 * k, k); strokeWire(g, loop, sl.b - 14 * k, sl.b, k); }
    } else {
      const blink = anyPlaced && (Math.sin(t * 6) > -0.2);
      inFrame(g, sl, () => {
        g.setLineDash([7, 5]); rr(g, -SL / 2 + 3, -24 * k, SL - 6, 48 * k, 10);
        g.fillStyle = anyPlaced ? 'rgba(255,235,232,.75)' : 'rgba(255,255,255,.55)'; g.fill();
        g.lineWidth = 2.2; g.strokeStyle = anyPlaced ? (blink ? '#e0483c' : 'rgba(224,72,60,.35)') : '#8da3b8'; g.stroke(); g.setLineDash([]);
      });
      text(g, '＋', sl.x, sl.y + 1, { size: 22 * Math.max(0.8, k), color: anyPlaced ? '#d0473a' : '#8da3b8' });
    }
    if (vs.hoverSlot === i) {
      inFrame(g, sl, () => { rr(g, -SL / 2, -30 * k, SL, 60 * k, 12); g.lineWidth = 3.5; g.strokeStyle = '#2b7de9'; g.setLineDash([]); g.stroke(); g.fillStyle = 'rgba(43,125,233,.08)'; g.fill(); });
    }
  });
  // 전자(전선 위, 부품 아래)
  const L = loop.L, dirC = c.batFlip ? -1 : 1;
  if (vs.lit && c.showEle) {
    const sp = 30 * k, n = Math.floor(L / sp), d = L / n;
    for (let i = 0; i < n; i++) { const p = loop.at(i * d - dirC * vs.phase1); electron(g, p.x, p.y, 4.2 * k); }
  }
  // 부품
  slots.forEach((sl, i) => {
    const v = slotsV[i]; if (!v || v === 'wire') return;
    inFrame(g, sl, () => {
      if (v === 'battery') drawBattery(g, SL - 22 * k, k, c.batFlip);
      if (v === 'bulb') drawBulb(g, SL - 20 * k, k, vs.lit ? vs.glow : 0, vs.quality);
      if (v === 'switch') drawSwitch(g, SL - 20 * k, k, vs.swOpenAmt1);
    });
    if (v === 'battery') {
      const half = (SL - 22 * k) / 2, plusEnd = c.batFlip ? -1 : 1, o = 30 * k + 4;
      const lp = s => ({ x: sl.x + sl.tx * s + sl.nx * o, y: sl.y + sl.ty * s + sl.ny * o });
      const pP = lp(plusEnd * (half - 6 * k)), pM = lp(-plusEnd * (half - 6 * k)), pV = lp(0);
      text(g, '(+)', pP.x, pP.y, { size: 14, color: RED, halo: '#f4faef' });
      text(g, '(−)', pM.x, pM.y, { size: 14, color: BLUE, halo: '#f4faef' });
      text(g, '1.5 V', pV.x, pV.y, { size: 12.5, color: '#3b4656', halo: '#f4faef' });
      const fb = flipBtnPos(G, sl);
      g.beginPath(); g.arc(fb.x, fb.y, fb.r, 0, 7); g.fillStyle = vs.hoverFlip ? '#e5eefc' : '#fff'; g.fill();
      g.lineWidth = 2; g.strokeStyle = '#2563c9'; g.stroke();
      text(g, '⟲', fb.x, fb.y + 1, { size: 20, color: '#2563c9' });
    }
    if (v === 'switch') {
      const o = 40 * k + 6;
      text(g, vs.c1.swClosed ? '스위치 닫힘' : '스위치 열림', sl.x + sl.nx * o, sl.y + sl.ny * o, { size: 12.5, color: '#5c4a2a', halo: '#f4faef' });
    }
  });
  // 전류 방향 화살표(전선 바깥쪽)
  if (vs.lit && c.showCur) {
    const sp = 74 * k, n = Math.floor(L / sp), d = L / n;
    for (let i = 0; i < n; i++) currentArrow(g, loop, i * d + dirC * vs.phase1, dirC, 17 * k + 3, Math.max(0.85, k));
  }
  // 상태 칩
  const st = vs.status1;
  const chip = pill(g, st.closed ? '닫힌 회로' : '열린 회로', W - 16, 22, { size: 14, align: 'right', bg: st.closed ? '#e8f7ee' : '#fff1ee', fg: st.closed ? '#1f6a3c' : '#b23b2f', border: st.closed ? '#8fcca6' : '#efb0a8' });
  if (!st.closed && st.empty > 0 && anyPlaced) text(g, `끊긴 곳 ${st.empty}칸`, chip.x + chip.w / 2, chip.y + chip.h + 11, { size: 12.5, color: '#b23b2f' });
  if (vs.lit && (c.showCur || c.showEle)) {
    let y = H - 16;
    if (c.showEle) { electron(g, 22, y, 5); text(g, '전자의 이동 방향', 34, y, { size: 12.5, align: 'left', color: BLUE }); y -= 20; }
    if (c.showCur) { g.strokeStyle = RED; g.lineWidth = 3; g.beginPath(); g.moveTo(14, y); g.lineTo(28, y); g.stroke(); arrowHead(g, 30, y, 0, 6, RED); text(g, '전류의 방향', 40, y, { size: 12.5, align: 'left', color: RED }); }
  }
  // 끌고 있는 부품
  if (vs.ghost) { g.globalAlpha = 0.85; partIcon(g, vs.ghost.kind, vs.ghost.x, vs.ghost.y, Math.max(0.7, k * 0.9), { flip: c.batFlip }); g.globalAlpha = 1; }
}

/* ═════════════ ② 전선 속 보기 ═════════════ */
export function electronS2(G, i, phase) { return (i * G.L) / G.N - phase; }
export function drawTab2(g, W, H, vs) {
  const G = geo2(W, H), { loop, k, sw, bulb, bat, Z } = G, c = vs.c2;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f3f6fa'); bg.addColorStop(1, '#e3e9f1');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  text(g, c.swClosed ? '전류가 흐를 때' : '전류가 흐르지 않을 때', loop.cx, 22, { size: 15, color: c.swClosed ? '#1f6a3c' : '#7a5a2a' });
  // 전선
  const comps = [sw, bulb, bat].sort((a, b) => a.s - b.s);
  comps.forEach((cp, i) => { const nx = comps[(i + 1) % 3]; strokeWire(g, loop, cp.s + cp.half, nx.s - nx.half, k); });
  // 전자
  const N = G.N, step = vs.quality === 'low' ? 2 : 1;
  for (let i = 0; i < N; i += step) {
    const p = vs.e2[i];
    electron(g, p.x, p.y, 4.6 * k, c.followIdx === i);
  }
  // 부품
  inFrame(g, loop.at(sw.s), () => drawSwitch(g, sw.half * 2, k, vs.swOpenAmt2));
  inFrame(g, loop.at(bulb.s), () => drawBulb(g, bulb.half * 2, k, c.swClosed ? vs.glow2 : 0, vs.quality));
  inFrame(g, loop.at(bat.s), () => drawBattery(g, bat.half * 2, k, false));
  const pb = loop.at(bat.s);
  text(g, '(+)', pb.x - 30 * k, pb.y - bat.half + 8 * k, { size: 14, color: RED, align: 'right' });
  text(g, '(−)', pb.x - 30 * k, pb.y + bat.half - 8 * k, { size: 14, color: BLUE, align: 'right' });
  text(g, '1.5 V', pb.x - 30 * k, pb.y, { size: 12.5, color: '#3b4656', align: 'right' });
  const ps = loop.at(sw.s);
  text(g, '스위치', ps.x, ps.y - 34 * k, { size: 12.5, color: '#5c4a2a' });
  const pbu = loop.at(bulb.s);
  text(g, '전구', pbu.x + 42 * k, pbu.y + 30 * k, { size: 12.5, color: '#5c4a2a', align: 'left' });
  // 계수기
  ['A', 'B'].forEach(id => {
    const C = c.counters[id]; if (!C || vs.dragCounter === id) return;
    drawCounter(g, G, id, C.s * loop.L, vs.counterText[id], vs.counterBubble[id]);
  });
  if (vs.ghostCounter) drawCounterMark(g, vs.ghostCounter.x, vs.ghostCounter.y, true, vs.ghostCounter.id, k, vs.ghostCounter.ok);
  // 돋보기
  if (c.zoom) {
    const p = loop.at(c.zoomPos * loop.L), r = 22 * Math.max(0.85, k);
    // 깔때기
    const dx = Z.x - p.x, dy = Z.y - p.y, D = Math.hypot(dx, dy), a = Math.atan2(dy, dx), b = Math.asin(clampN((Z.R - r) / D, -1, 1));
    g.fillStyle = 'rgba(255,214,102,.22)'; g.beginPath();
    g.moveTo(p.x + r * Math.cos(a + Math.PI / 2 + b), p.y + r * Math.sin(a + Math.PI / 2 + b));
    g.lineTo(Z.x + Z.R * Math.cos(a + Math.PI / 2 + b), Z.y + Z.R * Math.sin(a + Math.PI / 2 + b));
    g.lineTo(Z.x + Z.R * Math.cos(a - Math.PI / 2 - b), Z.y + Z.R * Math.sin(a - Math.PI / 2 - b));
    g.lineTo(p.x + r * Math.cos(a - Math.PI / 2 - b), p.y + r * Math.sin(a - Math.PI / 2 - b)); g.closePath(); g.fill();
    g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.lineWidth = 3.5; g.strokeStyle = '#e09a12'; g.stroke();
    g.fillStyle = 'rgba(255,236,170,.25)'; g.fill();
    drawZoom(g, G, vs, p);
  } else {
    g.beginPath(); g.arc(Z.x, Z.y, Z.R, 0, 7); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill();
    g.setLineDash([8, 6]); g.lineWidth = 2; g.strokeStyle = '#b5c1cf'; g.stroke(); g.setLineDash([]);
    text(g, '🔍 돋보기를 켜면', Z.x, Z.y - 10, { size: 14, color: '#6b7686' });
    text(g, '전선 속을 크게 볼 수 있어요', Z.x, Z.y + 12, { size: 13, weight: 600, color: '#6b7686' });
  }
}
function drawCounterMark(g, x, y, vertical, id, k, ok = true, nrm = null) {
  const h = 30 * Math.max(0.85, k);
  g.save(); g.translate(x, y); if (!vertical) g.rotate(Math.PI / 2);
  g.setLineDash([4, 3]); g.strokeStyle = ok ? '#0f7a5a' : '#b23b2f'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, -h); g.lineTo(0, h); g.stroke(); g.setLineDash([]);
  g.restore();
  const lx = nrm ? x + nrm.x * (h + 12) : vertical ? x : x - h - 12, ly = nrm ? y + nrm.y * (h + 12) : vertical ? y - h - 12 : y;
  g.beginPath(); g.arc(lx, ly, 13, 0, 7); g.fillStyle = ok ? '#0f7a5a' : '#b23b2f'; g.fill();
  text(g, id, lx, ly + 0.5, { size: 14, color: '#fff' });
}
function drawCounter(g, G, id, s, txt, bub) {
  const { loop, k } = G, p = loop.at(s);
  drawCounterMark(g, p.x, p.y, p.ty === 0, id, k, true, { x: p.ty, y: -p.tx });
  if (!bub) return;
  pill(g, txt, bub.x, bub.y, { size: 12.5, bg: '#fff', fg: '#0f4f3c', border: '#7fc4ad' });
}
/** 계수기 말풍선 자리(고리 안쪽) */
export function counterBubbles(G, cs) {
  const { loop } = G, out = {};
  const ids = Object.keys(cs).filter(id => cs[id]);
  ids.forEach((id, j) => {
    const p = loop.at(cs[id].s * loop.L), inX = -p.ty, inY = p.tx;   // 안쪽 = 바깥 반대
    let x = p.x + inX * 74, y = p.y + inY * 40;
    if (p.ty !== 0) { x = p.x + inX * 92; y = p.y; }
    x = clampN(x, loop.l + 80, loop.r - 80); y = clampN(y, loop.t + 22, loop.b - 22);
    out[id] = { x, y };
  });
  if (out.A && out.B && Math.abs(out.A.y - out.B.y) < 28 && Math.abs(out.A.x - out.B.x) < 170) out.B.y += out.B.y > loop.cy ? -30 : 30;
  return out;
}
function drawZoom(g, G, vs, p) {
  const { Z } = G, R = Z.R, c = vs.c2;
  g.save();
  g.beginPath(); g.arc(Z.x, Z.y, R, 0, 7); g.fillStyle = '#fbf3e4'; g.fill(); g.clip();
  g.translate(Z.x, Z.y); g.rotate(Math.atan2(p.ty, p.tx));
  // 전선 속(금속)
  const sh = R * 0.62;
  const mg = g.createLinearGradient(0, -sh, 0, sh); mg.addColorStop(0, '#e9dff7'); mg.addColorStop(0.5, '#f6f1fc'); mg.addColorStop(1, '#e3d6f4');
  g.fillStyle = mg; g.fillRect(-R, -sh, 2 * R, 2 * sh);
  g.strokeStyle = WIRE; g.lineWidth = 4; g.beginPath(); g.moveTo(-R, -sh); g.lineTo(R, -sh); g.moveTo(-R, sh); g.lineTo(R, sh); g.stroke();
  // (+)전하 3줄 × 6개 (제자리, 아주 작은 떨림)
  const rp = Math.max(8, R * 0.075), t = vs.now / 1000;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
    const x = -R * 0.82 + (i + (row % 2) * 0.5) * R * 0.3, y = (row - 1) * sh * 0.62;
    const jx = vs.paused ? 0 : Math.sin(t * 9 + i * 1.7 + row) * 1.1, jy = vs.paused ? 0 : Math.cos(t * 8 + i + row * 2) * 1.1;
    g.beginPath(); g.arc(x + jx, y + jy, rp, 0, 7); g.fillStyle = '#f2a7a0'; g.fill(); g.strokeStyle = RED; g.lineWidth = 1.5; g.stroke();
    g.save(); g.translate(x + jx, y + jy); g.rotate(-Math.atan2(p.ty, p.tx)); text(g, '+', 0, 0.5, { size: rp * 1.6, weight: 900, color: RED }); g.restore();
  }
  // 전자 18개
  const re = Math.max(6, R * 0.055);
  vs.zoomE.forEach(e => {
    const x = (e.u - 0.5) * 2 * R, y = e.w * sh * 0.88;
    g.beginPath(); g.arc(x, y, re, 0, 7); g.fillStyle = BLUE; g.fill();
    if (vs.quality === 'high') {
      const sp = Math.hypot(e.vu, e.vw) || 1;
      g.strokeStyle = 'rgba(31,99,214,.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + (e.vu / sp) * (re + 2), y + (e.vw / sp) * (re + 2) * 0.88); g.lineTo(x + (e.vu / sp) * (re + 12), y + (e.vw / sp) * (re + 12) * 0.88); g.stroke();
    }
    g.save(); g.translate(x, y); g.rotate(-Math.atan2(p.ty, p.tx)); text(g, '−', 0, 0, { size: re * 1.7, weight: 900, color: '#fff' }); g.restore();
  });
  g.restore();
  g.beginPath(); g.arc(Z.x, Z.y, R, 0, 7); g.lineWidth = 6; g.strokeStyle = '#e09a12'; g.stroke();
  g.lineWidth = 2; g.strokeStyle = '#fff3c4'; g.stroke();
  // 이름표
  const msg = c.swClosed ? '전자들이 한 방향으로 움직인다' : '전자들이 불규칙하게 움직인다';
  pill(g, msg, Z.x, Z.y + R + 22, { size: 13.5, bg: c.swClosed ? '#e5eefc' : '#fff7e6', fg: c.swClosed ? '#0f4f9c' : '#8a5a0a', border: c.swClosed ? '#9dbbf0' : '#f0c070' });
  const ly = Z.y - R - 4;
  if (ly > 10) {
    g.beginPath(); g.arc(Z.x - 70, ly - 8, 6, 0, 7); g.fillStyle = '#f2a7a0'; g.fill(); g.strokeStyle = RED; g.lineWidth = 1.2; g.stroke();
    text(g, '(+)전하', Z.x - 60, ly - 8, { size: 12.5, align: 'left', color: RED });
    electron(g, Z.x + 18, ly - 8, 6);
    text(g, '전자', Z.x + 28, ly - 8, { size: 12.5, align: 'left', color: BLUE });
  }
}

/* ═════════════ ③ 물통 2개 ═════════════ */
function tank(g, x, yTop, yBot, w, h, cmPx, color = '#4aa3e8') {
  const ew = w / 2, eh = Math.max(5, w * 0.1);
  // 물
  if (h > 0.01) {
    const ys = yBot - h * cmPx;
    const wg = g.createLinearGradient(x - ew, 0, x + ew, 0);
    wg.addColorStop(0, 'rgba(56,140,220,.85)'); wg.addColorStop(0.45, 'rgba(120,190,245,.85)'); wg.addColorStop(1, 'rgba(46,120,200,.88)');
    g.fillStyle = wg; g.beginPath(); g.moveTo(x - ew, ys); g.lineTo(x - ew, yBot); g.ellipse(x, yBot, ew, eh, 0, Math.PI, 0, true); g.lineTo(x + ew, ys); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(x, ys, ew, eh, 0, 0, 7); g.fillStyle = 'rgba(170,215,250,.95)'; g.fill(); g.strokeStyle = 'rgba(40,110,190,.6)'; g.lineWidth = 1; g.stroke();
  }
  // 유리
  g.strokeStyle = 'rgba(90,120,150,.75)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x - ew, yTop); g.lineTo(x - ew, yBot); g.ellipse(x, yBot, ew, eh, 0, Math.PI, 0, true); g.lineTo(x + ew, yTop); g.stroke();
  g.beginPath(); g.ellipse(x, yTop, ew, eh, 0, 0, 7); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - ew + 6, yTop + 8, 5, yBot - yTop - 16);
}
function ruler(g, x, yBot, cmPx, side) {
  const len = 24 * cmPx;
  g.fillStyle = 'rgba(255,253,240,.95)'; g.fillRect(side < 0 ? x - 30 : x, yBot - len - 6, 30, len + 12);
  g.strokeStyle = '#b9a874'; g.lineWidth = 1; g.strokeRect(side < 0 ? x - 30 : x, yBot - len - 6, 30, len + 12);
  for (let c = 0; c <= 24; c += 2) {
    const y = yBot - c * cmPx, big = c % 6 === 0;
    g.strokeStyle = '#6d5f33'; g.beginPath();
    if (side < 0) { g.moveTo(x, y); g.lineTo(x - (big ? 10 : 6), y); } else { g.moveTo(x, y); g.lineTo(x + (big ? 10 : 6), y); }
    g.stroke();
    if (big) text(g, String(c), side < 0 ? x - 20 : x + 20, y, { size: 12, weight: 700, color: '#5a4d22' });
  }
  text(g, 'cm', side < 0 ? x - 15 : x + 15, yBot - len - 16, { size: 12, color: '#5a4d22' });
}
export function drawTanks(g, W, H, vs) {
  const G = geo3t(W, H), w = vs.c3, t = vs.now / 1000;
  const { bottom, top, cm, tw, xL, xR, pipeY, pumpX, overY } = G;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f4f8fc'); bg.addColorStop(1, '#e4ecf4');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#d6c7ad'; g.fillRect(0, bottom + 10, W, H - bottom - 10);
  const yTop = bottom - TANK_MAX * cm;
  // 펌프 관 (오른쪽 물통 → 왼쪽 물통 위)
  const pumpOn = w.pumpTank, pumping = pumpOn && w.clamp && !vs.paused;
  const pp = [[xR + tw / 2, pipeY - 8], [pumpX, pipeY - 8], [pumpX, overY], [xL, overY], [xL, yTop + 18]];
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); pp.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = pumpOn ? '#8fb7d8' : '#c3c9d0'; g.lineWidth = 12; g.stroke();
  g.strokeStyle = pumpOn ? '#e8f3fb' : '#eef0f2'; g.lineWidth = 7; g.stroke();
  if (pumping) { g.setLineDash([8, 10]); g.lineDashOffset = -t * 60; g.strokeStyle = '#3d8fdc'; g.lineWidth = 5; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
    g.fillStyle = 'rgba(70,150,230,.7)'; g.fillRect(xL - 3, yTop + 18, 6, Math.max(0, bottom - w.hL * cm - yTop - 18)); }
  // 펌프 상자
  const py = (pipeY + overY) / 2, pw = 58, ph = 52;
  rr(g, pumpX - pw / 2, py - ph / 2, pw, ph, 10); g.fillStyle = pumpOn ? '#3b6fb6' : '#9aa3ad'; g.fill();
  g.strokeStyle = pumpOn ? '#24508f' : '#7b838c'; g.lineWidth = 2; g.stroke();
  g.save(); g.translate(pumpX, py - 4); g.rotate(vs.pumpAng);
  g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(13, 4); g.stroke(); }
  g.restore();
  g.beginPath(); g.arc(pumpX, py - 4, 16, 0, 7); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.stroke();
  text(g, pumpOn ? '펌프 켜짐' : '펌프 꺼짐', pumpX, py + ph / 2 + 13, { size: 12.5, color: pumpOn ? '#24508f' : '#6b7686' });
  arrowHead(g, pumpX, overY + 24, -Math.PI / 2, 7, pumpOn ? '#3d8fdc' : '#b5bcc4');
  // 아래 관
  g.strokeStyle = '#9fb2c4'; g.lineWidth = 14; g.beginPath(); g.moveTo(xL + tw / 2 - 4, pipeY); g.lineTo(xR - tw / 2 + 4, pipeY); g.stroke();
  g.strokeStyle = 'rgba(80,160,230,.9)'; g.lineWidth = 9; g.stroke();
  const dh = w.hL - w.hR, flowing = w.clamp && Math.abs(dh) >= 0.05;
  if (flowing) {
    const dir = Math.sign(dh), sp = 20 + Math.abs(dh) * 9, x0 = xL + tw / 2, x1 = xR - tw / 2;
    for (let x = x0 + ((t * sp * dir) % 26 + 26) % 26; x < x1 - 4; x += 26) { if (Math.abs(x - (x0 + x1) / 2) < 22) continue; arrowHead(g, x, pipeY, dir > 0 ? 0 : Math.PI, 4.5, '#eaf6ff'); }
  }
  // 집게
  const cx = (xL + xR) / 2;
  g.save(); g.translate(cx, pipeY);
  if (w.clamp) { g.rotate(-0.5); g.fillStyle = '#e07b22'; rr(g, -6, -36, 12, 30, 4); g.fill(); g.fillStyle = '#9aa1ab'; g.fillRect(-9, -8, 18, 6); }
  else { g.fillStyle = '#d23b2f'; rr(g, -15, -14, 30, 28, 5); g.fill(); g.fillStyle = '#fff'; g.fillRect(-11, -2, 22, 4); }
  g.restore();
  text(g, w.clamp ? '집게 열림' : '집게 잠김', cx, pipeY - 44, { size: 12.5, color: w.clamp ? '#a0560a' : '#b23b2f' });
  // 물통
  tank(g, xL, yTop, bottom, tw, w.hL, cm);
  tank(g, xR, yTop, bottom, tw, w.hR, cm);
  ruler(g, xL - tw / 2 - 6, bottom, cm, -1);
  ruler(g, xR - tw / 2 - 6, bottom, cm, -1);
  // 물뿌리개
  const pour = vs.pourT > 0;
  g.save(); g.translate(xL + tw * 0.15, yTop - 34); g.rotate(pour ? 0.55 : 0.1);
  g.fillStyle = '#3aa37a'; rr(g, -42, -16, 40, 30, 6); g.fill();
  g.strokeStyle = '#3aa37a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-4, 6); g.lineTo(18, -6); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(-22, -18, 10, Math.PI, 0); g.stroke();
  g.restore();
  if (pour) { g.fillStyle = 'rgba(70,150,230,.75)'; for (let i = 0; i < 5; i++) { const yy = yTop - 26 + ((t * 160 + i * 18) % (bottom - w.hL * cm - yTop + 26)); g.beginPath(); g.arc(xL + tw * 0.32 + Math.sin(i) * 3, yy, 2.4, 0, 7); g.fill(); } }
  // 높이 표시
  const yl = bottom - w.hL * cm, yr = bottom - w.hR * cm;
  text(g, `${w.hL.toFixed(1)} cm`, xL, yTop - 8 - (pour ? 0 : 0), { size: 13, color: '#1d4f86', halo: '#f4f8fc' });
  text(g, `${w.hR.toFixed(1)} cm`, xR, yTop - 8, { size: 13, color: '#1d4f86', halo: '#f4f8fc' });
  text(g, '왼쪽 물통', xL, bottom + 24, { size: 13, color: '#4b3d22' });
  text(g, '오른쪽 물통', xR, bottom + 24, { size: 13, color: '#4b3d22' });
  // 높이차 치수선
  const mx = (xL + tw / 2 + xR - tw / 2) / 2 - 8;
  g.setLineDash([5, 4]); g.strokeStyle = '#d0473a'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(xL + tw / 2, yl); g.lineTo(mx + 12, yl); g.moveTo(xR - tw / 2 - 36, yr); g.lineTo(mx - 12, yr); g.stroke(); g.setLineDash([]);
  const adh = Math.abs(dh);
  if (adh >= 0.3) {
    g.strokeStyle = '#d0473a'; g.lineWidth = 2; g.beginPath(); g.moveTo(mx, yl); g.lineTo(mx, yr); g.stroke();
    arrowHead(g, mx, Math.min(yl, yr), -Math.PI / 2, 6, '#d0473a'); arrowHead(g, mx, Math.max(yl, yr), Math.PI / 2, 6, '#d0473a');
  }
  pill(g, `높이차 ${adh < 0.05 ? '0.0' : adh.toFixed(1)} cm`, mx, Math.min(yl, yr) - 22, { size: 12.5, bg: '#fff', fg: '#b23b2f', border: '#efb0a8' });
  pill(g, flowing ? (dh > 0 ? '물의 흐름 →' : '← 물의 흐름') : '흐르지 않음', cx, pipeY + 26, { size: 12.5, bg: flowing ? '#e5f1fc' : '#f2f4f7', fg: flowing ? '#0f4f9c' : '#6b7686', border: flowing ? '#9dbbf0' : '#cfd8e3' });
  if (pumpOn && !w.clamp) pill(g, '집게가 잠겨 있어 물이 돌지 못해요', pumpX - 20, overY + 26 + 30, { size: 12, bg: '#fff1e6', fg: '#8a3d0a', border: '#e9a46a', align: 'right' });
  return G;
}

/* ═════════════ ③ 물 흐름 장치 + 전기 회로 ═════════════ */
export function drawRig(g, W, H, vs) {
  const G = geo3r(W, H), w = vs.c3, t = vs.now / 1000;
  const { u, lo, wheel, pipeX, valve, pump } = G;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f4f8fc'); bg.addColorStop(1, '#e6edf4');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.7)'; rr(g, W * 0.55, 8, W * 0.43, H - 16, 14); g.fill(); g.strokeStyle = '#d6dde6'; g.lineWidth = 1; g.stroke();
  text(g, '(가) 물 흐름 모형', 12, 18, { size: 14, align: 'left', color: '#23439a' });
  text(g, '(나) 전기 회로', W * 0.57, 26, { size: 14, align: 'left', color: '#23439a' });
  const U = vs.rigU, flow = vs.rigFlow;   // 위 수조 수위(0~1), 흐름 세기(0~1)
  // 아래 수조
  const loLevel = lo.b - (lo.b - lo.t) * (0.35 + 0.4 * (1 - U));
  g.fillStyle = 'rgba(80,160,230,.75)'; g.fillRect(lo.l, loLevel, lo.r - lo.l, lo.b - loLevel);
  g.strokeStyle = '#5f7488'; g.lineWidth = 3; g.beginPath(); g.moveTo(lo.l, lo.t); g.lineTo(lo.l, lo.b); g.lineTo(lo.r, lo.b); g.lineTo(lo.r, lo.t); g.stroke();
  // 끌어 올리는 관
  const pumpOn = w.pumpRig, valveOpen = w.valve === 'open', lifting = pumpOn && valveOpen && !vs.paused;
  g.lineJoin = 'round';
  g.beginPath(); g.moveTo(lo.l + 6, lo.b - 12); g.lineTo(pipeX, lo.b - 12); g.lineTo(pipeX, u.t - 16); g.lineTo(u.l + 18, u.t - 16); g.lineTo(u.l + 18, u.t + 6);
  g.strokeStyle = '#9fb2c4'; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#eaf2f8'; g.lineWidth = 7; g.stroke();
  if (lifting) { g.setLineDash([7, 9]); g.lineDashOffset = t * 50; g.strokeStyle = '#3d8fdc'; g.lineWidth = 5; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
  arrowHead(g, pipeX, (u.t + valve.y) / 2, -Math.PI / 2, 8, lifting ? RED : '#c3c9d0');
  // 위 수조
  const uLevel = u.b - (u.b - u.t) * 0.85 * U;
  g.fillStyle = 'rgba(80,160,230,.8)'; g.fillRect(u.l, uLevel, u.r - u.l, u.b - uLevel);
  g.strokeStyle = '#5f7488'; g.lineWidth = 3; g.beginPath(); g.moveTo(u.l, u.t); g.lineTo(u.l, u.b); g.lineTo(u.r, u.b); g.lineTo(u.r, u.t); g.stroke();
  // 떨어지는 물
  const sx = u.r - 4, sy = u.b - 8;
  g.fillStyle = '#5f7488'; g.fillRect(u.r - 2, u.b - 14, 16, 8);
  if (flow > 0.02) {
    const tx = wheel.x - wheel.R * 0.55, ty = wheel.y - wheel.R * 0.9;
    g.strokeStyle = `rgba(70,150,230,${0.4 + 0.5 * flow})`; g.lineWidth = 3 + 7 * flow; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sx + 12, sy - 2); g.quadraticCurveTo(tx - 4, sy + 6, tx, ty); g.stroke();
    g.beginPath(); g.moveTo(wheel.x + wheel.R * 0.4, wheel.y + wheel.R); g.lineTo(wheel.x + wheel.R * 0.3, loLevel); g.stroke();
    g.fillStyle = '#eaf6ff'; for (let i = 0; i < 3; i++) { const k2 = ((t * 1.3 + i / 3) % 1); const x = sx + 12 + (tx - sx - 12) * k2, y = sy + (ty - sy) * k2 * k2; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
  }
  // 물레방아
  g.save(); g.translate(wheel.x, wheel.y); g.rotate(vs.wheelAng);
  g.strokeStyle = '#8a5a2a'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, wheel.R * 0.72, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(wheel.R * 0.72, 0); g.stroke(); g.fillStyle = '#c08a4e'; g.fillRect(wheel.R * 0.68, -3, wheel.R * 0.34, 10); }
  g.restore();
  g.beginPath(); g.arc(wheel.x, wheel.y, 6, 0, 7); g.fillStyle = '#5a3a1a'; g.fill();
  g.strokeStyle = '#7d5a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(wheel.x, wheel.y); g.lineTo(wheel.x + wheel.R * 0.2, lo.t - 2); g.stroke();
  // 펌프(바퀴 모양)
  g.beginPath(); g.arc(pump.x, pump.y, 22, 0, 7); g.fillStyle = pumpOn ? '#3b6fb6' : '#9aa3ad'; g.fill(); g.strokeStyle = pumpOn ? '#24508f' : '#7b838c'; g.lineWidth = 2; g.stroke();
  g.save(); g.translate(pump.x, pump.y); g.rotate(vs.pumpAng); g.strokeStyle = '#fff'; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 0); g.stroke(); }
  g.restore();
  // 밸브
  g.save(); g.translate(valve.x, valve.y);
  g.fillStyle = valveOpen ? '#2f9a5c' : '#d23b2f';
  g.beginPath(); g.moveTo(-14, -12); g.lineTo(14, 12); g.lineTo(14, -12); g.lineTo(-14, 12); g.closePath(); g.fill();
  g.strokeStyle = '#3b4656'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(valveOpen ? 22 : 0, valveOpen ? 0 : -22); g.stroke();
  g.fillStyle = '#3b4656'; g.beginPath(); g.arc(valveOpen ? 22 : 0, valveOpen ? 0 : -22, 5, 0, 7); g.fill();
  g.restore();
  // 이름표(물 흐름 쪽)
  const L1 = (s, x, y, al = 'left') => pill(g, s, x, y, { size: 12.5, bg: '#fff', fg: '#23439a', border: '#b9c8ea', align: al });
  L1(`펌프 ${pumpOn ? '켜짐' : '꺼짐'}`, pump.x + 28, pump.y);
  L1(`밸브 ${valveOpen ? '열림' : '잠김'}`, valve.x + 30, valve.y);
  L1('물레방아', wheel.x - wheel.R - 8, wheel.y + wheel.R * 0.2, 'right');
  L1('물의 흐름', (sx + wheel.x) / 2 + 8, u.b + 26, 'left');
  // 물의 높이차
  const hx = lo.r + 12;
  g.setLineDash([4, 4]); g.strokeStyle = '#d0473a'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(u.r + 16, uLevel); g.lineTo(hx + 6, uLevel); g.moveTo(lo.r, loLevel); g.lineTo(hx + 6, loLevel); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#d0473a'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, uLevel + 6); g.lineTo(hx, loLevel - 6); g.stroke();
  arrowHead(g, hx, uLevel + 2, -Math.PI / 2, 6, '#d0473a'); arrowHead(g, hx, loLevel - 2, Math.PI / 2, 6, '#d0473a');
  g.save(); g.translate(hx + 14, (uLevel + loLevel) / 2); g.rotate(-Math.PI / 2); text(g, '물의 높이차', 0, 0, { size: 12.5, color: '#b23b2f' }); g.restore();

  // (나) 전기 회로
  const { loop, k, sw, bulb, bat } = G, link = w.link;
  const batOn = link ? pumpOn : true, swClosed = link ? valveOpen : true, cur = link ? flow : 1;
  const comps = [sw, bulb, bat].sort((a, b) => a.s - b.s);
  comps.forEach((cp, i) => { const nx = comps[(i + 1) % 3]; strokeWire(g, loop, cp.s + cp.half, nx.s - nx.half, k); });
  if (cur > 0.02) {
    const n = 18, L = loop.L;
    for (let i = 0; i < n; i++) { const p = loop.at((i * L) / n - vs.rigPhase); g.globalAlpha = 0.35 + 0.65 * cur; electron(g, p.x, p.y, 3.8 * k); }
    g.globalAlpha = 1;
    for (let i = 0; i < 6; i++) currentArrow(g, loop, (i * L) / 6 + vs.rigPhase, 1, 15 * k + 3, Math.max(0.8, k));
  }
  inFrame(g, loop.at(sw.s), () => drawSwitch(g, sw.half * 2, k, swClosed ? 0 : 1));
  inFrame(g, loop.at(bulb.s), () => drawBulb(g, bulb.half * 2, k, cur, vs.quality));
  inFrame(g, loop.at(bat.s), () => drawBattery(g, bat.half * 2, k, false, !batOn));
  const pb = loop.at(bat.s);
  text(g, '(+)', pb.x - 24 * k - 4, pb.y - bat.half + 6, { size: 13, color: RED, align: 'right' });
  text(g, '(−)', pb.x - 24 * k - 4, pb.y + bat.half - 6, { size: 13, color: BLUE, align: 'right' });
  pill(g, batOn ? '1.5 V' : '전압 없음', pb.x - 24 * k - 2, pb.y, { size: 12, bg: batOn ? '#fff' : '#f2f4f7', fg: batOn ? '#3b4656' : '#8a96a6', border: '#cfd8e3', align: 'right' });
  if (link) {
    pill(g, '🔗 연동 보기', loop.cx, H - 22, { size: 13, bg: '#e8f7ee', fg: '#1f6a3c', border: '#8fcca6' });
  } else {
    text(g, '대응표를 모두 맞히면 [연동 보기]가 열려요', loop.cx, H - 22, { size: 12.5, weight: 600, color: '#6b7686' });
  }
  return G;
}

/* 부품 상자 아이콘(DOM 단추 안 작은 캔버스) */
export function drawTrayIcon(cv, kind) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = 64, h = 34;
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  partIcon(g, kind, w / 2, h / 2 + (kind === 'switch' ? 4 : 0), 0.5);
}
