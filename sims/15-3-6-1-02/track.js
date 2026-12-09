// ② 롤러코스터·하프파이프 — 트랙 위 운동에서 위치 에너지 ↔ 운동 에너지 전환, 두 컵 비유, 가장 큰 곳 표시
// 마찰이 없으면 속력 = √(2 × 9.8 × (출발 높이 − 높이)) (내부 계산, 화면에 식은 나오지 않음)
const G = 9.8;
const DT = 1 / 480;
const f1 = x => (Math.round((x + 1e-9) * 10) / 10).toFixed(1);

/* 트랙 모양 */
const COASTER_PTS = [[0, 30], [25, 0], [50, 18], [70, 4], [100, 36]];
function cosSeg(pts, x) {
  let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
  const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], u = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
  return { y: y0 + (y1 - y0) * (1 - Math.cos(Math.PI * u)) / 2, dy: (y1 - y0) * Math.PI / (2 * (x1 - x0)) * Math.sin(Math.PI * u) };
}
const TRACKS = {
  coaster: {
    x0: 0, x1: 100, yMax: 40, minH: 10, maxH: 30, stepH: 1, defH: 25, unit: 'm', cf: 0.12,
    y: x => cosSeg(COASTER_PTS, x).y, dy: x => cosSeg(COASTER_PTS, x).dy,
    startX: H => 25 * Math.acos(1 - (30 - H) / 15) / Math.PI,
    valleys: [{ x: 25, h: 0 }, { x: 70, h: 4 }],
  },
  pipe: {
    x0: 0, x1: 12, yMax: 4.5, minH: 0.5, maxH: 3.0, stepH: 0.1, defH: 2.0, unit: 'm', cf: 0.035,
    y: x => (x < 4 ? 3.5 * (1 - x / 4) ** 2 : x > 8 ? 3.5 * ((x - 8) / 4) ** 2 : 0),
    dy: x => (x < 4 ? -1.75 * (1 - x / 4) : x > 8 ? 1.75 * (x - 8) / 4 : 0),
    startX: H => 4 * (1 - Math.sqrt(H / 3.5)),
    rightX: H => 8 + 4 * Math.sqrt(H / 3.5),
    valleys: [{ x: 6, h: 0 }],
  },
};
/** 롤러코스터에서 높이 H로 되돌아오는 곳(마찰 없음) */
function coasterTurnX(H) {
  const solve = (xa, xb, ya, yb) => { const k = (H - ya) / (yb - ya); return xa + (xb - xa) * Math.acos(1 - 2 * k) / Math.PI; };
  return H < 18 ? solve(25, 50, 0, 18) : solve(70, 100, 4, 36);
}

export function createTrack(ctx) {
  const { app, sound, toast, mark, bubble, fitCanvas, $ } = ctx;
  const S = {
    track: 'coaster', startC: 25, startP: 2.0, startH: 25, predictH: null, friction: false, slow: false,
    runs: [], tool: null, markSolid: null, markDashed: null, markOk: null, markPassed: false,
    ranStart: false, coasterTurns: 0, pipeDone: false, fricDone: false,
  };
  const M = { state: 'ready', x: 0, vs: 0, Hm: 0, H0: 0, turns: [], nTurn: 0, lastTurnT: -1, t: 0, lo: 0, hi: 0, pass: false, logged: false, settle: null, prevP: 0, flow: 0, fric: false };
  let fbTimer = 0;
  let engine = null, rustleT = 0, geo = null, drag = null, lastBridgeT = 0;
  const cv = $('#rCv'), cupCv = $('#cupCv');
  const TR = () => TRACKS[S.track];
  const moving = () => M.state === 'run';

  function placeAtStart() {
    const T = TR();
    M.state = 'ready'; M.x = T.startX(S.startH); M.vs = 0; M.Hm = S.startH; M.H0 = S.startH;
    M.turns = []; M.nTurn = 0; M.t = 0; M.lastTurnT = -1; M.lo = M.hi = M.x; M.pass = false; M.logged = false; M.settle = null; M.flow = 0;
    stopEngine();
  }

  /* ─────────── 운동 ─────────── */
  function go() {
    if (app.locked) return;
    if (moving()) return;
    placeAtStart();
    M.state = 'run'; M.fric = S.friction;
    if (S.track === 'coaster') { S.ranStart = true; sound.vroom(); startEngine(); }
    else sound.swish(0.4);
    if (S.track === 'pipe' && S.predictH == null) bubble($('#rBubble'), '반대편에서 몇 m까지 올라갈지 <b>예상 높이</b> 손잡이로 먼저 정해 보세요.', 'warn', 3600);
    syncControls(); mark();
  }
  function stopRun() {
    if (app.locked) return;
    placeAtStart(); sound.softLow(); syncControls(); mark();
  }
  function startEngine() { stopEngine(); if (S.track === 'coaster' && moving() && !app.paused) engine = sound.engine(0.2); }
  function stopEngine() { if (engine) { engine.stop(); engine = null; } }

  function step(dt) {
    if (M.settle) {
      M.settle.k = Math.min(1, M.settle.k + dt / 0.6);
      const e = 1 - Math.pow(1 - M.settle.k, 3);
      M.x = M.settle.from + (M.settle.to - M.settle.from) * e;
      if (M.settle.k >= 1) M.settle = null;
      return;
    }
    if (!moving()) return;
    let rem = dt * (S.slow ? 0.25 : 1);
    while (rem > 1e-9 && moving()) { const d = Math.min(DT, rem); rem -= d; sub(d); }
    const sp = Math.abs(M.vs);
    if (engine) engine.set(Math.min(1, sp / 24));
    if (M.fric && S.track === 'coaster') { rustleT -= dt; if (rustleT <= 0 && sp > 2) { sound.rustle(); rustleT = 0.7; } }
    if (performance.now() - lastBridgeT > 200) { lastBridgeT = performance.now(); mark(); }
  }
  function sub(d) {
    const T = TR();
    M.t += d;
    const sl = T.dy(M.x), c = 1 / Math.sqrt(1 + sl * sl), sn = sl * c;
    let nv = M.vs - G * sn * d;
    let nx = Math.min(T.x1, Math.max(T.x0, M.x + nv * c * d));
    const nh = T.y(nx);
    let turned = false;
    if (nh >= M.Hm) {
      turned = Math.abs(M.vs) > 1e-9; nv = 0; nx = M.x;
    } else {
      if (M.fric) M.Hm = Math.max(nh, M.Hm - T.cf * Math.abs(nv) * d);
      const sp = Math.sqrt(Math.max(0, 2 * G * (M.Hm - nh)));
      const dir = nv !== 0 ? Math.sign(nv) : -Math.sign(sl);
      if (M.vs !== 0 && dir !== Math.sign(M.vs)) turned = true;
      nv = dir * sp;
    }
    M.x = nx; M.vs = nv;
    M.lo = Math.min(M.lo, M.x); M.hi = Math.max(M.hi, M.x);
    if (S.track === 'coaster' && M.x > 50) M.pass = true;
    if (turned && M.t - M.lastTurnT > 0.15) onTurn();
    // 언덕 꼭대기에서 멈춤(출발 높이 = 언덕 높이)
    if (S.track === 'coaster' && Math.abs(M.x - 50) < 1.2 && Math.abs(M.vs) < 0.12 && M.Hm >= 17.9) {
      M.state = 'stopped'; M.vs = 0; M.settle = { from: M.x, to: 50, k: 0 }; stopEngine();
      logRun({ passHill: null, turnH: 18 });
      bubble($('#rBubble'), '언덕 꼭대기에서 <b>속력 0</b>이 되어 멈췄어요.', '', 3600);
      sound.tock(); syncControls(); mark();
      return;
    }
    // 마찰: 가장 낮은 곳 근처에서 멈춤
    if (M.fric) {
      const v = T.valleys.reduce((a, b) => (Math.abs(b.x - M.x) < Math.abs(a.x - M.x) ? b : a));
      if (M.Hm - v.h < (S.track === 'coaster' ? 0.08 : 0.02)) {
        M.state = 'stopped'; M.vs = 0; stopEngine();
        if (S.track === 'coaster') M.settle = { from: M.x, to: v.x, k: 0 };
        bubble($('#rBubble'), '가장 낮은 곳 근처에서 멈췄어요. 두 컵의 합을 보세요.', '', 3600);
        sound.arrive(); syncControls(); mark();
      }
    }
  }
  function onTurn() {
    const T = TR();
    M.lastTurnT = M.t; M.nTurn++;
    const h = M.fric ? T.y(M.x) : M.H0;
    M.turns.push({ x: M.x, h }); if (M.turns.length > 2) M.turns.shift();
    sound.tock();
    if (S.track === 'coaster') S.coasterTurns++;
    if (M.fric && M.nTurn >= 2) S.fricDone = true;
    if (!M.logged) {
      if (S.track === 'coaster') logRun({ passHill: M.pass, turnH: h });
      else {
        logRun({ turnH: h });
        if (S.predictH != null) {
          sound.chime();
          bubble($('#rBubble'), `예상 <b>${f1(S.predictH)} m</b> / 실제 <b>${f1(h)} m</b>`, 'ok', 4800);
          if (!M.fric) S.pipeDone = true;
        }
      }
    }
    mark();
  }
  function logRun(o) {
    M.logged = true;
    S.runs.push({ track: S.track, startH: S.startH, passHill: S.track === 'coaster' ? o.passHill : undefined, predictH: S.track === 'pipe' ? S.predictH : undefined, turnH: Math.round(o.turnH * 10) / 10, friction: M.fric });
    while (S.runs.length > 12) S.runs.shift();
    renderLog();
  }
  function renderLog() {
    const el = $('#rLog');
    const list = S.runs.slice(-4).reverse();
    if (!list.length) { el.innerHTML = '<li class="muted">[출발]을 누르면 기록돼요.</li>'; return; }
    el.innerHTML = list.map(r => {
      const fr = r.friction ? '<em class="tg">마찰</em>' : '';
      if (r.track === 'coaster') {
        const hill = r.passHill === true ? '<b class="g">언덕 넘음</b>' : r.passHill === false ? '<b class="o">언덕 못 넘음</b>' : '<b>언덕 꼭대기에서 멈춤</b>';
        return `<li>🎢 출발 ${r.startH} m · ${hill} · 처음 되돌아온 높이 ${f1(r.turnH)} m ${fr}</li>`;
      }
      return `<li>🛹 출발 ${f1(r.startH)} m · 예상 ${r.predictH == null ? '안 정함' : f1(r.predictH) + ' m'} · 반대편 ${f1(r.turnH)} m ${fr}</li>`;
    }).join('');
  }

  /* ─────────── 조작 ─────────── */
  function setTrack(t) {
    if (app.locked || t === S.track) return;
    S.track = t; S.tool = null;
    S.startH = t === 'coaster' ? S.startC : S.startP;
    placeAtStart(); sound.whoosh(); syncControls(); mark();
  }
  function setStart(H, snd = true) {
    const T = TR();
    H = Math.round(H / T.stepH) * T.stepH;
    H = Math.min(T.maxH, Math.max(T.minH, +H.toFixed(1)));
    if (app.locked || moving() || H === S.startH) return;
    S.startH = H; if (S.track === 'coaster') S.startC = H; else S.startP = H;
    if (S.track === 'coaster' && S.markOk) S.markOk = null;
    placeAtStart();
    if (snd) sound.tick((H - T.minH) / (T.maxH - T.minH));
    syncControls(); mark();
  }
  function setPredict(P, snd = true) {
    P = Math.min(3.5, Math.max(0.5, Math.round(P * 10) / 10));
    if (app.locked || P === S.predictH) return;
    S.predictH = P;
    if (snd) sound.tick((P - 0.5) / 3);
    syncControls(); mark();
  }
  function toggleFric() {
    if (app.locked) return;
    S.friction = !S.friction; S.friction ? sound.on() : sound.off();
    if (moving()) placeAtStart();
    ctx.updateFricTag && ctx.updateFricTag();
    toast(S.friction ? '마찰 켬: 레일 및 공기와의 마찰이 있어요' : '마찰 끔: 레일 및 공기와의 마찰이 없어요', 1800);
    syncControls(); mark();
  }
  function toggleSlow() { if (app.locked) return; S.slow = !S.slow; S.slow ? sound.on() : sound.off(); syncControls(); mark(); }
  function pickTool(t) {
    if (app.locked) return;
    if (S.track !== 'coaster') { setTrack('coaster'); }
    S.tool = S.tool === t ? null : t; sound.click(); syncControls(); mark();
  }
  function placeMark(x) {
    if (S.tool === 'solid') { S.markSolid = Math.round(x * 10) / 10; S.markOk = S.markOk ? { ...S.markOk, solid: null } : null; }
    else if (S.tool === 'dash') { S.markDashed = Math.round(x * 10) / 10; S.markOk = S.markOk ? { ...S.markOk, dashed: null } : null; }
    sound.tap(); syncControls(); mark();
  }
  function checkMarks() {
    if (app.locked) return;
    const fb = $('#rMarkFb'); fb.hidden = false; clearTimeout(fbTimer); fbTimer = setTimeout(() => { fb.hidden = true; }, 6000);
    if (!S.ranStart) { fb.className = 'mfb warn'; fb.textContent = '먼저 열차를 출발시켜 어디까지 가는지 봐요.'; sound.soft(); return; }
    if (S.markSolid == null || S.markDashed == null) { fb.className = 'mfb warn'; fb.textContent = '실선과 점선을 모두 트랙에 꽂아요.'; sound.soft(); return; }
    const H = S.startC, T = TRACKS.coaster;
    const xs = T.startX(H), xt = coasterTurnX(H);
    const solid = S.markSolid >= xs - 1 && S.markSolid <= xt + 1 && Math.abs(T.y(S.markSolid) - H) <= 1.5;
    const dashed = Math.abs(S.markDashed - 25) <= 3;
    S.markOk = { solid, dashed };
    if (solid && dashed) { S.markPassed = true; fb.className = 'mfb good'; fb.textContent = '두 곳 모두 맞았어요! 높을수록 위치 에너지, 빠를수록 운동 에너지가 커요.'; sound.ding(); }
    else {
      fb.className = 'mfb warn';
      fb.textContent = !solid ? '실선을 다시 옮겨요 — 열차가 실제로 지나가는 구간 안에서, 높이 자를 보며 찾아요.' : '점선을 다시 옮겨요 — 열차가 가장 빠르게 지나가는 곳을 떠올려 봐요.';
      sound.soft();
    }
    syncControls(); mark();
  }

  function syncControls() {
    const T = TR();
    document.querySelectorAll('#rTrackSeg .btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === S.track));
    const r = $('#rStart');
    r.min = T.minH; r.max = T.maxH; r.step = T.stepH; r.value = S.startH;
    $('#rStartOut').textContent = S.track === 'coaster' ? `${S.startH} m` : `${f1(S.startH)} m`;
    paint(r);
    r.disabled = app.locked || moving();
    $('#rPredRow').hidden = S.track !== 'pipe';
    const p = $('#rPred'); p.value = S.predictH == null ? 3 : S.predictH; paint(p);
    $('#rPredOut').textContent = S.predictH == null ? '정하기 전' : `${f1(S.predictH)} m`;
    $('#rFric').setAttribute('aria-pressed', S.friction);
    $('#rSlow').setAttribute('aria-pressed', S.slow);
    $('#rGo').disabled = moving();
    $('#rSolid').setAttribute('aria-pressed', S.tool === 'solid');
    $('#rDash').setAttribute('aria-pressed', S.tool === 'dash');
    const chk = $('#rCheck'); chk.disabled = !S.ranStart; chk.title = S.ranStart ? '표시한 두 곳을 확인해요' : '롤러코스터를 한 번 출발시킨 뒤 확인할 수 있어요';
    $('#rMarkCard').hidden = S.track !== 'coaster';
    $('#rHintLine').textContent = S.track === 'coaster' ? (S.tool ? '이제 트랙을 눌러 표지를 꽂아요.' : '') : '초록 손잡이로 출발 높이, 노란 손잡이로 예상 높이를 정해요.';
    cv.classList.toggle('tool', !!S.tool && S.track === 'coaster');
  }
  function paint(input) { input.style.setProperty('--fill', `${((+input.value - +input.min) / (+input.max - +input.min)) * 100}%`); }

  /* ─────────── 그리기 ─────────── */
  function makeGeo(w, h) {
    const T = TR(), L = 52, R = 18, top = 34, bot = h - 30;
    if (S.track === 'coaster') {
      const sx = (w - L - R) / (T.x1 - T.x0), sy = (bot - top) / T.yMax;
      return { w, h, L, R, top, bot, X: x => L + (x - T.x0) * sx, Y: y => bot - y * sy, ix: px => T.x0 + (px - L) / sx, iy: py => (bot - py) / sy, sx, sy };
    }
    const span = 14, s = (w - L - R) / span, sy = (bot - top) / T.yMax;
    const ox = L + s;
    return { w, h, L, R, top, bot, X: x => ox + x * s, Y: y => bot - y * sy, ix: px => (px - ox) / s, iy: py => (bot - py) / sy, sx: s, sy };
  }
  function draw() {
    const { c, w, h } = fitCanvas(cv);
    const g = geo = makeGeo(w, h), T = TR(), low = app.quality === 'low';
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#cfe8ff'); sky.addColorStop(1, '#f3f9ff');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = '#cfe2bf'; c.fillRect(0, g.bot, w, h - g.bot);
    c.fillStyle = '#b6d19f'; c.fillRect(0, g.bot, w, 2);
    // 높이 자
    const stepTick = S.track === 'coaster' ? 2 : 0.5, labEvery = S.track === 'coaster' ? 10 : 1;
    c.strokeStyle = '#5b6b7c'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(g.L - 8, g.Y(0)); c.lineTo(g.L - 8, g.Y(T.yMax)); c.stroke();
    c.font = '600 12px Pretendard, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#3d4b5a';
    for (let v = 0; v <= T.yMax + 1e-9; v += stepTick) {
      const y = g.Y(v), big = Math.abs(v / labEvery - Math.round(v / labEvery)) < 1e-6;
      c.beginPath(); c.moveTo(g.L - 8, y); c.lineTo(g.L - 8 + (big ? 9 : 5), y); c.stroke();
      if (big) { c.fillText(String(+v.toFixed(1)), g.L - 12, y); c.strokeStyle = 'rgba(91,107,124,.12)'; c.beginPath(); c.moveTo(g.L, y); c.lineTo(w - 6, y); c.stroke(); c.strokeStyle = '#5b6b7c'; }
    }
    c.textAlign = 'left'; c.fillText('높이(m)', 6, 11);
    // 출발 높이선(역학적 에너지 높이)
    const yH = g.Y(S.startH);
    c.setLineDash([6, 6]); c.strokeStyle = 'rgba(107,63,179,.55)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(g.L, yH); c.lineTo(w - 8, yH); c.stroke(); c.setLineDash([]);
    tag(c, '출발 높이', w * 0.5, yH - 12, 'center', 'rgba(244,238,255,.95)', '#5a2fa0');
    if (M.fric && (moving() || M.state === 'stopped') && M.Hm < M.H0 - 0.05) {
      const yM = g.Y(M.Hm);
      c.setLineDash([3, 4]); c.strokeStyle = 'rgba(110,120,130,.8)'; c.beginPath(); c.moveTo(g.L, yM); c.lineTo(w - 8, yM); c.stroke(); c.setLineDash([]);
    }
    // 지지대
    const N = 140, pts = [];
    for (let i = 0; i <= N; i++) { const x = T.x0 + (T.x1 - T.x0) * i / N; pts.push([g.X(x), g.Y(T.y(x))]); }
    if (S.track === 'coaster') {
      c.strokeStyle = low ? '#b9c3cc' : '#a9b4bf'; c.lineWidth = 1.5;
      for (let x = 2; x < 100; x += 4) { const px = g.X(x), py = g.Y(T.y(x)); if (g.bot - py > 4) { c.beginPath(); c.moveTo(px, py + 4); c.lineTo(px, g.bot); c.stroke(); } }
      if (!low) {
        c.strokeStyle = 'rgba(150,162,174,.55)'; c.lineWidth = 1;
        for (let x = 2; x < 96; x += 4) { const a = [g.X(x), g.Y(T.y(x))], b = [g.X(x + 4), g.bot]; if (g.bot - a[1] > 10) { c.beginPath(); c.moveTo(a[0], a[1] + 4); c.lineTo(b[0], b[1]); c.stroke(); } }
      }
    } else {
      c.fillStyle = '#e6d3b3';
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); pts.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(pts[N][0], g.bot); c.lineTo(pts[0][0], g.bot); c.closePath(); c.fill();
      c.fillStyle = '#d4bb92'; c.fillRect(pts[0][0] - 10, pts[0][1], 10, g.bot - pts[0][1]); c.fillRect(pts[N][0], pts[N][1], 10, g.bot - pts[N][1]);
    }
    // 레일
    c.lineJoin = 'round';
    c.strokeStyle = S.track === 'coaster' ? '#b3342a' : '#8a6a3c'; c.lineWidth = S.track === 'coaster' ? 6 : 5;
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    if (S.track === 'coaster') { c.strokeStyle = '#f2d0c8'; c.lineWidth = 1.5; c.stroke(); }
    // 지나온 자리
    if (M.hi > M.lo && M.state !== 'ready') {
      c.strokeStyle = 'rgba(255,190,40,.85)'; c.lineWidth = 3;
      c.beginPath(); for (let i = 0; i <= 60; i++) { const x = M.lo + (M.hi - M.lo) * i / 60; const p = [g.X(x), g.Y(T.y(x)) - 6]; i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke();
    }
    // 주요 높이 이름
    if (S.track === 'coaster') { tag(c, '언덕 18 m', g.X(50), g.Y(18) - 24, 'center', 'rgba(255,255,255,.92)', '#3d4b5a'); }
    else { tag(c, '벽 끝 3.5 m', g.X(12), g.Y(3.5) - 18, 'right', 'rgba(255,255,255,.92)', '#3d4b5a'); }
    // 지점 표시
    if (S.track === 'coaster') {
      if (S.markSolid != null) markLine(c, g, S.markSolid, false, S.markOk ? S.markOk.solid : null);
      if (S.markDashed != null) markLine(c, g, S.markDashed, true, S.markOk ? S.markOk.dashed : null);
    }
    // 예상 높이(하프파이프)
    if (S.track === 'pipe') {
      const P = S.predictH == null ? 3 : S.predictH, px = g.X(T.rightX(Math.min(3.5, P))), py = g.Y(P);
      c.setLineDash([6, 5]); c.strokeStyle = '#e3a400'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(g.X(7), py); c.lineTo(g.X(13), py); c.stroke(); c.setLineDash([]);
      handle(c, g.X(12.6), py, '#ffd24d', '#b07b00', drag && drag.kind === 'pred');
      tag(c, S.predictH == null ? '예상 높이를 끌어 정해요' : `예상 ${f1(P)} m`, g.X(12.6) - 20, py - 16, 'right', '#fff7d6', '#7a5600');
      void px;
    }
    // 되돌아오는 곳(속력 0)
    for (const tn of M.turns) {
      const px = g.X(tn.x), py = g.Y(T.y(tn.x));
      c.fillStyle = '#1f4f9a'; c.beginPath(); c.arc(px, py, 4, 0, Math.PI * 2); c.fill();
      tag(c, `속력 0 · ${f1(tn.h)} m`, px, py - 40, 'center', '#eef5ff', '#1f4f9a');
    }
    // 차·사람
    if (S.track === 'coaster') drawTrain(c, g, T); else drawSkater(c, g, T);
    // 출발 손잡이
    if (M.state === 'ready') {
      const sx = g.X(T.startX(S.startH));
      handle(c, sx - (S.track === 'coaster' ? 26 : 22), yH, '#5cc77a', '#24803f', drag && drag.kind === 'start');
      tag(c, `출발 ${S.track === 'coaster' ? S.startH : f1(S.startH)} m`, sx - (S.track === 'coaster' ? 44 : 40), yH, 'right', '#eaf8ee', '#1e6b37');
    }
    drawCups();
    updateNow();
  }
  function markLine(c, g, x, dashed, ok) {
    const T = TR(), px = g.X(x), py = g.Y(T.y(x));
    const col = ok === true ? '#1f9a52' : ok === false ? '#e07b1f' : '#25313e';
    c.strokeStyle = col; c.lineWidth = 3.2; if (dashed) c.setLineDash([6, 5]);
    c.beginPath(); c.moveTo(px, py - 34); c.lineTo(px, py + 22); c.stroke(); c.setLineDash([]);
    tag(c, dashed ? '점선' : '실선', px, py + 34, 'center', ok === true ? '#e6f6ec' : ok === false ? '#fff1e4' : '#fff', col);
  }
  function handle(c, x, y, fill, stroke, active) {
    c.fillStyle = fill; c.strokeStyle = stroke; c.lineWidth = active ? 3 : 2;
    c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = stroke; c.font = '800 14px Pretendard, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⇕', x, y + 1);
  }
  function drawTrain(c, g, T) {
    for (const [off, col] of [[0, '#e8452f'], [-4.2, '#f2b51d']]) {
      const x = Math.max(T.x0, Math.min(T.x1, M.x + off * (M.vs < 0 ? -1 : 1) * (M.state === 'ready' ? 1 : 1)));
      const px = g.X(x), py = g.Y(T.y(x)), ang = Math.atan2(-T.dy(x) * g.sy, g.sx);
      c.save(); c.translate(px, py); c.rotate(ang);
      c.fillStyle = col; c.strokeStyle = '#5a1c12'; c.lineWidth = 1.5;
      rr(c, -14, -20, 28, 15, 5); c.fill(); c.stroke();
      c.fillStyle = '#2c3440'; c.beginPath(); c.arc(-8, -4, 3.5, 0, Math.PI * 2); c.arc(8, -4, 3.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe3b8'; c.beginPath(); c.arc(-3, -23, 4, 0, Math.PI * 2); c.arc(6, -23, 4, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
  function drawSkater(c, g, T) {
    const x = M.x, px = g.X(x), py = g.Y(T.y(x)), ang = Math.atan2(-T.dy(x) * g.sy, g.sx);
    c.save(); c.translate(px, py); c.rotate(ang);
    c.strokeStyle = '#3b2a1a'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-15, -4); c.lineTo(15, -4); c.stroke();
    c.fillStyle = '#2c3440'; c.beginPath(); c.arc(-9, -1, 3, 0, Math.PI * 2); c.arc(9, -1, 3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2f5d9e'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-6, -6); c.lineTo(-2, -20); c.lineTo(6, -6); c.stroke();
    c.strokeStyle = '#e8452f'; c.lineWidth = 6; c.beginPath(); c.moveTo(-2, -20); c.lineTo(0, -36); c.stroke();
    c.strokeStyle = '#e8452f'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -32); c.lineTo(-12, -26); c.moveTo(0, -32); c.lineTo(12, -28); c.stroke();
    c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(1, -43, 6, 0, Math.PI * 2); c.fill();
    c.lineCap = 'butt';
    c.restore();
  }
  function tag(c, t, x, y, align, bg, fg) {
    c.font = '700 12.5px Pretendard, sans-serif';
    const tw = c.measureText(t).width + 12, bx = align === 'right' ? x - tw : align === 'center' ? x - tw / 2 : x;
    c.fillStyle = bg; c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1;
    rr(c, bx, y - 10, tw, 20, 6); c.fill(); c.stroke();
    c.fillStyle = fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, bx + 6, y + 0.5);
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* 두 컵 */
  let cupT = performance.now(), flowPh = 0;
  function pct() {
    const T = TR(), H0 = M.H0 || S.startH, h = T.y(M.x);
    const mech = M.fric || M.state === 'stopped' ? Math.max(0, Math.min(100, (M.Hm / H0) * 100)) : 100;
    const P = Math.max(0, Math.min(mech, (h / H0) * 100));
    return { P, K: Math.max(0, mech - P), mech };
  }
  function drawCups() {
    const { c, w, h } = fitCanvas(cupCv);
    c.clearRect(0, 0, w, h);
    const now = performance.now(), dt = Math.min(0.1, (now - cupT) / 1000); cupT = now;
    const { P, K, mech } = pct();
    const dP = (P - M.prevP) / Math.max(dt, 1e-3); M.prevP = P;
    M.flow += ((moving() ? Math.max(-1, Math.min(1, dP / 40)) : 0) - M.flow) * (1 - Math.exp(-8 * dt));
    if (!app.paused) flowPh += dt * 60;
    const cw = Math.min(120, w * 0.25), ch = Math.max(40, Math.min(h - 74, 190)), top = 26, bot = top + ch;
    const cx = [w * 0.27, w * 0.73];
    const cupPath = (x) => { c.beginPath(); c.moveTo(x - cw / 2, top); c.lineTo(x - cw * 0.4, bot); c.lineTo(x + cw * 0.4, bot); c.lineTo(x + cw / 2, top); };
    const fill = (x, p, col) => {
      const ly = bot - (p / 100) * ch;
      c.save(); cupPath(x); c.closePath(); c.clip();
      c.fillStyle = col; c.fillRect(x - cw, ly, cw * 2, bot - ly + 2);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - cw, ly, cw * 2, 3);
      c.restore();
    };
    fill(cx[0], P, '#3fae5a'); fill(cx[1], K, '#f08a24');
    c.strokeStyle = '#6e7c8a'; c.lineWidth = 2.5;
    cupPath(cx[0]); c.stroke(); cupPath(cx[1]); c.stroke();
    c.font = '800 13px Pretendard, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
    c.fillStyle = '#227a3a'; c.fillText('위치 에너지 컵', cx[0], top - 5);
    c.fillStyle = '#b45d0c'; c.fillText('운동 에너지 컵', cx[1], top - 5);
    c.font = '800 15px Pretendard, sans-serif'; c.textBaseline = 'middle';
    c.fillStyle = '#227a3a'; c.fillText(`${Math.round(P)} %`, cx[0] - cw / 2 - 24, bot - ch / 2);
    c.fillStyle = '#b45d0c'; c.fillText(`${Math.round(K)} %`, cx[1] + cw / 2 + 24, bot - ch / 2);
    // 흐르는 줄기
    const f = M.flow;
    if (Math.abs(f) > 0.08) {
      const from = f < 0 ? cx[0] : cx[1], to = f < 0 ? cx[1] : cx[0], dir = Math.sign(to - from);
      const x1 = from + dir * cw * 0.45, x2 = to - dir * cw * 0.45, y1 = top + 6, ymid = top - 2;
      c.strokeStyle = f < 0 ? 'rgba(63,174,90,.85)' : 'rgba(240,138,36,.85)'; c.lineWidth = 3 + Math.abs(f) * 4; c.lineCap = 'round';
      c.setLineDash([8, 7]); c.lineDashOffset = -flowPh * dir;
      c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, ymid - 26, x2, y1 + 4); c.stroke();
      c.setLineDash([]); c.lineCap = 'butt';
    }
    const sub = $('#cupSub');
    const txt = Math.abs(f) > 0.08 ? (f < 0 ? '위치 에너지 → 운동 에너지 전환 중' : '운동 에너지 → 위치 에너지 전환 중') : '역학적 에너지 = 두 컵의 합';
    if (sub.textContent !== txt) sub.textContent = txt;
    sub.classList.toggle('flow', Math.abs(f) > 0.08);
    // 역학적 에너지 막대
    const by = h - 24, bx = 14, bw = w - 28;
    c.fillStyle = '#efeaf8'; c.fillRect(bx, by, bw, 16);
    c.fillStyle = '#3fae5a'; c.fillRect(bx, by, bw * P / 100, 16);
    c.fillStyle = '#f08a24'; c.fillRect(bx + bw * P / 100, by, bw * K / 100, 16);
    if (mech < 99.5) {
      c.fillStyle = 'rgba(140,150,160,.35)'; c.fillRect(bx + bw * mech / 100, by, bw * (1 - mech / 100), 16);
      c.strokeStyle = 'rgba(110,120,130,.6)'; c.lineWidth = 1;
      c.save(); c.beginPath(); c.rect(bx + bw * mech / 100, by, bw * (1 - mech / 100), 16); c.clip();
      for (let k = bx; k < bx + bw + 20; k += 7) { c.beginPath(); c.moveTo(k, by + 16); c.lineTo(k + 12, by); c.stroke(); }
      c.restore();
    }
    c.strokeStyle = '#6b3fb3'; c.lineWidth = 2; c.strokeRect(bx, by, bw * mech / 100, 16);
    c.font = '700 12.5px Pretendard, sans-serif'; c.textBaseline = 'bottom'; c.textAlign = 'left'; c.fillStyle = '#5a2fa0';
    c.fillText(`역학적 에너지 ${Math.round(mech)} %`, bx, by - 3);
    if (mech < 99.5) { c.textAlign = 'right'; c.fillStyle = '#5d6876'; c.fillText(`마찰로 줄어든 에너지 ${Math.round(100 - mech)} %`, bx + bw, by - 3); }
  }
  function updateNow() {
    const T = TR(), h = T.y(M.x), sp = Math.abs(M.vs);
    const st = M.state === 'ready' ? '출발 전' : M.state === 'stopped' ? '멈춤' : sp < 0.05 ? '멈춤(속력 0)' : (T.dy(M.x) * M.vs < 0 ? '내려가는 중' : Math.abs(T.dy(M.x)) < 1e-3 ? '평평한 곳' : '올라가는 중');
    setTxt('#rH', `${f1(Math.max(0, h))} m`); setTxt('#rV', `${f1(sp)} m/s`); setTxt('#rState', st);
  }
  function setTxt(sel, t) { const e = $(sel); if (e.textContent !== t) e.textContent = t; }

  /* ─────────── 포인터 ─────────── */
  function local(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function startHandleXY() { const T = TR(); return { x: geo.X(T.startX(S.startH)) - (S.track === 'coaster' ? 26 : 22), y: geo.Y(S.startH) }; }
  function predHandleXY() { const P = S.predictH == null ? 3 : S.predictH; return { x: geo.X(12.6), y: geo.Y(P) }; }
  function onDown(e) {
    if (app.locked || !geo) return;
    const p = local(e);
    if (M.state === 'ready') {
      const s = startHandleXY();
      if (Math.hypot(p.x - s.x, p.y - s.y) < 26) { drag = { kind: 'start' }; cv.setPointerCapture(e.pointerId); sound.click(); e.preventDefault(); return; }
    }
    if (S.track === 'pipe') {
      const q = predHandleXY();
      if (Math.hypot(p.x - q.x, p.y - q.y) < 26 || (Math.abs(p.y - q.y) < 12 && p.x > geo.X(8))) { drag = { kind: 'pred' }; cv.setPointerCapture(e.pointerId); sound.click(); e.preventDefault(); setPredict(geo.iy(p.y)); return; }
    }
    if (S.tool && S.track === 'coaster') {
      const T = TR(), x = Math.min(T.x1, Math.max(T.x0, geo.ix(p.x)));
      if (Math.abs(geo.Y(T.y(x)) - p.y) < 60) { placeMark(x); e.preventDefault(); }
      else { bubble($('#rBubble'), '트랙(빨간 레일) 가까이를 눌러요.', 'warn', 2000); sound.soft(); }
    }
  }
  function onMove(e) {
    if (!geo) return;
    const p = local(e);
    if (!drag) {
      let cur = S.tool && S.track === 'coaster' ? 'crosshair' : 'default';
      if (M.state === 'ready') { const s = startHandleXY(); if (Math.hypot(p.x - s.x, p.y - s.y) < 26) cur = 'ns-resize'; }
      if (S.track === 'pipe') { const q = predHandleXY(); if (Math.hypot(p.x - q.x, p.y - q.y) < 26) cur = 'ns-resize'; }
      cv.style.cursor = cur; return;
    }
    if (drag.kind === 'start') setStart(geo.iy(p.y));
    else setPredict(geo.iy(p.y));
  }
  function onUp() { if (drag) { drag = null; mark(); } }

  /* ─────────── 모듈 API ─────────── */
  return {
    S,
    init() {
      document.querySelectorAll('#rTrackSeg .btn').forEach(b => b.addEventListener('click', () => setTrack(b.dataset.t)));
      $('#rGo').addEventListener('click', go);
      $('#rStop').addEventListener('click', stopRun);
      $('#rStart').addEventListener('input', e => setStart(+e.target.value));
      $('#rPred').addEventListener('input', e => setPredict(+e.target.value));
      $('#rFric').addEventListener('click', toggleFric);
      $('#rSlow').addEventListener('click', toggleSlow);
      $('#rSolid').addEventListener('click', () => pickTool('solid'));
      $('#rDash').addEventListener('click', () => pickTool('dash'));
      $('#rCheck').addEventListener('click', checkMarks);
      cv.addEventListener('pointerdown', onDown);
      cv.addEventListener('pointermove', onMove);
      cv.addEventListener('pointerup', onUp);
      cv.addEventListener('pointercancel', onUp);
      S.startH = S.track === 'coaster' ? S.startC : S.startP;
      placeAtStart(); syncControls(); renderLog();
    },
    onShow() { syncControls(); if (moving()) startEngine(); },
    onHide() { stopEngine(); },
    onPause(p) { if (p) stopEngine(); else if (moving() && ctx.app.tab === 'track') startEngine(); },
    onMute() {},
    onLock() { drag = null; stopEngine(); },
    step,
    draw,
    reset() { placeAtStart(); S.tool = null; $('#rBubble').hidden = true; $('#rMarkFb').hidden = true; syncControls(); },
    snapshot() {
      const { track, startC, startP, predictH, friction, slow, runs, markSolid, markDashed, markOk, markPassed, ranStart, coasterTurns, pipeDone, fricDone } = S;
      return { track, startC, startP, predictH, friction, slow, runs, markSolid, markDashed, markOk, markPassed, ranStart, coasterTurns, pipeDone, fricDone };
    },
    restore(d) {
      if (!d) return;
      for (const k of Object.keys(d)) if (k in S) S[k] = d[k];
      if (!TRACKS[S.track]) S.track = 'coaster';
      S.startC = Math.min(30, Math.max(10, Math.round(+S.startC || 25)));
      S.startP = Math.min(3, Math.max(0.5, Math.round((+S.startP || 2) * 10) / 10));
      if (!Array.isArray(S.runs)) S.runs = [];
    },
    bridge() {
      const T = TR(), last = M.turns[M.turns.length - 1];
      return {
        track: S.track, startH: S.startH, predictH: S.predictH, friction: S.friction,
        carH: Math.round(Math.max(0, T.y(M.x)) * 10) / 10, carV: Math.round(Math.abs(M.vs) * 10) / 10,
        turnH: last ? Math.round(last.h * 10) / 10 : null,
        runs: S.runs.slice(-8), markSolid: S.markSolid, markDashed: S.markDashed, markOk: S.markOk,
      };
    },
    // 힌트·미션용
    moving,
    hillBoth() { const r = S.runs.filter(x => x.track === 'coaster' && !x.friction); return r.some(x => x.passHill === true) && r.some(x => x.passHill === false); },
    hillNeed() { const r = S.runs.filter(x => x.track === 'coaster' && !x.friction); return r.some(x => x.passHill === true) ? '낮게' : '높게'; },
    handlePoint(dy = 0) { if (!geo) return null; const s = startHandleXY(), r = cv.getBoundingClientRect(); return { x: r.left + s.x, y: r.top + Math.max(20, Math.min(geo.bot, s.y + dy)) }; },
    trackPoint(x) { if (!geo) return null; const T = TR(), r = cv.getBoundingClientRect(); return { x: r.left + geo.X(x), y: r.top + geo.Y(T.y(x)) }; },
    predPoint(dy = 0) { if (!geo) return null; const s = predHandleXY(), r = cv.getBoundingClientRect(); return { x: r.left + s.x, y: r.top + Math.max(20, s.y + dy) }; },
  };
}
