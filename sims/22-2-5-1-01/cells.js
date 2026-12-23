// 현미경으로 본 검정말 잎: 세포 폭 약 40 µm·길이 60~95 µm, 엽록체 지름 약 6~7 µm, 시야 지름 = 140000 µm ÷ 배율
import { rnd } from '../../lib/lab3d.js';
const PAL = [
  { bg: '#F4FAEA', fill: '#E4F2CD', wall: '#8DB35C', c: ['#3F9B31', '#5DB548', '#2F8527'], avg: '#8AC263' }, null,
  { bg: '#FBF7E6', fill: '#F4ECCB', wall: '#BBA873', c: ['#2C2868', '#3E3A86', '#211E54'], avg: '#6F69AB' }, { bg: '#FBF7E6', fill: '#F4ECCB', wall: '#BBA873', c: ['#D8C180', '#E2CF96', '#C9AF69'], avg: '#E5D29C' },
]; PAL[1] = PAL[0];
/** 표본 i(0 A 그대로, 1 B 그대로, 2 A 아이오딘, 3 B 아이오딘)를 배율 mag로 본 모습 */
export function view(i, mag, N = 760) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), P = PAL[i], fov = 140000 / mag, k = N / fov, CW = 40, HALF = 800; c.fillStyle = P.bg; c.fillRect(0, 0, N, N);
  for (let col = Math.max(-20, Math.floor(-fov / 2 / CW)); col < Math.min(20, Math.ceil(fov / 2 / CW)); col++) {
    const r = rnd(col * 31 + 700 + i * 3); let y = -2300 - r() * 80; while (y < 2300) {
      const len = 60 + r() * 35, y0 = y; y += len; const s = rnd(Math.abs(Math.round(y0 * 7 + col * 977)) + 11 + i); if (y < -fov / 2 || y0 > fov / 2) continue; if (Math.abs(col + .5) * CW > HALF - CW && Math.floor(y0 / 70) % 2 === 0) continue;
      const X = N / 2 + col * CW * k, Y = N / 2 + y0 * k, w = CW * k, h = len * k; if (k < .5) { c.fillStyle = P.avg; c.globalAlpha = .82 + s() * .18; c.fillRect(X, Y, w, h); c.globalAlpha = 1; c.strokeStyle = P.wall; c.lineWidth = Math.max(.4, k * 2.4); c.strokeRect(X, Y, w, h); continue; }
      const g = c.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, P.fill); g.addColorStop(.5, P.bg); g.addColorStop(1, P.fill); c.fillStyle = g; c.beginPath(); c.roundRect(X, Y, w, h, 4 * k); c.fill(); c.strokeStyle = P.wall; c.lineWidth = Math.max(1.2, 2.6 * k); c.stroke();
      const n = 16 + Math.floor(s() * 9); for (let j = 0; j < n; j++) { let u = s(), v = s(); if (s() < .68) { if (s() < .5) u = s() < .5 ? .1 : .9; else v = s() < .5 ? .06 : .94; } const x = X + (5 + u * (CW - 10)) * k, yy = Y + (5 + v * (len - 10)) * k, R = (3 + s() * .5) * k, a = s() * 3; c.fillStyle = P.c[Math.floor(s() * 3)]; c.beginPath(); c.ellipse(x, yy, R, R * .8, a, 0, 7); c.fill(); if (k > 1.2) { c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(x - R * .3, yy - R * .3, R * .34, 0, 7); c.fill(); } }
    }
  }
  return cv;
}
