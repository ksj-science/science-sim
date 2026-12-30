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
    const t = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,0)`; if (e._t !== t) { e.style.transform = t; e._t = t; } e._on = true;
  }
  note(t) { this._n = t; }
  end() { for (const i in this.L) if (!this.L[i]._on && !this.L[i].hidden) this.L[i].hidden = true; const n = $('note'); if (n.textContent !== this._n) n.textContent = this._n; if (n.hidden !== !this._n) n.hidden = !this._n; }
}
