// ② 에너지 표 — 측정한 평균 속력·질량으로 높이 0·50·100 cm의 에너지 계산 (교과서 216쪽 정리하기)
// 판정은 학생이 ①에서 측정한 값에서 바로 계산함: 위치 에너지 9.8mh, 운동 에너지 ½mv², 허용 범위 ±0.002 J
import { BALL_NAME } from './lab.js';

const H_CM = [0, 50, 100];                       // 배열 순서: [0 cm, 50 cm, 100 cm]
const ROWS = [2, 1, 0];                          // 화면은 위에서부터 100 → 50 → 0 cm
const COLS = [
  { k: 'ek', name: '운동 에너지' },
  { k: 'ep', name: '중력에 의한 위치 에너지' },
  { k: 'em', name: '역학적 에너지' },
];
const TOL = 0.002 + 1e-9;
const blankT = () => ({ ek: ['', '', ''], ep: ['', '', ''], em: ['', '', ''] });
const blankOk = () => ({ ek: [null, null, null], ep: [null, null, null], em: [null, null, null] });
const num = s => { const t = String(s ?? '').trim().replace(',', '.'); if (t === '' || !/^-?\d*\.?\d+$|^-?\d+\.$/.test(t)) return null; return parseFloat(t); };

export function createTable(ctx) {
  const { app, sfx, mark, lab } = ctx;
  const $ = s => document.querySelector(s);
  const S = { inp: { small: blankT(), large: blankT() }, ok: { small: blankOk(), large: blankOk() }, everDone: { ek: false, ep: false, em: false } };
  let lastInput = null;
  const calc = { cur: '0', acc: null, op: null, fresh: true };

  const ball = () => lab.S.ball;
  const ready = (b = ball()) => { const x = lab.S.balls[b]; return x.avg50 != null && x.avg0 != null && x.mass != null; };
  const colDone = (b, k) => S.ok[b][k].every(v => v === true);
  const allDone = (b = ball()) => COLS.every(c => colDone(b, c.k));

  /** 측정값으로 계산한 기준값(판정용) */
  function expect(b, k, i) {
    const x = lab.S.balls[b], m = x.mass / 1000;
    const v = [x.avg0, x.avg50, 0][i];
    const ek = 0.5 * m * v * v, ep = 9.8 * m * (H_CM[i] / 100);
    if (k === 'ek') return ek;
    if (k === 'ep') return ep;
    const a = num(S.inp[b].ek[i]), c = num(S.inp[b].ep[i]);
    if (S.ok[b].ek[i] && S.ok[b].ep[i] && a != null && c != null) return a + c;
    return ek + ep;
  }

  function build() {
    const head = `<thead><tr><th class="hcol">높이<small>(cm)</small></th>${COLS.map(c => `<th>${c.name}<small>(J)</small></th>`).join('')}</tr></thead>`;
    const body = ROWS.map(i => `<tr><th class="hcol">${H_CM[i]}</th>${COLS.map(c => `<td><div class="cell"><input type="text" inputmode="decimal" autocomplete="off" data-k="${c.k}" data-i="${i}" aria-label="높이 ${H_CM[i]} cm ${c.name}(J)" placeholder="?"/><i class="mk" data-mk="${c.k}${i}"></i></div></td>`).join('')}</tr>`).join('');
    const foot = `<tfoot><tr><th></th>${COLS.map(c => `<td><button class="btn chk" data-chk="${c.k}" aria-label="${c.name} 열 확인">확인</button></td>`).join('')}</tr></tfoot>`;
    $('#eTable').innerHTML = head + `<tbody>${body}</tbody>` + foot;
    $('#eTable').addEventListener('input', e => {
      const inp = e.target.closest('input'); if (!inp || app.locked) return;
      const b = ball(), k = inp.dataset.k, i = +inp.dataset.i;
      S.inp[b][k][i] = inp.value.slice(0, 10);
      S.ok[b][k][i] = null;
      if (k !== 'em') S.ok[b].em[i] = null;
      renderMarks(); mark();
    });
    $('#eTable').addEventListener('focusin', e => { const inp = e.target.closest('input'); if (inp) { lastInput = inp; renderMarks(); } });
    $('#eTable').addEventListener('keydown', e => {
      const inp = e.target.closest('input'); if (!inp || e.key !== 'Enter') return;
      e.preventDefault(); check(inp.dataset.k);
    });
    $('#eTable').addEventListener('click', e => { const b = e.target.closest('[data-chk]'); if (b) check(b.dataset.chk); });
  }

  function check(k) {
    if (app.locked) return;
    const b = ball();
    if (!ready(b)) { sfx.wrong(); return; }
    const col = COLS.find(c => c.k === k);
    const vals = S.inp[b][k];
    if (vals.some(v => num(v) == null)) {
      $('#tFb').className = 'fb warn';
      $('#tFb').textContent = `${col.name} 칸 3개를 모두 숫자로 채운 뒤 확인해요.`;
      sfx.wrong(); return;
    }
    let good = 0;
    for (let i = 0; i < 3; i++) { const ok = Math.abs(num(vals[i]) - expect(b, k, i)) <= TOL; S.ok[b][k][i] = ok; if (ok) good++; }
    if (good === 3) {
      S.everDone[k] = true;
      sfx.ok();
      $('#tFb').className = 'fb good';
      $('#tFb').textContent = `${col.name} 열 ✓ — 세 칸 모두 맞았어요.${allDone(b) ? ' 표 완성! 오른쪽 그래프를 봐요.' : ''}`;
    } else {
      sfx.bad();
      $('#tFb').className = 'fb warn';
      const tips = { ek: '½ × 질량(kg) × 속력². 질량을 kg으로 바꿨는지, 속력을 제곱했는지 확인해요.', ep: '9.8 × 질량(kg) × 높이(m). 높이를 m로 바꿨는지(50 cm = 0.5 m) 확인해요.', em: '같은 줄의 운동 에너지와 위치 에너지를 더해요.' };
      $('#tFb').textContent = `주황색 칸을 다시 계산해요. ${tips[k]} (소수 셋째 자리까지)`;
    }
    renderMarks(); renderChart(); mark();
  }

  function renderMarks() {
    const b = ball(), on = ready(b);
    document.querySelectorAll('#eTable input').forEach(inp => {
      const k = inp.dataset.k, i = +inp.dataset.i;
      if (document.activeElement !== inp && inp.value !== S.inp[b][k][i]) inp.value = S.inp[b][k][i];
      const off = !on;
      inp.dataset.off = off ? '1' : '0';
      inp.disabled = off || app.locked;
      const ok = S.ok[b][k][i];
      inp.classList.toggle('ok', ok === true); inp.classList.toggle('no', ok === false);
      inp.classList.toggle('last', lastInput === inp);
      const mk = document.querySelector(`[data-mk="${k}${i}"]`);
      mk.textContent = ok === true ? '✓' : ok === false ? '다시' : '';
      mk.className = 'mk' + (ok === true ? ' ok' : ok === false ? ' no' : '');
    });
    document.querySelectorAll('[data-chk]').forEach(bt => { bt.disabled = !on; bt.classList.toggle('done', colDone(b, bt.dataset.chk)); });
  }

  function renderSummary() {
    const b = ball(), x = lab.S.balls[b];
    $('#tbSmall').setAttribute('aria-pressed', b === 'small');
    $('#tbLarge').setAttribute('aria-pressed', b === 'large');
    $('#tbSmall').classList.toggle('done', allDone('small'));
    $('#tbLarge').classList.toggle('done', allDone('large'));
    const on = ready(b);
    $('#tNeed').hidden = on;
    $('#tNeed').innerHTML = `<b>${BALL_NAME[b]}</b>: ① 낙하 실험에서 <b>5회 측정·평균</b>과 <b>질량 측정</b>을 먼저 해요. <span class="muted">(${x.avg50 != null ? '평균 ✓' : '평균 ○'} · ${x.mass != null ? '질량 ✓' : '질량 ○'})</span>`;
    $('#sumMass').innerHTML = x.mass == null ? '—' : `${x.mass.toFixed(1)} g = <b>${(x.mass / 1000).toFixed(3)} kg</b>`;
    $('#sumV50').innerHTML = x.avg50 == null ? '—' : `<b>${x.avg50.toFixed(2)}</b> m/s`;
    $('#sumV0').innerHTML = x.avg0 == null ? '—' : `<b>${x.avg0.toFixed(2)}</b> m/s`;
    $('#tTitle').textContent = `${BALL_NAME[b]}의 역학적 에너지 (기준면: 0 cm 지점)`;
  }

  function renderChart() {
    const b = ball(), done = allDone(b);
    $('#chartEmpty').hidden = done;
    $('#chartBox').hidden = !done;
    if (!done) {
      const n = COLS.filter(c => colDone(b, c.k)).length;
      $('#chartEmptyN').textContent = `${n}/3 열 완성`;
      return;
    }
    const I = S.inp[b];
    const ek = [0, 1, 2].map(i => num(I.ek[i])), ep = [0, 1, 2].map(i => num(I.ep[i])), em = [0, 1, 2].map(i => num(I.em[i]));
    const max = Math.max(...em, ...ep.map((v, i) => v + ek[i])) / 0.85 || 1;
    const W = 360, H = 190, base = 162, top = 26, bh = v => (v / max) * (base - top);
    let s = `<line x1="40" x2="${W - 6}" y1="${base}" y2="${base}" stroke="#7d8a97"/>`;
    s += `<text x="34" y="${base + 4}" class="ax" text-anchor="end">0</text><text x="34" y="${top + 4}" class="ax" text-anchor="end">${max.toFixed(3)}</text><line x1="40" x2="40" y1="${top}" y2="${base}" stroke="#7d8a97"/><text x="46" y="${top - 10}" class="ax">(J)</text>`;
    [2, 1, 0].forEach((i, n) => {
      const x = 74 + n * 98, w = 54;
      const hp = bh(ep[i]), hk = bh(ek[i]);
      s += `<rect x="${x}" y="${base - hp}" width="${w}" height="${hp}" fill="#7cc4ef"/>`;
      s += `<rect x="${x}" y="${base - hp - hk}" width="${w}" height="${hk}" fill="#f6b98a"/>`;
      s += `<rect x="${x}" y="${base - hp - hk}" width="${w}" height="${hp + hk}" fill="none" stroke="#3c4a58" stroke-width="1.2"/>`;
      s += `<text x="${x + w / 2}" y="${base - hp - hk - 5}" class="bv" text-anchor="middle">${em[i].toFixed(3)}</text>`;
      s += `<text x="${x + w / 2}" y="${base + 18}" class="bl" text-anchor="middle">${H_CM[i]} cm</text>`;
    });
    $('#eChart').innerHTML = s;
    const d1p = ep[2] - ep[1], d1k = ek[1] - ek[2], d2p = ep[1] - ep[0], d2k = ek[0] - ek[1];
    $('#dCards').innerHTML = `
      <div class="dcard"><b>100 cm → 50 cm</b><span><i class="cp"></i>감소한 위치 에너지 <em>${d1p.toFixed(3)} J</em></span><span><i class="ck"></i>증가한 운동 에너지 <em>${d1k.toFixed(3)} J</em></span></div>
      <div class="dcard"><b>50 cm → 0 cm</b><span><i class="cp"></i>감소한 위치 에너지 <em>${d2p.toFixed(3)} J</em></span><span><i class="ck"></i>증가한 운동 에너지 <em>${d2k.toFixed(3)} J</em></span></div>`;
  }

  /* ───────── 계산기 ───────── */
  const KEYS = ['7', '8', '9', '÷', 'C', '4', '5', '6', '×', '⌫', '1', '2', '3', '−', 'x²', '0', '.', '=', '+', 'put'];
  const fmtN = v => { if (!isFinite(v)) return '오류'; const s = Number(v.toPrecision(10)).toString(); return s.length > 12 ? v.toExponential(5) : s; };
  function apply(a, b, op) { return op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : op === '÷' ? a / b : b; }
  function press(k) {
    if (app.locked) return;
    const c = calc;
    if (/^[0-9]$/.test(k)) { c.cur = c.fresh || c.cur === '0' ? k : (c.cur.length < 12 ? c.cur + k : c.cur); c.fresh = false; }
    else if (k === '.') { if (c.fresh) { c.cur = '0.'; c.fresh = false; } else if (!c.cur.includes('.')) c.cur += '.'; }
    else if (k === 'C') { Object.assign(c, { cur: '0', acc: null, op: null, fresh: true }); }
    else if (k === '⌫') { if (!c.fresh) { c.cur = c.cur.length > 1 ? c.cur.slice(0, -1) : '0'; } }
    else if (k === 'x²') { const v = parseFloat(c.cur); c.cur = fmtN(v * v); c.fresh = true; }
    else if (['+', '−', '×', '÷'].includes(k)) {
      const v = parseFloat(c.cur);
      if (c.op && !c.fresh) { c.acc = apply(c.acc, v, c.op); c.cur = fmtN(c.acc); } else if (c.acc == null || !c.op) c.acc = v;
      c.op = k; c.fresh = true;
    } else if (k === '=') {
      if (c.op) { const v = parseFloat(c.cur); c.cur = fmtN(apply(c.acc, v, c.op)); c.acc = null; c.op = null; c.fresh = true; }
    } else if (k === 'put') { putToCell(); return; }
    sfx.key();
    renderCalc();
  }
  function renderCalc() {
    $('#cDisp').textContent = calc.cur;
    $('#cOp').textContent = calc.op && calc.acc != null ? `${fmtN(calc.acc)} ${calc.op}` : '';
  }
  function putToCell() {
    const b = ball();
    if (!ready(b)) { sfx.wrong(); return; }
    let inp = lastInput && lastInput.isConnected && !lastInput.disabled ? lastInput : [...document.querySelectorAll('#eTable input')].find(i => !i.value && !i.disabled);
    if (!inp) { sfx.wrong(); $('#tFb').className = 'fb warn'; $('#tFb').textContent = '먼저 값을 넣을 표 칸을 눌러 골라요.'; return; }
    const v = calc.cur === '오류' ? '' : calc.cur;
    inp.value = v;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    sfx.tok();
    inp.classList.remove('flash'); void inp.offsetWidth; inp.classList.add('flash');
    $('#tFb').className = 'fb'; $('#tFb').textContent = `계산기 값 ${v}을(를) 칸에 넣었어요. 필요하면 소수 셋째 자리로 고쳐 써요.`;
  }

  function init() {
    build();
    $('#calcKeys').innerHTML = KEYS.map(k => `<button class="btn ck${/[0-9.]/.test(k) ? ' n' : k === 'put' ? ' put' : ' o'}" data-key="${k}" ${k === 'put' ? 'title="계산 결과를 고른 표 칸에 넣어요"' : `aria-label="계산기 ${k}"`}>${k === 'put' ? '⤴ 칸에 넣기' : k}</button>`).join('');
    $('#calcKeys').addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) press(b.dataset.key); });
    $('#tbSmall').addEventListener('click', () => ctx.setBall('small'));
    $('#tbLarge').addEventListener('click', () => ctx.setBall('large'));
    renderAll();
  }
  function onKey(e) {
    if (e.target.closest('input')) return;
    const map = { '/': '÷', '*': '×', '-': '−', '+': '+', Enter: '=', '=': '=', Backspace: '⌫', Escape: null, c: 'C', C: 'C' };
    if (/^[0-9.]$/.test(e.key)) press(e.key);
    else if (map[e.key]) { e.preventDefault(); press(map[e.key]); }
  }
  function renderAll() { renderSummary(); renderMarks(); renderChart(); renderCalc(); }

  function reset() {
    S.inp = { small: blankT(), large: blankT() }; S.ok = { small: blankOk(), large: blankOk() };
    Object.assign(calc, { cur: '0', acc: null, op: null, fresh: true });
    $('#tFb').textContent = ''; renderAll();
  }
  function snapshot() { return { inp: S.inp, ok: S.ok, everDone: S.everDone }; }
  function restore(d) {
    if (!d) return;
    for (const b of ['small', 'large']) {
      if (d.inp && d.inp[b]) for (const c of COLS) if (Array.isArray(d.inp[b][c.k])) S.inp[b][c.k] = d.inp[b][c.k].map(v => String(v ?? '').slice(0, 10));
      if (d.ok && d.ok[b]) for (const c of COLS) if (Array.isArray(d.ok[b][c.k])) S.ok[b][c.k] = d.ok[b][c.k].map(v => (v === true ? true : v === false ? false : null));
    }
    if (d.everDone) Object.assign(S.everDone, d.everDone);
  }
  function bridge() {
    const conv = b => Object.fromEntries(COLS.map(c => [c.k, S.inp[b][c.k].map(num)]));
    const b = ball();
    return { table: { small: conv('small'), large: conv('large') }, tableOk: COLS.reduce((n, c) => n + S.ok[b][c.k].filter(v => v === true).length, 0) };
  }
  const firstEmpty = k => { const b = ball(); for (const i of ROWS) if (S.ok[b][k][i] !== true) return document.querySelector(`#eTable input[data-k="${k}"][data-i="${i}"]`); return null; };
  const filled = k => S.inp[ball()][k].every(v => num(v) != null);

  return { S, init, onShow: renderAll, renderAll, reset, snapshot, restore, bridge, onKey, ready, firstEmpty, filled, colDone, allDone };
}
