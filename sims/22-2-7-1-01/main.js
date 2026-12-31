// 마찰 전기 — ① 문지르면 옮겨 가는 전자 ② 전기력 ③ 고양이 털과 유리 막대 (A안, 3D)
import { loft3, limb3 } from '../../lib/people3d.js';
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  pd: { t: ['(+)전하가 옮겨 가요', '전자가 옮겨 가요', '아무것도 옮겨 가지 않아요'], a: -1 },
  wq: { t: ['전자가 빨대에서 털가죽으로', '(+)전하가 털가죽에서 빨대로', '전자가 털가죽에서 빨대로'], a: 2, w: ['빨대의 전자 수가 늘었나요, 줄었나요?', '(+)전하의 수는 문지르기 전과 견주어 어떤가요?', ''] },
  uq: { t: ['전체 전하의 합은 그대로예요', '전하가 새로 만들어져요', '전하가 사라져요'], a: 0, w: ['', '털가죽이 잃은 전자 수와 빨대가 얻은 전자 수를 견주어 봐요', '표에서 전자 수를 모두 더해 봐요. 처음에는 40개였어요'] },
  dq: { t: ['작아져요', '커져요', '변하지 않아요'], a: 1, w: ['화살표의 길이가 어떻게 달라졌나요?', '', '화살표의 길이가 어떻게 달라졌나요?'] },
  hq: { t: ['털이 전자를 얻어서', '빗이 털을 당기기만 해서', '털끼리 같은 종류의 전하를 띠어서'], a: 2, w: ['표에서 고양이 털의 전자 수가 늘었나요?', '빗을 떼어도 털이 서 있어요. 털과 털 사이에는 어떤 힘이 작용할까요?', ''] },
  lq: { t: ['비닐이 손에 달라붙어요', '자석에 클립이 달라붙어요', '마른 청소포에 먼지가 붙어요'], a: 1, w: ['비닐과 손이 마찰하면 전하를 띠어요', '', '청소포로 문지르면 마찰로 전하를 띠어 먼지를 당겨요'] },
};
const fresh = () => ({ g: 'g1', pd: -1, q: [0, 0], wq: -1, sg: [0, 0], uq: -1, mt: 0, pu: 0, pl: 0, pr: [0, 0, 0], fa: 0, ne: 0, dq: -1, c: 0, hq: -1, wt: 0, ws: 0, v: 0, gs: [0, 0], lq: -1, dk: 0, wn: 0, qx: 0 });
/* pd: 예상, q: 빨대 ㉠·㉡이 얻은 전자 수, sg: 털가죽·빨대의 전하 카드, mt: 침핀 위에 올림, pu·pl: 밀려남·끌려옴을 봄, pr: 전기력 방향 카드, fa·ne: 멀리·가까이에서 힘을 봄, c: 빗이 얻은 전자 수, wt: 습한 날, ws: 습한 날 빗은 횟수, v: 명주가 유리 막대에서 얻은 전자 수, gs: 유리·명주의 전하 카드 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, rb: 0, on: -1, th: 0, w: 0, h: -1, hp: null, t0: null, F: 0, lean: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));


function gut(pts, rf, m, n = 80, k = 26) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), F = c.computeFrenetFrames(n), P = [], I = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), r = rf(i / n); for (let j = 0; j <= k; j++) { const a = j / k * 6.2832, s = Math.sin(a) * r, q = -Math.cos(a) * r; P.push(p.x + q * F.normals[i].x + s * F.binormals[i].x, p.y + q * F.normals[i].y + s * F.binormals[i].y, p.z + q * F.normals[i].z + s * F.binormals[i].z); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.c = c; return e; }
const noisy = (g, k, sd) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + k * (Math.sin(v.x * 5 + sd) * Math.cos(v.y * 6 + sd * 2) + Math.sin(v.z * 7 + sd)); p.setXYZ(i, v.x * f, v.y * f, v.z * f); } g.computeVertexNormals(); return g; };
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
/** 전하 알갱이: (+)는 빨간 원, 전자 (−)는 파란 원. 물체 속에 있어도 보이게 맨 앞에 그림 */
const CT = [1, -1].map((s) => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 48, 46, 0, 7); x.fill(); x.fillStyle = s > 0 ? '#D9372C' : '#2465C8'; x.beginPath(); x.arc(48, 48, 41, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(24, 42, 48, 12); if (s > 0) x.fillRect(42, 24, 12, 48); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
const CH = (s, r = .15) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: CT[s > 0 ? 0 : 1], depthTest: false, transparent: true })); m.scale.set(r * 2, r * 2, 1); m.renderOrder = 30 + (s < 0 ? 1 : 0); return m; };
const strawM = (c, L) => { const g = GP(), m = fl(c, { transparent: true, opacity: .62 }), t = mesh(new THREE.CylinderGeometry(.27, .27, L, 40, 1, true), m); t.rotation.z = Math.PI / 2; g.add(t); [-1, 1].forEach((s) => { const e = mesh(new THREE.TorusGeometry(.27, .025, 10, 40), fl(c), s * L / 2); e.rotation.y = Math.PI / 2; g.add(e); }); return g; };
/** 털 뭉치: 바탕 + 짧은 털 */
const furM = (w, h, d, c1, c2, n = 420) => { const g = GP(), b = mesh(noisy(new THREE.SphereGeometry(1, 40, 28), .05, 3), fl(c1, { roughness: .9, clearcoat: 0 })); b.scale.set(w, h, d); g.add(b); const m = new THREE.InstancedMesh(new THREE.ConeGeometry(.032, .34, 6), fl(c2, { roughness: .9, clearcoat: 0 }), n), o = new THREE.Object3D(), r = rnd(7), up = new V3(0, 1, 0); for (let i = 0; i < n; i++) { const a = r() * 6.283, z = r() * 2 - 1, q = Math.sqrt(1 - z * z), v = new V3(Math.cos(a) * q, z, Math.sin(a) * q); o.position.set(v.x * w, v.y * h, v.z * d); v.set(v.x / w + (r() - .5) * .5, v.y / h + (r() - .5) * .5, v.z / d).normalize(); o.quaternion.setFromUnitVectors(up, v); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } g.add(m); return g; };

/* ───────── ① 빨대 문지르기 · ③-2 유리 막대 문지르기 ───────── */
const T1 = GP(); lab.add(T1); const SY_ = [2.35, .85], SL = 6.4, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), TBL = GP(); { const t = rbox(11, .4, 3.4, .12, WOOD); t.position.set(0, -.45, -.3); TBL.add(sh(t)); T1.add(TBL); }
const STR = [0x4FB6DE, 0xEE8FB4].map((c, k) => { const g = strawM(c, SL); g.position.set(-.6, SY_[k], 0); T1.add(sh(g)); return g; }), HLD = GP(); [-1, 1].forEach((s) => { const p = mesh(new THREE.CylinderGeometry(.07, .07, 3, 20), steelMat, -.6 + s * 2.95, 1.15, -.42); HLD.add(sh(p)); const b = rbox(.7, .1, .7, .04, fl(0x55636B)); b.position.set(-.6 + s * 2.95, -.2, -.42); HLD.add(sh(b)); SY_.forEach((y) => { const c = mesh(new THREE.TorusGeometry(.3, .05, 10, 30), fl(0x55636B), -.6 + s * 2.95, y, -.02); c.rotation.y = Math.PI / 2; HLD.add(sh(c)); }); }); T1.add(HLD);
const FUR = GP(); FUR.add(furM(1.35, .52, .5, 0x8C5A34, 0xA9713F)); FUR.y = ring(1, .03); FUR.y.scale.set(1.62, .8, 1); FUR.add(FUR.y); sh(FUR); lab.add(FUR);
const GLA = GP(); { const m = mesh(new THREE.CylinderGeometry(.22, .22, SL, 40), fl(0x9CCFE0, { transparent: true, opacity: .5, roughness: .1 }), 0, 0, 0); m.rotation.z = Math.PI / 2; GLA.add(m); [-1, 1].forEach((s) => GLA.add(mesh(new THREE.SphereGeometry(.22, 24, 16), fl(0x9CCFE0, { transparent: true, opacity: .5, roughness: .1 }), s * SL / 2))); [-1, 1].forEach((s) => { const p = mesh(new THREE.CylinderGeometry(.07, .07, 2.05, 20), steelMat, s * 2.95, -1.05, -.3), b = rbox(.7, .1, .7, .04, fl(0x55636B)), c = mesh(new THREE.TorusGeometry(.26, .05, 10, 30), fl(0x55636B), s * 2.95, 0, 0); b.position.set(s * 2.95, -2.03, -.3); c.rotation.y = Math.PI / 2; GLA.add(sh(p), sh(b), sh(c)); }); GLA.position.set(-.6, SY_[0] - .55, 0); T1.add(GLA); }
const SLK = GP(); { const g = new THREE.PlaneGeometry(2.7, 1.25, 40, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4.5 + p.getY(i) * 2) * .09 + Math.sin(p.getY(i) * 6) * .05); g.computeVertexNormals(); SLK.add(mesh(g, fl(0xF0DFB6, { roughness: .35, sheen: 1, transparent: true, opacity: .93 }))); SLK.y = ring(1, .03); SLK.y.scale.set(1.6, .82, 1); SLK.add(SLK.y); sh(SLK); T1.add(SLK); }
/* 알갱이: 물체마다 (+)전하 수는 늘 그대로이고 전자만 옮겨 다님 */
const PLUS = Array.from({ length: 40 }, () => { const m = CH(1); lab.add(m); return m; }), ELE = Array.from({ length: 40 }, () => { const m = CH(-1); lab.add(m); return m; });
/* 돋보기: 원자 모형 */
const LEN = GP(); { const b = mesh(new THREE.CircleGeometry(1.34, 60), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }), 0, 0, -.1), h = (s, c) => { const m = mesh(new THREE.CircleGeometry(1.3, 60, s, Math.PI), new THREE.MeshBasicMaterial({ color: c }), 0, 0, -.06); LEN.add(m); return m; }; LEN.add(b); h(0, 0xE9D3BC); LEN.lo = h(Math.PI, 0xCDEAF6); LEN.add(mesh(new THREE.TorusGeometry(1.34, .06, 14, 70), fl(0x55636B))); const hd = mesh(new THREE.CapsuleGeometry(.1, .8, 8, 16), fl(0x55636B), 1.28, -1.28); hd.rotation.z = .785; LEN.add(hd); LEN.at = [[-.75, .55], [0, .72], [.75, .55], [-.75, -.55], [0, -.72], [.75, -.55]].map(([x, y]) => { const n = CH(1, .2); n.position.set(x, y, 0); LEN.add(n); const o = mesh(new THREE.TorusGeometry(.31, .009, 6, 44), new THREE.MeshBasicMaterial({ color: 0x9AA6AE }), x, y, -.03); LEN.add(o); return [x, y]; }); LEN.e = Array.from({ length: 12 }, () => { const m = CH(-1, .1); LEN.add(m); return m; }); lab.add(LEN); }

/* ───────── ② 침핀 위에서 도는 빨대 ───────── */
const T2 = GP(); lab.add(T2); const PY = 1.9, L2 = 5; { const t = rbox(11, .3, 7.4, .12, WOOD); t.position.set(0, -.35, .1); T2.add(sh(t)); const b = mesh(new THREE.CylinderGeometry(.62, .7, .22, 40), fl(0x8CC7DE), 0, -.08); T2.add(sh(b)); const s = mesh(new THREE.CylinderGeometry(.13, .13, 1.75, 24), fl(0xE9EEF0), 0, .85); T2.add(sh(s)); }
const SA = GP(), PIN = GP(); { SA.add(strawM(0x4FB6DE, L2)); PIN.add(mesh(new THREE.CylinderGeometry(.03, .03, .8, 12), steelMat, 0, .1), mesh(new THREE.SphereGeometry(.14, 24, 18), fl(0xD9372C), 0, .52)); SA.add(PIN); SA.y = ring(.55, .04); SA.y.rotation.x = -1.2; SA.add(SA.y); T2.add(sh(SA)); }
const SB = GP(); { const s = strawM(0xEE8FB4, 3.2); s.position.x = 1.6; SB.add(s); SB.y = ring(.5, .04); SB.y.rotation.x = -1.2; SB.y.position.x = 1.5; SB.add(SB.y); T2.add(sh(SB)); }
const F2 = GP(); { const f = furM(1.0, .45, .55, 0x8C5A34, 0xA9713F, 300); f.position.x = .8; F2.add(f); F2.y = ring(1, .03); F2.y.scale.set(1.25, .8, 1); F2.y.rotation.x = -1.2; F2.y.position.x = .8; F2.add(F2.y); T2.add(sh(F2)); } F2.y.scale.set(1.25, .8, 1);
const NA_ = Array.from({ length: 6 }, (_, i) => { const m = CH(-1, .17); m.position.set((i % 2 ? 1 : -1) * (2.14 - (i >> 1) * .72), .02, 0); SA.add(m); return m; }), NB_ = Array.from({ length: 6 }, (_, i) => { const m = CH(-1, .17); m.position.set(.3 + i * .5, .02, 0); SB.add(m); return m; }), NF_ = Array.from({ length: 6 }, (_, i) => { const m = CH(1, .17); m.position.set(.1 + (i % 3) * .7, .24 - (i > 2) * .36, .2); F2.add(m); return m; });
const OB = [SB, F2], HM = () => (tall() ? [[1.6, 2.9], [-4.0, 2.9]] : [[3.4, 2.7], [-5.2, 2.7]]), SA0 = () => [0, .1, 3.0];

/* ───────── ③ 고양이와 빗 ───────── */
const T3 = GP(); lab.add(T3); const CO = fl(0xE8944A, { roughness: .85, clearcoat: 0 }), CL_ = fl(0xF4D3AE, { roughness: .85, clearcoat: 0 }), BKX = [-2.3, 1.5], bkY = (x) => 2.35 + .42 * Math.cos((x + .4) * .62);
{ const r = rbox(9, .35, 3.2, .14, fl(0x8FB8A4, { roughness: .9 })); r.position.set(-.3, -.35, 0); T3.add(sh(r)); const bd = [[-2.62, .0, .0, 2.0], [-2.58, .42, .4, 2.02], [-2.3, .78, .68, 1.98], [-1.6, .98, .8, 1.8], [-.4, .96, .8, 1.82], [.7, .94, .84, 1.78], [1.5, .84, .8, 1.68], [2.0, .56, .56, 1.68], [2.2, .0, .0, 1.66]], b = loft3(bd.map(([x, h, w, y]) => [x, h, w]), CO, 50, 44); { const p = b.geometry.attributes.position, yc = (x) => { let k = 1; while (k < bd.length - 1 && bd[k][0] < x) k++; const [a, c] = [bd[k - 1], bd[k]], t = clamp((x - a[0]) / (c[0] - a[0]), 0, 1); return a[3] + (c[3] - a[3]) * t * t * (3 - 2 * t); }; for (let i = 0; i < p.count; i++) { const x = p.getY(i), h = p.getX(i), z = p.getZ(i); p.setXYZ(i, x, yc(x) + h, z); } const ix = b.geometry.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } b.geometry.computeVertexNormals(); } T3.add(b);
  T3.add(limb3([[-2.0, 1.75, .1], [-2.45, 2.2, .14], [-2.85, 2.6, .18]], (t) => .74 - .14 * t, CO)); const bib = mesh(new THREE.SphereGeometry(1, 36, 26), CL_, -2.36, 1.78, .22); bib.scale.set(.48, .72, .62); T3.add(sh(bib));
  [[-1.95, .44, 0], [-1.6, -.42, 0], [1.25, .46, 1], [1.62, -.42, 1]].forEach(([x, z, k]) => { T3.add(k ? limb3([[x + .1, 1.6, z], [x - .06, 1.05, z + .04], [x + .22, .55, z + .03], [x + .1, .02, z + .02]], (t) => (t < .35 ? .56 - .75 * t : Math.max(.2, .3 - .26 * (t - .35))), CO, 34) : limb3([[x, 1.32, z], [x + .04, .75, z + .03], [x, .02, z + .02]], (t) => .36 - .15 * Math.min(1, t * 1.5), CO, 30)); const f = mesh(new THREE.SphereGeometry(1, 26, 18), CL_, x - .09 + k * .09, -.04, z + .03); f.scale.set(.33, .17, .25); T3.add(sh(f)); });
  const hd = GP(); hd.position.set(-3.0, 2.7, .2); const h = mesh(noisy(new THREE.SphereGeometry(1, 48, 36), .015, 5), CO); h.scale.set(1.02, .92, .9); hd.add(h); [-.52, .52].forEach((x) => { const e = mesh(new THREE.ConeGeometry(.33, .7, 4), CO, x, .88, 0); e.rotation.set(0, .785, -x * .5); hd.add(e); const i = mesh(new THREE.ConeGeometry(.2, .45, 4), fl(0xF2B7A8), x, .84, .12); i.rotation.set(0, .785, -x * .5); hd.add(i); }); [-.36, .36].forEach((x) => { const e = mesh(new THREE.SphereGeometry(.15, 24, 18), mat(0x2E3A33, { roughness: .1 }), x, .08, .82); hd.add(e, mesh(new THREE.SphereGeometry(.045, 12, 10), mat(0xFFFFFF), x + .05, .14, .95)); }); const mz = mesh(new THREE.SphereGeometry(.34, 30, 22), CL_, 0, -.28, .72); mz.scale.set(1.15, .75, .7); hd.add(mz, mesh(new THREE.SphereGeometry(.085, 16, 12), fl(0xD9766B), 0, -.12, .98)); [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => { const w = mesh(new THREE.CylinderGeometry(.008, .008, .85, 6), mat(0xFFFFFF), s * .78, -.22 - i * .09, .78); w.rotation.z = 1.57 + s * (i - 1) * .16; hd.add(w); })); T3.add(sh(hd)); T3.add(limb3([[1.85, 1.95, 0], [2.45, 1.78, -.1], [3.0, 1.98, -.12], [3.3, 2.5, -.06], [3.28, 3.0, 0], [3.5, 3.35, 0]], (t) => .21 - .06 * t, CO, 60)); }
const NHR = 150, HR = new THREE.InstancedMesh(new THREE.ConeGeometry(.04, .78, 6).translate(0, .39, 0), fl(0xD9803A, { roughness: .9, clearcoat: 0 }), NHR), HRD = (() => { const r = rnd(11); return Array.from({ length: NHR }, () => ({ x: BKX[0] + r() * (BKX[1] - BKX[0]), z: (r() - .5) * 1.5, a: r() - .5, b: r() - .5 })); })(), HO = new THREE.Object3D(), UPV = new V3(0, 1, 0), HV = new V3(); T3.add(HR); let hk = '';
function hairs(q, cx, ln) { const k = [q.toFixed(3), ln > .02 ? cx.toFixed(2) + ln.toFixed(2) : ''].join(); if (k === hk) return; hk = k; HRD.forEach((h, i) => { const y = bkY(h.x) - h.z * h.z * .42 - .12, f = q; HV.set(.97 * (1 - f) + (h.x + .4) * .32 * f + h.a * .9 * f, .16 + f * 1.15, h.z * .9 * f + h.b * .8 * f + h.z * .3); if (ln > .02) { const dx = cx - h.x, s = Math.exp(-dx * dx) * ln; HV.x += clamp(dx, -1, 1) * s * 1.2; HV.y += s * .8; } HV.normalize(); HO.position.set(h.x, y, h.z); HO.quaternion.setFromUnitVectors(UPV, HV); HO.scale.set(1, .5 + .5 * Math.min(1, q + ln), 1); HO.updateMatrix(); HR.setMatrixAt(i, HO.matrix); }); HR.instanceMatrix.needsUpdate = true; live = Math.max(live, .1); }
const CMB = GP(); { const m = fl(0xC2528E), b = rbox(2.3, .42, .2, .1, m); b.position.y = .5; CMB.add(b); for (let i = 0; i < 15; i++) CMB.add(mesh(new THREE.CylinderGeometry(.035, .02, .62, 10), m, -1.02 + i * .146, .05)); CMB.y = ring(1, .03); CMB.y.scale.set(1.45, .72, 1); CMB.y.position.y = .28; CMB.add(CMB.y); CMB.e = Array.from({ length: 6 }, (_, i) => { const e = CH(-1, .15); e.position.set(-.85 + i * .34, .5, .2); CMB.add(e); return e; }); T3.add(sh(CMB)); } const CPL = Array.from({ length: 6 }, (_, i) => { const e = CH(1, .15), x = -1.9 + i * .62; e.position.set(x, bkY(x) - .3, .9); T3.add(e); return e; });

/* ───────── 상태 ───────── */
const full = (a) => a.every(Boolean), CAP = 6, g3s = () => (S.hq === 2 && S.ws >= 4 && S.wn ? 1 : 0), PRW = (S_ = S) => S_.g === 'g1' && S_.q[0] >= 4 && S_.wq === 2 && !full(S_.sg), prw = () => PRW(), pcw = () => S.g === 'g2' && S.pu && S.pl && !full(S.pr), gsw = () => S.g === 'g3' && g3s() && S.v >= 4 && !full(S.gs), LK = () => S.g === 'g2' && full(S.pr) && S.dq !== 1;
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (A.rb && S.g !== 'g1' ? null : S.g === 'g1' ? (S.pd < 0 ? ['pd', 'pd'] : kit.d && kit.d.n[0] === 'f' ? null : S.q[0] >= 4 && S.wq !== 2 ? ['wq', 'wq'] : full(S.sg) && S.uq !== 0 ? ['uq', 'uq'] : null) : S.g === 'g2' ? (S.dk && S.dq !== 1 ? ['dq', 'dq'] : null) : kit.d && 'bv'.includes(kit.d.n[0]) ? null : S.c >= 4 && S.hq !== 2 ? ['hq', 'hq'] : full(S.gs) && S.lq !== 1 ? ['lq', 'lq'] : null), done = { g1: () => S.uq === 0 && S.q[1] >= 4, g2: () => S.dq === 1, g3: () => S.lq === 1 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const fuL = () => (tall() ? [-2.6, 4.25, .5] : [-3.4, 4.2, .5]), fuP = () => at(...fuL()), stP = (k, u = 0) => at(-.6 + u * 2, SY_[k], .3), glY = SY_[0] - .55, glP = (u = 0) => at(-.6 + u * 2, glY, .3), cbL = () => [2.6, 4.3, .8], cbP = () => at(...cbL()), bkP = (u = 0) => at(-.4 + u * 1.8, bkY(-.4 + u * 1.8) + .3, .8);
/** 화면 점 → 빨대 높이의 가로 면 위 (x, z) */
const pk = (x, y, h = PY) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; }, sa0P = () => at(...SA0()), pinP = () => at(0, PY, 0), obX = (k) => (k ? .8 : 1.5), obP = (k) => { const h = HM()[k]; return at(h[0] + obX(k), PY, h[1]); }, obT = (k, u = 1) => { const e = [Math.cos(A.th) * L2 / 2, -Math.sin(A.th) * L2 / 2], s = k ? -1 : 1, h = HM()[k], t = [s * e[0] + s * .15, s * e[1] + 1.0]; return at(h[0] + (t[0] - h[0]) * u + obX(k), PY, h[1] + (t[1] - h[1]) * u); };
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, SGC = ['(+)전하', '(−)전하'], s2G = (i) => ({ x: row(i, 2, tall() ? 250 : 270), y: W.H - (tall() ? 172 : 122), w: 210, h: 52 }), c2G = (i) => ({ ...s2G(i), y: W.H - (tall() ? 74 : 42) }), PRC = ['밀어 내요', '끌어당겨요'], PRA = [0, 1, 0], p3G = (i) => { const T = tall(), g = T ? 240 : 270; return { x: row(i, 3, g), y: W.H - (T ? 172 : 122), w: g - 26, h: 52 }; }, pcG = (i) => ({ x: row(i, 2, tall() ? 250 : 270), y: W.H - (tall() ? 74 : 42), w: 210, h: 54 }), wtG = () => (tall() ? { x0: W.W / 2 - 120, x1: W.W / 2 + 120, y: W.H - 78 } : { x0: W.W * .5 - 110, x1: W.W * .5 + 110, y: W.H - 74 }), wtP = (i = S.wt) => { const g = wtG(); return { x: i ? g.x1 : g.x0, y: g.y }; }, wtS = () => S.g === 'g3' && !g3s() && S.hq === 2;
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4, r = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - r, h: h - t - b - tp }, { snap, pitch: p }), q = Q(), qb = q ? (T ? (q[0] === 'pd' || q[0] === 'dq' ? 330 : 430) : 145) : 0, sl = !window.__stage?.hush && (prw() || gsw());
  if (S.g === 'g1' || (S.g === 'g3' && g3s())) return F({ x: 0, y: 2.35, z: 0, w: T ? 9 : 10.4, h: 6 }, qb || (sl ? (T ? 430 : 210) : T ? 250 : 10), .05, T ? 60 : 36, T ? 0 : w * .2);
  if (S.g === 'g2') return F({ x: 0, y: .95, z: 0, w: T ? 12 : 12.2, h: 6.5 }, qb || (pcw() ? (T ? 300 : 215) : T ? 150 : 14), .62, T ? 60 : 8);
  F({ x: 0, y: 2.2, z: 0, w: T ? 8.8 : 9.6, h: 6 }, qb || (wtS() ? (T ? 330 : 110) : T ? 250 : 12), .07, T ? 60 : 8, T ? 0 : w * .2);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), tbl = (text) => ({ ...look(() => (tall() ? { x: W.W / 2, y: W.H - (Q() ? 446 : 357) } : { x: W.W * .87, y: W.H * .3 - 12 }), text), bubble: 'above' }), rubH = (k) => () => H(fuP, () => stP(k), '빨대 위로 가져가 좌우로 문질러요');
const MISSIONS = [
  { id: 'pred', tab: 'g1', label: '예상', text: '털가죽으로 빨대를 문지르면 무엇이 옮겨 갈까요? 예상 카드를 놓아 보세요', ok: () => S.pd >= 0, hint: () => look(() => stP(0), '예상이니 틀려도 괜찮아요. 카드를 골라 놓아 봐요') },
  { id: 'rubA', tab: 'g1', label: '㉠문지름', text: '털가죽을 끌어 빨대 ㉠을 여러 번 문질러 보세요', ok: () => S.q[0] >= 4, hint: rubH(0) },
  { id: 'who', tab: 'g1', label: '옮겨감', text: '문지를 때 무엇이 어디로 옮겨 갔나요?', ok: () => S.wq === 2, hint: () => tbl('표에서 문지르기 전과 수가 달라진 것을 찾아봐요') },
  { id: 'sign', tab: 'g1', label: '띤전하', text: '문지른 뒤 털가죽과 빨대는 어떤 전하를 띨까요? 카드를 놓아 보세요', ok: () => full(S.sg), hint: () => tbl('표에서 (+)전하의 수와 전자의 수를 견주어 봐요') },
  { id: 'sum', tab: 'g1', label: '전하의합', text: '문지르기 전과 후에 털가죽과 빨대의 전하를 모두 더하면 어떻게 될까요?', ok: () => S.uq === 0, hint: () => tbl('표에서 전자의 수를 모두 더해 봐요') },
  { id: 'rubB', tab: 'g1', label: '㉡문지름', text: '다음 실험에 쓸 빨대 ㉡도 털가죽으로 문질러 보세요', ok: () => S.q[1] >= 4, hint: rubH(1) },
  { id: 'mount', tab: 'g2', label: '받침대', text: '문지른 빨대 ㉠을 받침대의 기둥 위에 올려놓으세요', ok: () => !!S.mt, hint: () => H(sa0P, pinP, '기둥 위로 끌어요') },
  { id: 'nearB', tab: 'g2', label: '㉡가까이', text: '문지른 빨대 ㉡을 빨대 ㉠의 끝에 가까이 가져가 보세요', ok: () => !!S.pu, hint: () => H(() => obP(0), () => obT(0), '빨대 ㉠의 끝 옆으로 끌어요') },
  { id: 'nearF', tab: 'g2', label: '털가까이', text: '이번에는 빨대를 문지른 털가죽을 빨대 ㉠의 끝에 가까이 가져가 보세요', ok: () => !!S.pl, hint: () => H(() => obP(1), () => obT(1), '빨대 ㉠의 끝 옆으로 끌어요') },
  { id: 'table', tab: 'g2', label: '힘의방향', text: '전하를 띤 두 물체 사이에는 어떤 방향으로 힘이 작용할까요? 카드를 놓아 보세요', ok: () => full(S.pr), hint: () => look(pinP, '빨대 ㉡과 털가죽을 가까이 했을 때를 떠올려 봐요') },
  { id: 'dist', tab: 'g2', label: '거리와힘', text: '빨대 ㉠을 고정했어요. 빨대 ㉡을 멀리서 가까이 가져가며 힘의 화살표를 보세요', ok: () => S.dq === 1, hint: () => (Q() ? look(pinP, '가까이 갈수록 화살표가 어떻게 달라졌나요?') : H(() => obP(0), () => obT(0), '천천히 가까이 끌어요')) },
  { id: 'brush', tab: 'g3', label: '빗질', text: '건조한 날이에요. 빗을 끌어 고양이의 등을 여러 번 빗겨 보세요', ok: () => S.c >= 4 || S.hq === 2, hint: () => H(cbP, () => bkP(.4), '등 위에서 좌우로 빗어요') },
  { id: 'hair', tab: 'g3', label: '곤두선털', text: '빗을수록 고양이 털이 곤두서는 까닭은 무엇일까요?', ok: () => S.hq === 2, hint: () => look(() => bkP(0), '털이 띤 전하의 종류를 살펴봐요') },
  { id: 'humid', tab: 'g3', label: '습한날', text: '손잡이를 습한 날로 옮기고 다시 여러 번 빗겨 보세요', ok: () => S.ws >= 4, hint: () => (S.wt ? H(cbP, () => bkP(.4), '등 위에서 좌우로 빗어요') : H(wtP, () => wtP(1), '습한 날로 끌어요')) },
  { id: 'glass', tab: 'g3', label: '유리막대', text: '다른 물체도 해 봐요. 명주 헝겊으로 유리 막대를 여러 번 문질러 보세요', ok: () => S.v >= 4, hint: () => H(fuP, () => glP(), '유리 막대 위에서 좌우로 문질러요') },
  { id: 'gsign', tab: 'g3', label: '유리전하', text: '유리 막대와 명주 헝겊은 어떤 전하를 띨까요? 카드를 놓아 보세요', ok: () => full(S.gs), hint: () => tbl('이번에는 전자가 어느 쪽에서 줄었는지 표를 봐요') },
  { id: 'life', tab: 'g3', label: '생활속', text: '마찰 전기 때문에 생기는 일이 아닌 것은 무엇일까요?', ok: () => S.lq === 1, hint: () => look(() => qS(), '두 물체를 마찰해서 생긴 일인지 생각해 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 문지르기', name: '문지르면 옮겨 가는 것 알아보기' }, { id: 'g2', tab: '2 전기력', name: '전하를 띤 물체 사이의 힘 알아보기' }, { id: 'g3', tab: '3 여러 물체', name: '여러 물체를 마찰해 보기' }];
const shell = new StageShell({
  unit: '22-2-7-1-01', title: '마찰 전기', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], electrons: `빨대 ㉠ ${S.q[0]} · ㉡ ${S.q[1]}`, force: `밀려남 ${S.pu ? '✓' : '-'} · 끌려옴 ${S.pl ? '✓' : '-'}` }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, predict: S.pd, electronsA: S.q[0], electronsB: S.q[1], mounted: !!S.mt, repelled: !!S.pu, attracted: !!S.pl, pairs: S.pr.filter(Boolean).length, angle: Math.round(A.th * 57.3), combElectrons: S.c, humid: !!S.wt, wetStrokes: S.ws, silkElectrons: S.v });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
/** ②에서는 문지른 빨대가 꼭 있어야 함([실험만 처음으로] 뒤에 바로 왔을 때) */
function ready() { if (S.g === 'g2' && S.q.some((v) => v < 4)) { S.qx = S.wq === 2 ? 0 : S.q.map((v) => (v < 4 ? v : -1)); S.q = S.q.map((v) => Math.max(v, 4)); } else if (S.g === 'g1' && S.qx) { S.q = S.q.map((v, i) => (S.qx[i] >= 0 ? S.qx[i] : v)); S.qx = 0; } }
function enter() { ready(); W.size(); lab.home(); A = fr(); [FUR, SLK, CMB, SA, SB, F2].forEach((g) => { g.p = null; }); ELE.forEach((e) => { e.p = null; }); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '마찰하면 원자핵은 그대로 있고 <b>전자</b>만 옮겨 가 <b>마찰 전기</b>가 생겨요. 전하를 띠는 것을 <b>대전</b>, 띤 물체를 <b>대전체</b>라고 해요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '전하를 띤 두 물체 사이에 작용하는 힘이 <b>전기력</b>이에요. 같은 종류는 밀어 내고, 다른 종류는 끌어당겨요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.hq === 2 && S.ws >= 4 && !S.wn) return say('hum', '습한 날에는 전하가 빠져나가 털이 거의 서지 않아요. 마찰 전기 실험은 <b>건조한 날</b>에 해요', '건조한 날에 다른 물체로', nextG);
  if (S.g === 'g3' && done.g3()) return say('g3', '전자를 <b>잃은</b> 물체는 <b>(+)전하</b>, 전자를 <b>얻은</b> 물체는 <b>(−)전하</b>를 띠어요. 어느 쪽이 잃는지는 물체에 따라 달라요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
const topP = () => ({ x: W.W * (tall() || S.g === 'g2' ? .5 : .42), y: W.top + 96 }), lnL = () => (tall() ? [2.7, 4.1, .4] : [3.5, 4.1, .4]);
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a >= 0 && i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); if (q === 'wq') hi(topP(), '전자를 얻은 만큼 빨대의 (−)전하가 많아졌어요', 3000); if (q === 'lq') hi(topP(), '머리카락이 빗에 달라붙거나 담요를 걷을 때 따끔한 것도 마찰 전기 때문이에요', 5000); if (q === 'hq') hi(topP(), '전자를 잃은 털은 모두 (+)전하를 띠어 서로 밀어 내요. 빗과 털은 서로 끌어당기고요', 5000); }
function put2(key_, c, i, w) { const a = S[key_]; if (a[i]) return; const ans = [0, 1][i]; if (c !== ans) { wrong(); hi({ x: s2G(i).x, y: s2G(i).y - 62 }, w[i], 3400); return; } a[i] = 1; if (full(a)) { sound.chime(); hi(topP(), key_ === 'sg' ? '문지르기 전에는 (+)전하와 (−)전하의 양이 같아 중성이었어요' : '빨대와 달리 유리 막대는 전자를 잃어요', 3800); } else sound.ding(); }
function putP(c, i) { if (S.pr[i]) return; if (PRA[i] !== c) { wrong(); hi({ x: p3G(i).x, y: p3G(i).y - 120 }, ['둘 다 (+)전하예요. 빨대 ㉠과 ㉡처럼 같은 종류의 전하예요', '서로 다른 종류의 전하예요. 털가죽과 빨대 ㉠을 떠올려 봐요', '둘 다 (−)전하예요. 빨대 ㉠과 ㉡을 떠올려 봐요'][i], 3600); return; } S.pr[i] = 1; if (full(S.pr)) sound.chime(); else sound.ding(); shell.clearBubbles(); }
/** 문지르기: 1.5만큼 지나갈 때마다 전자가 1개씩, 6개까지 */
function rub(k, dx) {
  A.rb = (A.rb || 0) + Math.abs(dx); A.lx = (A.lx || 0) + Math.abs(dx); live = .4; if (A.lx > .9) { A.lx = 0; sound.rustle?.(); } if (A.rb < 1.5) return; A.rb = 0;
  if (k < 2) { if (S.q[k] >= CAP) { if (!A.mx) hi(topP(), '더 문질러도 전자가 거의 옮겨 가지 않아요', 2600); A.mx = 1; return; } S.q[k]++; sound.tap(); if (S.q[k] === 4) sound.ding(); }
  else if (k === 2) { if (S.wt) { S.ws++; A.lk = 1; if (S.ws === 4) sound.ding(); } else if (S.c < CAP) { S.c++; sound.tap(); } }
  else if (S.v < CAP) { S.v++; sound.tap(); if (S.v === 4) sound.ding(); }
  push();
}
function nextG() { S.wn = 1; S.wt = 0; enter(); }
function wet(i) { if (S.wt === i) return; S.wt = i; live = 1; if (i) { S.c = 0; hi(topP(), '습한 날이 되자 모였던 전하가 빠져나가 다시 중성이 되었어요', 2600); sound.soft?.(); } else sound.ding(); push(); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = .7) => (Math.abs(x - p.x) < Math.max(34, L * r) && Math.abs(y - p.y) < Math.max(30, L * r * s) ? { n, x: p.x, y: p.y } : null); if (Q()) return o([...[0, 1, 2].map((i) => bx('c' + i, qH(i))), Q()[0] === 'dq' && nr('o0', obP(0), 1.7, .5)]);
  if (S.g === 'g1') return o([prw() && [0, 1].map((i) => !S.sg[i] && bx('s' + i, c2G(i))).find(Boolean), nr('f0', fuP(), 1.6, .55)]);
  if (S.g === 'g2') { if (!S.mt) return nr('m0', sa0P(), 2.4, .3); return o([...(pcw() ? [0, 1].map((i) => bx('p' + i, pcG(i))) : []), ...(LK() ? [0] : [0, 1]).map((k) => nr('o' + k, obP(k), k ? 1.3 : 1.7, .5))]); }
  if (g3s()) return o([gsw() && [0, 1].map((i) => !S.gs[i] && bx('s' + i, c2G(i))).find(Boolean), nr('v0', fuP(), 1.6, .55)]); if (wtS()) { const g = wtG(); if (x > g.x0 - 40 && x < g.x1 + 40 && Math.abs(y - g.y) < 34) return { n: 'w0', x: wtP().x, y: g.y }; } return nr('b0', cbP(), 1.5, .6);
}
function grab() { live = .3; A.rb = 0; A.mx = 0; A.px = null; }
/** 문지르는 물체의 자리: 막대 가까이에서는 막대에 닿음 */
function rubAt(d) {
  const c = lab.pick(d.x, d.y, .5), n = d.n[0]; if (n === 'b') { const x = clamp(c.x, BKX[0] + .3, BKX[1] - .1), on = Math.abs(c.y - bkY(x) - .3) < .95 && c.x > BKX[0] - .7 && c.x < BKX[1] + .8; return on ? { k: 2, p: [x, bkY(x) + .12, .55], x } : { k: -1, p: [c.x, c.y, .8] }; }
  const ys = n === 'v' ? [glY] : SY_; let k = -1; ys.forEach((y, i) => { if (Math.abs(c.y - y) < .72 && c.x > -4.6 && c.x < 3.4) k = i; }); if (k < 0) return { k, p: [c.x, c.y, .6] }; const x = clamp(c.x, -2.9, 1.7); return { k: n === 'v' ? 3 : k, p: [x, ys[k] + (n === 'v' ? .1 : .2), .42], x };
}
function move(d) {
  live = .3; const n = d.n[0]; if ('fbv'.includes(n)) { const r = rubAt(d); A.on = r.k; if (r.k >= 0 && A.px !== null && A.ok === r.k) rub(r.k, r.x - A.px); A.px = r.k >= 0 ? r.x : null; A.ok = r.k; }
  else if (n === 'o') { const k = +d.n[1], [x, z] = pk(d.x, d.y); A.h = k; A.hp = [clamp(x - obX(k), -5.4, tall() ? 2.2 : 4.4), clamp(z, -3.4, 3.6)]; const c = [Math.cos(A.th) * L2 / 2, -Math.sin(A.th) * L2 / 2]; if (A.t0 === null) A.t0 = A.th; }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''); live = .5; A.on = -1; A.px = null; A.rb = 0;
  if (n[0] === 'o') { A.h = -1; A.hp = null; A.t0 = null; if (still) hi({ x: d.x, y: d.y - 60 }, '빨대 ㉠의 끝 옆으로 끌어요', 2000); else if (!LK() && !(i ? S.pl : S.pu)) hi(topP(), '빨대 ㉠의 끝에 조금 더 가까이 가져가 봐요', 2200); if (LK() && S.fa && S.ne) S.dk = 1; talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if ('fbv'.includes(n[0])) { if (still) hi({ x: d.x, y: d.y - 60 }, n[0] === 'b' ? '고양이의 등 위로 끌어 좌우로 빗어요' : '막대 위로 끌어 좌우로 문질러요', 2200); }
  else if (n[0] === 's') { const k = [0, 1].find((j) => Math.abs(d.x - s2G(j).x) < 130 && Math.abs(d.y - s2G(j).y) < 46); if (k === undefined) hi({ x: W.W / 2, y: s2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); else if (S.g === 'g1') put2('sg', i, k, ['털가죽은 전자를 잃었어요. 무엇이 더 많이 남았을까요?', '빨대는 전자를 얻었어요. 무엇이 더 많아졌을까요?']); else put2('gs', i, k, ['표에서 유리 막대의 (+)전하와 전자 수를 견주어 봐요', '표에서 명주 헝겊의 (+)전하와 전자 수를 견주어 봐요']); }
  else if (n[0] === 'p') { const k = [0, 1, 2].find((j) => Math.abs(d.x - p3G(j).x) < p3G(j).w * .55 && Math.abs(d.y - p3G(j).y) < 46); if (k !== undefined) putP(i, k); else hi({ x: W.W / 2, y: p3G(0).y - 120 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'm') { const p = pinP(); if (!still && Math.hypot(d.x - p.x, d.y - p.y) < lab.u * 1.4) { S.mt = 1; sound.ding(); hi(topP(), '빨대 ㉠이 침핀 위에서 자유롭게 돌 수 있어요', 2600); } else hi({ x: d.x, y: d.y - 60 }, '기둥 위로 끌어 봐요', 2000); }
  else if (n[0] === 'w') wet(still ? 1 - S.wt : d.x > W.W / 2 ? 1 : 0);
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { if (prw()) { const i = S.sg.indexOf(0); put2('sg', i, i, []); } else { A.rb = 1.5; rub(S.uq === 0 ? 1 : 0, 0); A.rb = 0; } }
  else if (S.g === 'g2') { if (!S.mt) { S.mt = 1; sound.ding(); } else if (!S.pu || !S.pl) { const k = S.pu ? 1 : 0; A.au = { k, t: 0 }; } else if (pcw()) { const i = S.pr.indexOf(0); putP(PRA[i], i); } else A.au = { k: 0, t: 0 }; }
  else if (g3s()) { if (gsw()) { const i = S.gs.indexOf(0); put2('gs', i, i, []); } else { A.rb = 1.5; rub(3, 0); A.rb = 0; } } else if (S.hq === 2 && S.ws >= 4) nextG(); else if (S.hq === 2 && !S.wt) wet(1); else { A.rb = 1.5; rub(2, 0); A.rb = 0; }
  live = .5; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
function go3(g, to, dt, k = 9) { if (!g.p) { g.p = 1; g.position.set(...to); } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); if (mv > .02) live = Math.max(live, .1); g.position.set(...g.position.toArray().map((v, j) => damp(v, to[j], k, dt))); return mv; }
const far = (g, v) => { g.visible = v; };
/** 물체 셋(털·막대 둘) 안의 알갱이 자리 */
function chg(sets, dt) {
  let ip = 0, ie = 0; PLUS.forEach((m) => { m.visible = false; }); ELE.forEach((m) => { m.visible = false; }); const own = ELE.own ??= []; sets.forEach((s) => { for (let i = 0; i < s.p; i++) { const m = PLUS[ip++], p = s.pos(i, 1, s.p); m.visible = true; m.position.set(...p); } });
  const tot = sets.reduce((a, s) => a + s.e, 0); if (own.k !== sets.map((s) => s.id).join()) { own.length = 0; own.k = sets.map((s) => s.id).join(); sets.forEach((s, j) => { for (let i = 0; i < s.e; i++) own.push(j); }); } const cnt = sets.map((_, j) => own.filter((v) => v === j).length); for (let g = 0; g < 60; g++) { const o = cnt.findIndex((c, j) => c > sets[j].e), u = cnt.findIndex((c, j) => c < sets[j].e); if (o < 0 || u < 0) break; let k = own.lastIndexOf(o); own[k] = u; cnt[o]--; cnt[u]++; ELE[k].fl = 1; } const n = sets.map(() => 0);
  for (let i = 0; i < tot; i++) { const m = ELE[i], j = own[i], s = sets[j], q = s.pos(n[j]++, -1, s.e); m.visible = true; if (!m.p) { m.p = 1; m.position.set(...q); } const mv = Math.hypot(m.position.x - q[0], m.position.y - q[1]); if (mv > .02) live = Math.max(live, .1); const k = m.fl ? 7 : 40; if (mv < .05) m.fl = 0; m.position.set(damp(m.position.x, q[0], k, dt), damp(m.position.y, q[1], k, dt), damp(m.position.z, q[2], k, dt)); }
}
const inBar = (y) => (i, s, n) => { const w = SL - .7; return s > 0 ? [-.6 - w / 2 + (i + .5) * w / n, y + .1, .3] : [-.6 - w / 2 + (i + .5) * w / n, y - .13, .32]; }, inFur = (c, w = 2.3) => (i, s, n) => { const N = Math.max(10, Math.ceil(n / 2)), r = i % 2, k = i >> 1, m = Math.ceil(n / 2); return [c[0] - w / 2 + (k + .5) * w / m, c[1] + (s > 0 ? (r ? .36 : .02) : (r ? .19 : -.15)) - .08, c[2] + .55]; };
const cnt = (n) => (n ? `<b style="color:${n > 0 ? '#C2321F' : '#2465C8'}">${n > 0 ? '(+)' : '(−)'}전하</b>` : '중성');
function lens(n, dt, on, up, lo) { LEN.visible = on; if (!on) return; LEN.position.set(...lnL()); LEN.scale.setScalar(tall() ? .92 : 1); const m = Math.min(3, Math.floor(n / 2)); if (LEN.m !== m) { LEN.m = m; live = Math.max(live, 1); } LEN.e.forEach((e, i) => { const t = i < 6, a = Math.floor(i / 2), ix = a % 3 - (3 - m), gone = (up ? t : !t) && i % 2 === 1 && ix >= 0, h = LEN.at[gone ? (up ? 3 + ix : ix) : a], w = A.t * 1.6 + i * Math.PI + a, r = .31, to = gone ? [h[0], h[1] + (up ? .5 : -.5), .1] : [h[0] + Math.cos(w) * r, h[1] + Math.sin(w) * r, .1]; const k = 9; if (!e.p) { e.p = 1; e.position.set(...to); } e.position.set(...to.map((v, j) => damp(e.position.toArray()[j], v, k, dt))); }); nm('l0', at(lnL()[0], lnL()[1] + 1.62, .4), '원자 모형 <small><b style="color:#D9372C">●</b>원자핵 <b style="color:#2465C8">●</b>전자</small>'); nm('l1', at(lnL()[0] - 1.05, lnL()[1] + .95, .5), up); nm('l2', at(lnL()[0] - 1.05, lnL()[1] - 1.0, .5), lo); }
function rubS(V_, d, dt, idle) {
  const q = Q(), T = tall(), gl = S.g === 'g3', C = gl ? SLK : FUR, n = gl ? 'v0' : 'f0', hd = d && d.n === n, r = hd && rubAt(d), sl = !window.__stage?.hush && (gl ? gsw() : prw()), h = hd ? r.p : fuL(); far(STR[0], !gl); far(STR[1], !gl); far(HLD, !gl); far(GLA, gl); far(SLK, gl); far(FUR, !gl); go3(C, h, dt, hd ? 40 : 8); C.y.visible = !q && (idle || !!hd) && !(hd && r.k >= 0); const c = C.position.toArray();
  chg(gl ? [{ id: 'silk', p: 10, e: 10 + S.v, pos: inFur(c, 2.1) }, { id: 'glass', p: 10, e: 10 - S.v, pos: inBar(glY) }] : [{ id: 'fur', p: 20, e: 20 - S.q[0] - S.q[1], pos: inFur(c) }, { id: 'a', p: 10, e: 10 + S.q[0], pos: inBar(SY_[0]) }, { id: 'b', p: 10, e: 10 + S.q[1], pos: inBar(SY_[1]) }], dt);
  LEN.lo.material.color.set(gl ? 0xE2EFF4 : S.uq === 0 && S.q[1] ? 0xF8D3E1 : 0xCDEAF6); lens(gl ? S.v : S.uq === 0 && S.q[1] ? S.q[1] : S.q[0], dt, !(q && T), gl ? '' : '털가죽', gl ? '유리 막대' : '빨대'); if (gl && !(q && T)) nm('l1', at(lnL()[0] - 1.05, lnL()[1] + .95, .5), '명주 헝겊');
  if (!(q && T)) { if (!hd) nm('fu', at(h[0] - (T ? 0 : 0), h[1] - .85, .5), gl ? '명주 헝겊' : '털가죽'); if (gl) nm('sa', at(T ? 1.6 : 3.1, glY - .55, .3), '유리 막대'); else [0, 1].forEach((k) => nm('s' + k, at(T ? 1.9 : 3.15, SY_[k] - .55, .3), `빨대 ${'㉠㉡'[k]}`)); }
  const R = gl ? [['명주 헝겊', 10, 10 + S.v], ['유리 막대', 10, 10 - S.v]] : [['털가죽', 20, 20 - S.q[0] - S.q[1]], ['빨대 ㉠', 10, 10 + S.q[0]], ['빨대 ㉡', 10, 10 + S.q[1]]], kn = gl ? full(S.gs) : full(S.sg), tS = R.reduce((a, v) => a + v[1], 0); if (!(T && q && q[0] === 'pd')) tag('tb', T ? { x: W.W / 2, y: W.H - (q ? 434 : sl ? 345 : 230) } : { x: W.W * .87, y: W.H * (q || sl ? .3 : .42) }, 'name', T && (q || sl) ? tb([['', ...R.map((v) => v[0]), '모두'], ['(+)전하', ...R.map((v) => v[1]), tS], ['전자', ...R.map((v) => v[2]), tS], ...(kn ? [['띤 전하', ...R.map((v) => cnt(v[1] - v[2])), '']] : [])].map((r) => `<tr>${r.map((t) => td(t)).join('')}</tr>`).join(''), 15) : tb(`<tr style="color:#54655D">${td('')}${td('(+)전하')}${td('전자')}${kn ? td('띤 전하') : ''}</tr>${R.map(([t, a, b]) => `<tr>${td(t, 'text-align:left')}${td(a)}${td(`<b style="color:#2465C8">${b}</b>`)}${kn ? td(cnt(a - b)) : ''}</tr>`).join('')}<tr style="border-top:1px solid #D5DDD8">${td('모두', 'text-align:left')}${td(tS)}${td(tS)}${kn ? td('') : ''}</tr>`, T ? 15 : 15) + '<small style="margin:0">알갱이 수는 모형이에요</small>');
  if (sl) cards2(V_, d, gl ? S.gs : S.sg, gl ? ['유리 막대', '명주 헝겊'] : ['털가죽', '빨대 ㉠']);
}
function cards2(V_, d, a, N) { const h = d && d.n[0] === 's' ? +d.n[1] : -1; N.forEach((t, i) => tag('sn' + i, { x: s2G(i).x, y: s2G(i).y - 56 }, 'name', t)); V_.back = (c) => { [0, 1].forEach((i) => { if (a[i]) card(W, c, s2G(i), SGC[i], true); else slot(c, s2G(i), h >= 0); }); SGC.forEach((t, i) => { if (i !== h && !a[i]) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, SGC[h]); }
/** 전기력: 끝마다 F = 전하의 곱 / (거리² + .5). 가까울수록 큼 */
function sForce(V_, d, dt, idle) {
  const q = Q(), T = tall(), hm = d && d.n === 'm0', au = A.au; if (!S.mt) { const c = hm && pk(d.x, d.y, 1.6); go3(SA, hm ? [c[0], 1.6, c[1]] : SA0(), dt, hm ? 40 : 8); } else go3(SA, [0, PY, 0], dt, 12); SA.y.visible = !S.mt && (idle || !!hm); PIN.visible = !!S.mt;
  if (au) { au.t += dt; live = Math.max(live, .1); const h = HM()[au.k], s = au.k ? -1 : 1, f = clamp(au.t / 1.2, 0, 1), e = [s * L2 / 2 * Math.cos(A.th), -s * L2 / 2 * Math.sin(A.th)]; A.h = au.k; A.hp = [h[0] + (e[0] + s * .2 - h[0]) * f, h[1] + (e[1] + .9 - h[1]) * f]; if (au.t > 2.4) { A.au = null; A.h = -1; A.hp = null; A.t0 = null; if (LK() && S.fa && S.ne) S.dk = 1; talk(); push(); } else if (A.t0 === null) A.t0 = A.th; }
  let arr = null; A.F = 0; if (S.mt && A.h >= 0 && A.hp) {
    const k = A.h, sg = k ? -1 : 1, P = k ? [A.hp[0] + .8 * (A.hp[0] < 0 ? .9 : 0), A.hp[1]] : A.hp; let tq = 0; [1, -1].forEach((s) => { const e = [s * L2 / 2 * Math.cos(A.th), -s * L2 / 2 * Math.sin(A.th)], dx = e[0] - P[0], dz = e[1] - P[1], r = Math.hypot(dx, dz) || .01, F = sg * 1 / (r * r + .5), fx = F * dx / r, fz = F * dz / r; tq += e[1] * fx - e[0] * fz; if (Math.abs(F) > Math.abs(A.F)) { A.F = F; A.r = r; arr = { e, u: [sg * dx / r, sg * dz / r], F: Math.abs(F) }; } });
    if (!LK()) { if (k && A.r < .75) A.w *= Math.exp(-14 * dt); else A.w += tq * 1.5 * dt; if (A.t0 !== null && A.r < 3.4 && Math.abs(A.th - A.t0) > .3) { if (k ? !S.pl : !S.pu) { S[k ? 'pl' : 'pu'] = 1; sound.chime(); hi(topP(), k ? '빨대 ㉠이 털가죽 쪽으로 끌려왔어요' : '빨대 ㉠이 빨대 ㉡에서 밀려났어요', 3000); push(); } } } else { if (A.r > 2.4 && !S.fa) S.fa = 1; if (A.r < 1.1 && S.fa && !S.ne) { S.ne = 1; sound.ding(); push(); } }
  }
  A.w *= Math.exp(-2.2 * dt); if (LK()) { A.w = 0; const z = Math.round(A.th / Math.PI) * Math.PI; if (Math.abs(A.th - z) > .004) live = Math.max(live, .1); A.th = damp(A.th, z, 4, dt); } A.th += A.w * dt; if (Math.abs(A.w) > .01) live = Math.max(live, .1); SA.rotation.y = S.mt ? A.th : 0;
  OB.forEach((g, k) => { const on = !!S.mt && !(LK() && k), h = A.h === k && A.hp; g.visible = on; if (!on) { g.p = null; return; } const H0 = HM()[k]; go3(g, h ? [A.hp[0], PY, A.hp[1]] : [H0[0], PY, H0[1]], dt, h ? 40 : 7); g.y.visible = (!q || (q[0] === 'dq' && !k)) && (idle || !!h) && !A.au; if (!h) nm('o' + k, at(H0[0] + obX(k), PY - .2, H0[1] + .5), k ? '빨대를 문지른 털가죽' : '문지른 빨대 ㉡', 22); }); [[NA_, S.q[0]], [NB_, S.q[1]], [NF_, S.q[0] + S.q[1]]].forEach(([L, n]) => L.forEach((m, i) => { m.visible = i < (n || 6); }));
  if (!q || !T) { if (S.mt) nm('sa', at(0, PY + .55, 0), LK() ? '빨대 ㉠ <small>고정했어요</small>' : '빨대 ㉠', -14); else nm('sa', sa0P(), '문지른 빨대 ㉠', 42); }
  if (LK() && q) tag('dqt', { x: qS().x, y: qS().y - 50 }, 'name', '빨대 ㉡이 가까워질수록 전기력의 세기는?'); if (LK()) { const b = Math.round(clamp(Math.abs(A.F) / 1.3, 0, 1) * 10); tag('fg', { x: W.W / 2, y: W.top + (T ? 90 : 30) }, 'name', `전기력의 세기 <span style="letter-spacing:1px;color:#C2321F">${'▮'.repeat(b)}</span><span style="letter-spacing:1px;color:#CBD3CE">${'▮'.repeat(10 - b)}</span>`); }
  const N = pcw(), hp = d && d.n[0] === 'p' ? +d.n[1] : -1, ball = (c, x, y, s) => { c.fillStyle = s > 0 ? '#D9372C' : '#2465C8'; c.beginPath(); c.arc(x, y, 19, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 10, y - 2.5, 20, 5); if (s > 0) c.fillRect(x - 2.5, y - 10, 5, 20); }, AW = (c, x0, y0, x1, y1, w = 5) => { const g = Math.atan2(y1 - y0, x1 - x0); c.lineCap = 'round'; for (const [s, l] of [['#fff', w + 5], ['#C2321F', w]]) { c.strokeStyle = s; c.lineWidth = l; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.moveTo(x1 - Math.cos(g - .6) * 13, y1 - Math.sin(g - .6) * 13); c.lineTo(x1, y1); c.lineTo(x1 - Math.cos(g + .6) * 13, y1 - Math.sin(g + .6) * 13); c.stroke(); } };
  V_.back = (c) => {
    if (arr && arr.F > .1) { const l = .35 + arr.F * 1.4, a = at(arr.e[0], PY, arr.e[1]), b = at(arr.e[0] + arr.u[0] * l, PY, arr.e[1] + arr.u[1] * l); AW(c, a.x, a.y, b.x, b.y, 6); }
    if (N && !(window.__stage?.hush && !full(S.pr))) { [[1, 1], [1, -1], [-1, -1]].forEach(([a, b], i) => { const g = p3G(i); ball(c, g.x - 34, g.y - 56, a); ball(c, g.x + 34, g.y - 56, b); if (S.pr[i]) { if (PRA[i]) { AW(c, g.x - 88, g.y - 56, g.x - 60, g.y - 56, 4); AW(c, g.x + 88, g.y - 56, g.x + 60, g.y - 56, 4); } else { AW(c, g.x - 60, g.y - 56, g.x - 92, g.y - 56, 4); AW(c, g.x + 60, g.y - 56, g.x + 92, g.y - 56, 4); } card(W, c, g, PRC[PRA[i]], true); } else slot(c, g, hp >= 0); }); PRC.forEach((t, i) => { if (i !== hp) card(W, c, pcG(i), t); }); }
  }; if (hp >= 0) V_.front = (c) => card(W, c, { ...pcG(0), x: d.x, y: d.y }, PRC[hp]);
}
function sCat(V_, d, dt, idle) {
  const q = Q(), T = tall(), hd = d && d.n === 'b0', r = hd && rubAt(d), f = clamp((S.wt ? (A.lk ? .1 : 0) : S.c / CAP), 0, 1); A.hr = damp(A.hr ?? f, f, 5, dt); if (Math.abs(A.hr - f) > .003) live = Math.max(live, .1); const near = hd && S.c ? clamp(1 - Math.abs(lab.pick(d.x, d.y, .5).y - 3.1) / 2.2, 0, 1) * S.c / CAP : 0; A.lean = damp(A.lean, near, 8, dt); hairs(A.hr, hd ? lab.pick(d.x, d.y, .5).x : 0, A.lean);
  go3(CMB, hd ? r.p : cbL(), dt, hd ? 40 : 8); CMB.y.visible = !q && (idle || !!hd) && !(hd && r.k >= 0); CMB.e.forEach((e, i) => { e.visible = i < S.c; }); CPL.forEach((e, i) => { e.visible = i < S.c; }); if (!(q && T)) { if (!hd) nm('cb', at(cbL()[0], cbL()[1] - .5, .8), '빗'); nm('ct', at(-.4, .95, 1), '고양이 털'); }
  if (!(q && T) || q) tag('tb', T ? { x: W.W / 2, y: W.H - (q ? 414 : wtS() ? 290 : 220) } : { x: W.W * .87, y: W.H * .36 }, 'name', tb(`<tr style="color:#54655D">${td('')}${td('(+)전하')}${td('전자')}</tr><tr>${td('고양이 털', 'text-align:left')}${td(10)}${td(`<b style="color:#2465C8">${10 - S.c}</b>`)}</tr><tr>${td('빗', 'text-align:left')}${td(10)}${td(`<b style="color:#2465C8">${10 + S.c}</b>`)}</tr>`, 15) + `<small style="margin:0">화면에는 남는 전하만 그렸어요</small>`);
  if (wtS() && !q) { const g = wtG(), p = wtP(); V_.back = (c) => { c.lineCap = 'round'; c.strokeStyle = '#9DAAA4'; c.lineWidth = 6; c.beginPath(); c.moveTo(g.x0, g.y); c.lineTo(g.x1, g.y); c.stroke(); [0, 1].forEach((i) => { c.fillStyle = '#5E6F67'; c.beginPath(); c.arc(wtP(i).x, g.y, 6, 0, 7); c.fill(); }); c.fillStyle = '#F2B138'; c.beginPath(); c.arc(d && d.n === 'w0' ? clamp(d.x, g.x0, g.x1) : p.x, g.y, 17, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }; ['건조한 날', '습한 날'].forEach((t, i) => nm('w' + i, wtP(i), t, 34)); }
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh), BGC = { g1: new THREE.Color(0xE9EEF3), g2: new THREE.Color(0xEFEBE2), g3: new THREE.Color(0xE6F0EC) }; ROOM.forEach((m) => { m.visible = false; }); let bgk = '', mdk = '';
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += live > 0 || d ? dt : 0; live = Math.max(0, live - dt);
  if (bgk !== S.g) { bgk = S.g; lab.scene.background = BGC[S.g]; } const R1 = S.g === 'g1' || (S.g === 'g3' && g3s()), md = S.g + R1 + !!Q() + prw() + pcw() + gsw() + LK() + wtS(); if (md !== mdk) { mdk = md; live = 1; }
  frame(); T1.visible = !!R1; T2.visible = S.g === 'g2'; T3.visible = S.g === 'g3' && !R1; if (!R1) { FUR.visible = false; LEN.visible = false; PLUS.forEach((m) => { m.visible = false; }); ELE.forEach((m) => { m.visible = false; }); } (R1 ? rubS : S.g === 'g2' ? sForce : sCat)(V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, fuP, stP, glP, s2G, c2G, sa0P, pinP, obP, obT, p3G, pcG, cbP, bkP, wtP } };   // 자동 점검용
