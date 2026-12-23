// ④ 독립의 법칙 — 잡종 1대 RrYy의 생식세포 4종류, 4×4 마름모 사각형 16칸, 표현형 세기, 모양·색깔 따로 세기
import { makeDraw, esc } from './draw.js';
import { makeTray } from './tray.js';

const GAMS = ['RY', 'Ry', 'rY', 'ry'];
const PIECES = ['RY', 'Ry', 'rY', 'ry', 'Rr', 'Yy', 'RrYy'];
const PHENO = [
  { k: 'roundYellow', name: '둥글고 노란색', w: false, c: 'Y' },
  { k: 'roundGreen', name: '둥글고 초록색', w: false, c: 'G' },
  { k: 'wrinkledYellow', name: '주름지고 노란색', w: true, c: 'Y' },
  { k: 'wrinkledGreen', name: '주름지고 초록색', w: true, c: 'G' },
];
// 마름모 배치 (viewBox 860×520)
const TX = 492, TY = 96, C = 72, K = Math.SQRT1_2;
const P = (x, y) => ({ x: TX + (x - y) * K, y: TY + (x + y) * K });
const F1 = { x: 122, y: 140 };
const GROW = [{ x: 44, y: 268 }, { x: 96, y: 268 }, { x: 148, y: 268 }, { x: 200, y: 268 }];
const ord = (a, b) => (a === a.toUpperCase() ? a + b : b + a);
const genoOf = (f, m) => ord(f[0], m[0]) + ord(f[1], m[1]);
const phenoOf = g => (g.includes('R') ? 'round' : 'wrinkled') + (g.includes('Y') ? 'Yellow' : 'Green');
const validGam = p => /^[Rr][Yy]$/.test(p);

export function createIndep(ctx) {
  const { sfx, toast, tween, wait, cancelTweens, mark, bubble, shake } = ctx;
  const D = makeDraw('in');
  const $ = s => document.querySelector(s);
  const svg = $('#indSvg');
  const blankCounts = () => ({ roundYellow: null, roundGreen: null, wrinkledYellow: null, wrinkledGreen: null });
  const S = { made: false, slotsF: [null, null, null, null], slotsM: [null, null, null, null], gamOk: false, filled: false, countsInput: blankCounts(), countOk: false, split: { shape: [null, null], color: [null, null] }, splitOk: false, viewMode: 'none' };
  const A = { making: false, madeShown: 4, pickF: -1, fillLevel: 7, hl: null, tip: null, wrongRows: [] };
  let epoch = 0;

  svg.innerHTML = D.defs() + '<g id="inBase"></g><g id="inFx"></g><g id="inTip"></g>';
  const gBase = svg.querySelector('#inBase'), gFx = svg.querySelector('#inFx'), gTip = svg.querySelector('#inTip');
  const cellG = (i, j) => (S.slotsF[i] && S.slotsM[j] ? genoOf(S.slotsF[i], S.slotsM[j]) : null);

  const tray = makeTray(ctx, {
    trayEl: $('#indTray'), svg,
    enabled: () => S.made && !S.gamOk,
    onPlace: placePiece,
    onClickSlot: id => {
      if (S.gamOk) return;
      const arr = id[0] === 'F' ? S.slotsF : S.slotsM, i = +id[1];
      if (arr[i]) { arr[i] = null; sfx.tok(); render(); renderPanel(); mark(); }
      else toast(S.made ? '아래 조각을 먼저 누르거나 끌어서 넣어요' : '먼저 [🧬 생식세포 만들기]를 눌러요', 2000);
    },
  });

  /* ───── 그리기 ───── */
  function render() {
    let s = '';
    // 위: 어버이 → 잡종 1대
    s += `<text x="14" y="22" class="lbl sm">어버이: <tspan class="b">둥글고 노란색(RRYY)</tspan> × <tspan class="b">주름지고 초록색(rryy)</tspan></text>`;
    s += `<text x="14" y="42" class="lbl sm">→ 생식세포 RY, ry → 잡종 1대 <tspan class="b">RrYy</tspan>(둥글고 노란색)</text>`;
    // 잡종 1대 세포
    s += `<circle cx="${F1.x}" cy="${F1.y}" r="58" fill="#fff8e6" stroke="#d8b46a" stroke-width="2.5"/>`;
    const lit = A.pick || '';
    const letter = (x, y, ch) => `<text x="${x}" y="${y}" class="gene${lit.includes(ch) ? ' lit' : ''}" text-anchor="middle" dominant-baseline="central">${ch}</text>`;
    s += `<text x="${F1.x}" y="${F1.y - 36}" class="lbl sm" text-anchor="middle">모양 유전자</text>` + letter(F1.x - 18, F1.y - 15, 'R') + letter(F1.x + 18, F1.y - 15, 'r');
    s += `<text x="${F1.x}" y="${F1.y + 17}" class="lbl sm" text-anchor="middle">색깔 유전자</text>` + letter(F1.x - 18, F1.y + 37, 'Y') + letter(F1.x + 18, F1.y + 37, 'y');
    s += `<text x="${F1.x}" y="${F1.y + 80}" class="lbl b" text-anchor="middle">잡종 1대 RrYy</text>`;
    if (S.made) {
      for (let k = 0; k < A.madeShown && k < 4; k++) s += D.gam(GROW[k].x, GROW[k].y, 22, GAMS[k], { fs: 15 });
      if (A.madeShown >= 4) s += `<text x="${F1.x}" y="${GROW[0].y + 42}" class="okt sm" text-anchor="middle">RY : Ry : rY : ry = 1 : 1 : 1 : 1</text>`;
    } else {
      s += `<text x="${F1.x}" y="${GROW[0].y}" class="lbl sm muted" text-anchor="middle">[🧬 생식세포 만들기]를</text><text x="${F1.x}" y="${GROW[0].y + 18}" class="lbl sm muted" text-anchor="middle">눌러 보세요</text>`;
    }
    // 아래 왼쪽: 표현형 범례
    PHENO.forEach((p, i) => {
      const y = 360 + i * 36, on = A.hl === p.k;
      s += `<g class="leg${on ? ' on' : ''}" data-leg="${p.k}"><rect x="8" y="${y - 16}" width="190" height="32" rx="9" class="legbg"/>${D.pea(30, y, 12, { w: p.w, c: p.c })}<text x="50" y="${y + 1}" class="lbl sm" dominant-baseline="central">${p.name}</text></g>`;
    });
    // 칸 16개
    const mode = S.viewMode;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const p = [P(j * C, i * C), P(j * C + C, i * C), P(j * C + C, i * C + C), P(j * C, i * C + C)];
      const c = P((j + 0.5) * C, (i + 0.5) * C);
      const g = S.filled && i + j < A.fillLevel ? cellG(i, j) : null;
      let cls = 'cell', extra = '';
      if (g) {
        const ph = phenoOf(g);
        if (A.hl && A.hl !== ph) cls += ' dim';
        if (mode === 'shape') extra = ph.startsWith('round') ? ' grpA' : ' grpB';
        if (mode === 'color') extra = ph.endsWith('Yellow') ? ' grpY' : ' grpG';
        if (A.newLevel === i + j) cls += ' pop';
      }
      s += `<g class="${cls}${extra}" data-cell="${i}${j}"><polygon points="${p.map(q => `${q.x},${q.y}`).join(' ')}" class="cellbg"/>`;
      if (g) {
        s += D.pea(c.x, c.y - 11, 13, { w: !g.includes('R'), c: g.includes('Y') ? 'Y' : 'G', seed: i * 4 + j });
        s += `<text x="${c.x}" y="${c.y + 17}" class="gene cg" text-anchor="middle" dominant-baseline="central">${g}</text>`;
      }
      s += '</g>';
    }
    // 생식세포 원
    for (let k = 0; k < 8; k++) {
      const fem = k < 4, n = k % 4;
      const c = fem ? P(-30, (n + 0.5) * C) : P((n + 0.5) * C, -30);
      const v = fem ? S.slotsF[n] : S.slotsM[n];
      s += `<g data-slot="${fem ? 'F' : 'M'}${n}" class="slot${v ? ' full' : ''}${S.gamOk ? ' fixed' : ''}"><circle cx="${c.x}" cy="${c.y}" r="27" fill="transparent"/>${D.gam(c.x, c.y, 20, v || '', { empty: !v, fs: 14 })}</g>`;
    }
    s += `<text x="${P(-30, 0).x - 26}" y="${P(-30, 0).y + 8}" class="lbl b" text-anchor="end">암 생식세포</text>`;
    s += `<text x="${P(0, -30).x + 26}" y="${P(0, -30).y + 8}" class="lbl b" text-anchor="start">수 생식세포</text>`;
    // 아래 오른쪽: 따로 보기 범례·꼬리표
    if (mode === 'shape') s += `<g transform="translate(700 400)"><rect x="-108" y="-34" width="216" height="62" rx="10" class="hbox"/><text y="-14" class="lbl sm" text-anchor="middle"><tspan class="cA">■</tspan> 둥근 완두 (색깔 무시)</text><text y="12" class="lbl sm" text-anchor="middle"><tspan class="cB">■</tspan> 주름진 완두 (색깔 무시)</text></g>`;
    if (mode === 'color') s += `<g transform="translate(700 400)"><rect x="-108" y="-34" width="216" height="62" rx="10" class="hbox"/><text y="-14" class="lbl sm" text-anchor="middle"><tspan class="cY">■</tspan> 노란색 완두 (모양 무시)</text><text y="12" class="lbl sm" text-anchor="middle"><tspan class="cG">■</tspan> 초록색 완두 (모양 무시)</text></g>`;
    if (S.countOk) {
      const t = countsTrue();
      s += `<g transform="translate(700 478)"><rect x="-120" y="-17" width="240" height="34" rx="17" class="okpill"/><text class="okt" text-anchor="middle" dominant-baseline="central" y="1">${t.roundYellow} : ${t.roundGreen} : ${t.wrinkledYellow} : ${t.wrinkledGreen}</text></g>`;
    }
    gBase.innerHTML = s;
    A.newLevel = -1;
  }
  function countsTrue() {
    const c = { roundYellow: 0, roundGreen: 0, wrinkledYellow: 0, wrinkledGreen: 0 };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const g = cellG(i, j); if (g) c[phenoOf(g)]++; }
    return c;
  }
  function renderPanel() {
    $('#iMake').disabled = A.making;
    $('#iMake').textContent = S.made ? '🧬 다시 보기' : '🧬 생식세포 만들기';
    $('#iGamCheck').disabled = !S.made || S.gamOk;
    $('#iFill').disabled = !S.gamOk || S.filled;
    const nF = S.slotsF.filter(Boolean).length + S.slotsM.filter(Boolean).length;
    $('#iGamSt').textContent = S.filled ? '✓ 16칸 완성' : S.gamOk ? '✓ 생식세포 통과' : S.made ? `채운 원 ${nF}/8` : '';
    $('#iCountCheck').disabled = !S.filled || S.countOk;
    $('#iSplitCheck').disabled = !S.filled || S.splitOk;
    $('#iViewShape').setAttribute('aria-pressed', S.viewMode === 'shape');
    $('#iViewColor').setAttribute('aria-pressed', S.viewMode === 'color');
    // 표현형 세기 표
    const box = $('#iCounts');
    if (!box.dataset.built) {
      box.innerHTML = PHENO.map(p => `<div class="crow" data-row="${p.k}"><button class="btn rowbtn" data-hl="${p.k}" aria-pressed="false"><svg viewBox="-14 -14 28 28" width="24" height="24" aria-hidden="true">${D.pea(0, 0, 11, { w: p.w, c: p.c })}</svg>${p.name}</button>`
        + `<span class="num"><button class="btn pm" data-d="-1" aria-label="${p.name} 하나 빼기">−</button><input type="number" inputmode="numeric" min="0" max="16" data-k="${p.k}" aria-label="${p.name} 칸 수" /><button class="btn pm" data-d="1" aria-label="${p.name} 하나 더하기">+</button><span class="u">칸</span></span></div>`).join('');
      box.dataset.built = '1';
    }
    box.querySelectorAll('.crow').forEach(r => {
      const k = r.dataset.row, inp = r.querySelector('input');
      const v = S.countsInput[k];
      if (document.activeElement !== inp) inp.value = v == null ? '' : v;
      const off = !S.filled || S.countOk;
      inp.dataset.off = off ? '1' : '0'; inp.disabled = off || ctx.app.locked;
      r.querySelectorAll('.pm').forEach(b => { b.disabled = off; });
      r.querySelector('.rowbtn').setAttribute('aria-pressed', A.hl === k);
      r.classList.toggle('wrong', A.wrongRows.includes(k));
      r.classList.toggle('ok', S.countOk);
    });
    [['#iS0', 'shape', 0], ['#iS1', 'shape', 1], ['#iS2', 'color', 0], ['#iS3', 'color', 1]].forEach(([id, a, b]) => {
      const inp = $(id), v = S.split[a][b];
      if (document.activeElement !== inp) inp.value = v == null ? '' : v;
      const off = !S.filled || S.splitOk;
      inp.dataset.off = off ? '1' : '0'; inp.disabled = off || ctx.app.locked;
    });
    tray.render(PIECES, S.gamOk ? '✓ 생식세포를 다 넣었어요. [▦ 16칸 채우기]를 눌러요'
      : S.made ? '생식세포 조각 — 한 변의 네 원에 서로 다른 생식세포를 넣어요 (끌거나, 누르고 원 누르기)'
        : '먼저 오른쪽 [🧬 생식세포 만들기]로 잡종 1대의 생식세포를 만들어요');
  }

  /* ───── ❶ 생식세포 만들기 (애니메이션) ───── */
  async function makeGametes() {
    if (A.making) return;
    A.making = true; S.made = true; A.madeShown = 0; renderPanel(); render();
    const e = epoch;
    for (let k = 0; k < 4; k++) {
      A.pick = GAMS[k]; render();
      const from = { x: F1.x, y: F1.y + 8 }, to = GROW[k];
      sfx.swish();
      await tween(560, t => {
        const x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t;
        gFx.innerHTML = D.gam(x, y, 12 + 10 * t, GAMS[k], { fs: 11 + 4 * t });
      }, 'ind');
      if (e !== epoch) return;
      gFx.innerHTML = ''; A.madeShown = k + 1; sfx.pop(k * 2); render();
    }
    A.pick = null; A.making = false; render(); renderPanel();
    bubble($('#indBubble'), '모양 유전자 하나(R 또는 r)와 색깔 유전자 하나(Y 또는 y)가 짝지어 <b>4종류</b>의 생식세포가 같은 비율로 만들어져요.', 'ok', 5200);
    mark();
  }

  /* ───── 조각 넣기 ───── */
  function placePiece(p, id) {
    if (S.gamOk) return false;
    if (!validGam(p)) {
      sfx.boing();
      bubble($('#indBubble'), `<b>${esc(p)}</b>는 들어갈 수 없어요. 생식세포에는 <b>모양 유전자 하나 + 색깔 유전자 하나</b>가 들어가요.`, 'warn', 4200);
      return false;
    }
    const arr = id[0] === 'F' ? S.slotsF : S.slotsM;
    arr[+id[1]] = p; sfx.snap(); render(); renderPanel(); mark();
    return true;
  }
  function checkGam() {
    if (S.gamOk) return;
    if ([...S.slotsF, ...S.slotsM].some(v => !v)) { toast('빈 원이 남아 있어요. 여덟 원을 모두 채워요', 2200); sfx.wrong(); return; }
    const ok = a => new Set(a).size === 4;
    if (!ok(S.slotsF) || !ok(S.slotsM)) {
      sfx.wrong();
      document.querySelectorAll('#indSvg .slot').forEach(el => { const f = el.dataset.slot[0] === 'F'; if (!ok(f ? S.slotsF : S.slotsM)) shake(el); });
      $('#iGamFb').textContent = '한 변의 네 원에는 서로 다른 생식세포가 하나씩 들어가요. 같은 것이 두 번 들어간 변이 있어요.';
      $('#iGamFb').className = 'fb warn';
      return;
    }
    S.gamOk = true;
    $('#iGamFb').textContent = '✓ 생식세포 4종류가 양쪽 변에 모두 들어갔어요. [▦ 16칸 채우기]를 눌러요.';
    $('#iGamFb').className = 'fb good';
    sfx.pass(); render(); renderPanel(); mark();
  }
  async function fill16() {
    if (!S.gamOk || S.filled) return;
    S.filled = true; A.fillLevel = 0; renderPanel();
    const e = epoch;
    for (let l = 0; l < 7; l++) {
      await wait(150, 'ind'); if (e !== epoch) return;
      A.fillLevel = l + 1; A.newLevel = l; render(); sfx.tick(); sfx.pop(l);
    }
    $('#iGamFb').textContent = '✓ 16칸을 채웠어요. 칸을 누르거나 올려 보면 어떻게 만들어졌는지 보여요.';
    sfx.chord(); renderPanel(); mark();
  }

  /* ───── 칸 풍선 ───── */
  function showTip(id) {
    if (!id || !S.filled) { gTip.innerHTML = ''; A.tip = null; return; }
    if (A.tip === id) return;
    A.tip = id;
    const i = +id[0], j = +id[1], g = cellG(i, j); if (!g) return;
    const c = P((j + 0.5) * C, (i + 0.5) * C);
    const txt = `암 ${S.slotsF[i]} + 수 ${S.slotsM[j]} → ${g}`;
    const w = 196, y = c.y - 58;
    gTip.innerHTML = `<g transform="translate(${Math.max(110, Math.min(750, c.x))} ${y})" class="tip"><rect x="${-w / 2}" y="-16" width="${w}" height="32" rx="10"/><text text-anchor="middle" dominant-baseline="central" y="1">${txt}</text></g>`;
  }
  svg.addEventListener('pointermove', e => { const c = e.target.closest('[data-cell]'); showTip(c ? c.dataset.cell : null); });
  svg.addEventListener('pointerleave', () => showTip(null));

  /* ───── ❸ 세기 ───── */
  function setHL(k) { A.hl = A.hl === k ? null : k; sfx.tok(); render(); renderPanel(); }
  function setCount(k, v) {
    S.countsInput[k] = v === '' || v == null || isNaN(v) ? null : Math.max(0, Math.min(16, Math.round(+v)));
    A.wrongRows = A.wrongRows.filter(x => x !== k);
    renderPanel(); mark();
  }
  function checkCount() {
    if (!S.filled || S.countOk) return;
    if (PHENO.some(p => S.countsInput[p.k] == null)) { toast('네 줄에 모두 칸 수를 적어요', 2200); sfx.wrong(); return; }
    const t = countsTrue();
    A.wrongRows = PHENO.filter(p => S.countsInput[p.k] !== t[p.k]).map(p => p.k);
    if (A.wrongRows.length) {
      sfx.wrong(); renderPanel();
      document.querySelectorAll('#iCounts .crow.wrong').forEach(r => shake(r));
      $('#iCountFb').textContent = '흔들린 줄을 다시 세어 봐요. 이름을 누르면 그 칸만 밝게 보여요.'; $('#iCountFb').className = 'fb warn';
      mark(); return;
    }
    S.countOk = true;
    $('#iCountFb').textContent = `✓ ${t.roundYellow} : ${t.roundGreen} : ${t.wrinkledYellow} : ${t.wrinkledGreen} (16칸에서 기대되는 비)`; $('#iCountFb').className = 'fb good';
    sfx.pass(); render(); renderPanel(); mark();
  }
  /* ───── ❹ 따로 세기 ───── */
  function setView(m) { S.viewMode = S.viewMode === m ? 'none' : m; A.hl = null; sfx.tok(); render(); renderPanel(); mark(); }
  const sameRatio = (a, b, x, y) => a > 0 && b > 0 && a * y === b * x;
  function checkSplit() {
    if (!S.filled || S.splitOk) return;
    const [a, b] = S.split.shape, [c, d] = S.split.color;
    if ([a, b, c, d].some(v => v == null)) { toast('빈칸 네 개를 모두 채워요', 2200); sfx.wrong(); return; }
    const t = countsTrue();
    const shapeOk = sameRatio(a, b, t.roundYellow + t.roundGreen, t.wrinkledYellow + t.wrinkledGreen);
    const colorOk = sameRatio(c, d, t.roundYellow + t.wrinkledYellow, t.roundGreen + t.wrinkledGreen);
    if (!shapeOk || !colorOk) {
      sfx.wrong();
      if (!shapeOk) shake($('#iS0').closest('label'));
      if (!colorOk) shake($('#iS2').closest('label'));
      $('#iSplitFb').textContent = `${!shapeOk ? '[모양만 보기]' : '[색깔만 보기]'}를 눌러 두 무리의 칸 수를 세어 봐요.`; $('#iSplitFb').className = 'fb warn';
      mark(); return;
    }
    S.splitOk = true;
    $('#iSplitFb').textContent = '✓ 모양과 색깔은 서로 영향을 주지 않고 따로 3 : 1 → 독립의 법칙'; $('#iSplitFb').className = 'fb good';
    sfx.pass(); renderPanel(); mark();
  }

  /* ───── 이벤트 ───── */
  const guard = fn => (...a) => { if (!ctx.app.locked) fn(...a); };
  $('#iMake').addEventListener('click', guard(makeGametes));
  $('#iGamCheck').addEventListener('click', guard(checkGam));
  $('#iFill').addEventListener('click', guard(fill16));
  $('#iCountCheck').addEventListener('click', guard(checkCount));
  $('#iSplitCheck').addEventListener('click', guard(checkSplit));
  $('#iViewShape').addEventListener('click', guard(() => setView('shape')));
  $('#iViewColor').addEventListener('click', guard(() => setView('color')));
  $('#iCounts').addEventListener('click', guard(e => {
    const hb = e.target.closest('[data-hl]'); if (hb) { if (!S.filled) { toast('16칸을 먼저 채우면 그 표현형 칸만 밝게 볼 수 있어요', 2200); sfx.tok(); return; } setHL(hb.dataset.hl); return; }
    const pm = e.target.closest('.pm'); if (!pm) return;
    const k = pm.closest('.crow').dataset.row;
    setCount(k, Math.max(0, Math.min(16, (S.countsInput[k] ?? 0) + +pm.dataset.d))); sfx.tick();
  }));
  $('#iCounts').addEventListener('input', guard(e => { const i = e.target.closest('input'); if (i) { const v = i.value.trim(); S.countsInput[i.dataset.k] = v === '' ? null : Math.max(0, Math.min(16, Math.round(+v) || 0)); A.wrongRows = A.wrongRows.filter(x => x !== i.dataset.k); mark(); } }));
  $('#iCounts').addEventListener('change', guard(() => renderPanel()));
  [['#iS0', 'shape', 0], ['#iS1', 'shape', 1], ['#iS2', 'color', 0], ['#iS3', 'color', 1]].forEach(([id, a, b]) => {
    $(id).addEventListener('input', guard(e => { const v = e.target.value.trim(); S.split[a][b] = v === '' ? null : Math.max(0, Math.min(16, Math.round(+v) || 0)); mark(); }));
    $(id).addEventListener('keydown', e => { if (e.key === 'Enter') checkSplit(); });
  });
  svg.addEventListener('click', guard(e => {
    const lg = e.target.closest('[data-leg]'); if (lg && S.filled) { setHL(lg.dataset.leg); return; }
    const c = e.target.closest('[data-cell]'); if (c) showTip(c.dataset.cell);
  }));

  /* ───── 저장·복원 ───── */
  function reset() {
    epoch++; cancelTweens('ind'); tray.cancel(); tray.clearSel();
    Object.assign(S, { made: false, slotsF: [null, null, null, null], slotsM: [null, null, null, null], gamOk: false, filled: false, countsInput: blankCounts(), countOk: false, split: { shape: [null, null], color: [null, null] }, splitOk: false, viewMode: 'none' });
    Object.assign(A, { making: false, madeShown: 4, pick: null, fillLevel: 7, hl: null, tip: null, wrongRows: [] });
    ['#iGamFb', '#iCountFb', '#iSplitFb'].forEach(s => { $(s).textContent = ''; });
    gFx.innerHTML = ''; gTip.innerHTML = '';
    render(); renderPanel();
  }
  function restore(d) {
    if (!d) return;
    const g4 = a => { const r = (Array.isArray(a) ? a : []).slice(0, 4).map(p => (GAMS.includes(p) ? p : null)); while (r.length < 4) r.push(null); return r; };
    const num = v => (v == null || v === '' || isNaN(v) ? null : Math.max(0, Math.min(16, Math.round(+v))));
    S.made = !!d.made || !!d.gamOk;
    S.slotsF = g4(d.slotsF); S.slotsM = g4(d.slotsM);
    S.gamOk = !!d.gamOk && new Set(S.slotsF).size === 4 && new Set(S.slotsM).size === 4 && !S.slotsF.includes(null) && !S.slotsM.includes(null);
    S.filled = !!d.filled && S.gamOk;
    const ci = d.countsInput || {};
    S.countsInput = { roundYellow: num(ci.roundYellow), roundGreen: num(ci.roundGreen), wrinkledYellow: num(ci.wrinkledYellow), wrinkledGreen: num(ci.wrinkledGreen) };
    S.countOk = !!d.countOk && S.filled;
    const sp = d.split || {};
    S.split = { shape: [num(sp.shape?.[0]), num(sp.shape?.[1])], color: [num(sp.color?.[0]), num(sp.color?.[1])] };
    S.splitOk = !!d.splitOk && S.filled;
    S.viewMode = ['shape', 'color'].includes(d.viewMode) ? d.viewMode : 'none';
    if (S.gamOk) $('#iGamFb').textContent = S.filled ? '✓ 16칸을 채웠어요.' : '✓ 생식세포 4종류가 양쪽 변에 모두 들어갔어요.';
    if (S.countOk) $('#iCountFb').textContent = '✓ 표현형 칸 수를 모두 맞게 셌어요.';
    if (S.splitOk) $('#iSplitFb').textContent = '✓ 모양과 색깔은 서로 영향을 주지 않고 따로 3 : 1 → 독립의 법칙';
    ['#iGamFb', '#iCountFb', '#iSplitFb'].forEach(s => { if ($(s).textContent) $(s).className = 'fb good'; });
  }
  return {
    S,
    init() { render(); renderPanel(); },
    onShow() { render(); renderPanel(); },
    reset, restore,
    snapshot: () => JSON.parse(JSON.stringify(S)),
    onKey(e) { if (e.key === 'Escape') tray.clearSel(); },
    cancelDrag() { tray.cancel(); },
    setQuality() { render(); },
    bridge: () => ({
      indepGametesOk: S.gamOk, indepFilled: S.filled,
      phenoCountsInput: { ...S.countsInput },
      splitInput: { shape: [...S.split.shape], color: [...S.split.color] },
    }),
  };
}
