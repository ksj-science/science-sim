// ① 자석·코일 실험실 — 코일·검류계·막대자석 (배움 활동 1)
import { makeCoilModel, shownG, fmtSigned } from './induct.js';
import { createMeter, addDefs, svgEl } from './meter.js';

const $ = s => document.querySelector(s);
const CY = 330;                  // 코일 축 높이
const CL = 200, CR = 55;         // 코일 길이·반지름
const ML = 170, MH = 38;         // 자석 길이·두께
const D_MIN = -235, D_MAX = 270; // 상대 위치(자석 − 코일) 범위
const MX = [300, 795], CX = [130, 760];
// 보통 빠르기 350(화면 단위/초)로 넣을 때 최대 약 10눈금 — 손으로 천천히 끌면(약 100~200) 3~6, 휙 끌면(500 이상) 14~20
const MODEL = makeCoilModel({ coilLen: CL, coilR: CR, magLen: ML, refSpeed: 350 });
const SLOW_V = 240, FAST_V = 500;   // 평균 속력(화면 단위/초): 천천히 < 240 ≤ 보통 < 500 ≤ 빠르게
const TURNS = 15;

// 결과 표 칩 (보기만 — 판정은 아래 check)
const ROW_CHIPS = ['움직인다 (넣을 때와 뺄 때 반대쪽)', '움직이지 않는다', '한쪽으로만 계속 기울어 있다'];
const COND_CHIPS = ['자석이 코일 속에 들어 있기만 하면 된다', '자석이나 코일이 움직여 코일을 지나는 자기장이 변해야 한다',
  '자석의 N극이 코일 쪽을 향해야만 한다', '코일이 검류계에 가까이 있어야 한다'];
const KEYS = [1, 4, 5, 8];
const check = (row, pick) => pick != null && ((pick + 1) * 37 + row * 11) % 9 === KEYS[row];

export function createLab(ctx) {
  const { app, sfx, mark, toast } = ctx;
  const svg = $('#lab');
  addDefs(svg);
  const F = {
    mode: 'magnet', flipped: false, showField: false, mx: 790, cx: 520,
    log: [], seq: 0, resultChips: [null, null, null], condChip: null, stillSeen: false,
    resultPick: [null, null, null], condPick: null,   // 마지막으로 고른 칩(틀린 것 포함, 교사용)
    flags: { magIn: false, magOut: false, coilIn: false, coilOut: false, slow: false, fast: false },
    maxSlow: null, maxFast: null, maxPeak: 0, lastMove: null,
  };
  const S = { G: 0, rate: 0, phiPrev: null, dPrev: null, seg: null, stillT: 0, drag: null, key: 0, keyFast: false,
    lastTick: 0, dot: 0, inside: false, termShown: false, segShow: { v: 0, sign: 0, live: false } };
  const d = () => F.mx - F.cx;

  /* ───── 장면 그리기 ───── */
  svgEl('rect', { x: -1600, y: -1200, width: 4080, height: 2920, fill: '#f3f6f9' }, svg);
  svgEl('rect', { x: -1600, y: 418, width: 4080, height: 1500, fill: 'url(#bench)' }, svg);
  svgEl('rect', { x: -1600, y: 418, width: 4080, height: 4, fill: '#a3845a', opacity: 0.6 }, svg);
  const meter = createMeter(svg, { x: 30, y: 22, w: 250, h: 200, onEdge: () => sfx.edge() });
  meter.g.classList.add('meter');

  // 정보 판(오른쪽 위)은 HTML(#labInfo) — 화면이 작아져도 글자가 작아지지 않게
  const tPeak = $('#peakVal'), tPeakDir = $('#peakDir');
  const fieldCard = $('#fieldCard'), tField = $('#fieldVal');
  const stillCard = $('#stillCard'), tStill = $('#stillVal'), stillWhy = $('#stillWhy');

  // 전선(검류계 단자 → 코일 양 끝)
  const wires = svgEl('g', {}, svg);
  const wL = svgEl('path', { class: 'wire' }, wires), wR = svgEl('path', { class: 'wire' }, wires);
  const dL = svgEl('path', { class: 'dots' }, wires), dR = svgEl('path', { class: 'dots' }, wires);

  // 자기장 선(자석과 함께 움직임)
  const fieldG = svgEl('g', { class: 'field' }, svg);
  const fieldLines = svgEl('g', {}, fieldG);
  function buildField() {
    fieldLines.innerHTML = '';
    const hs = app.quality === 'low' ? [55, 120] : [38, 70, 110, 160];
    const ws = app.quality === 'low' ? [45, 100] : [30, 55, 85, 125];
    const y0s = app.quality === 'low' ? [8, 15] : [5, 9, 13, 17];
    const h = ML / 2;
    hs.forEach((hk, i) => {
      for (const sg of [-1, 1]) {
        const wk = ws[i], y0 = y0s[i] * sg, H = hk * sg;
        svgEl('path', { d: `M ${-h} ${y0} C ${-h - wk} ${y0 + H * 0.35} ${-h - wk * 0.5} ${H} 0 ${H} C ${h + wk * 0.5} ${H} ${h + wk} ${y0 + H * 0.35} ${h} ${y0}`, class: 'fl' }, fieldLines);
        svgEl('path', { d: `M -6 ${H - 5} L 6 ${H} L -6 ${H + 5}`, class: 'fla' }, fieldLines);
      }
    });
    svgEl('path', { d: `M ${-h} 0 H ${-h - 170}`, class: 'fl' }, fieldLines);
    svgEl('path', { d: `M ${-h - 110} -5 L ${-h - 122} 0 L ${-h - 110} 5`, class: 'fla' }, fieldLines);
    svgEl('path', { d: `M ${h + 170} 0 H ${h}`, class: 'fl' }, fieldLines);
    svgEl('path', { d: `M ${h + 100} -5 L ${h + 88} 0 L ${h + 100} 5`, class: 'fla' }, fieldLines);
  }

  // 코일 뒤쪽(받침·안쪽 면·뒤 고리)
  const coilBack = svgEl('g', {}, svg);
  svgEl('ellipse', { cx: 0, cy: 92, rx: 120, ry: 8, fill: 'rgba(60,40,20,.25)' }, coilBack);
  svgEl('path', { d: 'M -78 56 L -88 88 L 88 88 L 78 56 Z', fill: '#f4f1ea', stroke: '#b9b2a4', 'stroke-width': 1.5 }, coilBack);
  svgEl('rect', { x: -CL / 2, y: -CR, width: CL, height: 2 * CR, fill: 'url(#copperBack)', opacity: 0.55 }, coilBack);
  const turnX = i => -CL / 2 + 6 + i * (CL - 12) / (TURNS - 1);
  let backD = '', frontD = '';
  for (let i = 0; i < TURNS; i++) {
    const x = turnX(i);
    backD += `M ${x} ${-CR} A 9 ${CR} 0 0 0 ${x} ${CR} `;
    frontD += `M ${x} ${-CR} A 9 ${CR} 0 0 1 ${x} ${CR} `;
  }
  svgEl('path', { d: backD, fill: 'none', stroke: '#7a3f17', 'stroke-width': 6 }, coilBack);
  svgEl('ellipse', { cx: -CL / 2, cy: 0, rx: 10, ry: CR, fill: 'none', stroke: '#e9dccb', 'stroke-width': 3 }, coilBack);

  // 자석
  const magG = svgEl('g', { class: 'magnet' }, svg);
  svgEl('ellipse', { cx: 0, cy: 88, rx: 80, ry: 6, fill: 'rgba(60,40,20,.18)', class: 'mshadow' }, magG);
  const magL = svgEl('rect', { x: -ML / 2, y: -MH / 2, width: ML / 2, height: MH, rx: 5 }, magG);
  const magR = svgEl('rect', { x: 0, y: -MH / 2, width: ML / 2, height: MH, rx: 5 }, magG);
  svgEl('rect', { x: -ML / 2, y: -MH / 2, width: ML, height: MH, rx: 5, fill: 'none', stroke: 'rgba(0,0,0,.35)', 'stroke-width': 1.5 }, magG);
  svgEl('rect', { x: -ML / 2 + 4, y: -MH / 2 + 4, width: ML - 8, height: 6, rx: 3, fill: '#fff', opacity: 0.35 }, magG);
  const magLock = svgEl('text', { x: ML / 2 + 4, y: -MH / 2 - 6, class: 'lock' }, magG, '🔒');

  // 코일 앞쪽(앞 고리·유도 전류 점·이름표)
  const coilFront = svgEl('g', { class: 'coil' }, svg);
  svgEl('path', { d: frontD, fill: 'none', stroke: 'url(#copper)', 'stroke-width': 7, 'stroke-linecap': 'round' }, coilFront);
  svgEl('path', { d: frontD, fill: 'none', stroke: '#ffd9b0', 'stroke-width': 1.4, opacity: 0.6, transform: 'translate(2 -2)' }, coilFront);
  const dC = svgEl('path', { d: frontD, class: 'dots small' }, coilFront);
  svgEl('ellipse', { cx: CL / 2, cy: 0, rx: 10, ry: CR, fill: 'none', stroke: '#e9dccb', 'stroke-width': 3 }, coilFront);
  svgEl('text', { x: 0, y: CR + 52, 'text-anchor': 'middle', class: 'lbl' }, coilFront, '코일');
  const coilLock = svgEl('text', { x: CL / 2 - 6, y: -CR - 8, class: 'lock' }, coilFront, '🔒');

  // 자석 이름표(코일보다 앞)
  const magTop = svgEl('g', {}, svg);
  const tL = svgEl('text', { x: -ML / 4, y: 8, 'text-anchor': 'middle', class: 'pole edge' }, magTop, 'N');
  const tR = svgEl('text', { x: ML / 4, y: 8, 'text-anchor': 'middle', class: 'pole edge' }, magTop, 'S');
  const magName = svgEl('text', { x: 0, y: -MH / 2 - 10, 'text-anchor': 'middle', class: 'lbl halo' }, magTop, '자석');
  // 잡기 영역(맨 위)
  const grabs = svgEl('g', {}, svg);
  const gMag = svgEl('rect', { x: -ML / 2 - 14, y: -40, width: ML + 28, height: 80, class: 'grab', 'data-who': 'magnet' }, grabs);
  const gCoil = svgEl('rect', { x: -CL / 2 - 12, y: -CR - 18, width: CL + 24, height: 2 * CR + 50, class: 'grab', 'data-who': 'coil' }, grabs);

  function place() {
    const flip = F.flipped;
    magG.setAttribute('transform', `translate(${F.mx} ${CY})`);
    magTop.setAttribute('transform', `translate(${F.mx} ${CY})`);
    // 코일과 겹치면 이름표를 코일 위로
    magName.setAttribute('y', Math.abs(F.mx - F.cx) < CL / 2 + ML / 2 ? -CR - 14 : -MH / 2 - 10);
    gMag.setAttribute('transform', `translate(${F.mx} ${CY})`);
    fieldG.setAttribute('transform', `translate(${F.mx} ${CY}) scale(${flip ? -1 : 1} 1)`);
    coilBack.setAttribute('transform', `translate(${F.cx} ${CY})`);
    coilFront.setAttribute('transform', `translate(${F.cx} ${CY})`);
    gCoil.setAttribute('transform', `translate(${F.cx} ${CY})`);
    const t = meter.terminals, xl = F.cx - CL / 2 + 6, xr = F.cx + CL / 2 - 6;
    const pL = `M ${t.minus[0]} ${t.minus[1]} C ${t.minus[0]} ${t.minus[1] + 150} ${xl - 60} ${CY + 110} ${xl} ${CY + CR - 2}`;
    const pR = `M ${t.plus[0]} ${t.plus[1]} C ${t.plus[0] + 20} ${t.plus[1] + 200} ${xr + 70} ${CY + 130} ${xr} ${CY + CR - 2}`;
    wL.setAttribute('d', pL); dL.setAttribute('d', pL); wR.setAttribute('d', pR); dR.setAttribute('d', pR);
  }
  function paintMagnet() {
    const nLeft = !F.flipped;
    magL.setAttribute('fill', nLeft ? 'url(#magN)' : 'url(#magS)');
    magR.setAttribute('fill', nLeft ? 'url(#magS)' : 'url(#magN)');
    tL.textContent = nLeft ? 'N' : 'S'; tR.textContent = nLeft ? 'S' : 'N';
  }
  function paintMode() {
    const mag = F.mode === 'magnet';
    $('#modeMagnet').setAttribute('aria-pressed', mag); $('#modeCoil').setAttribute('aria-pressed', !mag);
    magLock.style.display = mag ? 'none' : ''; coilLock.style.display = mag ? '' : 'none';
    // 고른 쪽 잡기 영역이 위에
    grabs.appendChild(mag ? gMag : gCoil);
    gMag.classList.toggle('active', mag); gCoil.classList.toggle('active', !mag);
    svg.classList.toggle('mode-coil', !mag);
  }
  function paintField() {
    fieldG.style.display = F.showField ? '' : 'none';
    fieldCard.hidden = !F.showField;
    $('#fieldBtn').setAttribute('aria-pressed', F.showField);
  }

  /* ───── 조작 ───── */
  const toSvgX = e => { const m = svg.getScreenCTM(); return m ? (e.clientX - m.e) / m.a : 0; };
  function moveTo(who, x) {
    if (who === 'magnet') F.mx = Math.max(MX[0], Math.min(MX[1], Math.max(F.cx + D_MIN, Math.min(F.cx + D_MAX, x))));
    else F.cx = Math.max(CX[0], Math.min(CX[1], Math.max(F.mx - D_MAX, Math.min(F.mx - D_MIN, x))));
  }
  svg.addEventListener('pointerdown', e => {
    if (app.locked) return;
    const g = e.target.closest('.grab'); if (!g) return;
    const who = g.dataset.who;
    if (who !== F.mode) {
      toast(F.mode === 'magnet' ? '지금은 🧲 자석 움직이기예요. 코일을 움직이려면 [🌀 코일 움직이기]를 눌러요' : '지금은 🌀 코일 움직이기예요. 자석을 움직이려면 [🧲 자석 움직이기]를 눌러요');
      sfx.wrong(); return;
    }
    if (app.paused) { toast('일시정지 중이에요. ▶ 재생을 누르면 움직일 수 있어요'); return; }
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    S.drag = { id: e.pointerId, who, x0: toSvgX(e), p0: who === 'magnet' ? F.mx : F.cx };
    svg.classList.add('dragging');
    sfx.pick();
  });
  svg.addEventListener('pointermove', e => {
    if (!S.drag || e.pointerId !== S.drag.id || app.locked || app.paused) return;
    moveTo(S.drag.who, S.drag.p0 + toSvgX(e) - S.drag.x0);
    place();
  });
  const endDrag = e => {
    if (!S.drag || (e && e.pointerId !== S.drag.id)) return;
    S.drag = null; svg.classList.remove('dragging'); sfx.drop(); mark();
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('lostpointercapture', endDrag);
  svg.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    if (app.locked || app.paused) return;
    S.key = e.key === 'ArrowLeft' ? -1 : 1; S.keyFast = e.shiftKey;
  });
  svg.addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { S.key = 0; mark(); } });
  svg.addEventListener('blur', () => { S.key = 0; });

  $('#modeMagnet').addEventListener('click', () => setMode('magnet'));
  $('#modeCoil').addEventListener('click', () => setMode('coil'));
  function setMode(m) {
    if (app.locked || F.mode === m) return;
    finishSeg(); F.mode = m; S.drag = null; paintMode(); sfx.soft(); mark();
  }
  $('#flipBtn').addEventListener('click', () => {
    if (app.locked) return;
    finishSeg(); F.flipped = !F.flipped; S.phiPrev = MODEL.phi(d(), F.flipped); S.rate = 0;
    paintMagnet(); sfx.flip(); toast(F.flipped ? '자석을 뒤집었어요: 이제 S극이 왼쪽이에요' : '자석을 뒤집었어요: 이제 N극이 왼쪽이에요'); mark();
  });
  $('#fieldBtn').addEventListener('click', () => {
    if (app.locked) return;
    F.showField = !F.showField; paintField(); sfx.soft(); mark();
  });

  /* ───── 결과 표 ───── */
  const rowsEl = [...document.querySelectorAll('#resultTable .chips3')];
  rowsEl.forEach((td, r) => {
    td.innerHTML = ROW_CHIPS.map((t, k) => `<button class="chip" data-k="${k}">${t}</button>`).join('') + '<span class="lockmsg">먼저 실험해 보세요</span>';
    td.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b || app.locked || b.disabled) return;
      pickRow(r, +b.dataset.k, b);
    });
  });
  $('#condChips').innerHTML = COND_CHIPS.map((t, k) => `<button class="chip" data-k="${k}">${t}</button>`).join('');
  $('#condChips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b || app.locked || b.disabled) return;
    pickCond(+b.dataset.k, b);
  });
  const unlocked = r => ctx.isDone(['magInOut', 'magStill', 'coilMove'][r]);
  function feedback(msg, ok) { const fb = $('#resFb'); fb.textContent = msg; fb.className = 'fb ' + (ok ? 'ok' : 'no'); }
  function shake(b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
  function pickRow(r, k, b) {
    F.resultPick[r] = k;
    if (check(r, k)) {
      F.resultChips[r] = k; sfx.chipOk(); feedback(`실험하기 ${r + 1} 칸을 채웠어요`, true);
      rowsEl[r].querySelectorAll('.chip').forEach(c => c.classList.remove('shake'));
    } else {
      F.resultChips[r] = null; shake(b); sfx.chipBad();
      if (r === 1) { feedback('자석을 코일 속에 넣고 가만히 둘 때 바늘을 다시 보세요', false); flashMeter(); }
      else { feedback('실험 기록을 다시 보세요', false); flashLog(r === 0 ? '자석' : '코일'); }
    }
    renderResult(); mark();
  }
  function pickCond(k, b) {
    F.condPick = k;
    if (check(3, k)) {
      F.condChip = k; sfx.chipOk(); feedback('정리 완료!', true);
      $('#condChips').querySelectorAll('.chip').forEach(c => c.classList.remove('shake'));
    } else {
      F.condChip = null; shake(b); sfx.chipBad(); feedback('실험 기록을 다시 보세요 — 바늘이 움직인 때를 모아 봐요', false); flashLog(null);
    }
    renderResult(); mark();
  }
  function flashLog(who) {
    const rows = [...document.querySelectorAll('#logBody tr')];
    rows.forEach(tr => { if (!who || tr.dataset.who === who) { tr.classList.remove('flash'); void tr.offsetWidth; tr.classList.add('flash'); } });
    if (!who) flashMeter();
  }
  function flashMeter() { meter.g.classList.remove('flash'); void meter.g.getBBox(); meter.g.classList.add('flash'); }
  function rowsOk() { return [0, 1, 2].every(r => check(r, F.resultChips[r])); }
  function renderResult() {
    rowsEl.forEach((td, r) => {
      const on = unlocked(r);
      td.closest('tr').classList.toggle('locked', !on);
      td.querySelectorAll('.chip').forEach(b => {
        b.disabled = !on;
        b.setAttribute('aria-pressed', F.resultChips[r] === +b.dataset.k);
      });
    });
    const allExp = [0, 1, 2].every(unlocked);
    $('#condChips').classList.toggle('locked', !allExp);
    $('#condChips').querySelectorAll('.chip').forEach(b => { b.disabled = !allExp; b.setAttribute('aria-pressed', F.condChip === +b.dataset.k); });
    const LOCKMSG = '실험하기 1~3을 하면 칸이 열려요';
    if (!allExp && !$('#resFb').textContent) feedback(LOCKMSG, false);
    if (allExp && $('#resFb').textContent === LOCKMSG) feedback('', true);
    paintSpeed();
    const done = tableDone();
    if (done && !S.termShown) { S.termShown = true; $('#termCard').hidden = false; }
  }
  const tableDone = () => rowsOk() && check(3, F.condChip);
  $('#termClose').addEventListener('click', () => { $('#termCard').hidden = true; sfx.soft(); });

  /* ───── 움직임 기록 ───── */
  function finishSeg() {
    const sg = S.seg; S.seg = null;
    S.segShow.live = false;
    if (!sg || sg.dist < 15 || sg.trend === 0) return;
    const peak = Math.min(20, sg.peak);
    const moved = peak >= 0.5;                     // 검류계 '지금 눈금'과 같은 기준(0.5 이상이면 1눈금)
    const pr = moved ? Math.max(1, Math.round(peak)) : 0;
    // 시작과 끝이 모두 코일 속인 짧은 움직임: 바늘이 안 움직였으면 기록하지 않고, 움직였으면 '코일 속'으로 따로 적음
    const inStart = sg.start < CL / 2, inEnd = Math.abs(d()) < CL / 2;
    if (inStart && inEnd && !moved) { S.segShow = { v: 0, sign: 0, live: false }; paintPeak(); return; }
    const spd = sg.dist / Math.max(0.05, sg.tMove);
    const pace = spd < SLOW_V ? '천천히' : spd < FAST_V ? '보통' : '빠르게';
    const row = { n: ++F.seq, who: sg.who === 'magnet' ? '자석' : '코일', act: inStart && inEnd ? '코일 속' : sg.trend < 0 ? '넣기' : '빼기',
      sign: moved ? (sg.sign > 0 ? '+' : '-') : '0', peak: pr, pace };
    F.log.unshift(row); if (F.log.length > 20) F.log.length = 20;
    F.lastMove = row;
    F.maxPeak = Math.max(F.maxPeak, pr);
    const fl = F.flags;
    if (row.who === '자석' && row.act === '넣기' && pr >= 2) fl.magIn = true;
    if (row.who === '자석' && row.act === '빼기' && pr >= 2) fl.magOut = true;
    if (row.who === '코일' && row.act === '넣기' && pr >= 2) fl.coilIn = true;
    if (row.who === '코일' && row.act === '빼기' && pr >= 2) fl.coilOut = true;
    if (row.act === '넣기' && pace === '천천히' && pr >= 1 && pr <= 8) fl.slow = true;
    if (row.act === '넣기' && pace === '빠르게' && pr >= 12) fl.fast = true;
    if (row.act === '넣기' && pace === '천천히') F.maxSlow = Math.max(F.maxSlow ?? 0, pr);
    if (row.act === '넣기' && pace === '빠르게') F.maxFast = Math.max(F.maxFast ?? 0, pr);
    S.segShow = { v: pr, sign: moved ? sg.sign : 0, live: false };
    renderLog(); paintPeak(); sfx.record(); mark();
  }
  const signTxt = s => (s === '+' ? '→ 오른쪽 (+)' : s === '-' ? '← 왼쪽 (−)' : '안 움직임');
  function renderLog() {
    const rows = F.log.slice(0, 6);
    $('#logBody').innerHTML = rows.length ? rows.map(r => `<tr data-who="${r.who}" class="${r.sign === '0' ? 'zero' : ''}"><td>${r.n}</td><td>${r.who}</td><td>${r.act}</td>`
      + `<td class="sg ${r.sign === '+' ? 'p' : r.sign === '-' ? 'm' : ''}">${signTxt(r.sign)}</td><td>${r.sign === '0' ? '0' : (r.sign === '-' ? '−' : '+') + r.peak}</td><td>${r.pace}</td></tr>`).join('')
      : '<tr class="empty"><td colspan="6">아직 기록이 없어요. 자석을 끌어 코일 속에 넣어 보세요.</td></tr>';
  }
  function paintPeak() {
    const s = S.segShow, v = Math.min(20, Math.round(s.v));
    tPeak.textContent = v === 0 ? '0' : (s.sign > 0 ? '+' : '−') + v;
    tPeak.className = v === 0 ? '' : s.sign > 0 ? 'p' : 'm';
    tPeakDir.textContent = v === 0 ? (s.live ? '움직이는 중…' : '바늘 움직이지 않음') : (s.sign > 0 ? '→ 오른쪽' : '← 왼쪽') + (s.live ? ' · 움직이는 중' : '');
  }
  // ❹ 빠르기 비교 카드(미션을 끝낸 뒤): 천천히·빠르게 넣기의 최대 눈금을 막대로 나란히
  function paintSpeed() {
    const on = ctx.isDone('speed') && F.maxSlow != null && F.maxFast != null;
    $('#speedCard').hidden = !on;
    if (!on) return;
    $('#spSlow').textContent = F.maxSlow; $('#spFast').textContent = F.maxFast;
    $('#spSlowBar').style.width = `${(F.maxSlow / 20) * 100}%`; $('#spFastBar').style.width = `${(F.maxFast / 20) * 100}%`;
  }

  /* ───── 매 프레임 ───── */
  function frame(dt, run) {
    if (run && S.key) {
      const v = S.keyFast ? 700 : 140;
      const who = F.mode;
      moveTo(who, (who === 'magnet' ? F.mx : F.cx) + S.key * v * dt); place();
    }
    const dd = d();
    const phi = MODEL.phi(dd, F.flipped);
    if (S.phiPrev == null || !run) { S.phiPrev = phi; S.dPrev = dd; }
    if (run && dt > 0) {
      const r = (phi - S.phiPrev) / dt;
      S.rate += (r - S.rate) * (1 - Math.exp(-dt / 0.06));
      if (Math.abs(S.rate) < 1e-4) S.rate = 0;
      S.G = MODEL.K * S.rate;
      // 움직임 구간 나누기
      const step = dd - S.dPrev, moving = Math.abs(step) > 0.02, abs = Math.abs(dd), who = F.mode;
      if (moving) {
        if (S.seg && S.seg.who !== who) finishSeg();
        if (!S.seg) S.seg = { who, start: Math.abs(S.dPrev), ext: Math.abs(S.dPrev), trend: 0, peak: 0, sign: 0, dist: 0, tMove: 0, idle: 0 };
        const sg = S.seg;
        sg.idle = 0; sg.dist += Math.abs(step); sg.tMove += dt;
        if (sg.trend === 0) { if (Math.abs(abs - sg.start) > 6) { sg.trend = Math.sign(abs - sg.start); sg.ext = abs; } }
        else if ((abs - sg.ext) * sg.trend >= 0) sg.ext = abs;
        else if (Math.abs(abs - sg.ext) > 10) {
          const ext = sg.ext, tr = sg.trend;
          finishSeg();
          S.seg = { who, start: ext, ext: abs, trend: -tr, peak: 0, sign: 0, dist: Math.abs(abs - ext), tMove: dt, idle: 0 };
        }
        // 코일 속으로 쏙 / 빠져나옴
        const inside = abs < CL / 2;
        if (inside !== S.inside) { S.inside = inside; inside ? sfx.swishIn() : sfx.swishOut(); }
      } else if (S.seg) {
        S.seg.idle += dt;
        if (S.seg.idle > 0.4 || (!S.drag && !S.key && S.seg.idle > 0.2)) finishSeg();
      }
      if (S.seg) {
        const a = Math.abs(S.G);
        if (a > S.seg.peak) { S.seg.peak = a; S.seg.sign = Math.sign(S.G); }
        S.segShow = { v: S.seg.peak, sign: S.seg.sign, live: true };
        paintPeak();
      }
      // 가만히 두기(코일 속, 움직임 없음, 눈금 0)
      const shown = shownG(S.G);
      if (abs < CL / 2 && !moving && shown === 0) S.stillT += dt; else S.stillT = 0;
      if (S.stillT >= 2 && !F.stillSeen) { F.stillSeen = true; sfx.chipOk(); mark(); }
      // 바늘 소리
      const ag = Math.abs(shown);
      if (ag >= 1) {
        const now = performance.now(), gap = 1000 / Math.min(8, 2 + ag * 0.4);
        if (now - S.lastTick > gap) { S.lastTick = now; sfx.needle(Math.min(1, ag / 20)); }
      }
      S.dot -= S.G * 9 * dt;
    }
    S.phiPrev = phi; S.dPrev = dd;
    meter.set(S.G);
    meter.update(run ? dt : 0);
    // 유도 전류 점
    const sh = meter.shown;
    const op = sh === 0 ? 0.0 : Math.min(1, 0.35 + Math.abs(sh) / 12);
    for (const p of [dL, dR, dC]) { p.style.strokeDashoffset = S.dot; p.style.opacity = op; }
    // 정보 판
    const n = MODEL.lines(dd, F.flipped);
    if (F._lines !== n) tField.textContent = `${n}개`;
    const inside = Math.abs(dd) < CL / 2;
    const stillOn = inside && S.stillT > 0.25;
    if (stillCard.hidden === stillOn) stillCard.hidden = !stillOn;
    if (stillOn) {
      const t = S.stillT >= 2 ? `가만히 ${Math.min(9.9, S.stillT).toFixed(1)}초 · 바늘 눈금 ${fmtSigned(sh)}` : `가만히 두는 중… ${S.stillT.toFixed(1)}초`;
      if (tStill.textContent !== t) tStill.textContent = t;
      const w = S.stillT >= 2 ? '움직이지 않으면 코일 속 자기장이 변하지 않아요' : '';
      if (stillWhy.textContent !== w) { stillWhy.textContent = w; stillWhy.hidden = !w; }
    }
    F._lines = n;
  }

  function reset() {
    finishSeg(); S.seg = null;
    F.mx = 790; F.cx = 520; F.flipped = false; F.mode = 'magnet';
    S.G = 0; S.rate = 0; S.phiPrev = null; S.stillT = 0; S.drag = null; S.key = 0; S.inside = false;
    S.segShow = { v: 0, sign: 0, live: false };
    meter.reset(); paintMagnet(); paintMode(); place(); paintPeak();
  }

  return {
    F, meter,
    init() { buildField(); paintMagnet(); paintMode(); paintField(); place(); renderLog(); renderResult(); paintPeak(); },
    frame, reset,
    refresh() { renderResult(); },
    setQuality() { buildField(); },
    stopInput() { S.drag = null; S.key = 0; svg.classList.remove('dragging'); },
    // 미션 판정(화면 결과와 같은 조건)
    done: {
      magInOut: () => F.flags.magIn && F.flags.magOut,
      magStill: () => F.stillSeen,
      coilMove: () => F.flags.coilIn && F.flags.coilOut,
      speed: () => F.flags.slow && F.flags.fast,
      table: () => tableDone(),
    },
    // 힌트에서 쓰는 지금 상태
    hintState: () => ({ mode: F.mode, inside: Math.abs(d()) < CL / 2, flags: F.flags, rowsFilled: F.resultChips.every((v, r) => check(r, v)), firstEmpty: F.resultChips.findIndex((v, r) => !check(r, v) && unlocked(r)) }),
    coilPoint: () => { const m = svg.getScreenCTM(); return m ? { x: m.e + m.a * F.cx, y: m.f + m.d * CY } : null; },
    outsidePoint: () => { const m = svg.getScreenCTM(); return m ? { x: m.e + m.a * Math.min(MX[1], F.cx + 250), y: m.f + m.d * CY } : null; },
    magnetPoint: () => { const m = svg.getScreenCTM(); return m ? { x: m.e + m.a * F.mx, y: m.f + m.d * CY } : null; },
    bridge: () => ({
      labMode: F.mode, poleFlipped: F.flipped, meterNow: meter.shown, fieldLines: F._lines ?? 0,
      lastMove: F.lastMove ? { who: F.lastMove.who, act: F.lastMove.act, sign: F.lastMove.sign, peak: F.lastMove.peak, pace: F.lastMove.pace } : null,
      moveLog: F.log.slice(0, 10).map(r => ({ who: r.who, act: r.act, sign: r.sign, peak: r.peak, pace: r.pace })),
      stillZero: F.stillSeen, maxPeakSlow: F.maxSlow, maxPeakFast: F.maxFast,
      resultChips: F.resultPick.some(v => v != null) ? F.resultPick.map((v, r) => (v == null ? null : { pick: v, ok: check(r, v) })) : null,
      condChip: F.condPick == null ? null : { pick: F.condPick, ok: check(3, F.condPick) },
    }),
    snapshot: () => ({ mode: F.mode, flipped: F.flipped, showField: F.showField, magnetX: F.mx, coilX: F.cx, log: F.log, seq: F.seq,
      resultChips: F.resultChips, condChip: F.condChip, resultPick: F.resultPick, condPick: F.condPick, stillSeen: F.stillSeen, flags: F.flags, maxSlow: F.maxSlow, maxFast: F.maxFast, maxPeak: F.maxPeak, lastMove: F.lastMove, termShown: S.termShown }),
    restore(s) {
      if (!s) return;
      if (s.mode === 'coil' || s.mode === 'magnet') F.mode = s.mode;
      F.flipped = !!s.flipped; F.showField = !!s.showField;
      if (Number.isFinite(s.coilX)) F.cx = s.coilX;
      if (Number.isFinite(s.magnetX)) F.mx = s.magnetX;
      moveTo('magnet', F.mx); moveTo('coil', F.cx);
      if (Array.isArray(s.log)) F.log = s.log.slice(0, 20);
      F.seq = s.seq || F.log.length;
      if (Array.isArray(s.resultChips)) F.resultChips = [0, 1, 2].map(i => (Number.isInteger(s.resultChips[i]) ? s.resultChips[i] : null));
      F.condChip = Number.isInteger(s.condChip) ? s.condChip : null;
      F.resultPick = [0, 1, 2].map(i => (Array.isArray(s.resultPick) && Number.isInteger(s.resultPick[i]) ? s.resultPick[i] : F.resultChips[i]));
      F.condPick = Number.isInteger(s.condPick) ? s.condPick : F.condChip;
      F.stillSeen = !!s.stillSeen;
      if (s.flags) Object.keys(F.flags).forEach(k => { F.flags[k] = !!s.flags[k]; });
      F.maxSlow = s.maxSlow ?? null; F.maxFast = s.maxFast ?? null; F.maxPeak = s.maxPeak || 0; F.lastMove = s.lastMove || null;
      S.termShown = !!s.termShown;
      S.inside = Math.abs(d()) < CL / 2;
    },
  };
}
