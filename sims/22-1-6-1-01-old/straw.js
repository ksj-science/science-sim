// ③ 빨대로 마시기 — 지구(열린 컵) · 뚜껑으로 막은 병 · 우주(공기 없음)에서 빨대로 빨기
import { W, rand, makeP, airKind, move, keepIn, keepOutRect, keepOutCircle, keepInWorld, FX, drawP, spawnWhere,
  roundRect, tag, arrow } from './engine.js';

const FLOOR = 560;
const ST = { x0: 424, x1: 460, top: 104 };           // 빨대 안쪽
const STO = { x0: 419, x1: 465, y0: 92, y1: 540 };   // 빨대 바깥
const CUP = { x0: 320, x1: 500, y0: 300 };
const JARB = { x0: 320, x1: 500, y0: 236 };          // 막은 병(뚜껑 포함)
const HEAD = { x: 474, y: 44, r: 46 };
const ZOOM = { x: 772, y: 112, r: 92 };
const N0 = 8;                                         // 처음 빨대 속 공기 입자 수
const LS0 = { earth: 380, sealed: 290, space: 380 };
export const SCENES = ['earth', 'sealed', 'space'];
export const SCENE_KO = { earth: '지구 · 열린 컵', sealed: '뚜껑으로 막은 병', space: '우주(공기 없음)' };

export function createStraw(ctx) {
  const { sfx, $ } = ctx;
  const S = { scene: 'earth', reached: false, suck: { earth: 0, sealed: 0, space: 0 }, why: 0, whyTries: 0, whyOk: false };
  const R = { out: [], straw: [], inner: [], zoomL: [], zoomR: [], fx: new FX(), zfx: new FX(), h: 0, Ls: LS0.earth, sucking: false,
    suckT: 0, open: false, openT: 0, gulpT: 0, stars: [], sweep: null, noAirMsg: 0, mouthPuff: [] };
  for (let i = 0; i < 70; i++) R.stars.push({ x: Math.random() * W, y: Math.random() * FLOOR, r: rand(0.6, 1.8), tw: Math.random() * 6 });
  const n0 = () => (S.scene === 'space' ? 0 : N0);
  const nStraw = () => R.straw.filter(p => !p.leave).length;
  const pStraw = () => (n0() ? nStraw() / n0() : 0);
  const pSurf = () => (S.scene === 'earth' ? 1 : S.scene === 'space' ? 0 : 1 / (1 + 12 * R.h));
  const liqTop = () => R.Ls - R.h * (R.Ls - ST.top);
  const sealedDrop = () => R.h * 30;                   // 막은 병: 빨대로 올라간 만큼 병 속 음료 표면이 내려감(보이기 위한 크기)
  const surfY = () => R.Ls + (S.scene === 'sealed' ? sealedDrop() : 0);

  const freeOutside = (x, y) => {
    if (x > STO.x0 - 6 && x < STO.x1 + 6 && y > STO.y0 - 6) return false;
    if (Math.hypot(x - HEAD.x, y - HEAD.y) < HEAD.r + 8) return false;
    if (S.scene === 'sealed') return !(x > JARB.x0 - 6 && x < JARB.x1 + 6 && y > JARB.y0 - 6);
    if (x > CUP.x0 - 6 && x < CUP.x1 + 6 && y > R.Ls - 6) return false;
    if ((x > CUP.x0 - 6 && x < CUP.x0 + 12) || (x > CUP.x1 - 12 && x < CUP.x1 + 6)) return y < CUP.y0 - 6;
    return true;
  };
  function spawnStraw(n) {
    R.straw = [];
    const yl = liqTop();
    for (let i = 0; i < n; i++) R.straw.push(makeP(rand(ST.x0 + 7, ST.x1 - 7), rand(ST.top + 8, Math.max(ST.top + 9, yl - 8)), airKind()));
  }
  function setupScene() {
    R.h = 0; R.Ls = LS0[S.scene]; R.open = false; R.gulpT = 0;
    R.fx.clear(); R.zfx.clear();
    R.out = []; R.inner = [];
    if (S.scene !== 'space') {
      for (let i = 0; i < 300; i++) { const p = spawnWhere(freeOutside, 8, 8, W - 8, FLOOR - 8); R.out.push(makeP(p.x, p.y, airKind())); }
      if (S.scene === 'sealed') for (let i = 0; i < 6; i++) R.inner.push(makeP(rand(CUP.x0 + 12, ST.x0 - 10), rand(258, R.Ls - 8), airKind()));
    }
    spawnStraw(n0());
    syncZoom(true);
  }
  function init() { setupScene(); renderPanel(); }

  /* 확대 원 입자 수 = 기체의 압력에 맞춤 */
  function syncZoom(force) {
    const want = (P, list, side) => {
      const n = Math.round(P * 7);
      if (force) list.length = 0;
      while (list.length > n) list.splice((Math.random() * list.length) | 0, 1);
      while (list.length < n) list.push(makeP(ZOOM.x + side * rand(14, 74), ZOOM.y + rand(-70, 20), airKind()));
    };
    want(pSurf(), R.zoomL, -1);
    want(R.open ? Math.max(pStraw(), 0) : pStraw(), R.zoomR, 1);
  }

  function step(dt, realDt) {
    const r = ctx.radius(), arrows = ctx.arrowsOn();
    // 빨기
    if (R.sucking) {
      S.suck[S.scene] += realDt;
      R.suckT += dt;
      while (R.suckT > 1 / 6) {
        R.suckT -= 1 / 6;
        const c = R.straw.filter(p => !p.leave).sort((a, b) => a.y - b.y)[0];
        if (c) c.leave = true;
      }
      if (R.sweep) R.sweep.set(0.2 + 0.3 * Math.random());
    }
    // 입을 뗌 → 공기가 들어옴
    if (R.open) {
      R.openT += dt;
      const yl = liqTop();
      if (yl > ST.top + 2 * r + 4 && R.openT > 1 / 14 && nStraw() < n0()) {
        R.openT = 0;
        R.straw.push(makeP(rand(ST.x0 + 7, ST.x1 - 7), ST.top + r + 1, airKind(), rand(-0.3, 0.3), 1));
      }
      if (nStraw() >= n0() && R.h < 0.02) { R.open = false; ctx.mark(); renderPanel(); }
    }
    // 음료 높이: 빨대 밖 표면을 누르는 압력 − 빨대 속 압력 (차이를 크게 과장)
    const pIn = R.open ? 1 : pStraw();
    const target = Math.max(0, Math.min(1, (pSurf() - pIn) / 0.6));
    R.h += (target - R.h) * (1 - Math.exp(-(R.open ? 4 : 2.5) * dt));
    if (Math.abs(target - R.h) < 0.002) R.h = target;
    // 꿀꺽
    if (S.scene === 'earth' && R.sucking && R.h > 0.975) {
      R.gulpT -= dt;
      if (R.gulpT <= 0) {
        R.gulpT = 0.75; sfx.gulp();
        R.Ls = Math.min(470, R.Ls + 4);
        if (!S.reached) { S.reached = true; ctx.bubble('꿀꺽! 음료가 입까지 올라왔어요', 'ok'); renderPanel(); }
        ctx.mark();
      }
    }
    // 빨대 속 공기
    const yl = liqTop();
    const box = { x0: ST.x0, x1: ST.x1, y0: ST.top, y1: yl, rt: 0 };
    for (let i = R.straw.length - 1; i >= 0; i--) {
      const p = R.straw[i];
      if (p.leave) {
        p.vx *= 0.9; p.vy = -230; p.x += p.vx * dt; p.y += p.vy * dt;
        p.x = Math.max(ST.x0 + r, Math.min(ST.x1 - r, p.x));
        if (p.y < ST.top - 6) { R.straw.splice(i, 1); R.mouthPuff.push({ x: p.x, y: 84, kind: p.kind, ang: p.ang, t: 0 }); }
        continue;
      }
      if (yl < ST.top + 2 * r + 2) { p.leave = true; continue; }   // 음료가 빨대를 가득 채움 → 남은 공기는 입 쪽으로
      move(p, dt);
      const hits = [];
      const hh = keepIn(p, box, r, hits, () => false);
      for (const h of hits) {
        const surf = h.floor;
        R.fx.add(h, surf ? '#7c3aed' : '#2563eb', arrows || surf, surf ? 1.1 : 0.7);
      }
      void hh;
    }
    for (const m of R.mouthPuff) m.t += dt;
    R.mouthPuff = R.mouthPuff.filter(m => m.t < 0.5);
    // 바깥 공기
    const sy = surfY();
    for (const p of R.out) {
      move(p, dt); keepInWorld(p, r, FLOOR);
      const hits = [];
      keepOutRect(p, STO, r, hits);
      keepOutCircle(p, HEAD.x, HEAD.y, HEAD.r, r, null);
      if (S.scene === 'sealed') keepOutRect(p, { x0: JARB.x0, x1: JARB.x1, y0: JARB.y0, y1: FLOOR }, r, hits);
      else {
        keepOutRect(p, { x0: CUP.x0, x1: CUP.x0 + 6, y0: CUP.y0, y1: FLOOR }, r, hits);
        keepOutRect(p, { x0: CUP.x1 - 6, x1: CUP.x1, y0: CUP.y0, y1: FLOOR }, r, hits);
        const sh = keepOutRect(p, { x0: CUP.x0 + 6, x1: CUP.x1 - 6, y0: R.Ls, y1: FLOOR }, r, null);
        if (sh) { const surf = sh.ny === 1; R.fx.add(sh, surf ? '#7c3aed' : '#64748b', arrows || surf, surf ? 1.1 : 0.6); }
      }
      for (const h of hits) R.fx.add(h, '#64748b', arrows, 0.6);
    }
    // 막은 병 속 공기
    for (const p of R.inner) {
      move(p, dt);
      const hits = [];
      keepIn(p, { x0: CUP.x0 + 6, x1: CUP.x1 - 6, y0: 252, y1: sy, rt: 0 }, r, hits);
      keepOutRect(p, STO, r, hits);
      for (const h of hits) { const surf = h.floor; R.fx.add(h, surf ? '#7c3aed' : '#2563eb', arrows || surf, surf ? 1.1 : 0.7); }
    }
    // 확대 원
    syncZoom(false);
    const zr = 6;
    for (const [list, side] of [[R.zoomL, -1], [R.zoomR, 1]]) {
      const b = side < 0 ? { x0: ZOOM.x - 86, x1: ZOOM.x - 4, y0: ZOOM.y - 80, y1: ZOOM.y + 36 } : { x0: ZOOM.x + 4, x1: ZOOM.x + 86, y0: ZOOM.y - 80, y1: ZOOM.y + 36 };
      for (const p of list) {
        move(p, dt);
        const h = keepIn(p, b, zr, null);
        const dx = p.x - ZOOM.x, dy = p.y - ZOOM.y, d = Math.hypot(dx, dy);
        if (d > ZOOM.r - zr - 2) { const k = (ZOOM.r - zr - 2) / d; p.x = ZOOM.x + dx * k; p.y = ZOOM.y + dy * k; const n = -(p.vx * dx + p.vy * dy) / (d * d); if (n < 0) { p.vx += 2 * n * dx; p.vy += 2 * n * dy; } }
        if (h && h.floor) R.zfx.add(h, '#7c3aed', true, 1.3);
      }
    }
    R.fx.step(dt); R.zfx.step(dt);
  }

  /* ───── 조작 ───── */
  function suckStart() {
    if (ctx.locked() || R.sucking) return;
    R.sucking = true; R.open = false; R.suckT = 0.12; R.gulpT = 0.2;
    R.sweep = sfx.suckLoop();
    $('#sSuck').classList.add('holding');
    if (S.scene === 'space') ctx.bubble('빨대 속에도, 컵 둘레에도 공기 입자가 하나도 없어요', 'info');
    ctx.mark();
  }
  function suckEnd() {
    if (!R.sucking) return;
    R.sucking = false;
    if (R.sweep) { R.sweep.stop(); R.sweep = null; }
    $('#sSuck').classList.remove('holding');
    ctx.mark(); renderPanel();
  }
  function release() {
    if (ctx.locked()) return;
    suckEnd();
    if (!n0()) { sfx.tok(); return; }
    R.open = true; R.openT = 0; sfx.airIn();
    ctx.mark(); renderPanel();
  }
  function setScene(s) {
    if (ctx.locked() || !SCENES.includes(s)) return;
    suckEnd();
    if (s === S.scene) { sfx.tok(); return; }
    S.scene = s; setupScene(); sfx.whoosh();
    ctx.mark(); renderPanel();
  }
  const OK_MSG = "✓ 맞아요! 음료를 밀어 올린 건 바깥 공기 입자예요. 그래서 빨대는 사실 '밀대'라고 할 수 있어요.";
  function checkWhy() {
    if (ctx.locked() || !S.why) return;
    S.whyTries++;
    const ok = S.why === 2;
    S.whyOk = S.whyOk || ok;
    const fb = $('#sWhyFb');
    if (ok) { fb.textContent = OK_MSG; fb.className = 'fb good'; sfx.ding(); }
    else { fb.textContent = '우주에서는 왜 안 올라왔을까요? 다시 골라 보세요.'; fb.className = 'fb warn'; sfx.wrong(); ctx.shake($('#sWhy')); }
    ctx.mark(); renderPanel();
  }
  const allTried = () => SCENES.every(s => S.suck[s] >= 0.5);

  function pointer(type, x, y) {
    if (type === 'down') {
      if (Math.hypot(x - HEAD.x, y - HEAD.y) < HEAD.r + 10 || (Math.abs(x - 442) < 30 && Math.abs(y - 90) < 20)) { suckStart(); return 'press'; }
      return null;
    }
    if (type === 'up') suckEnd();
  }
  const cursorAt = (x, y) => (Math.hypot(x - HEAD.x, y - HEAD.y) < HEAD.r + 6 ? 'pointer' : '');
  function onKey(e) {
    if (e.key === ' ' && !e.target.closest('button, input')) { e.preventDefault(); if (!e.repeat) suckStart(); }
  }
  function onKeyUp(e) { if (e.key === ' ') suckEnd(); }

  /* ───── 그리기 ───── */
  function drawLiquidCol(g, low) {
    const yl = R.h > 0.003 ? liqTop() : surfY();      // 빨대 속 음료 윗면(음료 속에 잠긴 부분은 늘 음료)
    g.fillStyle = '#a0522d';
    g.fillRect(ST.x0, yl, ST.x1 - ST.x0, 540 - yl);
    if (!low) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(ST.x0 + 4, yl, 5, 540 - yl); }
    g.strokeStyle = '#7c3a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(ST.x0, yl); g.lineTo(ST.x1, yl); g.stroke();
  }
  function drawHead(g) {
    // 빨대를 내려다보는 옆얼굴(간단한 도형)
    const { x, y, r } = HEAD;
    g.save();
    g.fillStyle = '#f6c9a8'; g.strokeStyle = '#b97a56'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.stroke();
    g.beginPath(); g.arc(x - 44, y + 12, 8, Math.PI * 0.4, Math.PI * 1.6); g.fill(); g.stroke();      // 코
    g.fillStyle = '#4a2c1a'; g.beginPath(); g.arc(x + 8, y - 6, r - 2, Math.PI * 1.25, Math.PI * 2.35); g.closePath(); g.fill();   // 머리카락
    g.fillStyle = '#f6c9a8'; g.beginPath(); g.ellipse(x + 14, y + 8, 8, 11, 0, 0, 6.283); g.fill(); g.stroke();                       // 귀
    g.fillStyle = '#1f2937'; g.beginPath(); g.arc(x - 22, y - 4, 4.5, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(244,114,182,.35)'; g.beginPath(); g.arc(x - 12, y + 18, 8, 0, 6.283); g.fill();
    // 입술(빨대 끝을 물고 있음)
    g.fillStyle = R.sucking ? '#e11d48' : '#f43f5e';
    g.beginPath(); g.ellipse(442, 88, R.sucking ? 15 : 18, R.sucking ? 8 : 9, 0, 0, 6.283); g.fill();
    g.restore();
    for (const m of R.mouthPuff) drawP(g, { x: m.x + m.t * 10, y: m.y - m.t * 30, kind: m.kind, ang: m.ang }, ctx.radius() * 0.9, ctx.dpr(), true, 1 - m.t / 0.5);
  }
  function drawZoom(g, low) {
    const { x, y, r } = ZOOM;
    g.save();
    g.fillStyle = S.scene === 'space' ? '#0f172a' : '#fff'; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    g.clip();
    g.fillStyle = '#a0522d'; g.fillRect(x - r, y + 36, r * 2, r);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - r, y + 36, r * 2, 5);
    g.fillStyle = 'rgba(148,163,184,.5)'; g.fillRect(x - 3, y - r, 6, r * 2);
    for (const p of R.zoomL.concat(R.zoomR)) drawP(g, p, 7, ctx.dpr(), low);
    R.zfx.draw(g, low);
    g.restore();
    g.strokeStyle = '#7c3aed'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke();
    tag(g, x - 44, y + r + 14, '빨대 밖 표면', { fs: 13, bg: '#f5f3ff', border: '#7c3aed', ink: '#5b21b6' });
    tag(g, x + 44, y + r + 14, '빨대 속 표면', { fs: 13, bg: '#f5f3ff', border: '#7c3aed', ink: '#5b21b6' });
    tag(g, x, y - r - 2, '🔍 음료 표면 확대', { fs: 13, bg: '#7c3aed', ink: '#fff', w: 800 });
    // 원에서 컵 표면으로 이어지는 점선
    g.save(); g.setLineDash([5, 5]); g.strokeStyle = 'rgba(124,58,237,.55)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x - r * 0.7, y + r * 0.7); g.lineTo(ST.x1 + 10, surfY() - 2); g.stroke(); g.restore();
  }
  function draw(g, low) {
    const space = S.scene === 'space';
    if (space) {
      g.fillStyle = '#0b1026'; g.fillRect(-600, -600, W + 1200, 1400);
      for (const s of R.stars) { g.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(s.tw + performance.now() / 700)})`; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill(); }
      g.fillStyle = '#475569'; g.fillRect(-600, FLOOR, W + 1200, 700);
    } else {
      const bg = g.createLinearGradient(0, 0, 0, FLOOR);
      bg.addColorStop(0, '#fffdf7'); bg.addColorStop(1, '#f3efe6');
      g.fillStyle = bg; g.fillRect(-600, -600, W + 1200, FLOOR + 600);
      g.fillStyle = '#c99b6d'; g.fillRect(-600, FLOOR, W + 1200, 700); g.fillStyle = '#b5885b'; g.fillRect(-600, FLOOR, W + 1200, 4);
    }
    const r = ctx.radius(), dpr = ctx.dpr();
    for (const p of R.out) drawP(g, p, r * 0.92, dpr, low);
    // 컵/병
    const sy = surfY();
    if (S.scene === 'sealed') {
      g.fillStyle = 'rgba(220,235,245,.8)'; g.fillRect(JARB.x0, 252, JARB.x1 - JARB.x0, FLOOR - 252);
      g.fillStyle = '#a0522d'; g.fillRect(JARB.x0 + 6, sy, JARB.x1 - JARB.x0 - 12, FLOOR - sy - 6);
      for (const p of R.inner) drawP(g, p, r, dpr, low);
      g.strokeStyle = '#4b6a88'; g.lineWidth = 6; g.strokeRect(JARB.x0 + 3, 252, JARB.x1 - JARB.x0 - 6, FLOOR - 255);
      g.fillStyle = '#0f766e'; roundRect(g, JARB.x0 - 6, JARB.y0, JARB.x1 - JARB.x0 + 12, 18, 5); g.fill();
      tag(g, (JARB.x0 + JARB.x1) / 2 - 40, 270, '병 속 공기', { fs: 12, bg: 'rgba(255,255,255,.85)' });
    } else {
      g.fillStyle = space ? 'rgba(148,163,184,.18)' : 'rgba(220,235,245,.55)'; g.fillRect(CUP.x0, CUP.y0, CUP.x1 - CUP.x0, FLOOR - CUP.y0);
      g.fillStyle = '#a0522d'; g.fillRect(CUP.x0 + 6, sy, CUP.x1 - CUP.x0 - 12, FLOOR - sy - 6);
      if (!low) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(CUP.x0 + 6, sy, CUP.x1 - CUP.x0 - 12, 5); }
      g.strokeStyle = space ? '#94a3b8' : '#4b6a88'; g.lineWidth = 6; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(CUP.x0 + 3, CUP.y0); g.lineTo(CUP.x0 + 3, FLOOR - 3); g.lineTo(CUP.x1 - 3, FLOOR - 3); g.lineTo(CUP.x1 - 3, CUP.y0); g.stroke();
    }
    // 빨대
    g.fillStyle = space ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.65)'; g.fillRect(ST.x0, ST.top - 8, ST.x1 - ST.x0, 540 - ST.top + 8);
    drawLiquidCol(g, low);
    for (const p of R.straw) drawP(g, p, r, dpr, low);
    g.strokeStyle = '#e11d48'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(STO.x0 + 2.5, 90); g.lineTo(STO.x0 + 2.5, 540); g.moveTo(STO.x1 - 2.5, 90); g.lineTo(STO.x1 - 2.5, 540); g.stroke();
    if (!low) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(STO.x0 + 2.5, 92); g.lineTo(STO.x0 + 2.5, 538); g.stroke(); }
    R.fx.draw(g, low);
    drawHead(g);
    drawZoom(g, low);
    tag(g, 120, 30, (space ? '🌌 ' : S.scene === 'sealed' ? '🍶 ' : '🌍 ') + SCENE_KO[S.scene], { fs: 16, w: 800, bg: space ? '#1e293b' : '#fff', ink: space ? '#e2e8f0' : '#1f2937', border: space ? '#64748b' : '#cbd5e1' });
    if (space) tag(g, 120, 62, '공기 없음 · 기체 입자 0개', { fs: 13, bg: '#1e293b', ink: '#fca5a5', border: '#7f1d1d' });
    if (R.sucking) tag(g, HEAD.x + 104, 70, '쭈욱— 빠는 중', { fs: 13, bg: '#fff1f2', border: '#e11d48', ink: '#9f1239' });
    else if (R.h > 0.05 && !R.open) tag(g, HEAD.x + 104, 70, '입을 막고 있어요', { fs: 13, bg: space ? '#1e293b' : '#fff', border: '#cbd5e1', ink: space ? '#e2e8f0' : '#374151' });
  }

  /* ───── 패널 ───── */
  function renderPanel() {
    SCENES.forEach(s => {
      const b = $(`#s_${s}`);
      b.setAttribute('aria-pressed', S.scene === s);
      b.classList.toggle('done', s === 'earth' ? S.reached : S.suck[s] >= 2);
    });
    const ps = R.open ? Math.min(1, pStraw() + (1 - pStraw()) * 0.5) : pStraw();
    $('#sBarIn').style.width = `${Math.min(1, ps) / 1.25 * 100}%`;
    $('#sBarSurf').style.width = `${pSurf() / 1.25 * 100}%`;
    $('#sRelease').disabled = !(R.h > 0.02 || nStraw() < n0());
    SCENES.forEach(s => { $(`#sT_${s}`).textContent = `${S.suck[s].toFixed(1)}초`; });
    const tried = allTried();
    $('#sWhy').classList.toggle('dim', !tried);
    $('#sWhyLock').hidden = tried;
    document.querySelectorAll('#sWhy .chip').forEach(b => { b.disabled = !tried; b.setAttribute('aria-pressed', String(+b.dataset.v === S.why)); });
    $('#sWhyCheck').disabled = !tried || !S.why;
    if (S.whyOk && !$('#sWhyFb').textContent) { $('#sWhyFb').textContent = OK_MSG; $('#sWhyFb').className = 'fb good'; }
  }
  function wire() {
    SCENES.forEach(s => $(`#s_${s}`).addEventListener('click', ctx.guard(() => setScene(s))));
    const b = $('#sSuck');
    b.addEventListener('pointerdown', ctx.guard(e => { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); suckStart(); }));
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, suckEnd));
    b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); ctx.guard(suckStart)(); } });
    b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.stopPropagation(); suckEnd(); } });
    b.addEventListener('click', e => e.preventDefault());
    $('#sRelease').addEventListener('click', ctx.guard(release));
    document.querySelectorAll('#sWhy .chip').forEach(c => c.addEventListener('click', ctx.guard(() => {
      S.why = +c.dataset.v; sfx.tok(); $('#sWhyFb').textContent = ''; ctx.mark(); renderPanel();
    })));
    $('#sWhyCheck').addEventListener('click', ctx.guard(checkWhy));
  }
  function bridge() {
    return { strawScene: S.scene, drinkReached: S.reached,
      suckSeconds: { earth: +S.suck.earth.toFixed(1), sealed: +S.suck.sealed.toFixed(1), space: +S.suck.space.toFixed(1) },
      whyAnswer: S.why, whyTries: S.whyTries };
  }
  const snapshot = () => JSON.parse(JSON.stringify(S));
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    if (!SCENES.includes(S.scene)) S.scene = 'earth';
    S.suck = { earth: 0, sealed: 0, space: 0, ...(d.suck || {}) };
  }
  function reset() {
    suckEnd();
    Object.assign(S, { scene: 'earth', reached: false, suck: { earth: 0, sealed: 0, space: 0 }, why: 0, whyTries: 0, whyOk: false });
    $('#sWhyFb').textContent = '';
    init();
  }
  const toScreenPts = { mouth: () => ({ x: HEAD.x - 10, y: HEAD.y + 10 }), zoom: () => ({ x: ZOOM.x, y: ZOOM.y }) };
  return { S, R, init, wire, step, draw, pointer, cursorAt, renderPanel, onKey, onKeyUp, bridge, snapshot, restore, reset,
    pts: toScreenPts, allTried, isSucking: () => R.sucking, onLock: suckEnd, suckEnd };
}
