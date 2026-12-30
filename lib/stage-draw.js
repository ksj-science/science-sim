// StageDraw — 실험대 장면에서 되풀이되는 그림: 답 카드·빈칸·그림 붙이기·유리 기구·전열기
import { INK, TOOL, MAIN, SUB, ART } from './heat-world.js';
const TAU = Math.PI * 2;
/** 끌 수 있는 카드(노란 테두리) / ok면 초록 테두리(놓인 답). q = {x, y(가운데), w, h} */
export function card(W, c, q, t, ok) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, q.h / 2); c.fill(); c.strokeStyle = ok ? MAIN : TOOL; c.lineWidth = 4.5; c.stroke(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
  /* 글이 칸보다 길면 조금 줄이고, 그래도 길면 두 줄로 */
  let z = Math.max(window.SimBridge?.app ? 20 : 16, 18 * W.k), L = [t]; const m = () => { c.font = W.font(z); return Math.max(...L.map((v) => c.measureText(v).width)); }, max = q.w - 24; let w = m();
  if (w > max) { if (max / w > .86) z *= max / w; else { const p = String(t).split(' '); let b = 1e9, k = 0; for (let i = 1; i < p.length; i++) { const d = Math.abs(p.slice(0, i).join(' ').length - p.slice(i).join(' ').length); if (d < b) { b = d; k = i; } } if (k) L = [p.slice(0, k).join(' '), p.slice(k).join(' ')]; z = Math.min(z, q.h * .34); w = m(); if (w > max + 8) z *= (max + 8) / w; } m(); }
  L.forEach((v, i) => c.fillText(v, q.x, q.y + 1 + (i - (L.length - 1) / 2) * z * 1.16)); }
/** 카드를 놓을 빈칸 */
export function slot(c, q, hot, lit) { const n = !lit && document.body.classList.contains('night');   // lit: 밤 장면이라도 흰 상자 위에 놓인 칸
   c.setLineDash([9, 7]); c.fillStyle = hot ? '#fff' : n ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.55)'; c.strokeStyle = hot ? MAIN : n ? 'rgba(255,255,255,.75)' : SUB; c.lineWidth = 3; c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, q.h / 2); c.fill(); c.stroke(); c.setLineDash([]); }
export function img(c, a, x, y, w, h) { const m = ART[a]; if (m && m.complete && m.width) c.drawImage(m, x - w / 2, y - h / 2, w, h); }
/** 비커·시험관: x = 가운데, y = 바닥. o = {lv: 액체 높이, col: 액체 색, q: 바닥 둥글기, in: (c) => 액체 속 그림} */
export function glass(W, c, x, y, w, h, o = {}) {
  const k = W.k, l = x - w / 2, q = Math.min(w / 2, o.q ?? 22 * k), path = (t) => { c.beginPath(); c.moveTo(l, t); c.lineTo(l, y - q); c.quadraticCurveTo(l, y, l + q, y); c.lineTo(l + w - q, y); c.quadraticCurveTo(l + w, y, l + w, y - q); c.lineTo(l + w, t); };
  if (o.lv > 0) { path(y - o.lv); c.closePath(); c.fillStyle = o.col; c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(l + 3, y - o.lv, w - 6, 3 * k); }
  if (o.in) { c.save(); path(y - h); c.closePath(); c.clip(); o.in(c); c.restore(); }
  path(y - h); c.strokeStyle = '#fff'; c.lineWidth = (o.t ?? 8) * k; c.lineCap = 'round'; c.stroke(); path(y - h); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 1.5; c.stroke();
}
/** 삼각 플라스크: x = 가운데, y = 바닥 */
export function flask(W, c, x, y, w, h, o = {}) {
  const k = W.k, n = w * .17, path = () => { c.beginPath(); c.moveTo(x - n, y - h); c.lineTo(x - n, y - h * .68); c.lineTo(x - w / 2, y - 12 * k); c.quadraticCurveTo(x - w / 2, y, x - w / 2 + 14 * k, y); c.lineTo(x + w / 2 - 14 * k, y); c.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 12 * k); c.lineTo(x + n, y - h * .68); c.lineTo(x + n, y - h); };
  if (o.edge) { path(); c.closePath(); c.strokeStyle = o.edge; c.lineWidth = 15 * k; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#F3F7F6'; c.fill(); }
  c.save(); path(); c.closePath(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); c.clip(); if (o.lv) { c.fillStyle = o.col; c.fillRect(x - w / 2, y - o.lv, w, o.lv); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - w / 2, y - o.lv, w, 3 * k); } if (o.in) o.in(c); c.restore();
  path(); c.strokeStyle = '#fff'; c.lineWidth = 7 * k; c.lineJoin = c.lineCap = 'round'; c.stroke(); path(); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 1.5; c.stroke();
}
/** 전열기: x = 가운데, y = 윗면 */
export function plate(W, c, x, y, w, on) {
  const k = W.k; W.shadow(x, y + 62 * k, w * .56); c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(x - w / 2, y, w, 13 * k, 6 * k); c.fill(); if (on) { c.fillStyle = '#E2672E'; c.beginPath(); c.roundRect(x - w * .44, y, w * .88, 6 * k, 3); c.fill(); }
  c.fillStyle = '#E9EEEA'; c.beginPath(); c.roundRect(x - w / 2 + 8 * k, y + 12 * k, w - 16 * k, 48 * k, 12 * k); c.fill(); c.fillStyle = on ? '#E2672E' : '#A9B6B0'; c.beginPath(); c.arc(x + w / 2 - 34 * k, y + 36 * k, 8 * k, 0, TAU); c.fill();
}
/** 끓는 거품·김: x, y = 액체 바닥 가운데, w·h = 액체 크기 */
export function boil(W, c, x, y, w, h, n = 14) { const k = W.k; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.2 * k; for (let i = 0; i < n; i++) { const p = (W.t * (.5 + i % 5 * .08) + i * .618) % 1; c.beginPath(); c.arc(x + ((i * 75.49 % 100) / 100 - .5) * w * .8 + Math.sin(W.t * 4 + i) * 3 * k, y - p * h, (3 + p * 6) * k, 0, TAU); c.stroke(); } }
export function steam(W, c, x, y, n = 3) { const k = W.k; c.lineCap = 'round'; c.lineWidth = 7 * k; for (let i = 0; i < n; i++) { const p = (W.t * .35 + i / n) % 1; c.strokeStyle = `rgba(255,255,255,${Math.sin(p * Math.PI) * .85})`; const X = x + (i - (n - 1) / 2) * 16 * k, Y = y - p * 70 * k; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 9 * k, Y - 12 * k, X, Y - 24 * k); c.stroke(); } }
/** 접시(증발 접시): x = 가운데, y = 바닥. o = {lv: 0~1 액체, col, in: (c, 안쪽 윗면 y) => 그림} */
export function dish(W, c, x, y, w, o = {}) {
  const k = W.k, t = y - w * .22, path = () => { c.beginPath(); c.moveTo(x - w / 2, t); c.quadraticCurveTo(x - w * .4, y, x - w * .2, y); c.lineTo(x + w * .2, y); c.quadraticCurveTo(x + w * .4, y, x + w / 2, t); c.closePath(); };
  path(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = SUB; c.lineWidth = 2.5; c.stroke(); if (o.lv > 0) { c.fillStyle = o.col; c.beginPath(); c.ellipse(x, t + 3 * k, w * .46 * (.55 + .45 * o.lv), 9 * k, 0, 0, TAU); c.fill(); } if (o.in) o.in(c, t);
}
/** 바닥에 쌓인 가루: x = 가운데, y = 바닥, h = 가운데 높이 */
export function pile(W, c, x, y, w, h, col, dot) { const k = W.k; if (h < 1) return; c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h * .5); c.quadraticCurveTo(x, y - h * 1.5, x + w / 2, y - h * .5); c.lineTo(x + w / 2, y); c.fill(); c.fillStyle = dot; const n = Math.ceil(w * h / (190 * k * k)); for (let i = 0; i < n; i++) { const u = (i * 61.8 % 100) / 100, v = (i * 75.49 % 100) / 100; c.beginPath(); c.arc(x + (u - .5) * w * .92, y - v * h * (.5 + .45 * Math.sin(u * Math.PI)), 2.4 * k, 0, TAU); c.fill(); } }
/** 거름 장치: x = 가운데, y = 바닥, h = 전체 높이(약 300k). o = {lv: 받은 액체 0~1, col, res: 거름종이에 남은 것(c, x, y, w), pour: 거르는 중인가} */
export function funnel(W, c, x, y, h, o = {}) {
  const k = W.k, w = h * .58, t = y - h, m = t + h * .36, s = t + h * .62, px = x + w * .72;
  c.strokeStyle = '#7B8681'; c.lineWidth = 9 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, y - 4 * k); c.lineTo(px, t - 14 * k); c.moveTo(px, t + h * .2); c.lineTo(x + w * .3, t + h * .2); c.stroke(); c.fillStyle = '#7B8681'; c.beginPath(); c.roundRect(px - 44 * k, y - 8 * k, 88 * k, 12 * k, 5 * k); c.fill();
  c.fillStyle = '#FBF6EA'; c.strokeStyle = '#CDBFA0'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w * .4, t + 6 * k); c.lineTo(x, m - 6 * k); c.lineTo(x + w * .4, t + 6 * k); c.closePath(); c.fill(); c.stroke(); if (o.res) { c.save(); c.clip(); o.res(c, x, m - 6 * k, w * .5); c.restore(); }
  const f = () => { c.beginPath(); c.moveTo(x - w / 2, t); c.lineTo(x - 7 * k, m); c.lineTo(x - 7 * k, s); c.lineTo(x + 7 * k, s - 8 * k); c.lineTo(x + 7 * k, m); c.lineTo(x + w / 2, t); }; c.lineJoin = 'round'; f(); c.strokeStyle = '#fff'; c.lineWidth = 6 * k; c.stroke(); f(); c.strokeStyle = 'rgba(84,101,93,.55)'; c.lineWidth = 1.5; c.stroke();
  glass(W, c, x, y, w * .86, h * .42, { q: 16 * k, lv: h * .3 * (o.lv || 0), col: o.col }); if (o.pour) { c.fillStyle = o.col; for (let i = 0; i < 2; i++) { const p = (W.t * 1.8 + i / 2) % 1; c.beginPath(); c.arc(x, s + p * p * (y - s - 10 * k - h * .3 * (o.lv || 0)), 4 * k, 0, TAU); c.fill(); } }
}
