// 다양한 거울과 렌즈 — ① 볼록 거울과 오목 거울 ② 볼록 렌즈와 오목 렌즈 ③ 정체 찾기·쓰임 (A안, 3D 실험대 + 관찰자에게 보이는 모습)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rbox, glassMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const UC = 7, X0 = -1.2, AY = 1.35, RR = 1.07, FC = 10, EC = '#E5532D', YE = 0xF2B138;   // 길이 1 = 7 cm, 거울·렌즈 자리, 가운데 높이, 반지름, 빛이 모이는 점까지의 거리(cm)
const EL = { cvxM: { n: '볼록 거울', f: -FC, m: 1 }, ccvM: { n: '오목 거울', f: FC, m: 1 }, cvxL: { n: '볼록 렌즈', f: FC }, ccvL: { n: '오목 렌즈', f: -FC } }, EK = Object.keys(EL), PAIR = { g1: ['cvxM', 'ccvM'], g2: ['cvxL', 'ccvL'] };
const ZN = ['가까이', '멀리', '매우 멀리'], ZD = [5, 15, 30], zone = (d, k) => { const c = EL[k].f > 0; return c ? (d < 8.5 ? 0 : d < 11.5 ? -1 : d < 19.5 ? 1 : d >= 24.5 ? 2 : -1) : d < 10.5 ? 0 : d < 19.5 ? 1 : 2; };
const mag = (k, d) => EL[k].f / (EL[k].f - d), word = (k, z) => { const m = mag(k, ZD[z]); return [Math.abs(m) > 1.005 ? '크다' : '작다', m > 0 ? '바로' : '거꾸로']; };
const QZ = {
  mq: { t: ['가까우면 크고, 멀면 거꾸로 선다', '늘 작고 바로 선다', '늘 크고 바로 선다'], a: 1, w: ['그런 상이 보인 것은 어느 거울이었나요?', '', '표에서 볼록 거울 줄의 크기를 봐요'] },
  lq: { t: ['볼록 거울', '오목 거울', '평면거울'], a: 1, w: ['볼록 거울의 상은 뒤집힌 적이 있었나요?', '', '평면거울의 상은 늘 물체와 크기가 같아요'] },
  s1: { t: ['볼록 거울', '오목 거울', '평면거울'], w: ['볼록 거울이라면 상이 늘 작고 바로 서요. 인형을 옮기며 다시 봐요', '오목 거울이라면 가까이에서 상이 크게 보여요. 인형을 가까이 옮겨 봐요', '평면거울이라면 상의 크기가 늘 물체와 같아요'] },
  s2: { t: ['볼록 렌즈', '평평한 유리', '오목 렌즈'], w: ['볼록 렌즈라면 멀리서 상이 거꾸로 서요. 인형을 멀리 옮겨 봐요', '평평한 유리라면 인형이 원래 크기로 보여요', '오목 렌즈라면 상이 늘 작고 바로 서요. 인형을 옮기며 다시 봐요'] },
};
const USE = [['먼 곳을 보는', '근시용 안경', 'ccvL'], ['얼굴을 크게 보는', '화장 거울', 'ccvM'], ['글자를 크게 보는', '돋보기', 'cvxL'], ['넓은 곳을 비추는', '도로 거울', 'cvxM']];
const UW = { cvxM: '볼록 거울은 상이 작아서 넓은 곳이 한눈에 들어와요', ccvM: '오목 거울은 가까운 물체가 크게 보여요', cvxL: '볼록 렌즈는 가까운 물체가 크게 보여요', ccvL: '오목 렌즈는 빛을 퍼뜨리고, 상이 작게 보여요' };
const fresh = () => ({ g: 'g1', k: null, d: 28, ob: {}, lt: 0, bm: {}, mq: -1, lq: -1, my: 0, s1: -1, s2: -1, r: [0, 1].map(() => +(Math.random() < .5)), us: {} });
/* k: 받침대에 세운 것, d: 인형까지의 거리(cm), ob: 종류 → [가까이, 멀리, 매우 멀리]를 본 적, lt: 나란한 빛 비추는 중, bm: 나란한 빛을 본 종류, my: 맞힌 정체 수, us: 쓰임 자리(종류 → 1), q*: 카드 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, d: null, sh: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), dx = (d = S.d) => X0 + d / UC;
const BOXED = [['cvxM', 'ccvM'], ['cvxL', 'ccvL']], ansOf = (q) => (q === 's1' ? S.r[0] : q === 's2' ? S.r[1] * 2 : QZ[q].a);   // 상자 속은 무작위(r)
const cur = () => (S.g === 'g3' ? (S.my < 2 ? BOXED[S.my][S.r[S.my]] : null) : S.k);

/* ───────── 물체 ───────── */
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const ring = (g, r) => { const h = mesh(new THREE.RingGeometry(r, r + .07, 44), new THREE.MeshBasicMaterial({ color: YE, toneMapped: false }), 0, .02); h.rotation.x = -Math.PI / 2; g.ring = h; g.add(h); return g; }, tool = (g) => { g.p = new V3(); g.fresh = true; return lab.add(g); };
/* 레일과 거리 띠 */
const RAIL = lab.add(new THREE.Group()); { const m = mat(0x8E9BA0, { metalness: .6, roughness: .35 }), L = 7.6; for (const z of [-.2, .2]) { const e = mesh(new THREE.CylinderGeometry(.05, .05, L + 3.4, 14), m, X0 + L / 2 - 1.7, .1, z); e.rotation.z = Math.PI / 2; RAIL.add(e); } sh(RAIL);
  const t = tex(1400, 150, (c, w, h) => { c.fillStyle = '#F7FAF8'; c.fillRect(0, 0, w, h); const X = (d) => d / 42 * w; [[0, 9, '#BFE3D3'], [11, 19.5, '#BBD9F0'], [24.5, 42, '#D9CDEE']].forEach(([a, b, k]) => { c.fillStyle = k; c.fillRect(X(a), 0, X(b) - X(a), 60); }); c.fillStyle = c.strokeStyle = '#2B3A36'; c.textAlign = 'center'; for (let d = 0; d <= 40; d++) { c.fillRect(X(d) - 1.5, 60, 3, d % 5 ? 14 : 28); if (d && d % 10 === 0) { c.font = '700 44px "IBM Plex Sans KR", sans-serif'; c.fillText(d, X(d), 134); } } }); RAIL.t = t;
  const p = mesh(new THREE.PlaneGeometry(42 / UC, .62), new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), X0 + 21 / UC, .012, .68); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; RAIL.add(p); }
/* 거울·렌즈(가운데가 AY, +x 쪽이 인형을 봄) */
const PF = (f, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const r = RR * i / n; return [r, f(r * r / RR / RR)]; }), HOLD = mat(0x54656B, { metalness: .5, roughness: .4 });
const elem = (k) => { const g = new THREE.Group(), s = new THREE.Group(), mm = new THREE.MeshPhysicalMaterial({ color: 0xF3F8FA, metalness: 1, roughness: .035, envMapIntensity: 1.7, side: THREE.DoubleSide }), bk = mat(0x3D4A50, { roughness: .6, side: THREE.DoubleSide }), gl = glassMat({ min: .22, color: 0xDDF1FA, side: THREE.DoubleSide });
  if (EL[k].m) { const b = k === 'cvxM' ? (u) => .3 * (1 - u) : (u) => .3 * u; s.add(mesh(lathe(PF(b)), mm), mesh(lathe(PF((u) => b(u) - .05)), bk)); } else if (k === 'cvxL') s.add(mesh(lathe([...PF((u) => -.27 * (1 - u)), ...PF((u) => .27 * (1 - u)).reverse()]), gl)); else s.add(mesh(lathe([...PF((u) => -.05 - .24 * u), ...PF((u) => .05 + .24 * u).reverse()]), gl));
  s.rotation.z = -Math.PI / 2; s.position.y = AY; const w = k === 'ccvL' ? .6 : k === 'ccvM' ? .12 : .1, rm = mesh(lathe([[RR, -w / 2], [RR + .07, -w / 2], [RR + .07, w / 2], [RR, w / 2], [RR, -w / 2]]), HOLD); rm.position.y = k === 'ccvM' ? .28 : k === 'cvxM' ? -.02 : 0; s.add(rm);
  g.add(s, mesh(new THREE.CylinderGeometry(.05, .05, .3, 14), HOLD, k === 'ccvM' ? .26 : 0, .17), mesh(new THREE.CylinderGeometry(.34, .4, .08, 34), HOLD, .05, .04), blob(.5)); sh(g); s.traverse((m) => { if (m.material === gl) m.castShadow = false; }); return tool(ring(g, .52)); };
const EO = Object.fromEntries(EK.map((k) => [k, elem(k)]));
/* 인형: 한 손에 깃발을 든 펭귄. 왼쪽(-x)의 거울·렌즈를 봄. 키 6.6 cm */
const doll = () => { const g = new THREE.Group(), b = mat(0x2C3E50, { roughness: .5 }), w = mat(0xFFFFFF, { roughness: .6 }), o = mat(0xF08A2B, { roughness: .5 }), r = mat(0xE0452F, { roughness: .6, side: THREE.DoubleSide }), S_ = (R, m, x, y, z, a = 1, c = 1, d = 1) => { const e = mesh(new THREE.SphereGeometry(R, 30, 22), m, x, y, z); e.scale.set(a, c, d); g.add(e); return e; };
  S_(.3, b, 0, -.1, 0, .86, 1.12, .94); S_(.25, w, -.09, -.13, 0, .74, 1.1, .82); S_(.215, b, 0, .26, 0); S_(.15, w, -.1, .25, -.075, .75, .95, .75); S_(.15, w, -.1, .25, .075, .75, .95, .75); for (const z of [-1, 1]) { S_(.032, mat(0x111111, { roughness: .1 }), -.208, .285, z * .078); S_(.1, o, -.1, -.425, z * .13, 1.35, .45, .9); } const k = mesh(new THREE.ConeGeometry(.05, .13, 14), o, -.26, .21); k.rotation.z = Math.PI / 2; g.add(k); const a1 = S_(.16, b, 0, -.02, -.29, .5, 1.15, .32); a1.rotation.x = -.35; const a2 = S_(.16, b, -.03, .08, .3, .5, 1.05, .32); a2.rotation.x = 2.2;
  g.add(mesh(new THREE.CylinderGeometry(.013, .013, .62, 8), mat(0x8A6A3F), -.05, .17, .4)); const f = mesh(new THREE.PlaneGeometry(.24, .17), r, -.05, .385, .53); f.rotation.y = Math.PI / 2; g.add(f); return sh(g); };
const DOLL = (() => { const g = new THREE.Group(), d = doll(); d.position.y = AY; g.add(d, mesh(new THREE.CylinderGeometry(.05, .05, AY - .55, 14), HOLD, 0, (AY - .45) / 2), mesh(new THREE.CylinderGeometry(.2, .2, .05, 28), HOLD, 0, AY - .48), mesh(new THREE.BoxGeometry(.5, .12, .66), HOLD, 0, .14), blob(.42)); sh(g); return tool(ring(g, .5)); })(); DOLL.ring.position.y = .22;
/* 빛 상자: 나란한 빛 */
const BOX = (() => { const g = new THREE.Group(), b = rbox(.55, 1.7, .7, .06, mat(0x33444A, { roughness: .5 })); b.position.y = AY - .85; g.add(b); g.sl = []; for (const y of [-.7, -.35, 0, .35, .7]) { const s = mesh(new THREE.BoxGeometry(.03, .06, .34), new THREE.MeshStandardMaterial({ color: 0xFFD7C8, emissive: 0xFF5A36, emissiveIntensity: 0 }), -.32, AY + y); g.sl.push(s); g.add(s); } g.add(mesh(new THREE.CylinderGeometry(.09, .09, AY - .8, 14), HOLD, 0, (AY - .8) / 2), mesh(new THREE.CylinderGeometry(.36, .4, .08, 34), HOLD, 0, .04), blob(.5)); sh(g); return tool(ring(g, .55)); })();
/* 가린 상자 */
const HIDE = (() => { const t = tex(256, 256, (c, w, h) => { c.fillStyle = '#2C7A63'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 170px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', w / 2, h / 2 + 8); }), m = mat(0x2C7A63, { roughness: .7 }), g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(.9, 2.5, 2.4), [m, m, m, m, new THREE.MeshStandardMaterial({ map: t, roughness: .7 }), m], 0, 1.27), blob(1.1)); return tool(sh(g)); })();

/* ───────── 관찰자에게 보이는 모습(작은 창): 화소마다 눈에서 나간 빛을 거울·렌즈에서 꺾어 인형·탁자·벽을 찾음(얇은 렌즈 모형) ───────── */
const RT = new THREE.WebGLRenderTarget(512, 512, { samples: 4, type: THREE.HalfFloatType });
{ const s = new THREE.Scene(), d = doll(), c = new THREE.OrthographicCamera(-4.4 / UC, 4.4 / UC, 4.4 / UC, -4.4 / UC, .1, 10), l = new THREE.DirectionalLight(0xffffff, 2.4); d.position.y = .01; s.add(d); l.position.set(-4, 4, 3); s.add(l, new THREE.HemisphereLight(0xffffff, 0xBFAE94, 1.6)); s.environment = lab.scene.environment; s.environmentIntensity = .4; c.position.set(-4, 0, 0); c.lookAt(0, 0, 0); const R = lab.R; R.setRenderTarget(RT); R.setClearColor(0, 0); R.clear(); R.render(s, c); R.setRenderTarget(null); }
const VU = { uD: { value: 5 }, uF: { value: 1e9 }, uM: { value: 0 }, uOn: { value: 0 }, uObj: { value: 1 }, uB: { value: 0 }, uH: { value: new THREE.Vector2(14, 9) }, tD: { value: RT.texture } }, VS = new THREE.Scene(), VC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
VS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: VU, depthTest: false, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
uniform float uD, uF, uM, uOn, uObj, uB; uniform vec2 uH; uniform sampler2D tD; varying vec2 v; const float E = 150., R = 7.5, T = 10.5;
vec4 dl(vec2 q) { q.y += .0; vec2 t = q / 8.8 + .5; if (t.x < 0. || t.y < 0. || t.x > 1. || t.y > 1.) return vec4(0.); return texture2D(tD, vec2(t.x, t.y)); }
vec3 room(vec2 P, vec2 s, float m) { float D = 130.; if (s.y < -1e-4) { float t = (-T - P.y) / s.y; if (t > 0. && t < D) { float x = P.x + s.x * t; float w = fract(t / 16.); vec3 c = mix(vec3(.62, .43, .25), vec3(.68, .49, .3), step(.5, fract(t / 32.))); return c * (.9 + .1 * smoothstep(0., .06, w)) * mix(1., .86, t / D); } }
  vec2 q = P + s * D; vec3 c = mix(vec3(.6, .74, .72), vec3(.78, .88, .85), clamp(q.y / 80. + .5, 0., 1.)); vec2 b = abs(q - vec2(-46., 24.)); if (max(b.x / 22., b.y / 18.) < 1.) c = vec3(.93, .98, 1.); if (max(b.x / 22., b.y / 18.) < 1. && (b.x < 1.2 || b.y < 1.2)) c = vec3(.7, .76, .76); b = abs(q - vec2(48., 6.)); if (b.x < 24. && b.y < 1.5) c = vec3(.5, .37, .24); return c; }
vec3 see(vec2 P, float bend) { vec2 s = P / E; if (bend > 0.) s -= P / uF; vec2 Q = P + s * uD; vec3 c = room(P, s, 0.); if (uObj > .5) { vec4 o = dl(vec2(uM > .5 ? -Q.x : Q.x, Q.y)); c = mix(c, o.rgb / max(o.a, .001), o.a); } return c; }
void main() { vec2 P = v * uH; float r = length(P); vec3 c;
  if (uOn > .5 && r < R) { c = vec3(0.); float n = 0.; for (int i = 0; i < 16; i++) { float a = float(i) * 2.399, k = sqrt((float(i) + .5) / 16.) * uB; vec2 q = P + vec2(cos(a), sin(a)) * k; c += see(q, 1.); n += 1.; } c /= n; c *= uM > .5 ? vec3(.95, .98, 1.) : vec3(.97, 1., 1.); c = mix(c, vec3(1.), .16 * smoothstep(R * .8, R, r)); }
  else if (uM > .5 || uOn < .5) c = room(P, P / E, 0.); else c = see(P, 0.);
  if (uOn > .5) { float e = smoothstep(.0, .12, r - R) * (1. - smoothstep(.5, .62, r - R)); c = mix(c, vec3(.09, .13, .15), e); }
  vec2 q = P - vec2(11.4, -1.2); if (uObj > .5 && uOn > .5) { vec2 z = abs(q) - vec2(2.35, 4.4); if (max(z.x, z.y) < 0.) { c = mix(c, vec3(.96, .98, .97), .82); vec4 o = dl(vec2(uM > .5 ? -q.x : q.x, q.y)); c = mix(c, o.rgb / max(o.a, .001), o.a); } }
  gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })));
const pipOn = () => !(S.g === 'g3' && S.my >= 2), pip = () => { const T = tall(), w = T ? 430 : clamp(W.W * .3, 330, 430), h = w / 14 * 9; return { x: W.W - w - 18, y: W.top + (T ? 10 : 8), w, h }; };
lab.after = (R) => { if (!pipOn()) return; const p = pip(), k = cur(); VU.uOn.value = k ? 1 : 0; VU.uM.value = k && EL[k].m ? 1 : 0; VU.uF.value = k ? EL[k].f : 1e9; VU.uD.value = Math.max(.5, (A.d ?? S.d)); VU.uObj.value = S.lt ? 0 : 1; const m = k ? Math.abs(1 / (1 + VU.uD.value / 150 - VU.uD.value / VU.uF.value)) : 1; VU.uB.value = clamp((m - 4) / 8, 0, 1) * 2.6; R.setScissorTest(true); R.setScissor(p.x, W.H - p.y - p.h, p.w, p.h); R.setViewport(p.x, W.H - p.y - p.h, p.w, p.h); R.render(VS, VC); R.setScissorTest(false); R.setViewport(0, 0, W.W, W.H); };

/* ───────── 자리·화면 틀 ───────── */
const all = (k) => S.ob[k] && S.ob[k].filter(Boolean).length === 3, both = () => PAIR[S.g] && PAIR[S.g].every(all), lit2 = () => PAIR[S.g] && PAIR[S.g].every((k) => S.bm[k]);
const shelf = (k) => { const i = PAIR[S.g] ? PAIR[S.g].indexOf(k) : 0; return tall() ? { x: -.5 + i * 2.6, z: 5.4 } : { x: -4.55 + i * 1.75, z: 1.75 - i * .1 }; }, bxH = () => (tall() ? { x: 4.5, z: 5.4 } : { x: 4.75, z: 1.75 }), bxO = { x: X0 + 44 / UC, z: 0 }, row = (i) => (tall() ? { x: i % 2 ? 1.7 : -1.7, z: i < 2 ? -2.4 : 2.5 } : { x: -4.2 + i * 2.8, z: 0 });
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' && both() && lit2() && S.mq !== QZ.mq.a ? ['mq', 'mq'] : S.g === 'g2' && both() && lit2() && S.lq !== QZ.lq.a ? ['lq', 'lq'] : S.g === 'g3' && S.my < 2 ? (S.my ? ['s2', 's2'] : ['s1', 's1']) : null), useOn = () => S.g === 'g3' && S.my >= 2;
const qH = (i) => { if (useOn()) { const w = tall() ? 330 : 270; return tall() ? { x: W.W / 2 + (i % 2 - .5) * 350, y: W.H - 122 + (i > 1) * 74, w, h: 60 } : { x: W.W / 2 + (i - 1.5) * (w + 14), y: W.H - 46, w, h: 58 }; } const w = tall() ? 440 : 350; return tall() ? { x: W.W / 2, y: W.H - 178 + i * 64, w, h: 52 } : { x: W.W / 2 + (i - 1) * (w + 16), y: W.H - 40, w, h: 52 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 70 } : { ...qH(1), y: qH(1).y - 64 });
const done = { g1: () => S.mq === QZ.mq.a, g2: () => S.lq === QZ.lq.a, g3: () => USE.every((u) => S.us[u[2]]) };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), p = pip(), b = Q() ? (T ? 290 : 146) : useOn() ? (T ? 180 : 96) : T ? 24 : 10, F_ = (f, y0, a) => lab.frame(f, { x: 8, y: y0, w: w - 16, h: h - y0 - b }, { snap, pitch: a });
  if (useOn()) return F_(T ? { x: 0, y: 1, z: 0, w: 7.6, h: 7.2 } : { x: 0, y: 1.25, z: 0, w: 11.6, h: 3.7 }, t + (T ? 40 : 10), T ? .7 : .24);
  if (Q()) return F_(T ? { x: 1.7, y: 1, z: 0, w: 7.6, h: 3.4 } : { x: 1.7, y: .98, z: 0, w: 9, h: 3.3 }, p.y + p.h + (T ? 60 : -40), .3);
  F_(T ? { x: 1, y: .55, z: 2.2, w: 9.6, h: 6.4 } : { x: .25, y: .6, z: .3, w: 12, h: 4.4 }, p.y + p.h + (T ? 44 : -6), T ? .42 : .3);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), pc = () => { const p = pip(); return { x: p.x + p.w / 2, y: p.y + p.h / 2 }; }, elP = (k) => (S.k === k ? at(X0, AY, 0) : at(shelf(k).x, AY, shelf(k).z)), dP = (d = S.d) => at(dx(d), AY, 0), bP = () => (S.lt ? at(bxO.x, AY, 0) : at(bxH().x, AY, bxH().z));
const obs = (k) => () => (S.lt ? H(bP, () => at(bxH().x, AY, bxH().z), '먼저 빛 상자를 옆으로 치워요') : S.k !== k ? H(() => elP(k), () => at(X0, AY), `${EL[k].n}${k[3] === 'M' ? '을' : '를'} 레일의 빈자리로 끌어요`) : H(() => dP(), () => dP(ZD[(S.ob[k] || []).findIndex ? [0, 1, 2].find((z) => !(S.ob[k] || [])[z]) : 0]), '인형을 끌어 색이 다른 세 곳에 놓아요'));
const beamH = () => (!S.lt ? H(bP, () => at(bxO.x, AY, 0), '빛 상자를 레일 끝에 놓아요') : (() => { const k = PAIR[S.g].find((q) => !S.bm[q]) || PAIR[S.g][0]; return H(() => elP(k), () => at(X0, AY), '다른 것으로 바꿔 빛의 길을 견주어 봐요'); })()), sol = () => H(() => dP(), () => dP(S.d > 12 ? 5 : 30), '인형을 가까이, 또 멀리 옮기며 작은 창을 봐요');
const T3 = '가까이, 멀리, 매우 멀리 옮기며 상을 살펴보세요';
const MISSIONS = [
  { id: 'cvxM', tab: 'g1', label: '볼록거울', text: `볼록 거울을 레일에 세우고, 인형을 ${T3}`, ok: () => !!all('cvxM'), hint: obs('cvxM') },
  { id: 'ccvM', tab: 'g1', label: '오목거울', text: `오목 거울로 바꾸고, 인형을 ${T3}`, ok: () => !!all('ccvM'), hint: obs('ccvM') },
  { id: 'beamM', tab: 'g1', label: '거울과빛', text: '빛 상자를 레일 끝에 놓아, 나란한 빛이 두 거울에서 어떻게 반사되는지 보세요', ok: () => !!(S.bm.cvxM && S.bm.ccvM), hint: beamH },
  { id: 'mq', tab: 'g1', label: '볼록거울상', text: '볼록 거울에 생긴 상은 어떤 특징이 있었나요? 카드를 놓아 보세요', ok: () => S.mq === QZ.mq.a, hint: () => look(() => tbP(), '표에서 볼록 거울 줄을 봐요') },
  { id: 'cvxL', tab: 'g2', label: '볼록렌즈', text: `볼록 렌즈를 레일에 세우고, 인형을 ${T3}`, ok: () => !!all('cvxL'), hint: obs('cvxL') },
  { id: 'ccvL', tab: 'g2', label: '오목렌즈', text: `오목 렌즈로 바꾸고, 인형을 ${T3}`, ok: () => !!all('ccvL'), hint: obs('ccvL') },
  { id: 'beamL', tab: 'g2', label: '렌즈와빛', text: '빛 상자를 레일 끝에 놓아, 나란한 빛이 두 렌즈를 지나 어떻게 나아가는지 보세요', ok: () => !!(S.bm.cvxL && S.bm.ccvL), hint: beamH },
  { id: 'lq', tab: 'g2', label: '닮은거울', text: '볼록 렌즈처럼 상이 바뀌는 거울은 무엇이었나요? 카드를 놓아 보세요', ok: () => S.lq === QZ.lq.a, hint: () => look(() => tbP(), '표에서 볼록 렌즈와 상의 특징이 같은 거울을 찾아요') },
  { id: 'solve1', tab: 'g3', label: '정체찾기1', text: '상자 속에 거울이 있어요. 인형을 옮기며 작은 창을 보고, 어떤 거울인지 카드를 놓아 보세요', ok: () => S.my >= 1, hint: sol },
  { id: 'solve2', tab: 'g3', label: '정체찾기2', text: '이번에는 렌즈 자리예요. 인형을 옮기며 작은 창을 보고, 무엇인지 카드를 놓아 보세요', ok: () => S.my >= 2, hint: sol },
  { id: 'use', tab: 'g3', label: '쓰임찾기', text: '생활용품 카드를 알맞은 거울과 렌즈에 놓아 보세요', ok: () => done.g3(), hint: () => { const i = USE.findIndex((u) => !S.us[u[2]]); return look(() => qH(Math.max(0, i)), '크게 보아야 하는지, 넓게 보아야 하는지 생각해 봐요'); } },
];
const GROUPS = [{ id: 'g1', tab: '1 볼록 거울과 오목 거울', name: '두 거울의 상 견주기' }, { id: 'g2', tab: '2 볼록 렌즈와 오목 렌즈', name: '두 렌즈의 상 견주기' }, { id: 'g3', tab: '3 정체와 쓰임', name: '정체와 쓰임 찾기' }];
const shell = new StageShell({
  unit: '22-2-3-1-02', title: '다양한 거울과 렌즈', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ observed: EK.filter((k) => S.ob[k]).map((k) => `${EL[k].n} ${S.ob[k].filter(Boolean).length}/3`).join(', '), beams: EK.filter((k) => S.bm[k]).length, uses: Object.keys(S.us).length }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) { const k = cur(), z = k ? zone(S.d, k) : -1, m = k ? mag(k, S.d) : 0, hid = S.g === 'g3'; window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, elementName: hid || !k ? '' : EL[k].n, objectDistCm: Math.round(S.d), zone: k ? (z < 0 ? '흐림' : ZN[z]) : '', imageSize: !k || S.lt || z < 0 ? '' : Math.abs(m) > 1.005 ? 'larger' : 'smaller', imageOrientation: !k || S.lt || z < 0 ? '' : m > 0 ? 'upright' : 'inverted', parallelBeamOn: !!S.lt, beamViewed: EK.filter((q) => S.bm[q]).map((q) => EL[q].n).join(', '), observedCount: EK.reduce((a, q) => a + (S.ob[q] || []).filter(Boolean).length, 0), mysterySolved: S.my, uses: Object.keys(S.us).length }); }
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; S.lt = 0; S.k = null; S.d = 28; if (PAIR[g] && done[g]()) S.k = PAIR[g][0]; enter(); }
function enter() { lab.y0 = S.g === 'g3' && S.my >= 2 ? 0 : .34; W.size(); lab.home(); A = fr(); A.d = S.d; frame(true); [...Object.values(EO), DOLL, BOX, HIDE].forEach((m) => { m.fresh = true; }); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '볼록 거울의 상은 <b>늘 작고 바로</b> 서요. 오목 거울의 상은 <b>가까우면 크고 바로</b>, <b>멀면 거꾸로</b> 서요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '빛을 <b>모으는</b> 볼록 렌즈와 오목 거울, 빛을 <b>퍼뜨리는</b> 오목 렌즈와 볼록 거울은 상의 특징이 서로 닮았어요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '거울과 렌즈는 상의 특징에 맞게 써요. <b>넓게</b> 볼 때는 볼록 거울, <b>크게</b> 볼 때는 오목 거울과 볼록 렌즈, 먼 곳을 보는 근시용 안경에는 오목 렌즈를 써요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 200, W.W - 200), Math.max(p.y, W.top + 60), t, ms); }, tbP = () => (tall() ? { x: 150, y: W.top + 120 } : { x: 210, y: W.top + 90 });

/* ───────── 사건 ───────── */
const upP = () => { const p = at(dx(), AY + RR + .08); return { x: p.x, y: p.y - 78 }; };
function seeIt() { const k = S.k; if (!k || S.lt || S.g === 'g3') return; const z = zone(S.d, k); if (z < 0) { hi(upP(), S.d >= 19.5 ? '상의 크기가 인형과 비슷해요. 조금 더 옮겨 봐요' : '상이 흐려서 알아보기 어려워요. 다른 곳에 놓아 봐요', 2600); return; } const o = S.ob[k] || (S.ob[k] = [0, 0, 0]); if (!o[z]) { o[z] = 1; sound.ding(); } }
function mount(k) { if (S.k === k) return; S.k = k; sound.tap(); if (S.lt) beam(); }
function beam() { if (S.lt && S.k && !S.bm[S.k]) { S.bm[S.k] = 1; sound.chime(); A.t = 0; } }
function light(o) { S.lt = o ? 1 : 0; sound.tick?.(); if (o) { if (!S.k) S.k = PAIR[S.g][0]; beam(); } }
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i === ansOf(q)) { S[s] = i; shell.clearBubbles(); sound.chime(); S.lt = 0; if (q[0] === 's') { S.my++; S.d = 28; if (S.my > 1) { lab.y0 = 0; lab.home(); } hi({ x: W.W / 2, y: qS().y - (tall() ? 6 : 0) }, `맞아요! 상자 속에는 ${Z.t[i]}${Z.t[i].endsWith('울') ? '이' : '가'} 있었어요`, 3000); } } else { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 70 }, Z.w[i], 3400); } }
const uP = (j) => { const p = at(row(j).x, AY + RR + .1, row(j).z); return { x: p.x, y: p.y - 78 }; };
function use(i, k) { const u = USE[i]; if (u[2] === k) { S.us[k] = 1; sound.ding(); const j = EK.indexOf(k); hi(uP(j), UW[k], 3000); } else { wrong(); const j = EK.indexOf(k); hi(uP(j), UW[k] + '. 이 물건에 맞을까요?', 3200); } }

/* ───────── 끌기 ───────── */
const dolOn = () => pipOn() && !S.lt && !!cur(), bxOn = () => PAIR[S.g] && both() && !Q(), elOn = () => PAIR[S.g] && !Q();
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), o = (a) => a.find(Boolean) || null, r = Math.max(44, lab.u * .8);
  if (Q() || useOn()) for (let i = 0; i < (useOn() ? 4 : 3); i++) { if (useOn() && S.us[USE[i][2]]) continue; const q = qH(i); if (Math.abs(x - q.x) < q.w / 2 + 4 && Math.abs(y - q.y) < q.h / 2 + 4) return { n: 'c' + i, x: q.x, y: q.y }; }
  if (useOn()) return null; return o([dolOn() && it('doll', dP(), r), dolOn() && it('doll', at(dx(), .4), 40), bxOn() && it('box', bP(), r), ...(elOn() ? PAIR[S.g].map((k) => it('e' + k, elP(k), r * 1.1)) : [])]);
}
function move(d) { live = .3; if (d.n === 'doll') { const v = (lab.pick(d.x, d.y, 0).x - X0) * UC, n = clamp(v, 2.5, 40); if (Math.round(n) !== Math.round(S.d)) sound.tick?.(); S.d = n; } }
function drop(d, cancel) {
  const n = d.n, D = (p, r) => Math.hypot(d.x - p.x, d.y - p.y) < r; if (n === 'doll') { S.d = Math.round(S.d); if (!cancel) seeIt(); talk(); push(); return; } if (cancel) { talk(); return; }
  if (/^c\d$/.test(n)) { const i = +n[1]; if (useOn()) { const j = [0, 1, 2, 3].find((q) => D(at(row(q).x, AY, row(q).z), lab.u * 1.25)); if (j !== undefined) use(i, EK[j]); } else { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 54) quiz(i); } }
  else if (n === 'box') { const p = lab.pick(d.x, d.y, 0).x; light(D(at(bxO.x, AY, 0), lab.u * 1.5) || (p > X0 + 2 && Math.abs(d.y - at(0, AY).y) < lab.u * .9 && !D(at(bxH().x, AY, bxH().z), lab.u * .8))); }
  else if (n[0] === 'e') { const k = n.slice(1); if (D(at(X0, AY), lab.u * 1.7)) mount(k); else if (S.k === k && !S.lt) S.k = null; }
  talk(); push();
}
function key() {
  if (useOn()) { const i = USE.findIndex((u) => !S.us[u[2]]); if (i >= 0) use(i, USE[i][2]); }
  else if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (PAIR[S.g] && !done[S.g]()) { const k = PAIR[S.g].find((q) => !all(q)); if (k) { if (S.k !== k) mount(k); else { S.d = ZD[[0, 1, 2].find((z) => !(S.ob[k] || [])[z])]; seeIt(); } } else if (!S.lt) light(1); else mount(PAIR[S.g].find((q) => !S.bm[q])); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
W.onTick = (dt) => { dt *= TS; const V = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); A.t += dt; scene(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
const line = (c, L, col, w, dash) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [a, b] of [['rgba(255,255,255,.9)', w + 3], [col, w]]) { c.setLineDash(dash || []); c.strokeStyle = a; c.lineWidth = b; c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); } c.setLineDash([]); };
const head = (c, a, b, f, col) => { const q = Math.atan2(b.y - a.y, b.x - a.x), x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(q) * 11, y + Math.sin(q) * 11); for (const s of [2.5, -2.5]) c.lineTo(x + Math.cos(q + s) * 12, y + Math.sin(q + s) * 12); c.closePath(); c.stroke(); c.fill(); };
function scene(V, d, dt) {
  const g = S.g, idle = !shell.locked && !d, u = useOn(), k = cur(), hd = (n) => d && d.n === n; [...Object.values(EO), DOLL, BOX, HIDE].forEach((m) => { m.visible = false; }); RAIL.visible = !u;
  A.d = damp(A.d ?? S.d, S.d, hd('doll') ? 40 : 7, dt); if (Math.abs(A.d - S.d) > .01) live = .15;
  if (u) use3(V, d, dt); else {
    if (PAIR[g]) PAIR[g].forEach((e) => { const m = EO[e], on = S.k === e, s = shelf(e); m.visible = on || !Q(); m.rotation.y = 0; if (!m.visible) { m.fresh = true; return; } m.ring.visible = !!(idle && elOn() && !on); if (hd('e' + e)) { const r = lab.pick(d.x, d.y, on ? 0 : s.z * .5); go3(m, r.x, Math.max(0, r.y - AY), on ? 0 : s.z * .5, 28, dt); } else go3(m, on ? X0 : s.x, 0, on ? 0 : s.z, 11, dt); if (on && !hd('e' + e)) tag('n' + e, at(X0 - .5, AY + RR + .08, 0), 'name', EL[e].n, -32); else tag('n' + e, at(m.p.x, m.p.y, m.p.z + .4), 'name', EL[e].n, 12); });
    else { HIDE.visible = true; go3(HIDE, X0, 0, 0, 11, dt); }
    if (!S.lt && (k || g === 'g3')) { DOLL.visible = true; DOLL.ring.visible = !!(idle && dolOn()); DOLL.fresh = true; go3(DOLL, dx(A.d), 0, 0, 9, dt); { const z = zone(S.d, k); tag('dd', at(dx(A.d), AY + .62), 'name', `<b>${Math.round(S.d)} cm</b>${g === 'g3' ? '' : ' · ' + (z < 0 ? (S.d >= 19.5 ? '비슷한 크기' : '흐림') : ZN[z])}`, -30); } }
    if (PAIR[g] && !k && !S.lt) tag('sl', at(X0, .1, 0), 'name', '여기에 세워요', -20);
    if (bxOn() || S.lt) { BOX.visible = true; BOX.ring.visible = !!(idle && bxOn()); const p = S.lt ? bxO : bxH(); if (hd('box')) { const r = lab.pick(d.x, d.y, 1); go3(BOX, r.x, Math.max(0, r.y - AY), 1, 28, dt); } else go3(BOX, p.x, 0, p.z, 11, dt); BOX.sl.forEach((s) => { s.material.emissiveIntensity = S.lt ? 1.6 : .15; }); tag('bx', at(BOX.p.x, BOX.p.y, BOX.p.z + .4), 'name', '빛 상자', 14); }
    [5, 15, 30].forEach((q, i) => { if (!S.lt && k && !Q() && g !== 'g3') tag('z' + i, at(dx([4.5, 15.2, 31][i]), 0, 1.12), 'name', ZN[i], 0); });
    if (S.lt && k && !hd('e' + k)) { live = Math.max(live, .05); V.back = (c) => beams(c, k); tag('bm', at(X0 - .2, AY + RR + .08, 0), 'name', `<b style="color:#B93E1D">나란한 빛이 ${EL[k].m ? '반사된' : '굴절한'} 뒤 ${EL[k].f > 0 ? '한 점에 모여요' : '넓게 퍼져요'}</b>`, -72); }
    const p = pip(), b0 = V.back; V.back = (c) => { c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeRect(p.x, p.y, p.w, p.h); if (b0) b0(c); }; tag('ev', { x: p.x + p.w / 2, y: p.y + 6 }, 'name', S.lt ? '빛의 길은 레일에서 봐요' : `관찰자에게 보이는 모습`); if (k && !S.lt) tag('rs', { x: Math.min(p.x + p.w * (.5 + 11.4 / 28), p.x + p.w - 46), y: p.y + p.h * (.5 + 5.7 / 18) }, 'name', '실제 크기', 2);
    if (PAIR[g]) table();
  }
  const q = Q(), b1 = V.back; if (q) { const Z = QZ[q[0]], i = d && /^c\d$/.test(d.n) ? +d.n[1] : -1; V.back = (c) => { if (b1) b1(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; if (i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); }
}
/** 정리하기 표: 본 것만 채워짐 */
function table() { const L = S.g === 'g1' ? PAIR.g1 : Object.keys(S.ob).some((k) => EL[k].m) ? EK : PAIR.g2, td = 'padding:3px 7px;border-top:1px solid #D5DFDB;text-align:center;white-space:nowrap'; if (!L.some((k) => S.ob[k])) return; kit.label('tb', tall() ? 158 : 226, W.top + (tall() ? 60 : 14), 'name', `<table style="border-collapse:collapse;font-size:${tall() ? 12 : 14}px"><tr><th style="padding:2px 6px">상</th>${ZN.map((z) => `<th style="padding:2px 6px">${z}</th>`).join('')}</tr>${L.map((k) => `<tr><td style="${td}"><b>${EL[k].n}</b></td>${[0, 1, 2].map((z) => { if (!(S.ob[k] || [])[z]) return `<td style="${td}">·</td>`; const w = word(k, z); return `<td style="${td}"><span style="color:${w[0] === '크다' ? '#B93E1D' : '#2F5FB3'}">${w[0]}</span>${tall() ? '<br>' : ' · '}${w[1] === '거꾸로' ? '<b>거꾸로</b>' : '바로'}</td>`; }).join('')}</tr>`).join('')}</table>`); }
/** 나란한 빛: 모이거나 퍼지는 길 */
function beams(c, k) {
  const e = EL[k], f = FC / UC, cv_ = e.f > 0, H_ = [-.75, -.375, 0, .375, .75], P = (x, y) => at(x, AY + y, 0), xs = (y) => { const u = y * y / RR / RR; return X0 + (k === 'cvxM' ? .3 * (1 - u) : k === 'ccvM' ? .3 * u : 0); };
  for (const y of H_) { const x0 = xs(y), a = P(bxO.x - .34, y), b = P(x0, y); let q; if (e.m) { const L = cv_ ? 3.3 : 3.2, sx = cv_ ? X0 + f : X0 - f, sl = cv_ ? -y / (sx - x0) : y / (x0 - sx); q = P(x0 + L * (Math.abs(y) > .5 && !cv_ ? .62 : 1), y + sl * L * (Math.abs(y) > .5 && !cv_ ? .62 : 1)); } else { const L = cv_ ? 3 : 2.3, sl = (cv_ ? -1 : 1) * y / f; q = P(x0 - L, y + sl * L); }
    line(c, [a, b], '#F0906F', 2.5); line(c, [b, q], EC, 3); head(c, a, b, .4, '#F0906F'); head(c, b, q, cv_ ? .22 : .6, EC); const l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(q.x - b.x, q.y - b.y); for (let i = 0; i < 2; i++) { let u = ((A.t * .35 + i / 2) % 1) * (l1 + l2), A_ = a, B_ = b, l = l1; if (u > l1) { u -= l1; A_ = b; B_ = q; l = l2; } c.fillStyle = '#FFF9DC'; c.strokeStyle = EC; c.lineWidth = 2; c.beginPath(); c.arc(A_.x + (B_.x - A_.x) * u / l, A_.y + (B_.y - A_.y) * u / l, 5, 0, 7); c.fill(); c.stroke(); } }
  if (cv_) { const p = P(e.m ? X0 + f : X0 - f, 0); c.fillStyle = '#fff'; c.strokeStyle = EC; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, 8, 0, 7); c.fill(); c.stroke(); }
}
function use3(V, d, dt) {
  const i = d && /^c\d$/.test(d.n) ? +d.n[1] : -1; EK.forEach((k, j) => { const m = EO[k], r = row(j); m.visible = true; m.ring.visible = false; m.rotation.y = -.85; go3(m, r.x, 0, r.z, 11, dt); tag('n' + k, at(r.x, 0, r.z + .4), 'name', EL[k].n, 14); if (S.us[k]) { const u = USE.find((q) => q[2] === k); tag('u' + k, at(r.x, AY + RR + .1, r.z), 'name', `<b style="color:#1F6B55">✓ ${u[1]}</b>`, -34); } });
  const cd = (c, q, u) => card(W, c, q, `${u[0]} ${u[1]}`); V.back = (c) => USE.forEach((u, j) => { if (j !== i && !S.us[u[2]] && !window.__stage?.hush) cd(c, qH(j), u); }); if (i >= 0) V.front = (c) => cd(c, { ...qH(i), x: d.x, y: d.y }, USE[i]);
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, pos: { el: elP, st: () => at(X0, AY), dl: (d) => dP(d), bx: () => at(bxH().x, AY, bxH().z), bo: () => at(bxO.x, AY, 0), qH, qS, rw: (j) => at(row(j).x, AY, row(j).z) } };   // 자동 점검용
