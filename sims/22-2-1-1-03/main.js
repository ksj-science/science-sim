// 녹는점과 끓는점 — ① 녹는점과 어는점 찾기 ② 끓는점으로 물질 알아내기 ③ 온도와 물질의 상태 ④ 쓰임새에 알맞은 물질 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import { glass, flask, plate, boil, steam } from '../../lib/stage-draw.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv), RED = '#C2412D';
const coil = (col) => svg(80, 60, `<path d="M6 44h12c8 0 4-28 12-28s4 28 10 28 4-28 10-28 4 28 12 28h12" fill="none" stroke="#54655D" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 44h12c8 0 4-28 12-28s4 28 10 28 4-28 10-28 4 28 12 28h12" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`);
const jar = (col) => svg(60, 76, `<path d="M20 8h20v12q12 6 12 18v26q0 6-6 6H14q-6 0-6-6V38q0-12 12-18z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M11 40h38v23q0 4-4 4H15q-4 0-4-4z" fill="${col}"/><path d="M18 4h24v9H18z" fill="#1F6F5C"/>`);
Object.assign(ART, {
  lr: svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  ud: svg(60, 60, '<path d="M30 12v36M18 22l12-12 12 12M18 38l12 12 12-12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  ask: svg(60, 60, '<path d="M20 22q0-12 11-12t11 11q0 7-7 10-5 2-5 8" fill="none" stroke="#1F6F5C" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="50" r="4.6" fill="#1F6F5C"/>'),
  cu: coil('#D98A55'), w: coil('#8C979B'), pb: coil('#6F7B8A'), fe: coil('#A3ABAE'), sn: coil('#DCE3E6'), hg: jar('#AEB9BE'), wt: jar('#8FC7DB'), et: jar('#E0574A'),
});
/* ① 팔미트산: 물중탕(1분에 3.5 ℃씩 18분 동안 데운 뒤 식힘)에 든 시료의 온도 */
const MP = 63, HEAT = 18, END = 40, CURVE = [3, 5].map((m) => { let h = m * 1.8 * (25 - MP), Tb = 25; const L = m * 200, a = []; for (let s = 0; s <= END * 60; s++) { const T = h < 0 ? MP + h / (m * 1.8) : h <= L ? MP : MP + (h - L) / (m * 2.3); if (s % 10 === 0) a.push([s / 60, T, clamp(h / L, 0, 1), Tb]); Tb = s < HEAT * 60 ? Tb + 3.5 / 60 : Tb + (25 - Tb) / 600; h += .3 * (Tb - T); } return a; });
const now = (i) => CURVE[i][Math.round(S.t * 6)];
/* ② 전열기 70 W, 1기압. 질량 g, 비열 J/(g·℃), 끓는점 ℃ */
const LIQ = [['에탄올', 50, 2.4, 78, '#C2412D'], ['에탄올', 100, 2.4, 78, '#E08A2E'], ['물', 100, 4.2, 100, '#1C6AA3'], ['수수께끼 액체', 80, 2.4, 78, '#6A3FA0']], BE = 12, tb = (i) => (LIQ[i][3] - 20) * LIQ[i][1] * LIQ[i][2] / (70 * 60), Tb = (i, t) => Math.min(LIQ[i][3], 20 + (LIQ[i][3] - 20) * t / tb(i));
/* ③ 1기압에서의 녹는점·끓는점 ℃ */
const SUBST = [['구리', 1085, 2562], ['염화 나트륨', 802, 1465], ['물', 0, 100], ['에탄올', -114, 78], ['산소', -219, -183], ['질소', -210, -196]], ST = ['고체', '액체', '기체'], SC = ['#9DB2BF', '#8FCBE0', '#F3DDA6'];
const st = (i, T) => (T < SUBST[i][1] ? 0 : T < SUBST[i][2] ? 1 : 2), GOAL = [[2, 0, 3, 1], [1, 1, 0, 0], [4, 1, 5, 2]], okG = (n) => { const g = GOAL[n]; return st(g[0], S.T) === g[1] && st(g[2], S.T) === g[3]; };
const AX = [-250, -170, -100, 0, 100, 1000, 2000, 2700], AW = [2.2, 1, 1.2, 1.2, 1.4, 1, 1].reduce((a, w) => [...a, a[a.length - 1] + w / 9], [0]);
const toF = (T) => { const i = clamp(AX.findIndex((v) => T < v) - 1, 0, 6), j = T >= 2700 ? 6 : i; return AW[j] + (AW[j + 1] - AW[j]) * (T - AX[j]) / (AX[j + 1] - AX[j]); }, toT = (f) => { let i = 0; while (i < 6 && f > AW[i + 1]) i++; const T = AX[i] + (AX[i + 1] - AX[i]) * (f - AW[i]) / (AW[i + 1] - AW[i]); return clamp(Math.abs(T) > 150 && i > 3 ? Math.round(T / 5) * 5 : Math.round(T), -250, 2700); };
/* ④ 쓰임새: 이름, 그림, 녹는점 */
const USE = [
  { q: '전구 속 온도 2500 ℃', o: [['구리', 'cu', 1085], ['텅스텐', 'w', 3422], ['납', 'pb', 327]], a: 1, bad: () => '너무 뜨거워 녹아서 끊어졌어요' },
  { q: '인두 온도 350 ℃', o: [['철', 'fe', 1538], ['구리', 'cu', 1085], ['주석', 'sn', 232]], a: 2, bad: () => '인두를 대도 녹지 않아 붙일 수 없어요' },
  { q: '남극의 겨울 −60 ℃', o: [['수은', 'hg', -39], ['물', 'wt', 0], ['에탄올', 'et', -114]], a: 2, bad: () => '얼어 버려서 온도를 잴 수 없어요' },
];
const num = (v) => String(v).replace('-', '−');

const fresh = () => ({ g: 'g1', t: 0, mp: false, line: 40, bt: [0, 0, 0, 0], on: -1, bp: false, bl: 40, same: false, T: 25, s: [0, 0, 0], u: [0, 0, 0] });
let S = fresh(), spoken = '', run = 0, lever = 0, try_ = -1, ut = 0;
const hot3 = () => S.bt.slice(0, 3).every((v) => v >= BE), part = () => S.u.indexOf(0);

/* ───────── 자리 ───────── */
const tall = () => W.tall;
const gbox = () => (tall() ? { x: 34, y: W.ty + 196 * W.k, w: W.W - 68, h: W.H - W.ty - 196 * W.k - 30 } : { x: W.W * .5, y: W.top + 14, w: W.W * .5 - 34, h: W.H - W.top - 50 });
const rig = () => { const k = W.k; return { x: W.W * (tall() ? .5 : .245), y: W.ty - 48 * k, w: 330 * k, bw: 240 * k, bh: (tall() ? 176 : 260) * k }; };
const LEV = () => 116 * W.k, leverAt = () => { const r = rig(), on = S.t > 0 && S.t < HEAT || S.t === HEAT && !(run < 0); return { x: r.x - LEV() / 2 + (on ? LEV() : 0) + lever, y: r.y + 36 * W.k }; };
const gr1 = () => ({ ...gbox(), tMax: END, lo: 20, hi: 90, xStep: 5, yStep: 10 }), gr2 = () => ({ ...gbox(), tMax: BE, lo: 0, hi: 120, xStep: 2, yStep: 20 });
const knob = () => { const g = S.g === 'g1' ? gr1() : gr2(), q = W.graphXY(g); return { x: q.X(g.tMax * .93), y: q.Y(S.g === 'g1' ? S.line : S.bl) }; };
const fl = (i) => { const k = W.k; return { x: W.W * (tall() ? (i === 3 ? .3 : [.18, .5, .82][i]) : i === 3 ? .14 : [.09, .245, .4][i]), y: tall() ? W.ty + 158 * k : W.H - 44 * k, w: 104 * k, h: 116 * k }; }, flC = (i) => ({ x: fl(i).x, y: fl(i).y - fl(i).h / 2 });
const onPlate = () => { const r = rig(); return { x: r.x, y: r.y - 80 * W.k }; };
const askHome = () => ({ x: W.W * (tall() ? .7 : .35), y: fl(3).y - 46 * W.k }), ringAt = (n) => { const q = W.graphXY(gr2()); return { x: q.X(BE * (n ? .84 : .5)), y: q.Y(n ? 100 : 78) }; };
const pn = () => { const k = W.k, x = tall() ? 24 : W.W * .06, w = W.W - x * 2, y = W.top + 16 * k, h = W.H - y - (tall() ? 200 : 122) * k; return { x, y, w, h, a: x + (tall() ? 128 : 160), b: x + w - (tall() ? 92 : 120), rh: (h - 60) / 6, ry: y + 16 }; };
const tk = () => { const p = pn(); return { x: p.a + (p.b - p.a) * toF(S.T), y: p.y + p.h + 40 * W.k }; };
const obj = () => ({ x: W.W * (tall() ? .5 : .33), y: W.top + (W.ty - W.top) * .52 }), opt = (i) => (tall() ? { x: W.W * [.2, .5, .8][i], y: W.ty + (W.H - W.ty) * .42 } : { x: W.W * .74 + (i - 1) * 176 * W.k, y: W.top + 200 * W.k });

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (at, text) => ({ target: '#scene', point: kit.at(at), action: 'look', text }), gText = ['물은 고체이고 에탄올은 액체인', '염화 나트륨은 액체이고 구리는 고체인', '산소는 액체이고 질소는 기체인'];
const stM = (n, label) => ({ id: 'st' + (n + 1), tab: 'g3', label, text: `온도 손잡이를 끌어 ${gText[n]} 온도를 찾아 보세요`, ok: () => !!S.s[n], hint: () => H(tk, () => { const p = pn(), x = tk().x; return { x: x + (x > (p.a + p.b) / 2 ? -1 : 1) * W.W * .2, y: tk().y }; }, '손잡이를 좌우로 끌며, 두 물질의 막대에서 세로줄이 지나는 색을 살펴봐요') });
const useM = (n, id, label, text) => ({ id, tab: 'g4', label, text, ok: () => !!S.u[n], hint: () => look(obj, '물질마다 적힌 녹는점을 이곳의 온도와 견주어 보고, 하나를 골라 이리로 끌어요') });
const MISSIONS = [
  { id: 'melt', tab: 'g1', label: '가열하기', text: '손잡이를 오른쪽으로 밀어 두 시험관의 고체를 가열해 보세요', ok: () => S.t >= HEAT, hint: () => H(leverAt, () => ({ x: leverAt().x + LEV(), y: leverAt().y }), '노란 손잡이를 잡고 오른쪽 끝까지 밀어요') },
  { id: 'mp', tab: 'g1', label: '녹는점찾기', text: '온도가 변하지 않는 구간이 있나요? 가로선을 끌어 그 온도에 맞춰 보세요', ok: () => S.mp, hint: () => H(knob, () => ({ x: knob().x, y: knob().y - 60 }), '손잡이를 위아래로 끌어, 두 그래프가 함께 평평한 곳에 가로선을 맞춰요') },
  { id: 'freeze', tab: 'g1', label: '식히기', text: '이번에는 손잡이를 왼쪽으로 밀어 식혀 보세요. 몇 도에서 다시 굳나요?', ok: () => S.t >= END, hint: () => H(leverAt, () => ({ x: leverAt().x - LEV(), y: leverAt().y }), '노란 손잡이를 왼쪽 끝까지 밀어요') },
  { id: 'boil', tab: 'g2', label: '끓이기', text: '플라스크를 하나씩 전열기에 올려 끓을 때까지 가열해 보세요', ok: hot3, hint: () => { const i = Math.max(0, S.bt.slice(0, 3).findIndex((v) => v < BE)); return S.on >= 0 && S.bt[S.on] < BE ? look(onPlate, '끓을 때까지 그래프를 지켜봐요') : H(() => flC(i), onPlate, '플라스크를 끌어 전열기 위에 놓아요'); } },
  { id: 'bp', tab: 'g2', label: '끓는점찾기', text: '가로선을 끌어 에탄올이 끓는 동안의 온도에 맞춰 보세요', ok: () => S.bp, hint: () => H(knob, () => ({ x: knob().x, y: knob().y - 60 }), '두 에탄올 그래프가 함께 평평한 곳에 가로선을 맞춰요') },
  { id: 'who', tab: 'g2', label: '수수께끼', text: '수수께끼 액체는 무엇일까요? 끓여 보고 물음표를 같은 물질의 그래프에 놓아 보세요', ok: () => S.same, hint: () => (S.bt[3] < BE ? S.on === 3 ? look(onPlate, '끓을 때까지 그래프를 지켜봐요') : H(() => flC(3), onPlate, '먼저 수수께끼 액체를 전열기에 올려요') : look(() => { const q = W.graphXY(gr2()); return { x: q.X(6), y: q.Y(60) }; }, '새 그래프가 어떤 온도에서 평평해졌는지 살펴봐요')) },
  stM(0, '물과에탄올'), stM(1, '소금과구리'), stM(2, '산소와질소'),
  useM(0, 'bulb', '전구', '전구의 빛나는 선은 아주 뜨거워져요. 녹지 않을 물질을 골라 끼워 보세요'),
  useM(1, 'solder', '납땜', '금속을 녹여 끊어진 전선을 이어요. 인두로 녹일 수 있는 물질을 골라 대 보세요'),
  useM(2, 'cold', '남극온도계', '남극에서 쓸 온도계예요. 얼지 않고 액체로 있을 물질을 골라 넣어 보세요'),
];
const GROUPS = [{ id: 'g1', tab: '1 녹는점', name: '녹는점' }, { id: 'g2', tab: '2 끓는점', name: '끓는점' }, { id: 'g3', tab: '3 온도와 상태', name: '온도와 상태' }, { id: 'g4', tab: '4 쓰임새', name: '쓰임새' }];
const shell = new StageShell({
  unit: '22-2-1-1-03', title: '녹는점과 끓는점', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ mp: S.mp ? MP + ' ℃' : '', bp: S.bp ? '78 ℃' : '' }),
  snapshot: () => ({ sc: { ...S, t: S.t >= END ? END : S.t >= HEAT ? HEAT : 0, bt: S.bt.map((v) => (v >= BE ? BE : 0)), on: S.on >= 0 && S.bt[S.on] >= BE ? S.on : -1 } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, heatMin: Math.round(S.t), heating: ['식히는 중', '멈춤', '가열 중'][run + 1], lineTemp: Math.round(S.line), meltingPoint: S.mp ? MP : null, boiled: S.bt.filter((v) => v >= BE).length, boilLine: Math.round(S.bl), boilingPoint: S.bp ? 78 : null, mystery: S.same, temperature: S.T, states: SUBST.map((_, i) => ST[st(i, S.T)]).join('·'), uses: S.u.filter(Boolean).length });
  shell.check();
}
const KEYS = { g1: ['t', 'mp', 'line'], g2: ['bt', 'on', 'bp', 'bl', 'same'], g3: ['T', 's'], g4: ['u'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  const dk = { g1: .46, g2: .46, g3: .9, g4: .64 }[S.g], dw = S.g === 'g3' ? .9 : S.g === 'g4' ? .78 : .69; if (W.deskTall !== dk || W.deskWide !== dw) { W.deskTall = dk; W.deskWide = dw; W.size(); }
  if (S.t > 0 && S.t < HEAT) S.t = 0; if (S.t > HEAT && S.t < END) S.t = HEAT; S.bt = S.bt.map((v) => (v >= BE ? BE : 0)); if (S.on >= 0 && !S.bt[S.on]) S.on = -1;
  spoken = ''; run = S.t >= END ? -1 : 0; lever = 0; try_ = -1; ut = 0; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.t >= END) return say('g1', '녹는 동안 일정한 온도가 <b>녹는점</b>이에요. 양이나 불의 세기가 달라도 같고, 굳을 때의 <b>어는점</b>과도 같아요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.same) return say('g2', '끓는 동안 일정한 온도가 <b>끓는점</b>이에요. 양이나 불의 세기가 달라도 같고, 물질마다 달라서 물질을 구별할 수 있어요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.s.every(Boolean)) return say('g3', '<b>녹는점</b>보다 낮으면 고체, 녹는점과 끓는점 사이면 액체, <b>끓는점</b>보다 높으면 기체예요', '다음', () => go('g4'));
  if (S.g === 'g4' && part() < 0) return say('g4', '녹는점은 물질마다 달라요. 그래서 <b>쓰임새에 알맞은 물질</b>을 골라 쓸 수 있어요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, y, t, ms); }, wrong = () => sound.softLow(), LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null);
  if (S.g === 'g1') return run || S.t >= END ? null : S.t >= HEAT && !S.mp ? it('line', knob(), 50) : it('lever', leverAt(), 54);
  if (S.g === 'g2') { if (S.on >= 0 && S.bt[S.on] < BE) return null; if (!hot3() || (S.bp && S.bt[3] < BE)) { for (const i of hot3() ? [3] : [0, 1, 2]) if (S.bt[i] < BE) { const r = it('f' + i, flC(i), 64 * W.k); if (r) return r; } return null; } return !S.bp ? it('line', knob(), 50) : S.same ? null : it('ask', askHome()); }
  if (S.g === 'g3') return it('T', tk(), 54);
  if (part() < 0 || try_ >= 0) return null; for (let i = 0; i < 3; i++) { const r = it('u' + i, opt(i)); if (r) return r; } return null;
}
function move(d) {
  if (d.n === 'lever') lever = clamp(d.x - (d.x0 - d.dx), S.t ? -LEV() : 0, S.t ? 0 : LEV());
  if (d.n === 'line') { const g1 = S.g === 'g1', q = W.graphXY(g1 ? gr1() : gr2()), v = clamp(q.V(d.y), g1 ? 22 : 4, g1 ? 88 : 116); if (g1) S.line = v; else S.bl = v; }
  if (d.n === 'T') { const p = pn(), o = S.T; S.T = toT(clamp((d.x - p.a) / (p.b - p.a), 0, 1)); if (SUBST.some((s) => s[1] === S.T || s[2] === S.T)) S.T += 1; if (SUBST.some((_, i) => st(i, S.T) !== st(i, o))) sound.tick(.5); }
}
function drop(d, cancel) {
  const n = d.n, k = W.k; if (n === 'lever') { const l = lever; lever = 0; if (!cancel && Math.abs(l) > LEV() * .6) heat(); return; } if (cancel) return; shell.clearBubbles();
  if (n === 'line') setLine(); else if (n[0] === 'f') { const r = rig(); if (Math.abs(d.x - r.x) < 180 * k && d.y > r.y - 260 * k && d.y < r.y + 70 * k) put(+n[1]); }
  else if (n === 'ask') { const a = LEN(d, ringAt(0)), b = LEN(d, ringAt(1)); if (Math.min(a, b) < 90 * k) who(a < b ? 0 : 1); }
  else if (n === 'T') tryT(); else if (n[0] === 'u') { if (LEN(d, obj()) < 190 * k) use(+n[1]); }
  talk(); push();
}
function heat() { run = S.t ? -1 : 1; sound.soft(); }
function setLine() {
  if (S.g === 'g1') { if (Math.abs(S.line - MP) < 3) { S.line = MP; S.mp = true; sound.chime(); } else { wrong(); hi(knob().x - 60, knob().y - 66, S.line > 70 ? '여기서는 이미 모두 녹아 액체예요' : '두 그래프가 함께 평평한 곳을 찾아봐요'); } }
  else if (Math.abs(S.bl - 78) < 4.5) { S.bl = 78; S.bp = true; sound.chime(); } else { wrong(); hi(knob().x - 60, knob().y - 66, Math.abs(S.bl - 100) < 5 ? '여기는 물이 끓는 온도예요' : '두 에탄올 그래프가 함께 평평한 곳을 찾아봐요'); }
}
function put(i) { S.on = i; S.bt[i] = .001; sound.soft(); }
function who(i) { if (!i) { S.same = true; sound.chime(); } else { wrong(); hi(ringAt(1).x, ringAt(1).y - 74 * W.k, '새 그래프가 평평해진 온도와 달라요'); } }
function tryT() { const n = S.s.indexOf(0); if (n >= 0 && okG(n)) { S.s[n] = 1; sound.chime(); } else if (n >= 0) { const g = GOAL[n], i = st(g[0], S.T) === g[1] ? 2 : 0; hi(W.W / 2, tk().y - 74 * W.k, `지금 ${SUBST[g[i]][0]}${g[i] === 1 || g[i] === 2 || g[i] === 3 ? '은' : '는'} ${ST[st(g[i], S.T)]}예요`); } }
function use(i) { try_ = i; ut = 0; sound.soft(); }
function key() {
  if (S.g === 'g1') { if (run) return; if (!S.t || S.mp) { if (S.t < END) heat(); } else { S.line = MP; setLine(); } }
  else if (S.g === 'g2') { if (S.on >= 0 && S.bt[S.on] < BE) return; if (!hot3()) put(S.bt.findIndex((v) => v < BE)); else if (!S.bp) { S.bl = 78; setLine(); } else if (S.bt[3] < BE) put(3); else if (!S.same) { key.n = !key.n; who(key.n ? 1 : 0); } }
  else if (S.g === 'g3') { const n = S.s.indexOf(0); S.T = [-50, 900, -190, 25][n < 0 ? 3 : n]; tryT(); }
  else if (part() >= 0 && try_ < 0) { key.u = ((key.u ?? -1) + 1) % 3; use(key.u); }
  talk(); push();
}

/* ───────── 그림 ───────── */
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; ({ g1, g2, g3, g4 })[S.g](V, dt, d, k); kit.end(); W.V = V; };
const hline = (c, g, T) => { const q = W.graphXY(g); c.strokeStyle = MAIN; c.lineWidth = 3.5; c.setLineDash([10, 7]); c.beginPath(); c.moveTo(q.X(0), q.Y(T)); c.lineTo(q.X(g.tMax), q.Y(T)); c.stroke(); c.setLineDash([]); };
function g1(V, dt, d, k) {
  if (run === 1 && S.t < HEAT || run === -1 && S.t < END) { const o = S.t, e = run === 1 ? HEAT : END; S.t = Math.min(e, S.t + dt * 3.1); if (Math.floor(o / 2) !== Math.floor(S.t / 2)) sound.tick(S.t / END); if (S.t >= e) { if (run === 1) run = 0; sound.chime(); talk(); push(); } }
  const r = rig(), g = { ...gr1(), series: [0, 1].map((i) => ({ p: S.t ? CURVE[i].slice(0, Math.round(S.t * 6) + 1) : [[0, 25]], col: ['#C2412D', '#1C6AA3'][i], name: ['3 g', '5 g'][i] })) }, on = S.t > 0 && S.t < HEAT || run === 1, N = [now(0), now(1)];
  V.back = (c) => {
    plate(W, c, r.x, r.y, r.w, on); const wt = clamp((N[0][3] - 25) / 60, 0, 1); glass(W, c, r.x, r.y, r.bw, r.bh * .8, { lv: r.bh * .62, col: `rgba(${150 + 70 * wt},${205 - 20 * wt},${226 - 50 * wt},.6)` });
    c.strokeStyle = '#B9C5BF'; c.lineWidth = 12 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(r.x - LEV() / 2, r.y + 36 * k); c.lineTo(r.x + LEV() / 2, r.y + 36 * k); c.stroke();
    [0, 1].forEach((i) => {
      const x = r.x + (i ? 58 : -58) * k, w = 62 * k, h = r.bh * .95, y = r.y - 16 * k, f = N[i][2], sh = (i ? 78 : 47) * k, solid = sh * (1 - f);
      glass(W, c, x, y, w, h, { q: 30 * k, t: 6, in: (e) => { e.fillStyle = 'rgba(255,255,255,.45)'; e.fillRect(x - w / 2, y - h, w, h); if (f > 0) { e.fillStyle = 'rgba(247,226,150,.9)'; e.fillRect(x - w / 2, y - sh, w, sh); } e.fillStyle = '#FBFBF6'; e.fillRect(x - w / 2, y - solid, w, solid); e.fillStyle = '#CBD3CF'; for (let n = 0; n < 40; n++) { const py = y - (n * 38.2 % 100) / 100 * sh; if (y - py < solid) { e.beginPath(); e.arc(x + ((n * 75.49 % 100) / 100 - .5) * w, py, 2.6 * k, 0, TAU); e.fill(); } } } });
      c.strokeStyle = INK; c.lineWidth = 4.5 * k; c.beginPath(); c.moveTo(x, y - h - 26 * k); c.lineTo(x, y - 18 * k); c.stroke(); c.fillStyle = ['#C2412D', '#1C6AA3'][i]; c.beginPath(); c.roundRect(x - 9 * k, y - h - 44 * k, 18 * k, 34 * k, 6 * k); c.fill();
    });
    W.graph(g); if (S.t >= HEAT && !run || S.mp) hline(c, g, S.line);
  };
  [0, 1].forEach((i) => { const x = r.x + (i ? 1 : -1) * (r.bw / 2 + 62 * k), y = r.y - r.bh * .62, f = N[i][2]; kit.label('n' + i, x, y, 'name', `<span style="color:${['#C2412D', '#1C6AA3'][i]}">팔미트산 ${i ? 5 : 3} g</span>`); kit.label('t' + i, x, y + 36, 'pill', `${N[i][1].toFixed(1)} ℃`); kit.label('f' + i, x, y + 82, 'name', f <= 0 ? '고체' : f >= 1 ? '액체' : '고체 + 액체'); });
  if (!run && S.t < END) { if (S.t >= HEAT && !S.mp) V.tools.push({ ...knob(), r: 28, art: 'ud', held: kit.held('line') }); else V.tools.push({ ...leverAt(), r: 30 * Math.max(.9, k), art: 'lr', held: kit.held('lever') }); }
  const q = W.graphXY(g); if (S.t >= HEAT && !run || S.mp) kit.label('mp', q.X(5), q.Y(S.line) - 40, S.mp ? 'pill' : 'name', S.mp ? `녹는점 ${MP} ℃` : `${Math.round(S.line)} ℃`); if (S.t >= END) kit.label('fp', q.X(28), q.Y(MP) - 40, 'pill', `어는점 ${MP} ℃`);
}
function pot(c, i, x, y, edge) { const f = fl(i), L = LIQ[i], T = Tb(i, S.bt[i]), b = S.on === i && S.bt[i] > tb(i) && S.bt[i] < BE, lv = f.h * [.24, .36, .36, .31][i]; flask(W, c, x, y, f.w, f.h, { lv, col: i === 2 ? '#9CCDE2' : i === 3 ? '#C8BEDF' : '#D5E3DC', edge, in: b ? (e) => boil(W, e, x, y, f.w * .8, lv) : null }); if (b) steam(W, c, x, y - f.h - 6 * W.k); }
function g2(V, dt, d, k) {
  if (S.on >= 0 && S.bt[S.on] < BE) { const i = S.on, o = S.bt[i]; S.bt[i] = Math.min(BE, o + dt * 3.6); if (Math.floor(o) !== Math.floor(S.bt[i])) sound.tick(S.bt[i] / BE); if (o < tb(i) && S.bt[i] >= tb(i)) sound.soft(); if (S.bt[i] >= BE) { sound.ding(); talk(); push(); } }
  const r = rig(), live = S.on >= 0 && S.bt[S.on] < BE, line = (i) => { const t = S.bt[i], a = tb(i); return t <= a ? [[0, 20], [t, Tb(i, t)]] : [[0, 20], [a, LIQ[i][3]], [t, LIQ[i][3]]]; }, nm = ['에탄올 50 g', '에탄올 100 g', '물 100 g', '수수께끼'];
  const g = { ...gr2(), series: [0, 1, 2, 3].filter((i) => S.bt[i]).map((i) => ({ p: line(i), col: LIQ[i][4], dim: i < 3 && S.bt[3] > 0 && i === 9 })) }, L = hot3() && S.bp ? [3] : [0, 1, 2], hold = d && d.n[0] === 'f' ? +d.n[1] : -1;
  V.back = (c) => {
    plate(W, c, r.x, r.y, r.w * .8, live); if (S.on >= 0) pot(c, S.on, r.x, r.y); L.forEach((i) => { if (S.on === i || hold === i) return; const f = fl(i); c.fillStyle = 'rgba(80,58,28,.2)'; c.beginPath(); c.ellipse(f.x, f.y, f.w * .6, 7 * k, 0, 0, TAU); c.fill(); pot(c, i, f.x, f.y, S.bt[i] < BE && !live && !shell.locked ? TOOL : null); }); W.graph(g); if (hot3() && (S.on < 3 && !live || S.bp)) hline(c, g, S.bl);
  };
  if (hold >= 0) V.front = (c) => pot(c, hold, d.x, d.y + fl(hold).h / 2, TOOL);
  L.forEach((i) => { if (S.on === i || hold === i) return; const f = fl(i); kit.label('n' + i, f.x, f.y + 5 * k, 'name', i === 3 ? '수수께끼 액체' : `<span style="color:${LIQ[i][4]}">${LIQ[i][0]}</span> <small>${LIQ[i][1]} g</small>`); });
  if (S.on >= 0) { const i = S.on; kit.label('T', r.x + 150 * k, r.y - 112 * k, 'pill', `${Tb(i, S.bt[i]).toFixed(0)} ℃`); kit.label('N', r.x + 150 * k, r.y - 112 * k + 46, 'name', S.bt[i] >= tb(i) ? '끓어요' : '데워지고 있어요'); }
  const q = W.graphXY(g); [0, 1, 2, 3].forEach((i) => { if (S.bt[i] < BE) return; const at = [[tb(0) + 1.2, 78, 14], [tb(1) + 3.2, 78, 14], [10.3, 100, -42], [6.2, 78, -42]][i]; kit.label('c' + i, q.X(at[0]), q.Y(at[1]) + at[2], 'name', `<span style="color:${LIQ[i][4]}">${nm[i]}</span>`); });
  if (hot3() && !live && !S.bp) { V.tools.push({ ...knob(), r: 28, art: 'ud', held: kit.held('line') }); kit.label('bl', q.X(1.1), q.Y(S.bl) - 38, 'name', `${Math.round(S.bl)} ℃`); } if (S.bp) kit.label('bl', q.X(1.6), q.Y(78) - 42, 'pill', '78 ℃');
  if (S.bt[3] >= BE && !S.same) { if (kit.held('ask')) [0, 1].forEach((n) => { const p = ringAt(n); V.rings.push({ ...p, r: 32 * k, hot: LEN(d, p) < 90 * k && LEN(d, p) < LEN(d, ringAt(1 - n)) }); }); V.tools.push({ ...(kit.held('ask') ? d : askHome()), art: 'ask', held: kit.held('ask') }); }
}
function g3(V, dt, d, k) {
  const p = pn(), X = (T) => p.a + (p.b - p.a) * toF(T), t = tk(), n = S.s.indexOf(0), want = n < 0 ? [] : [GOAL[n][0], GOAL[n][2]];
  V.back = (c) => {
    c.fillStyle = INK; c.beginPath(); c.roundRect(p.x - 8, p.y - 8, p.w + 16, p.h + 16, 26); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(p.x, p.y, p.w, p.h, 18); c.fill(); const yb = p.ry + p.rh * 6;
    SUBST.forEach((s, i) => {
      const y = p.ry + p.rh * i, h = p.rh * .54, y0 = y + p.rh * .38; if (want.includes(i)) { c.fillStyle = '#E3F0EA'; c.fillRect(p.x, y + 2, p.w, p.rh - 4); }
      [[-250, s[1]], [s[1], s[2]], [s[2], 2700]].forEach((r, j) => { const a = X(r[0]), b = X(r[1]); c.fillStyle = SC[j]; c.fillRect(a, y0, b - a, h); c.fillStyle = INK; c.font = W.font(16); c.textAlign = 'center'; c.textBaseline = 'middle'; if (b - a > 46) c.fillText(ST[j], (a + b) / 2, y0 + h / 2 + 1); });
      c.fillStyle = SUB; c.font = W.font(14); c.textAlign = 'right'; c.fillText(num(s[1]), X(s[1]) + 7, y0 - 9); c.textAlign = 'left'; c.fillText(num(s[2]), X(s[2]) - 7, y0 - 9);
      c.fillStyle = INK; c.font = W.font(tall() ? 17 : 19, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s[0], p.x + 16, y + p.rh / 2);
    });
    c.fillStyle = SUB; c.font = W.font(15); c.textAlign = 'center'; AX.forEach((v) => { c.fillRect(X(v) - 1, yb + 2, 2, 8); if (!(tall() && [-170, 2700].includes(v))) c.fillText(num(v), X(v), yb + 24); }); c.textAlign = 'left'; c.fillText('온도(℃)', p.x + 16, yb + 24);
    c.strokeStyle = RED; c.lineWidth = 4; c.beginPath(); c.moveTo(t.x, p.y + 6); c.lineTo(t.x, t.y - 20); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 12 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.a, t.y); c.lineTo(p.b, t.y); c.stroke();
  };
  SUBST.forEach((s, i) => kit.label('s' + i, p.b + (p.x + p.w - p.b) / 2, p.ry + p.rh * (i + .5) - 16, 'name', `<b style="color:${want.includes(i) && st(i, S.T) === GOAL[n][GOAL[n].indexOf(i, 0) === 0 && GOAL[n][0] === i ? 1 : 3] ? MAIN : SUB}">${ST[st(i, S.T)]}</b>`));
  V.tools.push({ x: t.x, y: t.y, r: 32, art: 'lr', held: kit.held('T') }); kit.label('T', clamp(t.x + (t.x > W.W * .7 ? -92 : 92), 70, W.W - 70), t.y - 20, 'pill', `${num(S.T)} ℃`); kit.note('막대 위의 두 숫자는 1기압에서의 녹는점과 끓는점(℃)이에요. 온도 눈금의 간격은 고르지 않아요.');
}
function g4(V, dt, d, k) {
  const n = part() < 0 ? 2 : part(), U = USE[n], o = obj(), i = try_, good = i === U.a; if (i >= 0) { const w = ut; ut += dt * .6; if (w < 1 && ut >= 1) { if (good) { S.u[n] = 1; sound.chime(); hi(o.x, o.y + 168 * k, ['녹지 않고 밝게 빛나요', '녹아서 두 전선이 이어졌어요', '얼지 않고 온도를 재요'][n], 2200); } else { wrong(); hi(o.x, o.y + 168 * k, U.bad()); } } if (ut >= (good ? 2 : 2.2)) { shell.clearBubbles(); try_ = -1; ut = 0; talk(); push(); } }
  const N = i >= 0 ? n_(n) : n, sh = USE[N], f = clamp(ut, 0, 1), done = part() < 0 && i < 0, m = done ? USE[2].a : i;
  V.back = (c) => [bulb, wire, cold][done ? 2 : N](c, o, k, m, done ? 1 : f, done || (i >= 0 && i === sh.a));
  if (!done) kit.label('q', tall() ? o.x : opt(1).x, tall() ? W.ty + 34 * k : W.top + 74 * k, 'pill', sh.q); 
  if (i < 0 && !done) U.o.forEach((e, j) => { const id = 'u' + j, p = kit.held(id) ? d : opt(j); V.tools.push({ x: p.x, y: p.y, art: e[1], held: kit.held(id) }); if (!kit.held(id)) { kit.label('o' + j, p.x, p.y + W.tr + 8, 'name', `<b>${e[0]}</b>`); kit.label('m' + j, p.x, p.y + W.tr + 38, 'name', `<small>${n === 2 ? '어는점' : '녹는점'} ${num(e[2])} ℃</small>`); } });
  kit.note('1기압에서의 녹는점이에요. 어는점은 녹는점과 같아요.');
}
let hold_ = 0; const n_ = (n) => { if (ut < 1) hold_ = n; return hold_; };   // 결과를 보여 주는 동안에는 방금 한 장면을 유지
const HUE = { cu: '#D98A55', w: '#8C979B', pb: '#6F7B8A', fe: '#A3ABAE', sn: '#DCE3E6', hg: '#AEB9BE', wt: '#8FC7DB', et: '#E0574A' };
function bulb(c, o, k, m, f, good) {
  const R = 122 * k, y = o.y - 24 * k, a = m >= 0 ? USE[0].o[m] : null, melt = a && !good ? clamp((f - .45) * 2.2, 0, 1) : 0, lit = a ? (good ? f : f < .5 ? f * .8 : 0) : 0;
  if (lit) { const g = c.createRadialGradient(o.x, y, 10, o.x, y, R * 2.1); g.addColorStop(0, `rgba(255,221,120,${.9 * lit})`); g.addColorStop(1, 'rgba(255,221,120,0)'); c.fillStyle = g; c.fillRect(o.x - R * 2.1, y - R * 2.1, R * 4.2, R * 4.2); }
  c.fillStyle = lit ? `rgba(255,240,190,${.35 + .4 * lit})` : 'rgba(255,255,255,.55)'; c.strokeStyle = '#fff'; c.lineWidth = 7 * k; c.beginPath(); c.moveTo(o.x - 40 * k, y + R * 1.3); c.quadraticCurveTo(o.x - 42 * k, y + R * .98, o.x - R * .68, y + R * .73); c.arc(o.x, y, R, Math.PI * .75, Math.PI * .25); c.quadraticCurveTo(o.x + 42 * k, y + R * .98, o.x + 40 * k, y + R * 1.3); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#8B9791'; c.beginPath(); c.roundRect(o.x - 42 * k, y + R * 1.3, 84 * k, 52 * k, 9 * k); c.fill(); c.strokeStyle = '#6B7872'; c.lineWidth = 4 * k; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(o.x - 42 * k, y + R * 1.3 + (12 + i * 14) * k); c.lineTo(o.x + 42 * k, y + R * 1.3 + (18 + i * 14) * k); c.stroke(); }
  c.strokeStyle = SUB; c.lineWidth = 5 * k; c.lineCap = c.lineJoin = 'round'; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(o.x + s * 14 * k, y + R * 1.3); c.lineTo(o.x + s * 52 * k, y + 6 * k); c.stroke(); });
  if (!a) { c.setLineDash([8, 8]); c.strokeStyle = SUB; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(o.x - 52 * k, y + 6 * k); c.lineTo(o.x + 52 * k, y + 6 * k); c.stroke(); c.setLineDash([]); return; }
  c.strokeStyle = lit > .3 ? '#FFB52E' : HUE[a[1]]; c.lineWidth = 7 * k; const pt = (u) => [o.x + (u - .5) * 104 * k, y + 6 * k - Math.abs(Math.sin(u * Math.PI * 4)) * 26 * k + melt * Math.sin(u * Math.PI) * 26 * k]; const seg = (p, q) => { c.beginPath(); for (let u = p; u <= q + 1e-6; u += .02) c[u === p ? 'moveTo' : 'lineTo'](...pt(u)); c.stroke(); }; if (melt > .4) { const e = (melt - .4) * .5; seg(0, .5 - e); seg(.5 + e, 1); c.fillStyle = HUE[a[1]]; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(o.x + (i - 1) * 22 * k, Math.min(y + R * 1.18, y + 30 * k + melt * R * (.6 + i * .2)), 6 * k, 8 * k, 0, 0, TAU); c.fill(); } } else seg(0, 1);
}
function wire(c, o, k, m, f, good) {
  const y = o.y + 40 * k, a = m >= 0 ? USE[1].o[m] : null; c.fillStyle = '#2F6B55'; c.beginPath(); c.roundRect(o.x - 210 * k, y - 26 * k, 420 * k, 96 * k, 12 * k); c.fill(); c.fillStyle = '#285C49'; c.fillRect(o.x - 210 * k, y + 52 * k, 420 * k, 10 * k);
  c.strokeStyle = '#D98A55'; c.lineWidth = 14 * k; c.lineCap = 'round'; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(o.x + s * 190 * k, y); c.lineTo(o.x + s * 34 * k, y); c.stroke(); });
  if (a) { const g = good ? clamp((f - .35) * 1.8, 0, 1) : 0; c.fillStyle = HUE[a[1]]; c.strokeStyle = 'rgba(32,49,42,.35)'; c.lineWidth = 2; c.beginPath(); if (g > 0) c.ellipse(o.x, y - 4 * k, (20 + 34 * g) * k, (15 + 5 * g) * k, 0, 0, TAU); else c.roundRect(o.x - 14 * k, y - 34 * k, 28 * k, 34 * k, 6 * k); c.fill(); c.stroke(); }
  else { c.setLineDash([7, 7]); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.ellipse(o.x, y, 46 * k, 26 * k, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
  const p = a ? Math.min(1, f * 4) : 0, ix = o.x + (26 + 60 * (1 - p)) * k, iy = y - (38 + 60 * (1 - p)) * k; c.save(); c.translate(ix, iy); c.rotate(-.75); c.fillStyle = '#54655D'; c.beginPath(); c.moveTo(-8 * k, 0); c.lineTo(20 * k, -9 * k); c.lineTo(20 * k, 9 * k); c.fill(); c.fillStyle = '#A9B6B0'; c.fillRect(20 * k, -9 * k, 74 * k, 18 * k); c.fillStyle = '#C2412D'; c.beginPath(); c.roundRect(92 * k, -17 * k, 112 * k, 34 * k, 14 * k); c.fill(); c.restore(); if (a && f > .2) steam(W, c, o.x - 30 * k, y - 46 * k, 2);
}
function cold(c, o, k, m, f, good) {
  c.fillStyle = '#BFD8E6'; c.beginPath(); c.roundRect(o.x - 220 * k, o.y - 176 * k, 440 * k, 320 * k, 22 * k); c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(o.x - 230 * k, o.y + 150 * k); c.lineTo(o.x - 230 * k, o.y + 70 * k); c.quadraticCurveTo(o.x - 110 * k, o.y + 20 * k, o.x + 20 * k, o.y + 82 * k); c.quadraticCurveTo(o.x + 140 * k, o.y + 40 * k, o.x + 230 * k, o.y + 80 * k); c.lineTo(o.x + 230 * k, o.y + 150 * k); c.fill(); for (let i = 0; i < 26; i++) { const p = (W.t * .12 + i * .618) % 1; c.globalAlpha = .9; c.beginPath(); c.arc(o.x + ((i * 75.49 % 100) / 100 - .5) * 430 * k + Math.sin(W.t + i) * 8 * k, o.y - 176 * k + p * 320 * k, 3.4 * k, 0, TAU); c.fill(); } c.globalAlpha = 1; c.restore();
  const a = m >= 0 ? USE[2].o[m] : null, t = o.y - 150 * k, b = o.y + 96 * k, ice = a && !good ? clamp(f * 1.6 - .3, 0, 1) : 0; c.fillStyle = '#fff'; c.strokeStyle = SUB; c.lineWidth = 4 * k; c.beginPath(); c.roundRect(o.x - 20 * k, t, 40 * k, b - t, 20 * k); c.fill(); c.stroke(); c.beginPath(); c.arc(o.x, b, 36 * k, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(o.x - 17 * k, b - 50 * k, 34 * k, 40 * k);
  c.fillStyle = INK; c.font = W.font(16 * k); c.textAlign = 'left'; c.textBaseline = 'middle'; const Y = (T) => b - 52 * k - (T + 80) / 100 * (b - t - 80 * k); for (let T = -80; T <= 20; T += 20) { c.fillRect(o.x + 20 * k, Y(T) - 1, 12 * k, 2.5); c.fillText(num(T), o.x + 38 * k, Y(T)); }
  if (!a) return; const top = Y(good ? 20 - 80 * f : 20 - Math.min(f, .3) * 60), col = HUE[a[1]]; c.fillStyle = col; c.beginPath(); c.arc(o.x, b, 27 * k, 0, TAU); c.fill(); c.fillRect(o.x - 9 * k, top, 18 * k, b - top); if (ice) { c.globalAlpha = ice; c.fillStyle = 'rgba(235,246,252,.85)'; c.beginPath(); c.arc(o.x, b, 27 * k, 0, TAU); c.fill(); c.fillRect(o.x - 9 * k, top, 18 * k, b - top); c.strokeStyle = '#6FA3BD'; c.lineWidth = 2.5 * k; for (let i = 0; i < 7; i++) { const y = top + (b - top) * i / 6; c.beginPath(); c.moveTo(o.x - 8 * k, y); c.lineTo(o.x + 8 * k, y + 10 * k); c.stroke(); } c.globalAlpha = 1; }
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, toF, busy: () => !!run && S.t < END || S.on >= 0 && S.bt[S.on] < BE || try_ >= 0, pos: { leverAt, LEV, knob, flC, onPlate, askHome, ringAt, tk, pn, obj, opt, line: (T) => ({ x: knob().x, y: W.graphXY(S.g === 'g1' ? gr1() : gr2()).Y(T) }), T: (T) => ({ x: pn().a + (pn().b - pn().a) * toF(T), y: tk().y }) } };   // 자동 점검용
