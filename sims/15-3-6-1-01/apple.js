// ③ 사과 낙하 — 그림 Ⅵ-2: 자유 낙하하는 사과의 위치 에너지·운동 에너지·역학적 에너지 막대그래프
// 공기 저항 없음: v₁ = √(2 × 9.8 × (h − h₁)) (식은 화면에 쓰지 않음)
// 공기 저항 있음(비교): dv/dt = 9.8 − k·v 를 작은 시간 간격으로 계산해 그림만 그림(숫자는 숨김)
const G = 9.8, K_AIR = 0.55;
const GROUND = 478, PXM = 41.5;                  // 땅 y, 1 m = 41.5 px (0~10 m)
const yM = m => GROUND - m * PXM;
const AX = 404, R = 13;                          // 사과가 떨어지는 x, 사과 반지름(그림)
const DEF = { h: 5, m: 0.2 };

export function createApple(ctx) {
  const { app, sfx, mark, bubble, svgPt } = ctx;
  const $ = s => document.querySelector(s);
  const S = { h: DEF.h, m: DEF.m, air: false, speed: 0.25, d: 0, v: 0, mode: 'top', aPaused: false,
    hitNoAir: false, hitChanged: false, hitAir: false, midOk: false };
  let svg, bars, drag = null, trail = [], trailT = 0, airTab = null, groundT = 0;

  const h1 = () => Math.max(0, S.h - S.d);
  const em0 = () => G * S.m * S.h;
  const ep = () => G * S.m * h1();
  const ek = () => 0.5 * S.m * S.v * S.v;
  const atTop = () => S.d < 1e-4;
  const atGround = () => S.h - S.d < 1e-4;

  /** 공기 저항이 있을 때 떨어진 거리 → 속력 표(끌기용) */
  function airTable() {
    if (airTab && airTab.h === S.h) return airTab;
    const pts = [[0, 0]]; let d = 0, v = 0; const dt = 0.002;
    while (d < S.h) { v += (G - K_AIR * v) * dt; d += v * dt; pts.push([Math.min(d, S.h), v]); }
    airTab = { h: S.h, pts }; return airTab;
  }
  function vAt(d) {
    if (!S.air) return Math.sqrt(2 * G * Math.max(0, d));
    const p = airTable().pts;
    let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (p[mid][0] < d) lo = mid; else hi = mid; }
    const a = p[lo], b = p[hi], t = b[0] > a[0] ? (d - a[0]) / (b[0] - a[0]) : 0;
    return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, t));
  }

  /* ───────── 그림 ───────── */
  function staticSvg() {
    let sc = '';
    for (let m = 0; m <= 10; m++) {
      const y = yM(m);
      sc += `<line x1="52" x2="66" y1="${y}" y2="${y}" stroke="#5a4a2c" stroke-width="1.4"/><text x="46" y="${y + 5}" class="rnum" text-anchor="end">${m}</text>`;
      if (m < 10) sc += `<line x1="58" x2="66" y1="${y - PXM / 2}" y2="${y - PXM / 2}" stroke="#5a4a2c" stroke-width=".8"/>`;
    }
    return `
    <defs>
      <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#bfe0f8"/><stop offset="1" stop-color="#f2f9ff"/></linearGradient>
      <linearGradient id="grass" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8fd06a"/><stop offset="1" stop-color="#5fa646"/></linearGradient>
      <linearGradient id="trunk" x1="0" x2="1"><stop offset="0" stop-color="#7a5232"/><stop offset=".5" stop-color="#a5754b"/><stop offset="1" stop-color="#6b452a"/></linearGradient>
      <radialGradient id="leaf" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#7fcf6a"/><stop offset="1" stop-color="#3f8f3c"/></radialGradient>
      <radialGradient id="appleG2" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#ff8a7a"/><stop offset=".55" stop-color="#e2352b"/><stop offset="1" stop-color="#a51d18"/></radialGradient>
      <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#eef0f3"/><line x1="0" y1="0" x2="0" y2="7" stroke="#9aa3ae" stroke-width="3"/></pattern>
      <filter id="ash" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-opacity=".28"/></filter>
    </defs>
    <rect x="0" y="0" width="600" height="${GROUND}" fill="url(#sky)"/>
    <g class="cloud" opacity=".9"><ellipse cx="510" cy="70" rx="44" ry="15" fill="#fff"/><ellipse cx="490" cy="60" rx="24" ry="14" fill="#fff"/><ellipse cx="160" cy="44" rx="34" ry="11" fill="#fff"/></g>
    <rect x="0" y="${GROUND}" width="600" height="${520 - GROUND}" fill="url(#grass)"/>
    <line x1="0" x2="600" y1="${GROUND}" y2="${GROUND}" stroke="#4e8a3a" stroke-width="2"/>
    <text x="586" y="${GROUND + 28}" class="lbl sm" text-anchor="end">땅 (기준면, 높이 0 m)</text>
    <!-- 높이 눈금 -->
        <line x1="66" x2="66" y1="${yM(10)}" y2="${GROUND}" stroke="#5a4a2c" stroke-width="1.6"/>
    ${sc}
    <text x="40" y="${yM(10) - 14}" class="lbl sm" text-anchor="middle">(m)</text>
    <!-- 나무 -->
    <g id="treeG" filter="url(#ash)">
      <path d="M232 ${GROUND} C236 ${yM(4)} 234 ${yM(7)} 240 ${yM(9)} L262 ${yM(9)} C266 ${yM(7)} 264 ${yM(4)} 270 ${GROUND} Z" fill="url(#trunk)"/>
      <g class="canopy">
        <circle cx="250" cy="${yM(9.2)}" r="74" fill="url(#leaf)"/><circle cx="190" cy="${yM(8.4)}" r="52" fill="url(#leaf)"/>
        <circle cx="310" cy="${yM(8.5)}" r="56" fill="url(#leaf)"/><circle cx="250" cy="${yM(7.9)}" r="50" fill="url(#leaf)"/>
      </g>
    </g>
    <g id="branchG"></g>
    <g id="guideG"></g>
    <g id="trailG"></g>
    <g id="appleWrap" tabindex="0" role="slider" aria-label="사과 높이 (위아래 화살표로 옮겨요)" aria-valuemin="0" aria-valuemax="10" class="apple">
      <circle id="appleHit" r="26" fill="transparent"/>
      <g id="appleBody" filter="url(#ash)">
        <path d="M0 -12 C-7 -17 -15 -12 -14 -2 C-13 9 -6 14 0 11 C6 14 13 9 14 -2 C15 -12 7 -17 0 -12 Z" fill="url(#appleG2)" stroke="#8d1a15" stroke-width=".8"/>
        <path d="M0 -12 C0 -16 1 -19 3 -21" stroke="#6b452a" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M2 -17 C8 -22 13 -19 13 -16 C8 -14 5 -15 2 -17 Z" fill="#5fae45"/>
        <ellipse cx="-6" cy="-5" rx="3" ry="5" fill="#fff" opacity=".35"/>
      </g>
    </g>
    <g id="vLabel"></g>`;
  }

  function renderBranch() {
    const y = yM(S.h) - 2 * R - 2;
    const by = Math.min(yM(S.h) + 18, GROUND - 40);
    $('#branchG').innerHTML = `
      <path d="M258 ${by + 6} C300 ${by - 4} 360 ${y - 10} ${AX + 22} ${y - 18}" stroke="#7a5232" stroke-width="9" fill="none" stroke-linecap="round"/>
      <g fill="url(#leaf)"><ellipse cx="${AX + 30}" cy="${y - 24}" rx="22" ry="12"/><ellipse cx="${AX + 6}" cy="${y - 26}" rx="16" ry="10"/><ellipse cx="${AX + 46}" cy="${y - 12}" rx="14" ry="9"/></g>
      <line x1="${AX + 2}" x2="${AX + 2}" y1="${y - 18}" y2="${y + 2}" stroke="#6b452a" stroke-width="2"/>`;
  }

  function renderGuides() {
    const yt = yM(S.h), y1 = yM(h1());
    let g = `<line x1="${AX - 40}" x2="566" y1="${yt}" y2="${yt}" stroke="#2f6fb3" stroke-width="1.5" stroke-dasharray="6 4"/>`;
    g += `<g class="arrowH"><line x1="520" x2="520" y1="${GROUND - 2}" y2="${yt + 2}" stroke="#2f6fb3" stroke-width="2"/>
      <path d="M514 ${yt + 10} L520 ${yt} L526 ${yt + 10}" fill="#2f6fb3"/><path d="M514 ${GROUND - 10} L520 ${GROUND} L526 ${GROUND - 10}" fill="#2f6fb3"/>
      <rect x="527" y="${(yt + GROUND) / 2 - 12}" width="66" height="22" rx="6" fill="#fff" stroke="#2f6fb3"/>
      <text x="560" y="${(yt + GROUND) / 2 + 4}" class="tagd" text-anchor="middle">h ${S.h.toFixed(1)} m</text></g>`;
    if (!atTop() && !atGround()) {
      g += `<line x1="${AX + 18}" x2="476" y1="${y1}" y2="${y1}" stroke="#d9761f" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="470" x2="470" y1="${GROUND - 2}" y2="${y1 + 2}" stroke="#d9761f" stroke-width="2"/>
      <path d="M464 ${y1 + 10} L470 ${y1} L476 ${y1 + 10}" fill="#d9761f"/><path d="M464 ${GROUND - 10} L470 ${GROUND} L476 ${GROUND - 10}" fill="#d9761f"/>
      <rect x="436" y="${Math.min(GROUND - 30, (y1 + GROUND) / 2 - 12)}" width="68" height="22" rx="6" fill="#fff" stroke="#d9761f"/>
      <text x="470" y="${Math.min(GROUND - 30, (y1 + GROUND) / 2 - 12) + 16}" class="tago" text-anchor="middle">h₁ ${h1().toFixed(2)} m</text>`;
    }
    $('#guideG').innerHTML = g;
  }

  function renderApple() {
    const y = yM(h1()) - R;
    $('#appleWrap').setAttribute('transform', `translate(${AX},${y.toFixed(1)})`);
    $('#appleWrap').setAttribute('aria-valuenow', h1().toFixed(2));
    $('#appleWrap').setAttribute('aria-valuetext', `높이 ${h1().toFixed(2)} m`);
    $('#appleWrap').classList.toggle('lift', !!drag);
    // 속력 표시
    const vt = atTop() ? '정지 (속력 0)' : S.air ? '속력 —' : `v₁ ${S.v.toFixed(2)} m/s`;
    const lx = AX - 26, ly = Math.max(24, y + 5);
    $('#vLabel').innerHTML = `<rect x="${lx - 122}" y="${ly - 16}" width="118" height="24" rx="7" fill="rgba(255,255,255,.92)" stroke="#c9d3de"/><text x="${lx - 63}" y="${ly + 1}" class="vt" text-anchor="middle">${vt}</text>`;
    $('#trailG').innerHTML = app.quality === 'low' ? '' : trail.map((t, i) => `<circle cx="${AX}" cy="${(yM(t) - R).toFixed(1)}" r="11" fill="#e2352b" opacity="${(0.1 + 0.2 * (i + 1) / trail.length).toFixed(2)}"/>`).join('');
    renderGuides();
    renderBars();
    renderCards();
  }

  /* ───────── 막대그래프 ───────── */
  function barsSvg() {
    return `
      <line x1="44" x2="44" y1="24" y2="232" stroke="#7d8a97"/><line x1="44" x2="372" y1="232" y2="232" stroke="#7d8a97"/>
      <text x="40" y="236" class="ax" text-anchor="end">0</text><text id="bMax" x="40" y="28" class="ax" text-anchor="end"></text>
      <text x="50" y="18" class="ax">(J)</text>
      <rect id="bP" x="62" width="78" fill="#7cc4ef"/>
      <rect id="bK" x="174" width="78" fill="#f6b98a"/>
      <rect id="bGap" x="286" width="78" fill="url(#hatch)"/>
      <rect id="bMP" x="286" width="78" fill="#7cc4ef"/>
      <rect id="bMK" x="286" width="78" fill="#f6b98a"/>
      <rect id="bMO" x="286" width="78" fill="none" stroke="#3c4a58" stroke-width="1.4" stroke-dasharray="5 3"/>
      <line id="bLine" x1="50" x2="372" stroke="#1d4f7a" stroke-width="1.6" stroke-dasharray="7 4"/>
      <text id="bLineT" x="376" class="ax b"><tspan x="376" dy="0">처음</tspan><tspan x="376" dy="16">역학적 에너지</tspan></text>
      <text x="157" y="140" class="op" text-anchor="middle">+</text><text x="269" y="140" class="op" text-anchor="middle">=</text>
      <text id="vP" x="101" class="bv" text-anchor="middle"></text><text id="vK" x="213" class="bv" text-anchor="middle"></text><text id="vM" x="325" class="bv" text-anchor="middle"></text>
      <text x="101" y="252" class="bl" text-anchor="middle">위치 에너지</text><text x="213" y="252" class="bl" text-anchor="middle">운동 에너지</text><text x="325" y="252" class="bl" text-anchor="middle">역학적 에너지</text>
      <text id="gapT" x="325" class="gapt" text-anchor="middle">줄어든 만큼</text>`;
  }
  function renderBars() {
    const base = 232, H = 208;                // 처음 역학적 에너지 = 최대 높이의 85%
    const max = em0() / 0.85;
    const hp = ep() / max * H, hk = ek() / max * H, h0 = em0() / max * H;
    const set = (id, y, h) => { const e = bars.querySelector(id); e.setAttribute('y', (base - y - h).toFixed(1)); e.setAttribute('height', Math.max(0, h).toFixed(1)); };
    set('#bP', 0, hp); set('#bK', 0, hk); set('#bMP', 0, hp); set('#bMK', hp, hk); set('#bMO', 0, hp + hk);
    const gap = Math.max(0, h0 - hp - hk);
    set('#bGap', hp + hk, gap);
    bars.querySelector('#bGap').style.display = gap > 0.8 ? '' : 'none';
    bars.querySelector('#gapT').style.display = S.air && gap > 14 ? '' : 'none';
    bars.querySelector('#gapT').setAttribute('y', (base - hp - hk - gap / 2 + 5).toFixed(1));
    const ly = base - h0;
    bars.querySelector('#bLine').setAttribute('y1', ly); bars.querySelector('#bLine').setAttribute('y2', ly);
    bars.querySelector('#bLineT').setAttribute('y', ly - 2);
    bars.querySelector('#bMax').textContent = max.toFixed(2);
    const hide = S.air;
    const tv = (id, v, top) => { const e = bars.querySelector(id); e.textContent = hide ? '—' : `${v.toFixed(2)} J`; e.setAttribute('y', Math.min(base - 6, base - top - 6).toFixed(1)); };
    tv('#vP', ep(), hp); tv('#vK', ek(), hk); tv('#vM', ep() + ek(), hp + hk);
    $('#airNote').hidden = !S.air;
    $('#aMassV').textContent = `${S.m.toFixed(2)} kg`;
    $('#aHV').textContent = `${S.h.toFixed(1)} m`;
    $('#aSum').innerHTML = S.air ? '공기 저항이 있을 때는 숫자를 가렸어요.'
      : `지금 높이 <b>${h1().toFixed(2)} m</b> · 속력 <b>${S.v.toFixed(2)} m/s</b> · 질량 <b>${S.m.toFixed(2)} kg</b>`;
  }
  function renderCards() {
    const which = atTop() ? 0 : atGround() ? 2 : 1;
    document.querySelectorAll('#fCards .fcard').forEach((c, i) => c.classList.toggle('on', i === which));
  }

  function renderControls() {
    $('#aPause').disabled = S.mode !== 'falling';
    $('#aPause').innerHTML = S.aPaused ? '▶ 계속' : '⏸ 일시정지';
    $('#aDrop').innerHTML = S.mode === 'ground' ? '🍎 다시 떨어뜨리기' : S.mode === 'falling' ? '🍎 떨어지는 중…' : atTop() ? '🍎 떨어뜨리기' : '🍎 여기서 계속 떨어뜨리기';
    $('#aDrop').classList.toggle('locked', S.mode === 'falling');
    $('#btnAir').setAttribute('aria-pressed', S.air);
    $('#btnAir').querySelector('.sw').textContent = S.air ? '켬' : '끔';
    $('#spSlow').setAttribute('aria-pressed', S.speed < 1);
    $('#spNorm').setAttribute('aria-pressed', S.speed >= 1);
    $('#sH').value = S.h; $('#sM').value = S.m;
    ctx.paint && ctx.paint($('#sH')); ctx.paint && ctx.paint($('#sM'));
  }

  function renderAll() { renderBranch(); renderApple(); renderControls(); }

  /* ───────── 움직임 ───────── */
  function toTop(quiet) {
    S.d = 0; S.v = 0; S.mode = 'top'; S.aPaused = false; trail = []; trailT = 0;
    if (!quiet) sfx.swishUp();
  }
  function drop() {
    if (app.locked) return;
    if (S.mode === 'falling') return;
    if (S.mode === 'ground' || atGround()) toTop(true);
    S.mode = 'falling'; S.aPaused = false;
    if (atTop()) trail = [];
    sfx.swish();
    mark(); renderAll();
  }
  function land() {
    S.d = S.h; S.mode = 'ground'; S.aPaused = false;
    sfx.thud(S.air ? 0.35 : 0.65);
    groundT = 0.25;
    if (!S.air) S.hitNoAir = true; else S.hitAir = true;
    if (S.h !== DEF.h || Math.abs(S.m - DEF.m) > 1e-6) S.hitChanged = true;
    const bb = $('#appleBubble');
    if (S.air) bubble(bb, '공기 저항이 있으면 역학적 에너지 막대가 <b>점선보다 낮아요</b>. 줄어든 에너지는 어디로 갔을까요?', 'warn', 5200);
    else bubble(bb, '땅에 닿기 직전: 위치 에너지는 0, 운동 에너지가 가장 커요. 역학적 에너지 막대는 어떤가요?', 'ok', 4600);
    mark(); renderAll();
  }
  function frame(dt) {
    if (groundT > 0) { groundT = Math.max(0, groundT - dt); $('#appleBody').setAttribute('transform', groundT > 0 ? `scale(${(1 + groundT * 0.6).toFixed(3)},${(1 - groundT * 0.6).toFixed(3)}) translate(0,${(groundT * 16).toFixed(1)})` : ''); }
    if (S.mode !== 'falling' || S.aPaused) return;
    let ts = dt * S.speed;
    while (ts > 0) {
      const h = Math.min(0.004, ts); ts -= h;
      if (S.air) { S.v += (G - K_AIR * S.v) * h; S.d += S.v * h; }
      else { const t = S.v / G + h; S.d = 0.5 * G * t * t; S.v = G * t; }
      if (S.d >= S.h) break;
    }
    trailT += dt * S.speed;
    if (trailT >= 0.1) { trailT = 0; trail.push(h1()); if (trail.length > 14) trail.shift(); }
    if (S.d >= S.h) { S.d = S.h; S.v = vAt(S.h); land(); return; }
    renderApple(); mark();
  }

  /* 끌기 */
  function setH1(v, fromDrag) {
    const nh1 = Math.max(0, Math.min(S.h, v));
    S.d = S.h - nh1; S.v = vAt(S.d);
    S.mode = atTop() ? 'top' : atGround() ? 'ground' : 'held'; S.aPaused = false;
    if (!fromDrag) trail = [];
  }
  function onDown(e) {
    if (app.locked) return;
    if (!e.target.closest('#appleWrap')) return;
    e.preventDefault();
    drag = { id: e.pointerId };
    svg.setPointerCapture(e.pointerId);
    trail = [];
    sfx.tok(); onMove(e);
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const p = svgPt(svg, e);
    setH1((GROUND - (p.y + R)) / PXM, true);
    renderApple(); renderControls();
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    release();
  }
  function release() {
    if (!S.air && !atTop() && !atGround() && Math.abs(h1() - S.h / 2) <= 0.05 * S.h) {
      if (!S.midOk) sfx.chime();
      S.midOk = true;
      bubble($('#appleBubble'), '위치 에너지 막대와 운동 에너지 막대의 길이가 <b>같아졌어요!</b> 이 높이를 처음 높이 h와 비교해 봐요.', 'ok', 5200);
    } else if (!atTop() && !atGround()) bubble($('#appleBubble'), `높이 ${h1().toFixed(2)} m에서 멈췄어요. 막대 세 개를 비교해 봐요.`, '', 2600);
    sfx.softLow();
    mark(); renderAll();
  }

  function init() {
    svg = $('#appleSvg'); bars = $('#aBars');
    svg.innerHTML = staticSvg(); bars.innerHTML = barsSvg();
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    $('#appleWrap').addEventListener('keydown', e => {
      if (app.locked) return;
      const step = e.shiftKey ? 0.5 : 0.1;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') setH1(h1() + step);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') setH1(h1() - step);
      else if (e.key === 'Home') setH1(S.h); else if (e.key === 'End') setH1(0);
      else return;
      e.preventDefault(); e.stopPropagation(); sfx.tick(h1() / S.h); release();
    });
    $('#aDrop').addEventListener('click', drop);
    $('#aPause').addEventListener('click', () => { if (app.locked || S.mode !== 'falling') return; S.aPaused = !S.aPaused; sfx.click(); mark(); renderControls(); });
    $('#aRaise').addEventListener('click', () => { if (app.locked) return; toTop(); mark(); renderAll(); });
    $('#spSlow').addEventListener('click', () => { if (app.locked) return; S.speed = 0.25; sfx.click(); mark(); renderControls(); });
    $('#spNorm').addEventListener('click', () => { if (app.locked) return; S.speed = 1; sfx.click(); mark(); renderControls(); });
    $('#btnAir').addEventListener('click', () => {
      if (app.locked) return;
      S.air = !S.air; airTab = null; toTop(true); sfx.switch();
      ctx.toast(S.air ? '🌬 공기 저항 있음(비교): 숫자를 가리고 막대만 보여 줘요' : '공기 저항 없음: 역학적 에너지 보존을 확인해요', 2600);
      mark(); renderAll();
    });
    const slider = (id, key, fix) => $(id).addEventListener('input', e => {
      if (app.locked) return;
      S[key] = fix(+e.target.value); airTab = null;
      toTop(true); sfx.tick((+e.target.value - +e.target.min) / (+e.target.max - +e.target.min));
      mark(); renderAll();
    });
    slider('#sH', 'h', v => Math.round(v * 2) / 2);
    slider('#sM', 'm', v => Math.round(v * 20) / 20);
    renderAll();
  }

  function reset() {
    Object.assign(S, { h: DEF.h, m: DEF.m, air: false, speed: 0.25 });
    airTab = null; toTop(true); renderAll();
  }
  function cancelDrag() { drag = null; }
  function snapshot() { return { h: S.h, m: S.m, air: S.air, speed: S.speed, d: S.mode === 'falling' ? 0 : S.d, hitNoAir: S.hitNoAir, hitChanged: S.hitChanged, hitAir: S.hitAir, midOk: S.midOk }; }
  function restore(d) {
    if (!d) return;
    if (d.h >= 2 && d.h <= 10) S.h = Math.round(d.h * 2) / 2;
    if (d.m >= 0.1 && d.m <= 0.5) S.m = Math.round(d.m * 20) / 20;
    S.air = !!d.air; S.speed = d.speed === 1 ? 1 : 0.25;
    for (const k of ['hitNoAir', 'hitChanged', 'hitAir', 'midOk']) S[k] = !!d[k];
    if (d.d > 0 && d.d <= S.h) setH1(S.h - d.d);
  }
  const r2 = v => Math.round(v * 100) / 100;
  function bridge() {
    return { appleH: S.h, appleMass: S.m, appleH1: r2(h1()), appleV1: r2(S.v),
      appleEp: S.air ? null : r2(ep()), appleEk: S.air ? null : r2(ek()), appleEm: S.air ? null : r2(ep() + ek()), airResistance: S.air };
  }
  function screenPt(x, y) {
    const m = svg && svg.getScreenCTM(); if (!m) return null;
    const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(m); return { x: q.x, y: q.y };
  }
  const hintPts = {
    apple: () => screenPt(AX, yM(h1()) - R),
    half: () => screenPt(AX, yM(S.h / 2) - R),
  };

  return { S, init, frame, reset, cancelDrag, snapshot, restore, bridge, hintPts, onShow: renderAll, isDefault: () => S.h === DEF.h && Math.abs(S.m - DEF.m) < 1e-6 };
}
