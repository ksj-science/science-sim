// 일정 성분비 법칙 — ① 물 분자 만들기 ② 질량비 ③ 과산화 수소와 비교 ④ 혼합물과 화합물 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
/* 원자: 색·반지름(알아보기 위한 견줌 값) / 원자 하나의 질량은 수소를 1로 볼 때 산소 16 */
const EL = { H: { c: 0xE9EDF0, r: .3, t: '#33413B' }, O: { c: 0xDE4B3C, r: .42, t: '#fff' } };
const QZ = {
  rt: { t: ['언제나 1 : 2이다', '분자가 많아질수록 커진다', '언제나 2 : 1이다'], a: 2, w: ['수소 원자의 수를 앞에 써요', '물 분자가 1개, 2개, 3개일 때의 비를 각각 가장 간단하게 나타내 봐요', ''] },
  rm: { t: ['2 : 1', '1 : 16', '1 : 8'], a: 2, w: ['원자의 수가 아니라 질량을 견주어요', '물 분자 하나에 수소 원자가 몇 개 있나요?', ''] },
  pm: { t: ['1 : 8', '1 : 16', '1 : 1'], a: 1, w: ['표에서 과산화 수소의 원자 수를 봐요', '', '원자의 수가 아니라 질량을 견주어요'] },
  df: { t: ['원자 하나의 질량이 달라서', '이루는 원소의 종류가 달라서', '원자 수의 비가 달라서'], a: 2, w: ['원자 하나의 질량은 원소마다 정해져 있어요', '두 물질 모두 수소와 산소로 이루어져 있어요', ''] },
};
const fresh = () => ({ g: 'g1', w: [], p: [], mx: 0, px: 0, rt: -1, hn: 0, eq: 0, wn: 0, wx: 0, rm: -1, wy: [0, 0], pm: -1, df: -1, sn: 0, sl: 0, mc: [0, 0], cc: 22, co: 0 });
/* w·p: ①·③ 판 위의 분자 {o: 산소 수, h: [수소, 수소], x, z} / mx·px: 만든 물·과산화 수소 분자의 최댓값 / hn·eq: ② 접시에 올린 수소 원자 수, 평형 / wn·wx: 저울에 올린 물 분자 수, 최댓값 / sn·sl: ④ 넣은 소금(숟가락), 최댓값 / cc·co: 이산화 탄소 44 g 가운데 탄소 g, 맞춤 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, tl: 0, wt: [], pos: {}, sa: [], tk: -1 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), cnt = (a) => a.filter(Boolean).length;
const bd = () => (S.g === 'g3' ? S.p : S.w), isW = (m) => m.o === 1 && m.h[0] + m.h[1] === 2, isP = (m) => m.o === 2 && m.h[0] === 1 && m.h[1] === 1, nW = () => S.w.filter(isW).length, nP = () => S.p.filter(isP).length, hU = () => bd().reduce((s, m) => s + m.h[0] + m.h[1], 0), oU = () => bd().reduce((s, m) => s + m.o, 0);
const PCS = {
  wy: { N: ['물 분자를 이루는 원자 수의 비는', '원자 하나의 질량은'], C: ['물의 양에 따라 다르다', '수소 1, 산소 16이다', '2 : 1로 늘 같다'], a: [2, 1], w: ['물 분자가 많아져도 수소 원자와 산소 원자의 수의 비는 어땠나요?', '저울에서 수소 원자와 산소 원자의 질량을 견주어 봤어요'] },
  mc: { N: ['소금물에서 물과 소금의 질량비는', '물에서 수소와 산소의 질량비는'], C: ['늘 일정하다', '섞는 양에 따라 달라진다', '알 수 없다'], a: [1, 0], w: ['표에서 소금을 더 넣을 때 비가 어떻게 되었는지 봐요', '물의 양이 달라져도 수소와 산소의 질량비는 어땠나요?'] },
};
const PCk = () => (S.g === 'g2' && S.rm === 2 && !full(S.wy) ? 'wy' : S.g === 'g4' && S.sl > 2 && !full(S.mc) ? 'mc' : ''), PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => { const k = PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => { if (kit.d && kit.d.n[0] !== 'c') return null; const k = S.g === 'g1' ? (S.mx > 2 && S.rt !== 2 ? 'rt' : '') : S.g === 'g2' ? (S.wx > 2 && S.rm !== 2 ? 'rm' : '') : S.g === 'g3' ? (S.px > 1 ? (S.pm !== 1 ? 'pm' : S.df !== 2 ? 'df' : '') : '') : ''; return k ? [k, k] : null; }, done = { g1: () => S.rt === 2, g2: () => full(S.wy), g3: () => S.df === 2, g4: () => !!S.co };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 260 : 290), y: W.H - (tall() ? 172 : 122), w: 230, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? 236 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - 26, h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));
/* ───────── 원자 그리기: 원소마다 InstancedMesh(알갱이·글자) ───────── */
const MAXA = 220, INS = {}, TX = (e) => tex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.fillStyle = EL[e].t; x.font = FN(e.length > 1 ? 74 : 88, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70); }), AT = GP(); lab.add(AT);
Object.keys(EL).forEach((e) => { const g = new THREE.SphereGeometry(EL[e].r, 30, 22), q = new THREE.PlaneGeometry(EL[e].r * 1.1, EL[e].r * 1.1), I = (geo, m, s) => { const x = new THREE.InstancedMesh(geo, m, MAXA); x.frustumCulled = false; x.castShadow = !!s; x.count = 0; AT.add(x); return x; }; INS[e] = { s: I(g, new THREE.MeshPhysicalMaterial({ color: EL[e].c, roughness: .3, clearcoat: .7, clearcoatRoughness: .25 }), 1), h: I(g, new THREE.MeshPhysicalMaterial({ color: e === 'H' ? 0x9FB0BA : EL[e].c, roughness: .6, transparent: true, opacity: .38, depthWrite: false })), t: I(q, MM(0xffffff, { map: TX(e), transparent: true, depthWrite: false })), n: [0, 0, 0] }; INS[e].h.renderOrder = 1; INS[e].t.renderOrder = 3; });
const DM = new THREE.Object3D(), CD = new V3(); function a0() { Object.values(INS).forEach((o) => { o.n = [0, 0, 0]; }); lab.cam.getWorldDirection(CD); } function a1() { Object.values(INS).forEach((o) => [o.s, o.h, o.t].forEach((m, i) => { m.count = Math.min(MAXA, o.n[i]); m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; })); }
function atom(e, p, s = 1, gh = 0) { const o = INS[e], k = gh ? 1 : 0; if (s < .02 || o.n[k] >= MAXA) return; DM.position.set(...p); DM.quaternion.identity(); DM.scale.setScalar(s); DM.updateMatrix(); (gh ? o.h : o.s).setMatrixAt(o.n[k]++, DM.matrix); if (gh) return; const r = EL[e].r * s * 1.01; DM.position.set(p[0] - CD.x * r, p[1] - CD.y * r, p[2] - CD.z * r); DM.quaternion.copy(lab.cam.quaternion); DM.updateMatrix(); o.t.setMatrixAt(o.n[2]++, DM.matrix); }
const cy = .72, sy = .69;

/* ───────── ①·③ 자석판 ───────── */
const MS = 1.75, T1 = GP(), BW = 15.6, BD = 6, BZ = -1.5, TRZ = 3.75; lab.add(T1); { const t = rbc(19.6, .3, 11.4, .14, WOOD); t.position.set(0, -.3, .4); T1.add(sh(t)); const r = rbc(BW + .5, .2, BD + .5, .08, fl(0x7C8F88)), b = rbc(BW, .2, BD, .06, fl(0xF2F6F5)); r.position.set(0, -.12, BZ); b.position.set(0, -.08, BZ); T1.add(sh(r), sh(b)); [[-4.3, 0xDCE5EA], [4.3, 0xF3D9D5]].forEach(([x, c]) => { const p = rbc(7.6, .2, 2, .1, fl(c)); p.position.set(x, -.1, TRZ); T1.add(sh(p)); }); }
const trP = (e, i) => (e === 'H' ? [-7.35 + i * 1.22, .02 + EL.H.r * 1.4, TRZ] : [1.3 + i * 1.22, .02 + EL.O.r * 1.35, TRZ]), HALO_ = [0, 1, 2, 3, 4, 5].map(() => { const r = ring(1, .035); r.material = MM(0x2F8F6B); r.rotation.x = -Math.PI / 2; T1.add(r); return r; }), SNP = ring(.62, .05); T1.add(SNP);
/* 분자 속 원자의 자리(오른쪽, 위) — 물 104.5°, 과산화 수소는 O-O 양 끝에 H */
const at_ = (m) => (m.o === 2 ? [['O', -.31, 0, 'y'], ['O', .31, 0, 'y'], ...(m.h[0] ? [['H', -.76, .2, 'x0']] : []), ...(m.h[1] ? [['H', .76, -.2, 'x1']] : [])] : m.o === 1 ? [['O', 0, .06, 'y'], ...(m.h[0] ? [['H', -.44, -.28, 'x0']] : []), ...(m.h[1] ? [['H', .44, -.28, 'x1']] : [])] : [['H', 0, 0, 'x0']]);
const wPos = (m, q) => [m.x + q[1] * MS, .02 + EL[q[0]].r * MS + (m.o === 2 && q[2] > .1 ? .35 : 0), m.z - q[2] * MS], sz = (m) => (m.o === 2 ? 1.75 : m.o ? 1.3 : .6);
function spread(L, me) { for (let k = 0; k < 30; k++) { L.forEach((a, i) => L.forEach((b, j) => { if (i >= j) return; const dx = b.x - a.x || .01, dz = b.z - a.z || .01, d = Math.hypot(dx, dz), w = sz(a) + sz(b); if (d < w) { const q = (w - d) / d / (a === me || b === me ? 1 : 2); if (a !== me) { a.x -= dx * q; a.z -= dz * q; } if (b !== me) { b.x += dx * q; b.z += dz * q; } } })); L.forEach((m) => { const s = sz(m); m.x = clamp(m.x, -BW / 2 + s, BW / 2 - s); m.z = clamp(m.z, BZ - BD / 2 + Math.min(1, s), BZ + BD / 2 - Math.min(1, s)); }); } }

/* ───────── ② 윗접시저울 ───────── */
const T2 = GP(), ARM = 3.9, BEAM = GP(), PAN = [GP(), GP()], RP = 1.85; lab.add(T2); { const t = rbc(19.6, .3, 9.4, .14, WOOD); t.position.set(0, -.3, .6); T2.add(sh(t)); const b = rbc(5.2, .5, 2, .16, fl(0x2F6F8A)), c = mesh(new THREE.CylinderGeometry(.18, .26, 1.5, 28), steel, 0, 1.1); b.position.y = .12; T2.add(sh(b), sh(c)); const bm = rbc(ARM * 2 + .3, .2, .34, .06, steel); BEAM.add(sh(bm)); const nd = mesh(new THREE.ConeGeometry(.07, .95, 12), fl(0xC2372B), 0, -.55); nd.rotation.x = Math.PI; nd.position.z = .3; BEAM.add(nd); BEAM.position.y = 1.85; T2.add(BEAM); const sc = rbc(1.5, .5, .06, .03, fl(0xF6F7F5)); sc.position.set(0, .75, .24); T2.add(sc); for (let i = -2; i < 3; i++) { const k = rbc(.03, i ? .14 : .24, .02, .005, BLK); k.position.set(i * .26, .72, .28); T2.add(k); } PAN.forEach((g, i) => { const s = mesh(new THREE.CylinderGeometry(.08, .08, .7, 16), steel, 0, .35), p = mesh(lathe([[0, 0], [RP - .15, 0], [RP, .14], [RP - .05, .17], [RP - .2, .07], [0, .06]], 56), fl(0xD6DEE1, { metalness: .55, roughness: .35 }), 0, .7); g.add(sh(s), sh(p)); T2.add(g); }); }
const PDQ = [0, 1, 2].map((i) => { const p = mesh(new THREE.CylinderGeometry(1.05, 1.12, .16, 44), fl(0xCADBD4), 0, -.06), g = GP(); g.y = ring(1.1, .05); g.y.rotation.x = Math.PI / 2; g.add(sh(p), g.y); T2.add(g); return g; });
const pdX = (i) => (S.eq ? [(i - 1) * 2.7, 0, 3.6] : [i ? 5.4 : 2.4, 0, 3.6]), pnP = (i) => { const t = A.tl; return [(i ? 1 : -1) * ARM * Math.cos(t), 1.85 + (i ? 1 : -1) * ARM * Math.sin(t), 0]; }, inP = (k) => { if (!k) return [0, 0]; if (k < 7) { const t = (k - 1) / 6 * 6.283; return [Math.cos(t) * .63, Math.sin(t) * .63]; } const t = (k - 7) / 12 * 6.283 + .2; return [Math.cos(t) * 1.25, Math.sin(t) * 1.25]; }, inO = (k, n) => (n === 1 ? [0, 0] : [Math.cos(k / n * 6.283 + 1.57) * .62, Math.sin(k / n * 6.283 + 1.57) * .62]);

/* ───────── ④ 소금물 / 이산화 탄소 44 g ───────── */
const T4 = GP(), T5 = GP(), CUB = []; lab.add(T4); lab.add(T5); const BKR = beaker(1.7, 3), GRN = []; { const t = rbc(17, .3, 7.4, .14, WOOD); t.position.set(0, -.18, .4); T4.add(sh(t)); BKR.position.set(-2.4, 0, 0); T4.add(BKR); const l = mesh(new THREE.CylinderGeometry(1.58, 1.58, 2, 56), new THREE.MeshPhysicalMaterial({ color: 0xBFE0EE, transparent: true, opacity: .5, roughness: .1, depthWrite: false }), -2.4, 1.06); l.renderOrder = 1; T4.add(l); T4.lq = l;
  const d = mesh(lathe([[0, 0], [1.2, 0], [1.5, .5], [1.42, .5], [1.14, .1], [0, .1]], 48), fl(0xE9EEF0), 3.6); T4.add(sh(d)); const s = mesh(new THREE.SphereGeometry(1.18, 40, 20, 0, 6.3, 0, 1.4), fl(0xffffff), 3.6, -.08); s.scale.y = .72; T4.add(sh(s)); for (let i = 0; i < 70; i++) { const g = rbc(.09, .09, .09, .01, fl(0xffffff, { transparent: true })); g.visible = false; T4.add(g); GRN.push(g); } }
const SPN = GP(); { const b = mesh(new THREE.SphereGeometry(.52, 32, 16, 0, 6.3, 1.57, 1.57), steel), h = rbc(2.2, .1, .22, .04, steel), s = mesh(new THREE.SphereGeometry(.47, 28, 14, 0, 6.3, 0, 1.57), fl(0xffffff)); b.scale.y = .6; s.scale.y = .6; h.position.set(1.5, .22, 0); h.rotation.z = .2; SPN.add(sh(b), sh(h), sh(s)); SPN.y = ring(.75, .05); SPN.add(SPN.y); T4.add(SPN); }
{ const t = rbc(15, .3, 7, .14, WOOD); t.position.set(0, -.2, 0); T5.add(sh(t)); const g = rbc(.86, .86, .86, .1, WOOD).geometry; [0, 1].forEach((k) => { const m = new THREE.InstancedMesh(g, new THREE.MeshPhysicalMaterial({ color: k ? 0xDE4B3C : 0x4A5157, roughness: .4, clearcoat: .4 }), 44); m.frustumCulled = false; m.castShadow = true; CUB.push(m); T5.add(m); }); }

/* ───────── 자리 ───────── */
const slG = () => ({ x: W.W / 2, y: W.H - (tall() ? 78 : 42), w: tall() ? 430 : 520 }), slV = () => S.cc / 44, slP = (v = slV()) => ({ x: slG().x + (v - .5) * slG().w, y: slG().y }), slOn = () => S.g === 'g4' && full(S.mc);
const hP = (i = 5 - hU()) => at(...trP('H', Math.max(0, i))), oP = (i = 5 - oU()) => at(...trP('O', Math.max(0, i))), bdP = (x, z) => at(x, .5, z), moP = (i, k = 'y') => { const m = bd()[i], q = at_(m).find((v) => v[3] === k); return at(...wPos(m, q)); }, suP = (i) => { const p = pdX(i); return at(p[0], .5, p[2]); }, paP = (i) => { const p = pnP(i); return at(p[0], p[1] + 1, 0); }, spP = () => at(3.3, 1.45, .3), bkP = () => at(-2.4, 2.6, 0), topP = () => ({ x: W.W / 2, y: W.top + (tall() ? 290 : 190) });
const BT = () => { if (Q() || PC()) return []; if (S.g === 'g1' || S.g === 'g3') return bd().length ? [['n0', '판 비우기']] : []; if (S.g === 'g2') return S.eq ? (S.wn ? [['n1', '저울 비우기']] : []) : S.hn ? [['n2', '하나 덜기'], ['n3', '모두 덜기']] : []; return S.sn && !slOn() ? [['n4', '새 물로 바꾸기']] : []; };
const bP = (n) => { const L = BT(), i = Math.max(0, L.findIndex((b) => b[0] === n)); return { x: row(i, L.length || 1, 184), y: W.H - (tall() ? 54 : 34), w: 170, h: 46 }; };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), b0 = q ? (T ? 300 : 145) : p ? (T ? 260 : 200) : 0, F = (f, b, pi, tp, rr = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - rr, h: h - t - b - tp }, { snap, pitch: pi });
  if (S.g === 'g1' || S.g === 'g3') return F({ x: 0, y: 0, z: .3, w: T ? 18.4 : 19, h: T ? 11 : 8.8 }, b0 || (T ? 100 : 66), T ? .95 : .85, T ? (S.g === 'g3' ? 262 : 236) : 40, T ? 0 : 270);
  if (S.g === 'g2') return F({ x: 0, y: 1.5, z: .8, w: T ? 13.6 : 16, h: T ? 9 : 7.6 }, b0 || (T ? 110 : 66), .42, T ? 258 : 50, T ? 0 : 280);
  F(slOn() ? { x: 0, y: .4, z: .2, w: 14, h: T ? 9 : 6.2 } : { x: .4, y: 1.5, z: .2, w: T ? 13 : 15, h: T ? 9 : 6.6 }, slOn() ? (T ? 150 : 110) : b0 || (T ? 110 : 66), slOn() ? .75 : .38, T ? (slOn() ? 220 : 292) : 60, T ? 0 : 280);
}
W.onSize = () => { lab.y0 = 0; lab.yaw = 0; frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), tbB = () => ({ x: tbP().x, y: tbP().y + 70 });
const buH = (W_) => { const L = bd(), i = L.findIndex((m) => (W_ ? m.o === 1 && !isW(m) : m.o === 2 && !isP(m))), j = L.findIndex((m) => m.o === 1 && !isW(m)); if (oU() >= 6 && i < 0 && j < 0) return btH('n0', '원자를 모두 썼어요. 판을 비우고 다시 만들어요'); if (hU() >= 6 && (i >= 0 || j >= 0 || oU() < 6)) { const l = L.findIndex((m) => !m.o), k = i >= 0 ? i : j; return l >= 0 && i >= 0 ? H(() => moP(l, 'x0'), () => moP(i), '판 위의 수소 원자를 산소 원자에 붙여요') : k < 0 && l >= 0 ? H(() => oP(), () => moP(l, 'x0'), '산소 원자를 수소 원자 옆에 놓아요') : btH('n0', '수소 원자를 모두 썼어요. 판을 비우고 다시 만들어요'); } if (i >= 0) return H(() => hP(), () => moP(i), '수소 원자를 끌어 산소 원자에 붙여요'); if (!W_ && j >= 0) return H(() => oP(), () => moP(j), '산소 원자를 산소 원자에 맞닿게 놓아요'); return H(() => oP(), () => bdP(L.length % 3 * 3.6 - 3.6, BZ - .6), '산소 원자를 끌어 판에 붙여요'); };
const MISSIONS = [
  { id: 'water1', tab: 'g1', label: '물1개', text: '산소 원자에 수소 원자를 끌어 붙여, 물 분자 모형을 만들어 보세요', ok: () => S.mx > 0, hint: () => buH(1) },
  { id: 'water3', tab: 'g1', label: '물3개', text: '물 분자 모형을 3개까지 만들고, 표에서 원자의 수를 견주어 보세요', ok: () => S.mx > 2, hint: () => buH(1) },
  { id: 'rt', tab: 'g1', label: '원자수비', text: '물 분자를 이루는 원자 수의 비(수소 : 산소)는 어떠한가요?', ok: () => S.rt === 2, hint: () => look(tbB, '표의 원자 수를 가장 간단한 비로 나타내 봐요') },
  { id: 'eq', tab: 'g2', label: '원자질량', text: '산소 원자 1개와 질량이 같아지려면 수소 원자가 몇 개 필요할까요? 접시에 올려 보세요', ok: () => !!S.eq, hint: () => (S.hn > 16 ? btH('n2', '수소가 더 무거워요. 덜어 내요') : H(() => suP(0), () => paP(1), '수소 원자를 오른쪽 접시에 올려요')) },
  { id: 'mass', tab: 'g2', label: '물의질량', text: '물 분자를 저울에 끌어 산소와 수소로 나누어 달아 보세요. 3개까지 올려 보세요', ok: () => S.wx > 2, hint: () => H(() => suP(S.wn), () => paP(1), '물 분자를 저울로 끌어요') },
  { id: 'rm', tab: 'g2', label: '물질량비', text: '물을 이루는 수소와 산소의 질량비는 얼마인가요?', ok: () => S.rm === 2, hint: () => look(tbB, '표의 질량을 가장 간단한 비로 나타내 봐요') },
  { id: 'wy', tab: 'g2', label: '까닭', text: '물의 양이 달라도 수소와 산소의 질량비가 일정한 까닭을 완성해 보세요', ok: () => full(S.wy), hint: () => look(tbB, '표와 저울에서 알게 된 것을 떠올려 봐요') },
  { id: 'perox2', tab: 'g3', label: '과산화', text: '과산화 수소(H₂O₂) 분자 모형을 2개 만들어 보세요', ok: () => S.px > 1, hint: () => buH(0) },
  { id: 'pm', tab: 'g3', label: '과산화비', text: '과산화 수소를 이루는 수소와 산소의 질량비는 얼마일까요?', ok: () => S.pm === 1, hint: () => look(tbB, '원자의 수와 원자 하나의 질량으로 구해요') },
  { id: 'df', tab: 'g3', label: '다른까닭', text: '물과 과산화 수소는 왜 수소와 산소의 질량비가 다를까요?', ok: () => S.df === 2, hint: () => look(tbB, '표에서 두 물질을 견주어 봐요') },
  { id: 'salt', tab: 'g4', label: '소금물', text: '물 100 g에 소금을 끌어 넣어 보세요. 세 번 넣으면 질량비가 어떻게 달라지나요?', ok: () => S.sl > 2, hint: () => H(spP, bkP, '소금을 비커로 끌어요') },
  { id: 'mc', tab: 'g4', label: '혼합물', text: '혼합물인 소금물과 화합물인 물은 무엇이 다른가요? 카드를 놓아 보세요', ok: () => full(S.mc), hint: () => look(tbB, '표의 질량비를 견주어 봐요') },
  { id: 'co', tab: 'g4', label: '이산화탄소', text: '이산화 탄소를 이루는 탄소와 산소의 질량비는 3 : 8이에요. 이산화 탄소 44 g을 탄소와 산소로 나누어 보세요', ok: () => !!S.co, hint: () => look(() => slP(), '좌우로 끌며 질량비를 3 : 8로 맞춰요') },
];
const GROUPS = [{ id: 'g1', tab: '1 물 분자', name: '물 분자를 이루는 원자의 수' }, { id: 'g2', tab: '2 질량비', name: '물을 이루는 원소의 질량비' }, { id: 'g3', tab: '3 과산화 수소', name: '물과 과산화 수소 비교하기' }, { id: 'g4', tab: '4 혼합물과 화합물', name: '혼합물과 화합물의 성분비' }];
const shell = new StageShell({
  unit: '15-3-1-2-01', title: '일정 성분비 법칙', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ maxWater: S.mx, maxH2o2: S.px, hAtoms: S.hn, salt: S.sl }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => { kit.end_(true); };
function push() {
  if (!shell.locked) window.SimBridge.setState({ tab: String(G.indexOf(S.g) + 1), waterCount: nW(), maxWaterCount: S.mx, h2o2Count: nP(), maxH2o2Count: S.px, hPlaced: hU(), oPlaced: oU(), panH: S.hn, balanced: !!S.eq, waterOnScale: S.wn, saltG: S.sn * 5, carbonG: S.cc, oxygenG: 44 - S.cc });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); A = fr(); lab.y0 = 0; lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['물 분자의 수가 달라져도 수소 원자와 산소 원자의 수의 비는 늘 <b>2 : 1</b>이에요. 질량비는 어떨까요?', 'g2'], g2: ['화합물을 이루는 성분 원소 사이에 늘 일정한 질량비가 있는 것을 <b>일정 성분비 법칙</b>이라고 해요', 'g3'], g3: ['같은 원소로 이루어져도 <b>원자 수의 비</b>가 다르면 다른 물질이고, 질량비도 달라요', 'g4'], g4: ['일정 성분비 법칙은 <b>화합물</b>에서 성립하고, 섞는 양이 달라지는 <b>혼합물</b>에서는 성립하지 않아요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function made() {
  spread(bd()); const n = nW(), p = nP(); if (S.g === 'g1') { if (n > S.mx) { S.mx = n; sound.chime(); } if (S.w.some(isP)) hi(topP(), '과산화 수소가 되었어요. 물과는 달라요. 원자를 판 밖으로 끌면 뺄 수 있어요', 4200); } else { if (p > S.px) { S.px = p; sound.chime(); } if (S.p.some(isW)) hi(topP(), '물 분자가 되었어요. 판 밖으로 끌어 빼고 다시 만들어요', 4200); }
}
/* 원자 e를 판의 (x, z)에 놓기: 산소 원자 가까이면 붙음 */
const nearO = (x, z, r, ex) => bd().map((m, i) => ({ i, d: m.o && i !== ex ? Math.min(...at_(m).filter((q) => q[0] === 'O').map((q) => { const p = wPos(m, q); return Math.hypot(p[0] - x, p[2] - z); })) : 99 })).filter((v) => v.d < r).sort((p, q) => p.d - q.d)[0], canH = (m, x) => (m.o === 1 ? (m.h[0] ? (m.h[1] ? -1 : 1) : 0) : (x < m.x ? [0, 1] : [1, 0]).find((k) => !m.h[k]) ?? -1);
const inB = (x, z) => Math.abs(x) < BW / 2 + .3 && Math.abs(z - BZ) < BD / 2 + .3;
function layH(x, z) { const L = bd(), n = nearO(x, z, 1.75); if (n) { const m = L[n.i], k = canH(m, x); if (k < 0) { wrong(); hi(at(x, 1, z), '이 산소 원자에는 더 붙지 않아요. 다른 자리에 놓아요', 2600); L.push({ o: 0, h: [1, 0], x: m.x + sz(m) + .6, z }); } else { m.h[k] = 1; sound.tock(); } } else { L.push({ o: 0, h: [1, 0], x, z }); sound.tap(); } made(); }
function layO(x, z) { const L = bd(), n = nearO(x, z, 1.6); if (n && L[n.i].o === 1 && !L[n.i].h[1]) { const m = L[n.i]; m.o = 2; m.x = (m.x + x) / 2; sound.tock(); } else { const m = { o: 1, h: [0, 0], x, z }; L.push(m); L.filter((q) => !q.o && Math.hypot(q.x - x, q.z - z) < 1.4).slice(0, 2).forEach((q) => { L.splice(L.indexOf(q), 1); m.h[m.h[0] ? 1 : 0] = 1; }); sound.tock(); } made(); }
function addH(n) { if (S.hn + n > 19) { hi(paP(1), S.hn < 16 ? '5개를 더 올리면 산소보다 무거워져요. 1개씩 올려 봐요' : '접시가 가득 찼어요. 조금 덜어 내요', 2400); return; } S.hn += n; sound.tock(); live = 1; if (S.hn === 16) { S.eq = 1; sound.chime(); } else if (S.hn > 16) hi(at(ARM, 3.6, 0), '수소 쪽이 더 무거워졌어요', 2600); }
function addW() { if (S.wn > 2) return; S.wn++; S.wx = Math.max(S.wx, S.wn); live = 1.2; if (S.wn === 3) sound.chime(); else sound.ding(); }
function salt() { if (S.sn > 5) { hi(bkP(), '여기까지만 넣어요. 새 물로 바꿀 수 있어요', 2600); return; } S.sn++; S.sl = Math.max(S.sl, S.sn); A.sa.push(0); sound.whoosh(); live = 2; if (S.sl === 3) sound.chime(); }
function bt(n) { const i = +n[1]; if (!i) { bd().length = 0; } else if (i === 1) S.wn = 0; else if (i === 2) { S.hn--; if (S.hn === 16) { S.eq = 1; sound.chime(); } } else if (i === 3) S.hn = 0; else S.sn = 0; sound.tock(); live = 1; }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  const b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b;
  if (S.g === 'g1' || S.g === 'g3') { const l = []; bd().forEach((m, i) => at_(m).forEach((q) => { const p = at(...wPos(m, q)); if (q[3] === 'y') l.push(nr('y' + i, p, .75)); else l.push(nr(q[3][0] + i + q[3][1], p, .5)); })); for (let i = 0; i < 6 - hU(); i++) l.push(nr('h' + i, hP(i), .5)); for (let i = 0; i < 6 - oU(); i++) l.push(nr('o' + i, oP(i), .6)); return best(l); }
  if (S.g === 'g2') return best(S.eq ? [0, 1, 2].filter((i) => i >= S.wn).map((i) => nr('w' + i, suP(i), 1.1)) : [nr('t0', suP(0), 1.1), nr('t1', suP(1), 1.1)]);
  if (slOn()) { const k = slP(); return Math.hypot(x - k.x, y - k.y) < 34 ? { n: 's0', x: k.x, y: k.y } : null; } return nr('q0', spP(), 1.3, .9);
}
function grab() { live = .3; }
function move(d) { live = .3; if (d.n === 's0') { const g = slG(); S.cc = clamp(Math.round(clamp((d.x - g.x) / g.w + .5, 0, 1) * 44), 1, 43); if (S.cc !== A.tk) { A.tk = S.cc; sound.tap(); } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1]; live = .8; if (cancel) { talk(); return; } const p = pk(d.x, d.y, .5);
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n[0] === 'h' || n[0] === 'o') { if (inB(...p) && !still) (n[0] === 'h' ? layH : layO)(...p); else if (still) hi({ x: d.x, y: d.y - 70 }, '흰 판으로 끌어 붙여요', 1800); }
  else if (n[0] === 'x') { if (!still) { const L = bd(), m = L[i]; if (m.o) m.h[+n[2]] = 0; else L.splice(i, 1); if (m.o === 1 && m.h[1]) m.h = [1, 0]; if (inB(...p)) layH(...p); else sound.tap(); } }
  else if (n[0] === 'y') { if (!still) { const L = bd(), m = L[i]; if (!inB(...p)) { L.splice(i, 1); sound.tap(); } else { const q = nearO(p[0], p[1], 1.6, i), o = q && L[q.i]; if (o && m.o === 1 && o.o === 1 && !m.h[1] && !o.h[1]) { o.o = 2; o.h = [o.h[0], m.h[0]]; L.splice(i, 1); sound.tock(); } else { m.x = p[0]; m.z = p[1]; sound.tap(); } made(); } } }
  else if (n[0] === 't') { const q = paP(1); if (Math.abs(d.x - q.x) < Math.max(90, lab.u * 2.3) && Math.abs(d.y - q.y) < Math.max(90, lab.u * 1.9)) addH(i ? 5 : 1); else { const l = paP(0); hi({ x: d.x, y: d.y - 80 }, Math.abs(d.x - l.x) < lab.u * 2 && d.y < l.y + lab.u ? '수소 원자는 오른쪽 접시에 올려요' : '오른쪽 접시까지 끌어요', 2000); } }
  else if (n[0] === 'w') { if (d.y < at(0, 0, 2).y && !still) addW(); else hi({ x: d.x, y: d.y - 80 }, '저울까지 끌어 올려요', 2000); }
  else if (n[0] === 'q') { const q = bkP(); if (Math.abs(d.x - q.x) < lab.u * 2.2 && Math.abs(d.y - q.y) < lab.u * 2.6) salt(); else hi({ x: d.x, y: d.y - 80 }, '비커 위까지 끌어요', 2000); }
  else if (n === 's0') { if (S.cc === 12 && !S.co) { S.co = 1; sound.chime(); } else if (S.cc !== 12) hi({ x: slP().x, y: slG().y - 90 }, S.cc * 8 > (44 - S.cc) * 3 ? '3 : 8이 되려면 탄소를 줄여야 해요' : '3 : 8이 되려면 탄소를 늘려야 해요', 2600); }
  talk(); push();
}
function key() {
  const P = PC(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1' || S.g === 'g3') { const L = bd(), w = S.g === 'g1', m = L.find((v) => (w ? v.o === 1 && !isW(v) : v.o === 2 && !isP(v))), s = !w && L.find((v) => v.o === 1); if (m && hU() < 6) { m.h[canH(m, m.x)] = 1; sound.tock(); made(); } else if (s && oU() < 6) { s.o = 2; sound.tock(); made(); } else if (oU() < 6 && !m) { L.push({ o: 1, h: [0, 0], x: L.length % 3 * 3.6 - 3.6, z: BZ - .6 }); sound.tock(); made(); } else bt('n0'); }
  else if (S.g === 'g2') { if (!S.eq) { if (S.hn > 16) bt('n2'); else addH(S.hn < 11 ? 5 : 1); } else if (S.wn < 3) addW(); else bt('n1'); }
  else if (!slOn()) salt(); else { S.cc = S.cc === 12 ? 22 : 12; if (S.cc === 12) S.co = 1; sound.tock(); }
  live = .8; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const tbP = () => (tall() ? { x: W.W / 2, y: W.top + 140 } : { x: W.W - 152, y: W.top + 150 }), HL = 'background:#E4F1EA', nt = (t) => `<div style="font-size:14px;color:#54655D;padding-top:5px;text-align:center">${t}</div>`;
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; }, slid = (V_, a, b, col) => { if (!slOn()) return; const g = slG(), k = slP(); under(V_, (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = col ? (() => { const q = c.createLinearGradient(g.x - g.w / 2, 0, g.x + g.w / 2, 0); q.addColorStop(0, '#FFF2C8'); q.addColorStop(.25, '#E08A4A'); q.addColorStop(1, '#4C6FD0'); return q; })() : '#51648F'; c.beginPath(); c.moveTo(g.x - g.w / 2, g.y); c.lineTo(g.x + g.w / 2, g.y); c.stroke(); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(k.x, k.y, 17, 0, 7); c.fill(); c.stroke(); }); nm('sa', { x: g.x - g.w / 2 - 60, y: g.y }, a, -15); nm('sb', { x: g.x + g.w / 2 + 60, y: g.y }, b, -15); };
const damp3 = (k, p, dt) => { const q = A.pos[k] ||= [...p]; let m = 0; for (let i = 0; i < 3; i++) { const v = damp(q[i], p[i], 14, dt); m += Math.abs(v - q[i]); q[i] = v; } if (m > .003) live = Math.max(live, .1); return q; };
function s1(V_, d, dt) {
  const T = tall(), L = bd(), fre = !Q() && !shell.locked, g = d ? pk(d.x, d.y, .9) : null; a0(); SNP.visible = false;
  const nh = 6 - hU(), no = 6 - oU(); for (let i = 0; i < nh; i++) if (!d || d.n !== 'h' + i) atom('H', trP('H', i), 1.4); for (let i = 0; i < no; i++) if (!d || d.n !== 'o' + i) atom('O', trP('O', i), 1.35);
  HALO_.forEach((r) => { r.visible = false; }); let hk = 0; L.forEach((m, i) => { const mv = d && d.n[0] === 'y' && +d.n[1] === i ? { ...m, x: g[0], z: g[1] } : m; at_(m).forEach((q) => { const dr = d && d.n === q[3][0] + i + q[3][1]; if (dr) return; const p = wPos(mv, q); atom(q[0], mv === m ? p : [p[0], p[1] + .4, p[2]], MS); }); const ok = S.g === 'g1' ? isW(m) : isP(m); if (ok && mv === m && hk < 6) { const r = HALO_[hk++]; r.visible = true; r.position.set(m.x, .06, m.z + (m.o === 1 ? -.05 : -.5)); r.scale.set(m.o === 2 ? 2 : 1.5, m.o === 2 ? 1.3 : 1.45, 1); if (!Q()) nm('m' + i, at(m.x, 0, m.z + (m.o === 2 ? 1.75 : 1.5)), S.g === 'g1' ? '물 분자' : '과산화 수소 분자', 0); } });
  if (d && 'hox'.includes(d.n[0])) { const e = d.n[0] === 'o' ? 'O' : 'H'; atom(e, [g[0], .9, g[1]], MS); const n = nearO(g[0], g[1], e === 'O' ? 1.6 : 1.75); if (n && (e === 'H' ? canH(L[n.i], g[0]) >= 0 : L[n.i].o === 1 && !L[n.i].h[1])) { const p = wPos(L[n.i], at_(L[n.i])[0]); SNP.visible = true; SNP.position.set(p[0], p[1], p[2]); SNP.scale.setScalar(1.35); face(SNP); } } a1();
  nm('th', at(-4.3, 0, TRZ + 1.1), `수소 원자 <b>${nh}개</b>`, 6); nm('to', at(4.3, 0, TRZ + 1.1), `산소 원자 <b>${no}개</b>`, 6);
  if (S.g === 'g1') tag('tb', tbP(), 'name', tb(thd(['물 분자', '수소 원자', '산소 원자']) + [1, 2, 3].map((v) => `<tr style="${nW() === v ? HL : ''}">${td(v + '개', 'color:#54655D')}${td(S.mx >= v ? B_(v * 2 + '개') : '')}${td(S.mx >= v ? B_(v + '개') : '')}</tr>`).join(''), 16));
  else tag('tb', tbP(), 'name', tb(thd(['분자 1개', '물', '과산화 수소']) + `<tr>${td('수소 원자', 'color:#54655D')}${td(B_('2개'))}${td(S.px ? B_('2개') : '')}</tr><tr>${td('산소 원자', 'color:#54655D')}${td(B_('1개'))}${td(S.px ? B_('2개') : '')}</tr><tr>${td('질량비<br><small>수소 : 산소</small>', 'color:#54655D')}${td(B_('1 : 8'))}${td(S.pm === 1 ? B_('1 : 16') : '')}</tr>`, 15) + nt('원자 하나의 질량은 수소를 1로 볼 때 산소 16')); btns(V_);
}
function s2(V_, d, dt) {
  const T = tall(), t = clamp((S.eq ? S.wn * 14 : 16 - S.hn) * .02, -.16, .16); const v = damp(A.tl, t, 5, dt); if (Math.abs(v - A.tl) > .0002) live = Math.max(live, .1); A.tl = v; BEAM.rotation.z = v;
  PAN.forEach((g, i) => { const p = pnP(i); g.position.set(p[0], p[1], 0); }); a0(); const y0 = (i) => pnP(i)[1] + .78, X = (i, q, e, s = 1) => [pnP(i)[0] + q[0], y0(i) + EL[e].r * s, q[1]];
  const fly = (k, p) => damp3(k, p, dt); if (!S.eq || !S.wn) { atom('O', X(0, [0, 0], 'O', 1.25), 1.25); for (let i = 0; i < (S.eq ? 16 : S.hn); i++) atom('H', X(1, inP(i), 'H', 1), 1); A.pos = {}; }
  else for (let w = 0; w < S.wn; w++) { const s = pdX(w), P0 = [s[0], 2.2, 2]; ['O', 'H', 'H'].forEach((e, j) => { const q = e === 'O' ? inO(w, 3) : inP(w * 2 + j - 1), k = w + '_' + j; A.pos[k] ||= [P0[0] + (j - 1) * .4, P0[1], P0[2]]; atom(e, fly(k, X(j ? 1 : 0, q, e, e === 'O' ? 1.25 : 1)), e === 'O' ? 1.25 : 1); }); }
  Object.keys(A.pos).forEach((k) => { if (+k[0] >= S.wn) delete A.pos[k]; });
  const wat = (x, y, z, s = 1.25) => [['O', 0, .06], ['H', -.44, -.28], ['H', .44, -.28]].forEach(([e, a, b]) => atom(e, [x + a * s, y + (b + .6) * s, z + (e === 'H' ? .1 : 0)], s)), fre = !Q() && !PC() && !shell.locked; PDQ.forEach((g, i) => { const p = pdX(i), on = S.eq ? true : i < 2; g.visible = on && !PC(); if (!g.visible) return; g.position.set(p[0], -.07, p[2]); g.y.visible = fre && (!d || +d.n[1] === i) && (S.eq ? i >= S.wn : true); if (S.eq) { if (i >= S.wn && !(d && d.n === 'w' + i)) wat(p[0], .02, p[2]); } else for (let k = 0; k < (i ? 5 : 1); k++) { const q = i ? [Math.cos(k * 1.257) * .55, Math.sin(k * 1.257) * .55] : [0, 0]; atom('H', [p[0] + q[0], .32, p[2] + q[1]], 1); } });
  if (d) { const r = lab.pick(d.x, d.y, 1.8); if (d.n[0] === 'w') wat(r.x, r.y - .5, 1.8); else if (d.n[0] === 't') for (let k = 0; k < (d.n[1] === '1' ? 5 : 1); k++) { const q = d.n[1] === '1' ? [Math.cos(k * 1.257) * .55, Math.sin(k * 1.257) * .4] : [0, 0]; atom('H', [r.x + q[0], r.y + q[1], 1.8], 1); } } a1();
  if (!S.eq && PDQ[0].visible) { nm('s0', at(pdX(0)[0], 0, pdX(0)[2] + 1), '수소 원자 1개', 4); nm('s1', at(pdX(1)[0], 0, pdX(1)[2] + 1), '수소 원자 5개', 4); } else if (S.eq && S.wn < 3 && PDQ[0].visible) nm('s2', at(0, 0, 4.6), '물 분자', 4);
  nm('pl', at(pnP(0)[0], pnP(0)[1] - .2, .9), `산소 원자 <b>${S.eq && S.wn ? S.wn : 1}개</b>`, 6); nm('pr', at(pnP(1)[0], pnP(1)[1] - .2, .9), `수소 원자 <b>${S.eq ? (S.wn ? S.wn * 2 : 16) : S.hn}개</b>`, 6);
  if (S.eq) tag('tb', tbP(), 'name', tb(thd(['물 분자', '수소의 질량', '산소의 질량']) + [1, 2, 3].map((v) => `<tr style="${S.wn === v ? HL : ''}">${td(v + '개', 'color:#54655D')}${td(S.wx >= v ? B_(v * 2) : '')}${td(S.wx >= v ? B_(v * 16) : '')}</tr>`).join(''), 15) + nt('원자 하나의 질량은 수소를 1로 볼 때 산소 16')); else tag('tb', tbP(), 'name', `<span style="font-size:16px">${S.hn ? (S.hn < 16 ? '아직 산소 쪽이 더 무거워요' : '수소 쪽이 더 무거워요') : '산소 원자 1개가 올려져 있어요'}</span>`); btns(V_);
}
function s4(V_, d, dt) {
  const T = tall(), co = slOn(); T4.visible = !co; T5.visible = co;
  if (co) { const n = S.cc; CUB.forEach((m, k) => { let j = 0; for (let i = 0; i < 44; i++) if ((i < n ? 0 : 1) === k) { const x = Math.floor(i / 4), z = i % 4; DM.position.set((x - 5) * .92 + (k ? .28 : -.28), .4, (z - 1.5) * .92); DM.quaternion.identity(); DM.scale.setScalar(1); DM.updateMatrix(); m.setMatrixAt(j++, DM.matrix); } m.count = j; m.instanceMatrix.needsUpdate = true; }); slid(V_, '탄소 적게', '탄소 많이'); const g = (p, q) => (q ? g(q, p % q) : p), k = g(n, 44 - n); nm('lc', at(-3.2, 0, 2.6), `탄소 <b>${n} g</b>`, 4); nm('lo', at(3.2, 0, 2.6), `산소 <b>${44 - n} g</b>`, 4); tag('tb', tbP(), 'name', `<div style="font-size:16px;text-align:center;line-height:1.7">이산화 탄소 <b>44 g</b><br>탄소 : 산소 = <b style="font-size:20px;color:${n === 12 && S.co ? '#1F7A56' : '#26332D'}">${n / k} : ${(44 - n) / k}</b></div>` + nt('블록 하나는 1 g이에요')); return; }
  const fre = !PC() && !shell.locked, r = d && d.n === 'q0' ? lab.pick(d.x, d.y, .6) : null; SPN.position.set(r ? r.x : 3.3, r ? r.y : 1.45, r ? .6 : .3); SPN.visible = !PC(); SPN.y.visible = fre && !d; if (SPN.y.visible) face(SPN.y);
  A.sa = A.sa.map((t) => t + dt / 1.8).filter((t) => t < 1); if (A.sa.length) live = Math.max(live, .1); GRN.forEach((m, i) => { const t0 = A.sa[A.sa.length - 1]; m.visible = t0 !== undefined && t0 < 1; if (!m.visible) return; const q = clamp(t0 * 1.6 - (i % 10) * .05, 0, 1), an = i * 2.4, R = .25 + (i % 7) / 7 * .9 * q; m.position.set(-2.4 + Math.cos(an) * R, 3.4 - q * 3.1, Math.sin(an) * R); m.scale.setScalar(Math.max(.02, 1 - t0)); }); T4.lq.scale.y = 1 + S.sn * .02; T4.lq.position.y = .06 + T4.lq.scale.y;
  nm('bk', at(-2.4, 0, 1.8), S.sn ? `소금물 <small>물 100 g + 소금 ${S.sn * 5} g</small>` : '물 <small>100 g</small>', 8); if (!PC()) nm('sl', at(3.6, 0, 1.6), '소금 <small>한 숟가락 5 g</small>', 8);
  const g = (p, q) => (q ? g(q, p % q) : p), rr = (n) => { const k = g(100, n * 5); return `${100 / k} : ${n * 5 / k}`; }; tag('tb', tbP(), 'name', tb(thd(['소금물', '물 : 소금']) + [1, 2, 3].map((v) => `<tr style="${S.sn === v ? HL : ''}">${td(`물 100 g + 소금 ${v * 5} g`, 'color:#54655D')}${td(S.sl >= v ? B_(rr(v)) : '', 'min-width:62px')}</tr>`).join('') + `<tr>${td('', 'padding:3px')}</tr>` + thd(['물', '수소 : 산소']) + `<tr>${td('물 9 g', 'color:#54655D')}${td(B_('1 : 8'))}</tr><tr>${td('물 18 g', 'color:#54655D')}${td(B_('1 : 8'))}</tr>`, T ? 14 : 14)); btns(V_);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt;
  const md = S.g + (Q() || '') + PCk() + slOn(); if (md !== mdk) { mdk = md; live = 1; }
  frame(); T1.visible = S.g === 'g1' || S.g === 'g3'; T2.visible = S.g === 'g2'; T4.visible = T5.visible = false; a0(); a1(); ({ g1: s1, g2: s2, g3: s1, g4: s4 })[S.g](V_, d, dt * TS);
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
lab.cam.far = 260; lab.cam.updateProjectionMatrix();
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, hP, oP, bdP, moP, suP, paP, spP, bkP, slP, bP } };   // 자동 점검용
