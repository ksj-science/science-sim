// 달의 위상 변화 — ① 공과 전등 ② 지구에서 본 달 ③ 붙임딱지 ④ 까닭 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { MAIN, TOOL } from '../../lib/heat-world.js';
import '../../lib/stage-icons.js';
import { SkyWorld } from '../../lib/sky-world.js';

const TAU = Math.PI * 2, D = Math.PI / 180, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new SkyWorld(cv), P8 = [0, 1, 2, 3, 4, 5, 6, 7];
const POS = ['가', '나', '다', '라', '마', '바', '사', '아'], NAME = ['삭', '초승달', '상현달', '', '보름달(망)', '', '하현달', '그믐달'], NAMED = [0, 1, 2, 4, 6, 7], MONTH = 29.5, norm = (a) => ((a % 360) + 360) % 360, dA = (a) => norm(a + 180) - 180;
const ORDER = [4, 1, 6, 3, 0, 7, 2, 5], NORDER = [6, 4, 1, 0, 7, 2];   // 붙임딱지·이름표를 늘어놓는 차례(섞음)
const LIT = ['자리에 따라 달라진다', '언제나 절반이다', '공 전체이다'], WHY = ['지구 그림자가 달을 가려서', '달의 크기가 달라져서', '햇빛 받는 반쪽을 보는 방향이 달라져서'], FEAST = [['설날', '음력 1월 1일', 0], ['추석', '음력 8월 15일', 4]];

/* ───────── 상태 ───────── */
const fresh = () => ({ g: 'g1', lamp: false, th1: 0, seen: [], lit: 0, litN: 0, eye: false, th2: 0, turn: 0, full: false, fq: false, card: [], name: [], miss: 0, tries: 0, th4: 0, sh: 0, why: 0, whyN: 0, feast: [], feastN: 0 });
let S = fresh(), spoken = '', vis = 0, flash = 0;
const K = () => ({ g1: 'th1', g2: 'th2', g4: 'th4' })[S.g], th = () => (K() ? S[K()] : 0), idx = (a) => Math.round(norm(a) / 45) % 8, on = (a, i) => Math.abs(dA(a - i * 45)) < .5, inOrder = (o) => P8.filter((i) => o.includes(i));

/* ───────── 자리 ───────── */
const lay = () => {
  const t = W.tall, w = W.W, h = W.H, y0 = W.top + 4;
  if (t) { const R = Math.min(w * .37, (h - y0) * .3), x = R * 1.04 + 16, by = y0 + R * 2 + 12; return { x, y: y0 + R, R, sun: { x: Math.min(w - 40, x + R * 1.32), y: y0 + R }, px: 16, pw: w - 32, py: by, ph: h - by - 40 }; }
  const R = Math.min(w * .2, (h - y0 - 44) / 2), x = R * 1.04 + 22, px = x + R * 1.52; return { x, y: y0 + R, R, sun: { x: x + R * 1.3, y: y0 + R }, px, pw: w - px - 20, py: y0, ph: h - y0 - 44 };
};
const OR = .56, PR = .86, at = (a, r) => { const q = lay(); return { x: q.x + q.R * r * Math.cos(a * D), y: q.y - q.R * r * Math.sin(a * D) }; }, orb = (a = th()) => at(a, OR), mr = () => lay().R * .09, sr = () => lay().R * .135, slot = (i) => at(i * 45, PR);
const win = () => { const q = lay(), r = Math.min(q.pw * .3, q.ph * (W.tall ? .3 : .27)); return { x: q.px + q.pw / 2, y: q.py + r + (W.tall ? 44 : 52), r }; };
const home = () => { const q = lay(); return { x: q.px + q.pw / 2, y: q.py + q.ph * .42 }; };
const sticker = (j) => { const q = lay(), n = 4, r = Math.min(q.pw / 11, q.ph / 7.5, 54), y = q.py + q.ph * .5 + (Math.floor(j / n) - .5) * r * 2.7; return { x: q.px + q.pw / 2 + (j % n - 1.5) * r * 2.6, y, r }; };
const stack = (n, w0, down = 0) => (i) => { const q = lay(), w = Math.min(q.pw - 10, w0), h = 52; return { x: q.px + q.pw / 2, y: q.py + (W.tall ? 108 : q.ph * .36) + down + i * (h + (W.tall ? 12 : 18)), w, h }; };
const nameAt = (j) => { const q = lay(), w = Math.min(170, (q.pw - 40) / 3); return { x: q.px + q.pw / 2 + (j % 3 - 1) * (w + 16), y: q.py + q.ph * .5 + (Math.floor(j / 3) - .5) * 76, w, h: 52 }; };
const litAt = stack(3, 330), whyAt = stack(3, 440), feastAt = stack(2, 300), ansAt = () => { const q = lay(); return { x: q.px + q.pw / 2, y: q.py + (W.tall ? 44 : q.ph * .17), w: Math.min(q.pw - 10, 440), h: 58 }; };

/* ───────── 틀 ───────── */
let shell;
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (f, t, x) => kit.hint(f, t, x), look = (f, text) => ({ target: '#scene', point: kit.at(f), action: 'look', text }), fwd = (x, s = 45) => () => H(orb, () => orb(th() + s), x);
const MISSIONS = [
  { id: 'lamp', tab: 'g1', label: '전등', text: '어두운 교실이에요. 공은 달, 전등은 태양이에요. 전등을 끌어 빈자리에 놓아 보세요', ok: () => S.lamp, hint: () => H(home, () => lay().sun, '전등을 점선 동그라미로 끌어요') },
  { id: 'visit8', tab: 'g1', label: '사진8장', text: '공을 끌어 카메라 둘레를 한 바퀴 돌며, 여덟 곳에서 사진을 찍어 보세요', ok: () => S.seen.length === 8, hint: fwd('공을 화살표 방향으로 둥글게 끌어요') },
  { id: 'lit', tab: 'g1', label: '빛받는쪽', text: '여덟 자리의 공을 위에서 내려다본 모습이에요. 공에서 전등 빛을 받는 부분은 얼마만큼인가요?', ok: () => S.lit === 2, hint: () => look(() => orb(90), '여덟 공의 밝은 부분을 견주어 봐요. 그다음 알맞은 카드를 빈칸에 놓아요') },
  { id: 'seen', tab: 'g2', label: '지구의눈', text: '이제 진짜 달이에요. 눈을 끌어 지구에 놓고, 지구에서 달을 바라보세요', ok: () => S.eye, hint: () => H(home, () => lay(), '눈을 가운데 지구로 끌어요') },
  { id: 'lap', tab: 'g2', label: '한달', text: '달을 끌어 지구 둘레를 한 바퀴 공전시켜 보세요. 지구에서 본 달은 어떻게 달라지나요?', ok: () => S.turn >= 360, hint: fwd('달을 화살표 방향으로 둥글게 끌어요') },
  { id: 'full', tab: 'g2', label: '보름달', text: '지구에서 둥근 보름달이 보이려면, 달은 어디에 있어야 할까요? 달을 끌어 놓아 보세요', ok: () => S.full, hint: () => look(win, '달을 옮기며 이 창에서 둥근 달을 찾아요') },
  { id: 'fq', tab: 'g2', label: '상현달', text: '이번에는 오른쪽이 둥근 반달(상현달)이 보이는 곳에 달을 놓아 보세요', ok: () => S.fq, hint: () => look(win, '달을 옮기며 이 창에서 오른쪽만 밝은 반달을 찾아요') },
  { id: 'cards', tab: 'g3', label: '붙임딱지', text: '붙임딱지를 끌어, 여덟 자리마다 지구에서 본 달의 모양을 붙여 보세요', ok: () => S.card.length === 8, hint: () => look(() => sticker(ORDER.findIndex((i) => !S.card.includes(i))), '붙임딱지를 하나 골라요. 그 모양으로 보이는 자리를 찾아 빈칸에 붙여요') },
  { id: 'names', tab: 'g3', label: '이름', text: '달의 이름표를 끌어 알맞은 모양에 붙여 보세요', ok: () => S.name.length === 6, hint: () => look(() => nameAt(NORDER.findIndex((i) => !S.name.includes(i))), '이름표를 하나 골라 알맞은 모양의 달에 붙여요') },
  { id: 'shadow', tab: 'g4', label: '그림자', text: '달 모양은 지구 그림자 때문에 바뀔까요? 달을 (나), (다)로 끌어 그림자가 닿는지 보세요', ok: () => S.sh >= 3, hint: () => H(orb, () => orb(S.sh & 1 ? 90 : 45), '달을 (나), (다) 자리로 끌어요') },
  { id: 'after', tab: 'g4', label: '까닭', text: '그렇다면 달의 모양이 달라져 보이는 까닭은 무엇일까요?', ok: () => S.why === 3, hint: () => look(ansAt, '알맞은 카드를 골라 이 빈칸에 놓아요') },
  { id: 'feast', tab: 'g4', label: '명절', text: '음력 날짜는 달의 모양을 따라요. 설날과 추석에 달은 어디에 있을까요? 카드를 끌어 놓아 보세요', ok: () => S.feast.length === 2, hint: () => look(() => feastAt(S.feast.includes(0) ? 1 : 0), '안쪽에 적힌 음력 날짜를 보고, 카드를 알맞은 달에 놓아요') },
];
const GROUPS = [{ id: 'g1', tab: '1 공과 전등', name: '공과 전등' }, { id: 'g2', tab: '2 지구와 달', name: '지구에서 본 달' }, { id: 'g3', tab: '3 붙임딱지', name: '달의 위상' }, { id: 'g4', tab: '4 까닭', name: '달라지는 까닭' }];
shell = new StageShell({
  unit: '22-1-7-2-03', title: '달의 위상 변화', version: 2, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 붙임딱지: `${S.card.length}/8`, 틀린횟수: S.miss, 이름: `${S.name.length}/6` }), snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const a = Math.round(norm(th())), i = idx(a);
  if (!shell.locked) window.SimBridge.setState({ tab: ['model', 'orbit', 'stickers', 'reason'][G.indexOf(S.g)], angleDeg: a, position: POS[i], phaseName: on(a, i) ? NAME[i] : '', litPercent: Math.round((1 - Math.cos(a * D)) * 50), daysAfterNew: Math.round(a / 360 * MONTH * 10) / 10, visited: inOrder(S.seen).map((k) => POS[k]).join(), cardsPlaced: S.card.length, cardMistakes: S.miss, namesPlaced: S.name.length, predictionAfter: ['', ...WHY][S.why], taskFull: S.full, taskFirstQuarter: S.fq, showSeenHalf: S.eye, showShadow: S.g === 'g4' });
  shell.check();
}
const KEYS = { g1: ['lamp', 'th1', 'seen', 'lit'], g2: ['eye', 'th2', 'turn', 'full', 'fq'], g3: ['card', 'name'], g4: ['th4', 'sh', 'why', 'feast'] };
function go(g) { kit.end_(true); if (shell.groupDone(g)) { const f = fresh(); KEYS[g].forEach((k) => { S[k] = f[k]; }); } S.g = g; enter(); }
function enter() { spoken = ''; W.setMode('night'); vis = th(); shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.lit === 2) return say('g1', '공은 늘 <b>전등을 향한 절반</b>이 밝아요. 카메라에서는 그 절반이 자리마다 다르게 보여요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.fq) return say('g2', '달은 약 한 달에 한 바퀴 <b>시계 반대 방향으로 공전</b>해요. 그동안 지구에서 본 모양이 달라져요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.name.length === 6) return say('g3', '달의 모양(<b>위상</b>)은 삭 → 초승달 → 상현달 → 보름달 → 하현달 → 그믐달 → 삭으로 되풀이돼요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.feast.length === 2) return say('g4', '달이 공전하면 <b>태양, 지구, 달의 위치</b>가 달라져서, 지구에서 보이는 달의 모양이 달라져요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, d = kit.d; kit.begin(); if (d && shell.locked) kit.end_(true);
  vis += dA(th() - vis) * Math.min(1, dt * 14); flash = Math.max(0, flash - dt * 2.5); const q = lay(); V.back = (c) => plan(c, q); panel(V, q, d); V.front = (c) => front(c, q, d); kit.end(); W.V = V;
};
function plan(c, q) {   // 위에서 내려다본 모습
  const { x, y, R } = q, one = S.g === 'g1', lit = !one || S.lamp, r = mr();
  if (one) { c.fillStyle = 'rgba(150,130,100,.16)'; c.beginPath(); c.arc(x, y, R * 1.02, 0, TAU); c.fill(); if (lit) { const g = c.createLinearGradient(q.sun.x, 0, x - R, 0); g.addColorStop(0, 'rgba(255,236,180,.42)'); g.addColorStop(1, 'rgba(255,236,180,.04)'); c.fillStyle = g; c.beginPath(); c.moveTo(q.sun.x - 26, y - 20); c.lineTo(x - R * 1.2, y - R * .92); c.lineTo(x - R * 1.2, y + R * .92); c.lineTo(q.sun.x - 26, y + 20); c.fill(); } }
  if (S.g === 'g4') { const e = R * .11, g = c.createLinearGradient(x, 0, x - R, 0); g.addColorStop(0, 'rgba(0,0,8,.95)'); g.addColorStop(.45, 'rgba(0,0,8,.8)'); g.addColorStop(1, 'rgba(0,0,8,0)'); c.fillStyle = g; c.strokeStyle = 'rgba(170,190,230,.6)'; c.lineWidth = 1.5; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(x, y - e); c.lineTo(x - R * .98, y - e * .55); c.lineTo(x - R * .98, y + e * .55); c.lineTo(x, y + e); c.fill(); c.stroke(); c.setLineDash([]); if (S.why !== 3) W.text('지구 그림자', x - R * .32, y + e + 13, 15, '#C9D6F2', 'center', 600); }
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.setLineDash([7, 7]); c.beginPath(); c.arc(x, y, R * OR, 0, TAU); c.stroke(); c.setLineDash([]);
  if (lit) { const n = one ? 0 : 3; for (let i = 0; i < n; i++) { const yy = y + (i - 1) * R * .16; W.arrow(q.sun.x - R * .17, yy, q.sun.x - R * .29, yy, 6, '#FFC27A'); } if (!one) { const g = c.createRadialGradient(q.sun.x, y, 2, q.sun.x, y, R * .24); g.addColorStop(0, 'rgba(255,190,110,.9)'); g.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = g; c.beginPath(); c.arc(q.sun.x, y, R * .24, 0, TAU); c.fill(); c.fillStyle = '#FF9A4D'; c.beginPath(); c.arc(q.sun.x, y, R * .12, 0, TAU); c.fill(); } W.text(one ? '전등' : '태양', q.sun.x, y + R * .12 + (one ? 28 : 16), 16, '#fff'); }
  // 가운데: 카메라 또는 지구
  if (one) { c.save(); c.translate(x, y); c.rotate(-vis * D); c.fillStyle = '#EEF2F0'; c.beginPath(); c.roundRect(-R * .09, -R * .075, R * .16, R * .15, 6); c.fill(); c.fillStyle = '#5B6770'; c.fillRect(R * .07, -R * .045, R * .05, R * .09); c.fillStyle = 'rgba(140,200,255,.14)'; c.beginPath(); c.moveTo(R * .12, 0); c.lineTo(R * (OR + .06), -R * .1); c.lineTo(R * (OR + .06), R * .1); c.fill(); c.restore(); W.text('카메라', x, y + R * .15, 15, '#fff', 'center', 600); }
  else { W.globe(x, y, R * .11, 90, 0); c.fillStyle = 'rgba(6,12,30,.62)'; c.beginPath(); c.arc(x, y, R * .11, Math.PI / 2, -Math.PI / 2); c.fill(); W.text('지구', x, y + R * .11 + 14, 15, '#fff', 'center', 600); if (S.eye && S.g !== 'g3' && !(S.g === 'g4' && S.why === 3)) { const e = orb(vis); c.strokeStyle = 'rgba(140,203,255,.75)'; c.lineWidth = 2; c.setLineDash([6, 7]); c.beginPath(); c.moveTo(x + R * .12 * Math.cos(vis * D), y - R * .12 * Math.sin(vis * D)); c.lineTo(e.x, e.y); c.stroke(); c.setLineDash([]); } }
  // 여덟 자리
  const pf = (p) => { const s = sr() * 1.13; c.beginPath(); c.roundRect(p.x - s, p.y - s, s * 2, s * 2, 7); }, quizL = one && S.seen.length === 8 && S.lit !== 2, blind = quizL || (S.g === 'g2' && S.turn >= 360 && !S.fq), feastT = S.g === 'g4' && S.why === 3;   // blind: 사진을 치우고 스스로 찾는 때
  const ring = quizL || S.g === 'g3' || (S.g === 'g4' && S.sh >= 3 && S.why === 3), ph = one ? S.seen : S.g === 'g2' ? P8.filter((i) => S.turn >= i * 45 - .5 && S.eye) : S.g === 'g3' ? S.card : P8;
  P8.forEach((i) => { const p = slot(i), o = orb(i * 45), l = at(i * 45, OR - .22); if (ring) W.half(o.x, o.y, r * (quizL ? 1.15 : .8), one ? { lit: '#FFFDF6' } : {}); else { c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(o.x, o.y, 4, 0, TAU); c.fill(); }
    W.text(feastT ? `약 ${Math.floor(i * MONTH / 8) + 1}일` : `(${POS[i]})`, l.x, l.y, 16, '#DCE6FA', 'center', 600); if (blind) return; if (ph.includes(i)) { pf(p); c.fillStyle = '#060B1A'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); W.moon(p.x, p.y, sr() * .88, i * 45, { ball: one }); } else if (S.g !== 'g4') { c.strokeStyle = 'rgba(200,215,245,.55)'; c.lineWidth = 2.5; c.setLineDash([6, 6]); pf(p); c.stroke(); c.setLineDash([]); }
    if ((S.g === 'g3' && S.name.includes(i)) || (S.g === 'g4' && NAME[i])) { const s = i % 4 === 2; W.text(NAME[i], p.x + (s ? sr() * 1.13 + 9 : 0), p.y + (s ? 0 : i === 1 ? -sr() * 1.13 - 13 : sr() * 1.13 + 14), 16, '#fff', s ? 'left' : 'center'); }; });
  if (!ring) { if (lit && (S.g !== 'g2' || S.eye)) W.spin(x, y, R * (OR + .13), vis + 14, vis + 36, '#fff', 4); const o = orb(vis); W.half(o.x, o.y, r, one ? { lit: '#FFFDF6', off: !lit } : {}); if (S.eye && !one) { c.strokeStyle = '#5FB4FF'; c.lineWidth = 5; c.beginPath(); c.arc(o.x, o.y, r + 3, (180 - vis - 90) * D, (180 - vis + 90) * D); c.stroke(); } }
}
function view(c, one) {   // 카메라·지구에서 본 모습
  const v = win(), r = v.r; c.fillStyle = '#060B1A'; c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke();
  if (one) { c.save(); c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.clip(); c.fillStyle = '#4A3E32'; c.fillRect(v.x - 4, v.y + r * .6, 8, r); c.restore(); }
  if (one || S.eye) W.moon(v.x, v.y, r * .66, one && !S.lamp ? 0 : vis, { ball: one, dim: '#1B2338' }); if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash * .7})`; c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.fill(); }
}
const quiz = () => (S.g === 'g1' && S.seen.length === 8 ? { a: LIT, at: litAt, k: 'lit', ok: 2 } : S.g === 'g4' && S.sh >= 3 && S.why !== 3 ? { a: WHY, at: whyAt, k: 'why', ok: 3 } : null), quizN = () => { const q = quiz(); return q && S[q.k] !== q.ok ? q : null; }, feasting = () => S.g === 'g4' && S.why === 3 && S.feast.length < 2;
function panel(V, q, d) {
  const x = q.px + q.pw / 2, v = win(), Q = quiz(), one = S.g === 'g1', ty = v.y - v.r - 44, by = v.y + v.r + 14, i = idx(vis);
  if (one && !Q) { if (!S.lamp) tool(V, 'lamp', 'lamp', '전등', d); else kit.label('w', x, ty, 'name', '카메라로 찍은 공'), kit.label('n', x, by, 'pill', `사진 ${S.seen.length}/8장`); }
  if (S.g === 'g2') { if (!S.eye) tool(V, 'eye', 'eye', '관측자의 눈', d); else { kit.label('w', x, ty, 'name', '지구에서 본 달'); const a = S.turn < 360 ? clamp(vis, 0, 360) : on(vis, i) ? i * 45 : norm(vis); kit.label('n', x, by, 'pill', `삭에서 ${Math.round(a / 360 * MONTH)}일 뒤`); if (S.turn < 360) kit.label('n2', x, by + 54, 'name', a < 1 ? '<b>삭</b>: 밝은 쪽이 지구 반대편을 향해 보이지 않아요' : '밝은 쪽은 햇빛을 받는 쪽, 파란 선은 지구에서 보이는 쪽이에요'); } }
  if (S.g === 'g3') kit.label('w', x, q.py + (W.tall ? 4 : q.ph * .08), 'name', S.card.length < 8 ? '지구에서 본 달 붙임딱지' : S.name.length < 6 ? '달의 이름' : '달의 위상');
  if (S.g === 'g4') { if (S.sh < 3) { kit.label('w', x, ty, 'name', '지구에서 본 달'); kit.label('n', x, by, 'pill', on(vis, 4) ? '실제로는 그림자의 위나 아래로 비껴 지나가요' : on(vis, 1) || on(vis, 2) ? '그림자는 닿지 않는데, 달 모양은 바뀌었어요' : '달을 옮겨 보세요'); } else if (feasting()) kit.label('w', x, feastAt(0).y - 86, 'name', '우리나라의 명절'); }
  if (Q) kit.label('w', x, ansAt().y - 72, 'name', one ? '빛을 받는 부분은' : '달의 모양이 달라져 보이는 까닭은');
  kit.note(W.tall && S.g === 'g2' && S.eye && S.turn < 360 ? '' : S.g === 'g4' ? '보름달도 보통은 지구 그림자의 위나 아래로 비껴 지나가요.' : S.g === 'g1' ? '위에서 내려다본 교실이에요. 실제 전등 빛은 직접 바라보지 않아요.' : '북극 위에서 내려다본 모습이에요. 크기와 거리는 실제와 달라요.');
}
function tool(V, id, art, name, d) { const h = kit.held(id), p = h ? d : home(), t = id === 'lamp' ? lay().sun : lay(); V.rings.push({ x: t.x, y: t.y, r: id === 'lamp' ? W.tr * .9 : lay().R * .16, hot: h && kit.near(d.x, d.y, t, W.tr * 1.6) }); V.tools.push({ x: p.x, y: p.y, art, held: h }); if (!h) kit.label(id, p.x, p.y + W.tr + 8, 'name', name); }
const canMoon = () => (S.g === 'g1' ? S.lamp && S.seen.length < 8 : S.g === 'g2' ? S.eye && !S.fq : S.g === 'g4' && S.sh < 3);
function front(c, q, d) {
  const one = S.g === 'g1', Q = quiz(), h = (n) => d && d.n === n; if (one && S.lamp) { W.tool({ ...q.sun, art: 'lamp', r: W.tr * .8, fixed: true }); }
  if ((one && S.lamp && !Q) || (S.g === 'g2' && S.eye) || (S.g === 'g4' && S.sh < 3)) view(c, one);
  if (canMoon()) { const o = orb(vis); c.strokeStyle = TOOL; c.lineWidth = h('moon') ? 9 : 7; c.beginPath(); c.arc(o.x, o.y, mr() + 11, 0, TAU); c.stroke(); }
  if (Q) { const a = ansAt(), done = S[Q.k] === Q.ok; if (done) W.tag(a, Q.a[Q.ok - 1], false, MAIN); else { c.fillStyle = 'rgba(255,255,255,.35)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.roundRect(a.x - a.w / 2, a.y - a.h / 2, a.w, a.h, a.h / 2); c.fill(); c.stroke(); c.setLineDash([]); Q.a.forEach((t, i) => { if (!h('q' + i)) W.tag(Q.at(i), t); }); } }
  if (S.g === 'g3') { const D8 = (o, i, held) => { c.fillStyle = '#0B1326'; c.beginPath(); c.arc(o.x, o.y, o.r + 5, 0, TAU); c.fill(); W.moon(o.x, o.y, o.r, i * 45); c.strokeStyle = TOOL; c.lineWidth = held ? 8 : 6; c.beginPath(); c.arc(o.x, o.y, o.r + 6, 0, TAU); c.stroke(); };
    if (S.card.length < 8) { ORDER.forEach((i, j) => { if (!S.card.includes(i) && !h('c' + j)) D8(sticker(j), i); }); if (d && d.n[0] === 'c') D8({ x: d.x, y: d.y, r: sticker(0).r }, ORDER[+d.n[1]], true); }
    else if (S.name.length < 6) { NORDER.forEach((i, j) => { if (!S.name.includes(i) && !h('n' + j)) W.tag(nameAt(j), NAME[i]); }); if (d && d.n[0] === 'n') W.tag({ ...nameAt(0), x: d.x, y: d.y }, NAME[NORDER[+d.n[1]]], true); } }
  if (S.g === 'g4' && S.why === 3) { FEAST.forEach((f, i) => { if (S.feast.includes(i)) { const p = slot(f[2]); W.text(f[0], p.x, p.y - sr() * 1.13 - 15, 19, '#FFD9A8'); } else if (feasting() && !h('f' + i)) W.tag(feastAt(i), `${f[0]} (${f[1]})`); }); }
  if (d && Q && d.n[0] === 'q') W.tag({ ...Q.at(0), x: d.x, y: d.y }, Q.a[+d.n[1]], true); if (d && d.n[0] === 'f') { const f = FEAST[+d.n[1]]; W.tag({ ...feastAt(0), x: d.x, y: d.y }, `${f[0]} (${f[1]})`, true); }
}

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const at_ = (n, q, r) => (Math.hypot(x - q.x, y - q.y) < r ? { n, x: q.x, y: q.y } : null), bx = (n, o) => (Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.h / 2 + 5 ? { n, x: o.x, y: o.y } : null), any = (n, a, f) => { for (const i of a) { const r = f(n + i, i); if (r) return r; } return null; };
  if (S.g === 'g1' && !S.lamp) return at_('lamp', home(), W.tr * 1.2); if (S.g === 'g2' && !S.eye) return at_('eye', home(), W.tr * 1.2);
  const Q = quizN(); if (Q) { const r = any('q', [0, 1, 2], (n, i) => bx(n, Q.at(i))); if (r) return r; }
  if (S.g === 'g3') return S.card.length < 8 ? any('c', P8.filter((j) => !S.card.includes(ORDER[j])), (n, j) => at_(n, sticker(j), sticker(j).r + 12)) : any('n', NORDER.map((_, j) => j).filter((j) => !S.name.includes(NORDER[j])), (n, j) => bx(n, nameAt(j)));
  if (feasting()) return any('f', [0, 1].filter((i) => !S.feast.includes(i)), (n, i) => bx(n, feastAt(i)));
  return canMoon() ? at_('moon', orb(), Math.max(40, mr() * 2.4)) : null;
}
function move(d, x, y) {
  if (d.n !== 'moon') return; const q = lay(), a = Math.atan2(-(y - q.y), x - q.x) / D; if (Math.hypot(x - q.x, y - q.y) < q.R * .15) return; turn(dA(a - th()));
}
function turn(da) {   // 달(공)을 da만큼 공전. 자리 가까이에서는 딱 맞음
  const g = S.g, k = K(), o = S[k], free = g === 'g2' && S.turn >= 360; let n = o + da;
  if (g === 'g2' && !free) { if (n < -4 && o === 0) shell.bubble(orb(0).x, orb(0).y + 50, '화살표 방향으로 끌어 보세요', 1600); n = clamp(n, 0, 360); } const s = Math.round(n / 45) * 45; if (Math.abs(n - s) < 5) n = s; if (n === o) return;
  const lo = Math.min(o, n) - .01, hi = Math.max(o, n) + .01; for (let m = Math.ceil(lo / 45); m * 45 <= hi; m++) { const i = ((m % 8) + 8) % 8; if (m * 45 !== o) sound.tock(); if (g === 'g1' && !S.seen.includes(i)) { S.seen = [...S.seen, i]; flash = 1; sound.shutter ? sound.shutter() : sound.ding(); push(); } if (g === 'g4') { if (i === 1) S.sh |= 1; if (i === 2) S.sh |= 2; } }
  S[k] = n; if (g === 'g2' && !free) { S.turn = Math.max(S.turn, n); if (S.turn >= 360) { S.th2 = 0; push(); } } else S[k] = norm(n);
}
function drop(d, cancel) {
  const n = d.n; if (n === 'moon') { settle(); return void push(); } if (cancel) return void sound.softLow(); const j = +n[1];
  if (n === 'lamp') { if (kit.near(d.x, d.y, lay().sun, W.tr * 1.8)) lamp(); else sound.softLow(); return; } if (n === 'eye') { if (kit.near(d.x, d.y, lay(), W.tr * 1.8)) eye(); else sound.softLow(); return; }
  if (n[0] === 'q') { const a = ansAt(); if (Math.abs(d.x - a.x) < a.w / 2 && Math.abs(d.y - a.y) < a.h) answer(j); else sound.softLow(); return; }
  let b = -1, m = lay().R * .27; P8.forEach((i) => { const e = Math.min(Math.hypot(d.x - slot(i).x, d.y - slot(i).y), Math.hypot(d.x - orb(i * 45).x, d.y - orb(i * 45).y) + 12); if (e < m) { m = e; b = i; } }); if (b < 0) return void sound.softLow();
  if (n[0] === 'c') stick(j, b); else if (n[0] === 'n') label(j, b); else feast(j, b);
}
function settle() { if (S.g !== 'g2' || S.turn < 360) return; const a = S.th2; if (!S.full) { if (Math.abs(dA(a - 180)) < 8) { S.th2 = 180; S.full = true; sound.chime(); shell.bubble(win().x, win().y + win().r + 62, '태양의 반대쪽에 있을 때, 밝은 반쪽이 모두 보여요', 3000); } } else if (Math.abs(dA(a - 90)) < 8) { S.th2 = 90; S.fq = true; shell.clearBubbles(); sound.chime(); talk(); } }
function lamp() { S.lamp = true; S.seen = [0]; flash = 1; sound.on ? sound.on() : sound.ding(); push(); }
function eye() { S.eye = true; sound.whoosh(); push(); }
function answer(i) { const Q = quizN(); if (!Q) return; S[Q.k] = i + 1; S[Q.k + 'N']++; if (i + 1 === Q.ok) { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); const a = ansAt(); shell.bubble(a.x, a.y + 36, Q.k === 'lit' ? '위에서 본 여덟 공의 밝은 부분을 견주어 보세요' : i ? '달의 크기는 늘 같아요. 모양만 달라져 보여요' : '(나), (다)에서 그림자가 달에 닿았나요?', 2600); } push(); }
const at8 = (i, t) => { const p = slot(i); sound.off(); shell.bubble(clamp(p.x, 170, W.W - 170), p.y + sr() + 8, t, 2600); };
function stick(j, b) { const i = ORDER[j]; S.tries++; if (S.card.includes(b)) { sound.softLow(); return; } if (i === b) { S.card = [...S.card, b]; shell.clearBubbles(); sound.ding(); } else S.miss++, at8(b, '지구에서 이 달을 바라보면, 밝은 반쪽이 어느 쪽에 얼마나 보일까요?'); push(); }
function label(j, b) { const i = NORDER[j]; S.tries++; if (i === b) { S.name = [...S.name, b]; shell.clearBubbles(); sound.ding(); talk(); } else at8(b, { 0: '삭은 달이 보이지 않을 때예요', 4: '보름달은 둥글게 보일 때예요' }[i] || (i < 4 ? '삭에서 보름달로 가는 동안에는 오른쪽이 밝아요' : '보름달에서 삭으로 가는 동안에는 왼쪽이 밝아요')); push(); }
function feast(j, b) { S.feastN++; if (FEAST[j][2] === b) { S.feast = [...S.feast, j]; shell.clearBubbles(); sound.chime(); talk(); } else at8(b, '동그라미 안쪽의 날짜와 카드의 음력 날짜를 견주어 보세요'); push(); }
function key() {
  if (S.g === 'g1') { if (!S.lamp) return lamp(); if (S.seen.length < 8) return void turn(45); if (S.lit !== 2) answer([0, 2, 1][S.litN % 3]); }
  else if (S.g === 'g2') { if (!S.eye) return eye(); if (S.fq) return; turn(45); settle(); push(); }
  else if (S.g === 'g3') { if (S.card.length < 8) { const b = P8.find((i) => !S.card.includes(i)), L = P8.filter((j) => !S.card.includes(ORDER[j])); stick(L[S.tries % L.length], b); } else if (S.name.length < 6) { const b = NAMED.find((i) => !S.name.includes(i)), L = NORDER.map((_, j) => j).filter((j) => !S.name.includes(NORDER[j])); label(L[S.tries % L.length], b); } }
  else if (S.sh < 3) { turn(45); push(); } else if (S.why !== 3) answer(S.whyN % 3); else if (feasting()) { const j = S.feast.includes(0) ? 1 : 0; feast(j, [2, 0, 4][S.feastN % 3]); }
}
W.onSize = () => { if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, ORDER, NORDER, pos: { lay, orb, home, slot, sticker, nameAt, litAt, whyAt, feastAt, ansAt } };   // 자동 점검용
