// ② 분리의 법칙 — 바둑알 모의 실험 (암술·수술 주머니, 20회 기록표, 누적 결과·그래프)
import { makeDraw } from './draw.js';

const BAG = { f: { x: 190, y: 168, fill: '#7cb872', edge: '#3d7a3a', name: '암술 주머니', sub: 'Rr 어버이(암)' }, m: { x: 670, y: 168, fill: '#f0a9c1', edge: '#b5577a', name: '수술 주머니', sub: 'Rr 어버이(수)' } };
const MID = { x: 430, y: 160 };
const MENDEL = 5474 / 1850;   // 멘델 실험 잡종 2대: 둥근 5474개, 주름진 1850개
const geno = (f, m) => (f === 'R' || m === 'R' ? (f === 'R' && m === 'R' ? 'RR' : 'Rr') : 'rr');
const fmt1 = v => (Math.round(v * 10) / 10).toFixed(1);

export function createSeg(ctx) {
  const { sfx, toast, tween, wait, cancelTweens, mark, shake } = ctx;
  const D = makeDraw('sg');
  const $ = s => document.querySelector(s);
  const svg = $('#segSvg');
  const S = { table20: [], counts: { RR: 0, Rr: 0, rr: 0 }, history: [], meaning: { draw: null, join: null } };
  const A = { busy: false, last: null, stones: null, wiggle: null, fast: 0 };
  let epoch = 0, chart = null, chartDirty = true, lastChart = 0;
  const api = {};

  svg.innerHTML = D.defs() + '<g id="sgBase"></g><g id="sgFx"></g>';
  const gBase = svg.querySelector('#sgBase'), gFx = svg.querySelector('#sgFx');
  const total = () => S.counts.RR + S.counts.Rr + S.counts.rr;
  const round = () => S.counts.RR + S.counts.Rr;
  const ratio = () => (S.counts.rr ? round() / S.counts.rr : null);

  /* ───── 무대 ───── */
  function render() {
    let s = '';
    s += `<text x="16" y="28" class="ttl" text-anchor="start">잡종 1대(Rr)를 자가 수분하면?</text>`;
    s += `<g transform="translate(300 22)">${D.pea(0, 0, 11, { c: 'Y' })}<text x="16" y="1" class="gene sm" dominant-baseline="central">Rr</text><text x="48" y="1" class="lbl" dominant-baseline="central">×</text>${D.pea(74, 0, 11, { c: 'Y' })}<text x="90" y="1" class="gene sm" dominant-baseline="central">Rr</text></g>`;
    for (const k of ['f', 'm']) {
      const b = BAG[k];
      const wig = A.wiggle ? Math.sin(A.wiggle * Math.PI * 6) * 4 * (1 - A.wiggle) : 0;
      s += `<g data-bag="${k}" class="bagHit" transform="rotate(${k === 'f' ? wig : -wig} ${b.x} ${b.y + 70})">${D.bag(b.x, b.y, 170, 150, b.fill, b.edge)}`
        + `<text x="${b.x}" y="${b.y + 28}" class="bagtxt" text-anchor="middle">흰 R 1개 · 검은 r 1개</text></g>`;
      s += `<text x="${b.x}" y="${b.y + 100}" class="ttl sm" text-anchor="middle">${b.name}</text>`
        + `<text x="${b.x}" y="${b.y + 120}" class="lbl sm" text-anchor="middle">꺼낸 알 = ${b.sub}</text>`;
    }
    // 가운데: 수정
    s += `<circle cx="${MID.x}" cy="${MID.y}" r="64" fill="#fffaf0" stroke="#e5c98a" stroke-dasharray="6 5"/>`;
    if (A.last) {
      const g = geno(A.last.f, A.last.m), w = g === 'rr';
      s += `<g class="${A.lastNew ? 'pop' : ''}" style="transform-origin:${MID.x}px ${MID.y}px">${D.pea(MID.x, MID.y - 6, 28, { w, c: 'Y', seed: 2 })}</g>`;
      s += `<text x="${MID.x}" y="${MID.y + 46}" class="gene" text-anchor="middle">${g}</text>`;
      s += `<text x="${MID.x}" y="${MID.y + 86}" class="lbl" text-anchor="middle">${w ? '주름진 완두' : '둥근 완두'}</text>`;
    } else {
      s += `<text x="${MID.x}" y="${MID.y - 6}" class="lbl muted" text-anchor="middle">주머니를 누르면</text><text x="${MID.x}" y="${MID.y + 14}" class="lbl muted" text-anchor="middle">알이 여기서 만나요</text>`;
      s += `<text x="${MID.x}" y="${MID.y + 86}" class="lbl sm muted" text-anchor="middle">(수정 → 자손 완두)</text>`;
    }
    s += `<text x="${MID.x}" y="${MID.y - 74}" class="lbl sm" text-anchor="middle">수정</text>`;
    gBase.innerHTML = s;
    A.lastNew = false;
  }
  function renderStones() {
    if (!A.stones) { gFx.innerHTML = ''; return; }
    gFx.innerHTML = A.stones.map(st => D.stone(st.x, st.y, 17, st.a)).join('') + (A.spark ? `<circle cx="${MID.x}" cy="${MID.y}" r="${20 + A.spark * 50}" fill="none" stroke="#f2b84b" stroke-width="${4 * (1 - A.spark)}" opacity="${1 - A.spark}"/>` : '');
  }

  /* ───── 기록표 (10칸 × 2줄) ───── */
  function renderTable(flashIdx = -1) {
    const rows = [['암 생식세포 유전자', r => r.f], ['수 생식세포 유전자', r => r.m], ['자손의 유전자형', r => geno(r.f, r.m)], ['표현형', r => geno(r.f, r.m) === 'rr' ? 'W' : 'R']];
    let h = '';
    for (let b = 0; b < 2; b++) {
      h += `<table class="rt"><thead><tr><th>횟수</th>${Array.from({ length: 10 }, (_, i) => `<th>${b * 10 + i + 1}</th>`).join('')}</tr></thead><tbody>`;
      for (const [name, fn] of rows) {
        h += `<tr><th>${name}</th>`;
        for (let i = 0; i < 10; i++) {
          const idx = b * 10 + i, r = S.table20[idx];
          const cls = (idx === flashIdx ? 'new ' : '') + (r ? '' : 'empty') + (idx === S.table20.length ? ' next' : '');
          let v = '';
          if (r) {
            v = fn(r);
            if (v === 'W' || v === 'R') v = `<span class="ph">${miniPea(v === 'W')}${v === 'W' ? '주름진' : '둥근'}</span>`;
            else if (name.includes('생식세포')) v = `<span class="st ${v === 'r' ? 'b' : 'w'}">${v}</span>`;
            else v = `<b class="g">${v}</b>`;
          }
          h += `<td class="${cls.trim()}">${v}</td>`;
        }
        h += '</tr>';
      }
      h += '</tbody></table>';
    }
    const n = S.table20.length;
    if (n >= 20) {
      const c = { RR: 0, Rr: 0, rr: 0 }; S.table20.forEach(r => c[geno(r.f, r.m)]++);
      h += `<div class="sum20">✓ 20회 끝! RR ${c.RR}개 · Rr ${c.Rr}개 · rr ${c.rr}개 → 둥근 완두 ${c.RR + c.Rr}개 · 주름진 완두 ${c.rr}개</div>`;
    }
    $('#rec20').innerHTML = h;
    $('#sCount').textContent = n >= 20 ? `기록 20/20 · 누적 ${total()}회` : `기록 ${n}/20`;
  }
  const miniPea = w => `<svg viewBox="-12 -12 24 24" width="16" height="16" aria-hidden="true">${w
    ? '<path d="M10 0 L8 5 L5 9 L0 9 L-5 8 L-9 5 L-9 0 L-8 -5 L-4 -9 L1 -8 L6 -9 L9 -5Z" fill="#E8C33A" stroke="#a8841a" stroke-width="1.4"/><path d="M-4 0 q3 -4 7 -1" stroke="#a8841a" fill="none"/>'
    : '<circle r="9.5" fill="#E8C33A" stroke="#a8841a" stroke-width="1.4"/><ellipse cx="-3" cy="-3.5" rx="3" ry="2" fill="#fff" opacity=".6"/>'}</svg>`;

  /* ───── 누적 결과판 ───── */
  function renderBoard() {
    const N = total(), pc = v => (N ? (v / N) * 100 : 0);
    const bar = (lbl, v, exp, cls) => `<div class="brow"><span class="bl">${lbl}</span><span class="track"><i class="fill ${cls}" style="width:${pc(v)}%"></i><i class="exp" style="left:${exp}%" title="기대 비율 ${exp} %"></i></span><span class="bv">${v}개 <small>(${fmt1(pc(v))} %)</small></span></div>`;
    $('#bars').innerHTML = bar('RR', S.counts.RR, 25, 'rr1') + bar('Rr', S.counts.Rr, 50, 'rr2') + bar('rr', S.counts.rr, 25, 'rr3')
      + '<div class="bsep"></div>' + bar('둥근', round(), 75, 'rd') + bar('주름진', S.counts.rr, 25, 'wr')
      + '<div class="blegend"><i class="exp"></i> 점선 = 기대 비율 (RR 25 %, Rr 50 %, rr 25 % / 둥근 75 %, 주름진 25 %)</div>';
    $('#bN').textContent = `${N}회`;
    const r = ratio();
    $('#bRatio').textContent = r == null ? '— : 1' : `${r.toFixed(2)} : 1`;
    $('#bGeno').textContent = `${S.counts.RR} : ${S.counts.Rr} : ${S.counts.rr}`;
  }
  function renderButtons() {
    const done20 = S.table20.length >= 20;
    $('#s10').disabled = !done20 || A.busy;
    $('#s100').disabled = !done20 || A.busy;
    $('#s1000').disabled = !(done20 && total() >= 200) || A.busy;
    $('#sDraw').disabled = A.busy && A.fast > 0;
    $('#quizCard').classList.toggle('locked', !done20);
    $('#qLock').textContent = done20 ? '두 질문에 모두 답해요' : '20회를 끝내면 열려요';
    for (const [id, key] of [['#qDraw', 'draw'], ['#qJoin', 'join']]) {
      document.querySelectorAll(id + ' .chip').forEach(b => {
        const on = S.meaning[key] === b.dataset.v;
        b.setAttribute('aria-pressed', on);
        b.classList.toggle('ok', on && isRight(key, b.dataset.v));
        b.classList.toggle('no', on && !isRight(key, b.dataset.v));
      });
    }
  }
  const RIGHT = { draw: 'separate', join: 'fert' };   // 모의 실험 장면과 맞는 뜻 (미션 판정용)
  const isRight = (k, v) => RIGHT[k] === v;
  api.meaningOk = () => isRight('draw', S.meaning.draw) && isRight('join', S.meaning.join);

  /* ───── 그래프 (Chart.js) ───── */
  function initChart() {
    if (chart || typeof Chart === 'undefined') return;
    const c = $('#segChart');
    chart = new Chart(c, {
      type: 'line',
      data: { datasets: [
        { label: '둥근 ÷ 주름진', data: [], borderColor: '#1f6fd0', backgroundColor: '#1f6fd0', borderWidth: 2, pointRadius: 0, tension: 0, spanGaps: true },
        { label: '3 : 1 기준선', data: [], borderColor: '#e0901a', borderDash: [6, 5], borderWidth: 2, pointRadius: 0 },
        { label: '멘델 5474 : 1850 ≈ 2.96 : 1', data: [], type: 'scatter', borderColor: '#b8401f', backgroundColor: '#b8401f', pointRadius: 6, pointStyle: 'rectRot' },
      ] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false, parsing: false, normalized: true,
        interaction: { mode: 'nearest', intersect: false },
        plugins: { legend: { labels: { boxWidth: 14, font: { size: 12 } } }, tooltip: { callbacks: { label: it => `${it.dataset.label}: ${it.parsed.x}회 → ${it.parsed.y.toFixed(2)}` } } },
        scales: {
          x: { type: 'linear', min: 0, title: { display: true, text: '꺼낸 횟수(회)', font: { size: 12 } }, ticks: { font: { size: 12 }, maxTicksLimit: 6 } },
          y: { min: 0, max: 6, title: { display: true, text: '둥근 ÷ 주름진', font: { size: 12 } }, ticks: { stepSize: 1, font: { size: 12 } } },
        },
      },
    });
    chartDirty = true;
  }
  function updateChart(force = false) {
    if (!chart) return;
    const now = performance.now();
    if (!force && now - lastChart < 120) { chartDirty = true; return; }
    lastChart = now; chartDirty = false;
    const N = total(), maxX = Math.max(20, N);
    chart.data.datasets[0].data = S.history.map(([x, y]) => ({ x, y }));
    chart.data.datasets[1].data = [{ x: 0, y: 3 }, { x: maxX, y: 3 }];
    chart.data.datasets[2].data = [{ x: maxX, y: Math.round(MENDEL * 100) / 100 }];
    chart.options.scales.x.max = maxX;
    chart.update('none');
  }
  api.frame = () => { if (chartDirty && ctx.app.tab === 'seg') updateChart(); };

  /* ───── 꺼내기 ───── */
  const pick = () => (Math.random() < 0.5 ? 'R' : 'r');
  function addResult(f, m, toTable = true) {
    S.counts[geno(f, m)]++;
    if (toTable && S.table20.length < 20) S.table20.push({ f, m });
    const N = total(), r = ratio();
    S.history.push([N, r == null ? null : Math.round(r * 1000) / 1000]);
    if (S.history.length > 1600) S.history = S.history.filter((_, i) => i % 2 === 0 || i === S.history.length - 1);
  }
  async function drawOnce() {
    if (A.busy) return;
    A.busy = true; renderButtons();
    const e = epoch, f = pick(), m = pick();
    const pf = { x: BAG.f.x, y: BAG.f.y - 52 }, pm = { x: BAG.m.x, y: BAG.m.y - 52 };
    const tf = { x: MID.x - 30, y: MID.y - 6 }, tm = { x: MID.x + 30, y: MID.y - 6 };
    A.stones = [{ ...pf, a: f }, { ...pm, a: m }];
    sfx.clack(0); sfx.clack(0.09);
    await tween(340, t => {
      A.stones[0].x = pf.x + (tf.x - pf.x) * t; A.stones[0].y = pf.y + (tf.y - pf.y) * t - Math.sin(t * Math.PI) * 70;
      A.stones[1].x = pm.x + (tm.x - pm.x) * t; A.stones[1].y = pm.y + (tm.y - pm.y) * t - Math.sin(t * Math.PI) * 70;
      renderStones();
    }, 'seg');
    if (e !== epoch) return;
    // 수정
    await tween(160, t => { A.stones[0].x = tf.x + 14 * t; A.stones[1].x = tm.x - 14 * t; A.spark = t; renderStones(); }, 'seg');
    if (e !== epoch) return;
    A.spark = 0; A.stones = null; renderStones();
    const was = S.table20.length;
    addResult(f, m);
    A.last = { f, m }; A.lastNew = true; render();
    sfx.pop(geno(f, m) === 'rr' ? 0 : 4);
    renderTable(S.table20.length > was ? S.table20.length - 1 : -1); renderBoard(); updateChart(true);
    if (S.table20.length === 20 && was === 19) {
      setTimeout(() => sfx.chord(), 200);
      toast('20회 끝! 아래 요약을 보고, 오른쪽 ❸에서 모의 실험의 뜻을 골라 보세요', 3600);
    }
    mark();
    // 알을 다시 주머니에 넣고 흔들기
    await wait(160, 'seg'); if (e !== epoch) return;
    sfx.rustle();
    await tween(320, t => { A.wiggle = t; render(); }, 'seg');
    A.wiggle = null; render();
    A.busy = false; renderButtons();
  }
  async function fastRun(n) {
    if (A.busy || S.table20.length < 20) return;
    const e = epoch;
    if (n >= 1000) {
      for (let i = 0; i < n; i++) addResult(pick(), pick(), false);
      A.last = null; render(); renderTable(); renderBoard(); updateChart(true); sfx.chord();
      toast(`${n}회를 한꺼번에 더했어요 (누적 ${total()}회)`, 2400);
      mark(); renderButtons(); return;
    }
    A.busy = true; A.fast = n; renderButtons();
    let done = 0, lastTick = 0;
    const ms = n >= 100 ? 2000 : 700;
    await tween(ms, t => {
      const target = Math.round(n * t);
      while (done < target) {
        const f = pick(), m = pick(); addResult(f, m, false); done++;
        A.last = { f, m };
        A.stones = [{ x: MID.x - 30 + Math.random() * 8, y: MID.y - 70, a: f }, { x: MID.x + 30 - Math.random() * 8, y: MID.y - 70, a: m }];
      }
      const now = performance.now();
      if (now - lastTick > 70) { lastTick = now; sfx.tick(); render(); renderStones(); renderBoard(); $('#sCount').textContent = `기록 20/20 · 누적 ${total()}회`; }
      chartDirty = true;
    }, 'seg', t => t);
    if (e !== epoch) return;
    A.stones = null; renderStones(); render(); renderTable(); renderBoard(); updateChart(true);
    A.busy = false; A.fast = 0; renderButtons(); sfx.chord();
    toast(`${n}회를 더 꺼냈어요 · 누적 ${total()}회, 둥근 : 주름진 = ${ratio() == null ? '—' : ratio().toFixed(2)} : 1`, 3000);
    mark();
  }

  /* ───── 정리하기 칩 ───── */
  function choose(key, v, btn) {
    if (S.table20.length < 20) { toast('20회 기록을 먼저 끝내요', 2000); shake($('#quizCard')); sfx.wrong(); return; }
    const before = api.meaningOk();
    S.meaning[key] = v;
    renderButtons();
    if (isRight(key, v)) {
      sfx.ding();
      $('#qFb').textContent = key === 'draw' ? '맞아요. 주머니(어버이 Rr)에서 대립유전자 R, r 중 하나만 생식세포로 들어가요.' : '맞아요. 암 생식세포와 수 생식세포가 만나 자손이 돼요.';
      $('#qFb').className = 'qfb good';
    } else {
      sfx.wrong(); shake(btn);
      $('#qFb').textContent = key === 'draw' ? '다시 생각해요: 바둑알 하나는 대립유전자 하나예요. 주머니마다 R, r 중 하나만 나와요.' : '다시 생각해요: 두 알이 모이는 건 암·수 생식세포가 만나는 순간이에요.';
      $('#qFb').className = 'qfb warn';
    }
    if (!before && api.meaningOk()) $('#qFb').textContent = '두 가지 모두 맞았어요! 바둑알 모의 실험 = 대립유전자의 분리와 수정';
    mark();
  }

  /* ───── 이벤트 ───── */
  const guard = fn => (...a) => { if (!ctx.app.locked) fn(...a); };
  $('#sDraw').addEventListener('click', guard(drawOnce));
  svg.addEventListener('pointerdown', guard(e => { if (e.target.closest('[data-bag]')) { e.preventDefault(); drawOnce(); } }));
  $('#s10').addEventListener('click', guard(() => fastRun(10)));
  $('#s100').addEventListener('click', guard(() => fastRun(100)));
  $('#s1000').addEventListener('click', guard(() => fastRun(1000)));
  $('#sClear').addEventListener('click', guard(e => { e.stopPropagation(); if (A.busy) return; api.onAskClear && api.onAskClear(e.currentTarget); }));
  $('#qDraw').addEventListener('click', guard(e => { const b = e.target.closest('.chip'); if (b) choose('draw', b.dataset.v, b); }));
  $('#qJoin').addEventListener('click', guard(e => { const b = e.target.closest('.chip'); if (b) choose('join', b.dataset.v, b); }));

  /* ───── 저장·복원 ───── */
  function thinHistory(h, max) {
    if (h.length <= max) return h;
    const step = h.length / max, out = [];
    for (let i = 0; i < max; i++) out.push(h[Math.floor(i * step)]);
    out.push(h[h.length - 1]);
    return out;
  }
  function reset() {
    epoch++; cancelTweens('seg');
    S.table20 = []; S.counts = { RR: 0, Rr: 0, rr: 0 }; S.history = []; S.meaning = { draw: null, join: null };
    Object.assign(A, { busy: false, last: null, stones: null, wiggle: null, fast: 0, spark: 0 });
    $('#qFb').textContent = ''; $('#qFb').className = 'qfb';
    render(); renderStones(); renderTable(); renderBoard(); renderButtons(); updateChart(true);
  }
  function restore(d) {
    if (!d) return;
    const ok = a => a === 'R' || a === 'r';
    S.table20 = (d.table20 || []).filter(r => r && ok(r.f) && ok(r.m)).slice(0, 20);
    const c = d.counts || {};
    S.counts = { RR: Math.max(0, c.RR | 0), Rr: Math.max(0, c.Rr | 0), rr: Math.max(0, c.rr | 0) };
    S.history = Array.isArray(d.history) ? d.history.filter(p => Array.isArray(p) && p.length === 2) : [];
    if (!S.history.length && total()) S.history = [[total(), ratio()]];
    S.meaning = { draw: d.meaning?.draw ?? null, join: d.meaning?.join ?? null };
    if (S.table20.length) A.last = S.table20[S.table20.length - 1];
  }
  return Object.assign(api, {
    S, total, ratio,
    rec20Text() {
      if (S.table20.length < 20) return '';
      const c = { RR: 0, Rr: 0, rr: 0 }; S.table20.forEach(r => c[geno(r.f, r.m)]++);
      return `RR ${c.RR}·Rr ${c.Rr}·rr ${c.rr}`;
    },
    init() { render(); renderTable(); renderBoard(); renderButtons(); },
    onShow() { initChart(); updateChart(true); if (chart) chart.resize(); },
    reset, restore,
    snapshot(full) {
      return { table20: S.table20.map(r => ({ ...r })), counts: { ...S.counts }, history: full ? thinHistory(S.history, 300) : [], meaning: { ...S.meaning } };
    },
    onKey(e) {
      if (e.code !== 'Space') return;
      const t = e.target; if (t && /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t.tagName)) return;
      e.preventDefault(); drawOnce();
    },
    setQuality() { render(); },
    bridge() {
      const c = { RR: 0, Rr: 0, rr: 0 }; S.table20.forEach(r => c[geno(r.f, r.m)]++);
      const r = ratio();
      return {
        table20: S.table20.map(x => geno(x.f, x.m)),
        rec20Summary: { ...c, round: c.RR + c.Rr, wrinkled: c.rr },
        drawsTotal: total(), countRR: S.counts.RR, countRr: S.counts.Rr, countrr: S.counts.rr,
        countRound: round(), countWrinkled: S.counts.rr,
        roundRatio: r == null ? null : Math.round(r * 100) / 100,
        meaningAnswers: { draw: S.meaning.draw, join: S.meaning.join, drawOk: isRight('draw', S.meaning.draw), joinOk: isRight('join', S.meaning.join) },
      };
    },
  });
}
