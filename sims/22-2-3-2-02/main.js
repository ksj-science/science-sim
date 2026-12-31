// 소리의 특성 — ① 소리의 전달(공기 알갱이·유리 종) ② 세기와 높낮이(칼림바) ③ 음색(칼림바·리코더) (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rbox, rod, glassMat, rnd, steelMat } from '../../lib/lab3d.js';
import { NOTES, INST, shape, crests, FINGERING, KAL_TAU } from './model.js';
import * as snd from './audio.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  guess: { t: ['태블릿까지 날아가요', '제자리에서 떨려요', '위로 떠올라요'], a: -1 },
  why: { t: ['종이 멈추어서', '소리를 전달할 공기가 없어서', '소리가 유리에 막혀서'], a: 1, w: ['유리 종 속을 봐요. 종을 치는 추가 멈추었나요?', '', '공기를 빼기 전에도 유리는 있었어요'] },
  amp: { t: ['진폭이 더 커요', '진동수가 더 커요', '주기가 더 길어요'], a: 0, w: ['', '두 파형의 마루가 같은 때에 나타나는지 봐요', '두 파형의 마루가 같은 때에 나타나는지 봐요'] },
  freq: { t: ['진폭이 더 커요', '진동수가 더 커요', '주기가 더 길어요'], a: 1, w: ['두 파형의 높이는 비슷해요. 가로 간격을 봐요', '', '잰 두 주기를 다시 견주어 봐요'] },
  timb: { t: ['진폭', '진동수', '파형(파동의 모양)'], a: 2, w: ['두 파형의 높이는 비슷해요', '같은 음이라 마루 사이 간격이 같아요', ''] },
};
const PT = [['약한 소리', '센 소리'], ['낮은 소리', '높은 소리'], ['칼림바', '리코더']], EL = ['세기', '높낮이', '음색'], PR = ['진폭', '진동수', '파형'], CL = ['#2F5FB3', '#D8432F'], AMAX = 4.5;
const fresh = () => ({ g: 'g1', gu: -1, sn: 0, jr: 0, ar: 0, vac: 0, qw: -1, bk: 0, w: [[0, 0], [0, 0], [0, 0]], c: 0, M: [0, 0], al: 0, qa: -1, P: [0, 0], tm: [.7, 2.2], qf: -1, rn: 1, qt: -1, ot: 0, sm: [-1, -1, -1], rg: 6, last: 4 });
/* gu: 예상, sn: 빨간 알갱이를 봄, jr: 유리 종 장면, ar: 펌프질 횟수(공기 = 0.5^ar), vac: 공기를 다 빼 봄, bk: 공기를 다시 넣음, w: [세기 짝, 높낮이 짝, 음색 짝]의 파형 {i 악기, n 음, A 진폭}, c: 방금 찍은 파형, M: 잰 두 진폭, al: 가로선 높이, P: 잰 두 주기(ms), tm: 세로선 둘(ms), rn: 리코더 음, ot: 들어 본 다른 악기(1 피아노, 2 바이올린), sm: 요소마다 놓은 카드, rg: 화면 가로(ms), last: 마지막 건반 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, s: null, w: null, sw: 0, vib: NOTES.map(() => [9, 0]), dn: -1, dp: 0, av: 1, ph: 0, up: 0, vv: 0, rt: 0, on: 0, n5: 0, o: null }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, RC = '#D8432F', at = (x, y, z = 0) => lab.px(x, y, z), f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2);
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .28 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const hz = (n) => NOTES[n].f, sw_ = (a) => (a <= 1.5 ? '약하게' : a < 3 ? '보통' : '세게'), nm = (p) => `${INST[p.i].ko} · ${NOTES[p.n].name} · ${sw_(p.A)}`;

/* ───────── 태블릿(소리 분석 화면) ───────── */
const SW = 5.9, SH = 3.9, PX = 190, TB = new THREE.Group(), ML = .52, MR = .28, MB = .5, MTp = .42; lab.add(TB);
const SC = document.createElement('canvas'); SC.width = SW * PX; SC.height = SH * PX; const sc = SC.getContext('2d'), stx = new THREE.CanvasTexture(SC); stx.colorSpace = THREE.SRGBColorSpace; stx.anisotropy = 8;
{ const b = rbox(SW + .44, SH + .44, .16, .22, mat(0x2B3B40, { roughness: .35, metalness: .35 })); b.rotation.x = 0; b.geometry.computeBoundingBox(); const q = b.geometry.boundingBox.getCenter(new V3()), e = b.geometry.boundingBox;
  const flat = (e.max.y - e.min.y) < 1; if (flat) b.geometry.rotateX(Math.PI / 2); b.geometry.computeBoundingBox(); b.geometry.boundingBox.getCenter(q); b.position.set(-q.x, -q.y, -b.geometry.boundingBox.max.z); TB.add(b, mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: stx, toneMapped: false }), 0, 0, .012)); }
const LEG = new THREE.Group(); { const m = mat(0x7C9AA3, { roughness: .45 }); for (const d of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(.09, .09, 1, 18), m, d * 1.7); LEG.add(l, mesh(new THREE.BoxGeometry(.4, .1, 1.3), m, d * 1.7)); } sh(LEG); TB.add(LEG); }
const lx = (t) => -SW / 2 + ML + (SW - ML - MR) * t / S.rg, y0 = () => (MB - MTp) / 2, hy = () => (SH - MB - MTp) / 2, ly = (a) => y0() + a / AMAX * hy();
const tw = (t, a) => { const k = TB.scale.x; return at(TB.position.x + lx(t) * k, TB.position.y + ly(a) * k, TB.position.z + .02); }, tInv = (px, py) => { const k = TB.scale.x, q = lab.pick(px, py, TB.position.z + .02); return { t: ((q.x - TB.position.x) / k + SW / 2 - ML) / (SW - ML - MR) * S.rg, a: ((q.y - TB.position.y) / k - y0()) / hy() * AMAX }; };

/* ───────── 칼림바 ───────── */
const KB = new THREE.Group(), KI = new THREE.Group(), TIN = [], TX = (i) => (i - 3.5) * .335, TZ = (i) => 1.12 - i * .085, KA = .82; lab.add(KB); KB.add(KI);
{ const wood = tex(512, 512, (c, w, h) => { const r = rnd(8); c.fillStyle = '#B9743C'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${90 + r() * 40},${45 + r() * 20},18,${.08 + r() * .16})`; c.lineWidth = 1 + r() * 3; const x = r() * w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 12, h * .3, x - 12, h * .7, x + r() * 10, h); c.stroke(); } }); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(.3, .3);
  const b = rbox(3, .42, 3.5, .3, new THREE.MeshPhysicalMaterial({ map: wood, roughness: .42, clearcoat: .5, clearcoatRoughness: .3 })); KI.add(b); const T = .425;
  const hole = mesh(new THREE.CircleGeometry(.4, 40), mat(0x2A160A, { roughness: .95 }), 0, T + .004, .22), hr = mesh(new THREE.TorusGeometry(.42, .03, 10, 48), mat(0x6E3A1A)); hole.rotation.x = hr.rotation.x = -Math.PI / 2; hr.position.set(0, T, .22); KI.add(hole, hr);
  const br = mesh(new THREE.BoxGeometry(2.86, .2, .16), mat(0x5B2E14, { roughness: .5 }), 0, T + .09, -1.0), bar = mesh(new THREE.CylinderGeometry(.045, .045, 2.86, 16), steelMat, 0, T + .25, -1.22); bar.rotation.z = Math.PI / 2; KI.add(br, bar); for (const d of [-1, 1]) KI.add(mesh(new THREE.CylinderGeometry(.07, .07, .16, 18), steelMat, d * 1.36, T + .27, -1.22));
  const st = mat(0xD5DCDE, { metalness: .9, roughness: .24 }); NOTES.forEach((n, i) => { const g = new THREE.Group(), l = TZ(i) + 1.0, e = mesh(new THREE.BoxGeometry(.2, .035, l + .5), st, 0, 0, l / 2 - .25), c = mesh(new THREE.BoxGeometry(.25, .06, .3), yel(), 0, .012, l - .1), c2 = mesh(new THREE.BoxGeometry(.25, .06, .3), st, 0, .012, l - .1); g.add(e, c, c2); g.c = c; g.c2 = c2; g.position.set(TX(i), T + .22, -1.0); KI.add(g); TIN.push(g); });
  const lab_ = mesh(new THREE.PlaneGeometry(2.76, .36), new THREE.MeshStandardMaterial({ roughness: .6, map: tex(1104, 144, (c, w) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#FBF3E1'; c.fillRect(0, 0, w, 144); c.fillStyle = '#20312A'; NOTES.forEach((n, i) => { const x = w / 2 + TX(i) * 400; if (n.name.length > 1) { c.font = '700 60px sans-serif'; c.fillText('높은', x, 38); c.fillText('도', x, 106); } else { c.font = '700 104px sans-serif'; c.fillText(n.name, x, 76); } }); }) }), 0, T + .006, 1.47); lab_.rotation.x = -Math.PI / 2; KI.add(lab_);
  KI.rotation.x = KA; KI.position.y = 1.75 * Math.sin(KA) + .02; const w1 = mesh(new THREE.BoxGeometry(2.2, 1.9, .12), mat(0x7A4A28), 0, .95, -.95); w1.rotation.x = -.18; KB.add(w1); sh(KI); sh(w1); hole.castShadow = lab_.castShadow = false; const bl = blob(2.3); bl.scale.y = .8; KB.add(bl); }
const v3 = new V3(), tip = (i, dy = 0) => { KB.updateWorldMatrix(true, false); KI.updateWorldMatrix(false, false); v3.set(TX(i), .66, TZ(i) - .12).applyMatrix4(KI.matrixWorld); const p = at(v3.x, v3.y, v3.z); return { x: p.x, y: p.y + dy }; };

/* ───────── 리코더 ───────── */
const RE = new THREE.Group(), PAD = [], HX = (k) => 1.22 + k * .27; lab.add(RE);   // 원점 = 부는 끝, +x로 뻗음
{ const iv = new THREE.MeshPhysicalMaterial({ color: 0xF2E7CC, roughness: .3, clearcoat: .6 }), br = new THREE.MeshPhysicalMaterial({ color: 0x5A3420, roughness: .35, clearcoat: .6 }), L = (p, m) => { const e = mesh(lathe(p, 40), m); e.rotation.z = -Math.PI / 2; RE.add(e); return e; };
  L([[0, 0], [.07, 0], [.1, .12], [.16, .38], [.19, .55], [.2, .95]], br); L([[.205, .95], [.225, .97], [.225, 1.08], [.205, 1.1]], iv); L([[.18, 1.1], [.17, 2.6], [.165, 3.1]], br); L([[.19, 2.95], [.21, 2.98], [.21, 3.1], [.19, 3.12]], iv); L([[.17, 3.12], [.18, 3.35], [.25, 3.62], [.24, 3.66], [.1, 3.66], [.1, 3.4]], br);
  const dk = mat(0x1C120B, { roughness: .9 }), w = mesh(new THREE.BoxGeometry(.13, .02, .14), dk, .72, .192, .04); RE.add(w); for (let k = 1; k <= 7; k++) { const h = mesh(new THREE.CircleGeometry(.05, 20), dk, HX(k), .08, .172); h.rotation.x = -.42; RE.add(h); const p = mesh(new THREE.CapsuleGeometry(.085, .2, 6, 14), mat(0xF4F1E8, { roughness: .9 }), HX(k), .2, .2); p.rotation.x = -.5; p.castShadow = true; PAD.push(p); RE.add(p); }
  const st = mat(0x7C9AA3, { roughness: .45 }); RE.st = new THREE.Group(); for (const x of [1.0, 3.2]) { RE.st.add(mesh(new THREE.CylinderGeometry(.05, .05, 1, 14), st, x, -.7, -.05), mesh(new THREE.CylinderGeometry(.24, .28, .08, 24), st, x)); const u = mesh(new THREE.TorusGeometry(.24, .035, 10, 28, Math.PI), st, x, 0, -.02); u.rotation.set(0, Math.PI / 2, 0); u.rotation.x = Math.PI; RE.st.add(u); } RE.add(RE.st); sh(RE); }
const blowP = (dy = 0) => { const p = at(RE.position.x - .34, RE.position.y, RE.position.z + .1); return { x: p.x, y: p.y + dy }; }, FX = (n) => HX(7.35 - n * .9), fngP = (n = S.rn) => at(RE.position.x + FX(n) * RS, RE.position.y - .42, RE.position.z + .2);

/* ───────── ① 공기 알갱이·유리 종 ───────── */
const NA = 1000, AIR = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ color: 0x4F8FB0, roughness: .4 }), NA); AIR.frustumCulled = false; lab.add(AIR); const AR_ = []; { const r = rnd(21); for (let i = 0; i < NA; i++) AR_.push([r(), r(), r(), r() * 6.28]); }
const RED = lab.add(mesh(new THREE.SphereGeometry(.12, 24, 18), mat(0xE0402C, { roughness: .3 }))), JAR = new THREE.Group(); lab.add(JAR); RED.castShadow = true;
const CLK = new THREE.Group(), HAM = new THREE.Group(); { const m = mat(0xD8573F, { roughness: .35, metalness: .15 }), b = mesh(new THREE.CylinderGeometry(.56, .56, .4, 44), m); b.rotation.x = Math.PI / 2; const f = mesh(new THREE.CircleGeometry(.48, 44), new THREE.MeshStandardMaterial({ roughness: .5, map: tex(256, 256, (c) => { c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.fillStyle = '#20312A'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.fillRect(-4, -116, 8, i % 3 ? 14 : 24); c.restore(); } c.lineCap = 'round'; c.strokeStyle = '#20312A'; c.lineWidth = 13; c.beginPath(); c.moveTo(0, 0); c.lineTo(-38, -46); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -88); c.stroke(); }) }), 0, 0, .205); CLK.add(b, f);
  for (const d of [-1, 1]) { const q = mesh(new THREE.SphereGeometry(.24, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xE6C158, { metalness: .85, roughness: .22 }), d * .32, .58); q.rotation.z = -d * .5; const l = mesh(new THREE.CylinderGeometry(.045, .03, .3, 12), m, d * .32, -.6); l.rotation.z = d * .45; CLK.add(q, l); }
  HAM.add(mesh(new THREE.CylinderGeometry(.018, .018, .34, 10), steelMat, 0, .17), mesh(new THREE.SphereGeometry(.065, 16, 12), steelMat, 0, .36)); HAM.position.set(0, .5, 0); CLK.add(HAM); CLK.position.y = 1.02; sh(CLK);
  const bs = mesh(new THREE.CylinderGeometry(1.5, 1.6, .2, 60), mat(0x3F5157, { roughness: .4, metalness: .4 }), 0, .1), fl = mesh(new THREE.CylinderGeometry(.62, .62, .06, 40), mat(0x8FA7A0, { roughness: .95 }), 0, .23); sh(bs); JAR.add(bs, fl, CLK); const pr = [[1.22, .2], [1.22, 1.75]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pr.push([1.22 * Math.cos(a), 1.75 + .95 * Math.sin(a)]); } const g = lathe(pr, 60); for (const s of [THREE.BackSide, THREE.FrontSide]) { const e = mesh(g, glassMat({ side: s, min: s === THREE.BackSide ? .03 : .05, edge: s === THREE.BackSide ? .35 : .7 })); e.renderOrder = s === THREE.BackSide ? 2 : 8; JAR.add(e); } const kn = mesh(new THREE.SphereGeometry(.12, 20, 14), glassMat({ min: .4 }), 0, 2.8), rm = mesh(new THREE.TorusGeometry(1.24, .05, 10, 60), mat(0xE9EEEA)); kn.renderOrder = 9; rm.rotation.x = Math.PI / 2; rm.position.y = .22; JAR.add(kn, rm, blob(2.3)); }
const NJ = 150, JA = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0x4F8FB0, roughness: .4 }), NJ); JA.frustumCulled = false; JAR.add(JA); const JP = []; { const r = rnd(5); while (JP.length < NJ) { const x = r() * 2.2 - 1.1, z = r() * 2.2 - 1.1, y = .35 + r() * 2.1; if (Math.hypot(x, z) < (y > 1.75 ? 1.05 * Math.cos((y - 1.75) / 1.1) : 1.08) && !(Math.abs(z) < .32 && Math.hypot(x, y - 1.02) < .72)) JP.push([x, y, z, r() * 6.28, r() * 6.28]); } }
const VAL = new THREE.Group(); { const y = VAL.y = yel(), n = mat(0x9FB0B2, { metalness: .6, roughness: .35 }); VAL.n = n; const s = mesh(new THREE.CylinderGeometry(.05, .05, .35, 14), steelMat, 0, .12), t = mesh(new THREE.CylinderGeometry(.17, .17, .1, 28), y, 0, .32); VAL.t = t; VAL.add(s, t, mesh(new THREE.CylinderGeometry(.11, .13, .14, 20), steelMat, 0, 0)); VAL.position.set(.62, .22, 1.18); sh(VAL); JAR.add(VAL); }
const PUM = new THREE.Group(), PH = new THREE.Group(); { const bd = mat(0x2F6E8C, { roughness: .35, metalness: .25 }); PUM.add(mesh(new THREE.CylinderGeometry(.6, .66, .12, 40), mat(0x3F5157), 0, .06), mesh(new THREE.CylinderGeometry(.3, .3, 1.35, 36), bd, 0, .8), mesh(new THREE.CylinderGeometry(.34, .34, .1, 36), steelMat, 0, 1.5)); PH.add(mesh(new THREE.CylinderGeometry(.045, .045, 1.3, 14), steelMat, 0, -.55)); const h = mesh(new THREE.CapsuleGeometry(.1, .75, 8, 20), yel(), 0, .1); h.rotation.z = Math.PI / 2; PH.h = h; PH.add(h); PUM.add(PH, blob(1)); sh(PUM); lab.add(PUM); }
const HOSE = lab.add(mesh(new THREE.BufferGeometry(), mat(0x54655D, { roughness: .8 }))); HOSE.castShadow = true;
const PT0 = 1.62, PTR = 1.0, pumP = (h = A.ph) => at(PUM.position.x, PT0 + .1 + h * PTR, PUM.position.z), valP = () => at(JAR.position.x + .62, .56, JAR.position.z + 1.18), airF = () => .5 ** S.ar;

/* ───────── 자리 ───────── */
let RS = 1, KX = 0, TXX = 0, AX = [0, 1];
function place() {
  const T = tall(), g1 = S.g === 'g1'; let ts = 1;
  if (g1) { KX = T ? -2.95 : -4.4; TXX = T ? 2.95 : 4.15; ts = T ? .5 : .62; KB.scale.setScalar(T ? .72 : .85); KB.position.set(KX, 0, .2); TB.position.set(TXX, T ? 1.6 : 1.85, 0); AX = [KX + (T ? 1.15 : 1.4), TXX - SW * ts / 2 - .16]; JAR.position.set(T ? -2.75 : -3.5, 0, 0); PUM.position.set(T ? -.2 : .1, 0, .35); }
  else if (S.g === 'g2') { KX = T ? 0 : -3.45; TXX = T ? 0 : 2.75; KB.scale.setScalar(T ? 1.12 : 1.22); KB.position.set(KX, 0, T ? .8 : .3); TB.position.set(TXX, T ? 5.35 : 2.5, T ? -1.2 : 0); }
  else { KX = T ? 0 : -3.4; TXX = T ? 0 : 2.75; KB.scale.setScalar(T ? .84 : .88); KB.position.set(KX, 0, T ? .9 : .5); TB.position.set(TXX, T ? 6.1 : 2.5, T ? -1.2 : 0); RS = T ? 1.1 : 1.2; RE.scale.setScalar(RS); RE.position.set(T ? -1.8 : -5.3, T ? 3.25 : 3.98, 0); }
  TB.scale.setScalar(ts); const b = (TB.position.y / ts) - (SH + .44) / 2; LEG.children.forEach((m, i) => { if (i % 2) m.position.y = -TB.position.y / ts + .05; else { m.scale.y = Math.max(.1, b + .2); m.position.y = -TB.position.y / ts + b / 2; } m.position.z = -.12; });
  RE.st.children.forEach((m) => { if (m.geometry.type === 'CylinderGeometry') { if (m.geometry.parameters.height === 1) { m.scale.y = RE.position.y / RS - .2; m.position.y = -.22 - m.scale.y / 2; } else m.position.y = -RE.position.y / RS + .04; } });
  HOSE.geometry.dispose(); const j = JAR.position, p = PUM.position; HOSE.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[j.x + 1.45, .12, .25], [j.x + 1.75, .09, .5], [(j.x + p.x) / 2 + .7, .09, .75], [p.x - .5, .12, .5], [p.x - .28, .32, .35]].map((q) => new V3(...q))), 48, .065, 12);
}

/* ───────── 상태 ───────── */
const pi = () => (S.g === 'g3' ? 2 : S.qa === 0 ? 1 : 0), pr = () => S.w[pi()], full = (k = pi()) => !!(S.w[k][0] && S.w[k][1]);
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (S.gu < 0 ? ['guess', 'gu'] : S.jr && S.vac && S.qw !== 1 ? ['why', 'qw'] : null) : S.g === 'g2' ? (S.M[0] && S.M[1] && S.qa !== 0 ? ['amp', 'qa'] : S.P[0] && S.P[1] && S.qf !== 1 ? ['freq', 'qf'] : null) : full(2) && S.qt !== 2 ? ['timb', 'qt'] : null);
const SM = () => S.g === 'g3' && S.ot === 3 && !A.hold && S.sm.some((v) => v < 0), OT = () => S.g === 'g3' && S.qt === 2 && !SM(), smd = () => S.sm.every((v) => v >= 0) || A.n5 > 0;
const mode = () => (S.g !== 'g2' || A.s ? '' : pi() === 0 ? (full(0) && !(S.M[0] && S.M[1]) ? 'amp' : '') : full(1) && !(S.P[0] && S.P[1]) ? 'per' : ''), tk = () => (S.P[0] ? 1 : 0);   // tk: 지금 주기를 잴 파형
const done = { g1: () => !!S.bk, g2: () => S.qf === 1, g3: () => S.sm.every((v) => v >= 0) };
const strip = () => S.g !== 'g1' && !Q() && !SM();
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const bH = () => (tall() ? 128 : 116), box = (i) => { const w = tall() ? 236 : 262; return { x: W.W / 2 + (i - 1) * (w + 12), y: W.H - bH() / 2 - 10, w, h: bH() }; };   // 0 찍은 파형, 1·2 견줄 자리
const oH = (i) => { const b = box(0); return { x: b.x + (tall() ? 0 : 0), y: b.y - 29 + i * 58, w: b.w, h: 50 }; };   // 피아노·바이올린 카드(찍은 파형 자리)
const mS = (i) => (tall() ? { x: W.W / 2 + 90, y: W.H - 292 + i * 66, w: 230, h: 54 } : { x: W.W / 2 + (i - 1) * 372 + 62, y: W.H - 112, w: 216, h: 54 }), mH = (i) => (tall() ? { x: W.W / 2 + (i - 1) * 216, y: W.H - 60, w: 200, h: 54 } : { x: W.W / 2 + (i - 1) * 240, y: W.H - 42, w: 216, h: 54 }), ORD = [2, 0, 1];
const rgP = () => { const k = TB.scale.x, p = at(TB.position.x + (SW / 2 - .95) * k, TB.position.y - (SH / 2 + .11) * k, TB.position.z + .05); return { x: p.x, y: p.y, w: 168, h: 36 }; }, swP = () => ({ x: W.W / 2, y: W.H - 36, w: 250, h: 50 });
const amL = (a = S.al) => tw(S.rg, a), tmP = (i) => tw(S.tm[i], -4.1);
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p) => lab.frame(f, { x: 8, y: t + (T ? 56 : 4), w: w - 16, h: h - t - b - (T ? 56 : 4) }, { snap, pitch: p });
  const qz = Q() ? (T ? 300 : 146) : SM() ? (T ? 340 : 156) : 0; if (S.g === 'g1') return F(T ? { x: 0, y: 1.6, z: 0, w: 9.2, h: 5 } : { x: -.05, y: 1.75, z: 0, w: 12.9, h: 4.3 }, qz || (T ? 200 : 66), .16);
  if (S.g === 'g2') return F(T ? { x: 0, y: 3.75, z: 0, w: 6.9, h: 8 } : { x: -.1, y: 2.2, z: 0, w: 12, h: 4.95 }, qz || bH() + 26, .14);
  F(T ? { x: 0, y: 4.12, z: 0, w: 6.9, h: 8.7 } : { x: -.1, y: 2.32, z: 0, w: 12, h: 4.95 }, qz || bH() + 26, .14);
}
W.onSize = () => { place(); frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), pl = (i, k) => H(() => tip(i), () => tip(i, Math.max(10, pmax() * k)), k > .7 ? '노란 건반 끝을 아래로 길게 당겼다 놓아요' : k < .4 ? '노란 건반 끝을 아래로 조금만 당겼다 놓아요' : '노란 건반 끝을 아래로 당겼다 놓아요');
const toBox = (k) => H(() => box(0), () => box(k + 1), '찍은 파형을 빈칸으로 끌어요');
/** 짝을 채우는 미션의 힌트 */
function pairHint() {
  const p = pi(), w = S.w[p], c = S.c, k = w[0] ? 1 : 0, o = w[1 - k]; if (c && !judge(k, c)) return toBox(k); if (p < 2) { if (p === 0) return pl(o ? o.n : 4, k ? .95 : .15); const i = o ? (k ? Math.max(o.n, 7) : 0) : 0; return pl(i, o ? (o.A - .5) / 3.5 : .5); }
  if (!k) return pl(o ? o.n : 4, .5); if (o && S.rn !== o.n) return H(() => fngP(), () => fngP(o.n), '손가락을 옮겨 칼림바와 같은 음에 맞춰요'); return H(() => blowP(), () => blowP(-40), '노란 고리를 누른 채 위아래로 끌어 세기를 맞춰요');
}
const MISSIONS = [
  { id: 'guess', tab: 'g1', label: '예상하기', text: '칼림바를 튕기면 공기 알갱이는 어떻게 움직일까요? 예상한 카드를 놓아 보세요', ok: () => S.gu >= 0, hint: () => look(() => qS(), '셋 가운데 하나를 골라 빈칸으로 끌어요') },
  { id: 'air', tab: 'g1', label: '공기관찰', text: '칼림바를 튕기고, 빨간 알갱이가 어떻게 움직이는지 보세요', ok: () => !!S.sn, hint: () => pl(4, .9) },
  { id: 'vac', tab: 'g1', label: '공기빼기', text: '펌프로 유리 종 속 공기를 빼면서 종소리가 어떻게 달라지는지 들어 보세요', ok: () => !!S.vac, hint: () => (S.jr ? H(() => pumP(0), () => pumP(1), '손잡이를 위로 당겼다 내리기를 여러 번 해요') : look(() => at(RED.position.x, RED.position.y), '빨간 알갱이를 조금 더 지켜봐요')) },
  { id: 'why', tab: 'g1', label: '까닭고르기', text: '종은 계속 울리는데 소리가 거의 안 들려요. 까닭 카드를 놓아 보세요', ok: () => S.qw === 1, hint: () => look(() => at(JAR.position.x, 1.5), '유리 종 속에서 무엇이 달라졌는지 봐요') },
  { id: 'back', tab: 'g1', label: '공기넣기', text: '꼭지를 열어 공기를 다시 넣고, 종소리를 들어 보세요', ok: () => !!S.bk, hint: () => H(valP, () => { const p = valP(); return { x: p.x, y: p.y - 60 }; }, '노란 꼭지를 위로 끌어 열어요') },
  { id: 'loud', tab: 'g2', label: '세기짝', text: '같은 건반을 약하게, 세게 튕겨 찍힌 파형을 두 칸에 모아 보세요', ok: () => full(0), hint: pairHint },
  { id: 'amp', tab: 'g2', label: '진폭재기', text: '노란 가로선을 두 파형의 마루에 차례로 맞추어 진폭을 재 보세요', ok: () => !!(S.M[0] && S.M[1]), hint: () => H(() => amL(), () => amL((pr()[S.M[0] ? 1 : 0] || { A: 2 }).A), '노란 선을 마루 높이까지 끌어요') },
  { id: 'ampq', tab: 'g2', label: '세기정리', text: '센 소리는 약한 소리보다 무엇이 다를까요? 카드를 놓아 보세요', ok: () => S.qa === 0, hint: () => look(() => tw(S.rg / 2, 0), '두 파형의 높이와 마루의 자리를 견주어 봐요') },
  { id: 'high', tab: 'g2', label: '높낮이짝', text: '이번에는 낮은 음과 높은 음을 비슷한 세기로 튕겨 두 칸에 모아 보세요', ok: () => full(1), hint: pairHint },
  { id: 'per', tab: 'g2', label: '주기재기', text: '두 세로선을 이웃한 두 마루에 맞추어 두 소리의 주기를 재 보세요', ok: () => !!(S.P[0] && S.P[1]), hint: () => { const p = pr()[tk()], c = p ? crests(p.i, hz(p.n), S.rg) : [1, 2], i = c.some((t) => Math.abs(t - S.tm[0]) < .02) ? 1 : 0, u = c.findIndex((t) => Math.abs(t - S.tm[0]) < .02); return H(() => tmP(i), () => tw(c[i ? (u + 1 < c.length ? u + 1 : u - 1) : 0], -4.1), '노란 선을 마루에 맞춰요'); } },
  { id: 'freq', tab: 'g2', label: '높낮이정리', text: '높은 소리는 낮은 소리보다 무엇이 다를까요? 카드를 놓아 보세요', ok: () => S.qf === 1, hint: () => look(() => tw(S.rg / 2, 0), '두 파형의 높이와 가로 간격을 견주어 봐요') },
  { id: 'same', tab: 'g3', label: '음색짝', text: '칼림바와 리코더로 같은 음을 비슷한 세기로 내어 파형을 모아 보세요', ok: () => full(2), hint: pairHint },
  { id: 'timb', tab: 'g3', label: '음색정리', text: '음과 세기가 같은데도 두 악기 소리가 다르게 들려요. 무엇이 달라서일까요?', ok: () => S.qt === 2, hint: () => look(() => tw(S.rg / 2, 0), '두 파형에서 같은 것과 다른 것을 하나씩 찾아봐요') },
  { id: 'other', tab: 'g3', label: '다른악기', text: '피아노와 바이올린 소리도 태블릿에 놓아 파형을 견주어 보세요', ok: () => S.ot === 3, hint: () => H(() => oH(S.ot & 1 ? 1 : 0), () => tw(S.rg / 2, 0), '소리 카드를 태블릿 위로 끌어요') },
  { id: 'sum', tab: 'g3', label: '소리3요소', text: '소리의 세기, 높낮이, 음색은 각각 무엇에 따라 달라질까요? 카드를 놓아 보세요', ok: () => S.sm.every((v) => v >= 0), hint: () => look(() => mS(Math.max(0, S.sm.indexOf(-1))), '앞에서 두 파형의 무엇이 달랐는지 떠올려 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 소리의 전달', name: '소리를 전달하는 것 알아보기' }, { id: 'g2', tab: '2 세기와 높낮이', name: '세기와 높낮이를 파형으로 견주기' }, { id: 'g3', tab: '3 음색', name: '악기마다 다른 음색 알아보기' }];
const pt = (k) => S.w[k].map((p) => (p ? nm(p) : '-')).join(' / ');
const shell = new StageShell({
  unit: '22-2-3-2-02', title: '소리의 특성', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ guess: S.gu < 0 ? '' : QZ.guess.t[S.gu], amplitude: S.M[1] ? `약 ${f1(S.M[0])}칸 → 세게 ${f1(S.M[1])}칸` : '', period: S.P[1] ? `낮은 ${f2(S.P[0])} ms → 높은 ${f2(S.P[1])} ms` : '', timbre: full(2) ? pt(2) : '' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; if (S.vac && S.qw === 1 && !S.bk && !S.ar) S.ar = 5; enter(); },
});
shell.onLock = () => { kit.end_(true); snd.stopVoice(); };
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, guess: S.gu < 0 ? '' : QZ.guess.t[S.gu], airPercent: Math.round(airF() * 100), vacuumTried: !!S.vac, lastSound: S.c ? nm(S.c) : '', pairLoudness: pt(0), pairPitch: pt(1), pairTimbre: pt(2), amplitudeDiv: S.M, periodMs: S.P, frequencyHz: S.P.map((v) => (v ? Math.round(1000 / v) : 0)), otherInstruments: S.ot, threeElements: S.sm.filter((v) => v >= 0).length });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() {
  snd.stopVoice(); lab.y0 = 0; W.size(); lab.home(); A = fr(); if (S.g === 'g1' && S.sn && !S.bk) S.jr = 1; A.av = airF(); place(); frame(true); spoken = ''; dirty = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '소리는 물체의 진동이 <b>공기 같은 매질</b>을 통해 전달되는 파동이에요. 매질이 없는 <b>진공</b>에서는 소리가 전달되지 않아요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '<b>진폭</b>이 클수록 센 소리, <b>진동수</b>가 클수록 높은 소리예요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3() && !A.n5) return say('g3', '세기는 진폭, 높낮이는 진동수, 음색은 파형에 따라 달라져요. 이 셋을 <b>소리의 3요소</b>라고 해요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 180, W.W - 180), Math.max(p.y, W.top + 60), t, ms); }, upP = () => (tall() ? { x: W.W / 2, y: tw(0, -2.6).y } : { x: tw(S.rg / 2, 0).x, y: strip() ? box(1).y - bH() / 2 - 58 : qS().y - 78 });

/* ───────── 사건 ───────── */
const DEC = { kalimba: KAL_TAU, piano: KAL_TAU * .6 };
/** 지금 나는 소리의 진폭(칸) */
function ampNow(s = A.s, t = A.t) { if (!s) return 0; const q = t - s.t0; if (q < 0) return 0; if (DEC[s.i]) { const a = s.A * Math.exp(-q / DEC[s.i]); return a < .06 ? 0 : a; } const f = s.off === undefined ? 1 : Math.max(0, 1 - (t - s.off) / .12); return s.A * Math.min(1, q / .08) * f; }
function play(p, o) { A.s = { ...p, t0: A.t }; if (o) A.s.off = A.t + 1.1; snd.playNote(p.i, hz(p.n), p.A, p.i === 'piano'); }
function pluck(n, a) {
  S.last = n; A.vib[n] = [0, .05 + a * .05]; const p = { i: 'kalimba', n, A: a }; snd.playKalimba(hz(n), a);
  if (S.g === 'g1') { A.w = { ...p, t0: A.t }; A.s = null; if (!A.seen) A.w0 = A.w0 ?? A.t; else A.w0 = A.t; A.seen = 0; } else { A.s = { ...p, t0: A.t }; A.hold = 0; if (OT() || SM()) A.o = null; S.c = p; }
}
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a < 0) { S[s] = i; sound.ding(); return; } if (i === Z.a) { S[s] = i; shell.clearBubbles(); sound.chime(); if (q === 'amp') { S.c = 0; hi(upP(), '맞아요! 진동수는 그대로이고 진폭만 커졌어요', 3000); } } else { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3400); } }
/** 이 파형을 k번째 칸에 놓을 수 있으면 '', 아니면 까닭 */
function judge(k, p) {
  const q = pi(), o = S.w[q][1 - k];
  if (q === 0) { if (!k && p.A > 1.5) return '더 약하게 튕긴 파형이 필요해요. 조금만 당겨 봐요'; if (k && p.A < 3) return '더 세게 튕긴 파형이 필요해요. 길게 당겨 봐요'; if (o && o.n !== p.n) return `세기만 다르게 견주려면 같은 건반(${NOTES[o.n].name})을 튕겨요`; }
  if (q === 1) { if (o && o.n === p.n) return '두 소리의 높이가 같아요. 다른 건반을 튕겨 봐요'; if (o ? (k ? p.n < o.n : p.n > o.n) : k ? p.n === 0 : p.n === 7) return k ? '더 높은 음이 필요해요' : '더 낮은 음이 필요해요'; if (o && Math.abs(o.A - p.A) > .5) return `높낮이만 견주려면 세기가 비슷해야 해요. ${o.A > p.A ? '더 길게' : '더 짧게'} 당겨 봐요`; }
  if (q === 2) { if (p.i !== (k ? 'recorder' : 'kalimba')) return `여기는 ${PT[2][k]} 파형 자리예요`; if (o && o.n !== p.n) return `음이 달라요. ${NOTES[o.n].name} 음으로 맞춰 봐요`; if (o && Math.abs(o.A - p.A) > .5) return `세기가 달라요. ${k ? '부는' : '튕기는'} 세기를 ${o.A > p.A ? '더 세게' : '더 약하게'} 해 봐요`; }
  return '';
}
function put(k) {
  const p = S.c; if (!p) return; const e = judge(k, p); if (e) { wrong(); hi(upP(), e, 3400); return; }
  const q = pi(); S.w[q][k] = p; S.c = 0; A.s = null; snd.stopVoice(); if (q === 0) S.M[k] = 0; if (q === 1) S.P[k] = 0; sound.ding(); if (full(q) && q < 2) { S.al = 0; S.tm = [.7, 2.2]; }
}
function setAl(a) { const w = S.w[0]; a = clamp(a, 0, 4.4); let b = a; for (const p of w) if (p && Math.abs(p.A - a) < .13) b = p.A; if (b !== a && S.al !== b) sound.tick?.(); S.al = b; }
function ampDrop() { const w = S.w[0], k = w.findIndex((p, i) => p && !S.M[i] && Math.abs(p.A - S.al) < .01); if (k < 0) { if (!w.some((p) => p && Math.abs(p.A - S.al) < .01)) { wrong(); hi(upP(), '가장 높은 곳인 마루에 맞춰요', 2400); } return; } S.M[k] = w[k].A; sound.chime(); hi(upP(), `${PT[0][k]}의 진폭은 ${f1(S.M[k])}칸이에요`, 2600); }
const cr = (k) => { const p = S.w[1][k]; return p ? crests(p.i, hz(p.n), S.rg) : []; };
function setTm(i, t) { t = clamp(t, 0, S.rg); const b = cr(tk()).find((q) => Math.abs(q - t) < S.rg * .018); if (b !== undefined && S.tm[i] !== b) sound.tick?.(); S.tm[i] = b ?? t; }
function perDrop() {
  const k = tk(), c = cr(k), e = S.tm.map((t) => c.some((q) => Math.abs(q - t) < 1e-6)), d = Math.abs(S.tm[0] - S.tm[1]), T = 1000 / hz(S.w[1][k].n), n = Math.round(d / T); if (!n) return; A.tn = (A.tn || 0) + 1; if (!e[0] || !e[1]) { if (A.tn > 1 || (!e[0] && !e[1])) hi(upP(), '이 활동에서는 두 선을 모두 마루에 맞춰 봐요', 2600); return; }
  if (n > 1) { wrong(); hi(upP(), '이웃한 마루를 건너뛰었어요', 2600); return; } S.P[k] = +T.toFixed(2); sound.chime(); hi(upP(), `${PT[1][k]}: ${f2(S.P[k])} ms(${(S.P[k] / 1000).toFixed(5)}초) → 진동수 약 ${Math.round(1000 / S.P[k])} Hz`, 3200); if (!k) S.tm = [S.rg * .1, S.rg * .3];
}
function stroke() { if (S.ar < 6) S.ar++; snd.hiss(.35, .04); if (S.ar >= 5 && !S.vac) { S.vac = 1; } }
function valve() { S.ar = 0; A.vv = 1; snd.hiss(1.1, .07); if (S.qw === 1 && !S.bk) A.bk = A.t + 1.8; }
function other(i) { S.ot |= i + 1; A.o = { i: ['piano', 'violin'][i], n: S.w[2][0].n, A: S.w[2][0].A }; play(A.o, i === 1); A.hold = 2.6; hi(upP(), `${INST[A.o.i].ko}: 같은 음인데 파형이 또 달라요`, 2600); }
function sum(i, k) { const c = ORD[i]; if (c === k) { S.sm[k] = c; sound.chime(); if (S.sm.every((v) => v >= 0)) A.n5 = 2.4; } else { wrong(); hi({ x: W.W / 2, y: mS(0).y - 90 }, [`세기만 바꾸었을 때 두 파형은 무엇이 달랐나요?`, '다른 건반을 튕겼을 때 두 파형은 무엇이 달랐나요?', '같은 음, 같은 세기인 두 악기의 파형은 무엇이 달랐나요?'][k], 3400); } }

/* ───────── 끌기 ───────── */
const kOn = () => !Q() && !SM() && (S.g !== 'g1' || !S.jr), jOn = () => S.g === 'g1' && S.jr && !Q();
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), o = (a) => a.find(Boolean) || null, bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null);
  const r = S.g !== 'g1' && bx('rg', rgP()); if (r) return r; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (SM()) return o(ORD.map((c, i) => S.sm[c] < 0 && bx('m' + i, mH(i))));
  if (S.g === 'g1' && S.bk) { const q = bx('sw', swP()); if (q) return q; } if (jOn()) return o([it('pm', pumP(), 60), S.vac && S.ar > 0 && it('vl', valP(), 44)]);
  if (strip()) { const c = o([...(OT() ? [bx('o0', oH(0)), bx('o1', oH(1))] : [S.c && bx('pc', box(0))]), pr()[0] && bx('s0', box(1)), pr()[1] && bx('s1', box(2))]); if (c) return c; }
  const m = mode(); if (m === 'amp') { const l = tw(0, S.al), q = amL(); if (Math.abs(y - (l.y + q.y) / 2) < 26 && x > l.x - 20 && x < q.x + 34) return { n: 'al', x, y: (l.y + q.y) / 2 }; }
  if (m === 'per') { const p = [0, 1].map((i) => ({ i, d: Math.abs(x - tmP(i).x) })).sort((a, b) => a.d - b.d)[0], u = tw(0, AMAX).y, l = tw(0, -AMAX).y; if (p.d < 30 && y > u && y < l + 24) return { n: 't' + p.i, x: tmP(p.i).x, y }; }
  if (S.g === 'g3' && kOn()) { const q = o([it('bl', blowP(), 40), it('fg', fngP(), 36)]); if (q) return q; }
  if (kOn()) { let b = null, bd = 99; NOTES.forEach((_, i) => { const p = tip(i), d = Math.abs(x - p.x); if (y > p.y - 70 && y < p.y + 34 && d < bd) { bd = d; b = i; } }); const w = Math.abs(tip(1).x - tip(0).x); if (b !== null && bd < Math.max(w * .62, 10)) { const p = tip(b); return { n: 'k' + b, x: p.x, y: p.y }; } }
  return null;
}
const pmax = () => Math.max(70, lab.u * 1.05), pull = (d) => { const q = clamp((d.y - d.ky) / pmax(), 0, 1); return q < .06 ? 0 : q; }, pA = (q) => .5 + Math.round(q * 7) * .5, bA = (d) => clamp(Math.round((2 - (d.y - d.ky) / 26 * .5) * 2) / 2, .5, 3.5);
function grab(d) { d.ky = d.y; if (d.n === 'bl') { A.s = { i: 'recorder', n: S.rn, A: 2, t0: A.t }; A.hold = 0; snd.startRecorder(hz(S.rn), 2); } if (d.n === 'pm') d.p0 = d.y; }
function move(d) {
  live = .3; const n = d.n;
  if (n === 'pm') { const a = pumP(0).y, b = pumP(1).y, h = clamp((d.y - a) / (b - a), 0, 1); if (h > .8 && !A.up) { A.up = 1; stroke(); talk(); push(); } if (h < .25) A.up = 0; A.ph = h; }
  if (n === 'al') setAl(tInv(d.x, d.y).a); if (n === 't0' || n === 't1') setTm(+n[1], tInv(d.x, d.y).t); if (n === 'bl') { const a = bA(d); if (a !== A.s.A) { A.s.A = a; snd.setRecorderAmp(a); } }
  if (n === 'fg') { const q = lab.pick(d.x, d.y, RE.position.z + .2), i = clamp(Math.round((7.35 - (((q.x - RE.position.x) / RS - 1.22) / .27)) / .9), 0, 7); if (i !== S.rn) { S.rn = i; sound.tick?.(i / 7); } }
}
function drop(d, cancel) {
  const n = d.n; if (n === 'bl') { snd.releaseRecorder(); const p = { i: 'recorder', n: A.s.n, A: A.s.A }; A.s.off = A.t; if (!cancel && A.t - A.s.t0 > .12) S.c = p; }
  if (n === 'pm') { A.up = 0; } if (cancel) { talk(); return; } const inn = (q) => Math.abs(d.x - q.x) < q.w / 2 + 10 && Math.abs(d.y - q.y) < q.h / 2 + 12, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12;
  if (/^c\d$/.test(n)) { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(+n[1]); }
  else if (/^m\d$/.test(n)) { for (const k of [0, 1, 2]) if (S.sm[k] < 0 && inn({ ...mS(k), x: mS(k).x - 45, w: mS(k).w + 100 })) { sum(+n[1], k); break; } }
  else if (/^k\d$/.test(n)) { const q = pull(d); if (q) pluck(+n[1], pA(q)); else { A.vib[+n[1]] = [0, .02]; hi({ x: d.x, y: d.y - 110 }, '아래로 당겼다 놓아 봐요', 1800); } }
  else if (n === 'pc') { if (inn(box(1))) put(0); else if (inn(box(2))) put(1); else if (still) play(S.c, S.c.i !== 'kalimba'); }
  else if (n === 's0' || n === 's1') { const p = pr()[+n[1]]; if (still && p) { A.o = null; play(p, p.i !== 'kalimba'); } }
  else if (/^o\d$/.test(n)) { const a = tw(0, AMAX), b = tw(S.rg, -AMAX); if (still || (d.x > a.x - 20 && d.x < b.x + 20 && d.y > a.y - 20 && d.y < b.y + 20)) other(+n[1]); }
  else if (n === 'al') ampDrop(); else if (n === 't0' || n === 't1') { sound.tap(); perDrop(); }
  else if (n === 'vl') { if (d.ky - d.y > 22 || still) valve(); }
  else if (n === 'fg') play({ i: 'recorder', n: S.rn, A: 1.5 }, 1);
  else if (n === 'rg') { if (still) { S.rg = S.rg === 6 ? 12 : 6; S.tm = [S.rg * .1, S.rg * .3]; sound.tap(); } }
  else if (n === 'sw') { if (still) { S.jr = S.jr ? 0 : 1; S.ar = 0; sound.tap(); shell.clearBubbles(); A = fr(); snd.stopVoice(); } }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (SM()) { const k = S.sm.indexOf(-1); sum(ORD.indexOf(k), k); }
  else if (S.g === 'g1') { if (!S.jr) pluck(4, 3.5); else if (!S.vac || S.bk) { A.ph = 1; stroke(); } else valve(); }
  else if (mode() === 'amp') { S.al = S.w[0][S.M[0] ? 1 : 0].A; ampDrop(); } else if (mode() === 'per') { const c = cr(tk()); S.tm = [c[0], c[1]]; perDrop(); }
  else if (OT()) other(S.ot & 1 ? 1 : 0);
  else { const w = pr(), k = w[0] ? 1 : 0, p = pi(), o = w[1 - k]; if (S.c && !judge(k, S.c)) put(k); else if (p === 2 && k) { S.rn = o.n; const q = { i: 'recorder', n: o.n, A: Math.min(3.5, o.A) }; play(q, 1); S.c = q; } else pluck(p === 1 ? (k ? 7 : 0) : o ? o.n : 4, p === 0 ? (k ? 3.5 : 1) : o ? o.A : 2.5); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
const line = (c, L, col, w, dash, bg = 'rgba(255,255,255,.92)') => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [a, b] of [[bg, w + 4], [col, w]]) { c.setLineDash(dash || []); c.strokeStyle = a; c.lineWidth = b; c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); } c.setLineDash([]); };
function btn(c, p, t, s = 17) { c.fillStyle = '#fff'; c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fill(); c.stroke(); c.fillStyle = '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); }
let dirty = '', fc = 0;
/** 잰 값(짝 q의 k번째) */
const val = (q, k) => (S.g !== 'g2' ? '' : q === 0 && S.M[k] ? `${f1(S.M[k])}칸` : q === 1 && S.P[k] ? `${f2(S.P[k])} ms · ${Math.round(1000 / S.P[k])} Hz` : '');
/** 태블릿 화면을 다시 그림 */
function screen() {
  const g1 = S.g === 'g1', a = g1 && S.jr ? 3.4 * A.av * A.on : ampNow(), L = [], sg = g1 && S.jr ? { i: 'bell', n: 7 } : A.s, m = mode(), k = tk();
  if (!g1) { const w = pr(); [0, 1].forEach((i) => { if (w[i]) L.push([w[i], CL[i], a > 0 ? .25 : m === 'per' && i !== k ? .16 : 1, PT[pi()][i] + (!(a > 0) && val(pi(), i) ? ' ' + val(pi(), i) : '')]); }); if (A.o && !(a > 0)) L.push([A.o, '#1D7A48', 1, INST[A.o.i].ko]); else if (S.c && !(a > 0) && !m && !full()) L.push([S.c, '#20312A', .8, '찍은 파형']); }
  const key_ = [S.rg, a.toFixed(2), sg && sg.n, JSON.stringify(L), g1, m].join(); if (key_ === dirty) return; dirty = key_; live = Math.max(live, .1);
  const c = sc, w = SC.width, h = SC.height, P = PX, x = (t) => (ML + (SW - ML - MR) * t / S.rg) * P, y = (v) => (SH / 2 - ly(v)) * P; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#FCFEFE'; c.fillRect(0, 0, w, h);
  for (let i = 0; i <= 24; i++) { const t = i / 24 * S.rg, b = i % (S.rg === 6 ? 4 : 2) === 0; c.strokeStyle = b ? '#B9CDD4' : '#E1EAED'; c.lineWidth = b ? 2.5 : 1.5; c.beginPath(); c.moveTo(x(t), y(4.5)); c.lineTo(x(t), y(-4.5)); c.stroke(); } for (let i = -4; i <= 4; i++) { c.strokeStyle = i ? '#D3E0E4' : '#54655D'; c.lineWidth = i ? 2 : 4; c.beginPath(); c.moveTo(x(0), y(i)); c.lineTo(x(S.rg), y(i)); c.stroke(); }
  c.fillStyle = '#33474F'; c.textBaseline = 'middle'; const fs = g1 ? 46 : 32; c.font = FN(fs, 600); c.textAlign = 'center'; if (!g1) { for (let t = 0; t < S.rg; t += S.rg / 6) c.fillText(String(t), x(t), y(-4.5) + 34); c.textAlign = 'right'; c.fillText(`${S.rg} ms`, x(S.rg) + 40, y(-4.5) + 34); for (const i of [-4, -2, 0, 2, 4]) c.fillText(String(i), x(0) - 14, y(i)); c.textAlign = 'left'; c.fillText('흔들림(칸)', 20, 34); } else { c.textAlign = 'left'; c.fillText('소리 분석 화면', 40, 44); }
  const cur = (p, A_, col, al, lw) => { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); const N = 700, f = p.i === 'bell' ? 1480 : hz(p.n); for (let i = 0; i <= N; i++) { const t = i / N * S.rg, v = A_ * shape(p.i, f, t); i ? c.lineTo(x(t), y(v)) : c.moveTo(x(t), y(v)); } c.stroke(); c.globalAlpha = 1; };
  L.forEach(([p, col, al]) => cur(p, p.A, col, al, 6)); if (sg) cur(sg, Math.max(a, 0), '#20312A', a > 0 ? 1 : 0, g1 ? 9 : 7); if (g1 && !(a > 0)) cur({ i: 'kalimba', n: 0 }, 0, '#20312A', 1, 9);
  if (!g1) { let X = 200; c.font = FN(30, 700); c.textAlign = 'left'; L.forEach(([, col, al, t]) => { c.globalAlpha = Math.max(.35, al); c.strokeStyle = c.fillStyle = col; c.lineWidth = 8; c.beginPath(); c.moveTo(X, 34); c.lineTo(X + 50, 34); c.stroke(); c.fillText(t, X + 62, 35); X += 62 + c.measureText(t).width + 30; }); c.globalAlpha = 1; if (a > 0) { c.textAlign = 'right'; c.fillStyle = '#20312A'; c.fillText(`♪ ${INST[sg.i].ko} ${NOTES[sg.n].name}`, w - 46, 35); } }
  stx.needsUpdate = true;
}
W.onTick = (dt) => {
  dt *= TS; const V_ = {}, g1 = S.g === 'g1', g3 = S.g === 'g3'; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt); if (A.n5) { A.n5 = Math.max(0, A.n5 - dt); if (!A.n5) talk(); } if (A.hold && A.hold > 0) { A.hold = Math.max(0, A.hold - dt); if (!A.hold) { talk(); push(); } } frame();
  const jr = g1 && !!S.jr; KB.visible = !g1 || !jr; RE.visible = g3; AIR.visible = RED.visible = g1 && !jr; JAR.visible = PUM.visible = HOSE.visible = jr; V_.back = () => {};
  if (A.s && A.t > A.s.t0 + .2 && ampNow() === 0 && !(d && d.n === 'bl')) A.s = null;
  // 칼림바 건반
  const kd = d && /^k\d$/.test(d.n) ? +d.n[1] : -1, q = kd >= 0 ? pull(d) : 0; TIN.forEach((g, i) => { const v = A.vib[i]; v[0] += dt; let r = i === kd ? q * .2 : v[0] < 2 ? v[1] * Math.cos(v[0] * 46) * Math.exp(-v[0] * 2.2) : 0; if (v[0] < 2) live = Math.max(live, .1); g.rotation.x = -.02 + r; const y = kOn() && idle; g.c.visible = y || i === kd; g.c2.visible = !g.c.visible; });
  if (kd >= 0) tag('k', { x: d.x, y: tip(kd).y }, 'pill', `${NOTES[kd].name} · ${q ? sw_(pA(q)) : '당겨요'}`, -92);
  if (g1) (jr ? sJar : sAir)(V_, d, dt, idle); if (g3) sRec(V_, d, dt, idle);
  screen(); if (!g1) sPads(V_, d, idle); cards(V_, d); kit.end(); W.V = V_; fc = (fc + 1) % 6; lab.render(dt, !!d || live > 0 || (g1 && fc % (jr ? 2 : A.w && A.t - A.w.t0 < 8 ? 1 : 3) === 0));   // 가만히 있을 때는 덜 자주 그림
};
const mm = new THREE.Matrix4(), qI = new THREE.Quaternion(), pv = new V3(), sv = new V3();
function sAir(V_, d, dt, idle) {   // 공기 알갱이: 느리게 본 모습
  const w = A.w, sx = KX + .2, sy = 1.35, C = 2.1, FQ = 1.35, T = A.t - (w ? w.t0 : 0), ku = (D) => { if (!w) return 0; const t = T - D / C; if (t < 0 || t > 5) return 0; return (.05 + w.A * .04) * Math.sin(t * FQ * Math.PI * 2) * Math.min(1, t * 2.4) * Math.exp(-Math.max(0, t - 1.6) * 1.1); }, x0 = AX[0], x1 = AX[1], hh = tall() ? 2.3 : 2.7, k = tall() ? .8 : 1;
  const P = (i, X, Y, Z, s) => { const dx = X - sx, dy = Y - sy, D = Math.hypot(dx, dy, Z) || 1, u = ku(D); pv.set(X + dx / D * u, Y + dy / D * u, Z + Z / D * u); if (i < 0) { RED.position.copy(pv); return u; } sv.setScalar(s); mm.compose(pv, qI, sv); AIR.setMatrixAt(i, mm); };
  AIR.count = W.low ? NA / 2 : NA; for (let i = 0; i < AIR.count; i++) { const [a, b, c, e] = AR_[i], j = .025; P(i, x0 + a * (x1 - x0) + Math.sin(A.t * 1.7 + e) * j, .3 + b * hh + Math.cos(A.t * 1.9 + e * 2) * j, (c - .5) * 1.7, .034 * k); } AIR.instanceMatrix.needsUpdate = true;
  const rx = (x0 + x1) / 2, ry = 1.55, rz = .95, D = Math.hypot(rx - sx, ry - sy, rz), u = P(-1, rx, ry, rz); A.mx = w && T - D / C > 0 ? Math.max(A.mx || 0, Math.abs(u)) : 0; const arr = Math.hypot(x1 - sx, .4) / C;
  if (w && !A.s && T > arr && T < arr + .3) A.s = { i: 'kalimba', n: w.n, A: w.A, t0: A.t };
  if (w && S.gu >= 0 && !A.seen && A.t - (A.w0 ?? w.t0) - D / C > 2.4) { A.seen = 1; const f = !S.sn; S.sn = 1; hi(at(0, 3, 0), (S.gu === 1 ? '예상대로예요! ' : f ? '예상과 달라요! ' : '') + '빨간 알갱이는 제자리에서 떨리고, 떨림만 태블릿까지 전해졌어요', 4600); if (f) A.jt = A.t + 5; talk(); push(); }
  if (A.jt && A.t > A.jt && !d && !window.__stage?.hush) { A.jt = 0; S.jr = 1; shell.clearBubbles(); push(); return; }
  if (w && T > .1 && T < 5) tag('sl', at(rx, .3 + hh + .1, 0), 'name', '아주 느리게 본 모습', -26); if (!Q()) tag('rd', at(rx, ry, rz), 'name', '빨간 알갱이', 26);
  V_.back = (c) => { if (w && A.mx > .03) { const a = at(rx - A.mx - .06, ry + .24, rz), b = at(rx + A.mx + .06, ry + .24, rz); line(c, [a, b], RC, 4); for (const p of [a, b]) line(c, [{ x: p.x, y: p.y - 8 }, { x: p.x, y: p.y + 8 }], RC, 4); } if (S.bk && !Q()) btn(c, swP(), '유리 종 실험 보기'); };
}
function sJar(V_, d, dt, idle) {
  A.av = damp(A.av, airF(), 3, dt); A.rt -= dt; if (A.rt <= 0 && !shell.locked) { A.rt = 1.9; snd.ringBurst(1.1, A.av > .06 ? A.av : S.ar >= 5 ? .012 : A.av); } A.on = damp(A.on, A.rt > .8 ? 1 : 0, 14, dt); A.bz = (A.bz || 0) + dt; HAM.rotation.z = Math.sin(A.bz * 60) * .32 * (A.rt > .8 ? 1 : 0); CLK.rotation.z = Math.sin(A.bz * 47) * .012 * (A.rt > .8 ? 1 : 0);
  if (!(d && d.n === 'pm')) A.ph = damp(A.ph, 0, 7, dt); PH.position.y = PT0 + A.ph * PTR; PH.h.material.emissiveIntensity = idle && jOn() ? .28 + .12 * Math.sin(A.t * 4) : .1; A.vv = Math.max(0, A.vv - dt * .7); const vo = !!(S.vac && S.ar > 0 && jOn()); VAL.t.material = vo ? VAL.y : VAL.n; VAL.t.position.y = .32 + Math.min(1, A.vv * 3) * .2;
  if (A.bk && A.t > A.bk) { A.bk = 0; S.bk = 1; sound.ding(); hi(at(JAR.position.x + 1.5, 3), '공기가 들어오자 종소리가 다시 들려요', 3600); talk(); push(); }
  const n = Math.round(NJ * A.av); for (let i = 0; i < NJ; i++) { const [x, y, z, a, b] = JP[i], u = A.rt > .8 ? .03 : 0, t = A.t; pv.set(x + Math.sin(t * 1.6 + a) * .05 + Math.sin(t * 30 + b) * u, y + Math.cos(t * 1.3 + b) * .05, z + Math.sin(t * 1.9 + b) * .05); sv.setScalar(i < n ? 1 : .0001); mm.compose(pv, qI, sv); JA.setMatrixAt(i, mm); } JA.instanceMatrix.needsUpdate = true;
  const j = JAR.position, pc = Math.round(A.av * 100); if (!Q()) tag('jr', at(j.x, 0, 1.6), 'name', `유리 종 속 공기 <b>${pc <= 3 && S.ar >= 5 ? '거의 없음' : pc + '%'}</b>`, tall() ? 6 : -6); if (!Q()) { tag('pm', at(PUM.position.x, 0, 1), 'name', '펌프', tall() ? 6 : -4); if (vo) tag('vl', valP(), 'name', '꼭지', -64); }
  V_.back = (c) => { const s = A.av * A.on; if (s > .03) { const o = at(j.x, 1.6, 0); c.strokeStyle = '#1F6F5C'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const p = (A.t * .7 + i / 3) % 1, R = lab.u * (1.5 + p * 1.5); c.globalAlpha = s * Math.sin(p * Math.PI) * .8; for (const a of [0, Math.PI]) { c.beginPath(); c.arc(o.x, o.y, R, a - .5, a + .5); c.stroke(); } } c.globalAlpha = 1; } if (S.bk && !Q()) btn(c, swP(), '공기 알갱이 보기'); };
}
function sRec(V_, d, dt, idle) {
  const F = FINGERING[S.rn]; PAD.forEach((p, i) => { p.visible = F.includes(i + 1); }); const on = kOn(), bl = d && d.n === 'bl'; RE.visible = true; if (!on && !SM() && !Q()) return;
  if (on) { tag('fg', fngP(), 'name', NOTES[S.rn].name, 24); tag('bl', blowP(), 'pill', bl ? `부는 세기 · ${sw_(A.s ? A.s.A : 2)}` : '입김', bl ? 34 : 26); }
  V_.back = (c) => { if (!on) return; const R = (p, r) => { c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.stroke(); c.strokeStyle = '#F2B138'; c.lineWidth = 6; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.stroke(); }; if (idle || bl) { const p = blowP(); if (bl && A.s) { const a = blowP(-78), b = blowP(78), y = blowP(-(A.s.A - 2) * 52).y; line(c, [a, b], '#54655D', 3); R({ x: p.x, y }, 17); for (let i = 0; i < 4; i++) { const f = (A.t * 2 + i / 4) % 1, X = p.x + 22 + f * lab.u * .42; c.globalAlpha = Math.sin(f * Math.PI); line(c, [{ x: X, y: p.y + (i % 2 ? 5 : -5) }, { x: X + 10, y: p.y + (i % 2 ? 5 : -5) }], '#4F8FB0', 2 + A.s.A); c.globalAlpha = 1; } } else R(p, 17); } if (idle || (d && d.n === 'fg')) { const p = fngP(); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 13, 0, 7); c.fill(); c.stroke(); } };
}
/** 파형을 작게 그린 카드 */
function mini(c, q, t, p, col, st, dash, play_) {
  const x = q.x - q.w / 2, y = q.y - q.h / 2; c.fillStyle = p ? '#fff' : 'rgba(255,255,255,.72)'; c.strokeStyle = st; c.lineWidth = p ? 4 : 3; c.setLineDash(dash ? [9, 7] : []); c.beginPath(); c.roundRect(x, y, q.w, q.h, 16); c.fill(); c.stroke(); c.setLineDash([]); c.fillStyle = col; c.font = FN(17, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, x + 14, y + 20); if (!p) return;
  if (play_) { c.textAlign = 'right'; c.fillStyle = '#1F6F5C'; c.font = FN(15, 700); c.fillText('♪ 듣기', x + q.w - 14, y + 20); } const X = x + 12, w = q.w - 24, h = q.h - 66, Y = y + 36 + h / 2; c.fillStyle = '#EEF4F2'; c.fillRect(X, Y - h / 2, w, h); c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 160; i++) { const v = p.A / 4.4 * h / 2 * shape(p.i, hz(p.n), i / 160 * 6); i ? c.lineTo(X + i / 160 * w, Y - v) : c.moveTo(X, Y - v); } c.stroke(); c.fillStyle = '#20312A'; c.font = FN(15); c.textAlign = 'center'; c.fillText(nm(p), q.x, y + q.h - 15);
}
function sPads(V_, d, idle) {
  const b0 = V_.back, m = mode(), w = pr();
  if (d && d.n === 'al') tag('al', tw(S.rg * .82, S.al), 'pill', `${f1(S.al)}칸`, 8);
  if (m === 'per') tag('tm', { x: (tmP(0).x + tmP(1).x) / 2, y: tw(0, AMAX).y }, 'pill', `${f2(Math.abs(S.tm[0] - S.tm[1]))} ms`, 2);
  V_.back = (c) => {
    b0(c); btn(c, rgP(), S.rg === 6 ? '가로 넓게 보기' : '가로 좁게 보기', 15);
    if (m === 'amp') { const a = tw(0, S.al), b = amL(); line(c, [a, b], '#F2B138', 5); if (S.al > .3) { const u = tw(S.rg * .97, S.al), v = tw(S.rg * .97, 0); line(c, [v, u], '#20312A', 3); line(c, [{ x: u.x - 6, y: u.y + 9 }, u, { x: u.x + 6, y: u.y + 9 }], '#20312A', 3); } c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect(b.x - 8, b.y - 17, 34, 34, 10); c.fill(); c.stroke(); }
    if (m === 'per') for (const t of S.tm) { const a = tw(t, AMAX), b = tw(t, -AMAX), h = tw(t, -4.1); line(c, [a, b], '#F2B138', 5); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect(h.x - 16, h.y - 16, 32, 32, 10); c.fill(); c.stroke(); }
    if (strip()) { if (OT()) ['피아노 소리', '바이올린 소리'].forEach((t, i) => { if (!(d && d.n === 'o' + i)) card(W, c, oH(i), (S.ot & (i + 1) ? '✓ ' : '') + t); }); else if (!(d && d.n === 'pc')) mini(c, box(0), S.c ? '찍은 파형' : '소리를 내면 여기에 찍혀요', S.c, '#20312A', S.c ? '#F2B138' : '#8CA39A', !S.c); [0, 1].forEach((k) => mini(c, box(k + 1), PT[pi()][k], w[k], CL[k], w[k] ? '#54655D' : d && d.n === 'pc' ? '#1F6F5C' : '#54655D', !w[k], 1)); }
  };
  if (d && d.n === 'pc' && S.c) V_.front = (c) => mini(c, { ...box(0), x: d.x, y: d.y }, '찍은 파형', S.c, '#20312A', '#F2B138'); if (d && /^o\d$/.test(d.n)) V_.front = (c) => card(W, c, { ...oH(0), x: d.x, y: d.y }, ['피아노 소리', '바이올린 소리'][+d.n[1]]);
}
function cards(V_, d) {
  const q = Q(), b0 = V_.back; if (q) { const Z = QZ[q[0]], i = d && /^c\d$/.test(d.n) ? +d.n[1] : -1; V_.back = (c) => { b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; if (i >= 0) V_.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); return; }
  if (!SM() || (window.__stage?.hush && S.sm.some((v) => v < 0))) return; const i = d && /^m\d$/.test(d.n) ? +d.n[1] : -1; V_.back = (c) => { b0(c); EL.forEach((t, k) => { const s = mS(k); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(s.x - s.w / 2 - 104, s.y - 34, s.w + 116, 68, 34); c.fill(); c.fillStyle = '#20312A'; c.font = FN(19, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, s.x - s.w / 2 - 52, s.y + 1); if (S.sm[k] >= 0) card(W, c, s, PR[S.sm[k]], 1); else slot(c, s, i >= 0); }); ORD.forEach((k, j) => { if (S.sm[k] < 0 && j !== i) card(W, c, mH(j), PR[k]); }); };
  if (i >= 0) V_.front = (c) => card(W, c, { ...mH(0), x: d.x, y: d.y }, PR[ORD[i]]);
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) { S = { ...fresh(), ...v.sc }; if (S.vac && S.qw === 1 && !S.bk && !S.ar) S.ar = 5; } } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, pos: { qH, qS, box, oH, mS, mH, tip, pumP, valP, blowP, fngP, amL, tmP, tw, rgP, swP, cr, pull: (n, a) => tip(n, pmax() * (a - .5) / 3.5 + 1) } };   // 자동 점검용
