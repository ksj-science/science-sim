// SkyWorld — '태양계' 단원 공통 그리기(캔버스): 밤하늘·낮 배경, 관측자가 본 하늘, 별의 궤적, 지구본, 돌리는 다이얼
//   관측자는 우리나라(37.5°N). 북극성은 천구의 북극에 둔다. 시간은 항성시(시) 기준.
import { World, INK, SUB, TOOL, MAIN } from './heat-world.js';
import { CONSTELLATIONS } from './stars.js';
const TAU = Math.PI * 2, D = Math.PI / 180, LAT = 37.5 * D, SP = Math.sin(LAT), CP = Math.cos(LAT);
export const NIGHT = '#0E1A33';
/** 대륙 윤곽 [위도, 경도] — 어림값 */
const LAND = [
 [[70,30],[72,60],[76,100],[72,140],[66,180],[60,165],[52,157],[46,142],[42,131],[38,129],[35,129],[34.5,126.5],[37.5,126.5],[39.5,125],[40,122],[37,122],[31,122],[22,114],[21,108],[10,106],[8,100],[1,104],[10,98],[16,95],[22,90],[20,86],[15,80],[8,77],[20,73],[25,67],[25,57],[22,59],[13,44],[12,43],[20,40],[30,33],[36,36],[37,27],[41,29],[41,41],[46,37],[46,30],[40,20],[45,13],[38,16],[44,8],[43,4],[43,-2],[37,-9],[43,-9],[48,-4],[51,2],[54,8],[57,9],[59,6],[63,6],[70,20]],
 [[31,131],[34,136],[35,140],[41,141],[45,142],[43,145],[40,140],[36,136],[33,130]],
 [[50,-5],[53,1],[58,-3],[57,-6]],
 [[37,10],[32,32],[30,33],[12,44],[11,51],[-2,41],[-11,40],[-25,35],[-34,26],[-35,19],[-17,12],[-6,12],[4,9],[5,-5],[4,-8],[10,-15],[21,-17],[28,-13],[36,-6]],
 [[70,-160],[71,-156],[70,-140],[69,-115],[68,-95],[62,-85],[55,-82],[58,-65],[52,-56],[47,-53],[45,-64],[41,-70],[35,-76],[31,-81],[25,-80],[30,-84],[29,-95],[22,-97],[19,-96],[21,-87],[15,-88],[9,-79],[8,-83],[16,-95],[23,-110],[32,-117],[40,-124],[48,-125],[58,-136],[60,-147],[57,-157],[60,-165],[65,-168]],
 [[60,-44],[70,-22],[82,-30],[82,-60],[76,-70],[68,-53]],
 [[12,-72],[10,-62],[5,-52],[-5,-35],[-13,-38],[-23,-42],[-33,-52],[-39,-58],[-42,-64],[-52,-68],[-55,-68],[-50,-75],[-40,-73],[-30,-71],[-18,-70],[-14,-76],[-5,-81],[2,-79],[8,-77]],
 [[-11,131],[-12,137],[-17,140],[-11,142],[-19,147],[-28,153],[-38,149],[-38,141],[-32,134],[-34,123],[-31,115],[-22,114],[-14,127]],
 [[1,109],[7,117],[1,119],[-4,114],[-3,110]],
 [[-12,49],[-25,47],[-24,44],[-16,44]]
];
/* 별: a 적경(rad), sd·cd 적위, m 밝기(0 흐림 ~ 1 밝음), con 별자리 */
export const STARS = [];
export const CONS = CONSTELLATIONS.filter((c) => c.name).map((c) => { const o = { id: c.id, name: c.name, s: {}, lines: c.lines };
  for (const k in c.stars) { const [h, m, d, g] = c.stars[k], s = { a: (h + m / 60) * 15 * D, dec: d, sd: Math.sin(d * D), cd: Math.cos(d * D), m: Math.max(.35, 1 - g * .16), con: c.id }; o.s[k] = s; STARS.push(s); }
  let x = 0, y = 0, z = 0; for (const k in o.s) { const s = o.s[k]; x += s.cd * Math.cos(s.a); y += s.cd * Math.sin(s.a); z += s.sd; } const L = Math.hypot(x, y, z); o.c = { a: Math.atan2(y, x), sd: z / L, cd: Math.hypot(x, y) / L, dec: Math.asin(z / L) / D }; return o; });
export const POLARIS = { a: 0, dec: 90, sd: 1, cd: 0, m: .95, con: 'polaris' }; STARS.push(POLARIS);
{ let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 230; i++) { const sd = r() * 2 - 1; STARS.push({ a: r() * TAU, sd, cd: Math.sqrt(1 - sd * sd), dec: Math.asin(sd) / D, m: .12 + r() ** 2 * .4 }); } }
/** 항성시 lst(시)일 때 별의 [동, 북, 위] */
export const enu = (s, lst) => { const H = lst * 15 * D - s.a, c = Math.cos(H); return [-s.cd * Math.sin(H), s.sd * CP - s.cd * c * SP, s.sd * SP + s.cd * c * CP]; };

export class SkyWorld extends World {
  size() { super.size(); this.paint(); }
  setMode(m) { if (m !== this.mode) { this.mode = m; document.body.classList.toggle('night', m !== 'day'); this.paint(); } }
  paint() {
    const b = this.bg, c = b.getContext('2d'), { W, H, d, ty, k } = this; c.setTransform(d, 0, 0, d, 0, 0); const day = this.mode === 'day', g = c.createLinearGradient(0, 0, 0, day ? ty : H);
    if (day) { g.addColorStop(0, '#BFDDE6'); g.addColorStop(1, '#E4F1EE'); } else { g.addColorStop(0, '#0B1530'); g.addColorStop(1, '#1C3158'); }
    c.fillStyle = g; c.fillRect(0, 0, W, H); if (day) { c.fillStyle = '#A9C79A'; c.beginPath(); c.moveTo(0, ty + 8 * k); c.quadraticCurveTo(W * .5, ty - 34 * k, W, ty + 8 * k); c.lineTo(W, H); c.lineTo(0, H); c.fill(); }
  }
  text(t, x, y, px, col, al = 'center', w = 700) { const c = this.c; c.font = this.font(px, w); c.textAlign = al; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,20,44,.85)'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  /** 관측자가 본 하늘. b = {x, y, w, h}(h는 지평선까지 + ground), o = { span(세로로 보이는 높이 = 2tan(고도/2)), day·shade(낮·햇빛 가림), extra(c, pr) 덧그리기, az, lst, trail(시간), names, ground(땅 높이), marks, arrows, dim, polaris } */
  sky(b, o, c = this.c) {
    const gh = o.ground ?? b.h * .16, hy = b.y + b.h - gh, cx = b.x + b.w / 2, s = Math.min((hy - b.y) / (o.span || 1.27), b.w / 1.86), a = o.az * D, sa = Math.sin(a), ca = Math.cos(a);
    const pr = (p) => { const z = p[0] * sa + p[1] * ca, q = 2 / (1 + Math.max(-.9, z)) * s; return [cx + (p[0] * ca - p[1] * sa) * q, hy - p[2] * q, z]; }, big = Math.max(.7, Math.min(1.3, b.w / 700));
    c.save(); c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, o.round || 0); c.clip();
    if (o.fill) { const g = c.createLinearGradient(0, b.y, 0, hy); g.addColorStop(0, o.day ? '#5FA9D8' : o.shade ? '#1D3D6B' : '#0B1530'); g.addColorStop(1, o.day ? '#C4E2EE' : o.shade ? '#4A7AA8' : '#24406E'); c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h); }
    const see = (q) => q[2] > -.35 && q[0] > b.x - 40 && q[0] < b.x + b.w + 40 && q[1] > b.y - 40 && q[1] < hy + 30, heads = [];
    if (o.trail > .02) for (const L of [0, 1]) {
      c.beginPath(); for (const st of STARS) { if ((st.m > .5) !== !!L) continue; const n = Math.max(2, Math.ceil(o.trail / .2)); let on = false, p0, p1; for (let i = 0; i <= n; i++) { const p = enu(st, o.lst - o.trail * (1 - i / n)), q = pr(p); if (p[2] > -.05 && see(q)) { if (on) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); on = true; p0 = p1; p1 = q; } else on = false; }
        if (L && on && p0 && o.arrows && st.cd > .02) heads.push([p1, Math.atan2(p1[1] - p0[1], p1[0] - p0[0])]); }
      c.strokeStyle = L ? 'rgba(255,240,190,.85)' : 'rgba(190,210,250,.4)'; c.lineWidth = (L ? 2.6 : 1.6) * big; c.lineCap = 'round'; c.stroke();
    }
    const P = new Map(); if (!o.day) for (const st of STARS) { const p = enu(st, o.lst); if (p[2] < -.05) continue; const q = pr(p); if (see(q)) P.set(st, q); }
    if (o.lines !== false) { c.strokeStyle = 'rgba(150,185,240,.75)'; c.lineWidth = 1.6 * big; c.beginPath(); for (const k of CONS) for (const [i, j] of k.lines) { const p = P.get(k.s[i]), q = P.get(k.s[j]); if (p && q) { c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } } c.stroke(); }
    c.fillStyle = '#fff'; for (const [st, q] of P) { const r = (.7 + st.m * 2.6) * big; c.globalAlpha = Math.min(1, .35 + st.m); c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = '#FFF0BE'; const h = 11 * big; for (const [q, t] of heads) { c.beginPath(); c.moveTo(q[0] + Math.cos(t) * h, q[1] + Math.sin(t) * h); c.lineTo(q[0] + Math.cos(t + 2.4) * h * .8, q[1] + Math.sin(t + 2.4) * h * .8); c.lineTo(q[0] + Math.cos(t - 2.4) * h * .8, q[1] + Math.sin(t - 2.4) * h * .8); c.fill(); }
    if (o.extra) o.extra(c, pr, big);
    if (o.names && !o.day) { const used = [], mid = b.x + b.w / 2, L = o.nameFix ? [...CONS].sort((m, n) => Math.abs(pr(enu(m.c, o.lst))[0] - mid) - Math.abs(pr(enu(n.c, o.lst))[0] - mid)) : CONS; for (const k of L) { if (o.only && !o.only.includes(k.id)) continue; const p = enu(k.c, o.lst); if (p[2] < .06) continue; const q = pr(p); if (o.nameFix && q[1] > b.y - 20) q[1] = Math.min(hy - 26, Math.max(b.y + o.nameTop, q[1])); if (!see(q) || q[1] < (o.nameTop ? b.y + o.nameTop : b.y + 20) || q[1] > hy - 26) continue; let y = q[1] + 6; const w = k.name.length * 9 + 12; if (q[0] - w < b.x || q[0] + w > b.x + b.w || used.some((u) => Math.abs(u[0] - q[0]) < w + u[2] && Math.abs(u[1] - y) < 24)) continue; used.push([q[0], y, w]); this.text(k.name, q[0], y, 16, '#CFE0FF', 'center', 600); } }
    if (o.polaris) { const q = P.get(POLARIS); if (q) this.text('북극성', q[0], q[1] - 22, 17, '#fff'); }
    c.fillStyle = o.day ? '#5F8F5A' : '#0A1226'; c.beginPath(); c.moveTo(b.x, b.y + b.h); for (let i = 0; i <= 40; i++) { const x = b.x + b.w * i / 40, z = (x - cx) / s, w = a + 2 * Math.atan(z / 2); c.lineTo(x, hy - (5 + 5 * Math.sin(w * 3) + 4 * Math.sin(w * 8 + 1) + 2 * Math.sin(w * 17)) * big); } c.lineTo(b.x + b.w, b.y + b.h); c.fill();
    if (o.marks) { const N = ['북', '북동', '동', '남동', '남', '남서', '서', '북서']; for (let i = 0; i < 8; i++) { let e = ((i * 45 - o.az + 540) % 360) - 180; if (Math.abs(e) > 84) continue; const x = cx + 2 * Math.tan(e * D / 2) * s; if (x < b.x + 14 || x > b.x + b.w - 14) continue; this.text(N[i], x, hy + 18 * Math.max(1, big), i % 2 ? 15 : 21, i % 2 ? '#9FB3D6' : '#fff'); } }
    c.restore(); return { hy, s, P };
  }
  /** 지구본. el: 보는 높이(0 옆, 90 북극 위), rot: 자전한 각도(°). 우리나라는 rot = 0일 때 앞(아래) 가운데 → 우리나라 자리를 돌려줌 */
  globe(cx, cy, R, el, rot) {
    const c = this.c, se = Math.sin(el * D), ce = Math.cos(el * D), at = (la, lo) => { const l = (lo - 127 + rot - 90) * D, cl = Math.cos(la * D), x = cl * Math.cos(l), y = cl * Math.sin(l), z = Math.sin(la * D); return [x, y * se + z * ce, z * se - y * ce]; };
    let g = c.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R); g.addColorStop(0, '#7DB8E0'); g.addColorStop(1, '#2F6FA8'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.save(); c.clip(); c.fillStyle = '#7FB069'; for (const pl of LAND) { const p = pl.map((q) => at(q[0], q[1])); if (!p.some((q) => q[2] > .02)) continue; c.beginPath(); p.forEach((q, i) => { let [x, y, z] = q; if (z < 0) { const m = Math.hypot(x, y) || 1; x /= m; y /= m; } const X = cx + x * R, Y = cy - y * R; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill(); }
    c.fillStyle = '#EEF4F6'; c.beginPath(); for (let i = 0; i < 40; i++) { const q = at(-68, i * 9); if (q[2] < 0) { const m = Math.hypot(q[0], q[1]); q[0] /= m; q[1] /= m; } i ? c.lineTo(cx + q[0] * R, cy - q[1] * R) : c.moveTo(cx + q[0] * R, cy - q[1] * R); } if (el < 60) c.fill();
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.setLineDash([5, 6]); c.beginPath(); let on = false; for (let i = 0; i <= 72; i++) { const q = at(0, i * 5); if (q[2] > -.01) { on ? c.lineTo(cx + q[0] * R, cy - q[1] * R) : c.moveTo(cx + q[0] * R, cy - q[1] * R); on = true; } else on = false; } c.stroke(); c.setLineDash([]); c.restore();
    const n = at(90, 0), k = at(37.5, 127); return { x: cx + k[0] * R, y: cy - k[1] * R, pole: { x: cx + n[0] * R, y: cy - n[1] * R } };
  }
  /** 지구(북반구)에서 본 달. th: 태양에서 잰 달의 각도(0 삭, 90 상현, 180 망). o.ball: 스타이로폼 공, o.dim: 어두운 면의 색 */
  moon(x, y, r, th, o = {}) {
    const c = this.c; th = ((th % 360) + 360) % 360; const w = th <= 180, k = Math.cos(th * D); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = o.dim || '#2B3550'; c.fill(); c.clip();
    if (th > .5 && th < 359.5) {
      c.beginPath(); c.arc(x, y, r + 1, -Math.PI / 2, Math.PI / 2, !w); c.ellipse(x, y, Math.max(.01, Math.abs(k) * r), r + 1, 0, Math.PI / 2, -Math.PI / 2, w ? k > 0 : k <= 0); c.closePath(); c.fillStyle = o.ball ? '#FFFDF6' : '#F6EFD8'; c.fill();
      if (!o.ball) { c.clip(); c.fillStyle = 'rgba(120,112,96,.32)'; for (const [a, b, s] of [[-.38, -.32, .26], [.1, -.42, .17], [.34, -.2, .2], [.52, .06, .13], [-.5, .1, .2], [-.12, .34, .15], [.2, .16, .12]]) { c.beginPath(); c.arc(x + a * r, y + b * r, s * r, 0, TAU); c.fill(); } }
    }
    c.restore(); c.strokeStyle = 'rgba(190,205,240,.55)'; c.lineWidth = Math.max(1, r * .03); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  }
  /** 위에서 본 공·달: 빛(오른쪽)을 받는 반쪽이 밝음 */
  half(x, y, r, o = {}) { const c = this.c; c.fillStyle = o.dim || '#39435F'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (!o.off) { c.fillStyle = o.lit || '#F6EFD8'; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, Math.PI / 2); c.fill(); } c.strokeStyle = 'rgba(200,215,245,.7)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  /** 끌 수 있는 글자 카드. o = {x, y, w, h} (가운데 자리) */
  tag(o, t, held, col = TOOL) { const c = this.c, w = o.w * (held ? 1.04 : 1), h = o.h; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(o.x - w / 2, o.y - h / 2, w, h, h / 2); c.fill(); c.strokeStyle = col; c.lineWidth = 5; c.stroke(); c.font = this.font(18, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(t, o.x, o.y + 1); }
  /** 돌리는 다이얼. q = {x, y, r}, a: 손잡이 각도(° 위에서 시계 방향), lines: 가운데 글 */
  dial(q, a, lines, o = {}) {
    const c = this.c, { x, y, r } = q; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (o.fill) { c.fillStyle = '#CFE6DE'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.min(360, o.fill) * D); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * .66, 0, TAU); c.fill(); }
    c.strokeStyle = SUB; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 24; i++) { const t = i * 15 * D, m = i % 6 ? .9 : .84; c.moveTo(x + Math.sin(t) * r * m, y - Math.cos(t) * r * m); c.lineTo(x + Math.sin(t) * r * .97, y - Math.cos(t) * r * .97); } c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; if (o.names) { c.font = this.font(r * .27, 700); o.names.forEach((n, i) => c.fillText(n, x + Math.sin(i * 90 * D) * r * .55, y - Math.cos(i * 90 * D) * r * .55)); }
    lines.forEach((t, i) => { c.font = this.font(r * (i ? .26 : .3), 700); c.fillStyle = i ? MAIN : INK; c.fillText(t, x, y + (i - (lines.length - 1) / 2) * r * .36); });
    if (o.needle) { c.strokeStyle = '#C2412D'; c.lineWidth = r * .09; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a * D) * r * .3, y - Math.cos(a * D) * r * .3); c.stroke(); }
    if (o.on !== false) this.knob(this.dialKnob(q, a), o.held);
  }
  dialKnob(q, a) { return { x: q.x + Math.sin(a * D) * q.r, y: q.y - Math.cos(a * D) * q.r }; }
  knob(p, held, r = 21) { const c = this.c; r = Math.max(19, r * this.k) * (held ? 1.12 : 1); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.strokeStyle = TOOL; c.lineWidth = Math.max(6, 8 * this.k); c.stroke(); c.fillStyle = INK; for (const [i, j] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { c.beginPath(); c.arc(p.x + i, p.y + j, 2, 0, TAU); c.fill(); } }
  /** 글자 카드(동그라미) */
  card(o, t) { const c = this.c, r = (o.r || 30) * (o.held ? 1.1 : 1); c.fillStyle = o.done ? MAIN : '#fff'; c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.fill(); if (!o.done) { c.strokeStyle = TOOL; c.lineWidth = 6; c.stroke(); } c.font = this.font(r * .8, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.done ? '#fff' : INK; c.fillText(t, o.x, o.y + 1); }
  spin(cx, cy, r, a0, a1, col, w = 5) { const c = this.c; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, r, -a0 * D, -a1 * D, a1 > a0); c.stroke(); const t = a1 * D, s = a1 > a0 ? 1 : -1, x = cx + r * Math.cos(t), y = cy - r * Math.sin(t), h = w * 3, f = Math.atan2(-Math.cos(t) * s, -Math.sin(t) * s); c.beginPath(); c.moveTo(x + Math.cos(f) * h, y + Math.sin(f) * h); c.lineTo(x + Math.cos(f + 2.1) * h * .8, y + Math.sin(f + 2.1) * h * .8); c.lineTo(x + Math.cos(f - 2.1) * h * .8, y + Math.sin(f - 2.1) * h * .8); c.fill(); }
}
