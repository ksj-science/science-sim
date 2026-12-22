// 비열 — ① 물과 콩기름을 똑같이 가열 ② 물질 1 kg을 1 ℃ 높이는 열량 ③ 바닷가의 하루·찜질 팩 ④ 도전: 불꽃 하나로 40 ℃ (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';

const TAU = Math.PI * 2, HOT = '#C2412D', G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv);
const pack = (col, extra) => svg(100, 90, `<path d="M14 22q36-10 72 0q10 26 0 52q-36 10-72 0q-10-26 0-52z" fill="${col}" stroke="#54655D" stroke-width="3"/><path d="M22 30q28-7 56 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>${extra}`);
Object.assign(ART, {
  oilb: svg(60, 90, '<path d="M23 6h14v18q12 8 12 22v34q0 6-6 6H17q-6 0-6-6V46q0-14 12-22z" fill="#F7E7B0" stroke="#54655D" stroke-width="3"/><path d="M13 44h34v34q0 5-5 5H18q-5 0-5-5z" fill="#E9BE4B"/><path d="M22 4h16v9H22z" fill="#1F6F5C"/><path d="M19 52h22v16H19z" fill="#fff"/><path d="M30 54q6 7 0 12q-6-5 0-12z" fill="#D9A62E"/>'),
  right: svg(60, 60, '<path d="M10 30h38M32 13l17 17-17 17" fill="none" stroke="#20312A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'),
  lr: svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  ask: svg(60, 60, '<path d="M20 22q0-12 11-12t11 11q0 7-7 10-5 2-5 8" fill="none" stroke="#1F6F5C" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="50" r="4.6" fill="#1F6F5C"/>'),
  pw: pack('#A9D3E8', '<path d="M50 38q14 17 0 27q-14-10 0-27z" fill="#fff"/>'), po: pack('#EFC95B', '<circle cx="42" cy="52" r="8" fill="#FBEFC4"/><circle cx="60" cy="58" r="5" fill="#FBEFC4"/>'), ps: pack('#D9B47A', '<g fill="#A97F42"><circle cx="34" cy="48" r="3"/><circle cx="46" cy="58" r="3"/><circle cx="58" cy="46" r="3"/><circle cx="68" cy="60" r="3"/><circle cx="52" cy="66" r="3"/><circle cx="32" cy="62" r="3"/></g>'),
  tummy: svg(120, 120, '<path d="M26 0h68q2 40-6 62t6 58H26q14-36 6-58T26 0z" fill="#F0C6A4"/><path d="M18 0h84v34q-42 12-84 0z" fill="#1F6F5C"/><path d="M22 96q38 12 76 0v24H22z" fill="#54655D"/><path d="M60 70v7" stroke="#C98F66" stroke-width="4" stroke-linecap="round"/>'),
});
/* 비열 J/(kg·℃) — 물 4200 기준, 교과서 상대 비열(콩기름 .47, 모래 .23, 철 .11)과 맞춤 */
const M = { water: ['물', 4200, 1, '#A9D3E8'], oil: ['콩기름', 1970, .92, '#F0CD66'], sand: ['모래', 970, 1.6, '#D9B47A'], iron: ['철', 460, 7.87, '#87918E'], x: ['수수께끼 물질', 970, 1.3, '#54655D'] };
const T0 = 20, END = 5, POW = 25 * 60;                       // 처음 온도 ℃, 가열 시간(분), 비커 하나가 받는 열 J/분
const heatT = (m, min, kg) => T0 + POW * min / (M[m][1] * kg);
const FOUR = ['water', 'oil', 'sand', 'iron'], RATE = 1100;    // ② 초당 열량 J
const PACK = { water: ['물', 'pw'], oil: ['콩기름', 'po'], sand: ['모래', 'ps'] }, PK = Object.keys(PACK);
const packT = (m, min) => 22 + 48 * Math.exp(-min / (60 * M[m][1] / 4200));
/* 바닷가의 하루: 같은 햇빛을 받고 공기로 열을 잃는 모래와 바닷물(바닷물은 데워지는 양이 훨씬 많다고 봄) */
const DAY = [1, 32].map((C) => { let T = 26; const a = []; for (let d = 0; d < 90; d++) for (let i = 0; i < 240; i++) { const h = i / 10, s = Math.max(0, Math.sin(Math.PI * h / 12)) * (h < 12 ? 1 : 0); if (d === 89) a.push(T); T += (14 * s - .5 * (T - 18)) / C * .1; } a.push(T); return a; });
const dayT = (i, h) => { const q = clamp((h - 6) * 10, 0, 240), n = Math.floor(q); return DAY[i][n] + (DAY[i][Math.min(240, n + 1)] - DAY[i][n]) * (q - n); };
const clock = (h) => { const q = Math.floor(h + 1e-6) % 24, n = q % 12 || 12; return `${q === 0 ? '밤' : q < 6 ? '새벽' : q < 12 ? '오전' : q === 12 ? '낮' : q < 18 ? '오후' : q < 21 ? '저녁' : '밤'} ${n}시`; };
const GO = 200, G4 = ['water', 'oil'], R4 = 1300, goT = (i) => T0 + S.q[i] / (M[G4[i]][1] * GO / 1000), okT = (T) => Math.round(T) >= 38 && Math.round(T) <= 42;

const fresh = () => ({ g: 'g1', oil: 0, fair: false, pred: -1, t: -1, J: [0, 0, 0, 0], mys: false, jx: 0, match: false, part: 'day', h: 6, day: false, night: false, packs: {}, on: '', pt: -1, packed: false, q: [0, 0], both: false });
let S = fresh(), spoken = '', lever = 0, burn = -1, over_ = [0, 0];

/* ───────── 자리 ───────── */
const gbox = () => (W.tall ? { x: 28, y: W.ty + 96 * W.k, w: W.W - 56, h: W.H - W.ty - 96 * W.k - 26 } : { x: W.W * .5, y: W.top + 14, w: W.W * .5 - 34, h: W.H - W.top - 50 });
const rig = () => { const k = W.k, x = W.W * (W.tall ? .5 : .25), s = W.W * (W.tall ? .2 : .115), y = W.ty - 34 * k; return { x, y, w: 150 * k, h: 176 * k, X: [x - s, x + s], s }; };
const leverAt = () => { const r = rig(); return { x: r.x - 52 * W.k + lever, y: r.y + 30 * W.k }; }, LEV = () => 104 * W.k;
const bottle = () => { const r = rig(); return { x: r.x, y: r.y - r.h - (W.tall ? 60 : 96) * W.k }; };
const spot = (i) => { const r = rig(); return { x: [r.X[0], r.x, r.X[1]][i], y: r.y - r.h - 66 * W.k, r: Math.min(W.tr, r.s * .46) }; };
const flagHome = () => { const r = rig(); return { x: r.x, y: Math.min(W.H - W.tr - 8, r.y + (W.tall ? 34 : 128) * W.k) }; };
const row = (n) => { const k = W.k, y = W.ty - 92 * k, side = !W.tall && n > 2, w = Math.min((side ? 136 : 158) * k, W.W / n * .72), h = w * 1.12, m = W.tall ? 0 : W.W * .05; return Array.from({ length: n }, (_, i) => { const x = m + (W.W - m * 2) * (i + .5) / n; return { x: side ? x - 26 * k : x, y, w, h, bx: side ? x + w * .5 + 22 * k : x, bw: side ? 38 * k : w * .5, by: side ? y + 6 * k : y - h - 82 * k }; }); };
const fireHome = () => ({ x: W.W * (S.g === 'g2' && S.mys ? (W.tall ? .4 : .41) : .5), y: W.tall ? W.ty + (W.H - W.ty) * .58 : W.ty + 60 * W.k });
const cells = () => (S.g === 'g4' ? row(2) : S.mys ? row(5) : row(4));
const under = (p) => cells().findIndex((c) => Math.abs(p.x - c.x) < c.w * .72 && p.y > c.y - 20 * W.k && p.y < W.ty + 74 * W.k);
const askHome = () => { const c = cells()[4]; return { x: c.x, y: c.y - c.h * .45 }; };
const track = () => ({ a: W.W * .1, b: W.W * .9, y: W.H - 74 * W.k }), knob = () => { const t = track(); return { x: t.a + (t.b - t.a) * (S.h - 6) / 24, y: t.y }; };
const tummy = () => { const R = Math.min(W.W * .17, (W.ty - W.top) * .33); return { x: W.W / 2, y: W.top + (W.ty - W.top) * .5, R }; };
const packHome = (m) => ({ x: W.W * (W.tall ? [.2, .5, .8] : [.3, .5, .7])[PK.indexOf(m)], y: W.ty + (W.H - W.ty) * (W.tall ? .4 : .14) });

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), fireTo = (i, t) => H(fireHome, () => { const c = cells()[i]; return { x: c.x, y: W.ty - 30 * W.k }; }, t);
const MISSIONS = [
  { id: 'fair', tab: 'g1', label: '같은질량', text: '공정하게 비교하도록 콩기름도 물과 똑같이 100 g이 되게 부어 보세요', ok: () => S.fair, hint: () => H(bottle, () => ({ x: rig().X[1] - 20 * W.k, y: bottle().y }), '콩기름 병을 오른쪽 비커 위로 끌어 가고, 100 g이 되면 놓아요') },
  { id: 'predict', tab: 'g1', label: '예측', text: '두 비커에 똑같은 열을 주면 어느 쪽 온도가 더 높아질까요? 깃발을 끌어 예측해 보세요', ok: () => S.pred >= 0, hint: () => H(flagHome, () => spot(1), '깃발을 끌어 내 생각과 같은 동그라미에 놓아요') },
  { id: 'heat', tab: 'g1', label: '가열', text: '손잡이를 오른쪽으로 밀어 두 비커를 똑같이 가열해 보세요', ok: () => S.t >= END, hint: () => H(leverAt, () => ({ x: leverAt().x + LEV(), y: leverAt().y }), '노란 손잡이를 잡고 오른쪽 끝까지 밀어요') },
  { id: 'four', tab: 'g2', label: '1도높이기', text: '불꽃을 비커 아래에 대어 네 물질의 온도를 각각 1 ℃씩 높여 보세요', ok: () => FOUR.every((m, i) => S.J[i] >= M[m][1]), hint: () => fireTo(Math.max(0, FOUR.findIndex((m, i) => S.J[i] < M[m][1])), '불꽃을 비커 아래에 대고 21 ℃가 될 때까지 기다려요') },
  { id: 'match', tab: 'g2', label: '수수께끼', text: '수수께끼 물질을 가열해 보고, 네 물질 가운데 어느 것인지 찾아 물음표를 끌어 놓으세요', ok: () => S.match, hint: () => (!S.mys ? null : S.jx < M.x[1] ? fireTo(4, '먼저 수수께끼 물질 아래에 불꽃을 대어 1 ℃ 높여요') : H(askHome, askHome, '필요한 열량을 견주어 보고 물음표를 같은 물질에 놓아요')) },
  { id: 'day', tab: 'g3', label: '낮바닷가', text: '시간 손잡이를 끌어 한낮으로 옮기고 모래와 바닷물의 온도를 견주어 보세요', ok: () => S.day, hint: () => H(knob, () => ({ x: knob().x + W.W * .24, y: knob().y }), '아래 손잡이를 오른쪽으로 끌어 오후로 가요') },
  { id: 'night', tab: 'g3', label: '밤바닷가', text: '시간 손잡이를 오른쪽 끝까지 끌어 새벽으로 옮겨 보세요. 어느 쪽이 더 많이 식나요?', ok: () => S.night, hint: () => H(knob, () => ({ x: Math.min(track().b, knob().x + W.W * .4), y: knob().y }), '손잡이를 오른쪽 끝까지 끌어요') },
  { id: 'pack', tab: 'g3', label: '찜질팩', text: '30분 뒤에 가장 따뜻할 찜질 팩을 골라 배 위에 올려 보세요', ok: () => S.packed, hint: () => (S.part !== 'pack' ? null : S.pt >= 0 ? { action: 'look', target: '#scene', text: '30분 뒤 온도를 확인해요' } : H(() => packHome(PK[1]), tummy, '찜질 팩 하나를 골라 배 위로 끌어요. 여러 번 해 봐도 돼요')) },
  { id: 'both', tab: 'g4', label: '40도맞추기', text: '불꽃 하나를 옮겨 가며 물과 콩기름을 모두 40 ℃로 만들어 보세요(38~42 ℃면 성공)', ok: () => S.both, hint: () => fireTo(okT(goT(0)) ? 1 : 0, '불꽃을 비커 아래에 대고, 40 ℃가 되면 얼른 떼어요') },
];
const GROUPS = [{ id: 'g1', tab: '1 가열 비교', name: '가열 비교' }, { id: 'g2', tab: '2 비열', name: '비열' }, { id: 'g3', tab: '3 생활 속 예', name: '생활 속 예' }, { id: 'g4', tab: '도전', name: '40 ℃ 만들기' }];
const shell = new StageShell({
  unit: '22-1-3-2-01', title: '비열', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pred < 0 ? '' : ['물', '비슷', '콩기름'][S.pred], packTries: Object.keys(S.packs).map((m) => PACK[m][0]).join('·') }),
  snapshot: () => ({ sc: { ...S, t: S.t >= END ? END : -1, on: S.packed ? 'water' : '', pt: S.packed ? 30 : -1 } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, oilMass: Math.round(S.oil), prediction: S.pred < 0 ? null : ['water', 'same', 'oil'][S.pred], waterTemp: S.t >= END ? +heatT('water', END, .1).toFixed(1) : null, oilTemp: S.t >= END ? +heatT('oil', END, .1).toFixed(1) : null, heatedCount: FOUR.filter((m, i) => S.J[i] >= M[m][1]).length, matched: S.match, hour: Math.round(S.h), packChosen: Object.keys(S.packs), challenge: S.both });
  shell.check();
}
function go(g) {
  kit.end_(true); const again = shell.groupDone(g), f = fresh();
  if (again) ({ g1: ['oil', 'fair', 'pred', 't'], g2: ['J', 'mys', 'jx', 'match'], g3: ['part', 'h', 'day', 'night', 'packs', 'on', 'pt', 'packed'], g4: ['q', 'both'] })[g].forEach((k) => { S[k] = f[k]; });
  S.g = g; enter();
}
function enter() { const dk = S.g === 'g1' ? .54 : .7; if (W.deskTall !== dk) { W.deskTall = dk; W.size(); } spoken = ''; lever = 0; burn = -1; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
const mute = () => { if (spoken) { spoken = ''; shell.learn(null); } };
function talk() {
  if (S.g === 'g1') { if (S.t >= END) say('g1', '똑같은 열을 받았는데 <b>콩기름</b>의 온도가 물보다 더 많이 높아졌어요. 물질마다 데우는 데 필요한 열량이 다를까요?', '알아보기', () => go('g2')); else if (S.t >= 0) say('w', '두 물질의 온도가 어떻게 변하는지 보세요'); else mute(); }
  if (S.g === 'g2') { if (S.match) say('g2', '비열은 물질마다 달라서 <b>물질을 구별하는 특성</b>이 돼요. 수수께끼 물질은 모래였어요', '다음', () => go('g3')); else if (!S.mys && FOUR.every((m, i) => S.J[i] >= M[m][1])) say('g2a', '물질 1 kg을 1 ℃ 높이는 데 필요한 열량이 <b>비열</b>이에요. 물은 4,200 J/(kg·℃)로 커서 온도가 잘 변하지 않아요', '수수께끼', () => { S.mys = true; enter(); }); else mute(); }
  if (S.g === 'g3') { if (S.part === 'day') { if (S.night) say('g3a', '모래는 비열이 작아 빨리 뜨거워지고 빨리 식어요. 바닷물은 <b>비열이 크고</b> 물이 섞이기도 해서 온도가 조금만 변해요', '찜질 팩', () => { S.part = 'pack'; enter(); }); else mute(); } else if (S.packed && S.pt >= 30) say('g3b', '물은 비열이 커서 천천히 식어요. 그래서 찜질 팩에 <b>물</b>을 넣어요', '도전하기', () => go('g4')); else if (S.pt >= 0 && S.pt < 30) say('pw', '30분 동안 온도가 어떻게 변하는지 보세요'); else mute(); }
  if (S.g === 'g4') { if (S.both) say('g4', `같은 온도만큼 높이는 데 물은 콩기름보다 열이 <b>2배 넘게</b> 필요해요. 물의 비열이 더 크기 때문이에요`, '처음 실험으로', () => go('g1')); else mute(); }
}

/* ───────── 그림 ───────── */
function beaker(c, x, y, w, h, m, f, o = {}) {   // y = 바닥, f = 채운 높이(0~1)
  const k = W.k, l = x - w / 2, q = 16 * k, path = (top) => { c.beginPath(); c.moveTo(l, top); c.lineTo(l, y - q); c.quadraticCurveTo(l, y, l + q, y); c.lineTo(l + w - q, y); c.quadraticCurveTo(l + w, y, l + w, y - q); c.lineTo(l + w, top); }, col = M[m][3];
  if (m === 'iron') { const s = w * .5, a = s * .22; c.fillStyle = '#6C7774'; c.beginPath(); c.moveTo(x + s / 2 - a, y - 5 * k); c.lineTo(x + s / 2 + a * .6, y - 5 * k - a); c.lineTo(x + s / 2 + a * .6, y - s - a); c.lineTo(x + s / 2 - a, y - s); c.fill(); c.fillStyle = '#B4BDBA'; c.beginPath(); c.moveTo(x - s / 2 - a, y - s); c.lineTo(x - s / 2 + a * .6, y - s - a); c.lineTo(x + s / 2 + a * .6, y - s - a); c.lineTo(x + s / 2 - a, y - s); c.fill(); c.fillStyle = col; c.fillRect(x - s / 2 - a, y - s, s, s - 5 * k); }
  else if (f > 0) { const lv = y - h * f; path(lv); c.closePath(); c.fillStyle = col; c.fill(); if (m === 'sand') { c.save(); path(lv); c.closePath(); c.clip(); c.fillStyle = 'rgba(120,84,36,.4)'; for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(l + (i * 61.8 % 100) / 100 * w, lv + (i * 38.2 % 97) / 97 * h * f, 2.4 * k, 0, TAU); c.fill(); } c.restore(); } else if (m === 'x') { c.fillStyle = '#fff'; c.font = W.font(w * .42, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; if (!o.noq) c.fillText('?', x, y - h * f * .48); } else { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(l + 5 * k, lv, w - 10 * k, 3.5 * k); } }
  path(y - h); c.strokeStyle = '#fff'; c.lineWidth = 8 * k; c.lineCap = 'round'; c.stroke(); path(y - h); c.strokeStyle = 'rgba(84,101,93,.45)'; c.lineWidth = 1.5; c.stroke();
  const tx = x + w * .3; c.strokeStyle = INK; c.lineWidth = 5 * k; c.beginPath(); c.moveTo(tx, y - h - 16 * k); c.lineTo(tx, y - 16 * k); c.stroke(); c.fillStyle = INK; c.beginPath(); c.roundRect(tx - 9 * k, y - h - 34 * k, 18 * k, 30 * k, 6 * k); c.fill();
}
function stand(c, q, hot) { const k = W.k, w = q.w * .66; W.shadow(q.x, W.ty + 12 * k, w); c.strokeStyle = '#54655D'; c.lineWidth = 7 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x - w, q.y + 5 * k); c.lineTo(q.x + w, q.y + 5 * k); c.moveTo(q.x - w * .84, q.y + 6 * k); c.lineTo(q.x - w, W.ty + 10 * k); c.moveTo(q.x + w * .84, q.y + 6 * k); c.lineTo(q.x + w, W.ty + 10 * k); c.stroke(); if (hot && ART.fire.complete) { const s = (54 + Math.sin(W.t * 13) * 4) * k; c.drawImage(ART.fire, q.x - s * .47, q.y + 10 * k, s * .94, s); } }

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d;
  if (S.g === 'g1') g1(V, dt, d, k); else if (S.g === 'g2' || S.g === 'g4') fireScene(V, dt, d, k); else if (S.part === 'day') beach(V, d, k); else packs(V, dt, d, k);
  kit.end(); W.V = V;
};
function g1(V, dt, d, k) {
  const r = rig(), run = S.t >= 0 && S.t < END, hold = kit.held('oilb') && overOil(d);
  if (run) { const o = S.t; S.t = Math.min(END, S.t + dt * .52); if (Math.floor(o) !== Math.floor(S.t)) sound.tick(S.t / 6); if (S.t >= END) { sound.chime(); shell.bubble(r.x, r.y - r.h - 70 * k, S.pred === 2 ? '내 예측과 같아요' : '내 예측과 달라요', 2600); talk(); push(); } }
  if (hold && S.oil < 180) { const o = S.oil; S.oil += dt * 34; if (Math.floor(o / 10) !== Math.floor(S.oil / 10)) sound.tick(S.oil / 200); }
  const t = Math.max(0, S.t), T = ['water', 'oil'].map((m) => heatT(m, t, .1)), line = (m) => [[0, T0], [t, heatT(m, t, .1)]];
  const g = { ...gbox(), tMax: END, lo: 0, hi: 60, series: [{ p: line('water'), col: '#1C6AA3', name: '물' }, { p: line('oil'), col: '#B07A12', name: '콩기름' }] };
  V.back = (c) => {
    W.shadow(r.x, r.y + 60 * k, r.s + r.w * .72); const pw = r.s * 2 + r.w * 1.15; c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(r.x - pw / 2, r.y + 2 * k, pw, 14 * k, 6 * k); c.fill(); c.fillStyle = '#E9EEEA'; c.beginPath(); c.roundRect(r.x - pw / 2 + 8 * k, r.y + 12 * k, pw - 16 * k, 46 * k, 12 * k); c.fill();
    r.X.forEach((x) => { c.fillStyle = run ? '#E2672E' : '#8B9791'; c.beginPath(); c.roundRect(x - r.w * .42, r.y - 1 * k, r.w * .84, 6 * k, 3); c.fill(); if (run) { for (let i = -1; i < 2; i++) { const p = (W.t * .8 + i * .3 + 1) % 1; c.globalAlpha = Math.sin(p * Math.PI) * .9; W.arrow(x + i * 40 * k, r.y + 4 * k - p * 26 * k, x + i * 40 * k, r.y - 22 * k - p * 26 * k, 7 * k, HOT); } c.globalAlpha = 1; } });
    const a = leverAt(); c.strokeStyle = '#B9C5BF'; c.lineWidth = 12 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(r.x - 52 * k, a.y); c.lineTo(r.x + 52 * k, a.y); c.stroke(); if (S.t >= 0) { c.fillStyle = run ? '#E2672E' : SUB; c.beginPath(); c.arc(r.x + 52 * k, a.y, 13 * k, 0, TAU); c.fill(); }
    if (hold && S.oil < 180) { c.strokeStyle = '#E9BE4B'; c.lineWidth = 8 * k; c.beginPath(); c.moveTo(r.X[1] - 14 * k, d.y + 20 * k); c.lineTo(r.X[1] - 14 * k, r.y - 8 * k); c.stroke(); }
    beaker(c, r.X[0], r.y, r.w, r.h, 'water', .46); beaker(c, r.X[1], r.y, r.w, r.h, 'oil', .5 * S.oil / 100); W.graph(g);
  };
  const y = r.y + 70 * k, cap = S.t >= 0; ['물', '콩기름'].forEach((n, i) => { kit.label('m' + i, r.X[i], y, 'name', `${n} <small>${i ? Math.round(S.oil) : 100} g</small>`); if (cap || S.pred >= 0) kit.label('t' + i, r.X[i], r.y - r.h - 78 * k, 'pill', `${T[i].toFixed(1)} ℃`); });
  if (!S.fair) { const h = kit.held('oilb') ? d : bottle(); V.tools.push({ x: h.x, y: h.y, art: 'oilb', held: kit.held('oilb') }); }
  else if (S.pred < 0) { [0, 1, 2].forEach((i) => { const q = spot(i); q.hot = kit.held('flag') && kit.near(d.x, d.y, q, q.r * 1.5); V.rings.push(q); kit.label('p' + i, q.x, q.y - q.r - 34 * k, 'name', ['물', '비슷해요', '콩기름'][i]); }); const h = kit.held('flag') ? d : flagHome(); V.tools.push({ x: h.x, y: h.y, art: 'flag', held: kit.held('flag') }); }
  else if (S.t < 0) { const a = leverAt(); V.tools.push({ ...a, r: 32 * Math.max(.9, k), art: 'right', held: kit.held('lever') }); }
}
function fireScene(V, dt, d, k) {
  const g4 = S.g === 'g4', C = cells(), was = burn, MM = g4 ? G4 : [...FOUR, 'x']; burn = kit.held('fire') ? under(d) : -1;
  if (burn >= 0 && burn !== was) sound.soft(); let heating = false;
  if (g4) { if (burn >= 0 && !over_[burn] && !S.both) { heating = true; const o = goT(burn); S.q[burn] += R4 * dt; if (Math.floor(o) !== Math.floor(goT(burn))) sound.tick(goT(burn) / 50); if (goT(burn) >= 42.5) { over_[burn] = 1.5; sound.softLow(); const q = C[burn]; shell.bubble(q.x, q.y - q.h - 110 * k, '40 ℃를 넘었어요. 다시 해 봐요', 1700); } } over_ = over_.map((v, i) => { if (v > 0 && v - dt <= 0) { S.q[i] = 0; return 0; } return Math.max(0, v - dt); }); if (was >= 0 && burn !== was) settle(); }
  else if (burn >= 0) { const c = M[MM[burn]][1], j = burn < 4 ? S.J[burn] : S.jx; if (j < c) { heating = true; const n = Math.min(c, j + RATE * dt); if (Math.floor(j / 400) !== Math.floor(n / 400)) sound.tick(n / 5000); if (burn < 4) S.J[burn] = n; else S.jx = n; if (n >= c) { sound.ding(); talk(); push(); } } }
  const top = W.top + 44 * k;
  V.back = (c) => C.forEach((q, i) => {
    const m = i === 4 && S.match ? 'sand' : MM[i], f = g4 ? .5 * (m === 'oil' ? 1.09 : 1) : { water: .74, oil: .8, sand: .47, x: .96 }[m] || 0; stand(c, q, burn === i && heating); beaker(c, q.x, q.y, q.w, q.h, m, f, { noq: S.g === 'g2' && S.jx >= M.x[1] && !S.match });
    if (g4) return; const j = i < 4 ? S.J[i] : S.jx, b = q.by, full = b - top, h = full * j / 4200, w = q.bw; c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.roundRect(q.bx - w / 2, top, w, full, 8 * k); c.fill(); if (h > 1) { c.fillStyle = HOT; c.beginPath(); c.roundRect(q.bx - w / 2, b - h, w, h, Math.min(8 * k, h / 2)); c.fill(); }
  });
  C.forEach((q, i) => {
    const m = MM[i]; kit.label('n' + i, q.x, W.ty + 24 * k, 'name', g4 ? `${M[m][0]} <small>${GO} g</small>` : `${S.match && i === 4 ? '모래' : M[m][0]} <small>1 kg</small>`);
    const T = g4 ? goT(i) : T0 + (i < 4 ? S.J[i] : S.jx) / M[m][1]; kit.label('t' + i, q.x - (g4 ? 0 : q.w * .1), q.y - q.h - 78 * k, 'pill', `${g4 ? Math.round(T) : T.toFixed(1)} ℃`);
    if (!g4) { const j = i < 4 ? S.J[i] : S.jx; if (j > 0) kit.label('j' + i, q.bx, top - 34 * k, 'name', `<span style="color:${HOT}">${j >= M[m][1] ? M[m][1].toLocaleString() : Math.round(j / 10) * 10} J</span>`); }
    else if (S.q[i]) kit.label('s' + i, q.x, q.y - q.h - 118 * k, 'name', okT(T) && burn !== i ? `<span style="color:#1F6F5C">성공 · 불꽃 ${(S.q[i] / R4).toFixed(1)}초</span>` : `불꽃 ${(S.q[i] / R4).toFixed(1)}초`);
  });
  if (!g4 && S.mys && S.jx >= M.x[1] && !S.match) { const h = kit.held('ask') ? d : askHome(); C.slice(0, 4).forEach((q) => { if (kit.held('ask')) V.rings.push({ x: q.x, y: q.y - q.h * .45, r: q.w * .4, hot: Math.abs(d.x - q.x) < q.w * .7 }); }); V.tools.push({ x: h.x, y: h.y, r: Math.max(34, 42 * k), art: 'ask', held: kit.held('ask') }); }
  else if (fireOn()) { const h = kit.held('fire') ? d : fireHome(); V.tools.push({ x: h.x, y: h.y, art: 'fire', held: kit.held('fire') }); }
  kit.note(g4 ? '두 비커에 든 물질의 질량은 같아요. 공기로 빠져나가는 열은 없다고 보았어요.' : '막대는 온도를 1 ℃ 높이는 데 준 열량이에요. 공기로 빠져나가는 열은 없다고 보았어요.');
}
const fireOn = () => (S.g === 'g4' ? !S.both : S.mys ? S.jx < M.x[1] : !FOUR.every((m, i) => S.J[i] >= M[m][1]));
function settle() { if (S.g !== 'g4' || S.both) return; if ([0, 1].every((i) => okT(goT(i)) && !over_[i])) { S.both = true; sound.chime(); talk(); } push(); }
function beach(V, d, k) {
  const h = S.h, up = h < 18 ? Math.sin(Math.PI * (h - 6) / 12) : 0, dn = h >= 18 ? Math.sin(Math.PI * (h - 18) / 12) : 0, hy = W.top + (W.H - W.top) * (W.tall ? .46 : .38), bot = W.H, y1 = Math.min(hy + (bot - hy) * .5, track().y - 142 * k), mx = (a, b, f) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',')})`, L = clamp(up * 1.6, 0, 1), T = [dayT(0, h), dayT(1, h)];
  V.back = (c) => {
    c.fillStyle = mx([48, 66, 92], [186, 221, 236], L); c.fillRect(0, 0, W.W, hy); c.fillStyle = mx([84, 96, 112], [230, 240, 238], L); c.globalAlpha = .55; c.fillRect(0, hy - 60 * k, W.W, 60 * k); c.globalAlpha = 1;
    const p = (h < 18 ? h - 6 : h - 18) / 12, X = W.W * (.1 + .8 * p), Y = hy - 20 * k - (h < 18 ? up : dn) * (hy - W.top - 60 * k), R = 40 * k; if (h < 18) { c.fillStyle = 'rgba(255,214,110,.35)'; c.beginPath(); c.arc(X, Y, R * 1.6, 0, TAU); c.fill(); c.fillStyle = '#FFCF5C'; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fill(); } else { c.fillStyle = '#F3EFD8'; c.beginPath(); c.arc(X, Y, R * .8, 0, TAU); c.fill(); c.fillStyle = 'rgba(150,150,130,.35)'; c.beginPath(); c.arc(X - 8 * k, Y - 6 * k, R * .2, 0, TAU); c.arc(X + 11 * k, Y + 9 * k, R * .14, 0, TAU); c.fill(); }
    c.fillStyle = mx([38, 74, 104], [88, 164, 200], L); c.fillRect(0, hy, W.W, bot - hy); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4 * k; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const y = hy + (24 + i * 38) * k, x = W.W * ((i * .137) % .3) + Math.sin(W.t * .6 + i) * 10 * k; c.beginPath(); c.moveTo(x + 20 * k, y); c.quadraticCurveTo(x + 60 * k, y - 9 * k, x + 100 * k, y); c.stroke(); }
    const edge = () => { c.beginPath(); c.moveTo(W.W * .62, hy); c.bezierCurveTo(W.W * .5, hy + (bot - hy) * .3, W.W * .56, hy + (bot - hy) * .55, W.W * .42, bot); }; edge(); c.lineTo(W.W, bot); c.lineTo(W.W, hy); c.closePath(); c.fillStyle = mx([122, 104, 82], [232, 207, 158], L); c.fill(); edge(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 9 * k; c.stroke();
    c.fillStyle = 'rgba(120,84,36,.22)'; for (let i = 0; i < 60; i++) { const u = (i * 61.8 % 100) / 100, v = (i * 38.2 % 97) / 97; c.beginPath(); c.arc(W.W * (.66 + .33 * u), hy + 14 * k + v * (bot - hy - 20 * k), 2.6 * k, 0, TAU); c.fill(); }
    [[W.W * .27, T[1], '#A9D3E8'], [W.W * .8, T[0], '#D9B47A']].forEach(([x, v]) => { const y0 = y1 - 150 * k, y = y1 - 14 * k - 128 * k * clamp((v - 10) / 40, 0, 1); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - 13 * k, y0, 26 * k, 160 * k, 13 * k); c.fill(); c.beginPath(); c.arc(x, y1 + 8 * k, 22 * k, 0, TAU); c.fill(); c.fillStyle = HOT; c.beginPath(); c.arc(x, y1 + 8 * k, 15 * k, 0, TAU); c.fill(); c.fillRect(x - 6 * k, y, 12 * k, y1 - y + 4 * k); });
    if (L < .5) { const b = document.querySelector('.st-brand h1').getBoundingClientRect(); c.fillStyle = `rgba(255,255,255,${.85 * (1 - L * 2)})`; c.beginPath(); c.roundRect(b.left - 10, b.top - 4, b.width + 22, b.height + 8, 14); c.fill(); }
    const t = track(); c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.roundRect(t.a - 46 * k, t.y - 42 * k, t.b - t.a + 92 * k, 96 * k, 26 * k); c.fill(); c.strokeStyle = '#B9C5BF'; c.lineWidth = 10 * k; c.beginPath(); c.moveTo(t.a, t.y); c.lineTo(t.b, t.y); c.stroke(); c.fillStyle = SUB; c.font = W.font(15); c.textAlign = 'center'; c.textBaseline = 'middle'; ['오전 6시', '낮 12시', '저녁 6시', '밤 12시', '오전 6시'].forEach((s, i) => c.fillText(s, t.a + (t.b - t.a) * i / 4, t.y + 38 * k));
  };
  const y = y1 + 38 * k; kit.label('sea', W.W * .27, y, 'pill', `바닷물 ${T[1].toFixed(1)} ℃`); kit.label('sand', W.W * .8, y, 'pill', `모래 ${T[0].toFixed(1)} ℃`); const q = knob(); kit.label('clk', W.W * .535, y, 'name', `지금 ${clock(S.h)}`); V.tools.push({ ...q, r: Math.max(30, 36 * k), art: 'lr', held: kit.held('knob') });
}
function packs(V, dt, d, k) {
  const B = tummy(), run = S.pt >= 0; if (run && S.pt < 30) { const o = S.pt; S.pt = Math.min(30, S.pt + dt * 8.5); if (Math.floor(o / 5) !== Math.floor(S.pt / 5)) sound.tick(.4); if (S.pt >= 30) { S.packs[S.on] = true; if (S.on === 'water') { S.packed = true; sound.chime(); } else { sound.softLow(); shell.bubble(B.x, B.y - B.R * .5, '더 따뜻한 팩이 있을까요?', 2400); setTimeout(() => { if (S.g === 'g3' && !S.packed && S.pt >= 30) { S.on = ''; S.pt = -1; } }, 1500); } talk(); push(); } }
  V.back = (c) => { c.save(); c.beginPath(); c.arc(B.x, B.y, B.R, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.clip(); if (ART.tummy.complete) c.drawImage(ART.tummy, B.x - B.R, B.y - B.R, B.R * 2, B.R * 2); if (S.on) { const s = B.R * .82, im = ART[PACK[S.on][1]]; c.drawImage(im, B.x - s / 2, B.y - s * .4, s, s * .9); } c.restore(); c.strokeStyle = SUB; c.lineWidth = 7 * k; c.beginPath(); c.arc(B.x, B.y, B.R, 0, TAU); c.stroke(); };
  if (run) kit.label('pt', B.x, B.y + B.R - 26 * k, 'pill', `${Math.round(S.pt)}분 뒤 ${Math.round(packT(S.on, S.pt))} ℃`);
  PK.forEach((m) => { if (S.on === m) return; const p = packHome(m), h = kit.held('p_' + m), q = h ? d : p; V.tools.push({ x: q.x, y: q.y, r: W.tr * 1.1, art: PACK[m][1], held: h, fixed: run }); kit.label('pk' + m, p.x, p.y + W.tr * 1.1 + 10 * k, 'name', `${PACK[m][0]} 팩 <small>${S.packs[m] ? `30분 뒤 ${Math.round(packT(m, 30))} ℃` : '70 ℃'}</small>`); }); V.tools.sort((a, b) => !!a.held - !!b.held);
  kit.note('세 찜질 팩의 질량과 처음 온도는 같아요. 실제로는 수건에 싸서 써요.');
}
const overOil = (p) => { const r = rig(); return Math.abs(p.x - r.X[1]) < r.w * .62 && p.y < r.y - r.h + 10 * W.k; };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const at = (n, p, r) => (kit.near(x, y, p, r) ? { n, ...p } : null);
  if (S.g === 'g1') { if (!S.fair) return at('oilb', bottle()); if (S.pred < 0) return at('flag', flagHome()); return S.t < 0 ? at('lever', leverAt(), 52 * Math.max(.9, W.k)) : null; }
  if (S.g === 'g2' && S.mys && S.jx >= M.x[1]) return S.match ? null : at('ask', askHome());
  if (S.g === 'g2' || S.g === 'g4') return fireOn() ? at('fire', fireHome()) : null;
  if (S.part === 'day') { const t = track(); return at('knob', knob()) || (Math.abs(y - t.y) < 40 * W.k && Math.abs(x - knob().x) < 90 ? { n: 'knob', ...knob() } : null); }
  if (S.pt >= 0) return null; const m = PK.find((i) => kit.near(x, y, packHome(i))); return m ? { n: 'p_' + m, ...packHome(m) } : null;
}
function move(d, x) {
  if (d.n === 'lever') { lever = clamp(x - d.x0, 0, LEV()); if (lever >= LEV() * .9) { kit.d = null; start(); } }
  if (d.n === 'knob') { const t = track(), o = S.h; S.h = clamp(6 + (x - d.dx - t.a) / (t.b - t.a) * 24, 6, 30); if (Math.floor(o) !== Math.floor(S.h)) sound.tick(.4); hours(); }
}
function hours() {
  const p = W.W * .8, y = W.top + (W.H - W.top) * .2;
  if (!S.day && S.h >= 14) { S.day = true; sound.ding(); shell.bubble(p, y, '모래가 훨씬 뜨거워졌어요', 2400); push(); }
  else if (S.day && !S.night && S.h >= 28) { S.night = true; sound.chime(); shell.bubble(p, y, '모래가 더 많이 식었어요', 2400); talk(); push(); }
}
function start() { lever = 0; S.t = 0; sound.on(); talk(); push(); }
function drop(d, cancel) {
  const n = d.n;
  if (n === 'oilb') { if (S.oil < 1) return; const r = rig(), say_ = (t) => shell.bubble(r.X[1], r.y - r.h - 60 * W.k, t, 1800); if (Math.abs(S.oil - 100) <= 5) { S.oil = 100; S.fair = true; sound.ding(); } else if (S.oil > 105) { S.oil = 0; sound.softLow(); say_('100 g을 넘었어요. 비우고 다시 부어요'); } else say_('아직 물보다 적어요'); push(); return; }
  if (n === 'flag') { const i = [0, 1, 2].find((j) => kit.near(d.x, d.y, spot(j), spot(j).r * 1.5)); if (cancel || i === undefined) { sound.softLow(); return; } S.pred = i; sound.ding(); push(); return; }
  if (n === 'lever') { lever = 0; sound.softLow(); return; }
  if (n === 'fire') { settle(); burn = -1; return; }
  if (n === 'knob') { push(); return; }
  if (n === 'ask') { const i = cells().findIndex((q) => Math.abs(d.x - q.x) < q.w * .7 && d.y < W.ty); if (cancel || i < 0 || i > 3) { sound.softLow(); return; } shell.clearBubbles(); if (FOUR[i] === 'sand') { S.match = true; sound.chime(); talk(); push(); } else { sound.off(); const q = cells()[i]; shell.bubble(q.x, q.y - q.h * .5, '1 ℃ 높이는 데 필요한 열량이 달라요', 2000); } return; }
  if (n.startsWith('p_')) { const B = tummy(); if (!cancel && kit.near(d.x, d.y, B, B.R * 1.15)) put(n.slice(2)); else sound.softLow(); }
}
function put(m) { S.on = m; S.pt = 0; sound.thud(.3); talk(); push(); }
function key() {
  if (S.g === 'g1') { if (!S.fair) { S.oil = 100; S.fair = true; sound.ding(); push(); } else if (S.pred < 0) { S.pred = 2; sound.ding(); push(); } else if (S.t < 0) start(); }
  else if (S.g === 'g2') { const i = FOUR.findIndex((m, j) => S.J[j] < M[m][1]); if (i >= 0) S.J[i] = M[FOUR[i]][1]; else if (!S.mys) return; else if (S.jx < M.x[1]) S.jx = M.x[1]; else if (!S.match) { S.mt = (S.mt || 0) + 1; if (S.mt % 4 !== 3) { sound.off(); return; } S.match = true; } else return; sound.ding(); talk(); push(); }
  else if (S.g === 'g4') { const i = [0, 1].find((j) => !okT(goT(j))); if (i !== undefined) { S.q[i] = 20 * M[G4[i]][1] * GO / 1000; sound.ding(); } settle(); }
  else if (S.part === 'day') { if (!S.night) { S.h = Math.min(30, S.h + 4); hours(); push(); } } else if (S.pt < 0) put(PK.find((m) => !S.packs[m] && m !== 'water' && !Object.keys(S.packs).length) || 'water');
}
W.onSize = () => { if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, goT, pos: { rig, leverAt, LEV, bottle, spot, flagHome, cells, fireHome, askHome, knob, track, tummy, packHome } };   // 자동 점검용
