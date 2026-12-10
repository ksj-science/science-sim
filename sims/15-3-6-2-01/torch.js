// ② 자가 발전 손전등 — 흔들면 자석이 코일을 지나며 유도 전류가 생겨 전구가 켜짐
import { makeCoilModel } from './induct.js';
import { addDefs, svgEl } from './meter.js';

const $ = s => document.querySelector(s);
const MODEL = makeCoilModel({ coilLen: 110, coilR: 30, magLen: 70 });
const COIL_C = 20;                 // 코일 중심(손전등 안 좌표)
const R_MIN = -85, R_MAX = 245;    // 자석 중심이 움직일 수 있는 범위(양 끝 고무 마개)
const XMAX = 120;                  // 손전등이 좌우로 움직이는 최대 거리
export const TUNE = { brightC: 0.21 };  // 밝기 = min(100, c·평균(I²)) — 살살 흔들기 평균 약 40 %(최고 55 % 아래), 세게 흔들기 평균 약 63 %(최고 약 72 %)
// 단추로 흔들기: 살살 = 희미함(60 % 아래), 세게 = 밝음이 되게 맞춘 진폭(화면 단위)·빠르기(1초에 몇 번)
export const SHAKE = { soft: { A: 75, f: 1.8 }, hard: { A: 110, f: 4 } };
const CMP_CHIPS = ['전구', '스위치', '코일과 자석', '투명 관'];
const check = k => k != null && ((k + 1) * 37 + 44) % 9 === 2;

export function createTorch(ctx) {
  const { app, sfx, mark, toast } = ctx;
  const svg = $('#torch');
  addDefs(svg);
  const T = { switchOn: false, zoom: false, compare: false, compareChip: null, maxBright: 0, shakes: 0, zoomDirs: { lr: false, rl: false } };
  const S = { X: 0, Xprev: 0, vT: 0, xm: COIL_C + 150, vm: 0, phiPrev: null, rate: 0, I: 0, m2: 0, B: 0, drag: null,
    auto: null, autoT: 0, dirSign: 0, turnAcc: 0, turnRef: 0, halfTurns: 0, Y: 360, wasLit: false, dot: 0, lastHit: 0 };
  const r = () => S.xm - S.X;       // 손전등 안에서 자석 중심 위치

  /* ───── 장면 ───── */
  const bg = svgEl('rect', { x: -1600, y: -1200, width: 4080, height: 2920, fill: '#1e2633' }, svg);
  const room = svgEl('rect', { x: -1600, y: -1200, width: 4080, height: 2920, fill: '#2b3647', opacity: 1 }, svg);
  svgEl('rect', { x: -1600, y: 488, width: 4080, height: 1500, fill: '#151b25' }, svg);

  const torch = svgEl('g', { id: 'torchBody' }, svg);
  const beam = svgEl('path', { d: 'M -300 -34 L -720 -150 L -720 150 L -300 34 Z', fill: 'url(#beam)', opacity: 0 }, torch);
  // 몸통(투명 원통)
  svgEl('rect', { x: -210, y: -54, width: 515, height: 108, rx: 52, fill: 'url(#glass)', stroke: '#b9d3e6', 'stroke-width': 2 }, torch);
  // 안쪽 관
  svgEl('rect', { x: -130, y: -27, width: 420, height: 54, rx: 10, fill: 'rgba(210,230,245,.18)', stroke: 'rgba(200,225,245,.55)', 'stroke-width': 1.5 }, torch);
  // 고무 마개
  svgEl('rect', { x: R_MIN - 35 - 14, y: -27, width: 14, height: 54, rx: 4, fill: '#2c2c2c' }, torch);
  svgEl('rect', { x: R_MAX + 35, y: -27, width: 14, height: 54, rx: 4, fill: '#2c2c2c' }, torch);
  // 전선(코일 → 스위치 → 전구)
  const wTop = 'M -35 -31 L -60 -44 L -150 -44 L -230 -14';
  const wBot = 'M 75 31 L 90 44 L -230 44 L -232 14';
  svgEl('path', { d: wTop, class: 'wire thin' }, torch); svgEl('path', { d: wBot, class: 'wire thin' }, torch);
  const dTop = svgEl('path', { d: wTop, class: 'dots small' }, torch), dBot = svgEl('path', { d: wBot, class: 'dots small' }, torch);
  // 코일 뒤
  let backD = '', frontD = '';
  for (let i = 0; i < 12; i++) {
    const x = COIL_C - 52 + i * (104 / 11);
    backD += `M ${x} -31 A 5 31 0 0 0 ${x} 31 `; frontD += `M ${x} -31 A 5 31 0 0 1 ${x} 31 `;
  }
  svgEl('path', { d: backD, fill: 'none', stroke: '#7a3f17', 'stroke-width': 5 }, torch);
  // 자석
  const mag = svgEl('g', { class: 'tmag' }, torch);
  svgEl('rect', { x: -35, y: -22, width: 70, height: 44, rx: 8, fill: 'url(#steel)', stroke: '#e3e8ee', 'stroke-width': 2 }, mag);
  svgEl('rect', { x: -30, y: -18, width: 60, height: 6, rx: 3, fill: '#fff', opacity: 0.35 }, mag);
  const magLbl = svgEl('text', { x: 0, y: -66, 'text-anchor': 'middle', class: 'lbl light' }, mag, '자석');
  // 코일 앞
  svgEl('path', { d: frontD, fill: 'none', stroke: 'url(#copper)', 'stroke-width': 6, 'stroke-linecap': 'round' }, torch);
  const dCoil = svgEl('path', { d: frontD, class: 'dots small' }, torch);
  // 머리·전구
  svgEl('path', { d: 'M -200 -54 L -240 -54 L -300 -66 Q -312 0 -300 66 L -240 54 L -200 54 Z', fill: '#2a2f36', stroke: '#11151a', 'stroke-width': 2 }, torch);
  svgEl('ellipse', { cx: -302, cy: 0, rx: 10, ry: 64, fill: 'rgba(220,235,250,.5)', stroke: '#8fa3b5' }, torch);
  const glow = svgEl('circle', { cx: -250, cy: 0, r: 90, fill: 'url(#glow)', opacity: 0 }, torch);
  svgEl('circle', { cx: -250, cy: 0, r: 17, fill: 'rgba(255,255,240,.35)', stroke: '#d7dfe6', 'stroke-width': 1.5 }, torch);
  const fil = svgEl('path', { d: 'M -258 6 L -255 -6 L -250 6 L -245 -6 L -242 6', fill: 'none', stroke: '#8a6b3a', 'stroke-width': 1.6 }, torch);
  // 스위치
  const sw = svgEl('g', { class: 'switch', role: 'button', tabindex: '-1' }, torch);
  svgEl('rect', { x: -172, y: -68, width: 64, height: 16, rx: 8, fill: '#3b4450', stroke: '#1b2027' }, sw);
  const knob = svgEl('rect', { x: -170, y: -72, width: 28, height: 24, rx: 6, fill: '#c9ced4', stroke: '#5a626b' }, sw);
  const swTxt = svgEl('text', { x: -98, y: -56, class: 'swtxt' }, sw, 'OFF');
  svgEl('rect', { x: -180, y: -86, width: 110, height: 42, fill: 'transparent', class: 'swgrab' }, sw);
  // 이름표
  svgEl('text', { x: -250, y: -78, 'text-anchor': 'middle', class: 'lbl light' }, torch, '전구');
  svgEl('text', { x: -140, y: -94, 'text-anchor': 'middle', class: 'lbl light' }, torch, '스위치');
  svgEl('text', { x: COIL_C, y: 80, 'text-anchor': 'middle', class: 'lbl light' }, torch, '코일');
  // 확대 표시(빨간 원)
  const mark1 = svgEl('circle', { cx: COIL_C, cy: 0, r: 72, fill: 'none', stroke: '#ff5a5a', 'stroke-width': 3, 'stroke-dasharray': '8 5' }, torch);
  // 잡기 영역
  const grab = svgEl('rect', { x: -320, y: -60, width: 640, height: 120, class: 'grab tgrab' }, torch);
  torch.insertBefore(grab, sw);

  // 확대 원
  const zoomG = svgEl('g', { id: 'zoomCircle', transform: 'translate(705 124)' }, svg);
  const zLine = svgEl('line', { class: 'zline' }, svg);
  svg.insertBefore(zLine, zoomG);
  const clip = svgEl('clipPath', { id: 'zClip' }, svg.querySelector('defs'));
  svgEl('circle', { cx: 0, cy: 0, r: 98 }, clip);
  svgEl('circle', { cx: 0, cy: 0, r: 100, fill: '#eaf2f8', stroke: '#ff5a5a', 'stroke-width': 4 }, zoomG);
  const zin = svgEl('g', { 'clip-path': 'url(#zClip)' }, zoomG);
  const ZS = 2.1;
  svgEl('rect', { x: -130, y: -27 * ZS, width: 260, height: 54 * ZS, fill: 'rgba(170,205,230,.35)', stroke: '#8fb2cc', 'stroke-width': 2 }, zin);
  let zb = '', zf = '';
  for (let i = 0; i < 7; i++) { const x = -52 * ZS + 12 + i * ((104 * ZS - 24) / 6); zb += `M ${x} ${-31 * ZS} A 9 ${31 * ZS} 0 0 0 ${x} ${31 * ZS} `; zf += `M ${x} ${-31 * ZS} A 9 ${31 * ZS} 0 0 1 ${x} ${31 * ZS} `; }
  svgEl('path', { d: zb, fill: 'none', stroke: '#7a3f17', 'stroke-width': 9 }, zin);
  const zMag = svgEl('g', {}, zin);
  svgEl('rect', { x: -35 * ZS, y: -22 * ZS, width: 70 * ZS, height: 44 * ZS, rx: 14, fill: 'url(#steel)', stroke: '#4a525a', 'stroke-width': 2 }, zMag);
  svgEl('path', { d: zf, fill: 'none', stroke: 'url(#copper)', 'stroke-width': 10, 'stroke-linecap': 'round' }, zin);
  // 자석 이름표는 감은 선 위에(가려지지 않게)
  const zMagLbl = svgEl('text', { x: 0, y: 6, 'text-anchor': 'middle', class: 'lbl zmag' }, zin, '자석');
  // 유도 전류 화살표: 앞쪽 감은 선을 따라(코일 축을 빙 둘러 흐르는 방향 = 위↔아래)
  const zArr = svgEl('g', { class: 'zarr' }, zin);
  const WX = [-52 * ZS + 12 + 1 * ((104 * ZS - 24) / 6), -52 * ZS + 12 + 3 * ((104 * ZS - 24) / 6), -52 * ZS + 12 + 5 * ((104 * ZS - 24) / 6)];
  const arcDown = x => `M ${x} ${-31 * ZS + 10} A 9 ${31 * ZS - 10} 0 0 1 ${x} ${31 * ZS - 10}`;
  const arcUp = x => `M ${x} ${31 * ZS - 10} A 9 ${31 * ZS - 10} 0 0 0 ${x} ${-31 * ZS + 10}`;
  const arrows = WX.map(() => {
    const halo = svgEl('path', { class: 'iarrow-halo' }, zArr);
    const a = svgEl('path', { class: 'iarrow', 'marker-end': 'url(#arrOrangeS)' }, zArr);
    return [halo, a];
  });
  const zTxt = svgEl('text', { x: 0, y: -108, 'text-anchor': 'middle', class: 'ztxt' }, zoomG, '유도 전류');
  const zNote = svgEl('text', { x: -112, y: -8, 'text-anchor': 'end', class: 'znote' }, zoomG);
  svgEl('tspan', { x: -112, dy: 0 }, zNote, '유도 전류는');
  svgEl('tspan', { x: -112, dy: 20 }, zNote, '코일 도선을 따라 흘러요');

  // 전지 손전등(비교)
  const cmpG = svgEl('g', { transform: 'translate(440 452)' }, svg);
  svgEl('rect', { x: -170, y: -30, width: 420, height: 60, rx: 28, fill: '#5d6b7a', stroke: '#2d3540', 'stroke-width': 2 }, cmpG);
  svgEl('rect', { x: -150, y: -20, width: 380, height: 40, rx: 10, fill: '#3f4955' }, cmpG);
  svgEl('path', { d: 'M -170 -30 L -200 -30 L -250 -42 Q -258 0 -250 42 L -200 30 L -170 30 Z', fill: '#2a2f36' }, cmpG);
  svgEl('circle', { cx: -205, cy: 0, r: 12, fill: 'rgba(255,255,240,.4)', stroke: '#d7dfe6' }, cmpG);
  svgEl('rect', { x: -110, y: -40, width: 48, height: 12, rx: 6, fill: '#c9ced4', stroke: '#5a626b' }, cmpG);
  for (const bx of [0, 115]) {
    svgEl('rect', { x: bx - 40, y: -16, width: 100, height: 32, rx: 6, fill: '#e6b422', stroke: '#8a6a0f' }, cmpG);
    svgEl('rect', { x: bx + 60, y: -6, width: 6, height: 12, fill: '#999' }, cmpG);
    svgEl('text', { x: bx + 10, y: 6, 'text-anchor': 'middle', class: 'cbat' }, cmpG, '전지 +');
  }
  svgEl('text', { x: -205, y: 50, 'text-anchor': 'middle', class: 'lbl light sm' }, cmpG, '전구');
  svgEl('text', { x: -86, y: -48, 'text-anchor': 'middle', class: 'lbl light sm' }, cmpG, '스위치');
  svgEl('text', { x: 67, y: 50, 'text-anchor': 'middle', class: 'lbl light sm' }, cmpG, '전지 2개');
  svgEl('text', { x: 300, y: 6, class: 'lbl light sm' }, cmpG, '전지 손전등');
  const links = svgEl('g', { class: 'links' }, svg);
  const lk = [0, 1, 2].map(() => svgEl('line', { class: 'link' }, links));
  const selfTag = svgEl('text', { x: 20, y: 0, class: 'lbl light sm' }, svg, '자가 발전 손전등');

  /* ───── 조작 ───── */
  const toSvgX = e => { const m = svg.getScreenCTM(); return m ? (e.clientX - m.e) / m.a : 0; };
  svg.addEventListener('pointerdown', e => {
    if (app.locked) return;
    if (e.target.closest('.switch')) { e.preventDefault(); toggleSwitch(); return; }
    if (!e.target.closest('.tgrab')) return;
    if (app.paused) { toast('일시정지 중이에요. ▶ 재생을 누르면 흔들 수 있어요'); return; }
    e.preventDefault(); svg.setPointerCapture(e.pointerId);
    S.drag = { id: e.pointerId, x0: toSvgX(e), X0: S.X }; S.auto = null;
    svg.classList.add('dragging'); sfx.pick();
  });
  svg.addEventListener('pointermove', e => {
    if (!S.drag || e.pointerId !== S.drag.id || app.paused || app.locked) return;
    S.dragX = Math.max(-XMAX, Math.min(XMAX, S.drag.X0 + toSvgX(e) - S.drag.x0));
  });
  const endDrag = e => { if (!S.drag || (e && e.pointerId !== S.drag.id)) return; S.drag = null; S.dragX = null; svg.classList.remove('dragging'); sfx.drop(); mark(); };
  svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag); svg.addEventListener('lostpointercapture', endDrag);

  function toggleSwitch() {
    if (app.locked) return;
    T.switchOn = !T.switchOn; sfx.switch(); paintSwitch(); mark();
  }
  function paintSwitch() {
    knob.setAttribute('x', T.switchOn ? -138 : -170);
    knob.setAttribute('fill', T.switchOn ? '#7ddc8f' : '#c9ced4');
    swTxt.textContent = T.switchOn ? 'ON' : 'OFF';
    $('#swState').textContent = T.switchOn ? '켜짐' : '꺼짐';
    $('#swState').className = T.switchOn ? 'on' : '';
    $('#switchBtn').textContent = T.switchOn ? '🔌 스위치 끄기' : '🔌 스위치 켜기';
    $('#switchBtn').setAttribute('aria-pressed', T.switchOn);
  }
  $('#switchBtn').addEventListener('click', toggleSwitch);
  // 누르고 있는 동안 흔들기
  function holdBtn(el, kind) {
    const start = e => { if (app.locked) return; if (e) e.preventDefault(); if (app.paused) { toast('일시정지 중이에요. ▶ 재생을 눌러요'); return; } startAuto(kind); el.classList.add('on'); };
    const stop = () => { if (S.auto === kind) stopAuto(); el.classList.remove('on'); };
    el.addEventListener('pointerdown', e => { el.setPointerCapture && el.setPointerCapture(e.pointerId); start(e); });
    el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop); el.addEventListener('lostpointercapture', stop);
    el.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
    el.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });
    el.addEventListener('click', e => e.preventDefault());
  }
  function startAuto(kind) { if (S.auto !== kind) { S.auto = kind; S.autoT = Math.asin(Math.max(-1, Math.min(1, S.X / SHAKE[kind].A))) / (2 * Math.PI * SHAKE[kind].f); S.autoMin = 0.5; sfx.soft(); } }
  function stopAuto() { if (!S.auto) return; S.autoStop = true; }
  holdBtn($('#shakeSoft'), 'soft'); holdBtn($('#shakeHard'), 'hard');
  $('#zoomBtn').addEventListener('click', () => { if (app.locked) return; T.zoom = !T.zoom; paintToggles(); sfx.soft(); mark(); });
  $('#compareBtn').addEventListener('click', () => { if (app.locked) return; T.compare = !T.compare; paintToggles(); sfx.soft(); mark(); });
  function paintToggles() {
    $('#zoomBtn').setAttribute('aria-pressed', T.zoom); $('#compareBtn').setAttribute('aria-pressed', T.compare);
    zoomG.style.display = T.zoom ? '' : 'none'; zLine.style.display = T.zoom ? '' : 'none'; mark1.style.display = T.zoom ? '' : 'none';
    cmpG.style.display = T.compare ? '' : 'none'; links.style.display = T.compare ? '' : 'none'; selfTag.style.display = T.compare ? '' : 'none';
    $('#compareCard').hidden = !T.compare;
    $('#zoomNote').textContent = T.zoom
      ? (T.zoomDirs.lr && T.zoomDirs.rl ? '두 방향의 유도 전류 화살표를 모두 봤어요!' : `흔들면서 확대 원의 화살표를 봐요 (↓ ${T.zoomDirs.lr ? '✓' : '○'}  ↑ ${T.zoomDirs.rl ? '✓' : '○'})`)
      : '확대 보기를 켜면 코일 부분을 크게 볼 수 있어요.';
  }
  $('#compareChips').innerHTML = CMP_CHIPS.map((t, k) => `<button class="chip" data-k="${k}">${t}</button>`).join('');
  $('#compareChips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b || app.locked) return;
    const k = +b.dataset.k;
    if (check(k)) { T.compareChip = k; sfx.chipOk(); $('#cmpFb').textContent = '맞아요! 이 부품이 전지 대신 전기를 만들어요.'; $('#cmpFb').className = 'fb ok'; }
    else { T.compareChip = null; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); sfx.chipBad(); $('#cmpFb').textContent = '두 손전등에서 같은 자리의 부품을 점선으로 따라가 봐요'; $('#cmpFb').className = 'fb no'; T.lastWrong = k; }
    paintChips(); mark();
  });
  function paintChips() { $('#compareChips').querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', T.compareChip === +b.dataset.k)); }
  svg.addEventListener('keydown', e => {
    if (e.key === ' ' && !e.repeat) { e.preventDefault(); if (!app.locked && !app.paused) startAuto('hard'); }
  });
  svg.addEventListener('keyup', e => { if (e.key === ' ') stopAuto(); });

  /* ───── 매 프레임 ───── */
  function frame(dt, run) {
    // 비교 보기 때 손전등을 조금 위로
    const Yt = T.compare ? 306 : 345;
    S.Y += (Yt - S.Y) * (1 - Math.exp(-dt * 8));
    if (run && dt > 0) {
      // 손전등 위치
      let X = S.X;
      if (S.drag && S.dragX != null) X += (S.dragX - X) * (1 - Math.exp(-dt * 30));
      else if (S.auto) {
        const { f, A } = SHAKE[S.auto];
        S.autoT += dt; S.autoMin -= dt;
        X = A * Math.sin(2 * Math.PI * f * S.autoT);
        if (S.autoStop && S.autoMin <= 0 && Math.abs(X) < 8) { S.auto = null; S.autoStop = false; mark(); }
      } else X += (0 - X) * (1 - Math.exp(-dt * 2.5));
      S.Xprev = S.X; S.X = X;
      S.vT = (S.X - S.Xprev) / dt;
      // 흔든 횟수(방향 바뀐 횟수 ÷ 2)
      const v = S.vT;
      if (Math.abs(v) > 30) {
        const sg = Math.sign(v);
        if (sg !== S.dirSign) {
          if (S.dirSign !== 0 && Math.abs(S.X - S.turnRef) > 20) { S.halfTurns++; S.turnRef = S.X; if (S.halfTurns % 2 === 0) { T.shakes = S.halfTurns / 2; } }
          else if (S.dirSign === 0) S.turnRef = S.X;
          S.dirSign = sg;
        }
      }
      // 자석: 관 안에서 늦게 따라옴(마찰) + 양 끝 마개에서 튕김
      const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (let i = 0; i < n; i++) {
        S.vm += -1.2 * (S.vm - S.vT) * h;
        S.xm += S.vm * h;
        const rr = S.xm - S.X;
        if (rr < R_MIN || rr > R_MAX) {
          const w = S.vm - S.vT;
          S.xm = S.X + (rr < R_MIN ? R_MIN : R_MAX);
          if ((rr < R_MIN && w < 0) || (rr > R_MAX && w > 0)) {
            S.vm = S.vT - 0.4 * w;
            const now = performance.now();
            if (Math.abs(w) > 120 && now - S.lastHit > 90) { S.lastHit = now; sfx.thud(Math.min(1, Math.abs(w) / 1500)); }
          }
        }
      }
      // 유도 전류
      const phi = MODEL.phi(r() - COIL_C);
      if (S.phiPrev == null) S.phiPrev = phi;
      const rate = (phi - S.phiPrev) / dt; S.phiPrev = phi;
      S.rate += (rate - S.rate) * (1 - Math.exp(-dt / 0.06));
      S.I = T.switchOn ? MODEL.K * S.rate : 0;
      S.m2 += (S.I * S.I - S.m2) * (1 - Math.exp(-dt / 0.2));
      S.B = Math.min(100, TUNE.brightC * S.m2);
      if (S.B < 0.5) S.B = 0;
      if (S.B > T.maxBright) T.maxBright = S.B;
      const lit = S.B > 5;
      if (lit && !S.wasLit) { sfx.bulbOn(); mark(); }
      if (S.B >= 60 && !T.seenBright) { T.seenBright = true; mark(); }
      if (lit && T.switchOn && !T.litSeen) T.litSeen = true;
      S.wasLit = lit;
      if (T.zoom && T.switchOn && Math.abs(S.I) > 1.5) {
        const k = S.I > 0 ? 'lr' : 'rl';
        if (!T.zoomDirs[k]) { T.zoomDirs[k] = true; sfx.sparkle(); paintToggles(); mark(); }
      }
      S.dot -= S.I * 10 * dt;
    } else if (!run) {
      S.phiPrev = MODEL.phi(r() - COIL_C);
    }
    // 그리기
    torch.setAttribute('transform', `translate(${440 + S.X} ${S.Y})`);
    mag.setAttribute('transform', `translate(${r()} 0)`);
    const b = S.B / 100;
    glow.setAttribute('opacity', Math.min(1, b * 1.3).toFixed(3));
    beam.setAttribute('opacity', (b * 0.9).toFixed(3));
    fil.setAttribute('stroke', b > 0.05 ? '#ffe680' : '#8a6b3a');
    room.setAttribute('opacity', (1 - b * 0.25).toFixed(3));
    const op = Math.abs(S.I) < 0.5 ? 0 : Math.min(1, 0.35 + Math.abs(S.I) / 10);
    for (const p of [dTop, dBot, dCoil]) { p.style.strokeDashoffset = S.dot; p.style.opacity = op; }
    if (T.zoom) {
      const zx = (r() - COIL_C) * ZS;
      zMag.setAttribute('transform', `translate(${zx} 0)`);
      zMagLbl.setAttribute('x', zx);
      const aI = T.switchOn ? Math.abs(S.I) : 0, show = aI > 1.5;
      // 화살표 진하기 = 순간 전류 크기(전구 밝기는 0.2초 평균이라 조금 늦게 따라옴)
      zArr.style.opacity = show ? Math.min(1, 0.35 + aI / 8).toFixed(2) : 0; zTxt.style.opacity = show ? 1 : 0.6;
      zNote.style.opacity = show || T.zoomDirs.lr || T.zoomDirs.rl ? 1 : 0;
      const down = S.I >= 0;
      arrows.forEach(([h, a], i) => { const dd = down ? arcDown(WX[i]) : arcUp(WX[i]); if (a.getAttribute('d') !== dd) { a.setAttribute('d', dd); h.setAttribute('d', dd); } });
      zLine.setAttribute('x1', 440 + S.X + COIL_C + 50); zLine.setAttribute('y1', S.Y - 50);
      zLine.setAttribute('x2', 640); zLine.setAttribute('y2', 192);
    }
    if (T.compare) {
      const X0 = 440 + S.X, Y0 = S.Y;
      const pts = [[[X0 - 250, Y0 + 20], [440 - 205, 452 - 14]], [[X0 - 140, Y0 - 52], [440 - 86, 452 - 36]], [[X0 + COIL_C, Y0 + 40], [440 + 67, 452 - 18]]];
      pts.forEach(([a, c], i) => { lk[i].setAttribute('x1', a[0]); lk[i].setAttribute('y1', a[1]); lk[i].setAttribute('x2', c[0]); lk[i].setAttribute('y2', c[1]); });
      selfTag.setAttribute('x', X0 + 300); selfTag.setAttribute('y', Y0 + 80);
      selfTag.setAttribute('text-anchor', 'end');
    }
    // 패널 숫자
    const Bi = Math.round(S.B);
    $('#brightBar').style.width = Bi + '%';
    $('#brightVal').textContent = `${Bi} % · ${Bi < 5 ? '꺼짐' : Bi < 60 ? '희미함' : '밝음'}`;
    $('#brightVal').className = Bi < 5 ? '' : Bi < 60 ? 'dim' : 'on';
    $('#shakeVal').textContent = `${T.shakes}회`;
    $('#maxBrightVal').textContent = `${Math.round(T.maxBright)} %`;
  }

  function reset() {
    S.X = 0; S.Xprev = 0; S.vT = 0; S.xm = COIL_C + 150; S.vm = 0; S.phiPrev = null; S.rate = 0; S.I = 0; S.m2 = 0; S.B = 0;
    S.drag = null; S.auto = null; S.autoStop = false; S.wasLit = false;
    T.switchOn = false; T.zoom = false; T.compare = false; T.shakes = 0; S.halfTurns = 0; S.dirSign = 0;
    paintSwitch(); paintToggles();
  }
  const pt = (x, y) => { const m = svg.getScreenCTM(); return m ? { x: m.e + m.a * x, y: m.f + m.d * y } : null; };

  return {
    T,
    init() { paintSwitch(); paintToggles(); paintChips(); },
    frame, reset,
    stopInput() { S.drag = null; S.auto = null; S.autoStop = false; svg.classList.remove('dragging'); document.querySelectorAll('.hold.on').forEach(b => b.classList.remove('on')); },
    done: {
      shakeOn: () => !!T.litSeen,
      bright: () => !!T.seenBright,
      zoom: () => T.zoomDirs.lr && T.zoomDirs.rl,
      compare: () => T.compare && check(T.compareChip),
    },
    hintState: () => ({ switchOn: T.switchOn, zoom: T.zoom, compare: T.compare }),
    bodyPoint: () => pt(440 + S.X - 60, S.Y),
    bodyLeft: () => pt(440 + S.X - 160, S.Y),
    bridge: () => ({ torchSwitch: T.switchOn, torchBright: Math.round(S.B), torchMaxBright: Math.round(T.maxBright), torchShakes: T.shakes,
      zoomSeen: T.zoomDirs.lr && T.zoomDirs.rl, compareChip: T.compareChip == null && T.lastWrong == null ? null : { pick: T.compareChip ?? T.lastWrong, ok: check(T.compareChip) } }),
    snapshot: () => ({ switchOn: T.switchOn, zoom: T.zoom, compare: T.compare, compareChip: T.compareChip, maxBright: Math.round(T.maxBright),
      shakes: T.shakes, zoomDirs: T.zoomDirs, litSeen: !!T.litSeen, seenBright: !!T.seenBright }),
    restore(s) {
      if (!s) return;
      T.switchOn = !!s.switchOn; T.zoom = !!s.zoom; T.compare = !!s.compare;
      T.compareChip = Number.isInteger(s.compareChip) ? s.compareChip : null;
      T.maxBright = Math.max(0, Math.min(100, +s.maxBright || 0)); T.shakes = s.shakes | 0; S.halfTurns = T.shakes * 2;
      if (s.zoomDirs) T.zoomDirs = { lr: !!s.zoomDirs.lr, rl: !!s.zoomDirs.rl };
      T.litSeen = !!s.litSeen; T.seenBright = !!s.seenBright;
    },
  };
}
