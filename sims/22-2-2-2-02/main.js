// 다양한 암석 — ① 마그마 식히기(화성암) ② 쌓아 누르기(퇴적암) ③ 열과 압력(변성암) ④ 돋보기로 분류하기 ⑤ 쓰임 (A안, 3D 실험대)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp, lerp } from '../../lib/utils.js';
import { World, INK } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, Grains, Steam, THREE } from '../../lib/lab3d.js';
import { R, PAL, cells, grow, face, rock, ground, magma, heap, press, slab, tray } from './rocks.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const G = ['g1', 'g2', 'g3', 'g4', 'g5'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked });
const TS = +new URLSearchParams(location.search).get('ts') || 1;   // 자동 점검용 빠르기
const IG = ['ba', 'ry', 'ga', 'gr'], SE = ['co', 'sa', 'mu', 'li'], PA = ['gr', 'sa', 'li', 'mu'], ME = { gr: 'gn', sa: 'qu', li: 'ma', mu: 'sc' }, US = ['ba', 'gr', 'li', 'ma'], TY = ['ig', 'se', 'me'], TN = { ig: '화성암', se: '퇴적암', me: '변성암' };
const MADE = { dt: 'ba', dd: 'ga', lt: 'ry', ld: 'gr' }, SED = { co: '자갈', sa: '모래', mu: '진흙', li: '조개껍데기' }, FEEL = { ba: '어둡고 결정이 작아요', ry: '밝고 결정이 작아요', ga: '어둡고 결정이 커요', gr: '밝고 결정이 커요' };
const QZ = {
  g1: { t: ['빨리 식을수록 결정이 크다', '천천히 식을수록 결정이 크다', '식는 빠르기와 관계없다'], a: 1, w: ['돋보기에서 결정이 크게 자란 곳은 어디였나요?', '', '두 곳에서 자란 결정의 크기를 견주어 봐요'] },
  g2: { t: ['층리', '결정', '엽리'], a: 0, w: ['', '결정은 마그마가 식을 때 자라는 알갱이예요', '엽리는 눌려서 생긴 줄무늬예요. 이 줄무늬는 쌓여서 생겼어요'] },
  g3: { t: ['나란한 방향', '수직인 방향', '아무 방향'], a: 1, w: ['위에서 아래로 눌렀을 때 줄무늬는 어느 쪽으로 뻗었나요?', '', '편마암과 편암의 줄무늬 방향이 비슷했어요'] },
};
const USE = { ba: '맷돌', gr: '건물 바닥과 계단', li: '시멘트의 원료', ma: '조각 작품' }, UO = ['li', 'ma', 'ba', 'gr'], UW = { ba: '맷돌은 구멍이 많고 단단한 암석으로 만들어요. 어느 암석에 구멍이 많았나요?', gr: '바닥과 계단에는 단단하고 큰 결정이 보여 무늬가 고운 암석을 써요', li: '시멘트는 조개껍데기 같은 석회질이 쌓여 굳은 암석으로 만들어요', ma: '조각 작품에는 희고 무른 편이라 깎아 다듬기 좋은 암석을 써요' };
const pick2 = (l) => { const a = l.slice().sort(() => Math.random() - .5); return a.slice(0, 2); };
const deal = () => { const o = [...pick2(IG), ...pick2(SE), ...pick2(['sc', 'gn', 'ma', 'qu'])]; for (let i = 5; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return { o, c: o.slice().sort(() => Math.random() - .5) }; };
const fresh = () => ({ g: 'g1', ig: {}, q1: -1, ly: [], pr: 0, q2: -1, me: {}, on: '', q3: -1, dk: deal(), ob: {}, so: {}, nm: {}, us: {} });
/* ig: ①에서 만든 암석, ly·pr: ② 쌓은 차례·눌린 정도, me·on: ③ 만든 것·누름틀 위의 암석, dk·ob·so·nm: ④ 표본·관찰·분류·이름, us: ⑤ */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ cool: null, pour: null, pp: 0, bake: 0, hov: 0, lens: null }); let A = fr();
const wrong = () => sound.softLow(), all = (o, l) => l.every((k) => o[k]), tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + ((c - 0xAC00) % 28 ? a : b); };

/* ───────── 3D ───────── */
const RK = {}; Object.keys(R).forEach((k) => { const m = lab.add(rock(k)); m.p = new THREE.Vector3(); m.fresh = true; m.visible = false; RK[k] = m; });
const GD = lab.add(ground()), MG = { d: lab.add(magma(['#C8321A', '#7E1B10', '#FF8A34'])), l: lab.add(magma(['#FF9A2E', '#FFD766', '#F06A22'])) }, HP = {}; SE.forEach((k) => { HP[k] = lab.add(heap(k)); });
[...Object.values(MG), ...Object.values(HP)].forEach((m) => { m.p = new THREE.Vector3(); m.fresh = true; });
const TW = 2.7, TD = 1.3, TH = 1.7, PG = lab.add(press(TW, TD, TH)), HW = 2, HD = 1.3, PH = lab.add(press(HW, HD, 1.5, true)), LAY = {}, SA = {}, SB = {};
SE.forEach((k) => { LAY[k] = lab.add(slab(k, TW - .1, TD - .1)); }); PA.forEach((k) => { SA[k] = lab.add(slab(k, HW * .8, HD * .8)); const b = SB[k] = lab.add(slab(ME[k], HW * .8, HD * .8)); b.material.transparent = true; b.renderOrder = 2; });
const GR = {}; SE.forEach((k) => { GR[k] = lab.add(new Grains(new THREE.IcosahedronGeometry(1, 0), 60, { co: ['#D8D2C8', '#6C6A66', '#A9614E', '#8C8F92'], sa: ['#E2C199', '#BE9367'], mu: ['#7B746B', '#6A635A'], li: ['#E8E5DB', '#BDBAAE'] }[k], { seed: 8 })); });
const TR = {}; [false, true].forEach((v) => { TR[v] = TY.map((t, i) => lab.add(tray(v ? 1.75 : 2.7, v ? 1.9 : 1.35, [0xC9826B, 0xD0AE72, 0x7E9BB0][i]))); });
const ST = lab.add(new Steam()); ST.visible = false;

/* ───────── 자리 ───────── */
const PR = () => ({ x: 0, z: tall() ? -.9 : -.95 }), row = (i, n, dx, z) => ({ x: (i - (n - 1) / 2) * dx, z });
const gd = () => ({ x: tall() ? 0 : -1.5, z: -1.1 }), igH = (k) => row(IG.indexOf(k), 4, tall() ? 1.4 : 2.1, tall() ? 3.2 : 1.8), mgH = (m) => (tall() ? { x: m === 'd' ? -1.1 : 1.1, z: .75 } : { x: m === 'd' ? 2.45 : 4.55, z: -1.6 });
const siteP = (s) => { const g = gd(), q = s === 't' ? GD.top : GD.deep; return { x: g.x + q.x, y: q.y, z: g.z + q.z }; }, sP = (s) => { const q = siteP(s); return at(q.x, q.y + .15, q.z); };
const seH = (k) => row(SE.indexOf(k), 4, tall() ? 1.45 : 1.9, tall() ? 1.5 : 1.35), paH = (k) => row(PA.indexOf(k), 4, tall() ? 1.45 : 1.9, tall() ? 1.5 : 1.35);
const trH = (i) => ({ x: (i - 1) * (tall() ? 1.85 : 2.95), z: tall() ? -1.1 : -1 }), inT = (k) => { const i = TY.indexOf(S.so[k] || R[k].t), l = S.dk.o.filter((q) => S.so[q] === TY[i]), n = l.indexOf(k), t = trH(i), s = n ? 1 : -1; return tall() ? { x: t.x + s * .42, z: t.z + .1 } : { x: t.x + s * .6, z: t.z }; };
const dkH = (k) => { const i = S.dk.o.indexOf(k); if (S.so[k]) return inT(k); return tall() ? { x: (i % 3 - 1) * 1.7, z: i < 3 ? 1.25 : 2.7 } : row(i, 6, 1.5, 1.2); }, usH = (k) => { const i = US.indexOf(k); return tall() ? { x: i % 2 ? 1.2 : -1.2, z: i < 2 ? -.5 : 2.2 } : row(i, 4, 1.95, .5); };
const home = (k) => (S.g === 'g1' ? igH(k) : S.g === 'g2' ? seH(k) : S.g === 'g3' ? paH(PA.find((q) => q === k || ME[q] === k)) : S.g === 'g4' ? dkH(k) : usH(k));
const rP = (k) => { const h = home(k); return at(h.x, .3, h.z); }, mP = (m) => { const h = mgH(m); return at(h.x, .28, h.z); }, hP = (k) => { const h = seH(k); return at(h.x, .25, h.z); };
const onDesk = (x, y, h = .4) => { lab.pick(x, y, 0); const r = lab.ray.ray, t = (h - r.origin.y) / r.direction.y; return { x: r.origin.x + r.direction.x * t, z: r.origin.z + r.direction.z * t }; };
const H0 = .34, UP = (hot) => (hot ? 1.75 : 1.95), LO = (hot) => .16 + (hot ? .62 : 4 * H0 * .66), plY = (hot, p) => lerp(UP(hot), LO(hot), p), knP = (hot, p) => { const q = PR(); return at(q.x, plY(hot, p) + .45, q.z + .16); }, boxP = () => { const q = PR(); return at(q.x, S.g === 'g2' ? 1.1 : .6, q.z); };
const qH = (i) => { const w = tall() ? 440 : 292; return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 16), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 80 } : { ...qH(1), y: qH(1).y - 68 });
const uH = (i) => (tall() ? { x: W.W / 2 + (i % 2 - .5) * 250, y: W.H - 140 + Math.floor(i / 2) * 72, w: 230, h: 56 } : { x: W.W / 2 + (i - 1.5) * 226, y: W.H - 56, w: 208, h: 56 }), nH = (i) => (tall() ? { x: W.W / 2 + (i % 3 - 1) * 170, y: W.H - 116 + Math.floor(i / 3) * 64, w: 150, h: 52 } : { x: W.W / 2 + (i - 2.5) * 166, y: W.H - 42, w: 150, h: 52 });
const LR = () => (tall() ? 88 : Math.min(98, W.H * .125)), loH = () => (tall() ? { x: W.W / 2, y: W.H - LR() - 190 } : { x: W.W - LR() - 14, y: W.H * .55 });
const made = (s) => (s === 't' ? S.ig.ba || S.ig.ry : S.ig.ga || S.ig.gr), asked = () => (S.g === 'g1' ? !!(made('t') && made('d')) && !A.cool : S.g === 'g2' ? S.pr >= 1 : S.g === 'g3' ? all(S.me, PA) : false), qk = () => 'q' + S.g[1], qok = () => S[qk()] === QZ[S.g].a, sorted = () => all(S.so, S.dk.o), seen = () => all(S.ob, S.dk.o);
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, o = { snap, pitch: .5 }, F = (f, r) => lab.frame(f, r, o), T = tall(), full = (b) => ({ x: 8, y: t, w: w - 16, h: h - t - b });
  if (S.g === 'g1' && T) o.pitch = .66;
  if (S.g === 'g1') F(T ? { x: 0, y: .8, z: 1.15, w: 6, h: 7 } : { x: 0, y: 1.1, z: 0, w: 9.6, h: 5 }, full(T ? 300 : 178));
  if (S.g === 'g2' || S.g === 'g3') { o.pitch = .42; F(T ? { x: 0, y: 1, z: .3, w: 6.2, h: 5 } : { x: 0, y: 1.1, z: .1, w: 8, h: 4.7 }, full(T ? 300 : 178)); }
  if (S.g === 'g4') { o.pitch = T ? .8 : .66; F(T ? { x: 0, y: .3, z: .8, w: 6.1, h: 5 } : { x: 0, y: .3, z: .2, w: 9, h: 3.9 }, T ? full(372) : { x: 8, y: t, w: w - 16 - LR() * 2, h: h - t - 90 }); }
  if (S.g === 'g5') { o.pitch = .55; F(T ? { x: 0, y: .3, z: .9, w: 5, h: 4.4 } : { x: 0, y: .3, z: .5, w: 7.8, h: 2.4 }, full(T ? 200 : 110)); }
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const lack = () => ['dt', 'ld', 'dd', 'lt'].find((c) => !S.ig[MADE[c]]) || 'dt', nob = () => S.dk.o.find((k) => !S.ob[k]) || S.dk.o[0], nso = () => S.dk.o.find((k) => !S.so[k]) || S.dk.o[0], npa = () => PA.find((k) => !S.me[k]) || 'gr';
const MISSIONS = [
  { id: 'cool', tab: 'g1', label: '마그마식히기', text: '마그마를 지표와 땅속 깊은 곳에서 식혀 보고, 자라는 결정을 비교해 보세요', ok: () => !!(made('t') && made('d')), hint: () => { const s = made('t') ? 'd' : 't'; return H(() => mP('d'), () => sP(s), s === 't' ? '마그마를 땅 위로 끌어 놓아요' : '이번에는 땅속 깊은 곳에 놓아요'); } },
  { id: 'size', tab: 'g1', label: '결정크기', text: '마그마가 식는 빠르기와 결정의 크기는 어떤 관계일까요? 카드를 놓아 보세요', ok: () => S.q1 === QZ.g1.a, hint: () => look(() => rP('ga'), '땅속에서 천천히 식은 암석과 지표에서 빨리 식은 암석을 견주어 봐요') },
  { id: 'four', tab: 'g1', label: '화성암4가지', text: '마그마 두 가지와 식는 곳 두 군데로, 화성암 네 가지를 모두 만들어 보세요', ok: () => all(S.ig, IG), hint: () => { const c = lack(); return H(() => mP(c[0]), () => sP(c[1]), '아직 해 보지 않은 짝으로 식혀 봐요'); } },
  { id: 'layer', tab: 'g2', label: '퇴적물쌓기', text: '바다나 호수 바닥에 퇴적물이 쌓여요. 네 가지 퇴적물을 수조로 끌어 차례로 쌓아 보세요', ok: () => S.ly.length >= 4, hint: () => H(() => hP(SE.find((k) => !S.ly.includes(k)) || 'co'), boxP, '접시를 수조 위로 끌어요. 차례는 마음대로예요') },
  { id: 'press', tab: 'g2', label: '눌러굳히기', text: '위에 두껍게 쌓인 무게로 눌러요. 노란 손잡이를 끝까지 내려 보세요', ok: () => S.pr >= 1, hint: () => H(() => knP(false, S.pr), () => knP(false, 1), '손잡이를 아래로 끌어요') },
  { id: 'bed', tab: 'g2', label: '층리', text: '퇴적물이 쌓여 생긴 이 줄무늬를 무엇이라고 할까요? 카드를 놓아 보세요', ok: () => S.q2 === QZ.g2.a, hint: () => look(boxP, '눌려서 생긴 줄무늬인지, 쌓여서 생긴 줄무늬인지 옆에서 살펴봐요') },
  { id: 'meta', tab: 'g3', label: '변성암만들기', text: '암석을 누름틀에 올리고 뜨겁게 눌러 보세요. 네 암석은 어떻게 변할까요?', ok: () => all(S.me, PA), hint: () => (S.on ? H(() => knP(true, A.pp), () => knP(true, 1), '손잡이를 끝까지 내리고 잠깐 기다려요') : H(() => rP(npa()), boxP, '암석을 가운데 누름틀 위로 끌어요')) },
  { id: 'foli', tab: 'g3', label: '엽리방향', text: '편마암의 줄무늬는 누르는 힘과 어떤 방향으로 생겼나요? 카드를 놓아 보세요', ok: () => S.q3 === QZ.g3.a, hint: () => look(boxP, '힘은 위아래로 주었어요. 줄무늬는 어느 쪽으로 뻗었나요?') },
  { id: 'look', tab: 'g4', label: '돋보기관찰', text: '암석 6개를 돋보기로 관찰해 보세요', ok: seen, hint: () => H(() => ({ x: loH().x, y: loH().y }), () => rP(nob()), '돋보기를 암석 위로 끌어요') },
  { id: 'sort', tab: 'g4', label: '암석분류', text: '관찰한 특징으로 화성암, 퇴적암, 변성암을 나누어 담아 보세요', ok: sorted, hint: () => look(() => rP(nso()), '맞물린 결정인지, 알갱이가 쌓인 것인지, 눌린 줄무늬인지 살펴봐요. 줄무늬가 없는 변성암도 있어요') },
  { id: 'name', tab: 'g4', label: '암석이름', text: '이제 이름을 맞혀 봐요. 이름 카드를 알맞은 암석에 놓아 보세요', ok: () => all(S.nm, S.dk.o), hint: () => look(() => rP(S.dk.o.find((k) => !S.nm[k]) || S.dk.o[0]), '돋보기로 다시 보고, 앞에서 만든 암석을 떠올려 봐요') },
  { id: 'use', tab: 'g5', label: '암석의쓰임', text: '암석은 어디에 쓰일까요? 카드를 알맞은 암석에 놓아 보세요', ok: () => all(S.us, US), hint: () => { const k = US.find((q) => !S.us[q]) || 'ba'; return look(() => rP(k), { ba: '구멍이 많고 단단해요. 무엇을 갈기 좋을까요?', gr: '단단하고 무늬가 고와요. 많이 밟는 곳에 쓰기 좋아요', li: '석회질이 굳은 암석이에요. 가루로 만들어 써요', ma: '흰색이고 깎아 다듬기 좋아요' }[k]); } },
];
const GROUPS = [{ id: 'g1', tab: '1 화성암', name: '화성암 만들기' }, { id: 'g2', tab: '2 퇴적암', name: '퇴적암 만들기' }, { id: 'g3', tab: '3 변성암', name: '변성암 만들기' }, { id: 'g4', tab: '4 분류하기', name: '암석 분류하기' }, { id: 'g5', tab: '5 쓰임', name: '암석의 쓰임' }];
const shell = new StageShell({
  unit: '22-2-2-2-02', title: '다양한 암석', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ made: IG.filter((k) => S.ig[k]).length + (S.pr >= 1 ? 4 : 0) + PA.filter((k) => S.me[k]).length + '/12', sorted: S.dk.o.filter((k) => S.so[k]).length + '/6', named: S.dk.o.filter((k) => S.nm[k]).length + '/6', uses: US.filter((k) => S.us[k]).length + '/4' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, cooling: A.cool ? (A.cool.s === 't' ? '지표' : '땅속') : '', igneous: IG.filter((k) => S.ig[k]).map((k) => R[k].n).join(', '), layers: S.ly.map((k) => SED[k]).join(', '), pressed: Math.round(S.pr * 100), metamorphic: PA.filter((k) => S.me[k]).map((k) => `${R[k].n}→${R[ME[k]].n}`).join(', '), observed: S.dk.o.filter((k) => S.ob[k]).length, sorted: S.dk.o.filter((k) => S.so[k]).map((k) => `${R[k].n}:${TN[S.so[k]]}`).join(', '), named: S.dk.o.filter((k) => S.nm[k]).map((k) => R[k].n).join(', '), uses: US.filter((k) => S.us[k]).length });
  lab.touch(600); shell.check();
}
const KEYS = { g1: ['ig', 'q1'], g2: ['ly', 'pr', 'q2'], g3: ['me', 'on', 'q3'], g4: ['dk', 'ob', 'so', 'nm'], g5: ['us'] };
const clearG = (g) => { const f = fresh(); KEYS[g].forEach((k) => { S[k] = f[k]; }); };
function go(g) { kit.end_(true); if (shell.groupDone(g)) clearG(g); S.g = g; enter(); }
function enter() { W.size(); lab.home(); frame(true); A = fr(); if (S.pr < 1) S.pr = 0; ['g1', 'g2', 'g3'].forEach((g) => { const q = 'q' + g[1]; if (S[q] !== QZ[g].a) S[q] = -1; }); spoken = ''; [...Object.values(RK), ...Object.values(MG), ...Object.values(HP)].forEach((m) => { m.fresh = true; }); shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && all(S.ig, IG) && S.q1 === QZ.g1.a && !A.cool) return say('g1', '마그마가 식어 굳은 암석이 <b>화성암</b>이에요. 지표에서 빨리 식으면 결정이 작고, 땅속 깊은 곳에서 천천히 식으면 커요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.q2 === QZ.g2.a) return say('g2', '퇴적물이 쌓여 다져지고 굳은 암석이 <b>퇴적암</b>이에요. 줄무늬인 <b>층리</b>나 화석이 보이기도 해요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.q3 === QZ.g3.a) return say('g3', '암석이 녹지 않고 높은 열과 압력을 받아 성질이 변하면 <b>변성암</b>이에요. 누르는 힘에 수직으로 생긴 줄무늬는 <b>엽리</b>예요', '다음', () => go('g4'));
  if (S.g === 'g4' && all(S.nm, S.dk.o)) return say('g4', '암석은 만들어진 과정에 따라 <b>화성암, 퇴적암, 변성암</b>으로 나누고, 그 흔적이 겉모습에 남아요', '다음', () => go('g5'), '다른 암석으로', () => { clearG('g4'); enter(); });
  if (S.g === 'g5' && all(S.us, US)) return say('g5', '암석은 저마다의 특징에 맞게 건축 재료와 생활 도구로 쓰이는 <b>자원</b>이에요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 2800) => { shell.clearBubbles(); shell.bubble(p.x, Math.max(p.y, W.top + 60), t, ms); }, above = (k) => { const h = home(k); return at(h.x, 1.2, h.z); };

/* ───────── 사건 ───────── */
const CS = { t: cells(520, 77), d: cells(30, 12) };
function cool(m, s) { A.cool = { m, s, t: 0, T: s === 't' ? 1.8 : 6, k: MADE[m + s] }; sound.soft(); }
function cooled() { const c = A.cool; A.cool = null; S.ig[c.k] = 1; RK[c.k].fresh = false; const p = siteP(c.s); RK[c.k].p.set(p.x, p.y, p.z); sound.ding(); hi(sP(c.s), `<b>${R[c.k].n}</b>이 되었어요. ${FEEL[c.k]}`, 2600); talk(); push(); }
function pour(k) { if (S.ly.includes(k) || A.pour) return; A.pour = { k, t: 0 }; sound.soft(); }
function pressed() { S.pr = 1; sound.chime(); hi(at(PR().x, 2.3, PR().z), '알갱이 사이가 다져지고 굳어서 암석이 되었어요', 2600); talk(); push(); }
function baked() { const k = S.on; S.me[k] = 1; S.on = ''; A.bake = 0; const m = RK[ME[k]], q = PR(); m.fresh = false; m.p.set(q.x, .7, q.z); sound.chime(); hi(at(q.x, 2.3, q.z), `${jo(R[k].n, '이', '가')} <b>${R[ME[k]].n}</b>으로 변했어요. ${k === 'gr' || k === 'mu' ? '녹지 않고 눌려 줄무늬가 생겼어요' : '녹지 않고 알갱이가 다시 자라 맞물렸어요'}`, 3000); talk(); push(); }
const WT = { ig: '화성암이라면 마그마가 식으며 자란 결정이나, 빨리 식은 흔적이 보여야 해요', se: '퇴적암이라면 자갈, 모래, 진흙, 조개껍데기 같은 알갱이가 보여야 해요', me: '변성암이라면 눌린 줄무늬나, 다시 자라 맞물린 알갱이가 보여야 해요' };
function sortTo(k, t) { if (R[k].t === t) { S.so[k] = t; sound.ding(); } else { wrong(); hi(above(k), WT[t], 3400); } }
function named(c, k) { if (c === k) { S.nm[k] = 1; sound.ding(); } else { wrong(); hi(above(k), `${R[c].n}: ${R[c].o}`, 3400); } }
function use(c, k) { if (c === k) { S.us[k] = 1; sound.ding(); } else { wrong(); hi(above(k), UW[c], 3200); } }
function quiz(i) { const Q = QZ[S.g]; if (i === Q.a) { S[qk()] = i; shell.clearBubbles(); sound.chime(); } else { wrong(); const q = qS(); hi({ x: q.x, y: q.y - 76 }, Q.w[i]); } }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), RR = Math.max(42, lab.u * .62), best = (l, P, pre) => { let b = null, m = RR; l.forEach((k) => { const p = P(k), q = LEN(p, { x, y }); if (q < m) { m = q; b = { n: pre + k, x: p.x, y: p.y }; } }); return b; };
  if (QZ[S.g] && asked() && !qok()) for (let i = 0; i < 3; i++) { const r = box('q' + i, qH(i)); if (r) return r; }
  if (S.g === 'g1') return A.cool || all(S.ig, IG) ? null : best(['d', 'l'], mP, 'm');
  if (S.g === 'g2') return A.pour ? null : S.ly.length < 4 ? best(SE.filter((k) => !S.ly.includes(k)), hP, 'h') : S.pr < 1 ? it('kn', knP(false, S.pr), 46) : null;
  if (S.g === 'g3') return S.on ? it('kn', knP(true, A.pp), 46) : best(PA.filter((k) => !S.me[k]), rP, 'r');
  if (S.g === 'g4') { const l = loH(), r = it('lo', l, LR() + 10); if (r) return r; if (sorted()) { for (let i = 0; i < 6; i++) if (!S.nm[S.dk.c[i]]) { const q = box('n' + i, nH(i)); if (q) return q; } return null; } return seen() ? best(S.dk.o.filter((k) => !S.so[k]), rP, 'r') : null; }
  for (let i = 0; i < 4; i++) if (!S.us[UO[i]]) { const r = box('u' + i, uH(i)); if (r) return r; } return null;
}
function move(d) { live = .3; if (d.n === 'kn') { const hot = S.g === 'g3', a = knP(hot, 0), b = knP(hot, 1), p = clamp((d.y - a.y) / (b.y - a.y), 0, 1); if (hot) A.pp = p; else if (p > S.pr) { S.pr = p > .97 ? 1 : p; if (S.pr >= 1) { kit.end_(); pressed(); } } } }
const cardOn = (d, l) => { let b = null, m = Math.max(80, lab.u * .8); l.forEach((k) => { const q = LEN(d, rP(k)); if (q < m) { m = q; b = k; } }); return b; };
function drop(d, cancel) {
  if (cancel) return; const n = d.n, i = +n[1], k = n.slice(1);
  if (n[0] === 'q') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); }
  if (n[0] === 'm') { const a = LEN(d, sP('t')), b = LEN(d, sP('d')), g = gd(), c = at(g.x, 1.2, g.z + .75); if (Math.min(a, b) < lab.u * 1.1 || (Math.abs(d.x - c.x) < lab.u * 2.5 && d.y > at(g.x, 3.2, g.z).y && d.y < at(g.x, 0, g.z + .75).y)) cool(k, a < b ? 't' : 'd'); }
  if (n[0] === 'h' && overBox(d)) pour(k);
  if (n[0] === 'r' && S.g === 'g3' && overBox(d)) { S.on = k; A.pp = 0; A.bake = 0; sound.tap(); }
  if (n[0] === 'r' && S.g === 'g4') { const q = onDesk(d.x, d.y), t = TY.find((e, j) => { const h = trH(j); return Math.abs(q.x - h.x) < (tall() ? .92 : 1.45) && Math.abs(q.z - h.z) < (tall() ? 1.1 : .95); }); if (t) sortTo(k, t); }
  if (n[0] === 'n') { const c = S.dk.c[i], o = cardOn(d, S.dk.o.filter((e) => !S.nm[e])); if (o) named(c, o); }
  if (n[0] === 'u') { const o = cardOn(d, US.filter((e) => !S.us[e])); if (o) use(UO[i], o); }
  talk(); push();
}
const overBox = (d) => { const q = PR(), a = at(q.x - 1.6, 0, q.z + .6), b = at(q.x + 1.6, 3, q.z); return d.x > a.x && d.x < b.x && d.y > b.y && d.y < a.y; };
function key() {
  const nx = (k, n) => (key[k] = ((key[k] ?? -1) + 1) % n);
  if (QZ[S.g] && asked() && !qok()) quiz(nx('q', 3));
  else if (S.g === 'g1') { if (!A.cool && !all(S.ig, IG)) { const c = !made('t') ? 'dt' : !made('d') ? 'dd' : lack(); cool(c[0], c[1]); } }
  else if (S.g === 'g2') { if (S.ly.length < 4) pour(SE.find((k) => !S.ly.includes(k))); else if (S.pr < 1) pressed(); }
  else if (S.g === 'g3') { if (S.on) A.auto = true; else if (!all(S.me, PA)) { S.on = npa(); A.pp = 0; } }
  else if (S.g === 'g4') { if (!seen()) observe(nob()); else if (!sorted()) sortTo(nso(), TY[nx('t', 3)]); else { const o = S.dk.o.find((k) => !S.nm[k]), f = S.dk.c.filter((k) => !S.nm[k]); if (o) named(f[nx('n', f.length)], o); } }
  else { const k = US.find((q) => !S.us[q]), f = UO.filter((q) => !S.us[q]); if (k) use(f[nx('u', f.length)], k); }
  talk(); push();
}
function observe(k) { if (S.ob[k]) return; S.ob[k] = 1; sound.tap(); push(); }

/* ───────── 그림 ───────── */
const tag = (id, x, y, z, cls, t, dy = 0) => { const p = at(x, y, z); kit.label(id, p.x, p.y + dy, cls, t); };
W.onTick = (dt) => { dt *= TS; const V = { tools: [], rings: [] }; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); scene(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
function scene(V, d, dt) {
  const g = S.g, idle = !shell.locked && !d, T = tall(), P = PR();
  GD.visible = g === 'g1'; MG.d.visible = MG.l.visible = g === 'g1' && !(all(S.ig, IG) && !A.cool); PG.visible = g === 'g2'; PH.visible = g === 'g3'; [false, true].forEach((v) => TR[v].forEach((t, i) => { t.visible = g === 'g4' && v === T; const h = trH(i); t.position.set(h.x, 0, h.z); })); SE.forEach((k) => { HP[k].visible = g === 'g2' && S.pr < 1; LAY[k].visible = false; GR[k].visible = false; }); PA.forEach((k) => { SA[k].visible = SB[k].visible = false; }); ST.visible = false;
  const vis = g === 'g1' ? IG.filter((k) => S.ig[k]) : g === 'g2' ? (S.pr >= 1 ? SE : []) : g === 'g3' ? PA.filter((k) => S.on !== k).map((k) => (S.me[k] ? ME[k] : k)) : g === 'g4' ? S.dk.o : US;
  Object.keys(RK).forEach((k) => { const m = RK[k], v = vis.includes(k); if (v && !m.visible && g !== 'g1' && g !== 'g3') m.fresh = true; m.visible = v; if (!v) return; const h = home(k), held = d && d.n === 'r' + k, s = g === 'g4' ? (T ? (S.so[k] ? .64 : .84) : .95) : g === 'g1' ? .92 : 1; m.scale.setScalar(s); if (held) { const q = onDesk(d.x, d.y, .6); go3(m, q.x, .45, q.z, 24, dt); } else go3(m, h.x, S.so[k] && g === 'g4' ? .08 : 0, h.z, 7, dt); m.shade.visible = m.p.y < .1; m.ring.visible = idle && (g === 'g3' ? PA.includes(k) && !S.me[k] && !S.on : g === 'g4' ? seen() && !S.so[k] : false); });
  if (g === 'g1') s1(V, d, dt, idle); if (g === 'g2') s2(V, d, dt, idle, P); if (g === 'g3') s3(V, d, dt, idle, P); if (g === 'g4') s4(V, d, dt); if (g === 'g5') { const i = d && d.n[0] === 'u' ? +d.n[1] : -1; US.forEach((k) => { const h = usH(k); tag('r' + k, h.x, 0, h.z + .6, 'name', `<b>${R[k].n}</b>${S.us[k] ? `<br><small>${USE[k]}</small>` : ''}`, 4); }); V.back = (c) => UO.forEach((k, j) => { if (!S.us[k] && j !== i) card(W, c, uH(j), USE[k]); }); if (i >= 0) V.front = (c) => card(W, c, { ...uH(0), x: d.x, y: d.y }, USE[UO[i]]); }
  if (QZ[g] && asked() && !(HS() && !qok())) { const Q = QZ[g], i = d && d.n[0] === 'q' ? +d.n[1] : -1, a = qok(), b0 = V.back; if (!a || (g !== 'g1' || !all(S.ig, IG))) V.back = (c) => { if (b0) b0(c); if (a) { if (g !== 'g1') card(W, c, qS(), Q.t[Q.a], true); } else { slot(c, qS(), i >= 0); Q.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); } }; if (i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Q.t[i]); }
}
/** 돋보기: 가운데 (x,y), 반지름 r, 안쪽 그리기 f(c, 지름) */
function lens(c, x, y, r, f, grab) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.translate(x - r, y - r); f(c, r * 2); c.restore(); const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = grab ? '#F2B138' : '#FFFFFF'; c.lineWidth = 8; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = 'rgba(32,49,42,.55)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r + 4.5, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, r - 4.5, 0, 7); c.stroke(); }
function s1(V, d, dt, idle) {
  const g0 = gd(), c = A.cool; GD.position.set(g0.x, 0, g0.z);
  ['d', 'l'].forEach((m) => { const o = MG[m], h = mgH(m), held = d && d.n === 'm' + m; if (c && c.m === m) { const p = siteP(c.s), u = c.t / c.T; o.fresh = false; go3(o, p.x, p.y - (c.s === 't' ? .06 : .2), p.z, 14, dt); o.scale.setScalar(1.15); o.ball.material.color.setRGB(1 - u * .55, 1 - u * .5, 1 - u * .4); } else { o.scale.setScalar(1); o.ball.material.color.setRGB(1, 1, 1); if (held) { const q = onDesk(d.x, d.y, 1); o.p.x = q.x; o.p.z = q.z; go3(o, q.x, .75, q.z, 24, dt); } else go3(o, h.x, 0, h.z, 9, dt); } o.ring.visible = idle && !c && !all(S.ig, IG); if (!held && o.visible && !(c && c.m === m)) tag('m' + m, h.x, 0, h.z + .5, 'name', m === 'd' ? '식으면 <b>어두운 광물</b>이<br>많은 마그마' : '식으면 <b>밝은 광물</b>이<br>많은 마그마', 2); });
  const S1 = d && d.n[0] === 'm'; ['t', 'd'].forEach((s) => { tag('s' + s, siteP(s).x + .1, siteP(s).y, siteP(s).z, 'name', s === 't' ? '지표' : '땅속 깊은 곳', s === 't' ? (S1 ? 26 : 8) : tall() ? 4 : 40); });
  IG.forEach((k) => { const h = igH(k); if (S.ig[k]) tag('r' + k, h.x, 0, h.z + .58, 'name', `<b>${R[k].n}</b><br><small>${FEEL[k]}</small>`, 3); });
  const bk = (x) => { if (!S1) return; ['t', 'd'].forEach((s) => { const p = sP(s), r = lab.u * .5; x.save(); x.setLineDash([8, 7]); x.lineWidth = 3; x.strokeStyle = '#fff'; x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.ellipse(p.x, p.y, r, r * .72, 0, 0, 7); x.fill(); x.stroke(); x.restore(); }); }; V.back = bk;
  if (c) { c.t += dt; live = .2; const p = sP(c.s), r = T1(), u = clamp(c.t / c.T, 0, 1), lx = tall() ? W.W - r - 24 : clamp(p.x + lab.u * 2.1, r + 20, W.W - r - 20), ly = tall() ? W.top + r + 70 : clamp(p.y - (c.s === 't' ? 0 : lab.u * .8), W.top + r + 64, W.H - r - 160); V.front = (x) => { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(lx, ly); x.stroke(); lens(x, lx, ly, r, (q, S0) => { q.fillStyle = c.m === 'd' ? '#C8401F' : '#F58A2C'; q.fillRect(0, 0, S0, S0); grow(q, S0, CS[c.s], PAL[c.k], u * (c.s === 't' ? .05 : .2)); }); }; kit.label('ct', lx, ly + r + 10, 'pill', (c.s === 't' ? '빨리 식는 중' : '아주 천천히 식는 중') + ' <small>같은 배율로 확대</small>'); if (u >= 1) cooled(); }
  else if (idle && !asked()) kit.note('땅속에서 식는 시간은 실제로 수만 년이 넘기도 해요');
}
const T1 = () => (tall() ? 82 : Math.min(104, W.H * .14)), GS = { co: .085, sa: .028, mu: .018, li: .042 };
function s2(V, d, dt, idle, P) {
  PG.position.set(P.x, 0, P.z); const n = S.ly.length, p = A.pour, py = plY(false, S.pr), full = n >= 4, sq = full ? clamp((py - .16) / (4 * H0), .66, 1) : 1; PG.plate.position.y = full ? py : 2.35; PG.knob.visible = full && S.pr < 1;
  let y = .16; S.ly.forEach((k) => { const m = LAY[k], h = H0 * sq; m.visible = true; m.scale.y = h - .004; m.position.set(P.x, y + h / 2, P.z); m.material.color.setScalar(lerp(1.12, .92, S.pr)); y += h; });
  if (p) { p.t += dt; live = .2; const u = clamp(p.t / 1.5, 0, 1), m = LAY[p.k], h = Math.max(.01, H0 * clamp((u - .2) / .8, 0, 1)), q = GR[p.k]; m.visible = true; m.scale.y = h; m.position.set(P.x, y + h / 2, P.z); m.material.color.setScalar(1.12); q.visible = true; q.position.set(P.x, 0, P.z); for (let i = 0; i < q.n; i++) { const e = q.u[i], f = (p.t * (1.1 + e[2] * .5) + e[3]) % 1, on = p.t - f * .7 > 0 && p.t - f * .7 < 1.1; q.at(i, (e[0] - .5) * (TW - .4), lerp(2.3, y + h, f * f), (e[1] - .5) * (TD - .4), on ? GS[p.k] : 0); } q.flush(); if (u >= 1) { S.ly.push(p.k); A.pour = null; sound.tap(); talk(); push(); } }
  SE.forEach((k) => { const o = HP[k], h = seH(k), held = d && d.n === 'h' + k, used = S.ly.includes(k); o.pile.visible = !used && !(p && p.k === k && p.t > .7); if (held) { const q = onDesk(d.x, d.y, 1); go3(o, q.x, 1, q.z, 24, dt); } else if (p && p.k === k) go3(o, P.x, 2.3, P.z + .75, 10, dt); else go3(o, h.x, 0, h.z, 9, dt); o.ring.visible = idle && !used && !p; if (!held && S.pr < 1 && !(p && p.k === k)) tag('h' + k, h.x, 0, h.z + .62, 'name', SED[k], 3); if (S.pr >= 1) tag('r' + k, h.x, 0, h.z + .58, 'name', `<b>${R[k].n}</b><br><small>${k === 'li' ? '석회질' : SED[k]}</small>`, 3); });
  if (S.pr < 1) kit.note(full ? '실제로는 물속에 녹아 있던 물질이 알갱이를 붙이며, 아주 오랜 시간에 걸쳐 굳어요' : '');
}
function s3(V, d, dt, idle, P) {
  PH.position.set(P.x, 0, P.z); if (A.auto && S.on) { A.pp = Math.min(1, A.pp + dt * .9); live = .2; } else if (!S.on || !(d && d.n === 'kn')) { if (A.pp > 0 && !(A.pp > .96 && S.on)) { A.pp = Math.max(0, A.pp - dt * 1.6); live = .2; } } if (!S.on) A.auto = false;
  const y = plY(true, A.pp); PH.plate.position.y = y; PH.knob.visible = !!S.on; const heat = S.on ? clamp(A.pp * 1.2, 0, 1) : 0; A.ht = damp(A.ht || 0, heat, 4, dt); PH.coil.children.forEach((q) => q.material.color.setRGB(.42 + A.ht * .58, .23 + A.ht * .22, .17 - A.ht * .05));
  if (S.on) { const hh = Math.min(.95, y - .2), w = 1 + (.95 - hh) * .45, a = SA[S.on], b = SB[S.on]; if (A.pp > .96) { A.bake += dt; live = .2; } const u = clamp(A.bake / 1.8, 0, 1); [a, b].forEach((m, i) => { m.visible = !i || u > 0; m.scale.set(w + i * .004, hh + i * .004, w + i * .004); m.position.set(P.x, .2 + hh / 2, P.z); m.material.emissive.setRGB(A.ht * .3 * (1 - u * .4), A.ht * .06, 0); }); b.material.opacity = u; tag('on', P.x, .16, P.z + .85, 'name', u > 0 ? '뜨겁게 눌리는 중' : R[S.on].n, 2); if (A.bake > 2.3) baked(); }
  if (S.on && idle && A.pp < .9) { const q = at(P.x + 1.55, 1.3, P.z); kit.label('tip', q.x + 40, q.y, 'name', '<small>높은 열과 압력</small>'); }
  PA.forEach((k) => { const h = paH(k); if (S.on === k || (d && d.n === 'r' + k)) return; tag('r' + k, h.x, 0, h.z + .58, 'name', S.me[k] ? `<b>${R[ME[k]].n}</b><br><small>${jo(R[k].n, '이', '가')} 변했어요</small>` : `<b>${R[k].n}</b>`, 3); });
  if (asked()) { const b = SB.gr; b.visible = true; b.material.opacity = 1; b.material.emissive.setRGB(0, 0, 0); b.scale.set(1.12, .62, 1.12); b.position.set(P.x, .52, P.z); tag('on', P.x + 1.8, .75, P.z, 'name', '편마암'); const q = at(P.x - 1.75, 1.7, P.z); kit.label('ar', q.x, q.y, 'name', '<small>누른 힘</small><br><b>↓</b>'); }
  else if (idle && !S.on) kit.note('빈 곳을 끌면 돌려 볼 수 있어요');
}
function s4(V, d, dt) {
  const T = tall(), h0 = loH(), held = d && d.n === 'lo', L = held ? { x: d.x, y: d.y } : h0, r = LR(), i = d && d.n[0] === 'n' ? +d.n[1] : -1; let k = null; if (held) { let m = lab.u * .8; S.dk.o.forEach((e) => { const q = LEN(L, rP(e)); if (q < m) { m = q; k = e; } }); if (k && k === A.lk) { A.hov += dt; if (A.hov > .35) observe(k); } else { A.lk = k; A.hov = 0; } live = .2; }
  TY.forEach((t, j) => { const h = trH(j); tag('t' + t, h.x, 0, h.z - (T ? 1.1 : .75), 'pill', TN[t], T ? -34 : -64); });
  S.dk.o.forEach((e) => { if (d && d.n === 'r' + e) return; const h = dkH(e); if (S.nm[e]) tag('r' + e, h.x, 0, h.z + .5, 'name', `<b>${R[e].n}</b>`, 2); else if (S.ob[e] && !S.so[e] && e !== k) tag('r' + e, h.x, 0, h.z + .58, 'name', '<small>✓ 관찰함</small>', 2); });
  if (k) kit.label('lt', clamp(L.x, 210, W.W - 210), L.y + r + 12, 'name', R[k].o); else if (!held && !seen()) kit.label('lt', L.x, L.y + r + 10, 'name', '돋보기');
  if (!sorted()) kit.note('같은 암석도 나온 곳에 따라 색과 알갱이 크기가 조금씩 달라요');
  V.back = (c) => { if (sorted() && !(HS() && !Object.values(S.nm).some(Boolean))) S.dk.c.forEach((e, j) => { if (!S.nm[e] && j !== i) card(W, c, nH(j), R[e].n); }); };
  V.front = (c) => { if (i >= 0) card(W, c, { ...nH(0), x: d.x, y: d.y }, R[S.dk.c[i]].n); c.save(); c.translate(L.x, L.y); c.rotate(T ? Math.PI * .25 : Math.PI * .3); c.fillStyle = '#3D4B45'; c.beginPath(); c.roundRect(r + 4, -9, held ? 74 : 44, 18, 9); c.fill(); c.restore(); lens(c, L.x, L.y, r, (q, D) => { if (k) q.drawImage(face(k).image, 130, 130, 250, 250, 0, 0, D, D); else { q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(0, 0, D, D); } }, !shell.locked); };
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, R, UO, pos: { mP, sP, hP, boxP, knP, rP, qH, qS, uH, nH, loH, tP: (i) => { const h = trH(i); return at(h.x, .4, h.z); } } };   // 자동 점검용
