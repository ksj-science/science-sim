// 지구 공전과 별자리 변화 — ① 우주에서 본 공전 ② 낮 12시 하늘 ③ 밤 12시 하늘 ④ 계절과 별자리 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { INK, SUB, MAIN, TOOL } from '../../lib/heat-world.js';
import '../../lib/stage-icons.js';
import { SkyWorld, CONS, STARS, enu } from '../../lib/sky-world.js';
import { Space3D, THREE, dir } from '../../lib/space3d.js';
import { dayIndex, ymd, jdays, noonSun, midnightSouthLam, eclToEq, eqToEcl, lst, conOfDate, norm360, BOUNDS } from '../../lib/astro.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const TAU = Math.PI * 2, D = Math.PI / 180, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new SkyWorld(cv);
const D0 = dayIndex(2027, 1, 1), SUN = Array.from({ length: 366 }, (_, i) => noonSun(D0 + i).lam), L0 = SUN[0], dA = (a) => norm360(a + 180) - 180;   // 1월 1일에 시작
const lam = (d) => { const i = Math.floor(d), f = d - i; return norm360(SUN[Math.min(365, i)] + dA(SUN[Math.min(365, i + 1)] - SUN[Math.min(365, i)]) * f); }, moved = (d) => (d >= 365 ? 360 : norm360(lam(d) - L0 + 1e-6)), noonL = (d) => lst(jdays(D0 + d, 12)) / 15, midL = (d) => lst(jdays(D0 + d + 1, 0)) / 15;
const text = (d) => { const q = ymd(D0 + Math.round(d)); return `${q.m}월 ${q.d}일`; }, DATE = [[0, '1월 1일', '궁수자리', '쌍둥이자리'], [90, '4월 1일', '물고기자리', '처녀자리'], [181, '7월 1일', '쌍둥이자리', '궁수자리'], [273, '10월 1일', '처녀자리', '물고기자리']], CARD = ['처녀자리', '궁수자리', '물고기자리', '쌍둥이자리'];
const ZOD = ['ari', 'tau', 'gem', 'cnc', 'leo', 'vir', 'lib', 'sco', 'sgr', 'cap', 'aqr', 'psc'], TILES = [['ccw', '시계 반대 방향'], ['cw', '시계 방향'], ['eq', '그대로']], hd = (a) => { a = ((a % 24) + 36) % 24 - 12; return Math.abs(a); }, ORI = CONS.find((k) => k.id === 'ori').c.a / D / 15;
const eq = (l) => { const e = eclToEq(l * D); return { a: e.ra, sd: Math.sin(e.dec), cd: Math.cos(e.dec) }; };
const RING = CONS.filter((k) => ZOD.includes(k.id)).map((k) => { const f = (s) => { const e = eqToEcl(s.a, Math.asin(s.sd)); return { l: norm360(e.lam / D), b: e.beta / D, m: s.m }; }, s = {}; for (const i in k.s) s[i] = f(k.s[i]); return { name: k.name, lines: k.lines, s, c: f(k.c) }; });

/* ───────── 상태 ───────── */
const fresh = () => ({ g: 'g1', day: 0, max: 0, rev: 0, revT: 0, shade: false, t0: 0, tr: 0, noon: {}, night: {}, tries: 0, pred: '', ori: false, orn: false, bday: -1, birth: false });
let S = fresh(), spoken = '', vis = 0, spin = 0, open = 1, hold = 0;
const full = (o) => DATE.every((_, i) => o[i]), here = () => DATE.findIndex((q) => Math.abs(S.day - q[0]) < .6), night = () => (S.g === 'g3' && !!S.pred) || (S.g === 'g4' && (!S.ori || hold > 0 || S.bday >= 0)), sunCon = (d) => conOfDate(lam(d), jdays(D0 + Math.round(d), 12));

/* ───────── 3D 우주: 태양·지구·별자리 띠(고리처럼 살짝 세운 띠, 가운데 높이가 황도면) ───────── */
const OR = .5, BI = .7, BO = 1, ry = (q) => (q - .85) * 1.15, SP = new Space3D(), SUN3 = SP.sun(.085), EA = SP.earth(.078), YAW0 = 128, PIT0 = 52;
const cone = (a0, a1, col, op, seg = 96) => { const p = [], ix = []; for (let i = 0; i <= seg; i++) { const l = a0 + (a1 - a0) * i / seg; [BI, BO].forEach((q) => { const v = dir(l, q, ry(q)); p.push(v.x, v.y, v.z); }); if (i < seg) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false })); };
const loop = (q, y, col, op, rr = .0035) => { const m = new THREE.Mesh(new THREE.TorusGeometry(q, rr, 8, 160), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op })); m.rotation.x = Math.PI / 2; m.position.y = y; return m; };
SP.add(cone(0, 360, 0x3B5C9E, .5), loop(BI, ry(BI), 0xA0BEF0, .5), loop(BO, ry(BO), 0xA0BEF0, .75), loop(.85, 0, 0xFFD9A8, .35, .002), loop(OR, 0, 0xFFFFFF, .6, .004)); const WD = cone(-9, 9, 0xFFC48C, .55, 12), WN = cone(-9, 9, 0x78BEFF, .55, 12); SP.add(WD, WN);
let yaw = YAW0, pit = PIT0;

/* ───────── 자리 ───────── */
const hv = () => Math.min(1.06, Math.sin(pit * D) + .2 * Math.cos(pit * D) + .06);
const lay = () => {
  const t = W.tall, w = W.W, h = W.H, y0 = W.top + 4, one = S.g === 'g1';
  if (one) { const R0 = t ? (h - y0) * .33 : (h - y0 - 50) / 2, R = Math.min(w * (t ? .46 : .34), R0 / hv()); return { x: w * (t ? .5 : .355), y: y0 + R0 + 4, R, slot: { x: w * (t ? .5 : .79), y: t ? y0 + R0 * 2 + 110 : y0 + (h - y0) * .36 }, ty: h - (t ? 78 : 120), tx: w * (t ? .5 : .79), r: t ? 34 : Math.max(32, 42 * W.k) }; }
  if (t) { const R0 = (h - y0) * .2, R = Math.min(w * .42, R0 / hv()), by = y0 + R0 * 2 + 20, bh = (h - y0) * .335; return { x: w / 2, y: y0 + R0, R, b: { x: 20, y: by, w: w - 40, h: bh }, cy: by + bh + 38, ty: by + bh + 72, th: h - by - bh - 112 }; }
  const R0 = (h - y0 - 34) / 2, R = Math.min(w * .228, R0 / hv()), bh = (h - y0) * .55; return { x: w * .245, y: y0 + R0 + 4, R, b: { x: w * .5, y: y0 + 4, w: w * .48, h: bh }, cy: y0 + bh + 42, ty: y0 + bh + 76, th: h - y0 - bh - (h < 710 ? 118 : 90) };
};
const cam = () => { const q = lay(), v = SP.view; v.x = q.x; v.y = q.y; v.R = q.R; v.yaw = yaw; v.pitch = pit; SP.place(); return q; };
const L3 = (l) => l - L0 - 90, at = (l, q, y) => { cam(); return SP.P(dir(L3(l), q, y ?? (q >= BI ? ry(q) : 0))); };   // 황경 → 화면(1월 1일 지구가 90° 쪽)
const earth = (d = S.day) => at(lam(d) + 180, OR), eR = () => { cam(); return Math.max(17, SP.px(dir(L3(lam(vis) + 180), OR), EA.r)); }, plane = (x, y) => { cam(); const o = SP.ray(x, y); return o && { a: Math.atan2(-o.z, o.x) / D, r: Math.hypot(o.x, o.z) }; }, dayAt = (x, y) => { const o = plane(x, y); return o ? norm360(o.a - 90) : 0; };
const card = (i) => { const q = lay(), w = Math.min(150, (q.b.w - 30) / 4); return { x: q.b.x + q.b.w / 2 + (i - 1.5) * (w + 8), y: q.cy, w, h: 46 }; }, tile = (i) => { const q = lay(); return { x: q.tx + ([1, 0, 2][i] - 1) * 156 * (W.tall ? 1.05 : Math.max(.82, W.k)), y: q.ty }; }, toolAt = () => ({ x: lay().b.x + lay().b.w / 2, y: lay().cy + 36 });
let mark = null;   // 창 안의 표시할 자리(태양·정남)

/* ───────── 틀 ───────── */
let shell;
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (f, t, x) => kit.hint(f, t, x), toDay = (d, x) => H(earth, () => earth(d), x), nextD = (o) => DATE[Math.max(0, DATE.findIndex((_, i) => !o[i]))][0], mid = () => { const b = lay().b; return { x: b.x + b.w / 2, y: b.y + b.h * .5 }; };
const rowHint = (o, x) => () => (here() < 0 || o[here()] ? toDay(nextD(o), '노란 지구를 끌어 아직 안 적은 날짜에 맞춰요') : H(() => mark || mid(), () => mark || mid(), x));
const MISSIONS = [
  { id: 'drag', tab: 'g1', label: '지구끌기', text: '노란 지구를 끌어 4월 1일까지 옮겨 보세요. 태양 뒤쪽의 별자리가 어떻게 바뀌나요?', ok: () => S.max >= 90, hint: () => toDay(90, '지구를 화살표 방향으로 둥글게 끌어요') },
  { id: 'year', tab: 'g1', label: '한바퀴', text: '1년이 지나 처음 자리로 돌아올 때까지 지구를 계속 공전시켜 보세요', ok: () => S.max >= 365, hint: () => toDay(Math.min(365, S.day + 70), '화살표 방향으로 이어서 끌어요') },
  { id: 'revDir', tab: 'g1', label: '태양방향', text: '북극 위에서 내려다볼 때, 태양은 별자리 사이를 어느 방향으로 움직이는 것처럼 보이나요?', ok: () => S.rev === 1, hint: () => H(() => lay().slot, () => lay().slot, '지구를 다시 끌며 흰 점선의 끝을 따라가 보고, 알맞은 것을 이 칸에 놓아요') },
  { id: 'sun', tab: 'g2', label: '햇빛가리기', text: '낮에는 햇빛 때문에 별이 안 보여요. 햇빛 가리개를 끌어 하늘에 씌워 보세요', ok: () => S.shade, hint: () => H(toolAt, mid, '가리개를 하늘 창으로 끌어요') },
  { id: 'trail', tab: 'g2', label: '발자취', text: '지구를 화살표 방향으로 끌어 30일이 지나게 해 보세요. 태양은 별자리 사이를 얼마나 움직였나요?', ok: () => S.tr >= 30, hint: () => toDay(S.t0 + 30, '노란 지구를 조금만 끌어요') },
  { id: 'noonRow', tab: 'g2', label: '낮기록', text: '네 날짜마다 태양과 가장 가까운 별자리를 찾아, 이름표를 태양에 붙여 보세요', ok: () => full(S.noon), hint: rowHint(S.noon, '태양 바로 뒤의 별자리 이름을 읽고, 알맞은 이름표를 여기에 붙여요') },
  { id: 'predict', tab: 'g3', label: '예상', text: '1월 1일 밤 12시, 남쪽 하늘에는 어떤 별자리가 보일까요? 예상한 이름표를 놓아 보세요', ok: () => !!S.pred, hint: () => H(mid, mid, '그림에서 지구의 밤인 쪽이 어디를 향하는지 살펴보고, 예상한 이름표를 이곳에 놓아요') },
  { id: 'nightRow', tab: 'g3', label: '밤기록', text: '네 날짜마다 밤 12시에 남쪽 하늘 가운데에 있는 별자리를 찾아 이름표를 붙여 보세요', ok: () => full(S.night), hint: () => rowHint(S.night, '보기의 네 별자리 가운데 하늘 가운데에 있는 것을 찾아, 이름표를 여기에 붙여요')() },
  { id: 'orion', tab: 'g4', label: '오리온', text: '밤 12시에 오리온자리가 남쪽 하늘 가운데에 오도록 지구를 끌어 보세요. 몇 월인가요?', ok: () => S.ori, hint: () => H(earth, () => earth(clamp(S.day + 60, 0, 365)), '하늘 창에서 오리온자리를 찾으며 지구를 천천히 끌어요') },
  { id: 'orionDay', tab: 'g4', label: '못보는때', text: '이번에는 오리온자리가 태양과 같은 쪽에 있을 때를 찾아보세요', ok: () => S.orn, hint: () => H(earth, () => earth(clamp(S.day + (S.day > 240 ? -60 : 60), 0, 365)), '낮 하늘에서 태양이 오리온자리 가까이 올 때까지 지구를 끌어요') },
  { id: 'base', tab: 'g4', label: '생일놓기', text: '케이크를 끌어 지구가 도는 길에서 내 생일 날짜에 놓아 보세요', ok: () => S.bday >= 0, hint: () => H(toolAt, () => earth(120), '케이크를 원 위의 내 생일 날짜로 끌어요') },
  { id: 'astro', tab: 'g4', label: '생일별자리', text: '생일에 태양이 있던 별자리를 밤 12시 남쪽 하늘에서 보려면, 지구를 어디로 옮겨야 할까요?', ok: () => S.birth, hint: () => H(earth, () => earth(clamp(S.day + (S.day > 240 ? -60 : 60), 0, 365)), '하늘 창 가운데에 그 별자리가 올 때까지 지구를 끌어요') },
];
MISSIONS[5].hint = () => rowHint(S.noon, '태양 바로 뒤의 별자리 이름을 읽고, 알맞은 이름표를 여기에 붙여요')();
const GROUPS = [{ id: 'g1', tab: '1 공전', name: '지구의 공전' }, { id: 'g2', tab: '2 낮 12시', name: '낮 12시 하늘' }, { id: 'g3', tab: '3 밤 12시', name: '밤 12시 하늘' }, { id: 'g4', tab: '4 계절', name: '계절과 별자리' }];
shell = new StageShell({
  unit: '22-1-7-2-02', title: '지구 공전과 별자리 변화', version: 2, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 기록칸: `${Object.keys(S.noon).length + Object.keys(S.night).length}/8`, 예상: S.pred || '-', 생일: S.bday >= 0 ? '✓' : '-' }), whole: () => ({ sc: { ...S } }), snapshot: () => ({ sc: S.bday >= 0 ? { ...S, bday: -1, birth: false, day: 165 } : { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const d = S.g === 'g4' && S.bday >= 0 ? 0 : Math.round(S.day), row = (o, k) => DATE.map((q, i) => (o[i] ? q[k] : '')).join();
  if (!shell.locked) window.SimBridge.setState({ tab: ['orbit', 'noon', 'midnight', 'season'][G.indexOf(S.g)], date: text(d), daysElapsed: d, orbitAngle: Math.round(moved(d) * 10) / 10, timeMode: night() ? 'midnight' : 'noon', sunCon: sunCon(d), nightSouthCon: conOfDate(midnightSouthLam(D0 + d).lam, jdays(D0 + d + 1, 0)), sunlight: !S.shade, recordNoon: row(S.noon, 2), recordNight: row(S.night, 3), recordDone: full(S.noon) && full(S.night), recordTries: S.tries, predictions: S.pred, fullYear: S.max >= 365 });   // 생일을 놓은 뒤에는 날짜를 보내지도 저장하지도 않음(개인정보)
  shell.check();
}
const KEYS = { g1: ['day', 'max', 'rev'], g2: ['day', 'shade', 't0', 'tr', 'noon'], g3: ['day', 'pred', 'night'], g4: ['day', 'ori', 'orn', 'bday', 'birth'] };
function go(g) { kit.end_(true); if (shell.groupDone(g)) { const f = fresh(); KEYS[g].forEach((k) => { S[k] = f[k]; }); } else if (g !== S.g) S.day = 0; S.g = g; enter(); if (g === 'g4' && !S.ori) { S.day = vis = 90; } }
function enter() { spoken = ''; W.setMode('night'); vis = S.day; spin = night() ? 180 : 0; open = S.g === 'g3' && !S.pred ? 0 : 1; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.rev === 1) return say('g1', '지구가 <b>공전</b>해서, 태양이 별자리 사이를 1년에 한 바퀴 도는 것처럼 보여요(<b>태양의 연주 운동</b>)', '다음', () => go('g2'));
  if (S.g === 'g2' && full(S.noon)) return say('g2', '태양 쪽 별자리는 <b>낮에 떠 있어서</b> 볼 수 없어요. 그럼 밤에는 어떤 별자리가 보일까요?', '다음', () => go('g3'));
  if (S.g === 'g3' && full(S.night)) return say('g3', '한밤중에는 <b>태양의 반대쪽</b> 별자리가 보여요. 지구가 <b>공전</b>해서 계절마다 별자리가 달라져요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.birth) return say('g4', '생일에 태양이 있던 별자리는 생일 무렵에는 볼 수 없어요. <b>약 6개월 뒤 한밤중</b>에 가장 잘 보여요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, f = Math.min(1, dt * 12), d = kit.d; kit.begin(); if (d && shell.locked) kit.end_(true); mark = null;
  vis += (S.day - vis) * f; if (Math.abs(vis - S.day) < .02) vis = S.day; spin += ((night() ? 180 : 0) - spin) * Math.min(1, dt * 5); open = clamp(open + (S.g === 'g3' && !S.pred ? -9 : dt / .8), 0, 1);
  hold = Math.max(0, hold - dt); const q = lay(); V.back = (c) => { plan(c, q); if (q.b) sky(c, q); };
  if (S.g === 'g1') side(V, q, d); else panel(V, q, d);
  V.front = (c) => { front(c, q, d); }; kit.end(); W.V = V;
};
function plan(c, q) {   // 3D 우주: 태양·지구·별자리 띠
  const L = lam(vis), nite = Math.abs(spin) > 90, el = L3(L + 180), e3 = dir(el, OR), path = (n, f) => { c.beginPath(); for (let i = 0; i <= n; i++) { const p = f(i / n); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } }, on = (l, k, y) => SP.P(dir(L3(l), k, y ?? (k >= BI ? ry(k) : 0)));
  cam(); EA.position.copy(e3); EA.rotation.y = (-L0 - 90) * D; SP.face(EA, L3(L) + spin + L0 + 90); EA.pin.visible = S.g !== 'g1'; WD.visible = !nite; WN.visible = nite; WD.rotation.y = L3(L) * D; WN.rotation.y = L3(L + 180) * D; SP.draw(c, W.d, `${S.g}|${vis.toFixed(2)}|${spin.toFixed(1)}`);
  RING.forEach((k) => { const P = (t) => on(t.l, .85 - clamp(t.b, -22, 22) / 22 * -.12); c.strokeStyle = 'rgba(170,200,250,.9)'; c.lineWidth = 1.5; c.beginPath(); k.lines.forEach(([i, j]) => { const a = P(k.s[i]), b = P(k.s[j]); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }); c.stroke(); c.fillStyle = '#fff'; for (const i in k.s) { const a = P(k.s[i]); c.beginPath(); c.arc(a.x, a.y, .8 + k.s[i].m * 1.6, 0, TAU); c.fill(); } });
  RING.forEach((k) => { const p = on(k.c.l, .87); W.text(k.name.replace('자리', q.R > 200 ? '자리' : ''), p.x, p.y + 2, 15, '#E4EDFF', 'center', 600); });
  DATE.forEach(([d, n]) => { const p = on(lam(d) + 180, OR), t = on(lam(d) + 180 + 17, OR - .12); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 4.5, 0, TAU); if (Math.hypot(p.x - SP.P(e3).x, p.y - SP.P(e3).y) > 24) c.fill(); if (q.R > 200 && Math.hypot(t.x - SP.P(e3).x, t.y - SP.P(e3).y) > 46) W.text(n, t.x, t.y, 15, '#fff', 'center', 600); });
  const line = (l, col) => { const u = dir(L3(l)), a = SP.P(e3.clone().addScaledVector(u, .09)), b = on(l, .85), o = SP.P(dir(0, 0)), g = SP.px(new THREE.Vector3(), .085); c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(a.x, a.y);
    if (l === L) { const h = Math.hypot(o.x - a.x, o.y - a.y), m = Math.hypot(b.x - o.x, b.y - o.y); c.lineTo(o.x + (a.x - o.x) / h * g, o.y + (a.y - o.y) / h * g); c.moveTo(o.x + (b.x - o.x) / m * g, o.y + (b.y - o.y) / m * g); } c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); };
  if (!nite || S.g === 'g1') line(L, 'rgba(255,255,255,.95)'); if (nite) line(L + 180, '#8CCBFF');
  if (q.R > 200) { const p = SP.P(dir(0, 0)); W.text('태양', p.x, p.y + SP.px(new THREE.Vector3(), .085) + 13, 15, '#fff'); }
  if (vis < 360) { const f = (t) => on(L + 180 + 13 + t * 26, OR + .11); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; path(16, f); c.stroke(); const a = f(1), b = f(.9), t = Math.atan2(a.y - b.y, a.x - b.x), h = 13; c.beginPath(); [[0, h], [2.4, h * .8], [-2.4, h * .8]].forEach(([o, k], i) => { const x = a.x + Math.cos(t + o) * k, y = a.y + Math.sin(t + o) * k; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.fill(); }
  if (EA.pin.visible) { const v = EA.pin.getWorldPosition(new THREE.Vector3()), p = SP.P(v), o = SP.P(e3), b = p.y >= o.y ? 1 : -1; W.text('우리나라', o.x, o.y + b * (eR() + 20), 15, '#FFB3A3'); }
  if (S.bday >= 0) { const p = on(lam(S.bday) + 180, OR); c.fillStyle = '#F3C9D0'; c.strokeStyle = '#C2412D'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 9, 0, TAU); c.fill(); c.stroke(); }
}
function sky(c, q) {
  const b = q.b, n = night(), l = n ? midL(vis) : noonL(vis); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10, 22); c.fill();
  const day = !n && S.g === 'g2' && !S.shade;
  W.sky(b, { az: 180, lst: l, fill: true, round: 18, names: true, marks: true, ground: 42, span: W.tall ? 2.35 : 2.05, only: [...ZOD, 'ori'], nameTop: 56, nameFix: true, day, shade: !n, extra: (c, pr, big) => {
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.setLineDash([4, 8]); c.beginPath(); c.moveTo(b.x + b.w / 2, b.y + 48); c.lineTo(b.x + b.w / 2, b.y + b.h); c.stroke(); c.setLineDash([]);
    if (n) { const p = pr(enu(eq(midnightSouthLam(D0 + Math.round(vis)).lam), l)); mark = { x: b.x + b.w / 2, y: clamp(p[1], b.y + 90, b.y + b.h - 84) }; return; }
    if (S.g === 'g2' && S.shade && S.tr < 60) for (let d = S.t0; d < vis - 2; d += 5) { const p = pr(enu(eq(lam(d)), l)); c.fillStyle = 'rgba(255,170,90,.8)'; c.beginPath(); c.arc(p[0], p[1], 5, 0, TAU); c.fill(); }
    const p = pr(enu(eq(lam(vis)), l)), r = 15 * Math.max(1, big), g = c.createRadialGradient(p[0], p[1], 2, p[0], p[1], r * (day ? 6 : 2.4)); g.addColorStop(0, day ? 'rgba(255,255,255,1)' : 'rgba(255,190,110,.9)'); g.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], r * (day ? 6 : 2.4), 0, TAU); c.fill(); c.fillStyle = day ? '#fff' : '#FF9A4D'; c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.fill(); mark = { x: p[0], y: p[1] };
  } });
  if (open < 1) { c.save(); c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 18); c.clip(); c.fillStyle = '#2A3F6B'; const w = b.w / 2 * (1 - open); c.fillRect(b.x, b.y, w, b.h); c.fillRect(b.x + b.w - w, b.y, w, b.h); c.restore(); }
}
/* ① 오른쪽: 물음과 보기 */
function side(V, q, d) {
  if (!W.tall) kit.note('북극 쪽 위에서 비스듬히 본 모습이에요. 빈 곳을 끌면 돌려 볼 수 있어요. 크기와 거리는 실제와 달라요.'); const x = q.slot.x, deg = Math.round(moved(S.day)); if (S.max < 365 || (HS() && S.rev !== 1)) { kit.label('n', x, W.tall ? q.slot.y - 40 : q.slot.y - 60, 'pill', text(S.day)); kit.label('n2', x, W.tall ? q.slot.y + 14 : q.slot.y + 2, 'name', `${Math.round(S.day)}일 동안 ${deg}° 공전`); if (W.tall) kit.note('북극 쪽 위에서 비스듬히 본 모습이에요. 빈 곳을 끌면 돌려 볼 수 있어요. 크기와 거리는 실제와 달라요.'); return; }
  const r = q.r; kit.label('ask', x, q.slot.y - r - 44, 'name', '태양은 별자리 사이를'); const ok = S.rev === 1; if (ok) { V.tools.push({ ...q.slot, art: 'ccw', r, fixed: true }); kit.label('ans', x, q.slot.y + r + 10, 'name', '시계 반대 방향'); kit.label('n', x, q.slot.y + r + 64, 'pill', '1년에 360°'); return; }
  V.rings.push({ ...q.slot, r, hot: d && d.n[0] === 't' && kit.near(d.x, d.y, q.slot, r * 1.6) }); TILES.forEach((t, i) => { const h = kit.held('t' + i), p = h ? d : tile(i); V.tools.push({ x: p.x, y: p.y, art: t[0], r, held: h }); if (!h) kit.label('tl' + i, p.x, p.y + r + 8, 'name', t[1]); });
}
/* ②~④ 오른쪽: 창 이름·이름표·기록표 */
const cards = () => !HS() && ((S.g === 'g2' && S.tr >= 30 && !full(S.noon)) || (S.g === 'g3' && !full(S.night)));
function panel(V, q, d) {
  const b = q.b, n = night(), bx = b.x + b.w / 2; kit.label('w', bx, b.y + 10, 'name', S.g === 'g3' && !S.pred ? '1월 1일 밤 12시 남쪽 하늘' : `${text(S.day)} <b>${n ? '밤' : '낮'} 12시</b> 남쪽 하늘`);
  if (S.g === 'g3' && !S.pred) V.rings.push({ ...mid(), r: 46, hot: d && d.n[0] === 'k' });
  const T = toolAt(), tool = (id, art, name) => { const h = kit.held(id), p = h ? d : T; V.tools.push({ x: p.x, y: p.y, art, held: h }); if (!h) kit.label(id, p.x, p.y + W.tr + 8, 'name', name); };
  if (S.g === 'g2') { if (!S.shade) tool('shade', 'shade', '햇빛 가리개'); else if (S.tr < 30) kit.label('n', bx, q.cy, 'pill', `${Math.max(0, Math.round(S.day - S.t0))}일 · 태양이 ${Math.round(Math.max(0, moved(S.day) - moved(S.t0)))}° 움직임`); }
  if (S.g === 'g4') { if (S.orn && S.bday < 0) { tool('cake', 'cake', '내 생일'); if (kit.held('cake')) { const p = near(d); if (p >= 0) kit.label('bd', d.x, d.y - W.tr - 44, 'pill', text(p)); } } else kit.label('n', bx, q.cy - 10, 'pill', S.birth ? `${text(S.day)} · 생일에 태양이 있던 ${sunCon(S.bday)}` : S.bday >= 0 ? `생일(${text(S.bday)})에 태양은 ${sunCon(S.bday)}` : text(S.day)); }
  if (S.g === 'g4' && S.ori && S.bday < 0) kit.label('le', bx, S.orn ? T.y + W.tr + 48 : q.cy + 44, 'name', S.orn ? '여름에는 오리온자리가 태양과 함께 낮에 떠 있어서 볼 수 없어요' : '오리온자리는 겨울 <b>한밤중</b>에 남쪽 하늘에 있어요. 이제 그날 <b>낮</b> 하늘이에요');
  kit.note(S.g === 'g2' && S.tr >= 30 && !full(S.noon) && !W.tall ? '태양은 30일 동안 약 30°, 하루에 약 1°씩 서쪽에서 동쪽으로 움직이는 것처럼 보여요.' : S.g === 'g2' && !S.shade ? '실제로는 햇빛 때문에 태양 쪽 별을 볼 수 없어요. 태양을 직접 바라보면 안 돼요.' : W.tall && S.g !== 'g4' ? '' : S.g === 'g4' ? (S.bday >= 0 ? sunCon(S.bday) === '뱀주인자리' ? '뱀주인자리는 이 그림에 없어요. 전갈자리와 궁수자리 사이를 찾아보세요.' : '흔히 말하는 ‘생일 별자리’와 다를 수 있어요. 실제 태양의 자리는 보통 한 칸쯤 옆이에요.' : '') : '');
}
function near(d) { const o = plane(d.x, d.y), r = o ? o.r : 9; if (r > .75 || r < .2) return -1; return Math.min(364, dayOf(dayAt(d.x, d.y))); }
const dayOf = (deg) => { let lo = 0, hi = 365; while (hi - lo > .5) { const m = (lo + hi) / 2; if (moved(m) < deg) lo = m; else hi = m; } return Math.round(lo); };   // 공전한 각도 → 날수
function box(c, o, t, held, col) { const w = o.w * (held ? 1.06 : 1), h = o.h; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(o.x - w / 2, o.y - h / 2, w, h, h / 2); c.fill(); c.strokeStyle = col || TOOL; c.lineWidth = 5; c.stroke(); c.font = W.font(18, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(t, o.x, o.y + 1); }
function front(c, q, d) {
  const free = !(S.g === 'g1' ? S.rev === 1 : S.g === 'g2' ? !S.shade || full(S.noon) : S.g === 'g3' ? !S.pred || full(S.night) : S.birth || (S.orn && S.bday < 0));
  if (free) { const e = earth(vis), r = eR() + 7; c.strokeStyle = TOOL; c.lineWidth = kit.held('earth') ? 9 : 7; c.beginPath(); c.arc(e.x, e.y, r, 0, TAU); c.stroke(); }
  if (S.g === 'g2' && S.tr >= 30 || S.g === 'g3') {
    const x = q.b.x, w = q.b.w, y = q.ty, h = Math.min(q.th, 150), rh = h / 3, l = 104, cw = (w - l) / 4; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, w, h, 16); c.fill(); c.strokeStyle = '#C9D4CE'; c.lineWidth = 1.5; c.beginPath(); [1, 2].forEach((i) => { c.moveTo(x, y + rh * i); c.lineTo(x + w, y + rh * i); }); for (let i = 0; i < 4; i++) { c.moveTo(x + l + cw * i, y); c.lineTo(x + l + cw * i, y + h); } c.stroke();
    const T = (t, i, j, col = INK, f = 16) => { c.font = W.font(f, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, i < 0 ? x + l / 2 : x + l + cw * (i + .5), y + rh * (j + .5) + 1); }; T('낮 12시', -1, 1); T('밤 12시', -1, 2); DATE.forEach((o, i) => { if (i === here()) { c.fillStyle = 'rgba(31,111,92,.12)'; c.fillRect(x + l + cw * i, y, cw, h); } T(o[1], i, 0, SUB); if (S.noon[i]) T(o[2], i, 1, MAIN); if (S.night[i]) T(o[3], i, 2, MAIN); });
  }
  if (cards()) CARD.forEach((n, i) => { const h = kit.held('k' + i), o = card(i); if (!h) box(c, o, n); }); const k = d && d.n[0] === 'k' ? +d.n[1] : -1; if (k >= 0) box(c, { ...card(k), x: d.x, y: d.y }, CARD[k], true);
}

/* ───────── 끌기 ───────── */
function pick(x, y) { const p = pickT(x, y); if (p) return p; const o = plane(x, y); return o && o.r < 1.08 ? { n: 'view', x, y, yaw, pit } : null; }
function pickT(x, y) {
  const at_ = (n, q, r = 48) => (Math.hypot(x - q.x, y - q.y) < r ? { n, x: q.x, y: q.y } : null), T = () => at_(S.g === 'g2' ? 'shade' : 'cake', toolAt(), W.tr * 1.2), E = () => at_('earth', earth(), Math.max(40, eR() * 1.9));
  if (S.g === 'g1') { if (S.rev === 1) return null; if (S.max >= 365) for (let i = 0; i < 3; i++) { const q = at_('t' + i, tile(i), lay().r * 1.2); if (q) return q; } return E(); }
  if (cards()) for (let i = 0; i < 4; i++) { const o = card(i); if (Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.h / 2 + 6) return { n: 'k' + i, x: o.x, y: o.y }; }
  if (S.g === 'g2') return !S.shade ? T() : full(S.noon) ? null : E(); if (S.g === 'g3') return !S.pred || full(S.night) ? null : E();
  return S.birth ? null : S.orn && S.bday < 0 ? T() : E();
}
function move(d, x, y) {
  if (d.n === 'view') { yaw = d.yaw - (d.px - d.x0) * .4; pit = clamp(d.pit + (d.py - d.y0) * .25, 40, 90); return; }
  if (d.n !== 'earth') return; const o = S.day; let a = dA(dayAt(x, y) - dayAt(earth().x, earth().y)); if (o < 40 && a < -moved(o)) a = -moved(o);
  let n = clamp(o + a / .9856, 0, 365); const t = clamp(moved(o) + a, 0, 360); n = t >= 359.6 ? 365 : t <= .4 ? 0 : dayOf(t); if (o > 330 && a > 0 && moved(o >= 365 ? 364.9 : o) + a >= 359.4) n = 365;
  if (S.g !== 'g1' || n < 365) for (const q of DATE) if (Math.abs(n - q[0]) < 3) n = q[0]; if (n === o) return; S.day = n; S.max = Math.max(S.max, S.g === 'g1' ? n : 0); if (S.g === 'g2' && S.shade) S.tr = Math.max(S.tr, n - S.t0);
  if (here() >= 0) sound.tock(); else if (Math.floor(o / 10) !== Math.floor(n / 10)) sound.tick(.35); if (S.g === 'g1' && ((o < 90 && n >= 90) || n >= 365)) push(); if (S.g === 'g2' && S.tr >= 30 && !shell.done('trail')) push();
}
function drop(d, cancel) {
  const n = d.n, b = lay().b; if (n === 'view') return; if (n === 'earth') { settle(); return void push(); } if (cancel) return void sound.softLow();
  if (n[0] === 't') { if (kit.near(d.x, d.y, lay().slot, lay().r * 1.8)) choose(+n[1]); else sound.softLow(); return; }
  const inside = d.x > b.x && d.x < b.x + b.w && d.y > b.y && d.y < b.y + b.h;
  if (n === 'shade') { if (inside) shade(); else sound.softLow(); return; }
  if (n === 'cake') { const p = near(d); if (p < 0) sound.softLow(); else birthday(p); return; }
  if (inside) name(+n[1]); else sound.softLow();
}
function settle() {   // 지구를 놓았을 때 찾은 때인지 확인
  if (S.g !== 'g4') return; const d = Math.round(S.day);
  if (!S.ori) { if (hd(midL(d) - ORI) < 1.3) { S.ori = true; hold = 2.6; sound.chime(); } }
  else if (!S.orn) { if (hd(lam(d) / 15 - ORI) < 1.4) { S.orn = true; hold = 0; sound.chime(); } }
  else if (S.bday >= 0 && !S.birth && Math.abs(dA(midnightSouthLam(D0 + d).lam - lam(S.bday))) < 14) { S.birth = true; shell.clearBubbles(); sound.chime(); talk(); }
}
function choose(i) { S.revT++; S.rev = i + 1; if (!i) { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); const q = lay().slot; shell.bubble(q.x, q.y + 80, '지구를 다시 끌며 흰 점선의 끝을 따라가 보세요', 2200); } push(); }
function shade() { S.shade = true; S.t0 = S.day; sound.whoosh(); push(); }
function birthday(p) { S.bday = p; S.day = p; sound.chime(); push(); }
function name(i) {
  const n = CARD[i], b = lay().b, say_ = (t) => { sound.off(); shell.bubble(b.x + b.w / 2, b.y + b.h - 8, t, 2300); };
  if (S.g === 'g3' && !S.pred) { S.pred = n; sound.whoosh(); push(); return; }
  const h = here(), o = S.g === 'g2' ? S.noon : S.night, k = S.g === 'g2' ? 2 : 3; if (h < 0) return say_('먼저 지구를 네 날짜 가운데 하나에 맞춰요'); if (o[h]) return say_('이 날짜는 적었어요. 지구를 다른 날짜로 옮겨요');
  S.tries++; if (DATE[h][k] === n) { S[S.g === 'g2' ? 'noon' : 'night'] = { ...o, [h]: true }; shell.clearBubbles(); sound.ding(); talk(); } else say_(k === 2 ? '태양 바로 뒤에 있는 별자리의 이름을 읽어 보세요' : '하늘 가운데(남쪽)에 있는 별자리의 이름을 읽어 보세요'); push();
}
function key() {
  const to = (d) => { S.day = clamp(Math.round(d), 0, 365); if (S.g === 'g1') S.max = Math.max(S.max, S.day); if (S.g === 'g2' && S.shade) S.tr = Math.max(S.tr, S.day - S.t0); sound.ding(); settle(); push(); };
  if (S.g === 'g1') { if (S.max < 90) to(S.day + 45); else if (S.max < 365) to(S.day + 69); else if (S.rev !== 1) choose([2, 1, 0][S.revT % 3]); }
  else if (S.g === 'g2' || S.g === 'g3') { if (S.g === 'g2' && !S.shade) return shade(); if (S.g === 'g2' && S.tr < 30) return to(S.day + 30); const o = S.g === 'g2' ? S.noon : S.night; if (full(o)) return; if (S.g === 'g3' && !S.pred) return name(0); if (here() < 0 || o[here()]) to(nextD(o)); else name(S.tries % 4); }
  else if (!S.birth) { if (S.orn && S.bday < 0) birthday(120); else to(S.day >= 345 ? 0 : S.day + 30); }
}
W.onSize = () => { if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, SP, view: () => [yaw, pit], W, mark: () => mark, open: () => open, lam, midL, pos: { lay, earth, card, tile, toolAt, mid } };   // 자동 점검용
