// ① 낙하 실험 — 투명 관·자·속력 측정기 2개·종이컵·전자저울 (교과서 216쪽 배움 활동)
// 측정값은 설계서에 정한 값(회차 순서대로). 평균은 기록된 값에서 계산함.
const DATA = {
  small: { name: '작은 쇠구슬', mass: 20.0, r: 6, rec50: [3.15, 3.11, 3.14, 3.12, 3.13], rec0: [4.45, 4.41, 4.44, 4.42, 4.43], bump: [2.88, 3.97] },
  large: { name: '큰 쇠구슬', mass: 50.0, r: 8.5, rec50: [3.12, 3.14, 3.13, 3.11, 3.15], rec0: [4.42, 4.44, 4.43, 4.45, 4.41] },
};
export const BALL_NAME = { small: DATA.small.name, large: DATA.large.name };

const Y100 = 62, Y0 = 500, PX = (Y0 - Y100) / 100;      // 자 눈금: 100 cm → y 46, 0 cm → y 500
const yOf = cm => Y0 - cm * PX;
const TX = 156;                                          // 관 가운데
const TUBE_IN = 11;                                      // 관 안쪽 반폭
const CUP_BOT = 560;
const HOME = [[344, 130], [344, 194]];                   // 도구함 속 측정기 자리
const SCALE = { x: 318, y: 488, w: 204, h: 92 };          // 전자저울(위판 위쪽 y)
const SLOW = 4;                                          // 슬로 모션 배율
const ATTACH_X = 290;                                    // 이 x보다 왼쪽에 놓으면 관에 붙음

function blank() { return { t50: [], t0: [], avg50: null, avg0: null, mass: null, bumpSeen: false }; }
const avg5 = arr => Math.round(arr.reduce((s, v) => s + Math.round(v * 100), 0) / arr.length) / 100;
const f2 = v => (v == null ? '' : Number(v).toFixed(2));

export function createLab(ctx) {
  const { app, sfx, mark, bubble, svgPt } = ctx;
  const $ = s => document.querySelector(s);
  const S = { sensors: [null, null], ball: 'small', loc: 'hand', slow: true, balls: { small: blank(), large: blank() }, bumpChoice: null, pending: null, disp: [null, null] };
  let fall = null, drag = null, shakeT = 0, scaleT = 0, svg, dyn, showMyth = false;

  const sensorsOk = () => S.sensors.includes(0) && S.sensors.includes(50);
  const B = () => S.balls[S.ball];
  const ballR = () => DATA[S.ball].r;

  /* ───────── 그림 ───────── */
  function staticSvg() {
    let ticks = '';
    for (let c = 0; c <= 100; c++) {
      const y = yOf(c).toFixed(1), big = c % 10 === 0, mid = c % 5 === 0;
      ticks += `<line x1="${big ? 92 : mid ? 100 : 104}" x2="112" y1="${y}" y2="${y}" stroke="#4a3b1c" stroke-width="${big ? 1.6 : 0.8}"/>`;
      if (big) ticks += `<text x="88" y="${+y + 4.5}" class="rnum" text-anchor="end">${c}</text>`;
    }
    const clamp = y => `<g class="clamp"><rect x="34" y="${y - 4}" width="${TX - 34 - 14}" height="8" rx="3" fill="url(#metal)"/>
      <rect x="${TX - 18}" y="${y - 9}" width="36" height="18" rx="5" fill="#5d6673"/><rect x="${TX - 15}" y="${y - 6}" width="30" height="12" rx="3" fill="#8b95a3"/>
      <circle cx="40" cy="${y}" r="6" fill="#3d4450"/></g>`;
    return `
    <defs>
      <linearGradient id="metal" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c9d1db"/><stop offset=".5" stop-color="#8e99a8"/><stop offset="1" stop-color="#6d7785"/></linearGradient>
      <linearGradient id="pole" x1="0" x2="1"><stop offset="0" stop-color="#7d8794"/><stop offset=".45" stop-color="#e2e7ee"/><stop offset="1" stop-color="#6d7785"/></linearGradient>
      <linearGradient id="glass" x1="0" x2="1"><stop offset="0" stop-color="#cfe6f7" stop-opacity=".55"/><stop offset=".25" stop-color="#fff" stop-opacity=".75"/><stop offset=".55" stop-color="#e5f2fb" stop-opacity=".25"/><stop offset="1" stop-color="#a9cbe3" stop-opacity=".55"/></linearGradient>
      <linearGradient id="wood" x1="0" x2="1"><stop offset="0" stop-color="#f6dd9a"/><stop offset="1" stop-color="#e9c66d"/></linearGradient>
      <radialGradient id="steel" cx=".35" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".25" stop-color="#d6dce4"/><stop offset=".7" stop-color="#7b8694"/><stop offset="1" stop-color="#46505c"/></radialGradient>
      <linearGradient id="cup" x1="0" x2="1"><stop offset="0" stop-color="#f6a9c3"/><stop offset=".45" stop-color="#ffd3e1"/><stop offset="1" stop-color="#ec8fb0"/></linearGradient>
      <linearGradient id="bench" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d9c3a0"/><stop offset="1" stop-color="#c3a77c"/></linearGradient>
      <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".25"/></filter>
    </defs>
    <rect x="0" y="584" width="560" height="16" fill="url(#bench)"/>
    <!-- 스탠드 -->
    <rect x="12" y="570" width="150" height="16" rx="4" fill="#3d4450" filter="url(#sh)"/>
    <rect x="31" y="18" width="10" height="554" rx="4" fill="url(#pole)"/>
    ${[78, 280, 484].map(clamp).join('')}
    <!-- 자 -->
    <rect x="58" y="${Y100 - 12}" width="56" height="${Y0 - Y100 + 24}" rx="3" fill="url(#wood)" stroke="#b8923e" filter="url(#sh)"/>
    ${ticks}
    <text x="86" y="${Y0 + 22}" class="lbl sm" text-anchor="middle">(cm)</text>
    <!-- 관 -->
    <g id="tubeG">
      <rect x="${TX - 13}" y="${Y100}" width="26" height="${Y0 - Y100 + 6}" rx="4" fill="url(#glass)" stroke="#8fb4cf" stroke-width="1.4"/>
      <line x1="${TX - 7}" x2="${TX - 7}" y1="${Y100 + 6}" y2="${Y0}" stroke="#fff" stroke-width="2" opacity=".8"/>
    </g>
    <text x="${TX + 22}" y="${Y100 + 18}" class="lbl sm muted">투명 관</text>
    <!-- 도구함 -->
    <rect x="292" y="40" width="256" height="190" rx="14" fill="#f3f6fa" stroke="#c4ceda" stroke-dasharray="6 4"/>
    <text x="304" y="64" class="ttl sm">🧰 도구함</text>
    <text x="304" y="84" class="lbl sm muted">속력 측정기를 끌어 관의 눈금에 달아요</text>
    <!-- 종이컵 -->
    <path d="M${TX - 28} 514 L${TX + 28} 514 L${TX + 20} ${CUP_BOT} L${TX - 20} ${CUP_BOT} Z" fill="url(#cup)" stroke="#d26f94" filter="url(#sh)"/>
    <ellipse cx="${TX}" cy="514" rx="28" ry="5" fill="#ffe7ef" stroke="#d26f94"/>
    <text x="${TX + 34}" y="${CUP_BOT - 4}" class="lbl sm muted">종이컵</text>
    <!-- 전자저울 -->
    <g filter="url(#sh)">
      <rect x="${SCALE.x}" y="${SCALE.y + 10}" width="${SCALE.w}" height="${SCALE.h - 14}" rx="10" fill="#e9edf2" stroke="#aab4c0"/>
      <rect x="${SCALE.x + 22}" y="${SCALE.y}" width="${SCALE.w - 44}" height="12" rx="4" fill="url(#metal)"/>
      <rect x="${SCALE.x + 30}" y="${SCALE.y + 26}" width="104" height="38" rx="6" fill="#1d232b"/>
      <circle cx="${SCALE.x + 160}" cy="${SCALE.y + 45}" r="11" fill="#5d6673"/><text x="${SCALE.x + 160}" y="${SCALE.y + 50}" class="tare" text-anchor="middle">0</text>
    </g>
    <text x="${SCALE.x + SCALE.w / 2}" y="${SCALE.y - 26}" class="lbl sm muted" text-anchor="middle">⚖ 전자저울</text>
    <g id="labDyn"></g>`;
  }

  function sensorG(i, gx, gy, { ghost = false, label = '' } = {}) {
    const v = S.disp[i];
    const txt = v == null ? '-.--' : v.toFixed(2);
    return `<g class="sensor${ghost ? ' ghost' : ''}${drag && drag.kind === 's' + i ? ' lift' : ''}" ${ghost ? '' : `data-drag="s${i}"`} transform="translate(${gx.toFixed(1)},${gy.toFixed(1)})">
      ${ghost ? '' : '<rect x="-34" y="-26" width="182" height="52" fill="transparent"/>'}
      <rect x="-24" y="-11" width="48" height="22" rx="4" fill="#2b2f36"/>
      <rect x="-14" y="-7" width="28" height="14" rx="2" fill="#bfe0f5" opacity=".55"/>
      <circle cx="-19" cy="-6" r="2.4" fill="${v == null ? '#8a3a3a' : '#ff4a3d'}"/>
      <rect x="24" y="-4" width="6" height="8" fill="#2b2f36"/>
      <rect x="30" y="-19" width="92" height="38" rx="6" fill="#1d232b"/>
      <rect x="35" y="-14" width="82" height="28" rx="3" fill="${v == null ? '#9fb59a' : '#c9f2b9'}"/>
      <text x="86" y="7" class="lcd" text-anchor="end">${txt}</text><text x="90" y="7" class="lcdu">m/s</text>
      ${label ? `<g transform="translate(76,-27)"><rect x="-30" y="-12" width="60" height="18" rx="9" fill="${ghost ? '#e0901a' : '#2f6fb3'}"/><text y="2" class="tag" text-anchor="middle">${label}</text></g>` : ''}
    </g>`;
  }

  function ballPos() {
    const r = ballR();
    if (drag && drag.kind === 'ball') return { x: drag.x, y: drag.y };
    if (fall) {
      if (fall.pre > 0) return { x: TX, y: Y100 + 2 };
      return { x: TX + fall.x, y: Math.min(yOf(fall.cm), CUP_BOT - 3 - r) };
    }
    if (S.loc === 'cup') return { x: TX + 6, y: CUP_BOT - 3 - r };
    if (S.loc === 'scale') return { x: SCALE.x + SCALE.w / 2, y: SCALE.y - r };
    return { x: TX, y: Y100 + 2 };
  }

  function handG(open) {
    // 장갑 낀 손(관 위 끝에서 쇠구슬을 잡고 있음)
    const o = open ? 9 : 0;
    return `<g class="hand" transform="translate(${TX},${Y100 - 6})">
      <path d="M-30 -40 C-34 -26 -26 -14 -16 -10 L16 -10 C26 -14 34 -26 30 -40 Z" fill="#b9dcf7" stroke="#6ea3cf"/>
      <path d="M-16 -12 C-${22 + o} -2 -${20 + o} 10 -${12 + o} 12" fill="none" stroke="#9cc9ee" stroke-width="9" stroke-linecap="round"/>
      <path d="M16 -12 C${22 + o} -2 ${20 + o} 10 ${12 + o} 12" fill="none" stroke="#9cc9ee" stroke-width="9" stroke-linecap="round"/>
      <rect x="-34" y="-46" width="68" height="10" rx="5" fill="#8fbfe6"/>
    </g>`;
  }

  function render() {
    if (!dyn) return;
    let h = '';
    // 측정기 붙이기 미리보기
    if (drag && drag.kind !== 'ball' && drag.x < ATTACH_X) {
      const cm = snapCm(drag.y);
      h += `<line x1="${TX - 30}" x2="${TX + 130}" y1="${yOf(cm)}" y2="${yOf(cm)}" stroke="#e0901a" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      h += sensorG(+drag.kind[1], TX, yOf(cm), { ghost: true, label: `${cm} cm` });
    }
    // 측정기
    for (const i of [0, 1]) {
      if (drag && drag.kind === 's' + i) continue;
      const p = S.sensors[i];
      if (p == null) h += sensorG(i, HOME[i][0], HOME[i][1], { label: `측정기 ${'AB'[i]}` });
      else h += sensorG(i, TX, yOf(p), { label: `${p} cm` });
    }
    // 저울 숫자
    const onScale = S.loc === 'scale' && !fall && !(drag && drag.kind === 'ball');
    let g = 0;
    if (onScale) { const m = DATA[S.ball].mass; g = scaleT > 0 ? m * (1 - Math.min(1, scaleT) * 0.35) + Math.sin(scaleT * 40) * 0.6 : m; }
    h += `<text x="${SCALE.x + 112}" y="${SCALE.y + 54}" class="lcd big" text-anchor="end">${Math.max(0, g).toFixed(1)}</text><text x="${SCALE.x + 116}" y="${SCALE.y + 54}" class="lcdu big">g</text>`;
    // 손
    const holding = !fall && !(drag && drag.kind === 'ball') && S.loc === 'hand';
    const open = fall && fall.pre <= 0;
    if (holding || (fall && (fall.pre > 0 || fall.cm > 92))) h += handG(open);
    // 쇠구슬
    const bp = ballPos(), r = ballR();
    const canDrag = !fall;
    h += `<g ${canDrag ? 'data-drag="ball"' : ''} class="ball${canDrag ? ' grab' : ''}${drag && drag.kind === 'ball' ? ' lift' : ''}">
      ${canDrag ? `<circle cx="${bp.x}" cy="${bp.y}" r="24" fill="transparent"/>` : ''}
      <circle cx="${bp.x}" cy="${bp.y}" r="${r}" fill="url(#steel)" stroke="#3c4552" stroke-width=".8"/></g>`;
    // 이름표
    dyn.innerHTML = h;
    const tube = svg.querySelector('#tubeG');
    tube.setAttribute('transform', shakeT > 0 ? `translate(${(Math.sin(shakeT * 70) * 2.2).toFixed(2)},0)` : '');
  }

  const snapCm = y => Math.max(0, Math.min(100, Math.round((Y0 - y) / PX / 10) * 10));

  /* ───────── 오른쪽 기록표 ───────── */
  function renderSide() {
    const b = B(), d = DATA[S.ball];
    $('#recTitle').textContent = `기록표 · ${d.name}`;
    let rows = '';
    for (let k = 0; k < 5; k++) {
      const nx = k === b.t50.length && !b.avg50;
      rows += `<tr class="${nx ? 'nx' : ''}"><th>${k + 1}회</th><td>${f2(b.t0[k])}</td><td>${f2(b.t50[k])}</td></tr>`;
    }
    rows += `<tr class="avg"><th>평균값</th><td>${b.avg0 == null ? '' : f2(b.avg0)}</td><td>${b.avg50 == null ? '' : f2(b.avg50)}</td></tr>`;
    $('#recBody').innerHTML = rows;
    const p = S.pending;
    $('#pendRow').hidden = !p;
    if (p) $('#pendVals').innerHTML = `0 cm <b>${f2(p[0])}</b> · 50 cm <b>${f2(p[50])}</b> m/s`;
    const canAvg = b.t50.length >= 5 && b.avg50 == null;
    $('#btnAvg').disabled = !canAvg;
    $('#btnAvg').classList.toggle('ready', canAvg);
    $('#recCount').textContent = `${b.t50.length}/5회 기록`;
    $('#massLine').innerHTML = b.mass == null ? '쇠구슬 질량: <span class="muted">전자저울로 재요</span>' : `쇠구슬 질량: <b>${b.mass.toFixed(1)} g</b>`;
    $('#mythNote').hidden = !showMyth;
    // 쇠구슬 비교
    const cmp = ['small', 'large'].map(k => {
      const x = S.balls[k];
      return `<tr><th>${DATA[k].name}</th><td>${x.mass == null ? '—' : x.mass.toFixed(1) + ' g'}</td><td>${x.avg0 == null ? '—' : f2(x.avg0)}</td><td>${x.avg50 == null ? '—' : f2(x.avg50)}</td></tr>`;
    }).join('');
    $('#cmpBody').innerHTML = cmp;
    // 단추
    $('#bSmall').setAttribute('aria-pressed', S.ball === 'small');
    $('#bLarge').setAttribute('aria-pressed', S.ball === 'large');
    $('#bSmall').classList.toggle('done', S.balls.small.avg50 != null && S.balls.small.mass != null);
    $('#bLarge').classList.toggle('done', S.balls.large.avg50 != null && S.balls.large.mass != null);
    $('#btnSlow').setAttribute('aria-pressed', S.slow);
    $('#btnDrop').classList.toggle('locked', !!fall);
    $('#btnWeigh').disabled = !!fall || S.loc === 'scale';
    const st = !sensorsOk() ? (S.sensors.some(v => v != null) ? '측정기: 0 cm, 50 cm에 달아요' : '측정기를 먼저 달아요') : `측정기 0 cm · 50 cm ✓`;
    $('#sensorSt').textContent = st;
    $('#sensorSt').classList.toggle('good', sensorsOk());
  }

  /* ───────── 조작 ───────── */
  function drop() {
    if (app.locked || fall) return;
    const bb = $('#labBubble');
    if (!sensorsOk()) {
      bubble(bb, S.sensors.some(v => v != null) ? '교과서처럼 관의 <b>0 cm, 50 cm</b> 지점에 측정기를 설치해요.' : '먼저 도구함의 <b>속력 측정기 2개</b>를 끌어 관의 0 cm, 50 cm 지점에 달아요.', 'warn');
      sfx.wrong(); return;
    }
    if (S.pending) { bubble(bb, '먼저 오른쪽 노란 줄에서 <b>관에 부딪친 결과</b>를 어떻게 할지 정해요.', 'warn'); sfx.wrong(); return; }
    const b = B(), d = DATA[S.ball];
    if (b.t50.length >= 5) {
      bubble(bb, b.avg50 == null ? '5회 측정을 다 했어요. 오른쪽 <b>평균 구하기</b>를 눌러요.' : `${d.name}는 5회 측정을 다 했어요. 다른 쇠구슬로도 해 봐요.`, 'ok');
      sfx.tok(); return;
    }
    const n = b.t50.length;
    const bump = S.ball === 'small' && n === 2 && !b.bumpSeen;
    const vals = bump ? { 50: d.bump[0], 0: d.bump[1] } : { 50: d.rec50[n], 0: d.rec0[n] };
    S.disp = [null, null]; S.loc = 'hand';
    fall = { pre: 0.45, t: 0, cm: 100, bump, vals, hit: {}, x: 0 };
    sfx.tok(); mark(); render(); renderSide();
  }

  function land() {
    const b = B();
    S.loc = 'cup';
    if (fall.bump) { S.pending = { 50: fall.vals[50], 0: fall.vals[0] }; b.bumpSeen = true; sfx.warn(); bubble($('#labBubble'), '앗, 쇠구슬이 <b>관에 부딪쳤어요!</b> 오른쪽 노란 줄에서 이 결과를 어떻게 할지 골라요.', 'warn', 5200); }
    else {
      b.t50.push(fall.vals[50]); b.t0.push(fall.vals[0]); sfx.clack(); sfx.record();
      if (b.t50.length === 5) bubble($('#labBubble'), '5회 측정 끝! 오른쪽 <b>평균 구하기</b>를 눌러요.', 'ok');
    }
    fall = null; mark(); render(); renderSide();
  }

  function frame(dt) {
    let dirty = false;
    if (shakeT > 0) { shakeT = Math.max(0, shakeT - dt); dirty = true; }
    if (scaleT > 0) { scaleT = Math.max(0, scaleT - dt); dirty = true; }
    if (fall) {
      dirty = true;
      if (fall.pre > 0) { fall.pre -= dt; if (fall.pre <= 0) sfx.swish(); }
      else {
        fall.t += dt / (S.slow ? SLOW : 1);
        fall.cm = 100 - 490 * fall.t * fall.t;          // 낙하 거리(cm) = ½ × 980 cm/s² × t²
        for (const p of [50, 0]) if (!fall.hit[p] && fall.cm <= p) {
          fall.hit[p] = true;
          const i = S.sensors.indexOf(p); if (i >= 0) S.disp[i] = fall.vals[p];
          sfx.beep(p === 50 ? 1760 : 1320);
        }
        const gap = TUBE_IN - ballR() - 0.5;
        if (fall.bump) {
          if (fall.cm > 72) fall.x = gap * Math.max(0, Math.min(1, (96 - fall.cm) / 24));
          else {
            if (!fall.bumped) { fall.bumped = true; shakeT = 0.4; sfx.bump(); }
            fall.x = gap * Math.cos((72 - fall.cm) * 0.35) * Math.exp(-(72 - fall.cm) / 26);
          }
        }
        if (yOf(fall.cm) >= CUP_BOT - 3 - ballR()) land();
      }
    }
    if (dirty && !app.hiddenTab('lab')) render();
  }

  function onDown(e) {
    if (app.locked || drag) return;
    const t = e.target.closest('[data-drag]'); if (!t) return;
    const kind = t.dataset.drag === 'ball' ? 'ball' : t.dataset.drag;
    if (kind === 'ball' && fall) return;
    if (kind !== 'ball' && fall) { bubble($('#labBubble'), '쇠구슬이 떨어지는 중에는 측정기를 옮기지 않아요.', 'warn'); return; }
    e.preventDefault();
    const p = svgPt(svg, e);
    drag = { kind, x: p.x, y: p.y, id: e.pointerId, from: kind === 'ball' ? S.loc : null };
    svg.setPointerCapture(e.pointerId);
    if (kind !== 'ball') { const i = +kind[1]; S.sensors[i] = null; }
    sfx.tok(); render();
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const p = svgPt(svg, e);
    drag.x = Math.max(10, Math.min(550, p.x)); drag.y = Math.max(20, Math.min(590, p.y));
    render();
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.kind === 'ball') {
      const onScale = d.x > SCALE.x - 10 && d.x < SCALE.x + SCALE.w + 10 && d.y > SCALE.y - 70 && d.y < SCALE.y + SCALE.h;
      if (onScale) weigh();
      else { S.loc = d.from; sfx.tok(); }
    } else {
      const i = +d.kind[1];
      if (d.x < ATTACH_X) {
        const cm = snapCm(d.y);
        const j = 1 - i;
        if (S.sensors[j] === cm) S.sensors[j] = null;    // 같은 자리면 다른 측정기는 도구함으로
        S.sensors[i] = cm; S.disp = [null, null];
        sfx.snap();
        if (cm !== 0 && cm !== 50) bubble($('#labBubble'), `${cm} cm에 달았어요. 교과서처럼 <b>0 cm, 50 cm</b> 지점에 설치해요.`, 'warn');
        else if (sensorsOk()) bubble($('#labBubble'), '측정기 설치 끝! <b>쇠구슬 떨어뜨리기</b>를 눌러요.', 'ok');
      } else { S.sensors[i] = null; sfx.softLow(); }
    }
    mark(); render(); renderSide();
  }

  function weigh() {
    if (fall) return;
    S.loc = 'scale';
    const b = B(), first = b.mass == null;
    b.mass = DATA[S.ball].mass; scaleT = 0.7;
    sfx.scale();
    showMyth = true;
    if (first) bubble($('#labBubble'), `${DATA[S.ball].name}를 전자저울에 올렸어요. 표시된 값을 기록해요.`, 'ok');
    mark(); render(); renderSide();
  }

  function setBall(k) {
    if (app.locked || k === S.ball) return;
    if (fall) return;
    if (S.pending) { bubble($('#labBubble'), '먼저 관에 부딪친 결과를 어떻게 할지 정해요.', 'warn'); sfx.wrong(); return; }
    S.ball = k; S.loc = 'hand'; S.disp = [null, null];
    sfx.tok(); mark(); render(); renderSide();
    ctx.onBall && ctx.onBall();
  }

  function decide(choice) {
    if (app.locked || !S.pending) return;
    if (S.bumpChoice == null) S.bumpChoice = choice;
    S.pending = null;
    if (choice === 'record') {
      ctx.toast('📋 실험 길잡이: 관에 부딪치면 그 결과는 무시하고 다시 실험해요. 이 값은 기록하지 않아요.', 4200);
      sfx.wrong();
    } else sfx.crumple();
    bubble($('#labBubble'), '부딪친 결과는 빼고, <b>다시 떨어뜨려</b> 측정을 이어 가요.', 'ok');
    S.disp = [null, null];
    mark(); render(); renderSide();
  }

  function average() {
    const b = B();
    if (app.locked || b.t50.length < 5 || b.avg50 != null) return;
    b.avg50 = avg5(b.t50); b.avg0 = avg5(b.t0);
    sfx.ding();
    const tb = $('#recTable'); tb.classList.remove('flash'); void tb.offsetWidth; tb.classList.add('flash');
    if (b.mass == null) bubble($('#labBubble'), '평균값을 구했어요. 이제 쇠구슬을 끌어 <b>전자저울</b>에 올려 질량을 재요.', 'ok');
    mark(); renderSide();
  }

  function init() {
    svg = $('#labSvg');
    svg.innerHTML = staticSvg();
    dyn = svg.querySelector('#labDyn');
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    $('#btnDrop').addEventListener('click', drop);
    $('#btnWeigh').addEventListener('click', () => { if (!app.locked) { if (S.loc === 'scale') return; weigh(); } });
    $('#btnSlow').addEventListener('click', () => { if (app.locked) return; S.slow = !S.slow; sfx.switch(); ctx.toast(S.slow ? '🐢 슬로 모션: 4배 느리게 떨어져요' : '보통 빠르기로 떨어져요 (약 0.45초)', 2000); mark(); renderSide(); });
    $('#bSmall').addEventListener('click', () => setBall('small'));
    $('#bLarge').addEventListener('click', () => setBall('large'));
    $('#btnDiscard').addEventListener('click', () => decide('discard'));
    $('#btnKeep').addEventListener('click', () => decide('record'));
    $('#btnAvg').addEventListener('click', average);
    render(); renderSide();
  }

  function onKey(e) {
    if (e.target.closest('input, textarea')) return;
    if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest('button')) return; e.preventDefault(); drop(); }
  }

  function reset() {
    fall = null; drag = null; showMyth = false;
    Object.assign(S, { sensors: [null, null], ball: 'small', loc: 'hand', balls: { small: blank(), large: blank() }, pending: null, disp: [null, null] });
    render(); renderSide();
  }
  function cancelDrag() { if (drag) { if (drag.kind !== 'ball') { /* 도구함으로 */ } else S.loc = drag.from; drag = null; render(); } }

  function snapshot() {
    return { sensors: S.sensors, ball: S.ball, loc: S.loc, slow: S.slow, balls: S.balls, bumpChoice: S.bumpChoice, pending: S.pending, myth: showMyth };
  }
  function restore(d) {
    if (!d) return;
    if (Array.isArray(d.sensors)) S.sensors = d.sensors.map(v => (v == null ? null : +v));
    if (d.ball === 'large' || d.ball === 'small') S.ball = d.ball;
    if (['hand', 'cup', 'scale'].includes(d.loc)) S.loc = d.loc;
    if (typeof d.slow === 'boolean') S.slow = d.slow;
    for (const k of ['small', 'large']) if (d.balls && d.balls[k]) S.balls[k] = { ...blank(), ...d.balls[k] };
    S.bumpChoice = d.bumpChoice || null;
    S.pending = d.pending || null;
    showMyth = !!d.myth;
  }

  function bridge() {
    const s = S.balls.small, l = S.balls.large;
    return {
      sensorPos: [...S.sensors], ball: S.ball,
      massSmall_g: s.mass, massLarge_g: l.mass,
      trials50Small: [...s.t50], trials0Small: [...s.t0], trials50Large: [...l.t50], trials0Large: [...l.t0],
      avg50Small: s.avg50, avg0Small: s.avg0, avg50Large: l.avg50, avg0Large: l.avg0,
      bumpChoice: S.bumpChoice,
    };
  }

  // 화면 좌표(힌트용)
  function screenPt(x, y) {
    const m = svg && svg.getScreenCTM(); if (!m) return null;
    const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(m); return { x: q.x, y: q.y };
  }
  const hintPts = {
    freeSensor: () => { const i = S.sensors[0] == null ? 0 : S.sensors[1] == null ? 1 : (S.sensors[0] !== 0 && S.sensors[0] !== 50) ? 0 : 1; const p = S.sensors[i]; return p == null ? screenPt(HOME[i][0], HOME[i][1]) : screenPt(TX, yOf(p)); },
    slot: () => { const need = [50, 0].find(c => !S.sensors.includes(c)); return screenPt(TX + 40, yOf(need == null ? 50 : need)); },
    ball: () => { const p = ballPos(); return screenPt(p.x, p.y); },
    scale: () => screenPt(SCALE.x + SCALE.w / 2, SCALE.y - 4),
  };

  return { S, init, frame, render, renderSide, reset, cancelDrag, snapshot, restore, bridge, onKey, sensorsOk, hintPts, isFalling: () => !!fall, onShow() { render(); renderSide(); } };
}
