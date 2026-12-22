// 용해도 차를 이용한 분리 — ① 소금과 모래 거르기 ② 재결정 ③ 그래프로 결정의 양 읽기 ④ 생활 속 분리 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';
import { card, slot, glass, plate, boil, steam, dish, pile, funnel } from '../../lib/stage-draw.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv);
const beak = (col, extra = '') => svg(72, 72, `<path d="M14 10h44v46q0 8-8 8H22q-8 0-8-8z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M16 26h40v30q0 6-6 6H22q-6 0-6-6z" fill="${col}"/>${extra}`);
Object.assign(ART, {
  lr: svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  ud: svg(60, 60, '<path d="M30 12v36M18 22l12-12 12 12M18 38l12 12 12-12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  wat: beak('#9CD0E6'), mixw: beak('#BFE0EE', '<path d="M16 50q20-9 40 0v6q0 6-6 6H22q-6 0-6-6z" fill="#C9A36A"/>'), clr: beak('#CFE8F2'), cry: beak('#B9D9EC', '<path d="M16 46q20-10 40 0v10q0 6-6 6H22q-6 0-6-6z" fill="#fff" stroke="#B9C6C1" stroke-width="1.5"/>'),
});
/* 용해도(g/물 100 g), 0~60 ℃ 10 ℃ 간격 */
const K = [13.3, 20.9, 31.6, 45.8, 63.9, 85.5, 110], CU = [14.3, 17.4, 20.7, 25, 28.5, 33.3, 40], NA = [35.7, 35.8, 36, 36.3, 36.6, 37, 37.3], sol = (A, T) => { const i = clamp(Math.floor(T / 10), 0, 5); return A[i] + (A[i + 1] - A[i]) * (T / 10 - i); }, curve = (A, hi = 200) => { const a = []; for (let T = 0; T <= 60 && sol(A, T) <= hi; T++) a.push([T, sol(A, T)]); return a; };
const MK = 30, MC = 1, CK = '#C2412D', CC = '#1C6AA3', CN = '#B4671F';   // ② 질산 칼륨 30 g + 황산 구리(Ⅱ) 1 g / 물 100 g
const LEFT = ['황산 구리(Ⅱ)', '둘 다 섞인 것', '질산 칼륨'], LEFTA = 2, HOW = ['0 ℃까지 식혀요', '물을 증발시켜요', '더 빠르게 저어요'], HOWA = 1;
const STEP = ['물에 녹이기', '거르기', '물 증발시키기'], SSH = [1, 2, 0], USE = [['원유에서 휘발유 얻기', 1], ['천일염을 깨끗한 소금으로', 0], ['탁한 술로 맑은 소주 만들기', 1], ['약의 재료를 재결정하기', 0], ['소금과 모래 나누기', 0], ['바닷물에서 마실 물 얻기', 1]];

const fresh = () => ({ g: 'g1', a: 0, hot: false, T: 10, cold: false, filt: false, left: -1, v: 100, read: false, how: -1, st: [0, 0, 0], us: Array(6).fill(0) });
let S = fresh(), spoken = '', an = 1, fa = 1, Tn = 10;   // an: ① 진행 중인 움직임 0~1, fa: ② 거르는 움직임
const wrong = () => sound.softLow(), crys = (T) => Math.max(0, MK - sol(K, T)), ph4 = () => (S.st.every(Boolean) ? 1 : 0);

/* ───────── 자리 ───────── */
const tall = () => W.tall, LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const gbox = () => (tall() ? { x: 34, y: W.ty + 210 * W.k, w: W.W - 68, h: W.H - W.ty - 210 * W.k - 60 } : { x: W.W * .52, y: W.top + 14, w: W.W * .48 - 34, h: W.H - W.top - 82 }), gbig = () => (tall() ? { x: 34, y: W.top + 16, w: W.W - 68, h: W.ty - W.top - 40 } : { x: 34, y: W.top + 14, w: W.W * .6, h: W.H - W.top - 82 });
const gr = () => ({ ...(S.g === 'g2' ? gbox() : gbig()), tMax: 60, lo: 0, hi: S.g === 'g2' ? 60 : 120, xStep: 10, yStep: S.g === 'g2' ? 10 : 20, xName: '온도(℃)', yName: '용해도(g/물 100 g)' });
const st1 = (i) => ({ x: W.W * (tall() ? [.18, .5, .81] : [.16, .45, .74])[i], y: W.ty + 20 * W.k }), T1 = () => { const k = W.k; return S.a === 0 ? { x: st1(0).x, y: st1(0).y - 90 * k } : S.a === 1 ? { x: st1(1).x, y: st1(1).y - 290 * k } : { x: st1(2).x, y: st1(2).y - 100 * k }; }, watH = () => (tall() ? { x: W.W * .5, y: W.ty + (W.H - W.ty) * .4 } : { x: W.W * .3, y: W.H - 118 * W.k }), H1 = () => { const k = W.k; return S.a === 0 ? watH() : S.a === 1 ? { x: st1(0).x, y: st1(0).y - 80 * k } : { x: st1(1).x, y: st1(1).y - 56 * k }; };
const rig = () => ({ x: W.W * (tall() ? .27 : .145), y: W.ty - 8 * W.k }), fun = () => ({ x: W.W * (tall() ? .72 : .37), y: W.ty + 22 * W.k }), funT = () => ({ x: fun().x, y: fun().y - 270 * W.k }), sl = () => ({ x0: W.W * (tall() ? .16 : .06), x1: W.W * (tall() ? .84 : .44), y: tall() ? W.ty + 122 * W.k : W.H - 88 * W.k }), slX = (T) => sl().x0 + (sl().x1 - sl().x0) * T / 60, kn = () => ({ x: slX(S.T), y: sl().y }), bkH = () => ({ x: rig().x, y: rig().y - 80 * W.k });
const c2 = (i) => { const k = W.k, w = tall() ? 210 : Math.min(190, W.W * .14), h = 54; return { x: tall() ? W.W / 2 + (i - 1) * (w + 16) : W.W * .245 + (i - 1) * (w + 12), y: tall() ? W.ty + 122 * k : W.H - 92 * k, w, h }; }, resT = () => ({ x: fun().x, y: fun().y - 240 * W.k });
const hd = () => { const q = W.graphXY(gr()); return { x: q.X(20), y: q.Y(S.v) }; }, cH = (i) => { const w = 320, h = 56; return tall() ? { x: W.W / 2, y: W.ty + 170 * W.k + i * 74, w, h } : { x: W.W * .82, y: W.top + 220 * W.k + i * 76, w: Math.min(w, W.W * .3), h }; }, qS = () => ({ ...cH(0), y: cH(0).y - 84 });
const sS = (i) => { const w = tall() ? 214 : 270; return { x: W.W / 2 + (i - 1) * (w + (tall() ? 26 : 60)), y: W.ty - 70 * W.k, w, h: 58 }; }, sH = (j) => ({ ...sS(j), y: tall() ? W.ty + 130 * W.k : W.H - 110 * W.k });
const bin = (i) => { const k = W.k, m = tall() ? 18 : W.W * .06, w = (W.W - m * 2 - 26) / 2; return { x: m + i * (w + 26), y: W.top + 18 * k, w, h: W.ty - W.top - 6 * k }; }, binC = (i) => { const b = bin(i); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }, uH = (i) => { const w = tall() ? 330 : 300, n = tall() ? 2 : 3; return { x: W.W / 2 + ((i % n) - (n - 1) / 2) * (w + 24), y: (tall() ? W.ty + 100 * W.k : W.H - 164 * W.k) + Math.floor(i / n) * 74, w, h: 56 }; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const kH = (dx, t) => H(kn, () => ({ x: clamp(kn().x + dx * W.W, sl().x0, sl().x1), y: kn().y }), t);
const MISSIONS = [
  { id: 'water', tab: 'g1', label: '물붓기', text: '소금과 모래가 섞였어요. 물을 부으면 어떻게 될까요?', ok: () => S.a >= 1 && an >= 1 || S.a > 1, hint: () => H(watH, () => ({ x: st1(0).x, y: st1(0).y - 90 * W.k }), '물을 혼합물이 든 비커로 끌어요') },
  { id: 'filter', tab: 'g1', label: '거르기', text: '비커를 거름 장치로 끌어 걸러 보세요. 거름종이에는 무엇이 남나요?', ok: () => S.a >= 2 && an >= 1 || S.a > 2, hint: () => H(H1, T1, '비커를 깔때기 위로 끌어요') },
  { id: 'dry', tab: 'g1', label: '증발시키기', text: '거른 액체는 맑아요. 소금은 어디로 갔을까요? 증발 접시에 부어 가열해 보세요', ok: () => S.a >= 3 && an >= 1, hint: () => H(H1, T1, '거른 액체를 전열기 위의 접시로 끌어요') },
  { id: 'hot', tab: 'g2', label: '모두녹이기', text: '질산 칼륨에 황산 구리(Ⅱ)가 조금 섞였어요. 온도를 높여 모두 녹여 보세요', ok: () => S.hot, hint: () => kH(.12, '손잡이를 오른쪽으로 끌며 바닥에 남은 고체를 살펴봐요') },
  { id: 'cold', tab: 'g2', label: '식히기', text: '이제 0 ℃까지 식혀 보세요. 무엇이 생기나요?', ok: () => S.cold, hint: () => kH(-.16, '손잡이를 왼쪽 끝까지 끌며 비커 바닥을 살펴봐요') },
  { id: 'filt', tab: 'g2', label: '결정거르기', text: '비커를 거름 장치로 끌어 결정을 걸러 내세요', ok: () => S.filt && fa >= 1, hint: () => H(bkH, funT, '비커를 깔때기 위로 끌어요') },
  { id: 'left', tab: 'g2', label: '결정의정체', text: '거름종이에 남은 하얀 결정은 무엇일까요? 카드를 놓아 보세요', ok: () => S.left === LEFTA, hint: () => look(() => { const q = W.graphXY(gr()); return { x: q.X(30), y: q.Y(48) }; }, '점선은 넣은 양이에요. 0 ℃에서 용해도 곡선이 점선보다 아래로 내려간 물질을 찾아요') },
  { id: 'read', tab: 'g3', label: '결정의양', text: '60 ℃에서 질산 칼륨 100 g을 녹인 물을 20 ℃로 식혔어요. 점을 끌어, 결정이 몇 g 생길지 재 보세요', ok: () => S.read, hint: () => H(hd, () => ({ x: hd().x, y: hd().y + 80 * W.k }), '점을 아래로 끌어 20 ℃에서 녹아 있을 수 있는 양까지 내려요') },
  { id: 'how', tab: 'g3', label: '소금얻기', text: '소금물은 식혀도 소금이 거의 나오지 않아요. 소금을 얻으려면 어떻게 할까요?', ok: () => S.how === HOWA, hint: () => look(() => { const q = W.graphXY(gr()); return { x: q.X(30), y: q.Y(sol(NA, 30)) }; }, '염화 나트륨의 곡선은 거의 평평해요. 온도 말고 무엇을 바꿀 수 있을까요?') },
  { id: 'step', tab: 'g4', label: '소금정제', text: '천일염에는 흙이 조금 섞여 있어요. 깨끗한 소금을 얻는 순서대로 카드를 놓아 보세요', ok: () => S.st.every(Boolean), hint: () => look(() => sS(0), '소금과 모래를 나누던 순서를 떠올려, 첫 칸부터 놓아요') },
  { id: 'use', tab: 'g4', label: '예나누기', text: '어떤 물질의 특성을 이용한 분리일까요? 카드를 알맞은 상자에 넣어 보세요', ok: () => S.us.every(Boolean), hint: () => look(() => uH(Math.max(0, S.us.indexOf(0))), '끓여서 나온 기체를 모으나요, 아니면 물에 녹이거나 결정을 만드나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 소금과 모래', name: '소금과 모래' }, { id: 'g2', tab: '2 재결정', name: '재결정' }, { id: 'g3', tab: '3 결정의 양', name: '결정의 양' }, { id: 'g4', tab: '4 생활 속으로', name: '생활 속으로' }];
const shell = new StageShell({
  unit: '22-2-1-2-02', title: '용해도 차를 이용한 분리', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ crystal: S.read ? '68 g' : '', uses: S.us.filter(Boolean).length + '/6' }),
  snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, saltSand: ['섞여 있음', '물 부음', '거름', '증발시킴'][S.a], temperature: Math.round(S.T), crystals: +(S.hot ? crys(S.T) : 0).toFixed(1), filtered: S.filt, residue: S.left < 0 ? '' : LEFT[S.left], readMass: Math.round(100 - S.v), saltMethod: S.how < 0 ? '' : HOW[S.how], steps: S.st.filter(Boolean).length, uses: S.us.filter(Boolean).length });
  shell.check();
}
const KEYS = { g1: ['a'], g2: ['hot', 'T', 'cold', 'filt', 'left'], g3: ['v', 'read', 'how'], g4: ['st', 'us'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  const dk = { g1: .58, g2: .46, g3: .56, g4: .56 }[S.g], dw = { g1: .72, g2: .69, g3: .74, g4: .66 }[S.g]; if (W.deskTall !== dk || W.deskWide !== dw) { W.deskTall = dk; W.deskWide = dw; W.size(); }
  if (S.left !== LEFTA) S.left = -1; if (S.how !== HOWA) S.how = -1; spoken = ''; an = fa = 1; Tn = S.T; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.a === 3 && an >= 1) return say('g1', '소금은 물에 녹고 모래는 녹지 않아요. 이 <b>용해도 차</b>로 두 물질을 나누었어요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.left === LEFTA) return say('g2', '녹였다가 식혀 순수한 결정을 얻는 방법이 <b>재결정</b>이에요. 적은 양의 황산 구리(Ⅱ)는 계속 녹아 있어요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.how === HOWA) return say('g3', '온도에 따라 용해도가 <b>크게 달라지는</b> 물질은 식혀서, 거의 그대로인 물질은 물을 증발시켜 얻어요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.us.every(Boolean)) return say('g4', '섞인 물질의 어떤 <b>특성이 다른지</b> 알면, 알맞은 분리 방법을 고를 수 있어요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, y, t, ms); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), any = (N, f) => { for (let i = 0; i < N; i++) { const r = f(i); if (r) return r; } return null; };
  if (S.g === 'g1') return an < 1 || S.a > 2 ? null : it('go', H1(), S.a ? 90 * W.k : 0);
  if (S.g === 'g2') { if (!S.cold) return it('kn', kn(), 54); if (!S.filt) return it('bk', bkH(), 90 * W.k); return fa < 1 || S.left === LEFTA ? null : any(3, (i) => box('l' + i, c2(i))); }
  if (S.g === 'g3') return !S.read ? it('hd', hd(), 54) : S.how === HOWA ? null : any(3, (i) => box('h' + i, cH(i)));
  return !ph4() ? any(3, (j) => (S.st[SSH[j]] ? null : box('s' + SSH[j], sH(j)))) : any(6, (i) => (S.us[i] ? null : box('u' + i, uH(i))));
}
function setT(v) { S.T = clamp(v, 0, 60); if (!S.hot && crys(S.T) <= 0) { S.hot = true; sound.chime(); push(); } }
function move(d) { if (d.n === 'kn') { const s = sl(); setT((d.x - s.x0) / (s.x1 - s.x0) * 60); } if (d.n === 'hd') { const q = W.graphXY(gr()); S.v = clamp((q.Y(0) - d.y) / (q.Y(0) - q.Y(100)) * 100, 0, 100); } }
function drop(d, cancel) {
  const n = d.n, i = +n[1], k = W.k; if (cancel) return; shell.clearBubbles();
  if (n === 'go' && LEN(d, T1()) < 190 * k) next1(); if (n === 'kn') endT(); if (n === 'bk' && LEN(d, funT()) < 190 * k) filt(); if (n === 'hd') setV();
  if (n[0] === 'l' && Math.abs(d.x - resT().x) < 190 * k && Math.abs(d.y - resT().y) < 190 * k) left(i);
  if (/^h\d/.test(n)) { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) how(i); }
  if (n[0] === 's') for (let j = 0; j < 3; j++) { const q = sS(j); if (Math.abs(d.x - q.x) < q.w * .55 && Math.abs(d.y - q.y) < 70) { step(i, j); break; } }
  if (n[0] === 'u') [0, 1].forEach((b) => { const q = bin(b); if (d.x > q.x && d.x < q.x + q.w && d.y < q.y + q.h + 20 * k) use(i, b); });
  talk(); push();
}
function next1() { if (an < 1 || S.a > 2) return; S.a++; an = 0; sound.soft(); }
function endT() { if (!S.hot) return hi(rig().x + 60, rig().y - 250 * W.k, '아직 녹지 않은 것이 남아 있어요'); if (!S.cold) { if (S.T < 3) { S.T = 0; S.cold = true; sound.chime(); } else if (S.T < 25) hi(rig().x + 60, rig().y - 262 * W.k, '결정이 생겨요. 0 ℃까지 더 식혀 봐요'); } }
function filt() { S.filt = true; fa = 0; sound.soft(); }
function left(i) { S.left = i; if (i === LEFTA) sound.chime(); else { wrong(); hi(fun().x, fun().y - 120 * W.k, '황산 구리(Ⅱ)는 0 ℃에서도 1 g이 모두 녹아요'); S.left = -1; } }
function setV() { const e = sol(K, 20); if (Math.abs(S.v - e) < 5) { S.v = e; S.read = true; sound.chime(); } else { wrong(); const p = hd(); hi(p.x + 120, p.y - 60, S.v > e ? '아직 곡선보다 위예요. 더 내려요' : '곡선보다 아래예요. 조금 올려요'); } }
function how(i) { S.how = i; if (i === HOWA) sound.chime(); else { wrong(); const q = cH(2); hi(q.x, q.y + 76, i === 0 ? '0 ℃에서도 용해도가 거의 그대로예요' : '저으면 더 빨리 녹을 뿐이에요'); S.how = -1; } }
function step(i, j) { if (i === j) { S.st[i] = 1; sound.chime(); } else { wrong(); hi(sS(j).x, sS(j).y + 44, j === 0 ? '흙과 소금이 섞인 채로는 할 수 없어요' : '이 일을 하기 전에 해야 할 일이 있어요'); } }
function use(i, b) { if (b === USE[i][1]) { S.us[i] = 1; sound.ding(); } else { wrong(); hi(binC(b).x, bin(b).y + bin(b).h - 34 * W.k, b ? '끓여서 나온 기체를 모으는 방법일까요?' : '물에 녹는 정도가 달라서 나뉜 것일까요?'); } }
function key() {
  if (S.g === 'g1') next1();
  else if (S.g === 'g2') { if (!S.hot) setT(40); else if (!S.cold) { S.T = 0; endT(); } else if (!S.filt) filt(); else if (fa >= 1 && S.left !== LEFTA) { key.l = ((key.l ?? -1) + 1) % 3; left(key.l); } }
  else if (S.g === 'g3') { if (!S.read) { key.v = !key.v; S.v = key.v ? 60 : 32; setV(); } else if (S.how !== HOWA) { key.h = ((key.h ?? -1) + 1) % 3; how(key.h); } }
  else if (!ph4()) { const i = S.st.indexOf(0); key.s = !key.s; step(i, key.s && i < 2 ? i + 1 : i); } else { const i = S.us.indexOf(0); if (i >= 0) { key.u = !key.u; use(i, key.u ? 1 - USE[i][1] : USE[i][1]); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; ({ g1, g2, g3, g4 })[S.g](V, dt, d, k); kit.end(); W.V = V; };
const specks = (z, x, y, w, h, n, k) => { z.fillStyle = '#fff'; for (let i = 0; i < n; i++) { z.beginPath(); z.arc(x + ((i * .618 % 1) - .5) * w * .86, y - (.1 + (i * .37 % 1) * .8) * h, 2.6 * k, 0, TAU); z.fill(); } };
const edge = (c, x, y, w, h, k) => { if (shell.locked) return; c.strokeStyle = TOOL; c.lineWidth = 6 * k; c.beginPath(); c.roundRect(x - w / 2 - 9 * k, y - h - 9 * k, w + 18 * k, h + 18 * k, 20 * k); c.stroke(); };
function g1(V, dt, d, k) {
  if (an < 1) { an = Math.min(1, an + dt * (S.a === 3 ? .28 : .5)); if (an >= 1) { sound.chime(); talk(); push(); } }
  const p = [0, 1, 2].map(st1), h = kit.held('go'), a = S.a, sand = '#C9A36A', sd = '#8F6E3E', bw = 160 * k, bh = 150 * k, wet = a === 1 ? an : a > 1 ? 1 : 0, mv = a === 1 && h, moved = a > 2 || h && a === 2, lq = a === 2 ? an : a > 2 ? 0 : 0;
  const B0 = (c, x, y) => glass(W, c, x, y, bw, bh, { lv: wet * 92 * k, col: '#BFE0EE', in: (z) => { pile(W, z, x, y - 3 * k, bw, (34 - 10 * wet) * k, sand, wet > .9 ? sd : '#fff'); if (a <= 1) { if (wet < .95) specks(z, x, y, bw, 40 * k + 40 * k * wet, Math.round(60 * (1 - wet)), k); } } });
  V.back = (c) => {
    W.shadow(p[0].x, p[0].y + 4 * k, bw * .56); W.shadow(p[1].x, p[1].y + 4 * k, 120 * k); if (a < 2 && !mv) { B0(c, p[0].x, p[0].y); if (a === 1 && an >= 1) edge(c, p[0].x, p[0].y, bw, bh, k); } else if (a >= 2) glass(W, c, p[0].x, p[0].y, bw, bh, {});
    funnel(W, c, p[1].x, p[1].y, 290 * k, { lv: moved ? 0 : lq, col: '#CFE8F2', pour: a === 2 && an < 1, res: a >= 2 ? (z, x, y, w) => { pile(W, z, x, y, w * 1.2, 34 * k * Math.min(1, a > 2 ? 1 : an * 2), sand, sd); } : null }); if (a === 2 && an >= 1 && !h) edge(c, p[1].x, p[1].y, 146 * k, 122 * k, k);
    if (a === 2 && an < .7) { c.save(); c.translate(p[1].x - 118 * k, p[1].y - 360 * k); c.rotate(.9); glass(W, c, 0, 40 * k, bw * .8, bh * .8, { lv: 50 * k * (1 - an), col: '#BFE0EE' }); c.restore(); }
    const D = p[2], on = a === 3 && an < 1; plate(W, c, D.x, D.y - 42 * k, 230 * k, on); dish(W, c, D.x, D.y - 44 * k, 176 * k, { lv: a === 3 ? 1 - an : 0, col: '#BFE0EE', in: (z, t) => { if (a === 3) { z.fillStyle = '#fff'; z.strokeStyle = '#C9D3CE'; z.lineWidth = 1; for (let i = 0; i < Math.round(an * 46); i++) { const X = D.x + ((i * .618 % 1) - .5) * 124 * k, Y = t + (4 + (i * .37 % 1) * 10 - 8) * k; z.beginPath(); z.rect(X, Y, 7 * k, 7 * k); z.fill(); z.stroke(); } } } }); if (on) steam(W, c, D.x, D.y - 100 * k, 4);
  };
  kit.label('n0', p[0].x, p[0].y + 14 * k, 'name', a === 0 ? '소금 + 모래' : a === 1 ? (an < 1 ? '소금이 녹고 있어요' : '소금은 녹고 모래는 가라앉아요') : '빈 비커'); kit.label('n1', p[1].x, p[1].y + 14 * k, 'name', '거름 장치'); if (a >= 2 && an > .5 || a > 2) kit.label('r', p[1].x - (tall() ? 0 : 150 * k), p[1].y - (tall() ? 340 : 296) * k, 'pill', '모래'); kit.label('n2', p[2].x, p[2].y + 30 * k, 'name', '증발 접시'); if (a === 3) kit.label('s', p[2].x, p[2].y - 170 * k - 30, 'pill', an < 1 ? '물이 날아가요' : '소금');
  if (a === 0) { const q = h ? d : watH(); V.tools.push({ ...q, art: 'wat', held: h }); if (!h) kit.label('w', q.x, q.y + W.tr + 8, 'name', '물'); } if (h && a) V.tools.push({ ...d, art: a === 1 ? 'mixw' : 'clr', held: true }); if (h) V.rings.push({ ...T1(), r: 46 * k, hot: LEN(d, T1()) < 190 * k });
}
function g2(V, dt, d, k) {
  Tn += (S.T - Tn) * Math.min(1, dt * 7); if (fa < 1) { fa = Math.min(1, fa + dt * .5); if (fa >= 1) { sound.chime(); push(); } }
  const r = rig(), f = fun(), g = { ...gr(), series: [{ p: curve(K, 59), col: CK, name: '질산 칼륨' }, { p: curve(CU), col: CC, name: '황산 구리(Ⅱ)' }] }, Q = W.graphXY(g), x = crys(S.filt ? 0 : Tn), h = kit.held('bk'), li = d && d.n[0] === 'l' ? +d.n[1] : -1, ok = S.left === LEFTA, bw = 150 * k, bh = 150 * k, warm = Tn / 60, blue = 'rgba(120,178,226,.75)', L = tall() ? r.x : r.x;
  V.back = (c) => {
    W.shadow(r.x, r.y + 26 * k, 130 * k); glass(W, c, r.x, r.y + 24 * k, 236 * k, 132 * k, { lv: 92 * k, col: `rgba(${165 + 60 * warm},${212 - 22 * warm},${230 - 52 * warm},.75)`, in: (z) => { if (Tn < 14) for (let i = 0; i < 6; i++) { z.fillStyle = `rgba(255,255,255,${.9 * (1 - Tn / 14)})`; z.beginPath(); z.roundRect(r.x + [-108, -92, 82, 96, -104, 88][i] * k, r.y - [64, 36, 62, 30, 8, 2][i] * k, 22 * k, 22 * k, 5 * k); z.fill(); } } });
    if (!S.filt && !h) { glass(W, c, r.x, r.y, bw, bh, { lv: 96 * k, col: blue, in: (z) => { pile(W, z, r.x, r.y - 3 * k, bw, x > .05 ? 6 * k + x * 1.7 * k : 0, '#fff', '#AFC4CE'); if (!S.hot && x > .05) { z.fillStyle = '#2F7FC4'; for (let i = 0; i < 4; i++) z.fillRect(r.x + (i - 1.6) * 30 * k, r.y - (14 + i % 2 * 8) * k, 5 * k, 5 * k); } } }); if (S.cold) edge(c, r.x, r.y, bw, bh, k); }
    funnel(W, c, f.x, f.y, 280 * k, { lv: S.filt ? fa : 0, col: blue, pour: S.filt && fa < 1, res: S.filt ? (z, X, Y, w) => pile(W, z, X, Y, w * 1.3, 44 * k * Math.min(1, fa * 2), '#fff', '#AFC4CE') : null }); W.shadow(f.x, f.y + 4 * k, 100 * k);
    W.graph(g); c.setLineDash([7, 6]); c.lineWidth = 2.5; [[MK, CK], [MC, CC]].forEach((e) => { c.strokeStyle = e[1]; c.beginPath(); c.moveTo(Q.X(0), Q.Y(e[0])); c.lineTo(Q.X(60), Q.Y(e[0])); c.stroke(); }); c.setLineDash([]); const T = S.filt ? 0 : Tn, y1 = Math.min(MK, sol(K, T)); if (x > .05) { c.strokeStyle = 'rgba(194,65,45,.4)'; c.lineWidth = 12; c.beginPath(); c.moveTo(Q.X(T), Q.Y(MK)); c.lineTo(Q.X(T), Q.Y(y1)); c.stroke(); } [[y1, CK], [MC, CC]].forEach((e) => { c.fillStyle = e[1]; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(Q.X(T), Q.Y(e[0]), 9, 0, TAU); c.fill(); c.stroke(); });
    if (!S.cold) { const s = sl(), gg = c.createLinearGradient(s.x0, 0, s.x1, 0); gg.addColorStop(0, '#7FB7D6'); gg.addColorStop(1, '#E2672E'); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 20 * k; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); c.strokeStyle = gg; c.lineWidth = 11 * k; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y + .1); c.stroke(); c.fillStyle = INK; c.font = W.font(16); c.textAlign = 'center'; c.textBaseline = 'middle'; [0, 20, 40, 60].forEach((t) => c.fillText(t, slX(t), s.y + 46 * Math.max(.85, k))); }
    if (S.filt && fa >= 1 && !ok) LEFT.forEach((t, i) => { if (i !== li) card(W, c, c2(i), t); });
  };
  kit.label('T', L, r.y - 226 * k, 'pill', `${Math.round(Tn)} ℃`); kit.label('m', r.x, r.y + 38 * k, 'name', S.filt ? (Tn < 14 ? '얼음물' : '물') : '물 100 g'); if (x > .5 && !S.filt) kit.label('c', r.x, r.y - 184 * k, 'name', `<small>녹지 않은 고체</small> ${x.toFixed(0)} g`); kit.label('k', Q.X(12), Q.Y(MK) - 38, 'name', '<small>넣은 양</small> 30 g'); kit.label('u', Q.X(48), Q.Y(MC) - 40, 'name', '<small>넣은 양</small> 1 g');
  if (ok) kit.label('r', f.x, f.y - 340 * k, 'pill', '질산 칼륨'); if (S.filt && fa >= 1) kit.label('b', f.x, f.y + 14 * k, 'name', ok ? '<small>황산 구리(Ⅱ)는 물에 녹아 거름종이를 지나갔어요</small>' : '거른 액체 <small>파란색이에요</small>'); else kit.label('b', f.x, f.y + 14 * k, 'name', '거름 장치');
  if (!S.cold) V.tools.push({ ...kn(), r: 30, art: 'lr', held: kit.held('kn') }); if (h) { V.tools.push({ ...d, art: 'cry', held: true }); V.rings.push({ ...funT(), r: 46 * k, hot: LEN(d, funT()) < 190 * k }); } if (li >= 0) { V.front = (c) => card(W, c, { ...c2(0), x: d.x, y: d.y }, LEFT[li]); V.rings.push({ ...resT(), r: 46 * k, hot: LEN(d, resT()) < 190 * k }); }
}
function g3(V, dt, d, k) {
  const p1 = S.read, g = { ...gr(), series: p1 ? [{ p: curve(K), col: CK, name: '질산 칼륨' }, { p: curve(NA), col: CN, name: '염화 나트륨' }] : [{ p: curve(K), col: CK, name: '질산 칼륨' }] }, Q = W.graphXY(g), n = 100 - S.v, hh = d && d.n[0] === 'h' && d.n !== 'hd' ? +d.n[1] : -1, ok = S.how === HOWA, bx = tall() ? W.W / 2 : W.W * .82, by = tall() ? W.ty + 300 * k : W.ty + 10 * k;
  V.back = (c) => {
    W.graph(g); c.setLineDash([7, 6]); c.lineWidth = 2.5; c.strokeStyle = SUB; c.beginPath(); c.moveTo(Q.X(60), Q.Y(100)); c.lineTo(Q.X(20), Q.Y(100)); c.lineTo(Q.X(20), Q.Y(0)); c.stroke(); c.setLineDash([]); c.fillStyle = CK; c.beginPath(); c.arc(Q.X(60) - 2, Q.Y(100), 9, 0, TAU); c.fill(); if (n > .5) { c.strokeStyle = p1 ? MAIN : 'rgba(31,111,92,.5)'; c.lineWidth = 12; c.beginPath(); c.moveTo(Q.X(20), Q.Y(100)); c.lineTo(Q.X(20), Q.Y(S.v)); c.stroke(); }
    if (!p1) { W.shadow(bx, by + 4 * k, 120 * k); glass(W, c, bx, by, 200 * k, 200 * k, { lv: 140 * k, col: '#C9E4EF', in: (z) => pile(W, z, bx, by - 3 * k, 200 * k, n > .5 ? 8 * k + n * .9 * k : 0, '#fff', '#AFC4CE') }); }
    else if (ok) card(W, c, qS(), HOW[HOWA], true); else { slot(c, qS(), hh >= 0); HOW.forEach((t, i) => { if (i !== hh) card(W, c, cH(i), t); }); }
  };
  kit.label('a', Q.X(46), Q.Y(100) - 40, 'name', '<small>60 ℃에서 녹인 양</small> 100 g'); if (n > .5) kit.label('n', Q.X(20) - 74, Q.Y((100 + S.v) / 2) - 18, 'pill', `${Math.round(n)} g`); if (!p1) { kit.label('b', bx, by + 14 * k, 'name', '20 ℃ 물 100 g'); kit.label('c', bx, by - 250 * k, 'name', `<small>생기는 결정</small> ${Math.round(n)} g`); V.tools.push({ ...hd(), r: 28, art: 'ud', held: kit.held('hd') }); } else kit.label('q', qS().x, qS().y - 74, 'name', '소금물에서 소금을 얻으려면'); if (hh >= 0) V.front = (c) => card(W, c, { ...cH(0), x: d.x, y: d.y }, HOW[hh]);
}
function g4(V, dt, d, k) {
  if (!ph4()) {
    const h = d && d.n[0] === 's' ? +d.n[1] : -1; V.back = (c) => {
      [0, 1, 2].forEach((i) => { const q = sS(i), y = q.y - 60 * k, on = S.st[i]; c.globalAlpha = on ? 1 : .28; if (i === 0) glass(W, c, q.x, y, 120 * k, 116 * k, { lv: 76 * k, col: '#BFE0EE', in: (z) => pile(W, z, q.x, y - 3 * k, 120 * k, 14 * k, '#8F6E3E', '#6B5230') }); if (i === 1) funnel(W, c, q.x, y, 180 * k, { lv: 1, col: '#CFE8F2', res: (z, X, Y, w) => pile(W, z, X, Y, w * 1.2, 20 * k, '#8F6E3E', '#6B5230') }); if (i === 2) { dish(W, c, q.x, y - 6 * k, 140 * k, { lv: 0, in: (z, t) => { z.fillStyle = '#fff'; z.strokeStyle = '#C9D3CE'; z.lineWidth = 1; for (let j = 0; j < 34; j++) { z.beginPath(); z.rect(q.x + ((j * .618 % 1) - .5) * 100 * k, t - 2 * k + (j * .37 % 1) * 9 * k, 7 * k, 7 * k); z.fill(); z.stroke(); } } }); steam(W, c, q.x, y - 50 * k); } c.globalAlpha = 1; if (S.st[i]) card(W, c, q, STEP[i], true); else slot(c, q, h >= 0 && Math.abs(d.x - q.x) < q.w * .55 && Math.abs(d.y - q.y) < 70); if (i < 2) { const X = (q.x + sS(i + 1).x) / 2; c.fillStyle = SUB; c.beginPath(); c.moveTo(X - 7, q.y - 9); c.lineTo(X + 8, q.y); c.lineTo(X - 7, q.y + 9); c.fill(); } });
      SSH.forEach((i, j) => { if (!S.st[i] && h !== i) card(W, c, sH(j), STEP[i]); });
    };
    [0, 1, 2].forEach((i) => kit.label('o' + i, sS(i).x, sS(i).y - (tall() ? 300 : 278) * k, 'name', `<b>${['첫째', '둘째', '셋째'][i]}</b>`)); if (h >= 0) V.front = (c) => card(W, c, { ...sH(0), x: d.x, y: d.y }, STEP[h]); return kit.note('흐린 그림은 아직 정하지 않은 단계예요. 카드를 놓으면 또렷해져요.');
  }
  const h = d && d.n[0] === 'u' ? +d.n[1] : -1; V.back = (c) => { [0, 1].forEach((i) => { const b = bin(i), hot = h >= 0 && d.x > b.x && d.x < b.x + b.w && d.y < b.y + b.h + 20 * k; c.fillStyle = hot ? '#fff' : 'rgba(255,255,255,.62)'; c.strokeStyle = [MAIN, CC][i]; c.lineWidth = hot ? 7 : 4; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 24 * k); c.fill(); c.stroke(); let j = 0; USE.forEach((u, m) => { if (u[1] !== i) return; const y = b.y + 100 * k + (j++ + .5) * (b.h - 116 * k) / 3; if (S.us[m]) card(W, c, { x: b.x + b.w / 2, y, w: Math.min(320, b.w - 24), h: 54 }, u[0], true); }); }); USE.forEach((u, i) => { if (!S.us[i] && h !== i) card(W, c, uH(i), u[0]); }); };
  [0, 1].forEach((i) => kit.label('b' + i, binC(i).x, bin(i).y + 12 * k, 'pill', ['용해도 차', '끓는점 차'][i])); if (h >= 0) V.front = (c) => card(W, c, { ...uH(0), x: d.x, y: d.y }, USE[h][0]);
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, busy: () => an < 1 || fa < 1, SSH, USE, sol, K, pos: { H1, T1, kn, slT: (T) => ({ x: slX(T), y: sl().y }), bkH, funT, c2, resT, hd, atV: (v) => ({ x: hd().x, y: W.graphXY(gr()).Y(v) }), cH, qS, sS, sH, binC, uH } };   // 자동 점검용
