// ① 우열의 원리 — 순종 확인(자가 수분)·예측·타가 수분(붓 끌기)·7가지 형질 카드
import { makeDraw, traitIcon, esc } from './draw.js';

const PRED = { allRound: '모두 둥근 완두', allWrinkled: '모두 주름진 완두', half: '둥근 것과 주름진 것이 반반', middle: '중간 모양' };
// 멘델이 실험한 7가지 형질 (a = 잡종 1대에 나타나는 쪽, 교과서 표의 위쪽 형질)
const TRAITS = [
  { id: 'seedShape', name: '씨 모양', sym: 'R·r', a: '둥글다', b: '주름지다', swap: false },
  { id: 'seedColor', name: '씨 색깔', sym: 'Y·y', a: '노란색', b: '초록색', swap: true },
  { id: 'flowerColor', name: '꽃 색깔', a: '보라색', b: '흰색', swap: false },
  { id: 'podShape', name: '콩깍지 모양', a: '매끈하다', b: '주름지다', swap: true },
  { id: 'podColor', name: '콩깍지 색깔', a: '초록색', b: '노란색', swap: true },
  { id: 'flowerPos', name: '꽃이 피는 위치', a: '줄기 옆', b: '줄기 끝', swap: false },
  { id: 'stemHeight', name: '줄기의 키', a: '크다', b: '작다', swap: true },
];
const TIDS = TRAITS.map(t => t.id);

// 장면 배치 (viewBox 860×470)
const L = { RR: { x: 168 }, rr: { x: 692 } };
const FY = 100, FR = 54, GROUND = 290, CX = 430;
const REST = { x: 430, y: 150 };
const NSELF = 8, NF1 = 6;

export function createDom(ctx) {
  const { sfx, toast, tween, wait, cancelTweens, mark, bubble, shake, svgPt } = ctx;
  const D = makeDraw('dm');
  const $ = s => document.querySelector(s);
  const svg = $('#domSvg');
  const S = { selfTested: [], generations: 1, prediction: null, crossed: false, swapped: false, showGenes: false, traitsOpened: [], crossDonors: [] };
  // 화면 전용(저장 안 함)
  const A = { self: { RR: 0, rr: 0 }, f1: 0, pollen: null, arrow: false, busy: false, brush: { ...REST, loaded: null }, newPea: null, crossing: null };
  let epoch = 0, drag = null;

  svg.innerHTML = D.defs() + '<g id="dmBase"></g><g id="dmFx"></g><g id="dmBrush"></g>';
  const gBase = svg.querySelector('#dmBase'), gFx = svg.querySelector('#dmFx'), gBrush = svg.querySelector('#dmBrush');
  const donor = () => (S.swapped ? 'rr' : 'RR');
  const recip = () => (S.swapped ? 'RR' : 'rr');
  const NAME = { RR: '둥근 완두', rr: '주름진 완두' };

  /* ───── 그리기 ───── */
  function render() {
    let s = `<rect x="0" y="-160" width="860" height="${GROUND + 160}" fill="url(#dmgSky)"/>`;
    // 흙
    s += `<rect x="0" y="${GROUND}" width="860" height="22" fill="url(#dmgSoil)"/><rect x="0" y="${GROUND}" width="860" height="2" fill="#5b3b20" opacity=".4"/>`;
    // 가운데 영역 구분
    s += `<rect x="300" y="${GROUND + 26}" width="260" height="140" rx="14" fill="#f3f8ee" stroke="#cfe3bf" stroke-dasharray="5 4"/>`;
    for (const k of ['RR', 'rr']) {
      const x = L[k].x, w = k === 'rr';
      s += D.plant(x, FY + FR - 4, GROUND);
      s += D.flowerZoom(x, FY, FR, { attr: ` data-flower="${k}"`, ring: A.brushNear === k ? '#e0901a' : '#c9b98e' });
      s += `<text x="${x}" y="24" class="ttl" text-anchor="middle">순종의 ${NAME[k]}</text>`;
      // 어버이 씨 (땅속)
      s += D.pea(x, GROUND + 11, 8, { w, c: 'Y' });
      // 꽃가루 역할
      const isD = donor() === k;
      const sx = k === 'RR' ? x - 104 : x + 104;
      s += `<g transform="translate(${sx} 136)"><rect x="-46" y="-13" width="92" height="26" rx="13" fill="${isD ? '#fff3cf' : '#fde7ef'}" stroke="${isD ? '#d9a514' : '#d57a9c'}"/>`
        + `<text y="1" class="role" text-anchor="middle" dominant-baseline="central">${isD ? '꽃가루 줌' : '꽃가루 받음'}</text></g>`;
      if (S.showGenes) s += `<g transform="translate(${sx} 92)"><rect x="-30" y="-16" width="60" height="32" rx="9" class="gpill"/><text y="1" class="gene" text-anchor="middle" dominant-baseline="central">${k}</text></g>`;
      // 자가 수분 결과
      const n = A.self[k];
      if (S.selfTested.includes(k)) {
        s += `<text x="${x}" y="${GROUND + 44}" class="lbl" text-anchor="middle">자가 수분 결과 · ${S.generations}세대</text>`;
        const peas = Array.from({ length: n }, () => ({ w, c: 'Y', tag: S.showGenes ? k : '' }));
        s += `<g data-pod="${k}">${D.pod(x, GROUND + 80, peas.concat(Array(NSELF - n).fill(null)).map(p => p || { w, c: 'E' }), 11)}</g>`;
        if (n === NSELF) {
          s += `<text x="${x}" y="${GROUND + 128}" class="okline" text-anchor="middle">✓ 모두 ${NAME[k]} (${S.generations}세대째)</text>`
            + `<text x="${x}" y="${GROUND + 148}" class="lbl sm" text-anchor="middle">자가 수분해도 같은 형질 → 순종</text>`;
        }
      } else {
        s += `<text x="${x}" y="${GROUND + 70}" class="lbl muted" text-anchor="middle">아래 [🌼 ${k === 'RR' ? '둥근' : '주름진'} 자가 수분]으로</text>`
          + `<text x="${x}" y="${GROUND + 90}" class="lbl muted" text-anchor="middle">순종인지 확인해요</text>`;
      }
    }
    // 잡종 1대
    s += `<text x="${CX}" y="${GROUND + 48}" class="ttl" text-anchor="middle">잡종 1대</text>`;
    if (S.crossed || A.f1 > 0) {
      const peas = Array.from({ length: NF1 }, (_, i) => (i < A.f1 ? { w: false, c: 'Y', tag: S.showGenes ? 'Rr' : '' } : { w: false, c: 'E' }));
      s += `<text x="${CX}" y="${GROUND + 66}" class="lbl sm" text-anchor="middle">${NAME[A.crossing || recip()]} 그루(암술)에 열린 꼬투리</text>`;
      s += `<g data-pod="f1">${D.pod(CX, GROUND + 98, peas, 13)}</g>`;
      if (A.f1 === NF1) s += `<text x="${CX}" y="${GROUND + 152}" class="okline" text-anchor="middle">${NF1}개 모두 둥근 완두</text>`;
    } else {
      s += `<text x="${CX}" y="${GROUND + 92}" class="lbl muted" text-anchor="middle">붓으로 한 그루의 꽃가루를</text>`
        + `<text x="${CX}" y="${GROUND + 112}" class="lbl muted" text-anchor="middle">다른 그루의 암술에 묻혀요</text>`;
    }
    // 타가 수분 화살표
    if (A.arrow) {
      const a = L[A.arrow].x, b = L[A.arrow === 'RR' ? 'rr' : 'RR'].x;
      const ax = a + (b > a ? FR + 6 : -FR - 6), bx = b + (b > a ? -FR - 6 : FR + 6);
      s += `<path d="M${ax} ${FY - 26} Q${CX} ${FY - 96} ${bx} ${FY - 26}" stroke="#d9761f" stroke-width="3" fill="none" stroke-dasharray="7 5" marker-end="url(#dmarO)"/>`
        + `<g transform="translate(${CX} 52)"><rect x="-46" y="-13" width="92" height="26" rx="13" fill="#fff" stroke="#d9761f"/><text class="role" text-anchor="middle" dominant-baseline="central" y="1">타가 수분</text></g>`;
    }
    // 유전자 보기: 생식세포
    if (S.showGenes && S.crossed) {
      const gy = 222;
      s += `<path d="M${L.RR.x + 50} ${FY + 40} L${CX - 98} ${gy - 8}" class="flow" marker-end="url(#dmarB)"/>`
        + `<path d="M${L.rr.x - 50} ${FY + 40} L${CX + 98} ${gy - 8}" class="flow" marker-end="url(#dmarB)"/>`
        + `<path d="M${CX - 92} ${gy + 18} L${CX - 26} ${GROUND + 76}" class="flow" marker-end="url(#dmarB)"/>`
        + `<path d="M${CX + 92} ${gy + 18} L${CX + 26} ${GROUND + 76}" class="flow" marker-end="url(#dmarB)"/>`;
      s += D.gam(CX - 112, gy, 20, 'R') + D.gam(CX + 112, gy, 20, 'r');
      s += `<text x="${CX - 112}" y="${gy + 36}" class="lbl sm" text-anchor="middle">생식세포</text><text x="${CX + 112}" y="${gy + 36}" class="lbl sm" text-anchor="middle">생식세포</text>`;
      s += `<g transform="translate(${CX} ${GROUND + 8})"><rect x="-74" y="-13" width="148" height="26" rx="9" class="gpill"/><text class="gene sm" text-anchor="middle" dominant-baseline="central" y="1">수정 → Rr</text></g>`;
    }
    if (!S.crossed && !A.busy && !drag && A.brush.x === REST.x && A.brush.y === REST.y) {
      s += `<g class="nudge" pointer-events="none"><rect x="${CX - 62}" y="${REST.y + 14}" width="124" height="26" rx="13" fill="#fff" stroke="#e0901a" stroke-width="1.5"/><text x="${CX}" y="${REST.y + 28}" class="role" text-anchor="middle" dominant-baseline="central">붓을 끌어 봐요</text></g>`;
    }
    gBase.innerHTML = s;
    if (A.newPea) { const el = gBase.querySelector(`[data-pod="${A.newPea[0]}"] .podpea[data-i="${A.newPea[1]}"]`); el && el.classList.add('pop'); }
    renderBrush();
  }
  function renderBrush() {
    const b = A.brush;
    gBrush.innerHTML = D.brush(b.x, b.y, !!b.loaded) + (drag ? '' : `<circle cx="${b.x + 26}" cy="${b.y - 40}" r="46" fill="transparent" class="brushHit"/>`);
    gBrush.querySelector('.brush').classList.toggle('lift', !!drag);
  }

  /* ───── 오른쪽 패널 ───── */
  function renderPanel() {
    document.querySelectorAll('#domPred .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.prediction));
    $('#domPredCard').classList.toggle('need', !S.prediction);
    $('#dCross').classList.toggle('locked', !S.prediction);
    $('#dMoreGen').disabled = !S.selfTested.length || A.busy;
    $('#dGenes').setAttribute('aria-pressed', S.showGenes);
    $('#dSwap').title = `지금은 ${NAME[donor()]}가 꽃가루를 줘요 (누르면 바꿈)`;
    const res = $('#domRes');
    if (!S.crossed) {
      $('#domResSub').textContent = '타가 수분을 하면 나타나요';
      res.innerHTML = '<li class="muted">어버이 꽃에 붓으로 꽃가루를 옮겨 보세요.</li>';
    } else {
      const ok = S.prediction === 'allRound';
      $('#domResSub').textContent = `잡종 1대 완두 ${NF1}개`;
      let h = `<li><b>모두 둥근 완두</b>가 나왔어요.</li>`;
      h += `<li class="${ok ? 'good' : 'warn'}">내 예측: ${esc(PRED[S.prediction] || '—')} ${ok ? '→ 결과와 같아요!' : '→ 결과와 달라요. 순종끼리 교배하면 잡종 1대에는 한쪽 형질만 나타나요.'}</li>`;
      h += `<li>유전자형 <b class="g">Rr</b> · 표현형 <b>둥근 완두</b></li>`;
      h += `<li>우성: <b>둥근 모양</b> / 열성: <b>주름진 모양</b></li>`;
      h += `<li class="muted">열성 유전자 r은 없어진 게 아니라 숨어 있어요${S.showGenes ? '' : ' (🧬 유전자 보기)'}</li>`;
      if (S.crossDonors.length > 1) h += `<li class="good">어느 쪽이 암술이든 잡종 1대는 모두 둥근 완두!</li>`;
      res.innerHTML = h;
    }
    renderTraits();
  }
  function renderTraits() {
    const box = $('#traits');
    box.innerHTML = TRAITS.map(t => {
      const open = S.traitsOpened.includes(t.id), crossing = A.crossingTrait === t.id;
      const al = k => {
        const dom = k === 0;
        const nm = dom ? t.a : t.b;
        return `<span class="al${open ? (dom ? ' dom' : ' rec') : ''}">${traitIcon(t.id, k)}<span class="an">${nm}${open ? `<i class="badge ${dom ? 'd' : 'r'}">${dom ? '우성' : '열성'}</i>` : ''}</span></span>`;
      };
      const pair = t.swap ? [al(1), al(0)] : [al(0), al(1)];
      return `<button class="trait${open ? ' open' : ''}${crossing ? ' crossing' : ''}" data-id="${t.id}" aria-label="${t.name} 교배하기">`
        + `<span class="tn">${t.name}${t.sym ? ` <em>${t.sym}</em>` : ''}<small>${open ? `잡종 1대 → ${t.a}` : crossing ? '교배 중…' : '눌러서 교배'}</small></span>`
        + `<span class="pair">${pair[0]}<b class="x">×</b>${pair[1]}</span></button>`;
    }).join('') + `<div class="tcount" id="tCount"></div>`;
    const k = S.traitsOpened.filter(t => t !== 'seedShape').length;
    $('#tCount').innerHTML = k >= 3 ? `<span>✓ 다른 형질<br>${k}가지 교배 완료</span>` : `<span>씨 모양 말고<br>3가지 이상 열기 (<b>${k}/3</b>)</span>`;
    $('#traitNote').hidden = !S.traitsOpened.length;
  }

  /* ───── 자가 수분 ───── */
  async function selfPollinate(k, quick = false) {
    const e = epoch;
    const x = L[k].x, an = D.anther(x, FY, FR), st = D.stigma(x, FY, FR);
    sfx.swish();
    // 꽃가루가 같은 꽃의 암술로
    await tween(quick ? 260 : 700, t => {
      let s = '';
      for (let i = 0; i < 6; i++) {
        const u = Math.min(1, Math.max(0, t * 1.4 - i * 0.07));
        const px = an.x + (st.x - an.x) * u + Math.sin(i * 2 + u * 6) * 4, py = an.y + (st.y - an.y) * u - Math.sin(u * Math.PI) * 22;
        s += `<circle cx="${px}" cy="${py}" r="2.6" fill="#f2c227" stroke="#b78d10" stroke-width=".8"/>`;
      }
      gFx.innerHTML = s;
    }, 'dom');
    if (e !== epoch) return;
    gFx.innerHTML = '';
    A.self[k] = 0; render();
    for (let i = 0; i < NSELF; i++) {
      await wait(quick ? 30 : 75, 'dom'); if (e !== epoch) return;
      A.self[k] = i + 1; A.newPea = [k, i]; render(); if (!quick || i % 2 === 0) sfx.pop(i);
    }
    A.newPea = null;
  }
  async function doSelf(k) {
    if (A.busy) return;
    A.busy = true; renderPanel();
    if (!S.selfTested.includes(k)) S.selfTested.push(k);
    S.generations = S.generations || 1;
    render();
    await selfPollinate(k);
    A.busy = false; renderPanel(); render();
    bubble($('#domBubble'), `${NAME[k]}를 자가 수분했더니 꼬투리 속 완두가 <b>모두 ${NAME[k]}</b>예요.`, 'ok', 3800);
    mark();
  }
  async function moreGenerations() {
    if (A.busy || !S.selfTested.length) return;
    A.busy = true; renderPanel();
    const e = epoch;
    for (let g = 0; g < 3; g++) {
      S.generations = Math.min(S.generations + 1, 9);
      render();
      await Promise.all(S.selfTested.map(k => selfPollinate(k, true)));
      if (e !== epoch) return;
    }
    A.busy = false; renderPanel(); render();
    bubble($('#domBubble'), `${S.generations}세대까지 자가 수분해도 같은 형질만 나와요 → <b>순종</b>`, 'ok', 4200);
    mark();
  }

  /* ───── 타가 수분 ───── */
  function needPredict() {
    if (S.prediction) return false;
    toast('먼저 ❷에서 잡종 1대가 어떤 모양일지 예측해 보세요', 2600);
    shake($('#domPredCard')); sfx.wrong();
    return true;
  }
  async function moveBrush(to, ms) {
    const from = { x: A.brush.x, y: A.brush.y };
    await tween(ms, t => { A.brush.x = from.x + (to.x - from.x) * t; A.brush.y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 30; renderBrush(); }, 'dom');
  }
  async function crossByButton() {
    if (A.busy || needPredict()) return;
    A.busy = true; renderPanel();
    const e = epoch, d = donor(), r = recip();
    const an = D.anther(L[d].x, FY, FR), st = D.stigma(L[r].x, FY, FR);
    await moveBrush(an, 600); if (e !== epoch) return;
    A.brush.loaded = d; sfx.swish(); renderBrush();
    await wait(200, 'dom'); if (e !== epoch) return;
    await moveBrush(st, 800); if (e !== epoch) return;
    await finishCross(d, e);
  }
  async function finishCross(d, e) {
    A.busy = true;
    sfx.brush();
    A.brush.loaded = null; A.arrow = d; A.crossing = d === 'RR' ? 'rr' : 'RR';
    A.f1 = 0; render(); renderPanel();
    bubble($('#domBubble'), `${NAME[d]}의 꽃가루를 ${NAME[A.crossing]}의 암술에 묻혔어요 — <b>타가 수분</b>`, '', 2600);
    await wait(500, 'dom'); if (e !== epoch) return;
    moveBrush(REST, 500);
    for (let i = 0; i < NF1; i++) {
      await wait(110, 'dom'); if (e !== epoch) return;
      A.f1 = i + 1; A.newPea = ['f1', i]; render(); sfx.pop(i + 2);
    }
    A.newPea = null;
    const first = !S.crossed;
    S.crossed = true;
    if (!S.crossDonors.includes(d)) S.crossDonors.push(d);
    if (!S.traitsOpened.includes('seedShape')) S.traitsOpened.push('seedShape');
    A.busy = false; render(); renderPanel();
    const ok = S.prediction === 'allRound';
    if (first) { ok ? sfx.ding() : sfx.wrong(); }
    else sfx.ding();
    bubble($('#domBubble'), S.crossDonors.length > 1 && !first ? '꽃가루를 준 쪽을 바꿔도 잡종 1대는 <b>모두 둥근 완두</b>예요.' : '잡종 1대는 <b>모두 둥근 완두</b>! 오른쪽 결과를 확인해요.', 'ok', 4200);
    mark();
  }

  /* ───── 붓 끌기 (Pointer Events) ───── */
  function nearFlower(p) {
    for (const k of ['RR', 'rr']) { const dx = p.x - L[k].x, dy = p.y - FY; if (dx * dx + dy * dy < (FR + 8) * (FR + 8)) return k; }
    return null;
  }
  svg.addEventListener('pointerdown', e => {
    if (ctx.app.locked) return;
    const hit = e.target.closest('.brush, .brushHit');
    const fl = e.target.closest('[data-flower]');
    if (hit) {
      if (A.busy) return;
      if (needPredict()) return;
      e.preventDefault();
      svg.setPointerCapture(e.pointerId);
      const p = svgPt(svg, e);
      drag = { dx: A.brush.x - p.x, dy: A.brush.y - p.y, id: e.pointerId };
      A.brush.loaded = null; sfx.tok(); renderBrush();
    } else if (fl && !A.busy) {
      sfx.tok();
      bubble($('#domBubble'), '꽃을 확대한 그림이에요. 붓을 끌어 <b>수술의 꽃가루</b>를 다른 그루의 <b>암술</b>에 묻혀 보세요.', '', 3600);
    }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag || ctx.app.locked) return;
    const p = svgPt(svg, e);
    A.brush.x = Math.max(20, Math.min(840, p.x + drag.dx));
    A.brush.y = Math.max(40, Math.min(450, p.y + drag.dy));
    const near = nearFlower(A.brush);
    if (near !== A.brushNear) { A.brushNear = near; render(); }
    if (near && !A.brush.loaded) { A.brush.loaded = near; sfx.swish(); toast(`${NAME[near]}의 꽃가루를 묻혔어요. 이제 다른 그루의 암술로!`, 2200); }
    else if (near && A.brush.loaded && near !== A.brush.loaded) {
      const d = A.brush.loaded; drag = null; A.brushNear = null;
      try { svg.releasePointerCapture(e.pointerId); } catch { /* 무시 */ }
      finishCross(d, epoch);
      return;
    }
    renderBrush();
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null; A.brushNear = null; render();
    if (!A.busy) { A.brush.loaded = null; moveBrush(REST, 350); sfx.tok(); }
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  /* ───── 7형질 카드 ───── */
  async function openTrait(id) {
    if (A.crossingTrait) return;
    const t = TRAITS.find(x => x.id === id);
    if (S.traitsOpened.includes(id)) { sfx.tok(); return; }
    if (id === 'seedShape') {
      toast('씨 모양은 왼쪽 그림에서 직접 타가 수분해 확인해요', 2600); sfx.tok(); return;
    }
    const e = epoch;
    A.crossingTrait = id; sfx.swish(); renderTraits();
    await wait(1000, 'dom');
    if (e !== epoch) return;
    A.crossingTrait = null;
    const first = !S.traitsOpened.length;
    S.traitsOpened.push(id);
    renderTraits(); sfx.ding(); setTimeout(() => sfx.badge(), 180);
    const card = document.querySelector(`.trait[data-id="${id}"]`); card && card.classList.add('flash');
    if (first) toast('💡 우성 = 잡종 1대에 나타나는 형질 (우수하다는 뜻이 아니에요)', 3800);
    else toast(`${t.name}: 잡종 1대에는 '${t.a}'만 나타나요 → ${t.a} 우성`, 2600);
    mark();
  }

  /* ───── 이벤트 ───── */
  const guard = fn => (...a) => { if (!ctx.app.locked) fn(...a); };
  $('#dSelfR').addEventListener('click', guard(() => doSelf('RR')));
  $('#dSelfW').addEventListener('click', guard(() => doSelf('rr')));
  $('#dMoreGen').addEventListener('click', guard(moreGenerations));
  $('#dCross').addEventListener('click', guard(crossByButton));
  $('#dSwap').addEventListener('click', guard(() => {
    if (A.busy) return;
    S.swapped = !S.swapped; sfx.tok(); render(); renderPanel();
    toast(`이제 ${NAME[donor()]}가 꽃가루를 주고, ${NAME[recip()]}가 꽃가루를 받아요`, 2600);
    mark();
  }));
  $('#dGenes').addEventListener('click', guard(() => { S.showGenes = !S.showGenes; sfx.tok(); render(); renderPanel(); mark(); }));
  $('#domPred').addEventListener('click', guard(e => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (S.crossed && S.prediction) { toast('이미 결과를 봤어요. 예측은 처음 고른 것을 그대로 둬요', 2400); sfx.tok(); return; }
    S.prediction = b.dataset.v; sfx.tok(); renderPanel();
    toast('예측했어요! 이제 붓으로 타가 수분해 확인해 봐요', 2400);
    mark();
  }));
  $('#traits').addEventListener('click', guard(e => { const b = e.target.closest('.trait'); if (b) openTrait(b.dataset.id); }));

  /* ───── 저장·복원·초기화 ───── */
  function finishState() {
    S.selfTested.forEach(k => { A.self[k] = NSELF; });
    A.f1 = S.crossed ? NF1 : 0;
    A.arrow = S.crossed ? (S.crossDonors[S.crossDonors.length - 1] || 'RR') : false;
    A.crossing = A.arrow ? (A.arrow === 'RR' ? 'rr' : 'RR') : null;
  }
  function reset() {
    epoch++; cancelTweens('dom'); drag = null;
    Object.assign(S, { selfTested: [], generations: 1, prediction: null, crossed: false, swapped: false, showGenes: false, traitsOpened: [], crossDonors: [] });
    Object.assign(A, { self: { RR: 0, rr: 0 }, f1: 0, arrow: false, busy: false, brush: { ...REST, loaded: null }, newPea: null, crossing: null, crossingTrait: null, brushNear: null });
    gFx.innerHTML = ''; render(); renderPanel();
  }
  function restore(d) {
    if (!d) return;
    S.selfTested = (d.selfTested || []).filter(k => k === 'RR' || k === 'rr');
    S.generations = Math.max(1, Math.min(9, +d.generations || 1));
    S.prediction = PRED[d.prediction] ? d.prediction : null;
    S.crossed = !!d.crossed; S.swapped = !!d.swapped; S.showGenes = !!d.showGenes;
    S.traitsOpened = (d.traitsOpened || []).filter(t => TIDS.includes(t));
    S.crossDonors = (d.crossDonors || []).filter(k => k === 'RR' || k === 'rr');
    if (S.crossed && !S.crossDonors.length) S.crossDonors = ['RR'];
    finishState();
  }
  return {
    S,
    init() { render(); renderPanel(); },
    onShow() { render(); },
    reset, restore,
    snapshot: () => ({ ...S, selfTested: [...S.selfTested], traitsOpened: [...S.traitsOpened], crossDonors: [...S.crossDonors] }),
    cancelDrag() { if (drag) endDrag(); },
    setQuality() { render(); },
    bridge: () => ({
      selfTested: [...S.selfTested],
      domPrediction: S.prediction,
      f1Shown: S.crossed,
      f1Phenotype: S.crossed ? '둥근 완두' : null,
      predictCorrect: S.crossed && S.prediction ? S.prediction === 'allRound' : null,
      traitsOpened: [...S.traitsOpened],
    }),
  };
}
