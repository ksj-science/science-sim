// 다양한 방법으로 혼합물 분리하기 — ① 볍씨 고르기(밀도) ② 분별 깔때기 ③ 네 물질 나누기 ④ 생활 속 분리 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import { card, slot, glass, flask, plate, boil, pile, funnel, dish } from '../../lib/stage-draw.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv);
Object.assign(ART, {
  seed: svg(72, 72, '<path d="M10 34h52q-2 24-26 24T10 34z" fill="#fff" stroke="#54655D" stroke-width="3"/><g fill="#D9B45B" stroke="#9A7528" stroke-width="1.5"><ellipse cx="24" cy="30" rx="8" ry="4.5" transform="rotate(-20 24 30)"/><ellipse cx="38" cy="25" rx="8" ry="4.5" transform="rotate(12 38 25)"/><ellipse cx="50" cy="31" rx="8" ry="4.5" transform="rotate(-8 50 31)"/></g>'),
  salt: svg(72, 72, '<path d="M42 38L64 14" stroke="#7B8681" stroke-width="6" stroke-linecap="round"/><ellipse cx="30" cy="44" rx="20" ry="13" fill="#DDE4E1" stroke="#54655D" stroke-width="3"/><path d="M16 42q14-20 28 0z" fill="#fff" stroke="#B9C6C1" stroke-width="2"/>'),
  net: svg(72, 72, '<path d="M40 34L64 10" stroke="#8C6A4A" stroke-width="6" stroke-linecap="round"/><path d="M8 40q20 34 40 0z" fill="#EEF4F1" stroke="#54655D" stroke-width="3"/><path d="M14 46h28M20 53h16M22 40v14M34 40v14" stroke="#9FB0A8" stroke-width="1.5"/>'),
  mix: svg(72, 72, '<path d="M14 10h44v46q0 8-8 8H22q-8 0-8-8z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M16 24h40v32q0 6-6 6H22q-6 0-6-6z" fill="#E6DE9A"/><g fill="#CDE6EF"><circle cx="26" cy="36" r="5"/><circle cx="42" cy="46" r="6"/><circle cx="44" cy="32" r="4"/><circle cx="28" cy="52" r="4"/></g>'),
  lr: svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
});
/* ① 덜 여문 볍씨 7개, 잘 여문 볍씨 9개의 밀도(g/mL) — 모형 값. 소금 5 g씩 물 100 g에 */
const BAD = [1.02, 1.04, 1.06, 1.07, 1.09, 1.1, 1.11], GOOD = 9, RHO = [1, 1.03, 1.06, 1.09, 1.12], WHY = ['덜 여문 볍씨 = 소금물 = 잘 여문 볍씨', '잘 여문 볍씨 < 소금물 < 덜 여문 볍씨', '덜 여문 볍씨 < 소금물 < 잘 여문 볍씨'], WHYA = 2;
const LAY = ['물 · 밀도 1.00', '식용유 · 밀도 0.91'], V0 = 60, OIL = 40, CW = '#A9D8EA', CO = '#E9CF55';
const MET = ['증류하기', '분별 깔때기', '거름 장치로 거르기'], MO = [2, 1, 0], GOT = ['모래', '식용유', '물', '소금'];
const BIN = ['밀도 차', '용해도 차', '끓는점 차'], USE = [['바닷물에서 마실 물 얻기', 2], ['바다에 쏟아진 기름 걷기', 0], ['커피 가루에서 커피 우려내기', 1], ['신선한 달걀 고르기', 0], ['액체 공기에서 산소 얻기', 2], ['질산 칼륨 재결정하기', 1]];

const fresh = () => ({ g: 'g1', a: 0, sl: 0, net: false, why: -1, p: false, ly: [0, 0], w: V0, lost: 0, dr: false, m: 0, us: Array(6).fill(0) });
let S = fresh(), spoken = '', an = 1, open = 0, fl = [];   // an: 진행 중인 움직임 0~1, open: 꼭지 열린 정도, fl: 볍씨 높이
const wrong = () => sound.softLow(), layered = () => S.ly.every(Boolean), rho = () => RHO[S.sl];

/* ───────── 자리 ───────── */
const tall = () => W.tall, LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const jar = () => ({ x: W.W * (tall() ? .5 : .36), y: W.ty + 24 * W.k, w: (tall() ? 340 : 360) * W.k, h: (tall() ? 330 : 300) * W.k }), lvl = () => jar().h * .72, H1 = () => (tall() ? { x: W.W * .5, y: W.ty + (W.H - W.ty) * .5 } : { x: W.W * .1, y: W.ty - 20 * W.k }), T1 = () => { const j = jar(); return { x: j.x, y: j.y - lvl() + (S.a && S.sl > 3 ? 8 : -60) * W.k }; };
const cH = (i) => { const w = tall() ? 440 : Math.min(400, W.W * .31), h = 56; return tall() ? { x: W.W / 2, y: W.ty + 160 * W.k + i * 74, w, h } : { x: W.W * .8, y: W.top + 210 * W.k + i * 76, w, h }; }, qS = () => ({ ...cH(0), y: cH(0).y - 84 });
const sf = () => ({ x: W.W * (tall() ? .4 : .42), t: W.ty - 392 * W.k * (tall() ? .95 : .92), s: W.k * (tall() ? .95 : .92) }), sfT = () => ({ x: sf().x, y: sf().t }), bk2 = () => ({ x: sf().x, y: W.ty + 26 * W.k }), H2 = () => (tall() ? { x: W.W * .5, y: W.ty + (W.H - W.ty) * .5 } : { x: W.W * .16, y: W.ty - 30 * W.k }), ck = () => ({ x: sf().x + (40 + 90 * open) * W.k, y: sf().t + 262 * sf().s }), CK0 = () => ({ x: sf().x + 40 * W.k, y: ck().y });
const HV = (v) => 14.6 * Math.sqrt(Math.max(0, v)), sfB = () => sf().t + 246 * sf().s, laS = (i) => ({ x: sf().x + (tall() ? 230 : 270) * W.k, y: sfB() - (i ? 60 : 146) * sf().s, w: 220, h: 54 }), laH = (i) => (tall() ? { x: W.W / 2 + (i - .5) * 250, y: W.ty + 150 * W.k, w: 220, h: 56 } : { x: W.W * .84, y: W.top + 190 * W.k + i * 78, w: 220, h: 56 });
const mb = () => ({ x: W.W * (tall() ? .2 : .13), y: W.ty + 20 * W.k }), ap = () => ({ x: W.W * (tall() ? .56 : .42), y: W.ty + 20 * W.k }), gj = (i) => (tall() ? { x: W.W * (.14 + .24 * i), y: W.ty + 190 * W.k } : { x: W.W * (.68 + .095 * i), y: W.ty + 20 * W.k }), mH = (i) => { const w = tall() ? 230 : 280; return { x: W.W / 2 + (i - 1) * (w + 14), y: tall() ? W.ty + 290 * W.k : W.H - 100 * W.k, w, h: 58 }; }, mT = () => ({ x: mb().x, y: mb().y - 70 * W.k });
const bin = (i) => { const k = W.k, m = tall() ? 14 : W.W * .05, w = (W.W - m * 2 - 36) / 3; return { x: m + i * (w + 18), y: W.top + 18 * k, w, h: W.ty - W.top - 6 * k }; }, binC = (i) => { const b = bin(i); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }, uH = (i) => { const w = tall() ? 330 : 300, n = tall() ? 2 : 3; return { x: W.W / 2 + ((i % n) - (n - 1) / 2) * (w + 24), y: (tall() ? W.ty + 100 * W.k : W.H - 164 * W.k) + Math.floor(i / n) * 74, w, h: 56 }; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const MISSIONS = [
  { id: 'sink', tab: 'g1', label: '볍씨넣기', text: '잘 여문 볍씨만 골라 심으려고 해요. 볍씨를 물에 넣어 보세요', ok: () => S.a > 0 && an >= 1, hint: () => H(H1, T1, '볍씨 그릇을 물이 든 통으로 끌어요') },
  { id: 'salt', tab: 'g1', label: '소금넣기', text: '물에서는 모두 가라앉아요. 덜 여문 볍씨가 모두 떠오를 때까지 소금을 넣어 보세요', ok: () => S.sl === 4 && an >= 1, hint: () => H(H1, T1, '소금 숟가락을 통으로 끌고, 볍씨의 움직임을 살펴봐요') },
  { id: 'scoop', tab: 'g1', label: '건져내기', text: '떠오른 볍씨를 뜰채로 건져 내세요', ok: () => S.net && an >= 1, hint: () => H(H1, T1, '뜰채를 물 위로 끌어요') },
  { id: 'why', tab: 'g1', label: '밀도비교', text: '세 가지의 밀도를 비교하면 어떻게 될까요? 카드를 놓아 보세요', ok: () => S.why === WHYA, hint: () => look(() => ({ x: jar().x, y: jar().y - 40 * W.k }), '물체는 액체보다 밀도가 작으면 뜨고, 크면 가라앉아요') },
  { id: 'pour', tab: 'g2', label: '깔때기에붓기', text: '물과 식용유를 섞었어요. 분별 깔때기에 부으면 어떻게 될까요?', ok: () => S.p && an >= 1, hint: () => H(H2, sfT, '비커를 깔때기 위쪽 입구로 끌어요') },
  { id: 'layer', tab: 'g2', label: '층알아내기', text: '두 층은 각각 무엇일까요? 밀도를 보고 카드를 놓아 보세요', ok: layered, hint: () => look(() => ({ x: sf().x, y: sfB() - HV(V0) * sf().s }), '밀도가 큰 액체는 어느 쪽으로 내려갈까요?') },
  { id: 'drain', tab: 'g2', label: '물받기', text: '꼭지를 끌어 열어 물만 받아 내세요. 두 층의 경계가 꼭지에 닿으면 손을 떼세요', ok: () => S.dr, hint: () => H(ck, () => ({ x: CK0().x + 60 * W.k, y: CK0().y }), '꼭지를 오른쪽으로 끌면 열리고, 손을 떼면 닫혀요. 조금만 열면 천천히 나와요') },
  { id: 's1', tab: 'g3', label: '첫째분리', text: '물, 소금, 모래, 식용유가 섞여 있어요. 어떤 방법을 가장 먼저 쓸까요? 카드를 비커에 놓아 보세요', ok: () => S.m > 1 || S.m === 1 && an >= 1, hint: () => look(() => mT(), '비커 속을 봐요. 액체에 녹지 않은 고체가 있나요?') },
  { id: 's2', tab: 'g3', label: '둘째분리', text: '이제 물, 소금, 식용유가 남았어요. 다음에는 어떤 방법을 쓸까요?', ok: () => S.m > 2 || S.m === 2 && an >= 1, hint: () => look(() => mT(), '비커 속 액체가 몇 층으로 보이나요?') },
  { id: 's3', tab: 'g3', label: '셋째분리', text: '소금물이 남았어요. 물과 소금을 둘 다 얻으려면 어떻게 할까요?', ok: () => S.m === 3 && an >= 1, hint: () => look(() => mT(), '물과 소금은 끓는점이 아주 달라요') },
  { id: 'use', tab: 'g4', label: '예나누기', text: '어떤 물질의 특성을 이용한 분리일까요? 카드를 알맞은 상자에 넣어 보세요', ok: () => S.us.every(Boolean), hint: () => look(() => uH(Math.max(0, S.us.indexOf(0))), '뜨고 가라앉나요, 녹는 정도가 다른가요, 아니면 기체로 만드나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 볍씨 고르기', name: '볍씨 고르기' }, { id: 'g2', tab: '2 분별 깔때기', name: '분별 깔때기' }, { id: 'g3', tab: '3 네 물질 나누기', name: '네 물질 나누기' }, { id: 'g4', tab: '4 생활 속으로', name: '생활 속으로' }];
const shell = new StageShell({
  unit: '22-2-1-2-03', title: '다양한 방법으로 혼합물 분리하기', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ separated: ['0', '1', '2', '4'][S.m] + '/4', uses: S.us.filter(Boolean).length + '/6' }),
  snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, seeds: S.a > 0, saltGrams: S.sl * 5, density: rho(), scooped: S.net, densityOrder: S.why < 0 ? '' : WHY[S.why], poured: S.p, layers: S.ly.filter(Boolean).length, waterLeft: Math.round(S.w), drained: S.dr, methods: MO.slice(0, S.m).map((i) => MET[i]).join(' → '), uses: S.us.filter(Boolean).length });
  shell.check();
}
const KEYS = { g1: ['a', 'sl', 'net', 'why'], g2: ['p', 'ly', 'w', 'lost', 'dr'], g3: ['m'], g4: ['us'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  const dk = { g1: .52, g2: .58, g3: .54, g4: .56 }[S.g], dw = { g1: .76, g2: .78, g3: .7, g4: .66 }[S.g]; if (W.deskTall !== dk || W.deskWide !== dw) { W.deskTall = dk; W.deskWide = dw; W.size(); }
  if (S.why !== WHYA) S.why = -1; if (S.p && !S.dr) { S.w = V0; S.lost = 0; } spoken = ''; an = 1; open = 0; fl = []; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.why === WHYA) return say('g1', '두 물질의 중간 <b>밀도</b>인 액체에 넣으면, 하나는 뜨고 하나는 가라앉아 나눌 수 있어요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.dr) return say('g2', '서로 섞이지 않는 액체는 <b>밀도 차</b>로 층을 이뤄요. 위층의 식용유는 위쪽 입구로 따라 내요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.m === 3 && an >= 1) return say('g3', '여러 물질이 섞여 있으면, 물질의 특성에 맞는 방법을 <b>차례로</b> 써서 나누어요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.us.every(Boolean)) return say('g4', '밀도, 용해도, 끓는점처럼 <b>물질마다 다른 특성</b>이 혼합물을 나누는 열쇠예요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, y, t, ms); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), any = (N, f) => { for (let i = 0; i < N; i++) { const r = f(i); if (r) return r; } return null; };
  if (an < 1) return null;
  if (S.g === 'g1') return !S.net ? it('go', H1()) : S.why === WHYA ? null : any(3, (i) => box('h' + i, cH(i)));
  if (S.g === 'g2') return !S.p ? it('po', H2()) : !layered() ? any(2, (i) => (S.ly[i] ? null : box('l' + i, laH(i)))) : S.dr ? null : it('ck', ck(), 60);
  if (S.g === 'g3') return S.m > 2 ? null : any(3, (i) => (MO.indexOf(i) < S.m ? null : box('m' + i, mH(i))));
  return any(6, (i) => (S.us[i] ? null : box('u' + i, uH(i))));
}
function move(d) { if (d.n === 'ck') open = clamp((d.x - CK0().x) / (90 * W.k), 0, 1); }
function drop(d, cancel) {
  const n = d.n, i = +n[1], k = W.k; if (n === 'ck') { open = 0; if (S.w < V0 - .5) endD(); talk(); push(); return; } if (cancel) return; shell.clearBubbles();
  if (n === 'go' && LEN(d, T1()) < 210 * k) next1(); if (n === 'po' && LEN(d, sfT()) < 200 * k) { S.p = true; an = 0; sound.soft(); }
  if (n[0] === 'h') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) why(i); }
  if (n[0] === 'l') { const j = Math.abs(d.y - laS(0).y) < Math.abs(d.y - laS(1).y) ? 0 : 1; if (Math.abs(d.x - laS(j).x) < 240 * k && Math.abs(d.y - laS(j).y) < 90 * k) lay(i, j); }
  if (n[0] === 'm' && Math.abs(d.x - mT().x) < 170 * k && Math.abs(d.y - mT().y) < 170 * k) met(i);
  if (n[0] === 'u') [0, 1, 2].forEach((b) => { const q = bin(b); if (d.x > q.x && d.x < q.x + q.w && d.y < q.y + q.h + 20 * k) use(i, b); });
  talk(); push();
}
function next1() { if (an < 1 || S.net) return; an = 0; sound.soft(); if (!S.a) S.a = 1; else if (S.sl < 4) S.sl++; else S.net = true; }
function endD() { if (S.dr) return; if (S.lost > 3) { S.w = V0; S.lost = 0; wrong(); hi(sf().x, sfB() - 210 * sf().s, '식용유까지 내려왔어요. 다시 부어 둘게요', 3200); } else if (S.w <= 4) { S.w = 0; S.lost = 0; S.dr = true; sound.chime(); } else hi(sf().x, sfB() - 210 * sf().s, '아직 물이 남아 있어요. 더 받아 봐요'); }
function why(i) { S.why = i; if (i === WHYA) sound.chime(); else { wrong(); const q = cH(2); hi(q.x, q.y + 76, i ? '소금물에 뜬 것은 어느 쪽이었나요?' : '밀도가 같다면 뜨거나 가라앉을까요?'); S.why = -1; } }
function lay(i, j) { if (j === 1 - i) { S.ly[i] = 1; sound.chime(); } else { wrong(); hi(laS(j).x, laS(j).y + 60, j ? '아래층은 밀도가 큰 쪽일까요, 작은 쪽일까요?' : '위층은 밀도가 큰 쪽일까요, 작은 쪽일까요?'); } }
function met(i) { if (i === MO[S.m]) { S.m++; an = 0; sound.soft(); return; } wrong(); hi(mb().x + 90, mb().y - 220 * W.k, S.m === 0 ? (i === 1 ? '모래가 꼭지 구멍을 막아요. 고체를 먼저 빼요' : '끓이기 전에 고체부터 빼내요') : '기름층이 섞여 있어요. 층부터 나누어요', 3000); }
function use(i, b) { if (b === USE[i][1]) { S.us[i] = 1; sound.ding(); } else { wrong(); hi(binC(b).x, bin(b).y + bin(b).h - 34 * W.k, ['뜨고 가라앉아 나뉜 걸까요?', '녹는 정도가 달라서일까요?', '끓는 온도가 달라서일까요?'][b]); } }
function key() {
  if (an < 1) return;
  if (S.g === 'g1') { if (!S.net) next1(); else if (S.why !== WHYA) { key.h = ((key.h ?? -1) + 1) % 3; why(key.h); } }
  else if (S.g === 'g2') { if (!S.p) { S.p = true; an = 0; sound.soft(); } else if (!layered()) { const i = S.ly.indexOf(0); key.l = !key.l; lay(i, key.l ? i : 1 - i); } else if (!S.dr) { S.w = S.w > 20 ? S.w - 20 : 2; endD(); } }
  else if (S.g === 'g3') { if (S.m < 3) { key.m = ((key.m ?? -1) + 1) % 3; if (MO.indexOf(key.m) >= S.m) met(key.m); else met(MO[S.m]); } }
  else { const i = S.us.indexOf(0); if (i >= 0) { key.u = ((key.u ?? -1) + 1) % 3; use(i, key.u); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); if (an < 1) { an = Math.min(1, an + dt * (S.g === 'g3' ? .3 : S.g === 'g1' && S.sl && !S.net ? .9 : .6)); if (an >= 1) { sound.chime(); talk(); push(); } } const d = kit.d; ({ g1, g2, g3, g4 })[S.g](V, dt, d, k); kit.end(); W.V = V; };
const grain = (c, x, y, r, bad, k) => { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = bad ? '#EADFB4' : '#D09A2E'; c.strokeStyle = bad ? '#A99A62' : '#7F5A14'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, 0, 17 * k, (bad ? 7 : 9.5) * k, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-12 * k, 0); c.lineTo(13 * k, 0); c.globalAlpha = .5; c.stroke(); c.restore(); };
function g1(V, dt, d, k) {
  const j = jar(), L = lvl(), h = kit.held('go'), n = BAD.length + GOOD, hh = d && d.n[0] === 'h' ? +d.n[1] : -1, ok = S.why === WHYA;
  if (fl.length !== n) fl = Array.from({ length: n }, (_, i) => (S.a && i < BAD.length && rho() > BAD[i] ? 1 : S.a ? 0 : 1.6)); if (S.a) fl = fl.map((v, i) => { const t = i < BAD.length && rho() > BAD[i] ? 1 : 0; return v + clamp(t - v, -dt * .9, dt * .7); });
  V.back = (c) => { W.shadow(j.x, j.y + 4 * k, j.w * .56); glass(W, c, j.x, j.y, j.w, j.h, { q: 22 * k, lv: L, col: `rgba(${158 - S.sl * 6},${209 - S.sl * 6},${230 - S.sl * 5},.8)`, in: (z) => { if (S.sl && an < 1 && !S.net) { z.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const p = an * 1.3 + (i * .37 % 1) * .4; if (p < 1.1) { z.globalAlpha = Math.max(0, 1 - p); z.beginPath(); z.arc(j.x + ((i * .618 % 1) - .5) * 120 * k, j.y - L + p * L * .8, 3 * k, 0, TAU); z.fill(); } } z.globalAlpha = 1; } } });
    if (S.a) for (let i = 0; i < n; i++) { const bad = i < BAD.length; if (bad && S.net && an > .5) continue; const f = fl[i], m = (i * 7) % n, bx = j.x + (m % 8 - 3.5) * 40 * k * (j.w / (360 * k)), by = j.y - (14 + Math.floor(m / 8) * 19) * k, tx = j.x + (i - 3) * 44 * k, ty = j.y - L + 3 * k + Math.sin(W.t * 2 + i) * 2 * k; grain(c, bx + (tx - bx) * clamp(f, 0, 1), f > 1 ? ty - (f - 1) * 200 * k : by + (ty - by) * f, Math.sin(i * 2.3) * .35 * (1 - clamp(f, 0, 1) * .7), bad, k); }
    if (S.net && (!tall() || !ok)) { const x = tall() ? W.W * .86 : W.W * .1, y = W.ty + 4 * k; dish(W, c, x, y, 150 * k); if (an > .5) for (let i = 0; i < 7; i++) grain(c, x + (i % 4 - 1.5) * 28 * k, y - (34 + Math.floor(i / 4) * 13) * k, .2 * Math.sin(i * 3), true, k * .85); }
    if (S.net && an >= 1) { if (ok) card(W, c, qS(), WHY[WHYA], true); else { slot(c, qS(), hh >= 0); WHY.forEach((t, i) => { if (i !== hh) card(W, c, cH(i), t); }); } } };
  kit.label('r', j.x, j.y - j.h - 58 * k, 'pill', `${S.sl ? '소금물' : '물'} <small>밀도</small> ${rho().toFixed(2)} g/mL`); kit.label('s', j.x, j.y + 14 * k, 'name', S.sl ? `물 100 g + 소금 ${S.sl * 5} g` : '물 100 g'); if (S.a && S.sl === 4 && an >= 1 && !S.net) kit.label('u', j.x, j.y - L - 56 * k, 'name', '덜 여문 볍씨'); if (S.net) { kit.label('gd', j.x, j.y - 92 * k, 'name', '잘 여문 볍씨'); kit.label('bd', tall() ? W.W * .86 : W.W * .1, W.ty + 16 * k, 'name', '덜 여문 볍씨'); }
  if (!S.net && (an >= 1 || h)) { const p = h ? d : H1(); V.tools.push({ ...p, art: !S.a ? 'seed' : S.sl < 4 ? 'salt' : 'net', held: h }); if (h) V.rings.push({ ...T1(), r: 46 * k, hot: LEN(d, T1()) < 210 * k }); else kit.label('t', p.x, p.y + W.tr + 8, 'name', !S.a ? '볍씨' : S.sl < 4 ? '소금 5 g' : '뜰채'); }
  if (hh >= 0) V.front = (c) => card(W, c, { ...cH(0), x: d.x, y: d.y }, WHY[hh]);
}
/** 분별 깔때기: t = 입구 높이, s = 배율. o = {w, o: 물·기름 양(mL), mix: 0~1 뒤섞인 정도, open} */
function sep(c, x, t, s, o) {
  const p = () => { c.beginPath(); c.moveTo(x - 20 * s, t); c.lineTo(x - 20 * s, t + 34 * s); c.bezierCurveTo(x - 96 * s, t + 62 * s, x - 88 * s, t + 138 * s, x - 8 * s, t + 244 * s); c.lineTo(x - 8 * s, t + 318 * s); c.lineTo(x + 8 * s, t + 306 * s); c.lineTo(x + 8 * s, t + 244 * s); c.bezierCurveTo(x + 88 * s, t + 138 * s, x + 96 * s, t + 62 * s, x + 20 * s, t + 34 * s); c.lineTo(x + 20 * s, t); };
  const px = x + 150 * s, y1 = W.ty + 26 * W.k; c.strokeStyle = '#7B8681'; c.lineWidth = 9 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, y1 - 4 * s); c.lineTo(px, t); c.moveTo(px, t + 26 * s); c.lineTo(x + 20 * s, t + 26 * s); c.stroke(); c.fillStyle = '#7B8681'; c.beginPath(); c.roundRect(px - 60 * s, y1 - 8 * s, 90 * s, 12 * s, 5 * s); c.fill();
  c.save(); p(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); c.clip(); const b = t + 246 * s, a = HV(o.w) * s, e = HV(o.w + o.o) * s; if (o.w + o.o > 0) { c.fillStyle = CO; c.fillRect(x - 100 * s, b - e, 200 * s, e); c.fillStyle = CW; c.fillRect(x - 100 * s, b - a, 200 * s, a); if (o.mix > 0) { c.globalAlpha = o.mix; c.fillStyle = '#D9DDA6'; c.fillRect(x - 100 * s, b - e, 200 * s, e); for (let i = 0; i < 44; i++) { const w = i % 2; c.fillStyle = w ? CW : CO; c.beginPath(); c.arc(x + ((i * .618 % 1) - .5) * 150 * s, b - (.12 + (i * .37 % 1) * .85) * e + (w ? 1 : -1) * (1 - o.mix) * 60 * s, (4 + i % 4 * 2) * s, 0, TAU); c.fill(); } c.globalAlpha = 1; } } if (o.open > 0) { c.fillStyle = o.w > 0 ? CW : CO; c.fillRect(x - 8 * s, b, 16 * s, 80 * s); } c.restore();
  p(); c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 6 * s; c.stroke(); p(); c.strokeStyle = 'rgba(84,101,93,.6)'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#54655D'; c.beginPath(); c.arc(x, t + 262 * s, 14 * s, 0, TAU); c.fill(); c.save(); c.translate(x, t + 262 * s); c.rotate((o.open > 0 ? 1 : 0) * Math.PI / 2); c.fillStyle = '#EEF4F1'; c.fillRect(-10 * s, -3 * s, 20 * s, 6 * s); c.restore();
}
function g2(V, dt, d, k) {
  if (kit.held('ck') && open > .05 && !S.dr) { const q = open * 12 * dt; if (S.w > 0) S.w = Math.max(0, S.w - q); else S.lost += q; if (S.lost > 3.6) { kit.end_(true); open = 0; endD(); push(); } }
  const f = sf(), b = bk2(), h = kit.held('po'), li = d && d.n[0] === 'l' ? +d.n[1] : -1, got = S.p ? V0 - S.w : 0, mix = S.p ? (an < 1 ? clamp(1.4 - an * 1.4, 0, 1) : 0) : 0;
  V.back = (c) => { W.shadow(b.x, b.y + 4 * k, 120 * k); glass(W, c, b.x, b.y, 150 * k, 92 * k, { q: 14 * k, lv: got * .95 * k + S.lost * .95 * k, col: CW, in: (z) => { if (S.lost > .2) { z.fillStyle = CO; z.fillRect(b.x - 75 * k, b.y - (got + S.lost) * .95 * k, 150 * k, Math.max(4, S.lost * 2) * k); } } }); if (open > .05) { c.fillStyle = S.w > 0 ? CW : CO; c.fillRect(b.x - 3 * k, f.t + 312 * f.s, 6 * k, b.y - got * .95 * k - f.t - 312 * f.s); }
    sep(c, f.x, f.t, f.s, S.p ? { w: S.w, o: OIL - S.lost, mix, open } : { w: 0, o: 0, open: 0 });
    if (S.p && an >= 1) [0, 1].forEach((j) => { const i = 1 - j, q = laS(j); if (S.dr && j) return; if (S.ly[i]) { if (!S.w || !layered()) card(W, c, q, LAY[i], true); } else { slot(c, q, li >= 0); } if (!layered()) { c.strokeStyle = SUB; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x - q.w / 2 - 6, q.y); c.lineTo(f.x + (j ? 44 : 76) * f.s, q.y); c.stroke(); } }); if (S.p && an >= 1) LAY.forEach((t, i) => { if (!S.ly[i] && li !== i) card(W, c, laH(i), t); }); };
  kit.label('b', b.x, b.y + 14 * k, 'name', got > .5 ? `받은 액체 <b>${Math.round(got + S.lost)} mL</b>` : '비커'); kit.label('f', f.x - (tall() ? 150 : 170) * k, f.t + 20 * k, 'name', '분별 깔때기'); if (S.p && an < 1) kit.label('m', f.x - 180 * k, f.t + 130 * k, 'name', '층이 나뉘고 있어요'); if (S.p && an >= 1 && !layered()) kit.label('q', tall() ? W.W / 2 : laH(0).x, laH(0).y - 84, 'name', '<small>밀도의 단위: g/mL</small>'); if (layered() && !S.dr) { kit.label('o', f.x - 150 * k, sfB() - HV(S.w + OIL * .55) * f.s - 16, 'name', '식용유'); if (S.w > 12) kit.label('w', f.x - 130 * k, sfB() - HV(S.w * .4) * f.s - 16, 'name', '물'); }
  if (!S.p) { const p = h ? d : H2(); V.tools.push({ ...p, art: 'mix', held: h }); if (h) V.rings.push({ ...sfT(), r: 46 * k, hot: LEN(d, sfT()) < 200 * k }); else kit.label('t', p.x, p.y + W.tr + 8, 'name', '물 60 mL + 식용유 40 mL'); } else if (layered() && !S.dr) V.tools.push({ ...ck(), r: 30 * Math.max(.9, k), art: 'lr', held: kit.held('ck') });
  if (li >= 0) V.front = (c) => card(W, c, { ...laH(0), x: d.x, y: d.y }, LAY[li]);
}
function g3(V, dt, d, k) {
  const b = mb(), a = ap(), hm = d && d.n[0] === 'm' ? +d.n[1] : -1, m = S.m, mv = an < 1, done = mv ? m - 1 : m, e = mv ? an : 0, w = 150 * k, h = 170 * k, salt = '#C3E2EE';
  const got = [done > 0 ? 1 : m === 1 ? an : 0, done > 1 ? 1 : m === 2 ? an : 0, done > 2 ? 1 : m === 3 ? an : 0, done > 2 ? 1 : m === 3 ? an : 0];
  V.back = (c) => {
    W.shadow(b.x, b.y + 4 * k, w * .56); glass(W, c, b.x, b.y, w, h, { lv: done > 2 ? 0 : (done > 1 ? 84 : 118) * k * (1 - (mv ? e : 0)), col: 'rgba(255,255,255,0)', in: (z) => { const u = 1 - (mv ? e : 0), Y = b.y; if (done > 2) return; const l = 84 * k * u; z.fillStyle = salt; z.fillRect(b.x - w / 2, Y - l, w, l); if (done < 2) { z.fillStyle = CO; z.fillRect(b.x - w / 2, Y - l - 34 * k * u, w, 34 * k * u); } if (done < 1) pile(W, z, b.x, Y - 2 * k, w, 24 * k * u, '#C9A36A', '#8F6E3E'); } });
    if (hm >= 0) { c.strokeStyle = 'rgba(31,111,92,.8)'; c.setLineDash([10, 8]); c.lineWidth = 3; c.beginPath(); c.roundRect(b.x - w / 2 - 14 * k, b.y - h - 14 * k, w + 28 * k, h + 26 * k, 18 * k); c.stroke(); c.setLineDash([]); }
    if (m === 1) funnel(W, c, a.x, a.y, 290 * k, { lv: mv ? e : 1, col: salt, pour: mv, res: (z, x, y, q) => pile(W, z, x, y, q * 1.2, 34 * k * Math.min(1, (mv ? e : 1) * 2), '#C9A36A', '#8F6E3E') });
    if (m === 2) { const s = .88 * k, o = mv ? clamp(e * 1.5 - .5, 0, 1) : 1; glass(W, c, a.x, a.y + 6 * k, 140 * k, 84 * k, { q: 14 * k, lv: 62 * o * k, col: salt }); sep(c, a.x, a.y - 382 * s, s, { w: V0 * (1 - o), o: OIL, mix: mv ? clamp(1 - e * 3, 0, 1) : 0, open: mv && e > .34 ? 1 : 0 }); }
    if (m === 3) { const X = a.x - 80 * k, R = a.x + 120 * k, q = 1 - (mv ? e : 1), y0 = a.y - 44 * k; plate(W, c, X, y0, 190 * k, mv); c.lineJoin = c.lineCap = 'round'; const pipe = () => { c.beginPath(); c.moveTo(X + 20 * k, y0 - 150 * k); c.lineTo(R - 24 * k, y0 - 128 * k); c.quadraticCurveTo(R, y0 - 126 * k, R, y0 - 100 * k); c.stroke(); }; c.strokeStyle = 'rgba(84,101,93,.55)'; c.lineWidth = 17 * k; pipe(); c.strokeStyle = '#F4F9F8'; c.lineWidth = 12 * k; pipe(); if (mv) for (let i = 0; i < 6; i++) { const p = (W.t * .5 + i / 6) % 1; c.fillStyle = 'rgba(110,150,185,.7)'; c.beginPath(); c.arc(X + 20 * k + (R - X - 44 * k) * p, y0 - (150 - 22 * p) * k, 3.4 * k, 0, TAU); c.fill(); } glass(W, c, R, a.y, 110 * k, 130 * k, { lv: 84 * k * (1 - q), col: '#D5ECF5' }); flask(W, c, X, y0, 140 * k, 175 * k, { lv: 70 * k * q, col: salt, in: (z) => { if (mv) boil(W, z, X, y0, 100 * k, 70 * k * q, 12); pile(W, z, X, y0 - 2 * k, 116 * k, 9 * k * (1 - q), '#fff', '#C9D3CE'); } }); }
    GOT.forEach((t, i) => { const p = gj(i), v = got[i], gw = Math.min(104 * k, W.W * .085 + (tall() ? 60 : 0)); W.shadow(p.x, p.y + 3 * k, gw * .56); c.globalAlpha = v ? 1 : .5; glass(W, c, p.x, p.y, gw, 100 * k, { q: 12 * k, lv: i === 1 || i === 2 ? 60 * k * v : 0, col: i === 1 ? CO : '#D5ECF5', in: (z) => { if (i === 0) pile(W, z, p.x, p.y - 2 * k, gw, 34 * k * v, '#C9A36A', '#8F6E3E'); if (i === 3) pile(W, z, p.x, p.y - 2 * k, gw, 26 * k * v, '#fff', '#C9D3CE'); } }); c.globalAlpha = 1; });
    if (!mv && m < 3) MET.forEach((t, i) => { if (MO.indexOf(i) >= m && i !== hm) card(W, c, mH(i), t); });
  };
  kit.label('b', b.x, b.y + 14 * k, 'name', ['물 + 소금 + 모래 + 식용유', '물 + 소금 + 식용유', '물 + 소금', '빈 비커'][done]); GOT.forEach((t, i) => { if (got[i] >= 1) kit.label('g' + i, gj(i).x, gj(i).y + 12 * k, 'name', `<b>${t}</b>`); else kit.label('g' + i, gj(i).x, gj(i).y + 12 * k, 'name', '?'); }); if (m) kit.label('a', a.x, a.y - (m === 3 ? 300 : 372) * k, 'pill', `${MET[MO[m - 1]].replace('로 거르기', '').replace('하기', '')} <small>${['용해도 차', '밀도 차', '끓는점 차'][m - 1]}</small>`);
  if (hm >= 0) V.front = (c) => card(W, c, { ...mH(0), x: d.x, y: d.y }, MET[hm]);
}
function g4(V, dt, d, k) {
  const h = d && d.n[0] === 'u' ? +d.n[1] : -1; V.back = (c) => { [0, 1, 2].forEach((i) => { const b = bin(i), hot = h >= 0 && d.x > b.x && d.x < b.x + b.w && d.y < b.y + b.h + 20 * k; c.fillStyle = hot ? '#fff' : 'rgba(255,255,255,.62)'; c.strokeStyle = [MAIN, '#1C6AA3', '#C2412D'][i]; c.lineWidth = hot ? 7 : 4; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 24 * k); c.fill(); c.stroke(); let j = 0; USE.forEach((u, m) => { if (u[1] !== i) return; const y = b.y + 110 * k + (j++ + .5) * (b.h - 130 * k) / 2; if (S.us[m]) card(W, c, { x: b.x + b.w / 2, y, w: Math.min(320, b.w - 20), h: tall() ? 76 : 54 }, u[0], true); }); }); USE.forEach((u, i) => { if (!S.us[i] && h !== i) card(W, c, uH(i), u[0]); }); };
  [0, 1, 2].forEach((i) => kit.label('b' + i, binC(i).x, bin(i).y + 12 * k, 'pill', BIN[i])); if (h >= 0) V.front = (c) => card(W, c, { ...uH(0), x: d.x, y: d.y }, USE[h][0]);
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, busy: () => an < 1, MO, USE, pos: { H1, T1, cH, qS, H2, sfT, laH, laS, ck, ckO: () => ({ x: CK0().x + 90 * W.k, y: CK0().y }), mH, mT, uH, binC } };   // 자동 점검용
