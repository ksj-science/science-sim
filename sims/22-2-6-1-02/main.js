// 소화계 — ① 침의 소화 작용(아이오딘·베네딕트 반응, 온도) ② 음식이 지나는 길과 소화효소 ③ 작은창자에서 흡수 (A안, 3D)
import { loft3, limb3, hand3 } from '../../lib/people3d.js';
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  pd: { t: ['A에 많이 남아요', 'B에 많이 남아요', '둘 다 남지 않아요'], a: -1 },
  wq: { t: ['증류수가 녹말을 녹여서', '침이 녹말을 엿당으로 분해해서', '따뜻한 물이 녹말을 없애서'], a: 1, w: ['증류수를 넣은 것은 A예요. A에는 녹말이 남아 있나요?', '', 'A도 따뜻한 물에 함께 넣었어요. A의 녹말은 없어졌나요?'] },
  tq: { t: ['온도와 관계없이 잘 작용해요', '뜨거울수록 더 잘 작용해요', '체온과 비슷할 때 잘 작용해요'], a: 2, w: ['5 ℃와 35 ℃에서 B의 결과가 같은가요?', '90 ℃에서 B의 녹말이 분해되었나요?', ''] },
  bq: { t: ['지방을 아미노산으로 분해해요', '지방을 작은 덩어리로 흩어 놓아요', '지방을 바로 흡수해요'], a: 1, w: ['아미노산은 단백질이 분해되어 생겨요', '', '쓸개즙이 닿았을 때 지방 덩어리가 어떻게 되었는지 떠올려 봐요'] },
  aq: { t: ['작아야 흡수될 수 있어서', '음식의 맛을 좋게 하려고', '작은창자를 비우려고'], a: 0, w: ['', '맛은 입에서 느껴요. 녹말과 포도당 가운데 융털을 통과한 것은 무엇인가요?', '녹말과 포도당 가운데 융털을 통과한 것은 무엇인가요?'] },
};
const O4 = () => [0, 0, 0, 0], fresh = () => ({ g: 'g1', m: O4(), pd: -1, wm: 0, i: O4(), bh: 0, wq: -1, tp: 1, sh: -1, ex: [0, 0, 0], tq: -1, u: 0, e: [0, 0, 0, 0, 0, 0, 0], bq: -1, big: 0, ab: [0, 0, 0], aq: -1, fl: [0, 0, 0] });
/* m: 시험관에 넣은 증류수·침, pd: 예상, wm: 35℃ 물에 담금, i: 시약(0·1 아이오딘, 2·3 베네딕트), bh: 가열함, tp: 물의 온도(0 5℃ 1 35℃ 2 90℃), sh: 지금 보이는 온도별 결과, ex: 해 본 온도, u: 음식의 자리(0~1), e: 쓴 소화효소(EN 차례), big: 큰 알갱이를 융털에 대어 봄, ab: 흡수된 영양소, fl: 짝 맞추기, 나머지: 카드 답 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, run: null, lv: [0, 0, 0], ku: 0 }); let A = fr();
const TT = [5, 35, 90], TW = ['차가운 물', '따뜻한 물', '뜨거운 물'], KR = [.05, .6, 0], left = (t) => Math.exp(-KR[t] * 10);   // 10분 뒤 남은 녹말
const iodN = (s) => (s > .05 ? '청람색' : '변화 없음'), benN = (m) => (m >= .5 ? '황적색' : m >= .1 ? '조금 변함' : '변화 없음');
const EN = [['아밀레이스', '침', 0], ['펩신', '위액', 1], ['아밀레이스', '이자액', 0], ['트립신', '이자액', 1], ['쓸개즙', '간에서 만듦', 2], ['라이페이스', '이자액', 2], ['작은창자의 소화효소', '', -1]], EC = [0x3FA7A0, 0xC2504A, 0x3FA7A0, 0x8E5BB5, 0x6F9A2E, 0x3D7EC4, 0xD0679D], ST_ = [[0], [1], [2, 3, 4, 5, 6]], RW = ['녹말', '단백질', '지방'];
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));


const tubeV = (r, h, col) => { const p = [[0, 0]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } p.push([r, h * .5], [r, h]); return new Vessel({ profile: p, liquid: col, wall: .025, blob: false }); };

/* ───────── 스포이트와 시약병 ───────── */
const GLS = new THREE.MeshPhysicalMaterial({ color: 0xF2FAFC, transparent: true, opacity: .42, roughness: .08, clearcoat: 1, depthWrite: false });
function dropper(col) { const g = new THREE.Group(), y = new THREE.MeshStandardMaterial({ color: YE, roughness: .45 }); g.y = y; const t = mesh(lathe([[.018, 0], [.035, .1], [.075, .28], [.085, .95], [.06, 1], [0, 1]], 24), GLS), l = mesh(lathe([[0, .02], [.02, .05], [.055, .28], [.062, .62], [0, .62]], 24), mat(col, { roughness: .3 })), h = mesh(lathe([[.1, .92], [.12, .96], [.11, 1.06], [.14, 1.18], [.16, 1.36], [.13, 1.52], [.05, 1.6], [0, 1.61]], 28), y); t.renderOrder = 8; g.add(l, t, sh(h)); return g; }
const bottle = (col) => { const g = new THREE.Group(), b = mesh(lathe([[0, 0], [.27, 0], [.3, .05], [.3, .48], [.22, .6], [.15, .64], [.15, .74], [.17, .75]], 36), new THREE.MeshPhysicalMaterial({ color: 0xE6F1F3, transparent: true, opacity: .4, roughness: .1, clearcoat: 1, depthWrite: false })), l = mesh(new THREE.CylinderGeometry(.275, .265, .4, 36), mat(col, { roughness: .35 }), 0, .23); b.renderOrder = 8; g.add(l, b, blob(.4)); l.castShadow = true; return g; };
const DRG = new THREE.SphereGeometry(.07, 14, 10);

/* ───────── ① 시험관 A·B와 물 ───────── */
const T2 = new THREE.Group(); lab.add(T2); const TX = [-3.2, -2.3, -1.4, -.5], TB_ = .22, TR = .27, TH = 1.75, HX = () => (tall() ? .9 : 2.1), add2 = (v) => { T2.add(v); lab.vessels.includes(v) || lab.vessels.push(v); if (v.blob) T2.add(v.blob); return v; };
{ const wd = mat(0xB98A55, { roughness: .75 }), b = rbox(3.9, .16, .9, .1, wd); b.position.x = -1.85; T2.add(sh(b)); [-3.72, .02].forEach((x) => { const p = rbox(.14, 1.25, .5, .05, wd); p.position.set(x, .14, -.1); T2.add(sh(p)); }); const bar = rbox(3.8, .1, .16, .04, wd); bar.position.set(-1.85, 1.2, -.42); T2.add(sh(bar)); TX.forEach((x) => { const t = mesh(new THREE.TorusGeometry(TR + .05, .03, 10, 44), steelMat, x, 1.25, 0); t.rotation.x = Math.PI / 2; T2.add(sh(t)); }); }
const HP = new HotPlate(2.5); T2.add(HP); const BK = add2(beaker(1.02, 1.3, { marks: null, liquid: 0x9CD0E6 })); BK.lv = .95; BK.L.u.uA.value = .34; const BB = new Bubbles(18, .8), STM = new Steam(14, .8); BK.inside.add(BB); T2.add(STM);
const TUL = (() => { const r = TR - .012, p = [[0, 0]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } p.push([r, 1], [0, 1]); return lathe(p, 36); })(), TU = TX.map((x) => { const v = add2(tubeV(TR, TH, 0xDFF0F8)); v.L.u.uA.value = .86; v.lv = 0; v.k = 0; v.sol = mesh(TUL, mat(0xDFF0F8, { roughness: .25 })); v.sol.position.y = .012; v.add(v.sol); v.rg = mesh(new THREE.TorusGeometry(TR + .05, .035, 10, 40), yel(), 0, TH - .1); v.rg.rotation.x = Math.PI / 2; v.add(v.rg); return v; });
const RC_ = [0xCFE9F6, 0xF3F1E8, 0xC98F3C, 0x2F86D6], B2 = RC_.map((c) => { const g = bottle(c); T2.add(g); return g; }), D2 = RC_.map((c) => { const g = dropper(c); T2.add(g); return g; }), DR = TX.map(() => { const m = mesh(DRG, mat(0x2F86D6, { roughness: .2 })); m.visible = false; T2.add(m); return m; });

/* ───────── ② 몸속 소화 기관 ───────── */
const T1 = new THREE.Group(); lab.add(T1); const BD = new THREE.Group(); T1.add(BD);
/** 굵기가 달라지는 관 */
function gut(pts, rf, m, n = 80, k = 26) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), F = c.computeFrenetFrames(n), P = [], I = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), r = rf(i / n); for (let j = 0; j <= k; j++) { const a = j / k * 6.2832, s = Math.sin(a) * r, q = -Math.cos(a) * r; P.push(p.x + q * F.normals[i].x + s * F.binormals[i].x, p.y + q * F.normals[i].y + s * F.binormals[i].y, p.z + q * F.normals[i].z + s * F.binormals[i].z); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.c = c; return e; }
const noisy = (g, k, sd) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + k * (Math.sin(v.x * 5 + sd) * Math.cos(v.y * 6 + sd * 2) + Math.sin(v.z * 7 + sd)); p.setXYZ(i, v.x * f, v.y * f, v.z * f); } g.computeVertexNormals(); return g; };
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const SKN = new THREE.MeshPhysicalMaterial({ color: 0xF0C3A2, roughness: .6, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide });
{ const put = (m) => { m.traverse((e) => { e.renderOrder = 1; e.castShadow = e.receiveShadow = false; }); BD.add(m); return m; }, end = (t) => Math.sqrt(Math.max(0, 1 - (Math.max(0, .06 - t) / .06) ** 2)), HD = new THREE.SphereGeometry(1, 48, 36), p = HD.attributes.position;
  put(loft3([[-.55, 0, 0], [-.54, .9, .46], [-.1, 1.2, .64], [.5, 1.12, .6], [1.2, 1.02, .56], [2.1, 1.15, .62], [2.8, 1.36, .64], [3.15, 1.36, .56], [3.38, 1.06, .46], [3.55, .66, .38], [3.75, .42, .34], [4.1, .36, .33]], SKN, 60)).position.z = -.1;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, -y); p.setXYZ(i, p.getX(i) * .7 * (1 - .18 * t * t), y * .87, p.getZ(i) * .7 * (1 - .06 * t * t)); } HD.computeVertexNormals(); put(mesh(HD, SKN, 0, 4.76, -.1));
  [-1, 1].forEach((k) => { put(limb3([[k * 1.12, 3.08, -.12], [k * 1.44, 2.5, -.14], [k * 1.62, 1.75, -.12], [k * 1.74, 1.1, -.04], [k * 1.84, .42, .06]], (t) => (.3 - .13 * t) * end(t), SKN, 60)); const h = put(hand3(SKN, 0, k)); h.position.set(k * 1.835, .47, .06); h.rotation.set(-.1, 0, k * .1); h.scale.setScalar(5); const e = put(mesh(new THREE.SphereGeometry(1, 20, 16), SKN, k * .71, 4.74, -.12)); e.scale.set(.08, .18, .12);
    const y = mesh(new THREE.SphereGeometry(1, 18, 14), mat(0x3A2C26, { roughness: .3 }), k * .27, 4.93, .54); y.scale.set(.062, .085, .04); const b = mesh(new THREE.CapsuleGeometry(.02, .14, 4, 10), mat(0x6B4A3A), k * .28, 5.13, .5); b.rotation.set(0, k * .4, Math.PI / 2 - k * .03); BD.add(y, b); });
  const n = put(mesh(new THREE.SphereGeometry(1, 18, 14), SKN, 0, 4.72, .6)); n.scale.set(.075, .1, .1); }
const OR = {}; { const g = (k, m, cs = true) => { m.castShadow = cs; m.receiveShadow = true; BD.add(m); OR[k] = m; return m; };
  const mo = mesh(new THREE.SphereGeometry(1, 28, 20), fl(0xB8404A), 0, 4.42, .42); mo.scale.set(.26, .12, .2); g('입', mo); [-.42, .42].forEach((x) => { const m = mesh(noisy(new THREE.SphereGeometry(1, 20, 16), .08, 2), fl(0xE8B7A6), x, 4.42, .15); m.scale.set(.13, .19, .13); BD.add(m); });
  g('식도', gut([[0, 4.3, .25], [0, 4.0, .02], [.02, 3.4, 0], [.08, 2.95, .02]], (t) => .1 + .01 * Math.sin(t * 40), fl(0xDE9A86)));
  g('위', gut([[.08, 3.0, .04], [.26, 2.82, .1], [.62, 2.72, .14], [.8, 2.34, .16], [.62, 1.96, .16], [.24, 1.86, .14], [-.1, 1.98, .1], [-.26, 1.95, .06]], (t) => .1 + .3 * Math.pow(Math.sin(Math.PI * clamp(t * 1.02, 0, 1)), .8) * (t < .5 ? 1 : 1.12 - t * .35), fl(0xE07F72), 90));
  const li = mesh(noisy(new THREE.SphereGeometry(1, 48, 34), .05, 1.3), fl(0x8E3B2C), -.38, 2.72, .02); li.scale.set(.78, .42, .36); li.rotation.z = .22; g('간', li); const ga = mesh(new THREE.SphereGeometry(1, 28, 20), fl(0x6F9A2E), -.42, 2.3, .34); ga.scale.set(.11, .19, .11); ga.rotation.z = -.4; g('쓸개', ga);
  g('이자', gut([[-.3, 1.66, .2], [0, 1.6, .24], [.35, 1.66, .2], [.72, 1.78, .1]], (t) => .11 - t * .05 + .012 * Math.sin(t * 60), fl(0xE9C48A), 50));
  const Z = [[-.26, 1.95, .06], [-.46, 1.8, .06], [-.46, 1.5, .08]]; for (let r = 0; r < 5; r++) { const y = 1.28 - r * .21, s = r % 2 ? -1 : 1; Z.push([-.42 * s, y, .16], [0, y + .03, .28], [.42 * s, y - .02, .16]); } Z.push([-.4, .22, .1], [-.68, .34, .02]); g('작은창자', gut(Z, () => .1, fl(0xEFA594), 260, 18));
  g('큰창자', gut([[-.78, .16, 0], [-.84, .45, 0], [-.86, 1.0, 0], [-.8, 1.44, -.04], [-.4, 1.5, -.12], [.3, 1.5, -.12], [.8, 1.5, -.04], [.86, 1.0, 0], [.82, .45, 0], [.5, .1, 0], [.12, .06, 0], [0, -.15, 0], [0, -.5, 0]], (t) => (t > .93 ? .1 : .15) + .025 * Math.abs(Math.sin(t * 62)), fl(0xC9786A), 240, 22)); }
/* 음식이 지나는 길: 입 → 식도 → 위 → 작은창자 → 큰창자 → 항문 */
const PTH = [], SEG = []; ['입', '식도', '위', '작은창자', '큰창자'].forEach((k) => { SEG.push(PTH.length); if (k === '입') PTH.push([0, 4.42, .62], [0, 4.32, .5]); else for (let i = 0, n = { 식도: 6, 위: 9, 작은창자: 60, 큰창자: 26 }[k]; i <= n; i++) { const p = OR[k].c.getPointAt(i / n); PTH.push([p.x, p.y, p.z + .3]); } }); const PN_ = PTH.length - 1, uP = (u) => { const x = clamp(u, 0, 1) * PN_, i = Math.min(PN_ - 1, Math.floor(x)), f = x - i; return PTH[i].map((v, j) => v + (PTH[i + 1][j] - v) * f); };
const U = [0, (SEG[2] + 4.5) / PN_, (SEG[3] + 14) / PN_, 1], seg = (u = S.u) => { const x = u * PN_; let k = 0; SEG.forEach((s, i) => { if (x >= s - .01) k = i; }); return k; }, SGN = ['입', '식도', '위', '작은창자', '큰창자'];
const FOD = new THREE.Group(); { FOD.add(mesh(noisy(new THREE.SphereGeometry(.13, 24, 18), .1, 4), mat(0x9A6A34, { roughness: .8 }))); const y = mesh(new THREE.TorusGeometry(.2, .028, 10, 44), yel()); FOD.y = y; FOD.add(y); BD.add(FOD); }
/* 오른쪽 판: 영양소의 상태 */
const BRD = new THREE.Group(); T1.add(BRD); { const b = rbox(5.1, .1, 4.5, .25, new THREE.MeshPhysicalMaterial({ color: 0xFDFCF7, roughness: .5, clearcoat: .3 })); b.rotation.x = Math.PI / 2; b.position.set(0, 2.55, -.15); BRD.add(sh(b)); }
const HXG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .5236, x = Math.cos(a) * .1, y = Math.sin(a) * .1; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 3 }); g.translate(0, 0, -.025); return g; })(), RY = [4.15, 2.65, 1.15], HM_ = mat(0xE8703A, { roughness: .4 }), BM = [0x3D7EC4, 0x8E5BB5, 0x46A06A].map((c) => mat(c, { roughness: .4 })), GLY = mat(0x7E8A8F, { roughness: .4 }), FTY = mat(0xE0B43A, { roughness: .45 }), LNK = mat(0x7A7F80);
const bead = (k, i) => { if (k === 0) { const m = mesh(HXG, HM_); m.scale.setScalar(1.35); return m; } return mesh(new THREE.SphereGeometry(.135, 24, 18), BM[i % 3]); };
const CHN = [0, 1].map((k) => Array.from({ length: 12 }, (_, i) => { const g = new THREE.Group(), m = bead(k, i), l = mesh(new THREE.BoxGeometry(.18, .05, .05), LNK, .15, 0, 0); g.add(m, l); g.l = l; g.scale.setScalar(1.38); BRD.add(sh(g)); return g; }));
const TAIL = () => { const g = new THREE.Group(); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 1, 2, 3, 4, 5].map((i) => new V3(i * .13, (i % 2) * .07, 0))), 30, .036, 10), FTY)); return g; };
const FAT = [0, 1, 2].map(() => { const g = new THREE.Group(), y = mesh(new THREE.CylinderGeometry(.07, .07, .58, 16), GLY, 0, 0); g.add(y); g.t = [-.2, 0, .2].map((v) => { const t = TAIL(); t.position.set(.05, v - .03, 0); t.v = v; g.add(t); return t; }); BRD.add(sh(g)); return g; });
/** 묶음 크기: 녹말 12개·단백질 12개가 단계마다 몇 개씩 이어져 있는가 */
const GRP = [(l, i) => (l === 0 ? 6 : l === 1 ? (i < 6 ? 2 : 6) : l === 2 ? 2 : 1), (l) => [6, 3, 2, 1][l]];
const ENZ = EN.map((_, i) => { const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, 0, .34, .55, 6.2832 - .55, false); s.lineTo(.06, 0); const m = i === 4 ? mesh(lathe([[0, -.34], [.17, -.3], [.28, -.17], [.3, -.03], [.22, .14], [.1, .32], [0, .46]], 32), fl(0x8DB32F)) : mesh(new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 4, curveSegments: 30 }), mat(EC[i], { roughness: .35 }), 0, 0, -.1), y = mesh(new THREE.TorusGeometry(.46, .03, 10, 50), yel()); g.y = y; g.add(sh(m), y); T1.add(g); return g; });

/* ───────── ③ 작은창자 안쪽 벽(융털) ───────── */
const T3 = new THREE.Group(); lab.add(T3); const VX = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6]; { const V = new THREE.MeshPhysicalMaterial({ color: 0xF0A493, roughness: .45, clearcoat: .5, transparent: true, opacity: .55, depthWrite: false }), W_ = fl(0xDB7F70), bl = mat(0xC92E35, { roughness: .4 }), LC = mat(0xF3E3A0, { roughness: .4 }); VX.forEach((x) => { const m = mesh(new THREE.CapsuleGeometry(.44, 1.35, 12, 32), V, x, .95, 0); m.renderOrder = 7; T3.add(m); const c = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.2, -.25], [-.22, .7], [-.12, 1.4], [0, 1.55], [.12, 1.4], [.22, .7], [.2, -.25]].map(([a, b]) => new V3(x + a, b, 0))), 50, .055, 12), bl); T3.add(sh(c)); T3.add(mesh(new THREE.CapsuleGeometry(.06, .95, 8, 16), LC, x, .55, 0)); const r = rnd(Math.round(x * 5) + 40); for (let i = 0; i < 26; i++) { const a = r() * 3.14, y = .1 + r() * 1.5; const n = mesh(new THREE.SphereGeometry(.045, 10, 8), mat(0xB4574F), x + Math.cos(a) * .4, y, Math.sin(a) * .4); n.renderOrder = 8; T3.add(n); } }); for (let i = 0; i < 6; i++) { const m = mesh(new THREE.CapsuleGeometry(.42, 1.2, 10, 24), fl(0xE79A8A), -3 + i * 1.2, .8, -1.1); T3.add(sh(m)); } const w = rbox(9.4, .5, 3, .2, W_); w.position.set(0, -.35, -.4); T3.add(sh(w)); const v = mesh(new THREE.CylinderGeometry(.16, .16, 9.3, 24), bl, 0, -.42, 1.1); v.rotation.z = Math.PI / 2; T3.add(sh(v)); }
const PNM = ['녹말', '단백질', '포도당', '아미노산', '지방산과<br>모노글리세리드'], PRT = PNM.map((_, k) => { const g = new THREE.Group(); if (k < 2) for (let i = 0; i < 7; i++) { const m = bead(k, i); m.position.set((i - 3) * .28, Math.sin(i * 1.1) * .07, 0); g.add(m); } else if (k < 4) [[-.24, .1], [.24, .14], [0, -.2]].forEach(([x, y], i) => { const m = bead(k - 2, i); m.position.set(x, y, 0); g.add(m); }); else { const t = TAIL(); t.position.set(-.34, .22, 0); const y = mesh(new THREE.CylinderGeometry(.07, .07, .4, 14), GLY, -.36, -.16), u = TAIL(); u.position.set(-.3, -.18, 0); g.add(t, y, u); } sh(g); const y = mesh(new THREE.TorusGeometry(k < 2 ? 1 : .56, .03, 10, 60), yel()); if (k < 2) y.scale.y = .42; g.y = y; g.add(y); T3.add(g); return g; });

/* ───────── 상태 ───────── */
const full = (a) => a.every(Boolean), X2 = () => S.wq === 1, stg = () => (S.u >= U[2] - .001 ? 2 : S.u >= U[1] - .001 ? 1 : 0), need = () => (S.u >= .999 ? [] : ST_[stg()].filter((k) => !S.e[k])), gate = () => (!S.e[0] ? U[0] : !S.e[1] ? U[1] : !ST_[2].every((k) => S.e[k]) ? U[2] : 1), mid = () => S.u > U[stg()] + .002 && S.u < 1;
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (A.run ? null : full(S.m) && S.pd < 0 ? ['pd', 'pd'] : S.bh && !X2() ? ['wq', 'wq'] : full(S.ex) && S.tq !== 2 ? ['tq', 'tq'] : null) : S.g === 'g2' ? (S.u >= .999 && S.bq !== 1 ? ['bq', 'bq'] : null) : full(S.ab) && S.big && S.aq !== 0 ? ['aq', 'aq'] : null);
const mat3 = () => S.g === 'g3' && S.aq === 0, done = { g1: () => S.tq === 2, g2: () => S.bq === 1, g3: () => full(S.fl) };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const dZ = () => 2.3, d2v = (r) => (r < 2 ? !full(S.m) : full(S.m) && S.wm && (r === 2 ? !X2() || !(S.i[0] && S.i[1]) : S.i[0] && S.i[1] && !X2())), dX = (r) => TX[[0, 1, 0, 2][r]] + (r > 1 ? .45 : 0), d2P = (r) => at(dX(r), 1.1, dZ()), tuP = (i) => at(TX[i], 1.75, 0), hwP = () => at(HX(), 1.9, 0), own = (r, i) => (r === 0 ? i % 2 === 0 : r === 1 ? i % 2 === 1 : r === 2 ? i < 2 : i > 1), arr = (r) => (r < 2 ? S.m : S.i);
const mode = () => (X2() ? 'x' : !full(S.m) || S.pd < 0 ? '' : !S.wm ? 'w' : S.i[2] && S.i[3] && !S.bh ? 'b' : ''), mov = (i) => (mode() === 'b' || (A.run && A.run.k === 'b') ? i > 1 : true);
const slG = () => (tall() ? { x0: 150, x1: 618, y: W.H - 70 } : { x0: W.W * .32, x1: W.W * .62, y: W.H - 58 }), slP = (i = S.tp) => { const s = slG(); return { x: s.x0 + (s.x1 - s.x0) * i / 2, y: s.y }; };
const BX_ = () => (tall() ? -2.05 : -2.9), RX = () => (tall() ? 1.85 : 2.3), RS = () => (tall() ? .82 : 1), fdP = () => { const p = uP(S.u); return at(p[0] + BX_(), p[1], p[2]); }, ry = (k) => (RY[k] - 2.55) * RS() + 2.55, rwP = (k) => at(RX(), ry(k), .1);
const eZ = () => (tall() ? .72 : .85), eH = (k) => { const L = ST_[stg()], i = L.indexOf(k), n = L.length; return tall() ? [(i - (n - 1) / 2) * 1.5, -1.5, .6] : [RX() + (i - (n - 1) / 2) * 1.32, -.5, .6]; }, enP = (k) => at(...eH(k));
const msP = () => at(RX(), 2.55 - (tall() ? 2.55 : 2.27) * RS(), .1);
const pH = (k) => (tall() ? (k < 2 ? [k ? 1.6 : -1.6, 4.55, .3] : [(k - 3) * 2.2, 3.3, .3]) : [[-4.1, 3.5, .3], [-1.75, 3.5, .3], [.25, 3.5, .3], [2, 3.5, .3], [4, 3.5, .3]][k]), paP = (k) => at(...pH(k)), viP = () => at(VX[tall() ? 3 : 4], 1.5, 0);
const fsG = (i) => ({ x: W.W / 2 + (i - 1) * (tall() ? 240 : 340), y: W.H - (tall() ? 200 : 152), w: tall() ? 226 : 290, h: 54 }), fcG = (i) => ({ ...fsG(i), y: W.H - (tall() ? 70 : 46) }), FC_ = ['아미노산', '지방산·모노글리세리드', '포도당'], FA = [2, 0, 1];
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4, r = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - r, h: h - t - b - tp }, { snap, pitch: p });
  if (S.g === 'g1') return F({ x: T ? -.95 : -.35, y: .45, z: .4, w: T ? 6.6 : 7.8, h: T ? 4.6 : 4.1 }, T ? (Q() ? 480 : 360) : Q() ? 150 : X2() ? 110 : 40, .46, T ? 60 : 10, T ? 0 : w * .27);
  if (S.g === 'g2') return F({ x: 0, y: T ? (Q() ? 2.4 : 1.6) : Q() ? 2.45 : 1.85, z: 0, w: T ? 8 : 10.4, h: T ? (Q() ? 6.6 : 8.2) : Q() ? 6.4 : 7.7 }, Q() ? (T ? 340 : 145) : T ? 40 : 10, .08, T ? 40 : 6);
  F({ x: 0, y: T ? 2.1 : 1.45, z: 0, w: T ? 7.4 : 10.6, h: T ? 6.6 : 5.8 }, Q() ? (T ? 340 : 145) : mat3() && !full(S.fl) ? (T ? 270 : 210) : 20, .2, T ? 60 : 10);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const bath = (i, t) => () => (A.run ? look(hwP, '10분 동안 기다려요') : H(() => tuP(i), hwP, t)), dH = (r, t) => { const i = TX.findIndex((_, i) => own(r, i) && !arr(r)[i]); return H(() => d2P(r), () => tuP(Math.max(0, i)), t); };
const enH = () => { const k = need()[0]; return k === undefined ? look(fdP, '음식을 살펴봐요') : look(() => enP(k), k === 4 ? '큰 덩어리로 뭉쳐 있는 영양소를 찾아봐요' : k === 6 ? '이자액과 쓸개즙이 다 쓰인 다음에 써요' : '이름을 읽고, 분해할 수 있는 영양소에 대어 봐요'); };
const MISSIONS = [
  { id: 'mix', tab: 'g1', label: '용액넣기', text: '녹말 용액이 든 시험관이에요. A에는 증류수를, B에는 침 용액을 넣어 보세요', ok: () => full(S.m), hint: () => dH([0, 2].every((i) => S.m[i]) ? 1 : 0, '스포이트를 이름이 같은 시험관 위로 끌고 지나가요') },
  { id: 'pred', tab: 'g1', label: '예상', text: '체온과 비슷한 물에 10분 담그면 녹말은 어느 시험관에 남을까요? 예상 카드를 놓아 보세요', ok: () => S.pd >= 0, hint: () => look(() => tuP(1), '예상이니 틀려도 괜찮아요. 카드를 골라 놓아 봐요') },
  { id: 'warm', tab: 'g1', label: '10분두기', text: '시험관을 35 ℃ 물에 넣어 10분 동안 두어 보세요', ok: () => !!S.wm, hint: bath(3, '시험관을 따뜻한 물로 끌어 넣어요') },
  { id: 'iodi', tab: 'g1', label: '녹말확인', text: '왼쪽 A와 B에 아이오딘 용액을 떨어뜨려, 녹말이 남아 있는지 확인해 보세요', ok: () => !!(S.i[0] && S.i[1]), hint: () => dH(2, '스포이트를 왼쪽 두 시험관 위로 끌어요') },
  { id: 'bene', tab: 'g1', label: '당확인', text: '오른쪽 A와 B에 베네딕트 용액을 넣고 뜨거운 물에 담가, 당이 생겼는지 확인해 보세요', ok: () => !!S.bh, hint: () => (S.i[2] && S.i[3] ? bath(3, '오른쪽 두 시험관을 뜨거운 물로 끌어 넣어요')() : dH(3, '스포이트를 오른쪽 두 시험관 위로 끌어요')) },
  { id: 'whyQ', tab: 'g1', label: '침의작용', text: 'B에서 녹말이 없어지고 당이 생긴 까닭은 무엇일까요? 카드를 끌어 놓아 보세요', ok: X2, hint: () => look(() => tuP(1), 'A와 B에 넣은 것 가운데 다른 것은 무엇이었나요?') },
  { id: 'temp', tab: 'g1', label: '온도바꾸기', text: '새로 준비한 시험관을 5 ℃와 90 ℃ 물에도 넣어, 침이 어떻게 작용하는지 견주어 보세요', ok: () => full(S.ex), hint: () => (A.run ? bath(1)() : S.ex[S.tp] ? H(() => slP(), () => slP(S.ex[0] ? 2 : 0), '손잡이를 끌어 물의 온도를 바꿔요') : bath(1, '시험관을 물에 넣어요')()) },
  { id: 'tempQ', tab: 'g1', label: '알맞은온도', text: '침 속 소화효소는 언제 잘 작용하나요? 결과표를 보고 카드를 끌어 놓아 보세요', ok: () => S.tq === 2, hint: () => look(() => (qS()), 'B의 결과를 온도마다 견주어 봐요') },
  { id: 'mouth', tab: 'g2', label: '입', text: '음식이 입에 들어왔어요. 침 속 아밀레이스는 무엇을 분해할까요? 끌어서 대어 보세요', ok: () => !!S.e[0], hint: enH },
  { id: 'toSto', tab: 'g2', label: '위까지', text: '음식을 끌어 식도를 지나 위까지 보내 보세요', ok: () => S.u >= U[1] - .001, hint: () => H(fdP, () => { const p = uP(U[1]); return at(p[0] + BX_(), p[1], p[2]); }, '음식을 아래로 끌어요') },
  { id: 'stom', tab: 'g2', label: '위', text: '위액 속 펩신은 무엇을 분해할까요? 끌어서 대어 보세요', ok: () => !!S.e[1], hint: enH },
  { id: 'toInt', tab: 'g2', label: '작은창자까지', text: '음식을 끌어 작은창자까지 보내 보세요', ok: () => S.u >= U[2] - .001, hint: () => H(fdP, () => { const p = uP(Math.min(U[2], S.u + .08)); return at(p[0] + BX_(), p[1], p[2]); }, '음식을 소화관을 따라 끌어요') },
  { id: 'inte', tab: 'g2', label: '작은창자', text: '이자액의 소화효소와 쓸개즙이 나와요. 알맞은 영양소에 대어 끝까지 분해해 보세요', ok: () => ST_[2].every((k) => S.e[k]), hint: enH },
  { id: 'toEnd', tab: 'g2', label: '큰창자', text: '남은 찌꺼기를 큰창자를 지나 항문까지 보내 보세요', ok: () => S.u >= .999, hint: () => H(fdP, () => { const p = uP(Math.min(1, S.u + .08)); return at(p[0] + BX_(), p[1], p[2]); }, '찌꺼기를 소화관을 따라 끌어요') },
  { id: 'bileQ', tab: 'g2', label: '쓸개즙', text: '쓸개즙에는 소화효소가 없어요. 쓸개즙은 지방의 소화를 어떻게 도울까요?', ok: () => S.bq === 1, hint: () => look(() => rwP(2), '쓸개즙을 지방에 대었을 때를 떠올려 봐요') },
  { id: 'big', tab: 'g3', label: '큰알갱이', text: '작은창자 안쪽 벽의 융털이에요. 녹말이나 단백질을 융털로 끌어, 통과하는지 보세요', ok: () => !!S.big, hint: () => H(() => paP(0), viP, '긴 사슬 모양을 융털로 끌어요') },
  { id: 'absb', tab: 'g3', label: '흡수', text: '소화가 끝난 작은 영양소 3가지를 융털로 끌어, 흡수되게 해 보세요', ok: () => full(S.ab), hint: () => H(() => paP(2 + Math.max(0, S.ab.findIndex((v) => !v))), viP, '작은 알갱이를 융털로 끌어요') },
  { id: 'absQ', tab: 'g3', label: '소화까닭', text: '음식 속 영양소를 소화해야 하는 까닭은 무엇일까요? 카드를 끌어 놓아 보세요', ok: () => S.aq === 0, hint: () => look(() => paP(0), '융털을 통과하지 못한 것과 통과한 것을 견주어 봐요') },
  { id: 'pair', tab: 'g3', label: '최종산물', text: '각 영양소는 소화되어 무엇이 될까요? 카드를 알맞은 칸에 놓아 보세요', ok: () => full(S.fl), hint: () => look(() => fsG(Math.max(0, S.fl.findIndex((v) => !v))), '②에서 끝까지 분해된 모양을 떠올려 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 침의 작용', name: '침의 소화 작용 알아보기' }, { id: 'g2', tab: '2 소화 과정', name: '음식을 따라 소화 과정 알아보기' }, { id: 'g3', tab: '3 흡수', name: '작은창자에서 흡수되기' }];
const shell = new StageShell({
  unit: '22-2-6-1-02', title: '소화계', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], temps: TT.filter((_, i) => S.ex[i]).join('·'), organ: SGN[seg()] }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, mixed: S.m.filter(Boolean).length, predict: S.pd, waterTemp: TT[S.tp], waiting: !!A.run, reagents: S.i.filter(Boolean).length, tempsTried: TT.filter((_, i) => S.ex[i]), foodAt: SGN[seg()], enzymes: EN.filter((_, i) => S.e[i]).map((e) => e[0]), absorbed: S.ab.filter(Boolean).length, matched: S.fl.filter(Boolean).length });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); lab.home(); A = fr(); A.lv = lvs(); TU.forEach((v) => { v.k = -1; v.p = null; v.q = -1; }); PRT.forEach((g) => { g.p = null; }); ENZ.forEach((g) => { g.p = null; }); A.snap = 1; frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '침 속 <b>소화효소</b>인 <b>아밀레이스</b>는 녹말을 <b>엿당</b>으로 분해하고, 체온과 비슷한 온도에서 잘 작용해요. 너무 뜨거우면 기능을 잃어요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '음식은 <b>입 → 식도 → 위 → 작은창자 → 큰창자 → 항문</b>을 지나요. 영양소는 소화효소로 분해되고, 큰창자에서는 물을 흡수해요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '녹말은 <b>포도당</b>, 단백질은 <b>아미노산</b>, 지방은 <b>지방산과 모노글리세리드</b>로 분해되어 작은창자에서 흡수돼요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
const lvs = () => [S.e[6] ? 3 : S.e[0] + S.e[2], S.e[6] ? 3 : S.e[1] + S.e[3], S.e[5] ? 2 : S.e[4]], wP_ = () => (tall() ? { x: W.W / 2, y: qS().y - (S.g === 'g1' ? 190 : 60) } : { x: qS().x, y: qS().y - 72 });
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a >= 0 && i !== Z.a) { wrong(); hi(wP_(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); if (q === 'wq') { S.ex[1] = 1; S.sh = 1; S.tp = 1; } }
function dripT(r, i) { const a = arr(r); if (!own(r, i) || a[i]) return; a[i] = 1; TU[i].k = 0; TU[i].r = r; live = 1.6; sound.tap(); if (TX.every((_, j) => !own(r, j) || a[j])) sound.chime(); shell.clearBubbles(); push(); }
function heat() { const k = mode(); A.run = { t: 0, k }; if (k === 'x') S.sh = -1; shell.clearBubbles(); sound.tap(); }
function endRun() { const k = A.run.k; A.run = null; if (k === 'w') S.wm = 1; else if (k === 'b') { S.bh = 1; if (S.pd >= 0) hi(tall() ? wP_() : at(1.1, 2.75, 0), S.pd === 0 ? '예상대로 녹말은 A에만 남았어요' : '예상과 달리 녹말은 A에만 남았어요', 3600); } else { S.sh = S.tp; S.ex[S.tp] = 1; } sound.chime(); talk(); push(); }
function useE(k, r) { const e = EN[k]; if (e[2] >= 0 ? r !== e[2] : r === 2) { wrong(); hi(msP(), [`아밀레이스는 이 영양소에 작용하지 않아요. ①의 실험을 떠올려 봐요`, '펩신은 이 영양소에 작용하지 않아요', '아밀레이스는 입에서 무엇을 분해했나요?', '트립신은 이 영양소에 작용하지 않아요', '쓸개즙은 이 영양소에 작용하지 않아요. 큰 덩어리로 뭉쳐 있는 것을 찾아봐요', '라이페이스는 이 영양소에 작용하지 않아요', '이 소화효소는 지방에는 작용하지 않아요'][k], 3000); return; }
  if (k === 6 && ![2, 3, 4, 5].every((j) => S.e[j])) { wrong(); hi(msP(), '이자액과 쓸개즙을 먼저 써요', 2400); return; } if (k === 5 && !S.e[4]) { wrong(); hi(msP(), '지방이 큰 덩어리로 뭉쳐 있어 작용하기 어려워요. 도와줄 것이 필요해요', 3200); return; }
  S.e[k] = 1; live = 1.5; if (need().length) sound.ding(); else sound.chime(); hi(msP(), ['침샘에서 나온 침이 녹말을 엿당으로 분해했어요', '단백질이 더 작은 조각으로 분해되었어요. 위액의 염산은 펩신을 돕고 세균을 죽여요', '남은 녹말도 엿당으로 분해되었어요', '단백질이 더 작게 분해되었어요', '지방이 작은 덩어리로 흩어졌어요', '지방이 지방산과 모노글리세리드로 분해되었어요', '포도당과 아미노산까지 분해되었어요'][k], 3200); }
function wall(k) { if (k < 2) { S.big = 1; wrong(); hi({ x: W.W / 2, y: viP().y + 50 }, '알갱이가 너무 커서 융털을 통과하지 못해요', 3000); return; } S.ab[k - 2] = 1; if (full(S.ab)) sound.chime(); else sound.ding(); shell.clearBubbles(); }
const FWr = ['①에서 침이 녹말을 분해해 생긴 것도 당이었어요. 포도당도 당이에요', '여러 색 구슬 모양이 하나씩 떨어진 것을 떠올려 봐요', '지방을 이루던 긴 꼬리 모양을 떠올려 봐요'];
function putF(c, i) { if (S.fl[i]) return; if (FA[i] !== c) { wrong(); hi({ x: W.W / 2, y: fsG(0).y - 84 }, [FWr[0].split('. ')[0], FWr[1], FWr[2]][i], 3400); return; } S.fl[i] = 1; if (full(S.fl)) sound.chime(); else sound.ding(); shell.clearBubbles(); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i))));
  if (S.g === 'g1') { if (A.run) return null; const s = slG(); if (X2() && x > s.x0 - 40 && x < s.x1 + 40 && Math.abs(y - s.y) < 34) return { n: 'sl0', x: slP().x, y: s.y }; return o([...D2.map((_, r) => { const p = d2P(r); return d2v(r) && Math.abs(x - p.x) < L * .4 && y > p.y - L * .75 && y < p.y + L * 1.1 ? { n: 's' + r, x: p.x, y: p.y + L * .5 } : null; }), ...TU.map((_, i) => { const p = tuP(i); return Math.abs(x - p.x) < L * .36 && y > p.y - L * .3 && y < p.y + L * 1.6 ? { n: 't' + i, x: p.x, y: p.y } : null; })]); }
  if (S.g === 'g2') { const p = fdP(), e = need(); return o([...e.map((k) => { const q = enP(k); return Math.abs(x - q.x) < L * .6 && Math.abs(y - q.y) < L * .6 ? { n: 'e' + k, x: q.x, y: q.y } : null; }), S.u < 1 && Math.hypot(x - p.x, y - p.y) < Math.max(26, L * .38) ? { n: 'f0', x: p.x, y: p.y } : null]); }
  if (mat3() && !full(S.fl)) return o(FC_.map((_, i) => !S.fl[FA.indexOf(i)] && bx('m' + i, fcG(i)))); return o(PNM.map((_, k) => { const p = paP(k); return !(k > 1 && S.ab[k - 2]) && Math.abs(x - p.x) < L * (k < 2 ? 1.1 : .65) && Math.abs(y - p.y) < L * .6 ? { n: 'a' + k, x: p.x, y: p.y } : null; }));
}
function grab(d) { live = .3; if (d.n === 'f0' && need().length && !mid()) { hi({ x: fdP().x + 60, y: fdP().y - 60 }, '먼저 이곳에서 나온 것을 영양소에 대어 봐요', 2200); } }
const ovT = (d) => TX.findIndex((_, k) => Math.abs(d.x - tuP(k).x) < lab.u * .36 && d.y < tuP(k).y + lab.u * .7);
function move(d) { live = .3; const i = +d.n.slice(-1); if (d.n[0] === 's' && d.n[1] !== 'l') { const k = ovT(d); if (k >= 0) dripT(i, k); } else if (d.n === 'sl0') { const v = clamp(Math.round((d.x - slP(0).x) / (slP(1).x - slP(0).x)), 0, 2); if (v !== S.tp) { S.tp = v; S.sh = S.ex[v] ? v : -1; sound.tap(); TU.forEach((t) => { t.k = 1; }); } }
  else if (d.n === 'f0') { d.u0 ??= S.u; const g = gate(), x0 = S.u, o = (u) => { const p = uP(u), q = at(p[0] + BX_(), p[1], p[2]); return Math.hypot(q.x - d.x, q.y - d.y); }; let b = o(x0), u = x0; for (let v = x0; v <= Math.min(g, x0 + .06); v += .003) { const e = o(v); if (e < b - .5) { b = e; u = v; } } if (g - u < .004) u = g; if (u !== x0) { const s0 = seg(x0); S.u = u; if (seg(u) !== s0) { sound.tap(); if (seg(u) === 4) hi({ x: W.W / 2, y: W.top + 96 }, '큰창자에서는 남은 물을 흡수해요', 4200); } if (u === g && g !== x0) { sound.ding(); push(); } } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''); if (n === 'sl0' || n === 'f0') { if (n === 'f0' && !still && !need().length && S.u < 1 && Math.abs(S.u - (d.u0 ?? S.u)) < .006) hi({ x: fdP().x + 60, y: fdP().y - 60 }, '소화관을 따라 천천히 끌어요', 2200); if (still && n === 'f0' && !need().length) hi({ x: fdP().x + 60, y: fdP().y - 60 }, '음식을 소화관을 따라 끌어요', 2000); talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 72 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 's') { const k = ovT(d); if (still) hi({ x: d.x, y: d.y - 130 }, '시험관 위로 끌고 가면 용액이 떨어져요', 2200); else if (k >= 0 && !own(i, k)) hi(tuP(k), [`증류수는 A에 넣어요`, '침 용액은 B에 넣어요', '아이오딘 용액은 왼쪽 두 시험관에 넣어요', '베네딕트 용액은 오른쪽 두 시험관에 넣어요'][i], 2400); }
  else if (n[0] === 't') { const p = hwP(), on = Math.abs(d.x - p.x) < lab.u * 1.3 && d.y < p.y + lab.u * 1.9, m = mode(); if (!on) { if (still) hi(tuP(i), m ? '시험관을 물로 끌어 넣어요' : '먼저 스포이트로 용액을 떨어뜨려요', 2200); } else if (!m) { wrong(); hi(p, '먼저 스포이트로 용액을 떨어뜨려요', 2200); } else if (m === 'b' && i < 2) { wrong(); hi(p, '가열해야 하는 것은 베네딕트 용액을 넣은 시험관이에요', 2800); } else heat(); }
  else if (n[0] === 'e') { let k = -1; RY.forEach((_, r) => { const p = rwP(r); if (Math.abs(d.x - p.x) < lab.u * 2.6 * RS() && Math.abs(d.y - p.y) < lab.u * .75 * RS()) k = r; }); if (k >= 0) useE(i, k); else hi({ x: d.x, y: d.y - 60 }, '오른쪽 판의 영양소에 대어 봐요', 2000); }
  else if (n[0] === 'a') { if (d.y > at(0, 2.05, 0).y - 10) wall(i); else hi({ x: d.x, y: d.y - 60 }, '아래의 융털까지 끌어 봐요', 2000); }
  else if (n[0] === 'm') { const k = [0, 1, 2].find((j) => { const b = fsG(j); return Math.abs(d.x - b.x) < b.w * .55 && Math.abs(d.y - b.y) < 50; }); if (k !== undefined) putF(i, k); else hi({ x: W.W / 2, y: fsG(0).y - 84 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); } else if (A.run) return;
  else if (S.g === 'g1') { const r = [0, 1, 2, 3].find((r) => d2v(r) && TX.some((_, i) => own(r, i) && !arr(r)[i])); if (r !== undefined) dripT(r, TX.findIndex((_, i) => own(r, i) && !arr(r)[i])); else if (mode()) { if (X2()) { S.tp = Math.max(0, S.ex.indexOf(0)); } heat(); } }
  else if (S.g === 'g2') { const e = need(); if (S.u >= .999) return; if (e.length && !mid()) useE(e[0], Math.max(0, EN[e[0]][2])); else S.u = gate(); }
  else if (mat3() && !full(S.fl)) { const i = S.fl.indexOf(0); putF(FA[i], i); } else if (!S.big) wall(0); else { const i = S.ab.indexOf(0); if (i >= 0) wall(i + 2); }
  live = .5; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const hexI = (n, col) => `<svg width="${n * 13 + 3}" height="16" style="vertical-align:-3px;margin-right:5px">${Array.from({ length: n }, (_, i) => `<path d="M${8 + i * 13} 1l6 3.5v7l-6 3.5l-6-3.5v-7z" fill="${col}"/>`).join('')}</svg>`;
const td = (h, s = '') => `<td style="padding:4px 7px;${s}">${h}</td>`;
function dropAt(g, p, L, dt, hd) { if (!g.p) { g.p = 1; g.position.set(...p); } const k = hd ? 40 : 10; g.position.set(damp(g.position.x, p[0], k, dt), damp(g.position.y, p[1], k, dt), damp(g.position.z, p[2], k, dt)); if (Math.abs(g.position.x - p[0]) + Math.abs(g.position.y - p[1]) > .02) live = Math.max(live, .1); }
function sTube(V_, d, dt, idle) {
  const q = Q(), T = tall(), x2 = X2(), R = A.run, hd = d && d.n[0] === 't' ? +d.n[1] : -1, m = mode(); if (R) { R.t += dt; live = Math.max(live, .1); if (R.t > 5.2) endRun(); }
  const hot = (R ? R.k === 'b' : m === 'b') ? 2 : x2 ? S.tp : S.wm && !S.bh ? 2 : S.bh ? 2 : 1; HP.position.set(HX(), 0, 0); BK.put(HX(), .5, 0); BK.color(hot === 0 ? 0x8CC3EE : 0x9CD0E6); BB.visible = hot === 2; BB.tick(dt, .9, hot === 2 ? .35 : 0); STM.position.set(HX(), 1.5, 0); STM.tick(dt, hot === 2 ? .6 : hot === 1 ? .12 : 0); HP.heat(hot === 2 ? .6 : hot * .15); if (hot === 2) { A.fc = ((A.fc || 0) + 1) % (W.low ? 3 : 2); if (!A.fc) live = Math.max(live, .001); }
  const ti = R ? clamp((R.t - 1) / 3.2, 0, 1) : 0, BS = 0xEDEBE2;
  TU.forEach((v, i) => { const mine = mov(i), n2 = R ? R.k === 'b' : m === 'b', c4 = n2 ? [[0, 0], [0, 0], [-.4, 0], [.4, 0]][i] : [[-.36, -.36], [.36, -.36], [-.36, .36], [.36, .36]][i]; let p = [TX[i], TB_, 0], k = 8; if (R && mine && R.t < 4.8) p = R.t < .5 || R.t > 4.4 ? [HX() + c4[0], 2.1, c4[1]] : [HX() + c4[0], .62, c4[1]]; else if (hd >= 0 && m && mine) { const c = lab.pick(d.x, d.y, .9); p = [c.x + c4[0], Math.max(TB_, c.y - TH + .1), .9 + c4[1]]; k = 24; } if (!v.p) v.p = p; v.p = v.p.map((s, j) => damp(s, p[j], k, dt)); v.put(...v.p); if (Math.abs(v.p[0] - p[0]) + Math.abs(v.p[1] - p[1]) > .02) live = Math.max(live, .1);
    if (v.k < 0) v.k = 1; if (v.k < 1) { v.k = Math.min(1, v.k + dt / 1.3); live = Math.max(live, .1); } const kk = clamp((v.k - .22) / .6, 0, 1), B = i % 2, s = B ? left(x2 ? Math.max(0, S.sh) : 1) : 1; let col = new THREE.Color(BS), lv = S.m[i] ? .92 : .7;
    if (x2) { if (S.sh >= 0) col = i < 2 ? mix(BS, s > .05 ? 0x1E2A6E : 0xD9A866, 1) : new THREE.Color(1 - s >= .5 ? 0xD4501C : 1 - s >= .1 ? 0x7FAE3C : 0x4F97DA); v.cx = v.cx ? v.cx.lerp(col, Math.min(1, dt * 3)) : col.clone(); if (Math.abs(v.cx.r - col.r) + Math.abs(v.cx.b - col.b) > .01) live = Math.max(live, .1); col = v.cx; }
    else { v.cx = null; if (S.i[i]) { const f = v.r > 1 || S.i[i] && v.k >= 1 ? (v.r > 1 && v.k < 1 ? kk : 1) : 1; if (i < 2) col = mix(BS, s > .05 ? 0x1E2A6E : 0xD9A866, f); else { const h = S.bh ? 1 : R && R.k === 'b' ? ti : 0; col = mix(BS, 0x4F97DA, f); if (B) col = h < .5 ? mix(col, 0x5AA25A, h * 2) : mix(0x5AA25A, 0xD4501C, h * 2 - 1); } } else if (S.m[i] && v.k < 1) lv = .7 + .22 * kk; }
    v.sol.material.color.copy(col); v.sol.scale.y = lv; const g = DR[i], u = v.k / .22; g.visible = v.k < 1 && u < 1 && !R && v.r !== undefined; if (g.visible) { g.material.color.set(RC_[v.r]); g.position.set(TX[i], 1.95 - u * u, 0); } v.rg.visible = !!(idle && m && !R && !q && mine);
    if (!R && hd < 0) tag('t' + i, at(TX[i], 0, .5), 'name', 'AB'[B], 2); });
  if (!(q && T)) tag('ab', at(-1.85, 2.05, 0), 'name', `<b>A</b> 녹말 용액${S.m[0] ? ' + 증류수' : ''}<br><b>B</b> 녹말 용액${S.m[1] ? ' + 침 용액' : ''}`, -64);
  D2.forEach((g, r) => { const vis = !!d2v(r), h = d && d.n === 's' + r; g.visible = B2[r].visible = vis; if (!vis) { g.p = null; return; } const X = dX(r); B2[r].position.set(X, 0, dZ()); let p = [X, .12, dZ()]; if (h) { const c = lab.pick(d.x, d.y, .5), k = ovT(d); p = k >= 0 ? [TX[k], 2.02, 0] : [c.x, Math.max(.6, c.y - .1), .5]; } dropAt(g, p, 0, dt, h); const on = !q && !R && (idle || h) && TX.some((_, i) => own(r, i) && !arr(r)[i]); g.y.color.set(on ? YE : 0x8C9893); g.y.emissive.set(on ? 0x4A3208 : 0); if (!q || !T) tag('d' + r, at(X, 0, dZ() + .3), 'name', ['증류수', '침 용액', '아이오딘 용액', '베네딕트 용액'][r], 0); });
  tag('hw', at(HX(), 0, 1.1), 'name', `${TW[hot]} <small>${hot === 1 ? '' : '약 '}${TT[hot]} ℃</small>${R ? ` <b>${Math.round(ti * 10)}분</b>` : ''}`, 0);
  const now = x2 ? null : [S.i[0] && S.i[1], S.bh], rs = (t, w) => { const s = left(t), m = 1 - s, c = (x) => td(x, 'font-size:15px'); return w ? c(benN(0)) + c(benN(m)) : c(iodN(1)) + c(iodN(s)); }, HD = `<tr style="color:#54655D">${td('')}${td('A 증류수')}${td('B 침')}</tr>`, hd_ = (t) => `<tr><td colspan="3" style="padding:5px 7px 0;color:#1F6F5C;text-align:left">${TT[t]} ℃에 10분 둔 뒤</td></tr>`, rw = (t, i, b) => `<tr>${td('아이오딘', 'text-align:left;font-size:15px')}${i ? rs(t, 0) : td('') + td('')}</tr><tr>${td('베네딕트', 'text-align:left;font-size:15px')}${b ? rs(t, 1) : td('') + td('')}</tr>`;
  const small = (t) => `<tr>${td(TT[t] + ' ℃', 'text-align:left')}${S.ex[t] ? td(iodN(left(t)), 'font-size:15px') + td(benN(1 - left(t)), 'font-size:15px') : td('') + td('')}</tr>`;
  tag('tb', T ? { x: W.W / 2, y: W.H - (q ? 462 : x2 ? 330 : 250) } : { x: W.W * .855, y: W.top + 24 }, 'name', `<table style="border-collapse:collapse;font-size:16px;font-weight:600">${x2 ? `<tr><td colspan="3" style="color:#54655D;font-size:15px">B(침)의 결과</td></tr><tr style="color:#54655D;font-size:15px">${td('')}${td('아이오딘')}${td('베네딕트')}</tr>${[0, 1, 2].map(small).join('')}` : HD + hd_(1) + rw(1, now[0], now[1])}</table>`);
  if (x2 && !T) { const s = S.sh < 0 ? null : left(S.sh); tag('zm', { x: W.W * .855, y: W.top + 236 }, 'name', `<div style="font-size:15px;line-height:1.8"><b>B 속 녹말의 모습</b><br>${s === null ? hexI(6, '#E8703A') + '<br>아직 물에 넣기 전' : s > .9 ? hexI(6, '#E8703A') + '<br>녹말 그대로' : s > .05 ? hexI(6, '#E8703A') + hexI(2, '#E8703A') + '<br>엿당이 조금 생김' : hexI(2, '#E8703A') + hexI(2, '#E8703A') + hexI(2, '#E8703A') + '<br>모두 엿당으로 분해됨'}</div>`); }
  V_.back = (c) => { if (q || !x2) return; const s = slG(); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 16; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); c.strokeStyle = '#8FA29A'; c.lineWidth = 3; c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; TT.forEach((t, i) => { const p = slP(i); c.fillStyle = '#54655D'; c.beginPath(); c.arc(p.x, p.y, 6, 0, 7); c.fill(); c.font = FN(17, 700); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t + ' ℃', p.x, p.y + 35); c.fillStyle = '#20312A'; c.fillText(t + ' ℃', p.x, p.y + 35); }); const p = slP(); c.fillStyle = R ? '#A9B5AF' : '#F2B138'; c.beginPath(); c.arc(p.x, p.y, 18, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); };
}
function sGut(V_, d, dt, idle) {
  const q = Q(), T = tall(), sg = seg(), nd = need(), L = lvs(), rs = RS(); BD.position.x = BX_(); BRD.position.set(RX(), 2.55 * (1 - rs), 0); BRD.scale.setScalar(rs);
  A.lv = A.lv.map((v, i) => { const n = damp(v, L[i], 5, dt); if (Math.abs(n - L[i]) > .01) live = Math.max(live, .1); return n; });
  Object.entries(OR).forEach(([k, m]) => { const on = k === SGN[sg] || (sg === 3 && ['간', '쓸개', '이자'].includes(k) && nd.length > 0); m.material.emissive.set(on ? 0x5A1808 : 0); });
  const p = uP(S.u); FOD.position.set(...p); FOD.scale.setScalar(S.u > U[2] ? .75 : 1); FOD.y.visible = !!((idle || (d && d.n === 'f0')) && !q && S.u < 1 && (!nd.length || mid())); FOD.y.rotation.z = 0;
  CHN.forEach((C, k) => { const l = L[k]; let x = -2, row = 0; C.forEach((g, i) => { const n = GRP[k](l, i), first = (i % 6) % n === 0; if (i % 6 === 0) { x = -1.8; row = i ? -.27 : .27; } else x += first ? .68 : .4; const w = l > 1 ? .06 * Math.sin(i * 2.3) : 0, to = [x + (l === 3 ? 0 : 0), RY[k] + row - .12 + w]; if (A.snap) g.position.set(to[0], to[1], .1); g.position.x = damp(g.position.x, to[0], 5, dt); g.position.y = damp(g.position.y, to[1], 5, dt); g.position.z = .1; g.l.visible = (i % 6) % n !== n - 1; }); });
  FAT.forEach((g, i) => { const l = L[2], to = l === 0 ? [-1.05 + (i % 2) * .16, RY[2] - .12 + (i - 1) * .1, .1 + i * .12] : [-1.75 + i * 1.45, RY[2] - .12, .1]; if (A.snap) g.position.set(...to); g.position.set(damp(g.position.x, to[0], 5, dt), damp(g.position.y, to[1], 5, dt), damp(g.position.z, to[2], 5, dt)); g.scale.setScalar(l === 0 ? 1.25 : 1); g.t.forEach((t, j) => { const o = l === 2 && j !== 1 ? .26 : .05, y = l === 2 && j !== 1 ? t.v * 1.75 : t.v; t.position.x = damp(t.position.x, o, 5, dt); t.position.y = damp(t.position.y, y - .03, 5, dt); }); }); A.snap = 0;
  const NM = [['녹말', '엿당과 녹말', '엿당', '포도당'], ['단백질', '작게 잘린 단백질', '더 작게 잘린 단백질', '아미노산'], ['지방 <small>큰 덩어리</small>', '지방 <small>작은 덩어리</small>', '지방산과 모노글리세리드']];
  RY.forEach((_, k) => tag('w' + k, at(RX() - 1.95 * rs + (T ? .35 : 0), ry(k) + .62 * rs, 0), 'name', NM[k][L[k]], -14));
  ENZ.forEach((g, k) => { const hd = d && d.n === 'e' + k, on = nd.includes(k) && !mid(); g.visible = on; if (!on) { g.p = null; return; } let to = eH(k), kk = 10; if (hd) { const c = lab.pick(d.x, d.y, 1); to = [c.x, c.y, 1]; kk = 40; } if (!g.p) { g.p = 1; g.position.set(...to); } g.position.set(damp(g.position.x, to[0], kk, dt), damp(g.position.y, to[1], kk, dt), damp(g.position.z, to[2], kk, dt)); g.scale.setScalar(eZ()); g.y.visible = !!(idle || hd) && !q; if (!hd) tag('e' + k, at(to[0], to[1] - .5 * eZ(), to[2]), 'name', `<span style="font-size:${T ? 14 : 15}px">${k === 6 ? '작은창자의<br>소화효소' : `${EN[k][0]}<br><small style="margin:0">${EN[k][1]}</small>`}</span>`, 4); });
  if (!q || !T) { const lb = [['입', -.62, 4.42], ['식도', .5, 3.55], ['위', 1.15, 2.62], ['간', -1.3, 2.85], ['쓸개', -.98, 2.26], ['이자', 1.12, 1.78], ['작은창자', 0, .62], ['큰창자', -1.3, 1.1], ['항문', .5, -.52]]; lb.forEach(([t, x, y]) => tag('o' + t, at(x + BX_(), y, .3), t === SGN[sg] ? 'pill' : 'name', `<span style="font-size:${T ? 13 : 15}px">${t}</span>`, -14)); }
}
function sWall(V_, d, dt, idle) {
  const q = Q(), T = tall(), M = mat3() && !full(S.fl) && !window.__stage?.hush; PRT.forEach((g, k) => { const hd = d && d.n === 'a' + k, ab = k > 1 && S.ab[k - 2]; let to = pH(k), kk = 7; if (hd) { const c = lab.pick(d.x, d.y, .9); to = [c.x, c.y, .9]; kk = 40; } else if (ab) to = [VX[k * 2 - 3], .85, .42]; if (!g.p) { g.p = 1; g.position.set(...to); g.s = ab ? .55 : 1; } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); g.position.set(damp(g.position.x, to[0], kk, dt), damp(g.position.y, to[1], kk, dt), damp(g.position.z, to[2], kk, dt)); if (mv > .02) live = Math.max(live, .1); g.s = damp(g.s, ab ? .55 : 1, 6, dt); g.scale.setScalar(g.s); g.visible = !(M && k < 2); g.y.visible = !ab && !q && !M && (idle || !!hd); if (!hd && !(M && k < 2)) tag('a' + k, ab ? at(VX[k * 2 - 3], 2.05, 0) : at(to[0], to[1] - .52, to[2]), 'name', `${PNM[k]}${ab && !q && !M ? ' <small>흡수됨</small>' : ''}`, ab ? -44 : 0); });
  if (!q) tag('vl', at(tall() ? -2.6 : -3.6, .55, .6), 'name', '융털', 0); if (!q && !M) tag('bv', at(-1.2, 2.2, .2), 'name', `모세혈관 <small>${full(S.ab) ? '포도당과 아미노산이 들어갔어요' : '융털 속 붉은 관'}</small>`, full(S.ab) ? 26 : -6); if (!q && !M) tag('lc', at(tall() ? 2.4 : 3.6, .3, .5), 'name', `암죽관 <small>${full(S.ab) ? '지방 성분이 들어갔어요' : '노란 관'}</small>`, 0);
  const h = d && d.n[0] === 'm' ? +d.n[1] : -1; if (M) RW.forEach((t, i) => { const b = fsG(i); tag('fs' + i, { x: b.x, y: b.y - b.h / 2 - 38 }, 'name', t, 0); });
  V_.back = (c) => { if (!M || q) return; RW.forEach((_, i) => { if (S.fl[i]) card(W, c, fsG(i), FC_[FA[i]], true); else slot(c, fsG(i), h >= 0); }); FC_.forEach((t, i) => { if (i !== h && !S.fl[FA.indexOf(i)]) card(W, c, fcG(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...fcG(0), x: d.x, y: d.y }, FC_[h]);
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh), BG0 = lab.scene.background; let bgk = '';
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  if (bgk !== S.g) { bgk = S.g; ROOM.forEach((m) => { m.visible = S.g === 'g1'; }); lab.scene.background = S.g === 'g1' ? BG0 : new THREE.Color(S.g === 'g2' ? 0xDCEBE6 : 0xF7DDD2); }
  frame(); T1.visible = S.g === 'g2'; T2.visible = S.g === 'g1'; T3.visible = S.g === 'g3'; [...TU, BK].forEach((v) => { v.visible = S.g === 'g1'; }); ({ g1: sTube, g2: sGut, g3: sWall })[S.g](V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, d2P, tuP, hwP, slP, enP, rwP, fdP, paP, viP, fsG, fcG, U, gP: (u) => { const p = uP(u); return at(p[0] + BX_(), p[1], p[2]); } } };   // 자동 점검용
