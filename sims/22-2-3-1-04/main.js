// 평면거울이 만드는 상 — ① 상의 자리와 크기 ② 상이 보이는 까닭 ③ 거울 속 글자 (A안, 3D 실험대 + 실제로 비치는 거울)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rbox } from '../../lib/lab3d.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const UC = 4, cm = (z) => Math.abs(z) * UC, CM = (z) => `${(Math.round(cm(z) * 2) / 2).toFixed(1).replace('.0', '')} cm`;   // 길이 1 = 4 cm
const QZ = {
  rule: { t: ['거울 면에, 말과 같은 크기로', '거울 뒤 5 cm에, 말과 같은 크기로', '거울 뒤 5 cm에, 말보다 작게'], a: 1, w: ['파란 말을 어디에 놓았을 때 상과 겹쳤나요?', '', '세 말 가운데 어느 크기가 상과 꼭 맞았나요?'] },
  why: { t: ['거울 뒤에 진짜 말이 있어서', '빛이 거울을 지나 뒤로 가서', '눈이 반사된 빛을 곧게 온 빛으로 여겨서'], a: 2, w: ['거울 뒤에는 아무것도 없었어요', '빛은 거울 면에서 어떻게 되었나요?', ''] },
};
const LT = ['가', 'R', '5'], ST = ['그대로', '좌우를 바꾼', '위아래를 바꾼'];
const fresh = () => ({ g: 'g1', a: [-.75, 1.5], b: null, up: 0, lifted: 0, rec: [], qr: -1, bx: -.9, hit: 0, im: 0, ex: 1.5, sp: [], qw: -1, gu: -1, lt: 0, face: 0, seen: [], st: -1 });
/* a: 빨간 말 [x, z], b: 거울 뒤에 놓은 파란 말 {k: 크기 0~2, x, z}, up: 거울 치움, lifted: 치워 봄, rec: 겹친 기록 [빨간, 파란](cm), bx: 반사되는 점, hit: 눈에 들어옴, im: 상 자리 찾음, ex: 눈 자리, sp: 옮겨 본 자리, gu: 예상, lt: 세운 글자, face: 거울을 보게 돌림, seen: 비춰 본 글자, st: 붙인 스티커, q*: 카드 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, u: 0, f: 0, bx: null, ex: null }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), YE = 0xF2B138, EC = '#E5532D', VC = '#2F5FB3';
/** 화면 점이 가리키는 높이 h의 바닥 자리 */
const gp = (x, y, h = 0) => { lab.ray.setFromCamera(new THREE.Vector2(x / W.W * 2 - 1, 1 - y / W.H * 2), lab.cam); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return { x: r.origin.x + r.direction.x * k, z: r.origin.z + r.direction.z * k }; };

/* ───────── 물체 ───────── */
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const ring = (g, r) => { const h = mesh(new THREE.RingGeometry(r, r + .07, 44), new THREE.MeshBasicMaterial({ color: YE, toneMapped: false }), 0, .02); h.rotation.x = -Math.PI / 2; g.ring = h; h.layers.set(1); g.add(h); return g; }, tool = (g) => { g.p = new V3(); g.fresh = true; return lab.add(g); };
lab.cam.layers.enable(1);   // 1번 층(노란 고리·눈금종이 글자)은 거울에 비치지 않음
{ const back = mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ color: 0xDDEBE7, side: THREE.DoubleSide, toneMapped: false }), 0, 20, 33); back.layers.set(2); lab.add(back); }
/* 눈금종이: 한 칸 1 cm */
const PAPER = (() => { const m = mesh(new THREE.PlaneGeometry(6.5, 5.5), new THREE.MeshStandardMaterial({ roughness: .9, map: tex(1300, 1100, (c, w, h) => { c.fillStyle = '#FBFDFC'; c.fillRect(0, 0, w, h); for (let i = -13; i <= 13; i++) { const X = w / 2 + i * 50; c.fillStyle = i % 5 ? '#A9CBD9' : '#5E9BB6'; c.fillRect(X - (i % 5 ? 1 : 2), 0, i % 5 ? 2 : 4, h); } for (let i = -11; i <= 11; i++) { const Y = h / 2 + i * 50; c.fillStyle = i % 5 ? '#A9CBD9' : '#5E9BB6'; c.fillRect(0, Y - (i % 5 ? 1 : 2), w, i % 5 ? 2 : 4); } }) }), 0, .006); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return lab.add(m); })();
/* 거울: 앞의 모습이 실제로 비침(Reflector). mix: 비치는 정도(반투명 거울) */
const MW = 6, MH = 2.45, MIR = lab.add(new THREE.Group());
{ const sd = { name: 'HalfMirror', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, mixA: { value: .6 } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; void main() { vUv = textureMatrix * vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D tDiffuse; uniform float mixA; varying vec4 vUv; void main() { vec4 b = texture2DProj(tDiffuse, vUv); gl_FragColor = vec4(b.rgb * vec3(.97, 1., 1.), mixA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' };
  const R = new Reflector(new THREE.PlaneGeometry(MW, MH), { textureWidth: 1280, textureHeight: 1024, shader: sd, multisample: 4 }); R.material.transparent = true; R.material.depthWrite = false; R.renderOrder = 8; R.position.set(0, MH / 2 + .04, .012); R.camera.layers.enable(2); MIR.pane = R; MIR.add(R);
  const fm = mat(0x5D7F8C, { roughness: .35, metalness: .3 }), t = .07; for (const [w, h, x, y] of [[MW + t * 2, t, 0, .035], [MW + t * 2, t, 0, MH + .07], [t, MH, -MW / 2 - t / 2, MH / 2 + .04], [t, MH, MW / 2 + t / 2, MH / 2 + .04]]) MIR.add(mesh(new THREE.BoxGeometry(w, h, .07), fm, x, y, -.03)); for (const d of [-1, 1]) MIR.add(mesh(new THREE.BoxGeometry(.24, .09, .8), fm, d * (MW / 2 - .02), .045)); MIR.traverse((m) => { if (m.isMesh && m !== R) m.castShadow = true; }); }
const GRIP = lab.add(mesh(new THREE.CapsuleGeometry(.09, .7, 6, 18), mat(YE, { roughness: .4 }))); GRIP.rotation.z = Math.PI / 2; GRIP.layers.set(1);
/* 말 */
const pawn = (col, k = 1) => { const g = new THREE.Group(), m = mat(col, { roughness: .35 }), s = new THREE.Group(); s.add(mesh(lathe([[0, 0], [.33, 0], [.34, .07], [.27, .14], [.16, .32], [.12, .62], [.2, .68], [.12, .73], [0, .73]], 44), m), mesh(new THREE.SphereGeometry(.2, 30, 22), m, 0, .88)); s.scale.setScalar(k); g.add(sh(s), blob(.36 * k)); return tool(ring(g, .42 * k)); };
const SZ = [.68, 1, 1.35], SN = ['작은 말', '중간 말', '큰 말'], RED = pawn(0xD8432F), BLUE = SZ.map((k) => pawn(0x2F74C8, k)), GHOST = pawn(0xD8432F); GHOST.traverse((m) => { if (m.isMesh && m !== GHOST.ring) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity *= .5; m.castShadow = false; } }); GHOST.traverse((m) => m.layers.set(1));
const HH = .55, shelf = (k) => (tall() ? { x: -2 + k * 2, z: 4.1 } : { x: [3.75, 4.85, 4.0][k], z: [-2.2, -.9, 2.35][k] });
/* 눈 */
const EYE = (() => { const g = new THREE.Group(), b = new THREE.Group(); b.add(mesh(new THREE.SphereGeometry(.3, 36, 26), mat(0xffffff, { roughness: .15 })), mesh(new THREE.SphereGeometry(.17, 28, 20), mat(0x6B4A2B, { roughness: .2 }), 0, 0, -.165), mesh(new THREE.SphereGeometry(.09, 22, 16), mat(0x0E0C0B, { roughness: .05 }), 0, 0, -.262)); const l = mesh(new THREE.SphereGeometry(.335, 34, 18, 0, Math.PI * 2, 0, 1.25), mat(0xEDBE98, { roughness: .6 })); l.rotation.x = .35; b.add(l); b.position.y = HH; g.ball = b; g.add(b, mesh(new THREE.CylinderGeometry(.05, .05, .3, 14), mat(0x59666B, { metalness: .6, roughness: .3 }), 0, .15), mesh(new THREE.CylinderGeometry(.26, .3, .06, 30), mat(0x59666B, { metalness: .6, roughness: .3 }), 0, .03), blob(.34)); sh(b); return tool(ring(g, .42)); })();
/* 글자 카드·구급차 */
const F = (s) => `700 ${s}px "IBM Plex Sans KR", sans-serif`, glyph = (t, s, f = 0, bg = '#fff', col = '#1E2B28', w = 256, h = 256) => tex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#2C7A63'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.translate(w / 2, h / 2); c.scale(f === 1 ? -1 : 1, f === 2 ? -1 : 1); c.fillStyle = col; c.font = F(s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, s * .04); });
const LC = (() => { const g = new THREE.Group(), r = new THREE.Group(); r.add(mesh(new THREE.BoxGeometry(1.36, 1.36, .05), mat(0xE8EFEC))); const f = mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ color: 0xF2F2F2 }), 0, 0, .028), b = mesh(new THREE.PlaneGeometry(1.3, 1.3), mat(0xC9D8D2), 0, 0, -.028); b.rotation.y = Math.PI; r.add(f, b, mesh(new THREE.CylinderGeometry(.04, .04, .42, 12), mat(0x59666B), 0, -.86)); r.position.y = 1.1; g.f = f; g.rot = r; g.add(r, mesh(new THREE.CylinderGeometry(.34, .38, .07, 34), mat(0x59666B, { metalness: .5, roughness: .4 }), 0, .035), blob(.44)); sh(g); return tool(ring(g, .48)); })();
const CAR = (() => { const g = new THREE.Group(), w = mat(0xF7F9F8, { roughness: .3 }), r = mat(0xD8432F, { roughness: .4 }), k = mat(0x23292B, { roughness: .6 }), gl = mat(0x6E93A3, { roughness: .1, metalness: .3 }), B = (a, b, c, m, x, y, z, q = .06) => { const e = rbox(a, b, c, Math.min(q, a / 3, c / 3), m); e.position.set(x, y - (e.geometry.boundingBox || (e.geometry.computeBoundingBox(), e.geometry.boundingBox)).getCenter(new V3()).y, z); g.add(e); return e; }; B(1.5, 1.05, 1.6, w, 0, .92, .62); B(1.46, .74, .95, w, 0, .76, -.5); const ws = B(1.3, .5, .08, gl, 0, 1.12, -.3, .03); ws.rotation.x = .5; for (const d of [-1, 1]) { B(.02, .16, 1.55, r, d * .8, .8, .62, .008); B(.02, .16, .9, r, d * .78, .8, -.5, .008); g.add(mesh(new THREE.BoxGeometry(.05, .4, .13), r, d * .8, 1.16, .62), mesh(new THREE.BoxGeometry(.05, .13, .4), r, d * .8, 1.16, .62)); for (const z of [-.45, .95]) { const t = mesh(new THREE.CylinderGeometry(.24, .24, .16, 28), k, d * .68, .24, z); t.rotation.z = Math.PI / 2; g.add(t); } g.add(mesh(new THREE.SphereGeometry(.09, 18, 12), new THREE.MeshStandardMaterial({ color: 0xFFF4CC, emissive: 0xFFE9A0, emissiveIntensity: .5 }), d * .6, .47, -1.02)); } B(.8, .12, .2, new THREE.MeshStandardMaterial({ color: 0xE5483A, emissive: 0xC02010, emissiveIntensity: .5 }), 0, 1.5, 0, .05); const s = mesh(new THREE.PlaneGeometry(1.36, .47), new THREE.MeshBasicMaterial({ toneMapped: false }), 0, .78, -1.04); s.rotation.y = Math.PI; g.st = s; const b = blob(1); b.scale.set(.95, 1, 1.5); g.add(s, b); sh(g); return tool(g); })();
let TXL = [], TXS = []; const texs = () => { TXL.forEach((t) => t.dispose()); TXS.forEach((t) => t.dispose()); TXL = LT.map((t) => glyph(t, 190)); TXS = [0, 1, 2].map((f) => glyph('구급차', 118, f, '#fff', '#C22B1B', 384, 132)); lab.touch(600); }; texs(); document.fonts?.load(F(40), '가R5구급차').then(texs);

/* ───────── 자리·계산 ───────── */
const OB = { x: -1.35, z: 1.35 }, EZ = 2.35, IM = { x: OB.x, z: -OB.z }, CZ = 1.45, CP = { x: -.2, z: CZ }, VP = { x: -.1, z: 2.3 };
const bestX = (ex = S.ex) => OB.x + (ex - OB.x) * OB.z / (OB.z + EZ), endX = (bx, z = EZ) => bx + (bx - OB.x) * z / OB.z, p3 = (o, h = HH) => at(o.x, h, o.z);
const g1ok = () => !!S.b && S.b.k === 1 && Math.abs(S.b.x - S.a[0]) < .01 && Math.abs(S.b.z + S.a[1]) < .01, two = () => S.rec.length >= 2, amb = () => S.g === 'g3' && S.seen.length >= 2 && !(window.__stage?.hush && S.st < 0);
const qH = (i) => { if (S.g === 'g3') { const w = 132; return tall() ? { x: W.W / 2 + (i - 1) * 170, y: W.H - 80, w: amb() ? 158 : w, h: amb() ? 62 : 104 } : { x: W.W / 2 + (i - 1) * 180, y: W.H - 66, w: amb() ? 164 : w, h: amb() ? 62 : 104 }; } const w = tall() ? 480 : Math.min(390, (W.W - 60) / 3); return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 16), y: W.H - 42, w, h: 54 }; };
const qS = () => (S.g === 'g3' ? (tall() ? { x: W.W / 2, y: W.H - 206, w: 132, h: 104 } : { x: W.W / 2 - 440, y: W.H - 66, w: 132, h: 104 }) : tall() ? { ...qH(0), y: qH(0).y - 80 } : { ...qH(1), y: qH(1).y - 68 });
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' && two() && S.lifted && S.qr !== QZ.rule.a ? ['rule', 'qr'] : S.g === 'g2' && S.im && S.sp.length >= 2 && S.qw !== QZ.why.a ? ['why', 'qw'] : null);
const lo = () => at(-.9, 0, tall() ? 3.6 : 2.75);
const TI = () => (S.g !== 'g3' ? '' : S.gu < 0 ? 'gu' : !S.seen.length ? '' : S.seen.length < 2 ? 'lt' : S.st !== 1 ? 'st' : '');   // g3 아래에 놓인 그림 카드: 예상 → 글자 → 스티커
const done = { g1: () => S.qr === QZ.rule.a, g2: () => S.qw === QZ.why.a, g3: () => S.st === 1 };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), b = Q() ? (T ? 330 : 172) : TI() ? (T ? (TI() === 'gu' ? 280 : 160) : 136) : T ? 40 : 16, F_ = (f, p) => lab.frame(f, { x: 8, y: t + (T ? 60 : 4), w: w - 16, h: h - t - b - (T ? 60 : 4) }, { snap, pitch: p });
  if (S.g === 'g1') return F_(T ? { x: 0, y: .7, z: .6, w: 7.2, h: 6.6 } : { x: .5, y: .72, z: 0, w: 9.6, h: 4.75 }, .44);
  if (S.g === 'g2') return F_({ x: 0, y: .35, z: .3, w: T ? 6.8 : 8.6, h: 5.1 }, .78);
  F_({ x: -.3, y: 1.25, z: .3, w: T ? 6 : 8, h: 3.7, ...(amb() ? { y: 1, z: 1, w: T ? 6.6 : 8.4, h: 4.3 } : {}) }, .27);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), gr = (d = 0) => at(0, MH + .16 + d, 0), blp = (k) => { const s = S.b && S.b.k === k ? S.b : shelf(k); return at(s.x, .5 * SZ[k], s.z); };
const MISSIONS = [
  { id: 'match', tab: 'g1', label: '상과겹치기', text: '거울 뒤에 파란 말을 놓아, 빨간 말의 상과 꼭 겹치게 해 보세요', ok: () => S.rec.length >= 1, hint: () => look(() => at(S.a[0], .5, -S.a[1]), '여기에 상이 보여요. 크기가 맞을 것 같은 파란 말을 이곳에 놓아요') },
  { id: 'lift', tab: 'g1', label: '거울치우기', text: '거울을 위로 들어 치우고, 두 말이 거울에서 얼마나 떨어져 있는지 보세요', ok: () => !!S.lifted, hint: () => H(() => gr(), () => gr(.6), '노란 손잡이를 위로 끌어요') },
  { id: 'again', tab: 'g1', label: '다른자리', text: '빨간 말을 다른 거리로 옮기고, 파란 말을 다시 상과 겹쳐 보세요', ok: () => two(), hint: () => (S.b && g1ok() ? H(() => at(S.a[0], .5, S.a[1]), () => at(.8, .5, S.a[1] > 1.6 ? 1 : 2.2), '빨간 말을 끌어 거울까지의 거리를 바꿔요') : look(() => at(S.a[0], .5, -S.a[1]), '파란 말을 새로 생긴 상과 겹쳐요')) },
  { id: 'rule', tab: 'g1', label: '상의규칙', text: '빨간 말이 거울 앞 5 cm에 있으면 상은 어디에 어떻게 생길까요? 카드를 놓아 보세요', ok: () => S.qr === QZ.rule.a, hint: () => look(() => at(0, .1, 0), '표에서 두 거리를 견주어 봐요') },
  { id: 'bounce', tab: 'g2', label: '반사길찾기', text: '빛이 거울에서 반사되어 눈에 들어가도록, 거울의 노란 점을 옮겨 보세요', ok: () => !!S.hit, hint: () => H(() => at(S.bx, HH), () => at(clamp(S.bx + .5, -2.6, 2.6), HH), '노란 점을 좌우로 끌며 화살표 끝을 봐요') },
  { id: 'image', tab: 'g2', label: '보이는자리', text: '눈은 빛이 곧게 왔다고 여겨요. 흐린 말을 눈에 보이는 자리에 놓아 보세요', ok: () => !!S.im, hint: () => look(() => p3(IM), '눈으로 들어온 빛을 거꾸로 곧게 이은 점선을 따라가요') },
  { id: 'eye', tab: 'g2', label: '눈옮기기', text: '눈을 다른 자리 두 곳으로 옮겨, 상의 자리가 바뀌는지 살펴보세요', ok: () => S.sp.length >= 2, hint: () => H(() => at(S.ex, HH, EZ), () => at(S.ex > .8 ? .2 : 2.3, HH, EZ), '눈을 왼쪽이나 오른쪽으로 끌어요') },
  { id: 'why', tab: 'g2', label: '보이는까닭', text: '거울 뒤에 상이 보이는 까닭은 무엇일까요? 카드를 놓아 보세요', ok: () => S.qw === QZ.why.a, hint: () => look(() => p3(IM), '점선이 있는 곳에 진짜 빛이 있나요?') },
  { id: 'guess', tab: 'g3', label: '예상하기', text: '글자 카드를 거울 쪽으로 돌리면 거울에 어떻게 보일까요? 예상한 모양을 빈칸에 놓아 보세요', ok: () => S.gu >= 0, hint: () => look(() => qS(), '셋 가운데 하나를 골라 빈칸으로 끌어요') },
  { id: 'turn', tab: 'g3', label: '비춰보기', text: '글자 카드를 옆으로 끌어 거울 쪽으로 돌리고, 거울 속 글자를 보세요', ok: () => S.seen.length >= 1, hint: () => H(() => at(CP.x, 1.1, CP.z), () => at(CP.x + 1.6, 1.1, CP.z), '카드를 옆으로 끌면 돌아가요') },
  { id: 'swap', tab: 'g3', label: '다른글자', text: '다른 글자 카드도 세워 거울에 비춰 보세요', ok: () => S.seen.length >= 2, hint: () => (S.seen.includes(S.lt) ? H(() => qH(S.lt === 1 ? 2 : 1), () => at(CP.x, 1.1, CP.z), '아래의 글자 카드를 받침대로 끌어요') : H(() => at(CP.x, 1.1, CP.z), () => at(CP.x + 1.6, 1.1, CP.z), '카드를 옆으로 끌어 거울 쪽으로 돌려요')) },
  { id: 'ambul', tab: 'g3', label: '구급차글자', text: '앞차 거울에 ‘구급차’가 바르게 보이려면 어떤 스티커를 붙여야 할까요? 구급차에 붙여 보세요', ok: () => S.st === 1, hint: () => look(() => at(VP.x, .9, CZ), '거울에 비치면 모양이 어떻게 바뀌었는지 떠올려 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 상의 자리와 크기', name: '상의 자리와 크기 찾기' }, { id: 'g2', tab: '2 상이 보이는 까닭', name: '상이 보이는 까닭 알기' }, { id: 'g3', tab: '3 거울 속 글자', name: '거울 속 글자 살피기' }];
const shell = new StageShell({
  unit: '22-2-3-1-04', title: '평면거울이 만드는 상', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ distance: S.rec.map((r) => `${r[0]}–${r[1]} cm`).join(', '), guess: S.gu < 0 ? '' : ST[S.gu], sticker: S.st < 0 ? '' : ST[S.st] }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, objectCm: cm(S.a[1]), blueCm: S.b ? cm(S.b.z) : null, matched: S.rec.length, mirrorLifted: !!S.up, reflectedToEye: !!S.hit, imageFound: !!S.im, eyePlaces: S.sp.length, guess: S.gu < 0 ? '' : ST[S.gu], letters: S.seen.map((i) => LT[i]).join(', '), sticker: S.st < 0 ? '' : ST[S.st] });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { lab.y0 = S.g === 'g3' ? .52 : 0; W.size(); lab.home(); A = fr(); A.u = S.up; A.f = S.face; A.bx = S.bx; A.ex = S.ex; frame(true); [RED, ...BLUE, GHOST, EYE, LC, CAR].forEach((m) => { m.fresh = true; }); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '평면거울의 상은 거울 뒤에, 물체와 <b>같은 거리</b>만큼 떨어진 곳에 <b>같은 크기</b>로 생겨요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '거울에서 <b>반사된 빛</b>이 눈에 들어오면, 눈은 그 빛이 <b>거울 뒤에서 곧게</b> 온 것으로 여겨요. 그 자리에 상이 보여요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '평면거울에 비친 모습은 <b>좌우가 바뀌어</b> 보여요. 그래서 구급차 앞 글자는 미리 좌우를 바꾸어 써요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 180, W.W - 180), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function lift(u) { if (!!S.up === !!u) return; S.up = u ? 1 : 0; if (u && S.rec.length) S.lifted = 1; sound.tick?.(); if (u && S.rec.length) sound.ding(); }
function setBlue(k, x, z) {
  const ix = S.a[0], iz = -S.a[1], miss = Math.hypot(x - ix, z - iz), p = at(ix, 2.1, iz); if (z > -.2 || Math.abs(x) > 3.2 || z < -2.8) { S.b = null; if (Math.abs(x) < 3.2) { wrong(); hi(at(x, 1.2, z), '거울 뒤쪽에 놓아 봐요'); } return; }
  S.b = { k, x: Math.round(x * 8) / 8, z: Math.round(z * 8) / 8 }; if (miss < .2) { S.b.x = ix; S.b.z = iz; } sound.tap();
  if (S.up) { if (!two()) hi(at(0, 1.6, 0), '거울이 없어 상이 안 보여요. 거울을 다시 놓아요'); return; } if (g1ok()) { if (S.rec.every((r) => Math.abs(r[0] - cm(iz)) >= 1.4) && S.rec.length < 4) S.rec.push([cm(iz), cm(iz)]); else if (S.lifted && !two()) { hi(p, '겹쳤어요. 이번에는 빨간 말을 더 먼 거리로 옮겨 견주어 봐요'); return; } sound.chime(); hi(p, '꼭 겹쳤어요! 자리도 크기도 상과 같아요'); } else if (miss < .2) { wrong(); hi(p, `자리는 맞는데 상보다 ${k ? '커요' : '작아요'}. 다른 말로 바꿔 봐요`); } else hi(p, Math.abs(x - ix) > .2 && Math.abs(z - iz) < .2 ? '거리는 맞아요. 좌우 자리를 맞춰 봐요' : z > iz ? '상은 더 뒤쪽에 있어요' : '상은 더 앞쪽에 있어요', 2400);
}
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i === Z.a) { S[s] = i; shell.clearBubbles(); sound.chime(); } else { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3400); } }
function bounce(x, end) { S.bx = clamp(x, -2.7, 2.7); if (end) { if (Math.abs(endX(S.bx) - S.ex) < .3) { S.bx = bestX(); if (!S.hit) { S.hit = 1; A.t = 0; sound.chime(); hi(lo(), '반사된 빛이 눈에 들어왔어요! 입사각과 반사각의 크기가 같아요', 3600); } } else { wrong(); hi(lo(), `빛이 눈의 ${endX(S.bx) > S.ex ? '오른쪽' : '왼쪽'}으로 지나갔어요`, 2400); } } }
function tile(i) {
  const t = TI(); if (t === 'gu') { S.gu = i; sound.ding(); } else if (t === 'lt') { S.lt = i; S.face = 0; sound.tap(); } else if (t === 'st') { S.st = i; if (i === 1) { sound.chime(); hi(at(-1.4, 2.2, 0), '거울 속에서 바르게 읽혀요!'); } else { wrong(); hi(at(-1.4, 2.2, 0), i ? '거울 속에서 위아래가 뒤집혀 보여요' : '거울 속에서 좌우가 바뀌어 보여요', 3000); } }
}
function face(f) { if (S.face === f) return; S.face = f; sound.tick?.(); if (f && !S.seen.includes(S.lt)) { S.seen.push(S.lt); sound.ding(); if (S.seen.length === 1) hi(at(-1.4, 2.3, 0), S.gu === 1 ? '예상대로 좌우가 바뀌어 보여요!' : '예상과 달라요. 좌우가 바뀌어 보여요', 3600); } }

/* ───────── 끌기 ───────── */
const redOn = () => S.rec.length > 0 && S.lifted && !Q(), eyeOn = () => S.g === 'g2' && S.im && !Q();
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), o = (a) => a.find(Boolean) || null;
  if (Q() || TI()) for (let i = 0; i < 3; i++) { if (TI() === 'lt' && i === S.lt) continue; const q = qH(i); if (Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6) return { n: 'c' + i, x: q.x, y: q.y }; } if (Q()) return null;
  if (S.g === 'g1') { return o([S.rec.length > 0 && it('grip', gr(), 52), it('red', at(S.a[0], .5, S.a[1]), 52), ...[0, 1, 2].map((k) => it('b' + k, blp(k), 44 + k * 6))]); }
  if (S.g === 'g2') return o([!S.hit && it('dot', at(S.bx, HH), 54), S.hit && !S.im && it('gh', p3(GP()), 54), eyeOn() && it('eye', at(S.ex, HH, EZ), 60)]);
  if (S.gu >= 0 && !amb()) return it('card', at(CP.x, 1.1, CP.z), Math.max(70, lab.u * .8)); return null;
}
const GP = () => (S.im ? IM : { x: 2.5, z: -1.4 });
function move(d) {
  live = .3; const n = d.n; if (n === 'red' && redOn()) { const p = gp(d.x, d.y, .5); S.a = [clamp(Math.round(p.x * 8) / 8, -2.5, 2.5), clamp(Math.round(p.z * 8) / 8, .75, 2.5)]; S.up = 0; S.b = null; }
  if (n === 'dot') bounce(lab.pick(d.x, d.y, 0).x); if (n === 'eye') { S.ex = clamp(gp(d.x, d.y, HH).x, -.3, 2.7); S.bx = bestX(); } if (n === 'card') A.dr = clamp(Math.abs(d.x - d.x0 + (d.dx || 0)) / (lab.u * 1.5), 0, 1); if (n === 'grip') A.lf = clamp((d.y0 - (d.dy || 0) - d.y) / lab.u, -1, 1);
}
function drop(d, cancel) {
  const n = d.n, D = (p, r) => Math.hypot(d.x - p.x, d.y - p.y) < r, dr = A.dr, lf = A.lf; A.dr = null; A.lf = null; if (cancel) { talk(); return; }
  if (/^c\d$/.test(n)) { const i = +n[1], q = qS(), t = TI(); if (Q()) { if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); } else if (t === 'gu') { if (D(q, 110)) tile(i); } else if (t && D(at(t === 'st' ? VP.x : CP.x, .9, CZ), lab.u * 1.6)) tile(i); }
  else if (n === 'grip') { if (Math.abs(lf || 0) > .2) lift(lf > 0); }
  else if (n === 'red') { if (!redOn()) hi(at(S.a[0], 1.4, S.a[1]), S.rec.length ? '먼저 거울을 들어 두 말의 거리를 봐요' : '먼저 파란 말을 상과 겹쳐 봐요', 2400); else if (!two() && S.rec.some((r) => Math.abs(r[0] - cm(S.a[1])) < 1.4)) { wrong(); hi(at(S.a[0], 1.4, S.a[1]), '거울까지의 거리가 더 많이 달라지게 옮겨요'); } else sound.tap(); }
  else if (n[0] === 'b') { const k = +n[1], p = gp(d.x, d.y, .5 * SZ[k]); setBlue(k, p.x, p.z); }
  else if (n === 'dot') bounce(S.bx, 1);
  else if (n === 'gh') { const p = gp(d.x, d.y, HH); if (Math.hypot(p.x - IM.x, p.z - IM.z) < .42) { S.im = 1; sound.chime(); hi(lo(), '맞아요! 두 점선이 만나는 곳에 상이 보여요'); } else { wrong(); hi(p3(IM), '두 점선이 만나는 곳을 찾아봐요', 2600); } }
  else if (n === 'eye') { if ([1.5, ...S.sp].every((x) => Math.abs(x - S.ex) > .4) && S.sp.length < 4) { S.sp.push(S.ex); sound.ding(); if (S.sp.length === 2) hi({ x: W.W / 2, y: qS().y - 78 }, '반사되는 곳은 달라져도 상의 자리는 그대로예요', 3600); } }
  else if (n === 'card') { if (dr > .4) { A.f = S.face ? 1 - dr : dr; face(S.face ? 0 : 1); } }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { if (!S.rec.length) setBlue(1, S.a[0], -S.a[1]); else if (!S.lifted) lift(1); else if (!two()) { lift(0); if (S.b) { S.a = [.75, S.a[1] > 1.6 ? 1 : 2.25]; S.b = null; } setBlue(1, S.a[0], -S.a[1]); } }
  else if (S.g === 'g2') { if (!S.hit) bounce(bestX(), 1); else if (!S.im) { S.im = 1; sound.chime(); } else if (S.sp.length < 2) { S.ex = S.sp.length ? 2.4 : .4; S.bx = bestX(); S.sp.push(S.ex); sound.ding(); } }
  else if (S.gu < 0) tile(1); else if (!S.seen.length) face(1); else if (S.seen.length < 2) { if (S.seen.includes(S.lt)) tile((S.lt + 1) % 3); face(1); } else if (S.st !== 1) tile(1);
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
W.onTick = (dt) => { dt *= TS; const V = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); A.t += dt; scene(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
const line = (c, L, col, w, dash) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [a, b] of [['rgba(255,255,255,.92)', w + 4], [col, w]]) { c.setLineDash(dash || []); c.strokeStyle = a; c.lineWidth = b; c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); } c.setLineDash([]); };
const head = (c, a, b, f, col) => { const q = Math.atan2(b.y - a.y, b.x - a.x), x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + Math.cos(q) * 13, y + Math.sin(q) * 13); for (const s of [2.5, -2.5]) c.lineTo(x + Math.cos(q + s) * 14, y + Math.sin(q + s) * 14); c.closePath(); c.stroke(); c.fill(); };
function scene(V, d, dt) {
  const g = S.g, idle = !shell.locked && !d; [RED, ...BLUE, GHOST, EYE, LC, CAR, GRIP].forEach((m) => { m.visible = false; }); PAPER.visible = g !== 'g3';
  const lf = d && d.n === 'grip' ? clamp((S.up ? 1 : 0) + (A.lf || 0), 0, 1) : S.up && g === 'g1' ? 1 : 0; if (Math.abs(A.u - lf) > .002) live = .15; A.u = damp(A.u, lf, 12, dt); MIR.visible = A.u < .97; MIR.position.y = A.u * 1.4; MIR.pane.material.uniforms.mixA.value = (g === 'g1' ? .56 : g === 'g2' ? .72 : 1) * (1 - A.u);
  ({ g1: s1, g2: s2, g3: s3 })[g](V, d, dt, idle);
  const q = Q(), b0 = V.back; if (q) { const Z = QZ[q[0]], i = d && /^c\d$/.test(d.n) ? +d.n[1] : -1; V.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; if (i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); }
}
function s1(V, d, dt, idle) {
  const a = S.a, up = A.u > .5, act = idle && !Q(); RED.visible = true; RED.ring.visible = !!(act && redOn()); go3(RED, a[0], 0, a[1], d && d.n === 'red' ? 30 : 11, dt); tag('ra', at(a[0], 0, a[1]), 'name', '빨간 말', 16);
  BLUE.forEach((m, k) => { const h = d && d.n === 'b' + k, on = S.b && S.b.k === k; m.visible = true; const ly = h || on ? 0 : 1; if (m.ly !== ly) { m.ly = ly; m.traverse((e) => { if (e !== m.ring) e.layers.set(ly); }); } m.ring.visible = !!(act && (!S.rec.length || (S.lifted && !g1ok()))); if (h) { const p = gp(d.x, d.y, .5 * SZ[k]); go3(m, p.x, 0, p.z, 30, dt); } else if (on) go3(m, S.b.x, 0, S.b.z, 14, dt); else { const s = shelf(k); go3(m, s.x, 0, s.z, 11, dt); if (!Q()) tag('b' + k, at(s.x, 0, s.z), 'name', SN[k], 16); } });
  if (S.rec.length && !Q()) { GRIP.visible = true; GRIP.position.set(0, MH + .16, 0); { const p = gr(); tag('gr', { x: p.x + 112, y: p.y }, 'name', S.up ? '↓ 거울 놓기' : '↑ 거울 치우기', -15); }; }
  V.back = (c) => {
    if (up) { line(c, [at(-MW / 2, 0), at(MW / 2, 0)], '#5D7F8C', 3, [12, 9]); }
    if (up || S.rec.length >= 2) for (const [x, z, col] of [[a[0] + .55, a[1], EC], S.b ? [S.b.x + .55, S.b.z, VC] : null].filter(Boolean)) line(c, [at(x, 0, 0), at(x, 0, z)], col, 4);
  };
  if (up) tag('mr', at(-MW / 2 + .8, 0, 0), 'name', '거울이 있던 자리', 6); else tag('mr', at(MW / 2 - .7, MH + .1, 0), 'name', '반투명 거울', -40);
  if (up || S.rec.length >= 2) { tag('da', at(a[0] + .55, 0, a[1] / 2), 'name', `<b style="color:#B93E1D">${CM(a[1])}</b>`, -14); if (S.b) tag('db', at(S.b.x + .55, 0, S.b.z / 2), 'name', `<b style="color:${VC}">${CM(S.b.z)}</b>`, -14); }
  if (S.lifted) tag('rc', tall() ? { x: 170, y: W.top + 60 } : { x: 184, y: W.top + 14 }, 'name', `<b>거울까지의 거리</b><br>${S.rec.map((r) => `<span style="color:#B93E1D">빨간 ${r[0]} cm</span> · <span style="color:${VC}">파란 ${r[1]} cm</span> · 두 말 사이 ${r[0] + r[1]} cm`).join('<br>')}`);
}
function s2(V, d, dt, idle) {
  live = Math.max(live, .05); RED.visible = true; RED.ring.visible = false; go3(RED, OB.x, 0, OB.z, 11, dt); tag('ra', at(OB.x, 0, OB.z), 'name', '빨간 말', 16); EYE.visible = true; EYE.ring.visible = !!(idle && eyeOn() && S.sp.length < 2); go3(EYE, S.ex, 0, EZ, d && d.n === 'eye' ? 40 : 10, dt); tag('ey', at(S.ex, 0, EZ), 'name', eyeOn() && S.sp.length < 2 ? '← 눈 →' : '눈', 16);
  const hit = S.hit, bx = S.bx, o3 = { ...OB }, T3 = (x, z) => at(x, HH, z); EYE.ball.rotation.y = Math.atan2(S.ex - bx, EZ);
  if (hit) { GHOST.visible = true; GHOST.ring.visible = !!(idle && !S.im); if (d && d.n === 'gh') { const p = gp(d.x, d.y, HH); go3(GHOST, p.x, 0, p.z, 30, dt); } else { const p = GP(); go3(GHOST, p.x, 0, p.z, 11, dt); } tag('gh', at(GHOST.p.x, 1.1, GHOST.p.z), 'name', S.im ? '상' : '흐린 말', -34); }
  const ray = (ex) => { const b = OB.x + (ex - OB.x) * OB.z / (OB.z + EZ); return { b, L: [T3(o3.x, o3.z), T3(b, 0), T3(ex, EZ)] }; };
  V.back = (c) => {
    if (!hit) { const L = [T3(o3.x, o3.z), T3(bx, 0), T3(endX(bx, EZ + .3), EZ + .3)], n = [T3(bx, 0), T3(bx, 1.5)]; line(c, n, '#5E6F69', 2, [8, 7]); line(c, L, EC, 4.5); head(c, L[0], L[1], .55, EC); head(c, L[1], L[2], .62, EC); arcs(c, bx, 1); const p = L[1]; c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, 15, 0, 7); c.fill(); c.stroke(); return; }
    for (const e of [-.17, .17]) { const r = ray(S.ex + e); line(c, [T3(r.b, 0), T3(IM.x, IM.z)], VC, 2.5, [9, 8]); line(c, r.L, EC, 3); head(c, r.L[0], r.L[1], .55, EC); head(c, r.L[1], r.L[2], .5, EC); }
    const r = ray(S.ex); line(c, [T3(r.b, 0), T3(r.b, 1.3)], '#5E6F69', 2, [8, 7]); arcs(c, r.b); const s = r.L, l = [0, 1].map((i) => Math.hypot(s[i + 1].x - s[i].x, s[i + 1].y - s[i].y)); for (let i = 0; i < 3; i++) { let u = (A.t * .4 + i / 3) % 1 * (l[0] + l[1]), j = 0; if (u > l[0]) { u -= l[0]; j = 1; } const f = u / l[j]; c.fillStyle = '#FFF9DC'; c.strokeStyle = EC; c.lineWidth = 2; c.beginPath(); c.arc(s[j].x + (s[j + 1].x - s[j].x) * f, s[j].y + (s[j + 1].y - s[j].y) * f, 6, 0, 7); c.fill(); c.stroke(); }
  };
  if (!hit) { const g = Math.round(Math.atan(Math.abs(bx - OB.x) / OB.z) * 180 / Math.PI), s = Math.sign(bx - OB.x) || 1; tag('ai', at(bx - s * .62, HH, .95), 'name', `입사각 ${g}°`, -14); tag('ar', at(bx + s * .62, HH, .95), 'name', `반사각 ${g}°`, -14); tag('nm', at(bx, HH, 1.5), 'name', '법선', 2); }
  else if (!Q() && !done.g2()) { const m = ray(S.ex).b, g = Math.round(Math.atan((m - OB.x) / OB.z) * 180 / Math.PI); tag('ai', at(m - .5, HH, .55), 'name', `입사각 ${g}°`, -44); tag('ar', at(m + .95, HH, .55), 'name', `반사각 ${g}°`, -30); }
  if (S.im) tag('no', at(1.6, .2, -1.7), 'name', '거울 뒤에는<br>빛이 오지 않아요');
  tag('mr', at(-MW / 2 + .5, MH + .1, 0), 'name', '거울', -36);
}
function arcs(c, bx) { const t = Math.atan((bx - OB.x) / OB.z), n = 14; for (const [s, col] of [[-1, '#2C7A63'], [1, '#2C7A63']]) { c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); for (let i = 0; i <= n; i++) { const a = s * t * i / n, p = at(bx + Math.sin(a) * .5, HH, Math.cos(a) * .5); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke(); } }
/** 그림 카드: 글자를 뒤집어 그림 */
function gcard(c, q, t, f, col = '#1E2B28', s = 62, tl = 1) { c.fillStyle = '#fff'; c.strokeStyle = tl ? '#F2B138' : '#2C7A63'; c.lineWidth = 4.5; c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, 16); c.fill(); c.stroke(); c.save(); c.translate(q.x, q.y); c.scale(f === 1 ? -1 : 1, f === 2 ? -1 : 1); c.fillStyle = col; c.font = F(s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 3); c.restore(); }
function s3(V, d, dt, idle) {
  const t = TI(), am = amb(), i = d && /^c\d$/.test(d.n) ? +d.n[1] : -1; tag('mr', at(-MW / 2 + .5, MH + .1, 0), 'name', '거울', -36);
  if (am) { CAR.visible = true; go3(CAR, VP.x, 0, VP.z, 11, dt); CAR.st.visible = S.st >= 0; if (S.st >= 0 && CAR.st.material.map !== TXS[S.st]) { CAR.st.material.map = TXS[S.st]; CAR.st.material.needsUpdate = true; } }
  else { LC.visible = true; LC.ring.visible = !!(idle && S.gu >= 0 && !(t === 'lt' && S.face)); go3(LC, CP.x, 0, CP.z, 11, dt); const dr = d && d.n === 'card' ? A.dr || 0 : null, f = dr === null ? S.face : S.face ? 1 - dr : dr; if (Math.abs(A.f - f) > .003) live = .15; A.f = damp(A.f, f, dr === null ? 9 : 30, dt); LC.rot.rotation.y = A.f * Math.PI; if (LC.f.material.map !== TXL[S.lt]) { LC.f.material.map = TXL[S.lt]; LC.f.material.needsUpdate = true; } if (S.gu >= 0 && !S.face && !d) tag('tn', at(CP.x, 0, CP.z), 'name', '↔ 돌리기', 22); }
  const X = (j) => (t === 'gu' ? [LT[0], j] : t === 'lt' ? [LT[j], 0] : ['구급차', j, '#C22B1B', 34]);
  if (t && !window.__stage?.hush) { V.back = (c) => { if (t === 'gu') slot(c, qS(), i >= 0); for (let j = 0; j < 3; j++) if (j !== i && !(t === 'lt' && j === S.lt)) gcard(c, qH(j), ...X(j)); }; if (i >= 0) V.front = (c) => gcard(c, { ...qH(i), x: d.x, y: d.y }, ...X(i)); if (t === 'gu') tag('sl', { x: qS().x, y: qS().y }, 'name', '나의 예상', -12); }
  if (am && S.st >= 0 && i < 0) { const b = V.back, q = { x: 112, y: W.H - (tall() ? 190 : 66), w: 164, h: 62 }; V.back = (c) => { if (b) b(c); gcard(c, q, '구급차', S.st, '#C22B1B', 34, 0); }; tag('fs', { x: q.x, y: q.y }, 'name', '구급차 앞에 쓴 글자', -66); }
  if (!t && S.gu >= 0 && !S.seen.length) { V.back = (c) => gcard(c, { x: 92, y: W.H - (tall() ? 90 : 76), w: 118, h: 96 }, LT[0], S.gu, '#1E2B28', 58, 0); tag('my', { x: 92, y: W.H - (tall() ? 90 : 76) }, 'name', '나의 예상', -84); }
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, bestX, pos: { w: (x, y, z) => at(x, y, z), bl: blp, gr, red: () => at(S.a[0], .5, S.a[1]), im: (k) => at(S.a[0], .5 * SZ[k], -S.a[1]), dot: () => at(S.bx, HH), dx: (x) => at(x, HH), gh: () => p3(GP()), ap: () => p3(IM), eye: (x) => at(x ?? S.ex, HH, EZ), qH, qS, cd: (x = 0) => { const p = at(CP.x, 1.1, CP.z); return { x: p.x + x * lab.u, y: p.y }; }, car: () => at(VP.x, .9, CZ) } };   // 자동 점검용
