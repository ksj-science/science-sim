// StageKit — A안 장면(캔버스)에서 되풀이되는 것: 이름표·아래 안내 글·끌기 힌트·포인터 끌기
//   const kit = new StageKit({ canvas, world, shell: () => shell, pick(x, y) → {n, x, y} | null, move(d, x, y), drop(d, cancel), key() });
//   매 프레임: kit.begin(); kit.label(id, x, y, 'pill'|'name', html); kit.note('…'); kit.end();
import { sound } from './sound.js';
import { run } from './stage-run.js';
import { clamp } from './utils.js';
const $ = (id) => document.getElementById(id);
export class StageKit {
  constructor(o) {
    this.o = o; this.d = null; this.L = {}; const cv = this.cv = o.canvas, W = o.world, no = () => { const s = o.shell(); return !s || s.locked; };
    const XY = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.addEventListener('pointerdown', (e) => { if (no() || this.d) return; const [x, y] = XY(e), p = o.pick(x, y); if (!p) return; o.shell().used?.(); run.pause(false); /* 도구를 잡으면 다시 움직임 */ cv.setPointerCapture(e.pointerId); this.d = { ...p, dx: x - p.x, dy: y - p.y, x0: x, y0: y }; sound.tap(); cv.style.cursor = 'grabbing'; if (o.grab) o.grab(this.d); });
    cv.addEventListener('pointermove', (e) => { const [x, y] = XY(e), d = this.d; if (!d) { cv.style.cursor = !no() && o.pick(x, y) ? 'grab' : ''; return; } d.x = clamp(x - d.dx, 0, W.W); d.y = clamp(y - d.dy, W.top - 30, W.H - 8); d.px = x; d.py = y; if (o.move) o.move(d, x, y); });
    cv.addEventListener('pointerup', () => this.end_()); cv.addEventListener('pointercancel', () => this.end_(true));
    cv.addEventListener('keydown', (e) => { if (!['Enter', ' '].includes(e.key) || no() || this.d || o.shell().modalOpen) return; e.preventDefault(); if (!e.repeat) { run.pause(false); o.shell().used?.(true); o.key(); } });
  }
  /** 끌기를 끝냄(놓음). cancel이면 제자리로 */
  end_(cancel) { const d = this.d; this.d = null; this.cv.style.cursor = ''; if (d) this.o.drop(d, !!cancel); }
  held(n) { return !!this.d && this.d.n === n; }
  near(x, y, q, r) { return Math.hypot(x - q.x, y - q.y) < (r || this.o.world.tr * 1.15); }
  at(f) { return () => { const r = this.cv.getBoundingClientRect(), p = f(); return { x: r.left + p.x, y: r.top + p.y }; }; }
  hint(from, to, text) { return { target: '#' + this.cv.id, point: this.at(from), action: 'drag', toPoint: this.at(to), text }; }
  begin() { for (const i in this.L) this.L[i]._on = false; this._n = ''; }
  label(id, x, y, cls, html) {
    let e = this.L[id]; if (!e) { e = this.L[id] = document.createElement('div'); $('labels').appendChild(e); }
    if (e._h !== html) { e.innerHTML = html; e._h = html; } if (e._c !== cls) { e.className = 'lb ' + cls; e._c = cls; }
    if (e.hidden) e.hidden = false;
    /* 머리줄 뒤로 숨거나 화면 밖으로 잘리지 않게(크기는 글이 바뀔 때만 잼) */
    const o = this.o.world, k = html.length + cls + o.W; if (e._k !== k) { e._k = k; e._w = e.offsetWidth; e._ht = e.offsetHeight; }
    if (e._w && e._w < o.W - 12 && x > -40 && x < o.W + 40) x = Math.max(e._w / 2 + 5, Math.min(o.W - e._w / 2 - 5, x));
    if (y > -40 && y < o.H + 20) y = Math.max(o.top + 6, Math.min(o.H - e._ht - 5, y));
    if (!e._on0) e._ox = e._oy = 0; e._x = x; e._y = y; this.put(e); e._on = true;
  }
  put(e) { const t = `translate(${(e._x + e._ox).toFixed(1)}px,${(e._y + e._oy).toFixed(1)}px) translate(-50%,0)`; if (e._t !== t) { e.style.transform = t; e._t = t; } }
  /** 살짝 겹친 이름표끼리 비켜 놓기: 겹침이 얕은 쪽으로, 큰 것(표)은 두고 작은 것만. 많이 겹친 것은 일부러 얹은 것으로 보고 그대로 둠 */
  apart() {
    const A = [], M = 26, W = this.o.world; for (const i in this.L) { const e = this.L[i]; if (e._on && e._w > 0) { e._tx = e._ty = 0; A.push(e); } }
    for (let n = 0; n < 4; n++) { let hit = 0; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j], dx = b._x + b._tx - a._x - a._tx, dy = b._y + b._ty + b._ht / 2 - a._y - a._ty - a._ht / 2, ox = (a._w + b._w) / 2 + 2 - Math.abs(dx), oy = (a._ht + b._ht) / 2 + 1 - Math.abs(dy);
      if (ox <= 4 || oy <= 3 || Math.min(ox, oy) > M) continue; hit = 1;
      const X = ox < oy * 1.2, v = X ? ox : oy, s = (X ? dx : dy) < 0 ? -1 : 1, sa = a._w * a._ht, sb = b._w * b._ht, ka = sa > sb * 3 ? 0 : sb > sa * 3 ? 1 : .5, k = X ? '_tx' : '_ty'; a[k] -= s * v * ka; b[k] += s * v * (1 - ka);
    } if (!hit) break; }
    for (const e of A) { if (Math.abs(e._tx) > M || Math.abs(e._ty) > M) { e._tx = Math.max(-M, Math.min(M, e._tx)); e._ty = Math.max(-M, Math.min(M, e._ty)); }
      if (e._tx) e._tx = Math.max(e._w / 2 + 5, Math.min(W.W - e._w / 2 - 5, e._x + e._tx)) - e._x; if (e._ty) e._ty = Math.max(W.top + 6, Math.min(W.H - e._ht - 5, e._y + e._ty)) - e._y;
      const q = e._on0 ? .25 : 1; e._ox += (e._tx - e._ox) * q; e._oy += (e._ty - e._oy) * q; if (Math.abs(e._ox) < .2) e._ox = 0; if (Math.abs(e._oy) < .2) e._oy = 0; this.put(e); }
    for (const i in this.L) this.L[i]._on0 = this.L[i]._on;
  }
  note(t) { this._n = t; }
  end() { this.apart(); for (const i in this.L) if (!this.L[i]._on && !this.L[i].hidden) this.L[i].hidden = true; const n = $('note'); if (n.textContent !== this._n) n.textContent = this._n; if (n.hidden !== !this._n) n.hidden = !this._n; }
}
