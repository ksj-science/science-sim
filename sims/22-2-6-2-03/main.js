// 세포호흡과 에너지 — ① 세포호흡 ② 혈액이 되어 나르기 ③ 기관계 하나가 멈추면 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  pd: { t: ['영양소만 있으면 돼요', '산소만 있으면 돼요', '둘 다 있어야 해요'], a: -1 },
  eq_: { t: ['세포에 노폐물이 쌓여서', '영양소를 흡수하지 못해서', '산소를 받지 못해서'], a: 0, w: ['', '소화계는 일하고 있었어요. 세포 안에 무엇이 남아 있나요?', '호흡계는 일하고 있었어요. 세포 안에 무엇이 남아 있나요?'] },
  aq: { t: ['순환계만 있으면 충분해서', '여러 기관계가 서로 도우며 함께 일해서', '기관계마다 에너지를 따로 만들어서'], a: 1, w: ['순환계만 일하면 실어 나를 영양소와 산소는 어디에서 얻을까요?', '', '에너지는 기관계가 아니라 세포에서 세포호흡으로 얻어요'] },
};
const z4 = () => ({ n: 0, o: 0, c: 0, u: 0 }), fresh = () => ({ g: 'g1', pd: -1, on: 0, r: 0, i: [0, 0], e: [0, 0, 0], us: [0, 0, 0, 0, 0], u: 0, b: z4(), c: z4(), k: [0, 0, 0], ro: [0, 0, 0, 0], sp: [-1, -1, -1, -1], eq: -1, aq: -1 });
/* pd: 예상, on: 영양소만 보내 봄, r: 세포호흡 횟수, i: 마이토콘드리아에 들어간 영양소·산소, e: 식 채우기, us: 에너지를 쓴 곳, u: 혈액의 위치(1마다 기관 하나), b·c: 혈액과 세포 속 물질(n 영양소, o 산소, c 이산화 탄소, u 요소), k: 세포호흡·내보낸 이산화 탄소·요소, ro: 역할 짝, sp: 멈춘 기관계마다 세포호흡 횟수 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, rx: 0, hold: 0, sm: null, fx: [] }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));


function gut(pts, rf, m, n = 80, k = 26) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), F = c.computeFrenetFrames(n), P = [], I = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), r = rf(i / n); for (let j = 0; j <= k; j++) { const a = j / k * 6.2832, s = Math.sin(a) * r, q = -Math.cos(a) * r; P.push(p.x + q * F.normals[i].x + s * F.binormals[i].x, p.y + q * F.normals[i].y + s * F.binormals[i].y, p.z + q * F.normals[i].z + s * F.binormals[i].z); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.c = c; return e; }
const noisy = (g, k, sd) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + k * (Math.sin(v.x * 5 + sd) * Math.cos(v.y * 6 + sd * 2) + Math.sin(v.z * 7 + sd)); p.setXYZ(i, v.x * f, v.y * f, v.z * f); } g.computeVertexNormals(); return g; };
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const RBC = lathe([[0, .035], [.05, .045], [.1, .085], [.145, .08], [.17, .03], [.17, -.03], [.145, -.08], [.1, -.085], [.05, -.045], [0, -.035]], 26);
const HXG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .5236; i ? s.lineTo(Math.cos(a) * .14, Math.sin(a) * .14) : s.moveTo(Math.cos(a) * .14, Math.sin(a) * .14); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3 }); g.translate(0, 0, -.035); return g; })();
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group(), bal = (g, c, r, x = 0, y = 0, z = 0) => { g.add(mesh(new THREE.SphereGeometry(r, 18, 12), mat(c, { roughness: .35 }), x, y, z)); return g; };
const beanG = (m) => { const g = new THREE.SphereGeometry(1, 56, 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * .54 - m * .62 * Math.exp(-((y / .34) ** 2)) * Math.max(0, x * m) * .8 + m * .16 * y * y, y * .86, p.getZ(i) * .38); } g.computeVertexNormals(); return g; };
const MOL = { n: () => { const g = GP(); [[-.17, .1], [.17, .1], [0, -.19]].forEach(([x, y]) => g.add(mesh(HXG, mat(0xE8703A, { roughness: .4 }), x, y))); return g; }, o: () => bal(bal(GP(), 0xE04436, .16, -.13), 0xE04436, .16, .13), c: () => bal(bal(bal(GP(), 0xE04436, .13, -.21), 0x3C4245, .15), 0xE04436, .13, .21), w: () => bal(bal(bal(GP(), 0xE04436, .16), 0xF4F6F4, .1, -.14, -.12), 0xF4F6F4, .1, .14, -.12), u: () => bal(bal(bal(bal(GP(), 0x3C4245, .13), 0xE04436, .12, 0, .2), 0x3D6FD0, .13, -.19, -.11), 0x3D6FD0, .13, .19, -.11) }, NMK = { n: '영양소', o: '산소', c: '이산화 탄소', w: '물', u: '요소' }, KS = ['n', 'o', 'c', 'u'];
const ENG = () => { const g = GP(), m = new THREE.MeshStandardMaterial({ color: 0xFF7A3C, emissive: 0xFF5A1C, emissiveIntensity: .75, roughness: .3 }), s = new THREE.Shape(); [[.04, .3], [-.17, -.04], [-.03, -.04], [-.07, -.3], [.17, .06], [.03, .06]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const e = mesh(new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }), m, 0, 0, -.04); g.add(e); return g; };

/* ───────── ① 세포 속 마이토콘드리아(잘라서 안을 본 모습) ───────── */
const T1 = GP(); lab.add(T1); { const c = mesh(noisy(new THREE.SphereGeometry(1, 56, 40), .025, 2), fl(0xF2C3A0, { transparent: true, opacity: .34, depthWrite: false })); c.scale.set(3.0, 2.35, .7); c.position.set(0, 2.3, -.7); c.renderOrder = 4; T1.add(c); T1.add(sh(mesh(new THREE.SphereGeometry(.5, 32, 24), fl(0x8C5AA0), 1.75, 3.7, -.7))); }
const MIT = GP(); { const cap = (r, L, d, c, o) => { const s = new THREE.Shape(); s.absarc(L, 0, r, -Math.PI / 2, Math.PI / 2, false); s.absarc(-L, 0, r, Math.PI / 2, Math.PI * 1.5, false); return mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 5, curveSegments: 40 }), fl(c, o)); }, a = cap(1.12, 1.15, .5, 0xD9743A), b = cap(.94, 1.15, .06, 0xF6C99A); a.position.z = -.55; b.position.z = .06; MIT.add(sh(a), sh(b)); for (let i = 0; i < 9; i++) { const x = -1.68 + i * .42, up = i % 2, m = mesh(new THREE.CapsuleGeometry(.075, .98, 8, 18), fl(0xD9743A), x, up ? .36 : -.36, .16); m.scale.z = 1.2; MIT.add(sh(m)); } MIT.position.set(0, 2.2, 0); T1.add(MIT); }
const SRC = ['n', 'o'].map((k) => { const g = GP(); g.add(MOL[k]()); g.scale.setScalar(1.15); g.y = ring(.5); g.add(g.y); T1.add(sh(g)); return g; }), INN = ['n', 'o'].map((k) => { const g = MOL[k](); T1.add(sh(g)); return g; }), PRD = ['c', 'w', 'e'].map((k) => { const g = GP(); g.add(k === 'e' ? ENG() : MOL[k]()); g.scale.setScalar(k === 'e' ? 1.5 : 1.15); T1.add(sh(g)); return g; }), GLW = mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ color: 0xFFB070, transparent: true, opacity: 0, depthWrite: false }), 0, 2.2, .3); GLW.renderOrder = 9; T1.add(GLW);
/* 에너지를 쓰는 사람 */
const T1B = GP(); lab.add(T1B); const SKM = () => fl(0xF0C3A2), PRS = {}; { const p = (k, m) => { PRS[k] = m; T1B.add(sh(m)); return m; }, CL = fl(0x5E9C86), PN = fl(0x4C6076); p('hd', mesh(new THREE.SphereGeometry(.62, 44, 32), SKM(), 0, 4.75, 0)); const hr = mesh(new THREE.SphereGeometry(.67, 44, 24, 0, 6.2832, 0, 1.35), fl(0x4A372C), 0, 4.8, -.06); T1B.add(sh(hr)); [-.2, .2].forEach((x) => T1B.add(mesh(new THREE.SphereGeometry(.055, 14, 10), mat(0x3A2C26), x, 4.75, .6))); const mo = mesh(new THREE.TorusGeometry(.13, .025, 8, 24, Math.PI), mat(0xA04038), 0, 4.55, .57); mo.rotation.z = Math.PI; T1B.add(mo); p('nk', mesh(new THREE.CylinderGeometry(.2, .22, .4, 24), SKM(), 0, 4.05, 0)); const b = mesh(lathe([[0, 1.9], [.62, 1.95], [.66, 2.6], [.78, 3.5], [.55, 3.82], [.2, 3.92], [0, 3.92]], 44), CL); b.scale.z = .6; p('bd', b); p('ar', gut([[-.68, 3.6, 0], [-1.15, 3.15, .05], [-1.5, 2.75, .2], [-1.35, 3.35, .4], [-1.2, 3.75, .45]], (t) => .2 - t * .06, SKM(), 40)); T1B.add(sh(gut([[.68, 3.6, 0], [1.05, 2.9, 0], [1.2, 2.1, .1]], (t) => .2 - t * .06, SKM(), 40))); p('lg', gut([[.32, 2.0, 0], [.36, 1.0, .05], [.36, .05, 0]], (t) => .28 - t * .1, PN, 40)); T1B.add(sh(gut([[-.32, 2.0, 0], [-.36, 1.0, .05], [-.36, .05, 0]], (t) => .28 - t * .1, PN, 40))); [-.36, .36].forEach((x) => { const f = mesh(new THREE.SphereGeometry(.24, 24, 18), fl(0xE8E8E4), x, -.05, .14); f.scale.set(.8, .55, 1.4); T1B.add(sh(f)); }); }
const USE = [['생각하기', 'hd', [0, 4.95], [1.9, 5.05]], ['소리 내기', 'nk', [0, 4.1], [1.9, 4.1]], ['근육 움직이기', 'ar', [-1.35, 3.1], [-2.7, 3.35]], ['체온 유지하기', 'bd', [0, 2.95], [2.05, 2.9]], ['자라기', 'lg', [.36, 1.0], [1.9, 1.0]]], EB = GP(); EB.add(ENG()); EB.scale.setScalar(1.35); EB.y = ring(.44); EB.add(EB.y); T1B.add(sh(EB));

/* ───────── ②·③ 혈액이 도는 길과 기관(위: 허파, 오른쪽: 작은창자, 아래: 세포, 왼쪽: 콩팥, 가운데: 심장) ───────── */
const T2 = GP(); lab.add(T2); const CX_ = [0, 2.35], RX_ = 2.75, RY_ = 1.62, uP = (u) => { const a = Math.PI / 2 - u * Math.PI / 2; return [CX_[0] + Math.cos(a) * RX_, CX_[1] + Math.sin(a) * RY_, .1]; }, OP = [[0, 4.95], [4.15, 2.35], [0, -.35], [-4.15, 2.35], [0, 2.35]], ON = ['허파', '작은창자', '조직 세포', '콩팥', '심장'], SY = ['호흡계', '소화계', '', '배설계', '순환계'];
{ const seg = (a, b, c) => { const g = gut(Array.from({ length: 24 }, (_, i) => uP(a + (b - a) * i / 23)), () => .36, new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: .5, roughness: .3, depthWrite: false, side: THREE.DoubleSide }), 80, 24); g.renderOrder = 5; T2.add(g); }; seg(0, 2, 0xE0605C); seg(2, 4, 0x6F80CE); [.5, 1.5, 2.5, 3.5].forEach((u) => { const p = uP(u), q = uP(u + .02), m = mesh(new THREE.ConeGeometry(.16, .36, 20), mat(0xFFFFFF), ...p); m.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2; m.position.z = 0; T2.add(m); }); }
const ORG = OP.map(([x, y], k) => { const g = GP(); if (k === 0) { [-1, 1].forEach((s) => { const m = mesh(noisy(new THREE.SphereGeometry(1, 40, 30), .045, s + 3), fl(0xE98A8E), s * .5, 0, 0); m.scale.set(.44, .62, .34); m.rotation.z = s * .12; g.add(m); }); g.add(gut([[0, .95, 0], [0, .6, 0], [0, .35, 0]], () => .08, fl(0xF1DCC8), 30)); } else if (k === 1) { const Z = [[-.5, .75, 0]]; for (let r = 0; r < 5; r++) { const yy = .6 - r * .3, s = r % 2 ? -1 : 1; Z.push([-.5 * s, yy, .05], [0, yy + .03, .18], [.5 * s, yy - .02, .05]); } g.add(gut(Z, () => .135, fl(0xEFA594), 240, 18)); } else if (k === 2) { const m = mesh(noisy(new THREE.SphereGeometry(1, 48, 36), .03, 2), fl(0xF2C3A0, { transparent: true, opacity: .55, depthWrite: false })); m.scale.set(2.3, .78, .5); m.renderOrder = 6; g.add(m); const mt = mesh(new THREE.CapsuleGeometry(.26, .55, 12, 28), fl(0xD9743A), .15, .05, 0); mt.rotation.z = 1.4; g.add(mt); g.mt = mt; g.add(mesh(new THREE.SphereGeometry(.24, 24, 18), fl(0x8C5AA0), -.75, .1, -.1)); } else if (k === 3) [-1, 1].forEach((s) => { const m = mesh(beanG(-s), fl(0xA8433C), s * .5, 0, 0); m.scale.setScalar(.7); g.add(m); }); else { const m = mesh(noisy(new THREE.SphereGeometry(1, 44, 32), .04, 2), fl(0xC93A40)); m.scale.set(.62, .74, .48); m.rotation.z = .4; g.add(m, gut([[.05, .5, 0], [.05, .95, 0], [.4, 1.05, 0], [.6, .75, -.1]], () => .13, fl(0xDE5A58), 30), gut([[-.3, .5, .1], [-.3, .85, .1], [-.55, 1.0, 0]], () => .12, fl(0x6F80CE), 24)); } g.position.set(x, y, 0); T2.add(sh(g)); return g; });
const CRT = GP(); { const p = mesh(new THREE.SphereGeometry(1, 36, 26), new THREE.MeshPhysicalMaterial({ color: 0xF6DDA0, transparent: true, opacity: .55, roughness: .2, depthWrite: false })); p.scale.set(.82, .56, .4); p.renderOrder = 7; const r = mesh(RBC, mat(0xD2323A, { roughness: .35 })); r.scale.setScalar(1.7); r.rotation.x = 1.15; r.position.z = -.1; CRT.r = r; CRT.y = ring(.9, .04); CRT.add(p, sh(r), CRT.y); CRT.position.z = .5; T2.add(CRT); }
const LD = KS.map((k, i) => [0, 1].map((j) => { const g = MOL[k](); g.scale.setScalar(.72); g.position.set([-.5, .5, -.42, .42][i] + (j - .5) * .24, (i < 2 ? .2 : -.24) + j * .06, .5); CRT.add(g); return g; })), CD = KS.map((k, i) => [0, 1, 2, 3].map((j) => { const g = MOL[k](); g.scale.setScalar(.66); g.position.set([-1.75, .75, 1.35, -.35][i] + (j % 2) * .32 - (i > 1 ? .05 : 0), -.1 + (j > 1 ? -.3 : .1) - (i === 3 ? .22 : 0), .55); ORG[2].add(g); return g; }));
const FXP = KS.concat(['e', 'w']).flatMap((k) => [0, 1].map(() => { const g = k === 'e' ? ENG() : MOL[k](); g.k = k; g.visible = false; g.scale.setScalar(.95); T2.add(g); return g; })), STP = GP(); { const s = mesh(new THREE.CylinderGeometry(.34, .34, .1, 8), fl(0xC2362E)); s.rotation.x = Math.PI / 2; s.rotation.y = Math.PI / 8; STP.add(s, mesh(new THREE.BoxGeometry(.38, .1, .05), mat(0xFFFFFF), 0, 0, .07)); STP.y = ring(.48, .04); STP.add(STP.y); T2.add(sh(STP)); }
const XMK = GP(); [1, -1].forEach((s) => { const m = mesh(new THREE.CapsuleGeometry(.09, 1.2, 8, 16), fl(0xC2362E)); m.rotation.z = s * .78; XMK.add(m); }); T2.add(sh(XMK));

/* ───────── 상태 ───────── */
const full = (a) => a.every(Boolean), RXN = 2, sub = () => (S.g !== 'g1' ? 0 : S.r < RXN ? 1 : !full(S.e) ? 2 : 3), eqS = () => sub() === 2 && !A.rx, goal = () => S.k.every((v) => v >= 4), roS = () => S.g === 'g2' && goal() && !full(S.ro) && !A.hold, tried = () => S.sp.every((v) => v >= 0);
const Q = () => (A.sm || A.rx ? null : S.g === 'g1' ? (S.pd < 0 ? ['pd', 'pd'] : null) : S.g === 'g2' ? null : tried() ? (S.eq !== 0 ? ['eq_', 'eq'] : S.aq !== 1 ? ['aq', 'aq'] : null) : null), done = { g1: () => full(S.us), g2: () => full(S.ro), g3: () => S.aq === 1 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const KX = () => (tall() ? .86 : 1), srL = (k) => [-4.2 * KX(), k ? 1.35 : 3.2, .4], prL = (k) => [4.2 * KX(), [3.7, 2.45, 1.1][k], .4], srP = (k) => at(...srL(k)), miP = () => at(0, 2.2, .3), ebL = () => [-2.6, 1.2, .5], ebP = () => at(...ebL()), usP = (i) => at(...USE[i][2], .4), crP = (u = S.u) => { const p = uP(u); return at(p[0], p[1], .5); }, orP = (k) => at(...OP[k], .2), stL = () => [-3.9, .2, .6], stP = () => at(...stL()), SK4 = [0, 1, 4, 3];
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, eqG = (i) => { const T = tall(), g = T ? 146 : 214; return { x: row(i, 5, g), y: W.H - (T ? 180 : 134), w: T ? 118 : 168, h: 52 }; }, ecG = (i) => { const T = tall(); return { x: row(i, 3, T ? 200 : 230), y: W.H - (T ? 80 : 44), w: T ? 180 : 200, h: 54 }; }, EC = ['물', '산소', '이산화 탄소'];
const RD = ['산소를 받고<br>이산화 탄소를 내보내요', '영양소를 분해하고<br>흡수해요', '물질을 온몸으로<br>날라요', '요소 같은 노폐물을<br>걸러 내보내요'], RN = ['소화계', '배설계', '호흡계', '순환계'], RA = [2, 0, 3, 1], rsG = (i) => { const T = tall(), g = T ? 186 : 262; return { x: row(i, 4, g), y: W.H - (T ? 160 : 122), w: g - 14, h: 50 }; }, rcG = (i) => ({ ...rsG(i), y: W.H - (tall() ? 70 : 40) });
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4, r = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - r, h: h - t - b - tp }, { snap, pitch: p }), q = Q(), qb = q ? (T ? 340 : 145) : 10, s = sub();
  if (s && s < 3) return F({ x: 0, y: 2.3, z: 0, w: T ? 8.8 : 10.4, h: 5.2 }, s === 2 ? (T ? 260 : 200) : q ? qb : T ? 100 : 30, .06, T ? 60 : 16);
  if (s) return F({ x: 0, y: 2.6, z: 0, w: T ? 6.6 : 8, h: 6.1 }, T ? 100 : 14, .05, T ? 60 : 12);
  F({ x: 0, y: 2.35, z: 0, w: 10.8, h: 7.0 }, roS() ? (T ? 300 : 210) : S.g === 'g3' ? (q ? (T ? 430 : 145) : T ? 280 : 14) : T ? 220 : 14, .05, T ? 60 : 12, T || roS() ? 0 : w * .24);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), crH = () => H(crP, () => crP(S.u + .3), '혈액을 화살표 방향으로 끌어요');
const MISSIONS = [
  { id: 'pred', tab: 'g1', label: '예상', text: '세포가 에너지를 얻으려면 무엇이 있어야 할까요? 예상 카드를 놓아 보세요', ok: () => S.pd >= 0, hint: () => look(miP, '예상이니 틀려도 괜찮아요. 카드를 골라 놓아 봐요') },
  { id: 'nut', tab: 'g1', label: '영양소', text: '세포 속 마이토콘드리아예요. 먼저 영양소만 넣어 보세요', ok: () => !!S.on, hint: () => H(() => srP(0), miP, '마이토콘드리아로 끌어요') },
  { id: 'resp', tab: 'g1', label: '세포호흡', text: '산소도 넣어 보세요. 세포호흡을 2번 일으켜요', ok: () => S.r >= RXN, hint: () => { const k = S.i[0] ? 1 : 0; return H(() => srP(k), miP, k ? '산소를 넣어요' : '영양소를 넣어요'); } },
  { id: 'eqn', tab: 'g1', label: '식완성', text: '세포호흡에서 쓰인 것과 생긴 것을 알맞은 칸에 놓아 보세요', ok: () => full(S.e), hint: () => look(() => eqG([1, 2, 3][Math.max(0, S.e.indexOf(0))]), '화살표 왼쪽은 넣은 것, 오른쪽은 생긴 것이에요') },
  { id: 'use', tab: 'g1', label: '에너지쓰기', text: '세포호흡으로 얻은 에너지예요. 생명활동 다섯 가지에 모두 써 보세요', ok: () => full(S.us), hint: () => H(ebP, () => usP(Math.max(0, S.us.indexOf(0))), '에너지를 몸으로 끌어요') },
  { id: 'del', tab: 'g2', label: '첫배달', text: '나는 혈액이에요. 혈관을 따라 끌어, 세포에 영양소와 산소를 가져다주세요', ok: () => S.k[0] >= 1, hint: crH },
  { id: 'del4', tab: 'g2', label: '세포호흡4', text: '계속 돌며 세포호흡을 4번 일으켜 보세요', ok: () => S.k[0] >= 4, hint: crH },
  { id: 'outU', tab: 'g2', label: '요소', text: '몸에서 생긴 요소 4개를 콩팥으로 날라 내보내세요', ok: () => S.k[2] >= 4, hint: crH },
  { id: 'outC', tab: 'g2', label: '이산화탄소', text: '이산화 탄소 4개를 허파로 날라 내보내세요', ok: () => S.k[1] >= 4, hint: crH },
  { id: 'role', tab: 'g2', label: '기관계', text: '각 일을 맡은 기관계는 무엇일까요? 카드를 알맞은 칸에 놓아 보세요', ok: () => full(S.ro), hint: () => look(() => rsG(Math.max(0, S.ro.indexOf(0))), '혈액이 되어 들렀던 기관에서 무슨 일이 있었는지 떠올려 봐요') },
  { id: 'stop', tab: 'g3', label: '멈춰보기', text: '기관계 하나가 멈추면 어떻게 될까요? 멈춤 표지를 기관 네 곳에 놓아 보세요', ok: tried, hint: () => (A.sm ? look(() => orP(2), '세포에서 어떤 일이 일어나는지 봐요') : H(stP, () => orP(SK4[Math.max(0, S.sp.indexOf(-1))]), '아직 멈춰 보지 않은 기관에 놓아요')) },
  { id: 'exQ', tab: 'g3', label: '배설계멈춤', text: '배설계만 멈추어도 세포호흡이 멈춘 까닭은 무엇일까요?', ok: () => S.eq === 0, hint: () => look(() => orP(2), '콩팥이 하던 일을 떠올려 봐요') },
  { id: 'allQ', tab: 'g3', label: '함께일함', text: '기관계가 하나만 멈추어도 에너지를 얻기 어려운 까닭은 무엇일까요?', ok: () => S.aq === 1, hint: () => look(() => (tall() ? { x: W.W / 2, y: W.H - 400 } : { x: W.W * .855, y: W.H * .3 }), '멈춘 기관계마다 세포호흡이 어떻게 되었는지 표를 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 세포호흡', name: '세포호흡으로 에너지 얻기' }, { id: 'g2', tab: '2 혈액의 배달', name: '혈액이 되어 물질 나르기' }, { id: 'g3', tab: '3 기관계의 협력', name: '기관계가 함께 일하는 까닭 알아보기' }];
const shell = new StageShell({
  unit: '22-2-6-2-03', title: '세포호흡과 에너지', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], delivered: `세포호흡 ${S.k[0]} · 이산화 탄소 ${S.k[1]} · 요소 ${S.k[2]}`, stopped: S.sp.filter((v) => v >= 0).length }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, predict: S.pd, reactions: S.r, used: S.us.filter(Boolean).length, position: Math.round(S.u * 100) / 100, cellResp: S.k[0], co2Out: S.k[1], ureaOut: S.k[2], roles: S.ro.filter(Boolean).length, stopped: S.sp.filter((v) => v >= 0).length, running: !!A.sm });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { if (full(S.i)) S.i = [0, 0]; /* 반응하는 사이에 닫았으면 다시 넣게 */ W.size(); lab.home(); A = fr(); if (S.g === 'g2' && S.u === 0 && !S.b.o) stn(0, S.b, S.c, null, 1); FXP.forEach((m) => { m.visible = false; }); [SRC, PRD, [EB, STP]].flat().forEach((g) => { g.p = null; }); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '<b>세포호흡</b>은 세포에서 산소를 이용해 영양소를 분해하여 <b>에너지</b>를 얻는 과정이에요. 숨쉬기와는 달라요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '소화계와 호흡계가 받아들인 물질을 <b>순환계</b>가 세포로 나르고, 노폐물은 호흡계와 배설계로 내보내요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '소화계·순환계·호흡계·배설계가 <b>함께 일해야</b> 세포가 에너지를 얻어 생명활동을 할 수 있어요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
const wP_ = () => (tall() ? { x: W.W / 2, y: W.top + 96 } : { x: W.W / 2, y: W.top + 96 }), topP = () => ({ x: W.W / 2, y: W.top + 96 });
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a >= 0 && i !== Z.a) { wrong(); hi(wP_(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); }
function putIn(k) { if (S.i[k] || A.rx) return; if (!S.on && k === 1) { wrong(); hi(topP(), '먼저 영양소만 넣어 어떻게 되는지 봐요', 2600); return; } S.i[k] = 1; live = 1; sound.tap(); if (full(S.i)) { A.rx = .001; shell.clearBubbles(); } else { if (!S.on) S.on = 1; hi(topP(), k ? '산소만으로는 에너지가 나오지 않아요. 영양소도 필요해요' : '영양소만으로는 에너지가 나오지 않아요. 산소도 필요해요', 3400); } }
function putE(c, i) { const j = i - 1; if (j < 0 || j > 2 || S.e[j]) return; if (j === 0 ? c !== 1 : c === 1) { wrong(); hi({ x: eqG(i).x, y: eqG(i).y - 60 }, j === 0 ? '영양소와 함께 넣은 것은 무엇이었나요?' : '마이토콘드리아에 넣은 것 말고, 나온 것을 찾아봐요', 3000); return; } S.e[j] = c + 1; if (full(S.e)) sound.chime(); else sound.ding(); shell.clearBubbles(); }
function useE(i) { if (S.us[i]) return; S.us[i] = 1; live = 1; if (full(S.us)) sound.chime(); else sound.ding(); }
const RW = ['혈액이 허파를 지날 때 무엇을 받았나요?', '혈액은 영양소를 어디에서 받았나요?', '혈액을 온몸으로 내보내는 기관이 속한 기관계예요', '요소를 내보낸 기관을 떠올려 봐요'];
function putR(c, i) { if (S.ro[i]) return; if (RA[i] !== c) { wrong(); hi({ x: W.W / 2, y: rsG(0).y - 116 }, RW[i], 3000); return; } S.ro[i] = 1; if (full(S.ro)) sound.chime(); else sound.ding(); shell.clearBubbles(); }
/** 기관 k에 도착: b 혈액, c 세포, br 멈춘 기관계. 한 종류에 2개까지 싣고, 세포에는 노폐물이 4개까지 쌓임 */
function stn(k, b, c, br, quiet) {
  let t = '', r = 0, co = 0, uo = 0; const f = (kk, a, z, dl = 0) => { if (!quiet) A.fx.push({ k: kk, a, z, t: -dl }); }, C = OP[k], P = uP(k);
  if (k === 0 && br !== 0) { co = b.c; b.c = 0; if (co) f('c', P, [C[0], C[1] + .9, .5]); if (b.o < 2) f('o', C, P, .3); t = `산소를 실었어요${co ? `. 이산화 탄소 ${co}개는 날숨으로 나갔어요` : ''}`; b.o = 2; }
  if (k === 1 && br !== 1) { if (b.n < 2) f('n', C, P); b.n = 2; t = '소화되어 흡수된 영양소를 실었어요'; }
  if (k === 2) { const n = Math.min(b.n, 4 - c.n), o = Math.min(b.o, 4 - c.o); b.n -= n; b.o -= o; c.n += n; c.o += o; if (n) f('n', P, C); if (o) f('o', P, C); r = Math.max(0, Math.min(c.n, c.o, 4 - c.c, 4 - c.u)); c.n -= r; c.o -= r; c.c += r; c.u += r; if (r) f('e', [C[0], C[1], .5], [C[0] + 1.6, C[1] + .9, .6], .5); const tc = Math.min(c.c, 2 - b.c), tu = Math.min(c.u, 2 - b.u); c.c -= tc; c.u -= tu; b.c += tc; b.u += tu; if (tc) f('c', C, P, .7); if (tu) f('u', C, P, .7); t = r ? `세포호흡이 ${r}번 일어나 에너지를 얻었어요. 이산화 탄소와 요소를 실었어요` : '세포호흡이 일어나지 않았어요'; }
  if (k === 3 && br !== 3) { uo = b.u; b.u = 0; if (uo) f('u', P, C); t = uo ? `요소 ${uo}개가 오줌으로 나갔어요` : '아직 내보낼 요소가 없어요'; }
  return { t, r, co, uo };
}
function arrive(n) { const k = n % 4, e = stn(k, S.b, S.c, null); S.k[0] += e.r; S.k[1] += e.co; S.k[2] += e.uo; A.hold = 1.1; live = 1.4; if (e.r || e.co || e.uo) sound.chime(); else sound.ding(); hi(topP(), e.t, 3000); push(); }
const YS = ['산소를 받지 못해요', '영양소를 흡수하지 못해요', '혈액이 돌지 못해요'], LAP = 5;
function stopAt(i) { A.sm = { i, u: 0, b: z4(), c: z4(), r: 0, t: 0, n: 0 }; const o = SK4[i]; stn(0, A.sm.b, A.sm.c, o === 0 ? 0 : null, 1); shell.clearBubbles(); sound.tap(); hi(topP(), `${SY[o]}가 멈추었어요. 혈액이 다섯 바퀴 도는 동안 세포를 봐요`, 3000); }
function simT(dt) { const m = A.sm, o = SK4[m.i]; live = Math.max(live, .1); m.t += dt; let end = false; if (o === 4) end = m.t > 4; else { const u0 = m.u; m.u += dt * 2.1; if (Math.floor(m.u) > Math.floor(u0)) { const n = Math.floor(m.u), e = stn(n % 4, m.b, m.c, o); m.r += e.r; if (n >= LAP * 4) { m.u = n; end = true; } } } if (end) { S.sp[m.i] = m.r; A.sm = null; hi(topP(), o === 3 ? `세포호흡이 ${m.r}번 일어난 뒤 멈추었어요. 세포 안을 봐요` : `세포호흡 ${m.r}번. ${YS[m.i]}`, 4200); if (tried()) sound.chime(); else sound.ding(); talk(); push(); } }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  if (A.sm || A.rx) return null; const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < Math.max(28, L * r) ? { n, x: p.x, y: p.y } : null); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); const s = sub();
  if (s === 1) return o([0, 1].map((k) => !S.i[k] && nr('x' + k, srP(k), .55))); if (s === 2) return o(EC.map((_, i) => !S.e.includes(i + 1) && bx('e' + i, ecG(i)))); if (s === 3) return full(S.us) ? null : nr('b0', ebP(), .6);
  if (S.g === 'g2') return roS() ? o(RN.map((_, i) => !S.ro[RA.indexOf(i)] && bx('r' + i, rcG(i)))) : nr('f0', crP(), .95); return nr('s0', stP(), .6);
}
function grab() { live = .3; }
function move(d) {
  live = .3; if (d.n !== 'f0' || A.hold) return; d.u0 ??= S.u; const x0 = S.u, g = Math.floor(x0 + 1e-6) + 1, o = (u) => { const q = crP(u); return Math.hypot(q.x - d.x, q.y - d.y); }; let b = o(x0), u = x0; for (let v = x0; v <= Math.min(g, x0 + .12) + 1e-6; v += .01) { const e = o(v); if (e < b - .3) { b = e; u = v; } } if (g - u < .025) u = g; if (u !== x0) { S.u = u; if (u === g) arrive(g); }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''), nP = (q) => { const e = Math.hypot(d.x - q.x, d.y - q.y); return e; }; live = .5; if (n === 'f0') { if (!A.hold && S.u === (d.u0 ?? S.u)) hi({ x: crP().x, y: crP().y - 76 }, '혈액을 화살표 방향으로 혈관을 따라 끌어요', 2400); talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'x') { const p = miP(); if (!still && Math.abs(d.x - p.x) < lab.u * 2.5 && Math.abs(d.y - p.y) < lab.u * 1.4) putIn(i); else hi({ x: d.x, y: d.y - 60 }, '가운데의 마이토콘드리아로 끌어 봐요', 2000); }
  else if (n[0] === 'e') { const k = [1, 2, 3].find((j) => Math.abs(d.x - eqG(j).x) < eqG(j).w * .6 && Math.abs(d.y - eqG(j).y) < 48); if (k !== undefined) putE(i, k); else hi({ x: W.W / 2, y: eqG(2).y - 60 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'b') { let k = -1, b = Math.max(50, lab.u * .85); USE.forEach((_, j) => { const e = Math.min(nP(usP(j)), nP(at(...USE[j][3], .3))); if (e < b) { b = e; k = j; } }); if (k >= 0 && S.us[k]) hi({ x: d.x, y: d.y - 60 }, '이미 에너지를 쓴 곳이에요. 다른 곳에도 써 봐요', 2000); else if (k >= 0) useE(k); else hi({ x: d.x, y: d.y - 60 }, '이름이 붙은 곳으로 끌어 봐요', 2000); }
  else if (n[0] === 'r') { const k = [0, 1, 2, 3].find((j) => Math.abs(d.x - rsG(j).x) < rsG(j).w * .54 && Math.abs(d.y - rsG(j).y) < 46); if (k !== undefined) putR(i, k); else hi({ x: W.W / 2, y: rsG(0).y - 116 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 's') { let k = -1, b = lab.u * 1.15; SK4.forEach((o, j) => { const e = nP(orP(o)); if (e < b) { b = e; k = j; } }); if (k >= 0) stopAt(k); else hi({ x: d.x, y: d.y - 64 }, nP(orP(2)) < lab.u * 1.6 ? '세포가 아니라 기관계를 하나 골라 멈춰 봐요' : '허파·작은창자·심장·콩팥 가운데 한 곳에 놓아요', 2400); }
  talk(); push();
}
function key() {
  if (A.sm || A.rx) return; const s = sub(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (s === 1) putIn(S.i.indexOf(0)); else if (s === 2) { const j = S.e.indexOf(0); putE(j === 0 ? 1 : S.e.includes(1) ? 2 : 0, j + 1); } else if (s === 3) { const j = S.us.indexOf(0); if (j >= 0) useE(j); }
  else if (S.g === 'g2') { if (roS()) { const i = S.ro.indexOf(0); putR(RA[i], i); } else if (!A.hold) { S.u = Math.floor(S.u + 1e-6) + 1; arrive(S.u); } } else stopAt(tried() ? 0 : S.sp.indexOf(-1));
  live = .5; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
function go3(g, to, dt, k = 9) { if (!g.p) { g.p = 1; g.position.set(...to); } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); if (mv > .02) live = Math.max(live, .1); g.position.set(...g.position.toArray().map((v, j) => damp(v, to[j], k, dt))); return mv; }
function sCell(V_, d, dt, idle) {
  const q = Q(), T = tall(), s = sub(); if (A.rx) { A.rx += dt; live = Math.max(live, .1); if (A.rx > 2.4) { A.rx = 0; S.i = [0, 0]; S.r++; if (S.r >= RXN) sound.chime(); else sound.ding(); push(); } } const x = A.rx;
  SRC.forEach((g, k) => { const h = d && d.n === 'x' + k, c = h && lab.pick(d.x, d.y, 1); g.visible = s === 1 && !S.i[k]; if (!g.visible) { g.p = null; return; } go3(g, h ? [c.x, c.y, 1] : srL(k), dt, h ? 40 : 9); g.y.visible = !q && (idle || !!h); if (!h) nm('s' + k, srP(k), k ? '산소' : '영양소 <small>포도당</small>', lab.u * .55 + 18); });
  INN.forEach((g, k) => { g.visible = !!S.i[k] && x < 1; const f = clamp(x / .9, 0, 1); g.position.set((k ? .85 : -.85) * (1 - f), 2.2, .75); g.rotation.z = f * 4; }); const gl = x ? Math.sin(clamp((x - .7) / 1, 0, 1) * Math.PI) : 0; GLW.material.opacity = gl * .55; GLW.scale.set(.4 + gl * 1.6, .4 + gl * .8, .3);
  PRD.forEach((g, k) => { const on = x > .9 || (S.r > 0 && s < 3); g.visible = on; if (!on) return; const f = x > .9 ? clamp((x - .9) / 1.1, 0, 1) : 1, e = f * f * (3 - 2 * f), p = prL(k); g.position.set(p[0] * e, 2.2 + (p[1] - 2.2) * e, .6); if (f === 1) nm('p' + k, at(...p), ['이산화 탄소', '물', '에너지'][k], lab.u * .4 + 16); });
  if (!(q && T)) { nm('mi', at(0, .95, .2), '마이토콘드리아', 4); nm('ce', at(-1.7, 4.0), '세포'); if (s === 1 && S.pd >= 0) tag('ct', T ? { x: W.W / 2, y: W.H - 70 } : at(0, .25), 'name', `세포호흡 <b>${S.r}</b>번`); }
  const h = d && d.n[0] === 'e' ? +d.n[1] : -1; if (s === 2 && !x) { const g = (i) => eqG(i); [['+', 0], ['→', 1], ['+', 2], ['+', 3]].forEach(([t, i]) => tag('op' + i, { x: (g(i).x + g(i + 1).x) / 2, y: g(i).y - 20 }, 'txt', `<b style="font-size:26px;color:#24332C">${t}</b>`)); V_.back = (c) => { [0, 1, 2, 3, 4].forEach((i) => { if (i === 0 || i === 4) card(W, c, g(i), i ? '에너지' : '영양소', true); else if (S.e[i - 1]) card(W, c, g(i), EC[S.e[i - 1] - 1], true); else slot(c, g(i), h >= 0); }); EC.forEach((t, i) => { if (i !== h && !S.e.includes(i + 1)) card(W, c, ecG(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...ecG(0), x: d.x, y: d.y }, EC[h]); }
}
function sUse(V_, d, dt, idle) {
  const h = d && d.n === 'b0', c = h && lab.pick(d.x, d.y, 1), n = S.us.filter((v) => !v).length; EB.visible = n > 0; if (n) { go3(EB, h ? [c.x, c.y, 1] : ebL(), dt, h ? 40 : 9); EB.y.visible = idle || !!h; if (!h) nm('eb', ebP(), `에너지 <b>${n}</b>`, lab.u * .5 + 18); }
  USE.forEach(([t, k, , l], i) => { PRS[k].material.emissive.set(S.us[i] ? 0xC04A10 : 0); PRS[k].material.emissiveIntensity = .5; nm('u' + i, at(...l, .3), S.us[i] ? `${t} ✓` : t, 0, S.us[i] ? 'pill' : 'name'); });
}
function sMap(V_, d, dt, idle) {
  const T = tall(), m = A.sm, B = m ? m.b : S.g === 'g3' ? (Q()?.[0] === 'eq_' ? { n: 0, o: 2, c: 0, u: 2 } : z4()) : S.b, C = m ? m.c : S.g === 'g3' ? (Q()?.[0] === 'eq_' ? { n: 4, o: 4, c: 0, u: 4 } : z4()) : S.c, u = m ? m.u : S.g === 'g3' ? 0 : S.u, q = Q(), qe = q && q[0] === 'eq_', N = roS(), stp = m ? SK4[m.i] : -1; if (A.hold) { A.hold = Math.max(0, A.hold - dt); live = Math.max(live, .1); if (!A.hold) { talk(); push(); } } if (m) simT(dt);
  const p = uP(u); CRT.position.set(p[0], p[1], .5); CRT.y.visible = S.g === 'g2' && !N && !A.hold && (idle || !!d); CRT.r.material.color.set(B.o ? 0xD2323A : 0x4B5FB8); LD.forEach((L, i) => L.forEach((g, j) => { g.visible = j < B[KS[i]]; })); CD.forEach((L, i) => L.forEach((g, j) => { g.visible = j < C[KS[i]]; }));
  const bt = stp === 4 ? 0 : live > 0 ? Math.max(0, Math.sin(A.t * 7)) * .05 : 0; ORG[4].scale.setScalar(1 + bt); const xk = qe ? 3 : stp; XMK.visible = xk >= 0; if (xk >= 0) XMK.position.set(OP[xk][0], OP[xk][1], .8);
  FXP.forEach((g) => { g.visible = false; }); A.fx = A.fx.filter((f) => { f.t += dt * (m ? 2.2 : 1); live = Math.max(live, .1); if (f.t < 0) return true; if (f.t > 1) return false; const e = f.t * f.t * (3 - 2 * f.t); FXP.filter((g) => g.k === f.k).forEach((g, j) => { g.visible = true; g.position.set(f.a[0] + (f.z[0] - f.a[0]) * e + (j - .5) * .34, f.a[1] + (f.z[1] - f.a[1]) * e, 1); }); return true; });
  STP.visible = S.g === 'g3' && !m && !q; if (STP.visible) { const h = d && d.n === 's0', c = h && lab.pick(d.x, d.y, 1); go3(STP, h ? [c.x, c.y, 1] : stL(), dt, h ? 40 : 9); STP.y.visible = idle || !!h; if (!h) nm('st', stP(), '멈춤 표지', lab.u * .5 + 18); } else STP.p = null;
  if (!(q && T)) OP.forEach((o, k) => { const R = full(S.ro) || S.g === 'g3'; nm('o' + k, k === 0 ? at(1.35, 5.1) : k === 2 ? at(2.75, -.75) : at(o[0], o[1] - (k === 4 ? .78 : .95)), R && SY[k] ? `<b>${SY[k]}</b> <small>${ON[k]}</small>` : ON[k], k === 0 || k === 2 ? 0 : 12); });
  if (S.g === 'g2' && !N && !full(S.ro)) { const L = KS.map((k) => [k, B[k]]).filter((v) => v[1]); nm('me', at(p[0], p[1] + .55, .5), L.length ? L.map(([k, v]) => `${NMK[k]} ${v}`).join(' · ') : '나(혈액)', -16); tag('tb', T ? { x: W.W / 2, y: W.H - 226 } : { x: W.W * .865, y: W.H * .3 }, 'name', tb(`<tr>${td('세포호흡', 'text-align:left')}${td(`<b>${Math.min(S.k[0], 99)}</b> / 4번`)}</tr><tr>${td('내보낸 요소', 'text-align:left')}${td(`<b>${S.k[2]}</b> / 4개`)}</tr><tr>${td('내보낸 이산화 탄소', 'text-align:left')}${td(`<b>${S.k[1]}</b> / 4개`)}</tr>`) + `<small style="margin:4px 0 0;display:block;text-align:left;line-height:1.45">요소는 세포호흡이 아니라 단백질이 분해될 때 생긴<br>암모니아가 <b>간</b>에서 바뀐 것이에요<br>파란 혈액은 산소가 적은 혈액이에요<br>혈액의 길은 간단히 나타냈어요</small>`); }
  if (S.g === 'g3' && T && q) tag('tb', { x: W.W / 2, y: W.H - 420 }, 'name', tb(`<tr style="color:#54655D">${['멈춘 기관계', '없음', ...SK4.map((o) => SY[o])].map((t) => td(t)).join('')}</tr><tr>${['5바퀴 동안 세포호흡', '10번', ...S.sp.map((v) => v + '번')].map((t) => td(t)).join('')}</tr>`, 15)); else if (S.g === 'g3') tag('tb', T ? { x: W.W / 2, y: W.H - (q ? 555 : 250) } : { x: W.W * .855, y: W.H * .26 }, 'name', `<div style="font-size:14px;margin-bottom:4px">혈액이 5바퀴 도는 동안</div>` + tb(`<tr style="color:#54655D">${td('멈춘 기관계', 'text-align:left')}${td('세포호흡')}</tr><tr>${td('없음', 'text-align:left')}${td('10번')}</tr>${SK4.map((o, i) => `<tr${m && m.i === i ? ' style="background:#F6E3DD"' : ''}>${td(SY[o], 'text-align:left')}${td(m && m.i === i ? m.r + '번' : S.sp[i] < 0 ? '?' : S.sp[i] + '번')}</tr>`).join('')}`, 15) + (T ? '' : '<small style="margin:4px 0 0;display:block;line-height:1.45">실제로는 소화계가 멈춰도 저장한<br>영양소가 있어 바로 0번이 되지는 않아요</small>'));
  const h = d && d.n[0] === 'r' ? +d.n[1] : -1; if (N) { RD.forEach((t, i) => tag('rd' + i, { x: rsG(i).x, y: rsG(i).y - 82 }, 'name', `<span style="font-size:${T ? 14 : 15}px;line-height:1.35;display:inline-block">${t}</span>`)); V_.back = (c) => { RD.forEach((_, i) => { if (S.ro[i]) card(W, c, rsG(i), RN[RA[i]], true); else slot(c, rsG(i), h >= 0); }); RN.forEach((t, i) => { if (i !== h && !S.ro[RA.indexOf(i)]) card(W, c, rcG(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...rcG(0), x: d.x, y: d.y }, RN[h]); }
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh), BGC = { g1: new THREE.Color(0xF6EBDD), g2: new THREE.Color(0xE4EDEE), g3: new THREE.Color(0xEDEAF2) }; ROOM.forEach((m) => { m.visible = false; }); let bgk = '', mdk = '';
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  if (bgk !== S.g) { bgk = S.g; lab.scene.background = BGC[S.g]; } const s = sub(), md = S.g + s + roS() + !!Q(); if (md !== mdk) { mdk = md; live = 1; if (s === 3) frame(true); }
  frame(); T1.visible = s === 1 || s === 2; T1B.visible = s === 3; T2.visible = !s; (s === 3 ? sUse : s ? sCell : sMap)(V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, srP, miP, eqG, ecG, ebP, usP, crP, orP, stP, rsG, rcG } };   // 자동 점검용
