// 끓는점 차를 이용한 분리 — ① 물과 에탄올의 증류 ② 가열 그래프 읽기 ③ 소주 만들기·바닷물에서 물 얻기 ④ 원유와 액체 공기 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import { card, slot, glass, flask, plate, boil, steam } from '../../lib/stage-draw.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv);
Object.assign(ART, {
  lr: svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  tube: svg(50, 84, '<path d="M14 6h22v58q0 14-11 14T14 64z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M10 6h30" stroke="#54655D" stroke-width="4" stroke-linecap="round"/>'),
  match: svg(60, 70, '<path d="M30 34v32" stroke="#C89B63" stroke-width="7" stroke-linecap="round"/><path d="M30 4c3 9 13 13 13 25 0 8-6 13-13 13s-13-5-13-13c0-6 4-8 5-14 4 2 5 5 5 7 3-5 4-11 3-18z" fill="#E2672E"/><path d="M30 24c2 4 6 6 6 11 0 4-3 6-6 6s-6-2-6-6c0-5 4-7 6-11z" fill="#FFD76B"/>'),
  bowl: svg(80, 60, '<path d="M6 16h68q-3 36-34 36T6 16z" fill="#8C6A4A" stroke="#54412D" stroke-width="3"/><path d="M12 18h56q-1 8-4 13H16q-3-5-4-13z" fill="#8FC7DB"/><path d="M26 18l8-8 10 4-3 9zM44 20l9-6 7 7-8 5z" fill="#EAF6FB" stroke="#8FB9CB" stroke-width="2"/>'),
  film: svg(84, 60, '<path d="M8 18h68l-8 26q-26 10-52 0z" fill="#DDF0F7" stroke="#5C93AC" stroke-width="3" stroke-linejoin="round"/><path d="M18 24l10 16M34 24l8 18" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'),
});
/* ① 물 70 mL + 에탄올 30 mL, 120 W. 물–에탄올 기체·액체 평형 자료(1기압): [액체 속 에탄올 몰분율, 기체 속 몰분율, 끓는 온도] */
const VLE = [[0, 0, 100], [.019, .17, 95.5], [.0721, .3891, 89], [.0966, .4375, 86.7], [.1238, .4704, 85.3], [.1661, .5089, 84.1], [.2337, .5445, 82.7], [.2608, .558, 82.3]], ve = (x, c) => { for (let i = 1; i < VLE.length; i++) if (x <= VLE[i][0]) { const a = VLE[i - 1], b = VLE[i]; return a[c] + (b[c] - a[c]) * (x - a[0]) / (b[0] - a[0]); } return VLE[7][c]; };
const CUT = [20, 55, 80], RUN = [], END = [], PCT = [];   // RUN[5초마다] = [분, 온도, 남은 양 mL, 모은 양 mL]
{ let E = 30 * .789 / 46.07, O = 70 / 18.02, T = 20, e = 0, w = 0, tot = 0; for (let s = 0; END.length < 3; s++) { if (s % 5 === 0) RUN.push([s / 60, T, E * 58.4 + O * 18.02, tot]); const x = E / (E + O), b = ve(x, 2), C = E * 46.07 * 2.44 + O * 18.02 * 4.18 + 30; let Q = 120; if (T < b) { const d = Math.min(Q, (b - T) * C); T += d / C; Q -= d; if (Q <= 0) continue; } T = b; const n = Q / (x * 38600 + (1 - x) * 40650), y = ve(x, 1); E -= y * n; O -= (1 - y) * n; e += y * n * 58.4; w += (1 - y) * n * 18.02; tot += y * n * 58.4 + (1 - y) * n * 18.02; if (tot >= CUT[END.length]) { END.push(s / 60); PCT.push(Math.round(100 * e / (e + w))); e = w = 0; } } }
const at = (t) => RUN[Math.min(RUN.length - 1, Math.round(t * 12))], BOIL = RUN.find((r) => r[3] > .05)[0], TMAX = 24, BURN = ['잘 타요', '약하게 타요', '타지 않아요'];
/* ② */
const TAGS = ['주로 물이 나와요', '주로 에탄올이 나와요'], WHY = ['밀도가 더 작아서', '물에 잘 녹아서', '끓는점이 더 낮아서'], WHYA = 2;
/* ③ */
const CUP = ['진한 소금물', '물', '소금'], CUPA = 1;
/* ④ [이름, 끓는점] — 높은 자리(또는 먼저 나오는 차례)부터 */
const ORD = [[['석유 가스', '30 ℃ 이하'], ['휘발유', '30~140 ℃'], ['등유', '150~280 ℃'], ['경유', '230~350 ℃'], ['중유', '350 ℃ 이상']], [['질소', '−196 ℃'], ['아르곤', '−186 ℃'], ['산소', '−183 ℃']]], SHOW = [[2, 4, 0, 3, 1], [2, 0, 1]];

const fresh = () => ({ g: 'g1', n: 0, t: 0, br: [0, 0, 0], tag: [0, 0], why: -1, soju: false, sea: false, cup: -1, o0: Array(5).fill(0), o1: Array(3).fill(0) });
let S = fresh(), spoken = '', run = 0, lever = 0, bt = [0, 0, 0], bi = -1, sj = 0, se = 0;
const nx = () => (!S.soju ? 0 : !S.sea ? 1 : 2), ph4 = () => (S.o0.every(Boolean) ? 1 : 0), oo = () => (ph4() ? S.o1 : S.o0);

/* ───────── 자리 ───────── */
const tall = () => W.tall, LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), wrong = () => sound.softLow();
const gbox = () => (tall() ? { x: 34, y: W.ty + 210 * W.k, w: W.W - 68, h: W.H - W.ty - 210 * W.k - 44 } : { x: W.W * .52, y: W.top + 14, w: W.W * .48 - 34, h: W.H - W.top - 82 }), gbig = () => (tall() ? { x: 34, y: W.top + 16, w: W.W - 68, h: W.ty - W.top - 40 } : { x: 34, y: W.top + 14, w: W.W * .6, h: W.H - W.top - 82 });
const gr = () => ({ ...(S.g === 'g1' ? gbox() : gbig()), tMax: TMAX, lo: 20, hi: 120, xStep: 4, yStep: 20 });
const fl = () => { const k = W.k; return { x: W.W * (tall() ? .3 : .145), y: W.ty - 40 * k }; }, rc = () => { const k = W.k; return { x: W.W * (tall() ? .72 : .39), y: W.ty + 34 * k }; }, LEV = () => 120 * W.k, leverAt = () => { const r = fl(); return { x: r.x - LEV() / 2 + (run || S.n ? LEV() : 0) + lever, y: r.y + 36 * W.k }; };
const tubeH = () => (tall() ? { x: W.W * .5, y: W.ty + 128 * W.k } : { x: W.W * .22, y: W.H - 84 * W.k }), rcT = () => ({ x: rc().x, y: rc().y - 110 * W.k }), dish = (i) => { const k = W.k; return { x: W.W * (tall() ? [.2, .5, .8] : [.09, .25, .41])[i], y: W.ty + 8 * k }; }, matH = () => (tall() ? { x: W.W * .5, y: W.ty + 128 * W.k } : { x: W.W * .25, y: W.H - 84 * W.k });
const zone = (i) => { const q = W.graphXY(gr()), t = i ? (BOIL + END[0]) / 2 : (END[1] + END[2]) / 2 + 1.4; return { x: q.X(t), y: q.Y(at(t)[1]) }; };   // 0 = 물이 주로, 1 = 에탄올이 주로
const cardAt = (i, n) => { const w = tall() ? 330 : Math.min(340, W.W * .3), h = 56; return tall() ? { x: W.W / 2, y: W.ty + (n === 3 ? 170 : 90) * W.k + i * 74, w, h } : { x: W.W * .82, y: W.top + (n === 3 ? 220 : 150) * W.k + i * 76, w, h }; }, qSlot = () => { const q = cardAt(0, 3); return { ...q, y: q.y - 84 }; };
const sojuP = () => { const k = W.k; return { x: W.W * (tall() ? .4 : .32), y: W.ty + 10 * k }; }, bowlH = () => (tall() ? { x: W.W * .5, y: W.ty + (W.H - W.ty) * .5 } : { x: W.W * .82, y: W.top + 240 * W.k }), bowlT = () => ({ x: sojuP().x, y: sojuP().y - 372 * W.k });
const sea = () => { const k = W.k; return { x: W.W * (tall() ? .5 : .33), y: W.ty + 26 * k, w: 500 * k, h: 190 * k }; }, filmT = () => ({ x: sea().x, y: sea().y - 210 * W.k }), cupT = () => ({ x: sea().x, y: sea().y - 60 * W.k });
const tow = (i, n) => { const k = W.k, top = W.top + 60 * k, h = (W.ty - W.top - 70 * k) / n; return { x: W.W * (tall() ? .5 : .29), y: top + (i + .5) * h, w: tall() ? 300 : 320, h: Math.min(54, h - 10), hh: h }; }, ordH = (j, n) => { const w = 320, h = 56; return tall() ? { x: W.W / 2 + (n === 5 && j < 4 ? (j % 2 - .5) * (w + 20) : 0), y: W.ty + 80 * W.k + (n === 5 ? Math.floor(j / 2) : j) * 76, w, h } : { x: W.W * .77, y: W.top + (n === 5 ? 80 : 150) * W.k + j * 78 * Math.min(1, W.k * 1.05), w, h }; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const MISSIONS = [
  { id: 'heat', tab: 'g1', label: '가열하기', text: '물과 에탄올의 혼합물이에요. 손잡이를 밀어 가열하고, 나온 기체를 살펴보세요', ok: () => S.n >= 1, hint: () => H(leverAt, () => ({ x: leverAt().x + LEV(), y: leverAt().y }), '노란 손잡이를 오른쪽 끝까지 밀어요') },
  { id: 'swap', tab: 'g1', label: '나눠모으기', text: '시험관을 새것으로 바꾸어, 나중에 나오는 액체를 따로 모아 보세요', ok: () => S.n >= 3, hint: () => H(tubeH, rcT, '빈 시험관을 찬물에 끌어다 놓아요') },
  { id: 'burn', tab: 'g1', label: '불붙이기', text: '모은 순서대로 접시에 조금씩 덜었어요. 세 접시에 불을 대 보세요', ok: () => S.br.every(Boolean), hint: () => { const i = Math.max(0, S.br.indexOf(0)); return H(matH, () => ({ x: dish(i).x, y: dish(i).y - 30 * W.k }), '불을 접시 위로 끌어요. 세 접시를 모두 해 봐요'); } },
  { id: 'zone', tab: 'g2', label: '그래프읽기', text: '그래프의 어느 곳에서 에탄올이, 어느 곳에서 물이 주로 나왔을까요? 카드를 놓아 보세요', ok: () => S.tag.every(Boolean), hint: () => look(() => { const q = W.graphXY(gr()); return { x: q.X(11), y: q.Y(60) }; }, '물의 끓는점은 100 ℃, 에탄올의 끓는점은 78 ℃예요. 그래프의 온도와 견주어 봐요') },
  { id: 'why', tab: 'g2', label: '먼저나온까닭', text: '에탄올이 물보다 먼저 많이 끓어 나온 까닭은 무엇일까요?', ok: () => S.why === WHYA, hint: () => look(qSlot, '두 액체를 함께 가열할 때 무엇이 달랐는지 떠올려, 이 빈칸에 카드를 놓아요') },
  { id: 'soju', tab: 'g3', label: '소주만들기', text: '옛날에는 탁한 술을 끓여 맑은 소주를 얻었어요. 소줏고리 위에 찬물 그릇을 올려 보세요', ok: () => S.soju, hint: () => sj > 0 ? look(() => ({ x: sojuP().x + 250 * W.k, y: sojuP().y - 60 * W.k }), '무엇이 모이는지 살펴봐요') : H(bowlH, bowlT, '찬물 그릇을 소줏고리 맨 위로 끌어요') },
  { id: 'sea', tab: 'g3', label: '바닷물', text: '섬에 마실 물이 없어요. 바닷물 통에 투명한 덮개를 씌워 보세요', ok: () => S.sea, hint: () => H(bowlH, filmT, '투명한 덮개를 물통 위로 끌어요') },
  { id: 'cup', tab: 'g3', label: '모인액체', text: '가운데 컵에 모인 것은 무엇일까요? 알맞은 카드를 컵에 놓아 보세요', ok: () => S.cup === CUPA, hint: () => look(() => ({ x: sea().x, y: sea().y - 180 * W.k }), '바닷물에서 무엇이 기체로 되어 덮개에 맺혔는지 생각해 봐요') },
  { id: 'tower', tab: 'g4', label: '원유', text: '원유를 끓여 증류탑에 넣어요. 끓는점이 낮은 물질일수록 위층에서 나와요. 층마다 카드를 놓아 보세요', ok: () => S.o0.every(Boolean), hint: () => look(() => tow(0, 5), '맨 위층부터 생각해요. 카드의 끓는점을 서로 견주어 봐요') },
  { id: 'air', tab: 'g4', label: '액체공기', text: '아주 차가운 액체 공기를 천천히 데워요. 먼저 끓어 나오는 물질부터 차례로 놓아 보세요', ok: () => S.o1.every(Boolean), hint: () => look(() => tow(0, 3), '온도가 올라가며 가장 먼저 닿는 끓는점을 찾아요. 영하의 온도는 숫자가 클수록 낮아요') },
];
const GROUPS = [{ id: 'g1', tab: '1 증류하기', name: '증류하기' }, { id: 'g2', tab: '2 그래프 읽기', name: '그래프 읽기' }, { id: 'g3', tab: '3 생활 속 증류', name: '생활 속 증류' }, { id: 'g4', tab: '4 원유와 공기', name: '원유와 공기' }];
const shell = new StageShell({
  unit: '22-2-1-2-01', title: '끓는점 차를 이용한 분리', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ tubes: S.n + '/3', tower: S.o0.filter(Boolean).length + '/5' }),
  snapshot: () => ({ sc: { ...S, t: S.n ? END[S.n - 1] : 0 } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, minutes: Math.round(S.t), running: run ? '가열 중' : '멈춤', tubes: S.n, burn: S.br.map((b, i) => (b ? BURN[i] : '-')).join(' / '), ethanolZone: !!S.tag[1], waterZone: !!S.tag[0], reason: S.why < 0 ? '' : WHY[S.why], soju: S.soju, seaWater: S.sea, collected: S.cup < 0 ? '' : CUP[S.cup], tower: S.o0.filter(Boolean).length, air: S.o1.filter(Boolean).length });
  shell.check();
}
const KEYS = { g1: ['n', 't', 'br'], g2: ['tag', 'why'], g3: ['soju', 'sea', 'cup'], g4: ['o0', 'o1'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  const dk = { g1: .46, g2: .56, g3: .6, g4: .6 }[S.g], dw = { g1: .69, g2: .74, g3: .74, g4: .78 }[S.g]; if (W.deskTall !== dk || W.deskWide !== dw) { W.deskTall = dk; W.deskWide = dw; W.size(); }
  S.t = S.n ? END[S.n - 1] : 0; if (S.why !== WHYA) S.why = -1; if (S.cup !== CUPA) S.cup = -1; spoken = ''; run = lever = 0; bi = -1; bt = [0, 0, 0]; sj = S.soju ? 1 : 0; se = S.sea ? 1 : 0; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.br.every(Boolean)) return say('g1', '혼합물을 끓여 나온 기체를 식혀 다시 액체로 모으는 것이 <b>증류</b>예요. 먼저 모은 액체에 에탄올이 많아요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.why === WHYA) return say('g2', '<b>끓는점이 낮은</b> 물질이 먼저 많이 끓어 나와요. 그래서 끓는점 차로 액체 혼합물을 분리해요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.cup === CUPA) return say('g3', '바닷물에서 <b>물만 기체</b>가 되고, 덮개에서 식어 다시 물이 되었어요. 소금은 <b>끓는점이 훨씬 높아</b> 통에 남아요', '다음', () => go('g4'));
  if (S.g === 'g4' && ph4() && S.o1.every(Boolean)) return say('g4', '끓는점이 다른 물질이 섞여 있으면, <b>끓는점 차</b>로 여러 물질을 나누어 얻을 수 있어요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, y, t, ms); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), any = (N, f) => { for (let i = 0; i < N; i++) { const r = f(i); if (r) return r; } return null; };
  if (S.g === 'g1') { if (run) return null; if (!S.n) return it('lever', leverAt(), 54); if (S.n < 3) return it('tube', tubeH()); return S.br.every(Boolean) || bi >= 0 ? null : it('match', matH()); }
  if (S.g === 'g2') return !S.tag.every(Boolean) ? any(2, (i) => (S.tag[i] ? null : box('z' + i, cardAt(i, 2)))) : S.why === WHYA ? null : any(3, (i) => box('w' + i, cardAt(i, 3)));
  if (S.g === 'g3') { const p = nx(); return p < 2 ? ((p ? se : sj) ? null : it('put', bowlH())) : S.cup === CUPA ? null : any(3, (i) => box('c' + i, cupC(i))); }
  const p = ph4(), L = SHOW[p]; return any(L.length, (j) => (oo()[L[j]] ? null : box('o' + L[j], ordH(j, L.length))));
}
const cupC = (i) => (tall() ? { ...cardAt(i, 2), y: W.ty + 110 * W.k + i * 74 } : cardAt(i, 2));
function move(d) { if (d.n === 'lever') lever = clamp(d.x - (d.x0 - d.dx), 0, LEV()); }
function drop(d, cancel) {
  const n = d.n, i = +n[1], k = W.k; if (n === 'lever') { const l = lever; lever = 0; if (!cancel && l > LEV() * .6) start(); return; } if (cancel) return; shell.clearBubbles();
  if (n === 'tube' && LEN(d, rcT()) < 180 * k) start();
  if (n === 'match') { let b = -1; [0, 1, 2].forEach((j) => { const v = Math.abs(d.x - dish(j).x); if (v < 110 * k && Math.abs(d.y - dish(j).y) < 170 * k && (b < 0 || v < Math.abs(d.x - dish(b).x))) b = j; }); if (b >= 0) burn(b); }
  if (n[0] === 'z') { const a = LEN(d, zone(0)), b = LEN(d, zone(1)); if (Math.min(a, b) < 130 * k) tagz(i, a < b ? 0 : 1); else if (d.x < gr().x + gr().w && d.y > gr().y && d.y < gr().y + gr().h) hi(d.x, d.y + 40, '액체가 끓어 나오는 동안인지 살펴봐요'); }
  if (n[0] === 'w') { const q = qSlot(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) why(i); }
  if (n === 'put') { const t = nx() ? filmT() : bowlT(); if (LEN(d, t) < 200 * k) put(); } if (n[0] === 'c' && LEN(d, cupT()) < 170 * k) cup(i);
  if (n[0] === 'o') { const N = oo().length; for (let j = 0; j < N; j++) { const q = tow(j, N); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < q.hh / 2) { order(i, j); break; } } }
  talk(); push();
}
function start() { if (run || S.n >= 3) return; run = 1; sound.soft(); push(); }
function burn(i) { if (bi >= 0) return; bi = i; bt[i] = .001; sound.soft(); }
function tagz(i, z) { if (i === z) { S.tag[i] = 1; sound.chime(); } else { wrong(); const p = zone(z); hi(p.x, p.y + 70 * W.k, z ? '이때 온도는 물의 끓는점보다 한참 낮아요' : '이때 온도는 100 ℃에 가까워요'); } }
function why(i) { S.why = i; if (i === WHYA) sound.chime(); else { wrong(); const q = qSlot(); hi(q.x, q.y - 130, i ? '물에 잘 녹는 것과 먼저 끓는 것은 관계가 없어요' : '밀도는 먼저 끓는 것과 관계가 없어요'); S.why = -1; } }
function put() { sound.soft(); if (nx()) se = .001; else sj = .001; }
function cup(i) { S.cup = i; if (i === CUPA) sound.chime(); else { wrong(); hi(sea().x, sea().y + 34 * W.k, i ? '소금은 이 온도에서 기체가 되지 않아요' : '소금물이 그대로 올라왔을까요? 덮개에 맺힌 것을 떠올려요'); S.cup = -1; } }
function order(i, j) { const o = oo(), N = o.length; if (i === j) { o[i] = 1; sound.chime(); } else { wrong(); const q = tow(j, N); hi(q.x, q.y + 26, i < j ? '이 물질은 끓는점이 더 낮아요. 더 먼저 나와요' : '끓는점이 더 낮은 물질이 있어요'); } }
function key() {
  if (S.g === 'g1') { if (run) return; if (S.n < 3) start(); else { const i = S.br.indexOf(0); if (i >= 0) burn(i); } }
  else if (S.g === 'g2') { if (!S.tag.every(Boolean)) { key.z = !key.z; const i = S.tag.indexOf(0); tagz(i, key.z ? 1 - i : i); } else if (S.why !== WHYA) { key.w = ((key.w ?? -1) + 1) % 3; why(key.w); } }
  else if (S.g === 'g3') { const p = nx(); if (p < 2) { if (!(p ? se : sj)) put(); } else if (S.cup !== CUPA) { key.c = ((key.c ?? -1) + 1) % 3; cup(key.c); } }
  else { const o = oo(), i = o.indexOf(0); if (i >= 0) { key.o = !key.o; order(i, key.o && i < o.length - 1 ? i + 1 : i); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; ({ g1, g2, g3, g4 })[S.g](V, dt, d, k); kit.end(); W.V = V; };
const band = (c, q, a, b, col) => { c.fillStyle = col; c.fillRect(q.X(a), q.Y(120), q.X(b) - q.X(a), q.Y(20) - q.Y(120)); }, ZC = ['rgba(226,103,46,.14)', 'rgba(140,140,120,.12)', 'rgba(28,106,163,.14)'];
const MIX = ['#D3C6EA', '#CBD3EE', '#BFE0EE'];   // 모은 액체 색(구별하려고 다르게 칠함)
function g1(V, dt, d, k) {
  if (run) { const o = S.t; S.t = Math.min(END[S.n], o + dt * (S.t < BOIL ? 1.6 : 1.9)); if (Math.floor(o) !== Math.floor(S.t)) sound.tick(S.t / TMAX); if (S.t >= END[S.n]) { S.n++; run = 0; sound.chime(); talk(); push(); } }
  const r = at(S.t), q0 = gr(), Q = W.graphXY(q0), f = fl(), R = rc(), g = { ...q0, series: [{ p: RUN.slice(0, Math.round(S.t * 12) + 1).map((e) => [e[0], e[1]]), col: '#C2412D', name: '혼합물' }] }, on = run && S.t >= BOIL, fw = (tall() ? 150 : 180) * k, fh = (tall() ? 176 : 226) * k, third = S.n >= 3;
  const bands = (c) => { [0, 1, 2].forEach((i) => { const a = i ? END[i - 1] : BOIL, b = Math.min(END[i], S.t); if (b > a) band(c, Q, a, b, ZC[i]); }); };
  [0, 1, 2].forEach((i) => { const a = i ? END[i - 1] : BOIL; if (S.n > i) kit.label('z' + i, Q.X((a + END[i]) / 2), Q.Y(34), 'name', `<b>${'①②③'[i]}</b>`); });
  if (third) {
    if (bi >= 0) { bt[bi] += dt * .8; if (bt[bi] >= 1) { S.br[bi] = 1; if (bi < 2) sound.ding(); else sound.softLow(); bi = -1; talk(); push(); } }
    V.back = (c) => { W.graph(g); bands(c); [0, 1, 2].forEach((i) => { const p = dish(i), w = 150 * k; W.shadow(p.x, p.y + 6 * k, w * .56); c.fillStyle = '#fff'; c.strokeStyle = SUB; c.lineWidth = 2.5; c.beginPath(); c.moveTo(p.x - w / 2, p.y - 32 * k); c.quadraticCurveTo(p.x - w * .4, p.y + 4 * k, p.x - w * .2, p.y + 4 * k); c.lineTo(p.x + w * .2, p.y + 4 * k); c.quadraticCurveTo(p.x + w * .4, p.y + 4 * k, p.x + w / 2, p.y - 32 * k); c.closePath(); c.fill(); c.stroke(); c.fillStyle = MIX[i]; c.beginPath(); c.ellipse(p.x, p.y - 32 * k, w * .47, 9 * k, 0, 0, TAU); c.fill(); const a = i < 2 && (S.br[i] || bi === i && bt[i] > .4) ? (i ? .45 : 1) : 0; if (a) { const h = 112 * k * a * (1 + Math.sin(W.t * 9 + i) * .06), s = w * .36 * (i ? .7 : 1); c.fillStyle = 'rgba(92,140,235,.55)'; c.beginPath(); c.moveTo(p.x - s, p.y - 34 * k); c.quadraticCurveTo(p.x - s * .8, p.y - 34 * k - h * .5, p.x + Math.sin(W.t * 6) * 6 * k, p.y - 34 * k - h); c.quadraticCurveTo(p.x + s * .8, p.y - 34 * k - h * .5, p.x + s, p.y - 34 * k); c.fill(); if (!i) { c.fillStyle = 'rgba(255,196,96,.75)'; c.beginPath(); c.moveTo(p.x - s * .5, p.y - 60 * k); c.quadraticCurveTo(p.x, p.y - 34 * k - h * .6, p.x + 4 * k, p.y - 34 * k - h * .9); c.quadraticCurveTo(p.x + s * .5, p.y - 34 * k - h * .5, p.x + s * .5, p.y - 60 * k); c.fill(); } } }); };
    [0, 1, 2].forEach((i) => { const p = dish(i); kit.label('d' + i, p.x, p.y + 18 * k, 'name', `<b>${'①②③'[i]}</b> <small>${['먼저', '중간에', '나중에'][i]} 모은 액체</small>`); if (S.br[i]) kit.label('b' + i, p.x, p.y - 220 * k, 'pill', BURN[i]); if (S.br.every(Boolean)) kit.label('e' + i, p.x, p.y - 220 * k + 46, 'name', `<small>부피의 약 ${PCT[i]} %가 에탄올</small>`); });
    if (!S.br.every(Boolean)) { const h = kit.held('match'); if (bi < 0) V.tools.push({ ...(h ? d : matH()), art: 'match', held: h }); else V.tools.push({ x: dish(bi).x, y: dish(bi).y - 80 * k, art: 'match', held: true }); if (h) [0, 1, 2].forEach((i) => { if (!S.br[i]) V.rings.push({ x: dish(i).x, y: dish(i).y - 34 * k, r: 40 * k, hot: Math.abs(d.x - dish(i).x) < 110 * k }); }); }
    return kit.note('세 접시에는 같은 양의 액체가 담겨 있어요. 실제 실험은 선생님과 함께 해요.');
  }
  const got = r[3] - (S.n ? CUT[S.n - 1] : 0), full = !run && S.n > 0, lv = full ? CUT[S.n - 1] - (S.n > 1 ? CUT[S.n - 2] : 0) : got, ty = R.y - 22 * k;
  V.back = (c) => {
    plate(W, c, f.x, f.y, 260 * k, run); c.strokeStyle = '#B9C5BF'; c.lineWidth = 12 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x - LEV() / 2, f.y + 36 * k); c.lineTo(f.x + LEV() / 2, f.y + 36 * k); c.stroke();
    const px = f.x + fw * .15, py = f.y - fh * .86, bx = R.x - 30 * k; c.lineJoin = 'round'; const pipe = () => { c.beginPath(); c.moveTo(px, py); c.lineTo(bx, py + 26 * k); c.quadraticCurveTo(R.x, py + 28 * k, R.x, py + 60 * k); c.lineTo(R.x, ty - 150 * k); c.stroke(); }; c.strokeStyle = 'rgba(84,101,93,.55)'; c.lineWidth = 20 * k; pipe(); c.strokeStyle = '#F4F9F8'; c.lineWidth = 15 * k; pipe();
    if (on) for (let i = 0; i < 9; i++) { const p = (W.t * .35 + i / 9) % 1, x = px + (bx - px) * p, y = py + 26 * k * p; c.fillStyle = `rgba(120,150,190,${.75 - p * .3})`; c.beginPath(); c.arc(x, y, 3.6 * k, 0, TAU); c.fill(); }
    glass(W, c, R.x, R.y, 210 * k, 190 * k, { lv: 140 * k, col: 'rgba(150,205,230,.7)' }); glass(W, c, R.x, ty, 66 * k, 200 * k, { q: 32 * k, t: 6, lv: Math.max(0, lv) * 3.6 * k, col: full ? MIX[S.n - 1] : MIX[S.n] }); if (on) { const p = (W.t * 1.6) % 1; c.fillStyle = '#8FB4D8'; c.beginPath(); c.arc(R.x, ty - 148 * k + p * p * (146 - lv * 3.6) * k, 4.5 * k, 0, TAU); c.fill(); }
    [[-74, -128], [70, -134], [-66, -96], [76, -98]].forEach((p, i) => { c.save(); c.translate(R.x + p[0] * k, R.y + p[1] * k); c.rotate(i + 1); c.fillStyle = 'rgba(255,255,255,.9)'; c.strokeStyle = '#9CC4D6'; c.lineWidth = 2; c.beginPath(); c.roundRect(-13 * k, -13 * k, 26 * k, 26 * k, 6 * k); c.fill(); c.stroke(); c.restore(); });
    const L = fh * .5 * r[2] / 100; flask(W, c, f.x, f.y, fw, fh, { lv: L, col: '#C6D6EC', in: (z) => { if (on) boil(W, z, f.x, f.y, fw * .8, L, 16); } }); c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(f.x - fw * .19, f.y - fh - 10 * k, fw * .38, 24 * k, 6 * k); c.fill(); c.strokeStyle = INK; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(f.x, f.y - fh - 60 * k); c.lineTo(f.x, f.y - 20 * k); c.stroke(); c.fillStyle = '#C2412D'; c.beginPath(); c.roundRect(f.x - 9 * k, f.y - fh - 72 * k, 18 * k, 32 * k, 6 * k); c.fill();
    W.graph(g); bands(c);
  };
  kit.label('T', tall() ? f.x - 128 * k : f.x, tall() ? f.y - fh * .82 : f.y - fh - 122 * k, 'pill', `${r[1].toFixed(1)} ℃`); kit.label('m', f.x, f.y + 70 * k, 'name', '물 + 에탄올'); kit.label('c', R.x, R.y + 14 * k, 'name', '찬물'); if (on) { kit.label('v', (f.x + R.x) / 2 + 10 * k, f.y - fh * .86 - 44 * k, 'name', '기체'); } if (on || full) kit.label('l', R.x + (tall() ? 74 : 72) * k + (tall() ? 60 : 24), ty - 210 * k, 'name', full ? `<b>${'①②③'[S.n - 1]}</b>` : '액체');
  if (!run) { if (!S.n) V.tools.push({ ...leverAt(), r: 30 * Math.max(.9, k), art: 'lr', held: kit.held('lever') }); else { const h = kit.held('tube'), p = h ? d : tubeH(); V.tools.push({ ...p, art: 'tube', held: h }); if (h) V.rings.push({ ...rcT(), r: 46 * k, hot: LEN(d, rcT()) < 180 * k }); else kit.label('tu', p.x + W.tr + 60, p.y - 14, 'name', '빈 시험관'); } }
}
function g2(V, dt, d, k) {
  const g = { ...gr(), series: [{ p: RUN.map((e) => [e[0], e[1]]), col: '#C2412D', name: '물 + 에탄올' }] }, Q = W.graphXY(g), z = S.tag.every(Boolean), hz = d && d.n[0] === 'z', hw = d && d.n[0] === 'w', done = S.why === WHYA;
  V.back = (c) => { W.graph(g); c.setLineDash([5, 6]); c.lineWidth = 2; [78, 100].forEach((T, i) => { c.strokeStyle = i ? '#1C6AA3' : '#B4671F'; c.beginPath(); c.moveTo(Q.X(0), Q.Y(T)); c.lineTo(Q.X(TMAX), Q.Y(T)); c.stroke(); }); c.setLineDash([]); [0, 1].forEach((i) => { if (S.tag[i]) band(c, Q, i ? BOIL : END[1], i ? END[0] : END[2], ZC[i ? 0 : 2]); else if (!z && !hz) card(W, c, cardAt(i, 2), TAGS[i]); }); [0, 1].forEach((i) => { if (S.tag[i]) { const p = zone(i); card(W, c, { x: clamp(p.x, g.x + 170, g.x + g.w - 122), y: p.y + 62 * k, w: 214, h: 46 }, TAGS[i], true); } }); if (hz) [0, 1].forEach((i) => { if (!S.tag[i] && +d.n[1] !== i) card(W, c, cardAt(i, 2), TAGS[i]); }); if (z) { if (done) card(W, c, qSlot(), WHY[WHYA], true); else { slot(c, qSlot(), hw); WHY.forEach((t, i) => { if (!kit.held('w' + i)) card(W, c, cardAt(i, 3), t); }); } } };
  if (hz) { V.front = (c) => card(W, c, { ...cardAt(0, 2), x: d.x, y: d.y }, TAGS[+d.n[1]]); [0, 1].forEach((i) => { if (!S.tag[i]) V.rings.push({ ...zone(i), r: 30 * k, hot: LEN(d, zone(i)) < 130 * k && LEN(d, zone(i)) <= LEN(d, zone(1 - i)) }); }); } if (hw) V.front = (c) => card(W, c, { ...cardAt(0, 3), x: d.x, y: d.y }, WHY[+d.n[1]]);
  if (z) kit.label('q', qSlot().x, qSlot().y - 74, 'name', '에탄올은 물보다…'); [[78, '에탄올 78 ℃'], [100, '물 100 ℃']].forEach((e, i) => kit.label('l' + i, Q.X(tall() ? 3.6 : 2.6), Q.Y(e[0]) - 38, 'name', `<small>끓는점</small> ${e[1]}`));
  kit.note('물과 섞여 있어서 78 ℃보다 조금 높은 온도에서 끓기 시작하고, 끓는 동안에도 온도가 조금씩 올라가요.');
}
const drops = (c, pts, sp, r) => { c.fillStyle = '#7FB4D2'; pts.forEach((p, i) => { const u = (W.t * sp + i * .37) % 1; c.beginPath(); c.arc(p[0] + (p[2] - p[0]) * u, p[1] + (p[3] - p[1]) * u, r, 0, TAU); c.fill(); }); };
function g3(V, dt, d, k) {
  const p = nx(), H3 = kit.held('put');
  if (p === 0) {
    if (sj > 0) { sj = Math.min(1, sj + dt * .24); if (sj >= 1) { S.soju = true; sound.chime(); push(); talk(); return; } }
    const o = sojuP(), x = o.x, y = o.y, jx = x + 250 * k, on = sj > 0;
    V.back = (c) => {
      W.shadow(x, y + 6 * k, 190 * k); W.shadow(jx, y + 6 * k, 80 * k); c.fillStyle = '#6B5747'; c.beginPath(); c.roundRect(x - 150 * k, y - 92 * k, 300 * k, 94 * k, 16 * k); c.fill(); c.fillStyle = '#2B1F17'; c.beginPath(); c.arc(x, y, 58 * k, Math.PI, 0); c.fill(); [[-24, 40], [0, 56], [24, 38]].forEach((f, i) => { const h = f[1] * k * (1 + Math.sin(W.t * 8 + i * 2) * .1); c.fillStyle = i === 1 ? '#FFB347' : '#E2672E'; c.beginPath(); c.moveTo(x + (f[0] - 14) * k, y); c.quadraticCurveTo(x + f[0] * k, y - h * .4, x + f[0] * k, y - h); c.quadraticCurveTo(x + f[0] * k, y - h * .4, x + (f[0] + 14) * k, y); c.fill(); });
      c.fillStyle = '#3E4745'; c.beginPath(); c.moveTo(x - 128 * k, y - 150 * k); c.quadraticCurveTo(x - 120 * k, y - 84 * k, x, y - 84 * k); c.quadraticCurveTo(x + 120 * k, y - 84 * k, x + 128 * k, y - 150 * k); c.closePath(); c.fill();
      const body = () => { c.beginPath(); c.moveTo(x - 104 * k, y - 150 * k); c.bezierCurveTo(x - 120 * k, y - 220 * k, x - 62 * k, y - 236 * k, x - 58 * k, y - 252 * k); c.bezierCurveTo(x - 112 * k, y - 276 * k, x - 104 * k, y - 330 * k, x - 88 * k, y - 344 * k); c.lineTo(x + 88 * k, y - 344 * k); c.bezierCurveTo(x + 104 * k, y - 330 * k, x + 112 * k, y - 276 * k, x + 58 * k, y - 252 * k); c.bezierCurveTo(x + 62 * k, y - 236 * k, x + 120 * k, y - 220 * k, x + 104 * k, y - 150 * k); c.closePath(); };
      c.strokeStyle = '#A9744B'; c.lineWidth = 20 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 84 * k, y - 290 * k); c.lineTo(x + 216 * k, y - 226 * k); c.stroke(); body(); c.fillStyle = '#A9744B'; c.fill(); c.save(); body(); c.clip(); c.fillStyle = '#EFE3D3'; c.beginPath(); c.moveTo(x - 70 * k, y - 150 * k); c.quadraticCurveTo(x - 80 * k, y - 210 * k, x - 36 * k, y - 250 * k); c.quadraticCurveTo(x - 84 * k, y - 290 * k, x - 66 * k, y - 344 * k); c.lineTo(x + 66 * k, y - 344 * k); c.quadraticCurveTo(x + 84 * k, y - 290 * k, x + 36 * k, y - 250 * k); c.quadraticCurveTo(x + 80 * k, y - 210 * k, x + 70 * k, y - 150 * k); c.fill(); c.fillStyle = 'rgba(120,150,190,.7)'; for (let i = 0; i < 16; i++) { const u = (W.t * .3 + i * .618) % 1; c.beginPath(); c.arc(x + ((i * .7549 % 1) - .5) * 70 * k, y - 150 * k - u * 185 * k, 4 * k, 0, TAU); c.fill(); } c.restore();
      if (on) { c.fillStyle = '#8C6A4A'; c.beginPath(); c.moveTo(x - 104 * k, y - 398 * k); c.lineTo(x + 104 * k, y - 398 * k); c.quadraticCurveTo(x + 84 * k, y - 330 * k, x, y - 326 * k); c.quadraticCurveTo(x - 84 * k, y - 330 * k, x - 104 * k, y - 398 * k); c.fill(); c.fillStyle = '#8FC7DB'; c.beginPath(); c.ellipse(x, y - 396 * k, 94 * k, 12 * k, 0, 0, TAU); c.fill(); if (sj > .2) { drops(c, [[x - 20 * k, y - 328 * k, x + 60 * k, y - 300 * k], [x + 20 * k, y - 328 * k, x + 70 * k, y - 296 * k]], .7, 4.5 * k); drops(c, [[x + 90 * k, y - 288 * k, x + 214 * k, y - 226 * k], [x + 90 * k, y - 288 * k, x + 214 * k, y - 226 * k]], .6, 5 * k); drops(c, [[x + 220 * k, y - 216 * k, jx, y - 30 * k]], 1.4, 5 * k); } }
      else [-1, 0, 1].forEach((i) => steam(W, c, x + i * 44 * k, y - 350 * k, 1));
      glass(W, c, jx, y, 110 * k, 110 * k, { lv: Math.max(0, sj - .25) * 90 * k, col: '#D8E9F0' });
    };
    kit.label('a', x, y + 14 * k, 'name', '탁한 술 <small>물 + 에탄올 + 찌꺼기</small>'); kit.label('b', x - 176 * k, y - 300 * k, 'name', '소줏고리'); if (on && sj > .3) kit.label('c', jx, y + 14 * k, 'name', '맑은 소주'); if (on && sj > .2) kit.label('w', x + 250 * k, y - 396 * k, 'pill', '차가워서 기체가 액체로'); if (!on) { V.tools.push({ ...(H3 ? d : bowlH()), art: 'bowl', held: H3 }); if (H3) V.rings.push({ ...bowlT(), r: 46 * k, hot: LEN(d, bowlT()) < 200 * k }); else kit.label('t', bowlH().x, bowlH().y + W.tr + 8, 'name', '찬물 그릇'); }
    return kit.note(on ? '끓는점이 낮은 에탄올이 먼저 많이 기체가 되어서, 모인 소주에는 에탄올이 더 많아요.' : '지금은 기체가 모두 공기 중으로 날아가고 있어요.');
  }
  if (se > 0 && !S.sea) { se = Math.min(1, se + dt * .22); if (se >= 1) { S.sea = true; sound.chime(); push(); talk(); } }
  const s = sea(), x = s.x, y = s.y, on = se > 0, cw = 110 * k, L = s.h * (.42 - se * .08), ok = S.cup === CUPA, ch = d && d.n[0] === 'c' ? +d.n[1] : -1;
  V.back = (c) => {
    const sx = tall() ? W.W * .86 : W.W * .06 + 20 * k, sy = W.top + 74 * k; c.fillStyle = '#FFD76B'; c.beginPath(); c.arc(sx, sy, 34 * k, 0, TAU); c.fill(); c.strokeStyle = '#FFD76B'; c.lineWidth = 7 * k; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + W.t * .2; c.beginPath(); c.moveTo(sx + Math.cos(a) * 46 * k, sy + Math.sin(a) * 46 * k); c.lineTo(sx + Math.cos(a) * 60 * k, sy + Math.sin(a) * 60 * k); c.stroke(); }
    W.shadow(x, y + 4 * k, s.w * .54); glass(W, c, x, y, s.w, s.h, { q: 20 * k, lv: L, col: `rgba(78,156,192,${.6 + se * .15})` });
    glass(W, c, x, y - 12 * k, cw, 92 * k, { q: 12 * k, t: 6, lv: se * 56 * k, col: '#D3EBF5' }); c.fillStyle = 'rgba(100,140,180,.65)'; if (!S.cup || S.cup < 0) for (let i = 0; i < 18; i++) { const u = (W.t * .22 + i * .618) % 1, X = x + ((i * .7549 % 1) - .5) * s.w * .9, top = on ? y - s.h - 6 * k + (1 - Math.abs(X - x) / (s.w / 2)) * 46 * k : y - s.h - 90 * k; if (Math.abs(X - x) < cw * .6) continue; c.globalAlpha = on ? 1 : 1 - u; c.beginPath(); c.arc(X, y - L - u * (y - L - top), 3.6 * k, 0, TAU); c.fill(); } c.globalAlpha = 1;
    if (on) { c.strokeStyle = '#5C93AC'; c.lineWidth = 5 * k; c.fillStyle = 'rgba(221,240,247,.45)'; c.beginPath(); c.moveTo(x - s.w / 2 - 8 * k, y - s.h - 4 * k); c.lineTo(x, y - s.h + 46 * k); c.lineTo(x + s.w / 2 + 8 * k, y - s.h - 4 * k); c.stroke(); c.fillStyle = '#7B8681'; c.beginPath(); c.ellipse(x, y - s.h + 28 * k, 26 * k, 16 * k, 0, 0, TAU); c.fill(); if (!ok) { const a = y - s.h + 6 * k, b = y - s.h + 54 * k; drops(c, [[x - s.w * .42, a, x, b], [x - s.w * .42, a, x, b], [x + s.w * .42, a, x, b], [x + s.w * .42, a, x, b]], .4, 5 * k); drops(c, [[x, b, x, y - 20 * k - se * 56 * k]], 1.5, 5 * k); } }
    if (p === 2) { if (ok) card(W, c, { x, y: y - s.h - 60 * k, w: 150, h: 48 }, CUP[CUPA], true); else CUP.forEach((t, i) => { if (ch !== i) card(W, c, cupC(i), t); }); }
  };
  kit.label('s', x - s.w * .32, y + 14 * k, 'name', '바닷물'); kit.label('u', x, y + 14 * k, 'name', on ? '컵' : '빈 컵'); if (on && se > .25 && !ok) kit.label('w', x, y - s.h - (tall() ? 70 : 74) * k, 'pill', '덮개에서 식어 물방울로');
  if (!on) { V.tools.push({ ...(H3 ? d : bowlH()), art: 'film', held: H3 }); if (H3) V.rings.push({ ...filmT(), r: 46 * k, hot: LEN(d, filmT()) < 200 * k }); else kit.label('t', bowlH().x, bowlH().y + W.tr + 8, 'name', '투명한 덮개와 돌'); } if (ch >= 0) { V.front = (c) => card(W, c, { ...cupC(0), x: d.x, y: d.y }, CUP[ch]); V.rings.push({ ...cupT(), r: 46 * k, hot: LEN(d, cupT()) < 170 * k }); }
  kit.note(p === 2 ? '' : '통에 햇빛이 비쳐요. 끓이지 않고 모으는 방법이라 실제로는 몇 시간이 걸려요.');
}
function g4(V, dt, d, k) {
  const p = ph4(), L = ORD[p], N = L.length, o = oo(), a = tow(0, N), z = tow(N - 1, N), x = a.x, tw = a.w + 50, h = d && d.n[0] === 'o' ? +d.n[1] : -1, end = p && o.every(Boolean), top = a.y - a.hh / 2 - 16 * k, bot = z.y + z.hh / 2 + 6 * k, C0 = ['#D9E8EE', '#F3E3A8', '#EBC98A', '#CFA26A', '#8C7257'], C1 = ['#D3E6F1', '#C7DAE9', '#B5D0E4'];
  V.back = (c) => {
    W.shadow(x, bot + 8 * k, tw * .56); c.fillStyle = p ? '#E3EDF1' : '#C4CFCA'; c.beginPath(); c.roundRect(x - tw / 2, top, tw, bot - top, [54 * k, 54 * k, 12, 12]); c.fill(); c.strokeStyle = SUB; c.lineWidth = 3; c.stroke();
    L.forEach((e, i) => { const q = tow(i, N); if (o[i]) { c.fillStyle = (p ? C1 : C0)[i]; c.beginPath(); c.roundRect(q.x - q.w / 2 - 12, q.y - q.hh / 2 + 3, q.w + 24, q.hh - 6, 14); c.fill(); } c.fillStyle = SUB; c.beginPath(); c.roundRect(x + tw / 2, q.y - 7 * k, 40 * k, 14 * k, 4); c.fill(); if (o[i]) card(W, c, q, e.join(' · '), true); else slot(c, q, h >= 0 && Math.abs(d.y - q.y) < q.hh / 2 && Math.abs(d.x - q.x) < q.w * .6); });
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 12; i++) { const u = (W.t * .16 + i * .618) % 1; c.beginPath(); c.arc(x + ((i * .7549 % 1) - .5) * (tw - 24), bot - u * (bot - top - 40 * k), 3.6 * k, 0, TAU); c.fill(); }
    if (!p) { c.strokeStyle = '#3C332B'; c.lineWidth = 18 * k; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x - tw / 2 - 92 * k, bot - 26 * k); c.lineTo(x - tw / 2, bot - 26 * k); c.stroke(); }
    SHOW[p].forEach((i, j) => { if (!o[i] && h !== i) card(W, c, ordH(j, N), L[i].join(' · ')); });
  };
  if (h >= 0) V.front = (c) => card(W, c, { ...ordH(0, N), x: d.x, y: d.y }, L[h].join(' · '));
  if (p) [0, 1, 2].forEach((i) => kit.label('n' + i, x - tw / 2 - 50, tow(i, 3).y - 14, 'name', ['첫째', '둘째', '셋째'][i])); else { kit.label('hi', x - tw / 2 - 54, top + 26 * k, 'name', '온도 낮음'); kit.label('lo', x - tw / 2 - 54, bot - 84 * k, 'name', '온도 높음'); kit.label('oil', x - tw / 2 - 50, bot - 8 * k, 'name', '끓인 원유'); }
  if (!end) kit.note(p ? '공기를 −200 ℃ 가까이 식히면 액체가 돼요. 수증기와 이산화 탄소는 미리 없애요.' : '원유는 여러 물질이 섞인 혼합물이라, 나온 물질도 끓는점이 한 값이 아니라 범위로 나타나요.');
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, busy: () => !!run || bi >= 0 || sj > 0 && sj < 1 || se > 0 && se < 1, RUN, END, PCT, BOIL, SHOW, pos: { leverAt, LEV, tubeH, rcT, dish, matH, zone, cardAt, qSlot, bowlH, bowlT, filmT, cupC, cupT, tow, ordH } };   // 자동 점검용
