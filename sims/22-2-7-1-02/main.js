// 정전기 유도 — ① 매단 금속 구 ② 금속 구 속 원자 모형 ③ 구르는 금속 깡통 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  gu: { t: ['빨대에 가까운 쪽으로', '빨대에서 먼 쪽으로', '움직이지 않아요'], a: -1 },
  fq: { t: ['막대의 전하가 금속 구로 옮겨 와서', '끌어당기는 힘이 밀어 내는 힘보다 커서', '밀어 내는 힘만 작용해서'], a: 1, w: ['금속 구 전체의 (+)전하와 전자 수를 표에서 봐요. 달라졌나요?', '', '화살표를 봐요. 막대 쪽을 향하는 화살표가 있나요?'] },
  nq: { t: ['마찰 전기', '전류', '정전기 유도'], a: 2, w: ['깡통은 문지르지 않았어요', '전하가 전선을 따라 계속 흐른 것이 아니에요', ''] },
};
const fresh = () => ({ g: 'g1', hg: 0, s0: 0, rb: 0, s1: 0, ob: [0, 0], gu: -1, ng: 0, ln: [0, 0], ps: 0, lp: [0, 0], fq: -1, aw: 0, rc: [-1, -1, -1], cp: 0, cn: 0, sg: [0, 0], nq: -1 });
/* hg: 금속 구 매달기, s0: 문지르지 않은 빨대로 해 봄, rb: 문지른 횟수, s1: 문지른 빨대로 해 봄, ob: 관찰 카드, gu: 예상, ng·ps: (−)빨대·(+)유리 막대로 전자를 봄, ln·lp: 먼 쪽·가까운 쪽 전하 카드, aw: 멀리 치움, rc: 12·6·3 cm에서 옮겨 간 전자 수, cp·cn: 유리 막대·빨대로 깡통을 굴림, sg: 깡통의 전하 카드 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, x: 0, v: 0, d: 99, hx: null, k: -1, px: null, ok: 0, rb: 0, X: 12, cx: -4, cv: 0, c0: -4 }); let A = fr();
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

const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), rodM = (gl, L) => { const g = GP(); if (gl) { const c = mesh(new THREE.CapsuleGeometry(.17, L - .34, 14, 36), fl(0x9CCFE0, { transparent: true, opacity: .62, roughness: .08 }), L / 2); c.rotation.z = Math.PI / 2; g.add(c); } else { const s = strawM(0x4FB6DE, L); s.scale.set(1, .72, .72); s.position.x = L / 2; g.add(s); } g.q = Array.from({ length: 6 }, (_, i) => { const m = CH(gl ? 1 : -1, .15); m.position.set(.22 + i * .36, .02, .1); g.add(m); return m; }); g.y = ring(.42, .035); g.y.position.x = L * .62; g.add(g.y); return sh(g); };

/* ───────── ① 실에 매단 금속 구 (1 cm = .275) ───────── */
const T1 = GP(); lab.add(T1); const CM = .275, R1 = .55, HK = [0, 4.75], SY1 = 1.7, SL1 = HK[1] - SY1;
{ const t = rbox(11.5, .4, 4, .12, WOOD); t.position.set(.7, -.45, -.1); T1.add(sh(t)); const b = rbox(1.9, .16, 1.5, .06, fl(0x55636B)); b.position.set(-3.1, -.16, -.6); T1.add(sh(b)); const p = mesh(new THREE.CylinderGeometry(.075, .075, 5.3, 24), steel, -3.1, 2.4, -.6); T1.add(sh(p)); const r = mesh(new THREE.CylinderGeometry(.055, .055, 3.5, 20), steel, -1.45, 4.85, -.6); r.rotation.z = Math.PI / 2; T1.add(sh(r)); const r2 = mesh(new THREE.CylinderGeometry(.05, .05, .7, 16), steel, .2, 4.85, -.3); r2.rotation.x = Math.PI / 2; T1.add(sh(r2)); const c = rbox(.34, .34, .34, .06, fl(0x55636B)); c.position.set(-3.1, 4.85, -.6); T1.add(sh(c)); }
const STG = mesh(new THREE.CylinderGeometry(.018, .018, 1, 8).translate(0, -.5, 0), fl(0xF4F1E8)), FOIL = GP(); T1.add(STG); { const m = mesh(noisy(new THREE.SphereGeometry(R1, 48, 36), .02, 9), new THREE.MeshPhysicalMaterial({ color: 0xC9D0D5, metalness: .75, roughness: .32, flatShading: true })); FOIL.add(m, mesh(new THREE.TorusGeometry(.09, .02, 8, 20), steel, 0, R1 + .06)); FOIL.y = ring(.8); FOIL.add(FOIL.y); T1.add(sh(FOIL)); }
const GHO = mesh(new THREE.TorusGeometry(R1, .014, 8, 60), new THREE.MeshBasicMaterial({ color: 0x8A969C, transparent: true, opacity: .7 }), 0, SY1, -.1); T1.add(GHO);
const ST1 = rodM(0, 3); T1.add(ST1); const FUR = GP(); FUR.add(furM(.95, .4, .5, 0x8C5A34, 0xA9713F, 320)); FUR.y = ring(1, .03); FUR.y.scale.set(1.2, .72, 1); FUR.add(FUR.y); T1.add(sh(FUR));

/* ───────── ② 금속 구 속 (1 cm = .25) ───────── */
const T2 = GP(); lab.add(T2); const C2 = 2.3, R2 = 1.75, D2 = .25, BALL = GP(), G4 = [-.99, -.33, .33, .99]; T2.add(BALL); { const m = mesh(new THREE.SphereGeometry(R2, 64, 48), new THREE.MeshPhysicalMaterial({ color: 0xB9C3CA, transparent: true, opacity: .42, roughness: .15, metalness: .1, depthWrite: false })); BALL.add(m); const r = mesh(new THREE.TorusGeometry(R2, .03, 12, 90), fl(0x8D989F)); BALL.add(r); }
const NUC = G4.flatMap((y) => G4.map((x) => { const m = CH(1, .2); m.position.set(x, y, 0); BALL.add(m); return m; })), ELC = NUC.map(() => { const m = CH(-1, .12); BALL.add(m); return m; }), NR = [-1, 1].map((s) => G4.flatMap((y) => [.33, .99].map((x) => [s * x - .14, y + .21])).sort((p, q) => s * (p[0] - q[0]))), EDG = [-1, 1].map((s) => [-62, -37, -12, 12, 37, 62].map((v) => [s * 1.52 * Math.cos(v * Math.PI / 180), 1.52 * Math.sin(v * Math.PI / 180)]));
const SG2 = GP(); { const m = mesh(new THREE.TorusGeometry(R2, .012, 8, 80), new THREE.MeshBasicMaterial({ color: 0x8A969C, transparent: true, opacity: .6 }), 0, C2, -.2); SG2.add(m); T2.add(SG2); }
const RD2 = [rodM(0, 3), rodM(1, 3)]; RD2.forEach((r) => T2.add(r));

/* ───────── ③ 금속 깡통 (1 cm = .2) ───────── */
const T3 = GP(); lab.add(T3); const K3 = .2, RC = .62, CAN = GP(), CAR = GP(), CSG = [0, 1].map((k) => Array.from({ length: 6 }, (_, i) => { const m = [1, -1].map((s) => { const c = CH(s, .125), a = (i - 2.5) * .36; c.position.set((k ? 1 : -1) * Math.cos(a) * (RC - .13), Math.sin(a) * (RC - .13), 1.0); CAR.add(c); return c; }); return m; }));
{ const t = rbox(12.4, .4, 4.6, .12, WOOD); t.position.set(-.2, -.4, 0); T3.add(sh(t)); const al = new THREE.MeshPhysicalMaterial({ color: 0xD3D9DD, metalness: .7, roughness: .3 }), b = mesh(new THREE.CylinderGeometry(RC, RC, 1.7, 48), al), lb = mesh(new THREE.CylinderGeometry(RC + .006, RC + .006, 1.1, 48, 1, true), fl(0x3E9C86)); [b, lb].forEach((m) => { m.rotation.x = Math.PI / 2; CAN.add(m); }); const e = mesh(new THREE.TorusGeometry(RC - .05, .045, 12, 48), al, 0, 0, .86); CAN.add(e); const tb = mesh(new THREE.TorusGeometry(.14, .035, 10, 26), steel, 0, .2, .88); tb.scale.y = 1.5; CAN.add(tb); [0, 1].forEach((i) => { const w = rbox(.03, .3, .8, .01, fl(0xF4F6F4)); w.position.set(i ? RC : -RC, 0, 0); CAN.add(w); }); CAR.add(CAN); T3.add(sh(CAR)); }
const RD3 = [rodM(1, 3), rodM(0, 3)]; RD3.forEach((r) => T3.add(r)); const H3 = () => (tall() ? [[1.6, .3, 1.9], [1.6, .3, -1.1]] : [[2.5, .3, 1.25], [2.5, .3, -1.3]]);

/* ───────── 상태 ───────── */
const full = (a) => a.every(Boolean), RUB = 3, SGC = ['(+)전하', '(−)전하'], W1 = ['표에서 전자가 많이 모인 쪽을 찾아봐요', '전자가 줄어든 쪽에는 무엇이 더 많이 남았을까요?'];
/** 지금 놓아야 할 카드 판: 칸 이름 N, 카드 C, 답 a */
const PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => (S.g === 'g1' ? (S.s1 && !full(S.ob) && A.k < 0 ? { k: 'ob', N: ['문지르지 않은 빨대', '문지른 빨대'], C: ['변화가 없어요', '끌려와요', '밀려나요'], a: [0, 1], w: ['문지르지 않은 빨대를 가까이 했을 때 금속 구가 움직였나요?', '금속 구가 처음 자리에서 어느 쪽으로 움직였나요? 빨대를 다시 가져가 봐요'] } : null) : S.g === 'g2' ? (S.ng && !full(S.ln) && A.k < 0 ? { k: 'ln', N: ['빨대에서 먼 쪽', '빨대에 가까운 쪽'], C: SGC, a: [1, 0], w: W1 } : S.ps && !full(S.lp) && A.k < 0 ? { k: 'lp', N: ['유리 막대에서 먼 쪽', '유리 막대에 가까운 쪽'], C: SGC, a: [0, 1], w: [W1[1], W1[0]] } : null) : S.cp && S.cn && !full(S.sg) && A.k < 0 ? { k: 'sg', N: ['깡통의 먼 쪽', '깡통의 가까운 쪽'], C: SGC, a: [0, 1], w: ['유리 막대는 (+)전하를 띠어요. 깡통 속 전자는 어느 쪽으로 갔을까요?', '유리 막대는 (+)전하를 띠어요. 깡통 속 전자는 어느 쪽으로 갔을까요?'] } : null);
const HOLD = () => S.g === 'g2' && ((S.ng && !full(S.ln)) || (S.ps && !full(S.lp)) || (full(S.lp) && S.fq !== 1)), rk = () => (S.aw ? (S.rk ? 0 : 1) : full(S.ln) ? 1 : 0), swG = () => ({ x: at(R2 + 9 * D2, 0, .2).x, y: r2P().y + (tall() ? 110 : 130), w: 230, h: 48 });
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (A.k >= 0 ? null : S.g === 'g2' ? (S.gu < 0 ? ['gu', 'gu'] : full(S.lp) && S.fq !== 1 ? ['fq', 'fq'] : null) : S.g === 'g3' ? (full(S.sg) && S.nq !== 2 ? ['nq', 'nq'] : null) : null), done = { g1: () => full(S.ob), g2: () => !!S.aw, g3: () => S.nq === 2 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
/* 자리: ① 금속 구·빨대·털가죽, ② 막대 끝까지의 거리, ③ 막대 */
const foL = () => [-1.7, .57, .9], foP = () => at(...foL()), hkP = () => at(0, SY1, .2), s1L = () => [2.2, .35, .9], s1M = 1.86, s1P = () => { const p = ST1.p ? ST1.position.toArray() : s1L(); return at(p[0] + s1M, p[1], p[2]); }, nr1P = (u = 1) => { const a = s1L(), z = [R1 + 3 * CM + .02, SY1, .1]; return at(a[0] + (z[0] - a[0]) * u + s1M, a[1] + (z[1] - a[1]) * u, .3); }, fuL = () => [4, 3.75, .9], fuP = () => at(...fuL()), rbP = (u = 0) => at(s1L()[0] + 1.5 + u * 1.1, s1L()[1], .9), t2x = (d) => R2 + d * D2, r2P = (d = A.X) => at(t2x(d) + s1M, C2, .2), r3P = (k) => at(H3()[k][0] + s1M, H3()[k][1], H3()[k][2]), t3P = (cm) => at(A.cx + RC + cm * K3 + s1M, RC, .3);
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 260 : 290), y: W.H - (tall() ? 172 : 122), w: 230, h: 52 }), c2G = (i, n = PC()?.C.length || 2) => { const g = tall() ? 236 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - 26, h: 54 }; };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), b0 = q ? (T ? 330 : 145) : PC() ? (T ? 270 : 210) : 0, F = (f, b, p, l = 0) => lab.frame(f, { x: 8 + l, y: t + (T ? 60 : 8), w: w - 16 - l, h: h - t - b - (T ? 60 : 8) }, { snap, pitch: p });
  if (S.g === 'g1') return F({ x: .75, y: 2.3, z: 0, w: T ? 9.8 : 10.6, h: 6 }, b0 || (T ? 60 : 10), .09);
  if (S.g === 'g2') return F({ x: T ? 2.3 : 2.5, y: C2, z: 0, w: T ? 9.2 : 9.4, h: 4.7 }, b0 ? b0 + (T && !(q && q[0] === 'gu') ? 165 : 0) : T ? 330 : 20, .04, T ? 0 : w * .2);
  F({ x: 0, y: .9, z: 0, w: T ? 11.2 : 12, h: 5 }, b0 || (T ? 120 : 30), .3);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), b1 = (k, t) => () => look(() => b2G(S[k][0] ? 1 : 0), t);
const MISSIONS = [
  { id: 'hang', tab: 'g1', label: '매달기', text: '은박지로 만든 금속 구를 끌어 스탠드의 실에 매달아 보세요', ok: () => !!S.hg, hint: () => H(foP, hkP, '실 끝으로 끌어요') },
  { id: 's0', tab: 'g1', label: '빨대', text: '문지르지 않은 빨대를 금속 구에 가까이 가져가 보세요', ok: () => !!S.s0, hint: () => H(s1P, () => nr1P(), '금속 구 옆으로 천천히 끌어요') },
  { id: 'rub', tab: 'g1', label: '문지르기', text: '털가죽을 끌어 빨대를 여러 번 문질러 보세요', ok: () => S.rb >= RUB, hint: () => H(fuP, () => rbP(), '빨대 위에서 좌우로 문질러요') },
  { id: 's1', tab: 'g1', label: '대전빨대', text: '문지른 빨대를 금속 구에 가까이 가져가 보세요', ok: () => !!S.s1, hint: () => H(s1P, () => nr1P(), '금속 구 옆으로 천천히 끌어요') },
  { id: 'obs', tab: 'g1', label: '관찰결과', text: '금속 구는 어떻게 되었나요? 관찰한 결과를 카드로 놓아 보세요', ok: () => full(S.ob), hint: b1('ob', '두 번의 실험을 떠올려 봐요. 빨대를 다시 가져가 봐도 돼요') },
  { id: 'guess', tab: 'g2', label: '예상', text: '(−)전하를 띤 빨대를 가까이 하면 금속 구 속 전자는 어느 쪽으로 움직일까요?', ok: () => S.gu >= 0, hint: () => look(() => at(0, C2, .2), '예상이니 틀려도 괜찮아요. 카드를 골라 놓아 봐요') },
  { id: 'neg', tab: 'g2', label: '(−)빨대', text: '(−)전하를 띤 빨대를 끌어 금속 구에 가까이 가져가 보세요', ok: () => !!S.ng, hint: () => H(() => r2P(), () => r2P(3), '금속 구 쪽으로 끝까지 끌어요') },
  { id: 'labN', tab: 'g2', label: '전하(−)', text: '금속 구의 두 쪽은 각각 어떤 전하를 띨까요? 카드를 놓아 보세요', ok: () => full(S.ln), hint: b1('ln', '전자가 많이 모인 쪽과 줄어든 쪽을 찾아봐요') },
  { id: 'pos', tab: 'g2', label: '(+)유리', text: '이번에는 (+)전하를 띤 유리 막대를 가까이 가져가 보세요', ok: () => !!S.ps, hint: () => H(() => r2P(), () => r2P(3), '금속 구 쪽으로 끝까지 끌어요') },
  { id: 'labP', tab: 'g2', label: '전하(+)', text: '이번에는 금속 구의 두 쪽이 각각 어떤 전하를 띨까요?', ok: () => full(S.lp), hint: b1('lp', '전자가 많이 모인 쪽과 줄어든 쪽을 찾아봐요') },
  { id: 'force', tab: 'g2', label: '까닭', text: '금속 구 전체는 전하를 띠지 않는데 왜 막대 쪽으로 끌려올까요?', ok: () => S.fq === 1, hint: () => look(() => at(R2 * .7, C2 + R2 + .3, .2), '두 화살표의 길이를 견주어 봐요') },
  { id: 'away', tab: 'g2', label: '치우기', text: '유리 막대를 멀리 치우고 전자가 어떻게 되는지 보세요', ok: () => !!S.aw, hint: () => H(() => r2P(), () => r2P(12), '금속 구에서 멀리 끌어요') },
  { id: 'canP', tab: 'g3', label: '깡통(+)', text: '(+)전하를 띤 유리 막대를 금속 깡통에 가까이 하여 굴려 보세요', ok: () => !!S.cp, hint: () => H(() => r3P(0), () => t3P(4), '깡통 옆까지 끌고, 깡통이 오면 천천히 물러나요') },
  { id: 'canN', tab: 'g3', label: '깡통(−)', text: '(−)전하를 띤 빨대로도 금속 깡통을 굴려 보세요', ok: () => !!S.cn, hint: () => H(() => r3P(1), () => t3P(4), '깡통 옆까지 끌고, 깡통이 오면 천천히 물러나요') },
  { id: 'sign', tab: 'g3', label: '깡통전하', text: '유리 막대를 가까이 했을 때 깡통의 두 쪽은 각각 어떤 전하를 띨까요?', ok: () => full(S.sg), hint: b1('sg', '금속 구 속에서 전자가 움직인 모습을 떠올려 봐요') },
  { id: 'name', tab: 'g3', label: '이름', text: '대전체를 가까이 할 때 금속에 전하가 유도되는 현상을 무엇이라고 할까요?', ok: () => S.nq === 2, hint: () => look(() => at(A.cx, RC, .9), '깡통을 문지른 적이 있는지 생각해 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 금속 구', name: '금속 구에 대전체 가까이 하기' }, { id: 'g2', tab: '2 원자 모형', name: '금속 구 속 전자의 이동 알아보기' }, { id: 'g3', tab: '3 금속 깡통', name: '금속 깡통 굴리기' }];
const shell = new StageShell({
  unit: '22-2-7-1-02', title: '정전기 유도', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.gu < 0 ? '' : QZ.gu.t[S.gu], ball: `(−)빨대 ${S.ng ? '✓' : '-'} · (+)유리 막대 ${S.ps ? '✓' : '-'}`, can: `(+) ${S.cp ? '✓' : '-'} · (−) ${S.cn ? '✓' : '-'}` }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, hung: !!S.hg, rubbed: S.rb, predict: S.gu, gap: +Math.min(99, A.d).toFixed(1), moved: mvE(), seenNeg: !!S.ng, seenPos: !!S.ps, away: !!S.aw, records: S.rc.map((v) => (v < 0 ? '' : v)).join('/'), canPos: !!S.cp, canNeg: !!S.cn });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); lab.home(); A = fr(); if (HOLD() || (S.fq === 1 && !S.aw)) A.X = 3; [FOIL, ST1, FUR, ...RD2, ...RD3].forEach((g) => { g.p = null; }); ELC.forEach((e) => { e.p = null; }); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '전하를 띤 빨대를 가까이 하면 문지르지 않은 <b>금속 구</b>도 <b>끌려와요</b>. 금속 구 속을 들여다볼까요?', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '대전체를 가까이 하면 금속 속 <b>전자</b>가 움직여 가까운 쪽은 대전체와 <b>다른</b> 전하, 먼 쪽은 <b>같은</b> 전하를 띠어요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '<b>정전기 유도</b>가 일어나면 대전체가 (+)든 (−)든 가까운 쪽에 <b>다른 종류</b>의 전하가 유도되어 금속이 대전체 쪽으로 <b>끌려와요</b>', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 모형 값: 거리 d(cm)에 따라 옮겨 간 전자 수 n, 끌려온 거리 x(cm) ───────── */
const nOf = (d) => Math.min(6, Math.round(6 * (3 / Math.max(3, d)) ** 2)), xOf = (d) => 2 * (3 / Math.max(3, d)) ** 3, mvE = () => (S.g === 'g2' && S.gu >= 0 ? nOf(A.X) : 0), topP = () => { if (S.g !== 'g2' || tall()) return { x: W.W / 2, y: W.top + 96 }; const p = at(4.6, C2 + .75, .2); return { x: Math.min(p.x, W.W - 250), y: p.y }; };
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a >= 0 && i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); if (q === 'fq') hi(topP(), '끌어당기는 쪽이 막대에 더 가까워서 힘이 더 커요', 4000); }
function put(c, i) { const P = PC(), a = P && S[P.k]; if (!P || a[i]) return; if (P.a[i] !== c) { wrong(); hi({ x: b2G(i).x, y: b2G(i).y - 66 }, P.w[i], 3400); return; } a[i] = 1; shell.clearBubbles(); if (full(a)) { sound.chime(); if (P.k === 'ln') { A.go = 12; hi(topP(), S.gu === 1 ? '예상과 같아요. 전자가 빨대에서 먼 쪽으로 움직였어요' : '예상과 달라요. 전자는 빨대에서 먼 쪽으로 움직였어요', 3400); } } else sound.ding(); }
function rub(dx) { A.rb += Math.abs(dx); live = .4; if (A.rb < 1.6) return; A.rb = 0; if (S.rb < 6) { S.rb++; sound.tap(); if (S.rb === RUB) { sound.ding(); hi(topP(), '빨대가 (−)전하를 띠었어요', 2400); } push(); } }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s) => (Math.abs(x - p.x) < Math.max(34, L * r) && Math.abs(y - p.y) < Math.max(28, L * s) ? { n, x: p.x, y: p.y } : null), P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) { const c = o(P.C.map((_, i) => bx('p' + i, c2G(i)))); if (c || S.g !== 'g1') return c; }
  if (S.g === 'g1') { if (!S.hg) return nr('h0', foP(), .75, .75); return o([S.s0 && !P && nr('f0', fuP(), 1.1, .5), (!S.s0 || S.rb >= RUB) && nr('s0', s1P(), 1.5, .45)]); }
  if (S.g === 'g2') return HOLD() ? null : o([S.aw && bx('x0', swG()), nr('r0', r2P(), 1.5, .5)]); return o([0, 1].map((k) => (k === 0 || S.cp) && nr('k' + k, r3P(k), 1.5, .45)));
}
function grab(d) { live = .3; A.px = null; A.rb = 0; const n = d.n[0]; if (n === 'k') { const back = A.cx > -2.4; if (back) { A.cx = -4; A.cv = 0; } if (back || A.ck !== d.n) A.c0 = A.cx; A.ck = d.n; } if (n === 'r') A.go = null; }
function move(d) {
  live = .3; const n = d.n[0]; if (n === 'f') { const c = lab.pick(d.x, d.y, .9), l = s1L(), on = Math.abs(c.y - l[1]) < .6 && c.x > l[0] - .5 && c.x < l[0] + 3.4; if (on && A.px !== null) rub(c.x - A.px); A.px = on ? c.x : null; A.on = on; }
  else if (n === 's') { const c = lab.pick(d.x, d.y, .1); let x = c.x - s1M, y = clamp(c.y, .1, 4.2); x = clamp(x, .15, 4.2); const m = R1 + 3 * CM, r = Math.hypot(x, y - SY1); if (r < m) { if (!A.nt) { A.nt = 1; hi(topP(), '닿지 않게 여기까지만 가까이 해요', 1800); } const k = m / (r || .01); x *= k; y = SY1 + (y - SY1) * k; } A.k = 0; A.tp = [x, y]; A.d = Math.max(3, (Math.hypot(x, y - SY1) - R1) / CM); const st = S.rb >= RUB ? 's1' : 's0'; if (A.d < 5 && !S[st]) { A.hd = 1; } }
  else if (n === 'r') { A.X = clamp((lab.pick(d.x, d.y, .2).x - s1M - R2) / D2, 3, 12.5); A.d = A.X; }
  else if (n === 'k') { const k = +d.n[1], c = lab.pick(d.x, d.y, .3); A.k = k; A.tp = [clamp(c.x - s1M, -4.6, 4), clamp(c.y, .25, 3)]; }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''); live = .6; A.px = null; A.on = false; const kk = A.k; A.k = -1; A.nt = 0;
  if ('sk'.includes(n[0])) { A.tp = null; A.d = 99; A.hd = 0; if (still) hi({ x: d.x, y: d.y - 60 }, n[0] === 's' ? '금속 구 옆으로 끌어요' : '깡통 옆으로 끌어요', 2000); else if (!cancel && kk >= 0 && n[0] === 'k' && !(i ? S.cn : S.cp)) hi(topP(), '깡통 바로 옆까지 가까이 가져가 봐요', 2600); else if (!cancel && n[0] === 's' && !(S.rb >= RUB ? S.s1 : S.s0)) hi(topP(), '금속 구에 조금 더 가까이 가져가 봐요', 2200); talk(); push(); return; }
  if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'h') { const p = hkP(); if (!still && Math.hypot(d.x - p.x, d.y - p.y) < lab.u * 1.1) { S.hg = 1; A.v = 1.2; sound.ding(); } else hi({ x: d.x, y: d.y - 60 }, '실 끝으로 끌어 봐요', 2000); }
  else if (n[0] === 'f') { if (still) hi({ x: d.x, y: d.y - 60 }, '빨대 위로 끌어 좌우로 문질러요', 2200); }
  else if (n === 'x0') { S.rk = S.rk ? 0 : 1; A.X = 12; sound.ding(); live = 1; }
  else if (n[0] === 'r') { if (still) hi({ x: d.x, y: d.y - 60 }, S.fq === 1 && !S.aw ? '멀리 끌어요' : '금속 구 쪽으로 끌어요', 2000); else if (!(rk() ? S.ps : S.ng) && A.X > 3.6) hi(topP(), '더 가까이 가져가 봐요', 2000); else if (S.fq === 1 && !S.aw) hi(topP(), '더 멀리 치워 봐요', 2000); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); } else if (PC()) { const P = PC(), i = S[P.k].indexOf(0); put(P.a[i], i); }
  else if (S.g === 'g1') { if (!S.hg) { S.hg = 1; A.v = 1.2; sound.ding(); } else if (S.s0 && S.rb < RUB) { A.rb = 1.6; rub(0); } else if (!A.au) A.au = { t: 0, k: 0 }; }
  else if (S.g === 'g2') A.go = S.fq === 1 && !S.aw ? 12 : A.X < 4 ? 12 : 3; else if (!A.au) A.au = { t: 0, k: S.cp ? 1 : 0 };
  live = .5; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
function go3(g, to, dt, k = 9) { if (!g.p) { g.p = 1; g.position.set(...to); } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); if (mv > .02) live = Math.max(live, .1); g.position.set(...g.position.toArray().map((v, j) => damp(v, to[j], k, dt))); return mv; }
const AW = (c, x0, y0, x1, y1, w = 5, col = '#C2321F') => { const g = Math.atan2(y1 - y0, x1 - x0); c.lineCap = 'round'; for (const [s, l] of [['#fff', w + 5], [col, w]]) { c.strokeStyle = s; c.lineWidth = l; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.moveTo(x1 - Math.cos(g - .6) * 13, y1 - Math.sin(g - .6) * 13); c.lineTo(x1, y1); c.lineTo(x1 - Math.cos(g + .6) * 13, y1 - Math.sin(g + .6) * 13); c.stroke(); } };
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function sBall(V_, d, dt, idle) {
  const ch = S.rb >= RUB, h = d && d.n === 'h0' && lab.pick(d.x, d.y, .5), P = PC(), au = A.au; if (au) { au.t += dt; live = Math.max(live, .1); const u = clamp(au.t / 1.1, 0, 1), l = s1L(); A.k = 0; A.tp = [l[0] + (R1 + 3 * CM - l[0]) * u, l[1] + (SY1 - l[1]) * u]; A.d = Math.max(3, (Math.hypot(A.tp[0], A.tp[1] - SY1) - R1) / CM); if (A.d < 5) A.hd = 1; if (au.t > 2.4) { A.au = null; A.k = -1; A.tp = null; A.d = 99; A.hd = 0; talk(); push(); } }
  const near = A.k === 0 && A.tp, tx = near && ch ? xOf(A.d) * CM * (A.tp[0] / Math.hypot(A.tp[0], A.tp[1] - SY1)) : 0; if (S.hg) { A.v += ((tx - A.x) * 70 - A.v * 5) * dt; A.x += A.v * dt; if (Math.abs(A.v) > .01 || Math.abs(tx - A.x) > .004) live = Math.max(live, .1); }
  if (A.hd && near && (!ch || A.x > .1)) { A.ht = (A.ht || 0) + dt; live = Math.max(live, .1); if (A.ht > .5) { A.hd = 0; A.ht = 0; const k = ch ? 's1' : 's0'; if (!S[k]) { S[k] = 1; sound[ch ? 'chime' : 'ding'](); hi(topP(), ch ? '금속 구가 빨대 쪽으로 움직였어요. 처음 자리(회색 원)와 견주어 봐요' : '금속 구가 움직이지 않아요', 3000); push(); } } } else A.ht = 0;
  const th = Math.asin(clamp(A.x / SL1, -.5, .5)), by = HK[1] - Math.cos(th) * SL1; if (S.hg) { FOIL.position.set(A.x, by, 0); FOIL.rotation.z = th; FOIL.p = null; } else { FOIL.rotation.z = 0; go3(FOIL, h ? [h.x, h.y, .5] : foL(), dt, h ? 40 : 8); } FOIL.y.visible = !S.hg && (idle || !!h); STG.position.set(0, HK[1], 0); STG.scale.y = SL1 - R1 - .05; STG.rotation.z = S.hg ? th : 0; GHO.visible = !!S.hg && Math.abs(A.x) > .03;
  ST1.visible = !!S.hg; FUR.visible = !!S.s0 && !(P && tall()); go3(ST1, near ? [A.tp[0], A.tp[1], .1] : s1L(), dt, near ? 40 : 7); ST1.y.visible = !A.au && (!S.s0 || ch) && (idle || !!near); ST1.q.forEach((m, i) => { m.visible = i < S.rb * 2; }); const f = d && d.n === 'f0' && lab.pick(d.x, d.y, 1.1); go3(FUR, f ? (A.on ? [clamp(f.x, s1L()[0] + .5, s1L()[0] + 2.6), s1L()[1] + .16, 1.25] : [f.x, f.y, 1.1]) : fuL(), dt, f ? 40 : 8); FUR.y.visible = !P && (idle || !!f) && !A.on;
  if (!(P && tall())) { nm('fo', S.hg ? at(A.x - .5, by - .75, .3) : at(foL()[0], foL()[1] + .85, .9), '금속 구'); if (S.hg && !near) nm('st', at(s1L()[0] + 1.5, s1L()[1] - .38, .9), ch ? '문지른 빨대' : '빨대'); if (S.s0 && !f) nm('fu', at(fuL()[0] + (tall() ? 0 : 0), fuL()[1] - .75, .9), '털가죽'); if (S.hg) nm('sr', at(-.55, 3.6, 0), '실', -10); nm('sd', at(-3.1, 1.1, -.5), '스탠드'); }
  if (near) { const y = A.tp[1] + .75; tag('gp', at(Math.max(1.4, A.tp[0] + .5), Math.max(y, SY1 + 1.1), .2), 'name', `금속 구의 처음 자리까지 <b>${A.d.toFixed(1)} cm</b>${ch ? `<br>끌려온 거리 <b>${Math.max(0, A.x / CM).toFixed(1)} cm</b>` : ''}`, -20); }
}
/** 전자 자리: 가까운 쪽(오른쪽) 8 ∓ n개, 먼 쪽 8 ± n개 */
function eAt(n, sg) { const fw = sg < 0 ? 0 : 1, L = [], a = NR[fw], b = NR[1 - fw]; a.forEach((p, i) => L.push({ j: fw * 8 + i, p })); b.forEach((p, i) => { const out = i >= 8 - n; L.push({ j: (1 - fw) * 8 + i, p: out ? EDG[fw][i - (8 - n)] : p }); }); return L; }
function sAtom(V_, d, dt) {
  const q = Q(), T = tall(), P = PC(), hd = d && d.n === 'r0', k = rk(), ref = S.gu >= 0; if (A.go) { A.X = damp(A.X, A.go, 4, dt); live = Math.max(live, .1); if (Math.abs(A.X - A.go) < .05) { A.X = A.go; A.go = null; } } if (HOLD() && !A.go) A.X = 3; A.d = A.X;
  const n = ref ? nOf(A.X) : 0, sg = k ? 1 : -1; [12, 6, 3].forEach((c, i) => { if (ref && (Math.abs(A.X - c) < .6 || ((A.X0 ?? A.X) - c) * (A.X - c) < 0) && S.rc[i] < 0) { S.rc[i] = nOf(c); } }); A.X0 = A.X;
  if (ref && !A.go2 && A.X <= 3.05 && !(k ? S.ps : S.ng)) { A.ht = (A.ht || 0) + dt; live = Math.max(live, .1); if (A.ht > .7) { A.ht = 0; if (d) kit.end_(true); A.X = 3; S[k ? 'ps' : 'ng'] = 1; sound.ding(); push(); } } else A.ht = 0;
  if (S.fq === 1 && !S.aw && A.X >= 11 && !A.go) { A.ax = (A.ax || 0) + dt; live = Math.max(live, .1); if (A.ax > .6) { S.aw = 1; sound.chime(); hi(topP(), '막대를 치우자 전자가 다시 고르게 퍼졌어요. 띠던 전하도 사라졌어요', 4200); talk(); push(); } } else A.ax = 0;
  const sx = ref ? xOf(A.X) * .16 : 0; BALL.position.set(damp(BALL.position.x, sx, 9, dt), C2, 0); if (Math.abs(BALL.position.x - sx) > .004) live = Math.max(live, .1); SG2.visible = sx > .06;
  eAt(n, sg).forEach(({ j, p }) => { const e = ELC[j], w = A.t * 2 + j * 1.7, to = [p[0] + Math.cos(w) * .035, p[1] + Math.sin(w * 1.3) * .035]; if (!e.p) { e.p = 1; e.position.set(...to, .1); } if (Math.hypot(e.position.x - to[0], e.position.y - to[1]) > .12) live = Math.max(live, .15); e.position.set(damp(e.position.x, to[0], 6, dt), damp(e.position.y, to[1], 6, dt), .1); });
  RD2.forEach((r, i) => { r.visible = i === k; r.position.set(t2x(A.X), C2, .15); r.y.visible = !q && !HOLD() && !A.go && !shell.locked && (!d || !!hd); }); if (!(q && T)) { nm('rd', at(t2x(A.X) + 1.3, C2 - .62, .2), k ? '(+)전하를 띤 유리 막대' : '(−)전하를 띤 빨대'); if (!q || q[0] !== 'gu') { nm('fa', at(-R2 * .72, C2 - R2 - .32, .2), '먼 쪽'); nm('ne', at(R2 * .72, C2 - R2 - .32, .2), '가까운 쪽'); } else nm('fa', at(0, C2 - R2 - .32, .2), '금속 구'); }
  const kn = k ? full(S.lp) : full(S.ln), fN = 8 - sg * n, nN = 8 + sg * n, sN = (v) => (v === 8 ? '중성' : v > 8 ? '<b style="color:#2465C8">(−)전하</b>' : '<b style="color:#C2321F">(+)전하</b>'), V = [['', '먼 쪽', '가까운 쪽', '전체'], ['(+)전하', 8, 8, 16], ['전자', fN, nN, 16], ...(kn && n ? [['띤 전하', sN(fN), sN(nN), '중성']] : [])], rec = S.rc.some((v) => v >= 0) ? `<div style="font-size:14px;margin:8px 0 2px;color:#54655D">거리와 옮겨 간 전자 수</div>` + tb(`<tr>${['12 cm', '6 cm', '3 cm'].map((t) => td(t)).join('')}</tr><tr>${S.rc.map((v) => td(v < 0 ? '?' : `<b>${v}개</b>`)).join('')}</tr>`, 15) : '';
  if (!(q && q[0] === 'gu' && T)) tag('tb', T ? { x: W.W / 2, y: W.H - (q ? 470 : P ? 410 : 296) } : { x: W.W * .118, y: W.H * .2 }, 'name', `<div style="font-size:15px;margin-bottom:2px">막대까지 <b>${A.X.toFixed(1)} cm</b></div>` + tb(V.map((r) => `<tr>${r.map((t) => td(t, 'padding:4px 6px')).join('')}</tr>`).join(''), 15) + (T && (q || P) ? '' : rec + '<small style="margin:4px 0 0;display:block">알갱이 수와 거리는 모형 값이에요</small>'));
  const ar = q && q[0] === 'fq'; if (ar || (S.fq === 1 && n >= 1)) { const f = n / 6, y = C2 + (T ? .0 : 0), L1 = 1.5 * f * 16 / (A.X + 1) ** 2, L2 = 1.5 * f * 16 / (A.X + 5) ** 2, u = Math.min(1, L1 / 1.5); V_.back = (c) => { const a = at(R2 * .9 + sx, C2 + R2 * .95, .2), b = at(R2 * .9 + sx + L1 + .25, C2 + R2 * .95, .2), e = at(-R2 * .9 + sx, C2 + R2 * .95, .2), g = at(-R2 * .9 + sx - L2 - .25, C2 + R2 * .95, .2); if (u > .05) { AW(c, a.x, a.y, b.x, b.y, 6); AW(c, e.x, e.y, g.x, g.y, 6, '#5A6FB8'); } }; if (n && !(T && q && 0)) { nm('a1', at(R2 * .9 + sx + .8, C2 + R2 * .95, .2), '끌어당기는 힘', -44); nm('a2', at(-R2 * .9 + sx + .05, C2 + R2 * .95, .2), '밀어 내는 힘', -44); } }
  if (S.aw && !q) { const b_ = V_.back; V_.back = (c) => { if (b_) b_(c); btn(c, swG(), k ? '(−)전하를 띤 빨대로 바꾸기' : '(+)유리 막대로 바꾸기', 15); }; }
}
function sCan(V_, d, dt, idle) {
  const q = Q(), P = PC(), T = tall(), au = A.au; if (au) { au.t += dt; live = Math.max(live, .1); if (au.t < .05) { if (A.cx > -2.4) A.cx = -4; A.c0 = A.cx; } A.k = au.k; const u = clamp(au.t / 1, 0, 1), l = H3()[au.k], z = A.cx + RC + 4 * K3; A.tp = [l[0] + (z - l[0]) * u, l[1] + (RC - l[1]) * u]; if (au.t > 3.2) { A.au = null; A.k = -1; A.tp = null; talk(); push(); } }
  let g = 99; if (A.k >= 0 && A.tp) { if (Math.abs(A.tp[1] - RC) < .75) A.tp[1] = RC; const m = A.cx + RC + 1 * K3; if (A.tp[0] < m && A.tp[1] < 2 * RC + .3) A.tp[0] = m; g = Math.max(1, Math.hypot(A.tp[0] - A.cx, A.tp[1] - RC) / K3 - RC / K3); }
  const a = g < 12 ? 30 * (3 / g) ** 3 : 0; if (A.cv > 0 || a > 3) A.cv = Math.max(0, A.cv + (a - 2) * dt); if (A.k >= 0 && g <= 1.05) A.cv = 0; A.cv = Math.min(A.cv, 14); if (A.cv > 0) { const x0 = A.cx; A.cx = Math.min(.9, A.cx + A.cv * K3 * dt); if (A.k >= 0 && A.tp) A.cx = Math.max(x0, Math.min(A.cx, A.tp[1] < 2 * RC + .3 ? A.tp[0] - RC - K3 : 9)); if (A.cx >= .9) A.cv = 0; live = Math.max(live, .2); CAN.rotation.z -= (A.cx - x0) / RC; }
  const roll = (A.cx - A.c0) / K3; if (A.k >= 0 && roll >= .95) { const k = A.k ? 'cn' : 'cp'; if (!S[k]) { S[k] = 1; sound.chime(); hi(topP(), A.k ? '깡통이 빨대 쪽으로도 굴러왔어요' : '깡통이 유리 막대 쪽으로 굴러왔어요', 2600); push(); } }
  CAR.position.set(A.cx, RC, 0); const kn = full(S.sg), n = P || q ? 0 : kn && A.k >= 0 ? nOf(g) : 0, ns = (P && full(S.sg)) || (kn && q) ? 6 : n, sg = A.k === 1 ? -1 : 1; CSG.forEach((L, k) => L.forEach((m, i) => { const v = i < ns, s = k ? -sg : sg; m[0].visible = v && s > 0; m[1].visible = v && s < 0; }));
  const st = P || q ? 0 : -1; RD3.forEach((r, k) => { const on = A.k === k && A.tp, hold = k === st, L = on ? [A.tp[0], A.tp[1], .3] : hold ? [A.cx + RC + 3 * K3, RC, .3] : H3()[k]; r.visible = (k === 0 || !!S.cp) && !(P && k) && !(q && k); go3(r, L, dt, on ? 40 : 6); r.y.visible = !q && !P && !A.au && (idle || !!on); if (!on && r.visible && !(q && T)) nm('r' + k, at(L[0] + 1.6, L[1] - .3, L[2]), k ? '(−)전하를 띤 빨대' : '(+)전하를 띤 유리 막대', 8); });
  if (!(q && T)) nm('cn', at(A.cx, RC * 2 + .55, .2), '금속 깡통'); if (A.k >= 0) tag('gp', { x: W.W / 2, y: W.H - (T ? 90 : 46) }, 'name', `깡통까지 <b>${g > 40 ? '멀어요' : g.toFixed(1) + ' cm'}</b> · 굴러온 거리 <b>${Math.max(0, roll).toFixed(1)} cm</b>`);
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh), BGC = { g1: new THREE.Color(0xE9EEF3), g2: new THREE.Color(0xF1EDE4), g3: new THREE.Color(0xE6F0EC) }; ROOM.forEach((m) => { m.visible = false; }); let bgk = '', mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += live > 0 || d ? dt : 0; live = Math.max(0, live - dt);
  if (bgk !== S.g) { bgk = S.g; lab.scene.background = BGC[S.g]; } const md = S.g + !!Q() + (PC()?.k || '') + HOLD(); if (md !== mdk) { mdk = md; live = 1; }
  frame(); T1.visible = S.g === 'g1'; T2.visible = S.g === 'g2'; T3.visible = S.g === 'g3'; (S.g === 'g1' ? sBall : S.g === 'g2' ? sAtom : sCan)(V_, d, dt, idle);
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, foP, hkP, s1P, nr1P, fuP, rbP, r2P, r3P, t3P, b2G, c2G } };   // 자동 점검용
