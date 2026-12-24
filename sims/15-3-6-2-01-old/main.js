// 15-3-6-2-01-old 에너지는 전환되고 보존돼 — ① 자석 낙하 ② 손발전기 ③ 주변의 에너지 전환
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createDrop, COND_KEYS } from './drop.js';
import { createGen } from './gen.js';
import { createCamp } from './camp.js';

const UNIT = '15-3-6-2-01-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);
const app = { tab: 'drop', paused: false, quality: 'high', locked: false };

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  tok() { sound.soft(); },
  ding() { sound.ding(); },
  dingdong() { tone({ freq: 988, type: 'sine', dur: 0.3, vol: 0.14 }); tone({ freq: 784, type: 'sine', dur: 0.45, vol: 0.14, delay: 0.16 }); },
  wrong() { tone({ freq: 230, freq2: 190, type: 'triangle', dur: 0.3, vol: 0.16 }); },
  land(i) { tone({ freq: i ? 1500 : 2100, freq2: i ? 900 : 1300, type: 'triangle', dur: 0.06, vol: 0.22 }); noise({ dur: 0.05, from: 3000, to: 1500, vol: 0.12 }); },
  ratchet() { for (let i = 0; i < 4; i++) tone({ freq: 1200, type: 'square', dur: 0.012, vol: 0.05, delay: i * 0.025 }); noise({ dur: 0.1, from: 1800, to: 900, vol: 0.06 }); },
  btick() { tone({ freq: 2400, type: 'sine', dur: 0.05, vol: 0.1 }); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
  whoosh() { sound.whoosh(); },
};
/** 이어지는 소리(웅웅·버저) — set(크기 0~1, 높이), stop() */
function loop({ freq = 220, type = 'sine', lp = 1200 } = {}) {
  const none = { set() {}, stop() {} };
  if (!sound.ready) return none;
  const c = sound.ctx, t = c.currentTime;
  const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = lp;
  g.gain.setValueAtTime(0.0001, t);
  o.connect(f).connect(g).connect(sound.master); o.start(t);
  return {
    set(v, fr) { g.gain.setTargetAtTime(Math.max(0.0001, v * 0.12), c.currentTime, 0.04); if (fr) o.frequency.setTargetAtTime(fr, c.currentTime, 0.05); },
    stop() { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0.0001, n, 0.05); o.stop(n + 0.3); },
  };
}

/* ═════════════ 공통 도우미 ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
const bubbleTimers = new Map();
function bubble(el, txt, cls = '', ms = 4200) {
  if (!el) return;
  el.textContent = txt; el.className = 'bubble ' + cls; el.hidden = false;
  clearTimeout(bubbleTimers.get(el)); bubbleTimers.set(el, setTimeout(() => { el.hidden = true; }, ms));
}
const ctx = { app, sfx, sound, toast, mark, bubble, loop, isLow: () => app.quality === 'low', unpause: () => setPaused(false) };
const drop = createDrop(ctx);
const gen = createGen(ctx);
const camp = createCamp(ctx);
const MODS = { drop, gen, camp };

/* ═════════════ 미션 ═════════════ */
const GROUPS = [
  { tab: 'drop', name: '① 자석 낙하' },
  { tab: 'gen', name: '② 손발전기' },
  { tab: 'camp', name: '③ 주변의 에너지 전환' },
];
const MISSIONS = [
  { id: 'p1', label: '예상', tab: 'drop', step: '예상하기', text: '예상하기 두 질문에 내 생각 고르기', ok: () => !!(drop.S.predLed && drop.S.predFirst) },
  { id: 'p2', label: '동시낙하', tab: 'drop', step: '동시에 떨어뜨리기', text: '감은 수 보통·LED 연결로 두 자석 동시에 떨어뜨리기', ok: () => drop.S.did.p2 },
  { id: 'p3', label: '느리게', tab: 'drop', step: '느리게 보기', text: '느리게 보기로 다시 떨어뜨려 (나)가 코일을 지날 때 막대 보기', ok: () => drop.S.did.p3 },
  { id: 'p4', label: '회로끊기', tab: 'drop', step: '회로 끊고 비교', text: '발광 다이오드 연결을 끊고 떨어뜨려 비교하기', ok: () => drop.S.did.p4 },
  { id: 'p5', label: '많이감기', tab: 'drop', step: '많이 감기', text: '감은 수를 많이로 바꿔 떨어뜨리기(LED 연결)', ok: () => drop.S.did.p5 },
  { id: 'q1', label: '둘다열기', tab: 'gen', step: '둘 다 열기', text: '스위치 둘 다 열고 A 손잡이 10회 돌리기', ok: () => gen.S.rec[0] != null },
  { id: 'q2', label: '1만닫기', tab: 'gen', step: '1만 닫기', text: '스위치 1만 닫고 A를 10회 돌리기', ok: () => gen.S.rec[1] != null },
  { id: 'q3', label: '2만닫기', tab: 'gen', step: '2만 닫기', text: '스위치 2만 닫고 A를 10회 돌리기', ok: () => gen.S.rec[2] != null },
  { id: 'q4', label: '둘다닫기', tab: 'gen', step: '둘 다 닫기', text: '스위치 둘 다 닫고 A를 10회 돌리기', ok: () => gen.S.rec[3] != null },
  { id: 'q5', label: '흐름도', tab: 'gen', step: '흐름도 이름표', text: '에너지 흐름도 빈칸 3곳에 알맞은 에너지 이름표 놓기', ok: () => gen.S.labels.every(Boolean) },
  { id: 'r1', label: '손전등', tab: 'camp', step: '손전등', text: '손전등의 전환 전·후 에너지 고르기', ok: () => camp.isOk('torch') },
  { id: 'r2', label: '손뼉', tab: 'camp', step: '손뼉', text: '손뼉의 전환 전·후 에너지 고르기', ok: () => camp.isOk('clap') },
  { id: 'r3', label: '모닥불', tab: 'camp', step: '모닥불', text: '모닥불의 전환 전·후 에너지 고르기', ok: () => camp.isOk('fire') },
  { id: 'r4', label: '기타', tab: 'camp', step: '기타', text: '기타 연주의 전환 전·후 에너지 고르기', ok: () => camp.isOk('guitar') },
  { id: 'r5', label: '강아지', tab: 'camp', step: '강아지', text: '달리는 강아지의 전환 전·후 에너지 고르기', ok: () => camp.isOk('dog') },
  { id: 'r6', label: '선풍기', tab: 'camp', step: '선풍기', text: '휴대용 선풍기의 전환 전·후 에너지 고르기', ok: () => camp.isOk('fan') },
];

/* 힌트 — 강조할 곳·손가락 동작 (정답·결과는 말하지 않음) */
const dropBtn = (text) => ({ target: '#dropBtn', text });
const crank = (text) => ({ target: '#genCv', point: gen.knobPoint, action: 'drag', toPoint: gen.knobOpp, text });
/** 스위치 힌트 — 지금 상태에 맞는 단계: 바꿔야 할 스위치를 하나씩 가리키고 말풍선도 그 스위치에 맞춤 */
function genHint(sw1, sw2, text2) {
  const say = (i, close) => `${i === 1 ? '꼬마전구' : '버저'} 쪽 <b>스위치 ${i}</b>${i === 1 ? '을' : '를'} ${close ? '닫아요' : '열어요'}.`;
  return () => {
    const n = (gen.S.sw1 !== sw1) + (gen.S.sw2 !== sw2);
    const pre = n === 2 ? '먼저 ' : '';
    if (gen.S.sw1 !== sw1) return { target: '#sw1Btn', text: pre + say(1, sw1) };
    if (gen.S.sw2 !== sw2) return { target: '#sw2Btn', text: say(2, sw2) };
    if (gen.S.ang >= 3600) return { target: '#againBtn', text: '<b>다시 하기</b>를 눌러 돌린 횟수를 0으로 돌려요.' };
    return crank(text2);
  };
}
function campHint(id, text) {
  return () => {
    if (camp.S.sel !== id) return { target: '#campCv', point: () => camp.objPoint(id), text };
    if (!camp.S.before || !camp.S.after.length) return { target: '#beforeChips', action: 'look', text: '<b>전환 전</b> 하나, <b>전환 후</b>를 골라 [확인]을 눌러요.' };
    return { target: '#checkBtn', text: '다 골랐으면 <b>확인</b>을 눌러요.' };
  };
}
const HINTS = {
  p1: () => (!drop.S.predLed ? { target: '#predLed', text: '정답은 없어요. 실험 전에 내 생각을 골라 봐요.' } : { target: '#predFirst', text: '어느 자석이 먼저 바닥에 닿을지 골라요.' }),
  p2: () => drop.S.phase === 'running' ? { target: '#dropCv', point: drop.coilPoint, action: 'look', text: '자석이 떨어지는 것을 지켜봐요.' }
    : drop.S.turns !== '보통' ? { target: '#tNormal', text: '처음엔 <b>보통·연결</b>로 해요.' }
      : !drop.S.led ? { target: '#ledOnBtn', text: '처음엔 <b>보통·연결</b>로 해요.' }
        : dropBtn('두 자석을 같은 순간에 놓아요.'),
  p3: () => !drop.S.slow ? { target: '#slowBtn', text: '<b>느리게 보기</b>를 켜고 떨어뜨려 봐요.' }
    : drop.S.phase === 'running' ? { target: '#dropCv', point: drop.coilPoint, action: 'look', text: '자석이 코일을 지날 때 막대와 LED를 지켜봐요.' }
      : dropBtn('느리게 보기를 켠 채 떨어뜨려요.'),
  p4: () => drop.S.led ? { target: '#ledOffBtn', text: '코일은 그대로 두고 회로만 끊어 봐요.' } : dropBtn('두 관의 도착 시간을 비교해요.'),
  p5: () => drop.S.turns !== '많이' ? { target: '#tMany', text: '코일을 더 많이 감으면 어떻게 될까요?' }
    : !drop.S.led ? { target: '#ledOnBtn', text: '발광 다이오드를 다시 <b>연결</b>해요.' } : dropBtn('많이 감은 코일로 떨어뜨려요.'),
  q1: genHint(false, false, '손잡이를 잡고 빙글빙글 10번 돌려요.'),
  q2: genHint(true, false, 'B가 몇 번 도는지 세어 봐요.'),
  q3: genHint(false, true, '손잡이를 10번 돌려요.'),
  q4: genHint(true, true, '전구와 버저도 함께 지켜봐요.'),
  q5: () => {
    if (!gen.allRec()) return { target: '#recCard', action: 'look', text: '먼저 네 가지 조합을 다 해 봐요.' };
    const i = gen.S.labels.findIndex(v => !v);
    const say = ['꼬마전구에서는 무엇이 나오나요?', '버저에서는 무엇이 나오나요?', '손발전기 B에서는 무엇이 나오나요?'][Math.max(0, i)];
    return { target: '#tchips', action: 'drag', toPoint: () => gen.slotPoint(Math.max(0, i)), text: `${say} 알맞은 이름표를 끌어 놓아요.` };
  },
  r1: campHint('torch', '손전등을 눌러요.'),
  r2: campHint('clap', '손뼉을 칠 때 무엇이 나오나요?'),
  r3: campHint('fire', '나무 속에 저장된 에너지는? 나오는 것은 하나뿐일까요?'),
  r4: campHint('guitar', '줄을 튕기는 손의 움직임이 무엇이 될까요?'),
  r5: campHint('dog', '강아지가 먹은 음식 속 에너지를 떠올려요.'),
  r6: campHint('fan', '날개가 도는 것은 어떤 에너지일까요?'),
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const TABNUM = { drop: '①', gen: '②', camp: '③' };
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
let p2Time = null;   // (나) 보통·연결 도착 시간 — ↺·[실험만 처음으로] 뒤에도 교사 표에 남김
function progressExtra() {
  const r = drop.S.runs['보통·연결'];
  if (r) p2Time = r.tB;
  return {
    대미션: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
    B회전: gen.S.rec.map(v => (v == null ? '-' : v)).join('/'),
    낙하: p2Time != null ? `${(+p2Time).toFixed(2)} s` : '-',
    예상: drop.S.predFirst || '-',
  };
}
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
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function renderSteps() {
  const ms = MISSIONS.filter(m => m.tab === app.tab);
  const next = ms.find(m => !MDONE.has(m.id));
  $('#steps').innerHTML = ms.map((m, i) => `<li class="${MDONE.has(m.id) ? 'done' : ''}${next === m ? ' now' : ''}" title="${m.text}"><i>${MDONE.has(m.id) ? '✓' : i + 1}</i><span>${m.step}</span></li>`).join('');
}
let guide = null;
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
  const next = MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.tab === g.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  renderSteps();
  guide && guide.refresh();
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => { const b = e.target.closest('.mitem'); if (!b) return; closeMissions(); setTab(b.dataset.tab); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

/* ═════════════ SimBridge 상태 ═════════════ */
function bridgeState() { return { tab: { drop: '1', gen: '2', camp: '3' }[app.tab], ...drop.bridge(), ...gen.bridge(), ...camp.bridge() }; }
function flush() {
  dirty = false;
  if (!app.locked) SimBridge.setState(bridgeState());
  checkMissions();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 150);

/* ═════════════ 탭·공통 조작 ═════════════ */
const guard = fn => (...a) => { if (!app.locked) fn(...a); };
function setTab(t, quiet = false) {
  if (!MODS[t]) return;
  if (t === app.tab) { if (!quiet) { sfx.tok(); const st = $('#steps'); st.classList.remove('flash'); void st.offsetWidth; st.classList.add('flash'); } return; }
  if (app.tab === 'gen') { gen.S.auto = false; gen.stopLoops(); }
  if (app.tab === 'drop' && drop.S.phase === 'running') drop.stopLoops();
  app.tab = t;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  document.querySelectorAll('.pane').forEach(p => { p.hidden = p.dataset.pane !== t; });
  MODS[t].onShow();
  MODS[t].renderPanel();
  renderSteps();
  if (!quiet) sfx.whoosh();
  mark();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '재생' : '일시정지';
  document.body.classList.toggle('paused', p);
  drop.pause(p);
  if (p) gen.stopLoops();
  mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); toast(app.paused ? '멈췄어요 (▶로 다시 재생)' : '다시 움직여요', 1600); }));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', q === 'low');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  Object.values(MODS).forEach(m => m.setQuality());
  mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (빛 번짐·전류 점·움직임을 줄여요)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  MODS[app.tab].reset();
  sfx.whoosh(); sound.reset();
  toast('이 탭의 실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요', 2600);
  mark();
}));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); }
  if (app.locked) return;
  MODS[app.tab].onKey && MODS[app.tab].onKey(e);
});

/* ═════════════ 애니메이션 ═════════════ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const m = MODS[app.tab];
  if (!app.paused && !app.locked) m.step(dt);
  if (m.needsDraw()) m.render();
  requestAnimationFrame(frame);
}

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;
  if (on) { closeMissions(); closeRestart(); gen.S.auto = false; gen.stopLoops(); drop.stopLoops(); }
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-6-2-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return { tab: app.tab, quality: app.quality, missions: [...MDONE], p2Time, drop: drop.snapshot(), gen: gen.snapshot(), camp: camp.snapshot() };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (d.p2Time != null && isFinite(d.p2Time)) p2Time = +d.p2Time;
    if (!d.keepMissions) { drop.restore(d.drop); gen.restore(d.gen); camp.restore(d.camp); }
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  save.paused = false; save.saveNow(() => ({ missions: [...MDONE], quality: app.quality, tab: app.tab, p2Time, keepMissions: true }));
  save.paused = true; sound.reset();
  setTimeout(() => location.reload(), 150);
}));
$('#rsAll').addEventListener('click', guard(() => { save.paused = true; save.clear(); sound.reset(); setTimeout(() => location.reload(), 150); }));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#restartPop, #btnRestart')) closeRestart(); });

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
Object.values(MODS).forEach(m => m.init());
if (restored && MODS[restored.tab] && restored.tab !== 'drop') setTab(restored.tab, true);
else drop.onShow();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => `${TABNUM[m.tab]}-${MISSIONS.filter(x => x.tab === m.tab).indexOf(m) + 1}`, currentTab: () => app.tab,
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
window.__sim = { app, drop, gen, camp, missions: MDONE, bridgeState, guide, COND_KEYS };
