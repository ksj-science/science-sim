// ① 던져 올린 공 — 연직 위로 던진 공의 운동, 에너지 막대, 높이–에너지 그래프, 높이 표시선 기록, 비교하기 표
// 위치 에너지 = 9.8 × 질량 × 높이, 운동 에너지 = ½ × 질량 × 속력², 기준면(높이 0) = 공이 손을 떠나는 높이
const G = 9.8;
const K_AIR = 0.01;      // 공기 저항 힘 = 0.01 × 속력² (N), 화면에 식·값은 나오지 않음
const DT = 1 / 240;      // 공기 저항이 있을 때 수치 적분 간격(s)
const RULER_MAX = 10.5;
const MASSES = [0.5, 1, 2];
const r1 = x => Math.round((x + 1e-9) * 10) / 10;
const f1 = x => r1(x).toFixed(1);
const f2 = x => (Math.round((x + 1e-9) * 100) / 100).toFixed(2);

// 비교하기 표(교과서 활동+ 비교하기) — 칸 고르기
const CMP_ROWS = [{ id: 'fall', name: '자유 낙하' }, { id: 'up', name: '던져 올린 물체<br><small>(올라가는 동안)</small>' }];
const CMP_COLS = [
  { id: 'force', opts: ['중력', '마찰력', '탄성력', '위로 던진 힘'], tip: '공이 손을 떠난 뒤 화면에 그려진 <b>힘 화살표</b>를 떠올려 보세요.' },
  { id: 'fdir', opts: ['연직 위', '연직 아래'], tip: '빨간 <b>힘 화살표</b>가 어느 쪽을 가리켰는지 떠올려 보세요.' },
  { id: 'mdir', opts: ['연직 위', '연직 아래'], tip: '파란 점선 <b>운동 방향</b> 화살표를 떠올려 보세요.' },
  { id: 'speed', opts: ['점점 증가', '일정', '점점 감소'], tip: '공이 움직이는 동안 <b>속력 값</b>이 어떻게 바뀌었는지 떠올려 보세요.' },
];
// 화면 속 운동과 맞는 칸(활동 확인용 — 화살표·속력 표시와 같은 내용)
const CMP_KEY = { 'fall.force': 0, 'fall.fdir': 1, 'fall.mdir': 1, 'fall.speed': 0, 'up.force': 0, 'up.fdir': 1, 'up.mdir': 0, 'up.speed': 2 };

export function createThrow(ctx) {
  const { app, sound, toast, mark, bubble, fitCanvas, $ } = ctx;
  const S = {
    mass: 1, v0: 10, h1: 3.0, air: false, slow: false, trail: true,
    rows: [], seq: 0,
    maxBy: { v0: 10, m: {} },
    throws: 0, drops: 0, catches: 0, airCatches: 0, fallsDone: 0,
    topHits: 0, topPress: null, lastMax: null,
    cmp: {}, cmpRes: {}, cmpOk: 0, cmpOpenedOnce: false,
    sameSeen: false, selRow: null,
  };
  // 움직이는 공(저장하지 않음)
  let B = rest();
  function rest() { return { mode: 'rest', kind: null, t: 0, h: 0, v: 0, m: S.mass, v0: S.v0, drag: false, H0: 0, E0: 0, peak: null, pressed: false, row: null, trail: [], nextTrail: 0, maxH: 0, minH: 0, lost: 0 }; }
  let peakMark = null;          // 최고점 회색 선 { h }
  let handKick = 0, handV = 0;  // 손 움직임(px)
  let barScale = null;          // 막대 눈금 최대(J), 부드럽게 바뀜
  let lastBridgeT = 0;
  let dragging = false;
  const cv = $('#tCv'), barCv = $('#barCv'), graphCv = $('#graphCv');

  /* ─────────── 계산 ─────────── */
  const E0of = (m, v0) => 0.5 * m * v0 * v0;
  const Hof = v0 => (v0 * v0) / (2 * G);
  const ep = () => G * B.m * B.h;
  const ek = () => 0.5 * B.m * B.v * B.v;
  const flying = () => B.mode === 'fly';

  function launch(kind) {
    if (app.locked) return;
    abortFlight(true);
    const m = S.mass, v0 = S.v0, H0 = Hof(v0);
    B = rest();
    Object.assign(B, { mode: 'fly', kind, m, v0, drag: S.air, H0, E0: E0of(m, v0), h: kind === 'throw' ? 0 : H0, v: kind === 'throw' ? v0 : 0 });
    B.maxH = B.h; B.minH = B.h;
    const row = { id: ++S.seq, kind, mass: m, v0, h1: S.h1, vUp: null, vDown: null, drag: S.air, miss: false };
    if (kind === 'fall') {
      if (H0 < S.h1 - 1e-9) row.miss = true;
      else if (Math.abs(H0 - S.h1) < 1e-9) row.vDown = 0;
    }
    S.rows.push(row); while (S.rows.length > 6) S.rows.shift();
    B.row = row;
    if (kind === 'throw') { S.throws++; peakMark = null; handKick = -16; sound.swishUp(); }
    else { S.drops++; peakMark = null; sound.swishDown(); }
    $('#tBubble').hidden = true;
    renderTable(); updateButtons(); mark();
  }
  function abortFlight(quiet = false) {
    if (!flying()) return;
    const row = B.row;
    if (row && row.vUp == null && row.vDown == null && !row.miss) S.rows = S.rows.filter(r => r !== row);
    B = rest();
    if (!quiet) { renderTable(); sound.softLow(); }
    updateButtons(); mark();
  }

  function step(dt) {
    // 손 움직임(용수철처럼 되돌아옴)
    handV += (-handKick * 160 - handV * 18) * dt; handKick += handV * dt;
    if (!flying()) return;
    let rem = dt * (S.slow ? 0.25 : 1);
    while (rem > 1e-9 && flying()) { const d = Math.min(DT, rem); rem -= d; sub(d); }
    if (performance.now() - lastBridgeT > 200) { lastBridgeT = performance.now(); mark(); }
  }
  function sub(d) {
    const h0 = B.h, v0s = B.v;
    if (!B.drag) {
      B.t += d;
      if (B.kind === 'throw') { B.h = B.v0 * B.t - 0.5 * G * B.t * B.t; B.v = B.v0 - G * B.t; }
      else { B.h = B.H0 - 0.5 * G * B.t * B.t; B.v = -G * B.t; }
    } else {
      const a = -G - Math.sign(B.v) * K_AIR * B.v * B.v / B.m;
      B.v += a * d; B.h += B.v * d; B.t += d;
    }
    B.maxH = Math.max(B.maxH, B.h); B.minH = Math.min(B.minH, B.h);
    if (S.trail && B.t >= B.nextTrail) { B.trail.push(B.h); B.nextTrail += 0.1; if (B.trail.length > 60) B.trail.shift(); }
    // 최고점
    if (B.kind === 'throw' && B.peak == null && v0s > 0 && B.v <= 0) {
      const top = B.drag ? h0 + (B.h - h0) * (v0s / (v0s - B.v)) : B.v0 * B.v0 / (2 * G);
      onPeak(top);
    }
    // 높이 표시선
    const row = B.row;
    if (row && !row.miss) {
      if (row.vUp == null && B.kind === 'throw' && v0s > 0 && h0 < row.h1 && B.h >= row.h1) {
        row.vUp = B.drag ? lerpV(h0, B.h, v0s, B.v, row.h1) : Math.sqrt(Math.max(0, B.v0 * B.v0 - 2 * G * row.h1));
        sound.record(); flashRow(row, 'up'); renderTable(); mark();
      }
      if (row.vDown == null && B.v < 0 && h0 > row.h1 && B.h <= row.h1) {
        row.vDown = B.drag ? Math.abs(lerpV(h0, B.h, v0s, B.v, row.h1)) : Math.sqrt(Math.max(0, B.v0 * B.v0 - 2 * G * row.h1));
        sound.record(); flashRow(row, 'dn'); renderTable(); mark();
      }
    }
    // 손에 돌아옴
    if (B.h <= 0 && B.v < 0) {
      const vc = B.drag ? Math.abs(lerpV(h0, B.h, v0s, B.v, 0)) : B.v0;
      onCatch(vc);
    }
  }
  const lerpV = (ha, hb, va, vb, h) => (hb === ha ? vb : va + (vb - va) * ((h - ha) / (hb - ha)));

  function onPeak(top) {
    B.peak = top; peakMark = { h: top };
    S.lastMax = top;
    if (!B.drag) {
      if (S.maxBy.v0 !== B.v0) S.maxBy = { v0: B.v0, m: {} };
      S.maxBy.m[String(B.m)] = Math.round(top * 100) / 100;
    }
    const row = B.row;
    if (row && row.vUp == null && !row.miss) {
      if (Math.abs(row.h1 - top) < 1e-6) { row.vUp = 0; row.vDown = 0; sound.record(); }
      else if (row.h1 > top) row.miss = true;
      renderTable();
    }
    sound.pling(0);
    renderMaxLine(); updateButtons(); mark();
  }
  function onCatch(vc) {
    const kind = B.kind, drag = B.drag;
    B.mode = 'rest'; B.h = 0; B.v = 0;
    handKick = 10; handV = 0;
    sound.softLow();
    if (kind === 'throw') { S.catches++; if (drag) S.airCatches++; }
    else S.fallsDone++;
    bubble($('#tBubble'), `손에 돌아왔어요 · 받는 순간 속력 <b>${f1(vc)} m/s</b>${drag ? ' <small>(공기 저항 있음)</small>' : ''}`, '', 3200);
    renderTable(); updateButtons(); mark();
  }

  function pressTop() {
    if (app.locked || !canPressTop()) return;
    B.pressed = true;
    const v = Math.abs(B.v), h = B.h, ok = v <= 0.5;
    S.topPress = { ok, v: r1(v), h: Math.round(h * 100) / 100 };
    if (ok) {
      S.topHits++;
      sound.ding();
      bubble($('#tBubble'), `⛰ <b>최고점 성공!</b> 높이 ${f2(h)} m · 속력 ${f1(v)} m/s<br>E위치 ${f1(G * B.m * h)} J · E운동 ${f1(0.5 * B.m * v * v)} J — 속력이 0에 가까우면 운동 에너지도 0에 가까워요`, 'ok', 5200);
    } else {
      sound.soft();
      bubble($('#tBubble'), `${B.v > 0 ? '아직 올라가는 중이에요' : '이미 내려오는 중이에요'} · 그 순간 속력 <b>${f1(v)} m/s</b> <small>(다음에 다시 던져 봐요)</small>`, 'warn', 3600);
    }
    updateButtons(); mark();
  }
  const canPressTop = () => flying() && B.kind === 'throw' && !B.pressed && B.v > -3;

  /* ─────────── 조작 ─────────── */
  function setMass(m) {
    if (app.locked || S.mass === m) return;
    abortFlight(); S.mass = m; sound.click(); syncControls(); mark();
  }
  function setSpeed(v) {
    if (app.locked || S.v0 === v) return;
    abortFlight(true); S.v0 = v;
    if (S.maxBy.v0 !== v) S.maxBy = { v0: v, m: {} };
    sound.tick((v - 5) / 9); syncControls(); renderMaxLine(); mark();
  }
  function setH1(h, snd = true) {
    h = Math.min(10, Math.max(0.5, Math.round(h * 2) / 2));
    if (app.locked || h === S.h1) return;
    S.h1 = h;
    if (flying() && B.row && B.row.vUp == null && B.row.vDown == null && B.kind === 'throw') { B.row.h1 = h; B.row.miss = B.peak != null && h > B.peak; renderTable(); }
    if (snd) sound.tick(h / 10);
    syncControls(); mark();
  }
  function toggle(key, btn, onMsg, offMsg) {
    if (app.locked) return;
    S[key] = !S[key];
    btn.setAttribute('aria-pressed', S[key]);
    S[key] ? sound.on() : sound.off();
    if (key === 'air') { ctx.updateFricTag && ctx.updateFricTag(); abortFlight(true); }
    toast(S[key] ? onMsg : offMsg, 1800);
    mark();
  }

  function syncControls() {
    document.querySelectorAll('#tMass .btn').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === S.mass));
    const sp = $('#tSpeed'); sp.value = S.v0; $('#tSpeedOut').textContent = `${S.v0} m/s`;
    const mk = $('#tMarkH'); mk.value = S.h1; $('#tMarkOut').textContent = `${S.h1.toFixed(1)} m`;
    paint(sp); paint(mk);
    $('#tSlow').setAttribute('aria-pressed', S.slow);
    $('#tTrail').setAttribute('aria-pressed', S.trail);
    $('#tAir').setAttribute('aria-pressed', S.air);
    updateButtons();
  }
  function paint(input) { input.style.setProperty('--fill', `${((+input.value - +input.min) / (+input.max - +input.min)) * 100}%`); }
  function updateButtons() {
    const tb = $('#tTop');
    tb.disabled = !canPressTop();
    tb.title = canPressTop() ? '공이 가장 높은 지점에 이르렀다고 생각할 때 눌러요' : '공을 위로 던진 뒤, 올라가는 동안 누를 수 있어요';
    const cb = $('#tCmpBtn');
    cb.disabled = !(S.throws > 0 && S.drops > 0);
    cb.title = cb.disabled ? '[가만히 놓기]와 [위로 던지기]를 한 번씩 하면 열려요' : '자유 낙하와 던져 올린 물체를 표로 비교해요';
    cb.classList.toggle('done', S.cmpOk === 8);
  }

  /* ─────────── 기록표 ─────────── */
  function renderTable() {
    const body = $('#tRecBody');
    if (!S.rows.length) { body.innerHTML = '<tr class="empty"><td colspan="9">공을 던지면 높이 표시선을 지날 때 값이 기록돼요.</td></tr>'; return; }
    const pend = '<span class="pend">…</span>';
    body.innerHTML = S.rows.map(r => {
      const fall = r.kind === 'fall';
      const how = `${fall ? '낙하' : '던짐'}${r.drag ? '<em class="tg">마찰</em>' : ''}`;
      const head = `<td class="how">${how}</td><td>${r.mass}</td><td>${fall ? '—' : r.v0}</td><td>${r.h1.toFixed(1)}</td>`;
      if (r.miss) return `<tr data-id="${r.id}" class="miss${r.drag ? ' drag' : ''}">${head}<td colspan="5" class="mtx">지나지 않음 (표시선이 최고점보다 높아요)</td></tr>`;
      const ePot = G * r.mass * r.h1;
      const vUp = fall ? '—' : (r.vUp == null ? pend : f1(r.vUp));
      const vDn = r.vDown == null ? pend : f1(r.vDown);
      let eK = pend, eM = pend, eP = pend;
      if (!fall && r.vUp != null) {
        const k = 0.5 * r.mass * r.vUp * r.vUp;
        eP = f1(ePot); eK = f1(k) + (r.drag && r.vDown != null ? `<small class="par">(${f1(0.5 * r.mass * r.vDown * r.vDown)})</small>` : ''); eM = f1(ePot + k);
      } else if (fall && r.vDown != null) {
        const k = 0.5 * r.mass * r.vDown * r.vDown;
        eP = f1(ePot); eK = f1(k); eM = f1(ePot + k);
      }
      const can = !fall && r.vUp != null && r.vDown != null;
      const sel = S.selRow === r.id;
      return `<tr data-id="${r.id}" class="${can ? 'can' : ''}${sel ? ' sel' : ''}${r.drag ? ' drag' : ''}" tabindex="${can ? 0 : -1}">${head}<td class="up">${vUp}</td><td class="dn">${vDn}</td><td>${eP}</td><td>${eK}</td><td>${eM}</td></tr>`;
    }).join('');
  }
  function flashRow(row, which) {
    requestAnimationFrame(() => {
      const td = document.querySelector(`#tRecBody tr[data-id="${row.id}"] td.${which}`);
      if (td) { td.classList.remove('flash'); void td.offsetWidth; td.classList.add('flash'); }
    });
  }
  function selectRow(id) {
    if (app.locked) return;
    const r = S.rows.find(x => x.id === id); if (!r) return;
    if (r.kind !== 'throw' || r.vUp == null || r.vDown == null) return;
    S.selRow = S.selRow === id ? null : id;
    if (S.selRow != null) {
      if (!r.drag) S.sameSeen = true;
      sound.chime();
      bubble($('#tBubble'), `h₁ = ${r.h1.toFixed(1)} m · 올라갈 때 <b>${f1(r.vUp)} m/s</b> ⟷ 내려올 때 <b>${f1(r.vDown)} m/s</b>${r.drag ? ' <small>(공기 저항 있음)</small>' : ''}`, 'ok', 4200);
    } else sound.softLow();
    renderTable(); mark();
  }
  function renderMaxLine() {
    const keys = MASSES.map(m => {
      const v = S.maxBy.m[String(m)];
      return `<span class="${v != null ? 'has' : ''}">${m} kg <b>${v != null ? f2(v) + ' m' : '—'}</b></span>`;
    }).join('');
    $('#tMaxLine').innerHTML = `<span class="ml">최고점 높이 <small>(${S.maxBy.v0} m/s, 공기 저항 없이)</small></span>${keys}`;
  }

  /* ─────────── 비교하기 표 ─────────── */
  function buildCmp() {
    $('#cmpBody').innerHTML = CMP_ROWS.map(r => `<tr><th>${r.name}</th>${CMP_COLS.map(c => `<td data-cell="${r.id}.${c.id}"><div class="opts">${c.opts.map((o, i) => `<button class="btn chip" data-i="${i}">${o}</button>`).join('')}</div></td>`).join('')}</tr>`).join('');
    renderCmp();
  }
  function renderCmp() {
    document.querySelectorAll('#cmpBody td[data-cell]').forEach(td => {
      const k = td.dataset.cell, sel = S.cmp[k], res = S.cmpRes[k];
      td.classList.toggle('ok', res === true); td.classList.toggle('no', res === false);
      td.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === sel));
    });
  }
  function openCmp() {
    if (app.locked) return;
    const p = $('#cmpPop');
    if (!p.hidden) { closeCmp(); return; }
    p.hidden = false; S.cmpOpenedOnce = true; sound.rise(); mark();
  }
  function closeCmp() { const p = $('#cmpPop'); if (p.hidden) return; p.hidden = true; sound.softLow(); mark(); }
  function pickCmp(k, i) {
    if (app.locked) return;
    S.cmp[k] = i; delete S.cmpRes[k];
    sound.click(); renderCmp(); mark();
  }
  function checkCmp() {
    if (app.locked) return;
    const keys = Object.keys(CMP_KEY);
    const empty = keys.filter(k => S.cmp[k] == null);
    if (empty.length) { $('#cmpFb').className = 'fb warn'; $('#cmpFb').textContent = `아직 고르지 않은 칸이 ${empty.length}개 있어요.`; sound.soft(); return; }
    let ok = 0; const badCols = new Set();
    keys.forEach(k => { const g = S.cmp[k] === CMP_KEY[k]; S.cmpRes[k] = g; if (g) ok++; else badCols.add(k.split('.')[1]); });
    S.cmpOk = ok;
    const fb = $('#cmpFb');
    if (ok === 8) { fb.className = 'fb good'; fb.innerHTML = '모두 맞았어요! 두 운동 모두 같은 힘을 받지만, 운동 방향에 따라 속력 변화가 달라요.'; sound.ding(); }
    else { fb.className = 'fb warn'; fb.innerHTML = `${ok}/8칸 맞았어요. 주황 칸을 다시 골라요 — ${CMP_COLS.filter(c => badCols.has(c.id)).map(c => c.tip)[0]}`; sound.soft(); }
    renderCmp(); updateButtons(); mark();
  }

  /* ─────────── 장면 그리기 ─────────── */
  let geo = null;
  function sceneGeo(w, h) {
    const y0 = h - 74, top = 74;
    const pxm = (y0 - top) / RULER_MAX;
    return { w, h, y0, pxm, rx: 40, bx: Math.round(Math.max(150, w * 0.5)), hx: w - 30, yOf: hh => y0 - hh * pxm };
  }
  const ballR = m => (m <= 0.5 ? 9 : m >= 2 ? 14 : 11);

  function drawScene() {
    const { c, w, h } = fitCanvas(cv);
    const g = geo = sceneGeo(w, h);
    const low = app.quality === 'low';
    // 하늘·땅
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#dcefff'); sky.addColorStop(0.75, '#f4faff'); sky.addColorStop(1, '#eef6ea');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d9e8cf'; c.fillRect(0, h - 22, w, 22);
    c.fillStyle = '#c4d9b6'; c.fillRect(0, h - 22, w, 2);
    // 높이 자
    c.strokeStyle = '#5b6b7c'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(g.rx, g.yOf(0)); c.lineTo(g.rx, g.yOf(RULER_MAX)); c.stroke();
    c.font = '600 12px Pretendard, "Noto Sans KR", sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#3d4b5a';
    for (let i = 0; i <= RULER_MAX * 2; i++) {
      const hh = i / 2, y = g.yOf(hh), big = i % 2 === 0;
      c.beginPath(); c.moveTo(g.rx, y); c.lineTo(g.rx + (big ? 9 : 5), y); c.stroke();
      if (big) c.fillText(String(hh), g.rx - 5, y);
      if (big && hh > 0) { c.strokeStyle = 'rgba(91,107,124,.10)'; c.beginPath(); c.moveTo(g.rx + 10, y); c.lineTo(w - 4, y); c.stroke(); c.strokeStyle = '#5b6b7c'; }
    }
    c.textAlign = 'left'; c.fillText('높이(m)', 6, g.yOf(RULER_MAX) - 16);
    // 기준면
    c.setLineDash([3, 4]); c.strokeStyle = 'rgba(60,80,100,.45)';
    c.beginPath(); c.moveTo(g.rx, g.y0); c.lineTo(w - 8, g.y0); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#5b6b7c'; c.font = '600 12px Pretendard, sans-serif'; c.textAlign = 'right';
    c.fillText('기준면(높이 0, 공이 손을 떠나는 높이)', w - 10, g.y0 - 9);

    // 최고점 선
    if (peakMark) {
      const y = g.yOf(peakMark.h);
      c.strokeStyle = '#7d8896'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(g.bx - 46, y); c.lineTo(g.bx + 46, y); c.stroke();
      tag(c, `최고점 ${f2(peakMark.h)} m`, g.bx + 50, y, 'left', '#fff', '#4a5563');
    }
    // 높이 표시선 h₁
    {
      const y = g.yOf(S.h1);
      c.strokeStyle = '#e3a400'; c.lineWidth = 2.2; c.setLineDash([8, 6]);
      c.beginPath(); c.moveTo(g.rx + 2, y); c.lineTo(g.hx - 14, y); c.stroke(); c.setLineDash([]);
      c.fillStyle = dragging ? '#ffcf3f' : '#ffd24d'; c.strokeStyle = '#b07b00'; c.lineWidth = 2;
      c.beginPath(); c.arc(g.hx, y, 14, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#6b4a00'; c.font = '800 14px Pretendard, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('⇕', g.hx, y + 1);
      tag(c, `h₁ = ${S.h1.toFixed(1)} m`, g.rx + 14, y - 13, 'left', '#fff7d6', '#7a5600');
    }
    // 사람(손·팔)
    drawPerson(c, g);
    // 잔상
    const r = ballR(B.mode === 'rest' ? S.mass : B.m);
    if (S.trail && B.trail.length && !low) {
      for (const th of B.trail) { c.globalAlpha = 0.22; ball(c, g.bx, g.yOf(th), r, true); }
      c.globalAlpha = 1;
    } else if (S.trail && B.trail.length) {
      c.strokeStyle = 'rgba(230,120,30,.45)'; c.lineWidth = 1.5;
      for (const th of B.trail) { c.beginPath(); c.arc(g.bx, g.yOf(th), r, 0, Math.PI * 2); c.stroke(); }
    }
    // 공
    const by = g.yOf(B.h) + (B.mode === 'rest' ? handKick : 0);
    ball(c, g.bx, by, r, false, low);
    // 화살표
    if (flying()) {
      const gl = 14 + 12 * Math.sqrt(B.m) * 1.2;
      arrow(c, g.bx - r - 10, by, g.bx - r - 10, by + gl, '#d8342b', false, 3);
      label(c, '중력', g.bx - r - 16, by + gl + 2, 'right', '#c0261d');
      const sp = Math.abs(B.v);
      if (sp < 0.3) tag(c, '속력 0', g.bx + r + 8, by - 2, 'left', '#eef5ff', '#1f4f9a');
      else {
        const L = Math.min(90, 6 * sp), dir = B.v > 0 ? -1 : 1;
        arrow(c, g.bx + r + 10, by, g.bx + r + 10, by + dir * L, '#2367d1', true, 2.6);
        label(c, '운동 방향', g.bx + r + 16, by + dir * L + (dir < 0 ? 4 : -4), 'left', '#1d56ad');
        if (B.drag) {
          const fd = K_AIR * B.v * B.v, Ld = Math.max(6, gl * fd / (B.m * G));
          arrow(c, g.bx + r + 26, by, g.bx + r + 26, by - dir * Ld, '#7b8794', false, 2.4);
          label(c, '공기와의 마찰', g.bx + r + 32, by - dir * Ld, 'left', '#5d6876');
        }
      }
    }
    // 지금 값 판
    const t = B.t, hh = flying() ? B.h : 0, vv = flying() ? Math.abs(B.v) : 0;
    const dirTxt = !flying() ? '정지(손)' : Math.abs(B.v) < 0.05 ? '정지' : B.v > 0 ? '위 ↑' : '아래 ↓';
    const px = w - 206, py = 8;
    c.fillStyle = 'rgba(255,255,255,.93)'; c.strokeStyle = '#cdd8e2'; c.lineWidth = 1;
    rr(c, px, py, 198, 56, 9); c.fill(); c.stroke();
    c.font = '600 13px Pretendard, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#3d4b5a';
    c.fillText(`시간 ${f2(flying() ? t : 0)} s`, px + 10, py + 16);
    c.fillText(`높이 ${f2(Math.max(0, hh))} m`, px + 104, py + 16);
    c.fillText(`속력 ${f1(vv)} m/s`, px + 10, py + 40);
    c.fillText(`방향 ${dirTxt}`, px + 104, py + 40);
  }
  function drawPerson(c, g) {
    const hy = g.y0 + ballR(S.mass) + 3 + (B.mode === 'rest' ? handKick : handKick * 0.6);
    const sx = g.bx - 92, sy = g.h - 64;
    // 몸
    c.fillStyle = '#4b7bb5';
    rr(c, sx - 30, sy - 4, 52, 70, 16); c.fill();
    c.fillStyle = '#f2c9a0';
    c.beginPath(); c.arc(sx - 4, sy - 20, 15, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3a2a20'; c.beginPath(); c.arc(sx - 4, sy - 24, 15, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    // 팔
    c.strokeStyle = '#4b7bb5'; c.lineWidth = 12; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx + 14, sy + 6); c.quadraticCurveTo(g.bx - 46, hy + 26, g.bx - 16, hy + 6); c.stroke();
    // 손바닥
    c.fillStyle = '#f2c9a0'; c.strokeStyle = '#d6a77a'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(g.bx, hy + 4, 22, 7, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(g.bx - 18, hy - 2, 5, 9, -0.5, 0, Math.PI * 2); c.fill(); c.stroke();
    c.lineCap = 'butt';
  }
  function ball(c, x, y, r, ghost, low) {
    const gr = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.2, x, y, r);
    gr.addColorStop(0, '#ffb067'); gr.addColorStop(1, '#e0661c');
    c.fillStyle = ghost || low ? '#ee8a3a' : gr;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    if (ghost) return;
    c.strokeStyle = '#7a3208'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
  }
  function arrow(c, x1, y1, x2, y2, col, dashed, lw) {
    const a = Math.atan2(y2 - y1, x2 - x1), hl = 9;
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw;
    if (dashed) c.setLineDash([5, 4]);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - Math.cos(a) * hl * 0.6, y2 - Math.sin(a) * hl * 0.6); c.stroke();
    c.setLineDash([]);
    c.beginPath(); c.moveTo(x2, y2);
    c.lineTo(x2 - hl * Math.cos(a - 0.45), y2 - hl * Math.sin(a - 0.45));
    c.lineTo(x2 - hl * Math.cos(a + 0.45), y2 - hl * Math.sin(a + 0.45)); c.closePath(); c.fill();
  }
  function label(c, t, x, y, align, col) {
    c.font = '700 12.5px Pretendard, sans-serif'; c.textAlign = align; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t, x, y);
    c.fillStyle = col; c.fillText(t, x, y);
  }
  function tag(c, t, x, y, align, bg, fg) {
    c.font = '700 12.5px Pretendard, sans-serif';
    const tw = c.measureText(t).width + 12, bx = align === 'right' ? x - tw : x;
    c.fillStyle = bg; c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1;
    rr(c, bx, y - 10, tw, 20, 6); c.fill(); c.stroke();
    c.fillStyle = fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, bx + 6, y + 0.5);
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* ─────────── 에너지 막대 ─────────── */
  function drawBars(dt) {
    const { c, w, h } = fitCanvas(barCv);
    c.clearRect(0, 0, w, h);
    const E0 = flying() ? B.E0 : E0of(S.mass, S.v0);
    const target = E0 * 1.1;
    barScale = barScale == null ? target : barScale + (target - barScale) * (1 - Math.exp(-6 * dt));
    const P = flying() ? ep() : 0, K = flying() ? ek() : 0, M = P + K;
    const L = 44, Rr = w - 10, T = 22, Bt = h - 56;
    const yOf = e => Bt - (e / barScale) * (Bt - T);
    // 눈금
    const step = niceStep(barScale / 4);
    c.font = '600 12px Pretendard, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let e = 0; e <= barScale + 1e-9; e += step) {
      const y = yOf(e);
      c.strokeStyle = e === 0 ? '#5b6b7c' : 'rgba(91,107,124,.15)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(L, y); c.lineTo(Rr, y); c.stroke();
      c.fillStyle = '#5b6b7c'; c.fillText(String(+e.toFixed(1)), L - 5, y);
    }
    c.textAlign = 'left'; c.fillText('(J)', 4, T - 10);
    const bw = Math.min(72, (Rr - L) / 5), gap = ((Rr - L) - bw * 3) / 4;
    const xs = [L + gap, L + gap * 2 + bw, L + gap * 3 + bw * 2];
    const bar = (x, e0, e1, col) => { const y0 = yOf(e0), y1 = yOf(e1); c.fillStyle = col; c.fillRect(x, y1, bw, y0 - y1); };
    bar(xs[0], 0, P, '#3fae5a');
    bar(xs[1], 0, K, '#f08a24');
    bar(xs[2], 0, P, '#3fae5a'); bar(xs[2], P, M, '#f08a24');
    c.strokeStyle = '#6b3fb3'; c.lineWidth = 3; c.strokeRect(xs[2] - 1.5, yOf(M), bw + 3, Bt - yOf(M));
    // 공기 저항으로 줄어든 에너지
    const lost = flying() && B.drag ? Math.max(0, B.E0 - M) : 0;
    if (lost > 0.05) {
      c.save(); c.beginPath(); c.rect(xs[2], yOf(B.E0), bw, yOf(M) - yOf(B.E0)); c.clip();
      c.fillStyle = 'rgba(140,150,160,.25)'; c.fillRect(xs[2], yOf(B.E0), bw, yOf(M) - yOf(B.E0));
      c.strokeStyle = 'rgba(110,120,130,.7)'; c.lineWidth = 1.5;
      for (let k = -60; k < bw + 60; k += 8) { c.beginPath(); c.moveTo(xs[2] + k, yOf(M)); c.lineTo(xs[2] + k + 40, yOf(M) - 40); c.stroke(); }
      c.restore();
      c.setLineDash([4, 3]); c.strokeStyle = '#7b8794'; c.lineWidth = 1.5; c.strokeRect(xs[2], yOf(B.E0), bw, Bt - yOf(B.E0)); c.setLineDash([]);
    }
    if (!flying()) {
      c.setLineDash([5, 4]); c.strokeStyle = '#8c6fc4'; c.lineWidth = 1.5; c.strokeRect(xs[2], yOf(E0), bw, Bt - yOf(E0)); c.setLineDash([]);
    }
    // 값
    c.font = '800 14px Pretendard, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
    const val = (x, e, col) => { c.fillStyle = col; c.fillText(`${f1(e)} J`, x + bw / 2, Math.min(yOf(e), Bt) - 4); };
    if (flying()) { val(xs[0], P, '#227a3a'); val(xs[1], K, '#b45d0c'); val(xs[2], Math.max(M, lost > 0.05 ? B.E0 : M), '#5a2fa0'); }
    else { c.fillStyle = '#6b52a3'; c.font = '700 12.5px Pretendard, sans-serif'; c.fillText(`던질 때 ${f1(E0)} J`, xs[2] + bw / 2, yOf(E0) - 4); }
    if (flying() && lost > 0.05) {
      c.fillStyle = '#227a3a'; // 막대 위 숫자는 지금 역학적 에너지
      c.font = '700 12.5px Pretendard, sans-serif'; c.fillStyle = '#5a2fa0'; c.textBaseline = 'top';
      c.fillText(`지금 ${f1(M)} J`, xs[2] + bw / 2, yOf(M) + 3);
    }
    // 이름
    c.font = '700 13px Pretendard, sans-serif'; c.textBaseline = 'top'; c.fillStyle = '#2d3a48';
    const nm = [['E위치', ['중력에 의한', '위치 에너지'], '#227a3a'], ['E운동', ['운동 에너지'], '#b45d0c'], ['역학적 에너지', ['E위치 + E운동'], '#5a2fa0']];
    nm.forEach(([a, b, col], i) => {
      c.fillStyle = col; c.font = '800 13px Pretendard, sans-serif'; c.fillText(a, xs[i] + bw / 2, Bt + 4);
      c.fillStyle = '#5b6b7c'; c.font = '600 12px Pretendard, sans-serif'; b.forEach((t, j) => c.fillText(t, xs[i] + bw / 2, Bt + 21 + j * 15));
    });
    // 부제
    const sub = $('#barSub');
    let txt = flying() ? (B.drag ? `공기와의 마찰로 줄어든 에너지 ${f1(lost)} J` : '역학적 에너지 = E위치 + E운동') : `공 ${S.mass} kg · ${S.v0} m/s`;
    if (flying() && Math.abs(r1(P) + r1(K) - r1(M)) > 0.05) txt += ' · 반올림 때문에 0.1 J 차이가 날 수 있어요';
    if (sub.textContent !== txt) sub.textContent = txt;
    sub.classList.toggle('lost', flying() && B.drag);
  }
  function niceStep(x) {
    const p = Math.pow(10, Math.floor(Math.log10(x))), n = x / p;
    return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p;
  }

  /* ─────────── 높이–에너지 그래프 ─────────── */
  function drawGraph() {
    const { c, w, h } = fitCanvas(graphCv);
    c.clearRect(0, 0, w, h);
    const m = flying() ? B.m : S.mass, v0 = flying() ? B.v0 : S.v0;
    const H = Hof(v0), E0 = E0of(m, v0);
    const L = 54, Rr = w - 22, T = 30, Bt = h - 34;
    const X = e => L + (e / E0) * (Rr - L), Y = hh => Bt - (hh / H) * (Bt - T);
    // 칠하기: 지나온 높이까지
    let lo = 0, hi = 0;
    if (flying() && !B.drag) { if (B.kind === 'throw') { lo = 0; hi = B.maxH; } else { lo = Math.max(0, B.minH); hi = H; } }
    else if (lastFill && lastFill.v0 === v0 && lastFill.m === m) { lo = 0; hi = H; }
    if (hi > lo) {
      c.save(); c.beginPath(); c.rect(L, Y(hi), Rr - L, Y(lo) - Y(hi)); c.clip();
      c.fillStyle = '#bfe3fb'; c.beginPath(); c.moveTo(L, Bt); c.lineTo(Rr, T); c.lineTo(L, T); c.closePath(); c.fill();
      c.fillStyle = '#fff1b8'; c.beginPath(); c.moveTo(L, Bt); c.lineTo(Rr, T); c.lineTo(Rr, Bt); c.closePath(); c.fill();
      c.restore();
    }
    c.strokeStyle = '#5b6b7c'; c.lineWidth = 1.5; c.strokeRect(L, T, Rr - L, Bt - T);
    c.setLineDash([5, 4]); c.beginPath(); c.moveTo(L, Bt); c.lineTo(Rr, T); c.stroke(); c.setLineDash([]);
    // 영역 이름
    c.font = '700 12.5px Pretendard, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
    c.fillStyle = '#1e5f8f'; c.fillText('중력에 의한', L + 8, T + 16); c.fillText('위치 에너지', L + 8, T + 32);
    c.textAlign = 'right'; c.fillStyle = '#8a6200'; c.fillText('운동 에너지', Rr - 8, Bt - 14);
    // 위·아래 가로 길이
    c.fillStyle = '#2d3a48'; c.font = '800 13px Pretendard, sans-serif'; c.textAlign = 'center';
    dbl(c, L, Rr, T - 12, '#5b6b7c'); pill(c, '9.8mh', (L + Rr) / 2, T - 12);
    dbl(c, L, Rr, Bt + 14, '#5b6b7c'); pill(c, '½mv²', (L + Rr) / 2, Bt + 14);
    // 축 값
    c.font = '600 12px Pretendard, sans-serif'; c.fillStyle = '#5b6b7c'; c.textAlign = 'right';
    c.fillText('0', L - 5, Bt); c.fillText(`${f2(H)} m`, L - 4, T + 2);
    c.save(); c.translate(13, (T + Bt) / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText('높이', 0, 0); c.restore();
    // h₁ 가로줄
    if (S.h1 <= H + 1e-9) {
      const y = Y(S.h1), xd = X(E0 * S.h1 / H);
      c.strokeStyle = 'rgba(227,164,0,.9)'; c.lineWidth = 1.5; c.setLineDash([6, 4]);
      c.beginPath(); c.moveTo(L - 6, y); c.lineTo(Rr, y); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#8a6200'; c.textAlign = 'right'; c.font = '700 12.5px Pretendard, sans-serif'; c.fillText('h₁', L - 8, y);
      if (xd - L > 6) { dbl(c, L + 2, xd - 2, y - 7, '#1f6fb0'); }
      if (Rr - xd > 6) { dbl(c, xd + 2, Rr - 2, y - 7, '#d8342b'); }
      const ly = y - 7 < T + 44 ? y + 12 : y - 20;
      if (xd - L > 50) pill(c, '9.8mh₁', (L + xd) / 2, ly, '#1f6fb0');
      if (Rr - xd > 26) pill(c, '㉠', (xd + Rr) / 2, ly, '#d8342b');
    } else {
      c.fillStyle = '#8a6200'; c.font = '600 12px Pretendard, sans-serif'; c.textAlign = 'left';
      c.fillText('h₁이 최고점보다 높아요', L + 6, T + 52);
    }
    // 지금 공 높이
    if (flying()) {
      const y = Y(Math.max(0, Math.min(H, B.h)));
      c.fillStyle = '#e0661c'; c.beginPath(); c.arc(L, y, 5, 0, Math.PI * 2); c.fill();
    }
  }
  let lastFill = null;
  function dbl(c, x1, x2, y, col) {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y); c.stroke();
    for (const [x, d] of [[x1, 1], [x2, -1]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 * d, y - 4); c.lineTo(x + 6 * d, y + 4); c.closePath(); c.fill(); }
  }
  function pill(c, t, x, y, col = '#2d3a48') {
    c.font = '800 13px Pretendard, sans-serif';
    const tw = c.measureText(t).width + 10;
    c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, x - tw / 2, y - 9, tw, 18, 5); c.fill();
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 0.5);
  }

  /* ─────────── 포인터: 높이 표시선 손잡이 끌기 ─────────── */
  function local(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function onDown(e) {
    if (app.locked || !geo) return;
    const p = local(e), y = geo.yOf(S.h1);
    const nearHandle = Math.hypot(p.x - geo.hx, p.y - y) < 26;
    const nearLine = Math.abs(p.y - y) < 12 && p.x > geo.bx + 30;
    if (!nearHandle && !nearLine) return;
    dragging = true; cv.setPointerCapture(e.pointerId); sound.click(); e.preventDefault();
  }
  function onMove(e) {
    if (!geo) return;
    const p = local(e);
    if (!dragging) { const y = geo.yOf(S.h1); cv.style.cursor = Math.hypot(p.x - geo.hx, p.y - y) < 26 || (Math.abs(p.y - y) < 12 && p.x > geo.bx + 30) ? 'ns-resize' : 'default'; return; }
    setH1((geo.y0 - p.y) / geo.pxm);
  }
  function onUp() { if (dragging) { dragging = false; mark(); } }

  /* ─────────── 모듈 API ─────────── */
  return {
    S,
    init() {
      document.querySelectorAll('#tMass .btn').forEach(b => b.addEventListener('click', () => setMass(+b.dataset.m)));
      $('#tSpeed').addEventListener('input', e => setSpeed(+e.target.value));
      $('#tMarkH').addEventListener('input', e => setH1(+e.target.value));
      $('#tThrow').addEventListener('click', () => launch('throw'));
      $('#tDrop').addEventListener('click', () => launch('fall'));
      $('#tTop').addEventListener('click', pressTop);
      $('#tSlow').addEventListener('click', e => toggle('slow', e.currentTarget, '느린 동작: 1/4 빠르기', '느린 동작 끔'));
      $('#tTrail').addEventListener('click', e => toggle('trail', e.currentTarget, '잔상 켬: 0.1초마다 공의 자리를 남겨요', '잔상 끔'));
      $('#tAir').addEventListener('click', e => toggle('air', e.currentTarget, '공기 저항 켬: 공기와의 마찰이 있어요', '공기 저항 끔: 공기와의 마찰이 없어요'));
      $('#tCmpBtn').addEventListener('click', openCmp);
      $('#cmpClose').addEventListener('click', closeCmp);
      $('#cmpCheck').addEventListener('click', checkCmp);
      $('#cmpBody').addEventListener('click', e => {
        const b = e.target.closest('.chip'); if (!b) return;
        pickCmp(b.closest('td').dataset.cell, +b.dataset.i);
      });
      $('#tRecBody').addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) selectRow(+tr.dataset.id); });
      $('#tRecBody').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const tr = e.target.closest('tr[data-id]'); if (tr) { e.preventDefault(); selectRow(+tr.dataset.id); } } });
      cv.addEventListener('pointerdown', onDown);
      cv.addEventListener('pointermove', onMove);
      cv.addEventListener('pointerup', onUp);
      cv.addEventListener('pointercancel', onUp);
      buildCmp(); syncControls(); renderTable(); renderMaxLine();
    },
    onShow() { syncControls(); },
    onHide() { $('#cmpPop').hidden = true; },
    onLock() { dragging = false; $('#cmpPop').hidden = true; },
    step(dt) {
      const was = flying();
      step(dt);
      if (was && !flying()) lastFill = { v0: S.v0, m: S.mass };
      if (!was) { /* 손만 움직임 */ }
      if (flying()) updateButtonsThrottled();
    },
    draw() {
      const now = performance.now(), dt = Math.min(0.1, (now - (this._t || now)) / 1000); this._t = now;
      drawScene(); drawBars(dt); drawGraph();
    },
    reset() {
      abortFlight(true); peakMark = null; B = rest(); handKick = 0; $('#tBubble').hidden = true; $('#cmpPop').hidden = true;
      lastFill = null; updateButtons();
    },
    snapshot() {
      return {
        mass: S.mass, v0: S.v0, h1: S.h1, air: S.air, slow: S.slow, trail: S.trail,
        rows: S.rows.filter(r => r.vUp != null || r.vDown != null || r.miss), seq: S.seq, maxBy: S.maxBy,
        throws: S.throws, drops: S.drops, catches: S.catches, airCatches: S.airCatches, fallsDone: S.fallsDone,
        topHits: S.topHits, topPress: S.topPress, lastMax: S.lastMax, cmp: S.cmp, cmpRes: S.cmpRes, cmpOk: S.cmpOk, sameSeen: S.sameSeen,
      };
    },
    restore(d) {
      if (!d) return;
      for (const k of Object.keys(d)) if (k in S) S[k] = d[k];
      if (!MASSES.includes(S.mass)) S.mass = 1;
      S.v0 = Math.min(14, Math.max(5, Math.round(+S.v0 || 10)));
      S.h1 = Math.min(10, Math.max(0.5, Math.round((+S.h1 || 3) * 2) / 2));
      S.rows = Array.isArray(S.rows) ? S.rows.slice(-6) : [];
      if (!S.maxBy || typeof S.maxBy.m !== 'object') S.maxBy = { v0: S.v0, m: {} };
    },
    bridge() {
      const fl = flying();
      return {
        massKg: S.mass, throwSpeed: S.v0, airDrag: S.air, slowMo: S.slow, markH: S.h1,
        maxHeight: S.lastMax == null ? null : Math.round(S.lastMax * 100) / 100,
        ballH: fl ? Math.round(Math.max(0, B.h) * 100) / 100 : 0, ballV: fl ? r1(Math.abs(B.v)) : 0,
        ep: fl ? r1(ep()) : 0, ek: fl ? r1(ek()) : 0, em: fl ? r1(ep() + ek()) : 0,
        markRows: S.rows.map(r => {
          const P = G * r.mass * r.h1, vk = r.kind === 'fall' ? r.vDown : r.vUp, K = vk == null ? null : 0.5 * r.mass * vk * vk;
          return { mass: r.mass, v0: r.kind === 'fall' ? null : r.v0, h1: r.h1, vUp: r.vUp == null ? null : r1(r.vUp), vDown: r.vDown == null ? null : r1(r.vDown),
            ep: K == null ? null : r1(P), ekUp: r.kind === 'fall' || r.vUp == null ? null : r1(K), em: K == null ? null : r1(P + K), drag: r.drag, fall: r.kind === 'fall', miss: r.miss };
        }),
        topPress: S.topPress, topHits: S.topHits, throws: S.throws, drops: S.drops,
        maxByMass: { ...S.maxBy.m }, cmpTable: { ...S.cmp }, cmpOk: S.cmpOk,
      };
    },
    // 힌트·미션용
    flying,
    markHeights() { return new Set(S.rows.filter(r => r.kind === 'throw' && r.vUp != null && r.vDown != null).map(r => r.h1)).size; },
    lastRowDoneAtMark() { return S.rows.some(r => r.kind === 'throw' && r.vUp != null && r.vDown != null && r.h1 === S.h1); },
    ballPoint() { if (!geo) return null; const r = cv.getBoundingClientRect(); return { x: r.left + geo.bx, y: r.top + geo.yOf(Math.max(0, B.h)) }; },
    handlePoint(dy = 0) { if (!geo) return null; const r = cv.getBoundingClientRect(); const y = geo.yOf(S.h1) + dy; return { x: r.left + geo.hx, y: r.top + Math.max(30, Math.min(geo.y0, y)) }; },
    sameRowEl() { return document.querySelector('#tRecBody tr.can:not(.drag)'); },
    untriedMassBtn() {
      if (S.maxBy.m[String(S.mass)] == null) return $('#tThrow');
      const m = MASSES.find(x => S.maxBy.m[String(x)] == null);
      return m == null ? null : document.querySelector(`#tMass [data-m="${m}"]`);
    },
    firstOpenCell() {
      return [...document.querySelectorAll('#cmpBody td[data-cell]')].find(td => S.cmp[td.dataset.cell] == null || S.cmpRes[td.dataset.cell] === false) || null;
    },
  };
  function updateButtonsThrottled() {
    const tb = $('#tTop'), want = !canPressTop();
    if (tb.disabled !== want) updateButtons();
  }
}
