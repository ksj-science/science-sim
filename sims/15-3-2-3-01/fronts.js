// ③ 전선 만들기 — 조작·이름표·날씨 카드·비교 표·소리 (3D 장면은 fronts3d.js를 처음 열 때 불러옴)
import { sound } from '../../lib/sound.js';
import { FpsMonitor } from '../../lib/utils.js';
import { X_MIN, X_MAX, frontX, growth, rainAmt, develop, villageWeather } from './fronts-model.js';

const $ = s => document.querySelector(s);
const setT = (sel, t) => { const e = $(sel); if (e.textContent !== t) e.textContent = t; };
const NAME = { cold: '한랭 전선', warm: '온난 전선' };
const TAG_OK = { cold: '적운형', warm: '층운형' };   // 교과서 개념(한랭 → 적운형, 온난 → 층운형): 이름표 피드백용
const SHORT = { cold: '한랭', warm: '온난' };
// 비교 표 칸(각 전선을 끝까지 만들어 보면 채워짐 — 교과서 77쪽 내용)
const TABLE = {
  cold: { mass: '찬 기단', slope: '급함', rise: '빠름', rain: '좁은 지역에 소나기' },
  warm: { mass: '따뜻한 기단', slope: '완만함', rise: '느림', rain: '넓은 지역에 지속적인 비' },
};
const SKY_ICON = { '맑음': '☀️', '흐림': '☁️', '적운형 구름·소나기': '⛈️', '층운형 구름·지속적인 비': '🌧️' };
const PUSH_SEC = 9;        // [기단 밀기]로 0 → 100 %까지 걸리는 화면 시간(초)

export function createFrontsUI(ctx) {
  const { app, mark, sfx, onEvent } = ctx;
  const F = {
    type: 'cold', prog: { cold: 0, warm: 0 }, pushing: false, cut: false, vx: 22,
    done: new Set(), labels: {}, correct: {}, tries: 0,
    seen: { cold: {}, warm: {} },   // 활동 순서 확인용: cut(단면으로 경사 봄), rain(마을에서 비 봄)
  };
  let eng = null, loading = false, failed = false, active = false, lastNow = 0;
  // 3D가 계속 느리면(평균 22 fps 미만, 4초) 한 번만 품질을 낮춤
  const fpsMon = new FpsMonitor(fps => { if (app.quality === 'high' && ctx.onLowFps) ctx.onLowFps(fps); }, { threshold: 22, window: 4 });
  const host = $('#fHost');

  /* ───── 소리 (바람 '우웅', 빗소리 고리) ───── */
  function loop(freq, q, type = 'bandpass') {
    if (!sound.ctx) return null;
    const c = sound.ctx, len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = 0.0001;
    src.connect(f).connect(g).connect(sound.master); src.start();
    return { g, f, level: 0, set(v) { if (Math.abs(v - this.level) > 0.002) { this.level = v; g.gain.setTargetAtTime(Math.max(0.0001, v), c.currentTime, 0.15); } } };
  }
  let windL = null, rainL = null;
  function syncLoops() {
    const run = active && !app.paused && !app.locked;
    if (!windL) windL = loop(260, 0.9, 'lowpass');
    if (!rainL) rainL = loop(3000, 0.6);
    const amt = rainAmt(p());
    if (windL) windL.set(run && F.pushing ? 0.11 : 0);
    if (rainL) {
      rainL.f.frequency.setTargetAtTime(F.type === 'cold' ? 1700 : 4200, sound.ctx.currentTime, 0.2);
      rainL.set(run && amt > 0.05 ? amt * (F.type === 'cold' ? 0.075 : 0.03) : 0);
    }
  }
  const sfxF = {
    grow() { sound._tone({ freq: 392, freq2: 784, type: 'sine', dur: 0.9, vol: 0.1 }); sound._tone({ freq: 587, freq2: 1175, type: 'sine', dur: 0.9, vol: 0.05, delay: 0.1 }); },
    shower() { sound._noise({ dur: 1.4, from: 2200, to: 700, vol: 0.16 }); sound._tone({ freq: 90, freq2: 55, type: 'sine', dur: 0.8, vol: 0.12 }); },
    drizzle() { sound._noise({ dur: 1.2, from: 5000, to: 3500, vol: 0.05 }); },
    push() { sound._noise({ dur: 0.6, from: 200, to: 600, vol: 0.14 }); sound._tone({ freq: 110, freq2: 160, type: 'sine', dur: 0.5, vol: 0.1 }); },
    sky() { sound._tone({ freq: 1046, type: 'sine', dur: 0.18, vol: 0.06 }); },
    cam() { sound.whoosh(); sound._tone({ freq: 520, freq2: 780, type: 'sine', dur: 0.25, vol: 0.06 }); },
    cut(on) { on ? sound.swishDown() : sound.swishUp(); sound._tone({ freq: on ? 900 : 600, freq2: on ? 500 : 900, type: 'triangle', dur: 0.16, vol: 0.08 }); },
    type(t) { sound.whoosh(); sound._tone({ freq: t === 'cold' ? 660 : 440, type: 'sine', dur: 0.2, vol: 0.09 }); },
  };

  /* ───── 상태 도우미 ───── */
  const p = () => F.prog[F.type];
  const weather = () => villageWeather(F.type, p(), F.vx);
  function bridge() {
    const w = weather();
    return {
      frontType: F.type, frontProgress: Math.round(p() * 100),
      frontsDone: ['cold', 'warm'].filter(k => F.done.has(k)).join(','),
      villageAir: w.air, villageWeather: w.sky,
      cloudLabels: ['cold', 'warm'].filter(k => F.labels[k]).map(k => `${SHORT[k]}:${F.labels[k]}`).join(','),
      cloudLabelTries: F.tries,
    };
  }

  /* ───── 활동 순서 (지금 전선) ───── */
  const STEPS = [
    ['full', '[기단 밀기]로 전선을 끝까지(100 %) 만들기'],
    ['cut', '[단면 자르기]로 전선면 경사 살펴보기'],
    ['rain', '마을을 옮겨 비가 내리는 곳 찾기'],
    ['tag', '구름에 알맞은 이름표 붙이기'],
  ];
  function stepDone(k, t = F.type) {
    if (ctx.missionDone && ctx.missionDone(t, k)) return true;
    if (k === 'full') return F.done.has(t);
    if (k === 'tag') return !!F.correct[t];
    return !!F.seen[t][k];
  }
  function trackSeen() {
    const t = F.type, pp = p(), sn = F.seen[t];
    if (!sn.cut && F.cut && develop(pp) > 0.85) { sn.cut = true; sound.pling(2); mark(); }
    if (!sn.rain && /비|소나기/.test(weather().sky)) { sn.rain = true; sound.pling(3); mark(); }
  }
  let stepsKey = '';
  function renderSteps() {
    const key = F.type + STEPS.map(([k]) => +stepDone(k)).join('');
    if (key === stepsKey) return; stepsKey = key;
    const next = STEPS.find(([k]) => !stepDone(k));
    $('#fStepsName').textContent = NAME[F.type];
    $('#fSteps').innerHTML = STEPS.map(([k, txt], i) => {
      const d = stepDone(k), nx = next && next[0] === k;
      return `<li class="${d ? 'done' : nx ? 'now' : ''}"><i>${d ? '✓' : i + 1}</i>${txt}</li>`;
    }).join('');
  }

  /* ───── 화면 갱신 ───── */
  const elProg = $('#fProg'), elVil = $('#fVillage');
  const paint = el => el.style.setProperty('--fill', `${((+el.value - +el.min) / (+el.max - +el.min)) * 100}%`);
  let lastSky = '', lastG = 0, lastRain = 0;
  function renderUI() {
    const pc = Math.round(p() * 100);
    if (+elProg.value !== pc && document.activeElement !== elProg) { elProg.value = pc; }
    paint(elProg);
    setT('#fProgOut', `${pc} %`);
    $('#fTypeCold').setAttribute('aria-pressed', F.type === 'cold'); $('#fTypeWarm').setAttribute('aria-pressed', F.type === 'warm');
    const btn = $('#btnPush');
    setT('#btnPush', F.pushing ? '⏸ 멈추기' : p() >= 1 ? '↺ 다시 밀기' : '▶ 기단 밀기');
    btn.setAttribute('aria-pressed', F.pushing);
    $('#btnCut').setAttribute('aria-pressed', F.cut);
    setT('#fNow', F.type === 'cold' ? '찬 기단이 따뜻한 기단 쪽으로 움직여요' : '따뜻한 기단이 찬 기단 쪽으로 움직여요');
    setT('#fNowName', NAME[F.type]);
    $('#fNowName').className = 'fname ' + F.type;
    // 날씨 카드
    const w = weather();
    setT('#vAir', w.air); $('#vAir').className = w.air === '찬 기단' ? 'c' : 'w';
    setT('#vSky', w.sky); setT('#vIcon', SKY_ICON[w.sky]);
    if (w.sky !== lastSky) { if (lastSky) sfxF.sky(); lastSky = w.sky; }
    // 이름표 판
    const showTray = p() >= 1 && !F.correct[F.type] && !failed;
    $('#tagTray').hidden = !showTray;
    renderTable(); renderSteps();
  }
  function renderTable() {
    for (const k of ['cold', 'warm']) {
      const seen = F.done.has(k);
      for (const row of ['mass', 'slope', 'rise', 'rain']) {
        const td = $(`#cmp-${k}-${row}`), v = seen ? TABLE[k][row] : '?';
        if (td.textContent !== v) { td.textContent = v; td.classList.toggle('empty', !seen); if (seen) flash(td); }
      }
      const td = $(`#cmp-${k}-cloud`), v = F.correct[k] ? `${F.labels[k]} 구름` : '?';
      if (td.textContent !== v) { td.textContent = v; td.classList.toggle('empty', !F.correct[k]); if (F.correct[k]) flash(td); }
    }
  }
  const flash = el => { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); };
  let bubbleT = 0;
  function bubble(txt, cls = '', ms = 4000) {
    const b = $('#fBubble'); b.textContent = txt; b.className = 'bubble ' + cls; b.hidden = false;
    clearTimeout(bubbleT); bubbleT = setTimeout(() => { b.hidden = true; }, ms);
  }

  /* ───── 진행 ───── */
  function setProg(v, fromUser) {
    const old = p(); v = Math.max(0, Math.min(1, v));
    F.prog[F.type] = v;
    const g0 = growth(old), g1 = growth(v), r0 = rainAmt(old), r1 = rainAmt(v);
    if (g0 < 0.12 && g1 >= 0.12) sfxF.grow();
    if (r0 < 0.3 && r1 >= 0.3) (F.type === 'cold' ? sfxF.shower : sfxF.drizzle)();
    if (v >= 1 && old < 1) reachFull();
    if (fromUser && Math.abs(v - old) > 0.004) sound.tick(v);
    mark();
  }
  function reachFull() {
    F.pushing = false;
    const first = !F.done.has(F.type);
    F.done.add(F.type);
    sound.chime();
    if (!F.correct[F.type]) bubble(`${NAME[F.type]}이 다 만들어졌어요. 마을을 옮겨 비가 내리는 곳을 찾고, 이름표를 구름에 붙여 보세요.`, '', 5500);
    if (first) onEvent('frontDone', F.type);
    mark();
  }
  function togglePush() {
    if (F.pushing) { F.pushing = false; sound.softLow(); mark(); return; }
    if (p() >= 1) F.prog[F.type] = 0;
    F.pushing = true; sfxF.push();
    if (app.paused) ctx.setPaused(false);
    mark();
  }
  function setType(t) {
    if (t === F.type) return;
    F.type = t; F.pushing = false; sfxF.type(t); lastSky = '';
    $('#fBubble').hidden = true; mark();
  }

  /* ───── 이름표 ───── */
  let justDragged = false;
  function applyTag(tag) {
    if (app.locked || p() < 1 || F.correct[F.type]) return;
    F.tries++; F.labels[F.type] = tag;
    if (tag === TAG_OK[F.type]) {
      F.correct[F.type] = true; sfx.right();
      bubble(`맞아요! ${NAME[F.type]}의 구름에 '${tag} 구름' 이름표를 붙였어요.`, 'ok', 4500);
      onEvent('label', F.type);
    } else {
      sfx.wrong();
      bubble('따뜻한 공기가 얼마나 빨리, 어느 방향으로 올라가는지 다시 보세요. 구름이 위로 솟나요, 옆으로 넓게 퍼지나요?', 'no', 6000);
    }
    mark();
  }
  document.querySelectorAll('#tagTray .tag').forEach(el => {
    let st = null;
    el.addEventListener('pointerdown', e => {
      if (app.locked) return;
      st = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId }; el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!st) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.moved && Math.hypot(dx, dy) > 6) { st.moved = true; el.classList.add('dragging'); $('#dropZone').hidden = false; sound.soft(); }
      if (st.moved) el.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
    });
    const end = e => {
      if (!st) return;
      const moved = st.moved; st = null;
      el.classList.remove('dragging'); el.style.transform = ''; $('#dropZone').hidden = true;
      if (!moved) return;
      justDragged = true; setTimeout(() => { justDragged = false; }, 50);
      const r = eng && eng.cloudRect(), hr = host.getBoundingClientRect();
      const x = e.clientX - hr.left, y = e.clientY - hr.top, pad = 40;
      if (r && x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad) applyTag(el.dataset.tag);
      else { sound.softLow(); bubble('이름표를 구름 위에 놓아 주세요. (눌러서 골라도 돼요)', '', 3000); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', () => { if (!justDragged) applyTag(el.dataset.tag); });
  });

  /* ───── 이름표(3D 위 글자) 배치 ───── */
  const labs = {};
  document.querySelectorAll('#fOverlay [data-k]').forEach(el => { labs[el.dataset.k] = el; });
  const PRI = ['village', 'cloud', 'front', 'slope', 'arrow', 'cold', 'warm', 'surface'];
  function placeLabels() {
    if (!eng) return;
    const A = eng.anchors(), cold = F.type === 'cold', pp = p();
    const text = {
      cold: '찬 기단', warm: '따뜻한 기단', surface: '전선면', front: NAME[F.type],
      arrow: cold ? '찬 기단이 이동 ➜' : '따뜻한 기단이 이동 ➜',
      slope: F.cut && develop(pp) > 0.85 ? (cold ? '경사 급함' : '경사 완만함') : '',
      cloud: F.correct[F.type] && A.cloud ? `${F.labels[F.type]} 구름` : '',
    };
    if (develop(pp) < 0.15) text.surface = '';
    // 장면 위 단추·안내 글과 겹치지 않게 미리 자리 차지
    const hr = host.getBoundingClientRect(), placed = [];
    for (const sel of ['.fnote', '.camBtns', '#tagTray', '#fBubble']) {
      const e = document.querySelector('#stage3d ' + sel); if (!e || e.hidden) continue;
      const r = e.getBoundingClientRect(); placed.push({ x0: r.left - hr.left, y0: r.top - hr.top, x1: r.right - hr.left, y1: r.bottom - hr.top });
    }
    for (const k of PRI) {
      const el = labs[k]; if (!el) continue;
      if (k !== 'village') { if (el.textContent !== (text[k] || '')) el.textContent = text[k] || ''; }
      const a = A[k];
      if (!a || (k !== 'village' && !text[k])) { el.classList.add('off'); continue; }
      const q = eng.project(a[0], a[1], a[2]);
      const w = el.offsetWidth, h = el.offsetHeight;
      let x = q.x - w / 2, y = (k === 'village' ? q.y - h : q.y - h / 2);
      x = Math.max(4, Math.min(eng.w - w - 4, x)); y = Math.max(4, Math.min(eng.h - h - 4, y));
      const rect = { x0: x, y0: y, x1: x + w, y1: y + h };
      const hit = !q.ok || placed.some(r => rect.x0 < r.x1 + 3 && rect.x1 > r.x0 - 3 && rect.y0 < r.y1 + 3 && rect.y1 > r.y0 - 3);
      if (hit) { el.classList.add('off'); continue; }
      placed.push(rect);
      el.classList.remove('off');
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
    if (!$('#dropZone').hidden) {
      const r = eng.cloudRect(), dz = $('#dropZone');
      if (r) Object.assign(dz.style, { left: `${r.x0 - 10}px`, top: `${r.y0 - 10}px`, width: `${r.x1 - r.x0 + 20}px`, height: `${r.y1 - r.y0 + 20}px` });
    }
  }

  /* ───── 3D 불러오기 ───── */
  function load() {
    if (eng || loading || failed) return;
    loading = true; $('#fLoad').hidden = false;
    import('./fronts3d.js').then(m => {
      eng = new m.Fronts3D(host, {
        quality: app.quality,
        onVillage: (x, phase) => {
          if (app.locked) return;
          if (phase === 'start') sound.soft();
          if (phase === 'move') { if (Math.abs(x - F.vx) > 0.4) sound.tick((x - X_MIN) / (X_MAX - X_MIN)); F.vx = Math.round(x * 2) / 2; elVil.value = F.vx; paint(elVil); mark(); }
          if (phase === 'end') { sound.softLow(); mark(); onEvent('village'); }
        },
      });
      if (app.locked) eng.setLocked(true);
      window.__fronts3d = eng;   // 검수용 손잡이(정답 없음)
      $('#fLoad').hidden = true; loading = false;
    }).catch(err => {
      console.warn('3D 장면을 만들지 못함', err);
      failed = true; loading = false;
      $('#fLoad').textContent = '이 기기에서는 3D 장면을 열 수 없어요. 아래 조작과 비교 표는 그대로 쓸 수 있어요.';
    });
  }

  /* ───── 조작 연결 ───── */
  const guard = fn => (...a) => { if (!app.locked) fn(...a); };
  $('#fTypeCold').addEventListener('click', guard(() => setType('cold')));
  $('#fTypeWarm').addEventListener('click', guard(() => setType('warm')));
  $('#btnPush').addEventListener('click', guard(togglePush));
  elProg.addEventListener('input', guard(() => { F.pushing = false; setProg(+elProg.value / 100, true); }));
  elVil.addEventListener('input', guard(() => { F.vx = +elVil.value; sound.tick((F.vx - X_MIN) / (X_MAX - X_MIN)); paint(elVil); mark(); }));
  elVil.addEventListener('change', guard(() => onEvent('village')));
  $('#camFront').addEventListener('click', guard(() => { eng && eng.camTo('front'); sfxF.cam(); }));
  $('#camOblique').addEventListener('click', guard(() => { eng && eng.camTo('oblique'); sfxF.cam(); }));
  $('#btnCut').addEventListener('click', guard(() => {
    F.cut = !F.cut; sfxF.cut(F.cut);
    if (F.cut && eng) eng.camTo('front');
    mark();
  }));

  /* ───── 밖에서 부르는 것 ───── */
  return {
    F, bridge,
    activate() { active = true; load(); if (eng) eng.resize(); renderUI(); },
    deactivate() { active = false; lastNow = 0; F.pushing = false; syncLoops(); },
    frame(dt, run) {
      if (run && F.pushing) setProg(p() + dt / PUSH_SEC, false);
      if (eng) {
        eng.set({ type: F.type, p: p(), cut: F.cut, vx: F.vx });
        eng.frame(dt, run);
        const now = performance.now(), rdt = lastNow ? Math.min(1, (now - lastNow) / 1000) : 0; lastNow = now;
        if (rdt > 0) fpsMon.update(rdt);
        placeLabels();
      }
      if (!app.locked) trackSeen();
      renderUI(); syncLoops();
      void lastG; void lastRain; void frontX;
    },
    reset() {
      F.prog = { cold: 0, warm: 0 }; F.pushing = false; F.cut = false; F.vx = 22; elVil.value = 22; paint(elVil);
      $('#fBubble').hidden = true; if (eng) eng.camTo('oblique'); mark();
    },
    setQuality(q) { if (eng) eng.setQuality(q); },
    setLocked(on) { if (on) F.pushing = false; if (eng) eng.setLocked(on); syncLoops(); },
    snapshot() {
      return { type: F.type, prog: F.prog, vx: F.vx, done: [...F.done], labels: F.labels, correct: F.correct, tries: F.tries, seen: F.seen };
    },
    restore(d) {
      if (!d) return;
      if (d.type === 'cold' || d.type === 'warm') F.type = d.type;
      if (d.prog) F.prog = { cold: +d.prog.cold || 0, warm: +d.prog.warm || 0 };
      if (Number.isFinite(d.vx)) F.vx = d.vx;
      F.done = new Set(d.done || []); F.labels = d.labels || {}; F.correct = d.correct || {}; F.tries = d.tries || 0;
      if (d.seen) F.seen = { cold: d.seen.cold || {}, warm: d.seen.warm || {} };
      elVil.value = F.vx; paint(elVil); renderUI();
    },
    init() { paint(elVil); renderUI(); },
    stepDone(t, k) { return stepDone(k, t); },
    refreshSteps() { stepsKey = ''; renderSteps(); },
    /** 힌트용: 구름 가운데의 화면 좌표(없으면 null) */
    cloudPoint() {
      const r = eng && active && eng.cloudRect(); if (!r) return null;
      const hr = host.getBoundingClientRect();
      return { x: hr.left + (r.x0 + r.x1) / 2, y: hr.top + (r.y0 + r.y1) / 2 };
    },
  };
}
