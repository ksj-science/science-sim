// 중력이 한 일과 운동 에너지 — ① 수레와 나무 도막 ② 그래프 ③ 자유 낙하 실험 ④ 중력이 한 일과 운동 에너지 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat, bowl } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기




/* ①·② 책상: 1칸 = 10 cm. 나무 도막의 이동 거리(cm) = 4 × (질량 ÷ 300 g) × 속력². 화면 빠르기는 실제의 1/2 */
const MG = [300, 600, 900], dst = (m, v) => 4 * (m + 1) * v * v, F0 = -5.6, CL = 2.2, STX = -9.9, f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);
/* ③·④ 투명 관: 1칸 = 5 cm, 관 아래 끝 높이 Y0. 화면 빠르기는 실제의 1/6. 측정값 = √(2 × 9.8 × 높이) + 작은 측정 오차 */
const Y0 = 2.5, yH = (h) => Y0 + h / 5, WG = [.1, .2], HS = [10, 20, 30], vth = (h) => Math.sqrt(.196 * h), ERR = [.01, -.02, .02, -.01, 0, .01, -.01], rkey = (m, h) => `${m}-${h}`, SL = 6;
const QZ = {
  ec: { t: ['0.6 J', '2.4 J', '1.2 J'], a: 2, w: ['속력을 두 번 곱했는지 확인해 봐요', '맨 앞의 ½을 곱했는지 확인해 봐요', ''] },
  ap: { t: ['4802 J', '490 J', '9604 J'], a: 0, w: ['', '중력이 한 일은 9.8 × 질량 × 낙하한 거리예요', '중력이 한 일은 9.8 × 질량 × 낙하한 거리예요'] },
};
const fresh = () => ({ g: 'g1', m: 0, ct: [0, 0, 0, 0, 0, 0, 0, 0, 0], np: 0, lv: 0, ax: 0, xs: [0], rel: [0, 0], ec: -1, wm: 0, h: 0, rc: {}, nd: 0, bp: 0, br: 0, wk: [0, 0], ek: [0, 0], f1: 0, tr: [0, 0], f2: [0, 0, 0], m2: [0, 0], ap: -1 });
/* m: 수레 위 원판 수, ct: 결과 표(질량 × 속력), np: 민 횟수, lv: 마지막 속력, ax: 그래프 가로축, xs: 본 가로축, rel·ec: 고른 답 / wm: 고른 추, h: 마지막 낙하 높이, rc: 측정 표, nd: 떨어뜨린 횟수, bp: 부딪친 값을 버림, br: 부딪친 값을 기록하려 함 / wk·ek·tr·m2·ap: 고른 답, f1: ④에서 100 g을 떨어뜨림, f2: ④에서 잰 200 g의 속력 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, on: 0, f: F0, v: 0, d: 0, ho: 0, bk: 0, av: 0, mt: 0, fa: 0, t: 0, y: 0, hh: 0, rd: null, vv: 0, au: 0, ed: 0, bu: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };

const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), busy = () => A.on || A.ho > 0 || A.bk || A.fa || A.au, m3 = () => S.ct[0] && S.ct[3] && S.ct[6], s3v = () => S.ct[0] && S.ct[1] && S.ct[2], arr = (m, h) => S.rc[rkey(m, h)] || [], okA = (m, h) => arr(m, h).length >= 5, avg = (m, h) => (okA(m, h) ? +(arr(m, h).reduce((p, q) => p + q, 0) / 5).toFixed(2) : +vth(h).toFixed(2)), wkJ = (m, h) => 9.8 * WG[m] * h / 100, ekJ = (m, v) => .5 * WG[m] * v * v, all3 = () => HS.every((h) => okA(0, h));
const PCS = { rel: { N: ['운동 에너지는 질량에', '운동 에너지는 속력의'], C: ['제곱에 비례한다', '반비례한다', '비례한다', '관계없이 일정하다'], a: [2, 0], w: ['가로축이 질량일 때 점들이 어떻게 놓이는지 봐요', '어느 가로축일 때 점들이 원점을 지나는 곧은 선 위에 놓이나요?'] },
  wk: { N: ['9.8 × 질량(kg)', '× 낙하한 거리(m)'], C: ['100', '0.2', '20', '0.1'], a: [3, 1], w: ['질량의 단위를 kg으로 바꿔요. 100 g은 몇 kg인가요?', '거리의 단위를 m로 바꿔요. 20 cm는 몇 m인가요?'] },
  ek: { N: ['½ × 질량(kg)', '× {속력(m/s)}²'], C: ['0.1', '0.2', '', '100'], a: [0, 2], w: ['질량의 단위를 kg으로 바꿔요', '20 cm에서 떨어뜨린 추의 평균 속력을 표에서 찾아봐요'] },
  tr: { N: ['중력이 추에 한 일은', '두 값의 크기는'], C: ['열에너지로 전환된다', '거의 같다', '운동 에너지로 전환된다', '한쪽이 2배이다'], a: [2, 1], w: ['추가 떨어지는 동안 두 막대가 어떻게 변했나요?', '표에서 같은 높이의 두 값을 견주어 봐요'] },
  m2: { N: ['200 g 추의 속력은', '200 g 추의 운동 에너지는'], C: ['100 g 추의 2배이다', '100 g 추의 4배이다', '100 g 추와 거의 같다'], a: [2, 0], w: ['표에서 같은 높이의 속력을 견주어 봐요', '표에서 같은 높이의 운동 에너지를 견주어 봐요'] } };
const PCk = () => (S.g === 'g2' ? (S.xs.length > 2 && m3() && s3v() && !A.on && !full(S.rel) ? 'rel' : '') : S.g === 'g4' && !busy() ? (!full(S.wk) ? 'wk' : !full(S.ek) ? 'ek' : S.f1 && !full(S.tr) ? 'tr' : full(S.tr) && S.f2.some(Boolean) && !full(S.m2) ? 'm2' : '') : ''), PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => { const k = kit.d && kit.d.n[0] !== 'p' && kit.d.n[0] !== 'n' ? '' : PCk(); if (k === 'ek') PCS.ek.C[2] = f2(avg(0, 20)); return k ? { k, ...PCS[k] } : null; };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => { if (kit.d && kit.d.n[0] !== 'c' && kit.d.n[0] !== 'n') return null; if (S.g === 'g2') return full(S.rel) && S.ec !== 2 && !busy() ? ['ec', 'ec'] : null; if (S.g === 'g4') return full(S.m2) && S.ap !== 0 && !busy() ? ['ap', 'ap'] : null; return null; }, done = { g1: () => m3() && s3v(), g2: () => S.ec === 2, g3: () => all3() && !!S.bp, g4: () => S.ap === 0 };
const qH = (i) => { const w = tall() ? 480 : 370; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 350 : 370), y: W.H - (tall() ? 172 : 122), w: 270, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? (n > 3 ? 188 : 236) : n > 3 ? 280 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - (tall() && n > 3 ? 10 : 26), h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));
const bxm = (w, h, d, m, x = 0, y = 0, z = 0) => sh(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z));

/* ───────── ①·② 책상, 수레, 나무 도막 ───────── */
const DSK = GP(); lab.add(DSK); const STM = fl(0x8D9AA1, { metalness: .6, roughness: .35 }), DKM = fl(0x37434A, { roughness: .5 }), DWD = fl(0xE2B57F, { roughness: .65, clearcoat: .2 });
{ const f = bxm(40, .5, 6.4, DWD, 0, -.25, .3); f.receiveShadow = true; DSK.add(f, bxm(40, 1.2, .2, fl(0xC4915A), 0, -1.05, 3.3)); }
const RUL = mesh(new THREE.BoxGeometry(11.6, .06, 1.05), new THREE.MeshStandardMaterial({ map: tex(2320, 210, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#EEF1F2'); g.addColorStop(1, '#C9D0D3'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#1B2A30'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i <= 110; i++) { const x = (i / 10 + .3) * 200; c.lineWidth = i % 10 ? 2.5 : 5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, i % 10 ? (i % 5 ? 34 : 54) : 72); c.stroke(); if (i % 10 === 0) { c.font = FN(74, 700); c.fillText(i, x + (i ? 0 : 6), 130); } } }), roughness: .35, metalness: .2 }), 5.5, .05, 1.75); DSK.add(sh(RUL));
const CART = GP(); { const B = fl(0x3E7CB5, { roughness: .25, clearcoat: 1 }); CART.add(bxm(CL, .3, 1.3, B, 0, .42, 0), bxm(.12, .5, 1.3, DKM, CL / 2 - .06, .62, 0), bxm(CL * .92, .05, 1.1, DKM, 0, .6, 0)); const pg = rod(.06, .75, STM); pg.position.set(-.1, .95, 0); CART.add(pg); CART.w = []; for (const x of [-.72, .72]) for (const z of [-.68, .68]) { const w = GP(), t = mesh(new THREE.CylinderGeometry(.24, .24, .14, 28), DKM), h = mesh(new THREE.CylinderGeometry(.1, .1, .16, 16), STM), s = bxm(.07, .38, .15, STM); w.add(t, h); t.rotation.x = h.rotation.x = Math.PI / 2; w.add(s); w.position.set(x, .24, z); CART.add(sh(w)); CART.w.push(w); } DSK.add(CART); }
const DSC = [0, 1].map(() => { const g = GP(), m = fl(0xE2B24E, { metalness: .35, roughness: .3 }); g.add(sh(mesh(lathe([[.1, -.13], [.58, -.13], [.62, -.09], [.62, .09], [.58, .13], [.1, .13], [.1, -.13]], 44), m))); g.y = ring(.72, .05); g.y.rotation.x = Math.PI / 2; g.add(g.y); DSK.add(g); return g; });
const BLO = GP(); BLO.add(sh(rbox(1.4, .95, 1.3, .06, fl(0xC98A4B, { roughness: .8, clearcoat: .05 })))); BLO.children[0].position.y = .02; DSK.add(BLO); const LN0 = bxm(.05, .02, 3.1, MM(0xC93A2E), 0, .02, .7), LN1 = bxm(.05, .02, 3.1, MM(0x1F6F5C), 0, .03, .7); DSK.add(LN0, LN1);
{ const s = GP(), p = rod(.07, 2.5, STM); p.position.y = 1.25; s.add(p, bxm(.7, .1, .7, DKM, 0, .05, 0)); s.position.set(-2.2, 0, -1.6); const r = rod(.06, 1.7, STM); r.rotation.x = Math.PI / 2; r.position.set(0, 2.35, .8); s.add(r, bxm(1, .55, .5, DKM, 0, 2.05, 1.5), bxm(.8, .3, .02, MM(0xCFE8C8), 0, 2.1, 1.76)); DSK.add(sh(s)); }
const arw = (c, l, w = .13) => { const g = GP(), m = fl(c, { emissive: c, emissiveIntensity: .25 }), s = mesh(new THREE.CylinderGeometry(w, w, l - w * 3.6, 18), m, 0, (l - w * 3.6) / 2), h = mesh(new THREE.ConeGeometry(w * 2.3, w * 4, 24), m, 0, l - w * 2); g.add(sh(s), sh(h)); return g; };
const VAR = arw(0x2F7FC4, 1, .09), FAR = arw(0xC93A2E, 1, .09); for (const g of [VAR, FAR]) { g.rotation.z = -Math.PI / 2; DSK.add(g); }

/* ───────── ③·④ 스탠드, 투명 관, 추 ───────── */
const TUB = GP(); lab.add(TUB);
{ const f = mesh(new THREE.CylinderGeometry(7, 7, .1, 64), fl(0xDDE5E3, { roughness: .9, clearcoat: 0 }), .4, -.05, 0); f.receiveShadow = true; const p = rod(.12, 10.6, STM); p.position.set(-.1, 5.3, -1.5); TUB.add(f, sh(rbox(5.6, .3, 3.6, .1, DKM)), sh(p)); TUB.children[1].position.set(.5, 0, -.2);
  for (const y of [2.9, 5.7, 9]) { const r = rod(.08, 1, STM), t = mesh(new THREE.TorusGeometry(.62, .07, 10, 40), STM, 0, y, 0); r.rotation.x = Math.PI / 2; r.position.set(-.05, y, -1.05); t.rotation.x = Math.PI / 2; TUB.add(sh(r), sh(t), sh(bxm(.3, .36, .3, DKM, -.1, y, -1.5))); }
  for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(new THREE.CylinderGeometry(.55, .55, 7.1, 44, 1, true), glassMat({ side: s, min: .07, edge: .6 }), 0, Y0 + 3.55, 0); m.renderOrder = s === THREE.BackSide ? 2 : 8; TUB.add(m); }
  const cup = (s) => { const m = mesh(new THREE.CylinderGeometry(.78, .56, 1.3, 40, 1, true), fl(0xF7F3EA, { roughness: .9, clearcoat: 0, side: s, transparent: s === THREE.FrontSide, opacity: s === THREE.FrontSide ? .6 : 1 }), 0, .98, 0); m.renderOrder = s === THREE.FrontSide ? 6 : 0; return m; }; TUB.add(cup(THREE.BackSide), cup(THREE.FrontSide));
  const mt = mesh(new THREE.TorusGeometry(.66, .2, 14, 40), DKM, 0, Y0 - .22, 0); mt.rotation.x = Math.PI / 2; TUB.add(sh(mt), sh(bxm(1.5, .7, .5, DKM, 1.45, Y0 - .22, .2)), bxm(1.25, .46, .02, MM(0xCFE8C8), 1.45, Y0 - .22, .47)); }
const RU2 = mesh(new THREE.BoxGeometry(.8, 6.6, .05), new THREE.MeshStandardMaterial({ map: tex(160, 1320, (c, w, h) => { c.fillStyle = '#FBF6E2'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#20312A'; c.textAlign = 'left'; c.textBaseline = 'middle'; for (let i = 0; i <= 30; i++) { const y = h - (i / 5 + .3) * 200; c.lineWidth = i % 5 ? 3 : 6; c.beginPath(); c.moveTo(w, y); c.lineTo(w - (i % 5 ? 24 : 42), y); c.stroke(); if (i % 5 === 0) { c.font = FN(58, 700); c.fillText(i, 12, y); } } }), roughness: .6 }), -1.2, Y0 + 3, 0); TUB.add(sh(RU2));
const wtG = (h, t, o) => { const g = GP(), m = fl(0xE2B24E, { metalness: .35, roughness: .3, ...(o ? { transparent: true, opacity: .3 } : {}) }), c = mesh(new THREE.CylinderGeometry(.36, .36, h, 36), m, 0, h / 2, 0), k = mesh(new THREE.CylinderGeometry(.12, .2, .16, 24), m, 0, h + .08, 0); g.add(o ? c : sh(c), k); if (!o) { const l = mesh(new THREE.PlaneGeometry(.62, .34), MM(0xffffff, { map: tex(124, 68, (x, w, q) => { x.clearRect(0, 0, w, q); x.fillStyle = '#3A2A0A'; x.font = FN(38, 700); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, q / 2); }), transparent: true }), 0, h / 2, .37); g.add(l); g.y = ring(.62, .05); g.y.position.y = h / 2; g.add(g.y); g.s = rod(.018, 1, MM(0x7A8790)); TUB.add(g.s); } TUB.add(g); return g; };
const WT = [wtG(.62, '100 g'), wtG(1.24, '200 g')], WG_ = [0, 1].map((k) => [0, 1, 2, 3, 4, 5, 6].map(() => wtG(k ? 1.24 : .62, '', 1))), GRA = arw(0xC93A2E, 1.2, .1); GRA.rotation.x = Math.PI; TUB.add(GRA);

/* ───────── 자리 ───────── */
const top_ = () => S.g === 'g1' || S.g === 'g2', cb = () => (PC() ? (tall() ? 262 : 206) : Q() ? (tall() ? 300 : 142) : 14), SR = () => { const T = tall(), h = W.H - W.top - cb(); return top_() ? { x: 0, y: W.top - 6, w: W.W, h: T ? 250 : clamp(h * .4, 150, 236) } : { x: 8, y: W.top - (T ? 0 : 8), w: T ? 306 : Math.max(400, W.W * .34), h }; }, RR = () => { const T = tall(), s = SR(), h = W.H - W.top - cb(); return top_() ? { x: 12, y: s.y + s.h + 8, w: W.W - 24, h: h - s.h - 4 } : { x: s.x + s.w + 10, y: W.top + 4, w: W.W - s.x - s.w - 22, h: h - 8 }; };
const gR = () => { const r = RR(), T = tall(); return T ? { x: r.x, y: r.y + 52, w: r.w, h: Math.min(340, r.h - (Q() ? 96 : cm_() ? 52 : full(S.rel) ? 300 : 250)) } : { x: r.x, y: r.y, w: r.w * .62, h: r.h }; }, AX = () => [[1000, 100, 300], [3.5, .5, 1], [10, 1, 1]][S.ax], gx = (t) => { const g = gR(); return g.x + 56 + t / AX()[0] * (g.w - 90); }, gy = (v) => { const g = gR(); return g.y + g.h - 40 - v / 120 * (g.h - 78); }, gp = (t, v) => ({ x: gx(t), y: gy(v) });
const bX = () => Math.max(0, A.on === 2 || A.ho || A.bk ? A.f : 0), cX = () => A.f - CL / 2, avP = () => at(cX() + CL / 2 + .1, .62, .75), avT = (v) => { const p = avP(); return { x: p.x + v * avU(), y: p.y }; }, avU = () => (tall() ? 52 : 74), dcY = (i) => .76 + i * .27, dcP = (k) => (k ? at(cX() - .1, dcY(S.m - 1), .3) : at(STX, .16 + (1 - S.m) * .27, 1.2)), ctP = () => at(cX() - .1, .9, .3), stk = () => at(STX, .3, 1.2);
const wtP = (k = S.wm) => (k === S.wm ? at(0, A.y + (k ? .62 : .31), .4) : at(2.55, .3 + (k ? .62 : .31), .3)), hP = (h) => at(0, yH(h) + (S.wm ? .62 : .31), .4), rdP = () => (tall() ? { x: at(1.45, 0, 0).x + 10, y: at(0, Y0 + 1.2, 0).y } : at(2.1, Y0 + 1.3, .3)), trP = () => at(tall() ? 2.5 : 2.9, 7.6, 0), tbP = () => { const r = RR(); return { x: r.x + r.w / 2, y: r.y + (tall() ? 40 : 14) }; }, tbC = () => { const p = tbP(); return { x: p.x, y: p.y + 120 }; };
const BT = () => { if (shell.locked) return []; if (S.g === 'g2') return [['n0', '질량', S.ax === 0], ['n1', '속력', S.ax === 1], ['n2', '(속력)²', S.ax === 2]]; if (S.g === 'g3' && !A.fa && !A.rd && !A.au && S.h && arr(S.wm, S.h).length && !okA(S.wm, S.h) && [0, 1].some((m) => HS.some((h) => okA(m, h)))) return [['n5', `${S.h} cm에서 남은 횟수 이어 재기`]]; return []; };
const bP = (n) => { if (n === 'n5') { const r = RR(); return { x: r.x + r.w / 2, y: W.H - 60, w: 320, h: 48 }; } const g = gR(), i = +n[1]; return tall() ? { x: g.x + 180 + i * 130, y: g.y - 27, w: 118, h: 42 } : { x: g.x + g.w - 330 + i * 118, y: g.y + 24, w: 108, h: 38 }; };
function frame(snap) {
  const F = (f, pi) => lab.frame(f, SR(), { snap, pitch: pi }); if (top_()) return F({ x: tall() ? .1 : -.2, y: .95, z: 0, w: tall() ? 25.4 : 23, h: 4.3 }, .42); F({ x: tall() ? .75 : .9, y: 5.1, z: 0, w: tall() ? 6.5 : 7.6, h: 11.4 }, .08);
}
W.onSize = () => { yaw0(); lab.yaw = lab.y0; frame(true); lab.touch(600); }; const yaw0 = () => { lab.y0 = 0; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' });
const pushH = (v) => (busy() ? look(() => at(1, .5, 0), '나무 도막이 어디까지 밀려가는지 봐요') : H(avP, () => avT(v), '노란 점을 오른쪽으로 끌었다 놓아 수레를 밀어요. 길게 끌수록 빨라요')), dcH = (k) => H(() => dcP(k), () => (k ? stk() : ctP()), k ? '원판을 내려놓아요' : '300 g 원판을 수레에 올려요');
const mH = () => { if (busy()) return pushH(1); const i = [0, 3, 6].findIndex((k) => !S.ct[k]); return S.m < i ? dcH(0) : S.m > i ? dcH(1) : pushH(1); }, sH = () => { if (busy()) return pushH(1); if (S.m) return dcH(1); return pushH([0, 1, 2].find((k) => !S.ct[k]) + 1); };
const fallH = () => { if (A.fa || A.au) return look(() => wtP(), '추가 관을 지나는 모습을 봐요'); if (A.rd) return A.rd.b ? look(rdP, '추가 관에 부딪쳤어요. 이 값을 어디에 놓을지 골라요') : H(rdP, tbC, '잰 값을 표로 끌어요'); const h = HS.find((q) => arr(S.wm, q).length && !okA(S.wm, q)) || HS.find((q) => !okA(S.wm, q)) || 20; return BT().length ? btH('n5', '눌러서 남은 횟수를 이어 재요') : H(wtP, () => hP(h), '추를 눈금까지 끌어 올렸다가 놓아요'); };
const MISSIONS = [
  { id: 'push1', tab: 'g1', label: '첫밀기', text: '수레 앞의 노란 점을 오른쪽으로 끌었다 놓아 수레를 밀어 보세요', ok: () => S.np > 0 && S.ct.some(Boolean), hint: () => pushH(1) },
  { id: 'mass3', tab: 'g1', label: '질량바꿈', text: '속력은 1 m/s로 같게 하고, 원판을 올려 수레의 질량을 300, 600, 900 g으로 바꿔 보세요', ok: () => !!m3(), hint: mH },
  { id: 'speed3', tab: 'g1', label: '속력바꿈', text: '이번에는 300 g 수레를 1, 2, 3 m/s로 밀어 이동 거리를 견주어 보세요', ok: () => !!s3v(), hint: sH },
  { id: 'axes', tab: 'g2', label: '가로축', text: '그래프의 가로축을 세 가지로 바꿔 보며 점들이 놓인 모양을 견주어 보세요', ok: () => S.xs.length > 2 && m3() && s3v(), hint: () => (!m3() ? mH() : !s3v() ? sH() : btH('n' + [0, 1, 2].find((k) => !S.xs.includes(k)), '눌러서 가로축을 바꿔요')) },
  { id: 'relate', tab: 'g2', label: '비례관계', text: '이동 거리는 수레의 운동 에너지에 비례해요. 운동 에너지는 질량, 속력과 어떤 관계인가요?', ok: () => full(S.rel), hint: () => look(() => b2G(0), '가로축을 바꿔 본 모습을 떠올려 카드를 점선 칸으로 끌어요') },
  { id: 'ekCalc', tab: 'g2', label: '식계산', text: '질량 0.6 kg인 수레가 2 m/s로 움직여요. 수레의 운동 에너지는 몇 J인가요?', ok: () => S.ec === 2, hint: () => look(() => { const r = RR(); return tall() ? { x: r.x + r.w / 2, y: r.y } : { x: r.x + r.w * .81, y: r.y + 150 }; }, '식에 질량과 속력을 넣어 계산해요') },
  { id: 'drop1', tab: 'g3', label: '첫낙하', text: '추를 관 위쪽으로 끌어 올렸다가 놓고, 잰 속력을 표에 옮겨 보세요', ok: () => Object.values(S.rc).some((q) => q.length), hint: fallH },
  { id: 'bump', tab: 'g3', label: '부딪침', text: '같은 높이에서 되풀이해 재요. 추가 관에 부딪쳐 잘못 잰 값은 휴지통에 버리세요', ok: () => !!S.bp, hint: fallH },
  { id: 'avg5', tab: 'g3', label: '5회평균', text: '한 높이에서 다섯 번 재어 평균을 구해 보세요', ok: () => [0, 1].some((m) => HS.some((h) => okA(m, h))), hint: fallH },
  { id: 'heights', tab: 'g3', label: '세높이', text: '100 g 추로 10, 20, 30 cm에서 떨어뜨렸을 때의 평균 속력을 모두 구해 보세요', ok: () => all3(), hint: () => (S.wm && !busy() && !A.rd ? H(() => wtP(0), () => wtP(1), '100 g 추를 관 아래 컵으로 끌어요') : fallH()) },
  { id: 'work', tab: 'g4', label: '중력의일', text: '100 g 추가 20 cm 낙하하는 동안 중력이 한 일을 구해요. 식에 알맞은 수를 넣으세요', ok: () => full(S.wk), hint: () => look(() => b2G(0), '질량은 kg, 거리는 m로 바꾼 수 카드를 점선 칸으로 끌어요') },
  { id: 'kinetic', tab: 'g4', label: '운동E', text: '이 추의 운동 에너지를 구해요. 식에 알맞은 수를 넣으세요', ok: () => full(S.ek), hint: () => look(() => b2G(1), '표에서 20 cm일 때의 평균 속력을 찾아 카드를 점선 칸으로 끌어요') },
  { id: 'transfer', tab: 'g4', label: '전환보기', text: '100 g 추를 끌어 올려 떨어뜨리며 두 막대가 변하는 모습을 견주어 보세요', ok: () => !!S.f1, hint: () => (A.fa ? fallH() : S.wm ? H(() => wtP(0), () => wtP(1), '100 g 추를 관 아래 컵으로 끌어요') : H(wtP, () => hP(30), '추를 눈금까지 끌어 올렸다가 놓아요')) },
  { id: 'same', tab: 'g4', label: '일과E', text: '중력이 한 일과 운동 에너지는 어떤 관계인가요?', ok: () => full(S.tr), hint: () => look(() => b2G(0), '두 막대와 표의 값을 견주어 보고 카드를 점선 칸으로 끌어요') },
  { id: 'mass200', tab: 'g4', label: '200g', text: '이번에는 200 g 추로 바꿔 떨어뜨려 보세요', ok: () => S.f2.some(Boolean), hint: () => (A.fa ? fallH() : S.wm ? H(wtP, () => hP(20), '추를 눈금까지 끌어 올렸다가 놓아요') : H(() => wtP(1), () => wtP(0), '200 g 추를 관 아래 컵으로 끌어요')) },
  { id: 'cmp200', tab: 'g4', label: '추비교', text: '같은 높이에서 떨어뜨린 두 추를 견주어 정리해 보세요', ok: () => full(S.m2), hint: () => look(() => b2G(0), '표에서 같은 높이의 두 추를 견주어 보고 카드를 점선 칸으로 끌어요') },
  { id: 'apply', tab: 'g4', label: '매문제', text: '질량 1 kg인 매가 정지 상태에서 490 m를 자유 낙하 해요. 이때 매의 운동 에너지는 몇 J인가요?', ok: () => S.ap === 0, hint: () => look(qS, '매가 낙하하는 동안 중력이 한 일을 구해 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 수레 밀기', name: '수레로 나무 도막 밀기' }, { id: 'g2', tab: '2 그래프', name: '운동 에너지와 질량, 속력' }, { id: 'g3', tab: '3 자유 낙하', name: '떨어지는 추의 속력 재기' }, { id: 'g4', tab: '4 일과 에너지', name: '중력이 한 일과 운동 에너지' }];
const shell = new StageShell({
  unit: '15-3-3-2-01', title: '운동 에너지', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ cartCells: S.ct.filter(Boolean).length, fallAvgs: [0, 1].flatMap((m) => HS.map((h) => okA(m, h))).filter(Boolean).length, bumpTried: S.br }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const ct = {}, fr_ = {}, fa = {}, wi = {}, ei = {}, W4 = full(S.wk) && full(S.ek); S.ct.forEach((q, i) => { if (q) ct[`${MG[Math.floor(i / 3)]}-${i % 3 + 1}`] = dst(Math.floor(i / 3), i % 3 + 1); }); [0, 1].forEach((m) => HS.forEach((h, i) => { const k = `${m ? 200 : 100}-${h}`; if (arr(m, h).length) fr_[k] = arr(m, h); if (okA(m, h)) fa[k] = avg(m, h); if (W4 && (!m || S.f2[i])) { wi[k] = +f3(wkJ(m, h)); ei[k] = +f3(ekJ(m, m ? S.f2[i] : avg(0, h))); } }));
  if (!shell.locked) window.SimBridge.setState({ tab: top_() ? 'cart' : 'fall', cartMassG: MG[S.m], cartSpeed: S.lv || null, lastBlockDist: A.d ? A.d : null, cartTable: ct, cartPushes: S.np, graphX: ['mass', 'speed', 'speed2'][S.ax], graphXUsed: S.xs.map((k) => ['mass', 'speed', 'speed2'][k]), showEkFormula: full(S.rel), cartEk: full(S.rel) && S.lv ? +(.5 * MG[S.m] / 1000 * S.lv ** 2).toFixed(2) : null, fallMassG: S.wm ? 200 : 100, fallHeightCm: S.h || null, lastMeterSpeed: A.vv || null, fallRecords: fr_, fallAvg: fa, drops: S.nd, bumpHappened: S.nd > 2, bumpRecorded: S.br, bumpDiscarded: S.bp, workInput: wi, ekInput: ei, transferViewUsed: S.f1 });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; if (g === 'g4' && !S.f1) S.wm = 0; enter(); }
function enter() { W.size(); A = fr(); yaw0(); lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['운동하는 물체가 가지는 에너지를 <b>운동 에너지</b>라고 해요. 수레의 운동 에너지가 나무 도막을 밀고 가는 일로 전환되므로, 운동 에너지가 클수록 이동 거리가 길어요', 'g2'], g2: ['½ × 0.6 kg × (2 m/s)² = 1.2 J이에요. 운동 에너지는 질량에 비례하고 속력의 제곱에 비례해요', 'g3'], g3: ['여러 번 재어 평균을 내면 측정 오차를 줄일 수 있어요. 이제 떨어지는 추의 에너지를 구해 봐요', 'g4'], g4: ['9.8 × 1 × 490 = 4802 J이에요. 자유 낙하 하는 동안 중력이 한 일은 운동 에너지로 전환돼요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (Z.a >= 0 && i !== Z.a) { wrong(); hi({ x: W.W / 2, y: qS().y - 110 }, Z.w[i], 3800); return; } S[s] = i; if (S.g === 'g4') S.pk = `${S.ob}|${S.air}`; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function bt(n) { if (n === 'n5') { A.au = 1; A.t = 0; } else { S.ax = +n[1]; if (!S.xs.includes(S.ax)) S.xs.push(S.ax); } sound.tock(); live = 1.2; }
const start = (v) => { S.np++; S.lv = v; A.on = 1; A.f = F0; A.v = v; A.mt = 0; A.d = 0; sound.ding(); }, fall = (h) => { S.h = h; S.nd++; A.hh = h; A.t = 0; A.fa = 1; A.ed = 0; A.vv = 0; A.bu = S.g === 'g3' && !S.bp && S.nd >= 3 ? 1 : 0; sound.tock(); };
const meas = (m, h, n) => +(vth(h) + ERR[(n + h / 10 + m * 2) % 5]).toFixed(2), rec = (v) => { const k = rkey(S.wm, S.h); (S.rc[k] = arr(S.wm, S.h)).push(v); if (S.rc[k].length === 5) sound.chime(); else sound.ding(); };
function tick(dt) {
  if (A.on === 1) { const o = A.f; A.f = Math.min(0, A.f + 5 * A.v * dt); run = .1; if (o < -2.2 && A.f >= -2.2) { A.mt = A.v; sound.tap(); } if (A.f >= 0) { A.on = 2; sound.tock(); } }
  else if (A.on === 2) { const m = S.m, e = dst(m, S.lv) / 10; A.v = Math.max(0, A.v - 12.5 / (m + 1) * dt / 2); A.f = Math.min(e, A.f + 5 * A.v * dt); run = .1; if (A.v <= 0 || A.f >= e) { A.f = e; A.on = 0; A.ho = 3.2; A.d = dst(m, S.lv); S.ct[m * 3 + S.lv - 1] = 1; sound.ding(); talk(); push(); } }
  else if (A.ho > 0) { A.ho -= dt; run = .1; if (A.ho <= 0) { A.ho = 0; A.bk = 1; A.d = 0; } } else if (A.bk) { A.f = damp(A.f, F0, 9, dt); run = .1; if (A.f - F0 < .02) { A.f = F0; A.bk = 0; A.mt = 0; talk(); } }
  if (A.fa) { const T = vth(A.hh) / 9.8, o = A.t; A.t += dt / SL; run = .1; const s = 490 * A.t * A.t; A.y = s < A.hh ? yH(A.hh - s) : Math.max(.42, Y0 - (s - A.hh) / 5); if (A.bu && s > A.hh * .45 && A.bu < 2) { A.bu = 2; sound.wood?.(); hi({ x: at(0, 0, 0).x + 60, y: at(0, yH(A.hh * .5), 0).y - 40 }, '추가 관에 부딪쳤어요!', 2600); } if (o < T && A.t >= T) { A.vv = A.bu ? +(vth(A.hh) * .85).toFixed(2) : meas(S.wm, A.hh, S.g === 'g4' ? 4 : arr(S.wm, A.hh).length); sound.tap(); } if (A.y <= .42 && A.t > T) { A.fa = 0; A.ed = 1; sound.tock(); if (S.g === 'g3') { if (okA(S.wm, A.hh) && !A.bu) hi({ x: W.W / 2, y: W.top + 100 }, '이 높이는 이미 다섯 번 쟀어요', 2000); else A.rd = { v: A.vv, b: A.bu ? 1 : 0 }; } else if (S.wm) { S.f2[A.hh / 10 - 1] = A.vv; if (!S.f1) hi({ x: at(0, 0, 0).x + 60, y: W.top + 100 }, '이번에는 100 g 추로 바꿔 떨어뜨려 봐요', 2600); } else S.f1 = 1; talk(); push(); } }
  if (A.au) { run = .1; A.t += dt; if (A.t > .45) { A.t = 0; S.nd++; const v = meas(S.wm, S.h, arr(S.wm, S.h).length); A.vv = v; rec(v); if (okA(S.wm, S.h)) { A.au = 0; talk(); push(); } } }
}

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const near = (n, p, r = 30) => { const e = Math.hypot(x - p.x, y - p.y); return e < r ? { n, x: p.x, y: p.y, e } : null; };
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(), b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  if (A.ho > 0) A.ho = .01; if (busy()) return null;
  if (top_()) return best([near('v0', avP(), 34), S.m < 2 ? near('m0', dcP(0), 36) : null, S.m ? near('m1', dcP(1), 34) : null]);
  if (A.rd) return bx('r0', { ...rdP(), w: 110, h: 50 });
  return best([near('w0', wtP(), 40), near('w1', wtP(1 - S.wm), 40)]);
}
function grab(d) { live = .3; if (d && d.n === 'w0') { A.ed = 0; A.vv = 0; } }
function move(d) {
  live = .3; const n = d.n;
  if (n === 'v0') { const v = clamp(Math.round((d.x - avP().x) / avU()), 0, 3); if (v !== A.av) { A.av = v; sound.tap(); } }
  else if (n === 'w0') { const y = lab.pick(d.x, d.y, 0).y - (S.wm ? .62 : .31), h = clamp(Math.round((y - Y0) / 2) * 10, 0, 30); if (h !== A.hh) { A.hh = h; if (h) sound.tap(); } A.y = h ? yH(h) : clamp(y, .42, Y0 - .1); }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1]; live = .8; if (cancel) { A.av = 0; if (n === 'w0') A.y = .42; talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n === 'v0') { const v = A.av; A.av = 0; if (v) start(v); else hi({ x: d.x + 60, y: d.y - 80 }, '오른쪽으로 길게 끌어요', 1800); }
  else if (n === 'm0') { const p = ctP(); if (Math.hypot(d.x - p.x, d.y - p.y) < Math.max(70, lab.u * 1.7)) { S.m++; A.d = 0; sound.ding(); } else hi({ x: d.x, y: d.y - 80 }, '수레 위로 끌어요', 1800); }
  else if (n === 'm1') { if (Math.abs(d.x - ctP().x) > lab.u * 1.3 || still === false && d.y > ctP().y + 60) { S.m--; A.d = 0; sound.tock(); } }
  else if (n === 'r0') { const t = trP(), r = RR(); if (Math.hypot(d.x - t.x, d.y - t.y) < 62) { if (A.rd.b) { S.bp++; sound.chime(); hi({ x: t.x, y: t.y + 60 }, '잘못 잰 값을 버렸어요. 같은 높이에서 다시 재요', 2600); } else sound.tock(); A.rd = null; } else if (d.x > r.x - 10) { if (A.rd.b) { S.br++; wrong(); hi({ x: d.x, y: d.y - 90 }, '추가 관에 부딪쳤을 때 잰 값이에요. 이 값을 평균에 넣어도 될까요?', 3400); } else { rec(A.rd.v); A.rd = null; } } else hi({ x: d.x + 60, y: d.y - 80 }, '표나 휴지통으로 끌어요', 1800); }
  else if (n === 'w0') { if (A.hh) fall(A.hh); else { A.y = .42; hi({ x: d.x + 80, y: d.y - 90 }, '10 cm 눈금보다 높이 끌어 올려요', 2000); } }
  else if (n === 'w1') { const p = at(0, 1.4, 0); if (Math.hypot(d.x - p.x, d.y - p.y) < lab.u * 1.8) { S.wm ^= 1; A.vv = 0; A.ed = 0; sound.ding(); } else hi({ x: d.x, y: d.y - 90 }, '관 아래의 컵으로 끌어요', 1800); }
  talk(); push();
}
function key() {
  const P = PC(); if (busy()) return; if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (top_()) { const i = [0, 3, 6, 1, 2].find((k) => !S.ct[k]); if (i === undefined) { if (S.g === 'g2' && S.xs.length < 3) bt('n' + [0, 1, 2].find((k) => !S.xs.includes(k))); else start(1); } else { S.m = Math.floor(i / 3); start(i % 3 + 1); } }
  else if (A.rd) { if (A.rd.b) S.bp++; else rec(A.rd.v); A.rd = null; sound.ding(); } else if (BT().length) bt('n5');
  else if (S.g === 'g3') fall(HS.find((h) => !okA(S.wm, h)) || 20); else { if (S.f1 && !S.f2.some(Boolean)) S.wm = 1; fall(20); }
  live = 1.2; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; };
const dot = (c, p, r = 14) => { c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); };
const hide = () => { DSK.visible = TUB.visible = false; }, cm_ = () => !!(Q() || PC()), CO = ['#2F7FC4', '#2E8B57', '#D2603A'], pt = (c, p, col, r = 7) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); };
/* 책상 장면 */
function desk(V_, d) {
  DSK.visible = true; const T = tall(), fre = !shell.locked && !cm_() && !busy(), x = cX(); CART.position.set(x, 0, 0); CART.w.forEach((w) => { w.rotation.z = -(x - F0) / .24; }); BLO.position.set(bX() + .7, 0, 0); LN0.position.x = 0; LN1.visible = !!(A.ho > 0); LN1.position.x = bX();
  DSC.forEach((g, i) => { const on = i < S.m, dr = d && ((d.n === 'm0' && i === S.m) || (d.n === 'm1' && i === S.m - 1)); if (dr) { const p = lab.pick(d.x, d.y, .8); g.position.set(p.x, Math.max(.3, p.y), .8); } else g.position.set(on ? x - .1 : STX, on ? dcY(i) : .14 + (1 - i) * .27, on ? 0 : .9); g.y.visible = !!(fre && (dr || (!d && (i === S.m || i === S.m - 1)))); });
  const v = A.on ? A.v : A.av; VAR.visible = !!(v > .2); if (VAR.visible) { VAR.position.set(x - .4, 1.95, .1); VAR.scale.y = v * (A.on ? 1 : avU() / lab.u); } FAR.visible = A.on === 2; if (FAR.visible) { FAR.position.set(bX() + .2, 1.35, .1); FAR.scale.y = 1.6; nm('ff', at(bX() + 1.2, 1.6, 0), '수레가 나무 도막을 미는 힘', -62); }
  if (fre || (d && d.n === 'v0')) V_.front = (c) => { const p = avP(); if (d && d.n === 'v0') { c.strokeStyle = '#F2B138'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(Math.max(p.x, d.x), p.y); c.stroke(); for (let k = 1; k < 4; k++) { c.fillStyle = k <= A.av ? '#1F6F5C' : '#fff'; c.strokeStyle = '#1F6F5C'; c.lineWidth = 2; c.beginPath(); c.arc(p.x + k * avU(), p.y, 5, 0, 7); c.fill(); c.stroke(); } dot(c, { x: clamp(d.x, p.x, p.x + avU() * 3.3), y: p.y }, 13); } else dot(c, p, 13); };
  if (A.on === 1) nm('vv', at(x + .4, 2, 0), '수레의 속력', -44); if (!cm_() && S.g === 'g1') nm('nt', T ? { x: W.W / 2, y: W.H - 44 } : { x: 158, y: W.H - 44 }, '<small>실제의 1/2 빠르기로 보여 줘요</small>', 0);
  if (!(A.ho > 0)) nm('cm', at(x - .1, 0, .7), `수레 <b>${MG[S.m]} g</b>`, 12); if (!A.on && !A.ho && !A.bk && S.m < 2) nm('ds', at(STX, 0, 1.2), '원판 300 g', 12); if (d && d.n === 'v0') nm('sv', at(x, 2, 0), A.av ? `<b style="font-size:20px">${A.av} m/s</b>` : '오른쪽으로 끌기', -34); nm('mt', at(-2.2, 2.35, .6), A.mt ? `<b>${f1(A.mt)} m/s</b>` : '속력 측정기', -30);
  if (A.ho > 0) nm('rs', at(bX() / 2 + (bX() < 3 ? 2.6 : 0), 0, 1.75), `나무 도막의 이동 거리 <b style="font-size:20px">${f1(A.d)} cm</b>`, bX() < 3 ? -46 : -46);
}
const cell = (m, v) => { const k = m * 3 + v - 1, now = A.ho > 0 && S.m === m && S.lv === v; return td(S.ct[k] ? `<b>${dst(m, v)}</b>` : '&nbsp;', 'text-align:center;' + (now ? 'background:#FBE3A8;' : (m === 0 || v === 1) ? 'background:#EEF6F2;' : '')); };
const ctab = (p, sz, pd) => tag('tb', p, 'name', tb(`<tr>${td('', '')}${[1, 2, 3].map((v) => td(`${v} m/s`, 'text-align:center')).join('')}</tr>` + [0, 1, 2].map((m) => `<tr>${td(`<b style="color:${CO[m]}">수레 ${MG[m]} g</b>`)}${[1, 2, 3].map((v) => cell(m, v)).join('')}</tr>`).join(''), sz).replaceAll('padding:4px 9px', `padding:${pd}`));
function s1(V_, d) {
  hide(); desk(V_, d); const r = RR(), T = tall(), L_ = W.H < 700; nm('tt', { x: r.x + r.w / 2, y: r.y + (T ? 24 : 6) }, '나무 도막의 이동 거리(cm)', 0); ctab({ x: r.x + r.w / 2, y: r.y + (T ? 64 : 42) }, T ? 20 : L_ ? 18 : 22, T ? '14px 32px' : L_ ? '8px 44px' : '14px 54px');
}
function s2(V_, d) {
  hide(); desk(V_, d); const r = RR(), T = tall(), g = gR(), [xm, xs, xl] = AX(), kx = (m, v) => [MG[m], v, v * v][S.ax];
  under(V_, (c) => {
    c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 14); c.fill(); c.lineJoin = c.lineCap = 'round'; c.font = FN(14, 600); c.textBaseline = 'middle'; const ln = (t, v, s, w, col, k = 1) => { c.strokeStyle = col; c.lineWidth = k; c.beginPath(); c.moveTo(gx(t), gy(v)); c.lineTo(gx(s), gy(w)); c.stroke(); };
    for (let t = 0; t <= xm + 1e-6; t += xs) { const b = Math.abs(t / xl - Math.round(t / xl)) < 1e-6; ln(t, 0, t, 120, b ? '#D6E0DB' : '#EDF1EF'); if (b) { c.fillStyle = '#54655D'; c.textAlign = 'center'; c.fillText(Math.round(t), gx(t), gy(0) + 16); } } for (let v = 0; v <= 120; v += 20) { ln(0, v, xm, v, '#D6E0DB'); if (v && (g.h > 170 || v % 40 === 0)) { c.fillStyle = '#54655D'; c.textAlign = 'right'; c.fillText(v, gx(0) - 7, gy(v)); } }
    ln(0, 0, xm, 0, '#54655D', 1.6); ln(0, 0, 0, 120, '#54655D', 1.6); c.fillStyle = '#20312A'; c.textAlign = 'left'; c.fillText('이동 거리(cm)', g.x + 10, g.y + 16); c.textAlign = 'right'; if (!T && BT().length) c.fillText('가로축', g.x + g.w - 392, g.y + 24); c.fillText(['수레의 질량(g)', '수레의 속력(m/s)', '(속력)²'][S.ax], g.x + g.w - 12, g.y + g.h - 9);
    const U = [0, 1, 2]; if (S.ax === 0) U.forEach((v) => { const k = U.filter((m) => S.ct[m * 3 + v]); if (k.length > 1) { const m = Math.max(...k); ln(0, 0, MG[m], dst(m, v + 1), '#A9B8B0', 2); c.fillStyle = '#54655D'; c.textAlign = 'left'; c.fillText(`${v + 1} m/s`, gx(MG[m]) + 10, gy(dst(m, v + 1))); } });
    else U.forEach((m) => { const k = U.filter((v) => S.ct[m * 3 + v]); if (k.length > 1) { const v = Math.max(...k) + 1; c.strokeStyle = CO[m]; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); for (let i = 0; i <= 40; i++) { const u = v * i / 40; c.lineTo(gx(S.ax === 1 ? u : u * u), gy(dst(m, u))); } c.stroke(); c.setLineDash([]); c.fillStyle = CO[m]; c.textAlign = 'left'; c.fillText(`${MG[m]} g`, gx(kx(m, v)) + 10, gy(dst(m, v))); } });
    S.ct.forEach((q, i) => { if (q) { const m = Math.floor(i / 3), v = i % 3 + 1; pt(c, gp(kx(m, v), dst(m, v)), CO[m]); } }); c.restore();
  });
  if (T) nm('ax', { x: g.x + 60, y: g.y - 40 }, '가로축', 0); btns(V_); const show = !T || !cm_(), F_ = full(S.rel), p = T ? { x: r.x + r.w / 2, y: g.y + g.h + 14 } : { x: g.x + g.w + (r.w - g.w) / 2, y: r.y + (F_ ? 0 : 4) };
  if (show) { ctab({ x: p.x, y: p.y }, T ? 17 : 16, T ? '6px 26px' : g.h < 260 ? '4px 18px' : '8px 20px'); }
  if (F_) { const e = !T ? { x: p.x, y: p.y + (g.h < 260 ? 142 : 164) } : cm_() ? { x: p.x, y: g.y + g.h + 8 } : { x: p.x, y: p.y + 156 }; nm('fm', e, `<b>운동 에너지(J) = ½ × 질량(kg) × {속력(m/s)}²</b>${!cm_() && S.lv ? `<br>마지막에 민 수레: ½ × ${f1(MG[S.m] / 1000)} × ${S.lv}² = <b>${f2(.5 * MG[S.m] / 1000 * S.lv ** 2)} J</b>` : ''}`, 0); }
}
/* 투명 관 장면 */
function tube(V_, d) {
  TUB.visible = true; const T = tall(), fre = !shell.locked && !cm_() && !busy() && !A.rd, w = S.wm, t = A.t; if (!A.fa && !(d && d.n === 'w0')) A.y = .42; const dr = d && d.n === 'w0', wob = A.fa && A.bu > 1 ? Math.sin(t * 160) * .16 * Math.exp(-(t - .1) * 6) : 0;
  WT.forEach((g, k) => { const me = k === w; if (d && d.n === 'w1' && !me) { const p = lab.pick(d.x, d.y, .6); g.position.set(p.x, p.y - .4, .6); } else g.position.set(me ? wob : 2.55, me ? A.y : .3, 0); g.rotation.z = me ? wob * .8 : 0; g.y.visible = !!(fre && (!d || (me ? dr : d.n === 'w1'))); face(g.y); g.s.visible = !!(me && dr && A.hh); if (g.s.visible) { const a_ = A.y + (k ? 1.4 : .78), b = 10.2; g.s.position.set(0, (a_ + b) / 2, 0); g.s.scale.set(1, b - a_, 1); } });
  WG_.forEach((q, k) => q.forEach((g, i) => { const s = 490 * (i * .04) ** 2; g.visible = !!(k === w && (A.fa || A.ed) && !A.bu && t > i * .04 + .004 && s < A.hh); g.position.set(0, yH(A.hh - s), -.02); }));
  GRA.visible = !!(A.fa && A.y > Y0); if (GRA.visible) { GRA.position.set(.95, A.y + .6, .2); nm('gr', at(1.7, A.y + .2, .2), '중력', -12); } if ((dr || A.fa) && A.hh) { nm('hh', at(1.75, yH(A.hh), 0), `낙하 높이 <b>${A.hh} cm</b>`, -34); }
  under(V_, (c) => { if ((dr || A.fa || A.ed) && A.hh) { const p = at(-.8, yH(A.hh), 0), q = at(1, yH(A.hh), 0); c.strokeStyle = '#C93A2E'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); c.setLineDash([]); } });
  if (!cm_() && !BT().length) { const r = RR(); nm('nt', { x: r.x + r.w / 2, y: W.H - 40 }, `<small>실제의 1/6 빠르기로 보여 줘요. 공기 저항은 생각하지 않아요${S.g === 'g4' && !all3() ? '. ③에서 재지 않은 속력은 예시 측정값이에요' : ''}</small>`, 0); } if (A.ed && !A.bu && !A.rd && A.hh && !cm_()) nm('gs', at(T ? 1.5 : 2.2, yH(A.hh * .45), 0), '<small>0.04초마다의 모습</small>', -12);
  nm('ru', at(-1.2, Y0 + 6.3, 0), '높이(cm)', -26); nm('me', at(1.45, Y0 - .22, .5), A.vv ? `<b>${f2(A.vv)} m/s</b>` : '속력 측정기', -13); if (!d && !busy()) nm('w1', at(2.55, .3, .4), `${w ? 100 : 200} g 추`, 10);
}
function s3(V_, d) {
  hide(); tube(V_, d); const p = tbP(), T = tall(), L_ = W.H < 700, m = S.wm, rows = [0, 1, 2, 3, 4].map((i) => `<tr>${td(`${i + 1}회`)}${HS.map((h) => td(arr(m, h)[i] ? B_(f2(arr(m, h)[i])) : '&nbsp;', 'text-align:center')).join('')}</tr>`).join('');
  tag('tb', p, 'name', `<div style="text-align:center;font-size:${T ? 15 : 18}px;padding:4px 0"><b>${m ? 200 : 100} g 추</b>의 속력(m/s)</div>` + tb(`<tr>${td('낙하 높이')}${HS.map((h) => td(`${h} cm`, 'text-align:center')).join('')}</tr>${rows}<tr style="background:#E4F1EA">${td('<b>평균</b>')}${HS.map((h) => td(okA(m, h) ? `<b>${f2(avg(m, h))}</b>` : '&nbsp;', 'text-align:center')).join('')}</tr>`, T ? 17 : L_ ? 18 : 21).replaceAll('padding:4px 9px', T ? 'padding:10px 16px' : L_ ? 'padding:7px 34px' : 'padding:10px 40px'));
  const q = rdP(), t = trP(); if (A.rd) under(V_, (c) => { c.save(); c.translate(t.x, t.y); c.strokeStyle = c.fillStyle = '#54655D'; c.lineWidth = 3.5; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(-18, -14); c.lineTo(-14, 24); c.lineTo(14, 24); c.lineTo(18, -14); c.moveTo(-24, -14); c.lineTo(24, -14); c.moveTo(-8, -14); c.lineTo(-8, -21); c.lineTo(8, -21); c.lineTo(8, -14); for (const x of [-6, 0, 6]) { c.moveTo(x, -5); c.lineTo(x * .8, 16); } c.stroke(); c.restore(); });
  if (A.rd) { nm('tr', t, '휴지통', 30); V_.front = (c) => card(W, c, { x: d && d.n === 'r0' ? d.x : q.x, y: d && d.n === 'r0' ? d.y : q.y, w: 104, h: 46 }, f2(A.rd.v) + ' m/s'); } btns(V_);
}
function s4(V_, d) {
  hide(); tube(V_, d); const r = RR(), T = tall(), p = tbP(), W4 = full(S.wk) && full(S.ek), low = r.h < 420, HH = T ? 250 : low ? Math.min(250, r.h - 4) : Math.min(280, r.h - 246 - (cm_() ? 0 : 26)), by = !T && low ? r.y + HH : r.y + r.h - 6 - (cm_() ? 0 : 32), bh = HH - 58;
  const rw = (m, h, i) => { const on = m ? S.f2[i] : 1, v = m ? S.f2[i] : avg(0, h), wv = (full(S.wk) && (h === 20 || W4)) && on, ev = W4 && on; return `<tr${A.hh === h && S.wm === m && A.ed ? ' style="background:#FBE3A8"' : ''}>${td(`<b style="color:${m ? '#8A5A00' : '#2F6B8F'}">${m ? 200 : 100} g</b>`)}${td(h + ' cm')}${td(on ? B_(f2(v)) : '&nbsp;')}${td(wv ? B_(f3(wkJ(m, h))) : '&nbsp;')}${td(ev ? B_(f3(ekJ(m, v))) : '&nbsp;')}</tr>`; };
  tag('tb', { x: !T && low ? r.x + r.w * .29 : p.x, y: r.y + (T ? 60 : 0) }, 'name', tb(thd(['추', '낙하<br>높이', '속력<br>(m/s)', '중력이<br>한 일(J)', '운동<br>에너지(J)']) + HS.map((h, i) => rw(0, h, i)).join('') + (full(S.tr) || S.f2.some(Boolean) ? HS.map((h, i) => rw(1, h, i)).join('') : ''), T ? 14 : low ? 14 : 16).replaceAll('padding:4px 9px', `text-align:center;padding:${T ? '4px 7px' : low ? '1px 12px' : '3px 24px'}`));
  if (HH > 120 && W4) { const s = A.fa || A.ed ? Math.min(A.hh, 490 * A.t * A.t) : 0, e = 9.8 * WG[S.wm] * s / 100, nr = T || low, X_ = !T && low ? r.x + r.w * .8 : r.x + r.w / 2, w = nr ? 60 : 90, e2 = A.ed && s >= A.hh ? ekJ(S.wm, S.wm ? A.vv : avg(0, A.hh)) : e, y0 = by - 34, sc = (bh - 10) / .6; under(V_, (c) => { c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(X_ - (T ? 205 : low ? 172 : 270), by - HH, T ? 410 : low ? 344 : 540, HH, 14); c.fill(); const x0 = X_ - (T ? 150 : low ? 126 : 200), x1 = X_ + (T ? 190 : low ? 164 : 250); c.font = FN(14, 600); c.textBaseline = 'middle'; for (let k = 0; k <= 6; k += 1) { const y = y0 - k / 10 * sc; c.strokeStyle = k ? '#E3EAE6' : '#54655D'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); if (k % 2 === 0) { c.fillStyle = '#54655D'; c.textAlign = 'right'; c.fillText(f1(k / 10), x0 - 8, y); } } c.textAlign = 'left'; c.fillText('에너지(J)', x0 - 44, by - HH + 15); [['중력이 한 일', '#7A55B5'], ['운동 에너지', '#D2603A']].forEach((q, i) => { const x = X_ + (i ? 1 : -1) * (nr ? 72 : 110) + 15, v = i ? e2 : e; c.fillStyle = q[1]; c.fillRect(x - w / 2, y0 - v * sc, w, v * sc); c.fillStyle = '#20312A'; c.textAlign = 'center'; c.font = FN(16, 700); c.fillText(q[0], x, y0 + 17); if (v > .001) c.fillText(f3(v), x, y0 - v * sc - 12); }); c.restore(); }); }
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt; if (!shell.locked) tick(Math.min(.05, dt) * TS);
  const md = S.g + (Q() || '') + (PC()?.k || '') + S.ax + S.wm + S.m; if (md !== mdk) { mdk = md; live = 1; } lab.scene.background.set(0xE9EFF0);
  frame(); ({ g1: s1, g2: s2, g3: s3, g4: s4 })[S.g](V_, d, Math.min(.1, dt * TS));
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, bP, avP, avT, dcP, ctP, stk, wtP, hP, rdP, trP, tbC, dx: (q, x, y = 0) => ({ x: q.x + x, y: q.y + y }) } };   // 자동 점검용
