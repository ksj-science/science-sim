// 온도와 입자 운동 — ① 잉크 ② 입자 ③ 생활 속 예 ④ 도전 보온병 (A안: 끌어서 조작)
import { run } from '../../lib/stage-run.js';
import { StageShell, sound } from '../../lib/stage-shell.js';
import { clamp } from '../../lib/utils.js';
import { World, Water } from '../../lib/heat-world.js';
import { Bench } from '../../lib/bench3d.js';
import { heat3d } from '../../lib/heat3d.js';

const $ = (id) => document.getElementById(id), G = ['g1', 'g2', 'g3', 'g4'];
const W = new World($('scene')), cv = $('scene');
const T1 = [10, 60];                                             // 잉크 실험의 물 온도(℃)
const OBJ = { cold: ['얼음물', 2, 'iced'], bath: ['목욕물', 40, 'bath'], tea: ['뜨거운 차', 85, 'tea'] };
const WANT = ['bath', 'tea', 'cold'];                             // 돋보기 세 개의 순서
const CUP = { a: 5, b: 45, c: 90 };                              // 수수께끼 컵의 온도(℃)
const PRED = ['찬물', '비슷해요', '뜨거운 물'];
const water = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => new Water(i)), WT = { g2: [0, 1], bath: 2, tea: 3, cold: 4, a: 5, b: 6, c: 7, sh: 8 };
const INK_END = 7;

const fresh = () => ({ g: 'g1', pred: -1, ink: -1, T: [10, 60], heat: false, cool: false, same: false, put: {}, part: 'match', order: ['b', 'c', 'a'], sorted: false, sh: 20 });
let S = fresh(), drag = null, pull = 0, miss = 0, flaskY = 0, anim = null, spoken = '';

const B = new Bench($('gl'), W, { busy: () => !!drag || shell.locked }); heat3d(B, W);

/* ───────── 자리 ───────── */
const tall = () => W.tall;
const flagHome = () => ({ x: W.W / 2, y: W.ty + (W.H - W.ty) * (tall() ? .62 : .5) });
const flagSpot = (i) => { const t = W.tank[0]; return { x: [W.tank[0].x, W.W / 2, W.tank[1].x][i], y: t.y + t.h * (tall() && i === 1 ? -.5 : .58), r: Math.min(W.tr * 1.15, i === 1 && !tall() ? 70 : 99) }; };
const barY = () => Math.max(W.top + 6 * W.k, W.tank[0].y - 78 * W.k) + pull, pullMax = () => 44 * W.k;
const barKnob = () => ({ x: W.W / 2, y: barY() + 42 * W.k });
const toolHome = (n) => (tall() ? { x: W.W / 2 + (n === 'fire' ? 1 : -1) * W.tr * 1.35, y: W.ty + (W.H - W.ty) * .56 } : { x: W.W / 2, y: W.tank[0].y + W.th * (n === 'fire' ? .68 : .3) });
const lensR = () => W.tw * .325;
const objHome = (i) => ({ x: W.X3[['cold', 'bath', 'tea'].indexOf(i)], y: W.homeY });
const flask = () => { const h = Math.min(360 * W.k, W.ty - W.top - 40 * W.k), w = h / 2; return { x: W.W * (tall() ? .27 : .35), y: W.ty + 22 * W.k - h + flaskY, w, h, floor: W.ty + 20 * W.k }; };

/* ───────── 미션 ───────── */
const at = (f) => () => { const r = cv.getBoundingClientRect(), p = f(); return { x: r.left + p.x, y: r.top + p.y }; };
const H = (from, to, text) => ({ target: '#scene', point: at(from), action: 'drag', toPoint: at(to), text });
const tankMid = (i) => () => ({ x: W.tank[i].x, y: W.tank[i].y + W.th * .5 });
const MISSIONS = [
  { id: 'inkPredict', tab: 'g1', label: '예측', text: '어느 물에서 잉크가 더 빨리 퍼질까요? 깃발을 끌어 예측해 보세요', ok: () => S.pred >= 0, hint: () => H(flagHome, () => ({ x: flagHome().x, y: flagHome().y - 54 * W.k }), '깃발을 끌어 내 생각과 같은 동그라미에 놓아요') },
  { id: 'inkDrop', tab: 'g1', label: '잉크실험', text: '손잡이를 아래로 당겨 두 물에 잉크를 동시에 떨어뜨려 보세요', ok: () => S.ink >= INK_END, hint: () => (S.pred < 0 ? H(flagHome, () => ({ x: flagHome().x, y: flagHome().y - 54 * W.k }), '먼저 깃발을 끌어 예측해요') : H(barKnob, () => ({ x: W.W / 2, y: barY() + pullMax() }), '손잡이를 잡고 아래로 당겨요')) },
  { id: 'heat', tab: 'g2', label: '데우기', text: '불꽃을 끌어 왼쪽 찬물을 40 ℃까지 데워 보세요', ok: () => S.heat, hint: () => H(() => toolHome('fire'), tankMid(0), '불꽃을 왼쪽 수조에 대고 잠시 기다려요') },
  { id: 'cool', tab: 'g2', label: '식히기', text: '얼음을 끌어 오른쪽 뜨거운 물을 20 ℃까지 식혀 보세요', ok: () => S.cool, hint: () => H(() => toolHome('ice'), tankMid(1), '얼음을 오른쪽 수조에 대고 잠시 기다려요') },
  { id: 'same', tab: 'g2', label: '같게하기', text: '두 물의 입자가 똑같이 활발하게 움직이도록 온도를 맞춰 보세요', ok: () => S.same, hint: () => (S.T[0] > S.T[1] ? H(() => toolHome('fire'), tankMid(1), '두 온도가 같아지도록 불꽃이나 얼음을 대요') : H(() => toolHome('fire'), tankMid(0), '두 온도가 같아지도록 불꽃이나 얼음을 대요')) },
  { id: 'match', tab: 'g3', label: '짝맞추기', text: '입자의 움직임을 보고 알맞은 물건을 돋보기 아래로 끌어 보세요', ok: () => Object.keys(S.put).length === 3, hint: () => { const n = ['cold', 'bath', 'tea'].find((o) => !(o in S.put)); return n ? H(() => objHome(n), () => ({ x: W.W / 2, y: W.slotY }), '세 돋보기의 움직임을 견주어 보고 물건을 끌어 놓아요') : null; } },
  { id: 'order', tab: 'g3', label: '차례', text: '수수께끼 컵을 끌어 온도가 낮은 것부터 차례로 놓아 보세요', ok: () => S.sorted, hint: () => H(() => ({ x: W.X3[0], y: W.slotY }), () => ({ x: W.X3[1], y: W.slotY }), '돋보기 속 움직임을 견주어 보고 컵을 옆으로 끌어 자리를 바꿔요') },
  { id: 'shake', tab: 'g4', label: '흔들기', text: '보온병을 위아래로 흔들어 물을 40 ℃까지 데워 보세요', ok: () => S.sh >= 40, hint: () => { const f = flask(); return H(() => ({ x: f.x, y: f.y + f.h * .6 }), () => ({ x: f.x, y: f.y + f.h * .6 - 90 * W.k }), '보온병을 잡고 위아래로 여러 번 움직여요'); } },
];
const GROUPS = [{ id: 'g1', tab: '1 잉크', name: '잉크 퍼짐' }, { id: 'g2', tab: '2 입자', name: '온도와 입자' }, { id: 'g3', tab: '3 생활 속 예', name: '생활 속 예' }, { id: 'g4', tab: '도전', name: '보온병 흔들기' }];
const shell = new StageShell({
  unit: '22-1-3-1-01', title: '온도와 입자 운동', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); },
  go, extra: () => ({ predict: S.pred < 0 ? '' : PRED[S.pred], temps: S.T.map(Math.round).join(' / ') + ' ℃', shakeTemp: Math.round(S.sh) }),
  snapshot: () => ({ sc: { ...S, ink: S.ink >= INK_END ? INK_END : -1, T: S.T.map((t) => Math.round(t * 10) / 10) } }), restart: () => { drop(true); S = fresh(); miss = 0; enter(); }, restore: (v) => { drop(true); S = { ...fresh(), ...v.sc }; miss = 0; enter(); },
});
shell.onLock = () => drop(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, inkPrediction: S.pred < 0 ? null : PRED[S.pred], inkFaster: S.ink >= INK_END ? '뜨거운 물' : null, tempA: Math.round(S.T[0]), tempB: Math.round(S.T[1]), matched: Object.keys(S.put).length, ordered: S.sorted, shakeTemp: Math.round(S.sh) });
  shell.check();
}
function go(g) {
  drop(true); const again = shell.groupDone(g), f = fresh();
  if (again) ({ g1: ['pred', 'ink'], g2: ['T', 'heat', 'cool', 'same'], g3: ['put', 'part', 'order', 'sorted'], g4: ['sh'] })[g].forEach((k) => { S[k] = f[k]; });   // 끝낸 장면을 다시 누르면 처음부터 해 봄
  S.g = g; enter();
}
function enter() { spoken = ''; anim = null; pull = S.ink >= 0 ? pullMax() : 0; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
/** 장면을 끝냈으면 배운 점 한 문장 */
function talk() {
  if (S.g === 'g1' && S.ink >= INK_END) say('g1', '<b>뜨거운 물</b>에서 잉크가 더 빨리 퍼졌어요. 물을 이루는 입자를 들여다볼까요?', '입자 보기', () => go('g2'));
  else if (S.g === 'g2' && S.same) say('g2', '<b>온도</b>는 물체를 이루는 <b>입자의 운동이 활발한 정도</b>를 나타내요. 온도가 달라도 입자의 크기와 개수는 그대로예요', '잉크는 왜?', () => say('g2b', '뜨거운 물은 물 <b>입자의 운동이 더 활발</b>해서 잉크가 더 빨리 퍼진 거예요', '다음', () => go('g3')));
  else if (S.g === 'g3' && S.sorted) say('g3b', '물 입자의 운동이 활발할수록 <b>온도</b>가 높은 물이에요', '도전하기', () => go('g4'));
  else if (S.g === 'g3' && S.part === 'match' && Object.keys(S.put).length === 3) say('g3a', '뜨거운 차 입자의 운동이 가장 <b>활발</b>하고, 그다음은 목욕물이에요. 얼음물이 가장 둔해요', '수수께끼 컵', () => { S.part = 'order'; enter(); });
  else if (S.g === 'g4' && S.sh >= 40) say('g4', '보온병을 흔들면 물 <b>입자의 운동이 활발</b>해져서 온도가 높아져요', '처음 실험으로', () => go('g1'));
  else if (S.g === 'g1' && S.ink >= 0) say('g1w', '잉크가 퍼지는 모습을 비교해 보세요');
}

/* ───────── 이름표 ───────── */
const LB = {};
function label(id, x, y, cls, html) { let e = LB[id]; if (!e) { e = LB[id] = document.createElement('div'); $('labels').appendChild(e); } if (e._h !== html) { e.innerHTML = html; e._h = html; } if (e.className !== 'lb ' + cls) e.className = 'lb ' + cls; const tr = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,0)`; if (e._t !== tr) { e.style.transform = tr; e._t = tr; } e.hidden = false; e._on = true; }
const note = (t) => { const n = $('note'); if (n.textContent !== t) n.textContent = t; n.hidden = !t; };

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => {
  B.begin(dt);
  const V = {}, k = W.k, held = (n) => drag && drag.n === n; for (const i in LB) LB[i]._on = false; let nt = '';
  if (S.g === 'g1') {
    if (S.ink >= 0) { const b = S.ink; S.ink += dt; if (b < INK_END && S.ink >= INK_END) { sound.chime(); const ok = S.pred === 2; shell.bubble(W.W / 2, W.tank[0].y + W.th * .3, ok ? '내 예측과 같아요' : '내 예측과 달라요', 2600); talk(); push(); } S.ink = Math.min(S.ink, 11); }
    V.tanks = T1.map((T) => ({ T, ink: S.ink })); V.bar = { y: barY(), full: S.ink < 0 }; V.rings = []; V.tools = [];
    if (S.pred < 0) { [0, 1, 2].forEach((i) => { const q = flagSpot(i); q.hot = held('flag') && over(q, drag); V.rings.push(q); label('p' + i, q.x, q.y + q.r + 8, 'name', i === 1 ? '비슷해요' : '이 물이 더 빨리'); }); const h = held('flag') ? drag : flagHome(); V.tools.push({ x: h.x, y: h.y, art: 'flag', held: held('flag') }); }
    else { if (S.ink < 0) { const q = barKnob(); V.tools.push({ ...q, art: 'down', held: held('pull') }); } const q = flagHome(); label('pred', q.x, q.y - 18, 'name', `내 예측 <small>${PRED[S.pred]}</small>`); }
    T1.forEach((T, i) => { const t = W.tank[i]; label('t' + i, t.x, t.y + t.h + 10 * k, 'pill', `${i ? '뜨거운 물' : '찬물'} ${T} ℃`); });
    if (S.ink >= 0) nt = '잘 보이도록 실제보다 빠르게, 차이를 크게 나타냈어요.';
  } else if (S.g === 'g2') {
    if (drag && (drag.n === 'fire' || drag.n === 'ice')) {
      const i = onTank(drag.x, drag.y); if (i >= 0 && !shell.locked) { const o = S.T[i], T = clamp(o + (drag.n === 'fire' ? 13 : -13) * dt, 2, 95); S.T[i] = T; if (Math.floor(o / 4) !== Math.floor(T / 4)) sound.tick(T / 95);
        if (!S.heat && S.T[0] >= 40) { S.heat = true; shell.bubble(W.tank[0].x, W.tank[0].y + 30 * k, '입자의 움직임이 활발해졌어요', 2200); push(); }
        if (!S.cool && S.T[1] <= 20) { S.cool = true; shell.bubble(W.tank[1].x, W.tank[1].y + 30 * k, '입자의 움직임이 둔해졌어요', 2200); push(); } }
    }
    V.tanks = S.T.map((T) => ({ T })); V.lenses = S.T.map((T, i) => { const t = W.tank[i], w = water[WT.g2[i]]; w.step(T, dt); return { x: t.x, y: t.y + t.h * .57, R: lensR(), w, T, path: true }; });
    V.tools = ['ice', 'fire'].map((n) => { const h = held(n) ? drag : toolHome(n); return { x: h.x, y: h.y, art: n, held: held(n) }; }); if (held('ice')) V.tools.reverse();
    S.T.forEach((T, i) => { const t = W.tank[i]; label('t' + i, t.x, t.y + t.h + 10 * k, 'pill', `${Math.round(T)} ℃`); });
    nt = '둥근 창 속은 물 입자를 나타낸 모형이에요(실제 돋보기로는 보이지 않아요). 움직임의 차이는 실제보다 크게 나타냈어요. 흰 꼬리가 길수록 빨리 움직이는 입자예요.';
  } else if (S.g === 'g3' && S.part === 'match') {
    V.lenses = WANT.map((o, i) => { const w = water[WT[o]]; w.step(OBJ[o][1], dt); return { x: W.X3[i], y: W.Y3, R: W.R3, w, T: OBJ[o][1], stem: 34 * k }; }); V.rings = []; V.tools = [];
    WANT.forEach((o, i) => { if (!(o in S.put)) V.rings.push({ x: W.X3[i], y: W.slotY, r: W.tr * 1.02, hot: drag && Math.abs(drag.x - W.X3[i]) < W.R3 && drag.y < W.ty }); });
    Object.keys(OBJ).forEach((o) => { const put = o in S.put, h = put ? { x: W.X3[S.put[o]], y: W.slotY } : held(o) ? drag : objHome(o); V.tools.push({ x: h.x, y: h.y, art: OBJ[o][2], held: held(o), fixed: put }); label(o, h.x, h.y + W.tr + 8, 'name', `${OBJ[o][0]}<small>${OBJ[o][1]} ℃</small>`); });
    if (drag) V.tools.sort((a, b) => (a.held ? 1 : 0) - (b.held ? 1 : 0));
  } else if (S.g === 'g3') {
    V.lenses = []; V.tools = []; const f = 1 - Math.exp(-dt * 12);
    S.order.forEach((c, i) => { const w = water[WT[c]], me = held(c); w.sx = me ? drag.x : w.sx === undefined || anim !== 'o' ? W.X3[i] : w.sx + (W.X3[i] - w.sx) * f; w.step(CUP[c], dt); const L = { x: w.sx, y: W.Y3, R: W.R3, w, T: CUP[c], stem: 34 * k }, Q = { x: w.sx, y: W.slotY, art: 'mug', held: me, fixed: S.sorted }; if (me) { V.lenses.push(L); V.tools.push(Q); } else { V.lenses.unshift(L); V.tools.unshift(Q); } if (S.sorted) label('c' + c, w.sx, W.slotY + W.tr + 8, 'name', `${CUP[c]} ℃`); }); anim = 'o';
    const y = W.ty + (W.H - W.ty) * .5; V.arrow = { x1: W.X3[0] - W.R3 * .4, x2: W.X3[2] + W.R3 * .4, y }; label('lo', W.X3[0], y + 18 * k, 'name', '온도가 낮아요'); label('hi', W.X3[2], y + 18 * k, 'name', '온도가 높아요'); nt = '둥근 창 속은 물 입자를 나타낸 모형이에요. 흰 꼬리가 길수록 빨리 움직이는 입자예요.';
  } else {
    const F = flask(), w = water[WT.sh], R = Math.min(W.W * (tall() ? .2 : .115), (W.ty - W.top) * .36), x = W.W * (tall() ? .72 : .7), y = W.top + 20 * k + R; if (!drag) flaskY *= Math.exp(-dt * 12);
    if (anim && anim.shake) { anim.shake -= dt; flaskY = -45 * k * (1 + Math.sin(anim.shake * 26)); if (anim.shake <= 0) anim = null; }
    w.step(S.sh, dt); V.flask = F; V.lenses = [{ x, y, R, w, T: S.sh }]; V.dots = [[F.x + F.w * .5 + 14 * k, y + 20 * k, x - R - 16 * k, y + 6 * k]]; label('t0', x, y + R + 18 * k, 'pill', `${Math.round(S.sh)} ℃`);
    nt = '실제로는 아주 많이 흔들어야 온도가 조금 높아져요. 여기서는 온도 변화를 크게 나타냈어요.';
  }
  for (const i in LB) if (!LB[i]._on) LB[i].hidden = true; note(nt); W.V = V;
};

/* ───────── 끌기 ───────── */
const XY = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const near = (x, y, q, r = W.tr * 1.15) => Math.hypot(x - q.x, y - q.y) < r, over = (q, p) => Math.hypot(p.x - q.x, p.y - q.y) < q.r * 1.5;
const onTank = (x, y) => W.tank.findIndex((t) => Math.abs(x - t.x) < t.w / 2 + 34 * W.k && y > t.y - 20 * W.k && y < t.y + t.h + 70 * W.k);
function pick(x, y) {
  if (S.g === 'g1') { if (S.pred < 0) return near(x, y, flagHome()) ? { n: 'flag', ...flagHome() } : null; if (S.ink < 0) { const q = barKnob(); return near(x, y, q) ? { n: 'pull', ...q } : null; } return null; }
  if (S.g === 'g2') { const n = ['fire', 'ice'].find((i) => near(x, y, toolHome(i))); return n ? { n, ...toolHome(n) } : null; }
  if (S.g === 'g3' && S.part === 'match') { const n = Object.keys(OBJ).find((o) => !(o in S.put) && near(x, y, objHome(o))); return n ? { n, ...objHome(n) } : null; }
  if (S.g === 'g3') { if (S.sorted) return null; const i = W.X3.findIndex((q) => near(x, y, { x: q, y: W.slotY }) || near(x, y, { x: q, y: W.Y3 }, W.R3)); return i < 0 ? null : { n: S.order[i], x: W.X3[i], y }; }
  const f = flask(); return Math.abs(x - f.x) < f.w * .55 && y > f.y && y < f.y + f.h ? { n: 'flask', x: f.x, y: f.y } : null;
}
cv.addEventListener('pointerdown', (e) => { if (shell.locked || drag) return; const [x, y] = XY(e), p = pick(x, y); if (!p) return; shell.used(); run.pause(false); cv.setPointerCapture(e.pointerId); drag = { ...p, dx: x - p.x, dy: y - p.y, y0: y, f0: flaskY, far: 0 }; if (p.n === 'flask') anim = null; sound.tap(); cv.style.cursor = 'grabbing'; });
cv.addEventListener('pointermove', (e) => {
  const [x, y] = XY(e); if (!drag) { cv.style.cursor = !shell.locked && pick(x, y) ? 'grab' : ''; return; }
  if (drag.n === 'pull') { pull = clamp(y - drag.y0, 0, pullMax()); if (pull >= pullMax() * .94) { drag = null; ink(); } return; }
  if (drag.n === 'flask') { const o = flaskY; flaskY = clamp(drag.f0 + y - drag.y0, -96 * W.k, 8 * W.k); shaken(Math.abs(flaskY - o) / W.k); return; }
  drag.x = clamp(x - drag.dx, 0, W.W); drag.y = clamp(y - drag.dy, W.top - 20, W.H - 10);
  if (S.g === 'g3' && S.part === 'order') { const i = S.order.indexOf(drag.n), j = W.X3.reduce((b, q, n) => (Math.abs(q - drag.x) < Math.abs(W.X3[b] - drag.x) ? n : b), 0); if (i !== j) { S.order.splice(i, 1); S.order.splice(j, 0, drag.n); sound.tick(.5); } }
});
function ink() { pull = pullMax(); S.ink = 0; sound.bubble(); talk(); push(); }
function shaken(d) { S._d = (S._d || 0) + d; const n = Math.floor(S._d / 95); if (!n) return; S._d -= n * 95; const o = S.sh; S.sh = Math.min(60, S.sh + n); if (o < 60) sound.swish(.12); if (o < 40 && S.sh >= 40) { sound.chime(); talk(); push(); } else if (S.sh % 5 === 0) push(); }
function drop(cancel) {
  const d = drag; drag = null; cv.style.cursor = ''; if (!d) return;
  if (d.n === 'pull') { pull = 0; sound.softLow(); return; }
  if (d.n === 'flag') { const i = cancel ? -1 : [0, 1, 2].findIndex((j) => over(flagSpot(j), d)); if (i >= 0) { S.pred = i; sound.ding(); push(); } else sound.softLow(); return; }
  if (d.n === 'fire' || d.n === 'ice') { if (!cancel && S.heat && S.cool && !S.same && Math.abs(S.T[0] - S.T[1]) <= 5) { const i = onTank(d.x, d.y); if (i >= 0) S.T[i] = S.T[1 - i]; S.same = true; sound.chime(); talk(); } push(); return; }
  if (S.g === 'g3' && S.part === 'match') { const i = cancel || d.y > W.ty + 10 ? -1 : W.X3.findIndex((x) => Math.abs(x - d.x) < W.R3); if (i < 0) return sound.softLow(); place(d.n, i); return; }
  if (S.g === 'g3') { if (!cancel && S.order.join('') === 'abc') { S.sorted = true; sound.chime(); talk(); } else sound.soft(); push(); return; }
  push();
}
function place(o, i) {
  if (WANT[i] === o) { S.put[o] = i; miss = 0; sound.ding(); talk(); push(); return; }
  miss++; sound.off(); const a = OBJ[o][1], b = OBJ[WANT[i]][1]; shell.bubble(W.X3[i], W.slotY - W.tr - 6, a > b ? `${OBJ[o][0]} 입자는 이보다 더 활발해요` : `${OBJ[o][0]} 입자는 이보다 둔해요`, 2200);
}
cv.addEventListener('pointerup', () => drop()); cv.addEventListener('pointercancel', () => drop(true));

/* 키보드(엔터·스페이스): 지금 할 일을 한 번 */
cv.addEventListener('keydown', (e) => {
  if (!['Enter', ' '].includes(e.key) || shell.locked || drag || shell.modalOpen) return; e.preventDefault(); shell.used(true); run.pause(false);
  if (S.g === 'g1') { if (S.pred < 0) { S.pred = 2; sound.ding(); push(); } else if (S.ink < 0) ink(); }
  else if (S.g === 'g2') { if (S.same) return; if (!S.heat) S.T[0] = Math.min(95, S.T[0] + 10); else if (!S.cool) S.T[1] = Math.max(2, S.T[1] - 10); else S.T[1] += clamp(S.T[0] - S.T[1], -10, 10); if (S.T[0] >= 40) S.heat = true; if (S.T[1] <= 20) S.cool = true; else if (S.heat && S.cool && S.T[0] === S.T[1]) S.same = true; sound.tick(S.T[0] / 95); talk(); push(); }
  else if (S.g === 'g3' && S.part === 'match') { const o = Object.keys(OBJ).find((q) => !(q in S.put)); if (o) place(o, WANT.indexOf(o)); }
  else if (S.g === 'g3') { if (S.sorted) return; const o = S.order, i = o[0] > o[1] ? 0 : 1; [o[i], o[i + 1]] = [o[i + 1], o[i]]; if (o.join('') === 'abc') { S.sorted = true; sound.chime(); talk(); } else sound.soft(); push(); }
  else { anim = { shake: .7 }; shaken(5 * 95); push(); }
});
W.onSize = () => { pull = S.ink >= 0 ? pullMax() : 0; if (drag) drop(true); water.forEach((w) => { w.sx = undefined; }); };

/* ───────── 이어 하기 ───────── */
try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, pos: { flagHome, flagSpot, barKnob, toolHome, objHome, flask } };   // 자동 점검용
