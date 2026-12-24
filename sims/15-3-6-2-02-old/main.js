// 15-3-6-2-02-old 움직이는 자석이 전기를 만들어 — 탭·미션·힌트·이어 하기·소리·주 루프
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createLab } from './lab.js';
import { createTorch } from './torch.js';
import { createGen } from './gen.js';

const UNIT = '15-3-6-2-02-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  pick() { tone({ freq: 980, freq2: 1180, type: 'sine', dur: 0.06, vol: 0.14 }); },
  drop() { tone({ freq: 420, freq2: 330, type: 'sine', dur: 0.08, vol: 0.14 }); },
  soft() { sound.soft(); },
  softLow() { sound.softLow(); },
  wrong() { sound.curious(); },
  flip() { noise({ dur: 0.12, from: 900, to: 2400, vol: 0.08 }); tone({ freq: 520, freq2: 780, type: 'triangle', dur: 0.12, vol: 0.1, delay: 0.05 }); },
  record() { tone({ freq: 1500, type: 'sine', dur: 0.04, vol: 0.05 }); },
  swishIn() { noise({ dur: 0.22, from: 500, to: 1900, vol: 0.07 }); },
  swishOut() { noise({ dur: 0.22, from: 1900, to: 500, vol: 0.07 }); },
  needle(level) { tone({ freq: 2600 + level * 1400, type: 'square', dur: 0.012, vol: 0.012 + level * 0.03 }); },
  edge() { sound.tap(); },
  switch() { sound.switchClick(); },
  thud(level) { sound.thud(0.3 + level * 0.5); },
  bulbOn() { tone({ freq: 1568, type: 'sine', dur: 0.35, vol: 0.09 }); tone({ freq: 220, type: 'sine', dur: 0.5, vol: 0.04 }); },
  sparkle() { sound.sparkle(); },
  blow() { noise({ dur: 0.3, from: 700, to: 1500, vol: 0.06 }); },
  tickv(v) { sound.tick(v); },
  whoosh() { sound.whoosh(); },
  rise() { sound.rise(); },
  crankTick(level) { tone({ freq: 1200 + level * 600, type: 'triangle', dur: 0.025, vol: 0.05 }); },
  tagOk() { tone({ freq: 1200, freq2: 900, type: 'square', dur: 0.03, vol: 0.06 }); tone({ freq: 880, type: 'triangle', dur: 0.12, vol: 0.12, delay: 0.03 }); },
  tagBad() { tone({ freq: 500, freq2: 180, type: 'sine', dur: 0.25, vol: 0.14 }); },
  chipOk() { sound.ding(); },
  chipBad() { tone({ freq: 196, freq2: 175, type: 'triangle', dur: 0.32, vol: 0.16 }); },
  ambient() { return sound.sweep(); },
  mission() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.35, vol: 0.13, delay: i * 0.09 })); },
  right() { [784, 988, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.12, delay: i * 0.08 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
};

/* ═════════════ 상태·모듈 ═════════════ */
const app = { tab: 'lab', paused: false, quality: 'high', locked: false, wasPaused: false };
const MDONE = new Set();
let dirty = true;
const mark = () => { dirty = true; };
const ctx = { app, sfx, mark, toast, isDone: id => MDONE.has(id) };
const lab = createLab(ctx);
const torch = createTorch(ctx);
const gen = createGen(ctx);
const MOD = { lab, torch, gen };

/* ═════════════ 미션 ═════════════ */
const GROUPS = [
  { tab: 'lab', name: '① 자석·코일 실험실' },
  { tab: 'torch', name: '② 자가 발전 손전등' },
  { tab: 'gen', name: '③ 발전기와 발전소' },
];
const TABNUM = { lab: '①', torch: '②', gen: '③' };
const MISSIONS = [
  { id: 'magInOut', label: '넣고빼기', tab: 'lab', step: '자석 넣고 빼기', text: '❶ 자석을 끌어 코일 속에 넣었다가 빼기', ok: lab.done.magInOut },
  { id: 'magStill', label: '멈추기', tab: 'lab', step: '넣고 멈추기', text: '❷ 자석을 코일 속에 넣고 가만히 두기', ok: lab.done.magStill },
  { id: 'coilMove', label: '코일움직', tab: 'lab', step: '코일 움직이기', text: '❸ [코일 움직이기]로 바꾸고 코일을 자석에 씌웠다가 빼기', ok: lab.done.coilMove },
  { id: 'speed', label: '빠르기', tab: 'lab', step: '빠르기 비교', text: '❹ 자석을 천천히 한 번, 빠르게 한 번 넣어 보기', ok: lab.done.speed },
  { id: 'table', label: '결과표', tab: 'lab', step: '결과 표·조건 정리', text: '❺ 결과 표 3칸과 \'전류가 흐르는 조건\'을 골라 정리하기', ok: lab.done.table },
  { id: 'shakeOn', label: '불켜기', tab: 'torch', step: '흔들어 불 켜기', text: '❶ 스위치를 켜고 손전등을 흔들어 전구 켜기', ok: torch.done.shakeOn },
  { id: 'bright', label: '밝게', tab: 'torch', step: '밝게 켜기', text: '❷ 더 세게 흔들어 전구를 \'밝음\'까지 켜기', ok: torch.done.bright },
  { id: 'zoom', label: '확대보기', tab: 'torch', step: '확대해서 보기', text: '❸ [확대 보기]를 켜고 자석이 코일을 지나갈 때 유도 전류 보기', ok: torch.done.zoom },
  { id: 'compare', label: '전지비교', tab: 'torch', step: '전지 손전등과 비교', text: '❹ 전지 손전등과 비교해 전지 대신 전기를 만드는 부품 고르기', ok: torch.done.compare },
  { id: 'parts', label: '부품이름', tab: 'gen', step: '부품 이름 붙이기', text: '❶ 이름표(자석·코일·전구)를 발전기 그림에 붙이기', ok: gen.done.parts },
  { id: 'crank', label: '손잡이', tab: 'gen', step: '손잡이 돌리기', text: '❷ [손잡이]로 발전기를 돌려 전구 켜기', ok: gen.done.crank },
  { id: 'blow', label: '날개불기', tab: 'gen', step: '회전 날개 불기', text: '❸ [회전 날개]를 골라 \'후— 불기\'로 날개 돌리기', ok: gen.done.blow },
  { id: 'plants', label: '발전소', tab: 'gen', step: '수력·풍력 발전소', text: '❹ 수력·풍력 발전소를 돌려 보고 발전기를 돌리는 것 고르기', ok: gen.done.plants },
];
const MIDS = new Set(MISSIONS.map(m => m.id));

/* 힌트(교사가 웹앱 대시보드에서 켬) — 강조할 곳·손가락 동작. 결과는 말하지 않음 */
const PLANT = { hydro: ['#srcHydro', '#hydroGate', '💧 수력 발전소', '수문'], wind: ['#srcWind', '#windSpeed', '🌬 풍력 발전소', '바람 세기'] };
const HINTS = {
  magInOut: () => {
    const h = lab.hintState();
    if (h.mode !== 'magnet') return { target: '#modeMagnet', action: 'click', text: '먼저 <b>🧲 자석 움직이기</b>를 골라요.' };
    if (!h.flags.magIn) return { target: '#lab .magnet', action: 'drag', toPoint: lab.coilPoint, text: '자석을 끌어 <b>코일 속으로</b> 넣어 봐요. 검류계 바늘을 잘 보세요.' };
    return { target: '#lab .magnet', action: 'drag', toPoint: lab.outsidePoint, text: '이번에는 자석을 코일 <b>밖으로</b> 빼 봐요.' };
  },
  magStill: () => {
    const h = lab.hintState();
    if (h.mode !== 'magnet' && !h.inside) return { target: '#modeMagnet', action: 'click', text: '<b>🧲 자석 움직이기</b>를 골라요.' };
    if (!h.inside) return { target: '#lab .magnet', action: 'drag', toPoint: lab.coilPoint, text: '자석을 코일 <b>한가운데</b>까지 넣고 손을 떼요.' };
    return { target: '#lab .meter', action: 'look', text: '손을 뗀 채 <b>2초</b> 동안 바늘을 지켜봐요.' };
  },
  coilMove: () => {
    const h = lab.hintState();
    if (h.mode !== 'coil') return { target: '#modeCoil', action: 'click', text: '이번에는 자석을 고정하고 <b>코일을 움직여</b> 봐요.' };
    if (!h.flags.coilIn) return { target: '#lab .coil', action: 'drag', toPoint: lab.magnetPoint, text: '코일을 끌어 <b>자석에 씌워</b> 봐요.' };
    return { target: '#lab .coil', action: 'slide', text: '코일을 끌어 자석에서 다시 <b>빼</b> 봐요.' };
  },
  speed: () => {
    const h = lab.hintState();
    const t = h.mode === 'magnet' ? '#lab .magnet' : '#lab .coil';
    if (!h.flags.slow) return { target: t, action: 'slide', text: '<b>아주 천천히</b> 넣고 \'최대 눈금\'을 봐요. (밖에 있을 때 시작해요)' };
    return { target: t, action: 'drag', toPoint: h.mode === 'magnet' ? lab.coilPoint : lab.magnetPoint, text: '이번에는 휙! <b>빠르게</b> 넣고 최대 눈금을 비교해요.' };
  },
  table: () => {
    const h = lab.hintState();
    if (h.firstEmpty >= 0) return { target: `#resultTable [data-col="${h.firstEmpty + 1}"]`, action: 'click', text: `움직임 기록을 보고 <b>실험하기 ${h.firstEmpty + 1}</b>에서 바늘이 어땠는지 골라요.` };
    if (!h.rowsFilled) return { target: '#logTable', action: 'look', text: '실험하기 1~3을 먼저 해 봐요.' };
    return { target: '#condChips', action: 'look', text: '세 실험을 함께 보고, <b>바늘이 움직인 때의 공통점</b>을 골라요.' };
  },
  shakeOn: () => (torch.hintState().switchOn
    ? { target: '#torch .tgrab', point: torch.bodyPoint, action: 'drag', toPoint: torch.bodyLeft, text: '손전등을 잡고 <b>좌우로 흔들어</b> 봐요.' }
    : { target: '#torch .switch', action: 'click', text: '먼저 <b>스위치</b>를 켜요.' }),
  bright: () => (torch.hintState().switchOn
    ? { target: '#shakeHard', action: 'click', text: '더 빠르게 흔들면 전구가 어떻게 될까요? (<b>세게 흔들기</b> 단추를 꾹 눌러도 돼요)' }
    : { target: '#torch .switch', action: 'click', text: '먼저 <b>스위치</b>를 켜요.' }),
  zoom: () => {
    const h = torch.hintState();
    if (!h.zoom) return { target: '#zoomBtn', action: 'click', text: '<b>확대 보기</b>를 켜요.' };
    if (!h.switchOn) return { target: '#torch .switch', action: 'click', text: '<b>스위치</b>를 켜야 전류가 흘러요.' };
    return { target: '#zoomCircle', action: 'look', text: '흔들면서 자석이 지나갈 때 <b>화살표 방향</b>을 비교해요.' };
  },
  compare: () => (torch.hintState().compare
    ? { target: '#compareChips', action: 'look', text: '두 손전등에서 <b>같은 자리</b>의 부품을 점선으로 따라가 봐요.' }
    : { target: '#compareBtn', action: 'click', text: '<b>전지 손전등</b>과 나란히 놓아 봐요.' }),
  parts: () => ({ target: () => document.querySelector('#tagTray .tag'), action: 'drag', to: () => gen.firstEmptyBox(), text: '이름표를 끌어 <b>알맞은 부품 옆</b> 빈 상자에 놓아요.' }),
  crank: () => {
    const h = gen.hintState();
    if (h.source !== 'crank') return { target: '#srcCrank', action: 'click', text: '<b>✋ 손잡이</b>를 골라요.' };
    return { target: '#gen .crankKnob', point: gen.knobPoint, action: 'slide', text: `바퀴(손잡이 공)를 잡고 <b>원을 그리며</b> 돌려요 (${Math.min(3, Math.floor(h.turns))}/3바퀴). [돌리기] 단추를 꾹 눌러도 돼요.` };
  },
  blow: () => (gen.hintState().source !== 'fan'
    ? { target: '#srcFan', action: 'click', text: '<b>💨 회전 날개</b>를 골라요.' }
    : { target: '#blowBtn', action: 'click', text: '단추를 <b>꾹 누르고 있는 동안</b> 입으로 부는 것과 같아요.' }),
  plants: () => {
    const h = gen.hintState();
    const p = ['hydro', 'wind'].find(k => !(h.ran[k] && h.chipsOk[k])) || 'hydro';
    const [btn, sl, name, what] = PLANT[p];
    if (h.source !== p) return { target: btn, action: 'click', text: `<b>${name}</b>를 골라요.` };
    if (!h.ran[p]) return { target: sl, action: 'slide', text: `<b>${what}</b>를 올려 발전기를 돌려요.` };
    return { target: '#plantChips', action: 'look', text: '장면에서 <b>날개(바퀴)를 돌리는 것</b>이 무엇인지 보고 골라요.' };
  },
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });

const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '', guide = null;
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  if (!app.locked) for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    const steps = {}, labels = {};
    MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
    SimBridge.progress(steps, labels, progressExtra());
    renderMissions();
  }
  if (fresh.length) {
    lab.refresh();
    if (!quiet) {
      const n = MDONE.size, m = fresh[fresh.length - 1];
      const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.tab));
      if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.mission(); setTimeout(() => sfx.right(), 450); }
      else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.mission(); setTimeout(() => sfx.right(), 450); }
      else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3600); sfx.mission(); }
      const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    }
    save.saveNow(snapshot);
  }
}
function progressExtra() {
  const L = lab.F;
  return {
    maxFast: L.maxPeak || 0,
    stillZero: L.stillSeen ? '예' : '아니요',
    torchBright: Math.round(torch.T.maxBright),
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
function renderSteps() {
  const ms = MISSIONS.filter(m => m.tab === app.tab);
  const next = ms.find(m => !MDONE.has(m.id));
  const html = ms.map((m, i) => `<li class="${MDONE.has(m.id) ? 'done' : ''}${next === m ? ' now' : ''}" data-n="${i + 1}">${m.step}</li>`).join('');
  const el = $('#steps');
  if (el.innerHTML !== html) el.innerHTML = html;
}
function renderMissions() {
  guide && guide.refresh();
  renderSteps();
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tab').forEach(b => {
    const g = GROUPS.find(x => x.tab === b.dataset.tab), d = g && groupDone(g);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => { const b = e.target.closest('.mitem'); if (!b || app.locked) return; closeMissions(); setTab(b.dataset.tab); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

/* ═════════════ 공통 조작 ═════════════ */
const guard = fn => (...a) => { if (!app.locked) fn(...a); };
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생' : '일시정지';
  $('#btnPlay').setAttribute('aria-pressed', p);
  document.body.classList.toggle('paused', p);
  if (p) Object.values(MOD).forEach(m => m.stopInput());
  mark();
}
function setTab(t, quiet = false) {
  if (!MOD[t]) return;
  if (t === app.tab) { if (!quiet) { sound.soft(); const st = $('#steps'); st.classList.remove('flash'); void st.offsetWidth; st.classList.add('flash'); } return; }
  Object.values(MOD).forEach(m => m.stopInput());
  app.tab = t;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  document.querySelectorAll('.pane').forEach(p => { p.hidden = p.dataset.pane !== t; });
  if (t !== 'gen') gen.deactivate();
  if (!quiet) { sound.whoosh(); sound.soft(); }
  renderMissions(); mark();
}
function setQuality(q) {
  app.quality = q;
  $('#qualityIco').textContent = q === 'high' ? '✨' : '🔅';
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', q === 'low');
  document.body.classList.toggle('low', q === 'low');
  lab.setQuality(q); mark();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', guard(() => setTab(b.dataset.tab))));
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); }));
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  MOD[app.tab].reset(); setPaused(false); sound.reset();
  toast('장면을 처음 상태로 돌렸어요 (기록과 미션은 그대로예요)'); mark();
}));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); gen.cancelSel(); $('#historyPop').hidden = true; return; }
  if (e.code !== 'Space' || app.locked) return;
  const t = e.target;
  if (t && (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t.tagName) || t.closest('svg'))) return;
  e.preventDefault(); setPaused(!app.paused); sound.click();
});

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  app.locked = on;
  if (on) {
    save.saveNow(snapshot); save.paused = true;
    app.wasPaused = app.paused; Object.values(MOD).forEach(m => m.stopInput()); closeMissions(); closeRestart();
    document.querySelectorAll('.pane input').forEach(i => { i.disabled = true; });
  } else {
    document.querySelectorAll('.pane input').forEach(i => { i.disabled = false; });
    save.paused = false;
  }
  mark();
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-6-2-02-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return { tab: app.tab, quality: app.quality, missions: [...MDONE], lab: lab.snapshot(), torch: torch.snapshot(), gen: gen.snapshot() };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.keepMissions) return d;
    lab.restore(d.lab); torch.restore(d.torch); gen.restore(d.gen);
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => {
  save.paused = true; save.clear(); sound.reset();
  setTimeout(() => location.reload(), 150);
}));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });

/* ═════════════ SimBridge 상태 (0.2초에 한 번 이하, 바뀔 때만) ═════════════ */
let lastState = '';
function pushState() {
  if (app.locked) return;
  const st = { tab: app.tab, ...lab.bridge(), ...torch.bridge(), ...gen.bridge() };
  const s = JSON.stringify(st);
  if (s !== lastState) { lastState = s; SimBridge.setState(st); }
}

/* ═════════════ 주 루프 ═════════════ */
let last = performance.now(), acc = 0, touched = false;
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { touched = true; }, { capture: true, passive: true }));
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const run = !app.paused && !app.locked;
  MOD[app.tab].frame(dt, run);
  acc += dt;
  if (acc >= 0.2) {
    acc = 0;
    pushState();
    // 열자마자(조작 전)에는 저장하지 않음 — '모두 지우기' 직후 빈 기록이 다시 저장되지 않게
    if (dirty) { dirty = false; checkMissions(); renderSteps(); if (!app.locked && (touched || restored)) save.saveSoon(snapshot); }
  }
  requestAnimationFrame(frame);
}

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
if (restored && restored.quality === 'low') setQuality('low');
lab.init(); torch.init(); gen.init();
if (restored && !restored.keepMissions && MOD[restored.tab] && restored.tab !== 'lab') setTab(restored.tab, true);
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => (m.tab !== app.tab ? TABNUM[m.tab] : ''), currentTab: () => app.tab,
  tabButton: t => document.querySelector(`.tab[data-tab="${t}"]`), tabName: t => GROUPS.find(g => g.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  restMs: 2600,   // 미션 완료 알림·결과(용어 카드 등)를 먼저 보게 힌트는 2.6초 뒤에
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
checkMissions(true); lab.refresh(); renderMissions(); pushState();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 검산용(모형 상태만)
window.__sim = { app, lab, torch, gen, missions: MDONE, list: MISSIONS, setTab };
