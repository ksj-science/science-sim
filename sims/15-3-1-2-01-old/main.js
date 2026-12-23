// 15-3-1-2-01-old 일정 성분비 법칙을 입자 모형으로 설명하기
// 단순화: 원자 모형은 그림 Ⅰ-11처럼 산소 = 큰 빨간 공, 수소 = 작은 회색 공으로 고정.
// 공끼리 겹쳐 붙으면 결합한 것으로 보고, 붙은 덩어리의 원자 구성으로 분자를 판정한다.
import { sound } from '../../lib/sound.js';
import { toast } from '../../lib/utils.js';
import { SimSave } from '../../lib/sim-save.js';
import { SimGuide } from '../../lib/sim-guide.js';

const UNIT = '15-3-1-2-01-old';
var NS = 'http://www.w3.org/2000/svg';
var R = { H: 22, O: 34 };
var TRAY_Y = 486;                    // 이 아래에 놓으면 자석 통으로 돌아감
var MASS = { H: 1, O: 16 };          // 상대 질량(막대 칸 수 계산용, 화면에 숫자로 표시하지 않음)
var $ = function (id) { return document.getElementById(id); };
var svg = $('board'), atomLayer = $('atoms'), molLayer = $('mols');

var booting = true;
var tab = 'water', massView = false, maxWater = 0, maxPerox = 0, locked = false;
var massSeen = new Set();            // 질량 막대를 보면서 거친 물 분자 수(1개 이상)
var curN = { water: 0, perox: 0 };   // 지금 칠판에 완성된 분자 수
var sets = { water: makeSet(), perox: makeSet() };

/* ───────── 효과음 ───────── */
var tone = function (o) { sound._tone(o); };
var sfx = {
  pick: function () { tone({ freq: 520, freq2: 640, type: 'sine', dur: 0.07, vol: 0.12 }); },
  stick: function () { tone({ freq: 1500, freq2: 1000, type: 'square', dur: 0.025, vol: 0.05 }); tone({ freq: 420, type: 'triangle', dur: 0.09, vol: 0.16, delay: 0.02 }); },
  bond: function () { tone({ freq: 660, freq2: 990, type: 'sine', dur: 0.1, vol: 0.14 }); },
  back: function () { sound.softLow(); },
  whoosh: function () { sound.whoosh(); tone({ freq: 700, freq2: 1100, type: 'sine', dur: 0.08, vol: 0.04 }); },
  molecule: function () { [784, 988, 1319].forEach(function (f, i) { tone({ freq: f, type: 'triangle', dur: 0.26, vol: 0.11, delay: i * 0.07 }); }); },
  mission: function () { [880, 1319].forEach(function (f, i) { tone({ freq: f, type: 'sine', dur: 0.32, vol: 0.13, delay: i * 0.1 }); }); },
  hint: function () { [660, 990].forEach(function (f, i) { tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.08, delay: i * 0.09 }); }); },
  fanfare: function () {
    [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.12, delay: i * 0.12 }); });
    tone({ freq: 1568, type: 'sine', dur: 0.8, vol: 0.06, delay: 0.55 });
  },
};

function makeSet() {
  var list = [];
  for (var i = 0; i < 6; i++) list.push({ el: 'H', hx: 150 + i * 62, hy: 528 });
  for (var j = 0; j < 6; j++) list.push({ el: 'O', hx: 156 + j * 84, hy: 586 });
  list.forEach(function (a, k) { a.id = k; a.x = a.hx; a.y = a.hy; a.onBoard = false; });
  return list;
}
function atoms() { return sets[tab]; }

// ---------- 그리기 ----------
function drawAtoms() {
  atomLayer.innerHTML = '';
  atoms().forEach(function (a) {
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'atom'); g.dataset.id = a.id; g.dataset.el = a.el;
    g.style.cursor = 'grab';
    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', R[a.el]); c.setAttribute('fill', 'url(#g' + a.el + ')');
    c.setAttribute('filter', 'url(#shadow)');
    var t = document.createElementNS(NS, 'text');
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('dy', a.el === 'O' ? 8 : 6);
    t.setAttribute('font-size', a.el === 'O' ? 22 : 17); t.setAttribute('font-weight', '700');
    t.setAttribute('fill', a.el === 'O' ? '#fff' : '#45556a'); t.setAttribute('pointer-events', 'none');
    t.textContent = a.el;
    g.appendChild(c); g.appendChild(t);
    a.g = g; place(a);
    atomLayer.appendChild(g);
  });
}
function place(a) { a.g.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + ')'); }

// ---------- 분자 판정 ----------
function bonded(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) < (R[a.el] + R[b.el]) * 0.95; }
function components(list) {
  var on = (list || atoms()).filter(function (a) { return a.onBoard; }), seen = {}, out = [];
  on.forEach(function (s) {
    if (seen[s.id]) return;
    var comp = [], stack = [s]; seen[s.id] = true;
    while (stack.length) {
      var a = stack.pop(); comp.push(a);
      on.forEach(function (b) { if (!seen[b.id] && bonded(a, b)) { seen[b.id] = true; stack.push(b); } });
    }
    out.push(comp);
  });
  return out;
}
function kind(comp) {
  var H = comp.filter(function (a) { return a.el === 'H'; }), O = comp.filter(function (a) { return a.el === 'O'; });
  var hToO = H.every(function (h) {
    return O.filter(function (o) { return bonded(h, o); }).length === 1 &&
           H.every(function (h2) { return h2 === h || !bonded(h, h2); });
  });
  if (H.length === 2 && O.length === 1 && hToO) return 'water';
  if (H.length === 2 && O.length === 2 && hToO && bonded(O[0], O[1])) {
    var o0 = H.filter(function (h) { return bonded(h, O[0]); }).length;
    if (o0 === 1) return 'perox';                       // 산소마다 수소가 1개씩
  }
  return null;
}

function evaluate() {
  var comps = components(), n = 0, label = tab === 'water' ? '물 분자' : '과산화 수소 분자';
  molLayer.innerHTML = '';
  comps.forEach(function (comp) {
    if (kind(comp) !== tab) return;
    n++;
    var cx = 0, cy = 0;
    comp.forEach(function (a) { cx += a.x; cy += a.y; }); cx /= comp.length; cy /= comp.length;
    var rad = 0;
    comp.forEach(function (a) { rad = Math.max(rad, Math.hypot(a.x - cx, a.y - cy) + R[a.el]); });
    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', rad + 10);
    c.setAttribute('fill', 'rgba(26,143,90,.08)'); c.setAttribute('stroke', '#1a8f5a');
    c.setAttribute('stroke-width', 2.5); c.setAttribute('stroke-dasharray', '8 6');
    var t = document.createElementNS(NS, 'text');
    t.setAttribute('x', cx); t.setAttribute('y', cy - rad - 18); t.setAttribute('text-anchor', 'middle');
    t.setAttribute('font-size', 16); t.setAttribute('font-weight', '700'); t.setAttribute('fill', '#1a8f5a');
    t.textContent = label + ' ' + n;
    molLayer.appendChild(c); molLayer.appendChild(t);
  });
  return n;
}

// ---------- 화면 갱신 ----------
function update() {
  var n = evaluate(), on = atoms().filter(function (a) { return a.onBoard; });
  curN[tab] = n;
  if (tab === 'water') {
    maxWater = Math.max(maxWater, n);
    if (massView && n > 0) massSeen.add(n);
    $('waterOut').textContent = n + '개';
    var m = $('waterMsg');
    m.className = 'msg' + (n >= 3 ? ' good' : '');
    m.textContent = n >= 3 ? '물 분자 모형 3개 완성! 분자 속 수소 원자와 산소 원자 수를 세어 보세요.'
      : n > 0 ? '물 분자 ' + n + '개를 만들었어요. 분자 속 원자 수를 세어 보고, 3개까지 만들어 보세요.'
      : '산소 원자 하나에 수소 원자를 붙여 물 분자 모형을 만들어 보세요.';
    drawBars(n);
  } else {
    maxPerox = Math.max(maxPerox, n);
    $('peroxOut').textContent = n + '개';
    var p = $('peroxMsg');
    p.className = 'msg' + (n > 0 ? ' good' : '');
    p.textContent = n > 0 ? '과산화 수소 분자 모형을 만들었어요. 물 분자와 원자 수를 비교해 보세요.'
      : '산소 원자 2개를 붙이고, 산소마다 수소 원자를 하나씩 붙여 보세요.';
  }
  if (!locked) {
    var s = { mode: tab, massView: massView, maxWaterCount: maxWater, maxH2o2Count: maxPerox };
    if (tab === 'water') s.waterCount = n; else s.h2o2Count = n;
    s.hPlaced = on.filter(function (a) { return a.el === 'H'; }).length;
    s.oPlaced = on.length - s.hPlaced;
    SimBridge.setState(s);
  }
  checkMissions();
  if (!locked && !booting) save.saveSoon(snapshot);
}
function drawBars(n) {
  var unit = 5, h = '', o = '';
  for (var i = 0; i < n * 2; i++) h += '<i style="width:' + (MASS.H * unit) + 'px"></i>';
  for (var j = 0; j < n; j++) o += '<i style="width:' + (MASS.O * unit) + 'px"></i>';
  $('barH').innerHTML = h; $('barO').innerHTML = o;
  $('ratioOut').textContent = n ? '수소의 질량 : 산소의 질량 = 1 : 8 (물 분자 ' + n + '개)'
    : '물 분자를 완성하면 질량 막대가 나타나요.';
}

// ---------- 끌어 놓기 (마우스·터치 공통) ----------
var drag = null;
function pt(e) {
  var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
svg.addEventListener('pointerdown', function (e) {
  if (locked) return;
  var g = e.target.closest && e.target.closest('.atom');
  if (!g) return;
  var a = atoms()[+g.dataset.id], p = pt(e);
  drag = { a: a, dx: a.x - p.x, dy: a.y - p.y, pid: e.pointerId };
  atomLayer.appendChild(g); g.style.cursor = 'grabbing';
  svg.setPointerCapture(e.pointerId);
  sfx.pick();
  e.preventDefault();
});
svg.addEventListener('pointermove', function (e) {
  if (!drag || e.pointerId !== drag.pid) return;
  var p = pt(e), a = drag.a;
  a.x = Math.max(R[a.el], Math.min(900 - R[a.el], p.x + drag.dx));
  a.y = Math.max(R[a.el], Math.min(640 - R[a.el], p.y + drag.dy));
  place(a);
});
function end(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  var a = drag.a; drag = null; a.g.style.cursor = 'grab';
  var before = curN[tab];
  if (a.y > TRAY_Y) { a.x = a.hx; a.y = a.hy; a.onBoard = false; sfx.back(); }
  else {
    a.onBoard = true;
    a.y = Math.max(20 + R[a.el], Math.min(476 - R[a.el], a.y));
    a.x = Math.max(20 + R[a.el], Math.min(880 - R[a.el], a.x));
    if (snap(a)) sfx.bond(); else sfx.stick();
  }
  place(a); update();
  if (curN[tab] > before) sfx.molecule();
}
svg.addEventListener('pointerup', end);
svg.addEventListener('pointercancel', end);

// 가까운 원자에 맞닿게 붙이기 (물 분자는 굽은 모양이 되도록)
function snap(a) {
  var best = null, bd = Infinity;
  atoms().forEach(function (b) {
    if (b === a || !b.onBoard) return;
    var d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < (R[a.el] + R[b.el]) + 22 && d < bd) { bd = d; best = b; }
  });
  if (!best) return false;
  var ang = Math.atan2(a.y - best.y, a.x - best.x);
  if (a.el === 'H' && best.el === 'O' && tab === 'water') {
    var other = atoms().filter(function (h) { return h !== a && h.el === 'H' && h.onBoard && bonded(h, best); })[0];
    if (other) {
      var base = Math.atan2(other.y - best.y, other.x - best.x), bend = 104.5 * Math.PI / 180;
      var c1 = base + bend, c2 = base - bend;
      ang = angDiff(ang, c1) < angDiff(ang, c2) ? c1 : c2;
    }
  }
  var dist = (R[a.el] + R[best.el]) * 0.78;
  a.x = best.x + Math.cos(ang) * dist; a.y = best.y + Math.sin(ang) * dist;
  return true;
}
function angDiff(x, y) { var d = Math.abs(x - y) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; }

/* ═════════════ 미션 (학생용 진행 표시 + SimBridge.progress) ═════════════ */
var GROUPS = [
  { tab: 'water', name: '① 물 분자 만들기' },
  { tab: 'perox', name: '② 과산화 수소와 비교하기' },
];
var TABNUM = { water: '①', perox: '②' };
var MISSIONS = [
  { id: 'water1', label: '물1개', tab: 'water', step: '물 분자 모형 <b>1개</b>를 만들고 분자 속 수소 원자와 산소 원자 수를 세어 보자.',
    text: '물 분자 모형 1개 만들고 원자 수 세기', ok: function () { return maxWater >= 1; } },
  { id: 'water2', label: '물2개', tab: 'water', step: '물 분자 모형을 <b>2개</b>로 늘리고 원자 수를 다시 세어 보자.',
    text: '물 분자 모형 2개 만들고 원자 수 세기', ok: function () { return maxWater >= 2; } },
  { id: 'water3', label: '물3개', tab: 'water', step: '공을 칠판에 붙여 <b>물 분자 모형을 3개</b> 만들고 원자 수를 세어 보자.',
    text: '물 분자 모형 3개 만들고 원자 수 세기', ok: function () { return maxWater >= 3; } },
  { id: 'mass', label: '질량비교', tab: 'water', step: '<b>질량 비교 보기</b>를 켜고, 물 분자 수를 바꿔 가며 질량 막대와 질량비를 살펴보자.',
    text: '질량 비교를 켜고 분자 수를 바꿔 가며 막대 보기', ok: function () { return massSeen.size >= 2; } },
  { id: 'perox1', label: '과산화1', tab: 'perox', step: '아래 그림 Ⅰ-11을 보고 칠판에 <b>과산화 수소 분자 모형</b>을 만들어 보자.',
    text: '과산화 수소 분자 모형 1개 만들기', ok: function () { return maxPerox >= 1; } },
  { id: 'perox2', label: '과산화2', tab: 'perox', step: '과산화 수소 분자 모형을 <b>2개</b>로 늘리고, 물 분자와 비교하여 수소 원자와 산소 원자 수의 비가 어떻게 다른지 생각해 보자.',
    text: '과산화 수소 분자 모형 2개 만들어 물과 원자 수 비교하기', ok: function () { return maxPerox >= 2; } },
];

/* 힌트 — 칠판 속 원자 위치(SVG 좌표)를 화면 좌표로 바꿔 가리킴 */
function scr(x, y) {
  var m = svg.getScreenCTM(); if (!m) return null;
  var p = svg.createSVGPoint(); p.x = x; p.y = y;
  var q = p.matrixTransform(m); return { x: q.x, y: q.y };
}
function hBonds(o, list) { return list.filter(function (h) { return h.el === 'H' && h.onBoard && bonded(h, o); }); }
function oBonds(o, list) { return list.filter(function (b) { return b !== o && b.el === 'O' && b.onBoard && bonded(b, o); }); }
/** 칠판 위 다른 원자와 떨어진 빈자리 */
function emptySpot(list) {
  var cand = [];
  for (var y = 200; y <= 400; y += 130) for (var x = 130; x <= 780; x += 130) cand.push({ x: x, y: y });
  var on = list.filter(function (a) { return a.onBoard; });
  return cand.find(function (c) { return on.every(function (a) { return Math.hypot(a.x - c.x, a.y - c.y) > 120; }); }) || { x: 450, y: 260 };
}
/** 끌어 올 원자: 통에 남은 것 먼저, 없으면 완성 분자에 들지 않은 칠판 위 원자 */
function freeAtom(el, list, done) {
  return list.find(function (a) { return a.el === el && !a.onBoard; }) ||
    list.find(function (a) { return a.el === el && a.onBoard && !done.has(a); }) || null;
}
/** 지금 탭에서 다음에 할 끌기 한 번 (물 또는 과산화 수소) */
function buildStep(word) {
  var list = atoms(), done = new Set();
  components(list).forEach(function (c) { if (kind(c) === tab) c.forEach(function (a) { done.add(a); }); });
  var Os = list.filter(function (a) { return a.el === 'O' && a.onBoard && !done.has(a); });
  var from = null, to = null, text = '';
  if (tab === 'water') {
    var o = Os.find(function (x) { return oBonds(x, list).length === 0 && hBonds(x, list).length < 2; });
    if (o) {
      from = freeAtom('H', list, done);
      var k = hBonds(o, list).length;
      to = { x: o.x + (k ? 48 : -48), y: o.y + 34 };
      text = '수소 원자(H)를 끌어 칠판 위 <b>산소 원자 옆</b>에 붙여요.';
    } else {
      from = freeAtom('O', list, done); to = emptySpot(list);
      text = '산소 원자(O)를 끌어 칠판의 <b>빈자리</b>에 붙여요.';
    }
  } else {
    var lone = Os.find(function (x) { return oBonds(x, list).length === 0; });
    var pair = Os.find(function (x) { return oBonds(x, list).length === 1 && hBonds(x, list).length === 0; });
    if (pair) {
      from = freeAtom('H', list, done);
      to = { x: pair.x + (pair.x >= oBonds(pair, list)[0].x ? 40 : -40), y: pair.y + (pair.x >= oBonds(pair, list)[0].x ? -30 : 30) };
      text = '수소 원자(H)를 끌어 <b>수소가 없는 산소</b> 옆에 붙여요.';
    } else if (lone) {
      from = freeAtom('O', list, done);
      if (from === lone) from = list.find(function (a) { return a.el === 'O' && !a.onBoard; }) || null;
      to = { x: lone.x + 62, y: lone.y };
      text = '산소 원자(O)를 하나 더 끌어 칠판 위 <b>산소 원자에 맞닿게</b> 붙여요.';
    } else {
      from = freeAtom('O', list, done); to = emptySpot(list);
      text = '산소 원자(O)를 끌어 칠판의 <b>빈자리</b>에 붙여요.';
    }
  }
  if (!from) return { target: '#board', action: 'look', text: '칠판 위 원자를 통에 돌려놓거나 옮겨서 ' + word + ' 모형을 다시 만들어 봐요.' };
  var f = from, t = to;
  return {
    target: '#board',
    point: function () { return scr(f.x, f.y); },
    action: 'drag',
    toPoint: function () { return scr(t.x, t.y); },
    text: text + ' (' + word + ')',
  };
}
var HINTS = {
  water1: function () { return buildStep('물 분자 1개'); },
  water2: function () { return buildStep('물 분자 2개째'); },
  water3: function () { return buildStep('물 분자 3개째'); },
  mass: function () {
    if (!massView) return { target: '#massBtn', action: 'click', text: '<b>질량 비교 보기</b>를 눌러 질량 막대를 켜요.' };
    if (curN.water === 0) return buildStep('물 분자');
    return { target: '#massPanel', action: 'look',
      text: '물 분자를 하나 더 만들거나, 원자를 통에 돌려놓아 분자 수를 바꾼 뒤 <b>막대와 질량비</b>를 비교해요.' };
  },
  perox1: function () { return buildStep('과산화 수소 1개'); },
  perox2: function () { return buildStep('과산화 수소 2개째'); },
};
MISSIONS.forEach(function (m) { m.hint = HINTS[m.id]; });
var MIDS = new Set(MISSIONS.map(function (m) { return m.id; }));
var MDONE = new Set();
function groupDone(g) { return MISSIONS.filter(function (m) { return m.tab === g.tab; }).every(function (m) { return MDONE.has(m.id); }); }
var missionKey = '', guide = null;
function progressExtra() {
  return {
    maxWater: maxWater,
    maxH2o2: maxPerox,
    massSeen: [...massSeen].sort().join(',') || '-',
    bigMissions: GROUPS.map(function (g) { return TABNUM[g.tab] + (groupDone(g) ? '✓' : '○'); }).join(' '),
  };
}
function checkMissions(quiet) {
  var fresh = [], before = GROUPS.filter(groupDone).map(function (g) { return g.tab; });
  MISSIONS.forEach(function (m) { if (!MDONE.has(m.id) && m.ok()) { MDONE.add(m.id); fresh.push(m); } });
  var key = [...MDONE].sort().join(',') + '|' + JSON.stringify(progressExtra());
  if (key !== missionKey) {
    missionKey = key;
    if (!locked) {
      var steps = {}, labels = {};
      MISSIONS.forEach(function (m) { steps[m.id] = MDONE.has(m.id); labels[m.id] = m.label; });
      SimBridge.progress(steps, labels, progressExtra());
    }
  }
  renderMissions();
  if (fresh.length && !quiet) {
    var n = MDONE.size, m = fresh[fresh.length - 1];
    var newBig = GROUPS.filter(function (g) { return groupDone(g) && before.indexOf(g.tab) < 0; });
    if (n === MISSIONS.length) { toast('🎉 모든 미션 완료! 대미션 2개·소미션 ' + n + '개', 4200); sfx.fanfare(); }
    else if (newBig.length) { toast('🏅 대미션 완료: ' + newBig[newBig.length - 1].name + '!', 4000); sfx.fanfare(); }
    else { toast('✓ 미션 완료: ' + TABNUM[m.tab] + ' ' + m.text + ' (' + n + '/' + MISSIONS.length + ')', 3400); sfx.mission(); }
    var chip = $('btnMission'); chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
    if (!locked) save.saveNow(snapshot);
  }
}
function renderSteps() {
  GROUPS.forEach(function (g) {
    var ms = MISSIONS.filter(function (m) { return m.tab === g.tab; });
    var next = ms.find(function (m) { return !MDONE.has(m.id); });
    var html = ms.map(function (m, i) {
      var d = MDONE.has(m.id);
      return '<li class="' + (d ? 'done' : '') + (next === m ? ' now' : '') + '"><i>' + (d ? '✓' : i + 1) + '</i><span>' + m.step + '</span></li>';
    }).join('');
    var ol = $(g.tab === 'water' ? 'stepsWater' : 'stepsPerox');
    if (ol.innerHTML !== html) ol.innerHTML = html;
  });
}
function renderMissions() {
  var n = MDONE.size, N = MISSIONS.length, big = GROUPS.filter(groupDone).length;
  $('mCount').textContent = n + '/' + N;
  $('mpSum').textContent = n === N ? '모두 완료!' : '대미션 ' + big + '/' + GROUPS.length + ' · 소미션 ' + n + '/' + N;
  $('mBar').style.width = (n / N) * 100 + '%';
  $('btnMission').classList.toggle('all', n === N);
  [['tabWater', 'water'], ['tabPerox', 'perox']].forEach(function (p) {
    var d = groupDone(GROUPS.find(function (g) { return g.tab === p[1]; }));
    $(p[0]).classList.toggle('done', d); $(p[0]).title = d ? '대미션 완료!' : '';
  });
  var next = MISSIONS.find(function (m) { return !MDONE.has(m.id); });
  $('mpList').innerHTML = GROUPS.map(function (g) {
    var ms = MISSIONS.filter(function (m) { return m.tab === g.tab; });
    var k = ms.filter(function (m) { return MDONE.has(m.id); }).length, gd = k === ms.length;
    var items = ms.map(function (m) {
      var d = MDONE.has(m.id), nx = next && next.id === m.id;
      return '<li><button class="mitem' + (d ? ' done' : '') + (nx ? ' next' : '') + '" data-tab="' + m.tab + '"><i>' + (d ? '✓' : '○') +
        '</i><span>' + m.text + (nx ? ' <em>← 다음 할 일</em>' : '') + '</span></button></li>';
    }).join('');
    return '<li class="mgroup' + (gd ? ' done' : '') + '"><div class="mg-h"><span>' + (gd ? '🏅' : '🎯') + ' ' + g.name + '</span><small>' +
      (gd ? '완료!' : k + '/' + ms.length) + '</small></div><ol>' + items + '</ol></li>';
  }).join('');
  renderSteps();
  if (guide) guide.refresh();
}
function openMissions() {
  renderMissions();
  var cr = $('btnMission').getBoundingClientRect(), pop = $('missionPop');
  pop.style.top = Math.round(cr.bottom + 6) + 'px'; pop.hidden = false;
  $('btnMission').setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeMissions() {
  if ($('missionPop').hidden) return;
  $('missionPop').hidden = true; $('btnMission').setAttribute('aria-expanded', 'false');
}
$('btnMission').addEventListener('click', function (e) {
  e.stopPropagation(); closeRestart();
  if ($('missionPop').hidden) openMissions(); else { closeMissions(); sound.softLow(); }
});
$('mpList').addEventListener('click', function (e) {
  var b = e.target.closest('.mitem'); if (!b) return;
  closeMissions(); if (b.dataset.tab !== tab) { setTab(b.dataset.tab); sfx.whoosh(); }
});
document.addEventListener('pointerdown', function (e) { if (!e.target.closest('#missionPop, #btnMission')) closeMissions(); });

// ---------- 버튼 ----------
function setTab(t) {
  tab = t;
  $('tabWater').setAttribute('aria-pressed', t === 'water');
  $('tabPerox').setAttribute('aria-pressed', t === 'perox');
  document.querySelectorAll('[data-tab]').forEach(function (el) {
    if (el.classList.contains('mitem')) return;
    var show = el.dataset.tab === t && (el.id !== 'massPanel' || massView);
    el.classList.toggle('hidden', !show);
  });
  $('boardTitle').textContent = t === 'water' ? '자석 칠판 — 물 분자 모형 3개를 만들어 보자'
    : '자석 칠판 — 과산화 수소 분자 모형을 만들어 보자';
  drawAtoms(); update();
}
function tabClick(t) {
  if (tab !== t) { setTab(t); sfx.whoosh(); return; }
  // 이미 보고 있는 탭이면 활동 순서를 반짝여 알려 줌
  sound.soft();
  var ol = $(t === 'water' ? 'stepsWater' : 'stepsPerox');
  ol.classList.remove('flash'); void ol.offsetWidth; ol.classList.add('flash');
}
$('tabWater').onclick = function () { tabClick('water'); };
$('tabPerox').onclick = function () { tabClick('perox'); };
function setMassView(v) {
  massView = v;
  $('massBtn').textContent = massView ? '질량 비교 숨기기' : '질량 비교 보기';
  $('massBtn').setAttribute('aria-pressed', massView);
  $('massPanel').classList.toggle('hidden', !(massView && tab === 'water'));
}
$('massBtn').onclick = function () {
  if (locked) return;
  setMassView(!massView); sound.click(); update();
};
var btnMute = $('btnMute');
function showMute() { btnMute.textContent = sound.muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', sound.muted); }
btnMute.addEventListener('click', function () { sound.toggleMute(); showMute(); if (!sound.muted) sound.click(); });
showMute();

/* ═════════════ 이어 하기 (SimSave, 키 science-sim:save:15-3-1-2-01-old, version 1) ═════════════ */
var save = new SimSave(UNIT, { version: 1 });
function packSet(list) { return list.map(function (a) { return a.onBoard ? [Math.round(a.x * 10) / 10, Math.round(a.y * 10) / 10] : 0; }); }
function unpackSet(arr) {
  var list = makeSet();
  if (Array.isArray(arr)) list.forEach(function (a, i) {
    var v = arr[i];
    if (Array.isArray(v)) { a.x = +v[0]; a.y = +v[1]; a.onBoard = true; }
  });
  return list;
}
function snapshot() {
  return {
    tab: tab, massView: massView, maxWater: maxWater, maxPerox: maxPerox, massSeen: [...massSeen],
    missions: [...MDONE], water: packSet(sets.water), perox: packSet(sets.perox),
  };
}
function restoreSaved() {
  var d = save.load(); if (!d) return null;
  try {
    (d.missions || []).forEach(function (id) { if (MIDS.has(id)) MDONE.add(id); });
    if (!d.keepMissions) {
      sets.water = unpackSet(d.water); sets.perox = unpackSet(d.perox);
      maxWater = +d.maxWater || 0; maxPerox = +d.maxPerox || 0;
      (d.massSeen || []).forEach(function (k) { massSeen.add(+k); });
      massView = !!d.massView;
    }
    return d;
  } catch (err) { console.warn('저장된 기록 복원 실패', err); save.clear(); MDONE.clear(); return null; }
}

/* [처음부터] — 고르는 작은 창 */
var restartFrom = null;
function openRestart(btn) {
  restartFrom = btn;
  var pop = $('restartPop'); pop.hidden = false;
  var r = btn.getBoundingClientRect(), h = pop.offsetHeight, w = pop.offsetWidth;
  var top = r.bottom + 6 + h > innerHeight - 8 ? r.top - h - 6 : r.bottom + 6;
  pop.style.top = Math.max(8, Math.round(top)) + 'px';
  pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.right - w))) + 'px';
  btn.setAttribute('aria-expanded', 'true'); sound.soft();
}
function closeRestart() {
  if ($('restartPop').hidden) return;
  $('restartPop').hidden = true;
  if (restartFrom) restartFrom.setAttribute('aria-expanded', 'false');
}
['resetWater', 'resetPerox'].forEach(function (id) {
  $(id).addEventListener('click', function (e) {
    if (locked) return;
    e.stopPropagation(); closeMissions();
    if ($('restartPop').hidden) openRestart(this); else { closeRestart(); sound.softLow(); }
  });
});
function resetExperiment() {
  drag = null;
  sets = { water: makeSet(), perox: makeSet() };
  maxWater = 0; maxPerox = 0; massSeen.clear(); curN = { water: 0, perox: 0 };
  setMassView(false);
  setTab(tab);
}
$('rsCancel').addEventListener('click', function () { closeRestart(); sound.softLow(); });
$('rsSim').addEventListener('click', function () {
  if (locked) return;
  closeRestart(); resetExperiment(); sfx.whoosh();
  save.saveNow(snapshot);
  toast('실험을 처음으로 돌렸어요 · 미션 기록은 그대로예요 (' + MDONE.size + '/' + MISSIONS.length + ')', 3000);
});
$('rsAll').addEventListener('click', function () {
  if (locked) return;
  closeRestart(); save.clear(); MDONE.clear(); missionKey = '';
  resetExperiment(); sfx.whoosh();
  save.saveNow(snapshot);
  toast('미션 기록까지 모두 지우고 새로 시작해요', 3000);
});
document.addEventListener('pointerdown', function (e) { if (!e.target.closest('#restartPop, #resetWater, #resetPerox')) closeRestart(); });
window.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMissions(); closeRestart(); } });

/* ═════════════ 잠금 ═════════════ */
function applyLock(on) {
  if (on === locked) return;
  if (on) save.saveNow(snapshot);
  locked = on; save.paused = on;           // 잠근 뒤에는 저장 내용을 바꾸지 않음
  if (on) { drag = null; closeMissions(); closeRestart(); }
}
SimBridge.init(UNIT);
SimBridge.onLock = function () { applyLock(true); };
new MutationObserver(function () { applyLock(document.documentElement.classList.contains('sim-locked')); })
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ═════════════ 시작 ═════════════ */
var restored = restoreSaved();
guide = new SimGuide({
  mount: '#todo', missions: MISSIONS, isDone: function (id) { return MDONE.has(id); },
  prefix: function (m) { return TABNUM[m.tab]; }, currentTab: function () { return tab; },
  tabButton: function (t) { return $(t === 'water' ? 'tabWater' : 'tabPerox'); },
  tabName: function (t) { return GROUPS.find(function (g) { return g.tab === t; }).name; },
  sound: { hint: function () { sfx.hint(); } }, locked: function () { return locked; },
  onShow: function () { if (!locked) SimBridge.setState({ simHints: Object.assign({}, guide.count) }); },
});
setMassView(massView);
var startTab = restored && restored.tab === 'perox' ? 'perox' : 'water';
setTab(startTab === 'water' ? 'perox' : 'water');   // 두 탭 모두 완성 분자 수를 한 번 셈
setTab(startTab);
booting = false;
checkMissions(true);
if (restored) {
  var t = new Date(restored.savedAt || Date.now());
  setTimeout(function () {
    toast('저장된 기록을 불러왔어요(' + t.getHours() + '시 ' + t.getMinutes() + '분) · 미션 ' + MDONE.size + '/' + MISSIONS.length, 3800);
  }, 400);
}

// 콘솔·점검용 (모형 상태만)
window.__sim = {
  get tab() { return tab; }, sets: function () { return sets; }, missions: MDONE, guide: guide,
  scr: scr, atoms: function () { return atoms(); },
};
