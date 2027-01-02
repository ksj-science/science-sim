// 달의 위상 변화 — ① 공과 전등 ② 지구에서 본 달 ③ 붙임딱지 ④ 까닭 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { MAIN, TOOL } from '../../lib/heat-world.js';
import '../../lib/stage-icons.js';
import { Space3D, THREE, dir } from '../../lib/space3d.js';
import { SkyWorld } from '../../lib/sky-world.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const TAU = Math.PI * 2, D = Math.PI / 180, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new SkyWorld(cv), P8 = [0, 1, 2, 3, 4, 5, 6, 7];
const POS = ['가', '나', '다', '라', '마', '바', '사', '아'], NAME = ['삭', '초승달', '상현달', '', '보름달(망)', '', '하현달', '그믐달'], NAMED = [0, 1, 2, 4, 6, 7], MONTH = 29.5, norm = (a) => ((a % 360) + 360) % 360, dA = (a) => norm(a + 180) - 180;
const ORDER = [4, 1, 6, 3, 0, 7, 2, 5], NORDER = [6, 4, 1, 0, 7, 2];   // 붙임딱지·이름표를 늘어놓는 차례(섞음)
const LIT = ['자리에 따라 달라진다', '언제나 절반이다', '공 전체이다'], WHY = ['지구 그림자가 달을 가려서', '달의 크기가 달라져서', '햇빛 받는 반쪽을 보는 방향이 달라져서'], FEAST = [['설날', '음력 1월 1일', 0], ['추석', '음력 8월 15일', 4]];

/* ───────── 상태 ───────── */
const fresh = () => ({ g: 'g1', lamp: false, th1: 0, seen: [], lit: 0, litN: 0, eye: false, th2: 0, turn: 0, full: false, fq: false, card: [], name: [], miss: 0, tries: 0, th4: 0, sh: 0, why: 0, whyN: 0, feast: [], feastN: 0 });
let S = fresh(), spoken = '', vis = 0, flash = 0;
const K = () => ({ g1: 'th1', g2: 'th2', g4: 'th4' })[S.g], th = () => (K() ? S[K()] : 0), idx = (a) => Math.round(norm(a) / 45) % 8, on = (a, i) => Math.abs(dA(a - i * 45)) < .5, inOrder = (o) => P8.filter((i) => o.includes(i));

/* ───────── 3D: 위에서 비스듬히 본 태양·지구·달(또는 교실의 전등·카메라·공) ───────── */
const OR = .56, PR = .95, SX = 1.3, SP = new Space3D(1.62), BV = new Space3D(1.12), GPS = SP.add(new THREE.Group()), GRM = SP.add(new THREE.Group()), RAY = SP.rays(), VRAY = BV.rays(0, 3.4); SP.amb.intensity = .22; BV.amb.intensity = .16;
const msh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; }, st = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }), bas = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, ...o });
const SUN3 = SP.sun(.13); SUN3.position.x = SX; SUN3.children[2].visible = false; const EA = SP.earth(.125); EA.pin.visible = false; GPS.add(SUN3, EA);
const BALLS = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => ['moon', 'foam'].map((_, k) => SP.ball(k === 1))), VB = [BV.ball(false), BV.ball(true)];
const ORB = msh(new THREE.TorusGeometry(OR, .0035, 8, 140), bas(0xFFFFFF, { opacity: .55 })); ORB.rotation.x = Math.PI / 2; const ORG = SP.add(new THREE.Group()); ORG.add(ORB);
const HALF = SP.add(new THREE.Group()); HALF.add(msh(new THREE.SphereGeometry(1.1, 36, 24, 0, Math.PI), bas(0x4FA8FF, { opacity: .42, side: THREE.DoubleSide })), msh(new THREE.TorusGeometry(1.1, .05, 8, 60), bas(0x7CC4FF, { opacity: 1, depthWrite: true })));   // 지구에서 보이는 반쪽(+z 쪽)
const SHD = msh(new THREE.CylinderGeometry(.075, .125, 1.02, 40, 1, true), bas(0x02040C, { opacity: .62, side: THREE.DoubleSide }), -.51); SHD.rotation.z = Math.PI / 2; const SHR = [0, 1].map((i) => { const e = msh(new THREE.TorusGeometry(i ? .075 : .125, .003, 6, 50), bas(0xAABEE6, { opacity: .8 }), i ? -1.02 : -.02); e.rotation.y = Math.PI / 2; return e; }), SHL = [-1, 1].map((k) => { const a = new THREE.Vector3(-.02, 0, k * .125), b = new THREE.Vector3(-1.02, 0, k * .075), e = msh(new THREE.CylinderGeometry(.0025, .0025, a.distanceTo(b), 6), bas(0xAABEE6, { opacity: .7 })); e.position.copy(a).add(b).multiplyScalar(.5); e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return e; }), SHG = SP.add(new THREE.Group()); SHG.add(SHD, ...SHR, ...SHL);
/* 교실: 책상, 카메라, 받침대에 세운 공, 전등 */
const FY = -.3, CAMG = new THREE.Group(), LAMP = new THREE.Group(), STK = msh(new THREE.CylinderGeometry(.012, .012, 1, 10), st(0xB08A5A)), STB = msh(new THREE.CylinderGeometry(.07, .08, .025, 30), st(0x7A5B38)), BEAM = msh(new THREE.CylinderGeometry(.62, .12, 1.95, 40, 1, true), bas(0xFFE9B0, { opacity: .1, side: THREE.DoubleSide }), SX - 1.1); BEAM.rotation.z = Math.PI / 2;
{ const top = msh(new THREE.CylinderGeometry(1.04, 1.04, .05, 80), st(0x8A6A46, { roughness: .8 }), 0, FY - .03); top.scale.x = 1.3; top.position.x = .18; GRM.add(top); CAMG.add(msh(new THREE.BoxGeometry(.17, .15, .2), st(0xE6EBE8)), msh(new THREE.BoxGeometry(.08, .04, .09), st(0x5B6770), 0, .09)); const ln = msh(new THREE.CylinderGeometry(.052, .06, .1, 30), st(0x39434A), .13); ln.rotation.z = Math.PI / 2; const gl = msh(new THREE.CylinderGeometry(.043, .043, .012, 30), st(0x5FA8D8, { emissive: 0x2A5F88, roughness: .15 }), .184); gl.rotation.z = Math.PI / 2; const vw = msh(new THREE.ConeGeometry(.12, OR - .24, 30, 1, true), bas(0x8CC8FF, { opacity: .18, side: THREE.DoubleSide }), .19 + (OR - .24) / 2); vw.rotation.z = Math.PI / 2; CAMG.add(ln, gl, vw); GRM.add(CAMG); [0, 1, 2].forEach((i) => { const a = i * 2.1, e = msh(new THREE.CylinderGeometry(.01, .01, .27, 8), st(0x39434A), Math.cos(a) * .05, -.19, Math.sin(a) * .05); e.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * -.35); GRM.add(e); });
  const hd = msh(new THREE.CylinderGeometry(.13, .07, .2, 40, 1, true), st(0xD96A34, { side: THREE.DoubleSide }), 0), bl = msh(new THREE.SphereGeometry(.085, 30, 20), new THREE.MeshBasicMaterial({ color: 0xFFF3CF }), -.02), bk = msh(new THREE.CylinderGeometry(.07, .05, .1, 30), st(0x39434A), .14), pl = msh(new THREE.CylinderGeometry(.016, .016, .28, 10), st(0x39434A), .08, -.16), bs = msh(new THREE.CylinderGeometry(.1, .11, .03, 36), st(0x39434A), .08, FY); hd.rotation.z = bk.rotation.z = Math.PI / 2; LAMP.add(hd, bl, bk, pl, bs); LAMP.position.x = SX + .02; GRM.add(LAMP, BEAM, STK, STB); }
let yaw = 0, pit = 48; const INC = .33, oy = (a) => (S.g === 'g4' ? -Math.cos(a * D) * INC : 0), o3 = (a) => dir(a, OR, oy(a));   // ④에서는 달이 도는 길을 기울여, 보름달이 지구 그림자 위로 지나감(실제 기울기 약 5°를 크게 나타냄)

/* ───────── 자리 ───────── */
const lay = () => {
  const t = W.tall, w = W.W, h = W.H, y0 = W.top + 4;
  if (t) { const R = Math.min(w * .355, (h - y0) * .3), x = R * 1.1 + 16, by = y0 + R * 1.86 + 12; return { x, y: y0 + R * .93, R, px: 16, pw: w - 32, py: by, ph: h - by - 40 }; }
  const R = Math.min(w * .22, (h - y0 - 44) / 1.86), x = R * 1.11 + 18, px = x + R * 1.52; return { x, y: y0 + (h - y0 - 44) / 2, R, px, pw: w - px - 20, py: y0, ph: h - y0 - 44 };
};
const cam = () => { const q = lay(), v = SP.view; v.x = q.x; v.y = q.y; v.R = q.R; v.yaw = yaw; v.pitch = pit; SP.place(); return q; };
const at = (a, k, y = 0) => { cam(); return SP.P(dir(a, k, y)); }, orb = (a = th()) => { cam(); return SP.P(o3(a)); }, mr = () => { cam(); return SP.px(o3(th()), .09); }, sr = () => lay().R * .135, slot = (i) => at(i * 45, PR, oy(i * 45)), sunP = () => at(0, SX), eP = () => at(0, 0);
const win = () => { const q = lay(), r = Math.min(q.pw * .3, q.ph * (W.tall ? .3 : .27)); return { x: q.px + q.pw / 2, y: q.py + r + (W.tall ? 44 : 52), r }; };
const home = () => { const q = lay(); return { x: q.px + q.pw / 2, y: q.py + q.ph * .42 }; };
const sticker = (j) => { const q = lay(), n = 4, r = Math.min(q.pw / 11, q.ph / 7.5, 54), y = q.py + q.ph * .5 + (Math.floor(j / n) - .5) * r * 2.7; return { x: q.px + q.pw / 2 + (j % n - 1.5) * r * 2.6, y, r }; };
const stack = (n, w0, down = 0) => (i) => { const q = lay(), w = Math.min(q.pw - 10, w0), h = 52; return { x: q.px + q.pw / 2, y: q.py + (W.tall ? 156 : q.ph * .36) + down + i * (h + (W.tall ? 12 : 18)), w, h }; };
const nameAt = (j) => { const q = lay(), w = Math.min(170, (q.pw - 40) / 3); return { x: q.px + q.pw / 2 + (j % 3 - 1) * (w + 16), y: q.py + q.ph * .5 + (Math.floor(j / 3) - .5) * 76, w, h: 52 }; };
const litAt = stack(3, 330), whyAt = stack(3, 440), feastAt = stack(2, 300), ansAt = () => { const q = lay(); return { x: q.px + q.pw / 2, y: q.py + (W.tall ? 92 : q.ph * .17), w: Math.min(q.pw - 10, 440), h: 58 }; };

/* ───────── 틀 ───────── */
let shell;
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (f, t, x) => kit.hint(f, t, x), look = (f, text) => ({ target: '#scene', point: kit.at(f), action: 'look', text }), fwd = (x, s = 45) => () => H(orb, () => orb(th() + s), x);
const MISSIONS = [
  { id: 'lamp', tab: 'g1', label: '전등', text: '어두운 교실이에요. 공은 달, 전등은 태양이에요. 전등을 끌어 빈자리에 놓아 보세요', ok: () => S.lamp, hint: () => H(home, sunP, '전등을 점선 동그라미로 끌어요') },
  { id: 'visit8', tab: 'g1', label: '사진8장', text: '공을 끌어 카메라 둘레를 한 바퀴 돌며, 여덟 곳에서 사진을 찍어 보세요', ok: () => S.seen.length === 8, hint: fwd('공을 화살표 방향으로 둥글게 끌어요') },
  { id: 'lit', tab: 'g1', label: '빛받는쪽', text: '여덟 자리의 공을 비스듬히 내려다본 모습이에요. 공에서 전등 빛을 받는 부분은 얼마만큼인가요?', ok: () => S.lit === 2, hint: () => look(() => orb(90), '여덟 공의 밝은 부분을 견주어 봐요. 그다음 알맞은 카드를 빈칸에 놓아요') },
  { id: 'seen', tab: 'g2', label: '지구의눈', text: '이제 진짜 달이에요. 눈을 끌어 지구에 놓고, 지구에서 달을 바라보세요', ok: () => S.eye, hint: () => H(home, eP, '눈을 가운데 지구로 끌어요') },
  { id: 'lap', tab: 'g2', label: '한달', text: '달을 끌어 지구 둘레를 한 바퀴 공전시켜 보세요. 지구에서 본 달은 어떻게 달라지나요?', ok: () => S.turn >= 360, hint: fwd('달을 화살표 방향으로 둥글게 끌어요') },
  { id: 'full', tab: 'g2', label: '보름달', text: '지구에서 둥근 보름달이 보이려면, 달은 어디에 있어야 할까요? 달을 끌어 놓아 보세요', ok: () => S.full, hint: () => look(win, '달을 옮기며 이 창에서 둥근 달을 찾아요') },
  { id: 'fq', tab: 'g2', label: '상현달', text: '이번에는 오른쪽이 둥근 반달(상현달)이 보이는 곳에 달을 놓아 보세요', ok: () => S.fq, hint: () => look(win, '달을 옮기며 이 창에서 오른쪽만 밝은 반달을 찾아요') },
  { id: 'cards', tab: 'g3', label: '붙임딱지', text: '붙임딱지를 끌어, 여덟 자리마다 지구에서 본 달의 모양을 붙여 보세요', ok: () => S.card.length === 8, hint: () => look(() => sticker(ORDER.findIndex((i) => !S.card.includes(i))), '붙임딱지를 하나 골라요. 그 모양으로 보이는 자리를 찾아 빈칸에 붙여요') },
  { id: 'names', tab: 'g3', label: '이름', text: '달의 이름표를 끌어 알맞은 모양에 붙여 보세요', ok: () => S.name.length === 6, hint: () => look(() => nameAt(NORDER.findIndex((i) => !S.name.includes(i))), '이름표를 하나 골라 알맞은 모양의 달에 붙여요') },
  { id: 'shadow', tab: 'g4', label: '그림자', text: '달 모양은 지구 그림자 때문에 바뀔까요? 달을 (나), (다)로 끌어 그림자가 닿는지 보세요', ok: () => S.sh >= 3, hint: () => H(orb, () => orb(S.sh & 1 ? 90 : 45), '달을 (나), (다) 자리로 끌어요') },
  { id: 'after', tab: 'g4', label: '까닭', text: '그렇다면 달의 모양이 달라져 보이는 까닭은 무엇일까요?', ok: () => S.why === 3, hint: () => look(ansAt, '알맞은 카드를 골라 이 빈칸에 놓아요') },
  { id: 'feast', tab: 'g4', label: '명절', text: '음력 날짜는 달의 모양을 따라요. 설날과 추석에 달은 어디에 있을까요? 카드를 끌어 놓아 보세요', ok: () => S.feast.length === 2, hint: () => look(() => feastAt(S.feast.includes(0) ? 1 : 0), '안쪽에 적힌 음력 날짜를 보고, 카드를 알맞은 달에 놓아요') },
];
const GROUPS = [{ id: 'g1', tab: '1 공과 전등', name: '공과 전등' }, { id: 'g2', tab: '2 지구와 달', name: '지구에서 본 달' }, { id: 'g3', tab: '3 붙임딱지', name: '달의 위상' }, { id: 'g4', tab: '4 까닭', name: '달라지는 까닭' }];
shell = new StageShell({
  unit: '22-1-7-2-03', title: '달의 위상 변화', version: 2, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 붙임딱지: `${S.card.length}/8`, 틀린횟수: S.miss, 이름: `${S.name.length}/6` }), snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const a = Math.round(norm(th())), i = idx(a);
  if (!shell.locked) window.SimBridge.setState({ tab: ['model', 'orbit', 'stickers', 'reason'][G.indexOf(S.g)], angleDeg: a, position: POS[i], phaseName: on(a, i) ? NAME[i] : '', litPercent: Math.round((1 - Math.cos(a * D)) * 50), daysAfterNew: Math.round(a / 360 * MONTH * 10) / 10, visited: inOrder(S.seen).map((k) => POS[k]).join(), cardsPlaced: S.card.length, cardMistakes: S.miss, namesPlaced: S.name.length, predictionAfter: ['', ...WHY][S.why], taskFull: S.full, taskFirstQuarter: S.fq, showSeenHalf: S.eye, showShadow: S.g === 'g4' });
  shell.check();
}
const KEYS = { g1: ['lamp', 'th1', 'seen', 'lit'], g2: ['eye', 'th2', 'turn', 'full', 'fq'], g3: ['card', 'name'], g4: ['th4', 'sh', 'why', 'feast'] };
function go(g) { kit.end_(true); if (shell.groupDone(g)) { const f = fresh(); KEYS[g].forEach((k) => { S[k] = f[k]; }); } S.g = g; enter(); }
function enter() { if (S.g === 'g4') pit = Math.min(pit, 48); spoken = ''; W.setMode('night'); vis = th(); shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.lit === 2) return say('g1', '공은 늘 <b>전등을 향한 절반</b>이 밝아요. 카메라에서는 그 절반이 자리마다 다르게 보여요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.fq) return say('g2', '달은 약 한 달에 한 바퀴 <b>시계 반대 방향으로 공전</b>해요. 그동안 지구에서 본 모양이 달라져요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.name.length === 6) return say('g3', '달의 모양(<b>위상</b>)은 삭 → 초승달 → 상현달 → 보름달 → 하현달 → 그믐달 → 삭으로 되풀이돼요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.feast.length === 2) return say('g4', '달이 공전하면 <b>태양, 지구, 달의 위치</b>가 달라져서, 지구에서 보이는 달의 모양이 달라져요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, d = kit.d; kit.begin(); if (d && shell.locked) kit.end_(true);
  vis += dA(th() - vis) * Math.min(1, dt * 14); flash = Math.max(0, flash - dt * 2.5); const q = lay(); V.back = (c) => plan(c, q); panel(V, q, d); V.front = (c) => front(c, q, d); kit.end(); W.V = V;
};
function plan(c, q) {   // 비스듬히 내려다본 3D 장면
  const { R } = q, one = S.g === 'g1', lit = !one || S.lamp, quizL = one && S.seen.length === 8 && S.lit !== 2 && !HS(), blind = quizL || (S.g === 'g2' && S.turn >= 360 && !S.fq && !HS()), feastT = S.g === 'g4' && S.why === 3, ring = quizL || S.g === 'g3' || (S.g === 'g4' && S.sh >= 3 && S.why === 3), hv = S.eye && S.g !== 'g1' && S.g !== 'g3' && !ring;   // blind: 사진을 치우고 스스로 찾는 때
  cam(); GPS.visible = !one; GRM.visible = one; SHG.visible = S.g === 'g4'; RAY.intensity = lit ? 3.4 : 0; SP.amb.intensity = one ? (lit ? .5 : .9) : .22; LAMP.visible = BEAM.visible = one && S.lamp; CAMG.rotation.y = vis * D; CAMG.children[4].visible = !ring; ORG.rotation.z = S.g === 'g4' ? -Math.atan(INC / OR) : 0; ORG.scale.x = S.g === 'g4' ? 1 / Math.cos(ORG.rotation.z) : 1; EA.spin.rotation.y = .6;
  BALLS.forEach((p, i) => { const on_ = i === 8 ? !ring : ring, a = i === 8 ? vis : i * 45; p.forEach((m, k) => { m.visible = on_ && k === +one; m.position.copy(o3(a)); m.scale.setScalar(i === 8 ? .09 : quizL ? .1 : .078); m.rotation.y = (a + 180) * D; }); }); STK.visible = STB.visible = one && !ring; STK.scale.y = -FY - .07; STK.position.copy(dir(vis, OR, FY / 2 - .035)); STB.position.copy(dir(vis, OR, FY + .01));
  HALF.visible = hv; if (hv) { const p = o3(vis); HALF.position.copy(p); HALF.scale.setScalar(.09); HALF.lookAt(0, 0, 0); } SP.draw(c, W.d, `${S.g}|${vis.toFixed(2)}|${ring}|${quizL}|${lit}|${hv}`);
  const e = eP(), s_ = sunP(); if (lit) { if (!one) for (let i = 0; i < 3; i += 2) { const z = (i - 1) * .27, a = SP.P(SX - .19, 0, z), b = SP.P(SX - .33, 0, z); W.arrow(a.x, a.y, b.x, b.y, 6, '#FFC27A'); } const p = SP.P(SX, one ? FY : -.13, 0); W.text(one ? '전등' : '태양', s_.x, p.y + 16, 16, '#fff'); }
  if (S.g === 'g4' && !feastT) { const p = SP.P(-.74, -.09, .1); W.text('지구 그림자', p.x, p.y + 10, 15, '#C9D6F2', 'center', 600); }
  if (one) { const p = SP.P(0, .14, -.06); W.text('카메라', p.x, p.y - 10, 15, '#fff', 'center', 600); } else { W.text('지구', e.x, e.y + SP.px(new THREE.Vector3(), .125) + 14, 15, '#fff', 'center', 600); if (hv) { const a = SP.P(dir(vis, .14)), b = SP.P(o3(vis).multiplyScalar(.84)); c.strokeStyle = 'rgba(140,203,255,.75)'; c.lineWidth = 2; c.setLineDash([6, 7]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); } }
  // 여덟 자리
  const pf = (p) => { const s = sr() * 1.13; c.beginPath(); c.roundRect(p.x - s, p.y - s, s * 2, s * 2, 7); }, ph = one ? S.seen : S.g === 'g2' ? P8.filter((i) => S.turn >= i * 45 - .5 && S.eye) : S.g === 'g3' ? S.card : P8, mo = orb(vis);
  P8.forEach((i) => { const p = slot(i), o = orb(i * 45), l = at(i * 45, i % 4 === 2 ? OR - .15 : OR - .24); if (!ring && Math.hypot(o.x - mo.x, o.y - mo.y) > mr() + 4) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(o.x, o.y, 4, 0, TAU); c.fill(); }
    W.text(feastT ? `약 ${Math.floor(i * MONTH / 8) + 1}일` : `(${POS[i]})`, l.x, l.y, 16, '#DCE6FA', 'center', 600); if (blind) return; if (ph.includes(i)) { pf(p); c.fillStyle = '#060B1A'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); W.moon(p.x, p.y, sr() * .88, i * 45, { ball: one }); } else if (S.g !== 'g4') { c.strokeStyle = 'rgba(200,215,245,.55)'; c.lineWidth = 2.5; c.setLineDash([6, 6]); pf(p); c.stroke(); c.setLineDash([]); }
    if ((S.g === 'g3' && S.name.includes(i)) || (S.g === 'g4' && NAME[i])) { const s = i % 4 === 2; (s ? NAME[i].split(' ') : [NAME[i]]).forEach((q, k, l) => W.text(q, p.x + (s ? sr() * 1.13 + 9 : 0), p.y + (s ? (k - (l.length - 1) / 2) * 18 : i === 1 ? -sr() * 1.13 - 13 : sr() * 1.13 + 14), 16, '#fff', s ? 'left' : 'center')); }; });
  if (!ring && lit && (S.g !== 'g2' || S.eye)) { const f = (t) => { const a = vis + 13 + t * 24; return SP.P(dir(a, OR + .13, oy(a) * 1.2)); }; c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 14; i++) { const p = f(i / 14); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke(); const a = f(1), b = f(.88), t = Math.atan2(a.y - b.y, a.x - b.x), h = 13; c.beginPath(); [[0, h], [2.4, h * .8], [-2.4, h * .8]].forEach(([k, z], i) => { const x = a.x + Math.cos(t + k) * z, y = a.y + Math.sin(t + k) * z; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.fill(); }
}
function view(c, one) {   // 카메라·지구에서 본 모습
  const v = win(), r = v.r; c.fillStyle = '#060B1A'; c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke();
  if (one) { c.save(); c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.clip(); c.fillStyle = '#4A3E32'; c.fillRect(v.x - 4, v.y + r * .6, 8, r); c.restore(); }
  if (one || S.eye) { VB[0].visible = !one; VB[1].visible = one; VRAY.position.set(Math.sin(vis * D) * 5, 0, -Math.cos(vis * D) * 5); VB[0].rotation.y = -Math.PI / 2; Object.assign(BV.view, { x: v.x, y: v.y, R: r * .68, yaw: 0, pitch: 0 }); BV.place(); BV.draw(c, W.d, `${one}|${vis.toFixed(2)}`); } if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash * .7})`; c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.fill(); }
}
const quiz = () => (S.g === 'g1' && S.seen.length === 8 && !(HS() && S.lit !== 2) ? { a: LIT, at: litAt, k: 'lit', ok: 2 } : S.g === 'g4' && S.sh >= 3 && S.why !== 3 && !HS() ? { a: WHY, at: whyAt, k: 'why', ok: 3 } : null), quizN = () => { const q = quiz(); return q && S[q.k] !== q.ok ? q : null; }, feasting = () => S.g === 'g4' && S.why === 3 && S.feast.length < 2 && !HS();
function panel(V, q, d) {
  const x = q.px + q.pw / 2, v = win(), Q = quiz(), one = S.g === 'g1', ty = v.y - v.r - 44, by = v.y + v.r + 14, i = idx(vis);
  if (one && !Q) { if (!S.lamp) tool(V, 'lamp', 'lamp', '전등', d); else kit.label('w', x, ty, 'name', '카메라로 찍은 공'), kit.label('n', x, by, 'pill', `사진 ${S.seen.length}/8장`); }
  if (S.g === 'g2') { if (!S.eye) tool(V, 'eye', 'eye', '관측자의 눈', d); else { kit.label('w', x, ty, 'name', '지구에서 본 달'); const a = S.turn < 360 ? clamp(vis, 0, 360) : on(vis, i) ? i * 45 : norm(vis); kit.label('n', x, by, 'pill', `삭에서 ${Math.round(a / 360 * MONTH)}일 뒤`); if (S.turn < 360) kit.label('n2', x, by + 54, 'name', a < 1 ? '<b>삭</b>: 밝은 쪽이 지구 반대편을 향해 보이지 않아요' : '밝은 쪽은 햇빛을 받는 쪽, 파란 반쪽은 지구에서 보이는 쪽이에요'); } }
  if (S.g === 'g3' && !(HS() && S.name.length < 6)) kit.label('w', x, q.py + (W.tall ? 4 : q.ph * .08), 'name', S.card.length < 8 ? '지구에서 본 달 붙임딱지' : S.name.length < 6 ? '달의 이름' : '달의 위상');
  if (S.g === 'g4') { if (S.sh < 3) { kit.label('w', x, ty, 'name', '지구에서 본 달'); kit.label('n', x, by, 'pill', on(vis, 4) ? '보름달이 그림자 위로 비껴 지나가요' : on(vis, 1) || on(vis, 2) ? '그림자가 달에 닿았나요? 달의 모양은 어떤가요?' : '달을 옮겨 보세요'); } else if (feasting()) kit.label('w', x, feastAt(0).y - 86, 'name', '우리나라의 명절'); }
  if (Q) kit.label('w', x, ansAt().y - 72, 'name', one ? '빛을 받는 부분은' : '달의 모양이 달라져 보이는 까닭은');
  kit.note(W.tall && (Q || (S.g === 'g2' && S.eye && S.turn < 360)) ? '' : S.g === 'g4' ? '달이 도는 길은 조금 기울어 있어서, 보름달도 보통은 지구 그림자의 위나 아래로 지나가요. 기울기는 실제보다 크게 나타냈어요.' : S.g === 'g1' ? '비스듬히 내려다본 교실이에요. 빈 곳을 끌면 돌려 볼 수 있어요. 실제 전등 빛은 직접 바라보지 않아요.' : '북극 쪽 위에서 비스듬히 본 모습이에요. 빈 곳을 끌면 돌려 볼 수 있어요. 크기와 거리는 실제와 달라요.');
}
function tool(V, id, art, name, d) { const h = kit.held(id), p = h ? d : home(), t = id === 'lamp' ? sunP() : eP(); V.rings.push({ x: t.x, y: t.y, r: id === 'lamp' ? W.tr * .9 : lay().R * .16, hot: h && kit.near(d.x, d.y, t, W.tr * 1.6) }); V.tools.push({ x: p.x, y: p.y, art, held: h }); if (!h) kit.label(id, p.x, p.y + W.tr + 8, 'name', name); }
const canMoon = () => (S.g === 'g1' ? S.lamp && S.seen.length < 8 : S.g === 'g2' ? S.eye && !S.fq : S.g === 'g4' && S.sh < 3);
function front(c, q, d) {
  const one = S.g === 'g1', Q = quiz(), h = (n) => d && d.n === n;
  if ((one && S.lamp && !Q) || (S.g === 'g2' && S.eye) || (S.g === 'g4' && S.sh < 3)) view(c, one);
  if (canMoon()) { const o = orb(vis); c.strokeStyle = TOOL; c.lineWidth = h('moon') ? 9 : 7; c.beginPath(); c.arc(o.x, o.y, mr() + 9, 0, TAU); c.stroke(); }
  if (Q) { const a = ansAt(), done = S[Q.k] === Q.ok; if (done) W.tag(a, Q.a[Q.ok - 1], false, MAIN); else { c.fillStyle = 'rgba(255,255,255,.35)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.roundRect(a.x - a.w / 2, a.y - a.h / 2, a.w, a.h, a.h / 2); c.fill(); c.stroke(); c.setLineDash([]); Q.a.forEach((t, i) => { if (!h('q' + i)) W.tag(Q.at(i), t); }); } }
  if (S.g === 'g3') { const D8 = (o, i, held) => { c.fillStyle = '#0B1326'; c.beginPath(); c.arc(o.x, o.y, o.r + 5, 0, TAU); c.fill(); W.moon(o.x, o.y, o.r, i * 45); c.strokeStyle = TOOL; c.lineWidth = held ? 8 : 6; c.beginPath(); c.arc(o.x, o.y, o.r + 6, 0, TAU); c.stroke(); };
    if (S.card.length < 8) { ORDER.forEach((i, j) => { if (!S.card.includes(i) && !h('c' + j)) D8(sticker(j), i); }); if (d && d.n[0] === 'c') D8({ x: d.x, y: d.y, r: sticker(0).r }, ORDER[+d.n[1]], true); }
    else if (S.name.length < 6 && !HS()) { NORDER.forEach((i, j) => { if (!S.name.includes(i) && !h('n' + j)) W.tag(nameAt(j), NAME[i]); }); if (d && d.n[0] === 'n') W.tag({ ...nameAt(0), x: d.x, y: d.y }, NAME[NORDER[+d.n[1]]], true); } }
  if (S.g === 'g4' && S.why === 3) { FEAST.forEach((f, i) => { if (S.feast.includes(i)) { const p = slot(f[2]); W.text(f[0], p.x, p.y - sr() * 1.13 - 15, 19, '#FFD9A8'); } else if (feasting() && !h('f' + i)) W.tag(feastAt(i), `${f[0]} (${f[1]})`); }); }
  if (d && Q && d.n[0] === 'q') W.tag({ ...Q.at(0), x: d.x, y: d.y }, Q.a[+d.n[1]], true); if (d && d.n[0] === 'f') { const f = FEAST[+d.n[1]]; W.tag({ ...feastAt(0), x: d.x, y: d.y }, `${f[0]} (${f[1]})`, true); }
}

/* ───────── 끌기 ───────── */
function pick(x, y) { const p = pickT(x, y); if (p) return p; const q = lay(); return Math.hypot((x - q.x) / 1.4, y - q.y) < q.R * .95 && !(S.g === 'g1' && !S.lamp) ? { n: 'view', x, y, yaw, pit } : null; }
function pickT(x, y) {
  const at_ = (n, q, r) => (Math.hypot(x - q.x, y - q.y) < r ? { n, x: q.x, y: q.y } : null), bx = (n, o) => (Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.h / 2 + 5 ? { n, x: o.x, y: o.y } : null), any = (n, a, f) => { for (const i of a) { const r = f(n + i, i); if (r) return r; } return null; };
  if (S.g === 'g1' && !S.lamp) return at_('lamp', home(), W.tr * 1.2); if (S.g === 'g2' && !S.eye) return at_('eye', home(), W.tr * 1.2);
  const Q = quizN(); if (Q) { const r = any('q', [0, 1, 2], (n, i) => bx(n, Q.at(i))); if (r) return r; }
  if (S.g === 'g3') return S.card.length < 8 ? any('c', P8.filter((j) => !S.card.includes(ORDER[j])), (n, j) => at_(n, sticker(j), sticker(j).r + 12)) : any('n', NORDER.map((_, j) => j).filter((j) => !S.name.includes(NORDER[j])), (n, j) => bx(n, nameAt(j)));
  if (feasting()) return any('f', [0, 1].filter((i) => !S.feast.includes(i)), (n, i) => bx(n, feastAt(i)));
  return canMoon() ? at_('moon', orb(), Math.max(40, mr() * 2.4)) : null;
}
function move(d, x, y) {
  if (d.n === 'view') { yaw = clamp(d.yaw - (d.px - d.x0) * .15, -16, 16); pit = clamp(d.pit + (d.py - d.y0) * .2, 40, S.g === 'g4' ? 50 : 80); return; }
  if (d.n !== 'moon') return; const q = cam(); if (Math.hypot(x - q.x, y - q.y) < q.R * .13) return; let a = 0; if (S.g === 'g4') { let m = 1e9; for (let i = 0; i < 360; i++) { const p = SP.P(o3(i)), e = Math.hypot(p.x - x, p.y - y); if (e < m) { m = e; a = i; } } } else { const o = SP.ray(x, y); if (!o) return; a = Math.atan2(-o.z, o.x) / D; } turn(dA(a - th()));
}
function turn(da) {   // 달(공)을 da만큼 공전. 자리 가까이에서는 딱 맞음
  const g = S.g, k = K(), o = S[k], free = g === 'g2' && S.turn >= 360; let n = o + da;
  if (g === 'g2' && !free) { if (n < -4 && o === 0) shell.bubble(orb(0).x, orb(0).y + 50, '화살표 방향으로 끌어 보세요', 1600); n = clamp(n, 0, 360); } const s = Math.round(n / 45) * 45; if (Math.abs(n - s) < 5) n = s; if (n === o) return;
  const lo = Math.min(o, n) - .01, hi = Math.max(o, n) + .01; for (let m = Math.ceil(lo / 45); m * 45 <= hi; m++) { const i = ((m % 8) + 8) % 8; if (m * 45 !== o) sound.tock(); if (g === 'g1' && !S.seen.includes(i)) { S.seen = [...S.seen, i]; flash = 1; sound.shutter ? sound.shutter() : sound.ding(); push(); } if (g === 'g4') { if (i === 1) S.sh |= 1; if (i === 2) S.sh |= 2; } }
  S[k] = n; if (g === 'g2' && !free) { S.turn = Math.max(S.turn, n); if (S.turn >= 360) { S.th2 = 0; push(); } } else S[k] = norm(n);
}
function drop(d, cancel) {
  const n = d.n; if (n === 'view') return; if (n === 'moon') { settle(); return void push(); } if (cancel) return void sound.softLow(); const j = +n[1];
  if (n === 'lamp') { if (kit.near(d.x, d.y, sunP(), W.tr * 1.8)) lamp(); else sound.softLow(); return; } if (n === 'eye') { if (kit.near(d.x, d.y, eP(), W.tr * 1.8)) eye(); else sound.softLow(); return; }
  if (n[0] === 'q') { const a = ansAt(); if (Math.abs(d.x - a.x) < a.w / 2 && Math.abs(d.y - a.y) < a.h) answer(j); else sound.softLow(); return; }
  let b = -1, m = lay().R * .27; P8.forEach((i) => { const e = Math.min(Math.hypot(d.x - slot(i).x, d.y - slot(i).y), Math.hypot(d.x - orb(i * 45).x, d.y - orb(i * 45).y) + 12); if (e < m) { m = e; b = i; } }); if (b < 0) return void sound.softLow();
  if (n[0] === 'c') stick(j, b); else if (n[0] === 'n') label(j, b); else feast(j, b);
}
function settle() { if (S.g !== 'g2' || S.turn < 360) return; const a = S.th2; if (!S.full) { if (Math.abs(dA(a - 180)) < 8) { S.th2 = 180; S.full = true; sound.chime(); shell.bubble(win().x, win().y + win().r + 128, '태양의 반대쪽에 있을 때, 밝은 반쪽이 모두 보여요', 3000); } } else if (Math.abs(dA(a - 90)) < 8) { S.th2 = 90; S.fq = true; shell.clearBubbles(); sound.chime(); talk(); } }
function lamp() { S.lamp = true; S.seen = [0]; flash = 1; sound.on ? sound.on() : sound.ding(); push(); }
function eye() { S.eye = true; sound.whoosh(); push(); }
function answer(i) { const Q = quizN(); if (!Q) return; S[Q.k] = i + 1; S[Q.k + 'N']++; if (i + 1 === Q.ok) { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); const a = ansAt(); shell.bubble(a.x, a.y + 36, Q.k === 'lit' ? '여덟 공의 밝은 부분을 견주어 보세요' : i ? '달의 크기는 늘 같아요. 모양만 달라져 보여요' : '(나), (다)에서 그림자가 달에 닿았나요?', 2600); } push(); }
const at8 = (i, t) => { const p = slot(i); sound.off(); shell.bubble(clamp(p.x, 170, W.W - 170), p.y + sr() + 8, t, 2600); };
function stick(j, b) { const i = ORDER[j]; S.tries++; if (S.card.includes(b)) { sound.softLow(); return; } if (i === b) { S.card = [...S.card, b]; shell.clearBubbles(); sound.ding(); } else S.miss++, at8(b, '지구에서 이 달을 바라보면, 밝은 반쪽이 어느 쪽에 얼마나 보일까요?'); push(); }
function label(j, b) { const i = NORDER[j]; S.tries++; if (i === b) { S.name = [...S.name, b]; shell.clearBubbles(); sound.ding(); talk(); } else at8(b, { 0: '삭은 달이 보이지 않을 때예요', 4: '보름달은 둥글게 보일 때예요' }[i] || (i < 4 ? '삭에서 보름달로 가는 동안에는 오른쪽이 밝아요' : '보름달에서 삭으로 가는 동안에는 왼쪽이 밝아요')); push(); }
function feast(j, b) { S.feastN++; if (FEAST[j][2] === b) { S.feast = [...S.feast, j]; shell.clearBubbles(); sound.chime(); talk(); } else at8(b, '동그라미 안쪽의 날짜와 카드의 음력 날짜를 견주어 보세요'); push(); }
function key() {
  if (S.g === 'g1') { if (!S.lamp) return lamp(); if (S.seen.length < 8) return void turn(45); if (S.lit !== 2) answer([0, 2, 1][S.litN % 3]); }
  else if (S.g === 'g2') { if (!S.eye) return eye(); if (S.fq) return; turn(45); settle(); push(); }
  else if (S.g === 'g3') { if (S.card.length < 8) { const b = P8.find((i) => !S.card.includes(i)), L = P8.filter((j) => !S.card.includes(ORDER[j])); stick(L[S.tries % L.length], b); } else if (S.name.length < 6) { const b = NAMED.find((i) => !S.name.includes(i)), L = NORDER.map((_, j) => j).filter((j) => !S.name.includes(NORDER[j])); label(L[S.tries % L.length], b); } }
  else if (S.sh < 3) { turn(45); push(); } else if (S.why !== 3) answer(S.whyN % 3); else if (feasting()) { const j = S.feast.includes(0) ? 1 : 0; feast(j, [2, 0, 4][S.feastN % 3]); }
}
W.onSize = () => { if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, ORDER, NORDER, SP, view: () => [yaw, pit], pos: { lay, orb, sunP, eP, home, slot, sticker, nameAt, litAt, whyAt, feastAt, ansAt } };   // 자동 점검용
