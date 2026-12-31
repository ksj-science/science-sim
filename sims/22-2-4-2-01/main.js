// 분자 — ① 원자를 결합해 분자 만들기 ② 분자식으로 나타내기 ③ 물질 속 분자 들여다보기 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, beaker, glassMat, rnd, Steam } from '../../lib/lab3d.js';
import { AT, KS, MOL, DEX, match, html, SEE } from './data.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const ROOM = lab.scene.children.filter((m) => m.isMesh), BG = tex(512, 512, (c) => { const g = c.createRadialGradient(256, 256, 20, 256, 256, 330); g.addColorStop(0, '#F3FAFB'); g.addColorStop(1, '#BCD8DC'); c.fillStyle = g; c.fillRect(0, 0, 512, 512); });
const QZ = {
  prop: { t: ['여전히 물이에요', '물의 성질을 잃어요', '물의 양만 줄어들어요'], a: 1, w: ['남은 조각은 물 분자와 원자의 수가 달라요. 물이라고 할 수 있을까요?', '', '물 분자가 쪼개졌어요. 물 분자의 수가 줄어든 것과는 달라요'] },
  diff: { t: ['원자의 종류가 달라서', '원자의 색이 달라서', '원자의 수가 달라서'], a: 2, w: ['두 분자 모두 산소 원자로만 되어 있었어요', '원자의 색은 구별하려고 칠한 것이에요', ''] },
  read: { t: ['2개', '4개', '6개'], a: 2, w: ['질소 원자만 센 것 같아요. 수소 원자도 세어 봐요', '수소 원자만 센 것 같아요. 질소 원자도 세어 봐요', ''] },
  same: { t: ['분자의 종류가 달라요', '분자의 크기가 달라요', '분자의 수만 달라요'], a: 2, w: ['물 한 방울도 물이에요. 다른 분자로 이루어졌다면 물일까요?', '물의 양이 적어져도 분자 하나의 크기는 그대로예요', ''] },
};
const fresh = () => ({ g: 'g1', L: [], h2: 0, sp: 0, pr: -1, o2: 0, o3: 0, df: -1, fa: [0, 0], f1: 0, f2: 0, m1: 0, m2: 0, rd: -1, vz: 0, vi: -1, sm: -1, dx: [] });
/* L: 작업대의 원자, h2: 물 분자를 만듦, sp: 물 분자를 쪼갬, pr: 성질 카드, o2·o3: 산소·오존을 만듦, df: 까닭 카드, fa: 분자식에 놓은 수, f1·f2: 물·메테인의 분자식, m1·m2: 이산화 탄소·암모니아, rd: 분자식 읽기, vz: 들여다본 물질(비트), vi: 지금 보는 물질, sm: 한 방울 카드, dx: 만든 분자 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, jt: 0, P: [], rot: .5, fd: '', k: null, lx: null, z: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const jong = (t) => (t.charCodeAt(t.length - 1) - 0xAC00) % 28;   // 받침 번호

/* ───────── 원자 공 ───────── */
const BALL = new THREE.SphereGeometry(1, 36, 26), BM = {}, LM = {}; KS.forEach((k) => { BM[k] = new THREE.MeshPhysicalMaterial({ color: AT[k][1], roughness: .32, clearcoat: .6, clearcoatRoughness: .2 }); LM[k] = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, map: tex(128, 128, (c) => { c.fillStyle = AT[k][3]; c.font = '700 96px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, 64, 70); }) }); });
/** 기호가 늘 앞을 보는 원자 */
function atom(k) { const g = new THREE.Group(), m = mesh(BALL, BM[k]), s = new THREE.Sprite(LM[k]), r = AT[k][2]; m.scale.setScalar(r); m.castShadow = m.receiveShadow = true; s.scale.setScalar(r * 1.05); s.renderOrder = 3; g.add(m, s); g.k = k; g.r = r; g.s = s; return g; }
const cd = new V3(), v0 = new V3();

/* ───────── ①② 작업대 ───────── */
const BE = new THREE.Group(); lab.add(BE); const TX = [-3.3, -1.1, 1.1, 3.3], CY = 2.72, R0 = 1.75, BS = .85;
const TRAY = KS.map((k, i) => { const g = new THREE.Group(), b = mesh(lathe([[0, .02], [.6, .02], [.88, .36], [.94, .36], [.66, -.02], [0, -.02]], 60), mat(0xFBFAF6, { roughness: .3, side: THREE.DoubleSide }), 0, .02), y = mesh(new THREE.TorusGeometry(.915, .045, 12, 64), yel(), 0, .39); y.rotation.x = Math.PI / 2; g.add(b, y); g.y = y; const r = AT[k][2] * .72, r_ = rnd(i + 3), n = k === 'H' ? 9 : 5; g.L = []; for (let j = 0; j < n; j++) { const m = atom(k), a = j * 2.4 + i, d = n === 5 ? (j ? .42 : 0) : Math.sqrt((j + .3) / n) * .56; m.scale.setScalar(.72); m.position.set(Math.cos(a) * d, .06 + r + (j === 0 ? r * .75 : 0) + r_() * .02, Math.sin(a) * d * .85); g.add(m); g.L.push(m); } sh(b); g.add(blob(1.05)); BE.add(g); return g; });
const STD = new THREE.Group(); STD.add(mesh(lathe([[0, .16], [1.5, .16], [1.56, .12], [1.6, 0]], 72), mat(0xF3F6F2, { roughness: .4 })), mesh(new THREE.TorusGeometry(1.52, .02, 8, 80).rotateX(Math.PI / 2), mat(0x1F6F5C), 0, .165)); sh(STD); STD.add(blob(2)); BE.add(STD);
const POOL = {}; KS.forEach((k) => { POOL[k] = Array.from({ length: 8 }, () => { const m = atom(k); m.visible = false; lab.add(m); return m; }); }); const HELD = {}; KS.forEach((k) => { HELD[k] = atom(k); HELD[k].visible = false; lab.add(HELD[k]); });

const DG = new THREE.Group(); lab.add(DG); DG.visible = false; [['O2', -1.5], ['O3', 1.3]].forEach(([k, x0]) => MOL[k].at.forEach(([e, x, y, z]) => { const m = atom(e); m.position.set(x0 + x * .74, CY + y * .74, z * .74); m.scale.setScalar(.85); DG.add(m); }));

/* ───────── ③ 물질과 확대 장면 ───────── */
const TB = new THREE.Group(); lab.add(TB); const OB = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); TB.add(g); return g; }), CUP = beaker(.62, 1.35, { marks: null, liquid: 0x74BCE0 }); TB.add(CUP); lab.vessels.includes(CUP) || lab.vessels.push(CUP); if (CUP.blob) TB.add(CUP.blob);
{ const pr = [[0, 0], [.56, 0], [.62, .06], [.62, .95], [.4, 1.2], [.36, 1.42]]; for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(lathe(pr, 48), glassMat({ side: s, min: .07, edge: .9 })); m.renderOrder = s === THREE.BackSide ? 2 : 8; OB[1].add(m); } const lid = mesh(new THREE.CylinderGeometry(.42, .42, .2, 40), mat(0x9A6B43, { roughness: .8 }), 0, 1.48); OB[1].add(sh(lid), blob(.95)); }
const STM = new Steam(14, .7); { OB[2].add(sh(mesh(lathe([[0, .03], [.7, .03], [.95, .2], [1, .2], [.72, -.02], [0, -.02]], 60), mat(0xF7F8F5, { roughness: .3, side: THREE.DoubleSide }), 0, .02))); const ice = new THREE.MeshPhysicalMaterial({ color: 0xF4FAFF, roughness: .6, clearcoat: .2 }), r = rnd(4); [[-.28, .3, .1, .5], [.3, .27, .16, .42], [.02, .3, -.3, .46], [.06, .68, 0, .4]].forEach(([x, y, z, s]) => { const m = mesh(new THREE.BoxGeometry(s, s * .8, s), ice, x, y, z); m.rotation.y = r() * 1.6; OB[2].add(sh(m)); }); STM.position.y = .35; OB[2].add(STM, blob(1.1)); }
{ const b = mesh(new THREE.SphereGeometry(.82, 48, 36), new THREE.MeshPhysicalMaterial({ color: 0xE86A5E, roughness: .25, clearcoat: .8, transparent: true, opacity: .93 }), 0, 2.55); b.scale.y = 1.16; const c = mesh(new THREE.ConeGeometry(.12, .16, 20), b.material, 0, 1.56), s = mesh(new THREE.CylinderGeometry(.012, .012, 1.4, 6), mat(0x8B9A92), 0, .8), w = mesh(new THREE.CylinderGeometry(.3, .36, .22, 32), mat(0x2C6B5B), 0, .11); OB[3].b = b; OB[3].add(sh(b), c, s, sh(w), blob(.6)); }
const ZG = new THREE.Group(); lab.add(ZG); const ZY = 2.6, NB = 420, ZI = {}; KS.forEach((k) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 22, 16), BM[k], NB); m.frustumCulled = false; ZI[k] = m; ZG.add(m); }); const HEM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 22, 16), new THREE.MeshPhysicalMaterial({ color: 0xE9B7D8, roughness: .32, clearcoat: .6 }), 20); HEM.frustumCulled = false; ZG.add(HEM);
let ZM = [], zk = -2;
/** 물질마다 분자를 놓음 */
function fill(v) {
  if (zk === v) return; zk = v; const r = rnd(21 + v), L = []; if (v === 0) { for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) for (let q = 0; q <= 0; q++) L.push({ k: 'H2O', x: i * 1.3 + (j & 1) * .65 + (r() - .5) * .22, y: j * 1.12 + (r() - .5) * .2, z: (r() - .5) * .5 }); }
  else if (v === 2) { for (let i = -3; i <= 3; i++) for (let j = -4; j <= 4; j++) for (let q = 0; q <= 0; q++) L.push({ k: 'CO2', x: i * 1.85 + (j & 1) * .5, y: j * 1.3 + (i & 1) * .3, z: 0, a: i & 1 ? .6 : -.6 }); }
  else for (let i = 0; i < 10; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 10) * 2.5; L.push({ k: v === 3 ? 'He' : i % 5 === 2 ? 'O2' : 'N2', x: Math.cos(a) * d * 1.25, y: Math.sin(a) * d * .8, z: (r() - .5) * 1.2, vx: (r() - .5), vy: (r() - .5) }); L[i].s = .8 / (Math.hypot(L[i].vx, L[i].vy) || 1); }
  L.forEach((m) => { m.q = new THREE.Quaternion().setFromEuler(m.a !== undefined ? new THREE.Euler(0, 0, m.a) : new THREE.Euler(r() * 6, r() * 6, r() * 6)); m.w = new V3(r() - .5, r() - .5, r() - .5).normalize(); m.h = r() * 6.28; }); ZM = L;
}
const OX = () => (tall() ? [[-2.75, 0], [-.95, 0], [.98, 0], [2.85, 0]] : [[-4.2, .2], [-1.4, .2], [1.4, .2], [4.2, .2]]), obP = (i) => { const [x, z] = OX()[i]; return at(x, i === 3 ? 2.5 : .7, z); };
function place_() { const T = tall(); TRAY.forEach((g, i) => g.position.set(TX[i] * (T ? .6 : 1), 0, T ? 2.6 : 2)); TRAY.forEach((g) => g.scale.setScalar(T ? .72 : 1)); OX().forEach(([x, z], i) => { if (i) OB[i].position.set(x, 0, z); else CUP.put(x, 0, z); }); CUP.lv = 1.02; }

/* ───────── 상태 ───────── */
const FQ = () => A.fd || (!S.f1 ? 'H2O' : 'CH4'), fillOn = () => S.g === 'g2' && (!S.f2 || !!A.fd);
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (S.sp && S.pr !== 1 ? ['prop', 'pr'] : S.o2 && S.o3 && S.df !== 2 && !A.jt ? ['diff', 'df'] : null) : S.g === 'g2' ? (S.m1 && S.m2 && S.rd !== 2 && !A.jt ? ['read', 'rd'] : null) : S.vz === 15 && S.vi < 0 && S.sm !== 2 ? ['same', 'sm'] : null);
const done = { g1: () => S.df === 2, g2: () => S.rd === 2, g3: () => S.sm === 2 }, bOn = () => S.g !== 'g3' && !Q() && !fillOn(), dexOn = () => S.g !== 'g3' && done[S.g](), cardy = () => Q() || fillOn();
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const nH = (i) => { const w = tall() ? 160 : 190; return { x: W.W / 2 + (i - 1.5) * (w + 14), y: W.H - (tall() ? 90 : 46), w, h: 58 }; }, NT = ['1개', '2개', '3개', '4개'], fS = () => { const s = tall() ? 86 : 78, y = W.H - (tall() ? 260 : 158), f = MOL[FQ()].f, n = f.length, st = s * 1.55, x0 = W.W / 2 - st * (n - 1) / 2 - s * .24; return f.map(([e], i) => ({ e, x: x0 + i * st, y, s, bx: x0 + i * st + s * .66, by: y + s * .3, bw: s * .54, bh: s * .56 })); }, numP = (i) => { const q = fS()[i]; return { x: q.bx, y: q.by }; };
const trP = (i) => { const p = TRAY[i].position; return at(p.x, .4, p.z); }, ctr = () => at(0, CY), Rpx = () => lab.u * R0, swP = () => ({ x: W.W / 2, y: W.H - 36, w: 230, h: 50 }), clP = () => { const p = at(tall() ? 0 : 3.2, tall() ? .9 : 1.5); return { x: tall() ? W.W - 92 : p.x, y: tall() ? at(0, 1).y : p.y, w: 150, h: 46 }; }, lnP = () => (A.lx ? A.lx : { x: W.W / 2, y: W.H - (tall() ? 190 : 98) }), LR = () => clamp(lab.u * .62, 44, 78);
const atP = (i) => { const p = A.P[i]; return at(p.x, p.y, p.z); };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4) => lab.frame(f, { x: 8, y: t + tp, w: w - 16, h: h - t - b - tp }, { snap, pitch: p });
  if (S.g === 'g3') { if (S.vi >= 0) return F({ x: 0, y: ZY, z: 0, w: 6.2, h: 6.2 }, T ? 190 : 84, .04, T ? 150 : 8); return F(T ? { x: 0, y: 1.7, z: 0, w: 7.6, h: 4.4 } : { x: 0, y: 1.55, z: 0, w: 12.4, h: 4.2 }, Q() ? (T ? 300 : 146) : T ? 260 : 176, .22); }
  if (cardy()) return F({ x: 0, y: CY + .15, z: 0, w: 4.6, h: 3.9 }, Q() ? (T ? 300 : 146) : T ? 330 : 222, .12, T ? 90 : 30);
  F(T ? { x: 0, y: 2.05, z: .4, w: 6.4, h: 5.6 } : { x: 0, y: 1.98, z: .4, w: 9.8, h: 5.1 }, T ? 60 : 74, .16, T ? 150 : 52);
}
W.onSize = () => { place_(); frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), btnH = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'click', text }), nOf = (L, k) => L.filter((a) => a === k).length, offP = () => ({ x: ctr().x - Rpx() * 1.5, y: ctr().y });
/** 만들 분자에 맞추는 힌트 */
const toward = (k, t) => { const f = Object.fromEntries(MOL[k].f), x = S.L.findIndex((a) => nOf(S.L, a) > (f[a] || 0)); if (x >= 0) return H(() => atP(Math.min(x, S.L.length - 1)), offP, '남는 원자를 잡아 바깥으로 끌어내요'); const n = KS.findIndex((a) => nOf(S.L, a) < (f[a] || 0)); return n < 0 ? look(ctr, '만든 분자를 살펴봐요') : H(() => trP(n), ctr, t || `${AT[KS[n]][0]} 원자를 가운데로 끌어요`); };
const fillH = () => { const i = Math.max(0, S.fa.findIndex((v) => !v)); return look(() => numP(i), `모형에서 ${AT[MOL[FQ()].f[i][0]][0]} 원자를 세어, 알맞은 조각을 이 칸으로 끌어요`); }, seeH = (i) => () => (S.vi >= 0 ? btnH(swP, '돌아가서 다른 물질도 봐요') : H(lnP, () => obP(i), '돋보기를 끌어 물질 위에 놓아요'));
const MISSIONS = [
  { id: 'h2o', tab: 'g1', label: '물만들기', text: '수소 원자 2개와 산소 원자 1개를 가운데로 끌어 결합해 보세요', ok: () => !!S.h2, hint: () => toward('H2O') },
  { id: 'split', tab: 'g1', label: '쪼개기', text: '물 분자가 됐어요! 이번에는 원자 하나를 떼어 내 보세요', ok: () => !!S.sp, hint: () => (match(S.L) === 'H2O' ? H(() => atP(Math.max(0, S.L.indexOf('H'))), offP, '원자 하나를 잡아 바깥으로 끌어내요') : toward('H2O')) },
  { id: 'prop', tab: 'g1', label: '분자성질', text: '물 분자가 쪼개졌어요. 물의 성질은 어떻게 될까요? 카드를 끌어 놓아 보세요', ok: () => S.pr === 1, hint: () => look(ctr, '남은 조각이 물 분자와 같은지 견주어 봐요') },
  { id: 'o2', tab: 'g1', label: '산소만들기', text: '산소 원자 2개를 결합해 보세요. 우리가 숨 쉴 때 쓰는 산소 분자예요', ok: () => !!S.o2, hint: () => toward('O2') },
  { id: 'o3', tab: 'g1', label: '오존만들기', text: '산소 원자를 하나 더 결합해 보세요. 어떤 분자가 될까요?', ok: () => !!S.o3, hint: () => toward('O3') },
  { id: 'diff', tab: 'g1', label: '다른까닭', text: '산소와 오존은 서로 다른 물질이에요. 왜 다를까요? 카드를 끌어 놓아 보세요', ok: () => S.df === 2, hint: () => look(ctr, '산소 분자와 오존 분자를 만들 때 무엇이 달랐는지 떠올려 봐요') },
  { id: 'f1', tab: 'g2', label: '물분자식', text: '분자식은 원소 기호와 원자의 수로 분자를 나타내요. 숫자 조각을 끌어 물의 분자식을 완성해 보세요', ok: () => !!S.f1, hint: fillH },
  { id: 'f2', tab: 'g2', label: '메테인식', text: '도시가스의 주성분인 메테인이에요. 모형을 보고 분자식을 완성해 보세요', ok: () => !!S.f2, hint: fillH },
  { id: 'm1', tab: 'g2', label: 'CO₂만들기', text: '이번에는 거꾸로! 분자식 CO₂를 보고 이산화 탄소 분자를 만들어 보세요', ok: () => !!S.m1, hint: () => toward('CO2', '기호 옆의 작은 수가 원자의 수예요. 수가 없으면 1개예요') },
  { id: 'm2', tab: 'g2', label: 'NH₃만들기', text: '분자식 NH₃를 보고 암모니아 분자를 만들어 보세요', ok: () => !!S.m2, hint: () => toward('NH3', '기호 옆의 작은 수가 원자의 수예요. 수가 없으면 1개예요') },
  { id: 'read', tab: 'g2', label: '식읽기', text: '분자식이 N₂H₄인 분자 하나는 원자 몇 개로 이루어져 있을까요? 카드를 끌어 놓아 보세요', ok: () => S.rd === 2, hint: () => look(() => at(0, CY + 1.55), '두 원소의 원자 수를 모두 더해 봐요') },
  { id: 'water', tab: 'g3', label: '물보기', text: '돋보기를 물이 든 컵으로 끌어, 물이 무엇으로 이루어져 있는지 들여다보세요', ok: () => !!(S.vz & 1), hint: seeH(0) },
  { id: 'air', tab: 'g3', label: '공기보기', text: '공기가 든 병을 들여다보고, 몇 가지 분자가 있는지 찾아보세요', ok: () => !!(S.vz & 2), hint: seeH(1) },
  { id: 'dry', tab: 'g3', label: '드라이아이스', text: '하얀 드라이아이스는 어떤 분자로 이루어져 있을까요? 돋보기로 들여다보세요', ok: () => !!(S.vz & 4), hint: seeH(2) },
  { id: 'he', tab: 'g3', label: '헬륨보기', text: '풍선 속 헬륨은 다른 물질과 무엇이 다를까요? 돋보기로 들여다보세요', ok: () => !!(S.vz & 8), hint: seeH(3) },
  { id: 'same', tab: 'g3', label: '한방울', text: '물 한 컵과 물 한 방울은 분자가 어떻게 다를까요? 카드를 끌어 놓아 보세요', ok: () => S.sm === 2, hint: () => (S.vi >= 0 ? btnH(swP, '실험대로 돌아가요') : look(() => obP(0), '컵 속의 물을 한 방울만 덜어 냈다고 생각해 봐요')) },
];
const GROUPS = [{ id: 'g1', tab: '1 분자 만들기', name: '원자를 결합해 분자 만들기' }, { id: 'g2', tab: '2 분자식', name: '분자를 분자식으로 나타내기' }, { id: 'g3', tab: '3 물질 속 분자', name: '물질을 이루는 입자 들여다보기' }];
const shell = new StageShell({
  unit: '22-2-4-2-01', title: '분자', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ made: S.dx.join(' '), seen: SEE.filter((_, i) => S.vz & (1 << i)).map((s) => s[0]).join('·') }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const k = match(S.L); if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, atoms: S.L.join(''), molecule: k ? MOL[k].nm : '', moleculesMade: S.dx, splitWater: !!S.sp, formulas: [S.f1 && 'H2O', S.f2 && 'CH4'].filter(Boolean), builtFromFormula: [S.m1 && 'CO2', S.m2 && 'NH3'].filter(Boolean), seen: SEE.filter((_, i) => S.vz & (1 << i)).map((s) => s[0]), viewing: S.vi < 0 ? '' : SEE[S.vi][0] });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; S.L = []; S.vi = -1; enter(); }
function enter() {
  W.size(); lab.home(); A = fr(); if (S.g === 'g1' && ((S.pr === 1 && !S.o2 && match(S.L) !== 'O2') || (S.h2 && !S.sp && match(S.L) !== 'H2O'))) S.L = S.h2 && !S.sp ? ['O', 'H', 'H'] : []; if (S.g === 'g2') S.L = []; if (S.fa.every(Boolean)) S.fa = [0, 0]; place_(); sync(); A.P.forEach((p) => { p.m = 1; }); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '<b>분자</b>는 원자가 결합한 것으로, 물질의 성질을 나타내는 가장 작은 입자예요. 원자의 <b>종류와 수</b>가 다르면 다른 물질이에요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '<b>분자식</b>에서 원소 기호는 원자의 종류를, 오른쪽 아래 작은 수는 원자의 수를 나타내요(1은 쓰지 않아요)', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '물·이산화 탄소처럼 <b>분자</b>로 이루어진 물질도 있고, 헬륨처럼 <b>원자</b> 하나하나로 있는 물질도 있어요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); }, upP = () => ({ x: W.W / 2, y: Q() ? qS().y - 76 : ctr().y + Rpx() * .98 });

/* ───────── 사건 ───────── */
const PAD = (n, i) => { const a = i / n * 6.283 - 1.57; return n === 1 ? [0, 0, 0] : [Math.cos(a) * 1.12, Math.sin(a) * .95, 0]; };
/** 작업대 원자 공을 S.L에 맞춤 */
function sync(from) {
  const L = S.L.slice(), P = []; for (const p of A.P) { const i = L.indexOf(p.k); if (i >= 0) { L.splice(i, 1); P.push(p); } } L.forEach((k) => P.push({ k, x: from ? from.x : 0, y: from ? from.y : CY, z: from ? from.z : 0, m: from ? 0 : 1 })); S.L = P.map((p) => p.k); A.P = P; const k = match(S.L), n = P.length; A.k = k;
  if (k) { const u = MOL[k].at.map(() => 0); P.forEach((p) => { const i = MOL[k].at.findIndex((a, j) => !u[j] && a[0] === p.k); u[i] = 1; p.t = MOL[k].at[i].slice(1); }); } else P.forEach((p, i) => { p.t = PAD(n, i); }); A.mv = 1.6; lab.R.shadowMap.needsUpdate = true;
}
function quiz(i) {
  const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime();
  if (q === 'prop') { S.L = []; sync(); } if (q === 'read') { S.L = ['N', 'N', 'H', 'H', 'H', 'H']; sync({ x: 0, y: CY, z: 0 }); }
}
/** 작업대가 바뀐 뒤 판정(was: 바뀌기 전 분자) */
function judge(was, inn) {
  const k = match(S.L), N = k && MOL[k], ne = k && DEX.includes(k) && !S.dx.includes(k); if (ne) S.dx.push(k);
  if (S.g === 'g1') { if (!S.h2 && k === 'H2O') S.h2 = 1; else if (S.h2 && !S.sp && was === 'H2O' && !inn) { S.sp = 1; hi(upP(), k === 'H2' ? '산소 원자를 떼어 내니 수소 분자가 됐어요' : '물 분자에서 원자 하나가 떨어졌어요', 3000); sound.softLow(); return; } else if (S.pr === 1) { const f = !(S.o2 && S.o3); if (k === 'O2') S.o2 = 1; if (k === 'O3') S.o3 = 1; if (f && S.o2 && S.o3) A.jt = A.t + 2.4; } }
  if (S.g === 'g2' && S.f2) { if (!S.m1 && k === 'CO2') { S.m1 = 1; A.jt = A.t + 2.4; } else if (S.m1 && !S.m2 && k === 'NH3') { S.m2 = 1; A.jt = A.t + 2.4; } }
  if (k && inn) { sound.chime(); hi(upP(), `${N.nm} 분자가 됐어요!`, 2200); } else if (inn) sound.ding(); else sound.tap();
}
function addA(k, from) { if (S.L.length >= 8) { wrong(); hi(upP(), '원자는 8개까지 놓을 수 있어요', 2200); return; } if (A.jt) settle(); const w = match(S.L); S.L.push(k); sync(from); judge(w, true); }
/** 다 만든 분자를 잠깐 보여 준 뒤 다음 할 일로 */
function settle() { A.jt = 0; A.fd = ''; if (S.g === 'g2' && !done.g2()) { S.L = []; sync(); } shell.clearBubbles(); }
function num(i, n) {
  const k = FQ(), [e, c] = MOL[k].f[i]; if (n !== c) { wrong(); hi({ x: W.W / 2, y: fS()[0].y - fS()[0].s * .95 }, `모형에서 ${AT[e][0]} 원자를 다시 세어 봐요`, 2600); return; } S.fa[i] = n; sound.ding(); if (n === 1) hi({ x: W.W / 2, y: fS()[0].y - fS()[0].s * .95 }, '원자가 1개일 때는 숫자를 쓰지 않아요', 2600);
  if (S.fa.every(Boolean)) { A.fd = k; if (k === 'H2O') S.f1 = 1; else S.f2 = 1; A.jt = A.t + 2.8; sound.chime(); }
}
function see(i) { S.vi = i; S.vz |= 1 << i; A.lx = null; A.z = 0; sound.chime(); shell.clearBubbles(); frame(true); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i))));
  if (S.g === 'g3') { if (S.vi >= 0) return bx('sw', swP()); const p = lnP(); if (Math.hypot(x - p.x, y - p.y) < LR() + 14) return { n: 'ln', x: p.x, y: p.y }; const i = [0, 1, 2, 3].find((k) => { const q = obP(k); return Math.abs(x - q.x) < lab.u * .9 && Math.abs(y - q.y) < lab.u * 1.1; }); return i === undefined ? null : { n: 'ob' + i, x, y }; }
  if (fillOn()) return A.fd ? null : o(NT.map((_, i) => bx('n' + i, nH(i))));
  if (S.L.length) { const b = bx('cl', clP()); if (b && dexOn()) return b; } let b = null, z = -9; A.P.forEach((p, i) => { const q = at(p.x, p.y, p.z); if (Math.hypot(x - q.x, y - q.y) < lab.u * AT[p.k][2] + 4 && p.z > z) { z = p.z; b = { n: 'a' + i, x: q.x, y: q.y, k: p.k, i }; } }); if (b) return b;
  for (const i of [0, 1, 2, 3]) { const p = trP(i), s = TRAY[i].scale.x; if (Math.abs(x - p.x) < lab.u * .98 * s && Math.abs(y - p.y) < lab.u * .62 * s + 10) return { n: 't' + i, x, y: Math.min(y, p.y), k: KS[i] }; } return null;
}
function grab(d) { live = .3; if (d.n[0] === 'a') { if (A.jt) settle(); d.was = match(S.L); const j = Math.min(d.i, A.P.length - 1); if (j < 0) { d.gone = 1; return; } A.P.splice(j, 1); S.L = A.P.map((p) => p.k); sync(); } }
function move(d) { live = .3; if (d.n === 'ln') A.lx = { x: d.x, y: d.y }; }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, '');
  if (d.k) { if (d.gone) return; const c = ctr(), q = lab.pick(d.x, d.y, 0), f = { x: q.x, y: q.y, z: .3 }, inn = Math.hypot(d.x - c.x, d.y - c.y) < Rpx() * 1.12, out = n[0] === 'a'; if (out) { if (cancel || inn) { S.L.push(d.k); sync(f); } else judge(d.was, false); } else if (!cancel) { if (inn) addA(d.k, f); else hi({ x: d.x, y: d.y - 70 }, '가운데 점선 동그라미 안으로 끌어요', 1800); } talk(); push(); return; }
  if (cancel) { A.lx = null; talk(); return; }
  if (n[0] === 'c' && n !== 'cl') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 76 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') { let b = -1, m = 90; fS().forEach((_, k) => { const p = numP(k), q = Math.hypot(d.x - p.x, d.y - p.y); if (!S.fa[k] && q < m) { m = q; b = k; } }); if (b >= 0) num(b, i + 1); else hi({ x: d.x, y: d.y - 60 }, '원소 기호 옆의 점선 칸으로 끌어 놓아요', 1800); }
  else if (n === 'ln') { let b = -1, m = lab.u * 1.25; for (let k = 0; k < 4; k++) { const p = obP(k), q = Math.hypot(d.x - p.x, d.y - p.y); if (q < m) { m = q; b = k; } } if (b >= 0) see(b); else { A.lx = null; if (!still) hi({ x: d.x, y: d.y - 80 }, '들여다볼 물질 위에 놓아요', 1800); } }
  else if (n.startsWith('ob')) { if (still) see(i); } else if (n === 'sw') { if (still) { S.vi = -1; sound.tap(); shell.clearBubbles(); frame(true); } } else if (n === 'cl') { if (still) { S.L = []; sync(); sound.tap(); } }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); } else if (S.g === 'g3') { if (S.vi >= 0) S.vi = -1; else { const i = [0, 1, 2, 3].find((k) => !(S.vz & (1 << k))); see(i ?? (key.i = ((key.i ?? -1) + 1) % 4)); } frame(true); }
  else if (fillOn()) { if (!A.fd) { const i = S.fa.findIndex((v) => !v); num(i, MOL[FQ()].f[i][1]); } }
  else { const T = S.g === 'g1' ? (!S.h2 ? 'H2O' : !S.sp ? (match(S.L) === 'H2O' ? '-' : 'H2O') : !S.o2 ? 'O2' : !S.o3 ? 'O3' : null) : !S.m1 ? 'CO2' : !S.m2 ? 'NH3' : null, k = T || (match(S.L) || !S.L.length ? DEX[key.d = ((key.d ?? -1) + 1) % 10] : DEX[key.d ?? 0]), rm = (i) => { const w = match(S.L); S.L.splice(i, 1); sync(); judge(w, false); };
    if (T === '-') rm(S.L.indexOf('H')); else { if (!T && match(S.L)) { S.L = []; sync(); } const f = Object.fromEntries(MOL[k].f), x = S.L.findIndex((a) => nOf(S.L, a) > (f[a] || 0)); if (x >= 0) rm(x); else { const a = KS.find((q) => nOf(S.L, q) < (f[q] || 0)); if (a) addA(a, { x: 1.5, y: CY - .5, z: .3 }); } } }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const big = (k) => `<span style="font-size:32px;font-weight:700;line-height:1.25">${html(k)}</span>`, dexHtml = () => `<div style="line-height:1.55"><b>만든 분자 ${S.dx.filter((k) => DEX.includes(k)).length}/10</b><br>${DEX.map((k) => `<span style="font-size:17px;font-weight:700;color:${S.dx.includes(k) ? '#1F6F5C' : '#9AA8A1'}">${S.dx.includes(k) ? html(k) : '?'}</span>${tall() ? ' ' : `${S.dx.includes(k) ? ` <small>${MOL[k].nm}</small>` : ''}<br>`}`).join('')}</div>`;
const parts = (L) => KS.filter((k) => L.includes(k)).map((k) => `${AT[k][0]} 원자 ${nOf(L, k)}개`).join(' + ');
function sBench(V_, d, dt, idle) {
  const T = tall(), q = Q(), fo = fillOn(), fk = fo ? FQ() : null; TRAY.forEach((g, i) => { g.visible = !q && !fo; if (!g.visible) return; g.y.visible = idle || !!(d && d.n === 't' + i); g.L.forEach((m) => faceCam(m)); const p = g.position; tag('t' + i, at(p.x, 0, p.z + .95 * g.scale.x), 'name', T ? AT[KS[i]][0] : `${AT[KS[i]][0]} 원자`, -2); });
  if (fo && A.fk !== fk) { A.fk = fk; S.L = MOL[fk].at.map((a) => a[0]); sync(); } else if (!fo && A.fk) { A.fk = null; S.L = []; sync(); }
  STD.visible = !q && !fo; A.rot += dt; const up3 = A.k === 'CH4' || A.k === 'NH3', ro = (up3 ? 1.75 : 0) + .3 * Math.sin(A.rot * .8), c = Math.cos(ro), s = Math.sin(ro), tc = up3 ? .82 : 1, ts = up3 ? .57 : 0, cn = {}, two = !!q && q[0] === 'diff'; DG.visible = two; if (two) { DG.children.forEach(faceCam); tag('d2', at(-1.5, CY - 1.05), 'pill', '산소 분자', 0); tag('d3', at(1.3, CY - 1.05), 'pill', '오존 분자', 0); } if (A.mv > 0) A.mv -= dt; if (A.k) { A.rt = (A.rt || 0) + 1; if (A.rt % (W.low ? 3 : 2) === 0 || A.mv > 0) live = Math.max(live, .001); } else if (A.mv > 0) live = Math.max(live, .1);
  KS.forEach((k) => { cn[k] = 0; POOL[k].forEach((m) => { m.visible = false; }); HELD[k].visible = false; });
  A.P.forEach((p) => { const [x, y, z] = p.t, b = A.k ? BS * 1.12 : 1, X = A.k ? (x * c + z * s) * b : x, Z0 = -x * s + z * c, Y = A.k ? (y * tc + Z0 * ts) * b : y, Z = A.k ? (Z0 * tc - y * ts) * b : z; p.x = damp(p.x, X, 9, dt); p.y = damp(p.y, CY + Y, 9, dt); p.z = damp(p.z, Z, 9, dt); if (two) return; const m = POOL[p.k][cn[p.k]++]; m.visible = true; m.position.set(p.x, p.y, p.z); m.scale.setScalar(A.k ? 1.12 : 1); faceCam(m); });
  if (d && d.k && !d.gone) { const m = HELD[d.k], p = lab.pick(d.x, d.y, 1); m.visible = true; m.position.set(p.x, p.y, 1); faceCam(m); }
  const N = A.k && MOL[A.k], up = at(0, CY + 1.72); if (q && q[0] === 'read') tag('nm', up, 'name', big('N2H4'), 0); else if (N && !(q && q[0] === 'diff')) tag('nm', up, 'pill', S.g === 'g2' && !fo ? `${N.nm} ${html(A.k)}` : `${N.nm} 분자${fo || q ? '' : ` <small>${parts(S.L)}</small>`}`, -10); else if (two) { /* 이름은 모형 아래에 */ } else if (S.L.length && !d) tag('nm', up, 'name', q ? '쪼개진 조각' : S.L.length === 1 ? `${AT[S.L[0]][0]} 원자` : `${parts(S.L)}<small>분자 도감에 없는 조합이에요</small>`, -10);
  if (S.g === 'g2' && !fo && !q && !done.g2()) tag('fm', T ? { x: W.W / 2, y: W.top + 74 } : { x: W.W / 2 - Math.min(430, W.W * .32), y: W.top + 60 }, 'name', `<small style="margin:0">만들 분자</small><br>${big(!S.m1 || (A.jt && !S.m2) ? 'CO2' : 'NH3')}`);
  if (dexOn()) tag('dx', T ? { x: W.W / 2, y: W.top + 70 } : { x: 92, y: W.top + 26 }, 'name', dexHtml());
  V_.back = (c) => { if ((d && d.k) || (!S.L.length && !q && !fo)) { const p = ctr(); c.globalAlpha = d ? 1 : .45; c.setLineDash([12, 9]); c.strokeStyle = '#1F6F5C'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, Rpx(), 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } if (dexOn() && S.L.length) btn(c, clP(), '비우기'); if (fo) formula(c, d); };
  if (fo && d && d.n[0] === 'n') V_.front = (c) => card(W, c, { ...nH(0), x: d.x, y: d.y }, NT[+d.n[1]]);
}
function faceCam(m) { m.getWorldPosition(v0); cd.copy(lab.cam.position).sub(v0).normalize().multiplyScalar(m.r * 1.02); m.s.position.copy(cd); }
/** 분자식 칠판: 원소 기호와 수를 놓을 칸 */
function formula(c, d) {
  const L = fS(), s = L[0].s, w = s * 1.55 * L.length + 40; c.beginPath(); c.roundRect(W.W / 2 - w / 2, L[0].y - s * .7, w, s * 1.45, 18); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); L.forEach((q, i) => { c.fillStyle = '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.e, q.x, q.y + 3); const v = S.fa[i]; if (!v) { c.setLineDash([7, 6]); c.strokeStyle = d ? '#D88A00' : '#5E7269'; c.lineWidth = 3; c.beginPath(); c.roundRect(q.bx - q.bw / 2, q.by - q.bh / 2, q.bw, q.bh, 8); c.stroke(); c.setLineDash([]); } else if (v > 1) { c.font = FN(s * .5, 700); c.fillStyle = '#1F6F5C'; c.fillText(v, q.bx, q.by + 2); } });
  if (!A.fd) NT.forEach((t, i) => { if (!(d && d.n === 'n' + i)) card(W, c, nH(i), t); });
}
const mm = new THREE.Matrix4(), v1 = new V3(), v2 = new V3(), qq = new THREE.Quaternion(), qI = new THREE.Quaternion();
function sTable(V_, d, dt, idle) {
  STM.tick(dt, .8); OB[3].b.position.y = 2.55 + Math.sin(A.t * .9) * .03; A.fc = ((A.fc || 0) + 1) % (W.low ? 4 : 2); if (!A.fc) live = Math.max(live, .001); const T = tall(); SEE.forEach(([nm], i) => { const [x, z] = OX()[i]; tag('o' + i, at(x, 0, z + .85), 'name', `${i === 3 ? '헬륨 풍선' : nm}${S.vz & (1 << i) ? ' ✓' : ''}`, 2); });
  V_.front = (c) => { if (Q()) return; const p = lnP(), R = LR(); c.lineCap = 'round'; c.strokeStyle = '#8A5A2B'; c.lineWidth = 15; c.beginPath(); c.moveTo(p.x + R * .74, p.y + R * .74); c.lineTo(p.x + R * 1.3, p.y + R * 1.3); c.stroke(); c.beginPath(); c.arc(p.x, p.y, R, 0, 7); c.fillStyle = 'rgba(214,240,246,.45)'; c.fill(); c.strokeStyle = '#F2B138'; c.lineWidth = 8; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.beginPath(); c.arc(p.x, p.y, R * .74, 3.5, 4.4); c.stroke(); };
}
function sZoom(V_, d, dt) {
  const v = S.vi; fill(v); A.z = Math.min(1, A.z + dt * 1.8); A.fc = ((A.fc || 0) + 1) % (W.low ? 3 : 2); if (!A.fc || A.z < 1) live = Math.max(live, .001); const n = { H: 0, C: 0, N: 0, O: 0 }; let he = 0; const pop = 1 - (1 - A.z) ** 3, sc = v === 1 ? .95 : v === 0 ? .6 : .5;
  ZM.forEach((m) => { if (m.vx !== undefined) { m.x += m.vx * m.s * dt; m.y += m.vy * m.s * dt; if (m.x * m.x + m.y * m.y > 7) { const r = Math.hypot(m.x, m.y), nx = m.x / r, ny = m.y / r, p = m.vx * nx + m.vy * ny; if (p > 0) { m.vx -= 2 * p * nx; m.vy -= 2 * p * ny; } } qq.setFromAxisAngle(m.w, dt * .9); m.q.premultiply(qq); }
    else if (v === 0) { qq.setFromAxisAngle(m.w, dt * .8 * Math.sin(A.t * .7 + m.h)); m.q.premultiply(qq); } const j = v === 0 ? .13 : v === 2 ? .025 : 0, f = v === 2 ? 9 : 1.5, X = m.x + Math.sin(A.t * f + m.h) * j, Y = m.y + ZY + Math.cos(A.t * f * .9 + m.h * 2) * j, Z = m.z;
    if (m.k === 'He') { v1.set(X, Y, Z); v2.setScalar(.36 * pop); mm.compose(v1, qI, v2); HEM.setMatrixAt(he++, mm); return; } for (const [e, x, y, z] of MOL[m.k].at) { v1.set(x, y, z).multiplyScalar(sc * BS * pop).applyQuaternion(m.q); v1.x += X; v1.y += Y; v1.z += Z; v2.setScalar(AT[e][2] * sc * pop); mm.compose(v1, qI, v2); ZI[e].setMatrixAt(n[e]++, mm); } });
  KS.forEach((k) => { ZI[k].count = n[k]; ZI[k].instanceMatrix.needsUpdate = true; ZI[k].visible = n[k] > 0; }); HEM.count = he; HEM.visible = he > 0; HEM.instanceMatrix.needsUpdate = true;
  const T = tall(), C = at(0, ZY), R = lab.u * 3.02, [nm, tx] = SEE[v], lg = v === 0 ? ['H', 'O'] : v === 1 ? ['N', 'O'] : v === 2 ? ['C', 'O'] : []; tag('zi', T ? { x: W.W / 2, y: W.top + 62 } : { x: C.x + R + (W.W - C.x - R) / 2, y: C.y - 70 }, 'name', `<div style="width:${T ? 560 : Math.min(290, (W.W - 2 * R) / 2 - 60)}px;white-space:normal;text-align:left;font-weight:600;line-height:1.5"><b style="font-size:22px">${nm}</b><br>${tx}</div>`);
  tag('zl', T ? { x: W.W / 2, y: C.y + R + 12 } : { x: (C.x - R) / 2, y: C.y - 40 }, 'name', lg.length ? lg.map((k) => `<span style="display:inline-block;width:16px;height:16px;border-radius:50%;vertical-align:-2px;border:1px solid #8a9a92;background:#${AT[k][1].toString(16)}"></span> ${AT[k][0]} 원자`).join(T ? ' &nbsp; ' : '<br>') : '<span style="display:inline-block;width:16px;height:16px;border-radius:50%;vertical-align:-2px;background:#E9B7D8"></span> 헬륨 원자');
  V_.back = (c) => { c.save(); c.beginPath(); c.rect(0, 0, W.W, W.H); c.moveTo(C.x + R, C.y); c.arc(C.x, C.y, R, 0, Math.PI * 2); c.fillStyle = '#D5E4DF'; c.fill('evenodd'); c.restore(); c.strokeStyle = '#20312A'; c.lineWidth = 12; c.beginPath(); c.arc(C.x, C.y, R, 0, 7); c.stroke(); c.strokeStyle = '#7C9189'; c.lineWidth = 3; c.beginPath(); c.arc(C.x, C.y, R - 6, 0, 7); c.stroke(); btn(c, swP(), '실험대로 돌아가기'); };
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
let zoomed = null;
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  if (A.jt && A.t > A.jt && !d && !window.__stage?.hush) { const f = A.fd; settle(); if (f) S.fa = [0, 0]; talk(); push(); }
  frame(); const g3 = S.g === 'g3', z = g3 && S.vi >= 0; if (zoomed !== z) { zoomed = z; ROOM.forEach((m) => { m.visible = !z; }); lab.scene.background = z ? BG : null; lab.touch(500); lab.R.shadowMap.needsUpdate = true; }
  BE.visible = !g3; TB.visible = g3 && !z; CUP.visible = TB.visible; ZG.visible = z; if (g3) KS.forEach((k) => { POOL[k].forEach((m) => { m.visible = false; }); HELD[k].visible = false; }); (g3 ? (z ? sZoom : sTable) : sBench)(V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, nH, numP, trP, ctr, atP, atK: (k) => atP(S.L.indexOf(k)), off: offP, lnP, obP, swP, clP } };   // 자동 점검용
