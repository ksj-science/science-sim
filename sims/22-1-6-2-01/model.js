// ② 입자 모형 — 온도를 바꾸면 입자는? (교과서 그림 Ⅵ-8을 움직이게)
import { makeView, rrect, label, arrow } from './view.js';

const VW = 880, VH = 700;
const N = 30;
const X0 = 250, X1 = 510, FLOOR = 440, CYL_TOP = 86;   // 원통 안쪽
const hOf = (t) => 110 * (273 + t) / 273;               // 기체 기둥 높이(px): 0 ℃ 110, 273 ℃ 220, 546 ℃ 330
const vOf = (t) => 90 * Math.sqrt((273 + t) / 273);     // 입자 평균 빠르기(px/s)
const KEY_T = [0, 273, 546];
const ROWS = [
  { k: 'count', t: '입자 수', o: ['늘어난다', '변하지 않는다', '줄어든다'] },
  { k: 'size', t: '입자 크기', o: ['커진다', '변하지 않는다', '작아진다'] },
  { k: 'speed', t: '입자 운동 빠르기', o: ['빨라진다', '변하지 않는다', '느려진다'] },
  { k: 'volume', t: '기체의 부피', o: ['커진다', '변하지 않는다', '작아진다'] },
];
const VAL = ['up', 'same', 'down'];
const FACT = { count: 'same', size: 'same', speed: 'up', volume: 'up' };   // 화면에 보이는 결과(판정용)

function heatColor(t) {
  const stops = [[0, [86, 150, 220]], [150, [160, 166, 174]], [350, [240, 150, 50]], [546, [225, 50, 35]]];
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) {
    const [a, ca] = stops[i - 1], [b, cb] = stops[i], k = (t - a) / (b - a);
    return ca.map((x, j) => Math.round(x + (cb[j] - x) * k));
  }
  return stops[stops.length - 1][1];
}

export function createModel(C) {
  const $ = (s) => document.querySelector(s);
  const cv = $('#cvModel');
  const v = makeView(cv, VW, VH);
  const S = {
    T: 273, snaps: [], track: false, hits: false, zoom: false, trackSec: { low: 0, high: 0 },
    answer: { count: '', size: '', speed: '', volume: '' }, modelOk: false, modelTries: 0, rowStat: {},
  };
  let tEff = 273, h = hOf(273), time = 0;
  let P = [];
  const trail = [];
  const hitsFx = [];
  const zp = [];
  let lastTick = 0, lastHitSnd = 0, pistonSnd = 0;
  const R = () => (C.isLow() ? 5 : 6);

  function seed() {
    P = [];
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, f = 0.75 + Math.random() * 0.5;
      P.push({ x: X0 + 10 + Math.random() * (X1 - X0 - 20), y: FLOOR - 10 - Math.random() * (h - 20), dx: Math.cos(a), dy: Math.sin(a), f });
    }
    trail.length = 0;
    zp.length = 0;
    for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; zp.push({ x: (Math.random() - 0.5) * 60, y: (Math.random() - 0.5) * 60, dx: Math.cos(a), dy: Math.sin(a) }); }
  }

  /* ───────── 시간 흐름 ───────── */
  function update(dt, mult) {
    dt *= mult;
    time += dt;
    tEff += (S.T - tEff) * (1 - Math.exp(-dt / 0.22));
    const hT = hOf(tEff), oh = h;
    h += (hT - h) * (1 - Math.exp(-dt / 0.8));
    if (Math.abs(h - oh) / dt > 25 && time - pistonSnd > 0.5) { pistonSnd = time; C.sfx.slide(h > oh); }
    const sp = vOf(tEff), r = R(), top = FLOOR - h;
    let hitN = 0;
    for (const p of P) {
      const s = sp * p.f;
      p.x += p.dx * s * dt; p.y += p.dy * s * dt;
      let hit = null;
      if (p.x < X0 + r) { p.x = X0 + r; p.dx = Math.abs(p.dx); hit = [X0, p.y, -1, 0]; }
      if (p.x > X1 - r) { p.x = X1 - r; p.dx = -Math.abs(p.dx); hit = [X1, p.y, 1, 0]; }
      if (p.y > FLOOR - r) { p.y = FLOOR - r; p.dy = -Math.abs(p.dy); hit = [p.x, FLOOR, 0, 1]; }
      if (p.y < top + r) { p.y = top + r; p.dy = Math.abs(p.dy); hit = [p.x, top, 0, -1]; }
      if (hit && S.hits) { hitN++; if (hitsFx.length < 60) hitsFx.push({ x: hit[0], y: hit[1], nx: hit[2], ny: hit[3], len: s * 0.17, age: 0 }); }
    }
    if (S.hits && hitN && time - lastHitSnd > 0.125) { lastHitSnd = time; C.sfx.hit(tEff / 546); }
    for (let i = hitsFx.length - 1; i >= 0; i--) { hitsFx[i].age += dt; if (hitsFx[i].age > 0.28) hitsFx.splice(i, 1); }
    if (S.track) {
      trail.push({ x: P[0].x, y: P[0].y, t: time });
      while (trail.length && time - trail[0].t > 1) trail.shift();
      if (S.T <= 50) S.trackSec.low += dt;
      if (S.T >= 400) S.trackSec.high += dt;
      C.mark();
    }
    for (const q of zp) {
      const s = sp * 0.35; q.x += q.dx * s * dt; q.y += q.dy * s * dt;
      const lim = 46;
      if (Math.hypot(q.x, q.y) > lim) { const a = Math.atan2(q.y, q.x); q.x = Math.cos(a) * lim; q.y = Math.sin(a) * lim; const nx = Math.cos(a), ny = Math.sin(a), d = q.dx * nx + q.dy * ny; q.dx -= 2 * d * nx; q.dy -= 2 * d * ny; }
    }
  }

  /* ───────── 그리기 ───────── */
  function drawCyl(c, o) {
    // o: { ox, oy, k, h, T, parts, tails } — 작은 그림(스냅샷)에도 같은 함수 사용
    const { k, hh, T, parts } = o;
    c.save(); c.translate(o.ox, o.oy); c.scale(k, k);
    const top = FLOOR - hh, col = heatColor(T);
    // 가열판
    c.fillStyle = `rgb(${col})`; rrect(c, X0 - 24, FLOOR + 10, X1 - X0 + 48, 22, 6); c.fill();
    if (!o.small && !C.isLow()) { c.shadowColor = `rgba(${col},.8)`; c.shadowBlur = 18; c.fillRect(X0, FLOOR + 6, X1 - X0, 6); c.shadowBlur = 0; }
    c.fillStyle = '#4b535c'; rrect(c, X0 - 30, FLOOR + 30, X1 - X0 + 60, 14, 4); c.fill();
    // 기체 칸
    c.fillStyle = 'rgba(214,240,246,.65)'; c.fillRect(X0, top, X1 - X0, hh);
    // 입자
    const r = o.small ? 6 : R();
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], s = vOf(T) * p.f;
      if (o.tails) {
        c.strokeStyle = 'rgba(20,120,130,.45)'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.dx * s * 0.22, p.y - p.dy * s * 0.22); c.stroke();
      }
      c.fillStyle = i === 0 && S.track && !o.small ? '#f08a1c' : '#1aa3a8';
      c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
      if (!o.small && !C.isLow()) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(p.x - r * 0.35, p.y - r * 0.35, r * 0.35, 0, Math.PI * 2); c.fill(); }
    }
    // 피스톤·추
    const pg = c.createLinearGradient(0, top - 22, 0, top);
    pg.addColorStop(0, '#aeb7c0'); pg.addColorStop(1, '#7d8792');
    c.fillStyle = pg; c.fillRect(X0, top - 22, X1 - X0, 22);
    c.fillStyle = '#5b646e'; c.fillRect(X0 + 100, top - 30, 60, 8);
    c.fillStyle = '#3a4048'; rrect(c, X0 + 70, top - 80, 120, 50, 8); c.fill();
    if (!o.small) label(c, '추', X0 + 130, top - 55, { size: 18, weight: 800, color: '#fff' });
    arrow(c, X0 + 220, top - 78, X0 + 220, top - 26, { color: '#f2b705', w: o.small ? 8 : 6, head: o.small ? 22 : 16 });
    // 원통 벽
    c.strokeStyle = '#6f8494'; c.lineWidth = o.small ? 6 : 4;
    c.beginPath(); c.moveTo(X0 - 2, CYL_TOP); c.lineTo(X0 - 2, FLOOR + 4); c.lineTo(X1 + 2, FLOOR + 4); c.lineTo(X1 + 2, CYL_TOP); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(X0 - 2, CYL_TOP, 8, FLOOR - CYL_TOP);
    c.restore();
  }
  function drawRuler(c) {
    const x = X1 + 22;
    c.fillStyle = '#fff7df'; rrect(c, x - 8, FLOOR - 352, 26, 356, 4); c.fill();
    c.strokeStyle = '#c6b27a'; c.lineWidth = 1; c.stroke();
    c.strokeStyle = '#6b5a2a';
    for (let i = 0; i <= 32; i++) { const y = FLOOR - i * 11; c.lineWidth = i % 5 === 0 ? 1.6 : 1; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - 8 + (i % 5 === 0 ? 14 : 8), y); c.stroke(); }
    const y = FLOOR - h - 22;
    c.fillStyle = '#d9541f'; c.beginPath(); c.moveTo(x + 22, y - 7); c.lineTo(x + 12, y); c.lineTo(x + 22, y + 7); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(217,84,31,.5)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X1 + 2, y); c.lineTo(x - 8, y); c.stroke(); c.setLineDash([]);
    label(c, '자', x + 5, FLOOR - 364, { size: 13, color: '#6b5a2a' });
  }
  function drawBars(c) {
    const x = 600, w0 = 120;
    label(c, `입자 수 ${N}개`, x, 184, { size: 17, weight: 800, color: '#0f6f73', align: 'left', bg: 'rgba(255,255,255,.9)', pad: 6 });
    label(c, '피스톤에 작용하는 힘', x, 214, { size: 14, weight: 800, color: '#33404f', align: 'left' });
    // 추가 누르는 힘(일정)
    c.fillStyle = '#f2b705'; rrect(c, x, 230, w0, 16, 4); c.fill();
    label(c, '추가 누르는 힘 — 일정', x, 256, { size: 13, weight: 700, color: '#7a5a00', align: 'left', base: 'top' });
    // 기체가 미는 힘
    const ratio = (273 + tEff) / (273 * h / 110);
    const w1 = Math.max(10, Math.min(250, w0 * ratio));
    c.fillStyle = '#1aa3a8'; rrect(c, x, 290, w1, 16, 4); c.fill();
    c.strokeStyle = '#7a5a00'; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x + w0, 222); c.lineTo(x + w0, 312); c.stroke(); c.setLineDash([]);
    label(c, '기체가 미는 힘', x, 316, { size: 13, weight: 700, color: '#0f6f73', align: 'left', base: 'top' });
    const msg = ratio > 1.04 ? '세게 부딪쳐 피스톤이 올라가요' : ratio < 0.96 ? '약하게 부딪쳐 피스톤이 내려가요' : '두 힘이 같아 피스톤이 멈춰 있어요';
    label(c, msg, x, 344, { size: 13, weight: 600, color: '#4a5563', align: 'left', base: 'top' });
    // 빠르기 막대(눈금 없음)
    label(c, '입자 평균 빠르기', x, 388, { size: 14, weight: 800, color: '#33404f', align: 'left' });
    const sw = 40 + (vOf(tEff) - 80) * 2.2;
    c.fillStyle = '#e8edf2'; rrect(c, x, 400, 250, 14, 4); c.fill();
    const g = c.createLinearGradient(x, 0, x + 250, 0); g.addColorStop(0, '#5b9bd5'); g.addColorStop(1, '#e2452f');
    c.fillStyle = g; rrect(c, x, 400, Math.min(250, sw), 14, 4); c.fill();
  }
  function drawZoom(c) {
    const cx = 760, cy = 72, rr = 58;
    c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3a3f46'; c.lineWidth = 4; c.stroke();
    const big = 16;
    c.save(); c.beginPath(); c.arc(cx, cy, rr - 2, 0, Math.PI * 2); c.clip();
    zp.forEach((q, i) => {
      const x = cx + q.x * 0.8, y = cy + q.y * 0.8;
      c.fillStyle = '#1aa3a8'; c.beginPath(); c.arc(x, y, big, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - 5, y - 5, 5, 0, Math.PI * 2); c.fill();
      if (i === 0) {
        c.strokeStyle = '#d9541f'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x - big, y); c.lineTo(x + big, y); c.stroke();
        c.beginPath(); c.moveTo(x - big, y - 4); c.lineTo(x - big, y + 4); c.moveTo(x + big, y - 4); c.lineTo(x + big, y + 4); c.stroke();
      }
    });
    c.restore();
    label(c, '🔍 입자 확대 — 빨간 선: 입자 크기', cx - 4, cy + rr + 14, { size: 12.5, weight: 700, color: '#33404f', bg: 'rgba(255,255,255,.9)' });
    c.strokeStyle = 'rgba(58,63,70,.35)'; c.setLineDash([3, 4]); c.lineWidth = 1.5;
    const p = P[1]; if (p) { c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(cx - rr * 0.7, cy + rr * 0.7); c.stroke(); }
    c.setLineDash([]);
  }
  function snapSlot(i) { return { x: 22 + i * 284, y: 534, w: 268, h: 154 }; }
  function drawSnaps(c) {
    c.fillStyle = 'rgba(255,255,255,.75)'; rrect(c, 10, 506, 860, 190, 12); c.fill();
    c.strokeStyle = '#d5dde6'; c.lineWidth = 1; c.stroke();
    label(c, '📷 스냅샷 — 남긴 모습을 온도 순서로 놓아요', 24, 520, { size: 13, weight: 800, color: '#33404f', align: 'left' });
    for (let i = 0; i < 3; i++) {
      const b = snapSlot(i), s = S.snaps[i];
      c.strokeStyle = s ? '#9fb5c4' : '#c7d1da'; c.setLineDash(s ? [] : [6, 5]); c.lineWidth = 1.5;
      rrect(c, b.x, b.y, b.w, b.h, 10); c.stroke(); c.setLineDash([]);
      if (!s) { label(c, '빈 칸', b.x + b.w / 2, b.y + b.h / 2, { size: 13, color: '#9aa6b2' }); continue; }
      const k = 0.3;
      // 원통 그림의 기준점: 원통 아래(가열판 끝)가 칸 바닥에 오게
      const ox = b.x + 78 - X0 * k, oy = b.y + b.h - 8 - (FLOOR + 44) * k;
      drawCyl(c, { ox, oy, k, hh: s.h, T: s.T, parts: s.p, tails: true, small: true });
      label(c, `${s.T} ℃`, b.x + b.w - 14, b.y + 22, { size: 18, weight: 800, color: '#1d2433', align: 'right' });
      label(c, `입자 ${s.p.length}개`, b.x + b.w - 14, b.y + 46, { size: 12.5, weight: 700, color: '#0f6f73', align: 'right' });
    }
  }
  function draw() {
    if (!v.visible() || !v.begin()) return;
    const c = v.ctx;
    const g = c.createLinearGradient(0, v.T, 0, v.B); g.addColorStop(0, '#f3f6fa'); g.addColorStop(1, '#e4ebf2');
    c.fillStyle = g; c.fillRect(v.L, v.T, v.R - v.L, v.B - v.T);
    drawCyl(c, { ox: 0, oy: 0, k: 1, hh: h, T: Math.round(tEff), parts: P, tails: false });
    if (S.track && trail.length > 1) {
      c.strokeStyle = 'rgba(240,138,28,.85)'; c.lineWidth = 2.2; c.beginPath();
      trail.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.stroke();
    }
    if (S.hits) for (const f of hitsFx) {
      const a = 1 - f.age / 0.28;
      c.globalAlpha = a;
      arrow(c, f.x - f.nx * 2, f.y - f.ny * 2, f.x + f.nx * f.len, f.y + f.ny * f.len, { color: '#e2452f', w: 3, head: 7 });
      c.globalAlpha = 1;
    }
    drawRuler(c);
    label(c, `가열판 ${S.T} ℃`, X0 - 40, FLOOR + 27, { size: 16, weight: 800, color: '#a0300c', align: 'right' });
    label(c, '추가 누르는 힘', X0 + 62, FLOOR - h - 55, { size: 13, weight: 700, color: '#7a5a00', align: 'right', bg: 'rgba(255,255,255,.8)' });
    drawBars(c);
    if (S.zoom) drawZoom(c);
    drawSnaps(c);
  }

  /* ───────── 조작 ───────── */
  function setT(t, quiet) {
    t = Math.max(0, Math.min(546, Math.round(t)));
    if (t === S.T) return;
    S.T = t;
    const r = $('#mTemp'); if (+r.value !== t) r.value = t;
    paint();
    if (!quiet) {
      const now = performance.now();
      if (now - lastTick > 100) { lastTick = now; C.sfx.tickT(t / 546); }
    }
    C.mark(); render();
  }
  function paint() {
    const r = $('#mTemp');
    r.style.setProperty('--fill', `${(S.T / 546) * 100}%`);
    $('#mTval').textContent = `${S.T} ℃`;
  }
  function snap() {
    if (C.locked()) return;
    if (Math.abs(h - hOf(S.T)) > 3) { C.bubble($('#modelBubble'), '피스톤이 멈추면 남겨요. 조금만 기다려요.', 'warn'); C.sfx.wrong(); return; }
    const shot = { T: S.T, h: Math.round(hOf(S.T)), p: P.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), dx: +p.dx.toFixed(2), dy: +p.dy.toFixed(2), f: +p.f.toFixed(2) })) };
    let arr = S.snaps.filter((s) => s.T !== S.T);
    if (arr.length >= 3) {
      const drop = arr.find((s) => !KEY_T.includes(s.T)) || arr[0];
      arr = arr.filter((s) => s !== drop);
    }
    arr.push(shot); arr.sort((a, b) => a.T - b.T);
    S.snaps = arr;
    C.sfx.shutter();
    C.bubble($('#modelBubble'), `${S.T} ℃ 모습을 남겼어요.`, 'ok', 2000);
    C.mark(); render();
  }
  function toggle(key, btn) {
    if (C.locked()) return;
    S[key] = !S[key];
    if (key === 'track') trail.length = 0;
    btn.setAttribute('aria-pressed', S[key]);
    S[key] ? C.sfx.on() : C.sfx.off();
    C.mark(); render();
  }
  function buildTable() {
    $('#mTable').innerHTML = ROWS.map((r) => `<div class="mrow" data-row="${r.k}"><span class="mn">${r.t}</span><div class="seg">${r.o.map((o, i) => `<button class="btn" data-v="${VAL[i]}" aria-pressed="false">${o}</button>`).join('')}</div><i class="mk"></i></div>`).join('');
    $('#mTable').addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b || C.locked() || S.modelOk || b.disabled) return;
      const k = b.closest('[data-row]').dataset.row;
      S.answer[k] = b.dataset.v; delete S.rowStat[k];
      $('#mFb').textContent = '';
      C.sfx.tok(); C.mark(); render();
    });
    $('#mCheck').addEventListener('click', () => {
      if (C.locked() || S.modelOk) return;
      S.modelTries++;
      let bad = 0;
      for (const r of ROWS) { const ok = S.answer[r.k] === FACT[r.k]; S.rowStat[r.k] = ok ? 'ok' : 'bad'; if (!ok) bad++; }
      const fb = $('#mFb');
      if (!bad) {
        S.modelOk = true; fb.className = 'fb good';
        fb.textContent = '✓ 온도가 높아지면 입자 수·크기는 그대로, 입자 운동이 빨라져 벽에 세게 충돌하므로 부피가 커져요.';
        C.sfx.ding();
      } else { fb.className = 'fb warn'; fb.textContent = '✗ 표시한 줄은 입자 확대·입자 수·스냅샷을 보며 다시 생각해요.'; C.sfx.wrong(); }
      C.mark(); render();
    });
  }
  function render() {
    const can = S.snaps.length >= 2;
    $('#mCheckLock').textContent = S.modelOk ? '확인 완료' : can ? '줄마다 하나씩 골라요' : `스냅샷 2장 뒤 열림 (${S.snaps.length}/2)`;
    document.querySelectorAll('#mTable .mrow').forEach((row) => {
      const k = row.dataset.row;
      row.classList.toggle('ok', S.rowStat[k] === 'ok' && S.modelOk);
      row.classList.toggle('bad', S.rowStat[k] === 'bad');
      row.querySelector('.mk').textContent = S.rowStat[k] === 'bad' ? '✗' : S.modelOk ? '✓' : '';
      row.querySelectorAll('[data-v]').forEach((b) => { b.setAttribute('aria-pressed', S.answer[k] === b.dataset.v); b.disabled = !can || S.modelOk; });
    });
    $('#mCheck').disabled = !can || S.modelOk || ROWS.some((r) => !S.answer[r.k]);
    if (S.modelOk && !$('#mFb').textContent) { $('#mFb').className = 'fb good'; $('#mFb').textContent = '✓ 모형 확인 완료!'; }
    const lo = Math.min(3, S.trackSec.low), hi = Math.min(3, S.trackSec.high);
    $('#mTrackSt').textContent = S.track ? `따라가기: 50 ℃ 이하 ${lo.toFixed(1)}초 · 400 ℃ 이상 ${hi.toFixed(1)}초 (각 3초)` : '';
    ['track', 'hits', 'zoom'].forEach((k) => { const id = { track: '#mTrack', hits: '#mHits', zoom: '#mZoom' }[k]; $(id).setAttribute('aria-pressed', S[k]); });
    document.querySelectorAll('[data-quick]').forEach((b) => b.classList.toggle('done', S.snaps.some((s) => s.T === +b.dataset.quick)));
    C.refresh && C.refresh();
  }
  let lastTrackRender = 0;
  function tickRender() { if (S.track && performance.now() - lastTrackRender > 250) { lastTrackRender = performance.now(); render(); } }

  function snapshot() {
    return { T: S.T, snaps: S.snaps, track: S.track, hits: S.hits, zoom: S.zoom, trackSec: { low: +S.trackSec.low.toFixed(1), high: +S.trackSec.high.toFixed(1) },
      answer: S.answer, modelOk: S.modelOk, modelTries: S.modelTries, rowStat: S.rowStat };
  }
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    S.answer = { count: '', size: '', speed: '', volume: '', ...(d.answer || {}) };
    S.trackSec = { low: 0, high: 0, ...(d.trackSec || {}) };
    S.snaps = Array.isArray(d.snaps) ? d.snaps : [];
    S.rowStat = d.rowStat || {};
    tEff = S.T; h = hOf(S.T);
  }
  function reset() {
    Object.assign(S, { T: 273, snaps: [], track: false, hits: false, zoom: false, trackSec: { low: 0, high: 0 }, answer: { count: '', size: '', speed: '', volume: '' }, modelOk: false, rowStat: {} });
    tEff = 273; h = hOf(273); $('#mTemp').value = 273; paint(); seed();
    $('#mFb').textContent = ''; render();
  }
  function bridge() {
    return { modelTemp: S.T, snapshots: S.snaps.map((s) => s.T), trackSeconds: { low: +S.trackSec.low.toFixed(1), high: +S.trackSec.high.toFixed(1) },
      modelAnswer: { ...S.answer }, modelTries: S.modelTries };
  }
  const pt = {
    quick: () => { const t = KEY_T.find((x) => !S.snaps.some((s) => s.T === x)); return t == null ? null : document.querySelector(`[data-quick="${t}"]`); },
    nextKey: () => KEY_T.find((x) => !S.snaps.some((s) => s.T === x)),
    snaps: () => v.toS(440, 610),
  };
  function init() {
    seed();
    const r = $('#mTemp'); r.value = S.T; paint();
    r.addEventListener('input', () => { if (C.locked()) { r.value = S.T; return; } setT(+r.value); });
    document.querySelectorAll('[data-quick]').forEach((b) => b.addEventListener('click', () => { if (!C.locked()) { setT(+b.dataset.quick, true); C.sfx.tok(); } }));
    $('#mSnap').addEventListener('click', snap);
    $('#mTrack').addEventListener('click', (e) => toggle('track', e.currentTarget));
    $('#mHits').addEventListener('click', (e) => toggle('hits', e.currentTarget));
    $('#mZoom').addEventListener('click', (e) => toggle('zoom', e.currentTarget));
    buildTable(); render();
  }
  function onShow() { v.fit(); render(); }
  function setQuality(q) { v.low = q === 'low'; v.fit(); }
  function onKey(e) { if (e.key === 'Enter' && e.target === document.body) snap(); }
  return { S, init, onShow, update: (dt, m) => { update(dt, m); tickRender(); }, draw, render, reset, snapshot, restore, bridge, setQuality, onKey, pt, v, h: () => h, hTarget: () => hOf(S.T) };
}
