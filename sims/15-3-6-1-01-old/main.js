// 15-3-6-1-01-old 떨어지는 물체의 역학적 에너지 — ① 낙하 실험 · ② 에너지 표 · ③ 사과 낙하
import { sound } from '../../lib/sound.js';
import { toast, paintRange } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { createLab } from './lab.js';
import { createTable } from './table.js';
import { createApple } from './apple.js';

const UNIT = '15-3-6-1-01-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);
const app = { tab: 'lab', paused: false, quality: 'high', locked: false };
app.hiddenTab = t => app.tab !== t;

/* ═════════════ 소리 ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  tok() { sound.soft(); },
  softLow() { sound.softLow(); },
  click() { sound.click(); },
  tick(v) { sound.tick(v); },
  switch() { sound.switchClick(); },
  snap() { tone({ freq: 2400, freq2: 1500, type: 'square', dur: 0.03, vol: 0.08 }); tone({ freq: 1200, type: 'triangle', dur: 0.05, vol: 0.12, delay: 0.035 }); },
  swish() { noise({ dur: 0.4, from: 700, to: 2600, vol: 0.07 }); tone({ freq: 520, freq2: 300, type: 'sine', dur: 0.3, vol: 0.04 }); },
  swishUp() { sound.swishUp(); tone({ freq: 400, freq2: 800, type: 'sine', dur: 0.2, vol: 0.05 }); },
  beep(f = 1760) { tone({ freq: f, type: 'square', dur: 0.08, vol: 0.06 }); },
  clack() { tone({ freq: 1900, freq2: 1300, type: 'triangle', dur: 0.05, vol: 0.18 }); noise({ dur: 0.05, from: 3800, to: 2200, vol: 0.08 }); },
  bump() { tone({ freq: 160, freq2: 90, type: 'sine', dur: 0.16, vol: 0.32 }); noise({ dur: 0.07, from: 900, to: 400, vol: 0.14 }); },
  warn() { tone({ freq: 660, type: 'triangle', dur: 0.13, vol: 0.12 }); tone({ freq: 520, type: 'triangle', dur: 0.18, vol: 0.12, delay: 0.15 }); },
  crumple() { for (let i = 0; i < 4; i++) noise({ dur: 0.05, from: 2600 + i * 400, to: 5200, vol: 0.06 }); setTimeout(() => noise({ dur: 0.12, from: 1800, to: 4200, vol: 0.05 }), 90); },
  ding() { [1047, 1319, 1568].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.22, vol: 0.12, delay: i * 0.06 })); },
  scale() { tone({ freq: 2000, type: 'square', dur: 0.07, vol: 0.05 }); tone({ freq: 2000, type: 'square', dur: 0.1, vol: 0.05, delay: 0.55 }); },
  record() { tone({ freq: 880, freq2: 1175, type: 'sine', dur: 0.1, vol: 0.08, delay: 0.05 }); },
  ok() { tone({ freq: 1319, type: 'sine', dur: 0.35, vol: 0.14 }); tone({ freq: 1976, type: 'sine', dur: 0.4, vol: 0.06, delay: 0.04 }); },
  bad() { tone({ freq: 220, freq2: 150, type: 'sawtooth', dur: 0.25, vol: 0.07 }); },
  wrong() { tone({ freq: 260, freq2: 200, type: 'triangle', dur: 0.22, vol: 0.14 }); },
  key() { tone({ freq: 1700, type: 'sine', dur: 0.02, vol: 0.06 }); },
  thud(l = 0.6) { tone({ freq: 120, freq2: 55, type: 'sine', dur: 0.25, vol: 0.4 * l }); noise({ dur: 0.1, from: 500, to: 200, vol: 0.12 * l }); },
  chime() { sound.chime(); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.42, vol: 0.13, delay: i * 0.13 })); tone({ freq: 1047, type: 'sine', dur: 0.7, vol: 0.07, delay: 0.4 }); },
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
function svgPt(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}
const ctx = { app, sfx, toast, mark, bubble, svgPt, paint: paintRange };
const lab = createLab(ctx);
ctx.lab = lab;
ctx.setBall = k => setBallAll(k);
const table = createTable(ctx);
const apple = createApple(ctx);
const MODS = { lab, table, apple };
function setBallAll(k) {
  if (app.locked || lab.isFalling()) return;
  if (lab.S.pending && k !== lab.S.ball) { toast('① 낙하 실험에서 관에 부딪친 결과를 먼저 정해요', 2400); sfx.wrong(); return; }
  if (k !== lab.S.ball) { lab.S.ball = k; lab.S.loc = 'hand'; lab.S.disp = [null, null]; sfx.tok(); }
  lab.render(); lab.renderSide(); table.renderAll(); mark();
}
ctx.onBall = () => table.renderAll();

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: 'lab', name: '① 낙하 실험' },
  { tab: 'table', name: '② 에너지 표' },
  { tab: 'apple', name: '③ 사과 낙하' },
];
const L = lab.S, T = table.S, A = apple.S;
const ballDone = k => L.balls[k].avg50 != null && L.balls[k].mass != null;
const MISSIONS = [
  { id: 'e1', label: '측정기', tab: 'lab', step: '측정기 설치', text: '속력 측정기 2개를 관의 0 cm, 50 cm 지점에 설치하기', ok: () => lab.sensorsOk() },
  { id: 'e2', label: '첫낙하', tab: 'lab', step: '첫 낙하', text: '쇠구슬을 떨어뜨려 두 측정기의 값 읽기', ok: () => L.balls.small.t50.length + L.balls.large.t50.length >= 1 },
  { id: 'e3', label: '부딪침', tab: 'lab', step: '부딪친 결과', text: '관에 부딪친 결과를 어떻게 할지 정하기', ok: () => L.bumpChoice != null },
  { id: 'e4', label: '5회평균', tab: 'lab', step: '5회·평균', text: '작은 쇠구슬로 5회 측정을 채우고 평균값 구하기', ok: () => L.balls.small.avg50 != null },
  { id: 'e5', label: '질량', tab: 'lab', step: '질량 재기', text: '쇠구슬을 전자저울에 올려 질량 재기', ok: () => L.balls.small.mass != null || L.balls.large.mass != null },
  { id: 'e6', label: '큰구슬', tab: 'lab', step: '큰 쇠구슬', text: '큰 쇠구슬로 바꿔 5회 측정·평균·질량까지 하기', ok: () => ballDone('large') },
  { id: 't1', label: '운동E', tab: 'table', step: '운동 에너지', text: '높이 0·50·100 cm의 운동 에너지 칸 채우기', ok: () => T.everDone.ek },
  { id: 't2', label: '위치E', tab: 'table', step: '위치 에너지', text: '높이 0·50·100 cm의 위치 에너지 칸 채우기', ok: () => T.everDone.ep },
  { id: 't3', label: '역학E', tab: 'table', step: '역학적 에너지', text: '역학적 에너지 칸 채우고 세 높이 비교하기', ok: () => T.everDone.em },
  { id: 'a1', label: '사과낙하', tab: 'apple', step: '떨어뜨리기', text: '사과를 떨어뜨려 막대그래프가 어떻게 바뀌는지 보기', ok: () => A.hitNoAir },
  { id: 'a2', label: '중간멈춤', tab: 'apple', step: '같아지는 높이', text: '사과를 끌어 위치 에너지와 운동 에너지가 같아지는 높이에 멈추기', ok: () => A.midOk },
  { id: 'a3', label: '질량변경', tab: 'apple', step: '값 바꾸기', text: '질량이나 처음 높이를 바꿔 다시 떨어뜨리기', ok: () => A.hitChanged },
  { id: 'a4', label: '공기저항', tab: 'apple', step: '공기 저항', text: '공기 저항을 켜고 떨어뜨려 비교하기', ok: () => A.hitAir },
];

/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js) */
const curBall = () => L.balls[L.ball];
const tableHint = (k, txt) => () => {
  if (!table.ready()) return { target: '#tNeed', action: 'look', text: '먼저 ① 낙하 실험에서 지금 고른 쇠구슬의 <b>평균값</b>과 <b>질량</b>을 구해요. (큰 쇠구슬이면 작은 쇠구슬로 바꿔 봐요)' };
  if (table.filled(k) && !table.colDone(L.ball, k)) return { target: `[data-chk="${k}"]`, text: '세 칸을 다 썼으면 이 열의 <b>확인</b>을 눌러요.' };
  return { target: table.firstEmpty(k), action: 'type', text: txt };
};
const HINTS = {
  e1: () => ({ target: '#labSvg', point: lab.hintPts.freeSensor, action: 'drag', toPoint: lab.hintPts.slot, text: '측정기를 끌어 자의 <b>0 cm, 50 cm</b> 눈금에 맞춰 관에 달아요.' }),
  e2: { target: '#btnDrop', text: '<b>쇠구슬 떨어뜨리기</b>를 눌러 구슬을 놓고 두 측정기 숫자를 봐요.' },
  e3: () => (L.pending
    ? { target: '#pendRow', action: 'look', text: '실험 길잡이를 떠올려 봐요. 관에 부딪친 값이 <b>평균</b>에 들어가도 될까요?' }
    : L.ball !== 'small' ? { target: '#bSmall', text: '<b>작은 쇠구슬</b>로 바꿔 계속 측정해요.' }
      : { target: '#btnDrop', text: '계속 떨어뜨려 봐요. 기록표가 차는 동안 무슨 일이 생기는지 잘 봐요.' }),
  e4: () => (L.ball !== 'small' ? { target: '#bSmall', text: '<b>작은 쇠구슬</b>로 바꿔요.' }
    : L.pending ? { target: '#pendRow', action: 'look', text: '먼저 노란 줄에서 부딪친 결과를 정리해요.' }
      : L.balls.small.t50.length < 5 ? { target: '#btnDrop', text: `기록표 5줄이 다 찰 때까지 떨어뜨려요. (지금 ${L.balls.small.t50.length}/5)` }
        : { target: '#btnAvg', text: '<b>평균 구하기</b>를 눌러 평균값 줄을 채워요.' }),
  e5: () => (lab.isFalling() ? { target: '#btnDrop', action: 'look', text: '구슬이 컵에 떨어질 때까지 기다려요.' }
    : { target: '#labSvg', point: lab.hintPts.ball, action: 'drag', toPoint: lab.hintPts.scale, text: '쇠구슬을 끌어 <b>전자저울</b> 위에 놓아요.' }),
  e6: () => {
    const b = L.balls.large;
    if (L.ball !== 'large') return { target: '#bLarge', text: '<b>큰 쇠구슬</b>로 바꿔요. 질량이 다른 구슬로도 해 보고 평균 속력을 비교해요.' };
    if (b.t50.length < 5) return { target: '#btnDrop', text: `큰 쇠구슬도 5회 떨어뜨려요. (지금 ${b.t50.length}/5)` };
    if (b.avg50 == null) return { target: '#btnAvg', text: '<b>평균 구하기</b>를 눌러요.' };
    return { target: '#labSvg', point: lab.hintPts.ball, action: 'drag', toPoint: lab.hintPts.scale, text: '큰 쇠구슬을 끌어 <b>전자저울</b>에 올려요.' };
  },
  t1: tableHint('ek', '½ × 질량(kg) × 속력². 질량을 kg으로 바꿨나요? 계산기를 써도 돼요.'),
  t2: tableHint('ep', '9.8 × 질량(kg) × 높이(m). 기준면은 0 cm, 높이도 m로!'),
  t3: tableHint('em', '같은 줄의 두 에너지를 더해요.'),
  a1: () => (A.air ? { target: '#btnAir', text: '먼저 <b>공기 저항</b>을 꺼요.' } : { target: '#aDrop', text: '<b>떨어뜨리기</b>를 눌러요. 느리게 재생하면 막대 변화를 보기 쉬워요.' }),
  a2: () => (A.air ? { target: '#btnAir', text: '먼저 <b>공기 저항</b>을 꺼요.' }
    : { target: '#appleSvg', point: apple.hintPts.apple, action: 'drag', toPoint: apple.hintPts.half, text: '사과를 위아래로 끌어 <b>두 막대 길이가 같아지는 곳</b>을 찾아 손을 떼요.' }),
  a3: () => (apple.isDefault() ? { target: '#sM', action: 'slide', text: '질량(또는 처음 높이) 슬라이더를 움직여요. 값을 바꿔도 역학적 에너지 막대가 어떻게 되는지 봐요.' }
    : { target: '#aDrop', text: '바꾼 값으로 <b>떨어뜨리기</b>를 눌러 땅까지 떨어뜨려요.' }),
  a4: () => (!A.air ? { target: '#btnAir', text: '<b>공기 저항 있음</b>을 켜요.' } : { target: '#aDrop', text: '<b>떨어뜨리기</b>를 눌러 점선(처음 역학적 에너지)과 비교해 봐요.' }),
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const TABNUM = { lab: '①', table: '②', apple: '③' };
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.tab === g.tab).every(m => MDONE.has(m.id));
let missionKey = '';
function checkMissions(quiet = false) {
  if (app.locked) return;
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.tab);
  for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    const steps = {}, labels = {};
    MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
    SimBridge.progress(steps, labels, progressExtra());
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
function progressExtra() {
  const s = L.balls.small;
  const tOk = table.bridge().tableOk;
  return {
    대미션: GROUPS.map(g => TABNUM[g.tab] + (groupDone(g) ? '✓' : '○')).join(' '),
    평균속력: s.avg50 == null ? '' : `50cm ${s.avg50.toFixed(2)} / 0cm ${s.avg0.toFixed(2)}`,
    표정답: `${tOk}/9`,
    부딪침처리: L.bumpChoice === 'discard' ? '버림' : L.bumpChoice === 'record' ? '기록 누름' : '',
  };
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
const TABNO = { lab: 1, table: 2, apple: 3 };
function bridgeState() { return { tab: TABNO[app.tab], ...lab.bridge(), ...table.bridge(), ...apple.bridge() }; }
let lastBridge = '';
function flush() {
  dirty = false;
  if (app.locked) return;
  const st = bridgeState(), js = JSON.stringify(st);
  if (js !== lastBridge) { lastBridge = js; SimBridge.setState(st); }
  checkMissions();
  save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 200);

/* ═════════════ 애니메이션 ═════════════ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const d = app.paused || app.locked ? 0 : dt;
  lab.frame(d); apple.frame(d);
  requestAnimationFrame(frame);
}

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
  mark(); guide && guide.refresh();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '애니메이션 재생' : '애니메이션 일시정지';
  $('#btnPlay').setAttribute('aria-pressed', p);
  document.body.classList.toggle('paused', p);
  mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); toast(app.paused ? '애니메이션을 멈췄어요 (▶로 다시 재생)' : '애니메이션을 다시 재생해요', 2000); }));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', q === 'low');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  apple.onShow(); mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (그림자·잔상 효과를 줄여요)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();
$('#btnReset').addEventListener('click', guard(() => {
  MODS[app.tab].reset();
  if (app.tab === 'lab') table.renderAll();
  sfx.whoosh(); sound.reset();
  toast('이 탭의 조작을 처음으로 돌렸어요 · 미션 기록은 그대로예요', 2600);
  mark();
}));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); }
  if (app.locked) return;
  MODS[app.tab].onKey && MODS[app.tab].onKey(e);
});

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { closeMissions(); closeRestart(); Object.values(MODS).forEach(m => m.cancelDrag && m.cancelDrag()); }
  document.querySelectorAll('.pane input').forEach(i => { i.disabled = on || i.dataset.off === '1'; });
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-6-1-01-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return { tab: app.tab, quality: app.quality, missions: [...MDONE], lab: lab.snapshot(), table: table.snapshot(), apple: apple.snapshot() };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions) { lab.restore(d.lab); table.restore(d.table); apple.restore(d.apple); }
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
if (restored && MODS[restored.tab] && restored.tab !== 'lab') setTab(restored.tab, true);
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
window.__sim = { app, lab, table, apple, missions: MDONE, bridgeState, guide, setTab };
