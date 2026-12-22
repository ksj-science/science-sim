// 기체의 온도와 부피 관계 — ① 빨대 실험 ② 피스톤 입자 모형 ③ 오줌싸개 인형 ④ 드라이아이스와 풍선 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import '../../lib/stage-icons.js';
import { rand, FX } from '../../lib/gas.js';
import { Cylinder } from '../../lib/gas-cylinder.js';
import { GasView, FLOOR } from '../../lib/gas-view.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.deskWide = .86; W.deskTall = .8; W.size();
const vw = new GasView(W), P = (x, y) => vw.P(x, y), U = (x, y) => vw.U(x, y), HOT = '#C2412D', GAS = '#2f8fe0', AIR = '#1FA08A';

/* ───────── 상태 ───────── */
const TS = [50, 45, 40, 35, 30, 25], LT = (t) => 80 * (273 + t) / 323, R1 = (v) => Math.round(v * 10) / 10;   // 빨대 속 기체의 눈금 수(압력 일정, 50 ℃에서 80.0)
const OTHER = [['#7A5AA8', [70, 69, 67.7, 66.8, 65.6, 64.6]], ['#B07A12', [60, 59, 58.2, 57.1, 56.3, 55.4]]];       // 다른 모둠(가상 자료)
const KEYT = [0, 273, 546], ROW = [['count', '입자의 수', 'same'], ['size', '입자의 크기', 'same'], ['speed', '입자의 빠르기', 'up'], ['volume', '기체의 부피', 'up']], TL = [['up', 'up', '커진다'], ['same', 'eq', '그대로'], ['down', 'down', '작아진다']];
const fresh = () => ({ g: 'g1', fixed: false, T: 60, marks: [], rec: [], line: false, share: false, rel: '', relTries: 0, t2: 273, snaps: [], lens: false, lo: 0, hi: 0, ans: {}, modelTries: 0, place: 'tray', aT: 20, n: 1, w: 0, hot: false, cold: false, sq: false, why: 0, whyTries: 0, bT: 20, bin: false, ice: false, warm: false });
let S = fresh(), spoken = '', fx = new FX();

/* ───────── ① 빨대 실험 ───────── */
let pen = 0, ruler = 84, stay = 0, grow = 1;
const V0 = 72.5, V1 = 85;
const gbox = () => { const t = W.tall, s = t ? Math.min(W.W - 170, (W.H - W.top) * .5) : Math.min(W.W * .47, W.H - W.top - 34); return t ? { x: W.W / 2 - s / 2, y: W.top + 26, w: s, h: s } : { x: W.W * .5, y: W.top + 6, w: W.W * .47, h: s }; };
const rig = () => { const t = W.tall, g = gbox(), k = W.k, y0 = t ? g.y + g.h + 40 : W.top + 30, y1 = t ? W.H - 54 : W.ty + 24 * k; return { x: W.W * (t ? .13 : .085), y0, y1, w: 84 * k, Y: (v) => y1 - 14 * k - (y1 - y0 - 30 * k) * v / 100 }; };
const zoom = () => { const t = W.tall, g = gbox(), y = t ? g.y + g.h + 34 : W.top, h = t ? W.H - 44 - y : W.H - 34 - y, x = W.W * (t ? .27 : .165), w = W.W * (t ? .66 : .3); return { x, y, w, h, Y: (v) => y + h - 22 - (h - 74) * (v - V0) / (V1 - V0), V: (q) => V0 + (y + h - 22 - q) / (h - 74) * (V1 - V0), sx: x + w * .34, sw: Math.min(96, w * .22) }; };
const chart = () => ({ ...gbox(), tMax: 60, lo: 50, hi: 85, xStep: 10, yStep: 5, yName: '빨대 속 기체의 눈금 수(개)', xName: '온도(℃)' }), goal = () => TS[S.marks.length], drop1 = () => (S.fixed ? LT(S.T) - (1 - grow) * 9.6 : 72.6);
const mid = () => { const z = zoom(); return { x: z.x + z.w * .5, y: W.tall ? z.y + z.h * .5 : W.ty - 60 * W.k }; }, strawHome = mid, penHome = () => { const z = zoom(); return { x: z.x + z.w - 44, y: z.Y(75.5) }; }, rulerAt = () => { const z = zoom(); return { x: z.x + z.w - 44, y: z.Y(ruler) }; }, ready = () => S.fixed && grow >= 1 && goal() !== undefined && S.T <= goal() + .001;
const drawAt = () => { const m = W.graphXY(chart()), t = clamp(pen || 25, 25, 50); return { x: m.X(t), y: m.Y(LT(t)) }; }, tile = (i, n = 0) => { const q = mid(); return { x: q.x + (i - 1) * 118 * Math.max(.9, W.k), y: q.y + n }; }, relSlot = () => { const m = W.graphXY(chart()); return { x: m.X(15), y: m.Y(78.5), r: 38 * Math.max(.9, W.k) }; };
const next = () => TS.find((t) => !S.rec.includes(t));
function g1(V, dt, d, k) {
  const r = rig(), z = zoom(), g = chart(), m = W.graphXY(g), all = S.marks.length === 6, reading = all && next() !== undefined, showZ = S.fixed && !(all && !reading);
  if (S.fixed && grow < 1) grow = Math.min(1, grow + dt / 1.6); else if (S.fixed && !all && S.T > goal()) { const o = S.T; S.T = Math.max(goal(), S.T - dt * 3.6); if (S.T === goal() && o > S.T) { sound.ding(); push(); } }
  if (reading) { const h = S.marks.find((t) => !S.rec.includes(t) && Math.abs(LT(t) - ruler) < .22); if (h) { stay += dt; if (stay > .28) { stay = 0; S.rec.push(h); S.rec.sort((a, b) => b - a); sound.tick(.7); push(); } } else stay = 0; }
  const L = drop1(), line = [], hitT = S.marks.find((t) => Math.abs(LT(t) - ruler) < .25); const to = S.line ? 50 : pen; for (let t = 25; t <= to + .01; t += 1) line.push([t, LT(t)]);
  g.series = [...(S.share ? OTHER.map(([col, a]) => ({ col, p: a.map((v, i) => [TS[i], v]).reverse() })) : []), ...(line.length > 1 ? [{ col: HOT, p: line }] : [])];
  V.back = (c) => {
    // 실린더·빨대
    W.shadow(r.x, r.y1, r.w * .9); const x0 = r.x - r.w / 2, tube = (x, y0, y1, w) => { c.beginPath(); c.roundRect(x - w / 2, y0, w, y1 - y0, 8); };
    tube(r.x, r.y0 + 24 * k, r.y1 - 6 * k, r.w); c.fillStyle = 'rgba(147,197,212,.75)'; c.fill();
    if (S.fixed) { const w = 20 * k; c.fillStyle = '#fff'; c.fillRect(r.x - w / 2, r.y0 - 22 * k, w, r.Y(0) - r.y0 + 22 * k); c.fillStyle = '#2F6FC2'; c.fillRect(r.x - w / 2, r.Y(L + 3.5), w, r.Y(L) - r.Y(L + 3.5)); c.strokeStyle = SUB; c.lineWidth = 2.5; c.strokeRect(r.x - w / 2, r.y0 - 22 * k, w, r.Y(0) - r.y0 + 22 * k); c.fillStyle = SUB; c.fillRect(r.x - w / 2 - 4 * k, r.Y(0) - 4 * k, w + 8 * k, 10 * k); }
    tube(r.x, r.y0, r.y1, r.w); c.strokeStyle = '#fff'; c.lineWidth = 7 * k; c.stroke(); tube(r.x, r.y0, r.y1, r.w); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = SUB; c.beginPath(); c.roundRect(x0 - 14 * k, r.y1 - 6 * k, r.w + 28 * k, 14 * k, 5); c.fill();
    c.strokeStyle = INK; c.fillStyle = INK; c.font = W.font(14, 700); c.textAlign = 'right'; c.textBaseline = 'middle'; for (let v = 0; v <= 100; v += 5) { c.lineWidth = v % 10 ? 1 : 2; c.beginPath(); c.moveTo(x0, r.Y(v)); c.lineTo(x0 + (v % 10 ? 10 : 17) * k, r.Y(v)); c.stroke(); if (v % 20 === 0) c.fillText(v, x0 - 8, r.Y(v)); }
    if (S.T > 45) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5 * k; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const p = (W.t * .3 + i / 2) % 1, x = r.x + (i ? 26 : -26) * k, y = r.y0 + 10 * k - p * 26 * k; c.globalAlpha = Math.sin(p * Math.PI); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6 * k, y - 9 * k, x, y - 18 * k); c.stroke(); } c.globalAlpha = 1; }
    if (showZ) {   // 크게 본 눈금
      c.strokeStyle = INK; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(r.x + r.w / 2, r.Y(V1)); c.lineTo(z.x, z.y + 40); c.moveTo(r.x + r.w / 2, r.Y(V0)); c.lineTo(z.x, z.y + z.h - 14); c.stroke(); c.setLineDash([]);
      c.fillStyle = INK; c.beginPath(); c.roundRect(z.x - 7, z.y - 7, z.w + 14, z.h + 14, 24); c.fill(); c.fillStyle = '#E4F1F5'; c.beginPath(); c.roundRect(z.x, z.y, z.w, z.h, 18); c.fill(); c.save(); c.clip();
      const a = z.sx - z.sw / 2, y0 = z.y + 46; c.fillStyle = '#fff'; c.fillRect(a, y0, z.sw, z.h); const yb = z.Y(L), yt = Math.max(y0, z.Y(L + 1.7)); if (yb > y0) { c.fillStyle = '#2F6FC2'; c.fillRect(a, yt, z.sw, Math.max(0, yb - yt)); } c.strokeStyle = SUB; c.lineWidth = 5; c.beginPath(); c.moveTo(a, y0); c.lineTo(a, z.y + z.h); c.moveTo(a + z.sw, y0); c.lineTo(a + z.sw, z.y + z.h); c.stroke();
      c.strokeStyle = INK; c.fillStyle = INK; c.font = W.font(16, 700); c.textAlign = 'right'; for (let v = 73; v <= 84; v++) { c.lineWidth = 2.5; c.beginPath(); c.moveTo(a - 26, z.Y(v)); c.lineTo(a - 4, z.Y(v)); c.stroke(); c.fillText(v, a - 32, z.Y(v)); } c.lineWidth = 1; for (let v = 73.5; v < 84; v++) { c.beginPath(); c.moveTo(a - 16, z.Y(v)); c.lineTo(a - 4, z.Y(v)); c.stroke(); }
      const bx = a + z.sw; c.textAlign = 'left'; S.marks.forEach((t) => { const y = z.Y(LT(t)), on = S.rec.includes(t); c.strokeStyle = on ? MAIN : INK; c.lineWidth = 4; c.beginPath(); c.moveTo(a, y); c.lineTo(bx + 14, y); c.stroke(); c.fillStyle = on ? MAIN : INK; c.fillText(`${t} ℃${on ? `  ${R1(LT(t)).toFixed(1)}개` : ''}`, bx + 20, y); });
      const q = kit.held('pen') ? kit.d.y : reading ? z.Y(ruler) : 0; if (q) { c.strokeStyle = TOOL; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(a - 26, q); c.lineTo(a + z.sw + 12, q); c.stroke(); c.setLineDash([]); } c.restore();
    }
    W.graph(g); S.rec.forEach((t) => { c.fillStyle = INK; c.beginPath(); c.arc(m.X(t), m.Y(LT(t)), 7 * Math.max(.9, k), 0, TAU); c.fill(); c.font = W.font(14, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(R1(LT(t)).toFixed(1), m.X(t), m.Y(LT(t)) + (TS.indexOf(t) % 2 ? 20 : -20)); });
    c.fillStyle = '#fff'; c.fillRect(m.X(0) - 8, m.Y(51.6) - 5, 16, 10); c.strokeStyle = SUB; c.lineWidth = 2; [-5, 5].forEach((q) => { const y = m.Y(51.6) + q; c.beginPath(); c.moveTo(m.X(0) - 10, y); c.quadraticCurveTo(m.X(0) - 5, y - 6, m.X(0), y); c.quadraticCurveTo(m.X(0) + 5, y + 6, m.X(0) + 10, y); c.stroke(); });
  };
  kit.label('T', Math.max(r.x, 62), W.tall ? r.y1 + 10 : r.y1 + 14 * k, 'pill', `물 ${S.T.toFixed(1)} ℃`);
  if (!S.fixed) { const h = kit.held('straw') ? d : strawHome(), q = { x: r.x, y: r.Y(62) }; V.rings.push({ ...q, r: 36 * k, hot: d && near(d, q) }); V.tools.push({ ...h, r: Math.max(46, 62 * k), art: 'straw', held: kit.held('straw') }); if (!d) kit.label('st', h.x, h.y + Math.max(46, 62 * k) + 8, 'name', '한쪽 끝을 막은 빨대'); return; }
  if (showZ) kit.label('zz', z.x + z.w / 2, z.y + 7, 'name', reading ? (hitT ? `${hitT} ℃일 때 <b>${R1(LT(hitT)).toFixed(1)}개</b>` : `노란 선의 눈금 <b>${ruler.toFixed(1)}</b>`) : ready() ? '파란 방울의 <b>아래쪽 끝</b>에 표시해요' : grow < 1 ? '빨대 속 공기가 데워져요' : '물이 식는 중');
  if (!all) { if (ready()) V.tools.push({ ...(kit.held('pen') ? { x: penHome().x, y: d.y } : penHome()), r: 34, art: 'pen', held: kit.held('pen') }); }
  else if (reading) V.tools.push({ ...rulerAt(), r: 34, art: 'ud', held: kit.held('ruler') });
  else if (!S.line) V.tools.push({ ...drawAt(), r: Math.max(28, 32 * k), art: 'pen', held: kit.held('draw') });
  else if (!S.share) { const h = kit.held('sheet') ? d : mid(), R = Math.max(40, 52 * k); V.tools.push({ ...h, r: R, art: 'sheet', held: kit.held('sheet') }); if (!kit.held('sheet')) kit.label('sh', h.x, h.y + R + 6, 'name', '다른 모둠의 그래프'); }
  else { const q = relSlot(); kit.label('rl', q.x + (W.tall ? 48 : 34), q.y - q.r - 34, 'name', '온도가 높을수록 부피(눈금 수)는'); if (S.rel === 'up') { V.tools.push({ ...q, art: 'up', fixed: true }); kit.label('rk', q.x, q.y + q.r + 6, 'name', '커진다'); } else { V.rings.push({ ...q, hot: d && near(d, q) }); TL.forEach(([, a, t], i) => tileTool(V, d, i, a, t, tile(i), Math.max(34, 40 * k))); } }
}
const tileTool = (V, d, i, a, t, q, R) => { const h = kit.held('t' + i) ? d : q; V.tools.push({ ...h, r: R, art: a, held: kit.held('t' + i) }); kit.label('tl' + i, q.x, q.y + R + 5, 'name', t); };

/* ───────── ② 피스톤 입자 모형 ───────── */
const CY = { x0: 270, x1: 500, bot: 540, lpx: 128 }, TH = { x: 130, y0: 520, y1: 150 }, tY = (t) => TH.y0 + (TH.y1 - TH.y0) * t / 546, lensHome = { x: 700, y: 440 }, SN = [595, 701, 807], slot = (i) => ({ x: 572 + i * 86, y: 352, r: 30 }), tile2 = (i) => ({ x: 600 + i * 100, y: 500 });
let cyl = null, calm = 0, trail = [], hits = 0;
const eqV = () => 3 * (273 + S.t2) / 819, eq2 = () => S.snaps.length === 3 && S.lens && S.lo >= 3 && S.hi >= 3;
function initCyl() { cyl = new Cylinder({ ...CY, n: 200, r: 4.5, vMax: 3, spd: 1.5, M: 16, cf: 3, tp: true }); cyl.setT((273 + S.t2) / 819); cyl.y = cyl.yFor(eqV()); cyl.fill(); cyl.parts.forEach((p) => { const s = Math.sqrt((273 + S.t2) / 819); p.vx *= s; p.vy *= s; }); calm = 0; trail = []; fx.clear(); }
function mini(c, s, x, bot) { const f = .37, w = (CY.x1 - CY.x0) * f; c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - w / 2, bot - 160, w, 160); c.fillStyle = GAS; c.beginPath(); s.p.forEach(([a, b]) => { const X = x - w / 2 + a * f, Y = bot - b * f; c.moveTo(X + 1.9, Y); c.arc(X, Y, 1.9, 0, TAU); }); c.fill(); c.fillStyle = SUB; c.fillRect(x - w / 2 + 2, bot - s.h * f - 8, w - 4, 8); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w / 2, bot - 160); c.lineTo(x - w / 2, bot); c.lineTo(x + w / 2, bot); c.lineTo(x + w / 2, bot - 160); c.stroke(); }
function g2(V, dt, d) {
  for (let q = 0; q < 2; q++) cyl.step(dt / 2, 1, (p) => { if (++hits % 3 === 0 && fx.sp.length < 60) fx.add({ x: p.x, y: cyl.y, nx: 0, ny: -1 }, HOT, false, .3 + 1.1 * (273 + S.t2) / 819); });
  calm = Math.abs(cyl.vol() - eqV()) / eqV() < .08 ? calm + dt : Math.max(0, calm - dt); const key = KEYT.find((t) => t === S.t2);
  if (key !== undefined && calm > .7 && !S.snaps.some((s) => s.t === key)) { S.snaps.push({ t: key, h: Math.round(CY.bot - cyl.y), p: cyl.parts.map((p) => [Math.round(p.x - CY.x0), Math.round(CY.bot - p.y)]) }); sound.ding(); push(); }
  if (S.lens) { const p = cyl.parts[0]; trail.push([p.x, p.y]); if (trail.length > 60) trail.shift(); const o = [S.lo, S.hi].map(Math.floor).join(); if (S.t2 <= 100) S.lo = Math.min(3, S.lo + dt); if (S.t2 >= 446) S.hi = Math.min(3, S.hi + dt); if ([S.lo, S.hi].map(Math.floor).join() !== o) { sound.tick(.5); if (S.lo >= 3 && S.hi >= 3) push(); } }
  V.back = (c) => {
    vw.begin(c); const l = CY.x0 - 8, w = CY.x1 - CY.x0 + 16, f = S.t2 / 546; W.shadow(385, FLOOR, 170); c.fillStyle = 'rgba(255,255,255,.72)'; c.fillRect(l, 110, w, CY.bot - 110);
    c.fillStyle = GAS; c.beginPath(); cyl.parts.forEach((p) => { c.moveTo(p.x + 4.5, p.y); c.arc(p.x, p.y, 4.5, 0, TAU); }); c.fill();
    if (S.lens && trail.length > 1) { const p = cyl.parts[0]; c.strokeStyle = HOT; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); trail.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); c.fillStyle = HOT; c.beginPath(); c.arc(p.x, p.y, 7, 0, TAU); c.fill(); }
    c.fillStyle = SUB; c.beginPath(); c.roundRect(l + 5, cyl.y - 18, w - 10, 18, 4); c.fill(); const im = wt(); if (im) c.drawImage(im, 385 - 29, cyl.y - 72, 58, 58);
    c.strokeStyle = '#fff'; c.lineWidth = 10; c.lineJoin = 'round'; c.beginPath(); c.moveTo(l, 110); c.lineTo(l, CY.bot + 6); c.lineTo(l + w, CY.bot + 6); c.lineTo(l + w, 110); c.stroke(); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 2; c.stroke(); fx.draw(c, true);
    c.fillStyle = `rgb(${Math.round(90 + 150 * f)},${Math.round(130 - 60 * f)},${Math.round(190 - 150 * f)})`; c.beginPath(); c.roundRect(l - 14, CY.bot + 12, w + 28, 12, 6); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(TH.x - 13, TH.y1 - 20, 26, TH.y0 - TH.y1 + 44, 13); c.fill(); c.strokeStyle = SUB; c.lineWidth = 3; c.stroke(); c.fillStyle = HOT; c.beginPath(); c.roundRect(TH.x - 6, tY(S.t2), 12, TH.y0 + 14 - tY(S.t2), 6); c.fill(); KEYT.forEach((t) => { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(TH.x - 30, tY(t)); c.lineTo(TH.x - 16, tY(t)); c.stroke(); });
    KEYT.forEach((t, i) => { const s = S.snaps.find((q) => q.t === t); if (s) mini(c, s, SN[i], 240); else { c.setLineDash([7, 7]); c.strokeStyle = SUB; c.lineWidth = 2.5; c.strokeRect(SN[i] - 42, 80, 84, 160); c.setLineDash([]); } }); c.restore();
  };
  KEYT.forEach((t, i) => { const q = P(TH.x - 62, tY(t) - 14 / vw.s), e = P(SN[i], 247); kit.label('k' + i, q.x, q.y, 'name', `${t}`); kit.label('s' + i, e.x, e.y, 'name', `${t} ℃`); }); const q = P(TH.x, 78); kit.label('t', q.x, q.y, 'pill', `${Math.round(S.t2)} ℃`); const e = P(385, 568); kit.label('n', e.x, e.y, 'name', '누르는 힘은 늘 같아요');
  if (S.ans.volume !== 'up' || !modelOk()) { if (S.snaps.length < 3 || S.lens) V.tools.push({ ...P(TH.x, tY(S.t2)), r: Math.max(28, 34 * vw.s), art: 'ud', held: kit.held('heat') }); }
  if (S.snaps.length === 3) {
    if (!S.lens) { const h = kit.held('lens') ? d : P(lensHome.x, lensHome.y); V.tools.push({ ...h, r: Math.max(32, 42 * vw.s), art: 'glass', held: kit.held('lens') }); }
    else if (!eq2()) [['0 ℃ 쪽에서', S.lo], ['546 ℃ 쪽에서', S.hi]].forEach(([t, v], i) => { const q = P(620 + i * 170, 400); kit.label('w' + i, q.x, q.y, 'name', `${t}<br><b>${v >= 3 ? '✓' : `${Math.floor(v)}초`}</b> / 3초`); });
    else { const h = P(701, 288); kit.label('mh', h.x, h.y, 'name', '온도가 높아지면'); ROW.forEach(([id, t], i) => { const o = slot(i), q = P(o.x, o.y), b = P(o.x, o.y + o.r + 4); kit.label('r' + i, b.x, b.y, 'name', t.replace('의 ', '의<br>')); if (S.ans[id]) V.tools.push({ ...q, r: o.r * vw.s, art: TL.find((a) => a[0] === S.ans[id])[1], fixed: true }); else V.rings.push({ ...q, r: o.r * vw.s, hot: d && slotAt(d) === i }); }); if (!modelOk()) TL.forEach(([, a, t], i) => { const q = tile2(i); tileTool(V, d, i, a, ['커진다', '그대로', '작아진다'][i], P(q.x, q.y), 30 * vw.s); }); }
  }
  kit.note('입자는 실제보다 훨씬 크게, 수는 훨씬 적게 그렸어요. 빨간 표시는 입자가 피스톤에 충돌하는 세기예요(차이를 크게 나타냄).');
}
const wt = () => (ART.weight.complete && ART.weight.width ? ART.weight : null), modelOk = () => ROW.every(([id, , a]) => S.ans[id] === a), slotAt = (d) => { const u = U(d.x, d.y); return ROW.findIndex(([id], i) => !S.ans[id] && Math.hypot(u.x - slot(i).x, u.y - slot(i).y) < 46); };

/* ───────── ③ 오줌싸개 인형 ───────── */
const TUB = { hot: { x: 150, T: 80, col: 'rgba(224,150,120,.55)' }, cold: { x: 410, T: 10, col: 'rgba(110,175,215,.6)' } }, TRAY = { x: 660, y: 448 }, KH = { x: 520, y: 170 }, DY = 432;
let bits = [], pour = 0, bub = [], jet = 0, spill = 0; const lvl = () => 86 - S.w / .2 * 60;
const inDoll = (x, y, q = 7) => (Math.hypot(x, y + 52) < 44 - q || (x / (40 - q)) ** 2 + ((y - 36) / (52 - q)) ** 2 < 1) && y < lvl() - q + 3;
const dollAt = () => (kit.held('doll') ? U(kit.d.x, kit.d.y) : S.place === 'tray' ? TRAY : { x: TUB[S.place].x, y: DY });
function initDoll() { bits = Array.from({ length: 24 }, () => { let x, y; do { x = rand(-40, 40); y = rand(-90, 80); } while (!inDoll(x, y)); const a = rand(0, TAU); return { x, y, u: Math.cos(a), v: Math.sin(a) }; }); pour = 0; bub = []; jet = 0; }
function g3(V, dt, d) {
  const held = kit.held('doll'), tub = !held && TUB[S.place], q = dollAt(), o = S.w, n0 = S.n; jet = Math.max(0, jet - dt * 3);
  if (tub) S.aT += (tub.T - S.aT) * (1 - Math.exp(-dt / .9)); if (pour > 0) { pour -= dt; S.aT += (80 - S.aT) * (1 - Math.exp(-dt / 1.1)); }
  let v = S.n * (273 + S.aT) / 293; if (tub) { if (v > 1) { S.n = 293 / (273 + S.aT); v = 1; } S.w = 1 - v; } else if (v > 1 - S.w) { S.w = Math.max(0, 1 - v); if (S.w === 0) S.n = Math.min(S.n, 293 / (273 + S.aT)); }
  if (n0 - S.n > 0 && tub) { spill += (n0 - S.n) * 150; while (spill > 1) { spill--; bub.push({ x: q.x + 26, y: q.y + 72, r: rand(4, 8) }); sound.bubble && Math.random() < .4 && sound.bubble(); } } if (o - S.w > 0 && !tub) jet = clamp((o - S.w) / dt * 14, .35, 1);
  bub = bub.filter((b) => { b.y -= 120 * dt; b.x += Math.sin(b.y * .1) * .8; return b.y > 325; });
  if (!S.hot && S.aT > 74) { S.hot = true; sound.chime(); push(); } if (S.hot && !S.cold && S.w > .165) { S.cold = true; sound.chime(); push(); } if (S.cold && !S.sq && S.place === 'tray' && S.w < .02) { S.sq = true; pour = 0; sound.chime(); push(); }
  const sp = 26 + S.aT * 1.5, N = Math.round(24 * S.n); bits.forEach((p, i) => { if (i >= N) return; const x = p.x + p.u * sp * dt, y = p.y + p.v * sp * dt; if (inDoll(x, y)) { p.x = x; p.y = y; } else { const a = rand(0, TAU); p.u = Math.cos(a); p.v = Math.sin(a); if (!inDoll(p.x, p.y)) { p.x *= .96; p.y += (-20 - p.y) * .06; } } });
  V.back = (c) => {
    vw.begin(c); for (const i in TUB) { const t = TUB[i]; W.shadow(t.x, FLOOR, 130); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.roundRect(t.x - 110, 290, 220, FLOOR - 292, 16); c.fill(); }
    W.shadow(700, FLOOR, 160); c.fillStyle = SUB; c.beginPath(); c.roundRect(560, FLOOR - 14, 290, 14, 6); c.fill(); c.beginPath(); c.roundRect(TRAY.x - 44, FLOOR - 26, 88, 14, 5); c.fill();
    if (jet > 0) { const x = q.x + 28, y = q.y + 72, R = 60 + 90 * jet; c.strokeStyle = '#4C9BC9'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + R * .7, y - 22, x + R, FLOOR - 16); c.stroke(); }
    doll(c, q.x, q.y, N, !why3() && !pour && S.place !== undefined && canDoll());
    if (pour > 0) { c.strokeStyle = 'rgba(224,130,95,.8)'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x - 34, q.y - 160); c.quadraticCurveTo(q.x - 14, q.y - 150, q.x - 8, q.y - 100); c.stroke(); [[-1, 48], [1, 48]].forEach(([s, r]) => { c.beginPath(); c.arc(q.x, q.y - 52, r, s < 0 ? Math.PI : 0, -Math.PI / 2, s > 0); c.stroke(); }); }
    for (const i in TUB) { const t = TUB[i]; c.fillStyle = t.col; c.beginPath(); c.roundRect(t.x - 106, 322, 212, FLOOR - 328, [0, 0, 14, 14]); c.fill(); if (i === 'cold') [[-60, -10], [52, 8]].forEach(([a, b]) => { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.roundRect(t.x + a - 18, 318 + b * .4 - 8, 36, 30, 6); c.fill(); }); else { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 6; c.lineCap = 'round'; for (let j = 0; j < 3; j++) { const p = (W.t * .3 + j / 3) % 1, x = t.x + (j - 1) * 60, y = 312 - p * 40; c.globalAlpha = Math.sin(p * Math.PI); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 12, x, y - 24); c.stroke(); } c.globalAlpha = 1; } c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.roundRect(t.x - 110, 290, 220, FLOOR - 292, 16); c.stroke(); }
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.fillStyle = 'rgba(255,255,255,.6)'; bub.forEach((b) => { c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.stroke(); }); c.restore();
  };
  const lab = (id, x, y, cls, t) => { const e = P(x, y); kit.label(id, e.x, e.y, cls, t); }; lab('h', 150, 566, 'pill', '뜨거운 물 80 ℃'); lab('c', 410, 566, 'pill', '찬물 10 ℃'); lab('a', 700, 566, 'pill', `인형 속 공기 ${Math.round(S.aT)} ℃`);
  if (S.w > .02) lab('w', 790, 330, 'name', `인형 속 물 <b>${Math.round(S.w * 100)}%</b>`);
  if (S.cold && !S.sq && S.place === 'tray' && !held && pour <= 0) { V.rings.push({ ...P(TRAY.x, TRAY.y - 170), r: 40 * vw.s, hot: d && near(d, P(TRAY.x, TRAY.y - 170)) }); const h = kit.held('kettle') ? d : P(KH.x, KH.y); V.tools.push({ ...h, r: Math.max(34, 46 * vw.s), art: 'kettle', held: kit.held('kettle') }); } else if (pour > 0) V.tools.push({ ...P(TRAY.x - 10, TRAY.y - 190), r: 38 * vw.s, art: 'kettle', fixed: true });
  if (why3()) flags(V, d, F3, S.why, 3);
  kit.note(why3() ? '' : '인형 속 입자는 크게 그리고, 빠르기의 차이도 크게 나타냈어요.');
}
const why3 = () => S.sq, canDoll = () => !S.hot || !S.cold || S.place !== 'tray', F3 = [[130, '뜨거운 물이<br>속으로 들어가서'], [390, '공기 입자가<br>하나하나 커져서'], [650, '속 공기의 부피가<br>커져서']].map(([x, t]) => ({ x: x + 0, y: 130, t })), flagHome = { x: 815, y: 200 };
function flags(V, d, F, ans, good) { F.forEach((o, i) => { if (ans === good && i !== good - 1) return; const q = P(o.x, o.y), e = P(o.x, o.y + 44); if (ans !== good) V.rings.push({ ...q, r: 38 * vw.s, hot: d && near(d, q) }); kit.label('f' + i, e.x, e.y, 'name', o.t); }); const o = F[good - 1], f = ans === good ? P(o.x, o.y) : kit.held('flag') ? d : P(flagHome.x, flagHome.y); V.tools.push({ ...f, r: Math.max(30, 40 * vw.s), art: 'flag', held: kit.held('flag'), fixed: ans === good }); }
function doll(c, x, y, N, on) {
  c.save(); c.translate(x, y); const body = (q) => { c.beginPath(); c.arc(0, -52, 44 + q, 0, TAU); c.ellipse(0, 36, 40 + q, 52 + q, 0, 0, TAU); };
  if (on) { body(13); c.fillStyle = TOOL; c.fill('nonzero'); } c.lineCap = 'round'; c.strokeStyle = '#D9A27C'; c.lineWidth = 15; [[-1], [1]].forEach(([s]) => { c.beginPath(); c.moveTo(s * 30, 6); c.quadraticCurveTo(s * 58, 24, s * 40, 50); c.stroke(); c.beginPath(); c.moveTo(s * 18, 84); c.lineTo(s * 20, 102); c.stroke(); });
  body(6); c.fillStyle = '#D9A27C'; c.fill('nonzero'); body(-1); c.fillStyle = '#FBF1E8'; c.fill('nonzero'); c.save(); body(-1); c.clip('nonzero'); if (S.w > .004) { c.fillStyle = '#7DB9DA'; c.fillRect(-50, lvl(), 100, 100); } c.restore();
  c.fillStyle = AIR; c.beginPath(); bits.forEach((p, i) => { if (i < N) { c.moveTo(p.x + 4.5, p.y); c.arc(p.x, p.y, 4.5, 0, TAU); } }); c.fill();
  c.fillStyle = '#5B3A26'; c.beginPath(); c.arc(0, -56, 48, Math.PI * 1.12, Math.PI * 1.88); c.quadraticCurveTo(0, -84, -43, -73); c.fill(); c.fillStyle = INK; [-15, 15].forEach((a) => { c.beginPath(); c.arc(a, -46, 4.5, 0, TAU); c.fill(); }); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(0, -36, 10, .3, 2.84); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(30, 72, 5, 0, TAU); c.fill(); c.restore();
}

/* ───────── ④ 드라이아이스와 풍선 ───────── */
const BOX = { x: 270, y: 350 }, OUT = { x: 640, y: 250 }, R0 = 96; let he = []; const bR = () => R0 * Math.cbrt((273 + S.bT) / 293);
const balAt = () => (kit.held('bal') ? U(kit.d.x, kit.d.y) : S.bin ? BOX : OUT);
function initBal() { he = Array.from({ length: 26 }, () => { const a = rand(0, TAU), b = rand(0, TAU), q = Math.sqrt(Math.random()) * .8; return { x: Math.cos(b) * q, y: Math.sin(b) * q, u: Math.cos(a), v: Math.sin(a) }; }); }
function g4(V, dt, d) {
  const held = kit.held('bal'), q = balAt(), T = S.bin && !held ? -75 : 20; S.bT += (T - S.bT) * (1 - Math.exp(-dt / 1.1)); const R = bR(), sp = (50 + (S.bT + 78) * 1.7) / R;
  he.forEach((p) => { p.x += p.u * sp * dt; p.y += p.v * sp * dt; const r = Math.hypot(p.x, p.y); if (r > .92) { const nx = p.x / r, ny = p.y / r, v = p.u * nx + p.v * ny; p.x = nx * .92; p.y = ny * .92; if (v > 0) { p.u -= 2 * v * nx; p.v -= 2 * v * ny; const a = Math.atan2(p.v, p.u) + rand(-.3, .3); p.u = Math.cos(a); p.v = Math.sin(a); } } });
  if (!S.ice && S.bT < -66) { S.ice = true; sound.chime(); push(); } if (S.ice && !S.warm && !S.bin && S.bT > 12) { S.warm = true; sound.chime(); talk(); push(); }
  V.back = (c) => {
    vw.begin(c); W.shadow(270, FLOOR, 190); c.fillStyle = '#C9D6D2'; c.beginPath(); c.roundRect(110, 330, 320, 226, 14); c.fill(); if (S.bin || held) { c.setLineDash([8, 8]); c.strokeStyle = SUB; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, R0, 0, TAU); c.stroke(); c.setLineDash([]); }
    const y = q.y; if (!S.warm || held) { c.fillStyle = TOOL; c.beginPath(); c.arc(q.x, y, R + 10, 0, TAU); c.fill(); } c.fillStyle = '#F7D9CF'; c.beginPath(); c.arc(q.x, y, R, 0, TAU); c.fill(); c.strokeStyle = '#D0614B'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#D0614B'; c.beginPath(); c.moveTo(q.x - 10, y + R + 14); c.lineTo(q.x, y + R); c.lineTo(q.x + 10, y + R + 14); c.fill(); c.fillStyle = '#7A5AA8'; c.beginPath(); he.forEach((p) => { c.moveTo(q.x + p.x * R + 5.5, y + p.y * R); c.arc(q.x + p.x * R, y + p.y * R, 5.5, 0, TAU); }); c.fill();
    c.fillStyle = 'rgba(122,142,136,.93)'; c.beginPath(); c.roundRect(110, 440, 320, 116, [0, 0, 14, 14]); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = '#F4F9FA'; c.beginPath(); c.roundRect(126 + i * 49, 424 + (i % 2) * 10, 42, 36, 7); c.fill(); }
    for (let i = 0; i < 7; i++) { const p = (W.t * .16 + i / 7) % 1; c.fillStyle = `rgba(255,255,255,${.55 * Math.sin(p * Math.PI)})`; c.beginPath(); c.ellipse(110 + i * 53 + Math.sin(W.t + i) * 10, 432 - p * 60, 44, 17, 0, 0, TAU); c.fill(); } c.restore();
  };
  const l = (id, x, y, cls, t) => { const e = P(x, y); kit.label(id, e.x, e.y, cls, t); }; l('i', 270, 490, 'name', '드라이아이스'); l('b', 730, 430, 'pill', `풍선 속 헬륨 ${Math.round(S.bT) < 0 ? '−' : ''}${Math.abs(Math.round(S.bT))} ℃`); l('b2', 730, 480, 'name', '입자 26개');
  if (!held && !S.warm) { const e = S.bin ? OUT : BOX; if (!S.bin || S.ice) V.rings.push({ ...P(e.x, e.y), r: 46 * vw.s, hot: false }); } kit.note('헬륨 입자는 크게 그리고, 빠르기의 차이도 크게 나타냈어요.');
}

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (a, b, t) => kit.hint(a, b, t), HV = (a, b, t) => H(() => P(a().x, a().y), () => P(b().x, b().y), t), look = (t) => ({ action: 'look', target: '#scene', text: t });
const MISSIONS = [
  { id: 'setup', tab: 'g1', label: '준비', text: '막힌 쪽이 아래로 가게, 빨대를 끌어 뜨거운 물에 넣어 보세요', ok: () => S.fixed, hint: () => H(strawHome, () => ({ x: rig().x, y: rig().Y(62) }), '빨대를 눈금실린더의 동그라미로 끌어요') },
  { id: 'mark', tab: 'g1', label: '표시', text: '물이 식는 동안 5 ℃마다 파란 방울의 아래쪽 끝에 펜을 끌어 표시해 보세요', ok: () => S.marks.length === 6, hint: () => (ready() ? H(penHome, () => ({ x: penHome().x, y: zoom().Y(drop1()) }), '펜을 방울의 아래쪽 끝 높이까지 끌고 놓아요') : look('물의 온도가 5 ℃ 낮아질 때까지 기다려요')) },
  { id: 'record', tab: 'g1', label: '기록', text: '노란 손잡이를 끌어 표시한 곳마다 눈금 수를 읽어 보세요', ok: () => S.rec.length === 6, hint: () => H(rulerAt, () => ({ x: rulerAt().x, y: zoom().Y(LT(next() ?? 25)) }), '노란 선을 검은 표시에 맞추고 잠깐 기다려요') },
  { id: 'graph', tab: 'g1', label: '그래프', text: '연필을 끌어 여섯 점을 이어 보세요. 어떤 모양인가요?', ok: () => S.line, hint: () => H(drawAt, () => { const m = W.graphXY(chart()); return { x: m.X(50), y: m.Y(80) }; }, '연필을 잡고 오른쪽 끝 점까지 끌어요') },
  { id: 'groups', tab: 'g1', label: '모둠비교', text: '다른 모둠의 그래프를 끌어 겹치고, 공통점을 찾아 빈칸을 채워 보세요', ok: () => S.share && S.rel === 'up', hint: () => (S.share ? H(relSlot, relSlot, '세 그래프가 오른쪽으로 갈수록 어떻게 되는지 보고, 알맞은 것을 이 칸에 놓아요') : H(mid, () => { const g = gbox(); return { x: g.x + g.w / 2, y: g.y + g.h / 2 }; }, '다른 모둠의 그래프를 내 그래프 위에 놓아요')) },
  { id: 'snap3', tab: 'g2', label: '온도비교', text: '온도 손잡이를 0, 273, 546 ℃에 맞추고 피스톤이 멈출 때까지 지켜보세요', ok: () => S.snaps.length === 3, hint: () => HV(() => ({ x: TH.x, y: tY(S.t2) }), () => ({ x: TH.x, y: tY(KEYT.find((t) => !S.snaps.some((s) => s.t === t)) ?? 546) }), '손잡이를 눈금에 맞추고 잠깐 기다려요') },
  { id: 'track', tab: 'g2', label: '따라가기', text: '돋보기를 원통에 대고, 낮은 온도와 높은 온도에서 빨간 입자의 움직임을 비교해 보세요', ok: () => S.lens && S.lo >= 3 && S.hi >= 3, hint: () => (S.lens ? HV(() => ({ x: TH.x, y: tY(S.t2) }), () => ({ x: TH.x, y: tY(S.lo < 3 ? 0 : 546) }), '온도를 바꾸고 3초 동안 지켜봐요') : HV(() => lensHome, () => ({ x: 385, y: 470 }), '돋보기를 끌어 원통 위에 놓아요')) },
  { id: 'model', tab: 'g2', label: '모형확인', text: '온도가 높아지면 무엇이 달라지고 무엇이 그대로일까요? 네 칸을 채워 보세요', ok: modelOk, hint: () => { const i = Math.max(0, ROW.findIndex((r) => !S.ans[r[0]])); return HV(() => slot(i), () => slot(i), i === 2 ? '빨간 입자의 자취를 떠올려, 알맞은 것을 이 칸에 놓아요' : '위의 세 그림을 견주어 보고, 알맞은 것을 이 칸에 놓아요'); } },
  { id: 'hotDip', tab: 'g3', label: '뜨거운물', text: '인형을 끌어 뜨거운 물에 넣어 보세요. 무엇이 빠져나오나요?', ok: () => S.hot, hint: () => (S.place === 'hot' ? look('인형의 작은 구멍을 지켜봐요') : HV(dollAt, () => ({ x: TUB.hot.x, y: DY }), '인형을 뜨거운 물로 끌어요')) },
  { id: 'coldDip', tab: 'g3', label: '찬물', text: '인형을 바로 찬물로 옮겨 보세요. 인형 속은 어떻게 될까요?', ok: () => S.cold, hint: () => (S.place === 'cold' ? look('인형 속을 지켜봐요') : HV(dollAt, () => ({ x: TUB.cold.x, y: DY }), '인형을 찬물로 끌어요')) },
  { id: 'squirt', tab: 'g3', label: '뿜기', text: '인형을 받침에 세우고, 주전자를 끌어 머리에 뜨거운 물을 부어 보세요', ok: () => S.sq, hint: () => (S.place !== 'tray' ? HV(dollAt, () => TRAY, '인형을 오른쪽 받침으로 끌어요') : pour > 0 ? look('인형의 작은 구멍을 지켜봐요') : HV(() => KH, () => ({ x: TRAY.x, y: TRAY.y - 170 }), '주전자를 인형 머리 위 동그라미로 끌어요')) },
  { id: 'dollWhy', tab: 'g3', label: '인형까닭', text: '물이 뿜어져 나온 까닭은 무엇일까요? 깃발을 알맞은 곳에 놓으세요', ok: () => S.why === 3, hint: () => HV(() => flagHome, () => flagHome, '인형 속 공기가 어떻게 달라졌는지 떠올려 깃발을 놓아요') },
  { id: 'ice', tab: 'g4', label: '풍선식히기', text: '헬륨 풍선을 끌어 드라이아이스 통에 넣어 보세요. 풍선은 어떻게 될까요?', ok: () => S.ice, hint: () => (S.bin ? look('풍선의 크기와 입자의 움직임을 지켜봐요') : HV(() => OUT, () => BOX, '풍선을 드라이아이스 통으로 끌어요')) },
  { id: 'warm', tab: 'g4', label: '풍선꺼내기', text: '풍선을 다시 꺼내 보세요. 처음 크기로 돌아올까요?', ok: () => S.warm, hint: () => (S.bin ? HV(() => BOX, () => OUT, '풍선을 통 밖으로 끌어내요') : look('풍선의 크기를 지켜봐요')) },
];
const GROUPS = [{ id: 'g1', tab: '1 빨대', name: '빨대 실험' }, { id: 'g2', tab: '2 입자 모형', name: '입자 모형' }, { id: 'g3', tab: '3 인형', name: '오줌싸개 인형' }, { id: 'g4', tab: '4 풍선', name: '드라이아이스와 풍선' }];
const shell = new StageShell({
  unit: '22-1-6-2-01', title: '기체의 온도와 부피 관계', version: 2, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 기록칸: `${S.rec.length}/6`, 그래프: S.line ? '✓' : '-', 인형까닭: S.whyTries ? `${S.whyTries}번 만에` : '-' }), snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ tab: ['straw', 'model', 'doll', 'balloon'][G.indexOf(S.g)], strawFixed: S.fixed, waterTemp: R1(S.T), gasTicks: R1(LT(S.T)), marks: Object.fromEntries(S.marks.map((t) => [t, R1(LT(t))])), table: Object.fromEntries(S.rec.map((t) => [t, R1(LT(t))])), tableOk: S.rec.length, graphOk: S.line, groupsShown: S.share, groupsAnswer: S.rel, groupsTries: S.relTries, modelTemp: Math.round(S.t2), snapshots: S.snaps.map((s) => s.t), trackSeconds: { low: R1(S.lo), high: R1(S.hi) }, modelAnswer: { ...S.ans }, modelTries: S.modelTries, dollPlace: S.place, dollAirTemp: Math.round(S.aT), dollWater: Math.round(S.w * 100), squirted: S.sq, dollWhyAnswer: S.why, dollWhyTries: S.whyTries, balloonTemp: Math.round(S.bT), balloonIn: S.bin });
  shell.check();
}
const KEYS = { g1: ['fixed', 'T', 'marks', 'rec', 'line', 'share', 'rel'], g2: ['t2', 'snaps', 'lens', 'lo', 'hi', 'ans'], g3: ['place', 'aT', 'n', 'w', 'hot', 'cold', 'sq', 'why'], g4: ['bT', 'bin', 'ice', 'warm'] }, init = () => ({ g1: () => { pen = 0; ruler = 84; stay = 0; grow = S.fixed ? 1 : 0; }, g2: initCyl, g3: initDoll, g4: initBal })[S.g]();
function go(g) { kit.end_(true); if (shell.groupDone(g)) { const f = fresh(); KEYS[g].forEach((k) => { S[k] = f[k]; }); } S.g = g; enter(); }
function enter() { spoken = ''; vw.fit(); shell.clearBubbles(); shell.closeModal(); shell.learn(null); init(); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.rel === 'up') return say('g1', '세 그래프 모두 <b>직선 모양</b>이에요. 압력이 일정할 때 온도가 높아지면 기체의 부피는 <b>일정한 비율로 커져요</b>(샤를 법칙)', '다음', () => go('g2'));
  if (S.g === 'g2' && modelOk()) return say('g2', '온도가 높아지면 입자가 <b>더 빠르게 운동</b>하며 세게 충돌해 부피가 커져요. 수와 크기는 그대로예요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.why === 3) return say('g3', '머리에 부은 물이 속 공기를 데우면 <b>공기의 부피가 커져</b> 물을 밀어내요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.warm) return say('g4', '차가워지면 입자의 운동이 <b>느려져</b> 풍선이 작아지고, 온도가 다시 높아지면 처음 크기로 돌아와요', '처음 실험으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); fx.step(dt); ({ g1, g2, g3, g4 })[S.g](V, dt, kit.d, k); kit.end(); W.V = V; };
const near = (d, q) => Math.hypot(d.x - q.x, d.y - q.y) < Math.max(46, (q.r || 40) * 1.4);

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const at = (n, q, r = 50) => (Math.hypot(x - q.x, y - q.y) < Math.max(34, r) ? { n, x: q.x, y: q.y } : null), av = (n, q, r = 48) => at(n, P(q.x, q.y), r * vw.s), three = (f, r) => { for (let i = 0; i < 3; i++) { const q = at('t' + i, f(i), r); if (q) return q; } return null; };
  if (S.g === 'g1') { if (!S.fixed) return at('straw', strawHome(), 64); if (S.marks.length < 6) return ready() ? at('pen', penHome()) : null; if (next() !== undefined) return at('ruler', rulerAt()); if (!S.line) return at('draw', drawAt()); if (!S.share) return at('sheet', mid(), 56); return S.rel === 'up' ? null : three(tile, 44); }
  if (S.g === 'g2') { if (modelOk()) return null; if (S.snaps.length === 3 && !S.lens) return av('lens', lensHome); const q = av('heat', { x: TH.x, y: tY(S.t2) }, 46); if (q) return q; return eq2() ? three((i) => P(tile2(i).x, tile2(i).y), 34 * vw.s) : null; }
  if (S.g === 'g3') { if (S.sq) return S.why === 3 ? null : av('flag', flagHome); if (pour > 0) return null; if (S.cold && S.place === 'tray') return av('kettle', KH, 54); return av('doll', dollAt(), 96); }
  return S.warm ? null : av('bal', balAt(), R0 + 8);
}
function move(d, x, y) {
  if (d.n === 'ruler') { const o = ruler; ruler = clamp(zoom().V(y - d.dy), 73, 84.4); if (Math.floor(o) !== Math.floor(ruler)) sound.tick(.3); }
  if (d.n === 'draw') { const o = pen || 25, t = clamp(W.graphXY(chart()).T(x - d.dx), 25, 50); if (t > o && t < o + 9) pen = t; if (Math.floor(o / 3) !== Math.floor(pen / 3)) sound.tick(.4); if (pen >= 49.3) { S.line = true; kit.d = null; sound.chime(); push(); } }
  if (d.n === 'heat') { const o = S.t2; let t = clamp((TH.y0 - U(0, y - d.dy).y) / (TH.y0 - TH.y1) * 546, 0, 546); const k = KEYT.find((v) => Math.abs(v - t) < 14); if (k !== undefined) t = k; S.t2 = Math.round(t); if (S.t2 !== o) { cyl.setT((273 + S.t2) / 819); if (Math.floor(o / 40) !== Math.floor(S.t2 / 40)) sound.tick(S.t2 / 546); if (Math.abs(S.t2 - o) > 3) calm = Math.min(calm, .2); } }
}
function drop(d, cancel) {
  const n = d.n, no = () => sound.softLow(), g = gbox(), u = U(d.x, d.y);
  if (n === 'ruler' || n === 'draw' || n === 'heat') return void push(); if (cancel) return no();
  if (n === 'straw') { const r = rig(); if (Math.abs(d.x - r.x) < r.w && d.y > r.y0 - 60 && d.y < r.y1 + 40) insert(); else no(); return; }
  if (n === 'pen') { const z = zoom(), e = z.V(d.y) - drop1(); if (Math.abs(e) < .5) mark(); else { no(); shell.bubble(z.x + z.w / 2, d.y, e > 0 ? '조금 더 아래예요' : '조금 더 위예요', 1300); } return; }
  if (n === 'sheet') { if (d.x > g.x && d.x < g.x + g.w && d.y > g.y && d.y < g.y + g.h) { S.share = true; sound.chime(); push(); } else no(); return; }
  if (n === 'lens') { if (u.x > 230 && u.x < 540 && u.y > 90) { S.lens = true; trail = []; sound.chime(); push(); } else no(); return; }
  if (n === 'kettle') { if (near(d, P(TRAY.x, TRAY.y - 170))) pourOn(); else no(); return; }
  if (n === 'flag') { const i = F3.findIndex((o) => near(d, { ...P(o.x, o.y), r: 48 * vw.s })); if (i < 0) no(); else choose(i); return; }
  if (n === 'doll') { const p = Math.abs(u.x - TUB.hot.x) < 125 ? 'hot' : Math.abs(u.x - TUB.cold.x) < 125 ? 'cold' : u.x > 560 ? 'tray' : S.place; put(p); return; }
  if (n === 'bal') { bal(u.x < 450 ? true : u.x > 480 ? false : S.bin); return; }
  if (n[0] === 't') { if (S.g === 'g1') { if (near(d, relSlot())) relate(+n[1]); else no(); } else { const i = slotAt(d); if (i < 0) no(); else fill(i, +n[1]); } }
}
function insert() { S.fixed = true; grow = 0; sound.thud(.4); push(); }
function mark() { S.marks.push(goal()); sound.ding(); push(); }
function put(p) { if (p === S.place) return void sound.softLow(); const need = !S.hot ? 'hot' : !S.cold ? 'cold' : 'tray'; if (p !== need) { sound.softLow(); const q = P(dollAt().x, 230); shell.bubble(q.x, q.y, { hot: '먼저 뜨거운 물에 넣어요', cold: '이번에는 찬물에 넣어요', tray: '이제 받침에 세워요' }[need], 1700); return; } S.place = p; p === 'tray' ? sound.thud(.5) : sound.bubble(); push(); }
function pourOn() { pour = 4.5; sound.whoosh(); push(); }
function bal(b) { if (b === S.bin) return void sound.softLow(); S.bin = b; sound.whoosh(); push(); }
function relate(i) { S.relTries++; S.rel = TL[i][0]; if (S.rel === 'up') { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); const q = relSlot(); shell.bubble(q.x + 40, q.y + 60, '25 ℃와 50 ℃의 눈금 수를 견주어 보세요', 2200); } push(); }
function fill(i, j) { const [id, , a] = ROW[i]; S.modelTries++; if (TL[j][0] === a) { S.ans = { ...S.ans, [id]: a }; shell.clearBubbles(); sound.ding(); talk(); } else { sound.off(); const q = P(650, 325); shell.bubble(q.x, q.y, ['세 그림의 입자를 견주어 보세요', '세 그림의 입자를 견주어 보세요', '빨간 입자의 자취를 떠올려 보세요', '세 그림의 피스톤 높이를 견주어 보세요'][i], 2200); } push(); }
function choose(i) { S.why = i + 1; S.whyTries++; if (i === 2) { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); const q = P(F3[i].x + 20, F3[i].y + 110); shell.bubble(q.x, q.y, i ? '입자의 크기가 달라졌나요?' : '부은 물은 인형 겉으로 흘러내렸어요', 2400); } push(); }
function key() {
  if (S.g === 'g1') { if (!S.fixed) insert(); else if (S.marks.length < 6) { if (ready()) mark(); } else if (next() !== undefined) { ruler = R1(LT(next())); S.rec.push(next()); sound.ding(); push(); } else if (!S.line) { S.line = true; sound.ding(); push(); } else if (!S.share) { S.share = true; sound.ding(); push(); } else if (S.rel !== 'up') relate([2, 1, 0][S.relTries % 3]); }
  else if (S.g === 'g2') { if (modelOk()) return; const t = S.snaps.length < 3 ? KEYT.find((v) => !S.snaps.some((s) => s.t === v)) : S.lens ? (S.lo < 3 ? 0 : S.hi < 3 ? 546 : null) : null; if (t !== null) { S.t2 = t; cyl.setT((273 + t) / 819); sound.ding(); push(); } else if (!S.lens) { S.lens = true; sound.ding(); push(); } else fill(ROW.findIndex((r) => !S.ans[r[0]]), S.modelTries % 3); }
  else if (S.g === 'g3') { if (S.sq) { if (S.why !== 3) choose(S.whyTries % 3); } else if (pour <= 0) { if (!S.hot) put('hot'); else if (!S.cold) put('cold'); else if (S.place !== 'tray') put('tray'); else pourOn(); } }
  else if (!S.warm) { if (!S.ice) { if (!S.bin) bal(true); } else if (S.bin) bal(false); }
}
W.onSize = () => { if (kit.d) kit.end_(true); vw.fit(); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, P, ready, cyl: () => cyl && +cyl.vol().toFixed(2), LT, drop1, pos: { rig, zoom, chart, gbox, strawHome, penHome, rulerAt, drawAt, mid, tile, relSlot, TH, tY, lensHome, slot, tile2, dollAt, TUB, DY, TRAY, KH, F3, flagHome, BOX, OUT } };   // 자동 점검용
