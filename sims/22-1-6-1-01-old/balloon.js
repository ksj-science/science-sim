// ② 모든 방향 · 대기압 — 유리 종 속 풍선(입자 충돌로 움직이는 탄성 고무막), 압력 센서(감지면 방향), 진공 펌프·밸브, 힘의 평형 막대
// 풍선 크기는 코드로 정하지 않음: 고무막 마디가 안팎 입자 충돌 충격량으로 움직이고, 고무 장력이 줄어들려 해서
// '풍선 속 입자 충돌 압력 = 유리 종 속 공기 입자 충돌 압력 + 고무 탄성'이 되는 크기에서 저절로 멈춤(membrane.js).
import { W, rand, makeP, airKind, move, keepIn, keepOutRect, keepOutRound, keepInWorld,
  FX, drawP, spawnWhere, gauge, roundRect, tag, atm, fmtAtm, arrow } from './engine.js';
import { Membrane, setMaxwell, PR, KT } from './membrane.js';

const FLOOR = 580;
const LV_MAX = 9;                       // 펌프 9번 = 약 0.1 기압(펌프의 한계)
const LV_PUMPED = 7;                    // 0.3 기압 이하 = 미션
const N_HIGH = 280, N_LOW = 200;        // 1 기압일 때 유리 종 속 공기 입자 수(그래픽 품질 낮음이면 줄임)
const JAR = { x0: 170, x1: 530, y0: 120, y1: 520, rt: 90 };
const JAR_OUT = { x0: 162, x1: 538, y0: 112, y1: 542, rt: 98 };
const BC = { x: 350, y: 338 }, R1 = 62;                 // R1 = 1 기압에서 평형 반지름(px)
const SENS = { x: 236, y: 196, h: 22 };
const PUMP = { x0: 648, x1: 732, y0: 300, y1: 530 };
const INLET = { x: 526, y: 500 };
const DIRS = ['up', 'right', 'down', 'left'];
export const DIR_KO = { up: '위', right: '오른쪽', down: '아래', left: '왼쪽' };
const COL = { in: '#ea580c', air: '#2563eb', rubber: '#db2777' };
const FONT = "Pretendard, 'Noto Sans KR', sans-serif";

/* 유리 종 속 공기가 쓸 수 있는 넓이(입자 중심이 갈 수 있는 곳) — 둥근 위 모서리 상자 − 센서 − 풍선 */
const JW = JAR.x1 - JAR.x0 - 2 * PR, JH = JAR.y1 - JAR.y0 - 2 * PR, JRT = JAR.rt - PR;
const A_JAR = JW * JH - 2 * JRT * JRT * (1 - Math.PI / 4) - (2 * SENS.h + 2 * PR) ** 2;
const L_WALL = 2 * (JH - JRT) + (JW - 2 * JRT) + Math.PI * JRT + JW + 4 * (2 * SENS.h + 2 * PR);   // 공기가 부딪히는 벽 둘레
const aOut = R => A_JAR - Math.PI * (R + PR) ** 2;

export function createBalloon(ctx) {
  const { sfx, $ } = ctx;
  const S = { lv: 0, minP: 1, sensorDir: 'up', records: { up: null, right: null, down: null, left: null },
    pumped: false, refilled: false, resultShown: false };
  const B = new Membrane({ cx: BC.x, cy: BC.y, R1, Rrest: 40, elFrac: 0.3, aOut, nOut0: N_HIGH });
  const R = { jar: [], out: [], flow: [], fx: new FX(), handle: 0, hDrag: null, armed: true, low: null,
    sensAng: 0, jitterSens: 0, refill: 0, refillT: 0, sensHits: 0, tgt: [],
    wallJ: 0, ballJ: 0, mT: 0, pm: 1, shown: 1, rs: R1, dRdt: 0, fastT: 0, ref: R1, calm: 0 };
  const nominal = () => Math.round((1 - 0.1 * S.lv) * 10) / 10;   // 펌프 횟수로 정한 목표 압력(기압)
  const P = () => R.shown;                                         // 화면 압력계 = 충돌로 잰 값(0.1 단위)
  const live = () => R.jar.filter(p => !p.leave).length;
  const sensRect = () => ({ x0: SENS.x - SENS.h, x1: SENS.x + SENS.h, y0: SENS.y - SENS.h, y1: SENS.y + SENS.h });
  const inJarFree = (x, y) => Math.hypot(x - BC.x, y - BC.y) > B.meanR() + 10 && !(Math.abs(x - SENS.x) < 32 && Math.abs(y - SENS.y) < 32)
    && (y > JAR.y0 + JAR.rt || Math.hypot(x - (x < 350 ? JAR.x0 + JAR.rt : JAR.x1 - JAR.rt), y - (JAR.y0 + JAR.rt)) < JAR.rt - 10 || (x > JAR.x0 + JAR.rt && x < JAR.x1 - JAR.rt));
  const outsideFree = (x, y) => !(x > JAR_OUT.x0 - 6 && x < JAR_OUT.x1 + 6 && y > JAR_OUT.y0 - 6) && !(x > PUMP.x0 - 30 && x < PUMP.x1 + 30 && y > 170)
    && !(Math.hypot(x - 350, y - 62) < 50) && !(Math.hypot(x - 78, y - 200) < 48) && !(x > 520 && x < 660 && y > 470);
  const airP = (x, y) => setMaxwell(makeP(x, y, airKind()));

  function init() {
    R.low = ctx.low();
    B.setN(R.low ? N_LOW : N_HIGH);
    R.tgt = Array.from({ length: LV_MAX + 1 }, (_, i) => B.nOutFor(1 - 0.1 * i));
    const f = 1 - 0.1 * S.lv;
    B.setR(B.eqR(f));
    B.inb = [];
    const Rm = B.meanR() - PR - 3;
    for (let i = 0; i < B.nIn; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * Rm; B.inb.push(setMaxwell(makeP(BC.x + Math.cos(a) * d, BC.y + Math.sin(a) * d, 'in'))); }
    R.jar = [];
    for (let i = 0; i < R.tgt[S.lv]; i++) { const p = spawnWhere(inJarFree, JAR.x0 + 8, JAR.y0 + 8, JAR.x1 - 8, JAR.y1 - 8); R.jar.push(airP(p.x, p.y)); }
    thermostat(R.jar); thermostat(B.inb);
    if (!R.out.length) for (let i = 0; i < 100; i++) { const p = spawnWhere(outsideFree, 8, 8, W - 8, FLOOR - 8); R.out.push(makeP(p.x, p.y, airKind())); }
    R.flow = [];
    B.resetMeas(f);
    R.pm = f; R.shown = atm(f); R.wallJ = R.ballJ = R.mT = 0;
    R.rs = B.meanR(); R.dRdt = 0; R.fastT = 0; R.calm = 0;
    R.ref = 0.96 * B.eqR(1);                         // 처음 크기(1 기압) — 아래 step에서 1 기압일 때 실제 크기로 맞춰 감
    R.sensAng = DIRS.indexOf(S.sensorDir) * Math.PI / 2;
    renderPanel();
  }

  /* ───── 반복 ───── */
  /** 온도 일정: 입자 무리의 평균 운동 에너지를 늘 같게(빠르기 분포 모양은 그대로, 입자 수가 적어도 압력이 치우치지 않게) */
  function thermostat(arr) {
    let s2 = 0, n = 0;
    for (const p of arr) if (!p.leave) { s2 += p.vx * p.vx + p.vy * p.vy; n++; }
    if (!n || !s2) return;
    const k = Math.sqrt(2 * KT * n / s2);
    for (const p of arr) if (!p.leave) { p.vx *= k; p.vy *= k; }
  }
  function pushOut(p) {   // 펌프로 빠져나가는 입자는 고무막을 밀지 않고 비켜 감
    const dx = p.x - BC.x, dy = p.y - BC.y, d = Math.hypot(dx, dy) || 1, rm = B.local(dx, dy).rm + PR;
    if (d < rm) { p.x = BC.x + dx / d * rm; p.y = BC.y + dy / d * rm; }
  }
  function step(dt) {
    if (ctx.low() !== R.low) init();                     // 그래픽 품질이 바뀌면 입자 수를 맞춰 다시 채움
    const arrows = ctx.arrowsOn(), rd = ctx.radius();
    R.jitterSens *= Math.exp(-6 * dt);
    const ta = DIRS.indexOf(S.sensorDir) * Math.PI / 2;
    let da = ta - R.sensAng; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    R.sensAng += da * (1 - Math.exp(-12 * dt));
    if (!R.hDrag) R.handle += (0 - R.handle) * (1 - Math.exp(-6 * dt));
    if (R.handle < 0.25) R.armed = true;
    // 유리 종 속 공기
    const sr = sensRect(), reach2 = (B.meanR() + 40) ** 2;
    for (let i = R.jar.length - 1; i >= 0; i--) {
      const p = R.jar[i];
      move(p, dt);
      if (p.leave) {
        const dx = INLET.x - p.x, dy = INLET.y - p.y, d = Math.hypot(dx, dy) || 1;
        p.vx = dx / d * 300; p.vy = dy / d * 300; pushOut(p);
        if (d < 14) { R.jar.splice(i, 1); R.flow.push({ x: INLET.x + 8, y: 505, kind: p.kind, ang: p.ang, stage: 0 }); }
        continue;
      }
      const vx0 = p.vx, vy0 = p.vy;
      const wh = keepIn(p, JAR, PR, null);
      const sh = keepOutRect(p, sr, PR, null);
      if (wh || sh) R.wallJ += Math.hypot(p.vx - vx0, p.vy - vy0);
      if (wh && Math.random() < 0.35) R.fx.add(wh, COL.air, arrows, 0.75);
      if (sh) {
        const face = (S.sensorDir === 'up' && sh.ny === 1) || (S.sensorDir === 'down' && sh.ny === -1)
          || (S.sensorDir === 'left' && sh.nx === 1) || (S.sensorDir === 'right' && sh.nx === -1);
        R.fx.add(sh, face ? '#d97706' : '#94a3b8', arrows && face, face ? 1.25 : 0.6);
        if (face) { R.jitterSens = rand(-0.03, 0.03); R.sensHits++; }
      }
      const dx = p.x - BC.x, dy = p.y - BC.y;
      if (dx * dx + dy * dy < reach2) {
        const h = B.collide(p, false);
        if (h) { R.ballJ += h.J; R.fx.add(h, COL.air, arrows, 1); }
      }
    }
    // 풍선 속 입자
    for (const p of B.inb) {
      move(p, dt);
      const h = B.collide(p, true);
      if (h) R.fx.add(h, COL.in, arrows, 1);
    }
    const el = B.stepMem(dt); B.updMeas(dt, el);
    R.thT = (R.thT || 0) + dt;
    if (R.thT > 0.2) { R.thT = 0; thermostat(R.jar); thermostat(B.inb); }
    // 충돌로 잰 유리 종 속 압력(벽·센서·풍선 겉면에 부딪힌 충격량 ÷ 둘레 ÷ 시간, 약 2.5초 평균)
    R.mT += dt;
    if (R.mT >= 0.25) {
      const inst = (R.wallJ + R.ballJ) / ((L_WALL + B.per) * R.mT) / B.P0;
      R.pm += (inst - R.pm) * (1 - Math.exp(-R.mT / (R.fastT > 0 || R.refill ? 0.8 : 2.5)));   // 펌프·밸브 직후엔 빨리 따라감
      R.wallJ = R.ballJ = 0; R.mT = 0;
      // 0.1 단위 표시는 잰 값이 지금 숫자에서 0.065 넘게 벗어날 때만 바꿈(숫자가 깜빡이지 않게)
      if (Math.abs(R.pm - R.shown) > 0.065) { R.shown = atm(R.pm); renderPanel(); ctx.mark(); }
    }
    R.fastT = Math.max(0, R.fastT - dt);
    // 풍선 크기 변화 빠르기(부드럽게) — 평형 표시용
    const mr = B.meanR(), prev = R.rs;
    R.rs += (mr - R.rs) * (1 - Math.exp(-dt / 0.8));
    R.dRdt += ((R.rs - prev) / dt - R.dRdt) * (1 - Math.exp(-dt / 0.8));
    // 처음 크기 = 1 기압에서 평형일 때 잰 크기(점선·balloonScale 기준)
    R.calm = S.lv === 0 && !R.refill && Math.abs(R.dRdt) < 2.5 ? R.calm + dt : 0;
    if (R.calm > 3) R.ref += (B.effR() - R.ref) * (1 - Math.exp(-dt / 6));
    // 바깥 공기
    for (const p of R.out) {
      move(p, dt); keepInWorld(p, rd, FLOOR);
      const hits = [];
      keepOutRound(p, JAR_OUT, rd, hits);
      keepOutRect(p, PUMP, rd, hits);
      keepOutRect(p, { x0: 538, x1: 648, y0: 494, y1: 516 }, rd, null);
      for (const h of hits) R.fx.add(h, '#64748b', arrows, 0.7);
    }
    R.out = R.out.filter(p => !(p.fade && p.life > 3));
    // 관(파이프)을 지나 펌프 밖으로
    for (let i = R.flow.length - 1; i >= 0; i--) {
      const f = R.flow[i];
      if (f.stage === 0) { f.x += 260 * dt; if (f.x > (PUMP.x0 + PUMP.x1) / 2) f.stage = 1; }
      else {
        f.y -= 260 * dt;
        if (f.y < PUMP.y0 - 4) { R.flow.splice(i, 1); if (R.out.length < 150) { const q = makeP(f.x, PUMP.y0 - 10, f.kind, 0, -1); q.fade = true; R.out.push(q); } }
      }
    }
    // 밸브: 바깥 공기가 다시 들어옴
    if (R.refill > 0) {
      R.refillT += dt;
      while (R.refillT > 1 / 180 && live() < R.tgt[0]) {
        R.refillT -= 1 / 180;
        const p = makeP(INLET.x - 6, INLET.y + rand(-8, 8), airKind()); setMaxwell(p); p.vx = -Math.abs(p.vx) - 60; R.jar.push(p);
      }
      if (live() >= R.tgt[0]) {
        R.refill = 0; S.lv = 0; R.fastT = 3;
        if (S.pumped && !S.refilled) S.refilled = true;
        ctx.bubble('공기가 다시 들어왔어요 — 풍선을 지켜봐요', 'ok');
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
    if (S.lv >= LV_MAX) { ctx.bubble('펌프로 더 뺄 수 없어요(약 0.1 기압이 한계)', 'warn'); sfx.wrong(); return; }
    S.lv++; R.fastT = 3;
    const c = R.jar.filter(p => !p.leave).sort((a, b) => Math.hypot(a.x - INLET.x, a.y - INLET.y) - Math.hypot(b.x - INLET.x, b.y - INLET.y));
    const n = c.length - R.tgt[S.lv];
    for (let i = 0; i < n && i < c.length; i++) c[i].leave = true;
    S.minP = Math.min(S.minP, nominal());
    if (S.lv >= LV_PUMPED) S.pumped = true;
    sfx.pump();
    setTimeout(() => sfx.stretch(), 350);
    if (!fromHandle) R.handle = 1;
    if (S.pumped && !S.resultShown) { S.resultShown = true; showResult(true); }
    ctx.mark(); renderPanel();
  }
  function openValve() {
    if (ctx.locked()) return;
    if (S.lv === 0 && !R.refill) { ctx.bubble('이미 바깥과 같은 약 1.0 기압이에요', 'info'); sfx.tok(); return; }
    if (R.refill) return;
    R.refill = 1; R.refillT = 0; R.fastT = 4;
    sfx.valve();
    ctx.mark(); renderPanel();
  }
  function rotateSensor() {
    if (ctx.locked()) return;
    S.sensorDir = DIRS[(DIRS.indexOf(S.sensorDir) + 1) % 4];
    sfx.turn(); ctx.mark(); renderPanel();
  }
  function record() {
    if (ctx.locked()) return;
    const had = S.records[S.sensorDir] != null;
    S.records[S.sensorDir] = P();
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
  function membranePath(g, P0) {
    const n = P0.length;
    g.beginPath();
    g.moveTo((P0[n - 1].x + P0[0].x) / 2, (P0[n - 1].y + P0[0].y) / 2);
    for (let i = 0; i < n; i++) { const a = P0[i], b = P0[(i + 1) % n]; g.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); }
    g.closePath();
  }
  function draw(g, low) {
    const bg = g.createLinearGradient(0, 0, 0, FLOOR);
    bg.addColorStop(0, '#f8fbff'); bg.addColorStop(1, '#edf3f9');
    g.fillStyle = low ? '#f3f7fb' : bg; g.fillRect(-600, -600, W + 1200, FLOOR + 600);
    g.fillStyle = '#d9c7a7'; g.fillRect(-600, FLOOR, W + 1200, 700); g.fillStyle = '#c7b08a'; g.fillRect(-600, FLOOR, W + 1200, 4);
    const rd = ctx.radius(), dpr = ctx.dpr(), ra = rd * 0.8;
    for (const p of R.out) drawP(g, p, rd * 0.92, dpr, low, p.fade ? Math.max(0, 1 - p.life / 3) : 1);
    // 받침판
    g.fillStyle = '#6b7280'; roundRect(g, 140, 528, 420, 18, 6); g.fill();
    g.fillStyle = '#4b5563'; g.fillRect(180, 546, 340, 34);
    // 유리 종 안(공기가 적을수록 옅은 보라빛)
    g.beginPath(); g.moveTo(JAR.x0, JAR.y1); g.lineTo(JAR.x0, JAR.y0 + JAR.rt); g.arcTo(JAR.x0, JAR.y0, JAR.x0 + JAR.rt, JAR.y0, JAR.rt);
    g.lineTo(JAR.x1 - JAR.rt, JAR.y0); g.arcTo(JAR.x1, JAR.y0, JAR.x1, JAR.y0 + JAR.rt, JAR.rt); g.lineTo(JAR.x1, JAR.y1); g.closePath();
    const thin = Math.max(0, Math.min(1, 1 - R.pm));
    g.fillStyle = `rgba(${226 - thin * 30},${238 - thin * 20},250,.9)`; g.fill();
    // 관·밸브·펌프
    g.fillStyle = '#9ca3af'; g.fillRect(530, 496, PUMP.x0 - 530 + 4, 18);
    g.fillStyle = '#e5e7eb'; g.fillRect(534, 500, PUMP.x0 - 534, 10);
    for (const f of R.flow) drawP(g, { x: f.x, y: f.y, kind: f.kind, ang: f.ang }, ra, dpr, low);
    g.fillStyle = '#9ca3af'; g.fillRect(582, 470, 12, 28);
    g.fillStyle = R.refill ? '#16a34a' : '#dc2626'; g.beginPath(); g.arc(588, 462, 15, 0, 6.283); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath();
    if (R.refill) { g.moveTo(588, 451); g.lineTo(588, 473); } else { g.moveTo(577, 462); g.lineTo(599, 462); }
    g.stroke();
    tag(g, 588, 432, R.refill ? '밸브 열림' : '밸브', { fs: 13, bg: 'rgba(255,255,255,.9)', border: '#9ca3af' });
    const pg = g.createLinearGradient(PUMP.x0, 0, PUMP.x1, 0);
    pg.addColorStop(0, '#94a3b8'); pg.addColorStop(0.5, '#e2e8f0'); pg.addColorStop(1, '#94a3b8');
    g.fillStyle = low ? '#cbd5e1' : pg; roundRect(g, PUMP.x0, PUMP.y0, PUMP.x1 - PUMP.x0, PUMP.y1 - PUMP.y0, 10); g.fill();
    g.strokeStyle = '#475569'; g.lineWidth = 2; g.stroke();
    const hy = handleY();
    g.fillStyle = '#475569'; g.fillRect(686, hy, 8, PUMP.y0 - hy + 30 + R.handle * 60);
    g.fillStyle = '#334155'; g.fillRect(PUMP.x0 + 6, PUMP.y0 + 30 + R.handle * 110, PUMP.x1 - PUMP.x0 - 12, 10);
    g.fillStyle = '#1e293b'; roundRect(g, 640, hy - 12, 100, 22, 11); g.fill();
    if (R.hDrag) { g.strokeStyle = '#f59e0b'; g.lineWidth = 3; roundRect(g, 637, hy - 15, 106, 28, 13); g.stroke(); }
    if (!ctx.locked() && !S.pumped) { arrow(g, 760, hy - 12, 760, hy + 26, '#7c3aed', 3); arrow(g, 760, hy + 26, 760, hy - 12, '#7c3aed', 3); }
    tag(g, 690, 556, '진공 펌프', { fs: 14, bg: 'rgba(255,255,255,.92)', border: '#94a3b8' });
    // 풍선 — 마디를 매끄럽게 잇는 고무막
    const K = B.K, P0 = [];
    for (let i = 0; i < K; i++) P0.push(B.pt(i));
    const br = B.meanR();
    if (!low) {
      const grd = g.createRadialGradient(BC.x - br * 0.35, BC.y - br * 0.4, 5, BC.x, BC.y, br);
      grd.addColorStop(0, 'rgba(255,236,214,.95)'); grd.addColorStop(1, 'rgba(252,186,120,.72)');
      g.fillStyle = grd;
    } else g.fillStyle = 'rgba(253,210,160,.8)';
    membranePath(g, P0); g.fill();
    for (const p of B.inb) drawP(g, p, ra, dpr, low);
    g.strokeStyle = '#c2410c'; g.lineWidth = 3.2; g.lineJoin = 'round'; membranePath(g, P0); g.stroke();
    // 매듭·실
    const kb = P0[Math.round(K / 4) % K], ky = kb.y;
    g.fillStyle = '#c2410c'; g.beginPath(); g.moveTo(kb.x - 7, ky + 10); g.lineTo(kb.x + 7, ky + 10); g.lineTo(kb.x, ky - 1); g.closePath(); g.fill();
    g.strokeStyle = '#78350f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(kb.x, ky + 10);
    g.quadraticCurveTo(kb.x + 12, (ky + 528) / 2, BC.x, 528); g.stroke();
    // 처음 크기(1 기압) 점선
    g.setLineDash([5, 5]); g.strokeStyle = 'rgba(194,65,12,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(BC.x, BC.y, R.ref, 0, 6.283); g.stroke(); g.setLineDash([]);
    if (br > R.ref + 12) tag(g, BC.x, BC.y - R.ref + 14, '처음 크기', { fs: 11, bg: 'rgba(255,255,255,.75)', ink: '#9a3412' });
    // 고무가 줄어들려는 힘(탄성) 화살표
    for (const a of [-2.3, -0.84]) {
      const i = Math.round(((a + 6.283) % 6.283) / 6.283 * K) % K, q = P0[i], ux = Math.cos(a), uy = Math.sin(a);
      arrow(g, q.x + ux * 3, q.y + uy * 3, q.x - ux * 20, q.y - uy * 20, COL.rubber, 3);
    }
    // 유리 종 속 공기
    for (const p of R.jar) drawP(g, p, ra, dpr, low);
    // 센서
    g.save(); g.translate(SENS.x, SENS.y); g.rotate(R.sensAng);
    g.fillStyle = '#334155'; roundRect(g, -SENS.h, -SENS.h, SENS.h * 2, SENS.h * 2, 6); g.fill();
    g.fillStyle = '#f59e0b'; g.fillRect(-SENS.h, -SENS.h, SENS.h * 2, 8);
    g.restore();
    g.fillStyle = '#fff'; g.font = `800 12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('센서', SENS.x - Math.sin(R.sensAng) * 4, SENS.y + Math.cos(R.sensAng) * 4);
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
    // 압력계(유리 종 위) · 센서 표시기(왼쪽) — 바늘은 충돌로 잰 값(센서 바늘은 감지면 충돌 때 살짝 흔들림)
    g.fillStyle = '#6b7280'; g.fillRect(345, 96, 10, 18);
    gauge(g, 350, 58, 36, R.pm, 2, `유리 종 ${fmtAtm(P())}`, { low, fs: 14, ring: '#1d4ed8' });
    gauge(g, 78, 196, 36, R.pm + R.jitterSens, 2, `센서 ${fmtAtm(P())}`, { low, fs: 13, ring: '#d97706', needle: '#b45309' });
    tag(g, 78, 266, `감지면: ${DIR_KO[S.sensorDir]}`, { fs: 13, bg: '#fff7ed', border: '#f59e0b', ink: '#92400e' });
    tag(g, 350, 556, '유리 종 · 풍선', { fs: 14, bg: 'rgba(255,255,255,.92)', border: '#94a3b8' });
    if (R.refill) tag(g, 470, 470, '쉬익— 공기가 들어와요', { fs: 13, bg: '#ecfdf5', border: '#16a34a', ink: '#166534' });
    drawBalance(g);
  }
  /** 풍선 막을 미는 힘 비교(왼쪽 아래) — 숫자 없이 막대로. 안쪽 = 바깥 공기 + 고무 탄성이면 평형 */
  function drawBalance(g) {
    const x = 6, y = 292, w = 154, h = 232;
    g.save();
    g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 1.2; roundRect(g, x, y, w, h, 10); g.fill(); g.stroke();
    const bx = x + 9, bw = w - 18, bh = 16;
    g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillStyle = '#0f172a'; g.font = `800 13.5px ${FONT}`; g.fillText('풍선 막을 미는 힘', bx, y + 9);
    g.fillStyle = '#64748b'; g.font = `600 11px ${FONT}`; g.fillText('입자 충돌로 잰 값(2초 평균)', bx, y + 28);
    const e = B.ema, mx = 1.55 * B.P0, L = v => Math.max(0, Math.min(1, v / mx)) * bw;
    const b1 = y + 66, b2 = y + 112;
    g.fillStyle = '#334155'; g.font = `700 12px ${FONT}`; g.textBaseline = 'bottom';
    g.fillText('안에서 밖으로 ↗', bx, b1 - 3);
    g.fillText('밖에서 안으로 ↙', bx, b2 - 3);
    g.fillStyle = '#eef2f7'; g.fillRect(bx, b1, bw, bh); g.fillRect(bx, b2, bw, bh);
    g.fillStyle = COL.in; g.fillRect(bx, b1, L(e.pin), bh);
    const lo = L(e.pout), le = L(e.pout + e.el) - lo;
    g.fillStyle = COL.air; g.fillRect(bx, b2, lo, bh);
    g.fillStyle = COL.rubber; g.fillRect(bx + lo, b2, le, bh);
    g.font = `600 11px ${FONT}`; g.textBaseline = 'middle';
    const leg = [[COL.in, '풍선 속 입자 충돌'], [COL.air, '유리 종 속 공기 입자 충돌'], [COL.rubber, '고무가 줄어들려는 힘']];
    leg.forEach(([c, t], i) => { const ly = b2 + bh + 16 + i * 17; g.fillStyle = c; g.fillRect(bx, ly - 5, 10, 10); g.fillStyle = '#334155'; g.fillText(t, bx + 15, ly); });
    const st = Math.abs(R.dRdt) < 2.5 ? ['⚖ 평형 — 크기 그대로', '#166534', '#dcfce7'] : R.dRdt > 0 ? ['↗ 안이 더 세서 커지는 중', '#9a3412', '#ffedd5'] : ['↙ 밖이 더 세서 작아지는 중', '#1e40af', '#dbeafe'];
    g.fillStyle = st[2]; roundRect(g, bx, y + h - 34, bw, 26, 7); g.fill();
    g.fillStyle = st[1]; g.font = `800 11.5px ${FONT}`; g.textAlign = 'center'; g.fillText(st[0], bx + bw / 2, y + h - 21);
    g.restore();
  }

  /* ───── 패널 ───── */
  function renderPanel() {
    $('#jP').textContent = fmtAtm(P());
    $('#jN').textContent = `${live()}개`;
    $('#jDir').textContent = DIR_KO[S.sensorDir];
    $('#jSens').textContent = fmtAtm(P());
    $('#jRec').innerHTML = DIRS.map(d => `<div class="rcell${S.records[d] != null ? ' on' : ''}${S.sensorDir === d ? ' cur' : ''}"><span>${DIR_KO[d]}</span><b>${S.records[d] != null ? '약 ' + S.records[d].toFixed(1) + ' 기압' : '—'}</b></div>`).join('');
    $('#jPump').disabled = S.lv >= LV_MAX || !!R.refill;
    $('#jValve').disabled = S.lv === 0 || !!R.refill;
    $('#jValve').classList.toggle('primary', S.pumped && !S.refilled && S.lv > 0);
    showResult(S.resultShown);
    $('#jBar').style.width = `${Math.max(0, Math.min(1, P())) * 100}%`;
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
  const scale = () => Math.round(B.effR() / R.ref * 100) / 100;  // 풍선 크기(처음 반지름 = 1)
  function bridge() {
    return { sensorRecords: { ...S.records }, sensorDir: S.sensorDir, jarPressure: P(), jarAirCount: live(), minJarPressure: atm(S.minP), balloonScale: scale() };
  }
  const snapshot = () => JSON.parse(JSON.stringify(S));
  function restore(d) {
    if (!d) return;
    const { air, ...rest } = d;
    Object.assign(S, rest);
    // 예전 저장(version 1: 공기 입자 40개에서 펌프 한 번에 4개씩) → 펌프 횟수
    const lv = d.lv != null ? d.lv : air != null ? Math.round((40 - (+air || 40)) / 4) : 0;
    S.lv = Math.max(0, Math.min(LV_MAX, lv | 0));
    S.minP = Math.max(0.1, Math.min(1, +d.minP || 1));
    if (!DIRS.includes(S.sensorDir)) S.sensorDir = 'up';
    if (!S.records || typeof S.records !== 'object') S.records = { up: null, right: null, down: null, left: null };
  }
  function reset() {
    Object.assign(S, { lv: 0, minP: 1, sensorDir: 'up', records: { up: null, right: null, down: null, left: null }, pumped: false, refilled: false, resultShown: false });
    R.fx.clear(); R.handle = 0; R.hDrag = null; R.refill = 0;
    init();
  }
  const pts = { handle: () => ({ x: 690, y: handleY() }), sensor: () => ({ x: SENS.x, y: SENS.y }), balloon: () => ({ x: BC.x, y: BC.y }) };
  return { S, R, B, init, wire, step, draw, pointer, cursorAt, renderPanel, onKey, bridge, snapshot, restore, reset, pts,
    pressure: P, nominal, scale, onLock() { R.hDrag = null; } };
}
