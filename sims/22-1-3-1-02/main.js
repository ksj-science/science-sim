// 열평형 — ① 접촉 실험과 그래프 ② 입자와 열의 이동 ③ 생활 속 열평형 ④ 도전: 열평형 온도 맞추기 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, Water, ART, svg, INK, SUB, TOOL, MAIN, waterColor } from '../../lib/heat-world.js';

const HOT = '#C2412D', COLD = '#1C6AA3', G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv);
Object.assign(ART, {
  dot: svg(60, 60, '<path d="M30 12v36M18 24l12-12 12 12M18 36l12 12 12-12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  heat: svg(60, 60, '<path d="M12 30h34M32 15l15 15-15 15" fill="none" stroke="#C2412D" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="30" r="7" fill="#C2412D"/>'),
  heatL: svg(60, 60, '<path d="M48 30H14M28 15L13 30l15 15" fill="none" stroke="#C2412D" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="30" r="7" fill="#C2412D"/>'),
  pot: svg(100, 90, '<path d="M24 34h48l8 44q0 6-6 6H22q-6 0-6-6z" fill="#DDE4E0" stroke="#54655D" stroke-width="3"/><path d="M22 48L6 34" stroke="#54655D" stroke-width="9" stroke-linecap="round"/><path d="M22 48L6 34" stroke="#DDE4E0" stroke-width="4" stroke-linecap="round"/><path d="M34 32q14-26 28 0" fill="none" stroke="#54655D" stroke-width="6" stroke-linecap="round"/><path d="M30 34h36" stroke="#54655D" stroke-width="6" stroke-linecap="round"/><path d="M62 42l5 34" stroke="#B9C5BF" stroke-width="7" stroke-linecap="round"/>'),
  melon: svg(120, 120, '<circle cx="60" cy="62" r="44" fill="#2F7D45"/><path d="M60 18q-13 44 0 88M38 25q-22 37 0 74M82 25q22 37 0 74" fill="none" stroke="#17502B" stroke-width="6" stroke-linecap="round"/><path d="M60 18q2-10 12-9" fill="none" stroke="#6B7F3A" stroke-width="5" stroke-linecap="round"/><path d="M34 46q5-13 15-18" fill="none" stroke="#7FBF8E" stroke-width="5" stroke-linecap="round"/>'),
  creek: svg(120, 120, '<path d="M8 46q13-11 26 0t26 0 26 0 26 0v58H8z" fill="#8CC4DB"/><path d="M8 62q13-11 26 0t26 0 26 0 26 0M8 82q13-11 26 0t26 0 26 0 26 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M12 104q4-20 24-16 14-12 26 2 18-8 24 14z" fill="#8B9791"/><path d="M80 104q2-14 16-12 12 0 14 12z" fill="#6F7C76"/>'),
  thermo: svg(120, 120, '<path d="M24 84L74 34q7-7 15 1t1 15L40 100q-6 6-12 4l-8 8-8-8 8-8q-2-6 4-12z" fill="#fff" stroke="#54655D" stroke-width="4" stroke-linejoin="round"/><path d="M56 56l12-12q5-5 10 0t0 10L66 66z" fill="#BFE3D4" stroke="#54655D" stroke-width="3"/><path d="M20 104l-6 6" stroke="#C2412D" stroke-width="7" stroke-linecap="round"/>'),
  body: svg(120, 120, '<circle cx="60" cy="30" r="19" fill="#F0C6A4"/><path d="M41 27q2-19 19-19t19 19q-9-8-19-8t-19 8z" fill="#3B2F2A"/><path d="M22 112q-2-48 24-54h28q26 6 24 54z" fill="#1F6F5C"/><path d="M36 112V84M84 112V84" stroke="#164F42" stroke-width="4" stroke-linecap="round"/><path d="M50 58q10 12 20 0z" fill="#F0C6A4"/>'),
  fish: svg(120, 120, '<path d="M86 60l24-20q-4 20 0 40z" fill="#5E86A0"/><path d="M8 60q22-32 50-30 24 2 36 30-12 28-36 30-28 2-50-30z" fill="#7FA6BE"/><path d="M8 60q24 14 48 14t38-14q-12 28-36 30-28 2-50-30z" fill="#D5E3EA"/><circle cx="28" cy="54" r="5" fill="#20312A"/><path d="M42 42q8 18 0 34" fill="none" stroke="#54758A" stroke-width="4" stroke-linecap="round"/><path d="M56 32q10-14 22-8-4 6-6 12z" fill="#5E86A0"/>'),
  icep: svg(120, 120, '<path d="M10 74l22-12 22 12v24l-22 12-22-12zM62 74l22-12 24 12v24l-24 12-22-12zM36 42l22-12 24 12v24L58 78 36 66z" fill="#BFE3F1" stroke="#7DB8D0" stroke-width="3" stroke-linejoin="round"/><path d="M36 42l22 12 24-12M58 54v24M10 74l22 12 22-12M32 86v24M62 74l22 12 24-12M84 86v24" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'),
});
/* 생활 속: 물체 a(끌 것)와 b. b는 양이 많아 온도가 거의 변하지 않음 */
const LIFE = [
  { id: 'melon', a: ['수박', 28, 'melon'], b: ['계곡물', 12, 'creek'], put: '수박을 끌어 차가운 계곡물에 담가 보세요', say: '수박에서 계곡물로 열이 이동해 수박이 시원해졌어요' },
  { id: 'thermo', a: ['체온계', 22, 'thermo'], b: ['몸', 36.5, 'body'], put: '체온계를 끌어 몸에 대어 보세요', say: '몸에서 체온계로 열이 이동해 체온계의 온도가 몸의 온도와 같아졌어요' },
  { id: 'fish', a: ['생선', 14, 'fish'], b: ['얼음', 0, 'icep'], put: '생선을 끌어 얼음 위에 올려 보세요', say: '생선에서 얼음으로 열이 이동해 생선이 차가워졌어요' },
];
const Tc0 = 15, Th0 = 50, Vc = 200, TMAX = 7, GOAL = 30;
const eqT = (Vh) => (Vc * Tc0 + Vh * Th0) / (Vc + Vh), tau = (Vh) => 1 / (55.6 * (1 / Vh + 1 / Vc));      // 분
const temps = (t, Vh) => { const e = eqT(Vh), k = Math.exp(-t / tau(Vh)); return (Th0 - Tc0) * k < .5 ? [e, e] : [e + (Tc0 - e) * k, e + (Th0 - e) * k]; };   // 차가 0.5 ℃보다 작으면 같은 것으로
const wA = new Water(1), wB = new Water(2);

const fresh = () => ({ g: 'g1', pc: null, ph: null, t: -1, mark: null, eq: false, P: [60, 10], join: false, even: false, drawn: false, li: 0, put: false, dir: false, lt: 0, life: {}, vol: 0, t4: -1, ghost: null, goal: false, tries: 0 });
let S = fresh(), spoken = '', hx = 0, cup = null, mk = 1, seen = 0;

/* ───────── 자리 ───────── */
const rig = () => { const k = W.k * (W.tall ? 1 : 1), x = W.W * (W.tall ? .63 : .345), w = 250 * k, h = 240 * k, y = W.ty + 24 * k; return { x, w, h, y, cw: 124 * k, ch: 214 * k, home: { x: W.W * (W.tall ? .2 : .115), y: y }, in: { x, y: y - 14 * k } }; };   // y = 바닥
const gbox = () => (W.tall ? { x: 28, y: W.ty + 82 * W.k, w: W.W - 56, h: W.H - W.ty - 82 * W.k - 26 } : { x: W.W * .5, y: W.top + 14, w: W.W * .5 - 34, h: W.H - W.top - 50 });
const gr = () => ({ ...gbox(), tMax: TMAX, lo: 0, hi: 60 });
const kn = (n) => { const g = gr(), m = W.graphXY(g); const yh = m.Y(S.ph ?? Th0), yc = m.Y(S.pc ?? Tc0), o = Math.sqrt(Math.max(0, (KR() * 2.1) ** 2 - (yh - yc) ** 2)); return n === 'ph' ? { x: m.X(TMAX) - 4, y: yh } : { x: m.X(TMAX) - 4 - o, y: yc }; };
const KR = () => Math.max(26, 30 * W.k);
const flagAt = () => { const m = W.graphXY(gr()); return { x: m.X(mk), y: m.Y(4) }; };
const two = () => { const [a, b] = W.tank, w = a.w; const bx = W.tall ? W.W * .5 + w / 2 : W.W * .5 + w * .56, ax0 = W.tall ? w / 2 + 14 : Math.max(w / 2 + 20, W.W * .5 - w * 1.02); return { b: { ...b, x: bx }, a: { ...a, x: S.join ? bx - w - 2 : clamp(ax0 + hx, ax0, bx - w - 2) }, ax0, to: bx - w - 2 }; };
const disc = () => { const R = Math.min(W.W * .16, (W.ty - W.top) * .31), y = W.top + (W.ty - W.top) * .53, bx = W.W * .5 + R * (W.tall ? 1.02 : 1.5), ax0 = W.W * .5 - R * (W.tall ? 1.6 : 2.2); return { R, y, bx, ax0, to: bx - R * 2.06, ax: S.put ? bx - R * 2.06 : clamp(ax0 + hx, ax0, bx - R * 2.06) }; };
const ends = () => { if (S.g === 'g2') { const q = two(), y = q.a.y + q.a.h * .57; return [{ x: q.a.x, y }, { x: q.b.x, y }]; } const d = disc(), y = d.y; return [{ x: d.ax, y }, { x: d.bx, y }]; };
const potHome = () => { const r = rig(); return { x: r.home.x + 200 * W.k, y: W.top + 62 * W.k }; };
const needDraw = () => (S.g === 'g2' && S.even && !S.drawn) || (S.g === 'g3' && S.put && !S.dir);
const L = () => LIFE[S.li];

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a);
const arrowHint = () => H(() => { const [a, b] = ends(); return { x: (a.x + b.x) / 2, y: a.y - 6 }; }, () => { const [a, b] = ends(); return { x: (a.x + b.x) / 2, y: a.y }; }, S.g === 'g2' ? '처음 온도를 떠올려, 열이 나간 쪽의 노란 단추를 받은 쪽으로 끌어요' : '두 온도를 견주어 보고, 열이 나가는 쪽의 노란 단추를 받는 쪽으로 끌어요');
const lifeM = (i) => ({ id: LIFE[i].id, tab: 'g3', label: LIFE[i].a[0], text: LIFE[i].put.replace(/ 보세요$/, ' 보고, 열이 이동하는 방향을 그어 보세요'), ok: () => !!S.life[LIFE[i].id], hint: () => (S.put && !S.dir ? arrowHint() : S.put ? null : H(() => { const d = disc(); return { x: d.ax, y: d.y }; }, () => { const d = disc(); return { x: d.to, y: d.y }; }, `${L().a[0]}을(를) 끌어 오른쪽에 붙여요`.replace('을(를)', { melon: '을', thermo: '를', fish: '을' }[L().id]))) });
const MISSIONS = [
  { id: 'predict', tab: 'g1', label: '예측', text: '7분 뒤 두 물의 온도는 몇 ℃가 될까요? 그래프의 노란 점 두 개를 끌어 예측해 보세요', ok: () => S.ph !== null && S.pc !== null, hint: () => { const n = S.ph === null ? 'ph' : 'pc'; return H(() => kn(n), () => ({ x: kn(n).x, y: kn(n).y + (n === 'ph' ? 40 : -40) }), '노란 점을 위아래로 끌어 내 생각을 나타내요. 그대로일 것 같으면 살짝 잡았다 놓아요'); } },
  { id: 'contact', tab: 'g1', label: '접촉', text: '뜨거운 물이 담긴 금속 컵을 찬물에 넣어 보세요', ok: () => S.t >= TMAX, hint: () => { if (S.t >= 0) return null; const r = rig(); return H(() => ({ x: r.home.x, y: r.y - r.ch * .5 }), () => ({ x: r.x, y: r.y - r.ch * .6 }), '금속 컵을 끌어 찬물이 담긴 통에 넣어요'); } },
  { id: 'eqpoint', tab: 'g1', label: '열평형점', text: '그래프에서 두 물의 온도가 같아진 때로 깃발을 옮겨 보세요', ok: () => S.eq, hint: () => H(flagAt, () => ({ x: flagAt().x + 90, y: flagAt().y }), '깃발을 오른쪽으로 끌며 두 물의 온도를 읽어요') },
  { id: 'touch', tab: 'g2', label: '입자관찰', text: '뜨거운 물을 끌어 찬물에 붙이고 입자의 움직임이 어떻게 변하는지 보세요', ok: () => S.even, hint: () => (S.join ? null : H(() => two().a, () => ({ x: two().to, y: two().a.y }), '왼쪽 수조를 끌어 오른쪽 수조에 붙여요')) },
  { id: 'draw', tab: 'g2', label: '열의방향', text: '열이 어디에서 어디로 이동했나요? 노란 단추를 잡고 그어 보세요', ok: () => S.drawn, hint: arrowHint },
  lifeM(0), lifeM(1), lifeM(2),
  { id: 'target', tab: 'g4', label: '30도맞추기', text: '뜨거운 물을 컵에 붓고 찬물에 넣어 열평형 온도를 30 ℃로 만들어 보세요(29~31 ℃면 성공)', ok: () => S.goal, hint: () => { const r = rig(); return S.t4 >= 0 ? null : S.vol < 20 ? H(potHome, () => ({ x: r.home.x + 40 * W.k, y: r.y - r.ch - 60 * W.k }), '주전자를 컵 위로 끌어 가면 뜨거운 물이 나와요') : H(() => ({ x: r.home.x, y: r.y - r.ch * .5 }), () => ({ x: r.x, y: r.y - r.ch * .6 }), '물을 알맞게 부었으면 컵을 찬물에 넣어요'); } },
];
const GROUPS = [{ id: 'g1', tab: '1 접촉 실험', name: '접촉 실험' }, { id: 'g2', tab: '2 입자와 열', name: '입자와 열' }, { id: 'g3', tab: '3 생활 속 예', name: '생활 속 예' }, { id: 'g4', tab: '도전', name: '30 ℃ 만들기' }];
const shell = new StageShell({
  unit: '22-1-3-1-02', title: '열평형', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.ph === null || S.pc === null ? '' : `뜨 ${Math.round(S.ph)}·찬 ${Math.round(S.pc)} ℃`, eqMark: S.mark === null ? '' : `${S.mark.toFixed(1)}분`, targetTries: S.tries }),
  snapshot: () => ({ sc: { ...S, t: S.t >= TMAX ? TMAX : -1, t4: S.t4 >= TMAX && S.goal ? TMAX : -1, P: S.even ? S.P : [60, 10], join: S.even, lt: S.life[L().id] ? 1 : 0, put: !!S.life[L().id] && S.put, dir: !!S.life[L().id] && S.dir } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, predictHot: S.ph === null ? null : Math.round(S.ph), predictCold: S.pc === null ? null : Math.round(S.pc), equilibriumTemp: S.t >= TMAX ? +eqT(100).toFixed(1) : null, equilibriumMark: S.mark, lifeDone: Object.keys(S.life).length, targetVolume: Math.round(S.vol), targetReached: S.goal });
  shell.check();
}
function go(g) {
  kit.end_(true); const again = shell.groupDone(g), f = fresh();
  if (again) ({ g1: ['pc', 'ph', 't', 'mark', 'eq'], g2: ['P', 'join', 'even', 'drawn'], g3: ['li', 'put', 'dir', 'lt', 'life'], g4: ['vol', 't4', 'ghost', 'goal'] })[g].forEach((k) => { S[k] = f[k]; });
  S.g = g; enter();
}
function enter() { const dk = S.g === 'g1' || S.g === 'g4' ? .56 : .7; if (W.deskTall !== dk) { W.deskTall = dk; W.size(); } spoken = ''; hx = 0; cup = null; mk = S.mark ?? 1; seen = 0; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1') { if (S.eq) say('g1', '뜨거운 물은 온도가 낮아지고 찬물은 높아져 두 물의 온도가 같아졌어요. 이 상태가 <b>열평형</b>이에요', '입자 보기', () => go('g2')); else if (S.t >= 0 && S.t < TMAX) say('g1w', '두 물의 온도가 어떻게 변하는지 보세요'); else if (S.t >= TMAX && spoken) { spoken = ''; shell.learn(null); } }
  if (S.g === 'g2') { if (S.drawn) say('g2', '<b>열</b>은 온도가 높은 물체에서 낮은 물체로 이동해요. 열평형이 되면 두 물체 입자의 운동이 활발한 정도가 같아져요', '다음', () => go('g3')); else if (S.join && !S.even) say('g2w', '뜨거운 물 입자는 둔해지고 찬물 입자는 활발해지고 있어요'); else if (S.even && spoken) { spoken = ''; shell.learn(null); } }
  if (S.g === 'g3') { if (S.put && S.dir && S.life[L().id]) { const n = LIFE.findIndex((l) => !S.life[l.id]); say('g3' + S.li, L().say, n < 0 ? '도전하기' : '다음 물체', () => { if (n < 0) return go('g4'); S.li = n; S.put = S.dir = false; S.lt = 0; enter(); }); } else if (S.put && S.dir) say('g3w', '시간이 흐르면서 온도가 어떻게 변하는지 보세요'); else if (spoken) { spoken = ''; shell.learn(null); } }
  if (S.g === 'g4') { if (S.goal) say('g4', `성공! 뜨거운 물 ${Math.round(S.vol)} mL로 열평형 온도가 ${eqT(S.vol).toFixed(1)} ℃예요. 열평형 온도는 두 물의 처음 온도 <b>사이</b>에 있어요`, '처음 실험으로', () => go('g1')); else if (S.t4 >= TMAX) say('g4r', `열평형 온도가 ${eqT(S.vol).toFixed(1)} ℃예요. ${eqT(S.vol) < GOAL ? '목표보다 낮아요' : '목표보다 높아요'}`, '물의 양 바꾸기', () => { S.ghost = Math.round(S.vol); S.vol = 0; S.t4 = -1; enter(); }); else if (S.t4 >= 0) say('g4w', '두 물의 온도가 같아질 때까지 지켜보세요'); else if (spoken) { spoken = ''; shell.learn(null); } }
}

/* ───────── 그림: 열량계·금속 컵 ───────── */
function drawRig(c, o) {
  const r = rig(), k = W.k, full = o.vol / 200, inn = o.inn, [Tc, Th] = o.T; W.shadow(r.x, r.y, r.w * .58);
  const lv = r.y - 12 * k - r.h * .5 - (inn ? (18 + 26 * full) * k : 0), l = r.x - r.w / 2, q = 22 * k;
  const pathOut = (top) => { c.beginPath(); c.moveTo(l, top); c.lineTo(l, r.y - q); c.quadraticCurveTo(l, r.y, l + q, r.y); c.lineTo(l + r.w - q, r.y); c.quadraticCurveTo(l + r.w, r.y, l + r.w, r.y - q); c.lineTo(l + r.w, top); };
  pathOut(lv); c.closePath(); c.fillStyle = waterColor(Tc); c.fill();
  const P = o.cup, x0 = P.x - r.cw / 2, top = P.y - r.ch; if (!inn) W.shadow(P.x, Math.max(P.y, r.y), r.cw * .55);
  const g = c.createLinearGradient(x0, 0, x0 + r.cw, 0); g.addColorStop(0, '#7E8A86'); g.addColorStop(.22, '#E3E9E6'); g.addColorStop(.6, '#A9B4AF'); g.addColorStop(1, '#6F7B76'); c.fillStyle = g; c.beginPath(); c.roundRect(x0, top, r.cw, r.ch, 10 * k); c.fill();
  const iw = r.cw - 22 * k, ih = r.ch - 24 * k, ix = P.x - iw / 2, iy = top + 12 * k; c.fillStyle = '#5B6763'; c.beginPath(); c.roundRect(ix, iy, iw, ih, 6 * k); c.fill(); const hh = ih * .86 * full; if (hh > 1) { c.fillStyle = waterColor(Th); c.beginPath(); c.roundRect(ix, iy + ih - hh, iw, hh, 5 * k); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(ix, iy + ih - hh, iw, 3 * k); }
  if (o.drag) { c.strokeStyle = TOOL; c.lineWidth = 6 * k; c.beginPath(); c.roundRect(x0 - 2 * k, top - 2 * k, r.cw + 4 * k, r.ch + 4 * k, 12 * k); c.stroke(); }
  if (inn && Th - Tc > .4) { const w = (8 + 20 * (Th - Tc) / 35) * k, y1 = r.y - r.h * .28; [[-1, x0], [1, x0 + r.cw]].forEach(([s, x]) => W.arrow(x - s * 14 * k, y1, x + s * 58 * k, y1, w, HOT)); }
  pathOut(r.y - r.h); c.strokeStyle = '#fff'; c.lineWidth = 9 * k; c.lineCap = 'round'; c.stroke(); pathOut(r.y - r.h); c.strokeStyle = 'rgba(84,101,93,.4)'; c.lineWidth = 1.5; c.stroke();
  if (inn) { c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(l - 8 * k, r.y - r.h - 16 * k, r.w + 16 * k, 18 * k, 8 * k); c.fill();
    [[r.x - r.w * .39, COLD], [r.x, HOT]].forEach(([x, col]) => { c.fillStyle = INK; c.fillRect(x - 3 * k, r.y - r.h - 40 * k, 6 * k, r.h * (x === r.x ? .98 : .82)); c.fillStyle = col; c.beginPath(); c.roundRect(x - 15 * k, r.y - r.h - 62 * k, 30 * k, 48 * k, 8 * k); c.fill(); }); }
  return { r, lv, top };
}
const curve = (t, Vh, i) => { const p = []; for (let q = 0; q < t; q += .1) p.push([q, temps(q, Vh)[i]]); p.push([t, temps(t, Vh)[i]]); return p; };

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => {
  const V = { tools: [], lenses: [], tanks: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d;
  if (S.g === 'g1' || S.g === 'g4') {
    const four = S.g === 'g4', key = four ? 't4' : 't', vol = four ? S.vol : 100, t0 = S[key], r = rig();
    if (t0 >= 0 && t0 < TMAX) { S[key] = Math.min(TMAX, t0 + dt * .55); if (Math.floor(S[key]) !== Math.floor(t0)) sound.tick(.4); if (S[key] >= TMAX) { sound.chime(); if (four) { S.tries++; S.goal = Math.abs(eqT(S.vol) - GOAL) <= 1; } talk(); push(); } }
    const inn = t0 >= 0, T = temps(Math.max(0, S[key]), Math.max(1, vol)), home = inn ? r.in : r.home;
    if (!cup) cup = { ...home }; if (!kit.held('cup')) { const f = 1 - Math.exp(-dt * 12); cup.x += (home.x - cup.x) * f; cup.y += (home.y - cup.y) * f; } else { cup.x = d.x; cup.y = d.y; }
    if (four && kit.held('pot') && overCup(d)) { if (S.vol < 200) { const o = S.vol; S.vol = Math.min(200, S.vol + dt * 42); if (Math.floor(o / 10) !== Math.floor(S.vol / 10)) sound.tick(S.vol / 220); } }
    const canCup = !inn && (four ? S.vol >= 20 : S.ph !== null && S.pc !== null);
    const g = gr(); g.series = []; if (!four && (S.ph !== null || S.pc !== null || S.t < 0)) { g.series.push({ p: [[0, Th0], [TMAX, S.ph ?? Th0]], col: HOT, dash: 1 }, { p: [[0, Tc0], [TMAX, S.pc ?? Tc0]], col: COLD, dash: 1 }); }
    if (four) { g.hline = GOAL; g.hname = '목표 30 ℃'; if (S.ghost) g.series.push({ p: curve(TMAX, S.ghost, 1), col: HOT, dash: 1, dim: 1 }, { p: curve(TMAX, S.ghost, 0), col: COLD, dash: 1, dim: 1 }); }
    const q = Math.max(0, S[key]); g.series.push({ p: inn ? curve(q, vol, 0) : [[0, Tc0]], col: COLD, name: '찬물' }, { p: inn ? curve(q, vol, 1) : [[0, Th0]], col: HOT, name: '뜨거운 물' });
    const flag = !four && S.t >= TMAX; if (flag) g.vline = mk;
    V.back = (c) => { drawRig(c, { T, vol, inn, cup, drag: canCup }); W.graph(g);
      if (four && !inn) { const h = kit.held('pot') ? d : potHome(), im = ART.pot, on = kit.held('pot') && overCup(d) && S.vol < 200, s = 116 * k; if (on) { c.strokeStyle = waterColor(Th0); c.lineWidth = 9 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(r.home.x, h.y + 4 * k); c.lineTo(r.home.x, r.y - 20 * k - r.ch * .74 * S.vol / 200); c.stroke(); } c.save(); c.translate(h.x, h.y); if (on) c.rotate(-.5); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, s * .62, 0, 7); c.fill(); c.strokeStyle = TOOL; c.lineWidth = 6 * k; c.stroke(); if (im.complete) c.drawImage(im, -s * .46, -s * .44, s * .92, s * .83); c.restore(); } };
    if (!four && S.t < 0) ['pc', 'ph'].forEach((n) => { const p = kn(n); V.tools.push({ x: p.x, y: p.y, r: KR(), art: 'dot', held: kit.held(n) }); });
    if (flag && !S.eq) { const p = flagAt(); V.tools.push({ x: p.x, y: p.y, r: KR(), art: 'flag', held: kit.held('flag') }); }
    if (flag) { const m = temps(mk, 100), b = gbox(), X = W.graphXY(g).X(mk); kit.label('rd', clamp(X, b.x + 170, b.x + b.w - 170), W.graphXY(g).Y(58), 'name', `<span style="color:${HOT}">뜨거운 물 ${m[1].toFixed(1)} ℃</span> · <span style="color:${COLD}">찬물 ${m[0].toFixed(1)} ℃</span>`); }
    if (!inn) { kit.label('tc', r.x, r.y + 12 * k, 'name', `찬물 ${Tc0} ℃ <small>${Vc} mL</small>`); kit.label('th', cup.x, Math.max(cup.y, r.y) + 12 * k, 'name', `뜨거운 물 ${Th0} ℃ <small>${Math.round(vol)} mL</small>`); }
    else { kit.label('tc', r.x - r.w * .62, r.y - r.h - 100 * k, 'name', `<span style="color:${COLD}">찬물 ${T[0].toFixed(1)} ℃</span>`); kit.label('th', r.x + r.w * .3, r.y - r.h - 100 * k, 'name', `<span style="color:${HOT}">뜨거운 물 ${T[1].toFixed(1)} ℃</span>`); }
  } else if (S.g === 'g2') {
    const q = two(); if (S.join && !S.even) { const e = (S.P[0] + S.P[1]) / 2, f = Math.exp(-dt / 3.1); S.P = S.P.map((v) => e + (v - e) * f); if (S.P[0] - S.P[1] < .5) { S.P = [e, e]; S.even = true; sound.chime(); talk(); push(); } }
    const R = W.tw * .325; wA.step(S.P[0], dt); wB.step(S.P[1], dt); const y = q.a.y + q.a.h * .57;
    V.back = (c) => { W.drawTank(q.b, { T: S.P[1] }); W.drawTank(q.a, { T: S.P[0] }); W.lens({ x: q.b.x, y, R, w: wB, T: S.P[1] }); W.lens({ x: q.a.x, y, R, w: wA, T: S.P[0] }); if (!S.join) { c.strokeStyle = TOOL; c.lineWidth = 7 * k; W.tankPath({ ...q.a, w: q.a.w + 16 * k, h: q.a.h + 8 * k }, q.a.y); c.stroke(); } if (S.drawn) W.arrow(q.a.x + R * .5, y, q.b.x - R * .5, y, 24 * k, HOT); };
    [q.a, q.b].forEach((t, i) => kit.label('p' + i, t.x, t.y + t.h + 10 * k, 'pill', S.even ? `<small>처음 ${i ? 10 : 60} ℃ →</small> ${Math.round(S.P[i])} ℃` : `${i ? '찬물 ' : '뜨거운 물 '}${Math.round(S.P[i])} ℃`)); if (S.drawn) kit.label('ar', (q.a.x + q.b.x) / 2, y - 62 * k, 'name', `<span style="color:${HOT}">열의 이동</span>`);
    knobs(V, d); kit.note('열이 이동하는 데 걸리는 시간을 짧게, 움직임의 차이를 크게 나타냈어요.');
  } else {
    const l = L(), D = disc(); if (S.put && S.dir && !S.life[l.id]) { S.lt += dt / 4.5; if (S.lt >= 1) { S.lt = 1; S.life[l.id] = true; sound.chime(); talk(); push(); } }
    const f = S.lt >= 1 ? 0 : Math.exp(-S.lt * 5), Ta = l.b[1] + (l.a[1] - l.b[1]) * f, dT = Math.abs(Ta - l.b[1]) / Math.abs(l.a[1] - l.b[1]);
    V.back = (c) => { [[D.bx, l.b[2], 0], [D.ax, l.a[2], 1]].forEach(([x, art, me]) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, D.y, D.R, 0, 7); c.fill(); c.lineWidth = 7 * k; c.strokeStyle = me && !S.put ? TOOL : SUB; c.stroke(); const im = ART[art], s = D.R * 1.42; if (im.complete) c.drawImage(im, x - s / 2, D.y - s / 2, s, s); });
      if (S.dir && dT > .02) { const s = l.a[1] > l.b[1] ? 1 : -1, m = (D.ax + D.bx) / 2; W.arrow(m - s * D.R * .5, D.y, m + s * D.R * .5, D.y, (12 + 26 * dT) * k, HOT); } };
    kit.label('la', D.ax, D.y + D.R + 14 * k, 'pill', `${l.a[0]} ${S.lt >= 1 ? l.b[1] : Ta.toFixed(Ta % 1 && S.dir ? 1 : 0)} ℃`); kit.label('lb', D.bx, D.y + D.R + 14 * k, 'pill', `${l.b[0]} ${l.b[1]} ℃`); knobs(V, d);
    kit.note({ melon: '계곡물은 양이 아주 많고 계속 흘러서 온도가 거의 변하지 않아요. 걸리는 시간은 짧게 나타냈어요.', thermo: '체온계는 몸과 열평형이 될 때까지 기다렸다가 읽어요. 걸리는 시간은 짧게 나타냈어요.', fish: '얼음은 녹는 동안 온도가 0 ℃로 유지돼요. 걸리는 시간은 짧게 나타냈어요.' }[l.id]);
    if (S.put && !S.dir) kit.note('열이 어느 쪽으로 이동할지 먼저 예측해 그어 보세요. 그은 뒤에 시간이 흘러요.');
  }
  kit.end(); W.V = V;
};
function knobs(V, d) { if (!needDraw()) return; const e = ends(); e.forEach((p, i) => { const h = kit.held('k' + i); if (h) V.front = () => { const o = e[i], a = Math.hypot(d.x - o.x, d.y - o.y); if (a > 30) W.arrow(o.x, o.y, d.x, d.y, 22 * W.k, 'rgba(194,65,45,.85)'); }; V.tools.push({ x: h ? d.x : p.x, y: h ? d.y : p.y, r: W.tr * .8, art: i ? 'heatL' : 'heat', held: h }); }); if (d) V.tools.sort((a, b) => (a.held ? 1 : 0) - (b.held ? 1 : 0)); }
const overCup = (p) => { const r = rig(); return Math.abs(p.x - r.home.x - 34 * W.k) < 78 * W.k && p.y < r.y - r.ch + 20 * W.k; };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const r = rig(), k = W.k;
  if (S.g === 'g1' && S.t < 0 && (S.ph === null || S.pc === null) && Math.abs(x - r.home.x) < r.cw * .6 && y > r.y - r.ch && y < r.y) { shell.clearBubbles(); shell.bubble(r.home.x + 40 * k, r.y - r.ch - 50 * k, '먼저 그래프의 노란 점 두 개로 예측해요', 2000); return null; }
  if (S.g === 'g1' && S.t < 0) { const n = ['ph', 'pc'].sort((a, b) => Math.hypot(x - kn(a).x, y - kn(a).y) - Math.hypot(x - kn(b).x, y - kn(b).y))[0]; if (kit.near(x, y, kn(n), KR() * 1.4)) return { n, ...kn(n) }; }
  if (S.g === 'g1' && S.t >= TMAX && !S.eq) { const g = gbox(); return kit.near(x, y, flagAt(), KR() * 1.5) || (Math.abs(x - flagAt().x) < 26 && y > g.y && y < g.y + g.h) ? { n: 'flag', ...flagAt() } : null; }
  if (S.g === 'g4' && S.t4 < 0 && kit.near(x, y, potHome(), 80 * k)) return { n: 'pot', ...potHome() };
  if ((S.g === 'g1' && S.t < 0 && S.ph !== null && S.pc !== null) || (S.g === 'g4' && S.t4 < 0 && S.vol >= 20)) return Math.abs(x - r.home.x) < r.cw * .62 && y > r.y - r.ch - 12 * k && y < r.y + 20 * k ? { n: 'cup', ...r.home } : null;
  if (needDraw()) { const i = ends().findIndex((p) => kit.near(x, y, p)); return i < 0 ? null : { n: 'k' + i, ...ends()[i] }; }
  if (S.g === 'g2' && !S.join) { const q = two().a; return Math.abs(x - q.x) < q.w / 2 && y > q.y && y < q.y + q.h ? { n: 'tank', x, y } : null; }
  if (S.g === 'g3' && !S.put) { const D = disc(); return kit.near(x, y, { x: D.ax, y: D.y }, D.R) ? { n: 'obj', x, y } : null; }
  return null;
}
function move(d, x, y) {
  const m = W.graphXY(gr());
  if (d.n === 'ph' || d.n === 'pc') { S[d.n] = Math.round(clamp(m.V(y - d.dy), 0, 60)); }
  if (d.n === 'flag') { const o = mk; mk = clamp(m.T(x - d.dx), 0, TMAX); if (Math.floor(o * 2) !== Math.floor(mk * 2)) sound.tick(.5); }
  if (d.n === 'tank') { hx = Math.max(0, x - d.x0); const q = two(); if (hx >= q.to - q.ax0 - 6) { S.join = true; hx = 0; kit.d = null; sound.thud(.4); talk(); push(); } }
  if (d.n === 'obj') { hx = Math.max(0, x - d.x0); const q = disc(); if (hx >= q.to - q.ax0 - 6) { S.put = true; hx = 0; kit.d = null; sound.thud(.3); talk(); push(); } }
}
function start() { S[S.g === 'g1' ? 't' : 't4'] = 0; sound.bubble(); talk(); push(); }
function drop(d, cancel) {
  if (d.n === 'ph' || d.n === 'pc') { if (S[d.n] === null) S[d.n] = d.n === 'ph' ? Th0 : Tc0; sound.ding(); push(); return; }
  if (d.n === 'flag') { if (cancel) return; const t = temps(mk, 100); shell.clearBubbles(); if (t[1] === t[0]) { S.mark = Math.round(mk * 10) / 10; S.eq = true; sound.chime(); talk(); } else { sound.softLow(); const p = flagAt(); shell.bubble(p.x, W.graphXY(gr()).Y(34) - 60, '아직 두 물의 온도가 달라요', 1800); } push(); return; }
  if (d.n === 'cup') { const r = rig(); if (!cancel && Math.abs(d.x - r.x) < r.w * .6) start(); else sound.softLow(); return; }
  if (d.n === 'pot') { push(); sound.soft(); return; }
  if (d.n === 'tank' || d.n === 'obj') { hx = 0; sound.softLow(); return; }
  const i = +d.n[1], e = ends()[1 - i]; if (cancel || Math.hypot(d.x - e.x, d.y - e.y) > W.tr * 2.4) { sound.softLow(); return; } arrow(i);
}
function arrow(i) {
  const from = S.g === 'g2' ? 0 : L().a[1] > L().b[1] ? 0 : 1, e = ends()[i];
  if (i !== from) { sound.off(); shell.bubble(e.x, e.y - W.tr * 1.2, S.g === 'g2' ? '이 물은 온도가 높아졌어요. 열을 얻었을까요, 잃었을까요?' : '온도가 더 높은 쪽은 어디인가요?', 2400); return; }
  shell.clearBubbles(); if (S.g === 'g2') S.drawn = true; else S.dir = true; sound.ding(); talk(); push();
}
function key() {
  if (S.g === 'g1') { if (S.ph === null) { S.ph = 40; sound.ding(); push(); } else if (S.pc === null) { S.pc = 20; sound.ding(); push(); } else if (S.t < 0) start(); else if (S.t >= TMAX && !S.eq) { mk = 5.5; S.mark = 5.5; S.eq = true; sound.chime(); talk(); push(); } }
  else if (S.g === 'g2') { if (!S.join) { S.join = true; sound.thud(.4); talk(); push(); } else if (needDraw()) arrow(0); }
  else if (S.g === 'g3') { if (!S.put) { S.put = true; sound.thud(.3); talk(); push(); } else if (needDraw()) arrow(L().a[1] > L().b[1] ? 0 : 1); }
  else if (S.t4 < 0) { if (S.vol < 150) { S.vol = Math.min(150, S.vol + 50); sound.bubble(); push(); } else start(); }
}
W.onSize = () => { cup = null; if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, pos: { rig, kn, flagAt, two, disc, ends, potHome, gr } };   // 자동 점검용
