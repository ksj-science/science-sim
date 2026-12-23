// 파동의 발생과 전달 — 단계 전환·조작 패널·SimBridge·잠금
import { sound } from '../../lib/sound.js';
import { paintRange, toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { Pond } from './pond.js';
import { Spring, TENSION_NAME } from './spring.js';

const UNIT = '22-2-3-2-01-old';
SimBridge.init(UNIT);

const $ = id => document.getElementById(id);
const root = document.documentElement;
const isLocked = () => root.classList.contains('sim-locked');
let stage = 'pond';
let quality = (navigator.hardwareConcurrency || 4) <= 2 ? 'low' : 'high';
// 미션 판정용 기록(한 번 해 본 것은 남김 — 재생 중 자 끝 이름이 지워져도 잰 기록은 유지)
const REC = { dotsViewed: false, rulerWave: false, rulerAmp: false, graphMeasured: false, ampChanged: false, perChanged: false };

// ───────── SimBridge: 0.15초 단위로 모아서 보냄 ─────────
let bridgeDirty = true;
const markDirty = () => { bridgeDirty = true; };
const r2 = v => Math.round(v * 100) / 100;
const r1 = v => Math.round(v * 10) / 10;
function collect() {
  const p = pond, s = spring;
  const dt = s.graphDt();
  return {
    stage,
    dropCount: p.rec.dropCount,
    duckSideShiftCm: r1(p.rec.duckSideShiftCm),
    duckHeightCm: r1(p.duckH) || 0,
    leafWaveArrived: p.rec.leafWaveArrived,
    trailViewed: p.rec.trailViewed,
    shakeMode: s.mode,
    amplitude: r2(s.A),
    period: r2(s.T),
    frequency: r2(1 / s.T),
    tension: s.tension,
    rulerDx: s.ruler.used ? r2(s.rulerDx()) : '',
    rulerDy: s.ruler.used ? r2(s.rulerDy()) : '',
    rulerSnap: s.ruler.used ? s.rulerSnap() : '',
    ribbonX: r2(s.ribbonX),
    ribbonY: r2(s.yAt(s.ribbonX)) || 0,
    graphDt: dt == null ? '' : r2(dt),
    missionWavelength: s.rec.missionWavelength,
    missionAmplitude: s.rec.missionAmplitude,
    missionPeriod: s.rec.missionPeriod,
    photoCount: s.rec.photoCount,
    paused: stage === 'pond' ? !p.playing : !s.playing,
    dotsViewed: REC.dotsViewed,
    rulerWaveMeasured: REC.rulerWave,
    rulerAmpMeasured: REC.rulerAmp,
    missionsDone: MDONE.size,
  };
}
let lastSent = '';
setInterval(() => {
  if (isLocked()) return;
  const st = collect();
  const js = JSON.stringify(st);
  if (js !== lastSent || bridgeDirty) { lastSent = js; bridgeDirty = false; SimBridge.setState(st); }
}, 150);
setInterval(() => { if (guide) checkMissions(); }, 200);

// ───────── 두 단계 ─────────
const pond = new Pond({ onChange: markDirty, isLocked });
const spring = new Spring({ onChange: markDirty, isLocked });
window.__sim = { pond, spring };   // 검수용 (값 읽기)
pond.onLowFps = () => { setQuality('low'); toast('화면이 느려서 그래픽 품질을 낮음으로 바꿨어요', 2600); };
if (quality === 'low') { pond.setQuality('low'); spring.setQuality('low'); }
$('qualityLbl').textContent = quality === 'high' ? '품질 높음' : '품질 낮음';

// 효과음 (틱은 0.08초에 한 번까지)
let lastTick = 0;
const tick = v => { const n = performance.now(); if (n - lastTick < 80) return; lastTick = n; sound.tick(v); };

// ───────── 탭 ─────────
function setStage(s, withSound = true) {
  if (s === stage) { if (withSound) sound.soft(); flashView(); return; }
  stage = s;
  $('viewPond').hidden = s !== 'pond';
  $('viewSpring').hidden = s !== 'spring';
  $('tabPond').setAttribute('aria-selected', s === 'pond');
  $('tabSpring').setAttribute('aria-selected', s === 'spring');
  pond.active = s === 'pond';
  spring.active = s === 'spring';
  if (withSound) sound.whoosh();
  requestAnimationFrame(() => { pond.resize(); spring.resize(); pond.dirty = true; });
  markDirty();
  if (guide) { closeMissions(); renderMissions(); }
}
function flashView() {
  const el = stage === 'pond' ? $('pondScene') : $('boardCard');
  el.animate([{ boxShadow: '0 0 0 4px rgba(30,127,214,.5)' }, { boxShadow: '0 0 0 0 rgba(30,127,214,0)' }], { duration: 500 });
}
$('tabPond').addEventListener('click', () => !isLocked() && setStage('pond'));
$('tabSpring').addEventListener('click', () => !isLocked() && setStage('spring'));

// ───────── 위 띠 단추 ─────────
$('btnMute').textContent = sound.muted ? '🔇' : '🔊';
$('btnMute').addEventListener('click', () => {
  const m = sound.toggleMute();
  $('btnMute').textContent = m ? '🔇' : '🔊';
  if (!m) sound.click();
});
function setQuality(q) {
  quality = q;
  pond.setQuality(q); spring.setQuality(q);
  $('qualityLbl').textContent = q === 'high' ? '품질 높음' : '품질 낮음';
}
$('btnQuality').addEventListener('click', () => {
  if (isLocked()) return;
  setQuality(quality === 'high' ? 'low' : 'high');
  sound.click();
  toast(quality === 'high' ? '그래픽 품질: 높음 (물결이 더 매끄러워요)' : '그래픽 품질: 낮음 (느린 기기에서 더 부드러워요)');
});
const modal = $('helpModal');
const openHelp = () => { modal.hidden = false; sound.soft(); $('btnHelpClose').focus(); };
const closeHelp = () => { if (!modal.hidden) { modal.hidden = true; sound.click(); } };
$('btnHelp').addEventListener('click', openHelp);
$('btnHelpClose').addEventListener('click', closeHelp);
modal.addEventListener('pointerdown', e => { if (e.target === modal) closeHelp(); });

$('btnReset').addEventListener('click', () => {
  if (isLocked()) return;
  sound.reset();
  if (stage === 'pond') { pond.reset(); syncPondUi(); toast('연못을 처음 상태로 되돌렸어요'); }
  else { resetSpring(); toast('용수철 실험실을 처음 상태로 되돌렸어요'); }
  markDirty();
});

// ───────── ① 연못 조작 ─────────
function syncPondUi() {
  $('strength').value = pond.strength; paintRange($('strength'));
  $('btnRain').setAttribute('aria-pressed', pond.rain);
  $('btnTrail').setAttribute('aria-pressed', pond.showTrail);
  $('btnDots').setAttribute('aria-pressed', pond.showDots);
  $('pondSlow').setAttribute('aria-pressed', pond.slow);
  setPlayBtn($('pondPlayBtn'), pond.playing);
}
function setPlayBtn(btn, playing) {
  btn.innerHTML = playing ? '⏸<span class="lbl">일시정지</span>' : '▶<span class="lbl">재생</span>';
  btn.classList.toggle('primary', !playing);
}
const guard = fn => (...a) => { if (!isLocked()) fn(...a); };
$('btnDrop').addEventListener('click', guard(() => { pond.dropCenter(); if (!pond.playing) toast('일시정지 중이에요. 재생하면 물방울이 떨어져요'); }));
$('btnRain').addEventListener('click', guard(() => {
  pond.setRain(!pond.rain);
  pond.rain ? sound.on() : sound.off();
  syncPondUi(); markDirty();
}));
$('strength').addEventListener('input', guard(() => {
  pond.setStrength(+$('strength').value); paintRange($('strength')); tick((+$('strength').value - 1) / 2); markDirty();
}));
$('btnTrail').addEventListener('click', guard(() => { pond.setTrail(!pond.showTrail); pond.showTrail ? sound.on() : sound.off(); syncPondUi(); }));
$('btnDots').addEventListener('click', guard(() => { pond.setDots(!pond.showDots); if (pond.showDots) REC.dotsViewed = true; pond.showDots ? sound.on() : sound.off(); syncPondUi(); markDirty(); }));
$('btnCalm').addEventListener('click', guard(() => { pond.calm(); sound.reset(); syncPondUi(); markDirty(); }));
$('pondPlayBtn').addEventListener('click', guard(() => { pond.playing = !pond.playing; pond.playing ? sound.on() : sound.off(); syncPondUi(); markDirty(); }));
$('pondSlow').addEventListener('click', guard(() => { pond.slow = !pond.slow; sound.click(); syncPondUi(); }));
$('pondView').addEventListener('click', guard(() => { pond.resetView(); sound.whoosh(); }));

// 단계 끝 안내 (처음 한 번)
let pondDone = false;
function checkPondDone() {
  if (pondDone || pond.rec.dropCount < 3 || !pond.rec.leafWaveArrived) return;
  pondDone = true;
  showPondDone();
  sound.chime();
}
function showPondDone() {
  $('pondQText').innerHTML = '오리와 나뭇잎은 물결을 따라 밀려갔나요? 이제 <b>[② 용수철 실험실]</b>에서 파동을 재 봐요.';
  $('pondQuestion').classList.add('done');
  $('tabSpring').classList.add('flash');
  setTimeout(() => $('tabSpring').classList.remove('flash'), 3000);
}

// ───────── ② 실험실 조작 ─────────
function syncSpringUi() {
  const s = spring;
  $('modeAuto').setAttribute('aria-pressed', s.mode === 'auto' && s.running);
  $('modeHand').setAttribute('aria-pressed', s.mode === 'hand');
  $('ampField').classList.toggle('off', s.mode !== 'auto');
  $('perField').classList.toggle('off', s.mode !== 'auto');
  $('handNote').hidden = s.mode !== 'hand';
  $('amp').value = s.A.toFixed(2); paintRange($('amp'));
  $('per').value = s.T.toFixed(2); paintRange($('per'));
  if (s.mode === 'auto') {
    $('ampOut').textContent = `${s.A.toFixed(2)} m`;
    $('perOut').textContent = `${s.T.toFixed(2)} 초`;
    $('freqOut').textContent = `${(1 / s.T).toFixed(2)} Hz`;
  } else {
    $('ampOut').textContent = '그래프에서 재 보세요';
    $('perOut').textContent = '그래프에서 재 보세요';
    $('freqOut').textContent = '– Hz';
  }
  document.querySelectorAll('[data-tension]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tension === s.tension));
  $('btnLabels').setAttribute('aria-pressed', s.showLabels);
  $('btnRibbonTrail').setAttribute('aria-pressed', s.showRibbonTrail);
  $('springSlow').setAttribute('aria-pressed', s.slow);
  setPlayBtn($('springPlayBtn'), s.playing);
  ['mWave', 'mAmp', 'mPer'].forEach((id, i) => $(id).classList.toggle('ok', [s.rec.missionWavelength, s.rec.missionAmplitude, s.rec.missionPeriod][i]));
}
spring.onModeUi = () => { syncSpringUi(); markDirty(); };
$('modeAuto').addEventListener('click', guard(() => {
  if (spring.setMode('auto')) { sound.on(); toast('자동으로 흔들기 시작!'); } else sound.soft();
  syncSpringUi(); markDirty();
}));
$('modeHand').addEventListener('click', guard(() => {
  if (spring.setMode('hand')) { sound.off(); toast('왼쪽 장갑 손잡이를 위아래로 끌어 흔들어 보세요', 2400); } else sound.soft();
  syncSpringUi(); markDirty();
}));
$('amp').addEventListener('input', guard(() => {
  spring.setA(+$('amp').value);
  REC.ampChanged = true;
  ghostAmp();
  tick((+$('amp').value - 0.1) / 0.5); syncSpringUi(); markDirty();
}));
$('per').addEventListener('input', guard(() => {
  spring.setT(+$('per').value);
  REC.perChanged = true;
  tick(1 - (+$('per').value - 0.25) / 1.75); syncSpringUi(); markDirty();
}));
document.querySelectorAll('[data-tension]').forEach(b => b.addEventListener('click', guard(() => {
  if (spring.setTension(b.dataset.tension)) { tick(0.5); toast(`용수철을 '${TENSION_NAME[spring.tension]}' 걸고 처음부터 흔들어요`); }
  else sound.soft();
  syncSpringUi(); markDirty();
})));
$('btnLabels').addEventListener('click', guard(() => { spring.showLabels = !spring.showLabels; sound.click(); syncSpringUi(); }));
$('btnRibbonTrail').addEventListener('click', guard(() => { spring.showRibbonTrail = !spring.showRibbonTrail; sound.click(); syncSpringUi(); }));
$('btnShoot').addEventListener('click', guard(() => { spring.shoot(); syncSpringUi(); }));
$('springPlayBtn').addEventListener('click', guard(() => { spring.playing = !spring.playing; spring.playing ? sound.on() : sound.off(); syncSpringUi(); markDirty(); }));
$('springStep').addEventListener('click', guard(() => {
  if (spring.playing) { spring.playing = false; syncSpringUi(); }
  spring.stepOnce(); sound.tick(0.6); markDirty();
}));
$('springSlow').addEventListener('click', guard(() => { spring.slow = !spring.slow; sound.click(); syncSpringUi(); }));
$('springStop').addEventListener('click', guard(() => {
  spring.stopSpring(); sound.reset(); toast('용수철을 멈췄어요. [자동으로 흔들기]를 누르면 다시 흔들어요', 2600);
  syncSpringUi(); markDirty();
}));
function resetSpring() {
  const rec = spring.rec;
  spring.defaults();
  spring.rec = rec;   // 조건 체크·촬영 횟수는 유지
  syncSpringUi();
}

// 진폭을 바꾸면 '파장 그대로'를 비교하도록 바꾸기 전 모양을 잠깐 흐리게 겹쳐 보여 줌
let ghostTimer = 0;
function ghostAmp() {
  if (!spring.ghost) {
    const L = spring.layout; if (!L) return;
    const pts = [];
    for (let x = 0; x <= 3.0001; x += 0.01) pts.push([x, spring.yAt(x)]);
    spring.ghost = pts;
  }
  clearTimeout(ghostTimer);
  ghostTimer = setTimeout(() => { spring.ghost = null; }, 1400);
}
const drawOrig = spring.draw.bind(spring);
spring.draw = function () {
  drawOrig();
  if (!this.ghost || !this.layout) return;
  const c = this.bctx, L = this.layout;
  c.save();
  c.strokeStyle = 'rgba(120, 120, 140, .55)'; c.lineWidth = 3; c.setLineDash([3, 4]);
  c.beginPath(); this.ghost.forEach(([x, y], i) => (i ? c.lineTo(L.X(x), L.Y(y)) : c.moveTo(L.X(x), L.Y(y)))); c.stroke();
  c.setLineDash([]);
  c.font = '700 12px Pretendard, "Noto Sans KR", sans-serif'; c.fillStyle = '#55556a'; c.textAlign = 'left';
  c.fillText('흐린 선: 진폭을 바꾸기 전 모양', L.X(0.05), L.Y(-0.7) - 6);
  c.restore();
};

// 그래프 읽음값
function updateSpringReadouts() {
  const s = spring;
  $('springTime').textContent = `${s.t.toFixed(1)} 초`;
  const y = s.yAt(s.ribbonX);
  $('ribbonInfo').textContent = `리본 ${s.ribbonX.toFixed(2)} m · 위치 ${(Math.abs(y) < 0.005 ? 0 : y).toFixed(2).replace('-', '−')} m`;
  const dt = s.graphDt();
  if (dt != null && dt > 0) REC.graphMeasured = true;
  const sn = s.ruler.used && !s.dragging ? s.rulerSnap() : '';   // 끄는 도중 지나친 곳은 세지 않고 놓은 자리로
  if ((sn === '마루-마루' || sn === '골-골') && s.rulerDx() > 0.05) REC.rulerWave = true;
  if (['중심-마루', '마루-중심', '중심-골', '골-중심'].includes(sn)) REC.rulerAmp = true;
  $('graphDtOut').textContent = dt == null ? (s.gpts.length === 1 ? '한 점 더 누르면 시간 차가 보여요' : '그래프를 두 번 눌러 시간 차를 재요') : `시간 차 ${dt.toFixed(2)} 초`;
  $('boardHint').style.opacity = s.ruler.used ? 0 : 1;
}

// 연못 읽음값
let lastLeaf = '';
function updatePondReadouts() {
  const h = pond.duckH;
  $('roShift').textContent = `${Math.hypot(pond.duck.position.x - pond.duckAnchor.x, pond.duck.position.z - pond.duckAnchor.z).toFixed(1)} cm`;
  $('roHeight').textContent = `${h > 0.05 ? '+' : h < -0.05 ? '−' : ''}${Math.abs(h).toFixed(1)} cm`;
  const lt = pond.leafText();
  if (lt !== lastLeaf) {
    lastLeaf = lt;
    $('roLeaf').textContent = lt;
    $('roLeaf').className = { calm: 'leaf-calm', arrive: 'leaf-arrive', move: 'leaf-move' }[pond.leafState];
  }
  checkPondDone();
}

// 오리 그래프 (최근 6초)
const dcv = $('duckGraph'), dctx = dcv.getContext('2d');
function sizeDuckGraph() {
  const r = dcv.getBoundingClientRect(), d = quality === 'high' ? Math.min(devicePixelRatio || 1, 2) : 1;
  dcv.width = Math.max(1, Math.round(r.width * d)); dcv.height = Math.max(1, Math.round(r.height * d));
  dcv._w = r.width; dcv._h = r.height; dcv._d = d;
}
new ResizeObserver(sizeDuckGraph).observe(dcv.parentElement);
function drawDuckGraph() {
  const W = dcv._w, H = dcv._h; if (!W || H < 20) return;
  const c = dctx; c.setTransform(dcv._d, 0, 0, dcv._d, 0, 0); c.clearRect(0, 0, W, H);
  const ml = 86, mr = 34, mt = 16, mb = 20;
  let ymax = 3;
  for (const [, h] of pond.graph) ymax = Math.max(ymax, Math.ceil(Math.abs(h)));
  const t1 = Math.max(6, pond.time), t0 = t1 - 6;
  const gx = t => ml + (t - t0) / 6 * (W - ml - mr), gy = y => mt + (ymax - y) / (2 * ymax) * (H - mt - mb);
  c.fillStyle = '#fbfdfd'; c.fillRect(ml, mt, W - ml - mr, H - mt - mb);
  const font = (w, s) => `${w} ${s}px Pretendard, "Noto Sans KR", sans-serif`;
  c.lineWidth = 1;
  for (let k = 0; k <= 6; k++) {
    const X = ml + k / 6 * (W - ml - mr);
    c.strokeStyle = '#e3ecee'; c.beginPath(); c.moveTo(X, mt); c.lineTo(X, H - mb); c.stroke();
    c.fillStyle = '#5a6b74'; c.font = font(600, 12); c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillText(k === 6 ? '지금' : `${6 - k}초 전`, X, H - mb + 4);
  }
  for (let y = -ymax; y <= ymax; y += ymax >= 6 ? 2 : 1) {
    const Y = gy(y);
    c.strokeStyle = y === 0 ? '#7f9ba3' : '#e3ecee'; if (y === 0) c.setLineDash([5, 4]);
    c.beginPath(); c.moveTo(ml, Y); c.lineTo(W - mr, Y); c.stroke(); c.setLineDash([]);
    if (y % 1 === 0 && (H > 110 || y % 3 === 0 || y === 0)) {
      c.fillStyle = '#6b7f86'; c.font = font(500, 12); c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(y > 0 ? `+${y}` : y < 0 ? `−${-y}` : '0', W - mr + 4, Y);
    }
  }
  c.strokeStyle = '#9fb6bd'; c.strokeRect(ml, mt, W - ml - mr, H - mt - mb);
  c.textAlign = 'right'; c.textBaseline = 'middle';
  const lk = H - mt - mb < 120 ? 0.48 : 0.7;   // 그래프가 낮으면 '마루'·'골' 글자를 안쪽으로(높이(cm)와 안 겹치게)
  c.font = font(800, 13); c.fillStyle = '#e0533d'; c.fillText('마루', ml - 6, gy(ymax * lk));
  c.font = font(700, 12.5); c.fillStyle = '#35545e'; c.fillText('진동의 중심', ml - 6, gy(0));
  c.font = font(800, 13); c.fillStyle = '#2d6fd6'; c.fillText('골', ml - 6, gy(-ymax * lk));
  c.font = font(600, 12); c.fillStyle = '#5a6b74'; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText('높이(cm)', ml - 6, mt - 2);
  c.save(); c.beginPath(); c.rect(ml, mt, W - ml - mr, H - mt - mb); c.clip();
  c.strokeStyle = '#e8a400'; c.lineWidth = 2.4; c.lineJoin = 'round';
  c.beginPath();
  pond.graph.forEach(([t, h], i) => (i ? c.lineTo(gx(t), gy(h)) : c.moveTo(gx(t), gy(h))));
  c.stroke();
  if (pond.graph.length) { const [t, h] = pond.graph[pond.graph.length - 1]; c.fillStyle = '#e8a400'; c.beginPath(); c.arc(gx(t), gy(h), 4.5, 0, 7); c.fill(); }
  c.restore();
}

// ───────── 키보드: 스페이스바 = 일시정지/재생, Esc = 안내 닫기 ─────────
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeHelp(); return; }
  if (isLocked()) return;
  if (e.code === 'Space' && !e.target.closest('button, input, a')) {
    e.preventDefault();
    (stage === 'pond' ? $('pondPlayBtn') : $('springPlayBtn')).click();
  }
});

// ───────── 잠금 (.sim-locked 또는 lock 메시지): 재생 멈춤, 풀리면 되살림 ─────────
let lockSaved = null;
function applyLock(on) {
  if (on && !lockSaved) {
    lockSaved = { p: pond.playing, s: spring.playing };
    pond.playing = false; spring.playing = false; pond.rain = false;
    closeHelp();
    syncPondUi(); syncSpringUi();
  } else if (!on && lockSaved) {
    pond.playing = lockSaved.p; spring.playing = lockSaved.s; lockSaved = null;
    syncPondUi(); syncSpringUi();
  }
}
SimBridge.onLock = () => { applyLock(true); applySaveLock(); };
new MutationObserver(() => { applyLock(isLocked()); applySaveLock(); }).observe(root, { attributes: true, attributeFilter: ['class'] });

// ───────── 반복 ─────────
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (stage === 'pond') {
    pond.update(dt);
    updatePondReadouts();
    drawDuckGraph();
  } else {
    spring.update(dt);
    updateSpringReadouts();
  }
  requestAnimationFrame(loop);
}

// ───────────────────────── 미션 (학생 진행 표시 + SimBridge.progress) ─────────────────────────
// 탭 = 대미션: ① 물결 연못, ② 용수철 실험실. 탐구 안내의 단계와 조건 카드 체크 칸 3개가 모두 소미션.
// 판정은 화면에 보이는 결과와 같은 조건(물방울 수 표시, 흔적·알갱이 단추 켜짐, 나뭇잎 '물결 도착!',
// 자 끝 이름(마루·골·중심), 그래프 '시간 차', 조건 카드 ✓).
const GROUPS = [
  { tab: 'pond', name: '① 물결 연못' },
  { tab: 'spring', name: '② 용수철 실험실' },
];
const GNUM = { pond: '①', spring: '②' };

// 화면 좌표 도우미 (힌트 손가락 위치)
function pondPoint(v) {
  const r = $('pondCanvas').getBoundingClientRect();
  const [x, y, ok] = pond.project(v);
  if (!ok || x < 0 || y < 0 || x > r.width || y > r.height) return null;
  return { x: r.left + x, y: r.top + y };
}
function boardPoint(x, y) {
  const L = spring.layout; if (!L) return null;
  const r = $('board').getBoundingClientRect();
  return { x: r.left + L.X(x), y: r.top + L.Y(y) };
}
const crests = () => spring.extrema().filter(e => e.name === '마루').sort((a, b) => a.x - b.x);
const autoBack = () => (spring.mode !== 'auto' || !spring.running
  ? { target: '#modeAuto', text: '<b>⚙️ 자동으로 흔들기</b>를 눌러 용수철에 파동을 만들어요.' } : null);
const pauseFirst = () => (spring.playing
  ? { target: '#springPlayBtn', text: '먼저 <b>⏸ 일시정지</b>를 눌러 마루·골을 멈춰요. 멈춰야 자로 재기 쉬워요.' } : null);
function rulerHint(kind) {
  return () => {
    const back = autoBack(); if (back) return back;
    const cs = crests();
    if (cs.length < 2) return { target: '#boardCard', action: 'look', text: '파동이 용수철을 따라 오른쪽으로 더 퍼질 때까지 잠깐 기다려요.' };
    const pz = pauseFirst(); if (pz) return pz;
    const [a, b] = spring.ruler.p;
    const first = cs.find(c => c.x > 0.25) || cs[0];
    if (kind === 'wave') {
      if (a.snap === '마루') {
        const nxt = cs.find(c => c.x > a.x + 0.05) || cs.filter(c => c.x < a.x - 0.05).pop();
        if (nxt) return { target: '#board', action: 'drag', point: () => boardPoint(b.x, b.y), toPoint: () => boardPoint(nxt.x, nxt.y),
          text: '자의 다른 끝을 <b>이웃한 마루</b> 꼭짓점에 끌어 붙여요. 자 옆 가로 거리를 읽어요.' };
      }
      return { target: '#board', action: 'drag', point: () => boardPoint(a.x, a.y), toPoint: () => boardPoint(first.x, first.y),
        text: '노란 자의 한 끝을 <b>마루</b> 꼭짓점에 끌어 붙이고, 다른 끝은 <b>이웃한 마루</b>에 붙여요(골과 이웃한 골도 돼요).' };
    }
    if (a.snap === '마루' || a.snap === '골') {
      return { target: '#board', action: 'drag', point: () => boardPoint(b.x, b.y), toPoint: () => boardPoint(a.x, 0),
        text: '자의 다른 끝을 바로 아래(위) <b>진동의 중심</b> 점선에 끌어 붙여요. 자 옆 세로 거리를 읽어요.' };
    }
    return { target: '#board', action: 'drag', point: () => boardPoint(a.x, a.y), toPoint: () => boardPoint(first.x, first.y),
      text: '자의 한 끝을 <b>마루</b>(또는 골) 꼭짓점에, 다른 끝을 <b>진동의 중심</b> 점선에 붙여요.' };
  };
}
function graphCrest(after) {
  const G = spring.gl; if (!G) return null;
  const f = t => spring.yAt(spring.ribbonX, t), lo = Math.max(G.t0, after != null ? after + 0.08 : G.t0), hi = spring.t;
  for (let t = lo + 0.01; t < hi - 0.01; t += 0.01) {
    const y = f(t);
    if (y > 0.03 && y >= f(t - 0.01) && y >= f(t + 0.01)) return { t, y };
  }
  return null;
}
function graphPoint(c) {
  const G = spring.gl; if (!G || !c) return null;
  const r = $('ribbonGraph').getBoundingClientRect();
  return { x: r.left + G.gx(c.t), y: r.top + G.gy(c.y) };
}
function periodHint() {
  const back = autoBack(); if (back) return back;
  const one = spring.gpts.length === 1 ? spring.gpts[0] : null;
  const c = graphCrest(one);
  if (!c) {
    if (!spring.playing) return { target: '#springPlayBtn', text: '<b>▶ 재생</b>을 눌러 리본 그래프에 마루가 두 번 이상 그려지게 해요.' };
    return { target: '#ribbonCard', action: 'look', text: '리본 그래프에 마루가 두 번 이상 그려질 때까지 잠깐 기다려요.' };
  }
  return { target: '#ribbonGraph', action: 'click', point: () => graphPoint(graphCrest(spring.gpts.length === 1 ? spring.gpts[0] : null) || c),
    text: one == null ? '리본 그래프에서 <b>마루</b> 한 곳을 누르고, 바로 다음 <b>마루</b>를 한 번 더 눌러 시간 차를 읽어요.'
      : '이제 바로 다음 <b>마루</b>를 눌러요. 위에 <b>시간 차</b>가 보여요.' };
}
function condHint(kind) {
  return () => {
    const back = autoBack(); if (back) return back;
    if (kind === 'amp') return { target: '#amp', action: 'slide', text: '<b>진폭</b> 슬라이더를 조건 카드에 맞게 옮기고, 파동이 오른쪽 끝까지 퍼지면 <b>📷 촬영</b>을 눌러요.' };
    if (kind === 'per') return { target: '#per', action: 'slide', text: '<b>주기</b> 슬라이더를 조건 카드에 맞게 옮기고, 파동이 오른쪽 끝까지 퍼지면 <b>📷 촬영</b>을 눌러요.' };
    return { target: '#per', action: 'slide', text: '<b>주기</b>와 <b>용수철 팽팽함</b>을 바꿔 가며 자로 마루~이웃한 마루 거리를 재 보고, 조건 카드와 같아지면 <b>📷 촬영</b>을 눌러요.' };
  };
}
const pondPlay = () => (!pond.playing ? { target: '#pondPlayBtn', text: '<b>▶ 재생</b>을 눌러 연못을 다시 움직여요.' } : null);

const MISSIONS = [
  { id: 'drop', label: '물방울', tab: 'pond', text: '수면을 눌러 물방울을 3번 이상 떨어뜨리기', ok: () => pond.rec.dropCount >= 3,
    hint: () => pondPlay() || { target: '#pondScene', action: 'click', point: () => pondPoint(pond.lastSrc.clone().set(-0.1, 0, 0.1)),
      text: `연못 수면을 <b>짧게 눌러</b> 물방울을 떨어뜨려요(아래 💧 단추도 돼요). 지금 ${pond.rec.dropCount}번.` } },
  { id: 'trail', label: '흔적', tab: 'pond', text: '흔적 보기를 켜고 오리가 움직이는 방향 보기', ok: () => pond.rec.trailViewed,
    hint: { target: '#btnTrail', text: '<b>〰 흔적 보기</b>를 켜고, 물결이 지날 때 오리 옆 흔적 선과 화살표를 살펴봐요.' } },
  { id: 'dots', label: '알갱이', tab: 'pond', text: '물 알갱이 보기를 켜고 물 알갱이의 움직임 보기', ok: () => REC.dotsViewed,
    hint: { target: '#btnDots', text: '<b>⚪ 물 알갱이 보기</b>를 켜고, 물결이 지날 때 흰 알갱이들이 어떻게 움직이는지 봐요.' } },
  { id: 'leaf', label: '나뭇잎', tab: 'pond', text: '멀리 있는 나뭇잎에 물결이 도착하는 것 보기', ok: () => pond.rec.leafWaveArrived,
    hint: () => pondPlay() || (pond.leafState !== 'calm' || pond.drops.length
      ? { target: '#pondScene', action: 'look', point: () => pondPoint(pond.leaf.position), text: '멀리 있는 <b>나뭇잎</b>과 오른쪽 <b>나뭇잎 상태</b> 칸을 지켜봐요.' }
      : { target: '#btnDrop', text: '물방울을 떨어뜨리고, 멀리 있는 <b>나뭇잎</b>이 언제 흔들리기 시작하는지 지켜봐요.' }) },
  { id: 'rWave', label: '파장재기', tab: 'spring', text: '일시정지하고 자로 마루와 이웃한 마루 사이(파장) 재기', ok: () => REC.rulerWave, hint: rulerHint('wave') },
  { id: 'rAmp', label: '진폭재기', tab: 'spring', text: '자로 진동의 중심에서 마루(골)까지(진폭) 재기', ok: () => REC.rulerAmp, hint: rulerHint('amp') },
  { id: 'gPer', label: '주기재기', tab: 'spring', text: '리본 그래프를 두 번 눌러 마루~다음 마루 시간 차(주기) 재기', ok: () => REC.graphMeasured, hint: periodHint },
  { id: 'cmp', label: '바꿔보기', tab: 'spring', text: '진폭과 주기를 각각 바꿔 보며 파장·진동수 살펴보기', ok: () => REC.ampChanged && REC.perChanged,
    hint: () => autoBack() || (!REC.ampChanged
      ? { target: '#amp', action: 'slide', text: '<b>진폭</b> 슬라이더를 움직여요. 흐린 점선(바꾸기 전)과 견주어 마루 사이 거리가 어떤지 봐요.' }
      : { target: '#per', action: 'slide', text: '<b>주기</b> 슬라이더를 움직이며 옆의 <b>진동수</b>와 마루 사이 거리가 어떻게 바뀌는지 봐요.' }) },
  { id: 'cWave', label: '파장조건', tab: 'spring', text: '조건 카드: 파장이 0.5 m인 파동 촬영하기', ok: () => spring.rec.missionWavelength, hint: condHint('wave') },
  { id: 'cAmp', label: '진폭조건', tab: 'spring', text: '조건 카드: 진폭이 0.5 m인 파동 촬영하기', ok: () => spring.rec.missionAmplitude, hint: condHint('amp') },
  { id: 'cPer', label: '주기조건', tab: 'spring', text: '조건 카드: 주기가 0.5 초인 파동 촬영하기', ok: () => spring.rec.missionPeriod, hint: condHint('per') },
];
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = tab => MISSIONS.filter(m => m.tab === tab).every(m => MDONE.has(m.id));
const sfxMission = () => [880, 1319].forEach((f, i) => sound._tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 }));
const sfxFanfare = () => { [523, 659, 784, 1047, 1319].forEach((f, i) => sound._tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); sound._tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); };
const sfxHint = () => [660, 990].forEach((f, i) => sound._tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 }));
let guide = null, save = null, missionKey = '', lastSnap = '';

function progressExtra() {
  return {
    dropCount: pond.rec.dropCount,
    rulerDx: spring.ruler.used ? r2(spring.rulerDx()) : '',
    photoCount: spring.rec.photoCount,
    bigMissions: GROUPS.map(g => GNUM[g.tab] + (groupDone(g.tab) ? '✓' : '○')).join(' '),
  };
}
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(g => groupDone(g.tab)).map(g => g.tab);
  if (!isLocked()) for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const ex = progressExtra();
  const key = [...MDONE].sort().join(',') + '|' + ex.bigMissions + '|' + ex.photoCount + '|' + ex.dropCount;
  if (key !== missionKey) {
    missionKey = key;
    if (!isLocked()) {
      const steps = {}, labels = {};
      MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      SimBridge.progress(steps, labels, ex);
    }
    renderMissions();
  } else guide && guide.refresh();
  if (save && !isLocked()) {
    const k = JSON.stringify(snapshotLight());
    if (k !== lastSnap) { lastSnap = k; save.saveSoon(snapshot); }
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g.tab) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 ${GROUPS.length}개·소미션 ${n}개`, 4200); sfxFanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfxFanfare(); }
    else { toast(`✓ 미션 완료: ${GNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfxMission(); }
    const chip = $('btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    if (save) save.saveNow(snapshot);
  }
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(g => groupDone(g.tab)).length;
  $('mCount').textContent = `${n}/${N}`;
  $('mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('mBar').style.width = `${(n / N) * 100}%`;
  $('btnMission').classList.toggle('all', n === N);
  $('medalPond').hidden = !groupDone('pond');
  $('medalSpring').hidden = !groupDone('spring');
  const next = guide ? guide.next() : MISSIONS.find(m => !MDONE.has(m.id));
  $('mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><div class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}"><i>${d ? '✓' : '○'}</i><span>${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></div></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  guide && guide.refresh();
}
function openMissions() {
  renderMissions();
  const r = $('btnMission').getBoundingClientRect(), pop = $('missionPop');
  pop.style.top = `${Math.round(r.bottom + 6)}px`;
  pop.hidden = false; $('btnMission').setAttribute('aria-expanded', 'true'); sound.click();
}
function closeMissions() { if ($('missionPop').hidden) return; $('missionPop').hidden = true; $('btnMission').setAttribute('aria-expanded', 'false'); }
$('btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); if ($('missionPop').hidden) openMissions(); else { closeMissions(); sound.click(); } });

// ───────── 이어 하기 (SimSave, 키 science-sim:save:22-2-3-2-01-old, version 1) ─────────
const v3 = o => ({ x: +o.x.toFixed(3), z: +o.z.toFixed(3) });
function snapshotLight() {
  const s = spring, p = pond;
  return {
    missions: [...MDONE], stage, quality, rec: { ...REC }, pondDone,
    pond: { strength: p.strength, trail: p.showTrail, dots: p.showDots, slow: p.slow, rec: { ...p.rec }, duck: v3(p.duckAnchor), leaf: v3(p.leafAnchor) },
    spring: {
      mode: s.mode, A: s.A, T: s.T, tension: s.tension, labels: s.showLabels, ribbonTrail: s.showRibbonTrail, slow: s.slow,
      ribbonX: s.ribbonX, ruler: { used: s.ruler.used, p: s.ruler.p.map(q => ({ x: +q.x.toFixed(3), y: +q.y.toFixed(3) })) },
      rec: { ...s.rec }, photoTxt: s.photos.map(q => q.txt),
    },
  };
}
function snapshot() {
  const light = snapshotLight();
  const full = { ...light, spring: { ...light.spring, photos: spring.photos.map(q => ({ img: q.img, txt: q.txt })) } };
  return [full, light];   // 사진까지 넣고, 용량이 모자라면 사진 없이
}
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low' || d.quality === 'high') { if (d.quality !== quality) setQuality(d.quality); }
    if (d.keepMissions) {
      // 실험만 처음으로: 조건 카드 체크는 미션 기록이므로 그대로 보이게
      spring.rec.missionWavelength = MDONE.has('cWave');
      spring.rec.missionAmplitude = MDONE.has('cAmp');
      spring.rec.missionPeriod = MDONE.has('cPer');
      return d;
    }
    const r = d.rec || {};
    Object.keys(REC).forEach(k => { REC[k] = !!r[k]; });
    // ① 연못
    const P = d.pond || {};
    pond.setStrength(Math.round(num(P.strength, 1, 3, 2)));
    const pr = P.rec || {};
    pond.rec.dropCount = Math.round(num(pr.dropCount, 0, 1e6, 0));
    pond.rec.duckSideShiftCm = num(pr.duckSideShiftCm, 0, 1e3, 0);
    pond.rec.leafWaveArrived = !!pr.leafWaveArrived;
    pond.rec.trailViewed = !!pr.trailViewed;
    $('pondDropCount').textContent = `물방울 ${pond.rec.dropCount}번`;
    const place = (obj, anchor, q) => {
      if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z) || Math.hypot(q.x, q.z) > 1.2) return;
      obj.position.x = q.x; obj.position.z = q.z; anchor.set(q.x, 0, q.z);
    };
    place(pond.duck, pond.duckAnchor, P.duck);
    place(pond.leaf, pond.leafAnchor, P.leaf);
    if (P.trail) pond.setTrail(true);
    if (P.dots) pond.setDots(true);
    pond.slow = !!P.slow;
    if (d.pondDone && pond.rec.dropCount >= 3 && pond.rec.leafWaveArrived) { pondDone = true; showPondDone(); $('tabSpring').classList.remove('flash'); }
    // ② 실험실
    const S = d.spring || {};
    spring.A = spring.Aeff = Math.round(num(S.A, 0.1, 0.6, 0.3) * 20) / 20;
    spring.T = Math.round(num(S.T, 0.25, 2, 1) * 20) / 20;
    if (TENSION_NAME[S.tension]) spring.tension = S.tension;
    spring.clearSpring(); spring.running = true;
    if (S.mode === 'hand') spring.setMode('hand');
    spring.showLabels = S.labels !== false;
    spring.showRibbonTrail = S.ribbonTrail !== false;
    spring.slow = !!S.slow;
    spring.ribbonX = Math.round(num(S.ribbonX, 0.2, 2.8, 1.5) * 10) / 10;
    if (S.ruler && Array.isArray(S.ruler.p) && S.ruler.p.length === 2) {
      spring.ruler.used = !!S.ruler.used;
      S.ruler.p.forEach((q, i) => { spring.ruler.p[i] = { x: num(q.x, -0.05, 3.05, 1), y: num(q.y, -0.7, 0.7, 0), snap: '' }; });
    }
    const sr = S.rec || {};
    spring.rec.missionWavelength = !!sr.missionWavelength;
    spring.rec.missionAmplitude = !!sr.missionAmplitude;
    spring.rec.missionPeriod = !!sr.missionPeriod;
    spring.rec.photoCount = Math.round(num(sr.photoCount, 0, 1e6, 0));
    if (Array.isArray(S.photos)) {
      spring.photos = S.photos.filter(q => q && typeof q.img === 'string' && q.img.startsWith('data:image/') && typeof q.txt === 'string').slice(0, 3);
      spring.renderPhotos();
      document.querySelectorAll('#photos .fresh').forEach(e => e.classList.remove('fresh'));
    }
    if (d.stage === 'spring') setStage('spring', false);
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() {
  const r = $('btnRestart').getBoundingClientRect(), pop = $('restartPop');
  pop.style.top = `${Math.round(r.bottom + 6)}px`; pop.style.right = `${Math.max(8, Math.round(innerWidth - r.right))}px`;
  pop.hidden = false; $('btnRestart').setAttribute('aria-expanded', 'true'); sound.click();
}
function closeRestart() { if ($('restartPop').hidden) return; $('restartPop').hidden = true; $('btnRestart').setAttribute('aria-expanded', 'false'); }
$('btnRestart').addEventListener('click', e => { if (isLocked()) return; e.stopPropagation(); closeMissions(); if ($('restartPop').hidden) openRestart(); else { closeRestart(); sound.click(); } });
$('rsCancel').addEventListener('click', () => { closeRestart(); sound.click(); });
$('rsSim').addEventListener('click', () => {
  if (isLocked()) return;
  // 설정·측정값·사진만 지우고 미션 완료 기록은 남김
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
});
$('rsAll').addEventListener('click', () => {
  if (isLocked()) return;
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
});
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#restartPop, #btnRestart')) closeRestart();
  if (!e.target.closest('#missionPop, #btnMission')) closeMissions();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMissions(); closeRestart(); } });

// 잠금: 잠근 뒤에는 저장 내용을 바꾸지 않음
let wasLocked = false;
function applySaveLock() {
  const L = isLocked();
  if (L && !wasLocked) { if (save) save.saveNow(snapshot); closeMissions(); closeRestart(); guide && guide.hide(); }
  wasLocked = L;
  if (save) save.paused = L;
}

// ───────────────────────── 시작 ─────────────────────────
save = new SimSave(UNIT, { version: 1 });
const restored = restoreSaved();
syncPondUi(); syncSpringUi();
paintRange($('strength'));
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => GNUM[m.tab],
  currentTab: () => stage,
  tabButton: tab => (tab === 'pond' ? $('tabPond') : $('tabSpring')),
  tabName: tab => (tab === 'pond' ? '① 물결 연못' : '② 용수철 실험실'),
  sound: { hint: () => sfxHint() }, locked: () => isLocked(),
  onShow: () => { if (!isLocked()) SimBridge.setState({ simHints: { ...guide.count } }); },
});
checkMissions(true); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
applySaveLock();
requestAnimationFrame(loop);
// 자동 테스트용 (값 읽기)
Object.assign(window.__sim, { REC, missions: MDONE });
Object.defineProperties(window.__sim, { guide: { get: () => guide }, stage: { get: () => stage } });
