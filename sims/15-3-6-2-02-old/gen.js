// ③ 발전기와 발전소 — 말굽 자석 사이에서 코일이 돌아감 + 무엇이 돌릴까(손잡이·회전 날개·수력·풍력)
import { createMeter, addDefs, svgEl } from './meter.js';

const $ = s => document.querySelector(s);
const AY = 220;                       // 회전축 높이
const RC = [660, 220];                // 장면 속 회전 중심
const TAGS = [{ k: 'coil', t: '코일' }, { k: 'bulb', t: '전구' }, { k: 'magnet', t: '자석' }];
const BOXES = { magnet: [236, 16], coil: [398, 262], bulb: [12, 346] };
const BW = 84, BH = 34;
const SRC = { crank: '✋ 손잡이', fan: '💨 회전 날개', hydro: '💧 수력 발전소', wind: '🌬 풍력 발전소' };
const PLANT_OPTS = {
  hydro: ['높은 곳에서 떨어지는 물의 에너지', '바람의 운동 에너지', '햇빛의 빛에너지', '전지의 전기 에너지'],
  wind: ['햇빛의 빛에너지', '바람의 운동 에너지', '전지의 전기 에너지', '높은 곳에서 떨어지는 물의 에너지'],
};
const PK = { hydro: [5, 2], wind: [6, 5] };
const check = (p, k) => k != null && ((k + 1) * 37 + PK[p][0] * 11) % 9 === PK[p][1];
const BRIGHT_K = 14;                  // 전구 밝기(%) = min(100, 14·ω²) — 손으로 1초에 1바퀴쯤 돌려도 보이게
const BLOW = [0, 1.2, 2.2, 3.2], BLOW_NAME = ['', '약하게', '보통', '세게'];

export function createGen(ctx) {
  const { app, sfx, mark, toast } = ctx;
  const svg = $('#gen');
  addDefs(svg);
  const G = { tags: { magnet: false, coil: false, bulb: false }, source: 'crank', turnsCrank: 0, crankLit: false, fanMaxG: 0,
    hydroGate: 0, windSpeed: 0, plantRun: { hydro: 0, wind: 0 }, plantRan: { hydro: false, wind: false }, plantChips: { hydro: null, wind: null },
    plantWrong: { hydro: null, wind: null }, blowLevel: 2, showHistory: false, maxBright: 0 };
  const S = { w: 0, th: 0, crankDrag: null, dragAcc: 0, cranking: false, blowing: false, holdMin: 0, Gv: 0, B: 0, quarter: 0,
    parts: [], amb: null, ambLevel: 0, sel: null, wasLit: false, sceneT: 0 };

  /* ───── 발전기 ───── */
  svgEl('rect', { x: -1600, y: -1200, width: 4080, height: 2920, fill: '#f3f6f9' }, svg);
  svgEl('text', { x: 22, y: 34, class: 'gtitle' }, svg, '발전기 속 모습');
  // 장면 칸(오른쪽)
  const scene = svgEl('g', {}, svg);
  const sclip = svgEl('clipPath', { id: 'sClip' }, svg.querySelector('defs'));
  svgEl('rect', { x: 490, y: 14, width: 378, height: 458, rx: 16 }, sclip);
  const sceneBg = svgEl('g', { 'clip-path': 'url(#sClip)' }, scene);
  const axisFar = svgEl('line', { x1: 380, y1: AY, x2: RC[0], y2: AY, stroke: '#8d98a3', 'stroke-width': 9, 'stroke-linecap': 'round' }, svg);
  const sceneFg = svgEl('g', { 'clip-path': 'url(#sClip)' }, svg);
  svgEl('rect', { x: 490, y: 14, width: 378, height: 458, rx: 16, fill: 'none', stroke: '#c7d0da', 'stroke-width': 2 }, svg);
  const sceneTitle = svgEl('text', { x: 506, y: 42, class: 'stitle' }, svg, '무엇이 돌릴까? ✋ 손잡이');

  // 말굽 자석
  svgEl('rect', { x: 176, y: 110, width: 250, height: 220, rx: 10, fill: '#5d6773' }, svg);
  svgEl('rect', { x: 190, y: 124, width: 222, height: 192, rx: 8, fill: '#6f7a86' }, svg);
  const fieldG = svgEl('g', { class: 'gfield' }, svg);
  for (let x = 214; x <= 386; x += 43) {
    svgEl('line', { x1: x, y1: 318, x2: x, y2: 122, class: 'gfl' }, fieldG);
    svgEl('path', { d: `M ${x - 5} 180 L ${x} 170 L ${x + 5} 180`, class: 'gfla' }, fieldG);
  }
  svgEl('path', { d: 'M 160 78 L 420 78 L 444 60 L 184 60 Z', fill: '#6f8fe0' }, svg);
  svgEl('rect', { x: 160, y: 78, width: 260, height: 38, fill: 'url(#magS)', stroke: '#2a4ea3' }, svg);
  svgEl('text', { x: 290, y: 105, 'text-anchor': 'middle', class: 'pole' }, svg, 'S');
  svgEl('rect', { x: 160, y: 324, width: 260, height: 38, fill: 'url(#magN)', stroke: '#a82b2b' }, svg);
  svgEl('path', { d: 'M 420 324 L 444 306 L 444 344 L 420 362 Z', fill: '#a82b2b' }, svg);
  svgEl('text', { x: 290, y: 351, 'text-anchor': 'middle', class: 'pole' }, svg, 'N');
  // 축·고리·솔
  svgEl('line', { x1: 60, y1: AY, x2: 200, y2: AY, stroke: '#8d98a3', 'stroke-width': 7, 'stroke-linecap': 'round' }, svg);
  const coilBack = svgEl('path', { fill: 'none', stroke: '#8a4a20', 'stroke-width': 9, 'stroke-linejoin': 'round' }, svg);
  const coilPlane = svgEl('path', { fill: 'rgba(200,115,58,.13)' }, svg);
  const coilFront = svgEl('path', { fill: 'none', stroke: 'url(#copper)', 'stroke-width': 9, 'stroke-linejoin': 'round', class: 'gcoil' }, svg);
  svgEl('line', { x1: 380, y1: AY, x2: 400, y2: AY, stroke: '#8d98a3', 'stroke-width': 9 }, svg);
  svgEl('rect', { x: 74, y: 202, width: 44, height: 36, rx: 6, fill: '#e6b422', stroke: '#8a6a0f', 'stroke-width': 1.5 }, svg);
  const ringGap = svgEl('line', { x1: 74, x2: 118, stroke: '#7a5a0a', 'stroke-width': 2 }, svg);
  svgEl('rect', { x: 88, y: 184, width: 16, height: 18, rx: 3, fill: '#8d98a3', stroke: '#4a525a' }, svg);
  svgEl('rect', { x: 88, y: 238, width: 16, height: 18, rx: 3, fill: '#8d98a3', stroke: '#4a525a' }, svg);
  // 회전 화살표
  const rotArr = svgEl('g', { class: 'rotarr' }, svg);
  svgEl('path', { d: 'M 440 168 A 26 52 0 0 1 440 272', class: 'garr', 'marker-end': 'url(#arrGreen)' }, rotArr);
  svgEl('path', { d: 'M 150 272 A 26 52 0 0 1 150 168', class: 'garr', 'marker-end': 'url(#arrGreen)' }, rotArr);
  document.querySelector('svg[aria-hidden] defs').insertAdjacentHTML('beforeend', '<marker id="arrGreen" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#2f9a5c"/></marker>');
  // 전선·전구·검류계
  const wireA = 'M 96 184 L 96 150 L 30 150 L 30 300 L 36 300';
  const wireB = 'M 66 330 L 112 330 L 112 486 L 186 486';
  const wireC = 'M 294 486 L 345 486 L 345 382 L 140 382 L 140 276 L 96 276 L 96 256';
  const gw = svgEl('g', {}, svg);
  [wireA, wireB, wireC].forEach(d => svgEl('path', { d, class: 'wire thin' }, gw));
  const dots = [wireA, wireB, wireC].map(d => svgEl('path', { d, class: 'dots small' }, gw));
  const glow = svgEl('circle', { cx: 55, cy: 300, r: 80, fill: 'url(#glow)', opacity: 0 }, svg);
  svgEl('circle', { cx: 55, cy: 300, r: 20, fill: 'rgba(255,255,240,.6)', stroke: '#9aa5b1', 'stroke-width': 1.5 }, svg);
  const fil = svgEl('path', { d: 'M 47 304 L 50 292 L 55 304 L 60 292 L 63 304', fill: 'none', stroke: '#8a6b3a', 'stroke-width': 1.8 }, svg);
  svgEl('rect', { x: 44, y: 318, width: 22, height: 18, rx: 3, fill: '#a8b0b8', stroke: '#5a626b' }, svg);
  const meter = createMeter(svg, { x: 150, y: 392, w: 180, h: 112, label: null, cls: 'gmeter', showReadout: false });
  svgEl('text', { x: 240, y: 380, 'text-anchor': 'middle', class: 'lbl sm' }, svg, '검류계');

  // 이름표 상자
  const boxG = {};
  const leaders = { magnet: [[280, 50], [280, 62]], coil: [[398, 279], [382, 250]], bulb: [[54, 346], [55, 336]] };
  for (const k of Object.keys(BOXES)) {
    const [x, y] = BOXES[k];
    const g = svgEl('g', { class: 'tbox', 'data-box': k, transform: `translate(${x} ${y})` }, svg);
    svgEl('line', { x1: leaders[k][0][0] - x, y1: leaders[k][0][1] - y, x2: leaders[k][1][0] - x, y2: leaders[k][1][1] - y, class: 'leader' }, g);
    svgEl('rect', { x: 0, y: 0, width: BW, height: BH, rx: 8, class: 'tb' }, g);
    svgEl('text', { x: BW / 2, y: 23, 'text-anchor': 'middle', class: 'tbt' }, g, '?');
    boxG[k] = g;
  }

  /* ───── 장면별 그림 ───── */
  const CRANK_TIP = '바퀴(손잡이 공)를 잡고 원을 그리며 돌려요';
  let crankMsg = null;
  let rotor = null, partsG = null, waterG = null, gateEl = null, cloudG = null, grassG = null, knobEl = null, faceTxt = null;
  function buildScene() {
    sceneBg.innerHTML = ''; sceneFg.innerHTML = ''; S.parts = [];
    const src = G.source;
    sceneTitle.textContent = '무엇이 돌릴까? ' + SRC[src];
    const bgc = { crank: '#f7f1e6', fan: '#eef5fb', hydro: '#dcecf8', wind: '#d9ecfb' }[src];
    svgEl('rect', { x: 490, y: 14, width: 378, height: 458, fill: bgc }, sceneBg);
    rotor = svgEl('g', {}, sceneFg); partsG = svgEl('g', {}, sceneFg); knobEl = null; crankMsg = null; waterG = null; cloudG = null; grassG = null;
    if (src === 'crank') {
      svgEl('rect', { x: 490, y: 400, width: 378, height: 72, fill: '#d8c3a0' }, sceneBg);
      svgEl('rect', { x: 600, y: 230, width: 120, height: 170, rx: 8, fill: '#9aa5b1' }, sceneBg);
      svgEl('circle', { cx: 0, cy: 0, r: 92, fill: '#c2cad3', stroke: '#6b7682', 'stroke-width': 3 }, rotor);
      svgEl('circle', { cx: 0, cy: 0, r: 104, fill: 'transparent', class: 'crankWheel' }, rotor);
      for (let i = 0; i < 6; i++) svgEl('line', { x1: 0, y1: 0, x2: 88 * Math.cos(i * Math.PI / 3), y2: 88 * Math.sin(i * Math.PI / 3), stroke: '#8d98a3', 'stroke-width': 5 }, rotor);
      svgEl('circle', { cx: 0, cy: 0, r: 14, fill: '#56616d' }, rotor);
      svgEl('rect', { x: -6, y: -74, width: 12, height: 74, rx: 6, fill: '#6b7682' }, rotor);
      knobEl = svgEl('g', { class: 'crankKnob' }, rotor);
      svgEl('circle', { cx: 0, cy: -72, r: 34, fill: 'transparent', class: 'kgrab' }, knobEl);
      svgEl('circle', { cx: 0, cy: -72, r: 17, fill: '#c0392b', stroke: '#7b1f16', 'stroke-width': 2.5 }, knobEl);
      svgEl('circle', { cx: -5, cy: -77, r: 5, fill: '#fff', opacity: 0.5 }, knobEl);
      crankMsg = svgEl('text', { x: 679, y: 448, 'text-anchor': 'middle', class: 'shint' }, partsG, CRANK_TIP);
    } else if (src === 'fan') {
      svgEl('rect', { x: 490, y: 400, width: 378, height: 72, fill: '#cfd9e3' }, sceneBg);
      svgEl('rect', { x: 640, y: 230, width: 40, height: 170, fill: '#2b2f36' }, sceneBg);
      for (let i = 0; i < 3; i++) {
        const a = i * 120;
        svgEl('path', { d: 'M 0 -8 C 30 -14 92 -16 104 0 C 92 16 30 14 0 8 Z', fill: '#8fd3f4', stroke: '#3b8fc2', 'stroke-width': 2, transform: `rotate(${a})` }, rotor);
      }
      svgEl('circle', { cx: 0, cy: 0, r: 14, fill: '#2b2f36' }, rotor);
      // 입김을 부는 얼굴
      const face = svgEl('g', { transform: 'translate(826 220)' }, sceneFg);
      svgEl('circle', { cx: 0, cy: 0, r: 34, fill: '#ffd9b3', stroke: '#c48a5a', 'stroke-width': 2 }, face);
      svgEl('circle', { cx: -10, cy: -10, r: 3.5, fill: '#333' }, face);
      svgEl('circle', { cx: 12, cy: -10, r: 3.5, fill: '#333' }, face);
      svgEl('ellipse', { cx: -16, cy: 10, rx: 6, ry: 5, fill: '#b5543f' }, face);
      faceTxt = svgEl('text', { x: 754, y: 168, 'text-anchor': 'middle', class: 'shint' }, sceneFg, '');
    } else if (src === 'hydro') {
      svgEl('rect', { x: 490, y: 400, width: 378, height: 72, fill: '#4d9be0' }, sceneBg);
      svgEl('path', { d: 'M 490 400 Q 560 380 620 400 L 620 472 L 490 472 Z', fill: '#7fbf6a' }, sceneBg);
      svgEl('rect', { x: 800, y: 56, width: 68, height: 120, fill: '#3e8fd6' }, sceneBg);
      svgEl('path', { d: 'M 770 120 L 800 56 L 820 56 L 820 472 L 760 472 Z', fill: '#a3a9ae', stroke: '#6f767c', 'stroke-width': 2 }, sceneBg);
      gateEl = svgEl('rect', { x: 768, y: 138, width: 18, height: 26, fill: '#4a525a' }, sceneFg);
      waterG = svgEl('g', {}, sceneFg);
      svgEl('path', { d: 'M 786 152 Q 748 150 732 200', class: 'stream', id: 'streamPath' }, waterG);
      svgEl('circle', { cx: 0, cy: 0, r: 76, fill: 'none', stroke: '#7a5230', 'stroke-width': 8 }, rotor);
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5;
        svgEl('line', { x1: 0, y1: 0, x2: 76 * Math.cos(a), y2: 76 * Math.sin(a), stroke: '#8a6040', 'stroke-width': 4 }, rotor);
        svgEl('rect', { x: 66, y: -10, width: 28, height: 20, fill: '#a7784e', stroke: '#6b4a2c', transform: `rotate(${a * 180 / Math.PI})` }, rotor);
      }
      svgEl('circle', { cx: 0, cy: 0, r: 13, fill: '#5a3c22' }, rotor);
      svgEl('text', { x: 834, y: 46, 'text-anchor': 'middle', class: 'shint' }, sceneFg, '댐');
    } else {
      svgEl('path', { d: 'M 490 420 Q 640 330 868 410 L 868 472 L 490 472 Z', fill: '#79b35f' }, sceneBg);
      cloudG = svgEl('g', {}, sceneBg);
      for (const [cx, cy, s] of [[560, 80, 1], [760, 120, 0.8], [880, 60, 0.9]]) {
        const c = svgEl('g', { 'data-x': cx, 'data-y': cy, transform: `translate(${cx} ${cy}) scale(${s})` }, cloudG);
        svgEl('ellipse', { cx: 0, cy: 0, rx: 42, ry: 18, fill: '#fff' }, c); svgEl('ellipse', { cx: 18, cy: -12, rx: 24, ry: 16, fill: '#fff' }, c);
      }
      svgEl('path', { d: 'M 652 226 L 668 226 L 676 400 L 644 400 Z', fill: '#f4f6f8', stroke: '#b9c2cb' }, sceneBg);
      grassG = svgEl('g', {}, sceneFg);
      for (let i = 0; i < 14; i++) { const x = 500 + i * 26, y = 430 - Math.sin(i * 0.5) * 8; svgEl('path', { d: `M ${x} ${y} q 2 -14 0 -22`, class: 'grass', 'data-x': x, 'data-y': y }, grassG); }
      for (let i = 0; i < 3; i++) svgEl('path', { d: 'M 0 -6 C 30 -10 120 -6 140 0 C 120 4 30 6 0 6 Z', fill: '#fbfcfd', stroke: '#9aa6b2', 'stroke-width': 1.5, transform: `rotate(${i * 120 - 90})` }, rotor);
      svgEl('circle', { cx: 0, cy: 0, r: 13, fill: '#e3e8ee', stroke: '#9aa6b2' }, rotor);
    }
  }

  /* ───── 조작 ───── */
  const toSvg = e => { const m = svg.getScreenCTM(); return m ? { x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d } : { x: 0, y: 0 }; };
  svg.addEventListener('pointerdown', e => {
    if (app.locked) return;
    const box = e.target.closest('.tbox');
    if (box && S.sel) { placeTag(S.sel, box.dataset.box); return; }
    if (!e.target.closest('.crankKnob, .crankWheel')) return;
    if (app.paused) { toast('일시정지 중이에요. ▶ 재생을 눌러요'); return; }
    e.preventDefault(); svg.setPointerCapture(e.pointerId);
    const p = toSvg(e);
    S.crankDrag = { id: e.pointerId, a: Math.atan2(p.y - RC[1], p.x - RC[0]) };
    svg.classList.add('dragging'); sfx.pick();
  });
  svg.addEventListener('pointermove', e => {
    if (!S.crankDrag || e.pointerId !== S.crankDrag.id || app.paused || app.locked) return;
    const p = toSvg(e), a = Math.atan2(p.y - RC[1], p.x - RC[0]);
    if (Math.hypot(p.x - RC[0], p.y - RC[1]) < 16) return;   // 바퀴 한가운데에서는 각도가 튀므로 무시
    let da = a - S.crankDrag.a; S.crankDrag.a = a;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    S.th += da; S.dragAcc += Math.abs(da);
    G.turnsCrank += Math.abs(da) / (2 * Math.PI);
  });
  const endDrag = e => { if (!S.crankDrag || (e && e.pointerId !== S.crankDrag.id)) return; S.crankDrag = null; svg.classList.remove('dragging'); sfx.drop(); mark(); };
  svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag); svg.addEventListener('lostpointercapture', endDrag);

  function holdBtn(el, on, off) {
    const start = e => { if (app.locked) return; if (e) e.preventDefault(); if (app.paused) { toast('일시정지 중이에요. ▶ 재생을 눌러요'); return; } on(); el.classList.add('on'); S.holdMin = 0.5; };
    const stop = () => { off(); el.classList.remove('on'); };
    el.addEventListener('pointerdown', e => { el.setPointerCapture && el.setPointerCapture(e.pointerId); start(e); });
    el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop); el.addEventListener('lostpointercapture', stop);
    el.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
    el.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });
  }
  holdBtn($('#crankBtn'), () => { S.cranking = true; S.stopReq = false; sfx.soft(); }, () => { S.stopReq = true; });
  holdBtn($('#blowBtn'), () => { S.blowing = true; S.stopReq = false; sfx.blow(); }, () => { S.stopReq = true; });
  svg.addEventListener('keydown', e => {
    if (e.key !== ' ' || e.repeat) return; e.preventDefault();
    if (app.locked || app.paused) return;
    if (G.source === 'crank') { S.cranking = true; S.stopReq = false; } else if (G.source === 'fan') { S.blowing = true; S.stopReq = false; }
  });
  svg.addEventListener('keyup', e => { if (e.key === ' ') S.stopReq = true; });

  const srcBtn = { crank: '#srcCrank', fan: '#srcFan', hydro: '#srcHydro', wind: '#srcWind' };
  Object.entries(srcBtn).forEach(([k, sel]) => $(sel).addEventListener('click', () => setSource(k)));
  function setSource(k, quiet = false) {
    if (app.locked && !quiet) return;
    if (G.source === k && !quiet) return;
    G.source = k; S.cranking = false; S.blowing = false; S.crankDrag = null;
    Object.entries(srcBtn).forEach(([kk, sel]) => $(sel).setAttribute('aria-pressed', kk === k));
    document.querySelectorAll('#paneGen .ctl').forEach(c => { c.hidden = c.dataset.src !== k; });
    buildScene(); paintPlant();
    if (!quiet) { sfx.whoosh(); sfx.soft(); mark(); }
  }
  const rng = (id, out, fmt, key) => {
    const el = $(id);
    el.addEventListener('input', () => { if (app.locked) return; G[key] = +el.value; $(out).textContent = fmt(+el.value); paintRange(el); sfx.tickv(+el.value / +el.max); mark(); });
  };
  const paintRange = el => el.style.setProperty('--fill', `${((+el.value - +el.min) / (+el.max - +el.min)) * 100}%`);
  rng('#blowLevel', '#blowOut', v => BLOW_NAME[v], 'blowLevel');
  rng('#hydroGate', '#gateOut', v => `${v} %`, 'hydroGate');
  rng('#windSpeed', '#windOut', v => `${v} %`, 'windSpeed');

  // 이름표
  function renderTray() {
    $('#tagTray').innerHTML = TAGS.filter(t => !G.tags[t.k]).map(t => `<button class="btn tag${S.sel === t.k ? ' sel' : ''}" data-tag="${t.k}">🏷 ${t.t}</button>`).join('')
      || '<span class="small ok">이름표를 모두 붙였어요! ✓</span>';
    for (const k of Object.keys(boxG)) {
      const g = boxG[k], done = G.tags[k];
      g.classList.toggle('done', done); g.classList.toggle('ready', !!S.sel && !done);
      g.querySelector('.tbt').textContent = done ? TAGS.find(t => t.k === k).t : '?';
    }
  }
  function placeTag(tag, box) {
    if (app.locked) return;
    S.sel = null;
    if (G.tags[box]) { renderTray(); return; }
    if (tag === box) { G.tags[box] = true; sfx.tagOk(); toast(`'${TAGS.find(t => t.k === tag).t}' 이름표를 붙였어요`); }
    else { sfx.tagBad(); toast('그 상자 옆 부품을 다시 살펴봐요. 이름표가 돌아갔어요'); }
    renderTray(); mark();
  }
  let ghost = null;
  $('#tagTray').addEventListener('pointerdown', e => {
    const b = e.target.closest('.tag'); if (!b || app.locked) return;
    e.preventDefault();
    const tag = b.dataset.tag, x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const mv = ev => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) {
        moved = true; ghost = b.cloneNode(true); ghost.classList.add('ghost'); document.body.appendChild(ghost); sfx.pick();
        S.sel = tag; renderTray();
      }
      if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
    };
    const up = ev => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (ghost) { ghost.remove(); ghost = null; }
      if (!moved) { S.sel = S.sel === tag ? null : tag; sfx.soft(); renderTray(); if (S.sel) toast('이제 알맞은 부품 옆 빈 상자(?)를 눌러요'); return; }
      const p = toSvg(ev);
      const hit = Object.keys(BOXES).find(k => { const [x, y] = BOXES[k]; return p.x >= x - 14 && p.x <= x + BW + 14 && p.y >= y - 14 && p.y <= y + BH + 14; });
      if (hit) placeTag(tag, hit); else { S.sel = null; sfx.drop(); renderTray(); }
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });

  // 발전소 칩
  function paintPlant() {
    const p = G.source;
    const show = (p === 'hydro' || p === 'wind') && G.plantRan[p];
    $('#plantCard').hidden = !show;
    if (!show) return;
    $('#plantQ').textContent = `${p === 'hydro' ? '수력' : '풍력'} 발전소에서 발전기를 돌리는 것은?`;
    $('#plantChips').innerHTML = PLANT_OPTS[p].map((t, k) => `<button class="chip" data-k="${k}" aria-pressed="${G.plantChips[p] === k}">${t}</button>`).join('');
    const fb = $('#plantFb');
    if (check(p, G.plantChips[p])) { fb.textContent = '맞아요!'; fb.className = 'fb ok'; } else if (!fb.dataset.keep) { fb.textContent = ''; fb.className = 'fb'; }
    delete fb.dataset.keep;
  }
  $('#plantChips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b || app.locked) return;
    const p = G.source, k = +b.dataset.k, fb = $('#plantFb');
    if (check(p, k)) { G.plantChips[p] = k; sfx.chipOk(); }
    else { G.plantChips[p] = null; G.plantWrong[p] = k; sfx.chipBad(); fb.textContent = '장면에서 무엇이 날개를 돌리는지 보세요'; fb.className = 'fb no'; fb.dataset.keep = '1'; }
    paintPlant();
    if (!check(p, k)) { const nb = $(`#plantChips .chip[data-k="${k}"]`); nb && nb.classList.add('shake'); }
    else if (!(check('hydro', G.plantChips.hydro) && check('wind', G.plantChips.wind))) toast(p === 'hydro' ? '이번에는 🌬 풍력 발전소도 돌려 봐요' : '이번에는 💧 수력 발전소도 돌려 봐요');
    mark();
  });

  $('#historyBtn').addEventListener('click', e => {
    e.stopPropagation();
    const pop = $('#historyPop');
    if (!pop.hidden) { pop.hidden = true; return; }
    const r = $('#historyBtn').getBoundingClientRect();
    pop.style.top = Math.max(8, r.top - 210) + 'px'; pop.hidden = false; G.showHistory = true; sfx.soft(); mark();
  });
  $('#historyClose').addEventListener('click', () => { $('#historyPop').hidden = true; sfx.softLow(); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#historyPop, #historyBtn')) $('#historyPop').hidden = true; });

  /* ───── 매 프레임 ───── */
  function particles(dt, run) {
    const src = G.source, low = app.quality === 'low';
    const rate = src === 'fan' ? (S.blowing ? 30 * G.blowLevel : 0) : src === 'hydro' ? G.hydroGate * 0.6 : src === 'wind' ? G.windSpeed * 0.45 : 0;
    if (run && rate > 0) {
      S.spawn = (S.spawn || 0) + rate * dt * (low ? 0.4 : 1);
      while (S.spawn >= 1) {
        S.spawn -= 1;
        const el = svgEl(src === 'hydro' ? 'circle' : 'path', src === 'hydro' ? { r: 3 + Math.random() * 2.5, class: 'drop' } : { d: 'M 0 0 h -22', class: 'windp' }, sceneFg);
        const p = src === 'hydro'
          ? { el, x: 784, y: 146 + Math.random() * 12, vx: -55 - G.hydroGate * 0.55, vy: 0, life: 2.4 }
          : src === 'fan' ? { el, x: 790, y: 220 + (Math.random() - 0.5) * 60, vx: -260 - 80 * G.blowLevel, vy: (Math.random() - 0.5) * 40, life: 1.2 }
            : { el, x: 880, y: 60 + Math.random() * 380, vx: -120 - G.windSpeed * 4, vy: 0, life: 4 };
        S.parts.push(p);
      }
    }
    if (!run) return;
    for (const p of S.parts) {
      p.life -= dt;
      if (G.source === 'hydro') { p.vy += 520 * dt; if (p.y > 460) p.life = 0; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (G.source === 'fan' && p.x < 700) p.life = Math.min(p.life, 0.15);
      p.el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      p.el.style.opacity = Math.min(1, p.life * 3);
      if (p.life <= 0 || p.x < 470) p.el.remove();
    }
    S.parts = S.parts.filter(p => p.life > 0 && p.x >= 470);
  }
  function frame(dt, run) {
    const src = G.source;
    if (run && dt > 0) {
      // 회전 빠르기 ω (1초에 몇 바퀴)
      S.holdMin -= dt;
      if (S.stopReq && S.holdMin <= 0) { S.cranking = false; S.blowing = false; S.stopReq = false; mark(); }
      let target = 0, tau = 1.5;
      if (S.crankDrag) {
        const r = S.dragAcc / (2 * Math.PI * dt); S.dragAcc = 0;
        S.w += (Math.min(5, r) - S.w) * (1 - Math.exp(-dt / 0.15));
        S.slowT = S.w < 0.6 ? (S.slowT || 0) + dt : 0;
      } else {
        if (src === 'crank' && S.cranking) { target = 2.5; tau = 0.6; }
        if (src === 'fan' && S.blowing) { target = BLOW[G.blowLevel]; tau = 0.6; }
        if (src === 'hydro') target = 0.045 * G.hydroGate;
        if (src === 'wind') target = 0.04 * G.windSpeed;
        if (target > S.w) tau = 0.6; else if (target === 0) tau = 1.0;   // 손을 떼면 약 1초 동안 느려지며 멈춤
        S.slowT = 0;
        S.w += (target - S.w) * (1 - Math.exp(-dt / tau));
        if (S.w < 0.02 && target === 0) S.w = 0;
        const dth = 2 * Math.PI * S.w * dt;
        S.th += dth;
        if (src === 'crank') G.turnsCrank += S.w * dt;
      }
      S.w = Math.min(5, S.w);
      if (src === 'hydro' || src === 'wind') {
        G.plantRun[src] += S.w * dt;
        if (G.plantRun[src] >= 1 && !G.plantRan[src]) { G.plantRan[src] = true; paintPlant(); sfx.rise(); mark(); }
      }
      // 눈금·밝기
      // 코일 면이 자기장과 나란할 때(그림에서 가장 넓게 보일 때) 가장 큼
      S.Gv = Math.min(20, 4 * S.w) * (0.85 + 0.15 * Math.abs(Math.cos(S.th)));
      S.B = Math.min(100, BRIGHT_K * S.w * S.w);
      if (S.B < 0.5) S.B = 0;
      const lit = S.B > 5;
      if (lit && !S.wasLit) sfx.bulbOn();
      S.wasLit = lit;
      if (src === 'crank' && lit && !G.crankLitAny) { G.crankLitAny = true; mark(); }
      if (src === 'crank' && G.crankLitAny && G.turnsCrank >= 3 && !G.crankLit) { G.crankLit = true; mark(); }
      if (src === 'fan') { const gs = Math.round(S.Gv); if (gs > G.fanMaxG) { G.fanMaxG = gs; if (gs >= 5) mark(); } }
      G.maxBright = Math.max(G.maxBright, S.B);
      // 4분의 1바퀴마다 '틱'
      const q = Math.floor(S.th / (Math.PI / 2));
      if (q !== S.quarter) { S.quarter = q; if (S.w > 0.05) sfx.crankTick(Math.min(1, S.w / 5)); }
      S.sceneT += dt;
    }
    // 소리(불기·물·바람)
    const amb = src === 'fan' ? (S.blowing ? 0.4 + G.blowLevel * 0.15 : 0) : src === 'hydro' ? G.hydroGate / 100 : src === 'wind' ? G.windSpeed / 100 : 0;
    ambient(run && app.tab === 'gen' ? amb : 0);
    particles(dt, run);
    // 그리기
    const c = Math.cos(S.th), h = 84 * c, x0 = 200, x1 = 380;
    const dLoop = `M ${x0} ${AY} L ${x0} ${AY - h} L ${x1} ${AY - h} L ${x1} ${AY + h} L ${x0} ${AY + h} Z`;
    coilFront.setAttribute('d', dLoop); coilPlane.setAttribute('d', dLoop); coilBack.setAttribute('d', dLoop);
    coilFront.style.opacity = 0.35 + 0.65 * Math.abs(c);
    ringGap.setAttribute('y1', AY + 15 * Math.sin(S.th)); ringGap.setAttribute('y2', AY + 15 * Math.sin(S.th));
    rotArr.style.opacity = S.w > 0.1 ? Math.min(1, S.w) : 0;
    if (rotor) rotor.setAttribute('transform', `translate(${RC[0]} ${RC[1]}) rotate(${(S.th * 180 / Math.PI) % 360})`);
    if (src === 'hydro' && waterG) {
      const sp = waterG.querySelector('.stream');
      sp.style.strokeWidth = 2 + G.hydroGate * 0.16; sp.style.opacity = G.hydroGate > 0 ? 0.85 : 0;
      gateEl.setAttribute('y', 138 - G.hydroGate * 0.2);
    }
    if (src === 'wind' && cloudG && run) {
      for (const c2 of cloudG.children) { let x = +c2.dataset.x - (6 + G.windSpeed * 0.5) * dt; if (x < 440) x = 920; c2.dataset.x = x; c2.setAttribute('transform', `translate(${x} ${c2.dataset.y})`); }
      const sw = G.windSpeed / 100;
      for (const gr of grassG.children) gr.setAttribute('d', `M ${gr.dataset.x} ${gr.dataset.y} q ${-2 - 10 * sw + Math.sin(S.sceneT * 6 + +gr.dataset.x) * 3 * sw} -12 ${-4 - 14 * sw} -22`);
    }
    if (src === 'fan' && faceTxt) faceTxt.textContent = S.blowing ? '후—' : '';
    meter.set(S.Gv); meter.update(run ? dt : 0);
    const shownG = meter.shown;
    const op = shownG === 0 ? 0 : Math.min(1, 0.35 + shownG / 12);
    S.dot = (S.dot || 0) - S.Gv * 8 * (run ? dt : 0);
    dots.forEach(p => { p.style.strokeDashoffset = S.dot; p.style.opacity = op; });
    const b = S.B / 100;
    glow.setAttribute('opacity', (b > 0.005 ? Math.min(1, 1.15 * Math.sqrt(b)) : 0).toFixed(3));
    fil.setAttribute('stroke', b > 0.05 ? '#ffd84a' : '#8a6b3a');
    if (crankMsg) {
      const slow = S.crankDrag && S.slowT > 1;
      const t = slow ? '조금 더 빨리 돌려 봐요! (1초에 1바퀴쯤)' : CRANK_TIP;
      if (crankMsg.textContent !== t) { crankMsg.textContent = t; crankMsg.classList.toggle('warn', slow); }
    }
    const only = !!G.crankLit;
    if ($('#genOnly').hidden === only) $('#genOnly').hidden = !only;
    $('#spdVal').textContent = `1초에 ${(Math.round(S.w * 10) / 10).toFixed(1)}바퀴`;
    $('#genGVal').textContent = shownG === 0 ? '0' : '+' + shownG;
    $('#genBVal').textContent = `${Math.round(S.B)} %`;
    $('#crankTurns').textContent = Math.floor(G.turnsCrank);
  }
  function ambient(level) {
    if (level > 0.01) {
      if (!S.amb) S.amb = sfx.ambient();
      S.amb.set(Math.min(1, level));
    } else if (S.amb) { S.amb.stop(); S.amb = null; }
  }

  function reset() {
    S.w = 0; S.th = 0; S.crankDrag = null; S.cranking = false; S.blowing = false; S.stopReq = false;
    G.hydroGate = 0; G.windSpeed = 0; G.blowLevel = 2;
    syncInputs(); setSource('crank', true);
  }
  function syncInputs() {
    $('#blowLevel').value = G.blowLevel; $('#blowOut').textContent = BLOW_NAME[G.blowLevel];
    $('#hydroGate').value = G.hydroGate; $('#gateOut').textContent = `${G.hydroGate} %`;
    $('#windSpeed').value = G.windSpeed; $('#windOut').textContent = `${G.windSpeed} %`;
    ['#blowLevel', '#hydroGate', '#windSpeed'].forEach(s => paintRange($(s)));
  }
  const pt = (x, y) => { const m = svg.getScreenCTM(); return m ? { x: m.e + m.a * x, y: m.f + m.d * y } : null; };

  return {
    G,
    init() { syncInputs(); setSource(G.source, true); renderTray(); },
    frame, reset,
    deactivate() { ambient(0); S.cranking = false; S.blowing = false; S.crankDrag = null; },
    stopInput() { S.crankDrag = null; S.cranking = false; S.blowing = false; ambient(0); svg.classList.remove('dragging'); },
    cancelSel() { if (S.sel) { S.sel = null; renderTray(); } },
    done: {
      parts: () => G.tags.magnet && G.tags.coil && G.tags.bulb,
      crank: () => G.crankLit,
      blow: () => G.fanMaxG >= 5,
      plants: () => G.plantRan.hydro && G.plantRan.wind && check('hydro', G.plantChips.hydro) && check('wind', G.plantChips.wind),
    },
    hintState: () => ({ source: G.source, w: S.w, ran: G.plantRan, chipsOk: { hydro: check('hydro', G.plantChips.hydro), wind: check('wind', G.plantChips.wind) }, turns: G.turnsCrank }),
    firstEmptyBox: () => { const k = ['magnet', 'coil', 'bulb'].find(b => !G.tags[b]); return k ? boxG[k] : null; },
    knobPoint: () => { const a = S.th - Math.PI / 2; return pt(RC[0] + 72 * Math.cos(a), RC[1] + 72 * Math.sin(a)); },
    bridge: () => ({ genTags: { ...G.tags }, genSource: G.source, genSpeed: Math.round(S.w * 10) / 10, genMeter: meter.shown, genBright: Math.round(S.B),
      crankTurns: Math.floor(G.turnsCrank),
      plantChips: { hydro: G.plantChips.hydro != null ? { pick: G.plantChips.hydro, ok: true } : G.plantWrong.hydro != null ? { pick: G.plantWrong.hydro, ok: false } : null,
        wind: G.plantChips.wind != null ? { pick: G.plantChips.wind, ok: true } : G.plantWrong.wind != null ? { pick: G.plantWrong.wind, ok: false } : null } }),
    snapshot: () => ({ tags: G.tags, source: G.source, turnsCrank: Math.round(G.turnsCrank * 100) / 100, crankLit: G.crankLit, crankLitAny: !!G.crankLitAny, fanMaxG: G.fanMaxG,
      hydroGate: G.hydroGate, windSpeed: G.windSpeed, plantRun: G.plantRun, plantRan: G.plantRan, plantChips: G.plantChips, blowLevel: G.blowLevel, showHistory: G.showHistory }),
    restore(s) {
      if (!s) return;
      if (s.tags) Object.keys(G.tags).forEach(k => { G.tags[k] = !!s.tags[k]; });
      if (SRC[s.source]) G.source = s.source;
      G.turnsCrank = +s.turnsCrank || 0; G.crankLit = !!s.crankLit; G.crankLitAny = !!s.crankLitAny; G.fanMaxG = +s.fanMaxG || 0;
      G.hydroGate = Math.max(0, Math.min(100, +s.hydroGate || 0)); G.windSpeed = Math.max(0, Math.min(100, +s.windSpeed || 0));
      G.blowLevel = [1, 2, 3].includes(+s.blowLevel) ? +s.blowLevel : 2;
      if (s.plantRun) G.plantRun = { hydro: +s.plantRun.hydro || 0, wind: +s.plantRun.wind || 0 };
      if (s.plantRan) G.plantRan = { hydro: !!s.plantRan.hydro, wind: !!s.plantRan.wind };
      if (s.plantChips) G.plantChips = { hydro: Number.isInteger(s.plantChips.hydro) ? s.plantChips.hydro : null, wind: Number.isInteger(s.plantChips.wind) ? s.plantChips.wind : null };
      G.showHistory = !!s.showHistory;
    },
  };
}
