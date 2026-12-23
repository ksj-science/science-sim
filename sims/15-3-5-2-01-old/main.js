// 15-3-5-2-01-old 멘델의 유전 원리 — 우열의 원리·분리의 법칙(바둑알 모의 실험)·퍼넷 사각형·독립의 법칙
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createDom } from './dom.js';
import { createSeg } from './seg.js';
import { createPunnett } from './punnett.js';
import { createIndep } from './indep.js';

const UNIT = '15-3-5-2-01-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);
const app = { tab: 'dom', paused: false, quality: 'high', locked: false };

/* ═════════════ 애니메이션 시계 (일시정지하면 멈춤) ═════════════ */
let clock = 0;
const tweens = new Set();
const easeIO = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
/** ms 동안 fn(0~1) 호출, 끝나면 resolve. owner 별로 취소 가능 */
function tween(ms, fn, owner, ease = easeIO) {
  return new Promise(res => {
    const tw = { t0: clock, ms: Math.max(1, ms), fn, res, owner, ease };
    tweens.add(tw);
    try { fn(0); } catch (e) { console.warn(e); }
  });
}
const wait = (ms, owner) => tween(ms, () => {}, owner, t => t);
function cancelTweens(owner) { for (const tw of [...tweens]) if (tw.owner === owner) { tweens.delete(tw); tw.res(); } }
let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last); last = now;
  if (!app.paused && !app.locked) clock += dt;
  for (const tw of [...tweens]) {
    const k = Math.min(1, Math.max(0, (clock - tw.t0) / tw.ms));
    try { tw.fn(tw.ease(k)); } catch (e) { console.warn(e); }
    if (k >= 1) { tweens.delete(tw); tw.res(); }
  }
  seg.frame && seg.frame();
  requestAnimationFrame(frame);
}

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  tok() { sound.soft(); },
  ding() { sound.ding(); },
  wrong() { tone({ freq: 230, freq2: 190, type: 'triangle', dur: 0.3, vol: 0.16 }); },
  swish() { noise({ dur: 0.45, from: 2600, to: 5200, vol: 0.05 }); tone({ freq: 1800, freq2: 2400, type: 'sine', dur: 0.2, vol: 0.025 }); },
  pop(i = 0) { const f = 520 * Math.pow(2, (i * 1.5) / 12); tone({ freq: f, freq2: f * 1.6, type: 'sine', dur: 0.09, vol: 0.14 }); },
  badge() { sound.record(); },
  clack(d = 0) { tone({ freq: 2600, freq2: 1700, type: 'triangle', dur: 0.04, vol: 0.18, delay: d }); noise({ dur: 0.03, from: 4200, to: 2600, vol: 0.1 }); },
  rustle() { tone({ freq: 900, freq2: 700, type: 'triangle', dur: 0.05, vol: 0.04 }); noise({ dur: 0.16, from: 1800, to: 3600, vol: 0.06 }); setTimeout(() => noise({ dur: 0.16, from: 2000, to: 3800, vol: 0.05 }), 150); },
  tick() { tone({ freq: 1900, type: 'sine', dur: 0.025, vol: 0.035 }); },
  chord() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.11, delay: i * 0.07 })); },
  snap() { sound.record(); },
  boing() { tone({ freq: 360, freq2: 150, type: 'sine', dur: 0.22, vol: 0.16 }); },
  brush() { noise({ dur: 0.14, from: 900, to: 2600, vol: 0.08 }); tone({ freq: 600, freq2: 900, type: 'sine', dur: 0.08, vol: 0.05 }); },
  pass() { [784, 988, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.12, delay: i * 0.08 })); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
  whoosh() { sound.whoosh(); tone({ freq: 700, freq2: 1100, type: 'sine', dur: 0.08, vol: 0.04 }); },
};

/* ═════════════ 공통 도우미 ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
const bubbleTimers = new Map();
function bubble(el, txt, cls = '', ms = 4200) {
  if (!el) return;
  el.innerHTML = txt; el.className = 'bubble ' + cls; el.hidden = false;
  clearTimeout(bubbleTimers.get(el)); bubbleTimers.set(el, setTimeout(() => { el.hidden = true; }, ms));
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.getBoundingClientRect(); el.classList.add('shake'); }
/** 화면 좌표 → SVG viewBox 좌표 */
function svgPt(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}
const ctx = { app, sfx, sound, toast, tween, wait, cancelTweens, mark, bubble, shake, svgPt, isLow: () => app.quality === 'low' };

const dom = createDom(ctx);
const seg = createSeg(ctx);
const pun = createPunnett(ctx);
const ind = createIndep(ctx);
const MODS = { dom, seg, punnett: pun, indep: ind };

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: 'dom', name: '① 우열의 원리' },
  { tab: 'seg', name: '② 분리의 법칙' },
  { tab: 'punnett', name: '③ 퍼넷 사각형' },
  { tab: 'indep', name: '④ 독립의 법칙' },
];
const MISSIONS = [
  { id: 'selfPure', label: '순종확인', tab: 'dom', step: '순종 확인하기(자가 수분)', text: '어버이 완두를 자가 수분해 순종인지 확인하기', ok: () => dom.S.selfTested.length > 0 },
  { id: 'predict', label: '예측', tab: 'dom', step: '결과 예측하기', text: '잡종 1대 완두가 어떤 모양일지 예측하기', ok: () => !!dom.S.prediction },
  { id: 'cross', label: '타가수분', tab: 'dom', step: '타가 수분하기', text: '순종 둥근 완두와 주름진 완두를 타가 수분하기', ok: () => dom.S.crossed },
  { id: 'traits', label: '7형질', tab: 'dom', step: '다른 형질도 교배하기', text: '씨 모양 말고 다른 형질 카드 3장 이상 교배하기', ok: () => dom.S.traitsOpened.filter(t => t !== 'seedShape').length >= 3 },
  { id: 'draw1', label: '첫꺼내기', tab: 'seg', step: '바둑알 꺼내기', text: '두 주머니에서 바둑알을 하나씩 꺼내기', ok: () => seg.S.table20.length >= 1 },
  { id: 'rec20', label: '20회', tab: 'seg', step: '20회 기록하기', text: '20회 꺼내 기록표 채우기', ok: () => seg.S.table20.length >= 20 },
  { id: 'meaning', label: '뜻고르기', tab: 'seg', step: '꺼내는 행동의 뜻 고르기', text: '바둑알을 꺼내고 모으는 행동의 뜻 고르기', ok: () => seg.meaningOk() },
  { id: 'many', label: '200회', tab: 'seg', step: '많이 반복하기(200회 이상)', text: '모두 200회 이상 꺼내 비율 살펴보기', ok: () => seg.total() >= 200 },
  { id: 'gametes', label: '생식세포', tab: 'punnett', step: '생식세포 넣기', text: '잡종 1대 Yy의 생식세포를 빈 원에 넣기', ok: () => pun.S.pea.gamOk },
  { id: 'paint', label: '색칠', tab: 'punnett', step: '잡종 2대 색칠하기', text: '잡종 2대 완두 4칸을 알맞게 색칠하기', ok: () => pun.S.pea.passed },
  { id: 'fly', label: '초파리', tab: 'punnett', step: '초파리 날개에 적용하기', text: '초파리 날개 사각형도 채우기', ok: () => pun.S.fly.passed },
  { id: 'gametes4', label: '4생식세포', tab: 'indep', step: '잡종 1대의 생식세포 만들기', text: '잡종 1대 RrYy의 생식세포 4종류를 양쪽 변에 넣기', ok: () => ind.S.gamOk },
  { id: 'fill16', label: '16칸', tab: 'indep', step: '16칸 채우기', text: '4×4 사각형 16칸 채우기', ok: () => ind.S.filled },
  { id: 'count', label: '표현형세기', tab: 'indep', step: '표현형 세기', text: '네 가지 표현형의 칸 수 세기', ok: () => ind.S.countOk },
  { id: 'split', label: '따로세기', tab: 'indep', step: '모양·색깔 따로 세기', text: '모양만, 색깔만 따로 세어 비 구하기', ok: () => ind.S.splitOk },
];
/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js) */
const openSlot = sel => () => [...document.querySelectorAll(`${sel} [data-slot]`)].find(e => !e.classList.contains('full'));
const HINTS = {
  selfPure: { target: '#dSelfR', text: '아래 <b>🌼 둥근 자가 수분</b> 단추를 눌러 어버이가 순종인지 확인해요.' },
  predict: { target: '#domPred', action: 'look', text: '오른쪽 보기 중에서 잡종 1대 완두의 모양을 <b>예측</b>해 하나 골라요.' },
  cross: { target: '#domSvg .brush', action: 'drag', to: '#domSvg [data-flower="RR"]', text: '붓을 끌어 한 그루의 꽃에 대어 꽃가루를 묻히고, <b>다른 그루의 암술</b>로 옮겨요. (아래 [타가 수분] 단추로도 돼요)' },
  traits: () => ({ target: [...document.querySelectorAll('#traits .trait')].find(b => b.dataset.id !== 'seedShape' && !b.classList.contains('open')), text: `씨 모양 말고 다른 형질 카드를 눌러 교배해요. (${dom.S.traitsOpened.filter(t => t !== 'seedShape').length}/3)` }),
  draw1: { target: '#sDraw', text: '<b>꺼내기</b>를 눌러 두 주머니에서 바둑알을 하나씩 꺼내요.' },
  rec20: () => ({ target: '#sDraw', text: `<b>꺼내기</b>를 계속 눌러 기록표 20칸을 채워요. (지금 ${seg.S.table20.length}/20)` }),
  meaning: () => ({ target: seg.S.meaning && seg.S.meaning.draw ? '#qJoin' : '#qDraw', action: 'look', text: '바둑알을 <b>꺼내는</b> 행동과 <b>모으는</b> 행동이 무엇을 뜻하는지 골라요.' }),
  many: { target: '#s100', text: '<b>+100회</b>를 눌러 모두 200회 넘게 꺼내 보고 비율이 어디로 가까워지는지 봐요.' },
  gametes: () => pun.S.pea.slots && pun.S.pea.slots.every(Boolean)
    ? { target: '#pGamCheck', text: '다 넣었으면 <b>확인</b>을 눌러요.' }
    : { target: '#punTray .piece', action: 'drag', to: openSlot('#punSvg'), text: '아래 생식세포 조각을 끌어 사각형 바깥의 <b>빈 원</b>에 넣어요.' },
  paint: { target: '#punSvg [data-cell]', text: '붓 색을 고르고 잡종 2대 칸을 눌러 색칠한 뒤 <b>확인</b>을 눌러요.' },
  fly: () => pun.S.view !== 'fly'
    ? { target: '#pFly', text: '<b>초파리 날개</b> 단추를 눌러 같은 방법으로 해 봐요.' }
    : pun.S.fly.gamOk
      ? { target: '#punSvg [data-cell]', text: '칸을 눌러 색칠하고 <b>확인</b>을 눌러요.' }
      : { target: '#punTray .piece', action: 'drag', to: openSlot('#punSvg'), text: '생식세포 조각을 끌어 <b>빈 원</b>에 넣어요.' },
  gametes4: () => !ind.S.made
    ? { target: '#iMake', text: '<b>생식세포 만들기</b>를 눌러 RrYy가 만드는 생식세포를 꺼내요.' }
    : [...ind.S.slotsF, ...ind.S.slotsM].every(Boolean)
      ? { target: '#iGamCheck', text: '다 넣었으면 <b>확인</b>을 눌러요.' }
      : { target: '#indTray .piece', action: 'drag', to: openSlot('#indSvg'), text: '생식세포 4종류를 끌어 양쪽 변의 <b>빈 원</b>에 넣어요.' },
  fill16: { target: '#iFill', text: '<b>16칸 채우기</b>를 눌러 잡종 2대를 모두 만들어요.' },
  count: { target: '#iCounts input', action: 'type', text: '표현형마다 칸 수를 세어 적고 <b>확인</b>을 눌러요. (왼쪽 단추를 누르면 그 칸만 빛나요)' },
  split: () => ({ target: ind.S.viewMode === 'none' ? '#iViewShape' : '#iSplitCheck', text: '<b>모양만 보기</b>·<b>색깔만 보기</b>로 두 무리 칸 수를 세어 비를 적고 확인해요.' }),
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const TABNUM = { dom: '①', seg: '②', punnett: '③', indep: '④' };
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
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 4개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function progressExtra() {
  const r = seg.ratio();
  return {
    drawsTotal: seg.total(),
    roundRatio: r == null ? '' : r.toFixed(2),
    rec20: seg.rec20Text(),
    bigMissions: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
function renderSteps() {
  const ms = MISSIONS.filter(m => m.tab === app.tab);
  const next = ms.find(m => !MDONE.has(m.id));
  $('#steps').innerHTML = ms.map((m, i) => `<li class="${MDONE.has(m.id) ? 'done' : ''}${next === m ? ' now' : ''}"><i>${MDONE.has(m.id) ? '✓' : i + 1}</i><span>${m.step}</span></li>`).join('');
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
function bridgeState() {
  return { tab: app.tab, ...dom.bridge(), ...seg.bridge(), ...pun.bridge(), ...ind.bridge() };
}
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
  if (t === app.tab) { if (!quiet) { sfx.tok(); const st = $('#steps'); st.classList.remove('flash'); void st.offsetWidth; st.classList.add('flash'); } return; }
  app.tab = t;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  document.querySelectorAll('.pane').forEach(p => { p.hidden = p.dataset.pane !== t; });
  MODS[t].onShow && MODS[t].onShow();
  renderSteps();
  if (!quiet) sfx.whoosh();
  mark();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '애니메이션 재생' : '애니메이션 일시정지';
  document.body.classList.toggle('paused', p);
  mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); if (app.paused) toast('애니메이션을 멈췄어요 (▶로 다시 재생)', 2000); }));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', q === 'low');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  Object.values(MODS).forEach(m => m.setQuality && m.setQuality(q));
  mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (그림자·효과를 줄여요)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  MODS[app.tab].reset();
  sfx.whoosh(); sound.reset();
  toast('이 탭의 조작을 처음으로 돌렸어요 · 미션 기록은 그대로예요', 2600);
  mark();
}));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); closePop('#clearPop'); }
  if (app.locked) return;
  MODS[app.tab].onKey && MODS[app.tab].onKey(e);
});

/* ② 기록 지우기 고르기 창 */
function closePop(sel) { const p = $(sel); if (p && !p.hidden) p.hidden = true; }
seg.onAskClear = (btn) => {
  const pop = $('#clearPop'), r = btn.getBoundingClientRect();
  pop.style.top = `${Math.max(60, Math.round(r.top - 180))}px`; pop.hidden = false; sound.soft();
};
$('#clrNo').addEventListener('click', () => { closePop('#clearPop'); sound.softLow(); });
$('#clrYes').addEventListener('click', guard(() => { closePop('#clearPop'); seg.reset(); sound.reset(); toast('바둑알 기록을 지웠어요 · 미션 기록은 그대로예요', 2600); mark(); }));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#clearPop, #sClear')) closePop('#clearPop'); });

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { closeMissions(); closeRestart(); closePop('#clearPop'); Object.values(MODS).forEach(m => m.cancelDrag && m.cancelDrag()); }
  document.querySelectorAll('.pane input').forEach(i => { i.disabled = on || i.dataset.off === '1'; });
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-5-2-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  const base = { tab: app.tab, quality: app.quality, missions: [...MDONE], dom: dom.snapshot(), punnett: pun.snapshot(), indep: ind.snapshot() };
  return [{ ...base, seg: seg.snapshot(true) }, { ...base, seg: seg.snapshot(false) }];
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions) {
      dom.restore(d.dom); seg.restore(d.seg); pun.restore(d.punnett); ind.restore(d.indep);
    }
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

/* ═════════════ 시작 ═════════════ */
const restored = restoreSaved();
Object.values(MODS).forEach(m => m.init());
if (restored && MODS[restored.tab] && restored.tab !== 'dom') setTab(restored.tab, true);
else MODS.dom.onShow();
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
window.__sim = { app, dom, seg, pun, ind, missions: MDONE, bridgeState, guide };
