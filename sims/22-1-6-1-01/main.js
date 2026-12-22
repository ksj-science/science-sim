// 기체의 압력과 대기압 — ① 페트병 속 기체 ② 유리 종 속 풍선(모든 방향·대기압) ③ 빨대 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import { rand, makeP, airKind, move as step1, keepIn, keepOutRect, keepOutRound, FX, drawP } from '../../lib/gas.js';
import { Membrane, setMaxwell, PR, KT } from '../../lib/gas-membrane.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.deskWide = .9; W.deskTall = .8; W.size();
const sign = (d) => svg(60, 60, `<path d="${d}" fill="none" stroke="#20312A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
Object.assign(ART, {
  gt: sign('M18 14l26 16-26 16'), eq: sign('M14 22h32M14 38h32'), lt: sign('M42 14L16 30l26 16'), up: sign('M30 48V12M15 27l15-15 15 15'), ud: sign('M30 10v40M19 21l11-11 11 11M19 39l11 11 11-11'), turn: sign('M46 30a16 16 0 1 1-6-12M42 8v11H31'),
  cap: svg(60, 60, '<path d="M10 20q0-6 6-6h28q6 0 6 6v26H10z" fill="#1F6F5C"/><path d="M18 22v18M26 22v18M34 22v18M42 22v18" stroke="#BFE3D4" stroke-width="3" stroke-linecap="round"/>'),
  watch: svg(60, 60, '<path d="M25 4h10v7H25z" fill="#54655D"/><circle cx="30" cy="34" r="21" fill="#fff" stroke="#54655D" stroke-width="5"/><path d="M30 34V20" stroke="#C2412D" stroke-width="5" stroke-linecap="round"/><path d="M30 34l9 6" stroke="#20312A" stroke-width="5" stroke-linecap="round"/>'),
  hand: svg(60, 60, '<path d="M16 30V17q0-4 4-4t4 4v-6q0-4 4-4t4 4v5q0-4 4-4t4 4v5q0-3 4-3t4 4v14q0 20-17 20-9 0-13-8L10 37q-2-5 1-7 3-1 5 0z" fill="#F0C6A4" stroke="#A97247" stroke-width="3" stroke-linejoin="round"/>'),
  glass: svg(60, 60, '<circle cx="25" cy="25" r="16" fill="#E4F1F5" stroke="#20312A" stroke-width="6"/><path d="M37 37l15 15" stroke="#20312A" stroke-width="8" stroke-linecap="round"/>'),
});
/* 장면은 880×600 가상 좌표(바닥 y = 560)를 화면에 맞춰 늘림 */
const FLOOR = 560, CO = { gas: '#2F7F96', in: '#D9702B', air: '#2C6FB0', rub: '#B8457B' };
const vt = () => { const y1 = W.ty + 14 * W.k, s = Math.min(W.W / 880, (y1 - W.top + 16) / FLOOR); return { s, ox: W.W / 2 - 440 * s, oy: y1 - FLOOR * s }; };
let T = vt();
const P = (x, y) => ({ x: T.ox + x * T.s, y: T.oy + y * T.s }), U = (x, y) => ({ x: (x - T.ox) / T.s, y: (y - T.oy) / T.s });
const world = () => ({ x0: -T.ox / T.s, x1: (W.W - T.ox) / T.s, y0: (W.top - 26 - T.oy) / T.s });
const cage = (p, r) => { const b = world(); if (p.x < b.x0 + r) { p.x = b.x0 + r; p.vx = Math.abs(p.vx); } else if (p.x > b.x1 - r) { p.x = b.x1 - r; p.vx = -Math.abs(p.vx); } if (p.y < b.y0 + r) { p.y = b.y0 + r; p.vy = Math.abs(p.vy); } else if (p.y > FLOOR - r) { p.y = FLOOR - r; p.vy = -Math.abs(p.vy); } };
const scatter = (n, ok, kind = airKind) => { const b = world(), a = []; for (let i = 0, g = 0; i < n && g < 20000; g++) { const x = rand(b.x0 + 8, b.x1 - 8), y = rand(b.y0 + 8, FLOOR - 8); if (!ok(x, y)) continue; a.push(makeP(x, y, kind())); i++; } return a; };
let thin = false;   // 느린 기기에서는 바깥 공기 입자를 절반만
const airN = (per) => { const b = world(); return Math.round((thin ? .5 : 1) * Math.min(330, per * (b.x1 - b.x0) * (FLOOR - b.y0) / 1e5)); };

/* ───────── 상태 ───────── */
const NA = 45, NB = 15, DIRS = ['up', 'right', 'down', 'left'], DKO = { up: '위', right: '오른쪽', down: '아래', left: '왼쪽' }, LOW = 7, SEQ = ['earth', 'space', 'sealed', 'why'];
const fresh = () => ({ g: 'g1', opened: false, open: false, nb: NA, runs: [], press: [false, false], cmp: { count: '', pressure: '' }, tries: 0, look: false, dir: 'up', rec: { up: null, right: null, down: null, left: null }, lv: 0, minP: 1, pumped: false, refilled: false, st: 'earth', reached: false, suck: { earth: 0, space: 0, sealed: 0 }, why: 0, whyTries: 0 });
let S = fresh(), spoken = '', fx = new FX();
const lv2p = () => Math.round((1 - .1 * S.lv) * 10) / 10, atmo = (v) => `약 ${v.toFixed(1)} 기압`;

/* ───────── ① 페트병 ───────── */
const BX = [205, 675], BOX = (i) => ({ x0: BX[i] - 100, x1: BX[i] + 100, y0: 120, y1: 335, rt: 78 }), NECK = 27;
let bot = [[], []], air = [], cnt = null, hold = [0, 0], dent = [0, 0], leave = 0;
const outB = (x, y) => BX.every((b) => Math.abs(x - b) > 116 || y < 40 || (y < 116 && Math.abs(x - b) > 44));
function initBottle() { bot = [NA, S.opened ? NB : NA].map((n, i) => Array.from({ length: n }, () => makeP(BX[i] + rand(-68, 68), rand(150, 325), 'gas'))); if (S.opened) S.nb = NB; S.open = false; air = scatter(airN(26), outB); cnt = null; hold = [0, 0]; dent = [0, 0]; fx.clear(); }
const pB = (i) => (i ? bot[1].filter((p) => !p.leave).length / NB : NA / NB);
const capHome = () => ({ x: BX[1], y: S.open ? 20 : 74 }), capOpenAt = { x: BX[1] - 118, y: 62 };
const capAt = () => (S.open ? capOpenAt : { x: BX[1], y: 66 }), watchHome = { x: 440, y: 520 }, watchSpot = { x: 440, y: 300, r: 48 }, handHome = { x: 440, y: 500 };
const slot = { count: { x: 440, y: 205, r: 38 }, pressure: { x: 440, y: 345, r: 38 } }, signHome = (i) => ({ x: 355 + i * 85, y: 500 }), SG = { gt: '>', eq: '=', lt: '<' };
function stepBottle(dt, d) {
  const hits = [];
  for (let i = 0; i < 2; i++) {
    const b = BOX(i), c = BX[i], q = dent[i] * 14; b.x0 += q; b.x1 -= q;
    for (let n = bot[i].length - 1; n >= 0; n--) { const p = bot[i][n]; step1(p, dt); if (p.leave) { const ty = p.y < b.y0 + 14 ? 20 : b.y0 + 8, dx = c + p.off - p.x, dy = ty - p.y, L = Math.hypot(dx, dy) || 1; p.vx = p.y < b.y0 + 14 ? dx * 6 : dx / L * 330; p.vy = p.y < b.y0 + 14 ? -330 : dy / L * 330; if (p.y < 36) { bot[i].splice(n, 1); const e = makeP(p.x, 28, 'esc', rand(-1, 1), -1); air.push(e); } continue; } const h = keepIn(p, b, 5, null); if (h) { fx.add(h, CO.gas, S.g === 'g1' && !!S.runs.length, .8); if (!h.floor && cnt) cnt.n[i]++; } }
  }
  if (S.open) { leave += dt; while (leave > .045) { leave -= .045; const live = bot[1].filter((p) => !p.leave); if (live.length > NB) { live.sort((a, b) => a.y - b.y); const p = live[Math.floor(Math.random() * 6)]; p.leave = true; p.off = rand(-14, 14); } } S.nb = bot[1].filter((p) => !p.leave).length; }
  for (const p of air) { step1(p, dt); cage(p, 5); BX.forEach((c, i) => { const q = keepOutRound(p, { x0: c - 108, x1: c + 108, y0: 112, y1: FLOOR + 20, rt: 84 }, 5, null); if (q && q.y < 340) fx.add(q, CO.air, false, .6); keepOutRect(p, { x0: c - 34, x1: c + 34, y0: i && S.open ? 74 : 50, y1: 130 }, 5, null); }); }
  if (cnt) { const o = Math.ceil(cnt.t); cnt.t -= dt; if (Math.ceil(cnt.t) !== o) sound.tick(.5); if (cnt.t <= 0) { S.runs = [...S.runs, { a: cnt.n[0], b: cnt.n[1], afterOpen: true }].slice(-3); cnt = null; sound.ding(); push(); } }
  for (let i = 0; i < 2; i++) { const on = kit.held('hand') && over(d, i), want = on ? 1 / (1 + 2 * (pB(i) - 1)) : 0; dent[i] += (want - dent[i]) * (1 - Math.exp(-dt * 7)); if (on) { const o = hold[i]; hold[i] += dt; if (o === 0) sound.soft(); if (o < 1 && hold[i] >= 1 && !S.press[i]) { S.press[i] = true; sound.ding(); const q = P(BX[i], 90); shell.bubble(q.x, q.y, i ? '많이 들어가요' : '조금만 들어가요', 1600); push(); } } else hold[i] = 0; }
}
const over = (d, i) => { const u = U(d.x, d.y); return Math.abs(u.x - BX[i]) < 150 && u.y > 100 && u.y < 380; };
function drawBottle(c, i) {
  const x = BX[i], y0 = 112, d = dent[i] * 34, l = x - 107, r = x + 107, out = () => { c.beginPath(); c.moveTo(x - NECK, 82); c.lineTo(x - NECK, 104); c.bezierCurveTo(x - NECK, 128, l, 128, l, 196); c.quadraticCurveTo(l + d * 2, 260, l, 330); c.lineTo(l, FLOOR - 26); c.quadraticCurveTo(l, FLOOR, l + 26, FLOOR); c.lineTo(r - 26, FLOOR); c.quadraticCurveTo(r, FLOOR, r, FLOOR - 26); c.lineTo(r, 330); c.quadraticCurveTo(r - d * 2, 260, r, 196); c.bezierCurveTo(r, 128, x + NECK, 128, x + NECK, 104); c.lineTo(x + NECK, 82); };
  out(); c.closePath(); c.fillStyle = 'rgba(255,255,255,.62)'; c.fill(); c.save(); out(); c.closePath(); c.clip(); c.fillStyle = '#A9D3E8'; c.fillRect(l - 4, 340, 222, 240); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(l, 340, 214, 4); for (let n = 0; n < 9; n++) { const v = (W.t * .12 + n * .137) % 1; c.globalAlpha = .75 * (1 - v * .4); c.beginPath(); c.arc(l + 22 + (n * 47) % 172, FLOOR - 14 - v * 195, 3 + n % 3, 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); } c.restore();
  bot[i].forEach((p) => drawP(c, p, 6, W.d, W.low)); out(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.stroke(); out(); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 2; c.stroke();
  if (d > 2) { [[l + d, 1], [r - d, -1]].forEach(([q, s]) => W.arrow(q - s * 70, 262, q - s * 8, 262, 13, '#54655D')); }
}
const capDraw = (c, x, y, tool) => { if (ART.cap.complete) c.drawImage(ART.cap, x - 38, y - 38, 76, 76); if (tool) { c.strokeStyle = TOOL; c.lineWidth = 6; c.beginPath(); c.roundRect(x - 33, y - 27, 66, 52, 12); c.stroke(); } };

/* ───────── ② 유리 종 속 풍선 ───────── */
const JAR = { x0: 190, x1: 590, y0: 60, y1: 500, rt: 100 }, BC = { x: 410, y: 300 }, R1 = 66, SE = { x: 282, y: 170, h: 20 }, IN = { x: 584, y: 478 }, PX = 740, NJ = 230;
const JW = JAR.x1 - JAR.x0 - 2 * PR, JH = JAR.y1 - JAR.y0 - 2 * PR, JR = JAR.rt - PR, AJ = JW * JH - 2 * JR * JR * (1 - Math.PI / 4) - (2 * SE.h + 2 * PR) ** 2;
const B = new Membrane({ cx: BC.x, cy: BC.y, R1, Rrest: 30, elFrac: .2, damp: .6, aOut: (R) => AJ - Math.PI * (R + PR) ** 2, nOut0: NJ });
let jar = [], flow = [], lookT = 0, stay = 0, ang = 0, refill = 0, armed = true, valve = 0, warm = 0;
const freeJ = (x, y) => Math.hypot(x - BC.x, y - BC.y) > B.meanR() + 10 && !(Math.abs(x - SE.x) < 30 && Math.abs(y - SE.y) < 30) && x > JAR.x0 + 8 && x < JAR.x1 - 8 && y < JAR.y1 - 8 && y > JAR.y0 + 8 && (y > JAR.y0 + JAR.rt || (x > JAR.x0 + JAR.rt && x < JAR.x1 - JAR.rt) || Math.hypot(x - (x < 390 ? JAR.x0 + JAR.rt : JAR.x1 - JAR.rt), y - JAR.y0 - JAR.rt) < JAR.rt - 10);
const airJ = (x, y) => setMaxwell(makeP(x, y, airKind())), want = () => B.nOutFor(1 - .1 * S.lv);
function initJar() {
  B.setR(B.eqR(lv2p())); const R = B.meanR() - PR - 3; B.inb = Array.from({ length: B.nIn }, () => { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * R; return setMaxwell(makeP(BC.x + Math.cos(a) * q, BC.y + Math.sin(a) * q, 'in')); });
  jar = []; for (let i = 0, n = want(); i < n;) { const x = rand(JAR.x0, JAR.x1), y = rand(JAR.y0, JAR.y1); if (freeJ(x, y)) { jar.push(airJ(x, y)); i++; } } B.resetMeas(lv2p());
  air = scatter(airN(18), outJ); flow = []; lookT = stay = refill = valve = 0; armed = true; ang = DIRS.indexOf(S.dir) * Math.PI / 2; fx.clear();
}
const outJ = (x, y) => !(x > JAR.x0 - 16 && x < JAR.x1 + 16 && y > JAR.y0 - 16) && !(Math.abs(x - PX) < 62 && y > 100) && y < FLOOR - 40;
const temper = (a) => { let s = 0, n = 0; a.forEach((p) => { if (!p.leave) { s += p.vx * p.vx + p.vy * p.vy; n++; } }); if (!n || !s) return; const k = Math.sqrt(2 * KT * n / s); a.forEach((p) => { if (!p.leave) { p.vx *= k; p.vy *= k; } }); };
function stepJar(dt, d) {
  const arrows = S.look || kit.held('lens'), sr = { x0: SE.x - SE.h, x1: SE.x + SE.h, y0: SE.y - SE.h, y1: SE.y + SE.h }, reach = (B.meanR() + 40) ** 2;
  for (let i = jar.length - 1; i >= 0; i--) {
    const p = jar[i]; step1(p, dt);
    if (p.leave) { const dx = IN.x - p.x, dy = IN.y - p.y, L = Math.hypot(dx, dy) || 1; p.vx = dx / L * 320; p.vy = dy / L * 320; const u = p.x - BC.x, v = p.y - BC.y, q = Math.hypot(u, v) || 1, m = B.local(u, v).rm + PR; if (q < m) { p.x = BC.x + u / q * m; p.y = BC.y + v / q * m; } if (L < 14) { jar.splice(i, 1); flow.push({ ...p, t: 0 }); } continue; }
    const w = keepIn(p, JAR, PR, null), s = keepOutRect(p, sr, PR, null); if (w && Math.random() < .3) fx.add(w, CO.air, false, .6);
    if (s) { const f = { up: s.ny === 1, down: s.ny === -1, left: s.nx === 1, right: s.nx === -1 }[S.dir]; fx.add(s, f ? '#C2412D' : '#8B9791', f, f ? 1.3 : .5); }
    const u = p.x - BC.x, v = p.y - BC.y; if (u * u + v * v < reach) { const h = B.collide(p, false); if (h) fx.add(h, CO.air, arrows, 1); }
  }
  for (const p of B.inb) { step1(p, dt); const h = B.collide(p, true); if (h) fx.add(h, CO.in, arrows, 1); }
  B.updMeas(dt, B.stepMem(dt)); warm += dt; if (warm > .2) { warm = 0; temper(jar); temper(B.inb); }
  for (const p of air) { step1(p, dt); cage(p, 5); keepOutRound(p, { x0: JAR.x0 - 10, x1: JAR.x1 + 10, y0: JAR.y0 - 10, y1: FLOOR + 20, rt: 108 }, 5, null); keepOutRect(p, { x0: PX - 52, x1: PX + 52, y0: 250, y1: FLOOR + 20 }, 5, null); }
  flow = flow.filter((p) => { p.t += dt; p.x = IN.x + p.t * 240; p.y = 492; return p.x < PX - 40; });
  if (refill > 0) { refill -= dt; const n = B.nOutFor(1), live = jar.length; for (let i = 0; i < Math.ceil((n - live) * dt / Math.max(dt, refill)); i++) { const p = airJ(IN.x - 12, IN.y - rand(0, 14)); p.vx = -Math.abs(p.vx) - 60; jar.push(p); } if (refill <= 0) { S.lv = 0; S.refilled = true; sound.chime(); talk(); push(); } }
  const a = DIRS.indexOf(S.dir) * Math.PI / 2; if (!kit.held('turn')) ang += Math.atan2(Math.sin(a - ang), Math.cos(a - ang)) * (1 - Math.exp(-dt * 12));
  if (S.look && nDir() < 4) { const o = stay; stay += dt; if (o < 1.2 && stay >= 1.2 && S.rec[S.dir] === null && (S.touched || kit.held('turn'))) { S.rec[S.dir] = lv2p(); sound.ding(); push(); } }
  if (kit.held('lens')) { const u = U(d.x, d.y), q = Math.hypot(u.x - BC.x, u.y - BC.y); if (q < 135) { lookT += dt; if (lookT > 3) { S.look = true; S.rec.up = lv2p(); lookT = 0; kit.d = null; sound.ding(); push(); } } }
}
const nDir = () => DIRS.filter((q) => S.rec[q] !== null).length, turnAt = () => ({ x: SE.x + Math.sin(ang) * 58, y: SE.y - Math.cos(ang) * 58 }), hand0 = 210, handleY = () => (kit.held('pump') ? clamp(U(0, kit.d.y).y, hand0, hand0 + 110) : hand0), valveAt = () => ({ x: 652, y: 446 - valve }), lensHome = { x: 640, y: 340 };
function stroke() { if (S.lv >= 9) return; S.lv++; S.minP = Math.min(S.minP, lv2p()); sound.whoosh(); const n = jar.filter((p) => !p.leave).length - want(), a = jar.filter((p) => !p.leave).sort((p, q) => Math.hypot(p.x - IN.x, p.y - IN.y) - Math.hypot(q.x - IN.x, q.y - IN.y)); for (let i = 0; i < n; i++) a[i].leave = true; if (S.lv >= LOW && !S.pumped) { S.pumped = true; sound.chime(); const q = P(BC.x, JAR.y0 + 40); shell.bubble(q.x, q.y, '바깥에서 미는 입자가 줄어 풍선이 커졌어요', 2600); } push(); }
function openValve() { if (refill > 0) return; refill = 1.5; valve = 0; sound.airIn ? sound.airIn() : sound.whoosh(); push(); }
function drawJar(c, lens) {
  jar.forEach((p) => drawP(c, p, 5, W.d * (lens ? 2 : 1), false)); c.beginPath(); for (let i = 0; i <= B.K; i++) { const q = B.pt(i % B.K); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.closePath(); c.fillStyle = 'rgba(240,168,112,.38)'; c.fill(); c.strokeStyle = '#C96A33'; c.lineWidth = 5; c.stroke(); B.inb.forEach((p) => drawP(c, p, 5, W.d * (lens ? 2 : 1), false)); fx.draw(c, true);
}
function backJar(c) {
  W.shadow(390, FLOOR, 250); c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(JAR.x0 - 34, JAR.y1 + 4, JAR.x1 - JAR.x0 + 68, 22, 8); c.fill(); c.fillStyle = '#3F4F48'; c.beginPath(); c.roundRect(JAR.x0 + 10, JAR.y1 + 24, JAR.x1 - JAR.x0 - 20, FLOOR - JAR.y1 - 24, 8); c.fill();
  c.strokeStyle = '#8B9791'; c.lineWidth = 16; c.beginPath(); c.moveTo(JAR.x1 - 4, 492); c.lineTo(PX - 30, 492); c.stroke(); flow.forEach((p) => drawP(c, p, 5, W.d, W.low));
  const y = handleY(); W.shadow(PX, FLOOR, 74); c.strokeStyle = SUB; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(PX, y); c.lineTo(PX, y + 150); c.stroke(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.roundRect(PX - 42, 300, 84, FLOOR - 304, 12); c.fill(); c.strokeStyle = SUB; c.lineWidth = 4; c.stroke(); c.fillStyle = SUB; c.beginPath(); c.roundRect(PX - 36, y + 130, 72, 20, 6); c.fill(); c.beginPath(); c.roundRect(PX - 50, 290, 100, 18, 7); c.fill(); c.beginPath(); c.roundRect(PX - 60, FLOOR - 16, 120, 16, 6); c.fill();
  c.fillStyle = '#C2412D'; c.beginPath(); c.roundRect(641, 440 - valve, 22, 46, 7); c.fill(); c.fillStyle = SUB; c.beginPath(); c.arc(652, 492, 17, 0, TAU); c.fill();
  const jp = () => { c.beginPath(); c.moveTo(JAR.x0 - 4, JAR.y1 + 4); c.lineTo(JAR.x0 - 4, JAR.y0 + 100); c.quadraticCurveTo(JAR.x0 - 4, JAR.y0 - 4, JAR.x0 + 100, JAR.y0 - 4); c.lineTo(JAR.x1 - 100, JAR.y0 - 4); c.quadraticCurveTo(JAR.x1 + 4, JAR.y0 - 4, JAR.x1 + 4, JAR.y0 + 100); c.lineTo(JAR.x1 + 4, JAR.y1 + 4); }; jp(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
  c.strokeStyle = '#8B9791'; c.lineWidth = 3; c.beginPath(); c.moveTo(BC.x, BC.y + B.meanR()); c.quadraticCurveTo(BC.x + 10, 440, BC.x, JAR.y1 + 4); c.stroke(); c.setLineDash([8, 7]); c.strokeStyle = SUB; c.lineWidth = 2.5; c.beginPath(); c.arc(BC.x, BC.y, B.eqR(1), 0, TAU); if (S.lv > 1) c.stroke(); c.setLineDash([]);
  drawJar(c); c.save(); c.translate(SE.x, SE.y); c.rotate(ang); c.fillStyle = INK; c.beginPath(); c.roundRect(-20, -20, 40, 40, 8); c.fill(); c.fillStyle = '#E2672E'; c.beginPath(); c.roundRect(-20, -22, 40, 11, 4); c.fill(); c.restore();
  jp(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke(); jp(); c.strokeStyle = 'rgba(84,101,93,.45)'; c.lineWidth = 2; c.stroke();
  // 풍선 막을 미는 힘(길이만)
  const e = B.ema, u = 78 / (1.45 * B.P0), x = 18, bar = (yy, v, col) => { let q = x; v.forEach((n, i) => { c.fillStyle = col[i]; c.fillRect(q, yy, Math.max(0, n * u), 20); q += n * u; }); c.strokeStyle = SUB; c.lineWidth = 2; c.strokeRect(x, yy, 112, 20); }; if (S.look) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.roundRect(4, 316, 140, 158, 14); c.fill(); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; const f = Math.max(14, 14 / T.s); c.font = W.font(f); c.fillStyle = CO.in; c.fillText('풍선 속 입자가', x, 332); bar(346, [e.pin], [CO.in]); c.fillStyle = CO.air; c.fillText('유리 종 속 공기와', x, 388); c.fillStyle = CO.rub; c.fillText('고무가', x, 406); bar(420, [e.pout, e.el], [CO.air, CO.rub]); c.fillStyle = SUB; c.fillText('미는 힘', x, 458); }
}

/* ───────── ③ 빨대 ───────── */
const CUP = { x0: 290, x1: 620, y0: 330 }, ST = { x0: 420, x1: 462, top: 156 }, LS = { earth: 400, space: 400, sealed: 380, why: 400 }, HEAD = { x: 470, y: 86, r: 50 }, N0 = 9, SUCK = { x: 690, y: 210 }, LID = 300;
let straw = [], inner = [], h = 0, acc = 0, stars = Array.from({ length: 70 }, () => [Math.random(), Math.random(), rand(1, 2.4)]);
const still = () => S.st === 'why', place = () => (still() ? 'earth' : S.st), surf = () => LS[place()] + h * (place() === 'sealed' ? 160 : 26), topL = () => LS[place()] - h * (LS[place()] - ST.top);
const outC = (x, y) => !(x > ST.x0 - 12 && x < ST.x1 + 12 && y > 128) && Math.hypot(x - HEAD.x, y - HEAD.y) > 66 && (place() === 'sealed' ? !(x > CUP.x0 - 14 && x < CUP.x1 + 14 && y > LID - 24) : !(x > CUP.x0 - 14 && x < CUP.x1 + 14 && y > CUP.y0 - 10) || (x > CUP.x0 + 12 && x < CUP.x1 - 12 && y < LS.earth - 8));
const pS = () => straw.length / N0, pO = () => (place() === 'earth' ? 1 : place() === 'space' ? 0 : 80 / (80 + 160 * h));
function initStraw() { h = still() ? 1 : 0; acc = 0; fx.clear(); const sp = place() === 'space'; air = sp ? [] : scatter(airN(34), outC); inner = place() === 'sealed' ? Array.from({ length: 16 }, (_, i) => makeP(i % 2 ? rand(CUP.x0 + 14, ST.x0 - 14) : rand(ST.x1 + 14, CUP.x1 - 14), rand(LID + 12, 370), airKind())) : []; straw = sp || still() ? [] : Array.from({ length: N0 }, () => makeP(rand(ST.x0 + 7, ST.x1 - 7), rand(ST.top + 8, LS[place()] - 10), airKind())); }
const sucking = () => kit.held('suck') && SUCK.y - U(0, kit.d.y).y > 30;
function stepStraw(dt) {
  if (sucking()) { const o = S.suck[S.st]; S.suck[S.st] += dt; acc += dt; if (acc > .16) { acc = 0; if (straw.length) { straw.sort((a, b) => a.y - b.y); straw.shift(); sound.tick(.2); } } if (o < 2 && S.suck[S.st] >= 2 && S.st !== 'earth') { sound.chime(); talk(); push(); } }
  const go_ = clamp((pO() - pS()) / .95, 0, 1); h += (go_ - h) * (1 - Math.exp(-dt * (go_ > h ? 1.8 : 1.2))); if (S.st === 'earth' && !S.reached && h > .94) { S.reached = true; sound.bubble(); sound.chime(); talk(); push(); }
  const sy = surf(), tl = topL();
  for (const p of air) { step1(p, dt); cage(p, 5); const w = { x0: CUP.x0 - 8, x1: CUP.x0 + 8, y0: CUP.y0, y1: FLOOR + 20 }; if (place() === 'sealed') keepOutRect(p, { x0: CUP.x0 - 10, x1: CUP.x1 + 10, y0: LID - 18, y1: FLOOR + 20 }, 5, null); else { keepOutRect(p, w, 5, null); keepOutRect(p, { ...w, x0: CUP.x1 - 8, x1: CUP.x1 + 8 }, 5, null); if (p.x > CUP.x0 && p.x < CUP.x1) { const q = keepOutRect(p, { x0: CUP.x0 - 60, x1: CUP.x1 + 60, y0: sy, y1: FLOOR + 40 }, 5, null); if (q) fx.add(q, '#C2412D', true, 1.5); } } keepOutRect(p, { x0: ST.x0 - 7, x1: ST.x1 + 7, y0: 138, y1: FLOOR }, 5, null); }
  for (const p of inner) { step1(p, dt); const l = p.x < 441, q = keepIn(p, l ? { x0: CUP.x0 + 7, x1: ST.x0 - 7, y0: LID, y1: sy } : { x0: ST.x1 + 7, x1: CUP.x1 - 7, y0: LID, y1: sy }, 5, null); if (q && q.floor) fx.add(q, '#C2412D', true, 1.5); }
  for (const p of straw) { step1(p, dt); if (tl - ST.top > 12) { const q = keepIn(p, { x0: ST.x0, x1: ST.x1, y0: ST.top - 4, y1: tl }, 5, null); if (q && q.floor) fx.add(q, '#C2412D', true, 1.2); } }
}
function backStraw(c) {
  const pl = place(), b = world(), sy = surf(), tl = topL(), J = '#B5542E';
  if (pl === 'space') { c.fillStyle = '#26324A'; c.fillRect(b.x0, (0 - T.oy) / T.s, b.x1 - b.x0, FLOOR - 14 - (0 - T.oy) / T.s); stars.forEach(([x, y, r]) => { c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(b.x0 + x * (b.x1 - b.x0), b.y0 + y * (FLOOR - 40 - b.y0), r, 0, TAU); c.fill(); }); c.fillStyle = '#8B9791'; c.fillRect(b.x0, FLOOR - 14, b.x1 - b.x0, W.H); const e = document.querySelector('.st-brand h1').getBoundingClientRect(), u = U(e.left - 10, e.top - 4); c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.roundRect(u.x, u.y, (e.width + 22) / T.s, (e.height + 8) / T.s, 14); c.fill(); }
  air.forEach((p) => drawP(c, p, 5.5, W.d, W.low)); W.shadow(455, FLOOR, 200);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(CUP.x0, pl === 'sealed' ? LID : CUP.y0, CUP.x1 - CUP.x0, FLOOR - CUP.y0); c.fillStyle = J; c.beginPath(); c.roundRect(CUP.x0, sy, CUP.x1 - CUP.x0, FLOOR - 4 - sy, [0, 0, 20, 20]); c.fill(); c.fillStyle = '#D07A52'; c.fillRect(CUP.x0, sy, CUP.x1 - CUP.x0, 5); inner.forEach((p) => drawP(c, p, 5.5, W.d, W.low));
  c.fillStyle = 'rgba(255,255,255,.82)'; c.fillRect(ST.x0 - 5, 134, ST.x1 - ST.x0 + 10, 392); c.fillStyle = J; c.fillRect(ST.x0, tl, ST.x1 - ST.x0, 526 - tl); straw.forEach((p) => p.y < tl && drawP(c, p, 5.5, W.d, W.low)); c.strokeStyle = MAIN; c.lineWidth = 6; c.beginPath(); c.moveTo(ST.x0 - 5, 134); c.lineTo(ST.x0 - 5, 526); c.moveTo(ST.x1 + 5, 134); c.lineTo(ST.x1 + 5, 526); c.stroke();
  c.strokeStyle = '#fff'; c.lineWidth = 10; c.lineJoin = 'round'; c.beginPath(); c.moveTo(CUP.x0, pl === 'sealed' ? LID : CUP.y0); c.lineTo(CUP.x0, FLOOR - 24); c.quadraticCurveTo(CUP.x0, FLOOR - 2, CUP.x0 + 22, FLOOR - 2); c.lineTo(CUP.x1 - 22, FLOOR - 2); c.quadraticCurveTo(CUP.x1, FLOOR - 2, CUP.x1, FLOOR - 24); c.lineTo(CUP.x1, pl === 'sealed' ? LID : CUP.y0); c.stroke(); c.strokeStyle = 'rgba(84,101,93,.45)'; c.lineWidth = 2; c.stroke();
  if (pl === 'sealed') { c.fillStyle = MAIN; c.beginPath(); c.roundRect(CUP.x0 - 12, LID - 20, ST.x0 - 5 - CUP.x0 + 12, 24, 7); c.roundRect(ST.x1 + 5, LID - 20, CUP.x1 + 12 - ST.x1 - 5, 24, 7); c.fill(); }
  const x = HEAD.x, y = HEAD.y; c.fillStyle = '#F0C6A4'; c.beginPath(); c.arc(x, y, HEAD.r, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x - 48, y + 10, 11, 8, 0, 0, TAU); c.fill(); c.fillStyle = '#3B2F2A'; c.beginPath(); c.arc(x + 4, y - 4, HEAD.r + 2, -2.6, .9); c.quadraticCurveTo(x + 24, y - 6, x - 40, y - 28); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x - 26, y - 4, 4.5, 0, TAU); c.fill(); c.strokeStyle = '#B4533F'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 38, y + 40); c.lineTo(x - 20, y + 44); c.stroke();
  fx.draw(c, true);
}
const WHY = [[HEAD.x + 96, 98, '입이 당겨서'], [360, 372, '바깥 공기가 눌러서'], [ST.x1 + 60, 245, '빨대가 끌어올려서']].map(([x, y, t]) => ({ x, y, t, r: 34 })), flagHome = { x: 740, y: 470 };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (a, b, t) => kit.hint(() => { const q = a(); return P(q.x, q.y); }, () => { const q = b(); return P(q.x, q.y); }, t), look = (t) => ({ action: 'look', target: '#scene', text: t });
const suckHint = () => H(() => SUCK, () => ({ x: SUCK.x, y: SUCK.y - 80 }), '노란 손잡이를 위로 당긴 채 잠시 기다려요'), signOf = () => (S.cmp.count ? 'pressure' : 'count');
const MISSIONS = [
  { id: 'capOpen', tab: 'g1', label: '뚜껑', text: '병 나의 뚜껑을 끌어 열고, 기체가 빠져나가면 다시 닫아 보세요', ok: () => S.opened && !S.open, hint: () => (!S.open ? H(capAt, () => capOpenAt, '병 나의 뚜껑을 잡고 옆으로 끌어 열어요') : S.nb > NB ? look('기체가 빠져나갈 때까지 기다려요') : H(capAt, () => ({ x: BX[1], y: 66 }), '뚜껑을 병 입구로 끌어 닫아요')) },
  { id: 'count', tab: 'g1', label: '충돌세기', text: '초시계를 두 병 사이에 놓고 5초 동안 벽에 충돌하는 횟수를 세어 보세요', ok: () => S.runs.some((r) => r.afterOpen), hint: () => (cnt ? look('5초 동안 지켜봐요') : H(() => watchHome, () => watchSpot, '초시계를 끌어 동그라미에 놓아요')) },
  { id: 'press', tab: 'g1', label: '누르기', text: '손을 끌어 두 병의 윗부분에 하나씩 대고 눌러 보세요. 어느 병이 더 많이 들어가나요?', ok: () => S.press[0] && S.press[1], hint: () => H(() => handHome, () => ({ x: BX[S.press[0] ? 1 : 0], y: 250 }), '손을 병 윗부분에 대고 1초쯤 그대로 있어요') },
  { id: 'compare', tab: 'g1', label: '부등호', text: '알맞은 부등호를 끌어 두 병의 기체 입자 수와 압력을 비교해 보세요', ok: () => S.cmp.count === '>' && S.cmp.pressure === '>', hint: () => H(() => slot[signOf()], () => slot[signOf()], '두 병을 견주어 보고 알맞은 기호를 이 칸에 끌어 놓아요') },
  { id: 'arrows', tab: 'g2', label: '화살표', text: '돋보기를 풍선에 대고 안팎의 입자가 풍선을 어느 쪽으로 미는지 보세요', ok: () => S.look, hint: () => H(() => lensHome, () => ({ x: BC.x + 60, y: BC.y }), '돋보기를 풍선 막에 대고 3초쯤 지켜봐요') },
  { id: 'dirs', tab: 'g2', label: '센서방향', text: '압력 센서를 돌려 네 방향에서 공기의 압력을 재어 보세요', ok: () => nDir() >= 4, hint: () => H(turnAt, () => { const a = ang + Math.PI / 2; return { x: SE.x + Math.sin(a) * 58, y: SE.y - Math.cos(a) * 58 }; }, '노란 단추를 센서 둘레로 돌리고 잠시 기다려요') },
  { id: 'pump', tab: 'g2', label: '공기빼기', text: '펌프 손잡이를 여러 번 눌러 유리 종 속 공기를 0.3 기압까지 빼 보세요', ok: () => S.pumped, hint: () => H(() => ({ x: PX, y: hand0 }), () => ({ x: PX, y: hand0 + 110 }), '손잡이를 아래로 눌렀다가 다시 올리기를 되풀이해요') },
  { id: 'refill', tab: 'g2', label: '다시넣기', text: '밸브를 위로 당겨 공기를 다시 넣고 풍선이 어떻게 되는지 보세요', ok: () => S.refilled, hint: () => (refill > 0 ? look('풍선의 크기를 지켜봐요') : H(valveAt, () => ({ x: valveAt().x, y: valveAt().y - 60 }), '빨간 밸브를 위로 당겨요')) },
  { id: 'earth', tab: 'g3', label: '지구컵', text: '손잡이를 위로 당겨 빨대 속 공기를 빨아들이고 음료를 입까지 올려 보세요', ok: () => S.reached, hint: suckHint },
  { id: 'space', tab: 'g3', label: '우주', text: '공기가 없는 우주에서도 음료가 올라올까요? 손잡이를 2초 넘게 당겨 보세요', ok: () => S.suck.space >= 2, hint: suckHint },
  { id: 'sealed', tab: 'g3', label: '막은병', text: '뚜껑으로 막은 병에서는 어떨까요? 손잡이를 2초 넘게 당겨 보세요', ok: () => S.suck.sealed >= 2, hint: suckHint },
  { id: 'why', tab: 'g3', label: '결론', text: '음료를 빨대 위로 올린 것은 무엇일까요? 깃발을 끌어 알맞은 곳에 놓아 보세요', ok: () => S.why === 2, hint: () => H(() => flagHome, () => flagHome, '세 곳에서 본 결과를 떠올려 깃발을 동그라미 하나에 놓아요') },
];
const GROUPS = [{ id: 'g1', tab: '1 페트병', name: '페트병 속 기체 압력' }, { id: 'g2', tab: '2 모든 방향', name: '모든 방향 · 대기압' }, { id: 'g3', tab: '3 빨대', name: '빨대로 마시기' }];
const shell = new StageShell({
  unit: '22-1-6-1-01', title: '기체의 압력과 대기압', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 병나입자: S.nb, 유리종기압: S.minP, 장면: { earth: '지구', space: '우주', sealed: '막은 병', why: '결론' }[S.st] }),
  snapshot: () => ({ sc: { ...S, open: false, opened: S.opened && !S.open, nb: S.opened && !S.open ? NB : NA } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

function push() {
  if (!shell.locked) window.SimBridge.setState({ tab: ['bottle', 'balloon', 'straw'][G.indexOf(S.g)], bottleACount: NA, bottleBCount: S.nb, bottleAPressure: 3, bottleBPressure: +(S.nb / NB).toFixed(1), capBOpen: S.open, capBOpened: S.opened, countRuns: S.runs, pressedA: S.press[0], pressedB: S.press[1], compareAnswer: S.cmp, compareTries: S.tries, arrowsOn: S.look, sensorRecords: S.rec, jarPressure: lv2p(), minJarPressure: S.minP, balloonScale: +(B.meanR() / B.eqR(1)).toFixed(2), strawScene: S.st, drinkReached: S.reached, suckSeconds: Object.fromEntries(Object.entries(S.suck).map(([k, v]) => [k, +v.toFixed(1)])), whyAnswer: S.why, whyTries: S.whyTries });
  shell.check();
}
function go(g) {
  kit.end_(true); const again = shell.groupDone(g), f = fresh();
  if (again) ({ g1: ['opened', 'open', 'nb', 'runs', 'press', 'cmp'], g2: ['look', 'dir', 'rec', 'lv', 'pumped', 'refilled', 'touched'], g3: ['st', 'reached', 'suck', 'why'] })[g].forEach((k) => { S[k] = f[k]; });
  S.g = g; enter();
}
function enter() { spoken = ''; T = vt(); shell.clearBubbles(); shell.closeModal(); shell.learn(null); ({ g1: initBottle, g2: initJar, g3: initStraw })[S.g](); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
const ok = (id) => MISSIONS.find((m) => m.id === id).ok(), to = (st) => () => { S.st = st; enter(); };
function talk() {
  if (S.g === 'g1' && ok('compare')) return say('g1', '기체 입자가 <b>충돌</b>하며 일정한 넓이의 벽을 미는 힘이 기체의 압력이에요. 입자가 많으면 충돌이 잦아 압력이 커요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.refilled) return say('g2', '기체의 압력은 <b>모든 방향</b>으로 작용해요. 우리를 둘러싼 공기의 압력이 <b>대기압</b>이에요(지표 부근 약 1 기압)', '다음', () => go('g3'));
  if (S.g === 'g3') {
    if (S.st === 'earth' && S.reached) return say('e', '음료가 입까지 올라왔어요. 공기가 없는 우주에서도 올라올까요?', '우주로', to('space'));
    if (S.st === 'space' && ok('space')) return say('s', '빨대 밖에서 음료 표면을 눌러 줄 <b>공기가 없으니</b> 음료가 올라오지 않아요', '막은 병', to('sealed'));
    if (S.st === 'sealed' && ok('sealed')) return say('d', '중간에 멈췄어요. 음료가 빠져 자리가 넓어지면 갇힌 공기 입자가 <b>덜 충돌</b>해 약하게 눌러요', '정리하기', to('why'));
    if (S.why === 2) return say('w', '빨대 속 압력이 작아지면, 늘 음료 표면을 누르던 <b>대기압</b>이 음료를 빨대 위로 밀어 올려요', '처음 실험으로', () => go('g1'));
  }
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 매 프레임 ───────── */
const phase1 = () => (!(S.opened && !S.open) ? 'cap' : !S.runs.length ? 'count' : !(S.press[0] && S.press[1]) ? 'press' : 'cmp');
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, k = W.k, s = T.s; if (W.low && !thin) { thin = true; air.length = Math.ceil(air.length / 2); } kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d;
  const tool = (n, home, art, r = 44) => { const on = kit.held(n), q = on ? d : P(home.x, home.y); V.tools.push({ x: q.x, y: q.y, r: Math.max(28, r * s), art, held: on }); }, lab = (id, x, y, cls, t) => { const q = P(x, y); kit.label(id, q.x, q.y, cls, t); }, ring = (o, hot) => { const q = P(o.x, o.y); V.rings.push({ ...q, r: o.r * s, hot }); };
  fx.step(dt); let draw;
  if (S.g === 'g1') {
    stepBottle(dt, d); const ph = phase1(), done = ok('compare');
    draw = (c) => { air.forEach((p) => drawP(c, p, 5.5, W.d, W.low, .5)); BX.forEach((x, i) => { W.shadow(x, FLOOR, 118); drawBottle(c, i); }); fx.draw(c, true); capDraw(c, BX[0], 66); if (ph !== 'cap') capDraw(c, BX[1], 66); };
    if (ph === 'cap') V.front = (c) => { c.save(); c.translate(T.ox, T.oy); c.scale(s, s); const q = kit.held('cap') ? U(d.x, d.y) : capAt(); capDraw(c, q.x, q.y, true); c.restore(); };
    BX.forEach((x, i) => { if (!i) kit.note('파란 알은 병 속 기체, 두 알이 붙은 것은 바깥 공기(질소·산소) 입자예요. 실제보다 훨씬 크게 그렸어요.'); lab('b' + i, x, 372, 'pill', `병 ${i ? '나' : '가'}`); lab('p' + i, x, 420, 'name', `입자 ${i ? S.nb : NA}개<br>압력 ${atmo(i ? S.nb / NB : 3)}`); const r = S.runs[S.runs.length - 1], v = cnt ? cnt.n[i] : r && (i ? r.b : r.a); if (v !== undefined) lab('c' + i, x, 488, 'name', `충돌 <b>${v}번</b>`); });
    if (ph === 'count') { if (!cnt) { ring(watchSpot, d && near(d, watchSpot)); tool('watch', watchHome, 'watch', 48); } else lab('w', 440, 280, 'pill', `${Math.ceil(cnt.t)}초`); }
    if (ph === 'press') tool('hand', handHome, 'hand', 48);
    if (ph === 'cmp') { [['count', '기체 입자 수'], ['pressure', '기체의 압력']].forEach(([n, t]) => { const o = slot[n]; lab('l' + n, o.x, o.y - 88, 'name', t); if (S.cmp[n]) { const q = P(o.x, o.y); V.tools.push({ ...q, r: o.r * s, art: 'gt', fixed: true }); } else ring(o, d && near(d, o)); }); if (!done) ['gt', 'eq', 'lt'].forEach((n, i) => tool('s' + n, signHome(i), n, 36)); }
  } else if (S.g === 'g2') {
    stepJar(dt, d); draw = backJar; lab('jp', 740, 120, 'pill', `유리 종 속 ${atmo(lv2p())}`);
    if (S.look) lab('rec', 74, 130, 'name', '잰 압력(기압)<br>' + DIRS.map((n) => `${DKO[n]} <b>${S.rec[n] === null ? '–' : S.rec[n].toFixed(1)}</b>`).join('<br>'));
    if (!S.look) { if (!kit.held('lens')) tool('lens', lensHome, 'glass', 44); else V.front = (c) => { const u = U(d.x, d.y), R = 108 * s; c.save(); c.beginPath(); c.arc(d.x, d.y, R, 0, TAU); c.fillStyle = '#E4F1F0'; c.fill(); c.clip(); c.translate(d.x, d.y); c.scale(s * 2.3, s * 2.3); c.translate(-u.x, -u.y); drawJar(c, true); c.restore(); c.strokeStyle = TOOL; c.lineWidth = 8 * k; c.beginPath(); c.arc(d.x, d.y, R, 0, TAU); c.stroke(); }; }
    else if (nDir() < 4) { const q = turnAt(); V.tools.push({ ...P(q.x, q.y), r: Math.max(26, 30 * s), art: 'turn', held: kit.held('turn') }); }
    else if (!S.pumped) { const q = P(PX, handleY()); V.tools.push({ ...q, r: Math.max(28, 42 * s), art: 'ud', held: kit.held('pump') }); }
    else if (!S.refilled && refill <= 0) { const q = valveAt(); V.tools.push({ ...P(q.x, q.y), r: Math.max(28, 38 * s), art: 'up', held: kit.held('valve') }); }
    if (S.look && nDir() < 4) lab('sn', SE.x + 4, SE.y + 62, 'name', '압력 센서'); if (S.look && nDir() >= 4 && !S.refilled) lab('pp', PX, 566, 'name', '진공 펌프');
  } else {
    stepStraw(dt); draw = backStraw; const n = { earth: '지구의 열린 컵', space: '공기가 없는 우주', sealed: '뚜껑으로 막은 병', why: '지구의 열린 컵' }[S.st]; lab('pl', 455, 566, 'pill', n);
    const bar = (id, y, t, v) => lab(id, 128, y, 'name', `${t}<br><span class="bar"><i style="width:${Math.round(v * 100)}%"></i></span>`);
    if (!still()) { bar('b1', 200, '음료 표면을 누르는 압력', pO()); bar('b2', 280, '빨대 속 공기의 압력', pS()); if (!spoken) { const q = kit.held('suck') ? { x: SUCK.x, y: clamp(U(0, d.y).y, SUCK.y - 90, SUCK.y) } : SUCK; V.tools.push({ ...P(q.x, q.y), r: 44 * s, art: 'up', held: kit.held('suck') }); lab('sk', SUCK.x, SUCK.y + 54, 'name', '들이마시기'); } }
    else { WHY.forEach((o, i) => { if (S.why !== 2 || i === 1) { ring(o, d && near(d, o)); lab('y' + i, o.x + (i === 1 ? -110 : i === 2 ? 70 : 60), o.y + 40, 'name', o.t); } }); if (S.why !== 2) tool('flag', flagHome, 'flag', 46); else { const q = P(WHY[1].x, WHY[1].y); V.tools.push({ ...q, r: 32 * s, art: 'flag', fixed: true }); } }
  }
  V.back = (c) => { c.save(); c.translate(T.ox, T.oy); c.scale(s, s); draw(c); c.restore(); }; kit.end(); W.V = V;
};
const near = (d, o) => { const q = P(o.x, o.y); return Math.hypot(d.x - q.x, d.y - q.y) < Math.max(40, o.r * T.s * 1.5); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const at = (n, o, r = 48) => { const q = P(o.x, o.y); return Math.hypot(x - q.x, y - q.y) < Math.max(34, r * T.s) ? { n, ...q } : null; };
  if (S.g === 'g1') { const ph = phase1(); if (ph === 'cap') return at('cap', capAt(), 54); if (ph === 'count') return cnt ? null : at('watch', watchHome); if (ph === 'press') return at('hand', handHome); if (ok('compare')) return null; for (const [i, n] of ['gt', 'eq', 'lt'].entries()) { const q = at('s' + n, signHome(i), 42); if (q) return q; } return null; }
  if (S.g === 'g2') { if (!S.look) return at('lens', lensHome); if (nDir() < 4) return at('turn', turnAt(), 40); if (!S.pumped) return at('pump', { x: PX, y: hand0 }, 56); return S.refilled || refill > 0 ? null : at('valve', valveAt(), 52); }
  if (!still()) return spoken ? null : at('suck', SUCK, 56); return S.why === 2 ? null : at('flag', flagHome);
}
function move(d, x, y) {
  if (d.n === 'pump') { const v = handleY() - hand0; if (armed && v > 96) { armed = false; stroke(); if (S.pumped) kit.d = null; } if (v < 40) armed = true; }
  if (d.n === 'turn') { const u = U(x, y); ang = Math.atan2(u.x - SE.x, SE.y - u.y); const n = DIRS[(Math.round(ang / (Math.PI / 2)) + 4) % 4]; if (n !== S.dir) { S.dir = n; S.touched = true; stay = 0; sound.tick(.5); } }
  if (d.n === 'valve') { valve = clamp((d.y0 - y) / T.s, 0, 60); if (valve > 48) { kit.d = null; openValve(); } }
}
function closeCap() { S.open = false; S.opened = true; S.nb = NB; sound.thud(.4); push(); }
function drop(d, cancel) {
  const n = d.n, no = () => sound.softLow();
  if (n === 'cap') { const u = U(d.x, d.y), far = Math.hypot(u.x - BX[1], u.y - 66) > 62; if (!S.open) { if (far && !cancel) { S.open = true; leave = 0; sound.hissOut ? sound.hissOut() : sound.whoosh(); push(); } return; } if (!cancel && Math.hypot(u.x - BX[1], u.y - 66) < 70) { if (bot[1].length > NB) { no(); const q = P(BX[1], 20); shell.bubble(q.x, q.y, '기체가 다 빠져나갈 때까지 기다려요', 1600); } else closeCap(); } return; }
  if (n === 'watch') { if (!cancel && near(d, watchSpot)) startCount(); else no(); return; }
  if (n === 'hand' || n === 'turn' || n === 'suck') { if (n === 'turn') stay = Math.min(stay, 1.19); push(); return; }
  if (n === 'lens') { lookT = 0; return; } if (n === 'valve') { valve = 0; return; } if (n === 'pump') { armed = true; return; }
  if (n === 'flag') { const i = WHY.findIndex((o) => near(d, o)); if (cancel || i < 0) return no(); choose(i); return; }
  if (n[0] === 's') { const w = ['count', 'pressure'].find((q) => near(d, slot[q])); if (cancel || !w || S.cmp[w]) return no(); S.tries++; if (n === 'sgt') { shell.clearBubbles(); S.cmp = { ...S.cmp, [w]: '>' }; sound.ding(); talk(); } else { sound.off(); const q = P(440, slot[w].y); shell.bubble(q.x, q.y, w === 'count' ? '두 병의 입자 수를 다시 견주어 보세요' : '두 병의 압력을 다시 견주어 보세요', 2000); } push(); }
}
function startCount() { cnt = { t: 5, n: [0, 0] }; sound.on(); }
function choose(i) { S.whyTries++; S.why = i + 1; if (i === 1) { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); const q = P(WHY[i].x, WHY[i].y); shell.bubble(q.x, q.y, '그렇다면 우주에서는 왜 안 올라왔을까요?', 2400); } push(); }
function key() {
  if (S.g === 'g1') { const ph = phase1(); if (ph === 'cap') { if (!S.open) { S.open = true; leave = 0; sound.hissOut(); push(); } else if (bot[1].length <= NB) closeCap(); } else if (ph === 'count') { if (!cnt) startCount(); } else if (ph === 'press') { const i = S.press[0] ? 1 : 0; S.press[i] = true; dent[i] = i ? 1 : .2; sound.ding(); push(); } else if (!ok('compare')) { const w = signOf(), n = (S.tries++) % 3; if (n === 2) { S.cmp = { ...S.cmp, [w]: '>' }; S.tries = 0; sound.ding(); talk(); } else sound.off(); push(); } }
  else if (S.g === 'g2') { if (!S.look) { S.look = true; S.rec.up = lv2p(); } else if (nDir() < 4) { S.dir = DIRS[(DIRS.indexOf(S.dir) + 1) % 4]; S.rec[S.dir] = lv2p(); stay = 0; } else if (!S.pumped) { stroke(); return; } else { if (!S.refilled) openValve(); return; } sound.ding(); push(); }
  else if (still()) { if (S.why !== 2) choose([0, 2, 1][S.whyTries % 3]); } else if (!spoken) { straw = []; S.suck[S.st] = Math.max(2, S.suck[S.st]); sound.soft(); if (S.st !== 'earth') talk(); push(); }
}
W.onSize = () => { if (kit.d) kit.end_(true); T = vt(); if (S.g && shell) ({ g1: initBottle, g2: initJar, g3: initStraw })[S.g](); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, P, B, n: () => ({ b: bot.map((a) => a.length), jar: jar.length, want: want(), R: B.meanR(), h, cnt }), pos: { capAt, capOpenAt, BX, watchHome, watchSpot, handHome, slot, signHome, lensHome, BC, turnAt, SE, PX, hand0, valveAt, SUCK, WHY, flagHome } };   // 자동 점검용
