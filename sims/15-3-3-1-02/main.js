// 자유 낙하 운동 — ① 1초 간격 기록 ② 시간-속력 그래프 ③ 등속 운동과 비교 ④ 질량이 다른 두 물체 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat, bowl } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기



/* ①~③ 진공 낙하 탑: 1칸 = 10 m, 이동 거리 4.9t² m, 속력 9.8t m/s. 등속 공 24.5 m/s */
const D = (t) => 4.9 * t * t, VC = 24.5, IV = [4.9, 14.7, 24.5, 34.3, 44.1], Y0 = 12.6, yD = (m) => Y0 - m / 10, f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2);
/* ④ 진공 용기: 1칸 = 0.5 m, 떨어지는 거리 3.969 m(진공에서 0.9초). 공기가 있을 때는 물체마다 정한 끝속력으로 저항을 계산(1/240초 간격) */
const HM = 3.969, OB = [['볼링공', 5, 100], ['깃털', .001, .8], ['야구공', .15, 33], ['쇠공', 3, 90], ['구슬', .02, 20], ['농구공', .6, 20]], NMo = (k) => OB[k][0], CUR = {}, curve = (k, air) => { const id = air ? k : 'v'; if (CUR[id]) return CUR[id]; const q = [[0, 0]]; let s = 0, v = 0, t = 0; if (!air) { for (let i = 0; i <= 216; i++) { t = i / 240; q[i] = [4.9 * t * t, 9.8 * t]; } q.end = .9; q.ve = 8.82; return (CUR[id] = q); } while (s < HM && t < 8) { v += (9.8 - 9.8 * v * v / OB[k][2] ** 2) / 240; s += v / 240; t += 1 / 240; q.push([Math.min(HM, s), v]); } q.end = t; q.ve = v; return (CUR[id] = q); }, sAt = (q, t) => q[clamp(Math.floor(t * 240 + 1e-6), 0, q.length - 1)][0], vAt = (q, t) => q[clamp(Math.floor(t * 240 + 1e-6), 0, q.length - 1)][1];
const PT = ['왼쪽이 먼저', '동시에', '오른쪽이 먼저'], QZ = {
  gn: { t: ['4.9 m/s', '9.8 m/s', '14.7 m/s'], a: 1, w: ['표에서 이웃한 두 구간의 속력을 빼 봐요', '', '표에서 이웃한 두 구간의 속력을 빼 봐요'] },
  v4: { t: ['34.3 m/s', '49.0 m/s', '39.2 m/s'], a: 2, w: ['그래프에서 4초인 곳의 높이를 읽어 봐요', '그래프에서 4초인 곳의 높이를 읽어 봐요', ''] },
  pr: { t: PT, a: -1, w: [] }, pf: { t: PT, a: -1, w: [] },
};
const fresh = () => ({ g: 'g1', d5: 0, nd: 0, t2: [0, 0, 0, 0, 0], mc: 0, gn: -1, p2: [0, 0, 0, 0, 0], mi: 0, T: 2, st: [], v4: -1, cp: 0, gv: 0, cc: [0, 0], ob: [-1, -1], air: 0, fl: 0, pr: -1, pf: -1, dr: [], mq: [0, 0] });
/* ① d5: 5초까지 떨어뜨림, nd: 떨어뜨린 횟수, t2: 구간 이동 거리, mc: 이웃하지 않은 점을 이은 횟수, gn: 고른 답 / ② p2: 찍은 점, mi: 정수 시각에 찍은 횟수, T: 1초 계단의 시작, st: 살펴본 시작 시각, v4: 고른 답 / ③ cp: 비교함, gv: 중력 방향을 그음 / ④ ob: 왼쪽·오른쪽 물체, air: 공기, fl: 섬광 간격(0 = 0.3초, 1 = 0.1초), pr·pf: 예상, dr: 기록 [왼, 오른, 공기, 도착 시간 둘] */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, on: 0, up: [0, 0], t: S.g === 'g3' ? (S.cp ? (S.gv ? 5 : 2.5) : -1) : S.d5 ? 5 : -1, m: 0, mo: 0, lv: 0, md: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), busy = () => A.on || A.mo, two = () => S.ob[0] >= 0 && S.ob[1] >= 0, hasF = (o = S.ob) => o.includes(1) && o[0] !== o[1], sm2 = (p, q) => [...p].sort().join() === [...q].sort().join(), vacP = () => S.dr.some((r) => !r[2] && r[0] !== r[1]), airF = () => S.dr.find((r) => r[2] && hasF([r[0], r[1]])), vacF = () => S.dr.some((r) => !r[2] && hasF([r[0], r[1]]) && S.dr.some((q) => q[2] && sm2([q[0], q[1]], [r[0], r[1]])));
const PCS = { cc: { N: ['자유 낙하 운동을 하는 공의 속력은', '등속 운동을 하는 공의 속력은'], C: ['일정하다', '일정하게 감소한다', '일정하게 증가한다'], a: [2, 0], w: ['그래프에서 빨간 선이 어떻게 변하는지 봐요', '그래프에서 파란 선이 어떻게 변하는지 봐요'] }, mq: { N: ['진공 중에서 질량이 다른 두 물체는', '공기 중에서 깃털이 늦게 떨어지는 까닭은'], C: ['무거운 것이 먼저 떨어진다', '공기와의 마찰', '동시에 떨어진다', '질량이 작아서'], a: [2, 1], w: ['표에서 진공일 때의 도착 시간을 견주어 봐요', '질량은 그대로인데 진공에서는 결과가 달랐어요. 무엇이 달라졌나요?'] } };
const PCk = () => (S.g === 'g3' ? (S.cp && S.gv && !A.on && !full(S.cc) ? 'cc' : '') : S.g === 'g4' ? (vacP() && vacF() && !A.mo && !full(S.mq) ? 'mq' : '') : ''), PC = () => { const k = kit.d && kit.d.n[0] !== 'p' && kit.d.n[0] !== 'n' ? '' : PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => { if (kit.d && kit.d.n[0] !== 'c') return null; if (S.g === 'g1') return full(S.t2) && S.gn !== 1 ? ['gn', 'gn'] : null; if (S.g === 'g2') return full(S.p2) && S.st.length > 1 && S.v4 !== 2 ? ['v4', 'v4'] : null; if (S.g === 'g4' && two() && !A.mo && !A.md && S.ob[0] !== S.ob[1]) return S.pr < 0 ? ['pr', 'pr'] : hasF() && S.pf < 0 ? ['pf', 'pf'] : null; return null; }, done = { g1: () => S.gn === 1, g2: () => S.v4 === 2, g3: () => full(S.cc), g4: () => full(S.mq) };
const qH = (i) => { const w = tall() ? 480 : 370; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 350 : 370), y: W.H - (tall() ? 172 : 122), w: 270, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? (n > 3 ? 188 : 236) : n > 3 ? 280 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - (tall() && n > 3 ? 10 : 26), h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));
const bxm = (w, h, d, m, x = 0, y = 0, z = 0) => sh(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z));

/* ───────── ①~③ 진공 낙하 탑 ───────── */
const TWR = GP(); lab.add(TWR); const STM = fl(0x8D9AA1, { metalness: .6, roughness: .35 }), DKM = fl(0x37434A, { roughness: .5 });
{ const f = mesh(new THREE.CylinderGeometry(6, 6, .1, 64), fl(0xDDE5E3, { roughness: .9, clearcoat: 0 }), 0, -.28, 0); f.receiveShadow = true; TWR.add(f, sh(mesh(new THREE.CylinderGeometry(2.5, 2.7, .22, 48), DKM, 0, -.12, 0)), sh(mesh(new THREE.CylinderGeometry(2.1, 2.1, .1, 48), fl(0xC9764A, { roughness: .95, clearcoat: 0 }), 0, .03, 0)));
  for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(new THREE.CylinderGeometry(2.35, 2.35, 13.7, 64, 1, true), glassMat({ side: s, min: .05, edge: .5 }), 0, 6.85, 0); m.renderOrder = s === THREE.BackSide ? 2 : 8; TWR.add(m); } TWR.add(sh(mesh(new THREE.CylinderGeometry(2.45, 2.45, .3, 48), STM, 0, 13.85, 0))); for (let i = 1; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(2.37, .045, 8, 64), STM, 0, i * 3.4, 0); r.rotation.x = Math.PI / 2; TWR.add(r); } }
const RUL = mesh(new THREE.BoxGeometry(1, 13, .06), new THREE.MeshStandardMaterial({ map: tex(160, 2080, (c, w, h) => { c.fillStyle = '#FBF6E2'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#20312A'; c.textAlign = 'left'; c.textBaseline = 'middle'; for (let i = 0; i <= 125; i += 5) { const y = (i / 10 + .3) * 160; c.lineWidth = i % 10 ? 4 : 7; c.beginPath(); c.moveTo(w, y); c.lineTo(w - (i % 10 ? 26 : 44), y); c.stroke(); if (i % 10 === 0) { c.font = FN(50, 700); c.fillText(i, 10, y); } } }), roughness: .6 }), -3.4, Y0 + .3 - 6.5, 0); TWR.add(sh(RUL));
const ballG = (c, t, o) => { const g = GP(), m = new THREE.MeshPhysicalMaterial({ map: tex(512, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); if (!t) return; x.fillStyle = '#fff'; x.font = FN(64, 700); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w * .25, h / 2); }), roughness: .25, metalness: .25, clearcoat: 1, ...(o ? { transparent: true, opacity: o } : {}) }); const s = mesh(new THREE.SphereGeometry(.42, 36, 26), m); s.castShadow = !o; g.add(s); TWR.add(g); return g; };
const BL = [ballG('#6B7780', '1 kg'), ballG('#2F7FC4', '')], GH = [[0, 1, 2, 3, 4, 5].map(() => ballG('#6B7780', '', .34)), [0, 1, 2, 3, 4, 5].map(() => ballG('#2F7FC4', '', .34))]; BL.forEach((g) => { g.y = ring(.62, .06); g.add(g.y); });
const HOL = [0, 1].map(() => { const g = GP(), r = rod(.07, .9, STM); r.position.y = .85; for (const k of [-1, 1]) { const f = rod(.05, .5, STM); f.position.set(k * .36, .3, 0); f.rotation.z = k * -.35; g.add(f); } g.add(r); TWR.add(sh(g)); return g; });
const arw = (c, l, w = .13) => { const g = GP(), m = fl(c, { emissive: c, emissiveIntensity: .25 }), s = mesh(new THREE.CylinderGeometry(w, w, l - w * 3.6, 18), m, 0, (l - w * 3.6) / 2), h = mesh(new THREE.ConeGeometry(w * 2.3, w * 4, 24), m, 0, l - w * 2); g.add(sh(s), sh(h)); return g; };
const VAR = [arw(0xC93A2E, 1, .08), arw(0x2F7FC4, 1, .08)], GRA = arw(0x7A55B5, 1.5, .12); VAR.forEach((g) => TWR.add(g)); TWR.add(GRA); GRA.rotation.x = Math.PI;

/* ───────── ④ 진공 용기와 여섯 가지 물체 ───────── */
const CHM = GP(); lab.add(CHM); const yT = 8.6, yB = yT - HM * 2, lX = (i) => (i ? 1.15 : -1.15);
{ const f = mesh(new THREE.PlaneGeometry(40, 16), fl(0xE4E9E6, { roughness: .9, clearcoat: 0 }), 0, -.3, 0); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; CHM.add(f, bxm(5.6, .5, 3, DKM, 0, -.05, 0), bxm(5, .3, 2.4, fl(0xD9B98A, { roughness: 1, clearcoat: 0 }), 0, .3, 0), bxm(5.4, .35, 2.8, STM, 0, 9.85, 0));
  const g = glassMat({ min: .05, edge: .5 }); for (const z of [-1.3, 1.3]) { const m = mesh(new THREE.BoxGeometry(5.2, 9.5, .05), g, 0, 4.95, z); m.renderOrder = z > 0 ? 8 : 2; CHM.add(m); } for (const x of [-2.6, 2.6]) { const m = mesh(new THREE.BoxGeometry(.05, 9.5, 2.6), g, x, 4.95, 0); m.renderOrder = 7; CHM.add(m); for (const z of [-1.3, 1.3]) { const r = rod(.07, 9.5, STM); r.position.set(x, 4.95, z); CHM.add(sh(r)); } }
  for (const [y, w] of [[-.05, .2], [2.95, .14], [5.95, .14]]) CHM.add(bxm(4.6, w, 1.7, WOOD, 5.6, y, .2)); for (const x of [3.4, 7.8]) CHM.add(bxm(.14, 8.2, 1.6, WOOD, x, 3.9, .1)); }
const RU2 = mesh(new THREE.BoxGeometry(.62, 8.3, .05), new THREE.MeshStandardMaterial({ map: tex(120, 1660, (c, w, h) => { c.fillStyle = '#FBF6E2'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#20312A'; c.textAlign = 'left'; c.textBaseline = 'middle'; for (let i = 0; i <= 40; i++) { const y = (i / 5 + .15) * 200; c.lineWidth = i % 5 ? 3 : 6; c.beginPath(); c.moveTo(w, y); c.lineTo(w - (i % 5 ? 18 : 34), y); c.stroke(); if (i % 5 === 0) { c.font = FN(44, 700); c.fillText((i / 10).toFixed(1), 8, y); } } }), roughness: .6 }), -3.02, yT + .15 - 4.15, 0); CHM.add(RU2);
const FE = tex(256, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#C9DDE8'); c.fillStyle = g; c.beginPath(); c.moveTo(w / 2, 8); c.bezierCurveTo(w * 1.02, h * .2, w * .92, h * .62, w * .54, h * .8); c.lineTo(w * .46, h * .8); c.bezierCurveTo(w * .05, h * .62, 0, h * .2, w / 2, 8); c.fill(); c.strokeStyle = 'rgba(110,140,155,.55)'; c.lineWidth = 2; for (let i = 0; i < 30; i++) { const y = h * (.12 + i * .022); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w / 2, y + 26); c.quadraticCurveTo(w / 2 + s * w * .2, y + 4, w / 2 + s * w * .4, y - 14); c.stroke(); } } c.strokeStyle = '#7B8F99'; c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, 20); c.lineTo(w / 2, h - 6); c.stroke(); });
const SZo = [.55, .55, .32, .42, .2, .6], objG = (k, o) => { const g = GP(), t = o ? { transparent: true, opacity: o, depthWrite: false } : {}, r = SZo[k], S_ = (m, q = r) => { const e = mesh(new THREE.SphereGeometry(q, 40, 28), m); g.add(e); return e; };
  if (k === 0) { S_(fl(0x24386B, { roughness: .12, clearcoat: 1, side: THREE.FrontSide, ...t })); if (!o) for (const [x, y] of [[-.09, .3], [.09, .32], [0, .14]]) { const e = mesh(new THREE.SphereGeometry(.05, 12, 10), MM(0x0B1226), x, y, Math.sqrt(r * r - x * x - y * y) - .01); g.add(e); } }
  else if (k === 1) { const p = new THREE.PlaneGeometry(.62, 1.3, 1, 12), a_ = p.attributes.position; for (let i = 0; i < a_.count; i++) a_.setZ(i, .12 * Math.cos(a_.getY(i) * 1.6)); p.computeVertexNormals(); const e = mesh(p, new THREE.MeshStandardMaterial({ map: FE, transparent: true, alphaTest: .2, side: THREE.DoubleSide, roughness: .9, opacity: o || 1 })); e.rotation.z = .5; g.add(e); }
  else if (k === 2) { S_(new THREE.MeshStandardMaterial({ map: tex(512, 256, (c, w, h) => { c.fillStyle = '#F6F3EA'; c.fillRect(0, 0, w, h); c.strokeStyle = '#C2322A'; c.lineWidth = 5; for (const s of [0, 1]) { c.beginPath(); for (let i = 0; i <= 80; i++) { const x = w * i / 80, y = h / 2 + (s ? -1 : 1) * h * (.2 + .12 * Math.cos(i / 80 * 12.57)); c.lineTo(x, y); } c.stroke(); for (let i = 0; i < 70; i++) { const x = w * i / 70, y = h / 2 + (s ? -1 : 1) * h * (.2 + .12 * Math.cos(i / 70 * 12.57)); c.beginPath(); c.moveTo(x - 4, y - 8); c.lineTo(x + 4, y + 8); c.stroke(); } } }), roughness: .7, ...t })); }
  else if (k === 3) S_(new THREE.MeshStandardMaterial({ color: 0xA9B2B8, metalness: 1, roughness: .18, ...t })); else if (k === 4) S_(new THREE.MeshPhysicalMaterial({ color: 0x35A07A, roughness: .05, clearcoat: 1, emissive: 0x0F5A40, emissiveIntensity: .4, ...t }));
  else S_(new THREE.MeshStandardMaterial({ map: tex(512, 256, (c, w, h) => { c.fillStyle = '#D9722B'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2B1C12'; c.lineWidth = 6; for (const x of [0, .25, .5, .75, 1]) { c.beginPath(); c.moveTo(w * x, 0); c.lineTo(w * x, h); c.stroke(); } c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); for (const s of [0, .5]) { c.beginPath(); c.ellipse(w * (s + .125), h / 2, w * .07, h * .32, 0, 0, 7); c.stroke(); } }), roughness: .75, ...t }));
  if (!o) sh(g); g.visible = false; CHM.add(g); return g; };
const SHF = OB.map((_, k) => { const g = objG(k); g.y = ring(k === 1 ? .72 : SZo[k] + .16, .05); g.add(g.y); g.visible = true; return g; }), oX = (k) => (k % 2 ? 6.75 : 4.5), oY = (k) => [6.02, 3.02, .05][Math.floor(k / 2)] + (k === 1 ? .62 : SZo[k]), LNO = OB.map((_, k) => [objG(k), objG(k)]), GHC = {}, ghost = (k, l, i) => (GHC[`${k}${l}${i}`] ??= objG(k, .5));
const HO2 = [0, 1].map((i) => { const g = GP(), r = rod(.06, .7, STM); r.position.y = .62; for (const k of [-1, 1]) { const f = rod(.045, .5, STM); f.position.set(k * .24, .12, 0); f.rotation.z = k * -.5; g.add(f); } g.add(r); g.position.set(lX(i), yT + .55, 0); CHM.add(sh(g)); return g; });
const LEV = GP(); { LEV.add(bxm(.5, 1.6, .4, DKM, 0, 0, 0)); LEV.h = GP(); const r = rod(.08, 1.1, STM), k = mesh(new THREE.SphereGeometry(.24, 24, 18), yel(), 0, 1.15, 0); r.position.y = .55; LEV.h.add(sh(r), sh(k)); LEV.h.position.set(-.2, 0, .3); LEV.add(LEV.h); LEV.position.set(-3.85, 5.2, .8); CHM.add(LEV); }
const AIR = (() => { const e = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 8, 6), MM(0x4F8FC9, { transparent: true, opacity: .55, depthWrite: false }), 130), r = rnd(12), m = new THREE.Matrix4(); e.p = Array.from({ length: 130 }, () => [(r() * 2 - 1) * 2.4, .6 + r() * 8.9, (r() * 2 - 1) * 1.1, r() * 9]); e.up = (u) => { e.p.forEach((q, i) => { m.makeTranslation(q[0] + Math.sin(u + q[3]) * .1, q[1] + Math.cos(u * .8 + q[3] * 2) * .1, q[2]); e.setMatrixAt(i, m); }); e.instanceMatrix.needsUpdate = true; }; e.frustumCulled = false; CHM.add(e); return e; })();
const FRI = arw(0x2F8F7B, .9, .07), GRV = [0, 1].map(() => { const g = arw(0x7A55B5, 1, .07); g.rotation.x = Math.PI; CHM.add(g); return g; }); CHM.add(FRI);

/* ───────── 자리 ───────── */
const cb = () => (PC() ? (tall() ? 262 : 206) : Q() ? (tall() ? 300 : S.g === 'g4' ? 176 : 142) : S.g === 'g4' ? (tall() ? 90 : 66) : 14), SR = () => { const T = tall(), h = W.H - W.top - cb(); return S.g === 'g4' ? (T ? { x: 8, y: W.top, w: W.W - 16, h: h * .56 } : { x: 8, y: W.top - 8, w: W.W * .5, h: h + 4 }) : { x: 8, y: W.top - (T ? 0 : 8), w: T ? 306 : Math.max(400, W.W * .34), h }; }, RR = () => { const T = tall(), s = SR(), h = W.H - W.top - cb(); return S.g === 'g4' && T ? { x: 12, y: s.y + s.h + 6, w: W.W - 24, h: h - s.h - 10 } : { x: s.x + s.w + 10, y: W.top + 4, w: W.W - s.x - s.w - 22, h: h - 8 }; };
const gR = () => { const r = RR(), T = tall(); if (S.g === 'g4') return T ? { x: r.x, y: r.y, w: r.w * .47, h: r.h } : { x: r.x, y: r.y, w: r.w, h: Math.max(170, r.h - 200) }; return { x: r.x, y: r.y + (T ? 40 : 0), w: r.w, h: Math.min(T ? 470 : 540, r.h - (T ? 40 : 0)) }; }, AX = () => (S.g === 'g4' ? [slow4() ? 6 : 1, slow4() ? 1 : .1, slow4() ? 1 : .2, 10, 1, 2] : [5, .5, 1, 49, 4.9, 9.8]), slow4 = () => S.air && hasF(), gx = (t) => { const g = gR(); return g.x + 52 + t / AX()[0] * (g.w - 80); }, gy = (v) => { const g = gR(); return g.y + g.h - 40 - v / AX()[3] * (g.h - 76); }, ig = (p) => [(p.x - gx(0)) / (gx(5) - gx(0)) * 5, (p.y - gy(0)) / (gy(49) - gy(0)) * 49], gp = (t, v) => ({ x: gx(t), y: gy(v) }), tyP = () => gp(.7, 45);
const bX = (i) => (S.g === 'g3' ? (i ? .95 : -.95) : 0), pos0 = (i) => (S.g === 'g3' && i ? VC : 0), bM = (i) => (A.up[i] === 1 ? 0 : A.t < 0 ? 122.5 : i ? VC * A.t : D(A.t)), blP = (i = 0) => at(bX(i), yD(bM(i)), 0), tpP = (i = 0) => at(bX(i), yD(0), 0), dtP = (i) => at(1.2, yD(D(i)), 0), topP = () => { const r = RR(); return { x: r.x + r.w / 2, y: W.top + 90 }; }, shP = (k) => at(oX(k), oY(k), .5), laP = (i) => at(lX(i), yT, 0), lvP = () => at(-4.05, 5.2 + 1.15 * Math.cos(A.lv * 2.2), 1.1 + 1.15 * Math.sin(A.lv * 2.2)), stP = (t = S.T) => gp(t, 9.8 * t);
const BT = () => { if (S.g !== 'g4' || shell.locked || Q() || PC() || A.mo) return []; return [['n1', S.air ? '공기 빼기' : '공기 넣기'], ['n2', S.fl ? '0.1초 간격 모습' : '0.3초 간격 모습']]; };
const bP = (n) => { const i = n === 'n2' ? 1 : 0; return { x: (tall() ? W.W / 2 : SR().w / 2) + (i - .5) * 200, y: W.H - (tall() ? 44 : 34), w: 184, h: 44 }; };
function frame(snap) {
  const F = (f, pi) => lab.frame(f, SR(), { snap, pitch: pi }); if (S.g === 'g4') return F({ x: 1.7, y: tall() ? 4.35 : 4.75, z: 0, w: 13.1, h: tall() ? 11.7 : 10.9 }, .08); F({ x: S.g === 'g1' && !tall() || S.g === 'g2' && !tall() ? .1 : tall() ? -.5 : -.2, y: 6.75, z: 0, w: tall() ? 9.2 : 8.4, h: 14.6 }, .06);
}
W.onSize = () => { yaw0(); lab.yaw = lab.y0; frame(true); lab.touch(600); }; const yaw0 = () => { lab.y0 = 0; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' });
const upH = (i = 0) => H(() => blP(i), () => tpP(i), '공을 탑의 꼭대기까지 끌어 올려 놓아요'), objH = (k, i) => H(() => shP(k), () => laP(i), '물체를 용기 속 집게로 끌어요'), levH = () => H(lvP, () => { const p = lvP(); return { x: p.x, y: p.y + 90 }; }, '노란 손잡이를 아래로 당겨요');
const mH = (F, air) => () => { if (A.mo) return look(() => at(0, 4.5, 0), '두 물체가 떨어지는 모습을 봐요'); if (Q()) return look(qS, '예상한 카드를 이 빈칸으로 끌어요'); if (!two()) { const i = S.ob[0] < 0 ? 0 : 1; return objH(i ? (S.ob[0] === (F ? 1 : 2) ? 0 : F ? 1 : 2) : 0, i); } if (F && !hasF()) return objH(1, 1); if (!!S.air !== air) return btH('n1', '눌러서 공기를 바꿔요'); if (S.ob[0] === S.ob[1]) return objH(S.ob[0] ? 0 : 2, 1); return levH(); };
const MISSIONS = [
  { id: 'drop5', tab: 'g1', label: '낙하', text: '공기를 뺀 탑이에요. 공을 꼭대기까지 끌어 올렸다가 가만히 놓아 보세요', ok: () => !!S.d5, hint: () => (A.on ? look(() => blP(), '1초마다 남는 모습을 봐요') : upH()) },
  { id: 'table', tab: 'g1', label: '표', text: '1초마다 이동한 거리를 구해요. 이웃한 두 위치의 노란 점을 이어 보세요', ok: () => full(S.t2), hint: () => { const i = Math.max(0, S.t2.lastIndexOf(0)); return H(() => dtP(i), () => dtP(i + 1), '노란 점에서 1초 뒤의 점까지 끌어요'); } },
  { id: 'gain', tab: 'g1', label: '속력증가', text: '시간 구간이 하나 지날 때마다 평균 속력은 얼마씩 증가하나요?', ok: () => S.gn === 1, hint: () => look(tbP, '이웃한 두 구간의 속력을 견주어 봐요') },
  { id: 'graph', tab: 'g2', label: '그래프', text: '구간의 평균 속력은 시간 구간의 가운데에 찍어요. 노란 점을 끌어 그래프를 완성하세요', ok: () => full(S.p2), hint: () => H(tyP, () => gp(2.2, 30), '점을 끌어 시간 구간의 가운데 시각과 표의 속력에 맞춰 놓아요') },
  { id: 'stair', tab: 'g2', label: '1초계단', text: '그래프 위의 노란 점을 끌어, 1초 동안 속력이 얼마나 증가하는지 두 곳에서 견주어 보세요', ok: () => S.st.length > 1, hint: () => H(() => stP(), () => stP(S.T > 2 ? 1 : 3), '노란 점을 그래프를 따라 끌어요') },
  { id: 'speed4', tab: 'g2', label: '4초속력', text: '그래프를 보고 4초일 때 공의 속력을 구해 보세요', ok: () => S.v4 === 2, hint: () => look(() => gp(4, 0), '4초에서 위로 올라가 그래프와 만나는 곳을 봐요') },
  { id: 'compare', tab: 'g3', label: '등속비교', text: '파란 공은 일정한 속력으로 내려가요. 두 공을 모두 꼭대기에 올려 함께 출발시켜 보세요', ok: () => !!S.cp, hint: () => (A.on ? look(() => blP(), '두 공의 간격이 어떻게 달라지는지 봐요') : upH(A.up[0] ? 1 : 0)) },
  { id: 'gravity', tab: 'g3', label: '중력방향', text: '떨어지는 회색 공에 작용하는 중력의 방향을 화살표로 그어 보세요', ok: () => !!S.gv, hint: () => look(() => blP(), '공에서 중력이 작용하는 방향으로 길게 끌어요') },
  { id: 'moveCmp', tab: 'g3', label: '운동비교', text: '두 공의 속력은 시간에 따라 어떻게 변했나요?', ok: () => full(S.cc), hint: () => look(() => gp(2.5, 24.5), '두 선의 모양을 견주어 봐요') },
  { id: 'predict', tab: 'g4', label: '예상낙하', text: '진공이에요. 질량이 다른 두 물체를 집게로 끌어 놓고, 어느 것이 먼저 떨어질지 예상하세요', ok: () => S.pr >= 0, hint: mH(false, false) },
  { id: 'vacPair', tab: 'g4', label: '진공비교', text: '손잡이를 당겨 두 물체를 동시에 떨어뜨려 보세요', ok: vacP, hint: mH(false, false) },
  { id: 'airFeather', tab: 'g4', label: '공기깃털', text: '이번에는 공기를 넣고, 깃털과 다른 물체를 함께 떨어뜨려 보세요', ok: () => !!airF(), hint: mH(true, true) },
  { id: 'vacFeather', tab: 'g4', label: '진공깃털', text: '같은 두 물체를 진공 중에서도 떨어뜨려 견주어 보세요', ok: vacF, hint: mH(true, false) },
  { id: 'massCmp', tab: 'g4', label: '낙하정리', text: '질량이 다른 물체의 낙하에 대해 알아낸 것을 정리해 보세요', ok: () => full(S.mq), hint: () => (PCk() ? look(tbP, '진공과 공기 중의 도착 시간을 견주어 봐요') : null) },
];
const GROUPS = [{ id: 'g1', tab: '1 낙하 기록', name: '1초마다 기록하기' }, { id: 'g2', tab: '2 그래프', name: '시간-속력 그래프' }, { id: 'g3', tab: '3 등속과 비교', name: '등속 운동과 비교하기' }, { id: 'g4', tab: '4 질량', name: '질량이 다른 두 물체' }];
const shell = new StageShell({
  unit: '15-3-3-1-02', title: '자유 낙하 운동', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pr < 0 ? '' : PT[S.pr], feather: S.pf < 0 ? '' : PT[S.pf], massDrops: S.dr.length, vtMistakes: S.mi }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const t = Math.max(0, A.t), o = S.ob, l = S.dr[S.dr.length - 1], r1 = (v) => +v.toFixed(1), nk = o.map((k) => (k < 0 ? null : k)), pn = (v) => ['left', 'same', 'right'][v] || null;
  if (!shell.locked) window.SimBridge.setState({ mode: S.g === 'g4' ? 'mass' : S.g === 'g3' ? 'compare' : 'record', timeS: r1(t), distanceM: r1(D(t)), speedMS: r1(9.8 * t), drops: S.nd, tableDist: S.t2.map((q, i) => (q ? IV[i] : null)), tableSpeed: S.t2.map((q, i) => (q ? IV[i] : null)), tableCorrect: S.t2.filter(Boolean).length * 2, cumulativeMistakes: S.mc, vtPoints: S.p2.flatMap((q, i) => (q ? [[i + .5, IV[i]]] : [])), vtCorrect: full(S.p2), vtIntegerMistakes: S.mi, stepStartS: S.st.length ? S.T : null, stepGainMS: S.st.length ? 9.8 : null, stepTriesCount: S.st.length, compareDone: !!S.cp, gravityArrowShown: !!S.gv, massObjects: nk.map((k) => (k === null ? null : NMo(k))), massKg: nk.map((k) => (k === null ? null : OB[k][1])), weightN: nk.map((k) => (k === null ? null : +(OB[k][1] * 9.8).toPrecision(4))), air: !!S.air, flashS: S.fl ? .1 : .3, prediction: pn(hasF() ? S.pf : S.pr), landTimesS: l ? [l[3], l[4]] : [null, null], landSpeedsMS: l ? [+f2(curve(l[0], l[2]).ve), +f2(curve(l[1], l[2]).ve)] : [null, null], massDrops: S.dr.map((r) => ({ objects: [NMo(r[0]), NMo(r[1])], air: !!r[2], landTimesS: [r[3], r[4]] })), vacuumPairsTried: S.dr.filter((r) => !r[2] && r[0] !== r[1]).length, airFeatherTried: !!airF() });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); A = fr(); yaw0(); lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['공기와의 마찰을 무시할 때, 정지해 있던 물체가 중력만 받아 떨어지는 운동을 <b>자유 낙하 운동</b>이라고 해요. 1초마다 이동하는 거리가 점점 길어져요', 'g2'], g2: ['자유 낙하 운동을 하는 물체의 속력은 1초마다 9.8 m/s씩 증가해요. 4초일 때는 9.8 × 4 = 39.2 m/s예요', 'g3'], g3: ['등속 운동은 속력이 일정하고, 자유 낙하 운동은 중력이 계속 작용해 속력이 일정하게 증가해요', 'g4'], g4: ['물체의 질량과 관계없이 속력은 1초마다 9.8 m/s씩 증가해요. 그래서 진공 중에서는 동시에 떨어져요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a >= 0 && i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function bt(n) { if (n === 'n1') { S.air ^= 1; A.m = 0; A.md = 0; } else S.fl ^= 1; sound.tock(); live = 1.2; }
const lift = (i) => { A.up[i] = 1; if (S.g !== 'g3' || (A.up[0] && A.up[1])) { A.up = [0, 0]; A.t = 0; A.on = 1; S.nd++; } sound.ding(); }, pull = () => { A.m = 0; A.mo = 1; A.md = 0; sound.ding(); };
function tick(dt) {
  if (A.on) { const o = A.t; A.t = Math.min(5, A.t + dt); run = .1; if (Math.floor(o + 1e-6) !== Math.floor(A.t + 1e-6)) sound.tap(); if (A.t >= 5) { A.on = 0; sound.tock(); if (S.g === 'g3') { S.cp = 1; if (!S.gv) A.t = 2.5; } else S.d5 = 1; talk(); push(); } }
  if (A.mo) { const [p, q] = S.ob.map((k) => curve(k, S.air)), o = A.m, end = Math.max(p.end, q.end), f = S.fl ? .1 : .3; A.m = Math.min(end, A.m + dt * (A.m < 1 ? 1 / 3 : 1.2)); run = .1; if (Math.floor(o / f + 1e-6) !== Math.floor(A.m / f + 1e-6) && A.m < .95) sound.tap(); [p, q].forEach((c) => { if (o < c.end && A.m >= c.end) sound.tock(); }); if (A.m >= end) { A.mo = 0; A.md = 1; const r = [S.ob[0], S.ob[1], S.air, +f2(p.end), +f2(q.end)], j = S.dr.findIndex((z) => z[0] === r[0] && z[1] === r[1] && z[2] === r[2]); if (j >= 0) S.dr.splice(j, 1); S.dr.push(r); if (S.dr.length > 6) { const keep = airF(), k = S.dr.findIndex((z) => z !== keep && z !== r); S.dr.splice(k, 1); } const d_ = p.end - q.end, w = Math.abs(d_) < .02 ? 1 : d_ < 0 ? 0 : 2, g = hasF() ? S.pf : S.pr; if (S.ob[0] !== S.ob[1]) hi({ x: at(0, 0, 0).x, y: W.top + 110 }, `${g < 0 ? '' : `예상: ${PT[g]} → `}결과: <b>${w === 1 ? '거의 동시에' : PT[w]}</b> 떨어졌어요`, 4200); talk(); push(); } }
}

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const near = (n, p, r = 30) => { const e = Math.hypot(x - p.x, y - p.y); return e < r ? { n, x: p.x, y: p.y, e } : null; };
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(), b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  if (busy()) return null;
  if (S.g === 'g1') return best([...(S.d5 && !full(S.t2) ? [0, 1, 2, 3, 4, 5].map((k) => near('k' + k, dtP(k), 26)) : []), near('b0', blP(), 32)]);
  if (S.g === 'g2') return best([!full(S.p2) ? near('t0', tyP(), 36) : near('h1', stP(), 34), near('b0', blP(), 32)]);
  if (S.g === 'g3') return S.cp && !S.gv ? near('a0', blP(), 40) : best([near('b0', blP(0), 34), near('b1', blP(1), 34)]);
  return best([two() ? near('l0', lvP(), 40) : null, ...OB.map((_, k) => near('o' + k, shP(k), Math.max(34, lab.u * .9)))]);
}
function grab(d) { live = .3; }
function move(d) {
  live = .3; const n = d.n;
  if (n[0] === 'b') { const y = lab.pick(d.x, d.y, 0).y; A.dy = clamp(y, yD(122.5), Y0); if (S.g === 'g2') A.t = Math.sqrt(clamp((Y0 - y) * 10, 0, 122.5) / 4.9); }
  else if (n === 'h1') { const t = clamp(Math.round(ig(d)[0] * 2) / 2, 0, 4); if (t !== S.T) { S.T = t; sound.tap(); } }
  else if (n === 'l0') A.lv = clamp((d.y - d.y0) / 90, 0, 1);
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1]; live = .8; if (cancel) { A.lv = 0; talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n[0] === 'b') { if (S.g !== 'g2') { if (A.dy > Y0 - .9) lift(i); else hi({ x: d.x + 60, y: d.y - 80 }, '탑의 꼭대기까지 끌어 올려요', 1800); } }
  else if (n[0] === 'k') { const q = [0, 1, 2, 3, 4, 5].filter((k) => k !== i).map((k) => [k, Math.hypot(d.x - dtP(k).x, d.y - dtP(k).y)]).sort((p, r) => p[1] - r[1])[0], j = q[0]; if (still || q[1] > 40) hi({ x: d.x + 90, y: d.y - 70 }, '1초 뒤의 점까지 끌어요', 2000); else if (Math.abs(j - i) > 1) { S.mc++; wrong(); hi({ x: d.x + 90, y: d.y - 70 }, `${Math.abs(j - i)}초 동안의 거리예요. 이웃한 두 점을 이어요`, 2800); } else { S.t2[Math.min(i, j)] = 1; if (full(S.t2)) sound.chime(); else sound.ding(); } }
  else if (n === 't0') { const [t, v] = ig(d), a_ = Math.round(t * 2) / 2, b = Math.round(v / 4.9), k = Math.floor(a_), u = { x: d.x, y: d.y - 70 }; if (still) hi({ x: d.x, y: d.y + 40 }, '그래프의 알맞은 자리로 끌어요', 2000); else if (t < -.3 || t > 5.3 || v < -4 || v > 53) hi(u, '그래프 안의 알맞은 자리로 끌어요', 2000); else if (Number.isInteger(a_)) { S.mi++; wrong(); hi(u, '구간의 평균 속력이므로 시간 구간의 가운데에 찍어요', 3000); } else if (b !== 2 * k + 1) { wrong(); hi(u, `표에서 ${k}초~${k + 1}초 구간의 속력을 다시 봐요`, 2600); } else if (S.p2[k]) hi(u, '이미 찍은 점이에요', 1800); else { S.p2[k] = 1; if (full(S.p2)) sound.chime(); else sound.ding(); } }
  else if (n === 'h1') { if (still) hi({ x: d.x, y: d.y - 70 }, '그래프를 따라 끌어요', 1600); else if (!S.st.includes(S.T)) S.st.push(S.T); }
  else if (n === 'a0') { const p = blP(), x = d.x - p.x, y = d.y - p.y; if (Math.hypot(x, y) < 40) hi({ x: p.x + 90, y: p.y - 70 }, '중력이 작용하는 방향으로 길게 끌어요', 2200); else if (y > Math.abs(x) * 2.2) { S.gv = 1; sound.chime(); } else { wrong(); hi({ x: p.x + 90, y: p.y - 70 }, '정지해 있던 공이 어느 쪽으로 움직이기 시작했는지 떠올려 봐요', 3000); } }
  else if (n === 'l0') { const v = A.lv; A.lv = 0; if (v > .5) pull(); else hi({ x: d.x + 60, y: d.y - 60 }, '아래로 당겨요', 1600); }
  else if (n[0] === 'o') { const k = [0, 1].find((q) => Math.abs(d.x - laP(q).x) < lab.u * 1.2 && d.y < at(0, 3, 0).y); if (k === undefined) hi({ x: d.x, y: d.y - 80 }, '용기 속 집게까지 끌어요', 2000); else { S.ob[k] = i; A.m = 0; A.md = 0; sound.ding(); } }
  talk(); push();
}
function key() {
  const P = PC(); if (busy()) return; if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { if (S.d5 && !full(S.t2)) { S.t2[S.t2.indexOf(0)] = 1; sound.ding(); } else lift(0); }
  else if (S.g === 'g2') { if (!full(S.p2)) S.p2[S.p2.indexOf(0)] = 1; else { S.T = S.T >= 4 ? 0 : S.T + 1; if (!S.st.includes(S.T)) S.st.push(S.T); } sound.ding(); }
  else if (S.g === 'g3') { if (S.cp && !S.gv) { S.gv = 1; sound.chime(); } else lift(A.up[0] ? 1 : 0); }
  else { const f = vacP(); if (!two() || (f && !hasF())) { S.ob = f ? [0, 1] : [0, 2]; A.m = 0; A.md = 0; sound.ding(); } else if (f && !airF() && !S.air) bt('n1'); else if (airF() && S.air && !vacF()) bt('n1'); else pull(); }
  live = 1.2; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; };
const dot = (c, p, r = 14) => { c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); };
const hide = () => { TWR.visible = CHM.visible = false; }, tbP = () => { const r = RR(), T = tall(); return S.g === 'g4' ? (T ? { x: r.x + r.w * .74, y: r.y } : { x: r.x + r.w / 2, y: gR().y + gR().h + 8 }) : { x: r.x + r.w / 2, y: r.y + (T ? 90 : 26) }; };
function chart(V_, f) {
  const g = gR(), [xm, xs, xl, ym, ys, yl] = AX(); under(V_, (c) => {
    c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 14); c.fill(); c.lineJoin = c.lineCap = 'round'; c.font = FN(14, 600); c.textBaseline = 'middle'; const ln = (t, v, s, w, col = c.strokeStyle, k = 1) => { c.strokeStyle = col; c.lineWidth = k; c.beginPath(); c.moveTo(gx(t), gy(v)); c.lineTo(gx(s), gy(w)); c.stroke(); }, on = (v, l) => Math.abs(v / l - Math.round(v / l)) < 1e-6;
    if (S.g === 'g2' && !full(S.p2)) for (let k = 0; k < 5; k += 2) { c.fillStyle = '#EEF6F2'; c.fillRect(gx(k), gy(49), gx(1) - gx(0), gy(0) - gy(49)); }
    for (let t = 0; t <= xm + 1e-6; t += xs) { ln(t, 0, t, ym, on(t, xl) ? '#D6E0DB' : '#EDF1EF'); if (on(t, xl)) { c.fillStyle = '#54655D'; c.textAlign = 'center'; c.fillText(xl < 1 ? f1(t) : Math.round(t), gx(t), gy(0) + 18); } } for (let v = 0; v <= ym + 1e-6; v += ys) { ln(0, v, xm, v, on(v, yl) ? '#D6E0DB' : '#EDF1EF'); if (on(v, yl) && v) { c.fillStyle = '#54655D'; c.textAlign = 'right'; c.fillText(yl === 9.8 ? f1(v) : Math.round(v), gx(0) - 7, gy(v)); } }
    ln(0, 0, xm, 0, '#54655D', 1.6); ln(0, 0, 0, ym, '#54655D', 1.6); c.fillStyle = '#20312A'; c.textAlign = 'left'; c.fillText('속력(m/s)', g.x + 10, g.y + 16); c.textAlign = 'right'; c.fillText('시간(s)', g.x + g.w - 12, g.y + g.h - 8); f(c, ln); c.restore();
  });
}
const RED = '#C93A2E', BLU = '#2F7FC4', pt = (c, p, col = RED, r = 6) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); }, row5 = (f) => [0, 1, 2, 3, 4].map((i) => `<tr>${td(`${i}초~${i + 1}초`)}${f(i)}</tr>`).join('');
const table = (p, sz) => tag('tb', p, 'name', tb(thd(['시간 구간', '구간 이동 거리(m)', '평균 속력(m/s)<br><small>= 이동 거리 ÷ 1 s</small>']) + row5((i) => td(S.g !== 'g1' ? B_(f1(IV[i])) : S.t2[i] ? `${f1(D(i + 1))} − ${f1(D(i))} = ${B_(f1(IV[i]))}` : '&nbsp;') + td(S.t2[i] || S.g !== 'g1' ? B_(f1(IV[i])) : '&nbsp;')), sz).replaceAll('padding:4px 9px', tall() ? 'text-align:center;padding:6px 9px' : 'text-align:center;padding:' + (W.H < 700 || cb() > 100 ? '4px 18px' : '12px 26px')));
/* 탑 장면: n = 공의 수 */
function tower(d, n, fre) {
  TWR.visible = true; const T = tall(), t = Math.max(0, A.t), sh_ = A.t >= 0;
  BL.forEach((g, i) => { g.visible = i < n; HOL[i].visible = i < n; if (i >= n) return; HOL[i].position.set(bX(i), Y0, 0); const dr = d && d.n === 'b' + i && S.g !== 'g2'; g.position.set(bX(i), dr ? A.dy : yD(bM(i)), 0); face(g.y); g.y.visible = !!(fre && !busy() && (!d || d.n === 'b' + i) && !A.up[i]); if (S.g === 'g3' && S.cp && !S.gv) g.y.visible = !!(fre && !A.on && !i); });
  GH.forEach((q, i) => q.forEach((g, k) => { const m = i ? VC * k : D(k); g.visible = !!(i < n && sh_ && !A.up[i] && t > k + .01); g.position.set(bX(i), yD(m), -.02); }));
  for (let k = 0; k <= 5; k++) if (sh_ && !A.up[0] && t >= k - .001) { const y = yD(D(k)); if (n === 1) { nm('s' + k, at(-1.55, y, 0), k + '초', [-24, -2][k] ?? -12); nm('m' + k, at(S.g === 'g1' && S.d5 && !A.on && !full(S.t2) ? 2.6 : 2, y, 0), `${f1(D(k))} m`, [-24, -2][k] ?? -12); } else { if (k) nm('s' + k, at(-2, y, 0), k + '초', -12); if (k) nm('c' + k, at(2, yD(VC * k), 0), `<span style="color:${BLU}">${k}초</span>`, -12); } }
  nm('vc', at(0, 14.35, 0), '진공', -2); nm('ru', at(-3.4, Y0 + .5, 0), '이동 거리(m)', -26); VAR.forEach((g) => { g.visible = false; }); GRA.visible = false;
}
const varr = (i, v) => { const g = VAR[i]; if (v < 1) return; g.visible = true; const l = .25 + v / 49 * 1.9; g.rotation.x = Math.PI; g.scale.set(1, l, 1); g.position.set(bX(i) + (S.g === 'g3' ? .62 : -.72), yD(bM(i)) - .35 + l, .3); };
function s1(V_, d, dt) {
  hide(); const fre = !shell.locked && !Q(), jo = S.d5 && !busy() && !full(S.t2) && fre; tower(d, 1, fre); if (A.t < 0 && !d) nm('b', at(0, yD(122.5), .6), '1 kg 공', 26);
  under(V_, (c) => { if (!S.d5 || busy()) return; S.t2.forEach((q, i) => { if (!q) return; const p = dtP(i), r = dtP(i + 1); c.strokeStyle = '#1F6F5C'; c.lineWidth = 5; c.beginPath(); c.moveTo(p.x, p.y + 2); c.lineTo(r.x, r.y - 2); c.moveTo(p.x - 8, p.y + 2); c.lineTo(p.x + 8, p.y + 2); c.moveTo(r.x - 8, r.y - 2); c.lineTo(r.x + 8, r.y - 2); c.stroke(); }); });
  if (jo) V_.front = (c) => { if (d && d.n[0] === 'k') { const p = dtP(+d.n[1]); c.strokeStyle = '#F2B138'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, d.y); c.stroke(); } for (let i = 0; i <= 5; i++) dot(c, dtP(i), 8.5); };
  const p = tbP(), T = tall(); nm('ck', { x: p.x, y: p.y - (T ? 60 : 0) }, `시간 <b style="font-size:20px">${f1(Math.max(0, A.t))} s</b> &nbsp; 이동 거리 <b style="font-size:20px">${f1(D(Math.max(0, A.t)))} m</b>`, 0); table({ x: p.x, y: p.y + (T ? 0 : 52) }, T ? 16 : 19);
}
function s2(V_, d, dt) {
  hide(); const fre = !shell.locked && !Q(), G_ = full(S.p2), t = Math.max(0, A.t < 0 ? 5 : A.t), T = tall(), g = gR(); if (A.t < 0) A.t = 5; tower(d, 1, fre); if (G_) { varr(0, 9.8 * t); nm('sp', at(0, yD(D(t)), .4), `속력 <b style="font-size:18px">${f1(9.8 * t)} m/s</b>`, t > 4.6 ? 20 : 24); }
  chart(V_, (c, ln) => { if (G_) { const a_ = S.T; c.fillStyle = 'rgba(31,111,92,.14)'; c.beginPath(); c.moveTo(gx(a_), gy(9.8 * a_)); c.lineTo(gx(a_ + 1), gy(9.8 * a_)); c.lineTo(gx(a_ + 1), gy(9.8 * a_ + 9.8)); c.fill(); ln(a_, 9.8 * a_, a_ + 1, 9.8 * a_, '#1F6F5C', 3); ln(a_ + 1, 9.8 * a_, a_ + 1, 9.8 * a_ + 9.8, '#1F6F5C', 3); ln(0, 0, 5, 49, RED, 3.5); ln(t, 0, t, 9.8 * t, '#8FA39A', 1.6); pt(c, gp(t, 9.8 * t), '#20312A', 7); c.font = FN(16, 700); c.textBaseline = 'middle'; const lb = (x, y, s) => { const w = c.measureText(s).width; x = Math.min(x, g.x + g.w - w / 2 - 8); c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(x - w / 2 - 5, y - 12, w + 10, 24); c.fillStyle = '#1F6F5C'; c.textAlign = 'center'; c.fillText(s, x, y); }; lb(gx(a_ + .5), gy(9.8 * a_) + 18, '1 s'); lb(gx(a_ + 1) + 52, gy(9.8 * a_ + 3.6), '9.8 m/s'); } S.p2.forEach((q, i) => { if (q) pt(c, gp(i + .5, IV[i])); }); if (fre && !G_ && !(d && d.n === 't0')) dot(c, tyP(), 14); if (fre && G_) dot(c, stP(), 13); });
  if (d && d.n === 't0') V_.front = (c) => { const [u, v] = ig(d), a_ = Math.round(u * 2) / 2, b = Math.round(v / 4.9) * 4.9; if (a_ >= 0 && a_ <= 5 && b >= 0 && b <= 49.1) { const p = gp(a_, b); c.strokeStyle = '#1F6F5C'; c.lineWidth = 1.6; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(gx(0), p.y); c.lineTo(p.x, p.y); c.lineTo(p.x, gy(0)); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(p.x, p.y, 7, 0, 7); c.stroke(); } dot(c, d, 14); };
  if (!G_) { if (T) table({ x: g.x + g.w / 2, y: g.y + g.h + 14 }, 15); else tag('tb', { x: g.x + g.w - 128, y: gy(18) - 40 }, 'name', tb(thd(['시간 구간', '평균 속력']) + row5((i) => td(B_(f1(IV[i])) + ' m/s')), 14).replaceAll('padding:4px 9px', 'padding:1px 8px')); }
}
function s3(V_, d, dt) {
  hide(); const fre = !shell.locked && !PC(), t = Math.max(0, A.t), T = tall(), go_ = A.on || (S.cp && !A.up.some(Boolean)), g = gR(); tower(d, 2, fre); if (go_ && (A.on || S.gv)) { varr(0, 9.8 * t); varr(1, VC); } if (!go_ && !d) { if (!A.up[0]) nm('b0', at(-.95, yD(122.5), .6), '1 kg 공', 26); if (!A.up[1]) nm('b1', at(1.05, yD(122.5), .6), '등속 공', 26); }
  if (S.gv && !A.on && !A.up.some(Boolean)) { GRA.visible = true; GRA.position.set(bX(0) - .55, yD(bM(0)) + .2, .4); nm('gr', at(-1.6, yD(bM(0)) - .4, .4), '중력', -34); }
  if (S.cp && !S.gv && !A.on) { const p = blP(); V_.front = (c) => { if (d && d.n === 'a0') { const an = Math.atan2(d.y - p.y, d.x - p.x), h = 18; c.strokeStyle = c.fillStyle = '#F2B138'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(d.x - Math.cos(an) * h, d.y - Math.sin(an) * h); c.stroke(); c.save(); c.translate(d.x, d.y); c.rotate(an); c.beginPath(); c.moveTo(6, 0); c.lineTo(-20, -15); c.lineTo(-20, 15); c.fill(); c.restore(); } dot(c, p, 12); }; }
  chart(V_, (c, ln) => { if (go_) { const e = S.cp && !A.on ? 5 : t; ln(0, VC, e, VC, BLU, 3.5); ln(0, 0, e, 9.8 * e, RED, 3.5); ln(t, 0, t, Math.max(VC, 9.8 * t), '#8FA39A', 1.6); pt(c, gp(t, VC), BLU, 7); pt(c, gp(t, 9.8 * t), '#20312A', 7); c.font = FN(16, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; if (e > 1.6) { c.fillStyle = BLU; c.fillText('등속 운동', gx(.25), gy(VC) - 16); } if (e > 3.8) { c.fillStyle = RED; c.textAlign = 'right'; c.fillText('자유 낙하 운동', gx(3.5), gy(38)); } } });
  if (T) nm('ck', { x: g.x + g.w / 2, y: W.top + 6 }, `시간 <b>${f1(t)} s</b>`, 0); else nm('ck', { x: g.x + g.w / 2, y: g.y + 8 }, `시간 <b style="font-size:19px">${f1(t)} s</b>`, 0);
}
const dsp = (k, l, t) => { const q = curve(k, S.air), s = sAt(q, t); return { y: yT - s * 2, x: lX(l) + (k === 1 && S.air ? Math.sin(t * 5) * .22 * Math.min(1, t * 2) : 0), rz: k === 1 && S.air ? Math.sin(t * 5 + 1) * .5 * Math.min(1, t * 2) : 0, v: t >= q.end ? 0 : vAt(q, t), ve: t >= q.end ? q.ve : vAt(q, t), s, end: q.end }; };
function s4(V_, d, dt) {
  hide(); CHM.visible = true; const fre = !shell.locked && !Q() && !PC(), T = tall(), g = gR(), F = S.fl ? .1 : .3, O = [0xD2603A, 0x2F7FC4], oc = ['#C2552A', BLU]; AIR.visible = !!S.air; if (S.air) { AIR.up(A.u); run = .1; }
  LEV.h.rotation.x = A.lv * 2.2; SHF.forEach((m, k) => { const dr = d && d.n === 'o' + k; if (dr) { const p = lab.pick(d.x, d.y, .5); m.position.set(p.x, p.y, .5); } else m.position.set(oX(k), oY(k), .5); m.y.visible = !!(fre && !A.mo && (!d || dr)); if (!dr && !PC() && !(Q() && lab.u < 40 && !tall())) nm('o' + k, at(oX(k), [5.95, 2.95, -.05][Math.floor(k / 2)], 1.05), `${NMo(k)}${lab.u < 46 ? '<br>' : ' '}${k === 1 ? '0.001' : OB[k][1]} kg`, 2); });
  LNO.forEach((q) => q.forEach((m) => { m.visible = false; })); Object.values(GHC).forEach((m) => { m.visible = false; }); FRI.visible = false; GRV.forEach((m) => { m.visible = false; });
  S.ob.forEach((k, i) => { if (k < 0) { if (fre) nm('e' + i, at(lX(i), yT - .3, 0), '여기에 놓기', 0); return; } const m = LNO[k][i], p = dsp(k, i, A.m), mv = A.mo && A.m < p.end; m.visible = true; m.position.set(p.x, p.y, 0); m.rotation.z = p.rz; for (let j = 0; j * F < Math.min(A.m, .95) - .004 && j < 10; j++) { const q = dsp(k, i, j * F), h = ghost(k, i, j); if (j * F >= p.end) break; h.visible = true; h.position.set(q.x, q.y, -.05); h.rotation.z = q.rz; }
    if (mv || !A.m) { const l = .7 + .22 * Math.log10(OB[k][1] / .001); GRV[i].visible = true; GRV[i].scale.y = l * .8; GRV[i].position.set(p.x + (i ? .75 : -.75), p.y + .3, .5); if (S.air && k === 1 && mv && A.m > .05) { FRI.visible = true; FRI.scale.y = .8; FRI.position.set(p.x, p.y + .5, .5); nm('fr', at(p.x + (i ? -.3 : .3), p.y + 1.6, .5), '공기와의 마찰', -6); } } });
  if (A.m > 0 && !S.fl && !(S.air && hasF())) for (let j = 1; j * F <= Math.min(A.m, .9) + .001; j++) nm('f' + j, at(0, yT - 9.8 * (j * F) ** 2, 0), `${f1(j * F)}초`, -12); nm('ar', at(0, 9.85, 1.4), S.air ? '공기 있음' : '진공', -12); if (!A.mo && two() && fre) nm('lv', at(-4, 4.2, .9), '손잡이', 8);
  if (!A.m && two()) S.ob.forEach((k, i) => { if (!i || S.ob[0] !== S.ob[1]) void k; }); if (!A.m) S.ob.forEach((k, i) => { if (k >= 0) nm('w' + i, at(lX(i) * 1.05, yT - 1.9, .5), `${lab.u < 40 ? '' : '<span style="color:#7A55B5">중력</span> '}${+(OB[k][1] * 9.8).toPrecision(3)} N`, 0); });
  chart(V_, (c, ln) => { if (!two()) return; S.ob.forEach((k, i) => { const q = curve(k, S.air), e = Math.min(A.m, q.end); c.strokeStyle = oc[i]; c.lineWidth = i ? 3 : 6; c.setLineDash(i ? [9, 8] : []); c.beginPath(); for (let j = 0; j <= 90; j++) c.lineTo(gx(e * j / 90), gy(vAt(q, e * j / 90))); c.stroke(); c.setLineDash([]); if (A.m) pt(c, gp(e, vAt(q, e)), oc[i], i ? 5 : 8); }); });
  const ls = two() ? S.ob.map((k, i) => { const p = dsp(k, i, A.m), en = A.m >= p.end; return `<tr>${td(`<b style="color:${oc[i]}">${i ? '┅' : '━'} ${NMo(k)}</b>`)}${td(B_(f2(p.ve)) + ' m/s')}${td(en ? B_(f2(p.end)) + ' s' : '&nbsp;')}</tr>`; }).join('') : `<tr>${td('두 물체를 놓아 보세요')}</tr>`;
  const cell = (r, i) => `${NMo(r[i])} ${B_(f2(r[3 + i]))} s`, n = T ? 4 : W.H < 700 ? 2 : cb() > 100 ? 4 : 4, R_ = S.dr.slice(-n), kp = airF(); if (kp && !R_.includes(kp)) R_[0] = kp; const p = tbP(), f = T ? 13 : W.H < 700 || cb() > 100 ? 14 : 16, pad = (s) => s.replaceAll('padding:4px 9px', 'padding:' + (f > 15 ? 4 : 2) + 'px ' + (T ? 6 : 10) + 'px');
  if (T) { tag('lv1', p, 'name', pad(tb(thd(['물체', '속력', '도착 시간']) + ls, f))); tag('tb', { x: p.x, y: p.y + 92 }, 'name', pad(tb(thd(['공기', '왼쪽', '오른쪽']) + (R_.map((r) => `<tr>${td(r[2] ? '있음' : '진공')}${td(cell(r, 0))}${td(cell(r, 1))}</tr>`).join('') || `<tr>${td('&nbsp;')}</tr>`), f))); }
  else { const r = RR(); tag('lv1', { x: r.x + r.w * .24, y: p.y }, 'name', pad(tb(thd(['물체', '속력', '도착 시간']) + ls, f))); tag('tb', { x: r.x + r.w * .73, y: p.y }, 'name', pad(tb(thd(['공기', '왼쪽', '오른쪽']) + (R_.map((q) => `<tr>${td(q[2] ? '있음' : '진공')}${td(cell(q, 0))}${td(cell(q, 1))}</tr>`).join('') || `<tr>${td('&nbsp;')}${td('')}${td('')}</tr>`), f))); if (!cm_()) nm('nt', { x: r.x + r.w / 2, y: W.H - 44 }, '<small>처음 1초는 3배 느리게 보여 줘요. 물체의 크기는 실제와 달라요</small>', 0); }
  btns(V_);
}
const cm_ = () => !!(Q() || PC());
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt; if (!shell.locked) tick(Math.min(.1, dt) * TS);
  const md = S.g + (Q() || '') + (PC()?.k || '') + S.ob + S.air + S.fl; if (md !== mdk) { mdk = md; live = 1; } lab.scene.background.set(S.g === 'g4' ? 0xDCEAF3 : 0xE9EFF0);
  frame(); ({ g1: s1, g2: s2, g3: s3, g4: s4 })[S.g](V_, d, Math.min(.1, dt * TS));
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, bP, blP, tpP, dtP, tyP, gp, stP, shP, laP, lvP, dx: (q, x, y = 0) => ({ x: q.x + x, y: q.y + y }) } };   // 자동 점검용
