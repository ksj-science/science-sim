// 22-2-7-3-01-old 실험 장면(Canvas 2D) — 위에서 내려다본 책상: 직류 전원 장치·스위치·코일 실험 장치·나침반 통 / ④ 철심·철 클립
// 장면 좌표 900×600(비율 유지해 캔버스에 맞춤). 판 위 1 cm = 20 px, 코일 중심 (600, 262).
import * as M from './model.js';

export const WW = 900, WH = 600;
const PX = 20, OX = 600, OY = 262;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const toW = (x, y) => [OX + x * PX, OY - y * PX];
export const toCm = (wx, wy) => [(wx - OX) / PX, (OY - wy) / PX];
const PLATE = { x0: OX - 14 * PX, y0: OY - 9 * PX, x1: OX + 14 * PX, y1: OY + 9 * PX };
const TRAY = { x0: 330, y0: 458, x1: 884, y1: 592 };
const trayPos = (i) => (i < 6 ? [392 + i * 70, 532] : [836, 532]);
const CR = 24;                        // 나침반 반지름(1.2 cm)

/* 전원 장치·스위치·전선 */
const SUP = { x: 14, y: 14, w: 252, h: 188 };
const KNOB = { x: 222, y: 78, r: 28 };
const T_NEG = [76, 172], T_POS = [164, 172];
const SW = { x: 28, y: 372, w: 206, h: 78, a: [66, 408], b: [198, 408] };
const T1 = [360, 404], T2 = [360, 432];        // 코일 왼쪽 끝 단자, 오른쪽 끝 단자
const XS = M.XS.map((x) => OX + x * PX);
const SLANT = 4;
const LEAD1 = [T1, [XS[0] - SLANT - 10, T1[1]], [XS[0] - SLANT - 10, OY + 50]];
const LEAD2 = [T2, [XS[7] + SLANT + 10, T2[1]], [XS[7] + SLANT + 10, OY + 50]];

/* ④ 철심·클립 */
const CORE_IN = { x0: OX - 7.6 * PX, x1: OX + 8.3 * PX, y: OY, h: 30 };
const CORE_OUT = { x0: 430, x1: 430 + 15.9 * PX, y: 532, h: 30 };
const DISH = { x: 822, y: 384, r: 44 };
const TIP = [CORE_IN.x1, OY];
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const DISH_SPOTS = Array.from({ length: M.CLIP_DISH }, (_, i) => {
  const a = rnd(i) * TAU, r = 8 + rnd(i + 40) * 26;
  return { x: DISH.x + Math.cos(a) * r, y: DISH.y + Math.sin(a) * r * 0.9, rot: rnd(i + 80) * Math.PI };
});
const FAN = Array.from({ length: M.CLIP_MAX }, (_, k) => {
  const ring = k < 5 ? 0 : 1, j = ring ? k - 5 : k, n = ring ? 4 : 5;
  const a = (ring ? -39 : -60) * Math.PI / 180 + j * ((ring ? 78 : 120) / (n - 1)) * Math.PI / 180;
  const r = ring ? 50 : 26;
  return { x: TIP[0] + 4 + Math.cos(a) * r, y: TIP[1] + Math.sin(a) * r, rot: a };
});
const CLIP_COLORS = ['#e2574c', '#3b82f6', '#f2b233', '#22a06b', '#a855f7', '#ec6aa0', '#14b8a6', '#f97316', '#64748b', '#e2574c', '#3b82f6', '#22a06b'];

function bez(p0, p1, p2, p3, n = 28) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}
const plen = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
function atLen(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
    if (d <= L || i === pts.length - 1) { const t = L ? clamp(d / L, 0, 1) : 0; return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, a: Math.atan2(by - ay, bx - ax) }; }
    d -= L;
  }
  return { x: pts[0][0], y: pts[0][1], a: 0 };
}

export class Scene {
  constructor(canvas, hooks) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.h = hooks;
    this.T = 0; this.dirty = true; this.flowT = 0; this.lastDraw = 0;
    this.comps = Array.from({ length: 6 }, (_, i) => ({ i, kind: 'n', slot: null, ang: 0, w: 0, acc: 0 }));
    this.probe = { i: 6, kind: 'probe', onPlate: false, x: 0, y: 0, ang: 0, w: 0, acc: 0 };
    this.drag = null;
    this.swapAnim = null;          // { t, from: s }
    this.coreAnim = 0;             // 0 = 밖, 1 = 안 (보이는 값)
    this.clips = DISH_SPOTS.map((p, k) => ({ k, x: p.x, y: p.y, rot: p.rot, att: false, delay: 0 }));
    this.linesCache = {};
    this.ticks = []; this.wire = null;
    this._bind();
  }

  /* ───── 크기·좌표 ───── */
  resize() {
    const r = this.cv.getBoundingClientRect();
    const dpr = this.h.st().quality === 'low' ? 1 : Math.min(2, window.devicePixelRatio || 1);
    this.cw = Math.max(1, r.width); this.ch = Math.max(1, r.height);
    this.cv.width = Math.round(this.cw * dpr); this.cv.height = Math.round(this.ch * dpr);
    this.dpr = dpr;
    this.sc = Math.min(this.cw / WW, this.ch / WH);
    this.ox = (this.cw - WW * this.sc) / 2; this.oy = (this.ch - WH * this.sc) / 2;
    this.dirty = true; this.draw();
  }
  toWorld(e) { const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left - this.ox) / this.sc, (e.clientY - r.top - this.oy) / this.sc]; }
  toClient(wx, wy) { const r = this.cv.getBoundingClientRect(); return { x: r.left + this.ox + wx * this.sc, y: r.top + this.oy + wy * this.sc }; }

  /** 힌트용 화면 좌표 */
  point(name) {
    const st = this.h.st();
    let p = null;
    if (name === 'tray') { const c = this.comps.find((c) => c.slot == null); p = c ? trayPos(c.i) : trayPos(0); }
    else if (name === 'slot') { const k = M.SLOTS.findIndex((_, k) => !this.comps.some((c) => c.slot === k)); p = toW(M.SLOTS[Math.max(0, k)].x, M.SLOTS[Math.max(0, k)].y); }
    else if (name === 'slotR') p = toW(9, 0);
    else if (name === 'trayR') { const c = this.comps.find((c) => c.slot == null); p = c ? trayPos(c.i) : toW(9, 0); }
    else if (name === 'probe') p = this.probe.onPlate ? toW(this.probe.x, this.probe.y) : trayPos(6);
    else if (name === 'coil') p = [OX, OY];
    else if (name === 'switch') p = [SW.x + SW.w / 2, SW.y + SW.h / 2];
    else if (name === 'knob') p = [KNOB.x, KNOB.y];
    else if (name === 'supply') p = [SUP.x + SUP.w / 2, SUP.y + 70];
    else if (name === 'core') p = st.core ? [OX, OY] : [(CORE_OUT.x0 + CORE_OUT.x1) / 2, CORE_OUT.y];
    else if (name === 'clips') p = [TIP[0] + 30, TIP[1]];
    else if (name === 'dish') p = [DISH.x, DISH.y];
    if (!p) return null;
    return this.toClient(p[0], p[1]);
  }

  /* ───── 상태 도우미 ───── */
  I() { const st = this.h.st(); return M.currentOf(st.V, st.on); }
  compXY(c) {
    if (this.drag && this.drag.c === c) return [this.drag.x, this.drag.y];
    if (c.kind === 'probe') return c.onPlate ? toW(c.x, c.y) : trayPos(6);
    return c.slot != null ? toW(M.SLOTS[c.slot].x, M.SLOTS[c.slot].y) : trayPos(c.i);
  }
  onPlateW(wx, wy) { return wx > PLATE.x0 + 6 && wx < PLATE.x1 - 6 && wy > PLATE.y0 + 6 && wy < PLATE.y1 - 6; }
  targetAng(c) {
    const [wx, wy] = this.compXY(c);
    if (!this.onPlateW(wx, wy)) return 0;
    const [x, y] = toCm(wx, wy);
    if (M.nearestWire(x, y).d < M.WIRE_GAP) return c._lastT ?? 0;
    const st = this.h.st();
    c._lastT = M.needle(x, y, this.I(), st.s).ang;
    return c._lastT;
  }
  clipPos(which, s) {   // 전원 장치 쪽 집게 위치: 기본(s=+1) 빨강=(+), 검정=(−)
    const red = s === 1 ? T_POS : T_NEG, blk = s === 1 ? T_NEG : T_POS;
    return which === 'red' ? red : blk;
  }
  clipNow(which) {
    const st = this.h.st();
    if (this.drag && this.drag.type === 'clip' && this.drag.which === which) return [this.drag.x, this.drag.y];
    if (this.swapAnim) {
      const k = easeIO(clamp(this.swapAnim.t, 0, 1));
      const a = this.clipPos(which, this.swapAnim.from), b = this.clipPos(which, -this.swapAnim.from);
      const lift = Math.sin(k * Math.PI) * (which === 'red' ? -26 : 26);
      return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + lift];
    }
    return this.clipPos(which, st.s);
  }
  wirePaths() {
    const r = this.clipNow('red'), b = this.clipNow('blk');
    const red = bez(r, [r[0] + 36, 300], [292, 452], T2);
    const blk1 = bez(b, [b[0] - 34, 270], [36, 330], SW.a);
    const blk2 = bez(SW.b, [252, 404], [300, 398], T1);
    return { red, blk1, blk2 };
  }
  startSwap(from) { this.swapAnim = { t: 0, from }; this.dirty = true; }
  fieldLines(s) { return this.linesCache[s] || (this.linesCache[s] = M.fieldLines(s)); }

  /* ───── 입력 ───── */
  _bind() {
    const cv = this.cv;
    cv.addEventListener('pointerdown', (e) => this._down(e));
    cv.addEventListener('pointermove', (e) => this._move(e));
    cv.addEventListener('pointerup', (e) => this._up(e));
    cv.addEventListener('pointercancel', (e) => this._up(e, true));
    cv.addEventListener('lostpointercapture', () => { if (this.drag) this._up(null, true); });
  }
  _hit(wx, wy) {
    const st = this.h.st();
    if (st.tab !== '4') {
      const list = [this.probe, ...this.comps.slice().reverse()];
      const hr = Math.max(CR + 6, 24 / (this.sc || 1));
      for (const c of list) { const [x, y] = this.compXY(c); if (Math.hypot(wx - x, wy - y) < hr) return { type: 'comp', c, ox: wx - x, oy: wy - y }; }
    }
    for (const which of ['red', 'blk']) { const [x, y] = this.clipNow(which); if (Math.hypot(wx - x, wy - y) < 20) return { type: 'clip', which }; }
    if (Math.hypot(wx - KNOB.x, wy - KNOB.y) < KNOB.r + 10) return { type: 'knob', y0: wy, x0: wx, v0: st.V };
    if (wx > SW.x - 4 && wx < SW.x + SW.w + 4 && wy > SW.y - 40 && wy < SW.y + SW.h + 4) return { type: 'switch' };
    if (st.tab === '4') {
      const c = st.core ? CORE_IN : CORE_OUT;
      if (wx > c.x0 - 8 && wx < c.x1 + 8 && Math.abs(wy - c.y) < c.h / 2 + 14) return { type: 'core' };
    }
    return null;
  }
  _down(e) {
    const st = this.h.st();
    if (st.locked || this.drag) return;
    const [wx, wy] = this.toWorld(e);
    const h = this._hit(wx, wy);
    if (!h) return;
    e.preventDefault();
    try { this.cv.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    this.drag = { ...h, id: e.pointerId, sx: wx, sy: wy, x: wx - (h.ox || 0), y: wy - (h.oy || 0), moved: false };
    if (h.type === 'comp') { this.cv.classList.add('dragging'); this.h.onPick(h.c); }
    if (h.type === 'clip') { this.drag.x = wx; this.drag.y = wy; this.cv.classList.add('dragging'); this.h.onClipGrab(h.which); }
    this.dirty = true;
  }
  _move(e) {
    const d = this.drag;
    const [wx, wy] = this.toWorld(e);
    if (!d) { this.cv.style.cursor = this._hit(wx, wy) ? 'pointer' : 'default'; return; }
    if (e.pointerId !== d.id) return;
    if (Math.hypot(wx - d.sx, wy - d.sy) > 6) d.moved = true;
    if (d.type === 'comp') { d.x = clamp(wx - d.ox, 10, WW - 10); d.y = clamp(wy - d.oy, 10, WH - 10); this.dirty = true; }
    else if (d.type === 'clip') { if (this.h.st().on) { this._up(null, true); this.h.onClipBlocked(); return; } d.x = wx; d.y = wy; this.dirty = true; }
    else if (d.type === 'knob') {
      const v = clamp(Math.round(d.v0 + ((wx - d.x0) - (wy - d.y0)) / 14), 0, M.VMAX);
      if (v !== this.h.st().V) this.h.onVoltage(v);
    }
  }
  _up(e, cancel = false) {
    const d = this.drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    this.drag = null; this.cv.classList.remove('dragging');
    try { if (e) this.cv.releasePointerCapture(e.pointerId); } catch { /* 무시 */ }
    if (d.type === 'comp') this._dropComp(d.c, d.x, d.y, cancel);
    else if (d.type === 'clip') {
      const other = this.clipPos(d.which, -this.h.st().s);
      if (!cancel && Math.hypot(d.x - other[0], d.y - other[1]) < 34) this.h.onClipSwap();
      else this.h.onClipBack();
    } else if (d.type === 'switch' && !cancel && !d.moved) this.h.onSwitch();
    else if (d.type === 'core' && !cancel && !d.moved) this.h.onCore();
    this.dirty = true;
  }
  _dropComp(c, wx, wy, cancel) {
    if (cancel) { this.h.onPlaced(c, 'back'); return; }
    if (c.kind === 'probe') {
      if (this.onPlateW(wx, wy)) {
        const [x, y] = toCm(wx, wy), p = M.settleProbe(x, y);
        const pushed = Math.hypot(p.x - x, p.y - y) > 0.02;
        c.onPlate = true; c.x = p.x; c.y = p.y;
        this.h.onPlaced(c, pushed ? 'pushed' : 'probe');
      } else { c.onPlate = false; this.h.onPlaced(c, 'tray'); }
      return;
    }
    let best = -1, bd = 46;
    M.SLOTS.forEach((s, k) => {
      if (this.comps.some((o) => o !== c && o.slot === k)) return;
      const [x, y] = toW(s.x, s.y), dd = Math.hypot(wx - x, wy - y);
      if (dd < bd) { bd = dd; best = k; }
    });
    if (best >= 0) { c.slot = best; this.h.onPlaced(c, 'snap'); }
    else { const was = c.slot; c.slot = null; this.h.onPlaced(c, was != null || this.onPlateW(wx, wy) ? 'tray' : 'back'); }
  }
  /** 키보드: 통에 남은 다음 나침반을 비어 있는 첫 자리에 */
  placeNext() {
    const c = this.comps.find((o) => o.slot == null);
    const k = M.SLOTS.findIndex((_, k) => !this.comps.some((o) => o.slot === k));
    if (!c || k < 0) return false;
    c.slot = k; this.h.onPlaced(c, 'snap'); this.dirty = true; return true;
  }

  /* ───── 매 프레임 ───── */
  frame(dt, run) {
    const st = this.h.st();
    let anim = this.dirty || !!this.drag;
    if (run) {
      this.T += dt;
      // 바늘: 목표 방향으로 감쇠 회전(약 0.8초 안에 멈춤, 살짝 지나쳤다 돌아옴)
      const all = st.tab === '4' ? [] : [...this.comps, this.probe];
      for (const c of all) {
        const t = this.targetAng(c);
        let diff = t - c.ang; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const acc = 70 * diff - 9.5 * c.w;
        c.w += acc * dt; const da = c.w * dt; c.ang += da;
        if (Math.abs(diff) < 0.0008 && Math.abs(c.w) < 0.002) { c.ang = t; c.w = 0; }
        else anim = true;
        c.acc += Math.abs(da);
        if (c.acc > 10 * Math.PI / 180) { c.acc = 0; this.h.onNeedleTick(); }
      }
      if (this.swapAnim) {
        this.swapAnim.t += dt / 0.6; anim = true;
        if (this.swapAnim.t >= 1) { this.swapAnim = null; this.h.onSwapDone(); }
      }
      // 철심 넣기/빼기
      const ct = st.core ? 1 : 0;
      if (Math.abs(this.coreAnim - ct) > 0.001) { this.coreAnim += clamp(ct - this.coreAnim, -dt / 0.5, dt / 0.5); anim = true; } else this.coreAnim = ct;
      // 클립
      for (const cl of this.clips) {
        if (cl.delay > 0) { cl.delay -= dt; anim = true; continue; }
        const tgt = cl.att ? FAN[cl.slotK] : DISH_SPOTS[cl.k];
        const k = 1 - Math.exp(-(cl.att ? 9 : 7) * dt);
        const nx = lerp(cl.x, tgt.x, k), ny = lerp(cl.y, tgt.y, k);
        if (Math.hypot(nx - tgt.x, ny - tgt.y) > 0.3) { cl.x = nx; cl.y = ny; cl.rot = lerp(cl.rot, tgt.rot, k); anim = true; }
        else { cl.x = tgt.x; cl.y = tgt.y; cl.rot = tgt.rot; }
      }
      if (this.I() > 0 && st.quality === 'high') { this.flowT += dt; if (this.T - this.lastDraw > 1 / 30) anim = true; }
      if (st.hot && st.quality === 'high' && this.T - this.lastDraw > 1 / 30) anim = true;
    }
    if (anim) { this.lastDraw = this.T; this.dirty = false; this.draw(); }
  }

  /** 붙은 클립 수 바꾸기 (늘면 하나씩 끌려오고, 0이면 모두 떨어짐) */
  setClips(n) {
    const att = this.clips.filter((c) => c.att).length;
    if (n > att) {
      let j = 0;
      for (const cl of this.clips) { if (j >= n - att) break; if (!cl.att) { cl.att = true; cl.slotK = att + j; cl.delay = j * 0.09; j++; } }
    } else if (n < att) {
      const list = this.clips.filter((c) => c.att).sort((a, b) => b.slotK - a.slotK);
      list.slice(0, att - n).forEach((cl, j) => { cl.att = false; cl.delay = j * 0.03; });
    }
    this.dirty = true;
  }
  snapClips(n) {   // 복원·초기화: 애니메이션 없이
    this.clips.forEach((cl, k) => { cl.att = k < n; cl.slotK = k; const t = cl.att ? FAN[k] : DISH_SPOTS[k]; cl.x = t.x; cl.y = t.y; cl.rot = t.rot; cl.delay = 0; });
    this.dirty = true;
  }

  /* ───── 그리기 ───── */
  draw() {
    const g = this.g, st = this.h.st(), hi = st.quality === 'high';
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // 책상
    const bg = g.createLinearGradient(0, 0, 0, this.ch);
    bg.addColorStop(0, '#e9dcc6'); bg.addColorStop(1, '#dccaae');
    g.fillStyle = bg; g.fillRect(0, 0, this.cw, this.ch);
    g.setTransform(this.dpr * this.sc, 0, 0, this.dpr * this.sc, this.dpr * this.ox, this.dpr * this.oy);
    if (hi) { g.globalAlpha = 0.07; g.strokeStyle = '#7a5a33'; g.lineWidth = 2; for (let y = 20; y < WH; y += 46) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + 8, 600, y - 8, WW, y + 4); g.stroke(); } g.globalAlpha = 1; }
    const I = this.I();
    this.wire = this.wirePaths();
    this._drawTray(st);
    this._drawPlate(st, hi);
    this._drawLeads(I);
    this._drawCoil(st, I, hi, 'under');
    if (st.tab === '4') this._drawCoreAndClips(st, hi, 'under');
    if (st.tab !== '4') {
      this._drawSlots(st);
      if (st.lines && I > 0) this._drawLines(st);
      const inside = this.probe.onPlate && Math.abs(this.probe.x) <= 6.6 && Math.abs(this.probe.y) <= 3;
      if (inside && !(this.drag && this.drag.c === this.probe)) this._drawCompass(this.probe, hi);
      this._drawCoil(st, I, hi, 'top', inside);
      for (const c of this.comps) if (!(this.drag && this.drag.c === c)) this._drawCompass(c, hi);
      if (!inside && !(this.drag && this.drag.c === this.probe)) this._drawCompass(this.probe, hi);
      if (st.lines && I > 0) this._drawNS(st);
    } else {
      this._drawCoil(st, I, hi, 'top', true);
      this._drawCoreAndClips(st, hi, 'top');
    }
    if (st.hot && I > 0) this._drawHeat(hi);
    this._drawSupply(st, I, hi);
    this._drawSwitch(st, hi);
    this._drawWires(st, I, hi);
    if (this.drag && this.drag.c) this._drawCompass(this.drag.c, hi, true);
    this._drawCompassRose();
  }

  _round(x, y, w, h, r) { const g = this.g; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
  _text(t, x, y, { size = 13, color = '#2b3340', align = 'center', weight = 700, base = 'middle', font } = {}) {
    const g = this.g; g.font = `${weight} ${size}px ${font || '"Noto Sans KR", "Malgun Gothic", sans-serif'}`;
    g.fillStyle = color; g.textAlign = align; g.textBaseline = base; g.fillText(t, x, y);
  }

  _drawTray(st) {
    const g = this.g;
    this._round(TRAY.x0, TRAY.y0, TRAY.x1 - TRAY.x0, TRAY.y1 - TRAY.y0, 16);
    g.fillStyle = 'rgba(120, 86, 50, .18)'; g.fill();
    g.strokeStyle = 'rgba(120, 86, 50, .35)'; g.lineWidth = 1.5; g.stroke();
    this._text(st.tab === '4' ? '철심 놓는 곳' : '나침반 통', TRAY.x0 + 12, TRAY.y0 + 14, { align: 'left', size: 13, color: '#6b4b26' });
    if (st.tab !== '4') {
      this._text('탐색 나침반', trayPos(6)[0], TRAY.y0 + 14, { size: 12.5, color: '#8a6200' });
      g.setLineDash([4, 4]); g.strokeStyle = 'rgba(120, 86, 50, .3)';
      g.beginPath(); g.moveTo(790, TRAY.y0 + 10); g.lineTo(790, TRAY.y1 - 10); g.stroke(); g.setLineDash([]);
    }
  }

  _drawPlate(st, hi) {
    const g = this.g, { x0, y0, x1, y1 } = PLATE;
    if (hi) { g.save(); g.shadowColor = 'rgba(60,40,20,.28)'; g.shadowBlur = 16; g.shadowOffsetY = 6; }
    this._round(x0, y0, x1 - x0, y1 - y0, 10);
    g.fillStyle = 'rgba(214, 236, 248, .78)'; g.fill();
    if (hi) g.restore();
    g.strokeStyle = 'rgba(120, 170, 200, .9)'; g.lineWidth = 2; g.stroke();
    if (hi) { // 아크릴 반사
      const rg = g.createLinearGradient(x0, y0, x0 + 260, y0 + 200);
      rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.fillStyle = rg; this._round(x0 + 3, y0 + 3, x1 - x0 - 6, y1 - y0 - 6, 8); g.fill();
    }
    this._text(st.tab === '4' ? '전자석 실험 장치' : '코일 실험 장치 (28 cm × 18 cm 판)', x0 + 12, y0 + 14, { align: 'left', size: 12.5, color: '#3c6680', weight: 600 });
  }

  _drawCompassRose() {
    const g = this.g, x = PLATE.x1 - 34, y = PLATE.y0 + 40;
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x, y, 26, 0, TAU); g.fill();
    g.strokeStyle = '#7b8794'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x - 5, y - 4); g.lineTo(x + 5, y - 4); g.closePath(); g.fill();
    this._text('북', x, y + 4, { size: 13, color: '#c0392b', weight: 800 });
    this._text('남', x, y + 18, { size: 9.5, color: '#64748b', weight: 600 });
    this._text('서', x - 17, y + 4, { size: 9.5, color: '#64748b', weight: 600 });
    this._text('동', x + 17, y + 4, { size: 9.5, color: '#64748b', weight: 600 });
  }

  _drawSlots(st) {
    const g = this.g;
    M.SLOTS.forEach((s, k) => {
      const [x, y] = toW(s.x, s.y);
      const filled = this.comps.some((c) => c.slot === k);
      g.setLineDash([5, 5]); g.lineWidth = 2; g.strokeStyle = filled ? 'rgba(60,90,120,.25)' : 'rgba(40,80,120,.7)';
      g.beginPath(); g.arc(x, y, CR + 4, 0, TAU); g.stroke(); g.setLineDash([]);
      const ly = s.y === 0 ? y + CR + 16 : s.y > 0 ? y - CR - 13 : y + CR + 14;
      this._text(s.name, x, ly, { size: 12.5, color: '#2c4f69', weight: 700 });
    });
  }

  _drawLeads(I) {   // 판 아래 코일 끝 도선(흐리게)
    const g = this.g;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const L of [LEAD1, LEAD2]) {
      g.strokeStyle = 'rgba(176, 104, 52, .55)'; g.lineWidth = 4;
      g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
    for (const [T, lbl] of [[T1, '코일 왼쪽 끝'], [T2, '코일 오른쪽 끝']]) {
      g.fillStyle = '#5b636e'; g.beginPath(); g.arc(T[0], T[1], 7, 0, TAU); g.fill();
      g.fillStyle = '#c8ced6'; g.beginPath(); g.arc(T[0], T[1], 3, 0, TAU); g.fill();
      this._text(lbl, T[0] + 24, T[1] + (lbl.includes('왼쪽') ? -3 : 3), { align: 'left', size: 11.5, color: '#4b5563', weight: 600 });
    }
  }

  _drawCoil(st, I, hi, layer, see = false) {
    const g = this.g, top = OY - 50, bot = OY + 50;
    g.lineCap = 'round';
    if (layer === 'under') {
      // 판 아래쪽 반 바퀴(흐리게) + 판을 지나는 구멍
      g.strokeStyle = 'rgba(160, 92, 40, .35)'; g.lineWidth = 6;
      for (let i = 0; i < 8; i++) {
        const xa = XS[i] - SLANT, xb = (i ? XS[i - 1] : XS[0] - 30) + SLANT;
        g.beginPath(); g.moveTo(xa, top); g.lineTo(i ? xb : XS[0] - SLANT - 10, bot); g.stroke();
      }
      g.beginPath(); g.moveTo(XS[7] + SLANT + 10, bot); g.lineTo(XS[7] + SLANT, bot); g.stroke();
      g.fillStyle = 'rgba(40, 50, 60, .55)';
      for (const x of XS) for (const [dx, y] of [[SLANT, bot], [-SLANT, top]]) { g.beginPath(); g.ellipse(x + dx, y, 6, 3.4, 0, 0, TAU); g.fill(); }
      return;
    }
    // 판 위쪽 반 바퀴(보이는 도선): 남쪽(아래)에서 북쪽(위)으로
    g.globalAlpha = see ? 0.82 : 1;
    for (let i = 0; i < 8; i++) {
      const xs = XS[i] + SLANT, xn = XS[i] - SLANT;
      if (hi) { g.strokeStyle = 'rgba(60,30,10,.25)'; g.lineWidth = 10; g.beginPath(); g.moveTo(xs + 3, bot + 3); g.quadraticCurveTo(XS[i] + 3, OY + 3, xn + 3, top + 3); g.stroke(); }
      const gr = g.createLinearGradient(XS[i] - 6, 0, XS[i] + 6, 0);
      gr.addColorStop(0, '#9a4f1c'); gr.addColorStop(0.45, '#f2a465'); gr.addColorStop(1, '#a3561f');
      g.strokeStyle = hi ? gr : '#c97a3c'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(xs, bot); g.quadraticCurveTo(XS[i], OY, xn, top); g.stroke();
    }
    g.globalAlpha = 1;
    // 전류 방향 빨간 화살표 2개(고리 가운데) — s=+1이면 북쪽(위)으로
    const s = st.s;
    for (const i of [2, 5]) {
      const x = XS[i] + (i === 2 ? -0 : 0), y = OY;
      g.save(); g.translate(x, y); if (s < 0) g.rotate(Math.PI);
      g.globalAlpha = I > 0 ? 1 : 0.35;
      g.fillStyle = '#e02424'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, -20); g.lineTo(-8, -6); g.lineTo(-3, -6); g.lineTo(-3, 16); g.lineTo(3, 16); g.lineTo(3, -6); g.lineTo(8, -6); g.closePath();
      g.fill(); g.stroke();
      g.restore();
    }
    if (st.tab !== '4') this._text(I > 0 ? '전류' : '', XS[3] + 13, OY - 62, { size: 12, color: '#c81e1e', weight: 800 });
  }

  _drawLines(st) {
    const g = this.g, lines = this.fieldLines(st.s);
    g.strokeStyle = 'rgba(30, 160, 80, .85)'; g.lineWidth = 2; g.lineJoin = 'round';
    for (const L of lines) {
      const P = L.pts.map(([x, y]) => toW(x, y));
      g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      // 화살표 (자기장 방향)
      const total = plen(P), step = 64;
      g.fillStyle = 'rgba(20, 140, 65, .95)';
      for (let d = step * 0.5; d < total - 8; d += step) {
        const p = atLen(P, d);
        g.save(); g.translate(p.x, p.y); g.rotate(p.a);
        g.beginPath(); g.moveTo(6, 0); g.lineTo(-5, -5); g.lineTo(-5, 5); g.closePath(); g.fill();
        g.restore();
      }
    }
  }
  _drawNS(st) {
    // 자기력선이 나오는 끝 'N', 들어가는 끝 'S' — 코일 속 B_c가 서쪽(s=+1)이면 왼쪽 끝이 N
    const leftN = st.s > 0;
    for (const [x, lbl] of [[OX - 7.1 * PX, leftN ? 'N' : 'S'], [OX + 7.1 * PX, leftN ? 'S' : 'N']]) {
      const g = this.g, y = OY - 70;
      g.globalAlpha = 0.85;
      g.fillStyle = lbl === 'N' ? '#e04a3b' : '#3b7be0';
      this._round(x - 13, y - 12, 26, 24, 7); g.fill();
      g.globalAlpha = 1;
      this._text(lbl, x, y + 1, { size: 15, color: '#fff', weight: 800 });
    }
  }

  _drawCompass(c, hi, lifted = false) {
    const g = this.g, [x, y] = this.compXY(c), probe = c.kind === 'probe';
    const r = CR;
    if (hi) { g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = lifted ? 14 : 5; g.shadowOffsetY = lifted ? 7 : 2; }
    g.fillStyle = probe ? '#f5c518' : '#5f6b78';
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (hi) g.restore();
    g.fillStyle = '#fbfcfd'; g.beginPath(); g.arc(x, y, r - 4, 0, TAU); g.fill();
    g.strokeStyle = '#a9b3bf'; g.lineWidth = 1;
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; g.beginPath(); g.moveTo(x + Math.sin(a) * (r - 5), y - Math.cos(a) * (r - 5)); g.lineTo(x + Math.sin(a) * (r - (k % 2 ? 7 : 9)), y - Math.cos(a) * (r - (k % 2 ? 7 : 9))); g.stroke(); }
    // 바늘: N극 빨강, S극 파랑 — ang = 북쪽에서 시계 방향
    g.save(); g.translate(x, y); g.rotate(c.ang);
    const L = r - 6;
    g.fillStyle = '#e02e24'; g.beginPath(); g.moveTo(0, -L); g.lineTo(-4.5, 0); g.lineTo(4.5, 0); g.closePath(); g.fill();
    g.fillStyle = '#2d6fd6'; g.beginPath(); g.moveTo(0, L); g.lineTo(-4.5, 0); g.lineTo(4.5, 0); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = '#39424e'; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill();
    if (hi) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - 7, y - 9, 9, 5, -0.6, 0, TAU); g.fill(); }
  }

  _drawSupply(st, I, hi) {
    const g = this.g, { x, y, w, h } = SUP;
    if (hi) { g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 6; }
    this._round(x, y, w, h, 14); g.fillStyle = '#2b2f36'; g.fill();
    if (hi) g.restore();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#3a3f48'); gr.addColorStop(1, '#22262c');
    this._round(x + 4, y + 4, w - 8, h - 8, 11); g.fillStyle = gr; g.fill();
    this._text('직류 전원 장치', x + 16, y + 20, { align: 'left', size: 13, color: '#d6dbe2' });
    // 표시창
    this._round(x + 14, y + 34, 156, 86, 8); g.fillStyle = '#0d1a12'; g.fill();
    g.strokeStyle = '#4b5563'; g.lineWidth = 2; g.stroke();
    const mono = '"DejaVu Sans Mono", "Consolas", monospace';
    this._text(`${st.V.toFixed(1)} V`, x + 160, y + 58, { align: 'right', size: 24, color: '#7cf29c', weight: 700, font: mono });
    this._text(`${I.toFixed(2)} A`, x + 160, y + 96, { align: 'right', size: 24, color: I > 0 ? '#ffd166' : '#5c7a66', weight: 700, font: mono });
    this._text('전압', x + 24, y + 58, { align: 'left', size: 11.5, color: '#7d9b86', weight: 600 });
    this._text('전류', x + 24, y + 96, { align: 'left', size: 11.5, color: '#7d9b86', weight: 600 });
    // 전압 손잡이
    const a = (-135 + (st.V / M.VMAX) * 270) * Math.PI / 180;
    g.strokeStyle = '#59616d'; g.lineWidth = 3; g.beginPath(); g.arc(KNOB.x, KNOB.y, KNOB.r + 6, (-225) * Math.PI / 180, 45 * Math.PI / 180); g.stroke();
    g.strokeStyle = '#7cf29c'; g.beginPath(); g.arc(KNOB.x, KNOB.y, KNOB.r + 6, -225 * Math.PI / 180, a - Math.PI / 2); g.stroke();
    const kg = g.createRadialGradient(KNOB.x - 8, KNOB.y - 10, 4, KNOB.x, KNOB.y, KNOB.r);
    kg.addColorStop(0, '#d9dde3'); kg.addColorStop(1, '#7b828c');
    g.fillStyle = hi ? kg : '#a3a9b1'; g.beginPath(); g.arc(KNOB.x, KNOB.y, KNOB.r, 0, TAU); g.fill();
    g.strokeStyle = '#1f2937'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(KNOB.x + Math.sin(a) * 8, KNOB.y - Math.cos(a) * 8); g.lineTo(KNOB.x + Math.sin(a) * (KNOB.r - 5), KNOB.y - Math.cos(a) * (KNOB.r - 5)); g.stroke();
    this._text('전압 손잡이', KNOB.x, KNOB.y + KNOB.r + 18, { size: 11.5, color: '#c3c9d1', weight: 600 });
    // 단자
    for (const [T, lbl, col] of [[T_NEG, '(−)단자', '#111827'], [T_POS, '(+)단자', '#d42a20']]) {
      this._text(lbl, T[0], T[1] - 23, { size: 12.5, color: '#e5e7eb' });
      g.fillStyle = col; g.beginPath(); g.arc(T[0], T[1], 12, 0, TAU); g.fill();
      g.strokeStyle = '#9ca3af'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(T[0], T[1], 4, 0, TAU); g.fill();
    }
  }

  _drawSwitch(st, hi) {
    const g = this.g, { x, y, w, h, a, b } = SW;
    if (hi) { g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 8; g.shadowOffsetY = 3; }
    this._round(x, y, w, h, 12); g.fillStyle = '#fbfaf7'; g.fill();
    if (hi) g.restore();
    g.strokeStyle = '#cfc8bb'; g.lineWidth = 1.5; g.stroke();
    // 받이 집게
    g.fillStyle = '#8b949e'; this._round(a[0] - 9, a[1] - 9, 18, 18, 4); g.fill();
    g.fillStyle = '#8b949e'; g.beginPath(); g.arc(b[0], b[1], 9, 0, TAU); g.fill();
    // 칼날
    const on = st.on, ang = on ? 0 : -0.55;
    const L = b[0] - a[0];
    g.save(); g.translate(b[0], b[1]); g.rotate(-ang);
    g.strokeStyle = '#c7ccd3'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-L, 0); g.stroke();
    g.fillStyle = '#e11d48'; this._round(-L - 14, -9, 22, 18, 6); g.fill();
    g.restore();
    g.fillStyle = on ? '#22c55e' : '#94a3b8';
    if (on && hi) { g.save(); g.shadowColor = '#22c55e'; g.shadowBlur = 12; }
    g.beginPath(); g.arc(x + w / 2, y + h - 16, 6, 0, TAU); g.fill();
    if (on && hi) g.restore();
    this._text(on ? '스위치 닫힘' : '스위치 열림', x + w / 2 + 12, y + h - 16, { align: 'left', size: 12.5, color: on ? '#15803d' : '#64748b' });
  }

  _drawWires(st, I, hi) {
    const g = this.g, W = this.wire;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const stroke = (pts, col, wdt = 6) => {
      if (hi) { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = wdt + 2; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + 2, y + 3) : g.moveTo(x + 2, y + 3))); g.stroke(); }
      g.strokeStyle = col; g.lineWidth = wdt; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    };
    stroke(W.blk1, '#1f2329'); stroke(W.blk2, '#1f2329'); stroke(W.red, '#d42a20');
    // 집게 (전원 장치 쪽 + 코일 단자 쪽)
    const clip = (p, col, ang) => {
      g.save(); g.translate(p[0], p[1]); g.rotate(ang);
      g.fillStyle = col; this._round(-8, -14, 16, 22, 4); g.fill();
      g.fillStyle = '#c0c6cf'; g.fillRect(-6, -18, 12, 6);
      g.restore();
    };
    clip(this.clipNow('red'), '#b91c1c', -0.25); clip(this.clipNow('blk'), '#111827', 0.25);
    clip(T2, '#b91c1c', 0.9); clip(T1, '#111827', 0.6);
    // 전류 흐름(노란 화살표): (+)단자에서 나와 코일을 지나 (−)단자로
    if (I > 0) {
      const C = [...W.blk1, SW.b, ...W.blk2, ...LEAD1];
      const C2 = [...LEAD2.slice().reverse(), ...W.red.slice().reverse()];
      const dirSign = -st.s;          // 기본 연결이면 C 방향의 반대로 흐름
      const spd = 26 + 22 * Math.min(3, I);
      const ph = st.quality === 'high' ? (this.flowT * spd) % 46 : 10;
      for (const P of [C, C2]) {
        const total = plen(P);
        for (let d = ph; d < total; d += 46) {
          const dd = dirSign > 0 ? d : total - d;
          const p = atLen(P, dd);
          g.save(); g.translate(p.x, p.y); g.rotate(p.a + (dirSign > 0 ? 0 : Math.PI));
          g.fillStyle = '#ffd43b'; g.strokeStyle = 'rgba(80,60,0,.7)'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -4.5); g.lineTo(-1.5, 0); g.lineTo(-4, 4.5); g.closePath(); g.fill(); g.stroke();
          g.restore();
        }
      }
    }
  }

  _drawHeat(hi) {
    const g = this.g;
    g.save();
    g.fillStyle = 'rgba(255, 80, 40, .10)'; this._round(XS[0] - 22, OY - 66, XS[7] - XS[0] + 44, 132, 18); g.fill();
    if (hi) {
      g.strokeStyle = 'rgba(255, 90, 40, .45)'; g.lineWidth = 2;
      for (let k = 0; k < 5; k++) {
        const x0 = XS[0] + k * 52, ph = this.T * 3 + k;
        g.beginPath();
        for (let t = 0; t <= 1; t += 0.1) { const yy = OY - 60 - t * 34, xx = x0 + Math.sin(ph + t * 8) * 5; t ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
        g.stroke();
      }
    }
    g.restore();
  }

  _drawCoreAndClips(st, hi, layer) {
    const g = this.g, k = easeIO(clamp(this.coreAnim, 0, 1));
    // 철심: 밖(철심 놓는 곳) ↔ 안(코일 속)
    const x0 = lerp(CORE_OUT.x0, CORE_IN.x0, k), x1 = lerp(CORE_OUT.x1, CORE_IN.x1, k), y = lerp(CORE_OUT.y, CORE_IN.y, k);
    if (layer === 'under') {
      const gr = g.createLinearGradient(0, y - 15, 0, y + 15);
      gr.addColorStop(0, '#9aa3ad'); gr.addColorStop(0.45, '#e3e7ec'); gr.addColorStop(1, '#6b7480');
      if (hi) { g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 3; }
      this._round(x0, y - 15, x1 - x0, 30, 6); g.fillStyle = hi ? gr : '#b8bfc7'; g.fill();
      if (hi) g.restore();
      this._text('철심', x1 - 26, y, { size: 12.5, color: '#374151', weight: 800 });
      // 클립 접시
      g.fillStyle = '#f8fafc'; g.beginPath(); g.ellipse(DISH.x, DISH.y, DISH.r, DISH.r * 0.92, 0, 0, TAU); g.fill();
      g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.stroke();
      this._text('철 클립 접시', DISH.x, DISH.y + DISH.r + 13, { size: 12, color: '#475569' });
      return;
    }
    for (const cl of this.clips) {
      g.save(); g.translate(cl.x, cl.y); g.rotate(cl.rot);
      g.strokeStyle = CLIP_COLORS[cl.k]; g.lineWidth = 2.6;
      this._round(-11, -4.5, 22, 9, 4.5); g.stroke();
      this._round(-7, -2, 14, 4, 2); g.stroke();
      g.restore();
    }
  }
}
