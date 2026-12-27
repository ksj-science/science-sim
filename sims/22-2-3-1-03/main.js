// 물체를 보는 과정 — ① 빛과 광원 ② 빛이 지나가는 길 ③ 물속의 물고기 (A안, 3D 실험대 + 학생 눈 카메라)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, rod, blob, rbox, glassMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  see: { t: ['눈에서 나온 빛이 물체에 닿는다', '물체에서 온 빛이 눈에 들어온다', '물체가 가까이에 있기만 하면 된다'], a: 1, w: ['화살표가 눈에서 시작했나요, 눈에서 끝났나요?', '', '판으로 빛을 막았을 때 책이 보였나요?'] },
  aim: { t: ['보이는 자리보다 깊은 곳', '보이는 바로 그 자리', '보이는 자리보다 얕은 곳'], a: 0, w: ['', '흐린 물고기 자리에 진짜 물고기가 있나요?', '진짜 물고기는 흐린 물고기의 위에 있나요, 아래에 있나요?'] },
};
const fresh = () => ({ g: 'g1', on: 0, lit: 0, mask: 0, mk: 0, src: {}, pL: 0, pB: 0, pC: 0, hx: 2.6, sp: [], bx: null, b1: 0, b2: 0, qs: -1, pF: 0, wh: 0, dep: 30, rec: [], qa: -1 });
/* on: 전등, lit: 켜 봄, mask: 눈가리개 쓰는 중, mk: 써 봄, src: 광원 판에 놓은 것, pL·pB·pC: 전등·책·컵을 보는 길, hx: 학생 자리, sp: 옮겨 본 자리, bx: 판 자리, b1·b2: 전등–책·책–눈 막음, pF: 물고기 길, wh: 보이는 자리 찾음, dep: 물고기 깊이(cm), rec: 깊이 기록 [실제, 보이는], q*: 카드 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ pull: 0, t: 0, f: null, x: null, d: null }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), YE = 0xF2B138, EC = '#E5532D';

/* ───────── 빛 밝기 ───────── */
const LI = lab.scene.children.filter((m) => m.isLight).map((m) => [m, m.intensity]), BM = lab.scene.children.filter((m) => m.material && m.material.isMeshBasicMaterial).map((m) => [m.material, m.material.color.clone()]), EI = lab.scene.environmentIntensity;
function dim(f) { LI.forEach(([m, v]) => { m.intensity = v * f; }); lab.scene.environmentIntensity = EI * f; BM.forEach(([m, c]) => m.color.copy(c).multiplyScalar(f)); }

/* ───────── 물체 ───────── */
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const ring = (g, r) => { const h = mesh(new THREE.RingGeometry(r, r + .07, 44), new THREE.MeshBasicMaterial({ color: YE, toneMapped: false }), 0, .012); h.rotation.x = -Math.PI / 2; g.ring = h; g.add(h); return g; }, tool = (g) => { g.p = new V3(); g.fresh = true; return lab.add(g); };
/* 전등 */
const LP = { x: -2.05, y: 2.5, z: 0 }, LAMP = new THREE.Group(), BULB = new THREE.MeshStandardMaterial({ color: 0xFFF6DC, emissive: 0xFFE9B0, emissiveIntensity: 0, toneMapped: false }), SHM = new THREE.MeshStandardMaterial({ color: 0x2F7D6B, roughness: .4, side: THREE.DoubleSide, emissive: 0xFFD98A, emissiveIntensity: 0 });
{ const st = mat(0x59666B, { metalness: .7, roughness: .3 }), bar = (a, b, r) => { const d = new V3(b[0] - a[0], b[1] - a[1], 0), e = mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), st, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); e.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); return e; };
  const s = new THREE.Group(); s.add(mesh(lathe([[.1, .5], [.16, .48], [.2, .36], [.3, .2], [.52, -.02]], 40), SHM), mesh(new THREE.SphereGeometry(.17, 24, 18), BULB, 0, .02)); s.rotation.z = .62; s.position.set(LP.x, LP.y, 0); LAMP.shade = s;
  LAMP.add(mesh(new THREE.CylinderGeometry(.55, .6, .12, 40), st, -2.75, .06), bar([-2.75, .1], [-3.05, 1.6], .045), bar([-3.05, 1.6], [-2.35, 2.92], .045), mesh(new THREE.SphereGeometry(.08, 16, 12), st, -3.05, 1.6)); sh(LAMP); LAMP.add(s); lab.add(LAMP, blob(.8)).position; lab.scene.children[lab.scene.children.length - 1].position.set(-2.75, .008, 0); }
const SPOT = new THREE.SpotLight(0xFFE7B8, 0, 14, 1.2, .5, 1.6); SPOT.position.set(LP.x + .08, LP.y - .1, 0); SPOT.target.position.set(.2, .2, 0); SPOT.castShadow = true; SPOT.shadow.mapSize.set(1024, 1024); SPOT.shadow.camera.near = .2; SPOT.shadow.bias = -.0008; SPOT.shadow.normalBias = .02; SPOT.shadow.radius = 4; lab.scene.add(SPOT, SPOT.target);
const CORD = lab.add(new THREE.Group()); CORD.line = mesh(new THREE.CylinderGeometry(.012, .012, 1, 8), mat(0x59666B)); CORD.ball = mesh(new THREE.SphereGeometry(.12, 22, 16), mat(YE, { roughness: .35 })); CORD.add(CORD.line, CORD.ball);
const cordP = (p = 0) => ({ x: -2.42, y: 1.75 - p, z: .28 });
/* 책·컵·촛불·휴대 전화 */
const page = tex(256, 180, (c, w, h) => { c.fillStyle = '#FBF7EA'; c.fillRect(0, 0, w, h); c.fillStyle = '#8A8577'; for (const x of [18, 142]) for (let i = 0; i < 8; i++) c.fillRect(x, 22 + i * 17, i === 7 ? 50 : 96, 5); c.fillStyle = '#D8644A'; c.fillRect(142, 22, 60, 44); });
const TH = {
  book: (() => { const g = new THREE.Group(), s = new THREE.Group(), cv_ = mat(0xC2452F); s.add(mesh(new THREE.BoxGeometry(.06, .72, 1.12), cv_)); const p = mesh(new THREE.PlaneGeometry(1.04, .66), new THREE.MeshStandardMaterial({ map: page, roughness: .8 }), .04); p.rotation.y = Math.PI / 2; s.add(p); s.rotation.z = 1.12; s.position.y = .28; g.add(s, mesh(new THREE.BoxGeometry(.6, .05, 1), mat(0x8E6B45), -.05, .03)); return sh(g); })(),
  cup: (() => { const g = new THREE.Group(), m = mat(0x4B93D1, { roughness: .3, side: THREE.DoubleSide }); g.add(mesh(lathe([[0, .02], [.24, .02], [.3, .1], [.3, .66], [.26, .66], [.26, .1], [0, .06]], 40), m)); const h = mesh(new THREE.TorusGeometry(.17, .045, 12, 26), m, 0, .36, .4); h.rotation.y = Math.PI / 2; g.add(h); return sh(g); })(),
  candle: (() => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(.34, .3, .07, 32), mat(0xB58A45, { metalness: .6, roughness: .35 }), 0, .04), mesh(new THREE.CylinderGeometry(.13, .14, .6, 26), mat(0xF4EFE2, { roughness: .6 }), 0, .37), mesh(new THREE.CylinderGeometry(.012, .012, .1, 8), mat(0x333333), 0, .71)); sh(g); const f = mesh(new THREE.SphereGeometry(.075, 18, 14), new THREE.MeshBasicMaterial({ color: 0xFFC45A, toneMapped: false }), 0, .85); f.scale.y = 1.9; const l = new THREE.PointLight(0xFFB65A, .16, 1.8, 1.8); l.position.y = .95; g.flame = f; g.add(f, l); return g; })(),
  phone: (() => { const g = new THREE.Group(), s = new THREE.Group(), t = tex(128, 230, (c, w, h) => { const a = c.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#7BD0FF'); a.addColorStop(1, '#5A7BFF'); c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 34px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.fillText('10:24', w / 2, 62); for (let i = 0; i < 9; i++) c.fillRect(20 + i % 3 * 33, 106 + Math.floor(i / 3) * 36, 22, 22); }); s.add(mesh(new THREE.BoxGeometry(.06, .86, .48), mat(0x20272B, { roughness: .3 }))); const p = mesh(new THREE.PlaneGeometry(.42, .78), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), .035); p.rotation.y = Math.PI / 2; s.add(p); s.rotation.set(0, -.5, .2); s.position.y = .45; g.add(s, mesh(new THREE.BoxGeometry(.4, .05, .4), mat(0x59666B), .02, .03)); return sh(g); })(),
}; const TN = { book: '책', cup: '컵', candle: '촛불', phone: '휴대 전화' }, TK_ = Object.keys(TH), SRC = { candle: 1, phone: 1 }, HOME = { book: [0, 0], cup: [-.95, .95], candle: [-1.55, -.75], phone: [-.55, -.95] };
TK_.forEach((k) => { const g = TH[k]; g.add(blob(k === 'book' ? .6 : .42)); ring(g, k === 'book' ? .72 : .44); tool(g); });
const TRAY = lab.add(new THREE.Group()); { const t = tex(512, 256, (c, w, h) => { c.fillStyle = '#E8F1EC'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2C7A63'; c.lineWidth = 12; c.setLineDash([26, 18]); c.strokeRect(16, 16, w - 32, h - 32); }); const b = rbox(2, .07, 1.05, .12, mat(0xDCE7E1)); b.position.y = .035; const p = mesh(new THREE.PlaneGeometry(1.9, .95), new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), 0, .085); p.rotation.x = -Math.PI / 2; TRAY.add(b, p); sh(TRAY); } const TR = () => (tall() ? { x: 0, z: 2.5 } : { x: .15, z: 1.62 });
/* 학생(왼쪽을 봄) */
const HY = 2.35, BOY = lab.add(new THREE.Group()), EYE = (x = A.x ?? S.hx) => ({ x: x - .5, y: HY + .06 + up(), z: .19 }), up = () => (S.g === 'g3' ? 1.35 : 0);
{ const sk = mat(0xEDBE98, { roughness: .6 }), hr = mat(0x2A2220, { roughness: .8 }), sm = mat(0x3E7FB8, { roughness: .75 }), hd = new THREE.Group(), s = mesh(new THREE.SphereGeometry(.5, 40, 30), sk); s.scale.set(.96, 1.08, .9); const h = mesh(new THREE.SphereGeometry(.55, 40, 24, 0, Math.PI * 2, 0, 1.45), hr, .07, .05); h.rotation.z = -.5; h.scale.set(1, 1.08, .95); const n = mesh(new THREE.SphereGeometry(.075, 16, 12), sk, -.5, -.05); n.scale.set(1.2, .9, .8);
  hd.add(s, h, n); for (const z of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(.08, 20, 16), mat(0xffffff, { roughness: .2 }), -.395, .06, z * .19), i = mesh(new THREE.SphereGeometry(.05, 16, 12), mat(0x1B1512, { roughness: .1 }), -.432, .06, z * .205), e = mesh(new THREE.SphereGeometry(.1, 16, 12), sk, .05, -.03, z * .45); e.scale.z = .5; const b = mesh(new THREE.CapsuleGeometry(.018, .1, 4, 8), hr, -.44, .2, z * .2); b.rotation.x = Math.PI / 2; hd.add(w, i, e, b); } const mo = mesh(new THREE.TorusGeometry(.09, .014, 8, 16, Math.PI), mat(0xB5564A), -.425, -.2, 0); mo.rotation.set(Math.PI, Math.PI / 2, 0); hd.add(mo); hd.position.y = HY; BOY.head = hd;
  BOY.add(hd, mesh(new THREE.CylinderGeometry(.17, .2, .5, 20), sk, .06, HY - .6), mesh(lathe([[.72, -1.6], [.7, 0], [.68, .9], [.56, 1.3], [.3, 1.56], [.2, 1.62], [0, 1.62]], 36), sm, .08, .12)); BOY.children[2].scale.set(.72, 1, 1); { const cap = (a, b, r, m) => { const A_ = new V3(...a), B_ = new V3(...b), D = B_.clone().sub(A_), e = mesh(new THREE.CapsuleGeometry(r, D.length(), 6, 16), m); e.position.copy(A_).add(B_).multiplyScalar(.5); e.quaternion.setFromUnitVectors(new V3(0, 1, 0), D.normalize()); return e; }; for (const z of [-1, 1]) BOY.add(cap([.08, 1.38, z * .52], [.12, .55, z * .66], .15, sm), cap([.12, .55, z * .66], [-.5, .42, z * .5], .12, sm), mesh(new THREE.SphereGeometry(.13, 18, 14), sk, -.66, .42, z * .46)); } sh(BOY); }
const MASK = (() => { const g = new THREE.Group(), m = mesh(new THREE.CylinderGeometry(.53, .53, .3, 40, 1, true, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: YE, roughness: .6, side: THREE.DoubleSide })); m.castShadow = true; g.add(m); return tool(g); })();
/* 가림판 */
const BO = (() => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(.07, 1.75, 1.15), mat(0x2D3538, { roughness: .8 }), 0, .9), mesh(new THREE.BoxGeometry(.6, .07, .7), mat(0x2D3538), 0, .035)); sh(g); g.edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.09, 1.78, 1.18)), new THREE.LineBasicMaterial({ color: YE, toneMapped: false })); g.edge.position.y = .9; g.add(g.edge); return ring(tool(g), .5); })();
/* 수조·물고기 */
const TX = [-2.3, 1.5], WY = 2.3, UC = 25, FX = -.5, TANK = lab.add(new THREE.Group()); { const w = TX[1] - TX[0], cx = (TX[0] + TX[1]) / 2, b = mesh(new THREE.BoxGeometry(w, 2.75, 1.7), glassMat({ min: .12 }), cx, 1.4); b.renderOrder = 6; const q = mesh(new THREE.BoxGeometry(w - .06, WY - .06, 1.62), new THREE.MeshPhysicalMaterial({ color: 0x5FB4E4, transparent: true, opacity: .3, roughness: .05, depthWrite: false }), cx, WY / 2 + .03); q.renderOrder = 4; const e = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), new THREE.LineBasicMaterial({ color: 0x8FAFB8 })); e.position.copy(b.position); const s = mesh(new THREE.PlaneGeometry(w - .06, 1.62), new THREE.MeshStandardMaterial({ color: 0xA9DCF5, transparent: true, opacity: .5, roughness: .05, depthWrite: false }), cx, WY); s.rotation.x = -Math.PI / 2; s.renderOrder = 5; const sand = mesh(new THREE.BoxGeometry(w - .06, .1, 1.62), mat(0xD9BE8C, { roughness: 1 }), cx, .08); TANK.add(b, q, e, s, sand); for (const [x, z, hh] of [[-1.95, -.4, .9], [-1.75, .2, .6], [1.15, -.35, .75]]) { const p = mesh(new THREE.ConeGeometry(.09, hh, 8), mat(0x4E9A57, { roughness: .8 }), x, .12 + hh / 2, z); TANK.add(p); } }
const fish = (o) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xF07A2B, roughness: .4, transparent: o < 1, opacity: o }), w = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4, transparent: o < 1, opacity: o }), b = mesh(new THREE.SphereGeometry(.27, 30, 20), m); b.scale.set(1.25, .72, .5); const t = mesh(new THREE.ConeGeometry(.2, .3, 4), m, -.42); t.rotation.z = -Math.PI / 2; t.scale.z = .35; const f = mesh(new THREE.ConeGeometry(.12, .2, 4), m, 0, .22); f.scale.z = .3; const s = mesh(new THREE.TorusGeometry(.165, .035, 10, 26), w, .08); s.rotation.y = Math.PI / 2; s.scale.set(.9, 1.08, 1); g.add(b, t, f, s); for (const z of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(.035, 12, 10), mat(0x111111), .24, .05, z * .1)); return tool(g); }, FI = fish(1), FG = fish(.5);

/* ───────── 학생 눈 카메라(작은 창) ───────── */
const EC_ = new THREE.PerspectiveCamera(48, 1.35, .05, 60), pip = () => { const T = tall(), w = T ? 230 : clamp(W.W * .17, 180, 236), h = w / 1.35; return { x: W.W - w - 18, y: W.top + (T ? 12 : 16), w, h }; };
lab.after = (R) => {
  if (S.g === 'g3') return; const p = pip(), e = EYE(), f = A.f ?? .5; EC_.position.set(e.x, e.y, 0); EC_.fov = S.g === 'g1' ? (S.mk ? 64 : 52) : 48; EC_.lookAt(e.x - 2.6, e.y - 1, S.g === 'g1' && S.mk ? .8 : 0); EC_.aspect = p.w / p.h; EC_.updateProjectionMatrix(); dim(S.on ? .07 : .004); const v = BO.edge.visible, L = [BO.edge, BO.ring, ...TK_.map((k) => TH[k].ring)].map((m) => { const q = m.visible; m.visible = false; return [m, q]; }), mk = MASK.visible; MASK.visible = false; BOY.visible = false;
  R.shadowMap.autoUpdate = false; R.setScissorTest(true); R.setScissor(p.x, W.H - p.y - p.h, p.w, p.h); R.setViewport(p.x, W.H - p.y - p.h, p.w, p.h); const bg = lab.scene.background; lab.scene.background = BK; if (S.mask) { SPOT.visible = false; TK_.forEach((k) => { TH[k].wv = TH[k].visible; TH[k].visible = false; }); LAMP.visible = false; dim(0); }
  R.render(S.mask || (!S.on && !(S.g === 'g1' && S.mk)) ? DARK : lab.scene, EC_); if (S.mask) { SPOT.visible = true; LAMP.visible = true; TK_.forEach((k) => { TH[k].visible = TH[k].wv; }); } lab.scene.background = bg; R.setScissorTest(false); R.setViewport(0, 0, W.W, W.H); R.shadowMap.autoUpdate = true; L.forEach(([m, q]) => { m.visible = q; }); BO.edge.visible = v; MASK.visible = mk; BOY.visible = true; dim(f);
}; const BK = new THREE.Color(0x020303), DARK = new THREE.Scene(); DARK.background = BK;

/* ───────── 자리·계산 ───────── */
const thP = (k) => { if (S.src[k]) { const t = TR(); return { x: t.x + (k === 'candle' ? -.45 : .45), y: .08, z: t.z }; } return { x: HOME[k][0], y: 0, z: HOME[k][1] }; }, P = (o, dy = 0) => at(o.x, o.y + dy, o.z || 0);
const maskH = () => (tall() ? { x: 1.7, y: .2, z: 2.5 } : { x: 3.95, y: .2, z: .9 }), boH = () => (tall() ? { x: -2.2, y: 0, z: 2.4 } : { x: 3.95, y: 0, z: .6 }), headP = () => ({ x: (A.x ?? S.hx), y: HY + .1 + up(), z: 0 });
const fy = (d = S.dep) => WY - d / UC;
/** 물고기에서 눈으로 가는 두 빛과 보이는 자리 */
function water(d = S.dep) { const E = EYE(S.hx), F = { x: FX, y: fy(d) }, s = (ex, ey) => { let lo = F.x, hi = ex; for (let i = 0; i < 44; i++) { const x = (lo + hi) / 2, a = (x - F.x) / Math.hypot(x - F.x, WY - F.y) * 1.33, b = (ex - x) / Math.hypot(ex - x, ey - WY); if (a < b) lo = x; else hi = x; } return { x: (lo + hi) / 2, y: WY, k: (ey - WY) / (ex - (lo + hi) / 2) }; }, a = s(E.x - .085, E.y + .085), b = s(E.x + .085, E.y - .085), m = s(E.x, E.y), x = (a.k * a.x - b.k * b.x) / (a.k - b.k); return { a, b, m, E, F, ap: { x, y: WY + a.k * (x - a.x) } }; }
const seenD = (d = S.dep) => Math.round((WY - water(d).ap.y) * UC);
const ND = () => { if (S.g === 'g3') { const w = water(); return { F: { ...w.F, z: 0, n: '물고기' }, P: { x: w.m.x, y: WY, z: 0, n: '물 표면' }, E: { ...EYE(), n: '눈' } }; } return { L: { ...LP, n: '전등' }, B: { x: .03, y: .32, z: 0, n: '책' }, C: { x: -.95, y: .45, z: .95, n: '컵' }, E: { ...EYE(), n: '눈' } }; };
const goal = () => (S.g === 'g2' ? (!S.pL ? 'L' : !S.pB ? 'B' : !S.pC ? 'C' : '') : S.g === 'g3' && !S.pF ? 'F' : ''), WANT = { L: 'LE', B: 'LBE', C: 'LCE', F: 'FPE' };
const qH = (i) => { const w = tall() ? 480 : 350; return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 16), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 80 } : { ...qH(1), y: qH(1).y - 68 });
const blk = () => S.b1 && S.b2, Q = () => (S.g === 'g2' && blk() && S.qs !== QZ.see.a ? ['see', 'qs'] : S.g === 'g3' && S.rec.length >= 2 && S.qa !== QZ.aim.a ? ['aim', 'qa'] : null);
const done = { g1: () => S.lit && S.mk && SRC2(), g2: () => blk() && S.qs === QZ.see.a, g3: () => S.rec.length >= 2 && S.qa === QZ.aim.a }, SRC2 = () => S.src.candle && S.src.phone;
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), b = q ? (T ? 330 : 172) : T ? 40 : 20, F = (f, p) => lab.frame(f, { x: 8, y: t + (T ? (S.g === 'g3' ? 40 : 196) : 6), w: w - 16, h: h - t - b - (T ? (S.g === 'g3' ? 34 : 190) : 0) }, { snap, pitch: p });
  if (S.g === 'g3') return F(T ? { x: .4, y: 2.1, z: 0, w: 6.2, h: q ? 5 : 5.8 } : { x: .4, y: 2.15, z: 0, w: 9, h: 4.9 }, .1);
  F(T ? { x: 0, y: q ? 1.5 : 1, z: 0, w: 6.8, h: q ? 3.6 : 5 } : { x: .35, y: 1.35, z: 0, w: 9.6, h: 4.2 }, .26);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), pc = () => { const p = pip(); return { x: p.x + p.w / 2, y: p.y + p.h / 2 }; }, cordH = (t) => H(() => P(cordP()), () => P(cordP(.55)), t), nd = (k) => () => P(ND()[k]);
const MISSIONS = [
  { id: 'lamp', tab: 'g1', label: '불켜기', text: '깜깜해서 학생 눈에는 아무것도 안 보여요. 전등 줄을 아래로 당겨 불을 켜 보세요', ok: () => !!S.lit, hint: () => cordH('노란 줄 손잡이를 아래로 당겨요') },
  { id: 'mask', tab: 'g1', label: '눈가리기', text: '불을 켠 채로 학생에게 눈가리개를 씌워, 무엇이 보이는지 보세요', ok: () => !!S.mk, hint: () => (S.on ? H(() => P(maskH()), () => P(headP()), '눈가리개를 학생의 눈으로 끌어요') : cordH('먼저 불을 켜요')) },
  { id: 'source', tab: 'g1', label: '광원찾기', text: '눈가리개를 벗기고 불을 꺼요. 작은 창에서 그래도 보이는 물체를 모두 초록 판에 놓아 보세요', ok: () => !!SRC2(), hint: () => (S.on ? cordH('줄을 당겨 불을 꺼요') : S.mask ? H(() => P(headP()), () => P(maskH()), '눈가리개를 벗겨요') : look(pc, '학생 눈에 보이는 모습에서 아직 보이는 물체를 찾아 판으로 끌어요')) },
  { id: 'pathlamp', tab: 'g2', label: '전등의길', text: '전등이 보일 때 빛은 어디에서 어디로 갈까요? 빛이 지나가는 차례대로 선을 그어 보세요', ok: () => !!S.pL, hint: () => look(nd('L'), '빛이 나오는 곳에서 시작해 끝나는 곳까지 끌어요') },
  { id: 'pathbook', tab: 'g2', label: '책과컵의길', text: '책이 보일 때, 그리고 컵이 보일 때 빛이 지나가는 길을 하나씩 그어 보세요', ok: () => !!(S.pB && S.pC), hint: () => look(nd(S.pB ? 'C' : 'B'), '이 물체는 스스로 빛을 내지 않아요. 빛이 어디에서 왔는지부터 그어요') },
  { id: 'spread', tab: 'g2', label: '자리옮기기', text: '학생을 다른 자리 두 곳으로 옮겨, 어디에서나 책이 보이는지 살펴보세요', ok: () => S.sp.length >= 2, hint: () => H(() => P(headP()), () => at(S.sp.length ? 2.1 : 1.3, HY, 0), '학생을 왼쪽이나 오른쪽으로 끌어요') },
  { id: 'block', tab: 'g2', label: '빛막기', text: '가림판으로 빛을 막아 책이 안 보이게 해 보세요. 막는 곳 두 군데를 찾아요', ok: () => !!blk(), hint: () => H(() => P(boX(), .9), () => at(S.b1 ? .95 : -.95, .9, 0), S.b1 ? '책과 눈 사이에 판을 세워요' : '화살표가 지나는 길에 판을 세워요') },
  { id: 'see', tab: 'g2', label: '보이는까닭', text: '물체가 보이려면 어떤 일이 일어나야 할까요? 카드를 놓아 보세요', ok: () => S.qs === QZ.see.a, hint: () => look(nd('E'), '화살표가 마지막에 어디로 들어가는지 봐요') },
  { id: 'fish', tab: 'g3', label: '물고기의길', text: '물속의 물고기가 보일 때 빛이 지나가는 길을 그어 보세요', ok: () => !!S.pF, hint: () => H(nd('F'), nd('P'), '물고기에서 시작해 물 표면을 지나 눈까지 끌어요') },
  { id: 'where', tab: 'g3', label: '보이는자리', text: '눈은 빛이 곧게 왔다고 여겨요. 흐린 물고기를 물고기가 보이는 자리에 놓아 보세요', ok: () => !!S.wh, hint: () => look(() => P(water().ap), '눈으로 들어온 빛을 거꾸로 곧게 이은 점선의 끝을 찾아가요') },
  { id: 'deep', tab: 'g3', label: '깊이견주기', text: '물고기를 위나 아래로 많이 옮겨, 실제 깊이와 보이는 깊이를 다시 견주어 보세요', ok: () => S.rec.length >= 2, hint: () => H(() => P({ x: FX, y: fy() }), () => at(FX, fy(S.dep > 32 ? 20 : 45)), '물고기를 위나 아래로 끌어요') },
  { id: 'aim', tab: 'g3', label: '물고기잡기', text: '물고기를 막대로 건드리려면 어디를 겨누어야 할까요? 카드를 놓아 보세요', ok: () => S.qa === QZ.aim.a, hint: () => look(() => P({ x: FX, y: fy() }), '진짜 물고기와 흐린 물고기의 자리를 견주어 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 빛과 광원', name: '빛이 있어야 보여요' }, { id: 'g2', tab: '2 빛이 지나가는 길', name: '빛이 지나가는 길 긋기' }, { id: 'g3', tab: '3 물속의 물고기', name: '물속의 물고기 보기' }];
const shell = new StageShell({
  unit: '22-2-3-1-03', title: '물체를 보는 과정', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ sources: TK_.filter((k) => S.src[k]).map((k) => TN[k]).join('·'), paths: ['L', 'B', 'C', 'F'].filter((k) => S['p' + k]).map((k) => ({ L: '전등', B: '책', C: '컵', F: '물고기' }[k])).join('·'), depth: S.rec.map((r) => `${r[0]}→${r[1]} cm`).join(', ') }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, lampOn: !!S.on, eyeCovered: !!S.mask, sources: TK_.filter((k) => S.src[k]).map((k) => TN[k]).join(', '), pathLamp: !!S.pL, pathBook: !!S.pB, pathCup: !!S.pC, pathFish: !!S.pF, blockedLampBook: !!S.b1, blockedBookEye: !!S.b2, realDepth: S.g === 'g3' ? S.dep : null, seenDepth: S.g === 'g3' ? seenD() : null });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; S.mask = 0; S.bx = null; S.hx = 2.6; if (g !== 'g1') S.on = 1; enter(); }
function enter() { W.size(); lab.home(); A = fr(); A.x = S.hx; A.d = S.dep; frame(true); [...Object.values(TH), MASK, BO, FI, FG].forEach((m) => { m.fresh = true; }); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '켜진 전등이나 촛불처럼 스스로 빛을 내는 물체를 <b>광원</b>이라고 해요. 빛이 없거나 빛이 눈에 들어오지 않으면 물체를 볼 수 없어요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '광원은 스스로 낸 빛이 눈에 들어와 보여요. 다른 물체는 <b>광원의 빛을 반사</b>하고, 그 빛이 <b>눈에 들어와</b> 보여요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '물속에서 온 빛은 물 표면에서 <b>굴절</b>해 눈에 들어와요. 보이는 깊이는 보는 방향에 따라 다르지만, 늘 실제보다 <b>얕아</b> 보여요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 170, W.W - 170), Math.max(p.y, W.top + 60), t, ms); }, mid = () => { const p = at(.2, 2.15, 0); return p; };

/* ───────── 사건 ───────── */
function toggle() { S.on = S.on ? 0 : 1; if (S.on) S.lit = 1; sound.tick?.(); sound.ding(); }
function place(k) { if (SRC[k]) { S.src[k] = 1; sound.ding(); } else { wrong(); hi(P(thP(k), 1), S.on ? '불을 끄고도 보이는지 먼저 살펴봐요' : `불을 끄니 ${k === 'book' ? '책은' : '컵은'} 안 보여요. 다른 물체를 찾아봐요`); } }
function judge(s) {
  const t = goal(), w = WANT[t], n = ND(); if (s.length < 2) { const p = P(n[s]); hi({ x: p.x, y: p.y - 60 }, '누른 채로 다음 곳까지 끌어요', 2200); return; } if (s === w) { S['p' + t] = 1; A.t = 0; sound.chime(); hi(t === 'F' ? at(-.4, -.05) : mid(), t === 'L' ? '맞아요! 전등이 낸 빛이 바로 눈에 들어와요' : t === 'F' ? '맞아요! 빛이 물 표면에서 굴절해 눈에 들어와요' : `맞아요! 전등의 빛이 ${n[t].n}에서 반사되어 눈에 들어와요`); return; }
  wrong(); const e = P(n[t]), m = (x) => hi({ x: e.x, y: e.y - 60 }, x, 3400); if (s[0] === 'E') return m('빛이 눈에서 나갈까요? 깜깜한 방을 떠올려 봐요'); if (s[s.length - 1] !== 'E') return m('물체를 보려면 빛이 마지막에 어디로 가야 할까요?'); if (!s.includes(t)) return m(`이번에는 ${n[t].n}${t === 'B' ? '을' : t === 'L' ? '을' : t === 'C' ? '을' : '를'} 보는 길이에요`); if (t === 'F') return m('물고기에서 온 빛은 물 표면을 지나야 밖으로 나와요'); if (t !== 'L' && s[0] === t) return m(`${n[t].n}은 스스로 빛을 내지 않아요. 빛은 어디에서 왔을까요?`); if (t === 'L') return m('전등은 스스로 빛을 내요. 더 짧은 길을 생각해 봐요'); m(`${n[t].n}에만 들르는 가장 간단한 길을 그어 봐요`);
}
function board(x) {
  if (S.hx < 2.5) S.hx = 2.6;
  if (x > -1.3 && x < -.4) { S.bx = x; if (!S.b1) { S.b1 = 1; sound.ding(); hi(mid(), '전등의 빛이 책에 닿지 않아 책이 안 보여요', 3400); } } else if (x > .42 && x < 1.5) { S.bx = x; if (!S.b2) { S.b2 = 1; sound.ding(); hi(mid(), '책에서 반사된 빛이 눈에 들어오지 못해요', 3400); } } else { S.bx = null; wrong(); hi(mid(), '빛이 지나는 길을 막지 못했어요. 화살표 가운데쯤에 세워요'); }
}
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i === Z.a) { S[s] = i; shell.clearBubbles(); sound.chime(); S.bx = null; } else { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3400); } }
function dive(d, end) { S.dep = Math.round(clamp(d, 10, 50)); if (end && S.wh && !S.rec.some((r) => Math.abs(r[0] - S.dep) < 8) && S.rec.length < 4) { S.rec.push([S.dep, seenD()]); sound.ding(); } else if (end && S.wh && S.rec.length < 2) hi(P({ x: FX, y: fy() + .5 }), '깊이가 더 많이 달라지게 옮겨 봐요', 2400); }

/* ───────── 끌기 ───────── */
const boOn = () => S.g === 'g2' && S.sp.length >= 2 && !Q(), boyOn = () => S.g === 'g2' && S.pB && S.pC && !Q() && S.bx === null, maskOn = () => S.g === 'g1' && S.lit && !(S.mk && SRC2()), boX = () => (S.bx === null ? boH() : { x: S.bx, y: 0, z: 0 });
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), o = (a) => a.find(Boolean) || null;
  if (Q()) for (let i = 0; i < 3; i++) { const q = qH(i); if (Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6) return { n: 'c' + i, x: q.x, y: q.y }; }
  if (S.g === 'g1') return o([it('cord', P(cordP()), 46), maskOn() && it('mask', P(S.mask ? headP() : maskH()), S.mask ? 70 : 56), S.mk && !SRC2() && o(TK_.filter((k) => !S.src[k]).map((k) => it('t' + k, P(thP(k), .4), 50)))]);
  if (goal()) { const n = ND(), g = o(Object.keys(n).map((k) => it('n' + k, P(n[k]), 44))); if (g) return g; }
  if (S.g === 'g2') return o([boOn() && it('bo', P(boX(), .9), 70), boyOn() && it('boy', P(headP()), 80), boyOn() && it('boy', P({ x: S.hx, y: 1, z: 0 }), 70)]);
  if (S.pF && !S.wh) return it('fg', P(FGP()), 56); if (S.wh && !Q()) return it('fi', P({ x: FX, y: fy() }), 56); return null;
}
const FGP = () => (S.wh ? water().ap : { x: -1.6, y: WY + .95, z: 0 });
function move(d, x, y) {
  live = .3; const n = d.n; if (n === 'cord') A.pull = clamp(cordP().y - lab.pick(d.x, d.y, .28).y, 0, .6);
  if (n[0] === 'n') { d.s = d.s || n[1]; const N = ND(); for (const k of Object.keys(N)) { const p = P(N[k]); if (Math.hypot(x - p.x, y - p.y) < 40 && d.s[d.s.length - 1] !== k) { d.s += k; sound.tick?.(); } } }
  if (n === 'boy') { S.hx = clamp(lab.pick(d.x, d.y, 0).x, 1.15, 3.1); }
  if (n === 'fi') dive((WY - lab.pick(d.x, d.y, 0).y) * UC);
}
function drop(d, cancel) {
  const n = d.n, D = (p, r) => Math.hypot(d.x - p.x, d.y - p.y) < r; if (n === 'cord') { if (A.pull > .22) toggle(); A.pull = 0; talk(); push(); return; } if (cancel) { talk(); return; }
  if (/^c\d$/.test(n)) { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(+n[1]); }
  else if (n === 'mask') { if (D(P(headP()), 90)) { if (S.on) { S.mask = 1; if (!S.mk) { S.mk = 1; sound.ding(); hi({ x: pc().x, y: pip().y + pip().h + 92 }, '눈을 가리니 아무것도 안 보여요'); } } else { wrong(); hi(P(headP()), '먼저 불을 켜고 씌워 봐요'); } } else S.mask = 0; }
  else if (n[0] === 't') { const t = TR(); if (D(at(t.x, .1, t.z), lab.u * 1.15)) place(n.slice(1)); }
  else if (n[0] === 'n') judge(d.s || n[1]);
  else if (n === 'boy') { if ([2.6, ...S.sp].every((x) => Math.abs(x - S.hx) > .3) && S.sp.length < 4) { S.sp.push(S.hx); sound.ding(); if (S.sp.length === 2) hi(mid(), '책에서 반사된 빛은 여러 방향으로 나아가요. 그래서 어디에서나 보여요', 3800); } }
  else if (n === 'bo') board(lab.pick(d.x, d.y, 0).x);
  else if (n === 'fg') { const a = P(water().ap); if (D(a, 46)) { S.wh = 1; S.rec = [[S.dep, seenD()]]; sound.chime(); } else { wrong(); hi({ x: a.x + 150, y: a.y }, '점선의 끝을 찾아봐요. 두 점선이 만나는 곳이에요', 2600); } }
  else if (n === 'fi') dive(S.dep, 1);
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { if (!S.lit) toggle(); else if (!S.mk) { if (!S.on) toggle(); else { S.mask = 1; S.mk = 1; } } else { S.mask = 0; if (S.on) toggle(); else place(S.src.candle ? 'phone' : 'candle'); } }
  else if (goal()) judge(WANT[goal()]);
  else if (S.g === 'g2') { if (S.sp.length < 2) { S.hx = S.sp.length ? 2 : 1.4; S.sp.push(S.hx); } else board(S.b1 ? 1 : -1.1); }
  else if (!S.wh) { S.wh = 1; S.rec = [[S.dep, seenD()]]; } else dive(S.dep > 32 ? 18 : 45, 1);
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
W.onTick = (dt) => { dt *= TS; const V = { tools: [], rings: [] }; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; A.x = damp(A.x ?? S.hx, S.hx, d && d.n === 'boy' ? 40 : 6, dt); if (Math.abs(A.x - S.hx) > .004) live = .15; frame(); live = Math.max(0, live - dt); A.t += dt; scene(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
function scene(V, d, dt) {
  const g = S.g, idle = !shell.locked && !d, g3 = g === 'g3'; const f = g3 ? 1 : S.on ? .5 : .2; A.f = A.f === null ? f : damp(A.f, f, 8, dt); if (Math.abs(A.f - f) > .003) live = .15; dim(A.f); SPOT.intensity = !g3 && S.on ? 26 : 0; BULB.emissiveIntensity = S.on ? 1.6 : 0; SHM.emissiveIntensity = S.on ? .22 : 0;
  LAMP.visible = !g3; CORD.visible = g === 'g1'; TRAY.visible = g === 'g1' && !!S.mk; TANK.visible = g3; [MASK, BO, FI, FG].forEach((m) => { m.visible = false; }); TK_.forEach((k) => { TH[k].visible = !g3 && (!SRC[k] || (g === 'g1' && !!S.mk)); }); BOY.position.set(A.x, up(), 0);
  ({ g1: s1, g2: s2, g3: s3 })[g](V, d, dt, idle);
  if (!g3) { const p = pip(), b0 = V.back; V.back = (c) => { c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeRect(p.x, p.y, p.w, p.h); if (b0) b0(c); }; tag('ev', { x: p.x + p.w / 2, y: p.y + p.h + 18 }, 'name', '학생 눈에 보이는 모습'); }
  const q = Q(); if (q) { const Z = QZ[q[0]], i = d && /^c\d$/.test(d.n) ? +d.n[1] : -1, b0 = V.back; V.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; if (i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); }
}
function s1(V, d, dt, idle) {
  const pu = d && d.n === 'cord' ? A.pull : 0, c = cordP(pu), top = LP.y + .1; CORD.ball.position.set(c.x, c.y, c.z); CORD.line.scale.y = top - c.y; CORD.line.position.set(c.x, (top + c.y) / 2, c.z); if (!S.lit || (S.on && S.mk && !SRC2())) tag('cd', at(c.x, c.y - .3, c.z), 'name', '당기는 줄'); TH.candle.flame.scale.x = 1 + Math.sin(W.t * 9) * .06; if (S.on === 0) live = Math.max(live, .05);
  TK_.forEach((k) => { const m = TH[k], h = d && d.n === 't' + k, p = thP(k); m.ring.visible = !!(idle && S.mk && !SRC2() && !S.src[k]); if (h) { const r = lab.pick(d.x, d.y, 1.4); go3(m, r.x, Math.max(0, r.y - .35), 1.4, 26, dt); } else go3(m, p.x, p.y, p.z, 11, dt); m.position.y = m.p.y; if (!h && S.lit && m.visible) tag('n' + k, at(m.p.x, m.p.y, m.p.z + .3), 'name', TN[k], 14); });
  if (S.mk) { const t = TR(); TRAY.position.set(t.x, 0, t.z); if (!SRC2()) tag('tr', at(t.x + 1.05, .05, t.z), 'name', '← 깜깜해도<br>보이는 물체'); }
  if (maskOn()) { const h = d && d.n === 'mask'; MASK.visible = true; if (h) { const r = lab.pick(d.x, d.y, .5); go3(MASK, r.x + .3, r.y, .5, 30, dt); } else if (S.mask) go3(MASK, A.x, HY + .07, 0, 14, dt); else { const m = maskH(); go3(MASK, m.x + .2, m.y, m.z, 11, dt); tag('mk', at(m.x, m.y, m.z), 'name', '눈가리개', -34); } }
}
/* 빛이 지나가는 길: 화살표 */
function arrow(c, a, b, o = {}) { const p = P(a), q = P(b), l = Math.hypot(q.x - p.x, q.y - p.y) || 1, ux = (q.x - p.x) / l, uy = (q.y - p.y) / l, x1 = q.x - ux * (o.g ?? 16), y1 = q.y - uy * (o.g ?? 16), s = o.w ?? 5; c.lineCap = 'round'; for (const [w, col] of [[s + 5, 'rgba(255,255,255,.9)'], [s, o.c || EC]]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p.x + ux * 12, p.y + uy * 12); c.lineTo(x1 - ux * 12, y1 - uy * 12); c.stroke(); const k = w > s ? 3 : 0; c.beginPath(); c.moveTo(x1 + ux * k, y1 + uy * k); c.lineTo(x1 - ux * (20 + k) - uy * (11 + k), y1 - uy * (20 + k) + ux * (11 + k)); c.lineTo(x1 - ux * (20 + k) + uy * (11 + k), y1 - uy * (20 + k) - ux * (11 + k)); c.closePath(); c.fill(); } }
function run(c, L) { const s = L.map((k) => P(k)), len = s.slice(1).map((p, i) => Math.hypot(p.x - s[i].x, p.y - s[i].y)), T = len.reduce((a, b) => a + b, 0); for (let i = 0; i < 3; i++) { let u = ((A.t * .45 + i / 3) % 1) * T, j = 0; while (j < len.length - 1 && u > len[j]) u -= len[j++]; const f = u / len[j]; c.fillStyle = '#FFF9DC'; c.strokeStyle = EC; c.lineWidth = 2; c.beginPath(); c.arc(s[j].x + (s[j + 1].x - s[j].x) * f, s[j].y + (s[j + 1].y - s[j].y) * f, 6, 0, 7); c.fill(); c.stroke(); } }
function nodes(c, N, d) { for (const k of Object.keys(N)) { const p = P(N[k]); c.lineWidth = 5; c.strokeStyle = '#F2B138'; c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(p.x, p.y, d && d.s && d.s.includes(k) ? 25 : 21, 0, 7); c.fill(); c.stroke(); } if (d && d.n[0] === 'n') { const s = (d.s || d.n[1]).split(''); for (let i = 1; i < s.length; i++) arrow(c, N[s[i - 1]], N[s[i]]); const a = P(N[s[s.length - 1]]); c.strokeStyle = EC; c.lineWidth = 5; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(d.x, d.y); c.stroke(); c.setLineDash([]); } }
function s2(V, d, dt, idle) {
  const N = ND(), t = goal(), T = tall(); TK_.forEach((k) => { if (!SRC[k]) { const p = { x: HOME[k][0], z: HOME[k][1] }; TH[k].ring.visible = false; go3(TH[k], p.x, 0, p.z, 11, dt); } });
  const bd = d && d.n === 'bo' ? lab.pick(d.x, d.y, 0).x : S.bx; if (boOn() || S.bx !== null) { BO.visible = true; BO.edge.visible = BO.ring.visible = !!(idle && boOn()); if (d && d.n === 'bo') { const r = lab.pick(d.x, d.y, 0); go3(BO, r.x, Math.max(0, r.y - .9), 0, 28, dt); } else { const b = boX(); go3(BO, b.x, b.y, b.z, 11, dt); if (S.bx === null) tag('bo', at(b.x, .9, b.z + .6), 'name', '가림판'); } }
  const on1 = bd !== null && bd > -1.3 && bd < -.4, on2 = bd !== null && bd > .42 && bd < 1.5, show = !t; live = Math.max(live, .05);
  V.back = (c) => {
    if (t) { if (t !== 'L') arrow(c, N.L, N.E, { w: 3, c: '#C99A6A' }); if (t === 'C') { arrow(c, N.L, N.B, { w: 3, c: '#C99A6A' }); arrow(c, N.B, N.E, { w: 3, c: '#C99A6A' }); } nodes(c, N, d); }
    else if (show) { const cutA = (a, b, x) => ({ x, y: a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x), z: 0 }); if (!on1) for (const a of [20, 55, 90, 125, 160]) { const r = a * Math.PI / 180; arrow(c, N.B, { x: N.B.x + Math.cos(r) * 1.25, y: N.B.y + Math.sin(r) * 1.25, z: 0 }, { w: 2.5, c: '#E9A27F', g: 0 }); } arrow(c, N.L, on1 ? cutA(N.L, N.B, bd) : N.B, { g: on1 ? 4 : 16 }); if (!on1) { arrow(c, N.B, on2 ? cutA(N.B, N.E, bd) : N.E, { g: on2 ? 4 : 16 }); if (!on2) run(c, [N.L, N.B, N.E]); } }
  };
  if (t) { for (const k of Object.keys(N)) tag('nd' + k, k === t && t === 'B' ? { x: P(N[k]).x + 80, y: P(N[k]).y } : P(N[k]), k === t ? 'pill' : 'name', k === t ? `${N[k].n}${k === 'L' || k === 'B' || k === 'C' ? '이' : ''} 보이는 까닭은?` : N[k].n, k === 'L' ? -46 : k === 'E' ? -44 : 40); }
  else { if (!Q()) tag('ndB', P(N.B), 'name', '책', 44); if (boyOn() && S.sp.length < 2) { const h = P(headP()); if (idle) { const b0 = V.back; V.back = (c) => { b0(c); c.strokeStyle = '#F2B138'; c.lineWidth = 5; c.beginPath(); c.ellipse(h.x, h.y, lab.u * .68, lab.u * .72, 0, 0, 7); c.stroke(); }; } tag('bm', { x: h.x, y: h.y - lab.u * .72 - 20 }, 'name', '← 옮기기 →'); } }
}
function s3(V, d, dt, idle) {
  A.d = damp(A.d ?? S.dep, S.dep, d && d.n === 'fi' ? 40 : 8, dt); if (Math.abs(A.d - S.dep) > .02) live = .15; const w = water(A.d), N = ND(), T = tall(); FI.visible = true; FI.fresh = true; go3(FI, FX, fy(A.d), 0, 9, dt); live = Math.max(live, .05); const hd = d && d.n === 'fg', gh = S.pF; FG.visible = !!gh; if (hd) { const r = lab.pick(d.x, d.y, 0); go3(FG, r.x, r.y, .1, 30, dt); } else if (S.wh) { FG.fresh = true; go3(FG, w.ap.x, w.ap.y, 0, 9, dt); } else { const p = FGP(); go3(FG, p.x, p.y, 0, 11, dt); if (gh) tag('fg', P(p), 'name', '흐린 물고기', -40); }
  V.back = (c) => {
    if (!S.pF) { nodes(c, N, d); return; } const E = { ...EYE() }, pf = { ...w.F, z: 0 }; for (const [s, e] of [[w.a, -1], [w.b, 1]]) { const o = { x: E.x + e * .085, y: E.y - e * .085, z: .1 }, m = { x: s.x, y: WY, z: 0 }; const L = (a, b, dash, col) => { const p = P(a), q = P(b); c.setLineDash(dash); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 6; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); c.setLineDash([]); }; L(pf, m, [], EC); L(m, o, [], EC); L(m, { ...w.ap, z: 0 }, [9, 7], '#2F5FB3'); }
    run(c, [pf, { x: w.m.x, y: WY, z: 0 }, E]);
    const rg = (p) => { c.strokeStyle = '#F2B138'; c.lineWidth = 5; c.beginPath(); c.ellipse(p.x, p.y, lab.u * .5, lab.u * .34, 0, 0, 7); c.stroke(); }; if (idle && !S.wh) rg(P(FGP())); if (idle && S.wh && !Q()) rg(P(w.F));
    if (S.wh) { const x = TX[0] + .28, a = at(x, WY), b = at(x, fy(A.d)), e = at(x + .5, WY), g = at(x + .5, w.ap.y); for (const [p, q, col] of [[a, b, '#C2571A'], [e, g, '#2F5FB3']]) { c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); c.strokeStyle = col; c.lineWidth = 3.5; c.stroke(); } }
  };
  if (!S.pF) for (const k of Object.keys(N)) tag('nd' + k, P(N[k]), k === 'F' ? 'pill' : 'name', k === 'F' ? '물고기가 보이는 까닭은?' : N[k].n, k === 'F' ? 44 : -42);
  else { tag('fr', at(FX, fy(A.d)), 'name', '실제 물고기', 36); if (S.wh) { tag('fs', at(w.ap.x + .5, w.ap.y), 'name', '보이는 자리', -4); const x = TX[0] + .28; tag('d1', at(x - .1, fy(A.d)), 'name', `<span style="color:#C2571A">실제 <b>${S.dep} cm</b></span>`, 18); tag('d2', at(x + .6, WY), 'name', `<span style="color:#2F5FB3">보이는 깊이 <b>약 ${seenD()} cm</b></span>`, -16); } }
  tag('wa', at(TX[1] - .25, WY - .25, .8), 'name', '물'); if (S.rec.length) { const p = T ? { x: 110, y: W.top + 60 } : { x: at(-3.5, 0).x, y: at(0, 2.2).y }; tag('rc', p, 'name', `<b>실제 → 보이는 깊이</b><br>${S.rec.map((r) => `${r[0]} → 약 ${r[1]} cm`).join('<br>')}`); }
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, pos: { cord: (p) => P(cordP(p)), mask: () => P(maskH()), head: () => P(headP()), th: (k) => P(thP(k), .4), tray: () => at(TR().x, .1, TR().z), nd: (k) => P(ND()[k]), bo: () => P(boX(), .9), w: (x, y) => at(x, y, 0), fg: () => P(FGP()), ap: () => P(water().ap), fi: (k) => at(FX, fy(k)), qH, qS }, water, seenD };   // 자동 점검용
