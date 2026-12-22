// ④ 바닷속 공기 방울 (도입 질문) — 깊이 10·20·30 m, 공기 방울 내보내기, 방울 속 확대 원(입자 8개)
import { W, rand, clamp, makeP, move, keepInCircle, drawP, roundRect, tag, FONT, PR } from './engine.js';

const SURF = 92, PXM = 15.6;                        // 수면 y, 1 m = 15.6 px (30 m → y 560)
const DX = 330;                                     // 잠수부 x
const RS = 34;                                      // 수면에서 방울 반지름(px)
const ZC = { x: 712, y: 214, R: 88 }, ZK = 2.4;     // 확대 원
const RISE = 5;                                     // 올라가는 빠르기(m/s) — 30 m ≈ 6초
export const waterP = d => 1 + d / 10;              // 물속 압력(기압) — 대기압 1 기압 + 물 10 m마다 약 1 기압(화면에는 값만)
const bubR = d => RS * Math.sqrt(1 / waterP(d));    // 넓이 ∝ 부피(2D)
export const bubScale = d => 1 / waterP(d);         // 막대(수면 = 1)
const yOf = d => SURF + d * PXM;
const IN_N = 8;
const r1 = v => Math.round(v * 10) / 10;
export const WHY_CLAIM = { 1: 'count', 2: 'pressure', 3: 'size', 4: 'temp' };

export function createBubble(ctx) {
  const { sfx, $ } = ctx;
  const S = { depth: 30, zoom: false, risen: 0, startDepth: null, rise20: false, zoomRise: false, why: 0, whyTries: 0, whyOk: false };
  const R = { b: null, ghosts: [], pops: [], zp: [], bubT: 0, t: 0, last: null };
  const zr = () => (R.b ? bubR(R.b.d) : bubR(S.depth)) * ZK;

  function init() {
    R.zp = [];
    const z = zr();
    for (let i = 0; i < IN_N; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (z - 10); R.zp.push(makeP(ZC.x + Math.cos(a) * d, ZC.y + Math.sin(a) * d)); }
    renderPanel();
  }

  /* ───── 조작 ───── */
  function setDepth(d) {
    if (ctx.locked() || R.b) return;
    d = clamp(Math.round(d / 10) * 10, 10, 30);
    if (d === S.depth) return;
    S.depth = d; sfx.click((30 - d) / 20);
    ctx.mark(); renderPanel();
  }
  function launch() {
    if (ctx.locked()) return;
    if (R.b) { ctx.bubble('방울이 수면에 닿은 뒤 다시 내보내요', 'info'); return; }
    R.b = { d: S.depth, d0: S.depth, t: 0, ghostT: 0, zoomAll: S.zoom };
    S.startDepth = S.depth;
    sfx.blub();
    ctx.mark(); renderPanel();
  }
  function toggleZoom() {
    if (ctx.locked()) return;
    S.zoom = !S.zoom;
    if (!S.zoom && R.b) R.b.zoomAll = false;
    S.zoom ? sfx.on() : sfx.off();
    ctx.mark(); renderPanel();
  }
  function whyFacts() {
    // 시뮬레이터에서 본 것: 방울 속 입자 수 그대로, 입자 크기 그대로, 물 온도 그대로, 올라갈수록 물속 압력이 작아짐
    const seen = { count: false, size: false, temp: false, pressure: waterP(0) < waterP(S.startDepth ?? 30) };
    return Object.keys(WHY_CLAIM).find(k => seen[WHY_CLAIM[k]]);
  }
  function checkWhy() {
    if (ctx.locked() || S.whyOk || !S.risen || !S.why) return;
    S.whyTries++;
    const fb = $('#whyFb');
    if (String(S.why) === String(whyFacts())) { S.whyOk = true; fb.textContent = '✓ 맞아요!'; fb.className = 'fb good'; sfx.ding(); }
    else { fb.textContent = '확대 원 속 입자 수·크기와 물속 압력 표시를 다시 보세요'; fb.className = 'fb warn'; sfx.wrong(); ctx.shake($('#bWhy')); }
    ctx.mark(); renderPanel();
  }

  /* ───── 반복 ───── */
  function step(dt) {
    R.t += dt;
    const b = R.b;
    if (b) {
      b.t += dt;
      b.d = Math.max(0, b.d - RISE * dt);
      b.ghostT += dt;
      if (b.ghostT >= 1) { b.ghostT -= 1; R.ghosts.push({ x: DX + 40 + Math.sin(b.t * 3) * 8, y: yOf(b.d), r: bubR(b.d), t: 0 }); }
      R.bubT += dt;
      if (R.bubT > 0.55) { R.bubT = 0; sfx.blubSoft(); }
      if (Math.floor(b.t * 6) !== Math.floor((b.t - dt) * 6)) { renderPanel(); }
      if (b.d <= 0) {
        R.pops.push({ x: DX + 40 + Math.sin(b.t * 3) * 8, t: 0, r: bubR(0) });
        S.risen++;
        if (b.d0 >= 20) S.rise20 = true;
        if (b.zoomAll && S.zoom) S.zoomRise = true;
        R.last = b.d0; R.b = null;
        sfx.pop();
        ctx.bubble(`퐁! ${b.d0} m에서 출발한 방울이 수면에 닿았어요`, 'ok', 2600);
        ctx.mark(); renderPanel();
      }
      ctx.mark();
    }
    for (const gh of R.ghosts) gh.t += dt;
    R.ghosts = R.ghosts.filter(gh => gh.t < 3);
    for (const p of R.pops) p.t += dt;
    R.pops = R.pops.filter(p => p.t < 0.8);
    if (S.zoom) {
      const z = zr();
      for (const p of R.zp) { move(p, dt); keepInCircle(p, ZC.x, ZC.y, z - 2, PR); }
    }
  }

  /* ───── 그리기 ───── */
  function draw(g, low) {
    const dpr = ctx.dpr();
    // 하늘
    const sky = g.createLinearGradient(0, -200, 0, SURF);
    sky.addColorStop(0, '#bfe3ff'); sky.addColorStop(1, '#e8f6ff');
    g.fillStyle = low ? '#d6eeff' : sky; g.fillRect(-600, -600, W + 1200, SURF + 600);
    // 바다(깊을수록 진함)
    const sea = g.createLinearGradient(0, SURF, 0, 620);
    sea.addColorStop(0, '#5ec2e8'); sea.addColorStop(0.5, '#1f7fbf'); sea.addColorStop(1, '#0b3f73');
    g.fillStyle = low ? '#2f8fcc' : sea; g.fillRect(-600, SURF, W + 1200, 1200);
    g.fillStyle = '#c8a96a'; g.beginPath(); g.moveTo(-600, 600); g.quadraticCurveTo(300, 578, W + 600, 596); g.lineTo(W + 600, 1200); g.lineTo(-600, 1200); g.fill();
    // 수면 물결
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath();
    for (let x = -600; x <= W + 600; x += 12) { const y = SURF + Math.sin(x * 0.04 + R.t * 2) * 3; x === -600 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
    if (!low) { g.globalAlpha = 0.09; g.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(80 + i * 170, SURF); g.lineTo(140 + i * 170, SURF); g.lineTo(60 + i * 170 + 120, 600); g.lineTo(i * 170, 600); g.fill(); } g.globalAlpha = 1; }
    // 깊이 눈금
    g.fillStyle = 'rgba(255,255,255,.9)'; roundRect(g, 18, SURF - 14, 78, 30 * PXM + 28, 10); g.fill();
    g.strokeStyle = '#0f3b66'; g.fillStyle = '#0f3b66'; g.lineWidth = 2; g.font = `800 15px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.beginPath(); g.moveTo(84, SURF); g.lineTo(84, yOf(30)); g.stroke();
    for (let d = 0; d <= 30; d += 5) { const y = yOf(d), big = d % 10 === 0; g.beginPath(); g.moveTo(84, y); g.lineTo(big ? 72 : 78, y); g.stroke(); if (big) g.fillText(`${d} m`, 68, y); }
    tag(g, 57, SURF - 34, '깊이', { fs: 14, w: 800, border: '#0f3b66' });
    // 잠수부
    drawDiver(g, DX, yOf(S.depth), low);
    // 방울 잔상
    for (const gh of R.ghosts) { g.globalAlpha = 0.45 * (1 - gh.t / 3); bubbleShape(g, gh.x, gh.y, gh.r, true); }
    g.globalAlpha = 1;
    // 올라가는 방울
    const b = R.b;
    let bx = 0, by = 0;
    if (b) {
      bx = DX + 40 + Math.sin(b.t * 3) * 8; by = yOf(b.d);
      bubbleShape(g, bx, by, bubR(b.d), false);
      tag(g, bx + bubR(b.d) + 16, by, `물속 압력 약 ${r1(waterP(b.d)).toFixed(1)} 기압`, { fs: 14, w: 800, align: 'left', border: '#0369a1' });
    } else if (!ctx.locked()) {
      tag(g, DX + 60, yOf(S.depth) - 44, `여기서 물속 압력 약 ${waterP(S.depth).toFixed(1)} 기압`, { fs: 14, w: 700, align: 'left', border: '#0369a1' });
    }
    for (const p of R.pops) { const k = p.t / 0.8; g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, SURF, p.r * (0.6 + k * 1.6), 6 + k * 6, 0, 0, 6.283); g.stroke(); }
    // 확대 원
    if (S.zoom) {
      const z = zr();
      if (b) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(bx, by); g.lineTo(ZC.x - ZC.R * 0.7, ZC.y + ZC.R * 0.7); g.stroke(); g.setLineDash([]); }
      g.save();
      if (!low) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; }
      g.fillStyle = '#0c4a7a'; g.beginPath(); g.arc(ZC.x, ZC.y, ZC.R, 0, 6.283); g.fill();
      g.restore();
      g.fillStyle = 'rgba(224,247,255,.92)'; g.beginPath(); g.arc(ZC.x, ZC.y, z, 0, 6.283); g.fill();
      g.strokeStyle = '#e0f2fe'; g.lineWidth = 3; g.beginPath(); g.arc(ZC.x, ZC.y, z, 0, 6.283); g.stroke();
      for (const p of R.zp) drawP(g, p, dpr, low);
      g.strokeStyle = '#f8fafc'; g.lineWidth = 5; g.beginPath(); g.arc(ZC.x, ZC.y, ZC.R, 0, 6.283); g.stroke();
      tag(g, ZC.x, ZC.y - ZC.R - 18, '🔍 방울 속', { fs: 14, w: 800, border: '#0369a1' });
      tag(g, ZC.x, ZC.y + ZC.R + 18, `입자 ${IN_N}개 그대로 · 크기 그대로`, { fs: 14, w: 800, bg: '#ecfeff', border: '#0f9e94', ink: '#115e59' });
      if (!b) tag(g, ZC.x, ZC.y + ZC.R + 48, `(지금은 ${S.depth} m 방울 크기)`, { fs: 13, border: '#94a3b8' });
    }
  }
  function bubbleShape(g, x, y, r, ghost) {
    g.fillStyle = ghost ? 'rgba(255,255,255,.35)' : 'rgba(230,248,255,.55)';
    g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = ghost ? 1.5 : 2.5; g.stroke();
    if (!ghost) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.2, 0, 6.283); g.fill(); }
  }
  function drawDiver(g, x, y, low) {
    g.save(); g.translate(x, y);
    g.fillStyle = '#0f172a';
    g.save(); g.rotate(-0.12);
    roundRect(g, -110, -16, 110, 32, 16); g.fill();                      // 몸
    g.fillStyle = '#facc15'; roundRect(g, -92, -30, 70, 16, 8); g.fill();  // 공기통
    g.fillStyle = '#0f172a';
    g.beginPath(); g.moveTo(-108, -6); g.lineTo(-170, -26); g.lineTo(-176, -6); g.lineTo(-108, 10); g.fill();   // 다리·오리발
    g.fillStyle = '#1e293b'; g.beginPath(); g.moveTo(-176, -30); g.lineTo(-196, -40); g.lineTo(-196, 4); g.lineTo(-176, -2); g.fill();
    g.restore();
    g.fillStyle = '#0f172a'; g.beginPath(); g.arc(12, -8, 17, 0, 6.283); g.fill();   // 머리
    g.fillStyle = low ? '#7dd3fc' : '#93e1ff'; roundRect(g, 14, -18, 16, 13, 4); g.fill();    // 물안경
    g.fillStyle = '#334155'; g.fillRect(26, 0, 10, 6);                    // 호흡기
    g.restore();
  }

  function pointer() { return null; }
  function cursorAt() { return ''; }

  /* ───── 패널 ───── */
  function renderPanel() {
    const rng = $('#bDepthR');
    rng.value = String(S.depth); rng.disabled = !!R.b;
    rng.style.setProperty('--fill', `${(S.depth - 10) / 20 * 100}%`);
    $('#bDepth').textContent = `${S.depth} m`;
    const d = R.b ? R.b.d : S.depth;
    $('#bP').textContent = `약 ${r1(waterP(d)).toFixed(1)} 기압`;
    $('#bWhere').textContent = R.b ? `(방울 있는 곳 ${d.toFixed(0)} m)` : '(잠수부 깊이)';
    $('#bBar').style.width = `${bubScale(d) * 100}%`;
    $('#bGo').disabled = !!R.b;
    $('#bZoom').setAttribute('aria-pressed', String(S.zoom));
    $('#bZoom').textContent = S.zoom ? '🔍 방울 속 보기 켜짐' : '🔍 방울 속 보기';
    $('#bMsg').textContent = R.b ? '올라가는 동안 방울 크기와 물속 압력을 지켜봐요.' : S.risen ? `수면까지 올린 방울 ${S.risen}개` : '방울을 내보내고 수면까지 올라가는 동안 크기를 지켜봐요.';
    const open = S.risen > 0 && !S.whyOk;
    document.querySelectorAll('#bWhy .chip').forEach(c => { c.setAttribute('aria-pressed', String(String(S.why) === c.dataset.v)); c.disabled = !open; });
    $('#whyCheck').disabled = !open || !S.why;
    $('#whyLock').hidden = S.risen > 0;
    if (S.whyOk) { $('#whyFb').textContent = '✓ 맞아요!'; $('#whyFb').className = 'fb good'; }
  }
  function wire() {
    $('#bDepthR').addEventListener('input', ctx.guard(e => setDepth(+e.target.value)));
    $('#bGo').addEventListener('click', ctx.guard(launch));
    $('#bZoom').addEventListener('click', ctx.guard(toggleZoom));
    document.querySelectorAll('#bWhy .chip').forEach(c => c.addEventListener('click', ctx.guard(() => {
      if (S.whyOk || !S.risen) return;
      S.why = +c.dataset.v; $('#whyFb').textContent = ''; sfx.tok(); ctx.mark(); renderPanel();
    })));
    $('#whyCheck').addEventListener('click', ctx.guard(checkWhy));
  }
  function onKey(e) {
    if (e.target.closest('input, select')) return;
    if ((e.key === ' ' || e.code === 'Space') && !e.repeat && !e.target.closest('button')) { e.preventDefault(); launch(); }
  }
  function bridge() {
    return { startDepth: S.startDepth, bubbleDepth: R.b ? r1(R.b.d) : null, waterPressure: r1(waterP(R.b ? R.b.d : S.depth)),
      bubblesRisen: S.risen, zoomOn: S.zoom, whyAnswer: S.why || 0, whyTries: S.whyTries };
  }
  const snapshot = () => JSON.parse(JSON.stringify(S));
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    S.depth = clamp(Math.round((+d.depth || 30) / 10) * 10, 10, 30);
  }
  const pts = { diver: () => ({ x: DX, y: yOf(S.depth) }), zoom: () => ({ x: ZC.x, y: ZC.y }) };
  return { S, R, init, wire, step, draw, pointer, cursorAt, renderPanel, onKey, bridge, snapshot, restore, pts,
    rising: () => !!R.b, onLock() {} };
}
