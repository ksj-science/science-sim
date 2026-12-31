// 천체 망원경 관측소 — ① 망원경 만들기 ② 태양 ③ 달 ④ 목성과 토성 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { MAIN, TOOL } from '../../lib/heat-world.js';
import '../../lib/stage-icons.js';
import { SkyWorld } from '../../lib/sky-world.js';
import { makeAll } from './bodies.js';
import { THREE, ROLL, TILT, H0, GR, aimDir, skyDir, buildScope, thumbs } from './scope3d.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const TAU = Math.PI * 2, D = Math.PI / 180, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new SkyWorld(cv);
// 부품: at = 경통 좌표(가대 0, 앞 +, 위 -), job = 하는 일(교과서)
const PART = { obj: { n: '대물렌즈', at: [150, 0], job: '빛을 모아요' }, fin: { n: '파인더', at: [-46, -36], job: '볼 천체를 찾아요' }, eye: { n: '접안렌즈', at: [-146, 0], job: '눈을 대고 봐요' }, foc: { n: '초점 조절 장치', at: [-98, 22], job: '초점을 맞춰요' } }, PK = ['fin', 'foc', 'obj', 'eye'], JK = ['foc', 'obj', 'eye', 'fin'];
// 볼 천체: T = 겨눌 각도(왼쪽 동, 오른쪽 서), F = 초점이 맞는 자리, r = 접안렌즈 속 크기(시야 반지름 = 1)
const TG = { sun: { n: '태양', T: 118, F: .66, r: .72 }, moon: { n: '달', T: 42, dec: -16, F: .42, r: .72 }, jup: { n: '목성', T: 148, F: .7, r: .3 }, sat: { n: '토성', T: 56, F: .34, r: .27 } }, TK = ['sun', 'moon', 'jup', 'sat'];
const FEAT = ['흑점이 보여요', '운석 충돌구가 보여요', '줄무늬와 위성이 보여요', '고리가 보여요'], FK = [2, 0, 3, 1], FF = 15, EF = 3.2;   // FF·EF: 파인더·접안렌즈 시야의 반지름(°, 모형)
const Q = { t: '접안렌즈로 본 달은, 맨눈으로 본 달과', a: ['똑같은 방향으로 보여요', '왼쪽과 오른쪽만 바뀌어 보여요', '위아래와 왼쪽, 오른쪽이 모두 바뀌어 보여요'], ok: 3 };

/* ───────── 상태 ───────── */
const fresh = () => ({ g: 'g1', put: [], jobs: [], a: 18, f: .1, cap: false, fil: false, sg: 0, A: [], F: [], flip: 0, feat: [], n: 0, miss: 0 });
let S = fresh(), spoken = '', va = 18, IMG = null;

/* ───────── 자리 ───────── */
const lay = () => { const t = W.tall, w = W.W, h = W.H, y0 = W.top + 4; return t ? { x: 14, y: y0, w: w - 28, h: (h - y0) * .42, px: 16, py: y0 + (h - y0) * .43, pw: w - 32, ph: (h - y0) * .57 - 36 } : { x: 22, y: y0, w: w * .56, h: h - y0 - 48, px: w * .56 + 36, py: y0, pw: w * .44 - 56, ph: h - y0 - 48 }; };
const cur = () => (S.g === 'g2' ? S.fil && !S.F.includes('sun') && 'sun' : S.g === 'g3' ? !S.F.includes('moon') && 'moon' : S.g === 'g4' ? (shell && shell.at && shell.at.mode === 'view' && MISSIONS[shell.at.i].id === 'jupCenter' ? 'jup' /* 해낸 장면을 볼 때는 찍은 목성 */ : HS() && !S.feat.length && S.F.includes('jup') ? (S.F.includes('sat') ? 'sat' : 'jup') : ['jup', 'sat'].find((k) => !S.F.includes(k))) : '') || '', shown = () => cur() || (S.g === 'g2' && S.fil ? 'sun' : S.g === 'g3' ? 'moon' : ''), rec = () => S.g === 'g4' && !cur();
let yaw = 0, pit = 14; const SC = buildScope(), SP = SC.sp;
const scope = () => { const q = lay(), one = S.g === 'g1', u = one ? Math.min(q.w * .84 / 370, q.h * .75 / 290) : Math.min(q.w * .32 / 205, q.h * .375 / 205), p0 = 14 * D, dn = (H0 * Math.cos(p0) + GR * Math.sin(p0)) * u * 100, s = { u, x: q.x + q.w * (one ? .47 : .5), y: q.y + q.h - dn - (one ? 26 : 24) }; Object.assign(SP.view, { x: s.x, y: s.y, R: u * 100, yaw, pitch: pit }); SP.place(); return s; };   // 가대의 축 = (0, 0, 0), 100 = 1
const dec = () => (S.g === 'g3' ? TG.moon.dec : 0), pt = (p, a) => { const f = a * D, y = -p[1] / 100 * Math.cos(ROLL(a)), x = p[0] / 100; const e = dec() * D; return new THREE.Vector3(x * Math.cos(e), y, x * Math.sin(e)).applyAxisAngle(new THREE.Vector3(0, 0, 1), f).applyAxisAngle(new THREE.Vector3(1, 0, 0), -TILT); };
const at = (p, a = S.g === 'g1' ? 18 : S.a) => { scope(); return SP.P(pt(p, a)); };
const spot = (k) => at(PART[k].at), tip = (a = S.a) => at([200, 0], a), front = () => at([184, 0]), finFront = () => at([-6, -36]);
const body = (k) => { const q = lay(), v = skyDir(TG[k].T, TG[k].dec), m = 46; scope(); let b = SP.P(v.clone().multiplyScalar(2.3)); for (let L = 2.35; L < 7; L += .05) { const p = SP.P(v.clone().multiplyScalar(L)); if (p.x < q.x + m || p.x > q.x + q.w - m || p.y < q.y + 84) break; b = p; } return b; };
const wins = () => { const q = lay(), t = W.tall; if (quizOn()) { const r = Math.min(q.pw * .2, q.ph * (t ? .15 : low() ? .165 : .19)); return { f: { x: q.px + q.pw * .25, y: q.py + 46 + r, r }, e: { x: q.px + q.pw * .75, y: q.py + 46 + r, r } }; } const r = Math.min(q.pw * .28, q.ph * (t ? .24 : .3)), y = q.py + 50 + r; return { f: { x: q.px + q.pw * .19, y, r: r * .62 }, e: { x: q.px + q.pw * .69, y, r } }; };
const track = () => { const e = wins().e, w = Math.max(e.r, 120); return { x: e.x - w, w: w * 2, y: e.y + e.r + 62 }; }, fKnob = (f = S.f) => { const t = track(); return { x: t.x + t.w * f, y: t.y }; };
const tray = (i, n) => { const q = lay(), t = W.tall, c = n > 2 && !t ? 2 : n, k = i % c, j = Math.floor(i / c); return { x: q.px + q.pw / 2 + (k - (c - 1) / 2) * Math.min(190, q.pw / c), y: q.py + q.ph * (t ? .34 : n > 2 ? .26 : .36) + j * 180, r: 48 }; };
const low = () => !W.tall && W.H < 710, quizOn = () => S.g === 'g3' && S.F.includes('moon') && !(HS() && S.flip !== Q.ok), ans = () => { const q = lay(), e = wins().e; return { x: q.px + q.pw / 2, y: e.y + e.r + (W.tall ? 66 : low() ? 72 : 88), w: Math.min(q.pw - 8, 440), h: W.tall || low() ? 44 : 52 }; }, opt = (i) => { const a = ans(); return { ...a, y: a.y + (W.tall ? 52 : low() ? 52 : 62) + i * (W.tall || low() ? 49 : 58), h: W.tall || low() ? 42 : 46 }; };
const job = (i) => { const q = lay(); return { x: q.px + q.pw / 2, y: q.py + q.ph * .2 + i * (W.tall ? 64 : 74), w: Math.min(q.pw - 8, 330), h: 52 }; };
const photo = (i) => { const t = W.tall, w = W.W, y0 = W.top, h = W.H - y0 - 40; return t ? { x: w * (i % 2 ? .74 : .26), y: y0 + h * (i < 2 ? .17 : .51), r: Math.min(w * .15, h * .095) } : { x: w * (.14 + i * .24), y: y0 + h * .27, r: Math.min(w * .085, h * .19) }; }, slot = (i) => { const p = photo(i); return { x: p.x, y: p.y + p.r + 40, w: Math.min(248, W.W * (W.tall ? .42 : .215)), h: 50 }; }, fcard = (j) => { const s = slot(0), t = W.tall, h = W.H - W.top - 40; return { ...s, x: photo(t ? j % 2 : j).x, y: t ? W.top + h * .8 + (j > 1 ? 66 : 0) : W.top + h * .8 }; };

/* ───────── 틀 ───────── */
let shell;
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (f, t, x) => kit.hint(f, t, x), look = (f, text) => ({ target: '#scene', point: kit.at(f), action: 'look', text });
const aimed = () => S.A.includes(cur()), aimHint = (txt) => () => (aimed() ? look(fKnob, '초점 손잡이를 천천히 끌며, 가장 또렷한 곳을 찾아요') : H(() => tip(), () => tip(TG[cur()] ? TG[cur()].T : S.a), txt));
const has = (k) => S.F.includes(k);
const MISSIONS = [
  { id: 'partsSee', tab: 'g1', label: '부품끼우기', text: '천체 망원경을 완성해 보세요. 부품을 끌어 알맞은 자리에 끼워요', ok: () => S.put.length === 4, hint: () => { const i = PK.findIndex((k) => !S.put.includes(k)); return i < 0 ? look(() => scope(), '망원경을 살펴봐요') : H(() => tray(i, 4), () => spot(PK[i]), '부품을 같은 모양의 자리로 끌어요'); } },
  { id: 'partsMatch', tab: 'g1', label: '하는일', text: '어느 부품이 하는 일일까요? 카드를 끌어 그 부품에 놓아 보세요', ok: () => S.jobs.length === 4, hint: () => look(() => job(Math.max(0, JK.findIndex((k) => !S.jobs.includes(k)))), '이 카드를 끌어, 그 일을 하는 부품 위에 놓아요') },
  { id: 'sunCap', tab: 'g2', label: '뚜껑', text: '태양을 볼 준비를 해요. 파인더로도 태양을 보면 안 돼요. 뚜껑을 끌어 파인더를 막아 보세요', ok: () => S.cap, hint: () => H(() => tray(0, 1), finFront, '뚜껑을 파인더 앞쪽에 씌워요') },
  { id: 'sunMethod', tab: 'g2', label: '태양막이', text: '태양을 안전하게 보려면 무엇을 써야 할까요? 골라서 경통 앞에 씌워 보세요', ok: () => S.fil, hint: () => look(front, '알맞은 것을 골라 여기, 경통 앞에 씌워요') },
  { id: 'sunAim', tab: 'g2', label: '태양겨누기', text: '경통을 끌어 태양을 겨눠 보세요. 경통의 그림자가 가장 짧아질 때예요', ok: () => S.A.includes('sun'), hint: aimHint('경통 끝을 끌며, 땅에 생긴 그림자의 길이를 봐요') },
  { id: 'sunCenter', tab: 'g2', label: '태양초점', text: '태양이 흐릿해요. 초점 손잡이를 끌어 또렷하게 맞춰 보세요', ok: () => has('sun'), hint: aimHint('') },
  { id: 'moonFinder', tab: 'g3', label: '달찾기', text: '저녁 7시, 달이 남서쪽 하늘에 낮게 떠 있어요. 경통을 끌어, 파인더의 한가운데에 달을 넣어 보세요', ok: () => S.A.includes('moon'), hint: aimHint('경통 끝을 달 쪽으로 끌어요') },
  { id: 'moonCenter', tab: 'g3', label: '달초점', text: '초점 손잡이를 끌어 달을 또렷하게 맞춰 보세요', ok: () => has('moon'), hint: aimHint('') },
  { id: 'flip', tab: 'g3', label: '방향', text: '두 달의 밝은 쪽을 견주어 보세요. 접안렌즈로 본 달은 방향이 어떻게 되었나요?', ok: () => S.flip === Q.ok, hint: () => look(ans, '알맞은 카드를 골라 이 빈칸에 놓아요') },
  { id: 'jupCenter', tab: 'g4', label: '목성', text: '밤 9시, 동쪽 하늘의 목성을 겨누고 초점을 맞춰 보세요', ok: () => has('jup'), hint: aimHint('경통 끝을 목성 쪽으로 끌어요') },
  { id: 'satCenter', tab: 'g4', label: '토성', text: '이번에는 남서쪽 하늘의 토성을 겨누고 초점을 맞춰 보세요', ok: () => has('sat'), hint: aimHint('경통 끝을 토성 쪽으로 끌어요') },
  { id: 'record', tab: 'g4', label: '관측기록', text: '내가 찍은 사진이에요. 사진마다 보이는 특징을 끌어 붙여 보세요', ok: () => S.feat.length === 4, hint: () => look(() => fcard(Math.max(0, FK.findIndex((k) => !S.feat.includes(k)))), '이 카드에 적힌 것이 어느 사진에 보이는지 찾아요') },
];
const GROUPS = [{ id: 'g1', tab: '1 망원경 만들기', name: '망원경 만들기' }, { id: 'g2', tab: '2 태양', name: '태양 관측' }, { id: 'g3', tab: '3 달', name: '달 관측' }, { id: 'g4', tab: '4 목성과 토성', name: '행성 관측' }];
shell = new StageShell({
  unit: '22-1-7-2-05', title: '천체 망원경 관측소', version: 2, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 사진: S.F.map((k) => TG[k].n).join('·') || '-', 태양안전실수: S.sg, 틀림: S.miss }), snapshot: () => ({ sc: S }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ mode: ['parts', 'sun', 'moon', 'planets'][G.indexOf(S.g)], partsPlaced: S.put.length, jobsMatched: S.jobs.length, finderCapOn: S.cap, filterOn: S.fil, safetyWarnings: S.sg, aimDeg: Math.round(S.a), focusPos: Math.round(S.f * 100), photos: S.F.map((k) => TG[k].n), viewFlip: S.flip === Q.ok, recordCorrect: S.feat.length, wrongCount: S.miss });
  shell.check();
}
function go(g) {
  kit.end_(true); if (shell.groupDone(g)) { const drop = (L, ...k) => L.filter((x) => !k.includes(x)); if (g === 'g1') { S.put = []; S.jobs = []; } if (g === 'g2') { S.cap = S.fil = false; S.A = drop(S.A, 'sun'); S.F = drop(S.F, 'sun'); } if (g === 'g3') { S.A = drop(S.A, 'moon'); S.F = drop(S.F, 'moon'); S.flip = 0; } if (g === 'g4') { S.A = drop(S.A, 'jup', 'sat'); S.F = drop(S.F, 'jup', 'sat'); S.feat = []; } }
  S.g = g; S.a = { g1: 18, g2: 40, g3: 80, g4: 95 }[g]; S.f = { g1: .1, g2: .15, g3: .9, g4: .2 }[g]; enter();
}
function enter() { spoken = ''; W.setMode(S.g === 'g2' ? 'day' : 'night'); va = S.a; yaw = 0; pit = 14; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.jobs.length === 4) return say('g1', '<b>대물렌즈</b>가 빛을 모으고 <b>접안렌즈</b>로 봐요. <b>경통</b>은 두 렌즈를 잇고, <b>가대</b>는 경통을 받치고 방향을 바꿔요', '다음', () => go('g2'));
  if (S.g === 'g2' && has('sun')) return say('g2', '어두운 점은 <b>흑점</b>이에요. 들여다보지 않고, 접안렌즈 뒤 <b>태양 투영판</b>에 비친 태양을 보는 안전한 방법도 있어요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.flip === Q.ok) return say('g3', '접안렌즈로 본 모습은 맨눈으로 본 모습과 <b>상하좌우가 바뀌어</b> 보일 수 있어요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.feat.length === 4) return say('g4', '망원경으로 <b>흑점, 운석 충돌구, 줄무늬와 위성, 고리</b>를 보았어요. 맨눈으로는 보기 어려운 특징이에요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 그리기 ───────── */
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, d = kit.d; kit.begin(); if (d && shell.locked) kit.end_(true); if (!IMG) IMG = makeAll(W.low ? 'low' : 'high');
  va += (S.a - va) * Math.min(1, dt * 16); if (Math.abs(va - S.a) < .05) va = S.a;
  V.back = (c) => { if (S.g === 'g1') bench(c); else if (!rec()) field(c); }; panel(d); V.front = (c) => over(c, d); kit.end(); W.V = V;
};
const box = (c, x, y, w, h, r, col, line) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1.6; c.stroke(); } };
/** 3D 망원경(놓을 자리는 비치게) */
function tube(c, a) {
  scope(); SC.pose({ a, dec: dec(), g1: S.g === 'g1', put: S.g === 'g1' ? S.put : PK, cap: S.g === 'g2' && S.cap, fil: S.g === 'g2' && S.fil, day: S.g === 'g2' && aimDir(TG.sun.T) }); SP.draw(c, W.d, [S.g, a.toFixed(2), S.put.length, S.cap, S.fil].join());
  if (S.g === 'g1') for (const k of PK) if (!S.put.includes(k)) { const p = spot(k); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([7, 6]); c.beginPath(); c.arc(p.x, p.y, scope().u * (k === 'obj' ? 42 : 25), 0, TAU); c.stroke(); c.setLineDash([]); }
}
function bench(c) {
  tube(c, 18); const T = (k, dx, dy) => { const p = at([PART[k].at[0] + dx, PART[k].at[1] + dy]); W.text(PART[k].n, p.x, p.y, 18, '#fff'); }; if (S.put.length < 4 || S.jobs.length === 4) { if (S.put.includes('obj')) T('obj', 6, 46); if (S.put.includes('fin')) T('fin', 6, -30); if (S.put.includes('eye')) T('eye', -10, -34); if (S.put.includes('foc')) T('foc', -16, 30); }
  const m = at([52, 34]), g = SP.P(.3, -.5, -.2); W.text('경통', m.x, m.y, 18, '#fff'); W.text('가대', g.x + 14, Math.max(g.y, m.y + 26), 18, '#fff');
}
const STAR = Array.from({ length: 70 }, (_, i) => [(i * 0.6180339) % 1, (i * 0.7548776) % 1, .5 + ((i * 0.5698) % 1) * 1.1]);
/** 하늘의 달: 어두운 부분은 하늘빛 그대로 */
const luna = (c, x, y, r) => { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) c.drawImage(IMG.moon, x - r, y - r, r * 2, r * 2); c.restore(); };
function field(c) {
  const q = lay(), s = scope(), k = shown() || 'sun', p = body(k), day = S.g === 'g2'; if (!day) { c.fillStyle = '#fff'; for (const [x, y, r] of STAR) { c.globalAlpha = r / 2; c.beginPath(); c.arc(q.x + x * q.w, q.y + y * (q.h - 60), r, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  if (day) { const g = c.createRadialGradient(p.x, p.y, 8, p.x, p.y, 58); g.addColorStop(0, '#FFF6D8'); g.addColorStop(.3, 'rgba(255,214,130,.9)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 58, 0, TAU); c.fill(); c.fillStyle = '#FFB057'; c.beginPath(); c.arc(p.x, p.y, 19, 0, TAU); c.fill(); W.text('태양', p.x - 44, p.y, 17, '#fff'); }
  else for (const n of S.g === 'g3' ? ['moon'] : ['jup', 'sat']) { const b = body(n); if (n === 'moon') luna(c, b.x, b.y, 24); else { c.fillStyle = n === 'jup' ? '#FFF3D6' : '#F2DFA8'; c.beginPath(); c.arc(b.x, b.y, n === 'jup' ? 5 : 4, 0, TAU); c.fill(); } W.text(TG[n].n, b.x + (n === 'sat' ? 32 : 0), b.y + (n === 'moon' ? 36 : n === 'sat' ? 0 : 22), 17, '#fff'); }
  if (cur() && cur() !== 'sun' && !aimed()) { const t = tip(va), e = { x: s.x + (t.x - s.x) * 1.9, y: s.y + (t.y - s.y) * 1.9 }; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.setLineDash([7, 8]); c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(e.x, e.y); c.stroke(); c.setLineDash([]); }
  tube(c, va); [['동', -GR * .94, 0], ['남', 0, -GR * .86], ['남서', GR * .66, -GR * .66], ['서', GR * .94, 0]].forEach(([t, x, z]) => { const e = SP.P(x, -H0, z); W.text(t, e.x + (t === '남' ? 62 * Math.cos(yaw * D) : 0), e.y, 17, '#fff'); }); if (day && S.fil) shade(); if (cur() && !aimed()) W.knob(tip(va), kit.held('tube'));
  if (day && !S.cap) goal(c, finFront(), 26); if (day && S.cap && !S.fil) goal(c, front(), 36);
}
const goal = (c, p, r) => { c.fillStyle = 'rgba(255,255,255,.35)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([8, 7]); c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]); };
/** 땅에 생긴 경통 그림자의 이름표 */
function shade() { if (!cur() || aimed()) return; const v = aimDir(TG.sun.T), f = [186, -150].map((x) => { const p = pt([x, 0], va), k = (p.y + H0) / v.y; return SP.P(p.x - v.x * k, -H0, p.z - v.z * k); }), e = f[0].y > f[1].y ? f[0] : f[1]; kit.label('sh', clamp((f[0].x + f[1].x) / 2, lay().x + 80, lay().x + lay().w - 80), Math.min(e.y + 14, W.H - 104), 'name', '경통의 그림자'); }

/* 접안렌즈·파인더 창 */
const buf = document.createElement('canvas'), sharp = document.createElement('canvas'), small = document.createElement('canvas'); let bk = ''; const PAD = 1.7;   // 번진 빛이 잘리지 않게 창보다 넓게 그림
/** 접안렌즈 속 모습(180° 돌아간 그림)을 초점이 어긋난 만큼 흐리게 해 둠 */
function eyeImg(k, R, off) {
  const z = Math.round(R * 2 * PAD * W.d), b = Math.round(off * 60) / 60 * R * W.d * .95, key = [k, z, b.toFixed(1)].join(); if (key === bk) return buf; bk = key; for (const e of [buf, sharp]) if (e.width !== z) e.width = e.height = z;
  const s = sharp.getContext('2d'), c = buf.getContext('2d'), m = z / 2, r = TG[k].r * m / PAD; s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, z, z); s.translate(m, m); s.rotate(Math.PI); const im = { sun: IMG.sunFilter, moon: IMG.moon, jup: IMG.jupiter, sat: IMG.saturn }[k];
  if (k === 'jup') { s.fillStyle = '#fff'; for (const x of [-2.8, -1.6, 1.8, 2.5]) { const t = -20 * D; s.beginPath(); s.arc(x * r * Math.cos(t), x * r * Math.sin(t), Math.max(1.6, m * .016 / PAD), 0, TAU); s.fill(); } } s.drawImage(im, -r, -r, r * 2, r * 2); if (k === 'moon') { s.globalCompositeOperation = 'lighter'; s.drawImage(im, -r, -r, r * 2, r * 2); s.globalCompositeOperation = 'source-over'; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#05070E'; c.fillRect(0, 0, z, z); const n = b < 1 ? 1 : 16; if (n > 1) { const e = Math.max(8, Math.round(z / Math.max(1, b / 2.6))); if (small.width !== e) small.width = small.height = e; const q = small.getContext('2d'); q.clearRect(0, 0, e, e); q.imageSmoothingQuality = 'high'; q.drawImage(sharp, 0, 0, e, e); } c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 / n; for (let i = 0; i < n; i++) { const q = b * Math.sqrt((i + .5) / n), t = i * 2.39996; c.drawImage(n > 1 ? small : sharp, n > 1 ? q * Math.cos(t) : 0, n > 1 ? q * Math.sin(t) : 0, z, z); } return buf;
}
const clipO = (c, v, col) => { c.save(); c.beginPath(); c.arc(v.x, v.y, v.r, 0, TAU); c.fillStyle = col; c.fill(); c.clip(); }, rim = (c, v) => { c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(v.x, v.y, v.r, 0, TAU); c.stroke(); };
/** 겨눈 곳에서 본 천체의 자리(창 반지름 = 1, 상하좌우 바뀜) */
const offs = (k, fov) => { const e = (TG[k].T - va) / fov, a = va * D; return [e * Math.sin(a), e * Math.cos(a)]; };
function eyeWin(c, v, k) { const [x, y] = offs(k, EF); clipO(c, v, '#05070E'); if (Math.hypot(x, y) < 2) { const im = eyeImg(k, v.r, Math.abs(S.f - TG[k].F)); const w = v.r * PAD; c.drawImage(im, v.x - w + x * v.r, v.y - w + y * v.r, w * 2, w * 2); } rim(c, v); }
function finWin(c, v, k) {
  clipO(c, v, k === 'sun' ? '#05070E' : '#14223F'); if (k !== 'sun') { const [x, y] = offs(k, FF), a = va * D, X = v.x + x * v.r, Y = v.y + y * v.r; c.fillStyle = '#fff'; for (const [i, j, r] of STAR) { const e = ((i * 180 - va) / FF), f = (j - .5) * 2.4, sx = e * Math.sin(a) - f * Math.cos(a), sy = e * Math.cos(a) + f * Math.sin(a); if (Math.hypot(sx, sy) > 1) continue; c.beginPath(); c.arc(v.x + sx * v.r, v.y + sy * v.r, r, 0, TAU); c.fill(); }
    if (k === 'moon') { c.save(); c.translate(X, Y); c.rotate(Math.PI); const m = v.r * .17; luna(c, 0, 0, m); c.restore(); } else { c.fillStyle = '#FFEFC2'; c.beginPath(); c.arc(X, Y, 4.5, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(v.x - v.r, v.y); c.lineTo(v.x + v.r, v.y); c.moveTo(v.x, v.y - v.r); c.lineTo(v.x, v.y + v.r); c.stroke(); } rim(c, v);
}
const naked = (c, v) => { clipO(c, v, '#1C2B52'); const r = v.r * .72; luna(c, v.x, v.y, r); rim(c, v); };
function tool(c, k, o, held) { const r = o.r * (held ? 1.08 : 1); c.fillStyle = k === 'sun' || k === 'fil' ? '#fff' : '#DDE6EC'; c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.fill(); c.strokeStyle = TOOL; c.lineWidth = 6; c.stroke(); const im = thumbs(k); c.drawImage(im, o.x - r * .92, o.y - r * .92, r * 1.84, r * 1.84); }
const kitOf = () => (S.g === 'g1' && S.put.length < 4 ? PK : S.g === 'g2' && !S.cap ? ['cap'] : S.g === 'g2' && !S.fil && !HS() ? ['sun', 'fil'] : []), NAME = { cap: '파인더 뚜껑', fil: '태양 필터', sun: '선글라스' };
function panel(d) {
  const K = kitOf(), q = lay(), v = wins(); K.forEach((k, i) => { if (S.put.includes(k) || (d && d.n === 't' + i)) return; const o = tray(i, K.length); kit.label('t' + i, o.x, o.y + o.r + 10, 'name', PART[k] ? PART[k].n : NAME[k]); });
  if (S.g === 'g1' && S.put.length === 4 && !(HS() && S.jobs.length < 4)) kit.label('jt', q.px + q.pw / 2, job(0).y - 74, 'name', '부품이 하는 일');
  const k = shown(); if (k) { const z = quizOn(); kit.label('wf', v.f.x, v.f.y - v.f.r - 44, 'name', z ? '맨눈으로 본 달' : '파인더'); kit.label('we', v.e.x, v.e.y - v.e.r - 44, 'name', '접안렌즈'); if (k === 'sun') kit.label('cp', v.f.x, v.f.y - 16, 'name', '뚜껑 닫음'); if (z) kit.label('q', ans().x, ans().y - (W.tall || low() ? 58 : 68), 'name', Q.t); else if (cur()) kit.label('st', v.e.x, track().y + 28, 'pill', !aimed() ? (Math.abs(TG[k].T - va) > EF * 1.6 ? '아직 보이지 않아요' : '한가운데에 넣어요') : has(k) ? '또렷해요' : '초점을 맞춰요'); }
  if (rec()) TK.forEach((t, i) => { const p = photo(i); kit.label('p' + i, p.x, p.y - p.r - 42, 'name', TG[t].n); });
  kit.note(S.g === 'g1' ? '빈 곳을 끌면 망원경을 돌려 볼 수 있어요.' : S.g === 'g2' ? S.fil ? '태양은 아주 잠깐이라도 그냥 보면 눈을 크게 다쳐요. 관측하는 동안 필터를 빼지 않아요.' : '태양은 아주 잠깐이라도 그냥 보면 눈을 크게 다쳐요.' : S.g === 'g3' ? '하늘의 달은 크게 그렸어요. 진짜 달은 눈부실 수 있어 달 필터로 빛을 줄여서 봐요.' : '목성과 토성은 실제로 달보다 훨씬 작게 보여요. 그림은 크게 나타냈어요.');
}
const dash = (c, a, hot) => { c.fillStyle = hot ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.3)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.roundRect(a.x - a.w / 2, a.y - a.h / 2, a.w, a.h, a.h / 2); c.fill(); c.stroke(); c.setLineDash([]); };
function over(c, d) {
  const K = kitOf(), v = wins(), k = shown(), h = (n) => d && d.n === n; K.forEach((t, i) => { if (!S.put.includes(t) && !h('t' + i)) tool(c, t, tray(i, K.length)); });
  if (S.g === 'g1' && S.put.length === 4 && !(HS() && S.jobs.length < 4)) { JK.forEach((j, i) => { if (S.jobs.includes(j)) W.tag(job(i), `${PART[j].n}: ${PART[j].job}`, false, MAIN); else if (!h('j' + i)) W.tag(job(i), PART[j].job); }); if (d && d.n[0] === 'j') W.tag({ ...job(0), w: 200, x: d.x, y: d.y }, PART[JK[+d.n[1]]].job, true); }
  if (k) { if (quizOn()) naked(c, v.f); else finWin(c, v.f, k); eyeWin(c, v.e, k); if (cur() && aimed()) { const t = track(), p = fKnob(); box(c, t.x - 6, t.y - 5, t.w + 12, 10, 5, 'rgba(255,255,255,.55)'); W.knob(p, h('foc')); } }
  if (quizOn()) { const a = ans(); if (S.flip === Q.ok) W.tag(a, Q.a[Q.ok - 1], false, MAIN); else { dash(c, a, d && d.n[0] === 'q' && on(d, a)); Q.a.forEach((t, i) => { if (!h('q' + i)) W.tag(opt(i), t); }); if (d && d.n[0] === 'q') W.tag({ ...opt(0), x: d.x, y: d.y }, Q.a[+d.n[1]], true); } }
  if (rec()) { TK.forEach((t, i) => { const p = photo(i), z = slot(i); clipO(c, p, '#05070E'); const im = photoImg(t, p.r); c.drawImage(im, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); rim(c, p); if (S.feat.includes(i)) W.tag(z, FEAT[i], false, MAIN); else dash(c, z, d && d.n[0] === 'f' && on(d, z)); }); FK.forEach((f, j) => { if (!S.feat.includes(f) && !h('f' + j)) W.tag(fcard(j), FEAT[f]); }); if (d && d.n[0] === 'f') W.tag({ ...fcard(0), x: d.x, y: d.y }, FEAT[FK[+d.n[1]]], true); }
  if (d && d.n[0] === 't' && d.n !== 'tube') tool(c, K[+d.n[1]], { x: d.x, y: d.y, r: 48 }, true);
}
const shots = {}; function photoImg(k, r) { const z = Math.round(r * 2 * W.d), o = shots[k]; if (o && o.width === z) return o; bk = ''; const e = document.createElement('canvas'); e.width = e.height = z; e.getContext('2d').drawImage(eyeImg(k, r, 0), z * (1 - PAD) / 2, z * (1 - PAD) / 2, z * PAD, z * PAD); bk = ''; return (shots[k] = e); }

/* ───────── 끌기 ───────── */
const on = (d, a) => Math.abs(d.x - a.x) < a.w / 2 + 10 && Math.abs(d.y - a.y) < a.h * .85;
function pick(x, y) { const p = pickT(x, y); if (p || rec()) return p; const q = lay(); return x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h ? { n: 'view', x, y, yaw, pit } : null; }
function pickT(x, y) {
  const bx = (n, o) => (Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.h / 2 + 5 ? { n, x: o.x, y: o.y } : null), cir = (n, o, r) => (Math.hypot(x - o.x, y - o.y) < r ? { n, x: o.x, y: o.y } : null), K = kitOf(); let r;
  for (let i = 0; i < K.length; i++) if (!S.put.includes(K[i]) && (r = cir('t' + i, tray(i, K.length), 54))) return r;
  if (S.g === 'g1' && S.put.length === 4) for (const i of [0, 1, 2, 3]) if (!S.jobs.includes(JK[i]) && (r = bx('j' + i, job(i)))) return r;
  if (cur()) return aimed() ? cir('foc', fKnob(), 46) : cir('tube', tip(), 50); if (quizOn() && S.flip !== Q.ok) for (const i of [0, 1, 2]) if ((r = bx('q' + i, opt(i)))) return r;
  if (rec()) for (const j of [0, 1, 2, 3]) if (!S.feat.includes(FK[j]) && (r = bx('f' + j, fcard(j)))) return r; return null;
}
function move(d) { if (d.n === 'view') { yaw = clamp(d.yaw - (d.px - d.x0) * .2, -35, 35); pit = clamp(d.pit + (d.py - d.y0) * .2, 5, 38); } else if (d.n === 'tube') { scope(); SC.plane.constant = -Math.sin(dec() * D) * 1.8; const o = SP.ray(d.x, d.y, SC.plane); if (!o) return; const a = Math.atan2(o.y * Math.cos(TILT) - o.z * Math.sin(TILT), o.x) / D; S.a = clamp(a < -90 ? 180 : a, 12, 168); } else if (d.n === 'foc') { const t = track(); S.f = clamp((d.x - t.x) / t.w, 0, 1); } }
function settle() {
  const k = cur(); if (!k) return; const t = TG[k]; if (!aimed()) { if (Math.abs(S.a - t.T) < 2.5) { S.a = t.T; S.A = [...S.A, k]; sound.chime(); if (Math.abs(S.f - t.F) < .2) S.f = t.F > .5 ? t.F - .45 : t.F + .45; } }
  else if (Math.abs(S.f - t.F) < .035) { S.f = t.F; S.F = [...S.F, k]; sound.chime(); if (!rec()) shell.bubble(wins().e.x, wins().e.y + wins().e.r + 10, '찰칵! 사진을 찍었어요', 1800); talk(); }
}
function drop(d, cancel) {
  const n = d.n; if (n === 'view') return; if (n === 'tube' || n === 'foc') { settle(); return void push(); } if (cancel) return void sound.softLow(); const i = +n[1];
  if (n[0] === 't') return place(i, d); if (n[0] === 'j') { const p = Object.keys(PART).map((k) => [k, Math.hypot(d.x - spot(k).x, d.y - spot(k).y)]).sort((a, b) => a[1] - b[1])[0]; return p[1] < 70 ? doJob(i, p[0]) : void sound.softLow(); }
  if (n[0] === 'q') return on(d, ans()) || d.px === undefined || Math.hypot(d.px - d.x0, d.py - d.y0) < 6 ? answer(i) : void sound.softLow(); const s = [0, 1, 2, 3].findIndex((j) => on(d, slot(j)) || Math.hypot(d.x - photo(j).x, d.y - photo(j).y) < photo(j).r); return s < 0 ? void sound.softLow() : feature(i, s);
}
function place(i, d) {
  const k = kitOf()[i], p = PART[k] ? spot(k) : k === 'cap' ? finFront() : front(); if (d && Math.hypot(d.x - p.x, d.y - p.y) > (PART[k] ? 58 : 66)) { sound.softLow(); if (PART[k] && Object.keys(PART).some((o) => o !== k && !S.put.includes(o) && Math.hypot(d.x - spot(o).x, d.y - spot(o).y) < 44)) shell.bubble(d.x, d.y - 60, '모양이 같은 자리를 찾아보세요', 1800); return; }
  if (k === 'sun') { S.sg++; S.miss++; sound.off(); shell.bubble(tray(0, 2).x + 60, tray(0, 2).y - 76, '선글라스로는 태양 빛을 막지 못해요. 눈을 크게 다쳐요', 2800); return void push(); }
  if (k === 'cap') S.cap = true; else if (k === 'fil') { S.fil = true; shell.clearBubbles(); } else { S.put = [...S.put, k]; } sound.tock(); if (S.put.length === 4 && S.g === 'g1') sound.chime(); push();
}
function doJob(i, k) { const j = JK[i]; if (j === k) { S.jobs = [...S.jobs, j]; shell.clearBubbles(); sound.tock(); if (S.jobs.length === 4) sound.chime(); talk(); } else { S.miss++; sound.off(); shell.bubble(spot(k).x, spot(k).y - 70, `여기는 ${PART[k].n}예요. 하는 일을 다시 떠올려요`, 2200); } push(); }
function answer(i) { S.flip = i + 1; S.n++; if (S.flip === Q.ok) { shell.clearBubbles(); sound.chime(); talk(); } else { S.miss++; sound.off(); shell.bubble(ans().x, ans().y - 10, '두 창에서 달의 밝은 쪽이 어디인지 견주어 보세요', 2400); } push(); }
function feature(j, s) { const f = FK[j]; if (S.feat.includes(s)) return void sound.softLow(); if (f === s) { S.feat = [...S.feat, s]; shell.clearBubbles(); sound.tock(); if (S.feat.length === 4) sound.chime(); talk(); } else { S.miss++; sound.off(); shell.bubble(slot(s).x, slot(s).y - 20, '사진을 자세히 살펴보세요', 1800); } push(); }
function key() {
  const K = kitOf(), i = K.findIndex((k) => !S.put.includes(k)); if (K.length === 2) return place(S.sg ? 1 : 0); if (i >= 0) return place(i); if (S.g === 'g1') { const j = JK.findIndex((k) => !S.jobs.includes(k)); if (j >= 0) doJob(j, JK[j]); return; }
  if (cur()) { if (aimed()) S.f = TG[cur()].F; else S.a = TG[cur()].T; settle(); return push(); } if (quizOn() && S.flip !== Q.ok) return answer(S.n % 3); if (rec()) { const j = FK.findIndex((k) => !S.feat.includes(k)); if (j >= 0) feature(j, FK[j]); }
}
W.onSize = () => { if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, SP, view: () => [yaw, pit], body, PK, JK, FK, TG, pos: { scope, tray, spot, finFront, front, tip, fKnob, job, opt, ans, fcard, slot, wins } };   // 자동 점검용
