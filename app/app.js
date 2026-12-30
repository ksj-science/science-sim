// 과학 탐험 지도 — 휴대폰 앱. 섬 = 대단원, 역 = v3 시뮬레이터.
//   data.json(목록)·quiz.json(연습 문제, 저장소에는 없음)은 tools/build-app.mjs가 만듦. 시뮬레이터는 ../sims/<ID>/?app=1 로 띄움(lib/stage-shell.js 휴대폰 앱 부분).
'use strict';
const $ = (id) => document.getElementById(id), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), KEY = 'science-app:v1', NAT = window.Android || null;
const ic = (d, c = 'ic') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${d.split('|').map((p) => `<path d="${p}"/>`).join('')}</svg>`;
const I = { back: ic('M15 5l-7 7 7 7'), next: ic('M9 5l7 7-7 7'), x: ic('M6 6l12 12M18 6L6 18'), ok: ic('M5 12.5l4.5 4.5L19 7.5'), flag: ic('M6 21V4M6 5h11l-3 4 3 4H6'), list: ic('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'), play: ic('M8 5l11 7-11 7z') };
const star = (on) => `<svg class="st${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9z"/></svg>`, stars = (n) => star(n > 0) + star(n > 1) + star(n > 2);
let D = null, Q = {}, U = {}, S = { g: 1, i: {} }, cur = null, sim = null, qz = null;
try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; U = o.U || {}; S = { ...S, ...o.S }; } catch (_) { /* 처음이거나 저장이 막힘 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ U, S })); } catch (_) { say('저장 공간이 모자라 기록을 남기지 못했어요'); } };
const say = (t) => { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 2400); };
const un = (id) => U[id] || (U[id] = { a: {}, f: {}, n: 0, N: 0 });
const qs = (id) => Q[id] || [], right = (id, k) => qs(id).filter((q, i) => (U[id] ? U[id][k] : {})[i] === q.a).length, solved = (id) => qs(id).length > 0 && qs(id).every((q, i) => (U[id] ? U[id].a : {})[i] !== undefined);
/** 별: 다 풀면 1개, 60점부터 2개, 모두 맞히면 3개(다시 풀어 맞힌 것도 셈) */
const nstar = (id) => { if (!U[id]) return 0; if (!solved(id)) return U[id].best || 0; const r = right(id, 'a') / qs(id).length; const n = r === 1 ? 3 : r >= .6 ? 2 : 1; if (n > (U[id].best || 0)) U[id].best = n; return Math.max(n, U[id].best || 0); };
const isl = () => D.filter((x) => x.g === S.g), here = () => { const l = isl(); return l[Math.min(S.i[S.g] || 0, l.length - 1)]; }, unit = (id) => { for (const x of D) for (const s of x.s) if (s.id === id) return s; return null; };
const fin = (id) => { const u = U[id]; return !!(u && (qs(id).length ? solved(id) || u.best : u.N && u.n === u.N)); };

/* ── 지도 ── */
const ART = {   // 섬마다 다른 풍경(24×24쯤의 작은 그림)
  forest: (x, y, k) => `<g transform="translate(${x} ${y})"><path d="M-4 0h8v14h-8z" fill="#8A6237"/><path d="M0-46l20 30H9l15 22h-48l15-22h-11z" fill="${k % 2 ? '#4F8F3F' : '#6AA84F'}"/></g>`,
  palm: (x, y, k) => `<g transform="translate(${x} ${y})${k % 2 ? ' scale(-1 1)' : ''}"><path d="M0 14q-3-30 8-52" stroke="#9C7242" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M8-38q-22-14-32 6 16-10 32-6 4-20 28-14-18 2-28 14 20-2 26 16-12-14-26-16z" fill="#4F9A56"/></g>`,
  volcano: (x, y, k) => `<g transform="translate(${x} ${y})"><path d="M-34 14l22-46h20l26 46z" fill="${k % 2 ? '#A9714A' : '#8E5F43'}"/><path d="M-12-32h20l6 11-7-3-5 9-7-8-8 6z" fill="#E8683A"/></g>`,
  cloud: (x, y) => `<path transform="translate(${x} ${y})" d="M-26 6a12 12 0 0 1 4-23 17 17 0 0 1 32-3 13 13 0 0 1 14 26z" fill="#fff" fill-opacity=".9"/>`,
  crystal: (x, y, k) => `<g transform="translate(${x} ${y})"><path d="M-16 14l-6-26 10-16 9 16-3 26z" fill="${k % 2 ? '#7FB6D9' : '#B99BE0'}"/><path d="M-4 14l-4-38 12-20 12 20-5 38z" fill="${k % 2 ? '#A5D3EC' : '#D3BEF0'}"/></g>`,
  mill: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-4 16l2-44h4l2 44z" fill="#fff"/><g fill="#EAF3F5" stroke="#9DB6BD" stroke-width="1"><path d="M0-28l-4-26q4-4 7 0z"/><path d="M0-28l25 10q0 6-4 7z"/><path d="M0-28l-20 17q-5-3-4-7z"/></g></g>`,
  space: (x, y, k) => (k % 2 ? `<g transform="translate(${x} ${y - 10})"><circle r="17" fill="#E9A66B"/><ellipse rx="29" ry="7" fill="none" stroke="#F6DDB5" stroke-width="4" transform="rotate(-18)"/></g>` : `<g transform="translate(${x} ${y - 8})"><circle r="15" fill="#D9DEE8"/><circle cx="-5" cy="-3" r="4" fill="#B5BDCC"/><circle cx="6" cy="5" r="3" fill="#B5BDCC"/></g>`),
};
const LAND = { forest: ['#F3DDA6', '#A6CF7C'], palm: ['#F7DC9C', '#8CC36B'], volcano: ['#EACB9B', '#D3A873'], cloud: ['#F2E6C4', '#A9D9C6'], crystal: ['#EFE0C6', '#CFC1E6'], mill: ['#F5E2A8', '#B9D77C'], space: ['#3B4A7A', '#4C5E96'] };
const VW = 390, px = (k) => (k % 2 ? 277 : 113);   // 지도 너비(단위), 왼쪽·오른쪽 자리
function land(n, H, seed, pad) {   // 울퉁불퉁한 섬 테두리
  const m = Math.max(3, Math.round(H / 130)), L = [], R = [], w = (i, s) => Math.sin(i * 2.1 + seed * 1.7 + s) * 11 + Math.sin(i * 1.1 + seed + s * 2) * 7; for (let i = 0; i <= m; i++) { const y = 46 + pad + (H - 92 - pad * 2) * i / m, e = i === 0 || i === m ? 66 : 0; L.push([24 + pad + e + w(i, 0), y]); R.push([VW - 24 - pad - e + w(i, 3), y]); }
  const P = L.concat(R.reverse()), c = P.length; let d = ''; for (let i = 0; i < c; i++) { const a = P[(i + c - 1) % c], b = P[i], e = P[(i + 1) % c], f = P[(i + 2) % c]; if (!i) d = `M${b}`; d += `C${b[0] + (e[0] - a[0]) / 6} ${b[1] + (e[1] - a[1]) / 6} ${e[0] - (f[0] - b[0]) / 6} ${e[1] - (f[1] - b[1]) / 6} ${e}`; } return d + 'z';
}
function map() {
  const L = isl(), x = here(), k = L.indexOf(x), n = x.s.length, wd = Math.min(innerWidth, 560), sc = wd / VW, box = Math.max(innerHeight / sc - 170, 0), RH = Math.max(118, Math.min(190, (box - 170) / n)), H = Math.max(n * RH + 150, box), y0 = Math.max(118, (H - (n - 1) * RH) / 2 + 20), y = (i) => H - y0 - i * RH, now = x.s.findIndex((s) => !fin(s.id)), sp = x.t === 'space', C = LAND[x.t];
  let path = ''; for (let i = 0; i < n; i++) path += i ? `S${px(i) + (i % 2 ? 40 : -40)} ${(y(i) + y(i - 1)) / 2} ${px(i)} ${y(i)}` : `M${px(0)} ${y(0)}`;
  const slots = []; for (let i = 0; i < n; i++) slots.push(i); for (let j = 1; y(-j) < H - 105 && j < 5; j++) slots.push(-j); for (let j = n; y(j) > 130 && j < n + 5; j++) slots.push(j);
  const art = slots.map((i) => { const o = Math.abs(i + 100), own = i >= 0 && i < n; return ART[x.t](px(o + 1) + (o % 2 ? -22 : 24), y(i) + 8, o) + (own ? '' : ART[x.t](px(o) + (o % 2 ? 14 : -10), y(i) - 26, o + 1)); }).join('');
  const wave = Array.from({ length: Math.ceil(H / 150) }, (_, i) => (sp ? `<circle cx="${i % 2 ? 16 : 374}" cy="${40 + i * 150}" r="2.500" fill="#fff"/><circle cx="${i % 2 ? 372 : 12}" cy="${100 + i * 150}" r="1.600" fill="#fff"/>` : `<path d="M${i % 2 ? 2 : 352} ${50 + i * 150}q8-8 16 0t16 0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`)).join('');
  const tot = D.reduce((a, q) => a + q.s.reduce((b, s) => b + nstar(s.id), 0), 0), nav = (d, i) => (L[i] ? `<button data-i="${i}">${d < 0 ? I.back : ''}<span style="color:inherit;font-size:inherit">${L[i].n}</span>${d > 0 ? I.next : ''}</button>` : '<span></span>');
  $('map').innerHTML = `<div class="mt"${sp ? ' style="background:#16224A"' : ''}><div><h1 class="${x.n.length > 10 ? 'long' : ''}">${x.n} 섬</h1><div class="chip" aria-label="모은 별 ${tot}개">${star(1)}${tot}</div><button class="chip" id="bList" aria-label="전체 목록">${I.list}</button></div>
    <div class="gr">${[1, 2, 3].map((g) => `<button data-g="${g}" aria-pressed="${g === S.g}"${sp && g === S.g ? ' style="color:#16224A"' : ''}>${g}학년</button>`).join('')}</div></div>
    <div class="sea" id="sea"${sp ? ' style="background:#1F2E60"' : ''}><div class="isl" style="height:${H * sc}px"><svg viewBox="0 0 ${VW} ${H}" preserveAspectRatio="none" aria-hidden="true">${wave}<path d="${land(n, H, k + S.g, 0)}" fill="${C[0]}"/><path d="${land(n, H, k + S.g, 15)}" fill="${C[1]}"/>${art}<path d="${path}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 17"/></svg>
    ${x.s.map((s, i) => { const t = nstar(s.id), u = U[s.id]; return `<button class="sta${i === now ? ' now' : ''}" data-u="${s.id}" style="left:${px(i) / VW * 100}%;top:${(y(i) * sc - 42).toFixed(0)}px"><img src="img/${s.id}.webp" alt="">${t ? `<i>${stars(t)}</i>` : ''}${!t && u && u.n ? `<em>${u.n}/${u.N}</em>` : ''}<b>${s.n}</b></button>`; }).join('')}</div></div>
    <div class="mb">${nav(-1, k - 1)}<span>섬 ${k + 1} / ${L.length}</span>${nav(1, k + 1)}</div>`;
  $('bList').onclick = list; $('map').querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { S.g = +b.dataset.g; save(); map(); }; }); $('map').querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => go(+b.dataset.i); }); $('map').querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => sheet(b.dataset.u); });
  const sea = $('sea'); sea.scrollTop = Math.max(0, y(Math.max(0, now < 0 ? n - 1 : now)) * sc - sea.clientHeight * .62);
  let a = null; sea.ontouchstart = (e) => { a = [e.touches[0].clientX, e.touches[0].clientY]; }; sea.ontouchend = (e) => { if (!a) return; const dx = e.changedTouches[0].clientX - a[0], dy = e.changedTouches[0].clientY - a[1]; a = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(k + (dx < 0 ? 1 : -1)); };   // 옆으로 밀어 다음 섬
}
function go(i) { if (i < 0 || i >= isl().length) return; S.i[S.g] = i; save(); map(); }

/* ── 역 정보 ── */
function sheet(id) {
  cur = id; const s = unit(id), u = un(id), q = qs(id), t = nstar(id), part = Object.keys(u.a).length, all = solved(id);
  $('sheet').hidden = false; $('sheet').innerHTML = `<section class="card" role="dialog" aria-label="${esc(s.n)}"><header><h2>${s.n}</h2><button class="rnd" id="sX" aria-label="닫기">${I.x}</button></header><img src="img/${id}.webp" alt=""><p>${s.d}</p>
    <div class="stat"><div>실험 미션<b>${u.N ? `${u.n} / ${u.N}` : '시작 전'}</b></div><div>확인 문제<b>${all ? stars(t) : q.length ? `${part} / ${q.length}` : '준비 중'}</b></div></div>
    <button class="big" id="sGo">${I.play}${u.n ? (u.n === u.N ? '실험 다시 하기' : '이어서 탐험하기') : '탐험 시작'}</button>
    ${q.length ? `<div class="two" ${all ? '' : 'style="grid-template-columns:1fr"'}>${all ? '<button class="big sub" id="sR">점수와 풀이</button><button class="big sub" id="sQ">문제 다시 풀기</button>' : `<button class="big sub" id="sQ">${part ? '확인 문제 이어 풀기' : '확인 문제만 풀기'}</button>`}</div>` : ''}</section>`;
  $('sX').onclick = shut; $('sheet').onclick = (e) => { if (e.target.id === 'sheet') shut(); }; $('sGo').onclick = () => { $('sheet').hidden = true; play(id); };
  if ($('sQ')) $('sQ').onclick = () => { if (all) again(id); $('sheet').hidden = true; quiz(id, left(id), () => { if (solved(id)) result(id); else { map(); } }); }; if ($('sR')) $('sR').onclick = () => { $('sheet').hidden = true; result(id); };
}
const shut = () => { $('sheet').hidden = true; }, left = (id) => qs(id).map((q, i) => i).filter((i) => un(id).a[i] === undefined), again = (id) => { nstar(id); const u = un(id); u.a = {}; u.f = {}; save(); };

/* ── 실험 ── */
function fit() {   // 가로 화면을 너비 1190px 넘는 가상 화면으로 그려 줄임. 세로로 들고 있으면 90도 돌림
  if (!sim) return; const w = innerWidth, h = innerHeight, tall = h > w, L = tall ? h : w, T = tall ? w : h, r = L / T, H = Math.max(590, 1190 / r), W = r * H, t = $('turn'); t.style.width = L + 'px'; t.style.height = T + 'px'; t.style.transform = tall ? `translate(${w}px,0) rotate(90deg)` : 'none'; const f = sim.f; f.style.width = Math.round(W) + 'px'; f.style.height = Math.round(H) + 'px'; f.style.transform = `scale(${T / Math.round(H)})`;
}
function play(id, m) {
  cur = id; const s = unit(id), t = $('turn'); $('play').hidden = false; t.innerHTML = `<div class="wait" id="wait"><button class="rnd" aria-label="지도로" onclick="stop()">${I.back}</button><svg class="ph" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" aria-hidden="true"><rect x="7" y="2.500" width="10" height="19" rx="2"/><path d="M11 18.500h2"/></svg><div>${s.n}<br><small>휴대폰을 옆으로 돌려 주세요</small></div></div>`;
  const f = document.createElement('iframe'); f.title = s.n; f.allow = 'autoplay'; sim = { id, f, map: null, t0: Date.now() }; f.src = `../sims/${id}/index.html?app=1${m ? '&m=' + m : ''}`; t.prepend(f); if (NAT) NAT.landscape(true); fit();
}
function stop() { if (!sim) return; const f = sim.f; f.remove(); sim = null; qz = null; $('turn').innerHTML = ''; $('play').hidden = true; if (NAT) NAT.landscape(false); save(); map(); }
const pend = () => { const o = new Set(); if (sim && sim.map) left(sim.id).forEach((i) => { const g = sim.map[qs(sim.id)[i].m]; if (g) o.add(g); }); return [...o]; }, tell = (x) => { if (sim) sim.f.contentWindow.postMessage({ source: 'science-shell', type: 'app-quiz', pend: pend(), ...x }, '*'); };
window.addEventListener('message', (e) => {
  const d = e.data; if (!sim || !d || d.source !== 'science-sim' || e.source !== sim.f.contentWindow) return; const id = sim.id, u = un(id);
  if (d.type === 'state') { const p = d.payload.state.simProgress; if (p && (p.doneCount !== u.n || p.total !== u.N)) { u.n = Math.max(u.n || 0, p.doneCount); u.N = p.total; save(); } }
  else if (d.type === 'app-ready') { sim.map = d.map; tell(); setTimeout(() => { const w = $('wait'); if (w) w.classList.add('off'); }, Math.max(350, 1500 - (Date.now() - sim.t0))); }
  else if (d.type === 'app-back') { stop(); sheet(id); }
  else if (d.type === 'app-quiz') quiz(id, left(id).filter((i) => sim.map[qs(id)[i].m] === d.g), () => tell({ resume: true }), $('turn'));
  else if (d.type === 'app-end') { stop(); if (qs(id).length) result(id); else sheet(id); }
});
let rz; addEventListener('resize', () => { fit(); clearTimeout(rz); rz = setTimeout(() => { fit(); if (!sim && D && $('list').hidden) map(); }, 180); });

/* ── 확인 문제 ── 처음 고른 답(f)이 점수, 다시 푼 답(a)이 별 */
function quiz(id, ids, end, into) {
  if (!ids.length) { end(); return; } const box = into ? document.createElement('div') : $('quiz'); if (into) { into.appendChild(box); box.className = 'in'; setTimeout(() => { box.className = ''; }, 300); } else box.hidden = false; const n = qs(id).length; qz = { close };
  function close() { qz = null; if (into) box.remove(); else { box.hidden = true; box.innerHTML = ''; } save(); end(); }
  let k = 0; const show = () => {
    const i = ids[k], q = qs(id)[i], u = un(id), p = u.a[i], ans = p !== undefined, ok = p === q.a;
    box.innerHTML = `<section class="qz" aria-label="확인 문제"><header><h1>${I.flag}확인 문제 ${i + 1} / ${n}</h1><button class="rnd" aria-label="나중에 풀기" data-x>${I.x}</button></header><img src="img/${id}.webp" alt=""><h2>${esc(q.q)}</h2><div class="ops${ans && into ? ' done-ops' : ''}">${q.o.map((t, j) => `<button data-o="${j}"${ans ? ' disabled' : ''} class="${ans && j === q.a ? 'y' : ans && j === p ? 'n' : ''}"><span>${esc(t)}</span>${ans && j === q.a ? I.ok : ans && j === p ? I.x : ''}</button>`).join('')}</div>${ans ? `<div class="fb ${ok ? 'y' : 'n'}" role="status"><b>${ok ? '맞았어요!' : '다시 생각해 봐요'}</b>${esc(q.w)}</div><button class="big" data-n>${k + 1 < ids.length ? '다음 문제' : into ? '계속 탐험하기' : '점수 보기'}</button>` : ''}</section>`;
    box.querySelector('[data-x]').onclick = close; const nx = box.querySelector('[data-n]'); if (nx) nx.onclick = () => { if (++k < ids.length) show(); else close(); };
    if (!ans) box.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => { const j = +b.dataset.o; u.a[i] = j; if (u.f[i] === undefined) u.f[i] = j; save(); beep(j === q.a); show(); const e = box.querySelector('[data-n]'); if (e) e.scrollIntoView({ block: 'nearest' }); }; });
  }; show();
}
let AC; function beep(ok) { try { if (localStorage.getItem('science-sim:muted') === '1') return; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); (ok ? [660, 880] : [300, 240]).forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * .12; o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .25); }); } catch (_) { /* 소리 없이 */ } }

/* ── 결과 ── */
function result(id) {
  cur = id; map(); const q = qs(id), u = un(id), n = q.length, r1 = right(id, 'f'), r2 = right(id, 'a'), t = nstar(id), P = (r) => Math.round(r / n * 100), bad = q.map((x, i) => i).filter((i) => u.f[i] !== q[i].a), L = here().s, k = L.findIndex((s) => s.id === id), nx = L[k + 1]; save();
  const msg = r1 === n ? '모두 맞혔어요. 정말 잘했어요!' : r2 === n ? `다시 풀어서 모두 맞혔어요!` : r1 >= n * .6 ? '틀린 문제를 살펴보고 다시 풀어 봐요.' : '실험을 다시 보면 답을 찾을 수 있어요.';
  $('result').hidden = false; $('result').scrollTop = 0; $('result').innerHTML = `<div class="rt"><h1>${unit(id).n} 탐험 끝!</h1><div class="rs" aria-label="별 ${t}개">${stars(t)}</div><div class="sc">${n}문제 중 ${r1}문제 · ${P(r1)}점${r2 > r1 ? ` → ${P(r2)}점` : ''}</div><p>${msg}</p><div class="nums">${q.map((x, i) => `<div class="${u.f[i] === x.a ? '' : 'no'}"><span>${u.f[i] === x.a ? I.ok : I.x}</span>${i + 1}번</div>`).join('')}</div></div>
    <div class="rb">${bad.length ? `<h2>틀린 문제 ${bad.length}개</h2>` + bad.map((i) => `<div class="wr"><h3>${i + 1}번. ${esc(q[i].q)}</h3><div class="ans"><div class="n">내 답<b>${esc(q[i].o[u.f[i]] ?? '-')}</b></div><div class="y">정답<b>${esc(q[i].o[q[i].a])}</b></div></div><p>${esc(q[i].w)}</p><button class="big sub" data-m="${q[i].m}">이 실험 다시 보기</button></div>`).join('') : `<h2>틀린 문제가 없어요</h2><p>배운 내용을 잘 이해했어요. 다음 역으로 가 볼까요?</p>`}
    <div class="acts">${r2 < n ? '<button class="big" id="rW">틀린 문제 다시 풀기</button>' : nx ? `<button class="big" id="rN">다음 역: ${nx.n}</button>` : ''}<button class="big sub" id="rM">지도로 돌아가기</button></div></div>`;
  const off = () => { $('result').hidden = true; }; $('rM').onclick = () => { off(); map(); }; if ($('rN')) $('rN').onclick = () => { off(); sheet(nx.id); }; if ($('rW')) $('rW').onclick = () => { const w = q.map((x, i) => i).filter((i) => u.a[i] !== q[i].a); w.forEach((i) => delete u.a[i]); off(); quiz(id, w, () => (solved(id) ? result(id) : map())); };
  $('result').querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { off(); play(id, b.dataset.m); }; });
}

/* ── 목록 ── */
function list() {
  $('list').hidden = false; $('list').innerHTML = `<div class="lh"><div><h1>시뮬레이터 ${D.reduce((a, x) => a + x.s.length, 0)}개</h1><button class="rnd" id="lX" aria-label="닫기">${I.x}</button></div><input id="lQ" type="search" placeholder="찾기 (예: 달, 전류, 소화)" aria-label="시뮬레이터 찾기" autocomplete="off"></div><div class="lb" id="lB"></div>`;
  const draw = () => { const k = $('lQ').value.trim().replace(/\s/g, ''); $('lB').innerHTML = [...D].sort((a, b) => (a.g === S.g ? 0 : a.g) - (b.g === S.g ? 0 : b.g)).map((x) => { const l = x.s.filter((s) => !k || (s.n + s.d + x.n + s.c).replace(/\s/g, '').includes(k)); return l.length ? `<h2>${x.g}학년 ${x.r}. ${x.n}</h2>` + l.map((s) => `<button class="row" data-u="${s.id}"><img src="img/${s.id}.webp" alt="" loading="lazy"><span>${s.n}<small>${s.c}</small></span><i>${nstar(s.id) ? stars(nstar(s.id)) : ''}</i></button>`).join('') : ''; }).join('') || '<p style="padding:30px 0;text-align:center">찾는 시뮬레이터가 없어요. 다른 말로 찾아보세요.</p>'; if (!k) $('lB').insertAdjacentHTML('beforeend', '<button class="big sub" id="lC" style="margin-top:22px">내 기록 모두 지우기</button>');
    $('lB').querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => { const id = b.dataset.u; D.forEach((x) => { if (x.s.some((s) => s.id === id)) { S.g = x.g; S.i[x.g] = isl().indexOf(x); } }); save(); $('list').hidden = true; map(); sheet(id); }; });
    const c = $('lC'); if (c) c.onclick = () => { if (!c.dataset.y) { c.dataset.y = 1; c.textContent = '한 번 더 누르면 모두 지워져요'; c.classList.remove('sub'); return; } try { Object.keys(localStorage).filter((q) => q.startsWith('science-')).forEach((q) => localStorage.removeItem(q)); Object.keys(localStorage).filter((q) => q.includes('sim')).forEach((q) => localStorage.removeItem(q)); } catch (_) { /* 무시 */ } U = {}; S = { g: S.g, i: {} }; save(); $('list').hidden = true; map(); say('기록을 모두 지웠어요'); }; };
  $('lQ').oninput = draw; $('lX').onclick = () => { $('list').hidden = true; }; draw();
}
/** 안드로이드 뒤로 단추: 열린 것을 하나 닫고 true, 지도뿐이면 false(앱을 나감) */
window.appBack = () => { if (qz) qz.close(); else if (sim) { const id = sim.id; stop(); sheet(id); } else if (!$('result').hidden) { $('result').hidden = true; map(); } else if (!$('list').hidden) $('list').hidden = true; else if (!$('sheet').hidden) shut(); else return false; return true; };
window.stop = stop;
(async () => {
  if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap'))) { $('map').innerHTML = '<div class="card" style="margin:auto;border-radius:28px"><h2>업데이트가 필요해요</h2><p>플레이 스토어에서 ‘Android 시스템 WebView’와 ‘Chrome’을 업데이트한 뒤 다시 열어 주세요.</p></div>'; return; }
  D = await (await fetch('data.json')).json(); try { const r = await fetch('quiz.json'); if (r.ok) Q = await r.json(); } catch (_) { /* 문제 없이 */ } map();
})();
