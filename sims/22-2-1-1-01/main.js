// 용해도 — ① 녹였다가 식히기 ② 용해도 곡선 ③ 기체의 용해도 ④ 물고기와 탄산음료 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Bench, THREE, Grains, GEO, mat, glassMat, lathe, rbox, rod, steelMat, blob, makeTube } from '../../lib/bench3d.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

/** 탄산음료 병 */
function cola3() { const g = new THREE.Group(), p = [[0, 0], [.2, 0], [.23, .05], [.23, .62], [.2, .8], [.09, 1.02], [.085, 1.2]], sh = (k, o) => new THREE.Mesh(lathe(p.map(([r, y]) => [r * k, y])), o); const li = sh(.93, new THREE.MeshStandardMaterial({ color: 0xBFE0A8, transparent: true, opacity: .75, roughness: .2 })); li.scale.y = .8; li.renderOrder = 4; const gl = sh(1, glassMat({ min: .1, color: 0xE4F6DC })); gl.renderOrder = 8; const lb = new THREE.Mesh(new THREE.CylinderGeometry(.236, .236, .26, 40, 1, true), mat(0xFFFFFF)); lb.position.y = .4; const st = new THREE.Mesh(new THREE.CylinderGeometry(.238, .238, .09, 40, 1, true), mat(0x1F6F5C)); st.position.y = .4; const cp = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .1, 24), mat(0xC2412D)); cp.position.y = 1.23; [li, gl, lb, st, cp].forEach((m) => { m.castShadow = true; g.add(m); }); g.cap = cp; return g; }
const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv), B = new Bench(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked });
Object.assign(ART, {
  lr: svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  ud: svg(60, 60, '<path d="M30 12v36M18 22l12-12 12 12M18 38l12 12 12-12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  cus: Bench.thumb(() => { const g = new THREE.Group(); [0, 1, 2].forEach((i) => { const t = makeTube(.2, 1.3, .32 + i * .1, 0x2F7FC4, .8); t.position.x = (i - 1) * .52; g.add(t); }); [.12, .95].forEach((y) => { const b = rbox(1.75, .08, .5, .06, mat(0xC08A4E)); b.position.y = y - .1; g.add(b); }); return g; }, { pitch: .2 }),
  soda: Bench.thumb(() => { const g = new THREE.Group(), t = makeTube(.24, 1.45, .95, 0xCBE6B8, .75); g.add(t); for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.03 + i % 3 * .012, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); b.position.set(Math.sin(i * 2.4) * .13, .16 + i * .066, .2); b.renderOrder = 12; g.add(b); } g.rotation.z = -.18; return g; }, { pitch: .2 }),
  cola: Bench.thumb(() => cola3(), { pitch: .2 }),
  valve: svg(60, 60, '<path d="M30 8v44M8 30h44" stroke="#54655D" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="30" r="17" fill="#C2412D"/><circle cx="30" cy="30" r="7" fill="#fff"/>'),
});
/* 용해도 g/물 100 g (0~100 ℃, 10 ℃ 간격, 그 사이는 직선으로 이음) */
const SOL = [['질산 칼륨', '#C2412D', [13.3, 20.9, 31.6, 45.8, 63.9, 85.5, 110, 138, 169, 202, 246]], ['질산 나트륨', '#1C6AA3', [73, 80, 87.3, 95.3, 104.1, 113.7, 123.7, 135.3, 148.1, 161.8, 177]], ['황산 구리(Ⅱ)', '#1F7A5C', [14.2, 16.8, 20, 23.9, 28.5, 34.1, 40.3, 47.7, 55.3, 63.9, 73.6]], ['염화 나트륨', '#A9641A', [35.7, 35.7, 35.9, 36.1, 36.4, 36.7, 37, 37.5, 37.9, 38.5, 39]]];
const sol = (i, T) => { const a = SOL[i][2], n = Math.min(9, Math.floor(T / 10)); return a[n] + (a[n + 1] - a[n]) * (T / 10 - n); }, star = (i, s) => { const a = SOL[i][2], n = a.findIndex((v) => v >= s); return n < 1 ? 0 : (n - 1 + (s - a[n - 1]) / (a[n] - a[n - 1])) * 10; };
const M3 = [3, 5, 7], SUBS = [0, 2], TS = SUBS.map((i) => M3.map((m) => star(i, m * 10)));   // 물 10 g에 3·5·7 g → 고체가 생기기 시작하는 온도
const WHY = ['온도가 높고 압력이 낮을 때', '온도가 낮고 압력이 높을 때', '온도가 높고 압력이 높을 때'], WHYA = 1, SPOT = [[25, 1], [62, 0], [86, 2], [14, 3]];

const fresh = () => ({ g: 'g1', T: 10, K: 10, sub: 0, mel: [0, 0], cry: [[0, 0, 0], [0, 0, 0]], px: 60, py: 40, max: false, sep: false, top: -1, soda: [0, 0], seen: false, P: 1, low: false, air: false, why: -1, F: 15, hot: false, ok: false, cola: -1 });
let S = fresh(), spoken = '', pull = 0, vx = 0, wt = 0, press = 1, ct = 0, fy = .7, near_ = '';
const wrong = () => sound.softLow(), done1 = (n) => S.cry[n].every(Boolean), part2 = () => (!S.max ? 0 : !S.sep ? 1 : 2), part3 = () => (!S.seen ? 0 : 1);

/* ───────── 자리 ───────── */
const tall = () => W.tall, LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const gbox = () => (tall() ? { x: 34, y: W.ty + 196 * W.k, w: W.W - 68, h: W.H - W.ty - 196 * W.k - 44 } : { x: W.W * .5, y: W.top + 14, w: W.W * .5 - 34, h: W.H - W.top - 64 });
const gr1 = () => ({ ...gbox(), tMax: 100, lo: 0, hi: 8, xStep: 20, yStep: 2, xName: '온도(℃)', yName: '녹인 질량(g/물 10 g)', series: [] }), gr2 = () => ({ ...gr1(), hi: 160, yStep: 20, yName: '용해도(g/물 100 g)' });
const rig = () => { const k = W.k; return { x: W.W * (tall() ? .5 : .245), y: W.ty - 40 * k, bw: 320 * k, bh: (tall() ? 176 : 250) * k }; };
const sl = () => { const k = W.k, f = S.g === 'g4'; return { x0: W.W * (tall() ? .16 : f ? .16 : .06), x1: W.W * (tall() ? .84 : f ? .54 : .43), y: tall() ? (f ? W.ty + (W.H - W.ty) * .38 : W.ty + 118 * k) : W.H - 84 * k, lo: f ? 10 : 0, hi: f ? 30 : 100 }; };
const slX = (T) => { const s = sl(); return s.x0 + (s.x1 - s.x0) * (T - s.lo) / (s.hi - s.lo); }, kn = () => ({ x: slX(S.g === 'g4' ? S.F : S.K), y: sl().y }), rack = () => ({ x: W.W * (tall() ? .84 : .43), y: W.ty - 118 * W.k });
const pt = () => { const q = W.graphXY(gr2()); return { x: q.X(S.px), y: q.Y(S.py) }; }, at2 = (T, g) => { const q = W.graphXY(gr2()); return { x: q.X(T), y: q.Y(g) }; }, spot = (n) => at2(SPOT[n][0], sol(SPOT[n][1], SPOT[n][0]));
const tag = () => ({ x: W.W * (tall() ? .5 : .245), y: tall() ? W.ty + 112 * W.k : W.H - 92 * W.k, w: 350, h: 56 });
const bath = (i) => { const k = W.k; return { x: W.W * (tall() ? [.27, .73] : [.2, .5])[i], y: W.ty + 26 * k, w: 270 * k, h: 230 * k }; }, sodaH = (i) => { const k = W.k; return tall() ? { x: W.W * [.38, .62][i], y: W.ty + (W.H - W.ty) * .4 } : { x: W.W * [.72, .84][i], y: W.top + 230 * k }; };
const jar = () => { const k = W.k; return { x: W.W * (tall() ? .42 : .27), y: W.ty + 26 * k, w: 280 * k, h: 300 * k }; }, STR = () => 92 * W.k, hand = () => { const j = jar(); return { x: j.x + j.w / 2 + 112 * W.k, y: j.y - 206 * W.k - pull }; }, val = () => { const j = jar(); return { x: j.x + j.w / 2 + 40 * W.k + vx, y: j.y - 34 * W.k }; };
const qBox = (i) => { const k = W.k, w = Math.min(410, W.W * .56), h = 54; return tall() ? { x: W.W / 2, y: W.ty + 240 * k + i * 66, w, h } : { x: W.W * .76, y: W.top + 200 * k + i * 70, w, h }; }, qSlot = () => { const q = qBox(0); return { ...q, y: q.y - 82 }; };
const tank = () => { const k = W.k, w = Math.min(560 * k, W.W * .78), h = (W.ty - W.top) * .74; return { x: W.W * (tall() ? .46 : .35), y: W.ty + 24 * k, w, h }; };
const place = (i) => { const k = W.k, y = W.ty + 30 * k; return { x: W.W * (tall() ? [.27, .73] : [.24, .56])[i], y, w: 250 * k, h: Math.min(340 * k, (W.ty - W.top) * .86) }; }, colaH = () => (tall() ? { x: W.W / 2, y: W.ty + (W.H - W.ty) * .42 } : { x: W.W * .83, y: W.top + 260 * W.k }), inP = (i) => { const p = place(i); return { x: p.x, y: p.y - p.h * .32 }; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (at, text) => ({ target: '#scene', point: kit.at(at), action: 'look', text }), to = (p, x, y) => () => ({ x: p().x + x * W.W, y: p().y + y * W.k });
const MISSIONS = [
  { id: 'melt', tab: 'g1', label: '모두녹임', text: '온도 손잡이를 오른쪽으로 끌어, 세 시험관의 질산 칼륨을 모두 녹여 보세요', ok: () => !!S.mel[0], hint: () => H(kn, to(kn, .15, 0), '손잡이를 오른쪽으로 끌며, 바닥에 남은 고체가 모두 사라지는지 봐요') },
  { id: 'cool', tab: 'g1', label: '식히기', text: '이번에는 천천히 식혀 보세요. 시험관마다 몇 도에서 고체가 다시 생기나요?', ok: () => done1(0), hint: () => H(kn, to(kn, -.12, 0), '손잡이를 왼쪽으로 천천히 끌며, 시험관 바닥을 살펴봐요') },
  { id: 'repeat', tab: 'g1', label: '황산구리', text: '황산 구리(Ⅱ)로 바꾸어, 모두 녹였다가 다시 식혀 보세요', ok: () => done1(1), hint: () => (!S.sub ? H(rack, rig, '파란 시험관을 비커로 끌어 바꿔 넣어요') : S.mel[1] ? H(kn, to(kn, -.12, 0), '이제 손잡이를 왼쪽으로 끌어 식혀요') : H(kn, to(kn, .12, 0), '손잡이를 오른쪽으로 끌어 모두 녹여요')) },
  { id: 'max', tab: 'g2', label: '최대로녹임', text: '60 ℃ 물 100 g에 질산 칼륨은 최대 몇 g 녹을까요? 점을 위로 끌어 찾아보세요', ok: () => S.max, hint: () => H(pt, to(pt, 0, -70), '점을 위로 끌며, 비커 바닥에 고체가 남기 시작하는 곳을 찾아요') },
  { id: 'sep', tab: 'g2', label: '고체얻기', text: '점을 왼쪽으로 끌어 20 ℃까지 식혀 보세요. 녹아 있던 물질은 어떻게 되나요?', ok: () => S.sep, hint: () => H(pt, to(pt, -.08, 0), '점을 왼쪽으로 끌며 비커 바닥을 살펴봐요') },
  { id: 'curve', tab: 'g2', label: '곡선비교', text: '온도에 따라 용해도가 가장 많이 달라지는 물질은? 카드를 그 곡선에 놓아 보세요', ok: () => S.top === 1, hint: () => look(() => at2(20, 140), '곡선마다 왼쪽 끝과 오른쪽 끝의 높이가 얼마나 다른지 견주어 봐요') },
  { id: 'gasT', tab: 'g3', label: '온도와기포', text: '탄산음료를 뜨거운 물과 얼음물에 하나씩 넣고 기포를 견주어 보세요', ok: () => S.seen, hint: () => { const i = S.soda[0] ? 1 : 0; return S.soda.every(Boolean) ? look(() => ({ x: (bath(0).x + bath(1).x) / 2, y: bath(0).y - 120 * W.k }), '두 시험관의 기포를 견주어 봐요') : H(() => sodaH(i), () => ({ x: bath(i).x, y: bath(i).y - 110 * W.k }), '탄산음료 시험관을 비커에 넣어요'); } },
  { id: 'pump', tab: 'g3', label: '공기빼기', text: '펌프 손잡이를 여러 번 당겨 공기를 빼 보세요. 기포는 어떻게 되나요?', ok: () => S.low, hint: () => H(hand, to(hand, 0, -80), '노란 손잡이를 위로 당겨요. 여러 번 해요') },
  { id: 'air', tab: 'g3', label: '공기넣기', text: '밸브를 오른쪽으로 끌어 공기를 다시 넣어 보세요', ok: () => S.air, hint: () => H(val, to(val, .08, 0), '노란 밸브를 오른쪽으로 끌어 열어요') },
  { id: 'why', tab: 'g3', label: '녹는조건', text: '기체가 물에 가장 많이 녹아 있으려면 어떤 조건이어야 할까요?', ok: () => S.why === WHYA, hint: () => look(qSlot, '기포가 적게 생긴 때를 떠올려요. 알맞은 카드를 이 빈칸에 놓아요') },
  { id: 'fish', tab: 'g4', label: '물고기', text: '수온을 27 ℃ 넘게 올려 보세요. 물고기가 어디로 가나요?', ok: () => S.hot, hint: () => H(kn, to(kn, .12, 0), '손잡이를 오른쪽으로 끌며 물고기를 살펴봐요') },
  { id: 'fishok', tab: 'g4', label: '물고기돕기', text: '물고기가 숨쉬기 힘들어해요. 물에 산소가 더 많이 녹아 있도록 도와주세요', ok: () => S.ok, hint: () => look(() => ({ x: tank().x + tank().w / 2 + 56 * W.k, y: tank().y - tank().h * .5 }), '수온 손잡이를 움직이며 이 막대가 길어지는지 살펴봐요') },
  { id: 'cola', tab: 'g4', label: '탄산음료', text: '마시고 남은 탄산음료, 어디에 두면 톡 쏘는 맛이 오래갈까요?', ok: () => S.cola === 1, hint: () => H(colaH, () => ({ x: (inP(0).x + inP(1).x) / 2, y: inP(0).y }), '두 곳의 온도를 견주어 보고, 한 곳에 놓아요') },
];
const GROUPS = [{ id: 'g1', tab: '1 녹는 양', name: '녹는 양' }, { id: 'g2', tab: '2 용해도 곡선', name: '용해도 곡선' }, { id: 'g3', tab: '3 기체의 용해도', name: '기체의 용해도' }, { id: 'g4', tab: '4 생활 속으로', name: '생활 속으로' }];
const shell = new StageShell({
  unit: '22-2-1-1-01', title: '용해도', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ max60: S.max ? '110 g' : '', gas: S.why === WHYA ? '○' : '' }),
  snapshot: () => ({ sc: { ...S, T: S.K } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
const fmt = (n) => S.cry[n].map((c, i) => (c ? TS[n][i].toFixed(1) : '-')).join(' / ');
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, solute: SOL[SUBS[S.sub]][0], bathTemp: Math.round(S.K), crystalTempKNO3: fmt(0), crystalTempCuSO4: fmt(1), pointTemp: Math.round(S.px), pointMass: Math.round(S.py), mostChanged: S.top < 0 ? '' : SOL[SPOT[S.top][1]][0], sodaPlaced: S.soda.filter(Boolean).length, pressure: +S.P.toFixed(2), airIn: S.air, gasCondition: S.why < 0 ? '' : WHY[S.why], waterTemp: Math.round(S.F), cola: ['', '냉장고', '창가'][S.cola < 0 ? 0 : S.cola === 1 ? 1 : 2] });
  shell.check();
}
const KEYS = { g1: ['T', 'K', 'sub', 'mel', 'cry'], g2: ['px', 'py', 'max', 'sep', 'top'], g3: ['soda', 'seen', 'P', 'low', 'air', 'why'], g4: ['F', 'hot', 'ok', 'cola'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  const dk = S.g === 'g1' || S.g === 'g2' ? .46 : .6, dw = S.g === 'g1' || S.g === 'g2' ? .69 : .74; if (W.deskTall !== dk || W.deskWide !== dw) { W.deskTall = dk; W.deskWide = dw; W.size(); }
  spoken = ''; pull = vx = wt = ct = 0; press = S.P; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done1(1)) return say('g1', '같은 양의 물에 녹을 수 있는 양은 <b>물질의 종류</b>와 <b>온도</b>에 따라 달라요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.top === 1) return say('g2', '어떤 온도에서 <b>용매 100 g</b>에 최대로 녹는 용질의 질량(g)이 <b>용해도</b>예요. 물질마다 달라서 물질의 특성이에요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.why === WHYA) return say('g3', '기체는 고체와 달리 <b>온도가 낮을수록</b>, 그리고 <b>압력이 높을수록</b> 물에 많이 녹아요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.cola === 1) return say('g4', '물이 따뜻해지면 <b>기체의 용해도가 작아져서</b>, 녹아 있던 산소나 이산화 탄소가 빠져나가요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, y, t, ms); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null);
  if (S.g === 'g1') return done1(1) ? null : done1(0) && !S.sub ? it('rack', rack()) : it('kn', kn(), 54);
  if (S.g === 'g2') return part2() < 2 ? it('pt', pt(), 54) : S.top === 1 ? null : box('tag', tag());
  if (S.g === 'g3') { if (!part3()) { for (const i of [0, 1]) if (!S.soda[i]) { const r = it('s' + i, sodaH(i)); if (r) return r; } return null; } if (!S.low) return it('hand', hand(), 54); if (!S.air) return it('val', val(), 54); if (S.why !== WHYA) for (let i = 0; i < 3; i++) { const r = box('q' + i, qBox(i)); if (r) return r; } return null; }
  if (!S.ok) return it('kn', kn(), 54); return S.cola < 0 ? it('cola', colaH()) : null;
}
function move(d) {
  if (d.n === 'kn') { const s = sl(), v = clamp(s.lo + (d.x - s.x0) / (s.x1 - s.x0) * (s.hi - s.lo), s.lo, s.hi); if (S.g === 'g4') S.F = v; else S.K = v; }
  if (d.n === 'pt') { const q = W.graphXY(gr2()); if (part2() === 0) S.py = clamp(q.V(d.y), 5, 155); else S.px = clamp(q.T ? q.T(d.x) : (d.x - q.X(0)) / (q.X(100) - q.X(0)) * 100, 0, 60); }
  if (d.n === 'hand') pull = clamp(d.y0 - d.dy - d.y, 0, STR()); if (d.n === 'val') vx = clamp(d.x - (d.x0 - d.dx), 0, 90 * W.k);
}
function drop(d, cancel) {
  const n = d.n, k = W.k;
  if (n === 'hand') { const p = pull; pull = 0; if (!cancel && p > STR() * .6) stroke(); } if (n === 'val') { const v = vx; vx = 0; if (!cancel && v > 45 * k) airIn(); }
  if (cancel) return; shell.clearBubbles(); if (n === 'pt') setPt();
  if (n === 'rack' && LEN(d, { x: rig().x, y: rig().y - rig().bh / 2 }) < 210 * k) swap();
  if (n === 'tag') { let b = -1; [0, 1, 2, 3].forEach((i) => { if (LEN(d, spot(i)) < 74 * k && (b < 0 || LEN(d, spot(i)) < LEN(d, spot(b)))) b = i; }); if (b >= 0) setTop(b); }
  if (/^s\d/.test(n)) { const a = [0, 1].map((i) => LEN(d, { x: bath(i).x, y: bath(i).y - 110 * k })), i = a[0] < a[1] ? 0 : 1; if (a[i] < 170 * k) soda(i); }
  if (n[0] === 'q') { const q = qSlot(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 60) setWhy(+n[1]); }
  if (n === 'kn' && S.g === 'g4') setF(); if (n === 'cola') { const i = LEN(d, inP(0)) < LEN(d, inP(1)) ? 0 : 1; if (LEN(d, inP(i)) < 180 * k) cola(i); }
  talk(); push();
}
function swap() { S.sub = 1; S.K = S.T = 10; sound.soft(); }
function setPt() {
  if (part2() === 0) { if (Math.abs(S.py - 110) < 5) { S.py = 110; S.max = true; sound.chime(); } else { wrong(); hi(rig().x, Math.max(W.top + 60, rig().y - rig().bh - 128 * W.k), S.py < 110 ? '모두 녹았어요. 더 녹을 수 있을까요?' : '녹지 못하고 가라앉은 것이 있어요'); } }
  else if (S.px <= 23 && S.px >= 17) { S.px = 20; S.sep = true; sound.chime(); } else hi(rig().x, Math.max(W.top + 60, rig().y - rig().bh - 96 * W.k), S.px > 20 ? '20 ℃까지 더 식혀 봐요' : '너무 차가워요. 20 ℃에 맞춰요');
}
function setTop(i) { S.top = i; if (i === 1) sound.chime(); else { wrong(); hi(spot(i).x, spot(i).y - 60 * W.k, i === 3 ? '온도가 달라져도 거의 그대로예요' : '더 가파르게 달라지는 곡선이 있어요'); S.top = -1; } }
function soda(i) { if (S.soda[i]) return; S.soda[i] = 1; sound.soft(); }
function stroke() { S.P *= .75; sound.soft(); if (S.P <= .5) { S.low = true; sound.chime(); } }
function airIn() { S.P = 1; S.air = true; sound.chime(); }
function setWhy(i) { S.why = i; if (i === WHYA) sound.chime(); else { wrong(); const q = qSlot(); hi(tall() ? jar().x : q.x, tall() ? jar().y - jar().h * .7 : qBox(2).y + 60, i ? '뜨거운 물에서는 기포가 많이 빠져나갔어요' : '기포가 많이 생긴 때예요. 기체가 빠져나가요'); } }
function setF() { if (!S.hot && S.F >= 27) { S.hot = true; sound.chime(); } else if (S.hot && !S.ok && S.F <= 18) { S.ok = true; sound.chime(); } else if (S.hot && !S.ok && S.F < 26) hi(tank().x, tank().y - tank().h * .5, '조금 나아졌어요. 더 낮춰 볼까요?'); }
function cola(i) { S.cola = i ? 1 : 0; ct = 0; if (i) sound.chime(); else { wrong(); hi(inP(0).x, inP(0).y - 130 * W.k, '따뜻해져서 이산화 탄소가 많이 빠져나와요'); } }
function key() {
  if (S.g === 'g1') { if (done1(1) || Math.abs(S.T - S.K) > .5) return; if (done1(0) && !S.sub) swap(); else S.K = S.mel[S.sub] ? 15 : S.sub ? 100 : 60; }
  else if (S.g === 'g2') { if (part2() === 0) { S.py = 110; setPt(); } else if (part2() === 1) { S.px = 20; setPt(); } else if (S.top !== 1) { key.t = ((key.t ?? -1) + 1) % 4; setTop(key.t); } }
  else if (S.g === 'g3') { if (!part3()) { const i = S.soda.indexOf(0); if (i >= 0) soda(i); } else if (!S.low) stroke(); else if (!S.air) airIn(); else if (S.why !== WHYA) { key.w = ((key.w ?? -1) + 1) % 3; setWhy(key.w); } }
  else if (!S.hot) { S.F = 28; setF(); } else if (!S.ok) { S.F = 15; setF(); } else if (S.cola < 0) { key.c = !key.c; cola(key.c ? 0 : 1); }
  talk(); push();
}

/* ───────── 그림 ───────── */
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; B.begin(dt); kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; ({ g1, g2, g3, g4 })[S.g](V, dt, d, k); kit.end(); W.V = V; };
function track(c, k, ticks, col) { const s = sl(), g = c.createLinearGradient(s.x0, 0, s.x1, 0); g.addColorStop(0, '#7FB7D6'); g.addColorStop(1, col); c.strokeStyle = '#fff'; c.lineWidth = 20 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); c.strokeStyle = g; c.lineWidth = 11 * k; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1 + .1, s.y + .1); c.stroke(); c.fillStyle = INK; c.font = W.font(16); c.textAlign = 'center'; c.textBaseline = 'middle'; ticks.forEach((t) => c.fillText(t, slX(t), s.y + 48 * Math.max(.85, k))); }
function g1(V, dt, d, k) {
  const o = S.T, e = S.K - S.T; S.T += clamp(e, -26 * dt, 26 * dt); const n = S.sub, si = SUBS[n]; if (Math.floor(o / 5) !== Math.floor(S.T / 5)) sound.tick(S.T / 100);
  const left = M3.map((m) => Math.max(0, m - sol(si, S.T) / 10)); if (!S.mel[n] && left.every((v) => v < .001)) { S.mel[n] = 1; sound.chime(); push(); }
  if (S.mel[n]) M3.forEach((m, i) => { if (!S.cry[n][i] && S.T < TS[n][i]) { S.cry[n][i] = 1; sound.ding(); talk(); push(); } });
  const r = rig(), g = gr1(), q = W.graphXY(g), u = S.T / 100, full = [0, 1].map(done1);
  V.back = (c) => {
    B.plate(r.x, r.y, r.bw + 60 * k, e > .3 || S.T > 60); B.glass(r.x, r.y, r.bw, r.bh * .84, { lv: r.bh * .66, col: `rgba(${165 + 45 * u},${210 - 8 * u},${228 - 30 * u},.5)` }); if (S.T > 97) B.boil(6); if (S.T > 55) B.steam(clamp((S.T - 55) / 30, 0, 1));
    M3.forEach((m, i) => { const x = r.x + (i - 1) * 96 * k, w = 66 * k, y = r.y - 14 * k, dis = m - left[i]; B.glass(x, y, w, r.bh * .96, { q: 32 * k, lv: r.bh * .46, col: n ? `rgba(${70},${140},${205},${.7 + dis * .03})` : 'rgba(128,178,212,.72)', pile: { h: left[i] * 8.5 * k + (left[i] > .02 ? 7 * k : 0), col: n ? '#3F8FD4' : '#FFFFFF', dot: n ? '#1C5F9C' : '#DCE6EA' } }); });
    W.graph(g); [0, 1].forEach((s) => { const col = SOL[SUBS[s]][1], P = M3.map((m, i) => [q.X(TS[s][i]), q.Y(m), S.cry[s][i]]); if (full[s]) { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.stroke(); } P.forEach((p) => { if (p[2]) { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], 8 * k, 0, TAU); c.fill(); } }); });
    c.strokeStyle = 'rgba(194,65,45,.55)'; c.setLineDash([6, 6]); c.lineWidth = 2.5; c.beginPath(); c.moveTo(q.X(S.T), q.Y(0)); c.lineTo(q.X(S.T), q.Y(8)); c.stroke(); c.setLineDash([]); track(c, k, [0, 20, 40, 60, 80, 100], '#E2672E');
  };
  if (n) kit.label('dry', q.X(50), q.Y(tall() ? 1.5 : 1.2), 'name', '<small>온도 값은 물 없는 황산 구리(Ⅱ) 기준, 파란색은 구별하려고 칠한 색이에요</small>');
  M3.forEach((m, i) => { const x = r.x + (i - 1) * 96 * k; kit.label('m' + i, x, r.y - r.bh - 36 * k, 'name', `<b>${m} g</b>`); if (S.cry[n][i]) kit.label('c' + i, q.X(TS[n][i]) + (n && i === 2 ? -52 : 52), q.Y(m) - (n && i === 2 ? 44 : 14), 'name', `<small>${TS[n][i].toFixed(1)} ℃</small>`); });
  kit.label('T', tall() ? r.x - r.bw / 2 - 96 * k : Math.max(66, r.x - r.bw / 2 - 72 * k), tall() ? r.y - r.bh : r.y - r.bh * .62, 'pill', `${S.T.toFixed(1)} ℃`); kit.label('sub', tall() ? r.x - r.bw / 2 - 96 * k : r.x, tall() ? r.y - r.bh * .7 + 6 : r.y + 76 * k, 'name', `${SOL[si][0]} <small>물 10 g씩</small>`);
  if (full[0]) kit.label('n0', q.X(tall() ? 14 : 15), q.Y(5.6), 'name', `<span style="color:${SOL[0][1]}">질산 칼륨</span>`); if (full[1]) kit.label('n1', q.X(76), q.Y(3.4), 'name', `<span style="color:${SOL[2][1]}">황산 구리(Ⅱ)</span>`);
  if (!full[1]) { if (full[0] && !S.sub) { const h = kit.held('rack'); V.tools.push({ ...(h ? d : rack()), art: 'cus', held: h }); if (!h) kit.label('rk', rack().x, rack().y + W.tr + 8, 'name', '황산 구리(Ⅱ)'); if (h) V.rings.push({ x: r.x, y: r.y - r.bh / 2, r: 60 * k, hot: LEN(d, { x: r.x, y: r.y - r.bh / 2 }) < 210 * k }); } else V.tools.push({ ...kn(), r: 30, art: 'lr', held: kit.held('kn') }); }
}
function g2(V, dt, d, k) {
  const r = rig(), g = gr2(), q = W.graphXY(g), p = part2(), D = Math.min(S.py, sol(0, S.px)), rem = S.py - D, end = S.top === 1, bw = r.bw * .78;
  V.back = (c) => {
    B.glass(r.x, r.y + 46 * k, bw, r.bh * .9, { lv: r.bh * (.5 + D * .0008), col: 'rgba(170,212,228,.8)', pile: { h: rem * .62 * k + (rem > .5 ? 7 * k : 0), col: '#FFFFFF', dot: '#DCE6EA', n: 420, s: .04 } });
    W.graph(g); const z = W.graphXY(g); c.save(); c.beginPath(); c.rect(z.X(0), z.Y(160), z.X(100) - z.X(0), z.Y(0) - z.Y(160)); c.clip(); SOL.forEach((s, i) => { if (i && p < 2) return; c.strokeStyle = s[1]; c.lineWidth = i === 0 && end ? 7 : 4; c.beginPath(); for (let T = 0; T <= 100; T += 2) c[T ? 'lineTo' : 'moveTo'](z.X(T), z.Y(sol(i, T))); c.stroke(); }); c.restore();
    if (p < 2) { c.strokeStyle = SUB; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(z.X(S.px), z.Y(0)); c.lineTo(z.X(S.px), z.Y(S.py)); c.lineTo(z.X(0), z.Y(S.py)); c.stroke(); c.setLineDash([]); }
    if (p === 2 && !end && !HS() && !kit.held('tag')) card(W, c, tag(), '온도에 따라 가장 많이 달라져요');
  };
  const L = tall() ? r.x + bw / 2 + 110 * k : r.x, Y = tall() ? r.y - r.bh * .55 : r.y - r.bh * .9 - 28 * k; kit.label('T', L, Y, 'pill', `${Math.round(S.px)} ℃`); kit.label('in', tall() ? L : r.x, tall() ? Y + 52 : r.y + 62 * k, 'name', `질산 칼륨 <small>녹은 양</small> ${Math.round(D)} g`); if (rem > .5) kit.label('rem', tall() ? L : r.x, tall() ? Y + 92 : r.y + 62 * k + 44, 'name', `<small>가라앉은 양</small> ${Math.round(rem)} g`); if (p < 2) kit.label('amt', clamp(pt().x + (p ? 0 : 96), q.X(0) + 70, q.X(100) - 70), p ? pt().y - 78 : pt().y - 18, 'name', `<small>넣은 양</small> ${Math.round(S.py)} g`); if (tall()) kit.label('w', r.x - bw / 2 - 84 * k, Y, 'name', '물 100 g'); else kit.label('w', r.x + bw / 2 + 62 * k, r.y - 40 * k, 'name', '물 100 g');
  if (p < 2) { V.tools.push({ ...pt(), r: 28, art: p ? 'lr' : 'ud', held: kit.held('pt') }); kit.label('k', q.X(p ? 30 : 35), q.Y(p ? 78 : 88), 'name', `<span style="color:${SOL[0][1]}">질산 칼륨</span>`); }
  else { [[52, 58, 0], [15, 100, 1], [87, 75, 2], [92, 26, 3]].forEach((e) => kit.label('n' + e[2], q.X(e[0]), q.Y(e[1]) - 14, 'name', `<span style="color:${SOL[e[2]][1]}">${SOL[e[2]][0]}</span>`)); if (kit.held('tag')) { [0, 1, 2, 3].forEach((i) => { const s = spot(i); V.rings.push({ ...s, r: 28 * k, hot: LEN(d, s) < 74 * k && [0, 1, 2, 3].every((j) => LEN(d, s) <= LEN(d, spot(j))) }); }); V.front = (c) => card(W, c, { ...tag(), x: d.x, y: d.y }, '온도에 따라 가장 많이 달라져요'); } }
}
function g3(V, dt, d, k) {
  if (!part3()) {
    if (S.soda.every(Boolean)) { wt += dt; if (wt > 5) { S.seen = true; shell.clearBubbles(); sound.chime(); push(); } }
    V.back = (c) => [0, 1].forEach((i) => { const b = bath(i); B.glass(b.x, b.y, b.w, b.h, { lv: b.h * .7, col: i ? 'rgba(150,206,235,.75)' : 'rgba(240,190,165,.75)', ice: i ? 6 : 0 }); if (!i) B.steam(.9); if (S.soda[i]) B.glass(b.x, b.y - 20 * k, 74 * k, 250 * k, { q: 36 * k, lv: 150 * k, col: 'rgba(158,206,132,.95)', fizz: i ? .06 : 1 }); });
    [0, 1].forEach((i) => { const b = bath(i); kit.label('b' + i, b.x, b.y + 16 * k, 'name', i ? '얼음물 <small>0 ℃</small>' : '뜨거운 물 <small>50 ℃</small>'); if (S.soda[i] && S.soda.every(Boolean)) kit.label('f' + i, b.x + 92 * k, b.y - b.h - 30 * k, 'pill', i ? '기포가 적어요' : '기포가 많아요'); if (!S.soda[i]) { const h = kit.held('s' + i), p = h ? d : sodaH(i); V.tools.push({ ...p, art: 'soda', held: h }); if (!h) kit.label('s' + i, p.x, p.y + W.tr + 8, 'name', '탄산음료'); else [0, 1].forEach((j) => { if (!S.soda[j]) { const b2 = bath(j), t = { x: b2.x, y: b2.y - 110 * k }; V.rings.push({ ...t, r: 44 * k, hot: LEN(d, t) < 170 * k }); } }); } });
    return kit.note('두 시험관에는 같은 탄산음료가 같은 양씩 들어 있어요.');
  }
  press += clamp(S.P - press, -dt * .6, dt * 1.2); const j = jar(), px = j.x + j.w / 2 + 112 * k, e = clamp((1 - press) * 1.6 + .02, 0, 1), y = j.y - 22 * k, qs = qSlot();
  V.back = (c) => {
    const u = B.u, q = B.desk(j.x, j.y - 20 * k), R = j.w / 2 / u, H = j.h * .93 / u, D = B.obj('dome' + R.toFixed(2) + H.toFixed(2), () => dome(R, H)); D.position.set(q.x, 0, q.z); D.air(press, W.t);
    B.glass(j.x, y, 120 * k, 170 * k, { z: q.z, y: .14, lv: 120 * k, col: 'rgba(158,206,132,.95)', fizz: e });
    const P = B.obj('pump', pump); P.position.set(B.pt(px, j.y, q.z).x, 0, q.z); P.set(pull / u); const X = P.position.x - q.x, L = B.obj('hose' + X.toFixed(1), () => { const e = rod(.05, X - R, mat(0x54655D)); e.rotation.z = Math.PI / 2; return e; }); L.position.set(q.x + (R + X) / 2, .2, q.z); if (S.low && !S.air) { const v = B.obj('valve', () => { const g = new THREE.Group(), w = new THREE.Mesh(new THREE.TorusGeometry(.1, .03, 10, 30), mat(0xC2412D)), n = rod(.03, .3); n.position.y = .15; w.position.y = .32; w.rotation.x = Math.PI / 2; g.add(w, n); return g; }); v.position.set(B.pt(val().x, val().y, q.z + .55).x, .0, q.z + .55); v.rotation.y = vx / 40; }
    if (S.air && !(HS() && S.why !== WHYA)) { if (S.why === WHYA) card(W, c, qs, WHY[WHYA], true); else { slot(c, qs, kit.held('q0') || kit.held('q1') || kit.held('q2')); WHY.forEach((t, i) => { if (!kit.held('q' + i)) card(W, c, qBox(i), t); }); } }
  };
  kit.label('P', j.x, j.y - j.h - 40 * k, 'pill', `압력 ${press.toFixed(2)}기압`); if (!(tall() && S.air)) kit.label('f', j.x, j.y + 14 * k, 'name', e < .1 ? '기포가 거의 없어요' : e < .5 ? '기포가 생겨요' : '기포가 많아요');
  if (!S.low) { V.tools.push({ ...hand(), r: 30, art: 'ud', held: kit.held('hand') }); kit.label('h', px + 84 * k, j.y - 90 * k, 'name', '펌프'); } else if (!S.air) { V.tools.push({ ...val(), r: 30, art: 'valve', held: kit.held('val') }); kit.label('h', px + 6 * k, j.y + 14 * k, 'name', '밸브를 열면 공기가 들어가요'); }
  if (S.air && !(HS() && S.why !== WHYA)) kit.label('q', qs.x, qs.y - 72, 'name', '기체가 물에 가장 많이 녹는 조건'); const qi = d && d.n[0] === 'q' ? +d.n[1] : -1; if (qi >= 0) V.front = (c) => card(W, c, { ...qBox(qi), x: d.x, y: d.y }, WHY[qi]);
  kit.note('파란 점은 용기 속 공기를 나타내요. 온도는 20 ℃로 일정해요.');
}
/* ───────── 3D: 유리 덮개, 펌프, 물고기, 어항, 냉장고, 창가 ───────── */
function dome(R, H) {
  const g = new THREE.Group(), p = [[R, .1], [R, H - R * .75]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; p.push([Math.cos(a) * R, H - R * .75 + Math.sin(a) * R * .75]); } for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(lathe(p), glassMat({ side: s, min: .05, edge: .8 })); m.renderOrder = s === THREE.BackSide ? 2 : 11; g.add(m); }
  const b = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.12, R * 1.15, .1, 60), mat(0x43514B, { roughness: .4, metalness: .3 })); b.position.y = .05; b.receiveShadow = b.castShadow = true; const kn = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 14), glassMat({ min: .3 })); kn.position.y = H + .05; kn.renderOrder = 11; const bl = blob(R * 1.6); g.add(b, kn, bl);
  const A = new Grains(new THREE.SphereGeometry(1, 10, 8), 46, ['#1C6AA3'], { mat: { flatShading: false } }); g.add(A); g.air = (pr, t) => { const n = Math.round(46 * pr); for (let i = 0; i < 46; i++) { const u = A.u[i], a = (i % 2) * Math.PI + (u[0] - .5) * 1.5 + Math.sin(t * .5 + i) * .15, r = R * (.62 + .28 * u[1]), y = i % 3 ? .2 + u[2] * (H - R * .75 - .2) : H * .8 + (u[2] - .5) * R * .5, q = i % 3 ? r : R * .5 * u[1]; A.at(i, Math.cos(a) * q, y + Math.cos(t * 1.3 + i) * .04, Math.sin(a) * q, i < n ? .026 : 0); } A.flush(); }; return g;
}
function pump() { const g = new THREE.Group(), b = rbox(.7, .08, .6, .1, mat(0x43514B)), c = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .95, 36), mat(0xB9C4C0, { metalness: .7, roughness: .3 })), t = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .08, 36), mat(0x54655D)), r = rod(.03, 1), h = rod(.05, .5, mat(0x2F3B36)); c.position.y = .54; t.position.y = 1.02; h.rotation.z = Math.PI / 2; c.castShadow = true; g.add(b, c, t, r, h, blob(.6)); g.set = (p) => { r.scale.y = .4 + p; r.position.y = 1 + (.4 + p) / 2; h.position.y = 1.4 + p; }; g.set(0); return g; }
function fish3(col) {
  const g = new THREE.Group(), q = new THREE.Group(), m = mat(col, { roughness: .35 }), e = (geo, mt, x, y, z) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = true; q.add(o); return o; }, bl = mat(0xFFF3E2, { roughness: .4 }); g.add(q); e(new THREE.SphereGeometry(.26, 32, 20), m, 0, 0, 0).scale.set(1, .6, .42); e(new THREE.SphereGeometry(.22, 24, 16), bl, .02, -.035, 0).scale.set(.95, .52, .4);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(-.12, .05, -.24, .17); sh.quadraticCurveTo(-.17, 0, -.24, -.17); sh.quadraticCurveTo(-.12, -.05, 0, 0); const ta = e(new THREE.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: false }), m, -.21, 0, -.01), d = new THREE.Shape(); d.moveTo(-.12, 0); d.quadraticCurveTo(-.03, .13, .1, 0); e(new THREE.ExtrudeGeometry(d, { depth: .02, bevelEnabled: false }), m, 0, .13, -.01); for (const k of [-1, 1]) { e(new THREE.SphereGeometry(.036, 16, 12), mat(0xffffff), .165, .035, k * .068); e(new THREE.SphereGeometry(.021, 12, 8), mat(0x16211C), .183, .037, k * .09); const f = e(new THREE.SphereGeometry(.07, 12, 8), m, .03, -.05, k * .1); f.scale.set(1, .55, .2); f.rotation.y = -k * .5; } const mo = e(new THREE.TorusGeometry(.022, .009, 8, 16), mat(0x7A3A2A), .258, .0, 0); mo.rotation.y = Math.PI / 2;
  g.rotation.y = 0; g.swim = (t, gulp, dir, dt) => { ta.rotation.y = Math.sin(t * 7) * .45; g.rotation.y += ((dir > 0 ? 0 : Math.PI) - g.rotation.y) * Math.min(1, dt * 4); q.rotation.z += ((gulp ? .5 : Math.sin(t * 2) * .05) - q.rotation.z) * Math.min(1, dt * 5); mo.scale.setScalar(gulp ? 1.3 + Math.sin(t * 6) * .6 : .8); }; return g;
}
function tank3(w, h, d) {
  const g = new THREE.Group(), box = (a, b, c, m, x, y, z, ro) => { const e = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); e.position.set(x, y, z); if (ro) e.renderOrder = ro; g.add(e); return e; }, ed = mat(0xBFD6D8, { roughness: .1, transparent: true, opacity: .75 }), T = .03, gl = new THREE.MeshStandardMaterial({ color: 0xDFF1F3, transparent: true, opacity: .16, roughness: .05, depthWrite: false });
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(T, h, T, ed, x * w / 2, h / 2, z * d / 2, 9); for (const y of [0, h]) for (const z of [-1, 1]) box(w + T, T, T, ed, 0, y, z * d / 2, 9); for (const y of [0, h]) for (const x of [-1, 1]) box(T, T, d, ed, x * w / 2, y, 0, 9); box(w, h, .01, gl, 0, h / 2, d / 2, 9); box(.01, h, d, gl, -w / 2, h / 2, 0, 9); box(.01, h, d, gl, w / 2, h / 2, 0, 9);
  const wm = new THREE.MeshStandardMaterial({ color: 0x8CCDE2, transparent: true, opacity: .34, roughness: .08, depthWrite: false }), sm = wm.clone(); sm.opacity = .55; const lv = h * .8; box(w - .04, lv, d - .04, wm, 0, lv / 2 + .02, 0, 6); const sf = box(w - .04, .012, d - .04, sm, 0, lv + .02, 0, 7); void sf; g.water = [wm, sm]; g.lv = lv + .02;
  const sand = box(w - .05, .16, d - .05, mat(0xDCC08C, { roughness: 1 }), 0, .1, 0); sand.receiveShadow = true; const gr = new Grains(GEO.sand, 260, ['#D9BE8E', '#C9A56C', '#EAD7AE', '#A98D62'], { seed: 3 }); for (let i = 0; i < 260; i++) gr.at(i, (gr.u[i][0] - .5) * (w - .12), .18, (gr.u[i][1] - .5) * (d - .12), .028); gr.flush(); g.add(gr);
  g.pl = [-.42, -.36, -.3, .33, .39, .45].map((a, i) => { const p = new THREE.Group(), n = 6, H = lv * (.4 + (i % 3) * .14); for (let j = 0; j < n; j++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), mat(i % 2 ? 0x3F8A54 : 0x5DA35F, { roughness: .7 })); l.scale.set(.6, H / n / .07, .35); l.position.set((j % 2 ? 1 : -1) * .02, H * (j + .5) / n, 0); l.rotation.z = (j % 2 ? -1 : 1) * .25; p.add(l); } p.position.set(a * w, .17, (i % 3 - 1) * d * .26); g.add(p); return p; }); g.add(blob(w * .62)); return g;
}
function fridge(w, h) {
  const g = new THREE.Group(), d = .9, t = .1, sh = mat(0xEEF4F3, { roughness: .35 }), inn = mat(0xFAFDFE, { roughness: .5, emissive: 0xDDEFF5, emissiveIntensity: .35 }), b = (a, c, e, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, c, e), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, foot = .1; b(w, h, .06, inn, 0, h / 2, -d / 2); for (const x of [-1, 1]) b(t, h, d, sh, x * (w - t) / 2, h / 2, 0); b(w, t, d, sh, 0, h - t / 2, 0); b(w, t + foot, d, sh, 0, (t + foot) / 2, 0); b(w - t * 2, .03, d * .84, mat(0xBFD6DE, { transparent: true, opacity: .8 }), 0, h * .62, -.04);
  const or = new THREE.Mesh(new THREE.SphereGeometry(.13, 24, 16), mat(0xE58B54)); or.position.set(-w * .24, h * .62 + .145, 0); const bx = rbox(.42, .3, .3, .05, mat(0x7FB069)); bx.position.set(w * .16, h * .62 + .02, 0); g.add(or, bx); const dr = b(.08, h * .98, w * .56, sh, w / 2 + .02, h / 2, d / 2 + w * .26); dr.rotation.y = .4; dr.position.x += w * .11; g.add(blob(w * .8)); g.sy = t + foot; return g;
}
function sunny(w, h) {
  const g = new THREE.Group(), f = mat(0xFFFFFF, { roughness: .5 }), b = (a, c, e, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, c, e), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, y0 = .3; const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'), l = q.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#8FCBEA'); l.addColorStop(1, '#DDF1F6'); q.fillStyle = l; q.fillRect(0, 0, 256, 256); const s = q.createRadialGradient(70, 66, 6, 70, 66, 90); s.addColorStop(0, '#FFFBE0'); s.addColorStop(.24, '#FFE27A'); s.addColorStop(.34, 'rgba(255,226,122,.45)'); s.addColorStop(1, 'rgba(255,240,180,0)'); q.fillStyle = s; q.fillRect(0, 0, 256, 256); q.fillStyle = '#8FBF82'; q.beginPath(); q.moveTo(0, 220); q.quadraticCurveTo(120, 176, 256, 214); q.lineTo(256, 256); q.lineTo(0, 256); q.fill(); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const sk = new THREE.Mesh(new THREE.PlaneGeometry(w, h - y0), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); sk.position.set(0, (h + y0) / 2, -.3); g.add(sk); for (const x of [-1, 0, 1]) b(x ? .1 : .06, h - y0, .1, f, x * w / 2, (h + y0) / 2, -.26); for (const y of [y0, h]) b(w + .1, .1, .1, f, 0, y, -.26); b(w + .24, .08, .8, mat(0xC89B63, { roughness: .6 }), 0, y0 - .02, .06); b(w + .06, y0 - .06, .5, mat(0xE8E0D2), 0, (y0 - .06) / 2, -.06); const pa = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, .5), new THREE.MeshBasicMaterial({ color: 0xFFE9A0, transparent: true, opacity: .55, depthWrite: false })); pa.rotation.x = -Math.PI / 2; pa.position.set(0, y0 + .026, .14); pa.renderOrder = 1; g.add(pa, blob(w * .7)); g.sy = y0 + .02; return g;
}
const FISH = [['#E2672E', -.24, 0, .3], ['#D8483B', .06, .16, -.25], ['#EFA94A', .26, .04, .05]];
const O2 = [11.3, 10.1, 9.1, 8.3, 7.6], o2 = (T) => { const n = clamp(Math.floor((T - 10) / 5), 0, 3); return O2[n] + (O2[n + 1] - O2[n]) * ((T - 10) / 5 - n); };   // 녹을 수 있는 산소 mg/L (1기압, 10~30 ℃)
function g4(V, dt, d, k) {
  if (!S.ok || (S.cola < 0 && ct < 0)) {
    const t = tank(), lv = t.h * .8, u = clamp((S.F - 20) / 7, 0, 1); fy += (.62 - u * .55 - fy) * Math.min(1, dt * 2.2); const gulp = u > .85, bar = { x: t.x + t.w / 2 + 56 * k, y: t.y - 10 * k, h: t.h * .8 }, f = o2(S.F) / 12;
    V.back = (c) => {
      const U = B.u, dp = 1.1, q = B.desk(t.x, t.y - dp / 2 * .238 * U), w = t.w / U, h = t.h / U, T = B.obj(`tank${w.toFixed(2)}${h.toFixed(2)}`, () => tank3(w, h, dp)); T.position.set(q.x, 0, q.z); T.water.forEach((m) => m.color.set(0x7FCBE8).lerp(new THREE.Color(0xA9D3E4), clamp((S.F - 10) / 20, 0, 1))); T.pl.forEach((p, i) => { p.rotation.z = Math.sin(W.t + i) * .07; });
      FISH.forEach((f, i) => { const g = B.obj('fish' + i, () => fish3(f[0])), top = T.lv - .13, y = top - (fy - .07) * (T.lv - .4) * .95 - f[2] * T.lv * (1 - u); g.position.set(q.x + (f[1] + Math.sin(W.t * .5 + i * 2) * .06) * w, Math.max(.36, y), q.z + f[3]); g.swim(W.t + i * 1.7, gulp, Math.cos(W.t * .5 + i * 2), dt); });
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(bar.x - 17 * k, bar.y - bar.h, 34 * k, bar.h, 17 * k); c.fill(); c.fillStyle = MAIN; c.beginPath(); c.roundRect(bar.x - 12 * k, bar.y - 5 * k - (bar.h - 10 * k) * f, 24 * k, (bar.h - 10 * k) * f, 12 * k); c.fill(); track(c, k, [10, 15, 20, 25, 30], '#E2672E');
    };
    kit.label('T', t.x, t.y - t.h - 30 * k, 'pill', `수온 ${Math.round(S.F)} ℃`); kit.label('o', Math.min(bar.x, W.W - 78), bar.y - bar.h - 54, 'name', '<small>녹을 수 있는</small><br>산소의 양'); V.tools.push({ ...kn(), r: 30, art: 'lr', held: kit.held('kn') }); return;
  }
  if (S.cola === 0) { ct += dt; if (ct > 2.6) { S.cola = -1; ct = 0; shell.clearBubbles(); push(); } }
  V.back = (c) => {
    [0, 1].forEach((i) => { const p = place(i), U = B.u, w = p.w / U, h = p.h / U * (i ? 1 : .94), g = B.obj(`pl${i}${w.toFixed(2)}${h.toFixed(2)}`, () => (i ? fridge : sunny)(w, h)), q = B.desk(p.x, p.y - 58 * k); g.position.set(q.x, 0, q.z); if (S.cola === i) { const b = B.obj('cola', cola3); b.position.set(q.x, g.sy, q.z + .12); b.cap.visible = !!i; if (!i) { const f = B.fizz({ r: .19, lv: .85, position: b.position }, 1, 1.6); f.renderOrder = 9; } } });
  };
  [0, 1].forEach((i) => { const p = place(i); kit.label('p' + i, p.x, p.y + 14 * k, 'name', i ? '냉장고 <small>4 ℃</small>' : '햇볕 드는 창가 <small>35 ℃</small>'); });
  if (S.cola < 0) { const h = kit.held('cola'); V.tools.push({ ...(h ? d : colaH()), art: 'cola', held: h }); if (!h) kit.label('c', colaH().x, colaH().y + W.tr + 8, 'name', '탄산음료'); else [0, 1].forEach((i) => V.rings.push({ ...inP(i), r: 44 * k, hot: LEN(d, inP(i)) < 180 * k })); }
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, busy: () => S.g === 'g1' && Math.abs(S.T - S.K) > .5 || S.g === 'g3' && S.soda.every(Boolean) && !S.seen || S.g === 'g4' && S.cola === 0, pos: { kn, slX, rack, rig, pt, at2, tag, spot, sodaH, bath, hand, val, STR, qBox, qSlot, colaH, inP, sl: (T) => ({ x: slX(T), y: sl().y }) } };   // 자동 점검용
