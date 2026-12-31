// 마그네슘을 태워 질량비 찾기 — ① 토스트 ② 마그네슘 태우기 ③ 산소의 질량 그래프 ④ 여러 화합물 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
/* 리본의 질량(g). 다 타면 산화 마그네슘 = 마그네슘 × 5/3 */
const MG = [.3, .6, .9, 1.2], f2 = (v) => v.toFixed(2), f1 = (v) => v.toFixed(1), TB = (i) => 4 + 4 * MG[i], fB = (t, i) => { const s = clamp(t / TB(i), 0, 1); return s * s * (3 - 2 * s); };
/* ④ 화합물: 이름, 성분 [이름, 비, 색], 처음 질량, 최소, 최대, 간격 */
const CP = [{ n: '물', e: [['수소', 1, 0xDCE3E8], ['산소', 8, 0xDE4B3C]], m: 9, a: 4.5, b: 18, s: .9 }, { n: '산화 구리(Ⅱ)', e: [['구리', 4, 0xD0803F], ['산소', 1, 0xDE4B3C]], m: 5, a: 2.5, b: 8, s: .5 }, { n: '산화 마그네슘', e: [['마그네슘', 3, 0xA9B4BC], ['산소', 2, 0xDE4B3C]], m: 2, a: 1, b: 5, s: .5 }];
const QZ = {
  tq: { t: ['토스트 수에 따라 다르다', '늘 1 : 1이다', '늘 2 : 1이다'], a: 2, w: ['토스트 1개, 2개, 3개에 든 식빵과 달걀의 수를 견주어 봐요', '토스트 1개에 식빵이 몇 조각 들어갔나요?', ''] },
  gain: { t: ['공기 중의 산소와 결합해서', '불꽃의 열이 들어가서', '마그네슘이 부풀어서'], a: 0, w: ['', '열은 저울로 잴 수 있는 물질이 아니에요', '크기가 달라져도 물질이 들어오지 않으면 질량은 그대로예요'] },
  ox: { t: ['0.60 g', '0.40 g', '1.60 g'], a: 1, w: ['그것은 태우기 전 마그네슘의 질량이에요', '', '결합한 산소만큼 질량이 늘어났어요'] },
  lq: { t: ['가로축과 나란한 직선', '점점 완만해지는 곡선', '원점을 지나는 직선'], a: 2, w: ['마그네슘이 많을수록 산소의 질량은 어떻게 되나요?', '막대의 높이가 일정하게 커지는지 봐요', ''] },
  rt: { t: ['3 : 5', '1 : 1', '3 : 2'], a: 2, w: ['3 : 5는 마그네슘과 산화 마그네슘의 질량비예요', '마그네슘 0.3 g과 결합한 산소는 몇 g인가요?', ''] },
  cu: { t: ['8.0 g', '4.0 g', '2.0 g'], a: 0, w: ['', '산화 구리(Ⅱ) 5.0 g일 때의 구리의 질량이에요', '구리와 산소 가운데 어느 쪽이 더 많은가요?'] },
};
const fresh = () => ({ g: 'g1', nb: 0, ne: 0, pb: 0, pe: 0, tt: 0, tx: 0, tq: -1, rb: -1, ht: 0, at: 0, on: 0, wv: 0, wd: 1, pts: [], lit: 0, rec: [0, 0, 0, 0], h0: 0, lq: -1, gain: -1, mo: 0, ox: -1, ob: [0, 0, 0, 0], ln: 0, gv: 0, rt: -1, c: 0, cm: [9, 5, 2], vw: [1, 0, 0], mv: 0, cu: -1, pq: [0, 0] });
/* nb·ne: 쓴 식빵·달걀, pb·pe: 접시 위, tt·tx: 토스트 수·최댓값 / rb: 도가니 속 리본, ht: 가열 시간, at: 0 저울 1 삼발이, on: 불, wv: 저울 값, wd: 잰 상태인가, pts: 잰 기록, rec: 다 탄 리본, mo: 더 가열해 봄 / ob: 산소 막대(0.1 g), ln: 선, gv: 산화 마그네슘 그래프 / c·cm: 화합물과 질량 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, bx: null, hb: 0, tk: -1, gm: 0, md: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), cnt = (a) => a.filter(Boolean).length;
const mV = () => (S.rb < 0 ? 0 : MG[S.rb] * (1 + fB(S.ht, S.rb) * 2 / 3)), dn = () => S.rb >= 0 && S.ht >= TB(S.rb), oOK = (i) => S.ob[i] === (i + 1) * 2, aOK = () => [0, 1, 2, 3].every(oOK);
const PCS = { pq: { N: ['화합물의 양이 많아지면 성분 원소의 질량은', '성분 원소의 질량비는'], C: ['일정하다', '커진다', '작아진다'], a: [1, 0], w: ['질량을 바꿀 때 두 원소의 질량이 어떻게 되었나요?', '질량을 바꿀 때 조각이 차지하는 크기의 비가 어떻게 되었나요?'] } };
const PCk = () => (S.g === 'g4' && S.cu === 0 && !full(S.pq) ? 'pq' : ''), PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => { const k = PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => { if (kit.d && kit.d.n[0] !== 'c') return null; const k = S.g === 'g1' ? (S.tx > 2 && S.tq !== 2 ? 'tq' : '') : S.g === 'g2' ? (cnt(S.rec) && S.gain !== 0 ? 'gain' : '') : S.g === 'g3' ? (S.ox !== 1 ? 'ox' : S.ln && S.lq !== 2 ? 'lq' : S.ln && S.rt !== 2 ? 'rt' : '') : S.g === 'g4' ? (full(S.vw) && S.mv && S.cu !== 0 ? 'cu' : '') : ''; return k ? [k, k] : null; }, done = { g1: () => S.tq === 2, g2: () => !!S.mo && full(S.rec), g3: () => S.rt === 2, g4: () => full(S.pq) };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 260 : 290), y: W.H - (tall() ? 172 : 122), w: 230, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? 236 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - 26, h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));

/* ───────── ① 토스트 ───────── */
const T1 = GP(), BRD = [], EGG = [], TST = []; lab.add(T1); { const t = rbc(19, .3, 9.6, .14, WOOD); t.position.set(0, -.2, .4); T1.add(sh(t)); const p = mesh(lathe([[0, 0], [1.6, 0], [2.4, .2], [2.36, .26], [1.6, .1], [0, .1]], 64), fl(0xF6F8F7)); p.position.set(0, .1, .4); T1.add(sh(p)); const b = rbc(8.6, .16, 2.3, .1, fl(0xCFE0D8)); b.position.set(0, .04, -2.9); T1.add(sh(b)); }
const bread = () => { const g = GP(), s = new THREE.Shape(), w = .82; s.moveTo(-w, -.8); s.lineTo(w, -.8); s.quadraticCurveTo(w + .06, -.8, w + .06, -.7); s.lineTo(w, .35); s.bezierCurveTo(w + .35, .55, w + .1, .98, w - .3, .95); s.lineTo(-w + .3, .95); s.bezierCurveTo(-w - .1, .98, -w - .35, .55, -w, .35); s.lineTo(-w - .06, -.7); s.quadraticCurveTo(-w - .06, -.8, -w, -.8); const m = (d, k, c, y) => { const q = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), fl(c, { roughness: .85 })); q.rotation.x = -Math.PI / 2; q.scale.set(k, k, 1); q.position.y = y; return sh(q); }; g.add(m(.2, 1, 0xB9763A, .03), m(.22, .9, 0xF6E2BB, .04)); return g; };
const egg = () => { const g = GP(), w = mesh(new THREE.SphereGeometry(.72, 36, 14, 0, 6.3, 0, 1.57), fl(0xffffff, { roughness: .35 })), y = mesh(new THREE.SphereGeometry(.3, 28, 14, 0, 6.3, 0, 1.57), fl(0xF39A2B, { roughness: .25 }), 0, .08); w.scale.set(1.08, .16, .92); y.scale.y = .7; g.add(sh(w), sh(y)); return g; };
for (let i = 0; i < 6; i++) { const b = bread(); b.y = ring(1.15, .045); b.y.rotation.x = Math.PI / 2; b.add(b.y); BRD.push(b); T1.add(b); } for (let i = 0; i < 4; i++) { const e = egg(); e.y = ring(.95, .045); e.y.rotation.x = Math.PI / 2; e.add(e.y); EGG.push(e); T1.add(e); }
const brX = (i) => [-7.9 + (i % 3) * 1.95 - (i > 2 ? 0 : 0), .1, i > 2 ? 3.1 : .5], egX = (i) => [4.2 + (i % 2) * 2.1, .1, i > 1 ? 3 : .7], tsX = (i) => [(i - 1) * 2.7, .12, -2.9];

/* ───────── ② 실험대 ───────── */
const T2 = GP(), TPX = -4.7, BLX = 2.6; lab.add(T2); { const t = rbc(19, .3, 10, .14, WOOD); t.position.set(0, -.15, .8); T2.add(sh(t)); const rg = new THREE.Mesh(new THREE.TorusGeometry(1.35, .08, 14, 56), BLK); rg.rotation.x = Math.PI / 2; rg.position.set(TPX, 3, 0); T2.add(sh(rg)); [0, 1, 2].forEach((i) => { const an = i * 2.094 + .5, l = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1, 14), BLK); seg(l, [TPX + Math.cos(an) * 1.35, 3, Math.sin(an) * 1.35], [TPX + Math.cos(an) * 1.75, 0, Math.sin(an) * 1.75]); T2.add(sh(l)); const c = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 1, 14), fl(0xEFE3CE)); const p = [0, 1].map((k) => [TPX + Math.cos((i + k) * 2.094) * 1.3, 3.06, Math.sin((i + k) * 2.094) * 1.3]); seg(c, p[0], p[1]); T2.add(sh(c)); });
  const b = rbc(3.7, .7, 2.9, .16, fl(0xE4EAEC)), p = mesh(new THREE.CylinderGeometry(1.35, 1.35, .12, 56), steel, BLX, 1), n = mesh(new THREE.CylinderGeometry(.25, .25, .3, 24), steel, BLX, .85), s = rbc(1.9, .42, .06, .03, fl(0x1D2A26)); b.position.set(BLX, .42, 0); s.position.set(BLX, .42, 1.46); T2.add(sh(b), sh(p), sh(n), s); }
const BNR = GP(), FLA = GP(); { const b = mesh(new THREE.CylinderGeometry(.75, .95, .3, 40), steel, 0, .15), c = mesh(new THREE.CylinderGeometry(.2, .22, 1.3, 28), steel, 0, .9), k = mesh(new THREE.CylinderGeometry(.27, .27, .26, 24), BLK, 0, .55), v = mesh(new THREE.CylinderGeometry(.2, .2, .3, 20), fl(0xC2372B), 0, .3, .9); v.rotation.x = Math.PI / 2; BNR.add(sh(b), sh(c), sh(k), sh(v)); [[.32, 1.5, 0x3F7BFF, .45], [.18, .9, 0x9FD0FF, .75]].forEach(([r, h, col, o]) => { const m = mesh(new THREE.ConeGeometry(r, h, 24, 1, true), MM(col, { transparent: true, opacity: o, depthWrite: false, toneMapped: false }), 0, h / 2); FLA.add(m); }); FLA.position.y = 1.55; BNR.add(FLA); BNR.y = ring(1.1, .05); BNR.y.rotation.x = Math.PI / 2; BNR.y.position.y = .08; BNR.add(BNR.y); BNR.position.set(TPX, 0, 0); T2.add(BNR); }
const CRU = GP(), PWD = mesh(new THREE.SphereGeometry(.62, 32, 14, 0, 6.3, 0, 1.57), fl(0xFDFDFB, { roughness: .95 })), GLW = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,245,.9)'); g.addColorStop(1, 'rgba(255,255,230,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); { const c = mesh(lathe([[0, 0], [.5, 0], [.95, 1.1], [1, 1.16], [.94, 1.18], [.86, 1.1], [.45, .1], [0, .1]], 56), fl(0xF1ECE2, { roughness: .5 })); CRU.add(sh(c)); PWD.position.y = .62; CRU.add(PWD); CRU.y = ring(1.15, .05); CRU.y.rotation.x = Math.PI / 2; CRU.y.position.y = 1.15; CRU.add(CRU.y); T2.add(CRU); GLW.renderOrder = 5; GLW.position.y = 1.2; CRU.add(GLW); }
const coil = (i) => { const n = 2 + i * 1.6, P = []; for (let k = 0; k <= n * 16; k++) { const t = k / 16 * 6.283; P.push(new V3((k / 16 - n / 2) * .2, Math.cos(t) * .24, Math.sin(t) * .24)); } return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), Math.round(n * 26), .05, 8), fl(0xC9D2D8, { metalness: .8, roughness: .3 })); };
const RIB = MG.map((_, i) => { const g = GP(), m = coil(i); m.position.y = .3; g.add(sh(m)); g.y = ring(.85, .05); g.y.rotation.x = Math.PI / 2; g.y.position.y = .03; g.add(g.y); T2.add(g); return g; }), RIN = MG.map((_, i) => { const m = coil(i); m.scale.setScalar(.85); m.position.y = .95; CRU.add(m); return m; }), rbX = (i) => [-3.4 + i * 2.35, .02, 4.1];
const cuX = (k = S.at) => (k ? [TPX, 3.06, 0] : [BLX, 1.06, 0]);

/* ───────── ③ 막대그래프 ───────── */
const T3 = GP(), GX = (m) => -4.6 + m / 1.2 * 8.6, GH = 5.4, OB = [], MB = [], KNB = [], LIN = bar(.05, 0xF07F2E, { toneMapped: false }); lab.add(T3); { const t = rbc(15, .3, 4.4, .14, WOOD); t.position.set(0, -.15, .5); T3.add(sh(t)); const b = rbc(11.6, GH + .9, .2, .1, fl(0xF9FBFA)); b.position.set(-.05, GH / 2 + .15, -.75); T3.add(sh(b)); const G_ = (p, q, w, c) => { const m = bar(w, c); seg(m, p, q); T3.add(m); }; for (let i = 0; i < 5; i++) { G_([-4.6, i * GH / 4, -.62], [GX(1.2) + .7, i * GH / 4, -.62], i ? .018 : .05, i ? 0xB9C8C1 : 0x33453D); G_([GX(i * .3), 0, -.62], [GX(i * .3), GH, -.62], i ? .018 : .05, i ? 0xB9C8C1 : 0x33453D); }
  MG.forEach((m, i) => { const mk = (c) => { const q = new THREE.Mesh(new THREE.BoxGeometry(1, 1, .9), fl(c, { roughness: .4 })); T3.add(sh(q)); return q; }; OB.push(mk(0xDE4B3C)); MB.push(mk(0xA9B4BC)); const k = mesh(new THREE.SphereGeometry(.26, 28, 18), new THREE.MeshPhysicalMaterial({ color: 0xF2B138, roughness: .3, clearcoat: .6 })); T3.add(sh(k)); KNB.push(k); }); T3.add(LIN); }

/* ───────── ④ 원그래프 ───────── */
const T4 = GP(), PIE = CP.map((c) => { const g = GP(), T = c.e[0][1] + c.e[1][1]; let a0 = 0; g.v = []; c.e.forEach((e) => { const w = e[1] / T * Math.PI * 2, m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .5, 72, 1, false, a0 + .015, w - .03), new THREE.MeshPhysicalMaterial({ color: e[2], roughness: .4, clearcoat: .4, side: 2 })); m.position.y = .25; g.add(sh(m)); g.v.push(a0 + w / 2); [a0 + .015, a0 + w - .015].forEach((t) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, .5), new THREE.MeshPhysicalMaterial({ color: e[2], roughness: .5, side: 2 })); f.position.set(Math.sin(t) * .5, .25, Math.cos(t) * .5); f.rotation.y = t - Math.PI / 2; g.add(f); }); a0 += w; }); T4.add(g); return g; }), RF = ring(1, .03); RF.material = MM(0x33453D); RF.rotation.x = Math.PI / 2; T4.add(RF); lab.add(T4); { const t = rbc(15, .3, 9.4, .14, WOOD); t.position.set(0, -.2, 0); T4.add(sh(t)); }
const pR = (k = S.c, m = S.cm[S.c]) => 2.55 * Math.sqrt(m / CP[k].m);

/* ───────── 자리 ───────── */
const slG = () => ({ x: W.W / 2, y: W.H - (tall() ? 134 : 96), w: tall() ? 400 : 460 }), slV = () => (S.cm[S.c] - CP[S.c].a) / (CP[S.c].b - CP[S.c].a), slP = (v = slV()) => ({ x: slG().x + (v - .5) * slG().w, y: slG().y }), slOn = () => S.g === 'g4' && !Q() && !PC();
const P3 = (v, d = 0) => at(v[0], v[1] + d, v[2]), brP = (i = S.nb) => P3(brX(Math.min(5, i)), .2), egP = (i = S.ne) => P3(egX(Math.min(3, i)), .1), plP = () => at(0, .3, .4), rbP = (i) => P3(rbX(i), .3), cuP = (k) => P3(cuX(k), .7), bnP = () => at(TPX, .9, .3), knP = (i, v = S.ob[i]) => at(GX(MG[i]), v / 8 * GH + .25, .1), topP = () => ({ x: W.W / 2, y: W.top + (tall() ? 300 : 120) });
const BT = () => { if (Q() || PC()) return []; if (S.g === 'g1') return S.nb + S.ne ? [['n0', '처음부터 만들기']] : []; if (S.g === 'g2') return [['n1', S.on ? '불 끄기' : '불 켜기', S.on]]; if (S.g === 'g3') return aOK() ? [...(S.ln ? [] : [['n2', '선 잇기']]), ['n3', S.gv ? '산소의 질량 보기' : '산화 마그네슘의 질량 보기']] : []; return CP.map((c, i) => ['n' + (i + 4), c.n, S.c === i ? 1 : 0]); };
const bP = (n) => { const L = BT(), i = Math.max(0, L.findIndex((b) => b[0] === n)), w = S.g === 'g3' ? 230 : 170; return { x: S.g === 'g2' && !tall() ? at(TPX, 0, 0).x : row(i, L.length || 1, w + 14), y: W.H - (tall() ? 54 : 34), w, h: 46 }; };
const up = () => (Q() ? 100 : 0); // 세로 화면에서 카드 문제가 나오면 표를 위로 올려 장면 자리를 넓힘
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), b0 = q ? (T ? 300 : 145) : p ? (T ? 260 : 200) : 0, F = (f, b, pi, tp, rr = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - rr, h: h - t - b - tp }, { snap, pitch: pi });
  if (S.g === 'g1') return F({ x: 0, y: .2, z: .4, w: T ? 18.4 : 19.4, h: T ? 10 : 8 }, b0 || (T ? 100 : 66), .72, T ? 200 - up() * .6 : 40, T ? 0 : 200);
  if (S.g === 'g2') return F({ x: -.6, y: 2, z: 1, w: T ? 13.6 : 17, h: T ? 9 : 8 }, b0 || (T ? 100 : 62), .34, T ? 336 - up() : 26, T ? 0 : 330);
  if (S.g === 'g3') return F({ x: -.2, y: 2.75, z: 0, w: T ? 12.6 : 13.4, h: 7.6 }, b0 || (T ? 100 : 62), .1, T ? 224 - up() : 40, T ? 0 : 300);
  F({ x: 0, y: .2, z: 0, w: T ? 12 : 14, h: T ? 9.4 : 8.4 }, b0 || (T ? 190 : 132), .8, T ? 130 : 30, T ? 0 : 0);
}
W.onSize = () => { lab.y0 = 0; lab.yaw = 0; frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), slH = (v, t) => H(() => slP(), () => slP(v), t), tbB = () => ({ x: tbP().x, y: tbP().y + 40 });
const nxR = () => Math.max(0, S.rec.indexOf(0)), buH = () => { if (S.rb < 0 || (S.rec[S.rb] && S.gain === 0 && S.mo)) return S.at ? (S.on ? btH('n1', '불을 꺼요') : H(() => cuP(1), () => cuP(0), '도가니를 저울로 옮겨요')) : H(() => rbP(nxR()), () => cuP(0), '마그네슘 리본을 도가니에 넣어요'); if (!S.at) return H(() => cuP(0), () => cuP(1), '도가니를 삼발이 위로 옮겨요'); if (!S.on && !dn()) return btH('n1', '눌러서 불을 켜요'); if (S.on && !dn()) return look(() => cuP(1), '빛이 사그라질 때까지 기다려요'); return S.on ? btH('n1', '눌러서 불을 꺼요') : H(() => cuP(1), () => cuP(0), '도가니를 저울에 올려 질량을 재요'); };
const MISSIONS = [
  { id: 'toastMake', tab: 'g1', label: '토스트', text: '식빵 2조각과 달걀 1개로 토스트 하나를 만들어요. 접시에 끌어 담아, 토스트를 만들 수 있는 만큼 만들어 보세요', ok: () => S.tx > 2, hint: () => (S.pb < 2 ? H(() => brP(), plP, '식빵을 접시로 끌어요') : H(() => egP(), plP, '달걀을 접시로 끌어요')) },
  { id: 'tq', tab: 'g1', label: '재료의비', text: '토스트에 들어간 식빵과 달걀의 수의 비는 어떠한가요?', ok: () => S.tq === 2, hint: () => look(tbB, '표의 수를 견주어 봐요') },
  { id: 'weigh0', tab: 'g2', label: '전질량', text: '마그네슘 리본을 도가니에 넣어, 태우기 전의 질량을 재어 보세요', ok: () => S.rb >= 0 || S.lit > 0 || cnt(S.rec) > 0, hint: buH },
  { id: 'ignite', tab: 'g2', label: '태우기', text: '도가니를 삼발이로 옮기고 불을 켜 보세요. 마그네슘이 타면 질량은 어떻게 될까요?', ok: () => S.lit > 0, hint: buH },
  { id: 'complete', tab: 'g2', label: '완전연소', text: '마그네슘을 다 태운 뒤, 불을 끄고 저울로 질량을 재어 보세요', ok: () => cnt(S.rec) > 0, hint: buH },
  { id: 'gain', tab: 'g2', label: '늘어난까닭', text: '마그네슘이 타면서 질량이 늘어난 까닭은 무엇일까요?', ok: () => S.gain === 0, hint: () => look(() => cuP(0), '마그네슘이 무엇과 만나 탔나요?') },
  { id: 'more', tab: 'g2', label: '더가열', text: '다 탄 뒤에도 더 가열하면 질량이 계속 늘어날까요? 더 가열하고 다시 재어 보세요', ok: () => !!S.mo, hint: () => (S.at ? (S.on ? (S.ht > S.h0 + 1.8 ? btH('n1', '눌러서 불을 꺼요') : look(() => cuP(1), '조금 더 가열해요')) : dn() && S.ht > S.h0 + 1.8 ? H(() => cuP(1), () => cuP(0), '저울에 올려 다시 재요') : btH('n1', '눌러서 불을 켜요')) : S.rb < 0 ? buH() : H(() => cuP(0), () => cuP(1), '도가니를 다시 삼발이로 옮겨요')) },
  { id: 'three', tab: 'g2', label: '리본4개', text: '나머지 리본도 모두 다 태워서 질량을 재어 보세요', ok: () => full(S.rec), hint: buH },
  { id: 'oxygen', tab: 'g3', label: '산소질량', text: '마그네슘 0.60 g이 타서 산화 마그네슘 1.00 g이 되었어요. 결합한 산소의 질량은 몇 g일까요?', ok: () => S.ox === 1, hint: () => look(tbB, '두 질량의 차이를 구해 봐요') },
  { id: 'bars', tab: 'g3', label: '막대', text: '노란 손잡이를 끌어 올려, 산소의 질량을 막대로 나타내 보세요', ok: aOK, hint: () => H(() => knP(Math.max(0, [0, 1, 2, 3].findIndex((i) => !oOK(i)))), () => { const p = knP(Math.max(0, [0, 1, 2, 3].findIndex((i) => !oOK(i)))); return { x: p.x, y: p.y - 70 }; }, '표에서 구한 산소의 질량만큼 끌어 올려요') },
  { id: 'line', tab: 'g3', label: '선잇기', text: '[선 잇기]를 눌러 막대의 끝을 이어 보세요. 어떤 모양이 되나요?', ok: () => S.lq === 2, hint: () => (S.ln ? look(() => at(GX(.6), 3, 0), '선이 어디에서 시작해 어떻게 올라가나요?') : btH('n2', '눌러서 선을 이어요')) },
  { id: 'ratio', tab: 'g3', label: '질량비', text: '산화 마그네슘을 이루는 마그네슘과 산소의 질량비는 얼마인가요?', ok: () => S.rt === 2, hint: () => look(tbB, '표의 질량을 가장 간단한 비로 나타내 봐요') },
  { id: 'viewAll', tab: 'g4', label: '세화합물', text: '세 가지 화합물의 성분 원소를 모두 살펴보세요', ok: () => full(S.vw), hint: () => btH('n' + (Math.max(0, S.vw.indexOf(0)) + 4), '눌러서 이 화합물을 봐요') },
  { id: 'massVary', tab: 'g4', label: '질량바꿈', text: '화합물의 질량을 바꾸어 보세요. 성분 원소의 질량과 질량비는 어떻게 되나요?', ok: () => !!S.mv, hint: () => slH(slV() > .5 ? .1 : .9, '좌우로 끌어 질량을 바꿔요') },
  { id: 'cu', tab: 'g4', label: '구리질량', text: '산화 구리(Ⅱ)를 이루는 구리와 산소의 질량비는 4 : 1이에요. 산화 구리(Ⅱ) 10.0 g을 이루는 구리는 몇 g일까요?', ok: () => S.cu === 0, hint: () => look(() => qS(), '10.0 g을 4 : 1로 나누어 봐요', { bubble: 'above' }) },
  { id: 'law', tab: 'g4', label: '정리', text: '화합물을 이루는 원소의 질량비를 정리해 보세요', ok: () => full(S.pq), hint: () => look(() => at(0, .3, 0), '화합물의 질량을 바꿀 때 무엇이 달라졌나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 토스트', name: '정해진 비로 만드는 토스트' }, { id: 'g2', tab: '2 마그네슘 태우기', name: '마그네슘을 태워 질량 재기' }, { id: 'g3', tab: '3 산소의 질량', name: '마그네슘과 산소의 질량비' }, { id: 'g4', tab: '4 여러 화합물', name: '여러 화합물의 질량비' }];
const shell = new StageShell({
  unit: '15-3-1-2-02', title: '마그네슘을 태워 질량비 찾기', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ completeRows: cnt(S.rec), oxygenOk: S.ob.filter((_, i) => oOK(i)).length, ratioMgO: S.rt === 2 ? '3:2' : '' }),
  snapshot: () => ({ sc: { ...JSON.parse(JSON.stringify(S)), on: 0 } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc, on: 0 }; enter(); },
});
shell.onLock = () => { kit.end_(true); S.on = 0; };
function push() {
  if (!shell.locked) window.SimBridge.setState({ tab: String(G.indexOf(S.g) + 1), toasts: S.tt, breadUsed: S.nb, eggUsed: S.ne, mgMass: S.rb < 0 ? 0 : MG[S.rb], heatTime: +S.ht.toFixed(1), burnerOn: !!S.on, onScale: !S.at, scaleValue: S.wd ? +f2(S.wv) : null, burnedOut: dn(), rows: S.rec.map((v, i) => (v ? `${f2(MG[i])}-${f2(MG[i] * 5 / 3)}` : '')).filter(Boolean).join(','), oxygenBars: S.ob.map((v) => v / 10).join(','), lineOn: !!S.ln, compound: CP[S.c].n, compoundMass: S.cm[S.c] });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.on = 0; S.g = g; enter(); }
function enter() { W.size(); A = fr(); lab.y0 = 0; lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['토스트에는 재료가 늘 같은 비로 들어가요. 두 가지 이상의 원소로 이루어진 <b>화합물</b>도 그럴까요?', 'g2'], g2: ['마그네슘이 타면 산소와 결합해 흰색 <b>산화 마그네슘</b>이 돼요. 결합한 산소의 질량을 알아볼까요?', 'g3'], g3: ['산소의 질량은 마그네슘의 질량에 비례하고, 두 원소는 늘 <b>3 : 2</b>의 질량비로 결합해요. 다른 화합물은 어떨까요?', 'g4'], g4: ['한 화합물을 이루는 성분 원소의 질량비가 항상 일정한 것을 <b>일정 성분비 법칙</b>이라고 해요. 프랑스의 과학자 프루스트가 발견했어요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function food(b) { if (b ? S.pb > 1 : S.pe) { hi(plP(), b ? '식빵은 2조각이면 돼요. 달걀을 올려요' : '달걀은 1개면 돼요. 식빵을 올려요', 2600); return; } if (b) { S.pb++; S.nb++; } else { S.pe++; S.ne++; } sound.tock(); if (S.pb === 2 && S.pe === 1) { S.pb = S.pe = 0; S.tt++; S.tx = Math.max(S.tx, S.tt); sound.ding(); if (S.tt === 3) { sound.chime(); hi(egP(3), '식빵이 없어서 달걀 1개가 남았어요', 3600); } } }
function ribbon(i) { if (S.rb >= 0 && !dn() && S.ht > 0) hi(at(BLX, 3.4, 0), '덜 탄 리본은 치우고 새 리본을 넣었어요', 2800); S.rb = i; S.ht = 0; S.wv = MG[i]; S.wd = 1; S.pts = [[0, S.wv]]; sound.tock(); }
function moveC(k) { S.at = k; S.wd = 0; if (!k) { S.wd = 1; S.wv = mV(); sound.ding(); if (S.rb >= 0) { S.pts.push([S.ht, S.wv]); if (S.pts.length > 8) S.pts.splice(1, 1); if (dn()) { if (S.rec[S.rb] && S.ht > S.h0 + 1.5 && !S.mo) { S.mo = 1; sound.chime(); hi(at(BLX, 3.4, 0), '더 가열해도 질량이 늘지 않아요', 3400); } if (!S.rec[S.rb]) { S.rec[S.rb] = 1; S.h0 = S.ht; sound.chime(); } } else if (S.ht > 0) hi(at(BLX, 3.4, 0), (f2(S.wv) !== f2(MG[S.rb]) ? '질량이 늘었어요. ' : '') + '아직 덜 탔으니 더 가열해요', 3400); } } else sound.tock(); }
function fire() { S.on = S.on ? 0 : 1; if (S.on) { sound.whoosh(); if (!S.at) hi(bnP(), '도가니를 삼발이 위에 올려야 가열돼요', 2800); } else sound.tap(); if (S.on && S.at && S.rb >= 0) S.lit = 1; }
function bt(n) { const i = +n[1]; if (!i) { S.nb = S.ne = S.pb = S.pe = S.tt = 0; sound.tock(); } else if (i === 1) fire(); else if (i === 2) { S.ln = 1; sound.chime(); } else if (i === 3) { S.gv = S.gv ? 0 : 1; sound.tock(); } else { S.c = i - 4; S.vw[S.c] = 1; sound.tock(); } live = 1.2; }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  const b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b;
  if (S.g === 'g1') { const l = []; for (let i = S.nb; i < 6; i++) l.push(nr('l' + i, P3(brX(i), .2), .95)); for (let i = S.ne; i < 4; i++) l.push(nr('e' + i, P3(egX(i), .1), .85)); return best(l); }
  if (S.g === 'g2') return best([nr('u0', cuP(), 1.05, .9), nr('b0', bnP(), .8, .9), ...MG.map((_, i) => i !== S.rb && nr('r' + i, rbP(i), .95, .6))]);
  if (S.g === 'g3') return S.ox !== 1 || S.gv || S.ln ? null : best([0, 1, 2, 3].map((i) => !oOK(i) && nr('k' + i, knP(i), .6)));
  const k = slP(); return Math.hypot(x - k.x, y - k.y) < 34 ? { n: 's0', x: k.x, y: k.y } : null;
}
function grab() { live = .3; }
function move(d) { live = .3; if (d.n === 's0') { const g = slG(), c = CP[S.c], v = clamp((d.x - g.x) / g.w + .5, 0, 1), m = +(c.a + Math.round(v * (c.b - c.a) / c.s) * c.s).toFixed(1); if (m !== S.cm[S.c]) { S.cm[S.c] = m; sound.tap(); } } else if (d.n[0] === 'k') { const i = +d.n[1], y0 = knP(i, 0).y, y1 = knP(i, 8).y, v = clamp(Math.round((d.y - y0) / (y1 - y0) * 8), 0, 8); if (v !== S.ob[i]) { S.ob[i] = v; sound.tap(); } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1], nq = (p, rx, ry = rx) => Math.abs(d.x - p.x) < Math.max(60, lab.u * rx) && Math.abs(d.y - p.y) < Math.max(60, lab.u * ry); live = .8; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n[0] === 'l' || n[0] === 'e') { if (nq(plP(), 2.6, 1.9)) food(n[0] === 'l'); else hi({ x: d.x, y: d.y - 80 }, '가운데 접시까지 끌어요', 1800); }
  else if (n === 'b0') { if (still) fire(); }
  else if (n[0] === 'r') { if (nq(cuP(), 1.9)) { if (S.at) { hi({ x: d.x, y: d.y - 90 }, '도가니를 저울로 옮긴 뒤 넣어요', 2600); } else ribbon(i); } else hi({ x: d.x, y: d.y - 80 }, still ? '도가니까지 끌어 넣어요' : '도가니 위까지 끌어요', 2000); }
  else if (n === 'u0') { if (still) hi({ x: d.x, y: d.y - 90 }, S.at ? '저울로 끌어 질량을 재요' : '삼발이로 끌어 옮겨요', 2000); else { const k = Math.abs(d.x - cuP(1).x) < Math.abs(d.x - cuP(0).x) ? 1 : 0; if (k !== S.at && nq(cuP(k), 2.6, 2.8)) { if (S.on && S.at) { wrong(); hi(cuP(1), '뜨거워요! 먼저 불을 꺼요', 2600); } else moveC(k); } } }
  else if (n[0] === 'k') { if (oOK(i)) { sound.ding(); if (aOK()) sound.chime(); } else if (S.ob[i]) hi({ x: clamp(d.x, 200, W.W - 200), y: d.y - 60 }, '산화 마그네슘의 질량에서 마그네슘의 질량을 빼 봐요', 2800); else if (still) hi({ x: d.x, y: d.y - 60 }, '위로 끌어 올려요', 1800); }
  else if (n === 's0') { if (S.cm[S.c] !== CP[S.c].m && !S.mv) { S.mv = 1; sound.chime(); } }
  if (Q()?.[0] === 'cu' && S.cu < 0) S.c = 1; talk(); push();
}
function key() {
  const P = PC(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { if (S.nb > 5 && !S.pb) bt('n0'); else food(S.pb < 2); }
  else if (S.g === 'g2') { if (S.at) { if (S.on) { if (dn() && (S.mo || !S.rec[S.rb] || S.ht > S.h0 + 1.5)) fire(); } else if (S.rb >= 0 && (!dn() || (S.rec[S.rb] && !S.mo && S.ht <= S.h0 + 1.5))) fire(); else moveC(0); } else if (S.rb < 0 || (S.rec[S.rb] && S.mo)) ribbon(nxR()); else moveC(1); }
  else if (S.g === 'g3') { const i = [0, 1, 2, 3].findIndex((k) => !oOK(k)); if (i >= 0) { S.ob[i] = (i + 1) * 2; sound.ding(); } else bt(S.ln ? 'n3' : 'n2'); }
  else if (!full(S.vw)) bt('n' + (S.vw.indexOf(0) + 4)); else { S.cm[S.c] = S.cm[S.c] === CP[S.c].m ? CP[S.c].b : CP[S.c].m; S.mv = 1; sound.tock(); }
  live = .8; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const tbP = () => (tall() ? { x: W.W / 2, y: W.top + (S.g === 'g2' ? 134 : 136) - up() } : { x: W.W - (S.g === 'g1' ? 118 : 172), y: W.top + (S.g === 'g2' ? 128 : 150) }), HL = 'background:#E4F1EA', nt = (t) => `<div style="font-size:14px;color:#54655D;padding-top:5px;text-align:center">${t}</div>`;
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; }, slid = (V_, a, b, col) => { if (!slOn()) return; const g = slG(), k = slP(); under(V_, (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = col ? (() => { const q = c.createLinearGradient(g.x - g.w / 2, 0, g.x + g.w / 2, 0); q.addColorStop(0, '#FFF2C8'); q.addColorStop(.25, '#E08A4A'); q.addColorStop(1, '#4C6FD0'); return q; })() : '#51648F'; c.beginPath(); c.moveTo(g.x - g.w / 2, g.y); c.lineTo(g.x + g.w / 2, g.y); c.stroke(); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(k.x, k.y, 17, 0, 7); c.fill(); c.stroke(); }); nm('sa', { x: g.x - g.w / 2 - 60, y: g.y }, a, -15); nm('sb', { x: g.x + g.w / 2 + 60, y: g.y }, b, -15); };
function s1(V_, d) {
  const T = tall(), fre = !Q() && !shell.locked, place = (o, p, y = 0) => { o.position.set(p[0], p[1] + y, p[2]); o.scale.setScalar(1); };
  const D = (k) => (d && d.n === k ? (() => { const g = pk(d.x, d.y, .9); return [g[0], .8, g[1]]; })() : null); let ub = 0, ue = 0;
  for (let i = 0; i < 6; i++) { const b = BRD[i]; b.y.visible = fre && i >= S.nb && (!d || d.n === 'l' + i); if (i >= S.nb) place(b, D('l' + i) || brX(i)); else if (ub < S.tt * 2) { const k = Math.floor(ub / 2), p = tsX(k); place(b, [p[0], .12 + (ub % 2) * .42, p[2]]); b.scale.setScalar(.95); ub++; } else { place(b, [ub % 2 ? .25 : -.2, .22 + (ub % 2) * .26, .4]); ub++; } }
  for (let i = 0; i < 4; i++) { const e = EGG[i]; e.y.visible = fre && i >= S.ne && (!d || d.n === 'e' + i); if (i >= S.ne) place(e, D('e' + i) || egX(i)); else if (ue < S.tt) { const p = tsX(ue); place(e, [p[0], .38, p[2]]); ue++; } else { place(e, [0, .24 + S.pb * .26, .4]); ue++; } }
  nm('lb', at(-5.9, 0, 4.4), `식빵 <b>${6 - S.nb}조각</b>`, 2); nm('le', at(5.3, 0, 4.4), `달걀 <b>${4 - S.ne}개</b>`, 2); if (!Q()) nm('lp', at(0, 0, 3), '접시', 4); nm('lt', at(0, .9, -4), `토스트 <b>${S.tt}개</b>`, -22);
  tag('tb', tbP(), 'name', tb(thd(['토스트', '식빵', '달걀']) + [1, 2, 3].map((v) => `<tr style="${S.tt === v ? HL : ''}">${td(v + '개', 'color:#54655D')}${td(S.tx >= v ? B_(v * 2 + '조각') : '', 'min-width:44px')}${td(S.tx >= v ? B_(v + '개') : '', 'min-width:34px')}</tr>`).join(''), 15)); btns(V_);
}
function s2(V_, d, dt) {
  const T = tall(), fre = !Q() && !shell.locked; if (S.on) run = .1; if (S.on && S.at && S.rb >= 0) { const w = dn(); S.lit = 1; S.ht += dt * (cnt(S.rec) && !S.rec[S.rb] ? 1.8 : 1); if (!w && dn()) { sound.ding(); hi(at(TPX, 5, 0), '빛이 사그라졌어요. 마그네슘이 다 탔어요', 3000); push(); } if (Math.floor(S.ht) !== A.tk) { A.tk = Math.floor(S.ht); push(); } }
  const f = S.rb < 0 ? 0 : fB(S.ht, S.rb), p = d && d.n === 'u0' && !(S.on && S.at) ? (() => { const q = lab.pick(d.x, d.y, .2); return [q.x, Math.max(.05, q.y - .7), .2]; })() : cuX(); if (d && d.n === 'u0') CRU.position.set(...p); else CRU.position.set(damp(CRU.position.x, p[0], 14, dt), damp(CRU.position.y, p[1], 14, dt), damp(CRU.position.z, p[2], 14, dt)); if (Math.abs(CRU.position.x - p[0]) > .01) live = Math.max(live, .1); CRU.y.visible = fre && !d && !S.on;
  RIN.forEach((m, i) => { m.visible = i === S.rb && f < .97; if (m.visible) { m.material.color.setHex(0xC9D2D8).lerp(new THREE.Color(0xFDFDFB), f); m.scale.setScalar(.85 * (1 - f * .35)); m.position.y = .95 - f * .2; } }); PWD.visible = S.rb >= 0 && f > .05; const k = S.rb < 0 ? 1 : .6 + S.rb * .13; PWD.scale.set(k * (.6 + f * .4), Math.max(.01, f * .55 * k), k * (.6 + f * .4)); PWD.position.y = .5 + S.rb * .05;
  const br = S.on && S.at && S.rb >= 0 && !dn() ? Math.min(1, S.ht * 1.5) * Math.min(1, (TB(S.rb) - S.ht) * .8) : 0; GLW.visible = br > .02; GLW.scale.setScalar(.01 + br * (5.4 + Math.sin(A.u * 23) * .4 + Math.sin(A.u * 37) * .3)); FLA.visible = !!S.on; FLA.scale.y = 1 + Math.sin(A.u * 15) * .08; BNR.y.visible = fre && !d && !Q();
  RIB.forEach((g, i) => { const dr = d && d.n === 'r' + i, q = rbX(i); g.visible = i !== S.rb; if (dr) { const v = lab.pick(d.x, d.y, 1); g.position.set(v.x, Math.max(.05, v.y - .3), 1); } else g.position.set(...q); g.y.visible = fre && !S.rec[i] && (!d || dr); if (g.visible) g.children[0].material.opacity = 1; nm('r' + i, at(q[0], 0, q[2] + .75), `<b>${f2(MG[i])} g</b>${S.rec[i] ? ' ✓' : ''}`, 0); });
  if (Q()) [0, 1, 2, 3].forEach((i) => nm('r' + i, at(rbX(i)[0], 0, 4.75), `<b>${f2(MG[i])} g</b>`, 0));
  tag('bv', at(BLX, .22, 1.5), 'name', `<span style="font:700 ${T ? 20 : 22}px ui-monospace,monospace;color:#8CF0B0;background:#1D2A26;padding:3px 12px;border-radius:6px;white-space:nowrap">${S.at ? '-.--' : f2(d && d.n === 'u0' ? 0 : S.wv)} g</span>`); if (!Q()) nm('bl', at(BLX + 3.3, .6, -.4), '전자저울<br><small>도가니의 질량은<br>뺀 값</small>', 0);
  const st = S.rb < 0 ? '' : !S.at ? (S.ht <= 0 ? '태우기 전 마그네슘' : dn() ? '<b>산화 마그네슘</b> <small>다 탔어요</small>' : '덜 탔어요') : S.on ? (dn() ? '다 탔어요' : '<b>타는 중</b>') : S.ht ? (dn() ? '다 탔어요' : '덜 탔어요') : ''; if (st && !(d && d.n === 'u0')) nm('st', at(CRU.position.x, CRU.position.y + 1.7, 0), st, -14);
  /* 표와 가열 시간 그래프 */
  tag('tb', tbP(), 'name', tb(`<tr>${td('마그네슘(g)', 'color:#54655D')}${MG.map((m, i) => td(B_(f2(m)), S.rb === i ? HL : '')).join('')}</tr><tr>${td('다 탄 뒤(g)', 'color:#54655D')}${MG.map((m, i) => td(S.rec[i] ? B_(f2(m * 5 / 3)) : '', 'min-width:38px;height:20px;' + (S.rb === i ? HL : ''))).join('')}</tr>`, T ? 15 : 14)); graph(V_); if (S.gain === 0) { const g = gfP(); nm('rx', { x: g.x + g.w / 2, y: g.y + g.h + 34 }, '마그네슘 + 산소 → 산화 마그네슘<br><b>2Mg + O₂ → 2MgO</b>', 0); } btns(V_);
}
const gfP = () => (tall() ? { x: W.W / 2 - 150, y: W.top + 212 - up(), w: 300, h: 122 } : { x: W.W - 326, y: W.top + 204, w: 308, h: 190 });
function graph(V_) { const g = gfP(), i = S.rb, xm = 12, ym = 2.2, X = (t) => g.x + 48 + Math.min(1, t / xm) * (g.w - 66), Y = (v) => g.y + g.h - 32 - v / ym * (g.h - 52); under(V_, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 14); c.fill(); c.strokeStyle = '#D5DFDA'; c.lineWidth = 1; c.font = FN(13, 600); c.fillStyle = '#54655D'; c.textBaseline = 'middle'; c.textAlign = 'right'; [0, 1, 2].forEach((v) => { c.beginPath(); c.moveTo(X(0), Y(v)); c.lineTo(X(xm), Y(v)); c.stroke(); c.fillText(f1(v), X(0) - 7, Y(v)); }); c.textAlign = 'center'; [0, 4, 8, 12].forEach((v) => c.fillText(v, X(v), g.y + g.h - 20)); c.textAlign = 'left'; c.fillText('저울 값(g)', g.x + 10, g.y + 12); c.textAlign = 'right'; c.fillText('가열 시간(초)', g.x + g.w - 10, g.y + g.h - 7); if (i >= 0) { c.strokeStyle = '#1F6F5C'; c.fillStyle = '#1F6F5C'; c.lineWidth = 2; c.beginPath(); S.pts.forEach(([t, v], k) => (k ? c.lineTo(X(t), Y(v)) : c.moveTo(X(t), Y(v)))); c.stroke(); S.pts.forEach(([t, v]) => { c.beginPath(); c.arc(X(t), Y(v), 5, 0, 7); c.fill(); }); if (S.at) { c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(S.ht), Y(0)); c.lineTo(X(S.ht), Y(ym * .92)); c.stroke(); c.setLineDash([]); } } }); }
function s3(V_, d, dt) {
  const T = tall(), gv = A.gm = damp(A.gm, S.gv, 7, dt); if (Math.abs(gv - S.gv) > .002) live = Math.max(live, .1); const yo = (v) => v / (.8 + gv * 1.2) * GH;
  MG.forEach((m, i) => { const o = S.ob[i] / 10, x = GX(m), hm = yo(m) * gv, ho = yo(o); MB[i].visible = hm > .02; MB[i].scale.y = Math.max(.01, hm); MB[i].position.set(x, hm / 2, 0); OB[i].visible = ho > .01; OB[i].scale.y = Math.max(.01, ho); OB[i].position.set(x, hm + ho / 2, 0); OB[i].material.color.setHex(oOK(i) ? 0xDE4B3C : 0xE8968C); KNB[i].visible = S.ox === 1 && !oOK(i) && !S.gv && !shell.locked; KNB[i].position.set(x, ho + .25, .1); if (o && gv < .1) nm('v' + i, at(x, ho, 0), `${oOK(i) ? '✓ ' : ''}<b>${f2(o)} g</b>`, KNB[i].visible ? -44 : -18); else if (gv > .9) nm('v' + i, at(x, hm + ho, 0), `<b>${f2(m * 5 / 3)} g</b>`, -18); nm('x' + i, at(x, 0, .5), f1(m), 12); });
  if (gv > .9) { const x = GX(1.2) + 1, a_ = yo(1.2); nm('lm', at(x, a_ / 2, 0), '마그네슘', 0); nm('lo', at(x, a_ + yo(.8) / 2, 0), '산소', 0); }
  LIN.visible = !!S.ln; if (S.ln) { const v = 1.2 * 2 / 3 + 1.2 * gv, k = 1.06; seg(LIN, [GX(0), 0, .5], [GX(0) + (GX(1.2) - GX(0)) * k, yo(v) * k, .5]); }
  if (!Q() && !(T && 0)) { const p = at(GX(1.2), 0, .5); nm('ax', T ? at(GX(.6), 0, .5) : { x: p.x + 112, y: p.y }, '마그네슘의 질량(g)', T ? 44 : 8); }; for (let i = 1; i < 5; i++) nm('y' + i, at(-4.6, i * GH / 4, -.6), gv > .5 ? f1(i * .5) : f1(i * .2), 0, 'name'); nm('ay', at(-4.2, GH, -.6), S.gv ? '산화 마그네슘의 질량(g)' : '산소의 질량(g)', -38);
  const R_ = (t, f, z = '') => `<tr>${td(t, 'color:#54655D')}${MG.map((m, i) => td(f(m, i), 'min-width:36px;' + z)).join('')}</tr>`; tag('tb', tbP(), 'name', tb(R_('마그네슘(g)', (m) => B_(f2(m))) + R_('산화 마그네슘(g)', (m) => B_(f2(m * 5 / 3))) + R_('산소(g)', (m, i) => (oOK(i) || (i === 1 && S.ox === 1) ? B_(f2(m * 2 / 3)) : '?'), HL), T ? 15 : 14)); btns(V_);
}
function s4(V_, d, dt) {
  const T = tall(), c = CP[S.c], m = S.cm[S.c], R_ = damp(A.md || pR(), pR(), 10, dt), sm = c.e[0][1] + c.e[1][1]; if (Math.abs(R_ - pR()) > .004) live = Math.max(live, .1); A.md = R_; PIE.forEach((g, i) => { g.visible = i === S.c; if (g.visible) g.scale.set(R_, 1.4, R_); }); RF.scale.setScalar(pR(S.c, c.m)); RF.position.y = .76; RF.visible = Math.abs(m - c.m) > .05;
  c.e.forEach((e, i) => { const t = PIE[S.c].v[i], q = Math.min(R_ * .62, 2.6), sml = e[1] / sm < .15; nm('e' + i, at(Math.sin(t) * (sml ? R_ + .75 : q), .75, Math.cos(t) * (sml ? R_ + .5 : q)), `${e[0]} <b>${f1(m * e[1] / sm)} g</b>`, 0); });
  const wd = PC() || Q(); tag('tb', T ? { x: W.W / 2, y: W.top + 96 } : { x: W.W - 170, y: W.top + 120 }, 'name', `<div style="font-size:16px;text-align:center;line-height:1.8"><b>${c.n}</b> ${f1(m)} g<br>${c.e[0][0]} : ${c.e[1][0]} = <b style="font-size:20px;color:#1F7A56">${c.e[0][1]} : ${c.e[1][1]}</b></div>` + (RF.visible ? nt(`검은 원은 ${f1(c.m)} g일 때의 크기`) : '')); if (!wd) { slid(V_, f1(c.a) + ' g', f1(c.b) + ' g'); nm('sm', { x: slG().x, y: slG().y - 46 }, `화합물의 질량 <b>${f1(m)} g</b>`, 0); } btns(V_);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt;
  const md = S.g + (Q() || '') + PCk(); if (md !== mdk) { mdk = md; live = 1; }
  frame(); [T1, T2, T3, T4].forEach((t, i) => { t.visible = S.g === G[i]; }); ({ g1: s1, g2: s2, g3: s3, g4: s4 })[S.g](V_, d, dt * TS);
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc, on: 0 }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
lab.cam.far = 260; lab.cam.updateProjectionMatrix();
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, brP, egP, plP, rbP, cuP, bnP, knP, slP, bP } };   // 자동 점검용
