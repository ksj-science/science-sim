// 호흡계 — ① 호흡운동 모형 ② 사람의 호흡운동 ③ 들숨과 날숨, 기체 교환 (A안, 3D)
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
  pd: { t: ['풍선이 커져요', '풍선이 작아져요', '변하지 않아요'], a: -1 },
  wq: { t: ['고무 막이 공기를 밀어 올려서', '컵 속 공간의 압력이 낮아져서', '풍선이 스스로 부풀어서'], a: 1, w: ['고무 막은 아래로 내려갔어요. 컵 속 공간은 어떻게 되었나요?', '', '고무 막을 당기지 않아도 풍선이 부풀었나요?'] },
  vq: { t: ['부피는 커지고 압력은 낮아져요', '부피는 커지고 압력도 높아져요', '부피는 작아지고 압력은 높아져요'], a: 0, w: ['', '모형에서 고무 막을 당겼을 때 컵 속 압력은 어떻게 되었나요?', '들숨 때 갈비뼈와 가로막이 어떻게 움직였는지 떠올려 봐요'] },
  lq: { t: ['허파가 너무 작아서', '허파에 혈관이 많아서', '허파에 근육이 없어서'], a: 2, w: ['크기와는 관계없어요. 스스로 움직이려면 무엇이 있어야 할까요?', '혈관은 물질을 나르는 곳이에요. 스스로 움직이려면 무엇이 있어야 할까요?', ''] },
  aq: { t: ['공기 (가)', '공기 (나)', '둘 다 날숨이에요'], a: 1, w: ['몸에서는 산소를 쓰고 이산화 탄소를 내보내요. (가)와 (나)의 양을 견주어 봐요', '', '두 공기는 산소와 이산화 탄소의 양이 달라요'] },
  sq: { t: ['공기와 닿는 표면적이 넓어져요', '허파가 가벼워져요', '공기가 빠져나가지 못해요'], a: 0, w: ['', '기체는 허파꽈리의 얇은 벽을 통해 드나들어요', '숨을 내쉬면 공기가 나가요. 기체가 드나드는 벽을 생각해 봐요'] },
  dq: { t: ['혈액이 기체를 세게 밀어서', '세포가 기체를 빨아들여서', '많은 쪽에서 적은 쪽으로 퍼져서'], a: 2, w: ['미는 힘 때문이 아니에요. 옮겨 가기 전 양쪽의 수를 견주어 봐요', '빨아들이는 것이 아니에요. 옮겨 가기 전 양쪽의 수를 견주어 봐요', ''] },
};
const fresh = () => ({ g: 'g1', pd: -1, pl: 0, rl: 0, wq: -1, f: [0, 0, 0, 0, 0], rb: 0, dp: 0, br: [0, 0], vq: -1, lq: -1, aq: -1, as: 0, x: [0, 0, 0, 0], sq: -1, dq: -1 });
/* pd: 예상, pl·rl: 고무 막을 당김·놓음, f: 모형과 몸 짝, rb: 갈비뼈(1 올라감), dp: 가로막(1 내려감), br: 들숨·날숨을 해 봄, x: 옮긴 기체(허파의 산소·이산화 탄소, 세포의 산소·이산화 탄소), 나머지: 카드 답 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, h: 0, v: 0, r: 0, d: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));


function gut(pts, rf, m, n = 80, k = 26) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), F = c.computeFrenetFrames(n), P = [], I = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), r = rf(i / n); for (let j = 0; j <= k; j++) { const a = j / k * 6.2832, s = Math.sin(a) * r, q = -Math.cos(a) * r; P.push(p.x + q * F.normals[i].x + s * F.binormals[i].x, p.y + q * F.normals[i].y + s * F.binormals[i].y, p.z + q * F.normals[i].z + s * F.binormals[i].z); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.c = c; return e; }
const noisy = (g, k, sd) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + k * (Math.sin(v.x * 5 + sd) * Math.cos(v.y * 6 + sd * 2) + Math.sin(v.z * 7 + sd)); p.setXYZ(i, v.x * f, v.y * f, v.z * f); } g.computeVertexNormals(); return g; };
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });

/* ───────── ① 호흡운동 모형(플라스틱 컵·빨대·고무풍선·고무 막) ───────── */
const T1 = new THREE.Group(); lab.add(T1); const cup = new Vessel({ profile: [[1.5, 0], [1.44, .8], [1.36, 1.6], [1.26, 2.4], [1.18, 2.78], [1.0, 2.94], [.6, 3.0], [.2, 3.0]], min: .22 }); T1.add(cup); if (cup.blob) cup.blob.visible = false; { const cl = mesh(new THREE.SphereGeometry(.3, 24, 16), fl(0xF08A3C), 0, 3.06, 0); cl.scale.set(1.1, .55, 1.1); const st = fl(0x46A06A); T1.add(sh(cl), sh(gut([[0, 4.35, 0], [0, 3.4, 0], [0, 2.55, 0]], () => .11, st, 20)), sh(gut([[-.62, 1.95, 0], [-.42, 2.28, 0], [0, 2.55, 0], [.42, 2.28, 0], [.62, 1.95, 0]], () => .1, st, 50)), mesh(new THREE.TorusGeometry(1.5, .05, 12, 80).rotateX(Math.PI / 2), fl(0xE2A33A))); }
const BAL = [-1, 1].map((s) => { const g = new THREE.Group(), m = mesh(lathe(new THREE.SplineCurve([[0, -1.9], [.45, -1.8], [.85, -1.4], [1, -.95], [.86, -.48], [.5, -.16], [.24, 0], [.24, .1]].map((q) => new THREE.Vector2(...q))).getPoints(40).map((q) => [Math.max(0, q.x), q.y]), 40), fl(0xDE4B52, { transparent: true, opacity: .86 })); m.renderOrder = 3; g.add(sh(m)); g.position.set(s * .62, 1.98, 0); T1.add(g); return g; });
const MEM = mesh(lathe(Array.from({ length: 22 }, (_, i) => { const r = i / 21; return [r * 1.5, -((1 - r * r) ** 1.3)]; }), 70), fl(0xEDB65A, { transparent: true, opacity: .85 })); MEM.renderOrder = 3; T1.add(MEM); MEM.castShadow = true; const RNG = new THREE.Group(); { RNG.add(mesh(new THREE.CylinderGeometry(.05, .05, .3, 14), mat(0xC98A2C), 0, -.12), mesh(new THREE.TorusGeometry(.24, .07, 14, 44), yel(), 0, -.48)); T1.add(sh(RNG)); }

/* ───────── ② 사람의 가슴 ───────── */
const T2 = new THREE.Group(); lab.add(T2); const SKN = new THREE.MeshPhysicalMaterial({ color: 0xF0C3A2, roughness: .6, transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide }); { const put = (m) => { m.traverse((e) => { e.renderOrder = 1; e.castShadow = e.receiveShadow = false; }); T2.add(m); }; put(loft3([[-.5, 1.26, .83], [.3, 1.34, .88], [1.3, 1.5, .98], [2.25, 1.68, 1.02], [2.8, 1.72, .94], [3.1, 1.5, .82], [3.32, 1.08, .66], [3.5, .7, .53], [3.72, .48, .43], [4.1, .42, .4], [4.35, .43, .41]], SKN, 70)); for (const k of [-1, 1]) { const a = limb3([[k * 1.42, 2.82, 0], [k * 1.78, 2.2, 0], [k * 1.96, 1.3, 0], [k * 2.04, .4, 0], [k * 2.06, -.5, .05]], (t) => (.36 - .1 * t) * (t < .06 ? Math.sqrt(1 - ((.06 - t) / .06) ** 2) : 1), SKN, 60); a.children.length = 1; put(a); } }
const bone = fl(0xF3ECD9), RIB = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(), y = 3.0 - i * .33, w = [.78, .98, 1.12, 1.22, 1.28, 1.3, 1.26][i]; g.position.set(0, y + .1, -.62); [-1, 1].forEach((s) => g.add(sh(gut([[0, 0, 0], [s * w * .6, .06, .02], [s * w, -.06, .38], [s * w * .96, -.18, .72], [s * w * .55, -.3, 1.12], [s * .14, -.28, 1.24]], () => .062, bone, 40, 12)))); T2.add(g); return g; }), STN = new THREE.Group(); { const b = rbox(.3, .14, 2.05, .12, bone); b.rotation.x = Math.PI / 2; b.position.set(0, 1.78, .66); STN.add(sh(b)); STN.b = b; T2.add(STN); }
const LUN = [-1, 1].map((s) => { const m = mesh(noisy(new THREE.SphereGeometry(1, 48, 34), .045, s + 3), fl(0xE98A8E)); T2.add(sh(m)); m.s = s; return m; }), DIA = mesh(lathe(Array.from({ length: 24 }, (_, i) => { const r = i / 23; return [r, (1 - r * r) ** .7]; }), 64), fl(0xB8493C)); T2.add(sh(DIA)); T2.add(sh(gut([[0, 4.5, 0], [0, 3.8, .02], [0, 3.1, 0], [0, 2.75, 0]], (t) => .13 + .014 * Math.sin(t * 90), fl(0xF1DCC8), 90)), sh(gut([[-.55, 2.35, 0], [-.3, 2.62, 0], [0, 2.78, 0], [.3, 2.62, 0], [.55, 2.35, 0]], () => .09, fl(0xF1DCC8), 40)));
const HDL = [0, 1].map(() => { const g = new THREE.Group(); g.add(mesh(new THREE.TorusGeometry(.26, .06, 14, 48), yel())); T2.add(sh(g)); return g; });
/* 드나드는 공기 알갱이(모형·사람 함께 씀) */
const AIR = Array.from({ length: 34 }, (_, i) => { const r = rnd(i + 3), m = mesh(new THREE.SphereGeometry(.055, 12, 10), mat(0x3F8FD0, { roughness: .3 })); m.o = [(r() - .5) * 1.9, r() * .75, (r() - .5) * .5]; m.k = i % 2 ? 1 : -1; m.i = [(r() - .5), (r() - .5), r() - .3]; m.p = i < 12 ? 1 : 0; m.n = i / 34; lab.add(m); return m; });
function air(dt, v, x, H_) { AIR.forEach((m) => { const to = m.n < .34 + v * .5 ? 1 : 0; if (Math.abs(m.p - to) > .004) { m.p = m.p < to ? Math.min(to, m.p + dt * 1.3) : Math.max(to, m.p - dt * 1.3); live = Math.max(live, .05); } const q = m.p; let P; if (q < .35) { const f = q / .35; P = [m.o[0] * (1 - f), H_.top + .25 + m.o[1] * (1 - f), m.o[2] * (1 - f)]; } else if (q < .7) { const f = (q - .35) / .35; P = [m.k * .35 * f * f, H_.top + (H_.mid - H_.top) * f, 0]; } else { const f = (q - .7) / .3; P = [m.k * (.35 + (H_.x - .35) * f) + m.i[0] * H_.r[0] * f, H_.mid + (H_.y - H_.mid) * f + m.i[1] * H_.r[1] * f, .45 * f * m.i[2] + H_.z * f]; } m.position.set(P[0] + x, P[1], P[2]); }); }

/* ───────── ③ 공기 두 병과 기체 교환 ───────── */
const T3 = new THREE.Group(), JX = () => (tall() ? 1.65 : 2.3); lab.add(T3); const MOL = [0x9AA5A9, 0xE04436, 0x3C4245, 0x49A8E0], JN = ['질소', '산소', '이산화 탄소', '수증기'], JP = [[78.63, 20.84, .03, .5], [74.5, 15.7, 3.6, 6.2]], JC = [[79, 21, 0, 0], [74, 16, 4, 6]];
const JAR = JC.map((n, j) => { const g = new THREE.Group(), sp = mesh(new THREE.SphereGeometry(1.42, 48, 36), glassMat({ min: .14 })); sp.renderOrder = 8; g.add(sp); const r = rnd(j * 5 + 2); n.forEach((c, k) => { for (let i = 0; i < c; i++) { let p; do p = new V3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (p.length() > 1); const m = mesh(new THREE.SphereGeometry(k ? .105 : .085, 12, 10), mat(MOL[k], { roughness: .35 })); m.position.copy(p.multiplyScalar(1.24)); g.add(m); } }); T3.add(g); return g; });
const T4 = new THREE.Group(), T5 = new THREE.Group(); lab.add(T4); lab.add(T5); const PNK = (o) => fl(0xF2AFA8, { transparent: true, opacity: o, depthWrite: false }), VSL = new THREE.MeshPhysicalMaterial({ color: 0xE8A0A0, transparent: true, opacity: .42, roughness: .25, depthWrite: false, side: THREE.DoubleSide });
{ const s = mesh(new THREE.SphereGeometry(1.75, 60, 44), PNK(.42), 0, 3.35, 0); s.renderOrder = 6; T4.add(s); const st = mesh(new THREE.CylinderGeometry(.42, .5, 1.1, 32, 1, true), PNK(.6), 0, 5.4, 0); st.renderOrder = 6; T4.add(st); [[-2.35, 4.35, .95], [2.35, 4.35, .95], [-3.6, 3.7, .7], [3.6, 3.7, .7]].forEach(([x, y, r]) => T4.add(sh(mesh(new THREE.SphereGeometry(r, 36, 26), fl(0xF2AFA8), x, y, -.9)))); const c = gut([[-4.6, 2.5, .1], [-2.6, 1.62, .1], [-1.2, 1.02, .1], [0, .86, .1], [1.2, 1.02, .1], [2.6, 1.62, .1], [4.6, 2.5, .1]], () => .62, VSL, 90, 30); c.renderOrder = 7; T4.add(c); T4.c = c.c; const e = gut([[-4.6, 3.6, 0], [0, 3.35, 0], [4.6, 3.6, 0]], () => .66, VSL, 70, 30); e.renderOrder = 7; T5.add(e); T5.c = e.c; for (let i = 0; i < 3; i++) { const b = rbox(2.75, .7, 1.7, .5, fl(0xF2C3A0, { transparent: true, opacity: i === 1 ? .78 : 1, depthWrite: i !== 1 })); b.rotation.x = Math.PI / 2; b.position.set((i - 1) * 3, 1.35, -.2); if (i === 1) b.renderOrder = 6; T5.add(b); T5.add(sh(mesh(new THREE.SphereGeometry(.3, 24, 18), mat(0x8C5AA0), (i - 1) * 3 + (i === 1 ? .95 : .4), 1.0, .2))); } }
const RBC = lathe([[0, .035], [.05, .045], [.1, .085], [.145, .08], [.17, .03], [.17, -.03], [.145, -.08], [.1, -.085], [.05, -.045], [0, -.035]], 26);
const CEL = [T4, T5].map((T) => Array.from({ length: 13 }, (_, i) => { const m = mesh(RBC, mat(0x4B5FB8, { roughness: .35 })), r = rnd(i + 11), p = T.c.getPointAt((i + .5) / 13); m.position.set(p.x, p.y + (r() - .5) * .5, p.z - .15 + (r() - .5) * .3); m.rotation.set(r() * 6, r() * 6, 0); m.scale.setScalar(1.15); m.x = p.x; T.add(sh(m)); return m; }));
/** 기체 분자: [어디(0 허파꽈리 1 세포), 종류(0 산소 1 이산화 탄소)] — 많은 쪽 5개, 적은 쪽 1개, 옮기면 2개가 넘어가 3 : 3 */
const RO = mat(0xE04436, { roughness: .35 }), CK = mat(0x3C4245, { roughness: .4 }), bal = (m, x, r) => mesh(new THREE.SphereGeometry(r, 20, 14), m, x);
const ZN = [[[[.55, 3.05], [1.05, 3.75], [.3, 3.95], [1.0, 2.7], [.1, 2.45]], [[-.35, 1.0], [.5, .75], [1.25, 1.15]], [[-.85, .95], [-1.7, 1.15], [-.3, .72], [-2.4, 1.6], [.15, 1.12]], [[-.7, 3.6], [-.95, 2.85], [-.3, 3.1]]], [[[.75, 3.4], [1.5, 3.65], [-.1, 3.62], [1.9, 3.2], [.25, 3.1]], [[.35, 1.7], [-.3, 1.85], [.6, 1.15]], [[-.7, 1.5], [-.95, .95], [-.25, 1.0], [-1.0, 1.85], [.15, 1.35]], [[-.9, 3.45], [-1.6, 3.6], [-1.2, 3.1]]]];
const MO = [0, 1].map((s) => [0, 1].map((k) => { const Z = ZN[s]; return Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); if (k) g.add(bal(CK, 0, .11), bal(RO, -.17, .1), bal(RO, .17, .1)); else g.add(bal(RO, -.1, .125), bal(RO, .1, .125)); g.rotation.z = i * .8; sh(g); g.a = i < 5 ? Z[k * 2][i] : Z[k * 2 + 1][2]; g.b = i < 2 ? Z[k * 2 + 1][i] : g.a; if (!i || i === 5) { g.y = mesh(new THREE.TorusGeometry(.34, .035, 12, 50), yel()); g.y.rotation.z = -g.rotation.z; g.add(g.y); } (s ? T5 : T4).add(g); return g; }); }));

/* ───────── 상태 ───────── */
const full = (a) => a.every(Boolean), mtS = () => S.g === 'g1' && S.wq === 1 && !full(S.f), two = () => S.g === 'g1' && S.wq === 1, sub = () => (S.g !== 'g3' ? 0 : S.aq !== 1 || !S.as ? 3 : !(S.x[0] && S.x[1]) || S.sq !== 0 ? 4 : 5), gk = () => (sub() === 4 ? [0, 1] : sub() === 5 ? [2, 3] : []).filter((k) => !S.x[k]);
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (S.pd < 0 ? ['pd', 'pd'] : S.pl && S.rl && S.wq !== 1 ? ['wq', 'wq'] : null) : S.g === 'g2' ? (full(S.br) && S.vq !== 0 ? ['vq', 'vq'] : S.vq === 0 && S.lq !== 2 ? ['lq', 'lq'] : null) : S.aq !== 1 ? ['aq', 'aq'] : !S.as ? null : S.x[0] && S.x[1] && S.sq !== 0 ? ['sq', 'sq'] : full(S.x) && S.dq !== 2 ? ['dq', 'dq'] : null), done = { g1: () => full(S.f), g2: () => S.lq === 2, g3: () => S.dq === 2 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const PX = () => (two() ? (tall() ? -1.75 : -2.3) : 0), BX = () => (two() ? (tall() ? 1.75 : 2.3) : 0), rgP = (h = A.h) => at(PX(), .12 - (.12 + h * .95) - .48, .2), hdL = (k, v = k ? S.dp : S.rb) => (k ? [0, .3 - v * .45, 1.0] : [0, 2.05 + v * .3, 1.0]), hdP = (k, v) => at(...hdL(k, v));
const FN_ = ['빨대', '고무풍선', '고무 막', '컵 속 공간', '플라스틱 컵'], FC = ['가로막', '숨관', '갈비뼈', '흉강', '허파'], FA = [1, 4, 0, 3, 2], fsG = (i) => { const g = tall() ? 148 : 214; return { x: W.W / 2 + (i - 2) * g, y: W.H - (tall() ? 170 : 128), w: g - 12, h: 50 }; }, fcG = (i) => ({ ...fsG(i), y: W.H - (tall() ? 70 : 40) });
const mP = (k) => at(...MO[k >> 1][k & 1][0].a, .5), mQ = (k) => at(...MO[k >> 1][k & 1][5].a, .5), mT = (k) => at(...MO[k >> 1][k & 1][0].b, .5);
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4, r = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - r, h: h - t - b - tp }, { snap, pitch: p }), q = Q(), qb = q ? (T ? 340 : 145) : 10, s = sub();
  if (S.g === 'g1') return F({ x: 0, y: 1.8, z: 0, w: two() ? (T ? 7.1 : 9) : 5.4, h: 6.7 }, mtS() ? (T ? 290 : 205) : q ? (T && q[0] === 'wq' ? 500 : qb) : T ? (two() ? 60 : 250) : 10, .06, T ? 60 : 8);
  if (S.g === 'g2') return F({ x: 0, y: 2.1, z: 0, w: T ? 5 : 6, h: 5.9 }, q ? (T ? 472 : qb) : T ? 350 : 10, .06, T ? 60 : 8);
  if (s === 3) return F({ x: 0, y: 2.0, z: 0, w: T ? 6.6 : 8, h: 4.2 }, T ? 560 : qb, .08, T ? 60 : 20, T ? 0 : w * .26);
  F({ x: 0, y: s === 4 ? 2.75 : 2.3, z: 0, w: T ? 7.2 : 10.6, h: s === 4 ? 6.4 : 5.2 }, q ? qb + (T ? 0 : 18) : T ? 210 : 20, .06, T ? 60 : 10);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), hdH = (v) => () => { const k = S.rb !== v ? 0 : 1; return H(() => hdP(k), () => { const p = hdP(k); return { x: p.x, y: p.y + (k === 0 ? -1 : 1) * (v ? 1 : -1) * lab.u * .6 }; }, k ? '가로막을 끌어요' : '갈비뼈를 끌어요'); };
const gaH = () => { const k = gk()[0]; return k === undefined ? look(() => at(0, 3), '그림을 살펴봐요') : look(() => mP(k), '양쪽에 같은 기체가 몇 개씩 있는지 세어 보고, 어디로 옮겨 갈지 끌어 봐요'); };
const MISSIONS = [
  { id: 'pred', tab: 'g1', label: '예상', text: '컵 아래의 고무 막을 당기면 컵 속 풍선은 어떻게 될까요? 예상 카드를 놓아 보세요', ok: () => S.pd >= 0, hint: () => look(() => at(0, 1.4), '예상이니 틀려도 괜찮아요. 카드를 골라 놓아 봐요') },
  { id: 'pull', tab: 'g1', label: '당기기', text: '고무 막의 고리를 아래로 끝까지 당겨 보세요', ok: () => !!S.pl, hint: () => H(() => rgP(), () => rgP(1), '고리를 아래로 끌어요') },
  { id: 'rel', tab: 'g1', label: '놓기', text: '이제 고무 막을 놓아 보세요', ok: () => !!S.rl, hint: () => (A.h > .3 ? look(() => rgP(), '고리에서 손을 떼요') : H(() => rgP(), () => rgP(1), '고리를 끝까지 당겼다가 놓아요')) },
  { id: 'whyQ', tab: 'g1', label: '커진까닭', text: '고무 막을 당겼을 때 풍선이 커진 까닭은 무엇일까요? 카드를 끌어 놓아 보세요', ok: () => S.wq === 1, hint: () => look(() => at(0, 1.4), '당겼을 때 컵 속 공간이 어떻게 변했는지 떠올려 봐요') },
  { id: 'match', tab: 'g1', label: '몸과짝', text: '모형의 각 부분은 우리 몸의 무엇에 해당할까요? 카드를 알맞은 칸에 놓아 보세요', ok: () => full(S.f), hint: () => look(() => fsG(Math.max(0, S.f.indexOf(0))), '고무 막을 당기면서 오른쪽 몸에서 함께 움직이는 곳을 찾아봐요') },
  { id: 'inh', tab: 'g2', label: '들숨', text: '숨을 들이마셔 볼까요? 갈비뼈와 가로막을 끌어 공기가 들어오게 해 보세요', ok: () => !!S.br[0], hint: hdH(1) },
  { id: 'exh', tab: 'g2', label: '날숨', text: '이번에는 숨을 내쉬어 보세요. 공기가 나가게 갈비뼈와 가로막을 끌어요', ok: () => !!S.br[1], hint: hdH(0) },
  { id: 'vpQ', tab: 'g2', label: '흉강', text: '숨을 들이마실 때 흉강의 부피와 압력은 어떻게 변할까요?', ok: () => S.vq === 0, hint: () => look(() => at(0, 1.6), '갈비뼈가 올라가고 가로막이 내려가면 가슴 속 공간이 어떻게 되나요?') },
  { id: 'lungQ', tab: 'g2', label: '허파근육', text: '허파는 왜 갈비뼈와 가로막의 도움을 받아야 커지거나 작아질까요?', ok: () => S.lq === 2, hint: () => look(() => at(.6, 2), '팔을 굽히고 펼 때는 무엇이 움직이게 하나요?') },
  { id: 'airQ', tab: 'g3', label: '날숨찾기', text: '들숨과 날숨의 공기를 100개의 알갱이로 나타냈어요. 날숨은 어느 것일까요?', ok: () => S.aq === 1, hint: () => look(() => at(JX(), 2), '산소와 이산화 탄소의 양을 견주어 봐요') },
  { id: 'gasL', tab: 'g3', label: '허파꽈리', text: '허파꽈리와 모세혈관이에요. 산소와 이산화 탄소를 알맞은 쪽으로 옮겨 보세요', ok: () => !!(S.x[0] && S.x[1]), hint: gaH },
  { id: 'sacQ', tab: 'g3', label: '꽈리개수', text: '허파에는 이런 허파꽈리가 매우 많아요. 어떤 점이 좋을까요?', ok: () => S.sq === 0, hint: () => look(() => at(0, 3.3), '기체가 드나든 곳은 어디였나요?') },
  { id: 'gasT', tab: 'g3', label: '조직세포', text: '온몸의 모세혈관과 세포예요. 산소와 이산화 탄소를 알맞은 쪽으로 옮겨 보세요', ok: () => !!(S.x[2] && S.x[3]), hint: gaH },
  { id: 'difQ', tab: 'g3', label: '이동까닭', text: '산소와 이산화 탄소가 저절로 옮겨 가는 까닭은 무엇일까요?', ok: () => S.dq === 2, hint: () => look(() => at(0, 2.6), '옮겨 가기 전에 양쪽의 수가 어떻게 달랐나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 호흡운동 모형', name: '모형으로 호흡운동 알아보기' }, { id: 'g2', tab: '2 들숨과 날숨', name: '사람의 호흡운동 알아보기' }, { id: 'g3', tab: '3 기체 교환', name: '기체 교환 알아보기' }];
const shell = new StageShell({
  unit: '22-2-6-2-01', title: '호흡계', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], matched: S.f.filter(Boolean).length, breath: `${S.br[0] ? '들숨 ' : ''}${S.br[1] ? '날숨' : ''}` }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, predict: S.pd, membrane: Math.round(A.h * 100), matched: S.f.filter(Boolean).length, ribs: S.rb ? '올라감' : '내려감', diaphragm: S.dp ? '내려감' : '올라감', inhaled: !!S.br[0], exhaled: !!S.br[1], gasMoved: S.x.filter(Boolean).length });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); lab.home(); A = fr(); A.r = S.rb; A.d = S.dp; A.v = S.g === 'g2' ? (S.rb + S.dp) / 2 : 0; AIR.forEach((m) => { m.p = m.n < .34 + A.v * .5 ? 1 : 0; }); MO.flat(2).forEach((g) => { g.i_ = 0; }); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '컵 속 <b>압력이 낮아지면</b> 풍선이 커져요. 풍선 속 압력이 <b>대기압보다 낮아져</b> 공기가 들어와요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '<b>들숨</b>에는 갈비뼈가 올라가고 가로막이 내려가 <b>흉강이 넓어지고</b> 허파 속 압력이 대기압보다 낮아져 공기가 들어와요. <b>날숨</b>에는 그 반대예요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.aq === 1 && !S.as) return say('jar', '(나)가 <b>날숨</b>이에요. 산소는 줄고 이산화 탄소와 수증기는 늘었어요. 날숨에도 산소가 남아 있어요', '다음', () => { S.as = 1; live = 1; talk(); push(); });
  if (S.g === 'g3' && done.g3()) return say('g3', '산소는 <b>허파꽈리 → 혈액 → 세포</b>로, 이산화 탄소는 <b>세포 → 혈액 → 허파꽈리</b>로 <b>확산</b>해요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
const wP_ = () => (tall() ? { x: W.W / 2, y: W.top + 96 } : { x: qS().x, y: qS().y - 66 });
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a >= 0 && i !== Z.a) { wrong(); hi(wP_(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); if (q === 'dq') hi({ x: W.W / 2, y: W.top + 96 }, '혈액이 계속 흐르고 숨을 쉬기 때문에 확산도 계속 일어나요', 4600); if (q === 'vq') hi({ x: W.W / 2, y: W.top + 96 }, '흉강의 압력이 낮아지면 허파가 커져요. 허파 속 압력이 대기압보다 낮아져 공기가 들어와요', 5200); }
const FW = ['공기가 지나가는 길이에요', '공기가 들어와 커지는 곳이에요', '당기면 아래로 내려가는 막이에요', '풍선을 둘러싼 빈 공간이에요', '속을 둘러싸 보호하는 단단한 부분이에요'];
function putF(c, i) { if (S.f[i]) return; if (FA[i] !== c) { wrong(); hi({ x: fsG(i).x, y: fsG(i).y - 86 }, `${FN_[i]}: ${FW[i]}`, 3200); return; } S.f[i] = 1; shell.clearBubbles(); if (full(S.f)) { sound.chime(); hi({ x: W.W / 2, y: W.H - 40 }, '모형의 컵은 움직이지 않지만, 실제 갈비뼈는 근육의 힘으로 움직여요', 5000); } else sound.ding(); }
const GX = ['산소가 허파꽈리에서 혈액으로 이동했어요', '이산화 탄소가 혈액에서 허파꽈리로 이동했어요', '산소가 혈액에서 세포로 이동했어요', '이산화 탄소가 세포에서 혈액으로 이동했어요'];
function useX(k) { S.x[k] = 1; live = 1.5; if (gk().length) sound.ding(); else sound.chime(); hi({ x: W.W / 2, y: W.top + 96 }, GX[k], 3000); }
function brth() { if (S.rb === 1 && S.dp === 1 && !S.br[0]) { S.br[0] = 1; sound.chime(); } else if (S.br[0] && S.rb === 0 && S.dp === 0 && !S.br[1]) { S.br[1] = 1; sound.chime(); } }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < Math.max(28, L * r) ? { n, x: p.x, y: p.y } : null); if (Q()) return o([...[0, 1, 2].map((i) => bx('c' + i, qH(i))), Q()[0] === 'wq' && nr('r0', rgP(), .5)]);
  if (S.g === 'g1') return o([mtS() && o(FC.map((_, i) => !S.f[FA.indexOf(i)] && bx('m' + i, fcG(i)))), nr('r0', rgP(), .5)]); if (S.g === 'g2') return o([0, 1].map((k) => nr('h' + k, hdP(k), .5)));
  return o(gk().flatMap((k) => [nr('x' + k, mP(k), .42), nr('y' + k, mQ(k), .42)]));
}
function grab() { live = .3; }
function move(d) {
  live = .3; if (d.n === 'r0') { const a = rgP(0).y, b = rgP(1).y; A.h = clamp((d.y - a) / (b - a), 0, 1); if (A.h > .93 && !S.pl) { S.pl = 1; sound.ding(); hi({ x: W.W / 2, y: W.top + 96 }, `풍선이 커졌어요. 내 예상과 ${S.pd === 0 ? '같아요' : '달라요'}`, 3000); push(); } }
  else if (d.n[0] === 'h') { const k = +d.n[1], s = k ? 1 : -1, b = k ? 'dp' : 'rb'; if (d.v0 === undefined) d.v0 = S[b]; const v = clamp(d.v0 + s * (d.y - d.y0) / (lab.u * .5), 0, 1), n = v > .5 ? 1 : 0; if (n !== S[b]) { S[b] = n; sound.tap(); brth(); push(); } }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''); live = .5; if (n === 'r0') { if (still) hi({ x: rgP().x, y: rgP().y - 60 }, '고리를 아래로 끝까지 끌었다가 놓아요', 2200); if (!still && !S.pl && A.h > .08) hi({ x: rgP().x, y: rgP().y - 60 }, '조금 더 아래까지 당겨 봐요', 2200); if (S.pl && A.h > .5 && !S.rl) S.rl = 1; talk(); push(); return; } if (n[0] === 'h') { if (still) hi({ x: hdP(i).x, y: hdP(i).y - 56 }, i ? '가로막을 위나 아래로 끌어요' : '갈비뼈를 위나 아래로 끌어요', 2200); talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'm') { const k = [0, 1, 2, 3, 4].find((j) => { const b = fsG(j); return Math.abs(d.x - b.x) < b.w * .54 && Math.abs(d.y - b.y) < 46; }); if (k !== undefined) putF(i, k); else hi({ x: W.W / 2, y: fsG(0).y - 86 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'x') { const y = lab.pick(d.x, d.y, .5).y, up = i === 0 || i === 2, b = i < 2 ? 1.65 : 2.6; if (up ? y < b : y > b + (i < 2 ? .1 : .1)) useX(i); else hi({ x: d.x, y: d.y - 56 }, still ? '기체를 다른 쪽으로 끌어 봐요' : '벽을 지나 다른 쪽까지 끌어 봐요', 2000); }
  else if (n[0] === 'y') { if (!still) wrong(); hi({ x: d.x, y: d.y - 56 }, still ? '기체를 다른 쪽으로 끌어 봐요' : '그쪽에는 이미 더 많아요. 양쪽에 몇 개씩 있는지 다시 세어 봐요', 3000); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { if (mtS()) { const i = S.f.indexOf(0); putF(FA[i], i); } else { A.h = 1; S.pl = S.rl = 1; sound.ding(); } }
  else if (S.g === 'g2') { S.rb = S.dp = S.rb ? 0 : 1; brth(); } else if (gk().length) useX(gk()[0]);
  live = .5; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r) => `<table style="border-collapse:collapse;font-size:16px;font-weight:600">${r}</table>`;
/** 사람의 가슴: r 갈비뼈 0~1, d 가로막 0~1, v 허파 0~1 */
function chest(x, r, d, v, fr_) { T2.position.x = x; RIB.forEach((g, i) => { g.rotation.x = -r * .2; g.scale.x = 1 + r * .06; g.children.forEach((m) => { m.material.opacity = 1; }); }); STN.position.y = r * .24; STN.position.z = r * .03; const top = 1.12 - d * .42; DIA.position.set(0, .22 - d * .06, 0); DIA.scale.set(1.2 + r * .06, Math.max(.2, top - .22 + d * .06), .74); LUN.forEach((m) => { const b = top - .06, t = 3.05 + r * .06; m.position.set(m.s * (.62 + r * .03), (t + b) / 2 + .02, -.02); m.scale.set(.5 + v * .08, (t - b) / 2, .43 + v * .06); }); HDL.forEach((g, k) => { g.visible = !!fr_; g.position.set(...hdL(k, k ? d : r)); }); }
const LA = (v, d) => ({ top: 4.5, mid: 2.75, x: .62, y: 2.0 - d * .2, r: [.6, 1.3], z: .5 });
function sModel(V_, d, dt, idle) {
  const q = Q(), T = tall(), hd = d && d.n === 'r0', tw = two(); if (!hd && A.h > 0) { A.h = Math.max(0, A.h - dt * 2); live = Math.max(live, .1); if (A.h === 0) push(); } const v0 = A.v; A.v = damp(A.v, A.h, 7, dt); if (Math.abs(A.v - v0) > .0005) live = Math.max(live, .1);
  const x = PX(); T1.position.x = x; const dp = .12 + A.h * .95; MEM.scale.y = dp; MEM.position.y = .02; RNG.position.y = .02 - dp; RNG.children[1].material.color.set(q && q[0] !== 'wq' ? 0x8C9893 : YE); BAL.forEach((g) => { const s = .33 + A.v * .22; g.scale.set(s, .4 + A.v * .22, s); }); air(dt, A.v, x, { top: 4.35, mid: 2.5, x: .62, y: 1.98 - (.42 + A.v * .2), r: [.45 + A.v * .3, .7 + A.v * .4], z: .1 });
  if (tw) chest(BX(), A.h, A.h, A.v, 0); T2.visible = tw; const nm = !(q && T), f = (a, b, c = 0) => at(x + a, b, c), dl = A.h - A.v;
  if (nm) { const s = T ? 14 : 16, t = (id, p, h, dy = 0) => tag(id, p, 'name', `<span style="font-size:${s}px">${h}</span>`, dy); t('n0', f(tw && T ? -.6 : -.75, 3.95), '빨대'); t('n1', f(tw ? 0 : 1.95, tw ? 1.25 : 1.4), '고무풍선'); t('n2', f(tw && T ? 1.0 : 1.45, -.38), '고무 막'); if (!mtS() || !T) t('n3', f(0, .38), '컵 속 공간'); t('n4', f(tw && T ? 1.15 : 1.75, 2.55), tw && T ? '컵' : '플라스틱 컵'); if (tw) { const b = (a, c) => at(BX() + a, c, .3); t('b0', b(.6, 3.95), '숨관'); t('b1', b(.72, 2.1), '허파'); t('b2', b(0, .32 - A.h * .1), '가로막'); t('b4', b(-1.25, 2.55), '갈비뼈'); t('b5', b(-1.2, 1.1), '흉강'); } }
  if ((!q || q[0] === 'wq') && !mtS()) { const c = (a, b) => td(S.pl ? a : '') + td(S.rl ? b : ''); tag('st', T ? { x: W.W / 2, y: W.H - (q ? 500 : tw ? 60 : 230) } : { x: W.W * (tw ? .5 : .85), y: tw ? W.top + 90 : W.H * .36 }, 'name', tb(tw ? `<tr>${td('컵 속 공간·흉강의 압력')}${td(prs(A.h, dl))}</tr>` : `<tr style="color:#54655D">${td('')}${td('당길 때')}${td('놓을 때')}</tr><tr>${td('컵 속 공간의 부피', 'text-align:left')}${c('커짐', '작아짐')}</tr><tr>${td('컵 속 공간의 압력', 'text-align:left')}${c('낮아짐', '높아짐')}</tr><tr>${td('풍선 속 압력', 'text-align:left')}${c('대기압보다<br>낮아짐', '대기압보다<br>높아짐')}</tr><tr>${td('풍선 속 공기', 'text-align:left')}${c('들어옴', '나감')}</tr>`)); }
  if (!q || q[0] === 'wq') tag('ar', f(tw ? 0 : 0, 4.95), Math.abs(dl) > .03 ? 'pill' : 'name', dl > .03 ? '공기가 들어와요 ↓' : dl < -.03 ? '공기가 나가요 ↑' : '공기의 이동이 멈춤', 0);
  const h = d && d.n[0] === 'm' ? +d.n[1] : -1; if (mtS() && !(window.__stage?.hush && !full(S.f))) { FN_.forEach((t, i) => tag('fn' + i, { x: fsG(i).x, y: fsG(i).y - 66 }, 'name', `<span style="font-size:${T ? 14 : 16}px">${t}</span>`)); V_.back = (c) => { FN_.forEach((_, i) => { if (S.f[i]) card(W, c, fsG(i), FC[FA[i]], true); else slot(c, fsG(i), h >= 0); }); FC.forEach((t, i) => { if (i !== h && !S.f[FA.indexOf(i)]) card(W, c, fcG(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...fcG(0), x: d.x, y: d.y }, FC[h]); }
}
const prs = (h, dl) => (dl < -.04 ? '높아짐' : h > .1 ? '낮아짐' : '변화 없음');
function sChest(V_, d, dt, idle) {
  const q = Q(), T = tall(); [['r', S.rb], ['d', S.dp]].forEach(([k, v]) => { const o = A[k]; A[k] = damp(o, v, 6, dt); if (Math.abs(A[k] - v) > .003) live = Math.max(live, .1); }); const to = (A.r + A.d) / 2, v0 = A.v; A.v = damp(A.v, to, 5, dt); if (Math.abs(A.v - v0) > .0005) live = Math.max(live, .1); chest(0, A.r, A.d, A.v, !q); HDL.forEach((g, k) => { const on = idle || (d && d.n === 'h' + k); g.children[0].material.color.set(on ? YE : 0xA9B5AF); }); air(dt, A.v, 0, LA(A.v, A.d));
  const s = T ? 14 : 16, t = (id, x, y, h) => tag(id, at(x, y, .3), 'name', `<span style="font-size:${s}px">${h}</span>`); if (!(q && T)) { t('b0', .62, 3.9, '숨관'); t('b1', .78, 2.45, '허파'); t('b2', 1.75, .25, '가로막 <small>근육 막</small>'); t('b4', -1.75, 2.5, '갈비뼈 <small>사이에 근육</small>'); t('b5', -1.5, 1.15, '흉강'); }
  if (done.g2() && !d && !shell.locked) { A.w = (A.w || 0) + dt; if (A.w > 2.5) { const n = Math.floor((A.w - 2.5) / 2.2) % 2 ? 0 : 1; if (n !== S.rb) { S.rb = S.dp = n; live = .3; } } } else A.w = 0;
  const dl = to - A.v; tag('ar', at(0, 5.0), Math.abs(dl) > .03 ? 'pill' : 'name', dl > .03 ? '공기가 들어와요 ↓' : dl < -.03 ? '공기가 나가요 ↑' : '공기의 이동이 멈춤', 0);
  const K = S.vq === 0, c = (i, a) => td(S.br[i] ? a : ''), rw = (n, a, b, on = 1) => `<tr>${td(n, 'text-align:left')}${on ? c(0, a) + c(1, b) : td(S.br[0] ? '?' : '') + td(S.br[1] ? '?' : '')}</tr>`;
  const cv_ = (v, k) => (k ? '?' : v), CL = [['갈비뼈', '올라감', '내려감', 0], ['가로막', '내려감', '올라감', 0], ['흉강 부피', '커짐', '작아짐', K], ['흉강 압력', '낮아짐', '높아짐', K], ['허파 속 압력', '대기압보다<br>낮아짐', '대기압보다<br>높아짐', K], ['공기', '들어옴', '나감', 0]];
  if (T && q) tag('tb', { x: W.W / 2, y: W.H - 462 }, 'name', tb(`<tr style="color:#54655D">${td('')}${CL.map((v) => td(v[0])).join('')}</tr>${['들숨', '날숨'].map((t, i) => `<tr>${td(t)}${CL.map((v) => td(cv_(v[i + 1], v[3]))).join('')}</tr>`).join('')}`, 15)); else tag('tb', T ? { x: W.W / 2, y: W.H - 320 } : { x: W.W * .85, y: W.top + 60 }, 'name', tb(`<tr style="color:#54655D">${td('')}${td('들숨')}${td('날숨')}</tr>${rw('갈비뼈', '올라감', '내려감')}${rw('가로막', '내려감', '올라감')}${rw('흉강의 부피', '커짐', '작아짐', K)}${rw('흉강의 압력', '낮아짐', '높아짐', K)}${rw('허파 속 압력', '대기압보다<br>낮아짐', '대기압보다<br>높아짐', K)}${rw('공기', '들어옴', '나감')}`));
}
function sJar() {
  const T = tall(); JAR.forEach((g, j) => { g.position.set((j ? 1 : -1) * JX(), 2.0, 0); g.scale.setScalar(T ? .98 : 1); tag('j' + j, at((j ? 1 : -1) * JX(), 3.42, 0), 'pill', S.aq === 1 ? (j ? '날숨 (나)' : '들숨 (가)') : j ? '공기 (나)' : '공기 (가)', -34); });
  const r = (k) => `<tr>${td(`<b style="color:#${MOL[k].toString(16).padStart(6, '0')}">●</b> ${JN[k]}`, 'text-align:left')}${td(JP[0][k] + ' %')}${td(JP[1][k] + ' %')}</tr>`; tag('tb', T ? { x: W.W / 2, y: W.H - 540 } : { x: W.W * .86, y: W.top + 70 }, 'name', tb(`<tr style="color:#54655D">${td('')}${td('(가)')}${td('(나)')}</tr>${[0, 1, 2, 3].map(r).join('')}`));
}
function sGas(V_, d, dt, idle) {
  const q = Q(), T = tall(), s = sub() === 4 ? 0 : 1, o2 = S.x[s * 2]; CEL[s].forEach((m) => { const red = s ? !(o2 && m.x > .1) : !!(o2 && m.x > -.3); m.material.color.set(red ? 0xD2323A : 0x4B5FB8); });
  MO[s].forEach((L, k) => { const dn = S.x[s * 2 + k], hd = d && d.n === 'x' + (s * 2 + k), h5 = d && d.n === 'y' + (s * 2 + k); L.forEach((g, i) => { let to = [...(dn ? g.b : g.a), .5], kk = i ? 3 : 7; if ((hd && !i) || (h5 && i === 5)) { const c = lab.pick(d.x, d.y, .9); to = [c.x, c.y, .9]; kk = 40; } if (!g.i_) { g.i_ = 1; g.position.set(...to); } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); if (mv > .02) live = Math.max(live, .1); g.position.set(...g.position.toArray().map((v, j) => damp(v, to[j], kk, dt))); if (g.y) g.y.visible = !dn && !q && (idle || !!(i ? h5 : hd)); }); });
  const C = (k) => { const m = S.x[s * 2 + k]; return m ? [3, 3] : [5, 1]; }, n = (a, b) => `산소 <b>${a}</b>개 · 이산화 탄소 <b>${b}</b>개`, f = `font-size:${T ? 14 : 16}px`;
  if (!(q && T)) { const u = s ? [C(0)[0], C(1)[1]] : [C(0)[0], C(1)[1]], l = [C(0)[1], C(1)[0]]; tag('z0', s ? at(0, 4.25) : at(T ? 0 : 0, 4.55, .6), 'name', `<span style="${f}"><b>${s ? '모세혈관' : '허파꽈리'}</b> ${n(...u)}</span>`, -20); tag('z1', s ? at(0, .42, .4) : at(0, .1, .3), 'name', `<span style="${f}"><b>${s ? '세포' : '모세혈관'}</b> ${n(...l)}</span>`, 6);
    if (!T) { tag('l0', at(s ? -2.6 : -3.9, s ? 4.45 : 1.25), 'name', s ? '심장에서 온 혈액' : '온몸을 돌고 온 혈액', 0); tag('l1', at(s ? 3.6 : 3.9, s ? 4.45 : 1.25), 'name', '심장으로 가는 혈액', 0); } }
  const H2 = '<b style="color:#E04436">●●</b> 산소<br><b><span style="color:#E04436">●</span><span style="color:#3C4245">●</span><span style="color:#E04436">●</span></b> 이산화 탄소<br><small style="margin:0">혈액의 빨강·파랑은 산소가 많고<br>적음을 나타내려고 정한 색</small>'; if (!T || !q) tag('lg', T ? { x: W.W / 2, y: W.H - 150 } : { x: W.W * .115, y: W.top + 40 }, 'name', `<div style="font-size:15px;line-height:1.8;text-align:left">${H2}</div>`);
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh && !AIR.includes(m)), BGC = { g1: new THREE.Color(0xDFEBF0), g2: new THREE.Color(0xE3EEE8), g3: new THREE.Color(0xF6E9E2) }; ROOM.forEach((m) => { m.visible = false; }); let bgk = '', mdk = '';
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  if (bgk !== S.g) { bgk = S.g; lab.scene.background = BGC[S.g]; } const s = sub(), md = S.g + s + two() + mtS(); if (md !== mdk) { mdk = md; live = 1; frame(true); }
  frame(); T1.visible = S.g === 'g1'; T2.visible = S.g === 'g2'; T3.visible = s === 3; T4.visible = s === 4; T5.visible = s === 5; AIR.forEach((m) => { m.visible = S.g !== 'g3'; });
  (S.g === 'g1' ? sModel : S.g === 'g2' ? sChest : s === 3 ? sJar : sGas)(V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, rgP, hdP, fsG, fcG, mP, mQ, mT, hdT: (k, v) => { const p = hdP(k); return { x: p.x, y: p.y + (k ? 1 : -1) * (v ? 1 : -1) * lab.u * .6 }; } } };   // 자동 점검용
