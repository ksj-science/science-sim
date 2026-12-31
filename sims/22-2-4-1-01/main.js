// 원자 — ① 연필심에서 원자핵까지 확대하기 ② 원자 만들기 ③ 원소의 종류를 정하는 것 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, rbox, rnd } from '../../lib/lab3d.js';
import { EL, TAB, LG0, LG1, D_ATOM, D_NUC, BOND, times } from './data.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
lab.scene.children.filter((m) => m.isMesh).forEach((m) => { m.visible = false; });   // 실험실 책상·벽 대신 어두운 배경
lab.scene.background = tex(1024, 512, (c, w, h) => { const g = c.createRadialGradient(w / 2, h * .55, 20, w / 2, h * .55, w * .62); g.addColorStop(0, '#2A4478'); g.addColorStop(.5, '#172A52'); g.addColorStop(1, '#0B1530'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
const QZ = {
  guess: { t: ['속까지 꽉 찬 공이에요', '가운데에 작은 알맹이가 있어요', '속이 텅 빈 껍데기예요'], a: -1 },
  size: { t: ['축구공 (22 cm)', '모래알 (1 mm)', '탁구공 (4 cm)'], a: 1, w: ['축구공이 원자핵이라면 원자는 지름이 약 22 km예요. 축구장보다 훨씬 커요', '', '탁구공이 원자핵이라면 원자는 지름이 약 4 km예요. 축구장보다 훨씬 커요'] },
  neut: { t: ['중성자가 전하를 없애서', '양성자와 전자의 수가 같아서', '전자가 전하를 띠지 않아서'], a: 1, w: ['중성자의 전하는 0이었어요. 다른 입자의 전하를 없애지 않아요', '', '전하를 쟀을 때 전자는 −1이었어요'] },
  kind: { t: ['양성자의 수', '중성자의 수', '전자의 수'], a: 0, w: ['', '중성자를 더했을 때 원소 이름이 바뀌었나요?', '전자가 하나 모자라도 원소 이름은 그대로였어요'] },
  mys: { t: ['탄소 (양성자 6개)', '산소 (양성자 8개)', '질소 (양성자 7개)'], a: 2, w: ['전자의 수를 다시 봐요. 이 원자는 전기적으로 중성이에요', '전자의 수를 다시 봐요. 이 원자는 전기적으로 중성이에요', ''] },
};
const KO = { p: '양성자', n: '중성자', e: '전자' }, KS = ['p', 'n', 'e'], MX = { p: 20, n: 24, e: 22 }, CHG = { p: '+1', n: '0', e: '−1' };
const fresh = () => ({ g: 'g1', gu: -1, lg: LG0, at: 0, nz: 0, st: 0, qs: -1, ch: 0, bd: 0, a2: [0, 0, 0], he: 0, mi: 0, qn: -1, a3: [1, 0, 1], nu: 0, pr: 0, qk: -1, rec: [1], mq: 0, qm: -1, bt: 1 });
/* gu: 예상, lg: 확대(화면 높이 10^lg m), at/nz: 원자·원자핵을 봄, st: 축구장 장면, ch: 전하를 잰 입자(1 양성자, 2 중성자, 4 전자), bd: 원자 만들기 장면, a2/a3: 장면 2·3의 [양성자, 중성자, 전자] 수, he: 헬륨 완성, mi: 전자를 빼 봄, nu/pr: 중성자·양성자를 더해 봄, rec: 표에 채운 원자, mq: 숨은 원자, bt: 한 번에 옮기는 수 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, lg: S.lg, N: [], E: [], jt: 0, mt: null, nd: 0, set: 0, dome: S.qs === 1 ? 1 : 0, rv: S.qm === 2 ? 1 : 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .45 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cnt = () => (S.g === 'g3' ? S.a3 : S.a2), CC = { p: '#E2503B', n: '#8794A3', e: '#2F74DB' };

/* ───────── 입자 ───────── */
const NR = .25, ER = .15, BALL = new THREE.SphereGeometry(1, 30, 22);
const face = (bg, s) => tex(512, 256, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 512, 256); c.fillStyle = '#fff'; if (s) for (const x of [128, 384]) { c.fillRect(x - 30, 117, 60, 22); if (s > 0) c.fillRect(x - 11, 98, 22, 60); } });   // 앞(u = 0.25)에 +·− 표시
const PM = { p: new THREE.MeshPhysicalMaterial({ map: face('#E2503B', 1), roughness: .35, clearcoat: .6 }), n: new THREE.MeshPhysicalMaterial({ color: 0xB4BFCC, roughness: .4, clearcoat: .5 }), e: new THREE.MeshStandardMaterial({ map: face('#2F7BEA', -1), roughness: .35, emissive: 0x2F7BEA, emissiveIntensity: .35 }) };
const ball = (k) => { const m = mesh(BALL, PM[k]); m.scale.setScalar(k === 'e' ? ER : NR); m.castShadow = k !== 'e'; return m; };
/** 전자가 있는 구역: 가장자리만 옅게 빛나는 공 */
const cloudM = () => new THREE.ShaderMaterial({ uniforms: { o: { value: 1 }, c: { value: new THREE.Color(.42, .66, 1) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n, v; uniform float o; uniform vec3 c; void main(){ float f = 1. - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(c, (.09 + .62 * f * f * f) * o); }' });
/** 원자핵 입자를 한 덩어리로 모음(서로 겹치지 않게) */
function pack(L, dt, r = NR) { const k = 1 - Math.exp(-dt * 7), D = r * 1.86; for (const q of L) { q.x -= q.x * k; q.y -= q.y * k; q.z -= q.z * k; } for (let s = 0; s < 4; s++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; let x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z); if (d >= D) continue; if (d < 1e-4) { x = .01; y = .013 * (i % 3 - 1) + .004; z = .007; d = Math.hypot(x, y, z); } const o = (D - d) / d * .5; a.x -= x * o; a.y -= y * o; a.z -= z * o; b.x += x * o; b.y += y * o; b.z += z * o; } }

/* ───────── ① 확대 여행 ───────── */
const ZY = 2.5, ZM = new THREE.Group(); ZM.position.y = ZY; lab.add(ZM);
const PEN = new THREE.Group(); { const wood = mat(0xE3B982, { roughness: .8 }), L = (p, m, s = 48) => { const e = mesh(lathe(p, s), m); e.rotation.z = Math.PI / 2; PEN.add(e); return e; };   // 뾰족한 끝이 오른쪽(+x)
  const q = new THREE.Group(); L([[0, -1.7], [.1, -1.68], [.2, -1.5], [.56, .7], [.56, .8]], mat(0x3A4048, { roughness: .38, metalness: .55 })); L([[.54, .66], [.6, .72], [1.72, 4.3], [1.72, 4.4]], wood); L([[1.7, 4.2], [1.85, 4.35], [1.85, 17]], mat(0x2D7D5F, { roughness: .35, flatShading: true }), 6); q.add(...PEN.children.slice()); q.position.z = -.38; PEN.add(q); sh(PEN); PEN.children[0].rotation.z = 0; } ZM.add(PEN);
const gtx = () => { const t = tex(512, 512, (c, w, h) => { const r = rnd(31); c.fillStyle = '#4A525D'; c.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, l = 6 + r() * 46, v = Math.floor(50 + r() * 90); c.fillStyle = `rgba(${v},${v + 8},${v + 20},${.25 + r() * .5})`; for (const [a, b] of [[0, 0], [-w, 0], [0, -h], [-w, -h]]) { c.beginPath(); c.ellipse(x + a, y + b, l, l * (.25 + r() * .1), -.5, 0, 7); c.fill(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.center.set(.5, .5); return t; };
const GQ = [0, 1].map((i) => { const m = mesh(new THREE.PlaneGeometry(36, 24), new THREE.MeshBasicMaterial({ map: gtx(), transparent: true, depthTest: false, depthWrite: false }), 0, 0, .1 + i * .01); m.renderOrder = 20 + i; ZM.add(m); return m; });
const LT = new THREE.Group(), CM = new THREE.MeshStandardMaterial({ color: 0x6E86AC, roughness: .35, transparent: true }), LAT = []; { const a = BOND * 1e10; for (const [z, ox] of [[0, 0], [-3.35, a]]) for (let i = -17; i <= 17; i++) for (let j = -10; j <= 10; j++) { const x = (i + (j & 1) * .5) * a * 1.732, y = j * a * 1.5; for (const d of [0, 1]) if (z || i || j || d) LAT.push([x + (z ? ox * .5 : 0), y + d * a + (z ? ox * .5 : 0), z]); } }
{ const I = new THREE.InstancedMesh(new THREE.SphereGeometry(.735, 20, 14), CM, LAT.length), m = new THREE.Matrix4(); LAT.forEach((p, i) => { m.makeTranslation(...p); I.setMatrixAt(i, m); }); I.frustumCulled = false; LT.add(I); LT.rotation.set(-.42, .34, 0); ZM.add(LT); }   // 길이 1 = 10⁻¹⁰ m
const C1 = mesh(BALL, CM.clone()), C2 = mesh(BALL, cloudM()); C2.renderOrder = 9; ZM.add(C1, C2);
const mkE = (r, R) => { const a = new V3(r() - .5, r() - .5, r() - .5).normalize(), b = new V3(r() - .5, r() - .5, r() - .5).cross(a).normalize(); return { a, b, c: new V3().crossVectors(a, b), h: r() * 6.28, r: R * (.6 + .34 * r()), v: .35 + r() * .3 }; }, eAt = (q, t, o) => o.copy(q.b).multiplyScalar(Math.cos(q.h + t * q.v) * q.r).addScaledVector(q.c, Math.sin(q.h + t * q.v) * q.r);
const ZE = Array.from({ length: 6 }, (_, i) => { const m = ball('e'); m.q = mkE(rnd(40 + i * 7), 1); ZM.add(m); return m; }), NUC = new THREE.Group(); { const L = []; const r = rnd(12); for (let i = 0; i < 12; i++) L.push({ k: i % 2 ? 'n' : 'p', x: r() - .5, y: r() - .5, z: r() - .5 }); for (let i = 0; i < 200; i++) pack(L, .02); L.forEach((q) => { const m = ball(q.k); m.position.set(q.x, q.y, q.z); NUC.add(m); }); NUC.R = Math.max(...L.map((q) => Math.hypot(q.x, q.y, q.z))) + NR; ZM.add(NUC); }

/* ───────── ① 축구장 ───────── */
const STA = new THREE.Group(); lab.add(STA); {
  const gt = tex(1024, 664, (c, w, h) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#3E9A4B' : '#47A855'; c.fillRect(i * w / 12, 0, w / 12 + 1, h); } c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(24, 24, w - 48, h - 48); c.beginPath(); c.moveTo(w / 2, 24); c.lineTo(w / 2, h - 24); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 88, 0, 7); c.stroke(); for (const s of [0, 1]) { c.strokeRect(s ? w - 24 - 156 : 24, h / 2 - 195, 156, 390); c.strokeRect(s ? w - 24 - 54 : 24, h / 2 - 90, 54, 180); } });
  const f = mesh(new THREE.PlaneGeometry(10.5, 6.8), new THREE.MeshStandardMaterial({ map: gt, roughness: .9 })); f.rotation.x = -Math.PI / 2; f.position.y = .02; f.receiveShadow = true; STA.add(f); const g0 = mesh(new THREE.CircleGeometry(1, 64), mat(0x2A4A3A, { roughness: 1 })); g0.rotation.x = -Math.PI / 2; g0.scale.set(7.2, 5.2, 1); STA.add(g0);
  const seat = tex(1024, 128, (c, w, h) => { const r = rnd(6), P = ['#D95B4A', '#F4F1E8', '#3E7FD0', '#EFC65B', '#8892A6', '#5E6A85']; c.fillStyle = '#46536F'; c.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 0; x < w; x += 7) { c.fillStyle = P[Math.floor(r() * 6)]; c.globalAlpha = .55 + r() * .45; c.fillRect(x, y, 4.5, 6); } c.globalAlpha = 1; }); seat.wrapS = THREE.RepeatWrapping; seat.repeat.set(4, 1);
  const st = mesh(lathe([[1.02, .02], [1.02, .16], [1.3, .85]], 80), new THREE.MeshStandardMaterial({ map: seat, roughness: .8, side: THREE.DoubleSide })), wl = mesh(lathe([[1.3, .85], [1.34, .9], [1.36, 0]], 80), mat(0xC9D3E2, { side: THREE.DoubleSide })); for (const m of [st, wl]) { m.scale.set(6.6, 1.25, 4.7); STA.add(m); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { STA.add(mesh(new THREE.CylinderGeometry(.05, .07, 2.6, 10), mat(0xAAB6CC), x * 6.9, 1.3, z * 4)); const l = mesh(new THREE.BoxGeometry(.8, .42, .1), new THREE.MeshBasicMaterial({ color: 0xFFF7DC }), x * 6.9, 2.75, z * 4); l.rotation.y = x * -.5; STA.add(l); } }
const DOME = mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), cloudM()), DOT = mesh(new THREE.CircleGeometry(.18, 32), new THREE.MeshBasicMaterial({ color: 0xE2503B }), 0, .04, 0); DOT.rotation.x = -Math.PI / 2; DOME.renderOrder = 9; STA.add(DOME, DOT);

/* ───────── ②③ 작업대·그릇·전하 측정기 ───────── */
const BE = new THREE.Group(); lab.add(BE); { const t = mesh(new THREE.CylinderGeometry(6.6, 6.8, .3, 96), new THREE.MeshPhysicalMaterial({ color: 0x31466F, roughness: .42, metalness: .25, clearcoat: .3 }), 0, -.15, 0); t.scale.z = .62; t.receiveShadow = true; const e = mesh(new THREE.TorusGeometry(6.62, .03, 8, 120), new THREE.MeshBasicMaterial({ color: 0x86B4FF })); e.rotation.x = Math.PI / 2; e.scale.y = .62; BE.add(t, e); }
const TX = [-2.3, 0, 2.3], TZ = 1.75, TRAY = KS.map((k, i) => { const g = new THREE.Group(), b = mesh(lathe([[0, .02], [.6, .02], [.85, .34], [.9, .34], [.64, -.02], [0, -.02]], 60), mat(0xE8EDF6, { roughness: .35, side: THREE.DoubleSide }), 0, .02), y = mesh(new THREE.TorusGeometry(.875, .045, 12, 64), yel(), 0, .37), w = mesh(new THREE.TorusGeometry(.875, .03, 10, 64), mat(0x9FB0C9), 0, .37); y.rotation.x = w.rotation.x = Math.PI / 2; g.add(b, y, w); g.y = y; g.w = w; const r = rnd(i + 3), R = k === 'e' ? ER : NR, L = []; for (let j = 0; j < (k === 'e' ? 16 : 9); j++) { const m = ball(k), a = j * 2.4, d = Math.sqrt((j + .3) / (k === 'e' ? 16 : 9)) * .6; m.position.set(Math.cos(a) * d, .06 + R + (d < .3 ? R * 1.1 : 0) + r() * .03, Math.sin(a) * d * .9); g.add(m); L.push(m); } sh(b); g.position.set(TX[i], 0, TZ); BE.add(g); return g; });
const CY = 3.0, R0 = 1.72, ATO = new THREE.Group(), CLD = mesh(BALL, cloudM()); ATO.position.y = CY; CLD.scale.setScalar(R0); CLD.renderOrder = 9; ATO.add(CLD); BE.add(ATO); const seatR = mesh(new THREE.TorusGeometry(.9, .035, 10, 72), new THREE.MeshBasicMaterial({ color: 0x86B4FF, transparent: true, opacity: .7 }), 0, .02, 0); seatR.rotation.x = Math.PI / 2; BE.add(seatR);
const PO = { p: Array.from({ length: MX.p }, () => ball('p')), n: Array.from({ length: MX.n }, () => ball('n')), e: Array.from({ length: MX.e }, () => ball('e')) }; KS.forEach((k) => PO[k].forEach((m) => { m.visible = false; ATO.add(m); })); const HELD = KS.map((k) => Array.from({ length: 3 }, () => { const m = ball(k); m.visible = false; lab.add(m); return m; }));
const COV = mesh(new THREE.SphereGeometry(.78, 40, 30), new THREE.MeshPhysicalMaterial({ map: tex(512, 256, (c) => { c.fillStyle = '#5A4B9A'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#fff'; c.font = '700 120px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const x of [128, 384]) c.fillText('?', x, 132); }), roughness: .35, clearcoat: .6, transparent: true })); ATO.add(COV);
const MET = new THREE.Group(), NDL = new THREE.Group(); { const dk = mat(0x46597F, { roughness: .4, metalness: .3 }), bd = rbox(4.3, 2.3, .22, .2, mat(0xE8EDF6, { roughness: .4 })); bd.geometry.computeBoundingBox(); const bb = bd.geometry.boundingBox; if (bb.max.y - bb.min.y < 1) bd.geometry.rotateX(Math.PI / 2); bd.geometry.computeBoundingBox(); const q = bd.geometry.boundingBox.getCenter(new V3()); bd.position.set(-q.x, 3.15 - q.y, -.24 - bd.geometry.boundingBox.max.z);
  const f = mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ toneMapped: false, map: tex(1000, 500, (c) => { c.fillStyle = '#FCFEFE'; c.fillRect(0, 0, 1000, 500); c.lineWidth = 34; const X = 500, Y = 440, R = 330; for (const [a, b, l] of [[1.12, 1.4, CC.e], [1.4, 1.6, '#B9C4D1'], [1.6, 1.88, CC.p]]) { c.strokeStyle = l; c.beginPath(); c.arc(X, Y, R, a * Math.PI, b * Math.PI); c.stroke(); } c.font = '700 74px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, a, l] of [['−1', 1.2, CC.e], ['0', 1.5, '#54655D'], ['+1', 1.8, '#C23B28']]) { c.fillStyle = l; c.fillText(t, X + Math.cos(a * Math.PI) * (R - 78), Y + Math.sin(a * Math.PI) * (R - 78)); } c.fillStyle = '#20312A'; c.font = '700 44px "IBM Plex Sans KR", sans-serif'; c.fillText('전하 측정기', 500, 46); }) }), 0, 3.15, -.21); NDL.add(mesh(new THREE.BoxGeometry(.07, .84, .03), mat(0x20312A), 0, .42), mesh(new THREE.CylinderGeometry(.13, .13, .06, 28).rotateX(Math.PI / 2), mat(0x20312A))); NDL.position.set(0, 3.15 - .76, -.16);
  const pan = mesh(lathe([[0, 0], [.8, 0], [.95, .12], [1, .12], [.84, -.06], [0, -.06]], 60), mat(0xD9E0EC, { metalness: .7, roughness: .25, side: THREE.DoubleSide }), 0, 1.35, .3), po = mesh(new THREE.CylinderGeometry(.14, .2, 1.35, 24), dk, 0, .67, .3), bs = mesh(new THREE.CylinderGeometry(.85, .95, .14, 48), dk, 0, .07, .3); for (const x of [-1.7, 1.7]) MET.add(mesh(new THREE.CylinderGeometry(.09, .09, 2.1, 16), dk, x, 1.05, -.35)); MET.add(bd, f, NDL, pan, po, bs); sh(MET); f.castShadow = false; BE.add(MET); }
const MP = new V3(0, 1.35 + .02, .3), v0 = new V3();

/* ───────── 상태 ───────── */
const auto = () => S.g === 'g3' && S.qk === 0, table = () => TAB.every((z) => S.rec.includes(z));
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (S.gu < 0 ? ['guess', 'gu'] : S.st && S.qs !== 1 ? ['size', 'qs'] : null) : S.g === 'g2' ? (S.mi && S.qn !== 1 ? ['neut', 'qn'] : null) : S.nu && S.pr && S.qk !== 0 ? ['kind', 'qk'] : S.mq && S.qm !== 2 ? ['mys', 'qm'] : null);
const done = { g1: () => S.qs === 1, g2: () => S.qn === 1, g3: () => S.qm === 2 }, zOn = () => S.g === 'g1' && S.gu >= 0 && !S.st, bOn = () => S.g !== 'g1' && !Q() && !(S.g === 'g3' && S.qk === 0 && table() && !done.g3()), canTray = (i) => bOn() && !(i === 1 && auto()) && (S.g === 'g3' || S.bd || !(S.ch & (1 << i)) || S.ch !== 7), free3 = () => S.g === 'g3' && done.g3();
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const zX = () => (tall() ? W.W - 70 : W.W / 2 + Math.min(470, W.W * .36)), zY = () => [W.top + (tall() ? 90 : 34), W.H - (tall() ? 130 : 48)], zP = (lg = S.lg) => { const [a, b] = zY(); return { x: zX(), y: a + (b - a) * (lg - LG0) / (LG1 - LG0) }; };
const trP = (i) => at(TX[i], .32, TZ), ctr = () => (S.g === 'g2' && !S.bd ? at(0, 1.75, .3) : at(0, CY)), Rpx = () => lab.u * R0, swP = () => ({ x: W.W / 2, y: W.H - 34, w: 230, h: 48 }), btP = () => (tall() ? { x: W.W - 96, y: at(0, CY - R0 - .1).y, w: 150, h: 46 } : { x: at(4.4, .9).x, y: at(4.4, .9).y, w: 158, h: 48 });
const slX = () => { const w = Math.min(W.W - 90, 900); return [W.W / 2 - w / 2, W.W / 2 + w / 2]; }, slP = (z = S.a3[0]) => { const [a, b] = slX(); return { x: a + (b - a) * (clamp(z, 1, 20) - 1) / 19, y: W.H - 36 }; };
const elP = (i = 0) => { const m = PO.e[i]; m.getWorldPosition(v0); return at(v0.x, v0.y, v0.z); }, tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4) => lab.frame(f, { x: 8, y: t + tp, w: w - 16, h: h - t - b - tp }, { snap, pitch: p }), qz = Q() ? (T ? 300 : 146) : 0;
  if (S.g === 'g1') return S.st ? F(T ? { x: 0, y: .5, z: 0, w: 14.5, h: 9 } : (S.qs === 1 ? { x: 0, y: 1.6, z: 0, w: 18, h: 9.6 } : { x: 0, y: .9, z: .3, w: 18, h: 7.6 }), qz || 70, .5) : F({ x: 0, y: ZY, z: 0, w: 1, h: 5 }, qz || (T ? 150 : 40), .04);
  if (qz) return F({ x: 0, y: CY + .1, z: 0, w: 4.4, h: 4 }, qz, .13, T ? 236 : 36);
  F(T ? { x: 0, y: 2.35, z: 0, w: 6.9, h: 5.3 } : { x: 0, y: 2.36, z: 0, w: 11, h: 5.05 }, qz || (free3() ? 154 : T ? 62 : 86), .13, T ? (S.g === 'g3' ? 340 : 236) : 36);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), add = (i, t) => H(() => trP(i), ctr, t || `${KO[KS[i]]}를 끌어 원자 속에 넣어요`), out = (k) => H(() => (k === 'e' ? elP() : at(0, CY)), () => ({ x: ctr().x - Rpx() * 1.35, y: ctr().y }), `${KO[k]}를 하나 잡아 원자 밖으로 끌어요`);
/** 목표 개수에 맞추는 힌트 */
const toward = (p, n, e) => { const c = cnt(); return c[0] > p ? out('p') : c[0] < p ? add(0) : n !== null && c[1] < n ? add(1) : n !== null && c[1] > n ? out('n') : c[2] < e ? add(2) : out('e'); };
const zh = (lg, t) => H(() => zP(), () => zP(lg), t);
const MISSIONS = [
  { id: 'guess', tab: 'g1', label: '예상하기', text: '연필심은 아주 작은 원자로 이루어져 있어요. 원자 속은 어떤 모습일까요? 예상한 카드를 놓아 보세요', ok: () => S.gu >= 0, hint: () => look(() => qS(), '셋 가운데 하나를 골라 빈칸으로 끌어요') },
  { id: 'atom', tab: 'g1', label: '원자찾기', text: '노란 손잡이를 끌어 연필심을 확대해서 원자 하나를 찾아보세요', ok: () => !!S.at, hint: () => zh(-9.75, '손잡이를 천천히 아래로 끌어요') },
  { id: 'nuc', tab: 'g1', label: '원자핵찾기', text: '원자 속을 계속 확대해 가운데에 무엇이 있는지 찾아보세요', ok: () => !!S.nz, hint: () => zh(-14, '손잡이를 맨 아래까지 끌어요') },
  { id: 'size', tab: 'g1', label: '크기비교', text: '원자의 지름은 원자핵의 약 10만 배예요. 원자를 축구장(약 100 m)만큼 키우면 원자핵은 무엇만 할까요?', ok: () => S.qs === 1, hint: () => look(() => qS(), '축구장 길이 100 m를 10만으로 나누어 봐요') },
  { id: 'charge', tab: 'g2', label: '전하재기', text: '세 입자를 하나씩 전하 측정기에 올려 전하를 재 보세요', ok: () => S.ch === 7, hint: () => { const i = [0, 1, 2].find((k) => !(S.ch & (1 << k))) ?? 0; return add(i, `${KO[KS[i]]}를 측정기 접시에 올려요`); } },
  { id: 'he', tab: 'g2', label: '헬륨만들기', text: '양성자 2개, 중성자 2개, 전자 2개로 헬륨 원자를 만들어 보세요', ok: () => !!S.he, hint: () => (S.bd ? toward(2, 2, 2) : look(ctr, '측정기의 바늘을 봐요')) },
  { id: 'minus', tab: 'g2', label: '전자빼기', text: '전자 하나를 원자 밖으로 꺼내고 전하의 합이 어떻게 달라지는지 보세요', ok: () => !!S.mi, hint: () => (S.a2[2] > 1 && S.a2[0] === 2 ? out('e') : toward(2, null, 2)) },
  { id: 'neut', tab: 'g2', label: '중성까닭', text: '원자가 전기적으로 중성인 까닭은 무엇일까요? 카드를 놓아 보세요', ok: () => S.qn === 1, hint: () => look(() => pnl(), '+와 −의 짝이 맞는지 봐요') },
  { id: 'neu', tab: 'g3', label: '중성자넣기', text: '수소 원자에 중성자를 하나 더 넣어 보세요. 원소 이름이 바뀌나요?', ok: () => !!S.nu, hint: () => add(1) },
  { id: 'pro', tab: 'g3', label: '양성자넣기', text: '이번에는 양성자를 하나 더 넣어 보세요. 원소 이름이 바뀌나요?', ok: () => !!S.pr, hint: () => add(0) },
  { id: 'kind', tab: 'g3', label: '원소종류', text: '원소의 종류를 정하는 것은 무엇일까요? 카드를 놓아 보세요', ok: () => S.qk === 0, hint: () => look(() => ctr(), '무엇을 넣었을 때 이름이 바뀌었는지 떠올려 봐요') },
  { id: 'table', tab: 'g3', label: '원자표', text: '양성자와 전자를 넣어 표에 있는 원자를 모두 만들어 보세요. 중성이 되면 표가 채워져요', ok: table, hint: () => { const z = TAB.find((q) => !S.rec.includes(q)) || 11; return toward(z, null, z); } },
  { id: 'mys', tab: 'g3', label: '숨은원자', text: '원자핵이 가려진 중성 원자예요. 어떤 원소의 원자일까요? 카드를 놓아 보세요', ok: () => S.qm === 2, hint: () => look(() => pnl(), '전자의 수를 보고 양성자의 수를 생각해 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 원자 속으로', name: '연필심에서 원자핵까지 확대하기' }, { id: 'g2', tab: '2 원자 만들기', name: '입자 세 가지로 원자 만들기' }, { id: 'g3', tab: '3 원소의 종류', name: '원소의 종류를 정하는 것 알아보기' }];
const jong = (t) => (t.charCodeAt(t.length - 1) - 0xAC00) % 28;   // 받침 번호(0 없음, 8 ㄹ)
const nmZ = (z) => (EL[z] ? `${EL[z][1]} ${EL[z][0]}` : ''), sg = (v) => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0');
const shell = new StageShell({
  unit: '22-2-4-1-01', title: '원자', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ guess: S.gu < 0 ? '' : QZ.guess.t[S.gu], zoom: times(S.lg), atomNow: nmZ(cnt()[0]), table: S.rec.map((z) => EL[z][0]).join(' ') }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const c = cnt(); if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, guess: S.gu < 0 ? '' : QZ.guess.t[S.gu], zoomLog: +S.lg.toFixed(2), sawAtom: !!S.at, sawNucleus: !!S.nz, chargeTested: S.ch, protons: c[0], neutrons: c[1], electrons: c[2], element: nmZ(c[0]), netCharge: c[0] - c[2], heliumMade: !!S.he, atomsMade: S.rec.map((z) => EL[z][0]), mysterySolved: S.qm === 2 });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() {
  W.size(); lab.home(); if (S.nz) S.st = 1; if (S.ch === 7) S.bd = 1; if (S.qk === 0 && table() && !S.mq) mystery(); A = fr(); sync(); for (let i = 0; i < 90; i++) pack(A.N, .03); A.E.forEach((q) => { q.m = 1; }); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '원자는 가운데에 아주 작은 <b>원자핵</b>이 있고, 그 둘레에서 <b>전자</b>가 움직여요. 원자 속은 대부분 빈 공간이에요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '원자핵은 <b>양성자(+)</b>와 <b>중성자(전하 없음)</b>로 이루어져요. 원자는 양성자와 <b>전자(−)</b>의 수가 같아 <b>전기적으로 중성</b>이에요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '<b>양성자의 수</b>에 따라 원소의 종류가 달라져요. 아래 노란 손잡이로 원소 20개의 원자를 살펴봐요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); }, upP = () => ({ x: W.W / 2, y: Q() ? qS().y - 76 : ctr().y + Rpx() + 4 });

/* ───────── 사건 ───────── */
/** 화면의 입자를 지금 개수에 맞춤. from = 새 입자가 나타나는 곳(원자 가운데 기준) */
function sync(from) {
  const [p, n, e] = cnt(), J = (i) => (from ? { x: from.x + (i % 3 - 1) * .3, y: from.y + (i % 2) * .25, z: from.z } : { x: Math.sin(i * 2.4) * .8, y: Math.cos(i * 1.7) * .8, z: Math.sin(i * 1.1) * .8 });
  for (const [k, c] of [['p', p], ['n', n]]) { let L = A.N.filter((q) => q.k === k).length; while (L < c) { const j = k === 'n' && from && auto() ? { x: TX[1], y: .5 - CY, z: TZ } : J(L); A.N.push({ k, ...j }); L++; } while (L > c) { let b = -1, bz = -9; A.N.forEach((q, i) => { if (q.k === k && q.z > bz) { bz = q.z; b = i; } }); A.N.splice(b, 1); L--; } }
  while (A.E.length < e) A.E.push({ ...mkE(rnd(100 + A.E.length * 13), R0), m: from ? 0 : 1, f: J(A.E.length) }); A.E.length = Math.min(A.E.length, e); A.set = 2.5; lab.R.shadowMap.needsUpdate = true;
}
function mystery() { S.mq = 1; S.a3 = [7, 7, 7]; }
function quiz(i) {
  const [q, s] = Q(), Z = QZ[q]; if (Z.a < 0) { S[s] = i; sound.ding(); return; } if (i !== Z.a) { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime();
  if (q === 'size') hi({ x: W.W / 2, y: W.top + 90 }, '맞아요! 100 m를 10만으로 나누면 1 mm예요', 3600); if (q === 'neut') { S.a2[2] = S.a2[0]; sync({ x: 2, y: 0, z: 0 }); } if (q === 'kind') { S.a3[1] = EL[S.a3[0]] ? EL[S.a3[0]][2] : 0; sync({ x: 0, y: -1, z: 0 }); frame(true); hi(upP(), '이제 중성자는 원소에 맞게 저절로 들어가요', 3400); record(); }
}
/** 개수가 바뀐 뒤 판정 */
function judge(k, inn) {
  const c = cnt(), [p, n, e] = c; if (S.g === 'g2') { if (p === 2 && n === 2 && e === 2 && !S.he) { S.he = 1; sound.chime(); hi(upP(), '헬륨 원자 완성! 전하의 합이 0이에요', 3000); } else if (S.he && !S.mi && k === 'e' && !inn && p === 2 && e === 1) { S.mi = 1; hi(upP(), '전자가 하나 모자라 전하의 합이 +1이 됐어요', 3000); } return; }
  if (inn && k === 'n' && p && !S.nu) { S.nu = 1; hi(upP(), `중성자를 넣어도 그대로 ${EL[p][1]}${jong(EL[p][1]) ? '이에요' : '예요'}`.replace('붕소예요', '붕소예요'), 3000); } if (inn && k === 'p' && EL[p] && p > 1 && !S.pr) { S.pr = 1; hi(upP(), `이름이 ${EL[p][1]}${jong(EL[p][1]) % 8 ? '으로' : '로'} 바뀌었어요!`, 3000); }
  if (auto()) { const t = EL[p] ? EL[p][2] : 0; if (t !== n) { c[1] = t; } }
  record();
}
/** 중성 원자를 표에 채움. 원소의 종류 카드를 끝낸 뒤부터 */
function record() {
  const [p, , e] = cnt(); if (S.g === 'g3' && S.qk === 0 && p === e && TAB.includes(p) && !S.rec.includes(p) && !done.g3()) { S.rec.push(p); sound.chime(); hi(upP(), `${EL[p][1]} 원자 완성! 표를 채웠어요`, 2400); if (table()) A.jt = A.t + 2.6; }
}

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null);
  if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (S.g === 'g1') return (done.g1() && bx('sw', swP())) || (zOn() && it('z', zP(), 44)) || null;
  if (S.g === 'g3') { if (free3() && y > W.H - 76) { const p = slP(); if (Math.abs(x - p.x) < 40) return { n: 'sl', x: p.x, y: p.y }; } const b = bOn() && auto() && bx('bt', btP()); if (b) return b; }
  if (!bOn()) return null; for (const i of [0, 1, 2]) if (canTray(i)) { const p = trP(i); if (Math.abs(x - p.x) < lab.u * .95 && Math.abs(y - p.y) < lab.u * .5 + 12) return { n: 't' + i, x, y: Math.min(y, p.y) }; }
  if (S.g === 'g2' && !S.bd) return null; let b = null, bd = 26; A.E.forEach((_, i) => { const p = elP(i), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; b = { n: 'e' + i, x: p.x, y: p.y, k: 'e', i }; } }); if (b) return b;
  bd = lab.u * NR + 6; let z = -9; A.N.forEach((q, i) => { if (q.k === 'n' && auto()) return; const p = at(q.x, q.y + CY, q.z), d = Math.hypot(x - p.x, y - p.y); if (d < bd && q.z > z) { z = q.z; b = { n: 'a' + i, x: p.x, y: p.y, k: q.k, i }; } }); return b;
}
function grab(d) { if (d.n[0] === 't') { d.k = KS[+d.n[1]]; d.m = S.g === 'g3' && auto() ? S.bt : 1; } else if (d.k) { d.m = 1; d.out = 1; const c = cnt(), j = KS.indexOf(d.k); c[j]--; if (d.k === 'e') A.E.splice(d.i, 1); else A.N.splice(d.i, 1); A.set = 2.5; } }
function move(d) {
  live = .3; if (d.n === 'z') { const [a, b] = zY(); S.lg = LG0 + (LG1 - LG0) * clamp((d.y - a) / (b - a), 0, 1); }
  if (d.n === 'sl') { const [a, b] = slX(), z = clamp(Math.round((d.x - a) / (b - a) * 19) + 1, 1, 20); if (z !== S.a3[0]) { S.a3 = [z, EL[z][2], z]; sync(); sound.tick?.(z / 20); } }
}
function put(i, m, from) { const c = cnt(), k = KS[i], a = Math.min(m, MX[k] - c[i]); if (a <= 0) { wrong(); hi(upP(), '더 넣을 수 없어요. 여기서는 양성자 20개까지 만들어요', 2600); return; } c[i] += a; sound.ding(); judge(k, true); sync(from); }
function measure(i) { A.mt = { k: KS[i], t: 0 }; const f = S.ch; S.ch |= 1 << i; if (CHG[KS[i]] === '0') sound.tap(); else sound.ding(); if (S.ch === 7 && f !== 7) A.jt = A.t + 2.6; }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12; if (d.k) {
    const i = KS.indexOf(d.k), c = ctr(), w3 = lab.pick(d.x, d.y, 0), fr_ = { x: w3.x, y: w3.y - CY, z: .2 }; if (cancel) { if (d.out) { cnt()[i]++; sync(fr_); } talk(); return; }
    if (S.g === 'g2' && !S.bd) { if (Math.hypot(d.x - c.x, d.y - c.y) < lab.u * 1.5) measure(i); else hi({ x: d.x, y: d.y - 70 }, '측정기의 접시에 올려 봐요', 1800); } else if (Math.hypot(d.x - c.x, d.y - c.y) < Rpx() * 1.12) { if (d.out) { cnt()[i]++; sync(fr_); } else put(i, d.m, fr_); } else if (d.out) { sound.tap(); judge(d.k, false); sync({ x: 0, y: -1, z: 0 }); } else hi({ x: d.x, y: d.y - 70 }, '빛나는 공 안에 넣어요', 1800);
    talk(); push(); return;
  }
  if (cancel) { talk(); return; } if (/^c\d$/.test(n)) { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(+n[1]); }
  else if (n === 'sw') { if (still) { S.st = S.st ? 0 : 1; sound.tap(); shell.clearBubbles(); frame(true); } } else if (n === 'bt') { if (still) { S.bt = S.bt === 1 ? 3 : 1; sound.tap(); } }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { if (zOn()) S.lg = !S.at ? -9.75 : S.lg > -13.9 ? LG1 : LG0; else S.st = 0; }
  else if (S.g === 'g2' && !S.bd) { const i = [0, 1, 2].find((k) => !(S.ch & (1 << k))); if (i !== undefined) measure(i); }
  else if (bOn()) { const c = cnt(), f = { x: 1.6, y: .4, z: .2 }, inc = (i) => put(i, 1, f), dec = (i) => { c[i]--; judge(KS[i], false); sync(f); };
    if (free3()) { const z = c[0] % 20 + 1; S.a3 = [z, EL[z][2], z]; sync(); } else if (S.g === 'g2') { if (S.he && !S.mi) c[2] > 1 ? dec(2) : inc(2); else { const i = [2, 2, 2].findIndex((v, j) => c[j] !== v); if (i < 0) dec(2); else if (c[i] < 2) inc(i); else dec(i); } }
    else if (!S.nu) inc(1); else if (!S.pr) inc(0); else { const z = TAB.find((q) => !S.rec.includes(q)) || 11; if (c[0] < z) inc(0); else if (c[0] > z) dec(0); else if (c[2] < z) inc(2); else dec(2); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
const rr = (c, x, y, w, h, r, f, s, lw = 2) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } }, txt = (c, t, x, y, s, col, a = 'left', w = 600) => { c.font = FN(s, w); c.fillStyle = col; c.textAlign = a; c.textBaseline = 'middle'; c.fillText(t, x, y); };
function btn(c, p, t, s = 17) { rr(c, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2, '#fff', '#1F6F5C', 3); txt(c, t, p.x, p.y + 1, s, '#20312A', 'center', 700); }
const PW = () => (tall() ? { x: 16, y: W.top + 62, w: W.W - 32, h: 128 } : { x: 24, y: W.top + 14, w: Math.min(330, W.W * .25), h: 268 }), pnl = () => { const p = PW(); return { x: p.x + p.w / 2, y: p.y + p.h / 2 }; };
/** 전하 셈판: 양성자와 전자를 짝지어 보여 줌 */
function panel(c) {
  const T = tall(), P = PW(), [p, n, e] = cnt(), hid = S.mq && !done.g3() && S.g === 'g3', N = Math.max(p, e, 1), per = T ? 22 : 11, s = T ? Math.min(25, (P.w - 170) / 22) : (P.w - 36) / 11, r = s * .42, q = p - e; rr(c, P.x, P.y, P.w, P.h, 18, 'rgba(255,255,255,.95)');
  const chip = (x, y, k, on) => { c.beginPath(); c.arc(x, y, r, 0, 7); if (on) { c.fillStyle = CC[k]; c.fill(); c.fillStyle = '#fff'; c.fillRect(x - r * .5, y - r * .13, r, r * .26); if (k === 'p') c.fillRect(x - r * .13, y - r * .5, r * .26, r); } else { c.strokeStyle = '#B9C6C0'; c.setLineDash([3, 3]); c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); } };
  const tx = P.x + 18, cx = (T ? P.x + 150 : tx + s / 2 - 2), y1 = P.y + (T ? 26 : 24);
  if (hid) { txt(c, '양성자(+) ?개', tx, y1, 17, '#B03A28', 'left', 700); } else txt(c, `양성자(+) ${p}개`, tx, y1, 17, '#B03A28', 'left', 700); const py = T ? y1 : y1 + 28, ey0 = T ? P.y + 58 : P.y + 112; txt(c, `전자(−) ${e}개`, tx, ey0, 17, '#2360B8', 'left', 700); const ey = T ? ey0 : ey0 + 28;
  for (let i = 0; i < N; i++) { const X = cx + (i % per) * s, dy = Math.floor(i / per) * s; if (!hid && (i < p || i < e)) chip(X, py + dy, 'p', i < p); if (i < p || i < e) chip(X, ey + dy, 'e', i < e); }
  const by = P.y + P.h - (T ? 26 : 50); c.strokeStyle = '#DDE5E0'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx, by - 19); c.lineTo(P.x + P.w - 18, by - 19); c.stroke(); if (hid) { txt(c, '전하의 합 0', tx, by + 3, 20, '#20312A', 'left', 700); txt(c, '전기적으로 중성', T ? tx + 150 : tx, by + (T ? 3 : 30), 17, '#1F6F5C', 'left', 700); return; }
  txt(c, `전하의 합 ${sg(q)}`, tx, by + 3, 20, '#20312A', 'left', 700); const st = !p ? '원자핵이 없어요' : q === 0 ? '전기적으로 중성' : q > 0 ? `전자가 ${q}개 모자라요` : `전자가 ${-q}개 더 많아요`; txt(c, st, T ? tx + 150 : tx, by + (T ? 3 : 30), 17, p && !q ? '#1F6F5C' : '#A8431F', 'left', 700); if (T) txt(c, `중성자 ${n}개`, P.x + P.w - 18, by + 3, 17, '#54655D', 'right', 700);
}
function tableHtml() {
  const c = (z) => S.rec.includes(z), td = 'padding:3px 9px;border-top:1px solid #D5DFDB', b = (z, i) => (c(z) ? `<b>${z}</b>` : '<span style="color:#A3B0AA">·</span>'); if (tall()) return `<table style="border-collapse:collapse;font-size:15px"><tr><th style="padding:2px 9px">원자</th>${TAB.map((z) => `<th style="padding:2px 9px">${EL[z][1]} ${EL[z][0]}</th>`).join('')}</tr><tr><td style="${td}">양성자 수</td>${TAB.map((z) => `<td style="${td}">${b(z)}</td>`).join('')}</tr><tr><td style="${td}">전자 수</td>${TAB.map((z) => `<td style="${td}">${b(z)}</td>`).join('')}</tr></table>`;
  return `<table style="border-collapse:collapse;font-size:16px"><tr><th style="padding:3px 9px">원자</th><th style="padding:3px 9px">양성자 수</th><th style="padding:3px 9px">전자 수</th></tr>${TAB.map((z) => `<tr><td style="${td};text-align:left">${EL[z][1]} ${EL[z][0]}</td><td style="${td}">${b(z)}</td><td style="${td}">${b(z)}</td></tr>`).join('')}</table>`;
}
function cards(V_, d) { const q = Q(); if (!q) return; const Z = QZ[q[0]]; V_.front = ((f) => (c) => { if (f) f(c); const s = qS(); slot(c, s, d && /^c\d$/.test(d.n) && Math.abs(d.x - s.x) < s.w * .6 && Math.abs(d.y - s.y) < 56); Z.t.forEach((t, i) => card(W, c, kit.held('c' + i) ? { ...qH(i), x: d.x, y: d.y } : qH(i), t)); })(V_.front); }
function sZoom(V_, d, dt) {
  A.lg = damp(A.lg, S.lg, 5, dt); if (Math.abs(A.lg - S.lg) > .002) live = Math.max(live, .1); const lg = A.lg, U = 5 / 10 ** lg, s = 10 ** (LG0 - lg);
  PEN.visible = lg > -4; PEN.scale.setScalar(Math.min(s, 120)); PEN.rotation.z = -.3; const gq = ss(-2.9, -3.6, lg) * (1 - ss(-8.35, -8.8, lg)); GQ.forEach((m, i) => { const f = ((-lg + i * .5) % 1 + 1) % 1, w = Math.sin(Math.PI * f) ** 2; m.visible = gq > .004; m.material.opacity = gq * (i ? w : 1); m.material.map.repeat.set(9 * 10 ** -f, 6 * 10 ** -f); });
  const k = U * 1e-10, on = lg < -8.2 && lg > -10.6; LT.visible = on; LT.scale.setScalar(k); CM.opacity = 1 - ss(-9.55, -9.95, lg); const Ra = U * D_ATOM / 2; C1.visible = on; C1.scale.setScalar(Math.min(Ra, 40)); C1.material.opacity = 1 - ss(-9.5, -9.72, lg); C1.material.depthWrite = C1.material.opacity > .5; C2.visible = lg < -9.4 && lg > -10.9; C2.scale.setScalar(Math.min(Ra, 60)); C2.material.uniforms.o.value = ss(-9.45, -9.7, lg) * (1 - ss(-10.1, -10.8, lg));
  ZE.forEach((m) => { m.visible = lg < -9.55 && lg > -10.7; eAt(m.q, A.t, m.position).multiplyScalar(Ra); m.scale.setScalar(.13); m.rotation.y = lab.yaw; }); const Rn = U * D_NUC / 2; NUC.visible = Rn > .02; NUC.scale.setScalar(Rn / NUC.R); NUC.rotation.y = A.t * .25; NUC.children.forEach((m) => { m.rotation.y = lab.yaw - NUC.rotation.y; }); if (NUC.visible) live = Math.max(live, .1); if (lg < -9.5 && lg > -10.7) live = Math.max(live, .1);
  if (!Q()) { const t = lg > -3.4 ? '연필심' : lg > -8.55 ? '연필심 속(흑연)' : lg > -9.5 ? '탄소 원자들이 늘어서 있어요' : lg > -10.25 ? '탄소 원자 하나' : lg > -13.1 ? '원자 속은 거의 비어 있어요' : '탄소 원자의 원자핵'; tag('zt', { x: tall() ? W.W / 2 - 30 : W.W / 2, y: W.top + (tall() ? 58 : 8) }, 'pill', t); if (lg < -9.72 && lg > -10.1) { const p = at(ZE[0].position.x, ZE[0].position.y + ZY, ZE[0].position.z); tag('ze', p, 'name', '전자', 12); } if (lg < -13.6) { tag('zp', at(-1.9, ZY - 1.9), 'name', '<span style="color:#C23B28">양성자(+)</span> 6개'); tag('zn', at(1.9, ZY - 1.9), 'name', '중성자 6개'); } else if (lg < -10.25) tag('zc', at(0, ZY), 'name', Rn > .03 ? '원자핵이 보이기 시작해요' : '이 가운데에 원자핵이 있어요', 26 + Rn * lab.u); }
  if (zOn()) { if (!S.at && lg < -9.55) { S.at = 1; sound.chime(); push(); } if (!S.nz && lg < -13.75) { S.nz = 1; A.jt = A.t + 4.5; sound.chime(); hi({ x: W.W / 2, y: at(0, ZY + 1.7).y }, (S.gu === 1 ? '예상대로예요! ' : '예상과 달라요! ') + '가운데에 아주 작은 원자핵이 있어요', 4200); push(); } }
  V_.back = (c) => {
    if (lg < -10.25 && lg > -13.6) { const p = at(0, ZY); for (let i = 0; i < 3; i++) { const f = ((-lg * 1.5 + i / 3) % 1 + 1) % 1, a = Math.sin(f * Math.PI) * .4 * ss(-10.25, -10.6, lg) * (1 - ss(-13.1, -13.6, lg)); c.strokeStyle = `rgba(150,190,255,${a})`; c.lineWidth = 2.5; c.beginPath(); c.arc(p.x, p.y, 12 * 40 ** f, 0, 7); c.stroke(); } if (Rn < .03) { c.strokeStyle = '#FFB3A4'; c.lineWidth = 2.5; c.setLineDash([5, 5]); c.beginPath(); c.arc(p.x, p.y, 15, 0, 7); c.stroke(); c.setLineDash([]); } }
    if (Q()) return; const [a, b] = zY(), X = zX(), k_ = zP(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 10; c.beginPath(); c.moveTo(X, a); c.lineTo(X, b); c.stroke(); c.strokeStyle = '#8FB8FF'; c.beginPath(); c.moveTo(X, a); c.lineTo(X, k_.y); c.stroke(); for (const [e, t] of [[0, '1배'], [4, '1만 배'], [8, '1억 배'], [12, '1조 배']]) { const y = zP(LG0 - e).y; c.fillStyle = '#fff'; c.fillRect(X - 12, y - 1.5, 24, 3); if (Math.abs(y - k_.y) > 30) txt(c, t, X - 24, y, 17, '#E6EEFF', 'right'); }
    if (zOn()) { c.beginPath(); c.arc(k_.x, k_.y, 25, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#F2B138'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#20312A'; c.lineWidth = 3; c.beginPath(); for (const q of [-1, 1]) { c.moveTo(k_.x - 7, k_.y + q * 5); c.lineTo(k_.x, k_.y + q * 12); c.lineTo(k_.x + 7, k_.y + q * 5); } c.stroke(); } if (done.g1()) btn(c, swP(), '축구장 다시 보기');
  }; if (!Q()) tag('zx', { x: zX() - (tall() ? 90 : 96), y: zP().y }, 'name', times(lg), -17);
}
function sField(V_, dt) {
  A.dome = damp(A.dome, S.qs === 1 ? 1 : 0, 2.2, dt); if (S.qs === 1 && A.dome < .99) live = Math.max(live, .1); DOME.visible = A.dome > .01; DOME.scale.setScalar(5 * Math.max(.01, A.dome)); DOT.visible = S.qs === 1;
  if (S.qs === 1) { tag('f1', at(0, 0, 0), 'name', '원자핵: 모래알 크기(1 mm) <small>점은 크게 나타냄</small>', 22); tag('f2', at(0, 5 * A.dome * .86, 0), 'pill', '원자: 지름 약 100 m', -20); } else tag('f3', at(0, .1, 2.6), 'name', '축구장 길이 약 100 m'); V_.back = (c) => { if (S.qs !== 1) { const a = at(-5.25, .05, 3.5), b = at(5.25, .05, 3.5); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); for (const p of [a, b]) { c.moveTo(p.x, p.y - 9); c.lineTo(p.x, p.y + 9); } c.stroke(); } else btn(c, swP(), '확대 여행 다시 보기'); };
}
function sBench(V_, d, dt, idle) {
  const me = S.g === 'g2' && !S.bd, g3 = S.g === 'g3', [p, n, e] = cnt(), hid = g3 && S.mq && !done.g3(); MET.visible = me; ATO.visible = !me; BE.children.forEach((m) => { if (m !== ATO && m !== MET) m.visible = !Q() && !(m === seatR && me); });
  TRAY.forEach((g, i) => { const y = canTray(i) && idle; g.y.visible = y || !!(d && d.n === 't' + i); g.w.visible = !g.y.visible; if (!Q()) tag('t' + i, at(TX[i], 0, TZ + .9), 'name', i === 1 ? (auto() ? '중성자<small>저절로</small>' : '중성자') : i ? '<span style="color:#2360B8">전자(−)</span>' : '<span style="color:#C23B28">양성자(+)</span>', -4); });
  HELD.forEach((L, i) => L.forEach((m, j) => { m.visible = !!(d && d.k === KS[i] && j < d.m); if (m.visible) { const q = lab.pick(d.x, d.y, .9), r = i === 2 ? ER : NR; m.position.set(q.x + (d.m > 1 ? (j - 1) * r * 1.9 : 0), q.y + (d.m > 1 && j === 1 ? r * 1.3 : 0), .9); m.rotation.y = lab.yaw; } }));
  if (me) {
    const m = A.mt, i = m ? KS.indexOf(m.k) : -1; if (m) m.t += dt; const g = !m || m.t > 3.2 ? 0 : m.k === 'p' ? -.94 : m.k === 'e' ? .94 : 0; A.nd = damp(A.nd, g, 5, dt); if (Math.abs(A.nd - g) > .004 || m) live = Math.max(live, .1); NDL.rotation.z = A.nd + (m && m.k !== 'n' && m.t < 1.6 ? Math.sin(m.t * 16) * .07 * Math.exp(-m.t * 2) : 0);
    KS.forEach((k) => PO[k].forEach((q) => { q.visible = false; })); if (m && m.t < 3.2) { const q = HELD[i][2]; if (!q.visible) { q.visible = true; q.position.set(MP.x, MP.y + (i === 2 ? ER : NR) + .02, MP.z); } if (!Q()) tag('mt', at(0, 4.35, 0), 'pill', `${KO[m.k]}의 전하 ${CHG[m.k]}`, -40); } else if (m) A.mt = null;
    V_.back = (c) => { const w = tall() ? 470 : 250, x = tall() ? W.W / 2 - w / 2 : 24, y = W.top + (tall() ? 62 : 14); rr(c, x, y, w, tall() ? 84 : 158, 18, 'rgba(255,255,255,.95)'); txt(c, '입자의 전하', x + 18, y + 25, 18, '#20312A', 'left', 700); KS.forEach((k, j) => { const X = tall() ? x + 18 + j * 150 : x + 18, Y = tall() ? y + 58 : y + 60 + j * 34, on = S.ch & (1 << j); c.beginPath(); c.arc(X + 9, Y, 9, 0, 7); c.fillStyle = CC[k]; c.fill(); txt(c, `${KO[k]}  ${on ? CHG[k] : '?'}`, X + 27, Y + 1, 18, on ? '#20312A' : '#7D8B84', 'left', on ? 700 : 600); }); };
    return;
  }
  if (A.set > 0) { A.set -= dt; for (let t = dt; t > 0; t -= .03) pack(A.N, Math.min(.03, t)); } const c = { p: 0, n: 0 }; for (const k of KS) PO[k].forEach((m, i) => { m.visible = k === 'e' ? i < A.E.length : false; }); A.N.forEach((q) => { const m = PO[q.k][c[q.k]++]; m.visible = true; m.position.set(q.x, q.y, q.z); m.rotation.y = lab.yaw; });
  A.E.forEach((q, i) => { const m = PO.e[i]; q.m = Math.min(1, q.m + dt * 1.6); eAt(q, A.t, m.position); if (q.m < 1) m.position.lerp(v0.set(q.f.x, q.f.y, q.f.z), 1 - ss(0, 1, q.m)); m.rotation.y = lab.yaw; });
  A.rv = damp(A.rv, hid ? 0 : 1, 4, dt); COV.visible = g3 && !!S.mq && A.rv < .98; COV.material.opacity = 1 - A.rv; COV.rotation.y = lab.yaw; if (COV.visible) live = Math.max(live, .1); CLD.material.uniforms.o.value = d && d.k ? 1.5 : 1;
  const T = tall(), q = p - e; tag('nm', at(0, CY + R0), 'pill', hid ? '어떤 원자일까요?' : !p ? '양성자를 넣어 봐요' : `${EL[p][1]} ${EL[p][0]}${q || (g3 ? 0 : 0) ? '' : ' 원자'}`, T ? -34 : -30);
  if (g3 && !Q() && S.qk === 0) kit.label('tb', T ? W.W / 2 : W.W - 24 - 140, T ? W.top + 200 : W.top + 14, 'name', tableHtml()); if (!Q()) tag('md', { x: PW().x + PW().w / 2, y: PW().y + PW().h + (tall() && S.g === 'g3' && S.qk === 0 ? 104 : 10) }, 'name', '<small style="margin:0">원자핵과 전자를 실제보다 크게 나타낸 모형</small>');
  V_.back = (c) => { panel(c); if (!T && !hid) { const P = PW(); txt(c, `중성자 ${n}개 (전하 0)`, P.x + P.w - 18, P.y + 24, 15, '#54655D', 'right'); } };
  V_.front = (c) => { if (g3 && auto() && bOn()) btn(c, btP(), `한 번에 ${S.bt}개`); if (free3()) { const [a, b] = slX(), y = W.H - 36; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 8; c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); for (let z = 1; z <= 20; z++) { const x = slP(z).x; txt(c, EL[z][0], x, y - 27, 16, z === p ? '#FFD678' : '#E6EEFF', 'center', 700); c.beginPath(); c.arc(x, y, 3, 0, 7); c.fillStyle = '#fff'; c.fill(); } const k = slP(); c.beginPath(); c.arc(k.x, k.y, 17, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#F2B138'; c.lineWidth = 6; c.stroke(); } };
}
let fc = 0;
W.onTick = (dt) => {
  dt *= TS; const V_ = {}, g1 = S.g === 'g1'; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  if (A.jt && A.t > A.jt && !d && !window.__stage?.hush) { A.jt = 0; if (g1) S.st = 1; else if (S.g === 'g2') { S.bd = 1; A.mt = null; } else { mystery(); A.N = []; A.E = []; A.rv = 0; sync(); } shell.clearBubbles(); sound.ding(); talk(); push(); frame(true); }
  frame(); ZM.visible = g1 && !S.st; STA.visible = g1 && !!S.st; BE.visible = !g1; if (g1) { HELD.flat().forEach((m) => { m.visible = false; }); if (S.st) sField(V_, dt); else sZoom(V_, d, dt); } else sBench(V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; fc = (fc + 1) % 6; lab.render(dt, !!d || live > 0 || A.set > 0 || (!g1 && fc % (W.low ? 3 : 2) === 0));   // 가만히 있을 때는 덜 자주 그림
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, zP, trP, ctr, elP, swP, btP, slP, off: () => ({ x: ctr().x - Rpx() * 1.4, y: ctr().y }), nuc: (i = 0) => { const q = A.N[i]; return at(q.x, q.y + CY, q.z); } } };
