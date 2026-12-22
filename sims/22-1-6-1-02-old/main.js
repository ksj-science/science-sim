// 22-1-6-1-02-old 기체의 압력과 부피 관계 — ① 주사기 디지털 탐구 · ② 감압 용기 속 풍선 · ③ 입자 모형으로 보기 · ④ 바닷속 공기 방울
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';
import { W, H } from './engine.js';
import { createSyringe, TARGETS } from './syringe.js';
import { createJar, PJ } from './jar.js';
import { createPiston, OUTS } from './piston.js';
import { createBubble } from './bubble.js';

const UNIT = '22-1-6-1-02-old';
SimBridge.init(UNIT);
const $ = s => document.querySelector(s);
const app = { tab: 'syringe', paused: false, slow: false, quality: 'high', locked: false, particles: false };

/* ═════════════ 소리 (Web Audio, 첫 입력 뒤 시작) ═════════════ */
const tone = o => sound._tone(o);
const noise = o => sound._noise(o);
const sfx = {
  tok() { sound.soft(); },
  softLow() { sound.softLow(); },
  click(k = 0.5) { tone({ freq: 900 + k * 500, freq2: 700 + k * 400, type: 'triangle', dur: 0.05, vol: 0.14 }); },
  ding() { sound.ding(); },
  wrong() { tone({ freq: 230, freq2: 190, type: 'triangle', dur: 0.3, vol: 0.16 }); },
  thud(l = 0.6) { sound.thud(l); },
  beep() { sound.beep(1760); },
  beep2() { sound.beep(1568); setTimeout(() => sound.beep(1568), 140); },
  tick() { tone({ freq: 2400 + Math.random() * 500, type: 'sine', dur: 0.02, vol: 0.035 }); },
  slide() { noise({ dur: 0.35, from: 900, to: 400, vol: 0.06 }); },
  snap() { tone({ freq: 2200, freq2: 900, type: 'square', dur: 0.02, vol: 0.08 }); noise({ dur: 0.03, from: 3000, to: 1500, vol: 0.1 }); setTimeout(() => sound.beep(1318), 120); },
  swish() { noise({ dur: 1.0, from: 500, to: 2400, vol: 0.07 }); },
  whoosh() { sound.whoosh(); },
  pump() { noise({ dur: 0.3, from: 1600, to: 500, vol: 0.13 }); tone({ freq: 160, freq2: 110, type: 'sine', dur: 0.2, vol: 0.08 }); },
  stretch() { tone({ freq: 110, freq2: 160, type: 'sawtooth', dur: 0.24, vol: 0.035 }); },
  hiss() { noise({ dur: 1.3, from: 3200, to: 900, vol: 0.1 }); },
  capClose() { tone({ freq: 700, freq2: 420, type: 'triangle', dur: 0.08, vol: 0.14 }); },
  slideLoop() { const s = sound.sweep(); s.set(0.05); return s; },
  blub() { sound.bubble(); },
  blubSoft() { tone({ freq: 260 + Math.random() * 120, freq2: 520 + Math.random() * 200, type: 'sine', dur: 0.08, vol: 0.06 }); },
  pop() { tone({ freq: 500, freq2: 1300, type: 'sine', dur: 0.08, vol: 0.2 }); noise({ dur: 0.08, from: 2500, to: 4000, vol: 0.08 }); },
  on() { sound.on(); },
  off() { sound.off(); },
  mission() { [880, 1319].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 })); },
  hint() { [660, 990].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 })); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 })); tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 }); },
};

/* ═════════════ 캔버스 ═════════════ */
const cv = $('#cv'), g = cv.getContext('2d');
const view = { s: 1, ox: 0, oy: 0, dpr: 1 };
function resize() {
  const r = $('#cvbox').getBoundingClientRect();
  const dpr = app.quality === 'low' ? 1 : Math.min(2, window.devicePixelRatio || 1);
  view.dpr = dpr;
  cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
  view.s = Math.min(r.width / W, r.height / H);
  view.ox = (r.width - W * view.s) / 2; view.oy = (r.height - H * view.s) / 2;
}
new ResizeObserver(resize).observe($('#cvbox'));
const toWorld = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - view.ox) / view.s, y: (e.clientY - r.top - view.oy) / view.s }; };
const toScreen = p => { const r = cv.getBoundingClientRect(); return { x: r.left + view.ox + p.x * view.s, y: r.top + view.oy + p.y * view.s }; };

/* ═════════════ 공통 도우미 ═════════════ */
let dirty = true;
const mark = () => { dirty = true; };
let bubbleTimer;
function bubble(txt, cls = '', ms = 3400) {
  const el = $('#stageBubble');
  el.textContent = txt; el.className = 'bubble ' + cls; el.hidden = false;
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { el.hidden = true; }, ms);
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.getBoundingClientRect(); el.classList.add('shake'); }
const guard = fn => (...a) => { if (!app.locked) fn(...a); };
const ctx = {
  sfx, $, mark, bubble, shake, guard, toast,
  locked: () => app.locked, particlesOn: () => app.particles,
  dpr: () => Math.round(view.dpr * view.s * 4) / 4 || 1,
};
const syr = createSyringe(ctx);
const jar = createJar(ctx);
const pis = createPiston(ctx);
const bub = createBubble(ctx);
const MODS = { syringe: syr, jar, piston: pis, bubble: bub };

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
const GROUPS = [
  { tab: 'syringe', name: '① 주사기 디지털 탐구' },
  { tab: 'jar', name: '② 감압 용기 속 풍선' },
  { tab: 'piston', name: '③ 입자 모형으로 보기' },
  { tab: 'bubble', name: '④ 바닷속 공기 방울' },
];
const TABNUM = { syringe: '①', jar: '②', piston: '③', bubble: '④' };
const MISSIONS = [
  { id: 'connect', label: '센서연결', tab: 'syringe', text: '피스톤을 20 mL에 맞추고 센서 연결하기', ok: () => syr.S.connected },
  { id: 'record', label: '측정', tab: 'syringe', text: '20·16·10·8·5·4 mL에서 압력 기록하기', ok: () => syr.hasAll() },
  { id: 'graph', label: '그래프', tab: 'syringe', text: '[그래프 보기]로 압력-부피 그래프 확인하기', ok: () => syr.S.graphFull },
  { id: 'share', label: '공통점', tab: 'syringe', text: '공유 플랫폼에 올리고 다른 모둠과의 공통점 고르기', ok: () => syr.S.shareOk },
  { id: 'relation', label: '관계', tab: 'syringe', text: '압력과 부피의 관계 문장을 완성하고 확인', ok: () => syr.S.relOk },
  { id: 'pump', label: '공기빼기', tab: 'jar', text: '펌프로 감압 용기 속 공기를 빼서 60.8 kPa 아래로 내리기', ok: () => jar.S.pumped },
  { id: 'count', label: '충돌세기', tab: 'jar', text: '처음 크기 풍선과 커진 풍선에서 각각 충돌 세기 5초', ok: () => jar.S.cntHi && jar.S.cntLo },
  { id: 'refill', label: '공기넣기', tab: 'jar', text: '마개를 열어 공기를 다시 넣기', ok: () => jar.S.refilled },
  { id: 'model', label: '입자그림', tab: 'jar', text: '해 보기 빈칸과 풍선 속 입자 그림 고르고 확인', ok: () => jar.S.modelOk },
  { id: 'press', label: '압력바꾸기', tab: 'piston', text: '외부 압력을 1·2·4 기압으로 모두 바꿔 보기', ok: () => OUTS.every(p => pis.S.tried.includes(p)) },
  { id: 'count3', label: '피스톤충돌', tab: 'piston', text: '1·2·4 기압에서 각각 충돌 세기 5초 기록하기', ok: () => pis.filled() },
  { id: 'summary', label: '설명상자', tab: 'piston', text: '그림 설명 상자 두 개를 채우고 확인', ok: () => pis.S.sumOk },
  { id: 'rise', label: '방울올리기', tab: 'bubble', text: '20 m보다 깊은 곳에서 공기 방울 내보내 수면까지 올리기', ok: () => bub.S.rise20 },
  { id: 'zoom', label: '방울속', tab: 'bubble', text: '[방울 속 보기]를 켜고 방울이 올라가는 동안 살펴보기', ok: () => bub.S.zoomRise },
  { id: 'why', label: '결론', tab: 'bubble', text: '공기 방울이 커지는 까닭을 고르고 확인', ok: () => bub.S.whyOk },
];
/* 힌트(교사가 웹앱 대시보드에서 켬) — 미션마다 강조할 곳·손가락 동작 (lib/sim-guide.js) */
const at = f => () => toScreen(f());
const firstEmpty = (sels, done) => { for (const s of sels) { const el = $(s); if (el && !el.value) return s; } return done; };
const HINTS = {
  connect: () => (syr.S.V !== 20
    ? { target: '#cv', point: at(syr.pts.handle), action: 'drag', toPoint: at(() => syr.pts.volX(20)), text: '피스톤 손잡이를 끌어 <b>20 mL</b> 눈금에 맞춰요.' }
    : { target: '#aConnect', text: '<b>센서 연결</b>을 눌러 주사기를 센서에 연결해요.' }),
  record: () => {
    const nxt = TARGETS.find(v => !syr.S.records.some(r => r.v === v));
    if (nxt == null) return null;
    if (syr.S.V === nxt) return { target: '#aRecord', text: `값이 멈추면 <b>기록</b>해요 (${syr.recCount()}/6)` };
    return { target: '#cv', point: at(syr.pts.handle), action: 'drag', toPoint: at(() => syr.pts.volX(nxt)), text: `피스톤을 천천히 눌러 <b>${nxt} mL</b>에 맞춰요. (◀ 1 mL 누르기 단추·← 키도 돼요)` };
  },
  graph: { target: '#aGraph', text: '<b>그래프 보기</b>를 눌러 점들이 어떤 모양으로 이어지는지 봐요.' },
  share: () => (syr.isShareOpen()
    ? (syr.S.shareAnswer.length ? { target: '#shCheck', text: '네 그래프에 모두 맞는 것만 골랐으면 <b>확인</b>을 눌러요.' } : { target: '.shq', action: 'look', text: '네 그래프에 모두 맞는 것만 골라요.' })
    : { target: '#aShare', text: '<b>공유 플랫폼에 올리기</b>를 눌러 다른 모둠 그래프와 비교해요.' }),
  relation: () => ({ target: firstEmpty(['#relUp', '#relDown'], '#relCheck'), text: '기록표에서 압력이 커질 때 부피를 봐요.' }),
  pump: () => (jar.S.capOpen
    ? { target: '#jCapBtn', text: '먼저 <b>마개를 닫아요</b>.' }
    : { target: '#cv', point: at(jar.pts.handle), action: 'drag', toPoint: at(jar.pts.handleDown), text: '펌프 손잡이를 아래로 끌었다 놓아요([펌프 한 번]·P 키도 돼요). 풍선 크기와 입자 수를 지켜봐요.' }),
  count: () => {
    if (jar.isCounting()) return { target: '#cv', point: at(jar.pts.balloon), action: 'look', text: '5초 동안 풍선 벽 안쪽에 부딪히는 횟수를 지켜봐요.' };
    const p = jar.pressure();
    if (!jar.S.cntLo) {
      if (p <= PJ[4] + 0.05) return { target: '#jCount', text: '<b>충돌 세기 5초</b>로 풍선 벽 안쪽에 부딪히는 횟수를 세요.' };
      if (jar.S.capOpen) return { target: '#jCapBtn', text: '이번엔 풍선 크기가 다를 때 세어 봐요. 먼저 <b>마개를 닫아요</b>.' };
      return { target: '#jPump', text: '이번엔 풍선 크기가 다를 때 세어 봐요. <b>펌프 한 번</b>으로 공기를 빼요.' };
    }
    if (p >= PJ[0] - 0.05) return { target: '#jCount', text: '<b>충돌 세기 5초</b>로 처음 크기 풍선에서 세요.' };
    return { target: '#jCapBtn', text: '이번엔 풍선 크기가 다를 때 세어 봐요. <b>마개를 열어</b> 처음 압력으로 돌려요.' };
  },
  refill: () => (jar.S.capOpen && jar.pressure() < PJ[0] - 0.05 ? { target: '#cv', point: at(jar.pts.balloon), action: 'look', text: '공기가 들어오면 풍선은 어떻게 될까요?' }
    : jar.S.capOpen ? { target: '#jCapBtn', text: '마개를 닫고 펌프로 공기를 뺀 뒤 다시 열어 봐요.' }
    : jar.pressure() >= PJ[0] - 0.05 ? { target: '#jPump', text: '먼저 펌프로 공기를 빼요.' }
    : { target: '#jCapBtn', text: '<b>마개 열기</b>를 눌러요. 공기가 들어오면 풍선은 어떻게 될까요?' }),
  model: () => {
    const m = jar.S.model;
    if (!jar.S.pumped) return { target: '#jPump', text: '먼저 펌프로 공기를 빼요.' };
    if (!m.bigBlank) return { target: '#mBlankBig', text: '펌프질할 때 풍선 크기가 어땠나요? 빈칸을 골라요.' };
    if (!m.smallBlank) return { target: '#mBlankSmall', text: '마개를 열었을 때 풍선 크기가 어땠나요? 빈칸을 골라요.' };
    if (!m.bigPic) return { target: '.mpics[data-cell=big]', text: '펌프질할 때 풍선 속 입자 수와 크기가 어땠나요?' };
    if (!m.smallPic) return { target: '.mpics[data-cell=small]', text: '펌프질할 때 풍선 속 입자 수와 크기가 어땠나요?' };
    return { target: '#mCheck', text: '다 골랐으면 <b>확인</b>을 눌러요.' };
  },
  press: () => {
    const p = OUTS.find(q => !pis.S.tried.includes(q));
    if (pis.moving()) return { target: '#cv', point: at(pis.pts.piston), action: 'look', text: '피스톤이 멈출 때까지 두 압력 막대를 지켜봐요.' };
    return { target: `.op[data-p="${p}"]`, text: `<b>${p} 기압</b>을 눌러요. 피스톤이 멈출 때까지 두 압력 막대를 지켜봐요.` };
  },
  count3: () => {
    const p = OUTS.find(q => pis.S.counts[q] == null);
    if (pis.isCounting()) return { target: '#cv', point: at(pis.pts.piston), action: 'look', text: '5초 동안 피스톤 아랫면에 부딪히는 횟수를 지켜봐요.' };
    if (pis.S.out === p && !pis.moving()) return { target: '#pCount', text: '피스톤이 멈춘 뒤 <b>충돌 세기 5초</b>를 눌러요.' };
    if (pis.moving()) return { target: '#cv', point: at(pis.pts.piston), action: 'look', text: '피스톤이 멈춘 뒤 세요.' };
    return { target: `.op[data-p="${p}"]`, text: `<b>${p} 기압</b>으로 바꾼 뒤 세요.` };
  },
  summary: () => ({ target: firstEmpty(['#sDnV', '#sDnN', '#sDnP', '#sUpV', '#sUpN', '#sUpP'], '#sCheck'), text: '기록표의 부피·충돌 횟수를 보고 골라요.' }),
  rise: () => (bub.rising() ? { target: '#cv', point: at(() => ({ x: 330, y: 300 })), action: 'look', text: '방울이 올라가며 어떻게 변하는지 봐요.' }
    : bub.S.depth < 20 ? { target: '#bDepthR', action: 'slide', text: '깊이 막대를 밀어 <b>더 깊은 곳</b>으로 내려가요.' }
    : { target: '#bGo', text: '<b>공기 방울 내보내기</b>를 눌러요. 방울이 올라가며 어떻게 변하는지 봐요.' }),
  zoom: () => (!bub.S.zoom ? { target: '#bZoom', text: '<b>방울 속 보기</b>를 켜요.' }
    : bub.rising() ? { target: '#cv', point: at(bub.pts.zoom), action: 'look', text: '입자 수와 크기를 확대 원에서 봐요. 끝까지 켜 두어요.' }
    : { target: '#bGo', text: '<b>공기 방울 내보내기</b>를 누르고 입자 수와 크기를 확대 원에서 봐요.' }),
  why: () => (!bub.S.risen ? { target: '#bGo', text: '먼저 방울을 수면까지 올려 봐요.' }
    : bub.S.why ? { target: '#whyCheck', text: '골랐으면 <b>확인</b>을 눌러요.' }
    : { target: '#bWhy .chips', action: 'look', text: '확대 원과 물속 압력 표시를 떠올려 골라요.' }),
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
    기록수: `${syr.recCount()}/6`,
    최저용기압력: `${(Math.round(jar.S.minP * 10) / 10).toFixed(1)} kPa`,
    방울출발: bub.S.startDepth == null ? '—' : `${bub.S.startDepth} m`,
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
    if (n === MISSIONS.length) { toast(`🎉 모든 미션 완료! 대미션 4개·소미션 ${n}개`, 4200); sfx.fanfare(); }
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
  // 패널 안 번호 동그라미 = 미션 ✓ (화면 단계 ✓와 미션 ✓가 늘 같게)
  document.querySelectorAll('.sn[data-m]').forEach(el => {
    const id = el.dataset.m, d = MDONE.has(id), tab = MISSIONS.find(x => x.id === id).tab;
    const i = MISSIONS.filter(m => m.tab === tab).findIndex(m => m.id === id) + 1;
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
  return { tab: app.tab, ...syr.bridge(), ...jar.bridge(), ...pis.bridge(), ...bub.bridge(), missionsDone: MDONE.size };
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
  syr.closeShare();
  app.tab = t;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  document.querySelectorAll('.side').forEach(p => { p.hidden = p.dataset.side !== t; });
  renderLegend();
  MODS[t].renderPanel();
  renderMissions();
  if (!quiet) sfx.whoosh();
  mark();
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
function renderLegend() {
  const dot = '<i class="dot"></i>';
  const L = {
    syringe: `<span class="lg">${dot} 공기 입자(보조 그림)</span><span class="lg muted">온도 일정 · 주사기 끝은 센서에 연결</span>`,
    jar: `<span class="lg"><i class="dot" style="background:#7c3aed"></i> 헬륨 · ${dot} 공기(풍선 속)</span><span class="lg"><i class="dot grey"></i> 용기 속 공기</span><span class="lg muted">셀 때 반짝임: 노랑 = 안쪽 충돌, 파랑 = 바깥쪽 충돌</span>`,
    piston: `<span class="lg">${dot} 원통 속 기체 입자</span><span class="lg"><b class="or">↓</b> 용기 밖에서 가해지는 압력(1 기압 = 화살표 1개)</span>`,
    bubble: `<span class="lg">${dot} 방울 속 공기 입자(확대 원)</span><span class="lg muted">온도는 같다고 봐요</span>`,
  };
  $('#legend').innerHTML = L[app.tab];
  $('#btnParticles').hidden = app.tab !== 'syringe';
}
function setPaused(p) {
  app.paused = p;
  $('#playIco').textContent = p ? '▶' : '⏸';
  $('#btnPlay').title = p ? '움직임 재생' : '움직임 일시정지';
  if (p) MODS[app.tab].onLock && MODS[app.tab].onLock();
  mark();
}
$('#btnPlay').addEventListener('click', guard(() => { setPaused(!app.paused); sound.click(); toast(app.paused ? '멈췄어요 (▶로 다시 재생)' : '다시 움직여요', 1600); }));
function setSlow(on) { app.slow = on; $('#btnSlow').setAttribute('aria-pressed', String(on)); mark(); }
$('#btnSlow').addEventListener('click', guard(() => { setSlow(!app.slow); sound.click(); toast(app.slow ? '느리게(0.3배) — 입자 움직임을 잘 봐요' : '원래 빠르기', 1800); }));
function setQuality(q) {
  app.quality = q;
  document.body.classList.toggle('lowq', q === 'low');
  $('#btnQuality').title = q === 'high' ? '그래픽 품질: 높음 (누르면 낮음)' : '그래픽 품질: 낮음 (누르면 높음)';
  $('#btnQuality').setAttribute('aria-pressed', String(q === 'low'));
  $('#btnQuality').setAttribute('aria-label', q === 'high' ? '그래픽 품질 바꾸기 (지금 높음)' : '그래픽 품질 바꾸기 (지금 낮음)');
  $('#btnQuality').textContent = q === 'high' ? '✨' : '⚡';
  resize(); mark();
}
$('#btnQuality').addEventListener('click', guard(() => { setQuality(app.quality === 'high' ? 'low' : 'high'); sound.click(); toast(app.quality === 'high' ? '그래픽 품질: 높음' : '그래픽 품질: 낮음 (그림을 단순하게)', 1800); }));
const btnMute = $('#btnMute');
const showMute = () => { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', String(sound.muted)); };
btnMute.addEventListener('click', () => { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); else pis.onLock(); });
showMute();
function setParticles(on) { app.particles = on; $('#btnParticles').setAttribute('aria-pressed', String(on)); mark(); }
$('#btnParticles').addEventListener('click', guard(() => { setParticles(!app.particles); app.particles ? sfx.on() : sfx.off(); }));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMissions(); closeRestart(); }
  if (app.locked || e.ctrlKey || e.metaKey || e.altKey) return;
  MODS[app.tab].onKey && MODS[app.tab].onKey(e);
});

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
  if (on) { closeMissions(); closeRestart(); syr.closeShare(); Object.values(MODS).forEach(m => m.onLock && m.onLock()); drag = null; }
  document.querySelectorAll('.pane select, .pane input').forEach(el => { if (on) { el.dataset.wasDis = el.disabled ? '1' : ''; el.disabled = true; } });
  if (!on) Object.values(MODS).forEach(m => m.renderPanel());
}
SimBridge.onLock = () => applyLock(true);
new MutationObserver(() => applyLock(document.documentElement.classList.contains('sim-locked')))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:22-1-6-1-02-old, version 1) ═════════════ */
const save = new SimSave(UNIT, { version: 1 });
function snapshot() {
  return { tab: app.tab, quality: app.quality, slow: app.slow, particles: app.particles, missions: [...MDONE],
    syringe: syr.snapshot(), jar: jar.snapshot(), piston: pis.snapshot(), bubble: bub.snapshot() };
}
function restoreSaved() {
  const d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(id => { if (MIDS.has(id)) MDONE.add(id); });
    if (d.quality === 'low') setQuality('low');
    if (!d.keepMissions) {
      syr.restore(d.syringe); jar.restore(d.jar); pis.restore(d.piston); bub.restore(d.bubble);
      if (d.slow) setSlow(true);
      if (d.particles) setParticles(true);
    }
    return d;
  } catch (e) { console.warn('저장된 기록 복원 실패', e); save.clear(); return null; }
}
function openRestart() { const cr = $('#btnRestart').getBoundingClientRect(); const pop = $('#restartPop'); pop.style.top = `${Math.round(cr.bottom + 6)}px`; pop.hidden = false; $('#btnRestart').setAttribute('aria-expanded', 'true'); sound.soft(); }
function closeRestart() { if ($('#restartPop').hidden) return; $('#restartPop').hidden = true; $('#btnRestart').setAttribute('aria-expanded', 'false'); }
$('#btnRestart').addEventListener('click', guard(e => { e.stopPropagation(); closeMissions(); $('#restartPop').hidden ? openRestart() : (closeRestart(), sound.softLow()); }));
$('#rsCancel').addEventListener('click', () => { closeRestart(); sound.softLow(); });
$('#rsSim').addEventListener('click', guard(() => {
  // 실험 조작·기록표·고른 답만 지우고 미션 완료 기록은 남김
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
    const n = Math.max(1, Math.ceil(dt / 0.01));
    for (let i = 0; i < n; i++) mod.step(dt / n);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#eef3f9'; g.fillRect(0, 0, cv.width, cv.height);
  const k = view.dpr * view.s;
  g.setTransform(k, 0, 0, k, view.dpr * view.ox, view.dpr * view.oy);
  g.save(); mod.draw(g, app.quality === 'low'); g.restore();
  panelT += real;
  if (panelT > 0.2) { panelT = 0; if (app.tab === 'syringe') syr.renderPanel(); }
  requestAnimationFrame(frame);
}

/* ═════════════ 시작 ═════════════ */
Object.values(MODS).forEach(m => m.wire());
const restored = restoreSaved();
Object.values(MODS).forEach(m => m.init());
if (restored && MODS[restored.tab] && restored.tab !== 'syringe') setTab(restored.tab, true);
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
window.__sim = { app, syr, jar, pis, bub, missions: MDONE, bridgeState, guide, toScreen, setTab };
