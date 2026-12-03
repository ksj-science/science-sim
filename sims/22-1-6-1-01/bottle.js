// ① 페트병 속 기체 압력 — 탄산수 페트병 두 개(병 가: 닫아 둠, 병 나: 열었다 닫기)
import { W, rand, makeP, airKind, move, keepIn, keepOutRound, keepOutRect, keepInWorld, FX, drawP, spawnWhere,
  gauge, roundRect, tag, atm, fmtAtm, arrow } from './engine.js';

const FLOOR = 580;
const START = 45;            // 처음 병 속 기체 입자 수
const AIR_EQ = 15;           // 바깥 공기와 같은 밀도가 되는 입자 수(= 1.0 기압)
const CX = { A: 250, B: 620 };
const NAME = { A: '병 가', B: '병 나' };
const LIQ = 330;             // 탄산수 표면 높이
const MAXDENT = 34;

export function createBottle(ctx) {
  const { sfx, $ } = ctx;
  const S = {
    countB: START, capOpen: false, capOpened: false,
    runs: [], pressedA: false, pressedB: false,
    compare: { count: '', pressure: '' }, compareTries: 0, compareOk: false,
  };
  const R = {                // 실행 중 상태(저장 안 함)
    gas: { A: [], B: [] }, air: [], esc: [], bubbles: { A: [], B: [] }, fx: new FX(),
    dent: { A: 0, B: 0 }, pressing: null, pressT: { A: 0, B: 0 }, jitter: { A: 0, B: 0 },
    counting: null, jetT: 0, capDrag: null, capAnim: 0, lastTick: 0, msg: null,
  };
  const gasBox = (k) => {
    const cx = CX[k], d = R.dent[k];
    return { x0: cx - 94 + d, x1: cx + 94 - d, y0: 156, y1: LIQ, rt: 64 };
  };
  const bodyOut = (k) => ({ x0: CX[k] - 100, x1: CX[k] + 100, y0: 150, y1: FLOOR, rt: 70 });
  const neckOut = (k) => ({ x0: CX[k] - 30, x1: CX[k] + 30, y0: 96, y1: 152 });
  const capOut = (k) => ({ x0: CX[k] - 33, x1: CX[k] + 33, y0: 74, y1: 100 });
  const inside = k => R.gas[k].filter(p => !p.out).length;
  const count = k => (k === 'A' ? inside('A') : inside('B'));
  const pressure = k => count(k) / AIR_EQ;
  // 병 나 속 입자가 바깥 공기와 같아졌는지(입구로 빠져나가는 중인 입자도 없음)
  const settled = () => inside('B') <= AIR_EQ && !R.gas.B.some(p => p.jet || p.out);
  const pressRatio = k => Math.min(1, 1 / (1 + 2 * Math.max(0, pressure(k) - 1)));

  function inBottleArea(x, y) {
    for (const k of ['A', 'B']) {
      const b = bodyOut(k);
      if (x > b.x0 - 8 && x < b.x1 + 8 && y > 66 && y < FLOOR + 6) return true;
    }
    return false;
  }
  function fillGas(k, n) {
    R.gas[k] = [];
    const b = gasBox(k);
    for (let i = 0; i < n; i++) {
      const pt = spawnWhere((x, y) => {
        if (y < b.y0 + 64) { const cx = x < CX[k] ? b.x0 + 64 : b.x1 - 64; if (Math.abs(x - CX[k]) > 30 && Math.hypot(x - cx, y - (b.y0 + 64)) > 56) return false; }
        return true;
      }, b.x0 + 8, b.y0 + 8, b.x1 - 8, b.y1 - 8);
      R.gas[k].push(makeP(pt.x, pt.y, 'gas'));
    }
  }
  function fillAir() {
    R.air = [];
    for (let i = 0; i < 161; i++) {
      const pt = spawnWhere((x, y) => !inBottleArea(x, y), 8, 8, W - 8, FLOOR - 8);
      R.air.push(makeP(pt.x, pt.y, airKind()));
    }
  }
  function init() {
    fillGas('A', START); fillGas('B', S.countB); fillAir();
    for (const k of ['A', 'B']) R.bubbles[k] = Array.from({ length: 9 }, () => newBubble(k, true));
    renderPanel();
  }
  function newBubble(k, any) {
    return { x: CX[k] + rand(-84, 84), y: any ? rand(LIQ + 10, FLOOR - 10) : FLOOR - 8, r: rand(1.5, 3.6), v: rand(18, 40) };
  }

  /* ───── 시뮬레이션 ───── */
  function step(dt) {
    const r = ctx.radius(), arrows = ctx.arrowsOn();
    // 눌림(같은 힘)
    for (const k of ['A', 'B']) {
      const target = R.pressing === k ? MAXDENT * pressRatio(k) : 0;
      R.dent[k] += (target - R.dent[k]) * (1 - Math.exp(-8 * dt));
      R.jitter[k] *= Math.exp(-6 * dt);
      if (R.pressing === k) {
        R.pressT[k] += dt;
        if (R.pressT[k] >= 1 && !S['pressed' + k]) { S['pressed' + k] = true; ctx.mark(); renderPanel(); }
      }
    }
    // 병 나: 뚜껑이 열려 있고 바깥보다 입자가 많으면 입구 쪽으로 빠져나감(약 1.5초)
    if (S.capOpen) {
      R.jetT += dt;
      const jetting = R.gas.B.filter(p => p.jet && !p.out).length;
      while (R.jetT > 1 / 22 && inside('B') - jetting > AIR_EQ) {
        R.jetT -= 1 / 22;
        const c = R.gas.B.filter(p => !p.jet);
        if (!c.length) break;
        const p = c[(Math.random() * c.length) | 0];
        p.jet = true;
        const tx = CX.B + rand(-12, 12), ty = 120, d = Math.hypot(tx - p.x, ty - p.y) || 1;
        p.vx = (tx - p.x) / d * 300; p.vy = (ty - p.y) / d * 300;
        break;
      }
      if (R.jetT > 0.2) R.jetT = 0.2;
    }
    for (const k of ['A', 'B']) {
      const b = gasBox(k), list = R.gas[k];
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        move(p, dt);
        if (p.out) {                       // 병 입구(목) 안
          p.x = Math.max(CX[k] - 24 + r, Math.min(CX[k] + 24 - r, p.x));
          if (p.vy > -60) p.vy = -160;
          if (p.y < 92) {                  // 병 밖으로
            list.splice(i, 1);
            const v = { vx: rand(-90, 90), vy: rand(-150, -60) };
            R.esc.push({ ...p, kind: 'esc', vx: v.vx, vy: v.vy, life: 0, out: false, jet: false });
          }
          continue;
        }
        if (p.jet) {                       // 입구 쪽으로 계속 몰려 나감
          const tx = CX.B + Math.max(-12, Math.min(12, p.x - CX.B)), ty = 120, dd = Math.hypot(tx - p.x, ty - p.y) || 1;
          p.vx = (tx - p.x) / dd * 300; p.vy = (ty - p.y) / dd * 300;
        }
        const hits = [];
        const open = k === 'B' && S.capOpen && p.jet ? (x => Math.abs(x - CX[k]) < 26) : null;
        keepIn(p, b, r, hits, open);
        if (p.y < b.y0 - 1) { p.out = true; continue; }
        for (const h of hits) {
          R.fx.add(h, '#1d6fd1', arrows, 1);
          R.jitter[k] = rand(-0.03, 0.03);
          if (R.counting) { R.counting[k === 'A' ? 'a' : 'b']++; tickSound(); }
        }
      }
    }
    // 바깥 공기
    const all = R.air.concat(R.esc);
    for (const p of all) {
      move(p, dt);
      keepInWorld(p, r, FLOOR);
      const hits = [];
      for (const k of ['A', 'B']) {
        keepOutRound(p, bodyOut(k), r, hits);
        keepOutRect(p, neckOut(k), r, hits);
        if (k === 'A' || !S.capOpen) keepOutRect(p, capOut(k), r, hits);
      }
      for (const h of hits) R.fx.add(h, '#64748b', arrows, 0.75);
    }
    R.esc = R.esc.filter(p => p.life < 3.2);
    // 기포(장식)
    for (const k of ['A', 'B']) for (const bb of R.bubbles[k]) {
      bb.y -= bb.v * dt; bb.x += Math.sin(bb.y * 0.08) * 0.2;
      if (bb.y < LIQ + 4) Object.assign(bb, newBubble(k, false));
    }
    // 충돌 세기
    if (R.counting) {
      R.counting.t += dt;
      if (R.counting.t >= 5) finishCount();
    }
    R.fx.step(dt);
    if (R.capAnim !== (S.capOpen ? 1 : 0)) R.capAnim += ((S.capOpen ? 1 : 0) - R.capAnim) * (1 - Math.exp(-10 * dt));
    if (Math.abs(R.capAnim - (S.capOpen ? 1 : 0)) < 0.002) R.capAnim = S.capOpen ? 1 : 0;
    // 병 나 입자 수 바뀌면 표시 갱신
    const nb = inside('B');
    if (nb !== S.countB) { S.countB = nb; ctx.mark(); }
    const st = settled();
    if (st !== R.settled) {
      R.settled = st;
      if (st && S.capOpen && R.settledOnce !== true) { R.settledOnce = true; ctx.bubble('병 나 속 입자 수가 바깥 공기와 같아졌어요. 이제 뚜껑을 닫아요', 'ok'); }
      renderPanel(); ctx.mark();
    }
  }
  function tickSound() {
    const now = performance.now();
    if (now - R.lastTick < 125) return;      // 초당 최대 8번
    R.lastTick = now; sfx.tick();
  }

  /* ───── 조작 ───── */
  function setCap(open, quiet = false) {
    if (ctx.locked() || open === S.capOpen) return;
    if (R.counting) { ctx.bubble('충돌을 세는 동안에는 뚜껑을 그대로 둬요', 'warn'); return; }
    if (!open && !settled()) {
      if (!quiet) { sfx.tok(); ctx.bubble('입자가 다 빠져나갈 때까지 잠깐 기다려요', 'warn'); }
      return;
    }
    S.capOpen = open;
    if (open) { S.capOpened = true; R.jetT = 0; R.settledOnce = false; if (!quiet) { sfx.fizz(); ctx.bubble('치익— 병 나 속 기체 입자가 입구로 빠져나가요. 다 빠져나갈 때까지 잠깐 기다려요', 'info'); } }
    else R.gas.B.forEach(p => { if (!p.out) p.jet = false; });
    if (!open && !quiet) { sfx.capClose(); ctx.bubble(`딸깍! 병 나 속에 기체 입자 ${inside('B')}개가 남았어요`, 'ok'); }
    ctx.mark(); renderPanel();
  }
  function startCount() {
    if (ctx.locked() || R.counting) return;
    R.counting = { t: 0, a: 0, b: 0, after: S.capOpened && !S.capOpen };
    sfx.beep2();
    renderPanel(); ctx.mark();
  }
  function finishCount() {
    const c = R.counting; R.counting = null;
    S.runs.push({ a: c.a, b: c.b, afterOpen: c.after });
    while (S.runs.length > 3) S.runs.shift();
    sfx.beep2(); setTimeout(() => sfx.record(), 260);
    ctx.bubble(`5초 동안 충돌 — 병 가 ${c.a}회, 병 나 ${c.b}회`, 'ok');
    renderPanel(); ctx.mark();
  }
  function pressStart(k) {
    if (ctx.locked()) return;
    if (R.pressing && R.pressing !== k) pressEnd();
    if (R.pressing === k) return;
    R.pressing = k; R.pressT[k] = 0;
    sfx.squeeze(pressRatio(k));
    $(`#bPress${k}`).classList.add('holding');
  }
  function pressEnd() {
    if (!R.pressing) return;
    const k = R.pressing;
    $(`#bPress${k}`).classList.remove('holding');
    if (R.pressT[k] < 1 && !S['pressed' + k]) ctx.bubble('조금 더 길게(1초 넘게) 눌러 보세요', 'warn');
    R.pressing = null;
    renderPanel();
  }
  function checkCompare() {
    if (ctx.locked()) return;
    const sign = (a, b) => (a > b ? '>' : a < b ? '<' : '=');
    const want = { count: sign(count('A'), count('B')), pressure: sign(atm(pressure('A')), atm(pressure('B'))) };
    S.compareTries++;
    const ok = S.compare.count === want.count && S.compare.pressure === want.pressure;
    S.compareOk = S.compareOk || ok;
    const fb = $('#bCmpFb');
    if (ok) { fb.textContent = '✓ 맞아요! 기록과 압력계가 보여 주는 대로예요.'; fb.className = 'fb good'; sfx.ding(); }
    else {
      fb.textContent = '입자 수와 압력계를 다시 보세요.'; fb.className = 'fb warn'; sfx.wrong();
      document.querySelectorAll('#bCmp .row3').forEach(rw => {
        const key = rw.dataset.k; if (S.compare[key] !== want[key]) ctx.shake(rw);
      });
    }
    ctx.mark(); renderPanel();
  }

  /* 캔버스 누르기·끌기 */
  function hitBottleGas(x, y) {
    for (const k of ['A', 'B']) if (Math.abs(x - CX[k]) < 104 && y > 150 && y < LIQ + 30) return k;
    return null;
  }
  function hitCap(x, y) {
    for (const k of ['A', 'B']) {
      const c = capPos(k);
      if (Math.abs(x - c.x) < 44 && Math.abs(y - c.y) < 26) return k;
    }
    return null;
  }
  function capPos(k) {
    const a = k === 'B' ? R.capAnim : 0;
    return { x: CX[k] - 78 * a, y: 87 - 22 * Math.sin(a * Math.PI) + 4 * a, rot: -1.2 * a };
  }
  function pointer(type, x, y) {
    if (type === 'down') {
      const c = hitCap(x, y);
      if (c === 'A') { ctx.bubble('병 가는 비교용으로 닫아 둬요', 'warn'); sfx.wrong(); return 'none'; }
      if (c === 'B') { R.capDrag = { x0: x, moved: 0 }; sfx.tok(); return 'grab'; }
      const k = hitBottleGas(x, y);
      if (k) { pressStart(k); return 'press'; }
      return null;
    }
    if (type === 'move') {
      if (R.capDrag) {
        const dx = x - R.capDrag.x0; R.capDrag.moved = dx;
        if (!S.capOpen && dx < -26) { setCap(true); R.capDrag.x0 = x; }
        else if (S.capOpen && dx > 26) { setCap(false); R.capDrag.x0 = x; }
      }
      return;
    }
    if (type === 'up') {
      if (R.capDrag) { if (Math.abs(R.capDrag.moved) < 6) setCap(!S.capOpen); R.capDrag = null; }
      pressEnd();
    }
  }
  function cursorAt(x, y) {
    if (hitCap(x, y) === 'B') return 'grab';
    if (hitBottleGas(x, y)) return 'pointer';
    return '';
  }

  /* ───── 그리기 ───── */
  function drawBottle(g, k, low) {
    const cx = CX[k], d = R.dent[k];
    // 병 몸통 경로(눌린 곳은 안으로 휨)
    const path = (inset) => {
      const x0 = cx - 100 + inset, x1 = cx + 100 - inset, rt = 70 - inset;
      const yT = 150 + inset, yB = FLOOR - inset * 0.3;
      g.beginPath();
      g.moveTo(cx - 30 + inset, 96);
      g.lineTo(cx - 30 + inset, yT);
      g.quadraticCurveTo(x0, yT, x0, yT + rt);
      g.quadraticCurveTo(x0 + d * 2.1, 245, x0, LIQ + 10);
      g.lineTo(x0, yB - 16); g.quadraticCurveTo(x0, yB, x0 + 16, yB);
      g.lineTo(x1 - 16, yB); g.quadraticCurveTo(x1, yB, x1, yB - 16);
      g.lineTo(x1, LIQ + 10);
      g.quadraticCurveTo(x1 - d * 2.1, 245, x1, yT + rt);
      g.quadraticCurveTo(x1, yT, cx + 30 - inset, yT);
      g.lineTo(cx + 30 - inset, 96);
    };
    // 그림자
    if (!low) { g.fillStyle = 'rgba(30,60,90,.12)'; g.beginPath(); g.ellipse(cx, FLOOR + 4, 112, 9, 0, 0, 6.283); g.fill(); }
    // 기체 공간 배경
    path(0); g.closePath();
    g.fillStyle = k === 'A' ? 'rgba(225,240,255,.85)' : 'rgba(232,244,255,.85)'; g.fill();
    // 탄산수
    g.save(); path(5); g.closePath(); g.clip();
    const lg = g.createLinearGradient(0, LIQ, 0, FLOOR);
    lg.addColorStop(0, 'rgba(120,200,235,.75)'); lg.addColorStop(1, 'rgba(70,160,210,.85)');
    g.fillStyle = lg; g.fillRect(cx - 110, LIQ, 220, FLOOR - LIQ + 4);
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 100, LIQ); g.lineTo(cx + 100, LIQ); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.7)';
    for (const bb of R.bubbles[k]) { g.beginPath(); g.arc(bb.x, bb.y, bb.r, 0, 6.283); g.fill(); }
    g.restore();
    // 병 벽
    path(0);
    g.strokeStyle = k === 'A' ? '#3b6ea8' : '#3b6ea8'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke();
    if (!low) {
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx - 84, 230); g.lineTo(cx - 84, 300); g.stroke();
    }
    // 병 입구 테두리(나사선)
    g.strokeStyle = '#3b6ea8'; g.lineWidth = 2;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(cx - 30, 104 + i * 8); g.lineTo(cx + 30, 106 + i * 8); g.stroke(); }
  }
  function drawCap(g, k, low) {
    const c = capPos(k);
    g.save(); g.translate(c.x, c.y); g.rotate(c.rot);
    const gr = g.createLinearGradient(-33, 0, 33, 0);
    const col = k === 'A' ? ['#c2410c', '#fb923c'] : ['#1d4ed8', '#60a5fa'];
    gr.addColorStop(0, col[0]); gr.addColorStop(0.5, col[1]); gr.addColorStop(1, col[0]);
    g.fillStyle = low ? col[0] : gr; roundRect(g, -33, -13, 66, 26, 5); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1;
    for (let i = -27; i <= 27; i += 6) { g.beginPath(); g.moveTo(i, -11); g.lineTo(i, 11); g.stroke(); }
    if (k === 'A') { g.font = '15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🔒', 0, 0); }
    g.restore();
    if (k === 'B' && !S.capOpen && !S.capOpened && !ctx.locked()) {
      // 돌리는 방향 표시
      g.save(); g.strokeStyle = '#1d4ed8'; g.lineWidth = 2.5; g.setLineDash([4, 4]);
      g.beginPath(); g.arc(CX.B, 87, 44, Math.PI * 1.15, Math.PI * 1.55); g.stroke(); g.setLineDash([]);
      arrow(g, CX.B - 37, 62, CX.B - 44, 75, '#1d4ed8', 2.5);
      g.restore();
    }
  }
  function drawLabel(g, k) {
    const cx = CX[k], y0 = 392;
    g.save();
    g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = k === 'A' ? '#ea580c' : '#2563eb'; g.lineWidth = 2;
    roundRect(g, cx - 86, y0, 172, 150, 12); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = k === 'A' ? '#c2410c' : '#1d4ed8';
    g.font = "800 20px Pretendard, 'Noto Sans KR', sans-serif"; g.fillText(NAME[k], cx, y0 + 19);
    g.fillStyle = '#4b5563'; g.font = "600 13px Pretendard, 'Noto Sans KR', sans-serif";
    g.fillText(k === 'A' ? '뚜껑을 열지 않은 병' : (S.capOpened ? (S.capOpen ? '뚜껑이 열려 있어요' : '뚜껑을 열었다 닫은 병') : '아직 열지 않음'), cx, y0 + 40);
    g.fillStyle = '#111827'; g.font = "800 16px Pretendard, 'Noto Sans KR', sans-serif";
    g.fillText(`기체 입자 ${count(k)}개`, cx, y0 + 64);
    const cnt = R.counting ? R.counting[k === 'A' ? 'a' : 'b'] : (S.runs.length ? S.runs[S.runs.length - 1][k === 'A' ? 'a' : 'b'] : null);
    g.fillStyle = R.counting ? '#b45309' : '#374151';
    g.fillText(cnt == null ? '충돌(5초) —' : `충돌(5초) ${cnt}회`, cx, y0 + 88);
    // 눌린 정도 막대
    g.font = "600 13px Pretendard, 'Noto Sans KR', sans-serif"; g.fillStyle = '#4b5563';
    g.fillText('눌린 정도', cx, y0 + 111);
    g.fillStyle = '#e5e7eb'; roundRect(g, cx - 70, y0 + 122, 140, 12, 6); g.fill();
    const f = R.dent[k] / MAXDENT;
    g.fillStyle = '#f59e0b'; if (f > 0.01) { roundRect(g, cx - 70, y0 + 122, 140 * f, 12, 6); g.fill(); }
    g.font = "600 12px Pretendard, 'Noto Sans KR', sans-serif"; g.fillStyle = '#6b7280';
    g.textAlign = 'left'; g.fillText('조금', cx - 70, y0 + 143); g.textAlign = 'right'; g.fillText('많이', cx + 70, y0 + 143);
    g.restore();
  }
  function drawHands(g, k) {
    if (R.dent[k] < 0.5 && R.pressing !== k) return;
    const cx = CX[k], d = R.dent[k], y = 245;
    for (const s of [-1, 1]) {
      const x = cx + s * (100 - d * 0.9 + 8);
      g.save(); g.translate(x, y); g.scale(s, 1);
      g.fillStyle = '#f6c9a8'; g.strokeStyle = '#b97a56'; g.lineWidth = 2;
      for (let i = 0; i < 4; i++) { roundRect(g, 0, -40 + i * 21, 46, 18, 9); g.fill(); g.stroke(); }
      roundRect(g, 30, -44, 40, 92, 14); g.fill(); g.stroke();
      g.restore();
      arrow(g, cx + s * 182, y, cx + s * 150, y, '#b45309', 3);
    }
  }
  function draw(g, low) {
    // 배경
    const bg = g.createLinearGradient(0, 0, 0, FLOOR);
    bg.addColorStop(0, '#f7fbff'); bg.addColorStop(1, '#eef4fa');
    g.fillStyle = bg; g.fillRect(-600, -600, W + 1200, FLOOR + 600);
    g.fillStyle = '#d9c7a7'; g.fillRect(-600, FLOOR, W + 1200, 700);
    g.fillStyle = '#c7b08a'; g.fillRect(-600, FLOOR, W + 1200, 4);
    const r = ctx.radius(), dpr = ctx.dpr();
    for (const p of R.air) drawP(g, p, r * 0.92, dpr, low, 0.5);   // 바깥 공기는 흐리게 → 병 속 입자가 주인공
    for (const p of R.esc) drawP(g, p, r, dpr, low, Math.max(0, 1 - p.life / 3.2));
    for (const k of ['A', 'B']) {
      drawBottle(g, k, low);
      for (const p of R.gas[k]) drawP(g, p, r, dpr, low);
    }
    R.fx.draw(g, low);
    for (const k of ['A', 'B']) {
      drawCap(g, k, low);
      drawLabel(g, k);
      // 압력계(병 어깨에 연결)
      const gx = CX[k] - 118, gy = 82;
      g.strokeStyle = '#6b7280'; g.lineWidth = 4; g.beginPath(); g.moveTo(gx + 20, gy + 30); g.quadraticCurveTo(CX[k] - 70, 170, CX[k] - 62, 172); g.stroke();
      gauge(g, gx, gy, 36, pressure(k) + R.jitter[k], 4, fmtAtm(pressure(k)), { low, fs: 14, ring: k === 'A' ? '#c2410c' : '#1d4ed8' });
      drawHands(g, k);
    }
    // 충돌 세기 진행
    if (R.counting) {
      const left = Math.max(0, 5 - R.counting.t);
      tag(g, W / 2 - 15, 40, `⏱ 충돌 세는 중… ${left.toFixed(1)}초`, { fs: 16, bg: '#fff7ed', border: '#f59e0b', ink: '#9a3412', w: 800 });
    }
  }

  /* ───── 패널 ───── */
  function renderPanel() {
    const nA = count('A'), nB = count('B');
    $('#bNA').textContent = `${nA}개`; $('#bNB').textContent = `${nB}개`;
    $('#bPA').textContent = fmtAtm(pressure('A')); $('#bPB').textContent = fmtAtm(pressure('B'));
    const cap = $('#bCap');
    cap.textContent = S.capOpen ? '🔒 병 나 뚜껑 닫기' : '🔓 병 나 뚜껑 열기';
    cap.classList.toggle('primary', !S.capOpened || S.capOpen);
    const waiting = S.capOpen && !settled();
    cap.disabled = !!R.counting || waiting;
    if (waiting) cap.textContent = '⏳ 입자가 빠져나가는 중…';
    cap.title = waiting ? '입자가 다 빠져나갈 때까지 잠깐 기다려요' : '';
    const cb = $('#bCount');
    cb.disabled = !!R.counting;
    cb.innerHTML = R.counting ? `⏱ 세는 중… ${Math.max(0, 5 - R.counting.t).toFixed(1)}초` : '▶ 충돌 세기(5초)';
    const rows = S.runs.map((x, i) => `<tr><td>${i + 1}</td><td>${x.a}회</td><td>${x.b}회</td><td class="note">${x.afterOpen ? '뚜껑 열었다 닫은 뒤' : '뚜껑 열기 전'}</td></tr>`);
    while (rows.length < 3) rows.push(`<tr class="empty"><td>${rows.length + 1}</td><td>—</td><td>—</td><td></td></tr>`);
    $('#bRuns tbody').innerHTML = rows.join('');
    for (const k of ['A', 'B']) $(`#bPress${k}`).classList.toggle('done', S['pressed' + k]);
    // 비교표
    const ready = S.capOpened && !S.capOpen;
    document.querySelectorAll('#bCmp .row3').forEach(rw => {
      rw.querySelectorAll('button').forEach(b => {
        b.setAttribute('aria-pressed', S.compare[rw.dataset.k] === b.dataset.v);
        b.disabled = !ready;
      });
    });
    $('#bCmpCheck').disabled = !ready || !S.compare.count || !S.compare.pressure;
    $('#bCmpNote').hidden = ready;
    if (S.compareOk && !$('#bCmpFb').textContent) { $('#bCmpFb').textContent = '✓ 확인했어요.'; $('#bCmpFb').className = 'fb good'; }
  }
  function wire() {
    $('#bCap').addEventListener('click', ctx.guard(() => setCap(!S.capOpen)));
    $('#bCount').addEventListener('click', ctx.guard(startCount));
    for (const k of ['A', 'B']) {
      const b = $(`#bPress${k}`);
      b.addEventListener('pointerdown', ctx.guard(e => { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); pressStart(k); }));
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { if (R.pressing === k) pressEnd(); }));
      b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); ctx.guard(() => pressStart(k))(); } });
      b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') pressEnd(); });
      b.addEventListener('click', e => e.preventDefault());
    }
    document.querySelectorAll('#bCmp .row3 button').forEach(b => b.addEventListener('click', ctx.guard(() => {
      const k = b.closest('.row3').dataset.k;
      S.compare[k] = b.dataset.v; sfx.tok();
      $('#bCmpFb').textContent = ''; ctx.mark(); renderPanel();
    })));
    $('#bCmpCheck').addEventListener('click', ctx.guard(checkCompare));
  }

  function bridge() {
    return {
      bottleACount: count('A'), bottleBCount: count('B'),
      bottleAPressure: atm(pressure('A')), bottleBPressure: atm(pressure('B')),
      capBOpen: S.capOpen, capBOpened: S.capOpened,
      countRuns: S.runs.map(x => ({ ...x })),
      pressedA: S.pressedA, pressedB: S.pressedB,
      compareAnswer: { ...S.compare }, compareTries: S.compareTries,
    };
  }
  const snapshot = () => JSON.parse(JSON.stringify(S));
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    S.countB = Math.max(AIR_EQ, Math.min(START, d.countB | 0 || START));
    // 뚜껑을 연 적이 있으면 입자는 바깥과 같아질 때까지 빠져나감 → 닫힌 상태면 늘 15개
    if (S.capOpened && !S.capOpen) S.countB = AIR_EQ;
    if (!S.capOpened) { S.capOpen = false; S.countB = START; }
  }
  function reset() {
    Object.assign(S, { countB: START, capOpen: false, capOpened: false, runs: [], pressedA: false, pressedB: false,
      compare: { count: '', pressure: '' }, compareTries: 0, compareOk: false });
    R.counting = null; R.pressing = null; R.dent = { A: 0, B: 0 }; R.esc = []; R.capAnim = 0; R.fx.clear();
    $('#bCmpFb').textContent = '';
    init();
  }
  function onLock() { pressEnd(); R.capDrag = null; }
  const pts = {
    capB: () => ({ x: capPos('B').x, y: capPos('B').y }),
    gas: k => ({ x: CX[k], y: 240 }),
  };
  return { S, R, init, wire, step, draw, pointer, cursorAt, renderPanel, bridge, snapshot, restore, reset, onLock, pts,
    count, pressure, isCounting: () => !!R.counting, pressEnd, canClose: () => settled() };
}
