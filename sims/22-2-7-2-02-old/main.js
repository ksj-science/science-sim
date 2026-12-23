// 22-2-7-2-02-old 전하의 이동 — ① 회로 만들기 ② 전선 속 보기 ③ 물 흐름 모형
import { sound } from '../../lib/sound.js';
import { clamp, paintRange, toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { geo1, geo2, geo3t, geo3r, flipBtnPos, zone2, snapWire2, onWire2, stepTanks, r1, SLOT_NAMES } from './model.js';
import { drawTab1, drawTab2, drawTanks, drawRig, counterBubbles, drawTrayIcon } from './draw.js';

const UNIT = '22-2-7-2-02-old';
SimBridge.init(UNIT);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const PART_NAME = { wire: '전선', battery: '전지', bulb: '전구', switch: '스위치' };
const ELE_SPEED_LAPS = 4;        // ② 회로 한 바퀴 4초, 전자 40개 → 한 단면을 1초에 10개 (모형값)
const WATER_PARTS = [['flow', '물의 흐름'], ['wheel', '물레방아'], ['pump', '펌프'], ['height', '물의 높이차'], ['valve', '밸브']];
const TOKENS = ['전압', '스위치', '전류', '전지', '전구'];
const KEY = [2, 4, 3, 0, 1];

/* ═════════════ 상태 ═════════════ */
const app = { tab: '1', paused: false, quality: 'high', locked: false, wasPaused: false };
const freshS = () => ({
  introClosed: false,
  c1: { slots: ['', '', '', '', '', ''], batFlip: false, swClosed: false, showCur: false, showEle: false, firstLitFlip: null,
    rec: { cond: '', dir: '' }, triedLight: false, triedArrows: false, openSeen: false, flipSeen: false },
  c2: { swClosed: false, zoom: false, zoomPos: 0.1, counters: { A: null, B: null }, rec: '', followIdx: -1,
    zoomOSeen: false, zoomCSeen: false, countSeen: false, rec2Ready: false },
  // clamp: true = 집게 열림
  c3: { scene: 'tanks', hL: 6, hR: 6, clamp: false, pumpTank: false, pumpRig: true, valve: 'open',
    labels: { flow: '', wheel: '', pump: '', height: '', valve: '' }, matchRes: null, matchOk: false, matchTries: 0,
    link: false, linkSeen: { valve: false, pump: false }, tankArmed: false, tankSeen: false, pumpSeen: false },
});
let S = freshS();
/* 화면 움직임(저장 안 함) */
const V = {
  phase1: 0, glow: 0, swOpenAmt1: 1, swOpenAmt2: 1, glow2: 0,
  tOpen: 0, tArrows: 0, tZoomO: 0, tZoomC: 0, tRec2: 0, tPump: 0,
  phase2: 0, e2: [], jit: [], zoomE: [], ctr: { A: null, B: null },
  pourT: 0, pumpAng: 0, rigU: 0.8, rigFlow: 1, wheelAng: 0, rigPhase: 0,
  drag: null, hoverSlot: -1, ghost: null, hoverFlip: false, sel: null, selCtr: null, keyObj: 'zoom',
  ghostCounter: null, dragCounter: null, lastLit: false, lastBulb2: false, lastTick: 0, msgKey: '',
};
for (let i = 0; i < 40; i++) V.jit.push({ a: Math.random() * 6.28, b: Math.random() * 6.28, f: 2 + Math.random() * 3, g: 2 + Math.random() * 3 });
for (let i = 0; i < 18; i++) {
  const a = Math.random() * 6.28;
  V.zoomE.push({ u: (i + Math.random() * 0.6) / 18, w: Math.random() * 1.8 - 0.9, vu: Math.cos(a) * 0.3, vw: Math.sin(a) * 0.9 });
}

function status1() {
  const sl = S.c1.slots, empty = sl.filter(v => !v).length;
  const hasBat = sl.includes('battery'), hasBulb = sl.includes('bulb'), hasSw = sl.includes('switch');
  const swOk = !hasSw || S.c1.swClosed;
  const loopClosed = empty === 0 && swOk;
  const closed = loopClosed && hasBat;
  return { empty, hasBat, hasBulb, hasSw, loopClosed, closed, lit: closed && hasBulb, short: closed && !hasBulb };
}
const zoneOf = s => zone2(geo2(CW, CH), s * geo2(CW, CH).L);
function counterSide(id) { const C = S.c2.counters[id]; return C ? zoneOf(C.s).side : ''; }

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  place() { tone({ freq: 1600, freq2: 1000, type: 'triangle', dur: 0.05, vol: 0.16 }); noise({ dur: 0.04, from: 3200, to: 1800, vol: 0.07 }); },
  remove() { tone({ freq: 260, freq2: 150, type: 'sine', dur: 0.12, vol: 0.18 }); },
  swClose() { sound.switchClick(); tone({ freq: 1500, type: 'square', dur: 0.03, vol: 0.05, delay: 0.02 }); },
  swOpen() { sound.switchClick(); tone({ freq: 700, type: 'square', dur: 0.03, vol: 0.05, delay: 0.02 }); },
  bulbOn() { tone({ freq: 880, type: 'sine', dur: 0.5, vol: 0.12 }); tone({ freq: 1320, type: 'sine', dur: 0.35, vol: 0.05, delay: 0.03 }); },
  bulbOff() { tone({ freq: 600, freq2: 220, type: 'sine', dur: 0.22, vol: 0.1 }); },
  flip() { noise({ dur: 0.25, from: 500, to: 2600, vol: 0.12 }); },
  toggleOn() { [1200, 1700].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.06, vol: 0.1, delay: i * 0.05 })); },
  toggleOff() { sound.softLow(); },
  pour() { noise({ dur: 0.35, from: 1400, to: 700, vol: 0.09 }); },
  squeak() { tone({ freq: 900, freq2: 1400, type: 'sawtooth', dur: 0.12, vol: 0.04 }); tone({ freq: 1300, freq2: 1000, type: 'sine', dur: 0.1, vol: 0.06, delay: 0.06 }); },
  tok() { tone({ freq: 1100, freq2: 900, type: 'triangle', dur: 0.05, vol: 0.14 }); },
  right() { [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.13, delay: i * 0.11 })); },
  wrong() { tone({ freq: 220, freq2: 170, type: 'sawtooth', dur: 0.28, vol: 0.06 }); tone({ freq: 220, freq2: 180, type: 'sine', dur: 0.3, vol: 0.12 }); },
  warn() { tone({ freq: 1760, type: 'square', dur: 0.09, vol: 0.05 }); tone({ freq: 1760, type: 'square', dur: 0.09, vol: 0.05, delay: 0.14 }); },
  mission() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.32, vol: 0.12, delay: i * 0.08 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.42, vol: 0.13, delay: i * 0.09 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.45 }); },
  tab() { sound.whoosh(); tone({ freq: 740, freq2: 980, type: 'sine', dur: 0.08, vol: 0.06 }); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
};
/* 계속 나는 소리(전구 웅·물소리·펌프 모터) */
function makeLoop(kind) {
  if (!sound.ready) return null;
  const ctx = sound.ctx, t = ctx.currentTime, g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.connect(sound.master);
  let src;
  if (kind === 'water') {
    const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8;
    src.connect(bp).connect(g);
  } else {
    src = ctx.createOscillator(); src.type = kind === 'pump' ? 'sawtooth' : 'sine'; src.frequency.value = kind === 'pump' ? 70 : 120;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = kind === 'pump' ? 380 : 400;
    src.connect(lp).connect(g);
  }
  src.start();
  const top = kind === 'water' ? 0.07 : kind === 'pump' ? 0.03 : 0.012;
  return {
    set(v) { g.gain.setTargetAtTime(Math.max(0.0001, top * clamp(v, 0, 1)), ctx.currentTime, 0.12); },
    stop() { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08); try { src.stop(ctx.currentTime + 0.5); } catch { /* 이미 멈춤 */ } },
  };
}
const loops = { hum: null, water: null, pump: null };
function loopLevel(name, v) {
  const on = v > 0.001 && !app.paused && !app.locked && !sound.muted && document.visibilityState !== 'hidden';
  if (on && !loops[name]) loops[name] = makeLoop(name);
  if (loops[name]) { if (on) loops[name].set(v); else { loops[name].stop(); loops[name] = null; } }
}

/* ═════════════ 캔버스 ═════════════ */
const cv = $('#stage'), g = cv.getContext('2d');
let CW = 0, CH = 0, dpr = 1;
function resize() {
  const r = $('#stageWrap').getBoundingClientRect();
  dpr = app.quality === 'high' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  CW = Math.max(10, r.width); CH = Math.max(10, r.height);
  cv.width = Math.round(CW * dpr); cv.height = Math.round(CH * dpr);
}
new ResizeObserver(() => { resize(); draw(performance.now()); }).observe($('#stageWrap'));
const ptr = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom }; };
const toView = p => { const r = cv.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; };

function viewState(now) {
  const st = status1();
  return {
    now, quality: app.quality, paused: app.paused, c1: S.c1, c2: S.c2, c3: S.c3, status1: st, lit: st.lit,
    phase1: V.phase1, glow: V.glow, swOpenAmt1: V.swOpenAmt1, swOpenAmt2: V.swOpenAmt2, glow2: V.glow2,
    hoverSlot: V.hoverSlot, hoverFlip: V.hoverFlip, ghost: V.ghost, dragFrom: V.drag && V.drag.from != null && V.drag.moved ? V.drag.from : -1,
    e2: V.e2, zoomE: V.zoomE, counterText: counterText(), counterBubble: counterBubbles(geo2(CW, CH), S.c2.counters),
    ghostCounter: V.ghostCounter, dragCounter: V.dragCounter,
    pourT: V.pourT, pumpAng: V.pumpAng, rigU: V.rigU, rigFlow: V.rigFlow, wheelAng: V.wheelAng, rigPhase: V.rigPhase,
  };
}
function draw(now) {
  if (CW < 20) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vs = viewState(now);
  if (app.tab === '1') drawTab1(g, CW, CH, vs);
  else if (app.tab === '2') { layoutE2(); drawTab2(g, CW, CH, vs); }
  else if (S.c3.scene === 'tanks') drawTanks(g, CW, CH, vs);
  else drawRig(g, CW, CH, vs);
}

/* ═════════════ ① 회로판: 부품 놓기·빼기·스위치·뒤집기 ═════════════ */
const G1 = () => geo1(CW, CH);
function slotAt(p, snap = false) {
  const G = G1();
  let best = -1, bd = 1e9;
  G.slots.forEach((sl, i) => {
    const dx = p.x - sl.x, dy = p.y - sl.y;
    const along = Math.abs(dx * sl.tx + dy * sl.ty), across = Math.abs(dx * sl.nx + dy * sl.ny);
    const inside = along < G.SL / 2 + (snap ? 26 : 4) && across < 34 * G.k + (snap ? 34 : 6);
    const d = Math.hypot(dx, dy);
    if (inside && d < bd) { bd = d; best = i; }
  });
  return best;
}
function placePart(kind, i, from = -1) {
  const sl = S.c1.slots, old = sl[i];
  if (from === i) return;
  if (from >= 0) sl[from] = '';
  else if (kind !== 'wire') { const j = sl.indexOf(kind); if (j >= 0) sl[j] = ''; }
  sl[i] = kind;
  if (kind === 'switch' && from < 0) S.c1.swClosed = false;
  sfx.place();
  if (old && old !== kind) toast(`${PART_NAME[old]}은(는) 부품 상자로 돌아갔어요`);
  V.sel = null;
  changed();
}
function removePart(i) {
  const k = S.c1.slots[i]; if (!k) return;
  S.c1.slots[i] = ''; sfx.remove(); toast(`${PART_NAME[k]}을(를) 부품 상자로 돌려놓았어요`); changed();
}
function toggleSwitch1() {
  if (!S.c1.slots.includes('switch')) return;
  S.c1.swClosed = !S.c1.swClosed;
  S.c1.swClosed ? sfx.swClose() : sfx.swOpen();
  changed();
}
function flipBattery() {
  if (!S.c1.slots.includes('battery')) { toast('먼저 전지를 회로판에 놓아요'); sound.softLow(); return; }
  S.c1.batFlip = !S.c1.batFlip; sfx.flip();
  toast(S.c1.batFlip ? '전지를 뒤집었어요 — (+)극과 (−)극 자리가 바뀌었어요' : '전지를 처음 방향으로 돌렸어요');
  changed();
}
function hitFlip(p) {
  const i = S.c1.slots.indexOf('battery'); if (i < 0) return false;
  const G = G1(), fb = flipBtnPos(G, G.slots[i]);
  return Math.hypot(p.x - fb.x, p.y - fb.y) < fb.r + 8;
}

/* 부품 상자(DOM) 끌기 */
function partAvail(kind) { return kind === 'wire' || !S.c1.slots.includes(kind); }
let trayDrag = null, swallowClick = false;
$$('#tray1 .part').forEach(b => {
  drawTrayIcon(b.querySelector('canvas'), b.dataset.kind);
  b.addEventListener('pointerdown', e => {
    if (app.locked) return;
    const kind = b.dataset.kind;
    if (!partAvail(kind)) { toast(`${PART_NAME[kind]}은(는) 이미 회로판에 있어요. 옮기려면 회로판의 ${PART_NAME[kind]}을(를) 끌어요`); sound.softLow(); return; }
    trayDrag = { kind, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
    b.setPointerCapture(e.pointerId);
  });
  b.addEventListener('pointermove', e => {
    if (!trayDrag) return;
    if (!trayDrag.moved && Math.hypot(e.clientX - trayDrag.x0, e.clientY - trayDrag.y0) > 6) {
      trayDrag.moved = true;
      const gh = document.createElement('div'); gh.className = 'drag-ghost';
      const c = document.createElement('canvas'); gh.appendChild(c); drawTrayIcon(c, trayDrag.kind);
      c.style.width = '96px'; c.style.height = '51px';
      document.body.appendChild(gh); trayDrag.ghost = gh; sound.soft();
    }
    if (trayDrag.ghost) {
      Object.assign(trayDrag.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
      const p = ptr(e); V.hoverSlot = p.inside ? slotAt(p, true) : -1;
    }
  });
  const up = () => {
    if (!trayDrag) return;
    const d = trayDrag; trayDrag = null;
    if (d.ghost) {
      d.ghost.remove(); swallowClick = true; setTimeout(() => { swallowClick = false; }, 50);
      const i = V.hoverSlot; V.hoverSlot = -1;
      if (i >= 0) placePart(d.kind, i); else { sound.softLow(); toast('회로판의 빈칸(＋) 위에 놓아요'); }
    }
  };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.addEventListener('click', guard(() => {
    if (swallowClick) return;
    const kind = b.dataset.kind;
    if (!partAvail(kind)) return;
    if (V.sel === kind) {      // 한 번 더 누르면 첫 빈칸에
      const i = S.c1.slots.indexOf('');
      if (i >= 0) placePart(kind, i); else { toast('빈칸이 없어요. 바꿀 칸의 부품을 끌어 빼요'); sound.softLow(); }
    } else { V.sel = kind; sound.soft(); toast(`${PART_NAME[kind]}을(를) 골랐어요. 놓을 칸을 눌러요`); }
    renderPanel();
  }));
});

/* ═════════════ ② 전선 속: 전자·돋보기·계수기 ═════════════ */
const G2 = () => geo2(CW, CH);
function layoutE2() {
  const G = G2(), d = G.L / G.N, t = performance.now() / 1000, closed = S.c2.swClosed, amp = closed ? 0.1 : 0.38;
  for (let i = 0; i < G.N; i++) {
    const j = V.jit[i], jitter = app.paused ? 0 : Math.sin(t * j.f + j.a) * amp * d;
    const s = i * d - V.phase2 + jitter, p = G.loop.at(s);
    const perp = app.paused ? 0 : Math.sin(t * j.g + j.b) * (closed ? 1 : 2.4);
    V.e2[i] = { s, x: p.x + p.ty * perp, y: p.y - p.tx * perp };
  }
}
function counterText() {
  const out = {};
  ['A', 'B'].forEach(id => {
    const R = V.ctr[id];
    if (!S.c2.counters[id]) out[id] = '';
    else if (!R || R.val == null) out[id] = '세는 중…';
    else out[id] = `1초 동안 지난 전자 수: ${R.val}개${R.open ? ' (거의 0)' : ''}`;
  });
  return out;
}
function resetCounterRun(id) { V.ctr[id] = S.c2.counters[id] ? { acc: 0, phi0: V.phase2, dphi: 0, allClosed: S.c2.swClosed, allOpen: !S.c2.swClosed, pos0: null, val: null, open: false, closedUpdates: 0 } : null; }
function crossCount(sc, pos0, pos1, L) {
  let n = 0;
  for (let i = 0; i < pos0.length; i++) n += Math.floor((pos0[i] - sc) / L) - Math.floor((pos1[i] - sc) / L);
  return n;
}
function stepCounters(dt, dphi) {
  const G = G2(), d = G.L / G.N;
  ['A', 'B'].forEach(id => {
    const C = S.c2.counters[id], R = V.ctr[id];
    if (!C || !R) return;
    const sc = C.s * G.L;
    if (!R.pos0) R.pos0 = V.e2.map(e => e.s - (-V.phase2 + 0));   // 흔들림만(진행 좌표 뺌)
    const left = 1 - R.acc, use = Math.min(dt, left);
    R.dphi += dphi * (dt > 0 ? use / dt : 0);
    R.allClosed = R.allClosed && S.c2.swClosed; R.allOpen = R.allOpen && !S.c2.swClosed;
    R.acc += dt;
    // 전자가 단면을 지날 때 작은 '틱' (초당 최대 6번, 품질 낮음이면 끔)
    if (S.c2.swClosed && app.quality === 'high' && dphi > 0) {
      const before = Math.floor((V.phase2 - dphi + sc) / d), after = Math.floor((V.phase2 + sc) / d);
      if (after !== before && performance.now() - V.lastTick > 165) { V.lastTick = performance.now(); sound.tock(); }
    }
    if (R.acc >= 1) {
      let n;
      if (R.allOpen) {
        const pos1 = V.e2.map(e => e.s + V.phase2);
        n = crossCount(sc, R.pos0, pos1, G.L);
      } else {
        const base0 = [], base1 = [];
        for (let i = 0; i < G.N; i++) { base0.push(i * d - R.phi0); base1.push(i * d - R.phi0 - R.dphi); }
        n = crossCount(sc, base0, base1, G.L);
      }
      R.val = n; R.open = R.allOpen;
      if (R.allClosed) R.closedUpdates++;
      R.acc = 0; R.phi0 = V.phase2; R.dphi = 0; R.allClosed = S.c2.swClosed; R.allOpen = !S.c2.swClosed;
      R.pos0 = V.e2.map(e => e.s + V.phase2);
      changed();
    }
  });
}
function stepZoomE(dt) {
  const closed = S.c2.swClosed;
  V.zoomE.forEach(e => {
    if (closed) {
      e.vu += (-0.2 - e.vu) * Math.min(1, dt * 3) + (Math.random() - 0.5) * 0.4 * dt;
      e.vw += (-e.vw * 2 + (Math.random() - 0.5) * 6) * dt;
    } else {
      e.vu += (Math.random() - 0.5) * 3.2 * dt; e.vw += (Math.random() - 0.5) * 9 * dt;
      const sp = Math.hypot(e.vu, e.vw / 3);
      if (sp > 0.42) { e.vu *= 0.42 / sp; e.vw *= 0.42 / sp; }
      if (sp < 0.18) { e.vu *= 1.05; e.vw *= 1.05; }
    }
    e.u += e.vu * dt; e.w += e.vw * dt * 0.6;
    if (e.u < 0) e.u += 1; if (e.u > 1) e.u -= 1;
    if (e.w > 0.95) { e.w = 0.95; e.vw = -Math.abs(e.vw); } if (e.w < -0.95) { e.w = -0.95; e.vw = Math.abs(e.vw); }
  });
}
function toggleSwitch2() {
  S.c2.swClosed = !S.c2.swClosed;
  S.c2.swClosed ? sfx.swClose() : sfx.swOpen();
  changed();
}
function placeCounter(id, s) {
  const G = G2();
  S.c2.counters[id] = { s: snapWire2(G, s) / G.L };
  resetCounterRun(id); sfx.place(); V.keyObj = id; V.selCtr = null; changed();
}
function counterPoint(id) {
  const C = S.c2.counters[id]; if (!C) return null;
  const G = G2(); return G.loop.at(C.s * G.L);
}
/* 계수기 상자(DOM) */
let ctrDrag = null;
$$('#tray2 .ctr').forEach(b => {
  const id = b.dataset.id;
  b.addEventListener('pointerdown', e => {
    if (app.locked) return;
    ctrDrag = { id, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
    b.setPointerCapture(e.pointerId);
  });
  b.addEventListener('pointermove', e => {
    if (!ctrDrag) return;
    if (!ctrDrag.moved && Math.hypot(e.clientX - ctrDrag.x0, e.clientY - ctrDrag.y0) > 6) {
      ctrDrag.moved = true; V.dragCounter = id;
      const gh = document.createElement('div'); gh.className = 'drag-ghost ctr'; gh.innerHTML = `<b>${id}</b>`;
      document.body.appendChild(gh); ctrDrag.ghost = gh; sound.soft();
    }
    if (ctrDrag.ghost) {
      const p = ptr(e), G = G2();
      const n = p.inside ? G.loop.nearest(p.x, p.y) : null, ok = n && n.d < 50;
      ctrDrag.ghost.style.left = e.clientX + 'px'; ctrDrag.ghost.style.top = e.clientY + 'px';
      ctrDrag.ghost.style.opacity = ok ? '0.25' : '0.9';
      V.ghostCounter = ok ? (() => { const q = G.loop.at(snapWire2(G, n.s)); return { id, x: q.x, y: q.y, ok: true }; })() : null;
    }
  });
  const up = e => {
    if (!ctrDrag) return;
    const d = ctrDrag; ctrDrag = null; V.ghostCounter = null; V.dragCounter = null;
    if (d.ghost) {
      d.ghost.remove(); swallowClick = true; setTimeout(() => { swallowClick = false; }, 50);
      const p = ptr(e), G = G2(), n = p.inside ? G.loop.nearest(p.x, p.y) : null;
      if (n && n.d < 50) placeCounter(id, n.s); else { sound.softLow(); toast('단면 계수기는 전선 위에 놓아요'); }
    }
  };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.addEventListener('click', guard(() => {
    if (swallowClick) return;
    if (S.c2.counters[id]) { V.keyObj = id; toast(`계수기 ${id}를 골랐어요. 무대를 누르고 ←·→ 키로 옮기거나, 끌어서 옮겨요`); sound.soft(); cv.focus(); return; }
    if (V.selCtr === id) { const G = G2(); placeCounter(id, id === 'A' ? G.loop.w * 0.25 : G.loop.w + G.loop.h * 0.3); }
    else { V.selCtr = id; sound.soft(); toast(`계수기 ${id}를 골랐어요. 전선 위 놓을 곳을 눌러요`); }
    renderPanel();
  }));
});

/* ═════════════ 무대 누르기·끌기 (Pointer Events) ═════════════ */
cv.addEventListener('pointerdown', e => {
  if (app.locked) return;
  const p = ptr(e);
  if (app.tab === '1') {
    if (hitFlip(p)) { flipBattery(); return; }
    const i = slotAt(p);
    if (i >= 0 && S.c1.slots[i]) {
      V.drag = { tab: '1', from: i, kind: S.c1.slots[i], x0: p.x, y0: p.y, moved: false };
      cv.setPointerCapture(e.pointerId); return;
    }
    if (i >= 0 && V.sel) { placePart(V.sel, i); return; }
    if (i >= 0) { toast('부품 상자에서 부품을 끌어 이 빈칸에 놓아요'); sound.softLow(); }
    return;
  }
  if (app.tab === '2') {
    const G = G2();
    if (S.c2.zoom) {
      const z = G.loop.at(S.c2.zoomPos * G.L);
      if (Math.hypot(p.x - z.x, p.y - z.y) < 30) { V.drag = { tab: '2', what: 'zoom' }; V.keyObj = 'zoom'; cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); sound.soft(); return; }
    }
    for (const id of ['A', 'B']) {
      const q = counterPoint(id);
      if (q && Math.hypot(p.x - q.x, p.y - q.y) < 30) { V.drag = { tab: '2', what: 'ctr', id }; V.keyObj = id; V.dragCounter = id; cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); sound.soft(); return; }
    }
    if (V.selCtr) {
      const n = G.loop.nearest(p.x, p.y);
      if (n.d < 40) { placeCounter(V.selCtr, n.s); return; }
    }
    const sw = G.loop.at(G.sw.s);
    if (Math.abs(p.x - sw.x) < G.sw.half + 8 && p.y > sw.y - 46 && p.y < sw.y + 22) { toggleSwitch2(); return; }
    let best = -1, bd = 16;
    V.e2.forEach((q, i) => { const dd = Math.hypot(p.x - q.x, p.y - q.y); if (dd < bd) { bd = dd; best = i; } });
    if (best >= 0) {
      S.c2.followIdx = S.c2.followIdx === best ? -1 : best;
      sound.soft(); if (S.c2.followIdx >= 0) toast('노랗게 표시한 전자를 따라가 봐요. 다른 전자들과 함께 움직이나요?');
      changed(); return;
    }
    return;
  }
  if (app.tab === '3') {
    if (S.c3.scene === 'tanks') {
      const G = geo3t(CW, CH), cx = (G.xL + G.xR) / 2, py = (G.pipeY + G.overY) / 2;
      if (Math.abs(p.x - cx) < 34 && Math.abs(p.y - G.pipeY) < 44) { setClamp(!S.c3.clamp); return; }
      if (Math.abs(p.x - G.pumpX) < 40 && Math.abs(p.y - py) < 40) { setPumpTank(!S.c3.pumpTank); return; }
    } else {
      const G = geo3r(CW, CH);
      if (Math.hypot(p.x - G.pump.x, p.y - G.pump.y) < 32) { setPumpRig(!S.c3.pumpRig); return; }
      if (Math.hypot(p.x - G.valve.x, p.y - G.valve.y) < 32) { setValve(S.c3.valve === 'open' ? 'closed' : 'open'); return; }
    }
  }
});
cv.addEventListener('pointermove', e => {
  const p = ptr(e), D = V.drag;
  if (D && D.tab === '1') {
    if (!D.moved && Math.hypot(p.x - D.x0, p.y - D.y0) > 7) { D.moved = true; cv.classList.add('grabbing'); sound.soft(); }
    if (D.moved) { V.ghost = { kind: D.kind, x: p.x, y: p.y }; V.hoverSlot = slotAt(p, true); }
    return;
  }
  if (D && D.tab === '2') {
    const G = G2(), n = G.loop.nearest(p.x, p.y);
    if (D.what === 'zoom') { S.c2.zoomPos = snapWire2(G, n.s) / G.L; changed(); }
    else { const ok = n.d < 60; const q = G.loop.at(snapWire2(G, n.s)); V.ghostCounter = ok ? { id: D.id, x: q.x, y: q.y, ok: true } : { id: D.id, x: p.x, y: p.y, ok: false }; }
    return;
  }
  let over = false;
  if (app.tab === '1') { over = slotAt(p) >= 0 && !!S.c1.slots[slotAt(p)]; const hf = hitFlip(p); if (hf !== V.hoverFlip) V.hoverFlip = hf; over = over || hf; }
  if (app.tab === '2') {
    const G = G2();
    over = (S.c2.zoom && (() => { const z = G.loop.at(S.c2.zoomPos * G.L); return Math.hypot(p.x - z.x, p.y - z.y) < 30; })()) || ['A', 'B'].some(id => { const q = counterPoint(id); return q && Math.hypot(p.x - q.x, p.y - q.y) < 30; });
  }
  cv.classList.toggle('grab', over && !app.locked);
});
function endDrag(e) {
  const D = V.drag; if (!D) return;
  V.drag = null; cv.classList.remove('grabbing');
  if (D.tab === '1') {
    const i = V.hoverSlot; V.hoverSlot = -1; V.ghost = null;
    if (!D.moved) {
      if (D.kind === 'switch') toggleSwitch1();
      else if (D.kind === 'battery') { toast('전지를 뒤집으려면 옆의 ⟲ 단추를 눌러요'); sound.softLow(); }
      return;
    }
    if (i >= 0) { if (i !== D.from) placePart(D.kind, i, D.from); else sound.softLow(); }
    else removePart(D.from);
    return;
  }
  if (D.tab === '2' && D.what === 'ctr') {
    const p = ptr(e), G = G2(), n = G.loop.nearest(p.x, p.y);
    V.ghostCounter = null; V.dragCounter = null;
    if (p.inside && n.d < 60) placeCounter(D.id, n.s);
    else { S.c2.counters[D.id] = null; resetCounterRun(D.id); sfx.remove(); toast(`계수기 ${D.id}를 상자로 돌려놓았어요`); changed(); }
  }
  if (D.tab === '2' && D.what === 'zoom') { sound.soft(); changed(); }
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('keydown', e => {
  if (app.locked) return;
  if (app.tab === '1' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleSwitch1(); return; }
  if (app.tab === '2') {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSwitch2(); return; }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const G = G2(), dir = e.key === 'ArrowRight' ? 1 : -1;
    const obj = V.keyObj === 'zoom' ? (S.c2.zoom ? 'zoom' : null) : (S.c2.counters[V.keyObj] ? V.keyObj : null);
    if (!obj) { toast('돋보기를 켜거나 계수기를 놓은 뒤 ←·→ 키로 옮겨요'); return; }
    const cur = (obj === 'zoom' ? S.c2.zoomPos : S.c2.counters[obj].s) * G.L;
    let s = G.loop.wrap(cur + dir * G.L * 0.02);
    for (let n = 0; n < 200 && !onWire2(G, s, 14); n++) s = G.loop.wrap(s + dir * 3);
    if (obj === 'zoom') S.c2.zoomPos = s / G.L; else { S.c2.counters[obj].s = s / G.L; resetCounterRun(obj); }
    sound.tick(0.5); changed();
  }
  if (app.tab === '3' && S.c3.scene === 'tanks' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setClamp(!S.c3.clamp); }
});

/* ═════════════ 패널 단추 ═════════════ */
$('#btnCur').addEventListener('click', guard(() => { S.c1.showCur = !S.c1.showCur; S.c1.showCur ? sfx.toggleOn() : sfx.toggleOff(); if (S.c1.showCur && !status1().lit) toast('전구에 불이 켜지면 전류 방향이 보여요'); changed(); }));
$('#btnEle').addEventListener('click', guard(() => { S.c1.showEle = !S.c1.showEle; S.c1.showEle ? sfx.toggleOn() : sfx.toggleOff(); if (S.c1.showEle && !status1().lit) toast('전구에 불이 켜지면 전자의 이동이 보여요'); changed(); }));
$('#btnFlip').addEventListener('click', guard(flipBattery));
$('#btnClear').addEventListener('click', guard(() => {
  const any = S.c1.slots.some(v => v);
  S.c1.slots = ['', '', '', '', '', '']; S.c1.swClosed = false; V.sel = null;
  any ? sfx.remove() : sound.softLow();
  toast(any ? '회로판을 비웠어요. 부품은 모두 상자로 돌아갔어요' : '회로판이 이미 비어 있어요');
  changed();
}));
$('#btnSw2').addEventListener('click', guard(toggleSwitch2));
$('#btnZoom').addEventListener('click', guard(() => { S.c2.zoom = !S.c2.zoom; V.keyObj = 'zoom'; S.c2.zoom ? sound.zing() : sfx.toggleOff(); changed(); }));
$$('.obsrow').forEach(row => row.querySelectorAll('.chip').forEach(c => c.addEventListener('click', guard(() => {
  const k = row.dataset.key, v = c.dataset.v;
  if (k === 'rec2') S.c2.rec = S.c2.rec === v ? '' : v;
  else S.c1.rec[k] = S.c1.rec[k] === v ? '' : v;
  sound.record(); changed();
}))));

/* ③ 물 */
const elPour = $('#pour');
elPour.addEventListener('input', guard(() => {
  if (S.c3.clamp) { elPour.value = String(clamp(Math.round(S.c3.hL / 2) * 2, 6, 24)); paintRange(elPour); toast('집게를 잠그고 물을 부어요'); sound.softLow(); flashNote(); return; }
  const v = +elPour.value;
  if (Math.abs(v - S.c3.hL) < 0.01) return;
  S.c3.hL = v; V.pourT = 0.8; sfx.pour(); changed();
}));
function flashNote() { const n = $('#pourNote'); n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash'); }
function setClamp(open) {
  S.c3.clamp = open; sfx.squeak();
  if (open) S.c3.tankArmed = !S.c3.pumpTank && S.c3.hL - S.c3.hR >= 6 - 1e-6;
  else S.c3.tankArmed = false;
  changed();
}
function setPumpTank(on) {
  S.c3.pumpTank = on; if (on) S.c3.tankArmed = false;
  on ? sound.on() : sound.off();
  if (on && !S.c3.clamp) toast('집게가 잠겨 있어 물이 돌지 못해요');
  changed();
}
function setPumpRig(on) { S.c3.pumpRig = on; on ? sound.on() : sound.off(); changed(); }
function setValve(v) { S.c3.valve = v; sfx.squeak(); changed(); }
$('#btnClamp').addEventListener('click', guard(() => setClamp(!S.c3.clamp)));
$('#btnPumpT').addEventListener('click', guard(() => setPumpTank(!S.c3.pumpTank)));
$('#btnWaterReset').addEventListener('click', guard(() => { S.c3.hL = 6; S.c3.hR = 6; S.c3.tankArmed = false; sound.reset(); toast('두 물통의 물 높이를 6 cm로 맞췄어요'); changed(); }));
$('#btnPumpR').addEventListener('click', guard(() => setPumpRig(!S.c3.pumpRig)));
$('#btnValve').addEventListener('click', guard(() => setValve(S.c3.valve === 'open' ? 'closed' : 'open')));
$('#btnLink').addEventListener('click', guard(() => {
  if (!S.c3.matchOk) { toast('대응표를 모두 맞히면 연동 보기가 열려요'); sound.softLow(); return; }
  S.c3.link = !S.c3.link; S.c3.link ? sfx.toggleOn() : sfx.toggleOff();
  if (S.c3.link) toast('이제 물 흐름 장치를 조작하면 전기 회로도 함께 바뀌어요');
  changed();
}));
function setScene(sc) {
  if (S.c3.scene === sc) return;
  S.c3.scene = sc; sfx.tab(); renderPanel(); changed();
}
$('#scTanks').addEventListener('click', guard(() => setScene('tanks')));
$('#scRig').addEventListener('click', guard(() => setScene('rig')));

/* 대응 맞히기: 이름표 끌어 놓기 또는 이름표 → 칸 차례로 누르기 */
let selTok = null, tokDrag = null, matchMsg = { text: '', ok: false };
$('#matchRows').innerHTML = WATER_PARTS.map(([k, n]) => `<div class="mrow" data-k="${k}"><span class="wn">${n}</span><span class="eq">↔</span><button class="slot" data-k="${k}" aria-label="${n}에 해당하는 전기 회로 이름표 칸"></button></div>`).join('');
const usedTokens = () => Object.values(S.c3.labels).filter(Boolean);
function renderTokens() {
  const used = usedTokens(), box = $('#tokens');
  const left = TOKENS.filter(t => !used.includes(t));
  const key = left.join('|') + '|' + selTok;
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = left.length ? left.map(t => `<button class="token${selTok === t ? ' sel' : ''}" data-t="${t}">${t}</button>`).join('') : '<span class="none">이름표를 모두 놓았어요</span>';
    box.querySelectorAll('.token').forEach(bindToken);
  }
}
function slotEl(x, y) { return $$('#matchRows .slot').find(s => { const r = s.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null; }
function putLabel(k, t, fromK = null) {
  const L = S.c3.labels, old = L[k];
  if (fromK) L[fromK] = old || '';
  L[k] = t; S.c3.matchRes = null; matchMsg = { text: '', ok: false };
  if (S.c3.matchOk) { S.c3.matchOk = false; }
  sfx.tok(); changed();
}
function bindDrag(el, getT, fromK) {
  el.addEventListener('pointerdown', e => {
    if (app.locked) return;
    const t = getT(); if (!t) return;
    tokDrag = { t, fromK, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if (!tokDrag) return;
    if (!tokDrag.moved && Math.hypot(e.clientX - tokDrag.x0, e.clientY - tokDrag.y0) > 6) {
      tokDrag.moved = true;
      const gh = document.createElement('div'); gh.className = 'drag-ghost token'; gh.textContent = tokDrag.t; document.body.appendChild(gh); tokDrag.ghost = gh;
    }
    if (tokDrag.ghost) {
      Object.assign(tokDrag.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
      $$('#matchRows .slot').forEach(s => s.classList.remove('over'));
      const o = slotEl(e.clientX, e.clientY); if (o) o.classList.add('over');
    }
  });
  const up = e => {
    if (!tokDrag) return;
    const d = tokDrag; tokDrag = null;
    $$('#matchRows .slot').forEach(s => s.classList.remove('over'));
    if (!d.ghost) return;
    d.ghost.remove(); swallowClick = true; setTimeout(() => { swallowClick = false; }, 50);
    const s = slotEl(e.clientX, e.clientY);
    if (s) { if (s.dataset.k !== d.fromK) putLabel(s.dataset.k, d.t, d.fromK); }
    else if (d.fromK) { S.c3.labels[d.fromK] = ''; S.c3.matchRes = null; S.c3.matchOk = false; sound.softLow(); changed(); }
    else sound.softLow();
    selTok = null; renderMatch();
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function bindToken(b) {
  bindDrag(b, () => b.dataset.t, null);
  b.addEventListener('click', guard(() => { if (swallowClick) return; selTok = selTok === b.dataset.t ? null : b.dataset.t; sound.soft(); renderMatch(); }));
}
$$('#matchRows .slot').forEach(s => {
  const k = s.dataset.k;
  bindDrag(s, () => S.c3.labels[k], k);
  s.addEventListener('click', guard(() => {
    if (swallowClick) return;
    if (selTok) { putLabel(k, selTok); selTok = null; }
    else if (S.c3.labels[k]) { S.c3.labels[k] = ''; S.c3.matchRes = null; S.c3.matchOk = false; sound.softLow(); changed(); }
    else { toast('위의 이름표를 먼저 누르거나 끌어 와요'); sound.softLow(); }
    renderMatch();
  }));
});
$('#btnCheck').addEventListener('click', guard(() => {
  const L = S.c3.labels;
  if (WATER_PARTS.some(([k]) => !L[k])) { matchMsg = { text: '다섯 칸을 모두 채운 뒤 확인해요', ok: false }; sound.softLow(); renderMatch(); return; }
  S.c3.matchTries++;
  S.c3.matchRes = WATER_PARTS.map(([k], i) => L[k] === TOKENS[KEY[i]]);
  const n = S.c3.matchRes.filter(Boolean).length;
  S.c3.matchOk = n === WATER_PARTS.length;
  if (S.c3.matchOk) { sfx.right(); matchMsg = { text: '✓ 모두 맞았어요! [연동 보기]가 열렸어요', ok: true }; }
  else { sfx.wrong(); matchMsg = { text: `${n}칸 맞음 — ✗ 칸의 이름표를 다시 생각해 봐요`, ok: false }; }
  changed(); renderMatch();
  if (!S.c3.matchOk) setTimeout(() => $$('#matchRows .slot.no').forEach(s => s.classList.remove('no')), 500);
}));
function renderMatch() {
  renderTokens();
  const L = S.c3.labels, R = S.c3.matchRes;
  $$('#matchRows .slot').forEach((s, i) => {
    const v = L[s.dataset.k];
    s.textContent = v ? v + (R ? (R[i] ? ' ✓' : ' ✗') : '') : (selTok ? '여기에 놓기' : '');
    s.classList.toggle('full', !!v);
    s.classList.toggle('ok', !!(R && R[i]));
    s.classList.toggle('no', !!(R && !R[i] && v));
  });
  const m = $('#matchMsg');
  m.textContent = matchMsg.text || (selTok ? `'${selTok}' 이름표를 골랐어요. 놓을 칸을 눌러요` : `이름표를 끌어 칸에 놓거나, 이름표 → 칸 차례로 눌러요${S.c3.matchTries ? ` (확인 ${S.c3.matchTries}번)` : ''}`);
  m.className = 'soft' + (matchMsg.text ? (matchMsg.ok ? ' ok' : ' no') : '');
  $('#btnCheck').classList.toggle('ok', S.c3.matchOk);
  $('#btnCheck').textContent = S.c3.matchOk ? '✓ 맞음' : '확인';
}

/* ═════════════ 탭·위 띠 단추 ═════════════ */
function setTab(t, quiet = false) {
  if (!['1', '2', '3'].includes(t)) return;
  app.tab = t;
  $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('#panel > .card').forEach(c => { c.hidden = !c.classList.contains('t' + t); });
  $('#tray1').hidden = t !== '1'; $('#tray2').hidden = t !== '2';
  V.drag = null; V.ghost = null; V.hoverSlot = -1; V.sel = null; V.selCtr = null;
  cv.setAttribute('aria-label', t === '1' ? '회로판: 부품을 끌어 빈칸에 놓고, 스위치를 눌러 열고 닫아요 (무대를 누른 뒤 Enter 키로도 스위치를 눌러요)'
    : t === '2' ? '전선 속 보기: 스위치를 눌러 열고 닫고, 돋보기와 계수기를 끌어 전선 위에 놓아요 (←·→ 키로 옮기기, Enter 키로 스위치)'
      : '물 흐름 모형: 집게·펌프·밸브 그림을 눌러 조작해요');
  if (!quiet) sfx.tab();
  renderPanel(); changed();
}
$$('.tab').forEach(b => b.addEventListener('click', guard(() => {
  if (b.dataset.tab !== app.tab) setTab(b.dataset.tab);
  else { sound.soft(); toast(`지금 ${b.textContent.trim()} 탭이에요 — 위의 '지금 할 일'을 따라 해 봐요`); }
})));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생 (스페이스바)' : '일시정지 (스페이스바)';
  $('#btnPlay').setAttribute('aria-pressed', String(p));
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); toast(app.paused ? '⏸ 일시정지 — 전자와 물이 멈췄어요' : '▶ 다시 움직여요'); changed(); }));
function setQuality(q) {
  app.quality = q;
  const b = $('#btnQuality');
  b.setAttribute('aria-pressed', String(q === 'low'));
  b.title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  b.textContent = q === 'high' ? '✨' : '🔅';
  resize();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (더 가볍게)'); changed(); }));
function syncMute() { $('#btnMute').textContent = sound.muted ? '🔇' : '🔊'; $('#btnMute').setAttribute('aria-pressed', String(sound.muted)); }
$('#btnMute').addEventListener('click', () => { sound.toggleMute(); syncMute(); if (!sound.muted) sound.click(); });
$('#btnReset').addEventListener('click', guard(() => {
  const t = app.tab;
  if (t === '1') { Object.assign(S.c1, { slots: ['', '', '', '', '', ''], batFlip: false, swClosed: false, showCur: false, showEle: false }); V.sel = null; }
  if (t === '2') { Object.assign(S.c2, { swClosed: false, zoom: false, counters: { A: null, B: null }, followIdx: -1 }); resetCounterRun('A'); resetCounterRun('B'); }
  if (t === '3') { Object.assign(S.c3, { hL: 6, hR: 6, clamp: false, pumpTank: false, pumpRig: true, valve: 'open', tankArmed: false }); V.rigU = 0.8; }
  sound.reset(); toast('지금 탭의 장면을 처음으로 돌렸어요 (미션·기록표는 그대로)'); changed();
}));
$('#introClose').addEventListener('click', () => { S.introClosed = true; $('#intro').hidden = true; sound.softLow(); changed(); });
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || app.locked) return;
  const t = e.target; if (t && /^(BUTTON|INPUT|SELECT|TEXTAREA|A|CANVAS|SUMMARY)$/.test(t.tagName)) return;
  e.preventDefault(); setPaused(!app.paused); sound.click();
});
function guard(fn) { return (...a) => { if (app.locked) return; return fn(...a); }; }

/* ═════════════ 화면 글자 갱신 ═════════════ */
function setStageMsg(text, warn = false) {
  const m = $('#stageMsg'), key = text + warn;
  if (V.msgKey === key) return;
  V.msgKey = key; m.hidden = !text; m.textContent = text; m.classList.toggle('warn', warn);
}
function renderPanel() {
  const st = status1(), c1 = S.c1, c2 = S.c2, c3 = S.c3;
  if (app.tab === '1') {
    $('#btnCur').setAttribute('aria-pressed', String(c1.showCur));
    $('#btnEle').setAttribute('aria-pressed', String(c1.showEle));
    $('#btnFlip').disabled = !st.hasBat;
    [['#stBat', st.hasBat, '전지'], ['#stBulb', st.hasBulb, '전구'], ['#stSw', st.hasSw, '스위치']].forEach(([s, ok, n]) => { const el = $(s); el.textContent = `${ok ? '✓' : '○'} ${n}`; el.classList.toggle('ok', ok); });
    $('#mEmpty').textContent = `${st.empty}개`;
    $('#mSw1').textContent = st.hasSw ? (c1.swClosed ? '닫힘' : '열림') : '—';
    const mb = $('#mBulb1'); mb.textContent = st.lit ? '켜짐 💡' : '꺼짐'; mb.className = st.lit ? 'on' : '';
    $$('#tray1 .part').forEach(b => {
      const k = b.dataset.kind, av = partAvail(k);
      b.classList.toggle('empty', !av); b.classList.toggle('sel', V.sel === k);
      if (k !== 'wire') b.querySelector('em').textContent = av ? '1' : '0';
    });
    const cOk = c1.triedLight || MDONE.has('light'), dOk = c1.triedArrows || MDONE.has('arrows');
    [['cond', cOk, '먼저 전구에 불을 켜 봐요'], ['dir', dOk, '먼저 두 표시를 함께 켜고 비교해 봐요']].forEach(([k, ok, tip]) => {
      $(`.obsrow[data-key="${k}"]`).querySelectorAll('.chip').forEach(c => { c.disabled = !ok; c.setAttribute('aria-pressed', String(c1.rec[k] === c.dataset.v)); c.title = ok ? '' : tip; });
    });
    if (st.short) setStageMsg('⚠ 전구 없이 전지 양 끝을 전선으로만 이으면 위험해요. 전구를 넣어요', true);
    else if (st.loopClosed && !st.hasBat) setStageMsg('전지가 없어서 전류가 흐르지 않아요');
    else if (st.empty > 0 && st.hasBat && st.hasBulb && (!st.hasSw || c1.swClosed)) setStageMsg('끊긴 곳이 있어요 — 열린 회로라 전구가 켜지지 않아요');
    else if (V.sel) setStageMsg(`${PART_NAME[V.sel]}을(를) 놓을 빈칸을 눌러요`);
    else setStageMsg('');
  }
  if (app.tab === '2') {
    const sw = $('#btnSw2'); sw.textContent = c2.swClosed ? '🔌 스위치 열기' : '🔌 스위치 닫기'; sw.setAttribute('aria-pressed', String(c2.swClosed));
    const zb = $('#btnZoom'); zb.textContent = c2.zoom ? '🔍 돋보기 끄기' : '🔍 돋보기 켜기'; zb.setAttribute('aria-pressed', String(c2.zoom));
    $('#mZoomAt').textContent = c2.zoom ? zoneOf(c2.zoomPos).name || '전선' : '돋보기 꺼짐';
    $('#mZoomAt').className = c2.zoom ? 'sm' : 'sm off';
    $('#mInView').textContent = c2.zoom ? '18개' : '—';
    ['A', 'B'].forEach(id => {
      const el = $('#mCount' + id), C = c2.counters[id], R = V.ctr[id];
      if (!C) { el.textContent = '상자 안'; el.className = 'sm off'; }
      else if (!R || R.val == null) { el.textContent = `세는 중… (${zoneOf(C.s).side})`; el.className = 'sm off'; }
      else { el.textContent = R.open ? `${R.val}개 · 거의 0개(한쪽으로 지나가지 않음)` : `${R.val}개 (${zoneOf(C.s).side})`; el.className = R.open ? 'sm' : ''; }
      $(`#ctr${id}State`).textContent = C ? zoneOf(C.s).side || '전선 위' : '상자 안';
      $(`#tray2 .ctr[data-id="${id}"]`).classList.toggle('placed', !!C);
      $(`#tray2 .ctr[data-id="${id}"]`).classList.toggle('sel', V.selCtr === id);
    });
    const mb = $('#mBulb2'); mb.textContent = c2.swClosed ? '켜짐 💡' : '꺼짐'; mb.className = c2.swClosed ? 'on' : '';
    const ok = c2.rec2Ready || MDONE.has('rec2');
    $('.obsrow[data-key="rec2"]').querySelectorAll('.chip').forEach(c => { c.disabled = !ok; c.setAttribute('aria-pressed', String(c2.rec === c.dataset.v)); c.title = ok ? '' : 'A·B를 놓고 스위치를 닫은 채 3초가 지나면 고를 수 있어요'; });
    $('#rec2Note').textContent = ok ? '두 숫자를 비교해 골라요' : 'A·B를 놓고 스위치를 닫은 채 3초 뒤';
    setStageMsg(V.selCtr ? `계수기 ${V.selCtr}를 놓을 전선 위를 눌러요` : '');
  }
  if (app.tab === '3') {
    const tanks = c3.scene === 'tanks';
    $('#scTanks').setAttribute('aria-pressed', String(tanks)); $('#scRig').setAttribute('aria-pressed', String(!tanks));
    $$('#panel .tk').forEach(c => { c.hidden = !tanks; }); $$('#panel .rg').forEach(c => { c.hidden = tanks; });
    if (tanks) {
      const dh = c3.hL - c3.hR, flowing = c3.clamp && Math.abs(dh) >= 0.05;
      if (document.activeElement !== elPour || !c3.clamp) { elPour.value = String(clamp(Math.round(c3.hL / 2) * 2, 6, 24)); paintRange(elPour); }
      $('#pourOut').textContent = `${c3.hL.toFixed(1)} cm`;
      $('#tankCard .field').classList.toggle('off', c3.clamp);
      $('#pourNote').textContent = c3.clamp ? '집게를 잠그고 물을 부어요' : '집게가 잠겨 있을 때 물을 부을 수 있어요';
      const bc = $('#btnClamp'); bc.textContent = c3.clamp ? '🗜 집게 잠그기' : '🗜 집게 열기'; bc.setAttribute('aria-pressed', String(c3.clamp));
      const bp = $('#btnPumpT'); bp.textContent = c3.pumpTank ? '⚙ 펌프 끄기' : '⚙ 펌프 켜기'; bp.setAttribute('aria-pressed', String(c3.pumpTank));
      $('#mHL').textContent = `${c3.hL.toFixed(1)} cm`; $('#mHR').textContent = `${c3.hR.toFixed(1)} cm`;
      $('#mDH').textContent = `${(Math.abs(dh) < 0.05 ? 0 : dh).toFixed(1)} cm`;
      $('#mFlow').textContent = flowing ? (dh > 0 ? '흐른다 →' : '← 흐른다') : '흐르지 않는다';
    } else {
      const bp = $('#btnPumpR'); bp.textContent = c3.pumpRig ? '⚙ 펌프 끄기' : '⚙ 펌프 켜기'; bp.setAttribute('aria-pressed', String(c3.pumpRig));
      const bv = $('#btnValve'); bv.textContent = c3.valve === 'open' ? '🔧 밸브 잠그기' : '🔧 밸브 열기'; bv.setAttribute('aria-pressed', String(c3.valve === 'closed'));
      const bl = $('#btnLink'); bl.disabled = !c3.matchOk; bl.setAttribute('aria-pressed', String(c3.link)); bl.title = c3.matchOk ? '물 흐름 장치와 전기 회로를 함께 움직여 봐요' : '대응표를 모두 맞히면 열려요';
      renderMatch();
    }
    setStageMsg('');
  }
  renderSteps();
}

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: '1', name: '① 회로 만들기' },
  { tab: '2', name: '② 전선 속 보기' },
  { tab: '3', name: '③ 물 흐름 모형' },
];
const TABNUM = { 1: '①', 2: '②', 3: '③' };
const MISSIONS = [
  { id: 'place', label: '부품', step: '부품 놓기', tab: '1', text: '전지·전구·스위치를 회로판에 놓기', ok: () => { const s = status1(); return s.hasBat && s.hasBulb && s.hasSw; } },
  { id: 'light', label: '불켜기', step: '불 켜기', tab: '1', text: '끊긴 곳 없이 이어 전구에 불 켜기', ok: () => S.c1.triedLight },
  { id: 'open', label: '끊기', step: '스위치 열기', tab: '1', text: '스위치를 열어 전구가 어떻게 되는지 보기', ok: () => S.c1.openSeen },
  { id: 'arrows', label: '방향보기', step: '방향 비교', tab: '1', text: '전류 방향과 전자 이동을 함께 켜고 비교하기', ok: () => S.c1.triedArrows },
  { id: 'flip', label: '뒤집기', step: '전지 뒤집기', tab: '1', text: '전지를 뒤집어 다시 켜고 방향 보기', ok: () => S.c1.flipSeen },
  { id: 'rec1', label: '기록①', step: '기록표', tab: '1', text: '관찰 기록표 두 줄 고르기', ok: () => !!(S.c1.rec.cond && S.c1.rec.dir) },
  { id: 'zoomO', label: '열림확대', step: '열림 확대', tab: '2', text: '스위치가 열린 채 돋보기로 전선 속 보기', ok: () => S.c2.zoomOSeen },
  { id: 'zoomC', label: '닫힘확대', step: '닫힘 확대', tab: '2', text: '스위치를 닫고 전자 움직임 보기', ok: () => S.c2.zoomCSeen },
  { id: 'count', label: '단면세기', step: '단면 세기', tab: '2', text: '계수기 A(전구 앞)·B(전구 뒤)를 놓고 세기', ok: () => S.c2.countSeen },
  { id: 'rec2', label: '기록②', step: '기록표', tab: '2', text: 'A와 B의 전자 수 비교 기록하기', ok: () => !!S.c2.rec },
  { id: 'tank', label: '높이차', step: '높이차 흐름', tab: '3', text: '왼쪽 물통에 물을 붓고 집게를 열어 흐름이 멈출 때까지 보기', ok: () => S.c3.tankSeen },
  { id: 'pump', label: '펌프', step: '펌프 켜기', tab: '3', text: '펌프를 켜서 물이 계속 흐르게 하기', ok: () => S.c3.pumpSeen },
  { id: 'match', label: '대응표', step: '대응표', tab: '3', text: '물 흐름 장치와 전기 회로의 대응 이름표 붙이고 확인하기', ok: () => S.c3.matchOk },
  { id: 'valve', label: '연동', step: '연동 보기', tab: '3', text: '연동 보기에서 밸브와 펌프를 조작해 회로 변화 보기', ok: () => S.c3.linkSeen.valve && S.c3.linkSeen.pump },
];
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = gr => MISSIONS.filter(m => m.tab === gr.tab).every(m => MDONE.has(m.id));

/* 화면 상태 → 관찰 기록(한 번 보면 남음). dt는 실제로 흐른 시뮬레이션 시간(일시정지 때 0) */
function observe(dt) {
  const st = status1(), c1 = S.c1, c2 = S.c2, c3 = S.c3;
  if (st.lit) { c1.triedLight = true; if (c1.firstLitFlip === null) c1.firstLitFlip = c1.batFlip; }
  if (app.tab === '1') {
    const openNow = MDONE.has('light') && st.hasSw && !c1.swClosed && st.empty === 0 && st.hasBat && st.hasBulb;
    V.tOpen = openNow ? V.tOpen + dt : 0; if (V.tOpen >= 1) c1.openSeen = true;
    const both = st.lit && c1.showCur && c1.showEle;
    V.tArrows = both ? V.tArrows + dt : 0; if (V.tArrows >= 3) c1.triedArrows = true;
    if (st.lit && c1.firstLitFlip !== null && c1.batFlip !== c1.firstLitFlip && (c1.showCur || c1.showEle)) c1.flipSeen = true;
  }
  if (app.tab === '2') {
    V.tZoomO = c2.zoom && !c2.swClosed ? V.tZoomO + dt : 0; if (V.tZoomO >= 2) c2.zoomOSeen = true;
    V.tZoomC = c2.zoom && c2.swClosed ? V.tZoomC + dt : 0; if (V.tZoomC >= 2) c2.zoomCSeen = true;
    const both = c2.counters.A && c2.counters.B;
    if (both) {
      const sa = counterSide('A'), sb = counterSide('B');
      if (sa && sb && sa !== sb && V.ctr.A && V.ctr.B && V.ctr.A.closedUpdates >= 1 && V.ctr.B.closedUpdates >= 1) c2.countSeen = true;
    }
    V.tRec2 = both && c2.swClosed ? V.tRec2 + dt : 0; if (V.tRec2 >= 3) c2.rec2Ready = true;
  }
  if (app.tab === '3' && c3.scene === 'tanks') {
    const dh = c3.hL - c3.hR, flowing = c3.clamp && Math.abs(dh) >= 0.05;
    if (c3.tankArmed && c3.clamp && !c3.pumpTank && !flowing) { c3.tankSeen = true; c3.tankArmed = false; }
    V.tPump = c3.pumpTank && c3.clamp && flowing ? V.tPump + dt : 0; if (V.tPump >= 5) c3.pumpSeen = true;
  }
  if (app.tab === '3' && c3.scene === 'rig' && c3.link) {
    if (c3.valve === 'closed' && V.rigFlow < 0.02) c3.linkSeen.valve = true;
    if (!c3.pumpRig && V.rigFlow < 0.02) c3.linkSeen.pump = true;
  }
}

let missionKey = '';
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(x => x.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const n = MDONE.size, key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    const steps = {}, labels = {};
    MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
    SimBridge.progress(steps, labels, progressExtra());
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(x => groupDone(x) && !before.includes(x.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3600); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function progressExtra() {
  return {
    bigMissions: GROUPS.map(x => TABNUM[x.tab] + (groupDone(x) ? '✓' : '○')).join(' '),
    rec1Cond: S.c1.rec.cond, rec1Dir: S.c1.rec.dir, rec2: S.c2.rec, matchTries: S.c3.matchTries,
  };
}
let guide = null;
function renderSteps() {
  const nx = guide ? guide.next() : null;
  const html = MISSIONS.filter(m => m.tab === app.tab).map((m, i) => {
    const d = MDONE.has(m.id), now = !d && nx && nx.id === m.id;
    return `<li class="${d ? 'done' : ''}${now ? ' now' : ''}" title="${m.text}"><i>${d ? '✓' : i + 1}</i>${m.step}</li>`;
  }).join('');
  if ($('#steps').innerHTML !== html) $('#steps').innerHTML = html;
}
function renderMissions() {
  guide && guide.refresh();
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  $$('.tab').forEach(b => {
    const gr = GROUPS.find(x => x.tab === b.dataset.tab), d = gr && groupDone(gr);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = guide ? guide.next() : MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(gr => {
    const ms = MISSIONS.filter(m => m.tab === gr.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span>${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${gr.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  renderSteps();
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b || app.locked) return;
  closeMissions(); if (b.dataset.tab !== app.tab) setTab(b.dataset.tab);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeMissions(); });

/* ═════════════ 힌트 (교사가 웹앱에서 켬) — 강조할 곳·손가락 동작. 정답·결과는 말하지 않음 ═════════════ */
const ST = '#stage';
const ptSlot = i => () => { const sl = G1().slots[i]; return toView({ x: sl.x, y: sl.y }); };
const ptFlip = () => { const i = S.c1.slots.indexOf('battery'); const G = G1(); const fb = flipBtnPos(G, G.slots[Math.max(0, i)]); return toView(fb); };
const partBtn = k => `#tray1 .part[data-kind="${k}"]`;
function switchHint1(text) {
  const i = S.c1.slots.indexOf('switch');
  return { target: ST, point: ptSlot(i), action: 'click', text };
}
function emptyFillHint(text) {
  const st = status1(), e = S.c1.slots.indexOf('');
  const need = !st.hasBat ? 'battery' : !st.hasBulb ? 'bulb' : !st.hasSw ? 'switch' : 'wire';
  if (e < 0) return null;
  return { target: partBtn(need), action: 'drag', toPoint: ptSlot(e), text };
}
function litHint(text) {
  const st = status1();
  if (!st.hasBat || !st.hasBulb || st.empty > 0) return emptyFillHint(st.empty > 0 ? '비어 있는 곳이 있나요? 부품이나 <b>전선</b>을 끌어 빈칸을 채워요.' : '전지와 전구가 모두 있어야 해요.') || { target: '#btnClear', action: 'click', text: '회로판을 비우고 다시 만들어 봐요.' };
  if (st.hasSw && !S.c1.swClosed) return switchHint1('<b>스위치</b>를 눌러 봐요.');
  return { target: ST, action: 'look', text };
}
const ctrWirePt = side => () => {
  const G = G2(), s = side === '앞' ? G.bulb.s - G.bulb.half - 40 : G.bulb.s + G.bulb.half + 40;
  const p = G.loop.at(s); return toView(p);
};
const ptSw2 = () => { const G = G2(), p = G.loop.at(G.sw.s); return toView({ x: p.x, y: p.y - 10 }); };
const tokFor = () => { const b = $('#tokens .token'); return b; };
const firstEmptySlot = () => $$('#matchRows .slot').find(s => !S.c3.labels[s.dataset.k]);
const HINTS = {
  place: () => {
    const st = status1(), e = S.c1.slots.indexOf(''), need = !st.hasBat ? 'battery' : !st.hasBulb ? 'bulb' : 'switch';
    if (e < 0) return { target: '#btnClear', action: 'click', text: '빈칸이 없어요. 회로판의 전선을 끌어 빼거나 비우고 다시 놓아요.' };
    return { target: partBtn(need), action: 'drag', toPoint: ptSlot(e), text: '부품을 끌어 회로판 <b>빈칸</b>에 놓아요.' };
  },
  light: () => litHint('전구를 잘 봐요.'),
  open: () => { const st = status1(); if (!st.hasSw) return { target: partBtn('switch'), action: 'drag', toPoint: ptSlot(Math.max(0, S.c1.slots.indexOf('wire'))), text: '스위치를 회로판에 놓아요.' };
    if (!st.lit && S.c1.swClosed) return litHint('전구를 켜 봐요.');
    return switchHint1('<b>스위치</b>를 다시 눌러 열고 전구를 봐요.'); },
  arrows: () => {
    const st = status1();
    if (!st.lit) return litHint('먼저 전구에 불을 켜요.');
    if (!S.c1.showCur) return { target: '#btnCur', action: 'click', text: '두 표시를 모두 켜고 빨간 화살표와 파란 점이 가는 쪽을 비교해요.' };
    if (!S.c1.showEle) return { target: '#btnEle', action: 'click', text: '두 표시를 모두 켜고 빨간 화살표와 파란 점이 가는 쪽을 비교해요.' };
    return { target: ST, action: 'look', text: '빨간 화살표와 파란 점이 가는 쪽을 잠시 지켜봐요.' };
  },
  flip: () => {
    const st = status1();
    if (!st.hasBat) return { target: partBtn('battery'), action: 'drag', toPoint: ptSlot(Math.max(0, S.c1.slots.indexOf(''))), text: '전지를 회로판에 놓아요.' };
    if (S.c1.batFlip === S.c1.firstLitFlip || S.c1.firstLitFlip === null) return { target: ST, point: ptFlip, action: 'click', text: '전지를 뒤집으면 화살표와 점이 어떻게 될까요? <b>⟲</b>를 눌러요.' };
    if (!st.lit) return litHint('다시 전구를 켜요.');
    return { target: '#btnCur', action: 'click', text: '전류 방향이나 전자 이동 표시를 켜고 봐요.' };
  },
  rec1: () => ({ target: `.obsrow[data-key="${!S.c1.rec.cond ? 'cond' : 'dir'}"] .chips`, action: 'click', text: '실험에서 본 대로 골라요.' }),
  zoomO: () => {
    if (S.c2.swClosed) return { target: '#btnSw2', action: 'click', text: '스위치를 먼저 열어요.' };
    if (!S.c2.zoom) return { target: '#btnZoom', action: 'click', text: '스위치는 연 채로 <b>돋보기</b>를 켜 전선 속을 들여다봐요.' };
    return { target: ST, point: () => toView(G2().Z), action: 'look', text: '확대 원 속 파란 전자를 지켜봐요.' };
  },
  zoomC: () => {
    if (!S.c2.zoom) return { target: '#btnZoom', action: 'click', text: '<b>돋보기</b>를 켜요.' };
    if (!S.c2.swClosed) return { target: ST, point: ptSw2, action: 'click', text: '<b>스위치</b>를 닫고 확대 원 속 파란 전자를 봐요.' };
    return { target: ST, point: () => toView(G2().Z), action: 'look', text: '확대 원 속 파란 전자를 지켜봐요.' };
  },
  count: () => {
    const sa = counterSide('A'), sb = counterSide('B');
    if (!S.c2.counters.A) return { target: '#tray2 .ctr[data-id="A"]', action: 'drag', toPoint: ctrWirePt('앞'), text: '단면 표지를 <b>전구 앞</b>과 <b>뒤</b> 전선에 하나씩 놓아요.' };
    if (!S.c2.counters.B) return { target: '#tray2 .ctr[data-id="B"]', action: 'drag', toPoint: ctrWirePt(sa === '전구 뒤' ? '앞' : '뒤'), text: '이번에는 전구의 다른 쪽 전선에 놓아요.' };
    if (sa === sb) return { target: ST, point: () => toView(counterPoint('B')), action: 'drag', toPoint: ctrWirePt(sa === '전구 앞' ? '뒤' : '앞'), text: '두 표지가 전구를 사이에 두게 옮겨요.' };
    if (!S.c2.swClosed) return { target: ST, point: ptSw2, action: 'click', text: '<b>스위치</b>를 닫고 숫자를 봐요.' };
    return { target: '#measCard2', action: 'look', text: '1초가 지나면 숫자가 나와요.' };
  },
  rec2: () => {
    if (!(S.c2.rec2Ready || MDONE.has('rec2'))) return { target: '#btnSw2', action: 'click', text: 'A·B를 놓고 스위치를 닫은 채 잠시 기다려요.' };
    return { target: '.obsrow[data-key="rec2"] .chips', action: 'click', text: '두 숫자를 보고 골라요.' };
  },
  tank: () => {
    if (S.c3.scene !== 'tanks') return { target: '#scTanks', action: 'click', text: '<b>물통 2개</b> 장면으로 가요.' };
    if (S.c3.pumpTank) return { target: '#btnPumpT', action: 'click', text: '먼저 펌프를 꺼요.' };
    if (S.c3.clamp && !S.c3.tankArmed) return { target: '#btnClamp', action: 'click', text: '집게를 잠근 뒤 물을 부어요.' };
    if (!S.c3.clamp && S.c3.hL - S.c3.hR < 6) return { target: '#pour', action: 'slide', text: '집게를 잠근 채 왼쪽 물통 물을 높여요.' };
    if (!S.c3.clamp) return { target: '#btnClamp', action: 'click', text: '집게를 열고 두 물 높이를 지켜봐요.' };
    return { target: '#tankMeas', action: 'look', text: '높이차와 물의 흐름을 지켜봐요.' };
  },
  pump: () => {
    if (S.c3.scene !== 'tanks') return { target: '#scTanks', action: 'click', text: '<b>물통 2개</b> 장면으로 가요.' };
    if (!S.c3.clamp) return { target: '#btnClamp', action: 'click', text: '집게를 열어요.' };
    if (!S.c3.pumpTank) return { target: '#btnPumpT', action: 'click', text: '높이차가 다시 생기게 하려면? <b>펌프</b>를 켜 봐요.' };
    return { target: '#tankMeas', action: 'look', text: '물의 흐름이 이어지는지 지켜봐요.' };
  },
  match: () => {
    if (S.c3.scene !== 'rig') return { target: '#scRig', action: 'click', text: '<b>물 흐름 장치</b> 장면으로 가요.' };
    const e = firstEmptySlot();
    if (e && tokFor()) return { target: tokFor, action: 'drag', to: e, text: '물 흐름 장치에서 같은 역할을 하는 것을 찾아요.' };
    return { target: '#btnCheck', action: 'click', text: '다 넣었으면 <b>확인</b>을 눌러요.' };
  },
  valve: () => {
    if (S.c3.scene !== 'rig') return { target: '#scRig', action: 'click', text: '<b>물 흐름 장치</b> 장면으로 가요.' };
    if (!S.c3.link) return { target: '#btnLink', action: 'click', text: '<b>연동 보기</b>를 켜요.' };
    if (!S.c3.linkSeen.valve) return S.c3.valve === 'open' ? { target: '#btnValve', action: 'click', text: '밸브를 잠그면 회로에서는 무엇이 바뀌나요?' } : { target: ST, action: 'look', text: '물과 회로가 멈출 때까지 지켜봐요.' };
    if (S.c3.valve === 'closed') return { target: '#btnValve', action: 'click', text: '밸브를 다시 열어요.' };
    if (S.c3.pumpRig) return { target: '#btnPumpR', action: 'click', text: '이번에는 <b>펌프</b>를 꺼 봐요.' };
    return { target: ST, action: 'look', text: '물과 회로가 멈출 때까지 지켜봐요.' };
  },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });

/* ═════════════ SimBridge ═════════════ */
let dirty = true;
function changed() { dirty = true; }
function bridgeState() {
  const st = status1(), c2 = S.c2, c3 = S.c3, cv2 = id => (V.ctr[id] && V.ctr[id].val != null ? (c2.swClosed ? V.ctr[id].val : 0) : null);
  const dh = c3.hL - c3.hR;
  return {
    tab: app.tab, slots: S.c1.slots.map(v => v || '').join(','), emptySlots: st.empty, circuitClosed: st.closed,
    batteryFlipped: S.c1.batFlip, switch1: S.c1.swClosed ? 'closed' : 'open', switch2: c2.swClosed ? 'closed' : 'open',
    bulbOn: st.lit, bulbOn2: c2.swClosed, showCurrent: S.c1.showCur, showElectron: S.c1.showEle, shortWarn: st.short,
    rec1Cond: S.c1.rec.cond, rec1Dir: S.c1.rec.dir,
    zoom: c2.zoom, zoomAt: c2.zoom ? zoneOf(c2.zoomPos).name : '', electronsInView: 18, motion: c2.swClosed ? '한 방향' : '불규칙',
    countA: c2.counters.A ? cv2('A') : null, countB: c2.counters.B ? cv2('B') : null,
    countAAt: c2.counters.A ? counterSide('A') : '', countBAt: c2.counters.B ? counterSide('B') : '', rec2: c2.rec,
    scene3: c3.scene, hL: r1(c3.hL), hR: r1(c3.hR), dh: Math.abs(dh) < 0.05 ? 0 : r1(dh),
    clamp: c3.clamp ? 'open' : 'closed', pumpTank: c3.pumpTank, pumpRig: c3.pumpRig, valve: c3.valve,
    waterFlow: c3.scene === 'tanks' ? c3.clamp && Math.abs(dh) >= 0.05 : V.rigFlow > 0.02, wheelTurning: V.rigFlow > 0.02,
    matchLabels: WATER_PARTS.map(([k, n]) => `${n}:${c3.labels[k] || ''}`).join(','), matchOk: c3.matchOk, matchTries: c3.matchTries,
    linkView: c3.link, paused: app.paused, quality: app.quality,
  };
}
let lastBridge = '';
function flush() {
  dirty = false;
  checkMissions();
  renderPanel();
  guide && guide.refresh();
  const b = bridgeState(), k = JSON.stringify(b);
  if (k !== lastBridge) { lastBridge = k; SimBridge.setState(b); }
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 150);

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) {
    app.wasPaused = app.paused; setPaused(true); V.drag = null; trayDrag = null; ctrDrag = null; tokDrag = null;
    $$('.drag-ghost').forEach(x => x.remove());
    closeMissions(); closeRestart(); elPour.disabled = true;
    Object.keys(loops).forEach(k => loopLevel(k, 0));
  } else { elPour.disabled = false; setPaused(app.wasPaused); }
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 움직임 ═════════════ */
let last = performance.now(), lastSec = 0;
function frame(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now;
  const run = !app.paused && !app.locked, dt = run ? rdt : 0;
  if (CW < 20) resize();
  const st = status1();
  // ①
  V.swOpenAmt1 += ((S.c1.swClosed ? 0 : 1) - V.swOpenAmt1) * Math.min(1, rdt * 14);
  V.glow += ((st.lit ? 1 : 0) - V.glow) * Math.min(1, rdt * 8);
  if (st.lit && run) V.phase1 += dt * 46 * Math.max(0.8, geo1(CW, CH).k);
  if (app.tab === '1' && st.lit !== V.lastLit) { st.lit ? sfx.bulbOn() : sfx.bulbOff(); }
  if (st.short && !V.lastShort && app.tab === '1') sfx.warn();
  V.lastLit = st.lit; V.lastShort = st.short;
  // ②
  V.swOpenAmt2 += ((S.c2.swClosed ? 0 : 1) - V.swOpenAmt2) * Math.min(1, rdt * 14);
  V.glow2 += ((S.c2.swClosed ? 1 : 0) - V.glow2) * Math.min(1, rdt * 8);
  if (app.tab === '2') {
    const G = G2(), dphi = S.c2.swClosed ? dt * G.L / ELE_SPEED_LAPS : 0;
    V.phase2 += dphi;
    layoutE2();
    if (run) { stepCounters(dt, dphi); stepZoomE(dt); }
    if (S.c2.swClosed !== V.lastBulb2) { S.c2.swClosed ? sfx.bulbOn() : sfx.bulbOff(); V.lastBulb2 = S.c2.swClosed; }
  }
  // ③
  const c3 = S.c3;
  if (run) {
    const before = r1(c3.hL) + ',' + r1(c3.hR);
    stepTanks({ get hL() { return c3.hL; }, set hL(v) { c3.hL = v; }, get hR() { return c3.hR; }, set hR(v) { c3.hR = v; }, clamp: c3.clamp, pump: c3.pumpTank }, dt);
    if (before !== r1(c3.hL) + ',' + r1(c3.hR)) changed();
    V.pourT = Math.max(0, V.pourT - dt);
    const inflow = c3.pumpRig && c3.valve === 'open';
    V.rigU = inflow ? V.rigU + (0.8 - V.rigU) * Math.min(1, dt * 2) : Math.max(0, V.rigU - 0.27 * dt);
    const fl = clamp(V.rigU / 0.15, 0, 1);
    if ((fl > 0.02) !== (V.rigFlow > 0.02)) changed();
    V.rigFlow = fl; V.wheelAng += fl * 2.2 * dt; V.rigPhase += fl * 40 * dt;
    const pumping = app.tab === '3' && (c3.scene === 'tanks' ? c3.pumpTank && c3.clamp : c3.pumpRig && c3.valve === 'open');
    if (pumping) V.pumpAng += dt * 8;
  }
  // 계속 나는 소리
  const tanksFlow = c3.clamp && Math.abs(c3.hL - c3.hR) >= 0.05;
  loopLevel('hum', (app.tab === '1' && st.lit) || (app.tab === '2' && S.c2.swClosed) ? 1 : 0);
  loopLevel('water', app.tab === '3' ? (c3.scene === 'tanks' ? (tanksFlow ? clamp(Math.abs(c3.hL - c3.hR) / 12, 0.25, 1) : 0) : V.rigFlow * 0.7) : 0);
  loopLevel('pump', app.tab === '3' && (c3.scene === 'tanks' ? c3.pumpTank : c3.pumpRig) ? 1 : 0);
  if (dt > 0) observe(dt);
  if (now - lastSec > 250) { lastSec = now; changed(); }
  draw(now);
  requestAnimationFrame(frame);
}

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-2-7-2-02-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return { tab: app.tab, quality: app.quality, missions: [...MDONE], s: JSON.parse(JSON.stringify(S)) };
}
const bool = v => !!v, str = (v, ok) => (ok.includes(v) ? v : '');
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    if (d.s && !d.keepMissions) {
      const b = freshS(), s = d.s;
      b.introClosed = bool(s.introClosed);
      if (s.c1) {
        const c = s.c1;
        if (Array.isArray(c.slots) && c.slots.length === 6) {
          const seen = new Set();
          b.c1.slots = c.slots.map(v => { const ok = ['wire', 'battery', 'bulb', 'switch'].includes(v); if (!ok) return ''; if (v !== 'wire' && seen.has(v)) return ''; seen.add(v); return v; });
        }
        ['batFlip', 'swClosed', 'showCur', 'showEle', 'triedLight', 'triedArrows', 'openSeen', 'flipSeen'].forEach(k => { b.c1[k] = bool(c[k]); });
        b.c1.firstLitFlip = typeof c.firstLitFlip === 'boolean' ? c.firstLitFlip : null;
        if (c.rec) b.c1.rec = { cond: str(c.rec.cond, ['전지만 이으면 된다', '끊긴 곳 없이 닫힌 회로', '스위치만 닫으면 된다']), dir: str(c.rec.dir, ['같다', '반대다']) };
      }
      if (s.c2) {
        const c = s.c2;
        ['swClosed', 'zoom', 'zoomOSeen', 'zoomCSeen', 'countSeen', 'rec2Ready'].forEach(k => { b.c2[k] = bool(c[k]); });
        b.c2.zoomPos = clamp(+c.zoomPos || 0.1, 0, 0.9999);
        ['A', 'B'].forEach(id => { const C = c.counters && c.counters[id]; b.c2.counters[id] = C && isFinite(+C.s) ? { s: clamp(+C.s, 0, 0.9999) } : null; });
        b.c2.rec = str(c.rec, ['A가 많다', '같다', 'B가 많다']);
        b.c2.followIdx = Number.isInteger(c.followIdx) && c.followIdx >= 0 && c.followIdx < 40 ? c.followIdx : -1;
      }
      if (s.c3) {
        const c = s.c3;
        b.c3.scene = c.scene === 'rig' ? 'rig' : 'tanks';
        b.c3.hL = clamp(+c.hL || 6, 0.5, 26); b.c3.hR = clamp(+c.hR || 6, 0.5, 26);
        ['clamp', 'pumpTank', 'matchOk', 'link', 'tankArmed', 'tankSeen', 'pumpSeen'].forEach(k => { b.c3[k] = bool(c[k]); });
        b.c3.pumpRig = c.pumpRig !== false; b.c3.valve = c.valve === 'closed' ? 'closed' : 'open';
        if (c.labels) WATER_PARTS.forEach(([k]) => { b.c3.labels[k] = TOKENS.includes(c.labels[k]) ? c.labels[k] : ''; });
        b.c3.matchRes = Array.isArray(c.matchRes) && c.matchRes.length === 5 ? c.matchRes.map(bool) : null;
        b.c3.matchTries = Math.max(0, +c.matchTries || 0);
        if (c.linkSeen) b.c3.linkSeen = { valve: bool(c.linkSeen.valve), pump: bool(c.linkSeen.pump) };
        if (!b.c3.matchOk) b.c3.link = false;
      }
      S = b;
    }
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
// [처음부터]: 고르기 — 실험만 처음으로(미션 기록 유지) / 미션 기록까지 모두 지우기 / 취소
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeRestart(); });

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
$('#intro').hidden = S.introClosed;
syncMute();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: t => document.querySelector(`.tab[data-tab="${t}"]`), tabName: t => GROUPS.find(x => x.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
resetCounterRun('A'); resetCounterRun('B');
V.lastBulb2 = S.c2.swClosed; V.lastLit = status1().lit;
setTab(restored && ['1', '2', '3'].includes(restored.tab) ? restored.tab : '1', true);
resize(); checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 점검용 (모형 함수와 현재 상태만)
window.__sim = { get guide() { return guide; }, app, get S() { return S; }, V, MDONE, status1, bridgeState, setTab, setScene, G1, G2, geo3t, geo3r, zoneOf, counterSide, placePart, placeCounter, toggleSwitch1, toggleSwitch2, flipBattery, setClamp, setPumpTank, setPumpRig, setValve };
