// 기압과 바람 — ① 물·모래 가열과 향 연기 ② 바람의 원리 ③ 토리첼리 실험 ④ 한랭 전선과 온난 전선 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Fronts, VILLAGE_Z } from './fronts.js';
import { frontX, rainAmt, surfH, villageWeather } from './fronts-model.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat, bowl } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기

/* ① 온도(°C): 20 °C에서 가열, T = Tq − (Tq − 20)·e^(−t/8), t는 분 */
const TQ = [25, 42], tmp = (m, t) => TQ[m - 1] - (TQ[m - 1] - 20) * Math.exp(-t / 8), NMm = ['', '물', '모래'], f1 = (v) => v.toFixed(1).replace('-', '−'), VT = 10 / 13;
/* ③ 기압(hPa)과 수은 기둥(cm) */
const pr = (h) => 1013 * Math.exp(-h / 7.5), hg = (h) => 76 * pr(h) / 1013, RD = Math.PI / 180;
const QZ = {
  pd: { t: ['물 쪽에서 모래 쪽으로', '모래 쪽에서 물 쪽으로', '곧게 위로만'], a: -1, w: [] },
  lo: { t: ['주변보다 높다', '주변보다 낮다', '주변과 같다'], a: 1, w: ['지표 부근의 공기 알갱이가 어느 쪽에 더 촘촘한지 견주어 봐요', '', '두 지표 부근의 공기 알갱이 수를 견주어 봐요'] },
};
const fresh = () => ({ g: 'g1', m: [0, 0], lm: 0, t: 0, ic: 0, rec: [], pt: 0, pd: -1, T: [20, 20], wa: 0, lo: -1, ar: 0, fl: 0, cm: 0, wd: [0, 0], tb: 0, us: [0, 0], ti: 0, h: 0, tl: 0, al: 0, tc: [0, 0], ft: 0, fp: [0, 0], vx: 22, ct: 0, fr: [0, 0], k0: [0, 0], k1: [0, 0], fc: [0, 0] });
/* ① m: 왼쪽·오른쪽 접시(1 물, 2 모래), lm: 등을 놓음, t: 가열 시간(분), ic: 향을 놓음, rec: [왼쪽, 오른쪽, 연기 방향(−1 왼쪽, 0 위, 1 오른쪽, 9 아직)], pt: 물과 모래를 놓아 봄, pd: 예상 / ② T: 두 지표의 온도, wa: 온도 차를 만듦, lo: 고른 답, ar: 그은 바람 방향, fl·cm: 반대로·멈추게 함 / ③ tb: 세운 관(1 가는, 2 굵은), us: 써 본 관, ti: 기울기, h: 높이(km), tl·al: 기울임·올라감 / ④ ft: 0 한랭 1 온난, fp: 진행, vx: 마을, ct: 단면, fr: 비를 찾음 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, lx: 0, ly: 0, ix: 0, iy: 0, ob: 0, sm: [], sp: 0, wt: 0, hh: S.tb ? hg(S.h) : 118, ti: S.ti, cx: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), dif = () => S.m[0] && S.m[1] && S.m[0] !== S.m[1], hot = () => S.t >= 10, dT1 = () => (S.m[0] && S.m[1] ? tmp(S.m[1], S.t) - tmp(S.m[0], S.t) : 0), sq = (d) => (Math.abs(d) < .5 ? 0 : clamp(d / 12, -1, 1)), dT2 = () => S.T[1] - S.T[0], ty = () => (S.ft ? 'warm' : 'cold'), recO = (d, k) => S.rec.some((r) => (r[0] !== r[1]) === d && (!k || r[2] !== 9));
const CL = ['적운형 구름', '층운형 구름', '넓은 지역에 지속적인 비', '좁은 지역에 소나기'], CW = ['구름이 위로 솟았나요, 옆으로 넓게 퍼졌나요?', '비가 내리는 곳의 넓이를 봐요'];
const PCS = { wd: { N: ['따뜻한 지표 위의 공기는', '지표 부근의 바람은 기압이'], C: ['높은 곳 → 낮은 곳', '하강한다', '낮은 곳 → 높은 곳', '상승한다'], a: [3, 0], w: ['따뜻한 지표 위에서 알갱이가 어느 쪽으로 움직이는지 봐요', '기압 이름표와 바람의 화살표를 함께 봐요'] }, tc: { N: ['유리관을 기울이거나 굵은 관을 쓰면 수은 기둥은', '높이 올라갈수록 기압은'], C: ['높아진다', '낮아진다', '높이가 같다'], a: [2, 1], w: ['표에서 해수면에서 잰 수은 기둥의 높이를 견주어 봐요', '오른쪽 그래프의 점이 어떻게 움직였는지 떠올려 봐요'] }, k0: { N: ['한랭 전선의 구름', '비가 내리는 모습'], C: CL, a: [0, 3], w: CW }, k1: { N: ['온난 전선의 구름', '비가 내리는 모습'], C: CL, a: [1, 2], w: CW }, fc: { N: ['한랭 전선의 전선면', '온난 전선의 전선면'], C: ['경사가 완만하다', '경사가 없다', '경사가 급하다'], a: [2, 0], w: ['위의 단추로 전선을 바꾸고 단면을 봐요', '위의 단추로 전선을 바꾸고 단면을 봐요'] } };
const PCk = () => (S.g === 'g2' ? (S.cm && !full(S.wd) ? 'wd' : '') : S.g === 'g3' ? (S.tl && full(S.us) && S.al && !full(S.tc) ? 'tc' : '') : S.g === 'g4' ? (S.fp[S.ft] >= 1 && S.fr[S.ft] && !full(S['k' + S.ft]) ? 'k' + S.ft : full([...S.k0, ...S.k1]) && !full(S.fc) ? 'fc' : '') : ''), PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => { const k = kit.d && kit.d.n[0] !== 'p' && kit.d.n[0] !== 'n' ? '' : PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => { if (kit.d && kit.d.n[0] !== 'c') return null; if (S.g === 'g1') return hot() && dif() && S.pd < 0 ? ['pd', 'pd'] : null; if (S.g === 'g2') return S.wa && S.lo !== 1 && Math.abs(dT2()) >= 8 ? ['lo', 'lo'] : null; return null; }, done = { g1: () => recO(true, 1) && recO(false, 1), g2: () => full(S.wd), g3: () => full(S.tc), g4: () => full(S.fc) };
const qH = (i) => { const w = tall() ? 480 : 370; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 350 : 370), y: W.H - (tall() ? 172 : 122), w: 236, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? (n > 3 ? 188 : 236) : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - (tall() && n > 3 ? 10 : 26), h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));

/* ───────── 알갱이·바람막이·접시 ───────── */
const DM = new THREE.Object3D(), inst = (g, m, n) => { const e = new THREE.InstancedMesh(g, m, n); e.frustumCulled = false; e.k = 0; e.put = (x, y, z, s, t = s, rz = 0) => { if (e.k >= n || s < .002) return; DM.position.set(x, y, z); DM.rotation.set(0, 0, rz); DM.scale.set(s, t, s); DM.updateMatrix(); e.setMatrixAt(e.k++, DM.matrix); }; lab.add(e); return e; };
const SG = new THREE.SphereGeometry(1, 14, 10), MOL = inst(SG, fl(0x3E8EDB, { emissive: 0x1B4F8A, emissiveIntensity: .25 }), 170), INS = [MOL];
const R_ = rnd(41), WX = 4.1, WH = 3.6;
/* 공기의 흐름: 한 바퀴 도는 고리. s > 0이면 오른쪽이 따뜻함(지표 부근은 오른쪽으로, 오른쪽에서 위로) */
const flow = (x, y, s) => { const a = Math.PI * (x + WX) / (2 * WX), b = Math.PI * y / WH; return [s * Math.sin(a) * Math.cos(b), -s * Math.cos(a) * Math.sin(b) * WH / (2 * WX) * 1.4]; };
const EXP = GP(); lab.add(EXP); const PAP = fl(0xC79B62, { roughness: .95, clearcoat: 0 }), PAP2 = fl(0xB5884F, { roughness: .95, clearcoat: 0 });
{ const t = rbc(15.4, .3, 8.6, .14, WOOD); t.position.set(.6, -.17, 1.1); EXP.add(sh(t)); const bx = (w, h, d, x, y, z, m) => { const e = mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z); EXP.add(sh(e)); return e; }; bx(8.5, 3.5, .1, 0, 1.75, -1.75, PAP); bx(.1, 3.5, 2.6, -4.2, 1.75, -.5, PAP2); bx(.1, 3.5, 2.6, 4.2, 1.75, -.5, PAP2); for (let i = -8; i <= 8; i++) bx(.02, 3.46, .02, i * .5, 1.75, -1.69, PAP2); }
const WAT = new THREE.MeshPhysicalMaterial({ color: 0x4F9BD6, roughness: .06, transparent: true, opacity: .86, clearcoat: 1, envMapIntensity: 1.5 }), SANDM = new THREE.MeshStandardMaterial({ map: tex(256, 256, (c, w, h) => { c.fillStyle = '#DDB876'; c.fillRect(0, 0, w, h); const r = rnd(9); for (let i = 0; i < 9000; i++) { c.fillStyle = ['#C89A54', '#EBCF98', '#B4843F', '#F4E2B8'][Math.floor(r() * 4)]; c.fillRect(r() * w, r() * h, 1.6, 1.6); } }), roughness: 1, emissive: 0xFF5A20, emissiveIntensity: 0 });
const DW = 2.9, DD = 2.1, trayG = (m) => { const g = GP(), s = fl(0xEDF1F2, { metalness: .2, roughness: .3 }), b = (w, h, d, x, y, z) => g.add(mesh(new THREE.BoxGeometry(w, h, d), s, x, y, z)); b(DW, .06, DD, 0, .03, 0); b(DW, .55, .06, 0, .275, DD / 2); b(DW, .55, .06, 0, .275, -DD / 2); b(.06, .55, DD, DW / 2, .275, 0); b(.06, .55, DD, -DW / 2, .275, 0); let f; if (m === 1) f = mesh(new THREE.BoxGeometry(DW - .08, .4, DD - .08), WAT, 0, .27); else { const q = new THREE.PlaneGeometry(DW - .08, DD - .08, 46, 34); q.rotateX(-Math.PI / 2); const p = q.attributes.position, r = rnd(5); for (let i = 0; i < p.count; i++) p.setY(i, .44 + Math.sin(p.getX(i) * 2.3) * Math.cos(p.getZ(i) * 2.9) * .035 + r() * .025); q.computeVertexNormals(); f = mesh(q, SANDM); g.add(mesh(new THREE.BoxGeometry(DW - .08, .38, DD - .08), SANDM, 0, .24)); } g.add(f); sh(g); const t = GP(); t.add(sh(mesh(new THREE.BoxGeometry(.62, .34, .12), fl(0x37434A), 0, 1.02)), mesh(new THREE.BoxGeometry(.48, .2, .02), MM(0xBFE3C8), 0, 1.03, .065), rod(.022, .62)); t.children[2].position.y = .56; g.th = t; g.add(t); return g; };
const DSH = [[trayG(1), trayG(2)], [trayG(1), trayG(2)]], SRC = [trayG(1), trayG(2)], dX = (i) => (i ? 1.95 : -1.95), sX = (i) => (i ? -1.5 : -4.2), SZ = 3.5; DSH.flat().forEach((g) => EXP.add(g)); DSH.forEach((q, i) => q.forEach((g) => { g.th.position.set(i ? 1.1 : -1.1, 0, -.7); }));
SRC.forEach((g) => { g.th.visible = false; g.y = GP(); for (const k of [-1, 1]) { const e = rod(.06, DW + .5, yel()), f = rod(.06, DD + .5, yel()); e.rotation.z = Math.PI / 2; e.position.set(0, .07, k * (DD / 2 + .25)); f.rotation.x = Math.PI / 2; f.position.set(k * (DW / 2 + .25), .07, 0); g.y.add(e, f); } g.add(g.y); g.scale.setScalar(.8); EXP.add(g); });
/* 적외선등 */
const LMP = GP(), RLT = new THREE.PointLight(0xFF6A3A, 0, 12, 1.6); { const h = mesh(lathe([[.16, 1.05], [.26, 1], [.34, .7], [.95, .1], [1, 0], [.96, 0], [.9, .1], [.3, .68], [.2, .95]], 48), fl(0x8E9AA0, { metalness: .6, roughness: .3 })), b = mesh(new THREE.SphereGeometry(.42, 28, 20), new THREE.MeshStandardMaterial({ color: 0x9C3A2A, roughness: .25, emissive: 0xFF3A12, emissiveIntensity: 0 }), 0, .22), c = rod(.03, 7, BLK); c.position.y = 4.5; LMP.b = b.material; LMP.y = ring(1.08, .05); LMP.y.rotation.x = Math.PI / 2; LMP.add(sh(h), b, c, LMP.y); EXP.add(LMP, RLT); }
const CONE = mesh(new THREE.CylinderGeometry(.9, 3.9, 4.1, 48, 1, true), MM(0xFF7A3A, { transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide }), 0, 2.55, -.1); CONE.scale.z = .5; CONE.renderOrder = 7; EXP.add(CONE);
const LON = [0, 4.75], LOF = [6.4, 3.3];
/* 향과 연기 */
const INC = GP(); { INC.add(sh(mesh(new THREE.CylinderGeometry(.26, .32, .16, 28), fl(0x6D7F86), 0, .08))); const s = rod(.028, .85, fl(0x7A4A2C)); s.position.y = .55; INC.tip = mesh(SG, MM(0xFF5A26), 0, .98); INC.tip.scale.setScalar(.045); INC.y = ring(.46, .045); INC.y.rotation.x = Math.PI / 2; INC.y.position.y = .12; INC.add(s, INC.tip, INC.y); EXP.add(INC); } const IOF = [1.1, 0, SZ];
const SMT = tex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), SMK = Array.from({ length: 80 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SMT, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.renderOrder = 8; EXP.add(s); return s; });
function smoke(dt, x0, s) { A.sp += dt * 16; while (A.sp > 1) { A.sp--; if (A.sm.length < 80) A.sm.push({ x: x0, y: .98, z: 0, a: 0, r: R_() }); } A.sm.forEach((p) => { const v = flow(p.x, p.y, s * 1.7); p.x += (v[0] + (p.r - .5) * .16) * dt; p.y = clamp(p.y + (v[1] + .42 * (1 - p.y / 4.4)) * dt, .3, 4.4); p.z += (p.r - .5) * .1 * dt; p.a += dt / 4.4; p.x = clamp(p.x, -4, 4); }); A.sm = A.sm.filter((p) => p.a < 1); }

/* ───────── ② 두 지표와 공기 ───────── */
const LND = GP(); lab.add(LND); const PAT = [-1, 1].map((k) => { const m = fl(0x7FB56B, { roughness: .9, clearcoat: 0 }), e = rbc(4.05, .5, 3.4, .06, m); e.position.set(k * 2.06, .02, 0); LND.add(sh(e)); return m; });
{ const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8.2, WH, 3.3)), new THREE.LineBasicMaterial({ color: 0x6E93AE, transparent: true, opacity: .45 })); e.position.y = WH / 2 + .03; LND.add(e); const r = rnd(8); for (let i = 0; i < 90; i++) { const g = mesh(new THREE.ConeGeometry(.03, .16, 5), fl(0x5E9A4C), (r() * 2 - 1) * 4, .08, (r() * 2 - 1) * 1.6); LND.add(g); } }
const arw = (c, l, w = .13) => { const g = GP(), m = fl(c, { emissive: c, emissiveIntensity: .25 }), s = mesh(new THREE.CylinderGeometry(w, w, l - w * 3.6, 18), m, 0, (l - w * 3.6) / 2), h = mesh(new THREE.ConeGeometry(w * 2.3, w * 4, 24), m, 0, l - w * 2); g.add(sh(s), sh(h)); return g; }, AUP = arw(0xE2503C, 2, .15), ADN = arw(0x2A6FC4, 2, .15), AWD = arw(0x2F8F7B, 2.6, .19); LND.add(AUP, ADN, AWD);
const PRT = Array.from({ length: 150 }, () => ({ x: (R_() * 2 - 1) * 3.95, y: .12 + R_() * 3.3, z: (R_() * 2 - 1) * 1.5, r: R_() })), pX = (p, s) => { const X = p.x / WX; return (X - .42 * s * (1 - X * X) * (1 - p.y / WH)) * WX; };
const near = (k, s) => PRT.filter((p) => p.y < 1.3 && Math.sign(pX(p, s)) === k).length;

/* ───────── ③ 수은 그릇과 유리관: 1칸 = 20 cm ───────── */
const TOR = GP(); lab.add(TOR); const CM = 1 / 20, HGM = new THREE.MeshStandardMaterial({ color: 0xC9D0D4, metalness: 1, roughness: .12, side: THREE.DoubleSide });
{ const t = rbc(12.5, .3, 6, .14, WOOD); t.position.set(1.2, -.17, .6); TOR.add(sh(t)); const pf = [[0, .04], [1.35, .04], [1.62, .18], [1.72, .5], [1.75, 1.05]], g = lathe(pf, 64); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(g, glassMat({ side: s, min: .06 })); m.renderOrder = s === THREE.BackSide ? 2 : 8; TOR.add(m); } TOR.add(sh(mesh(lathe([[0, .06], [1.32, .06], [1.6, .2], [1.69, .5], [1.71, .8], [0, .8]], 64), HGM))); }
const SUR = .8, BOT = .3, tubeG = (r) => { const g = GP(), T = 120 * CM + SUR - BOT, q = lathe([[r, 0], [r, T - r], [r * .9, T - r * .5], [r * .6, T - r * .12], [0, T]], 32); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(q, glassMat({ side: s, min: .16, edge: .7 })); m.renderOrder = s === THREE.BackSide ? 3 : 7; g.add(m); } const h = mesh(new THREE.CylinderGeometry(r * .82, r * .82, 1, 28), HGM); g.add(h); g.h = h; g.T = T; g.r = r; g.y = ring(r + .16, .05); g.y.rotation.x = Math.PI / 2; g.add(g.y); TOR.add(g); return g; }, TUB = [tubeG(.13), tubeG(.27)], tHX = (i) => 4.1 + i * 1.5, setHg = (g, l) => { const L_ = l + (SUR - BOT); g.h.scale.y = L_; g.h.position.y = L_ / 2 + .01; };
const RUL = GP(); { const p = mesh(new THREE.BoxGeometry(.5, 5.6, .05), new THREE.MeshStandardMaterial({ map: tex(100, 1120, (c, w, h) => { c.fillStyle = '#FBFBF7'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#20312A'; c.lineWidth = 3; c.font = FN(30, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; for (let i = 0; i <= 112; i += 2) { const y = h - i * 10; c.beginPath(); c.moveTo(w, y); c.lineTo(w - (i % 10 ? 16 : 34), y); c.stroke(); if (i % 10 === 0 && i) c.fillText(i, 6, y); } }), roughness: .6 }), 0, 2.8); RUL.add(sh(p)); RUL.position.set(-2.5, SUR, -.2); TOR.add(RUL); }
const PDN = [-1.1, 1.1].map((x) => { const g = arw(0xD2603A, 1.2, .1); g.rotation.x = Math.PI; g.position.set(x, SUR + 1.3, .5); TOR.add(g); return g; }), HGA = arw(0x51648F, 1, .09); TOR.add(HGA);

/* ───────── ④ 전선 ───────── */
const FK = .185, FRN = new Fronts(FK); lab.add(FRN.scene); FRN.scene.position.y = .1; const PSH = arw(YE, 5.2, .5); PSH.rotation.z = -Math.PI / 2; FRN.scene.add(PSH); PSH.traverse((m) => { if (m.isMesh) { m.renderOrder = 12; m.material.transparent = true; m.castShadow = false; } });
const AX = () => (S.ft ? [-28, -17] : [-27, -8]), pushX = () => AX()[0] + (AX()[1] - AX()[0]) * S.fp[S.ft], PY = () => (S.ft ? 10.5 : 3), wv = (x, y, z) => at(x * FK, y * FK + .1, z * FK);

/* ───────── 자리 ───────── */
const PW = 460, topP = () => ({ x: tall() || S.g === 'g2' ? W.W / 2 : (W.W - PW) / 2, y: W.top + (tall() ? tpH() + 90 : 90) }), lmP = () => at(S.lm ? LON[0] : LOF[0], (S.lm ? LON[1] : LOF[1]) + .5, 0), loP = () => at(LON[0], LON[1] + .5, 0), srP = (i) => at(sX(i), .3, SZ), dsP = (i) => at(dX(i), .35, 0), inP = () => at(IOF[0], .5, IOF[2]), ioP = () => at(0, .5, 0), arP = () => at(0, .75, 1.5), tuP = (i) => at(tHX(i), 3, 1), boP = () => at(0, SUR, .6), tipP = () => { const g = TUB[S.tb - 1]; return at(Math.sin(A.ti * RD) * g.T * .95, BOT + Math.cos(A.ti * RD) * g.T * .95, 0); }, tiAt = (v) => at(Math.sin(v * RD) * TUB[0].T * .95, BOT + Math.cos(v * RD) * TUB[0].T * .95, 0), psP = () => wv(pushX() + 2.4, PY(), S.ct ? -1.2 : 6), viP = (x = S.vx) => wv(x, 1.2, VILLAGE_Z);
const BT = () => { if (S.g === 'g4') return [['n4', S.ft ? '한랭 전선 보기' : '온난 전선 보기'], ['n5', S.ct ? '단면 닫기' : '단면 보기', S.ct]]; if (Q() || PC()) return []; if (S.g === 'g1') return hot() ? [['n1', '다시 가열하기']] : []; if (S.g === 'g3') return S.tb ? [['n3', '관 꺼내기']] : []; return []; };
const bP = (n) => { const L = BT(), i = Math.max(0, L.findIndex((b) => b[0] === n)), x = S.g === 'g4' && !tall() ? 112 + i * 194 : (tall() ? W.W / 2 : (W.W - PW) / 2) + (i - ((L.length || 1) - 1) / 2) * 194; return { x, y: S.g === 'g4' ? (tall() ? W.top + tpH() + 60 : W.top + 34) : W.H - (tall() ? 46 : 34), w: 180, h: 44 }; };
/* 손잡이가 있는 막대: [이름, x, y, 폭, 값, 최소, 최대] */
const sls = () => { if (shell.locked || Q() || PC()) return []; if (S.g === 'g2') { const w = tall() ? 250 : 330; return [0, 1].map((i) => ['s' + (i + 1), at(i ? 2.06 : -2.06, 0, 0).x, W.H - (tall() ? 60 : 50), w, S.T[i], 10, 40]); } if (S.g === 'g3' && S.tb) return [['s3', tall() ? W.W / 2 : (W.W - PW) / 2, W.H - (tall() ? 112 : 92), tall() ? 440 : 480, S.h, 0, 10]]; return []; }, slP = (n, v) => { const q = sls().find((s) => s[0] === n); return q ? { x: q[1] + (((v ?? q[4]) - q[5]) / (q[6] - q[5]) - .5) * q[3], y: q[2] } : { x: W.W / 2, y: W.H - 60 }; };
const APP = document.documentElement.classList.contains('app');   // 휴대폰 앱(낮은 가로 화면)
const gfP = () => (tall() ? { x: 20, y: W.top + 44, w: 390, h: 216 } : APP && S.g === 'g3' ? { x: W.W - 466, y: 96, w: 450, h: 214 } : { x: W.W - 466, y: 150, w: 450, h: S.g === 'g3' ? 320 : 280 }), tpH = () => (S.g === 'g2' ? 36 : S.g === 'g4' ? 214 : 270);
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), b0 = q ? (T ? 300 : 140) : p ? (T ? 260 : 206) : S.g === 'g2' ? (T ? 130 : 124) : S.g === 'g3' && S.tb ? (T ? 170 : 150) : T ? 86 : 66, tp = T ? tpH() + (S.g === 'g4' ? 84 : 0) : S.g === 'g4' ? 34 : S.g === 'g2' ? 0 : -14, F = (f, pi) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - (T || S.g === 'g2' ? 0 : PW), h: h - t - b0 - tp }, { snap, pitch: pi });
  if (S.g === 'g1') return F({ x: .5, y: 2.05, z: .8, w: 14.4, h: 7.8 }, .3); if (S.g === 'g2') return F({ x: 0, y: 1.6, z: 0, w: 9.2, h: 4.7 }, .22);
  if (S.g === 'g3') return F(S.tb ? { x: .8, y: 3.4, z: 0, w: 9.5, h: 7.9 } : { x: 1.7, y: 3.2, z: 0, w: 10, h: 7.6 }, .16); F({ x: 0, y: .95, z: 0, w: 12.4, h: 5.2 }, .3);
}
W.onSize = () => { yaw0(); lab.yaw = lab.y0; frame(true); lab.touch(600); }; const yaw0 = () => { lab.y0 = S.g === 'g4' ? (S.ct ? 0 : -.3) : 0; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), tiH = (t) => look(tbP, t), slH = (n, v, t) => H(() => slP(n), () => slP(n, v), t);
const heatH = (df) => { const n = S.m; if (!hot()) { if (!n[0] || !n[1] || (n[0] !== n[1]) !== df) { const i = !n[0] ? 0 : 1, k = !n[0] ? 0 : df ? 2 - n[0] : n[0] - 1; return H(() => srP(k), () => dsP(i), '접시를 바람막이 안의 빈 자리로 끌어요'); } return S.lm ? look(() => tbP(), '10분이 될 때까지 온도의 변화를 봐요') : H(lmP, loP, '적외선등을 두 접시의 가운데 위로 끌어요'); } if ((n[0] !== n[1]) !== df) return H(() => srP(df ? 2 - n[0] : n[0] - 1), () => dsP(1), '다른 접시로 바꾸어 놓아요'); if (df && S.pd < 0) return look(qS, '예상한 카드를 이 빈칸으로 끌어요'); return S.ic ? look(() => at(0, 1.6, 0), '향 연기가 어느 쪽으로 움직이는지 봐요') : H(inP, ioP, '향을 두 접시 사이로 끌어요'); };
const stH = (f) => (!S.tb ? H(() => tuP(0), boP, '수은을 가득 채운 유리관을 그릇으로 끌어요') : f()), frH = (k, f) => () => (S.ft !== k ? btH4('n4', '눌러서 다른 전선으로 바꿔요') : f()), btH4 = (n, t) => clkH(() => bP(n), t);
const MISSIONS = [
  { id: 'dishes', tab: 'g1', label: '접시', text: '땅과 바다를 흉내 내요. 물과 모래를 담은 접시를 바람막이 안에 하나씩 놓아 보세요', ok: () => !!S.pt, hint: () => heatH(true) },
  { id: 'heat', tab: 'g1', label: '가열', text: '적외선등으로 10분 동안 가열해 물과 모래의 온도를 견주어 보세요', ok: () => recO(true), hint: () => heatH(true) },
  { id: 'predict', tab: 'g1', label: '예상', text: '두 접시 사이에 향을 피우면 지표 부근에서 연기는 어느 쪽으로 움직일까요? 예상해 보세요', ok: () => S.pd >= 0, hint: () => heatH(true) },
  { id: 'smoke', tab: 'g1', label: '연기', text: '두 접시 사이에 향을 놓고 연기가 움직이는 방향을 확인하세요', ok: () => recO(true, 1), hint: () => heatH(true) },
  { id: 'same', tab: 'g1', label: '변인', text: '두 접시에 같은 것을 담고 가열해도 연기가 옆으로 움직일까요? 확인해 보세요', ok: () => recO(false, 1), hint: () => heatH(false) },
  { id: 'warmAir', tab: 'g2', label: '온도차', text: '두 지표의 온도를 다르게 하고 공기 알갱이의 움직임을 살펴보세요', ok: () => !!S.wa, hint: () => slH('s2', 34, '손잡이를 끌어 지표의 온도를 바꿔요') },
  { id: 'lowP', tab: 'g2', label: '기압', text: '따뜻한 지표 부근의 기압은 주변과 견주어 어떨까요?', ok: () => S.lo === 1, hint: () => (Q() ? look(() => at(0, .6, 1), '두 지표 부근의 알갱이가 얼마나 촘촘한지 견주어 봐요') : slH('s2', 34, '두 지표의 온도를 다르게 해요')) },
  { id: 'arrow', tab: 'g2', label: '바람긋기', text: '지표 부근에서 부는 바람의 방향을 화살표로 그어 보세요', ok: () => !!S.ar, hint: () => (Math.abs(dT2()) < 3 ? slH('s2', 34, '두 지표의 온도를 다르게 해요') : look(arP, '노란 점에서 바람이 부는 쪽으로 끌어요')) },
  { id: 'flip', tab: 'g2', label: '반대바람', text: '바람이 반대쪽으로 불게 하려면 어떻게 해야 할까요?', ok: () => !!S.fl, hint: () => slH(S.ar > 0 ? 's1' : 's2', 36, '두 지표의 온도를 바꾸어 봐요') },
  { id: 'calm', tab: 'g2', label: '바람없음', text: '이번에는 바람이 불지 않게 해 보세요', ok: () => !!S.cm, hint: () => look(() => slP('s1'), '두 지표의 온도를 바꾸며 바람이 언제 멈추는지 봐요') },
  { id: 'windCmp', tab: 'g2', label: '바람정리', text: '바람이 부는 까닭을 정리해 보세요', ok: () => full(S.wd), hint: () => (S.cm ? look(() => b2G(0), '알맞은 카드를 골라 빈칸에 놓아요') : null) },
  { id: 'stand', tab: 'g3', label: '유리관', text: '수은을 가득 채운 유리관을 수은 그릇에 거꾸로 세우면 어떻게 될까요?', ok: () => S.us.some(Boolean), hint: () => stH(() => null) },
  { id: 'tilt', tab: 'g3', label: '기울기', text: '해수면(0 km)에서 유리관을 30° 이상 기울이고 수은 기둥의 높이를 견주어 보세요', ok: () => !!S.tl, hint: () => stH(() => (S.h ? slH('s3', 0, '손잡이를 왼쪽 끝으로 끌어요') : H(tipP, () => tiAt(35), '유리관의 끝을 옆으로 끌어 기울여요'))) },
  { id: 'wide', tab: 'g3', label: '관굵기', text: '굵기가 다른 유리관을 쓰면 수은 기둥의 높이가 달라질까요?', ok: () => full(S.us), hint: () => (S.tb ? btH('n3', '눌러서 지금 관을 꺼내요') : H(() => tuP(S.us[0] ? 1 : 0), boP, '다른 유리관을 그릇으로 끌어요')) },
  { id: 'alt', tab: 'g3', label: '높이', text: '3 km보다 높은 곳으로 올라가면 기압과 수은 기둥은 어떻게 될까요?', ok: () => !!S.al, hint: () => stH(() => slH('s3', 5, '손잡이를 오른쪽으로 끌어 높은 곳으로 올라가요')) },
  { id: 'torCmp', tab: 'g3', label: '기압정리', text: '기압과 수은 기둥에 대해 알아낸 것을 정리해 보세요', ok: () => full(S.tc), hint: () => (PCk() ? tiH('표에서 두 줄씩 견주어 봐요') : null) },
  { id: 'coldFull', tab: 'g4', label: '한랭전선', text: '찬 기단이 따뜻한 기단 쪽으로 이동해요. 화살표를 끝까지 끌어 한랭 전선을 만들어 보세요', ok: () => S.fp[0] >= 1, hint: frH(0, () => H(psP, () => wv(AX()[1] + 4, PY(), 6), '화살표를 오른쪽 끝까지 끌어요')) },
  { id: 'coldRain', tab: 'g4', label: '한랭비', text: '관측 마을을 옮겨 비가 내리는 곳을 찾아보세요', ok: () => !!S.fr[0], hint: frH(0, () => (S.fp[0] < 1 ? H(psP, () => wv(AX()[1] + 4, PY(), 6), '먼저 전선을 끝까지 만들어요') : look(viP, '마을을 좌우로 끌며 날씨를 살펴봐요'))) },
  { id: 'coldTag', tab: 'g4', label: '한랭구름', text: '한랭 전선에서 생기는 구름과 비의 모습을 정리해 보세요', ok: () => full(S.k0), hint: frH(0, () => look(() => wv(4, 11, 0), '구름의 모양과 비가 내리는 곳의 넓이를 봐요')) },
  { id: 'warmFull', tab: 'g4', label: '온난전선', text: '이번에는 온난 전선이에요. 따뜻한 기단을 찬 기단 쪽으로 이동시켜 보세요', ok: () => S.fp[1] >= 1, hint: frH(1, () => H(psP, () => wv(AX()[1] + 4, PY(), 6), '화살표를 오른쪽 끝까지 끌어요')) },
  { id: 'warmRain', tab: 'g4', label: '온난비', text: '온난 전선에서도 마을을 옮겨 비가 내리는 곳을 찾아보세요', ok: () => !!S.fr[1], hint: frH(1, () => (S.fp[1] < 1 ? H(psP, () => wv(AX()[1] + 4, PY(), 6), '먼저 전선을 끝까지 만들어요') : look(viP, '마을을 좌우로 끌며 날씨를 살펴봐요'))) },
  { id: 'warmTag', tab: 'g4', label: '온난구름', text: '온난 전선에서 생기는 구름과 비의 모습을 정리해 보세요', ok: () => full(S.k1), hint: frH(1, () => look(() => wv(4, 9, 0), '구름의 모양과 비가 내리는 곳의 넓이를 봐요')) },
  { id: 'frontCmp', tab: 'g4', label: '전선면', text: '두 전선의 전선면을 단면으로 견주어 보세요', ok: () => full(S.fc), hint: () => (S.ct ? clkH(() => bP('n4'), '눌러서 두 전선을 번갈아 봐요') : clkH(() => bP('n5'), '눌러서 전선의 단면을 봐요')) },
];
const GROUPS = [{ id: 'g1', tab: '1 물과 모래', name: '물과 모래 가열하기' }, { id: 'g2', tab: '2 바람', name: '바람이 부는 까닭' }, { id: 'g3', tab: '3 기압', name: '토리첼리 실험' }, { id: 'g4', tab: '4 전선', name: '한랭 전선과 온난 전선' }];
const shell = new StageShell({
  unit: '15-3-2-3-01', title: '기압과 바람, 전선', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || g === 'g4' || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], smokeDir: S.rec.filter((r) => r[2] !== 9).map((r) => recS(r)).join(', '), fronts: `${S.fp[0] >= 1 ? '한랭✓' : '한랭○'} ${S.fp[1] >= 1 ? '온난✓' : '온난○'}` }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
const dirS = (r) => (r[2] === 9 ? '&nbsp;' : !r[2] ? '곧게 위로' : r[2] > 0 ? '왼쪽 → 오른쪽' : '오른쪽 → 왼쪽'), recS = (r) => `${NMm[r[0]]}-${NMm[r[1]]}:${!r[2] ? '위로' : r[2] > 0 ? NMm[r[0]] + '→' + NMm[r[1]] : NMm[r[1]] + '→' + NMm[r[0]]}`;
function push() {
  const r = (v) => +v.toFixed(1), H_ = hg(S.h), wx = villageWeather(ty(), S.fp[S.ft], S.vx), lt = S.rec.filter((q) => q[2] !== 9);
  if (!shell.locked) window.SimBridge.setState({ tab: { g1: 'heat', g2: 'wind', g3: 'torricelli', g4: 'fronts' }[S.g], leftMaterial: NMm[S.m[0]], rightMaterial: NMm[S.m[1]], lampOn: !!S.lm, heatMin: r(S.t), tempLeftC: S.m[0] ? r(tmp(S.m[0], S.t)) : '', tempRightC: S.m[1] ? r(tmp(S.m[1], S.t)) : '', materialsTried: S.rec.map((q) => `${NMm[q[0]]}-${NMm[q[1]]}`).join(','), smokeDir: lt.map(recS).join(','), predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], groundLeftC: S.T[0], groundRightC: S.T[1], highPressureSide: Math.abs(dT2()) < 1 ? 'none' : dT2() > 0 ? 'left' : 'right', tubeWidth: ['', '가는 관', '굵은 관'][S.tb], tiltDeg: S.ti, altitudeKm: S.h, pressureHpa: Math.round(pr(S.h)), hgHeightCm: r(H_), hgLengthCm: r(H_ / Math.cos(S.ti * RD)), frontType: ty(), frontProgress: Math.round(S.fp[S.ft] * 100), frontsDone: ['cold', 'warm'].filter((_, i) => S.fp[i] >= 1).join(','), villageAir: wx.air, villageWeather: wx.sky });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); A = fr(); A.lx = S.lm ? LON[0] : LOF[0]; A.ly = S.lm ? LON[1] : LOF[1]; yaw0(); lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['모래는 물보다 온도가 더 많이 올라가고, 지표 부근의 공기는 물 쪽에서 모래 쪽으로 움직여요. 온도 차이가 없으면 옆으로 움직이지 않아요', 'g2'], g2: ['따뜻한 지표 위의 공기는 팽창하며 올라가 퍼져 나가서 지표 부근의 기압이 낮아져요. 기압 차이 때문에 공기가 이동하는 것이 <b>바람</b>이에요', 'g3'], g3: ['수은 기둥 약 76 cm가 누르는 압력이 <b>1기압</b>(1013 hPa)이에요. 높이 올라갈수록 공기의 양이 줄어 기압이 낮아져요', 'g4'], g4: ['한랭 전선은 전선면의 경사가 급해 따뜻한 공기가 빠르게 상승하고, 온난 전선은 경사가 완만해 천천히 상승해요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a >= 0 && i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else { sound.chime(); hi(topP(), '따뜻한 공기는 팽창하며 올라가 주변으로 퍼져 나가요. 그래서 지표 부근의 기압이 낮아져요', 5200); } }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
const cold1 = () => { S.t = 0; S.lm = 0; S.ic = 0; A.sm = []; A.ob = 0; };
function heat(dt) {
  if (S.lm && !hot()) { const o = S.t; S.t = Math.min(10, S.t + dt * VT); run = .1; if (Math.floor(o) !== Math.floor(S.t)) push(); if (hot()) { const [a_, b] = S.m; if (!S.rec.some((r) => r[0] === a_ && r[1] === b)) { S.rec.push([a_, b, 9]); if (S.rec.length > 4) S.rec.shift(); } sound.ding(); talk(); push(); } }
  if (S.ic) { run = .1; const s = sq(dT1()); smoke(dt, 0, s); A.ob += dt; const r = S.rec.find((q) => q[0] === S.m[0] && q[1] === S.m[1]); if (A.ob > 3.6 && r && r[2] === 9) { r[2] = Math.sign(s); sound.chime(); const e = S.pd < 0 || !dif() ? '' : (S.pd === 0 ? '예상과 같아요. ' : '예상과 달라요. '); hi(topP(), e + (s ? `지표 부근의 연기가 ${NMm[s > 0 ? S.m[0] : S.m[1]]} 쪽에서 ${NMm[s > 0 ? S.m[1] : S.m[0]]} 쪽으로 움직였어요` : '연기가 옆으로 움직이지 않고 곧게 올라갔어요'), 4200); talk(); push(); } } else if (A.sm.length) { smoke(dt, 99, 0); A.sm = []; }
}
function bt(n) { const i = +n[1]; if (i === 1) cold1(); else if (i === 3) { S.tb = 0; S.ti = 0; A.ti = 0; } else if (i === 4) { S.ft ^= 1; S.vx = 22; } else if (i === 5) { S.ct ^= 1; yaw0(); lab.home(); } sound.tock(); live = 1.2; }
function setTube(i) { S.tb = i + 1; S.ti = 0; S.h = 0; A.ti = 0; A.hh = 118; S.us[i] = 1; sound.ding(); }
function setP(v) { const o = S.fp[S.ft]; v = clamp(v, 0, 1); if (v > .985) v = 1; S.fp[S.ft] = v; if (v >= 1 && o < 1) { if (rainy()) S.fr[S.ft] = 1; sound.chime(); push(); } else if (Math.floor(v * 10) !== Math.floor(o * 10)) sound.tap(); }
function rainy() { const w = villageWeather(ty(), S.fp[S.ft], S.vx); return S.fp[S.ft] >= 1 && /비|소나기/.test(w.sky); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(), b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  for (const s of sls()) { const k = slP(s[0]); if (Math.hypot(x - k.x, y - k.y) < 34) return { n: s[0], x: k.x, y: k.y }; }
  if (S.g === 'g1') return best([...(hot() ? [] : [nr('l0', lmP(), 1.1, 1)]), nr('d0', srP(0), 1.2, .7), nr('d1', srP(1), 1.2, .7), ...(S.ic ? [] : [nr('i0', inP(), .5, .8)])]);
  if (S.g === 'g2') return S.lo === 1 ? best([nr('a0', arP(), .5, .5)]) : null;
  if (S.g === 'g3') return S.tb ? best([nr('t9', tipP(), .5, .5)]) : best([0, 1].map((i) => nr('t' + i, tuP(i), .65, 3.4)));
  return best([nr('v0', viP(), .5, .5), nr('f0', psP(), .7, .45)]);
}
function grab(d) { live = .3; if (d && d.n === 'f0') A.gx = 0; }
function move(d) {
  live = .3; const n = d.n;
  if (n[0] === 's') { const q = sls().find((s) => s[0] === n) || A.sl; if (!q) return; A.sl = q; let v = clamp(((d.x - q[1]) / q[3] + .5) * (q[6] - q[5]) + q[5], q[5], q[6]); v = n === 's3' ? Math.round(v * 2) / 2 : Math.round(v); if (n === 's3') { if (v !== S.h) { S.h = v; if (v >= 3) S.al = 1; tilt2(); sound.tap(); } } else { const i = +n[1] - 1; if (v !== S.T[i]) { S.T[i] = v; sound.tap(); } } }
  else if (n === 'l0') { const p = lab.pick(d.x, d.y, 0); A.lx = p.x; A.ly = Math.max(1.6, p.y - .5); }
  else if (n === 't9') { const p = lab.pick(d.x, d.y, 0), v = clamp(Math.round(Math.atan2(p.x, Math.max(.4, p.y - BOT)) / RD), 0, 45); if (v !== S.ti) { if (Math.floor(v / 5) !== Math.floor(S.ti / 5)) sound.tap(); S.ti = v; tilt2(); } }
  else if (n === 'f0') { const p = lab.pick(d.x, d.y, (S.ct ? -1.2 : 6) * FK); setP((p.x / FK - 2.4 - AX()[0]) / (AX()[1] - AX()[0])); }
  else if (n === 'v0') { S.vx = clamp(lab.pick(d.x, d.y, VILLAGE_Z * FK).x / FK, -27, 27); const w = villageWeather(ty(), S.fp[S.ft], S.vx).sky; if (w !== A.wx) { A.wx = w; sound.tap(); } }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1]; live = .8; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n[0] === 's') { A.sl = null; if (still) hi({ x: d.x, y: d.y - 70 }, '좌우로 끌어 바꿔요', 1800); if (n !== 's3') wind2(); }
  else if (n === 'l0') { const q = loP(); if (Math.abs(d.x - q.x) < lab.u * 1.5 && d.y < at(0, 3.2, 0).y) { if (S.m[0] && S.m[1]) { if (!S.lm) sound.ding(); S.lm = 1; } else { S.lm = 0; hi(topP(), '먼저 두 접시를 바람막이 안에 놓아요', 2600); } } else { if (S.lm) { S.lm = 0; S.t = 0; sound.tock(); } else if (still) hi({ x: d.x, y: d.y + 90 }, '두 접시의 가운데 위로 끌어요', 2200); } }
  else if (n[0] === 'd') { const k = [0, 1].find((j) => Math.abs(d.x - dsP(j).x) < lab.u * 1.6 && Math.abs(d.y - dsP(j).y) < lab.u * 1.6); if (k === undefined) hi({ x: d.x, y: d.y - 90 }, '바람막이 안의 자리까지 끌어요', 2000); else { S.m[k] = i + 1; cold1(); if (dif()) S.pt = 1; sound.ding(); } }
  else if (n === 'i0') { const q = ioP(); if (Math.hypot(d.x - q.x, d.y - q.y) < lab.u * 1.6) { if (hot() && !(dif() && S.pd < 0)) { S.ic = 1; A.ob = 0; sound.ding(); } else hi(topP(), '먼저 두 접시를 10분 동안 가열해요', 2600); } else if (still) hi({ x: d.x, y: d.y - 80 }, '두 접시 사이로 끌어요', 2000); }
  else if (n === 'a0') { const dx = d.x - arP().x, s = Math.sign(dT2()); if (Math.abs(dx) < 40) hi({ x: d.x, y: d.y - 80 }, '바람이 부는 쪽으로 길게 끌어요', 2000); else if (Math.abs(dT2()) < 3) hi(topP(), '먼저 두 지표의 온도를 다르게 해요', 2600); else if (Math.sign(dx) !== s) { wrong(); hi(topP(), '지표 부근의 공기 알갱이가 어느 쪽으로 움직이는지 봐요', 3000); } else { S.ar = s; sound.chime(); } }
  else if (n === 't9') { if (still) hi({ x: d.x, y: d.y + 80 }, '옆으로 끌어 기울여요', 1800); else if (S.ti >= 30 && !S.tl) hi(topP(), '장소의 높이를 0 km로 하고 견주어 봐요', 2800); }
  else if (n[0] === 't') { const q = boP(); if (Math.abs(d.x - at(0, 3, 1).x) < Math.max(80, lab.u * 1.8)) setTube(i); else hi({ x: d.x, y: d.y - 60 }, '수은 그릇 위로 끌어요', 1800); void q; }
  else if (n === 'f0') { if (still) hi({ x: d.x, y: d.y - 80 }, '오른쪽으로 끌어 기단을 이동시켜요', 2200); }
  else if (n === 'v0') { if (rainy()) { shell.clearBubbles(); if (!S.fr[S.ft]) { S.fr[S.ft] = 1; sound.chime(); } } else if (S.fp[S.ft] >= 1 && !S.fr[S.ft]) hi({ x: d.x, y: d.y + 90 }, '이곳에는 비가 내리지 않아요. 다른 곳으로 옮겨 봐요', 2400); }
  talk(); push();
}
function tilt2() { if (S.ti >= 30 && !S.h) S.tl = 1; }
function wind2() { const D = dT2(); if (Math.abs(D) >= 8 && !S.wa) S.wa = 1; if (S.ar && Math.abs(D) >= 3 && Math.sign(D) === -S.ar) S.fl = 1; if (S.fl && Math.abs(D) < 1) S.cm = 1; }
function key() {
  const P = PC(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { const df = !recO(true, 1); if (!hot() || (S.m[0] !== S.m[1]) !== df) { if (!S.m[0] || !S.m[1] || (S.m[0] !== S.m[1]) !== df) { S.m = df ? [1, 2] : [2, 2]; cold1(); if (df) S.pt = 1; sound.ding(); } else { S.lm = 1; sound.ding(); } } else if (!S.ic) { S.ic = 1; A.ob = 0; sound.ding(); } else bt('n1'); }
  else if (S.g === 'g2') { if (!S.wa || S.lo !== 1) S.T = [20, 34]; else if (!S.ar) S.ar = Math.sign(dT2()) || 1; else if (!S.fl) S.T = [S.T[1], S.T[0]]; else S.T = S.cm ? [20, 34] : [25, 25]; wind2(); sound.ding(); }
  else if (S.g === 'g3') { if (!S.tb) setTube(S.us[0] ? 1 : 0); else if (!S.tl) { S.h = 0; S.ti = 35; S.tl = 1; sound.tap(); } else if (!full(S.us)) bt('n3'); else { S.h = S.h ? 0 : 5; if (S.h) S.al = 1; sound.tap(); } }
  else { if (S.fp[S.ft] < 1) setP(1); else if (!S.fr[S.ft]) { S.vx = 4; S.fr[S.ft] = 1; sound.chime(); } else bt('n4'); }
  live = 1.2; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; };
const sliders = (V_, lb) => sls().forEach((g) => { const k = slP(g[0]), x0 = g[1] - g[3] / 2, x1 = g[1] + g[3] / 2; under(V_, (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = '#51648F'; c.beginPath(); c.moveTo(x0, g[2]); c.lineTo(x1, g[2]); c.stroke(); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(k.x, k.y, 17, 0, 7); c.fill(); c.stroke(); }); nm(g[0], { x: g[1], y: g[2] - 48 }, lb(g), 0); });
const tbP = () => { const g = gfP(), n = nR(), h = (n + 1) * 28 + 8; void h; return S.g === 'g4' ? (tall() ? { x: W.W / 2, y: W.top + 44 } : { x: W.W - 241, y: 160 }) : tall() ? { x: (g.x + g.w + W.W) / 2 + 2, y: g.y } : { x: W.W - 241, y: g.y + g.h + 12 }; }, nR = () => (S.g === 'g1' ? Math.max(2, S.rec.length) : S.g === 'g3' ? 4 : 5);
/* 그래프 바탕: ax = [가로 최소, 최대, 간격, 이름, 세로 최소, 최대, 간격, 이름] */
function chart(V_, ax, f) {
  const g = gfP(), [x0, x1, dx, xn, y0, y1, dy, yn] = ax, X = (v) => g.x + 48 + (v - x0) / (x1 - x0) * (g.w - 68), Y = (v) => g.y + g.h - 40 - (v - y0) / (y1 - y0) * (g.h - 74);
  under(V_, (c) => {
    c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 14); c.fill(); c.lineJoin = c.lineCap = 'round'; c.font = FN(13, 600); c.textBaseline = 'middle'; c.lineWidth = 1; const ln = (a, b, e, h) => { c.beginPath(); c.moveTo(a, b); c.lineTo(e, h); c.stroke(); };
    for (let v = x0; v <= x1 + 1e-6; v += dx) { c.strokeStyle = '#DCE5E0'; ln(X(v), Y(y0), X(v), Y(y1)); c.fillStyle = '#54655D'; c.textAlign = 'center'; c.fillText(v, X(v), Y(y0) + 13); } for (let v = y0; v <= y1 + 1e-6; v += dy) { c.strokeStyle = '#DCE5E0'; ln(X(x0), Y(v), X(x1), Y(v)); c.textAlign = 'right'; c.fillText(v, X(x0) - 7, Y(v)); }
    c.textAlign = 'left'; c.fillText(yn, g.x + 10, g.y + 15); c.textAlign = 'right'; c.fillText(xn, g.x + g.w - 10, g.y + g.h - 11); f(c, X, Y, ln); c.restore();
  });
}
const COL = ['', '#3E8EDB', '#C98A2E'], hide = () => { [EXP, LND, TOR, FRN.scene].forEach((m) => { m.visible = false; }); };
function s1(V_, d, dt) {
  hide(); EXP.visible = true; if (!shell.locked) heat(dt); const fre = !Q() && !shell.locked, on = S.lm && !(d && d.n === 'l0'), T = tall();
  DSH.forEach((q, i) => q.forEach((g, m) => { g.visible = S.m[i] === m + 1; g.position.set(dX(i), .02, 0); })); SRC.forEach((g, i) => { const dr = d && d.n === 'd' + i; if (dr) { const p = pk(d.x, d.y, .5); g.position.set(p[0], .5, p[1]); } else g.position.set(sX(i), .02, SZ); g.y.visible = fre && (!d || dr) && !(S.lm && !hot()); });
  if (!(d && d.n === 'l0')) { const t = S.lm ? LON : LOF; A.lx = damp(A.lx, t[0], 9, dt); A.ly = damp(A.ly, t[1], 9, dt); if (Math.abs(A.lx - t[0]) + Math.abs(A.ly - t[1]) > .01) run = .1; } LMP.position.set(A.lx, A.ly, 0); LMP.y.visible = fre && !hot() && (!d || d.n === 'l0') && !S.lm; LMP.b.emissiveIntensity = on ? 2.4 : 0; RLT.intensity = on ? 26 : 0; RLT.position.set(0, 3.6, .2); CONE.visible = !!on; SANDM.emissiveIntensity = on ? .1 * S.t / 10 : 0;
  if (d && d.n === 'i0') { const p = pk(d.x, d.y, .5); INC.position.set(p[0], .3, p[1]); } else INC.position.set(...(S.ic ? [0, .02, 0] : [IOF[0], .02, IOF[2]])); INC.y.visible = fre && hot() && !S.ic && (!d || d.n === 'i0'); INC.tip.visible = !!S.ic;
  SMK.forEach((s, i) => { const p = A.sm[i]; s.visible = !!p; if (!p) return; s.position.set(p.x, p.y, p.z); s.scale.setScalar(.2 + p.a * .75); s.material.opacity = Math.min(1, p.a * 8) * (1 - p.a) * .75; });
  [0, 1].forEach((i) => { if (S.m[i]) nm('t' + i, at(dX(i) + (i ? 1.1 : -1.1), 1.35, -.7), `${NMm[S.m[i]]} <b style="font-size:18px">${f1(tmp(S.m[i], S.t))} °C</b>`, -14); else if (fre) nm('t' + i, at(dX(i), .3, 0), i ? '오른쪽 자리' : '왼쪽 자리', 0); });
  if (!Q()) { SRC.forEach((g, i) => { if (!(d && d.n === 'd' + i)) nm('s' + i, at(sX(i), 0, SZ + .95), NMm[i + 1], 10); }); if (!S.ic && !d) nm('ic', at(IOF[0], 0, SZ + .4), '향', 12); if (!S.lm && !d) nm('lm', at(LOF[0], LOF[1] - .2, 0), '적외선등', 14); nm('bw', at(-2.6, 3.2, -1.7), '바람막이', 0); }
  if (S.lm) nm('tm', { x: loP().x + (T ? 150 : 190), y: loP().y + 10 }, `가열 시간 <b style="font-size:18px">${Math.floor(S.t)}분 ${String(Math.floor(S.t % 1 * 60)).padStart(2, '0')}초</b>`, 0);
  chart(V_, [0, 10, 2, '가열 시간(분)', 15, 40, 5, '온도(°C)'], (c, X, Y) => { [0, 1].forEach((i) => { const m = S.m[i]; if (!m) return; c.strokeStyle = c.fillStyle = COL[m]; c.lineWidth = 3; c.setLineDash(i && S.m[0] === m ? [7, 7] : []); c.beginPath(); for (let k = 0; k <= 40; k++) { const t = S.t * k / 40; c.lineTo(X(t), Y(tmp(m, t))); } c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(X(S.t), Y(tmp(m, S.t)), 5, 0, 7); c.fill(); if (S.t > 2 && !(i && S.m[0] === m)) { c.textAlign = 'right'; c.font = FN(15, 700); c.fillText(NMm[m], X(S.t) - 10, Y(tmp(m, S.t)) - 14); } }); });
  tag('tb', tbP(), 'name', tb(thd(['왼쪽(10분)', '오른쪽(10분)', '연기']) + [...S.rec, null, null].slice(0, nR()).map((r) => (r ? `<tr>${td(`${NMm[r[0]]} ${B_(f1(tmp(r[0], 10)))} °C`)}${td(`${NMm[r[1]]} ${B_(f1(tmp(r[1], 10)))} °C`)}${td(dirS(r))}</tr>` : `<tr>${td('&nbsp;')}${td('')}${td('')}</tr>`)).join(''), T ? 13 : 15).replaceAll('padding:4px 9px', T ? 'padding:4px 5px' : 'padding:3px 9px')); btns(V_);
}
const cW = new THREE.Color(0xE08A4A), cC = new THREE.Color(0x6FA9C9), cM = new THREE.Color(0x8DB86E);
function s2(V_, d, dt) {
  hide(); LND.visible = true; run = .1; const D = dT2(), s = sq(D), k = Math.sign(s), T = tall(), q = !!Q(), p = PC(); PAT.forEach((m, i) => { const v = (S.T[i] - 25) / 15; m.color.copy(cM).lerp(v > 0 ? cW : cC, Math.abs(v)); });
  PRT.forEach((o) => { const v = flow(o.x, o.y, s * 1.5); o.x = clamp(o.x + v[0] * dt, -4, 4); o.y = clamp(o.y + v[1] * dt, .1, 3.5); const j = A.u * 1.7 + o.r * 40; MOL.put(pX(o, s) + Math.sin(j) * .05, o.y + Math.cos(j * 1.3) * .05, o.z, .075); });
  const sh1 = S.lo === 1 && !q; AWD.visible = !!S.ar && Math.abs(D) >= 3; AWD.rotation.z = -k * Math.PI / 2; AWD.position.set(-k * 1.3, .55, 1.5); AUP.visible = ADN.visible = full(S.wd) && Math.abs(D) >= 3; AUP.position.set(k * 3.1, .7, 1.2); ADN.position.set(-k * 3.1, 2.8, 1.2); ADN.rotation.z = Math.PI;
  [0, 1].forEach((i) => { const w = Math.abs(D) < 1 ? 0 : (i ? k : -k); if (sh1) nm('p' + i, at(i ? 2.9 : -2.9, .35, 1.75), `기압이 <b>${!w ? '같다' : w > 0 ? '낮다' : '높다'}</b>`, 0); if (q) nm('g' + i, at(i ? 2.06 : -2.06, -.4, 1.7), `${S.T[i]} °C`, 14); });
  if (AWD.visible) nm('wd', at(0, 1.05, 1.5), '지표 부근의 바람', -4); if (AUP.visible) { nm('u1', at(k * 3.1, 3.1, 1.2), '공기 상승', 0); nm('u2', at(-k * 3.1, 3.1, 1.2), '공기 하강', 0); }
  if (S.wa) nm('ct', { x: W.W / 2, y: W.top + (T ? 24 : 14) }, `지표 부근의 공기 알갱이 &nbsp;왼쪽 <b>${A.nl ?? near(-1, s)}개</b> · 오른쪽 <b>${A.nr ?? near(1, s)}개</b> <small>(차이를 크게 나타냈어요)</small>`, 0); A.wt -= dt; if (A.wt <= 0) { A.wt = .8; A.nl = near(-1, s); A.nr = near(1, s); }
  if (S.lo === 1 && !p && !shell.locked && (!S.ar || (d && d.n === 'a0'))) { const a_ = arP(), on = d && d.n === 'a0'; V_.front = (c) => { c.save(); c.lineCap = 'round'; c.strokeStyle = c.fillStyle = '#F2B138'; if (on) { const x = d.x, y = a_.y, g = Math.sign(x - a_.x) || 1; c.lineWidth = 12; c.beginPath(); c.moveTo(a_.x, y); c.lineTo(x - g * 14, y); c.stroke(); c.beginPath(); c.moveTo(x + g * 12, y); c.lineTo(x - g * 16, y - 20); c.lineTo(x - g * 16, y + 20); c.fill(); } c.beginPath(); c.arc(a_.x, a_.y, on ? 12 : 17 + Math.sin(A.u * 3) * 1.5, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.restore(); }; if (!on) nm('ar', a_, '여기서 바람이 부는 쪽으로 긋기', 40); }
  sliders(V_, (g) => `${g[0] === 's1' ? '왼쪽' : '오른쪽'} 지표 <b>${g[4]} °C</b>`);
}
function s3(V_, d, dt) {
  hide(); TOR.visible = true; const T = tall(), P = pr(S.h), H_ = hg(S.h), fre = !PC() && !shell.locked; if (S.tb) { const o = A.hh; A.hh = damp(A.hh, H_, 3.2, dt); if (Math.abs(A.hh - H_) < .05) A.hh = H_; if (A.hh !== o) run = .1; } A.ti = damp(A.ti, S.ti, 14, dt); if (Math.abs(A.ti - S.ti) > .05) run = .1; else A.ti = S.ti;
  TUB.forEach((g, i) => { const on = S.tb === i + 1, dr = d && d.n === 't' + i; g.visible = on || !S.tb; if (on) { g.position.set(0, BOT, 0); g.rotation.z = -A.ti * RD; const L_ = Math.min(119, A.hh / Math.cos(A.ti * RD)) * CM; setHg(g, L_); g.y.position.y = g.T * .95; g.y.visible = fre && (!d || d.n === 't9'); } else { g.rotation.z = 0; setHg(g, 119.5 * CM); if (dr) { const p = lab.pick(d.x, d.y, 1); g.position.set(p.x, Math.max(.05, p.y - 3), 1); } else g.position.set(tHX(i), .03, 1); g.y.position.y = .12; g.y.visible = fre && (!d || dr); } });
  PDN.forEach((g) => { g.scale.y = .3 + .7 * P / 1013; g.position.y = SUR + 1.3 * g.scale.y; }); HGA.rotation.x = Math.PI; HGA.scale.y = .3 + .7 * P / 1013; HGA.position.set(0, SUR + 1.05 * HGA.scale.y, .75); HGA.visible = !!S.tb && S.ti < 4; if (HGA.visible) nm('ha', at(3.2, SUR + .5, .75), '<span style="color:#51648F">수은 기둥이<br>누르는 압력</span> = 기압', 0);
  if (S.tb) { const y = SUR + A.hh * CM, a_ = at(-2.3, y, 0), b = at(4.6, y, 0); under(V_, (c) => { c.save(); c.strokeStyle = '#C2402D'; c.lineWidth = 2.5; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(a_.x, a_.y); c.lineTo(b.x, b.y); c.stroke(); c.restore(); }); nm('hh', at(-3.7, y, 0), `수은 기둥 <b style="font-size:18px">${f1(A.hh)} cm</b>`, -4); const g = TUB[S.tb - 1], m = (A.hh * CM + SUR - BOT) / Math.cos(A.ti * RD) + .55, mv = Math.max(m, SUR - BOT + 2.4); if (Math.abs(A.hh - H_) < 1) nm('vc', at(Math.sin(A.ti * RD) * mv + .75, BOT + Math.cos(A.ti * RD) * mv, 0), '진공', 0); } else TUB.forEach((g, i) => { if (!(d && d.n === 't' + i)) nm('n' + i, at(tHX(i), 0, 1.5), i ? '굵은 관' : '가는 관', 12); });
  nm('pa', at(1.1, SUR + 1.5, .5), '기압', -6); if (!S.tb) nm('hg', at(0, 0, 1.9), '수은', 12);
  chart(V_, [0, 1200, 400, '기압(hPa)', 0, 40, 10, '높이(km)'], (c, X, Y, ln) => { const r = rnd(3); c.fillStyle = 'rgba(62,142,219,.5)'; for (let i = 0; i < 420; i++) { const h = -7.5 * Math.log(1 - r() * .995); if (h < 40) { c.beginPath(); c.arc(X(900) + r() * (X(1200) - X(900)), Y(h), 1.4, 0, 7); c.fill(); } } c.fillStyle = '#54655D'; c.textAlign = 'center'; c.fillText('공기의 양', X(1050), Y(37)); c.strokeStyle = '#D2603A'; c.lineWidth = 3; c.beginPath(); for (let h = 0; h <= 40; h++) c.lineTo(X(pr(h)), Y(h)); c.stroke(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 1.6; c.setLineDash([5, 4]); ln(X(0), Y(S.h), X(1200), Y(S.h)); ln(X(P), Y(S.h), X(P), Y(0)); c.setLineDash([]); c.fillStyle = '#20312A'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(P), Y(S.h), 7, 0, 7); c.fill(); c.stroke(); });
  const H0 = '76.0 cm', rw = [['가는 관', '0 km', S.us[0] && H0], ['굵은 관', '0 km', S.us[1] && H0], ['30° 이상 기울임', '0 km', S.tl && H0], ['지금', `${S.h.toFixed(1)} km`, S.tb && `${f1(H_)} cm`]]; tag('tb', tbP(), 'name', tb(thd(['조건', '장소의 높이', '수은 기둥']) + rw.map((r, i) => `<tr>${td(r[0], i === 3 ? 'background:#E4F1EA' : '')}${td(r[1])}${td(r[2] ? B_(r[2]) : '&nbsp;')}</tr>`).join(''), T ? 13 : 15).replaceAll('padding:4px 9px', T ? 'padding:4px 6px' : 'padding:3px 10px'));
  const g = gfP(); nm('ph', tall() ? { x: (g.x + g.w + W.W) / 2, y: g.y + 152 } : { x: W.W - 241, y: tbP().y + 156 }, `지금 기압 <b style="font-size:18px">${Math.round(P)} hPa</b>${PC() && !tall() ? '' : '<br><small>1 hPa은 1 m²를 100 N으로 누르는 압력</small>'}${S.tb && !PC() ? `<br>관의 기울기 <b>${S.ti}°</b><br>관 속 수은의 길이 <b>${f1(A.hh / Math.cos(A.ti * RD))} cm</b>` : ''}`, 0); sliders(V_, () => `장소의 높이 <b>${S.h.toFixed(1)} km</b>${S.h ? '' : ' (해수면)'}`); btns(V_);
}
function s4(V_, d, dt) {
  hide(); FRN.scene.visible = true; run = .1; const p = S.fp[S.ft], t = ty(), xf = frontX(t, p), zF = S.ct ? 0 : 12, T = tall(), fre = !PC() && !shell.locked; FRN.frame(dt, { type: t, p, cut: !!S.ct, vx: S.vx }); FRN.vRing.visible = fre; PSH.visible = !shell.locked && (p < 1 || (d && d.n === 'f0') || !PC()); PSH.position.set(pushX() + (d ? 0 : Math.sin(A.u * 3) * .3), PY(), S.ct ? -1.2 : 6);
  const wx = villageWeather(t, p, S.vx), wp = viP(); const rn = /비|소나기/.test(wx.sky), sk = full(S['k' + S.ft]) || !rn ? wx.sky : '비'; nm('vi', { x: wp.x, y: wp.y }, '관측 마을', S.ft ? 16 : 46); nm('vw', T ? { x: W.W / 2, y: W.top + 218 } : { x: W.W - 241, y: 392 }, `관측 마을 &nbsp;공기 <b>${wx.air}</b> · 하늘 <b>${sk}</b>`, 0);
  nm('c1', S.ft ? wv(Math.min(25, xf + 21), 1.4, zF) : wv(Math.max(-24, xf - 14), 1.2, zF), '<span style="color:#1D5FE0">찬 기단</span>', 0); nm('c2', S.ft ? wv(Math.max(-22, xf - 9), 5.5, zF) : wv(Math.min(23, xf + 13), 5.5, zF), '<span style="color:#C2552A">따뜻한 기단</span>', 0); if (p > .35 || S.ct) nm('c3', S.ft ? wv(xf + 13, surfH(t, p, xf + 13) - 1.2, zF) : wv(xf - 10, surfH(t, p, xf - 10) - .6, zF), '전선면', 0); nm('c4', wv(xf, S.ct ? -2 : -1, zF), S.ft ? '온난 전선' : '한랭 전선', 6);
  if (p < 1 && !d) nm('ps', wv(pushX() + 2, PY() + 2.2, S.ct ? -1.2 : 6), '끌어서 이동', -6);
  const F = [0, 1], v = (o, a_) => F.map((i) => td(o(i) ? B_(a_[i]) : '&nbsp;', i === S.ft ? 'background:#E4F1EA' : '')).join(''), fk = (n) => (i) => S['k' + i][n]; tag('tb', tbP(), 'name', tb(thd(['구분', '한랭 전선', '온난 전선']) + [['이동하는 기단', v((i) => S.fp[i] >= 1, ['찬 기단', '따뜻한 기단'])], ['전선면의 경사', v((i) => S.fc[i], ['급하다', '완만하다'])], ['따뜻한 공기', v(() => full(S.fc), ['빠르게 상승', '느리게 상승'])], ['구름', v(fk(0), ['적운형', '층운형'])], ['비', v(fk(1), ['좁은 지역, 소나기', '넓은 지역, 지속적'])]].map(([n, h]) => `<tr>${td(n, 'color:#54655D')}${h}</tr>`).join(''), T ? 14 : 15).replaceAll('padding:4px 9px', 'padding:3px 9px'));
  if (T || !PC() || W.H > 740) nm('nt', T ? { x: W.W / 2, y: W.top + tpH() + 92 } : { x: W.W - 241, y: 350 }, '<small>높이는 실제보다 크게 늘려 나타냈어요</small>', 0); btns(V_);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt; INS.forEach((m) => { m.k = 0; });
  const md = S.g + (Q() || '') + (PC()?.k || '') + S.tb + S.ft; if (md !== mdk) { mdk = md; live = 1; } lab.scene.background.set(S.g === 'g4' || S.g === 'g2' ? 0xD5E6F2 : 0xE9EFF0);
  frame(); ({ g1: s1, g2: s2, g3: s3, g4: s4 })[S.g](V_, d, Math.min(.1, dt * TS)); INS.forEach((m) => { m.count = m.k; m.visible = m.k > 0; m.instanceMatrix.needsUpdate = true; });
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, lmP, loP, srP, dsP, inP, ioP, arP, tuP, boP, tipP, tiAt, psP, viP, slP, bP, psE: () => wv(AX()[1] + 5, PY(), S.ct ? -1.2 : 6), dx: (q, x) => ({ x: q.x + x, y: q.y }) } };   // 자동 점검용
