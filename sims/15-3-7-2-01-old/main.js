// 15-3-7-2-01-old 팽창하는 우주 — 탭·상태·미션·저장·SimBridge
import { sound } from '../../lib/sound.js';
import { clamp, ease, paintRange, toast, FpsMonitor } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createBalloon, surfaceCm } from './balloon.js';
import { createBread, RAISINS, byName, dist0 } from './bread.js';

const UNIT = '15-3-7-2-01-old';
const $ = id => document.getElementById(id);
// 글이 바뀔 때만 DOM을 고침(애니메이션 중 매 프레임 다시 그리지 않도록)
function setText(id, v) { const e = $(id); if (e.textContent !== v) e.textContent = v; }
const Bridge = window.SimBridge;
Bridge.init(UNIT);
const locked = () => !!Bridge.locked || document.documentElement.classList.contains('sim-locked');

// ---------------- 상수 ----------------
const D_MIN = 10, D_MAX = 32, D0 = 12;
const SMALL = [16, 22], BIG = [26, 32];
const PAIRS = ['1-2', '1-3', '2-3'];
const KEY = { '1-2': 'l12', '1-3': 'l13', '2-3': 'l23' };
const CONC = { 1: '모두 가까워진다', 2: '변하지 않는다', 3: '모두 같은 거리만큼 멀어진다', 4: '모두 멀어지고, 멀리 있던 딱지일수록 더 많이 멀어진다' };
const PRED = { closer: '가까워진다', farther: '멀어진다', same: '그대로다' };
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
const gwa = n => (n === 2 ? '와' : '과');                 // 1과·2와·3과
// 받침에 따라 '로/으로' (받침 없음·ㄹ 받침이면 '로')
const josaRo = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; const j = c >= 0 && c < 11172 ? c % 28 : 0; return j === 0 || j === 8 ? '로' : '으로'; };
const pairName = p => { const [a, b] = p.split('-').map(Number); return `${a}${gwa(a)} ${b}`; };
const zoneOf = D => (D >= SMALL[0] && D <= SMALL[1] ? 'small' : D >= BIG[0] ? 'big' : D > SMALL[1] ? 'mid' : 'low');
const emptyRow = () => ({ d: null, l12: null, l13: null, l23: null });
const rowFull = r => r.d != null && PAIRS.every(p => r[KEY[p]] != null);

// 작은 효과음 (lib/sound.js의 기본 음 사용)
const sfx = {
  pop: () => { sound._tone({ freq: 260, freq2: 520, type: 'sine', dur: 0.1, vol: 0.2 }); sound._tone({ freq: 900, type: 'sine', dur: 0.05, vol: 0.06, delay: 0.05 }); },
  thud: () => sound._tone({ freq: 160, freq2: 90, type: 'sine', dur: 0.16, vol: 0.2 }),
  tok: () => sound._tone({ freq: 1250, type: 'triangle', dur: 0.05, vol: 0.14 }),
  ratchet: () => { for (let i = 0; i < 6; i++) sound._tone({ freq: 1400 - i * 60, type: 'square', dur: 0.015, vol: 0.03, delay: i * 0.05 }); },
  beep: () => sound._tone({ freq: 1760, type: 'square', dur: 0.12, vol: 0.06 }),
  up3: () => [660, 880, 1175].forEach((f, i) => sound._tone({ freq: f, type: 'triangle', dur: 0.16, vol: 0.12, delay: i * 0.09 })),
  hint: () => { sound._tone({ freq: 660, dur: 0.18, vol: 0.08 }); sound._tone({ freq: 990, dur: 0.18, vol: 0.08, delay: 0.09 }); },
};

// ---------------- 상태 ----------------
const S = {
  mode: 'balloon', paused: false,
  quality: (navigator.hardwareConcurrency || 4) <= 2 ? 'low' : 'high',
  b: { D: D0, placed: [], tapeOn: false, first: null, pair: '', table: { small: emptyRow(), big: emptyRow() }, pred: '', conclusion: 0, orbited: false },
  r: { obs: '', k: 1, seen: [], rows: [], measure: false, center: 0, baked: false },
  t: { s: 100, reached: false, fromZero: false, forwardDone: false, marks: [], galaxy: 0, trend: '' },
};
let kAnim = null, tAnim = null, hold = null, sweepSnd = null;

// ---------------- SimBridge ----------------
let pushQueued = false, pushTimer = 0, lastPush = 0;
// 애니메이션(굽기·되감기·바람 넣기) 중에는 상태 보내기·미션 판정·저장을 0.25초에 한 번으로 줄임(저사양 fps)
function pushState() {
  if (pushQueued) return;
  const busy = kAnim || tAnim || hold, wait = busy ? 250 - (performance.now() - lastPush) : 0;
  if (wait > 0) {
    if (!pushTimer) pushTimer = setTimeout(() => { pushTimer = 0; pushState(); }, wait);
    return;
  }
  pushQueued = true;
  requestAnimationFrame(() => {
    pushQueued = false; lastPush = performance.now();
    const tb = S.b.table, row = r => ({ d: r.d, l12: r.l12, l13: r.l13, l23: r.l23 });
    Bridge.setState({
      mode: S.mode,
      balloonDiameterCm: S.b.D,
      stickersPlaced: [...S.b.placed].sort(),
      tapePair: S.b.pair,
      tapeCm: S.b.pair ? surfaceCm(S.b.D, S.b.pair) : null,
      table: { small: row(tb.small), big: row(tb.big) },
      prediction: S.b.pred,
      conclusion: S.b.conclusion,
      breadScale: S.r.k,
      observer: S.r.obs,
      observersSeen: [...S.r.seen],
      breadRows: S.r.rows.map(x => ({ ...x })),
      centerAnswer: S.r.center,
      universePct: S.t.s,
      reachedBigBang: S.t.reached,
      summary: { galaxy: S.t.galaxy, trend: S.t.trend },
    });
    checkMissions();
    if (!locked()) save.saveSoon(snapshot);
  });
}

// =============== 탭 ① 풍선 실험 ===============
const ball = createBalloon($('ballWrap'), {
  isLocked: locked,
  onStickerClick: n => tapeClick(n),
  onOrbit: () => { if (!S.b.orbited) { S.b.orbited = true; $('orbitHint').classList.add('gone'); } },
});
const dSlider = $('dSlider');

// 상태 띠(바람 거의 없음 / 약간 / 중간 / 크게) — 슬라이더 손잡이 자리와 맞춤
const fD = D => (D - D_MIN) / (D_MAX - D_MIN);
(function buildBand() {
  const segs = [[D_MIN - 0.5, 15.5], [15.5, 22.5], [22.5, 25.5], [25.5, D_MAX + 0.5]];
  [...$('band').querySelectorAll('span')].forEach((sp, i) => {
    const a = clamp(fD(segs[i][0]), 0, 1), b = clamp(fD(segs[i][1]), 0, 1);
    sp.style.left = `calc(12px + ${a} * (100% - 24px) - ${i === 0 ? 12 : 0}px)`;
    sp.style.width = `calc(${b - a} * (100% - 24px) + ${i === 0 ? 12 : 0}px + ${i === 3 ? 12 : 0}px)`;
  });
  const n = $('band').nextElementSibling;
  n.innerHTML = [10, 16, 23, 26, 32].map((v, i) => `<span class="${i === 0 ? 'first' : i === 4 ? 'last' : ''}" style="--f:${fD(v)}">${v}${i === 4 ? ' cm' : ''}</span>`).join('');
  n.classList.add('scale');
})();

function setD(d, { silent = false } = {}) {
  d = clamp(Math.round(d), D_MIN, D_MAX);
  const prev = S.b.D;
  S.b.D = d;
  ball.setDiameter(d, silent);
  if (!silent && d !== prev) {
    const z = zoneOf(d), pz = zoneOf(prev);
    if (z !== pz && (z === 'small' || z === 'big')) sfx.tok(); else sound.tick(fD(d));
    if (sweepSnd) sweepSnd.set(fD(d));
  }
  renderBalloonPanel();
  pushState();
}

function renderBalloonPanel() {
  const D = S.b.D, z = zoneOf(D);
  setText('dOut', `${D} cm`);
  setText('roD', `${D} cm`);
  if (+dSlider.value !== D) dSlider.value = D;
  paintRange(dSlider);
  $('bandNow').style.left = `calc(12px + ${fD(D)} * (100% - 24px))`;
  [...$('band').querySelectorAll('span')].forEach((sp, i) => sp.classList.toggle('on', ['low', 'small', 'mid', 'big'][i] === z));
  // 줄자
  const p = S.b.pair;
  if (p) {
    setText('roTape', `${f1(surfaceCm(D, p))} cm`);
    setText('roTapeSub', `딱지 ${pairName(p)} 사이`);
    ball.setTapeText(`딱지 ${pairName(p)} <b>${f1(surfaceCm(D, p))} cm</b>`);
  } else {
    setText('roTape', '—');
    setText('roTapeSub', !S.b.tapeOn ? '📏 줄자를 켜요' : S.b.first ? `딱지 ${S.b.first} → 다음 딱지` : '딱지 2개 누르기');
  }
  $('btnTape').setAttribute('aria-pressed', String(S.b.tapeOn));
  setText('btnTape', S.b.tapeOn ? '📏 줄자 끄기' : '📏 줄자');
  ball.setTapeMode(S.b.tapeOn);
  document.querySelectorAll('.stk3d').forEach(b => b.classList.toggle('first', +b.dataset.n === S.b.first));
  // 딱지 받침
  document.querySelectorAll('.tsk').forEach(b => {      // 붙인 딱지 자리는 빈 동그라미로 남김(다른 딱지가 움직이지 않게)
    const used = S.b.placed.includes(+b.dataset.n);
    b.classList.toggle('used', used); b.tabIndex = used ? -1 : 0; b.setAttribute('aria-disabled', String(used));
  });
  const left = 3 - S.b.placed.length;
  setText('trayNote', left ? (D < SMALL[0] ? '바람을 약간 넣은 뒤 붙여요' : '끌어서 풍선 위 점선 자리에') : '딱지를 모두 붙였어요 ✓');
  $('tray').classList.toggle('done', !left);
}

// 바람 넣기·빼기 (누르고 있는 동안 1초에 4 cm)
let lastWarn = 0;
function blowStep(dir) {
  if (dir > 0 && S.b.D >= D_MAX) {
    const now = performance.now();
    if (now - lastWarn > 1200) { lastWarn = now; sfx.beep(); toast('더 불면 터져요! (최대 32 cm)', 1800); }
    return false;
  }
  if (dir < 0 && S.b.D <= D_MIN) { return false; }
  setD(S.b.D + dir);
  return true;
}
function startHold(dir, e) {
  if (locked()) return;
  e && e.preventDefault();
  stopHold();
  hold = { dir, acc: 0, wait: 0.28 };
  blowStep(dir);
  sweepSnd = sound.sweep(); sweepSnd.set(fD(S.b.D));
  if (dir < 0) sound.hissOut();
}
function stopHold() {
  if (!hold) return;
  hold = null;
  if (sweepSnd) { sweepSnd.stop(); sweepSnd = null; }
}
function stepHold(dt) {
  if (!hold) return;
  if (hold.wait > 0) { hold.wait -= dt; return; }
  hold.acc += dt * 4;
  while (hold.acc >= 1) { hold.acc -= 1; if (!blowStep(hold.dir)) { hold.acc = 0; break; } }
}
for (const [id, dir] of [['btnBlow', 1], ['btnDeflate', -1]]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { b.setPointerCapture?.(e.pointerId); startHold(dir, e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, stopHold));
  b.addEventListener('click', e => { if (e.detail === 0 && !locked()) { blowStep(dir); dir > 0 ? sound.airIn() : sound.hissOut(); } });
  b.addEventListener('contextmenu', e => e.preventDefault());
}
dSlider.addEventListener('input', () => { if (!locked()) setD(+dSlider.value); });

// 딱지 붙이기 — 받침에서 끌어 풍선 위에 놓기(누르기만 해도 붙음)
const ghost = $('ghost');
let drag = null;
document.querySelectorAll('.tsk').forEach(b => {
  b.addEventListener('pointerdown', e => {
    if (locked()) return;
    e.preventDefault();
    b.setPointerCapture?.(e.pointerId);
    drag = { n: +b.dataset.n, x0: e.clientX, y0: e.clientY, moved: false, btn: b };
    sfx.tok();
  });
  b.addEventListener('pointermove', e => {
    if (!drag || drag.btn !== b) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) {
      drag.moved = true;
      ghost.hidden = false; ghost.textContent = drag.n; ghost.style.setProperty('--c', b.style.getPropertyValue('--c'));
      b.classList.add('lifted');
    }
    if (drag.moved) { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; }
  });
  const end = e => {
    if (!drag || drag.btn !== b) return;
    const d = drag; drag = null;
    ghost.hidden = true; b.classList.remove('lifted');
    if (e.type === 'pointercancel') return;
    tryAttach(d.n, d.moved ? { x: e.clientX, y: e.clientY } : null);
  };
  b.addEventListener('pointerup', end);
  b.addEventListener('pointercancel', end);
  b.addEventListener('click', e => { if (e.detail === 0 && !locked()) tryAttach(+b.dataset.n, null); });
});
let sayTimer = 0;
function say(html) {
  const el = $('bubble');
  el.innerHTML = html; el.hidden = false;
  clearTimeout(sayTimer); sayTimer = setTimeout(() => { el.hidden = true; }, 2600);
}
function tryAttach(n, pt) {
  if (S.b.placed.includes(n) || locked()) return;
  if (S.b.D < SMALL[0]) { sfx.thud(); say('바람을 약간 더 넣고 붙여요 <small>(상태 띠가 \'약간\'에 오면)</small>'); return; }
  if (pt) {
    const c = ball.balloonScreen();
    if (Math.hypot(pt.x - c.x, pt.y - c.y) > c.r * 1.08) { sfx.thud(); say('풍선 위 점선 자리에 놓아요'); return; }
  }
  S.b.placed.push(n);
  ball.setPlaced(S.b.placed);
  ball.frontView();
  sfx.pop();
  if (S.b.placed.length === 3) toast('딱지 3개를 모두 붙였어요! 이제 📏 줄자로 딱지 사이 거리를 재요', 2800);
  renderBalloonPanel(); pushState();
}

// 줄자
$('btnTape').addEventListener('click', () => {
  if (locked()) return;
  if (!S.b.tapeOn && S.b.placed.length < 3) { sfx.thud(); toast('딱지 1·2·3을 먼저 풍선에 붙여요'); return; }
  S.b.tapeOn = !S.b.tapeOn;
  S.b.first = null;
  if (!S.b.tapeOn) { S.b.pair = ''; ball.setTape(null); sound.off(); } else { sound.click(); toast('딱지 두 개를 차례로 눌러 줄자를 이어요', 2200); }
  renderBalloonPanel(); pushState();
});
function tapeClick(n) {
  if (!S.b.tapeOn) { sfx.tok(); toast('📏 줄자를 켜고 딱지를 눌러요', 1800); return; }
  if (S.b.first == null) {
    S.b.first = n; S.b.pair = ''; ball.setTape(null);
    sound.click();
  } else if (S.b.first === n) {
    S.b.first = null; sound.softLow();
  } else {
    const a = Math.min(S.b.first, n), b = Math.max(S.b.first, n);
    S.b.pair = `${a}-${b}`; S.b.first = null;
    ball.setTape(S.b.pair, true);
    sfx.ratchet(); setTimeout(() => sound.ding(), 560);
  }
  renderBalloonPanel(); pushState();
}

// 표에 기록
$('btnRecord').addEventListener('click', () => {
  if (locked()) return;
  const D = S.b.D, p = S.b.pair, tb = S.b.table, z = zoneOf(D);
  if (!p) { sfx.thud(); toast(S.b.tapeOn ? '딱지 두 개를 눌러 줄자를 먼저 이어요' : '📏 줄자로 두 딱지를 먼저 이어요'); return; }
  if (z !== 'small' && z !== 'big') { sfx.thud(); toast(`지름이 '약간 불었을 때'(16~22 cm)나 '크게 불었을 때'(26~32 cm)일 때 기록해요`, 3000); return; }
  const fullBefore = rowFull(tb.small) && rowFull(tb.big);
  const v = surfaceCm(D, p);
  if (z === 'small') {
    if (tb.small.d != null && tb.small.d !== D) { tb.small = emptyRow(); toast('지름이 달라져 1행을 새로 채워요', 2400); }
    if (tb.big.d != null && tb.big.d < D + 6) { tb.big = emptyRow(); toast('크게 불었을 때 지름이 1행보다 6 cm 이상 커야 해서 2행을 비웠어요', 3000); }
    tb.small.d = D; tb.small[KEY[p]] = v;
  } else {
    if (tb.small.d != null && D < tb.small.d + 6) { sfx.thud(); toast(`1행 지름(${tb.small.d} cm)보다 6 cm 이상 크게 불어요`, 2600); return; }
    if (tb.big.d != null && tb.big.d !== D) { tb.big = emptyRow(); toast('지름이 달라져 2행을 새로 채워요', 2400); }
    tb.big.d = D; tb.big[KEY[p]] = v;
  }
  sound.record();
  renderTable(z === 'small' ? 'rowSmall' : 'rowBig', KEY[p]);
  if (!fullBefore && rowFull(tb.small) && rowFull(tb.big)) { setTimeout(sfx.up3, 200); toast("두 줄을 다 채웠어요! '늘어난 거리' 줄을 비교해 보세요", 3200); }
  pushState();
});

function renderTable(flashRow, flashKey) {
  const tb = S.b.table;
  for (const [id, r, rng] of [['rowSmall', tb.small, SMALL], ['rowBig', tb.big, BIG]]) {
    const tr = $(id);
    tr.querySelector('small').textContent = r.d != null ? `(지름 ${r.d} cm)` : `(${rng[0]}~${rng[1]} cm)`;
    tr.querySelectorAll('td').forEach(td => {
      const v = r[td.dataset.k];
      td.textContent = v == null ? '' : f1(v);
      td.classList.toggle('new', id === flashRow && td.dataset.k === flashKey);
    });
  }
  const g = $('rowGrow'), full = rowFull(tb.small) && rowFull(tb.big);
  if (full) {
    g.innerHTML = '<th scope="row">늘어난 거리</th>' + PAIRS.map(p => `<td class="g">+${f1(Math.round((tb.big[KEY[p]] - tb.small[KEY[p]]) * 10) / 10)}</td>`).join('');
  } else g.innerHTML = '<th scope="row">늘어난 거리</th><td colspan="3" class="wait">두 줄을 채우면 나타나요</td>';
  g.classList.toggle('ready', full);
  const n = [tb.small, tb.big].reduce((a, r) => a + PAIRS.filter(p => r[KEY[p]] != null).length, 0);
  setText('recCount', `${n}/6칸`);
  $('concludeCard').classList.toggle('locked', !full);
  $('concludeLock').hidden = full;
  markOpts('concludeOpts', S.b.conclusion);
}
const tableCount = () => [S.b.table.small, S.b.table.big].reduce((a, r) => a + PAIRS.filter(p => r[KEY[p]] != null).length, 0);

function markOpts(id, v) { document.querySelectorAll(`#${id} [data-v]`).forEach(b => b.setAttribute('aria-pressed', String(String(b.dataset.v) === String(v)))); }
function bindOpts(id, fn) {
  document.querySelectorAll(`#${id} [data-v]`).forEach(b => b.addEventListener('click', () => {
    if (locked()) return;
    const lk = b.closest('.qcard.locked');
    if (lk) {
      sfx.thud(); toast(lk.querySelector('.q-lock').textContent, 2200);
      const q = lk.querySelector('.q-lock'); q.classList.remove('shake'); void q.offsetWidth; q.classList.add('shake');
      return;
    }
    fn(b.dataset.v); sound.soft(); markOpts(id, b.dataset.v); pushState();
  }));
}
bindOpts('concludeOpts', v => {
  S.b.conclusion = +v; renderPred();
  // 고른 뒤 근거를 짚어 줌(맞았는지는 보여 주지 않음)
  const g = $('rowGrow'); g.classList.remove('point'); void g.offsetWidth; g.classList.add('point');
  toast('내 답을 표의 늘어난 거리 줄(1과 2 · 1과 3 · 2와 3)과 견줘 봐요', 3000);
});

// 예상 카드
function renderPred() {
  const txt = S.b.pred
    ? `<span>내 예상: 건포도 사이 간격이 <b>${PRED[S.b.pred]}</b></span><button class="btn" data-open="1">바꾸기</button>`
    : '<span>아직 예상을 고르지 않았어요</span><button class="btn" data-open="1">예상하기</button>';
  // 정리를 고른 뒤에는 '처음 예상 ↔ 실험 뒤 내 정리'를 나란히 (맞았는지는 보이지 않음)
  const cmp = S.b.pred && S.b.conclusion
    ? `<span><em>처음 예상</em> 건포도 사이 거리가 <b>${PRED[S.b.pred]}</b><span class="vs"><em>실험 뒤 내 정리</em> 딱지 사이 거리는 <b>${CONC[S.b.conclusion]}</b></span></span><button class="btn" data-open="1">바꾸기</button>`
    : txt;
  for (const id of ['predLine1', 'predLine2']) {
    const h = id === 'predLine1' ? cmp : txt;
    $(id).classList.toggle('compare', id === 'predLine1' && h !== txt);
    $(id).innerHTML = h;
    $(id).querySelector('button').addEventListener('click', () => { if (locked()) return; showPredict(true); sound.click(); });
  }
  markOpts('predict', S.b.pred);
  $('firstPred').innerHTML = S.b.pred ? `처음 내 예상(건포도 사이 간격): <b>${PRED[S.b.pred]}</b> — 지금 생각과 비교해 봐요` : '처음 예상: 아직 고르지 않았어요 (① 탭 위쪽 [예상하기])';
}
function showPredict(on) { $('predict').hidden = !on; }
document.querySelectorAll('#predict [data-v]').forEach(b => b.addEventListener('click', () => {
  if (locked()) return;
  S.b.pred = b.dataset.v; sound.soft(); showPredict(false); renderPred(); pushState();
}));

// =============== 탭 ② 건포도 빵 ===============
const kSlider = $('kSlider');
const bread = createBread($('breadCanvas'), {
  isLocked: locked,
  getState: () => ({ k: kAnim ? kAnim.cur : S.r.k, obs: S.r.obs, rows: S.r.rows, measure: S.r.measure }),
  onPick: id => pickRaisin(id),
  onDecor: () => { sfx.tok(); toast('글자 이름표가 있는 건포도를 눌러요', 1800); },
});
const kNow = () => (kAnim ? kAnim.cur : S.r.k);

function pickRaisin(id) {
  const r = S.r;
  if (r.measure && r.obs) {
    if (id === r.obs) { sfx.tok(); toast("'내 은하'가 아닌 다른 건포도를 눌러요", 1800); return; }
    const before = dist0(byName(r.obs), byName(id)), after = Math.round(before * 2 * 10) / 10;
    const row = { id, before, after, grow: Math.round((after - before) * 10) / 10 };
    const i = r.rows.findIndex(x => x.id === id);
    if (i >= 0) r.rows[i] = row;
    else if (r.rows.length >= 4) { sfx.thud(); toast('표가 가득 찼어요. ✕로 줄을 지운 뒤 재요'); return; }
    else r.rows.push(row);
    sound.ding();
    renderBreadPanel(id); bread.draw(); pushState();
    return;
  }
  if (id === r.obs) { sfx.tok(); toast(`이미 '내 은하'(${id})예요. 다른 건포도를 누르면 바뀌어요`, 2000); return; }
  const had = r.obs && (kNow() > 1.001 || r.rows.length);
  stopBake();
  r.obs = id; r.k = 1; r.rows = [];
  bread.setView(id, true);
  sound.soft();
  if (had) toast(`'내 은하'를 ${id}${josaRo(id)} 바꿨어요 — 반죽을 1배로 되돌리고 비교 표를 비웠어요`, 3000);
  renderBreadPanel(); bread.draw(); pushState();
}

function setK(k, { fromAnim = false } = {}) {
  const r = S.r;
  if (!r.obs) { if (!fromAnim) { sfx.thud(); toast("먼저 건포도 하나를 눌러 '내 은하'로 정해요"); kSlider.value = 1; paintRange(kSlider); } return; }
  const prev = r.k;
  r.k = Math.round(clamp(k, 1, 2) * 10) / 10;
  if (!fromAnim && prev !== r.k) sound.tick(r.k - 1);
  afterK();
}
function afterK() {
  const r = S.r, k = kNow();
  if (k >= 1.5 - 1e-6 && r.obs && !r.seen.includes(r.obs)) {
    r.seen.push(r.obs);
    if (r.seen.length <= 3) toast(`'내 은하' ${r.obs}에서 본 모습 ✓ (${Math.min(3, r.seen.length)}/3)`, 2000);
  }
  if (k >= 2 - 1e-6 && !r.baked) r.baked = true;
  renderBreadPanel(); bread.draw(); pushState();
}
kSlider.addEventListener('input', () => { if (!locked()) { stopBake(); setK(+kSlider.value); } });

function startBake(to, dur) {
  if (!S.r.obs) { sfx.thud(); toast("먼저 건포도 하나를 눌러 '내 은하'로 정해요"); return; }
  stopBake();
  let from = S.r.k;
  if (to === 2 && from >= 2) from = 1;
  kAnim = { from, to, cur: from, t: 0, dur: dur * Math.abs(to - from) };
  if (kAnim.dur < 0.05) { kAnim = null; return; }
  sweepSnd = sound.sweep(); sweepSnd.set(from - 1);
  if (S.paused) sweepSnd.pause(true);
}
function stopBake() {
  if (!kAnim) return;
  S.r.k = Math.round(kAnim.cur * 10) / 10;
  kAnim = null;
  if (sweepSnd) { sweepSnd.stop(); sweepSnd = null; }
}
function stepBake(dt) {
  if (!kAnim || S.paused) return;
  const a = kAnim;
  a.t = Math.min(1, a.t + dt / a.dur);
  a.cur = a.from + (a.to - a.from) * ease.inOutCubic(a.t);
  if (sweepSnd) sweepSnd.set(a.cur - 1);
  const k1 = Math.round(a.cur * 10) / 10;
  if (k1 !== S.r.k) S.r.k = k1;
  if (a.t >= 1) { kAnim = null; S.r.k = a.to; if (sweepSnd) { sweepSnd.stop(); sweepSnd = null; } sound.ding(); }
  afterK();
}
$('btnBake').addEventListener('click', () => { if (!locked()) startBake(2, 3); });
$('btnUnbake').addEventListener('click', () => { if (!locked()) { if (S.r.k <= 1) { sfx.tok(); return; } startBake(1, 1); sound.swishDown(); } });
$('btnMeasure').addEventListener('click', () => {
  if (locked()) return;
  if (!S.r.obs) { sfx.thud(); toast("먼저 건포도 하나를 눌러 '내 은하'로 정해요"); return; }
  S.r.measure = !S.r.measure; S.r.measure ? sound.click() : sound.off();
  if (S.r.measure) toast("'내 은하'와 거리를 잴 건포도를 눌러요 (파란 동그라미)", 2200);
  renderBreadPanel(); bread.draw(); pushState();
});

let lastRowsKey = null;
function renderBreadPanel(flashId) {
  const r = S.r, k = kNow();
  setText('roObs', r.obs ? `건포도 ${r.obs}` : '고르지 않음');
  setText('roSeen', `${Math.min(r.seen.length, 99)}/3`);
  setText('roSeenList', r.seen.length ? r.seen.join(' · ') : '1.5배 이상 부풀려 보기');
  setText('kOut', `${(Math.round(k * 10) / 10).toFixed(1)}배`);
  if (Math.abs(+kSlider.value - k) > 0.049) kSlider.value = Math.round(k * 10) / 10;
  paintRange(kSlider);
  setText('btnBake', kAnim && kAnim.to === 2 ? '⏳ 굽는 중…' : '▶ 굽기');
  $('btnMeasure').setAttribute('aria-pressed', String(r.measure));
  setText('btnMeasure', r.measure ? '📏 재기 끄기' : '📏 거리 재기');
  const tb = $('bTable').tBodies[0];
  const rkey = r.obs + '|' + JSON.stringify(r.rows) + '|' + (flashId || '');
  if (rkey !== lastRowsKey || flashId) { lastRowsKey = rkey; tb.innerHTML = '';
  for (const row of r.rows) {
    const tr = document.createElement('tr');
    if (row.id === flashId) tr.className = 'new';
    tr.innerHTML = `<td>${r.obs} → ${row.id}</td><td>${f1(row.before)}</td><td>${f1(row.after)}</td><td class="g">+${f1(row.grow)}</td>` +
      `<td class="del"><button aria-label="${row.id} 줄 지우기" title="이 줄 지우기">✕</button></td>`;
    tr.querySelector('button').addEventListener('click', () => {
      if (locked()) return;
      r.rows = r.rows.filter(x => x !== row); sound.softLow(); renderBreadPanel(); bread.draw(); pushState();
    });
    tb.appendChild(tr);
  }
  }
  setText('bCount', `${r.rows.length}/4줄`);
  $('bEmpty').hidden = r.rows.length > 0;
  const open = r.seen.length >= 3;
  $('centerCard').classList.toggle('locked', !open);
  $('centerLock').hidden = open;
  setText('centerLock', `'내 은하'를 3개 이상 바꿔 1.5배 넘게 부풀려 보면 열려요 (${Math.min(3, r.seen.length)}/3)`);
  markOpts('centerOpts', r.center);
}
bindOpts('centerOpts', v => {
  S.r.center = +v;
  const e = $('roSeen').closest('.ro'); e.classList.remove('point'); void e.offsetWidth; e.classList.add('point');
  toast(`내 답을 '내 은하'를 바꿔 본 건포도들(${S.r.seen.join(' · ')})에서 본 화살표와 견줘 봐요`, 3200);
});

// =============== 탭 ③ 시간 되감기 ===============
const tSlider = $('tSlider');
const MARKS = [100, 75, 50, 25];
function setS(s, { fromAnim = false } = {}) {
  const t = S.t, prev = t.s;
  t.s = clamp(Math.round(s), 0, 100);
  ball.setUniverse(t.s, false);
  if (!fromAnim && prev !== t.s) sound.tick(t.s / 100);
  // 되감는 동안 지나온 크기를 띠에 남김
  if (t.s < prev) for (const m of MARKS) if (prev >= m && t.s <= m && !t.marks.includes(m)) t.marks.push(m);
  if (t.s === 0 && prev !== 0) {
    t.fromZero = true;
    if (!t.reached) { t.reached = true; }
    sound.bell(); sound.sparkle();
    toast('대폭발! 우주가 한 점에 모였어요. 이제 ▶ 재생으로 지금까지 시간을 흘려 봐요', 3400);
  }
  if (t.s === 100 && prev !== 100 && t.fromZero) {
    t.fromZero = false;
    if (!t.forwardDone) { t.forwardDone = true; sound.chime(); toast('대폭발에서 지금까지 — 우주는 계속 커지고 있어요', 3000); }
  }
  renderRewindPanel();
  pushState();
}
let lastMarks = null;
function renderRewindPanel() {
  const t = S.t;
  setText('roSize', `지금의 ${t.s}%`);
  setText('roGap', `지금의 ${t.s}%`);
  setText('tOut', t.s === 100 ? '지금' : t.s === 0 ? '대폭발' : `과거 (우주 크기 ${t.s}%)`);
  if (+tSlider.value !== t.s) tSlider.value = t.s;
  paintRange(tSlider);
  $('tsNow').style.left = `${t.s}%`;
  // 지나온 크기 원: 지름을 우주 크기(%)에 비례 (100% = 28px)
  const marks = [...t.marks].sort((a, b) => a - b).map(m => `<span style="left:${m}%;--d:${(m * 0.28).toFixed(1)}px"></span>`).join('') +
    (t.reached ? '<span class="bang" style="left:0%"></span>' : '');
  if (marks !== lastMarks) { lastMarks = marks; $('tsMarks').innerHTML = marks; }
  const open = t.reached && t.forwardDone;
  $('bbDef').hidden = !t.forwardDone;
  $('summaryCard').classList.toggle('locked', !open);
  $('summaryLock').hidden = open;
  setText('btnRewind', tAnim && tAnim.to === 0 ? '⏸ 멈추기' : '⏪ 되감기');
  setText('btnForward', tAnim && tAnim.to === 100 ? '⏸ 멈추기' : '▶ 재생');
  markOpts('galOpts', t.galaxy); markOpts('trendOpts', t.trend);
}
tSlider.addEventListener('input', () => { if (!locked()) { stopTime(); setS(+tSlider.value); } });
function startTime(to) {
  stopTime();
  const from = S.t.s;
  if (from === to) { sfx.tok(); return; }
  tAnim = { from, to, t: 0, dur: 4 * Math.abs(to - from) / 100, cur: from };
  sweepSnd = sound.sweep(); sweepSnd.set(from / 100);
  if (S.paused) sweepSnd.pause(true);
  renderRewindPanel();
}
function stopTime() {
  if (!tAnim) return;
  tAnim = null;
  if (sweepSnd) { sweepSnd.stop(); sweepSnd = null; }
  renderRewindPanel();
}
function stepTime(dt) {
  if (!tAnim || S.paused) return;
  const a = tAnim;
  a.t = Math.min(1, a.t + dt / a.dur);
  const v = a.from + (a.to - a.from) * a.t;          // 일정하게 줄어들고 커지는 것으로 단순화
  if (sweepSnd) sweepSnd.set(v / 100);
  const done = a.t >= 1;
  if (done) { tAnim = null; if (sweepSnd) { sweepSnd.stop(); sweepSnd = null; } }
  setS(done ? a.to : v, { fromAnim: true });
}
$('btnRewind').addEventListener('click', () => { if (locked()) return; if (tAnim && tAnim.to === 0) { stopTime(); return; } startTime(0); });
$('btnForward').addEventListener('click', () => {
  if (locked()) return;
  if (tAnim && tAnim.to === 100) { stopTime(); return; }
  if (S.t.s === 100) { toast('지금(100%)이에요. 먼저 ⏪ 되감기로 과거로 가 봐요', 2200); sfx.tok(); return; }
  startTime(100);
});
bindOpts('galOpts', v => { S.t.galaxy = +v; });
bindOpts('trendOpts', v => { S.t.trend = v; });

// =============== 공통 ===============
function setMode(mode, quiet = false) {
  S.mode = mode;
  $('app').dataset.mode = mode;
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.mode === mode)));
  $('ballView').hidden = mode === 'bread';
  $('breadView').hidden = mode !== 'bread';
  $('balloonPanel').hidden = mode !== 'balloon';
  $('breadPanel').hidden = mode !== 'bread';
  $('rewindPanel').hidden = mode !== 'rewind';
  stopHold();
  if (mode !== 'bread') stopBake();
  if (mode !== 'rewind') stopTime();
  showPredict(mode === 'balloon' && !S.b.pred && !locked());
  if (mode === 'bread') { requestAnimationFrame(() => { bread.layout(); }); renderBreadPanel(); }
  else { ball.setMode(mode === 'balloon' ? 'lab' : 'cosmos'); ball.resize(); if (mode === 'rewind') { ball.setUniverse(S.t.s, true); renderRewindPanel(); } }
  if (!quiet) sound.whoosh();
  syncTabs(); placeToast();
  pushState();
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
  if (t.dataset.mode !== S.mode) setMode(t.dataset.mode);
  else { sound.click(); toast(`지금 ${t.textContent.replace(' 🏅', '').trim()} 탭이에요`, 1400); }
}));
function arrowNav(sel, isOn) {
  const items = () => [...document.querySelectorAll(sel)];
  const sync = () => items().forEach(b => { b.tabIndex = isOn(b) ? 0 : -1; });
  items().forEach(b => b.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!k) return;
    e.preventDefault();
    const list = items(), n = list[(list.indexOf(b) + k + list.length) % list.length];
    n.focus(); n.click(); sync();
  }));
  return sync;
}
const syncTabs = arrowNav('.tab', b => b.getAttribute('aria-selected') === 'true');

function setPaused(p) {
  S.paused = p;
  $('btnPlay').textContent = p ? '▶' : '⏸';
  $('btnPlay').title = p ? '재생 (스페이스바)' : '일시정지 (스페이스바)';
  $('btnPlay').setAttribute('aria-label', p ? '재생' : '일시정지');
  if (sweepSnd && (kAnim || tAnim)) sweepSnd.pause(p);
  if (p) toast('일시정지했어요 — 굽기·시간 되감기/재생 애니메이션이 멈춰요', 1800);
}
$('btnPlay').addEventListener('click', () => { setPaused(!S.paused); sound.click(); });
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || locked()) return;
  const t = e.target;
  if (t && (t.tagName === 'BUTTON' || t.tagName === 'INPUT' || t.tagName === 'A')) return;
  e.preventDefault(); setPaused(!S.paused); sound.click();
});

function updateMuteBtn() { $('btnMute').textContent = sound.muted ? '🔇' : '🔊'; $('btnMute').setAttribute('aria-pressed', String(sound.muted)); }
$('btnMute').addEventListener('click', () => { sound.toggleMute(); updateMuteBtn(); sound.click(); });
updateMuteBtn();

function applyQuality(q) {
  S.quality = q;
  $('btnQuality').querySelector('.lbl').textContent = `품질: ${q === 'high' ? '높음' : '낮음'}`;
  $('btnQuality').setAttribute('aria-pressed', String(q === 'low'));
  ball.applyQuality(q);
  bread.setQuality(q);
}
$('btnQuality').addEventListener('click', () => { applyQuality(S.quality === 'high' ? 'low' : 'high'); sound.click(); });

// 초기화 메뉴
const menu = $('resetMenu');
function setMenu(open, confirmStep = false) {
  menu.hidden = !open;
  $('resetChoices').hidden = confirmStep;
  $('resetConfirm').hidden = !confirmStep;
  $('btnReset').setAttribute('aria-expanded', String(open));
}
$('btnReset').addEventListener('click', e => { e.stopPropagation(); setMenu(menu.hidden); sound.click(); });
document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('.reset-wrap')) setMenu(false); });
function resetBalloon() {
  stopHold();
  Object.assign(S.b, { placed: [], tapeOn: false, first: null, pair: '', table: { small: emptyRow(), big: emptyRow() }, conclusion: 0 });
  ball.setPlaced([]); ball.setTape(null); ball.frontView();
  setD(D0, { silent: true });
  renderTable();
}
function resetBread() {
  stopBake();
  Object.assign(S.r, { obs: '', k: 1, seen: [], rows: [], measure: false, center: 0, baked: false });
  renderBreadPanel(); bread.draw();
}
function resetRewind() {
  stopTime();
  Object.assign(S.t, { s: 100, reached: false, fromZero: false, forwardDone: false, marks: [], galaxy: 0, trend: '' });
  ball.setUniverse(100, S.mode !== 'rewind');
  renderRewindPanel();
}
$('btnResetTab').addEventListener('click', () => {
  if (locked()) return;
  setMenu(false);
  ({ balloon: resetBalloon, bread: resetBread, rewind: resetRewind })[S.mode]();
  sound.reset(); toast('이 탭을 처음 상태로 돌렸어요'); pushState();
});
$('btnResetAll').addEventListener('click', () => { setMenu(true, true); sound.click(); $('btnResetYes').focus(); });
$('btnResetNo').addEventListener('click', () => { setMenu(false); sound.click(); $('btnReset').focus(); });
$('btnResetYes').addEventListener('click', () => {
  if (locked()) return;
  setMenu(false);
  resetBalloon(); resetBread(); resetRewind();
  S.b.pred = ''; renderPred();
  setMode('balloon', true); setPaused(false);
  sound.reset(); toast(`실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`, 3000);
  pushState(); save.saveNow(snapshot);
});
$('btnResetWipe').addEventListener('click', () => {
  if (locked()) return;
  setMenu(false);
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
});

window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('missionPop').hidden) closeMissions();
  else if (!menu.hidden) { setMenu(false); $('btnReset').focus(); }
  else if (!$('predict').hidden && S.b.pred) showPredict(false);
});

// 잠금 — 탭 보기·소리·화질·미션 목록만
const ALLOW_LOCKED = '.tab, #btnMute, #btnQuality, #btnMission, #missionPop';
const blockedTarget = t => t && t.closest && t.closest('#app') && !t.closest(ALLOW_LOCKED);
['click', 'input', 'change', 'pointerdown'].forEach(type => document.addEventListener(type, e => {
  if (locked() && blockedTarget(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true));
window.addEventListener('keydown', e => {
  if (!locked() || e.key === 'Tab' || e.key === 'Shift') return;
  if (blockedTarget(e.target) || (e.code === 'Space' && e.target === document.body)) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
Bridge.onLock = () => applyLock();
function applyLock() {
  if (save.paused) return;
  save.saveNow(snapshot); save.paused = true;
  guide && guide.hide();
  stopHold(); stopBake(); stopTime();
  ball.setEnabled(false);
  document.querySelectorAll('#app input').forEach(i => { i.disabled = true; });
  setMenu(false); showPredict(false);
}
new MutationObserver(() => { if (document.documentElement.classList.contains('sim-locked')) applyLock(); })
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

// ---------------- 미션 ----------------
const GROUPS = [
  { tab: 'balloon', num: '①', name: '① 풍선 실험' },
  { tab: 'bread', num: '②', name: '② 건포도 빵' },
  { tab: 'rewind', num: '③', name: '③ 시간 되감기' },
];
const MISSIONS = [
  { id: 'b_pred', label: '예상', tab: 'balloon', text: '건포도 사이 간격이 어떻게 변할지 예상하기', ok: () => !!S.b.pred },
  { id: 'b_stick', label: '딱지붙이기', tab: 'balloon', text: '바람을 약간 넣고 딱지 1·2·3 붙이기', ok: () => S.b.placed.length === 3 },
  { id: 'b_meas1', label: '약간재기', tab: 'balloon', text: '약간 불었을 때 세 거리를 재어 표에 기록하기', ok: () => rowFull(S.b.table.small) && zoneOf(S.b.table.small.d) === 'small' },
  { id: 'b_meas2', label: '크게재기', tab: 'balloon', text: '풍선을 더 크게 불고 세 거리를 다시 재기',
    ok: () => { const t = S.b.table; return rowFull(t.big) && t.big.d >= BIG[0] && (t.small.d == null || t.big.d >= t.small.d + 6); } },
  { id: 'b_conclude', label: '정리①', tab: 'balloon', text: '풍선이 커질 때 딱지 사이 간격 변화 고르기', ok: () => S.b.conclusion > 0 },
  { id: 'r_pick', label: '내은하', tab: 'bread', text: "건포도 하나를 '내 은하'로 고르기", ok: () => !!S.r.obs },
  { id: 'r_bake', label: '굽기', tab: 'bread', text: '반죽을 2배로 부풀려 화살표 보기', ok: () => S.r.baked },
  { id: 'r_far', label: '거리비교', tab: 'bread', text: '가까운 건포도와 먼 건포도의 늘어난 거리 비교하기',
    ok: () => { const b = S.r.rows.map(x => x.before); return b.length >= 2 && Math.max(...b) >= 1.5 * Math.min(...b); } },
  { id: 'r_three', label: '기준바꾸기', tab: 'bread', text: '다른 건포도로 기준을 바꿔 3개 이상에서 보고 질문에 답하기', ok: () => S.r.seen.length >= 3 && S.r.center > 0 },
  { id: 't_rewind', label: '되감기', tab: 'rewind', text: '시간을 거꾸로 돌려 우주가 한 점이 될 때까지', ok: () => S.t.reached },
  { id: 't_forward', label: '재생', tab: 'rewind', text: '대폭발에서 지금까지 다시 재생하기', ok: () => S.t.forwardDone },
  { id: 't_summary', label: '정리③', tab: 'rewind', text: '배운 내용 정리 두 가지 답하기', ok: () => S.t.galaxy > 0 && !!S.t.trend },
];

// 힌트 — 어디를 어떻게 조작하는지만
const blowHint = (txt) => ({ target: '#btnBlow', action: 'click', text: txt });
function measHint(which) {
  return () => {
    const D = S.b.D, t = S.b.table;
    if (which === 'small') {
      if (D < SMALL[0]) return blowHint("<b>🎈 바람 넣기</b>를 누르고 있으면 바람이 들어가요. 상태 띠가 <b>'약간'</b>에 올 때까지");
      if (D > SMALL[1]) return { target: '#btnDeflate', action: 'click', text: "<b>💨 바람 빼기</b>를 눌러 상태 띠가 <b>'약간'</b>에 오게 해요" };
    } else {
      const need = Math.max(BIG[0], t.small.d != null ? t.small.d + 6 : BIG[0]);
      if (D < need) return blowHint("상태 띠가 <b>'크게'</b>에 올 때까지 <b>🎈 바람 넣기</b>를 누르고 있어요");
    }
    if (!S.b.tapeOn) return { target: '#btnTape', action: 'click', text: '<b>📏 줄자</b>를 켜요' };
    const row = t[which];
    const missing = PAIRS.filter(p => row.d !== D || row[KEY[p]] == null);
    const p = missing[0];
    if (p && S.b.pair !== p) {
      const [a, b] = p.split('-').map(Number), n = S.b.first === a ? b : a;
      return { target: () => ball.stickerBtn(n), action: 'click', text: '두 딱지를 차례로 눌러 줄자를 이어요' };
    }
    return { target: '#btnRecord', action: 'click', text: '값이 떴으면 <b>📝 표에 기록</b>을 눌러요' };
  };
}
// 기준 건포도 화면에서 고르기
const visRaisins = () => bread.visibleNamed().filter(r => r.id !== S.r.obs);
const near = (list, x, y) => list.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
function raisinPt(id) { return () => bread.pointOf(id); }
const HINTS = {
  b_pred: () => (!$('predict').hidden
    ? { target: '#predict .pc-opts', action: 'look', text: '반죽이 부풀면 건포도 사이가 어떻게 될지 내 생각을 하나 골라요' }
    : { target: '#predLine1 button', action: 'click', text: '<b>예상하기</b>를 눌러 먼저 예상을 골라요' }),
  b_stick: () => {
    if (S.b.D < SMALL[0]) return blowHint("버튼을 누르고 있으면 바람이 들어가요. 상태 띠가 <b>'약간'</b>에 올 때까지");
    const n = [1, 2, 3].find(k => !S.b.placed.includes(k));
    return { target: `.tsk[data-n="${n}"]`, action: 'drag', toPoint: () => ball.slotPoint(n), text: '딱지를 끌어 풍선 위 점선 동그라미에 놓아요' };
  },
  b_meas1: measHint('small'),
  b_meas2: measHint('big'),
  b_conclude: { target: '#concludeOpts', action: 'click', text: "표의 <b>늘어난 거리</b> 줄을 보고 하나 골라요" },
  r_pick: () => {
    const c = $('breadCanvas').getBoundingClientRect(), list = bread.visibleNamed();
    const r = near(list.map(x => ({ ...x, ...bread.pointOf(x.id) })).filter(x => x.x != null), c.left + c.width / 2, c.top + c.height / 2)[0];
    return r ? { point: raisinPt(r.id), action: 'click', text: "아무 건포도나 하나 눌러 '내 은하'로 정해요" } : { target: '#breadCanvas', action: 'click', text: "아무 건포도나 하나 눌러 '내 은하'로 정해요" };
  },
  r_bake: { target: '#btnBake', action: 'click', text: '빵을 구워(부풀려) 다른 건포도가 어떻게 되는지 봐요' },
  r_far: () => {
    if (!S.r.measure) return { target: '#btnMeasure', action: 'click', text: '<b>📏 거리 재기</b>를 켜요' };
    const o = byName(S.r.obs), cand = visRaisins().map(r => ({ id: r.id, d: dist0(o, r) })).filter(r => bread.pointOf(r.id));
    cand.sort((a, b) => a.d - b.d);
    if (!cand.length) return { target: '#breadCanvas', action: 'look', text: '가까운 건포도 하나, 먼 건포도 하나를 재요' };
    const rows = S.r.rows;
    let pick = cand[0];
    if (rows.length) {
      const b = rows[0].before;
      pick = cand.slice().reverse().find(r => r.d >= 1.5 * b) || cand.find(r => r.d * 1.5 <= b) || cand[cand.length - 1];
    }
    return { point: raisinPt(pick.id), action: 'click', text: rows.length ? '이번에는 거리가 꽤 다른 건포도를 하나 더 재요' : '가까운 건포도 하나, 먼 건포도 하나를 재요' };
  },
  r_three: () => {
    const n = Math.min(3, S.r.seen.length);
    if (n >= 3) return { target: '#centerOpts', action: 'click', text: '여러 건포도에서 본 모습을 떠올리며 질문에 답해요' };
    if (S.r.measure) return { target: '#btnMeasure', action: 'click', text: "'내 은하'를 바꾸려면 먼저 <b>재기 끄기</b>를 눌러요" };
    if (S.r.obs && !S.r.seen.includes(S.r.obs)) return { target: '#btnBake', action: 'click', text: `이 '내 은하'에서 다시 부풀려 봐요 (${n}/3)` };
    const c = $('breadCanvas').getBoundingClientRect();
    const cand = visRaisins().filter(r => !S.r.seen.includes(r.id)).map(r => ({ id: r.id, ...bread.pointOf(r.id) })).filter(r => r.x != null);
    const far = near(cand, c.left + c.width / 2, c.top + c.height / 2).reverse().find(r => r.x > c.left + 60 && r.x < c.right - 60 && r.y > c.top + 80 && r.y < c.bottom - 40) || cand[0];
    return far ? { point: raisinPt(far.id), action: 'click', text: `다른 건포도를 '내 은하'로 바꾸고 다시 부풀려 봐요 (${n}/3)` } : { target: '#breadCanvas', action: 'click', text: `다른 건포도를 '내 은하'로 바꾸고 다시 부풀려 봐요 (${n}/3)` };
  },
  t_rewind: { target: '#tSlider', action: 'slide', text: '시간을 과거로 돌리며(왼쪽 끝까지) 우주 크기를 지켜봐요 — <b>⏪ 되감기</b>를 눌러도 돼요' },
  t_forward: () => (S.t.s === 0 || S.t.fromZero
    ? { target: '#btnForward', action: 'click', bubble: 'above', text: '대폭발부터 지금까지 시간을 흘려 봐요' }
    : { target: '#btnRewind', action: 'click', text: '먼저 대폭발(0%)까지 되감은 뒤 <b>▶ 재생</b>해요' }),
  t_summary: () => (!S.t.galaxy
    ? { target: '#galOpts', action: 'look', text: '① 물음의 보기 중 하나를 골라요' }
    : { target: '#trendOpts', action: 'look', text: '② 물음에도 답하고, 아래 처음 예상과 비교해 봐요' }),
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
const numOf = tab => GROUPS.find(g => g.tab === tab).num;
let missionKey = '', guide = null;
function progressExtra() {
  return {
    table: `${tableCount()}/6`,
    observers: S.r.seen.length,
    prediction: S.b.pred,
    bigMissions: GROUPS.map(g => g.num + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  if (!locked()) for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!locked()) {
      const steps = {}, labels = {};
      MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      Bridge.progress(steps, labels, progressExtra());
    }
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
    setTimeout(() => {
      if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 ${GROUPS.length}개·소미션 ${n}개`, 4200); sound.chime(); sound.bell(); }
      else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sound.chime(); sound.bell(); }
      else { toast(`✓ 미션 완료: ${numOf(m.tab)} ${m.text} (${n}/${MISSIONS.length})`, 3200); sound.ding(); }
      const chip = $('btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    }, 900);
    save.saveNow(snapshot);
  }
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  setText('mCount', `${n}/${N}`);
  setText('mpSum', n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`);
  $('mBar').style.width = `${(n / N) * 100}%`;
  $('btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tab').forEach(b => {
    const g = GROUPS.find(x => x.tab === b.dataset.mode), d = g && groupDone(g);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  document.querySelectorAll('#steps li').forEach(li => li.classList.toggle('done', MDONE.has(li.dataset.m)));
  const next = guide ? guide.next() : MISSIONS.find(m => !MDONE.has(m.id));
  $('mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span>${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  guide && guide.refresh();
}
function openMissions() {
  renderMissions();
  const cr = $('btnMission').getBoundingClientRect();
  $('missionPop').style.top = `${Math.round(cr.bottom + 6)}px`;
  $('missionPop').hidden = false; $('btnMission').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeMissions() { if ($('missionPop').hidden) return; $('missionPop').hidden = true; $('btnMission').setAttribute('aria-expanded', 'false'); }
$('btnMission').addEventListener('click', e => { e.stopPropagation(); setMenu(false); $('missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b) return;
  closeMissions();
  if (b.dataset.tab !== S.mode) setMode(b.dataset.tab); else sound.click();
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

// ---------------- 이어 하기 (키 science-sim:save:15-3-7-2-01-old, 버전 1) ----------------
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return {
    missions: [...MDONE], mode: S.mode,
    b: { D: S.b.D, placed: S.b.placed, tapeOn: S.b.tapeOn, pair: S.b.pair, table: S.b.table, pred: S.b.pred, conclusion: S.b.conclusion, orbited: S.b.orbited },
    r: { obs: S.r.obs, k: kNow(), seen: S.r.seen, rows: S.r.rows, center: S.r.center, baked: S.r.baked },
    t: { s: S.t.s, reached: S.t.reached, fromZero: S.t.fromZero, forwardDone: S.t.forwardDone, marks: S.t.marks, galaxy: S.t.galaxy, trend: S.t.trend },
  };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    const B = d.b || {}, R = d.r || {}, T = d.t || {};
    if (Number.isFinite(B.D)) S.b.D = clamp(Math.round(B.D), D_MIN, D_MAX);
    if (Array.isArray(B.placed)) S.b.placed = B.placed.filter(n => [1, 2, 3].includes(n));
    const okRow = r => { const o = emptyRow(); if (r && Number.isFinite(r.d)) { o.d = r.d; PAIRS.forEach(p => { const v = r[KEY[p]]; if (Number.isFinite(v)) o[KEY[p]] = surfaceCm(r.d, p); }); } return o; };
    if (B.table) S.b.table = { small: okRow(B.table.small), big: okRow(B.table.big) };
    if (S.b.placed.length === 3) { S.b.tapeOn = !!B.tapeOn; if (S.b.tapeOn && PAIRS.includes(B.pair)) S.b.pair = B.pair; }
    if (B.pred in PRED) S.b.pred = B.pred;
    S.b.conclusion = clamp(+B.conclusion || 0, 0, 4);
    S.b.orbited = !!B.orbited;
    if (byName(R.obs)) S.r.obs = R.obs;
    if (S.r.obs && Number.isFinite(R.k)) S.r.k = Math.round(clamp(R.k, 1, 2) * 10) / 10;
    if (Array.isArray(R.seen)) S.r.seen = [...new Set(R.seen.filter(byName))];
    if (S.r.obs && Array.isArray(R.rows)) S.r.rows = R.rows.filter(x => x && byName(x.id) && x.id !== S.r.obs).slice(0, 4).map(x => {
      const before = dist0(byName(S.r.obs), byName(x.id)), after = Math.round(before * 20) / 10;
      return { id: x.id, before, after, grow: Math.round((after - before) * 10) / 10 };
    });
    S.r.center = clamp(+R.center || 0, 0, 3); S.r.baked = !!R.baked;
    if (Number.isFinite(T.s)) S.t.s = clamp(Math.round(T.s), 0, 100);
    S.t.reached = !!T.reached; S.t.fromZero = !!T.fromZero; S.t.forwardDone = !!T.forwardDone;
    if (Array.isArray(T.marks)) S.t.marks = T.marks.filter(m => MARKS.includes(m));
    S.t.galaxy = clamp(+T.galaxy || 0, 0, 4); S.t.trend = ['expand', 'shrink'].includes(T.trend) ? T.trend : '';
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}

// ---------------- 알림 위치 · 크기 변화 ----------------
function placeToast() {
  const t = document.querySelector('.toast'), r = $('scene').getBoundingClientRect();
  if (!t || !r.width) return;
  // 장면 아래쪽(실험 순서·건포도 이름표·풍선 꼭대기를 가리지 않게). 탭 ①은 딱지 받침, 탭 ③은 시간 띠 위로
  const side = S.mode === 'balloon' ? 200 : 20, bottom = S.mode === 'rewind' ? 104 : 10;
  t.style.left = `${r.left + r.width / 2}px`;
  t.style.top = 'auto';
  t.style.bottom = `${Math.max(8, innerHeight - r.bottom + bottom)}px`;
  t.style.maxWidth = `${Math.max(240, r.width - side * 2)}px`;
}
const ro = new ResizeObserver(() => { placeToast(); ball.resize(); if (S.mode === 'bread') bread.layout(); });
ro.observe($('scene'));
window.addEventListener('resize', placeToast);

// ---------------- 반복 ----------------
const fps = new FpsMonitor(() => {
  if (S.quality !== 'high') return;
  applyQuality('low');
  toast('화면이 느려서 그래픽 품질을 \'낮음\'으로 바꿨어요 (✨ 버튼으로 되돌릴 수 있어요)', 5000);
}, { threshold: 30, window: 2 });
let last = performance.now();
const warmUntil = last + 2000;
function loop(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  if (!document.hidden) {
    if (raw < 1 && now > warmUntil) fps.update(raw);
    stepHold(dt);
    stepBake(dt);
    stepTime(dt);
    if (S.mode === 'bread') bread.tick(dt, S.paused);
    else ball.render(dt, S.paused);
  }
  requestAnimationFrame(loop);
}

// 시작
const restored = restoreSaved();
applyQuality(S.quality);
ball.setPlaced(S.b.placed);
setD(S.b.D, { silent: true });
if (S.b.pair) ball.setTape(S.b.pair, false);
if (S.b.orbited) $('orbitHint').classList.add('gone');
renderTable();
renderPred();
if (S.r.obs) bread.setView(S.r.obs, false); else bread.setView('바', false);
renderBreadPanel();
ball.setUniverse(S.t.s, true);
renderRewindPanel();
placeToast();
setMode(restored && ['balloon', 'bread', 'rewind'].includes(restored.mode) ? restored.mode : 'balloon', true);
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => numOf(m.tab), currentTab: () => S.mode,
  tabButton: t => document.querySelector(`.tab[data-mode="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: sfx.hint }, locked,
  onShow: () => { if (!locked()) Bridge.setState({ simHints: { ...guide.count } }); },
});
checkMissions(true); renderMissions();
const hasWork = () => MDONE.size || S.b.pred || S.b.placed.length || S.b.D !== D0 || S.r.obs || S.t.s !== 100 || S.t.reached;
if (restored && hasWork()) {
  const t = new Date(restored.savedAt || Date.now());
  setTimeout(() => toast(`저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`, 3800), 400);
}
requestAnimationFrame(loop);

// 콘솔 확인용 (상태만)
window.__sim = { S, missions: MDONE, guide, ball, bread, RAISINS };
