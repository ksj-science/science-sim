// ② 모든 방향 · 대기압 — 유리 종 속 풍선, 압력 센서(감지면 방향), 진공 펌프·밸브
import { W, rand, makeP, airKind, move, keepIn, keepOutRound, keepOutRect, keepInCircle, keepOutCircle, keepInWorld,
  FX, drawP, spawnWhere, gauge, roundRect, tag, atm, fmtAtm, arrow } from './engine.js';

const FLOOR = 580;
const AIR0 = 40, AIR_MIN = 4, PER_PUMP = 4, IN_N = 20;
const JAR = { x0: 170, x1: 530, y0: 120, y1: 520, rt: 90 };
const JAR_OUT = { x0: 162, x1: 538, y0: 112, y1: 542, rt: 98 };
const BC = { x: 350, y: 335 }, R0 = 60;
const SENS = { x: 236, y: 196, h: 22 };
const PUMP = { x0: 648, x1: 732, y0: 300, y1: 530 };
const INLET = { x: 526, y: 500 };
const DIRS = ['up', 'right', 'down', 'left'];
export const DIR_KO = { up: '위', right: '오른쪽', down: '아래', left: '왼쪽' };

export function createBalloon(ctx) {
  const { sfx, $ } = ctx;
  const S = { air: AIR0, minP: 1, sensorDir: 'up', records: { up: null, right: null, down: null, left: null },
    pumped: false, refilled: false, resultShown: false };
  const R = { jar: [], inb: [], out: [], flow: [], fx: new FX(), br: R0, handle: 0, hDrag: null, armed: true,
    sensAng: 0, jitterJar: 0, jitterSens: 0, refill: 0, refillT: 0, sensHits: 0 };
  const P = () => S.air / AIR0;
  const targetR = () => R0 * (1 + 0.5 * (1 - P()));
  const sensRect = () => ({ x0: SENS.x - SENS.h, x1: SENS.x + SENS.h, y0: SENS.y - SENS.h, y1: SENS.y + SENS.h });
  const inJarFree = (x, y) => Math.hypot(x - BC.x, y - BC.y) > R.br + 10 && !(Math.abs(x - SENS.x) < 32 && Math.abs(y - SENS.y) < 32)
    && (y > JAR.y0 + JAR.rt || Math.hypot(x - (x < 350 ? JAR.x0 + JAR.rt : JAR.x1 - JAR.rt), y - (JAR.y0 + JAR.rt)) < JAR.rt - 10 || (x > JAR.x0 + JAR.rt && x < JAR.x1 - JAR.rt));
  const outsideFree = (x, y) => !(x > JAR_OUT.x0 - 6 && x < JAR_OUT.x1 + 6 && y > JAR_OUT.y0 - 6) && !(x > PUMP.x0 - 30 && x < PUMP.x1 + 30 && y > 170)
    && !(Math.hypot(x - 350, y - 62) < 50) && !(Math.hypot(x - 78, y - 200) < 48) && !(x > 520 && x < 660 && y > 470);

  function init() {
    R.br = targetR();
    R.jar = []; R.inb = []; R.out = [];
    for (let i = 0; i < S.air; i++) { const p = spawnWhere(inJarFree, JAR.x0 + 8, JAR.y0 + 8, JAR.x1 - 8, JAR.y1 - 8); R.jar.push(makeP(p.x, p.y, airKind())); }
    for (let i = 0; i < IN_N; i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (R.br - 10);
      R.inb.push(makeP(BC.x + Math.cos(a) * d, BC.y + Math.sin(a) * d, 'in'));
    }
    for (let i = 0; i < 100; i++) { const p = spawnWhere(outsideFree, 8, 8, W - 8, FLOOR - 8); R.out.push(makeP(p.x, p.y, airKind())); }
    R.sensAng = DIRS.indexOf(S.sensorDir) * Math.PI / 2;
    renderPanel();
  }

  function step(dt) {
    const r = ctx.radius(), arrows = ctx.arrowsOn();
    R.br += (targetR() - R.br) * (1 - Math.exp(-3 * dt));
    R.jitterJar *= Math.exp(-6 * dt); R.jitterSens *= Math.exp(-6 * dt);
    const ta = DIRS.indexOf(S.sensorDir) * Math.PI / 2;
    let da = ta - R.sensAng; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    R.sensAng += da * (1 - Math.exp(-12 * dt));
    // 펌프 손잡이 복귀
    if (!R.hDrag) R.handle += (0 - R.handle) * (1 - Math.exp(-6 * dt));
    if (R.handle < 0.25) R.armed = true;
    // 유리 종 속 공기
    const sr = sensRect();
    for (let i = R.jar.length - 1; i >= 0; i--) {
      const p = R.jar[i];
      move(p, dt);
      if (p.leave) {
        const dx = INLET.x - p.x, dy = INLET.y - p.y, d = Math.hypot(dx, dy) || 1;
        p.vx = dx / d * 280; p.vy = dy / d * 280;
        if (d < 14) { R.jar.splice(i, 1); R.flow.push({ x: INLET.x + 8, y: 505, kind: p.kind, ang: p.ang, stage: 0 }); continue; }
        keepOutCircle(p, BC.x, BC.y, R.br, r, null);
        continue;
      }
      const hits = [];
      keepIn(p, JAR, r, hits);
      keepOutCircle(p, BC.x, BC.y, R.br, r, hits);
      const sh = keepOutRect(p, sr, r, null);
      if (sh) {
        const face = (S.sensorDir === 'up' && sh.ny === 1) || (S.sensorDir === 'down' && sh.ny === -1)
          || (S.sensorDir === 'left' && sh.nx === 1) || (S.sensorDir === 'right' && sh.nx === -1);
        R.fx.add(sh, face ? '#d97706' : '#94a3b8', arrows && face, face ? 1.25 : 0.6);
        if (face) { R.jitterSens = rand(-0.03, 0.03); R.sensHits++; }
      }
      for (const h of hits) {
        const onBalloon = Math.abs(Math.hypot(h.x - BC.x, h.y - BC.y) - R.br) < 2;
        R.fx.add(h, '#2563eb', arrows, onBalloon ? 1 : 0.8);
        R.jitterJar = rand(-0.03, 0.03);
      }
    }
    // 풍선 속
    for (const p of R.inb) {
      move(p, dt);
      const h = keepInCircle(p, BC.x, BC.y, R.br, r * 0.9, null);
      if (h) R.fx.add(h, '#ea580c', arrows, 1);
    }
    // 바깥 공기
    for (const p of R.out) {
      move(p, dt); keepInWorld(p, r, FLOOR);
      const hits = [];
      keepOutRound(p, JAR_OUT, r, hits);
      keepOutRect(p, PUMP, r, hits);
      keepOutRect(p, { x0: 538, x1: 648, y0: 494, y1: 516 }, r, null);
      for (const h of hits) R.fx.add(h, '#64748b', arrows, 0.7);
    }
    R.out = R.out.filter(p => !(p.fade && p.life > 3));
    // 관(파이프)을 지나 펌프 밖으로
    for (let i = R.flow.length - 1; i >= 0; i--) {
      const f = R.flow[i];
      if (f.stage === 0) { f.x += 240 * dt; if (f.x > (PUMP.x0 + PUMP.x1) / 2) f.stage = 1; }
      else { f.y -= 240 * dt; if (f.y < PUMP.y0 - 4) { R.flow.splice(i, 1); const q = makeP(f.x, PUMP.y0 - 10, f.kind, 0, -1); q.fade = true; R.out.push(q); } }
    }
    // 밸브: 공기 다시 들어옴
    if (R.refill > 0) {
      R.refillT += dt;
      while (R.refillT > 1 / 28 && S.air < AIR0) {
        R.refillT -= 1 / 28;
        const p = makeP(INLET.x - 4, INLET.y + rand(-6, 6), airKind(), -1, -0.3); R.jar.push(p); S.air++;
      }
      if (S.air >= AIR0) {
        R.refill = 0;
        if (S.pumped && !S.refilled) S.refilled = true;
        ctx.bubble('공기가 다시 들어와 1.0 기압이 됐어요', 'ok');
        renderPanel();
      }
      ctx.mark();
    }
    R.fx.step(dt);
  }

  /* ───── 조작 ───── */
  function pumpOnce(fromHandle = false) {
    if (ctx.locked()) return;
    if (R.refill) return;
    if (S.air <= AIR_MIN) { ctx.bubble('펌프로 더 뺄 수 없어요(약 0.1 기압이 한계)', 'warn'); sfx.wrong(); return; }
    const n = Math.min(PER_PUMP, S.air - AIR_MIN);
    const c = R.jar.filter(p => !p.leave).sort((a, b) => Math.hypot(a.x - INLET.x, a.y - INLET.y) - Math.hypot(b.x - INLET.x, b.y - INLET.y));
    for (let i = 0; i < n && i < c.length; i++) c[i].leave = true;
    S.air -= n;
    S.minP = Math.min(S.minP, P());
    if (S.air <= AIR0 * 0.3 + 1e-9) S.pumped = true;
    sfx.pump();
    if (R.br + 2 < targetR()) setTimeout(() => sfx.stretch(), 120);
    if (!fromHandle) { R.handle = 1; }
    if (S.pumped && !S.resultShown) { S.resultShown = true; showResult(true); }
    ctx.mark(); renderPanel();
  }
  function openValve() {
    if (ctx.locked()) return;
    if (S.air >= AIR0) { ctx.bubble('이미 바깥과 같은 1.0 기압이에요', 'info'); sfx.tok(); return; }
    R.refill = 1; R.refillT = 0;
    sfx.valve();
    renderPanel();
  }
  function rotateSensor() {
    if (ctx.locked()) return;
    S.sensorDir = DIRS[(DIRS.indexOf(S.sensorDir) + 1) % 4];
    sfx.turn(); ctx.mark(); renderPanel();
  }
  function record() {
    if (ctx.locked()) return;
    const had = S.records[S.sensorDir] != null;
    S.records[S.sensorDir] = atm(P());
    sfx.record();
    const n = Object.values(S.records).filter(v => v != null).length;
    ctx.bubble(`감지면 ${DIR_KO[S.sensorDir]}: ${fmtAtm(P())} ${had ? '(다시 기록)' : '기록'} · ${n}/4 방향`, 'ok');
    ctx.mark(); renderPanel();
  }
  function showResult(on) { $('#jResult').hidden = !on; }

  function pointer(type, x, y) {
    if (type === 'down') {
      if (Math.abs(x - SENS.x) < 36 && Math.abs(y - SENS.y) < 36) { rotateSensor(); return 'none'; }
      const hy = handleY();
      if (x > PUMP.x0 - 40 && x < PUMP.x1 + 40 && Math.abs(y - hy) < 30) { R.hDrag = { y0: y, h0: R.handle }; sfx.tok(); return 'grab'; }
      if (Math.hypot(x - 588, y - 462) < 26) { openValve(); return 'none'; }
      return null;
    }
    if (type === 'move' && R.hDrag) {
      R.handle = Math.max(0, Math.min(1, R.hDrag.h0 + (y - R.hDrag.y0) / 110));
      if (R.handle > 0.92 && R.armed) { R.armed = false; pumpOnce(true); }
      return;
    }
    if (type === 'up') R.hDrag = null;
  }
  function cursorAt(x, y) {
    if (Math.abs(x - SENS.x) < 36 && Math.abs(y - SENS.y) < 36) return 'pointer';
    if (x > PUMP.x0 - 40 && x < PUMP.x1 + 40 && Math.abs(y - handleY()) < 30) return 'ns-resize';
    if (Math.hypot(x - 588, y - 462) < 26) return 'pointer';
    return '';
  }
  const handleY = () => 228 + R.handle * 110;

  /* ───── 그리기 ───── */
  function draw(g, low) {
    const bg = g.createLinearGradient(0, 0, 0, FLOOR);
    bg.addColorStop(0, '#f8fbff'); bg.addColorStop(1, '#edf3f9');
    g.fillStyle = bg; g.fillRect(-600, -600, W + 1200, FLOOR + 600);
    g.fillStyle = '#d9c7a7'; g.fillRect(-600, FLOOR, W + 1200, 700); g.fillStyle = '#c7b08a'; g.fillRect(-600, FLOOR, W + 1200, 4);
    const r = ctx.radius(), dpr = ctx.dpr();
    for (const p of R.out) drawP(g, p, r * 0.92, dpr, low, p.fade ? Math.max(0, 1 - p.life / 3) : 1);
    // 받침판
    g.fillStyle = '#6b7280'; roundRect(g, 140, 528, 420, 18, 6); g.fill();
    g.fillStyle = '#4b5563'; g.fillRect(180, 546, 340, 34);
    // 유리 종 안
    g.save();
    g.beginPath(); g.moveTo(JAR.x0, JAR.y1); g.lineTo(JAR.x0, JAR.y0 + JAR.rt); g.arcTo(JAR.x0, JAR.y0, JAR.x0 + JAR.rt, JAR.y0, JAR.rt);
    g.lineTo(JAR.x1 - JAR.rt, JAR.y0); g.arcTo(JAR.x1, JAR.y0, JAR.x1, JAR.y0 + JAR.rt, JAR.rt); g.lineTo(JAR.x1, JAR.y1); g.closePath();
    const thin = 1 - P();
    g.fillStyle = `rgba(${226 - thin * 30},${238 - thin * 20},250,.9)`; g.fill();
    g.restore();
    // 관·밸브·펌프
    g.fillStyle = '#9ca3af'; g.fillRect(530, 496, PUMP.x0 - 530 + 4, 18);
    g.fillStyle = '#e5e7eb'; g.fillRect(534, 500, PUMP.x0 - 534, 10);
    for (const f of R.flow) drawP(g, { x: f.x, y: f.y, kind: f.kind, ang: f.ang }, r * 0.8, dpr, low);
    // 밸브
    g.fillStyle = '#9ca3af'; g.fillRect(582, 470, 12, 28);
    g.fillStyle = R.refill ? '#16a34a' : '#dc2626'; g.beginPath(); g.arc(588, 462, 15, 0, 6.283); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath();
    if (R.refill) { g.moveTo(588, 451); g.lineTo(588, 473); } else { g.moveTo(577, 462); g.lineTo(599, 462); }
    g.stroke();
    tag(g, 588, 432, R.refill ? '밸브 열림' : '밸브', { fs: 13, bg: 'rgba(255,255,255,.9)', border: '#9ca3af' });
    // 펌프 몸통
    const pg = g.createLinearGradient(PUMP.x0, 0, PUMP.x1, 0);
    pg.addColorStop(0, '#94a3b8'); pg.addColorStop(0.5, '#e2e8f0'); pg.addColorStop(1, '#94a3b8');
    g.fillStyle = low ? '#cbd5e1' : pg; roundRect(g, PUMP.x0, PUMP.y0, PUMP.x1 - PUMP.x0, PUMP.y1 - PUMP.y0, 10); g.fill();
    g.strokeStyle = '#475569'; g.lineWidth = 2; g.stroke();
    const hy = handleY();
    g.fillStyle = '#475569'; g.fillRect(686, hy, 8, PUMP.y0 - hy + 30 + R.handle * 60);
    g.fillStyle = '#334155'; g.fillRect(PUMP.x0 + 6, PUMP.y0 + 30 + R.handle * 110, PUMP.x1 - PUMP.x0 - 12, 10);
    g.fillStyle = '#1e293b'; roundRect(g, 640, hy - 12, 100, 22, 11); g.fill();
    if (!ctx.locked() && !S.pumped) { arrow(g, 760, hy - 12, 760, hy + 26, '#7c3aed', 3); arrow(g, 760, hy + 26, 760, hy - 12, '#7c3aed', 3); }
    tag(g, 690, 556, '진공 펌프', { fs: 14, bg: 'rgba(255,255,255,.92)', border: '#94a3b8' });
    // 풍선 속 입자·풍선
    g.save();
    const grd = g.createRadialGradient(BC.x - R.br * 0.35, BC.y - R.br * 0.4, 5, BC.x, BC.y, R.br);
    grd.addColorStop(0, 'rgba(255,236,214,.95)'); grd.addColorStop(1, 'rgba(252,186,120,.75)');
    g.fillStyle = low ? 'rgba(253,210,160,.8)' : grd; g.beginPath(); g.arc(BC.x, BC.y, R.br, 0, 6.283); g.fill();
    g.restore();
    for (const p of R.inb) drawP(g, p, r * 0.9, dpr, low);
    g.strokeStyle = '#c2410c'; g.lineWidth = 3.5; g.beginPath(); g.arc(BC.x, BC.y, R.br, 0, 6.283); g.stroke();
    // 매듭·실
    const ky = BC.y + R.br;
    g.fillStyle = '#c2410c'; g.beginPath(); g.moveTo(BC.x - 7, ky + 10); g.lineTo(BC.x + 7, ky + 10); g.lineTo(BC.x, ky - 1); g.closePath(); g.fill();
    g.strokeStyle = '#78350f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(BC.x, ky + 10);
    g.quadraticCurveTo(BC.x + 12, (ky + 528) / 2, BC.x, 528); g.stroke();
    // 유리 종 속 공기
    for (const p of R.jar) drawP(g, p, r * 0.92, dpr, low);
    // 센서
    g.save(); g.translate(SENS.x, SENS.y); g.rotate(R.sensAng);
    g.fillStyle = '#334155'; roundRect(g, -SENS.h, -SENS.h, SENS.h * 2, SENS.h * 2, 6); g.fill();
    g.fillStyle = '#f59e0b'; g.fillRect(-SENS.h, -SENS.h, SENS.h * 2, 8);
    g.restore();
    g.fillStyle = '#fff'; g.font = "800 12px Pretendard, 'Noto Sans KR', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('센서', SENS.x - Math.sin(R.sensAng) * 4, SENS.y + Math.cos(R.sensAng) * 4);
    // 센서 → 바깥 표시기(전선)
    g.strokeStyle = '#475569'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(SENS.x - SENS.h, SENS.y + 6);
    g.quadraticCurveTo(190, 240, JAR.x0 - 4, 236); g.lineTo(110, 222); g.stroke();
    R.fx.draw(g, low);
    // 유리 종 테두리
    g.save();
    g.beginPath(); g.moveTo(JAR.x0, JAR.y1 + 8); g.lineTo(JAR.x0, JAR.y0 + JAR.rt); g.arcTo(JAR.x0, JAR.y0, JAR.x0 + JAR.rt, JAR.y0, JAR.rt);
    g.lineTo(JAR.x1 - JAR.rt, JAR.y0); g.arcTo(JAR.x1, JAR.y0, JAR.x1, JAR.y0 + JAR.rt, JAR.rt); g.lineTo(JAR.x1, JAR.y1 + 8);
    g.strokeStyle = 'rgba(71,119,165,.9)'; g.lineWidth = 6; g.stroke();
    if (!low) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(JAR.x0 + JAR.rt, JAR.y0 + JAR.rt, JAR.rt - 14, Math.PI * 1.1, Math.PI * 1.4); g.stroke(); }
    g.restore();
    // 압력계(유리 종 위) · 센서 표시기(왼쪽)
    g.fillStyle = '#6b7280'; g.fillRect(345, 96, 10, 18);
    gauge(g, 350, 58, 36, P() + R.jitterJar, 2, `유리 종 ${fmtAtm(P())}`, { low, fs: 14, ring: '#1d4ed8' });
    gauge(g, 78, 196, 36, P() + R.jitterSens, 2, `센서 ${fmtAtm(P())}`, { low, fs: 13, ring: '#d97706', needle: '#b45309' });
    tag(g, 78, 266, `감지면: ${DIR_KO[S.sensorDir]}`, { fs: 13, bg: '#fff7ed', border: '#f59e0b', ink: '#92400e' });
    tag(g, 350, 556, '유리 종 · 풍선', { fs: 14, bg: 'rgba(255,255,255,.92)', border: '#94a3b8' });
    if (R.refill) tag(g, 470, 470, '쉬익— 공기가 들어와요', { fs: 13, bg: '#ecfdf5', border: '#16a34a', ink: '#166534' });
  }

  /* ───── 패널 ───── */
  function renderPanel() {
    $('#jP').textContent = fmtAtm(P());
    $('#jN').textContent = `${S.air}개`;
    $('#jDir').textContent = DIR_KO[S.sensorDir];
    $('#jSens').textContent = fmtAtm(P());
    $('#jRec').innerHTML = DIRS.map(d => `<div class="rcell${S.records[d] != null ? ' on' : ''}${S.sensorDir === d ? ' cur' : ''}"><span>${DIR_KO[d]}</span><b>${S.records[d] != null ? '약 ' + S.records[d].toFixed(1) + ' 기압' : '—'}</b></div>`).join('');
    $('#jPump').disabled = S.air <= AIR_MIN || !!R.refill;
    $('#jValve').disabled = S.air >= AIR0 || !!R.refill;
    $('#jValve').classList.toggle('primary', S.pumped && !S.refilled && S.air < AIR0);
    showResult(S.resultShown);
    $('#jBar').style.width = `${P() * 100}%`;
  }
  function wire() {
    $('#jRotate').addEventListener('click', ctx.guard(rotateSensor));
    $('#jRecord').addEventListener('click', ctx.guard(record));
    $('#jPump').addEventListener('click', ctx.guard(() => pumpOnce(false)));
    $('#jValve').addEventListener('click', ctx.guard(openValve));
  }
  function onKey(e) {
    if ((e.key === 'p' || e.key === 'P' || e.key === 'ㅔ') && !e.repeat && !e.target.closest('input')) { e.preventDefault(); pumpOnce(false); }
  }
  function bridge() {
    return { sensorRecords: { ...S.records }, sensorDir: S.sensorDir, jarPressure: atm(P()), jarAirCount: S.air, minJarPressure: atm(S.minP) };
  }
  const snapshot = () => JSON.parse(JSON.stringify(S));
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    S.air = Math.max(AIR_MIN, Math.min(AIR0, d.air | 0 || AIR0));
    if (!DIRS.includes(S.sensorDir)) S.sensorDir = 'up';
  }
  function reset() {
    Object.assign(S, { air: AIR0, minP: 1, sensorDir: 'up', records: { up: null, right: null, down: null, left: null }, pumped: false, refilled: false, resultShown: false });
    R.refill = 0; R.flow = []; R.fx.clear(); R.handle = 0; R.hDrag = null;
    init();
  }
  const pts = { handle: () => ({ x: 690, y: handleY() }), sensor: () => ({ x: SENS.x, y: SENS.y }), balloon: () => ({ x: BC.x, y: BC.y }) };
  return { S, R, init, wire, step, draw, pointer, cursorAt, renderPanel, onKey, bridge, snapshot, restore, reset, pts,
    pressure: P, onLock() { R.hDrag = null; } };
}
