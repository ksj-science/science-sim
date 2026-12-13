// ① 주사기 디지털 탐구 — 주사기 + 무선 기체 압력 센서 + 센서 분석 앱(실시간 값·그래프), 모둠 공유, 정리하기
import { W, rand, clamp, makeP, move, keepInBox, drawP, roundRect, tag, arrow, plot, FONT, easeIO } from './engine.js';

export const TARGETS = [20, 18, 16, 14, 12, 10];
const X0 = 220, K = 22, CY = 150, BR = 34, ROD = 160, GAP = 36;   // 0 mL 위치, 1 mL 길이(px), 주사기 중심선, 안쪽 반지름
const P0 = 101.3, V0 = 20, VMIN = 10;
const r1 = v => Math.round(v * 10) / 10;
/** 센서 값(kPa) — 온도 일정·잡음 없음(구현 내부용, 화면에 식은 쓰지 않음) */
export const sensorP = v => r1(P0 * V0 / v);
/** 가상 모둠 2·3·4 자료(같은 6개 부피, 미리 고정) */
export const GROUP_DATA = [
  TARGETS.map(v => ({ v, p: sensorP(v) })),
  TARGETS.map(v => ({ v, p: r1(sensorP(v) * 0.99 + 0.3) })),
  TARGETS.map(v => ({ v, p: r1(sensorP(v) * 1.01 - 0.4) })),
  TARGETS.map(v => ({ v, p: r1(sensorP(v) * 0.98 + 1.2) })),
];
const AX = { x0: 90, x1: 220, y0: 0, y1: 22, xt: [100, 120, 140, 160, 180, 200, 220], yt: [0, 4, 8, 12, 16, 20], xl: '압력(kPa)', yl: '부피(mL)' };
const TAB = { x: 30, y: 292, w: 820, h: 312 };
const GBOX = { x: 376, y: 374, w: 436, h: 168 };

export function createSyringe(ctx) {
  const { sfx, $ } = ctx;
  const S = { connected: false, V: 20, records: [], curveKey: null, graphFull: false, graphShown: false,
    shared: false, shareAnswer: [], shareTries: 0, shareOk: false, rel: { up: '', down: '' }, relTries: 0, relOk: false };
  const R = { gap: GAP, conn: 0, pShow: null, pFrom: 0, pTo: 0, pT: 1, drag: null, curveT: 1, parts: [], warnT: 0, led: 0 };
  const recKey = () => S.records.map(r => r.v + ':' + r.p).sort().join(',');
  const hasAll = () => TARGETS.every(v => S.records.some(r => r.v === v));
  const recCount = () => TARGETS.filter(v => S.records.some(r => r.v === v)).length;
  const measuring = () => R.pT < 1 || R.conn > 0;
  const rubberX = () => R.gap + X0 + S.V * K;
  const handleX = () => rubberX() + ROD;

  function init() {
    R.gap = S.connected ? 0 : GAP;
    R.pShow = S.connected ? sensorP(S.V) : null; R.pT = 1;
    R.curveT = 1;
    R.parts = [];
    for (let i = 0; i < 12; i++) R.parts.push(makeP(rand(R.gap + X0 + 8, rubberX() - 8), rand(CY - BR + 8, CY + BR - 8)));
    renderPanel();
  }

  /* ───── 조작 ───── */
  function connect() {
    if (ctx.locked() || S.connected || R.conn > 0) return;
    if (S.V !== 20) { ctx.bubble('피스톤을 20 mL에 맞춘 뒤 연결해요', 'warn'); sfx.wrong(); return; }
    R.conn = 0.001; sfx.slide();
    renderPanel();
  }
  function setV(v, fromDrag = false) {
    if (ctx.locked()) return;
    if (v < VMIN) {
      if (performance.now() - R.warnT > 900) { R.warnT = performance.now(); ctx.bubble('더 누르면 주사기가 위험해요 (10 mL까지만)', 'warn'); sfx.thud(); }
      v = VMIN;
    }
    if (v > 20) { if (!fromDrag) { ctx.bubble('20 mL보다 더 당기지 않아요', 'info'); sfx.tok(); } v = 20; }
    if (v === S.V) return;
    S.V = v;
    sfx.click((20 - v) / 10);
    if (S.connected) { R.pFrom = R.pShow ?? sensorP(v); R.pTo = sensorP(v); R.pT = 0; }
    ctx.mark(); renderPanel();
  }
  function record() {
    if (ctx.locked()) return;
    if (!S.connected) { ctx.bubble('먼저 센서를 연결해요', 'warn'); sfx.wrong(); return; }
    if (measuring()) return;
    const p = sensorP(S.V), had = S.records.findIndex(r => r.v === S.V);
    if (had >= 0) S.records[had] = { v: S.V, p }; else S.records.push({ v: S.V, p });
    S.records.sort((a, b) => b.v - a.v);
    sfx.beep();
    const extra = !TARGETS.includes(S.V);
    ctx.bubble(`${S.V.toFixed(1)} mL · ${p.toFixed(1)} kPa ${had >= 0 ? '다시 기록' : '기록'}${extra ? ' (추가)' : ''} · ${recCount()}/6`, 'ok', 2600);
    ctx.mark(); renderPanel();
  }
  function showGraph() {
    if (ctx.locked() || S.records.length < 3) return;
    S.curveKey = recKey(); S.graphShown = true; R.curveT = 0;
    if (hasAll()) S.graphFull = true;
    sfx.swish();
    ctx.mark(); renderPanel();
  }

  /* ───── 모둠 공유 ───── */
  const modal = () => $('#shareModal');
  function openShare() {
    if (ctx.locked() || !S.graphFull) return;
    S.shared = true;
    modal().hidden = false;
    modal().querySelectorAll('input[type=checkbox]').forEach(c => { c.checked = S.shareAnswer.includes(+c.value); c.disabled = S.shareOk; });
    drawShare();
    sfx.whoosh();
    $('#shFb').textContent = S.shareOk ? '✓ 공통점을 잘 찾았어요' : ''; $('#shFb').className = 'fb' + (S.shareOk ? ' good' : '');
    updShareBtn();
    ctx.mark();
    setTimeout(() => { const c = modal().querySelector('input'); c && c.focus({ preventScroll: true }); }, 50);
  }
  function closeShare() { if (modal().hidden) return; modal().hidden = true; sfx.softLow(); ctx.mark(); }
  function myData() { return TARGETS.map(v => S.records.find(r => r.v === v)).filter(Boolean); }
  function drawShare() {
    modal().querySelectorAll('canvas[data-g]').forEach(cv => {
      const i = +cv.dataset.g, d = i === 0 ? myData() : GROUP_DATA[i];
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = 300 * dpr; cv.height = 170 * dpr;
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 300, 170);
      const col = ['#dc2626', '#2563eb', '#16a34a', '#9333ea'][i];
      plot(g, { x: 44, y: 22, w: 240, h: 112 }, AX, [{ pts: d.map(r => ({ x: r.p, y: r.v })), color: col, curve: 1, lw: 2.5, r: 3.5 }], { fs: 12, ylPad: 34 });
      const cap = cv.parentElement.querySelector('figcaption');
      cap.innerHTML = `${['내 모둠', '모둠 2', '모둠 3', '모둠 4'][i]}<small>${d.map(r => r.p.toFixed(1)).join(' · ')}</small>`;
    });
  }
  /** 화면에서 확인되는 사실(네 그래프 모두) — 보기마다 참/거짓을 자료로 따짐 */
  function shareFacts() {
    const sets = [myData(), ...GROUP_DATA.slice(1)];
    const incr = d => d.every((r, i) => i === 0 || r.p > d[i - 1].p);           // 부피 큰 순 → 압력 증가
    const sameAll = sets.every(d => d.every((r, i) => r.p === sets[0][i].p));
    const straight = d => {                                                    // 양 끝을 잇는 직선에서 벗어난 정도
      const a = d[0], b = d[d.length - 1];
      return d.every(r => Math.abs(a.v + (b.v - a.v) * (r.p - a.p) / (b.p - a.p) - r.v) < 0.3);
    };
    const down = d => incr(d) && d[d.length - 1].v < d[0].v;
    return { 1: sets.every(incr), 2: sameAll, 3: sets.every(straight), 4: sets.every(d => down(d) && !straight(d)) };
  }
  function checkShare() {
    if (ctx.locked() || S.shareOk) return;
    const f = shareFacts(), pick = new Set(S.shareAnswer);
    const ok = [1, 2, 3, 4].every(k => !!f[k] === pick.has(k));
    S.shareTries++;
    const fb = $('#shFb');
    if (ok) {
      S.shareOk = true; fb.textContent = '✓ 네 모둠 그래프의 공통점을 잘 찾았어요'; fb.className = 'fb good'; sfx.ding();
      modal().querySelectorAll('input[type=checkbox]').forEach(c => { c.disabled = true; });
      setTimeout(closeShare, 1400);
    } else { fb.textContent = '다른 모둠 그래프와 내 기록표를 다시 보세요'; fb.className = 'fb warn'; sfx.wrong(); ctx.shake($('.shq')); }
    updShareBtn(); ctx.mark();
  }
  function updShareBtn() { $('#shCheck').disabled = S.shareOk || !S.shareAnswer.length; }

  /* ───── 정리하기 ───── */
  function relFacts() {
    const d = [...S.records].sort((a, b) => a.p - b.p);
    const lo = d[0], hi = d[d.length - 1];
    const dir = hi.v < lo.v ? 'down' : hi.v > lo.v ? 'up' : 'same';            // 압력이 커질 때 부피 변화
    return { up: dir, down: dir === 'down' ? 'up' : dir === 'up' ? 'down' : 'same' };
  }
  function checkRel() {
    if (ctx.locked() || S.relOk || !hasAll()) return;
    const f = relFacts(); S.relTries++;
    const fb = $('#relFb');
    if (S.rel.up === f.up && S.rel.down === f.down) {
      S.relOk = true; fb.textContent = '✓ 맞아요!'; fb.className = 'fb good'; sfx.ding(); drawBoyle();
    } else { fb.textContent = '기록표에서 압력이 커질 때 부피가 어떻게 되었는지 다시 보세요'; fb.className = 'fb warn'; sfx.wrong(); ctx.shake($('#aRel')); }
    ctx.mark(); renderPanel();
  }
  function drawBoyle() {
    const cv = $('#boyleCv'), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = 210 * dpr; cv.height = 130 * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 210, 130);
    const curve = []; for (let p = 0.9; p <= 4.81; p += 0.1) curve.push({ x: p, y: 60 / p });
    plot(g, { x: 34, y: 18, w: 160, h: 84 }, { x0: 0, x1: 5, y0: 0, y1: 60, xt: [0, 1, 2, 3, 4, 5], yt: [0, 15, 30, 45, 60], xl: '압력(기압)', yl: '부피(mL)' },
      [{ pts: curve, color: '#dc2626', curve: 1, lw: 2.2, r: 0 }, { pts: [{ x: 1, y: 60 }, { x: 2, y: 30 }, { x: 4, y: 15 }], color: '#dc2626', dash: true, r: 4 }], { fs: 11, ylPad: 28 });
  }

  /* ───── 반복 ───── */
  function step(dt) {
    if (R.conn > 0) {
      R.conn += dt / 0.45;
      R.gap = GAP * (1 - easeIO(Math.min(1, R.conn)));
      if (R.conn >= 1) {
        R.conn = 0; R.gap = 0; S.connected = true; R.pShow = sensorP(S.V); R.pT = 1; R.led = 1;
        sfx.snap(); ctx.bubble(`센서 연결! 압력 ${sensorP(S.V).toFixed(1)} kPa`, 'ok', 2400);
        ctx.mark(); renderPanel();
      }
    }
    if (R.pT < 1) {
      R.pT = Math.min(1, R.pT + dt / 0.5);
      R.pShow = R.pFrom + (R.pTo - R.pFrom) * easeIO(R.pT);
      if (R.pT >= 1) { R.pShow = R.pTo; renderPanel(); }
    }
    if (R.curveT < 1) R.curveT = Math.min(1, R.curveT + dt);
    R.led = Math.max(0, R.led - dt);
    if (ctx.particlesOn()) {
      const box = { x0: R.gap + X0, x1: rubberX(), y0: CY - BR, y1: CY + BR };
      for (const p of R.parts) { move(p, dt); keepInBox(p, box, 4); }
    }
  }

  /* ───── 그리기 ───── */
  function draw(g, low) {
    const dpr = ctx.dpr();
    // 책상
    g.fillStyle = '#e9eef5'; g.fillRect(-600, -600, W + 1200, 1800);
    const desk = g.createLinearGradient(0, 220, 0, 290);
    desk.addColorStop(0, '#e6d3b3'); desk.addColorStop(1, '#d6be96');
    g.fillStyle = low ? '#e0caa6' : desk; g.fillRect(-600, 222, W + 1200, 66);
    g.fillStyle = '#c7ab7e'; g.fillRect(-600, 222, W + 1200, 3);
    // 센서 상자
    g.save();
    if (!low) { g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 10; g.shadowOffsetY = 4; }
    g.fillStyle = '#1e3a5f'; roundRect(g, 34, 104, 120, 96, 14); g.fill();
    g.restore();
    g.fillStyle = '#29507f'; roundRect(g, 42, 112, 104, 46, 9); g.fill();
    g.fillStyle = '#fff'; g.font = `800 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('기체 압력', 94, 127); g.fillText('센서', 94, 146);
    const on = S.connected;
    g.fillStyle = on ? (R.led > 0 && Math.floor(R.led * 8) % 2 ? '#93c5fd' : '#3b82f6') : '#64748b';
    g.beginPath(); g.arc(60, 180, 7, 0, 6.283); g.fill();
    if (on && !low) { g.fillStyle = 'rgba(59,130,246,.35)'; g.beginPath(); g.arc(60, 180, 12, 0, 6.283); g.fill(); }
    g.fillStyle = '#cbd5e1'; g.font = `700 13px ${FONT}`; g.textAlign = 'left'; g.fillText(on ? '무선 연결됨' : '연결 전', 74, 181);
    // 센서 쪽 짧은 관(연결구)
    g.fillStyle = '#94a3b8'; g.fillRect(154, CY - 9, 36, 18);
    g.fillStyle = '#475569'; g.fillRect(186, CY - 12, 8, 24);
    // 주사기(연결 전에는 오른쪽으로 떨어져 있음)
    const ox = R.gap, bx0 = ox + X0, bx1 = ox + X0 + 20 * K + 24, rx = rubberX();
    // 노즐
    g.fillStyle = 'rgba(203,225,245,.9)'; g.fillRect(ox + 192, CY - 8, X0 - 192, 16);
    g.strokeStyle = '#7b9cc0'; g.lineWidth = 1.5; g.strokeRect(ox + 192, CY - 8, X0 - 192, 16);
    // 주사기 몸통 속 공기
    g.fillStyle = 'rgba(186,225,255,.75)'; g.fillRect(bx0, CY - BR, rx - bx0, BR * 2);
    if (ctx.particlesOn()) {
      g.save(); g.beginPath(); g.rect(bx0, CY - BR, rx - bx0, BR * 2); g.clip();
      for (const p of R.parts) drawP(g, p, dpr, low, 4);
      g.restore();
    }
    // 피스톤 고무·막대·손잡이
    g.fillStyle = '#cbd5e1'; g.fillRect(rx + 14, CY - 6, ROD - 14, 12);
    g.fillStyle = '#334155'; roundRect(g, rx, CY - BR, 14, BR * 2, 3); g.fill();
    g.fillStyle = '#1f2937'; g.fillRect(rx + 2, CY - BR, 3, BR * 2);
    const hx = handleX();
    const hg = g.createLinearGradient(hx, 0, hx + 18, 0); hg.addColorStop(0, '#60a5fa'); hg.addColorStop(1, '#1d4ed8');
    g.fillStyle = low ? '#3b82f6' : hg; roundRect(g, hx, CY - 46, 18, 92, 6); g.fill();
    if (R.drag) { g.strokeStyle = '#f59e0b'; g.lineWidth = 3; roundRect(g, hx - 3, CY - 49, 24, 98, 8); g.stroke(); }
    // 몸통 유리
    g.strokeStyle = '#6b8db5'; g.lineWidth = 2.5; g.strokeRect(bx0, CY - BR - 3, bx1 - bx0, BR * 2 + 6);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(bx0, CY - BR - 3, bx1 - bx0, 9);
    g.fillStyle = '#9fb5cf'; roundRect(g, bx1 - 6, CY - BR - 18, 10, BR * 2 + 36, 4); g.fill();
    // 눈금(1 mL 가는 눈금, 2 mL 굵은 눈금과 숫자)
    g.strokeStyle = '#1e3a5f'; g.fillStyle = '#1e3a5f'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.font = `700 14px ${FONT}`;
    for (let v = 0; v <= 20; v++) {
      const x = bx0 + v * K, big = v % 2 === 0;
      g.lineWidth = big ? 2 : 1;
      g.beginPath(); g.moveTo(x, CY - BR - 3); g.lineTo(x, CY - BR + (big ? 14 : 8)); g.stroke();
      if (big) g.fillText(String(v), x, CY - BR - 6);
    }
    g.textAlign = 'left'; g.fillText('mL', bx1 + 10, CY - BR - 6);
    // 지금 부피 표시선
    g.strokeStyle = '#f59e0b'; g.lineWidth = 2; g.setLineDash([4, 3]);
    g.beginPath(); g.moveTo(rx, CY - BR - 3); g.lineTo(rx, CY + BR + 18); g.stroke(); g.setLineDash([]);
    tag(g, rx, CY + BR + 30, `${S.V.toFixed(1)} mL`, { fs: 15, w: 800, bg: '#fff7e6', border: '#f59e0b', ink: '#92400e' });
    // 끌기 안내 화살표
    if (!ctx.locked() && !R.drag && S.connected && !hasAll()) { arrow(g, hx - 12, CY + 64, hx - 54, CY + 64, '#7c3aed', 3); }
    if (!S.connected) tag(g, ox + 200, 70, S.V === 20 ? '[🔌 센서 연결]을 눌러 연결해요' : '피스톤을 20 mL에 맞춘 뒤 연결해요', { fs: 14, bg: '#eef2ff', border: '#818cf8', ink: '#3730a3', align: 'left' });
    if (R.gap > 0.5 && !S.connected) { g.fillStyle = '#64748b'; g.font = `700 13px ${FONT}`; g.textAlign = 'center'; g.fillText('↔ 떨어져 있음', 196 + R.gap / 2, CY + 44); }

    // ── 센서 분석 앱(태블릿) ──
    g.save();
    if (!low) { g.shadowColor = 'rgba(15,23,42,.3)'; g.shadowBlur = 16; g.shadowOffsetY = 6; }
    g.fillStyle = '#111827'; roundRect(g, TAB.x, TAB.y, TAB.w, TAB.h, 22); g.fill();
    g.restore();
    g.fillStyle = '#f8fafc'; roundRect(g, TAB.x + 14, TAB.y + 14, TAB.w - 28, TAB.h - 28, 10); g.fill();
    g.fillStyle = '#1e3a8a'; roundRect(g, TAB.x + 14, TAB.y + 14, TAB.w - 28, 28, 10); g.fill(); g.fillRect(TAB.x + 14, TAB.y + 30, TAB.w - 28, 12);
    g.fillStyle = '#fff'; g.font = `800 14px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('📱 센서 분석 앱', TAB.x + 28, TAB.y + 28);
    g.textAlign = 'right'; g.fillText(S.connected ? '● 측정 중' : '○ 센서 기다리는 중', TAB.x + TAB.w - 28, TAB.y + 28);
    // 실시간 값
    const lx = TAB.x + 34;
    g.textAlign = 'left'; g.fillStyle = '#475569'; g.font = `700 15px ${FONT}`;
    g.fillText('부피', lx, TAB.y + 70);
    g.fillStyle = '#0f172a'; g.font = `800 30px ${FONT}`; g.fillText(`${S.V.toFixed(1)} mL`, lx, TAB.y + 102);
    g.fillStyle = '#475569'; g.font = `700 15px ${FONT}`; g.fillText('압력', lx, TAB.y + 144);
    g.fillStyle = S.connected ? '#b91c1c' : '#94a3b8'; g.font = `800 30px ${FONT}`;
    g.fillText(S.connected && R.pShow != null ? `${R.pShow.toFixed(1)} kPa` : '— kPa', lx, TAB.y + 176);
    g.font = `700 14px ${FONT}`;
    if (S.connected && R.pT < 1) { g.fillStyle = '#b45309'; g.fillText('측정 중… 값이 멈추면 기록', lx, TAB.y + 210); }
    else if (S.connected) { g.fillStyle = '#15803d'; g.fillText('값이 멈췄어요 — 기록할 수 있어요', lx, TAB.y + 210); }
    else { g.fillStyle = '#64748b'; g.fillText('센서를 연결하면 값이 보여요', lx, TAB.y + 210); }
    g.fillStyle = '#64748b'; g.font = `600 13px ${FONT}`;
    g.fillText(`기록 ${recCount()}/6 (20·18·16·14·12·10 mL)`, lx, TAB.y + 240);
    if (S.records.some(r => !TARGETS.includes(r.v))) g.fillText(`+ 추가 기록 ${S.records.filter(r => !TARGETS.includes(r.v)).length}개`, lx, TAB.y + 260);
    // 그래프
    const show = S.curveKey && S.curveKey === recKey();
    const pts = S.records.map(r => ({ x: r.p, y: r.v }));
    plot(g, GBOX, AX, [{ pts, color: '#dc2626', curve: show ? R.curveT : 0, lw: 3, r: 5.5 }], { fs: 13, ylPad: 34 });
    if (S.connected && R.pShow != null) {     // 지금 값(속 빈 점)
      const px = GBOX.x + (R.pShow - AX.x0) / (AX.x1 - AX.x0) * GBOX.w, py = GBOX.y + GBOX.h - S.V / AX.y1 * GBOX.h;
      g.strokeStyle = '#f59e0b'; g.lineWidth = 2.5; g.beginPath(); g.arc(px, py, 8, 0, 6.283); g.stroke();
    }
    g.fillStyle = '#334155'; g.font = `800 14px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'bottom';
    g.fillText('압력 - 부피 그래프', GBOX.x + GBOX.w / 2, GBOX.y - 6);
    g.font = `600 12.5px ${FONT}`; g.fillStyle = '#64748b'; g.textAlign = 'right';
    g.fillText('● 기록한 값  ○ 지금 값', GBOX.x + GBOX.w, GBOX.y - 6);
  }

  /* ───── 포인터 ───── */
  const onHandle = (x, y) => (x > handleX() - 26 && x < handleX() + 40 && Math.abs(y - CY) < 56) || (x > rubberX() && x < handleX() && Math.abs(y - CY) < 14);
  const onSensor = (x, y) => x > 30 && x < 196 && y > 100 && y < 204;
  function pointer(type, x, y) {
    if (type === 'down') {
      if (onHandle(x, y)) { R.drag = { x0: x, v0: S.V }; sfx.tok(); return 'grab'; }
      if (onSensor(x, y) && !S.connected) { connect(); return 'none'; }
      return null;
    }
    if (type === 'move' && R.drag) {
      const raw = R.drag.v0 + (x - R.drag.x0) / K;
      setV(Math.round(clamp(raw, VMIN - 1, 20)), true);
      return;
    }
    if (type === 'up' && R.drag) { R.drag = null; ctx.mark(); }
  }
  function cursorAt(x, y) { if (onHandle(x, y)) return 'ew-resize'; if (onSensor(x, y) && !S.connected) return 'pointer'; return ''; }

  /* ───── 패널 ───── */
  function renderPanel() {
    $('#aConnect').disabled = S.connected || R.conn > 0;
    $('#aConnect').textContent = S.connected ? '✓ 센서 연결됨' : '🔌 센서 연결';
    $('#aPush').disabled = S.V <= VMIN && S.connected;
    $('#aPull').disabled = S.V >= 20;
    const rb = $('#aRecord');
    rb.disabled = !S.connected || measuring();
    rb.textContent = S.connected && R.pT < 1 ? '⏳ 측정 중…' : '📝 기록';
    const cells = $('#aTable').querySelectorAll('tr.pv td'), hd = $('#aTable').querySelectorAll('tr:first-child td');
    TARGETS.forEach((v, i) => {
      const r = S.records.find(q => q.v === v);
      cells[i].textContent = r ? r.p.toFixed(1) : '—';
      cells[i].classList.toggle('on', !!r);
      const cur = S.V === v;
      cells[i].classList.toggle('cur', cur); hd[i].classList.toggle('cur', cur);
    });
    const ex = S.records.filter(r => !TARGETS.includes(r.v));
    $('#aExtra').innerHTML = ex.length ? `추가: ${ex.map(r => `${r.v} mL ${r.p.toFixed(1)} kPa`).join(' · ')}` : '20 → 18 → 16 → 14 → 12 → 10 mL로 천천히 누르며 기록해요.';
    $('#aGraph').disabled = S.records.length < 3;
    $('#aShare').disabled = !S.graphFull;
    $('#aShare').classList.toggle('primary', S.graphFull && !S.shareOk);
    $('#aGraph').classList.toggle('primary', S.records.length >= 3 && !(S.curveKey && S.curveKey === recKey()));
    $('#aGraphNote').textContent = S.records.length < 3 ? '기록이 3개 이상이면 그래프를 볼 수 있어요.'
      : !S.graphFull ? (hasAll() ? '6개를 모두 기록했어요. [그래프 보기]로 다시 그려요.' : '6개 부피를 모두 기록한 뒤 그래프를 다시 그리면 공유할 수 있어요.')
      : S.shareOk ? '모둠 공유 완료 · 창을 다시 열어 볼 수 있어요.' : '그래프를 모둠 공유 플랫폼에 올려 비교해요.';
    $('#relUp').value = S.rel.up; $('#relDown').value = S.rel.down;
    $('#relUp').disabled = $('#relDown').disabled = S.relOk || !hasAll();
    $('#relCheck').disabled = S.relOk || !hasAll() || !S.rel.up || !S.rel.down;
    if (!hasAll() && !S.relOk) { $('#relFb').textContent = '6개 부피를 모두 기록한 뒤 골라요'; $('#relFb').className = 'fb'; }
    else if (S.relOk) { $('#relFb').textContent = '✓ 맞아요!'; $('#relFb').className = 'fb good'; }
    else if ($('#relFb').textContent === '6개 부피를 모두 기록한 뒤 골라요') $('#relFb').textContent = '';
    $('#aRel').classList.toggle('done', S.relOk);
    if (S.relOk) {
      const lb = v => ({ up: '커지', down: '작아지', same: '변하지 않' }[v] || '');
      $('#relDone').innerHTML = `✓ 온도가 일정할 때 압력이 커지면 부피는 <b>${lb(S.rel.up)}고</b>, 압력이 작아지면 부피는 <b>${lb(S.rel.down)}다</b>.`;
    }
    const bo = $('#aBoyle'); if (bo.hidden === S.relOk) { bo.hidden = !S.relOk; if (S.relOk) drawBoyle(); }
  }
  function wire() {
    $('#aConnect').addEventListener('click', ctx.guard(connect));
    $('#aPush').addEventListener('click', ctx.guard(() => setV(S.V - 1)));
    $('#aPull').addEventListener('click', ctx.guard(() => setV(S.V + 1)));
    $('#aRecord').addEventListener('click', ctx.guard(record));
    $('#aGraph').addEventListener('click', ctx.guard(showGraph));
    $('#aShare').addEventListener('click', ctx.guard(openShare));
    $('#shClose').addEventListener('click', closeShare);
    $('#shCheck').addEventListener('click', ctx.guard(checkShare));
    modal().addEventListener('pointerdown', e => { if (e.target === modal()) closeShare(); });
    modal().querySelectorAll('input[type=checkbox]').forEach(c => c.addEventListener('change', ctx.guard(() => {
      S.shareAnswer = [...modal().querySelectorAll('input:checked')].map(i => +i.value).sort();
      $('#shFb').textContent = ''; sfx.tok(); updShareBtn(); ctx.mark();
    })));
    const relCh = ctx.guard(() => { S.rel = { up: $('#relUp').value, down: $('#relDown').value }; $('#relFb').textContent = ''; sfx.tok(); ctx.mark(); renderPanel(); });
    $('#relUp').addEventListener('change', relCh); $('#relDown').addEventListener('change', relCh);
    $('#relCheck').addEventListener('click', ctx.guard(checkRel));
  }
  function onKey(e) {
    if (!modal().hidden) { if (e.key === 'Escape') closeShare(); return; }
    if (e.target.closest('input, select')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); setV(S.V - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setV(S.V + 1); }
  }
  function bridge() {
    return { sensorConnected: S.connected, syringeVolume: S.V, syringePressure: S.connected ? sensorP(S.V) : null,
      records: S.records.map(r => ({ v: r.v, p: r.p })), recordCount: recCount(), graphShown: S.graphShown, shared: S.shared,
      shareAnswer: [...S.shareAnswer], shareTries: S.shareTries, relationAnswer: { ...S.rel }, relationTries: S.relTries };
  }
  const snapshot = () => JSON.parse(JSON.stringify(S));
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    S.V = clamp(Math.round(+d.V || 20), VMIN, 20);
    if (!Array.isArray(S.records)) S.records = [];
    if (!Array.isArray(S.shareAnswer)) S.shareAnswer = [];
    S.rel = { up: (d.rel && d.rel.up) || '', down: (d.rel && d.rel.down) || '' };
  }
  const pts = {
    handle: () => ({ x: handleX() + 9, y: CY }),
    volX: v => ({ x: R.gap + X0 + v * K + ROD + 9, y: CY }),
    sensor: () => ({ x: 94, y: 150 }),
  };
  return { S, R, init, wire, step, draw, pointer, cursorAt, renderPanel, onKey, bridge, snapshot, restore, pts,
    hasAll, recCount, recKey, measuring, closeShare, isShareOpen: () => !modal().hidden, onLock() { R.drag = null; } };
}
