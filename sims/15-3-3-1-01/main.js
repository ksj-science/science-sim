// 등속 운동 — ① 무빙워크 ② 1초 간격 기록과 표 ③ 두 그래프와 기울기·넓이 ④ 속력 바꾸기 (A안, 3D)
import { person, head3 } from '../../lib/people3d.js';
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat, bowl } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기


/* 자동차: 1칸 = 10 cm, 위치 기준은 뒤 끝. 교과서 자동차 25 cm/s / 무빙워크: 1칸 = 0.5 m, 1 m/s */
const V0 = 25, X = (c) => c / 10 - 7.5, SP = [10, 15, 20, 25, 30], CO = ['#2F7FC4', '#3C8C5A', '#7A55B5', '#C93A2E', '#0F8B8D'], sp = (v) => SP.indexOf(v), wX = (t) => -5 + 2 * t, f1 = (v) => v.toFixed(1);
const QZ = {
  sm: { t: ['점점 길어진다', '같다', '점점 짧아진다'], a: 1, w: ['이웃한 두 사람 사이의 거리를 바닥 칸으로 견주어 봐요', '', '이웃한 두 사람 사이의 거리를 바닥 칸으로 견주어 봐요'] },
  sv: { t: ['100 cm/s', '50 cm/s', '25 cm/s'], a: 2, w: ['속력은 이동 거리를 걸린 시간으로 나눈 값이에요. 시간 구간 하나는 몇 초인가요?', '속력은 이동 거리를 걸린 시간으로 나눈 값이에요. 시간 구간 하나는 몇 초인가요?', ''] },
  ap: { t: ['5 m/s', '16 m/s', '80 m/s'], a: 0, w: ['', '이동 거리에서 시간을 빼지 말고 나누어 봐요', '이동 거리에 시간을 곱하지 말고 나누어 봐요'] },
};
const fresh = () => ({ g: 'g1', rd: 0, gs: -1, ck: 0, sm: -1, rn: 0, nr: 0, mu: 0, t1: [1, 0, 0, 0, 0], t2: [0, 0, 0, 0], mc: 0, sv: -1, p1: [1, 0, 0, 0, 0], p2: [0, 0, 0, 0], mi: 0, T1: 0, T2: 1, sl: [], T: 1, at: [], gc: [0, 0], v: 25, vs: [], T4: 4, vc: [0, 0], ap: -1 });
/* ① rd: 무빙워크에 탐, gs: 2초 예상 위치(m), ck: 확인함, sm: 고른 답 / ② rn: 4초까지 달림, nr: 달린 횟수, mu: 확대경을 쓴 횟수, t1: 읽은 이동 거리, t2: 구간 이동 거리, mc: 누적 거리로 그은 횟수, sv: 구간 속력 / ③ p1·p2: 찍은 점, mi: 정수 시각에 찍은 횟수, T1·T2: 기울기 구간, T: 넓이 시각, sl·at: 살펴본 구간 / ④ v: 고른 자동차, vs: 달려 본 속력, T4: 살펴볼 시각 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, on: 0, end: 4, t: S.g === 'g1' ? (S.ck ? 4 : S.rd ? 1 : 0) : S.g === 'g2' ? (S.rn ? 4 : 0) : full(S.p2) ? S.T : 4, ts: SP.map((v) => (S.vs.includes(v) ? 4 : 0)), go: [0, 0, 0, 0, 0], mc: 8, bx: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), GD = () => full(S.p1) && full(S.p2), anyGo = () => A.on || A.go.some(Boolean);
const PCS = { gc: { N: ['시간-이동 거리 그래프의 기울기', '시간-속력 그래프 아랫부분의 넓이'], C: ['이동 거리', '걸린 시간', '속력'], a: [2, 0], w: ['기울기를 구한 식에서 값의 단위를 봐요', '넓이를 구한 식에서 값의 단위를 봐요'] }, vc: { N: ['속력이 빠를수록 시간-이동 거리 그래프의 기울기는', '속력이 빠를수록 시간-속력 그래프의 선은'], C: ['더 작다', '더 크다', '더 아래에 있다', '더 위에 있다'], a: [1, 3], w: ['왼쪽 그래프에서 기울어진 정도를 견주어 봐요', '가운데 그래프에서 선의 위치를 견주어 봐요'] } };
const PCk = () => (S.g === 'g3' ? (GD() && S.sl.length > 1 && S.at.length > 1 && !full(S.gc) ? 'gc' : '') : S.g === 'g4' ? (S.vs.length > 2 && !anyGo() && !full(S.vc) ? 'vc' : '') : ''), PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => { const k = kit.d && kit.d.n[0] !== 'p' && kit.d.n[0] !== 'n' ? '' : PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => { if (kit.d && kit.d.n[0] !== 'c') return null; if (S.g === 'g1') return S.ck && A.t >= 4 && S.sm !== 1 ? ['sm', 'sm'] : null; if (S.g === 'g2') return full(S.t2) && S.sv !== 2 ? ['sv', 'sv'] : null; if (S.g === 'g4') return full(S.vc) && S.ap !== 0 && !anyGo() ? ['ap', 'ap'] : null; return null; }, done = { g1: () => S.sm === 1, g2: () => S.sv === 2, g3: () => full(S.gc), g4: () => S.ap === 0 };
const qH = (i) => { const w = tall() ? 480 : 370; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 350 : 370), y: W.H - (tall() ? 172 : 122), w: 250, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? (n > 3 ? 188 : 236) : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - (tall() && n > 3 ? 10 : 26), h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));

/* ───────── ① 무빙워크 ───────── */
const WLK = GP(); lab.add(WLK); const BY = .32;
const bxm = (w, h, d, m, x = 0, y = 0, z = 0) => sh(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z));
const BELT = tex(64, 64, (c, w, h) => { c.fillStyle = '#4A555C'; c.fillRect(0, 0, w, h); c.fillStyle = '#39434A'; for (let i = 0; i < 8; i++) c.fillRect(0, i * 8, w, 3); c.fillStyle = '#5D6A72'; c.fillRect(0, 0, 4, h); }); BELT.wrapS = BELT.wrapT = THREE.RepeatWrapping; BELT.repeat.set(24, 2);
{ const FT = tex(128, 128, (c, w, h) => { c.fillStyle = '#EDE8DD'; c.fillRect(0, 0, w, h); c.strokeStyle = '#B9B09C'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); }); FT.wrapS = FT.wrapT = THREE.RepeatWrapping; FT.repeat.set(20, 7); const f = mesh(new THREE.PlaneGeometry(20, 7), new THREE.MeshStandardMaterial({ map: FT, roughness: .6 }), 0, 0, 1.3); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; WLK.add(f, bxm(20, 6, .2, fl(0xD9E6E8, { roughness: .9, clearcoat: 0 }), 0, 3, -2.3), bxm(20, .3, .1, fl(0x9FB4B8), 0, .15, -2.15));
  const P = [['#5B8DB8', '#F0C9A0', '#E8E2D0'], ['#3F7F6B', '#C9DDB0', '#F3EFE2'], ['#B5654A', '#F1D9B5', '#6E8FA3']]; P.forEach((p, i) => { const x = -5.4 + i * 5.4, m = new THREE.MeshStandardMaterial({ map: tex(256, 176, (c, w, h) => { c.fillStyle = p[2]; c.fillRect(0, 0, w, h); c.fillStyle = p[1]; c.beginPath(); c.arc(w * (.3 + i * .2), h * .4, 34, 0, 7); c.fill(); c.fillStyle = p[0]; c.beginPath(); c.moveTo(0, h); for (let k = 0; k <= 20; k++) c.lineTo(w * k / 20, h * (.66 + .16 * Math.sin(k * .55 + i * 2))); c.lineTo(w, h); c.fill(); }), roughness: .8 }); WLK.add(bxm(3, 2.1, .1, fl(0x6B4A2E), x, 3.9, -2.15), mesh(new THREE.PlaneGeometry(2.7, 1.8), m, x, 3.9, -2.09)); });
  WLK.add(bxm(13.4, BY - .04, 2.1, fl(0x8D9AA1, { metalness: .5, roughness: .35 }), 0, (BY - .04) / 2, 0)); const b = mesh(new THREE.PlaneGeometry(12.6, 1.5), new THREE.MeshStandardMaterial({ map: BELT, roughness: .8 }), 0, BY + .005, 0); b.rotation.x = -Math.PI / 2; b.receiveShadow = true; WLK.add(b);
  for (const z of [-.95, .95]) { const g = mesh(new THREE.BoxGeometry(12.6, z > 0 ? .5 : 1.5, .05), glassMat({ min: .1 }), 0, BY + (z > 0 ? .25 : .75), z); g.renderOrder = 6; const r = rod(.08, 12.8, fl(0x23292D, { roughness: .5 })); r.rotation.z = Math.PI / 2; r.position.set(0, BY + (z > 0 ? .54 : 1.54), z); WLK.add(g, sh(r)); } }
const man = (o) => { const g = GP(), p = person({ shirt: 0x2E8C7C, hair: 0x2B211D, skin: 0xE9B48E, scale: 1.82, opacity: o, hands: [[-.19, .79, .1], [.19, .79, .1]] }), bk = rbc(.3, .74, .5, .1, fl(0xC0503B, { clearcoat: .1, roughness: .7, ...(o ? { transparent: true, opacity: o } : {}) })); p.rotation.y = Math.PI / 2; bk.position.set(-.33, 1.93, 0); g.add(p, sh(bk)); for (const z of [-.17, .17]) { const s = mesh(new THREE.TorusGeometry(.25, .032, 8, 24, 3.5), bk.material, -.03, 2.02, z); s.rotation.z = -.2; s.scale.set(.86, 1.12, 1); g.add(s); } return g; };
const MAN = man(), MGH = [0, 1, 2, 3, 4].map(() => man(.34)), MGS = man(.55); MAN.y = ring(.62, .05); MAN.y.rotation.x = Math.PI / 2; MAN.y.position.y = .06; MAN.add(MAN.y); MGS.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.lerp(new THREE.Color(YE), .75); } }); MGS.y = ring(.62, .05); MGS.y.rotation.x = Math.PI / 2; MGS.y.position.y = .06; MGS.add(MGS.y); WLK.add(MAN, MGS, ...MGH);
const arw = (c, l, w = .13) => { const g = GP(), m = fl(c, { emissive: c, emissiveIntensity: .25 }), s = mesh(new THREE.CylinderGeometry(w, w, l - w * 3.6, 18), m, 0, (l - w * 3.6) / 2), h = mesh(new THREE.ConeGeometry(w * 2.3, w * 4, 24), m, 0, l - w * 2); g.add(sh(s), sh(h)); return g; };
const MAR = [0, 1, 2, 3].map((i) => { const g = GP(), p = arw(0x1F6F5C, 1, .07), q = arw(0x1F6F5C, 1, .07); p.rotation.z = -Math.PI / 2; q.rotation.z = Math.PI / 2; g.add(p, q); g.position.set(wX(i) + 1, .14, 1.75); WLK.add(g); return g; });

/* ───────── ②~④ 자동차와 자 ───────── */
const TRK = GP(); lab.add(TRK); const TBL = rbc(18, .3, 5.4, .14, WOOD); TBL.position.set(0, -.17, .5); TRK.add(sh(TBL));
const RUL = GP(); { const m = new THREE.MeshStandardMaterial({ map: tex(4096, 256, (c, w, h) => { c.fillStyle = '#FBF6E2'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#20312A'; const k = w / 154; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i <= 150; i++) { const x = (i + 2) * k; c.lineWidth = i % 10 ? 3 : 5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, i % 10 ? (i % 5 ? 44 : 66) : 92); c.stroke(); if (i % 10 === 0) { c.font = FN(i > 140 ? 76 : 104, 700); c.fillText(i > 140 ? '(cm)' : i, x - (i > 140 ? 20 : 0), 168); } } }), roughness: .55 }), b = bxm(15.4, .07, .96, fl(0xE9DFB8)); const f = mesh(new THREE.PlaneGeometry(15.4, .96), m, 0, .037, 0); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; RUL.add(b, f); RUL.position.set(0, .03, 1.5); TRK.add(RUL); }
const carG = (c, o) => { const g = GP(), t = o ? { transparent: true, opacity: o } : {}, B = fl(c, { roughness: .22, clearcoat: 1, side: THREE.FrontSide, ...t }), D = fl(0x1D2327, { roughness: .6, ...t }), W_ = fl(0xBFE0EE, { roughness: .08, ...t }), ad = (e, x, y, z) => { e.position.set(x, y, z); g.add(e); return e; };
  ad(rbc(2, .36, .92, .13, B), 1, .36, 0); ad(rbc(1.02, .36, .78, .13, B), .92, .66, 0); ad(rbc(.8, .24, .8, .06, W_), .92, .67, 0); ad(rbc(.94, .08, .7, .03, B), .92, .83, 0); ad(rbc(1.03, .2, .66, .06, W_), .92, .66, 0); for (const z of [-.3, .3]) { ad(mesh(new THREE.SphereGeometry(.08, 12, 10), fl(0xFFF3C4, { emissive: 0xFFE9A0, emissiveIntensity: .4, ...t })), 1.96, .4, z); ad(mesh(new THREE.SphereGeometry(.06, 12, 10), fl(0x9C1C16, t)), .03, .42, z); }
  g.w = [.42, 1.56].flatMap((x) => [-.42, .42].map((z) => { const q = GP(), y = mesh(new THREE.CylinderGeometry(.21, .21, .16, 28), D), h = mesh(new THREE.CylinderGeometry(.1, .1, .17, 6), fl(0xC9D1D5, { metalness: .6, roughness: .3, ...t })); y.rotation.x = h.rotation.x = Math.PI / 2; q.add(y, h); return ad(q, x, .21, z); })); if (!o) sh(g); TRK.add(g); return g; };
const CAR = SP.map((_, i) => carG(CO[i])), GHO = [0, 1, 2, 3, 4].map(() => carG(CO[3], .3)); CAR.forEach((g) => { g.y = GP(); for (const k of [-1, 1]) { const e = rod(.045, 2.3, yel()), f = rod(.045, 1.24, yel()); e.rotation.z = Math.PI / 2; e.position.set(1, .06, k * .62); f.rotation.x = Math.PI / 2; f.position.set(1 + k * 1.15, .06, 0); g.y.add(e, f); } g.add(g.y); });
const DSL = [0, 1, 2, 3, 4].map((i) => { const g = GP(); for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(.045, .02, .09), MM(0xC2402D), 0, 0, .56 + k * .15)); g.position.set(X(25 * i), .0, 0); TRK.add(g); return g; });
const RDR = GP(); { const t = new THREE.Shape(); t.moveTo(0, .34); t.lineTo(.27, -.2); t.lineTo(-.27, -.2); const e = mesh(new THREE.ExtrudeGeometry(t, { depth: .12, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), yel()); e.rotation.x = -Math.PI / 2; RDR.add(sh(e), mesh(new THREE.BoxGeometry(.035, .02, .96), MM(0x1D4E89), 0, .12, -.86)); RDR.position.set(0, .02, 2.36); TRK.add(RDR); }
const LAN = SP.map((_, i) => { const l = mesh(new THREE.BoxGeometry(15.4, .015, .03), MM(0xFFFFFF, { transparent: true, opacity: .8 }), 0, 0, 0); TRK.add(l); return l; }), PIN = SP.map((_, i) => [1, 2, 3, 4].map(() => { const e = mesh(new THREE.CylinderGeometry(.09, .09, .05, 20), MM(CO[i])); TRK.add(e); return e; })), lz = (i) => 1.05 - i * 1.12, STL = mesh(new THREE.BoxGeometry(.05, .02, 6), MM(0xC2402D)); TRK.add(STL);

/* ───────── 자리 ───────── */
const cm = () => !!(Q() || PC()), LY = () => { const T = tall(), c = PC() ? (T ? 262 : 208) : Q() ? (T ? 300 : 142) : T ? (S.g === 'g4' ? 96 : 24) : S.g === 'g4' ? 74 : 16, av = W.H - W.top - c, tr = T ? Math.min(210, av * .3) : clamp(av * .36, 96, S.g === 'g4' ? 230 : 200), tb = T && !cm() ? 178 : 0; return { tr, y: W.top + tr, h: Math.min(T ? 360 : 420, av - tr - tb - 8), tb }; };
const gR = (i) => { const T = tall(), l = LY(), n = T ? 2 : 3, w = (W.W - 24 - (n - 1) * 12) / n; return { x: 12 + i * (w + 12), y: l.y, w, h: l.h }; }, YM = [120, 50], gx = (i, t) => { const g = gR(i); return g.x + 46 + t / 4 * (g.w - 72); }, gy = (i, v) => { const g = gR(i); return g.y + g.h - 38 - v / YM[i] * (g.h - 70); }, ig = (i, p) => [(p.x - gx(i, 0)) / (gx(i, 4) - gx(i, 0)) * 4, (p.y - gy(i, 0)) / (gy(i, YM[i]) - gy(i, 0)) * YM[i]], gp = (i, t, v) => ({ x: gx(i, t), y: gy(i, v) }), tyP = (i) => { const g = gR(i); return { x: g.x + g.w - 30, y: g.y + 22 }; }, aG = () => (S.g !== 'g3' ? -1 : !full(S.p1) ? 0 : !full(S.p2) ? 1 : -1);
const topP = () => ({ x: W.W / 2, y: W.top + 90 }), mnP = () => (S.rd ? at(wX(A.t), BY + 1.4, 0) : at(-7.6, 1.4, 2.6)), wsP = () => at(wX(0), BY + 1.4, 0), gsP = (m) => (m ?? S.gs) < 0 ? at(-7.6, 1.4, 2.6) : at(wX(0) + (m ?? S.gs) * 2, BY + 1.4, 0), crP = (i = 3) => at(X(S.g === 'g4' ? SP[i] * A.ts[i] : V0 * A.t) + 1, .5, S.g === 'g4' ? lz(i) : 0), rdP = (c = A.mc) => at(X(c), .1, 2.4), dtP = (i) => at(X(25 * i), .05, .75), hP = (n, t) => { const i = n === 'h3' ? 1 : 0; return gp(i, t ?? { h1: S.T1, h2: S.T2, h3: S.g === 'g4' ? S.T4 : S.T }[n], 0); };
const BT = () => { if (Q() || PC() || shell.locked) return []; if (S.g === 'g1') return S.rd && S.gs >= 0 && !A.on && !S.ck && A.t >= 1 ? [['n1', '이어서 움직이기']] : []; if (S.g === 'g4') return S.vs.length > 2 && !anyGo() ? [['n2', '모두 함께 출발']] : []; return []; };
const bP = () => ({ x: W.W / 2, y: W.H - (tall() ? 50 : 36), w: 190, h: 46 });
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), l = LY(), F = (f, q, pi) => lab.frame(f, q, { snap, pitch: pi }), b0 = Q() ? (T ? 300 : 142) : T ? 100 : 76;
  if (S.g === 'g1') return F({ x: -1.9, y: 2.1, z: 0, w: 13.4, h: 6.4 }, { x: 8, y: t, w: w - 16, h: h - t - b0 }, .2);
  if (S.g === 'g2') return F({ x: 0, y: .35, z: .7, w: 17.4, h: 3.4 }, { x: 8, y: t + (T ? 270 : 130), w: w - 16, h: h - t - b0 - (T ? 270 : 130) }, .5);
  F(S.g === 'g3' ? { x: 0, y: .3, z: .7, w: 17.4, h: 2.7 } : { x: 0, y: .1, z: -.6, w: 17.6, h: 4.6 }, { x: 8, y: t - 8, w: w - 16, h: l.tr }, S.g === 'g3' ? .5 : .62);
}
W.onSize = () => { yaw0(); lab.yaw = lab.y0; frame(true); lab.touch(600); }; const yaw0 = () => { lab.y0 = 0; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' });
const wkH = () => (!S.rd ? H(mnP, wsP, '사람을 무빙워크의 시작하는 곳으로 끌어요') : S.gs < 0 ? H(() => gsP(), () => gsP(2.6), '노란 사람을 2초일 때 있을 것 같은 자리로 끌어요') : !S.ck ? btH('n1', '눌러서 확인해요') : look(() => at(-2, 1.4, 1), '이웃한 두 사람 사이의 거리를 견주어 봐요')), pushH = (i) => H(() => crP(i), () => { const p = crP(i); return { x: p.x + 120, y: p.y }; }, '자동차를 오른쪽으로 밀어요');
const ptH = (i) => look(() => tyP(i), i ? '점을 끌어 시간 구간의 가운데 시각과 속력에 맞춰 놓아요' : '점을 끌어 표의 시간과 이동 거리에 맞춰 놓아요');
const MISSIONS = [
  { id: 'ride', tab: 'g1', label: '타기', text: '무빙워크는 일정한 빠르기로 움직여요. 사람을 끌어 무빙워크에 태워 보세요', ok: () => !!S.rd, hint: wkH },
  { id: 'guess', tab: 'g1', label: '예상', text: '0초와 1초의 모습이 남았어요. 2초일 때 어디에 있을지 노란 사람을 끌어 예상해 보세요', ok: () => S.gs >= 0, hint: wkH },
  { id: 'check', tab: 'g1', label: '확인', text: '이어서 움직여 예상한 자리와 견주어 보세요', ok: () => !!S.ck, hint: wkH },
  { id: 'steady', tab: 'g1', label: '같은거리', text: '1초마다 이동한 거리는 어떻게 되나요?', ok: () => S.sm === 1, hint: wkH },
  { id: 'run4', tab: 'g2', label: '잔상', text: '자동차를 오른쪽으로 밀어 1초마다 모습을 남겨 보세요', ok: () => !!S.rn, hint: () => pushH(3) },
  { id: 'table1', tab: 'g2', label: '표1', text: '노란 바늘을 끌어 1초부터 4초까지 자동차 뒤 끝의 눈금을 읽으세요', ok: () => full(S.t1), hint: () => H(() => rdP(), () => rdP(A.mc + 12), '바늘을 끌어 잔상의 뒤 끝에 맞추고 놓아요') },
  { id: 'table2', tab: 'g2', label: '표2', text: '1초 동안 이동한 거리를 구해요. 이웃한 두 위치의 노란 점을 이어 보세요', ok: () => full(S.t2), hint: () => H(() => dtP(S.t2.indexOf(0)), () => dtP(S.t2.indexOf(0) + 1), '노란 점에서 1초 뒤의 점까지 끌어요') },
  { id: 'speed', tab: 'g2', label: '구간속력', text: '각 시간 구간에서 자동차의 속력은 얼마인가요?', ok: () => S.sv === 2, hint: () => look(tb2P, '1초 동안 이동한 거리를 봐요') },
  { id: 'stGraph', tab: 'g3', label: '거리그래프', text: '노란 점을 끌어 시간-이동 거리 그래프를 완성하세요', ok: () => full(S.p1), hint: () => ptH(0) },
  { id: 'vtGraph', tab: 'g3', label: '속력그래프', text: '표의 구간 속력을 찍어 시간-속력 그래프를 완성하세요', ok: () => full(S.p2), hint: () => ptH(1) },
  { id: 'slope', tab: 'g3', label: '기울기', text: '시간-이동 거리 그래프의 노란 점을 끌어 두 구간의 기울기를 견주어 보세요', ok: () => S.sl.length > 1, hint: () => H(() => hP('h2'), () => hP('h2', S.T2 > 2 ? 1 : 3), '노란 점을 좌우로 끌어 구간을 바꿔요') },
  { id: 'area', tab: 'g3', label: '넓이', text: '시간-속력 그래프의 노란 점을 끌어 넓이와 자동차의 이동 거리를 견주어 보세요', ok: () => S.at.length > 1, hint: () => H(() => hP('h3'), () => hP('h3', S.T > 2 ? 1 : 3), '노란 점을 좌우로 끌어요') },
  { id: 'graphCmp', tab: 'g3', label: '그래프뜻', text: '기울기와 넓이는 각각 무엇을 나타내나요?', ok: () => full(S.gc), hint: () => (PCk() ? look(() => gp(0, 1.5, 100), '기울기와 넓이를 구한 식을 봐요') : null) },
  { id: 'vary1', tab: 'g4', label: '속력바꿈', text: '25 cm/s가 아닌 다른 자동차 하나를 밀어 그래프를 견주어 보세요', ok: () => S.vs.some((v) => v !== V0), hint: () => pushH(1) },
  { id: 'vary3', tab: 'g4', label: '3속력', text: '속력이 다른 자동차를 세 대 이상 달리게 해 그래프를 견주어 보세요', ok: () => S.vs.length > 2, hint: () => pushH(SP.findIndex((v) => !S.vs.includes(v))) },
  { id: 'varyCmp', tab: 'g4', label: '그래프비교', text: '속력이 빠를수록 두 그래프는 어떻게 달라지나요?', ok: () => full(S.vc), hint: () => look(() => gp(0, 3, 60), '선의 색과 자동차의 색을 짝지어 견주어 봐요') },
  { id: 'apply', tab: 'g4', label: '속력구하기', text: '등속 운동을 하는 물체가 4초 동안 20 m를 이동했어요. 이 물체의 속력은 얼마인가요?', ok: () => S.ap === 0, hint: () => (Q() ? look(qS, '시간-이동 거리 그래프의 기울기를 구하듯이 계산해요') : null) },
];
const GROUPS = [{ id: 'g1', tab: '1 무빙워크', name: '무빙워크 위의 사람' }, { id: 'g2', tab: '2 기록', name: '1초마다 기록하기' }, { id: 'g3', tab: '3 그래프', name: '그래프로 나타내기' }, { id: 'g4', tab: '4 속력', name: '속력 바꾸기' }];
const shell = new StageShell({
  unit: '15-3-3-1-01', title: '등속 운동', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ guess: S.gs < 0 ? '' : `2초 ${f1(S.gs)} m`, vtMistakes: S.mi, speeds: S.vs.join(', ') }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const g = S.g, v = g === 'g1' ? 100 : g === 'g4' ? S.v : V0, t = g === 'g4' ? A.ts[sp(S.v)] : A.t, n = (a_, f) => a_.map((q, i) => (q ? f(i) : null));
  if (!shell.locked) window.SimBridge.setState({ mode: { g1: 'walkway', g2: 'record', g3: 'graph', g4: 'vary' }[g], guessM: S.gs < 0 ? null : +f1(S.gs), speedCmS: v, timeS: +f1(t), distanceCm: +f1(v * t), runs: S.nr, magnifierUses: S.mu, table1: n(S.t1, (i) => i * V0), table2Dist: n(S.t2, () => V0), table2Speed: S.sv === 2 ? [V0, V0, V0, V0] : [null, null, null, null], cumulativeMistakes: S.mc, stPoints: S.p1.flatMap((q, i) => (q ? [[i, i * V0]] : [])), vtPoints: S.p2.flatMap((q, i) => (q ? [[i + .5, V0]] : [])), stCorrect: full(S.p1), vtCorrect: full(S.p2), vtIntegerMistakes: S.mi, slopeT1: S.T1, slopeT2: S.T2, slopeValue: S.sl.length ? V0 : null, areaT: g === 'g4' ? S.T4 : S.T, areaValue: g === 'g4' ? S.v * S.T4 : S.at.length ? V0 * S.T : null, variedSpeeds: [...S.vs].sort((p, q) => p - q) });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); A = fr(); yaw0(); lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['속력이 변하지 않고 일정한 운동을 <b>등속 운동</b>이라고 해요. 같은 시간 동안 같은 거리를 이동해요', 'g2'], g2: ['모든 시간 구간에서 속력이 25 cm/s로 같아요. 이 자동차는 등속 운동을 해요', 'g3'], g3: ['등속 운동의 시간-이동 거리 그래프는 기울어진 직선이고, 기울기는 속력이에요. 시간-속력 그래프는 시간축에 나란하고, 아랫부분의 넓이는 이동 거리예요', 'g4'], g4: ['20 m ÷ 4 s = 5 m/s예요. 속력이 빠를수록 시간-이동 거리 그래프의 기울기가 커요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function bt(n) { if (n === 'n1') { A.on = 1; A.end = 4; } else { A.ts = [0, 0, 0, 0, 0]; A.go = [1, 1, 1, 1, 1]; } sound.ding(); live = 1.2; }
function start(i) { if (S.g === 'g4') { S.v = SP[i]; A.ts[i] = 0; A.go[i] = 1; } else { A.t = 0; A.on = 1; A.end = 4; S.nr++; } S.nr += S.g === 'g4' ? 1 : 0; sound.ding(); }
function tick(dt) {
  if (A.on) { const o = A.t; A.t = Math.min(A.end, A.t + dt); run = .1; if (Math.floor(o + 1e-6) !== Math.floor(A.t + 1e-6)) sound.tap(); if (S.g === 'g1') BELT.offset.x -= (A.t - o) * 2 * 24 / 12.6; if (A.t >= A.end) { A.on = 0; if (S.g === 'g1' && A.end === 4) { S.ck = 1; const e = Math.abs(S.gs - 2); hi(topP(), e < .16 ? '예상한 자리와 거의 같아요' : `예상한 자리보다 ${S.gs > 2 ? '왼쪽' : '오른쪽'}에 있었어요`, 3000); } if (S.g === 'g2') S.rn = 1; sound.tock(); talk(); push(); } }
  if (S.g === 'g4') A.go.forEach((g, i) => { if (!g) return; const o = A.ts[i]; A.ts[i] = Math.min(4, o + dt); run = .1; if (i === sp(S.v) && Math.floor(o + 1e-6) !== Math.floor(A.ts[i] + 1e-6)) sound.tap(); if (A.ts[i] >= 4) { A.go[i] = 0; if (!S.vs.includes(SP[i])) S.vs.push(SP[i]); if (!anyGo()) { sound.tock(); talk(); push(); } } });
}

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const near = (n, p, r = 30) => { const e = Math.hypot(x - p.x, y - p.y); return e < r ? { n, x: p.x, y: p.y, e } : null; };
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(), b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  if (S.g === 'g1') return A.on ? null : best([S.rd && !(S.ck && A.t >= 4) ? null : nr('u0', mnP(), .9, 1.6), S.rd && !S.ck ? nr('e0', gsP(), .9, 1.6) : null]);
  if (S.g === 'g2') { if (A.on) return null; const i = S.t2.indexOf(0); return best([S.rn ? near('m0', rdP(), 34) : null, ...(full(S.t1) && i >= 0 ? [0, 1, 2, 3, 4].map((k) => near('k' + k, dtP(k), 26)) : []), nr('r3', crP(), 1.2, .5)]); }
  if (S.g === 'g3') { const g = aG(); return best([g >= 0 ? near('t0', tyP(g), 36) : null, ...(g < 0 ? ['h1', 'h2', 'h3'].map((n) => near(n, hP(n), 32)) : []), nr('r3', crP(), 1.2, .5)]); }
  return best([near('h3', hP('h3'), 32), ...(anyGo() ? [] : SP.map((_, i) => nr('r' + i, crP(i), 1.2, .5)))]);
}
function grab(d) { live = .3; if (d && d.n[0] === 'r') { A.bx = 0; A.rx = d.x; } }
function move(d) {
  live = .3; const n = d.n;
  if (n === 'e0') { const p = lab.pick(d.x, d.y, 0); A.ex = clamp((p.x - wX(0)) / 2, 0, 5.3); }
  else if (n === 'm0') { lab.pick(d.x, d.y); const r = lab.ray.ray, k = (.1 - r.origin.y) / r.direction.y, c = clamp((r.origin.x + r.direction.x * k + 7.5) * 10, 0, 150), v = Math.round(c * 4) / 4; if (Math.floor(v) !== Math.floor(A.mc)) sound.tap(); A.mc = v; }
  else if (n[0] === 'r') { if (S.g === 'g3') { A.t = clamp((lab.pick(d.x, d.y, 0).x - 1 + 7.5) * 10 / V0, 0, 4); if (full(S.p2)) S.T = clamp(Math.round(A.t), 1, 4); } else A.bx = clamp((d.x - d.x0) / lab.u, -.6, 1.2); }
  else if (n[0] === 'h') { const i = n === 'h3' ? 1 : 0, t = clamp(Math.round(ig(i, d)[0]), 0, 4); if (n === 'h1') { if (t < S.T2 && t !== S.T1) { S.T1 = t; sound.tap(); } } else if (n === 'h2') { if (t > S.T1 && t !== S.T2) { S.T2 = t; sound.tap(); } } else { const k = S.g === 'g4' ? 'T4' : 'T'; if (t && t !== S[k]) { S[k] = t; sound.tap(); } if (S.g === 'g3') A.t = S.T; } }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1]; live = .8; if (cancel) { A.bx = 0; talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n === 'u0') { const q = wsP(); if (Math.abs(d.x - q.x) < Math.max(70, lab.u * 1.4) && Math.abs(d.y - q.y) < lab.u * 2.4) { S.rd = 1; A.t = 0; A.on = 1; A.end = S.ck ? 4 : 1; sound.ding(); } else hi({ x: d.x, y: d.y - 90 }, '무빙워크의 시작하는 곳(0초)으로 끌어요', 2000); }
  else if (n === 'e0') { if ((still && S.gs < 0) || !(A.ex >= 0)) hi({ x: d.x, y: d.y - 90 }, '무빙워크 위로 끌어요', 2000); else { S.gs = A.ex; sound.ding(); } }
  else if (n[0] === 'r') { const m = A.bx; A.bx = 0; if (S.g === 'g3' && full(S.p2)) A.t = S.T; if (S.g !== 'g3') { if (m > .3) start(i); else hi({ x: d.x, y: d.y - 80 }, '오른쪽으로 밀어요', 1800); } }
  else if (n === 'm0') { S.mu++; const k = [1, 2, 3, 4].find((j) => Math.abs(A.mc - 25 * j) <= 2.2); if (k) { A.mc = 25 * k; if (!S.t1[k]) { S.t1[k] = 1; if (full(S.t1)) sound.chime(); else sound.ding(); } } else if (!full(S.t1)) hi({ x: d.x, y: d.y + 60 }, '바늘을 잔상의 뒤 끝에 맞춰요', 2000); }
  else if (n[0] === 'k') { const j = [0, 1, 2, 3, 4].find((q) => q !== i && Math.hypot(d.x - dtP(q).x, d.y - dtP(q).y) < 40); if (j === undefined) hi({ x: d.x, y: d.y - 70 }, '1초 뒤의 점까지 끌어요', 2000); else if (Math.abs(j - i) > 1) { S.mc++; wrong(); hi({ x: d.x, y: d.y - 70 }, `${Math.abs(j - i)}초 동안의 거리예요. 이웃한 두 점을 이어요`, 2800); } else { S.t2[Math.min(i, j)] = 1; if (full(S.t2)) sound.chime(); else sound.ding(); } }
  else if (n === 't0') { const g = aG(), [t, v] = ig(g, d), a_ = Math.round(t * 2) / 2, b = Math.round(v / 5) * 5, up = { x: d.x, y: d.y - 70 }; if (t < -.4 || t > 4.4 || v < -8 || v > YM[g] + 8) hi(up, '그래프 안의 알맞은 자리로 끌어요', 2000); else if (!g) { if (Number.isInteger(a_) && b === a_ * V0) { if (S.p1[a_]) hi(up, '이미 찍은 점이에요', 1800); else { S.p1[a_] = 1; if (full(S.p1)) sound.chime(); else sound.ding(); } } else { wrong(); hi(up, Number.isInteger(a_) ? `표에서 ${a_}초의 이동 거리를 다시 봐요` : '표에 있는 시각에 찍어요', 2600); } } else if (Number.isInteger(a_)) { S.mi++; wrong(); hi(up, '구간의 평균 속력이므로 시간 구간의 가운데에 찍어요', 3000); } else if (b !== V0) { wrong(); hi(up, '표에서 이 시간 구간의 속력을 다시 봐요', 2600); } else { const k = Math.floor(a_); if (S.p2[k]) hi(up, '이미 찍은 점이에요', 1800); else { S.p2[k] = 1; if (full(S.p2)) A.t = S.T; if (full(S.p2)) sound.chime(); else sound.ding(); } } }
  else if (n[0] === 'h' && S.g === 'g3') { if (still) hi({ x: d.x, y: d.y - 70 }, '좌우로 끌어요', 1600); if (n !== 'h3') { const k = `${S.T1}-${S.T2}`; if (!still && !S.sl.includes(k)) S.sl.push(k); } else if (!still && !S.at.includes(S.T)) S.at.push(S.T); }
  talk(); push();
}
function key() {
  const P = PC(); if (anyGo()) return; if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { if (!S.rd || S.ck) { S.rd = 1; A.t = 0; A.on = 1; A.end = S.ck ? 4 : 1; } else if (S.gs < 0) S.gs = 1.7; else bt('n1'); sound.ding(); }
  else if (S.g === 'g2') { if (!S.rn) start(3); else if (!full(S.t1)) { const k = S.t1.indexOf(0); A.mc = 25 * k; S.t1[k] = 1; S.mu++; } else if (!full(S.t2)) S.t2[S.t2.indexOf(0)] = 1; else start(3); sound.ding(); }
  else if (S.g === 'g3') { if (!full(S.p1)) S.p1[S.p1.indexOf(0)] = 1; else if (!full(S.p2)) S.p2[S.p2.indexOf(0)] = 1; else if (S.sl.length < 2) { S.T2 = S.T2 % 4 + 1; S.T1 = 0; S.sl.push(`0-${S.T2}`); } else { S.T = S.T % 4 + 1; A.t = S.T; if (!S.at.includes(S.T)) S.at.push(S.T); } sound.ding(); }
  else start(Math.max(0, SP.findIndex((v) => !S.vs.includes(v))));
  live = 1.2; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; };
const dot = (c, p, r = 14) => { c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); };
const hide = () => { WLK.visible = TRK.visible = false; }, tb1P = () => (tall() ? { x: W.W / 2, y: W.top + 24 } : { x: W.W * .25, y: W.top + 14 }), tb2P = () => (tall() ? { x: W.W / 2, y: W.top + 116 } : { x: W.W * .7, y: W.top + 14 });
const tabs = (V_, p1, p2, f) => { const T = tall(), A_ = S.g === 'g3', c4 = 'text-align:center;min-width:' + (T ? 44 : 50) + 'px'; tag('t1', p1, 'name', tb(`<tr>${td('시간(초)', 'color:#54655D')}${[0, 1, 2, 3, 4].map((i) => td(i, c4)).join('')}</tr><tr>${td('이동 거리(cm)', 'color:#54655D')}${S.t1.map((q, i) => td(q || A_ ? B_(25 * i) : '&nbsp;', c4)).join('')}</tr>`, f)); tag('t2', p2, 'name', tb(`<tr>${td('시간 구간', 'color:#54655D')}${[0, 1, 2, 3].map((i) => td(`${i}초~${i + 1}초`, c4)).join('')}</tr><tr>${td('구간 이동 거리(cm)', 'color:#54655D')}${S.t2.map((q) => td(q || A_ ? B_(25) : '&nbsp;', c4)).join('')}</tr><tr>${td('속력(cm/s)', 'color:#54655D')}${S.t2.map(() => td(S.sv === 2 || A_ ? B_(25) : '&nbsp;', c4)).join('')}</tr>`, f)); };
/* 그래프: i = 0 시간-이동 거리, 1 시간-속력 */
function chart(V_, i, f) {
  const g = gR(i); under(V_, (c) => {
    c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 14); c.fill(); c.lineJoin = c.lineCap = 'round'; c.font = FN(13, 600); c.textBaseline = 'middle'; const ln = (t, v, s, w, col = c.strokeStyle, k = 1) => { c.strokeStyle = col; c.lineWidth = k; c.beginPath(); c.moveTo(gx(i, t), gy(i, v)); c.lineTo(gx(i, s), gy(i, w)); c.stroke(); };
    if (i === 1 && S.g === 'g3' && full(S.p1) && !full(S.p2)) { for (let k = 0; k < 4; k += 2) { c.fillStyle = '#EEF6F2'; c.fillRect(gx(1, k), gy(1, 50), gx(1, 1) - gx(1, 0), gy(1, 0) - gy(1, 50)); } }
    for (let t = 0; t <= 4; t += .5) { ln(t, 0, t, YM[i], t % 1 ? '#EDF1EF' : '#D6E0DB'); if (t % 1 === 0) { c.fillStyle = '#54655D'; c.textAlign = 'center'; c.fillText(t, gx(i, t), gy(i, 0) + 24); } } for (let v = 0; v <= YM[i]; v += YM[i] / (i ? 5 : 6)) { ln(0, v, 4, v, '#D6E0DB'); if (v) { c.fillStyle = '#54655D'; c.textAlign = 'right'; c.fillText(v, gx(i, 0) - 8, gy(i, v)); } }
    ln(0, 0, 4.06, 0, '#54655D', 1.6); ln(0, 0, 0, YM[i], '#54655D', 1.6); c.fillStyle = '#20312A'; c.textAlign = 'left'; c.fillText(i ? '속력(cm/s)' : '이동 거리(cm)', g.x + 10, g.y + 15); c.textAlign = 'center'; c.fillText('시간(s)', gx(i, 3.5), gy(i, 0) + 25); f(c, ln); c.restore();
  });
}
const pt = (c, p, col = '#C93A2E', r = 6) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); }, tri = (c, ln, t1, t2, v, col) => { c.fillStyle = 'rgba(31,111,92,.14)'; c.beginPath(); c.moveTo(gx(0, t1), gy(0, v * t1)); c.lineTo(gx(0, t2), gy(0, v * t1)); c.lineTo(gx(0, t2), gy(0, v * t2)); c.fill(); ln(t1, v * t1, t2, v * t1, col, 2.5); ln(t2, v * t1, t2, v * t2, col, 2.5); }, area = (c, t, v) => { const x = gx(1, 0), y = gy(1, v), w = gx(1, t) - x, h = gy(1, 0) - y; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = 'rgba(31,111,92,.12)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(31,111,92,.55)'; c.lineWidth = 1.5; for (let k = -h; k < w; k += 9) { c.beginPath(); c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); c.stroke(); } c.restore(); }, eq = (c, i, a_) => { const g = gR(i), s = g.w < 380 ? 14 : 16; c.font = FN(s, 700); c.textAlign = 'left'; a_.forEach((t, k) => { const w = c.measureText(t).width, y = g.y + 42 + k * (s + 8); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(gx(i, 0) + 8, y - s * .7, w + 8, s * 1.4); c.fillStyle = '#1F6F5C'; c.fillText(t, gx(i, 0) + 12, y); }); };
function s1(V_, d, dt) {
  hide(); WLK.visible = true; const q = !!Q(), fre = !shell.locked && !q; MAN.visible = true; if (d && d.n === 'u0') { const p = lab.pick(d.x, d.y, 0); MAN.position.set(p.x, Math.max(0, p.y - 1.4), .2); } else if (S.rd) MAN.position.set(wX(A.t), BY, 0); else MAN.position.set(-7.6, 0, 2.6); MAN.y.visible = !!fre && !A.on && (!S.rd || (!!S.ck && A.t >= 4)) && (!d || d.n === 'u0');
  MGH.forEach((g, i) => { g.visible = !!(S.rd && A.t > i + .02 && !(d && d.n === 'u0')); g.position.set(wX(i), BY, 0); if (g.visible || (S.rd && Math.abs(A.t - i) < .02)) nm('s' + i, at(wX(i), BY + 3.5, 0), i + '초', 0); });
  const gd = d && d.n === 'e0'; MGS.visible = !!(S.rd && (S.gs >= 0 || (!A.on && A.t >= 1))); const m = gd ? A.ex : S.gs; if (m >= 0) MGS.position.set(wX(0) + m * 2, BY, 0); else MGS.position.set(-7.6, 0, 2.6); MGS.y.visible = fre && !S.ck && !A.on; if (MGS.visible) nm('gs', at(MGS.position.x, MGS.position.y - .2, MGS.position.z + (S.ck ? 3 : .4)), '2초일 때 예상', S.ck ? 34 : 14);
  if (!S.rd && !d) nm('u', at(-7.6, -.2, 3), '사람', 12); if (!S.rd) nm('st', at(wX(0), BY, .9), '출발하는 곳', 0);
  MAR.forEach((g, i) => { g.visible = !!S.ck && A.t >= i + 1; g.children.forEach((e) => { e.scale.y = .98; }); if (g.visible && S.sm === 1) nm('m' + i, at(wX(i) + 1, 0, 2.1), '1 m', 8); }); btns(V_);
}
const carAt = (g, x, z, y) => { g.position.set(x, .02, z); g.w.forEach((q) => { q.rotation.z = -(x + 7.5) / .21; }); g.y.visible = y; };
function track(d, t, gh) { TRK.visible = true; CAR.forEach((g, i) => { g.visible = i === 3; g.scale.setScalar(1); }); LAN.forEach((l) => { l.visible = false; }); PIN.flat().forEach((e) => { e.visible = false; }); STL.visible = false; RUL.position.z = 1.5; TBL.position.z = .5; TBL.scale.z = 1; carAt(CAR[3], X(V0 * t) + A.bx, 0, !shell.locked && !cm() && !A.on && (!d || d.n[0] === 'r')); GHO.forEach((g, i) => { g.visible = gh && t > i + .02; g.position.set(X(25 * i), .02, 0); }); DSL.forEach((g, i) => { g.visible = i === 0 || (gh && t >= i - .001); }); }
function s2(V_, d, dt) {
  hide(); track(d, A.t, true); const T = tall(), rdy = S.rn && !A.on && !cm() && !shell.locked; RDR.visible = !!rdy; RDR.position.x = X(A.mc); tabs(V_, tb1P(), tb2P(), T ? 15 : 17); nm('ar', at(6.3, .8, 0), '이동 방향 →', 0); if (!A.on && !d && !S.rn) nm('p0', at(X(0), .1, .4), '처음 위치', 54);
  for (let i = 0; i <= 4; i++) if (A.t >= i - .001 && (S.rn || A.on)) nm('s' + i, at(X(25 * i) + 1, 1.35, 0), i + '초', 0); nm('ck', { x: W.W / 2, y: W.top + (T ? 238 : 136) }, `시간 <b style="font-size:19px">${f1(A.t)} s</b>`, 0);
  const seg_ = full(S.t1) && !A.on; under(V_, (c) => { if (!seg_) return; S.t2.forEach((q, i) => { if (!q) return; const p = dtP(i), r = dtP(i + 1); c.strokeStyle = '#1F6F5C'; c.lineWidth = 6; c.lineCap = 'butt'; c.beginPath(); c.moveTo(p.x + 3, p.y); c.lineTo(r.x - 3, r.y); c.moveTo(p.x + 3, p.y - 9); c.lineTo(p.x + 3, p.y + 9); c.moveTo(r.x - 3, r.y - 9); c.lineTo(r.x - 3, r.y + 9); c.stroke(); }); }); if (seg_) S.t2.forEach((q, i) => { if (q) nm('g' + i, at(X(25 * i + 12.5), .05, .75), '25 cm', -34); });
  V_.front = (c) => { if (seg_ && rdy && !full(S.t2)) { if (d && d.n[0] === 'k') { const p = dtP(+d.n[1]); c.strokeStyle = '#F2B138'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(d.x, p.y); c.stroke(); } for (let i = 0; i <= 4; i++) dot(c, dtP(i), 10); }
    if (d && d.n === 'm0') { const p = rdP(), R = T ? 62 : 74, x = clamp(p.x, R + 8, W.W - R - 8), y = p.y - R - (T ? 112 : 150), k = R / 5.2; c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.fillStyle = '#FBF6E2'; c.fill(); c.clip(); c.fillStyle = '#F6E3DD'; c.fillRect(x - R, y - R, R * 2, R * .82); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let v = Math.floor(A.mc) - 6; v <= A.mc + 7; v++) { if (v < 0 || v > 150) continue; const q = x + (v - A.mc) * k, z = v % 10 === 0; c.strokeStyle = c.fillStyle = '#20312A'; c.lineWidth = z ? 3 : 1.6; c.beginPath(); c.moveTo(q, y - R * .18); c.lineTo(q, y - R * .18 + (z ? 26 : v % 5 ? 14 : 20)); c.stroke(); c.font = FN(z ? 19 : 13, z ? 700 : 600); c.fillText(z ? v : v % 10, q, y + R * .42); } for (let i = 0; i <= 4; i++) { const q = x + (25 * i - A.mc) * k; if (Math.abs(q - x) < R + 40) { c.fillStyle = 'rgba(201,58,46,.55)'; c.fillRect(q, y - R, 20 * k, R * .7); c.strokeStyle = '#C2402D'; c.lineWidth = 2.5; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(q, y - R); c.lineTo(q, y - R * .1); c.stroke(); c.setLineDash([]); } } c.strokeStyle = '#1D4E89'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - R * .25); c.lineTo(x, y + R); c.stroke(); c.restore(); c.strokeStyle = '#51648F'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); } };
  if (rdy && !d && !full(S.t1)) nm('rd', at(X(A.mc), .1, 2.4), '바늘', 26);
}
function s3(V_, d, dt) {
  hide(); track(d, A.t, true); RDR.visible = false; const T = tall(), l = LY(), G_ = GD(), fre = !shell.locked && !cm(), g = aG(), now = A.t, RED = '#C93A2E';
  for (let i = 0; i <= 4; i++) if (A.t >= i - .001 && !T) nm('s' + i, at(X(25 * i) + 1, 1.25, 0), i + '초', -4);
  chart(V_, 0, (c, ln) => { if (full(S.p1)) { if (G_) tri(c, ln, S.T1, S.T2, V0, '#1F6F5C'); ln(0, 0, 4, 100, RED, 3.5); ln(now, 0, now, V0 * now, '#8FA39A', 1.6); pt(c, gp(0, now, V0 * now), '#20312A', 7); } S.p1.forEach((q, i) => { if (q) pt(c, gp(0, i, 25 * i)); }); if (G_) { const t = S.T2 - S.T1; eq(c, 0, [`기울기 = ${V0 * t} cm ÷ ${t} s`, `= ${V0} cm/s`]); } });
  chart(V_, 1, (c, ln) => { if (full(S.p2)) { if (G_) area(c, S.T, V0); ln(0, V0, 4, V0, RED, 3.5); ln(now, 0, now, V0, '#8FA39A', 1.6); pt(c, gp(1, now, V0), '#20312A', 7); } S.p2.forEach((q, i) => { if (q) pt(c, gp(1, i + .5, V0)); }); if (G_) eq(c, 1, [`넓이 = ${V0} cm/s × ${S.T} s`, `= ${V0 * S.T} cm`]); });
  under(V_, (c) => { if (!fre) return; if (g >= 0 && !(d && d.n === 't0')) dot(c, tyP(g), 13); if (G_) ['h1', 'h2', 'h3'].forEach((n) => dot(c, hP(n), 12)); }); if (d && d.n === 't0') V_.front = (c) => { const [t, v] = ig(g, d), a_ = Math.round(t * 2) / 2, b = Math.round(v / 5) * 5; if (a_ >= 0 && a_ <= 4 && b >= 0 && b <= YM[g]) { const p = gp(g, a_, b); c.strokeStyle = '#1F6F5C'; c.lineWidth = 1.6; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(gx(g, 0), p.y); c.lineTo(p.x, p.y); c.lineTo(p.x, gy(g, 0)); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(p.x, p.y, 7, 0, 7); c.stroke(); const s = `${a_} s, ${b} ${g ? 'cm/s' : 'cm'}`; c.font = FN(16, 700); const w = c.measureText(s).width + 16; c.fillStyle = 'rgba(32,49,42,.92)'; c.beginPath(); c.roundRect(d.x - w / 2, d.y - 52, w, 28, 8); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, d.x, d.y - 38); } dot(c, d, 13); };
  if (G_) nm('ck', at(X(V0 * now) + (T ? 3.7 : 3.1), .5, 0), `${f1(now)} s · ${f1(V0 * now)} cm`, -12); if (!cm() || !T) { const r = T ? { x: 0, y: l.y + l.h + 8, w: W.W } : gR(2); tabs(V_, { x: r.x + r.w / 2, y: r.y + (T ? 0 : 4) }, { x: r.x + r.w / 2, y: r.y + (T ? 72 : 90) }, T ? 14 : W.W < 1300 ? 13 : 14); }
}
function s4(V_, d, dt) {
  hide(); TRK.visible = true; const T = tall(), l = LY(), fre = !shell.locked && !cm(), k = sp(S.v), show = (i) => S.vs.includes(SP[i]) || A.go[i]; GHO.forEach((g) => { g.visible = false; }); DSL.forEach((g) => { g.visible = false; }); RDR.visible = false; RUL.position.z = 2.35; TBL.position.z = -.85; TBL.scale.z = 1.5; STL.visible = true; STL.position.set(X(0), .0, lz(2)); 
  CAR.forEach((g, i) => { g.visible = true; carAt(g, X(SP[i] * A.ts[i]) + (d && d.n === 'r' + i ? A.bx : 0), lz(i), fre && !anyGo() && (!d || d.n === 'r' + i)); LAN[i].visible = true; LAN[i].position.set(0, 0, lz(i) + .56); PIN[i].forEach((e, j) => { e.visible = !!show(i) && A.ts[i] >= j + 1 - .001; e.position.set(X(SP[i] * (j + 1)), .02, lz(i)); }); nm('v' + i, at(X(0) - (T ? .7 : .9), .3, lz(i)), `<span style="color:${CO[i]};font-size:${T ? 12 : 14}px;line-height:1;display:block"><b>${SP[i]}</b>${T ? '' : ' cm/s'}</span>`, -6); });
  const ls = SP.map((_, i) => i).filter(show); chart(V_, 0, (c, ln) => { if (S.vs.includes(S.v) && !A.go[k]) tri(c, ln, 0, S.T4, S.v, '#1F6F5C'); ls.forEach((i) => { ln(0, 0, A.ts[i], SP[i] * A.ts[i], CO[i], i === k ? 4.5 : 3); if (A.ts[i] >= 4) { c.fillStyle = CO[i]; c.textAlign = 'right'; c.font = FN(14, 700); c.fillText(SP[i], gx(0, 4) + 20, gy(0, SP[i] * 4)); } else pt(c, gp(0, A.ts[i], SP[i] * A.ts[i]), CO[i]); }); if (S.vs.includes(S.v)) eq(c, 0, [`기울기 = ${S.v * S.T4} cm ÷ ${S.T4} s`, `= ${S.v} cm/s`]); });
  chart(V_, 1, (c, ln) => { if (S.vs.includes(S.v) && !A.go[k]) area(c, S.T4, S.v); ls.forEach((i) => { ln(0, SP[i], A.ts[i], SP[i], CO[i], i === k ? 4.5 : 3); if (A.ts[i] >= 4) { c.fillStyle = CO[i]; c.textAlign = 'right'; c.font = FN(14, 700); c.fillText(SP[i], gx(1, 4) + 20, gy(1, SP[i])); } else pt(c, gp(1, A.ts[i], SP[i]), CO[i]); }); if (S.vs.includes(S.v)) eq(c, 1, [`넓이 = ${S.v} cm/s × ${S.T4} s`, `= ${S.v * S.T4} cm`]); });
  if (fre && S.vs.length) under(V_, (c) => dot(c, hP('h3'), 12));
  if (!cm() || !T) { const r = T ? { x: 0, y: l.y + l.h + 8, w: W.W } : gR(2), R_ = SP.filter((v) => S.vs.includes(v)), f = T ? 13 : 15; tag('tb', { x: r.x + r.w / 2, y: r.y + (T ? 0 : 4) }, 'name', tb(thd(['자동차', '4초 동안<br>이동 거리', '기울기', '넓이']) + SP.map((v, i) => `<tr${v === S.v && R_.length ? ' style="background:#E4F1EA"' : ''}>${td(`<b style="color:${CO[i]}">${v} cm/s</b>`)}${R_.includes(v) ? td(B_(v * 4) + ' cm') + td(B_(v) + ' cm/s') + td(B_(v * 4) + ' cm') : td('&nbsp;').repeat(3)}</tr>`).join(''), f).replaceAll('padding:4px 9px', T ? 'padding:1px 14px' : l.h < 300 ? 'padding:1px 9px' : 'padding:4px 10px')); } btns(V_);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt; if (!shell.locked) tick(Math.min(.1, dt) * TS);
  const md = S.g + (Q() || '') + (PC()?.k || '') + S.rd + S.v + S.rn; if (md !== mdk) { mdk = md; live = 1; } lab.scene.background.set(0xE9EFF0);
  frame(); ({ g1: s1, g2: s2, g3: s3, g4: s4 })[S.g](V_, d, Math.min(.1, dt * TS));
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, bP, mnP, wsP, gsP, crP, rdP, dtP, tyP, gp, hP, dx: (q, x) => ({ x: q.x + x, y: q.y }) } };   // 자동 점검용
