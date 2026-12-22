// 22-1-7-2-04-old 일식과 월식 관측소 — 화면 연결·상태 관리
import { sound } from '../../lib/sound.js';
import { toast, paintRange } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { Space } from './scene3d.js';
import { Sky } from './sky.js';
import {
  EVENTS, bookGeom, freeGeom, bookAngle, eclipseState, STATE_KO,
  timeStr, timeDisplay, clockOf, obsSpan, TOTAL_SOLAR_SEC,
} from './model.js';

const UNIT = '22-1-7-2-04-old';
SimBridge.init(UNIT);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

// ── 효과음 ──
const sfx = {
  tick: v => sound.tick(v),
  edge: () => { sound._tone({ freq: 294, type: 'sine', dur: 0.8, vol: 0.2 }); sound._tone({ freq: 588, type: 'sine', dur: 0.5, vol: 0.05 }); },
  total: () => [262, 330, 392, 523].forEach((f, i) => sound._tone({ freq: f, type: 'sine', dur: 2.2, vol: 0.06, attack: 0.25, delay: i * 0.05 })),
  whoosh: () => sound.whoosh(),
  place: () => sound.soft(),
  good: () => { sound._tone({ freq: 880, type: 'triangle', dur: 0.16, vol: 0.15 }); sound._tone({ freq: 1318, type: 'triangle', dur: 0.3, vol: 0.15, delay: 0.13 }); },
  bad: () => sound._tone({ freq: 196, type: 'triangle', dur: 0.35, vol: 0.18 }),
  click: () => sound.click(),
  reset: () => sound.reset(),
};

// ── 상태 ──
const FREE_START = { angle: 300, h: 0 };
const H_MAX = 5;                          // 달의 높낮이 범위 −5 ~ +5 (모형 단위)
const hTick = h => (h + H_MAX) / (2 * H_MAX);
const st = {
  mode: 'solar',
  t: { solar: EVENTS.solar.tMin, lunar: EVENTS.lunar.tMin },
  tf: { solar: EVENTS.solar.tMin, lunar: EVENTS.lunar.tMin },   // 재생 중 소수 분
  angle: FREE_START.angle, h: FREE_START.h,
  playing: false, speed: 1, freeSpeed: 6,
  real: false,
  quality: 'high',
  lastBook: 'solar',
  orderTarget: 'solar',
  slots: { solar: [null, null, null], lunar: [null, null, null] },
  anim: null,           // 자유 배치 달 이동 애니메이션
  locked: false,
};
const rec = {
  maxCover: { solar: 0, lunar: 0, free: 0 },
  firstSide: { solar: '', lunar: '', free: '' },
  totalSolarSeen: false,
  bins: { solar: new Set(), lunar: new Set() },
  viewed: { solar: false, lunar: false },
  order: { solar: '', lunar: '' },
  orderTried: 0,
  realViewed: false,
  // 미션 판정용 (화면에 보인 결과 그대로)
  endSeen: { solar: false, lunar: false },     // 식 상태가 '식 끝'이 된 적
  totalLunarSeen: false,
  moonDragged: false,                          // 자유 배치에서 3D의 달을 직접 끌어 옮김
  freeSolar: false, freeLunar: false,          // 자유 배치에서 일식·월식이 보임
  noEclipse: false,                            // 자유 배치에서 0°·180° 둘레인데 높낮이 때문에 '식 없음'
  orderOk: { solar: false, lunar: false },     // 순서 카드 [확인] 뒤 고른 목표의 식이 생김(초록 글)
};
let missionsReady = false;
let prevCover = null, prevView = null, prevG = null, prevTotal = false;
let cur = null;   // 지금 기하

// ── 3D와 하늘 ──
const space = new Space($('#space3d'), {
  onMoonDrag: deg => {
    if (deg === null) { pushState(); return; }
    if (st.locked || st.mode !== 'free') return;
    stopAnim();
    const d = Math.round(deg) % 360;
    if (d !== st.angle) {
      rec.moonDragged = true;
      const dir = angDiff(d, st.angle) > 0 ? 1 : -1;
      st.angle = d; sfx.tick(d / 360); update(dir);
    }
  },
  onDragBlocked: () => toast('달을 직접 끌어 옮기려면 자유 배치를 고르세요'),
});
const sky = new Sky($('#sky'));
const angDiff = (a, b) => ((a - b + 540) % 360) - 180;

// ── 계산·화면 갱신 ──
function compute() {
  if (st.mode === 'free') {
    return { g: freeGeom(st.angle, st.h), angle: st.angle, h: st.h };
  }
  const g = bookGeom(st.mode, st.t[st.mode]);
  return { g, angle: bookAngle(st.mode, st.t[st.mode]), h: 0 };
}

// 지난 시간(초): 일식은 모형 관측소의 부분 일식 시작부터, 월식은 교과서 진행 시작부터. 끝에서 멈춤
function elapsed(mode) {
  const [a, b] = obsSpan(mode);
  return Math.max(0, Math.min(b - a, st.t[mode] - a));
}
const elapsedText = sec => {
  const m = Math.floor(sec / 60), s = sec % 60;
  return s ? `${m}분 ${s}초` : `${m}분`;
};

function stateLabel(mode, g) {
  const s = eclipseState(g);
  if (mode !== 'free' && s === 'none') {
    return st.t[mode] <= obsSpan(mode)[0] ? '식 전' : '식 끝';
  }
  return STATE_KO[s];
}

// 하늘 보기 왼쪽 위 글자 (1~2줄) + ⓘ 안에 접어 둔 자세한 안내
function skyText(g) {
  const who = g.view === 'solar' ? '태양' : '달';
  const o = {
    title: '하늘 보기 · 남쪽 하늘처럼 왼쪽=동, 오른쪽=서',
    sub: g.view === 'solar'
      ? '지구 위 한 곳(모형 관측소)에서 태양을 가운데에 두고 본 모습이에요.'
      : '달을 가운데에 두고 본 모습이에요. 월식은 밤인 곳 어디서나 같은 시각에 보여요.',
    subShort: g.view === 'solar' ? '모형 관측소에서 본 태양이에요.' : '달을 가운데에 두고 본 모습이에요.',
    info: [
      '남쪽 하늘을 바라볼 때처럼 왼쪽을 동쪽, 오른쪽을 서쪽으로 놓고 그렸어요.',
      `하루 동안의 일주 운동은 빼고, ${who}을 화면 가운데에 고정했어요.`,
    ],
  };
  if (g.view === 'solar') {
    o.info.push('일식은 지구 위 한 곳(모형 관측소, 3D의 주황 점)에서 본 모습이에요. 달의 그림자가 지나가는 곳마다 보이는 시각과 모양이 달라요.');
    o.info.push('관측소에서는 달이 태양보다 아주 조금 크게 보여서, 달의 본그림자가 관측소에 닿는 짧은 동안 개기 일식이 돼요.');
    o.info.push('3D의 흰 고리는 달의 본그림자 끝이 지구 표면에 닿은 곳이에요(그곳에서는 개기 일식). 본그림자 끝이 지구에 겨우 닿기 때문에 개기 일식은 좁은 곳에서만, 짧게 보여요.');
  } else {
    o.info.push('달을 가운데에 고정했기 때문에, 달이 동쪽으로 가면 지구의 그림자가 동쪽(왼쪽)에서 다가오는 것처럼 보여요.');
    o.info.push('월식은 달이 실제로 지구의 그림자 속에 들어가는 것이라, 밤인 곳이면 어디서나 같은 시각에 같은 모습으로 보여요. (일식은 관측소마다 달라요.)');
  }
  if (st.mode === 'solar') {
    o.info.push('교과서의 08:15~13:35는 지구 전체에서 일식이 진행된 시간이에요(시각 막대의 빨간 눈금). 한 관측소에서 보이는 시간은 이보다 짧아요.');
    o.info.push('관측소의 일식 시각은 우리나라의 실제 시각이 아니라 이 모형에서 정한 값이에요. 우리나라에서 실제로 보이는 모습은 천체 관측 프로그램(천문학습관)으로 확인해요.');
  } else if (st.mode === 'lunar') {
    o.info.push('진행 시작·끝 시각만 교과서 값이고, 그 사이 가려지는 정도는 모형이에요.');
    o.info.push('실제 모습은 천체 관측 프로그램(천문학습관)으로 확인해요.');
  } else {
    o.info.push('자유 배치는 크기·거리를 줄인 모형이라 실제 하늘과 달라요.');
  }
  return o;
}
let infoKey = '';
function syncSkyInfo(o) {
  const key = o.info.join('|');
  if (key === infoKey) return;
  infoKey = key;
  const ul = $('#skyInfo ul');
  ul.replaceChildren(...o.info.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
}
function setSkyInfo(open) {
  $('#skyInfo').hidden = !open;
  $('#skyInfoBtn').setAttribute('aria-expanded', String(open));
}
$('#skyInfoBtn').addEventListener('click', e => { e.stopPropagation(); setSkyInfo($('#skyInfo').hidden); sfx.click(); });
$('#skyInfo').addEventListener('click', () => setSkyInfo(false));
document.addEventListener('pointerdown', e => {
  if (!$('#skyInfo').hidden && !e.target.closest('#skyInfo, #skyInfoBtn')) setSkyInfo(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') setSkyInfo(false); });

// dir: 시간·각도가 앞으로(+1) 갔는지 뒤로(−1) 갔는지 (0 = 알 수 없음)
function update(dir = 0, quiet = false) {
  const c = compute();
  cur = c;
  const g = c.g;
  space.setMoon(c.angle, c.h);

  const txt = skyText(g);
  sky.draw(g, txt);
  syncSkyInfo(txt);

  // 읽음값
  const moving = !!(st.anim && st.pendingOrder);   // 순서 카드 확인 뒤 달이 옮겨 가는 중에는 중간값을 숨김
  $('.read').classList.toggle('moving', moving);
  $('#rCover').textContent = moving ? '…' : (g.total ? 100 : Math.min(99.9, g.cover)).toFixed(1) + ' %';
  if (st.mode === 'free') {
    $('#rSecondK').textContent = '달의 위치 각도';
    $('#rSecond').textContent = moving ? '…' : `${Math.round(c.angle) % 360}°`;
  } else {
    $('#rSecondK').textContent = st.mode === 'solar' ? '지난 시간 (관측소)' : '지난 시간';
    $('#rSecond').textContent = elapsedText(elapsed(st.mode));
  }
  const s = eclipseState(g);
  // 3D의 관측소 라벨에도 지금 관측소에서 보이는 모습을 붙임 (일식 시점일 때만)
  space.setObsLabel(g.view === 'solar' && s !== 'none' && !moving ? `관측소 · ${STATE_KO[s]}` : '관측소');
  const rs = $('#rState');
  const label = stateLabel(st.mode, g);
  rs.textContent = moving ? '…' : label;
  rs.className = 'v' + (moving ? '' : s.startsWith('total') ? ' total' : s !== 'none' ? ' on' : '') + (label.length > 7 ? ' long' : '');
  // 일식 탭은 모형 관측소 기준. 개기 일식 동안에는 칸 제목에 개기 지속 시간을 보여 줌
  $('#rStateK').textContent = st.mode !== 'solar' ? '식 상태'
    : (!moving && g.total ? `개기 지속 약 ${Math.round(TOTAL_SOLAR_SEC / 60)}분` : '식 상태 (관측소)');
  $('#rBy').textContent = moving ? '…' : s === 'none' ? '없음' : g.view === 'solar' ? '달' : '지구의 그림자';

  // 기록
  const m = st.mode;
  rec.maxCover[m] = Math.max(rec.maxCover[m], g.cover);
  if (m === 'solar' && g.total) rec.totalSolarSeen = true;
  if (m !== 'free') {
    const [a, b] = obsSpan(m), t = st.t[m];
    if (t <= a) rec.bins[m].add('before');
    if (t >= b) rec.bins[m].add('after');
    if (t >= a && t <= b) rec.bins[m].add(Math.floor((t - a) / 600));
    const need = Math.floor((b - a) / 600);
    let all = rec.bins[m].has('before') && rec.bins[m].has('after');
    for (let i = 0; all && i <= need; i++) if (!rec.bins[m].has(i)) all = false;
    if (all) rec.viewed[m] = true;
    if (t >= b) rec.endSeen[m] = true;
    if (m === 'lunar' && eclipseState(g) === 'totalLunar') rec.totalLunarSeen = true;
  } else if (!moving) {
    const s0 = eclipseState(g);
    if (s0.endsWith('Solar')) rec.freeSolar = true;
    if (s0.endsWith('Lunar')) rec.freeLunar = true;
    const a0 = Math.round(c.angle) % 360;
    const near = Math.min(a0, 360 - a0) <= 5 || Math.abs(a0 - 180) <= 5;
    if (near && Math.abs(c.h) >= 0.3 && s0 === 'none') rec.noEclipse = true;
  }

  // 소리와 '먼저 가려진 쪽'
  if (prevCover !== null && prevView === g.view && !quiet) {
    if (prevCover <= 0.0001 && g.cover > 0.0001) {
      sfx.edge();
      if (dir > 0) {
        // 가려지기 직전 가림체가 있던 쪽 = 먼저 가려진 쪽
        const p = prevG || g;
        const side = Math.abs(p.occX) < 0.15 * Math.abs(p.occY) ? '' : (p.occX > 0 ? 'west' : 'east');
        rec.firstSide[m] = side;
      }
    } else if (prevCover > 0.0001 && g.cover <= 0.0001) sfx.edge();
    if (!prevTotal && g.total) sfx.total();
  }
  prevCover = g.cover; prevView = g.view; prevG = g; prevTotal = g.total;

  if (m !== 'free') st.lastBook = m;
  syncMission();
  syncControls();
  pushState();
  if (missionsReady) { checkMissions(); saveSoon(); }
}

function syncControls() {
  if (st.mode !== 'free') {
    const m = st.mode, ev = EVENTS[m], t = st.t[m];
    const d = timeDisplay(m, t);
    $('#tDate').textContent = d.date;
    $('#tClock').textContent = d.clock;
    $('#mlStart').textContent = m === 'solar' ? `지구 전체 일식 시작 ${clockOf(ev.start)}` : `교과서 진행 시작 ${clockOf(ev.start)}`;
    $('#mlEnd').textContent = m === 'solar' ? `지구 전체 끝 ${clockOf(ev.end)}` : `진행 끝 ${clockOf(ev.end)}`;
    const sl = $('#tSlider');
    if (+sl.min !== ev.tMin) { sl.min = ev.tMin; sl.max = ev.tMax; }
    for (const b of $$('.sec-only')) b.hidden = m !== 'solar';
    sl.value = t;
    sl.setAttribute('aria-valuetext', `${d.date} ${d.clock}`);
    paintRange(sl);
    const pct = v => `calc(${(v - ev.tMin) / (ev.tMax - ev.tMin)} * (100% - 16px) + 8px)`;
    $('#mkStart').style.left = pct(ev.start);
    $('#mkEnd').style.left = pct(ev.end);
    $('#mlStart').style.left = pct(ev.start);
    const fe = (ev.end - ev.tMin) / (ev.tMax - ev.tMin);
    $('#mlEnd').style.right = `calc(${1 - fe} * (100% - 16px) + 8px)`;
  } else {
    const a = Math.round(st.angle) % 360;
    $('#aSlider').value = a;
    $('#aOut').textContent = `${a}°`;
    $('#aSlider').setAttribute('aria-valuetext', `${a}도`);
    $('#hSlider').value = st.h;
    $('#hOut').textContent = `${st.h > 0 ? '+' : ''}${st.h.toFixed(1)} (모형 단위)`;
    $('#hSlider').setAttribute('aria-valuetext', `${st.h.toFixed(1)} 모형 단위`);
  }
  for (const b of $$('.play')) {
    const on = st.playing;
    b.classList.toggle('playing', on);
    b.querySelector('span').textContent = on ? '멈춤' : (b.id === 'btnFreePlay' ? '공전' : '재생');
    b.setAttribute('aria-label', b.querySelector('span').textContent);
  }
}

// ── 웹앱으로 상태 보내기 (몰아서) ──
let pushTimer = null;
function pushState() {
  if (pushTimer) return;
  pushTimer = setTimeout(() => {
    pushTimer = null;
    const g = cur.g, m = st.mode;
    SimBridge.setState({
      mode: m,
      timeStr: timeStr(st.lastBook, st.t[st.lastBook]),
      elapsedMin: Math.floor(elapsed(st.lastBook) / 60),
      elapsedSec: elapsed(st.lastBook),
      totalSolarSec: rec.totalSolarSeen ? TOTAL_SOLAR_SEC : 0,
      coverPct: Math.round(g.cover * 10) / 10,
      maxCoverPct: Math.round(rec.maxCover[m] * 10) / 10,
      eclipseState: eclipseState(g),
      firstCoveredSide: rec.firstSide[m],
      firstCoveredSideSolar: rec.firstSide.solar,
      firstCoveredSideLunar: rec.firstSide.lunar,
      moonAngleDeg: Math.round(cur.angle) % 360,
      moonHeight: Math.round(cur.h * 10) / 10,
      orderSolar: rec.order.solar,
      orderLunar: rec.order.lunar,
      orderTried: rec.orderTried,
      viewedSolar: rec.viewed.solar,
      viewedLunar: rec.viewed.lunar,
      realScaleViewed: rec.realViewed,
    });
  }, 120);
}

// ── 모드 ──
// 단계별 탐구 질문 (정답은 넣지 않음)
const MISSION = {
  solar: '탐구 ① 관측소에서 일식은 몇 시부터 몇 시까지 보일까요? 개기 일식은 얼마나 짧을까요? 태양은 어느 쪽부터 가려질까요?',
  lunar: '탐구 ② 22:27 무렵부터 1분씩 넘겨 보세요. 달은 어느 쪽부터 가려질까요? 가리는 것은 무엇일까요?',
  free: '탐구 ③ 달을 0°나 180°에 두고 높낮이를 바꿔 보세요. 달이 그 자리에 올 때마다 식이 일어날까요?',
};
// 식이 끝난 뒤 다음 단계 안내 (정답 없음)
const MISSION_DONE = {
  solar: { text: '탐구 ① 끝! 관측소에서 일식이 보인 시간과 태양이 가려진 쪽을 정리했나요? 다음은 위의 [월식] 탭이에요.', next: 'lunar' },
  lunar: { text: '탐구 ② 끝! 달이 어느 쪽부터, 무엇에 가려졌는지 정리했나요? 다음은 위의 [자유 배치] 탭이에요.', next: 'free' },
};
const doneShown = { solar: false, lunar: false };
function syncMission() {
  const m = st.mode;
  let text = MISSION[m];
  if (m !== 'free' && st.t[m] >= obsSpan(m)[1]) {
    text = MISSION_DONE[m].text;
    if (!doneShown[m]) { doneShown[m] = true; flashTab(MISSION_DONE[m].next); }
  }
  const el = $('#mission');
  if (el.textContent !== text) el.textContent = text;
}
function flashTab(mode) {
  const b = $(`.tabs button[data-mode="${mode}"]`);
  b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
  setTimeout(() => b.classList.remove('flash'), 2600);
}
const MSG0 = '카드를 끌어 칸에 놓거나, 카드를 눌러 빈칸에 차례로 넣어요.';
function setMode(m, { silent = false } = {}) {
  if (m === st.mode && !silent) return;
  setPlaying(false);
  stopAnim();
  st.mode = m;
  for (const b of $$('.tabs button')) b.setAttribute('aria-selected', String(b.dataset.mode === m));
  $('#timePanel').hidden = m === 'free';
  $('#freePanel').hidden = m !== 'free';
  space.dragEnabled = m === 'free';
  space.setFreeHints(m === 'free');
  space.setObsVisible(m !== 'lunar');
  if (m !== 'free') { setOrderTarget(m); setMsg(MSG0); }
  $('.space').classList.toggle('free', m === 'free');
  $('.space-head span').textContent = m === 'free' ? '달을 끌어 옮기기 · 빈 곳을 끌어 돌리기' : '끌어서 돌리기 · 휠/두 손가락 확대';
  setSkyInfo(false);
  if (st.real) setReal(false);
  space.setTilt(m === 'free' && Math.abs(st.h) > 0.05);
  prevCover = null;
  if (!silent) sfx.whoosh();
  prevTotal = false;
  update(0, true);
}

// ── 시간 (초 단위) ──
const SLOW_HALF = 90, SLOW_RATE = 10;
function setTime(t, dir) {
  const ev = EVENTS[st.mode];
  t = Math.max(ev.tMin, Math.min(ev.tMax, Math.round(t)));
  if (t === st.t[st.mode]) return false;
  const old = st.t[st.mode];
  st.t[st.mode] = t; st.tf[st.mode] = t;
  update(dir ?? Math.sign(t - old));
  return true;
}

function setPlaying(on) {
  if (on === st.playing) return;
  st.playing = on;
  if (on && st.mode !== 'free') {
    const ev = EVENTS[st.mode];
    if (st.t[st.mode] >= ev.tMax) { st.t[st.mode] = ev.tMin; st.tf[st.mode] = ev.tMin; prevCover = null; update(0, true); }
  }
  if (on) stopAnim();
  syncControls();
}

$$('.tabs button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
// 단추 값은 초 단위 (±10초는 일식 탭에서만)
$$('[data-step]').forEach(b => b.addEventListener('click', () => {
  setPlaying(false);
  const v = +b.dataset.step;
  if (setTime(st.t[st.mode] + v)) sfx.tick(0.5 + Math.sign(v) * (Math.abs(v) < 60 ? 0.1 : 0.2));
}));
$('#tSlider').addEventListener('input', e => {
  setPlaying(false);
  const v = +e.target.value;
  if (setTime(v)) sfx.tick((v - +e.target.min) / (+e.target.max - +e.target.min));
});
$('#btnPlay').addEventListener('click', () => { setPlaying(!st.playing); sfx.click(); });
$$('#speedSeg button').forEach(b => b.addEventListener('click', () => {
  st.speed = +b.dataset.speed;
  $$('#speedSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  sfx.click();
}));

// ── 자유 배치 ──
function setAngle(a, dir) {
  a = ((Math.round(a) % 360) + 360) % 360;
  if (a === st.angle) return false;
  const d = dir ?? Math.sign(angDiff(a, st.angle));
  st.angle = a;
  update(d);
  return true;
}
function setHeight(h) {
  h = Math.max(-H_MAX, Math.min(H_MAX, Math.round(h * 10) / 10));
  if (h === st.h) return false;
  st.h = h; update(0);
  space.setTilt(Math.abs(h) > 0.05);
  return true;
}
function stopAnim() {
  st.anim = null;
  if (st.pendingOrder) finishOrder();
}
// 달을 목표 각도로 부드럽게 옮김
function animateTo(angle, h = st.h) {
  setPlaying(false);
  const from = st.angle, d = angDiff(angle, from);
  st.anim = { from, d, hFrom: st.h, hTo: h, t: 0, dur: Math.min(1.3, 0.35 + Math.abs(d) / 160) };
}
$('#aSlider').addEventListener('input', e => {
  setPlaying(false); stopAnim();
  if (setAngle(+e.target.value)) sfx.tick(+e.target.value / 360);
});
$('#hSlider').addEventListener('input', e => {
  stopAnim();
  if (setHeight(+e.target.value)) sfx.tick(hTick(+e.target.value));
});
$$('[data-astep]').forEach(b => b.addEventListener('click', () => {
  setPlaying(false); stopAnim();
  if (setAngle(st.angle + +b.dataset.astep, Math.sign(+b.dataset.astep))) sfx.tick(st.angle / 360);
}));
$$('[data-hstep]').forEach(b => b.addEventListener('click', () => {
  stopAnim();
  if (setHeight(st.h + +b.dataset.hstep)) sfx.tick(hTick(st.h));
}));
$$('[data-goto]').forEach(b => b.addEventListener('click', () => { animateTo(+b.dataset.goto); sfx.whoosh(); }));
$('[data-hzero]').addEventListener('click', () => { stopAnim(); if (setHeight(0)) sfx.tick(0.5); });
$('#btnFreePlay').addEventListener('click', () => { setPlaying(!st.playing); sfx.click(); });

// 3D에 초점이 있을 때 화살표 키
$('#space3d').addEventListener('keydown', e => {
  if (st.locked || st.mode !== 'free') return;
  const step = e.shiftKey ? 10 : 1;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    stopAnim(); setPlaying(false);
    if (setAngle(st.angle + (e.key === 'ArrowRight' ? step : -step))) sfx.tick(st.angle / 360);
    e.preventDefault();
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    stopAnim();
    const hs = e.shiftKey ? 0.5 : 0.1;
    if (setHeight(st.h + (e.key === 'ArrowUp' ? hs : -hs))) sfx.tick(hTick(st.h));
    e.preventDefault();
  }
});

// ── 실제 크기 느낌 ──
function setReal(on) {
  st.real = on;
  $('#btnReal').setAttribute('aria-pressed', String(on));
  $('#bubble').hidden = !on;
  space.setRealScale(on);
  if (on) rec.realViewed = true;
}
$('#btnReal').addEventListener('click', () => {
  setReal(!st.real);
  sfx.whoosh();
  pushState();
  if (missionsReady) { checkMissions(); saveSoon(); }
});
$('#btnCam').addEventListener('click', () => {
  if (st.real) setReal(false); else space.setRealScale(false);
  space.setTilt(st.mode === 'free' && Math.abs(st.h) > 0.05, true);
  sfx.click();
});

// ── 소리·품질·초기화 ──
function syncMute() {
  const b = $('#btnMute');
  b.setAttribute('aria-pressed', String(sound.muted));
  b.querySelector('span').textContent = sound.muted ? '소리 꺼짐' : '소리';
  b.title = sound.muted ? '소리 켜기' : '소리 끄기';
}
$('#btnMute').addEventListener('click', () => { sound.toggleMute(); syncMute(); sfx.click(); });
syncMute();

function setQuality(q, auto = false) {
  st.quality = q;
  space.setQuality(q);
  sky.setQuality(q);
  if (cur) sky.draw(cur.g, sky.last?.opt);
  $('#btnQuality span').textContent = q === 'high' ? '품질 높음' : '품질 낮음';
  $('#btnQuality').setAttribute('aria-label', `그래픽 품질 ${q === 'high' ? '높음' : '낮음'}, 눌러서 바꾸기`);
  if (auto) toast('화면이 느려서 그래픽 품질을 \'낮음\'으로 바꿨어요', 3200);
}
$('#btnQuality').addEventListener('click', () => {
  const q = st.quality === 'high' ? 'low' : 'high';
  setQuality(q); sfx.click();
  // 학생이 '높음'으로 되돌리면 다시 재 봄 — 그래도 느리면 바꾸지 않고 알려만 줌 (학생 선택 존중)
  if (q === 'high') perf = { time: 0, frames: 0, prevDrew: false, done: false, from: performance.now() + 1500, again: true };
});

// [실험만 처음으로]: 시각·위치·카메라·순서 칸·재생 빠르기만 처음으로 (관찰 기록·미션은 유지)
function resetScene() {
  setPlaying(false); stopAnim();
  st.t.solar = st.tf.solar = EVENTS.solar.tMin;
  st.t.lunar = st.tf.lunar = EVENTS.lunar.tMin;
  st.angle = FREE_START.angle; st.h = FREE_START.h;
  st.slots.solar = [null, null, null]; st.slots.lunar = [null, null, null];
  st.pendingOrder = null;
  st.speed = 1;
  $$('#speedSeg button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.speed === '1')));
  if (st.real) { st.real = false; $('#btnReal').setAttribute('aria-pressed', 'false'); $('#bubble').hidden = true; }
  space.setRealScale(false);
  space.setTilt(false);
  space.resetCamera();
  setOrderTarget(st.mode === 'lunar' ? 'lunar' : 'solar');
  setMsg(MSG0);
  prevCover = null;
  update(0, true);
  sfx.reset();
}

// ── 순서 카드 ──
const tray = $('#tray');
const slotEls = $$('.slot');
const cardEls = $$('.card');
const cardOf = name => cardEls.find(c => c.dataset.body === name);

function renderSlots() {
  const arr = st.slots[st.orderTarget];
  cardEls.forEach(c => tray.appendChild(c));
  arr.forEach((name, i) => {
    const s = slotEls[i];
    s.querySelector('.ph').hidden = !!name;
    if (name) s.appendChild(cardOf(name));
  });
  // 카드 순서를 태양·지구·달로 유지
  for (const n of ['태양', '지구', '달']) if (!arr.includes(n)) tray.appendChild(cardOf(n));
}
function setOrderTarget(t) {
  st.orderTarget = t;
  $$('#orderSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.target === t)));
  renderSlots();
}
function setMsg(text, cls = '') { const m = $('#orderMsg'); m.textContent = text; m.className = 'msg ' + cls; }

function placeCard(name, i) {
  const arr = st.slots[st.orderTarget];
  const from = arr.indexOf(name);
  if (i === null) { if (from >= 0) arr[from] = null; }
  else {
    const other = arr[i];
    if (from >= 0) arr[from] = other; else if (other) { /* 칸에 있던 카드는 카드 칸으로 */ }
    arr[i] = name;
  }
  renderSlots();
  sfx.place();
}
$$('#orderSeg button').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.target !== st.orderTarget) setMsg(MSG0);
  setOrderTarget(b.dataset.target); sfx.click();
}));

// 끌어 놓기 (마우스·터치 모두 Pointer Events)
let drag = null;
cardEls.forEach(card => {
  card.addEventListener('pointerdown', e => {
    if (st.locked || e.button > 0) return;
    drag = { card, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointermove', e => {
    if (!drag || drag.card !== card || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      const r = card.getBoundingClientRect();
      drag.dx = drag.x0 - r.left; drag.dy = drag.y0 - r.top;
      const g = card.cloneNode(true);
      g.classList.add('ghost'); g.style.width = r.width + 'px';
      document.body.appendChild(g); drag.ghost = g;
      card.classList.add('placeholder');
    }
    drag.ghost.style.left = (e.clientX - drag.dx) + 'px';
    drag.ghost.style.top = (e.clientY - drag.dy) + 'px';
    const over = slotAt(e.clientX, e.clientY);
    slotEls.forEach(s => s.classList.toggle('over', s === over));
  });
  const end = e => {
    if (!drag || drag.card !== card || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    card.classList.remove('placeholder');
    slotEls.forEach(s => s.classList.remove('over'));
    if (d.ghost) d.ghost.remove();
    if (!d.moved) return;   // 눌러서 놓기는 click에서 처리
    card.dataset.justDragged = '1';
    setTimeout(() => delete card.dataset.justDragged, 0);
    if (e.type === 'pointercancel') return;
    const over = slotAt(e.clientX, e.clientY);
    if (over) placeCard(card.dataset.body, +over.dataset.i);
    else if (tray.contains(document.elementFromPoint(e.clientX, e.clientY))) placeCard(card.dataset.body, null);
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
  // 누르기(또는 Enter): 카드 칸 → 빈칸 / 칸 안 → 카드 칸으로
  card.addEventListener('click', () => {
    if (st.locked || card.dataset.justDragged) return;
    const arr = st.slots[st.orderTarget];
    if (arr.includes(card.dataset.body)) placeCard(card.dataset.body, null);
    else {
      const i = arr.indexOf(null);
      if (i >= 0) placeCard(card.dataset.body, i);
    }
    card.focus();
  });
});
function slotAt(x, y) {
  return slotEls.find(s => { const r = s.getBoundingClientRect(); return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 8 && y <= r.bottom + 8; }) || null;
}
$('#btnClear').addEventListener('click', () => {
  st.slots[st.orderTarget] = [null, null, null];
  renderSlots(); sfx.click();
  setMsg(MSG0);
});
$('#btnCheck').addEventListener('click', () => {
  const t = st.orderTarget, arr = st.slots[t];
  if (arr.includes(null)) { setMsg('세 칸을 모두 채운 뒤 확인을 눌러요.', 'bad'); sfx.bad(); return; }
  const str = arr.join('-');
  rec.order[t] = str;
  rec.orderTried++;
  const want = t === 'solar' ? '일식' : '월식';
  let made = null;
  if (arr[1] === '태양') made = null;
  else if (arr[1] === '달') made = 'solar';
  else made = 'lunar';
  if (made === null) {
    setMsg(`${str}: 달은 지구 둘레를 돌기 때문에 태양이 지구와 달 사이에 올 수 없어요. 다시 해 보세요.`, 'bad');
    sfx.bad();
  } else {
    st.pendingOrder = null;
    setMode('free', { silent: true });
    flashTab('free');
    animateTo(made === 'solar' ? 0 : 180, 0);
    st.pendingOrder = { made, t, str, want };
    setMsg(`${str}: 자유 배치에서 이 순서대로 달을 옮겨 직접 확인해 볼게요…`, 'wait');
    sfx.whoosh();
    update(0, true);
  }
  pushState();
});

// 달이 다 옮겨 간 뒤 결과 알림
function finishOrder() {
  const p = st.pendingOrder;
  st.pendingOrder = null;
  if (!p) return;
  const what = p.made === 'solar' ? '일식' : '월식';
  if (p.made === p.t) { rec.orderOk[p.t] = true; setMsg(`${p.str}: 이렇게 늘어서면 ${what}이 생겨요. 하늘 보기와 가린 비율을 확인해 보세요.`, 'good'); sfx.good(); }
  else { setMsg(`${p.str}: 이렇게 늘어서면 ${what}이 생겨요. ${p.want}이 되려면 어떻게 놓아야 할까요?`, 'bad'); sfx.bad(); }
  update(0, true);
}

// ── 잠금 (웹앱 제출 후) ──
const lockables = () => $$('button, input').filter(el => !el.closest('#mbar, #missionPop'));
function applyLock(on) {
  if (on === st.locked) return;
  st.locked = on;
  if (on) {
    setPlaying(false); stopAnim();
    lockables().forEach(el => { if (el.disabled) el.dataset.wasDisabled = '1'; el.disabled = true; });
    $('#space3d').tabIndex = -1;
    space.setEnabled(false);
  } else {
    lockables().forEach(el => { if (!el.dataset.wasDisabled) el.disabled = false; delete el.dataset.wasDisabled; });
    $('#space3d').tabIndex = 0;
    space.setEnabled(true);
  }
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
window.addEventListener('message', e => {
  const d = e.data;
  if (d && d.source === 'science-shell' && d.type === 'unlock') {
    SimBridge.locked = false;
    document.documentElement.classList.remove('sim-locked');
  }
});

// ── 미션 (학생 진행 표시 + SimBridge.progress) ──
// 탭 3개 = 대미션 ①②③, 모든 탭에서 쓰는 순서 카드 = 대미션 ④. 판정은 화면에 보인 결과(식 상태·가린 비율·순서 카드 초록 글)와 같은 조건.
const GROUPS = [
  { key: 'solar', name: '① 일식', tab: 'solar' },
  { key: 'lunar', name: '② 월식', tab: 'lunar' },
  { key: 'free', name: '③ 자유 배치', tab: 'free' },
  { key: 'order', name: '④ 순서 카드', tab: null },
];
const GNUM = { solar: '①', lunar: '②', free: '③', order: '④' };
const MISSIONS = [
  { id: 'sStart', label: '일식시작', g: 'solar', tab: 'solar', text: '시각을 넘겨 관측소에서 태양이 가려지기 시작하는 모습 보기', ok: () => rec.maxCover.solar > 0 },
  { id: 'sTotal', label: '개기일식', g: 'solar', tab: 'solar', text: '태양이 완전히 가려지는 개기 일식 찾기', ok: () => rec.totalSolarSeen },
  { id: 'sEnd', label: '일식끝', g: 'solar', tab: 'solar', text: '식 상태가 \'식 끝\'이 될 때까지 시각 넘기기', ok: () => rec.endSeen.solar && rec.maxCover.solar > 0 },
  { id: 'sReal', label: '실제크기', g: 'solar', tab: 'solar', text: '[실제 크기 느낌]을 눌러 태양과 달의 크기·거리 비교하기', ok: () => rec.realViewed },
  { id: 'lStart', label: '월식시작', g: 'lunar', tab: 'lunar', text: '시각을 넘겨 달이 가려지기 시작하는 모습 보기', ok: () => rec.maxCover.lunar > 0 },
  { id: 'lTotal', label: '개기월식', g: 'lunar', tab: 'lunar', text: '달 전체가 가려지는 개기 월식 찾기', ok: () => rec.totalLunarSeen },
  { id: 'lEnd', label: '월식끝', g: 'lunar', tab: 'lunar', text: '식 상태가 \'식 끝\'이 될 때까지 시각 넘기기', ok: () => rec.endSeen.lunar && rec.maxCover.lunar > 0 },
  { id: 'fDrag', label: '달끌기', g: 'free', tab: 'free', text: '3D 화면에서 달을 직접 끌어 궤도를 따라 옮기기', ok: () => rec.moonDragged },
  { id: 'fSolar', label: '일식만듦', g: 'free', tab: 'free', text: '달을 옮겨 하늘 보기에 일식이 생기게 하기', ok: () => rec.freeSolar },
  { id: 'fLunar', label: '월식만듦', g: 'free', tab: 'free', text: '달을 옮겨 하늘 보기에 월식이 생기게 하기', ok: () => rec.freeLunar },
  { id: 'fHeight', label: '높낮이', g: 'free', tab: 'free', text: '달을 0°나 180° 둘레에 두고 높낮이를 바꿔 \'식 없음\'이 되게 하기', ok: () => rec.noEclipse },
  { id: 'oSolar', label: '일식순서', g: 'order', text: '순서 카드 [일식 때]를 채우고 [확인]으로 일식 만들기', ok: () => rec.orderOk.solar },
  { id: 'oLunar', label: '월식순서', g: 'order', text: '순서 카드 [월식 때]를 채우고 [확인]으로 월식 만들기', ok: () => rec.orderOk.lunar },
];

// 힌트(교사가 웹앱 대시보드에서 켬) — 어디를 어떻게 조작할지만. 시각·각도·순서의 답은 가리키지 않음
function moonScreen(dDeg = 0) {
  const p = space.moon.position.clone();
  const r = Math.hypot(p.x, p.z), a = Math.atan2(p.z, -p.x) + dDeg * Math.PI / 180;
  p.set(-r * Math.cos(a), p.y, r * Math.sin(a)).project(space.camera);
  const b = $('#space3d').getBoundingClientRect();
  return { x: b.left + (p.x + 1) / 2 * b.width, y: b.top + (1 - p.y) / 2 * b.height };
}
const timeHint = (text) => () => (st.playing
  ? { target: '#sky', action: 'look', text: '<b>하늘 보기</b>와 <b>식 상태</b>를 지켜봐요. 너무 빠르면 [멈춤]을 누르고 단추로 조금씩 넘겨요.' }
  : { target: '#btnPlay', text });
const freeHint = (text) => () => ({ target: '#aSlider', action: 'slide', text });
function orderHint(t) {
  return () => {
    const name = t === 'solar' ? '일식 때' : '월식 때';
    if (st.pendingOrder) return { target: '#sky', action: 'look', text: '달이 옮겨 가는 동안 <b>하늘 보기</b>를 지켜봐요.' };
    if (st.orderTarget !== t) return { target: `#orderSeg [data-target="${t}"]`, text: `순서 카드에서 <b>${name}</b>를 골라요.` };
    const arr = st.slots[t];
    if (arr.includes(null)) {
      const card = cardEls.find(c => tray.contains(c));
      return { target: card || '#tray', action: 'drag', to: slotEls[arr.indexOf(null)], text: '카드를 끌어 빈칸에 놓아요(눌러도 들어가요). 세 칸을 모두 채워요.' };
    }
    return { target: '#btnCheck', text: '<b>확인</b>을 눌러 그 순서대로 놓으면 어떤 식이 생기는지 봐요. 아니면 카드를 바꿔 다시 해 봐요.' };
  };
}
const HINTS = {
  sStart: timeHint('<b>재생</b>을 누르거나 <b>+10분</b>·<b>+1분</b> 단추로 시각을 넘기며 하늘 보기를 지켜봐요.'),
  sTotal: () => (st.playing
    ? { target: '#sky', action: 'look', text: '태양이 거의 다 가려지면 [멈춤]을 누르고 <b>+10초</b>·<b>−10초</b>로 조금씩 넘겨 봐요.' }
    : { target: '.tbtns', action: 'look', text: '<b>+1분</b>·<b>+10초</b> 단추로 조금씩 넘기며 <b>식 상태</b>가 바뀌는 때를 찾아요. 재생해도 돼요.' }),
  sEnd: timeHint('<b>재생</b>을 누르거나 단추로 시각을 넘겨 <b>식 상태</b> 칸이 바뀌는 것을 끝까지 지켜봐요.'),
  sReal: { target: '#btnReal', text: '<b>실제 크기 느낌</b>을 눌러 태양이 얼마나 크고 먼지 봐요.' },
  lStart: timeHint('<b>재생</b>을 누르거나 <b>+10분</b>·<b>+1분</b> 단추로 시각을 넘기며 하늘 보기의 달을 지켜봐요.'),
  lTotal: () => (st.playing
    ? { target: '#sky', action: 'look', text: '달이 그림자 속에 다 들어가는지 <b>하늘 보기</b>와 <b>식 상태</b>를 지켜봐요.' }
    : { target: '#tSlider', action: 'slide', text: '시각 막대를 천천히 밀며 <b>식 상태</b> 칸을 지켜봐요.' }),
  lEnd: timeHint('<b>재생</b>을 누르거나 단추로 시각을 넘겨 <b>식 상태</b> 칸이 바뀌는 것을 끝까지 지켜봐요.'),
  fDrag: () => ({ target: '#space3d', point: () => moonScreen(), action: 'drag', toPoint: () => moonScreen(35), text: '3D 화면의 <b>달</b>을 잡고 궤도(고리)를 따라 끌어 옮겨요.' }),
  fSolar: freeHint('<b>달의 위치 각도</b>를 바꾸거나 달을 끌어 옮기며 <b>하늘 보기</b>에서 태양이 가려지는 자리를 찾아요.'),
  fLunar: freeHint('<b>달의 위치 각도</b>를 바꾸거나 달을 끌어 옮기며 <b>하늘 보기</b>에서 달이 그림자에 들어가는 자리를 찾아요.'),
  fHeight: () => {
    const a = Math.round(st.angle) % 360;
    const near = Math.min(a, 360 - a) <= 5 || Math.abs(a - 180) <= 5;
    return near
      ? { target: '#hSlider', action: 'slide', text: '<b>달의 높낮이</b>를 위아래로 바꾸며 <b>식 상태</b> 칸을 지켜봐요.' }
      : { target: '.fbtns', action: 'look', text: '<b>0°</b>나 <b>180°</b> 단추로 달을 옮긴 뒤 높낮이를 바꿔 봐요.' };
  },
  oSolar: orderHint('solar'),
  oLunar: orderHint('lunar'),
};
MISSIONS.forEach(m => { m.hint = HINTS[m.id]; });
const MIDS = new Set(MISSIONS.map(m => m.id));
const MDONE = new Set();
const groupDone = g => MISSIONS.filter(m => m.g === g.key).every(m => MDONE.has(m.id));
const isLocked = () => st.locked || document.documentElement.classList.contains('sim-locked');
let save = null, guide = null, missionKey = '';
function progressExtra() {
  return {
    maxCoverSolar: `${Math.round(rec.maxCover.solar * 10) / 10}%`,
    orderSolar: rec.order.solar || '-',
    orderLunar: rec.order.lunar || '-',
    bigMissions: GROUPS.map(g => GNUM[g.key] + (groupDone(g) ? '✓' : '○')).join(' '),
  };
}
let mtTimer;
function missionToast(t, ms = 3400) {
  const el = $('#mtoast'); el.textContent = t; el.classList.add('show');
  clearTimeout(mtTimer); mtTimer = setTimeout(() => el.classList.remove('show'), ms);
}
function fanfare() { [523, 659, 784, 1047].forEach((f, i) => sound._tone({ freq: f, type: 'triangle', dur: 0.32, vol: 0.11, delay: i * 0.08 })); }
function checkMissions(quiet = false) {
  const fresh = [], before = GROUPS.filter(groupDone).map(g => g.key);
  if (!isLocked()) for (const m of MISSIONS) if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); }
  const key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!isLocked()) {
      const steps = {}, labels = {};
      MISSIONS.forEach(m => { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      SimBridge.progress(steps, labels, progressExtra());
    }
    renderMissions();
  }
  if (fresh.length && !quiet) {
    const n = MDONE.size, m = fresh[fresh.length - 1];
    const newBig = GROUPS.filter(g => groupDone(g) && !before.includes(g.key));
    setTimeout(() => {
      if (n === MISSIONS.length) { missionToast(`🎉 모든 미션 완료! 대미션 ${GROUPS.length}개·소미션 ${n}개`, 4200); fanfare(); }
      else if (newBig.length) { missionToast(`🏅 대미션 완료: ${newBig[newBig.length - 1].name}!`, 4000); fanfare(); }
      else { missionToast(`✓ 미션 완료: ${GNUM[m.g]} ${m.text} (${n}/${MISSIONS.length})`); sound.sparkle(); }
    }, 600); // 식 효과음과 겹치지 않게 조금 뒤에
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
  for (const g of GROUPS) {
    const el = g.tab ? $(`.tabs button[data-mode="${g.tab}"]`) : $('#orderTitle');
    el.classList.toggle('done', groupDone(g));
  }
  const next = guide ? guide.next() : MISSIONS.find(m => !MDONE.has(m.id));
  $('#mpList').innerHTML = GROUPS.map(g => {
    const ms = MISSIONS.filter(m => m.g === g.key), k = ms.filter(m => MDONE.has(m.id)).length, gd = k === ms.length;
    const items = ms.map(m => {
      const d = MDONE.has(m.id), nx = next && next.id === m.id;
      return `<li class="mitem${d ? ' done' : ''}${nx ? ' next' : ''}"><i>${d ? '✓' : '○'}</i><span>${m.text}${nx ? ' <em>← 다음 할 일</em>' : ''}</span></li>`;
    }).join('');
    return `<li class="mgroup${gd ? ' done' : ''}"><div class="mg-h"><span>${gd ? '🏅' : '🎯'} ${g.name}</span><small>${gd ? '완료!' : `${k}/${ms.length}`}</small></div><ol>${items}</ol></li>`;
  }).join('');
  guide && guide.refresh();
}
function openMissions() {
  renderMissions();
  const cr = $('#btnMission').getBoundingClientRect(), pop = $('#missionPop');
  pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.style.left = `${Math.round(Math.max(8, cr.left))}px`;
  pop.hidden = false; $('#btnMission').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeMissions() { if ($('#missionPop').hidden) return; $('#missionPop').hidden = true; $('#btnMission').setAttribute('aria-expanded', 'false'); }
$('#btnMission').addEventListener('click', e => { e.stopPropagation(); closeRestart(); if ($('#missionPop').hidden) openMissions(); else { closeMissions(); sound.softLow(); } });
$('#missionPop').addEventListener('click', () => closeMissions());
document.addEventListener('pointerdown', e => { if (e.target.closest && !e.target.closest('#missionPop, #btnMission')) closeMissions(); });

// ── 이어 하기 (SimSave, 키 science-sim:save:22-1-7-2-04-old, version 1) ──
save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return {
    missions: [...MDONE], mode: st.mode, quality: st.quality, speed: st.speed,
    t: { ...st.t }, angle: Math.round(st.angle) % 360, h: st.h,
    slots: { solar: [...st.slots.solar], lunar: [...st.slots.lunar] }, orderTarget: st.orderTarget,
    rec: {
      maxCover: { ...rec.maxCover }, firstSide: { ...rec.firstSide }, totalSolarSeen: rec.totalSolarSeen,
      bins: { solar: [...rec.bins.solar], lunar: [...rec.bins.lunar] }, viewed: { ...rec.viewed },
      order: { ...rec.order }, orderTried: rec.orderTried, realViewed: rec.realViewed,
      endSeen: { ...rec.endSeen }, totalLunarSeen: rec.totalLunarSeen, moonDragged: rec.moonDragged,
      freeSolar: rec.freeSolar, freeLunar: rec.freeLunar, noEclipse: rec.noEclipse, orderOk: { ...rec.orderOk },
    },
  };
}
function saveSoon() { if (save && !isLocked()) save.saveSoon(snapshot); }
const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const BODIES = ['태양', '지구', '달'];
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    const r = d.rec || {};
    for (const m of ['solar', 'lunar', 'free']) {
      rec.maxCover[m] = num(r.maxCover?.[m], 0, 100, 0);
      rec.firstSide[m] = ['east', 'west'].includes(r.firstSide?.[m]) ? r.firstSide[m] : '';
    }
    for (const m of ['solar', 'lunar']) {
      (r.bins?.[m] || []).forEach(b => rec.bins[m].add(b));
      rec.viewed[m] = !!r.viewed?.[m];
      rec.order[m] = typeof r.order?.[m] === 'string' ? r.order[m] : '';
      rec.endSeen[m] = !!r.endSeen?.[m];
      rec.orderOk[m] = !!r.orderOk?.[m];
    }
    Object.assign(rec, {
      totalSolarSeen: !!r.totalSolarSeen, totalLunarSeen: !!r.totalLunarSeen, realViewed: !!r.realViewed,
      moonDragged: !!r.moonDragged, freeSolar: !!r.freeSolar, freeLunar: !!r.freeLunar, noEclipse: !!r.noEclipse,
      orderTried: Math.max(0, r.orderTried | 0),
    });
    for (const m of ['solar', 'lunar']) {
      const ev = EVENTS[m];
      st.t[m] = st.tf[m] = Math.round(num(d.t?.[m], ev.tMin, ev.tMax, ev.tMin));
      const arr = d.slots?.[m];
      if (Array.isArray(arr) && arr.length === 3) st.slots[m] = arr.map(x => (BODIES.includes(x) ? x : null));
    }
    st.angle = Math.round(num(d.angle, 0, 359, FREE_START.angle));
    st.h = Math.round(num(d.h, -H_MAX, H_MAX, 0) * 10) / 10;
    if ([1, 5, 15].includes(d.speed)) {
      st.speed = d.speed;
      $$('#speedSeg button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.speed === d.speed)));
    }
    if (d.quality === 'low') setQuality('low');
    if (['solar', 'lunar', 'free'].includes(d.mode)) st.restoreMode = d.mode;
    if (['solar', 'lunar'].includes(d.orderTarget)) st.restoreOrder = d.orderTarget;
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() {
  const cr = $('#btnReset').getBoundingClientRect(), pop = $('#restartPop');
  pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnReset').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnReset').setAttribute('aria-expanded', 'false'); }
$('#btnReset').addEventListener('click', e => {
  if (isLocked()) return;
  e.stopPropagation(); closeMissions();
  if ($('#restartPop').hidden) openRestart(); else { closeRestart(); sound.softLow(); }
});
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', () => {
  if (isLocked()) return;
  closeRestart(); resetScene();
  save.saveNow(snapshot);
  missionToast(`실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (${MDONE.size}/${MISSIONS.length})`, 3600);
});
$('#rsAll').addEventListener('click', () => {
  if (isLocked()) return;
  save.paused = true; save.clear(); sfx.reset();
  setTimeout(() => location.reload(), 150);
});
document.addEventListener('pointerdown', e => { if (e.target.closest && !e.target.closest('#restartPop, #btnReset')) closeRestart(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMissions(); closeRestart(); } });

// ── 반복 (바뀐 것이 있을 때만 그림, 느리면 품질 자동 낮춤) ──
let last = performance.now(), tickAcc = 0;
// 처음 1.5초(셰이더 준비)는 빼고 잼. 평균 48fps보다 느리면 품질을 낮춤
let perf = { time: 0, frames: 0, prevDrew: false, done: false, from: performance.now() + 1500 };
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (st.playing && !st.locked) {
    tickAcc += dt;
    const beat = tickAcc >= 1;
    if (beat) tickAcc -= 1;
    if (st.mode === 'free') {
      st.angleF = (st.angleF ?? st.angle) + st.freeSpeed * dt;
      const a = Math.floor(st.angleF) % 360;
      if (a !== st.angle) { st.angle = a; update(1); }
      if (beat) sfx.tick(0.4);
    } else {
      const m = st.mode, ev = EVENTS[m];
      let rate = st.speed * 60;                       // 초/초
      if (m === 'solar') {
        // 개기 일식(약 2분) 무렵은 자동으로 느리게 (10초/초) — 빨리 재생해도 건너뛰지 않게
        const w0 = ev.mid - SLOW_HALF, w1 = ev.mid + SLOW_HALF, tf = st.tf[m];
        const inside = tf >= w0 && tf < w1;
        if (inside) rate = Math.min(rate, SLOW_RATE);
        let next = tf + rate * dt;
        if (!inside && tf < w0 && next >= w0) next = w0;
        if (inside && !st.slowShown) { st.slowShown = true; toast('개기 일식 무렵이라 천천히 재생해요 (10초/초)', 2600); }
        if (!inside) st.slowShown = false;
        st.tf[m] = next;
      } else st.tf[m] += rate * dt;
      const t = Math.min(ev.tMax, Math.floor(st.tf[m]));
      if (t !== st.t[m]) { st.t[m] = t; update(1); }
      if (beat) sfx.tick(0.4);
      if (t >= ev.tMax) setPlaying(false);
    }
  } else {
    st.angleF = null; tickAcc = 0.9;
  }
  if (st.anim) {
    const a = st.anim;
    a.t = Math.min(1, a.t + dt / a.dur);
    const k = a.t < 0.5 ? 4 * a.t ** 3 : 1 - Math.pow(-2 * a.t + 2, 3) / 2;
    st.angle = ((a.from + a.d * k) % 360 + 360) % 360;
    st.h = a.hFrom + (a.hTo - a.hFrom) * k;
    const done = a.t >= 1;
    if (done) { st.anim = null; st.angle = Math.round(st.angle) % 360; st.h = a.hTo; }
    update(a.d > 0 ? 1 : -1);
    if (done && st.pendingOrder) finishOrder();
  }
  const drew = space.frame(dt);
  // 그린 직후 프레임 간격으로 빠르기 측정 (40번 모아 평균이 느리면 품질 낮춤)
  if (perf.prevDrew && !perf.done && st.quality === 'high' && now > perf.from) {
    perf.time += dt; perf.frames++;
    if (perf.frames >= 40) {
      if (perf.time / perf.frames > 1 / 48) {
        perf.done = true;
        if (perf.again) toast('\'높음\' 품질에서 화면이 느려요. 움직임이 끊기면 \'품질 높음\' 단추를 눌러 \'낮음\'으로 바꿔 보세요.', 4200);
        else setQuality('low', true);
      }
      perf.time = 0; perf.frames = 0;
    }
  }
  perf.prevDrew = drew;
  requestAnimationFrame(loop);
}

// ── 시작 ──
const restored = restoreSaved();
for (const m of ['solar', 'lunar']) if (st.t[m] >= obsSpan(m)[1]) doneShown[m] = true;   // 이어 하기: 다음 탭 반짝임은 다시 안 함
setMode(st.restoreMode || 'solar', { silent: true });
if (st.mode === 'free' && st.restoreOrder) setOrderTarget(st.restoreOrder);
renderSlots();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: id => MDONE.has(id),
  prefix: m => GNUM[m.g], currentTab: () => st.mode,
  tabButton: tab => $(`.tabs button[data-mode="${tab}"]`),
  tabName: tab => ({ solar: '일식', lunar: '월식', free: '자유 배치' })[tab],
  sound: { hint: () => sound.curious() }, locked: () => isLocked(),
  onShow: () => { if (!isLocked()) SimBridge.setState({ simHints: { ...guide.count } }); },
});
missionsReady = true;
checkMissions(true); renderMissions();
if (restored) {
  const t = new Date(restored.savedAt || Date.now());
  setTimeout(() => missionToast(`저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분) · 미션 ${MDONE.size}/${MISSIONS.length}`, 3800), 400);
}
requestAnimationFrame(loop);

// 디버그·검수용 (정답 없음): 현재 상태 보기
window.__sim = { st, rec, space, sky, MISSIONS, missions: MDONE, moonScreen, checkMissions, get guide() { return guide; }, get geom() { return cur; }, get perf() { return perf; } };
