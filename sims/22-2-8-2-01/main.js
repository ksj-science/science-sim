// 우주 팽창 — ① 풍선 우주 ② 어느 은하에서 보아도 ③ 시간을 거꾸로 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  ct: { t: ['우리은하이다', '특별한 중심이 없다', '가장 큰 은하이다'], a: 1, w: ['다른 은하를 기준으로 했을 때도 모두 멀어졌어요', '', '기준을 어느 은하로 바꾸어도 모두 멀어졌어요'] },
  bb: { t: ['우주의 크기는 늘 지금과 같았다', '우주는 점점 작아지고 있다', '우주는 한 점에서 시작해 팽창하고 있다'], a: 2, w: ['시간을 거꾸로 돌렸을 때 우주의 크기가 어떻게 되었나요?', '지금으로 올수록 우주가 어떻게 되었나요?', ''] },
};
const fresh = () => ({ g: 'g1', s: 1, a1: [0, 0, 0], a2: [0, 0, 0], rl: [0, 0], mp: [0, 0], a: 1, b: 0, bs: [0, 0, 0, 0], ct: -1, t: 1, bk: 0, fw: 0, bb: -1 });
/* s: 풍선의 크기(처음의 배수), a1·a2: 처음·2배 크기에서 잰 거리(1-2, 2-3, 1-3), rl·mp: 정리 / a: 우주의 크기(배), b: 기준 은하, bs: 기준으로 본 은하 / t: 시간(0 = 처음, 1 = 지금), bk·fw: 거꾸로·지금까지 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, sv: S?.s || 1, av: 1, hd: 0, lp: -1 }); let A = { u: 0, sv: 1, av: 1, hd: 0, lp: -1 };
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), f1 = (v) => v.toFixed(1), upV = new V3(0, 1, 0), DEG = Math.PI / 180, cnt = (a) => a.filter(Boolean).length;
const PCS = { rl: { N: ['처음에 가까웠던 두 딱지는', '처음에 멀었던 두 딱지는'], C: ['많이 멀어졌다', '가까워졌다', '적게 멀어졌다'], a: [2, 0], w: ['표에서 1과 2 사이의 늘어난 거리를 읽어 봐요', '표에서 1과 3 사이의 늘어난 거리를 읽어 봐요'] }, mp: { N: ['풍선의 표면은', '붙임딱지는'], C: ['은하', '별', '우주'], a: [2, 0], w: ['부풀면서 늘어나는 것은 무엇을 나타낼까요?', '서로 멀어지지만 크기는 그대로인 것은 무엇을 나타낼까요?'] } };
const PCk = () => (S.g !== 'g1' || !full(S.a1) || !full(S.a2) ? '' : !full(S.rl) ? 'rl' : !full(S.mp) ? 'mp' : ''), PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => { const k = PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => { if (kit.d && kit.d.n[0] !== 'c') return null; const k = S.g === 'g2' ? (cnt(S.bs) > 2 && S.ct !== 1 ? 'ct' : '') : S.g === 'g3' ? (S.fw && S.bb !== 2 ? 'bb' : '') : ''; return k ? [k, k] : null; }, done = { g1: () => full(S.mp), g2: () => S.ct === 1, g3: () => S.bb === 2 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 260 : 290), y: W.H - (tall() ? 172 : 122), w: 230, h: 52 }), c2G = (i, n = PC()?.C.length || 2) => { const g = tall() ? 236 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - 26, h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));
const HALO = tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), glow = (c, s) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: c, transparent: true, depthWrite: false })); h.scale.set(s, s, 1); return h; }, ball = (r, c, s = 4) => { const g = GP(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 36, 26), MM(c, { toneMapped: false })), glow(c, r * s)); return g; };
const SPC = GP(); lab.add(SPC); { const r = rnd(5), P = []; for (let i = 0; i < 320; i++) P.push((r() - .5) * 80, -9 - r() * 6, (r() - .5) * 60 - 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); SPC.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xAFC4EE, size: .09, transparent: true, opacity: .55 }))); }
/* 은하 그림: 나선 은하·타원 은하를 직접 그림 */
const GTX = [0, 1, 2].map((k) => tex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); const r = rnd(k + 3), g = c.createRadialGradient(128, 128, 2, 128, 128, k === 2 ? 104 : 70); g.addColorStop(0, 'rgba(255,248,224,1)'); g.addColorStop(.3, k === 2 ? 'rgba(255,214,160,.8)' : 'rgba(255,226,180,.7)'); g.addColorStop(1, 'rgba(120,150,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); if (k < 2) for (let i = 0; i < 1500; i++) { const q = r(), t = q * 9 + (i % 2) * Math.PI + (r() - .5) * .7, d = 14 + q * 104; c.fillStyle = `rgba(${170 + r() * 85},${190 + r() * 50},255,${.75 - q * .5})`; c.beginPath(); c.arc(128 + Math.cos(k ? -t : t) * d, 128 + Math.sin(k ? -t : t) * d, .8 + r() * 2.2, 0, 7); c.fill(); } })), gal = (k, s) => { const m = mesh(new THREE.PlaneGeometry(s, s), MM(0xffffff, { map: GTX[k], transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); return m; };

/* ───────── ① 풍선 ───────── 처음 반지름 5 cm(그림에서 1.65칸). 표면을 따라 잰 거리 1-2 = 3 cm, 2-3 = 4 cm, 1-3 = 6 cm → 크기의 배수만큼 늘어남 */
const T1 = GP(), R0 = 1.65, NZ = .95, D0 = [3, 4, 6], PR = [[0, 1], [1, 2], [0, 2]], BX = -1.4, PX = 5.4; lab.add(T1);
{ const t = rbc(17, .3, 7.6, .14, WOOD); t.position.set(.6, -.16, 0); T1.add(sh(t)); const b = mesh(new THREE.CylinderGeometry(.85, 1.05, .3, 44), BLK, BX, .15), n = mesh(new THREE.CylinderGeometry(.15, .22, .7, 24), steel, BX, .6); T1.add(sh(b), sh(n), sh(pipeG([[BX + .9, .16, 0], [BX + 2.6, .12, .9], [PX - 2, .12, .9], [PX - .5, .2, 0]], .11, fl(0x3A444A), 60))); }
const PMP = GP(), HDL = GP(); { const b = rbc(1.7, .2, 1.4, .08, BLK), c = mesh(new THREE.CylinderGeometry(.42, .42, 2.4, 40), fl(0x2E7FA8), 0, 1.4), k = mesh(new THREE.CylinderGeometry(.47, .47, .18, 40), steel, 0, 2.6), r = mesh(new THREE.CylinderGeometry(.08, .08, 2.2, 16), steel, 0, 0), h = mesh(new THREE.CapsuleGeometry(.19, 1.5, 10, 24), new THREE.MeshPhysicalMaterial({ color: YE, roughness: .4, clearcoat: .5 }), 0, 1.1); b.position.y = .1; h.rotation.z = Math.PI / 2; HDL.add(sh(r), sh(h)); PMP.add(sh(b), sh(c), sh(k), HDL); PMP.position.set(PX, 0, 0); T1.add(PMP); }
const BAL = GP(), SKN = mesh(new THREE.SphereGeometry(1, 72, 54), new THREE.MeshPhysicalMaterial({ map: tex(1024, 512, (c, w, h) => { c.fillStyle = '#9A6BD0'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 3; for (let i = 0; i <= 24; i++) { c.beginPath(); c.moveTo(i / 24 * w, 0); c.lineTo(i / 24 * w, h); c.stroke(); } for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(0, i / 12 * h); c.lineTo(w, i / 12 * h); c.stroke(); } }), roughness: .28, clearcoat: .9, clearcoatRoughness: .15 })), KNT = mesh(new THREE.ConeGeometry(.3, .4, 28), fl(0x8556BC), 0, -1); BAL.add(sh(SKN)); T1.add(BAL, sh(KNT));
const UN = (() => { const p1 = new V3(-.52, .3, .8).normalize(), e = new V3(1, -.22, 0), t = e.sub(p1.clone().multiplyScalar(e.dot(p1))).normalize(), go = (q, l) => p1.clone().multiplyScalar(Math.cos(l)).add(q.clone().multiplyScalar(Math.sin(l))), a = D0.map((v) => v / 5), c = Math.acos((Math.cos(a[1]) - Math.cos(a[0]) * Math.cos(a[2])) / (Math.sin(a[0]) * Math.sin(a[2]))), n = p1.clone().cross(t), t2 = t.clone().multiplyScalar(Math.cos(c)).add(n.multiplyScalar(-Math.sin(c))); return [p1, go(t2, a[0]), go(t, a[2])]; })();
const DISC = (t, c) => tex(160, 160, (x) => { x.clearRect(0, 0, 160, 160); x.beginPath(); x.arc(80, 80, 76, 0, 7); x.fillStyle = c; x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); if (t) { x.fillStyle = '#20312A'; x.font = FN(100, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 80, 87); } }), STK = [], stick = (u, t, c, r) => { const m = mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ map: DISC(t, c), transparent: true, roughness: .6, emissive: 0xffffff, emissiveMap: DISC(t, c), emissiveIntensity: .18 })); m.uu = u.clone(); m.quaternion.setFromUnitVectors(new V3(0, 0, 1), u); BAL.add(m); STK.push(m); return m; }; ['1', '2', '3'].forEach((t, i) => { const m = stick(UN[i], t, ['#FFD65A', '#7CC4F2', '#FFA873'][i], .3); m.y = ring(.4, .035); m.add(m.y); }); [[.2, -.75, .62], [-.85, -.35, .35], [.75, .62, .2], [-.1, .93, .3], [.92, -.45, -.1], [-.7, .5, -.6], [.3, .2, -.95], [.1, -.5, -.85], [-.95, .1, -.2]].forEach((v, i) => stick(new V3(...v).normalize(), '', ['#FFA873', '#FFD65A', '#7CC4F2'][i % 3], .2));
const ARC = PR.map(([a, b], j) => { const n = 40, m = Array.from({ length: n }, () => { const q = mesh(new THREE.CylinderGeometry(.05, .05, 1, 8), MM([0xFFE680, 0xFFFFFF, 0x9CF0C8][j])); BAL.add(q); return q; }), th = UN[a].angleTo(UN[b]), P = Array.from({ length: n + 1 }, (_, i) => { const f = i / n, s = Math.sin(th); return UN[a].clone().multiplyScalar(Math.sin((1 - f) * th) / s).add(UN[b].clone().multiplyScalar(Math.sin(f * th) / s)); }); return { m, P }; });
const bR = () => R0 * A.sv, bY = () => NZ + bR() * .985, stW = (i) => { const u = UN[i], r = bR(); return [BX + u.x * r, bY() + u.y * r, u.z * r]; }, midW = (j) => { const u = ARC[j].P[20], r = bR() * 1.03; return [BX + u.x * r, bY() + u.y * r, u.z * r]; };

/* ───────── ② 팽창하는 공간 ───────── 은하의 자리 = 기준 은하 + (처음 자리 차이) × 우주의 크기 */
const T2 = GP(), G2 = [[0, 0, 0, '우리은하'], [2.6, .5, -1.4, '가 은하'], [-2.7, -.4, 1.3, '나 은하'], [1.5, -.5, 2, '다 은하'], [-1.4, .6, -1.9], [4.4, -.3, 1.1], [-4.6, .4, -.7], [3.9, .7, -2.9], [-3.9, -.6, 3], [.4, .3, -3.3], [-.6, -.3, 3.1], [-3.5, .2, -3]], S2 = G2.map((_, i) => { const g = GP(), m = gal(i % 3, 1.75 - (i % 4) * .12); m.rotation.set(-1.1 + (i % 3) * .3, .3 * (i % 5) - .5, i); g.add(m); g.g = m; if (i < 4) { g.y = ring(.78, .04); g.y.rotation.x = Math.PI / 2; g.add(g.y); } T2.add(g); return g; }), AR2 = G2.map(() => { const g = GP(), l = bar(.035, 0x7BE0B2), h = mesh(new THREE.ConeGeometry(.14, .36, 16), MM(0x7BE0B2)); g.l = l; g.h = h; g.add(l, h); T2.add(g); return g; }), GRX = [-6, -4, -2, 0, 2, 4, 6], GRL = GRX.flatMap(() => [0, 1].map(() => { const m = bar(.014, 0x5E78B4, { transparent: true, opacity: .55 }); T2.add(m); return m; }));
lab.add(T2); const gO = (i) => (tall() ? [G2[i][2], G2[i][1], -G2[i][0]] : G2[i].slice(0, 3)), gP = (i, a = A.av) => { const p = gO(i), b = gO(S.b); return p.map((v, k) => b[k] + (v - b[k]) * a); }, dG = (i, j) => Math.round(Math.hypot(...[0, 1, 2].map((k) => G2[i][k] - G2[j][k])) * 10) / 10, nfG = () => { const L = G2.map((_, i) => i).filter((i) => i !== S.b).sort((p, q) => dG(p, S.b) - dG(q, S.b)); return [L[0], L[7]]; };

/* ───────── ③ 시간을 거꾸로 ───────── */
const T3 = GP(); lab.add(T3); const UNI = mesh(new THREE.SphereGeometry(1, 60, 44), new THREE.MeshPhysicalMaterial({ color: 0x1B2D5C, transparent: true, opacity: .82, roughness: .6, clearcoat: 0, envMapIntensity: 0, emissive: 0x16264F, emissiveIntensity: .8 })), WIR = GP(), S3 = (() => { const L = []; for (let i = 0; i < 46; i++) { const y = 1 - (i + .5) / 46 * 2, r = Math.sqrt(1 - y * y), t = i * 2.39996, u = new V3(Math.cos(t) * r, y, Math.sin(t) * r), m = gal(i % 3, .62); m.uu = u; m.quaternion.setFromUnitVectors(new V3(0, 0, 1), u); WIR.add(m); L.push(m); } return L; })(), BANG = glow(0xFFF2C8, 1), BCO = new THREE.Mesh(new THREE.SphereGeometry(.16, 30, 20), MM(0xFFFBEA, { toneMapped: false }));
[0, 30, 60, 90, 120, 150].forEach((d) => { const m = mesh(new THREE.TorusGeometry(1, .004, 6, 90), MM(0x7F9ADB, { transparent: true, opacity: .55 })); m.rotation.y = d * DEG; WIR.add(m); m.w = 1; }); [-.6, -.3, 0, .3, .6].forEach((y) => { const m = mesh(new THREE.TorusGeometry(Math.sqrt(1 - y * y), .004, 6, 90), MM(0x7F9ADB, { transparent: true, opacity: .55 })); m.rotation.x = Math.PI / 2; m.position.y = y; m.y0 = y; m.w = 1; WIR.add(m); }); T3.add(UNI, WIR, BANG, BCO); const UR = 3.5;

/* ───────── 자리 ───────── */
const hdP = () => at(PX, HDL.position.y + 1.1, 0), hdB = () => at(PX, 2.9, 0), stP = (i) => at(...stW(i)), gaP = (i) => at(...gP(i)), topP = () => ({ x: W.W / 2, y: W.top + 96 });
const slG = () => ({ x: W.W / 2, y: W.H - (tall() ? 74 : 40), w: tall() ? 430 : 480 }), slV = () => (S.g === 'g2' ? S.a - 1 : S.t), slP = (v = slV()) => ({ x: slG().x + (v - .5) * slG().w, y: slG().y }), slOn = () => S.g !== 'g1' && !Q();
const BT = () => (PC() || S.g !== 'g1' || S.s <= 1 ? [] : [['n1', '바람 빼기', 0]]), bP = (n) => { const L = BT(), i = Math.max(0, L.findIndex((b) => b[0] === n)); return { x: row(i, L.length || 1, 220), y: W.H - (tall() ? 60 : 36), w: 200, h: 46 }; };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), F = (f, b, pi, tp = T ? 80 : 10, rr = 0, lx = 8) => lab.frame(f, { x: lx, y: t + tp, w: w - 8 - lx - rr, h: h - t - b - tp }, { snap, pitch: pi }), b0 = q ? (T ? 300 : 145) : p ? (T ? 260 : 210) : 0;
  if (S.g === 'g1') return F(T ? { x: 1, y: 3.5, z: 0, w: 12.6, h: 9.6 } : { x: .6, y: 3.6, z: 0, w: 15, h: 9 }, b0 || (T ? 110 : 66), .16, T ? 232 : 10, T ? 0 : p ? 330 : 250);
  if (S.g === 'g2') return F(T ? { x: 0, y: 0, z: 0, w: 13, h: 16.5 } : { x: 0, y: 0, z: 0, w: 20, h: 10.4 }, b0 || (T ? 150 : 116), T ? 1 : .85, T ? 210 : 60, 0, T ? 8 : 250);
  F({ x: 0, y: 0, z: 0, w: 9, h: 8 }, b0 ? b0 + 34 : T ? 140 : 96, .22, T ? 118 : 106);
}
W.onSize = () => { lab.y0 = 0; lab.yaw = 0; frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), slH = (v, t) => H(() => slP(), () => slP(v), t), meH = (a) => { const j = Math.max(0, a.indexOf(0)), [p, q] = PR[j]; return H(() => stP(p), () => stP(q), `${p + 1}에서 ${q + 1}까지 끌어 거리를 재요`); }, pmH = () => H(hdP, hdB, '손잡이를 아래로 끌어 바람을 넣어요');
const tbB = () => { const r = [...document.querySelectorAll('tr')].find((e) => e.textContent.includes('늘어난 거리') && e.textContent.includes('cm')), b = document.getElementById('scene').getBoundingClientRect(); if (!r) return tbP(); const q = r.getBoundingClientRect(); return { x: q.left + q.width / 2 - b.left, y: q.top + q.height / 2 - b.top }; };
const MISSIONS = [
  { id: 'me1', tab: 'g1', label: '처음거리', get text() { return S.s > 1 && !full(S.a1) ? '바람을 빼서 처음 크기로 되돌린 뒤, 세 딱지 사이의 거리를 재어 보세요' : '붙임딱지에서 다른 붙임딱지까지 끌어, 세 딱지 사이의 거리를 모두 재어 보세요'; }, ok: () => full(S.a1), hint: () => (S.s > 1 ? btH('n1', '눌러서 처음 크기로 되돌려요') : meH(S.a1)) },
  { id: 'pmp', tab: 'g1', label: '불기', text: '펌프 손잡이를 아래로 끌어 풍선을 처음의 2배 크기로 불어 보세요', ok: () => S.s >= 2, hint: pmH },
  { id: 'me2', tab: 'g1', label: '나중거리', text: '2배로 커진 풍선에서 세 딱지 사이의 거리를 다시 재어 보세요', ok: () => full(S.a2), hint: () => (S.s < 2 ? pmH() : meH(S.a2)) },
  { id: 'rel', tab: 'g1', label: '비교', text: '풍선이 커질 때 딱지 사이의 거리는 어떻게 달라졌나요? 카드를 놓아 보세요', ok: () => full(S.rl), hint: () => look(tbB, '표에서 늘어난 거리를 견주어 봐요') },
  { id: 'map', tab: 'g1', label: '비유', text: '이 풍선을 우주라고 생각해 봐요. 풍선의 표면과 붙임딱지는 무엇을 나타낼까요?', ok: () => full(S.mp), hint: () => look(() => stP(1), '풍선이 커질 때 무엇이 늘어나고 무엇이 그대로였나요?') },
  { id: 'ex', tab: 'g2', label: '팽창', text: '우주를 2배로 팽창시켜 보세요. 다른 은하들은 어떻게 움직이나요?', ok: () => S.bs.some(Boolean), hint: () => slH(1, '끌어서 우주를 팽창시켜요') },
  { id: 'bs', tab: 'g2', label: '기준바꾸기', text: '다른 은하를 두 곳 더 눌러, 그 은하에서 본 모습을 살펴보세요', ok: () => cnt(S.bs) > 2, hint: () => (S.a < 1.95 ? slH(1, '먼저 우주를 끝까지 팽창시켜요') : clkH(() => gaP(Math.max(0, S.bs.indexOf(0))), '눌러서 이 은하를 기준으로 봐요')) },
  { id: 'ctr', tab: 'g2', label: '중심', text: '우주가 팽창하는 중심은 어디일까요?', ok: () => S.ct === 1, hint: () => look(() => gaP(S.b), '기준을 바꾸었을 때 무엇이 같았나요?', { bubble: 'above' }) },
  { id: 'bk', tab: 'g3', label: '거꾸로', text: '시간을 거꾸로 끝까지 돌려 보세요. 우주는 어떻게 되나요?', ok: () => !!S.bk, hint: () => slH(0, '과거 쪽으로 끌어요') },
  { id: 'fw', tab: 'g3', label: '지금까지', text: '시간을 다시 지금까지 돌려 보세요', ok: () => !!S.fw, hint: () => slH(1, '지금 쪽으로 끌어요') },
  { id: 'bb', tab: 'g3', label: '우주의처음', text: '시간을 돌려 본 결과를 바르게 말한 것은 무엇인가요?', ok: () => S.bb === 2, hint: () => look(() => at(0, 0, 0), '과거로 갈수록, 지금으로 올수록 어떻게 되었나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 풍선 우주', name: '풍선으로 우주 팽창 알아보기' }, { id: 'g2', tab: '2 은하에서 보기', name: '여러 은하에서 본 우주 팽창' }, { id: 'g3', tab: '3 시간을 거꾸로', name: '우주의 처음' }];
const shell = new StageShell({
  unit: '22-2-8-2-01', title: '우주 팽창', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ first: cnt(S.a1) + '/3', later: cnt(S.a2) + '/3', bases: cnt(S.bs) + '/4' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => { kit.end_(true); };
function push() {
  if (!shell.locked) window.SimBridge.setState({ tab: String(G.indexOf(S.g) + 1), balloonTimes: S.s, firstMeasured: cnt(S.a1), laterMeasured: cnt(S.a2), spaceTimes: +S.a.toFixed(2), baseGalaxy: G2[S.b][3], basesSeen: cnt(S.bs), time: Math.round(S.t * 100), reachedStart: !!S.bk });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { document.body.classList.toggle('night', S.g !== 'g1'); W.size(); A = fr(); A.sv = S.s; A.av = S.a; lab.y0 = 0; lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['풍선이 커지면 딱지 사이가 모두 멀어지듯, <b>우주가 팽창하면 은하 사이의 거리가 멀어져요</b>', 'g2'], g2: ['어느 은하에서 보아도 다른 은하들이 멀어져요. 우주는 <b>특별한 중심 없이</b> 모든 방향으로 팽창해요', 'g3'], g3: ['우주가 한 점에서 대폭발로 시작해 지금도 팽창하고 있다는 이론을 <b>대폭발 우주론</b>이라고 해요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g3' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function bt() { S.s = 1; A.lp = -1; sound.whoosh(); live = 1; }
function pump() { if (S.s >= 2) { hi({ x: hdP().x, y: W.top + 130 }, '2배까지만 불 수 있어요', 1800); return; } S.s = Math.min(2, S.s + .25); A.lp = -1; if (S.s >= 2) sound.chime(); else sound.whoosh(); push(); talk(); }
function measure(p, q) { const j = PR.findIndex((r) => r.includes(p) && r.includes(q)); A.lp = j; const a = S.s === 1 ? S.a1 : S.s === 2 ? S.a2 : null; if (!a) { sound.tock(); hi(topP(), '표에는 처음 크기와 2배 크기일 때를 기록해요', 2600); return; } if (a[j]) sound.tap(); else { a[j] = 1; if (full(a)) sound.chime(); else sound.ding(); } }
function seen() { if (S.a >= 1.95 && !S.bs[S.b] && !shell.locked) { S.bs[S.b] = 1; if (cnt(S.bs) > 2) sound.chime(); else sound.ding(); push(); talk(); } }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  const b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b;
  if (slOn()) { const k = slP(); if (Math.hypot(x - k.x, y - k.y) < 34) return { n: 's0', x: k.x, y: k.y }; }
  if (S.g === 'g1') return best([nr('h0', hdP(), 1, .6), ...[0, 1, 2].map((i) => nr('k' + i, stP(i), .5))]);
  if (S.g === 'g2') return best([0, 1, 2, 3].map((i) => i !== S.b && nr('g' + i, gaP(i), .8)));
  return null;
}
function grab() { live = .3; }
function move(d) {
  live = .3; if (d.n === 'h0') { const y = lab.pick(d.x, d.y, 0).y - 1.1; A.hd = clamp(3.15 - y, 0, 1.4); if (A.hd > 1.15 && !d.qp) { d.qp = 1; pump(); } if (A.hd < .3) d.qp = 0; }
  else if (d.n === 's0') { const g = slG(), v = clamp((d.x - g.x) / g.w + .5, 0, 1); if (S.g === 'g2') { S.a = v > .96 ? 2 : 1 + v; A.av = S.a; seen(); } else { S.t = v < .03 ? 0 : v > .97 ? 1 : v; if (S.t === 0 && !S.bk) { S.bk = 1; sound.chime(); push(); } if (S.t === 1 && S.bk && !S.fw) { S.fw = 1; sound.chime(); push(); } } const k = Math.round(v * 12); if (k !== A.tk) { A.tk = k; sound.tap(); } }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''); live = .6; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt();
  else if (n === 'h0') { if (still) hi({ x: d.x, y: d.y - 80 }, '손잡이를 아래로 끌어요', 1800); }
  else if (n === 's0') { if (still) hi({ x: d.x, y: d.y - 90 }, '좌우로 끌어요', 1600); }
  else if (n[0] === 'k') { const j = [0, 1, 2].find((k) => k !== i && Math.hypot(d.x - stP(k).x, d.y - stP(k).y) < Math.max(34, lab.u * .5)); if (j !== undefined) measure(i, j); else hi({ x: d.x, y: d.y - 70 }, '다른 붙임딱지까지 끌어요', 1800); }
  else if (n[0] === 'g') { S.b = i; A.av = 1; sound.tock(); }
  talk(); push();
}
function key() {
  const P = PC(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { const a = !full(S.a1) ? S.a1 : S.a2; if (a === S.a1 && S.s > 1) bt(); else if (a === S.a2 && S.s < 2) { A.hd = 1.3; pump(); } else measure(...PR[full(a) ? (A.lp + 1) % 3 : a.indexOf(0)]); }
  else if (S.g === 'g2') { if (S.a < 1.95) { S.a = Math.min(2, S.a + .5); sound.tap(); } else { S.b = (S.b + 1) % 4; A.av = 1; sound.tock(); } }
  else { const u = !S.bk || S.fw && S.t > .5 ? -.25 : .25; S.t = clamp(S.t + u, 0, 1); sound.tap(); if (S.t === 0 && !S.bk) { S.bk = 1; sound.chime(); } if (S.t === 1 && S.bk && !S.fw) { S.fw = 1; sound.chime(); } }
  live = .6; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
function go3(g, to, dt, k = 9) { if (!g.p) { g.p = 1; g.position.set(...to); } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); if (mv > .02) live = Math.max(live, .1); g.position.set(...g.position.toArray().map((v, j) => damp(v, to[j], k, dt))); return mv; }
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const tbP = () => (tall() ? { x: W.W / 2, y: W.top + 88 } : S.g === 'g1' ? { x: W.W - 196, y: W.top + 84 } : { x: 226, y: W.top + 74 }), HL = 'background:#E4F1EA';
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; }, slid = (V_, a, b, col) => { if (!slOn()) return; const g = slG(), k = slP(); under(V_, (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = col ? (() => { const q = c.createLinearGradient(g.x - g.w / 2, 0, g.x + g.w / 2, 0); q.addColorStop(0, '#FFF2C8'); q.addColorStop(.25, '#E08A4A'); q.addColorStop(1, '#4C6FD0'); return q; })() : '#51648F'; c.beginPath(); c.moveTo(g.x - g.w / 2, g.y); c.lineTo(g.x + g.w / 2, g.y); c.stroke(); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(k.x, k.y, 17, 0, 7); c.fill(); c.stroke(); }); nm('sa', { x: g.x - g.w / 2 - 60, y: g.y }, a, -15); nm('sb', { x: g.x + g.w / 2 + 60, y: g.y }, b, -15); };
function s1(V_, d, dt) {
  const T = tall(), P = PC(), fre = !P && !shell.locked, hh = d && d.n === 'h0', hk = d && d.n[0] === 'k' ? +d.n[1] : -1; if (Math.abs(A.sv - S.s) > .002) { A.sv = damp(A.sv, S.s, 5, dt); live = Math.max(live, .1); } if (!hh && A.hd > .002) { A.hd = damp(A.hd, 0, 6, dt); live = Math.max(live, .1); } HDL.position.y = 3.15 - A.hd;
  const r = bR(); BAL.position.set(BX, bY(), 0); SKN.scale.setScalar(r); KNT.position.set(BX, NZ - .02, 0); STK.forEach((m, i) => { m.position.copy(m.uu).multiplyScalar(r * 1.012 + .01); if (m.y) m.y.visible = fre && (!d || hk === i); });
  const rec = S.s === 1 ? S.a1 : S.s === 2 ? S.a2 : [0, 0, 0], st = Math.abs(A.sv - S.s) < .02; ARC.forEach(({ m, P: p }, j) => { const on = st && (rec[j] || A.lp === j); m.forEach((q, i) => { q.visible = !!on; if (on) { const u = p[i], v = p[i + 1], k = r * 1.022 + .01; seg(q, [u.x * k, u.y * k, u.z * k], [v.x * k, v.y * k, v.z * k]); } }); if (on) { const e = at(...midW(j)); nm('l' + j, { x: e.x + [-62, 44, 14][j], y: e.y }, `<b>${f1(D0[j] * S.s)} cm</b>`, [-6, 14, -50][j]); } });
  if (hk >= 0) { const s = stP(hk); V_.front = (c) => { c.strokeStyle = '#20312A'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(d.x, d.y); c.stroke(); c.strokeStyle = '#FFE680'; c.lineWidth = 4; c.setLineDash([10, 5]); c.stroke(); c.setLineDash([]); c.fillStyle = '#F2B138'; c.beginPath(); c.arc(d.x, d.y, 9, 0, 7); c.fill(); }; }
  if (!P || !T) { nm('bs', at(BX, 0, 1.6), `풍선의 크기 <b>${S.s === 1 ? '처음' : S.s + '배'}</b>`, 4); nm('pm', at(PX, 0, 1), '펌프', 4); }
  const both = full(S.a1) && full(S.a2), L = (t, a, f) => `<tr>${td(t, 'color:#54655D')}${D0.map((v, i) => td(a[i] ? B_(f(v) + ' cm') : '', 'min-width:' + (T ? 74 : 56) + 'px')).join('')}</tr>`; tag('tb', tbP(), 'name', tb(thd(['두 딱지', '1과 2', '2와 3', '1과 3']) + L('처음 크기', S.a1, (v) => f1(v)) + L('2배 크기', S.a2, (v) => f1(v * 2)) + (both ? L('늘어난 거리', [1, 1, 1], (v) => f1(v)) : ''), T ? 15 : 15) + '<div style="font-size:14px;color:#54655D;padding-top:4px">딱지의 크기는 달라지지 않아요<br>풍선의 겉면만 우주를 나타내요</div>'); btns(V_);
}
function s2(V_, d, dt) {
  const T = tall(), q = Q(), fre = !q && !shell.locked, a0 = A.av; if (A.av < S.a) { A.av = Math.min(S.a, A.av + dt * .8); live = Math.max(live, .1); run = .1; } if (A.av >= S.a && !d) seen(); const a = A.av, b = gO(S.b), [n, f] = nfG();
  S2.forEach((g, i) => { const p = gP(i); g.position.set(...p); g.g.rotation.z += dt * .06; if (g.y) g.y.visible = fre && i !== S.b && !d; const o = gO(i), l = Math.hypot(...p.map((v, k) => v - o[k])), A2 = AR2[i]; A2.visible = i !== S.b && l > .5; if (A2.visible) { const e = p.map((v, k) => v - (v - o[k]) / l * .5); seg(A2.l, o, e); A2.h.position.set(...e); A2.h.quaternion.copy(A2.l.quaternion); } }); run = .1;
  GRX.forEach((v, i) => { const s = 6.6, X = (u) => b[0] + (u - b[0]) * a, Z = (u) => b[2] + (u - b[2]) * a, y = b[1] - .9; seg(GRL[i * 2], [X(v), y, Z(-s)], [X(v), y, Z(s)]); seg(GRL[i * 2 + 1], [X(-s), y, Z(v)], [X(s), y, Z(v)]); });
  [0, 1, 2, 3].forEach((i) => nm('g' + i, gaP(i), i === S.b ? `<b style="color:#1F6F5C">${G2[i][3]} (기준)</b>` : G2[i][3], T ? 18 : 22)); [[n, '가까운 은하'], [f, '먼 은하']].forEach(([i, t], k) => { { const p = gaP(i), lo = p.y < W.top + (T ? 200 : 130); const w = gaP(k ? n : f), cl = k && Math.abs(p.x - w.x) < 120 && Math.abs(p.y - w.y) < 60; nm('m' + k, p, t, lo || cl ? (T ? 42 : 48) : T ? -44 : -50); } });
  const R_ = (t, i) => `<tr>${td(t, 'color:#54655D')}${td(B_(f1(dG(i, S.b))))}${td(B_(f1(dG(i, S.b) * a)))}${td(B_(f1(dG(i, S.b) * (a - 1))))}</tr>`; tag('tb', tbP(), 'name', tb(thd([`${G2[S.b][3]}에서`, '처음', '지금', '늘어난 거리']) + R_('가까운 은하까지', n) + R_('먼 은하까지', f), T ? 15 : 15) + '<div style="font-size:13px;color:#54655D;padding-top:4px">거리는 단위 없이 견주는 값이에요</div>'); slid(V_, '처음', '2배'); if (slOn()) nm('st', { x: W.W / 2, y: slG().y - 52 }, `우주의 크기 <b>${a.toFixed(1)}배</b>`, 0);
}
function s3(V_, d, dt) {
  const T = tall(), t = S.t, r = Math.max(.001, UR * t), f = clamp((t - .18) / .2, 0, 1); UNI.scale.setScalar(r); UNI.visible = t > .02; WIR.rotation.y += dt * .08; UNI.rotation.y = WIR.rotation.y; run = .1; WIR.children.forEach((m) => { if (m.w) { m.scale.setScalar(r * 1.004); if (m.y0 !== undefined) m.position.y = m.y0 * r; m.visible = t > .02; } else { m.position.copy(m.uu).multiplyScalar(r * 1.02 + .02); m.material.opacity = f; m.visible = f > 0; } }); const g = clamp(1 - t / .45, 0, 1); BANG.visible = BCO.visible = g > 0; BANG.scale.setScalar(.01 + g * g * (6 + Math.sin(A.u * 3) * .3)); BCO.scale.setScalar(.4 + g); UNI.material.emissive.setHex(0x16264F).lerp(new THREE.Color(0xFFB860), g * g); UNI.material.opacity = .82 - g * .3;
  nm('un', at(0, -r - .1, 0), t === 0 ? '처음의 우주' : t === 1 ? '지금의 우주' : '과거의 우주', T ? 14 : 14); nm('mo', { x: W.W / 2, y: W.top + (T ? 96 : 84) }, '모형: 공의 <b>겉면</b>만 우주를 나타내요 <small>공의 속과 바깥은 우주가 아니에요</small>'); if (f > .5) nm('ga', at(r * .75, r * .8, 0), '은하', -24); slid(V_, '과거', '지금', 1);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh), NB = new THREE.Color(0x0E1A33), RB = new THREE.Color(0xE9EFF0); ROOM.forEach((m) => { m.visible = false; }); let bgk = '', mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt;
  if (bgk !== S.g) { bgk = S.g; lab.scene.background = S.g === 'g1' ? RB : NB; } const md = S.g + (Q() || '') + PCk(); if (md !== mdk) { mdk = md; live = 1; }
  frame(); [T1, T2, T3].forEach((t, i) => { t.visible = S.g === G[i]; }); SPC.visible = S.g === 'g2'; ({ g1: s1, g2: s2, g3: s3 })[S.g](V_, d, dt);
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
lab.cam.far = 260; lab.cam.updateProjectionMatrix();
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, hdP, hdB, stP, gaP, slP, bP } };   // 자동 점검용
