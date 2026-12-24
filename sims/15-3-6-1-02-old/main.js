// 15-3-6-1-02-old 던져 올린 물체의 역학적 에너지는 — ① 던져 올린 공 ② 롤러코스터·하프파이프
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createThrow } from './throw.js';
import { createTrack } from './track.js';

const UNIT = '15-3-6-1-02-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);
const app = { tab: 'throw', paused: false, quality: 'high', locked: false };

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const sfx = {
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); sound.chime(); },
  big() { sound.sparkle(); [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.36, vol: 0.11, delay: i * 0.1 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
};

/* ═════════════ 공통 도우미 ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
const bubbleTimers = new Map();
function bubble(el, html, cls = '', ms = 4200) {
  if (!el) return;
  el.innerHTML = html; el.className = 'bubble ' + cls; el.hidden = false;
  clearTimeout(bubbleTimers.get(el)); bubbleTimers.set(el, setTimeout(() => { el.hidden = true; }, ms));
}
/** 캔버스를 부모 크기·화면 배율에 맞춤. 크기가 바뀌었으면 true */
function fitCanvas(cv) {
  const r = cv.parentElement.getBoundingClientRect();
  const dpr = Math.min(app.quality === 'low' ? 1 : 2, window.devicePixelRatio || 1);
  const w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height));
  if (cv._w !== w || cv._h !== h || cv._dpr !== dpr) {
    cv._w = w; cv._h = h; cv._dpr = dpr;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
  }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, w, h };
}
const ctx = { app, sound, toast, mark, bubble, fitCanvas, $, isLow: () => app.quality === 'low' };
const thr = createThrow(ctx);
const trk = createTrack(ctx);
const MODS = { throw: thr, track: trk };

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: 'throw', name: '① 던져 올린 공' },
  { tab: 'track', name: '② 롤러코스터·하프파이프' },
];
const T = thr.S, R = trk.S;
const MISSIONS = [
  { id: 'tThrow', label: '던지기', tab: 'throw', text: '공을 연직 위로 던져 손으로 다시 받기', ok: () => T.catches >= 1 },
  { id: 'tTop', label: '최고점', tab: 'throw', text: '공이 가장 높은 지점에 이른 순간 [최고점!] 누르기', ok: () => T.topHits >= 1 },
  { id: 'tMark', label: '높이기록', tab: 'throw', text: '높이 표시선을 옮겨 서로 다른 높이 3곳에서 기록하기', ok: () => thr.markHeights() >= 3 },
  { id: 'tSame', label: '같은속력', tab: 'throw', text: '같은 높이를 올라갈 때와 내려올 때의 속력 비교하기', ok: () => T.sameSeen },
  { id: 'tMass', label: '질량비교', tab: 'throw', text: '같은 속력으로 질량이 다른 공 2개 이상 던지기', ok: () => Object.keys(T.maxBy.m).length >= 2 },
  { id: 'tFall', label: '자유낙하', tab: 'throw', text: '[가만히 놓기]로 자유 낙하시켜 보기', ok: () => T.fallsDone >= 1 },
  { id: 'tCompare', label: '비교표', tab: 'throw', text: '비교하기 표를 채우고 확인하기', ok: () => T.cmpOk === 8 },
  { id: 'tAir', label: '공기저항', tab: 'throw', text: '공기 저항을 켜고 던져 역학적 에너지 막대 보기', ok: () => T.airCatches >= 1 },
  { id: 'rRun', label: '출발', tab: 'track', text: '롤러코스터를 출발시켜 되돌아오는 곳까지 지켜보기', ok: () => R.coasterTurns >= 1 },
  { id: 'rMark', label: '최대지점', tab: 'track', text: '위치 에너지(실선)·운동 에너지(점선)가 가장 큰 곳 표시하고 확인', ok: () => R.markPassed },
  { id: 'rHill', label: '언덕', tab: 'track', text: '출발 높이를 바꿔 언덕을 넘을 때와 못 넘을 때 모두 보기', ok: () => trk.hillBoth() },
  { id: 'rPipe', label: '하프파이프', tab: 'track', text: '하프파이프에서 반대편 높이를 예상하고 출발하기', ok: () => R.pipeDone },
  { id: 'rFric', label: '마찰', tab: 'track', text: '마찰을 켜고 출발해 두 컵의 합 보기', ok: () => R.fricDone },
];

/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js) */
const ball = () => thr.ballPoint();
const HINTS = {
  tThrow: { target: '#tThrow', text: '질량과 속력을 고르고 <b>⬆ 위로 던지기</b>로 공을 위로 던져요.' },
  tTop: () => thr.flying()
    ? { target: '#tCv', point: ball, action: 'look', text: '운동 방향 화살표를 잘 보다가 <b>⛰ 최고점!</b>을 눌러요.' }
    : (!T.slow ? { target: '#tSlow', text: '<b>🐢 느린 동작</b>을 켜면 쉬워요. 켠 뒤 공을 던져요.' }
      : { target: '#tThrow', text: '공을 던지고, 가장 높은 곳에 이른 순간 <b>⛰ 최고점!</b>을 눌러요.' }),
  tMark: () => thr.lastRowDoneAtMark()
    ? { target: '#tCv', point: () => thr.handlePoint(), action: 'drag', toPoint: () => thr.handlePoint(-60), text: `노란 <b>높이 표시선</b> 손잡이를 위아래로 끌어 옮기고 다시 던져요. (지금 ${thr.markHeights()}/3곳)` }
    : { target: '#tThrow', text: `공을 던져 표시선 높이에서 올라갈 때·내려올 때 값을 기록해요. (지금 ${thr.markHeights()}/3곳)` },
  tSame: () => thr.sameRowEl()
    ? { target: () => thr.sameRowEl(), text: '이 줄을 눌러 <b>올라갈 때</b>와 <b>내려올 때</b> 두 속력 칸을 비교해 봐요.' }
    : { target: T.air ? '#tAir' : '#tThrow', text: T.air ? '먼저 <b>공기 저항</b>을 끄고 던져 기록을 남겨요.' : '공을 던져 표시선 기록 한 줄을 채워요.' },
  tMass: () => ({ target: thr.untriedMassBtn() || '#tMass', text: '속력은 그대로 두고 <b>질량만 바꿔</b> 다시 던져요. (공기 저항은 끄고)' }),
  tFall: { target: '#tDrop', text: '<b>⬇ 가만히 놓기</b>로 공을 위에서 가만히 놓아 떨어뜨려요.' },
  tCompare: () => {
    if ($('#tCmpBtn').disabled) return { target: T.drops ? '#tThrow' : '#tDrop', text: '[가만히 놓기]와 [위로 던지기]를 한 번씩 해 보면 비교하기 표가 열려요.' };
    if ($('#cmpPop').hidden) return { target: '#tCmpBtn', text: '<b>📋 비교하기 표</b>를 열어요.' };
    const cell = thr.firstOpenCell();
    return cell ? { target: cell, text: '던질 때와 놓을 때 화면의 화살표를 떠올려 칸마다 골라요.' } : { target: '#cmpCheck', text: '다 골랐으면 <b>✔ 확인</b>을 눌러요.' };
  },
  tAir: () => (!T.air ? { target: '#tAir', text: '<b>💨 공기 저항</b>을 켜요.' } : { target: '#tThrow', text: '공을 던지고 <b>역학적 에너지 막대</b>가 어떻게 되는지 봐요.' }),
  rRun: () => (R.track !== 'coaster' ? { target: '#rTrackSeg [data-t="coaster"]', text: '<b>🎢 롤러코스터</b>를 골라요.' }
    : { target: trk.moving() ? '#rCv' : '#rGo', action: trk.moving() ? 'look' : 'click', text: '<b>▶ 출발</b>을 누르고 열차가 멈췄다 되돌아오는 곳까지 지켜봐요.' }),
  rMark: () => {
    if (R.track !== 'coaster') return { target: '#rTrackSeg [data-t="coaster"]', text: '<b>🎢 롤러코스터</b>에서 표시해요.' };
    if (!R.ranStart) return { target: '#rGo', text: '먼저 열차를 <b>출발</b>시켜 어디까지 가는지 봐요.' };
    if (R.markSolid == null) return R.tool === 'solid' ? { target: '#rCv', action: 'look', text: '높이 자를 보며 위치 에너지가 가장 큰 곳을 트랙 위에서 눌러요.' } : { target: '#rSolid', text: '<b>━ 실선</b> 단추를 고르고 트랙을 눌러요.' };
    if (R.markDashed == null) return R.tool === 'dash' ? { target: '#rCv', action: 'look', text: '높이 자를 보며 운동 에너지가 가장 큰 곳을 트랙 위에서 눌러요.' } : { target: '#rDash', text: '<b>┅ 점선</b> 단추를 고르고 트랙을 눌러요.' };
    return { target: '#rCheck', text: '<b>✔ 표시 확인</b>을 눌러요. (주황이면 다시 옮겨요)' };
  },
  rHill: () => (R.track !== 'coaster' ? { target: '#rTrackSeg [data-t="coaster"]', text: '<b>🎢 롤러코스터</b>를 골라요.' }
    : R.friction ? { target: '#rFric', text: '먼저 <b>마찰</b>을 꺼요.' }
      : trk.moving() ? { target: '#rStop', text: '<b>⏹ 멈추고 제자리로</b>를 누른 뒤 출발 높이를 바꿔요.' }
        : (trk.hillNeed() === '높게' ? R.startH > 18 : R.startH < 18) ? { target: '#rGo', text: `지금 출발 높이는 ${R.startH} m예요. <b>▶ 출발</b>을 누르고 열차가 언덕을 넘는지 봐요.` }
        : { target: '#rCv', point: () => trk.handlePoint(), action: 'drag', toPoint: () => trk.handlePoint(trk.hillNeed() === '낮게' ? 50 : -50), text: `출발 위치 손잡이를 끌어 출발 높이를 언덕(18 m)보다 ${trk.hillNeed()} 바꾸고 출발해요.` }),
  rPipe: () => (R.track !== 'pipe' ? { target: '#rTrackSeg [data-t="pipe"]', text: '<b>🛹 하프파이프</b>를 골라요.' }
    : R.friction ? { target: '#rFric', text: '먼저 <b>마찰</b>을 꺼요.' }
      : R.predictH == null ? { target: '#rCv', point: () => trk.predPoint(), action: 'drag', toPoint: () => trk.predPoint(-40), text: '오른쪽 벽의 노란 <b>예상 높이</b> 손잡이를 끌어 반대편 어디까지 올라갈지 먼저 정해요.' }
        : { target: trk.moving() ? '#rCv' : '#rGo', action: trk.moving() ? 'look' : 'click', text: '<b>▶ 출발</b>을 누르고 반대편에서 멈추는 높이를 봐요.' }),
  rFric: () => (!R.friction ? { target: '#rFric', text: '<b>〰 마찰</b>을 켜요.' }
    : { target: trk.moving() ? '#cupCv' : '#rGo', action: trk.moving() ? 'look' : 'click', text: '출발하고 두 컵의 합(역학적 에너지)이 어떻게 되는지 봐요.' }),
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const TABNUM = { throw: '①', track: '②' };
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!app.locked) {
      const steps = {}, labels = {};
      MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      SimBridge.progress(steps, labels, progressExtra());
    }
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 2개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.big(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function progressExtra() {
  return {
    maxHeight: T.lastMax == null ? '' : T.lastMax.toFixed(2),
    markRows: T.rows.length,
    cmpOk: `${T.cmpOk}/8`,
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tab').forEach(b => {
    const g = GROUPS.find(x => x.tab === b.dataset.tab), d = g && groupDone(g);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = guide ? guide.next() : MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  guide && guide.refresh();
}
let guide = null;
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => {
  const b = e.target.closest('.mitem'); if (!b) return;
  closeMissions(); setTab(b.dataset.tab);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

/* ═════════════ SimBridge 상태 ═════════════ */
function bridgeState() { return { tab: app.tab, ...thr.bridge(), ...trk.bridge() }; }
function flush() {
  dirty = false;
  if (!app.locked) SimBridge.setState(bridgeState());
  checkMissions();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 200);

/* ═════════════ 탭·공통 조작 ═════════════ */
const guard = fn => (...a) => { if (!app.locked) fn(...a); };
function setTab(t, quiet = false) {
  if (!MODS[t]) return;
  if (t === app.tab) { if (!quiet) { sound.soft(); const b = document.querySelector(`.tab[data-tab="${t}"]`); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); } return; }
  MODS[app.tab].onHide && MODS[app.tab].onHide();
  app.tab = t;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  document.querySelectorAll('.pane').forEach(p => { p.hidden = p.dataset.pane !== t; });
  MODS[t].onShow && MODS[t].onShow();
  updateFricTag();
  if (!quiet) sound.whoosh();
  renderMissions();
  mark();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function updateFricTag() {
  const on = app.tab === 'throw' ? T.air : R.friction;
  const tag = $('#fricTag');
  tag.hidden = !on;
  tag.textContent = app.tab === 'throw' ? '💨 공기와의 마찰 있음' : '〰 레일 및 공기와의 마찰 있음';
}
ctx.updateFricTag = updateFricTag;
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생 (스페이스바)' : '일시정지 (스페이스바)';
  document.body.classList.toggle('paused', p);
  MODS.track.onPause && MODS.track.onPause(p);
  mark();
}
const togglePause = () => { setPaused(!app.paused); sound.click(); toast(app.paused ? '멈췄어요 (▶ 또는 스페이스바로 다시 재생)' : '다시 움직여요', 1800); };
$('#btnPlay').addEventListener('click', guard(togglePause));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', q === 'low');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (그림자·잔상 효과를 줄여요)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); MODS.track.onMute && MODS.track.onMute(sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  MODS[app.tab].reset();
  sound.reset();
  toast('이 탭 장면을 처음으로 돌렸어요 · 기록표와 미션은 그대로예요', 2600);
  mark();
}));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); }
  if (app.locked) return;
  if ((e.code === 'Space' || e.key === ' ') && !e.target.closest('button, input, select, textarea, [contenteditable]')) {
    e.preventDefault(); togglePause(); return;
  }
  MODS[app.tab].onKey && MODS[app.tab].onKey(e);
});

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { closeMissions(); closeRestart(); Object.values(MODS).forEach(m => m.onLock && m.onLock()); }
  document.querySelectorAll('.pane input').forEach(i => { i.disabled = on; });
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-6-1-02-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return { tab: app.tab, quality: app.quality, missions: [...MDONE], throw: thr.snapshot(), track: trk.snapshot() };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions) { thr.restore(d.throw); trk.restore(d.track); }
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  // 실험 조작·기록만 지우고 미션 완료 기록은 남김
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, tab: app.tab, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });

/* ═════════════ 애니메이션 ═════════════ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  const run = !app.paused && !app.locked;
  const m = MODS[app.tab];
  if (run) m.step(dt);
  m.draw();
  requestAnimationFrame(frame);
}

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
Object.values(MODS).forEach(m => m.init());
if (restored && MODS[restored.tab] && restored.tab !== 'throw') setTab(restored.tab, true);
else MODS.throw.onShow();
updateFricTag();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: t => document.querySelector(`.tab[data-tab="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 확인용 (모형 상태만)
window.__sim = { app, thr, trk, missions: MDONE, bridgeState, guide: () => guide, setTab };
