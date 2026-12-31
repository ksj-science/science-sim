// 지구 자전과 겉보기 운동 — ① 회전목마 ② 우주에서 본 지구 ③ 천구 ④ 우리나라 밤하늘 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { INK, SUB, MAIN } from '../../lib/heat-world.js';
import '../../lib/stage-icons.js';
import { SkyWorld, CONS, STARS, enu } from '../../lib/sky-world.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const TAU = Math.PI * 2, D = Math.PI / 180, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new SkyWorld(cv); W.deskWide = .74; W.deskTall = .74; W.size();
const L0 = 2.5;                                    // 0시간일 때의 항성시(시)
const DIR = [['north', '북', 0], ['east', '동', 90], ['south', '남', 180], ['west', '서', 270]], TILES = [['right', '오른쪽으로'], ['left', '왼쪽으로'], ['eq', '그대로']], TILES2 = [['right', '동 → 서'], ['left', '서 → 동'], ['eq', '그대로']];
const deg = (h) => Math.round(h * 10) / 10 * 15, R1 = (v) => (Math.round(v * 10) / 10).toFixed(1), norm = (a) => ((a % 360) + 360) % 360, dA = (a) => norm(a + 180) - 180;

/* ───────── 상태 ───────── */
const fresh = () => ({ g: 'g1', ride: 0, rideMax: 0, rd: 0, rdT: 0, put: {}, putT: 0, h: 0, hMax: 0, sd: 0, sdT: 0, back: 0, day: 0, dayMax: 0, cam: 228, pole: false, poleT: 0, az: 180, sky: 0, shot: {}, m: {}, mT: 0 });
let S = fresh(), spoken = '', vis = {}, flash = 0, wait = 0, tilt = 0, thumbs = {}, say2 = false;
const PUT = ['북', '동', '남', '서'], placed = () => PUT.every((_, i) => S.put[i]), shots = () => DIR.every((d) => S.shot[d[0]]), matched = () => DIR.every((_, i) => S.m[i]);

/* ───────── 자리 ───────── */
const two = () => {   // 왼쪽(위) 둥근 그림 + 오른쪽(아래) 창 + 빈칸·보기
  const t = W.tall, w = W.W, h = W.H, y0 = W.top + 4; if (t) { const R = Math.min(w * .4, (h - y0) * .23), wy = y0 + R * 2 + 22, wh = (h - y0) * .21; return { x: w / 2, y: y0 + R, R, b: { x: w * .07, y: wy, w: w * .86, h: wh }, slot: { x: w * .5, y: wy + wh + 80 }, ty: h - 78, tx: w * .5, r: 34 }; }
  const R = Math.min(w * .235, (h - y0 - 34) / 2), wh = (h - y0) * .48; return { x: w * .27, y: y0 + R + 4, R, b: { x: w * .545, y: y0 + 4, w: w * .425, h: wh }, slot: { x: w * .7575, y: y0 + wh + 58 + Math.max(32, 40 * W.k) }, ty: h - 86, tx: w * .7575, r: Math.max(32, 40 * W.k) };
};
const tile = (i) => { const q = two(); return { x: q.tx + ([1, 0, 2][i] - 1) * (W.tall ? 150 : 150 * Math.max(.85, W.k)), y: q.ty }; };
const rim = (r, a) => { const q = two(); return { x: q.x + q.R * r * Math.cos(a * D), y: q.y - q.R * r * Math.sin(a * D) }; };
const RH = .62, EH = .42, KH = .6, rideKnob = () => rim(RH, S.ride - 90), earthKnob = () => rim(KH, S.h * 15 - 90);
const sideEarth = () => { const t = W.tall, R = Math.min(W.W * (t ? .3 : .2), (W.H - W.top) * .37); return { x: W.W * (t ? .5 : .4), y: W.top + (W.H - W.top) * (t ? .4 : .48), R }; };
const kor = () => { const e = sideEarth(); return { x: e.x, y: e.y - e.R * Math.sin((37.5 - 12) * D) }; };
const cardSlot = (i) => { const p = kor(), d = 84 * Math.max(.85, W.k); return { x: p.x + [0, d, 0, -d][i], y: p.y + [-d, 0, d, 0][i] }; }, ORD = [2, 0, 3, 1];
const cardHome = (i) => { const n = ORD.indexOf(i), r = 88 * Math.max(.85, W.k); return W.tall ? { x: W.W * .5 + (n - 1.5) * r * 1.2, y: W.H - 120 } : { x: W.W * .72 + (n % 2) * r * 1.3, y: W.top + (W.H - W.top) * .36 + (n >> 1) * r * 1.3 }; };
const dialT = () => { const t = W.tall; return S.g === 'g3' ? (t ? { x: W.W * .5, y: W.H - 150, r: 84 } : { x: W.W * .83, y: W.top + (W.H - W.top) * .56, r: 98 * Math.max(.85, W.k) }) : { x: W.W - (t ? 108 : 150 * W.k), y: W.H - (t ? 126 : 100 * W.k), r: t ? 66 : 70 * W.k }; };
const dialC = () => { const t = W.tall; return { x: t ? 108 : 150 * W.k, y: W.H - (t ? 126 : 100 * W.k), r: t ? 66 : 70 * W.k }; };
const ball = () => { const t = W.tall, R = Math.min(W.W * (t ? .42 : .27), (W.H - W.top - (t ? 270 : 60)) / 2); return { x: W.W * (t ? .5 : .4), y: W.top + 6 + R, R }; };
const see = (p) => { const e = 18 * D, a = S.cam * D, q = ball(), sa = Math.sin(a), ca = Math.cos(a), f = p[0] * sa + p[1] * ca; return { x: q.x + (p[0] * ca - p[1] * sa) * q.R, y: q.y - (f * Math.sin(e) + p[2] * Math.cos(e)) * q.R, z: p[2] * Math.sin(e) - f * Math.cos(e) }; };
const NP = [0, Math.cos(37.5 * D), Math.sin(37.5 * D)], poleAt = () => see(NP), flagHome = () => (W.tall ? { x: W.W * .5, y: W.H - 130 } : { x: W.W * .83, y: W.top + (W.H - W.top) * .5 });
const frame = (i) => { const a = dialC(), b = dialT(), x0 = a.x + a.r + 34, w = (b.x - b.r - 34 - x0) / 4, fw = Math.min(w - 10, 190 * W.k), fh = Math.min(fw * .72, W.H - W.ty - 62); return { x: x0 + w * (i + .5), y: W.ty + (W.H - W.ty) * .5 + 18, w: fw, h: fh }; };
const MO = [2, 3, 0, 1], quad = (i, row) => { const t = W.tall, n = t ? 2 : 4, w = Math.min(W.W * .94 / n - 18, t ? 330 : 290 * W.k), h = t ? Math.min(w * .56, (W.H - W.top - 170) / 4 - 14) : Math.min(w * .72, (W.H - W.top - 120) / 2), x = W.W / 2 + (i % n - (n - 1) / 2) * (w + 18), y = W.top + 10 + h / 2 + (t ? (Math.floor(i / 2) + row * 2) * (h + 14) + row * 74 : row * (h + 66)); return { x, y, w, h }; };
const mSlot = (i) => quad(i, 0), mHome = (i) => quad(MO.indexOf(i), 1);

/* ───────── 틀 ───────── */
let shell;
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (f, t, x) => kit.hint(f, t, x), look = (f, text) => ({ target: '#scene', point: kit.at(f), action: 'look', text }), nextPut = () => ORD.find((i) => !S.put[i]) ?? 0;
const dirHint = (i) => () => (S.az !== DIR[i][2] ? H(() => W.dialKnob(dialC(), S.az), () => W.dialKnob(dialC(), DIR[i][2]), `왼쪽 나침반의 노란 손잡이를 ‘${DIR[i][1]}’에 맞춰요`) : H(() => W.dialKnob(dialT(), S.sky * 15), () => W.dialKnob(dialT(), 48), '오른쪽 시계의 노란 손잡이를 시계 방향으로 돌려요'));
const MISSIONS = [
  { id: 'ride', tab: 'g1', label: '회전목마', text: '노란 손잡이를 끌어, 회전목마를 화살표 방향으로 한 바퀴 돌려 보세요', ok: () => S.rideMax >= 359, hint: () => H(rideKnob, () => rim(RH, S.ride - 30), '화살표 방향으로 둥글게 끌어요') },
  { id: 'rideDir', tab: 'g1', label: '나무방향', text: '회전목마가 돌 때, ‘내가 본 바깥’의 나무는 어느 쪽으로 움직이는 것처럼 보이나요?', ok: () => S.rd === 1, hint: () => H(() => two().slot, () => two().slot, '회전목마를 다시 돌려 창밖을 보고, 알맞은 것을 이 칸에 놓아요') },
  { id: 'place', tab: 'g2', label: '방향정하기', text: '우리나라 둘레의 네 칸에 동·서·남·북 카드를 끌어 놓아 보세요', ok: placed, hint: () => H(() => cardHome(nextPut()), () => kor(), '카드를 빨간 점 둘레의 알맞은 칸으로 끌어요. 북극은 어느 쪽일까요?') },
  { id: 'spin', tab: 'g2', label: '지구돌리기', text: '노란 손잡이를 끌어, 지구를 화살표 방향으로 6시간 돌려 보세요', ok: () => S.hMax >= 6, hint: () => H(earthKnob, () => rim(KH, S.h * 15 - 30), '화살표 방향으로 둥글게 끌어요') },
  { id: 'skyDir', tab: 'g2', label: '별자리방향', text: '지구가 도는 동안, 남쪽 하늘의 별자리는 어느 쪽으로 움직이는 것처럼 보이나요?', ok: () => S.sd === 1, hint: () => H(() => two().slot, () => two().slot, '지구를 다시 돌려 하늘을 보고, 알맞은 것을 이 칸에 놓아요') },
  { id: 'cwSense', tab: 'g2', label: '반대자전', text: '만약 지구가 거꾸로 돈다면? 반대쪽으로 3시간 돌려 보세요', ok: () => S.back >= 3, hint: () => H(earthKnob, () => rim(KH, S.h * 15 - 150), '이번에는 시계 방향으로 끌어요') },
  { id: 'sphere', tab: 'g3', label: '천구관찰', text: '시계 손잡이를 돌려 시간을 보내 보세요. 천구의 별은 어떻게 움직이나요?', ok: () => S.dayMax >= 6, hint: () => H(() => W.dialKnob(dialT(), S.day * 15), () => W.dialKnob(dialT(), S.day * 15 + 80), '노란 손잡이를 시계 방향으로 둥글게 끌어요') },
  { id: 'fullDay', tab: 'g3', label: '한바퀴', text: '하루(24시간)가 될 때까지 계속 돌려 보세요. 몇 도를 돌았나요?', ok: () => S.dayMax >= 24, hint: () => H(() => W.dialKnob(dialT(), S.day * 15), () => W.dialKnob(dialT(), S.day * 15 + 80), '24시간이 될 때까지 이어서 돌려요') },
  { id: 'pole', tab: 'g3', label: '회전중심', text: '별들은 어디를 중심으로 돌았나요? 깃발을 끌어 그곳에 꽂아 보세요', ok: () => S.pole, hint: () => look(flagHome, '별이 지나간 동그라미들의 가운데를 찾아 깃발을 꽂아요') },
  ...DIR.map(([id, n], i) => ({ id, tab: 'g4', label: n + '쪽하늘', text: `나침반을 ${n}쪽에 맞추고, 시계를 3시간 돌려 별이 지나간 자리를 찍어 보세요`, ok: () => !!S.shot[id], hint: dirHint(i) })),
  { id: 'match', tab: 'g4', label: '사진맞추기', text: '다른 시각에 찍은 사진이에요. 어느 쪽 하늘인지 찾아 끌어 놓아 보세요', ok: matched, hint: () => look(() => mHome(MO.find((i) => !S.m[i]) ?? 0), '화살표를 보고 별이 움직인 방향이 맞는 칸으로 끌어요') },
];
const GROUPS = [{ id: 'g1', tab: '1 회전목마', name: '회전목마' }, { id: 'g2', tab: '2 지구', name: '지구 돌리기' }, { id: 'g3', tab: '3 천구', name: '천구' }, { id: 'g4', tab: '4 밤하늘', name: '우리나라 밤하늘' }];
shell = new StageShell({
  unit: '22-1-7-2-01', title: '지구 자전과 겉보기 운동', version: 2, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 천구시간: `${R1(S.dayMax)}시간`, 본하늘: DIR.filter((d) => S.shot[d[0]]).map((d) => d[1]).join('') || '-', 방향카드: S.putT ? `${S.putT}번에` : '-' }), snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
const near4 = () => DIR[Math.round(norm(S.az) / 90) % 4];
function push() {
  if (!shell.locked) window.SimBridge.setState({ tab: ['ride', 'earth', 'sphere', 'sky'][G.indexOf(S.g)], rideTurn: Math.round(S.ride), dirPlaced: PUT.map((n, i) => (S.put[i] ? n : '')).join(), dirPlacedDone: placed(), earthHours: +R1(S.h), rotateSense: S.g === 'g2' && S.sd === 1 && S.back > 0 ? 'cw' : 'ccw', hours: +R1(S.g === 'g4' ? S.sky : S.day), poleFlag: S.pole, viewDir: near4()[1], viewAz: Math.round(S.az), viewedDirs: DIR.filter((d) => S.shot[d[0]]).map((d) => d[1]).join(), photoTries: S.mT, latitude: '우리나라' });
  shell.check();
}
const KEYS = { g1: ['ride', 'rideMax', 'rd'], g2: ['put', 'h', 'hMax', 'sd', 'back'], g3: ['day', 'dayMax', 'cam', 'pole'], g4: ['az', 'sky', 'shot', 'm'] };
function go(g) { kit.end_(true); if (shell.groupDone(g)) { const f = fresh(); KEYS[g].forEach((k) => { S[k] = f[k]; }); } S.g = g; enter(); }
function enter() { spoken = ''; say2 = false; W.setMode(S.g === 'g1' ? 'day' : 'night'); vis = { ride: S.ride, h: S.h, day: S.day, az: S.az, sky: S.sky }; tilt = placed() ? 1 : 0; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.rd === 1) return say('g1', '나무는 가만히 있는데 <b>반대쪽으로 움직이는 것처럼</b> 보여요. 내가 돌고 있기 때문이에요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.back >= 3) return say2 ? say('g2b', '그래서 별은 <b>동쪽에서 서쪽</b>으로 움직이는 것처럼 보여요. 이것을 별의 <b>겉보기 운동</b>이라고 해요', '다음', () => go('g3')) : say('g2', '북극 위에서 보면, 지구는 <b>자전축</b>을 중심으로 하루에 한 바퀴 <b>시계 반대 방향(서쪽 → 동쪽)</b>으로 자전해요', '그래서?', () => { say2 = true; talk(); });
  if (S.g === 'g3' && S.pole) return say('g3', '별은 <b>천구의 북극</b>을 중심으로 하루에 한 바퀴, 한 시간에 15°씩 돌아요(<b>일주 운동</b>)', '다음', () => go('g4'));
  if (S.g === 'g4' && matched()) return say('g4', '북쪽 하늘의 별은 <b>북극성을 중심으로 시계 반대 방향</b>, 남쪽 하늘의 별은 <b>동쪽에서 서쪽</b>으로 움직여 보여요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 매 프레임 ───────── */
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, f = Math.min(1, dt * 12); kit.begin(); if (kit.d && shell.locked) kit.end_(true);
  for (const k of ['ride', 'h', 'day', 'sky']) vis[k] += (S[k] - vis[k]) * f; vis.az = norm(vis.az + dA(S.az - vis.az) * f); flash = Math.max(0, flash - dt * 2.4), wait = Math.max(0, wait - dt); tilt = clamp(tilt + (placed() ? dt / 1.1 : -1), 0, 1);
  ({ g1, g2, g3, g4 })[S.g](V, kit.d); kit.end(); W.V = V;
};
function tiles(V, d, T, val, ask) {   // 빈칸 + 보기 셋
  if (HS() && val !== 1) return; const q = two(), r = q.r; kit.label('ask', q.slot.x, q.slot.y - r - 42, 'name', ask); if (val === 1) V.tools.push({ ...q.slot, art: T[0][0], r, fixed: true }); else V.rings.push({ ...q.slot, r, hot: d && d.n[0] === 't' && kit.near(d.x, d.y, q.slot, r * 1.6) });
  if (val === 1) kit.label('ans', q.slot.x + (W.tall ? 100 : 104), q.slot.y - 14, 'name', T[0][1]);
  else T.forEach((t, i) => { const h = kit.held('t' + i), p = h ? d : tile(i); V.tools.push({ x: p.x, y: p.y, art: t[0], r, held: h }); if (!h) kit.label('tl' + i, p.x, p.y + r + 8, 'name', t[1]); });
}

/* ① 회전목마 */
const THINGS = [[-90, 'pine'], [-52, 'house'], [-14, 'tree'], [26, 'lamp'], [62, 'tent'], [104, 'pine'], [142, 'tree'], [180, 'slide'], [222, 'lamp']];
function thing(c, n, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); const R = (f, ...a) => { c.fillStyle = f; c.fillRect(...a); }, P = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.fill(); }, O = (f, a, b, r) => { c.fillStyle = f; c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); };
  if (n === 'tree') { R('#7A5A3A', -5, -34, 10, 34); O('#4E8F4A', 0, -58, 28); O('#5FA35A', -16, -46, 17); O('#5FA35A', 16, -48, 17); }
  if (n === 'pine') { R('#7A5A3A', -5, -18, 10, 18); P('#2F6F4F', [-30, -16], [30, -16], [0, -58]); P('#3A8060', [-24, -42], [24, -42], [0, -84]); }
  if (n === 'house') { R('#F3E3C3', -32, -42, 64, 42); P('#B9543A', [-42, -40], [42, -40], [0, -76]); R('#7A5A3A', -8, -24, 16, 24); }
  if (n === 'lamp') { R('#54655D', -3, -70, 6, 70); O('#FFF3C4', 0, -76, 11); }
  if (n === 'tent') { P('#7A5AA8', [-40, 0], [40, 0], [0, -66]); P('#E8DDF5', [-11, 0], [11, 0], [0, -48]); }
  if (n === 'slide') { R('#54655D', -30, -56, 5, 56); R('#54655D', -14, -56, 5, 56); P('#D9713C', [-32, -58], [-8, -58], [38, -4], [26, -4]); }
  c.restore();
}
function g1(V, d) {
  const q = two(), a = vis.ride - 90, ok = S.rideMax >= 359;
  V.back = (c) => {
    c.fillStyle = '#B9D3AC'; c.beginPath(); c.arc(q.x, q.y, q.R, 0, TAU); c.fill(); c.fillStyle = '#E9DCC0'; c.beginPath(); c.arc(q.x, q.y, q.R * .66, 0, TAU); c.fill(); THINGS.forEach(([t, n]) => { const p = rim(.84, t); thing(c, n, p.x, p.y + 16 * W.k, .62 * q.R / 280); });
    c.fillStyle = '#C9574A'; c.beginPath(); c.arc(q.x, q.y, q.R * .58, 0, TAU); c.fill(); c.fillStyle = '#F6E7C8'; for (let i = 0; i < 8; i++) { const t = -(a + i * 45) * D; c.beginPath(); c.moveTo(q.x, q.y); c.arc(q.x, q.y, q.R * .56, t - .19, t + .19); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); const m = rim(.44, a); c.moveTo(m.x, m.y); c.arc(m.x, m.y, q.R * .5, -(a + 40) * D, -(a - 40) * D); c.fill();
    for (let i = 0; i < 8; i++) { const p = rim(i ? .44 : .4, a + i * 45), r = Math.max(i ? 8 : 17, q.R * (i ? .05 : .075)); c.fillStyle = i ? '#fff' : '#C2412D'; c.strokeStyle = INK; c.lineWidth = i ? 2 : 3; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.stroke(); } { const p = rim(.4, a); c.font = W.font(20, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('나', p.x, p.y + 1); } c.fillStyle = INK; c.beginPath(); c.arc(q.x, q.y, 9, 0, TAU); c.fill();
    W.spin(q.x, q.y, q.R * .27, 20, 150, INK, 6);
    const b = q.b, gy = b.y + b.h * .74; c.fillStyle = INK; c.beginPath(); c.roundRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16, 26); c.fill(); c.save(); c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 18); c.clip(); c.fillStyle = '#CFE6EE'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = '#A9C79A'; c.fillRect(b.x, gy, b.w, b.h);
    THINGS.forEach(([t, n]) => { const x = b.x + b.w / 2 - dA(t - a) * b.w / 92; if (x > b.x - 130 && x < b.x + b.w + 130) thing(c, n, x, gy + 12, b.h / 165); });
    c.fillStyle = '#C9574A'; c.fillRect(b.x, b.y + b.h - 26, b.w, 26); c.fillStyle = '#E3B25C'; c.fillRect(b.x, b.y + b.h - 32, b.w, 7); c.restore();
  };
  V.front = () => { if (S.rd !== 1) W.knob(rideKnob(), kit.held('ride')); };
  kit.label('w', q.b.x + q.b.w / 2, q.b.y + 10, 'name', '내가 본 바깥'); if (!ok) kit.label('n', q.b.x + q.b.w / 2, q.b.y + q.b.h + 24, 'pill', `${Math.round(Math.min(360, S.rideMax))}° / 360°`);
  if (ok) tiles(V, d, TILES, S.rd, '나무는 어느 쪽으로 움직여 보이나요?'); kit.note(W.tall || ok ? '' : '왼쪽 그림은 위에서 내려다본 모습이에요.');
}

/* ② 우주에서 본 지구 */
const BELT = ['ori', 'leo', 'vir', 'sco', 'aql', 'peg', 'gem', 'psc'];
function g2(V, d) {
  const e = tilt * tilt * (3 - 2 * tilt), A = sideEarth(), q = two(), x = A.x + (q.x - A.x) * e, y = A.y + (q.y - A.y) * e, R = A.R + (q.R * EH - A.R) * e, el = 12 + 78 * e, on = tilt >= 1; let K = kor();
  V.back = (c) => {
    if (e > .6) { c.globalAlpha = (e - .6) / .4; c.strokeStyle = 'rgba(160,190,240,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, q.R, 0, TAU); c.stroke(); c.fillStyle = 'rgba(120,150,210,.10)'; c.beginPath(); c.arc(x, y, q.R, 0, TAU); c.arc(x, y, q.R * .54, 0, TAU, true); c.fill();
      const P = (s) => rim(.78 - s.dec / 45 * .2, (s.a / D) - L0 * 15 - 90); c.fillStyle = 'rgba(255,255,255,.6)'; STARS.forEach((s) => { if (!s.con && Math.abs(s.dec) < 42) { const p = P(s); c.fillRect(p.x, p.y, 2, 2); } });
      CONS.forEach((k) => { if (!BELT.includes(k.id)) return; c.strokeStyle = 'rgba(150,185,240,.8)'; c.lineWidth = 1.6; c.beginPath(); k.lines.forEach(([i, j]) => { const a = P(k.s[i]), b = P(k.s[j]); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }); c.stroke(); c.fillStyle = '#fff'; for (const i in k.s) { const a = P(k.s[i]); c.beginPath(); c.arc(a.x, a.y, 1 + k.s[i].m * 2, 0, TAU); c.fill(); } });
      CONS.forEach((k) => { if (BELT.includes(k.id) && k.id !== 'psc') { const p = P(k.c); W.text(k.name, p.x, p.y + 16, 15, '#CFE0FF', 'center', 600); } }); c.globalAlpha = 1; }
    if (e < .4) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - R * 1.16); c.lineTo(x, y + R * 1.16); c.stroke(); }
    K = W.globe(x, y, R, el, vis.h * 15);
    if (on) { const a = vis.h * 15 - 90, u = (t, r) => ({ x: K.x + Math.cos(t * D) * r, y: K.y - Math.sin(t * D) * r }); W.spin(x, y, R * .3, 20, 150, '#fff', 5); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); const E = u(a + 90, 32), F = u(a - 90, 32); W.text('동', E.x, E.y, 18, '#fff'); W.text('서', F.x, F.y, 18, '#fff'); }
    c.fillStyle = '#E4432B'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(K.x, K.y, 9, 0, TAU); c.fill(); c.stroke();
    if (on) { const b = q.b; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10, 22); c.fill(); W.sky(b, { az: 180, lst: L0 + vis.h, fill: true, round: 18, names: true, marks: true, ground: 44, only: BELT, nameTop: 54 }); }
  };
  V.front = () => {
    if (!on) { const p = kor(); PUT.forEach((n, i) => { const s = cardSlot(i), r = 29 * Math.max(.9, W.k); if (S.put[i]) { if (e < .3) W.card({ ...s, r, done: true }, n); return; } W.ring({ ...s, r, hot: d && d.n[0] === 'c' && kit.near(d.x, d.y, s, 44) }); }); if (!placed()) ORD.forEach((i) => { if (S.put[i]) return; const h = kit.held('c' + i), s = h ? d : cardHome(i); W.card({ x: s.x, y: s.y, held: h, r: 34 * Math.max(.9, W.k) }, PUT[i]); }); }
    else if (S.back < 3) W.knob(earthKnob(), kit.held('earth'));
  };
  if (!on) { if (e < .2) { kit.label('np', x + 58, y - R * 1.16 - 8, 'name', '북극'); kit.label('ko', kor().x + 80, kor().y + 34, 'name', '우리나라'); } kit.note('지구를 옆에서 본 모습이에요.'); return; }
  kit.label('w', q.b.x + q.b.w / 2, q.b.y + 10, 'name', '우리나라에서 본 남쪽 하늘');
  const cw = S.sd === 1; if (S.hMax >= 6) tiles(V, S.back >= 3 || !cw ? d : null, TILES2, S.sd, cw ? '실제 지구에서 별자리는' : '남쪽 하늘의 별자리는'); else kit.label('n', q.b.x + q.b.w / 2, q.b.y + q.b.h + 24, 'pill', `${R1(S.h)}시간 · ${deg(S.h)}°`);
  if (cw) kit.label('n', q.tx, q.ty - 30, 'pill', S.back > 0 ? `거꾸로 ${R1(S.back)}시간: 별도 거꾸로!` : '이제 거꾸로 돌려 보세요');
  kit.note(cw && S.back > 0 ? '지구는 실제로는 이렇게 돌지 않아요.' : W.tall || (S.hMax >= 6 && !cw) ? '' : '북극 위에서 내려다본 모습이에요. 크기와 거리는 실제와 달라요.');
}

/* ③ 천구 */
const BRIGHT = STARS.filter((s) => s.con === 'polaris' || (!s.con && s.dec > 62) || (s.con && s.m > .6 && ['ori', 'uma', 'cas', 'leo', 'sco', 'peg', 'gem', 'cma', 'aql', 'vir'].includes(s.con)));
function g3(V, d) {
  const q = ball(), lst = L0 + vis.day, tr = Math.min(24, vis.day), done = S.dayMax >= 24;
  V.back = (c) => {
    const g = c.createRadialGradient(q.x - q.R * .3, q.y - q.R * .3, q.R * .1, q.x, q.y, q.R); g.addColorStop(0, 'rgba(120,160,230,.26)'); g.addColorStop(1, 'rgba(60,95,170,.30)'); c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, q.R, 0, TAU); c.fill(); c.strokeStyle = 'rgba(200,220,255,.7)'; c.lineWidth = 2.5; c.stroke();
    const half = (front) => {
      if (tr > .05) { c.beginPath(); const n = Math.max(2, Math.ceil(tr / .35)); for (const s of BRIGHT) { if (s.con === 'polaris') continue; let on = false; for (let i = 0; i <= n; i++) { const p = see(enu(s, lst - tr * (1 - i / n))); if ((p.z >= 0) === front) { on ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); on = true; } else { if (on) c.lineTo(p.x, p.y); on = false; } } } c.strokeStyle = front ? 'rgba(255,236,180,.62)' : 'rgba(255,236,180,.22)'; c.lineWidth = front ? 2 : 1.5; c.stroke(); }
      c.strokeStyle = front ? 'rgba(170,200,250,.9)' : 'rgba(170,200,250,.35)'; c.lineWidth = 1.8; c.beginPath(); CONS.forEach((k) => { if (!BRIGHT.some((s) => s.con === k.id)) return; k.lines.forEach(([i, j]) => { const a = see(enu(k.s[i], lst)), b = see(enu(k.s[j], lst)); if ((a.z + b.z >= 0) === front) { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); } }); }); c.stroke();
      c.fillStyle = front ? '#fff' : 'rgba(255,255,255,.45)'; for (const s of BRIGHT) { const p = see(enu(s, lst)); if ((p.z >= 0) === front) { c.beginPath(); c.arc(p.x, p.y, 1.5 + s.m * 2.4, 0, TAU); c.fill(); } }
      if (front) CONS.forEach((k) => { if (!['ori', 'uma', 'cas', 'leo', 'peg', 'sco'].includes(k.id)) return; const p = see(enu(k.c, lst)); if (p.z > .15 && !PUT.some((_, i) => { const a = see([Math.sin(i * 90 * D) * .86, Math.cos(i * 90 * D) * .86, 0]); return Math.abs(a.x - p.x) < 62 && Math.abs(a.y - p.y - 20) < 24; })) W.text(k.name, p.x, p.y + 20, 15, '#CFE0FF', 'center', 600); });
    };
    half(false);
    c.fillStyle = 'rgba(127,176,105,.72)'; c.beginPath(); for (let i = 0; i < 72; i++) { const p = see([Math.sin(i * 5 * D) * .99, Math.cos(i * 5 * D) * .99, 0]); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.closePath(); c.fill(); c.strokeStyle = '#CFE6BF'; c.lineWidth = 2; c.stroke();
    PUT.forEach((n, i) => { const p = see([Math.sin(i * 90 * D) * .86, Math.cos(i * 90 * D) * .86, 0]); W.text(n, p.x, p.y, 20, '#fff'); });
    const o = see([0, 0, 0]), s = q.R / 260; c.fillStyle = '#E4432B'; c.beginPath(); c.arc(o.x, o.y - 37 * s, 6 * s, 0, TAU); c.fill(); c.beginPath(); c.roundRect(o.x - 6.5 * s, o.y - 30 * s, 13 * s, 17 * s, 5 * s); c.fill(); c.strokeStyle = '#E4432B'; c.lineCap = 'round'; for (const k of [-1, 1]) { c.lineWidth = 4 * s; c.beginPath(); c.moveTo(o.x + k * 5 * s, o.y - 27 * s); c.lineTo(o.x + k * 10 * s, o.y - 15 * s); c.stroke(); c.lineWidth = 5 * s; c.beginPath(); c.moveTo(o.x + k * 3.4 * s, o.y - 15 * s); c.lineTo(o.x + k * 3.8 * s, o.y); c.stroke(); }
    if (S.pole) { const a = see(NP.map((v) => v * 1.14)), b = see(NP.map((v) => v * -1.14)); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); }
    half(true);
  };
  V.front = () => { if (!done || kit.held('hand')) W.dial(dialT(), vis.day * 15, [R1(S.day) + '시간', deg(S.day) + '°'], { fill: vis.day * 15, held: kit.held('hand') }); };
  if (done && !kit.held('hand')) { if (S.pole) { const p = poleAt(); V.tools.push({ x: p.x + 9, y: p.y - 14, art: 'flag', r: 24, fixed: true }); kit.label('np', p.x, p.y - 76, 'name', '천구의 북극 <small>북극성 근처</small>'); } else { const h = kit.held('flag'), p = h ? d : flagHome(); V.tools.push({ x: p.x, y: p.y, art: 'flag', held: h }); if (!h) kit.label('fl', p.x, p.y + (W.tall ? -W.tr - 36 : W.tr + 8), 'name', '깃발'); } if (!W.tall || S.pole) { const f = flagHome(); kit.label('n', f.x, f.y + (S.pole ? -20 : -W.tr - 72), 'pill', '24.0시간 · 360°'); } }
  kit.label('me', q.x, q.y + 14, 'name', '관측자'); kit.note(W.tall ? '천구는 별이 붙어 있는 것처럼 보이는 가상의 구예요. 실제로 도는 것은 지구예요. 천구를 끌면 옆으로 돌려 볼 수 있어요.' : '천구는 별이 붙어 있는 것처럼 보이는 가상의 구예요. 실제로 도는 것은 지구예요. 천구를 끌면 옆으로 돌려 볼 수 있어요.');
}

/* ④ 우리나라 밤하늘 */
function thumb(k, az, lst, w, h) {
  const id = [k, Math.round(w), Math.round(h)].join(); if (thumbs[k] && thumbs[k].id === id) return thumbs[k]; const t = document.createElement('canvas'); t.width = w * 2; t.height = h * 2; const c = t.getContext('2d'), keep = W.c; c.scale(2, 2); W.c = c; W.sky({ x: 0, y: 0, w, h }, { az, lst, trail: 3, arrows: true, fill: true, lines: false, ground: h * .1 }, c); W.c = keep; t.id = id; return (thumbs[k] = t);
}
function photo(c, o, im, col, w = 5) { c.fillStyle = col; c.beginPath(); c.roundRect(o.x - o.w / 2 - w, o.y - o.h / 2 - w, o.w + w * 2, o.h + w * 2, 12); c.fill(); if (im) { c.save(); c.beginPath(); c.roundRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, 8); c.clip(); c.drawImage(im, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h); c.restore(); } }
function g4(V, d) {
  if (shots() && wait <= 0 && !(HS() && !DIR.some((_, i) => S.m[i]))) {
    V.front = (c) => {
      DIR.forEach(([id, n, az], i) => { const s = mSlot(i); if (S.m[i]) photo(c, s, thumb('q' + i, az, L0 + 12.5, s.w, s.h), '#7FD1B4'); else { c.setLineDash([11, 9]); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.75)'; c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.roundRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 14); c.fill(); c.stroke(); c.setLineDash([]); } });
      MO.forEach((i) => { if (S.m[i]) return; const h = kit.held('m' + i), s = mHome(i), p = h ? { ...s, x: d.x, y: d.y } : s; photo(c, p, thumb('q' + i, DIR[i][2], L0 + 12.5, s.w, s.h), '#F2B138', 6); });
    };
    DIR.forEach(([, n], i) => { const s = mSlot(i); kit.label('s' + i, s.x, s.y - s.h / 2 + 8, 'name', n + '쪽 하늘'); }); kit.note('화살표는 3시간 동안 별이 움직인 방향이에요. 낮에는 햇빛 때문에 별이 보이지 않아요.'); return;
  }
  V.back = (c) => W.sky({ x: 0, y: 0, w: W.W, h: W.H }, { az: vis.az, lst: L0 + vis.sky, trail: vis.sky, arrows: vis.sky > .4, names: vis.sky < .3, marks: true, ground: W.H - W.ty, polaris: true, nameTop: W.top + 50 });
  V.front = (c) => {
    W.dial(dialC(), vis.az, [], { names: PUT, needle: true, held: kit.held('comp') }); W.dial(dialT(), vis.sky * 15, [R1(S.sky) + '시간', deg(S.sky) + '°'], { fill: vis.sky * 15, held: kit.held('hand') });
    DIR.forEach(([id, n, az], i) => { const f = frame(i); if (S.shot[id]) photo(c, f, thumb('p' + i, az, L0 + 3, f.w, f.h), '#fff', 4); else { c.setLineDash([8, 7]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.roundRect(f.x - f.w / 2, f.y - f.h / 2, f.w, f.h, 10); c.stroke(); c.setLineDash([]); } W.text(n, f.x, f.y + (S.shot[id] ? f.h / 2 - 12 : 0), 18, '#fff'); });
    if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash * flash * .85})`; c.fillRect(0, 0, W.W, W.H); }
  };
  kit.label('v', W.W / 2, W.top + 2, 'pill', S.az % 90 ? '방향을 고르는 중' : near4()[1] + '쪽 하늘');
}

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const at = (n, q, r = 46) => (Math.hypot(x - q.x, y - q.y) < r ? { n, x: q.x, y: q.y } : null), three = () => { for (let i = 0; i < 3; i++) { const q = at('t' + i, tile(i), two().r * 1.2); if (q) return q; } return null; }, disc = (n, r) => { const q = two(); return Math.hypot(x - q.x, y - q.y) < q.R * r ? { n, x, y, px: x, py: y } : null; };
  if (S.g === 'g1') return S.rd === 1 ? null : (S.rideMax >= 359 && three()) || at('ride', rideKnob()) || disc('ride', .58);
  if (S.g === 'g2') { if (!placed()) { for (const i of ORD) if (!S.put[i]) { const q = at('c' + i, cardHome(i), 44); if (q) return q; } return null; } if (tilt < 1 || S.back >= 3) return null; return (S.hMax >= 6 && S.sd !== 1 && three()) || at('earth', earthKnob()) || disc('earth', .68); }
  if (S.g === 'g3') { const q = dialT(), b = ball(); if (S.dayMax >= 24) { const f = S.pole ? null : at('flag', flagHome(), W.tr * 1.2); if (f) return f; } else if (Math.hypot(x - q.x, y - q.y) < q.r * 1.3) return { n: 'hand', x, y }; return Math.hypot(x - b.x, y - b.y) < b.R ? { n: 'cam', x, y } : null; }
  if (shots()) { if (wait > 0) return null; for (const i of MO) { const q = mHome(i); if (!S.m[i] && Math.abs(x - q.x) < q.w / 2 && Math.abs(y - q.y) < q.h / 2) return { n: 'm' + i, x: q.x, y: q.y }; } return null; }
  for (const [n, q] of [['comp', dialC()], ['hand', dialT()]]) if (Math.hypot(x - q.x, y - q.y) < q.r * 1.35) return { n, x, y }; return null;
}
const click = (o, n, s) => { if (Math.floor(o / s) !== Math.floor(n / s)) sound.tick(.35); };
function move(d, x, y) {
  const n = d.n, turn = (q) => { const a = Math.atan2(-(y - q.y), x - q.x) / D, z = d.a === undefined ? Math.atan2(-(d.y0 - q.y), d.x0 - q.x) / D : d.a; d.a = a; return Math.hypot(x - q.x, y - q.y) < 14 ? 0 : dA(a - z); };
  if (n === 'ride') { const o = S.ride; S.ride = Math.max(0, S.ride + turn(two())); S.rideMax = Math.max(S.rideMax, S.ride); click(o, S.ride, 45); if (o < 359 && S.rideMax >= 359 && !shell.done('ride')) { sound.chime(); } if (S.rideMax >= 359) push(); }
  if (n === 'earth') { const o = S.h, t = turn(two()) / 15; if (S.sd === 1) { if (S.back > 0 || t < 0) { const b = clamp(S.back - t, 0, 3); S.h -= b - S.back; S.back = b; } } else { S.h = clamp(S.h + t, 0, 24); S.hMax = Math.max(S.hMax, S.h); } click(o, S.h, 1); if (S.back >= 3) { kit.end_(); sound.chime(); talk(); push(); } else if (o < 6 && S.h >= 6) push(); }
  if (n === 'cam') S.cam = norm(S.cam + (x - (d.lx ?? d.x0)) * .4), d.lx = x;
  if (n === 'hand') { const k = S.g === 'g3' ? 'day' : 'sky', o = S[k]; S[k] = clamp(o - turn(dialT()) / 15, 0, k === 'day' ? 24 : 12); click(o, S[k], 1); if (k === 'day') { S.dayMax = Math.max(S.dayMax, S.day); if (o < 6 && S.day >= 6) push(); if (S.day >= 24) { S.day = 24; kit.end_(); push(); } } else if (S.sky >= 3 && !(S.az % 90) && !S.shot[near4()[0]]) { S.sky = 3; kit.end_(); snap(); } }
  if (n === 'comp') { const q = dialC(), o = S.az; if (Math.hypot(x - q.x, y - q.y) < 12) return; let a = norm(Math.atan2(x - q.x, -(y - q.y)) / D); const c = Math.round(a / 90) * 90; if (Math.abs(a - c) < 14) a = c % 360; S.az = Math.round(a) % 360; if (S.az !== o) { S.sky = 0; vis.sky = 0; if (!(S.az % 90)) sound.tock(); else click(o, S.az, 15); } }
}
function snap() { const n = near4(); S.shot = { ...S.shot, [n[0]]: true }; flash = 1; if (shots()) wait = 1.6; sound.shutter(); push(); }
function drop(d, cancel) {
  const n = d.n; if (['ride', 'earth', 'cam', 'hand', 'comp'].includes(n)) return void push(); if (cancel) return void sound.softLow();
  if (n === 'flag') { const p = poleAt(), f = { x: d.x - 9, y: d.y + 14 }; if (Math.min(Math.hypot(d.x - p.x, d.y - p.y), Math.hypot(f.x - p.x, f.y - p.y)) < ball().R * .16) plant(); else { S.poleT++; sound.off(); if (Math.hypot(d.x - ball().x, d.y - ball().y) < ball().R * 1.2) { const u = see(NP.map((v) => -v)); shell.bubble(d.x, d.y - 40, Math.hypot(d.x - u.x, d.y - u.y) < ball().R * .2 && u.z > -.1 ? '우리나라에서 보이는, 땅 위쪽의 중심을 찾아보세요' : '동그라미들의 한가운데를 찾아보세요', 2200); }; push(); } return; }
  if (n[0] === 'c') { const s = PUT.findIndex((_, i) => kit.near(d.x, d.y, cardSlot(i), 48)); if (s < 0) sound.softLow(); else put(+n[1], s); return; }
  if (n[0] === 't') { if (kit.near(d.x, d.y, two().slot, two().r * 1.8)) choose(+n[1]); else sound.softLow(); return; }
  if (n[0] === 'm') { const i = DIR.findIndex((_, j) => { const s = mSlot(j); return Math.abs(d.x - s.x) < s.w / 2 && Math.abs(d.y - s.y) < s.h / 2; }); if (i < 0) sound.softLow(); else match(+n[1], i); }
}
function put(i, s) { S.putT++; const q = cardSlot(s); if (i === s) { S.put = { ...S.put, [i]: true }; shell.clearBubbles(); placed() ? sound.chime() : sound.ding(); } else { sound.off(); shell.bubble(q.x, q.y - 40, i === 0 ? '북극이 있는 쪽을 찾아보세요' : i === 2 ? '북쪽의 반대쪽이에요' : '북쪽을 볼 때 오른쪽이 동쪽이에요', 2200); } push(); }
function choose(i) {
  const g = S.g === 'g1', q = two().slot; S[g ? 'rdT' : 'sdT']++; S[g ? 'rd' : 'sd'] = i + 1;
  if (!i) { shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); shell.bubble(q.x, q.y + 74, i === 2 ? (g ? '회전목마를 돌리면 창밖이 그대로인가요?' : '지구를 돌리면 별자리가 그대로인가요?') : g ? '회전목마를 다시 돌리며 창밖을 보세요' : '지구를 다시 돌리며 하늘을 보세요', 2200); } push();
}
function plant() { S.pole = true; S.poleT++; shell.clearBubbles(); sound.chime(); talk(); push(); }
function match(i, s) { S.mT++; if (i === s) { S.m = { ...S.m, [i]: true }; shell.clearBubbles(); sound.ding(); talk(); } else { sound.off(); const q = mSlot(s); shell.bubble(q.x, q.y + 20, `이 사진의 화살표를 다시 보고, ${DIR[s][1]}쪽 하늘에서 본 것과 견주어 보세요`, 2200); } push(); }
function key() {
  if (S.g === 'g1') { if (S.rideMax < 359) { S.ride += 90; S.rideMax = S.ride; sound.ding(); push(); } else if (S.rd !== 1) choose([2, 1, 0][S.rdT % 3]); }
  else if (S.g === 'g2') { if (!placed()) { const s = PUT.findIndex((_, i) => !S.put[i]); const left = ORD.filter((i) => !S.put[i]); put(left[S.putT % left.length], s); } else if (tilt < 1) return; else if (S.hMax < 6) { S.h += 1.5; S.hMax = Math.max(S.hMax, S.h); sound.ding(); push(); } else if (S.sd !== 1) choose([2, 1, 0][S.sdT % 3]); else if (S.back < 3) { S.back += 1; S.h -= 1; sound.ding(); talk(); push(); } }
  else if (S.g === 'g3') { if (S.dayMax < 24) { S.day = Math.min(24, S.day + 3); S.dayMax = S.day; sound.ding(); push(); } else if (!S.pole) plant(); }
  else if (!shots()) { const i = DIR.findIndex((q) => !S.shot[q[0]]); if (S.az !== DIR[i][2]) { S.az = DIR[i][2]; S.sky = 0; vis.sky = 0; sound.tock(); push(); } else { S.sky += 1; sound.ding(); if (S.sky >= 3) snap(); else push(); } }
  else if (!matched() && wait <= 0) { const s = DIR.findIndex((_, i) => !S.m[i]), left = MO.filter((i) => !S.m[i]); match(left[S.mT % left.length], s); }
}
W.onSize = () => { if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, tilt: () => tilt, flash: () => wait, pos: { two, tile, rim, RH, EH, rideKnob, earthKnob, cardSlot, cardHome, dialT, dialC, ball, poleAt, flagHome, frame, mSlot, mHome } };   // 자동 점검용
