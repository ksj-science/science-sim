// 토양의 생성 — ① 틈의 물 얼리고 녹이기 ② 식물 뿌리·지하수 ③ 시간 흐르기(토양 단면) ④ 층의 특징과 토양의 소중함 (A안, 3D 실험대)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World, INK } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE } from '../../lib/lab3d.js';
import { boulder, tree, block, cave, section, layers, DEEP, plants, seed, drop as dropM, thermo } from './soil.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1;   // ts: 자동 점검용 빠르기
const FIRST = (k) => { let u = 0; while (u < 1 && layers(u)[k] <= 1.5) u += .005; return Math.max(1, Math.round(u * 30)) * 500; }, YEARS = 15000, ORD = ['C', 'A', 'B'], LY = ['A', 'B', 'C', 'D'], OC = ['A', 'B', 'C'];
const DS = { A: '생물의 활동이 활발하고 부식물이 섞여 있다', B: '위층의 물질이 물에 씻겨 내려와 쌓였다', C: '돌 조각과 모래로 이루어져 있다', D: '풍화를 거의 받지 않은 암석이다' }, DO = ['C', 'D', 'B', 'A'], DW = { A: '검은색을 띠고 풀뿌리가 닿는 층을 찾아봐요', B: '위에 있는 층이 먼저 있어야 씻겨 내려올 수 있어요', C: '크고 작은 돌 조각이 보이는 층을 찾아봐요', D: '아직 부서지지 않은 단단한 층을 찾아봐요' };
const QZ = {
  g1: { t: ['물이 얼면 부피가 줄어든다', '물이 얼면 부피가 늘어난다', '물이 얼면 무거워진다'], a: 1, w: ['얼음이 되었을 때 틈은 좁아졌나요, 넓어졌나요?', '', '같은 물이 얼면 무게는 그대로예요'] },
  g4: { t: ['토양이 되기까지 아주 오래 걸리므로', '토양은 땅속 깊은 곳에만 있으므로', '토양은 물에 녹아 없어지므로'], a: 0, w: ['', '토양은 땅의 맨 위에 있어요. 앞에서 시간을 얼마나 흘려보냈나요?', '토양은 물에 쓸려 가지만 녹지는 않아요. 앞에서 흐른 시간을 떠올려 봐요'] },
};
const fresh = () => ({ g: 'g1', wt: 0, fz: 0, q1: -1, rt: 0, cv: 0, tm: 0, td: 0, or: 0, ds: {}, q4: -1 });
/* wt: 틈에 물, fz: 얼렸다 녹인 횟수, rt: 뿌리, cv: 녹은 정도, tm·td: 흐른 시간·끝까지 봄, or: 맞힌 차례 수, ds: 층 설명 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ T: 10, ice: false, gr: 0, sp: 0, a: .03, n: 0, hold: 0 }); let A = fr();
const wrong = () => sound.softLow(), all = (o, l) => l.every((k) => o[k]), tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ───────── 3D ───────── */
const B1 = lab.add(boulder('gr', 3)), B2 = lab.add(boulder('gr', 8)), TH = lab.add(thermo()), D1 = lab.add(dropM()), D2 = lab.add(dropM()), SD = lab.add(seed()), TR = lab.add(tree()), LB = lab.add(block(2.7, 1.9, 1.3, 0x9FB07A)), SO = lab.add(block(2.7, 2.6, 1.2, 0xBDB2A4)), SN = lab.add(block(2.7, 2.6, 1.2, 0xBDB2A4)), PT = lab.add(plants(2.7, 1.2)), BG = lab.add(block(3.3, 3, 1.4, 0x6B5A3C, 640)), PG = lab.add(plants(3.3, 1.4));
[D1, D2, SD].forEach((m) => { m.p = new THREE.Vector3(); m.fresh = true; }); const rain = Array.from({ length: 10 }, () => { const m = lab.add(new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0x5FB4E4, transparent: true, opacity: .85 }))); m.visible = false; return m; });
let cd = -1, sd = -1; const L100 = layers(1); BG.redraw((c, w, h) => section(c, w, h, L100)); SN.redraw((c, w, h) => section(c, w, h, { A: 0, B: 0, C: .6 })); PG.grow(1);

/* ───────── 자리 ───────── */
const BS = 1.35, b1 = () => ({ x: tall() ? -.5 : -.4, z: -.3 }), thH = () => ({ x: tall() ? 1.95 : 2.7, z: 0 }), d1H = () => (tall() ? { x: -1.7, z: 1.9 } : { x: -3.2, z: .7 }), b2 = () => ({ x: tall() ? -1.5 : -2.1, z: -.3 }), lb = () => ({ x: tall() ? 1.55 : 2.1, z: -.3 }), sdH = () => ({ x: tall() ? -1.5 : -2.1, z: tall() ? 2.35 : 2.62 }), d2H = () => ({ x: tall() ? 1.55 : 2.1, z: tall() ? 2.35 : 2.62 }), so = () => ({ x: tall() ? -1.5 : -2.5, z: 0 }), sn = () => ({ x: tall() ? 1.5 : 2.3, z: 0 }), bg = () => ({ x: tall() ? -1.1 : -1.75, z: 0 });
const crP = (b) => at(b.x, 1.5 * BS + .1, b.z), P0 = (h, y = .3) => at(h.x, y, h.z), tk = (T) => { const h = thH(); return at(h.x + .39, TH.Y(T) * 1.3, h.z); }, lbP = () => at(lb().x, 2.3, lb().z);
const onDesk = (x, y, h = .4) => { lab.pick(x, y, 0); const r = lab.ray.ray, t = (h - r.origin.y) / r.direction.y; return { x: r.origin.x + r.direction.x * t, z: r.origin.z + r.direction.z * t }; };
const qH = (i) => { const w = tall() ? 480 : 330; return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 16), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 80 } : { ...qH(1), y: qH(1).y - 68 });
const TL = () => { const w = Math.min(W.W - 120, 860); return { x: W.W / 2 - w / 2, y: W.H - (S.td ? (tall() ? 250 : 190) : 66), w }; }, tP = (u) => { const t = TL(); return { x: t.x + t.w * u, y: t.y }; };
const oH = (i) => ({ x: W.W / 2 + (i - 1) * 150, y: W.H - 44, w: 134, h: 54 }), oS = (i) => ({ x: W.W / 2 + (i - .5) * (tall() ? 176 : 190) - (tall() ? 0 : 0) + 20, y: W.H - 114, w: 140, h: 54 });
const dH = (i) => (tall() ? { x: W.W / 2, y: W.H - 262 + i * 66, w: 480, h: 54 } : { x: W.W / 2 + (i % 2 - .5) * 420, y: W.H - 110 + Math.floor(i / 2) * 64, w: 404, h: 54 }), midY = (k) => { const s = BG.h / DEEP, y = { A: L100.A / 2, B: L100.A + L100.B / 2, C: L100.A + L100.B + L100.C / 2, D: (L100.A + L100.B + L100.C + DEEP) / 2 }[k]; return BG.h - y * s; }, dS = (k) => { const p = at(bg().x + 1.65, midY(k), .7), w = tall() ? Math.min(320, W.W - p.x - 24) : 404; return { x: p.x + w / 2 + (tall() ? 14 : 40), y: p.y, w, h: tall() ? 46 : 50 }; };
const asked = () => (S.g === 'g1' ? S.fz >= 3 : S.g === 'g4' ? all(S.ds, LY) : false), qk = () => 'q' + S.g[1], qok = () => !!QZ[S.g] && S[qk()] === QZ[S.g].a;
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p = .42) => lab.frame(f, { x: 8, y: t, w: w - 16, h: h - t - b }, { snap, pitch: p });
  if (S.g === 'g1') F(T ? { x: .1, y: 1.1, z: .5, w: 5.6, h: 4 } : { x: -.1, y: 1.15, z: .2, w: 8, h: 3.7 }, T ? 310 : 170);
  if (S.g === 'g2') F(T ? { x: 0, y: 1.6, z: .5, w: 6.4, h: 5.2 } : { x: 0, y: 1.7, z: .4, w: 9, h: 5.4 }, T ? 160 : 96);
  if (S.g === 'g3') F(T ? { x: 0, y: 2.05, z: 0, w: 6.4, h: 5.1 } : { x: 0, y: 2.05, z: 0, w: 8.4, h: 4.7 }, T ? 310 : S.td ? 262 : 180, .3);
  if (S.g === 'g4') F(T ? { x: .6, y: 2.15, z: 0, w: 6.2, h: 5.3 } : { x: .6, y: 2.2, z: 0, w: 8.6, h: 5.2 }, T ? 320 : 170, .22);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const MISSIONS = [
  { id: 'water', tab: 'g1', label: '틈에물넣기', text: '바위에 작은 틈이 있어요. 빗물을 끌어 틈에 넣어 보세요', ok: () => !!S.wt, hint: () => H(() => P0(d1H()), () => crP(b1()), '물방울을 바위 위쪽 틈으로 끌어요') },
  { id: 'freeze', tab: 'g1', label: '얼고녹기', text: '온도계 손잡이를 내려 물을 얼리고, 올려 녹여 보세요. 바위가 갈라질 때까지 되풀이해요', ok: () => S.fz >= 3, hint: () => (A.ice ? H(() => tk(A.T), () => tk(9), '이번에는 손잡이를 위로 올려 얼음을 녹여요') : H(() => tk(A.T), () => tk(-9), '손잡이를 맨 아래까지 내려요')) },
  { id: 'why', tab: 'g1', label: '갈라진까닭', text: '틈이 점점 벌어진 까닭은 무엇일까요? 카드를 놓아 보세요', ok: () => S.q1 === QZ.g1.a, hint: () => look(() => crP(b1()), '물이 얼었을 때 틈의 너비가 어떻게 되었는지 떠올려 봐요') },
  { id: 'root', tab: 'g2', label: '식물뿌리', text: '이번에는 바위틈에 씨앗을 떨어뜨려 보세요. 식물이 자라면 바위는 어떻게 될까요?', ok: () => !!S.rt, hint: () => H(() => P0(sdH()), () => crP(b2()), '씨앗을 왼쪽 바위의 틈으로 끌어요') },
  { id: 'cave', tab: 'g2', label: '지하수', text: '이산화 탄소가 녹아 있는 빗물을 석회암 땅 위에 대고 있어 보세요. 땅속은 어떻게 될까요?', ok: () => S.cv >= 1, hint: () => H(() => P0(d2H()), lbP, '물방울을 오른쪽 땅 위로 끌고 그대로 기다려요') },
  { id: 'time', tab: 'g3', label: '시간흐르기', text: '시간 손잡이를 끝까지 끌어, 두 곳의 땅이 어떻게 달라지는지 비교해 보세요', ok: () => !!S.td, hint: () => H(() => tP(S.tm), () => tP(1), '손잡이를 오른쪽 끝까지 천천히 끌어요') },
  { id: 'order', tab: 'g3', label: '생긴차례', text: '토양의 층은 어떤 차례로 생겼나요? 손잡이를 되돌려 보며 먼저 생긴 층부터 카드를 놓아 보세요', ok: () => S.or >= 3, hint: () => H(() => tP(S.tm), () => tP(S.tm > .5 ? .15 : .6), '시간 손잡이를 다시 움직여, 층이 나타나는 차례를 살펴봐요') },
  { id: 'layer', tab: 'g4', label: '층의특징', text: '토양의 층마다 특징이 달라요. 설명 카드를 알맞은 층에 놓아 보세요', ok: () => all(S.ds, LY), hint: () => { const k = LY.find((q) => !S.ds[q]) || 'A'; return look(() => ({ x: dS(k).x, y: dS(k).y }), { A: '색이 어둡고 식물이 뿌리를 내린 층이에요', B: '비가 오면 위층에서 무엇이 내려올지 생각해 봐요', C: '크고 작은 조각이 보여요', D: '가장 아래에 있고 단단해요' }[k]); } },
  { id: 'care', tab: 'g4', label: '토양보전', text: '토양은 한번 잃으면 되살리기 어려워요. 까닭은 무엇일까요? 카드를 놓아 보세요', ok: () => S.q4 === QZ.g4.a, hint: () => look(() => at(bg().x, 1.5, .7), '이만큼의 토양이 생기는 동안 시간이 얼마나 흘렀나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 물과 얼음', name: '물이 어는 작용' }, { id: 'g2', tab: '2 뿌리·지하수', name: '뿌리와 지하수의 작용' }, { id: 'g3', tab: '3 토양의 생성', name: '토양이 생기는 과정' }, { id: 'g4', tab: '4 토양의 층', name: '토양의 층' }];
const shell = new StageShell({
  unit: '22-2-2-2-03', title: '토양의 생성', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ freezes: S.fz + '/3', years: Math.round(S.tm * YEARS), order: S.or + '/3', layers: LY.filter((k) => S.ds[k]).length + '/4' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) { const L = layers(S.tm); window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, water: !!S.wt, temperature: Math.round(A.T), freezeCycles: S.fz, rootGrown: !!S.rt, caveSize: Math.round(S.cv * 100), years: Math.round(S.tm * YEARS), layerA: Math.round(L.A), layerB: Math.round(L.B), layerC: Math.round(L.C), orderSolved: S.or, layersMatched: LY.filter((k) => S.ds[k]).join(', ') }); }
  lab.touch(600); shell.check();
}
const KEYS = { g1: ['wt', 'fz', 'q1'], g2: ['rt', 'cv'], g3: ['tm', 'td', 'or'], g4: ['ds', 'q4'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() { W.size(); lab.home(); frame(true); A = fr(); A.gr = S.rt ? 1 : 0; A.sp = S.fz >= 3 ? 1 : 0; ['g1', 'g4'].forEach((g) => { const q = 'q' + g[1]; if (S[q] !== QZ[g].a) S[q] = -1; }); [D1, D2, SD].forEach((m) => { m.fresh = true; }); cd = sd = -1; spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && qok()) return say('g1', '틈에 스민 물이 얼면 부피가 늘어나 틈을 벌려요. 암석이 잘게 부서지거나 성질이 변하는 현상을 <b>풍화</b>라고 해요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.rt && S.cv >= 1) return say('g2', '자라는 <b>뿌리</b>는 틈을 벌리고, 빗물이 땅속에 스며든 <b>지하수</b>는 석회암을 녹여 동굴을 만들어요. 모두 풍화예요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.or >= 3) return say('g3', '암석이 풍화되어 잘게 부서지고, 생물이 만든 부식물이 섞여 식물이 자랄 수 있게 된 흙이 <b>토양</b>이에요', '다음', () => go('g4'));
  if (S.g === 'g4' && qok()) return say('g4', '토양은 식물이 자라고 생물이 살아가는 터전이에요. 아주 오랜 시간에 걸쳐 생기므로 <b>소중히 지켜야</b> 해요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 2800) => { shell.clearBubbles(); shell.bubble(p.x, Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function temp(T) { A.T = T; if (!S.wt || S.fz >= 3) return; if (!A.ice && T <= -1) { A.ice = true; sound.tap(); hi(crP(b1()), S.fz ? '다시 얼었어요. 틈이 더 벌어져요' : '물이 얼었어요. 틈을 잘 보세요', 1700); push(); } else if (A.ice && T >= 1) { A.ice = false; S.fz++; sound.soft(); if (S.fz >= 3) { sound.chime(); hi(crP(b1()), '바위가 갈라졌어요!', 2200); } else hi(crP(b1()), '얼음이 녹아 물이 틈 속으로 더 깊이 스며요', 1700); talk(); push(); } }
function time(u) { S.tm = u; const n = ['C', 'A', 'B'].filter((k) => layers(u)[k] > 1.5).length; if (n > A.n) { sound.tap(); const k = ORD[n - 1]; hi(at(so().x, 2.6, so().z), { C: '암석이 부서져 돌 조각과 모래가 생겼어요', A: '부식물이 섞인 층이 생겼어요. 부식물은 죽은 생물이 썩어 생긴 물질이에요', B: '위에서 씻겨 내려온 물질이 쌓인 층이 생겼어요' }[k], 2300); } A.n = Math.max(n, n < A.n ? n : A.n); if (n < A.n) A.n = n; if (u >= 1 && !S.td) { S.td = 1; kit.end_(true); sound.ding(); push(); } }
function quiz(i) { const Q = QZ[S.g]; if (i === Q.a) { S[qk()] = i; shell.clearBubbles(); sound.chime(); } else { wrong(); const q = qS(); hi({ x: q.x, y: q.y - 76 }, Q.w[i]); } }
function order(k) { if (ORD[S.or] === k) { S.or++; shell.clearBubbles(); sound.ding(); } else { wrong(); hi({ x: oS(S.or).x, y: oS(0).y - 80 }, '시간 손잡이를 되돌려서, 어느 층이 먼저 나타나는지 봐요'); } }
function desc(c, k) { if (c === k) { S.ds[k] = 1; sound.ding(); } else { wrong(); const q = dS(k); hi({ x: q.x, y: q.y - 76 }, DW[c]); } }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null);
  if (QZ[S.g] && asked() && !qok()) for (let i = 0; i < 3; i++) { const r = box('q' + i, qH(i)); if (r) return r; }
  if (S.g === 'g1') return !S.wt ? it('d1', P0(d1H()), 56) : S.fz < 3 ? it('tk', tk(A.T), 50) : null;
  if (S.g === 'g2') return !S.rt && !A.gr ? it('sd', P0(sdH(), .2), 56) : S.rt && S.cv < 1 ? it('d2', P0(d2H()), 56) : null;
  if (S.g === 'g3') { if (S.td && S.or < 3) for (let i = 0; i < 3; i++) if (ORD.indexOf(OC[i]) >= S.or) { const r = box('o' + i, oH(i)); if (r) return r; } return it('tl', tP(S.tm), 46); }
  if (!asked()) for (let i = 0; i < 4; i++) if (!S.ds[DO[i]]) { const r = box('c' + i, dH(i)); if (r) return r; } return null;
}
function move(d) { live = .3; if (d.n === 'tk') { const a = tk(-10), b = tk(10); temp(clamp((d.y - a.y) / (b.y - a.y), 0, 1) * 20 - 10); } if (d.n === 'tl') { const t = TL(), u = clamp((d.x - t.x) / t.w, 0, 1); time(u > .985 ? 1 : u); } }
function drop(d, cancel) {
  A.hold = 0; if (cancel) { talk(); return; } const n = d.n, i = +n[1], lay = () => { let b = null, m = 46; LY.forEach((k) => { const q = dS(k), p = at(bg().x, midY(k), .7), e = Math.abs(d.y - q.y); if (d.x > p.x - lab.u * 1.7 && e < m && !S.ds[k]) { m = e; b = k; } }); return b; };
  if (n === 'd1' && LEN(d, crP(b1())) < lab.u * 1.3) { S.wt = 1; sound.soft(); }
  if (n === 'sd' && LEN(d, crP(b2())) < lab.u * 1.3) { A.gr = .001; sound.tap(); }
  if (n[0] === 'q') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); }
  if (n[0] === 'o') { const q = oS(1); if (Math.abs(d.y - q.y) < 56 && Math.abs(d.x - q.x) < 360) order(OC[i]); }
  if (n[0] === 'c') { const k = lay(); if (k) desc(DO[i], k); }
  talk(); push();
}
function key() {
  const nx = (k, n) => (key[k] = ((key[k] ?? -1) + 1) % n);
  if (QZ[S.g] && asked() && !qok()) quiz(nx('q', 3));
  else if (S.g === 'g1') { if (!S.wt) S.wt = 1; else if (S.fz < 3) temp(A.ice ? 9 : -9); }
  else if (S.g === 'g2') { if (!S.rt) { if (!A.gr) A.gr = .001; } else if (S.cv < 1) A.auto = true; }
  else if (S.g === 'g3') { if (!S.td) time(Math.min(1, S.tm + .2)); else if (S.or < 3) { const f = ORD.slice(S.or); order(f[nx('o', f.length)]); } }
  else { const k = LY.find((q) => !S.ds[q]), f = DO.filter((q) => !S.ds[q]); if (k) desc(f[nx('c', f.length)], k); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, x, y, z, cls, t, dy = 0) => { const p = at(x, y, z); kit.label(id, p.x, p.y + dy, cls, t); };
W.onTick = (dt) => { dt *= TS; const V = { tools: [], rings: [] }; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); scene(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
const put = (o, h, y = 0) => o.position.set(h.x, y, h.z), carry = (o, on, d, h, dt, y = .7) => { if (on) { const q = onDesk(d.x, d.y, y + .3); go3(o, q.x, y, q.z, 24, dt); } else go3(o, h.x, 0, h.z, 9, dt); };
function scene(V, d, dt) {
  const g = S.g, idle = !shell.locked && !d; B1.visible = TH.visible = g === 'g1'; D1.visible = g === 'g1' && !S.wt; B2.visible = LB.visible = g === 'g2'; TR.visible = g === 'g2' && A.gr > 0; SD.visible = g === 'g2' && !A.gr; D2.visible = g === 'g2' && !!S.rt && S.cv < 1; SO.visible = SN.visible = PT.visible = g === 'g3'; BG.visible = PG.visible = g === 'g4'; rain.forEach((m) => { m.visible = false; });
  ({ g1: s1, g2: s2, g3: s3, g4: s4 })[g](V, d, dt, idle);
  if (QZ[g] && asked() && !(HS() && !qok())) { const Q = QZ[g], i = d && d.n[0] === 'q' ? +d.n[1] : -1, b0 = V.back; V.back = (c) => { if (b0) b0(c); if (qok()) card(W, c, qS(), Q.t[Q.a], true); else { slot(c, qS(), i >= 0); Q.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); } }; if (i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Q.t[i]); }
}
function s1(V, d, dt, idle) {
  const b = b1(), h = thH(), done = S.fz >= 3; put(B1, b); B1.scale.setScalar(BS); put(TH, h); TH.scale.setScalar(1.3); TH.set(A.T); TH.k.visible = !!S.wt && !done; A.fl = damp(A.fl || 0, S.wt ? 1 : 0, 3, dt); if (Math.abs(A.fl - (S.wt ? 1 : 0)) > .01) live = .1;
  if (done) A.sp = Math.min(1, A.sp + dt * .9); const e = A.sp * A.sp * (3 - 2 * A.sp), to = .03 + S.fz * .035 + (A.ice ? .04 : 0); A.a = damp(A.a, to, 6, dt); if (Math.abs(A.a - to) > .001 || (done && A.sp < 1)) live = .15; B1.set(A.a + e * .26, e * .3); B1.fill(done ? 0 : 1.12 * A.fl * (A.ice ? 1.06 : 1), A.ice, A.ice ? .008 : 0);
  carry(D1, d && d.n === 'd1', d, d1H(), dt, 1.4); D1.ring.visible = idle && !S.wt; if (!S.wt && !(d && d.n === 'd1')) tag('d1', d1H().x, 0, d1H().z + .4, 'name', '빗물', 4);
  tag('th', h.x, 0, h.z + .3, 'pill', `${A.T > 0 ? '' : A.T < -.5 ? '영하 ' : ''}${Math.abs(Math.round(A.T))} ℃`, 6); tag('b1', b.x, 0, b.z + 1.1, 'name', done ? '갈라진 바위' : `화강암 바위${S.fz ? ` <small>· ${S.fz}번 얼고 녹음</small>` : ''}`, 4);
  if (!asked()) kit.note(S.fz ? '실제로는 겨울마다 얼고 녹기를 수없이 되풀이하며 조금씩 벌어져요' : '빈 곳을 끌면 돌려 볼 수 있어요');
}
function s2(V, d, dt, idle) {
  const b = b2(), l = lb(), hold = (d && d.n === 'd2' && LEN(d, lbP()) < lab.u * 1.7) || A.auto; put(B2, b); B2.scale.setScalar(BS); put(LB, l); LB.scale.setScalar(tall() ? .95 : 1.15);
  if (A.gr > 0 && !S.rt) { A.gr = Math.min(1, A.gr + dt / 4); live = .2; if (A.gr >= 1) { S.rt = 1; sound.chime(); hi(crP(b), '뿌리가 굵어지면서 틈이 벌어졌어요', 2600); talk(); push(); } } const g = A.gr * A.gr * (3 - 2 * A.gr); B2.set(.03 + g * .16, g * .05); B2.fill(0); TR.position.set(b.x, 1.36 * BS, b.z); TR.scale.setScalar(1.45); TR.grow(g);
  if (S.rt && S.cv < 1 && hold) { S.cv = Math.min(1, S.cv + dt / 4); live = .2; rain.forEach((m, i) => { const f = (lab.t * 1.3 * Math.min(3, TS) + i * .31) % 1; m.visible = true; m.position.set(l.x + Math.sin(i * 7) * .6, 3 - f * .85, l.z + Math.cos(i * 5) * .3); }); if (S.cv >= 1) { A.auto = false; if (d) kit.end_(true); sound.chime(); hi(lbP(), '땅속에 스며든 빗물(지하수)이 석회암을 녹여 동굴이 생겼어요', 2600); talk(); push(); } } const q = Math.round(S.cv * 40) / 40; if (q !== cd) { cd = q; LB.redraw((c, w, h) => cave(c, w, h, q)); live = .1; }
  carry(SD, d && d.n === 'sd', d, sdH(), dt, 2); carry(D2, d && d.n === 'd2', d, d2H(), dt, 2.3); SD.ring.visible = idle; D2.ring.visible = idle; if (SD.visible && !(d && d.n === 'sd')) tag('sd', sdH().x, 0, sdH().z + .38, 'name', '씨앗', 4); if (D2.visible && !(d && d.n === 'd2')) tag('d2', d2H().x, 0, d2H().z + .38, 'name', '이산화 탄소가 녹은 빗물', 4);
  tag('b2', b.x, 0, b.z + 1.1, 'name', '화강암 바위', 4); tag('lb', l.x, 0, l.z + .8, 'name', S.cv >= 1 ? '석회 동굴' : '석회암 땅', 4); if (A.gr > 0 && !S.rt) kit.label('yr', crP(b).x + lab.u * 1.5, crP(b).y - lab.u * .8, 'pill', `${Math.max(1, Math.round(A.gr * 30))}년 뒤`); if (S.cv > 0 && S.cv < 1) kit.label('yr', lbP().x, lbP().y - lab.u * 1.4, 'pill', `약 ${Math.max(1, Math.round(S.cv * 10))}만 년 뒤`);
}
function s3(V, d, dt, idle) {
  const a = so(), b = sn(), u = S.tm, L = layers(u), k = Math.round(u * 160), t = TL(); put(SO, a); put(SN, b); PT.position.set(a.x, 2.6, a.z); if (k !== sd) { sd = k; SO.redraw((c, w, h) => section(c, w, h, L)); SO.top.color.set(L.A > 1.5 ? 0x5B4A30 : L.C > 3 ? 0xB79C78 : 0xBDB2A4); PT.grow(clamp(L.A / 22, 0, 1)); live = .15; }
  tag('so', a.x, 0, a.z + .65, 'name', '<b>풍화가 활발한 곳</b><br><small>비가 오고 생물이 살아요</small>', 2); tag('sn', b.x, 0, b.z + .65, 'name', '<b>풍화가 거의 없는 곳</b><br><small>물도 생물도 거의 없어요</small>', 2);
  const s = 2.6 / DEEP, lx = a.x + (tall() ? 1.35 : 1.98); let y = 0, py = -99; const lay = (n, wy, t) => { const p = at(lx, wy, .6); py = Math.max(p.y - 14, py + 46); kit.label('l' + n, p.x, py, 'pill', t); };   // 얇은 층의 이름표가 겹치지 않게
  ['A', 'B', 'C'].forEach((n) => { const m = y + L[n] / 2; y += L[n]; if (L[n] > 5) lay(n, 2.6 - m * s, `${n} <small>${FIRST(n).toLocaleString()}년</small>`); }); lay('D', (2.6 - y * s) / 2, 'D');
  if (!S.td) kit.note(tall() ? '' : '이름표의 숫자는 층이 처음 보인 때예요. 오른쪽 땅도 실제로는 아주 느리게 부서져요');
  const yr = Math.round(u * YEARS / 100) * 100, i = d && d.n[0] === 'o' ? +d.n[1] : -1; V.back = (c) => {
    c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(t.x + t.w, t.y); c.stroke(); c.strokeStyle = '#2C7A63'; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(t.x + t.w * u, t.y); c.stroke(); c.lineCap = 'butt'; const p = tP(u); c.fillStyle = '#F2B138'; c.beginPath(); c.arc(p.x, p.y, 21, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = INK; c.font = W.font(20, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('↔', p.x, p.y + 1);
    if (S.td && !(HS() && !S.or)) { c.font = W.font(17, 700); c.fillStyle = INK; c.fillText('처음 암석', oS(-.92).x, oS(0).y); for (let j = 0; j < 3; j++) { c.fillText('→', oS(j - .5).x, oS(0).y); if (j < S.or) card(W, c, oS(j), ORD[j] + '층', true); else slot(c, oS(j), i >= 0 && j === S.or); } OC.forEach((n, j) => { if (ORD.indexOf(n) >= S.or && j !== i) card(W, c, oH(j), n + '층'); }); }
  }; if (i >= 0) V.front = (c) => card(W, c, { ...oH(0), x: d.x, y: d.y }, OC[i] + '층');
  kit.label('yr', tall() ? clamp(tP(u).x, 80, W.W - 80) : tP(1).x + 96, tall() ? t.y + 26 : t.y - 18, 'pill', yr ? `${yr.toLocaleString()}년` : '처음');
}
function s4(V, d, dt) {
  const b = bg(), i = d && d.n[0] === 'c' ? +d.n[1] : -1; put(BG, b); PG.position.set(b.x, 3, b.z);
  LY.forEach((k) => tag('l' + k, b.x - 1.65, midY(k), .7, 'pill', k, -16)); V.back = (c) => { LY.forEach((k) => { const q = dS(k), p = at(b.x + 1.65, midY(k), .7); c.strokeStyle = 'rgba(32,49,42,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x - q.w / 2, q.y); c.stroke(); if (S.ds[k]) card(W, c, q, DS[k], true); else slot(c, q, i >= 0); }); if (!asked()) DO.forEach((k, j) => { if (!S.ds[k] && j !== i) card(W, c, dH(j), DS[k]); }); }; if (i >= 0) V.front = (c) => card(W, c, { ...dH(0), x: d.x, y: d.y }, DS[DO[i]]);
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, DO, OC, pos: { d1: () => P0(d1H()), cr1: () => crP(b1()), cr2: () => crP(b2()), tk, sd: () => P0(sdH(), .2), d2: () => P0(d2H()), lbP, tP, oH, oS, qH, qS, dH, dS } };   // 자동 점검용
