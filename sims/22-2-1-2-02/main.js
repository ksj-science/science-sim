// 용해도 차를 이용한 분리 — ① 소금과 모래 거르기 ② 재결정 ③ 그래프로 결정의 양 읽기 ④ 생활 속 분리 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, SUB, TOOL, MAIN, INK } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, Grains, GEO, heap, mound, beaker, bowl, dish, FunnelStand, HotPlate, thermometer, stream, Steam, Bubbles, mat, THREE } from '../../lib/lab3d.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked });
Object.assign(ART, {
  lr: svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  ud: svg(60, 60, '<path d="M30 12v36M18 22l12-12 12 12M18 38l12 12 12-12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
});
/* 용해도(g/물 100 g), 0~60 ℃ 10 ℃ 간격 */
const K = [13.3, 20.9, 31.6, 45.8, 63.9, 85.5, 110], CU = [14.3, 17.4, 20.7, 25, 28.5, 33.3, 40], NA = [35.7, 35.8, 36, 36.3, 36.6, 37, 37.3], sol = (A, T) => { const i = clamp(Math.floor(T / 10), 0, 5); return A[i] + (A[i + 1] - A[i]) * (T / 10 - i); }, curve = (A, hi = 200) => { const a = []; for (let T = 0; T <= 60 && sol(A, T) <= hi; T++) a.push([T, sol(A, T)]); return a; };
const MK = 30, MC = 1, CK = '#C2412D', CC = '#1C6AA3', CN = '#B4671F';   // ② 질산 칼륨 30 g + 황산 구리(Ⅱ) 1 g / 물 100 g
const LEFT = ['황산 구리(Ⅱ)', '둘 다 섞인 것', '질산 칼륨'], LEFTA = 2, HOW = ['0 ℃까지 식혀요', '물을 증발시켜요', '더 빠르게 저어요'], HOWA = 1;
const STEP = ['물에 녹이기', '거르기', '물 증발시키기'], SSH = [1, 2, 0], USE = [['원유에서 휘발유 얻기', 1], ['천일염을 깨끗한 소금으로', 0], ['탁한 술로 맑은 소주 만들기', 1], ['약의 재료를 재결정하기', 0], ['소금과 모래 나누기', 0], ['바닷물에서 마실 물 얻기', 1]];

const fresh = () => ({ g: 'g1', a: 0, f1: 0, hot: false, T: 10, cold: false, filt: false, left: -1, v: 100, read: false, how: -1, st: [0, 0, 0], us: Array(6).fill(0) });
let S = fresh(), spoken = '', an = 1, fa = 1, Tn = 10;   // an: ① 진행 중인 움직임 0~1, fa: ② 거르는 움직임
const wrong = () => sound.softLow(), crys = (T) => Math.max(0, MK - sol(K, T)), ph4 = () => (S.st.every(Boolean) && performance.now() > seen && !(HS() && !S.us.some(Boolean)) ? 1 : 0); let seen = 0;   // seen: 완성한 순서를 보여 주는 동안

/* ───────── 3D 기구(장면마다 자리를 바꿔 씀) ───────── */
const X1 = { J: -4.35, A: -2.45, F: .55, P: 3.35 }, X2 = { rig: -2.25, F: 1.45 }, X4 = [-3.2, -.1, 3], DY = .5, BLUE = '#4FA3E6', CLEAR = '#8CC8E2';
const J = lab.add(beaker(.5, 1.2, { liquid: '#8CCAE4' })), A = lab.add(beaker(.72, 1.5, { liquid: CLEAR })), R = lab.add(beaker(.6, 1.08, { liquid: CLEAR })), D = lab.add(dish(.95, .42, { liquid: CLEAR })), F = lab.add(new FunnelStand()), P = lab.add(new HotPlate(2)), B = lab.add(bowl(1.2, .66, { liquid: '#A5D4E6' })), C = lab.add(beaker(.66, 1.55, { liquid: BLUE })), Q3 = lab.add(beaker(1, 2, { liquid: CLEAR })), TH = lab.add(thermometer(2.15)), ST = lab.add(stream()), VP = lab.add(new Steam(12, .55)), BU = lab.add(new Bubbles(30, .62));
const SANDC = ['#C9A36A', '#B98D50', '#E0C28E', '#9A7340', '#D8B57C'], WH = ['#FFFFFF', '#F2F7FA', '#E6EFF4'], cm = { roughness: .3, emissive: 0x9FB3BC, emissiveIntensity: .28 };
const sand = new Grains(GEO.sand, 760, SANDC, { seed: 2, shadow: true }), salt = new Grains(GEO.salt, 300, WH, { seed: 7, mat: cm }), sandM = mound('#B98D50', .69); A.inside.add(sand, salt, sandM);
const resS = new Grains(GEO.sand, 520, SANDC, { seed: 4 }), resK = new Grains(GEO.needle, 210, WH, { seed: 8, flat: true, mat: cm }); F.res.add(resS, resK);
const dry = new Grains(GEO.salt, 330, WH, { seed: 11, mat: cm, shadow: true }); D.inside.add(dry);
const cr = new Grains(GEO.needle, 230, WH, { seed: 13, flat: true, mat: cm }), cp = new Float32Array(230); C.inside.add(cr);
const cr3 = new Grains(GEO.needle, 420, WH, { seed: 17, flat: true, mat: cm }); Q3.inside.add(cr3);
const ICE = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.27, .24, .27), mat(0xF1FAFF, { transparent: true, opacity: .72, roughness: .12 })); m.renderOrder = 3; m.userData = i; B.inside.add(m); return m; });
const PROPS = [J, A, R, D, F, P, B, C, Q3, TH, ST, VP, BU], show = (...l) => PROPS.forEach((m) => { m.visible = l.includes(m); });
const e3 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mixp = (a, b, f) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f });
let from = null;   // 놓은 자리(움직임의 시작)
/** 그릇 v가 to(입구 위)로 가서 따르고 home으로 돌아오는 움직임. t 0~1 → 따른 비율 */
function pourTo(v, t, st, to, home, L0) {
  const f = clamp((t - .28) / .42, 0, 1), H = v.H, lip = { x: to.x - .12, y: to.y + .3, z: 0 }; v.lv = f < 1 ? L0 : 0;
  if (t < .18) { const p = mixp(st, { x: lip.x - v.R, y: lip.y - H, z: 0 }, e3(t / .18)); v.put(p.x, p.y, p.z); }
  else if (t < .78) v.pour(lip.x, lip.y, 0, t < .28 ? H + (L0 - H) * e3((t - .18) / .1) : L0 - (L0 + 2.6) * f ** 1.4);
  else { const g = e3((t - .78) / .22); v.pour(lip.x, lip.y, 0, -2.6); const a = v.rotation.z, p = mixp({ x: v.position.x, y: v.position.y, z: 0 }, home, g); v.put(p.x, p.y, p.z); v.rotation.z = a * (1 - g); v.lv = 0; }
  ST.set(t > .29 && f < .97, lip.x + .05, lip.y, to.low, 0); return f;
}

/* ───────── 자리(화면 좌표) ───────── */
const tall = () => W.tall, LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), at = (x, y, z = 0) => lab.px(x, y, z);
const gbox = () => (tall() ? { x: 34, y: W.ty + 130, w: W.W - 68, h: W.H - W.ty - 190 } : { x: W.W * .54, y: W.top + 14, w: W.W * .46 - 34, h: W.H - W.top - 62 }), gbig = () => (tall() ? { x: 34, y: W.top + 16, w: W.W - 68, h: W.ty - W.top - 40 } : { x: 34, y: W.top + 14, w: W.W * .6, h: W.H - W.top - 62 });
const gr = () => ({ ...(S.g === 'g2' ? gbox() : gbig()), tMax: 60, lo: 0, hi: S.g === 'g2' ? 60 : 120, xStep: 10, yStep: S.g === 'g2' ? 10 : 20, xName: '온도(℃)', yName: '용해도(g/물 100 g)' });
function frame(snap) {   // 장면마다 카메라 틀
  const w = W.W, h = W.H, t = W.top; if (S.g === 'g1') lab.frame({ x: -.45, y: 1.62, w: 9.7, h: 4.5 }, { x: 10, y: t, w: w - 20, h: h - t - 40 }, { snap });
  if (S.g === 'g2') lab.frame({ x: -.3, y: 1.65, w: 7, h: 4.3 }, tall() ? { x: 10, y: t, w: w - 20, h: W.ty - t - 8 } : { x: 6, y: t, w: w * .53 - 12, h: h - t - 150 }, { snap });
  if (S.g === 'g3') lab.frame(S.read ? { x: 0, y: .75, w: 2.8, h: 1.9 } : { x: 0, y: 1, w: 3, h: 2.9 }, tall() ? { x: w * .1, y: S.read ? h - 170 : W.ty + 70, w: w * .8, h: S.read ? 130 : h - W.ty - 130 } : { x: w * .66, y: S.read ? h - 190 : t + 60, w: w * .32, h: S.read ? 150 : h - t - 110 }, { snap });
  if (S.g === 'g4') lab.frame({ x: 0, y: 1.5, w: 9.6, h: 3.7 }, { x: 10, y: t + 10, w: w - 20, h: h - t - (tall() ? 320 : 210) }, { snap });
}
W.onSize = () => { frame(true); lab.touch(600); };
const low = () => lab.u * 1.5, T1 = () => (S.a === 0 ? at(X1.A, 1.6) : S.a === 1 ? at(X1.F, F.mouth) : at(X1.P, DY + .5)), H1 = () => (S.a === 0 ? at(X1.J, .6, .5) : S.a === 1 ? at(X1.A, .75) : at(X1.F, .54));
const bkH = () => at(X2.rig, 1.45), funT = () => at(X2.F, F.mouth), sl = () => ({ x0: W.W * (tall() ? .16 : .06), x1: W.W * (tall() ? .84 : .47), y: tall() ? W.ty + 40 : W.H - 84 }), slX = (T) => sl().x0 + (sl().x1 - sl().x0) * T / 60, kn = () => ({ x: slX(S.T), y: sl().y });
const c2 = (i) => { const w = tall() ? 210 : Math.min(190, W.W * .14), h = 54; return { x: tall() ? W.W / 2 + (i - 1) * (w + 16) : W.W * .265 + (i - 1) * (w + 12), y: tall() ? W.ty + 46 : W.H - 84, w, h }; }, resT = () => at(X2.F, 2.2);
const hd = () => { const q = W.graphXY(gr()); return { x: q.X(20), y: q.Y(S.v) }; }, cH = (i) => { const w = 320, h = 56; return tall() ? { x: W.W / 2, y: W.ty + 128 + i * 68, w, h } : { x: W.W * .82, y: W.top + Math.max(152, 160 * W.k) + i * 72, w: Math.min(w, W.W * .3), h }; }, qS = () => ({ ...cH(0), y: cH(0).y - 80 });
const sS = (i) => { const w = tall() ? 196 : 270; return { x: at(X4[i], 0).x, y: W.H - (tall() ? 220 : 170), w, h: 58 }; }, sH = (j) => ({ ...sS(j), x: W.W / 2 + (j - 1) * (tall() ? 240 : 330), y: W.H - (tall() ? 110 : 72) });
const bin = (i) => { const k = W.k, m = tall() ? 18 : W.W * .06, w = (W.W - m * 2 - 26) / 2; return { x: m + i * (w + 26), y: W.top + 18 * k, w, h: (tall() ? W.H * .62 : W.H * .66) - W.top - 6 * k }; }, binC = (i) => { const b = bin(i); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }, uH = (i) => { const w = tall() ? 330 : 300, n = tall() ? 2 : 3; return { x: W.W / 2 + ((i % n) - (n - 1) / 2) * (w + 24), y: (tall() ? W.H * .62 + 90 : W.H - 164 * W.k) + Math.floor(i / n) * 74, w, h: 56 }; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const kH = (dx, t) => H(kn, () => ({ x: clamp(kn().x + dx * W.W, sl().x0, sl().x1), y: kn().y }), t);
const MISSIONS = [
  { id: 'water', tab: 'g1', label: '물붓기', text: '소금과 모래가 섞였어요. 물을 부으면 어떻게 될까요?', ok: () => S.a >= 1 && an >= 1 || S.a > 1, hint: () => H(H1, T1, '물을 혼합물이 든 비커 위로 끌어요') },
  { id: 'filter', tab: 'g1', label: '거르기', text: '비커를 거름 장치로 끌어 걸러 보세요. 거름종이에는 무엇이 남나요?', ok: () => S.a >= 2 && an >= 1 || S.a > 2, hint: () => H(H1, T1, '비커를 깔때기 위로 끌어요') },
  { id: 'dry', tab: 'g1', label: '증발시키기', text: '거른 액체는 맑아요. 소금은 어디로 갔을까요? 증발 접시에 부어 가열해 보세요', ok: () => S.a >= 3 && an >= 1, hint: () => H(H1, T1, '거른 액체를 전열기 위의 접시로 끌어요') },
  { id: 'hot', tab: 'g2', label: '모두녹이기', text: '질산 칼륨에 황산 구리(Ⅱ)가 조금 섞였어요. 온도를 높여 모두 녹여 보세요', ok: () => S.hot, hint: () => kH(.12, '손잡이를 오른쪽으로 끌며 바닥에 남은 고체를 살펴봐요') },
  { id: 'cold', tab: 'g2', label: '식히기', text: '이제 0 ℃까지 식혀 보세요. 무엇이 생기나요?', ok: () => S.cold, hint: () => kH(-.16, '손잡이를 왼쪽 끝까지 끌며 비커 바닥을 살펴봐요') },
  { id: 'filt', tab: 'g2', label: '결정거르기', text: '비커를 거름 장치로 끌어 결정을 걸러 내세요', ok: () => S.filt && fa >= 1, hint: () => H(bkH, funT, '비커를 깔때기 위로 끌어요') },
  { id: 'left', tab: 'g2', label: '결정의정체', text: '거름종이에 남은 결정은 무엇일까요? 카드를 놓아 보세요', ok: () => S.left === LEFTA, hint: () => look(() => { const q = W.graphXY(gr()); return { x: q.X(30), y: q.Y(48) }; }, '점선은 넣은 양이에요. 0 ℃에서 용해도 곡선이 같은 색 점선보다 아래로 내려간 물질을 찾아요') },
  { id: 'read', tab: 'g3', label: '결정의양', text: '60 ℃ 물 100 g에 질산 칼륨 100 g을 녹이고 20 ℃로 식혔어요. 점을 끌어 결정이 몇\u00a0g 생길지 재 보세요', ok: () => S.read, hint: () => H(hd, () => ({ x: hd().x, y: hd().y + 80 * W.k }), '점을 아래로 끌어 20 ℃에서 녹아 있을 수 있는 양까지 내려요') },
  { id: 'how', tab: 'g3', label: '소금얻기', text: '소금(염화 나트륨)의 곡선을 보세요. 소금물에서 소금을 얻으려면 어떻게 할까요?', ok: () => S.how === HOWA, hint: () => look(() => { const q = W.graphXY(gr()); return { x: q.X(30), y: q.Y(sol(NA, 30)) }; }, '온도가 낮아질 때 녹을 수 있는 소금의 양이 얼마나 줄어드는지 곡선에서 읽어 봐요') },
  { id: 'step', tab: 'g4', label: '소금정제', text: '천일염에는 흙이 조금 섞여 있어요. 깨끗한 소금을 얻는 순서대로 카드를 놓아 보세요', ok: () => S.st.every(Boolean), hint: () => look(() => sS(0), '소금과 모래를 나누던 순서를 떠올려, 첫 칸부터 놓아요') },
  { id: 'use', tab: 'g4', label: '예나누기', text: '어떤 물질의 특성을 이용한 분리일까요? 카드를 알맞은 상자에 넣어 보세요', ok: () => S.us.every(Boolean), hint: () => look(() => uH(Math.max(0, S.us.indexOf(0))), '끓여서 나온 기체를 모으나요, 아니면 물에 녹이거나 결정을 만드나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 소금과 모래', name: '소금과 모래' }, { id: 'g2', tab: '2 재결정', name: '재결정' }, { id: 'g3', tab: '3 결정의 양', name: '결정의 양' }, { id: 'g4', tab: '4 생활 속으로', name: '생활 속으로' }];
const shell = new StageShell({
  unit: '22-2-1-2-02', title: '용해도 차를 이용한 분리', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ crystal: S.read ? '68 g' : '', uses: S.us.filter(Boolean).length + '/6' }),
  snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, saltSand: ['섞여 있음', '물 부음', '거름', '증발시킴'][S.a], temperature: Math.round(S.T), firstCrystalT: S.f1, crystals: +(S.hot ? crys(S.T) : 0).toFixed(1), filtered: S.filt, residue: S.left < 0 ? '' : LEFT[S.left], readMass: Math.round(100 - S.v), saltMethod: S.how < 0 ? '' : HOW[S.how], steps: S.st.filter(Boolean).length, uses: S.us.filter(Boolean).length });
  lab.touch(600); shell.check();
}
const KEYS = { g1: ['a'], g2: ['f1', 'hot', 'T', 'cold', 'filt', 'left'], g3: ['v', 'read', 'how'], g4: ['st', 'us'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  W.deskTall = { g1: .58, g2: .5, g3: .56, g4: .56 }[S.g]; W.size(); lab.home(); frame(true); cp.fill(0); from = null;
  if (S.left !== LEFTA) S.left = -1; if (S.how !== HOWA) S.how = -1; spoken = ''; an = fa = 1; Tn = S.T; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.a === 3 && an >= 1) return say('g1', '소금은 물에 녹고 모래는 녹지 않아요. 이 <b>용해도 차</b>로 두 물질을 나누었어요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.left === LEFTA) return say('g2', '녹였다가 식혀 순수한 결정을 얻는 방법이 <b>재결정</b>이에요. 걸러 낸 물에는 황산 구리(Ⅱ)와 남은 질산 칼륨이 녹아 있어요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.how === HOWA) return say('g3', '온도에 따라 용해도가 <b>크게 달라지는</b> 물질은 식혀서, 거의 그대로인 물질은 물을 증발시켜 얻어요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.us.every(Boolean)) return say('g4', '섞인 물질의 어떤 <b>특성이 다른지</b> 알면, 알맞은 분리 방법을 고를 수 있어요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, y, t, ms); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), any = (N, f) => { for (let i = 0; i < N; i++) { const r = f(i); if (r) return r; } return null; };
  if (S.g === 'g1') return an < 1 || S.a > 2 ? null : it('go', H1(), lab.u * .85);
  if (S.g === 'g2') { if (!S.cold) return it('kn', kn(), 54); if (!S.filt) return it('bk', bkH(), lab.u * .95); return fa < 1 || S.left === LEFTA ? null : any(3, (i) => box('l' + i, c2(i))); }
  if (S.g === 'g3') return !S.read ? it('hd', hd(), 54) : S.how === HOWA ? null : any(3, (i) => box('h' + i, cH(i)));
  return !ph4() ? any(3, (j) => (S.st[SSH[j]] ? null : box('s' + SSH[j], sH(j)))) : any(6, (i) => (S.us[i] ? null : box('u' + i, uH(i))));
}
function setT(v) { S.T = clamp(v, 0, 60); if (S.hot && !S.cold && !S.f1 && crys(S.T) > .3) { S.f1 = Math.round(S.T); const q = at(X2.rig + .5, 3.1); hi(q.x, Math.max(q.y, W.top + 70), '결정이 보이기 시작했어요. 지금 온도를 그래프에서 찾아봐요', 3000); } if (!S.hot && crys(S.T) <= 0) { S.hot = true; sound.chime(); push(); } }
function move(d) { if (d.n === 'kn') { const s = sl(); setT((d.x - s.x0) / (s.x1 - s.x0) * 60); } if (d.n === 'hd') { const q = W.graphXY(gr()); S.v = clamp((q.Y(0) - d.y) / (q.Y(0) - q.Y(100)) * 100, 0, 100); } }
function drop(d, cancel) {
  const n = d.n, i = +n[1], k = W.k; if (cancel) return; shell.clearBubbles();
  if (n === 'go' && LEN(d, T1()) < low()) { from = heldAt(d, [J, A, R][S.a], S.a ? 0 : .5); next1(); } if (n === 'kn') endT(); if (n === 'bk' && LEN(d, funT()) < low()) { from = heldAt(d, C, 0); filt(); } if (n === 'hd') setV();
  if (n[0] === 'l' && Math.abs(d.x - resT().x) < 190 * k && Math.abs(d.y - resT().y) < 190 * k) left(i);
  if (/^h\d/.test(n)) { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) how(i); }
  if (n[0] === 's') for (let j = 0; j < 3; j++) { const q = sS(j); if (Math.abs(d.x - q.x) < q.w * .55 && Math.abs(d.y - q.y) < 70) { step(i, j); break; } }
  if (n[0] === 'u') [0, 1].forEach((b) => { const q = bin(b); if (d.x > q.x && d.x < q.x + q.w && d.y < q.y + q.h + 20 * k) use(i, b); });
  talk(); push();
}
const heldAt = (d, v, z) => { const p = lab.pick(d.x, d.y, z); return { x: p.x, y: Math.max(0, p.y - v.H / 2), z }; };
function next1() { if (an < 1 || S.a > 2) return; S.a++; an = 0; sound.soft(); }
function endT() { const q = at(X2.rig + .5, 3.1); q.y = Math.max(q.y, W.top + 70); if (!S.hot) return hi(q.x, q.y, '아직 녹지 않은 것이 남아 있어요'); if (!S.cold) { if (S.T < 3) { S.T = 0; S.cold = true; sound.chime(); } else if (crys(S.T) > .5) hi(q.x, q.y, '결정이 생겨요. 0 ℃까지 더 식혀 봐요'); } }
function filt() { S.filt = true; fa = 0; sound.soft(); }
function left(i) { S.left = i; if (i === LEFTA) sound.chime(); else { wrong(); hi(funT().x, funT().y + 90, '황산 구리(Ⅱ)는 0 ℃에서도 1 g이 모두 녹아요'); S.left = -1; } }
function setV() { const e = sol(K, 20); if (Math.abs(S.v - e) < 5) { S.v = e; S.read = true; sound.chime(); } else { wrong(); const p = hd(); hi(p.x + 120, p.y - 60, S.v > e ? '아직 곡선보다 위예요. 더 내려요' : '곡선보다 아래예요. 조금 올려요'); } }
function how(i) { S.how = i; if (i === HOWA) sound.chime(); else { wrong(); const q = cH(2); hi(q.x, q.y + 80, i === 0 ? '0 ℃에서도 용해도가 거의 그대로예요' : '저으면 더 빨리 녹을 뿐이에요'); S.how = -1; } }
function step(i, j) { if (i === j) { S.st[i] = 1; if (S.st.every(Boolean)) seen = performance.now() + 3200; sound.chime(); } else { wrong(); hi(sS(j).x, sS(j).y + 44, i < j ? '이 일은 더 앞에서 해야 해요' : j === 0 ? '흙과 소금이 섞인 채로는 할 수 없어요' : '이 일을 하기 전에 해야 할 일이 있어요'); } }
function use(i, b) { if (b === USE[i][1]) { S.us[i] = 1; sound.ding(); } else { wrong(); hi(binC(b).x, bin(b).y + bin(b).h - 34 * W.k, b ? '끓여서 나온 기체를 모으는 방법일까요?' : '물에 녹는 정도가 달라서 나뉜 것일까요?'); } }
function key() {
  if (S.g === 'g1') next1();
  else if (S.g === 'g2') { if (!S.hot) setT(40); else if (!S.cold) { S.T = 0; endT(); } else if (!S.filt) filt(); else if (fa >= 1 && S.left !== LEFTA) { key.l = ((key.l ?? -1) + 1) % 3; left(key.l); } }
  else if (S.g === 'g3') { if (!S.read) { key.v = !key.v; S.v = key.v ? 60 : 32; setV(); } else if (S.how !== HOWA) { key.h = ((key.h ?? -1) + 1) % 3; how(key.h); } }
  else if (!ph4()) { const i = S.st.indexOf(0); if (i < 0) { seen = 0; return; } key.s = !key.s; step(i, key.s && i < 2 ? i + 1 : i); } else { const i = S.us.indexOf(0); if (i >= 0) { key.u = !key.u; use(i, key.u ? 1 - USE[i][1] : USE[i][1]); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
let live = false;
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = !!d; frame(); PROPS.forEach((m) => { if (m.halo) m.halo.visible = false; }); ({ g1, g2, g3, g4 })[S.g](V, dt, d, k); kit.end(); W.V = V; lab.render(dt, live); };
const tag = (id, x, y, z, cls, t, dy = 0) => { const p = at(x, y, z); kit.label(id, p.x, p.y + dy, cls, t); };
const drop1 = (V, d, T) => V.rings.push({ ...T, r: Math.max(34, lab.u * .4), hot: LEN(d, T) < low() });
/* 소금과 모래 더미: wet 0~1 물에 잠김, gone 0~1 따라 나감 */
function setMix(wet, gone, muddy) {
  const n = sand.n, m = Math.round(n * (1 - gone * .97)), h = .4 - .12 * wet;
  for (let i = 0; i < n; i++) { const p = heap(sand.u[i], .66, h); sand.at(i, p[0], p[1], p[2], i < m && gone < .995 ? .032 : 0); } sand.flush(); sandM.set(gone > .5 ? 0 : h * .82 * (1 - gone));
  salt.visible = !muddy && wet < .98; if (salt.visible) { for (let i = 0; i < salt.n; i++) { const u = salt.u[i], p = heap(u, .64, .42), l = clamp(wet * 1.5 - u[3] * .5, 0, 1); salt.at(i, p[0], p[1] + .02 + Math.sin(l * 3.1) * .3 * u[2], p[2], .024 * (1 - l)); } salt.flush(); }
}
const setDry = (f) => { dry.visible = f > 0; if (f > 0) { for (let i = 0; i < dry.n; i++) { const u = dry.u[i], r = Math.sqrt(u[0]) * .74, a = u[1] * TAU; dry.at(i, Math.cos(a) * r, .035 + (r / .95) ** 2 * .27 + u[2] * .05 * (1 - r), Math.sin(a) * r, .03 * clamp(f * 1.8 - u[3] * .8, 0, 1)); } dry.flush(); } };
const setRes = (g, f, h, s) => { g.visible = f > 0; if (f > 0) { for (let i = 0; i < g.n; i++) { const p = F.cone(g.u[i], h); g.at(i, p[0], p[1], p[2], i < g.n * f ? s : 0); } g.flush(); } };
const cone = (f, col) => { F.liquid.visible = f > .01; if (f > .01) { F.liquid.color(col); F.liquid.lv = F.by + .1 + .6 * f; } };
let k1 = '';
function g1(V, dt, d) {
  if (an < 1) { an = Math.min(1, an + dt * [0, .3, .26, .15][S.a]); live = true; if (an >= 1) { sound.chime(); talk(); push(); } }
  const a = S.a, h = kit.held('go'), t = an, Jh = { x: X1.J, y: 0, z: .5 }, Ah = { x: X1.A, y: 0, z: 0 }, Rh = { x: X1.F, y: 0, z: 0 }, hold = (v, z) => { const p = heldAt(d, v, z); v.put(p.x, p.y, p.z); };
  show(J, A, R, D, F, P); F.position.x = X1.F; P.position.set(X1.P, 0, 0); D.put(X1.P, DY, 0); R.color(CLEAR); A.color(CLEAR); R.scale.setScalar(1); A.put(Ah.x, 0, 0); R.put(Rh.x, 0, 0); J.put(Jh.x, 0, Jh.z); J.lv = a ? 0 : .92; ST.visible = false; VP.visible = BU.visible = false; F.drip(false);
  let wet = a > 1 ? 1 : 0, gone = a > 2 ? 1 : 0, rl = a > 2 ? .68 : 0, dl = 0, sa = 0, cn = 0;
  if (a === 1) { const f = t < 1 ? pourTo(J, t, from || Jh, { x: X1.A, y: 1.5, low: .5 }, Jh, .92) : 1; A.lv = f * .66; wet = clamp((t - .36) / .6, 0, 1); }
  else if (a === 2) { const f = t < 1 ? pourTo(A, t, from || Ah, { x: X1.F, y: F.mouth, low: 2.1 }, Ah, .66) : 1; if (t >= 1) A.lv = 0; gone = f; const r = clamp((t - .36) / .6, 0, 1); rl = r * .68; cn = Math.min(f * 3, 1) * (1 - clamp((t - .72) / .24, 0, 1)); F.drip(t > .36 && t < .97, lab.t, rl); }
  else A.lv = 0;
  if (a === 3) { const q = t / .36, f = q < 1 ? pourTo(R, q, from || Rh, { x: X1.P, y: DY + .42, low: DY + .2 }, Rh, .68) : 1, hot = clamp((t - .36) / .1, 0, 1), ev = clamp((t - .46) / .5, 0, 1); rl = 0; dl = f * .33 * (1 - ev); sa = clamp((ev - .35) / .6, 0, 1); const on = t < 1 ? hot * (1 - clamp((t - .94) / .06, 0, 1)) : 0; P.heat(on); VP.position.set(X1.P, DY + .35, 0); VP.tick(dt, on); BU.position.set(X1.P, DY + .06, 0); BU.tick(dt, on * (dl > .05 ? 1 : 0), dl); } else P.heat(0);
  if (a !== 3 || t >= .36) R.lv = rl; D.lv = dl; if (h) hold([J, A, R][a], a ? 0 : .5);
  const kk = [a, wet.toFixed(3), gone.toFixed(3), sa.toFixed(3)].join(); if (kk !== k1) { k1 = kk; setMix(wet, gone); setRes(resS, gone, .56, .033); setDry(sa); } resK.visible = false; cone(cn, CLEAR);
  if (!shell.locked && an >= 1 && a < 3) [J, A, R][a].halo.visible = true;
  tag('n0', X1.A, 0, .75, 'name', a === 0 ? '소금 + 모래' : a === 1 ? (an < 1 ? '소금이 녹고 있어요' : '소금은 녹고 모래는 가라앉아요') : '빈 비커', 12); tag('n1', X1.F, 0, .75, 'name', '거름 장치', 12); tag('n2', X1.P, 0, .95, 'name', '증발 접시', 12);
  if (a === 0 && !h) tag('w', X1.J, 0, 1, 'name', '물', 14); if (a > 2 || a === 2 && an > .6) tag('r', X1.F - 1.25, 2.6, 0, 'pill', '모래'); if (a === 3 && t > .5) tag('s', X1.P, 2.15, 0, 'pill', an < 1 ? '물이 날아가요' : '소금');
  if (h) drop1(V, d, T1()); if (a === 0 && !h) kit.note('빈 곳을 끌면 돌려 보고, 두 번 누르면 처음 각도로 돌아와요');
}
let k2 = '';
function g2(V, dt, d, k) {
  if (Math.abs(S.T - Tn) > .02) { Tn += (S.T - Tn) * Math.min(1, dt * 5); live = true; } else Tn = S.T; if (fa < 1) { fa = Math.min(1, fa + dt * .27); live = true; if (fa >= 1) { sound.chime(); push(); } }
  const g = { ...gr(), series: [{ p: curve(K, 59), col: CK, name: '질산 칼륨', noend: true }, { p: curve(CU), col: CC, name: '황산 구리(Ⅱ)', noend: true }] }, Q = W.graphXY(g), x = crys(S.filt ? 0 : Tn), h = kit.held('bk'), li = d && d.n[0] === 'l' ? +d.n[1] : -1, ok = S.left === LEFTA, warm = Tn / 60, rx = X2.rig, Ch = { x: rx, y: DY + .05, z: 0 };
  show(P, B, C, F, R, TH); P.position.set(rx, 0, 0); F.position.x = X2.F; B.put(rx, DY, 0); B.lv = .5; B.L.u.uA.value = .34; C.L.u.uA.value = .56; B.L.u.uC.value.setRGB(.36 + .32 * warm, .66 - .06 * warm, .8 - .26 * warm); C.put(Ch.x, Ch.y, 0); C.lv = S.filt ? 0 : 1; R.put(X2.F, 0, 0); R.color(BLUE); R.lv = 0; ST.visible = VP.visible = BU.visible = false; F.drip(false); P.heat(S.filt ? 0 : S.T > Tn + .3 || S.T > 30 ? .8 : 0);
  ICE.forEach((m, i) => { const f = clamp(1 - Tn / 13, 0, 1), a = i * TAU / 8 + .2; m.visible = f > .02; m.scale.setScalar(.4 + .6 * f); m.position.set(Math.cos(a) * .93, .47 + Math.sin(lab.t * 1.3 + i) * .012 - (i % 3) * .03, Math.sin(a) * .93); m.rotation.set(.2 * Math.sin(i * 3), a * 1.7, .16 * Math.cos(i * 5)); });
  let gone = S.filt ? 1 : 0, cn = 0; if (S.filt) { if (fa < 1) { gone = pourTo(C, fa, from || Ch, { x: X2.F, y: F.mouth, low: 2.1 }, Ch, 1); const r = clamp((fa - .36) / .6, 0, 1); R.lv = r * .8; cn = Math.min(gone * 3, 1) * (1 - clamp((fa - .72) / .24, 0, 1)); F.drip(fa > .36 && fa < .97, lab.t, R.lv); } else R.lv = .8; }
  if (h) { const p = heldAt(d, C, 0); C.put(p.x, p.y, 0); } cone(cn, BLUE); TH.visible = !S.filt && !h; TH.position.set(rx + .3, Ch.y + .12, -.18); TH.rotation.z = -.13; TH.set(warm);
  if (Tn > 42 && !S.filt) { VP.position.set(rx, 1.7, .1); VP.tick(dt, (Tn - 42) / 25); live = true; }
  /* 결정: 식으면 물속에서 자라며 가라앉고, 데우면 그 자리에서 작아짐 */
  let mv = false; const hh = .08 + .034 * x, n = cr.n; for (let i = 0; i < n; i++) { const w = x > (i + .3) / n * 16.6 ? 1 : 0, o = cp[i]; if (o !== w) { cp[i] = w ? Math.min(1, o + dt * (.55 + cr.u[i][3] * .4)) : Math.max(0, o - dt * 2.4); mv = true; } }
  const kk = [x.toFixed(2), gone.toFixed(3)].join(); if (mv || kk !== k2) { k2 = kk; if (mv) live = true; for (let i = 0; i < n; i++) { const u = cr.u[i], p = heap(u, .54, hh), q = cp[i], fall = S.hot && x > (i + .3) / n * 16.6 ? (1 - e3(clamp(q * 1.5 - .5, 0, 1))) * (.8 - p[1]) * (.4 + .6 * u[2]) : 0; cr.at(i, p[0], p[1] + .03 + fall, p[2], i < n * (1 - gone) ? .03 * Math.min(1, q * 1.6) : 0); } cr.flush(); setRes(resK, gone, .56, .024); } resS.visible = false;
  if (S.cold && !S.filt && !shell.locked) C.halo.visible = true;
  V.back = (c) => {
    W.graph(g); c.setLineDash([7, 6]); c.lineWidth = 2.5; [[MK, CK], [MC, CC]].forEach((e) => { c.strokeStyle = e[1]; c.beginPath(); c.moveTo(Q.X(0), Q.Y(e[0])); c.lineTo(Q.X(60), Q.Y(e[0])); c.stroke(); }); c.setLineDash([]); const T = S.filt ? 0 : Tn, y1 = Math.min(MK, sol(K, T)); if (x > .05) { c.strokeStyle = 'rgba(194,65,45,.4)'; c.lineWidth = 12; c.beginPath(); c.moveTo(Q.X(T), Q.Y(MK)); c.lineTo(Q.X(T), Q.Y(y1)); c.stroke(); } [[y1, CK], [MC, CC]].forEach((e) => { c.fillStyle = e[1]; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(Q.X(T), Q.Y(e[0]), 9, 0, TAU); c.fill(); c.stroke(); });
    if (!S.cold) { const s = sl(), gg = c.createLinearGradient(s.x0, 0, s.x1, 0); gg.addColorStop(0, '#5FA3CB'); gg.addColorStop(1, '#E2672E'); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.roundRect(s.x0 - 34, s.y - 30, s.x1 - s.x0 + 68, 88, 30); c.fill(); c.lineCap = 'round'; c.strokeStyle = gg; c.lineWidth = 12; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y + .1); c.stroke(); c.fillStyle = INK; c.font = W.font(16); c.textAlign = 'center'; c.textBaseline = 'middle'; [0, 20, 40, 60].forEach((t) => c.fillText(t + ' ℃', slX(t), s.y + 42)); }
    if (S.filt && fa >= 1 && !ok && !HS()) LEFT.forEach((t, i) => { if (i !== li) card(W, c, c2(i), t); });
  };
  { const p = at(rx, 2.75); kit.label('T', p.x, Math.max(W.top + 6, p.y - 74), 'pill', `${Math.round(Tn)} ℃`); if (x > .5 && !S.filt) tag('c', rx, 3.02, 0, 'name', `<small>${S.hot ? '생긴 결정' : '녹지 않은 고체'}</small> ${x.toFixed(0)} g`); }
  kit.label('k', Q.X(53), Q.Y(MK) + 8, 'name', '<small>넣은 양</small> 30 g'); kit.label('u', Q.X(48), Q.Y(MC) - 40, 'name', '<small>넣은 양</small> 1 g'); kit.label('y', Q.X(24), Q.Y(9) - 14, 'name', `<small>녹아 있는 질산 칼륨</small> ${Math.min(MK, sol(K, S.filt ? 0 : Tn)).toFixed(0)} g`);
  if (ok) tag('r', X2.F - .1, 3.05, 0, 'pill', '질산 칼륨', -16); tag('b', X2.F, 0, .75, 'name', S.filt && fa >= 1 ? (ok ? '<small>녹아 있는 것</small> 질산 칼륨 13 g, 황산 구리(Ⅱ) 1 g' : '거른 액체') : '거름 장치', 8); tag('m', rx, 0, 1, 'name', S.filt ? '얼음물' : '물 100 g', 8);
  if (!S.cold) V.tools.push({ ...kn(), r: 30, art: 'lr', held: kit.held('kn') }); if (h) drop1(V, d, funT()); if (li >= 0) { V.front = (c) => card(W, c, { ...c2(0), x: d.x, y: d.y }, LEFT[li]); V.rings.push({ ...resT(), r: 46 * k, hot: Math.abs(d.x - resT().x) < 190 * k && Math.abs(d.y - resT().y) < 190 * k }); }
}
let k3 = '';
function g3(V, dt, d, k) {
  const p1 = S.read && !(HS() && S.how !== HOWA), g = { ...gr(), series: p1 ? [{ p: curve(K), col: CK, name: '질산 칼륨', noend: true }, { p: curve(NA), col: CN, name: '염화 나트륨', noend: true }] : [{ p: curve(K), col: CK, name: '질산 칼륨', noend: true }] }, Q = W.graphXY(g), n = 100 - S.v, hh = d && d.n[0] === 'h' && d.n !== 'hd' ? +d.n[1] : -1, ok = S.how === HOWA;
  if (p1) { show(P, D, ...(ok ? [VP] : [])); P.position.set(0, 0, 0); D.put(0, DY, 0); D.lv = ok ? .06 : .32; P.heat(ok ? .8 : 0); if (ok) { VP.position.set(0, DY + .3, 0); VP.tick(dt, .7); live = true; } }
  else { show(Q3); Q3.put(0, 0, 0); Q3.lv = 1.55; }
  const kk = [p1, ok, n.toFixed(1)].join(); if (kk !== k3) { k3 = kk; setDry(p1 && ok ? 1 : 0); const m = cr3.n * Math.min(1, n / 70); for (let i = 0; i < cr3.n; i++) { const p = heap(cr3.u[i], .86, .08 + n * .0125); cr3.at(i, p[0], p[1] + .03, p[2], i < m ? .03 : 0); } cr3.flush(); lab.touch(); }
  V.back = (c) => {
    W.graph(g); c.setLineDash([7, 6]); c.lineWidth = 2.5; c.strokeStyle = SUB; c.beginPath(); c.moveTo(Q.X(60), Q.Y(100)); c.lineTo(Q.X(20), Q.Y(100)); c.lineTo(Q.X(20), Q.Y(0)); c.stroke(); c.setLineDash([]); c.fillStyle = CK; c.beginPath(); c.arc(Q.X(60) - 2, Q.Y(100), 9, 0, TAU); c.fill(); if (n > .5) { c.strokeStyle = p1 ? MAIN : 'rgba(31,111,92,.5)'; c.lineWidth = 12; c.beginPath(); c.moveTo(Q.X(20), Q.Y(100)); c.lineTo(Q.X(20), Q.Y(S.v)); c.stroke(); }
    if (p1) { if (ok) card(W, c, qS(), HOW[HOWA], true); else { slot(c, qS(), hh >= 0); HOW.forEach((t, i) => { if (i !== hh) card(W, c, cH(i), t); }); } }
  };
  kit.label('a', Q.X(43), Q.Y(100) - 40, 'name', '<small>60 ℃에서 녹인 양</small> 100 g'); if (n > .5) kit.label('n', Q.X(20) - 74, Q.Y((100 + S.v) / 2) - 18, 'pill', `${Math.round(n)} g`);
  if (!p1) { tag('b', 0, 0, 1.1, 'name', '20 ℃ 물 100 g', 6); tag('c', 0, 2.1, 0, 'name', `<small>점선에서 점까지</small> ${Math.round(n)} g`, -46); V.tools.push({ ...hd(), r: 28, art: 'ud', held: kit.held('hd') }); } else kit.label('q', qS().x, qS().y - 70, 'name', '소금물에서 소금을 얻으려면'); if (p1 && !ok) tag('b', 0, 0, 1.1, 'name', '소금물', -14); if (ok) tag('b', 0, 0, 1.1, 'name', '소금', -14);
  if (hh >= 0) V.front = (c) => card(W, c, { ...cH(0), x: d.x, y: d.y }, HOW[hh]);
}
let k4 = '';
function g4(V, dt, d, k) {
  if (!ph4()) {
    const h = d && d.n[0] === 's' ? +d.n[1] : -1, s = S.st, l = []; if (s[0]) l.push(A); if (s[1]) l.push(F, R); if (s[2]) l.push(P, D, VP); show(...l);
    A.put(X4[0], 0, 0); A.lv = .75; A.color('#7FB6CE'); F.position.x = X4[1]; R.put(X4[1], 0, 0); R.color(CLEAR); R.lv = .62; F.liquid.visible = false; F.drip(false); P.position.set(X4[2], 0, 0); D.put(X4[2], DY, 0); D.lv = .07; P.heat(.8); if (s[2]) { VP.position.set(X4[2], DY + .3, 0); VP.tick(dt, .8); live = true; }
    if (k4 !== s.join()) { k4 = s.join(); setMix(1, .55, true); setRes(resS, 1, .45, .032); setDry(1); resK.visible = false; k1 = k2 = k3 = ''; }
    V.back = (c) => {
      [0, 1, 2].forEach((i) => { const q = sS(i), p = at(X4[i], 1.1), r = lab.u * .8; if (!s[i]) { c.setLineDash([12, 10]); c.lineWidth = 4; c.strokeStyle = 'rgba(84,101,93,.7)'; c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]); c.fillStyle = SUB; c.font = W.font(r * .7, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', p.x, p.y); } if (s[i]) card(W, c, q, STEP[i], true); else slot(c, q, h >= 0 && Math.abs(d.x - q.x) < q.w * .55 && Math.abs(d.y - q.y) < 70); if (i < 2) { const X = (q.x + sS(i + 1).x) / 2; c.fillStyle = INK; c.beginPath(); c.moveTo(X - 7, q.y - 9); c.lineTo(X + 8, q.y); c.lineTo(X - 7, q.y + 9); c.fill(); } });
      SSH.forEach((i, j) => { if (!s[i] && h !== i) card(W, c, sH(j), STEP[i]); });
    };
    [0, 1, 2].forEach((i) => kit.label('o' + i, at(X4[i], 0).x, W.top + 4, 'name', ['첫째', '둘째', '셋째'][i])); if (h >= 0) V.front = (c) => card(W, c, { ...sH(0), x: d.x, y: d.y }, STEP[h]); return;
  }
  show(); if (k4 !== 'use') { k4 = 'use'; lab.touch(400); } const h = d && d.n[0] === 'u' ? +d.n[1] : -1; V.back = (c) => { [0, 1].forEach((i) => { const b = bin(i), hot = h >= 0 && d.x > b.x && d.x < b.x + b.w && d.y < b.y + b.h + 20 * k; c.fillStyle = hot ? '#fff' : 'rgba(255,255,255,.78)'; c.strokeStyle = [MAIN, CC][i]; c.lineWidth = hot ? 7 : 4; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 24 * k); c.fill(); c.stroke(); let j = 0; USE.forEach((u, m) => { if (u[1] !== i) return; const y = b.y + 100 * k + (j++ + .5) * (b.h - 116 * k) / 3; if (S.us[m]) card(W, c, { x: b.x + b.w / 2, y, w: Math.min(320, b.w - 24), h: 54 }, u[0], true); }); }); USE.forEach((u, i) => { if (!S.us[i] && h !== i) card(W, c, uH(i), u[0]); }); };
  [0, 1].forEach((i) => kit.label('b' + i, binC(i).x, bin(i).y + 12 * k, 'pill', ['용해도 차', '끓는점 차'][i])); if (h >= 0) V.front = (c) => card(W, c, { ...uH(0), x: d.x, y: d.y }, USE[h][0]);
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, an: () => an, fa: () => fa, busy: () => an < 1 || fa < 1, SSH, USE, sol, K, pos: { H1, T1, kn, slT: (T) => ({ x: slX(T), y: sl().y }), bkH, funT, c2, resT, hd, atV: (v) => ({ x: hd().x, y: W.graphXY(gr()).Y(v) }), cH, qS, sS, sH, binC, uH } };   // 자동 점검용
