// 기체의 압력과 부피 관계 — ① 주사기와 압력 센서 ② 감압 용기 속 풍선 ③ 피스톤 셋(입자 모형) ④ 바닷속 공기 방울 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import { rand, makeP, airKind, move as step1, keepIn, keepOutRect, keepOutRound, FX, drawP, COLORS } from '../../lib/gas.js';
import { Membrane, setMaxwell, PR, KT } from '../../lib/gas-membrane.js';
import { Cylinder } from '../../lib/gas-cylinder.js';
import { GasView, FLOOR } from '../../lib/gas-view.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.deskWide = .86; W.deskTall = .8; W.size();
const sign = (d) => svg(60, 60, `<path d="${d}" fill="none" stroke="#20312A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
Object.assign(ART, {
  up: sign('M30 48V12M15 27l15-15 15 15'), down: sign('M30 12v36M15 33l15 15 15-15'), eq: sign('M14 22h32M14 38h32'), lr: sign('M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12'), ud: sign('M30 10v40M19 21l11-11 11 11M19 39l11 11 11-11'),
  plug: svg(60, 60, '<path d="M4 30h18" stroke="#54655D" stroke-width="7" stroke-linecap="round"/><rect x="20" y="17" width="22" height="26" rx="6" fill="#1F6F5C"/><path d="M42 24h12M42 36h12" stroke="#20312A" stroke-width="5" stroke-linecap="round"/>'),
  pen: svg(60, 60, '<path d="M12 48l4-14L40 10l10 10-24 24z" fill="#1F6F5C" stroke="#20312A" stroke-width="3" stroke-linejoin="round"/><path d="M12 48l4-14 10 10z" fill="#F0C6A4" stroke="#20312A" stroke-width="3" stroke-linejoin="round"/>'),
  sheet: svg(60, 60, '<rect x="9" y="9" width="42" height="42" rx="6" fill="#fff" stroke="#20312A" stroke-width="4"/><path d="M17 17q2 24 26 26" fill="none" stroke="#7A5AA8" stroke-width="5" stroke-linecap="round"/><path d="M23 15q2 19 21 21" fill="none" stroke="#B07A12" stroke-width="5" stroke-linecap="round"/>'),
  watch: svg(60, 60, '<path d="M25 4h10v7H25z" fill="#54655D"/><circle cx="30" cy="34" r="21" fill="#fff" stroke="#54655D" stroke-width="5"/><path d="M30 34V20" stroke="#C2412D" stroke-width="5" stroke-linecap="round"/><path d="M30 34l9 6" stroke="#20312A" stroke-width="5" stroke-linecap="round"/>'),
  glass: svg(60, 60, '<circle cx="25" cy="25" r="16" fill="#E4F1F5" stroke="#20312A" stroke-width="6"/><path d="M37 37l15 15" stroke="#20312A" stroke-width="8" stroke-linecap="round"/>'),
  weight: svg(60, 60, '<path d="M12 24h36l5 27H7z" fill="#54655D"/><path d="M22 24v-6q0-8 8-8t8 8v6" fill="none" stroke="#54655D" stroke-width="6"/><path d="M15 29h30" stroke="#8B9791" stroke-width="3"/>'),
});
const vw = new GasView(W), P = (x, y) => vw.P(x, y), U = (x, y) => vw.U(x, y), CO = { in: '#D9702B', air: '#2C6FB0' }, HOT = '#C2412D';

/* ───────── 상태 ───────── */
const VOL = [20, 16, 10, 8, 5, 4], pOf = (v) => Math.round(1013 * 20 / v) / 10, LOW = 5;   // 압력 = 101.3 kPa × 20 mL ÷ 부피(온도 일정)
const OTHER = [['#7A5AA8', .94, 0], ['#B07A12', 1.04, 0], ['#2C6FB0', 1.08, 0]];            // 다른 모둠(가상 자료)
const fresh = () => ({ g: 'g1', on: false, v: 20, rec: [], curve: false, share: false, rel: '', relTries: 0, lv: 0, minP: 101.3, pumped: false, cnt0: 0, cnt1: 0, refilled: false, model: 0, modelTries: 0, wt: [0, 0, 0], set: [true, false, false], c3: null, sum: 0, sumTries: 0, dep: 30, risen: false, zoom: false, why: 0, whyTries: 0 });
let S = fresh(), spoken = '', fx = new FX(), cnt = null;
const kPa = () => Math.round((101.3 - 10.13 * S.lv) * 10) / 10;

/* ───────── ① 주사기 ───────── */
const VMAX = 24, NA = 80;
let gas = [], stay = 0, pen = 0;
const rig = () => { const t = W.tall, k = W.k, x0 = t ? W.W * .22 : W.W * .115, L = t ? W.W * .5 : W.W * .245, y = t ? W.ty - 76 * k : W.top + (W.ty - W.top) * .42; return { x0, L, y, h: t ? 118 : 118 * k, X: (v) => x0 + L * v / VMAX }; };
const gbox = () => { const t = W.tall, s = t ? Math.min(W.W - 150, W.ty - W.top - 270 * W.k) : Math.min(W.W * .47, W.H - W.top - 34); return t ? { x: W.W / 2 - s / 2, y: W.top + 26, w: s, h: s } : { x: W.W * .5, y: W.top + 6, w: W.W * .47, h: s }; };
const chart = () => ({ ...gbox(), tMax: 600, lo: 0, hi: 24, xStep: 100, yStep: 4, yName: '부피(mL)', xName: '압력(kPa)' });
const rodAt = () => { const r = rig(); return { x: r.X(S.v) + r.h * .72, y: r.y }; }, plugHome = () => { const r = rig(); return { x: r.x0 - (W.tall ? 100 : 104 * W.k), y: r.y + r.h * 1.02 }; }, plugAt = () => { const r = rig(); return { x: r.x0 - 34 * W.k, y: r.y }; };
const next = () => VOL.find((v) => !S.rec.includes(v)), penAt = () => { const m = W.graphXY(chart()), p = clamp(pen || pOf(20), pOf(20), pOf(4)); return { x: m.X(p), y: m.Y(2026 / p) }; };
const sheetHome = () => { const r = rig(); return W.tall ? { x: W.W * .5, y: W.H - 88 } : { x: r.x0 + r.L * .5, y: W.ty - 6 * W.k }; }, tile = (i) => ({ x: (W.tall ? W.W * .5 : rig().x0 + rig().L * .5) + (i - 1) * 120 * Math.max(.9, W.k), y: W.tall ? W.H - 90 : W.ty - 4 * W.k }), TL = [['up', '커진다'], ['eq', '그대로다'], ['down', '작아진다']];
const relSlot = () => { const m = W.graphXY(chart()); return { x: m.X(420), y: m.Y(16), r: 40 * Math.max(.9, W.k) }; };
function initSyr() { const r = rig(); gas = Array.from({ length: NA }, () => { const p = makeP(rand(r.x0 + 6, r.X(S.v) - 6), rand(r.y - r.h / 2 + 6, r.y + r.h / 2 - 6), airKind()); p.vx *= 1.6; p.vy *= 1.6; return p; }); pen = 0; stay = 0; fx.clear(); }
function g1(V, dt, d, k) {
  const r = rig(), b = { x0: r.x0, x1: r.X(S.v), y0: r.y - r.h / 2, y1: r.y + r.h / 2 }, n = next(), rs = 4.6 * Math.max(.9, k);
  for (const p of gas) { step1(p, dt); const h = keepIn(p, b, rs, null); if (h && h.nx === 1) fx.add(h, HOT, false, .8); }
  if (S.on && n && Math.abs(S.v - n) < .36) { const o = stay; stay += dt; if (o < .6 && stay >= .6) { S.v = n; S.rec.push(n); sound.ding(); talk(); push(); } } else stay = 0;
  const g = chart(), m = W.graphXY(g), pts = S.rec.map((v) => [pOf(v), v]), to = S.curve ? pOf(4) : pen, line = []; for (let p = pOf(20); p <= to + .01; p += 4) line.push([p, 2026 / p]);
  g.series = [...(S.share ? OTHER.map(([col, a, q]) => ({ col, dim: true, p: Array.from({ length: 100 }, (_, i) => { const p = 101.3 + i * 4.1; return [p * a + q, 2026 / p]; }) })) : []), ...(line.length > 1 ? [{ col: HOT, p: line }] : [])];
  V.back = (c) => {
    W.shadow(r.x0 + r.L * .55, r.y + r.h * .5 + (W.tall ? 46 : 60) * k, r.L * .6); const x1 = r.x0 + r.L, px = r.X(S.v), hh = r.h / 2, t = 13 * k;
    c.fillStyle = 'rgba(255,255,255,.72)'; c.beginPath(); c.roundRect(r.x0 - t / 2, r.y - hh - t / 2, r.L + t, r.h + t, 12); c.fill(); gas.forEach((p) => drawP(c, p, rs, W.d, W.low));
    c.fillStyle = SUB; c.fillRect(px + 26 * k, r.y - 9 * k, r.h * .72, 18 * k); c.beginPath(); c.roundRect(px, r.y - hh, 28 * k, r.h, 6 * k); c.fill(); fx.draw(c, true);
    c.strokeStyle = '#fff'; c.lineWidth = 9 * k; c.beginPath(); c.moveTo(x1, r.y - hh - t / 2); c.lineTo(r.x0 - t / 2, r.y - hh - t / 2); c.lineTo(r.x0 - t / 2, r.y + hh + t / 2); c.lineTo(x1, r.y + hh + t / 2); c.stroke(); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#fff'; c.fillRect(r.x0 - 34 * k, r.y - 11 * k, 30 * k, 22 * k); c.fillStyle = INK; c.font = W.font(Math.max(14, 15 * k), 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = INK; for (let v = 0; v <= 24; v += 2) { const big = v % 4 === 0; c.lineWidth = big ? 2.5 : 1.5; c.beginPath(); c.moveTo(r.X(v), r.y + hh + 8 * k); c.lineTo(r.X(v), r.y + hh + (big ? 22 : 16) * k); c.stroke(); if (big) c.fillText(v, r.X(v), r.y + hh + 34 * k); }
    if (S.on && n) { const x = r.X(n); c.fillStyle = TOOL; c.beginPath(); c.moveTo(x, r.y - hh - 12 * k); c.lineTo(x - 10 * k, r.y - hh - 28 * k); c.lineTo(x + 10 * k, r.y - hh - 28 * k); c.fill(); }
    if (S.on) { const a = plugAt(), s = sens(); c.strokeStyle = MAIN; c.lineWidth = 7 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.bezierCurveTo(a.x - 60 * k, a.y, a.x - 60 * k, s.y + 20, s.x - 60 * k, s.y + 20 * k); c.stroke(); }
    W.graph(g); pts.forEach(([p, v]) => { c.fillStyle = INK; c.beginPath(); c.arc(m.X(p), m.Y(v), 7 * Math.max(.9, k), 0, TAU); c.fill(); c.font = W.font(14, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(p.toFixed(1), m.X(p) + 9, m.Y(v) - 15); });
  };
  const s = sens(); kit.label('sen', s.x, s.y, 'pill', S.on ? `${pOf(S.v).toFixed(1)} kPa` : '압력 센서'); kit.label('vol', r.x0 + r.L * .5, r.y - r.h / 2 - 78 * k, 'name', `공기의 부피 <b>${S.v.toFixed(1)} mL</b>`);
  if (n && S.on) kit.label('nx', r.X(n), r.y - r.h / 2 - (W.tall ? 48 : 58) * k + (W.tall ? 0 : 2), 'name', stay > 0 ? '재는 중' : `${n}`);
  if (!S.on) { const h = kit.held('plug') ? d : plugHome(); V.rings.push({ ...plugAt(), r: 30 * k, hot: d && near(d, plugAt()) }); V.tools.push({ ...h, r: 44 * k, art: 'plug', held: kit.held('plug') }); }
  else if (n) V.tools.push({ ...rodAt(), r: Math.max(32, 40 * k), art: 'lr', held: kit.held('rod') });
  else if (!S.curve) V.tools.push({ ...penAt(), r: Math.max(28, 32 * k), art: 'pen', held: kit.held('pen') });
  else if (!S.share) { const h = kit.held('sheet') ? d : sheetHome(); V.tools.push({ ...h, r: Math.max(38, 48 * k), art: 'sheet', held: kit.held('sheet') }); if (!kit.held('sheet')) kit.label('sh', h.x, h.y + Math.max(38, 48 * k) + 6, 'name', '다른 모둠'); }
  else { const q = relSlot(); kit.label('rl', q.x, q.y - q.r - 40 * k - 6, 'name', '압력이 커질수록 부피는'); if (S.rel === 'down') { V.tools.push({ ...q, art: 'down', fixed: true }); kit.label('rk', q.x, q.y + q.r + 6, 'name', '작아진다'); } else { V.rings.push({ ...q, hot: d && near(d, q) }); TL.forEach(([a, t], i) => { const h = kit.held('t' + i) ? d : tile(i), R = Math.max(32, 38 * k); V.tools.push({ ...h, r: R, art: a, held: kit.held('t' + i) }); kit.label('tl' + i, tile(i).x, tile(i).y + R + 5, 'name', t); }); } }
}
const sens = () => { const r = rig(); return { x: r.x0 + r.L * .5, y: r.y + r.h / 2 + (W.tall ? 52 : 66) * W.k }; };

/* ───────── ② 감압 용기 속 풍선 ───────── */
const JAR = { x0: 190, x1: 590, y0: 60, y1: 500, rt: 100 }, BC = { x: 405, y: 290 }, IN = { x: 584, y: 478 }, PX = 740, NJ = 230, hand0 = 210;
const JW = JAR.x1 - JAR.x0 - 2 * PR, JH = JAR.y1 - JAR.y0 - 2 * PR, JR = JAR.rt - PR, AJ = JW * JH - 2 * JR * JR * (1 - Math.PI / 4);
const B = new Membrane({ cx: BC.x, cy: BC.y, R1: 66, Rrest: 30, elFrac: .2, damp: .6, aOut: (R) => AJ - Math.PI * (R + PR) ** 2, nOut0: NJ });
let jar = [], flow = [], refill = 0, armed = true, valve = 0, warm = 0; const atm = () => 1 - .1 * S.lv;
const freeJ = (x, y) => Math.hypot(x - BC.x, y - BC.y) > B.meanR() + 10 && x > JAR.x0 + 8 && x < JAR.x1 - 8 && y < JAR.y1 - 8 && y > JAR.y0 + 8 && (y > JAR.y0 + JAR.rt || (x > JAR.x0 + JAR.rt && x < JAR.x1 - JAR.rt) || Math.hypot(x - (x < 390 ? JAR.x0 + JAR.rt : JAR.x1 - JAR.rt), y - JAR.y0 - JAR.rt) < JAR.rt - 10);
const airJ = (x, y) => setMaxwell(makeP(x, y, airKind())), want = () => B.nOutFor(atm()), temper = (a) => { let s = 0, n = 0; a.forEach((p) => { if (!p.leave) { s += p.vx * p.vx + p.vy * p.vy; n++; } }); if (!n || !s) return; const f = Math.sqrt(2 * KT * n / s); a.forEach((p) => { if (!p.leave) { p.vx *= f; p.vy *= f; } }); };
function initJar() {
  B.setR(B.eqR(atm())); const R = B.meanR() - PR - 3; B.inb = Array.from({ length: B.nIn }, () => { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * R; return setMaxwell(makeP(BC.x + Math.cos(a) * q, BC.y + Math.sin(a) * q, 'in')); });
  jar = []; for (let i = 0, n = want(); i < n;) { const x = rand(JAR.x0, JAR.x1), y = rand(JAR.y0, JAR.y1); if (freeJ(x, y)) { jar.push(airJ(x, y)); i++; } } B.resetMeas(atm()); flow = []; refill = valve = 0; armed = true; cnt = null; fx.clear();
  if (!S.cnt0) { let n = 0; for (let i = 0; i < 1320; i++) { const h = simJar(1 / 60); if (i >= 120) n += h; } S.cnt0 = Math.round(n / 4); fx.clear(); }   // 처음 크기에서 20초를 미리 돌려 5초 평균을 셈
}
function simJar(dt) {
  let n = 0; const reach = (B.meanR() + 40) ** 2;
  for (let i = jar.length - 1; i >= 0; i--) { const p = jar[i]; step1(p, dt); if (p.leave) { const dx = IN.x - p.x, dy = IN.y - p.y, L = Math.hypot(dx, dy) || 1; p.vx = dx / L * 320; p.vy = dy / L * 320; const u = p.x - BC.x, v = p.y - BC.y, q = Math.hypot(u, v) || 1, m = B.local(u, v).rm + PR; if (q < m) { p.x = BC.x + u / q * m; p.y = BC.y + v / q * m; } if (L < 14) { jar.splice(i, 1); flow.push({ ...p, t: 0 }); } continue; } keepIn(p, JAR, PR, null); const u = p.x - BC.x, v = p.y - BC.y; if (u * u + v * v < reach) { const h = B.collide(p, false); if (h) fx.add(h, CO.air, false, .7); } }
  for (const p of B.inb) { step1(p, dt); const h = B.collide(p, true); if (h) { n++; fx.add(h, CO.in, !!cnt, 1); } }
  B.updMeas(dt, B.stepMem(dt)); warm += dt; if (warm > .2) { warm = 0; temper(jar); temper(B.inb); } return n;
}
const handleY = () => (kit.held('pump') ? clamp(U(0, kit.d.y).y, hand0, hand0 + 110) : hand0), valveAt = () => ({ x: 652, y: 446 - valve }), watch2 = { x: 740, y: 380 };
function stroke() { if (S.lv >= 9) return; S.lv++; S.minP = Math.min(S.minP, kPa()); sound.whoosh(); const a = jar.filter((p) => !p.leave).sort((p, q) => Math.hypot(p.x - IN.x, p.y - IN.y) - Math.hypot(q.x - IN.x, q.y - IN.y)), n = a.length - want(); for (let i = 0; i < n; i++) a[i].leave = true; if (S.lv >= LOW + 2 && !S.pumped) { S.pumped = true; kit.d = null; sound.chime(); } push(); }
function openValve() { if (refill > 0) return; refill = 1.5; valve = 0; sound.airIn(); push(); }
const CARD = [165, 440, 715].map((x) => ({ x, y: 320, r: 118 })), flag2 = { x: 440, y: 548 }, cardP = [44, 22, 22].map((n, i) => Array.from({ length: n }, (_, j) => { const a = j * 2.4, q = Math.sqrt((j + .5) / n) * (i === 1 ? 80 : 92); return [Math.cos(a) * q, Math.sin(a) * q]; }));
const cardPhase = () => S.refilled && !(S.model === 3 && S.g !== 'g2');
function drawCards(c) {
  const ball = (x, y, R, pts, pr) => { c.fillStyle = 'rgba(240,168,112,.4)'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.strokeStyle = '#C96A33'; c.lineWidth = 5; c.stroke(); c.fillStyle = COLORS.in[0]; pts.forEach(([a, b]) => { c.beginPath(); c.arc(x + a, y + b, pr, 0, TAU); c.fill(); }); };
  c.fillStyle = 'rgba(255,255,255,.8)'; CARD.forEach((q) => { c.beginPath(); c.roundRect(q.x - 130, q.y - 130, 260, 260, 26); c.fill(); }); ball(440, 95, 62, cardP[2].map(([a, b]) => [a * .6, b * .6]), 6); CARD.forEach((q, i) => ball(q.x, q.y, 104, cardP[i], i === 1 ? 12 : 6));
}
function g2(V, dt, d) {
  if (S.refilled && spoken !== 'g2r') { V.back = (c) => { vw.begin(c); drawCards(c); c.restore(); }; const q = P(440, 160); kit.label('c0', q.x, q.y, 'name', '처음 풍선'); CARD.forEach((o, i) => { const e = P(o.x, o.y + 134); kit.label('cd' + i, e.x, e.y, 'pill', ['가', '나', '다'][i]); if (kit.held('flag')) V.rings.push({ ...P(o.x, o.y), r: o.r * vw.s, hot: inCard(d) === i }); }); if (S.model === 3) V.tools.push({ ...P(CARD[2].x, CARD[2].y), r: 36 * vw.s, art: 'flag', fixed: true }); else { const h = kit.held('flag') ? d : P(flag2.x, flag2.y); V.tools.push({ ...h, r: Math.max(34, 44 * vw.s), art: 'flag', held: kit.held('flag') }); } kit.note('입자는 실제보다 훨씬 크게, 수는 훨씬 적게 그렸어요.'); return; }
  const h = simJar(dt); if (cnt) { cnt.n += h; const o = Math.ceil(cnt.t); cnt.t -= dt; if (Math.ceil(cnt.t) !== o) sound.tick(.5); if (cnt.t <= 0) { S.cnt1 = cnt.n; cnt = null; sound.ding(); talk(); push(); } }
  flow = flow.filter((p) => { p.t += dt; p.x = IN.x + p.t * 240; p.y = 492; return p.x < PX - 40; });
  if (refill > 0) { refill -= dt; const n = B.nOutFor(1), live = jar.length; for (let i = 0; i < Math.ceil((n - live) * dt / Math.max(dt, refill)); i++) { const p = airJ(IN.x - 12, IN.y - rand(0, 14)); p.vx = -Math.abs(p.vx) - 60; jar.push(p); } if (refill <= 0) { S.lv = 0; S.refilled = true; sound.chime(); talk(); push(); } }
  V.back = (c) => { vw.begin(c); drawJar(c); c.restore(); }; const lab = (id, x, y, cls, t) => { const q = P(x, y); kit.label(id, q.x, q.y, cls, t); };
  lab('jp', 740, 120, 'pill', `용기 속 ${kPa().toFixed(1)} kPa`); lab('n0', 84, 150, 'name', `처음 풍선<br>5초 동안 충돌<br><b>${S.cnt0}번</b>`); if (cnt || S.cnt1) lab('n1', 84, 270, 'name', `커진 풍선<br>5초 동안 충돌<br><b>${cnt ? cnt.n : S.cnt1}번</b>`); lab('in', 84, 390, 'name', `풍선 속 입자<br><b>${B.nIn}개</b>`);
  if (cnt) lab('ct', 405, 80, 'pill', `${Math.ceil(cnt.t)}초`);
  if (!S.pumped) V.tools.push({ ...P(PX, handleY()), r: Math.max(28, 42 * vw.s), art: 'ud', held: kit.held('pump') });
  else if (!S.cnt1) { if (!cnt) { const q = P(BC.x, BC.y); V.rings.push({ ...q, r: B.meanR() * vw.s, hot: d && near(d, { ...q, r: 90 * vw.s }) }); const e = kit.held('watch') ? d : P(watch2.x, watch2.y); V.tools.push({ ...e, r: Math.max(34, 44 * vw.s), art: 'watch', held: kit.held('watch') }); } }
  else if (refill <= 0 && !S.refilled) V.tools.push({ ...P(valveAt().x, valveAt().y), r: Math.max(28, 38 * vw.s), art: 'up', held: kit.held('valve') });
  kit.note('입자는 실제보다 훨씬 크게, 수는 훨씬 적게 그렸어요.');
}
const inCard = (d) => { const u = U(d.x, d.y); return CARD.findIndex((q) => Math.abs(u.x - q.x) < 130 && Math.abs(u.y - q.y) < 135); };
function drawJar(c) {
  W.shadow(390, FLOOR, 250); c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(JAR.x0 - 34, JAR.y1 + 4, JAR.x1 - JAR.x0 + 68, 22, 8); c.fill(); c.fillStyle = '#3F4F48'; c.beginPath(); c.roundRect(JAR.x0 + 10, JAR.y1 + 24, JAR.x1 - JAR.x0 - 20, FLOOR - JAR.y1 - 24, 8); c.fill();
  c.strokeStyle = '#8B9791'; c.lineWidth = 16; c.beginPath(); c.moveTo(JAR.x1 - 4, 492); c.lineTo(PX - 30, 492); c.stroke(); flow.forEach((p) => drawP(c, p, 5, W.d, W.low));
  const y = handleY(); W.shadow(PX, FLOOR, 74); c.strokeStyle = SUB; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(PX, y); c.lineTo(PX, y + 150); c.stroke(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.roundRect(PX - 42, 300, 84, FLOOR - 304, 12); c.fill(); c.strokeStyle = SUB; c.lineWidth = 4; c.stroke(); c.fillStyle = SUB; c.beginPath(); c.roundRect(PX - 36, y + 130, 72, 20, 6); c.fill(); c.beginPath(); c.roundRect(PX - 50, 290, 100, 18, 7); c.fill(); c.beginPath(); c.roundRect(PX - 60, FLOOR - 16, 120, 16, 6); c.fill();
  c.fillStyle = HOT; c.beginPath(); c.roundRect(641, 440 - valve, 22, 46, 7); c.fill(); c.fillStyle = SUB; c.beginPath(); c.arc(652, 492, 17, 0, TAU); c.fill();
  const jp = () => { c.beginPath(); c.moveTo(JAR.x0 - 4, JAR.y1 + 4); c.lineTo(JAR.x0 - 4, JAR.y0 + 100); c.quadraticCurveTo(JAR.x0 - 4, JAR.y0 - 4, JAR.x0 + 100, JAR.y0 - 4); c.lineTo(JAR.x1 - 100, JAR.y0 - 4); c.quadraticCurveTo(JAR.x1 + 4, JAR.y0 - 4, JAR.x1 + 4, JAR.y0 + 100); c.lineTo(JAR.x1 + 4, JAR.y1 + 4); }; jp(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
  c.setLineDash([8, 7]); c.strokeStyle = SUB; c.lineWidth = 2.5; c.beginPath(); c.arc(BC.x, BC.y, 66, 0, TAU); if (S.lv > 1) c.stroke(); c.setLineDash([]); jar.forEach((p) => drawP(c, p, 5, W.d, W.low));
  c.beginPath(); for (let i = 0; i <= B.K; i++) { const q = B.pt(i % B.K); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.closePath(); c.fillStyle = 'rgba(240,168,112,.38)'; c.fill(); c.strokeStyle = '#C96A33'; c.lineWidth = 5; c.stroke(); B.inb.forEach((p) => drawP(c, p, 5, W.d, W.low)); fx.draw(c, true);
  jp(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke(); jp(); c.strokeStyle = 'rgba(84,101,93,.45)'; c.lineWidth = 2; c.stroke();
}

/* ───────── ③ 피스톤 셋 ───────── */
const CX = [150, 420, 690], NEED = [0, 1, 3], BOT = 548, LPX = 80;
let cyl = [], calm = [0, 0, 0], bobs = [0, 0, 0];
const pOut = (i) => 1 + S.wt[i], weightHome = (i) => ({ x: 836 + (i % 2) * 0, y: 250 + i * 84 }), watch3 = { x: 836, y: 420 }, left = () => 4 - S.wt[1] - S.wt[2];
function initCyl() { cyl = CX.map((x) => new Cylinder({ x0: x - 88, x1: x + 88, bot: BOT, lpx: LPX, n: 230, r: 3.2, vMax: 4, spd: 1.3, M: 14, cf: 3, tp: true })); cyl.forEach((c, i) => { c.y = c.yFor(4 / pOut(i)); c.pin = pOut(i) * c.P1; c.fill(); }); calm = [0, 0, 0]; cnt = null; fx.clear(); }
function g3(V, dt, d) {
  const n = 3; for (let q = 0; q < n; q++) cyl.forEach((c, i) => { const h = c.step(dt / n, pOut(i), q ? null : (p) => fx.sp.length < 90 && fx.add({ x: p.x, y: c.y, nx: 0, ny: -1 }, HOT, false, .6)); if (cnt) cnt.n[i] += h; });
  cyl.forEach((c, i) => { const e = 4 / pOut(i); calm[i] = Math.abs(c.vol() - e) / e < .09 ? calm[i] + dt : Math.max(0, calm[i] - dt * 2); if (!S.set[i] && S.wt[i] === NEED[i] && calm[i] > .8) { S.set[i] = true; sound.ding(); talk(); push(); } });
  if (cnt) { const o = Math.ceil(cnt.t); cnt.t -= dt; if (Math.ceil(cnt.t) !== o) sound.tick(.5); if (cnt.t <= 0) { S.c3 = cnt.n; cnt = null; sound.ding(); talk(); push(); } }
  V.back = (c) => {
    vw.begin(c); cyl.forEach((o, i) => {
      const x = CX[i], l = o.x0 - 7, w = 190; W.shadow(x, FLOOR, 120); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(l, 150, w, BOT - 150); c.fillStyle = '#2f8fe0'; c.beginPath(); o.parts.forEach((p) => { c.moveTo(p.x + 3.2, p.y); c.arc(p.x, p.y, 3.2, 0, TAU); }); c.fill();
      c.fillStyle = SUB; c.beginPath(); c.roundRect(l + 4, o.y - 20, w - 8, 20, 4); c.fill(); if (ART.weight.complete) for (let j = 0; j < S.wt[i]; j++) c.drawImage(ART.weight, x - 28 + (S.wt[i] === 3 ? [-36, 36, 0][j] : 0), o.y - 74 - (j === 2 ? 50 : 0), 58, 58);
      c.strokeStyle = '#fff'; c.lineWidth = 10; c.lineJoin = 'round'; c.beginPath(); c.moveTo(l, 150); c.lineTo(l, BOT + 6); c.lineTo(l + w, BOT + 6); c.lineTo(l + w, 150); c.stroke(); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 2; c.stroke();
    }); fx.draw(c, true); c.restore();
  };
  cyl.forEach((o, i) => { const q = P(CX[i], S.set.every(Boolean) ? 552 : 566), e = 4 / pOut(i), v = S.set[i] ? e : o.vol(), t = P(CX[i], 100); kit.label('v' + i, q.x, q.y, 'name', `부피 <b>${v.toFixed(1)} L</b>${S.set.every(Boolean) ? `<br>속 압력 <b>${pOut(i)} 기압</b>` : ''}${cnt || S.c3 ? `<br>충돌 <b>${cnt ? cnt.n[i] : S.c3[i]}번</b>` : ''}`); if (!sumPhase()) kit.label('q' + i, t.x, t.y, 'pill', `누르는 압력 ${pOut(i)} 기압`); else { const z = P(CX[i], 158); kit.label('q' + i, z.x, z.y, 'name', `누르는 압력 ${pOut(i)} 기압`); } if (d && d.n[0] === 'w' && d.n !== 'watch' && S.wt[i] < NEED[i]) V.rings.push({ ...P(CX[i], o.y - 50), r: 50 * vw.s, hot: overCyl(d) === i }); });
  if (left()) for (let i = 0; i < left(); i++) { const h = kit.held('w' + i) ? d : P(weightHome(i).x, weightHome(i).y); V.tools.push({ ...h, r: Math.max(26, 36 * vw.s), art: 'weight', held: kit.held('w' + i) }); }
  else if (S.set.every(Boolean) && !S.c3) { if (cnt) { const q = P(836, 300); kit.label('ct', q.x, q.y, 'pill', `${Math.ceil(cnt.t)}초`); } else { const h = kit.held('watch') ? d : P(watch3.x, watch3.y), s = P(CX[1], 320); V.rings.push({ ...s, r: 46 * vw.s, hot: d && near(d, { ...s, r: 60 * vw.s }) }); V.tools.push({ ...h, r: Math.max(30, 40 * vw.s), art: 'watch', held: kit.held('watch') }); } }
  else if (sumPhase()) { SUM.forEach((o, i) => { if (S.sum === 3 && i !== 2) return; const q = P(o.x, o.y); V.rings.push({ ...q, r: 32 * vw.s, hot: d && near(d, { ...q, r: 50 * vw.s }) }); const e = P(o.x, o.y + 38); kit.label('su' + i, e.x, e.y, 'name', o.t); }); const f = S.sum === 3 ? P(SUM[2].x, SUM[2].y) : kit.held('flag') ? d : P(836, 400); V.tools.push({ ...f, r: (S.sum === 3 ? 30 : 40) * vw.s, art: 'flag', held: kit.held('flag'), fixed: S.sum === 3 }); }
  if (W.tall || !(cnt || S.c3)) kit.note('추 하나는 1 기압만큼 더 눌러요. 세 원통 속 입자의 수와 온도는 같아요.');
}
const SUM = [[190, '입자가 빨라져서'], [440, '입자가 늘어나서'], [690, '더 자주 충돌해서']].map(([x, t]) => ({ x, y: 55, t })), sumPhase = () => !!S.c3, overCyl = (d) => { const u = U(d.x, d.y); return CX.findIndex((x) => Math.abs(u.x - x) < 105 && u.y < BOT); };

/* ───────── ④ 바닷속 공기 방울 ───────── */
const bub = [0, 1].map(() => Array.from({ length: 8 }, () => { const a = rand(0, TAU); return { x: rand(-.5, .5), y: rand(-.5, .5), vx: Math.cos(a), vy: Math.sin(a) }; }));   // 두 방울: 입자 수·빠르기(px/s)가 같음
const sea = () => { const y0 = W.top + 74 * W.k, y1 = W.H - 90 * W.k; return { y0, y1, x: W.W * (W.tall ? .5 : .44), Y: (m) => y0 + 34 * W.k + (y1 - y0 - 34 * W.k) * m / 30, D: (y) => (y - y0 - 34 * W.k) / (y1 - y0 - 34 * W.k) * 30 }; }, wp = (m) => 1 + m / 10, bR = (m) => 62 * Math.max(.8, W.k) / Math.sqrt(wp(m)), bubAt = () => { const s = sea(); return { x: s.x, y: s.Y(S.dep) }; };
const lens4 = () => ({ x: W.W * .16, y: W.H * .62 }), Z4 = () => { const R = Math.min(W.W * .15, (W.H - W.top) * .27), y = W.top + (W.H - W.top) * .5; return { R, y, x: W.tall ? [W.W * .25, W.W * .72] : [W.W * .3, W.W * .66] }; }, FL4 = () => { const y = W.H - (W.tall ? 200 : 128 * W.k); return [['물이 공기를 넣어 주어서', .2], ['누르는 압력이 작아져서', .5], ['입자가 하나하나 커져서', .8]].map(([t, x]) => ({ x: W.W * x, y, r: 36 * Math.max(.85, W.k), t })); }, flag4 = () => ({ x: W.W * (W.tall ? .5 : .92), y: W.tall ? W.H - 64 : W.H * .55 });
function g4(V, dt, d, k) {
  const s = sea(), q = bubAt(), R = bR(S.dep); const zR = Z4().R; bub.forEach((a, i) => a.forEach((p) => { const f = 105 * k * dt / (zR / Math.sqrt(wp(i ? 0 : 30))); p.x += p.vx * f; p.y += p.vy * f; const r = Math.hypot(p.x, p.y); if (r > .86) { const nx = p.x / r, ny = p.y / r, v = p.vx * nx + p.vy * ny; p.x = nx * .86; p.y = ny * .86; if (v > 0) { p.vx -= 2 * v * nx; p.vy -= 2 * v * ny; } } }));
  if (S.risen && !kit.held('bub')) S.dep = 0;
  const ball = (c, x, y, R, pr, a) => { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4 * k; c.stroke(); if (pr) { c.fillStyle = COLORS.n2[0]; a.forEach((p) => { c.beginPath(); c.arc(x + p.x * R, y + p.y * R, pr, 0, TAU); c.fill(); }); } else { c.strokeStyle = '#fff'; c.lineWidth = 5 * k; c.beginPath(); c.arc(x, y, R * .7, 3.5, 4.5); c.stroke(); } };
  V.back = (c) => {
    const g = c.createLinearGradient(0, s.y0, 0, W.H); g.addColorStop(0, '#7CC3DE'); g.addColorStop(1, '#1F5F86'); c.fillStyle = g; c.fillRect(0, s.y0, W.W, W.H - s.y0); c.strokeStyle = '#fff'; c.lineWidth = 5 * k; c.beginPath(); for (let x = 0; x <= W.W; x += 12) c.lineTo(x, s.y0 + Math.sin(x * .02 + W.t * 1.4) * 4 * k); c.stroke(); c.fillStyle = '#C9B083'; c.beginPath(); c.moveTo(0, W.H); c.lineTo(0, W.H - 40 * k); c.quadraticCurveTo(W.W * .4, W.H - 74 * k, W.W, W.H - 34 * k); c.lineTo(W.W, W.H); c.fill();
    if (S.zoom) { const z = Z4(); [[z.x[0], 30], [z.x[1], 0]].forEach(([x, m]) => { const RR = z.R / Math.sqrt(wp(m)); ball(c, x, z.y, RR * .94, 7.5 * k, bub[m ? 0 : 1]); const n = Math.round(wp(m)); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5, len = (14 + 13 * n) * k; W.arrow(x + Math.cos(a) * (RR + len + 6 * k), z.y + Math.sin(a) * (RR + len + 6 * k), x + Math.cos(a) * (RR + 4 * k), z.y + Math.sin(a) * (RR + 4 * k), 5 * k + n * k, '#17405C'); } }); return; }
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.fillStyle = '#fff'; c.lineWidth = 3; c.font = W.font(Math.max(15, 17 * k), 700); c.textAlign = 'left'; c.textBaseline = 'middle'; const lx = s.x + 130 * k; c.beginPath(); c.moveTo(lx, s.Y(0)); c.lineTo(lx, s.Y(30)); c.stroke(); [0, 10, 20, 30].forEach((m) => { c.beginPath(); c.moveTo(lx - 10, s.Y(m)); c.lineTo(lx + 10, s.Y(m)); c.stroke(); c.fillText(m ? `${m} m` : '수면', lx + 18, s.Y(m)); });
    // 잠수부
    const x = s.x - 200 * k, y = s.Y(27); c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#20312A'; c.beginPath(); c.roundRect(-96, -14, 110, 34, 17); c.fill(); c.fillStyle = '#C2412D'; c.beginPath(); c.roundRect(-70, -36, 72, 24, 12); c.fill(); c.fillStyle = '#1F6F5C'; c.beginPath(); c.moveTo(-90, 0); c.lineTo(-150, -22 + Math.sin(W.t * 2) * 8); c.lineTo(-146, 22 + Math.sin(W.t * 2) * 8); c.fill(); c.fillStyle = '#F0C6A4'; c.beginPath(); c.arc(34, -4, 25, 0, TAU); c.fill(); c.fillStyle = '#20312A'; c.beginPath(); c.arc(30, -10, 26, 2.8, 5.6); c.fill(); c.fillStyle = '#A9D3E8'; c.strokeStyle = '#20312A'; c.lineWidth = 4; c.beginPath(); c.roundRect(36, -16, 24, 18, 6); c.fill(); c.stroke(); c.restore();
    ball(c, q.x, q.y, R); if (!S.risen) { c.strokeStyle = TOOL; c.lineWidth = 6 * k; c.beginPath(); c.arc(q.x, q.y, Math.max(R + 9 * k, 34), 0, TAU); c.stroke(); }
  };
  if (S.zoom) { const z = Z4(); ['깊이 30 m<br>누르는 압력 약 4 기압', '수면 가까이<br>누르는 압력 약 1 기압'].forEach((t, i) => kit.label('z' + i, z.x[i], z.y - z.R - (W.tall ? 110 : 96 * k), 'name', t)); ['입자 8개', '입자 8개'].forEach((t, i) => kit.label('y' + i, z.x[i], z.y + z.R + 26 * k, 'name', t)); FL4().forEach((o, i) => { if (S.why === 2 && i !== 1) return; V.rings.push({ ...o, hot: d && near(d, o) }); kit.label('f' + i, o.x, o.y + o.r + 6, 'name', o.t); }); const f = S.why === 2 ? FL4()[1] : kit.held('flag') ? d : flag4(); V.tools.push({ x: f.x, y: f.y, r: (S.why === 2 ? 32 : 44) * Math.max(.85, k), art: 'flag', held: kit.held('flag'), fixed: S.why === 2 }); return; }
  kit.label('dp', s.x + (W.tall ? 315 : 345) * k, q.y - 18, 'name', `방울을 누르는 압력 <b>약 ${wp(S.dep).toFixed(1)} 기압</b>`);
  if (S.risen) { const h = kit.held('lens') ? d : lens4(); V.tools.push({ ...h, r: 48 * Math.max(.85, k), art: 'glass', held: kit.held('lens') }); }
}

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (a, b, t) => kit.hint(a, b, t), HV = (a, b, t) => H(() => P(a().x, a().y), () => P(b().x, b().y), t), look = (t) => ({ action: 'look', target: '#scene', text: t });
const MISSIONS = [
  { id: 'connect', tab: 'g1', label: '센서연결', text: '압력 센서의 연결 관을 끌어 주사기 끝에 꽂아 보세요', ok: () => S.on, hint: () => H(plugHome, plugAt, '연결 관을 주사기 끝 동그라미에 꽂아요') },
  { id: 'record', tab: 'g1', label: '측정', text: '피스톤을 노란 세모 눈금까지 밀고, 부피가 줄 때마다 압력이 어떻게 변하는지 재어 보세요', ok: () => S.rec.length >= 6, hint: () => H(rodAt, () => ({ x: rig().X(next() ?? 4) + rig().h * .72, y: rig().y }), '손잡이를 노란 세모 눈금까지 밀고 잠깐 기다려요') },
  { id: 'graph', tab: 'g1', label: '그래프', text: '연필을 끌어 여섯 점을 부드럽게 이어 보세요', ok: () => S.curve, hint: () => H(penAt, () => { const m = W.graphXY(chart()); return { x: m.X(506), y: m.Y(4) }; }, '연필을 잡고 오른쪽 끝 점까지 끌어요') },
  { id: 'share', tab: 'g1', label: '공통점', text: '다른 모둠의 그래프를 끌어 내 그래프에 겹쳐 보세요. 모양이 비슷한가요?', ok: () => S.share, hint: () => H(sheetHome, () => { const g = gbox(); return { x: g.x + g.w / 2, y: g.y + g.h / 2 }; }, '다른 모둠의 그래프를 내 그래프 위에 놓아요') },
  { id: 'relation', tab: 'g1', label: '관계', text: '그래프를 보고, 압력이 커질수록 부피가 어떻게 되는지 알맞은 것을 끌어 놓으세요', ok: () => S.rel === 'down', hint: () => H(relSlot, relSlot, '그래프에서 오른쪽으로 갈수록 높이가 어떻게 되는지 보고 골라요') },
  { id: 'pump', tab: 'g2', label: '공기빼기', text: '펌프 손잡이를 여러 번 눌러 용기 속 공기를 빼 보세요. 풍선은 어떻게 될까요?', ok: () => S.pumped, hint: () => HV(() => ({ x: PX, y: hand0 }), () => ({ x: PX, y: hand0 + 110 }), '손잡이를 아래로 눌렀다가 다시 올리기를 되풀이해요') },
  { id: 'count', tab: 'g2', label: '충돌세기', text: '초시계를 커진 풍선에 대고, 입자가 풍선에 충돌하는 횟수를 처음과 견주어 보세요', ok: () => S.cnt1 > 0, hint: () => (cnt ? look('5초 동안 지켜봐요') : HV(() => watch2, () => BC, '초시계를 끌어 풍선 위에 놓아요')) },
  { id: 'refill', tab: 'g2', label: '공기넣기', text: '밸브를 위로 당겨 공기를 다시 넣어 보세요', ok: () => S.refilled, hint: () => (refill > 0 ? look('풍선의 크기를 지켜봐요') : HV(valveAt, () => ({ x: valveAt().x, y: valveAt().y - 60 }), '빨간 밸브를 위로 당겨요')) },
  { id: 'model', tab: 'g2', label: '입자그림', text: '공기를 빼서 커진 풍선 속은 어떤 모습일까요? 깃발을 끌어 알맞은 그림에 놓으세요', ok: () => S.model === 3, hint: () => HV(() => flag2, () => flag2, '처음 풍선과 입자의 수, 크기를 견주어 보고 골라요') },
  { id: 'press', tab: 'g3', label: '압력바꾸기', text: '가운데 피스톤에 추 1개, 오른쪽 피스톤에 추 3개를 끌어 올려 보세요', ok: () => S.set.every(Boolean), hint: () => (!left() ? look('피스톤이 멈출 때까지 지켜봐요') : HV(() => weightHome(left() - 1), () => ({ x: CX[S.wt[1] ? 2 : 1], y: cyl[S.wt[1] ? 2 : 1].y - 50 }), '추를 피스톤 위로 끌어 올려요')) },
  { id: 'count3', tab: 'g3', label: '피스톤충돌', text: '초시계를 가운데 동그라미에 놓아 세 피스톤에 충돌하는 횟수를 함께 세어 보세요', ok: () => !!S.c3, hint: () => (cnt ? look('5초 동안 지켜봐요') : HV(() => watch3, () => ({ x: CX[1], y: 320 }), '초시계를 끌어 동그라미에 놓아요')) },
  { id: 'summary', tab: 'g3', label: '설명', text: '부피가 작아지면 기체의 압력이 커지는 까닭은 무엇일까요? 깃발을 알맞은 곳에 놓으세요', ok: () => S.sum === 3, hint: () => HV(() => ({ x: 836, y: 400 }), () => ({ x: 836, y: 400 }), '세 원통에서 다른 것이 무엇인지 보고 골라요') },
  { id: 'rise', tab: 'g4', label: '방울올리기', text: '잠수부가 내쉰 공기 방울을 수면까지 끌어 올려 보세요', ok: () => S.risen, hint: () => H(bubAt, () => ({ x: sea().x, y: sea().Y(0) }), '공기 방울을 잡고 수면까지 천천히 올려요') },
  { id: 'zoom', tab: 'g4', label: '방울속', text: '돋보기를 공기 방울에 대고 방울 속을 견주어 보세요', ok: () => S.zoom, hint: () => H(lens4, bubAt, '돋보기를 끌어 공기 방울 위에 놓아요') },
  { id: 'why', tab: 'g4', label: '결론', text: '공기 방울이 올라오면서 커지는 까닭은 무엇일까요? 깃발을 알맞은 곳에 놓으세요', ok: () => S.why === 2, hint: () => H(flag4, flag4, '두 방울의 입자와 누르는 압력을 견주어 보고 골라요') },
];
const GROUPS = [{ id: 'g1', tab: '1 주사기', name: '주사기와 압력 센서' }, { id: 'g2', tab: '2 풍선', name: '감압 용기 속 풍선' }, { id: 'g3', tab: '3 입자 모형', name: '입자 모형' }, { id: 'g4', tab: '4 바닷속', name: '바닷속 공기 방울' }];
const shell = new StageShell({
  unit: '22-1-6-1-02', title: '기체의 압력과 부피 관계', version: 2, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 기록수: `${S.rec.length}/6`, 최저용기압력: `${S.minP.toFixed(1)} kPa`, 방울: S.risen ? '수면까지' : '-' }), snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ tab: ['syringe', 'jar', 'piston', 'bubble'][G.indexOf(S.g)], sensorConnected: S.on, syringeVolume: +S.v.toFixed(1), syringePressure: S.on ? pOf(S.v) : null, records: S.rec.map((v) => ({ v, p: pOf(v) })), recordCount: S.rec.length, graphShown: S.curve, shared: S.share, relationAnswer: S.rel, relationTries: S.relTries, jarPressure: kPa(), minJarPressure: S.minP, balloonScale: +((B.meanR() / 66) ** 2).toFixed(2), balloonCounts: [{ p: 101.3, n: S.cnt0 }, ...(S.cnt1 ? [{ p: S.minP, n: S.cnt1 }] : [])], modelAnswer: S.model, modelTries: S.modelTries, pressTried: [1, 2, 4].filter((_, i) => S.set[i]), pistonCounts: S.c3 ? { 1: S.c3[0], 2: S.c3[1], 4: S.c3[2] } : {}, summaryAnswer: S.sum, summaryTries: S.sumTries, bubbleDepth: +S.dep.toFixed(1), waterPressure: +wp(S.dep).toFixed(1), bubblesRisen: S.risen ? 1 : 0, zoomOn: S.zoom, whyAnswer: S.why, whyTries: S.whyTries });
  shell.check();
}
const KEYS = { g1: ['on', 'v', 'rec', 'curve', 'share', 'rel'], g2: ['lv', 'pumped', 'cnt0', 'cnt1', 'refilled', 'model'], g3: ['wt', 'set', 'c3', 'sum'], g4: ['dep', 'risen', 'zoom', 'why'] }, init = () => ({ g1: initSyr, g2: initJar, g3: initCyl, g4: () => {} })[S.g]();
function go(g) { kit.end_(true); if (shell.groupDone(g)) { const f = fresh(); KEYS[g].forEach((k) => { S[k] = f[k]; }); } S.g = g; enter(); }
function enter() { spoken = ''; vw.fit(); shell.clearBubbles(); shell.closeModal(); shell.learn(null); init(); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.rel === 'down') return say('g1', '온도가 일정할 때 <b>압력이 커지면 기체의 부피가 작아져요</b>. 이 관계를 <b>보일 법칙</b>이라고 해요', '다음', () => go('g2'));
  if (S.g === 'g2') { if (S.model === 3) return say('g2', '<b>용기 속 압력이 작아져</b> 풍선이 커졌어요. 입자의 수와 크기는 그대로이고, 풍선에 덜 자주 충돌해요', '다음', () => go('g3')); if (S.refilled) return void (spoken = 'x', shell.learn(null)); }
  if (S.g === 'g3' && S.sum === 3) return say('g3', '부피가 작아지면 같은 수의 입자가 좁은 곳에서 <b>더 자주 충돌</b>해 기체의 압력이 커져요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.why === 2) return say('g4', '누르는 <b>압력이 작아질수록 방울의 부피가 커져요</b>(보일 법칙). 입자의 수와 크기는 그대로예요', '처음 실험으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); fx.step(dt); ({ g1, g2, g3, g4 })[S.g](V, dt, kit.d, k); kit.end(); W.V = V; };
const near = (d, q) => Math.hypot(d.x - q.x, d.y - q.y) < Math.max(46, (q.r || 40) * 1.4);

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const at = (n, q, r = 50) => (Math.hypot(x - q.x, y - q.y) < Math.max(34, r) ? { n, x: q.x, y: q.y } : null), av = (n, q, r = 48) => at(n, P(q.x, q.y), r * vw.s);
  if (S.g === 'g1') { if (!S.on) return at('plug', plugHome()); if (next()) return at('rod', rodAt(), 60); if (!S.curve) return at('pen', penAt()); if (!S.share) return at('sheet', sheetHome()); if (S.rel === 'down') return null; for (let i = 0; i < 3; i++) { const q = at('t' + i, tile(i), 44); if (q) return q; } return null; }
  if (S.g === 'g2') { if (S.refilled) return S.model === 3 ? null : av('flag', flag2); if (!S.pumped) return av('pump', { x: PX, y: hand0 }, 56); if (!S.cnt1) return cnt ? null : av('watch', watch2); return refill > 0 ? null : av('valve', valveAt(), 52); }
  if (S.g === 'g3') { for (let i = left() - 1; i >= 0; i--) { const q = av('w' + i, weightHome(i), 42); if (q) return q; } if (left() || !S.set.every(Boolean)) return null; if (!S.c3) return cnt ? null : av('watch', watch3); return S.sum === 3 ? null : av('flag', { x: 836, y: 400 }); }
  if (S.zoom) return S.why === 2 ? null : at('flag', flag4()); return S.risen ? at('lens', lens4(), 54) : at('bub', bubAt(), 60);
}
function move(d, x, y) {
  if (d.n === 'rod') { const r = rig(), o = S.v; S.v = clamp((x - d.dx - r.h * .72 - r.x0) / r.L * VMAX, 4, 20); if (Math.floor(o) !== Math.floor(S.v)) sound.tick(1 - S.v / 24); const n = next(); if (n && Math.abs(S.v - n) < .3) S.v = n; }
  if (d.n === 'pen') { const o = pen || pOf(20), p = clamp(W.graphXY(chart()).T(x - d.dx), pOf(20), pOf(4)); if (p > o && p < o + 130) pen = p; if (Math.floor(o / 40) !== Math.floor(pen / 40)) sound.tick(.4); if (pen >= pOf(4) - 6) { S.curve = true; kit.d = null; sound.chime(); push(); } }
  if (d.n === 'pump') { const v = handleY() - hand0; if (armed && v > 96) { armed = false; stroke(); } if (v < 40) armed = true; }
  if (d.n === 'valve') { valve = clamp((d.y0 - y) / vw.s, 0, 60); if (valve > 48) { kit.d = null; openValve(); } }
  if (d.n === 'bub') { const o = S.dep; S.dep = clamp(sea().D(y - d.dy), 0, 30); if (Math.floor(o / 3) !== Math.floor(S.dep / 3)) sound.bubble(); if (S.dep < .6) { S.dep = 0; S.risen = true; kit.d = null; sound.chime(); push(); } }
}
function drop(d, cancel) {
  const n = d.n, no = () => sound.softLow(), g = gbox();
  if (n === 'plug') { if (!cancel && near(d, { ...plugAt(), r: 44 })) { S.on = true; sound.thud(.4); push(); } else no(); return; }
  if (['rod', 'pen'].includes(n)) { push(); return; } if (n === 'pump') { armed = true; return; } if (n === 'valve') { valve = 0; return; } if (n === 'bub') { push(); return; }
  if (cancel) return no();
  if (n === 'sheet') { if (d.x > g.x && d.x < g.x + g.w && d.y > g.y && d.y < g.y + g.h) { S.share = true; sound.chime(); push(); } else no(); return; }
  if (n === 'watch') { if (S.g === 'g2' ? near(d, { ...P(BC.x, BC.y), r: 80 * vw.s }) : near(d, { ...P(CX[1], 320), r: 56 * vw.s })) startCount(); else no(); return; }
  if (n === 'lens') { if (near(d, { ...bubAt(), r: 70 * W.k })) { S.zoom = true; sound.chime(); push(); } else no(); return; }
  if (n === 'flag') { const i = S.g === 'g2' ? inCard(d) : S.g === 'g3' ? SUM.findIndex((o) => near(d, { ...P(o.x, o.y), r: 60 * vw.s })) : FL4().findIndex((o) => near(d, { ...o, r: o.r * 1.5 })); if (i < 0) return no(); choose(i); return; }
  if (n[0] === 't') { if (!near(d, relSlot())) return no(); relate(+n[1]); return; }
  if (n[0] === 'w') { const i = overCyl(d); if (i < 0 || S.wt[i] >= NEED[i]) { no(); if (i >= 0) { const q = P(CX[i], 210); shell.bubble(q.x, q.y, i ? '이 피스톤에는 추를 다 올렸어요' : '이 피스톤은 비교용이에요', 1600); } return; } put(i); }
}
function put(i) { S.wt[i]++; calm[i] = 0; sound.thud(.6); push(); }
function relate(i) { S.relTries++; S.rel = TL[i][0]; if (S.rel === 'down') { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); const q = relSlot(); shell.bubble(q.x, q.y, '그래프의 오른쪽 끝과 왼쪽 끝을 견주어 보세요', 2200); } push(); }
function startCount() { cnt = S.g === 'g2' ? { t: 5, n: 0 } : { t: 5, n: [0, 0, 0] }; sound.on(); }
function choose(i) {
  const good = S.g === 'g4' ? i === 1 : i === 2; if (S.g === 'g2') { S.model = i + 1; S.modelTries++; } else if (S.g === 'g3') { S.sum = i + 1; S.sumTries++; } else { S.why = i + 1; S.whyTries++; }
  if (good) { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); const q = S.g === 'g2' ? P(CARD[i].x, CARD[i].y) : S.g === 'g3' ? P(SUM[i].x, 130) : FL4()[i]; shell.bubble(q.x, q.y - (S.g === 'g4' ? 70 : 0), S.g === 'g2' ? (i ? '처음 풍선과 입자의 크기가 같은가요?' : '처음 풍선과 입자의 수가 같은가요?') : S.g === 'g3' ? (i ? '원통에 입자를 더 넣었나요?' : '온도가 같으면 입자의 빠르기도 같아요') : '두 방울의 입자를 다시 견주어 보세요', 2400); } push();
}
function key() {
  if (S.g === 'g1') { if (!S.on) S.on = true; else if (next()) { S.v = next(); S.rec.push(S.v); } else if (!S.curve) S.curve = true; else if (!S.share) S.share = true; else { if (S.rel !== 'down') relate(S.relTries % 3); return; } sound.ding(); talk(); push(); }
  else if (S.g === 'g2') { if (S.refilled) { if (S.model !== 3) choose(S.modelTries % 3); } else if (!S.pumped) stroke(); else if (!S.cnt1) { if (!cnt) startCount(); } else openValve(); }
  else if (S.g === 'g3') { if (left()) put(S.wt[1] ? 2 : 1); else if (S.set.every(Boolean)) { if (!S.c3) { if (!cnt) startCount(); } else if (S.sum !== 3) choose(S.sumTries % 3); } }
  else if (!S.risen) { S.risen = true; S.dep = 0; sound.chime(); push(); } else if (!S.zoom) { S.zoom = true; sound.chime(); push(); } else if (S.why !== 2) choose([0, 2, 1][S.whyTries % 3]);
}
W.onSize = () => { if (kit.d) kit.end_(true); vw.fit(); if (shell) init(); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, P, B, cyl: () => cyl.map((c) => +c.vol().toFixed(2)), cnt: () => cnt, pos: { plugHome, plugAt, rodAt, rig, penAt, chart, sheetHome, gbox, tile, relSlot, PX, watch2, BC, valveAt, CARD, flag2, weightHome, CX, watch3, SUM, bubAt, sea, lens4, flag4, FL4 } };   // 자동 점검용
