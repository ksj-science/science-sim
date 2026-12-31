// 광합성으로 만들어지는 물질 — ① 빛과 향불(산소) ② 탈색과 아이오딘 반응(녹말) ③ 현미경으로 엽록체 보기 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, glassMat, rnd, rbox, rod, Vessel, beaker, dish, HotPlate, Steam, Bubbles, steelMat } from '../../lib/lab3d.js';
import { view } from './cells.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  pd: { t: ['A에서만', 'B에서만', 'A와 B 모두에서'], a: -1 },
  gs: { t: ['이산화 탄소', '산소', '질소'], a: 1, w: ['이산화 탄소가 많으면 불이 꺼져요. A에서는 불씨가 어떻게 됐나요?', '', '질소 속에서는 불이 타지 않아요. A에서는 불씨가 어떻게 됐나요?'] },
  wy: { t: ['산소를 더 모으려고', '녹말을 없애려고', '색깔 변화를 잘 보려고'], a: 2, w: ['에탄올에 넣었을 때 달라진 것은 잎의 색이에요', '녹말은 에탄올에 녹지 않아요. 에탄올에 녹아 나온 것은 초록색이었어요', ''] },
  st: { t: ['녹말', '산소', '물'], a: 0, w: ['', '산소는 기체라 향불로 확인했어요. 아이오딘 용액은 무엇을 확인할 때 쓰나요?', '물은 A와 B의 잎에 모두 있어요. B의 잎도 청람색이 됐나요?'] },
  wh: { t: ['세포벽', '세포와 세포 사이', '엽록체'], a: 2, w: ['청람색 알갱이가 세포를 둘러싼 선에 있었나요?', '청람색 알갱이는 세포 안에 있었어요', ''] },
  sm: { t: ['포도당과 물', '포도당과 산소', '포도당과 이산화 탄소'], a: 1, w: ['향불을 다시 타오르게 한 기체를 떠올려 봐요', '', '향불을 다시 타오르게 한 기체를 떠올려 봐요'] },
};
const fresh = () => ({ g: 'g1', fo: 0, lt: 0, dy: 0, pd: -1, ia: 0, ib: 0, gs: -1, ba: 0, bd: 0, wy: -1, oa: 0, ob: 0, st: -1, sl: -1, mg: 0, sn: 0, s4: 0, wh: -1, sm: -1 });
/* fo: 포일로 감쌈, lt: 전등을 비춤, dy: 하루가 지남, pd·gs·wy·st·wh·sm: 카드 답, ia·ib: 향불을 A·B에 넣음, ba: 물중탕 시작, bd: 탈색 끝, oa·ob: 아이오딘 용액을 A·B에, sl: 재물대의 표본(-1 없음), mg: 배율 0~2, sn·s4: 본 표본·400배로 본 표본(비트) */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, dy: S.dy, inc: null, b: S.bd, oa: S.oa, ob: S.ob, vk: '' }); let A = fr(); const MAG = [40, 100, 400], SLN = ['A 생잎', 'B 생잎', 'A 아이오딘', 'B 아이오딘'];
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));

/* ───────── 검정말 ───────── */
const LEAF = new THREE.SphereGeometry(1, 10, 8);
/** 검정말 한 포기(높이 h, 잎 길이 l) */
function plant(h, l, seed = 3) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x23701C, roughness: .6 }), r = rnd(seed), n = Math.floor(h / (l * .52)), I = new THREE.InstancedMesh(LEAF, m, n * 6), o = new THREE.Object3D(), bend = (y) => Math.sin(y / h * 2.6) * h * .035; let k = 0;
  const st = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map((f) => new V3(bend(f * h), f * h, 0))), 24, l * .07, 8), m); g.add(st);
  for (let i = 0; i < n; i++) { const y = (i + .6) / n * h, top = i > n - 4 ? .7 : 1; for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283 + i * .5 + r() * .3, up = .55 + r() * .3 + (i / n) * .25, L = l * top * (.85 + r() * .3); o.position.set(bend(y) + Math.cos(a) * Math.cos(up) * L * .5, y + Math.sin(up) * L * .5, Math.sin(a) * Math.cos(up) * L * .5); o.rotation.set(0, -a, up - Math.PI / 2, 'YXZ'); o.rotation.set(0, 0, 0); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)).normalize()); o.scale.set(l * .13, L * .5, l * .13); o.updateMatrix(); I.setMatrixAt(k++, o.matrix); } } I.frustumCulled = false; I.castShadow = true; g.add(I); g.m = m; return g;
}
const tubeV = (r, h, col) => { const p = [[0, 0]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } p.push([r, h * .5], [r, h]); return new Vessel({ profile: p, liquid: col, wall: .025, blob: false }); };

/* ───────── ① 시험관·전등·포일·향불 ───────── */
const T1 = new THREE.Group(); lab.add(T1); const TX = [-.8, .8], TB_ = .3, TH = 2.6, TR = .33; const add1 = (v) => { T1.add(v); lab.vessels.includes(v) || lab.vessels.push(v); return v; };
const TU = TX.map((x, i) => { const v = add1(tubeV(TR, TH, 0xB9E0F0)); v.put(x, TB_, 0); v.lv = 2.05; v.L.u.uA.value = .26; const p = plant(1.75, .34, 3 + i); p.position.y = .12; v.inside.add(p); v.p = p; return v; });
{ const wd = mat(0xB98A55, { roughness: .75 }); const b = rbox(3.1, .2, 1.1, .1, wd); T1.add(b, blob(2)); [-1.4, 1.4].forEach((x) => { const p = rbox(.16, 1.85, .5, .05, wd); p.position.set(x, .18, -.1); T1.add(p); }); const bar = rbox(2.9, .12, .22, .05, wd); bar.position.set(0, 1.75, -.48); T1.add(bar); TX.forEach((x) => { const t = mesh(new THREE.TorusGeometry(TR + .06, .035, 10, 48), steelMat, x, 1.8, 0); t.rotation.x = Math.PI / 2; T1.add(sh(t)); }); }
const CAP = TX.map((x) => { const c = mesh(lathe([[0, .3], [.4, .3], [.42, .26], [.42, .06], [.32, .04], [.3, -.12], [0, -.12]], 40), mat(0x39413E, { roughness: .8 }), x, TB_ + TH); T1.add(sh(c)); return c; });
const FM = new THREE.MeshStandardMaterial({ color: 0xDDE3E6, metalness: .92, roughness: .34, flatShading: true, side: THREE.DoubleSide }), FOIL = (() => { const g = new THREE.CylinderGeometry(TR + .08, TR + .08, 2.5, 34, 26, true), p = g.attributes.position, r = rnd(5); for (let i = 0; i < p.count; i++) { const f = 1 + (r() - .5) * .1, y = p.getY(i), e = clamp((-.85 - y) / .4, 0, 1); p.setX(i, p.getX(i) * f * (1 - e * .5)); p.setZ(i, p.getZ(i) * f * (1 - e * .5)); } g.computeVertexNormals(); const m = mesh(g, FM, TX[1], TB_ + 1.22); T1.add(sh(m)); return m; })();
const ROLL = new THREE.Group(); { const c = mesh(new THREE.CylinderGeometry(.24, .24, 1.5, 40), new THREE.MeshStandardMaterial({ color: 0xDDE3E6, metalness: .9, roughness: .3 })), i = mesh(new THREE.CylinderGeometry(.11, .11, 1.56, 24), mat(0xB08A5A)); c.rotation.z = i.rotation.z = Math.PI / 2; const s = mesh(new THREE.PlaneGeometry(1.5, .8, 12, 6), FM, 0, -.2, .42); s.rotation.x = -Math.PI / 2 + .1; [-.72, .72].forEach((x) => { const y = mesh(new THREE.TorusGeometry(.26, .045, 10, 36), yel(), x); y.rotation.y = Math.PI / 2; ROLL.add(y); }); ROLL.add(sh(c), i, sh(s)); T1.add(ROLL); }
const LAMP = new THREE.Group(); { const dk = mat(0x2F5F52, { roughness: .45 }), b = mesh(new THREE.CylinderGeometry(.5, .55, .12, 48), dk, 0, .06), p = rod(.045, 2.7, steelMat); p.position.y = 1.4; const h = new THREE.Group(), c = mesh(lathe([[.12, .5], [.18, .46], [.52, 0], [.5, 0], [.15, .42]], 48), new THREE.MeshStandardMaterial({ color: 0x2F5F52, roughness: .45, side: THREE.DoubleSide })), u = mesh(new THREE.SphereGeometry(.24, 28, 20), new THREE.MeshStandardMaterial({ color: 0xFFFBE8, emissive: 0xFFE9A0, emissiveIntensity: 0 }), 0, .08), y = mesh(new THREE.TorusGeometry(.53, .045, 12, 56), yel()); y.rotation.x = Math.PI / 2; h.add(c, u, y); h.position.set(.1, 2.7, 0); h.rotation.z = 1.15; const L = mesh(new THREE.ConeGeometry(1.7, 3.4, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xFFE28A, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), 0, -1.7); L.renderOrder = 9; h.add(L); LAMP.add(sh(b), p, sh(h), blob(.8)); L.castShadow = L.receiveShadow = false; LAMP.u = u; LAMP.L = L; LAMP.y = y; T1.add(LAMP); }
const BUB = new Bubbles(34, .24); TU[0].inside.add(BUB); BUB.position.y = .3;
/** 향(불씨가 아래) */
const INC = new THREE.Group(), FLM = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: tex(64, 128, (c) => { const g = c.createRadialGradient(32, 88, 2, 32, 80, 40); g.addColorStop(0, 'rgba(255,255,225,1)'); g.addColorStop(.35, 'rgba(255,196,60,.95)'); g.addColorStop(.7, 'rgba(255,110,10,.45)'); g.addColorStop(1, 'rgba(255,80,0,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(32, 72, 24, 54, 0, 0, 7); c.fill(); }) })), SMK = new Steam(9, .08); { const s = rod(.035, 1.9, mat(0x8A5A34, { roughness: .9 })); s.position.y = .98; INC.e = mesh(new THREE.SphereGeometry(.055, 16, 12), new THREE.MeshStandardMaterial({ color: 0x55302A, emissive: 0xFF5A1E, emissiveIntensity: 1.4 })); INC.y = mesh(new THREE.CylinderGeometry(.075, .075, .5, 20), yel(), 0, 1.72); FLM.renderOrder = 11; INC.add(s, INC.e, INC.y, FLM, SMK); T1.add(INC); }
const CUPI = (() => { const c = mesh(lathe([[0, .02], [.3, .02], [.34, .5], [.38, .5], [.34, 0], [0, 0]], 40), mat(0xF4F1E8, { side: THREE.DoubleSide })); T1.add(sh(c)); c.add(blob(.5)); return c; })();

/* ───────── ② 물중탕과 아이오딘 반응 ───────── */
const T2 = new THREE.Group(); lab.add(T2); const add2 = (v) => { T2.add(v); lab.vessels.includes(v) || lab.vessels.push(v); if (v.blob) T2.add(v.blob); return v; }, HP = new HotPlate(2.3); T2.add(HP); const BK = add2(beaker(.92, 1.35, { marks: null, liquid: 0x9CD0E6 })); BK.lv = .92; BK.L.u.uA.value = .24; const BB = new Bubbles(26, .75), STM = new Steam(14, .7); BK.inside.add(BB); T2.add(STM);
const ET = [0, 1].map((i) => { const v = add2(tubeV(.26, 1.75, 0xE9F3EC)); v.lv = 1; const p = plant(.82, .27, 7 + i); p.position.y = .07; p.m.transparent = true; p.m.depthWrite = true; p.traverse((o) => { o.renderOrder = 7; }); v.inside.add(p); v.p = p; const y = mesh(new THREE.TorusGeometry(.31, .04, 10, 40), yel(), 0, 1.76); y.rotation.x = Math.PI / 2; v.add(y); v.y = y; return v; });
const RK = new THREE.Group(); { const wd = mat(0xB98A55, { roughness: .75 }), b = rbox(1.7, .18, .8, .08, wd), t = rbox(1.7, .1, .16, .04, wd); t.position.set(0, .75, -.36); RK.add(b, t, blob(1.1)); [-.75, .75].forEach((x) => { const p = rbox(.12, .75, .16, .04, wd); p.position.set(x, .1, -.36); RK.add(p); }); T2.add(RK); }
const DS = [0, 1].map((i) => { const v = add2(dish(.82, .26)), p = plant(.95, .34, 12 + i); p.rotation.z = Math.PI / 2 - .12; p.position.set(.46, .16, 0); p.scale.setScalar(1.05); v.add(p); v.p = p; T2.add(v.sd = blob(1.05)); return v; });
const IO = new THREE.Group(); { const lq = new THREE.MeshPhysicalMaterial({ color: 0x8A4A16, roughness: .15 }), g = glassMat({ min: .1, edge: .9 }), top = new THREE.Group(), blk = mat(0x2B3230); IO.add(mesh(new THREE.CylinderGeometry(.36, .36, .55, 36), lq, 0, .3)); const m = mesh(lathe([[0, 0], [.37, 0], [.41, .05], [.41, .68], [.22, .86], [.22, .98]], 40), g); m.renderOrder = 8; IO.add(m); top.add(mesh(new THREE.CylinderGeometry(.055, .022, .66, 16), lq, 0, -.34), mesh(new THREE.CylinderGeometry(.25, .25, .17, 28), blk, 0, .07), mesh(lathe([[.13, .1], [.18, .32], [.16, .52], [.08, .66], [0, .68]], 28), yel())); IO.add(sh(top), blob(.6)); IO.top = top; T2.add(IO); }
const DRP = mesh(new THREE.SphereGeometry(.06, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0x8A4A16, roughness: .1 })); T2.add(DRP);

/* ───────── ③ 현미경 ───────── */
const T3 = new THREE.Group(); lab.add(T3); const MI = new THREE.Group(); T3.add(MI); const TUR = new THREE.Group(), OBJ = []; {
  const wh = mat(0xF1F3EF, { roughness: .35 }), dk = mat(0x33403C, { roughness: .45 }); const b = rbox(1.6, .24, 2.1, .3, wh), ar = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .2, -.8], [0, 1.2, -.95], [0, 2.1, -.85], [0, 2.75, -.35], [0, 2.85, .1]].map((q) => new V3(...q))), 40, .21, 18), wh), sg = rbox(1.5, .1, 1.25, .08, dk), lt = mesh(new THREE.CylinderGeometry(.25, .3, .3, 36), dk, 0, .36, .2), li = mesh(new THREE.CylinderGeometry(.19, .19, .03, 32), new THREE.MeshBasicMaterial({ color: 0xFFF6CF }), 0, .52, .2), bd = mesh(new THREE.CylinderGeometry(.3, .3, .62, 40), wh, 0, 2.75, .2), ey = mesh(new THREE.CylinderGeometry(.17, .17, 1.05, 32), wh, 0, 3.32, .5), ec = mesh(new THREE.CylinderGeometry(.21, .21, .3, 32), dk, 0, 3.76, .76); ey.rotation.x = ec.rotation.x = .52; sg.position.set(0, 1.22, .15);
  [-1, 1].forEach((d) => { const k = mesh(new THREE.CylinderGeometry(.2, .2, .14, 32), dk, d * .3, 1, -.92); k.rotation.z = Math.PI / 2; MI.add(k); }); MI.add(b, ar, sg, lt, li, bd, ey, ec); TUR.position.set(0, 2.4, .2); const tb = mesh(new THREE.CylinderGeometry(.34, .3, .14, 40), dk); TUR.add(tb); [[.09, .42, 0xD8433B], [.1, .56, 0xF2C230], [.11, .78, 0x3B7FD6]].forEach(([r, h, c], i) => { const g = new THREE.Group(), m = mesh(new THREE.CylinderGeometry(r, r * .75, h, 24), steelMat, 0, -h / 2 - .06), q = mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, .06, 24), mat(c), 0, -.2); g.add(m, q); g.userData.a = i * 2.094; TUR.add(g); OBJ.push(g); }); MI.add(TUR, blob(1.7)); sh(MI); li.castShadow = false; }
const SLC = [0x4E9E3E, 0x4E9E3E, 0x37337A, 0xDCC68A], SLD = SLC.map((c) => { const g = new THREE.Group(), b = rbox(1.02, .05, .4, .03, new THREE.MeshPhysicalMaterial({ color: 0xCDE8EC, roughness: .05, transparent: true, opacity: .7 })), l = mesh(LEAF, mat(c, { roughness: .6 }), 0, .065), y = mesh(new THREE.BoxGeometry(.18, .07, .42), yel(), -.44, .03); l.scale.set(.2, .015, .075); g.add(b, l, y); g.y = y; g.add(blob(.6)); T3.add(g); return g; });

/* ───────── 상태 ───────── */
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (A.inc ? null : S.dy && S.pd < 0 ? ['pd', 'pd'] : S.ia && S.ib && S.gs !== 1 ? ['gs', 'gs'] : null) : S.g === 'g2' ? (S.bd && S.wy !== 2 ? ['wy', 'wy'] : S.oa && S.ob && A.oa >= 1 && A.ob >= 1 && S.st !== 0 ? ['st', 'st'] : null) : (S.s4 & 12) === 12 && !A.hold ? (S.wh !== 2 ? ['wh', 'wh'] : S.sm !== 1 ? ['sm', 'sm'] : null) : null);
const done = { g1: () => S.gs === 1, g2: () => S.st === 0, g3: () => S.sm === 1 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const LP = () => (tall() ? { h: -2.55, on: -2.15, r: 2.25 } : { h: -4.3, on: -3, r: 3.3 }), lmP = (on) => at(on === undefined ? LAMP.position.x + .1 : LP().on + .1, 2.7, LAMP.position.z), rlP = () => at(LP().r, .3, .6), tuP = (i) => at(TX[i], 1.7, 0), moP = (i) => at(TX[i], TB_ + TH, 0), icP = () => at(LP().r, 1.5, .5);
const D2 = () => (tall() ? { hp: [-1.5, -1], rk: [1.5, -1], ds: [[-1.75, 2.5], [.25, 2.5]], io: [2.2, 2.5] } : { hp: [-3.2, 0], rk: [-.6, -.3], ds: [[1.35, .7], [3.2, .7]], io: [4.75, .6] }), etP = () => at(ET[0].position.x + .35, ET[0].position.y + 1, ET[0].position.z), bkP = () => at(D2().hp[0], 1.5, D2().hp[1]), ioP = () => at(D2().io[0], 1, D2().io[1]), dsP = (i) => at(D2().ds[i][0], .3, D2().ds[i][1]);
const slX = (i) => (tall() ? [-2.4 + i * 1.6, 2.1] : [(i - 1.5) * 1.42, 2.05]), slP = (i) => (S.sl === i ? sgP() : at(slX(i)[0], .1, slX(i)[1])), sgP = () => { v0.set(0, 1.4, .2); MI.localToWorld(v0); return at(v0.x, v0.y, v0.z); }, v0 = new V3();
const VC = () => { const T = tall(), h = W.H - W.top - 20; return T ? (Q() ? { x: W.W / 2, y: W.top + 56 + 205, r: 200 } : { x: W.W / 2, y: W.H - 262, r: 162 }) : { x: W.W * .73, y: W.top + 16 + (h - 86) / 2, r: Math.min((h - 100) / 2, W.W * .235) }; }, mgY = () => VC().y + VC().r + (tall() ? 48 : 44), mgX = (i) => VC().x + (i - 1) * (tall() ? 170 : 130), mgP = (i = S.mg) => ({ x: mgX(i), y: mgY() });
function MIv() { return !(tall() && Q()); }
function place_() { const p = D2(), T = tall(); HP.position.set(p.hp[0], 0, p.hp[1]); BK.put(p.hp[0], .5, p.hp[1]); STM.position.set(p.hp[0], 1.5, p.hp[1]); RK.position.set(p.rk[0], 0, p.rk[1]); DS.forEach((v, i) => { v.put(p.ds[i][0], 0, p.ds[i][1]); v.sd.position.set(p.ds[i][0], .006, p.ds[i][1]); }); IO.position.set(p.io[0], 0, p.io[1]); ROLL.position.set(LP().r, .28, .6); CUPI.position.set(LP().r, 0, .5); LAMP.position.set(LP().h, 0, T ? -.6 : 0); MI.position.set(T ? 0 : .2, 0, -.6); MI.rotation.y = .5; }
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4) => lab.frame(f, { x: 8, y: t + tp, w: w - 16, h: h - t - b - tp }, { snap, pitch: p });
  if (S.g === 'g1') return F({ x: 0, y: 1.75, z: 0, w: T ? 6.6 : 10.2, h: 4 }, Q() ? (T ? 330 : 206) : T ? 120 : 38, .16, T ? 120 : 30);
  if (S.g === 'g2') return F({ x: T ? 0 : .5, y: T ? .6 : 1.1, z: 0, w: T ? 6.6 : 11, h: T ? 5.8 : 3.3 }, Q() ? (T ? 330 : 206) : T ? 120 : 44, .42, T ? 90 : 24);
  if (Q()) return F({ x: T ? 0 : 3.1, y: 1.8, z: 0, w: T ? 8 : 12.4, h: 4.2 }, T ? 620 : 150, .3, 30);
  lab.frame({ x: 0, y: 1.75, z: 0, w: 6.2, h: 4.6 }, T ? { x: 8, y: t + 46, w: w - 16, h: h - t - 46 - 486 } : { x: 8, y: t + 6, w: w * .5 - 16, h: h - t - 40 }, { snap, pitch: .34 });
}
W.onSize = () => { place_(); frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), btnH = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'click', text });
const slH = (i) => () => (S.sl !== i ? H(() => slP(i), sgP, `'${SLN[i]}' 표본을 현미경 재물대로 끌어요`) : H(mgP, () => mgP(2), '배율 손잡이를 400배까지 끌어요')), vw = () => { const v = VC(); return { x: v.x, y: v.y }; };
const MISSIONS = [
  { id: 'foil', tab: 'g1', label: '포일감싸기', text: '날숨을 불어 넣은 물에 검정말을 넣었어요. 알루미늄 포일을 끌어 시험관 B를 감싸 보세요', ok: () => !!S.fo, hint: () => H(rlP, () => tuP(1), '포일을 시험관 B로 끌어요') },
  { id: 'light', tab: 'g1', label: '빛비추기', text: '전등을 시험관 쪽으로 끌어, 하루 동안 빛을 비춰 보세요', ok: () => !!S.dy, hint: () => (S.lt ? look(() => tuP(0), '하루가 지나는 동안 A와 B를 견주어 봐요') : H(lmP, () => lmP(1), '전등을 시험관 쪽으로 끌어요')) },
  { id: 'pred', tab: 'g1', label: '예상', text: '꺼져 가는 향불을 넣으면 어디에서 다시 타오를까요? 예상 카드를 끌어 놓아 보세요', ok: () => S.pd >= 0, hint: () => look(() => tuP(0), 'A와 B가 어떻게 다른지 살펴봐요') },
  { id: 'inA', tab: 'g1', label: '향불A', text: '향불을 시험관 A에 넣어, 불씨가 어떻게 되는지 보세요', ok: () => !!S.ia, hint: () => H(icP, () => moP(0), '향을 끌어 시험관 A 입구에 놓아요') },
  { id: 'inB', tab: 'g1', label: '향불B', text: '이번에는 향불을 포일로 감싼 시험관 B에 넣어 보세요', ok: () => !!S.ib, hint: () => H(icP, () => moP(1), '향을 끌어 시험관 B 입구에 놓아요') },
  { id: 'gas', tab: 'g1', label: '생긴기체', text: '시험관 A에 많아진 기체는 무엇일까요? 카드를 끌어 놓아 보세요', ok: () => S.gs === 1, hint: () => look(() => tuP(0), '다른 물질이 타는 것을 돕는 기체를 떠올려 봐요') },
  { id: 'bath', tab: 'g2', label: '탈색', text: '검정말을 에탄올에 넣었어요. 두 시험관을 뜨거운 물이 든 비커로 끌어 물중탕하세요', ok: () => !!S.bd, hint: () => (S.ba ? look(bkP, '에탄올과 잎의 색이 어떻게 달라지는지 지켜봐요') : H(etP, bkP, '시험관을 끌어 비커 속에 넣어요')) },
  { id: 'why', tab: 'g2', label: '탈색까닭', text: '잎의 초록색을 왜 뺐을까요? 카드를 끌어 놓아 보세요', ok: () => S.wy === 2, hint: () => look(() => dsP(0), '이제 잎에 아이오딘 용액을 떨어뜨릴 거예요') },
  { id: 'ioA', tab: 'g2', label: '아이오딘A', text: '아이오딘-아이오딘화 칼륨 용액을 빛을 받은 A의 잎에 떨어뜨려 보세요', ok: () => !!S.oa, hint: () => H(ioP, () => dsP(0), '스포이트를 끌어 A의 잎 위에 놓아요') },
  { id: 'ioB', tab: 'g2', label: '아이오딘B', text: '빛을 받지 못한 B의 잎에도 떨어뜨려 견주어 보세요', ok: () => !!S.ob, hint: () => H(ioP, () => dsP(1), '스포이트를 끌어 B의 잎 위에 놓아요') },
  { id: 'star', tab: 'g2', label: '생긴물질', text: 'A의 잎이 청람색으로 변했어요. 무엇이 만들어졌기 때문일까요? 카드를 끌어 놓아 보세요', ok: () => S.st === 0, hint: () => look(() => dsP(0), '아이오딘 용액이 무엇을 확인하는 용액인지 떠올려 봐요') },
  { id: 'put', tab: 'g3', label: '표본올리기', text: "아이오딘 용액을 넣지 않은 'A 생잎' 표본을 현미경 재물대로 끌어 올려 보세요", ok: () => !!(S.sn & 1), hint: slH(0) },
  { id: 'mag', tab: 'g3', label: '배율', text: '배율 손잡이를 끌어 400배로 높여 보세요. 초록색 알갱이가 엽록체예요', ok: () => S.s4 > 0, hint: () => (S.sl < 0 ? slH(0)() : H(mgP, () => mgP(2), '배율 손잡이를 400배까지 끌어요')) },
  { id: 'seeA', tab: 'g3', label: 'A관찰', text: '아이오딘 용액을 떨어뜨린 A의 잎을 400배로 관찰해 보세요', ok: () => !!(S.s4 & 4), hint: slH(2) },
  { id: 'seeB', tab: 'g3', label: 'B관찰', text: '아이오딘 용액을 떨어뜨린 B의 잎을 400배로 관찰해 A와 견주어 보세요', ok: () => !!(S.s4 & 8), hint: slH(3) },
  { id: 'where', tab: 'g3', label: '녹말자리', text: 'A의 잎에서 청람색으로 변한 곳은 어디인가요? 카드를 끌어 놓아 보세요', ok: () => S.wh === 2, hint: () => look(vw, '현미경으로 본 모습을 살펴봐요') },
  { id: 'sum', tab: 'g3', label: '광합성산물', text: '녹말은 포도당이 바뀐 것이에요. 광합성으로 만들어지는 물질은 무엇일까요?', ok: () => S.sm === 1, hint: () => look(vw, '향불과 아이오딘 용액으로 확인한 것을 떠올려 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 산소 확인', name: '향불로 산소 확인하기' }, { id: 'g2', tab: '2 녹말 확인', name: '아이오딘 용액으로 녹말 확인하기' }, { id: 'g3', tab: '3 현미경 관찰', name: '현미경으로 녹말이 있는 곳 찾기' }];
const shell = new StageShell({
  unit: '22-2-5-1-01', title: '광합성으로 만들어지는 물질', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], seen: SLN.filter((_, i) => S.s4 & (1 << i)).join('·') }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, foil: !!S.fo, lightHours: S.dy ? 24 : 0, predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], incenseA: S.ia ? '다시 타오름' : '', incenseB: S.ib ? '꺼짐' : '', bleached: !!S.bd, iodineA: S.oa ? '청람색' : '', iodineB: S.ob ? '청람색으로 안 변함' : '', slide: S.sl < 0 ? '' : SLN[S.sl], magnification: MAG[S.mg], seen400: SLN.filter((_, i) => S.s4 & (1 << i)) });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); lab.home(); if (S.lt) S.dy = 1; if (S.ba) S.bd = 1; A = fr(); place_(); paint(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', `내 예상은 '${QZ.pd.t[S.pd] || '없음'}', 결과는 'A에서만'.` + ' 빛을 받아 광합성이 일어나면 <b>산소</b>가 만들어져요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '빛을 받은 A의 잎만 청람색으로 변했어요. 광합성으로 만들어진 양분은 잎에 <b>녹말</b>로 저장돼요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '광합성은 <b>엽록체</b>에서 일어나고, <b>포도당과 산소</b>가 만들어져요. 포도당은 녹말로 바뀌어 저장돼요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q], p = qS(); if (Z.a >= 0 && i !== Z.a) { wrong(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); }
/** 색: 에탄올·검정말·잎 */
function paint() { const b = Math.min(1, A.b); ET.forEach((v) => { v.p.visible = !S.bd; v.color(mix(0xE9F3EC, 0x1E9A00, b)); v.L.u.uA.value = .3 + b * .62; v.p.m.color.copy(mix(0x23701C, 0xEFEBD2, b)); }); DS[0].p.m.color.copy(mix(0xEFEBD2, 0x2B2866, A.oa)); DS[1].p.m.color.copy(mix(0xEFEBD2, 0xDCC07A, A.ob)); live = Math.max(live, .2); }
function burn(i) { A.inc = { i, t: 0 }; shell.clearBubbles(); sound.tap(); }
function lens(i) { S.sl = i; S.sn |= 1 << i; if (S.mg === 2) seen(); sound.ding(); shell.clearBubbles(); }
function seen() { if (S.sl >= 0 && !(S.s4 & (1 << S.sl))) { S.s4 |= 1 << S.sl; sound.chime(); if ((S.s4 & 12) === 12 && S.wh !== 2) A.hold = A.t + 4.5; } }
const COL4 = ['엽록체가 초록색이에요', '엽록체가 초록색이에요', '엽록체가 청람색으로 변했어요', '청람색으로 변한 곳이 없어요'];

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, bo = (n, p, w, u, d) => (Math.abs(x - p.x) < w && y > p.y - u && y < p.y + d ? { n, x: p.x, y: p.y } : null), L = lab.u; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i))));
  if (S.g === 'g1') { if (A.inc) return null; return o([!S.fo && bo('fo', rlP(), L * .95, L * .45, L * .6), !S.lt && bo('lm', lmP(), L * .65, L * .7, L * 2.9), S.dy && bo('ic', icP(), Math.max(36, L * .4), L * 1.1, L * 1.6)]); }
  if (S.g === 'g2') return o([!S.ba && bo('et', etP(), L * .85, L * 1.1, L * 1.1), S.wy === 2 && bo('io', ioP(), L * .55, L * .95, L * 1.1)]);
  const m = mgP(); if (Math.hypot(x - m.x, y - m.y) < 34) return { n: 'mg', x: m.x, y: m.y }; return o([0, 1, 2, 3].map((i) => bo('s' + i, slP(i), L * .62, L * .3, L * .36)));
}
function grab(d) { live = .3; }
const mgAt = (x) => { let b = 0; [0, 1, 2].forEach((i) => { if (Math.abs(x - mgX(i)) < Math.abs(x - mgX(b))) b = i; }); return b; };
function move(d) { live = .3; if (d.n === 'mg') { const i = mgAt(d.x); if (i !== S.mg) { S.mg = i; sound.tap(); } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''), L = lab.u, near = (p, r) => Math.hypot(d.x - p.x, d.y - p.y) < r; if (n === 'mg') { if (S.mg === 2) seen(); talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 76 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n === 'fo') { if (Math.abs(d.x - tuP(1).x) < L * .75 && d.y < at(0, 0).y + L * .4) { S.fo = 1; sound.chime(); lab.R.shadowMap.needsUpdate = true; } else if (Math.abs(d.x - tuP(0).x) < L * .75) { wrong(); hi(moP(0), 'A는 그대로 두고, B를 감싸요', 2200); } else if (!still) hi({ x: d.x, y: d.y - 60 }, '시험관 B 위에 놓아요', 1800); }
  else if (n === 'lm') { if (d.x > (lmP().x + lmP(1).x) / 2 - L * .1 && !still) { if (!S.fo) { wrong(); hi(tuP(1), '먼저 시험관 B를 포일로 감싸요', 2400); } else { S.lt = 1; sound.ding(); } } else if (!still) hi(lmP(), '시험관 쪽으로 더 가까이 끌어요', 1800); }
  else if (n === 'ic') { const k = [0, 1].find((q) => Math.abs(d.x - moP(q).x) < L * .75 && d.y < at(0, .9).y); if (k !== undefined) burn(k); else if (!still) hi({ x: d.x, y: d.y - 60 }, '시험관 입구에 놓아요', 1800); }
  else if (n === 'et') { if (near(bkP(), L * 1.7)) { S.ba = 1; sound.ding(); } else if (!still) hi({ x: d.x, y: d.y - 80 }, '뜨거운 물이 든 비커에 넣어요', 1800); }
  else if (n === 'io') { const k = [0, 1].find((q) => Math.abs(d.x - dsP(q).x) < L * .95 && Math.abs(d.y + L * .3 - dsP(q).y) < L * 1.1); if (k !== undefined) { S[k ? 'ob' : 'oa'] = 1; A.dr = { k, t: 0 }; sound.ding(); } else if (!still) hi({ x: d.x, y: d.y - 90 }, '잎 위에 놓아요', 1800); }
  else if (n[0] === 's') { const p = sgP(); if (near(p, L * 1.15)) lens(i); else if (still && S.sl !== i) lens(i); else if (S.sl === i) { if (!still) { S.sl = -1; sound.tap(); } } else hi({ x: d.x, y: d.y - 60 }, '현미경 재물대 위에 놓아요', 1800); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { if (!S.fo) { S.fo = 1; sound.chime(); } else if (!S.lt) { S.lt = 1; sound.ding(); } else if (S.dy && !A.inc) burn(!S.ia ? 0 : !S.ib ? 1 : (key.i = 1 - (key.i ?? 1))); }
  else if (S.g === 'g2') { if (!S.ba) { S.ba = 1; sound.ding(); } else if (S.wy === 2) { const k = !S.oa ? 0 : !S.ob ? 1 : -1; if (k >= 0) { S[k ? 'ob' : 'oa'] = 1; A.dr = { k, t: 0 }; sound.ding(); } } }
  else { if (S.sl < 0) lens(0); else if (S.mg < 2) { S.mg = 2; seen(); } else lens(!(S.s4 & 4) ? 2 : !(S.s4 & 8) ? 3 : (S.sl + 1) % 4); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const e3 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function sTubes(V_, d, dt, idle) {
  const q = Q(), T = tall(), P = LP(), hd = (n) => d && d.n === n; FOIL.visible = !!S.fo; ROLL.visible = !S.fo && !q; if (hd('fo')) { const p = lab.pick(d.x, d.y, 1); ROLL.position.set(p.x, Math.max(.28, p.y), 1); } else ROLL.position.set(P.r, .28, .6);
  if (S.lt && !S.dy) { A.dy += dt / 6; live = Math.max(live, .1); if (A.dy >= 1) { A.dy = 1; S.dy = 1; sound.chime(); talk(); push(); } }
  const X = hd('lm') ? clamp(lab.pick(d.x, d.y, LAMP.position.z).x - .1, P.h, P.on) : S.lt ? P.on : P.h; LAMP.position.x = damp(LAMP.position.x, X, hd('lm') ? 30 : 6, dt); if (Math.abs(LAMP.position.x - X) > .01) live = Math.max(live, .1); const on = S.lt || hd('lm') ? 1 : 0; LAMP.u.material.emissiveIntensity = on * 1.6; LAMP.L.material.opacity = on * .13; LAMP.y.visible = !S.lt && !q && (idle || !!hd('lm'));
  const act = S.lt ? 1 : 0; BUB.tick(dt, act * (S.dy ? .75 : clamp(A.dy * 2, 0, 1)), 1.55); if (act) { A.fc = ((A.fc || 0) + 1) % (W.low ? 3 : 2); if (!A.fc) live = Math.max(live, .001); }
  // 향불
  const I = A.inc; INC.visible = !!S.dy && !q; CUPI.visible = INC.visible; let gl = 1, fl = 0, sm = .5; if (INC.visible) {
    if (I) { I.t += dt; live = Math.max(live, .1); const a = I.t, dn = e3((a - .5) / .9) * (1 - e3((a - 4.4) / .7)), y0 = TB_ + TH + .5; INC.position.set(TX[I.i], y0 - dn * .92, 0); const b = clamp((a - 1.3) / .5, 0, 1); if (I.i === 0) { fl = b * (a < 4.6 ? 1 : 0); gl = 1 + b; sm = .3; } else { gl = 1 - b; sm = b * (a < 3.6 ? 1.4 : .3); }
      if (!I.s && a > 1.6) { I.s = 1; hi(at(tall() ? 1.9 : 2.75, tall() ? 3.3 : 2.35, 0), I.i ? '향불이 꺼졌어요' : '꺼져 가던 향불이 다시 밝게 타올랐어요!', 3200); if (I.i) sound.softLow(); else sound.chime(); } if (a > 5.2) { A.inc = null; S[I.i ? 'ib' : 'ia'] = 1; talk(); push(); } }
    else if (hd('ic')) { const p = lab.pick(d.x, d.y, 0); INC.position.set(p.x, p.y - 1.1, 0); } else INC.position.set(P.r, .12, .5);
    INC.e.material.emissiveIntensity = gl * 1.4; INC.e.material.color.set(gl < .3 ? 0x2B2624 : 0x55302A); FLM.visible = fl > .02; FLM.scale.set(.36 * fl * (1 + Math.sin(A.t * 23) * .08), .72 * fl * (1 + Math.sin(A.t * 17) * .1), 1); FLM.position.set(0, .22, .1); SMK.position.y = .05; SMK.tick(dt, sm); A.f2 = ((A.f2 || 0) + 1) % (W.low ? 4 : 2); if (!A.f2) live = Math.max(live, .001); INC.y.visible = !I && (idle || !!hd('ic')); }
  CAP.forEach((c, i) => { const op = (I && I.i === i) || (hd('ic') && Math.abs(d.x - moP(i).x) < lab.u * .75); c.position.x = damp(c.position.x, TX[i] + (op ? (i ? .95 : tall() ? -.75 : -.95) : 0), 9, dt); c.position.y = damp(c.position.y, TB_ + TH + (op ? (tall() && !i ? .85 : .1) : 0), 9, dt); });
  TU.forEach((v, i) => tag('t' + i, at(TX[i], .1, .62), 'pill', i ? (S.fo ? 'B <small>포일로 감쌈</small>' : 'B') : 'A', 0)); if (!q) { if (!S.fo) tag('fo', at(P.r, 0, 1.2), 'name', '알루미늄 포일', 0); else if (S.dy) tag('ic', at(P.r, 0, .95), 'name', '꺼져 가는 향불', 0); if (!S.lt) tag('lm', at(P.h, 0, .6), 'name', '전등', 0); if (S.lt) tag('hr', T ? { x: W.W / 2, y: W.top + 66 } : { x: 130, y: W.top + 26 }, 'name', `빛을 비춘 시간 <b>${Math.round(A.dy * 24)}시간</b>`); }
}
function sBath(V_, d, dt, idle) {
  const q = Q(), p = D2(), T = tall(), hd = (n) => d && d.n === n; HP.heat(.8); BB.tick(dt, .3, .85); STM.tick(dt, .5); A.fc = ((A.fc || 0) + 1) % (W.low ? 4 : 2); if (!A.fc) live = Math.max(live, .001);
  if (S.ba && !S.bd) { A.b += dt / 5.5; paint(); if (A.b >= 1.3) { A.b = 1; S.bd = 1; paint(); sound.chime(); hi(dsP(0), '하얗게 된 잎을 꺼냈어요. 초록색 색소인 엽록소는 에탄올에 녹아 나왔어요', 4500); talk(); push(); } }
  ET.forEach((v, i) => { const s = i ? .38 : -.38; let x, y, z; if (hd('et')) { const k = lab.pick(d.x, d.y, p.rk[1] + .6); [x, y, z] = [k.x + s, Math.max(.2, k.y - 1), p.rk[1] + .6]; } else if (S.ba) [x, y, z] = [p.hp[0] + s, .62, p.hp[1]]; else [x, y, z] = [p.rk[0] + s, .19, p.rk[1]]; v.position.set(damp(v.position.x || x, x, hd('et') ? 40 : 10, dt), damp(v.position.y || y, y, hd('et') ? 40 : 10, dt), damp(v.position.z || z, z, 12, dt)); if (Math.abs(v.position.x - x) + Math.abs(v.position.y - y) > .01) live = Math.max(live, .1); v.y.visible = !S.ba && !q && (idle || !!hd('et')); tag('e' + i, at(v.position.x, v.position.y + 1.8, v.position.z), 'name', i ? 'B' : 'A', -36); });
  const dn = S.bd; DS.forEach((v, i) => { v.visible = v.sd.visible = !!dn; if (dn) tag('d' + i, at(p.ds[i][0], 0, p.ds[i][1] + .85), 'name', `${i ? 'B' : 'A'}의 잎${S[i ? 'ob' : 'oa'] && A[i ? 'ob' : 'oa'] >= 1 ? (i ? ' · <b>청람색 아님</b>' : ' · <b>청람색</b>') : ''}`, 2); });
  IO.visible = !!dn && !q; if (IO.visible) { if (hd('io')) { const k = lab.pick(d.x, d.y, p.io[1]); IO.top.position.set(k.x - p.io[0], Math.max(.95, k.y + .1), 0); } else IO.top.position.set(0, 1, 0); tag('io', at(p.io[0], 0, p.io[1] + .5), 'name', '아이오딘-<br>아이오딘화 칼륨 용액', 2); }
  const R = A.dr; DRP.visible = !!R && R.t < .35; if (R) { R.t += dt; live = Math.max(live, .1); const [x, z] = p.ds[R.k]; DRP.position.set(x, 1.1 - (R.t / .35) ** 2 * .9, z); if (R.t > .35) { const k = R.k ? 'ob' : 'oa'; A[k] = clamp((R.t - .35) / 1.6, 0, 1); paint(); if (A[k] >= 1) { A.dr = null; talk(); push(); } } } for (const [k, i] of [['oa', 0], ['ob', 1]]) if (S[k] && A[k] < 1 && (!R || R.k !== i)) { A[k] = Math.min(1, A[k] + dt / 1.6); paint(); if (A[k] >= 1) { talk(); push(); } }
  if (!q) { tag('hp', T && S.bd ? { x: at(p.hp[0], 0).x + 40, y: at(p.hp[0], 2.65, p.hp[1]).y - 66 } : at(p.hp[0], 0, p.hp[1] + 1), 'name', `물중탕${S.ba ? (S.bd ? ' · 에탄올은 초록색, 잎은 하얗게' : ' · 색이 빠지는 중') : ''}`, 8); if (!S.ba) tag('rk', at(p.rk[0], 0, p.rk[1] + .55), 'name', '에탄올에 넣은 검정말', 4); if (!S.bd) tag('sf', T ? { x: W.W / 2, y: W.top + 66 } : { x: W.W / 2, y: W.top + 14 }, 'name', '<small style="margin:0">에탄올은 불이 잘 붙어서 직접 가열하지 않고 물중탕해요</small>'); }
}
let VI = null, V1 = null;
function sScope(V_, d, dt, idle) {
  const q = Q(), T = tall(), hd = (n) => d && d.n === n; if (A.hold && A.t > A.hold) { A.hold = 0; S.sl = 2; S.mg = 2; talk(); push(); } T3.updateMatrixWorld(); const a = -OBJ[S.mg].userData.a; TUR.ro = damp(TUR.ro ?? a, a, 7, dt); if (Math.abs(TUR.ro - a) > .003) live = Math.max(live, .1); OBJ.forEach((g) => { const b = g.userData.a + TUR.ro; g.position.set(Math.sin(b) * .2, 0, Math.cos(b) * .2 - .2); g.rotation.set(Math.cos(b) * -.0, 0, 0); g.rotation.x = (1 - Math.cos(b)) * .35; g.rotation.z = Math.sin(b) * .4; });
  SLD.forEach((g, i) => { const on = S.sl === i && !hd('s' + i); if (hd('s' + i)) { const p = lab.pick(d.x, d.y, 1.2); g.position.set(p.x, Math.max(.05, p.y), 1.2); g.rotation.y = 0; } else if (on) { v0.set(0, 1.345, .2); MI.localToWorld(v0); g.position.copy(v0); g.rotation.y = MI.rotation.y; } else { const [x, z] = slX(i); g.position.set(x, .02, z); g.rotation.y = 0; } g.visible = !q || on; g.y.visible = idle || !!hd('s' + i); if (!on && !q && !hd('s' + i)) tag('s' + i, at(slX(i)[0], 0, slX(i)[1] + .3), 'name', SLN[i], 0); });
  const v = VC(), k = S.sl + '|' + S.mg; if (S.sl >= 0 && A.vk !== k) { V1 = VI; VI = view(S.sl, MAG[S.mg]); A.vk = k; A.vf = 0; } A.vf = Math.min(1, (A.vf ?? 1) + dt * 3);
  MI.visible = MIv(); if (!MI.visible) SLD.forEach((g) => { g.visible = false; });
  V_.back = (c) => { c.save(); c.beginPath(); c.arc(v.x, v.y, v.r, 0, 7); c.fillStyle = '#EEF1EC'; c.fill(); c.clip(); if (S.sl >= 0 && VI) { if (V1 && A.vf < 1) c.drawImage(V1, v.x - v.r, v.y - v.r, v.r * 2, v.r * 2); c.globalAlpha = A.vf; c.drawImage(VI, v.x - v.r, v.y - v.r, v.r * 2, v.r * 2); c.globalAlpha = 1; const g = c.createRadialGradient(v.x, v.y, v.r * .7, v.x, v.y, v.r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = g; c.fillRect(v.x - v.r, v.y - v.r, v.r * 2, v.r * 2); } else { c.fillStyle = '#54655D'; c.font = FN(20); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('표본을 재물대에 올리면 보여요', v.x, v.y); } c.restore(); c.strokeStyle = '#20312A'; c.lineWidth = 11; c.beginPath(); c.arc(v.x, v.y, v.r, 0, 7); c.stroke();
    if (S.sl >= 0) { const m = MAG[S.mg], um = [500, 200, 50][S.mg], px = um * v.r * 2 / (140000 / m); c.fillStyle = 'rgba(20,30,26,.72)'; c.beginPath(); c.roundRect(v.x - px / 2 - 14, v.y + v.r * .72 - 8, px + 28, 38, 8); c.fill(); c.fillStyle = '#fff'; c.fillRect(v.x - px / 2, v.y + v.r * .72 + 20, px, 4); c.font = FN(16); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(um + ' µm', v.x, v.y + v.r * .72 + 8); }
    if (q) return; const y = mgY(); c.strokeStyle = '#fff'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(mgX(0), y); c.lineTo(mgX(2), y); c.stroke(); c.strokeStyle = '#8FA29A'; c.lineWidth = 3; c.beginPath(); c.moveTo(mgX(0), y); c.lineTo(mgX(2), y); c.stroke(); const X = hd('mg') ? clamp(d.x, mgX(0), mgX(2)) : mgX(S.mg); [0, 1, 2].forEach((i) => { c.fillStyle = '#54655D'; c.beginPath(); c.arc(mgX(i), y, 6, 0, 7); c.fill(); c.fillStyle = '#20312A'; c.font = FN(17, i === S.mg ? 700 : 500); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(MAG[i] + '배', mgX(i), y + 30); }); c.fillStyle = '#F2B138'; c.beginPath(); c.arc(X, y, 17, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); };
  if (S.sl >= 0) tag('vn', { x: v.x, y: v.y - v.r + 34 }, 'pill', `${SLN[S.sl]} <small>${S.mg === 2 ? (S.sl === 2 && S.wh !== 2 ? '청람색으로 변한 알갱이가 보여요' : COL4[S.sl]) : '배율을 높이면 엽록체가 보여요'}</small>`, -4);
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  frame(); T1.visible = S.g === 'g1'; T2.visible = S.g === 'g2'; T3.visible = S.g === 'g3'; TU.forEach((v) => { v.visible = T1.visible; }); [BK, ...ET, ...DS].forEach((v) => { v.visible = T2.visible; }); ({ g1: sTubes, g2: sBath, g3: sScope })[S.g](V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, rlP, tuP, moP, lmP, lmOn: () => lmP(1), icP, etP, bkP, ioP, dsP, slP, sgP, mgP, vw } };   // 자동 점검용
