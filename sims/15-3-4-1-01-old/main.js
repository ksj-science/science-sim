// 15-3-4-1-01-old 빛을 보는 눈 — 홍채·동공의 빛의 양 조절, 섬모체·수정체의 초점 조절
import { sound } from '../../lib/sound.js';
import { clamp, lerp, ease, toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import {
  makeView, drawEye, drawTag, drawLightRays, drawFocusRays, drawObject, drawCiliaryArrows,
  drawFront, paintFar, paintNear, drawLook, STRUCTS, PATH, G, lensHalfH,
} from './draw.js';

const UNIT = '15-3-4-1-01-old';
SimBridge.init(UNIT);
const $ = id => document.getElementById(id);
const isLocked = () => document.documentElement.classList.contains('sim-locked') || SimBridge.locked;

// ── 정한 값 (설계서 단계 표) ─────────────────────────────
const LEVELS = [
  { n: 1, name: '어두운 밤', icon: '🌙', d: 8.0, bright: 0.0, bg: ['#0b1230', '#17214a'] },
  { n: 2, name: '불 끈 방', icon: '🚪', d: 6.5, bright: 0.2, bg: ['#262c44', '#363d58'] },
  { n: 3, name: '교실', icon: '🏫', d: 5.0, bright: 0.5, bg: ['#b9c6d8', '#d4dde9'] },
  { n: 4, name: '흐린 날 바깥', icon: '☁️', d: 3.5, bright: 0.75, bg: ['#cfd7e2', '#e8edf3'] },
  { n: 5, name: '맑은 날 햇빛', icon: '☀️', d: 2.0, bright: 1.0, bg: ['#8fcaf5', '#e9f6ff'] },
];
const DISTS = [
  { cm: 25, label: '25 cm', obj: 'book', x: -16.2 },
  { cm: 50, label: '50 cm', obj: 'book', x: -18.0 },
  { cm: 100, label: '1 m', obj: 'book', x: -19.8 },
  { cm: 200, label: '2 m', obj: 'tree', x: -20.4 },
  { cm: 600, label: '6 m 이상', obj: 'tree', x: -21.8 },
];
const IRIS_TOTAL = Math.PI * 6 * 6;           // 홍채 바깥 지름 12.0 mm → 113.1 mm²
const MAX_AREA = 50.3;
const areaOf = d => Math.PI * (d / 2) ** 2;
const r1 = v => Math.round(v * 10) / 10;
const f1 = v => r1(v).toFixed(1);
const needOf = cm => (cm >= 600 ? 0 : 25 / cm);   // 필요한 조절 정도 n
const lensOf = c => 3.6 + 0.8 * (c / 100);          // 수정체 두께(mm), c = 섬모체 수축 %
function imagePosOf(c, cm) {
  const a = c / 100, n = needOf(cm);
  if (Math.abs(a - n) <= 0.06 + 1e-9) return 'retina';
  return a < n ? 'behind' : 'front';
}
const POS_TXT = { front: '망막 앞', retina: '망막에 맺힘', behind: '망막 뒤' };

// ── 상태 ───────────────────────────────────────────────
const S = { tab: 'structure', paused: false, quality: 'high', time: 0 };
const T = { placed: {}, mistakes: 0, miss: {}, selected: null, pathShown: false, pathDone: false, path: null, pop: {} };
const L = {
  level: 3, phase: 'open', pupil: 5.0, anim: null, guess: null, predictions: [], tried: new Set(),
  coverLeft: 0, coverReady: false, coverDone: false, lastTock: 0,
  flashT: 0, flashCaptured: false, flashlightDone: false, cmpOpen: null, cmpLight: null, hoverIris: false,
};
const F = { di: 4, mode: 'auto', c: 0, anim: null, tried: new Set(), hits: new Set(), wasFocus: true, autoTried: new Set(), sawRelaxNear: false };

// ── 캔버스 ─────────────────────────────────────────────
const eyeCv = $('eye'), eyeCtx = eyeCv.getContext('2d');
const frontCv = $('front'), frontCtx = frontCv.getContext('2d');
const sceneCv = $('scene'), sceneCtx = sceneCv.getContext('2d');
const cmpCvs = { open: $('cmpOpen'), light: $('cmpLight') };
let view = makeView(800, 600);
let dirtySide = true;
const dpr = () => (S.quality === 'low' ? 1 : Math.min(2, window.devicePixelRatio || 1));

function fitCanvas(cv) {
  const r = cv.getBoundingClientRect(), k = dpr();
  const w = Math.max(10, Math.round(r.width * k)), h = Math.max(10, Math.round(r.height * k));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return { W: r.width, H: r.height, k };
}
function resize() {
  const m = fitCanvas(eyeCv);
  view = makeView(m.W, m.H);
  placeTargets();
  dirtySide = true;
}
new ResizeObserver(resize).observe($('cvWrap'));
new ResizeObserver(() => { dirtySide = true; }).observe($('side'));

// ── 위쪽 막대 ───────────────────────────────────────────
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function setTab(tab, quiet) {
  if (S.tab === tab && !quiet) {
    const b = document.querySelector(`.tabs button[data-tab="${tab}"]`);
    b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); sound.soft();
    return;
  }
  S.tab = tab;
  document.body.classList.remove('tab-structure', 'tab-light', 'tab-focus');
  document.body.classList.add('tab-' + tab);
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
  $('paneStructure').hidden = tab !== 'structure';
  $('paneLight').hidden = tab !== 'light';
  $('paneFocus').hidden = tab !== 'focus';
  if (tab !== 'structure') cancelSelect();
  if (!quiet) sound.whoosh();
  closeMissions();
  updateNote();
  if (guide) guide.refresh();
  requestAnimationFrame(() => { resize(); dirtySide = true; });
  push();
}
$('btnPlay').addEventListener('click', () => {
  if (isLocked()) return;
  S.paused = !S.paused;
  $('playIco').textContent = S.paused ? '▶' : '⏸'; $('playTxt').textContent = S.paused ? ' 재생' : ' 일시정지';
  $('btnPlay').setAttribute('aria-pressed', String(S.paused));
  $('pausedBadge').hidden = !S.paused;
  sound.click();
});
$('btnQuality').addEventListener('click', () => {
  if (isLocked()) return;
  S.quality = S.quality === 'high' ? 'low' : 'high';
  $('qualTxt').textContent = ' 품질: ' + (S.quality === 'high' ? '높음' : '낮음');
  $('btnQuality').title = '그래픽 품질: ' + (S.quality === 'high' ? '높음' : '낮음') + ' (누르면 바뀜)';
  sound.click(); resize(); dirtySide = true;
});
$('btnMute').addEventListener('click', () => {
  const m = sound.toggleMute();
  $('btnMute').textContent = m ? '🔇' : '🔊';
  if (!m) sound.click();
});
$('btnMute').textContent = sound.muted ? '🔇' : '🔊';
$('btnReset').addEventListener('click', () => {
  if (isLocked()) return;
  if (S.tab === 'structure') { cancelSelect(); T.path = null; setMsg('msgStructure', allPlaced() ? '모두 붙였어요! [빛의 길 보기]를 눌러 보세요.' : '8개를 모두 붙이면 빛이 지나가는 길을 볼 수 있어요.'); }
  if (S.tab === 'light') {
    L.phase = 'open'; L.level = 3; L.pupil = 5.0; L.anim = null; L.guess = null; L.coverLeft = 0; L.coverReady = false; L.flashT = 0;
    setMsg('msgLight', '처음 상태(교실 밝기)로 돌아왔어요. 비교 칸 기록은 남아 있어요.');
  }
  if (S.tab === 'focus') {
    F.di = 4; F.mode = 'auto'; F.c = 0; F.anim = null; F.wasFocus = true;
    setMsg('msgFocus', '처음 상태(6 m 이상, 자동 조절)로 돌아왔어요.');
  }
  sound.whoosh(); syncUI(); push();
});

// ── ① 눈의 구조 ─────────────────────────────────────────
const CHIP_ORDER = ['retina', 'iris', 'nerve', 'lens', 'cornea', 'vitreous', 'pupil', 'ciliary'];
const SBY = Object.fromEntries(STRUCTS.map(s => [s.key, s]));
const chipEls = {}, targetEls = {}, descEls = {};
CHIP_ORDER.forEach(k => {
  const b = document.createElement('button');
  b.className = 'chip-btn'; b.textContent = SBY[k].name; b.dataset.key = k; b.setAttribute('aria-pressed', 'false');
  $('chips').appendChild(b); chipEls[k] = b;
  const li = document.createElement('li'); li.innerHTML = `<b>${SBY[k].name}</b><span>아직 붙이지 않았어요</span>`;
  $('descList').appendChild(li); descEls[k] = li;
  setupChip(b, k);
});
// 자리 버튼은 단면 위치 순서와 상관없게 섞인 순서로 만듦
['vitreous', 'cornea', 'ciliary', 'retina', 'pupil', 'nerve', 'lens', 'iris'].forEach((k, i) => {
  const t = document.createElement('button');
  t.className = 'target'; t.dataset.key = k; t.setAttribute('aria-label', `빈 자리 ${i + 1}`); t.title = `빈 자리 ${i + 1}`;
  t.addEventListener('click', () => {
    if (isLocked()) return;
    if (!T.selected) { toast('먼저 오른쪽에서 이름표를 하나 골라요.'); sound.soft(); return; }
    tryPlace(T.selected, k, null);
  });
  $('targets').appendChild(t); targetEls[k] = t;
});
function placeTargets() {
  $('targets').style.setProperty('--ts', Math.round(clamp(view.s * 2.6, 32, 36)) + 'px');
  for (const k in targetEls) {
    const s = SBY[k]; const el = targetEls[k];
    el.style.left = view.X(s.pt[0]) + 'px'; el.style.top = view.Y(s.pt[1]) + 'px';
  }
}
const allPlaced = () => STRUCTS.every(s => T.placed[s.key]);
let drag = null;
function setupChip(b, k) {
  b.addEventListener('pointerdown', e => {
    if (isLocked() || T.placed[k] || S.tab !== 'structure') return;
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    drag = { k, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, touch: e.pointerType !== 'mouse', ghost: null, hot: null };
  });
  b.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) {
      drag.moved = true;
      const g = document.createElement('div'); g.className = 'ghost-chip'; g.textContent = SBY[k].name;
      $('ghostLayer').appendChild(g); drag.ghost = g;
      selectChip(k, true);
    }
    if (drag.moved) {
      const gx = e.clientX, gy = e.clientY - (drag.touch ? 60 : 0);
      drag.ghost.style.left = gx + 'px'; drag.ghost.style.top = gy + 'px';
      const t = findTarget(gx, gy);
      if (drag.hot !== t) { if (drag.hot) targetEls[drag.hot].classList.remove('hot'); if (t) targetEls[t].classList.add('hot'); drag.hot = t; }
    }
  });
  const end = (e, cancel) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag; drag = null;
    if (d.hot) targetEls[d.hot].classList.remove('hot');
    if (!d.moved) { if (!cancel) selectChip(T.selected === k ? null : k); return; }
    if (!cancel && d.hot) tryPlace(k, d.hot, d.ghost);
    else bounceBack(d.ghost, k);
  };
  b.addEventListener('pointerup', e => end(e, false));
  b.addEventListener('pointercancel', e => end(e, true));
  b.addEventListener('click', e => { // 키보드(Enter·스페이스)
    if (e.detail !== 0 || isLocked() || T.placed[k]) return;
    selectChip(T.selected === k ? null : k);
    if (T.selected) { const first = Object.keys(targetEls).find(x => !T.placed[x]); if (first) targetEls[first].focus(); }
  });
}
function findTarget(x, y) {
  let best = null, bd = 34;
  for (const k in targetEls) {
    if (T.placed[k]) continue;
    const r = targetEls[k].getBoundingClientRect();
    const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
function selectChip(k, silent) {
  T.selected = k;
  for (const c in chipEls) chipEls[c].setAttribute('aria-pressed', String(c === k));
  for (const t in targetEls) targetEls[t].classList.toggle('armed', !!k);
  if (!silent) sound.soft();
}
function cancelSelect() { if (T.selected) selectChip(null, true); }
function bounceBack(g, k) {
  if (!g) return;
  const r = chipEls[k].getBoundingClientRect();
  g.classList.add('back');
  requestAnimationFrame(() => { g.style.left = r.left + r.width / 2 + 'px'; g.style.top = r.top + r.height / 2 + 'px'; });
  setTimeout(() => g.remove(), 380);
}
function tryPlace(label, target, ghost) {
  if (label === target) {
    T.placed[label] = true; T.pop[label] = 0;
    if (ghost) ghost.remove();
    selectChip(null, true);
    sound.record(); setTimeout(() => sound.ding(), 90);
    setMsg('msgStructure', `‘${SBY[label].name}’ 맞아요! ${SBY[label].desc}`, 'good');
    if (allPlaced()) { setTimeout(() => sound.chime(), 350); setMsg('msgStructure', '8개 모두 붙였어요! [빛의 길 보기]를 눌러 빛이 지나가는 순서를 보세요.', 'good'); }
  } else {
    T.mistakes++; T.miss[target] = (T.miss[target] || 0) + 1;
    bounceBack(ghost, label);
    chipEls[label].classList.remove('shake'); void chipEls[label].offsetWidth; chipEls[label].classList.add('shake');
    sound.soft();
    setMsg('msgStructure', T.miss[target] >= 2 ? '그 자리가 아니에요. 점선 원 안의 첫 글자를 힌트로 써 보세요.' : `‘${SBY[label].name}’은(는) 그 자리가 아니에요. 다시 찾아보세요.`, 'fix');
    if (!ghost) selectChip(label, true);
  }
  syncUI(); push();
}
$('btnRedoLabels').addEventListener('click', () => {
  if (isLocked()) return;
  T.placed = {}; T.miss = {}; T.path = null; cancelSelect();
  sound.softLow(); setMsg('msgStructure', '이름표를 모두 뗐어요. 다시 붙여 보세요.');
  syncUI(); push();
});
$('btnPath').addEventListener('click', () => {
  if (isLocked() || !allPlaced()) return;
  T.path = { t: 0, step: 0 }; T.pathShown = true;
  sound.rise();
  setMsg('msgStructure', '빛이 지나가는 순서를 따라가 보세요.');
  push();
});
// 빛의 길 길이
const PATH_LEN = []; { let acc = 0; PATH_LEN.push(0); for (let i = 1; i < PATH.length; i++) { acc += Math.hypot(PATH[i].p[0] - PATH[i - 1].p[0], PATH[i].p[1] - PATH[i - 1].p[1]); PATH_LEN.push(acc); } }
const PATH_SPEED = 9; // mm/s

// ── ② 빛의 양 조절 ──────────────────────────────────────
LEVELS.forEach(lv => {
  const b = document.createElement('button');
  b.className = 'lv'; b.dataset.n = lv.n; b.title = `${lv.n}단계 (키보드 ${lv.n})`;
  b.innerHTML = `<span class="ic">${lv.icon}</span><span>${lv.name}</span>`;
  b.addEventListener('click', () => setLevel(lv.n));
  $('levels').appendChild(b);
});
document.querySelectorAll('#predict button').forEach(b => b.addEventListener('click', () => {
  if (isLocked()) return;
  L.guess = L.guess === b.dataset.guess ? null : b.dataset.guess;
  sound.soft(); syncUI();
  if (L.guess) setMsg('msgLight', `예측: 동공이 ‘${b.textContent}’. 이제 밝기 단계를 골라 보세요.`);
}));
function animPupil(to, dur) {
  L.anim = { from: L.pupil, to, t: 0, dur: Math.abs(to - L.pupil) < 1e-6 ? 0.001 : dur };
}
function setLevel(n) {
  if (isLocked() || L.phase === 'covered') return;
  if (L.phase === 'flash') { L.phase = 'open'; L.flashT = 0; }
  const from = L.level, dFrom = LEVELS[from - 1].d, dTo = LEVELS[n - 1].d;
  L.tried.add(n);
  if (n === from) {
    sound.soft();
    animPupil(dTo, dTo < L.pupil ? 0.5 : 2.0);
    setMsg('msgLight', `지금도 ‘${LEVELS[n - 1].name}’ 밝기예요. 다른 단계를 골라 보세요.`);
    syncUI(); push(); return;
  }
  if (n > from) sound.swishUp(); else sound.swishDown();
  L.level = n;
  animPupil(dTo, dTo < L.pupil ? 0.5 : 2.0);
  const expect = dTo > dFrom ? 'bigger' : dTo < dFrom ? 'smaller' : 'same';
  const change = `${LEVELS[from - 1].name} → ${LEVELS[n - 1].name}`;
  if (L.guess) {
    const correct = L.guess === expect;
    L.predictions.push({ from, to: n, guess: L.guess, correct });
    if (correct) { setTimeout(() => sound.ding(), 250); setMsg('msgLight', `예측이 맞았어요! (${change}) 홍채와 동공이 어떻게 움직이는지 보세요.`, 'good'); }
    else setMsg('msgLight', expect === 'smaller'
      ? `예측과 달라요. 빛이 많을 때는 너무 많이 들어오지 않게 동공이 작아져요. (${change})`
      : `예측과 달라요. 빛이 적을 때는 빛이 더 많이 들어오도록 동공이 커져요. (${change})`, 'fix');
    L.guess = null;
  } else {
    setMsg('msgLight', `밝기: ${change}. 단면에서 홍채의 길이와 동공(가운데 틈)을 보세요.`);
  }
  syncUI(); push();
}
$('btnCover').addEventListener('click', () => {
  if (isLocked() || L.phase === 'covered') return;
  L.phase = 'covered'; L.coverLeft = 60; L.coverReady = false; L.lastTock = 60; L.flashT = 0;
  animPupil(8.0, 2.0);
  sound.hoo();
  setMsg('msgLight', '눈을 감고 손으로 가렸어요. 1분 동안 기다려요. (1분을 5초로 줄였어요)');
  syncUI(); push();
});
$('btnOpen').addEventListener('click', () => {
  if (isLocked() || L.phase !== 'covered' || !L.coverReady) return;
  L.phase = 'open'; L.level = 3; L.coverDone = true;
  L.cmpOpen = r1(L.pupil);
  animPupil(LEVELS[2].d, 1.6);
  sound.sparkle();
  setMsg('msgLight', `눈을 떴어요! 이때 동공 지름 ${f1(L.cmpOpen)} mm. 교실 밝기에서 동공이 천천히 작아져요. 이제 [손전등 비추기]를 눌러 보세요.`, 'good');
  dirtySide = true; syncUI(); push();
});
$('btnFlash').addEventListener('click', () => {
  if (isLocked() || L.phase === 'covered') return;
  L.phase = 'flash'; L.flashT = 0; L.flashCaptured = false;
  animPupil(2.0, 0.5);
  sound.switchClick();
  setMsg('msgLight', '종이를 붙인 손전등으로 비췄어요. ⚠️ 손전등으로 눈을 너무 오래 비추지 않아요. (3초 뒤 꺼져요)');
  syncUI(); push();
});
$('btnRedoCmp').addEventListener('click', () => {
  if (isLocked()) return;
  L.cmpOpen = null; L.cmpLight = null; sound.softLow(); dirtySide = true;
  setMsg('msgLight', '비교 칸을 비웠어요. [눈 가리기]부터 다시 해 보세요.');
  syncUI(); push();
});

// ── ③ 초점 조절 ─────────────────────────────────────────
DISTS.forEach((d, i) => {
  const b = document.createElement('button');
  b.className = 'lv'; b.dataset.i = i; b.title = `물체까지 ${d.label}`;
  b.innerHTML = `<span class="ic">${d.obj === 'book' ? '📖' : '🌳'}</span><span>${d.label}</span>`;
  b.addEventListener('click', () => setDist(i));
  $('dists').appendChild(b);
});
function animC(to, dur = 0.6) { F.anim = { from: F.c, to, t: 0, dur }; }
function setDist(i) {
  if (isLocked()) return;
  const same = F.di === i;
  F.di = i; F.tried.add(DISTS[i].cm);
  if (F.mode === 'auto') F.autoTried.add(DISTS[i].cm);
  sound.whoosh();
  const d = DISTS[i];
  if (F.mode === 'auto') {
    animC(needOf(d.cm) * 100);
    setMsg('msgFocus', `물체(${d.obj === 'book' ? '책' : '나무'})까지 ${d.label}. 섬모체와 수정체가 스스로 변해요.`);
  } else {
    F.wasFocus = imagePosOf(F.c, d.cm) === 'retina';
    if (!same) setMsg('msgFocus', `거리를 ${d.label}(으)로 바꿨어요. 섬모체는 그대로예요 — 상이 어디에 맺히나요? 다시 맞춰 보세요.`);
  }
  syncUI(); push();
}
document.querySelectorAll('#modeSeg button').forEach(b => b.addEventListener('click', () => {
  if (isLocked() || F.mode === b.dataset.mode) return;
  F.mode = b.dataset.mode; sound.whoosh();
  if (F.mode === 'auto') {
    animC(needOf(DISTS[F.di].cm) * 100);
    setMsg('msgFocus', '자동 조절: 거리를 바꾸면 눈이 스스로 초점을 맞춰요.');
  } else {
    F.anim = null; F.c = Math.round(F.c);
    F.wasFocus = imagePosOf(F.c, DISTS[F.di].cm) === 'retina';
    setMsg('msgFocus', '직접 조절: 섬모체 막대를 움직여 상을 망막에 맞춰 보세요. (키보드 ←/→)');
  }
  syncUI(); push();
}));
const cil = $('ciliary');
cil.addEventListener('input', () => {
  if (isLocked() || F.mode !== 'manual') { cil.value = Math.round(F.c); return; }
  const v = +cil.value;
  if (Math.floor(v / 10) !== Math.floor(F.c / 10)) sound.tick(v / 100);
  F.c = v;
  checkFocus(true);
  syncUI(); push();
});
function checkFocus(manual) {
  const cm = DISTS[F.di].cm;
  const pos = imagePosOf(F.c, cm);
  if (pos === 'retina' && !F.wasFocus) {
    sound.zing();
    if (manual) { F.hits.add(cm); setMsg('msgFocus', `또렷함! 상이 망막에 맺혔어요. (섬모체 ${ciliaryTxt(F.c)}, 수정체 ${f1(lensOf(F.c))} mm)`, 'good'); }
  } else if (manual && pos !== 'retina') {
    setMsg('msgFocus', `상이 ${POS_TXT[pos]}에 맺혀 흐려요. 섬모체를 더 ${pos === 'behind' ? '수축' : '이완'}해 볼까요?`, 'fix');
  }
  F.wasFocus = pos === 'retina';
}
const ciliaryTxt = c => (Math.round(c) <= 0 ? '이완 (0 %)' : `수축 ${Math.round(c)} %`);

// ── 키보드 ─────────────────────────────────────────────
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); }
  if (isLocked()) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (e.key === 'Escape') { cancelSelect(); return; }
  if (e.key === ' ' && !['button', 'input'].includes(tag)) { e.preventDefault(); $('btnPlay').click(); return; }
  if (/^[1-5]$/.test(e.key) && tag !== 'input') {
    const n = +e.key;
    if (S.tab === 'light') setLevel(n);
    if (S.tab === 'focus') setDist(n - 1);
  }
});

// ② 홍채에 마우스를 올리면 안내
let hoverPt = null;
eyeCv.addEventListener('pointermove', e => {
  const r = eyeCv.getBoundingClientRect();
  const [x, y] = view.inv(e.clientX - r.left, e.clientY - r.top);
  const onIris = S.tab === 'light' && Math.abs(x - G.irisX) < 0.9 && Math.abs(y) > L.pupil / 2 - 0.1 && Math.abs(y) < G.irisOuter + 0.4;
  L.hoverIris = onIris; hoverPt = onIris ? [e.clientX - r.left, e.clientY - r.top] : null;
});
eyeCv.addEventListener('pointerleave', () => { L.hoverIris = false; hoverPt = null; });
frontCv.addEventListener('pointermove', e => {
  const r = frontCv.getBoundingClientRect();
  const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2 + r.height * 0.03;
  const Ri = Math.min(r.width * 0.46 * 0.56, Math.min(r.height * 0.33, r.width * 0.46 * 0.62) * 1.12);
  const d = Math.hypot(dx, dy);
  const was = L.hoverIris;
  L.hoverIris = d < Ri && d > Ri * L.pupil / 12;
  if (was !== L.hoverIris) dirtySide = true;
});
frontCv.addEventListener('pointerleave', () => { L.hoverIris = false; dirtySide = true; });

// ── 화면 글자 갱신 ──────────────────────────────────────
function setMsg(id, text, cls) { const el = $(id); el.textContent = text; el.className = 'msg ' + (id === 'msgLight' ? 'pl-msg ' : id === 'msgFocus' ? 'pf-msg ' : '') + (cls || ''); }
function brightState() { return L.phase === 'covered' ? 'covered' : L.phase === 'flash' ? 'flashlight' : L.level; }
function updateNote() {
  const n = $('cvNote');
  n.classList.remove('dark');
  if (S.tab === 'structure') n.textContent = '오른쪽 눈을 옆에서 자른 모습 (실제 크기 아님)';
  else if (S.tab === 'light') { n.textContent = '노란 줄: 바깥에서 오는 빛 — 동공을 지난 빛만 망막까지 가요'; if (L.level <= 2 || L.phase === 'covered') n.classList.add('dark'); }
  else n.textContent = '거리는 줄여서 그림 · 수정체 두께 변화는 3배로 키워 그림';
}
function syncUI() {
  // ①
  let cnt = 0;
  for (const k of CHIP_ORDER) {
    const done = !!T.placed[k]; if (done) cnt++;
    chipEls[k].classList.toggle('done', done);
    chipEls[k].textContent = (done ? '✓ ' : '') + SBY[k].name;
    chipEls[k].setAttribute('aria-disabled', String(done));
    const li = descEls[k]; li.classList.toggle('on', done);
    li.querySelector('span').textContent = done ? SBY[k].desc : '아직 붙이지 않았어요';
    const t = targetEls[k];
    t.hidden = done;
    t.textContent = !done && (T.miss[k] || 0) >= 2 ? SBY[k].name[0] : '';
  }
  $('placedCount').textContent = `${cnt}/8`;
  $('btnPath').disabled = cnt < 8;
  // ②
  document.querySelectorAll('#levels .lv').forEach(b => {
    b.setAttribute('aria-pressed', String(+b.dataset.n === L.level && L.phase !== 'covered'));
    b.disabled = L.phase === 'covered';
  });
  document.querySelectorAll('#predict button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.guess === L.guess)));
  $('btnCover').disabled = L.phase === 'covered';
  $('btnOpen').disabled = !(L.phase === 'covered' && L.coverReady);
  $('btnFlash').disabled = L.phase === 'covered';
  $('btnCover').textContent = L.phase === 'covered' && !L.coverReady ? `✋ 기다리는 중… ${Math.ceil(L.coverLeft)}초` : '✋ 눈 가리기 (1분)';
  $('cmpOpenVal').textContent = L.cmpOpen == null ? '—' : `${f1(L.cmpOpen)} mm`;
  $('cmpLightVal').textContent = L.cmpLight == null ? '—' : `${f1(L.cmpLight)} mm`;
  // ③
  document.querySelectorAll('#dists .lv').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === F.di)));
  document.querySelectorAll('#modeSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === F.mode)));
  cil.disabled = F.mode !== 'manual';
  $('modeHint').textContent = F.mode === 'auto' ? '눈이 스스로 초점을 맞춰요.' : '섬모체를 직접 수축·이완해요.';
  updateNote();
  updateReadouts();
}
let lastRO = '';
function updateReadouts() {
  const d = r1(L.pupil), a = areaOf(d);
  const c = F.c, cm = DISTS[F.di].cm, pos = imagePosOf(c, cm);
  const key = [f1(d), Math.round(c * 10), F.di, F.mode].join('|');
  if (key === lastRO) return;
  lastRO = key;
  $('roPupil').textContent = `${f1(d)} mm`;
  $('roPupilArea').textContent = `${f1(a)} mm²`;
  $('roIris').textContent = `${f1(IRIS_TOTAL - a)} mm²`;
  $('lightBar').style.width = `${clamp(a / MAX_AREA, 0, 1) * 100}%`;
  $('roDist').textContent = DISTS[F.di].label;
  $('roCil').textContent = ciliaryTxt(c);
  $('cOut').textContent = ciliaryTxt(c);
  $('roLens').textContent = `${f1(lensOf(c))} mm`;
  $('roImg').textContent = POS_TXT[pos];
  $('roImg').style.color = pos === 'retina' ? 'var(--good)' : '#c2410c';
  if (document.activeElement !== cil || F.mode !== 'manual') cil.value = String(Math.round(c));
  $('focusBadge').hidden = pos !== 'retina';
  $('focusBadge').textContent = pos === 'retina' ? '또렷함!' : '';
  dirtySide = true;
}

// ── SimBridge ──────────────────────────────────────────
let lastPush = '';
function push() {
  if (isLocked()) return;
  if (F.mode === 'manual' && DISTS[F.di].cm === 25 && Math.round(F.c) === 0) F.sawRelaxNear = true;
  checkMissions();
  const d = r1(L.pupil), a = areaOf(d), cm = DISTS[F.di].cm;
  const st = {
    mode: S.tab,
    labelsPlaced: STRUCTS.filter(s => T.placed[s.key]).length,
    labelMistakes: T.mistakes,
    lightPathShown: T.pathShown,
    brightLevel: brightState(),
    pupilMm: r1(d),
    pupilAreaMm2: r1(a),
    irisAreaMm2: r1(IRIS_TOTAL - a),
    brightLevelsTried: [...L.tried].sort((x, y) => x - y),
    predictions: L.predictions.slice(),
    coverDone: L.coverDone,
    flashlightDone: L.flashlightDone,
    compareOpenMm: L.cmpOpen,
    compareLightMm: L.cmpLight,
    distanceCm: cm,
    distancesTried: [...F.tried].sort((x, y) => x - y),
    focusMode: F.mode,
    ciliaryPct: Math.round(F.c),
    ciliaryState: Math.round(F.c) > 0 ? '수축' : '이완',
    lensMm: r1(lensOf(F.c)),
    imagePos: imagePosOf(F.c, cm),
    manualFocusHits: [...F.hits],
  };
  const j = JSON.stringify(st);
  if (j === lastPush) return;
  lastPush = j;
  SimBridge.setState(st);
  save.saveSoon(snapshot);
}

// ── 시간 흐름 ───────────────────────────────────────────
function update(dt) {
  S.time += dt;
  // 동공
  if (L.anim) {
    const A = L.anim; A.t += dt;
    const k = clamp(A.t / A.dur, 0, 1);
    L.pupil = lerp(A.from, A.to, ease.inOutCubic(k));
    if (k >= 1) { L.pupil = A.to; L.anim = null; }
    dirtySide = true;
  }
  // 눈 가리기 타이머 (1분 → 5초)
  if (L.phase === 'covered' && !L.coverReady) {
    L.coverLeft = Math.max(0, L.coverLeft - dt * 12);
    if (Math.ceil(L.coverLeft / 12) < Math.ceil(L.lastTock / 12)) { sound.tock(); }
    L.lastTock = L.coverLeft;
    $('btnCover').textContent = `✋ 기다리는 중… ${Math.ceil(L.coverLeft)}초`;
    if (L.coverLeft <= 0) {
      L.coverReady = true; sound.bell();
      setMsg('msgLight', '1분이 지났어요. [눈 뜨기]를 누르고 그 순간의 동공을 관찰해요.');
      syncUI();
    }
  }
  // 손전등
  if (L.phase === 'flash') {
    L.flashT += dt;
    if (!L.flashCaptured && L.flashT >= 0.6) {
      L.flashCaptured = true; L.cmpLight = r1(L.pupil);
      if (L.coverDone) L.flashlightDone = true;
      sound.shutter(); dirtySide = true; syncUI();
    }
    if (L.flashT >= 3) {
      L.phase = 'open'; L.flashT = 0;
      animPupil(LEVELS[L.level - 1].d, 2.0);
      sound.switchClick();
      setMsg('msgLight', `손전등이 꺼졌어요. ‘${LEVELS[L.level - 1].name}’ 밝기로 돌아가며 동공이 천천히 커져요. 두 비교 칸을 견주어 보세요.`);
      syncUI();
    }
  }
  // 섬모체(자동 조절)
  if (F.anim) {
    const A = F.anim; A.t += dt;
    const k = clamp(A.t / A.dur, 0, 1);
    F.c = lerp(A.from, A.to, ease.inOutCubic(k));
    if (k >= 1) { F.c = A.to; F.anim = null; checkFocus(false); }
  }
  // 빛의 길
  if (T.path) {
    const P = T.path; P.t += dt;
    const len = P.t * PATH_SPEED;
    while (P.step < PATH.length - 1 && len >= PATH_LEN[P.step + 1]) {
      P.step++;
      const node = PATH[P.step];
      if (node.key) sound.pling(PATH.slice(1, P.step + 1).filter(n => n.key).length - 1);
    }
    if (len >= PATH_LEN[PATH_LEN.length - 1] && !P.done) {
      P.done = true; T.pathDone = true;
      setMsg('msgStructure', '빛이 지나간 순서대로 이름표에 번호가 붙었어요. 망막에서 받아들인 자극은 시각 신경을 따라 뇌로 전달돼요.', 'good');
    }
  }
  for (const k in T.pop) { T.pop[k] += dt; if (T.pop[k] > 1) delete T.pop[k]; }
}

// ── 그리기 ─────────────────────────────────────────────
function render() {
  const k = dpr();
  const c = eyeCtx, v = view;
  c.setTransform(k, 0, 0, k, 0, 0);
  // 배경
  let bg = ['#f6f8fb', '#e9eef5'];
  if (S.tab === 'light') {
    bg = L.phase === 'covered' ? ['#0a0d18', '#151a2a'] : L.phase === 'flash' ? LEVELS[Math.max(2, L.level) - 1].bg : LEVELS[L.level - 1].bg;
  }
  const g = c.createLinearGradient(0, 0, 0, v.H); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]);
  c.fillStyle = g; c.fillRect(0, 0, v.W, v.H);

  const cf = F.c / 100;
  const hi = {};
  if (S.tab === 'structure' && T.path) {
    const step = T.path.step; const node = PATH[step];
    if (node && node.key && !T.path.done) hi[node.key] = true;
    if (T.path.done) hi.retina = true;
  }
  if (S.tab === 'light' && L.hoverIris) hi.iris = true;
  const pupilMm = S.tab === 'light' ? L.pupil : 5.0;
  const lensMm = S.tab === 'focus' ? lensOf(F.c) : 3.6;
  const cc = S.tab === 'focus' ? cf : 0;
  drawEye(c, v, { pupilMm, lensMm, c: cc, hi, quality: S.quality, tab: S.tab });

  if (S.tab === 'structure') renderStructure(c, v);
  else if (S.tab === 'light') renderLight(c, v);
  else renderFocus(c, v, cf, lensMm);
}

function renderStructure(c, v) {
  // 빛의 길
  if (T.path) {
    const len = Math.min(T.path.t * PATH_SPEED, PATH_LEN[PATH_LEN.length - 1]);
    let i = 0; while (i < PATH.length - 2 && PATH_LEN[i + 1] < len) i++;
    const seg = PATH_LEN[i + 1] - PATH_LEN[i];
    const u = seg > 0 ? (len - PATH_LEN[i]) / seg : 1;
    const head = [lerp(PATH[i].p[0], PATH[i + 1].p[0], u), lerp(PATH[i].p[1], PATH[i + 1].p[1], u)];
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(v.X(PATH[0].p[0]), v.Y(PATH[0].p[1]));
    for (let j = 1; j <= i; j++) c.lineTo(v.X(PATH[j].p[0]), v.Y(PATH[j].p[1]));
    c.lineTo(v.X(head[0]), v.Y(head[1]));
    c.strokeStyle = i >= 6 ? 'rgba(120,90,220,.85)' : 'rgba(255,180,20,.9)'; c.lineWidth = 4;
    if (S.quality !== 'low') { c.shadowColor = 'rgba(255,200,40,.8)'; c.shadowBlur = 10; }
    c.stroke(); c.shadowBlur = 0;
    const rg = c.createRadialGradient(v.X(head[0]), v.Y(head[1]), 0, v.X(head[0]), v.Y(head[1]), 16);
    rg.addColorStop(0, 'rgba(255,255,220,1)'); rg.addColorStop(1, 'rgba(255,200,40,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(v.X(head[0]), v.Y(head[1]), 16, 0, Math.PI * 2); c.fill();
    if (T.path.done) {
      c.fillStyle = '#5a3fc0'; c.font = '800 15px "Pretendard","Noto Sans KR",sans-serif'; c.textAlign = 'right';
      const ex = v.X(20.2), ey = v.Y(-5.8);
      c.fillText('뇌로 →', ex, ey);
    }
    c.restore();
  }
  // 붙인 이름표
  const order = PATH.filter(n => n.key).map(n => n.key);
  for (const s of STRUCTS) {
    if (!T.placed[s.key]) continue;
    const pop = T.pop[s.key];
    const glow = T.path && !T.path.done && PATH[T.path.step] && PATH[T.path.step].key === s.key;
    c.save();
    if (pop != null && pop < 0.3) { const tx = v.X(s.tag[0]), ty = v.Y(s.tag[1]); const sc = 0.6 + 0.4 * ease.outCubic(pop / 0.3); c.translate(tx, ty); c.scale(sc, sc); c.translate(-tx, -ty); }
    let label = s.name;
    if (T.path && T.path.done && order.includes(s.key)) label = `${order.indexOf(s.key) + 1}. ${s.name}`;
    drawTag(c, v, label, s.tag, s.pt, { glow, bg: s.key === 'vitreous' ? 'rgba(255,255,255,.85)' : undefined });
    c.restore();
  }
}

function renderLight(c, v) {
  const lv = LEVELS[L.level - 1];
  drawLightRays(c, v, { pupilMm: L.pupil, lensMm: 3.6, bright: lv.bright, covered: L.phase === 'covered', flash: L.phase === 'flash', time: S.time, quality: S.quality });
  drawTag(c, v, '홍채', [-14.4, 9.3], [G.irisX, (L.pupil / 2 + G.irisOuter) / 2]);
  drawTag(c, v, '동공 (구멍)', [-6.2, -8.6], [G.irisX + 0.2, -L.pupil / 4]);
  drawTag(c, v, `동공 지름 ${f1(L.pupil)} mm`, [-1.6, 9.8], null, { size: 14, bg: 'rgba(255,248,220,.95)', border: '#d39b1a' });
  // 동공 지름 표시선
  c.save(); c.strokeStyle = '#d39b1a'; c.lineWidth = 1.5; c.setLineDash([3, 3]);
  const x = v.X(G.irisX - 1.1);
  c.beginPath(); c.moveTo(x, v.Y(L.pupil / 2)); c.lineTo(x, v.Y(-L.pupil / 2)); c.stroke();
  c.setLineDash([]);
  for (const sg of [1, -1]) { c.beginPath(); c.moveTo(x - 5, v.Y(sg * L.pupil / 2)); c.lineTo(x + 5, v.Y(sg * L.pupil / 2)); c.stroke(); }
  c.restore();
  if (L.phase === 'covered') {
    const txt = L.coverReady ? '1분이 지났어요 → [눈 뜨기]' : `눈을 가리고 기다리는 중 · 남은 시간 ${Math.ceil(L.coverLeft)}초`;
    drawTag(c, v, txt, [-1.0, -12.6], null, { size: 15, bg: 'rgba(30,36,56,.9)', color: '#fff', border: '#5b6577' });
  }
  if (L.hoverIris && hoverPt) {
    c.save();
    const t = '움직이는 것은 홍채예요 · 동공은 가운데 구멍';
    c.font = '700 14px "Pretendard","Noto Sans KR",sans-serif';
    const w = c.measureText(t).width + 16;
    const bx = clamp(hoverPt[0] + 14, 4, v.W - w - 4), by = clamp(hoverPt[1] - 38, 4, v.H - 30);
    c.fillStyle = 'rgba(29,36,51,.92)'; c.beginPath(); c.roundRect ? c.roundRect(bx, by, w, 28, 8) : c.rect(bx, by, w, 28); c.fill();
    c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(t, bx + 8, by + 15);
    c.restore();
  }
}

function renderFocus(c, v, cf, lensMm) {
  const d = DISTS[F.di];
  const cm = d.cm, diff = cf - needOf(cm), pos = imagePosOf(F.c, cm);
  drawObject(c, v, d.obj, d.x);
  const O = d.obj === 'book' ? [d.x, 1.8] : [d.x, 4.3];
  drawFocusRays(c, v, { O, lensMm, c: cf, diff, inFocus: pos === 'retina', time: S.time, quality: S.quality });
  drawCiliaryArrows(c, v, cf, S.time);
  // 거리 화살표
  c.save(); c.strokeStyle = 'rgba(60,70,90,.6)'; c.fillStyle = '#3c4658'; c.lineWidth = 1.2; c.setLineDash([4, 4]);
  const yb = v.Y(-4.2);
  c.beginPath(); c.moveTo(v.X(d.x), yb); c.lineTo(v.X(-13.2), yb); c.stroke(); c.setLineDash([]);
  c.font = '700 14px "Pretendard","Noto Sans KR",sans-serif'; c.textAlign = 'center';
  c.fillText(d.label, v.X((d.x - 13.2) / 2), yb + 18);
  c.restore();
  drawTag(c, v, '섬모체', [-15.8, -10.8], [-8.6, -7.5]);
  drawTag(c, v, `수정체 ${f1(lensMm)} mm`, [4.2, -9.6], [G.lensX + 0.4, -lensHalfH(cf) + 0.6]);
  drawTag(c, v, '망막', [14.6, 11.2], [8.55, 7.3]);
  const st = Math.round(F.c) > 0 ? `섬모체 수축 ${Math.round(F.c)} %` : '섬모체 이완';
  drawTag(c, v, st, [-11.6, 13.6], null, { color: Math.round(F.c) > 0 ? '#c2281b' : '#4b5668', border: Math.round(F.c) > 0 ? '#e58a80' : '#9aa3b2' });
  // 상의 위치 꼬리표
  const K = 12, xP = Math.min(G.Rin - diff * K, 19.3);
  const col = pos === 'retina' ? '#18a058' : '#c2410c';
  drawTag(c, v, POS_TXT[pos], [clamp(xP, -1, 16.5), 3.4], [xP, -0.55], { color: '#fff', bg: col, border: col, line: col });
}

// 오른쪽 칸 그림 (바뀔 때만)
let farCv = document.createElement('canvas'), nearCv = document.createElement('canvas');
let sceneKey = '';
function renderSide() {
  if (S.tab === 'light') {
    const m = fitCanvas(frontCv);
    frontCtx.setTransform(m.k, 0, 0, m.k, 0, 0);
    const lv = LEVELS[L.level - 1];
    drawFront(frontCtx, m.W, m.H, { pupilMm: L.pupil, covered: L.phase === 'covered', flash: L.phase === 'flash', bright: lv.bright, labels: true, hoverIris: L.hoverIris, quality: S.quality });
    for (const [key, val, flash] of [['open', L.cmpOpen, false], ['light', L.cmpLight, true]]) {
      const cv = cmpCvs[key], mm = fitCanvas(cv), cx = cv.getContext('2d');
      cx.setTransform(mm.k, 0, 0, mm.k, 0, 0);
      cx.clearRect(0, 0, mm.W, mm.H);
      if (val == null) {
        cx.fillStyle = '#f5f7fb'; cx.fillRect(0, 0, mm.W, mm.H);
        cx.fillStyle = '#9aa3b2'; cx.font = '600 13px "Pretendard","Noto Sans KR",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillText(key === 'open' ? '눈 가리기 → 눈 뜨기' : '손전등 비추기', mm.W / 2, mm.H / 2);
      } else drawFront(cx, mm.W, mm.H, { pupilMm: val, bright: 0.7, flash, labels: false, quality: S.quality });
    }
  }
  if (S.tab === 'focus') {
    const m = fitCanvas(sceneCv);
    const W = sceneCv.width, H = sceneCv.height;
    const d = DISTS[F.di], cf = F.c / 100;
    const bookCm = d.obj === 'book' ? d.cm : 25, treeCm = d.obj === 'tree' ? d.cm : 600;
    const key = [W, H, bookCm, treeCm].join('|');
    let boxes = renderSide.boxes;
    if (key !== sceneKey) {
      farCv.width = nearCv.width = W; farCv.height = nearCv.height = H;
      const tb = paintFar(farCv.getContext('2d'), W, H, treeCm);
      const bb = paintNear(nearCv.getContext('2d'), W, H, bookCm);
      boxes = renderSide.boxes = { tree: { x: tb.x, y: tb.y + tb.r * 0.5, w: tb.r * 1.5, h: tb.r * 2.5 }, book: bb };
      sceneKey = key;
    }
    const blurOf = cm => Math.abs(cf - needOf(cm)) * 16 * m.k;
    sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
    sceneCtx.clearRect(0, 0, W, H);
    const bf = blurOf(treeCm), bn = blurOf(bookCm);
    sceneCtx.filter = bf > 0.3 ? `blur(${bf.toFixed(1)}px)` : 'none';
    sceneCtx.drawImage(farCv, 0, 0);
    sceneCtx.filter = bn > 0.3 ? `blur(${bn.toFixed(1)}px)` : 'none';
    sceneCtx.drawImage(nearCv, 0, 0);
    sceneCtx.filter = 'none';
    drawLook(sceneCtx, d.obj === 'book' ? boxes.book : boxes.tree);
    sceneCtx.fillStyle = 'rgba(29,36,51,.75)'; sceneCtx.font = `700 ${13 * m.k}px "Pretendard","Noto Sans KR",sans-serif`;
    sceneCtx.textBaseline = 'top';
    const t = `보는 물체: ${d.obj === 'book' ? '책' : '나무'} (${d.label})`;
    const tw = sceneCtx.measureText(t).width;
    const lx = W - tw - 22 * m.k;
    sceneCtx.fillRect(lx, H - 30 * m.k, tw + 14 * m.k, 22 * m.k);
    sceneCtx.fillStyle = '#fff'; sceneCtx.fillText(t, lx + 7 * m.k, H - 26 * m.k);
  }
}

let last = performance.now();
let pushT = 0;
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S.paused) dt = 0;
  update(dt);
  updateReadouts();
  render();
  if (dirtySide) { dirtySide = false; renderSide(); }
  pushT += dt;
  if (pushT > 0.15) { pushT = 0; push(); }
  requestAnimationFrame(frame);
}

// ── 미션 (학생용 진행 표시 + SimBridge.progress) ─────────────
const tone = o => sound._tone(o);
const sfx = {
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
};
const GROUPS = [
  { tab: 'structure', name: '① 눈의 구조' },
  { tab: 'light', name: '② 빛의 양 조절' },
  { tab: 'focus', name: '③ 초점 조절' },
];
const TABNUM = { structure: '①', light: '②', focus: '③' };
const placedN = () => STRUCTS.filter(s => T.placed[s.key]).length;
const MISSIONS = [
  { id: 'label4', label: '이름표4', tab: 'structure', text: '이름표 4개를 알맞은 점선 원에 붙이기', ok: () => placedN() >= 4 },
  { id: 'label8', label: '이름표8', tab: 'structure', text: '이름표 8개를 모두 붙이기', ok: () => placedN() >= 8 },
  { id: 'path', label: '빛의길', tab: 'structure', text: '[빛의 길 보기]로 빛이 지나가는 순서 끝까지 보기', ok: () => T.pathDone },
  { id: 'predict', label: '예측', tab: 'light', text: '동공 변화를 예측하고 밝기 단계 바꾸기', ok: () => L.predictions.length >= 1 },
  { id: 'levels', label: '밤·햇빛', tab: 'light', text: '‘어두운 밤’과 ‘맑은 날 햇빛’을 모두 골라 동공 넓이 읽기', ok: () => L.tried.has(1) && L.tried.has(5) },
  { id: 'cover', label: '눈가리기', tab: 'light', text: '[눈 가리기 (1분)] 뒤 [눈 뜨기] 하기', ok: () => L.coverDone },
  { id: 'flash', label: '손전등', tab: 'light', text: '눈을 뜬 뒤 [손전등 비추기]로 비교 칸 채우기', ok: () => L.flashlightDone },
  { id: 'autoDist', label: '자동조절', tab: 'focus', text: '[자동 조절]에서 25 cm를 포함해 거리 3가지 이상 바꿔 보기', ok: () => F.autoTried.has(25) && F.autoTried.size >= 3 },
  { id: 'relaxNear', label: '이완25', tab: 'focus', text: '[직접 조절]에서 섬모체를 이완(0 %)으로 두고 25 cm 책 보기', ok: () => F.sawRelaxNear },
  { id: 'hit1', label: '맞추기1', tab: 'focus', text: '[직접 조절]로 섬모체를 움직여 상을 망막에 맞추기', ok: () => F.hits.size >= 1 },
  { id: 'hit2', label: '맞추기2', tab: 'focus', text: '다른 거리에서도 직접 조절로 상을 망막에 맞추기 (거리 2곳)', ok: () => F.hits.size >= 2 },
];
// 힌트(교사가 웹앱 대시보드에서 켬) — 강조할 곳·손가락 동작만, 정답 자리·값은 가리키지 않음
const firstChip = () => CHIP_ORDER.map(k => chipEls[k]).find(b => !b.classList.contains('done'));
const lvBtn = n => document.querySelector(`#levels .lv[data-n="${n}"]`);
const distBtn = i => document.querySelector(`#dists .lv[data-i="${i}"]`);
const toManual = { target: '#btnManual', text: '<b>직접 조절</b>을 눌러 섬모체를 내 손으로 움직일 수 있게 해요.' };
const coverHint = () => L.phase === 'covered'
  ? (L.coverReady ? { target: '#btnOpen', text: '1분이 지났어요. <b>눈 뜨기</b>를 눌러 그 순간의 동공을 봐요.' }
    : { target: '#btnCover', action: 'look', text: '눈을 가리고 기다리는 중이에요. 시간이 다 지나면 <b>눈 뜨기</b>가 열려요.' })
  : { target: '#btnCover', text: '<b>눈 가리기 (1분)</b>를 눌러 눈을 감고 기다려요.' };
const HINTS = {
  label4: () => ({ target: firstChip, action: 'drag', to: '#cvWrap', toAt: [0.5, 0.2], text: `이름표를 끌어 눈 단면의 알맞은 <b>점선 원</b>에 놓아요. (지금 ${placedN()}/4)` }),
  label8: () => ({ target: firstChip, action: 'drag', to: '#cvWrap', toAt: [0.5, 0.2], text: `남은 이름표도 끌어 <b>점선 원</b>에 붙여요. 두 번 틀린 자리에는 첫 글자 힌트가 생겨요. (지금 ${placedN()}/8)` }),
  path: () => T.path && !T.pathDone
    ? { target: '#cvWrap', action: 'look', text: '빛이 어느 구조를 차례로 지나는지 끝까지 따라가 봐요.' }
    : { target: '#btnPath', text: '<b>✨ 빛의 길 보기</b>를 눌러요.' },
  predict: () => L.guess
    ? { target: '#levels', text: '이제 <b>밝기 단계</b> 하나를 눌러 예측이 맞는지 확인해요.' }
    : { target: '#predict', text: '먼저 동공이 어떻게 될지 <b>예측</b> 단추 하나를 골라요.' },
  levels: () => ({ target: () => lvBtn(L.tried.has(1) ? 5 : 1), text: '이 밝기 단계를 눌러 <b>동공 넓이</b>를 읽어 봐요.' }),
  cover: coverHint,
  flash: () => (L.coverDone || L.phase === 'covered' ? (L.phase === 'covered' ? coverHint() : { target: '#btnFlash', text: '<b>손전등 비추기</b>를 눌러 동공이 어떻게 변하는지 봐요.' }) : coverHint()),
  autoDist: () => F.mode !== 'auto'
    ? { target: '#btnAuto', text: '<b>자동 조절</b>을 눌러요.' }
    : { target: () => distBtn(F.autoTried.has(25) ? [1, 2, 3, 4].find(i => !F.autoTried.has(DISTS[i].cm)) ?? 4 : 0), text: `거리 단계를 바꾸며 섬모체와 수정체를 봐요. (${F.autoTried.size}/3)` },
  relaxNear: () => F.mode !== 'manual' ? toManual
    : F.di !== 0 ? { target: () => distBtn(0), text: '<b>25 cm</b> 거리를 골라요.' }
      : { target: '#ciliary', action: 'slide', text: '섬모체 막대를 왼쪽 끝 <b>이완 0 %</b>까지 밀어요.' },
  hit1: () => F.mode !== 'manual' ? toManual
    : { target: '#ciliary', action: 'slide', text: '섬모체 막대를 천천히 밀며 <b>상의 위치</b>가 어떻게 바뀌는지 봐요.' },
  hit2: () => F.mode !== 'manual' ? toManual
    : F.hits.has(DISTS[F.di].cm) ? { target: '#dists', text: '<b>다른 거리</b> 단계를 골라요. 섬모체는 그대로 남아 있어요.' }
      : { target: '#ciliary', action: 'slide', text: '섬모체 막대를 움직여 이 거리에서도 상을 맞춰 봐요.' },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
let guide = null;
function progressExtra() {
  return {
    labels: `${placedN()}/8`,
    compare: L.cmpOpen == null && L.cmpLight == null ? '' : `${L.cmpOpen == null ? '—' : f1(L.cmpOpen)}→${L.cmpLight == null ? '—' : f1(L.cmpLight)} mm`,
    focusHits: F.hits.size,
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!isLocked()) {
      const steps = {}, labels = {};
      MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      SimBridge.progress(steps, labels, progressExtra());
    }
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    const chip = $('btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('mCount').textContent = `${n}/${N}`;
  $('mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('mBar').style.width = `${(n / N) * 100}%`;
  $('btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tabs button').forEach(b => {
    const g = GROUPS.find(x => x.tab === b.dataset.tab), d = g && groupDone(g);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = guide ? guide.next() : MISSIONS.find(m => !MDONE.has(m.id));
  $('mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  if (guide) guide.refresh();
}
function openMissions() {
  renderMissions();
  const cr = $('btnMission').getBoundingClientRect();
  $('missionPop').style.top = `${Math.round(cr.bottom + 6)}px`;
  $('missionPop').hidden = false; $('btnMission').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeMissions() { if ($('missionPop').hidden) return; $('missionPop').hidden = true; $('btnMission').setAttribute('aria-expanded', 'false'); }
$('btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b) return;
  closeMissions(); if (S.tab !== b.dataset.tab) setTab(b.dataset.tab);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

// ── 이어 하기 (SimSave, 키 science-sim:save:15-3-4-1-01-old, version 1) ──
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return {
    tab: S.tab, quality: S.quality, missions: [...MDONE],
    T: { placed: Object.keys(T.placed).filter(k => T.placed[k]), mistakes: T.mistakes, miss: T.miss, pathShown: T.pathShown, pathDone: T.pathDone },
    L: { level: L.level, tried: [...L.tried], predictions: L.predictions, coverDone: L.coverDone, flashlightDone: L.flashlightDone, cmpOpen: L.cmpOpen, cmpLight: L.cmpLight },
    F: { di: F.di, mode: F.mode, c: Math.round(F.c), tried: [...F.tried], hits: [...F.hits], autoTried: [...F.autoTried], sawRelaxNear: F.sawRelaxNear },
  };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') { S.quality = 'low'; $('qualTxt').textContent = ' 품질: 낮음'; }
    if (!d.keepMissions) {
      const t = d.T || {}, l = d.L || {}, f = d.F || {};
      (t.placed || []).forEach(k => { if (SBY[k]) T.placed[k] = true; });
      T.mistakes = t.mistakes || 0; T.miss = t.miss || {}; T.pathShown = !!t.pathShown; T.pathDone = !!t.pathDone;
      if (T.pathDone && allPlaced()) T.path = { t: 999, step: PATH.length - 1, done: true };
      if (l.level >= 1 && l.level <= 5) { L.level = l.level; L.pupil = LEVELS[l.level - 1].d; }
      (l.tried || []).forEach(n => L.tried.add(n));
      L.predictions = Array.isArray(l.predictions) ? l.predictions : [];
      L.coverDone = !!l.coverDone; L.flashlightDone = !!l.flashlightDone;
      L.cmpOpen = l.cmpOpen ?? null; L.cmpLight = l.cmpLight ?? null;
      if (f.di >= 0 && f.di < DISTS.length) F.di = f.di;
      if (f.mode === 'manual' || f.mode === 'auto') F.mode = f.mode;
      F.c = F.mode === 'auto' ? needOf(DISTS[F.di].cm) * 100 : clamp(+f.c || 0, 0, 100);
      (f.tried || []).forEach(v => F.tried.add(v)); (f.hits || []).forEach(v => F.hits.add(v)); (f.autoTried || []).forEach(v => F.autoTried.add(v));
      F.sawRelaxNear = !!f.sawRelaxNear;
      F.wasFocus = imagePosOf(F.c, DISTS[F.di].cm) === 'retina';
    }
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() {
  const cr = $('btnRestart').getBoundingClientRect(), pop = $('restartPop');
  pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('btnRestart').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeRestart() { if ($('restartPop').hidden) return; $('restartPop').hidden = true; $('btnRestart').setAttribute('aria-expanded', 'false'); }
$('btnRestart').addEventListener('click', e => { if (isLocked()) return; e.stopPropagation(); closeMissions(); $('restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); });
$('rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('rsSim').addEventListener('click', () => {
  if (isLocked()) return;
  // 실험 조작·기록만 지우고 미션 완료 기록은 남김
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: S.quality, tab: S.tab, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
});
$('rsAll').addEventListener('click', () => {
  if (isLocked()) return;
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });

// ── 잠금 ──
let lockedNow = false;
function applyLock(on) {
  if (on === lockedNow) return;
  if (on) { checkMissions(true); save.saveNow(snapshot); }
  lockedNow = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { closeMissions(); closeRestart(); cancelSelect(); }
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

// 시작
const restored = restoreSaved();
setTab(restored && ['structure', 'light', 'focus'].includes(restored.tab) ? restored.tab : 'structure', true);
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => S.tab,
  tabButton: t => document.querySelector(`.tabs button[data-tab="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => isLocked(),
  onShow: () => { if (!isLocked()) SimBridge.setState({ simHints: { ...guide.count } }); },
});
checkMissions(true);
renderMissions();
syncUI();
resize();
push();
if (restored) {
  if (T.pathDone && allPlaced()) setMsg('msgStructure', '빛이 지나간 순서대로 이름표에 번호가 붙어 있어요.', 'good');
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);
window.__sim = { S, T, L, F, missions: MDONE, guide };
