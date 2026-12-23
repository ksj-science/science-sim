// 22-2-7-2-03-old 저항의 연결 — ① 해 보기(전구 직렬·병렬) ② 장식용 전구 ③ 우리 집 전기(멀티탭·퓨즈)
import { sound } from '../../lib/sound.js';
import { toast as libToast } from '../../lib/utils.js';
// 알림은 단계 띠·지금 할 일 줄 아래(무대 위쪽)에 띄워 단계 띠를 가리지 않게 함
function placeToast() {
  const els = ['#steps', '#todo'].map(q => document.querySelector(q)).filter(e => e && e.offsetParent);
  const bottom = Math.max(56, ...els.map(e => e.getBoundingClientRect().bottom));
  document.documentElement.style.setProperty('--toast-top', `${Math.round(bottom + 8)}px`);
}
function toast(msg, ms) { placeToast(); libToast(msg, ms); }
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import {
  VW, VH, G1, sockets, boxBulbs, paths1, switchPoint, hit1, drawTab1,
  TREE, hit2, drawTab2, HOLES, DEV_Y, BAR, hit3, overTap, drawTab3, setTextBoost,
} from './draw.js';

const UNIT = '22-2-7-2-03-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const app = { tab: '1', paused: false, quality: 'high', locked: false };
const isLow = () => app.quality === 'low';

/* ═════════════ 상태 ═════════════ */
const VOLT = 3.0, R1 = 10;              // 전원 3.0 V 고정, 전구 하나 10 Ω(모형 내부값, 화면에 표시 안 함)
const LIMIT = 16.0;                     // 멀티탭 퓨즈 한계(A)
const DEVS = {
  tv: { name: '텔레비전', a: 0.5, ico: '📺' },
  fan: { name: '선풍기', a: 0.3, ico: '🌀' },
  rice: { name: '전기밥솥', a: 4.5, ico: '🍚' },
  micro: { name: '전자레인지', a: 5.0, ico: '🍱' },
  dryer: { name: '헤어드라이어', a: 7.0, ico: '💨' },
  heater: { name: '전기난로', a: 9.0, ico: '🔥' },
};
const DEV_IDS = Object.keys(DEVS);
const josa = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 ? '을' : '를'; };
const freshLab = () => ({
  board: 'one', slots: 2, bulbs: [false], sw: false, flow: false, meter: false,
  armSer: false, armPar: false, seenSer3: false, seenPar3: false,
  rec: { amp: { one: '', ser: '', par: '' }, serBright: '', parBright: '', serOut: '', parOut: '' },
});
const freshDeco = () => ({ mode: 'ser', broken: [false, false, false, false, false, false], challenge: false, groupMode: 'ser', swY: false, swR: false, auto: false, seenY: false, seenR: false, serTries: 0 });
const freshHouse = () => ({ plugged: [null, null, null, null], on: {}, fuseOk: true, maxA: 0, prevOn2: false, offSeen: false, blownCount: 0, safeOk: false });
let S = freshLab();
let D = freshDeco();
let H = freshHouse();
let glovesShown = false, introClosed = false;
const V = { swAng: 0.75, phase: {}, drag: null, fly: null, t: 0, low: false, dragOver: -1 };   // 그리기용(저장 안 함)
const HT = { overT: 0, safeT: 0, warnT: 0, autoT: 0 };

/* ═════════════ 모형 ═════════════ */
const r2 = v => Math.round(v * 100) / 100;
const r1 = v => Math.round(v * 10) / 10;
const nIn = () => S.bulbs.filter(Boolean).length;
/** ① 회로: 전체 전류 I, 전구마다 전압·전류·밝기 */
function model() {
  const n = S.bulbs.length, k = nIn();
  const bulbs = S.bulbs.map(() => ({ V: 0, A: 0, b: 0 }));
  let I = 0;
  if (S.sw) {
    if (S.board === 'one') { if (S.bulbs[0]) { I = r2(VOLT / R1); bulbs[0] = { V: VOLT, A: I }; } }
    else if (S.board === 'ser') {
      if (k === n) { I = r2(VOLT / (n * R1)); bulbs.forEach(b => { b.V = r1(VOLT / n); b.A = I; }); }
    } else {
      S.bulbs.forEach((on, i) => { if (on) bulbs[i] = { V: VOLT, A: r2(VOLT / R1) }; });
      I = r2(k * VOLT / R1);
    }
  }
  bulbs.forEach(b => { b.b = b.A > 0 ? (b.V * b.A) / (VOLT * VOLT / R1) : 0; });
  return { V: VOLT, I, bulbs, lit: bulbs.filter(b => b.A > 0).length };
}
const full = () => S.bulbs.every(Boolean) && S.sw;
const isCfg = (board, slots) => S.board === board && (board === 'one' || S.slots === slots);
/** ② 장식용 전구: 켜진 전구 */
function decoLit() {
  const lit = [false, false, false, false, false, false];
  if (!D.challenge) {
    const nb = D.broken.filter(Boolean).length;
    for (let i = 0; i < 6; i++) lit[i] = D.mode === 'ser' ? nb === 0 : !D.broken[i];
  } else {
    let y, r;
    if (D.groupMode === 'par') { y = D.swY; r = D.swR; } else { y = r = D.swY && D.swR; }
    TREE.forEach((p, i) => { lit[i] = p.c === 'Y' ? y : r; });
  }
  const litCount = lit.filter(Boolean).length;
  const litY = lit[0], litR = lit[1];
  return { lit, litCount, broken: D.broken.filter(Boolean).length, litY, litR, alt: D.challenge && D.seenY && D.seenR && litY !== litR };
}
/** ③ 멀티탭 */
const pluggedIds = () => H.plugged.filter(Boolean);
const demandA = () => r1(pluggedIds().reduce((s, id) => s + (H.on[id] ? DEVS[id].a : 0), 0));
const tapA = () => (H.fuseOk ? demandA() : 0);
const onCount = () => pluggedIds().filter(id => H.on[id]).length;

/** 조작 뒤 파생 상태(미션 판정에 쓰는 '거쳐 간 상태') 갱신 */
function updateDerived() {
  if (isCfg('ser', 2) && full()) S.armSer = true;
  if (isCfg('par', 2) && full()) S.armPar = true;
  if (isCfg('ser', 3) && full()) S.seenSer3 = true;
  if (isCfg('par', 3) && full()) S.seenPar3 = true;
  if (D.challenge) {
    const L = decoLit();
    if (L.litY && !L.litR) D.seenY = true;
    if (L.litR && !L.litY) D.seenR = true;
  }
  const a = tapA();
  if (a > H.maxA) H.maxA = a;
  if (H.fuseOk && onCount() >= 2) H.prevOn2 = true;
}

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  tok() { sound.soft(); },
  insert() { tone({ freq: 1500, freq2: 900, type: 'square', dur: 0.03, vol: 0.06 }); noise({ dur: 0.05, from: 3000, to: 1600, vol: 0.1 }); tone({ freq: 700, type: 'triangle', dur: 0.06, vol: 0.12, delay: 0.04 }); },
  remove() { tone({ freq: 760, freq2: 520, type: 'sine', dur: 0.09, vol: 0.15 }); },
  swClose() { tone({ freq: 900, freq2: 300, type: 'square', dur: 0.03, vol: 0.08 }); noise({ dur: 0.04, from: 1600, to: 700, vol: 0.12 }); },
  swOpen() { tone({ freq: 2400, freq2: 1400, type: 'square', dur: 0.025, vol: 0.07 }); noise({ dur: 0.03, from: 4000, to: 2600, vol: 0.09 }); },
  hum(b) { if (b <= 0) return; tone({ freq: 180 + 260 * Math.sqrt(b), type: 'sine', dur: 0.22, vol: 0.03 + 0.06 * Math.sqrt(b), attack: 0.03, delay: 0.05 }); },
  board() { sound.swish(0.28); },
  beep() { sound.beep(1568); },
  crack() { noise({ dur: 0.05, from: 6000, to: 3500, vol: 0.14 }); tone({ freq: 3200, freq2: 2600, type: 'triangle', dur: 0.04, vol: 0.06 }); },
  allOff() { tone({ freq: 660, type: 'triangle', dur: 0.14, vol: 0.12 }); tone({ freq: 440, type: 'triangle', dur: 0.2, vol: 0.12, delay: 0.13 }); },
  autoTick() { tone({ freq: 1900, type: 'sine', dur: 0.02, vol: 0.025 }); },
  plug() { noise({ dur: 0.06, from: 1200, to: 500, vol: 0.14 }); tone({ freq: 220, freq2: 160, type: 'sine', dur: 0.08, vol: 0.12 }); },
  devOn(id) {
    if (id === 'tv') { tone({ freq: 1046, type: 'sine', dur: 0.12, vol: 0.1 }); tone({ freq: 1568, type: 'sine', dur: 0.18, vol: 0.09, delay: 0.1 }); }
    else if (id === 'dryer' || id === 'fan') noise({ dur: 0.32, from: id === 'fan' ? 500 : 1400, to: id === 'fan' ? 900 : 3600, vol: 0.09 });
    else if (id === 'heater') { tone({ freq: 120, type: 'sawtooth', dur: 0.3, vol: 0.03 }); noise({ dur: 0.25, from: 300, to: 700, vol: 0.05 }); }
    else { tone({ freq: 880, type: 'triangle', dur: 0.1, vol: 0.1 }); tone({ freq: 660, type: 'triangle', dur: 0.12, vol: 0.08, delay: 0.1 }); }
  },
  devOff() { tone({ freq: 600, freq2: 380, type: 'triangle', dur: 0.12, vol: 0.1 }); },
  warn() { tone({ freq: 110, type: 'sawtooth', dur: 0.35, vol: 0.035, attack: 0.05 }); },
  blow() { noise({ dur: 0.12, from: 900, to: 200, vol: 0.22 }); tone({ freq: 520, freq2: 120, type: 'triangle', dur: 0.5, vol: 0.12, delay: 0.08 }); },
  fuseFix() { sound.record(); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
  whoosh() { sound.whoosh(); },
};

/* ═════════════ 캔버스 ═════════════ */
const cv = $('#cv'), cx = cv.getContext('2d');
const view = { w: 1, h: 1, s: 1, ox: 0, oy: 0, dpr: 1 };
function resize() {
  const r = $('#cvbox').getBoundingClientRect();
  view.dpr = isLow() ? 1 : Math.min(2, window.devicePixelRatio || 1);
  view.w = Math.max(1, r.width); view.h = Math.max(1, r.height);
  cv.width = Math.round(view.w * view.dpr); cv.height = Math.round(view.h * view.dpr);
  cv.style.width = view.w + 'px'; cv.style.height = view.h + 'px';
  view.s = Math.min(view.w / VW, view.h / VH);
  view.ox = (view.w - VW * view.s) / 2; view.oy = (view.h - VH * view.s) / 2;
  setTextBoost(Math.min(1.2, Math.max(1, 0.72 / view.s)));
  placeToast();
  redraw = true;
}
new ResizeObserver(resize).observe($('#cvbox'));
function toV(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - view.ox) / view.s, y: (e.clientY - r.top - view.oy) / view.s }; }
function toScreen(x, y) { const r = cv.getBoundingClientRect(); return { x: r.left + view.ox + x * view.s, y: r.top + view.oy + y * view.s }; }
const BG = { 1: '#dccbaf', 2: '#22325c', 3: '#ece1cf' };
let redraw = true;
function render() {
  cx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  cx.fillStyle = BG[app.tab]; cx.fillRect(0, 0, view.w, view.h);
  cx.save(); cx.translate(view.ox, view.oy); cx.scale(view.s, view.s);
  cx.beginPath(); cx.rect(0, 0, VW, VH); cx.clip();
  V.low = isLow();
  if (app.tab === '1') drawTab1(cx, S, model(), V);
  else if (app.tab === '2') drawTab2(cx, D, decoLit(), V);
  else drawTab3(cx, H, { tapA: tapA() }, V, DEVS);
  cx.restore();
}
function animating() {
  if (V.drag || V.fly || Math.abs(V.swAng - (S.sw ? 0 : 0.75)) > 0.001) return true;
  if (app.paused) return false;
  if (app.tab === '1') return S.flow && model().I > 0;
  if (app.tab === '2') return !isLow();
  return onCount() > 0 && H.fuseOk || tapA() > LIMIT;
}

/* ═════════════ 시간 흐름 ═════════════ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  // 스위치 칼날
  const tgt = S.sw ? 0 : 0.75;
  if (V.swAng !== tgt) { V.swAng += (tgt - V.swAng) * Math.min(1, dt * 14); if (Math.abs(V.swAng - tgt) < 0.002) V.swAng = tgt; }
  if (V.fly) { V.fly.k += dt / 0.32; const k = Math.min(1, V.fly.k), e = 1 - Math.pow(1 - k, 3); V.fly.x = V.fly.x0 + (V.fly.x1 - V.fly.x0) * e; V.fly.y = V.fly.y0 + (V.fly.y1 - V.fly.y0) * e - Math.sin(k * Math.PI) * 60; if (k >= 1) { const i = V.fly.i; V.fly = null; placeBulb(i); } }
  if (!app.paused && !app.locked) {
    V.t += dt;
    // 전류 점: 0.30 A일 때 초당 60px
    if (app.tab === '1' && S.flow) for (const p of paths1(S, model())) V.phase[p.id] = (V.phase[p.id] || 0) + 60 * (p.I / 0.30) * dt;
    // ② 자동 깜빡이
    if (D.challenge && D.auto) {
      HT.autoT += dt;
      if (HT.autoT >= 0.8) { HT.autoT = 0; const y = !D.swY; D.swY = y; D.swR = !y; if (app.tab === '2') sfx.autoTick(); updateDerived(); mark(); }
    }
    // ③ 멀티탭·퓨즈
    const a = tapA();
    if (H.fuseOk && a > LIMIT) { HT.overT += dt; if (HT.overT >= 1.5) blowFuse(); } else HT.overT = 0;
    if (H.fuseOk && a >= 12) { HT.warnT += dt; if (HT.warnT >= 1) { HT.warnT = 0; if (app.tab === '3') sfx.warn(); } } else HT.warnT = 0.7;
    if (H.blownCount > 0 && H.fuseOk && onCount() >= 2 && a <= LIMIT) { HT.safeT += dt; if (HT.safeT >= 3 && !H.safeOk) { H.safeOk = true; mark(); } } else HT.safeT = 0;
  }
  if (redraw || animating()) { redraw = false; render(); }
  requestAnimationFrame(frame);
}

/* ═════════════ 공통 도우미 ═════════════ */
let dirty = true;
function mark() { dirty = true; redraw = true; renderPanel(); }
let bubbleT = 0;
function bubble(txt, cls = '', ms = 3800) {
  const el = $('#stageBubble'); el.innerHTML = txt; el.className = 'bubble ' + cls; el.hidden = false;
  clearTimeout(bubbleT); bubbleT = setTimeout(() => { el.hidden = true; }, ms);
}
const guard = fn => (...a) => { if (!app.locked) return fn(...a); };

/* ═════════════ ① 조작 ═════════════ */
const BNAME = { one: '전구 1개 회로', ser: '직렬연결', par: '병렬연결' };
function setBoard(b, slots = S.slots) {
  if (b === S.board && (b === 'one' || slots === S.slots)) { sfx.tok(); return; }
  S.board = b; S.slots = slots;
  S.bulbs = new Array(b === 'one' ? 1 : slots).fill(false);
  S.sw = false; S.armSer = false; S.armPar = false; V.drag = null; V.fly = null;
  sfx.board();
  bubble(`${BNAME[b]}${b === 'one' ? '' : ` · 끼우개 ${slots}개`} 회로판이에요. 전구를 끼우고 스위치를 닫아 봐요.`);
  mark();
}
function setSwitch(on) {
  if (S.sw === on) return;
  const before = model();
  S.sw = on;
  on ? sfx.swClose() : sfx.swOpen();
  const m = model();
  if (on) { const b = Math.max(0, ...m.bulbs.map(x => x.b)); sfx.hum(b); if (m.I === 0 && nIn() > 0) bubble('스위치를 닫았지만 전구가 켜지지 않아요. 전류가 흐르는 길이 이어져 있나요?', 'warn'); }
  else if (before.I > 0) bubble('스위치를 열면 회로가 끊어져 전류가 흐르지 않아요.');
  updateDerived(); mark();
}
function boxCount() { return 3 - nIn() - (V.fly ? 1 : 0); }
function placeBulb(i) {
  if (S.bulbs[i]) return;
  const before = model();
  S.bulbs[i] = true;
  sfx.insert();
  const m = model();
  if (m.I > 0) sfx.hum(m.bulbs[i].b);
  if (S.sw && before.I !== m.I) explain(before, m);
  updateDerived(); mark();
}
function insertAt(i) {
  if (S.bulbs[i] || V.fly) return;
  if (boxCount() <= 0) { toast('부품 상자에 전구가 없어요'); return; }
  const from = boxBulbs(boxCount())[boxCount() - 1], to = sockets(S)[i];
  V.fly = { i, k: 0, x0: from.x + 12, y0: from.y, x1: to.x, y1: to.y, x: from.x, y: from.y };
  sfx.tok(); redraw = true;
}
function removeAt(i) {
  if (!S.bulbs[i]) return;
  const before = model();
  S.bulbs[i] = false;
  sfx.remove();
  if (!glovesShown) { glovesShown = true; toast('🧤 뜨거운 전구는 맨손으로 만지지 않아요 — 면장갑!', 3200); }
  const m = model();
  if (S.sw && before.I > 0) {
    if (m.I === 0) { sfx.allOff(); }
    explain(before, m, true);
  }
  updateDerived(); mark();
}
function explain(before, m, removed) {
  if (!S.sw) return;
  if (S.board === 'ser' && removed && m.I === 0) bubble('전구 하나를 뺐더니 <b>나머지 전구도 꺼졌어요</b>. 전류가 흐르는 길이 하나뿐이라 끊어졌기 때문이에요.', 'warn', 5200);
  else if (S.board === 'par' && removed && m.lit > 0) bubble(`전구 하나를 빼도 <b>남은 전구는 그대로 켜져</b> 있어요. 전체 전류 ${before.I.toFixed(2)} A → ${m.I.toFixed(2)} A`, 'ok', 5200);
  else if (m.I !== before.I) bubble(`전체 전류 ${before.I.toFixed(2)} A → <b>${m.I.toFixed(2)} A</b>`, '', 3000);
}
function cfgRow() {
  if (!S.sw || !S.bulbs.every(Boolean)) return null;
  if (S.board === 'one') return 'one';
  if (S.slots !== 2) return null;
  return S.board;
}
function recordAmp() {
  const row = cfgRow();
  if (!row) { toast('전구 1개 회로, 또는 끼우개 2개에 전구를 모두 끼운 직렬·병렬 회로에서 스위치를 닫고 기록해요', 3400); sfx.tok(); return; }
  S.rec.amp[row] = model().I.toFixed(2);
  sfx.beep();
  const tr = $(`#recTable tr[data-row="${row}"]`); tr.classList.remove('flash'); void tr.offsetWidth; tr.classList.add('flash');
  toast(`📝 ${row === 'one' ? '전구 1개' : row === 'ser' ? '직렬 2개' : '병렬 2개'} 회로의 전체 전류 ${S.rec.amp[row]} A를 기록했어요`, 2400);
  mark();
}
const REC_GATE = { serBright: 'ser', parBright: 'par', serOut: 'serOut', parOut: 'parOut' };
const REC_NEED = { serBright: '직렬 2개에 불을 켜 본 뒤', parBright: '병렬 2개에 불을 켜 본 뒤', serOut: '직렬 회로에서 전구를 빼 본 뒤', parOut: '병렬 회로에서 전구를 빼 본 뒤' };
const recDone = () => ['one', 'ser', 'par'].every(r => S.rec.amp[r]) && ['serBright', 'parBright', 'serOut', 'parOut'].every(k => S.rec[k]);

// 무대 포인터 (마우스·터치)
let ptr = null;
cv.addEventListener('pointerdown', guard(e => {
  cv.focus({ preventScroll: true });
  const p = toV(e);
  if (app.tab === '1') {
    const h = hit1(S, p.x, p.y);
    if (!h) return;
    if (h.type === 'switch') { setSwitch(!S.sw); return; }
    if (h.type === 'socket') { insertAt(h.i); return; }
    if (h.type === 'box') { if (boxCount() <= 0 || V.fly) { toast('부품 상자에 전구가 없어요'); return; } ptr = { kind: 'bulb', from: 'box', x0: p.x, y0: p.y, moved: false, id: e.pointerId }; }
    if (h.type === 'bulb') ptr = { kind: 'bulb', from: h.i, x0: p.x, y0: p.y, moved: false, id: e.pointerId };
    if (ptr) cv.setPointerCapture(e.pointerId);
  } else if (app.tab === '2') {
    const i = hit2(p.x, p.y);
    if (i >= 0) toggleBroken(i);
  } else {
    const h = hit3(p.x, p.y);
    if (h && h.type === 'dev' && H.plugged[h.i]) toggleDev(H.plugged[h.i]);
    else if (h && h.type === 'hole' && !H.plugged[h.i]) { toast('오른쪽 기구 카드를 끌어 이 구멍에 꽂아요'); sfx.tok(); }
  }
}));
function nearEmpty(x, y) {
  let best = null, bd = 60;
  sockets(S).forEach((s, i) => { if (S.bulbs[i] && ptr && ptr.from !== i) return; if (S.bulbs[i]) return; const d = Math.hypot(x - s.x, y - (s.y - 14)); if (d < bd) { bd = d; best = { ...s, i }; } });
  return best;
}
cv.addEventListener('pointermove', e => {
  if (!ptr || app.locked) return;
  const p = toV(e);
  if (!ptr.moved && Math.hypot(p.x - ptr.x0, p.y - ptr.y0) > 8) { ptr.moved = true; sfx.tok(); }
  if (ptr.moved) { V.drag = { from: ptr.from, x: p.x, y: p.y, near: nearEmpty(p.x, p.y) }; redraw = true; }
});
function endPtr(e, cancel) {
  if (!ptr) return;
  const p = toV(e), d = ptr; ptr = null; V.drag = null; redraw = true;
  if (cancel || app.locked) return;
  if (d.from === 'box') {
    if (!d.moved) { const i = S.bulbs.findIndex(b => !b); if (i >= 0) insertAt(i); else toast('빈 끼우개가 없어요'); return; }
    const n = nearEmpty(p.x, p.y);
    if (n) placeBulb(n.i); else sfx.tok();
  } else {
    if (!d.moved) { removeAt(d.from); return; }
    const n = nearEmpty(p.x, p.y);
    if (n && n.i !== d.from) { S.bulbs[d.from] = false; placeBulb(n.i); return; }
    if (n && n.i === d.from) { sfx.tok(); return; }
    removeAt(d.from);
  }
}
cv.addEventListener('pointerup', e => endPtr(e, false));
cv.addEventListener('pointercancel', e => endPtr(e, true));
cv.addEventListener('keydown', guard(e => {
  if (app.tab === '1') {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setSwitch(!S.sw); }
    const k = +e.key; if (k >= 1 && k <= S.bulbs.length) { e.preventDefault(); S.bulbs[k - 1] ? removeAt(k - 1) : insertAt(k - 1); }
  } else if (app.tab === '2') { const k = +e.key; if (k >= 1 && k <= 6) toggleBroken(k - 1); }
  else { const k = +e.key; if (k >= 1 && k <= 4 && H.plugged[k - 1]) toggleDev(H.plugged[k - 1]); }
}));

$$('[data-board]').forEach(b => b.addEventListener('click', guard(() => setBoard(b.dataset.board, b.dataset.board === 'one' ? S.slots : S.slots))));
$$('[data-slots]').forEach(b => b.addEventListener('click', guard(() => {
  if (S.board === 'one') { toast('직렬연결이나 병렬연결 회로판에서 끼우개 수를 바꿀 수 있어요'); return; }
  setBoard(S.board, +b.dataset.slots);
})));
$('#btnSwitch').addEventListener('click', guard(() => setSwitch(!S.sw)));
$('#btnFlow').addEventListener('click', guard(() => { S.flow = !S.flow; sfx.tok(); if (S.flow) bubble('노란 점은 전류가 흐르는 방향과 세기를 보여 줘요. (+)극 → 회로 → (−)극'); mark(); }));
$('#btnMeter').addEventListener('click', guard(() => { S.meter = !S.meter; sfx.tok(); mark(); }));
$('#btnRec').addEventListener('click', guard(recordAmp));
$$('.rchips').forEach(g => g.addEventListener('click', guard(e => {
  const b = e.target.closest('.chip'); if (!b) return;
  const key = g.dataset.rec;
  S.rec[key] = S.rec[key] === b.dataset.v ? '' : b.dataset.v;
  sfx.tok(); mark();
})));
$('#introClose').addEventListener('click', () => { introClosed = true; $('#intro').hidden = true; sfx.tok(); mark(); });

/* ═════════════ ② 조작 ═════════════ */
function toggleBroken(i) {
  if (D.challenge) { toast('도전 중에는 전구를 고장 내지 않아요. 무리 스위치를 눌러 봐요'); sfx.tok(); return; }
  const before = decoLit();
  D.broken[i] = !D.broken[i];
  D.broken[i] ? sfx.crack() : sfx.insert();
  const L = decoLit();
  if (D.broken[i] && before.litCount > 0 && L.litCount === 0) { sfx.allOff(); bubble('전구 하나가 고장 났더니 <b>모든 전구가 꺼졌어요</b>!', 'warn'); }
  else if (D.broken[i] && L.litCount > 0) bubble(`고장 난 전구만 꺼지고 <b>나머지 ${L.litCount}개는 켜져 있어요</b>.`, 'ok');
  updateDerived(); mark();
}
function setDecoMode(m) { if (D.mode === m) { sfx.tok(); return; } D.mode = m; sfx.board(); updateDerived(); mark(); }
$('#decoSer').addEventListener('click', guard(() => setDecoMode('ser')));
$('#decoPar').addEventListener('click', guard(() => setDecoMode('par')));
$('#decoFix').addEventListener('click', guard(() => {
  if (!D.broken.some(Boolean)) { toast('고장 난 전구가 없어요'); sfx.tok(); return; }
  D.broken.fill(false); sfx.insert(); toast('🔧 고장 난 전구를 모두 고쳤어요'); updateDerived(); mark();
}));
$('#btnChallenge').addEventListener('click', guard(() => {
  D.challenge = !D.challenge;
  if (D.challenge) { D.broken.fill(false); D.swY = false; D.swR = false; bubble('노랑 무리와 빨강 무리에 스위치가 하나씩 있어요. 번갈아 켜지게 해 봐요!'); sound.rise(); }
  else { D.auto = false; sfx.tok(); }
  updateDerived(); mark();
}));
function setGroupMode(m) { if (D.groupMode === m) { sfx.tok(); return; } D.groupMode = m; sfx.board(); updateDerived(); mark(); }
$('#grpSer').addEventListener('click', guard(() => setGroupMode('ser')));
$('#grpPar').addEventListener('click', guard(() => setGroupMode('par')));
function flipGroupSw(k) {
  if (!D.challenge) return;
  D.auto = false;
  D[k] = !D[k]; D[k] ? sfx.swClose() : sfx.swOpen();
  if (D.groupMode === 'ser') D.serTries++;
  const L = decoLit();
  if (D.groupMode === 'ser' && D[k] && L.litCount === 0) bubble('스위치를 닫았는데 불이 안 켜져요. 다른 무리 스위치는 어떤가요?', 'warn');
  updateDerived(); mark();
}
$('#swY').addEventListener('click', guard(() => flipGroupSw('swY')));
$('#swR').addEventListener('click', guard(() => flipGroupSw('swR')));
$('#btnAuto').addEventListener('click', guard(() => {
  if (!D.challenge) return;
  D.auto = !D.auto; HT.autoT = 0.8; sfx.tok();
  if (D.auto) { D.swY = false; D.swR = true; }
  updateDerived(); mark();
}));

/* ═════════════ ③ 조작 ═════════════ */
function plug(id, hole = -1) {
  if (H.plugged.includes(id)) return;
  if (hole < 0 || H.plugged[hole]) hole = H.plugged.findIndex(x => !x);
  if (hole < 0) { toast('멀티탭 구멍이 다 찼어요. 기구 하나를 뽑아요'); sfx.tok(); return; }
  H.plugged[hole] = id; H.on[id] = false;
  sfx.plug(); toast(`🔌 ${DEVS[id].name}${josa(DEVS[id].name)} 멀티탭에 꽂았어요. 기구를 눌러 켜요`, 2200);
  updateDerived(); mark();
}
function unplug(id) {
  const i = H.plugged.indexOf(id); if (i < 0) return;
  H.plugged[i] = null; delete H.on[id]; sfx.remove(); updateDerived(); mark();
}
function toggleDev(id) {
  const before = H.fuseOk ? onCount() : 0;
  H.on[id] = !H.on[id];
  if (H.on[id]) { sfx.devOn(id); if (!H.fuseOk) toast('퓨즈가 끊어져서 전기가 오지 않아요'); }
  else {
    sfx.devOff();
    if (H.fuseOk && before >= 2 && onCount() >= 1) {
      H.offSeen = true;
      bubble(`${DEVS[id].name}만 꺼지고 <b>다른 기구는 그대로 켜져</b> 있어요.`, 'ok');
    }
  }
  const a = tapA();
  if (H.fuseOk && a > LIMIT) bubble(`전체 전류 ${a.toFixed(1)} A — <b>한계 16 A를 넘었어요!</b> 전선이 뜨거워져요`, 'warn', 2600);
  updateDerived(); mark();
}
function blowFuse() {
  H.fuseOk = false; H.blownCount++; HT.overT = 0;
  sfx.blow();
  bubble('💥 <b>퓨즈가 끊어졌어요!</b> 한계보다 큰 전류가 흘러 퓨즈 속 전선이 녹았어요. 멀티탭의 기구가 모두 꺼졌어요.', 'warn', 5600);
  $('#safeNote').hidden = false;
  updateDerived(); mark();
}
$('#btnFuse').addEventListener('click', guard(() => {
  if (H.fuseOk) return;
  H.fuseOk = true; HT.overT = 0; sfx.fuseFix();
  const a = tapA();
  toast(a > LIMIT ? `퓨즈를 바꿨어요. 그런데 전체 전류가 ${a.toFixed(1)} A예요 — 그대로면 또 끊어져요!` : '🔧 새 퓨즈로 바꿨어요', 3000);
  updateDerived(); mark();
}));
function buildDevCards() {
  $('#devs').innerHTML = DEV_IDS.map(id => `<div class="dev" data-dev="${id}">
    <span class="di" aria-hidden="true">${DEVS[id].ico}</span>
    <span class="dn"><b>${DEVS[id].name}</b><small>220 V · ${DEVS[id].a.toFixed(1)} A</small></span>
    <span class="da"></span></div>`).join('');
}
function renderDevCards() {
  $$('#devs .dev').forEach(card => {
    const id = card.dataset.dev, pl = H.plugged.includes(id), on = !!H.on[id];
    card.classList.toggle('plugged', pl); card.classList.toggle('on', pl && on && H.fuseOk);
    const want = pl ? `${on ? 'off' : 'on'}|unplug` : 'plug';
    const da = card.querySelector('.da');
    if (da.dataset.k === want) return;
    da.dataset.k = want;
    da.innerHTML = pl
      ? `<button class="btn sm ${on ? '' : 'primary'}" data-act="toggle">${on ? '끄기' : '켜기'}</button><button class="btn sm ghost" data-act="unplug" title="멀티탭에서 뽑기">뽑기</button>`
      : `<button class="btn sm" data-act="plug">꽂기</button>`;
  });
}
$('#devs').addEventListener('click', guard(e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('.dev').dataset.dev;
  if (b.dataset.act === 'plug') plug(id);
  else if (b.dataset.act === 'toggle') toggleDev(id);
  else unplug(id);
}));
// 기구 카드 끌어 꽂기
let cdrag = null;
$('#devs').addEventListener('pointerdown', guard(e => {
  if (e.target.closest('button')) return;
  const card = e.target.closest('.dev'); if (!card || H.plugged.includes(card.dataset.dev)) return;
  cdrag = { id: card.dataset.dev, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, pid: e.pointerId };
  card.setPointerCapture(e.pointerId);
}));
$('#devs').addEventListener('pointermove', e => {
  if (!cdrag) return;
  if (!cdrag.moved && Math.hypot(e.clientX - cdrag.x0, e.clientY - cdrag.y0) > 8) {
    cdrag.moved = true;
    const g = document.createElement('div'); g.className = 'dragghost'; g.textContent = DEVS[cdrag.id].ico + ' ' + DEVS[cdrag.id].name;
    document.body.appendChild(g); cdrag.ghost = g; sfx.tok();
  }
  if (cdrag.ghost) {
    cdrag.ghost.style.transform = `translate(${e.clientX - 40}px, ${e.clientY - 24}px)`;
    const p = toV(e);
    let hv = -1;
    if (overTap(p.x, p.y)) { let bd = 1e9; HOLES.forEach((h, i) => { if (H.plugged[i]) return; const d = Math.abs(p.x - h.x); if (d < bd) { bd = d; hv = i; } }); }
    if (hv !== V.dragOver) { V.dragOver = hv; redraw = true; }
  }
});
function endCard(e, cancel) {
  if (!cdrag) return;
  const d = cdrag; cdrag = null;
  if (d.ghost) d.ghost.remove();
  const hv = V.dragOver; V.dragOver = -1; redraw = true;
  if (cancel || app.locked) return;
  if (!d.moved) { plug(d.id); return; }
  if (hv >= 0) plug(d.id, hv);
  else { const p = toV(e); if (overTap(p.x, p.y)) plug(d.id); else sfx.tok(); }
}
$('#devs').addEventListener('pointerup', e => endCard(e, false));
$('#devs').addEventListener('pointercancel', e => endCard(e, true));

/* ═════════════ 화면 패널 ═════════════ */
function setPressed(el, on) { el.setAttribute('aria-pressed', on ? 'true' : 'false'); }
function renderPanel() {
  // ①
  const m = model();
  $$('[data-board]').forEach(b => setPressed(b, b.dataset.board === S.board));
  $$('[data-slots]').forEach(b => { setPressed(b, S.board !== 'one' && +b.dataset.slots === S.slots); b.classList.toggle('dim', S.board === 'one'); });
  const bs = $('#btnSwitch');
  bs.textContent = S.sw ? '🔌 스위치 열기' : '🔌 스위치 닫기'; bs.classList.toggle('primary', !S.sw);
  setPressed($('#btnFlow'), S.flow); setPressed($('#btnMeter'), S.meter);
  $('#mV').textContent = `${m.V.toFixed(1)} V`;
  $('#mA').textContent = `${m.I.toFixed(2)} A`;
  $('#mLit').textContent = `${m.lit} 개`;
  ['one', 'ser', 'par'].forEach(r => {
    const td = $(`[data-amp="${r}"]`); const v = S.rec.amp[r];
    td.textContent = v ? `${v} A` : '—'; td.classList.toggle('filled', !!v);
    $(`#recTable tr[data-row="${r}"]`).classList.toggle('cur', cfgRow() === r);
  });
  $$('.rchips').forEach(g => {
    const key = g.dataset.rec, open = MDONE.has(REC_GATE[key]);
    g.classList.toggle('locked', !open);
    g.title = open ? '관찰한 대로 골라요' : `${REC_NEED[key]} 고를 수 있어요`;
    g.querySelectorAll('.chip').forEach(c => { c.disabled = !open || app.locked; setPressed(c, S.rec[key] === c.dataset.v); });
  });
  $('#btnRec').classList.toggle('ready', !!cfgRow() && !S.rec.amp[cfgRow()]);
  $('#analogy').hidden = !recDone();
  $('#recHelp').hidden = recDone();
  $('#intro').hidden = introClosed || app.tab !== '1';
  // ②
  const L = decoLit();
  setPressed($('#decoSer'), D.mode === 'ser'); setPressed($('#decoPar'), D.mode === 'par');
  $('#decoSer').disabled = $('#decoPar').disabled = $('#decoFix').disabled = D.challenge;
  setPressed($('#btnChallenge'), D.challenge);
  $('#btnChallenge').textContent = D.challenge ? '⭐ 도전 끝내기 (고장 내기로 돌아가기)' : '⭐ 번갈아 켜기 도전 시작';
  $('#chalBody').classList.toggle('off', !D.challenge);
  ['#grpSer', '#grpPar', '#swY', '#swR', '#btnAuto'].forEach(s => { $(s).disabled = !D.challenge; });
  setPressed($('#grpSer'), D.groupMode === 'ser'); setPressed($('#grpPar'), D.groupMode === 'par');
  setPressed($('#swY'), D.swY); setPressed($('#swR'), D.swR); setPressed($('#btnAuto'), D.auto);
  $('#swY small').textContent = D.swY ? '닫힘' : '열림'; $('#swR small').textContent = D.swR ? '닫힘' : '열림';
  $('#dLit').textContent = `${L.litCount} 개`; $('#dBroken').textContent = `${D.challenge ? 0 : L.broken} 개`;
  // ③
  renderDevCards();
  const a = tapA();
  $('#hA').textContent = `${a.toFixed(1)} A`;
  $('#hA').className = a > LIMIT ? 'red' : a >= 12 ? 'amber' : '';
  $('#hOn').textContent = `${H.fuseOk ? onCount() : 0} 개`;
  $('#hFuse').textContent = H.fuseOk ? '이어짐' : '끊어짐';
  $('#hFuse').className = H.fuseOk ? '' : 'red';
  $('#btnFuse').disabled = H.fuseOk || app.locked;
  $('#fuseHelp').textContent = H.fuseOk ? '퓨즈 한계 16 A' : '퓨즈가 끊어졌어요';
  $('#safeNote').hidden = H.blownCount === 0;
}

/* ═════════════ 미션 ═════════════ */
const GROUPS = [
  { tab: '1', name: '① 해 보기' },
  { tab: '2', name: '② 장식용 전구' },
  { tab: '3', name: '③ 우리 집 전기' },
];
const MISSIONS = [
  { id: 'one', label: '전구1개', tab: '1', step: '전구 1개', text: '전구 1개 회로를 만들고 스위치를 닫아 밝기 보기', ok: () => isCfg('one') && full() },
  { id: 'ser', label: '직렬', tab: '1', step: '직렬 2개', text: '전구 2개를 직렬로 연결해 밝기를 전구 1개와 비교하기', ok: () => isCfg('ser', 2) && full() },
  { id: 'serOut', label: '직렬빼기', tab: '1', step: '직렬 빼기', text: '직렬 회로에서 전구 1개를 빼고 나머지 전구 보기', ok: () => S.armSer && isCfg('ser', 2) && S.sw && nIn() === 1 },
  { id: 'par', label: '병렬', tab: '1', step: '병렬 2개', text: '전구 2개를 병렬로 연결해 밝기를 전구 1개와 비교하기', ok: () => isCfg('par', 2) && full() },
  { id: 'parOut', label: '병렬빼기', tab: '1', step: '병렬 빼기', text: '병렬 회로에서 전구 1개를 빼고 나머지 전구 보기', ok: () => S.armPar && isCfg('par', 2) && S.sw && nIn() === 1 },
  { id: 'rec', label: '기록표', tab: '1', step: '기록표', text: '관찰 기록표(밝기·전체 전류·뺐을 때) 모두 채우기', ok: recDone },
  { id: 'more', label: '3개', tab: '1', step: '전구 3개', text: '전구 3개를 직렬로, 병렬로 연결해 전체 전류 비교하기', ok: () => S.seenSer3 && S.seenPar3 },
  { id: 'decS', label: '직렬줄', tab: '2', step: '직렬 줄 고장', text: '직렬로 연결한 장식용 전구 하나를 고장 내고 나머지 보기', ok: () => D.mode === 'ser' && !D.challenge && D.broken.some(Boolean) },
  { id: 'decP', label: '병렬줄', tab: '2', step: '병렬 줄 고장', text: '병렬로 연결한 장식용 전구 하나를 고장 내고 나머지 보기', ok: () => D.mode === 'par' && !D.challenge && D.broken.some(Boolean) && decoLit().litCount >= 1 },
  { id: 'blink', label: '번갈아', tab: '2', step: '번갈아 켜기', text: '노랑과 빨강 장식 전구가 번갈아 켜지고 꺼지게 만들기', ok: () => D.seenY && D.seenR },
  { id: 'tapOn', label: '멀티탭', tab: '3', step: '기구 2개 켜기', text: '멀티탭에 전기 기구 2개를 꽂아 켜기', ok: () => H.fuseOk && onCount() >= 2 },
  { id: 'tapOff', label: '따로끄기', tab: '3', step: '하나만 끄기', text: '켜진 기구 중 하나만 끄고 다른 기구 보기', ok: () => H.offSeen },
  { id: 'fuse', label: '과부하', tab: '3', step: '한계 넘기', text: '기구를 더 켜서 전체 전류 변화를 보고, 한계를 넘으면 어떻게 되는지 보기', ok: () => H.blownCount > 0 },
  { id: 'safe', label: '안전', tab: '3', step: '안전하게 쓰기', text: '퓨즈를 바꾸고 16 A를 넘지 않게 기구 2개 이상 다시 쓰기', ok: () => H.safeOk },
];

/* 힌트 (교사가 웹앱 대시보드에서 켬) — 캔버스 속 물체는 point, 패널은 target */
const sp = (x, y) => () => toScreen(x, y);
const swPt = () => { const p = switchPoint(V.swAng); return toScreen(p.x, p.y); };
function hintBuild(board, slots, extra = '') {
  if (S.board !== board) return { target: `[data-board="${board}"]`, text: `<b>${BNAME[board]}</b> 카드를 눌러 회로판을 골라요.${extra}` };
  if (board !== 'one' && S.slots !== slots) return { target: `[data-slots="${slots}"]`, text: `<b>끼우개 ${slots}개</b>를 골라요.${extra}` };
  const socks = sockets(S), e = S.bulbs.findIndex(b => !b);
  if (e >= 0) {
    const bb = boxBulbs(Math.max(1, boxCount()))[0];
    return { point: sp(bb.x + 12, bb.y), action: 'drag', toPoint: sp(socks[e].x, socks[e].y - 18), text: `부품 상자의 전구를 끌어 <b>빈 끼우개</b>에 끼워요. (빈 끼우개를 눌러도 돼요)${extra}` };
  }
  if (!S.sw) return { point: swPt, text: `<b>스위치</b>를 눌러 닫아 불을 켜요.${extra}` };
  return null;
}
function hintOut(arm, board, txt) {
  if (!arm) return hintBuild(board, 2, ' 먼저 불을 켠 뒤 전구를 빼요.');
  if (!isCfg(board, 2)) return hintBuild(board, 2);
  if (!S.sw) return { point: swPt, text: '<b>스위치</b>를 닫아요.' };
  const i = S.bulbs.findIndex(Boolean), socks = sockets(S);
  if (nIn() >= 2) return { point: sp(socks[i].x, socks[i].y - 18), action: 'drag', toPoint: sp(G1.box.x + 90, G1.box.y + 44), text: txt };
  return hintBuild(board, 2);
}
const devPt = i => sp(HOLES[i].x, DEV_Y);
const firstHole = () => Math.max(0, H.plugged.findIndex(x => !x));
function hintPlugNext(text) {
  const id = DEV_IDS.find(x => !H.plugged.includes(x));
  if (!id || !H.plugged.includes(null)) return null;
  return { target: `#devs .dev[data-dev="${id}"]`, action: 'drag', toPoint: sp(HOLES[firstHole()].x, HOLES[firstHole()].y), text };
}
const HINTS = {
  one: () => hintBuild('one', 2) || { target: '#mA', action: 'look', text: '전구의 밝기와 전체 전류를 봐요.' },
  ser: () => hintBuild('ser', 2, ' 두 전구를 한 줄로 이어요. 전구 1개일 때와 밝기를 비교해 봐요.'),
  serOut: () => hintOut(S.armSer, 'ser', '켜진 전구 하나를 끌어 <b>부품 상자</b>로 빼요(눌러도 빠져요). 남은 전구를 잘 봐요.'),
  par: () => hintBuild('par', 2, ' 두 갈래 길에 전구를 하나씩 끼워요.'),
  parOut: () => hintOut(S.armPar, 'par', '전구 하나를 빼요. <b>다른 전구는 어떻게 될까요?</b>'),
  rec: () => {
    const need = ['one', 'ser', 'par'].find(r => !S.rec.amp[r]);
    if (need) {
      if (cfgRow() === need) return { target: '#btnRec', text: '<b>📝 전류 기록</b>을 눌러 전원 장치 표시창의 전체 전류를 적어요.' };
      return hintBuild(need, 2, ' 회로를 다시 만들고 전류 표시창 값을 기록해요.');
    }
    const k = ['serBright', 'parBright', 'serOut', 'parOut'].find(x => !S.rec[x]);
    return { target: `[data-rec="${k}"]`, text: '관찰한 대로 골라요.' };
  },
  more: () => (!S.seenSer3 ? hintBuild('ser', 3, ' 전구를 하나 더 늘리면 전체 전류는?') : hintBuild('par', 3, ' 병렬도 3개로! 전체 전류는?')),
  decS: () => D.challenge ? { target: '#btnChallenge', text: '도전을 끝내고 고장 내기로 돌아가요.' }
    : D.mode !== 'ser' ? { target: '#decoSer', text: '<b>직렬 줄</b>을 골라요.' }
    : { point: sp(TREE[2].x, TREE[2].y), text: '트리의 전구 하나를 눌러 <b>고장</b> 내 봐요.' },
  decP: () => D.challenge ? { target: '#btnChallenge', text: '도전을 끝내고 고장 내기로 돌아가요.' }
    : D.mode !== 'par' ? { target: '#decoPar', text: '<b>병렬 줄</b>을 골라요.' }
    : { point: sp(TREE[3].x, TREE[3].y), text: '이번에는 병렬이에요. 하나가 고장 나면?' },
  blink: () => {
    if (!D.challenge) return { target: '#btnChallenge', text: '<b>번갈아 켜기 도전</b>을 시작해요.' };
    if (D.groupMode === 'ser' && D.serTries >= 3) return { target: '#groupModes', text: '두 무리를 <b>잇는 방법</b>을 바꿔 봐요.' };
    const t = !D.seenY ? (D.swR ? '#swR' : '#swY') : (D.swY ? '#swY' : '#swR');
    return { target: t, text: '스위치를 하나씩 눌러 봐요. 한쪽만 켜지나요?' };
  },
  tapOn: () => {
    if (pluggedIds().length < 2) return hintPlugNext('기구 카드를 끌어 <b>멀티탭 빈 구멍</b>에 꽂아요. ([꽂기]를 눌러도 돼요)');
    const i = H.plugged.findIndex(id => id && !H.on[id]);
    if (!H.fuseOk) return { target: '#btnFuse', text: '<b>퓨즈 바꾸기</b>를 눌러요.' };
    return i >= 0 ? { point: devPt(i), text: '꽂힌 기구를 눌러 <b>켜요</b>.' } : hintPlugNext('기구를 하나 더 꽂아요.');
  },
  tapOff: () => {
    if (!H.fuseOk) return { target: '#btnFuse', text: '<b>퓨즈 바꾸기</b>를 눌러요.' };
    if (onCount() < 2) return HINTS.tapOn();
    const i = H.plugged.findIndex(id => id && H.on[id]);
    return { point: devPt(i), text: '켜진 기구 <b>하나만</b> 눌러 꺼 봐요. 다른 기구는?' };
  },
  fuse: () => {
    const off = H.plugged.findIndex(id => id && !H.on[id]);
    if (tapA() > LIMIT) return { point: sp(BAR.x + BAR.w * 0.8, BAR.y + 15), action: 'look', text: '전체 전류 막대를 지켜봐요!' };
    if (off >= 0) return { point: devPt(off), text: '꺼진 기구를 눌러 켜고 <b>전류 막대</b>를 봐요.' };
    const nx = hintPlugNext('기구를 하나씩 더 꽂아 켜며 <b>전류 막대</b>를 봐요.');
    if (nx) return nx;
    const small = H.plugged.filter(Boolean).sort((a, b) => DEVS[a].a - DEVS[b].a)[0];
    return { target: `#devs .dev[data-dev="${small}"] [data-act="unplug"]`, text: '전류가 작은 기구를 <b>뽑고</b> 전류가 큰 기구를 꽂아 봐요.' };
  },
  safe: () => {
    if (!H.fuseOk) {
      if (demandA() > LIMIT) { const i = H.plugged.reduce((bi, id, k) => (id && H.on[id] && (bi < 0 || DEVS[id].a > DEVS[H.plugged[bi]].a) ? k : bi), -1); return { point: devPt(i), text: '전류가 큰 기구를 눌러 <b>꺼서</b> 줄여요. 그다음 퓨즈를 바꿔요.' }; }
      return { target: '#btnFuse', text: '<b>퓨즈 바꾸기</b>를 눌러요.' };
    }
    if (demandA() > LIMIT) { const i = H.plugged.findIndex(id => id && H.on[id] && DEVS[id].a >= 5); return { point: devPt(Math.max(0, i)), text: '서둘러요! 전류가 큰 기구를 꺼요.' }; }
    if (onCount() < 2) { const off = H.plugged.findIndex(id => id && !H.on[id]); return off >= 0 ? { point: devPt(off), text: '기구 2개 이상을 켜요(16 A를 넘지 않게).' } : hintPlugNext('기구를 꽂아요.'); }
    return { point: sp(BAR.x + BAR.w / 2, BAR.y + 15), action: 'look', text: '<b>한계선 아래</b>로 쓰고 있나요? 3초 동안 지켜봐요.' };
  },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const TABNUM = { 1: '①', 2: '②', 3: '③' };
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
function progressExtra() {
  return {
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
    recSerBright: S.rec.serBright, recParBright: S.rec.parBright, recSerOut: S.rec.serOut, recParOut: S.rec.parOut,
    tapMaxA: H.maxA.toFixed(1),
  };
}
function checkMissions(quiet = false) {
  if (app.locked) return;
  updateDerived();
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    const steps = {}, labels = {};
    MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
    SimBridge.progress(steps, labels, progressExtra());
    renderMissions();
    renderPanel();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function renderSteps() {
  const ms = MISSIONS.filter(m => m.tab === app.tab);
  const next = ms.find(m => !MDONE.has(m.id));
  $('#steps').innerHTML = ms.map((m, i) => `<li class="${MDONE.has(m.id) ? 'done' : ''}${next === m ? ' now' : ''}" title="${m.text}"><i>${MDONE.has(m.id) ? '✓' : i + 1}</i><span>${m.step}</span></li>`).join('');
}
let guide = null;
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  $$('.tab').forEach(b => {
    const g = GROUPS.find(x => x.tab === b.dataset.tab), d = g && groupDone(g);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  renderSteps();
  guide && guide.refresh();
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => { const b = e.target.closest('.mitem'); if (!b) return; closeMissions(); setTab(b.dataset.tab); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

/* ═════════════ SimBridge 상태 ═════════════ */
function bridgeState() {
  const m = model(), L = decoLit(), lit = m.bulbs.find(b => b.A > 0);
  return {
    tab: app.tab,
    board: S.board === 'one' ? 'one' : S.board === 'ser' ? 'series' : 'parallel', slots: S.board === 'one' ? 1 : S.slots,
    bulbsIn: nIn(), switchOn: S.sw, voltV: m.V, totalA: m.I,
    bulbV: lit ? lit.V : 0, bulbA: lit ? lit.A : 0, litCount: m.lit, brightness: lit ? Math.round(lit.b * 100) / 100 : 0,
    flowView: S.flow, meterView: S.meter,
    recOneA: S.rec.amp.one, recSerA: S.rec.amp.ser, recParA: S.rec.amp.par,
    recSerBright: S.rec.serBright, recParBright: S.rec.parBright, recSerOut: S.rec.serOut, recParOut: S.rec.parOut,
    decoMode: D.mode === 'ser' ? 'series' : 'parallel', decoBroken: D.challenge ? 0 : L.broken, decoLit: L.litCount, decoChallenge: D.challenge,
    groupMode: D.groupMode === 'ser' ? 'series' : 'parallel', swYellow: D.swY, swRed: D.swR, autoBlink: D.auto,
    plugged: pluggedIds().join(','), devicesOn: H.fuseOk ? onCount() : 0, tapA: tapA(), tapMaxA: H.maxA, deviceV: 220,
    fuseOk: H.fuseOk, fuseBlownCount: H.blownCount,
    paused: app.paused, quality: app.quality,
  };
}
function flush() {
  dirty = false;
  if (app.locked) return;
  SimBridge.setState(bridgeState());
  checkMissions();
  save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 150);

/* ═════════════ 탭·공통 조작 ═════════════ */
function setTab(t, quiet = false) {
  if (!GROUPS.some(g => g.tab === t)) return;
  if (t === app.tab) { if (!quiet) { sfx.tok(); const st = $('#steps'); st.classList.remove('flash'); void st.offsetWidth; st.classList.add('flash'); } return; }
  app.tab = t;
  $$('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  $$('.side').forEach(p => { p.hidden = p.dataset.side !== t; });
  document.body.dataset.tab = t;
  $('#stageBubble').hidden = true;
  renderSteps();
  if (!quiet) sfx.whoosh();
  mark();
}
$$('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '애니메이션 재생' : '애니메이션 일시정지';
  document.body.classList.toggle('paused', p);
  mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); toast(app.paused ? '멈췄어요 — 전류 점·깜빡이·퓨즈 시간이 멈춰요 (▶로 다시 재생)' : '다시 움직여요', 2200); }));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  setPressed($('#btnQuality'), q === 'low');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  resize(); mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (빛 번짐·점·연기를 줄여요)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; setPressed(btnMute, sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
function resetTab(t) {
  if (t === '1') { const keep = { flow: S.flow, meter: S.meter, rec: S.rec }; S = { ...freshLab(), ...keep }; V.drag = null; V.fly = null; }
  else if (t === '2') D = freshDeco();
  else { H = { ...freshHouse(), maxA: H.maxA, blownCount: H.blownCount, offSeen: H.offSeen, safeOk: H.safeOk }; HT.overT = HT.safeT = 0; }
}
$('#btnReset').addEventListener('click', guard(() => {
  resetTab(app.tab); sfx.whoosh(); sound.reset();
  toast(app.tab === '1' ? '회로를 처음으로 돌렸어요 · 기록표와 미션 기록은 그대로예요' : '이 탭의 조작을 처음으로 돌렸어요 · 미션 기록은 그대로예요', 2600);
  mark();
}));
window.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMissions(); closeRestart(); } });

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { closeMissions(); closeRestart(); ptr = null; V.drag = null; if (cdrag && cdrag.ghost) cdrag.ghost.remove(); cdrag = null; D.auto = false; }
  renderPanel(); redraw = true;
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-2-7-2-03-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return {
    tab: app.tab, quality: app.quality, missions: [...MDONE],
    s: {
      board: S.board, slots: S.slots, bulbs: [...S.bulbs], sw: S.sw, flow: S.flow, meter: S.meter,
      armSer: S.armSer, armPar: S.armPar, seenSer3: S.seenSer3, seenPar3: S.seenPar3, rec: S.rec, glovesShown,
      deco: { ...D, broken: [...D.broken] },
      house: { plugged: [...H.plugged], on: { ...H.on }, fuseOk: H.fuseOk, maxA: H.maxA, prevOn2: H.prevOn2, offSeen: H.offSeen, blownCount: H.blownCount, safeOk: H.safeOk },
      introClosed,
    },
  };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    const s = d.s;
    if (!d.keepMissions && s) {
      const nb = s.board === 'one' ? 1 : s.slots;
      if (['one', 'ser', 'par'].includes(s.board) && [2, 3].includes(s.slots) && Array.isArray(s.bulbs) && s.bulbs.length === nb) {
        Object.assign(S, { board: s.board, slots: s.slots, bulbs: s.bulbs.map(Boolean), sw: !!s.sw });
      }
      Object.assign(S, { flow: !!s.flow, meter: !!s.meter, armSer: !!s.armSer, armPar: !!s.armPar, seenSer3: !!s.seenSer3, seenPar3: !!s.seenPar3 });
      if (s.rec && s.rec.amp) S.rec = { ...freshLab().rec, ...s.rec, amp: { ...freshLab().rec.amp, ...s.rec.amp } };
      glovesShown = !!s.glovesShown; introClosed = !!s.introClosed;
      if (s.deco) { D = { ...freshDeco(), ...s.deco }; if (!Array.isArray(D.broken) || D.broken.length !== 6) D.broken = freshDeco().broken; }
      if (s.house) {
        const h = s.house; H = { ...freshHouse(), ...h, plugged: (h.plugged || []).slice(0, 4).map(x => (DEVS[x] ? x : null)), on: { ...(h.on || {}) } };
        while (H.plugged.length < 4) H.plugged.push(null);
      }
      V.swAng = S.sw ? 0 : 0.75;
    }
    if (d.keepMissions) { introClosed = true; }
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, tab: app.tab, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });

/* ═════════════ 시작 ═════════════ */
buildDevCards();
const restored = restoreSaved();
document.body.dataset.tab = '1';
if (restored && restored.tab && restored.tab !== '1') setTab(String(restored.tab), true);
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: t => document.querySelector(`.tab[data-tab="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
resize(); renderPanel();
checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 확인용 (모형 상태만)
window.__sim = { app, get S() { return S; }, get D() { return D; }, get H() { return H; }, model, decoLit, tapA, missions: MDONE, bridgeState, guide, toScreen };
