// 암석을 이루는 광물 — ① 조흔색 ② 굳기 ③ 자성·염산 반응 ④ 정체 모를 광물 6가지 알아맞히기 ⑤ 쓰임 (A안, 3D 실험대)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World, INK, SUB as GREY } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, Bubbles, THREE } from '../../lib/lab3d.js';
import { M, PLATE_H, mineral, plate, clips, bottle, dropper } from './minerals.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const G = ['g1', 'g2', 'g3', 'g4', 'g5'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked });
const K6 = ['qz', 'fs', 'bt', 'ca', 'mg', 'hm'], SET = { g1: ['bt', 'mg', 'hm'], g2: ['qz', 'ca'], g3: ['bt', 'mg', 'hm', 'qz', 'ca'], g5: ['qz', 'fs', 'ca', 'mg'] };
const QZ = { g1: { t: ['크기', '가루의 색', '무게'], a: 1, w: ['같은 광물도 크기는 여러 가지예요', '', '같은 광물도 양이 많으면 무거워져요'] }, g2: { t: ['방해석이 더 단단하다', '둘의 굳기는 같다', '석영이 더 단단하다'], a: 2, w: ['어느 쪽에 흠집이 남았나요?', '한쪽에만 흠집이 남았어요', ''] } };
const USE = { qz: '유리의 원료', fs: '도자기의 원료', ca: '시멘트의 원료', mg: '철의 원료' }, UO = ['ca', 'mg', 'qz', 'fs'], NO = ['bt', 'qz', 'hm', 'fs', 'mg', 'ca'];
const shuf = () => { const a = K6.slice(); for (let i = 5; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fresh = () => ({ g: 'g1', s1: {}, q1: -1, s2: [], q2: -1, m3: {}, a3: {}, od: shuf(), r: {}, sc: [], nm: {}, us: {} });
/* s1: ①에서 긁은 광물, s2: ② 긁은 기록 [긁은 것, 긁힌 쪽], m3·a3: ③ 클립·염산, od·r·sc·nm: ④ 놓은 차례·기록·긁기·이름, us: ⑤ */
let S = fresh(), spoken = '', rub = 0, hov = 0, last = null, snd = 0, act = { drop: 0, on: null, fz: 0, fk: null }, live = 0;
const UH = { mg: '클립을 끌어당기던 광물에는 어떤 금속이 들어 있을까요?', ca: '석회암은 이 광물이 많이 모인 암석이에요. 석회암으로 무엇을 만들까요?', qz: '강이나 바닷가의 모래에는 이 광물이 많아요. 모래를 녹이면 무엇이 될까요?', fs: '이 광물이 변하면 고운 흙이 돼요. 흙을 구우면 무엇이 될까요?' };
const wrong = () => sound.softLow(), keys = () => (S.g === 'g4' ? S.od : SET[S.g]), L4 = (k) => 'ABCDEF'[S.od.indexOf(k)], nm = (k) => (S.g === 'g4' ? (S.nm[k] ? M[k].n : L4(k)) : M[k].n), all = (o, l) => l.every((k) => o[k]);
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xAC00 ? ((c - 0xAC00) % 28 ? a : b) : 'FLMNR'.includes(w) ? a : b); };
const softer = (a, b) => (M[a].H === M[b].H ? null : M[a].H > M[b].H ? b : a);

/* ───────── 3D ───────── */
const mk6 = (c) => { const o = {}; K6.forEach((k) => { const m = lab.add(mineral(k, c)); m.p = new THREE.Vector3(); m.fresh = true; m.visible = false; o[k] = m; }); return o; }, S1 = mk6(false), S4 = mk6(true); let SP = S1; const topOf = (k) => (S.g === 'g4' ? .5 : M[k].top);
const PL = lab.add(plate(3.4, 1.35)), PS = lab.add(plate(2.1, 1.1)), CL = lab.add(clips()), BT = lab.add(bottle()), DR = lab.add(dropper()), BU = lab.add(new Bubbles(60, .3)), dropM = lab.add(new THREE.Mesh(new THREE.SphereGeometry(.035, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xDDEFDF, transparent: true, opacity: .9, roughness: .05 }))); dropM.renderOrder = 9; DR.p = new THREE.Vector3();
const TS = +new URLSearchParams(location.search).get('ts') || 1;   // 자동 점검용 빠르기
const stick = Array(CL.n).fill(0);

/* ───────── 자리(책상 위 x, z) ───────── */
const tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const home = (k) => { const l = keys(), i = l.indexOf(k), n = l.length; if (S.g === 'g4') return tall() ? { x: (i % 3 - 1) * 1.9, z: i < 3 ? .8 : 2.7 } : { x: (i - 2.5) * 1.32, z: 1.75 }; if (S.g === 'g2') return { x: i ? 1.1 : -1.1, z: .6 }; if (S.g === 'g3') return tall() ? (i < 3 ? { x: (i - 1) * 1.6, z: .9 } : { x: i === 3 ? -.9 : .9, z: 2.8 }) : { x: (i - 2) * 1.5, z: 1.6 }; if (S.g === 'g5') return tall() ? { x: i % 2 ? 1.2 : -1.2, z: i < 2 ? -.2 : 2 } : { x: (i - 1.5) * 1.9, z: .5 }; return { x: (i - (n - 1) / 2) * 1.5, z: 1.7 }; };
const pl = () => (S.g === 'g1' ? { m: PL, x: 0, z: -.1 } : S.g === 'g4' ? { m: PS, x: tall() ? -1.75 : -2.3, z: -.75 } : null), clp = () => (S.g === 'g3' ? { x: tall() ? -1.2 : -1.7, z: -.6 } : S.g === 'g4' ? { x: tall() ? .35 : .55, z: -.75 } : null), bt = () => (S.g === 'g3' ? { x: tall() ? 1.3 : 1.7, z: -.6 } : S.g === 'g4' ? { x: tall() ? 1.95 : 2.55, z: -.75 } : null);
const ground = (x, y, h) => { lab.pick(x, y, 0); const r = lab.ray.ray, t = (h - r.origin.y) / r.direction.y; return { x: r.origin.x + r.direction.x * t, z: r.origin.z + r.direction.z * t }; };
const mP = (k) => { const h = home(k); return at(h.x, .3, h.z); }, dP = () => { const b = bt() || { x: 0, z: 0 }; return at(b.x, 1.5, b.z); }, clP = () => { const c = clp() || { x: 0, z: 0 }; return at(c.x, .2, c.z); }, plP = (u = 0, v = 0) => { const p = pl() || { m: PL, x: 0, z: 0 }; return at(p.x + u * p.m.w * .4, .4, p.z + v * p.m.d * .35); };
const qH = (i) => { const w = tall() ? 440 : 250; return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 18), y: W.H - 44, w, h: 56 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 84 } : { ...qH(1), y: qH(1).y - 74 });
const nH = (i) => (tall() ? { x: W.W / 2 + (i % 3 - 1) * 170, y: W.H - 116 + Math.floor(i / 3) * 64, w: 150, h: 52 } : { x: W.W * .845 + (i % 2 - .5) * 152, y: W.H - 176 + Math.floor(i / 2) * 62, w: 140, h: 52 }), uH = (i) => (tall() ? { x: W.W / 2 + (i % 2 - .5) * 250, y: W.H - 140 + Math.floor(i / 2) * 72, w: 230, h: 56 } : { x: W.W / 2 + (i - 1.5) * 226, y: W.H - 56, w: 208, h: 56 });
const asked = () => (S.g === 'g1' ? all(S.s1, SET.g1) : S.g === 'g2' ? S.s2.length > 0 : false), qk = () => (S.g === 'g1' ? 'q1' : 'q2');
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, o = { snap, pitch: tall() ? (S.g === 'g4' ? .88 : .72) : .54 }, F = (f, r) => lab.frame(f, r, o);
  if (S.g === 'g1') F({ x: 0, y: .3, z: .7, w: 5.2, h: 2.9 }, tall() ? { x: 10, y: t, w: w - 20, h: h - t - 330 } : { x: 10, y: t, w: w - 20, h: h - t - 185 });
  if (S.g === 'g2') F({ x: 0, y: .3, z: .6, w: 3.9, h: 2 }, tall() ? { x: 10, y: t, w: w - 20, h: h - t - 330 } : { x: 10, y: t, w: w - 20, h: h - t - 140 });
  if (S.g === 'g3') F(tall() ? { x: 0, y: .4, z: .9, w: 5.2, h: 5.2 } : { x: 0, y: .4, z: .5, w: 8, h: 3.4 }, { x: 10, y: t, w: w - 20, h: h - t - 60 });
  if (S.g === 'g4') F(tall() ? { x: 0, y: .3, z: .95, w: 6.2, h: 4.5 } : { x: 0, y: .4, z: .5, w: 8.7, h: 4.2 }, tall() ? { x: 6, y: t - 10, w: w - 12, h: h - t - 398 } : { x: 6, y: t, w: w * .69, h: h - t - 16 });
  if (S.g === 'g5') F(tall() ? { x: 0, y: .3, z: .9, w: 5, h: 4.6 } : { x: 0, y: .3, z: .5, w: 7.6, h: 2.6 }, { x: 10, y: t, w: w - 20, h: h - t - (tall() ? 200 : 110) });
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const next1 = () => SET.g1.find((k) => !S.s1[k]) || 'bt', nid = () => S.od.find((k) => !S.nm[k]) || S.od[0];
const MISSIONS = [
  { id: 'streak', tab: 'g1', label: '조흔판긁기', text: '세 광물은 모두 검게 보여요. 조흔판에 문질러 가루의 색을 비교해 보세요', ok: () => all(S.s1, SET.g1), hint: () => H(() => mP(next1()), () => plP(.5), '광물을 조흔판 위로 끌고, 누른 채 이리저리 문질러요') },
  { id: 'tell', tab: 'g1', label: '구별특성', text: '겉보기 색이 비슷한 광물은 무엇으로 구별하면 좋을까요? 카드를 놓아 보세요', ok: () => S.q1 === QZ.g1.a, hint: () => look(() => plP(), '조흔판에서 세 광물의 무엇이 달랐나요?') },
  { id: 'rub', tab: 'g2', label: '서로긁기', text: '석영과 방해석은 둘 다 투명해요. 하나를 끌어 다른 하나에 대고 문질러 보세요', ok: () => S.s2.length > 0, hint: () => H(() => mP('qz'), () => mP('ca'), '한 광물을 다른 광물 위로 끌고, 누른 채 이리저리 문질러요') },
  { id: 'hard', tab: 'g2', label: '굳기비교', text: '두 광물의 굳기를 비교하면 어떨까요? 카드를 놓아 보세요', ok: () => S.q2 === QZ.g2.a, hint: () => look(() => ({ x: (mP('qz').x + mP('ca').x) / 2, y: mP('ca').y }), '두 광물 가운데 흠집이 남은 것은 어느 쪽인가요?') },
  { id: 'magnet', tab: 'g3', label: '자성찾기', text: '클립을 끌어당기는 광물이 있어요. 광물을 클립 접시로 끌어 찾아보세요', ok: () => !!S.m3.mg, hint: () => H(() => mP(SET.g3.find((k) => !S.m3[k])), clP, '광물을 하나씩 클립 위로 끌어 봐요') },
  { id: 'acid', tab: 'g3', label: '염산반응', text: '묽은 염산을 떨어뜨리면 거품이 생기는 광물이 있어요. 스포이트를 끌어 찾아보세요', ok: () => !!S.a3.ca, hint: () => H(dP, () => mP(['qz', 'bt', 'mg', 'hm', 'ca'].find((k) => !S.a3[k])), '스포이트를 광물 위로 끌고 잠깐 기다려요') },
  { id: 'find', tab: 'g4', label: '광물알아내기', text: '이름을 모르는 광물 6개예요. 실험으로 특성을 알아내고 이름 카드를 붙여 보세요', ok: () => all(S.nm, K6), hint: () => { const k = nid(), r = S.r[k] || {}; return !r.st ? H(() => mP(k), () => plP(.4), '조흔판에 문질러 조흔색부터 알아봐요') : r.mg === undefined ? H(() => mP(k), clP, '클립을 끌어당기는지도 확인해요') : r.ac === undefined ? H(dP, () => mP(k), '묽은 염산도 떨어뜨려 봐요') : look(() => mP(k), '색과 기록표를 앞 실험과 견주어 이름을 떠올려 봐요'); } },
  { id: 'use', tab: 'g5', label: '광물의쓰임', text: '광물은 어디에 쓰일까요? 카드를 알맞은 광물에 놓아 보세요', ok: () => all(S.us, SET.g5), hint: () => { const k = ['mg', 'ca', 'qz', 'fs'].find((q) => !S.us[q]) || 'mg'; return look(() => mP(k), UH[k]); } },
];
const GROUPS = [{ id: 'g1', tab: '1 조흔색', name: '색과 조흔색' }, { id: 'g2', tab: '2 굳기', name: '굳기' }, { id: 'g3', tab: '3 자성·염산', name: '자성과 염산 반응' }, { id: 'g4', tab: '4 알아맞히기', name: '광물 알아맞히기' }, { id: 'g5', tab: '5 쓰임', name: '광물의 쓰임' }];
const shell = new StageShell({
  unit: '22-2-2-2-01', title: '암석을 이루는 광물', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ identified: K6.filter((k) => S.nm[k]).length + '/6', tests: K6.reduce((n, k) => n + Object.keys(S.r[k] || {}).length, 0) + S.sc.length, uses: SET.g5.filter((k) => S.us[k]).length + '/4' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, streaks: Object.keys(S.s1).map((k) => `${M[k].n}:${M[k].stn}`).join(', '), scratched: S.s2.map((e) => M[e[1]].n).join(', '), magnetTried: Object.keys(S.m3).length, acidTried: Object.keys(S.a3).length, magnetic: S.m3.mg ? '자철석' : '', acidReacts: S.a3.ca ? '방해석' : '', testsUsed: K6.reduce((n, k) => n + Object.keys(S.r[k] || {}).length, 0) + S.sc.length, identified: K6.filter((k) => S.nm[k]).map((k) => M[k].n).join(', '), uses: SET.g5.filter((k) => S.us[k]).length });
  lab.touch(600); shell.check();
}
const KEYS = { g1: ['s1', 'q1'], g2: ['s2', 'q2'], g3: ['m3', 'a3'], g4: ['od', 'r', 'sc', 'nm'], g5: ['us'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  W.size(); lab.home(); frame(true); ['q1', 'q2'].forEach((q, i) => { if (S[q] !== QZ[G[i]].a) S[q] = -1; }); spoken = ''; rub = hov = 0; act = { drop: 0, on: null, fz: 0, fk: null }; stick.fill(0); K6.forEach((k) => { S1[k].visible = S4[k].visible = false; }); SP = S.g === 'g4' ? S4 : S1; K6.forEach((k) => { SP[k].fresh = true; }); DR.fresh = true; PL.clear(); PS.clear();
  if (S.g === 'g1') SET.g1.forEach((k, i) => { if (S.s1[k]) demo(PL, i, k, 3); }); if (S.g === 'g4') S.od.forEach((k, i) => { if (S.r[k] && S.r[k].st) demo(PS, i, k, 6); });
  shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
/** 저장된 기록을 다시 열 때 조흔판에 가루 자국을 그려 둠 */
function demo(p, i, k, n) { const x = ((i + .5) / n - .5) * p.w * .86; p.mark(x, -p.d * .3, x + p.w * .06, p.d * .3, M[k].st); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.q1 === QZ.g1.a) return say('g1', '광물 가루의 색을 <b>조흔색</b>이라고 해요. 겉보기 색이 비슷해도 조흔색은 다를 수 있어요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.q2 === QZ.g2.a) return say('g2', '광물의 단단한 정도를 <b>굳기</b>라고 해요. 서로 긁으면 <b>무른 쪽</b>에 흠집이 나요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.m3.mg && S.a3.ca) return say('g3', '자철석은 쇠붙이를 끌어당기는 <b>자성</b>이 있고, 방해석은 <b>묽은 염산과 반응</b>해 거품이 생겨요', '다음', () => go('g4'));
  if (S.g === 'g4' && all(S.nm, K6)) return say('g4', '색, 조흔색, 굳기, 자성, 염산 반응 같은 <b>광물의 특성</b>으로 광물을 구별할 수 있어요', '다음', () => go('g5'), '다시 섞기', () => { const f = fresh(); KEYS.g4.forEach((k) => { S[k] = f[k]; }); enter(); });
  if (S.g === 'g5' && all(S.us, SET.g5)) return say('g5', '광물은 암석을 이루는 알갱이이면서, 유리·도자기·시멘트·금속을 만드는 소중한 <b>자원</b>이에요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 2800) => { shell.clearBubbles(); shell.bubble(p.x, Math.max(p.y, W.top + 60), t, ms); }, above = (k) => { const h = home(k); return at(h.x, 1.25, h.z); };

/* ───────── 실험 결과 ───────── */
const rec = (k, f, v) => { (S.r[k] = S.r[k] || {})[f] = v; };
function didStreak(k) { const m = M[k], p = plP(0, -1.6); if (S.g === 'g1') { if (S.s1[k]) return; S.s1[k] = 1; } else { if ((S.r[k] || {}).st) return; rec(k, 'st', 1); } sound.ding(); hi(p, m.st ? `${nm(k)} 가루는 <b>${m.stn}</b>이에요` : `가루가 묻지 않고 조흔판이 긁혔어요. 조흔판보다 단단해요`, 2400); talk(); push(); }
function didScratch(a, b) {
  const s = softer(a, b), dup = (l) => l.some((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)); if (S.g === 'g2') { if (!dup(S.s2)) S.s2.push([a, s]); } else if (!dup(S.sc)) S.sc.push([a, b, s]);
  sound.ding(); hi(above(b), !s ? '흠집이 뚜렷하지 않아요. 굳기가 비슷한가 봐요' : s === b ? `${nm(b)}에 흠집이 생겼어요` : `${jo(nm(b), '은', '는')} 멀쩡하고 ${nm(a)}에 흠집이 생겼어요`, 2600); talk(); push();
}
function didClip(k) { const g3 = S.g === 'g3', o = g3 ? S.m3 : S.r[k] || {}; if (g3 ? o[k] : o.mg !== undefined) return; if (g3) S.m3[k] = 1; else rec(k, 'mg', M[k].mag ? 1 : 0); const p = clP(); if (M[k].mag) { sound.chime(); hi({ x: p.x, y: p.y - lab.u * 1.6 }, '클립이 달라붙었어요!', 2200); } else { sound.soft(); hi({ x: p.x, y: p.y - lab.u * 1.6 }, '클립이 붙지 않아요', 1500); } talk(); push(); }
function didAcid(k) { const g3 = S.g === 'g3', o = g3 ? S.a3 : S.r[k] || {}, first = g3 ? !o[k] : o.ac === undefined; if (first) { if (g3) S.a3[k] = 1; else rec(k, 'ac', M[k].acid ? 1 : 0); } if (M[k].acid) { act.fz = 3.5; act.fk = k; } if (!first) return; if (M[k].acid) { sound.chime(); hi(above(k), '거품이 생겨요!', 2200); } else { sound.soft(); hi(above(k), '아무 변화가 없어요', 1500); } talk(); push(); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), R = Math.max(40, lab.u * .6);
  if (S.g === 'g1' || S.g === 'g2') if (asked() && S[qk()] !== QZ[S.g].a) for (let i = 0; i < 3; i++) { const r = box('q' + i, qH(i)); if (r) return r; }
  if (S.g === 'g4') for (let i = 0; i < 6; i++) if (!S.nm[NO[i]]) { const r = box('n' + i, nH(i)); if (r) return r; }
  if (S.g === 'g5') { for (let i = 0; i < 4; i++) if (!S.us[UO[i]]) { const r = box('u' + i, uH(i)); if (r) return r; } return null; }
  if (bt()) { const r = it('dr', dP(), Math.max(44, lab.u * .7)); if (r) return r; }
  let b = null, bd = R; keys().forEach((k) => { const p = mP(k), q = Math.hypot(x - p.x, y - p.y); if (q < bd) { bd = q; b = { n: 'm' + k, x: p.x, y: p.y }; } }); return b;
}
function move() { live = .3; }
const nearM = (x, z, r, not) => { let b = null, m = r; keys().forEach((k) => { if (k === not) return; const h = home(k), q = Math.hypot(h.x - x, h.z - z); if (q < m) { m = q; b = k; } }); return b; };
const cardOn = (d) => { let b = null, m = Math.max(80, lab.u * .75); keys().forEach((k) => { const q = LEN(d, mP(k)); if (q < m) { m = q; b = k; } }); return b; };
function drop(d, cancel) {
  rub = hov = 0; last = null; act.on = null; if (cancel) return; const n = d.n, i = +n[1];
  if (n[0] === 'q') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); }
  if (n[0] === 'n') { const k = cardOn(d); if (k && !S.nm[k]) name(NO[i], k); }
  if (n[0] === 'u') { const k = cardOn(d); if (k && !S.us[k]) use(UO[i], k); }
  talk(); push();
}
function quiz(i) { const Q = QZ[S.g]; if (i === Q.a) { S[qk()] = i; shell.clearBubbles(); sound.chime(); } else { wrong(); const q = qS(); hi({ x: q.x, y: q.y - 84 }, Q.w[i]); } }
const WHY = { qz: '석영이라면 투명하고, 조흔판보다 단단해야 해요', fs: '장석이라면 속이 비치지 않고, 묽은 염산에 변화가 없어야 해요', bt: '흑운모라면 검게 보이고 조흔색은 흰색이어야 해요', ca: '방해석이라면 묽은 염산에 거품이 생겨야 해요', mg: '자철석이라면 클립을 끌어당겨야 해요', hm: '적철석이라면 조흔색이 붉은색이어야 해요' };
const tried = (k) => Object.keys(S.r[k] || {}).length + (S.sc.some((e) => e[0] === k || e[1] === k) ? 1 : 0);
function name(c, k) { if (tried(k) < 2) { wrong(); hi(above(k), tried(k) ? `${jo(L4(k), '을', '를')} 한 가지만 실험했어요. 하나 더 해 봐요` : `${jo(L4(k), '은', '는')} 아직 실험하지 않았어요. 특성부터 알아봐요`); } else if (c === k) { S.nm[k] = 1; sound.ding(); } else { wrong(); hi(above(k), WHY[c], 3200); } }
function use(c, k) { if (c === k) { S.us[k] = 1; sound.ding(); } else { wrong(); hi(above(k), { qz: '유리는 석영이 많은 모래를 녹여 만들어요', fs: '도자기를 만드는 고운 흙은 장석이 변해서 생겨요', ca: '시멘트는 방해석이 많은 석회암으로 만들어요', mg: '철이 들어 있어 클립을 끌어당기던 광물은 무엇이었나요?' }[c]); } }
function key() {
  const nx = (k, n) => (key[k] = ((key[k] ?? -1) + 1) % n), mk = (p, k) => demo(p, keys().indexOf(k), k, keys().length);
  if (S.g === 'g1' && !asked()) { const k = next1(); mk(PL, k); didStreak(k); } else if (S.g === 'g2' && !asked()) didScratch('qz', 'ca'); else if (S.g === 'g1' || S.g === 'g2') { if (S[qk()] !== QZ[S.g].a) quiz(nx('q', 3)); }
  else if (S.g === 'g3') { const a = SET.g3.find((k) => !S.m3[k]), b = SET.g3.slice().reverse().find((k) => !S.a3[k]); if (!S.m3.mg) didClip(a); else if (b) didAcid(b); }
  else if (S.g === 'g4') { const k = S.od.find((q) => !S.nm[q]); if (k) { const r = S.r[k] || {}; if (!r.st) { mk(PS, k); didStreak(k); } else if (r.mg === undefined) didClip(k); else if (r.ac === undefined) didAcid(k); else { const f = NO.filter((q) => !S.nm[q]); name(f[nx('n', f.length)], k); } } }
  else { const k = SET.g5.find((q) => !S.us[q]), f = UO.filter((q) => !S.us[q]); if (k) use(f[nx('u', f.length)], k); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, x, y, z, cls, t, dy = 0) => { const p = at(x, y, z); kit.label(id, p.x, p.y + dy, cls, t); };
W.onTick = (dt) => {
  dt *= TS;
  const V = { tools: [], rings: [] }; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); bench(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0);
};
function bench(V, d, dt) {
  const ks = keys(), g4 = S.g === 'g4', P = pl(), C = clp(), B = bt(), hk = d && d.n[0] === 'm' ? d.n.slice(1) : null, idle = !shell.locked, dmp = (o, x, y, z, r) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { const q = Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z); if (q > .002) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
  PL.visible = S.g === 'g1'; PS.visible = g4; CL.visible = !!C; BT.visible = DR.visible = !!B; if (P) P.m.position.set(P.x, 0, P.z); if (C) CL.position.set(C.x, 0, C.z); if (B) BT.position.set(B.x, 0, B.z);
  let on = null, tgt = null;
  if (hk) {   // 광물을 들고 있음: 아래에 무엇이 있는지에 따라 문지르기·클립
    const q = ground(d.x, d.y, .5), hit = P && Math.abs(q.x - P.x) < P.m.w / 2 + .15 && Math.abs(q.z - P.z) < P.m.d / 2 + .1, t = !hit && S.g !== 'g1' && S.g !== 'g3' ? nearM(q.x, q.z, .52, hk) : null, c = !hit && !t && C && Math.hypot(q.x - C.x, q.z - C.z) < .75; let y = .62;
    if (hit) { on = 'p'; y = .13; } else if (t) { on = 't' + t; tgt = t; y = topOf(t) - .02; } else if (c) { on = 'c'; y = .42; }
    if (on !== act.on) { act.on = on; rub = hov = 0; last = null; }
    if (on === 'p' || tgt) { const l = last; last = { x: q.x, z: q.z }; if (l) { const s = Math.hypot(q.x - l.x, q.z - l.z); if (s > .004) { rub += s; if (on === 'p') P.m.mark(l.x - P.x, l.z - P.z, q.x - P.x, q.z - P.z, M[hk].st); if (lab.t - snd > .13) { snd = lab.t; sound.tap(); } } } if (rub > (tgt || g4 ? .9 : 1.4)) { rub = -99; if (tgt) didScratch(hk, tgt); else didStreak(hk); } }
    if (on === 'c') { hov += dt; if (hov > .45) { hov = -99; didClip(hk); } }
    dmp(SP[hk], q.x, y, q.z, 26);
  }
  const hard = S.g === 'g2' ? S.s2.map((e) => e[1]) : g4 ? S.sc.map((e) => e[2]) : [], canM = idle && !d && S.g !== 'g5' && !(S.g === 'g1' && asked()) && !(S.g === 'g2' && asked());
  K6.forEach((k) => { const m = SP[k], v = ks.includes(k); m.visible = v; if (!v) return; const h = home(k); if (k !== hk) dmp(m, h.x, 0, h.z, 11); m.shade.visible = m.p.y < .05; m.scr.visible = hard.includes(k); m.ring.visible = canM && !(g4 && S.nm[k]) && !(S.g === 'g1' && S.s1[k]) && !(S.g === 'g3' && S.m3.mg); });
  /* 클립 */
  if (C) { const mg = SP.mg, near = hk === 'mg' && on === 'c' && hov !== 0; for (let i = 0; i < CL.n; i++) { const u = CL.c.u[i], a = i * 2.4, r = Math.sqrt((i + .5) / CL.n) * .46, g0 = hk === 'mg' && (near || stick[i] > .5) && i < 9 ? 1 : 0; const o = stick[i]; stick[i] = clamp(o + (g0 ? dt * (3 + u[3] * 3) : -dt * 4), 0, 1); if (stick[i] !== o) live = Math.max(live, .15); const e = stick[i] * stick[i], x0 = Math.cos(a) * r, z0 = Math.sin(a) * r, y0 = .05 + (i % 3) * .03, b = i * 2.1, x1 = mg.p.x - C.x + Math.cos(b) * .3, z1 = mg.p.z - C.z + Math.sin(b) * .26, y1 = mg.p.y + .02 - (i % 3) * .1; CL.c.at(i, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, z0 + (z1 - z0) * e, 1.25); } CL.c.flush(); }
  /* 스포이트 */
  dropM.visible = false; if (B) {
    const h = kit.held('dr'); let t = null; if (h) { const q = ground(d.x, d.y + lab.u * .3, .5); [.3, 0, .6].forEach((f) => { const e = ground(d.x, d.y + lab.u * f, .3); t = t || nearM(e.x, e.z, .55); }); const p = t ? home(t) : q; dmp(DR, p.x, (t ? topOf(t) : .5) + .5, p.z, 20); if (t !== act.dk) { act.dk = t; hov = 0; } if (t) { hov += dt; const f = (hov * 1.5) % 1; if (hov > .15 && hov < 2) { dropM.visible = true; dropM.position.set(p.x, topOf(t) + .5 - f * f * .5, p.z); } if (hov > .75 && act.did !== t) { act.did = t; didAcid(t); } } else act.did = null; } else { act.dk = act.did = null; dmp(DR, B.x, .28, B.z, 11); }
    DR.ring.visible = idle && !d && !(S.g === 'g3' && !S.m3.mg);
  }
  act.fz = Math.max(0, act.fz - dt); if (act.fz > 0 && act.fk && ks.includes(act.fk)) { live = .2; const h = home(act.fk); BU.position.set(h.x, topOf(act.fk) - .03, h.z); BU.tick(dt * .8, Math.min(1, act.fz), .34); } else BU.visible = false;
  labels(V, d, ks, hk, g4, P, C, B);
}
function labels(V, d, ks, hk, g4, P, C, B) {
  ks.forEach((k) => { if (k === hk) return; const h = home(k), r = S.g === 'g1' && S.s1[k] ? `<b>${M[k].n}</b><br><small>${S.q1 === QZ.g1.a ? '조흔색' : '가루 색'} ${M[k].stn}</small>` : S.g === 'g3' ? `<b>${M[k].n}</b>` + ((k === 'mg' && S.m3.mg) ? '<br><small>자성 있음</small>' : (k === 'ca' && S.a3.ca) ? '<br><small>염산에 거품</small>' : '') : S.g === 'g5' ? `<b>${M[k].n}</b>${S.us[k] ? `<br><small>${USE[k]}</small>` : ''}` : g4 ? (S.nm[k] ? `<b>${M[k].n}</b>` : `<b>&nbsp;${L4(k)}&nbsp;</b>`) : `<b>${M[k].n}</b>`; tag('m' + k, h.x, 0, h.z + .55, g4 && !S.nm[k] ? 'pill' : 'name', r, 4); });
  if (P && act.on !== 'p') tag('pl', P.x, .1, P.z - P.m.d / 2, 'name', '조흔판', -34); if (C && act.on !== 'c') tag('cl', C.x, .1, C.z - .8, 'name', '클립', -30); if (B && !kit.held('dr')) tag('bt', B.x + .62, .75, B.z, 'name', '스포이트', -10);
  if (S.g === 'g1' || S.g === 'g2') { const Q = QZ[S.g], i = d && d.n[0] === 'q' ? +d.n[1] : -1, a = S[qk()] === Q.a; if (asked() && !(HS() && !a)) V.back = (c) => { if (a) card(W, c, qS(), Q.t[Q.a], true); else { slot(c, qS(), i >= 0); Q.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); } }; else if (!d) kit.note(S.g === 'g1' ? '빈 곳을 끌면 돌려 보고, 두 번 누르면 처음 각도로 돌아와요' : ''); if (i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Q.t[i]); }
  if (S.g === 'g3' && !d) kit.note('실제로 묽은 염산을 쓸 때는 보안경과 장갑을 껴요');
  if (S.g === 'g5') { const i = d && d.n[0] === 'u' ? +d.n[1] : -1; V.back = (c) => UO.forEach((k, j) => { if (!S.us[k] && j !== i) card(W, c, uH(j), USE[k]); }); if (i >= 0) V.front = (c) => card(W, c, { ...uH(0), x: d.x, y: d.y }, USE[UO[i]]); }
  if (g4) { const i = d && d.n[0] === 'n' ? +d.n[1] : -1; V.back = (c) => { table(c); NO.forEach((k, j) => { if (!S.nm[k] && j !== i) card(W, c, nH(j), M[k].n); }); }; if (i >= 0) V.front = (c) => card(W, c, { ...nH(0), x: d.x, y: d.y }, M[NO[i]].n); }
}
const COL = { qz: '투명', ca: '투명', fs: '분홍색', bt: '검은색', mg: '검은색', hm: '검은색' };
/** ④ 관찰 기록표 */
function table(c) {
  const w = tall() ? W.W - 60 : Math.min(400, W.W * .3), x = tall() ? 30 : W.W - w - 16, rh = tall() ? 29 : Math.min(38, (W.H - W.top - 260) / 7), y = tall() ? W.H - 150 - rh * 7 - 12 : W.top + 14, cw = [.09, .17, .17, .16, .18, .23].map((v) => v * w);
  c.fillStyle = 'rgba(255,255,255,.94)'; c.beginPath(); c.roundRect(x, y, w, rh * 7 + 8, 16); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle';
  const row = (j, l, b) => { let q = x; l.forEach((t, i) => { c.font = W.font(j ? 15 : 14, b || !i ? 700 : 500); c.fillStyle = j ? INK : GREY; c.fillText(t, q + cw[i] / 2, y + 4 + rh * (j + .5), cw[i] - 4); q += cw[i]; }); c.strokeStyle = 'rgba(32,49,42,.13)'; c.lineWidth = 1; if (j < 6) { c.beginPath(); c.moveTo(x + 10, y + 4 + rh * (j + 1)); c.lineTo(x + w - 10, y + 4 + rh * (j + 1)); c.stroke(); } };
  row(0, ['', '색', '조흔색', '클립', '염산', '서로 긁기'], true); S.od.forEach((k, j) => { const r = S.r[k] || {}, s = S.sc.filter((e) => e[0] === k || e[1] === k).map((e) => { const o = e[0] === k ? e[1] : e[0]; return !e[2] ? `${jo(L4(o), '과', '와')} 비슷` : `${L4(o)}보다 ${e[2] === k ? '무름' : '단단'}`; }).slice(-1)[0]; row(j + 1, [L4(k), COL[k], r.st ? (M[k].st ? M[k].stn : '안 묻음') : '–', r.mg === undefined ? '–' : r.mg ? '붙음' : '안 붙음', r.ac === undefined ? '–' : r.ac ? '거품' : '변화 없음', s || '–']); });
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, NO, UO, PLATE_H, PL, PS, lab, pos: { mP, dP, clP, plP, qH, qS, nH, uH } };   // 자동 점검용
