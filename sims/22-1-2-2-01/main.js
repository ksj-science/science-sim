// 22-1-2-2-01 토끼 무리의 대모험 — 단순화한 내용은 단원설계서/22-1-2-2-01.md
import { StageShell, sound } from '../../lib/stage-shell.js';
import { run, clock, later } from '../../lib/stage-run.js';
import { createWorld, COLORS, SRC } from './world.js';

const NAME = { white: '흰색', gray: '회색', brown: '갈색' };
// 한 세대에 매에게 잡힐 확률 — 주변과 털색이 비슷할수록 낮음(학생이 덮칠 때도 같은 확률, 토끼 한 마리는 한 세대에 한 번만)
const CATCH = { L: { white: .7, brown: .45, gray: .05 }, R: { white: .7, gray: .45, brown: .05 } };
const CAP = 16, GOAL = 10, EACH = 6, V0 = .12, V1 = .84;
const RIVER = [[.49, 0], [.48, .11], [.505, .23], [.54, .35], [.527, .49], [.487, .63], [.476, .77], [.505, .9], [.527, 1.02]];
const $ = (id) => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), wait = (ms) => new Promise((r) => later(r, ms));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const W = await createWorld($('scene'));
const S = { scene: 's1', mode: 'var', gen: 0, busy: false, river: null, predict: { L: null, R: null }, sw: { L: 0, R: 0 }, hist: { L: [], R: [] }, same: false, cross: false, sumSeen: false, lastVar: null, lastVarGen: 0, nvTried: false, nvSurv: null, found: 0 };
let tok = 0, drag = null;

/* ───────── 미션 ───────── */
const nestN = (c) => W.rabbits.filter((r) => r.nest === c).length;
const isV = () => S.mode === 'var';
const GROUPS = [
  { id: 'g1', tab: '1 변이', name: '변이 관찰' }, { id: 'g2', tab: '2 강', name: '서식지 나뉨' }, { id: 'g3', tab: '3 천적', name: '천적과 생존' },
  { id: 'g4', tab: '4 자손', name: '자손 남기기' }, { id: 'g5', tab: '5 다른 종류', name: '다른 종류로' }, { id: 'g6', tab: '도전', name: '변이가 없다면?' }];
const MISSIONS = [
  { id: 'find', tab: 'g1', label: '털색모으기', text: '토끼를 끌어 같은 털색끼리 2마리씩 모아 보세요', ok: () => S.scene === 's1' && COLORS.every((c) => nestN(c) >= 2) },
  { id: 'river', tab: 'g2', label: '강만들기', text: '위에서 아래로 그으면 그 자리에 강이 흘러요', ok: () => S.scene === 's2' && !!S.river && !S.busy },
  { id: 'predict', tab: 'g3', label: '예측', text: '자손이 10번 태어나면 어떤 털색이 가장 많을까요? 양쪽 팻말에 끌어다 놓아 보세요', ok: () => !!(S.predict.L && S.predict.R) },
  { id: 'hunt', tab: 'g3', label: '매사냥', text: '매를 끌어 양쪽 땅의 토끼를 2번씩 덮쳐 보세요', ok: () => isV() && S.sw.L >= 2 && S.sw.R >= 2 },
  { id: 'gen10', tab: 'g4', label: '10세대', text: '해를 끝까지 끌면 한 세대가 지나요. 10세대까지 보내 보세요', ok: () => isV() && S.gen >= GOAL && S.scene === 's3' },
  { id: 'same', tab: 'g5', label: '같은짝', text: '토끼를 같은 색 고리의 토끼에게 데려가 보세요', ok: () => S.same },
  { id: 'cross', tab: 'g5', label: '다른짝', text: '토끼를 다른 색 고리의 토끼에게 데려가 보세요', ok: () => S.cross },
  { id: 'nvStart', tab: 'g6', label: '도전시작', text: '이번에는 모두 흰 토끼예요. 해를 끌어 한 세대를 보내 보세요', ok: () => S.mode === 'none' && S.gen >= 1 },
  { id: 'nvEnd', tab: 'g6', label: '도전결과', text: '해를 계속 끌어 10세대 뒤 무리가 어떻게 되는지 확인해 보세요', ok: () => S.nvTried },
];
const phase = () => (S.scene !== 's3' ? '' : S.hunting || S.gen || S.sw.L + S.sw.R ? (S.gen || (S.sw.L >= 2 && S.sw.R >= 2) ? 'gen' : 'hunt') : 'predict');
const current = () => ({ s1: 'g1', s2: 'g2', s5: 'g5', ch: 'g6' }[S.scene] || (phase() === 'gen' ? 'g4' : 'g3'));

/* ───────── 힌트 ───────── */
const at = (x, y) => () => ({ x, y });
const rabbitPt = (r) => () => { const b = W.box(r); return { x: b.x, y: b.y - b.s * .5 }; };
const drag2 = (a, b, text) => ({ target: '#scene', point: a, toPoint: b, action: 'drag', text });
const mid = (f) => W.rabbits.filter((r) => !r.gone && f(r)).sort((a, b) => Math.abs(a.u - .5) - Math.abs(b.u - .5))[0];
function hint() {
  const nx = document.getElementById('btnNext'); if (nx && !nx.disabled && (!shell.at || shell._mid())) return { target: nx, action: 'click', text: '<b>눌러서</b> 이어 가요.' };
  if (shell.modalOpen) return { target: '#stCard .main', action: 'click', text: '<b>눌러서</b> 이어 가요.' };
  if (S.busy) return { target: '#scene', action: 'look', text: '움직임이 끝날 때까지 지켜봐요.' };
  if (S.scene === 's1') { const r = mid((q) => !q.nest && nestN(q.color) < 2); if (!r) return null; const n = W.nests.find((q) => q.color === r.color); return drag2(rabbitPt(r), at(W.X(n.u), W.Y(n.v) - 20), '토끼를 끌어 <b>털색이 같은</b> 흰 동그라미에 놓아요.'); }
  if (S.scene === 's2') return drag2(at(W.X(.5), W.Y(.05)), at(W.X(.5), W.Y(.9)), '노란 점에서 <b>아래 끝까지</b> 길게 그어요.');
  if (S.scene === 's3' && phase() === 'predict') { const s = W.signs.find((q) => !q.color), t = W.tokens[0]; return s && drag2(at(t.x, t.y), at(W.X(s.u), W.Y(s.v) - 80 * W.k), '아래 토끼 그림 가운데 <b>하나를 골라</b> 팻말에 놓아요.'); }
  if (S.scene === 's3' && phase() === 'hunt') { const s = S.sw.L < 2 ? 'L' : 'R', r = mid((q) => q.side === s && !q.tested); return r && drag2(at(W.hawk.x, W.hawk.y), rabbitPt(r), `매를 끌어 <b>${s === 'L' ? '풀밭' : '사막'}</b>의 토끼 위에서 놓아요.`); }
  if (W.sun) { const a = W.sunAt(0), b = W.sunAt(1); return drag2(at(a.x, a.y), at(b.x, b.y), '해를 <b>오른쪽 끝까지</b> 끌어요. 끝에서 잡고 있으면 세대가 계속 지나가요.'); }
  if (S.scene === 's5') { const same = !S.same, a = mid(() => true), b = a && mid((q) => q !== a && (q.origin === a.origin) === same); return b && drag2(rabbitPt(a), rabbitPt(b), `<b>고리 색이 ${same ? '같은' : '다른'}</b> 토끼에게 데려가요.`); }
  return null;
}
MISSIONS.forEach((m) => { m.hint = hint; });

/* ───────── 틀 ───────── */
const shell = new StageShell({
  unit: '22-1-2-2-01', title: '토끼 무리의 대모험', version: 1, groups: GROUPS, missions: MISSIONS, current,
  open: (g) => { const i = GROUPS.findIndex((q) => q.id === g); return i === 0 || g === current() || MISSIONS.some((m) => m.tab === g && shell.done(m.id)) || shell.groupDone(GROUPS[i - 1].id); },
  go: (g) => { if (g === current() || (g === 'g5' && S.busy && to5 === tok)) return; if (g === 'g3' && current() === 'g4') { S.gen = 0; S.sw = { L: 0, R: 0 }; } jump(g); },
  extra: () => ({ generation: S.lastVarGen, predict: (NAME[S.predict.L] || '-') + '/' + (NAME[S.predict.R] || '-'), noVarSurvivors: S.nvSurv ?? '' }),
  snapshot: () => ({ keep: { sumSeen: S.sumSeen, nvTried: S.nvTried, nvSurv: S.nvSurv, lastVar: S.lastVar, lastVarGen: S.lastVarGen, predict: S.predict }, sc: stable }),
  busy: () => S.busy, restart: () => scene1(), tabStart: (g) => { drop(true); jump(g); },
  restore: (v) => { drop(true); if (v.sc) { Object.assign(S, v.keep); restore(v.sc); } else scene1(); },
});
shell.onLock = () => { drop(true); tok++; S.busy = false; };
window.__sim = { S, W, shell };      // 자동 점검용
let stable = null;

const count = (side) => { const o = { white: 0, gray: 0, brown: 0 }; W.rabbits.forEach((r) => { if (!r.gone && !r.fadeT && (!side || r.side === side)) o[r.color]++; }); return o; };
const total = (o) => o.white + o.gray + o.brown;
const top = (o) => COLORS.slice().sort((a, b) => o[b] - o[a])[0];
const herd = () => W.rabbits.filter((r) => !r.gone && !r.fadeT);

function push() {
  if (isV() && S.scene === 's3' && !S.busy) { S.lastVar = { left: count('L'), right: count('R') }; S.lastVarGen = S.gen; }
  if (!S.busy) stable = { fmt: 2, scene: S.scene, gen: S.gen, river: S.river, sw: { ...S.sw }, hunting: !!S.hunting, hist: { L: S.hist.L.slice(), R: S.hist.R.slice() }, same: S.same, cross: S.cross, end: !!S.end,
    rabbits: herd().map((r) => [r.color, r.side || null, r.origin || null, +(r.move ? r.move.u : r.u).toFixed(3), +(r.move ? r.move.v : r.v).toFixed(3), r.tested ? 1 : 0, r.nest || 0]) };
  if (!shell.locked) window.SimBridge.setState({
    stage: { g1: 1, g2: 2, g3: 3, g4: 4, g5: 5, g6: 4 }[current()], generation: S.lastVarGen, mode: isV() ? '변이 있음' : '변이 없음', colorsFound: S.found,
    predictLeft: NAME[S.predict.L] || null, predictRight: NAME[S.predict.R] || null, left: S.lastVar && S.lastVar.left, right: S.lastVar && S.lastVar.right,
    merged: S.scene === 's5', crossPairTried: S.cross || shell.done('cross'), noVariationTried: S.nvTried, noVariationSurvivors: S.nvSurv });
  foot(); shell.check();
}

/* ───────── 아래 무리 카드(수 + 세대별 막대) ───────── */
function bars(h) {
  const n = Math.max(GOAL + 1, h.length), bw = 100 / n;
  return '<svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">' + h.map((o, i) => { let y = 32; return COLORS.map((c) => { const k = o[c] * 2; y -= k; return k ? `<rect x="${(i * bw + bw * .08).toFixed(2)}" y="${y}" width="${(bw * .84).toFixed(2)}" height="${k}" fill="${{ white: '#F3EDE0', gray: '#7F8A84', brown: '#A8743F' }[c]}" stroke="#20312A" stroke-width="1" vector-effect="non-scaling-stroke"/>` : ''; }).join(''); }).join('') + '</svg>';
}
function foot() {
  const on = !!S.river && !(S.scene === 's3' && phase() === 'predict') && S.scene !== 's5'; $('foot').hidden = !on; $('legend').hidden = S.scene !== 's5';
  if (!on) return;
  [['L', '풀밭'], ['R', '사막']].forEach(([s, nm]) => { const o = count(s), e = $('card' + s), g = S.hist[s];
    e.innerHTML = (g.length > 1 ? `<div class="ax"><span>${nm} 무리의 세대별 털색 수</span></div>${bars(g)}<div class="ax"><span>0세대</span><span>${Math.max(GOAL, g.length - 1)}세대</span></div>` : '') +
      `<div class="row"><span class="nm">${nm}</span>${COLORS.map((c) => `<span class="n" aria-label="${NAME[c]} ${o[c]}마리"><img src="${SRC[c]}" alt="">${o[c]}</span>`).join('')}</div>`; });
  $('gen').textContent = S.gen + '세대';
}
['L', 'R'].forEach((s) => { $('card' + s).onclick = () => { const b = !$('cardL').classList.contains('big'); ['L', 'R'].forEach((q) => { $('card' + q).classList.toggle('big', b); $('card' + q).setAttribute('aria-expanded', String(b)); }); sound.soft(); if (b && S.hist.L.length < 2) shell.toast('한 세대가 지나면 여기에 그래프가 그려져요'); }; });

/* ───────── 자리 ───────── */
function free(side, u, v) { if (u < .05 || u > .95 || v < V0 || v > V1) return false; if (!S.river || !side) return true; if (S.mode === 'var' && v < .3 && Math.min(Math.abs(u - .2), Math.abs(u - .8)) < 125 * W.k / W.W) return false; const c = W.riverU(v), m = (W.riverHalf(v) + W.size(v) * .55) / W.W; return side === 'L' ? u < c - m : u > c + m; }
function spot(side, near, rad = .1, vMax = V1, keep) {
  let best = null, bd = -1;
  for (let i = 0; i < 50; i++) {
    const u = near ? near.u + rnd(-rad, rad) : rnd(.05, .95), v = near ? near.v + rnd(-rad, rad) * 1.4 : rnd(V0, vMax); if (v > vMax || !free(side, u, v)) continue;
    const d = Math.min(9, ...W.rabbits.filter((o) => o !== near && o !== keep).map((o) => Math.hypot((o.u - u) * W.W, (o.v - v) * (W.H - W.g0) * 1.4) / W.k / 100));
    if (d > bd) { bd = d; best = { u, v }; } if (d > 1.05) break;
  }
  return best || (near ? spot(side, null, 0, vMax) : { u: side === 'R' ? .85 : .15, v: rnd(V0, vMax) });
}
setInterval(() => {      // 가끔 깡충
  if (S.busy || drag || document.hidden || run.paused) return;
  for (let i = 0; i < 2; i++) { const r = W.rabbits[Math.floor(Math.random() * W.rabbits.length)]; if (!r || r.move || r.nest || r.gone) continue; const p = spot(S.scene === 's5' ? null : r.side, r, .05, S.scene === 's1' ? .56 : V1); W.hop(r, p.u, p.v); }
}, 1300);

/* ───────── 장면 ───────── */
function clear() {
  tok++; drag = null; S.busy = false; S.river = null; S.gen = 0; S.sw = { L: 0, R: 0 }; S.hist = { L: [], R: [] }; S.hunting = false; S.end = false;
  Object.assign(W, { rabbits: [], guests: [], fx: [], river: null, riverP: 1, sand: 0, nests: null, signs: null, tokens: null, hawk: null, sun: null, trail: false, target: null });
  $('tags').innerHTML = ''; $('stamp').hidden = true; $('years').classList.remove('show'); shell.clearBubbles(); shell.closeModal(); shell.learn(null);
}
const scatter = (colors, vMax) => shuffle(colors).forEach((c) => { const p = spot(null, null, 0, vMax); W.add(c, p.u, p.v, null); });
const mixed = () => COLORS.flatMap((c) => Array(EACH).fill(c));

function scene1(data) {
  clear(); S.scene = 's1'; S.mode = 'var'; S.predict = { L: null, R: null }; S.same = S.cross = false;
  W.nests = COLORS.map((c, i) => ({ color: c, u: [.18, .5, .82][i], v: .84, rx: .13, ry: .042 }));
  if (data) data.forEach(put); else { scatter(mixed(), .56); const r = mid(() => true); if (r) r.tool = true; }
  $('tags').innerHTML = COLORS.map((c) => `<div class="st-tag" id="tag-${c}" style="bottom:12px"></div>`).join('');
  nests(); push(); if (COLORS.every((c) => nestN(c) >= 2)) learn1();
}
function nests() { S.found = COLORS.filter((c) => nestN(c)).length; COLORS.forEach((c, i) => { const e = $('tag-' + c); if (e) { e.style.left = W.nests[i].u * 100 + '%'; e.textContent = `${NAME[c]} ${nestN(c)}마리`; } }); }
const learn1 = () => shell.learn('같은 종류인데 털색이 달라요. 이런 특징(형질)의 차이가 <b>변이</b>예요', '다음', () => scene2(true));

function scene2(keep) {
  const old = keep ? W.rabbits.slice() : null; clear(); S.scene = 's2'; S.mode = 'var'; S.found = 3;
  if (old && old.length) { W.rabbits = old; old.forEach((r) => { r.tool = false; if (r.nest) { r.nest = null; const p = spot(null, null); W.hop(r, p.u, p.v, 700); } }); } else scatter(mixed());
  W.trail = true; push();
}
const learn2 = () => shell.learn('강이 생겨 서식지가 <b>풀밭</b>과 <b>사막</b>으로 나뉘었어요', '다음', () => scene3());

async function flow(pts, live) {      // 강이 흐르고, 무리가 두 쪽으로 나뉨
  const my = ++tok; S.busy = true; W.trail = false; S.river = pts; W.setRiver(pts); sound.whoosh(); sound.rustle();
  W.rabbits.forEach((r) => { r.side = r.u < W.riverU(r.v) ? 'L' : 'R'; });
  COLORS.forEach((c) => { const all = W.rabbits.filter((r) => r.color === c), need = Math.min(3, Math.floor(all.length / 2)); ['L', 'R'].forEach((s) => { while (all.filter((r) => r.side === s).length < need) { const o = all.filter((r) => r.side !== s).sort((a, b) => Math.abs(a.u - W.riverU(a.v)) - Math.abs(b.u - W.riverU(b.v)))[0]; if (!o) break; o.side = s; } }); });
  W.rabbits.forEach((r) => { r.origin = r.side; if (!free(r.side, r.u, r.v)) { const p = spot(r.side, r, .16); W.hop(r, p.u, p.v, 650); } });
  const t0 = clock(), dur = 1300;
  await new Promise((ok) => { const f = () => { if (my !== tok) return ok(); const t = Math.min(1, (clock() - t0) / dur); if (!live) W.riverP = Math.min(1, t * 1.4); W.sand = t; t < 1 ? requestAnimationFrame(f) : ok(); }; f(); });
  if (my !== tok) return false;
  S.busy = false; S.hist = { L: [count('L')], R: [count('R')] }; return true;
}

function scene3() {      // 예측 → 매 → 해
  S.scene = 's3'; S.found = 3; shell.learn(null); S.hunting = false; setTools(); push(); if (S.predict.L && S.predict.R && phase() === 'predict') learnP();
}
const learnP = () => shell.learn('예측했어요. 이제 천적인 <b>매</b>가 나타나요', '다음', () => { S.hunting = true; shell.learn(null); setTools(); sound.swishDown(); push(); });
function setTools() {
  const p = phase(), res = S.gen >= GOAL;
  W.signs = S.scene === 's3' ? [['L', .2], ['R', .8]].map(([s, u]) => ({ s, u, v: .17, color: S.predict[s], title: '내 예측', mark: res && S.predict[s] ? (top(count(s)) === S.predict[s] ? '맞음' : '다름') : '' })) : null;
  W.tokens = p === 'predict' ? COLORS.map((color, i) => { const h = { i, color }; tokenHome(h); return h; }) : null;
  W.hawk = p === 'hunt' || p === 'gen' ? { ...W.hawkHome() } : null;
  W.sun = p === 'gen' || (S.scene === 'ch' && !S.end) ? { p: 0 } : null;
}
function tokenHome(t) { t.x = W.W / 2 + (t.i - 1) * 112 * W.k; t.y = W.H - 66 * W.k; }

const learn4 = () => { const a = top(S.lastVar.left), b = top(S.lastVar.right); shell.learn(`눈에 덜 띄는 토끼가 살아남아 자손에게 털색을 물려줬어요. 그래서 풀밭은 <b>${NAME[a]}</b>, 사막은 <b>${NAME[b]}</b>이 가장 많아요`, '다음', scene5); };

/* 매가 덮침: 토끼 한 마리는 한 세대에 한 번만 */
async function attack(r, from) {
  const my = tok, h = W.hawk; r.tested = true; if (S.gen === 0 || S.mode === 'var') S.sw[r.side]++; h.away = true; sound.swishDown();
  const caught = Math.random() < CATCH[r.side][r.color], b = W.box(r), hidden = CATCH[r.side][r.color] < .1;
  const done = W.swoop(r, caught, 1000, from);
  later(() => { if (my !== tok) return; if (!caught) { const p = spot(r.side, r, .09); W.hop(r, p.u, p.v, 420); sound.curious(); } else sound.thud(.4);
    shell.bubble(b.x, b.y - b.s * 1.1, caught ? '눈에 띄어 잡혔어요' : hidden ? '매가 못 보고 지나쳤어요' : '아슬아슬하게 달아났어요', 1500); }, 460);
  await done; if (my !== tok) return; Object.assign(h, W.hawkHome(), { away: false });
  const was = !!W.sun; if (!was && phase() === 'gen') { setTools(); sound.sparkle(); }
  push();
}

/* 한 세대: 아직 안 겪은 토끼를 매가 덮침 → 살아남은 토끼가 같은 털색 자손을 남김 */
async function generation() {
  if (S.busy || shell.locked || !herd().length) return;
  const my = tok; S.busy = true; shell.learn(null); if (W.hawk) W.hawk.away = true;
  while (W.guests.length) { await wait(60); if (my !== tok) return; }
  const go = shuffle(herd().filter((r) => !r.tested && Math.random() < CATCH[r.side][r.color])), gap = Math.min(170, 1500 / Math.max(1, go.length));
  go.forEach((r) => { r.tested = true; });
  await Promise.all(go.map((r, i) => wait(i * gap).then(() => { if (my !== tok) return; if (i % 2 === 0) sound.swishDown(); return W.swoop(r, true, 780); }))); if (my !== tok) return;
  const births = [];
  ['L', 'R'].forEach((s) => { const P = herd().filter((r) => r.side === s), all = shuffle(P.flatMap((p) => [{ p }, { old: p }])); all.splice(CAP).forEach((o) => { if (o.old) o.old.fadeT = clock(); }); all.forEach((o) => { if (o.p) births.push(o.p); }); });
  if (births.length) sound.bubble();
  births.forEach((p, i) => later(() => { if (my !== tok) return; const r = W.add(p.color, p.u, p.v, p.side); r.dir = p.dir; r.grow = .45; r.growT = clock(); const q = spot(p.side, p, .11, V1, r); W.hop(r, q.u, q.v, 520); }, i * 25));
  await wait(births.length * 25 + 620); if (my !== tok) return;
  W.rabbits.forEach((r) => { r.tested = false; }); S.gen++; S.hist.L.push(count('L')); S.hist.R.push(count('R')); S.busy = false;
  if (W.hawk) Object.assign(W.hawk, W.hawkHome(), { away: false });
  if (S.mode === 'none' && (S.gen >= GOAL || !herd().length)) { endNoVar(); return; }
  if (S.gen >= GOAL && isV()) W.signs && setSigns();
  push(); sound.tock();
  if (isV() && S.gen >= GOAL) { if (S.gen === GOAL && drag && drag.t === 'sun') drop(true); learn4(); }
  if (drag && drag.t === 'sun' && W.sun && W.sun.p > .9) { await wait(120); if (my === tok && drag && W.sun && W.sun.p > .9) generation(); }
}
const setSigns = () => W.signs.forEach((s) => { s.mark = S.predict[s.s] ? (top(count(s.s)) === S.predict[s.s] ? '맞음' : '다름') : ''; });

const RING = { L: '#1E5FA8', R: '#D9601A' };
let to5 = -1;   // 다시 만나는 장면으로 넘어가는 중이면 탭을 또 눌러도 처음부터 다시 하지 않음
async function scene5() {      // 아주 오랜 시간 → 강이 마르고 다시 만남
  const my = ++tok; to5 = my; S.busy = true; drop(true); shell.learn(null); W.hawk = W.sun = null; const y = $('years'); y.textContent = '오랜 시간이 흘러'; y.classList.add('show'); sound.sweep(); await wait(600);
  for (const n of ['오랜 시간이 흘러', '더 오랜 시간이 흘러', '더 오랜 시간이 흘러', '아주 오랜 시간 뒤']) { if (my !== tok) return; y.textContent = n; await wait(330); }
  await wait(350); if (my !== tok) return; S.busy = false; meet(); y.classList.remove('show'); push();
}
function meet() { S.scene = 's5'; S.river = null; W.river = null; W.sand = 0; W.signs = W.hawk = W.sun = W.tokens = null; S.same = S.cross = false;
  const L = shuffle(W.rabbits.filter((r) => r.origin === 'L')).slice(0, 8), R = shuffle(W.rabbits.filter((r) => r.origin === 'R')).slice(0, 8); W.rabbits = []; [...L, ...R].forEach((r) => { r.move = null; r.grow = 1; r.growT = 0; r.tested = false; r.side = null; r.ring = RING[r.origin]; const p = spot(null, null, 0, .8); r.u = p.u; r.v = p.v; W.rabbits.push(r); }); }
async function pair(a, b) {
  const my = tok, same = a.origin === b.origin; S.busy = true; const u = clamp(b.u, .1, .9), g = W.size(b.v) * .5 / W.W, left = a.u < b.u;
  await Promise.all([W.hop(a, u + (left ? -g : g), b.v, 300), W.hop(b, u + (left ? g : -g), b.v, 300)]); if (my !== tok) return; a.dir = left ? 1 : -1; b.dir = -a.dir;
  const x = W.X(u), s = W.size(b.v), yy = W.Y(b.v); W.pop(same ? 'love' : 'broken', x, yy - s * 1.35); shell.bubble(x, yy - s * 1.75, same ? '새끼 토끼가 태어났어요' : '자손이 태어나지 않아요', 2000);
  if (same) { sound.chime(); if (W.rabbits.length < 26) { const c = W.add(a.color, u, Math.min(V1 + .04, b.v + .06), null); c.origin = a.origin; c.ring = a.ring; c.grow = .45; later(() => { c.growT = clock(); }, 2500); } S.same = true; } else { sound.off(); S.cross = true; }
  await wait(1500); if (my !== tok) return; S.busy = false; push();
  if (S.same && S.cross) sum();
}
function sum() {
  shell.learn('풀밭 토끼와 사막 토끼는 다시 만나도 자손을 남기지 못해요. <b>서로 다른 종류</b>가 되었어요', '정리', card); if (!S.sumSeen) { S.sumSeen = true; card(); shell.saveNow(); }
}
function card() {
  shell.modal(`<h2>한 종류의 토끼가 서로 다른 두 종류가 되었어요</h2><p>오랜 시간 동안 각 서식지에서 일어난 변화가 쌓였기 때문이에요.</p>
  <ol class="flow"><li><b>변이</b>한 종류 안에 다양한 털색</li><li><b>서식지 나뉨</b>강이 생겨 두 무리로</li><li><b>생존</b>환경에 유리한 변이를 가진 토끼가 살아남음</li><li><b>자손</b>특성을 자손에게 전달하고 오랜 시간 쌓임</li><li><b>다른 종류</b>생물이 다양해짐</li></ol>
  <div class="st-acts"><button class="st-btn" id="cdClose">더 둘러보기</button><button class="st-btn main" id="cdCh">도전: 변이가 없다면?</button></div>`);
  $('cdClose').onclick = () => { sound.soft(); shell.closeModal(); }; $('cdCh').onclick = () => { if (shell.locked) return; sound.click(); challenge(); };
}

async function challenge() {
  clear(); S.scene = 'ch'; S.mode = 'none'; scatter(Array(EACH * 3).fill('white')); S.busy = true; push();
  if (await flow(RIVER.map((p) => p.slice()))) { setTools(); push(); }
}
function endNoVar() {
  S.nvTried = true; S.nvSurv = herd().length; S.end = true; drop(true); W.sun = null; push(); if (!S.nvSurv) sound.thud(.8); endUI();
}
function endUI() { $('stamp').hidden = !!herd().length; shell.learn((herd().length ? `${herd().length}마리만 남았어요. ` : '') + '흰 털은 여기서 눈에 잘 띄어요. <b>변이</b>가 다양하면 환경이 변해도 살아남는 생물이 있어 멸종할 확률이 낮아요', '처음 실험으로', () => scene1()); }

/* 탭으로 바로 가기 */
function jump(g) {
  if (g === 'g1') return scene1(); if (g === 'g2') return scene2(); if (g === 'g6') return challenge();
  if (g === 'g5' && S.lastVar && S.lastVarGen >= GOAL) { const v = S.lastVar; clear(); S.mode = 'var'; [['L', v.left], ['R', v.right]].forEach(([s, o]) => COLORS.forEach((c) => { for (let i = 0; i < o[c]; i++) W.add(c, .5, .5, s); })); return scene5(); }
  const keep = S.predict; clear(); S.mode = 'var'; S.found = 3; S.predict = keep; scatter(mixed()); S.river = RIVER.map((p) => p.slice()); W.setRiver(S.river); split(); W.sand = 1; S.hist = { L: [count('L')], R: [count('R')] };
  if (g !== 'g3') { S.scene = 's3'; S.sw = { L: 2, R: 2 }; setTools(); push(); } else scene3();
}
function split() { COLORS.forEach((c) => W.rabbits.filter((r) => r.color === c).forEach((r, i) => { r.side = r.origin = i % 2 ? 'L' : 'R'; const p = spot(r.side, null); r.u = p.u; r.v = p.v; })); }

/* ───────── 끌기 ───────── */
const cv = $('scene'), XY = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const near = (x, y, q, r) => Math.hypot(x - q.x, y - q.y) < r;
cv.addEventListener('pointerdown', (e) => {
  if (shell.locked || drag) return; shell.used(); run.pause(false); const [x, y] = XY(e), k = W.k; cv.setPointerCapture(e.pointerId);
  if (W.sun && near(x, y, W.sunAt(W.sun.p), 54 * k)) { drag = { t: 'sun' }; W.sun.held = true; sound.tap(); return; }
  if (S.busy) return;
  if (S.scene === 's2' && !S.river) { drag = { t: 'river', pts: [[clamp(x / W.W, .3, .7), 0]] }; W.trail = false; return; }
  if (W.tokens) { const t = W.tokens.find((q) => near(x, y, q, 54 * k)); if (t) { drag = { t: 'token', o: t }; t.held = true; sound.tap(); return; } }
  if (W.hawk && !W.hawk.away && Math.abs(x - W.hawk.x) < W.hawkSize() * .42 && Math.abs(y - W.hawk.y) < W.hawkSize() * .26) { drag = { t: 'hawk', dx: x - W.hawk.x, dy: y - W.hawk.y }; W.hawk.held = true; sound.swishUp(); return; }
  if (S.scene === 's1' || S.scene === 's5') { const r = W.hit(x, y); if (r) { W.rabbits.forEach((q) => { q.tool = false; }); if (r.move) { r.move.done(); r.move = null; } const b = W.box(r); drag = { t: 'rabbit', o: r, dx: x - b.x, dy: y - b.y, u: r.u, v: r.v }; r.held = true; r.nest = null; sound.tap(); if (S.scene === 's1') nests(); } }
});
cv.addEventListener('pointermove', (e) => {
  const [x, y] = XY(e);
  if (!drag) { cv.style.cursor = shell.locked ? '' : (S.scene === 's2' && !S.river) ? 'crosshair' : hot(x, y) ? 'grab' : ''; return; }
  cv.style.cursor = 'grabbing';
  if (drag.t === 'sun' && W.sun) { const a = W.sunAt(0); W.sun.p = clamp((x - a.a) / (a.b - a.a), 0, 1); if (W.sun.p > .95 && !S.busy) generation(); }
  if (drag.t === 'river') { const [u, v] = W.toUV(x, y), l = drag.pts[drag.pts.length - 1]; if (v > l[1] + .025) { drag.pts.push([clamp(u, .3, .7), Math.min(v, 1.02)]); W.riverP = 1; W.sand = 0; W.setRiver(drag.pts); sound.tick(v); } }
  if (drag.t === 'token') { drag.o.x = x; drag.o.y = y; W.signs.forEach((s) => { s.hot = overSign(s, x, y); }); }
  if (drag.t === 'hawk') { W.hawk.x = clamp(x - drag.dx, 0, W.W); W.hawk.y = clamp(y - drag.dy, 60, W.H); W.target = prey(); }
  if (drag.t === 'rabbit') { const r = drag.o, [u, v] = W.toUV(x - drag.dx, y - drag.dy); r.u = clamp(u, .04, .96); r.v = clamp(v, .06, .97); if (W.nests) W.nests.forEach((n) => { n.hot = inNest(n, r); }); else W.target = mate(r); }
});
const hot = (x, y) => (W.sun && near(x, y, W.sunAt(W.sun.p), 54 * W.k)) || (W.tokens && W.tokens.some((q) => near(x, y, q, 54 * W.k))) || (W.hawk && !W.hawk.away && Math.abs(x - W.hawk.x) < W.hawkSize() * .42 && Math.abs(y - W.hawk.y) < W.hawkSize() * .26) || ((S.scene === 's1' || S.scene === 's5') && W.hit(x, y));
const overSign = (s, x, y) => Math.abs(x - W.X(s.u)) < 110 * W.k && Math.abs(y - (W.Y(s.v) - 70 * W.k)) < 110 * W.k;
const inNest = (n, r) => ((r.u - n.u) / (n.rx + .02)) ** 2 + ((W.Y(r.v) - W.size(r.v) * .15 - W.Y(n.v)) / (n.ry * W.W + 34 * W.k)) ** 2 < 1;
function prey() { const h = W.hawk; let b = null, d = 100 * W.k; W.rabbits.forEach((r) => { if (r.gone || r.tested) return; const q = W.box(r), l = Math.hypot(q.x - h.x, q.y - q.s * .5 - (h.y + W.hawkSize() * .2)); if (l < d) { d = l; b = r; } }); return b; }
function mate(r) { let b = null, d = 100 * W.k; W.rabbits.forEach((q) => { if (q === r || (q.grow || 1) < .9) return; const l = Math.hypot(W.X(q.u - r.u), W.Y(q.v) - W.Y(r.v)); if (l < d) { d = l; b = q; } }); return b; }

function drop(cancel) {
  const d = drag; drag = null; const tg = W.target; W.target = null; cv.style.cursor = ''; if (!d) return;
  if (d.t === 'sun') { if (W.sun) { W.sun.held = false; if (!cancel && W.sun.p > .8 && !S.busy) generation(); sunBack(); } return; }
  if (d.t === 'river') {
    const l = d.pts[d.pts.length - 1];
    if (cancel || l[1] < .5) { W.river = null; W.trail = true; if (!cancel) { sound.softLow(); shell.bubble(W.W / 2, W.Y(.45), '아래 끝까지 길게 그어 주세요'); } return; }
    if (l[1] < 1.02) d.pts.push([l[0], 1.02]); flow(d.pts.map((p) => [+p[0].toFixed(3), +p[1].toFixed(3)]), true).then((ok) => { if (ok) { push(); learn2(); } }); return;
  }
  if (d.t === 'token') { const s = !cancel && W.signs && W.signs.find((q) => overSign(q, d.o.x, d.o.y)); d.o.held = false; tokenHome(d.o); if (W.signs) W.signs.forEach((q) => { q.hot = false; }); if (s) { s.color = d.o.color; S.predict[s.s] = d.o.color; sound.ding(); push(); if (S.predict.L && S.predict.R) learnP(); } else sound.softLow(); return; }
  if (d.t === 'hawk') { const h = W.hawk; if (!h) return; h.held = false; if (!cancel && tg) attack(tg, { x: h.x, y: h.y }); else { const over = !cancel && W.rabbits.find((r) => r.tested && Math.hypot(W.X(r.u) - h.x, W.Y(r.v) - h.y - W.hawkSize() * .3) < 80 * W.k); Object.assign(h, W.hawkHome()); if (over) shell.bubble(W.X(over.u), W.Y(over.v) - 100 * W.k, '이미 피한 토끼예요. 다른 토끼를 노려요'); } return; }
  const r = d.o; r.held = false;
  if (S.scene === 's1') {
    const n = !cancel && W.nests.find((q) => inNest(q, r)); W.nests.forEach((q) => { q.hot = false; });
    if (n && n.color === r.color) { r.nest = r.color; const i = nestN(r.color) - 1; W.hop(r, n.u + [0, -.05, .05, -.09, .09, .025][i] , n.v + (i > 4 ? 0 : .035), 220); sound.ding(); }
    else if (n) { sound.off(); shell.bubble(W.X(r.u), W.Y(r.v) - W.size(r.v) * 1.2, '털색이 달라요'); const p = spot(null, null, 0, .56); W.hop(r, p.u, p.v, 600); }
    else if (r.v > .56) { const p = spot(null, { u: r.u, v: .45 }, .12, .56, r); W.hop(r, p.u, p.v, 400); }
    nests(); push(); if (COLORS.every((c) => nestN(c) >= 2)) learn1();
  } else if (!cancel && tg) pair(r, tg); else { if (r.v > .88 || r.v < V0) { const p = spot(null, r, .15, V1); W.hop(r, p.u, p.v, 400); } push(); }
}
function sunBack() { const s = W.sun; if (!s) return; const p0 = s.p, t0 = clock(); const f = () => { if (!W.sun || W.sun !== s || s.held) return; const t = Math.min(1, (clock() - t0) / 450); s.p = p0 * (1 - t) ** 2; if (t < 1) requestAnimationFrame(f); }; f(); }
cv.addEventListener('pointerup', () => drop()); cv.addEventListener('pointercancel', () => drop(true));

/* 키보드(엔터·스페이스): 지금 할 일을 한 번 */
cv.addEventListener('keydown', (e) => {
  if (!['Enter', ' '].includes(e.key) || shell.locked || drag || shell.modalOpen) return; e.preventDefault(); shell.used(true); run.pause(false); if (S.busy) return;
  if (S.scene === 's1') { const r = mid((q) => !q.nest && nestN(q.color) < 2) || mid((q) => !q.nest); if (r) { const n = W.nests.find((q) => q.color === r.color); r.u = n.u; r.v = n.v + .03; drag = { t: 'rabbit', o: r }; drop(); } }
  else if (S.scene === 's2' && !S.river) flow(RIVER.map((p) => p.slice())).then((ok) => { if (ok) { push(); learn2(); } });
  else if (phase() === 'hunt') { const r = mid((q) => !q.tested && q.side === (S.sw.L < 2 ? 'L' : 'R')); if (r && !W.hawk.away) attack(r, W.hawkHome()); }
  else if (W.sun) generation();
  else if (S.scene === 's5') { const a = mid(() => true), b = a && mid((q) => q !== a && q.grow > .9 && (q.origin === a.origin) === !S.same); if (b) pair(a, b); }
});
window.addEventListener('resize', () => setTimeout(() => { if (W.tokens) W.tokens.forEach(tokenHome); if (W.hawk && !W.hawk.held) Object.assign(W.hawk, W.hawkHome()); }, 60));

/* ───────── 이어 하기 ───────── */
function put([c, side, origin, u, v, t, nest]) { const r = W.add(c, u, v, side); r.origin = origin; r.tested = !!t; r.nest = nest || null; return r; }
function restore(d) {
  if (d.scene === 's1') return scene1(d.rabbits);
  if (d.scene === 'ch' && !d.rabbits.some((r) => r[1]) && !d.end) return challenge();
  clear(); S.scene = d.scene; S.mode = d.scene === 'ch' ? 'none' : 'var'; S.gen = d.gen; S.sw = d.sw; S.hunting = d.hunting; S.hist = d.hist; S.same = d.same; S.cross = d.cross; S.end = d.end; S.found = 3;
  d.rabbits.forEach(put); if (d.river) { S.river = d.river; W.setRiver(d.river); W.sand = 1; }
  if (S.scene === 's2') { if (S.river) learn2(); else W.trail = true; }
  if (S.scene === 's3' || S.scene === 'ch') setTools();
  if (S.scene === 's5') W.rabbits.forEach((r) => { r.ring = RING[r.origin]; });
  push();
  if (S.scene === 's3') { if (phase() === 'predict' && S.predict.L && S.predict.R) learnP(); else if (S.gen >= GOAL) learn4(); }
  if (S.scene === 's5' && S.same && S.cross) sum();
  if (S.end) endUI();
}
try {
  const d = shell.load(), k = (d && d.keep) || {};
  S.nvTried = !!k.nvTried || !!k.noVarTried; S.nvSurv = k.nvSurv ?? k.noVarSurv ?? null; S.lastVar = k.lastVar || null; S.lastVarGen = k.lastVarGen || 0; S.sumSeen = !!k.sumSeen;
  if (d && d.sc && d.sc.fmt === 2) { S.predict = k.predict || S.predict; restore(d.sc); } else scene1();      // 예전 화면(그림이 다름)의 자리는 버리고 미션 기록만 이어 감
} catch (e) { console.warn('저장된 기록 복원 실패', e); scene1(); }
shell.start();
