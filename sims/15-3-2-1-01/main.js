// 복사 평형과 온실 효과 — ① 컵의 복사 평형 ② 거리와 색 ③ 지구의 복사 평형 ④ 온실 기체와 온난화 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
/* ① 컵: 온도 T0 = 20 °C, 시간 상수 4분, 흡수율 검은색 1·흰색 0.4 */
const T0 = 20, TAU = 4, ab = (d = S.d, w = S.wh) => (w ? .4 : 1) * (30 / d) ** 2, f1 = (v) => v.toFixed(1).replace('-', '−'), DR = (d) => -3.2 + .55 + d * .15;
/* ③④ 지구: g = 온실 기체 양(1 = 지금). 평형 기온과 우주로 방출하는 양(태양 복사 에너지 100 기준) */
const TQ = (g = S.at ? S.gh / 100 : 0) => -18 + 33 * Math.log(1 + 50 * g) / Math.log(51), SF = (T) => 70 * ((T + 273) / 255) ** 4, OU = (T = S.E, g) => { const q = TQ(g); return SF(T) * 70 / SF(q); };
const QZ = {
  bl: { t: ['둘 다 0이 된다', '흡수하는 양이 더 많다', '두 양이 같다'], a: 2, w: ['막대가 없어졌나요? 막대의 길이를 봐요', '흡수하는 양이 더 많으면 온도가 계속 올라가요', ''] },
  em: { t: ['30', '70', '100'], a: 1, w: ['30은 반사되어 바로 우주로 나간 양이에요', '', '지구가 흡수한 양은 얼마인가요?'] },
  gr: { t: ['대기가 지표면에 에너지를 되돌려서', '태양이 에너지를 더 많이 보내서', '지표면이 에너지를 방출하지 않아서'], a: 0, w: ['', '태양 복사 에너지는 대기가 없을 때도 100이에요', '온도가 있는 물체는 모두 복사 에너지를 방출해요'] },
  im: { t: ['흡수 = 방출', '흡수 < 방출', '흡수 > 방출'], a: 2, w: ['두 막대의 길이를 견주어 봐요', '두 막대의 길이를 견주어 봐요', ''] },
};
const fresh = () => ({ g: 'g1', d: 30, wh: 0, on: 0, t: 0, T: T0, fin: 0, pts: [[0, T0]], runs: [], ff: 0, r0: 0, bl: -1, of: 0, r1: 0, r2: 0, cp: [0, 0], em: -1, at: 1, gh: 100, E: 15, no: 0, gr: -1, im: -1, nb: 0, wm: [0, 0], ls: 0 });
/* d: 거리(cm), wh: 흰색 컵, on: 가열, t: 잰 시간(분), T: 컵 속 온도, fin: 20분 잼, runs: 끝난 실험, ff: 빨리 감기, r0·r1·r2: 30 cm 검은색·다른 거리·흰색으로 잼, of: 끄고 식는 것을 봄 / at: 대기, gh: 온실 기체(%), E: 지구 평균 기온, no: 대기 없는 평형을 봄, nb: 온실 기체가 많을 때의 평형을 봄, ls: 다시 줄여 봄 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, gx: DR(S.d), h: [], ht: 0, am: S.at, pk: -1 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), cup = () => S.g === 'g1' || S.g === 'g2', eqE = () => Math.abs(70 - OU()) < .5 && Math.abs(S.E - TQ()) < .35, hold = () => S.g === 'g4' && S.gh > 100 && S.im !== 2;
const PCS = { cp: { N: ['가까울수록 일정해진 온도는', '흰색 컵의 온도는 검은색 컵보다'], C: ['높다', '낮다', '같다'], a: [0, 1], w: ['거리가 다른 두 실험의 온도를 표에서 견주어 봐요', '흰색 컵은 복사 에너지를 적게 흡수해요. 표의 온도를 봐요'] }, wm: { N: ['새로운 복사 평형에서 흡수와 방출은', '지구의 평균 기온은 전보다'], C: ['낮다', '같다', '높다'], a: [1, 2], w: ['두 막대의 길이를 견주어 봐요', '그래프에서 15 °C 점선과 견주어 봐요'] } };
const PCk = () => (S.g === 'g2' && S.r1 && S.r2 && S.fin && !full(S.cp) ? 'cp' : S.g === 'g4' && S.nb && !full(S.wm) ? 'wm' : ''), PC = () => { const k = PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => { if (kit.d && kit.d.n[0] !== 'c') return null; const k = S.g === 'g1' ? (S.r0 && S.bl !== 2 ? 'bl' : '') : S.g === 'g3' ? (S.em !== 1 ? 'em' : S.no && S.gr !== 0 ? 'gr' : '') : S.g === 'g4' ? (S.gh >= 200 && S.im !== 2 ? 'im' : '') : ''; return k ? [k, k] : null; }, done = { g1: () => !!S.of, g2: () => full(S.cp), g3: () => S.gr === 0, g4: () => !!S.ls };
const qH = (i) => { const w = tall() ? 480 : 360; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 260 : 290), y: W.H - (tall() ? 172 : 122), w: 230, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? 236 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - 26, h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));

/* ───────── 에너지 알갱이의 흐름 ───────── */
const FW = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 14, 10), MM(0xffffff, { toneMapped: false }), 260), DM = new THREE.Object3D(), CL = new THREE.Color(); FW.frustumCulled = false; lab.add(FW); let nf = 0;
function flow(p, q, v, col, sp = 1, wv = .13, s = 1) { const n = Math.round(v / 6), dx = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...dx), nx = -dx[1] / l, ny = dx[0] / l; if (n) run = .1; CL.setHex(col); for (let i = 0; i < n && nf < 260; i++) { const t = ((i / n + A.u * .32 * sp) % 1 + 1) % 1, w = Math.sin(t * l * 5) * wv; DM.position.set(p[0] + dx[0] * t + nx * w, p[1] + dx[1] * t + ny * w, p[2] + dx[2] * t); DM.scale.setScalar(s * Math.min(1, t * 8, (1 - t) * 8)); DM.updateMatrix(); FW.setMatrixAt(nf, DM.matrix); FW.setColorAt(nf++, CL); } }
/* 화살표: 굵기가 에너지의 양 */
const arr = (c) => { const g = GP(), M = fl(c, { transparent: true, opacity: .5, depthWrite: false }), s = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24), M), h = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 28), M); g.add(s, h); g.set = (p, q, r) => { const d = new V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), k = Math.min(l * .5, r * 2.6); g.visible = r > .01; g.position.set(...p); g.quaternion.setFromUnitVectors(upV, d.normalize()); s.scale.set(r, l - k, r); s.position.y = (l - k) / 2; h.scale.set(r * 1.9, k, r * 1.9); h.position.y = l - k / 2; }; return g; };

/* ───────── ①② 실험대 ───────── */
const T1 = GP(), CX = -3.2, CH = 1.75; lab.add(T1); { const t = rbc(16.5, .3, 7.6, .14, WOOD); t.position.set(.2, -.15, .7); T1.add(sh(t)); const rg = new THREE.Mesh(new THREE.TorusGeometry(1.15, .06, 12, 48), BLK); rg.rotation.x = Math.PI / 2; rg.position.set(CX, CH - .08, 0); T1.add(sh(rg)); for (let i = -4; i <= 4; i++) { const k = i * .25, l = Math.sqrt(1.32 - k * k); [[[CX + k, CH - .03, -l], [CX + k, CH - .03, l]], [[CX - l, CH - .03, k], [CX + l, CH - .03, k]]].forEach(([p, q]) => { const m = bar(.018, 0x8C989D); seg(m, p, q); T1.add(m); }); } [0, 1, 2].forEach((i) => { const an = i * 2.094 + .5, l = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 14), BLK); seg(l, [CX + Math.cos(an) * 1.15, CH - .08, Math.sin(an) * 1.15], [CX + Math.cos(an) * 1.5, 0, Math.sin(an) * 1.5]); T1.add(sh(l)); });
  const r = rbc(8.4, .06, .8, .03, fl(0xF6EFD8)); r.position.set(CX + .55 + 4.2, .04, 2.1); T1.add(sh(r)); for (let i = 0; i <= 50; i += 5) { const m = bar(.014, 0x33453D); seg(m, [DR(i), .085, 1.75], [DR(i), .085, i % 10 ? 1.95 : 2.08]); T1.add(m); } }
const can = (w) => { const g = GP(), M = fl(w ? 0xF4F6F5 : 0x1F2427, { metalness: .3, roughness: .45 }), b = mesh(new THREE.CylinderGeometry(.78, .78, 1.6, 56), M, 0, .8), l = mesh(new THREE.CylinderGeometry(.82, .82, .12, 56), M, 0, 1.66), k = mesh(new THREE.TorusGeometry(.8, .03, 10, 56), M, 0, .06); k.rotation.x = Math.PI / 2; g.add(sh(b), sh(l), sh(k)); g.y = ring(1.02, .05); g.y.rotation.x = Math.PI / 2; g.y.position.y = .05; g.add(g.y); T1.add(g); return g; }, CAN = [can(0), can(1)], SP = [-6.1, 0, 2.6];
{ const p = mesh(new THREE.CylinderGeometry(.06, .06, 1.5, 16), steel, CX, CH + 2.3), h = rbc(.8, .5, .3, .08, fl(0xE4EAEC)); h.position.set(CX, CH + 3.2, 0); T1.add(sh(p), sh(h)); }
const LMP = GP(), GLO = mesh(new THREE.CircleGeometry(.72, 40), MM(0xFF8A3C, { toneMapped: false })); { const b = mesh(new THREE.CylinderGeometry(1, 1.1, .22, 48), BLK, 1.5, .11), p = mesh(new THREE.CylinderGeometry(.09, .09, 3.5, 18), steel, 1.5, 1.8), s = mesh(lathe([[.2, 0], [.35, .1], [.95, 1.1], [1, 1.14], [.93, 1.14], [.32, .18], [.2, .1]], 56), fl(0xE07A2E)), n = mesh(new THREE.CylinderGeometry(.24, .24, .6, 28), BLK, 1.35, CH + .85); s.rotation.z = Math.PI / 2; s.position.set(1.14, CH + .85, 0); n.rotation.z = Math.PI / 2; GLO.rotation.y = -Math.PI / 2; GLO.position.set(.25, CH + .85, 0); LMP.add(sh(b), sh(p), sh(s), sh(n), GLO); LMP.y = ring(1.3, .05); LMP.y.rotation.x = Math.PI / 2; LMP.y.position.set(1.5, .06, 0); LMP.add(LMP.y); T1.add(LMP); const L_ = LMP.l = new THREE.PointLight(0xFF9A4A, 0, 9, 1.6); L_.position.set(-.4, CH + .85, 0); LMP.add(L_); }

/* ───────── ③④ 지구 ───────── */
const T2 = GP(), EC = [.6, 0, 0], ER = 2.75, AR = 3.45; lab.add(T2); const BG = [new THREE.Color(0xE9EFF0), new THREE.Color(0x0E1A33)]; const BM = new THREE.TextureLoader().load(new URL('../../lib/assets/earth/blue-marble.webp', import.meta.url).href, () => { live = 1; }); BM.colorSpace = THREE.SRGBColorSpace; const EAR = mesh(new THREE.SphereGeometry(ER, 80, 56), new THREE.MeshStandardMaterial({ map: BM, roughness: .75 }), ...EC), ATM = mesh(new THREE.SphereGeometry(AR, 72, 48), new THREE.MeshBasicMaterial({ color: 0x8CCBF2, transparent: true, opacity: .2, depthWrite: false }), ...EC), HOT = mesh(new THREE.SphereGeometry(ER * 1.004, 60, 40), MM(0xFF5A2A, { transparent: true, opacity: 0, depthWrite: false }), ...EC), ICE = mesh(new THREE.SphereGeometry(ER * 1.003, 60, 40), MM(0xEAF6FF, { transparent: true, opacity: 0, depthWrite: false }), ...EC); EAR.rotation.set(.35, 2.5, 0); ATM.renderOrder = 3; T2.add(EAR, HOT, ICE, ATM);
const SUN = GP(), SX = [-8.2, 3.4, 0]; { const b = mesh(new THREE.SphereGeometry(1.15, 48, 32), MM(0xFFD25A, { toneMapped: false })), g = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 10, 64, 64, 64); q.addColorStop(0, 'rgba(255,220,120,.9)'); q.addColorStop(1, 'rgba(255,180,60,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, toneMapped: false })); g.scale.setScalar(5); SUN.add(g, b); SUN.position.set(...SX); T2.add(SUN); }
const AIN = arr(0xF6C445), ARE = arr(0xF6C445), AEM = arr(0x57B8F5), ABK = arr(0xFF8A5A), AUP = arr(0x57B8F5); T2.add(AIN, ARE, AEM, ABK, AUP); const eP = (an, r, z = 0) => [EC[0] + Math.cos(an) * r, EC[1] + Math.sin(an) * r, z];
const gas = (y) => { const g = GP(), M = fl(y ? 0x9AA5AB : 0xC9D6DC, { roughness: .8 }); [[-.26, 0, .28], [.24, .02, .3], [0, .16, .32], [0, -.08, .28]].forEach(([x, q, r]) => g.add(mesh(new THREE.SphereGeometry(r, 20, 14), M, x, q))); g.y = ring(.62, .05); g.add(g.y); T2.add(g); return g; }, GAS = Array.from({ length: 8 }, (_, i) => gas(i > 3)), GSP = gas(1), GS0 = [-6.3, -1.8, .6], gA = (i) => { const k = [90, 58, 122, 28, 152, 74, 106, 43, 137, 12][i] * Math.PI / 180; return eP(k, (ER + AR) / 2 + .02, .5); };
const CHM = GP(); { [-.55, .35].forEach((x, i) => { const c = mesh(new THREE.CylinderGeometry(.2, .3, 1.3 + i * .3, 28), fl(0xB5644A), x, .65 + i * .15); CHM.add(sh(c)); }); const b = rbc(2, .7, 1, .06, fl(0x7D8A91)); b.position.set(0, .3, .3); CHM.add(sh(b)); CHM.position.set(-6.3, -4.6, 0); T2.add(CHM); }

/* ───────── 자리 ───────── */
const P3 = (v, d = 0) => at(v[0], v[1] + d, v[2] || 0), lmP = (d = S.d) => at(DR(d) + 1.1, CH + .85, 0), spP = () => P3(SP, .8), cuP = () => at(CX, CH + .8, 0), gsP = () => P3(GS0), gaP = (i) => P3(gA(i)), erP = () => P3(EC), topP = () => ({ x: erP().x, y: W.top + (tall() ? 380 : 120) }), nG = () => Math.round(S.gh / 25);
const BT = () => { if (Q() || PC()) return []; if (cup()) return [['n1', S.on ? '가열 장치 끄기' : '가열 장치 켜기', S.on], ['n2', '빨리 감기', S.ff], ...(S.t ? [['n3', '처음부터 재기']] : [])]; if (S.g === 'g3') return [['n4', S.at ? '대기 없애기' : '대기 되돌리기']]; return []; };
const bP = (n) => { const L = BT(), i = Math.max(0, L.findIndex((b) => b[0] === n)); return { x: (tall() ? W.W / 2 : (W.W - 350) / 2) + (i - ((L.length || 1) - 1) / 2) * 184, y: W.H - (tall() ? 54 : 34), w: 170, h: 46 }; };
const gfP = () => (tall() ? { x: 28, y: W.top + 88, w: W.W - 56, h: S.g === 'g1' || !(Q() || PCk() === 'cp') ? 172 : 0 } : { x: W.W - 356, y: W.top + 66, w: 340, h: S.g === 'g2' ? 204 : cup() ? 226 : 236 });
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), b0 = q ? (T ? 300 : 145) : p ? (T ? 260 : 200) : 0, F = (f, b, pi, tp, rr = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - rr, h: h - t - b - tp }, { snap, pitch: pi });
  if (cup()) return F({ x: -.3, y: 2.35, z: .6, w: T ? 14.4 : 14.6, h: 6.6 }, b0 || (T ? 100 : 62), .24, T ? (S.g === 'g2' ? 248 + gfP().h : 340) : 40, T ? 0 : 340);
  F({ x: -1.2, y: T ? .15 : -.2, z: 0, w: T ? 16.6 : 16.4, h: T ? 10.2 : 9.4 }, b0 || (T ? 100 : 62), .02, T ? gfP().y - t + gfP().h + 80 : 40, T ? 0 : 340);
}
W.onSize = () => { lab.y0 = 0; lab.yaw = 0; frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), grH = (t) => look(() => ({ x: gfP().x + gfP().w / 2, y: gfP().y + 60 }), t), brH = (t) => look(() => ({ x: brP().x, y: brP().y + 20 }), t);
const mvL = (d) => H(() => lmP(), () => lmP(d), '가열 장치를 끌어 거리를 바꿔요'), cuH = () => H(spP, cuP, '컵을 끌어 삼발이 위의 컵과 바꿔요'), rnH = (ok, fx) => (S.t && !S.fin && !ok() ? btH('n3', '눌러서 처음부터 다시 재요') : !ok() ? fx() : S.t && !S.fin ? (S.on ? grH('20분이 될 때까지 온도를 살펴봐요') : btH('n1', '눌러서 가열 장치를 켜요')) : S.fin ? btH('n3', '눌러서 처음부터 다시 재요') : btH('n1', '눌러서 가열 장치를 켜요'));
const MISSIONS = [
  { id: 'run20', tab: 'g1', label: '20분', text: '검은색 컵을 30 cm 떨어진 가열 장치로 20분 동안 가열해 보세요. 온도가 계속 올라갈까요?', ok: () => !!S.r0, hint: () => rnH(() => S.d === 30 && !S.wh, () => (S.wh ? cuH() : mvL(30))) },
  { id: 'eq', tab: 'g1', label: '복사평형', text: '컵의 온도가 거의 일정해졌을 때, 컵이 흡수하는 에너지양과 방출하는 에너지양은 어떠한가요?', ok: () => S.bl === 2, hint: () => brH('두 막대의 길이를 견주어 봐요') },
  { id: 'heatOff', tab: 'g1', label: '끄기', text: '가열 장치를 끄면 컵의 온도와 두 에너지양이 어떻게 변할까요? 꺼 보세요', ok: () => !!S.of, hint: () => (!S.on && S.T > 21 ? grH('온도가 어떻게 변하는지 봐요') : S.on ? btH('n1', '눌러서 가열 장치를 꺼요') : btH('n1', '먼저 가열 장치를 켜서 컵을 데워요')) },
  { id: 'far', tab: 'g2', label: '거리', text: '검은색 컵은 그대로 두고, 가열 장치의 거리를 바꾸어 20분 동안 재어 보세요', ok: () => !!S.r1, hint: () => rnH(() => S.d !== 30 && !S.wh, () => (S.wh ? cuH() : mvL(S.d > 40 ? 30 : 45))) },
  { id: 'white', tab: 'g2', label: '흰색컵', text: '흰색 컵으로 바꾸어, 검은색 컵과 같은 거리에서 20분 동안 재어 보세요', ok: () => !!S.r2, hint: () => rnH(() => !!S.wh && blk(), () => (S.wh ? mvL(30) : cuH())) },
  { id: 'compare', tab: 'g2', label: '조건비교', text: '실험 결과를 견주어 정리해 보세요', ok: () => full(S.cp), hint: () => (S.fin ? look(() => ({ x: tbP().x, y: tbP().y + 30 }), '표에서 일정해진 온도를 견주어 봐요') : grH('재던 실험이 끝날 때까지 기다려요')) },
  { id: 'emit', tab: 'g3', label: '지구방출', text: '지구는 태양 복사 에너지 100 가운데 30을 반사하고 70을 흡수해요. 온도가 일정할 때 지구가 방출하는 에너지는 얼마일까요?', ok: () => S.em === 1, hint: () => look(erP, '컵이 복사 평형일 때 두 양이 어땠는지 떠올려 봐요') },
  { id: 'noAir', tab: 'g3', label: '대기없음', text: '지구에 대기가 없다면 평균 기온은 어떻게 될까요? 대기를 없애 보세요', ok: () => !!S.no, hint: () => (S.at ? btH('n4', '눌러서 대기를 없애요') : grH('기온이 일정해질 때까지 기다려요')) },
  { id: 'green', tab: 'g3', label: '온실효과', text: '대기가 있을 때 지구의 평균 기온이 더 높은 까닭은 무엇일까요?', ok: () => S.gr === 0, hint: () => look(erP, '지표면이 방출한 에너지는 대기를 만나면 어떻게 될까요?') },
  { id: 'addGas', tab: 'g4', label: '온실기체', text: '화석 연료를 태우면 이산화 탄소가 나와요. 온실 기체를 대기로 끌어 200 %까지 늘려 보세요', ok: () => S.gh >= 200 || S.im === 2, hint: () => H(gsP, () => gaP(Math.min(7, nG())), '온실 기체를 지구의 대기로 끌어 넣어요') },
  { id: 'moment', tab: 'g4', label: '늘린직후', text: '온실 기체가 막 늘어났을 때, 지구가 흡수하는 에너지와 우주로 방출하는 에너지를 견주어 보세요', ok: () => S.im === 2, hint: () => brH('두 막대의 길이를 견주어 봐요') },
  { id: 'newEq', tab: 'g4', label: '새평형', text: '기온이 어떻게 변하는지, 일정해질 때까지 지켜보세요', ok: () => !!S.nb, hint: () => (S.gh < 200 ? H(gsP, () => gaP(Math.min(7, nG())), '온실 기체를 대기로 끌어 넣어요') : grH('기온이 일정해질 때까지 기다려요')) },
  { id: 'warm', tab: 'g4', label: '정리', text: '새로운 복사 평형을 처음과 견주어 정리해 보세요', ok: () => full(S.wm), hint: () => grH('기온이 처음과 어떻게 다른지 봐요') },
  { id: 'less', tab: 'g4', label: '줄이기', text: '온실 기체를 대기 밖으로 끌어내 100 %로 줄이고, 기온이 어떻게 되는지 보세요', ok: () => !!S.ls, hint: () => (S.gh > 100 ? H(() => gaP(nG() - 1), () => { const p = gaP(nG() - 1); return { x: p.x + (p.x > erP().x ? 120 : -120), y: p.y - 90 }; }, '온실 기체를 지구 밖으로 끌어내요') : grH('기온이 일정해질 때까지 기다려요')) },
];
const GROUPS = [{ id: 'g1', tab: '1 컵의 온도', name: '컵의 복사 평형' }, { id: 'g2', tab: '2 거리와 색', name: '조건이 다른 복사 평형' }, { id: 'g3', tab: '3 지구', name: '지구의 복사 평형과 온실 효과' }, { id: 'g4', tab: '4 온난화', name: '온실 기체와 지구 온난화' }];
const shell = new StageShell({
  unit: '15-3-2-1-01', title: '복사 평형과 온실 효과', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ cupRunsDone: S.runs.length, earthTempC: +S.E.toFixed(1), ghg: S.gh }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);
const AB = () => (S.on ? 100 * ab() : 0), EM = () => 100 * (S.T - T0) / 14;
function push() {
  if (!shell.locked) window.SimBridge.setState({ mode: cup() ? 'cup' : 'earth', cupDistanceCm: S.d, cupColor: S.wh ? 'white' : 'black', heaterOn: !!S.on, cupTimeMin: +S.t.toFixed(1), cupTempC: +S.T.toFixed(1), cupAbsorb: Math.round(AB()), cupEmit: Math.round(EM()), cupRecords: S.pts.map((p) => `${p[0]}:${p[1].toFixed(1)}`).join(','), cupRuns: S.runs.map((r) => `${r.d}:${r.w ? 'white' : 'black'}:${r.p[r.p.length - 1][1].toFixed(1)}`).join(','), earthAtmosphere: !!S.at, ghgPercent: S.gh, earthTempC: +S.E.toFixed(1), earthAbsorb: 70, earthEmit: Math.round(OU()), earthEquilibrium: eqE() });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); if (g === 'g2' && S.g === 'g1' && (S.fin || S.of)) nw(); S.g = g; if (g === 'g4') { S.em = 1; S.gr = 0; S.no = 1; if (!S.at) { S.at = 1; S.E = 15; S.gh = 100; } } if (g === 'g3' && S.gh !== 100) { S.gh = 100; S.E = 15; } if (g === 'g2' && !S.runs.some((r) => r.d === 30 && !r.w)) S.runs.unshift({ d: 30, w: 0, p: Array.from({ length: 11 }, (_, i) => [i * 2, +(T0 + 14 * (1 - Math.exp(-i / 2))).toFixed(2)]) }); enter(); }
function enter() { document.body.classList.toggle('night', !cup()); W.size(); A = fr(); lab.y0 = 0; lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['흡수하는 복사 에너지양과 방출하는 복사 에너지양이 같아 온도가 일정한 상태를 <b>복사 평형</b>이라고 해요. 조건을 바꾸면 어떻게 될까요?', 'g2'], g2: ['흡수하는 양이 달라도 결국 복사 평형을 이뤄요. 다만 평형을 이루는 온도가 달라요. 지구는 어떨까요?', 'g3'], g3: ['대기가 지표면이 방출한 에너지의 일부를 흡수했다가 되돌려, 평균 기온이 높게 유지되는 것을 <b>온실 효과</b>라고 해요', 'g4'], g4: ['온실 기체가 많아져 지구의 평균 기온이 높아지는 현상을 <b>지구 온난화</b>라고 해요. 온실 기체를 줄이면 막을 수 있어요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
const blk = (d = S.d) => S.runs.some((r) => r.d === d && !r.w);
function nw() { S.t = 0; S.T = T0; S.fin = 0; S.on = 0; S.pts = [[0, T0]]; }
const busy = () => S.t > 0 && !S.fin, stop_ = () => { wrong(); hi({ x: cuP().x + 60, y: cuP().y - 130 }, '재는 중이에요. [처음부터 재기]를 누르고 바꿔요', 2800); };
/* 시간을 흐르게 하고 2분마다 기록 */
function heat(dt) {
  if (!S.on && S.T < T0 + .05) return; if (!S.on && !S.t) return; if (S.t >= 40 || (S.fin && S.on)) return; run = .1; let dm = dt * (S.ff ? 4.5 : 1.2); while (dm > 1e-6) { const nx = (Math.floor(S.t / 2 + 1e-6) + 1) * 2, s = Math.min(dm, nx - S.t), Tt = T0 + (S.on ? 14 * ab() : 0); S.T = Tt + (S.T - Tt) * Math.exp(-s / TAU); S.t += s; dm -= s; if (nx - S.t < 1e-6) { S.t = nx; S.pts.push([nx, +S.T.toFixed(2)]); sound.tick?.(.4); if (nx === 20 && !S.fin) { end20(); return; } push(); } }
  if (!S.on && !S.of && S.bl === 2 && S.g === 'g1' && A.pk > 0 && S.T < A.pk - 6) { S.of = 1; sound.chime(); talk(); push(); }
}
function end20() { S.fin = 1; if (S.pts.length === 11 && S.on) { S.runs = S.runs.filter((r) => r.d !== S.d || r.w !== S.wh); S.runs.push({ d: S.d, w: S.wh, p: S.pts.map((p) => [...p]) }); if (S.runs.length > 4) S.runs.splice(1, 1); if (S.d === 30 && !S.wh) S.r0 = 1; else if (S.g === 'g2' && !S.wh) S.r1 = 1; if (S.g === 'g2' && S.wh) { if (blk()) S.r2 = 1; else hi({ x: cuP().x + 60, y: cuP().y - 130 }, '검은색 컵과 같은 거리에서 재어야 색의 영향을 견줄 수 있어요', 4200); } } sound.chime(); talk(); push(); }
function earth(dt) {
  if (hold()) return; const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n; for (let i = 0; i < n; i++) S.E += 1.5 * (70 - OU()) * h; A.ht += dt; if (A.ht - (A.hl || 0) > .2) { A.hl = A.ht; A.h.push([A.ht, S.E]); if (A.h.length > 160) A.h.shift(); if (!eqE()) push(); run = .1; }
  if (eqE()) { if (!S.at && !S.no && S.g === 'g3') { S.no = 1; sound.chime(); talk(); push(); } if (S.g === 'g4' && S.gh >= 200 && S.im === 2 && !S.nb) { S.nb = 1; sound.chime(); talk(); push(); } if (S.g === 'g4' && S.gh <= 100 && full(S.wm) && !S.ls) { S.ls = 1; sound.chime(); talk(); push(); } }
}
function bt(n) { const i = +n[1]; if (i === 1) { S.on = S.on ? 0 : 1; if (S.on && S.fin && S.t > 20) nw(), S.on = 1; A.pk = S.on ? -1 : S.T; sound.click?.(); } else if (i === 2) { S.ff = S.ff ? 0 : 1; sound.tock(); } else if (i === 3) { nw(); sound.tock(); } else if (i === 4) { S.at = S.at ? 0 : 1; sound.whoosh(); } live = 1.2; }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  const b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b;
  if (cup()) return best([nr('w0', lmP(), 1.3, 1.5), nr('k0', spP(), 1, 1.1)]);
  if (S.g === 'g4') return best([nr('u0', gsP(), .85), ...GAS.map((_, i) => i < nG() && i >= 0 && nr('x' + i, gaP(i), .5))]); return null;
}
function grab(d) { live = .3; if (d && d.n === 'w0' && busy()) d.no = 1; }
function move(d) { live = .3; if (d.n === 'w0' && !d.no && !busy()) { const v = clamp(Math.round((lab.pick(d.x, d.y, 0).x - 1.1 - DR(0)) / .15 / 5) * 5, 20, 50); if (v !== S.d) { S.d = v; if (S.t) nw(); sound.tap(); } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1], nq = (p, rx, ry = rx) => Math.abs(d.x - p.x) < Math.max(56, lab.u * rx) && Math.abs(d.y - p.y) < Math.max(56, lab.u * ry); live = .8; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n === 'w0') { if (busy()) stop_(); else if (still) hi({ x: d.x, y: d.y - 110 }, '좌우로 끌어 컵과의 거리를 바꿔요', 2000); }
  else if (n === 'k0') { if (nq(cuP(), 1.8, 2)) { if (busy()) stop_(); else { S.wh = S.wh ? 0 : 1; nw(); sound.tock(); } } else hi({ x: d.x, y: d.y - 90 }, '삼발이 위까지 끌어요', 1800); }
  else if (n === 'u0') { const p = erP(), r = Math.hypot(d.x - p.x, d.y - p.y); if (r < lab.u * (AR + .9)) { if (S.gh >= 200) { wrong(); hi(topP(), '이 모형에서는 200 %까지 늘릴 수 있어요', 2200); } else { S.gh += 25; sound.tock(); } } else hi({ x: d.x + 40, y: d.y - 70 }, '지구의 대기까지 끌어요', 1800); }
  else if (n[0] === 'x') { const p = erP(), r = Math.hypot(d.x - p.x, d.y - p.y); if (r > lab.u * (AR + .45)) { S.gh = Math.max(0, S.gh - 25); sound.tock(); } else if (still) hi({ x: d.x, y: d.y - 70 }, '지구 밖으로 끌면 줄일 수 있어요', 1800); }
  talk(); push();
}
function key() {
  const P = PC(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { if (S.fin && !S.r0) nw(); S.ff = 1; if (!S.r0) { if (!S.t && !S.on) { S.d = 30; S.wh = 0; } if (!S.on) bt('n1'); } else if (S.on || S.T < 21) bt('n1'); }
  else if (S.g === 'g2') { S.ff = 1; if (!busy()) { nw(); if (!S.r1) { S.wh = 0; S.d = 40; } else S.wh = 1; bt('n1'); } else if (!S.on) bt('n1'); }
  else if (S.g === 'g3') bt('n4'); else if (full(S.wm)) { if (S.gh > 100) S.gh -= 25; sound.tock(); } else if (S.gh < 200) { S.gh += 25; sound.tock(); }
  live = 1.2; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const brP = () => (tall() ? { x: S.g === 'g2' ? 180 : W.W - 180, y: gfP().y + gfP().h + 42 } : { x: W.W - 186, y: gfP().y + gfP().h + 46 }), tbP = () => ({ x: tall() ? W.W - 210 : W.W - 186, y: gfP().y + gfP().h + (tall() ? 28 : 98) + 15.5 * Math.max(1, S.runs.length) }), HL = 'background:#E4F1EA', nt = (t) => `<div style="font-size:14px;color:#54655D;padding-top:5px;text-align:center;line-height:1.45">${t}</div>`;
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; }, slid = (V_, a, b, col) => { if (!slOn()) return; const g = slG(), k = slP(); under(V_, (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = col ? (() => { const q = c.createLinearGradient(g.x - g.w / 2, 0, g.x + g.w / 2, 0); q.addColorStop(0, '#FFF2C8'); q.addColorStop(.25, '#E08A4A'); q.addColorStop(1, '#4C6FD0'); return q; })() : '#51648F'; c.beginPath(); c.moveTo(g.x - g.w / 2, g.y); c.lineTo(g.x + g.w / 2, g.y); c.stroke(); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(k.x, k.y, 17, 0, 7); c.fill(); c.stroke(); }); nm('sa', { x: g.x - g.w / 2 - 60, y: g.y }, a, -15); nm('sb', { x: g.x + g.w / 2 + 60, y: g.y }, b, -15); };
const bars = (a_, b_, x) => { const R = (t, v, c) => `<div style="display:flex;align-items:center;gap:8px;height:24px"><span style="width:96px;font-size:14px;color:#54655D">${t}</span><span style="width:150px;height:14px;background:#EDF2EF;border-radius:4px;overflow:hidden"><i style="display:block;height:14px;border-radius:4px;background:${c};width:${clamp(v / x * 150, 0, 150).toFixed(1)}px"></i></span><b style="width:34px;text-align:right;font-size:15px">${b_ === null && c === '#57A8E0' ? '?' : Math.round(v)}</b></div>`; tag('br', brP(), 'name', `<div style="padding:1px 4px">${R('흡수하는 양', a_, '#EFB53A')}${R('방출하는 양', b_ ?? 0, '#57A8E0')}</div>`); };
function chart(V_, xm, xs, y0, y1, ys, xl, yl, lines, mk = []) { const g = gfP(); if (g.h < 50) return; const X = (t) => g.x + 50 + t / xm * (g.w - 70), Y = (v) => g.y + g.h - 38 - (clamp(v, y0, y1) - y0) / (y1 - y0) * (g.h - 68); under(V_, (c) => { c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 14); c.fill(); c.strokeStyle = '#DCE5E0'; c.lineWidth = 1; c.font = FN(13, 600); c.fillStyle = '#54655D'; c.textBaseline = 'middle'; c.textAlign = 'right'; ys.forEach((v) => { c.beginPath(); c.moveTo(X(0), Y(v)); c.lineTo(X(xm), Y(v)); c.stroke(); c.fillText(String(v).replace('-', '−'), X(0) - 7, Y(v)); }); c.textAlign = 'center'; xs.forEach((v) => c.fillText(v, X(v), g.y + g.h - 25)); c.textAlign = 'left'; c.fillText(yl, g.x + 10, g.y + 14); c.textAlign = 'right'; c.fillText(xl, g.x + g.w - 10, g.y + g.h - 9); mk.forEach(([v, t]) => { c.setLineDash([5, 5]); c.strokeStyle = '#8C9A93'; c.beginPath(); c.moveTo(X(0), Y(v)); c.lineTo(X(xm), Y(v)); c.stroke(); c.setLineDash([]); c.textAlign = 'left'; c.fillText(t, X(0) + 6, Y(v) + (v > 0 ? 11 : -10)); }); lines.forEach(([p, col, dot, wd]) => { if (!p.length) return; c.strokeStyle = c.fillStyle = col; c.lineWidth = wd || 2; c.lineJoin = 'round'; c.beginPath(); p.forEach(([t, v], i) => (i ? c.lineTo(X(t), Y(v)) : c.moveTo(X(t), Y(v)))); c.stroke(); if (dot) p.forEach(([t, v]) => { c.beginPath(); c.arc(X(t), Y(v), 3.4, 0, 7); c.fill(); }); }); c.restore(); }); }
const RC = (r) => (r.w ? '#7FA6D9' : r.d === 30 ? '#54655D' : r.d < 30 ? '#D2603A' : '#9A7BD0'), RN = (d, w) => `${w ? '흰색' : '검은색'} · ${d} cm`;
function s1(V_, d, dt) {
  const T = tall(), fre = !Q() && !PC() && !shell.locked; if (!shell.locked) heat(dt); A.gx = damp(A.gx, DR(S.d), 14, dt); if (Math.abs(A.gx - DR(S.d)) > .01) live = Math.max(live, .1); LMP.position.x = A.gx - .25; GLO.material.color.setHex(S.on ? 0xFFA04E : 0x6B4A38); LMP.l.intensity = S.on ? 14 : 0; LMP.y.visible = fre && !busy() && (!d || d.n === 'w0');
  CAN.forEach((g, i) => { const on = i === S.wh, dr = d && d.n === 'k0' && !on; if (on) g.position.set(CX, CH, 0); else if (dr) { const q = lab.pick(d.x, d.y, .6); g.position.set(q.x, Math.max(0, q.y - .8), .6); } else g.position.set(...SP); g.y.visible = fre && !on && !busy() && (!d || dr); });
  const a_ = AB(), e_ = EM(); flow([A.gx - .1, CH + .95, .3], [CX + .8, CH + .95, .3], a_, 0xFFC53A, 1.1, .1); for (let i = 0; i < 6; i++) { const an = 1.1 + i * .78, p = [CX + Math.cos(an) * .8, CH + .85 + Math.sin(an) * .75, .55], q = [CX + Math.cos(an) * 2.3, CH + .85 + Math.sin(an) * 2.1, .7]; flow(p, q, e_ / 3.2, 0xE2503C, .8, .07); }
  nm('T', at(CX, CH + 3.2, .3), `<b style="font-size:18px">${f1(S.T)} °C</b>`, -22); nm('t', at(CX - 2.5, CH + 2.6, 0), `${Math.floor(S.t)}분`, 0); nm('ds', at((CX + .8 + A.gx) / 2, .1, 2.3), `거리 <b>${S.d} cm</b>`, 8); if (!Q() && !PC()) { nm('sp', P3([SP[0], 0, SP[2] + .8]), S.wh ? '검은색 컵' : '흰색 컵', 10); nm('lm', at(A.gx + 1.3, 0, 1), '가열 장치', 10); }
  const xm = S.t > 20 ? 40 : 20, hot = Math.max(S.T, ...S.runs.map((r) => r.p[r.p.length - 1][1])) > 41 || S.d < 30, y1 = hot ? 55 : 40; chart(V_, xm, xm > 20 ? [0, 10, 20, 30, 40] : [0, 4, 8, 12, 16, 20], 15, y1, hot ? [20, 30, 40, 50] : [20, 25, 30, 35, 40], '시간(분)', '컵 속 온도(°C)', [...S.runs.filter((r) => S.g === 'g2' && !(S.fin && r.d === S.d && r.w === S.wh)).map((r) => [r.p, RC(r), 0, 1.6]), [[...S.pts, [S.t, S.T]].filter((p, i, a) => i < a.length - 1 || p[0] > a[i - 1][0]), '#1F6F5C', 1, 2.6]]); bars(a_, e_, S.d < 30 ? 225 : 110);
  if (S.g === 'g2') tag('tb', tbP(), 'name', tb(thd(['컵 · 거리', '20분 뒤 온도']) + (S.runs.length ? S.runs : [null]).map((r) => (r ? `<tr>${td(`<span style="color:${RC(r)}">●</span> ${RN(r.d, r.w)}`, 'white-space:nowrap')}${td(B_(f1(r.p[r.p.length - 1][1]) + ' °C'))}</tr>` : `<tr>${td('&nbsp;')}${td('')}</tr>`)).join(''), T ? 15 : 14)); btns(V_);
}
function s2(V_, d, dt) {
  const T = tall(), fre = !Q() && !PC() && !shell.locked; if (!shell.locked) earth(dt); const o = OU(), kn = S.em === 1; A.am = damp(A.am, S.at, 6, dt); if (Math.abs(A.am - S.at) > .01) live = Math.max(live, .1); ATM.visible = A.am > .02; ATM.material.opacity = .2 * A.am; EAR.rotation.y += dt * .05; run = .1; HOT.material.opacity = clamp((S.E - 15) / 14, 0, .42); ICE.material.opacity = clamp((8 - S.E) / 40, 0, .6);
  const p1 = eP(2.62, ER + .1, 1.1), wd = (v) => v / 100 * .52; AIN.set([SX[0] + 1.3, SX[1] - .25, .8], p1, wd(100)); flow([SX[0] + 1.3, SX[1] - .25, .8], p1, 100, 0xFFE08A, .8, .1); const r0 = eP(2.2, ER + .1, 1), r1 = [EC[0] - 3.6, EC[1] + 5, 1]; ARE.set(r0, r1, wd(30)); flow(r0, r1, 40, 0xFFE08A, .8, .08); const e0 = eP(.25, ER + .15, 1), e1 = [EC[0] + 5.6, EC[1] + 1.7, 1]; AEM.visible = kn; if (kn) { AEM.set(e0, e1, wd(o)); flow(e0, e1, o, 0x8FD4FF, .7, .12); }
  const bk = S.gr === 0 && S.at ? SF(S.E) - o : 0; ABK.visible = bk > 1; if (bk > 1) { const q0 = eP(-.75, AR + .1, 1.6), q1 = eP(-.75, ER - .3, 1.9); ABK.set(q0, q1, wd(bk) * .8); flow(q0, q1, bk, 0xFFB08A, .8, .05); } AUP.visible = bk > 1 && S.g === 'g3'; if (AUP.visible) { const q0 = eP(-2.3, ER - .1, 1.9), q1 = eP(-2.3, AR + .5, 1.6); AUP.set(q0, q1, wd(SF(S.E)) * .8); flow(q0, q1, SF(S.E), 0x8FD4FF, .8, .05); nm('up', P3(eP(-2.3, AR + .9, 1.6)), `지표면이 방출 <b>${Math.round(SF(S.E))}</b>`, 12); }
  const n = S.at ? nG() : 0; GAS.forEach((g, i) => { const dr = d && d.n === 'x' + i; g.visible = i < n && A.am > .3; if (!g.visible) return; if (dr) { const q = lab.pick(d.x, d.y, .8); g.position.set(q.x, q.y, .8); } else g.position.set(...gA(i)); g.scale.setScalar(.8); g.y.visible = fre && S.g === 'g4' && S.wm.every(Boolean) && (!d || dr); });
  const g4 = S.g === 'g4'; CHM.visible = GSP.visible = g4 && !Q(); if (g4) { if (d && d.n === 'u0') { const q = lab.pick(d.x, d.y, .8); GSP.position.set(q.x, q.y, .8); } else GSP.position.set(GS0[0], GS0[1] + Math.sin(A.u * 1.4) * .08, GS0[2]); GSP.y.visible = fre; if (!Q() && !PC()) { nm('gs', P3(GS0, -.55), '온실 기체', 6); nm('ch', at(-6.3, -4.7, 0), '화석 연료 사용', 0); } nm('gh', { x: erP().x, y: P3(EC, ER * .35).y }, `온실 기체 <b>${S.gh} %</b>`, 0); }
  nm('si', P3([(SX[0] + p1[0]) / 2 - .2, (SX[1] + p1[1]) / 2, .8]), '태양 복사 에너지 <b>100</b>', 30); nm('sr', P3(r1), '반사 <b>30</b>', -4); if (kn) nm('se', P3(e1), `우주로 방출 <b>${Math.round(o)}</b>`, -34); else nm('se', P3(e0), '방출 <b>?</b>', 0); if (bk > 1) nm('bk', P3(eP(-.75, AR + .6, 1.6)), `대기가 되돌려 보냄 <b>${Math.round(bk)}</b>`, 14); nm('ab', P3([EC[0] - .4, EC[1] - .3, ER]), '흡수 <b>70</b>', 0); nm('E', P3([EC[0], EC[1] - 1.45, ER]), `평균 기온 <b style="font-size:18px">${f1(S.E)} °C</b>`, 0); if (g4 && S.E > 17.5 && fre) nm('ic', P3([EC[0], -ER - 1.4, 0]), '빙하가 녹고 해수면이 높아져요', 4);
  const t1 = Math.max(24, A.ht), h = A.h.map(([t, v]) => [t - t1 + 24, v]).filter((p) => p[0] >= 0); chart(V_, 24, [], -25, 30, [-20, -10, 0, 10, 20, 30], '시간 →', '지구의 평균 기온(°C)', [[h, '#D2603A', 0, 2.8]], S.g === 'g3' && !S.no ? [[15, '지금 15 °C']] : [[15, '지금 15 °C'], [-18, '대기가 없을 때 −18 °C']]); bars(70, kn ? o : null, 75); if (hold() && gfP().h) nm('hd', { x: gfP().x + gfP().w / 2, y: gfP().y + 30 }, '시간을 잠시 멈췄어요', 0); if (g4 && (!T || fre)) nm('md', T ? { x: W.W / 2, y: W.H - 26 } : { x: brP().x, y: brP().y + 52 }, '<small>기온 변화를 실제보다 크게 나타낸 모형이에요</small>', 0); btns(V_);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt; nf = 0;
  const md = S.g + (Q() || '') + PCk(); if (md !== mdk) { mdk = md; live = 1; }
  frame(); T1.visible = cup(); T2.visible = !cup(); lab.scene.background = BG[cup() ? 0 : 1]; (cup() ? s1 : s2)(V_, d, dt * TS); FW.count = nf; FW.visible = nf > 0; FW.instanceMatrix.needsUpdate = true; if (FW.instanceColor) FW.instanceColor.needsUpdate = true;
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
lab.cam.far = 260; lab.cam.updateProjectionMatrix();
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, lmP, spP, cuP, gsP, gaP, erP, bP } };   // 자동 점검용
