// 광합성에 영향을 주는 환경요인 — 잎 조각 띄우기로 ① 빛의 세기 ② 이산화 탄소의 농도 ③ 온도와 광합성량의 관계를 재고 ④ 가장 알맞은 조건 찾기 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, glassMat, rnd, rbox, rod, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const SHP = ['셀수록 계속 늘어요', '늘다가 일정해져요', '셀수록 줄어요'];
const QZ = {
  wf: { t: ['산소가 생겨서', '물을 빨아들여서', '잎이 따뜻해져서'], a: 0, w: ['', '물이 들어가면 더 무거워져서 가라앉아요. 잎 조각에 무엇이 붙어 있었나요?', '온도는 그대로였어요. 잎 조각에 무엇이 붙어 있었나요?'] },
  de: { t: ['전등의 개수', '떠오르는 시간', '온도와 용액의 농도'], a: 2, w: ['전등의 개수는 빛의 세기예요. 이것은 다르게 해야 해요', '떠오르는 시간은 실험해서 재는 값이에요', ''] },
  p1: { t: SHP, a: -1 },
  c1: { t: SHP, a: 1, w: ['점과 점 사이의 높이 차이를 봐요. 뒤로 갈수록 어떻게 되나요?', '', '점이 오른쪽으로 갈수록 낮아졌나요?'] },
  c2: { t: ['농도가 높을수록 줄어요', '농도와 상관없어요', '늘다가 일정해져요'], a: 2, w: ['점이 오른쪽으로 갈수록 낮아졌나요?', '농도가 가장 낮은 점과 다른 점들의 높이를 견주어 봐요', ''] },
  p3: { t: ['높을수록 계속 늘어요', '어느 온도까지 늘다가 줄어요', '온도와 상관없어요'], a: -1 },
  c3: { t: ['어느 온도까지 늘다가 급격히 줄어요', '높을수록 계속 늘어요', '늘다가 일정해져요'], a: 0, w: ['', '40 ℃가 넘는 점을 봐요', '40 ℃가 넘는 점의 높이는 어땠나요?'] },
  fm: { t: ['온도를 50 ℃로 높여요', '전등을 켜고 온도를 알맞게 맞춰요', '밤낮으로 빛을 가려요'], a: 1, w: ['50 ℃에서는 잎 조각이 떠올랐나요?', '', '빛이 없으면 광합성이 일어나지 않아요'] },
};
const FC = { g1: 'L', g2: 'C', g3: 'T' }, STD = { L: 2, C: 1, T: 25 }, NM = { L: '빛의 세기', C: '이산화 탄소의 농도', T: '온도' }, RG = { L: [0, 5, 1], C: [0, 3, .5], T: [5, 50, 5] }, COL = { L: '#C98500', C: '#1F8A78', T: '#C9452F' }, UN = { L: (v) => `전등 ${v}개`, C: (v) => `${v} %`, T: (v) => `${v} ℃` };
const TH = [.85, .92, .97, 1.03, 1.08, 1.15], TMAX = 20, GOAL = 2.3;
/** 광합성 빠르기(모형): 빛·이산화 탄소는 늘다가 일정, 온도는 35 ℃ 부근에서 가장 큼 */
const fT = (T) => (T <= 35 ? .2 + .8 * Math.exp(-(((T - 35) / 14) ** 2)) : Math.exp(-(((T - 35) / 6) ** 2))), rate = (L, C, T) => .58 * (1 - Math.exp(-L / 1.2)) * (1 - Math.exp(-C / .5)) * fT(T), tAll = (L, C, T) => { const p = rate(L, C, T); return p > 0 && TH[5] / p <= TMAX ? TH[5] / p : 0; }, yOf = (t) => (t ? 6 / t : 0);
const fresh = () => ({ g: 'g1', L: 2, C: 1, T: 25, r: { L: {}, C: {}, T: {} }, wf: -1, de: -1, p1: -1, c1: -1, sa: 0, c2: -1, p3: -1, c3: -1, be: 0, fm: -1 });
/* L: 켠 전등 수, C: 탄산수소 나트륨 수용액의 농도(%), T: 수조의 온도(℃), r: 요인마다 {값: 6개가 모두 떠오른 시간(분), 0=20분 동안 다 안 떠오름}, sa: 탄산수소 나트륨을 넣어 봄, be: 가장 빠른 기록(분), 나머지: 카드 답 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, tm: 0, run: 0, fin: 0, rise: TH.map(() => null) }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));

/* ───────── 수조·비커·잎 조각 ───────── */
const T1 = new THREE.Group(); lab.add(T1); const ad = (v) => { T1.add(v); lab.vessels.includes(v) || lab.vessels.push(v); if (v.blob) T1.add(v.blob); return v; };
const BT = ad(beaker(1.62, 1.35, { marks: null, liquid: 0x9CD0E6 })); BT.position.y = .045; BT.lv = .95; BT.L.u.uA.value = .26; const BY = .12, BK = ad(beaker(1.02, 2.1, { marks: null, liquid: 0xD8F0F4 })); BK.lv = 1.62; BK.L.u.uA.value = .24; BK.position.y = BY; if (BK.blob) T1.remove(BK.blob);
const LTX = tex(128, 128, (c) => { c.fillStyle = '#1F6B1C'; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(150,205,110,.8)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 64); c.lineTo(128, 64); c.stroke(); c.lineWidth = 2; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(10 + i * 26, 64); c.lineTo(34 + i * 26, 64 + s * 64); c.stroke(); } });
const DSC = TH.map((_, i) => { const g = new THREE.Group(), m = mesh(new THREE.CylinderGeometry(.2, .2, .035, 32), [mat(0x2B7427), new THREE.MeshStandardMaterial({ map: LTX, roughness: .55 }), new THREE.MeshStandardMaterial({ map: LTX, roughness: .55 })]); g.add(sh(m)); m.material.forEach((q) => { q.transparent = true; q.depthWrite = true; }); m.renderOrder = 8.5; const r = rnd(20 + i); g.b = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * 6.283 + r(), q = r() * .15 + .04, b = mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xFFFFFF, roughness: .05, transparent: true, opacity: .82 }), Math.cos(a) * q, .035, Math.sin(a) * q); b.renderOrder = 8.6; g.add(b); return b; }); const a = i / 6 * 6.283; g.ho = [Math.cos(a) * .55, Math.sin(a) * .5, r() * 6]; T1.add(g); return g; });
const ICE = Array.from({ length: 6 }, (_, i) => { const m = rbox(.3, .26, .3, .05, new THREE.MeshPhysicalMaterial({ color: 0xE6F6FF, roughness: .1, transparent: true, opacity: .72 })); const a = i / 6 * 6.283 + .4; m.position.set(Math.cos(a) * 1.32, 1.0, Math.sin(a) * 1.32); m.rotation.set(i, i * 2, .3); m.renderOrder = 6; T1.add(m); return m; });
/** 온도계 */
const TMO = new THREE.Group(); { const g = rod(.05, 2.5, glassMat({ min: .25, edge: .8 })); g.position.y = 1.25; const b = mesh(new THREE.SphereGeometry(.085, 20, 14), mat(0xD0402C)); TMO.l = mesh(new THREE.CylinderGeometry(.024, .024, 1, 12), mat(0xD0402C)); TMO.add(g, b, TMO.l); TMO.position.set(1.3, .32, .35); TMO.rotation.z = -.12; T1.add(TMO); }
/* ───────── 전등걸이와 LED 전등 ───────── */
const LY = 3.55, LXI = (i, n = 5) => (i - (n - 1) / 2) * .62; { const dk = mat(0x2F5F52, { roughness: .4 }); for (const x of [-2.05, 2.05]) { const p = rod(.05, LY + .12, steelMat); p.position.set(x, (LY + .12) / 2, -.75); const b = mesh(new THREE.CylinderGeometry(.3, .34, .1, 36), dk, x, .05, -.75), a = rod(.045, .75, steelMat); a.rotation.x = Math.PI / 2; a.position.set(x, LY + .12, -.375); T1.add(sh(p), sh(b), sh(a)); } const r = rbox(4.3, .16, .3, .06, dk); r.position.set(0, LY + .14, 0); T1.add(sh(r)); }
const RK = rbox(1.25, .16, 1.5, .07, mat(0xC98A4B, { roughness: .6 })); T1.add(sh(RK), RK.b = blob(.95));
const LMP = Array.from({ length: 5 }, () => { const g = new THREE.Group(), c = mesh(new THREE.CylinderGeometry(.13, .1, .2, 24), steelMat, 0, -.08), h = mesh(lathe([[.1, -.18], [.21, -.32], [.24, -.42]], 32), new THREE.MeshStandardMaterial({ color: 0xF1F4F2, roughness: .4, side: THREE.DoubleSide })), u = mesh(new THREE.SphereGeometry(.215, 24, 16, 0, 6.284, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xFFFDF0, emissive: 0xFFE08A, emissiveIntensity: 0, roughness: .3 }), 0, -.42), y = mesh(new THREE.TorusGeometry(.235, .035, 10, 40), yel(), 0, -.42); y.rotation.x = Math.PI / 2; const L = mesh(new THREE.ConeGeometry(.62, 2.2, 36, 1, true), new THREE.MeshBasicMaterial({ color: 0xFFE28A, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), 0, -1.55); L.renderOrder = 9; L.castShadow = L.receiveShadow = false; g.add(sh(c), sh(h), u, y, L); g.u = u; g.y = y; g.L = L; T1.add(g); return g; });
/* ───────── 탄산수소 나트륨 병과 숟가락 ───────── */
const JAR = new THREE.Group(); { for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(lathe([[0, 0], [.55, 0], [.58, .06], [.58, .85], [.5, .98], [.5, 1.08]], 48), glassMat({ side: s, min: .08, edge: .7 })); m.renderOrder = s === THREE.BackSide ? 2 : 8; JAR.add(m); } JAR.add(mesh(lathe([[0, .04], [.52, .04], [.53, .55], [.3, .68], [0, .72]], 40), mat(0xFFFFFF, { roughness: .95 }))); JAR.add(blob(.75)); T1.add(JAR); }
const SPN = new THREE.Group(); { const b = mesh(new THREE.SphereGeometry(.17, 24, 14, 0, 6.284, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xC9D2D4, metalness: .8, roughness: .3, side: THREE.DoubleSide })), h = rod(.028, 1, steelMat), y = rod(.055, .5, yel()); b.scale.set(1.1, .55, .9); h.position.set(.55, .28, 0); h.rotation.z = -1.08; y.position.set(.86, .45, 0); y.rotation.z = -1.08; SPN.p = mesh(new THREE.SphereGeometry(.15, 20, 12, 0, 6.284, 0, Math.PI / 2), mat(0xFFFFFF, { roughness: 1 })); SPN.p.scale.y = .6; SPN.y = y; SPN.add(sh(b), sh(h), y, SPN.p); T1.add(SPN); }
const PWD = new THREE.InstancedMesh(new THREE.SphereGeometry(.026, 6, 5), mat(0xFFFFFF, { roughness: 1 }), 40); PWD.frustumCulled = false; T1.add(PWD); const PR = (() => { const r = rnd(8); return Array.from({ length: 40 }, () => [r() - .5, r() - .5, r()]); })(), O3 = new THREE.Object3D();

/* ───────── 상태 ───────── */
const F = () => FC[S.g], cnt = (k) => Object.keys(S.r[k]).length, has = (k, f) => Object.keys(S.r[k]).some((v) => f(+v));
const l4 = () => cnt('L') >= 4 && has('L', (v) => v <= 1);
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (A.run || A.pw ? null : S.g === 'g1' ? (!cnt('L') ? null : S.wf !== 0 ? ['wf', 'wf'] : S.de !== 2 ? ['de', 'de'] : S.p1 < 0 ? ['p1', 'p1'] : l4() && S.c1 !== 1 ? ['c1', 'c1'] : null) : S.g === 'g2' ? (cnt('C') >= 4 && S.c2 !== 2 ? ['c2', 'c2'] : null) : S.g === 'g3' ? (S.p3 < 0 ? ['p3', 'p3'] : cnt('T') >= 5 && has('T', (v) => v >= 45) && S.c3 !== 0 ? ['c3', 'c3'] : null) : S.be && S.be <= GOAL && S.fm !== 1 ? ['fm', 'fm'] : null);
const done = { g1: () => S.c1 === 1, g2: () => S.c2 === 2, g3: () => S.c3 === 0, g4: () => S.fm === 1 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const GR = () => { const T = tall(), t = W.top; return T ? { x: 24, y: W.H - (Q() ? 508 : 470), w: W.W - 48, h: Q() ? 205 : 215 } : { x: W.W * .625, y: t + 12, w: W.W * .36, h: (W.H - t) * .5 }; }, msP = () => { const T = tall(), r = GR(); return T ? { x: W.W / 2 + (F() === 'T' || S.g === 'g4' ? 210 : 0), y: W.H - 46, w: 210, h: 50 } : { x: r.x + r.w / 2 + (F() === 'C' || S.g === 'g4' ? 105 : 0), y: W.H - 42, w: 200, h: 50 }; };
const nwP = () => (tall() && S.g === 'g4' ? { x: W.W / 2 + 210, y: W.H - 108, w: 210, h: 50 } : tall() ? { x: W.W / 2 - 230, y: W.H - 46, w: 190, h: 50 } : { x: msP().x - 212, y: W.H - 42, w: 190, h: 50 }), useK = (k) => S.g === 'g4' || F() === k;
const RX = -3.35, JX = 3.05, lp0 = (i) => [RX + (i < 2 ? -.3 + i * .6 : -.4 + (i - 2) * .4), .62, i < 2 ? -.15 : .5], lpP = (i) => (i < S.L ? at(LXI(i, S.L), LY - .3, 0) : at(lp0(i)[0], .5, lp0(i)[2])), brP = () => at(LXI(S.L, S.L + 1), LY - .3, 0), ofP = () => at(RX, 1.1, .2), spP = () => at(JX - .1 + .7, 1.45, .1), bkP = () => at(0, BY + 1.9, 0);
const TV = { a: 5, b: 50 }, slG = () => (tall() ? { x0: 60, x1: 470, y: W.H - 60 } : { x0: W.W * .1, x1: W.W * .5, y: W.H - 52 }), tpP = (v = S.T) => { const s = slG(); return { x: s.x0 + (v - 5) / 45 * (s.x1 - s.x0), y: s.y }; }, tvP = () => tpP(S.T < 45 ? 45 : 20);
function place_() { RK.position.set(RX, .08, .15); RK.b.position.set(RX, .005, .15); JAR.position.set(JX, 0, -.1); }
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), sl = useK('T') ? 100 : 40; lab.frame({ x: -.1, y: 2, z: 0, w: 8.5, h: 4.5 }, T ? { x: 8, y: t + 54, w: w - 16, h: h - t - 54 - (Q() ? 540 : 520) } : { x: 4, y: t + 8, w: w * .61, h: h - t - (Q() ? 170 : sl) }, { snap, pitch: .2 });
}
W.onSize = () => { place_(); frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), btnH = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'click', text });
const grH = (t) => () => look(() => ({ x: GR().x + GR().w / 2, y: GR().y + GR().h / 2 }), t), runH = (k, mv) => () => (A.run ? look(bkP, '잎 조각이 떠오르는 모습을 지켜봐요') : S.r[k][S[k]] === undefined ? btnH(msP, '이 단추를 누르면 시간을 재요') : mv());
const mvL = () => (S.L < 5 && !(cnt('L') >= 3 && !has('L', (v) => v <= 1)) ? H(() => lpP(S.L), brP, '전등을 걸이로 끌어 켜요') : H(() => lpP(S.L - 1), ofP, '전등을 아래로 끌어 내려 꺼요')), mvC = () => (S.C < 3 ? H(spP, bkP, '숟가락을 비커로 끌어요') : btnH(nwP, '새 물로 갈고 다시 시작해요')), mvT = () => H(() => tpP(), tvP, '손잡이를 끌어 온도를 바꿔요');
const MISSIONS = [
  { id: 'run', tab: 'g1', label: '재기', text: '공기를 빼서 가라앉힌 잎 조각이에요. [시간 재기]를 누르고 지켜보세요', ok: () => cnt('L') >= 1, hint: () => (A.run ? look(bkP, '잎 조각을 지켜봐요') : btnH(msP, '이 단추를 누르면 시간을 재요')) },
  { id: 'why', tab: 'g1', label: '떠오른까닭', text: '빛을 받은 잎 조각에 방울이 붙더니 떠올랐어요. 왜 떠올랐을까요? 카드를 끌어 놓아 보세요', ok: () => S.wf === 0, hint: () => look(bkP, '잎 조각에 붙은 방울을 살펴봐요') },
  { id: 'des', tab: 'g1', label: '실험설계', text: '빛의 세기의 영향만 알아보려고 해요. 실험할 때마다 같게 해야 할 것은 무엇일까요?', ok: () => S.de === 2, hint: () => look(bkP, '빛의 세기 말고 광합성에 영향을 줄 수 있는 것을 떠올려 봐요') },
  { id: 'pr1', tab: 'g1', label: '예상1', text: '전등을 많이 켤수록 광합성량은 어떻게 될까요? 예상 카드를 끌어 놓아 보세요', ok: () => S.p1 >= 0, hint: () => look(() => at(0, LY - .3, 0), '전등을 하나씩 더 켜면 어떻게 될지 생각해 봐요') },
  { id: 'l4', tab: 'g1', label: '빛그래프', text: '전등을 끌어 켜거나 끄면서, 1개일 때를 포함해 모두 4번 재어 보세요', ok: l4, hint: () => runH('L', mvL)() },
  { id: 'c1', tab: 'g1', label: '빛결과', text: '빛이 셀수록 광합성량은 어떻게 되나요? 그래프를 보고 카드를 끌어 놓아 보세요', ok: () => S.c1 === 1, hint: grH('점의 높이가 어떻게 달라지는지 봐요') },
  { id: 'salt', tab: 'g2', label: '탄산수소', text: '탄산수소 나트륨을 녹이면 물속에 이산화 탄소가 많아져요. 숟가락을 비커로 끌어 넣어 보세요', ok: () => !!S.sa, hint: () => H(spP, bkP, '숟가락을 비커로 끌어요') },
  { id: 'c4', tab: 'g2', label: 'CO₂그래프', text: '이산화 탄소의 농도만 바꾸어 모두 4번 재어 보세요. 0 %일 때도 재면 견주기 좋아요', ok: () => cnt('C') >= 4, hint: () => runH('C', mvC)() },
  { id: 'c2', tab: 'g2', label: 'CO₂결과', text: '이산화 탄소의 농도가 높을수록 광합성량은 어떻게 되나요? 카드를 끌어 놓아 보세요', ok: () => S.c2 === 2, hint: grH('점의 높이가 어떻게 달라지는지 봐요') },
  { id: 'pr3', tab: 'g3', label: '예상2', text: '물의 온도를 높이면 광합성량은 어떻게 될까요? 예상 카드를 끌어 놓아 보세요', ok: () => S.p3 >= 0, hint: () => look(bkP, '비커를 담근 물의 온도를 바꿀 거예요') },
  { id: 't4', tab: 'g3', label: '온도그래프', text: '온도 손잡이를 끌어 바꾸면서 모두 5번 재어 보세요', ok: () => cnt('T') >= 5, hint: () => runH('T', mvT)() },
  { id: 'hot', tab: 'g3', label: '높은온도', text: '45 ℃나 50 ℃처럼 높은 온도에서도 재어 보세요', ok: () => has('T', (v) => v >= 45), hint: () => (S.T >= 45 ? btnH(msP, '이 단추를 누르면 시간을 재요') : H(() => tpP(), () => tpP(45), '손잡이를 오른쪽으로 끌어요')) },
  { id: 'c3', tab: 'g3', label: '온도결과', text: '온도가 높아지면 광합성량은 어떻게 되나요? 그래프를 보고 카드를 끌어 놓아 보세요', ok: () => S.c3 === 0, hint: grH('가장 높은 점의 오른쪽도 살펴봐요') },
  { id: 'best', tab: 'g4', label: '최고조건', text: `세 가지를 모두 바꿀 수 있어요. 잎 조각 6개가 ${GOAL}분 안에 모두 떠오르는 조건을 찾아보세요`, ok: () => !!S.be && S.be <= GOAL, hint: () => (A.run ? look(bkP, '잎 조각이 떠오르는 모습을 지켜봐요') : look(() => ({ x: GR().x + GR().w / 2, y: GR().y + 60 }), '앞에서 잰 결과를 보고 세 가지 조건을 정해요')) },
  { id: 'farm', tab: 'g4', label: '온실', text: '추운 겨울, 온실의 딸기가 광합성을 잘하게 하려면 어떻게 해야 할까요?', ok: () => S.fm === 1, hint: () => look(bkP, '잎 조각이 빨리 떠오른 조건을 떠올려 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 빛의 세기', name: '빛의 세기와 광합성량' }, { id: 'g2', tab: '2 이산화 탄소', name: '이산화 탄소의 농도와 광합성량' }, { id: 'g3', tab: '3 온도', name: '온도와 광합성량' }, { id: 'g4', tab: '4 알맞은 조건', name: '가장 알맞은 조건 찾기' }];
const shell = new StageShell({
  unit: '22-2-5-1-03', title: '광합성에 영향을 주는 환경요인', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.p1 < 0 ? '' : SHP[S.p1], runs: `빛 ${cnt('L')} · CO₂ ${cnt('C')} · 온도 ${cnt('T')}`, best: S.be ? S.be.toFixed(1) + '분' : '' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, lamps: S.L, bicarbonate: S.C, temperature: S.T, measuring: !!A.run, minutes: +A.tm.toFixed(1), floated: A.rise.filter((v) => v !== null).length, lightRuns: S.r.L, co2Runs: S.r.C, tempRuns: S.r.T, predictLight: S.p1 < 0 ? '' : SHP[S.p1], predictTemp: S.p3 < 0 ? '' : QZ.p3.t[S.p3], bestMinutes: S.be });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; Object.assign(S, STD); if (g === 'g2') S.C = 0; enter(); }
function enter() { W.size(); lab.home(); A = fr(); place_(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', `내 예상은 '${SHP[S.p1] || '없음'}'. 빛이 셀수록 광합성량이 늘다가 어느 세기부터 <b>일정</b>해져요`, '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '이산화 탄소의 농도가 높을수록 광합성량이 늘다가 어느 농도부터 <b>일정</b>해져요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '온도가 높을수록 광합성량이 늘지만, 알맞은 온도보다 높아지면 <b>급격히 줄어요</b>', '다음', () => go('g4'));
  if (S.g === 'g4' && done.g4()) return say('g4', '광합성량은 <b>빛의 세기·이산화 탄소의 농도·온도</b>의 영향을 받아요. 셋이 모두 알맞아야 해요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q], p = qS(); if (Z.a >= 0 && i !== Z.a) { wrong(); hi(tall() ? at(0, 1, 1) : { x: p.x, y: p.y - 76 }, Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); if (q === 'wf') hi(tall() ? at(0, 1, 1) : { x: p.x, y: p.y - 76 }, '산소가 빨리 생길수록 빨리 떠올라요. 걸린 시간이 짧으면 광합성이 활발한 거예요', 5200); }
/** 조건을 바꾸면 잎 조각을 새것으로(가라앉은 상태) */
function sink() { if (A.fin) hi(at(0, 1, 1), '가라앉은 새 잎 조각으로 바꿨어요', 2200); A.tm = 0; A.fin = 0; A.run = 0; A.rise = TH.map(() => null); }
function setK(k, v) { v = clamp(v, RG[k][0], RG[k][1]); if (S[k] === v) return false; S[k] = v; sink(); sound.tap(); return true; }
function start() { if (A.run || Q()) return; sink(); A.run = 1; shell.clearBubbles(); sound.ding(); }
/** 1초에 1.3분, 8분이 지나면 빨리 감기 */
function run(dt) {
  if (!A.run) return; const p = rate(S.L, S.C, S.T); A.tm = Math.min(TMAX, A.tm + dt * (A.tm > 8 ? 4 : 1.3)); live = Math.max(live, .1); TH.forEach((h, i) => { if (A.rise[i] === null && p > 0 && h / p <= A.tm) { A.rise[i] = h / p; sound.tap(); } });
  const all = A.rise.every((v) => v !== null); if (all || A.tm >= TMAX) { A.run = 0; A.fin = 1; const t = all ? A.rise[5] : 0; if (all) A.tm = t; const k = F(); if (k) S.r[k][S[k]] = +t.toFixed(2); else if (t && (!S.be || t < S.be)) S.be = +t.toFixed(2); sound.chime(); const c = A.rise.filter((v) => v !== null).length; hi(at(0, .95, 1), all ? `6개가 모두 떠오르는 데 ${t.toFixed(1)}분 걸렸어요${S.g === 'g4' && t > GOAL ? '. 더 줄여 봐요' : ''}` : c ? `20분 동안 ${c}개만 떠올랐어요` : '20분이 지나도 떠오르지 않았어요', 3600); talk(); push(); }
}

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, bo = (n, p, w, u, d) => (Math.abs(x - p.x) < w && y > p.y - u && y < p.y + d ? { n, x: p.x, y: p.y } : null), L = lab.u; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (A.run || A.pw) return null; const s = slG();
  return o([bx('ms', msP()), useK('C') && bx('nw', nwP()), ...[4, 3, 2, 1, 0].map((i) => bo('l' + i, lpP(i), L * .28, L * .4, L * .4)), bo('sp', spP(), L * .75, L * .45, L * 1.3), useK('T') && x > s.x0 - 26 && x < s.x1 + 26 && Math.abs(y - s.y) < 30 ? { n: 'tp', x: tpP().x, y: s.y } : null]);
}
const no = (p) => { wrong(); hi(p, `지금은 ${NM[F()]}만 바꿔요. 나머지 조건은 같게 해요`, 2600); }, tOf = (x) => { const s = slG(); return clamp(Math.round((x - s.x0) / (s.x1 - s.x0) * 9) * 5 + 5, 5, 50); };
function grab(d) { live = .3; }
function move(d) { live = .3; if (d.n === 'tp') { setK('T', tOf(d.x)); } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''), L = lab.u; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 76 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n === 'ms') { if (still) start(); }
  else if (n === 'nw') { if (still) { if (S.C) { setK('C', 0); hi(bkP(), '탄산수소 나트륨을 녹이지 않은 물이에요', 2200); } else hi({ x: nwP().x, y: nwP().y - 56 }, '이미 0 %예요', 1600); } }
  else if (n[0] === 'l') { const p = lpP(i), on = i < S.L, up = d.y < at(0, LY - 1.1).y && Math.abs(d.x - at(0, 2).x) < L * 2.4; if (!useK('L')) no({ x: p.x, y: p.y - 40 }); else if (still) hi({ x: p.x, y: p.y - 40 }, on ? '아래로 끌어 내리면 꺼져요' : '위쪽 걸이로 끌어 올리면 켜져요', 1800); else if (!on && up) { setK('L', S.L + 1); sound.ding(); } else if (on && !up) setK('L', S.L - 1); }
  else if (n === 'sp') { if (!useK('C')) no({ x: spP().x - 60, y: spP().y - 50 }); else if (Math.abs(d.x - bkP().x) < L * 1.4 && d.y < at(0, .3).y) { if (S.C >= 3) { wrong(); hi(bkP(), '여기서는 3 %까지만 넣어요', 2000); } else salt(); } else hi(spP(), '비커 위로 끌어 넣어요', 1800); }
  talk(); push();
}
function salt() { A.pw = { t: 0 }; sink(); }
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (!A.run && !A.pw) { const k = F(); if (!k) { if (A.fin || S.T === 25) { S.L = 5; S.C = 3; S.T = 35; } start(); } else if (S.r[k][S[k]] === undefined && (k !== 'C' || S.sa || S.C === 0)) start(); else if (k === 'C') { if (S.C >= 3) setK('C', 0); else salt(); } else { const [a, b, s] = RG[k]; let v = S[k]; for (let j = 0; j < 12; j++) { v = v + s * (k === 'T' ? 2 : 1); if (v > b) v = a; if (S.r[k][v] === undefined) break; } setK(k, v); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on = 0) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const e3 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function graph(c) {
  const r = GR(), k = F() || 'L', [a, b, st] = RG[k], x0 = r.x + 52, x1 = r.x + r.w - 24, y0 = r.y + r.h - 50, y1 = r.y + 44, X = (v) => x0 + (v - a) / (b - a) * (x1 - x0), Y = (v) => y0 - v / 2.5 * (y0 - y1); c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 14); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); c.textBaseline = 'middle';
  if (!F()) return goal(c, r); c.fillStyle = COL[k]; c.font = FN(17, 700); c.textAlign = 'left'; c.fillText(`${NM[k]}와 광합성량`.replace('농도와', '농도와'), r.x + 16, r.y + 20); c.textAlign = 'right'; c.fillStyle = '#54655D'; c.font = FN(14, 500); c.fillText('세로: 1분에 떠오른 수(개) · 모형 값', r.x + r.w - 14, r.y + 20);
  c.lineWidth = 1; for (let v = 0; v <= 2; v++) { c.strokeStyle = '#DCE6E1'; c.beginPath(); c.moveTo(x0, Y(v)); c.lineTo(x1, Y(v)); c.stroke(); c.fillStyle = '#54655D'; c.textAlign = 'right'; c.fillText(v, x0 - 10, Y(v)); } c.textAlign = 'center'; for (let v = a; v <= b + 1e-6; v += st) c.fillText(v, X(v), y0 + 15); c.font = FN(14, 600); c.fillText({ L: '전등의 수(개)', C: '탄산수소 나트륨 수용액의 농도(%)', T: '온도(℃)' }[k], (x0 + x1) / 2, y0 + 35);
  c.strokeStyle = '#7C8A83'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, y0); c.lineTo(x1, y0); c.stroke(); if (done[S.g]()) { c.strokeStyle = COL[k]; c.globalAlpha = .45; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 80; i++) { const v = a + (b - a) * i / 80, q = { ...STD, [k]: v }, y = Y(rate(q.L, q.C, q.T) / TH[5] * 6); i ? c.lineTo(X(v), y) : c.moveTo(X(v), y); } c.stroke(); c.globalAlpha = 1; }
  c.setLineDash([5, 6]); c.strokeStyle = '#9DB0A8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(S[k]), y1); c.lineTo(X(S[k]), y0); c.stroke(); c.setLineDash([]); for (const [v, t] of Object.entries(S.r[k])) { c.beginPath(); c.arc(X(+v), Y(yOf(t)), 7.5, 0, 7); c.fillStyle = COL[k]; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
}
function goal(c, r) { const T = tall(), ks = ['L', 'C', 'T'], w = (r.w - 32) / 3; c.fillStyle = '#20312A'; c.font = FN(17, 700); c.textAlign = 'left'; c.fillText('앞에서 잰 결과', r.x + 16, r.y + 20); c.textAlign = 'right'; c.fillStyle = '#1F6F5C'; c.fillText(S.be ? `가장 빠른 기록 ${S.be.toFixed(1)}분` : `목표 ${GOAL}분 안`, r.x + r.w - 16, r.y + 20);
  ks.forEach((k, i) => { const x0 = r.x + 16 + i * w + 8, x1 = x0 + w - 18, y0 = r.y + r.h - 62, y1 = r.y + 48, [a, b] = RG[k], X = (v) => x0 + (v - a) / (b - a) * (x1 - x0), Y = (v) => y0 - v / 2.5 * (y0 - y1); c.strokeStyle = '#7C8A83'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, y0); c.lineTo(x1, y0); c.stroke(); c.setLineDash([5, 5]); c.strokeStyle = '#1F6F5C'; c.beginPath(); c.moveTo(X(S[k]), y1); c.lineTo(X(S[k]), y0); c.stroke(); c.setLineDash([]); c.fillStyle = COL[k]; for (const [v, t] of Object.entries(S.r[k])) { c.beginPath(); c.arc(X(+v), Y(yOf(t)), 5, 0, 7); c.fill(); } c.font = FN(14, 700); c.textAlign = 'center'; c.fillText({ L: '빛의 세기', C: '이산화 탄소', T: '온도' }[k], (x0 + x1) / 2, y0 + 18); c.fillStyle = '#20312A'; c.font = FN(15, 700); c.fillText(UN[k](S[k]), (x0 + x1) / 2, y0 + 40); }); }
function table() { const k = F(), r = GR(), T = tall(); if (!k || Q() || !cnt(k)) return; const e = Object.entries(S.r[k]).map(([v, t]) => [+v, t]).sort((a, b) => a[0] - b[0]), td = (h, s = '') => `<td style="padding:2px ${e.length > 7 ? 4 : 8}px;${s}">${h}</td>`; tag('tb', T ? { x: W.W / 2, y: r.y + r.h + 12 } : { x: r.x + r.w / 2, y: r.y + r.h + 14 }, 'name', `<table style="border-collapse:collapse;font-size:15px;font-weight:600"><tr style="color:${COL[k]}">${td({ L: '전등(개)', C: '농도(%)', T: '온도(℃)' }[k], 'text-align:left')}${e.map(([v]) => td(v)).join('')}</tr><tr>${td('걸린 시간(분)', 'text-align:left')}${e.map(([, t]) => td(t ? t.toFixed(1) : '20+')).join('')}</tr></table>`); }
function sLab(V_, d, dt, idle) {
  const q = Q(), T = tall(), hd = (n) => d && d.n === n, ed = idle && !q && !A.run && !A.pw, p = rate(S.L, S.C, S.T); run(dt); let mv = 0;
  LMP.forEach((g, i) => { const on = i < S.L, h = hd('l' + i) && useK('L'); let x, y, z; if (h) { const k = lab.pick(d.x, d.y, .3); [x, y, z] = [k.x, k.y + .35, .3]; } else [x, y, z] = on ? [LXI(i, S.L), LY + .06, 0] : lp0(i); const f = h ? 40 : 9; if (!g.in) { g.in = 1; g.position.set(x, y, z); } mv += Math.abs(g.position.x - x) + Math.abs(g.position.y - y); g.position.set(damp(g.position.x, x, f, dt), damp(g.position.y, y, f, dt), damp(g.position.z, z, f, dt)); g.u.material.emissiveIntensity = on && !h ? 1.7 : 0; g.L.material.opacity = on && !h ? .1 : 0; g.y.visible = useK('L') && (ed || !!h); }); if (mv > .02) live = Math.max(live, .1);
  const cj = useK('C'), h = hd('sp') && cj, P = A.pw; let x = JX - .1, y = 1.1, z = .1, r = 0; if (P) { P.t += dt; live = Math.max(live, .1); const e = e3(P.t / .4) * (1 - e3((P.t - 1.4) / .5)); x += (0 - x) * e; y += (2.75 - 1.1) * e; r = 1.2 * e3((P.t - .4) / .3) * (1 - e3((P.t - 1.2) / .3)); if (P.t > 1.9) { A.pw = null; S.C = +(S.C + .5).toFixed(1); S.sa = 1; sound.ding(); talk(); push(); } } else if (h) { const k = lab.pick(d.x, d.y, .4); [x, y, z] = [k.x - .7, k.y - .35, .4]; } SPN.position.set(x, y, z); SPN.rotation.z = r; SPN.p.visible = !P || P.t < .75; SPN.y.visible = cj && (ed || !!h);
  PWD.visible = !!P; if (P) { PR.forEach(([a, b, c], i) => { const t = P.t - .65 - c * .35, on = t > 0 && t < 1; O3.position.set(a * .3 + a * t * .8, on ? Math.max(BY + .15, t < .3 ? 2.7 - t * t * 11 : 1.72 - (t - .3) * 1.6) : -9, b * .3 + b * t * .7); O3.scale.setScalar(on ? 1 - t * .8 : .001); O3.updateMatrix(); PWD.setMatrixAt(i, O3.matrix); }); O3.scale.setScalar(1); PWD.instanceMatrix.needsUpdate = true; }
  const top = BY + 1.62; DSC.forEach((g, i) => { const [hx, hz, ro] = g.ho, f = A.rise[i] !== null ? 1 : clamp(p * A.tm / TH[i], 0, 1), u = A.rise[i] !== null ? clamp((A.tm - A.rise[i]) / 1.1 + (A.fin ? 9 : 0), 0, 1) : 0; g.u = damp(g.u || 0, A.rise[i] !== null ? 1 : 0, A.rise[i] !== null ? 3 : 12, dt); if (Math.abs(g.u - (A.rise[i] !== null ? 1 : 0)) > .01) live = Math.max(live, .1); g.position.set(hx * (1 - g.u * .12), BY + .1 + (top - BY - .12) * g.u + (g.u > .9 ? Math.sin(A.t * 1.6 + i) * .012 : 0), hz); g.rotation.set(Math.sin(g.u * 9 + i) * .35 * (1 - g.u) * (g.u > 0 ? 1 : 0), ro + g.u, Math.cos(g.u * 7) * .25 * (1 - g.u) * (g.u > .01 ? 1 : 0)); g.b.forEach((b, k) => { const s = clamp(f * 8 - k, 0, 1); b.scale.setScalar(.012 + s * .034); b.visible = s > .01; }); });
  const k = (S.T - 5) / 45; if (A.ct !== S.T) { A.ct = S.T; BT.color(k < .5 ? mix(0x6FB6EE, 0xA6D6E6, k * 2) : mix(0xA6D6E6, 0xF0A07C, k * 2 - 1)); live = Math.max(live, .2); } ICE.forEach((m, i) => { m.visible = S.T <= 10 && i < (S.T <= 5 ? 6 : 3); }); const h2 = .3 + S.T / 50 * 1.7; TMO.l.scale.y = h2; TMO.l.position.y = h2 / 2;
  if (!q) { tag('bk', at(0, 0, 1.7), 'name', `수용액 ${S.C} % · 수조 ${S.T} ℃`, 4); tag('rk', at(RX, 0, 1), 'name', `LED 전등 <small>${S.L}개 켬</small>`, 6); tag('jr', at(JX, 0, .6), 'name', '탄산수소 나트륨', 6); } if (A.run || A.fin) tag('tm', at(tall() ? -2.7 : -1.95, 2.3, 0), 'pill', `${A.tm.toFixed(1)}분 <small>${A.rise.filter((v) => v !== null).length}/6개 떠오름</small>`, 0);
  table(); const gv = !(q && T && !['c1', 'c2', 'c3'].includes(q[0])); V_.back = (c) => { if (gv) graph(c); if (q) return; btn(c, msP(), A.run ? '재는 중' : '시간 재기', 18, !!A.run); if (useK('C')) btn(c, nwP(), '새 물로 갈기', 17); if (useK('T')) { const s = slG(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 14; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); const gd = c.createLinearGradient(s.x0, 0, s.x1, 0); gd.addColorStop(0, '#4D9BE0'); gd.addColorStop(.5, '#E8C36A'); gd.addColorStop(1, '#D8482E'); c.strokeStyle = gd; c.lineWidth = 7; c.stroke(); c.fillStyle = '#20312A'; c.font = FN(15, 600); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let v = 5; v <= 50; v += 5) if (v !== S.T) c.fillText(v, tpP(v).x, s.y + 28); const k_ = tpP(); c.beginPath(); c.arc(k_.x, k_.y, 17, 0, 7); c.fillStyle = A.run ? '#A9B5AF' : '#F2B138'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#20312A'; c.font = FN(17, 700); c.fillText(S.T + ' ℃', k_.x, s.y + 30); } };
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  frame(); sLab(V_, d, dt, idle); cards(V_, d); kit.end(); W.V = V_; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, lpP, brP, ofP, spP, bkP, msP, nwP, tpP: (v) => tpP(v) } };   // 자동 점검용
