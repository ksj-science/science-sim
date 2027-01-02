// 과학 탐험 지도 — 휴대폰 앱. 섬 = 대단원, 역 = v3 시뮬레이터. 지도는 학년별(data.json)·분야별(field.json) 두 가지이고 같은 역을 다르게 묶은 것.
//   data.json(목록)·quiz.json(연습 문제, 저장소에는 없음)은 tools/build-app.mjs가 만듦. 시뮬레이터는 ../sims/<ID>/?app=1 로 띄움(lib/stage-shell.js 휴대폰 앱 부분).
'use strict';
const $ = (id) => document.getElementById(id), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), KEY = 'science-app:v1', NAT = window.Android || null;
const ic = (d, c = 'ic') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${d.split('|').map((p) => `<path d="${p}"/>`).join('')}</svg>`;
const I = { back: ic('M15 5l-7 7 7 7'), next: ic('M9 5l7 7-7 7'), x: ic('M6 6l12 12M18 6L6 18'), ok: ic('M5 12.5l4.5 4.5L19 7.5'), flag: ic('M6 21V4M6 5h11l-3 4 3 4H6'), list: ic('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'), play: ic('M8 5l11 7-11 7z'), eye: ic('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5') };
const star = (on) => `<svg class="st${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9z"/></svg>`, stars = (n) => star(n > 0) + star(n > 1) + star(n > 2);
let D = null, F = [], FN = [], ISL = {}, ABOUT = {}, Q = {}, ST = {}, U = {}, S = { g: 1, i: {} }, cur = null, sim = null, qz = null;
try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; U = o.U || {}; S = { ...S, ...o.S }; } catch (_) { /* 처음이거나 저장이 막힘 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ U, S })); } catch (_) { say('저장 공간이 모자라 기록을 남기지 못했어요'); } };
const say = (t) => { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 2400); };
/* 말: 한국어판은 /app/, 다른 말은 빌드 때 번역해 둔 사본 /<말>/app/. 고른 말이 없으면 기기 언어(한국어가 아니면 영어). 기록은 함께 쓴다 */
const LG = [['ko', '한국어'], ['en', 'English'], ...(window.__langs || [])], LK = 'science-app:lang', lang = (location.pathname.match(/^\/([a-z]{2})\/app\//) || [0, 'ko'])[1];
const toLang = (l) => { try { localStorage.setItem(LK, l); } catch (_) { /* 이번만 */ } if (l !== lang) location.replace(`${l === 'ko' ? '' : '/' + l}/app/index.html`); };
const langs = () => `<label class="lg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg><select aria-label="Language">${LG.map(([k, n]) => `<option value="${k}" lang="${k}"${k === lang ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`, onLang = (e) => e.querySelectorAll('.lg select').forEach((b) => { b.onchange = () => toLang(b.value); });
const un = (id) => U[id] || (U[id] = { a: {}, f: {}, n: 0, N: 0 });
const qs = (id) => Q[id] || [], right = (id, k) => qs(id).filter((q, i) => (U[id] ? U[id][k] : {})[i] === q.a).length, solved = (id) => qs(id).length > 0 && qs(id).every((q, i) => (U[id] ? U[id].a : {})[i] !== undefined);
/** 별점(100점): 확인 문제 60(가장 잘한 때) + 실험 미션 20 + 직접 조작 20. 30점부터 별 1개, 65점 2개, 90점 3개. 다시 풀어도 줄지 않음 */
const goal = (u) => Math.max(10, Math.round((u.N || 0) * 2.5));
function pts(id) { const u = U[id], n = qs(id).length; if (!u) return { q: 0, m: 0, k: 0, sum: 0 }; const br = Math.max(u.br || 0, right(id, 'a')); if (br > (u.br || 0)) u.br = br; const q = n ? Math.round(60 * Math.min(1, br / n)) : 0, m = u.N ? Math.round(20 * Math.min(1, u.n / u.N)) : 0, k = u.N ? Math.round(20 * Math.min(1, (u.k || 0) / goal(u))) : 0; return { q, m, k, sum: q + m + k }; }
const nstar = (id) => { const p = pts(id).sum; return p >= 90 ? 3 : p >= 65 ? 2 : p >= 30 ? 1 : 0; };
/** 예전 기록(1.1까지) 옮기기: 별 개수와 해낸 미션으로 어림 */
const migrate = () => Object.keys(U).forEach((id) => { const u = U[id], n = qs(id).length; if (u.k === undefined) u.k = Math.round((u.n || 0) * 2.5); if (u.best) { u.br = Math.max(u.br || 0, u.best === 3 ? n : u.best === 2 ? Math.ceil(n * .6) : 1); u.old = 1; delete u.best; } });
/** 지금 보는 지도: 학년별 D(S.g·S.i) 또는 분야별 F(S.f·S.j) */
const byF = () => S.v === 'f' && F.length > 0, W = () => (byF() ? F : D), tab = () => (byF() ? S.f || 1 : S.g), memo = () => (byF() ? S.j || (S.j = {}) : S.i);
const isl = () => W().filter((x) => x.g === tab()), here = () => { const l = isl(); return l[Math.min(memo()[tab()] || 0, l.length - 1)]; }, goTo = (x) => { if (byF()) S.f = x.g; else S.g = x.g; memo()[x.g] = isl().indexOf(x); }, grade = (id) => D.find((x) => x.s.some((s) => s.id === id)).g, unit = (id) => { for (const x of D) for (const s of x.s) if (s.id === id) return s; return null; };
const fin = (id) => { const u = U[id]; return !!(u && (qs(id).length ? solved(id) || u.old || u.did : u.N && u.n === u.N)); };

/* ── 지도 ── 섬 그림은 tools/islands/render.mjs가 만든 3D 그림. 앞·지금·다음 섬을 나란히 두고 손가락을 따라 옮김 */
const VW = 390, TONE = { sea: '#0B6E8A', sky: '#2C78AE', space: '#16224A' }, gi = () => W().indexOf(here()), kOf = (x) => x.k || x.g + x.r;
const M = { w: 0, x: 0, busy: false };
function pane(x) {   // 섬 하나(세로로 훑어볼 수 있음)
  const e = document.createElement('section'), o = ISL[kOf(x)], sc = M.w / VW, now = x.s.findIndex((s) => !fin(s.id)), box = $('sea').clientHeight, h = o.h * sc, H = Math.max(box, h + 34), top = Math.max(0, (H - 24 - h) / 2);
  e.className = 'pane ' + o.b; e.setAttribute('aria-label', `${x.n} 섬`); e.innerHTML = `<div class="isl" style="height:${H}px"><div class="wv"></div><img class="ig" src="img/isl/${o.f}.webp" alt="" style="top:${top}px;height:${h}px" draggable="false">${o.b === 'space' ? '' : '<i class="cl a"></i><i class="cl b"></i>'}
    ${x.s.map((s, i) => { const t = nstar(s.id), u = U[s.id], [a, b] = o.st[i] || [195, 200]; return `<button class="sta${i === now ? ' now' : ''}${fin(s.id) ? ' ok' : ''}" data-u="${s.id}" style="left:${a / VW * 100}%;top:${(top + (b + 18) * sc).toFixed(0)}px"><span class="pin"><img src="img/${s.id}.webp" alt="" draggable="false">${t ? `<i>${stars(t)}</i>` : ''}${u && u.n && u.n < u.N ? `<em>${u.n}/${u.N}</em>` : ''}</span><b>${byF() ? `<small class="g${grade(s.id)}">${grade(s.id)}학년</small>` : ''}${s.n}</b></button>`; }).join('')}</div>`;
  e.querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => { if (!M.moved) sheet(b.dataset.u); }; });
  const st = o.st[now < 0 ? 0 : now]; e.to = Math.max(0, top + st[1] * sc - box * .55); return e;
}
function head() {   // 머리줄과 아래 줄(지금 섬에 맞게)
  const x = here(), L = isl(), k = L.indexOf(x), a = W()[gi() - 1], b = W()[gi() + 1], b0 = ISL[kOf(x)].b, tot = D.reduce((v, q) => v + q.s.reduce((c, s) => c + nstar(s.id), 0), 0);
  $('map').style.setProperty('--sea', TONE[b0]); $('mT').textContent = `${x.n} 섬`; $('mT').className = x.n.length > 11 ? 'long' : ''; $('mS').innerHTML = star(1) + tot; $('mS').setAttribute('aria-label', `모은 별 ${tot}개`); $('map').querySelectorAll('[data-v]').forEach((q) => q.setAttribute('aria-pressed', (q.dataset.v === 'f') === byF())); tabs();
  $('mP').hidden = !a; $('mN').hidden = !b; if (a) $('mP').innerHTML = `${I.back}<span>${a.n}</span>`; if (b) $('mN').innerHTML = `<span>${b.n}</span>${I.next}`; $('mK').innerHTML = L.map((_, i) => `<i${i === k ? ' class="on"' : ''}></i>`).join(''); $('mK').setAttribute('aria-label', `${byF() ? FN[S.f - 1] : `${S.g}학년`} 섬 ${L.length}개 가운데 ${k + 1}번째`);
}
function put(dx, ms) { const t = $('track'); t.style.transition = ms ? `transform ${ms}ms cubic-bezier(.22,.8,.3,1)` : 'none'; t.style.transform = `translate3d(${dx - M.w}px,0,0)`; }
/** 학년(3개) 또는 분야(4개) 단추 */
function tabs() {
  const g = $('mG'), v = byF() ? 'f' : 'g'; if (g.dataset.k !== v) { g.dataset.k = v; g.className = 'gr ' + v; g.innerHTML = (byF() ? FN : ['1학년', '2학년', '3학년']).map((n, i) => `<button data-g="${i + 1}">${n}</button>`).join(''); g.querySelectorAll('button').forEach((b) => { b.onclick = () => { const k = +b.dataset.g; if (k === tab()) return; const l = W().filter((x) => x.g === k); slide(W().indexOf(l[Math.min(memo()[k] || 0, l.length - 1)])); }; }); }
  g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.g === tab()));
}
/** 학년별 ↔ 분야별. 보던 섬의 다음 역이 있는 섬으로 옮겨 감 */
function view(v) { if ((v === 'f') === byF() || M.busy) return; const h = here(), s = h.s.find((q) => !fin(q.id)) || h.s[0]; S.v = v; goTo(W().find((x) => x.s.some((q) => q.id === s.id))); save(); map(); $('track').classList.remove('in'); void $('track').offsetWidth; $('track').classList.add('in'); }
/** 지도를 새로 그림. keep = 스크롤 자리 그대로 */
function map(keep) {
  if (!$('track')) {
    $('map').innerHTML = `<div class="mt"><div><div class="vw" role="group" aria-label="지도 보기"><button data-v="g">학년별</button><button data-v="f">분야별</button></div><div class="chip" id="mS"></div><button class="chip" id="bList" aria-label="전체 목록">${I.list}</button></div><div id="mG"></div><h1 id="mT"></h1></div><div class="sea" id="sea"><div id="track"></div></div><div class="mb"><button id="mP" aria-label="이전 섬"></button><span id="mK" role="img"></span><button id="mN" aria-label="다음 섬"></button></div>`;
    $('bList').onclick = list; $('mP').onclick = () => slide(gi() - 1); $('mN').onclick = () => slide(gi() + 1); $('map').querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => view(b.dataset.v); }); swipe();
  }
  const old = $('track').children[1], y = keep && old ? old.scrollTop : null, i = gi(); M.w = $('sea').clientWidth; M.busy = false; $('track').innerHTML = ''; [i - 1, i, i + 1].forEach((k) => { const e = W()[k] ? pane(W()[k]) : Object.assign(document.createElement('section'), { className: 'pane ' + ISL[kOf(W()[i])].b, to: 0 }); $('track').append(e); e.scrollTop = e.to; }); if (y !== null) $('track').children[1].scrollTop = y; put(0); head();
}
/** 지금 지도의 i번째 섬으로 미끄러져 감 */
function slide(i, ms = 420) {
  const c = gi(), A = W(), x = A[i]; if (!x || i === c || M.busy) { if (!M.busy) put(0, 260); return; } M.busy = true; const d = i > c ? 1 : -1, t = $('track');
  if (Math.abs(i - c) > 1) { const e = pane(x), q = t.children[1 + d]; q.replaceWith(e); e.scrollTop = e.to; }
  goTo(x); save(); head(); void t.offsetWidth; put(-d * M.w, ms); const go = t.children[1 + d];
  setTimeout(() => { M.busy = false; if (go.parentNode !== t) return; const o = A[i + d], e = o ? pane(o) : Object.assign(document.createElement('section'), { className: 'pane ' + ISL[kOf(x)].b, to: 0 }), p = A[i - d] && Math.abs(i - c) > 1 ? pane(A[i - d]) : null;   // 가운데로 옮기고 반대쪽 섬을 미리 그림
    const from = t.children[1], out = t.children[1 - d]; out.remove(); if (d > 0) t.append(e); else t.prepend(e); if (p) { from.replaceWith(p); p.scrollTop = p.to; } e.scrollTop = e.to; put(0); }, ms + 20);
}
function swipe() {
  const sea = $('sea'); let a = null; sea.addEventListener('pointerdown', (e) => { M.moved = false; if (M.busy || (e.pointerType === 'mouse' && e.button)) return; a = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, on: false }; });
  sea.addEventListener('pointermove', (e) => { if (!a || e.pointerId !== a.id) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; if (!a.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { a = null; return; } if (Math.abs(dx) < 10) return; a.on = M.moved = true; a.x += dx > 0 ? 10 : -10; sea.setPointerCapture(a.id); } a.dx = e.clientX - a.x; const end = !W()[gi() + (a.dx < 0 ? 1 : -1)]; put(end ? a.dx * .25 : a.dx); });
  const up = (e) => { if (!a || e.pointerId !== a.id) return; const q = a, v = q.dx / Math.max(1, performance.now() - q.t); a = null; if (!q.on) return; setTimeout(() => { M.moved = false; }, 60); const go = Math.abs(q.dx) > M.w * .28 || (Math.abs(v) > .35 && Math.abs(q.dx) > 24); if (go && e.type === 'pointerup') slide(gi() + (q.dx < 0 ? 1 : -1), 300); else put(0, 260); }; sea.addEventListener('pointerup', up); sea.addEventListener('pointercancel', up);
}

/* ── 시작 화면 ── 처음 하는 단원이면 생활 속 질문을 보고 예상(u.g, 점수에 안 넣음)을 고른 뒤 실험을 시작. start.json은 빌드 때 만듦(저장소에는 없음) */
const fresh = (id) => { const u = un(id); return !!ST[id] && !u.n && !u.did && !u.old && !Object.keys(u.a).length; }, noStart = () => { $('start').hidden = true; $('start').innerHTML = ''; };
function start(id) {
  cur = id; const x = ST[id], u = un(id), s = unit(id), g = D.find((q) => q.s.includes(s)), e = $('start');
  e.hidden = false; e.scrollTop = 0; e.innerHTML = `<div class="pic"><img src="img/start/${id}.webp" alt=""><button class="rnd" id="tX" aria-label="지도로">${I.back}</button>${qs(id).length ? '<button class="onlyq" id="tQ">확인 문제만 풀기</button>' : ''}</div>
    <section class="bd"><div><small>${g.g}학년 · ${g.n} · ${s.n}</small><h1>${esc(x.h)}</h1></div><h2>${esc(x.p)}</h2><div class="op" role="group" aria-label="내 예상">${x.o.map((t, i) => `<button data-o="${i}"><span>${esc(t)}</span>${I.ok}</button>`).join('')}</div><p class="ln">${I.eye}<span>${esc(x.l)}</span></p><button class="big" id="tGo"></button></section>`;
  const mark = () => { e.querySelectorAll('[data-o]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.o === u.g)); $('tGo').classList.toggle('sub', u.g === undefined); $('tGo').textContent = u.g === undefined ? '예상하지 않고 시작하기' : '실험으로 확인하기'; };
  e.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => { u.g = +b.dataset.o; save(); mark(); }; }); mark();
  $('tX').onclick = noStart; $('tGo').onclick = () => play(id); if ($('tQ')) $('tQ').onclick = () => { noStart(); quiz(id, left(id), () => (solved(id) ? result(id) : map())); };
}
/** 처음 예상과 실험으로 알아낸 것 */
const guess = (id) => { const x = ST[id], g = un(id).g; return x ? `<div class="vs">${g === undefined ? '' : `<div><span>처음 내 예상</span>${esc(x.o[g])}</div>`}<div><span>실험으로 알아낸 것</span>${esc(x.r)}</div></div><p>${esc(x.w)}</p>` : ''; };
/** 실험을 끝내고 [메뉴]를 눌렀을 때 한 번 */
function ending(id) {
  const x = ST[id], u = un(id), L = here().s, nx = L[L.findIndex((s) => s.id === id) + 1], e = $('start'); u.e = 1; save();
  e.hidden = false; e.scrollTop = 0; e.innerHTML = `<div class="pic"><img src="img/start/${id}.webp" alt=""></div><section class="bd"><div><small>${unit(id).n} 탐험 끝</small><h1>${u.g === undefined ? '실험으로 답을 찾았어요' : u.g === x.a ? '예상이 맞았어요!' : '예상과 달랐어요. 새로 알아냈네요!'}</h1></div>${guess(id)}${nx ? `<button class="big" id="tN">다음 역: ${nx.n}</button>` : ''}<button class="big sub" id="tM">지도로 돌아가기</button></section>`;
  $('tM').onclick = noStart; if (nx) $('tN').onclick = () => { noStart(); sheet(nx.id); };
}

/* ── 역 정보 ── */
function sheet(id) {
  if (fresh(id)) { start(id); return; } cur = id; const s = unit(id), u = un(id), q = qs(id), t = nstar(id), part = Object.keys(u.a).length, all = solved(id);
  $('sheet').hidden = false; $('sheet').innerHTML = `<section class="card" role="dialog" aria-label="${esc(s.n)}"><header><h2>${s.n}</h2><button class="rnd" id="sX" aria-label="닫기">${I.x}</button></header><img src="img/${id}.webp" alt=""><p>${s.d}</p>
    <div class="stat"><div>실험 미션<b>${u.N ? `${u.n} / ${u.N}` : '시작 전'}</b></div><div>확인 문제<b>${q.length ? (all ? `${right(id, 'a')} / ${q.length} 맞음` : `${part} / ${q.length} 풀었음`) : '준비 중'}</b></div></div>${u.n || part ? score(id) : ''}
    <button class="big" id="sGo">${I.play}${u.n ? (u.n === u.N ? '실험 다시 하기' : '이어서 탐험하기') : '탐험 시작'}</button>
    ${q.length ? `<div class="two" ${all ? '' : 'style="grid-template-columns:1fr"'}>${all ? '<button class="big sub" id="sR">점수와 풀이</button><button class="big sub" id="sQ">문제 다시 풀기</button>' : `<button class="big sub" id="sQ">${part ? '확인 문제 이어 풀기' : '확인 문제만 풀기'}</button>`}</div>` : ''}</section>`;
  $('sX').onclick = shut; $('sheet').onclick = (e) => { if (e.target.id === 'sheet') shut(); }; $('sGo').onclick = () => { $('sheet').hidden = true; play(id); };
  if ($('sQ')) $('sQ').onclick = () => { if (all) again(id); $('sheet').hidden = true; quiz(id, left(id), () => { if (solved(id)) result(id); else { map(); } }); }; if ($('sR')) $('sR').onclick = () => { $('sheet').hidden = true; result(id); };
}
/** 별점 내역 */
const score = (id) => { const p = pts(id), u = un(id), b = (n, v, m, t) => `<li><span>${n}</span><i><s style="width:${v / m * 100}%"></s></i><em>${t}</em></li>`; return `<div class="pt"><div>${stars(nstar(id))}<b>${p.sum}점</b></div><ul>${b('확인 문제', p.q, 60, `${p.q}/60`)}${b('실험 미션', p.m, 20, `${p.m}/20`)}${b('직접 조작', p.k, 20, u.k >= goal(u) ? '20/20' : `${p.k}/20`)}</ul></div>`; };
const shut = () => { $('sheet').hidden = true; }, left = (id) => qs(id).map((q, i) => i).filter((i) => un(id).a[i] === undefined), again = (id) => { nstar(id); const u = un(id); u.did = 1; u.a = {}; u.f = {}; save(); };

/* ── 실험 ── */
function fit() {   // 가로 화면을 너비 1190px 넘는 가상 화면으로 그려 줄임. 세로로 들고 있으면 90도 돌림
  if (!sim) return; const w = innerWidth, h = innerHeight, tall = h > w, L = tall ? h : w, T = tall ? w : h, r = L / T, H = Math.max(590, 1190 / r), W = r * H, t = $('turn'); t.style.width = L + 'px'; t.style.height = T + 'px'; t.style.transform = tall ? `translate(${w}px,0) rotate(90deg)` : 'none'; const f = sim.f; f.style.width = Math.round(W) + 'px'; f.style.height = Math.round(H) + 'px'; f.style.transform = `scale(${T / Math.round(H)})`;
}
function play(id, m) {
  noStart(); cur = id; const s = unit(id), t = $('turn'); $('play').hidden = false; t.innerHTML = `<div class="wait" id="wait"><button class="rnd" aria-label="지도로" onclick="appBack()">${I.back}</button><svg class="ph" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" aria-hidden="true"><rect x="7" y="2.500" width="10" height="19" rx="2"/><path d="M11 18.500h2"/></svg><div>${s.n}<br><small>휴대폰을 옆으로 돌려 주세요</small></div></div>`;
  const f = document.createElement('iframe'); f.title = s.n; f.allow = 'autoplay'; sim = { id, f, map: null, t0: Date.now() }; f.src = `../sims/${id}/index.html?app=1${m ? '&m=' + m : ''}${(location.search.match(/&ts=\d+/) || [''])[0]}`; t.prepend(f); if (NAT) NAT.landscape(true); fit();
}
function stop() { if (!sim) return; const f = sim.f; f.remove(); sim = null; qz = null; $('turn').innerHTML = ''; $('play').hidden = true; if (NAT) NAT.landscape(false); save(); map(); }
const pend = () => { const o = new Set(); if (sim && sim.map) left(sim.id).forEach((i) => { const g = sim.map[qs(sim.id)[i].m]; if (g) o.add(g); }); return [...o]; }, tell = (x) => { if (sim) sim.f.contentWindow.postMessage({ source: 'science-shell', type: 'app-quiz', pend: pend(), ...x }, '*'); };
window.addEventListener('message', (e) => {
  const d = e.data; if (!sim || !d || d.source !== 'science-sim' || e.source !== sim.f.contentWindow) return; const id = sim.id, u = un(id);
  if (d.type === 'state') { const p = d.payload.state.simProgress; if (p && (p.doneCount !== u.n || p.total !== u.N)) { u.n = Math.max(u.n || 0, p.doneCount); u.N = p.total; save(); } }
  else if (d.type === 'app-ready') { sim.map = d.map; tell(); setTimeout(() => { const w = $('wait'); if (w) w.classList.add('off'); }, Math.max(350, 1500 - (Date.now() - sim.t0))); }
  else if (d.type === 'app-back') { stop(); sheet(id); }
  else if (d.type === 'app-quiz' && !document.querySelector('.qz')) /* 단추를 연달아 눌러도 창은 하나만 */ quiz(id, left(id).filter((i) => !d.g || sim.map[qs(id)[i].m] === d.g), () => tell(), $('turn'));
  else if (d.type === 'app-op') { u.k = (u.k || 0) + 1; if (u.k % 5 === 0) save(); }
  else if (d.type === 'app-menu') { stop(); if (ST[id] && !u.e && u.N && u.n === u.N) ending(id); }
});
let rz; addEventListener('resize', () => { fit(); clearTimeout(rz); rz = setTimeout(() => { fit(); if (!sim && D && $('list').hidden && $('intro').hidden) map(true); }, 180); });

/* ── 확인 문제 ── 처음 고른 답(f)이 점수, 다시 푼 답(a)이 별 */
function quiz(id, ids, end, into) {
  if (!ids.length) { end(); return; } const box = into ? document.createElement('div') : $('quiz'); if (into) { into.appendChild(box); box.className = 'in'; setTimeout(() => { box.className = ''; }, 300); } else box.hidden = false; const n = qs(id).length; qz = { close };
  function close() { qz = null; if (into) box.remove(); else { box.hidden = true; box.innerHTML = ''; } save(); end(); }
  let k = 0; const show = () => {
    const i = ids[k], q = qs(id)[i], u = un(id), p = u.a[i], ans = p !== undefined, ok = p === q.a;
    box.innerHTML = `<section class="qz" aria-label="확인 문제"><header><h1>${I.flag}확인 문제 ${i + 1} / ${n}</h1><button class="rnd" aria-label="나중에 풀기" data-x>${I.x}</button></header><img src="img/${id}.webp" alt=""><h2>${esc(q.q)}</h2><div class="ops${ans && into ? ' done-ops' : ''}">${q.o.map((t, j) => `<button data-o="${j}"${ans ? ' disabled' : ''} class="${ans && j === q.a ? 'y' : ans && j === p ? 'n' : ''}"><span>${esc(t)}</span>${ans && j === q.a ? I.ok : ans && j === p ? I.x : ''}</button>`).join('')}</div>${ans ? `<div class="fb ${ok ? 'y' : 'n'}" role="status"><b>${ok ? '맞았어요!' : '다시 생각해 봐요'}</b>${esc(q.w)}</div><button class="big" data-n>${k + 1 < ids.length ? '다음 문제' : into ? (solved(id) ? '점수 보기' : '시뮬레이터로 돌아가기') : '점수 보기'}</button>` : ''}</section>`;
    box.querySelector('[data-x]').onclick = close; const nx = box.querySelector('[data-n]'); if (nx) nx.onclick = () => { if (++k < ids.length) show(); else if (into && solved(id)) sum(); else close(); };
    if (!ans) box.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => { const j = +b.dataset.o; u.a[i] = j; if (u.f[i] === undefined) u.f[i] = j; save(); beep(j === q.a); show(); const e = box.querySelector('[data-n]'); if (e) e.scrollIntoView({ block: 'nearest' }); }; });
  };
  const sum = () => {   // 이 시뮬레이터의 문제를 다 풀었을 때: 점수를 보여 주고, 닫으면 하던 실험 화면으로
    const r1 = right(id, 'a'); box.innerHTML = `<section class="qz sum" aria-label="점수"><header><h1>${I.flag}확인 문제를 모두 풀었어요</h1><button class="rnd" aria-label="닫기" data-x>${I.x}</button></header><div class="rs">${stars(nstar(id))}</div><h2>${n}문제 중 ${r1}문제를 맞혔어요</h2>${score(id)}<div class="two">${r1 < n ? '<button class="big sub" data-r>틀린 문제 보기</button>' : ''}<button class="big" data-c>시뮬레이터로 돌아가기</button></div></section>`;
    box.querySelector('[data-x]').onclick = box.querySelector('[data-c]').onclick = close; const b = box.querySelector('[data-r]'); if (b) b.onclick = () => { qz = null; stop(); result(id); };
  }; show();
}
let AC; function beep(ok) { try { if (localStorage.getItem('science-sim:muted') === '1') return; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); (ok ? [660, 880] : [300, 240]).forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * .12; o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .25); }); } catch (_) { /* 소리 없이 */ } }

/* ── 결과 ── */
function result(id) {
  cur = id; map(); const q = qs(id), u = un(id), n = q.length, r1 = right(id, 'f'), r2 = right(id, 'a'), t = nstar(id), bad = q.map((x, i) => i).filter((i) => u.f[i] !== q[i].a), L = here().s, k = L.findIndex((s) => s.id === id), nx = L[k + 1]; save();
  const msg = r1 === n ? '모두 맞혔어요. 정말 잘했어요!' : r2 === n ? `다시 풀어서 모두 맞혔어요!` : r1 >= n * .6 ? '틀린 문제를 살펴보고 다시 풀어 봐요.' : '실험을 다시 보면 답을 찾을 수 있어요.';
  $('result').hidden = false; $('result').scrollTop = 0; $('result').innerHTML = `<div class="rt"><h1>${unit(id).n} 탐험 끝!</h1><div class="rs" aria-label="별 ${t}개">${stars(t)}</div><div class="sc">${n}문제 중 ${r1}문제${r2 > r1 ? ` → 다시 풀어 ${r2}문제` : ''}</div><p>${msg}</p><div class="nums">${q.map((x, i) => `<div class="${u.f[i] === x.a ? '' : 'no'}"><span>${u.f[i] === x.a ? I.ok : I.x}</span>${i + 1}번</div>`).join('')}</div></div>
    <div class="rb">${score(id)}${ST[id] && u.g !== undefined ? `<h2>내 예상과 견주어 보기</h2><div class="wr"><h3>${esc(ST[id].p)}</h3>${guess(id)}</div>` : ''}${bad.length ? `<h2>틀린 문제 ${bad.length}개</h2>` + bad.map((i) => `<div class="wr"><h3>${i + 1}번. ${esc(q[i].q)}</h3><div class="ans"><div class="n">내 답<b>${esc(q[i].o[u.f[i]] ?? '-')}</b></div><div class="y">정답<b>${esc(q[i].o[q[i].a])}</b></div></div><p>${esc(q[i].w)}</p><button class="big sub" data-m="${q[i].m}">이 실험 다시 보기</button></div>`).join('') : `<h2>틀린 문제가 없어요</h2><p>배운 내용을 잘 이해했어요. 다음 역으로 가 볼까요?</p>`}
    <div class="acts">${r2 < n ? '<button class="big" id="rW">틀린 문제 다시 풀기</button>' : nx ? `<button class="big" id="rN">다음 역: ${nx.n}</button>` : ''}<button class="big sub" id="rM">지도로 돌아가기</button></div></div>`;
  const off = () => { $('result').hidden = true; }; $('rM').onclick = () => { off(); map(); }; if ($('rN')) $('rN').onclick = () => { off(); sheet(nx.id); }; if ($('rW')) $('rW').onclick = () => { const w = q.map((x, i) => i).filter((i) => u.a[i] !== q[i].a); w.forEach((i) => delete u.a[i]); off(); quiz(id, w, () => (solved(id) ? result(id) : map())); };
  $('result').querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { off(); play(id, b.dataset.m); }; });
}

/* ── 첫 화면(앱 소개) ── 문의처는 about.json(빌드 때 .work/app/contact.txt에서 만듦, 저장소에는 없음) */
function intro() {
  const e = $('intro'), n = D.reduce((a, x) => a + x.s.length, 0), cl = '<svg viewBox="0 0 200 80" aria-hidden="true"><path d="M30 70a24 24 0 0 1 4-47 38 38 0 0 1 70-8 30 30 0 0 1 48 16 20 20 0 0 1 14 39z"/></svg>'; e.hidden = false; e.className = '';
  e.innerHTML = `${langs()}<div class="ia"><i class="ic1">${cl}</i><img class="ih" src="img/intro/hero.webp" alt=""><img class="ib1" src="img/intro/balloon.webp" alt=""><img class="ib2" src="img/intro/balloon2.webp" alt=""><i class="ic2">${cl}</i></div><header><h1>과학 탐험 지도</h1><p>만지고 움직이며 배우는 중학교 과학</p></header>
    <section><p>중학교 1, 2, 3학년 과학 수업을<br><b>시뮬레이터 ${n}개</b>로 직접 해 보며 공부해요</p><div class="ik"><span>완전 무료</span><span>누구나 사용</span><span>인터넷 없이</span></div><button class="big" id="iGo">시작하기</button><small>만든 사람 쭌샘${ABOUT.mail ? `<br>버그 신고·문의 <a href="mailto:${ABOUT.mail}">${ABOUT.mail}</a>` : ''}</small></section>`;
  onLang(e); $('iGo').onclick = () => { e.className = 'bye'; setTimeout(() => { e.hidden = true; e.innerHTML = ''; }, 380); };
}

/* ── 목록 ── */
function list() {
  $('list').hidden = false; $('list').innerHTML = `<div class="lh"><div><h1>시뮬레이터 ${D.reduce((a, x) => a + x.s.length, 0)}개</h1><button class="rnd" id="lX" aria-label="닫기">${I.x}</button></div><input id="lQ" type="search" placeholder="찾기 (예: 달, 전류, 소화)" aria-label="시뮬레이터 찾기" autocomplete="off"></div><div class="lb" id="lB"></div>`;
  const draw = () => { const k = $('lQ').value.trim().replace(/\s/g, ''); $('lB').innerHTML = [...W()].sort((a, b) => (a.g === tab() ? 0 : a.g) - (b.g === tab() ? 0 : b.g)).map((x) => { const l = x.s.filter((s) => !k || (s.n + s.d + x.n + s.c + (byF() ? FN[x.g - 1] : '')).replace(/\s/g, '').includes(k)); return l.length ? `<h2>${byF() ? `${FN[x.g - 1]} · ` : `${x.g}학년 ${x.r}. `}${x.n}</h2>` + l.map((s) => `<button class="row" data-u="${s.id}"><img src="img/${s.id}.webp" alt="" loading="lazy"><span>${s.n}<small>${byF() ? `${grade(s.id)}학년 · ` : ''}${s.c}</small></span><i>${nstar(s.id) ? stars(nstar(s.id)) : ''}</i></button>`).join('') : ''; }).join('') || '<p style="padding:30px 0;text-align:center">찾는 시뮬레이터가 없어요. 다른 말로 찾아보세요.</p>'; if (!k) $('lB').insertAdjacentHTML('beforeend', langs() + '<button class="big sub" id="lA" style="margin-top:14px">앱 소개 보기</button><button class="big sub" id="lC" style="margin-top:10px">내 기록 모두 지우기</button>');
    $('lB').querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => { const id = b.dataset.u; goTo(W().find((x) => x.s.some((s) => s.id === id))); save(); $('list').hidden = true; map(); sheet(id); }; });
    onLang($('lB')); if ($('lA')) $('lA').onclick = () => { $('list').hidden = true; intro(); }; const c = $('lC'); if (c) c.onclick = () => { if (!c.dataset.y) { c.dataset.y = 1; c.textContent = '한 번 더 누르면 모두 지워져요'; c.classList.remove('sub'); return; } try { Object.keys(localStorage).filter((q) => q.startsWith('science-') && q !== LK).forEach((q) => localStorage.removeItem(q)); Object.keys(localStorage).filter((q) => q.includes('sim')).forEach((q) => localStorage.removeItem(q)); } catch (_) { /* 무시 */ } U = {}; S = { v: S.v, g: S.g, i: {}, f: S.f, j: {} }; save(); $('list').hidden = true; map(); say('기록을 모두 지웠어요'); }; };
  $('lQ').oninput = draw; $('lX').onclick = () => { $('list').hidden = true; }; draw();
}
/** 안드로이드 뒤로 단추: 열린 것을 하나 닫고 true, 지도뿐이면 false(앱을 나감) */
window.appBack = () => { if (!$('intro').hidden) return false; if (qz) qz.close(); else if (sim) { const id = sim.id; stop(); sheet(id); } else if (!$('start').hidden) noStart(); else if (!$('result').hidden) { $('result').hidden = true; map(); } else if (!$('list').hidden) $('list').hidden = true; else if (!$('sheet').hidden) shut(); else return false; return true; };
(async () => {
  if (NAT && !/[?&]go/.test(location.search)) { let l = null; try { l = localStorage.getItem(LK); } catch (_) { /* 기기 언어로 */ } if (!LG.some((q) => q[0] === l)) { const q = (navigator.language || 'ko').slice(0, 2).toLowerCase(); l = LG.some((g) => g[0] === q) ? q : 'en'; } if (l !== lang) { location.replace(`${l === 'ko' ? '' : '/' + l}/app/index.html`); return; } }
  if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap'))) { $('map').innerHTML = '<div class="card" style="margin:auto;border-radius:28px"><h2>업데이트가 필요해요</h2><p>플레이 스토어에서 ‘Android 시스템 WebView’와 ‘Chrome’을 업데이트한 뒤 다시 열어 주세요.</p></div>'; return; }
  D = await (await fetch('data.json')).json(); try { const r = await fetch('quiz.json'); if (r.ok) Q = await r.json(); } catch (_) { /* 문제 없이 */ } try { const r = await fetch('start.json'); if (r.ok) ST = await r.json(); } catch (_) { /* 시작 화면 없이 */ } ISL = await (await fetch('isl.json')).json(); try { const o = await (await fetch('field.json')).json(); FN = o.n; F = o.s.map((x) => ({ ...x, s: x.s.map(unit) })); } catch (_) { /* 학년별만 */ } try { const r = await fetch('about.json'); if (r.ok) ABOUT = await r.json(); } catch (_) { /* 문의처 없이 */ } migrate(); map(); if (!/[?&]go/.test(location.search)) intro();
})();
