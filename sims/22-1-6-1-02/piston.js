// ③ 입자 모형으로 보기 (그림 Ⅵ-4) — 피스톤 원통, 외부 압력 1·2·4 기압, 안팎 압력 막대, 피스톤 충돌 세기, 설명 상자
import { W, rand, clamp, makeP, move, keepInBox, FX, drawP, roundRect, tag, arrow, FONT, easeIO, PR } from './engine.js';

export const OUTS = [1, 2, 4];
const N = 24, BOT = 560, LPX = 110;                 // 1 L = 110 px (4 L = 440 px)
const CX0 = 300, CX1 = 560, PTH = 24;              // 원통 안쪽 x, 피스톤 두께
const r1 = v => Math.round(v * 10) / 10;
const eqV = p => 4 / p;                            // 평형 부피(L) — 그림 Ⅵ-4 값 4 · 2 · 1 L
const OPTS = [['', '▾ 고르기'], ['up', '커진다'], ['down', '작아진다'], ['same', '변하지 않는다']];

export function createPiston(ctx) {
  const { sfx, $ } = ctx;
  const S = { out: 2, V: 2, tried: [], counts: { 1: null, 2: null, 4: null }, vols: { 1: null, 2: null, 4: null },
    sum: { dnV: '', dnN: '', dnP: '', upV: '', upN: '', upP: '' }, sumTries: 0, sumOk: false };
  const R = { parts: [], fx: new FX(), anim: null, count: null, tickT: 0, loop: null, msgT: 0 };
  const yTop = () => BOT - S.V * LPX;
  const inner = () => 4 / S.V;
  const moving = () => !!R.anim;

  function init() {
    if (!R.anim) S.V = eqV(S.out);
    R.parts = [];
    for (let i = 0; i < N; i++) R.parts.push(makeP(rand(CX0 + 8, CX1 - 8), rand(yTop() + 8, BOT - 8)));
    renderPanel();
  }

  /* ───── 조작 ───── */
  function setOut(p) {
    if (ctx.locked() || !OUTS.includes(p)) return;
    if (R.count) { ctx.bubble('충돌을 다 센 뒤 바꿔요', 'info'); sfx.tok(); return; }
    S.out = p;
    const to = eqV(p);
    if (Math.abs(to - S.V) < 1e-6 && !R.anim) {
      S.V = to; arrive(); sfx.tok();
    } else {
      const from = S.V, dur = 1.5 + 0.5 * Math.min(1, Math.abs(to - from) / 3);
      R.anim = { from, to, t: 0, dur };
      if (R.loop) R.loop.stop();
      R.loop = sfx.slideLoop();
      $('#pMsg').textContent = '피스톤이 움직이는 중… 두 압력 막대를 지켜봐요.';
    }
    sfx.click(OUTS.indexOf(p) / 2);
    ctx.mark(); renderPanel();
  }
  function arrive() {
    R.anim = null;
    if (R.loop) { R.loop.stop(); R.loop = null; }
    if (!S.tried.includes(S.out)) S.tried.push(S.out);
    S.tried.sort((a, b) => a - b);
    $('#pMsg').textContent = '안팎 압력이 같아져 피스톤이 멈췄어요.';
    ctx.bubble(`안팎 압력이 같아져 피스톤이 멈췄어요 · ${S.V.toFixed(1)} L`, 'ok', 2600);
    ctx.mark(); renderPanel();
  }
  function startCount() {
    if (ctx.locked() || R.count) return;
    if (moving()) { ctx.bubble('피스톤이 멈춘 뒤 세요', 'warn'); sfx.wrong(); return; }
    R.count = { t: 0, n: 0, p: S.out }; R.tickT = 0;
    sfx.beep2(); ctx.mark(); renderPanel();
  }
  function endCount() {
    const c = R.count; R.count = null;
    S.counts[c.p] = c.n; S.vols[c.p] = r1(S.V);
    ctx.bubble(`${c.p} 기압 · ${S.V.toFixed(1)} L · 피스톤 충돌 ${c.n}회 (5초)`, 'ok', 3000);
    sfx.beep2(); ctx.mark(); renderPanel();
  }
  const filled = () => OUTS.every(p => S.counts[p] != null);

  /* ───── 설명 상자 ───── */
  function sumFacts() {
    // 기록표에서: 2 기압을 기준으로 1 기압(작아지면)·4 기압(커지면)과 비교
    const cmp = (a, b) => (a > b ? 'up' : a < b ? 'down' : 'same');
    const v = S.vols, n = S.counts, ip = p => 4 / v[p];
    return { dnV: cmp(v[1], v[2]), dnN: cmp(n[1], n[2]), dnP: cmp(ip(1), ip(2)), upV: cmp(v[4], v[2]), upN: cmp(n[4], n[2]), upP: cmp(ip(4), ip(2)) };
  }
  function checkSum() {
    if (ctx.locked() || S.sumOk || !filled()) return;
    const f = sumFacts(), keys = Object.keys(f); S.sumTries++;
    const wrong = keys.filter(k => S.sum[k] !== f[k]).length, fb = $('#sFb');
    if (!wrong) { S.sumOk = true; fb.textContent = '✓ 그림 Ⅵ-4의 설명 상자를 완성했어요'; fb.className = 'fb good'; sfx.ding(); }
    else { fb.textContent = `${wrong}칸을 다시 보세요 (기록표의 부피·충돌 횟수)`; fb.className = 'fb warn'; sfx.wrong(); ctx.shake($('#pSum')); }
    ctx.mark(); renderPanel();
  }

  /* ───── 반복 ───── */
  function step(dt) {
    if (R.anim) {
      const a = R.anim; a.t += dt;
      const k = Math.min(1, a.t / a.dur), e = easeIO(k);
      S.V = a.from + (a.to - a.from) * e;
      if (R.loop) R.loop.set(clamp(Math.abs(a.to - a.from) * 0.15 * (1 - Math.abs(2 * k - 1)), 0, 1));
      if (k >= 1) { S.V = a.to; sfx.thud(0.4); arrive(); }
      if (Math.floor(a.t * 8) !== Math.floor((a.t - dt) * 8)) { renderPanel(); ctx.mark(); }
    }
    const box = { x0: CX0, x1: CX1, y0: yTop(), y1: BOT };
    for (const p of R.parts) {
      move(p, dt);
      const w = keepInBox(p, box, PR);
      if (w === 't') {
        if (R.count) { R.count.n++; R.fx.add(p.x, box.y0, '#facc15', 1); R.tickT++; }
        else R.fx.add(p.x, box.y0, '#5eead4', 0.6);
      } else if (w) R.fx.add(w === 'l' ? CX0 : w === 'r' ? CX1 : p.x, w === 'b' ? BOT : p.y, '#5eead4', 0.45);
    }
    if (R.count) {
      R.count.t += dt;
      if (R.tickT > 0 && (!R.lastTick || performance.now() - R.lastTick > 125)) { R.lastTick = performance.now(); R.tickT = 0; sfx.tick(); }
      if (R.count.t >= 5) endCount();
      else if (Math.floor(R.count.t * 4) !== Math.floor((R.count.t - dt) * 4)) renderPanel();
    }
    R.fx.step(dt);
  }

  /* ───── 그리기 ───── */
  function draw(g, low) {
    const dpr = ctx.dpr();
    const bg = g.createLinearGradient(0, 0, 0, 600);
    bg.addColorStop(0, '#f8fafc'); bg.addColorStop(1, '#eaf0f6');
    g.fillStyle = low ? '#f1f5f9' : bg; g.fillRect(-600, -600, W + 1200, 1800);
    g.fillStyle = '#d9c7a7'; g.fillRect(-600, 584, W + 1200, 600);
    const yt = yTop();
    // 원통 속 기체
    g.fillStyle = 'rgba(204,236,250,.85)'; g.fillRect(CX0, yt, CX1 - CX0, BOT - yt);
    for (const p of R.parts) drawP(g, p, dpr, low);
    R.fx.draw(g, low);
    // 피스톤
    const pg = g.createLinearGradient(0, yt - PTH, 0, yt);
    pg.addColorStop(0, '#94a3b8'); pg.addColorStop(1, '#475569');
    g.fillStyle = low ? '#64748b' : pg; g.fillRect(CX0 - 2, yt - PTH, CX1 - CX0 + 4, PTH);
    g.fillStyle = R.count ? '#facc15' : '#334155'; g.fillRect(CX0, yt - 4, CX1 - CX0, 4);
    g.fillStyle = '#64748b'; g.fillRect((CX0 + CX1) / 2 - 7, yt - PTH - 18, 14, 18);
    // 외부 압력 화살표(1 기압 = 1개)
    const n = S.out, span = CX1 - CX0 - 60;
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? (CX0 + CX1) / 2 : CX0 + 30 + span * i / (n - 1);
      arrow(g, x, yt - PTH - 74, x, yt - PTH - 6, '#f97316', 6);
    }
    tag(g, CX0 - 18, yt - PTH - 40, `용기 밖 압력 ${n} 기압`, { fs: 15, w: 800, bg: '#fff7ed', border: '#f97316', ink: '#9a3412', align: 'right' });
    // 원통 벽
    g.strokeStyle = '#475569'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(CX0 - 3, 96); g.lineTo(CX0 - 3, BOT + 3); g.lineTo(CX1 + 3, BOT + 3); g.lineTo(CX1 + 3, 96); g.stroke();
    if (!low) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(CX0 + 6, Math.max(yt, 96), 10, BOT - Math.max(yt, 96) - 8); }
    g.fillStyle = '#6b7280'; roundRect(g, CX0 - 40, BOT + 6, CX1 - CX0 + 80, 16, 5); g.fill();
    // 부피 눈금(오른쪽)
    const sx = CX1 + 22;
    g.strokeStyle = '#334155'; g.fillStyle = '#334155'; g.lineWidth = 2; g.font = `700 15px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.beginPath(); g.moveTo(sx, BOT); g.lineTo(sx, BOT - 4 * LPX); g.stroke();
    for (let l = 0; l <= 4; l++) { const y = BOT - l * LPX; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx + 12, y); g.stroke(); g.fillText(`${l} L`, sx + 18, y); }
    g.lineWidth = 1;
    for (let l = 0.5; l < 4; l += 1) { const y = BOT - l * LPX; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx + 6, y); g.stroke(); }
    g.font = `800 14px ${FONT}`; g.fillText('부피(L)', sx - 4, BOT - 4 * LPX - 24);
    g.strokeStyle = '#f59e0b'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(CX1 + 4, yt); g.lineTo(sx + 12, yt); g.stroke(); g.setLineDash([]);
    tag(g, sx + 94, yt, `${S.V.toFixed(1)} L`, { fs: 16, w: 800, bg: '#fff7e6', border: '#f59e0b', ink: '#92400e' });
    // 안쪽 정보
    tag(g, 150, 470, `입자 ${N}개`, { fs: 15, w: 800, bg: '#ecfeff', border: '#0f9e94', ink: '#115e59' });
    tag(g, 150, 504, '입자 크기 그대로', { fs: 13, border: '#94a3b8' });
    tag(g, 150, 534, '빠르기 그대로 (온도 일정)', { fs: 13, border: '#94a3b8' });
    if (R.count) tag(g, (CX0 + CX1) / 2, Math.min(BOT - 30, yt + 30), `⏱ ${Math.max(0, 5 - R.count.t).toFixed(1)}초 · 피스톤 충돌 ${R.count.n}회`, { fs: 15, w: 800, bg: '#fef9c3', border: '#ca8a04', ink: '#713f12' });
    if (moving()) tag(g, (CX0 + CX1) / 2, Math.min(BOT - 30, yt + 30), '피스톤이 움직이는 중…', { fs: 14, bg: 'rgba(255,255,255,.92)', border: '#94a3b8' });
  }

  function pointer() { return null; }
  function cursorAt() { return ''; }

  /* ───── 패널 ───── */
  function renderPanel() {
    document.querySelectorAll('.op').forEach(b => {
      const p = +b.dataset.p; b.setAttribute('aria-pressed', String(S.out === p));
      b.disabled = !!R.count;
      $(`#opT${p}`).textContent = S.tried.includes(p) ? '✓ 멈춤 확인' : '○';
    });
    $('#pBarOut').style.width = `${S.out / 4 * 100}%`;
    $('#pBarIn').style.width = `${clamp(inner() / 4, 0, 1) * 100}%`;
    $('#pOut').textContent = `약 ${S.out.toFixed(1)} 기압`;
    $('#pIn').textContent = `약 ${inner().toFixed(1)} 기압`;
    $('#pV').textContent = `${S.V.toFixed(1)} L`;
    const cb = $('#pCount');
    cb.disabled = !!R.count || moving();
    cb.textContent = R.count ? `⏱ 세는 중 ${R.count.n}회` : '▶ 충돌 세기 5초';
    $('#pRuns tbody').innerHTML = OUTS.map(p => `<tr class="${S.counts[p] == null ? 'empty' : ''}${S.out === p ? ' cur' : ''}"><td>${p} 기압</td><td>${S.vols[p] == null ? '—' : S.vols[p].toFixed(1) + ' L'}</td><td>${S.counts[p] == null ? '—' : '<b>' + S.counts[p] + '회</b>'}</td></tr>`).join('');
    const open = filled() && !S.sumOk;
    for (const k of Object.keys(S.sum)) {
      const el = $('#s' + k[0].toUpperCase() + k.slice(1));
      el.value = S.sum[k]; el.disabled = !open;
    }
    $('#sCheck').disabled = !open || Object.values(S.sum).some(v => !v);
    $('#pSumLock').textContent = S.sumOk ? '완료!' : filled() ? '기록표를 보고 골라요' : '기록표 세 줄을 채우면 열려요';
    if (S.sumOk) { $('#sFb').textContent = '✓ 그림 Ⅵ-4의 설명 상자를 완성했어요'; $('#sFb').className = 'fb good'; }
  }
  function wire() {
    document.querySelectorAll('.op').forEach(b => b.addEventListener('click', ctx.guard(() => setOut(+b.dataset.p))));
    $('#pCount').addEventListener('click', ctx.guard(startCount));
    for (const k of ['dnV', 'dnN', 'dnP', 'upV', 'upN', 'upP']) {
      const el = $('#s' + k[0].toUpperCase() + k.slice(1));
      el.innerHTML = OPTS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
      el.addEventListener('change', ctx.guard(() => { S.sum[k] = el.value; $('#sFb').textContent = ''; sfx.tok(); ctx.mark(); renderPanel(); }));
    }
    $('#sCheck').addEventListener('click', ctx.guard(checkSum));
  }
  function onKey(e) {
    if (e.target.closest('input, select')) return;
    if (['1', '2', '4'].includes(e.key) && !e.repeat) { e.preventDefault(); setOut(+e.key); }
  }
  function bridge() {
    return { outerPressure: S.out, pistonVolume: r1(S.V), innerPressure: r1(inner()), pressTried: [...S.tried],
      pistonCounts: { ...S.counts }, summaryAnswer: { ...S.sum }, summaryTries: S.sumTries };
  }
  const snapshot = () => { const d = JSON.parse(JSON.stringify(S)); d.V = eqV(S.out); return d; };
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    if (!OUTS.includes(S.out)) S.out = 2;
    S.V = eqV(S.out);
    S.counts = Object.assign({ 1: null, 2: null, 4: null }, d.counts || {});
    S.vols = Object.assign({ 1: null, 2: null, 4: null }, d.vols || {});
    S.sum = Object.assign({ dnV: '', dnN: '', dnP: '', upV: '', upN: '', upP: '' }, d.sum || {});
    if (!Array.isArray(S.tried)) S.tried = [];
  }
  const pts = { piston: () => ({ x: (CX0 + CX1) / 2, y: yTop() - 12 }) };
  return { S, R, init, wire, step, draw, pointer, cursorAt, renderPanel, onKey, bridge, snapshot, restore, pts,
    filled, moving, isCounting: () => !!R.count, onLock() { if (R.loop) { R.loop.stop(); R.loop = null; } } };
}
