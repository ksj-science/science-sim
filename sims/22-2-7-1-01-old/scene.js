// 22-2-7-1-01-old 마찰 전기 — 실험 장면(Canvas 2D): ① 문지르기 · ② 전기력(침핀 위 빨대 ㉠) · ③ 빗과 고양이 털
// 장면 좌표는 1000×640(가로·세로 비율 유지해 캔버스에 맞춤). 거리 d는 이 장면 좌표 기준.
import { qOf, forceMag, forceKind, STRAW_MAX } from './model.js';

export const WW = 1000, WH = 640;
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (c, t, l, dt) => c + (t - c) * (1 - Math.exp(-l * dt));

/* ① 문지르기 */
const S1 = { x0: 120, x1: 620, y: 452 };          // 문지르는 자리의 빨대(길이 500)
const RUB_LEN = 0.6 * (S1.x1 - S1.x0);             // 한 번 문지름 = 길이의 60 % 이상 한 방향
const FUR_RX = 78, FUR_RY = 44;
const FUR_ON_Y = S1.y - FUR_RY + 10;                // 빨대 위에 얹힌 털가죽 중심 y
const ZOOM = { x: 805, y: 200, r: 150 };
// 확대 창 원자 배치(확대 창 중심 기준): 털가죽(위) 6개, 빨대(아래) 6개, 빨대 쪽 남는 전자 자리 6개
const FUR_ATOMS = [[-95, -34], [-32, -34], [32, -34], [95, -34], [-58, -114], [58, -114]];
const STRAW_ATOMS = [[-95, 34], [-32, 34], [32, 34], [95, 34], [-58, 114], [58, 114]];
const ORBIT = 20;
const SLOTS = [[0, 72], [-64, 72], [64, 72], [0, 118], [-118, 74], [118, 74]];

/* ② 전기력: 받침대 침핀 P, 평면 원근 KZ, 빨대 반길이 L */
const P = { x: 380, y: 292 }, KZ = 0.45, L = 200;
const A_REST = { x: 300, y: 598 };                  // 받침대에 올리기 전 빨대 ㉠ 자리(실험대 위)
const HOME = { B: { x: 680, y: 474 }, F: { x: 700, y: 572 } };   // 손 자리(물체 앞끝 위치)
const APPROACH = { x: 0.55, z: 0.835 };             // 거리 슬라이더로 가까이 할 때 방향(평면)
export const PX_PER_CM = 19;                        // 빨대 길이 400 ≈ 21 cm
// 회전: I·α = τ − c·ω − 마찰, 정지 마찰 TS(침핀). K·(q₁q₂ = 9, d = 60)일 때 약 40°
const I_ROT = 60, C_ROT = 60, TS = 110, TK = 88;
// 기록표 자동 기록을 시작하는 거리: 대전이 많으면 100 px 밖에서부터 밀려나기 시작하므로 160 px로 넉넉히 둠
const WATCH_D = 160;

/* ③ 빗과 고양이 털 */
const CAT = { cx: 520, cy: 440, rx: 215, ry: 86, x0: 385, x1: 700 };
const BRUSH_LEN = 0.6 * (CAT.x1 - CAT.x0);
const COMB_HOME = { x: 800, y: 210 };
const COMB_W = 150, TEETH = 28;

const backY = (x) => { const u = (x - CAT.cx) / CAT.rx; return CAT.cy - CAT.ry * Math.sqrt(Math.max(0, 1 - u * u)); };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export class Scene {
  constructor(canvas, hooks) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.h = hooks;
    this.T = 0; this.dirty = true;
    this.flights = []; this.dots = []; this.sparks = []; this.arc = 0;
    this.drag = null; this.tw = null;
    this.m2 = { mounted: false, th: 0, w: 0, A: { ...A_REST }, obj: { B: { ...HOME.B }, F: { ...HOME.F } }, held: 'none', last: 'B', watch: null, force: null };
    this.reset1(); this.reset3();
    this.hair = { raise: 0, spread: 5 };
    this._bind();
  }

  /* ───── 크기·좌표 ───── */
  resize() {
    const r = this.cv.getBoundingClientRect();
    const dpr = this.h.st().quality === 'low' ? 1 : Math.min(2, window.devicePixelRatio || 1);
    this.cw = Math.max(1, r.width); this.ch = Math.max(1, r.height);
    this.cv.width = Math.round(this.cw * dpr); this.cv.height = Math.round(this.ch * dpr);
    this.dpr = dpr;
    this.s = Math.min(this.cw / WW, this.ch / WH);
    this.ox = (this.cw - WW * this.s) / 2; this.oy = (this.ch - WH * this.s) / 2;
    this.dirty = true;
  }
  toWorld(cx, cy) { const r = this.cv.getBoundingClientRect(); return { x: (cx - r.left - this.ox) / this.s, y: (cy - r.top - this.oy) / this.s }; }
  /** 장면 좌표 → 화면(client) 좌표 (힌트 위치) */
  toClient(x, y) { const r = this.cv.getBoundingClientRect(); return { x: r.left + this.ox + x * this.s, y: r.top + this.oy + y * this.s }; }

  /* ───── 초기화 ───── */
  reset1() { this.fur = { x: 370, y: 300 }; this.rub = { dir: 0, start: 0, acc: 0, on: false }; this.flights = []; this.dirty = true; }
  reset2() {
    const m = this.m2;
    m.th = 0; m.w = 0; m.held = 'none'; m.watch = null; m.force = null;
    m.obj.B = { ...HOME.B }; m.obj.F = { ...HOME.F };
    if (!m.mounted) m.A = { ...A_REST };
    this.dirty = true;
  }
  reset3() { this.comb = { ...COMB_HOME }; this.br = { dir: 0, start: 0, acc: 0, on: false }; this.dirty = true; }
  setMounted(on) { const m = this.m2; m.mounted = on; if (!on) m.A = { ...A_REST }; m.th = 0; m.w = 0; this.dirty = true; }
  goHome() { const m = this.m2; m.held = 'none'; m.watch = null; m.obj.B = { ...HOME.B }; m.obj.F = { ...HOME.F }; this.dirty = true; }
  straighten() { const m = this.m2; this.tw = { kind: 'th', from: m.th, to: Math.round(m.th / TAU) * TAU, t: 0, dur: 0.45 }; m.w = 0; m.watch = null; this.dirty = true; }

  /* ───── ② 평면 좌표 ───── */
  plane(p) { return { x: p.x - P.x, z: (p.y - P.y) / KZ }; }
  screen(x, z) { return { x: P.x + x, y: P.y + z * KZ }; }
  ends() { const m = this.m2, c = Math.cos(m.th), s = Math.sin(m.th); return [{ x: L * c, z: L * s }, { x: -L * c, z: -L * s }]; }
  /** 손에 든 물체 앞끝과 ㉠ 가까운 끝 사이 거리(장면 좌표) */
  nearDist(key) {
    const m = this.m2, k = key || (m.held !== 'none' ? m.held : m.last);
    if (!m.mounted) return null;
    const t = this.plane(m.obj[k]);
    return Math.min(...this.ends().map(e => Math.hypot(e.x - t.x, e.z - t.z)));
  }
  /** 거리 슬라이더: 물체를 ㉠ 끝(처음 방향 오른쪽 끝) 쪽 비스듬한 길을 따라 d만큼 떨어진 곳에 놓음 */
  setDistance(d) {
    const m = this.m2, k = m.held !== 'none' ? m.held : m.last;
    if (m.held !== k) { this.hold(k); }
    const p = this.screen(L + APPROACH.x * d, APPROACH.z * d);
    m.obj[k] = { x: p.x, y: p.y };
    this.dirty = true;
  }
  hold(k) {
    const m = this.m2;
    if (m.held !== k) { const other = k === 'B' ? 'F' : 'B'; m.obj[other] = { ...HOME[other] }; m.watch = null; }
    m.held = k; m.last = k;
    this.h.onHold && this.h.onHold(k);
  }
  angleDeg() { let a = Math.abs(this.m2.th / DEG) % 360; if (a > 180) a = 360 - a; return Math.round(a); }

  /* ───── 힌트용 화면 좌표 ───── */
  point(name) {
    const m = this.m2;
    switch (name) {
      case 'fur': return this.toClient(this.fur.x, this.fur.y);
      case 'strawMid': return this.toClient((S1.x0 + S1.x1) / 2, S1.y);
      case 'strawEnd': return this.toClient(S1.x1 - 60, S1.y);
      case 'strawStart': return this.toClient(S1.x0 + 60, S1.y);
      case 'zoom': return this.toClient(ZOOM.x, ZOOM.y);
      case 'A': return m.mounted ? this.toClient(P.x, P.y) : this.toClient(m.A.x, m.A.y);
      case 'pin': return this.toClient(P.x, P.y - 6);
      case 'Aend': { const e = this.ends()[0], p = this.screen(e.x, e.z); return this.toClient(p.x + 30, p.y + 22); }
      case 'B': { const o = m.obj.B; return this.toClient(o.x + 60, o.y + 9); }
      case 'F': { const o = m.obj.F; return this.toClient(o.x + 60, o.y); }
      case 'comb': return this.toClient(this.comb.x, this.comb.y + 10);
      case 'back0': return this.toClient(CAT.x0 + 20, backY(CAT.x0 + 20) - 20);
      case 'back1': return this.toClient(CAT.x1 - 30, backY(CAT.x1 - 30) - 20);
      case 'cat': return this.toClient(CAT.cx, CAT.cy - CAT.ry - 20);
      default: return null;
    }
  }

  /* ───── 입력 ───── */
  _bind() {
    const cv = this.cv;
    cv.addEventListener('pointerdown', (e) => this._down(e));
    cv.addEventListener('pointermove', (e) => this._move(e));
    const up = (e) => this._up(e);
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => this._key(e));
  }
  _blocked() { const st = this.h.st(); if (st.locked) return true; if (st.paused) { this.h.toast('일시정지 중이에요. ⏸ 단추(재생)를 누르면 조작할 수 있어요.'); return true; } return false; }
  _down(e) {
    if (this.h.st().locked) return;
    const w = this.toWorld(e.clientX, e.clientY), tab = this.h.st().tab;
    let hit = null;
    if (tab === '1') {
      if (Math.hypot((w.x - this.fur.x) / (FUR_RX + 24), (w.y - this.fur.y) / (FUR_RY + 24)) < 1) hit = { kind: 'fur', dx: w.x - this.fur.x, dy: w.y - this.fur.y };
      else if (w.y > 560 && w.y < 625 && w.x > 120 && w.x < 560) hit = { kind: 'swap' };
    } else if (tab === '2') {
      const m = this.m2;
      for (const k of [m.held === 'F' ? 'F' : 'B', m.held === 'F' ? 'B' : 'F']) {
        if (this._hitObj(k, w)) { hit = { kind: 'obj', k, dx: w.x - m.obj[k].x, dy: w.y - m.obj[k].y }; break; }
      }
      if (!hit) {
        if (m.mounted) {
          const [e0, e1] = this.ends().map(e => this.screen(e.x, e.z));
          if (segDist(w, e0, e1) < 30) { const pl = this.plane(w); hit = { kind: 'rotA', off: m.th - Math.atan2(pl.z, pl.x) }; }
        } else if (Math.abs(w.y - m.A.y) < 30 && Math.abs(w.x - m.A.x) < L + 20) hit = { kind: 'moveA', dx: w.x - m.A.x, dy: w.y - m.A.y };
      }
    } else if (tab === '3') {
      const c = this.comb;
      if (w.x > c.x - COMB_W / 2 - 24 && w.x < c.x + COMB_W / 2 + 24 && w.y > c.y - 60 && w.y < c.y + TEETH + 30) hit = { kind: 'comb', dx: w.x - c.x, dy: w.y - c.y };
    }
    if (!hit) return;
    if (this._blocked()) return;
    e.preventDefault();
    if (hit.kind === 'swap') { this.h.onSwap(); return; }
    this.drag = { ...hit, id: e.pointerId, lx: w.x, ly: w.y, lt: performance.now() };
    this.cv.setPointerCapture(e.pointerId); this.cv.classList.add('dragging');
    if (hit.kind === 'obj') this.hold(hit.k);
    if (hit.kind === 'rotA') { this.m2.watch = null; this.tw = null; }
    this.h.sfx.grab();
    this.dirty = true;
  }
  _hitObj(k, w) {
    const o = this.m2.obj[k];
    if (k === 'B') return segDist(w, o, { x: o.x + 200, y: o.y + 30 }) < 28 || Math.hypot(w.x - (o.x + 206), w.y - (o.y + 34)) < 40;
    return Math.hypot((w.x - (o.x + 70)) / 96, (w.y - o.y) / 66) < 1;
  }
  _move(e) {
    const d = this.drag; if (!d || d.id !== e.pointerId) return;
    if (this.h.st().locked || this.h.st().paused) { this._up(e); return; }
    const w = this.toWorld(e.clientX, e.clientY), now = performance.now();
    const dt = Math.max(1, now - d.lt) / 1000;
    if (d.kind === 'fur') this._moveFur(w.x - d.dx, w.y - d.dy, dt);
    else if (d.kind === 'obj') {
      const o = this.m2.obj[d.k];
      o.x = clamp(w.x - d.dx, 20, 840); o.y = clamp(w.y - d.dy, 60, 610);
      this.h.onHeldMove && this.h.onHeldMove();
    } else if (d.kind === 'rotA') {
      const pl = this.plane(w); const m = this.m2;
      let nt = Math.atan2(pl.z, pl.x) + d.off;
      while (nt - m.th > Math.PI) nt -= TAU; while (nt - m.th < -Math.PI) nt += TAU;
      m.th = nt; m.w = 0;
    } else if (d.kind === 'moveA') {
      const m = this.m2; m.A.x = clamp(w.x - d.dx, 220, 780); m.A.y = clamp(w.y - d.dy, 120, 600);
    } else if (d.kind === 'comb') this._moveComb(w.x - d.dx, w.y - d.dy, dt);
    d.lx = w.x; d.ly = w.y; d.lt = now;
    this.dirty = true;
  }
  _up(e) {
    const d = this.drag; if (!d || (e && d.id !== e.pointerId)) return;
    this.drag = null; this.cv.classList.remove('dragging');
    try { this.cv.releasePointerCapture(d.id); } catch { /* 무시 */ }
    const m = this.m2;
    if (d.kind === 'moveA') {
      if (Math.hypot(m.A.x - P.x, m.A.y - P.y) < 90) { m.mounted = true; m.th = 0; m.w = 0; this.h.onMount(); }
      else { this.h.bubble('빨대 ㉠의 가운데를 받침대 기둥 위 침핀에 가까이 놓아요', 2600); this.h.sfx.drop(); }
    } else if (d.kind === 'obj') {
      const o = m.obj[d.k];
      if (Math.hypot(o.x - HOME[d.k].x, o.y - HOME[d.k].y) < 36) { m.obj[d.k] = { ...HOME[d.k] }; m.held = 'none'; m.watch = null; }
      this.h.sfx.drop();
    } else if (d.kind === 'fur' || d.kind === 'comb') this.h.sfx.drop();
    this.rub.on = false; this.br.on = false;
    this.h.onHeldMove && this.h.onHeldMove();
    this.dirty = true;
  }
  _key(e) {
    const st = this.h.st();
    if (st.locked || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    if (this._blocked()) return;
    const right = e.key === 'ArrowRight', left = e.key === 'ArrowLeft';
    if (st.tab === '1' && (left || right)) {
      // 한 번 누름 = 한 문지름: 털가죽을 빨대 반대쪽 끝까지 밀어 줌
      const to = right ? S1.x1 - 10 : S1.x0 + 10;
      if (this.fur.y !== FUR_ON_Y || Math.abs(to - this.fur.x) < RUB_LEN) { this.fur.y = FUR_ON_Y; this.fur.x = right ? S1.x0 + 10 : S1.x1 - 10; }
      this.tw = { kind: 'fur', from: this.fur.x, to, t: 0, dur: 0.28 }; this.h.sfx.rub(0.8); this.h.onRub();
    } else if (st.tab === '3' && (left || right)) {
      const to = right ? CAT.x1 - 10 : CAT.x0 + 10, onBack = Math.abs(this.comb.y - (backY(clamp(this.comb.x, CAT.x0, CAT.x1)) - TEETH + 4)) < 1;
      if (!onBack || Math.abs(to - this.comb.x) < BRUSH_LEN) { this.comb.x = right ? CAT.x0 + 10 : CAT.x1 - 10; this.comb.y = backY(this.comb.x) - TEETH + 4; }
      this.tw = { kind: 'comb', from: this.comb.x, to, t: 0, dur: 0.3 }; this.h.sfx.brush(0.8); this.h.onBrush();
    } else if (st.tab === '2') {
      const m = this.m2, k = m.held !== 'none' ? m.held : m.last;
      this.hold(k);
      const o = m.obj[k], step = 12;
      if (left) o.x -= step; if (right) o.x += step; if (e.key === 'ArrowUp') o.y -= step; if (e.key === 'ArrowDown') o.y += step;
      o.x = clamp(o.x, 20, 840); o.y = clamp(o.y, 60, 610);
      this.h.onHeldMove && this.h.onHeldMove();
    }
    this.dirty = true;
  }

  /* ① 털가죽 끌기 → 문지름 판정 */
  _moveFur(nx, ny, dt) {
    const f = this.fur, r = this.rub;
    const onStraw = ny > S1.y - 150 && ny < S1.y + 30 && nx > S1.x0 - 70 && nx < S1.x1 + 70;
    if (onStraw) { ny = FUR_ON_Y; nx = clamp(nx, S1.x0 - 30, S1.x1 + 30); }
    else { nx = clamp(nx, 60, 940); ny = clamp(ny, 60, 600); }
    if (onStraw && r.on) {
      const dx = nx - f.x;
      if (Math.abs(dx) > 0.5) {
        const dir = Math.sign(dx);
        if (dir !== r.dir) { r.dir = dir; r.start = f.x; }
        r.acc += Math.abs(dx);
        if (r.acc > 42) { r.acc = 0; this.h.sfx.rub(clamp(Math.abs(dx) / dt / 1200, 0.2, 1)); }
        if (Math.abs(nx - r.start) >= RUB_LEN) { r.start = nx; this.h.onRub(); }
      }
    } else if (onStraw) { r.dir = 0; r.start = nx; }
    r.on = onStraw;
    f.x = nx; f.y = ny;
  }
  /* ③ 빗 끌기 → 빗질 판정 */
  _moveComb(nx, ny, dt) {
    const c = this.comb, r = this.br;
    const bx = clamp(nx, CAT.x0, CAT.x1 + 20), by = backY(clamp(bx, CAT.x0, CAT.x1));
    const onBack = nx > CAT.x0 - 50 && nx < CAT.x1 + 50 && ny + TEETH > by - 70 && ny + TEETH < by + 50;
    if (onBack) { nx = bx; ny = backY(clamp(nx, CAT.x0, CAT.x1)) - TEETH + 4; }
    else { nx = clamp(nx, 80, 930); ny = clamp(ny, 70, 560); }
    if (onBack && r.on) {
      const dx = nx - c.x;
      if (Math.abs(dx) > 0.5) {
        const dir = Math.sign(dx);
        if (dir !== r.dir) { r.dir = dir; r.start = c.x; }
        r.acc += Math.abs(dx);
        if (r.acc > 40) { r.acc = 0; this.h.sfx.brush(clamp(Math.abs(dx) / dt / 1200, 0.2, 1)); }
        if (Math.abs(nx - r.start) >= BRUSH_LEN) { r.start = nx; this.h.onBrush(); }
      }
    } else if (onBack) { r.dir = 0; r.start = nx; }
    r.on = onBack;
    c.x = nx; c.y = ny;
  }

  /* ───── 효과 ───── */
  /** 확대 창: 전자 하나가 털가죽 원자에서 빨대 쪽 자리로 건너감 */
  flyElectron() {
    const C = this.h.C(), st = this.h.st();
    const qS = -qOf(C[st.strawSel]), qF = qOf(C.fur);
    const src = qF - 1 < FUR_ATOMS.length ? FUR_ATOMS[qF - 1] : [rnd(qF) * 120 - 60, -150];
    const slot = clamp(qS - 1, 0, SLOTS.length - 1);
    this.flights.push({ t: 0, from: [src[0] + ORBIT, src[1]], to: SLOTS[slot], slot });
    this.arc = 1.4;
    this.dirty = true;
  }
  /** 전하 빠짐: 물체 둘레에서 작은 점들이 공기 중으로 흩어짐 */
  leakDots(key) {
    const st = this.h.st(); let p = null;
    if (st.tab === '1') p = key === 'fur' ? this.fur : key === st.strawSel ? { x: (S1.x0 + S1.x1) / 2, y: S1.y } : key === 'A' || key === 'B' ? { x: 340, y: 592 } : null;
    else if (st.tab === '2') { const m = this.m2; p = key === 'A' ? (m.mounted ? P : m.A) : key === 'B' ? { x: m.obj.B.x + 80, y: m.obj.B.y + 12 } : key === 'fur' ? { x: m.obj.F.x + 70, y: m.obj.F.y } : null; }
    else if (st.tab === '3') p = key === 'comb' ? { x: this.comb.x, y: this.comb.y + 10 } : key === 'cat' ? { x: CAT.cx, y: CAT.cy - CAT.ry } : null;
    if (!p) return;
    for (let i = 0; i < 7; i++) this.dots.push({ x: p.x + (Math.random() - 0.5) * 120, y: p.y + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 40, t: 0, neg: key !== 'fur' && key !== 'cat' });
    this.dirty = true;
  }
  sparkle() {
    const c = this.comb;
    for (let i = 0; i < 6; i++) this.sparks.push({ x: c.x + (Math.random() - 0.5) * COMB_W, y: c.y + TEETH + 6 + Math.random() * 14, t: 0, a: Math.random() * TAU });
    this.dirty = true;
  }

  /* ───── 한 프레임 ───── */
  frame(dt, run) {
    const st = this.h.st();
    if (run) {
      this.T += dt;
      if (this.tw) this._tween(dt);
      if (this.flights.length) { for (const f of this.flights) f.t += dt / 0.55; this.flights = this.flights.filter(f => f.t < 1); this.dirty = true; }
      if (this.arc > 0) { this.arc -= dt; this.dirty = true; }
      if (this.dots.length) { for (const d of this.dots) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; } this.dots = this.dots.filter(d => d.t < 1.3); this.dirty = true; }
      if (this.sparks.length) { for (const s of this.sparks) s.t += dt; this.sparks = this.sparks.filter(s => s.t < 0.45); this.dirty = true; }
      if (st.tab === '2') this._physics(dt);
      if (st.tab === '3') {
        const C = this.h.C(), q = Math.max(0, qOf(C.cat));
        const tr = Math.min(1, q / 6), ts = Math.min(40, 5 + 4 * q);
        if (Math.abs(this.hair.raise - tr) > 0.002 || Math.abs(this.hair.spread - ts) > 0.05) {
          this.hair.raise = damp(this.hair.raise, tr, 5, dt); this.hair.spread = damp(this.hair.spread, ts, 5, dt); this.dirty = true;
        }
      }
      if (st.tab === '1' && st.zoomOn && st.quality === 'high') this.dirty = true;   // 전자 떨림
    }
    if (this.dirty) { this.dirty = false; this.draw(); }
  }
  _tween(dt) {
    const w = this.tw; w.t += dt / w.dur; const k = w.t >= 1 ? 1 : 1 - Math.pow(1 - w.t, 3);
    const v = w.from + (w.to - w.from) * k;
    if (w.kind === 'fur') this.fur.x = v;
    else if (w.kind === 'comb') { this.comb.x = v; this.comb.y = backY(clamp(v, CAT.x0, CAT.x1)) - TEETH + 4; }
    else if (w.kind === 'th') { this.m2.th = v; this.m2.w = 0; }
    if (w.t >= 1) { this.tw = null; if (w.kind === 'th') this.h.onHeldMove && this.h.onHeldMove(); }
    this.dirty = true;
  }

  /** ② 빨대 ㉠의 회전: 전기력의 회전 성분 × 팔 길이 → 각가속도, 감쇠·침핀 마찰 */
  _physics(dt) {
    const m = this.m2, C = this.h.C();
    m.force = null;
    if (!m.mounted) return;
    const k = m.held;
    const dragA = this.drag && this.drag.kind === 'rotA';
    let tau = 0;
    if (k !== 'none') {
      const qA = qOf(C.A), qO = k === 'B' ? qOf(C.B) : qOf(C.fur), kind = forceKind(qA, qO);
      const t = this.plane(m.obj[k]);
      let best = null;
      for (const e of this.ends()) {
        const dx = e.x - t.x, dz = e.z - t.z, d = Math.max(1, Math.hypot(dx, dz));
        const F = forceMag(qA, qO, d), sgn = kind === 'repel' ? 1 : -1;
        const fx = sgn * F * dx / d, fz = sgn * F * dz / d;
        tau += e.x * fz - e.z * fx;
        if (!best || d < best.d) best = { d, F, fx, fz, e, kind };
      }
      m.force = best;
      this._watch(best, k, dt, dragA);
    }
    if (dragA || (this.tw && this.tw.kind === 'th')) return;
    if (Math.abs(m.w) < 0.05 && Math.abs(tau) < TS) { if (m.w !== 0) { m.w = 0; this.dirty = true; } return; }
    let a = (tau - C_ROT * m.w) / I_ROT;
    if (m.w !== 0) a -= TK * Math.sign(m.w) / I_ROT;
    const w0 = m.w; m.w += a * dt;
    if (w0 !== 0 && Math.sign(w0) !== Math.sign(m.w) && Math.abs(tau) < TS) m.w = 0;
    m.th += m.w * dt;
    // 끌려와 끝이 물체에 닿으면 그 자리에서 멈춤(전하는 옮기지 않음)
    const f = m.force;
    if (f && (f.kind === 'attract' || f.kind === 'weak')) {
      const t = this.plane(m.obj[k]), d = Math.min(...this.ends().map(e => Math.hypot(e.x - t.x, e.z - t.z)));
      if (d < 16) { m.th -= m.w * dt; m.w = 0; }
    }
    if (m.w !== 0) { this.dirty = true; this.h.onRotate && this.h.onRotate(); }
  }
  /** 기록표 자동 기록: 물체 앞끝이 ㉠ 끝에서 WATCH_D(160) 안, |Δθ| ≥ 10°이면 1초 동안 최대 각도와 방향을 기록 */
  _watch(f, k, dt, dragA) {
    const m = this.m2;
    if (dragA) { m.watch = null; return; }
    let w = m.watch;
    if (w && w.k !== k) w = m.watch = null;
    if (!w) {
      if (f.d < WATCH_D) {
        m.watch = w = { k, th0: m.th, d0: f.d, max: 0, trig: -1, done: false, t: 0, kind: f.kind };
        if (f.kind === 'weak') this.h.onWeak();
        if (f.kind === 'none') this.h.bubble('㉠이 움직이지 않네요. 계기판에서 두 물체의 전하를 확인해 봐요.', 3200);
      }
      return;
    }
    const dd = Math.abs(m.th - w.th0) / DEG;
    // 물체를 도로 멀리 가져가면 취소. ㉠이 밀려나 멀어지는 중(돈 각 5° 이상)이면 1초 동안 계속 잼
    if (f.d > WATCH_D + 15 && (w.done || (w.trig < 0 && dd < 5))) { m.watch = null; return; }
    if (w.done) return;
    w.t += dt;
    w.max = Math.max(w.max, dd);
    if (w.trig < 0) {
      if (dd >= 10 && (w.kind === 'repel' || w.kind === 'attract')) w.trig = 0;
      else if (w.t > 1.6 && f.d < 34 && (w.kind === 'repel' || w.kind === 'attract')) { w.done = true; this.h.bubble('너무 가까워요. 조금 떨어진 곳에서 천천히 가까이 해 봐요.', 3000); }
      else if (w.t > 2.5) w.done = true;
    } else {
      w.trig += dt;
      if (w.trig >= 1) { w.done = true; this.h.onObserve(k, f.d > w.d0 ? 'repel' : 'attract', Math.round(w.max)); }
    }
  }

  /* ═════════════ 그리기 ═════════════ */
  draw() {
    const g = this.g, st = this.h.st();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.cw, this.ch);
    g.save();
    g.translate(this.ox, this.oy); g.scale(this.s, this.s);
    const ext = { x0: -this.ox / this.s, y0: -this.oy / this.s, x1: (this.cw - this.ox) / this.s, y1: (this.ch - this.oy) / this.s };
    if (st.tab === '1') this._draw1(g, st, ext);
    else if (st.tab === '2') this._draw2(g, st, ext);
    else this._draw3(g, st, ext);
    // 전하 빠짐 점
    for (const d of this.dots) {
      g.globalAlpha = Math.max(0, 1 - d.t / 1.3);
      g.fillStyle = d.neg ? '#2f6fd6' : '#d9412f';
      g.beginPath(); g.arc(d.x, d.y, 3.2, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    if (st.humid) {   // 습한 날: 공기 중 물방울 느낌
      g.fillStyle = 'rgba(120,180,230,0.10)'; g.fillRect(ext.x0, ext.y0, ext.x1 - ext.x0, ext.y1 - ext.y0);
      g.fillStyle = 'rgba(90,150,210,0.35)';
      for (let i = 0; i < 26; i++) { const x = ext.x0 + rnd(i) * (ext.x1 - ext.x0), y = ext.y0 + ((rnd(i + 50) * (ext.y1 - ext.y0) + this.T * 12 * (0.5 + rnd(i + 9))) % (ext.y1 - ext.y0)); g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
      if (st.paused === false) this.dirty = true;
    }
    g.restore();
  }

  _room(g, ext, tableY, wall = '#f6f1e7', table = '#d9b98f') {
    const gw = g.createLinearGradient(0, ext.y0, 0, tableY);
    gw.addColorStop(0, '#fbf8f2'); gw.addColorStop(1, wall);
    g.fillStyle = gw; g.fillRect(ext.x0, ext.y0, ext.x1 - ext.x0, tableY - ext.y0);
    const gt = g.createLinearGradient(0, tableY, 0, ext.y1);
    gt.addColorStop(0, table); gt.addColorStop(1, '#c59f72');
    g.fillStyle = gt; g.fillRect(ext.x0, tableY, ext.x1 - ext.x0, ext.y1 - tableY);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(ext.x0, tableY, ext.x1 - ext.x0, 3);
  }

  /* ① 문지르기 */
  _draw1(g, st, ext) {
    const C = this.h.C(), sel = st.strawSel, other = sel === 'A' ? 'B' : 'A';
    this._room(g, ext, 500);
    // 받침(집게) 두 개 + 문지르는 자리 빨대
    for (const x of [S1.x0 - 6, S1.x1 + 6]) clampStand(g, x, S1.y);
    drawStraw(g, { x: S1.x0, y: S1.y }, { x: S1.x1, y: S1.y }, sel === 'A' ? '#7cc4f0' : '#f5a3c4', 16);
    label(g, sel === 'A' ? '빨대 ㉠' : '빨대 ㉡', S1.x0 + 4, S1.y + 34, '#33404f', 18, 'left');
    if (st.showCharge) strawCharges(g, { x: S1.x0 + 10, y: S1.y }, { x: S1.x1 - 10, y: S1.y }, C[sel], 1);
    // 다른 빨대(받침 위에 쉬는 중) — 누르면 바꿈
    g.save();
    g.fillStyle = 'rgba(0,0,0,.08)'; roundRect(g, 120, 566, 440, 52, 12); g.fill();
    drawStraw(g, { x: 150, y: 590 }, { x: 470, y: 590 }, other === 'A' ? '#7cc4f0' : '#f5a3c4', 11);
    label(g, `${other === 'A' ? '빨대 ㉠' : '빨대 ㉡'} (누르면 바꿔요)`, 484, 596, '#4b5565', 15, 'left');
    const qo = qOf(C[other]);
    if (qo !== 0) badge(g, 160, 572, qo);
    g.restore();
    // 확대 창 안내선
    if (st.zoomOn) {
      const cx = clamp(this.fur.x, S1.x0, S1.x1);
      g.save(); g.strokeStyle = 'rgba(91,63,196,.45)'; g.setLineDash([6, 6]); g.lineWidth = 2;
      g.beginPath(); g.moveTo(cx, S1.y - 6); g.lineTo(ZOOM.x - ZOOM.r * 0.92, ZOOM.y + ZOOM.r * 0.4);
      g.moveTo(cx, S1.y - 6); g.lineTo(ZOOM.x - ZOOM.r * 0.3, ZOOM.y + ZOOM.r * 0.95); g.stroke();
      g.setLineDash([]); g.fillStyle = 'rgba(91,63,196,.25)'; g.beginPath(); g.arc(cx, S1.y - 6, 9, 0, TAU); g.fill();
      g.restore();
    }
    // 털가죽(손에 든)
    drawFur(g, this.fur.x, this.fur.y, 1, this.T);
    if (st.showCharge) furCharges(g, this.fur.x, this.fur.y, C.fur);
    hand(g, this.fur.x + 8, this.fur.y - FUR_RY - 2);
    if (!this.rub.on && this.fur.y !== FUR_ON_Y) label(g, '털가죽', this.fur.x, this.fur.y - FUR_RY - 40, '#5a3d1f', 17);
    if (st.zoomOn) this._zoom(g, st, C);
  }

  _zoom(g, st, C) {
    const Z = ZOOM, sel = st.strawSel;
    const qS = Math.max(0, -qOf(C[sel])), qF = Math.max(0, qOf(C.fur));
    const furMissing = Math.min(FUR_ATOMS.length, qF);
    const inflight = new Set(this.flights.map(f => f.slot));
    const jit = st.quality === 'high';
    g.save();
    g.beginPath(); g.arc(Z.x, Z.y, Z.r + 8, 0, TAU); g.fillStyle = '#4b3a8f'; g.fill();
    g.beginPath(); g.arc(Z.x, Z.y, Z.r, 0, TAU); g.clip();
    g.fillStyle = '#f1e2cb'; g.fillRect(Z.x - Z.r, Z.y - Z.r, Z.r * 2, Z.r);           // 털가죽 쪽
    g.fillStyle = sel === 'A' ? '#d7eefb' : '#fbe1ec'; g.fillRect(Z.x - Z.r, Z.y, Z.r * 2, Z.r);   // 빨대 쪽
    // 털 결
    g.strokeStyle = 'rgba(140,95,50,.18)'; g.lineWidth = 3;
    for (let i = 0; i < 14; i++) { const x = Z.x - Z.r + i * 22; g.beginPath(); g.moveTo(x, Z.y - Z.r); g.quadraticCurveTo(x + 10, Z.y - 70, x + 4, Z.y - 4); g.stroke(); }
    g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Z.x - Z.r, Z.y); g.lineTo(Z.x + Z.r, Z.y); g.stroke();
    const T = this.T;
    // 원자: 원자핵(+) 고정, 전자(−)가 둘레를 살짝 돎
    FUR_ATOMS.forEach(([ax, ay], i) => {
      nucleus(g, Z.x + ax, Z.y + ay);
      if (i >= furMissing) { const a = (jit ? T * 2.2 : 0) + i * 1.7; electron(g, Z.x + ax + Math.cos(a) * ORBIT, Z.y + ay + Math.sin(a) * ORBIT); }
      else { g.strokeStyle = 'rgba(47,111,214,.35)'; g.setLineDash([3, 4]); g.lineWidth = 1.5; g.beginPath(); g.arc(Z.x + ax, Z.y + ay, ORBIT, 0, TAU); g.stroke(); g.setLineDash([]); }
    });
    STRAW_ATOMS.forEach(([ax, ay], i) => {
      nucleus(g, Z.x + ax, Z.y + ay);
      const a = (jit ? -T * 2 : 0) + i * 2.1; electron(g, Z.x + ax + Math.cos(a) * ORBIT, Z.y + ay + Math.sin(a) * ORBIT);
    });
    for (let j = 0; j < Math.min(SLOTS.length, qS); j++) {
      if (inflight.has(j)) continue;
      const [sx, sy] = SLOTS[j], a = jit ? T * 3 + j : 0;
      electron(g, Z.x + sx + Math.cos(a) * 3, Z.y + sy + Math.sin(a) * 3, true);
    }
    // 건너가는 전자
    for (const f of this.flights) {
      const k = f.t < 0.5 ? 2 * f.t * f.t : 1 - Math.pow(-2 * f.t + 2, 2) / 2;
      const x0 = Z.x + f.from[0], y0 = Z.y + f.from[1], x1 = Z.x + f.to[0], y1 = Z.y + f.to[1];
      const cx = (x0 + x1) / 2 + 60, cy = (y0 + y1) / 2;
      const x = (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * cx + k * k * x1, y = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * cy + k * k * y1;
      electron(g, x, y, true);
    }
    // 보라 곡선 화살표 '전자의 이동'
    if (this.arc > 0) {
      g.globalAlpha = Math.min(1, this.arc);
      g.strokeStyle = '#7b3fd6'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(Z.x + 30, Z.y - 70); g.quadraticCurveTo(Z.x + 110, Z.y, Z.x + 40, Z.y + 62); g.stroke();
      arrowHead(g, Z.x + 40, Z.y + 62, Math.atan2(62 - 0, 40 - 110), '#7b3fd6', 14);
      g.globalAlpha = 1;
    }
    g.restore();
    // 테두리·이름표
    g.save();
    g.lineWidth = 4; g.strokeStyle = '#fff'; g.beginPath(); g.arc(Z.x, Z.y, Z.r + 2, 0, TAU); g.stroke();
    pill(g, Z.x, Z.y - Z.r - 18, '원자 모형 확대 (대표 원자 6개씩)', '#4b3a8f', '#fff', 15);
    pill(g, Z.x - Z.r + 34, Z.y - 18, '털가죽', 'rgba(255,255,255,.9)', '#6a4520', 14);
    pill(g, Z.x - Z.r + 40, Z.y + 18, sel === 'A' ? '빨대 ㉠' : '빨대 ㉡', 'rgba(255,255,255,.9)', '#22507a', 14);
    if (this.arc > 0) { g.globalAlpha = Math.min(1, this.arc); pill(g, Z.x + 92, Z.y - 2, '전자의 이동', '#7b3fd6', '#fff', 14); g.globalAlpha = 1; }
    g.restore();
  }

  /* ② 전기력 */
  _draw2(g, st, ext) {
    const C = this.h.C(), m = this.m2;
    this._room(g, ext, 430);
    // 손 자리
    g.save(); g.fillStyle = 'rgba(255,255,255,.35)'; g.strokeStyle = 'rgba(120,90,50,.35)'; g.setLineDash([8, 6]); g.lineWidth = 2;
    roundRect(g, 650, 440, 330, 185, 18); g.fill(); g.stroke(); g.setLineDash([]); g.restore();
    label(g, '손 자리', 960, 462, '#7a5a30', 15, 'right');
    // 받침대 + 기둥 + 침핀
    g.save();
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(P.x + 6, 496, 84, 22, 0, 0, TAU); g.fill();
    const gb = g.createLinearGradient(0, 470, 0, 500); gb.addColorStop(0, '#9fd3f0'); gb.addColorStop(1, '#5aa6d6');
    g.fillStyle = gb; g.beginPath(); g.ellipse(P.x, 486, 78, 20, 0, 0, TAU); g.fill();
    g.fillStyle = '#bfe4f7'; g.beginPath(); g.ellipse(P.x, 480, 78, 18, 0, 0, TAU); g.fill();
    const gc = g.createLinearGradient(P.x - 8, 0, P.x + 8, 0); gc.addColorStop(0, '#e9eef3'); gc.addColorStop(0.5, '#ffffff'); gc.addColorStop(1, '#c4ccd6');
    g.fillStyle = gc; g.fillRect(P.x - 8, P.y + 4, 16, 480 - P.y - 4);
    g.restore();
    const ends = this.ends().map(e => this.screen(e.x, e.z));
    if (m.mounted) {
      // 빨대 ㉠ (앞쪽 끝이 아래로 보이게)
      const [e0, e1] = ends;
      g.save(); g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(P.x, 482, 30 + Math.abs(e0.x - e1.x) * 0.2, 8, 0, 0, TAU); g.fill(); g.restore();
      drawStraw(g, e1, e0, '#7cc4f0', 15);
      if (st.showCharge) strawCharges(g, e1, e0, C.A, 0.9);
      pin(g, P.x, P.y);
      label(g, '㉠', e0.x + (e0.x >= P.x ? 18 : -18), e0.y - 14, '#1d5f8f', 19);
      // 처음 방향 표시
      g.save(); g.strokeStyle = 'rgba(29,95,143,.25)'; g.setLineDash([5, 6]); g.lineWidth = 2;
      g.beginPath(); g.moveTo(P.x - L - 10, P.y); g.lineTo(P.x + L + 10, P.y); g.stroke(); g.restore();
    } else {
      // 받침대에 올리기 전: 실험대 위
      g.save(); g.strokeStyle = 'rgba(91,63,196,.5)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.arc(P.x, P.y, 26, 0, TAU); g.stroke(); g.restore();
      pin(g, P.x, P.y);
      drawStraw(g, { x: m.A.x - L, y: m.A.y }, { x: m.A.x + L, y: m.A.y }, '#7cc4f0', 15);
      if (st.showCharge) strawCharges(g, { x: m.A.x - L, y: m.A.y }, { x: m.A.x + L, y: m.A.y }, C.A, 0.9);
      label(g, '빨대 ㉠', m.A.x - L - 6, m.A.y - 18, '#1d5f8f', 17, 'left');
      label(g, '침핀', P.x + 34, P.y - 12, '#7a2a2a', 15, 'left');
    }
    // 손에 든 물체(앞쪽에 그림): 가만히 있는 것 먼저
    const order = m.held === 'B' ? ['F', 'B'] : ['B', 'F'];
    for (const k of order) {
      const o = m.obj[k];
      if (k === 'B') {
        const end = { x: o.x + 200, y: o.y + 30 };
        drawStraw(g, o, end, '#f5a3c4', 14);
        if (st.showCharge) strawCharges(g, o, end, C.B, 0.85);
        hand(g, end.x + 4, end.y + 4);
        label(g, '빨대 ㉡', o.x + 96, o.y - 8, '#8a2c5a', 16);
      } else {
        drawFur(g, o.x + 70, o.y, 0.9, this.T);
        if (st.showCharge) furCharges(g, o.x + 70, o.y, C.fur, 0.9);
        hand(g, o.x + 120, o.y - 30);
        label(g, '털가죽', o.x + 150, o.y + 30, '#5a3d1f', 16, 'left');
      }
    }
    // 힘 화살표 (두 물체에 같은 크기·반대 방향)
    const f = m.force;
    if (st.arrows && f && m.mounted && f.F > 0) {
      const len = Math.min(90, f.F * 30);
      if (len > 5) {
        const dir = Math.atan2(f.fz * KZ, f.fx);
        // ㉠ 끝과 손에 든 물체의 몸에 따로 그려 서로 겹치지 않게(끌어당길 때도 보이도록 살짝 비켜 그림)
        const pe = this.screen(f.e.x, f.e.z), o = m.obj[m.held];
        const ob = m.held === 'B' ? { x: o.x + 70, y: o.y + 10 } : { x: o.x + 70, y: o.y };
        const nx = -Math.sin(dir) * 12, ny = Math.cos(dir) * 12;
        arrow(g, pe.x + nx, pe.y + ny - 14, dir, len, '#7b3fd6');
        arrow(g, ob.x - nx, ob.y - ny - 14, dir + Math.PI, len, '#7b3fd6');
        pill(g, pe.x + nx + Math.cos(dir) * len / 2, pe.y + ny - 36 + Math.sin(dir) * len / 2, '㉠이 받는 힘', 'rgba(123,63,214,.9)', '#fff', 12);
      }
    }
  }

  /* ③ 빗과 고양이 털 */
  _draw3(g, st, ext) {
    const C = this.h.C();
    this._room(g, ext, 470, '#eef3ea', '#c7b08c');
    // 창문
    g.save(); g.fillStyle = '#dcecf7'; roundRect(g, 60, 70, 170, 130, 8); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke();
    g.beginPath(); g.moveTo(145, 70); g.lineTo(145, 200); g.moveTo(60, 135); g.lineTo(230, 135); g.stroke(); g.restore();
    // 방석
    g.save(); g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(CAT.cx, CAT.cy + 112, 290, 38, 0, 0, TAU); g.fill();
    const gc = g.createLinearGradient(0, CAT.cy + 50, 0, CAT.cy + 130); gc.addColorStop(0, '#9b7fd9'); gc.addColorStop(1, '#6f53b8');
    g.fillStyle = gc; g.beginPath(); g.ellipse(CAT.cx, CAT.cy + 90, 280, 44, 0, 0, TAU); g.fill(); g.restore();
    drawCat(g, this.T);
    // 털 가닥
    const N = st.quality === 'low' ? 20 : 40;
    const qC = qOf(C.cat), qB = qOf(C.comb);
    const raise = this.hair.raise, spread = this.hair.spread * DEG;
    const teeth = { x: this.comb.x, y: this.comb.y + TEETH + 6 };
    const pull = qC > 0 && qB < 0 ? Math.min(1, -qB / 4) : 0;
    g.save(); g.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      const x = CAT.x0 - 12 + (i + 0.5) * (CAT.x1 - CAT.x0 + 24) / N, y = backY(clamp(x, CAT.cx - CAT.rx + 2, CAT.cx + CAT.rx - 2)) + 4;
      const nx = (x - CAT.cx) / (CAT.rx * CAT.rx), ny = (y - CAT.cy) / (CAT.ry * CAT.ry);
      const na = Math.atan2(ny, nx);
      const fan = (i % 2 ? 1 : -1) * (0.5 + 0.5 * rnd(i)) * spread / 2;
      const ang = na + 1.2 * (1 - raise) + fan + (st.quality === 'high' ? Math.sin(this.T * 1.5 + i) * 0.03 : 0);
      const len = 30 + 12 * raise + rnd(i + 3) * 6;
      let tx = x + Math.cos(ang) * len, ty = y + Math.sin(ang) * len;
      const mx = x + Math.cos(ang) * len * 0.5, my = y + Math.sin(ang) * len * 0.5;
      if (pull > 0) {   // 빗 가까이(80 px 안)면 털 끝이 빗 쪽으로 휨
        const d = Math.hypot(teeth.x - tx, teeth.y - ty);
        if (d < 80) { const k = (1 - d / 80) * 0.65 * pull; tx += (teeth.x - tx) * k; ty += (teeth.y - ty) * k; }
      }
      g.strokeStyle = i % 3 === 0 ? '#c0661f' : '#e08a35'; g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, tx, ty); g.stroke();
    }
    g.restore();
    if (st.showCharge && qC > 0) {
      for (let i = 0; i < qC; i++) { const x = CAT.x0 + 20 + i * ((CAT.x1 - CAT.x0 - 40) / Math.max(1, qC - 1 || 1)); chargeDot(g, x, backY(x) + 22, true, 7); }
    }
    label(g, '고양이 털', CAT.cx + 40, CAT.cy + 30, '#7a3d0c', 17);
    // 빗(손에 든)
    drawComb(g, this.comb.x, this.comb.y);
    if (st.showCharge && qB < 0) for (let i = 0; i < -qB; i++) chargeDot(g, this.comb.x - COMB_W / 2 + 14 + i * ((COMB_W - 28) / 7), this.comb.y - 4, false, 6.5);
    hand(g, this.comb.x + 10, this.comb.y - 30);
    if (!this.br.on) label(g, '빗', this.comb.x - COMB_W / 2 - 18, this.comb.y + 6, '#3a2a6a', 17, 'right');
    for (const s of this.sparks) {
      g.globalAlpha = 1 - s.t / 0.45; g.strokeStyle = '#ffcf33'; g.lineWidth = 2.5;
      g.beginPath(); for (let k = 0; k < 4; k++) { const a = s.a + k * Math.PI / 2; g.moveTo(s.x, s.y); g.lineTo(s.x + Math.cos(a) * 9, s.y + Math.sin(a) * 9); } g.stroke();
    }
    g.globalAlpha = 1;
  }
}

/* ═════════════ 그리기 도우미 ═════════════ */
function segDist(p, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
  const t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / l2, 0, 1);
  return Math.hypot(p.x - (a.x + vx * t), p.y - (a.y + vy * t));
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function label(g, t, x, y, color, size = 16, align = 'center') {
  g.save(); g.font = `700 ${size}px Pretendard, "Noto Sans KR", sans-serif`; g.textAlign = align; g.textBaseline = 'middle';
  g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); g.restore();
}
function pill(g, x, y, t, bg, fg, size = 14) {
  g.save(); g.font = `700 ${size}px Pretendard, "Noto Sans KR", sans-serif`; const w = g.measureText(t).width + 18, h = size + 10;
  g.fillStyle = bg; roundRect(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); g.restore();
}
function badge(g, x, y, q) {
  const t = q > 0 ? `+${q}` : `−${-q}`;
  pill(g, x, y, t, q > 0 ? '#d9412f' : '#2f6fd6', '#fff', 13);
}
function drawStraw(g, a, b, color, w) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y);
  g.save(); g.translate(a.x, a.y); g.rotate(ang);
  g.fillStyle = 'rgba(0,0,0,.12)'; roundRect(g, 2, -w / 2 + 4, len, w, w / 2); g.fill();
  const gr = g.createLinearGradient(0, -w / 2, 0, w / 2);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, color); gr.addColorStop(1, shade(color, -0.25));
  g.fillStyle = gr; roundRect(g, 0, -w / 2, len, w, w / 2); g.fill();
  g.strokeStyle = shade(color, -0.35); g.lineWidth = 1.2; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(6, -w / 2 + 2, len - 12, 2.5);
  g.restore();
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `rgb(${f(r)},${f(gg)},${f(b)})`;
}
function chargeDot(g, x, y, pos, r = 6.5) {
  g.fillStyle = pos ? '#d9412f' : '#2f6fd6'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath();
  g.moveTo(x - r * 0.55, y); g.lineTo(x + r * 0.55, y); if (pos) { g.moveTo(x, y - r * 0.55); g.lineTo(x, y + r * 0.55); } g.stroke();
}
/** 빨대 몸에 (+)·(−) 기호: (+)와 전자를 한 쌍씩 번갈아, 얻은 전자는 그 사이 위·아래에 */
function strawCharges(g, a, b, o, sc = 1) {
  const n = o.pos, extra = Math.max(0, o.el - o.pos), missing = Math.max(0, o.pos - o.el);
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, px = -uy, py = ux;
  const r = 5.6 * sc;
  for (let i = 0; i < n; i++) {
    const t1 = (i + 0.3) / n, t2 = (i + 0.7) / n;
    chargeDot(g, a.x + dx * t1, a.y + dy * t1, true, r);
    if (i < n - missing) chargeDot(g, a.x + dx * t2, a.y + dy * t2, false, r);
  }
  for (let j = 0; j < extra; j++) {
    const t = (Math.floor(j / 2) * 2 + 1.5 + (j % 2)) / (n + 1), side = j % 2 ? 1 : -1;
    chargeDot(g, a.x + dx * t + px * side * 13 * sc, a.y + dy * t + py * side * 13 * sc, false, r);
  }
}
function furCharges(g, cx, cy, o, sc = 1) {
  const cols = 8, rows = 4, sx = 17 * sc, sy = 17 * sc, x0 = cx - (cols - 1) * sx / 2, y0 = cy - (rows - 1) * sy / 2 + 4 * sc;
  let p = 0, e = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const pos = (r + c) % 2 === 0, x = x0 + c * sx, y = y0 + r * sy;
    if (pos) { if (p < o.pos) chargeDot(g, x, y, true, 5.6 * sc); p++; }
    else { if (e < o.el) chargeDot(g, x, y, false, 5.6 * sc); e++; }
  }
}
function drawFur(g, x, y, sc, T) {
  g.save(); g.translate(x, y); g.scale(sc, sc);
  g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(4, 8, FUR_RX, FUR_RY, 0, 0, TAU); g.fill();
  const gr = g.createRadialGradient(-20, -16, 10, 0, 0, FUR_RX);
  gr.addColorStop(0, '#b98552'); gr.addColorStop(1, '#7a5230');
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, FUR_RX, FUR_RY, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(70,40,15,.45)'; g.lineWidth = 2; g.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * TAU, rx = FUR_RX * (0.95 + rnd(i) * 0.08), ry = FUR_RY * (0.95 + rnd(i + 7) * 0.08);
    const bx = Math.cos(a) * rx, by = Math.sin(a) * ry;
    g.beginPath(); g.moveTo(bx * 0.82, by * 0.82); g.lineTo(bx * 1.07, by * 1.07 + 2); g.stroke();
  }
  g.strokeStyle = 'rgba(255,230,200,.25)';
  for (let i = 0; i < 12; i++) { const px = -55 + i * 10, py = -14 + rnd(i) * 26; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 5, py - 6, px + 10, py); g.stroke(); }
  g.restore();
}
function hand(g, x, y) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#f2c7a5'; g.strokeStyle = '#c99573'; g.lineWidth = 2;
  roundRect(g, -26, -20, 52, 34, 15); g.fill(); g.stroke();
  for (let i = 0; i < 4; i++) { roundRect(g, -22 + i * 12, 6, 10, 16, 5); g.fill(); g.stroke(); }
  g.fillStyle = '#7fa7d9'; roundRect(g, -24, -40, 48, 22, 6); g.fill();
  g.restore();
}
function clampStand(g, x, y) {
  g.save();
  g.fillStyle = '#8a95a5'; g.fillRect(x - 5, y + 6, 10, 500 - y - 6);
  g.fillStyle = '#6b7686'; roundRect(g, x - 26, 494, 52, 12, 4); g.fill();
  g.fillStyle = '#a7b1bf'; roundRect(g, x - 14, y - 14, 28, 26, 6); g.fill();
  g.restore();
}
function pin(g, x, y) {
  g.save();
  g.strokeStyle = '#9aa3ad'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x, y + 8); g.stroke();
  const gr = g.createRadialGradient(x - 3, y - 23, 1, x, y - 20, 9); gr.addColorStop(0, '#ff9a8a'); gr.addColorStop(1, '#c62a1a');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y - 20, 8, 0, TAU); g.fill();
  g.restore();
}
function nucleus(g, x, y) {
  const gr = g.createRadialGradient(x - 4, y - 4, 2, x, y, 15); gr.addColorStop(0, '#ff8a78'); gr.addColorStop(1, '#c8301f');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke();
}
function electron(g, x, y, extra = false) {
  g.fillStyle = extra ? '#1b4fb8' : '#3d7fe0'; g.beginPath(); g.arc(x, y, 8.5, 0, TAU); g.fill();
  if (extra) { g.strokeStyle = '#ffd34d'; g.lineWidth = 2; g.stroke(); }
  g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.stroke();
}
function arrowHead(g, x, y, a, color, s) {
  g.save(); g.fillStyle = color; g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(-s, -s * 0.55); g.lineTo(-s, s * 0.55); g.closePath(); g.fill(); g.restore();
}
function arrow(g, x, y, a, len, color) {
  g.save(); g.strokeStyle = color; g.lineWidth = 6; g.lineCap = 'round';
  const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x1 - Math.cos(a) * 10, y1 - Math.sin(a) * 10); g.stroke();
  arrowHead(g, x1, y1, a, color, 18); g.restore();
}
function drawComb(g, x, y) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.12)'; roundRect(g, -COMB_W / 2 + 4, -6, COMB_W, 20, 8); g.fill();
  const gr = g.createLinearGradient(0, -12, 0, 12); gr.addColorStop(0, '#7f6ad6'); gr.addColorStop(1, '#4e3aa8');
  g.fillStyle = gr; roundRect(g, -COMB_W / 2, -12, COMB_W, 22, 9); g.fill();
  g.fillStyle = '#5b46b8';
  for (let i = 0; i < 17; i++) { const tx = -COMB_W / 2 + 6 + i * ((COMB_W - 12) / 16); roundRect(g, tx - 2.2, 6, 4.4, TEETH, 2); g.fill(); }
  g.restore();
}
function drawCat(g, T) {
  const { cx, cy, rx, ry } = CAT;
  g.save();
  // 꼬리
  g.strokeStyle = '#d97a2b'; g.lineWidth = 26; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx + rx - 20, cy + 30); g.quadraticCurveTo(cx + rx + 90, cy + 40, cx + rx + 60, cy - 40 + Math.sin(T * 1.2) * 6); g.stroke();
  // 몸
  const gr = g.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, '#f0a24f'); gr.addColorStop(1, '#d47524');
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(150,70,10,.35)'; g.lineWidth = 9;
  for (let i = 0; i < 5; i++) { const x = cx - 110 + i * 55; g.beginPath(); g.moveTo(x, cy - ry * 0.75); g.quadraticCurveTo(x + 14, cy - 10, x + 4, cy + 26); g.stroke(); }
  g.fillStyle = '#fbe3c6'; g.beginPath(); g.ellipse(cx - 70, cy + 52, 90, 28, 0, 0, TAU); g.fill();
  // 앞발
  g.fillStyle = '#f3b06a'; g.beginPath(); g.ellipse(cx - rx + 40, cy + ry - 10, 42, 18, 0, 0, TAU); g.fill();
  // 머리
  const hx = cx - rx - 12, hy = cy - 52;
  g.fillStyle = '#f0a24f';
  g.beginPath(); g.moveTo(hx - 52, hy - 34); g.lineTo(hx - 42, hy - 92); g.lineTo(hx - 6, hy - 52); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(hx + 20, hy - 56); g.lineTo(hx + 50, hy - 92); g.lineTo(hx + 58, hy - 30); g.closePath(); g.fill();
  g.fillStyle = '#f7b9b0';
  g.beginPath(); g.moveTo(hx - 42, hy - 44); g.lineTo(hx - 38, hy - 76); g.lineTo(hx - 18, hy - 52); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(hx + 28, hy - 54); g.lineTo(hx + 46, hy - 78); g.lineTo(hx + 48, hy - 42); g.closePath(); g.fill();
  const gh = g.createRadialGradient(hx - 14, hy - 18, 10, hx, hy, 74); gh.addColorStop(0, '#f6b56a'); gh.addColorStop(1, '#de8030');
  g.fillStyle = gh; g.beginPath(); g.ellipse(hx, hy, 70, 62, 0, 0, TAU); g.fill();
  g.fillStyle = '#fbe3c6'; g.beginPath(); g.ellipse(hx - 4, hy + 26, 36, 24, 0, 0, TAU); g.fill();
  // 눈(편안하게 감음)·코·입·수염
  g.strokeStyle = '#3a2410'; g.lineWidth = 3.5; g.lineCap = 'round';
  g.beginPath(); g.arc(hx - 26, hy - 6, 10, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.beginPath(); g.arc(hx + 18, hy - 6, 10, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.fillStyle = '#d4606a'; g.beginPath(); g.moveTo(hx - 10, hy + 12); g.lineTo(hx + 2, hy + 12); g.lineTo(hx - 4, hy + 19); g.closePath(); g.fill();
  g.lineWidth = 2.4; g.beginPath(); g.moveTo(hx - 4, hy + 19); g.quadraticCurveTo(hx - 12, hy + 30, hx - 20, hy + 24); g.moveTo(hx - 4, hy + 19); g.quadraticCurveTo(hx + 4, hy + 30, hx + 12, hy + 24); g.stroke();
  g.strokeStyle = 'rgba(60,40,20,.55)'; g.lineWidth = 1.6;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(hx - 4 + s * 18, hy + 16 + i * 5); g.lineTo(hx - 4 + s * 64, hy + 8 + i * 9); g.stroke(); }
  g.restore();
}
