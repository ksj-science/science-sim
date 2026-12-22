// 22-1-6-1-01-old 기체의 압력과 대기압 — 입자 충돌로 보기 (① 페트병 · ② 유리 종 풍선·센서 · ③ 빨대로 마시기)
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { W, H, COLORS, BOUNDS } from './engine.js';
import { createBottle } from './bottle.js';
import { createBalloon } from './balloon.js';
import { createStraw } from './straw.js';

const UNIT = '22-1-6-1-01-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);
const app = { tab: 'bottle', paused: false, slow: false, quality: 'high', locked: false, arrows: false, psize: 1, arrowsT: 0 };

/* ═════════════ 소리 (Web Audio, 첫 입력 뒤 시작) ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  tok() { sound.soft(); },
  ding() { sound.ding(); },
  wrong() { tone({ freq: 230, freq2: 190, type: 'triangle', dur: 0.3, vol: 0.16 }); },
  tick() { tone({ freq: 2400 + Math.random() * 500, type: 'sine', dur: 0.02, vol: 0.03 }); },
  fizz() { noise({ dur: 0.8, from: 5200, to: 2400, vol: 0.12 }); tone({ freq: 3000, freq2: 2000, type: 'sine', dur: 0.1, vol: 0.02 }); },
  capClose() { tone({ freq: 1800, freq2: 1100, type: 'square', dur: 0.03, vol: 0.06 }); noise({ dur: 0.04, from: 3000, to: 1800, vol: 0.1 }); },
  beep2() { sound.beep(1568); setTimeout(() => sound.beep(1568), 140); },
  record() { sound.record(); },
  squeeze(k = 0.5) {   // 플라스틱 '뽀득' — 많이 눌릴수록 낮고 크게
    const f = 900 - k * 500;
    noise({ dur: 0.18, from: f * 2, to: f, vol: 0.06 + k * 0.08 });
    tone({ freq: f, freq2: f * 0.7, type: 'triangle', dur: 0.12, vol: 0.06 + k * 0.08 });
  },
  pump() { noise({ dur: 0.3, from: 1400, to: 500, vol: 0.13 }); tone({ freq: 160, freq2: 110, type: 'sine', dur: 0.2, vol: 0.08 }); },
  stretch() { tone({ freq: 110, freq2: 150, type: 'sawtooth', dur: 0.22, vol: 0.035 }); },
  valve() { noise({ dur: 1.1, from: 2600, to: 900, vol: 0.1 }); tone({ freq: 600, freq2: 900, type: 'sine', dur: 0.15, vol: 0.03 }); },
  turn() { tone({ freq: 1200, freq2: 900, type: 'triangle', dur: 0.05, vol: 0.1 }); tone({ freq: 900, type: 'triangle', dur: 0.04, vol: 0.08, delay: 0.06 }); },
  gulp() { tone({ freq: 260, freq2: 140, type: 'sine', dur: 0.16, vol: 0.22 }); tone({ freq: 180, freq2: 110, type: 'sine', dur: 0.14, vol: 0.12, delay: 0.12 }); },
  suckLoop() { tone({ freq: 320, freq2: 220, type: 'sine', dur: 0.12, vol: 0.06 }); const s = sound.sweep(); s.set(0.15); return s; },
  airIn() { sound.airIn(); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
  whoosh() { sound.whoosh(); tone({ freq: 700, freq2: 1100, type: 'sine', dur: 0.08, vol: 0.04 }); },
};

/* ═════════════ 캔버스 ═════════════ */
const cv = $('#cv'), g = cv.getContext('2d');
const view = { s: 1, ox: 0, oy: 0, dpr: 1, w: 0, h: 0 };
function resize() {
  const r = $('#cvbox').getBoundingClientRect();
  const dpr = app.quality === 'low' ? 1 : Math.min(2, window.devicePixelRatio || 1);
  view.w = r.width; view.h = r.height; view.dpr = dpr;
  cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
  view.s = Math.min(r.width / W, r.height / H);
  view.ox = (r.width - W * view.s) / 2; view.oy = (r.height - H * view.s) / 2;
  BOUNDS.x0 = Math.min(0, -view.ox / view.s); BOUNDS.x1 = Math.max(W, (r.width - view.ox) / view.s);
}
new ResizeObserver(resize).observe($('#cvbox'));
const toWorld = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - view.ox) / view.s, y: (e.clientY - r.top - view.oy) / view.s }; };
const toScreen = p => { const r = cv.getBoundingClientRect(); return { x: r.left + view.ox + p.x * view.s, y: r.top + view.oy + p.y * view.s }; };

/* ═════════════ 공통 도우미 ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
let bubbleTimer;
function bubble(txt, cls = '', ms = 3600) {
  const el = $('#stageBubble');
  el.textContent = txt; el.className = 'bubble ' + cls; el.hidden = false;
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { el.hidden = true; }, ms);
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.getBoundingClientRect(); el.classList.add('shake'); }
const guard = fn => (...a) => { if (!app.locked) fn(...a); };
const ctx = {
  sfx, $, mark, bubble, shake, guard, toast,
  locked: () => app.locked, arrowsOn: () => app.arrows, low: () => app.quality === 'low',
  radius: () => 5 * app.psize, dpr: () => Math.round(view.dpr * view.s * 4) / 4 || 1,
};
const bottle = createBottle(ctx);
const balloon = createBalloon(ctx);
const straw = createStraw(ctx);
const MODS = { bottle, balloon, straw };

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: 'bottle', name: '① 페트병 속 기체 압력' },
  { tab: 'balloon', name: '② 모든 방향 · 대기압' },
  { tab: 'straw', name: '③ 빨대로 마시기' },
];
const TABNUM = { bottle: '①', balloon: '②', straw: '③' };
const recCount = () => Object.values(balloon.S.records).filter(v => v != null).length;
const MISSIONS = [
  { id: 'capOpen', label: '뚜껑', tab: 'bottle', text: '병 나의 뚜껑을 열었다가 닫기', ok: () => bottle.S.capOpened && !bottle.S.capOpen },
  { id: 'count', label: '충돌세기', tab: 'bottle', text: '뚜껑을 닫은 뒤 [충돌 세기 5초]로 두 병 비교하기', ok: () => bottle.S.runs.some(r => r.afterOpen) },
  { id: 'press', label: '누르기', tab: 'bottle', text: '두 병 윗부분을 하나씩 길게 눌러 보기', ok: () => bottle.S.pressedA && bottle.S.pressedB },
  { id: 'compare', label: '부등호', tab: 'bottle', text: '비교표 빈칸에 >, =, < 고르고 확인', ok: () => bottle.S.compareOk },
  { id: 'arrows', label: '화살표', tab: 'balloon', text: '[충돌 화살표]를 켜고 풍선 둘레 살펴보기', ok: () => app.arrowsT >= 3 },
  { id: 'dirs', label: '센서방향', tab: 'balloon', text: '압력 센서를 돌려 세 방향 이상에서 기록하기', ok: () => recCount() >= 3 },
  { id: 'pump', label: '공기빼기', tab: 'balloon', text: '펌프로 유리 종 속 공기를 0.3 기압 이하까지 빼기', ok: () => balloon.S.pumped },
  { id: 'refill', label: '다시넣기', tab: 'balloon', text: '밸브를 열어 공기를 다시 넣기', ok: () => balloon.S.refilled },
  { id: 'earth', label: '지구컵', tab: 'straw', text: '[지구 · 열린 컵]에서 빨아 음료를 입까지 올리기', ok: () => straw.S.reached },
  { id: 'space', label: '우주', tab: 'straw', text: '[우주]에서 2초 넘게 빨아 보기', ok: () => straw.S.suck.space >= 2 },
  { id: 'sealed', label: '막은병', tab: 'straw', text: '[뚜껑으로 막은 병]에서 2초 넘게 빨아 보기', ok: () => straw.S.suck.sealed >= 2 },
  { id: 'why', label: '결론', tab: 'straw', text: '음료를 올린 것이 무엇인지 고르고 확인', ok: () => straw.S.whyOk },
];
/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js) */
const at = (f) => () => toScreen(f());
const HINTS = {
  capOpen: () => (bottle.S.capOpen
    ? (bottle.canClose()
      ? { target: '#bCap', action: 'click', text: '입자가 다 빠져나갔어요. <b>뚜껑 닫기</b>를 눌러요.' }
      : { target: '#cv', point: at(bottle.pts.capB), action: 'look', text: '입자가 다 빠져나갈 때까지 잠깐 기다려요.' })
    : { target: '#cv', point: at(bottle.pts.capB), action: 'drag', toPoint: at(() => ({ x: bottle.pts.capB().x - 70, y: bottle.pts.capB().y })),
      text: '<b>병 나</b> 뚜껑을 왼쪽으로 끌어 돌려 열어 보세요. (오른쪽 [뚜껑 열기] 단추도 돼요)' }),
  count: () => (bottle.isCounting()
    ? { target: '#cv', point: at(() => ({ x: 435, y: 470 })), action: 'look', text: '5초 동안 두 병의 충돌 횟수를 지켜봐요.' }
    : { target: '#bCount', text: '두 병 벽에 부딪히는 횟수를 <b>함께</b> 세어요.' }),
  press: () => {
    const k = bottle.S.pressedA ? 'B' : 'A';
    return { target: '#cv', point: at(() => bottle.pts.gas(k)), action: 'click', text: `<b>${k === 'A' ? '병 가' : '병 나'}</b> 윗부분을 1초 넘게 길게 눌러요 — 같은 힘으로 눌렀을 때 어느 병이 더 들어가나요?` };
  },
  compare: () => {
    const S = bottle.S;
    if (!(S.capOpened && !S.capOpen)) return { target: '#bCap', text: '먼저 병 나 뚜껑을 열었다 닫아요.' };
    const empty = !S.compare.count ? '[data-k=count] .seg3' : !S.compare.pressure ? '[data-k=pressure] .seg3' : null;
    return empty ? { target: '#bCmp ' + empty, text: '입자 수와 압력계 값을 보고 <b>&gt; = &lt;</b> 중에서 골라요.' }
      : { target: '#bCmpCheck', text: '다 골랐으면 <b>확인</b>을 눌러요.' };
  },
  arrows: () => (!app.arrows
    ? { target: '#btnArrows', text: '<b>충돌 화살표</b>를 켜서 풍선 안팎에서 입자가 어느 쪽으로 미는지 봐요.' }
    : { target: '#cv', point: at(balloon.pts.balloon), action: 'look', text: '3초 동안 풍선 둘레의 화살표를 지켜봐요.' }),
  dirs: () => (balloon.S.records[balloon.S.sensorDir] == null
    ? { target: '#jRecord', text: `지금 감지면 방향의 값을 <b>기록</b>해요. (${recCount()}/3 방향)` }
    : { target: '#jRotate', text: '<b>센서 돌리기</b>로 감지면 방향을 바꾼 뒤 다시 기록해요. 센서를 눌러도 돌아가요.' }),
  pump: { target: '#cv', point: at(balloon.pts.handle), action: 'drag', toPoint: at(() => ({ x: 690, y: balloon.pts.handle().y + 110 })),
    text: '펌프 손잡이를 아래로 끌어 공기를 빼요([펌프 한 번] 단추·P 키도 돼요). 풍선을 지켜봐요.' },
  refill: { target: '#jValve', text: '<b>밸브 열기</b>를 눌러요. 공기가 다시 들어오면 풍선은 어떻게 될까요?' },
  earth: () => (straw.S.scene !== 'earth' ? { target: '#s_earth', text: '<b>지구 · 열린 컵</b>을 골라요.' }
    : { target: '#sSuck', text: '<b>빨기</b>를 길게 눌러요. 빨대 속 공기 입자가 줄어드는 걸 봐요.' }),
  space: () => (straw.S.scene !== 'space' ? { target: '#s_space', text: '<b>우주(공기 없음)</b>을 골라요.' }
    : { target: '#sSuck', text: '<b>빨기</b>를 2초 넘게 길게 눌러요. 여기서도 음료가 올라올까요?' }),
  sealed: () => (straw.S.scene !== 'sealed' ? { target: '#s_sealed', text: '<b>뚜껑으로 막은 병</b>을 골라요.' }
    : { target: '#sSuck', text: '<b>빨기</b>를 2초 넘게 눌러요. 병 속 공기 입자를 확대 원에서 봐요.' }),
  why: () => (straw.S.why ? { target: '#sWhyCheck', text: '골랐으면 <b>확인</b>을 눌러요.' }
    : { target: '#sWhy .chips', action: 'look', text: '세 곳의 결과를 떠올려 하나 골라요.' }),
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = gr => MISSIONS.filter(m => m.tab === gr.tab).every(m => MDONE.has(m.id));
let missionKey = '';
let guide = null;
function progressExtra() {
  return {
    대미션: GROUPS.map(gr => TABNUM[gr.tab] + (groupDone(gr) ? '✓' : '○')).join(' '),
    병나입자: bottle.count('B'),
    유리종기압: Math.round(balloon.S.minP * 10) / 10,
    장면: { earth: '지구', sealed: '막은 병', space: '우주' }[straw.S.scene],
  };
}
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(gr => gr.tab);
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
    const newBig = GROUPS.filter(gr => groupDone(gr) && !before.includes(gr.tab));
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 3개·소미션 ${n}개`, 4200); sfx.fanfare(); }
    else if (newBig.length) { toast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); sfx.fanfare(); }
    else { toast(`✓ 미션 완료: ${TABNUM[m.tab]} ${m.text} (${n}/${MISSIONS.length})`, 3400); sfx.mission(); }
    const chip = $('#btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    save.saveNow(snapshot);
  }
}
function renderMissions() {
  const n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('#mCount').textContent = `${n}/${N}`;
  $('#mpSum').textContent = n === N ? '모두 완료!' : `대미션 ${big}/${GROUPS.length} · 소미션 ${n}/${N}`;
  $('#mBar').style.width = `${(n / N) * 100}%`;
  $('#btnMission').classList.toggle('all', n === N);
  document.querySelectorAll('.tab').forEach(b => {
    const gr = GROUPS.find(x => x.tab === b.dataset.tab), d = gr && groupDone(gr);
    b.classList.toggle('done', !!d); b.title = d ? '대미션 완료!' : '';
  });
  const next = MISSIONS.find(m => !MDONE.has(m.id));
  const nextHere = MISSIONS.find(m => m.tab === app.tab && !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(gr => {
    const ms = MISSIONS.filter(m => m.tab === gr.tab), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li><button class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}" data-tab="${m.tab}"><i>${d ? '✓' : '○'}</i><span class="mx">${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></button></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${gr.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  // 패널 안 번호 동그라미 = 미션 ✓
  document.querySelectorAll('.sn[data-m]').forEach(el => {
    const id = el.dataset.m, d = MDONE.has(id), i = MISSIONS.filter(m => m.tab === MISSIONS.find(x => x.id === id).tab).findIndex(m => m.id === id) + 1;
    el.textContent = d ? '✓' : String(i);
    el.classList.toggle('ok', d); el.classList.toggle('now', !!nextHere && nextHere.id === id);
    el.title = d ? '미션 완료' : '미션';
  });
  guide && guide.refresh();
}
function openMissions() { renderMissions(); const cr = $('#btnMission').getBoundingClientRect(); $('#missionPop').style.top = `${Math.round(cr.bottom + 6)}px`; $('#missionPop').hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); $('#missionPop').hidden ? openMissions() : (closeMissions(), sound.softLow()); });
$('#mpList').addEventListener('click', e => { const b = e.target.closest('.mitem'); if (!b) return; closeMissions(); setTab(b.dataset.tab); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

/* ═════════════ SimBridge 상태 (0.3초 단위) ═════════════ */
function bridgeState() {
  return { tab: app.tab, ...bottle.bridge(), arrowsOn: app.arrows, ...balloon.bridge(), ...straw.bridge(), missionsDone: MDONE.size };
}
function flush() {
  dirty = false;
  if (!app.locked) SimBridge.setState(bridgeState());
  checkMissions();
  if (!app.locked) save.saveSoon(snapshot);
}
setInterval(() => { if (dirty) flush(); }, 300);

/* ═════════════ 탭·공통 조작 ═════════════ */
function setTab(t, quiet = false) {
  if (!MODS[t]) return;
  if (t === app.tab) { if (!quiet) sfx.tok(); return; }
  MODS[app.tab].onLock && MODS[app.tab].onLock();
  app.tab = t;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  document.querySelectorAll('.side').forEach(p => { p.hidden = p.dataset.side !== t; });
  renderLegend();
  MODS[t].renderPanel();
  renderMissions();
  if (!quiet) sfx.whoosh();
  mark();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function renderLegend() {
  const d = k => `<i class="dot" style="background:${COLORS[k][0]}"></i>`;
  const d2 = k => `<span class="dot2">${d(k)}${d(k)}</span>`;
  const air = `<span class="lg">${d2('n2')} 질소</span><span class="lg">${d2('o2')} 산소</span><span class="lg muted">(공기 입자)</span>`;
  const first = { bottle: `<span class="lg">${d('gas')} 병 속 기체 입자(탄산수에서 나온 기체)</span><span class="lg muted" title="병 속 기체와 공기는 서로 다른 기체라 입자 모양을 다르게 그렸어요">← 공기와 다른 기체라 모양이 달라요</span>`, balloon: `<span class="lg">${d('in')} 풍선 속 기체 입자</span>`,
    straw: '<span class="lg"><b style="color:#7c3aed">➜</b> 음료 표면을 미는 충돌</span>' }[app.tab];
  $('#legend').innerHTML = first + air;
}
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '입자 움직임 재생' : '입자 움직임 일시정지';
  if (p) { bottle.pressEnd(); straw.suckEnd(); }
  mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); toast(app.paused ? '멈췄어요 (▶로 다시 재생)' : '다시 움직여요', 1600); }));
function setSlow(on) {
  app.slow = on;
  $('#btnSlow').setAttribute('aria-pressed', String(on));
  mark();
}
$('#btnSlow').addEventListener('click', guard(() => { setSlow(!app.slow); sound.click(); toast(app.slow ? '느리게(0.3배) — 충돌 순간을 잘 봐요' : '원래 빠르기', 1800); }));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', String(q === 'low'));
  $('#btnQuality').setAttribute('aria-label', q === 'high' ? '그래픽 품질 바꾸기 (지금 높음)' : '그래픽 품질 바꾸기 (지금 낮음)');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  resize(); mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (입자 그림을 단순하게)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', String(sound.muted)); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); if (sound.muted) straw.suckEnd(); });
showMute();
function setArrows(on) {
  app.arrows = on;
  $('#btnArrows').setAttribute('aria-pressed', String(on));
  mark();
}
$('#btnArrows').addEventListener('click', guard(() => { setArrows(!app.arrows); app.arrows ? sound.on() : sound.off(); }));
const pSize = $('#pSize');
const paintSize = () => pSize.style.setProperty('--fill', `${((app.psize - 0.6) / 1) * 100}%`);
pSize.addEventListener('input', guard(() => { app.psize = +pSize.value; paintSize(); sound.tick((app.psize - 0.6)); mark(); }));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); }
  if (app.locked || e.ctrlKey || e.metaKey || e.altKey) return;
  MODS[app.tab].onKey && MODS[app.tab].onKey(e);
});
window.addEventListener('keyup', e => { MODS[app.tab].onKeyUp && MODS[app.tab].onKeyUp(e); });

/* 캔버스 누르기·끌기 (마우스·터치 모두 Pointer Events) */
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (app.locked) return;
  const p = toWorld(e);
  const r = MODS[app.tab].pointer('down', p.x, p.y, e);
  if (r) { drag = { id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch { /* 무시 */ } e.preventDefault(); }
});
cv.addEventListener('pointermove', e => {
  const p = toWorld(e);
  if (drag && drag.id === e.pointerId) { if (!app.locked) MODS[app.tab].pointer('move', p.x, p.y, e); return; }
  if (e.pointerType === 'mouse') cv.style.cursor = app.locked ? '' : (MODS[app.tab].cursorAt(p.x, p.y) || '');
});
const endDrag = e => { if (!drag || drag.id !== e.pointerId) return; drag = null; const p = toWorld(e); MODS[app.tab].pointer('up', p.x, p.y, e); };
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('lostpointercapture', endDrag);

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === app.locked) return;
  if (on) { flush(); save.saveNow(snapshot); }
  app.locked = on;
  save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { closeMissions(); closeRestart(); Object.values(MODS).forEach(m => m.onLock && m.onLock()); drag = null; }
  pSize.disabled = on;
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-1-6-1-01-old, version 2) ═════════════ */
// version 2: ② 유리 종 공기를 입자 수(air) 대신 펌프 횟수(lv)로 저장. version 1 기록은 미션·①③은 그대로, ②는 lv로 바꿔 이어 씀.
(function migrateV1() {
  try {
    const k = `science-sim:save:${UNIT}`, d = JSON.parse(localStorage.getItem(k) || 'null');
    if (!d || d.v !== 1) return;
    if (d.balloon && d.balloon.lv == null) { d.balloon.lv = Math.max(0, Math.min(9, Math.round((40 - (+d.balloon.air || 40)) / 4))); delete d.balloon.air; }
    d.v = 2; localStorage.setItem(k, JSON.stringify(d));
  } catch { /* 옛 기록을 못 읽으면 그냥 새로 시작 */ }
})();
const save = new SimSave(UNIT, { version: 2 });
function snapshot() {
  return { tab: app.tab, quality: app.quality, slow: app.slow, arrows: app.arrows, psize: app.psize, arrowsT: app.arrowsT, missions: [...MDONE],
    bottle: bottle.snapshot(), balloon: balloon.snapshot(), straw: straw.snapshot() };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions) {
      bottle.restore(d.bottle); balloon.restore(d.balloon); straw.restore(d.straw);
      if (d.slow) setSlow(true);
      if (d.arrows) setArrows(true);
      app.arrowsT = +d.arrowsT || 0;
      if (d.psize) { app.psize = Math.max(0.6, Math.min(1.6, +d.psize)); pSize.value = app.psize; }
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

/* ═════════════ 반복 ═════════════ */
let last = performance.now(), panelT = 0;
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000); last = now;
  const mod = MODS[app.tab];
  if (!app.paused && !app.locked) {
    const dt = real * (app.slow ? 0.3 : 1);
    const n = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < n; i++) mod.step(dt / n, real / n);
    if (app.tab === 'balloon' && app.arrows && app.arrowsT < 3) { app.arrowsT += real; if (app.arrowsT >= 3) mark(); }
    if (app.tab === 'straw' && straw.isSucking()) mark();
  }
  // 그리기
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = app.tab === 'straw' && straw.S.scene === 'space' ? '#0b1026' : '#eef3f9';
  g.fillRect(0, 0, cv.width, cv.height);
  const k = view.dpr * view.s;
  g.setTransform(k, 0, 0, k, view.dpr * view.ox, view.dpr * view.oy);
  g.save();
  mod.draw(g, app.quality === 'low');
  g.restore();
  panelT += real;
  if (panelT > 0.15) { panelT = 0; mod.renderPanel(); }
  requestAnimationFrame(frame);
}

/* ═════════════ 시작 ═════════════ */
bottle.wire(); balloon.wire(); straw.wire();
const restored = restoreSaved();
bottle.init(); balloon.init(); straw.init();
paintSize();
if (restored && MODS[restored.tab] && restored.tab !== 'bottle') setTab(restored.tab, true);
else renderLegend();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => TABNUM[m.tab], currentTab: () => app.tab,
  tabButton: t => document.querySelector(`.tab[data-tab="${t}"]`), tabName: t => GROUPS.find(gr => gr.tab === t).name,
  sound: { hint: () => sfx.hint() }, locked: () => app.locked,
  onShow: () => { if (!app.locked) SimBridge.setState({ simHints: { ...guide.count } }); },
});
resize();
checkMissions(true); flush(); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  const msg = restored.keepMissions ? `실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`
    : `저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`;
  setTimeout(() => toast(msg, 3800), 400);
}
requestAnimationFrame(frame);

// 콘솔 확인용 (모형 상태만)
window.__sim = { app, bottle, balloon, straw, missions: MDONE, bridgeState, guide, toScreen };
