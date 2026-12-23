// ③ 유전 현상 모의 활동 — 부모 유전자형 정하기 → 염색체 던지기(생식세포) → 정자·난자 짝 짓기(수정) → 아이 얼굴 → 여러 명
import { alleles, joinGeno, pheno, crosses } from './genetics.js';
import { faceSVG, blankFaceSVG } from './face.js';

export const TRAITS = [
  { k: 'tongue', name: '혀 말기', short: '혀 말기', no: 1, opts: ['RR', 'Rr', 'rr'], dom: '가능', rec: '불가능', col: '#e8798f' },
  { k: 'hair', name: '이마선 모양', short: '이마선', no: 2, opts: ['VV', 'Vv', 'vv'], dom: 'V자형', rec: '일자형', col: '#a77bd4' },
  { k: 'dimple', name: '보조개', short: '보조개', no: 3, opts: ['BB', 'Bb', 'bb'], dom: '있음', rec: '없음', col: '#f0a43c' },
  { k: 'ear', name: '귓불 모양', short: '귓불', no: 4, opts: ['DD', 'Dd', 'dd'], dom: '분리형', rec: '부착형', col: '#4fb3a6' },
  { k: 'sex', name: '적록 색맹', short: '성염색체', no: 5, opts: null, col: '#5a8fd8' },
];
const SEXOPTS = { father: ['XY', 'X′Y'], mother: ['XX', 'XX′', 'X′X′'] };
const optsOf = (who, t) => (t.k === 'sex' ? SEXOPTS[who] : t.opts);
const WHO = { father: '부', mother: '모' };

/** 유전자형 → 표현형 글자 (교과서 형질 표) */
export function phText(t, g) {
  if (!g) return '';
  if (t.k === 'sex') { const p = pheno('sex', g); return p.cb ? '적록 색맹' : '정상'; }
  return pheno('m', g) === 'dom' ? t.dom : t.rec;
}

const QTHROW = [
  { id: 'fert', t: '수정' },
  { id: 'gam', t: '생식세포가 만들어질 때 대립유전자가 하나씩 나뉘어 들어가는 것', ok: true },
  { id: 'mito', t: '체세포 분열' },
  { id: 'mut', t: '돌연변이' },
];
const QJOIN = [
  { id: 'gam', t: '생식세포 형성' },
  { id: 'meio', t: '감수 분열' },
  { id: 'fert', t: '수정', ok: true },
  { id: 'div', t: '세포 분열' },
];
const QCMP = [
  { id: 'alt', t: '첫째가 우성이면 둘째는 열성이 나오도록 정해져 있으니까' },
  { id: 'new', t: '부모가 생식세포를 만들 때마다 어떤 유전자가 들어갈지 새로 정해지니까', ok: true },
  { id: 'mom', t: '둘째는 어머니 유전자만 받으니까' },
  { id: 'chg', t: '부모의 유전자형이 둘째를 낳을 때 바뀌니까' },
];

const NS = 'http://www.w3.org/2000/svg';
const DESK = { father: { x: 14, cx: 172 }, mother: { x: 530, cx: 688 } };
const STICK_Y = 150;   // 막대 가운데
const stickX = (who, i) => DESK[who].x + 36 + i * 60;
const SPERM = [430, 84], EGG = [430, 214];

function newMock() {
  return {
    father: { tongue: null, hair: null, dimple: null, ear: null, sex: null },
    mother: { tongue: null, hair: null, dimple: null, ear: null, sex: null },
    thrown: { father: [null, null, null, null, null], mother: [null, null, null, null, null] },
    joined: false, kidIdx: 0, kids: [],
    qThrow: null, qThrowOk: false, qJoin: null, qJoinOk: false, compare: null, compareOk: false,
    pick: {}, wrongPick: [],
    many: { M: 0, c: { tongue: 0, hair: 0, dimple: 0, ear: 0, male: 0, dN: 0, dCB: 0, sN: 0, sCB: 0 } },
  };
}

export function createMock(ctx, E) {
  const { sfx, tween, wait, bubble, shake, mark, toast } = ctx;
  let S = newMock();
  const svg = E.svg;
  let busy = false;

  const parentsSet = () => ['father', 'mother'].every(w => TRAITS.every(t => S[w][t.k]));
  const setCount = () => ['father', 'mother'].reduce((n, w) => n + TRAITS.filter(t => S[w][t.k]).length, 0);
  const allThrown = () => ['father', 'mother'].every(w => S.thrown[w].every(v => v != null));
  const thrownCount = () => ['father', 'mother'].reduce((n, w) => n + S.thrown[w].filter(v => v != null).length, 0);
  const faces = (who, i) => alleles(S[who][TRAITS[i].k]);
  const gamete = who => S.thrown[who].map((v, i) => (v == null ? null : faces(who, i)[v]));
  const kid = () => S.kids[S.kidIdx] || null;

  function phase() {
    if (!parentsSet()) return 'parents';
    if (S.kidIdx === 0 && S.kids[0] && S.kids[0].done) return S.kids[1] ? 'x' : 'next';
    if (S.kids[1] && S.kids[1].done) return S.compareOk ? 'done' : 'compare';
    if (!allThrown()) return 'throw';
    if (!S.qThrowOk) return 'qthrow';
    if (!S.joined) return 'join';
    if (!S.qJoinOk) return 'qjoin';
    return 'pheno';
  }

  /* ═════ 무대 SVG ═════ */
  function stickSVG(who, i) {
    const t = TRAITS[i], f = S[who][t.k], v = S.thrown[who][i];
    const x = stickX(who, i);
    const al = f ? alleles(f) : ['?', '?'];
    const lbl = a => `<text class="stk-t${a === 'X′' ? ' xp' : ''}" text-anchor="middle">${a}</text>`;
    if (v == null) {
      return `<g class="stick${f ? '' : ' off'}" data-who="${who}" data-i="${i}" transform="translate(${x},${STICK_Y})" tabindex="${f ? 0 : -1}" role="button" aria-label="${WHO[who]}의 ${i + 1}번 염색체(${t.name}) ${f || '아직 안 정함'} — 눌러서 던지기">
        <rect x="-28" y="-66" width="56" height="132" fill="transparent"/>
        <g class="stk-body"><rect x="-17" y="-58" width="34" height="116" rx="12" fill="${t.col}" class="stk"/>
        <line x1="-17" y1="0" x2="17" y2="0" class="fold"/>
        <g transform="translate(0,-22)">${lbl(al[0])}</g><g transform="translate(0,34)">${lbl(al[1])}</g></g>
        <text y="-70" class="stk-n" text-anchor="middle">${i + 1}</text></g>`;
    }
    // 떨어진 막대: 눕고 윗면 유전자 하나만 보임
    return `<g class="stick landed" data-who="${who}" data-i="${i}" transform="translate(${x},${STICK_Y + 38})">
      <g class="stk-body"><rect x="-26" y="-15" width="52" height="30" rx="10" fill="${t.col}" class="stk"/>
      <g transform="translate(0,8)">${lbl(al[v])}</g></g><text y="-24" class="stk-n" text-anchor="middle">${i + 1}</text></g>`;
  }

  function gameteSVG(which) {
    const who = which === 'sperm' ? 'father' : 'mother';
    const g = gamete(who), [x, y] = which === 'sperm' ? SPERM : EGG;
    const n = g.filter(Boolean).length;
    const letters = g.map((a, i) => `<text x="${-40 + i * 20}" y="6" class="gm-t${a === 'X′' ? ' xp' : ''}${a ? '' : ' empty'}" text-anchor="middle">${a || '·'}</text>`).join('');
    if (which === 'sperm') {
      return `<g id="mSperm" class="gamete sperm${allThrown() && !S.joined ? ' ready' : ''}" transform="translate(${x},${y})" tabindex="${allThrown() && !S.joined ? 0 : -1}" role="button" aria-label="정자 (${n}/5) — 끌어서 난자에 놓기">
        <path class="tail" d="M52 0 C 72 -14, 86 14, 108 0 S 140 -12, 156 2" fill="none" stroke="#5a8fd8" stroke-width="4" stroke-linecap="round"/>
        <ellipse rx="54" ry="30" class="gm sp"/>${letters}<text y="-36" class="gm-l" text-anchor="middle">정자(부)</text></g>`;
    }
    return `<g id="mEgg" class="gamete egg" transform="translate(${x},${y})"><circle r="58" class="gm eg"/><circle r="64" class="gm-ring"/>${letters}<text y="-30" class="gm-l" text-anchor="middle">난자(모)</text></g>`;
  }

  function zygoteSVG() {
    const k = kid(); if (!k) return '';
    const [x, y] = EGG;
    const pairs = k.geno.map((g, i) => `<text x="${-44 + (i % 3) * 44}" y="${i < 3 ? -4 : 22}" class="zy-t" text-anchor="middle">${g.replace(/X′/g, 'X′')}</text>`).join('');
    return `<g id="mZygote" class="zygote" transform="translate(${x},${y})"><circle r="66" class="gm zy"/>${pairs}<text x="44" y="22" class="zy-s" text-anchor="middle">${k.sex}</text><text y="-38" class="gm-l" text-anchor="middle">수정란 (${S.kidIdx ? '둘째' : '첫째'})</text></g>`;
  }

  function cardSVG(idx) {
    const k = S.kids[idx], x = idx ? 466 : 104, y = 300, w = 290, h = 290;
    const name = idx ? '둘째 아이' : '첫째 아이';
    let body = '', tag = '', geno = '', phs = '';
    if (!k) body = `<g transform="translate(${w / 2},${h / 2 - 10}) scale(.92)">${blankFaceSVG()}</g><text x="${w / 2}" y="${h - 24}" class="lbl sm muted" text-anchor="middle">정자와 난자를 짝지으면 생겨요</text>`;
    else {
      tag = `<rect x="${w - 76}" y="10" width="64" height="26" rx="13" class="sextag"/><text x="${w - 44}" y="28" class="sextag-t" text-anchor="middle">${k.sex}</text>`;
      geno = `<text x="${w / 2}" y="${h - 40}" class="kg" text-anchor="middle">${k.geno.join(' · ')}</text>`;
      if (k.done) {
        const ph = phObj(k);
        body = `<g transform="translate(${w / 2},${h / 2 - 18}) scale(1.02)">${faceSVG(ph)}</g>`;
        const other = S.kids[1 - idx];
        const diff = i => other && other.done && phLabel(other, i) !== phLabel(k, i);
        phs = `<text x="${w / 2}" y="${h - 16}" class="kp" text-anchor="middle">${TRAITS.map((t, i) => `<tspan class="${diff(i) ? 'diff' : ''}">${phLabel(k, i)}</tspan>`).join('<tspan class="sep"> · </tspan>')}</text>`;
      } else {
        body = `<g transform="translate(${w / 2},${h / 2 - 18}) scale(.92)">${blankFaceSVG()}</g>`;
        phs = `<text x="${w / 2}" y="${h - 16}" class="lbl sm muted" text-anchor="middle">오른쪽에서 표현형을 골라 얼굴 완성</text>`;
      }
    }
    return `<g class="kcard${k && k.done ? ' done' : ''}" id="mCard${idx}" transform="translate(${x},${y})">
      <rect width="${w}" height="${h}" rx="16" class="kc-bg"/><text x="16" y="29" class="ttl sm">${name}</text>${tag}${body}${geno}${phs}</g>`;
  }

  function renderSvg() {
    const desk = who => {
      const d = DESK[who];
      return `<g class="desk"><rect x="${d.x}" y="20" width="316" height="222" rx="16" class="desk-bg"/>
        <rect x="${d.x + 8}" y="196" width="300" height="36" rx="8" class="desk-top"/>
        <text x="${d.x + 16}" y="44" class="ttl sm">${who === 'father' ? '👨 부(아버지 역할)' : '👩 모(어머니 역할)'}</text>
        ${TRAITS.map((t, i) => `<text x="${stickX(who, i)}" y="226" class="stk-l" text-anchor="middle">${t.short}</text>`).join('')}
        ${TRAITS.map((t, i) => stickSVG(who, i)).join('')}</g>`;
    };
    let mid;
    if (S.joined) mid = zygoteSVG();
    else mid = gameteSVG('egg') + gameteSVG('sperm');
    const kk = kid();
    svg.innerHTML = `<defs><filter id="mSh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity=".22"/></filter></defs>
      ${desk('father')}${desk('mother')}
      <g class="midzone">${mid}</g>
      ${cardSVG(0)}${cardSVG(1)}
      <g class="fx" id="mFx"></g>`;
    void kk;
  }

  /* ═════ 패널: 기록표 ═════ */
  function phObj(k) {
    const o = {};
    TRAITS.forEach((t, i) => { if (t.k !== 'sex') o[t.k] = pheno('m', k.geno[i]); });
    o.cb = pheno('sex', k.geno[4]).cb;
    return o;
  }
  function phLabel(k, i) { return phText(TRAITS[i], k.geno[i]); }

  function renderTable() {
    const cell = (who, t) => {
      const g = S[who][t.k];
      return `<td><button class="btn tcell${g ? ' set' : ''}" data-who="${who}" data-k="${t.k}" aria-label="${WHO[who]} ${t.name} 유전자형 ${g || '고르기'}">${g ? `<b>${g}</b><small>${phText(t, g)}</small>` : '<span class="pick">고르기</span>'}</button></td>`;
    };
    const kidRow = idx => {
      const k = S.kids[idx];
      return `<tr class="krow"><th>${idx ? '둘째' : '첫째'}${k ? `<small>${k.sex}</small>` : ''}</th>${TRAITS.map((t, i) => `<td>${k ? `<b>${k.geno[i]}</b><small>${k.done ? phLabel(k, i) : '&nbsp;'}</small>` : '<span class="muted">—</span>'}</td>`).join('')}</tr>`;
    };
    E.table.innerHTML = `<thead><tr><th></th>${TRAITS.map(t => `<th title="${t.name}">${t.no} ${t.k === 'sex' ? '적록 색맹' : t.short}</th>`).join('')}</tr></thead><tbody>
      <tr><th>부</th>${TRAITS.map(t => cell('father', t)).join('')}</tr>
      <tr><th>모</th>${TRAITS.map(t => cell('mother', t)).join('')}</tr>
      ${kidRow(0)}${kidRow(1)}</tbody>`;
    E.tableSub.textContent = parentsSet() ? '부·모 10칸 완료' : `부·모 ${setCount()}/10칸`;
  }

  let popAt = null;
  function openCellPop(btn) {
    const who = btn.dataset.who, t = TRAITS.find(x => x.k === btn.dataset.k);
    popAt = { who, k: t.k };
    E.pop.innerHTML = `<div class="pop-h">${WHO[who]} · ${t.name}</div><div class="pop-c">${optsOf(who, t).map(g => `<button class="btn chip gchip${S[who][t.k] === g ? ' on' : ''}" data-g="${g}">${g}<small>${phText(t, g)}</small></button>`).join('')}</div>`;
    E.pop.hidden = false;
    const box = E.pop.offsetParent.getBoundingClientRect(), r = btn.getBoundingClientRect();
    const pw = E.pop.offsetWidth, ph = E.pop.offsetHeight;
    let left = r.left + r.width / 2 - pw / 2 - box.left, top = r.bottom + 6 - box.top;
    left = Math.max(6, Math.min(box.width - pw - 6, left));
    if (top + ph > box.height - 6) top = r.top - ph - 6 - box.top;
    E.pop.style.left = left + 'px'; E.pop.style.top = top + 'px';
    sfx.tok();
  }
  function closeCellPop() { E.pop.hidden = true; popAt = null; }
  E.table.addEventListener('click', e => {
    const b = e.target.closest('.tcell'); if (!b || ctx.app.locked || busy) return;
    if (popAt && popAt.who === b.dataset.who && popAt.k === b.dataset.k) { closeCellPop(); return; }
    openCellPop(b);
  });
  E.pop.addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (!b || !popAt || ctx.app.locked) return;
    setParent(popAt.who, popAt.k, b.dataset.g);
    closeCellPop();
  });
  document.addEventListener('pointerdown', e => { if (!E.pop.hidden && !e.target.closest('#mPop, .tcell')) closeCellPop(); });

  function parentsChanged() {
    // 지금 만들던 아이의 던지기는 처음부터, 끝난 아이 기록은 남김
    if (!(kid() && kid().done)) {
      S.thrown = { father: [null, null, null, null, null], mother: [null, null, null, null, null] };
      if (S.joined) { S.kids.splice(S.kidIdx, 1); S.joined = false; }
      S.pick = {}; S.wrongPick = [];
    }
    if (S.many.M > 0) { S.many = newMock().many; toast('부모 유전자형이 바뀌어 [아이 20명 더] 누적을 0으로 돌렸어요', 2800); }
  }
  function setParent(who, k, g) {
    if (S[who][k] === g) return;
    S[who][k] = g;
    parentsChanged();
    sfx.click();
    renderAll(); mark(); ctx.save();
  }
  E.random.addEventListener('click', () => {
    if (ctx.app.locked || busy) return;
    for (const who of ['father', 'mother']) for (const t of TRAITS) { const o = optsOf(who, t); S[who][t.k] = o[Math.floor(Math.random() * o.length)]; }
    parentsChanged();
    sfx.rattle();
    renderAll(); mark(); ctx.save();
  });

  /* ═════ 던지기 ═════ */
  async function throwStick(who, i) {
    if (ctx.app.locked || S.thrown[who][i] != null || !S[who][TRAITS[i].k] || S.joined || phase() === 'next') return;
    if (kid() && kid().done) return;
    const v = Math.random() < 0.5 ? 0 : 1;
    S.thrown[who][i] = v;      // 상태는 바로 정함(새로고침해도 떨어진 상태로 복원)
    const node = svg.querySelector(`.stick[data-who="${who}"][data-i="${i}"]`);
    sfx.throwUp();
    if (node && !ctx.isLow()) {
      node.classList.add('flying');
      const x = stickX(who, i), spin = 540 + 180 * v;
      await tween(650, k => {
        const yy = STICK_Y - Math.sin(Math.PI * k) * 120 + 38 * k;
        node.setAttribute('transform', `translate(${x},${yy}) rotate(${spin * k + 90 * k})`);
      }, 'throw', t => t);
    }
    sfx.clack(i);
    renderSvg();
    // 윗면 유전자가 생식세포로 날아감
    const a = faces(who, i)[v];
    const [tx, ty] = who === 'father' ? SPERM : EGG;
    const fx = svg.querySelector('#mFx');
    if (fx && !ctx.isLow()) {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'flyl');
      g.innerHTML = `<circle r="15"/><text y="6" text-anchor="middle" class="${a === 'X′' ? 'xp' : ''}">${a}</text>`;
      fx.appendChild(g);
      const x0 = stickX(who, i), y0 = STICK_Y + 38, x1 = tx - 40 + i * 20, y1 = ty;
      await tween(380, k => g.setAttribute('transform', `translate(${x0 + (x1 - x0) * k},${y0 + (y1 - y0) * k - Math.sin(Math.PI * k) * 40})`), 'throw');
      g.remove();
    }
    renderAll();
    if (allThrown()) { sfx.ding(); bubble(E.bubble, '정자와 난자가 만들어졌어요! 오른쪽 질문에 답해 보세요.', 'ok', 3600); }
    mark(); ctx.save();
  }
  let throwing = false;
  async function throwAll(only) {
    if (throwing || ctx.app.locked) return;
    throwing = true;
    try {
      for (const who of only ? [only] : ['father', 'mother']) for (let i = 0; i < 5; i++) {
        if (S.thrown[who][i] == null) { throwStick(who, i); await wait(ctx.isLow() ? 60 : 170, 'throwq'); }
      }
    } finally { throwing = false; }
  }
  // 막대: 누르거나 위로 끌어 던지기
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    if (ctx.app.locked) return;
    const st = e.target.closest('.stick:not(.landed):not(.off)');
    if (st) {
      if (!parentsSet()) { bubble(E.bubble, '먼저 오른쪽 표에서 부·모 유전자형 10칸을 모두 정해요.', 'warn', 3000); sfx.wrong(); return; }
      drag = { kind: 'stick', node: st, who: st.dataset.who, i: +st.dataset.i, y0: e.clientY, x0: e.clientX };
      st.setPointerCapture && st.setPointerCapture(e.pointerId);
      return;
    }
    const sp = e.target.closest('#mSperm.ready');
    if (sp && S.qThrowOk) {
      const p = ctx.svgPt(svg, e);
      drag = { kind: 'sperm', node: sp, p0: p, dx: 0, dy: 0 };
      sp.classList.add('lift');
      sp.setPointerCapture && sp.setPointerCapture(e.pointerId);
      sfx.tok();
    } else if (sp) { bubble(E.bubble, '먼저 오른쪽 질문(던지는 것의 뜻)에 답해요.', 'warn', 2800); sfx.wrong(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    if (drag.kind === 'stick') {
      const dy = Math.min(0, e.clientY - drag.y0);
      drag.node.querySelector('.stk-body').setAttribute('transform', `translate(0,${dy * 0.6}) rotate(${(e.clientX - drag.x0) * 0.2})`);
    } else {
      const p = ctx.svgPt(svg, e);
      drag.dx = p.x - drag.p0.x; drag.dy = p.y - drag.p0.y;
      drag.node.setAttribute('transform', `translate(${SPERM[0] + drag.dx},${SPERM[1] + drag.dy})`);
      const near = Math.hypot(SPERM[0] + drag.dx - EGG[0], SPERM[1] + drag.dy - EGG[1]) < 80;
      svg.querySelector('#mEgg') && svg.querySelector('#mEgg').classList.toggle('hot', near);
    }
  });
  const endDrag = e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.kind === 'stick') { throwStick(d.who, d.i); return; }
    d.node.classList.remove('lift');
    const near = Math.hypot(SPERM[0] + d.dx - EGG[0], SPERM[1] + d.dy - EGG[1]) < 80;
    if (near) join(SPERM[0] + d.dx, SPERM[1] + d.dy);
    else {
      tween(250, k => d.node.setAttribute('transform', `translate(${SPERM[0] + d.dx * (1 - k)},${SPERM[1] + d.dy * (1 - k)})`), 'sp');
      if (Math.hypot(d.dx, d.dy) < 8) bubble(E.bubble, '정자를 끌어 아래 난자에 놓아요. (아래 [짝 짓기] 단추로도 돼요)', '', 3000);
    }
    void e;
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', () => { if (drag && drag.kind === 'stick') drag.node.querySelector('.stk-body').removeAttribute('transform'); drag = null; renderSvg(); });
  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const st = e.target.closest('.stick:not(.landed):not(.off)');
    if (st) { e.preventDefault(); throwStick(st.dataset.who, +st.dataset.i); return; }
    if (e.target.closest('#mSperm')) { e.preventDefault(); joinBtn(); }
  });

  /* ═════ 짝 짓기 ═════ */
  async function join(fromX, fromY) {
    if (S.joined || !allThrown() || !S.qThrowOk || ctx.app.locked) return;
    const sp = gamete('father'), eg = gamete('mother');
    const geno = TRAITS.map((t, i) => joinGeno(t.k === 'sex' ? 'sex' : 'm', sp[i], eg[i]));
    const sex = pheno('sex', geno[4]).male ? '남자' : '여자';
    const node = svg.querySelector('#mSperm');
    busy = true;
    if (node && !ctx.isLow()) {
      const x0 = fromX != null ? fromX : SPERM[0], y0 = fromY != null ? fromY : SPERM[1];
      await tween(420, k => { node.setAttribute('transform', `translate(${x0 + (EGG[0] - x0) * k},${y0 + (EGG[1] - y0) * k}) scale(${1 - 0.5 * k})`); node.style.opacity = 1 - 0.7 * k; }, 'sp');
    }
    sfx.pop();
    S.kids[S.kidIdx] = { geno, sex, done: false };
    S.joined = true; S.pick = {}; S.wrongPick = [];
    busy = false;
    renderAll();
    const z = svg.querySelector('#mZygote'); if (z && !ctx.isLow()) { z.classList.add('pop'); }
    bubble(E.bubble, `수정란이 생겼어요 — 같은 번호끼리 짝지어진 유전자형과 성별(${sex})이 기록표에 들어갔어요.`, 'ok', 4200);
    mark(); ctx.save();
  }
  function joinBtn() {
    if (!allThrown()) { bubble(E.bubble, '먼저 부·모의 염색체 10개를 모두 던져요.', 'warn', 2800); sfx.wrong(); return; }
    if (!S.qThrowOk) { bubble(E.bubble, '먼저 오른쪽 질문(던지는 것의 뜻)에 답해요.', 'warn', 2800); sfx.wrong(); return; }
    join();
  }
  E.throwBtn.addEventListener('click', () => {
    if (!parentsSet()) { bubble(E.bubble, '먼저 오른쪽 표에서 부·모 유전자형 10칸을 모두 정해요.', 'warn', 3000); sfx.wrong(); return; }
    throwAll();
  });
  E.joinBtn.addEventListener('click', joinBtn);
  E.againBtn.addEventListener('click', () => {
    if (ctx.app.locked || phase() !== 'next') return;
    S.kidIdx = 1; S.joined = false;
    S.thrown = { father: [null, null, null, null, null], mother: [null, null, null, null, null] };
    S.pick = {}; S.wrongPick = [];
    sfx.whoosh();
    renderAll(); mark(); ctx.save();
    bubble(E.bubble, '둘째는 염색체를 새로 던져요. (앞 아이와 상관없이 다시 정해져요)', '', 3400);
  });

  /* ═════ 단계 카드 (질문 칩·표현형 고르기) ═════ */
  function chipsHTML(list, cur, ok, cls = 'g1') {
    return `<div class="chips ${cls}">${list.map(c => `<button class="btn chip${cur === c.id ? (ok ? ' ok' : ' no') : ''}" data-q="${c.id}" ${ok ? 'disabled' : ''}>${c.t}</button>`).join('')}</div>`;
  }
  function renderStep() {
    const ph = phase();
    let h = '', title = '', sub = '';
    if (ph === 'parents') {
      title = '부모 유전자형 정하기'; sub = `${setCount()}/10칸`;
      h = '<p class="small">위 기록표의 <b>부·모 칸</b>을 눌러 다섯 형질의 유전자형을 골라요. 표현형은 저절로 채워져요. <b>🎲 무작위</b>로 정해도 돼요.</p><p class="note">혀 말기·이마선·보조개·귓불은 교과서 모의 활동처럼 <b>한 쌍의 대립유전자(완전 우성)</b>로 단순화한 모델이에요.</p>';
    } else if (ph === 'throw') {
      title = `염색체 던지기 (${S.kidIdx ? '둘째' : '첫째'})`; sub = `${thrownCount()}/10개`;
      h = '<p class="small">부·모 책상의 염색체 막대를 <b>위로 휙 끌거나 눌러</b> 던져요. 떨어진 막대의 <b>윗면 유전자 하나</b>가 정자·난자로 들어가요. 아래 <b>🤾 모두 던지기</b>도 돼요.</p>';
    } else if (ph === 'qthrow') {
      title = '던지는 것의 뜻'; sub = '';
      h = `<p class="qq">염색체를 던져서 윗면 하나만 고르는 것은?</p>${chipsHTML(QTHROW, S.qThrow, S.qThrowOk, 'g2 qth')}<p class="qfb ${S.qThrow ? 'warn' : ''}">${S.qThrow && !S.qThrowOk ? '✗ 다시 생각해 봐요. 한 쌍 중 하나만 생식세포로 가요.' : ''}</p>`;
    } else if (ph === 'join') {
      title = '짝 짓기'; sub = '';
      h = `<p class="small good">✓ 던지기 = 생식세포가 만들어질 때 대립유전자가 하나씩 나뉘어 들어가는 것</p><p class="small">이제 <b>정자를 끌어 난자에 놓아</b> 같은 번호끼리 짝지어요. (아래 <b>💞 짝 짓기</b> 단추로도 돼요)</p>`;
    } else if (ph === 'qjoin') {
      title = '짝 짓는 것의 뜻';
      h = `<p class="qq">정자와 난자의 염색체를 같은 번호끼리 짝 짓는 것은?</p>${chipsHTML(QJOIN, S.qJoin, S.qJoinOk, 'g4')}<p class="qfb ${S.qJoin ? 'warn' : ''}">${S.qJoin && !S.qJoinOk ? '✗ 다시 생각해 봐요. 정자와 난자가 만나는 과정이에요.' : ''}</p>`;
    } else if (ph === 'pheno') {
      title = `${S.kidIdx ? '둘째' : '첫째'} 아이 표현형 고르기`; sub = '기록표의 유전자형을 보고';
      const row = (key, name, a, b) => `<div class="pk${S.wrongPick.includes(key) ? ' wrong' : ''}" data-key="${key}"><span>${name}</span><div>${[a, b].map(([v, t]) => `<button class="btn chip pchip" data-k="${key}" data-v="${v}" aria-pressed="${S.pick[key] === v}">${t}</button>`).join('')}</div></div>`;
      h = `<div class="pgrid">${TRAITS.filter(t => t.k !== 'sex').map(t => row(t.k, t.name, ['dom', t.dom], ['rec', t.rec])).join('')}
        ${row('sex', '성별', ['M', '남자'], ['F', '여자'])}${row('cb', '적록 색맹', ['n', '정상'], ['cb', '적록 색맹'])}</div>
        <div class="row"><button class="btn primary" id="mFaceBtn" ${Object.keys(S.pick).length < 6 ? 'disabled' : ''}>😊 얼굴 완성</button><span class="fb ${S.wrongPick.length ? 'warn' : 'muted'}">${S.wrongPick.length ? `흔들린 칸 ${S.wrongPick.length}개를 다시 골라요` : `${Object.keys(S.pick).length}/6 골랐어요`}</span></div>`;
    } else if (ph === 'next') {
      title = '첫째 아이 완성!';
      h = '<p class="small">첫째 아이 얼굴이 그려졌어요. 같은 부모에게서 <b>둘째 아이</b>도 만들어 봐요. 아래 <b>🔁 둘째 아이 만들기</b>를 누르면 염색체를 새로 던져요.</p>';
    } else if (ph === 'compare') {
      title = '첫째와 둘째 비교하기'; sub = '다른 형질은 주황 글자';
      h = `<p class="qq">같은 부모의 첫째와 둘째가 다를 수 있는 까닭은?</p>${chipsHTML(QCMP, S.compare, S.compareOk, 'g2 cmp')}<p class="qfb ${S.compare ? 'warn' : ''}">${S.compare && !S.compareOk ? '✗ 다시 생각해 봐요.' : ''}</p>`;
    } else {
      title = '모의 활동 완료'; sub = '';
      h = '<p class="small good">✓ 생식세포를 만들 때마다 어떤 유전자가 들어갈지 새로 정해지므로, 같은 부모의 자녀라도 성별·형질이 다를 수 있어요.</p><p class="small">아래 <b>👶 아이 20명 더</b>로 여러 명을 만들어 비율이 기대 비율 근처에서 어떻게 흔들리는지 봐요.</p>';
    }
    E.stepT.textContent = title; E.stepSub.textContent = sub;
    E.step.innerHTML = h;
    // 무대 아래 단추
    E.throwBtn.disabled = !(ph === 'throw');
    E.joinBtn.disabled = !(ph === 'join');
    E.againBtn.hidden = ph !== 'next';
    E.throwBtn.hidden = ph === 'next';
    E.status.textContent = { parents: '먼저 부모 유전자형을 정해요', throw: `던진 막대 ${thrownCount()}/10`, qthrow: '오른쪽 질문에 답해요', join: '정자 → 난자로 끌어요', qjoin: '오른쪽 질문에 답해요', pheno: '표현형을 골라 얼굴 완성', next: '둘째 아이를 만들어요', compare: '두 아이를 비교해요', done: '두 아이 완성!' }[ph] || '';
  }
  E.step.addEventListener('click', e => {
    if (ctx.app.locked) return;
    const q = e.target.closest('[data-q]');
    if (q) {
      const ph = phase();
      const list = ph === 'qthrow' ? QTHROW : ph === 'qjoin' ? QJOIN : ph === 'compare' ? QCMP : null;
      if (!list) return;
      const c = list.find(x => x.id === q.dataset.q);
      if (ph === 'qthrow') { S.qThrow = c.id; S.qThrowOk = !!c.ok; }
      if (ph === 'qjoin') { S.qJoin = c.id; S.qJoinOk = !!c.ok; }
      if (ph === 'compare') { S.compare = c.id; S.compareOk = !!c.ok; }
      if (c.ok) sfx.ding(); else { sfx.wrong(); shake(q); }
      renderAll(); mark(); ctx.save();
      return;
    }
    const p = e.target.closest('.pchip');
    if (p) {
      S.pick[p.dataset.k] = p.dataset.v;
      S.wrongPick = S.wrongPick.filter(k => k !== p.dataset.k);
      sfx.click(); renderStep(); mark(); ctx.save();
      return;
    }
    if (e.target.closest('#mFaceBtn')) finishFace();
  });
  function finishFace() {
    const k = kid(); if (!k || k.done) return;
    const ph = phObj(k), sx = pheno('sex', k.geno[4]);
    const want = { tongue: ph.tongue, hair: ph.hair, dimple: ph.dimple, ear: ph.ear, sex: sx.male ? 'M' : 'F', cb: sx.cb ? 'cb' : 'n' };
    const wrong = Object.keys(want).filter(key => S.pick[key] !== want[key]);
    S.tries = (S.tries || 0) + (wrong.length ? 1 : 0);
    if (wrong.length) {
      S.wrongPick = wrong;
      sfx.wrong(); renderStep();
      E.step.querySelectorAll('.pk.wrong').forEach(n => shake(n));
      mark(); ctx.save();
      return;
    }
    k.done = true; S.joined = false; S.wrongPick = [];
    if (S.kidIdx === 0) S.thrown = { father: [null, null, null, null, null], mother: [null, null, null, null, null] };
    sfx.sparkle();
    renderAll();
    const card = svg.querySelector(`#mCard${S.kidIdx}`); if (card && !ctx.isLow()) card.classList.add('pop');
    mark(); ctx.save();
  }

  /* ═════ 아이 20명 더 ═════ */
  function expected() {
    if (!parentsSet()) return null;
    const ex = {};
    TRAITS.forEach(t => {
      if (t.k === 'sex') return;
      const cs = crosses('m', S.father[t.k], S.mother[t.k]);
      ex[t.k] = cs.filter(c => pheno('m', c.child) === 'dom').length / 4 * 100;
    });
    const cs = crosses('sex', S.father.sex, S.mother.sex).map(c => pheno('sex', c.child));
    const d = cs.filter(p => !p.male), s = cs.filter(p => p.male);
    ex.male = s.length / cs.length * 100;
    ex.dCB = d.length ? d.filter(p => p.cb).length / d.length * 100 : null;
    ex.sCB = s.length ? s.filter(p => p.cb).length / s.length * 100 : null;
    return ex;
  }
  function renderMany(k = 1) {
    const m = S.many, c = m.c, ex = expected();
    E.manyBtn.disabled = !parentsSet() || ctx.app.locked;
    E.manyN.innerHTML = `누적 <b>${m.M}</b>명 · <i class="exl"></i> 기대 비율 · 아이마다 새로 던져요`;
    E.manyN.title = '점선 = 기대 비율(부모 생식세포 4가지 조합 중 그 표현형 조합 수 ÷ 4 × 100)';
    const pct = (n, d) => (d ? n / d * 100 : 0);
    const row = (label, n, d, e, cls) => {
      const p = pct(n, d) * k;
      return `<div class="brow"><span class="bl">${label}</span><span class="track"><i class="fill ${cls}" style="width:${p}%"></i>${e != null && ex ? `<i class="exp" style="left:${e}%"></i>` : ''}</span><span class="bv">${d ? (pct(n, d)).toFixed(1) + ' %' : '— %'} <small>${n}/${d}명</small></span></div>`;
    };
    const tr = TRAITS.filter(t => t.k !== 'sex');
    E.many.innerHTML = (ex ? '' : '<p class="small muted">부모 유전자형을 정하면 아이를 여러 명 만들 수 있어요.</p>')
      + tr.map(t => row(`${t.short} ${t.dom}`, c[t.k], m.M, ex && ex[t.k], 'b1')).join('')
      + row('남자', c.male, m.M, ex && ex.male, 'b3')
      + row('딸 중 적록 색맹', c.dCB, c.dN, ex && ex.dCB, 'b5')
      + row('아들 중 적록 색맹', c.sCB, c.sN, ex && ex.sCB, 'b5')
      ;
  }
  E.manyBtn.addEventListener('click', () => {
    if (ctx.app.locked || !parentsSet()) return;
    const c = S.many.c;
    for (let n = 0; n < 20; n++) {
      const g = TRAITS.map(t => {
        const F = alleles(S.father[t.k]), M = alleles(S.mother[t.k]);
        return joinGeno(t.k === 'sex' ? 'sex' : 'm', F[Math.random() < 0.5 ? 0 : 1], M[Math.random() < 0.5 ? 0 : 1]);
      });
      TRAITS.forEach((t, i) => { if (t.k !== 'sex' && pheno('m', g[i]) === 'dom') c[t.k]++; });
      const p = pheno('sex', g[4]);
      if (p.male) { c.male++; c.sN++; if (p.cb) c.sCB++; } else { c.dN++; if (p.cb) c.dCB++; }
    }
    S.many.M += 20;
    sfx.ticks(8);
    E.manyBtn.disabled = true;
    tween(ctx.isLow() ? 150 : 600, () => {}, 'many').then(() => { renderMany(); sfx.ding(); });
    renderMany();
    mark(); ctx.save();
  });

  function renderAll() { renderSvg(); renderTable(); renderStep(); renderMany(); }

  return {
    get S() { return S; },
    phase, parentsSet, allThrown,
    init() { renderAll(); },
    onShow() { renderAll(); },
    setQuality() { renderSvg(); },
    reset() { const many = newMock().many; S = newMock(); S.many = many; closeCellPop(); ctx.cancelTweens('throw'); renderAll(); },
    closePop: closeCellPop,
    firstEmptyCell: () => [...E.table.querySelectorAll('.tcell')].find(b => !b.classList.contains('set')),
    firstStick: () => svg.querySelector('.stick:not(.landed):not(.off) .stk'),
    snapshot() { return JSON.parse(JSON.stringify(S)); },
    restore(d) {
      if (!d) return;
      const base = newMock();
      S = Object.assign(base, d);
      S.father = Object.assign(newMock().father, d.father); S.mother = Object.assign(newMock().mother, d.mother);
      S.many = Object.assign(newMock().many, d.many); S.many.c = Object.assign(newMock().many.c, d.many && d.many.c);
    },
    summary() {
      if (!parentsSet()) return '';
      const s = w => TRAITS.map(t => S[w][t.k]).join(' ');
      return `부 ${s('father')} / 모 ${s('mother')}`;
    },
    bridge() {
      const pk = w => ({ tongue: S[w].tongue, hair: S[w].hair, dimple: S[w].dimple, ear: S[w].ear, sex: S[w].sex });
      const m = S.many, c = m.c, p = (n, d) => (d ? +(n / d * 100).toFixed(1) : null);
      return {
        mockFather: pk('father'), mockMother: pk('mother'),
        mockKids: S.kids.filter(Boolean).map(k => ({ geno: k.geno, sex: k.sex, pheno: k.done ? TRAITS.map((t, i) => phLabel(k, i)) : null })),
        mockQ: { throw: { choice: S.qThrow, ok: S.qThrowOk }, join: { choice: S.qJoin, ok: S.qJoinOk }, compare: { choice: S.compare, ok: S.compareOk } },
        kidsTotal: m.M,
        kidsStats: { tongue: p(c.tongue, m.M), hair: p(c.hair, m.M), dimple: p(c.dimple, m.M), ear: p(c.ear, m.M), male: p(c.male, m.M), daughterCB: p(c.dCB, c.dN), sonCB: p(c.sCB, c.sN) },
      };
    },
  };
}
