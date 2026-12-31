// 대기 중의 수증기 — ① 포화 상태 ② 포화 수증기량 곡선 ③ 이슬점과 응결량 ④ 생활 속의 응결 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat, bowl, thermometer } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
/* 포화 수증기량(g/kg): 표의 값을 ln 값의 단조 3차 보간으로 이음. dewPoint는 거꾸로 이슬점을 구함 */
const KX = [-10, 0, 5, 10, 15, 20, 25, 30, 35];
const KY = [2.0, 3.5, 5.0, 7.0, 10.0, 14.0, 20.0, 26.5, 35.0];
const LY = KY.map(Math.log);
const NK = KX.length;
const KH = [], KD = [], KM = new Array(NK);
for (let i = 0; i < NK - 1; i++) { KH[i] = KX[i + 1] - KX[i]; KD[i] = (LY[i + 1] - LY[i]) / KH[i]; }
KM[0] = KD[0]; KM[NK - 1] = KD[NK - 2];
for (let k = 1; k < NK - 1; k++) {
  if (KD[k - 1] * KD[k] <= 0) { KM[k] = 0; continue; }
  const w1 = 2 * KH[k] + KH[k - 1], w2 = KH[k] + 2 * KH[k - 1];
  KM[k] = (w1 + w2) / (w1 / KD[k - 1] + w2 / KD[k]);
}
const TMIN = -10, TMAX = 35;
/** 포화 수증기량 ws(T), g/kg */
function ws(T) {
  T = clamp(T, TMIN, TMAX);
  for (let i = 0; i < NK; i++) if (Math.abs(T - KX[i]) < 1e-9) return KY[i];
  let i = 0;
  while (i < NK - 2 && T > KX[i + 1]) i++;
  const h = KH[i], t = (T - KX[i]) / h, t2 = t * t, t3 = t2 * t;
  const ly = (2 * t3 - 3 * t2 + 1) * LY[i] + (t3 - 2 * t2 + t) * h * KM[i] + (-2 * t3 + 3 * t2) * LY[i + 1] + (t3 - t2) * h * KM[i + 1];
  return Math.exp(ly);
}
/** 이슬점 Td(w) = ws⁻¹(w), °C (범위 밖이면 null) */
function dewPoint(w) {
  for (let i = 0; i < NK; i++) if (Math.abs(w - KY[i]) < 1e-9) return KX[i];
  if (w < KY[0] || w > KY[NK - 1]) return null;
  let lo = TMIN, hi = TMAX;
  for (let n = 0; n < 60; n++) { const m = (lo + hi) / 2; if (ws(m) < w) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
const f1 = (v) => v.toFixed(1).replace('-', '−'), tS = (v) => (Math.abs(v - Math.round(v)) < .001 ? String(Math.round(v)) : v.toFixed(1)).replace('-', '−'), W0 = 3, KE = .25;
/* ② 판정할 공기: 이름, 기온, 수증기량 */
const JC = [['가', 10, 7], ['나', 20, 7], ['다', 20, 14], ['라', 30, 7], ['마', 25, 10]], CT = [5, 15, 25];
const JT = ['포화 상태', '불포화 상태', '이 그래프로는 알 수 없다'], JW = '점이 곡선 위에 있나요, 곡선보다 아래에 있나요?';
const QZ = {
  eq: { t: ['증발이 멈추었다', '증발하는 양과 응결하는 양이 같다', '증발하는 양이 응결하는 양보다 많다'], a: 1, w: ['물의 표면을 봐요. 물 분자가 계속 나오고 있어요', '', '두 막대의 길이를 견주어 봐요'] },
  sa: { t: JT, a: 0, w: ['', JW, JW] }, un: { t: JT, a: 1, w: [JW, '', JW] },
  cg: { t: ['14.0 g', '21.0 g', '7.0 g'], a: 2, w: ['14.0 g은 처음에 공기 속에 있던 수증기의 양이에요', '맺힌 물은 처음 수증기의 양보다 많을 수 없어요', ''] },
  cn: { t: ['캔에서 새어 나온 음료', '캔 속의 차가운 공기', '캔 주위 공기 속의 수증기'], a: 2, w: ['캔은 막혀 있어요. 25 °C 캔에도 음료는 들어 있었어요', '캔 속의 공기는 밖으로 나오지 못해요', ''] },
};
const fresh = () => ({ g: 'g1', dm: 0, T: 20, w: W0, dn: 0, sr: [], up: 0, cl: 0, eq: -1, j: 0, jp: 0, jv: -1, px: 0, pw: 1, a0: 30, W: 14, t3: 30, mk: 0, log: [], dS: 0, dT: 0, cg: -1, dc: [0, 0], cs: -1, cd: [0, 0, 0], cn: -1, lf: [0, 0] });
/* ① dm: 덮개를 씌움, T: 기온, w: 수증기량, dn: 기온을 내려 응결하는 중, sr: 포화된 기온들, up·cl: 다시 포화시킴·응결을 봄 / ② j: 판정할 공기, jp: 점을 맞게 놓음, jv: 고른 답, px·pw: 점 / ③ a0·W: 처음 기온·수증기량, t3: 지금 기온, mk: 이슬점에 닿음, log: 이슬점 기록, dS·dT: 처음 기온만·수증기량을 바꾸어 찾음 / ④ cs: 쟁반의 캔, cd: 살펴본 캔 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, cg: 0, fg: 0, dx: S.dm ? 0 : DX, nw: 0, M: [], ev: 0, cn: 0, mi: 0 }); const DX = 5.1; let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), vap3 = () => Math.min(S.W, ws(S.t3)), con3 = () => Math.max(0, S.W - ws(S.t3)), jk = () => (S.j < 5 ? (Math.abs(ws(JC[S.j][1]) - JC[S.j][2]) < .01 ? 'sa' : 'un') : ''), jok = () => S.j < 5 && !!S.jp && S.jv === QZ[jk()].a, nJ = () => S.j + (jok() ? 1 : 0), satd = () => !!S.dm && Math.abs(S.w - ws(S.T)) < 1e-9;
const PCS = { dc: { N: ['수증기량이 같고 처음 기온이 다르면 이슬점은', '수증기량이 많을수록 이슬점은'], C: ['높다', '낮다', '같다'], a: [2, 0], w: ['기록에서 수증기량이 같은 두 줄을 견주어 봐요', '기록에서 수증기량이 다른 두 줄을 견주어 봐요'] }, lf: { N: ['새벽 풀잎 주위의 기온이 이슬점보다', '그래서 공기 속의 수증기가'], C: ['증발한다', '낮아진다', '응결한다', '높아진다'], a: [1, 2], w: ['새벽에는 낮보다 기온이 낮아요', '수증기가 물방울로 변하는 현상이에요'] } };
const PCk = () => (S.g === 'g3' && S.dS && S.dT && S.cg === 2 && !full(S.dc) ? 'dc' : S.g === 'g4' && S.cn === 2 && !full(S.lf) ? 'lf' : ''), PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => { const k = PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => { if (kit.d && kit.d.n[0] !== 'c') return null; if (S.g === 'g1') return S.sr.length && S.eq !== 1 && satd() ? ['eq', 'eq'] : null; if (S.g === 'g2') return S.jp && !jok() ? [jk(), 'jv'] : null; if (S.g === 'g3') return S.mk && S.W === 14 && Math.abs(S.t3 - 10) < .01 && S.cg !== 2 ? ['cg', 'cg'] : null; return full([S.cd[0] || S.cd[1], S.cd[2]]) && S.cn !== 2 ? ['cn', 'cn'] : null; }, done = { g1: () => !!S.cl && !!S.up && S.eq === 1, g2: () => nJ() >= 5, g3: () => full(S.dc), g4: () => full(S.lf) };
const qH = (i) => { const w = tall() ? 480 : 370; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 350 : 370), y: W.H - (tall() ? 172 : 122), w: 230, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? (n > 3 ? 184 : 236) : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - 26, h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));

/* ───────── 물 분자·물방울 ───────── */
const DM = new THREE.Object3D(), inst = (g, m, n) => { const e = new THREE.InstancedMesh(g, m, n); e.frustumCulled = false; e.k = 0; e.put = (x, y, z, s, t = s, rz = 0) => { if (e.k >= n || s < .002) return; DM.position.set(x, y, z); DM.rotation.set(0, 0, rz); DM.scale.set(s, t, s); DM.updateMatrix(); e.setMatrixAt(e.k++, DM.matrix); }; lab.add(e); return e; };
const SG = new THREE.SphereGeometry(1, 16, 12), MOL = inst(SG, fl(0x3E8EDB, { emissive: 0x1B4F8A, emissiveIntensity: .25 }), 80), GHO = inst(SG, fl(0x9DB8CC, { transparent: true, opacity: .3, depthWrite: false }), 60), UPA = inst(new THREE.ConeGeometry(1, 2, 14), fl(0xE2503C), 24), DNA = inst(new THREE.ConeGeometry(1, 2, 14), fl(0x2A6FC4), 24), DRP = inst(SG, new THREE.MeshPhysicalMaterial({ color: 0xBFE2F5, roughness: .05, transparent: true, opacity: .82, clearcoat: 1, envMapIntensity: 1.6 }), 260), INS = [MOL, GHO, UPA, DNA, DRP]; GHO.renderOrder = 3;
const R_ = rnd(77), U_ = Array.from({ length: 300 }, () => [R_(), R_(), R_(), R_(), R_(), R_()]), bn = (u) => Math.abs((((u % 2) + 2) % 2) - 1) * 2 - 1;
/* 덮개 안을 떠다니는 자리 */
const airP = (i, y0) => { const u = U_[i], t = A.u, y = y0 + (3.65 - y0) * (bn(u[1] * 2 + t * (.05 + u[4] * .07)) + 1) / 2, m = y > 2.9 ? 1.95 - (y - 2.9) * 1 : 1.95; let x = bn(u[0] * 2 + t * (.06 + u[3] * .08)), z = bn(u[2] * 2 + t * (.05 + u[5] * .08)); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } return [x * m, y, z * m]; };
const air = (n, y0, e = MOL, off = 0) => { for (let i = 0; i < n; i++) { const p = airP(i + off, y0); e.put(p[0] + A.dx * (S.g === 'g1' ? 1 : 0), p[1], p[2], .105); } if (n) run = .1; };

/* ───────── 실험대·유리 덮개 ───────── */
const TB = GP(), tb0 = rbc(17, .3, 7.4, .14, WOOD); tb0.position.set(1.2, -.15, .4); TB.add(sh(tb0)); lab.add(TB);
const DOM = GP(); { const pf = [[2.3, 0], [2.3, 2.5], [2.22, 3.05], [1.95, 3.5], [1.45, 3.85], [.8, 4.05], [.01, 4.1]], g = lathe(pf, 72); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(g, glassMat({ side: s, min: s === THREE.BackSide ? .03 : .06, edge: .7 })); m.renderOrder = s === THREE.BackSide ? 2 : 8; DOM.add(m); } const k = mesh(new THREE.SphereGeometry(.24, 24, 18), glassMat({ min: .35 }), 0, 4.35); k.renderOrder = 9; const b = mesh(new THREE.TorusGeometry(2.33, .055, 10, 72), glassMat({ min: .4 }), 0, .05); b.rotation.x = Math.PI / 2; b.renderOrder = 9; DOM.add(k, b); DOM.y = ring(2.46, .05); DOM.y.rotation.x = Math.PI / 2; DOM.y.position.y = .06; DOM.add(DOM.y); lab.add(DOM); }
const BWL = bowl(1.3, .85, { liquid: 0x6FB4DD }); BWL.put(0, .02, 0); lab.add(BWL);
const THM = thermometer(2.5); THM.position.set(-1.62, .06, -.55); lab.add(THM);
const PLT = GP(); { const p = mesh(new THREE.CylinderGeometry(2.62, 2.7, .26, 72), fl(0x5D86A8, { metalness: .45, roughness: .35 }), 0, .13), q = mesh(new THREE.CylinderGeometry(2.4, 2.4, .02, 72), fl(0xBFD3E0, { metalness: .5, roughness: .3 }), 0, .27); PLT.add(sh(p), sh(q)); lab.add(PLT); }
const PLH = .28;
/* ④ 캔·쟁반·풀잎 */
const CGP = GP(); lab.add(CGP); const TRY = GP(); { const p = mesh(new THREE.CylinderGeometry(1.7, 1.55, .14, 64), fl(0x5B6B73, { roughness: .6 }), 0, .07); TRY.add(sh(p)); CGP.add(TRY); }
const CR = .72, CH = 2.5, can = (i) => { const g = GP(), AL = new THREE.MeshPhysicalMaterial({ color: 0xD3DADD, metalness: .9, roughness: .26, clearcoat: .4 }), b = mesh(lathe([[0, 0], [.54, 0], [.6, .05], [CR, .22], [CR, CH - .26], [.6, CH - .05], [.6, CH], [.55, CH], [.52, CH - .06], [0, CH - .06]], 64), AL), s = mesh(new THREE.CylinderGeometry(CR + .006, CR + .006, 1.1, 64, 1, true), fl([0x2C6FB7, 0x2F8F7B, 0xC9683A][i]), 0, 1.25), k = mesh(new THREE.TorusGeometry(.15, .035, 8, 24), AL, 0, CH - .02, .14); k.rotation.x = Math.PI / 2; g.add(sh(b), sh(s), k); g.y = ring(.98, .045); g.y.rotation.x = Math.PI / 2; g.y.position.y = .05; g.add(g.y); CGP.add(g); return g; }, CAN = [0, 1, 2].map(can), CHX = (i) => -5.7 + i * 1.75, CZ = 1.3;
const GRS = GP(), LFS = []; { const d = mesh(new THREE.CylinderGeometry(1.1, .85, .7, 40), fl(0xB5714F), 0, .35), e = mesh(new THREE.CylinderGeometry(1.02, 1.02, .04, 40), fl(0x5C4630, { roughness: .95 }), 0, .7); GRS.add(sh(d), sh(e)); const r = rnd(21); for (let i = 0; i < 17; i++) { const an = r() * 6.28, q = r() * .7, b = .5 + r() * 1.1, h = 1.6 + r() * 1.3, x = Math.cos(an) * q, z = Math.sin(an) * q, P = [0, .25, .5, .75, 1].map((t) => [x + Math.cos(an) * b * t * t, .7 + h * t * (1 - .22 * t), z + Math.sin(an) * b * t * t * .7]), c = new THREE.CatmullRomCurve3(P.map((p) => new V3(...p))), g = new THREE.TubeGeometry(c, 20, .06, 8), po = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < po.count; k++) { const t = uv.getX(k), o = c.getPoint(t), f = 1.2 * (1 - t) ** .6 + .05; po.setXYZ(k, o.x + (po.getX(k) - o.x) * f, o.y + (po.getY(k) - o.y) * f * .5, o.z + (po.getZ(k) - o.z) * f); } g.computeVertexNormals(); GRS.add(sh(new THREE.Mesh(g, fl(i % 2 ? 0x5FA24A : 0x7DB85C, { roughness: .6 })))); LFS.push(c); } GRS.position.set(4.1, 0, .2); CGP.add(GRS); }

/* ───────── 자리 ───────── */
const topP = () => ({ x: tall() ? W.W / 2 : (W.W - 460) / 2, y: W.top + (tall() ? (gfP().h ? gfP().h + 150 : 200) : 110) }), doP = () => at(A.dx, 2, 0), bwP = () => at(0, 2, 0), caP = (i) => (i === S.cs ? at(0, 1.3, CZ) : at(CHX(i), 1.2, CZ)), trP = () => at(0, 1.2, CZ);
const BT = () => { if (Q() || PC()) return []; if (S.g === 'g1') return S.dm ? [['n1', '덮개 열기']] : []; if (S.g === 'g2') return jok() ? [['n2', '다음 공기']] : []; if (S.g === 'g3') return [...(S.t3 < S.a0 ? [['n3', '처음 기온으로']] : []), ...(S.a0 !== 30 || S.W !== 14 ? [['n4', '30 °C · 14 g/kg 공기']] : [])]; return S.cs >= 0 ? [['n5', '캔 치우기']] : []; };
const bP = (n) => { const L = BT(), i = Math.max(0, L.findIndex((b) => b[0] === n)); return { x: (tall() ? W.W / 2 : (W.W - 470) / 2) + (i - ((L.length || 1) - 1) / 2) * 214, y: W.H - (tall() ? 46 : 34), w: 200, h: 46 }; };
const slOn = () => (S.g === 'g1' || S.g === 'g3') && !Q() && !PC() && (S.g === 'g3' || !!S.dm), slG = () => ({ x: tall() ? W.W / 2 : (W.W - 470) / 2, y: W.H - (tall() ? 112 : 92), w: tall() ? 480 : 520 }), slT = () => (S.g === 'g1' ? S.T : S.t3), slP = (v = slT()) => ({ x: slG().x + ((v - TMIN) / 45 - .5) * slG().w, y: slG().y });
/* 포화 수증기량 곡선 그래프 */
const gfP = () => { const k = Q()?.[0] || PCk(); return tall() ? { x: 28, y: W.top + 44, w: W.W - 56, h: ['eq', 'cn', 'dc', 'lf'].includes(k) ? 0 : k === 'cg' ? 180 : 244 } : { x: W.W - 466, y: 150, w: 450, h: 300 }; };
const gX = (T) => { const g = gfP(); return g.x + 50 + (T - TMIN) / 45 * (g.w - 70); }, gY = (w) => { const g = gfP(); return g.y + g.h - 40 - w / 36 * (g.h - 70); }, iX = (x) => { const g = gfP(); return TMIN + (x - g.x - 50) / (g.w - 70) * 45; }, iY = (y) => { const g = gfP(); return (g.y + g.h - 40 - y) / (g.h - 70) * 36; };
const hdl = () => (S.g === 'g2' ? !S.jp : S.g === 'g3'), hP = () => (S.g === 'g2' ? { x: gX(S.px), y: gY(S.pw) } : { x: gX(S.a0), y: gY(S.W) });
const split = () => tall() && !PC() && (S.g === 'g3' || (S.g === 'g2' && !Q()) || (S.g === 'g1' && !!S.dm && !Q()));
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), b0 = q ? (T ? 300 : 145) : p ? (T ? 260 : 200) : slOn() ? (T ? 175 : 150) : T ? (S.g === 'g2' ? 130 : 90) : S.g === 'g2' ? 104 : 62, sx = split() ? 344 : 0, tp = T ? (sx || (S.g === 'g2' && q) ? gfP().y - t + gfP().h + (S.g === 'g2' ? 50 : 26) : S.g === 'g4' ? gfP().y - t + gfP().h + 10 : brP().y - t + brP().h / 2 + 24) : -10, F = (f, pi) => lab.frame(f, { x: 8 + sx, y: t + tp, w: w - 16 - sx - (T ? 0 : 460), h: h - t - b0 - tp }, { snap, pitch: pi });
  if (S.g === 'g1') return S.dm ? F({ x: 0, y: 2.2, z: 0, w: 7, h: 5.6 }, .2) : F({ x: 2.5, y: 2.2, z: 0, w: 11, h: 6 }, .2);
  if (S.g === 'g4') return F({ x: PCk() === 'lf' || full(S.lf) ? -.8 : -1.9, y: 1.5, z: .6, w: PCk() === 'lf' || full(S.lf) ? 12.8 : 10.4, h: 5 }, .24);
  F({ x: 0, y: 2.2, z: 0, w: 7, h: 5.8 }, .2);
}
W.onSize = () => { lab.y0 = 0; lab.yaw = 0; frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), grH = (t) => look(() => (gfP().h ? { x: gX(12), y: gY(8) } : brP()), t), brH = (t) => look(() => brP(), t), slH = (v, t) => H(() => slP(), () => slP(v), t), hdH = (T, w, t) => H(hP, () => ({ x: gX(T), y: gY(w) }), t);
const wait1 = (f) => (!S.dm ? H(doP, bwP, '유리 덮개를 끌어 물그릇에 씌워요') : f()), j2 = (n) => () => (jok() ? btH('n2', '눌러서 다음 공기를 봐요') : S.jp ? grH('점과 곡선의 자리를 견주어 봐요') : look(jcP, '이 공기의 기온과 수증기량에 맞게 그래프의 노란 점을 끌어요'));
const MISSIONS = [
  { id: 'evapStart', tab: 'g1', label: '덮개', text: '물그릇에 유리 덮개를 씌우면 물은 계속 줄어들까요? 덮개를 씌워 보세요', ok: () => !!S.dm || S.sr.length > 0, hint: () => wait1(() => null) },
  { id: 'satReach', tab: 'g1', label: '포화', text: '덮개 안의 수증기량이 더 늘지 않을 때까지 지켜보세요', ok: () => S.sr.length > 0, hint: () => wait1(() => brH('수증기량이 어디까지 늘어나는지 봐요')) },
  { id: 'satEq', tab: 'g1', label: '증발응결', text: '수증기량이 더 늘지 않을 때 물의 표면에서는 어떤 일이 일어날까요?', ok: () => S.eq === 1, hint: () => wait1(() => brH('증발하는 양과 응결하는 양의 막대를 봐요')) },
  { id: 'satTwo', tab: 'g1', label: '기온올림', text: '기온을 올리면 수증기량이 어떻게 변할까요? 다시 일정해질 때까지 지켜보세요', ok: () => !!S.up, hint: () => wait1(() => (!satd() && S.w < ws(S.T) ? brH('수증기량이 다시 일정해질 때까지 봐요') : slH(S.T > 28 ? 10 : S.T + 8, S.T > 28 ? '기온을 내렸다가 다시 올려 봐요' : '손잡이를 오른쪽으로 끌어 기온을 올려요'))) },
  { id: 'coolSat', tab: 'g1', label: '기온내림', text: '이번에는 기온을 내려 덮개 안에서 일어나는 일을 살펴보세요', ok: () => !!S.cl, hint: () => wait1(() => (S.w > ws(S.T) + .05 ? look(() => at(1.6, 2.2, 1.4), '덮개 안쪽 면을 봐요') : !satd() ? brH('수증기량이 일정해질 때까지 기다려요') : slH(S.T > 0 ? S.T - 10 : TMIN, '손잡이를 왼쪽으로 끌어 기온을 내려요'))) },
  { id: 'judgeA', tab: 'g2', label: '공기가', text: '수증기를 더 포함할 수 있는 공기는 불포화 상태예요. 노란 점을 공기 (가)의 자리에 놓고 상태를 판정하세요', ok: () => nJ() >= 1, hint: j2(0) },
  { id: 'judgeB', tab: 'g2', label: '공기나', text: '공기 (나)는 (가)와 수증기량이 같고 기온이 달라요. 상태도 같을까요?', ok: () => nJ() >= 2, hint: j2(1) },
  { id: 'judgeP', tab: 'g2', label: '판정연습', text: '나머지 세 공기도 그래프에 놓고 판정해 보세요', ok: () => nJ() >= 5, hint: j2(4) },
  { id: 'dewReach', tab: 'g3', label: '이슬점', text: '기온 30 °C, 수증기량 14 g/kg인 공기를 냉각해 보세요. 몇 °C에서 물방울이 맺히기 시작할까요?', ok: () => S.log.length > 0, hint: () => slH(-4, '손잡이를 왼쪽으로 천천히 끌어 공기를 냉각해요') },
  { id: 'condense', tab: 'g3', label: '응결량', text: '수증기량이 14 g/kg인 공기를 10 °C까지 냉각하고, 맺힌 물의 양을 구해 보세요', ok: () => S.cg === 2, hint: () => (S.W !== 14 ? btH('n4', '눌러서 처음 공기로 되돌려요') : Math.abs(S.t3 - 10) < .01 ? brH('처음 수증기량과 지금 수증기량을 견주어 봐요') : slH(10, '손잡이를 10 °C까지 끌어요')) },
  { id: 'dewSame', tab: 'g3', label: '기온바꿈', text: '수증기량은 그대로 두고 처음 기온만 바꾸어 이슬점을 찾아보세요', ok: () => !!S.dS, hint: () => (S.log.some((l) => l[1] === S.W && l[0] !== S.a0) ? slH(-4, '손잡이를 왼쪽으로 끌어 공기를 냉각해요') : hdH(S.a0 > 28 ? 25 : 32, S.W, '노란 점을 옆으로만 끌어 처음 기온을 바꿔요')) },
  { id: 'dewTwo', tab: 'g3', label: '수증기량', text: '이번에는 수증기량을 바꾸어 이슬점을 찾아보세요', ok: () => !!S.dT, hint: () => (S.log.some((l) => l[1] === S.W) ? hdH(S.a0, S.W > 10 ? 7 : 12, '노란 점을 위아래로 끌어 수증기량을 바꿔요') : slH(-8, '손잡이를 왼쪽으로 끌어 공기를 냉각해요')) },
  { id: 'dewCmp', tab: 'g3', label: '정리', text: '이슬점을 정하는 것은 무엇일까요? 기록을 견주어 정리해 보세요', ok: () => full(S.dc), hint: () => (PCk() ? look(tbP, '기록에서 두 줄씩 견주어 봐요') : S.cg !== 2 ? brH('먼저 10 °C에서 맺힌 물의 양을 구해요') : null) },
  { id: 'canPut', tab: 'g4', label: '차가운캔', text: '더운 날 냉장고에서 꺼낸 캔이에요. 차가운 캔을 쟁반에 올려 겉면을 살펴보세요', ok: () => !!(S.cd[0] || S.cd[1]), hint: () => (S.cs >= 0 && S.cs < 2 ? look(trP, '캔의 겉면을 봐요') : H(() => caP(0), trP, '캔을 쟁반으로 끌어요')) },
  { id: 'canTwo', tab: 'g4', label: '캔비교', text: '물방울이 맺히지 않는 캔도 있을까요? 다른 온도의 캔을 올려 찾아보세요', ok: () => full([S.cd[0] || S.cd[1], S.cd[2]]), hint: () => { const i = S.cd.indexOf(0); return S.cs >= 0 && !S.cd[S.cs] ? look(trP, '캔의 겉면을 봐요') : i < 0 ? null : H(() => caP(i), trP, '다른 캔을 쟁반으로 끌어요'); } },
  { id: 'canQ', tab: 'g4', label: '물의정체', text: '캔의 겉면에 맺힌 물은 어디에서 왔을까요?', ok: () => S.cn === 2, hint: () => look(trP, '③에서 공기를 냉각했을 때를 떠올려 봐요') },
  { id: 'dewLife', tab: 'g4', label: '이슬', text: '새벽 풀잎에 이슬이 맺히는 까닭을 정리해 보세요', ok: () => full(S.lf), hint: () => look(() => at(4.1, 1.8, .2), '새벽에 풀잎 주위의 공기가 어떻게 되는지 생각해 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 포화 상태', name: '포화 상태 만들기' }, { id: 'g2', tab: '2 곡선', name: '포화 수증기량 곡선 읽기' }, { id: 'g3', tab: '3 이슬점', name: '이슬점과 응결량' }, { id: 'g4', tab: '4 생활', name: '생활 속의 응결' }];
const shell = new StageShell({
  unit: '15-3-2-2-01', title: '포화 수증기량과 이슬점', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ satTemps: S.sr.join(','), judged: nJ(), dewRuns: S.log.length }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
const cur = () => (S.g === 'g1' ? [S.T, S.w] : S.g === 'g2' ? [S.px, S.pw] : S.g === 'g3' ? [S.t3, vap3()] : [S.cs >= 0 ? CT[S.cs] : 30, S.cs >= 0 ? Math.min(14, ws(CT[S.cs])) : 14]);
function push() {
  const [T, w] = cur(), r = (v) => +v.toFixed(1);
  if (!shell.locked) window.SimBridge.setState({ mode: { g1: 'saturate', g2: 'judge', g3: 'dew', g4: 'can' }[S.g], tempC: r(T), vaporGkg: r(w), satVaporGkg: r(ws(T)), saturated: Math.abs(w - ws(T)) < .001, satReachedTemps: S.sr.join(','), startTempC: S.a0, startVaporGkg: S.W, dewPointC: S.mk ? r(dewPoint(S.W)) : '', condensedG: r(con3()), dewLog: S.log.map((l) => `${l[0]}:${l[1]}:${l[2].toFixed(1)}`).join(','), judgeCorrect: nJ(), canTempC: S.cs >= 0 ? CT[S.cs] : '' });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); A = fr(); lab.y0 = 0; lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['공기가 수증기를 최대한 포함하면 <b>포화 상태</b>예요. 이때 공기 1 kg 속 수증기의 양(g)인 <b>포화 수증기량</b>은 기온이 높을수록 많아요', 'g2'], g2: ['점이 곡선 위에 있으면 포화 상태, 곡선보다 아래에 있으면 불포화 상태예요. 불포화 상태의 공기를 냉각하면 어떻게 될까요?', 'g3'], g3: ['수증기가 물로 변하는 현상은 <b>응결</b>, 응결이 시작되는 온도는 <b>이슬점</b>이에요. 이슬점은 공기 속 수증기량에 따라 달라져요', 'g4'], g4: ['공기가 차가운 물체에 닿아 이슬점보다 낮은 온도로 냉각되면 수증기가 응결해요. 안경에 서리는 김도 같은 까닭으로 생겨요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); if (q === 'eq') hi(topP(), '이런 상태를 <b>포화 상태</b>, 이때의 수증기량을 <b>포화 수증기량</b>이라고 해요', 5200); if (S.g === 'g2' && S.j === 4 && jok()) { S.j = 5; S.jp = 0; S.jv = -1; } }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
/* ① 증발하는 양은 포화 수증기량에, 응결하는 양은 지금 수증기량에 비례 */
function vapor(dt) {
  if (!S.dm) return; const s = ws(S.T), d0 = s - S.w; if (d0 !== 0) { run = .1; if (d0 < -.05) S.dn = 1; S.w += d0 * (1 - Math.exp(-KE * dt)); if (Math.abs(s - S.w) < .05) S.w = s; A.nw += dt; if (A.nw > .4) { A.nw = 0; push(); } }
  if (satd() && !(kit.d && kit.d.n === 's0') && S.sr[S.sr.length - 1] !== S.T) { const la = S.sr[S.sr.length - 1]; if (S.sr.length) { if (S.T < la) S.cl = 1; else S.up = 1; } S.dn = 0; S.sr.push(S.T); if (S.sr.length > 8) S.sr.splice(1, 1); sound.chime(); talk(); push(); }
}
function dewLog() { S.mk = 1; const Td = dewPoint(S.W), o = S.log.filter((l) => l[1] === S.W); if (o.some((l) => l[0] !== S.a0)) S.dS = 1; if (S.log.some((l) => l[1] !== S.W)) S.dT = 1; if (!o.some((l) => l[0] === S.a0)) { S.log.push([S.a0, S.W, Td]); if (S.log.length > 5) S.log.shift(); } sound.chime(); hi(topP(), '물방울이 맺히기 시작했어요. 이때의 기온을 그래프에서 확인해요', 3200); }
function cool(v, x) { const Td = dewPoint(S.W); if (A.hx !== undefined && A.hx !== null) { if (Math.abs(x - A.hx) < 24) return; A.hx = null; } v = clamp(Math.round(v), TMIN, S.a0); if (!S.mk && v < Td + .5) { S.t3 = Td; A.hx = x; dewLog(); return; } if (Math.abs(v - Td) < .5) v = Td; if (v !== S.t3) { S.t3 = v; sound.tap(); } }
function air0(T, w) { T = clamp(Math.round(T), 5, 35); w = clamp(Math.round(w), 4, Math.min(30, Math.ceil(ws(T) - .01) - 1)); if (T !== S.a0 || w !== S.W) { S.a0 = S.t3 = T; S.W = w; S.mk = 0; sound.tap(); } }
function bt(n) { const i = +n[1]; if (i === 1) { S.dm = 0; S.w = W0; S.dn = 0; A.fg = 0; A.M = []; A.mi = 0; } else if (i === 2) { S.j++; S.jp = 0; S.jv = -1; } else if (i === 3) S.t3 = S.a0; else if (i === 4) { S.a0 = S.t3 = 30; S.W = 14; S.mk = 0; } else if (i === 5) { S.cs = -1; } sound.tock(); live = 1.2; }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  const b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b;
  if (slOn()) { const k = slP(); if (Math.hypot(x - k.x, y - k.y) < 34) return { n: 's0', x: k.x, y: k.y }; }
  if (hdl()) { const k = hP(); if (Math.hypot(x - k.x, y - k.y) < 34) return { n: 'g0', x: k.x, y: k.y }; }
  if (S.g === 'g1' && !S.dm) return best([nr('d0', doP(), 2.4, 2.5)]);
  if (S.g === 'g4') return best([0, 1, 2].map((i) => nr('k' + i, caP(i), .85, 1.4))); return null;
}
function grab() { live = .3; A.hx = null; A.ax = 0; A.w0 = S.W; }
function move(d) {
  live = .3; if (d.n === 's0') { const g = slG(), v = ((d.x - g.x) / g.w + .5) * 45 + TMIN; if (S.g === 'g3') cool(v, d.x); else { const t = clamp(Math.round(v), TMIN, TMAX); if (t !== S.T) { S.T = t; sound.tap(); } } }
  else if (d.n === 'g0') { if (S.g === 'g3') { const p = Math.abs(d.x - d.x0), q = Math.abs(d.y - d.y0); if (!A.ax && Math.max(p, q) > 14) A.ax = p >= q ? 1 : 2; if (A.ax) air0(A.ax === 1 ? iX(d.x) : S.a0, A.ax === 1 ? A.w0 : iY(d.y)); } else { const T = clamp(Math.round(iX(d.x)), TMIN, TMAX), w = clamp(Math.round(iY(d.y)), 0, 35); if (T !== S.px || w !== S.pw) { S.px = T; S.pw = w; sound.tap(); } } }
  else if (d.n === 'd0') A.dx = lab.pick(d.x, d.y, 0).x;
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1]; live = .8; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n === 'd0') { if (Math.abs(d.x - bwP().x) < Math.max(70, lab.u * 1.7)) { S.dm = 1; S.w = W0; sound.ding(); } else if (still) hi({ x: d.x, y: d.y - 120 }, '물그릇 위로 끌어 씌워요', 2000); }
  else if (n === 's0') { if (still) hi({ x: slP().x, y: slP().y - 70 }, '좌우로 끌어 기온을 바꿔요', 2000); }
  else if (n === 'g0') { if (S.g === 'g2' && S.j < 5) { const c = JC[S.j]; if (S.px === c[1] && S.pw === c[2]) { S.jp = 1; S.jv = -1; sound.ding(); } else if (still) hi({ x: d.x, y: d.y + 70 }, '점을 끌어 옮겨요', 1800); else { wrong(); hi({ x: d.x, y: d.y - 60 }, S.px !== c[1] ? '가로축에서 기온을 다시 맞춰요' : '세로축에서 수증기량을 다시 맞춰요', 2600); } } else if (S.g === 'g3' && still) hi({ x: d.x, y: d.y + 70 }, '점을 끌어 처음 기온과 수증기량을 정해요', 2400); }
  else if (n[0] === 'k') { const p = trP(); if (i === S.cs) { if (Math.abs(d.x - p.x) > lab.u * 1.6) { S.cs = -1; sound.tock(); } } else if (Math.abs(d.x - p.x) < Math.max(70, lab.u * 1.7) && Math.abs(d.y - p.y) < Math.max(80, lab.u * 2)) { S.cs = i; A.cg = 0; sound.ding(); } else hi({ x: d.x, y: d.y - 100 }, '쟁반까지 끌어요', 1800); }
  talk(); push();
}
function key() {
  const P = PC(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { if (!S.dm) { S.dm = 1; S.w = W0; } else if (satd()) S.T = !S.up ? (S.T > 28 ? 10 : S.T + 8) : S.T > 5 ? S.T - 10 : S.T + 15; sound.tock(); }
  else if (S.g === 'g2') { if (jok()) bt('n2'); else if (S.j < 5) { S.px = JC[S.j][1]; S.pw = JC[S.j][2]; S.jp = 1; S.jv = -1; sound.ding(); } else { S.px = S.px >= 30 ? 0 : S.px + 5; S.pw = 3; sound.tap(); } }
  else if (S.g === 'g3') { if (S.log.length && S.cg !== 2) { if (S.W !== 14) bt('n4'); S.mk = 1; S.t3 = 10; } else { if (S.mk) { if (!S.dS) air0(S.a0 > 28 ? 25 : 32, S.W); else air0(S.a0, S.W > 10 ? 7 : 12); } S.t3 = dewPoint(S.W); dewLog(); } }
  else { const k = S.cd.indexOf(0); S.cs = k >= 0 ? k : (S.cs + 1) % 3; A.cg = 0; sound.ding(); }
  live = 1.2; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const nR = () => (S.g === 'g2' ? 5 : Math.max(1, S.log.length)), brP = () => { const g = gfP(), h = S.g === 'g1' ? 126 : 104; return { x: tall() ? (split() ? 184 : W.W / 2) : W.W - 241, y: g.y + g.h + 14 + h / 2, h }; }, tbP = () => { const g = gfP(), h = (nR() + 1) * 26; if (S.g === 'g3' && tall()) return { x: PCk() ? W.W / 2 : 184, y: g.y + g.h + (PCk() ? 14 : 146) + h / 2 }; return { x: tall() ? 180 : W.W - 241, y: g.y + g.h + (S.g === 'g3' && !PCk() ? 142 : 6) + h / 2 }; }, jcP = () => (tall() ? { x: at(0, 0, 0).x, y: gfP().y + gfP().h + 26 } : { x: 270, y: 200 });
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; }, slid = (V_, a, b, col) => { if (!slOn()) return; const g = slG(), k = slP(); under(V_, (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = col ? (() => { const q = c.createLinearGradient(g.x - g.w / 2, 0, g.x + g.w / 2, 0); q.addColorStop(0, '#FFF2C8'); q.addColorStop(.25, '#E08A4A'); q.addColorStop(1, '#4C6FD0'); return q; })() : '#51648F'; c.beginPath(); c.moveTo(g.x - g.w / 2, g.y); c.lineTo(g.x + g.w / 2, g.y); c.stroke(); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(k.x, k.y, 17, 0, 7); c.fill(); c.stroke(); }); nm('sa', { x: g.x - g.w / 2 - 60, y: g.y }, a, -15); nm('sb', { x: g.x + g.w / 2 + 60, y: g.y }, b, -15); };
/* 막대: [이름, 값, 최대, 색, 숫자] */
const bars = (R, ft = '') => tag('br', brP(), 'name', `<div style="padding:1px 4px">${R.map(([t, v, m, c, s]) => `<div style="display:flex;align-items:center;gap:8px;height:27px"><span style="width:104px;font-size:15px;color:#54655D;text-align:left">${t}</span><span style="width:${tall() ? 120 : 160}px;height:14px;background:#EDF2EF;border-radius:4px;overflow:hidden"><i style="display:block;height:14px;border-radius:4px;background:${c};width:${(clamp(v / m, 0, 1) * 100).toFixed(1)}%"></i></span><b style="width:74px;text-align:right;font-size:15px;white-space:nowrap">${s}</b></div>`).join('')}${ft}</div>`);
const gk = (v) => `${f1(v)} g/kg`, RED = '#D2603A', BLU = '#3E8EDB';
/* 그래프: o = {pt: 지금 점, path: 지나온 길, from: 처음 점, dew: 이슬점, vl: 응결량 막대} */
function graph(V_, d, o) {
  const g = gfP(); if (g.h < 60) return; under(V_, (c) => {
    c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 14); c.fill(); c.lineJoin = c.lineCap = 'round'; const crv = () => { for (let i = 0; i <= 90; i++) { const t = TMIN + i / 2; if (i) c.lineTo(gX(t), gY(ws(t))); else c.moveTo(gX(t), gY(ws(t))); } };
    c.fillStyle = '#EAF4FB'; c.beginPath(); crv(); c.lineTo(gX(TMAX), gY(0)); c.lineTo(gX(TMIN), gY(0)); c.fill();
    c.font = FN(13, 600); c.textBaseline = 'middle'; c.lineWidth = 1; const ln = (a, b, e, f) => { c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); };
    for (let t = -10; t <= 35; t += 5) { c.strokeStyle = t % 10 ? '#EEF2F0' : '#DCE5E0'; ln(gX(t), gY(0), gX(t), gY(36)); c.fillStyle = '#54655D'; c.textAlign = 'center'; c.fillText(tS(t), gX(t), gY(0) + 13); }
    [0, 7, 14, 20, 26.5, 35].forEach((v) => { c.strokeStyle = '#DCE5E0'; ln(gX(TMIN), gY(v), gX(TMAX), gY(v)); c.textAlign = 'right'; c.fillText(v === 26.5 ? '26.5' : v, gX(TMIN) - 7, gY(v)); });
    c.textAlign = 'left'; c.fillText('수증기량(g/kg)', g.x + 10, g.y + 13); c.textAlign = 'right'; c.fillText('기온(°C)', g.x + g.w - 10, g.y + g.h - 11);
    if (o.vl) { const [t, w] = o.vl, x = gX(t), b = Math.min(w, ws(t)); c.fillStyle = 'rgba(62,142,219,.55)'; c.fillRect(x - 6, gY(b), 12, gY(0) - gY(b)); if (w > b + .05) { c.fillStyle = 'rgba(62,142,219,.12)'; c.strokeStyle = BLU; c.setLineDash([4, 3]); c.lineWidth = 1.5; c.beginPath(); c.rect(x - 6, gY(w), 12, gY(b) - gY(w)); c.fill(); c.stroke(); c.setLineDash([]); } }
    c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); crv(); c.stroke();
    if (o.path && o.path.length > 1) { c.strokeStyle = BLU; c.lineWidth = 3; c.beginPath(); o.path.forEach((p, i) => (i ? c.lineTo(gX(p[0]), gY(p[1])) : c.moveTo(gX(p[0]), gY(p[1])))); c.stroke(); }
    if (o.dew !== undefined) { const w = ws(o.dew); c.strokeStyle = '#1F6F5C'; c.setLineDash([5, 4]); c.lineWidth = 1.8; ln(gX(o.dew), gY(w), gX(o.dew), gY(0)); c.setLineDash([]); c.lineWidth = 2.5; c.fillStyle = '#fff'; c.beginPath(); c.arc(gX(o.dew), gY(w), 7, 0, 7); c.fill(); c.stroke(); }
    if (o.pt) { c.fillStyle = '#20312A'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(gX(o.pt[0]), gY(o.pt[1]), 6.5, 0, 7); c.fill(); c.stroke(); }
    if (hdl() && !Q() && !PC() && !shell.locked) { const p = hP(); c.strokeStyle = '#F2B138'; c.lineWidth = 5; c.beginPath(); c.arc(p.x, p.y, d && d.n === 'g0' ? 18 : 14 + Math.sin(A.u * 3) * 1, 0, 7); c.stroke(); run = .1; } c.restore();
  });
  const T = tall(), sm = (t) => `<small>${t}</small>`; nm('cv', { x: gX(T ? 9 : 17), y: gY(27) }, sm(S.g === 'g1' && S.eq !== 1 ? '기온에 따른 최대 수증기량' : '포화 수증기량 곡선'), 0);
}
const hide = () => { [DOM, BWL, THM, PLT, CGP].forEach((m) => { m.visible = false; }); };
/* 덮개 안쪽 면에 맺힌 물방울 */
const wall = (n, y0, k = 1) => { for (let i = 0; i < n; i++) { const u = U_[i + 20], an = u[0] * 6.283, y = y0 + u[1] * 2.6; DRP.put(Math.cos(an) * 2.24, y, Math.sin(an) * 2.24, (.03 + u[2] * .05) * k, (.04 + u[2] * .07) * k); } };
/* 덮개 속 물 분자: 수면에서 튀어나와(증발) 공기 속을 돌아다니다가 수면에 닿아 물로 돌아감(응결). 기온이 높을수록 빠름. 1개 = 1 g/kg */
function mols(dt, sf) {
  const M = A.M, n = Math.round(S.w), v0 = .75 + (S.T + 10) * .022, R = R_, dir = (m, v) => { const a = R() * 6.283, e = R() * 1.6 - .8, c = Math.sqrt(1 - e * e); m.v = [Math.cos(a) * c * v, e * v, Math.sin(a) * c * v]; };
  if (!A.mi) { A.mi = 1; while (M.length < n) { const p = airP(M.length, sf + .3), m = { p: [...p], k: 0, t: 0 }; dir(m, v0); M.push(m); } }
  if (!shell.locked) { A.ev += dt * KE * ws(S.T); A.cn += dt * KE * S.w; const f = M.filter((m) => m.k !== 2).length; if (f < n - 1) A.ev += dt * 3; if (f > n + 1) A.cn += dt * 3; }
  while (A.ev >= 1) { A.ev--; const a = R() * 6.283, r = Math.sqrt(R()) * .95; if (M.length < 78) M.push({ p: [Math.cos(a) * r, sf, Math.sin(a) * r], k: 1, t: 0, v: [(R() - .5) * .5, v0 * 1.1, (R() - .5) * .5] }); }
  while (A.cn >= 1) { A.cn--; const c = M.filter((m) => m.k === 0).sort((a, b) => a.p[1] + Math.hypot(a.p[0], a.p[2]) - b.p[1] - Math.hypot(b.p[0], b.p[2]))[0]; if (c) { c.k = 2; const a = R() * 6.283, r = Math.sqrt(R()) * .9, q = [Math.cos(a) * r - c.p[0], sf - c.p[1], Math.sin(a) * r - c.p[2]], l = Math.hypot(...q) || 1; c.v = q.map((e) => e / l * v0 * 1.2); } }
  for (const m of M) { m.t += dt; const l = Math.hypot(...m.v) || 1, k = (m.k === 2 ? 1.2 : 1) * v0 / l; for (let i = 0; i < 3; i++) m.p[i] += m.v[i] * k * dt; const p = m.p, y = p[1], Rm = y > 2.9 ? 1.95 - (y - 2.9) : 2.02, r = Math.hypot(p[0], p[2]); if (m.k === 1 && m.t > 1) m.k = 0;
    if (r > Rm) { const nx = p[0] / r, nz = p[2] / r, vn = m.v[0] * nx + m.v[2] * nz; if (vn > 0) { m.v[0] -= 2 * vn * nx; m.v[2] -= 2 * vn * nz; } p[0] = nx * Rm; p[2] = nz * Rm; } if (y > 3.65) { p[1] = 3.65; m.v[1] = -Math.abs(m.v[1]); } if (m.k !== 2 && m.k !== 1 && y < sf + .2) { p[1] = sf + .2; m.v[1] = Math.abs(m.v[1]) + .1; }
    MOL.put(p[0], p[1], p[2], .105); if (m.k === 1) UPA.put(p[0], p[1] + .27, p[2], .075, .09); if (m.k === 2) DNA.put(p[0], p[1] - .27, p[2], .075, .09, Math.PI); }
  A.M = M.filter((m) => !(m.k === 2 && m.p[1] <= sf + .02));
}
function s1(V_, d, dt) {
  const T = tall(); if (!shell.locked) vapor(dt); hide(); DOM.visible = BWL.visible = THM.visible = true; if (!(d && d.n === 'd0')) { const t = S.dm ? 0 : DX; if (Math.abs(A.dx - t) > .01) { A.dx = damp(A.dx, t, 9, dt); live = Math.max(live, .1); } } const lift = d && d.n === 'd0' ? clamp(3.6 - Math.abs(A.dx) * .2, .3, 1.4) * 0 + .9 : 0; A.ly = damp(A.ly || 0, lift, 10, dt); if (Math.abs((A.ly || 0) - lift) > .005) live = Math.max(live, .1); DOM.position.set(A.dx, .02 + A.ly, 0); DOM.y.visible = !S.dm && !Q() && !shell.locked; THM.set(clamp((S.T + 15) / 55, 0, 1));
  BWL.lv = .62 - (S.w - W0) * .006; const s = ws(S.T), sf = .05 + BWL.lv, nE = Math.max(1, Math.round(s / 2.4)), nC = S.dm ? Math.round(S.w / 2.4) : 1, k = A.dx * 0; if (S.dm) { mols(dt, sf); if (S.w > s + .3) nm('ov', at(0, 4.75, 0), '수증기가 물로 변해 수증기량이 줄어들고 있어요', 0); }
  if (!S.dm) for (let i = 0; i < nE; i++) { const u = U_[i + 60], ph = A.u * .42 + i * .618, t = ph % 1, c = Math.floor(ph), an = (u[0] + c * .381) * 6.283, r = Math.sqrt((u[1] + c * .271) % 1) * .98, x = Math.cos(an) * r + k, z = Math.sin(an) * r, y = sf + t * 1.15, q = Math.min(1, t * 6, (1 - t) * 6); MOL.put(x, y, z, .105 * q); UPA.put(x, y + .27, z, .075 * q, .09 * q); }
  if (!S.dm) for (let i = 0; i < nC; i++) { const u = U_[i + 100], ph = A.u * .42 + i * .618 + .3, t = ph % 1, c = Math.floor(ph), an = (u[0] + c * .381) * 6.283, r = Math.sqrt((u[1] + c * .271) % 1) * .98, x = Math.cos(an) * r, z = Math.sin(an) * r, y = sf + (1 - t) * 1.15, q = Math.min(1, t * 6, (1 - t) * 6); MOL.put(x, y, z, .105 * q); DNA.put(x, y - .27, z, .075 * q, .09 * q, Math.PI); } run = .1;
  const ov = S.dm ? Math.max(0, S.w - s) : 0; A.fg = damp(A.fg, clamp(ov / 5, 0, 1), ov > .3 ? 2.5 : .35, dt); if (A.fg > .02) wall(Math.round(A.fg * 130), .7, .6 + A.fg * .5);
  nm('T', at(-1.62, 2.75, -.55), `<b style="font-size:18px">${tS(S.T)} °C</b>`, -16); if (!S.dm && !d) nm('dm', at(DX, 0, 2.4), '유리 덮개', 12); if (!S.dm) nm('bw', at(0, 0, 1.4), '물이 담긴 그릇', 12);
  if (S.dm && !Q()) { nm('up', at(1.7, sf + 1.5, .9), '<span style="color:#C2402D">↑ 증발(물 → 수증기)</span>', 0); nm('dn', at(1.7, sf + .75, .9), '<span style="color:#2A6FC4">↓ 응결(수증기 → 물)</span>', 0); }
  bars([['지금 수증기량', S.w, 36, BLU, gk(S.w)], [S.eq === 1 ? '포화 수증기량' : '최대 수증기량', s, 36, RED, gk(s)], ['증발하는 양', s, 36, '#E2503C', f1(KE * s) + '개/초'], ['응결하는 양', S.w, 36, '#2A6FC4', f1(KE * S.w) + '개/초']]);
  graph(V_, d, { pt: [S.T, S.w] }); if (slOn()) { slid(V_, '−10 °C', '35 °C'); nm('sl', { x: slG().x, y: slG().y - 50 }, `기온 <b>${tS(S.T)} °C</b>`, 0); } btns(V_);
}
function s2(V_, d) {
  hide(); DOM.visible = PLT.visible = THM.visible = true; DOM.position.set(0, PLH, 0); DOM.y.visible = false; THM.position.y = .34; THM.set(clamp((S.px + 15) / 55, 0, 1)); const n = Math.round(S.pw), s = ws(S.px), sh_ = jok() || S.j > 4; for (let i = 0; i < n; i++) { const p = airP(i, .6); MOL.put(p[0], p[1], p[2], .105); } if (sh_) for (let i = 0; i < Math.round(s) - n; i++) { const p = airP(i + 60, .6); GHO.put(p[0], p[1], p[2], .115); } run = .1;
  if (S.j < 5) { const c = JC[S.j]; nm('jc', jcP(), `공기 (${c[0]}) &nbsp;기온 <b>${c[1]} °C</b> · 수증기량 <b>${c[2]} g/kg</b>`, 0); } nm('T', at(-1.62, 2.95, -.55), `<b style="font-size:18px">${tS(S.px)} °C</b>`, -16);
  graph(V_, d, { pt: [S.px, S.pw] }); if (!Q()) { const p = hP(), up = p.y > gfP().y + 90, st = S.j > 4 ? (Math.abs(s - S.pw) < .25 ? ' · 포화' : S.pw < s ? ' · 불포화' : ' · 더 포함할 수 없어요') : ''; nm('pt', { x: clamp(p.x, gfP().x + 110, gfP().x + gfP().w - 110), y: p.y + (up ? -44 : 44) }, `<small><b>${tS(S.px)} °C, ${S.pw} g/kg${st}</b></small>`, 0); }
  if (sh_) nm('gh', at(0, .1, 2.8), Math.round(s) > n ? `이 기온의 포화 수증기량 <b>${gk(s)}</b>${tall() ? '<br>' : ' · '}더 포함할 수 있는 양 <b>${gk(s - S.pw)}</b>` : `이 기온의 포화 수증기량 <b>${gk(s)}</b>`, 8);
  if (!(tall() && Q())) tag('tb', tbP(), 'name', tb(thd(['공기', '수증기량(g/kg)', '기온(°C)', '상태']) + JC.map((c, i) => `<tr>${td(`(${c[0]})`, i === S.j ? 'background:#E4F1EA' : '')}${td(c[2])}${td(c[1])}${td(i < nJ() ? B_(Math.abs(ws(c[1]) - c[2]) < .01 ? '포화' : '불포화') : '&nbsp;')}</tr>`).join(''), 14).replaceAll('padding:4px', 'padding:1px')); btns(V_);
}
function s3(V_, d) {
  const T = tall(), w = vap3(), c = con3(), Td = dewPoint(S.W); hide(); DOM.visible = PLT.visible = THM.visible = true; DOM.position.set(0, PLH, 0); DOM.y.visible = false; THM.position.y = .34; THM.set(clamp((S.t3 + 15) / 55, 0, 1)); for (let i = 0, n = Math.round(w); i < n; i++) { const p = airP(i, .6); MOL.put(p[0], p[1], p[2], .105); } run = .1;
  if (S.mk && S.t3 <= Td + 1e-6) { const n = Math.round(8 + c * 9); wall(n, .5, .75 + c * .025); for (let i = 0; i < n * .5; i++) { const u = U_[i + 200], r = Math.sqrt(u[0]) * 2.1, an = u[1] * 6.283; DRP.put(Math.cos(an) * r, PLH + .02, Math.sin(an) * r, (.06 + u[2] * .08) * (.7 + c * .03), .035); } }
  nm('T', at(-1.62, 2.95, -.55), `<b style="font-size:18px">${tS(S.t3)} °C</b>`, -16); nm('kg', at(0, 4.75, 0), '공기 1 kg', 0); if (!Q() && !PC()) nm('pl', at(2.5, .1, 1.9), '냉각 판', 0);
  const pa = []; for (let t = S.a0; t > S.t3; t -= .5) pa.push([t, Math.min(S.W, ws(t))]); pa.push([S.t3, w]); graph(V_, d, { pt: [S.t3, w], path: pa, vl: [S.t3, S.W], ...(S.mk ? { dew: Td } : {}) }); if (gfP().h) { if (S.mk) nm('dw', { x: clamp(gX(Td), gfP().x + 90, gfP().x + gfP().w - 90), y: gY(0) - 24 }, `<small>이슬점 <b>${f1(Td)} °C</b></small>`, 0); if (!Q()) { const p = hP(); nm('pt', { x: clamp(p.x, gfP().x + 120, gfP().x + gfP().w - 120), y: p.y - 44 }, `<small>처음 공기 <b>${S.a0} °C, ${S.W} g/kg</b></small>`, 0); } }
  if (!PC()) bars([['공기 속 수증기', w, S.W, BLU, `${f1(w)} g`], ['맺힌 물', S.cg === 2 ? c : 0, S.W, '#8CC7EA', S.cg === 2 ? `${f1(S.W - +w.toFixed(1))} g` : c > .05 ? '? g' : '0.0 g']], `<div style="font-size:15px;color:#54655D;padding-top:4px;border-top:1px solid #DCE5E0">두 양의 합 <b style="color:#20312A">${f1(S.W)} g</b>(처음 수증기량)</div>`);
  if (!Q()) tag('tb', tbP(), 'name', tb(thd(['처음 기온', '수증기량', '이슬점']) + (S.log.length ? S.log : [null]).map((l) => (l ? `<tr>${td(l[0] + ' °C')}${td(l[1] + ' g/kg')}${td(B_(f1(l[2]) + ' °C'))}</tr>` : `<tr>${td('&nbsp;')}${td('')}${td('')}</tr>`) ).join(''), 14).replaceAll('padding:4px', 'padding:2px'));
  if (slOn()) { slid(V_, '−10 °C', '35 °C'); nm('sl', { x: slG().x, y: slG().y - 50 }, `지금 기온 <b>${tS(S.t3)} °C</b>`, 0); } btns(V_);
}
function s4(V_, d, dt) {
  hide(); CGP.visible = true; const fre = !Q() && !PC() && !shell.locked, lf = PCk() === 'lf' || full(S.lf); GRS.visible = lf; TRY.position.set(0, 0, CZ); if (S.cs >= 0) { if (A.cg < 1) { A.cg = Math.min(1, A.cg + dt / 3.2); run = .1; if (A.cg >= 1 && !S.cd[S.cs]) { S.cd[S.cs] = 1; sound.chime(); talk(); push(); } } }
  CAN.forEach((g, i) => { const dr = d && d.n === 'k' + i; if (dr) { const q = lab.pick(d.x, d.y, CZ); g.position.set(q.x, Math.max(.05, q.y - 1.2), CZ); } else g.position.set(i === S.cs ? 0 : CHX(i), i === S.cs ? .14 : 0, CZ); g.y.visible = fre && (!d || dr) && i !== S.cs; if (!Q() && !PC() || i === S.cs) nm('k' + i, at(g.position.x, g.position.y - .05, CZ + .75), `<b>${CT[i]} °C</b>`, 10); });
  if (S.cs >= 0 && !(d && d.n === 'k' + S.cs)) { const c = Math.max(0, 14 - ws(CT[S.cs])), k = A.cg, n = Math.round(c * 16 * k); for (let i = 0; i < n; i++) { const u = U_[i + 10], an = u[0] * 6.283, y = .3 + u[1] * 2; DRP.put(Math.sin(an) * (CR + .01), .14 + y, CZ + Math.cos(an) * (CR + .01), (.02 + u[2] * .035) * (.5 + k * .5), (.03 + u[2] * .05) * (.5 + k * .5)); } }
  if (lf) { LFS.forEach((c, i) => [.45, .66, .85].forEach((t, k) => { const p = c.getPoint(t + U_[i][k] * .1), q = .05 + U_[i][3 + k] * .05; DRP.put(4.1 + p.x, p.y + .05, .2 + p.z, q); })); nm('gr', at(4.1, 0, 1.4), '새벽의 풀잎', 12); }
  nm('ai', tall() ? { x: W.W / 2, y: at(0, 4.35, 0).y } : { x: 270, y: 200 }, '캔 주위의 공기: 기온 <b>30 °C</b> · 수증기량 <b>14 g/kg</b>', 0);
  const t = S.cs >= 0 ? 30 - (30 - CT[S.cs]) * A.cg : 30, pa = []; for (let q = 30; q > t; q -= .5) pa.push([q, Math.min(14, ws(q))]); pa.push([t, Math.min(14, ws(t))]); graph(V_, d, { pt: pa[pa.length - 1], path: pa, dew: 20 }); if (gfP().h) nm('dw', { x: gX(20), y: gY(0) - 24 }, '<small>이슬점 <b>20.0 °C</b></small>', 0);
  if (S.cs >= 0 && !PC() && !(tall() && Q())) nm('cx', tall() ? { x: W.W / 2, y: at(0, 4.35, 0).y + 38 } : { x: W.W - 241, y: gfP().y + gfP().h + 40 }, '캔에 닿은 공기는 캔의 온도까지 냉각돼요', 0); btns(V_);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt; INS.forEach((m) => { m.k = 0; });
  const md = S.g + (Q() || '') + PCk() + S.dm; if (md !== mdk) { mdk = md; live = 1; }
  if (S.g !== 'g1') THM.position.y = .34; else THM.position.y = .06; frame(); ({ g1: s1, g2: s2, g3: s3, g4: s4 })[S.g](V_, d, dt * TS); INS.forEach((m) => { m.count = m.k; m.visible = m.k > 0; m.instanceMatrix.needsUpdate = true; });
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, doP, bwP, slP, hP, caP, trP, bP, gp: (T, w) => ({ x: gX(T), y: gY(w) }) } };   // 자동 점검용
