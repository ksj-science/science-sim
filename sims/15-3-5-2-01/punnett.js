// ③ 퍼넷 사각형 — 완두 씨 색깔(Yy × Yy)과 초파리 날개(Ll × Ll)를 마름모 2×2 사각형에 채우기
import { makeDraw, esc } from './draw.js';
import { makeTray } from './tray.js';

const SETS = {
  pea: {
    D: 'Y', R: 'y', parents: ['YY', 'yy'], f1: 'Yy', pieces: ['Y', 'y', 'YY', 'Yy', 'yy'],
    dom: '노란색', rec: '초록색', unit: '완두', brushes: ['🟡 노란색 붓', '🟢 초록색 붓'],
    intro: '순종 노란색 완두(YY) × 순종 초록색 완두(yy) → 잡종 1대 Yy(노란색) → 잡종 1대를 자가 수분해요.',
  },
  fly: {
    D: 'L', R: 'l', parents: ['LL', 'll'], f1: 'Ll', pieces: ['L', 'l', 'LL', 'Ll'],
    dom: '정상 날개', rec: '흔적 날개', unit: '초파리', brushes: ['정상 날개 붓', '흔적 날개 붓'],
    intro: '순종 정상 날개(LL) × 순종 흔적 날개(ll) → 잡종 1대 Ll(정상 날개) → 잡종 1대끼리 교배해요.',
  },
};
// 마름모 배치 (viewBox 860×450): 위 꼭짓점(TX, TY), 칸 한 변 C
const TX = 430, TY = 122, C = 100, K = Math.SQRT1_2;
const P = (x, y) => ({ x: TX + (x - y) * K, y: TY + (x + y) * K });
const order = (a, b) => (a === a.toUpperCase() ? a + b : b + a);   // 우성 글자를 앞에

export function createPunnett(ctx) {
  const { sfx, toast, wait, cancelTweens, mark, bubble, shake } = ctx;
  const D = makeDraw('pn');
  const $ = s => document.querySelector(s);
  const svg = $('#punSvg');
  const blank = () => ({ slots: [null, null, null, null], paint: [null, null, null, null], gamOk: false, passed: false });
  const S = { view: 'pea', pea: blank(), fly: blank(), tries: 0, paintTries: { pea: 0, fly: 0 } };
  const A = { shown: { pea: 4, fly: 4 }, brush: 0, wrong: [], newCell: -1 };
  let epoch = 0;

  svg.innerHTML = D.defs() + '<g id="pnBase"></g>';
  const gBase = svg.querySelector('#pnBase');
  const cur = () => S[S.view];
  const set = () => SETS[S.view];
  // 슬롯 0·1 = 암 생식세포(위 왼쪽 변), 2·3 = 수 생식세포(위 오른쪽 변)
  const cellGeno = (st, i, j) => (st.slots[i] && st.slots[2 + j] ? order(st.slots[i], st.slots[2 + j]) : null);
  const isDom = g => /[A-Z]/.test(g);

  const tray = makeTray(ctx, {
    trayEl: $('#punTray'), svg,
    enabled: () => !cur().gamOk,
    onPlace: placePiece,
    onClickSlot: id => {
      const st = cur(); const i = +id.slice(1);
      if (st.gamOk) return;
      if (st.slots[i]) { st.slots[i] = null; sfx.tok(); render(); mark(); }
      else { toast('아래 조각을 먼저 누르거나 끌어서 넣어요', 2000); }
    },
  });

  /* ───── 그리기 ───── */
  function header() {
    const st = set(), fly = S.view === 'fly';
    const icon = (x, y, g) => (fly ? D.fly(x, y, 15, isDom(g) ? 'N' : 'V') : D.pea(x, y, 12, { c: isDom(g) ? 'Y' : 'G' }));
    let s = `<g class="hdr">`;
    s += `<rect x="12" y="8" width="300" height="70" rx="12" class="hbox"/><text x="26" y="30" class="lbl sm">어버이 (순종)</text>`;
    s += icon(52, 54, st.parents[0]) + `<text x="70" y="56" class="gene sm" dominant-baseline="central">${st.parents[0]}</text>`;
    s += `<text x="140" y="56" class="lbl" dominant-baseline="central">×</text>`;
    s += icon(176, 54, st.parents[1]) + `<text x="194" y="56" class="gene sm" dominant-baseline="central">${st.parents[1]}</text>`;
    s += `<path d="M318 43 h30" stroke="#5b6b7d" stroke-width="2" marker-end="url(#pnar)"/>`;
    s += `<rect x="356" y="8" width="150" height="70" rx="12" class="hbox"/><text x="370" y="30" class="lbl sm">잡종 1대</text>`;
    s += icon(392, 54, st.f1) + `<text x="410" y="56" class="gene sm" dominant-baseline="central">${st.f1}</text>`;
    s += `<path d="M512 43 h30" stroke="#5b6b7d" stroke-width="2" marker-end="url(#pnar)"/>`;
    s += `<rect x="550" y="8" width="296" height="70" rx="12" class="hbox"/><text x="564" y="30" class="lbl sm">${fly ? '잡종 1대끼리 교배' : '잡종 1대를 자가 수분'}</text>`;
    s += `<text x="564" y="56" class="gene sm" dominant-baseline="central">${st.f1} × ${st.f1}</text><text x="660" y="56" class="lbl sm" dominant-baseline="central">→ 잡종 2대는?</text>`;
    return s + '</g>';
  }
  function render() {
    const st = cur(), cs = set(), fly = S.view === 'fly';
    let s = header();
    // 칸
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const idx = i * 2 + j;
      const p = [P(j * C, i * C), P(j * C + C, i * C), P(j * C + C, i * C + C), P(j * C, i * C + C)];
      const c = P((j + 0.5) * C, (i + 0.5) * C);
      const g = st.gamOk && A.shown[S.view] > idx ? cellGeno(st, i, j) : null;
      const paint = st.paint[idx];
      const wrong = A.wrong.includes(idx);
      s += `<g data-cell="${idx}" class="cell${st.gamOk && !st.passed ? ' paintable' : ''}${wrong ? ' wrong' : ''}${A.newCell === idx ? ' pop' : ''}">`
        + `<polygon points="${p.map(q => `${q.x},${q.y}`).join(' ')}" class="cellbg"/>`;
      if (g) {
        const look = paint == null ? 'E' : paint === 0 ? 'D' : 'R';
        if (fly) s += D.fly(c.x, c.y - 14, 22, look === 'E' ? 'E' : look === 'D' ? 'N' : 'V');
        else s += D.pea(c.x, c.y - 14, 19, { c: look === 'E' ? 'E' : look === 'D' ? 'Y' : 'G' });
        s += `<text x="${c.x}" y="${c.y + 30}" class="gene" text-anchor="middle" dominant-baseline="central">${g}</text>`;
      } else {
        s += `<text x="${c.x}" y="${c.y}" class="lbl muted" text-anchor="middle" dominant-baseline="central">?</text>`;
      }
      s += '</g>';
    }
    // 생식세포 원 + 화살표
    for (let k = 0; k < 4; k++) {
      const fem = k < 2, n = k % 2;
      const c = fem ? P(-40, (n + 0.5) * C) : P((n + 0.5) * C, -40);
      const a0 = fem ? P(-14, (n + 0.5) * C) : P((n + 0.5) * C, -14), a1 = fem ? P(10, (n + 0.5) * C) : P((n + 0.5) * C, 10);
      s += `<path d="M${a0.x} ${a0.y} L${a1.x} ${a1.y}" stroke="#3f97cf" stroke-width="2" marker-end="url(#pnarB)"/>`;
      const v = st.slots[k];
      s += `<g data-slot="S${k}" class="slot${v ? ' full' : ''}${st.gamOk ? ' fixed' : ''}"><circle cx="${c.x}" cy="${c.y}" r="34" fill="transparent"/>${D.gam(c.x, c.y, 25, v || '', { empty: !v, fs: 22 })}</g>`;
    }
    s += `<text x="328" y="122" class="lbl b" text-anchor="end">암 생식세포</text><text x="328" y="141" class="lbl sm" text-anchor="end">(잡종 1대 ${cs.f1})</text>`;
    s += `<text x="532" y="122" class="lbl b" text-anchor="start">수 생식세포</text><text x="532" y="141" class="lbl sm" text-anchor="start">(잡종 1대 ${cs.f1})</text>`;
    // 요약 꼬리표
    if (st.passed) {
      const cnt = counts(st);
      const txt = fly ? `${cs.dom} : ${cs.rec} = ${cnt.d} : ${cnt.r}` : `${cs.D}${cs.D} : ${cs.D}${cs.R} : ${cs.R}${cs.R} = ${cnt.DD} : ${cnt.Dr} : ${cnt.rr} · ${cs.dom} : ${cs.rec} = ${cnt.d} : ${cnt.r}`;
      const w = txt.length * 8.6 + 40, bot = P(2 * C, 2 * C);
      s += `<g transform="translate(${TX} ${bot.y + 24})"><rect x="${-w / 2}" y="-15" width="${w}" height="30" rx="15" class="okpill"/><text class="okt" text-anchor="middle" dominant-baseline="central" y="1">${esc(txt)}</text></g>`;
    }
    gBase.innerHTML = s;
    A.newCell = -1;
  }
  function counts(st) {
    const c = { DD: 0, Dr: 0, rr: 0, d: 0, r: 0 };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const g = cellGeno(st, i, j); if (!g) continue;
      const u = (g.match(/[A-Z]/g) || []).length;
      c[u === 2 ? 'DD' : u === 1 ? 'Dr' : 'rr']++;
      isDom(g) ? c.d++ : c.r++;
    }
    return c;
  }
  function renderPanel() {
    const st = cur(), cs = set();
    $('#pPea').setAttribute('aria-pressed', S.view === 'pea');
    $('#pFly').setAttribute('aria-pressed', S.view === 'fly');
    $('#pPea').classList.toggle('done', S.pea.passed);
    $('#pFly').classList.toggle('done', S.fly.passed);
    $('#pIntro').textContent = cs.intro;
    const nFill = st.slots.filter(Boolean).length;
    $('#pGamSt').textContent = st.gamOk ? '✓ 통과' : `채운 원 ${nFill}/4`;
    $('#pGamCheck').disabled = st.gamOk;
    $('#pB0').textContent = cs.brushes[0]; $('#pB1').textContent = cs.brushes[1];
    $('#pB0').setAttribute('aria-pressed', A.brush === 0); $('#pB1').setAttribute('aria-pressed', A.brush === 1);
    ['#pB0', '#pB1'].forEach(s => { $(s).disabled = !st.gamOk || st.passed; });
    const nPaint = st.paint.filter(v => v != null).length;
    $('#pPaintSt').textContent = st.passed ? '✓ 통과' : st.gamOk ? `칠한 칸 ${nPaint}/4` : '❶을 먼저 해요';
    $('#pPaintCheck').disabled = !st.gamOk || st.passed;
    if (st.gamOk && !st.passed && !$('#pGamFb').textContent) $('#pGamFb').textContent = '';
    // 정리
    let h = '';
    for (const v of ['pea', 'fly']) {
      const x = S[v], c = SETS[v];
      if (!x.passed) continue;
      const k = counts(x);
      h += `<div class="sumblk"><b>${v === 'pea' ? '🟡 완두 씨 색깔' : '🪰 초파리 날개'}</b>`
        + `<p>유전자형 ${c.D}${c.D} : ${c.D}${c.R} : ${c.R}${c.R} = <b>${k.DD} : ${k.Dr} : ${k.rr}</b></p>`
        + `<p>표현형 ${c.dom} : ${c.rec} = <b>${k.d} : ${k.r}</b></p>`
        + (v === 'fly' ? '<p class="good">초파리에도 분리의 법칙이 적용돼요.</p>' : `<p class="muted">${c.R}${c.R}일 때만 ${c.rec}이에요. 잡종 1대에 없던 ${c.rec}이 다시 나타나요.</p>`)
        + '</div>';
    }
    $('#pSum').innerHTML = h || '<p class="muted">사각형을 다 채우면 유전자형 비와 표현형 비가 나타나요.</p>';
    if (S.pea.passed && !S.fly.passed) $('#pSum').innerHTML += '<p class="nexth">👉 위에서 [🪰 초파리 날개]를 골라 같은 방법으로 해 봐요.</p>';
    tray.render(cs.pieces, st.gamOk ? '✓ 생식세포를 다 넣었어요. 이제 붓을 골라 칸을 칠해요' : '생식세포 조각 — 빈 원으로 끌어요 (눌러서 고른 뒤 원을 눌러도 돼요)');
  }

  /* ───── 조작 ───── */
  function placePiece(p, slotId) {
    const st = cur(); const k = +slotId.slice(1);
    if (st.gamOk) return false;
    if (p.length > 1) {
      sfx.boing(); S.tries++;
      bubble($('#punBubble'), `<b>${p}</b>는 들어갈 수 없어요. 생식세포에는 한 쌍의 대립유전자 중 <b>하나만</b> 들어가요 (분리의 법칙)`, 'warn', 4200);
      mark(); return false;
    }
    st.slots[k] = p; sfx.snap(); render(); renderPanel(); mark();
    return true;
  }
  async function checkGam() {
    const st = cur(), cs = set();
    if (st.gamOk) return;
    if (st.slots.some(v => !v)) { toast('빈 원이 남아 있어요. 네 원을 모두 채워요', 2200); sfx.wrong(); return; }
    const sideOk = a => new Set(a).size === 2;
    const f = st.slots.slice(0, 2), m = st.slots.slice(2);
    if (!sideOk(f) || !sideOk(m)) {
      S.tries++; sfx.wrong();
      document.querySelectorAll('#punSvg .slot').forEach((el, k) => { if (!sideOk(k < 2 ? f : m)) shake(el); });
      $('#pGamFb').textContent = `잡종 1대 ${cs.f1}에서는 ${cs.D}와 ${cs.R}가 나뉘어 1 : 1로 생식세포에 들어가요.`;
      $('#pGamFb').className = 'fb warn';
      mark(); return;
    }
    st.gamOk = true; A.shown[S.view] = 0;
    $('#pGamFb').textContent = '✓ 생식세포가 맞아요! 칸에 유전자형이 나타나요.'; $('#pGamFb').className = 'fb good';
    sfx.pass(); renderPanel(); render(); mark();
    const e = epoch, v = S.view;
    for (let i = 0; i < 4; i++) {
      await wait(260, 'pun'); if (e !== epoch || v !== S.view) { A.shown[v] = 4; render(); return; }
      A.shown[v] = i + 1; A.newCell = i; render(); sfx.tick(); sfx.pop(i);
    }
    bubble($('#punBubble'), `이제 붓을 골라 ${set().unit} 그림을 칠해요. 칸을 누르면 칠해져요.`, '', 3600);
  }
  function paintCell(idx) {
    const st = cur();
    if (!st.gamOk) { toast('❶ 생식세포를 먼저 넣어요', 2000); sfx.wrong(); return; }
    if (st.passed) return;
    st.paint[idx] = A.brush; A.wrong = A.wrong.filter(x => x !== idx);
    sfx.brush(); render(); renderPanel(); mark();
  }
  function checkPaint() {
    const st = cur(), cs = set();
    if (!st.gamOk || st.passed) return;
    if (st.paint.some(v => v == null)) { toast('아직 칠하지 않은 칸이 있어요', 2200); sfx.wrong(); return; }
    const wrong = [];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const idx = i * 2 + j, g = cellGeno(st, i, j);
      if ((isDom(g) ? 0 : 1) !== st.paint[idx]) wrong.push(idx);
    }
    if (wrong.length) {
      S.paintTries[S.view]++; S.tries++; A.wrong = wrong; sfx.wrong(); render();
      const many = S.paintTries[S.view] >= 2;
      $('#pPaintFb').textContent = many ? `힌트: ${cs.R}가 두 개(${cs.R}${cs.R})일 때만 ${cs.rec}이에요.` : `흔들린 칸을 다시 살펴봐요 (${wrong.length}칸).`;
      $('#pPaintFb').className = 'fb warn';
      mark(); return;
    }
    st.passed = true; A.wrong = [];
    $('#pPaintFb').textContent = '✓ 모두 맞아요!'; $('#pPaintFb').className = 'fb good';
    sfx.pass(); render(); renderPanel(); mark();
  }
  function setView(v) {
    if (S.view === v) return;
    S.view = v; A.wrong = []; A.brush = 0; tray.clearSel();
    $('#pGamFb').textContent = ''; $('#pPaintFb').textContent = '';
    sfx.whoosh(); render(); renderPanel(); mark();
  }

  /* ───── 이벤트 ───── */
  const guard = fn => (...a) => { if (!ctx.app.locked) fn(...a); };
  svg.addEventListener('click', guard(e => { const c = e.target.closest('[data-cell]'); if (c && !e.target.closest('[data-slot]')) paintCell(+c.dataset.cell); }));
  $('#pGamCheck').addEventListener('click', guard(checkGam));
  $('#pPaintCheck').addEventListener('click', guard(checkPaint));
  $('#pB0').addEventListener('click', guard(() => { A.brush = 0; sfx.tok(); renderPanel(); }));
  $('#pB1').addEventListener('click', guard(() => { A.brush = 1; sfx.tok(); renderPanel(); }));
  $('#pPea').addEventListener('click', guard(() => setView('pea')));
  $('#pFly').addEventListener('click', guard(() => setView('fly')));

  /* ───── 저장·복원 ───── */
  function reset() {
    epoch++; cancelTweens('pun'); tray.cancel(); tray.clearSel();
    const v = S.view;
    S[v] = blank(); S.paintTries[v] = 0;
    A.shown[v] = 4; A.wrong = []; A.brush = 0;
    $('#pGamFb').textContent = ''; $('#pPaintFb').textContent = '';
    render(); renderPanel();
  }
  const cleanSet = (d, v) => {
    const b = blank(); if (!d) return b;
    const cs = SETS[v], okP = p => p === cs.D || p === cs.R;
    b.slots = (d.slots || []).slice(0, 4).map(p => (okP(p) ? p : null)); while (b.slots.length < 4) b.slots.push(null);
    b.paint = (d.paint || []).slice(0, 4).map(p => (p === 0 || p === 1 ? p : null)); while (b.paint.length < 4) b.paint.push(null);
    b.gamOk = !!d.gamOk && b.slots.every(Boolean); b.passed = !!d.passed && b.gamOk;
    return b;
  };
  function restore(d) {
    if (!d) return;
    S.pea = cleanSet(d.pea, 'pea'); S.fly = cleanSet(d.fly, 'fly');
    S.view = d.view === 'fly' ? 'fly' : 'pea';
    S.tries = Math.max(0, d.tries | 0);
  }
  return {
    S,
    init() { render(); renderPanel(); },
    onShow() { render(); renderPanel(); },
    reset, restore,
    snapshot: () => ({ pea: JSON.parse(JSON.stringify(S.pea)), fly: JSON.parse(JSON.stringify(S.fly)), view: S.view, tries: S.tries }),
    onKey(e) { if (e.key === 'Escape') tray.clearSel(); },
    cancelDrag() { tray.cancel(); },
    setQuality() { render(); },
    bridge: () => ({ punnettPeaDone: S.pea.passed, punnettFlyDone: S.fly.passed, punnettTries: S.tries }),
  };
}
