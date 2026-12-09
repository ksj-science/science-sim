// ①·② 가계도 — 그리기, 유전자형 팝오버, [가계도 확인], 유전자 화살표, 우열·확률·100명 태어나게 하기
import { alleles, pheno, crosses, chance, randomChild, splitFrom } from './genetics.js';

const NS = 'http://www.w3.org/2000/svg';
const R = 30;   // 기호 반지름(지름 60)

/* ───── 가계도 자료 (가상 가족, 교과서 199·200·201쪽 모양) ───── */
const POS8 = { 1: [110, 92], 2: [262, 92], 3: [558, 92], 4: [710, 92], 5: [110, 262], 6: [300, 262], 7: [520, 262], 8: [410, 425] };
const POS10 = { ...POS8, 8: [290, 425], 9: [410, 425], 10: [530, 425] };

export const PEDS = {
  tongue: {
    kind: 'tongue', title: '혀 말기 가계도', pos: POS8,
    people: { 1: ['M', 'roll'], 2: ['F', 'roll'], 3: ['F', 'roll'], 4: ['M', 'no'], 5: ['F', 'roll'], 6: ['M', 'no'], 7: ['F', 'roll'], 8: ['F', 'roll'] },
    couples: [[1, 2, [5, 6]], [4, 3, [7]], [6, 7, [8]]],          // [아버지, 어머니, 자녀]
    // [가계도 확인] 판정용 (교과서 활동 자체 — 'A_' = AA 또는 Aa)
    key: { 1: 'Aa', 2: 'Aa', 3: 'A_', 4: 'aa', 5: 'A_', 6: 'aa', 7: 'Aa', 8: 'Aa' },
    chips: () => [['AA', 'AA'], ['Aa', 'Aa'], ['aa', 'aa'], ['A_', 'AA 또는 Aa']],
    phName: p => (p === 'roll' ? '혀 말기 가능' : '혀 말기 불가능'),
  },
  abo: {
    kind: 'abo', title: 'ABO식 혈액형 가계도', pos: POS8,
    people: { 1: ['M', 'AB'], 2: ['F', 'B'], 3: ['F', 'AB'], 4: ['M', 'O'], 5: ['F', 'A'], 6: ['M', 'B'], 7: ['F', 'A'], 8: ['F', 'O'] },
    couples: [[1, 2, [5, 6]], [4, 3, [7]], [6, 7, [8]]],
    key: { 1: 'AB', 2: 'BO', 3: 'AB', 4: 'OO', 5: 'AO', 6: 'BO', 7: 'AO', 8: 'OO' },
    chips: () => ['AA', 'AO', 'BB', 'BO', 'AB', 'OO'].map(g => [g, g]),
    phName: p => p + '형',
  },
  color: {
    kind: 'color', title: '적록 색맹 가계도', pos: POS10,
    people: { 1: ['M', 'n'], 2: ['F', 'cb'], 3: ['F', 'n'], 4: ['M', 'n'], 5: ['M', 'cb'], 6: ['F', 'n'], 7: ['M', 'cb'], 8: ['M', 'cb'], 9: ['F', 'n'], 10: ['M', 'n'] },
    couples: [[1, 2, [5, 6]], [4, 3, [7]], [7, 6, [8, 9, 10]]],
    key: { 1: 'XY', 2: 'X′X′', 3: 'XX′', 4: 'XY', 5: 'X′Y', 6: 'XX′', 7: 'X′Y', 8: 'X′Y', 9: 'XX′', 10: 'XY' },
    chips: sex => (sex === 'M' ? ['XY', 'X′Y'] : ['XX', 'XX′', 'X′X′']).map(g => [g, g]),
    phName: p => (p === 'cb' ? '적록 색맹' : '정상'),
    tag: { 9: '(가)' },
  },
};
const sexName = s => (s === 'M' ? '남자' : '여자');
const parentsOf = (P, id) => { for (const [f, m, kids] of P.couples) if (kids.includes(+id)) return [f, m]; return null; };
const showG = g => (g === 'A_' ? 'AA/Aa' : g);

/* ───── 우열 판단 칩 (근거가 왜 안 되는지만 알려 줌) ───── */
const DOM = {
  tongue: [
    { id: 'many', t: '혀 말기 가능은 우성 — 가능한 사람이 더 많으니까', why: '사람 수가 많고 적은 것은 우열의 근거가 될 수 없어요. 1·2와 그 자녀 6을 비교해 봐요.', glow: [1, 2, 6] },
    { id: 'sex', t: '혀 말기 가능은 열성 — 4와 6이 남자라서', why: '혀 말기 유전자는 상염색체에 있어 성별과 상관없어요.', glow: [4, 6] },
    { id: 'kid', t: '혀 말기 가능은 우성 — 가능한 1·2에게서 불가능한 6이 태어났으니까', ok: true },
    { id: 'rev', t: '혀 말기 가능은 열성 — 불가능한 6의 부모가 모두 가능하니까', why: '부모에게 없던 형질이 자녀에게 나타나면 그 자녀의 형질이 열성이에요. 6의 형질은 어느 쪽일까요?', glow: [1, 2, 6] },
  ],
  color: [
    { id: 'male', t: '적록 색맹은 우성 — 적록 색맹인 사람이 남자에게 많으니까', why: '남녀 수로는 우열을 정할 수 없어요. 부모와 자녀의 형질을 비교해 봐요.', glow: [3, 4, 7] },
    { id: 'kid', t: '적록 색맹은 열성 — 정상인 3·4에게서 적록 색맹인 7이 태어났으니까', ok: true },
    { id: 'girl', t: '적록 색맹은 열성 — 여자는 적록 색맹이 될 수 없으니까', why: '가계도의 2를 보세요. 여자도 적록 색맹일 수 있어요.', glow: [2] },
    { id: 'mom', t: '적록 색맹은 우성 — 2의 아들 5가 적록 색맹이니까', why: '어머니와 아들의 형질이 같은 것은 우성이든 열성이든 생길 수 있어요.', glow: [2, 5] },
  ],
};

/* ───── 확률 문제 (확률은 가계도 유전자형에서 경우를 세어 구함) ───── */
const PROBQ = {
  tongue: { q: '8의 동생이 태어날 때 혀 말기가 가능할 확률은?', f: 6, m: 7, pred: g => pheno('tongue', g) === 'roll', who: '동생' },
  abo: { q: '8의 동생이 태어날 때 3과 같은 혈액형일 확률은?', f: 6, m: 7, pred: g => pheno('abo', g) === PEDS.abo.people[3][1], who: '동생' },
  color: { q: '(가)가 정상 남자와 결혼했을 때, 자녀 한 명이 적록 색맹인 아들일 확률은?', father: 'XY', m: 9, pred: g => { const p = pheno('color', g); return p.male && p.cb; }, who: '자녀' },
};
const PCT = [0, 25, 50, 75, 100];

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

/** 가계도 하나의 상태 */
function newState() {
  return { dom: null, domOk: false, geno: {}, marks: {}, passed: false, prob: null, probOk: false, sim: null, kids: [], kidsTried: false, kidsOk: false, tries: 0 };
}

/**
 * 가계도 탭 만들기
 * opt: { tab, svg, pop, bubble, views: ['tongue','abo'] | ['color'], els: {...패널 요소} }
 */
export function createPedTab(ctx, opt) {
  const { sfx, tween, bubble, shake, mark, toast } = ctx;
  const S = { view: opt.views[0] };
  for (const v of opt.views) S[v] = newState();
  const svg = opt.svg, pop = opt.pop, E = opt.els;
  let fxLayer = null, popFor = null;

  const P = () => PEDS[S.view];
  const st = () => S[S.view];
  const probOf = v => {
    const q = PROBQ[v], K = PEDS[v].key;
    return chance(v, q.father || K[q.f], K[q.m], q.pred);
  };

  /* ═════ 그리기 ═════ */
  function renderSvg() {
    const Pd = P(), s = st();
    svg.innerHTML = '';
    const defs = el('defs', {}, svg);
    defs.innerHTML = `<filter id="${opt.tab}Sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity=".25"/></filter>
      <marker id="${opt.tab}ArF" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f7fd6"/></marker>
      <marker id="${opt.tab}ArM" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#e0791f"/></marker>`;
    el('text', { x: 14, y: 26, class: 'ttl' }, svg).textContent = Pd.title;
    // 세대 표시
    [['1세대', 92], ['2세대', 262], ['3세대', 425]].forEach(([t, y]) => { const x = el('text', { x: 14, y: y + 5, class: 'gen' }, svg); x.textContent = t; });
    // 선
    const lines = el('g', { class: 'plines' }, svg);
    for (const [f, m, kids] of Pd.couples) {
      const a = Pd.pos[f], b = Pd.pos[m];
      const x1 = Math.min(a[0], b[0]) + R, x2 = Math.max(a[0], b[0]) - R, y = a[1];
      el('line', { x1, y1: y, x2, y2: y }, lines);
      const mx = (a[0] + b[0]) / 2, ky = Pd.pos[kids[0]][1], by = ky - R - 30;
      el('line', { x1: mx, y1: y, x2: mx, y2: by }, lines);
      const xs = kids.map(k => Pd.pos[k][0]);
      const lo = Math.min(mx, ...xs), hi = Math.max(mx, ...xs);
      if (hi > lo) el('line', { x1: lo, y1: by, x2: hi, y2: by }, lines);
      kids.forEach(k => el('line', { x1: Pd.pos[k][0], y1: by, x2: Pd.pos[k][0], y2: Pd.pos[k][1] - R }, lines));
    }
    // 사람
    for (const id of Object.keys(Pd.people)) drawPerson(id);
    drawLegend();
    if (S.view === 'color') drawCouple();
    fxLayer = el('g', { class: 'fx' }, svg);
  }

  function personLabel(id) {
    const Pd = P(), s = st(), [sex, ph] = Pd.people[id];
    const g = s.geno[id];
    return `${id}번 ${Pd.tag && Pd.tag[id] ? Pd.tag[id] + ' ' : ''}${sexName(sex)}, ${Pd.phName(ph)}, 유전자형 ${g ? (g === 'A_' ? 'AA 또는 Aa' : g) : '아직 안 씀'}`;
  }

  function drawPerson(id) {
    const Pd = P(), s = st(), [sex, ph] = Pd.people[id], [x, y] = Pd.pos[id];
    const outer = el('g', { class: 'pp', 'data-id': id, id: `${S.view}-p${id}`, transform: `translate(${x},${y})`, tabindex: 0, role: 'button', 'aria-label': personLabel(id) }, svg);
    const g = el('g', { class: 'pbody' + (s.marks[id] ? ' ' + s.marks[id] : '') }, outer);
    el('rect', { x: -R - 14, y: -R - 10, width: 2 * R + 28, height: 2 * R + 60, fill: 'transparent', class: 'hit' }, g);
    const cls = `sym ph-${S.view}-${ph}`;
    const shp = sex === 'M'
      ? el('rect', { x: -R, y: -R, width: 2 * R, height: 2 * R, rx: 5, class: cls }, g)
      : el('circle', { r: R, class: cls }, g);
    if (!ctx.isLow()) shp.setAttribute('filter', `url(#${opt.tab}Sh)`);
    if (S.view === 'abo') { const t = el('text', { y: 7, class: 'abo-t', 'text-anchor': 'middle' }, g); t.textContent = ph; }
    if (S.view === 'color') { const t = el('text', { y: 5, class: 'chr-t', 'text-anchor': 'middle' }, g); t.textContent = sex === 'M' ? 'XY' : 'XX'; }
    const num = el('text', { y: R + 18, class: 'pnum', 'text-anchor': 'middle' }, g);
    num.textContent = id;
    if (Pd.tag && Pd.tag[id]) { const t = el('text', { x: R + 6, y: -R + 4, class: 'ptag2' }, g); t.textContent = Pd.tag[id]; }
    const gv = s.geno[id];
    const shown = s.passed && gv === 'A_' ? 'A_' : gv ? showG(gv) : '?';
    const gt = el('text', { y: R + 40, class: 'pgeno' + (gv ? '' : ' empty'), 'text-anchor': 'middle' }, g);
    if (gv && S.view === 'color') alleles(gv).forEach(a => { const ts = el('tspan', { class: a === 'X′' ? 'xp' : '' }, gt); ts.textContent = a; });
    else gt.textContent = shown;
    if (s.marks[id] === 'ok') { el('circle', { cx: R - 2, cy: -R + 2, r: 11, class: 'okdot' }, g); const t = el('text', { x: R - 2, y: -R + 7, class: 'okdot-t', 'text-anchor': 'middle' }, g); t.textContent = '✓'; }
    if (s.marks[id] === 'unsure') { el('circle', { cx: R - 2, cy: -R + 2, r: 11, class: 'qdot' }, g); const t = el('text', { x: R - 2, y: -R + 7, class: 'okdot-t', 'text-anchor': 'middle' }, g); t.textContent = '?'; }
  }

  function drawLegend() {
    const lg = el('g', { class: 'legend', transform: 'translate(640,382)' }, svg);
    el('rect', { x: 0, y: 0, width: 168, height: S.view === 'abo' ? 92 : 118, rx: 10, class: 'legbg' }, lg);
    let y = 24;
    const row = (shape, cls, label) => {
      if (shape === 'r') el('rect', { x: 12, y: y - 11, width: 18, height: 18, rx: 3, class: cls }, lg);
      else el('circle', { cx: 21, cy: y - 2, r: 9, class: cls }, lg);
      const t = el('text', { x: 40, y: y + 3, class: 'lbl sm' }, lg); t.textContent = label; y += 26;
    };
    row('c', 'sym plain', '여자'); row('r', 'sym plain', '남자');
    if (S.view === 'tongue') { row('r', 'sym ph-tongue-roll', '혀 말기 가능'); row('r', 'sym ph-tongue-no', '혀 말기 불가능'); }
    if (S.view === 'color') { row('r', 'sym ph-color-n', '정상'); row('r', 'sym ph-color-cb', '적록 색맹'); }
    if (S.view === 'abo') { const t = el('text', { x: 12, y: y + 2, class: 'lbl sm' }, lg); t.textContent = '기호 안 글자 = 혈액형'; }
  }

  function drawCouple() {
    const g = el('g', { class: 'couple', id: 'xCouple', transform: 'translate(628,212)' }, svg);
    el('rect', { x: 0, y: 0, width: 180, height: 132, rx: 12, class: 'cpbg' }, g);
    const t = el('text', { x: 90, y: 22, class: 'lbl sm b', 'text-anchor': 'middle' }, g); t.textContent = '가상 부부 (확률 문제)';
    el('circle', { cx: 52, cy: 66, r: 22, class: 'sym ph-color-n' }, g);
    el('rect', { x: 106, y: 44, width: 44, height: 44, rx: 4, class: 'sym ph-color-n' }, g);
    el('line', { x1: 74, y1: 66, x2: 106, y2: 66, class: 'cpline' }, g);
    const a = el('text', { x: 52, y: 110, class: 'lbl sm', 'text-anchor': 'middle' }, g); a.textContent = '(가) 9';
    const b = el('text', { x: 128, y: 110, class: 'lbl sm', 'text-anchor': 'middle' }, g); b.textContent = '정상 남자 XY';
    const c = el('text', { x: 90, y: 126, class: 'lbl xs muted', 'text-anchor': 'middle' }, g); c.textContent = '';
  }

  /* ═════ 팝오버 (유전자형 칩) ═════ */
  function openPop(id) {
    const Pd = P(), s = st(), sex = Pd.people[id][0];
    const node = svg.querySelector(`.pp[data-id="${id}"]`);
    if (!node) return;
    popFor = id;
    svg.querySelectorAll('.pp').forEach(n => n.classList.toggle('sel', n === node));
    pop.innerHTML = `<div class="pop-h">${id}번 ${Pd.tag && Pd.tag[id] ? Pd.tag[id] + ' ' : ''}· ${sexName(sex)} · ${Pd.phName(Pd.people[id][1])}</div>
      <div class="pop-c">${Pd.chips(sex).map(([v, t]) => `<button class="btn chip gchip${s.geno[id] === v ? ' on' : ''}" data-g="${v}">${t}</button>`).join('')}
      ${s.geno[id] ? '<button class="btn chip ghost" data-g="">지우기</button>' : ''}</div>`;
    pop.hidden = false;
    const box = pop.parentElement.getBoundingClientRect(), r = node.querySelector('.sym').getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = r.right + 10 - box.left, top = r.top + r.height / 2 - ph / 2 - box.top;
    if (left + pw > box.width - 6) left = r.left - 10 - pw - box.left;
    if (left < 6) left = Math.max(6, Math.min(box.width - pw - 6, r.left + r.width / 2 - pw / 2 - box.left));
    top = Math.max(6, Math.min(box.height - ph - 6, top));
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
    sfx.tok();
    const first = pop.querySelector('.gchip.on') || pop.querySelector('.gchip');
    if (first && opt.kbd) first.focus();
  }
  function closePop() {
    if (pop.hidden) return;
    pop.hidden = true; popFor = null;
    svg.querySelectorAll('.pp.sel').forEach(n => n.classList.remove('sel'));
  }
  pop.addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (!b || ctx.app.locked) return;
    const s = st(), id = popFor;
    const v = b.dataset.g;
    if (v) s.geno[id] = v; else delete s.geno[id];
    delete s.marks[id];
    sfx.click();
    const back = svg.querySelector(`.pp[data-id="${id}"]`);
    closePop();
    renderAll();
    // 다음 빈 사람으로 초점 (키보드)
    if (opt.kbd && back) { const n = svg.querySelector(`.pp[data-id="${id}"]`); n && n.focus(); }
    mark(); ctx.save();
  });
  document.addEventListener('pointerdown', e => { if (!pop.hidden && !e.target.closest('.gpop') && !e.target.closest(`#${svg.id} .pp`)) closePop(); });

  function onPerson(id) {
    if (ctx.app.locked) return;
    const s = st();
    if (s.passed) { showFlow(id); return; }
    if (popFor === id) { closePop(); return; }
    openPop(id);
  }
  svg.addEventListener('click', e => { const n = e.target.closest('.pp'); if (n) { opt.kbd = false; onPerson(n.dataset.id); } });
  svg.addEventListener('keydown', e => {
    const n = e.target.closest('.pp'); if (!n) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opt.kbd = true; onPerson(n.dataset.id); }
  });

  /* ═════ 유전자 화살표 (확인 통과 뒤) ═════ */
  function showFlow(id) {
    const Pd = P(), s = st(), par = parentsOf(Pd, id);
    if (!fxLayer) return;
    fxLayer.innerHTML = '';
    svg.querySelectorAll('.pp').forEach(n => n.classList.remove('glow', 'dim'));
    if (!par) { bubble(opt.bubble, `${id}번은 1세대예요. 부모가 가계도에 없어요. 자녀(2세대)를 눌러 보세요.`, '', 3600); sfx.tok(); return; }
    const [f, m] = par, K = Pd.key;
    let sp = K[id] === 'A_' ? null : splitFrom(K[id], K[f] === 'A_' ? 'Aa' : K[f], K[m] === 'A_' ? 'Aa' : K[m]);
    if (!sp) {
      bubble(opt.bubble, `${id}번은 부모 ${f}·${m}에게서 A를 적어도 하나 받았어요. 나머지 하나가 A인지 a인지는 자녀·부모로도 정해지지 않아요.`, '', 5200);
      [f, m, +id].forEach(k => { const n = svg.querySelector(`.pp[data-id="${k}"]`); n && n.classList.add('glow'); });
      sfx.tok(); return;
    }
    [f, m, +id].forEach(k => { const n = svg.querySelector(`.pp[data-id="${k}"]`); n && n.classList.add('glow'); });
    const [cx, cy] = Pd.pos[id];
    const drop = (from, letter, col, dx, delay) => {
      const [fx, fy] = Pd.pos[from];
      const path = el('path', { d: `M${fx} ${fy + R + 4} Q ${(fx + cx) / 2} ${Math.min(fy, cy) - 10} ${cx + dx} ${cy - R - 28}`, class: 'flow ' + col, 'marker-end': `url(#${opt.tab}Ar${col === 'fa' ? 'F' : 'M'})` }, fxLayer);
      const len = path.getTotalLength();
      path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
      const pill = el('g', { class: 'apill ' + col }, fxLayer);
      el('rect', { x: -19, y: -15, width: 38, height: 28, rx: 14 }, pill);
      const t = el('text', { y: 6, 'text-anchor': 'middle', class: letter === 'X′' ? 'xp' : '' }, pill); t.textContent = letter;
      const ms = ctx.isLow() ? 300 : 900;
      return ctx.wait(delay, 'flow').then(() => { sfx.swoosh(); return tween(ms, k => {
        path.style.strokeDashoffset = len * (1 - k);
        const p = path.getPointAtLength(len * k);
        pill.setAttribute('transform', `translate(${p.x},${p.y})`);
      }, 'flow'); });
    };
    ctx.cancelTweens('flow');
    drop(f, sp.f, 'fa', -20, 0);
    drop(m, sp.m, 'mo', 20, 350);
    const fs = Pd.people[f][0] === 'M' ? '아버지' : '어머니';
    let extra = '';
    if (S.view === 'color') extra = Pd.people[id][0] === 'M' ? ' 아들의 X는 늘 어머니에게서, Y는 아버지에게서 와요.' : ' 딸은 아버지와 어머니에게서 X를 하나씩 받아요.';
    if (S.view === 'abo' && id === '8') extra = ' 6과 7이 O를 하나씩 줬어요.';
    bubble(opt.bubble, `${id}번은 <b style="color:#2f7fd6">${fs} ${f}</b>에게서 <b>${sp.f}</b>, <b style="color:#c4620f">어머니 ${m}</b>에게서 <b>${sp.m}</b>를 받았어요.${extra}`, 'ok', 5200);
  }

  function glow(ids, ms = 3200) {
    svg.querySelectorAll('.pp').forEach(n => n.classList.toggle('glow', ids.includes(+n.dataset.id)));
    clearTimeout(glow.t); glow.t = setTimeout(() => svg.querySelectorAll('.pp.glow').forEach(n => n.classList.remove('glow')), ms);
  }

  /* ═════ 패널 ═════ */
  function renderDom() {
    if (!E.dom) return;
    const v = S.view, s = st();
    E.domCard.hidden = !DOM[v];
    if (!DOM[v]) return;
    E.dom.innerHTML = DOM[v].filter(c => !s.domOk || c.ok).map(c => `<button class="btn chip${s.dom === c.id ? (s.domOk ? ' ok' : ' no') : ''}" data-v="${c.id}" ${s.domOk ? 'disabled' : ''}>${c.t}</button>`).join('');
    const c = DOM[v].find(x => x.id === s.dom);
    E.domFb.className = 'qfb ' + (c ? (c.ok ? 'good' : 'warn') : '');
    E.domFb.innerHTML = !c ? '' : c.ok ? '✓ 맞아요. 부모에게 없던 형질이 자녀에게 나타나면 그 형질이 열성이에요.' : '✗ ' + c.why;
  }
  E.dom && E.dom.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b || ctx.app.locked) return;
    const s = st(); if (s.domOk) return;
    const c = DOM[S.view].find(x => x.id === b.dataset.v);
    s.dom = c.id; s.domOk = !!c.ok;
    if (c.ok) { sfx.ding(); glow(S.view === 'color' ? [3, 4, 7] : [1, 2, 6]); }
    else { sfx.wrong(); shake(b); if (c.glow) glow(c.glow); }
    renderDom(); mark(); ctx.save();
  });

  function renderCheck() {
    const Pd = P(), s = st(), n = Object.keys(Pd.people).length, filled = Object.keys(Pd.people).filter(i => s.geno[i]).length;
    E.check.disabled = s.passed || filled < n;
    E.check.textContent = s.passed ? '✔ 확인 완료' : `✔ 가계도 확인 (${filled}/${n})`;
    E.check.classList.toggle('primary', !s.passed && filled === n);
    if (s.passed) { E.checkFb.className = 'fb good'; E.checkFb.innerHTML = '✓ 모두 맞아요! 사람을 누르면 부모에게서 받은 유전자가 보여요.'; }
    else if (!s.lastCheck) { E.checkFb.className = 'fb muted'; E.checkFb.textContent = filled < n ? '사람을 눌러 유전자형을 골라요' : '다 썼으면 확인해요'; }
  }
  E.check.addEventListener('click', () => {
    if (ctx.app.locked) return;
    const Pd = P(), s = st();
    let bad = 0, unsure = 0;
    for (const id of Object.keys(Pd.people)) {
      const v = s.geno[id], k = Pd.key[id];
      if (v === k) s.marks[id] = 'ok';
      else if (k === 'A_' && (v === 'AA' || v === 'Aa')) { s.marks[id] = 'unsure'; unsure++; }
      else { s.marks[id] = 'wrong'; bad++; }
    }
    closePop();
    if (!bad && !unsure) {
      s.passed = true; s.lastCheck = null;
      sfx.chord();
      renderAll();
      let msg = '🎉 가계도의 유전자형이 모두 맞아요! 사람을 눌러 부모에게서 받은 유전자를 확인해 봐요.';
      if (S.view === 'tongue') msg = '🎉 모두 맞아요! 3·5는 <b>A_</b> — 자녀·부모로도 하나가 정해지지 않아요. 다른 사람을 눌러 보세요.';
      if (S.view === 'abo') msg = '🎉 모두 맞아요! A와 B는 O에 대해 우성, A와 B 사이에는 우열이 없어요(AB형). 8을 눌러 보세요.';
      if (S.view === 'color') msg = '🎉 모두 맞아요! XX′ 여자는 정상이지만 X′을 자녀에게 줄 수 있어요. 아들을 눌러 보세요.';
      bubble(opt.bubble, msg, 'ok', 5600);
    } else {
      s.tries++;
      s.lastCheck = { bad, unsure };
      sfx.wrong();
      renderAll();
      svg.querySelectorAll('.pbody.wrong, .pbody.unsure').forEach(g => shake(g));
      E.checkFb.className = 'fb warn';
      E.checkFb.innerHTML = [bad ? `주황 테두리 ${bad}명을 다시 살펴봐요.` : '', unsure ? `'?' 표시 ${unsure}명: 이 사람의 유전자형을 하나로 정할 수 있을까?` : ''].filter(Boolean).join(' ');
      const tip = S.view === 'color' ? '남자는 X를 어머니에게서, Y를 아버지에게서 받아요.' : '틀린 사람의 부모나 자녀를 함께 살펴봐요.';
      bubble(opt.bubble, tip, 'warn', 4200);
    }
    mark(); ctx.save();
  });

  function renderKids() {
    if (!E.kidsCard) return;
    const s = S.abo;
    E.kidsCard.hidden = S.view !== 'abo';
    E.kids.querySelectorAll('[data-v]').forEach(b => {
      const on = s.kids.includes(b.dataset.v);
      b.setAttribute('aria-pressed', on);
      b.disabled = s.kidsOk;
    });
    E.kidsBtn.disabled = s.kidsOk || !s.kids.length;
    E.kidsCard.classList.toggle('solved', s.kidsOk);
    E.kidsFb.className = 'qfb ' + (s.kidsOk ? 'good' : s.kidsTried ? 'warn' : '');
    E.kidsFb.innerHTML = s.kidsOk ? '✓ 맞아요. 6과 7이 각각 줄 수 있는 유전자 두 가지를 짝지으면 4가지 경우가 나와요.'
      : s.kidsTried ? '✗ 빠졌거나 나올 수 없는 혈액형이 있어요. 6과 7이 줄 수 있는 유전자를 짝지어 봐요.' : '';
  }
  if (E.kids) {
    E.kids.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b || ctx.app.locked || S.abo.kidsOk) return;
      const s = S.abo, v = b.dataset.v;
      s.kids = s.kids.includes(v) ? s.kids.filter(x => x !== v) : [...s.kids, v];
      s.kidsTried = false;
      sfx.click(); renderKids(); mark(); ctx.save();
    });
    E.kidsBtn.addEventListener('click', () => {
      if (ctx.app.locked) return;
      const s = S.abo, K = PEDS.abo.key;
      const can = new Set(crosses('abo', K[6], K[7]).map(c => pheno('abo', c.child) + '형'));
      s.kidsOk = s.kids.length === can.size && s.kids.every(k => can.has(k));
      s.kidsTried = true;
      if (s.kidsOk) sfx.ding(); else { sfx.wrong(); shake(E.kids); }
      renderKids(); mark(); ctx.save();
    });
  }

  function renderProb() {
    const v = S.view, s = st(), q = PROBQ[v];
    E.probQ.textContent = q.q;
    E.prob.innerHTML = PCT.map(p => `<button class="btn chip${s.prob === p ? (s.probOk ? ' ok' : ' no') : ''}" data-v="${p}" ${s.probOk ? 'disabled' : ''}>${p} %</button>`).join('');
    E.probFb.className = 'qfb ' + (s.prob == null ? '' : s.probOk ? 'good' : 'warn');
    E.probFb.innerHTML = s.prob == null ? '' : s.probOk ? '✓ 맞아요. 부모의 생식세포를 짝지은 경우를 세어 보면:' : '✗ 다시 생각해 봐요. 부모가 줄 수 있는 유전자를 짝지어 경우를 세어 봐요.';
    E.pairs.hidden = !s.probOk;
    if (s.probOk) {
      const K = P().key, fG = q.father || K[q.f], mG = K[q.m];
      const fN = q.father ? '정상 남자' : `${q.f}`, mN = v === 'color' ? '(가)' : `${q.m}`;
      E.pairs.innerHTML = `<span class="pl">${fN}(${fG}) × ${mN}(${mG})</span>` + crosses(v, fG, mG).map(c => {
        const hit = q.pred(c.child);
        let ph;
        if (v === 'color') { const p = pheno('color', c.child); ph = (p.male ? '아들' : '딸') + ' · ' + (p.cb ? '적록 색맹' : '정상'); }
        else ph = PEDS[v].phName(pheno(v, c.child));
        return `<span class="pc${hit ? ' hit' : ''}"><span class="pf"><b class="fa">${c.f}</b>+<b class="mo">${c.m}</b>→${c.child}</span><small>${ph}</small></span>`;
      }).join('');
    }
  }
  E.prob.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b || ctx.app.locked) return;
    const s = st(); if (s.probOk) return;
    s.prob = +b.dataset.v; s.probOk = s.prob === probOf(S.view);
    if (s.probOk) sfx.ding(); else { sfx.wrong(); shake(b); }
    renderProb(); mark(); ctx.save();
  });

  /* ═════ 100명 태어나게 하기 ═════ */
  const SIMROWS = {
    tongue: [['roll', '혀 말기 가능', 'b1'], ['no', '혀 말기 불가능', 'b2']],
    abo: [['A', 'A형', 'b1'], ['B', 'B형', 'b2'], ['AB', 'AB형', 'b3'], ['O', 'O형', 'b4']],
  };
  function runSim() {
    if (ctx.app.locked) return;
    const v = S.view, s = st(), K = PEDS[v].key, q = PROBQ[v];
    const fG = q.father || K[q.f], mG = K[q.m];
    const res = {};
    if (v === 'color') {
      Object.assign(res, { daughterN: 0, daughterCB: 0, sonN: 0, sonCB: 0 });
      for (let i = 0; i < 100; i++) {
        const p = pheno('color', randomChild('color', fG, mG).child);
        if (p.male) { res.sonN++; if (p.cb) res.sonCB++; } else { res.daughterN++; if (p.cb) res.daughterCB++; }
      }
    } else {
      SIMROWS[v].forEach(([k]) => { res[k] = 0; });
      for (let i = 0; i < 100; i++) res[pheno(v, randomChild(v, fG, mG).child)]++;
    }
    s.sim = res; ctx.lastSim = { which: v, counts: res };
    E.simBtn.disabled = true;
    sfx.ticks(10);
    // 막대가 0에서 자라는 애니메이션
    renderSim(0);
    tween(ctx.isLow() ? 200 : 900, k => renderSim(k), 'sim').then(() => { sfx.ding(); E.simBtn.disabled = false; renderSim(1); });
    mark(); ctx.save();
  }
  E.simBtn.addEventListener('click', runSim);

  function barRow(label, n, tot, cls, sub) {
    const pct = tot ? n / tot * 100 : 0;
    return `<div class="brow"><span class="bl">${label}</span><span class="track"><i class="fill ${cls}" style="width:${pct}%"></i></span><span class="bv">${n}명 <small>${sub != null ? sub : Math.round(pct) + ' %'}</small></span></div>`;
  }
  function renderSim(k = 1) {
    const v = S.view, s = st();
    E.simBtn.innerHTML = v === 'color' ? '👶 자녀 100명 태어나게 하기' : '👶 동생 100명 태어나게 하기';
    E.simSub.textContent = v === 'color' ? '(가) × 정상 남자 · 매번 새로 100명' : '6 × 7 · 매번 새로 100명';
    if (!s.sim) { E.sim.innerHTML = `<p class="muted small">${v === 'color' ? '(가)와 정상 남자 사이에서' : '6과 7 사이에서'} 100명을 태어나게 해 봐요. (각 부모가 대립유전자 하나를 50 %씩 줌)</p>`; return; }
    const r = s.sim, f = x => Math.round(x * k);
    if (v === 'color') {
      const dp = r.daughterN ? (r.daughterCB / r.daughterN * 100).toFixed(1) : '0.0', sp = r.sonN ? (r.sonCB / r.sonN * 100).toFixed(1) : '0.0';
      E.sim.innerHTML = barRow('딸 · 정상', f(r.daughterN - r.daughterCB), 100, 'b1') + barRow('딸 · 적록 색맹', f(r.daughterCB), 100, 'b5')
        + '<div class="bsep"></div>' + barRow('아들 · 정상', f(r.sonN - r.sonCB), 100, 'b1') + barRow('아들 · 적록 색맹', f(r.sonCB), 100, 'b5')
        + (k >= 1 ? `<p class="simsum">딸 ${r.daughterN}명 중 적록 색맹 <b>${dp} %</b> · 아들 ${r.sonN}명 중 적록 색맹 <b>${sp} %</b> · 100명 중 적록 색맹인 아들 <b>${r.sonCB} %</b></p>` : '<p class="simsum">&nbsp;</p>');
    } else {
      E.sim.innerHTML = SIMROWS[v].map(([key, label, cls]) => barRow(label, f(r[key]), 100, cls)).join('');
    }
  }

  /* ═════ 보기 전환 (① 혀 말기 / ABO) ═════ */
  function setView(v, quiet) {
    if (!S[v] || v === S.view) return;
    S.view = v;
    closePop(); ctx.cancelTweens('flow');
    opt.viewBtns && opt.viewBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
    if (!quiet) sfx.whoosh();
    renderAll(); mark(); ctx.save();
  }
  opt.viewBtns && opt.viewBtns.forEach(b => b.addEventListener('click', () => { if (!ctx.app.locked) setView(b.dataset.view); }));

  function renderAll() {
    renderSvg(); renderDom(); renderCheck(); renderKids(); renderProb(); renderSim();
    if (opt.viewBtns) opt.viewBtns.forEach(b => b.classList.toggle('done', !!S[b.dataset.view].passed));
  }

  return {
    S,
    get view() { return S.view; },
    setView,
    init() { renderAll(); },
    onShow() { renderAll(); },
    setQuality() { renderSvg(); },
    reset() { S[S.view] = newState(); closePop(); ctx.cancelTweens('flow'); renderAll(); },
    closePop,
    probOf,
    personEl: id => svg.querySelector(`.pp[data-id="${id}"] .sym`),
    firstEmpty: () => { const Pd = P(), s = st(); const id = Object.keys(Pd.people).find(i => !s.geno[i]); return id ? svg.querySelector(`.pp[data-id="${id}"] .sym`) : null; },
    firstWrong: () => svg.querySelector('.pbody.wrong .sym, .pbody.unsure .sym'),
    allFilled: () => { const Pd = P(), s = st(); return Object.keys(Pd.people).every(i => s.geno[i]); },
    snapshot() {
      const o = { view: S.view };
      for (const v of opt.views) { const s = S[v]; o[v] = { dom: s.dom, domOk: s.domOk, geno: s.geno, marks: s.marks, passed: s.passed, prob: s.prob, probOk: s.probOk, sim: s.sim, kids: s.kids, kidsTried: s.kidsTried, kidsOk: s.kidsOk, tries: s.tries }; }
      return o;
    },
    restore(d) {
      if (!d) return;
      for (const v of opt.views) if (d[v]) Object.assign(S[v], newState(), d[v]);
      if (d.view && S[d.view]) S.view = d.view;
      opt.viewBtns && opt.viewBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === S.view));
    },
    bridge() {
      const o = {};
      for (const v of opt.views) {
        const s = S[v], Pd = PEDS[v], geno = {};
        Object.keys(Pd.people).forEach(i => { geno[i] = s.geno[i] ? (s.geno[i] === 'A_' ? 'AA 또는 Aa' : s.geno[i]) : null; });
        o[v + 'Geno'] = geno; o[v + 'Passed'] = s.passed; o[v + 'Prob'] = s.prob;
        if (DOM[v]) o[v + 'Dom'] = { choice: s.dom, ok: s.domOk };
        if (v === 'abo') o.aboKids = { choice: s.kids, ok: s.kidsOk };
      }
      return o;
    },
  };
}
