// 대륙 이동설 — ① 대륙 퍼즐 ② 화석·빙하의 흔적 잇기 ③ 지구본에서 산맥 잇기·시간 흐르기 (A안, 3D 실험대)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World, INK } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, blob } from '../../lib/lab3d.js';
import { PIECES, EV } from '../../lib/plates.js';
import { plateGlobe, piece, inside, tray, geo, spin } from '../../lib/plate-globe.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1;   // ts: 자동 점검용 빠르기
const MV = ['sa', 'ant', 'ind', 'aus'], N = { sa: '남아메리카', ant: '남극', ind: '인도', aus: '오스트레일리아', africa: '아프리카' }, AGE = 225, SC = 1.95, OX = .05, OZ = -.28;
const QZ = {
  fos: { t: ['두 대륙이 붙어 있었다', '바다를 헤엄쳐 건넜다', '두 곳에서 따로 생겨났다'], a: 0, w: ['', '메소사우루스는 강과 호수에 살던 작은 동물이에요. 넓은 바다를 건너기는 어려워요', '똑같은 생물이 멀리 떨어진 곳에서 따로 생겨나기는 어려워요'] },
  sea: { t: ['태평양', '대서양', '인도양'], a: 1, w: ['태평양은 아메리카의 서쪽에 있어요', '', '인도양은 아프리카의 동쪽에 있어요'] },
  why: { t: ['대륙이 움직인 증거가 없어서', '대륙을 움직이는 힘을 설명하지 못해서', '해안선이 전혀 맞지 않아서'], a: 1, w: ['증거는 앞에서 여러 가지 찾았어요', '', '남아메리카와 아프리카의 해안선은 잘 맞았어요'] },
};
const TK = { f: '화석', i: '빙하의 흔적' }, TH2 = { f: 'fossil', i: 'ice' };
const fresh = () => ({ g: 'g1', ps: {}, ft: {}, ev: '', gt: 0, fd: 0, id: 0, qf: -1, tm: 1, mt: 0, bk: 0, ts: 0, qs: -1, qw: -1 });
/* ps: 조각 자리, ft: 맞춘 조각, ev: 판에 놓은 증거(f·i), gt: 모은 정도, fd·id: 이은 증거, tm: 시각(0 판게아~1 지금), mt: 산맥 이음, bk: 판게아까지 되돌림, ts: 지금까지 흘려보냄 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ gz: { x: 0, y: 0 }, back: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), fitN = () => MV.filter((k) => S.ft[k]).length;

/* ───────── 3D ───────── */
const wake = () => { live = .4; lab.touch(500); };
const TR = lab.add(tray(8.1, 5.5)), P = {}; Object.keys(PIECES).forEach((k) => { P[k] = lab.add(piece(k, SC, .15, wake)); P[k].p = null; });
const GL = lab.add(plateGlobe(1.75, wake)); GL.scale.setScalar(1.12);
/* 증거: 조각에 붙는 표시 */
const mk = (col) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CircleGeometry(.21, 30), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), b = new THREE.Mesh(new THREE.CircleGeometry(.175, 30), new THREE.MeshBasicMaterial({ map: col, toneMapped: false })); a.rotation.x = b.rotation.x = -Math.PI / 2; b.position.y = .004; g.add(a, b); return g; };
const lizard = (c, q = 64) => { c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = q * .07; c.beginPath(); c.moveTo(q * .24, q * .4); c.quadraticCurveTo(q * .5, q * .3, q * .62, q * .52); c.quadraticCurveTo(q * .72, q * .72, q * .86, q * .6); c.stroke(); c.lineWidth = q * .04; for (const [x, y, a, b] of [[.4, .37, -.05, .17], [.46, .36, .06, -.16], [.58, .47, -.09, .15], [.62, .5, .1, -.13]]) { c.beginPath(); c.moveTo(q * x, q * y); c.lineTo(q * (x + a), q * (y + b)); c.stroke(); } c.fillStyle = '#fff'; c.beginPath(); c.ellipse(q * .2, q * .42, q * .08, q * .045, -.3, 0, 7); c.fill(); };
const leaf = (c, q = 64) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(q * .5, q * .16); c.quadraticCurveTo(q * .76, q * .46, q * .5, q * .84); c.quadraticCurveTo(q * .24, q * .46, q * .5, q * .16); c.fill(); c.strokeStyle = '#3F8A4A'; c.lineWidth = q * .035; c.beginPath(); c.moveTo(q * .5, q * .2); c.lineTo(q * .5, q * .8); for (let i = 0; i < 3; i++) { const y = q * (.42 + i * .12); c.moveTo(q * .5, y); c.lineTo(q * .4, y - q * .07); c.moveTo(q * .5, y); c.lineTo(q * .6, y - q * .07); } c.stroke(); };
const TM = tex(64, 64, (c) => { c.fillStyle = '#7A4FB0'; c.fillRect(0, 0, 64, 64); lizard(c); }), TG = tex(64, 64, (c) => { c.fillStyle = '#3F8A4A'; c.fillRect(0, 0, 64, 64); leaf(c); }), MF = [], MI = [];
const stick = (L, k, x, y, e, r = 0) => { e.position.set(x * SC, .185, -y * SC); e.rotation.y = r; P[k].add(e); L.push(e); };
EV.meso.forEach(([k, x, y]) => stick(MF, k, x, y, mk(TM))); EV.glosso.forEach(([k, x, y]) => stick(MF, k, x, y, mk(TG)));
const GC = EV.glacier.reduce((a, q) => [a[0] + q[1] / EV.glacier.length, a[1] + q[2] / EV.glacier.length], [0, 0]), aSh = new THREE.Shape([[-.3, -.045], [.08, -.045], [.08, -.12], [.3, 0], [.08, .12], [.08, .045], [-.3, .045]].map((q) => new THREE.Vector2(...q)));
EV.glacier.forEach(([k, x, y]) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.ShapeGeometry(aSh), new THREE.MeshBasicMaterial({ color: 0x1F6FB2, toneMapped: false })), b = new THREE.Mesh(new THREE.ShapeGeometry(aSh), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); b.scale.set(1.18, 1.5, 1); a.rotation.x = b.rotation.x = -Math.PI / 2; a.position.y = .005; g.add(a, b); stick(MI, k, x, y, g, Math.atan2(y - GC[1], x - GC[0])); });
/* 끌어다 놓는 증거 */
const ring = (g, r) => { const h = new THREE.Mesh(new THREE.RingGeometry(r, r + .07, 44), new THREE.MeshBasicMaterial({ color: 0xF2B138, toneMapped: false })); h.rotation.x = -Math.PI / 2; h.position.y = .012; g.ring = h; g.add(h, blob(r * 1.1)); g.p = new THREE.Vector3(); g.fresh = true; return g; };
const slab = tex(256, 180, (c, w, h) => { c.fillStyle = '#B9A98C'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(90,74,50,.18)' : 'rgba(255,250,235,.2)'; c.fillRect((i * 97) % w, (i * 53) % h, 5, 3); } c.save(); c.translate(24, -6); c.filter = 'none'; c.globalAlpha = 1; const q = 200; c.strokeStyle = '#4A3A28'; c.lineCap = 'round'; c.lineWidth = 7; c.beginPath(); c.moveTo(34, 84); c.quadraticCurveTo(100, 50, 128, 104); c.quadraticCurveTo(150, 146, 190, 116); c.stroke(); c.lineWidth = 3.5; for (let i = 0; i < 9; i++) { const x = 62 + i * 7; c.beginPath(); c.moveTo(x, 70 + Math.abs(i - 4)); c.lineTo(x - 5, 92 + i * 2); c.stroke(); } for (const [x, y, a, b] of [[64, 74, -14, 40], [72, 70, 16, -36], [118, 92, -20, 38], [124, 98, 26, -28]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + a, y + b); c.stroke(); } c.fillStyle = '#4A3A28'; c.beginPath(); c.ellipse(24, 90, 20, 9, -.35, 0, 7); c.fill(); c.restore(); });
const T0 = { f: (() => { const g = new THREE.Group(), e = new THREE.Mesh(new THREE.BoxGeometry(1.05, .16, .74), [mat(0x9C8B6C), mat(0x9C8B6C), new THREE.MeshStandardMaterial({ map: slab, roughness: .9 }), mat(0x9C8B6C), mat(0x9C8B6C), mat(0x9C8B6C)]); e.position.y = .1; e.castShadow = true; g.add(e); return ring(g, .72); })(), i: (() => { const g = new THREE.Group(), e = new THREE.Mesh(new THREE.DodecahedronGeometry(.42, 0), new THREE.MeshPhysicalMaterial({ color: 0xCFE9F5, roughness: .12, transparent: true, opacity: .9, clearcoat: 1, flatShading: true })); e.scale.set(1.15, .7, .9); e.position.y = .3; e.castShadow = true; g.add(e); return ring(g, .62); })() };
Object.values(T0).forEach((m) => lab.add(m));

/* ───────── 자리 ───────── */
const tH = (k) => (tall() ? { x: (k === 'f' ? -1 : 1) * 1.3, z: 4.1 } : { x: 5.2, z: k === 'f' ? -.4 : .6 });
const qH = (i) => { const w = tall() ? 480 : 350; return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 16), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 80 } : { ...qH(1), y: qH(1).y - 68 });
const TL = () => { const w = Math.min(W.W - 150, 780); return { x: W.W / 2 - w / 2, y: W.H - 74, w }; }, tP = (u) => { const t = TL(); return { x: t.x + t.w * u, y: t.y }; };
const nowP = (k) => { const q = PIECES[k].now; return { x: q[0], y: q[1], r: q[2] }; }, mid = (k) => { const b = PIECES[k].box; return [b[0], b[1]]; };
const tr2 = (t, x, y) => { const c = Math.cos(t.r), s = Math.sin(t.r); return [c * x - s * y + t.x, s * x + c * y + t.y]; }, w2 = (x, y, h = .16) => at(OX + x * SC, h, OZ - y * SC);
const cen = (k) => { const t = S.ft[k] ? { x: 0, y: 0, r: 0 } : S.ps[k] || nowP(k), [a, b] = tr2(t, ...mid(k)); return w2(a, b); }, home2 = (k) => w2(...mid(k)), brd = () => at(OX, .1, OZ), low = () => at(0, .2, 2.85), glL = () => ({ x: glP().x, y: glP().y + glR() * 1.02 }), glP = () => at(0, GL.ball.position.y * 1.12, 0), glR = () => 1.75 * 1.12 * lab.u;
const board = (x, y, h = .16) => { lab.pick(x, y, 0); const r = lab.ray.ray, t = (h - r.origin.y) / r.direction.y; return [(r.origin.x + r.direction.x * t - OX) / SC, -(r.origin.z + r.direction.z * t - OZ) / SC]; }, onDesk = (x, y, h = .4) => { const [a, b] = board(x, y, h); return { x: OX + a * SC, z: OZ - b * SC }; };
const Q = () => (S.g === 'g2' && S.fd && S.id && S.qf !== QZ.fos.a ? ['fos', 'qf'] : S.g === 'g3' && S.ts ? (S.qs !== QZ.sea.a ? ['sea', 'qs'] : S.qw !== QZ.why.a ? ['why', 'qw'] : null) : null), done2 = () => S.fd && S.id && S.qf === QZ.fos.a, done3 = () => S.ts && S.qs === QZ.sea.a && S.qw === QZ.why.a;
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p) => lab.frame(f, { x: 8, y: t + 6, w: w - 16, h: h - t - b }, { snap, pitch: p });
  if (S.g === 'g1') F(T ? { x: 0, y: 0, z: 0, w: 9.5, h: 6 } : { x: 0, y: 0, z: 0, w: 8.8, h: 5.1 }, T ? 130 : 46, .92);
  if (S.g === 'g2') { const q = Q() || done2(); F(T ? { x: 0, y: 0, z: q ? 0 : .8, w: 9.5, h: q ? 5.6 : 7.2 } : { x: 0, y: 0, z: 0, w: 12.4, h: 5.1 }, q ? (T ? 330 : 160) : T ? 120 : 124, .92); }
  if (S.g === 'g3') { const q = Q() || done3(); F({ x: 0, y: 2.35, z: 0, w: 5.2, h: 4.7 }, q ? (T ? 330 : 172) : T ? 260 : 166, .16); }
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const evH = (k) => () => (S.ev !== k ? H(() => at(tH(k).x, .3, tH(k).z), brd, '노란 고리가 있는 것을 지도 판 위로 끌어요') : H(() => tP(1 - S.gt), () => tP(0), '손잡이를 왼쪽 끝까지 끌어 대륙을 모아요'));
const MISSIONS = [
  { id: 'coast', tab: 'g1', label: '해안선맞추기', text: '남아메리카를 끌어 아프리카의 해안선에 맞추어 보세요', ok: () => !!S.ft.sa, hint: () => H(() => cen('sa'), () => home2('sa'), '남아메리카를 아프리카의 서쪽으로 끌어요') },
  { id: 'gond', tab: 'g1', label: '대륙퍼즐', text: '남극, 인도, 오스트레일리아도 끌어 모두 이어 보세요', ok: () => fitN() >= 4, hint: () => { const k = MV.find((q) => !S.ft[q]) || 'ant'; return H(() => cen(k), () => home2(k), '튀어나온 곳과 들어간 곳이 맞닿게 놓아요'); } },
  { id: 'fossil', tab: 'g2', label: '화석잇기', text: '같은 생물의 화석이 나온 곳은 어디일까요? 화석을 지도에 놓고, 대륙을 모아 보세요', ok: () => !!S.fd, hint: evH('f') },
  { id: 'ice', tab: 'g2', label: '빙하흔적', text: '이번에는 빙하의 흔적을 지도에 놓고, 대륙을 모아 빙하가 움직인 방향을 살펴보세요', ok: () => !!S.id, hint: evH('i') },
  { id: 'why', tab: 'g2', label: '화석의까닭', text: '바다 건너 두 대륙에서 메소사우루스 화석이 나온 까닭은 무엇일까요? 카드를 놓아 보세요', ok: () => S.qf === QZ.fos.a, hint: () => look(brd, '메소사우루스는 바다가 아니라 강과 호수에 살았어요') },
  { id: 'mount', tab: 'g3', label: '산맥잇기', text: '북아메리카와 유럽에 붉게 표시한 옛 산맥이 있어요. 시간을 되돌려 두 산맥을 살펴보세요', ok: () => !!S.bk, hint: () => H(() => tP(S.tm), () => tP(0), '손잡이를 왼쪽 끝까지 끌어 옛날로 가요') },
  { id: 'time', tab: 'g3', label: '시간흐르기', text: '이제 시간을 지금까지 흘려보내며, 하나로 모여 있던 대륙이 어떻게 갈라지는지 보세요', ok: () => !!S.ts, hint: () => H(() => tP(S.tm), () => tP(1), '손잡이를 오른쪽 끝까지 천천히 끌어요') },
  { id: 'sea', tab: 'g3', label: '새로생긴바다', text: '아메리카와 아프리카 사이가 벌어지며 생긴 바다는 무엇일까요? 카드를 놓아 보세요', ok: () => S.qs === QZ.sea.a, hint: () => look(glP, '지구본을 돌려 아메리카와 아프리카 사이의 바다를 찾아봐요') },
  { id: 'force', tab: 'g3', label: '남은숙제', text: '베게너의 대륙 이동설은 처음에 인정받지 못했어요. 까닭은 무엇일까요? 카드를 놓아 보세요', ok: () => S.qw === QZ.why.a, hint: () => look(glP, '대륙이 움직였다는 증거 말고 무엇을 더 설명해야 했을지 생각해 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 대륙 퍼즐', name: '대륙 퍼즐 맞추기' }, { id: 'g2', tab: '2 이동의 증거', name: '대륙 이동의 증거' }, { id: 'g3', tab: '3 움직이는 대륙', name: '판게아에서 지금까지' }];
const shell = new StageShell({
  unit: '22-2-2-3-01', title: '대륙 이동설', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ fitted: fitN() + '/4', evidence: [S.fd && '화석', S.id && '빙하', S.bk && '산맥'].filter(Boolean).join('·'), age: ageT(S.tm) }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, fitted: MV.filter((k) => S.ft[k]).map((k) => N[k]).join(', '), evidence: TK[S.ev] || '', gathered: Math.round(S.gt * 100), fossilJoined: !!S.fd, iceJoined: !!S.id, millionYearsAgo: Math.round(AGE * (1 - S.tm)), atlanticKm: gap(S.tm), mountainsJoined: !!S.bk });
  lab.touch(600); shell.check();
}
const KEYS = { g1: ['ps', 'ft'], g2: ['ev', 'gt', 'fd', 'id', 'qf'], g3: ['tm', 'bk', 'ts', 'qs', 'qw'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() { W.size(); lab.home(); frame(true); A = fr(); if (S.qf !== QZ.fos.a) S.qf = -1; if (S.g === 'g2' && !S.ev && S.fd && S.id) S.ev = 'f'; Object.values(P).forEach((m) => { m.p = null; }); Object.values(T0).forEach((m) => { m.fresh = true; }); GL.ball.rotation.set(0, 0, 0); A.yaw = S.g === 'g3' && !S.bk ? -.95 : -1.35; A.pit = S.bk ? .15 : .62; spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && fitN() >= 4) return say('g1', '멀리 떨어진 대륙의 <b>해안선</b>이 퍼즐처럼 맞아요. 옛날에 대륙이 붙어 있었다는 증거의 하나예요', '다음', () => go('g2'));
  if (S.g === 'g2' && done2()) return say('g2', '<b>화석</b>이 나온 곳과 <b>빙하의 흔적</b>이 대륙을 모으면 이어져요. 대륙이 움직였다는 증거예요', '다음', () => go('g3'));
  if (S.g === 'g3' && done3()) return say('g3', '하나로 모여 있던 큰 대륙 <b>판게아</b>가 갈라져 지금처럼 되었다는 것이 <b>대륙 이동설</b>이에요. 움직이는 힘은 나중에 밝혀졌어요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 2800) => { shell.clearBubbles(); shell.bubble(p.x, Math.max(p.y, W.top + 60), t, ms); };
const gap = (u) => Math.round(geo(-35.2, -5.8).applyQuaternion(spin('SA', u)).angleTo(geo(9.7, 4)) * 6371 / 100) * 100;
const ageT = (u) => { const m = Math.round(AGE * (1 - u) / 5) * 5; return !m ? '지금' : m >= 100 ? `약 ${Math.floor(m / 100)}억 ${m % 100 ? (m % 100) * 100 + '만 ' : ''}년 전` : `약 ${m * 100}만 년 전`; };

/* ───────── 사건 ───────── */
function fit(k) { S.ft[k] = 1; delete S.ps[k]; sound[fitN() >= 4 ? 'chime' : 'ding'](); if (k === 'sa') hi(low(), '해안선이 꼭 맞아요!', 1800); }
function gather(v) { S.gt = v; if (v >= 1 && !(S.ev === 'f' ? S.fd : S.id)) { S[S.ev === 'f' ? 'fd' : 'id'] = 1; kit.end_(true); sound.chime(); hi(low(), S.ev === 'f' ? '흩어져 있던 화석 산지가 한곳으로 이어져요' : '빙하의 흔적이 한곳에서 사방으로 뻗어 나가요', 3000); A.back = S.fd && S.id ? 0 : 4; talk(); push(); } }
function time(u) { S.tm = u; if (u <= 0 && !S.bk) { S.bk = 1; kit.end_(true); sound.chime(); hi(glL(), '떨어져 있던 두 산맥이 하나로 이어져요', 2800); push(); } if (u >= 1 && S.bk && !S.ts) { S.ts = 1; kit.end_(true); sound.ding(); push(); } }
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i === Z.a) { S[s] = i; shell.clearBubbles(); sound.chime(); } else { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3400); } }

/* ───────── 끌기 ───────── */
const slider = () => (S.g === 'g2' ? S.ev && !Q() && !done2() && !A.back && 1 - S.gt : S.g === 'g3' ? !Q() && !done3() && S.tm : false);
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null);
  if (Q()) for (let i = 0; i < 3; i++) { const r = box('q' + i, qH(i)); if (r) return r; }
  const u = slider(); if (u !== false && u !== 0 && u !== '' || u === 0) { const r = it('tl', tP(u), 46); if (r) return r; }
  if (S.g === 'g1') { const b = board(x, y); for (const k of ['ind', 'aus', 'sa', 'ant']) { if (S.ft[k]) continue; const t = S.ps[k] || nowP(k), c = Math.cos(-t.r), s = Math.sin(-t.r), a = b[0] - t.x, d = b[1] - t.y; if (inside(k, c * a - s * d, s * a + c * d) || (k === 'ind' && Math.hypot(x - cen(k).x, y - cen(k).y) < 40)) { const p = cen(k); return { n: 'p' + k, x: p.x, y: p.y }; } } return null; }
  if (S.g === 'g2' && !Q() && !done2() && !A.back) for (const k of ['f', 'i']) if (S.ev !== k && !S[k + 'd'] && (k === 'f' || S.fd)) { const r = it('t' + k, at(tH(k).x, .3, tH(k).z), 62); if (r) return r; }
  if (S.g === 'g3' && Math.hypot(x - glP().x, y - glP().y) < glR()) return { n: 'gl', x, y };
  return null;
}
function move(d, x, y) {
  live = .3; if (d.n === 'tl') { const t = TL(), u0 = clamp((d.x - t.x) / t.w, 0, 1), u = u0 > .985 ? 1 : u0 < .015 ? 0 : u0; S.g === 'g2' ? gather(1 - u) : time(u); }
  if (d.n === 'gl') { const lx = d.lx ?? d.x0, ly = d.ly ?? d.y0; A.yaw += (x - lx) / glR(); A.pit = clamp(A.pit + (y - ly) / glR(), -1.4, 1.4); d.lx = x; d.ly = y; }
  if (d.n[0] === 'p') { const k = d.n.slice(1), m = mid(k), q = board(d.x, d.y), e = Math.hypot(q[0] - m[0], q[1] - m[1]), u = clamp((e - .12) / .55, 0, 1), r = nowP(k).r * u, c = Math.cos(r), s = Math.sin(r); S.ps[k] = { x: q[0] - (c * m[0] - s * m[1]), y: q[1] - (s * m[0] + c * m[1]), r }; d.e = e; }   // 제자리에 가까워지면 저절로 돌아감
}
function drop(d, cancel) {
  const n = d.n; if (n[0] === 'p') { const k = n.slice(1); if (!cancel && d.e !== undefined && d.e < .17) fit(k); else if (!cancel && d.e < .45) hi(cen(k), '조금 더 가까이! 해안선이 맞닿게 놓아요', 1800); }
  if (cancel) { talk(); return; }
  if (n[0] === 'q') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(+n[1]); }
  if (n === 'tf' || n === 'ti') { const b = board(d.x, d.y); if (Math.abs(b[0] * SC) < 4.3 && Math.abs(b[1] * SC) < 3.1) { S.ev = n[1]; S.gt = 0; sound.ding(); hi(low(), S.ev === 'f' ? '서로 멀리 떨어진 대륙에서 같은 화석이 나왔어요' : '더운 곳에도 빙하가 지나간 흔적이 있어요', 2600); } }
  talk(); push();
}
function key() {
  if (A.back) return; if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { const k = MV.find((q) => !S.ft[q]); if (k) fit(k); }
  else if (S.g === 'g2') { const k = !S.fd ? 'f' : !S.id ? 'i' : ''; if (k && S.ev !== k) { S.ev = k; S.gt = 0; sound.ding(); } else if (k) gather(Math.min(1, S.gt + .5)); }
  else if (!S.bk) time(Math.max(0, S.tm - .5)); else if (!S.ts) time(Math.min(1, S.tm + .5));
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
W.onTick = (dt) => { dt *= TS; const V = { tools: [], rings: [] }; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); scene(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
function lay(k, t, y, r, dt) { const m = P[k], g = { x: OX + t.x * SC, y, z: OZ - t.y * SC, r: t.r }; if (!m.p) m.p = { ...g }; for (const q in g) { if (Math.abs(m.p[q] - g[q]) > .002) live = Math.max(live, .12); m.p[q] = damp(m.p[q], g[q], r, dt); } m.position.set(m.p.x, m.p.y, m.p.z); m.rotation.y = m.p.r; }
function scene(V, d, dt) {
  const g = S.g, idle = !shell.locked && !d, map = g !== 'g3'; TR.visible = map; Object.values(P).forEach((m) => { m.visible = map; m.edge.visible = false; }); GL.visible = !map; Object.values(T0).forEach((m) => { m.visible = false; }); MF.forEach((m) => { m.visible = g === 'g2' && S.ev === 'f'; }); MI.forEach((m) => { m.visible = g === 'g2' && S.ev === 'i'; });
  if (map) { lay('africa', { x: 0, y: 0, r: 0 }, .1, 99, dt); lay('mad', { x: 0, y: 0, r: 0 }, .1, 99, dt); }
  ({ g1: s1, g2: s2, g3: s3 })[g](V, d, dt, idle);
  const q = Q(), dn = g === 'g2' ? done2() && 'fos' : g === 'g3' && done3() ? 'why' : null; if (q || dn) { const Z = QZ[q ? q[0] : dn], i = d && d.n[0] === 'q' ? +d.n[1] : -1, b0 = V.back; V.back = (c) => { if (b0) b0(c); if (!q) card(W, c, qS(), Z.t[Z.a], true); else { slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); } }; if (q && i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); }
}
function s1(V, d, dt, idle) {
  MV.forEach((k) => { const h = d && d.n === 'p' + k; lay(k, S.ft[k] ? { x: 0, y: 0, r: 0 } : S.ps[k] || nowP(k), h ? .42 : .1, h ? 24 : 9, dt); P[k].edge.visible = !S.ft[k] && !shell.locked && (k === 'sa' || !!S.ft.sa || h); if (!h) tag('n' + k, cen(k), 'name', N[k], k === 'ind' ? 14 : -12); });
  tag('naf', w2(-.05, .5), 'name', '아프리카', -12); kit.note(fitN() >= 4 ? '' : '조각은 제자리에 가까워지면 저절로 돌아가요');
}
function sliderDraw(V, u, a, b, lab_) { const t = TL(), p = tP(u); V.back = (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(t.x + t.w, t.y); c.stroke(); c.strokeStyle = '#2C7A63'; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(p.x, t.y); c.stroke(); c.lineCap = 'butt'; c.fillStyle = '#F2B138'; c.beginPath(); c.arc(p.x, p.y, 21, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = INK; c.font = W.font(20, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('↔', p.x, p.y + 1); }; kit.label('sa', t.x, t.y + 24, 'name', a); kit.label('sb', t.x + t.w, t.y + 24, 'name', b); if (lab_) kit.label('sl', clamp(p.x, 110, W.W - 110), t.y - 62, 'pill', lab_); }
function s2(V, d, dt, idle) {
  if (A.back && !d) { A.back -= dt; live = .2; if (A.back <= 0) { A.back = 0; S.gt = 0; S.ev = ''; talk(); push(); } } const u = 1 - S.gt;
  MV.forEach((k) => { const q = nowP(k); lay(k, { x: q.x * u, y: q.y * u, r: q.r * u }, .1, d && d.n === 'tl' ? 30 : 6, dt); }); const nq = !Q() && !done2();
  ['f', 'i'].forEach((k) => { const on = nq && S.ev !== k && !S[k + 'd'] && !A.back && (k === 'f' || S.fd), m = T0[k], held = d && d.n === 't' + k; m.visible = !!on; if (!on) { m.fresh = true; return; } m.ring.visible = idle; if (held) { const q = onDesk(d.x, d.y, 1); go3(m, q.x, .8, q.z, 24, dt); } else { go3(m, tH(k).x, 0, tH(k).z, 9, dt); tag('t' + k, at(tH(k).x, 0, tH(k).z + .62), 'name', TK[k], 2); } });
  if (S.ev && nq && !A.back) sliderDraw(V, u, '모으기', '지금 자리', '');
  if (S.ev === 'f') { const p = at(-3.95, .2, tall() ? 1.15 : 1.75); kit.label('l1', p.x + 104, p.y, 'name', '<span style="color:#7A4FB0">●</span> 메소사우루스 화석'); kit.label('l2', p.x + 104, p.y + 34, 'name', '<span style="color:#3F8A4A">●</span> 글로소프테리스 화석'); } if (S.ev === 'i') { const p = at(-3.95, .2, tall() ? 1.5 : 1.95); kit.label('l1', p.x + 104, p.y, 'name', '<span style="color:#1F6FB2">➡</span> 빙하가 움직인 방향'); }
  MV.concat('africa').forEach((k) => { if (S.ev) return; const m = k === 'africa' ? [-.05, .5] : tr2(nowP(k), ...mid(k)); tag('n' + k, w2(...m), 'name', N[k], -12); });
}
function s3(V, d, dt, idle) {
  A.u = d && d.n === 'tl' ? damp(A.u ?? S.tm, S.tm, 24, dt) : damp(A.u ?? S.tm, S.tm, 5, dt); if (Math.abs(A.u - S.tm) > .001) live = .15; else A.u = S.tm; GL.time(A.u); GL.mount(S.g === 'g3' && !S.ts ? 1 : .0);
  A.y2 = damp(A.y2 ?? A.yaw, A.yaw, 14, dt); A.p2 = damp(A.p2 ?? A.pit, A.pit, 14, dt); if (Math.abs(A.y2 - A.yaw) + Math.abs(A.p2 - A.pit) > .002) live = .15; GL.ball.rotation.set(A.p2, A.y2, 0, 'XYZ');
  if (!Q() && !done3()) sliderDraw(V, S.tm, '옛날', '지금', ageT(S.tm)); const c = glP(); const lo = tall() ? c.y + glR() * 1.62 : c.y - 30; kit.label('gp', tall() ? W.W - 120 : c.x + glR() * 1.12 + 110, tall() && (Q() || done3()) ? W.top + 40 : lo, 'name', `<b>대서양의 너비</b><br>약 ${gap(S.tm).toLocaleString()} km<br><small>브라질과 카메룬 사이</small>`); kit.note(''); if (!tall() || !(Q() || done3())) tag('gt', { x: tall() ? 110 : c.x - glR() * 1.12 - 110, y: lo }, 'name', '<small>지구본을 끌면<br>돌려 볼 수 있어요</small>');
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, pos: { cen, home2, tP, tk: (k) => at(tH(k).x, .3, tH(k).z), brd, qH, qS, glP } };   // 자동 점검용
