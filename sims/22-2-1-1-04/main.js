// 순물질과 혼합물 — ① 물과 소금물의 가열·냉각 곡선 ② 생활 속 혼합물 ③ 순물질과 혼합물 분류 ④ 물질의 특성으로 정체 찾기 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import { card, img, glass, flask, plate, boil, steam } from '../../lib/stage-draw.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv);
const bot = (col, cap, extra = '') => svg(60, 80, `<path d="M22 8h16v12q12 7 12 20v30q0 6-6 6H16q-6 0-6-6V40q0-13 12-20z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M12 38h36v31q0 5-5 5H17q-5 0-5-5z" fill="${col}"/><path d="M20 3h20v10H20z" fill="${cap}"/>${extra}`), tag_ = (t) => `<rect x="14" y="46" width="32" height="17" rx="3" fill="#fff"/><text x="30" y="59" font-size="12" font-weight="700" text-anchor="middle" fill="#20312A" font-family="sans-serif">${t}</text>`;
Object.assign(ART, {
  lr: svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  dia: svg(80, 64, '<path d="M20 8h40l14 18-34 32L6 26z" fill="#CFEAF5" stroke="#5C93AC" stroke-width="3" stroke-linejoin="round"/><path d="M6 26h68M20 8l10 18 10 32 10-32L60 8M30 26l10-18 10 18" fill="none" stroke="#5C93AC" stroke-width="2.2" stroke-linejoin="round"/>'),
  cop: svg(80, 64, '<g fill="none" stroke="#C7733C" stroke-width="7"><ellipse cx="38" cy="32" rx="28" ry="20"/><ellipse cx="42" cy="32" rx="28" ry="20"/></g><path d="M66 40q10 6 8 18" fill="none" stroke="#C7733C" stroke-width="6" stroke-linecap="round"/>'),
  dis: bot('#CBE6F1', '#1C6AA3', tag_('물')), oxy: svg(60, 80, '<path d="M14 30q0-13 16-13t16 13v40q0 5-5 5H19q-5 0-5-5z" fill="#4E8F6C" stroke="#54655D" stroke-width="3"/><path d="M25 5h10v13H25z" fill="#54655D"/><rect x="17" y="38" width="26" height="18" rx="3" fill="#fff"/><text x="30" y="52" font-size="13" font-weight="700" text-anchor="middle" fill="#20312A" font-family="sans-serif">O₂</text>'),
  air: svg(80, 64, '<path d="M10 20h38q10 0 10-8t-8-8q-7 0-8 6M8 34h54q12 0 12 10t-10 10q-8 0-9-7M14 48h24" fill="none" stroke="#6E9CB4" stroke-width="6" stroke-linecap="round"/>'),
  milk: svg(60, 80, '<path d="M12 28L20 10h20l8 18v44q0 4-4 4H16q-4 0-4-4z" fill="#fff" stroke="#54655D" stroke-width="3" stroke-linejoin="round"/><path d="M12 28h36M20 10l4-6h12l4 6" fill="none" stroke="#54655D" stroke-width="3" stroke-linejoin="round"/><path d="M13.500 40h33v20h-33z" fill="#6FA9C9"/><text x="30" y="54" font-size="13" font-weight="700" text-anchor="middle" fill="#fff" font-family="sans-serif">우유</text>'),
  vin: bot('#E9C98C', '#A9741A', tag_('식초')), sea: svg(80, 64, '<rect x="6" y="6" width="68" height="52" rx="8" fill="#D6EBF3"/><path d="M6 30q9-9 17 0t17 0 17 0 17 0v20q0 8-8 8H14q-8 0-8-8z" fill="#4E9CC0"/><path d="M10 43q8-7 15 0t15 0 15 0 15 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
  bag: svg(70, 80, '<path d="M12 16h46l5 54q0 6-6 6H13q-6 0-6-6z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M12 16q23 10 46 0V6H12z" fill="#1F6F5C"/><text x="35" y="50" font-size="15" font-weight="700" text-anchor="middle" fill="#20312A" font-family="sans-serif">제설제</text><circle cx="24" cy="62" r="2.500" fill="#9AA8A1"/><circle cx="36" cy="66" r="2.500" fill="#9AA8A1"/><circle cx="47" cy="61" r="2.500" fill="#9AA8A1"/>'),
  wat: bot('#9CD0E6', '#1C6AA3', tag_('물')), anti: bot('#7CC48B', '#C2412D', tag_('섞음')),
});
/* ① 물 100 g / 물 100 g + 소금 20 g. 가열 200 W, 냉각 −20 ℃ 냉동실(4 W/℃). 끓는점 오름 .512, 어는점 내림 1.86 (℃·kg/mol, 소금 이온 2개) */
const SALT = 20, mol = (s, m) => (s / 58.44) / (m / 1000), HT = 12, CT = 15;
const run_ = (salt, hot) => { let T = 20, m = 100, ice = 0; const a = []; for (let s = 0; s <= (hot ? HT : CT) * 60; s++) { if (s % 5 === 0) a.push([s / 60, T, m, ice]); const C = 4.18 * m + 2.1 * ice + .86 * salt; if (hot) { let Q = 200; const b = 100 + 1.024 * mol(salt, m); if (T < b) { const d = Math.min(Q, (b - T) * C); T += d / C; Q -= d; } if (Q > 0) { m -= Q / 2257; T = 100 + 1.024 * mol(salt, m); } } else { let Q = 4 * (T + 20); const min = salt * 3.29, f = m > min ? -3.72 * mol(salt, m) : -99; if (T > f) { const d = Math.min(Q, (T - f) * C); T -= d / C; Q -= d; } if (Q > 0 && m > min) { const dm = Math.min(m - min, Q / 334); m -= dm; ice += dm; if (m > .01) T = -3.72 * mol(salt, m); } } } return a; };
const CV = { heat: [run_(SALT, true), run_(0, true)], cool: [run_(SALT, false), run_(0, false)] }, COL = ['#1C6AA3', '#C2412D'], NM = ['소금물', '물'];   // A = 소금물, B = 물 (이름은 밝히기 전까지 가림)
/* ③ */
const ITEM = [['공기', 'air', 1], ['구리', 'cop', 0], ['우유', 'milk', 1], ['증류수', 'dis', 0], ['다이아몬드', 'dia', 0], ['식초', 'vin', 1], ['바닷물', 'sea', 1], ['산소', 'oxy', 0]], WHY = ['질소, 산소 등이 섞여 있어요', '구리 한 가지로만 이루어져요', '물, 지방, 단백질 등이 섞여 있어요', '물 한 가지로만 이루어져요', '탄소 한 가지로만 이루어져요', '물에 아세트산 등이 섞여 있어요', '물에 소금 등이 섞여 있어요', '산소 한 가지로만 이루어져요'];
const PROP = [['질량', 1], ['밀도', 0], ['끓는점', 0], ['온도', 1], ['부피', 1], ['용해도', 0], ['녹는점', 0], ['길이', 1]];
const CAND = [['물', '1.00', 100], ['메탄올', '0.79', 65], ['에탄올', '0.79', 78], ['아세트산', '1.05', 118]], ANS = 2;

const fresh = () => ({ g: 'g1', h: 0, c: 0, n1: false, cs: false, n2: false, road: false, eng: -1, it: Array(8).fill(0), pr: Array(8).fill(0), me: [0, 0], who: -1 });
let S = fresh(), spoken = '', run = 0, lever = 0, melt = 0, et = 0, mt = [1, 1];
const mode = () => (S.cs ? 'cool' : 'heat'), tt = () => (S.cs ? S.c : S.h), full = () => (S.cs ? S.c >= CT : S.h >= HT), now = (i) => CV[mode()][i][Math.min(CV[mode()][i].length - 1, Math.round(tt() * 12))], batch = () => (S.it.slice(0, 4).every(Boolean) ? 1 : 0), allP = () => S.pr.every(Boolean), meas = () => S.me.every(Boolean);

/* ───────── 자리 ───────── */
const tall = () => W.tall, LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), wrong = () => sound.softLow();
const gbox = () => (tall() ? { x: 34, y: W.ty + 226 * W.k, w: W.W - 68, h: W.H - W.ty - 226 * W.k - 44 } : { x: W.W * .5, y: W.top + 14, w: W.W * .5 - 34, h: W.H - W.top - 50 });
const gr = () => (mode() === 'heat' ? { ...gbox(), tMax: HT, lo: 20, hi: 120, xStep: 2, yStep: 20 } : { ...gbox(), tMax: CT, lo: -20, hi: 20, xStep: 3, yStep: 10 });
const rig = () => { const k = W.k; return { x: W.W * (tall() ? .5 : .245), y: W.ty - 48 * k, w: 400 * k }; }, LEV = () => 116 * W.k, leverAt = () => { const r = rig(), cold = S.cs; return { x: r.x + (cold ? 1 : -1) * LEV() / 2 * (run ? -1 : 1) + lever, y: r.y + 36 * W.k }; };
const nameH = () => ({ x: W.W * (tall() ? .5 : .245), y: tall() ? W.ty + 104 * W.k : W.H - 86 * W.k, w: 176, h: 56 }), onC = (i) => { const q = W.graphXY(gr()), t = mode() === 'heat' ? HT * .86 : CT * .3, a = CV[mode()][i]; return { x: q.X(t), y: q.Y(a[Math.round(t * 12)][1]) + (mode() === 'heat' ? (i ? 34 : -34) : (i ? -20 : 20)) * W.k }; };
const sc2 = () => { const w = tall() ? W.W - 40 : W.W * .6, h = W.ty - W.top - (tall() ? 40 : 6) * W.k; return { x: tall() ? 20 : W.W * .04, y: W.top + 24 * W.k, w, h }; }, side = (i, n) => (tall() ? { x: W.W * (n === 1 ? .5 : [.32, .68][i]), y: W.ty + (W.H - W.ty) * .42 } : { x: W.W * .83 + (n === 1 ? 0 : (i - .5) * 170 * W.k), y: W.top + 220 * W.k }), tgt2 = () => { const s = sc2(); return { x: s.x + s.w * (S.road ? .5 : .62), y: s.y + s.h * (S.road ? .55 : .78) }; };
const bin = (i) => { const k = W.k, m = tall() ? 18 : W.W * .06, w = (W.W - m * 2 - 26) / 2; return { x: m + i * (w + 26), y: W.top + 18 * k, w, h: W.ty - W.top - 6 * k }; }, binC = (i) => { const b = bin(i); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
const itH = (i) => ({ x: W.W * (tall() ? .14 + (i % 4) * .24 : .2 + (i % 4) * .2), y: tall() ? W.ty + (W.H - W.ty) * .4 : W.H - 118 * W.k }), prH = (i) => { const k = W.k, w = tall() ? 156 : 170, h = 54; return { x: W.W / 2 + ((i % 4) - 1.5) * (w + (tall() ? 18 : 40)), y: (tall() ? W.ty + (W.H - W.ty) * .32 : W.H - 160 * k) + Math.floor(i / 4) * 72, w, h }; };
const inBin = (b, n, m) => { const q = bin(b); return { x: q.x + q.w * (.28 + (n % 2) * .44), y: q.y + 96 * W.k + (Math.floor(n / 2) + .5) * (q.h - 116 * W.k) / Math.max(1, Math.ceil(m / 2)) }; };
const stn = (i) => { const k = W.k; return { x: W.W * (tall() ? [.27, .73] : [.17, .4])[i], y: W.ty - (tall() ? 40 : 20) * k }; }, flH = () => (tall() ? { x: W.W / 2, y: W.ty + (W.H - W.ty) * .36 } : { x: W.W * .68, y: W.top + 250 * W.k }), cd = (i) => { const k = W.k, w = tall() ? 330 : 380, h = tall() ? 78 : 74; return tall() ? { x: W.W / 2 + (i % 2 - .5) * (w + 16), y: W.ty + 210 * k + Math.floor(i / 2) * 96, w, h } : { x: W.W * .77, y: W.top + 74 * k + i * 90 * Math.min(1, k * 1.05), w, h }; }, whoH = () => ({ x: W.W * (tall() ? .5 : .285), y: tall() ? W.ty + 100 * W.k : W.H - 100 * W.k });

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (at, text) => ({ target: '#scene', point: kit.at(at), action: 'look', text });
const lv = (s) => () => ({ x: leverAt().x + s * LEV(), y: leverAt().y });
const sortM = (n, label, text) => ({ id: 'sort' + (n + 1), tab: 'g3', label, text, ok: () => S.it.slice(n * 4, n * 4 + 4).every(Boolean), hint: () => look(() => itH(Math.max(0, S.it.slice(n * 4, n * 4 + 4).indexOf(0))), '한 가지 물질로만 이루어졌는지, 여러 물질이 섞여 있는지 생각하고 상자로 끌어요') });
const MISSIONS = [
  { id: 'heat', tab: 'g1', label: '가열하기', text: '액체 A와 B 중 하나는 물, 하나는 소금물이에요. 손잡이를 밀어 가열해 보세요', ok: () => S.h >= HT, hint: () => H(leverAt, lv(1), '노란 손잡이를 오른쪽 끝까지 밀어요') },
  { id: 'name1', tab: 'g1', label: '소금물찾기', text: '끓는 동안의 그래프를 견주어 보고, [소금물] 카드를 알맞은 그래프에 놓아 보세요', ok: () => S.n1, hint: () => look(() => { const q = W.graphXY(gr()); return { x: q.X(7), y: q.Y(112) }; }, '끓는 동안 온도가 일정한지, 계속 달라지는지 살펴봐요') },
  { id: 'cool', tab: 'g1', label: '냉각하기', text: '이번에는 액체 C와 D예요. 손잡이를 왼쪽으로 밀어 −20 ℃ 냉동실처럼 식혀 보세요', ok: () => S.c >= CT, hint: () => H(leverAt, lv(-1), '노란 손잡이를 왼쪽 끝까지 밀어요') },
  { id: 'name2', tab: 'g1', label: '어는그래프', text: 'C와 D 중 소금물의 그래프는 어느 것일까요? [소금물] 카드를 놓아 보세요', ok: () => S.n2, hint: () => look(() => { const q = W.graphXY(gr()); return { x: q.X(7), y: q.Y(-6) }; }, '어는 동안의 온도가 어떻게 달라지는지 살펴봐요') },
  { id: 'road', tab: 'g2', label: '제설제', text: '영하 5 ℃, 길이 꽁꽁 얼었어요. 제설제를 길에 뿌려 보세요', ok: () => S.road, hint: () => H(() => side(0, 1), tgt2, '제설제를 언 길 위로 끌어요') },
  { id: 'engine', tab: 'g2', label: '부동액', text: '영하 15 ℃의 겨울이에요. 자동차 엔진을 식히는 물통에 무엇을 넣어야 할까요?', ok: () => S.eng === 1 && et >= 1, hint: () => look(tgt2, '두 액체가 어는 온도를 견주어 보고, 하나를 이 물통에 넣어요') },
  sortM(0, '분류1', '한 가지 물질로 이루어졌나요, 섞여 있나요? 물질을 알맞은 상자에 넣어 보세요'), sortM(1, '분류2', '이번에는 다른 네 가지예요. 순물질과 혼합물로 나누어 보세요'),
  { id: 'prop', tab: 'g4', label: '특성고르기', text: '물질을 구별할 수 있는 성질은 무엇일까요? 카드를 알맞은 상자에 넣어 보세요', ok: allP, hint: () => look(() => prH(Math.max(0, S.pr.indexOf(0))), '같은 물질이면 양이 달라도 늘 같은 값인지 생각해 봐요') },
  { id: 'measure', tab: 'g4', label: '측정하기', text: '이름 모를 액체예요. 저울과 전열기로 가져가 물질의 특성을 재 보세요', ok: meas, hint: () => { const i = S.me[0] ? 1 : 0; return H(flH, () => ({ x: stn(i).x, y: stn(i).y - 60 * W.k }), i ? '전열기에 올려 끓는점을 재요' : '저울에 올려 밀도를 재요'); } },
  { id: 'who', tab: 'g4', label: '정체찾기', text: '이 액체의 정체는? 두 가지 값이 모두 맞는 물질에 물음표를 놓아 보세요', ok: () => S.who === ANS, hint: () => look(() => ({ x: (stn(0).x + stn(1).x) / 2, y: stn(0).y - 170 * W.k }), '잰 밀도와 끓는점을, 카드에 적힌 두 값과 모두 견주어 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 물과 소금물', name: '물과 소금물' }, { id: 'g2', tab: '2 생활 속 혼합물', name: '생활 속 혼합물' }, { id: 'g3', tab: '3 분류하기', name: '분류하기' }, { id: 'g4', tab: '4 정체 찾기', name: '정체 찾기' }];
const shell = new StageShell({
  unit: '22-2-1-1-04', title: '순물질과 혼합물', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ sorted: S.it.filter(Boolean).length + '/8', who: S.who < 0 ? '' : CAND[S.who][0] }),
  snapshot: () => ({ sc: { ...S, h: S.h >= HT ? HT : 0, c: S.c >= CT ? CT : 0 } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, heatMin: Math.round(S.h), coolMin: Math.round(S.c), running: run ? (S.n1 ? '냉각 중' : '가열 중') : '멈춤', foundHeat: S.n1, cooling: S.cs, foundCool: S.n2, deicer: S.road, coolant: S.eng < 0 ? '' : ['물', '부동액을 섞은 물'][S.eng], sorted: S.it.filter(Boolean).length, properties: S.pr.filter(Boolean).length, density: S.me[0] ? .79 : null, boilingPoint: S.me[1] ? 78 : null, answer: S.who < 0 ? '' : CAND[S.who][0] });
  shell.check();
}
const KEYS = { g1: ['h', 'c', 'n1', 'cs', 'n2'], g2: ['road', 'eng'], g3: ['it'], g4: ['pr', 'me', 'who'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  const dk = { g1: .46, g2: .6, g3: .6, g4: .55 }[S.g], dw = { g1: .69, g2: .74, g3: .66, g4: .66 }[S.g]; if (W.deskTall !== dk || W.deskWide !== dw) { W.deskTall = dk; W.deskWide = dw; W.size(); }
  if (S.h < HT) S.h = 0; if (S.c < CT) S.c = 0; if (S.eng === 0) S.eng = -1; if (S.who >= 0 && S.who !== ANS) S.who = -1; spoken = ''; run = lever = 0; et = S.eng === 1 ? 1 : 0; melt = S.road ? 1 : 0; mt = [1, 1]; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.n2) return say('g1', '<b>순물질</b>은 끓거나 어는 동안 온도가 일정하고, <b>혼합물</b>은 온도가 계속 달라져요', '다음', () => go('g2'));
  if (S.g === 'g1' && S.n1 && !S.cs) return say('g1a', '소금물은 끓는 동안 물만 기체로 날아가 <b>점점 진해져서</b> 온도가 계속 높아져요', '다음', cold_);
  if (S.g === 'g2' && S.eng === 1 && et >= 1) return say('g2', '물에 다른 물질이 섞이면 <b>더 낮은 온도에서 얼기 시작</b>해요. 그래서 겨울에 쓸모가 많아요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.it.every(Boolean)) return say('g3', '한 가지 물질로 이루어지면 <b>순물질</b>, 두 가지 이상의 순물질이 섞여 있으면 <b>혼합물</b>이에요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.who === ANS) return say('g4', '양과 관계없이 일정하고 물질마다 다른 <b>물질의 특성</b>을 여러 가지 견주면, 물질의 정체를 알 수 있어요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, y, t, ms); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), any = (N, f) => { for (let i = 0; i < N; i++) { const r = f(i); if (r) return r; } return null; };
  if (S.g === 'g1') return S.n2 || run || S.n1 && !S.cs ? null : full() ? box('name', nameH()) : it('lever', leverAt(), 54);
  if (S.g === 'g2') return !S.road ? (melt ? null : it('bag', side(0, 1))) : melt < 1 || S.eng >= 0 ? null : any(2, (i) => it('e' + i, side(i, 2)));
  if (S.g === 'g3') { const b = batch(); return any(4, (i) => (S.it[b * 4 + i] ? null : it('i' + (b * 4 + i), itH(i)))); }
  if (!allP()) return any(8, (i) => (S.pr[i] ? null : box('p' + i, prH(i)))); if (!meas()) return mt.some((v) => v < 1) ? null : it('fl', flH(), 70 * W.k); return S.who === ANS ? null : it('ask', whoH());
}
function move(d) { if (d.n === 'lever') lever = clamp(d.x - (d.x0 - d.dx), S.cs ? -LEV() : 0, S.cs ? 0 : LEV()); }
function drop(d, cancel) {
  const n = d.n, i = +n[1], k = W.k; if (n === 'lever') { const l = lever; lever = 0; if (!cancel && Math.abs(l) > LEV() * .6) start(); return; } if (cancel) return; shell.clearBubbles();
  if (n === 'name') { const a = LEN(d, onC(0)), b = LEN(d, onC(1)); if (Math.min(a, b) < 120 * k) name(a < b ? 0 : 1); }
  if (n === 'bag') { const s = sc2(); if (d.x < s.x + s.w && d.y > s.y + s.h * .35) road(); } if (/^e\d/.test(n) && LEN(d, tgt2()) < 190 * k) engine(i);
  if (/^[ip]\d/.test(n)) [0, 1].forEach((b) => { const q = bin(b); if (d.x > q.x && d.x < q.x + q.w && d.y < q.y + q.h + 30 * k) (n[0] === 'i' ? sort : prop)(i, b); });
  if (n === 'fl') { const j = LEN(d, stn(0)) < LEN(d, stn(1)) ? 0 : 1; if (Math.abs(d.x - stn(j).x) < 150 * k && Math.abs(d.y - stn(j).y + 60 * k) < 170 * k) measure(j); }
  if (n === 'ask') for (let j = 0; j < 4; j++) { const q = cd(j); if (Math.abs(d.x - q.x) < q.w / 2 && Math.abs(d.y - q.y) < q.h / 2 + 8) { who(j); break; } }
  talk(); push();
}
function cold_() { S.cs = true; enter(); }
function start() { run = 1; sound.soft(); push(); }
function name(i) { if (i) { wrong(); const p = onC(1); hi(p.x - 40, p.y + 60 * W.k, S.n1 ? '이 그래프는 어는 동안 온도가 일정해요' : '이 그래프는 끓는 동안 온도가 일정해요'); } else { if (S.n1) S.n2 = true; else S.n1 = true; sound.chime(); } }
function road() { if (!S.road && !melt) { melt = .001; sound.soft(); } }
function engine(i) { S.eng = i; et = 0; sound.soft(); }
function sort(i, b) { if (b === ITEM[i][2]) { S.it[i] = 1; sound.chime(); hi(binC(b).x, bin(b).y + bin(b).h - 34 * W.k, WHY[i], 2200); } else { wrong(); hi(binC(b).x, bin(b).y + bin(b).h - 34 * W.k, ITEM[i][2] ? '정말 한 가지 물질로만 이루어졌을까요?' : '두 가지 이상의 물질이 섞여 있을까요?'); } }
function prop(i, b) { if (b === PROP[i][1]) { S.pr[i] = 1; sound.ding(); } else { wrong(); hi(binC(b).x, bin(b).y + bin(b).h - 34 * W.k, b ? '이 값은 물질마다 달라요. 양이 달라도 그대로예요' : '같은 물질이라도 이 값은 달라질 수 있어요'); } }
function measure(i) { if (S.me[i]) return; S.me[i] = 1; mt[i] = 0; sound.soft(); }
function who(i) { S.who = i; if (i === ANS) sound.chime(); else { wrong(); const q = cd(i); hi(q.x, cd(3).y + cd(3).h / 2 + (tall() ? 40 : 34), CAND[i][1] === '0.79' ? '밀도는 같지만 끓는점이 달라요' : '밀도가 달라요'); } }
function key() {
  if (S.g === 'g1') { if (run || S.n2) return; if (S.n1 && !S.cs) return cold_(); if (!full()) start(); else { key.n = !key.n; name(key.n ? 1 : 0); } }
  else if (S.g === 'g2') { if (!S.road) road(); else if (melt >= 1 && S.eng < 0) { key.e = !key.e; engine(key.e ? 0 : 1); } }
  else if (S.g === 'g3') { const i = S.it.indexOf(0); if (i >= 0) { key.i = !key.i; sort(i, key.i ? 0 : 1); } }
  else if (!allP()) { key.p = !key.p; prop(S.pr.indexOf(0), key.p ? 0 : 1); } else if (!meas()) { if (mt.every((v) => v >= 1)) measure(S.me.indexOf(0)); } else if (S.who !== ANS) { key.w = ((key.w ?? -1) + 1) % 4; who(key.w); }
  talk(); push();
}

/* ───────── 그림 ───────── */
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; ({ g1, g2, g3, g4 })[S.g](V, dt, d, k); kit.end(); W.V = V; };
function g1(V, dt, d, k) {
  const cold = S.cs, wait = S.n1 && !S.cs, key_ = cold ? 'c' : 'h', end = cold ? CT : HT; if (run) { const o = S[key_]; S[key_] = Math.min(end, o + dt * 2.6); if (Math.floor(o) !== Math.floor(S[key_])) sound.tick(S[key_] / end); if (S[key_] >= end) { run = 0; sound.chime(); talk(); push(); } }
  const r = rig(), O = cold ? [1, 0] : [0, 1], N = O.map(now), q0 = gr(), t = tt(), show = S.n2 || wait ? O.map((i) => NM[i]) : cold ? ['C', 'D'] : ['A', 'B'], g = { ...q0, series: [0, 1].map((i) => ({ p: CV[mode()][O[i]].slice(0, Math.max(1, Math.round(t * 12) + 1)).map((e) => [e[0], e[1]]), col: COL[i], name: show[i] })) };
  V.back = (c) => {
    if (cold) { c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(r.x - r.w / 2, r.y - 8 * k, r.w, 20 * k, 8 * k); c.fill(); W.shadow(r.x, r.y + 62 * k, r.w * .56); c.fillStyle = '#DCEBF2'; c.beginPath(); c.roundRect(r.x - r.w / 2 + 8 * k, r.y + 12 * k, r.w - 16 * k, 48 * k, 12 * k); c.fill(); } else plate(W, c, r.x, r.y, r.w, run === 1);
    c.strokeStyle = '#B9C5BF'; c.lineWidth = 12 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(r.x - LEV() / 2, r.y + 36 * k); c.lineTo(r.x + LEV() / 2, r.y + 36 * k); c.stroke();
    [0, 1].forEach((i) => { const x = r.x + (i ? 1 : -1) * 98 * k, y = r.y - 8 * k * (cold ? 1 : 0), n = N[i], lv_ = 100 * k * (cold ? 1 : .35 + .65 * n[2] / 100), b = !cold && run && n[1] >= (O[i] ? 99.9 : 103.4), ice = n[3] / 100; glass(W, c, x, y, 160 * k, 170 * k, { lv: lv_, col: '#A9D6E8', in: (z) => { if (ice > .01) { z.fillStyle = `rgba(245,251,253,${.35 + ice * .5})`; z.fillRect(x - 80 * k, y - lv_, 160 * k, lv_ * ice); z.strokeStyle = 'rgba(120,170,195,.8)'; z.lineWidth = 2 * k; for (let m = 0; m < 7; m++) { z.beginPath(); z.moveTo(x + (m - 3) * 24 * k, y - lv_); z.lineTo(x + (m - 3.4) * 24 * k, y - lv_ + lv_ * ice * .9); z.stroke(); } } } }); if (b) { boil(W, c, x, y - 4 * k, 140 * k, lv_ * .9, 14); steam(W, c, x, y - 178 * k); } c.strokeStyle = INK; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(x, y - 190 * k); c.lineTo(x, y - 24 * k); c.stroke(); c.fillStyle = COL[i]; c.beginPath(); c.roundRect(x - 9 * k, y - 206 * k, 18 * k, 32 * k, 6 * k); c.fill(); });
    W.graph(g); if (full() && !S.n2 && !wait && !kit.held('name')) card(W, c, nameH(), '소금물'); if (S.n2 || wait) card(W, c, { ...nameH(), x: onC(0).x, y: onC(0).y + 14 * k, w: 110, h: 42 }, '소금물', true);
  };
  if (cold && t > 8.6) { const q = W.graphXY(q0); kit.label('ice', q.X(tall() ? 12.4 : 11.6), q.Y(-4), 'name', `<small>${show[0]}: 다 얼어서 온도가 다시 내려가요</small>`); }
  if (kit.held('name')) { V.front = (c) => card(W, c, { ...nameH(), x: d.x, y: d.y }, '소금물'); [0, 1].forEach((i) => V.rings.push({ ...onC(i), r: 30 * k, hot: LEN(d, onC(i)) < 120 * k && LEN(d, onC(i)) < LEN(d, onC(1 - i)) })); }
  [0, 1].forEach((i) => { const x = r.x + (i ? 1 : -1) * 98 * k; kit.label('t' + i, x + (i ? 1 : -1) * (tall() ? 150 : 34) * k, tall() ? r.y - 150 * k : r.y - 256 * k, 'pill', `${N[i][1].toFixed(1).replace('-', '−')} ℃`); kit.label('n' + i, x + (tall() ? (i ? 1 : -1) * 150 * k : 0), tall() ? r.y - 150 * k + 46 : r.y + 72 * k, 'name', `<b style="color:${COL[i]}">${show[i]}</b>`); });
  if (!run && !full()) V.tools.push({ ...leverAt(), r: 30 * Math.max(.9, k), art: 'lr', held: kit.held('lever') });
}
const flakes = (c, s, n, sp) => { c.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const p = (W.t * sp + i * .618) % 1; c.beginPath(); c.arc(s.x + ((i * 75.49 % 100) / 100) * s.w, s.y + p * s.h, 3.2 * W.k, 0, TAU); c.fill(); } };
function car(c, x, y, k, col, slip) { c.save(); c.translate(x, y); c.rotate(slip); c.fillStyle = col; c.beginPath(); c.moveTo(-105 * k, -18 * k); c.lineTo(-100 * k, -52 * k); c.lineTo(-62 * k, -58 * k); c.lineTo(-38 * k, -92 * k); c.lineTo(34 * k, -92 * k); c.lineTo(66 * k, -56 * k); c.lineTo(104 * k, -48 * k); c.lineTo(106 * k, -18 * k); c.closePath(); c.fill(); c.fillStyle = '#D6EBF3'; c.beginPath(); c.moveTo(-48 * k, -58 * k); c.lineTo(-31 * k, -83 * k); c.lineTo(-4 * k, -83 * k); c.lineTo(-4 * k, -58 * k); c.fill(); c.beginPath(); c.moveTo(5 * k, -58 * k); c.lineTo(5 * k, -83 * k); c.lineTo(29 * k, -83 * k); c.lineTo(50 * k, -58 * k); c.fill(); [-62, 62].forEach((w) => { c.fillStyle = INK; c.beginPath(); c.arc(w * k, -16 * k, 21 * k, 0, TAU); c.fill(); c.fillStyle = '#C9D3CE'; c.beginPath(); c.arc(w * k, -16 * k, 9 * k, 0, TAU); c.fill(); }); c.restore(); }
function g2(V, dt, d, k) {
  if (melt > 0 && melt < 1) { melt = Math.min(1, melt + dt * .4); if (melt >= 1) { S.road = true; sound.chime(); hi(sc2().x + sc2().w * .5, sc2().y + 70 * k, '얼음이 녹아 물이 되었어요', 2200); push(); } }
  const s = sc2(), T = tgt2(), frame = (c, f) => { c.save(); c.beginPath(); c.roundRect(s.x, s.y, s.w, s.h, 24 * k); c.fillStyle = '#C4DCE8'; c.fill(); c.clip(); f(); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 8 * k; c.beginPath(); c.roundRect(s.x, s.y, s.w, s.h, 24 * k); c.stroke(); };
  if (!S.road) {
    const y = s.y + s.h * .62, m = melt;
    V.back = (c) => frame(c, () => { c.fillStyle = '#EAF3F6'; c.beginPath(); c.moveTo(s.x, y); c.quadraticCurveTo(s.x + s.w * .25, y - 90 * k, s.x + s.w * .5, y); c.quadraticCurveTo(s.x + s.w * .75, y - 60 * k, s.x + s.w, y); c.fill(); c.fillStyle = '#6B7872'; c.fillRect(s.x, y, s.w, s.h); c.fillStyle = '#E9C98C'; for (let i = 0; i < 7; i++) c.fillRect(s.x + (i + .2) * s.w / 7, y + s.h * .2, s.w / 13, 6 * k); c.fillStyle = `rgba(214,236,246,${.92 * (1 - m)})`; c.fillRect(s.x, y, s.w, s.h); c.strokeStyle = `rgba(255,255,255,${1 - m})`; c.lineWidth = 4 * k; for (let i = 0; i < 9; i++) { const X = s.x + s.w * (i * .618 % 1), Y = y + s.h * (.06 + (i * .37 % 1) * .28); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 46 * k, Y - 8 * k); c.stroke(); } if (m > 0) { c.fillStyle = `rgba(143,199,219,${.55 * m})`; [[.2, .1], [.55, .24], [.84, .12]].forEach((p) => { c.beginPath(); c.ellipse(s.x + s.w * p[0], y + s.h * p[1], 84 * k, 13 * k, 0, 0, TAU); c.fill(); }); c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const p = clamp(m * 3 - i * .02, 0, 1); if (p < 1 || m < .6) { c.beginPath(); c.arc(s.x + s.w * (i * .7549 % 1), y - 100 * k * (1 - p) + s.h * (.04 + (i * .37 % 1) * .3) * p, 3.4 * k, 0, TAU); c.fill(); } } } car(c, s.x + s.w * .3 + (m ? 0 : Math.sin(W.t * 2) * 12 * k), y + s.h * .12, k, '#D8604F', m ? 0 : Math.sin(W.t * 2) * .05); flakes(c, s, 26, .12); });
    kit.label('T', s.x + 74, s.y + 16 * k, 'pill', '−5 ℃'); if (!melt) { const h = kit.held('bag'), p = h ? d : side(0, 1); V.tools.push({ ...p, art: 'bag', held: h }); if (h) V.rings.push({ ...T, r: 46 * k, hot: LEN(d, T) < 170 * k }); }
    return kit.note('제설제(염화 칼슘 등)가 녹아 섞인 물은 0 ℃보다 낮은 온도에서 얼기 시작해요.');
  }
  if (S.eng >= 0) { const o = et; et = Math.min(3, et + dt * .8); if (o < 1 && et >= 1) { if (S.eng) sound.chime(); else { wrong(); hi(T.x, T.y - 150 * k, '물이 얼면서 부피가 커져 물통이 깨졌어요'); } talk(); push(); } if (!S.eng && et >= 3) { S.eng = -1; et = 0; push(); } }
  const f = clamp(et, 0, 1), bad = S.eng === 0, bw = 270 * k, bh = 220 * k, X = T.x, Y = T.y + bh / 2;
  V.back = (c) => frame(c, () => { c.fillStyle = '#A9B9BC'; c.fillRect(s.x, s.y, s.w, s.h); c.fillStyle = '#8B9BA0'; c.beginPath(); c.roundRect(s.x + s.w * .04, Y - bh * .72, X - bw / 2 - s.x - s.w * .04 - 40 * k, bh * .72, 14 * k); c.fill(); c.fillStyle = '#6E7E83'; for (let i = 0; i < 4; i++) c.fillRect(s.x + s.w * .06, Y - bh * .62 + i * 34 * k, X - bw / 2 - s.x - s.w * .1 - 40 * k, 10 * k); c.strokeStyle = '#54655D'; c.lineWidth = 20 * k; c.beginPath(); c.moveTo(X - bw / 2 - 60 * k, Y - 40 * k); c.lineTo(X - bw / 2, Y - 40 * k); c.moveTo(X - bw / 2 - 60 * k, Y - bh * .62); c.lineTo(X - bw / 2, Y - bh * .62); c.stroke(); c.fillStyle = '#54655D'; c.fillRect(s.x, Y + 6 * k, s.w, s.h); glass(W, c, X, Y, bw, bh, { q: 16 * k, lv: S.eng < 0 ? 0 : bh * .78 * Math.min(1, f * 2), col: S.eng ? '#8FD09B' : '#9CD0E6', in: (z) => { if (bad && f > .5) { z.fillStyle = `rgba(240,249,253,${(f - .5) * 1.7})`; z.fillRect(X - bw / 2, Y - bh * .84, bw, bh); z.strokeStyle = '#7FAEC4'; z.lineWidth = 3 * k; for (let i = 0; i < 8; i++) { z.beginPath(); z.moveTo(X + (i - 4) * 36 * k, Y - bh * .8); z.lineTo(X + (i - 3) * 36 * k, Y); z.stroke(); } } } }); if (bad && f >= 1) { c.strokeStyle = '#C2412D'; c.lineWidth = 5 * k; c.beginPath(); c.moveTo(X + bw * .3, Y - bh * .95); [[.2, .7], [.33, .55], [.17, .35], [.3, .12]].forEach((p) => c.lineTo(X + bw * p[0], Y - bh * p[1])); c.stroke(); } flakes(c, s, 20, .1); });
  kit.label('T', s.x + 82, s.y + 16 * k, 'pill', '−15 ℃'); kit.label('b', X, Y + 12 * k, 'name', '엔진을 식히는 물통'); if (S.eng === 1 && f >= 1) kit.label('ok', X, Y - bh - 44 * k, 'pill', '얼지 않아요');
  if (S.eng < 0) { [0, 1].forEach((i) => { const h = kit.held('e' + i), p = h ? d : side(i, 2); V.tools.push({ ...p, art: ['wat', 'anti'][i], held: h }); if (h) V.rings.push({ x: X, y: T.y, r: 50 * k, hot: LEN(d, T) < 190 * k }); else kit.label('e' + i, p.x, p.y + W.tr + 8, 'name', ['물', '부동액+물'][i]); if (!h) kit.label('m' + i, p.x, p.y + W.tr + 40, 'name', `<small>${['0', '−37'][i]} ℃에서 얼기 시작</small>`); }); }
  kit.note('부동액은 물에 섞어, 0 ℃보다 낮은 온도에서도 얼지 않게 하는 물질이에요.');
}
const boxes = (c, k, hot) => [0, 1].forEach((i) => { const b = bin(i); c.fillStyle = hot === i ? '#fff' : 'rgba(255,255,255,.62)'; c.strokeStyle = [MAIN, '#1C6AA3'][i]; c.lineWidth = hot === i ? 7 : 4; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 24 * k); c.fill(); c.stroke(); });
const over = (d) => (d && /^[ip]\d/.test(d.n) ? [0, 1].findIndex((i) => { const q = bin(i); return d.x > q.x && d.x < q.x + q.w && d.y < q.y + q.h + 30 * W.k; }) : -1);
function g3(V, dt, d, k) {
  const b = batch(); V.back = (c) => { boxes(c, k, over(d)); [0, 1].forEach((n) => { const L = ITEM.map((e, i) => i).filter((i) => ITEM[i][2] === n); L.forEach((i, j) => { if (S.it[i]) { const p = inBin(n, j, 4), a = ART[ITEM[i][1]], h = 74 * k; img(c, ITEM[i][1], p.x, p.y - 12 * k, h * (a.width / a.height || 1), h); } }); }); };
  [0, 1].forEach((n) => { kit.label('b' + n, binC(n).x, bin(n).y + 12 * k, 'pill', ['순물질', '혼합물'][n]); ITEM.map((e, i) => i).filter((i) => ITEM[i][2] === n).forEach((i, j) => { if (S.it[i]) { const p = inBin(n, j, 4); kit.label('d' + i, p.x, p.y + 30 * k, 'name', ITEM[i][0]); } }); });
  for (let j = 0; j < 4; j++) { const i = b * 4 + j; if (S.it[i]) continue; const h = kit.held('i' + i), p = h ? d : itH(j); V.tools.push({ ...p, art: ITEM[i][1], held: h }); if (!h) kit.label('i' + i, p.x, p.y + W.tr + 8, 'name', ITEM[i][0]); }
}
function g4(V, dt, d, k) {
  if (!allP()) {
    V.back = (c) => { boxes(c, k, over(d)); [0, 1].forEach((n) => { let j = 0; PROP.forEach((e, i) => { if (e[1] !== n) return; const p = inBin(n, j++, 4); if (S.pr[i]) card(W, c, { ...p, w: Math.min(150, bin(0).w * .4), h: 50 }, e[0], true); }); }); PROP.forEach((e, i) => { if (!S.pr[i] && !kit.held('p' + i)) card(W, c, prH(i), e[0]); }); };
    if (d && d.n[0] === 'p') V.front = (c) => card(W, c, { ...prH(+d.n[1]), x: d.x, y: d.y }, PROP[+d.n[1]][0]); [0, 1].forEach((n) => kit.label('b' + n, binC(n).x, bin(n).y + 12 * k, 'pill', ['물질의 특성이에요', '물질의 특성이 아니에요'][n])); return;
  }
  [0, 1].forEach((i) => { if (S.me[i] && mt[i] < 1) { mt[i] = Math.min(1, mt[i] + dt * .5); if (mt[i] >= 1) { sound.ding(); push(); } } });
  const busy = mt.findIndex((v) => v < 1), at = busy >= 0 ? busy : meas() ? 1 : -1, M = meas() && busy < 0, a = stn(0), b = stn(1), fw = 116 * k, fh = 128 * k, pot = (c, x, y, e, bl) => { flask(W, c, x, y, fw, fh, { lv: fh * .42, col: '#C8BEDF', edge: e, in: bl ? (z) => boil(W, z, x, y, fw * .8, fh * .42) : null }); if (bl) steam(W, c, x, y - fh - 6 * k); };
  V.back = (c) => {
    W.shadow(a.x, a.y + 62 * k, 130 * k); c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(a.x - 110 * k, a.y, 220 * k, 13 * k, 6 * k); c.fill(); c.fillStyle = '#E9EEEA'; c.beginPath(); c.roundRect(a.x - 104 * k, a.y + 12 * k, 208 * k, 50 * k, 12 * k); c.fill(); c.fillStyle = INK; c.beginPath(); c.roundRect(a.x - 56 * k, a.y + 20 * k, 112 * k, 34 * k, 8 * k); c.fill(); c.fillStyle = '#A8F0CF'; c.font = W.font(20 * k, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((at === 0 ? 79 * Math.min(1, mt[0] * 3) : 0).toFixed(1) + ' g', a.x, a.y + 38 * k);
    plate(W, c, b.x, b.y, 230 * k, at === 1 && !M); if (at >= 0) pot(c, stn(at).x, stn(at).y, null, at === 1 && mt[1] > .5 && !M); else if (!kit.held('fl')) { const f = flH(); pot(c, f.x, f.y + fh / 2, shell.locked ? null : TOOL); }
    if (M) CAND.forEach((e, i) => { const q = cd(i), ok = S.who === ANS && i === ANS, hot = kit.held('ask') && Math.abs(d.x - q.x) < q.w / 2 && Math.abs(d.y - q.y) < q.h / 2 + 8; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, 18); c.fill(); c.strokeStyle = ok || hot ? MAIN : '#C9D3CE'; c.lineWidth = ok || hot ? 5 : 3; c.stroke(); c.fillStyle = INK; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = W.font(20, 700); c.fillText(e[0], q.x - q.w / 2 + 20, q.y); c.font = W.font(17); c.textAlign = 'right'; c.fillText(`밀도 ${e[1]} g/cm³`, q.x + q.w / 2 - 18, q.y - 15); c.fillText(`끓는점 ${e[2]} ℃`, q.x + q.w / 2 - 18, q.y + 15); });
  };
  if (kit.held('fl')) { V.front = (c) => pot(c, d.x, d.y + fh / 2, TOOL); [0, 1].forEach((i) => { if (!S.me[i]) V.rings.push({ x: stn(i).x, y: stn(i).y - 60 * k, r: 44 * k, hot: Math.abs(d.x - stn(i).x) < 150 * k }); }); }
  if (at < 0 && !kit.held('fl')) kit.label('f', flH().x, flH().y + fh / 2 + 12 * k, 'name', '이름 모를 액체 <small>100 cm³</small>');
  kit.note('실제 실험에서는 액체를 전열기에 바로 올리지 않고 물중탕으로 가열해요.'); kit.label('sa', a.x, a.y + 74 * k, 'name', '저울'); kit.label('sb', b.x, b.y + 74 * k, 'name', '전열기'); if (S.me[0] && mt[0] >= 1) kit.label('v0', a.x, a.y - 212 * k, 'pill', '밀도 0.79 g/cm³'); if (S.me[0] && mt[0] >= 1) kit.label('w0', a.x, a.y - 212 * k + 46, 'name', '<small>79 g ÷ 100 cm³</small>'); if (S.me[1]) kit.label('v1', b.x, b.y - 212 * k, 'pill', mt[1] >= 1 ? '끓는점 78 ℃' : `${Math.round(20 + 58 * Math.min(1, mt[1] * 2))} ℃`);
  if (M && S.who !== ANS) V.tools.push({ ...(kit.held('ask') ? d : whoH()), art: 'askq', held: kit.held('ask') });
}
ART.askq = svg(60, 60, '<path d="M20 22q0-12 11-12t11 11q0 7-7 10-5 2-5 8" fill="none" stroke="#1F6F5C" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="50" r="4.6" fill="#1F6F5C"/>');

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, busy: () => !!run || melt > 0 && melt < 1 || S.g === 'g2' && S.eng >= 0 && (S.eng ? et < 1 : true) || mt.some((v) => v < 1), CV, ITEM, PROP, pos: { leverAt, LEV, nameH, onC, side, tgt2, itH, binC, prH, flH, stn, cd, whoH } };   // 자동 점검용
