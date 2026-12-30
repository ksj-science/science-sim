// 열평형 — ① 접촉 실험과 그래프 ② 입자와 열의 이동 ③ 생활 속 열평형 ④ 도전: 열평형 온도 맞추기 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, Water, ART, svg, INK, SUB, TOOL, MAIN, waterColor } from '../../lib/heat-world.js';
import { Bench } from '../../lib/bench3d.js';
import { heat3d, wcol } from '../../lib/heat3d.js';
import { cup3, lid3, pot3, SPOUT, stream3, tank3, LIFE3 } from './models.js';

const HOT = '#C2412D', COLD = '#1C6AA3', G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv), B = new Bench(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }); heat3d(B, W, { art: false });
Object.assign(ART, {
  dot: svg(60, 60, '<path d="M30 12v36M18 24l12-12 12 12M18 36l12 12 12-12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  heat: svg(60, 60, '<path d="M12 30h34M32 15l15 15-15 15" fill="none" stroke="#C2412D" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="30" r="7" fill="#C2412D"/>'),
  heatL: svg(60, 60, '<path d="M48 30H14M28 15L13 30l15 15" fill="none" stroke="#C2412D" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="30" r="7" fill="#C2412D"/>'),
});
/* 생활 속: 물체 a(끌 것)와 b. b는 양이 많아 온도가 거의 변하지 않음 */
Object.assign(ART, { pot: Bench.thumb(pot3, { pitch: .25, yaw: -.15 }) });
const LIFE = [
  { id: 'melon', a: ['수박', 28, 'melon'], b: ['계곡물', 12, 'creek'], put: '수박을 끌어 차가운 계곡물에 담가 보세요', say: '수박에서 계곡물로 열이 이동해 수박이 시원해졌어요' },
  { id: 'thermo', a: ['체온계', 22, 'thermo'], b: ['몸', 36.5, 'body'], put: '체온계를 끌어 몸에 대어 보세요', say: '몸에서 체온계로 열이 이동해 체온계의 온도가 몸의 온도와 같아졌어요' },
  { id: 'fish', a: ['생선', 14, 'fish'], b: ['얼음', 0, 'icep'], put: '생선을 끌어 얼음 위에 올려 보세요', say: '생선에서 얼음으로 열이 이동해 생선이 차가워졌어요' },
];
const Tc0 = 15, Th0 = 50, Vc = 200, TMAX = 7, GOAL = 30;
const eqT = (Vh) => (Vc * Tc0 + Vh * Th0) / (Vc + Vh), tau = (Vh) => 1 / (55.6 * (1 / Vh + 1 / Vc));      // 분
const temps = (t, Vh) => { const e = eqT(Vh), z = .8 / (Th0 - Tc0), k = Math.max(0, (Math.exp(-t / tau(Vh)) - z) / (1 - z)); return [e + (Tc0 - e) * k, e + (Th0 - e) * k]; };   // 차가 0.8 ℃쯤 되는 때에 같아지도록 매끄럽게 이음
const wA = new Water(1), wB = new Water(2);

const fresh = () => ({ g: 'g1', pc: null, ph: null, t: -1, mark: null, eq: false, P: [60, 10], join: false, even: false, drawn: false, li: 0, put: false, dir: false, lt: 0, life: {}, vol: 0, t4: -1, ghost: null, goal: false, tries: 0 });
let S = fresh(), spoken = '', hx = 0, cup = null, mk = 1, seen = 0;

/* ───────── 자리 ───────── */
const rig = () => { const k = W.k * (W.tall ? 1 : 1), x = W.W * (W.tall ? .63 : .345), w = 250 * k, h = 240 * k, y = W.ty + 24 * k; return { x, w, h, y, cw: 124 * k, ch: 214 * k, home: { x: W.W * (W.tall ? .2 : .115), y: y }, in: { x, y: y - 14 * k } }; };   // y = 바닥
const gbox = () => (W.tall ? { x: 28, y: W.ty + 82 * W.k, w: W.W - 56, h: W.H - W.ty - 82 * W.k - 26 } : { x: W.W * .5, y: W.top + 14, w: W.W * .5 - 34, h: W.H - W.top - 50 });
const gr = () => ({ ...gbox(), tMax: TMAX, lo: 0, hi: 60 });
const kn = (n) => { const g = gr(), m = W.graphXY(g); const yh = m.Y(S.ph ?? Th0), yc = m.Y(S.pc ?? Tc0), o = Math.sqrt(Math.max(0, (KR() * 2.1) ** 2 - (yh - yc) ** 2)); return n === 'ph' ? { x: m.X(TMAX) - 4, y: yh } : { x: m.X(TMAX) - 4 - o, y: yc }; };
const KR = () => Math.max(26, 30 * W.k);
const flagAt = () => { const m = W.graphXY(gr()); return { x: m.X(mk), y: m.Y(4) }; };
const two = () => { const [a, b] = W.tank, w = a.w; const bx = W.tall ? W.W * .5 + w / 2 : W.W * .5 + w * .56, ax0 = W.tall ? w / 2 + 14 : Math.max(w / 2 + 20, W.W * .5 - w * 1.02); return { b: { ...b, x: bx }, a: { ...a, x: S.join ? bx - w - 2 : clamp(ax0 + hx, ax0, bx - w - 2) }, ax0, to: bx - w - 2 }; };
const disc = () => { const R = Math.min(W.W * (W.tall ? .165 : .13), (W.ty - W.top) * .46), floor = W.ty + 74 * W.k, y = floor - R * .76, bx = W.W * .5 + R * 1.75, ax0 = W.W * .5 - R * 1.8, to = bx - R * (L().id === 'thermo' ? 1.22 : 1.75); return { R, y, floor, bx, ax0, to, ax: S.put ? to : clamp(ax0 + hx, ax0, to) }; };
const ends = () => { if (S.g === 'g2') { const q = two(), y = q.a.y + q.a.h * .57; return [{ x: q.a.x, y }, { x: q.b.x, y }]; } const d = disc(), y = d.y; return [{ x: d.ax, y }, { x: d.bx, y }]; };
const potHome = () => { const r = rig(); return { x: r.home.x + 200 * W.k, y: W.top + (W.tall ? 92 : 62) * W.k }; };
const needDraw = () => (S.g === 'g2' && S.even && !S.drawn) || (S.g === 'g3' && S.put && !S.dir);
const L = () => LIFE[S.li];

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a);
const arrowHint = () => H(() => { const [a, b] = ends(); return { x: (a.x + b.x) / 2, y: a.y - 6 }; }, () => { const [a, b] = ends(); return { x: (a.x + b.x) / 2, y: a.y }; }, S.g === 'g2' ? '처음 온도를 떠올려, 열이 나간 쪽의 노란 단추를 받은 쪽으로 끌어요' : '두 온도를 견주어 보고, 열이 나가는 쪽의 노란 단추를 받는 쪽으로 끌어요');
const lifeM = (i) => ({ id: LIFE[i].id, tab: 'g3', label: LIFE[i].a[0], text: LIFE[i].put.replace(/ 보세요$/, ' 보고, 열이 이동하는 방향을 그어 보세요'), ok: () => !!S.life[LIFE[i].id], hint: () => (S.put && !S.dir ? arrowHint() : S.put ? null : H(() => { const d = disc(); return { x: d.ax, y: d.y }; }, () => { const d = disc(); return { x: d.to, y: d.y }; }, `${L().a[0]}을(를) 끌어 오른쪽에 붙여요`.replace('을(를)', { melon: '을', thermo: '를', fish: '을' }[L().id]))) });
const MISSIONS = [
  { id: 'predict', tab: 'g1', label: '예측', text: '7분 뒤 두 물의 온도는 몇 ℃가 될까요? 그래프의 노란 점 두 개를 끌어 예측해 보세요', ok: () => S.ph !== null && S.pc !== null, hint: () => { const n = S.ph === null ? 'ph' : 'pc'; return H(() => kn(n), () => ({ x: kn(n).x, y: kn(n).y + (n === 'ph' ? 40 : -40) }), '노란 점을 위아래로 끌어 내 생각을 나타내요. 그대로일 것 같으면 살짝 잡았다 놓아요'); } },
  { id: 'contact', tab: 'g1', label: '접촉', text: '뜨거운 물이 담긴 금속 컵을 찬물에 넣어 보세요', ok: () => S.t >= TMAX, hint: () => { if (S.t >= 0) return null; const r = rig(); return H(() => ({ x: r.home.x, y: r.y - r.ch * .5 }), () => ({ x: r.x, y: r.y - r.ch * .6 }), '금속 컵을 끌어 찬물이 담긴 통에 넣어요'); } },
  { id: 'eqpoint', tab: 'g1', label: '열평형점', text: '그래프에서 두 물의 온도가 같아진 때로 깃발을 옮겨 보세요', ok: () => S.eq, hint: () => H(flagAt, () => ({ x: flagAt().x + 90, y: flagAt().y }), '깃발을 오른쪽으로 끌며 두 물의 온도를 읽어요') },
  { id: 'touch', tab: 'g2', label: '입자관찰', text: '뜨거운 물을 끌어 찬물에 붙이고 입자의 움직임이 어떻게 변하는지 보세요', ok: () => S.even, hint: () => (S.join ? null : H(() => two().a, () => ({ x: two().to, y: two().a.y }), '왼쪽 수조를 끌어 오른쪽 수조에 붙여요')) },
  { id: 'draw', tab: 'g2', label: '열의방향', text: '열이 어디에서 어디로 이동했나요? 노란 단추를 잡고 그어 보세요', ok: () => S.drawn, hint: arrowHint },
  lifeM(0), lifeM(1), lifeM(2),
  { id: 'target', tab: 'g4', label: '30도맞추기', text: '뜨거운 물을 컵에 붓고 찬물에 넣어 열평형 온도를 30 ℃로 만들어 보세요(29~31 ℃면 성공)', ok: () => S.goal, hint: () => { const r = rig(); return S.t4 >= 0 ? null : S.vol < 20 ? H(potHome, () => ({ x: r.home.x + 40 * W.k, y: r.y - r.ch - 60 * W.k }), '주전자를 컵 위로 끌어 가면 뜨거운 물이 나와요') : H(() => ({ x: r.home.x, y: r.y - r.ch * .5 }), () => ({ x: r.x, y: r.y - r.ch * .6 }), '물을 알맞게 부었으면 컵을 찬물에 넣어요'); } },
];
const GROUPS = [{ id: 'g1', tab: '1 접촉 실험', name: '접촉 실험' }, { id: 'g2', tab: '2 입자와 열', name: '입자와 열' }, { id: 'g3', tab: '3 생활 속 예', name: '생활 속 예' }, { id: 'g4', tab: '도전', name: '30 ℃ 만들기' }];
const shell = new StageShell({
  unit: '22-1-3-1-02', title: '열평형', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.ph === null || S.pc === null ? '' : `뜨 ${Math.round(S.ph)}·찬 ${Math.round(S.pc)} ℃`, eqMark: S.mark === null ? '' : `${S.mark.toFixed(1)}분`, targetTries: S.tries }),
  snapshot: () => ({ sc: { ...S, t: S.t >= TMAX ? TMAX : -1, t4: S.t4 >= TMAX && S.goal ? TMAX : -1, P: S.even ? S.P : [60, 10], join: S.even, lt: S.life[L().id] ? 1 : 0, put: !!S.life[L().id] && S.put, dir: !!S.life[L().id] && S.dir } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, predictHot: S.ph === null ? null : Math.round(S.ph), predictCold: S.pc === null ? null : Math.round(S.pc), equilibriumTemp: S.t >= TMAX ? +eqT(100).toFixed(1) : null, equilibriumMark: S.mark, lifeDone: Object.keys(S.life).length, targetVolume: Math.round(S.vol), targetReached: S.goal });
  shell.check();
}
function go(g) {
  kit.end_(true); const again = shell.groupDone(g), f = fresh();
  if (again) ({ g1: ['pc', 'ph', 't', 'mark', 'eq'], g2: ['P', 'join', 'even', 'drawn'], g3: ['li', 'put', 'dir', 'lt', 'life'], g4: ['vol', 't4', 'ghost', 'goal'] })[g].forEach((k) => { S[k] = f[k]; });
  S.g = g; enter();
}
function enter() { const dk = S.g === 'g1' || S.g === 'g4' ? .56 : S.g === 'g3' ? .6 : .7, dw = S.g === 'g3' ? .66 : DW; if (W.deskTall !== dk || W.deskWide !== dw) { W.deskTall = dk; W.deskWide = dw; W.size(); } spoken = ''; hx = 0; cup = null; lift = 0; mk = S.mark ?? 1; seen = 0; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1') { if (S.eq) say('g1', '뜨거운 물은 온도가 낮아지고 찬물은 높아져 두 물의 온도가 같아졌어요. 이 상태가 <b>열평형</b>이에요', '입자 보기', () => go('g2')); else if (S.t >= 0 && S.t < TMAX) say('g1w', '두 물의 온도가 어떻게 변하는지 보세요'); else if (S.t >= TMAX && spoken) { spoken = ''; shell.learn(null); } }
  if (S.g === 'g2') { if (S.drawn) say('g2', '<b>열</b>은 온도가 높은 물체에서 낮은 물체로 이동해요. 열평형이 되면 두 물체 입자의 운동이 활발한 정도가 같아져요', '다음', () => go('g3')); else if (S.join && !S.even) say('g2w', '뜨거운 물 입자는 둔해지고 찬물 입자는 활발해지고 있어요'); else if (S.even && spoken) { spoken = ''; shell.learn(null); } }
  if (S.g === 'g3') { if (S.put && S.dir && S.life[L().id]) { const n = LIFE.findIndex((l) => !S.life[l.id]); say('g3' + S.li, L().say, n < 0 ? '도전하기' : '다음 물체', () => { if (n < 0) return go('g4'); S.li = n; S.put = S.dir = false; S.lt = 0; enter(); }); } else if (S.put && S.dir) say('g3w', '시간이 흐르면서 온도가 어떻게 변하는지 보세요'); else if (spoken) { spoken = ''; shell.learn(null); } }
  if (S.g === 'g4') { if (S.goal) say('g4', `성공! 뜨거운 물 ${Math.round(S.vol)} mL로 열평형 온도가 ${eqT(S.vol).toFixed(1)} ℃예요. 열평형 온도는 두 물의 처음 온도 <b>사이</b>에 있어요`, '처음 실험으로', () => go('g1')); else if (S.t4 >= TMAX) say('g4r', `열평형 온도가 ${eqT(S.vol).toFixed(1)} ℃예요. ${eqT(S.vol) < GOAL ? '목표보다 낮아요' : '목표보다 높아요'}`, '물의 양 바꾸기', () => { S.ghost = Math.round(S.vol); S.vol = 0; S.t4 = -1; enter(); }); else if (S.t4 >= 0) say('g4w', '두 물의 온도가 같아질 때까지 지켜보세요'); else if (spoken) { spoken = ''; shell.learn(null); } }
}

/* ───────── 3D: 통·금속 컵·주전자·수조·생활 속 물체 ───────── */
const SN = Math.sin(.24), CS = Math.cos(.24);
function drawRig(o) {
  const r = rig(), k = W.k, U = B.u, full = o.vol / 200, inn = o.inn, [Tc, Th] = o.T, rc = r.cw / 2 / U, hc = r.ch / U / CS;
  const T = B.glass(r.x, r.y, r.w, r.h, { lv: r.h * .5 + (inn ? (22 + 42 * full) * k : 0), col: wcol(Tc) }), P = o.cup, C = B.obj('cup' + rc.toFixed(2), () => cup3(rc, hc)), y = P.y - rc * SN * U, f = B.desk(P.x, r.y - rc * SN * U);
  const p = inn ? B.pt(P.x, y, T.position.z) : o.held ? B.pt(P.x, y, 1.3) : { x: f.x, y: Math.max(0, B.pt(P.x, y, f.z).y), z: f.z }; C.position.set(p.x, Math.max(inn ? .05 : 0, p.y), p.z ?? (o.held ? 1.3 : T.position.z)); C.set(full * (hc - .2) * .92, wcol(Th, 1).match(/\d+/g).slice(0, 3).reduce((a, v) => a * 256 + +v, 0), .8, o.drag);
  if (Th > 38 && full > .05) B.steam(Math.min(1, (Th - 38) / 25), { r: rc, lv: full * hc, H: hc, position: C.position });
  if (inn) { const l = B.obj('lid' + T.r.toFixed(2), () => lid3(T.r, T.H * .72, T.H * .91, -r.w * .37 / U, COLD, HOT)); l.position.set(T.position.x, T.H + Math.max(0, C.position.y - .1) * 1.2, T.position.z); }
  if (inn && Th - Tc > .4) { const w = (8 + 20 * (Th - Tc) / 35) * k, y1 = r.y - r.h * .3; [[-1, r.x - r.cw / 2], [1, r.x + r.cw / 2]].forEach(([s, x]) => W.arrow(x - s * 14 * k, y1, x + s * 58 * k, y1, w, HOT)); }
  return C;
}
function pour3(d, on, C, full) {
  const k = W.k, r = rig(), g = B.obj('pot', pot3), a = on ? .5 : 0, sx = SPOUT[0] * Math.cos(a) - SPOUT[1] * Math.sin(a), sy = SPOUT[0] * Math.sin(a) + SPOUT[1] * Math.cos(a), z = C.position.z, q = B.pt(on ? r.home.x : d.x, on ? Math.min(d.y, r.y - r.ch - 74 * k) : d.y, z);
  g.rotation.z = a; g.position.set(on ? q.x - sx : q.x, on ? q.y - sy : q.y - .4, z); if (on) { const s = B.obj('stream', stream3), y0 = C.position.y + .08 + full * r.ch / B.u * .85; s.position.set(q.x, q.y, z); s.scale.y = Math.max(.05, q.y - y0); }
}
function drawBox(t, o) { const U = B.u, w = t.w / U, dp = w * .6, h = t.h / U / CS, p = B.desk(t.x, t.y + t.h - dp / 2 * SN * U), g = B.get('box' + w.toFixed(2), () => tank3(w, h, dp)); const sc = U / B.su({ x: p.x, y: h / 2, z: p.z + dp / 2 }); g.scale.setScalar(sc); g.position.set(B.pt(t.x, t.y, p.z + dp * sc / 2).x, 0, p.z); g.set(wcol(o.T, 1).replace(/,1\)$/, ')').replace('rgba', 'rgb'), o.halo); if (o.T > 38) B.steam(Math.min(1, (o.T - 38) / 25), { r: w * .4, lv: h * .82, H: h, position: g.position }); return p.z + dp * sc / 2 + .22; }
let lift = 0; const DW = W.deskWide;
function drawLife(l, D, dt) {
  const s = D.R / B.u, b = B.obj(l.b[2], LIFE3[l.b[2]]), a = B.obj(l.a[2], LIFE3[l.a[2]]), z = B.desk(D.bx, D.floor - D.R * .3).z, w = l.id !== 'thermo', yb = B.desk(D.bx, D.floor), q = B.pt(D.ax, D.y, z), c = B.pt(D.bx, D.y, z); void yb;
  const m = B.su({ x: c.x, y: 0, z }) / B.u, S1 = s / m; b.scale.setScalar(S1); a.scale.setScalar(S1); b.position.set(c.x - (w ? .95 * S1 : 0), 0, z); if (b.tick) b.tick(W.t);
  const held = kit.held('obj'), t = S.put ? { melon: -.13, fish: .5, thermo: .5 }[l.id] : (held ? .55 : 0) + (w ? 0 : held ? .25 : .32); lift += (t - lift) * (1 - Math.exp(-dt * 12)); a.position.set(q.x, lift * S1, z + (w ? 0 : .34 * S1)); return B.lab.px(a.position.x, a.position.y + { melon: .64, thermo: 0, fish: .21 }[l.id] * S1, a.position.z);
}
const curve = (t, Vh, i) => { const p = []; for (let q = 0; q < t; q += .1) p.push([q, temps(q, Vh)[i]]); p.push([t, temps(t, Vh)[i]]); return p; };

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => {
  B.begin(dt);
  const V = { tools: [], lenses: [], tanks: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d;
  if (S.g === 'g1' || S.g === 'g4') {
    const four = S.g === 'g4', key = four ? 't4' : 't', vol = four ? S.vol : 100, t0 = S[key], r = rig();
    if (t0 >= 0 && t0 < TMAX) { S[key] = Math.min(TMAX, t0 + dt * .55); if (Math.floor(S[key]) !== Math.floor(t0)) sound.tick(.4); if (S[key] >= TMAX) { sound.chime(); if (four) { S.tries++; S.goal = Math.abs(eqT(S.vol) - GOAL) <= 1; } talk(); push(); } }
    const inn = t0 >= 0, T = temps(Math.max(0, S[key]), Math.max(1, vol)), home = inn ? r.in : r.home;
    if (!cup) cup = { ...home }; if (!kit.held('cup')) { const f = 1 - Math.exp(-dt * 12); cup.x += (home.x - cup.x) * f; cup.y += (home.y - cup.y) * f; } else { cup.x = d.x; cup.y = d.y; }
    if (four && kit.held('pot') && overCup(d)) { if (S.vol < 200) { const o = S.vol; S.vol = Math.min(200, S.vol + dt * 42); if (Math.floor(o / 10) !== Math.floor(S.vol / 10)) sound.tick(S.vol / 220); } }
    const canCup = !inn && (four ? S.vol >= 20 : S.ph !== null && S.pc !== null);
    const g = gr(); g.series = []; if (!four && (S.ph !== null || S.pc !== null || S.t < 0)) { g.series.push({ p: [[0, Th0], [TMAX, S.ph ?? Th0]], col: HOT, dash: 1 }, { p: [[0, Tc0], [TMAX, S.pc ?? Tc0]], col: COLD, dash: 1 }); }
    if (four) { g.hline = GOAL; g.hname = '목표 30 ℃'; if (S.ghost) g.series.push({ p: curve(TMAX, S.ghost, 1), col: HOT, dash: 1, dim: 1 }, { p: curve(TMAX, S.ghost, 0), col: COLD, dash: 1, dim: 1 }); }
    const q = Math.max(0, S[key]); g.series.push({ p: inn ? curve(q, vol, 0) : [[0, Tc0]], col: COLD, name: '찬물' }, { p: inn ? curve(q, vol, 1) : [[0, Th0]], col: HOT, name: '뜨거운 물' });
    const flag = !four && S.t >= TMAX; if (flag) g.vline = mk;
    V.back = (c) => { const C = drawRig({ T, vol, inn, cup, held: kit.held('cup'), drag: canCup }), hp = kit.held('pot'); W.graph(g); if (hp) pour3(d, overCup(d) && S.vol < 200, C, S.vol / 200);
      if (four && !inn && !hp) { const h = potHome(), im = ART.pot, s = 116 * k; c.save(); c.translate(h.x, h.y); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, s * .62, 0, 7); c.fill(); c.strokeStyle = TOOL; c.lineWidth = 6 * k; c.stroke(); if (im.complete) c.drawImage(im, -s * .52, -s * .52, s * 1.04, s * 1.04); c.restore(); } };
    if (!four && S.t < 0) ['pc', 'ph'].forEach((n) => { const p = kn(n); V.tools.push({ x: p.x, y: p.y, r: KR(), art: 'dot', held: kit.held(n) }); });
    if (flag && !S.eq) { const p = flagAt(); V.tools.push({ x: p.x, y: p.y, r: KR(), art: 'flag', held: kit.held('flag') }); }
    if (flag) { const m = temps(mk, 100), b = gbox(), X = W.graphXY(g).X(mk); kit.label('rd', clamp(X, b.x + 170, b.x + b.w - 170), W.graphXY(g).Y(58), 'name', `<span style="color:${HOT}">뜨거운 물 ${m[1].toFixed(1)} ℃</span> · <span style="color:${COLD}">찬물 ${m[0].toFixed(1)} ℃</span>`); }
    if (!inn) { kit.label('tc', r.x, r.y + 12 * k, 'name', `찬물 ${Tc0} ℃ <small>${Vc} mL</small>`); if (!kit.held('cup')) kit.label('th', cup.x, Math.max(cup.y, r.y) + 12 * k, 'name', `뜨거운 물 ${Th0} ℃ <small>${Math.round(vol)} mL</small>`); }
    else { kit.label('tc', r.x - r.w * .62, r.y - r.h - 100 * k, 'name', `<span style="color:${COLD}">찬물 ${T[0].toFixed(1)} ℃</span>`); kit.label('th', r.x + r.w * .3, r.y - r.h - 100 * k, 'name', `<span style="color:${HOT}">뜨거운 물 ${T[1].toFixed(1)} ℃</span>`); }
  } else if (S.g === 'g2') {
    const q = two(); if (S.join && !S.even) { const e = (S.P[0] + S.P[1]) / 2, f = Math.exp(-dt / 3.1); S.P = S.P.map((v) => e + (v - e) * f); if (S.P[0] - S.P[1] < .5) { S.P = [e, e]; S.even = true; sound.chime(); talk(); push(); } }
    const R = W.tw * .325; wA.step(S.P[0], dt); wB.step(S.P[1], dt); const y = q.a.y + q.a.h * .57;
    V.back = () => { const z = drawBox(q.b, { T: S.P[1] }); drawBox(q.a, { T: S.P[0], halo: !S.join }); W.lens({ x: q.b.x, y, R, z, w: wB, T: S.P[1] }); W.lens({ x: q.a.x, y, R, z, w: wA, T: S.P[0] }); if (S.drawn) W.arrow(q.a.x + R * .5, y, q.b.x - R * .5, y, 24 * k, HOT); };
    [q.a, q.b].forEach((t, i) => kit.label('p' + i, t.x, t.y + t.h + 10 * k, 'pill', S.even ? `<small>처음 ${i ? 10 : 60} ℃ →</small> ${Math.round(S.P[i])} ℃` : `${i ? '찬물 ' : '뜨거운 물 '}${Math.round(S.P[i])} ℃`)); if (S.drawn) kit.label('ar', (q.a.x + q.b.x) / 2, y - 62 * k, 'name', `<span style="color:${HOT}">열이 이동한 방향</span>`);
    knobs(V, d); kit.note('열이 이동하는 데 걸리는 시간을 짧게, 움직임의 차이를 크게 나타냈어요.');
  } else {
    const l = L(), D = disc(); if (S.put && S.dir && !S.life[l.id]) { S.lt += dt / 4.5; if (S.lt >= 1) { S.lt = 1; S.life[l.id] = true; sound.chime(); talk(); push(); } }
    const f = S.lt >= 1 ? 0 : Math.exp(-S.lt * 5), Ta = l.b[1] + (l.a[1] - l.b[1]) * f, dT = Math.abs(Ta - l.b[1]) / Math.abs(l.a[1] - l.b[1]);
    V.back = (c) => { const o = drawLife(l, D, dt); if (!S.put) { c.lineWidth = 6 * k; c.strokeStyle = TOOL; c.beginPath(); c.arc(o.x, o.y, D.R * { melon: .84, thermo: .84, fish: .84 }[l.id], 0, 7); c.stroke(); }
      if (S.dir && dT > .02) { const s = l.a[1] > l.b[1] ? 1 : -1, m = (D.ax + D.bx) / 2; W.arrow(m - s * D.R * .5, D.y, m + s * D.R * .5, D.y, (12 + 26 * dT) * k, HOT); } };
    kit.label('la', D.ax, D.floor + 34 * k, 'pill', `${l.a[0]} ${S.lt >= 1 ? l.b[1] : Ta.toFixed(Ta % 1 && S.dir ? 1 : 0)} ℃`); kit.label('lb', D.bx, D.floor + 34 * k, 'pill', `${l.b[0]} ${l.b[1]} ℃`); knobs(V, d);
    kit.note({ melon: '계곡물은 양이 아주 많고 계속 흘러서 온도가 거의 변하지 않아요. 걸리는 시간은 짧게 나타냈어요.', thermo: '체온계는 겨드랑이 살에 닿게 끼우고, 몸과 열평형이 될 때까지 기다렸다가 읽어요. 걸리는 시간은 짧게 나타냈어요.', fish: '얼음은 녹는 동안 온도가 0 ℃로 유지돼요. 걸리는 시간은 짧게 나타냈어요.' }[l.id]);
    if (S.put && !S.dir) kit.note('열이 어느 쪽으로 이동할지 먼저 예측해 그어 보세요. 그은 뒤에 시간이 흘러요.');
  }
  kit.end(); W.V = V;
};
function knobs(V, d) { if (!needDraw()) return; const e = ends(); e.forEach((p, i) => { const h = kit.held('k' + i); if (h) V.front = () => { const o = e[i], a = Math.hypot(d.x - o.x, d.y - o.y); if (a > 30) W.arrow(o.x, o.y, d.x, d.y, 22 * W.k, 'rgba(194,65,45,.85)'); }; V.tools.push({ x: h ? d.x : p.x, y: h ? d.y : p.y, r: W.tr * .8, art: i ? 'heatL' : 'heat', held: h }); }); if (d) V.tools.sort((a, b) => (a.held ? 1 : 0) - (b.held ? 1 : 0)); }
const overCup = (p) => { const r = rig(); return Math.abs(p.x - r.home.x - 34 * W.k) < 78 * W.k && p.y < r.y - r.ch + 20 * W.k; };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const r = rig(), k = W.k;
  if (S.g === 'g1' && S.t < 0 && (S.ph === null || S.pc === null) && Math.abs(x - r.home.x) < r.cw * .6 && y > r.y - r.ch && y < r.y) { shell.clearBubbles(); shell.bubble(r.home.x + 40 * k, r.y - r.ch - 50 * k, '먼저 그래프의 노란 점 두 개로 예측해요', 2000); return null; }
  if (S.g === 'g1' && S.t < 0) { const n = ['ph', 'pc'].sort((a, b) => Math.hypot(x - kn(a).x, y - kn(a).y) - Math.hypot(x - kn(b).x, y - kn(b).y))[0]; if (kit.near(x, y, kn(n), KR() * 1.4)) return { n, ...kn(n) }; }
  if (S.g === 'g1' && S.t >= TMAX && !S.eq) { const g = gbox(); return kit.near(x, y, flagAt(), KR() * 1.5) || (Math.abs(x - flagAt().x) < 26 && y > g.y && y < g.y + g.h) ? { n: 'flag', ...flagAt() } : null; }
  if (S.g === 'g4' && S.t4 < 0 && kit.near(x, y, potHome(), 80 * k)) return { n: 'pot', ...potHome() };
  if ((S.g === 'g1' && S.t < 0 && S.ph !== null && S.pc !== null) || (S.g === 'g4' && S.t4 < 0 && S.vol >= 20)) return Math.abs(x - r.home.x) < r.cw * .62 && y > r.y - r.ch - 12 * k && y < r.y + 20 * k ? { n: 'cup', ...r.home } : null;
  if (needDraw()) { const i = ends().findIndex((p) => kit.near(x, y, p)); return i < 0 ? null : { n: 'k' + i, ...ends()[i] }; }
  if (S.g === 'g2' && !S.join) { const q = two().a; return Math.abs(x - q.x) < q.w / 2 && y > q.y && y < q.y + q.h ? { n: 'tank', x, y } : null; }
  if (S.g === 'g3' && !S.put) { const D = disc(); return kit.near(x, y, { x: D.ax, y: D.y }, D.R) ? { n: 'obj', x, y } : null; }
  return null;
}
function move(d, x, y) {
  const m = W.graphXY(gr());
  if (d.n === 'ph' || d.n === 'pc') { S[d.n] = Math.round(clamp(m.V(y - d.dy), 0, 60)); }
  if (d.n === 'flag') { const o = mk; mk = clamp(m.T(x - d.dx), 0, TMAX); if (Math.floor(o * 2) !== Math.floor(mk * 2)) sound.tick(.5); }
  if (d.n === 'tank') { hx = Math.max(0, x - d.x0); const q = two(); if (hx >= q.to - q.ax0 - 6) { S.join = true; hx = 0; kit.d = null; sound.thud(.4); talk(); push(); } }
  if (d.n === 'obj') { hx = Math.max(0, x - d.x0); const q = disc(); if (hx >= q.to - q.ax0 - 6) { S.put = true; hx = 0; kit.d = null; sound.thud(.3); talk(); push(); } }
}
function start() { const r = rig(); cup = { x: r.x, y: r.y - r.h * .7 }; S[S.g === 'g1' ? 't' : 't4'] = 0; sound.bubble(); talk(); push(); }
function drop(d, cancel) {
  if (d.n === 'ph' || d.n === 'pc') { if (S[d.n] === null) S[d.n] = d.n === 'ph' ? Th0 : Tc0; sound.ding(); push(); return; }
  if (d.n === 'flag') { if (cancel) return; const t = temps(mk, 100); shell.clearBubbles(); if (t[1] === t[0]) { S.mark = Math.round(mk * 10) / 10; S.eq = true; sound.chime(); talk(); } else { sound.softLow(); const p = flagAt(); shell.bubble(p.x, W.graphXY(gr()).Y(34) - 60, '아직 두 물의 온도가 달라요', 1800); } push(); return; }
  if (d.n === 'cup') { const r = rig(); if (!cancel && Math.abs(d.x - r.x) < r.w * .6) start(); else sound.softLow(); return; }
  if (d.n === 'pot') { push(); sound.soft(); return; }
  if (d.n === 'tank' || d.n === 'obj') { hx = 0; sound.softLow(); return; }
  const i = +d.n[1], e = ends()[1 - i]; if (cancel || Math.hypot(d.x - e.x, d.y - e.y) > W.tr * 2.4) { sound.softLow(); return; } arrow(i);
}
function arrow(i) {
  const from = S.g === 'g2' ? 0 : L().a[1] > L().b[1] ? 0 : 1, e = ends()[i];
  if (i !== from) { sound.off(); shell.bubble(e.x, e.y - W.tr * 1.2, S.g === 'g2' ? '이 물은 온도가 높아졌어요. 열을 얻었을까요, 잃었을까요?' : '온도가 더 높은 쪽은 어디인가요?', 2400); return; }
  shell.clearBubbles(); if (S.g === 'g2') S.drawn = true; else S.dir = true; sound.ding(); talk(); push();
}
function key() {
  if (S.g === 'g1') { if (S.ph === null) { S.ph = 40; sound.ding(); push(); } else if (S.pc === null) { S.pc = 20; sound.ding(); push(); } else if (S.t < 0) start(); else if (S.t >= TMAX && !S.eq) { mk = 5.5; S.mark = 5.5; S.eq = true; sound.chime(); talk(); push(); } }
  else if (S.g === 'g2') { if (!S.join) { S.join = true; sound.thud(.4); talk(); push(); } else if (needDraw()) arrow(0); }
  else if (S.g === 'g3') { if (!S.put) { S.put = true; sound.thud(.3); talk(); push(); } else if (needDraw()) arrow(L().a[1] > L().b[1] ? 0 : 1); }
  else if (S.t4 < 0) { if (S.vol < 150) { S.vol = Math.min(150, S.vol + 50); sound.bubble(); push(); } else start(); }
}
W.onSize = () => { cup = null; if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { B, S: () => S, W, pos: { rig, kn, flagAt, two, disc, ends, potHome, gr } };   // 자동 점검용
