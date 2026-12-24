// 토끼 들판 그리기·움직임 — 자리는 화면 크기와 상관없는 (u, v)로 저장: u=가로 0~1, v=땅의 뒤쪽 0 ~ 앞쪽 1
import { run, clock } from '../../lib/stage-run.js';
export const COLORS = ['white', 'gray', 'brown'];
export const SRC = { white: 'assets/rabbit-white.svg', gray: 'assets/rabbit-gray.svg', brown: 'assets/rabbit-brown.svg' };
const TOOL = '#F2B138';
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const raster = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); return c; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

export async function createWorld(canvas) {
  const [meadow, desert, hawkI, ...rb] = await Promise.all(['assets/meadow.svg', 'assets/desert.svg', 'assets/hawk.svg', ...COLORS.map((c) => SRC[c])].map(load));
  const spr = {}; COLORS.forEach((c, i) => { spr[c] = raster(rb[i], 300, 330); });
  const hawkS = raster(hawkI, 680, 340);
  const ctx = canvas.getContext('2d');
  const w = { rabbits: [], river: null, riverP: 1, sand: 0, W: 0, H: 0, k: 1, g0: 0, hawk: null, sun: null, nests: null, signs: null, tokens: null, hint: false, trail: false, guests: [], fx: [], target: null };
  let bgM, bgD, dpr = 1, low = run.lite ? .75 : 1.5, fN = 0, fT = 0, fL = 0;

  w.resize = () => {
    w.W = canvas.clientWidth; w.H = canvas.clientHeight; if (!w.W || !w.H) return;
    dpr = Math.min(devicePixelRatio || 1, low); canvas.width = Math.round(w.W * dpr); canvas.height = Math.round(w.H * dpr);
    const s = Math.max(w.W / 1366, w.H / 768), ox = (w.W - 1366 * s) / 2, oy = (w.H - 768 * s) / 2;
    const bake = (img) => { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const g = c.getContext('2d'); g.scale(dpr, dpr); g.drawImage(img, ox, oy, 1366 * s, 768 * s); return c; };
    bgM = bake(meadow); bgD = bake(desert);
    w.g0 = oy + 266 * s; w.k = clamp(Math.min(Math.sqrt(w.W * w.H / 1049088), w.W / 1000), 0.42, 1.6);
  };
  const X = (u) => u * w.W, Y = (v) => w.g0 + v * (w.H - w.g0);
  w.X = X; w.Y = Y; w.toUV = (x, y) => [x / w.W, (y - w.g0) / (w.H - w.g0)];
  w.size = (v) => (70 + clamp(v, 0, 1.1) * 60) * w.k;

  /* 강 */
  const smooth = (p) => { for (let n = 0; n < 3 && p.length > 2; n++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(p[p.length - 1]); p = o; } return p; };
  w.setRiver = (pts) => { w.river = pts && pts.length > 1 ? smooth(pts.map((p) => p.slice())) : null; };
  w.riverU = (v) => { const r = w.river; if (!r) return .5; for (let i = 1; i < r.length; i++) if (r[i][1] >= v) { const a = r[i - 1], b = r[i], t = (v - a[1]) / Math.max(1e-6, b[1] - a[1]); return a[0] + (b[0] - a[0]) * clamp(t, 0, 1); } return r[r.length - 1][0]; };
  w.riverHalf = (v) => (12 + clamp(v, 0, 1) * 48) * w.k;

  /* 토끼 */
  w.add = (color, u, v, side) => { const r = { color, u, v, side, origin: side, dir: Math.random() < .5 ? 1 : -1, ph: Math.random() * 7, grow: 1, a: 1 }; w.rabbits.push(r); return r; };
  w.remove = (r) => { const i = w.rabbits.indexOf(r); if (i >= 0) w.rabbits.splice(i, 1); };
  w.hop = (r, u, v, ms) => new Promise((done) => {
    const d = Math.hypot(X(u) - X(r.u), Y(v) - Y(r.v)), n = Math.max(1, Math.round(d / (70 * w.k)));
    if (Math.abs(u - r.u) > .004) r.dir = u > r.u ? 1 : -1;      // 도는 것은 뛰어오르는 순간에(종이처럼 뒤집히지 않게)
    if (r.move) r.move.done();
    r.move = { u0: r.u, v0: r.v, u, v, t0: clock(), ms: ms || 260 * n, n, done };
  });
  const box = (r) => { const s = w.size(r.v) * (r.grow || 1) * (r.held ? 1.12 : 1); return { x: X(r.u), y: Y(r.v), s }; };
  w.box = box;
  w.hit = (x, y, ok) => { let best = null, bd = 1e9; for (const r of w.rabbits) { if (r.gone || (ok && !ok(r))) continue; const b = box(r), dx = Math.abs(x - b.x), dy = Math.abs(y - (b.y - b.s * .5)); if (dx < Math.max(28, b.s * .52) && dy < Math.max(30, b.s * .62)) { const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = r; } } } return best; };

  /* 도구: 매·해 */
  w.hawkHome = () => ({ x: w.W * .5, y: w.g0 + 10 * w.k });
  w.hawkSize = () => 300 * w.k * .9;
  w.sunAt = (p) => { const a = .7, b = .95, base = w.g0 - 34 * w.k, u = 1 - p; return { x: w.W * (a + (b - a) * p), y: u * u * base + 2 * u * p * (base - 132 * w.k) + p * p * base, a: w.W * a, b: w.W * b, base }; };

  w.pop = (kind, x, y) => w.fx.push({ kind, x, y, t0: clock() });

  /* 매가 토끼를 덮침: from → 토끼 → 하늘. caught면 물고 감 */
  w.swoop = (r, caught, ms, from) => new Promise((done) => { w.guests.push({ r, caught, ms, t0: clock(), x0: from ? from.x : X(r.u) + (r.side === 'R' ? 1 : -1) * w.W * .16, y0: from ? from.y : -80 * w.k, size: from ? 1 : .8, done }); });

  function shadow(x, y, s, a = .18) { ctx.fillStyle = `rgba(29,43,32,${a})`; ctx.beginPath(); ctx.ellipse(x, y, s * .4, s * .055, 0, 0, 7); ctx.fill(); }
  function ring(x, y, rx, ry, col, lw, dash) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  function drawRabbit(r, now) {
    if (r.gone) return;
    let up = 0, sx = 1, sy = 1;
    if (r.move) {
      const m = r.move, t = clamp((now - m.t0) / m.ms, 0, 1), k = m.n > 1 ? t : ease(t); r.u = m.u0 + (m.u - m.u0) * k; r.v = m.v0 + (m.v - m.v0) * k;
      const f = Math.sin(((t * m.n) % 1) * Math.PI); up = f; sy = .94 + .12 * f; sx = 1.05 - .08 * f;
      if (t >= 1) { r.move = null; up = 0; m.done(); }
    } else { sy = 1 + .012 * Math.sin(now / 420 + r.ph); }
    if (r.growT) { const t = clamp((now - r.growT) / 1600, 0, 1); r.grow = .45 + .55 * t; if (t >= 1) r.growT = 0; }
    if (r.fadeT) { r.a = 1 - clamp((now - r.fadeT) / 500, 0, 1); if (!r.a) { w.remove(r); return; } }
    const b = box(r), h = b.s * 1.1, lift = up * b.s * .34 + (r.held ? b.s * .12 : 0);
    ctx.globalAlpha = r.a;
    shadow(b.x, b.y - b.s * .04, b.s * (1 - up * .2));
    if (r.ring) ring(b.x, b.y - b.s * .05, b.s * .56, b.s * .15, r.ring, 5 * w.k);
    if (r.tool) ring(b.x, b.y - b.s * .05, b.s * (.6 + .05 * Math.sin(now / 260)), b.s * .17, TOOL, 6 * w.k);
    if (w.target === r) ring(b.x, b.y - b.s * .05, b.s * .62, b.s * .18, '#fff', 5 * w.k, [10 * w.k, 8 * w.k]);
    ctx.save(); ctx.translate(b.x, b.y - lift); ctx.scale(r.dir * sx, sy); ctx.drawImage(spr[r.color], -b.s * .52, -h * .96, b.s, h); ctx.restore();
    ctx.globalAlpha = 1;
  }
  function drawHawk(x, y, size, now, wild) {
    const W = w.hawkSize() * size, H = W / 2, flap = 1 + (wild ? .16 : .05) * Math.sin(now / (wild ? 70 : 300));
    ctx.save(); ctx.translate(x, y); ctx.scale(1, flap); ctx.drawImage(hawkS, -W / 2, -H * .5, W, H); ctx.restore();
  }
  function riverPath(yMax) {
    const L = [], R = []; for (const [u, v] of w.river) { const y = Y(v); if (y > yMax) { const uu = w.riverU((yMax - w.g0) / (w.H - w.g0)), hh = w.riverHalf((yMax - w.g0) / (w.H - w.g0)); L.push([X(uu) - hh, yMax]); R.push([X(uu) + hh, yMax]); break; } const h = w.riverHalf(v); L.push([X(u) - h, y]); R.push([X(u) + h, y]); }
    return [L, R];
  }
  function sign(s) {
    const x = X(s.u), y = Y(s.v), k = w.k * 1.05, W = 150 * k, H = 92 * k, hot = s.hot ? 1.06 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(hot, hot);
    shadow(0, 0, 90 * k); ctx.fillStyle = '#7A5534'; ctx.fillRect(-6 * k, -40 * k, 12 * k, 40 * k);
    ctx.fillStyle = '#F7F0E0'; ctx.strokeStyle = '#7A5534'; ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.roundRect(-W / 2, -36 * k - H, W, H, 10 * k); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#20312A'; ctx.textAlign = 'center'; ctx.font = `700 ${17 * k}px "IBM Plex Sans KR", sans-serif`; ctx.fillText(s.title, 0, -H - 14 * k);
    if (s.color) { ctx.drawImage(spr[s.color], (s.mark ? -58 : -27) * k, -H + 0 * k - 8 * k, 54 * k, 59 * k); if (s.mark) { ctx.fillStyle = s.mark === '맞음' ? '#1F6F5C' : '#B3392C'; ctx.font = `700 ${22 * k}px "IBM Plex Sans KR", sans-serif`; ctx.fillText(s.mark, 34 * k, -H + 30 * k); } }
    else { ctx.setLineDash([7 * k, 6 * k]); ctx.strokeStyle = '#A08C70'; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.roundRect(-28 * k, -H - 5 * k, 56 * k, 56 * k, 10 * k); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#7A6A52'; ctx.font = `700 ${28 * k}px sans-serif`; ctx.fillText('?', 0, -H + 33 * k); }
    ctx.restore();
  }
  const heart = (s, broken) => {
    ctx.beginPath(); ctx.moveTo(0, s * .5); ctx.bezierCurveTo(-s * .9, -s * .1, -s * .55, -s * .8, 0, -s * .35); ctx.bezierCurveTo(s * .55, -s * .8, s * .9, -s * .1, 0, s * .5); ctx.fillStyle = broken ? '#5D6B65' : '#D9483B'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = s * .1; ctx.stroke();
    if (broken) { ctx.beginPath(); ctx.moveTo(0, -s * .38); ctx.lineTo(-s * .14, -s * .1); ctx.lineTo(s * .1, s * .06); ctx.lineTo(-s * .04, s * .44); ctx.stroke(); }
  };

  let ran = 0; run.on((k) => { if (k === 'lite') { low = run.lite ? .75 : 1.5; fN = 0; w.resize(); } });
  function frame(real) {
    requestAnimationFrame(frame);
    if (!bgM || document.hidden || (run.lite && real - ran < 30)) return; ran = real; const now = clock();   // now = 멈춘 동안에는 흐르지 않음
    if (canvas.clientWidth !== w.W || canvas.clientHeight !== w.H) { w.resize(); }
    if (low > .75) { if (real - fL > 300) fN = 0; fL = real; if (!fN++) fT = real; else if (fN > 90) { if ((real - fT) / 90 > 27) { low = dpr > 1 ? 1 : .75; w.resize(); } fN = 0; } }      // 느린 기기면 해상도를 낮춤
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bgM, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (w.river && w.riverP > 0) {
      const yMax = w.g0 + (w.H - w.g0) * w.riverP + .5, [L, R] = riverPath(Math.min(yMax, w.H + 2));
      if (w.sand > 0) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(X(w.river[0][0]), w.g0); for (const [u, v] of w.river) ctx.lineTo(X(u), Y(v)); ctx.lineTo(w.W, w.H); ctx.lineTo(w.W, w.g0); ctx.closePath(); ctx.clip();
        ctx.globalAlpha = w.sand; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bgD, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.restore();
      }
      if (L.length > 1) {
        ctx.beginPath(); L.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); R.reverse().forEach((p) => ctx.lineTo(...p)); ctx.closePath();
        ctx.fillStyle = '#5F9FB4'; ctx.fill(); ctx.strokeStyle = '#E6DDC4'; ctx.lineWidth = 9 * w.k; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.beginPath(); let go = false; for (const [u, v] of w.river) { const y = Y(v); if (y > yMax) break; go ? ctx.lineTo(X(u), y) : ctx.moveTo(X(u), y); go = true; }
        ctx.strokeStyle = '#A9D3DF'; ctx.lineWidth = 6 * w.k; ctx.lineCap = 'round'; ctx.setLineDash([46 * w.k, 60 * w.k]); ctx.lineDashOffset = -now / 22; ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
      }
    }
    if (w.nests) for (const n of w.nests) { ctx.fillStyle = n.hot ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.34)'; ctx.beginPath(); ctx.ellipse(X(n.u), Y(n.v), n.rx * w.W, n.ry * w.W, 0, 0, 7); ctx.fill(); ring(X(n.u), Y(n.v), n.rx * w.W, n.ry * w.W, '#fff', 3, [10, 8]); }
    if (w.trail) {      // 강을 그을 자리
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 7 * w.k; ctx.lineCap = 'round'; ctx.setLineDash([4, 20]); ctx.beginPath(); ctx.moveTo(X(.5), Y(.05)); ctx.bezierCurveTo(X(.47), Y(.3), X(.54), Y(.6), X(.5), Y(.95)); ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
      const p = 1 + .07 * Math.sin(now / 250); ctx.fillStyle = TOOL; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(X(.5), Y(.05), 26 * w.k * p, 0, 7); ctx.fill(); ctx.stroke();
    }
    const list = w.rabbits.filter((r) => !r.held).map((r) => ({ v: r.v, r })); if (w.signs) w.signs.forEach((s) => list.push({ v: s.v, s }));
    list.sort((a, b) => a.v - b.v).forEach((o) => (o.r ? drawRabbit(o.r, now) : sign(o.s)));
    if (w.sun) {
      const a = w.sunAt(0), p = w.sunAt(w.sun.p); ctx.strokeStyle = '#4C675E'; ctx.lineWidth = 4 * w.k; ctx.lineCap = 'round'; ctx.setLineDash([2, 14 * w.k]); ctx.beginPath(); ctx.moveTo(a.a, a.base); ctx.quadraticCurveTo((a.a + a.b) / 2, a.base - 132 * w.k, a.b, a.base); ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(a.b, a.base, 12 * w.k, 0, 7); ctx.fill();
      ctx.globalAlpha = w.sun.off ? .5 : 1; ctx.fillStyle = TOOL; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 * w.k; ctx.beginPath(); ctx.arc(p.x, p.y, (w.sun.held ? 40 : 35) * w.k, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (w.tokens) for (const t of w.tokens) { const r = 44 * w.k * (t.held ? 1.12 : 1); ctx.fillStyle = '#fff'; ctx.strokeStyle = TOOL; ctx.lineWidth = 6 * w.k; ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.drawImage(spr[t.color], t.x - r * .68, t.y - r * .78, r * 1.36, r * 1.5); }
    if (w.hawk && !w.hawk.away) {
      const h = w.hawk, bob = h.held ? 0 : Math.sin(now / 500) * 6 * w.k, S = w.hawkSize();
      if (h.held) shadow(h.x, clamp(h.y + S * .33, w.g0 + 12, w.H - 10), S * .5, .26);
      else { ctx.fillStyle = 'rgba(242,177,56,.28)'; ctx.beginPath(); ctx.ellipse(h.x, h.y + bob, S * .34, S * .24, 0, 0, 7); ctx.fill(); ring(h.x, h.y + bob, S * .34, S * .24, TOOL, 5 * w.k, [12 * w.k, 9 * w.k]); }
      drawHawk(h.x, h.y + bob, 1, now, h.held);
    }
    for (const g of w.guests.slice()) {
      const t = (now - g.t0) / g.ms, tx = X(g.r.u), ty = Y(g.r.v) - w.size(g.r.v) * .75; let x, y;
      if (t < .45) { const k = (t / .45) ** 1.6; x = g.x0 + (tx - g.x0) * k; y = g.y0 + (ty - g.y0) * k; }
      else { if (g.caught && !g.r.gone) { g.r.gone = true; w.pop('dust', tx, Y(g.r.v)); } if (!g.hit) { g.hit = true; if (g.onHit) g.onHit(); } const k = Math.min(1, (t - .45) / .55); x = tx + (tx < w.W / 2 ? 1 : -1) * k * w.W * .1; y = ty + (-120 * w.k - ty) * k * k; }
      if (g.caught && t >= .45) { const s = w.size(g.r.v) * .9; ctx.drawImage(spr[g.r.color], x - s / 2, y + w.hawkSize() * g.size * .16, s, s * 1.1); }
      drawHawk(x, y, g.size, now, true);
      if (t >= 1) { w.guests.splice(w.guests.indexOf(g), 1); if (g.caught) w.remove(g.r); g.done(); }
    }
    w.rabbits.filter((r) => r.held).forEach((r) => drawRabbit(r, now));
    w.fx = w.fx.filter((f) => { const life = f.kind === 'dust' ? 500 : f.kind === 'heart' ? 900 : 1700, t = (now - f.t0) / life; if (t >= 1) return false; ctx.save(); ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      if (f.kind === 'dust') { ctx.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(f.x + Math.cos(i * .9) * t * 50 * w.k, f.y - 10 + Math.sin(i * .9) * t * 16 * w.k, (9 - t * 7) * w.k, 0, 7); ctx.fill(); } }
      else { ctx.translate(f.x, f.y - t * 26 * w.k); const s = (f.kind === 'heart' ? 22 : 56) * w.k * Math.min(1, t * 8); if (s > 1) heart(s, f.kind === 'broken'); } ctx.restore(); return true; });
  }
  w.resize(); requestAnimationFrame(frame);
  return w;
}
