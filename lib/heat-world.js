// HeatWorld — '열' 단원 공통 그리기와 입자 움직임(캔버스): 책상·수조·돋보기·끌기 도구·온도 그래프
//   장면 내용은 시뮬레이터가 매 프레임 world.V에 넣어 준다. V.back/V.front(c, world)로 단원마다의 그림을 더한다.
import { run } from './stage-run.js';
const TAU = Math.PI * 2;
export const INK = '#20312A', TOOL = '#F2B138', MAIN = '#1F6F5C', SUB = '#54655D';
export const svg = (w, h, s) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${s}</svg>`); return i; };
export const ART = {
  fire: svg(60, 64, '<path d="M30 4c4 14 20 20 20 38 0 12-9 19-20 19S10 54 10 42c0-9 6-13 8-21 5 3 7 7 7 11 5-7 7-17 5-28z" fill="#E2672E"/><path d="M30 34c3 7 10 9 10 17 0 6-4 10-10 10s-10-4-10-10c0-7 7-10 10-17z" fill="#F7B48A"/>'),
  ice: svg(60, 60, '<path d="M8 20L30 8l22 12v24L30 54 8 44z" fill="#A9D8EA"/><path d="M8 20l22 12v22L8 44z" fill="#C6E6F2"/><path d="M8 20l22 12 22-12M30 32v22" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>'),
  flag: svg(60, 60, '<path d="M17 7v47" stroke="#20312A" stroke-width="5" stroke-linecap="round"/><path d="M20 9h29l-8 10 8 10H20z" fill="#1F6F5C"/>'),
  down: svg(60, 60, '<path d="M30 10v38M13 32l17 17 17-17" fill="none" stroke="#20312A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'),
  iced: svg(76, 76, '<path d="M16 8h44l-5 60H21z" fill="#E4F1F5" stroke="#54655D" stroke-width="3"/><path d="M19 24h38l-3 41H22z" fill="#8FC7DB"/><path d="M25 19h13v13H25zM40 26h12v12H40zM29 38h12v12H29z" fill="#fff" stroke="#6FAFC6" stroke-width="2"/>'),
  bath: svg(76, 76, '<path d="M6 36h64v8c0 14-9 22-22 22H28C15 66 6 58 6 44z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M10 36h56v6H10z" fill="#8FC7DB"/><path d="M16 66l-3 6M60 66l3 6M12 36V18q0-8 8-8 7 0 7 7" fill="none" stroke="#54655D" stroke-width="4" stroke-linecap="round"/><circle cx="36" cy="30" r="6" fill="#E9F4F7" stroke="#8FC7DB" stroke-width="2"/><circle cx="48" cy="28" r="8" fill="#E9F4F7" stroke="#8FC7DB" stroke-width="2"/>'),
  tea: svg(76, 76, '<path d="M26 6q-6 7 0 14M40 4q-6 8 0 16" fill="none" stroke="#7D8B84" stroke-width="4" stroke-linecap="round"/><path d="M58 36h5q8 0 8 9t-10 10h-6" fill="none" stroke="#54655D" stroke-width="5"/><path d="M8 28h50v18q0 20-18 20H26Q8 66 8 46z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M12 32h42v7H12z" fill="#B8733C"/>'),
  mug: svg(76, 76, '<path d="M56 30h7q9 0 9 11t-11 12h-7" fill="none" stroke="#54655D" stroke-width="5"/><path d="M10 16h48v42q0 10-10 10H20q-10 0-10-10z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M27 34q0-8 8-8t8 7q0 5-5 7-3 1-3 5" fill="none" stroke="#1F6F5C" stroke-width="5" stroke-linecap="round"/><circle cx="35" cy="54" r="3.4" fill="#1F6F5C"/>'),
  flask: svg(180, 360, '<rect x="16" y="72" width="148" height="282" rx="30" fill="#1F6F5C"/><path d="M120 72h14q30 0 30 30v222q0 30-30 30h-14z" fill="#195C4C"/><rect x="38" y="12" width="104" height="62" rx="14" fill="#E9EEEA"/><path d="M112 12h16q14 0 14 14v34q0 14-14 14h-16z" fill="#CBD6D0"/><path d="M40 112v196" stroke="#5AA08E" stroke-width="10" stroke-linecap="round"/><path d="M90 170v84M72 186l18-18 18 18M72 238l18 18 18-18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'),
};

/* 입자: 돋보기 반지름을 1로 한 좌표. 온도가 달라도 크기와 개수는 같고 빠르기만 다르다 */
export const N = 54, PR = .096;
const speed = (T) => .1 + T * .0142;
export class Water {
  constructor(seed = 3) {
    let s = seed * 7919 + 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.p = []; this.path = []; let guard = 0;
    while (this.p.length < N && guard++ < 90000) { const a = r() * TAU, d = Math.sqrt(r()) * .9, x = Math.cos(a) * d, y = Math.sin(a) * d; if (this.p.some((q) => Math.hypot(q.x - x, q.y - y) < PR * 1.62)) continue; const b = r() * TAU, m = .6 + r() * .8; this.p.push({ x, y, u: Math.cos(b) * m, v: Math.sin(b) * m }); }
    for (let i = 0; i < 80; i++) this.step(-7, 0); this.path = [];   // 겹친 입자를 밀어 떼어 놓음
  }
  step(T, dt) {
    if (!dt && run.paused) return;   // 잠깐 멈춤
    const P = this.p, s = speed(T) * dt, L = 1 - PR - .02, D = PR * 2; let e = 0;
    for (const q of P) {
      q.x += q.u * s; q.y += q.v * s; const d = Math.hypot(q.x, q.y);
      if (d > L) { const nx = q.x / d, ny = q.y / d, k = q.u * nx + q.v * ny; if (k > 0) { q.u -= 2 * k * nx; q.v -= 2 * k * ny; } q.x = nx * L; q.y = ny * L; }
    }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y; if (dx > D || dx < -D || dy > D || dy < -D) continue; const d = Math.hypot(dx, dy) || 1e-6; if (d >= D) continue;
      const nx = dx / d, ny = dy / d, k = (a.u - b.u) * nx + (a.v - b.v) * ny, o = (D - d) / 2;
      if (k > 0) { a.u -= k * nx; a.v -= k * ny; b.u += k * nx; b.v += k * ny; }
      a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
    }
    for (const q of P) e += q.u * q.u + q.v * q.v; const f = Math.sqrt(P.length / (e || 1)); for (const q of P) { q.u *= f; q.v *= f; }
    this.acc = (this.acc || 0) + dt; if (this.acc > .05) { this.acc = 0; this.path.push([P[0].x, P[0].y]); if (this.path.length > 50) this.path.shift(); }
  }
}

const mix = (a, b, f) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',') + ')';
export const waterColor = (T) => mix([172, 213, 230], [205, 226, 226], Math.min(1, T / 95));

export class World {
  constructor(cv) {
    if (document.fonts && document.fonts.load) document.fonts.load("600 16px 'IBM Plex Sans KR'", '온도℃시간분열의이동평형찬물뜨거운목표0123456789').catch(() => {});
    this.cv = cv; this.c = cv.getContext('2d'); this.V = null; this.q = 1.5; this.slow = 0; this.t = 0;
    let s = 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.blobs = Array.from({ length: 90 }, () => { const d = Math.sqrt(-2 * Math.log(r() * .97 + .02)), a = r() * TAU; return [Math.cos(a) * d, Math.sin(a) * d, r() * TAU, .7 + r() * .7]; });
    this.spr = document.createElement('canvas'); this.spr.width = this.spr.height = 64; const g = this.spr.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(34,46,126,1)'); gr.addColorStop(.45, 'rgba(38,52,138,.55)'); gr.addColorStop(1, 'rgba(44,60,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.light(); run.on((k) => { if (k === 'lite') this.light(); }); new ResizeObserver(() => { this.size(); if (this.onSize) this.onSize(); }).observe(cv);
    const ts = +new URLSearchParams(location.search).get('ts') || 1; /* 점검용 빨리 감기 */ let last = performance.now(); const f = (now) => { requestAnimationFrame(f); const raw = now - last; if (run.lite && raw < 30) return; /* 가볍게: 1초에 30번만 */ const dt = run.paused ? 0 : Math.min(.05 * ts, raw / 1000 * ts); last = now; this.auto(raw); this.t += dt; if (this.onTick) this.onTick(dt); this.draw(dt); }; requestAnimationFrame(f);
  }
  /** 화면 가볍게: 해상도를 낮추고(끄면 되돌림) 입자·움직임도 줄임 */
  light() { this.q = run.lite ? .75 : 1.5; this.low = run.lite; this.slow = 0; this.size(); }
  auto(ms) { if (run.lite) return; if (ms > 300) { this.slow = 0; return; } this.slow = this.slow * .97 + ms * .03; if (this.slow > 27 && this.q > .75) { this.q = this.q > 1 ? 1 : .75; this.slow = 0; this.size(); } else if (this.slow > 27) this.low = true; }
  size() {
    const W = this.W = this.cv.clientWidth || innerWidth, H = this.H = this.cv.clientHeight || innerHeight, d = this.d = Math.min(devicePixelRatio || 1, this.q);
    this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d);
    const tall = this.tall = H > W * 1.05, top = this.top = window.SimBridge?.app ? 92 : W <= 1180 ? 206 : 156;
    const ty = this.ty = Math.round(H * (tall ? this.deskTall || .7 : this.deskWide || .78)), k = this.k = Math.min(1.25, W / (tall ? 900 : 1366), H / (tall ? 900 : 768));
    const tw = this.tw = Math.min(W * (tall ? .42 : .3), (ty + 36 * k - top - 78 * k) / .92), th = this.th = tw * .95;
    this.tank = [tall ? W * .26 : W * .264, tall ? W * .74 : W * .736].map((x) => ({ x, y: ty + 36 * k - th, w: tw, h: th }));
    this.R3 = Math.min(W * (tall ? .145 : .092), (ty - top) * .285); this.X3 = [.183, .5, .817].map((f) => W * f); this.Y3 = top + this.R3 + 14 * k;
    if (tall) this.Y3 += 40 * k; this.slotY = this.Y3 + this.R3 + 82 * k; this.homeY = tall ? ty + (H - ty) * .36 : ty + (H - ty) * .4;
    this.tr = Math.max(38, 50 * k);
    const b = this.bg = document.createElement('canvas'); b.width = this.cv.width; b.height = this.cv.height; const c = b.getContext('2d'); c.scale(d, d);
    let g = c.createLinearGradient(0, 0, 0, ty); g.addColorStop(0, '#CFE0DC'); g.addColorStop(1, '#E6F0ED'); c.fillStyle = g; c.fillRect(0, 0, W, ty);
    c.fillStyle = '#D3E2DE'; c.fillRect(0, ty - 26 * k, W, 26 * k);
    g = c.createLinearGradient(0, ty, 0, H); g.addColorStop(0, '#CDB48E'); g.addColorStop(1, '#BB9F76'); c.fillStyle = g; c.fillRect(0, ty, W, H - ty); c.fillStyle = '#DCC6A3'; c.fillRect(0, ty, W, 7 * k);
    c.strokeStyle = 'rgba(120,90,50,.13)'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { const y = ty + (H - ty) * i / 5; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y - 7, W * .6, y + 8, W, y - 2); c.stroke(); }
  }
  inkSigma(T, t) { return (6 + T * .95) * Math.sqrt(Math.max(0, t)); }
  shadow(x, y, w) { const c = this.c; c.fillStyle = 'rgba(80,58,28,.22)'; c.beginPath(); c.ellipse(x, y, w, w * .09, 0, 0, TAU); c.fill(); }
  tankPath(t, top) { const c = this.c, l = t.x - t.w / 2, r = t.x + t.w / 2, b = t.y + t.h, q = 34 * this.k; c.beginPath(); c.moveTo(l, top); c.lineTo(l, b - q); c.quadraticCurveTo(l, b, l + q, b); c.lineTo(r - q, b); c.quadraticCurveTo(r, b, r, b - q); c.lineTo(r, top); }
  drawTank(t, o) {
    const c = this.c, k = this.k, lv = t.y + t.h * .16; this.shadow(t.x, t.y + t.h, t.w * .56);
    this.tankPath(t, lv); c.closePath(); c.fillStyle = waterColor(o.T); c.fill();
    if (o.ink > 0) {
      c.save(); this.tankPath(t, lv); c.closePath(); c.clip(); const f = t.w / 400, s = this.inkSigma(o.T, o.ink) * f, cy = lv + (14 + Math.min(130, o.ink * 62)) * f, w = t.w / 2, r = (20 + s * .62), a = Math.max(.1, Math.min(.8, 26 * f / (s + 18 * f)));
      const fold = (v, A, B) => { const z = B - A; let u = ((v - A) % (2 * z) + 2 * z) % (2 * z); return A + (u > z ? 2 * z - u : u); };
      c.globalAlpha = a; for (const q of this.blobs) { const x = fold(t.x + q[0] * s + Math.sin(this.t * .5 + q[2]) * s * .16, t.x - w, t.x + w), y = fold(cy + q[1] * s * .8 + Math.cos(this.t * .42 + q[2] * 2) * s * .16, lv, t.y + t.h), z = r * q[3]; c.drawImage(this.spr, x - z, y - z, z * 2, z * 2); }
      c.restore();
    }
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(t.x - t.w / 2 + 5 * k, lv); c.lineTo(t.x + t.w / 2 - 5 * k, lv); c.stroke();
    if (o.T > 38) { const n = Math.min(1, (o.T - 38) / 40); c.lineCap = 'round'; c.lineWidth = 7 * k; for (let i = 0; i < 3; i++) { const p = (this.t * .28 + i / 3) % 1, x = t.x + (i - 1) * t.w * .24, y = lv - 6 * k - p * t.h * .2; c.strokeStyle = `rgba(255,255,255,${Math.sin(p * Math.PI) * .75 * n})`; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 9 * k * Math.sin(this.t * 1.4 + i), y - 13 * k, x, y - 26 * k); c.stroke(); } }
    this.tankPath(t, t.y); c.strokeStyle = '#fff'; c.lineWidth = 9 * k; c.lineCap = 'round'; c.stroke(); this.tankPath(t, t.y); c.strokeStyle = 'rgba(84,101,93,.35)'; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 8 * k; c.beginPath(); c.moveTo(t.x - t.w / 2 + 19 * k, lv + 24 * k); c.lineTo(t.x - t.w / 2 + 19 * k, t.y + t.h * .72); c.stroke();
  }
  lens(o) {
    const c = this.c, k = this.k, { x, y, R, w, T } = o, r = PR * R; if (o.stem) { c.strokeStyle = INK; c.lineWidth = 13 * k; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x, y + R); c.lineTo(x, y + R + o.stem); c.stroke(); }
    c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = '#93C5D4'; c.fill(); c.clip();
    if (o.path && w.path.length > 2) { c.strokeStyle = 'rgba(32,49,42,.75)'; c.lineWidth = Math.max(2, r * .42); c.lineJoin = 'round'; c.beginPath(); w.path.forEach((p, i) => (i ? c.lineTo(x + p[0] * R, y + p[1] * R) : c.moveTo(x + p[0] * R, y + p[1] * R))); c.stroke(); }
    const L = R * (.012 + T * .0019); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = r * .75; c.lineCap = 'round'; c.beginPath();
    for (const p of w.p) { const m = Math.hypot(p.u, p.v) || 1, ex = x + (p.x - p.u / m * PR) * R, ey = y + (p.y - p.v / m * PR) * R; c.moveTo(ex, ey); c.lineTo(ex - p.u * L, ey - p.v * L); } c.stroke();
    c.lineWidth = Math.max(1.4, r * .16); c.strokeStyle = '#fff'; c.fillStyle = '#2F7F96'; c.beginPath(); for (const p of w.p) { const X = x + p.x * R, Y = y + p.y * R; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } c.fill(); c.stroke();
    if (o.path) { const p = w.p[0]; c.fillStyle = INK; c.beginPath(); c.arc(x + p.x * R, y + p.y * R, r, 0, TAU); c.fill(); c.stroke(); }
    c.restore(); c.strokeStyle = INK; c.lineWidth = 8 * k; c.beginPath(); c.arc(x, y, R + 2 * k, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4 * k; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, R - 9 * k, 3.5, 4.3); c.stroke();
  }
  tool(o) {   // 노란 테두리 = 지금 끌 수 있는 것
    const c = this.c, r = (o.r || this.tr) * (o.held ? 1.08 : 1), im = ART[o.art], h = r * 1.2, w = h * (im.width / im.height || 1);
    if (o.held) { c.fillStyle = 'rgba(32,49,42,.18)'; c.beginPath(); c.arc(o.x, o.y + r * .16, r, 0, TAU); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.fill(); c.strokeStyle = o.fixed ? MAIN : TOOL; c.lineWidth = Math.max(5, 6 * this.k); c.stroke();
    if (im.complete && im.width) c.drawImage(im, o.x - w / 2, o.y - h / 2, w, h);
  }
  ring(o) { const c = this.c; c.setLineDash([11 * this.k, 9 * this.k]); c.lineWidth = 4; c.strokeStyle = o.hot ? MAIN : SUB; c.fillStyle = o.hot ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]); }
  dropper(x, y, full) {
    const c = this.c, k = this.k; c.fillStyle = SUB; c.beginPath(); c.roundRect(x - 13 * k, y, 26 * k, 26 * k, 8 * k); c.fill();
    const p = (a) => { c.beginPath(); c.moveTo(x - 10 * k, y + a * k); c.lineTo(x + 10 * k, y + a * k); c.lineTo(x + 10 * k, y + 68 * k); c.lineTo(x + 3 * k, y + 88 * k); c.lineTo(x - 3 * k, y + 88 * k); c.lineTo(x - 10 * k, y + 68 * k); c.closePath(); };
    p(26); c.fillStyle = '#fff'; c.fill(); p(full ? 40 : 66); c.fillStyle = '#2C3A8C'; c.fill(); p(26); c.strokeStyle = SUB; c.lineWidth = 2.5; c.stroke();
  }
  bar(b) { const c = this.c, k = this.k, [A, B] = this.tank; c.strokeStyle = SUB; c.lineWidth = 11 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(A.x, b.y); c.lineTo(B.x, b.y); c.stroke(); this.dropper(A.x, b.y, b.full); this.dropper(B.x, b.y, b.full); }
  bottle(o) { const c = this.c, im = ART.flask; this.shadow(o.x, o.floor, o.w * .55); c.save(); c.beginPath(); c.roundRect(o.x - o.w * .43, o.y + o.h * .19, o.w * .86, o.h * .8, o.w * .18); c.roundRect(o.x - o.w * .31, o.y + o.h * .02, o.w * .62, o.h * .19, o.w * .08); c.strokeStyle = TOOL; c.lineWidth = 13 * this.k; c.stroke(); c.restore(); if (im.complete && im.width) c.drawImage(im, o.x - o.w / 2, o.y, o.w, o.h); }
  draw() {
    const c = this.c, V = this.V; c.setTransform(1, 0, 0, 1, 0, 0); if (this.clear) c.clearRect(0, 0, this.cv.width, this.cv.height); else c.drawImage(this.bg, 0, 0); if (!V) return; c.setTransform(this.d, 0, 0, this.d, 0, 0);
    if (V.back) V.back(c, this); if (V.bar) this.bar(V.bar); (V.tanks || []).forEach((o, i) => this.drawTank(this.tank[i], o));
    if (V.arrow) { const a = V.arrow, k = this.k; c.strokeStyle = SUB; c.lineWidth = 8 * k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a.x1, a.y); c.lineTo(a.x2, a.y); c.moveTo(a.x2 - 18 * k, a.y - 14 * k); c.lineTo(a.x2, a.y); c.lineTo(a.x2 - 18 * k, a.y + 14 * k); c.stroke(); }
    (V.rings || []).forEach((o) => this.ring(o)); (V.dots || []).forEach((o) => { c.strokeStyle = SUB; c.lineWidth = 5 * this.k; c.lineCap = 'round'; c.setLineDash([1, 15 * this.k]); c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(o[2], o[3]); c.stroke(); c.setLineDash([]); });
    (V.lenses || []).forEach((o) => this.lens(o));
    if (V.flask) this.bottle(V.flask);
    if (V.front) V.front(c, this); (V.tools || []).forEach((o) => this.tool(o));
  }
  /** 휴대폰 앱에서는 화면을 줄여 보여 주므로 15% 크게 */
  font(px, w = 600) { const z = window.SimBridge?.app ? Math.max(17, px * 1.15) : Math.max(14, px); return `${w} ${Math.round(z)}px 'IBM Plex Sans KR','Malgun Gothic',sans-serif`; }
  /** 굵은 화살표(열의 이동 등) */
  arrow(x1, y1, x2, y2, w, col) {
    const c = this.c, L = Math.hypot(x2 - x1, y2 - y1), h = Math.min(L * .5, w * 1.5); c.save(); c.translate(x1, y1); c.rotate(Math.atan2(y2 - y1, x2 - x1)); c.fillStyle = col; c.beginPath(); c.moveTo(0, -w / 2); c.lineTo(L - h, -w / 2); c.lineTo(L - h, -w); c.lineTo(L, 0); c.lineTo(L - h, w); c.lineTo(L - h, w / 2); c.lineTo(0, w / 2); c.closePath(); c.fill(); c.restore();
  }
  /** 온도 그래프. g = { x, y, w, h, tMax, lo, hi, series:[{p:[[t,T]…], col, dash, name}], hline, vline } → 좌표 함수 반환 */
  graphXY(g) { const l = 58, r = 24, t = 44, b = 46; return { X: (v) => g.x + l + (g.w - l - r) * v / g.tMax, Y: (v) => g.y + g.h - b - (g.h - t - b) * (v - g.lo) / (g.hi - g.lo), T: (x) => (x - g.x - l) / (g.w - l - r) * g.tMax, V: (y) => g.lo + (g.y + g.h - b - y) / (g.h - t - b) * (g.hi - g.lo) }; }
  graph(g) {
    const c = this.c, { X, Y } = this.graphXY(g); c.fillStyle = INK; c.beginPath(); c.roundRect(g.x - 8, g.y - 8, g.w + 16, g.h + 16, 26); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 18); c.fill();
    c.lineWidth = 1; c.strokeStyle = '#DDE5E0'; c.font = this.font(15); c.fillStyle = SUB; c.textBaseline = 'middle'; const ys = g.yStep || 10, xs = g.xStep || 1;
    for (let v = 0; v <= g.tMax + 1e-6; v += xs) { c.beginPath(); c.moveTo(X(v), Y(g.lo)); c.lineTo(X(v), Y(g.hi)); c.stroke(); c.textAlign = 'center'; c.fillText(v, X(v), Y(g.lo) + 14); }
    for (let v = g.lo; v <= g.hi + 1e-6; v += ys) { c.beginPath(); c.moveTo(X(0), Y(v)); c.lineTo(X(g.tMax), Y(v)); c.stroke(); c.textAlign = 'right'; c.fillText(v, X(0) - 8, Y(v)); }
    c.strokeStyle = SUB; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X(0), Y(g.hi) - 4); c.lineTo(X(0), Y(g.lo)); c.lineTo(X(g.tMax) + 4, Y(g.lo)); c.stroke();
    c.textAlign = 'left'; c.fillText(g.yName || '온도(℃)', g.x + 12, g.y + 20); c.textAlign = 'right'; c.fillText(g.xName || '시간(분)', g.x + g.w - 14, g.y + g.h - 13);
    let nx = g.x + g.w - 16; [...g.series].reverse().forEach((s) => { if (!s.name) return; c.font = this.font(16, 700); c.textAlign = 'right'; c.fillStyle = s.col; c.fillText(s.name, nx, g.y + 20); nx -= c.measureText(s.name).width; c.lineWidth = 5; c.strokeStyle = s.col; c.setLineDash([]); c.beginPath(); c.moveTo(nx - 28, g.y + 20); c.lineTo(nx - 8, g.y + 20); c.stroke(); nx -= 44; });
    if (g.hline !== undefined) { c.setLineDash([9, 7]); c.strokeStyle = MAIN; c.lineWidth = 3; c.beginPath(); c.moveTo(X(0), Y(g.hline)); c.lineTo(X(g.tMax), Y(g.hline)); c.stroke(); c.setLineDash([]); if (g.hname) { c.font = this.font(16, 700); c.fillStyle = MAIN; c.textAlign = 'right'; c.fillText(g.hname, X(g.tMax) - 6, Y(g.hline) - 13); } }
    c.lineJoin = c.lineCap = 'round'; g.series.forEach((s) => { if (s.p.length < 1) return; c.strokeStyle = s.col; c.globalAlpha = s.dim ? .4 : 1; c.lineWidth = s.dash ? 3 : 4.5; c.setLineDash(s.dash ? [3, 10] : []); c.beginPath(); s.p.forEach((q, i) => (i ? c.lineTo(X(q[0]), Y(q[1])) : c.moveTo(X(q[0]), Y(q[1])))); c.stroke(); c.setLineDash([]); if (!s.dash && !s.noend) { const e = s.p[s.p.length - 1]; c.fillStyle = s.col; c.beginPath(); c.arc(X(e[0]), Y(e[1]), 6, 0, TAU); c.fill(); } c.globalAlpha = 1; });
    if (g.vline !== undefined) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(X(g.vline), Y(g.hi)); c.lineTo(X(g.vline), Y(g.lo)); c.stroke(); }
  }
}
