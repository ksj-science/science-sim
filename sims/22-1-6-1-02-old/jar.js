// ② 감압 용기 속 풍선 — 뚜껑에 꽂은 손 펌프·마개, 풍선 속 기체(헬륨/공기) 입자, 충돌로 움직이는 탄성 고무막, 힘의 평형, 해 보기 입자 그림
import { W, rand, clamp, move, keepInBox, FX, drawP, roundRect, tag, arrow, gauge, spawnIn, FONT, easeIO, TEAL } from './engine.js';
import { Balloon, GAS, makeGasP, meanSpeed } from './balloon.js';

export const PJ = [101.3, 91.2, 81.0, 70.9, 60.8, 50.7];   // 펌프 0~5번 뒤 용기 속 압력(kPa) — 한 번에 10.13 kPa씩
const R0 = 74;                                          // 101.3 kPa에서 풍선 평형 반지름(px)
const COL = { he: ['#7c3aed', '#ede9fe'], air: TEAL, out: ['#64748b', '#e2e8f0'] };
const SPEED_RATIO = Math.round(meanSpeed(GAS.he.m) / meanSpeed(GAS.air.m) * 10) / 10;   // 헬륨 ÷ 공기 ≈ 2.7
const JAR = { x0: 232, x1: 568, y0: 176, y1: 552 };
const BC = { x: 400, y: 412 };
const PUMP = { x: 400, y0: 62, y1: 150 };
const CAP = { x: 520, y: 156 };
const INLET = { x: 400, y: 180 };
const r1 = v => Math.round(v * 10) / 10;
// 해 보기 그림 보기 — 입자 수·크기 성질(판정은 시뮬레이터에서 본 입자 수·크기와 같은지로)
export const PICS = {
  big: [{ k: 'a', count: 'same', size: 'same', n: 10, rr: 3.2, R: 26 }, { k: 'b', count: 'more', size: 'same', n: 19, rr: 3.2, R: 26 }, { k: 'c', count: 'same', size: 'bigger', n: 10, rr: 5.6, R: 26 }],
  small: [{ k: 'a', count: 'same', size: 'same', n: 10, rr: 3.2, R: 17 }, { k: 'b', count: 'fewer', size: 'same', n: 5, rr: 3.2, R: 17 }, { k: 'c', count: 'same', size: 'smaller', n: 10, rr: 1.8, R: 17 }],
};
const MARK = { a: '㉠', b: '㉡', c: '㉢' };

export function createJar(ctx) {
  const { sfx, $ } = ctx;
  const S = { level: 0, capOpen: false, minP: PJ[0], counts: [], cntHi: false, cntLo: false, pumped: false, refilled: false, gas: 'he',
    model: { bigBlank: '', smallBlank: '', bigPic: '', smallPic: '' }, modelTries: 0, modelOk: false };
  const B = new Balloon({ cx: BC.x, cy: BC.y, box: JAR, R1: R0, Rrest: 42, elFrac: 0.12, nOut0: 300 });
  const R = { pShow: PJ[0], pFrom: PJ[0], pTo: PJ[0], pT: 1, refill: 0, gone: [], fx: new FX(), settle: 9,
    handle: 0, hDrag: null, armed: true, count: null, tickT: 0, capAnim: 0, tgt: [], scale: 1, panelT: 0 };
  const P = () => R.pShow;
  const busy = () => !!R.count;
  const gas = () => GAS[S.gas] || GAS.he;
  const outLive = () => B.out.filter(p => !p.leave);
  const scaleNow = () => B.area() / (Math.PI * R0 * R0);       // 풍선 크기(처음 = 1, 넓이 비)

  function targets() { R.tgt = PJ.map(p => B.nOutFor(p / PJ[0], gas().r)); }
  function fillInside() {
    B.inb = [];
    const Rm = B.meanR() - gas().r - 3;
    for (let i = 0; i < B.nIn; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * Rm; B.inb.push(makeGasP(BC.x + Math.cos(a) * d, BC.y + Math.sin(a) * d, gas())); }
  }
  const outsideOk = (x, y) => Math.hypot(x - BC.x, y - BC.y) > B.meanR() + 12;
  function init() {
    R.pShow = R.pFrom = R.pTo = PJ[S.level]; R.pT = 1; R.settle = 9;
    targets();
    B.setR(B.eqR(PJ[S.level] / PJ[0], gas().r));
    fillInside();
    B.out = [];
    for (let i = 0; i < R.tgt[S.level]; i++) { const p = spawnIn(outsideOk, JAR.x0 + 6, JAR.y0 + 6, JAR.x1 - 6, JAR.y1 - 6); B.out.push(makeGasP(p.x, p.y, GAS.air)); }
    B.ema.pin = (PJ[S.level] / PJ[0]) * B.P0 + B.elP(B.meanR()); B.ema.pout = (PJ[S.level] / PJ[0]) * B.P0; B.ema.el = B.elP(B.meanR());
    R.capAnim = S.capOpen ? 1 : 0; R.scale = scaleNow();
    renderPanel();
  }
  function setGas(k) {
    if (ctx.locked() || S.gas === k) return;
    if (busy()) { ctx.bubble('충돌을 세는 동안에는 기다려요', 'info'); return; }
    S.gas = k; targets(); fillInside(); R.settle = 0;
    if (S.counts.length) { S.counts = []; ctx.bubble(`풍선 속 기체를 ${gas().name}(으)로 바꿨어요. 기록표를 새로 채워요`, 'info', 3200); }
    else ctx.bubble(k === 'he' ? `헬륨 입자는 가벼워서 공기 입자보다 약 ${SPEED_RATIO}배 빨라요` : '풍선 속도 용기 속과 같은 공기 입자예요', 'info', 3200);
    sfx.tok(); ctx.mark(); renderPanel();
  }

  /* ───── 조작 ───── */
  function setP(to, dur) { R.pFrom = R.pShow; R.pTo = to; R.pT = 0; R.pDur = dur; R.settle = 0; }
  function pumpOnce(fromHandle = false) {
    if (ctx.locked()) return;
    if (busy()) { ctx.bubble('충돌을 세는 동안에는 기다려요', 'info'); return; }
    if (!fromHandle) R.handle = 1;
    sfx.pump();
    if (S.capOpen) { ctx.bubble('마개를 닫아야 공기를 뺄 수 있어요', 'warn'); setTimeout(() => sfx.wrong(), 200); ctx.mark(); return; }
    if (R.refill) return;
    if (S.level >= PJ.length - 1) { ctx.bubble(`펌프로 더 뺄 수 없어요 (${PJ[PJ.length - 1].toFixed(1)} kPa가 한계)`, 'warn'); sfx.wrong(); return; }
    S.level++;
    setP(PJ[S.level], 0.6);
    S.minP = Math.min(S.minP, PJ[S.level]);
    if (S.level === PJ.length - 1) S.pumped = true;
    // 펌프 쪽으로 빠져나가는 공기 입자
    const c = outLive().sort((a, b) => Math.hypot(a.x - INLET.x, a.y - INLET.y) - Math.hypot(b.x - INLET.x, b.y - INLET.y));
    const n = c.length - R.tgt[S.level];
    for (let i = 0; i < n && i < c.length; i++) c[i].leave = true;
    setTimeout(() => sfx.stretch(), 150);
    ctx.mark(); renderPanel();
  }
  function toggleCap() {
    if (ctx.locked()) return;
    if (busy()) { ctx.bubble('충돌을 세는 동안에는 기다려요', 'info'); return; }
    S.capOpen = !S.capOpen;
    if (S.capOpen) {
      sfx.hiss();
      if (S.level > 0 || P() < PJ[0] - 0.05) { R.refill = 1; setP(PJ[0], 1.5); S.level = 0; }
      else ctx.bubble('용기 속 압력이 바깥과 같아서 공기가 드나들지 않아요', 'info');
    } else { sfx.capClose(); }
    ctx.mark(); renderPanel();
  }
  function startCount() {
    if (ctx.locked() || busy()) return;
    if (R.pT < 1 || R.settle < 1.5) { ctx.bubble('풍선 크기가 멈춘 뒤 세요', 'info'); sfx.tok(); return; }
    R.count = { t: 0, n: 0, no: 0 }; R.tickT = 0;
    sfx.beep2();
    ctx.mark(); renderPanel();
  }
  function endCount() {
    const p = r1(P()), sc = scaleNow();
    S.counts.push({ p, size: sc > 1.15 ? '커짐' : '처음 크기', n: R.count.n, no: R.count.no });
    if (S.counts.length > 4) S.counts.shift();
    if (p >= PJ[0] - 0.05) S.cntHi = true;
    if (p <= PJ[4] + 0.05) S.cntLo = true;
    ctx.bubble(`용기 속 ${p.toFixed(1)} kPa · 5초 동안 안쪽 ${R.count.n}회 · 바깥쪽 ${R.count.no}회 충돌`, 'ok', 3400);
    R.count = null; sfx.beep2();
    ctx.mark(); renderPanel();
  }

  /* ───── 해 보기 ───── */
  function modelFacts() {
    // 시뮬레이터에서 본 것: 공기를 뺄수록 풍선이 커짐, 풍선 속 입자 수·크기는 그대로
    const bigWhen = B.eqR(PJ[PJ.length - 1] / PJ[0], gas().r) > B.eqR(1, gas().r) ? 'out' : 'in';
    const seen = { count: B.inb.length === B.nIn ? 'same' : 'changed', size: 'same' };
    const pic = cell => (PICS[cell].find(o => o.count === seen.count && o.size === seen.size) || {}).k;
    return { bigBlank: bigWhen, smallBlank: bigWhen === 'out' ? 'in' : 'out', bigPic: pic('big'), smallPic: pic('small') };
  }
  function checkModel() {
    if (ctx.locked() || S.modelOk || !S.pumped) return;
    const f = modelFacts(), m = S.model; S.modelTries++;
    const ok = ['bigBlank', 'smallBlank', 'bigPic', 'smallPic'].every(k => m[k] === f[k]);
    const fb = $('#mFb');
    if (ok) { S.modelOk = true; fb.textContent = '✓ 풍선 속 입자를 잘 나타냈어요'; fb.className = 'fb good'; sfx.ding(); }
    else { fb.textContent = '펌프질할 때 풍선 속 입자 수와 크기를 다시 보세요'; fb.className = 'fb warn'; sfx.wrong(); ctx.shake($('#jModel')); }
    ctx.mark(); renderPanel();
  }
  function drawPic(cv, o, cell) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = 64 * dpr; cv.height = 64 * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(253,186,116,.35)'; g.strokeStyle = '#ea580c'; g.lineWidth = 2;
    g.beginPath(); g.arc(32, 32, o.R, 0, 6.283); g.fill(); g.stroke();
    let s = (cell === 'big' ? 7 : 3) + o.k.charCodeAt(0);
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const placed = [];
    for (let i = 0; i < o.n; i++) {
      let x = 32, y = 32;
      for (let t = 0; t < 60; t++) {
        const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (o.R - o.rr - 2);
        x = 32 + Math.cos(a) * d; y = 32 + Math.sin(a) * d;
        if (placed.every(q => Math.hypot(q.x - x, q.y - y) > o.rr * 2 + 1)) break;
      }
      placed.push({ x, y });
      g.fillStyle = COL[S.gas][0]; g.beginPath(); g.arc(x, y, o.rr, 0, 6.283); g.fill();
    }
  }
  function buildPics() {
    for (const cell of ['big', 'small']) {
      const box = document.querySelector(`.mpics[data-cell=${cell}]`);
      box.innerHTML = PICS[cell].map(o => `<button class="btn pic" data-cell="${cell}" data-k="${o.k}" aria-pressed="false" aria-label="${cell === 'big' ? '큰' : '작은'} 풍선 그림 ${MARK[o.k]}"><canvas></canvas><span>${MARK[o.k]}</span></button>`).join('');
      box.querySelectorAll('.pic').forEach((b, i) => {
        drawPic(b.querySelector('canvas'), PICS[cell][i], cell);
        b.addEventListener('click', ctx.guard(() => {
          if (S.modelOk || !S.pumped) return;
          S.model[cell === 'big' ? 'bigPic' : 'smallPic'] = b.dataset.k; $('#mFb').textContent = ''; sfx.tok(); ctx.mark(); renderPanel();
        }));
      });
    }
  }

  /* ───── 반복 ───── */
  function pushOut(p) {   // 펌프로 빠져나가는 입자는 고무막을 밀지 않고 비켜 감
    const dx = p.x - BC.x, dy = p.y - BC.y, d = Math.hypot(dx, dy) || 1, rm = B.local(dx, dy).rm + p.r;
    if (d < rm) { p.x = BC.x + dx / d * rm; p.y = BC.y + dy / d * rm; }
  }
  function step(dt) {
    if (R.pT < 1) {
      R.pT = Math.min(1, R.pT + dt / (R.pDur || 0.6));
      R.pShow = R.pFrom + (R.pTo - R.pFrom) * easeIO(R.pT);
      if (R.pT >= 1) {
        R.pShow = R.pTo;
        if (R.refill) { R.refill = 0; if (S.pumped) S.refilled = true; ctx.bubble(`공기가 다시 들어와 ${PJ[0].toFixed(1)} kPa가 됐어요`, 'ok'); }
        renderPanel();
      }
      ctx.mark();
    }
    R.settle += dt;
    // 풍선 크기 변화 빠르기(부드럽게) — 평형 표시용
    const mr = B.meanR(), k1 = 1 - Math.exp(-dt / 0.8);
    if (R.rs == null) R.rs = mr;
    const prev = R.rs; R.rs += (mr - R.rs) * k1;
    R.dRdt = (R.dRdt || 0) + ((R.rs - prev) / dt - (R.dRdt || 0)) * (1 - Math.exp(-dt / 0.8));
    if (!R.hDrag) R.handle += (0 - R.handle) * (1 - Math.exp(-6 * dt));
    if (R.handle < 0.25) R.armed = true;
    R.capAnim += ((S.capOpen ? 1 : 0) - R.capAnim) * (1 - Math.exp(-10 * dt));
    // 마개로 들어오는 공기 입자(한 번에 조금씩)
    if (S.capOpen) {
      const need = R.tgt[0] - outLive().length;
      for (let k = 0; k < Math.min(need, 4); k++) { const p = makeGasP(CAP.x + rand(-5, 5), JAR.y0 + 8, GAS.air); p.vy = Math.abs(p.vy) + 80; B.out.push(p); }
    }
    const sub = 2, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (let i = B.out.length - 1; i >= 0; i--) {
        const p = B.out[i];
        if (p.leave) {
          const dx = INLET.x - p.x, dy = INLET.y - p.y, d = Math.hypot(dx, dy) || 1;
          p.vx = dx / d * 300; p.vy = dy / d * 300; move(p, h); pushOut(p);
          if (d < 10) { B.out.splice(i, 1); R.gone.push({ x: PUMP.x, y: PUMP.y1, t: 0 }); }
          continue;
        }
        move(p, h); keepInBox(p, JAR, p.r);
        const hit = B.collide(p, false);
        if (hit && R.count) { R.count.no++; if (s === 0) R.fx.add(hit.x, hit.y, '#60a5fa', 0.8); }
      }
      for (const p of B.inb) {
        move(p, h);
        const hit = B.collide(p, true);
        if (hit && R.count) { R.count.n++; R.tickT++; if (s === 0 && Math.random() < 0.5) R.fx.add(hit.x, hit.y, '#facc15', 1); }
      }
      const el = B.stepMem(h); B.updMeas(h, el);
    }
    for (const o of R.gone) { o.t += dt; o.y -= 160 * dt; }
    R.gone = R.gone.filter(o => o.t < 0.9);
    if (R.count) {
      R.count.t += dt;
      if (R.tickT > 0 && (!R.lastTick || performance.now() - R.lastTick > 125)) { R.lastTick = performance.now(); R.tickT = 0; sfx.tick(); }
      if (R.count.t >= 5) endCount();
      else if (Math.floor(R.count.t * 4) !== Math.floor((R.count.t - dt) * 4)) renderPanel();
    }
    R.panelT += dt;
    if (R.panelT > 0.25) { R.panelT = 0; R.scale = scaleNow(); renderBar(); }
    R.fx.step(dt);
  }

  /* ───── 그리기 ───── */
  const handleY = () => 26 + R.handle * 64;
  function draw(g, low) {
    const dpr = ctx.dpr();
    const bg = g.createLinearGradient(0, 0, 0, 600);
    bg.addColorStop(0, '#f7fafd'); bg.addColorStop(1, '#e8eef5');
    g.fillStyle = low ? '#f1f5f9' : bg; g.fillRect(-600, -600, W + 1200, 1800);
    g.fillStyle = '#d9c7a7'; g.fillRect(-600, 576, W + 1200, 600);
    // 받침
    g.fillStyle = '#64748b'; roundRect(g, 200, 552, 400, 22, 6); g.fill();
    // 용기 안
    const thin = 1 - P() / PJ[0];
    g.fillStyle = `rgba(${222 - thin * 40},${236 - thin * 30},250,.9)`; g.fillRect(JAR.x0, JAR.y0, JAR.x1 - JAR.x0, JAR.y1 - JAR.y0);
    // 용기 속 공기 입자(회색)
    for (const p of B.out) drawP(g, p, dpr, low, p.r, COL.out);
    // 풍선 — 마디를 매끄럽게 잇는 고무막
    const pts = B.r.length, P0 = [];
    for (let i = 0; i < pts; i++) P0.push(B.pt(i));
    const path = () => {
      g.beginPath();
      const m0 = { x: (P0[pts - 1].x + P0[0].x) / 2, y: (P0[pts - 1].y + P0[0].y) / 2 };
      g.moveTo(m0.x, m0.y);
      for (let i = 0; i < pts; i++) { const a = P0[i], b = P0[(i + 1) % pts]; g.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); }
      g.closePath();
    };
    const br = B.meanR();
    if (!low) {
      const grd = g.createRadialGradient(BC.x - br * 0.35, BC.y - br * 0.4, 6, BC.x, BC.y, br);
      grd.addColorStop(0, 'rgba(255,224,190,.92)'); grd.addColorStop(1, 'rgba(251,146,60,.62)');
      g.fillStyle = grd;
    } else g.fillStyle = 'rgba(253,186,116,.8)';
    path(); g.fill();
    for (const p of B.inb) drawP(g, p, dpr, low, p.r, COL[S.gas]);
    g.strokeStyle = R.count ? '#ca8a04' : '#c2410c'; g.lineWidth = R.count ? 4 : 3.2; g.lineJoin = 'round'; path(); g.stroke();
    const kb = P0[Math.round(pts / 4) % pts], ky = kb.y;
    g.fillStyle = '#c2410c'; g.beginPath(); g.moveTo(kb.x - 7, ky + 10); g.lineTo(kb.x + 7, ky + 10); g.lineTo(kb.x, ky - 1); g.closePath(); g.fill();
    g.strokeStyle = '#78350f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(kb.x, ky + 10); g.quadraticCurveTo(kb.x + 12, (ky + JAR.y1) / 2, BC.x, JAR.y1); g.stroke();
    // 처음 크기 점선
    g.setLineDash([5, 5]); g.strokeStyle = 'rgba(194,65,12,.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(BC.x, BC.y, R0, 0, 6.283); g.stroke(); g.setLineDash([]);
    // 고무 탄성(줄어들려는 힘) 화살표
    for (const a of [-2.35, -0.8]) {
      const i = Math.round(((a + 6.283) % 6.283) / 6.283 * pts) % pts, q = P0[i], ux = Math.cos(a), uy = Math.sin(a);
      arrow(g, q.x + ux * 2, q.y + uy * 2, q.x - ux * 22, q.y - uy * 22, '#ea580c', 3);
    }
    R.fx.draw(g, low);
    // 용기 벽(투명 원통)
    g.strokeStyle = 'rgba(71,119,165,.9)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(JAR.x0 - 3, JAR.y0); g.lineTo(JAR.x0 - 3, JAR.y1 + 2); g.moveTo(JAR.x1 + 3, JAR.y0); g.lineTo(JAR.x1 + 3, JAR.y1 + 2); g.stroke();
    if (!low) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(JAR.x0 + 10, JAR.y0 + 10, 12, JAR.y1 - JAR.y0 - 30); }
    // 뚜껑(파란 띠)
    g.fillStyle = '#1d4ed8'; roundRect(g, JAR.x0 - 16, JAR.y0 - 26, JAR.x1 - JAR.x0 + 32, 28, 8); g.fill();
    g.fillStyle = '#3b82f6'; g.fillRect(JAR.x0 - 10, JAR.y0 - 22, JAR.x1 - JAR.x0 + 20, 6);
    // 펌프(뚜껑 가운데)
    g.fillStyle = '#94a3b8'; roundRect(g, PUMP.x - 22, PUMP.y0, 44, PUMP.y1 - PUMP.y0, 8); g.fill();
    g.strokeStyle = '#475569'; g.lineWidth = 2; g.stroke();
    const hy = handleY();
    g.fillStyle = '#475569'; g.fillRect(PUMP.x - 4, hy, 8, PUMP.y0 - hy + 6);
    g.fillStyle = '#1e293b'; roundRect(g, PUMP.x - 48, hy - 12, 96, 20, 10); g.fill();
    if (R.hDrag) { g.strokeStyle = '#f59e0b'; g.lineWidth = 3; roundRect(g, PUMP.x - 51, hy - 15, 102, 26, 12); g.stroke(); }
    for (const o of R.gone) { g.globalAlpha = Math.max(0, 1 - o.t / 0.9); g.fillStyle = '#64748b'; g.beginPath(); g.arc(o.x + Math.sin(o.t * 12) * 6, o.y, 3, 0, 6.283); g.fill(); }
    g.globalAlpha = 1;
    if (!ctx.locked() && !S.pumped && !S.capOpen) { arrow(g, PUMP.x + 66, hy - 10, PUMP.x + 66, hy + 26, '#7c3aed', 3); arrow(g, PUMP.x + 66, hy + 26, PUMP.x + 66, hy - 10, '#7c3aed', 3); }
    tag(g, PUMP.x - 118, 56, '손 펌프', { fs: 14, border: '#94a3b8' });
    // 마개
    const ca = R.capAnim;
    g.save(); g.translate(CAP.x + ca * 26, CAP.y - 26 - ca * 22); g.rotate(ca * 0.6);
    g.fillStyle = '#b91c1c'; roundRect(g, -14, -6, 28, 20, 5); g.fill(); g.fillStyle = '#7f1d1d'; g.fillRect(-10, 12, 20, 6);
    g.restore();
    g.fillStyle = S.capOpen ? '#0f172a' : '#1e3a8a'; g.fillRect(CAP.x - 8, JAR.y0 - 26, 16, 26);
    tag(g, CAP.x + 34, 106, S.capOpen ? '마개 열림' : '마개', { fs: 14, border: S.capOpen ? '#16a34a' : '#94a3b8', bg: S.capOpen ? '#ecfdf5' : undefined });
    if (R.refill) tag(g, CAP.x - 10, 214, '쉬익— 공기가 들어와요', { fs: 13, bg: '#ecfdf5', border: '#16a34a', ink: '#166534' });
    // 압력계 다이얼(오른쪽)
    g.fillStyle = '#94a3b8'; g.fillRect(JAR.x1 + 6, 300, 74, 8);
    gauge(g, 712, 300, 70, P(), 120, 20, `용기 속 ${P().toFixed(1)} kPa`, { low, unit: 'kPa', ring: '#1d4ed8' });
    // 충돌 세기
    if (R.count) {
      tag(g, BC.x, 222, `⏱ ${Math.max(0, 5 - R.count.t).toFixed(1)}초 · 안쪽 충돌 ${R.count.n}회 · 바깥쪽 ${R.count.no}회`, { fs: 15, w: 800, bg: '#fef9c3', border: '#ca8a04', ink: '#713f12' });
    }
    drawBalance(g);
    const gc = COL[S.gas];
    tag(g, 14, 478, `풍선 속 ${gas().name} 입자 ${B.inb.length}개`, { fs: 14, w: 800, bg: S.gas === 'he' ? '#f5f3ff' : '#ecfeff', border: gc[0], ink: '#1f2937', align: 'left' });
    tag(g, 14, 508, S.gas === 'he' ? `가벼워서 공기보다 약 ${SPEED_RATIO}배 빨라요` : '용기 속 공기와 같은 입자', { fs: 12.5, border: '#94a3b8', align: 'left' });
    tag(g, 14, 536, '회색 = 용기 속 공기 입자', { fs: 12.5, border: '#94a3b8', align: 'left' });
    tag(g, 14, 564, '입자 크기·수는 그대로', { fs: 12.5, border: '#94a3b8', align: 'left' });
  }
  /** 풍선 벽에서 미는 압력 비교(왼쪽) — 안쪽 = 바깥쪽 + 고무 탄성이면 평형 */
  function drawBalance(g) {
    const x = 12, y = 150, w = 206, h = 300;
    g.save();
    g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 1.2; roundRect(g, x, y, w, h, 12); g.fill(); g.stroke();
    g.fillStyle = '#0f172a'; g.font = `800 14.5px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText('풍선 벽을 미는 압력', x + 12, y + 10);
    g.fillStyle = '#64748b'; g.font = `600 12px ${FONT}`; g.fillText('입자 충돌로 잰 값(2초 평균)', x + 12, y + 30);
    const e = B.ema, mx = 1.45 * B.P0, bw = w - 24, L = v => clamp(v / mx, 0, 1) * bw;
    const bx = x + 12, b1 = y + 74, b2 = y + 146, bh = 26;
    // 안쪽
    g.fillStyle = '#334155'; g.font = `700 12.5px ${FONT}`; g.textBaseline = 'bottom';
    g.fillText('안에서 미는 압력 ↗', bx, b1 - 4);
    g.fillStyle = '#eef2f7'; g.fillRect(bx, b1, bw, bh);
    g.fillStyle = COL[S.gas][0]; g.fillRect(bx, b1, L(e.pin), bh);
    g.fillStyle = '#fff'; g.font = `700 12px ${FONT}`; g.textBaseline = 'middle';
    if (L(e.pin) > 70) g.fillText(`${gas().name} 입자 충돌`, bx + 6, b1 + bh / 2);
    // 바깥쪽 + 탄성
    g.fillStyle = '#334155'; g.font = `700 12.5px ${FONT}`; g.textBaseline = 'bottom';
    g.fillText('밖에서 미는 압력 ↙', bx, b2 - 4);
    g.fillStyle = '#eef2f7'; g.fillRect(bx, b2, bw, bh);
    const lo = L(e.pout), le = L(e.pout + e.el) - lo;
    g.fillStyle = '#64748b'; g.fillRect(bx, b2, lo, bh);
    g.fillStyle = '#f97316'; g.fillRect(bx + lo, b2, le, bh);
    g.fillStyle = '#fff'; g.font = `700 12px ${FONT}`; g.textBaseline = 'middle';
    if (lo > 70) g.fillText('공기 입자 충돌', bx + 6, b2 + bh / 2);
    // 범례
    g.font = `600 12px ${FONT}`; g.textBaseline = 'middle';
    g.fillStyle = '#64748b'; g.fillRect(bx, b2 + 40, 12, 12); g.fillStyle = '#334155'; g.fillText('용기 속 공기 입자 충돌', bx + 18, b2 + 46);
    g.fillStyle = '#f97316'; g.fillRect(bx, b2 + 60, 12, 12); g.fillStyle = '#334155'; g.fillText('고무가 줄어들려는 힘(탄성)', bx + 18, b2 + 66);
    // 상태
    const st = Math.abs(R.dRdt || 0) < 2.5 ? ['⚖ 평형 — 풍선 크기 그대로', '#166534', '#dcfce7'] : R.dRdt > 0 ? ['↗ 안쪽이 더 세서 커지는 중', '#9a3412', '#ffedd5'] : ['↙ 바깥쪽이 더 세서 작아지는 중', '#1e40af', '#dbeafe'];
    g.fillStyle = st[2]; roundRect(g, bx, y + h - 44, bw, 32, 8); g.fill();
    g.fillStyle = st[1]; g.font = `800 13px ${FONT}`; g.textAlign = 'center'; g.fillText(st[0], bx + bw / 2, y + h - 28);
    g.restore();
  }

  /* ───── 포인터 ───── */
  const onHandle = (x, y) => Math.abs(x - PUMP.x) < 60 && Math.abs(y - handleY()) < 26;
  const onCap = (x, y) => Math.hypot(x - CAP.x, y - (CAP.y - 26)) < 34;
  function pointer(type, x, y) {
    if (type === 'down') {
      if (onHandle(x, y)) { R.hDrag = { y0: y, h0: R.handle }; sfx.tok(); return 'grab'; }
      if (onCap(x, y)) { toggleCap(); return 'none'; }
      return null;
    }
    if (type === 'move' && R.hDrag) {
      R.handle = clamp(R.hDrag.h0 + (y - R.hDrag.y0) / 64, 0, 1);
      if (R.handle > 0.92 && R.armed) { R.armed = false; pumpOnce(true); }
      return;
    }
    if (type === 'up') R.hDrag = null;
  }
  function cursorAt(x, y) { if (onHandle(x, y)) return 'ns-resize'; if (onCap(x, y)) return 'pointer'; return ''; }

  /* ───── 패널 ───── */
  function renderPanel() {
    $('#jP').textContent = `${P().toFixed(1)} kPa`;
    $('#jN').textContent = `${gas().name} ${B.inb.length}개`;
    document.querySelectorAll('#jGas .btn').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.gas === S.gas)); b.disabled = busy(); });
    renderBar();
    $('#jCap').textContent = S.capOpen ? '열림' : '닫힘';
    $('#jPump').disabled = busy();
    $('#jCapBtn').disabled = busy();
    $('#jCapBtn').textContent = S.capOpen ? '🔒 마개 닫기' : '🔓 마개 열기';
    $('#jCapBtn').classList.toggle('primary', (S.pumped && !S.refilled && !S.capOpen) || (S.capOpen && !R.refill));
    $('#jPump').classList.toggle('primary', !S.capOpen);
    const cb = $('#jCount');
    cb.disabled = busy() || !!R.refill;
    cb.textContent = R.count ? `⏱ 세는 중 ${R.count.n}회` : '▶ 충돌 세기 5초';
    const rows = S.counts.map(r => `<tr><td>${r.p.toFixed(1)} kPa</td><td>${r.size}</td><td><b>${r.n}회</b></td><td>${r.no ?? '—'}회</td></tr>`);
    while (rows.length < 4) rows.push('<tr class="empty"><td>—</td><td>—</td><td>—</td><td>—</td></tr>');
    $('#jRuns tbody').innerHTML = rows.join('');
    // 해 보기
    const m = S.model, open = S.pumped && !S.modelOk;
    $('#mBlankBig').value = m.bigBlank; $('#mBlankSmall').value = m.smallBlank;
    $('#mBlankBig').disabled = $('#mBlankSmall').disabled = !open;
    document.querySelectorAll('.pic').forEach(b => {
      const sel = m[b.dataset.cell === 'big' ? 'bigPic' : 'smallPic'] === b.dataset.k;
      b.setAttribute('aria-pressed', String(sel)); b.disabled = !open;
    });
    $('#mCheck').disabled = !open || !m.bigBlank || !m.smallBlank || !m.bigPic || !m.smallPic;
    const fb = $('#mFb');
    if (!S.pumped) { fb.textContent = '펌프로 공기를 뺀 뒤 골라요'; fb.className = 'fb'; }
    else if (S.modelOk) { fb.textContent = '✓ 풍선 속 입자를 잘 나타냈어요'; fb.className = 'fb good'; }
    else if (fb.textContent === '펌프로 공기를 뺀 뒤 골라요') fb.textContent = '';
  }
  function renderBar() { $('#jBar').style.width = `${clamp(R.scale / 2.2, 0, 1) * 100}%`; }
  function wire() {
    buildPics();
    document.querySelectorAll('#jGas .btn').forEach(b => b.addEventListener('click', ctx.guard(() => { setGas(b.dataset.gas); buildPics(); })));
    $('#jPump').addEventListener('click', ctx.guard(() => pumpOnce(false)));
    $('#jCapBtn').addEventListener('click', ctx.guard(toggleCap));
    $('#jCount').addEventListener('click', ctx.guard(startCount));
    const ch = ctx.guard(() => { S.model.bigBlank = $('#mBlankBig').value; S.model.smallBlank = $('#mBlankSmall').value; $('#mFb').textContent = ''; sfx.tok(); ctx.mark(); renderPanel(); });
    $('#mBlankBig').addEventListener('change', ch); $('#mBlankSmall').addEventListener('change', ch);
    $('#mCheck').addEventListener('click', ctx.guard(checkModel));
  }
  function onKey(e) {
    if (e.target.closest('input, select')) return;
    if ((e.key === 'p' || e.key === 'P' || e.key === 'ㅔ') && !e.repeat) { e.preventDefault(); pumpOnce(false); }
  }
  function bridge() {
    return { jarPressure: r1(P()), minJarPressure: r1(S.minP), capOpen: S.capOpen, balloonScale: Math.round(R.scale * 100) / 100, balloonGas: S.gas,
      balloonCounts: S.counts.map(r => ({ p: r.p, n: r.n, out: r.no })), modelAnswer: { ...S.model }, modelTries: S.modelTries };
  }
  const snapshot = () => JSON.parse(JSON.stringify(S));
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    S.level = clamp(d.level | 0, 0, PJ.length - 1);
    if (S.capOpen) S.level = 0;
    if (!Array.isArray(S.counts)) S.counts = [];
    if (!GAS[S.gas]) S.gas = 'he';
    S.model = Object.assign({ bigBlank: '', smallBlank: '', bigPic: '', smallPic: '' }, d.model || {});
  }
  const pts = {
    handle: () => ({ x: PUMP.x, y: handleY() }), handleDown: () => ({ x: PUMP.x, y: handleY() + 64 }),
    cap: () => ({ x: CAP.x, y: CAP.y - 26 }), balloon: () => ({ x: BC.x, y: BC.y }), balloonEdge: () => ({ x: BC.x, y: BC.y - B.meanR() }),
  };
  return { S, R, init, wire, step, draw, pointer, cursorAt, renderPanel, onKey, bridge, snapshot, restore, pts,
    pressure: P, isCounting: busy, onLock() { R.hDrag = null; } };
}
