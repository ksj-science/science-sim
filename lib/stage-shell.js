// StageShell — A안 공통 틀(2026-12-22 고도화): 머리줄·장면 탭·할 일 한 문장·배운 점 한 문장·미션 목록·[처음부터] 창·음소거·잠금·저장
//   모양은 lib/stage.css. 시뮬레이터는 장면(캔버스)과 미션만 만들면 됩니다.
//
//   const shell = new StageShell({
//     unit: '22-1-2-2-01', title: '토끼 무리의 대모험',
//     groups: [{ id: 'g1', tab: '1 변이', name: '변이 관찰' }, …],                 // 대미션 = 위쪽 탭
//     missions: [{ id, tab: 'g1', label: '털색모으기', text: '한 문장', ok: () => bool, hint }],
//     current: () => 'g1', open: id => bool, go: id => {},                          // 탭(지금·열림·누름)
//     extra: () => ({…}),                                                           // 교사가 볼 핵심값
//     snapshot: () => ({…}), restart: () => {},                                     // 저장할 것 / 실험만 처음으로
//     version: 1,
//   });
//   const saved = shell.load();   // 복원 → shell.start()를 부르면 할 일·힌트·저장이 시작됨
//   shell.check();                // 조작 뒤마다: 미션 판정·교사 기록·저장
//   shell.learn('… <b>변이</b>예요', '다음', fn) / shell.learn(null)   // 할 일 자리에 배운 점 한 문장
//   shell.bubble(x, y, html, ms), shell.modal(html) / shell.closeModal()
//   멈추기·화면 가볍게 단추는 lib/stage-run.js(장면은 heat-world가 따름)
//   미션 오가기: [이전]·[다음]·[미션 다시 하기], 미션 목록의 끝낸 미션 누르기 — 미션마다 '시작할 때'와 '해냈을 때' 장면(snapshot)을 간직했다가
//     o.restore(snapshot)로 되살림. o.restore는 필수(예: restore: (v) => { S = { ...fresh(), ...v.sc }; enter(); }), o.tabStart(탭)은 선택(없으면 restore({ sc: { g: 탭 } })).
//     저장하면 안 되는 값(생일 등)은 snapshot에서 빼고 whole에 넣으면 창을 닫을 때까지만 간직함.
//     o.busy()가 참인 동안 해낸 미션은 움직임이 끝난 뒤(다음 check)의 장면을 간직함.
//     되돌아가 있는 동안(this.at)에는 저장·교사 기록·SimBridge 상태를 바꾸지 않고, [다음]으로 끝까지 오면 하던 장면(this.live)으로 돌아옴.
//     보기만 하는 동안(at.mode 'view')에는 shell.locked가 true라서 도구가 숨고 움직이지 않음.
//   미션을 해내면 그때 뜬 말풍선 글을 할 일 자리에 [다음]을 누를 때까지 보여 줌(hold). 말풍선이 없으면 2.6초 뒤 다음 할 일로
//   shell.locked, shell.done(id), shell.onLock = fn
import { SimGuide } from './sim-guide.js';
import { SimSave } from './sim-save.js';
import { sound } from './sound.js';
import { run } from './stage-run.js';
import { toast } from './utils.js';
const APP = !!window.SimBridge?.app, up = (type, x) => window.parent.postMessage({ source: 'science-sim', type, ...x }, '*');   // 휴대폰 앱(app/)

const I = {
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>',
  on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M20 6q4 6 0 12"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5.5" y="4.5" width="4.6" height="15" rx="1.4"/><rect x="13.9" y="4.5" width="4.6" height="15" rx="1.4"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
  lite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 18a9 9 0 1 1 14.8 0M12 14l4.2-5"/><circle cx="12" cy="14" r="1.4" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="2.4"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  re: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/></svg>',
};
const LK = APP ? `<i class="st-lk">${I.lock}잠김</i>` : '';   // 앱: 해낸 장면은 잠김
const $ = (id) => document.getElementById(id);

/** 목록으로 단추가 갈 곳: 학년별 화면(grade1.html 등)에서 들어왔으면 그 화면, 아니면 전체 목록 */
const home = () => { try { const h = sessionStorage.getItem('science-sim:home'); return /^grade[1-3]\.html$/.test(h) ? h : 'index.html'; } catch { return 'index.html'; } };
export class StageShell {
  constructor(o) {
    this.o = o; this.sound = sound; this.toast = toast;
    this.M = new Set(); this.redo = new Set(); this._lk = false; this.booting = true;
    this.cp = {}; this.mark = null; this.at = null; this.live = null; this.hold = null; this.said = null; this.moving = false; this.onLock = null; this.key = '';
    this.root = $('stage'); window.__stage = this;   // 자동 점검용
    document.body.classList.add('stage');
    const ui = document.createElement('div');
    ui.innerHTML = `
      <header class="st-top">
        <div class="st-brand"><a class="st-round" href="../../${home()}" aria-label="목록으로" title="목록으로">${I.back}</a>
          <h1>${o.title}<small>${o.unit}${window.SimBridge.demo ? ' · 시연' : ''}</small></h1></div>
        <nav class="st-tabs" id="stTabs" aria-label="장면 순서"></nav>
        <div class="st-right">
          <button class="st-count" id="btnMission" aria-haspopup="dialog" aria-expanded="false">미션 <b id="mCount"></b></button>
          <button class="st-round" id="btnPause"></button>
          <button class="st-round" id="btnLite" title="화면 가볍게(느릴 때)" aria-label="화면 가볍게(느릴 때)">${I.lite}</button>
          <button class="st-round" id="btnMute" title="소리 켜기/끄기" aria-label="소리 켜기/끄기"></button>
          <button class="st-round" id="bReset" title="처음부터" aria-label="처음부터" aria-haspopup="dialog" aria-expanded="false">${I.re}</button>
        </div>
      </header>
      <div class="st-say"><button class="st-nav" id="btnPrev" aria-label="이전 미션 보기" title="이전 미션 보기">${I.prev}<span>이전</span></button><div id="todo"></div><div class="st-learn" id="stLearn" role="status" hidden></div><button class="st-nav" id="btnNext" disabled><span>다음</span>${I.next}</button></div>
      <div class="st-pop" id="missionPop" role="dialog" aria-label="미션 목록" hidden><h2>미션 <span id="mpSum"></span></h2><ol id="mpList"></ol></div>
      <div class="st-pop" id="restartPop" role="dialog" aria-label="처음부터 다시" hidden><h2>처음부터 다시</h2>
        <button class="st-opt" id="rsSim">실험만 처음으로<small>미션 기록은 그대로 남아요.</small></button>
        <button class="st-opt" id="rsAll">미션 기록까지 모두 지우기<small>완전히 새로 시작해요.</small></button>
        <button class="st-opt plain" id="rsCancel">취소</button></div>
      <div class="st-modal" id="stModal" hidden><div class="st-card" id="stCard" role="dialog" aria-modal="true"></div></div>`;
    while (ui.firstElementChild) this.root.appendChild(ui.firstElementChild);
    if (APP) this._app();

    $('btnMission').onclick = () => this._pop('missionPop', 'btnMission');
    $('bReset').onclick = () => { if (!this._lk) this._pop('restartPop', 'bReset'); };
    $('rsCancel').onclick = () => { this.closePops(); sound.softLow(); };
    $('btnPrev').onclick = () => { const i = this._prevAt(); if (this._lk || i < 0) return; sound.click(); this.visit(i); };
    $('btnNext').onclick = () => this._next();
    $('mpList').onclick = (e) => { const b = e.target.closest('button[data-i]'); if (!b || this._lk) return; sound.click(); this.closePops(); const i = +b.dataset.i; if (this.M.has(o.missions[i].id)) this.visit(i); else if (this.demo) this.jump(i); else if (this.at) this.leave(); };
    $('rsSim').onclick = () => { if (this._lk) return; this.at = this.live = this.hold = null; this.closePops(); this.closeModal(); sound.reset(); this.redo = new Set(this.M); this._cur = o.current(); o.restart(); this.saveNow(); toast('실험을 처음으로 돌렸어요. 미션 기록은 그대로예요.', 2600); };
    $('rsAll').onclick = () => { if (this._lk) return; this.save.paused = true; this.save.clear(); location.reload(); };
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.st-pop, #btnMission, #bReset')) this.closePops(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closePops(); });
    const mute = () => { $('btnMute').innerHTML = sound.muted ? I.off : I.on; $('btnMute').setAttribute('aria-pressed', String(sound.muted)); };
    $('btnMute').onclick = () => { sound.toggleMute(); mute(); if (!sound.muted) sound.click(); };
    mute();

    // 멈추기 · 화면 가볍게
    const show = () => { const b = $('btnPause'), t = run.paused ? '다시 움직이기' : '잠깐 멈추기'; b.innerHTML = run.paused ? I.play : I.pause; b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', String(run.paused)); $('btnLite').setAttribute('aria-pressed', String(run.lite)); };
    run.on(show); show();
    $('btnPause').onclick = () => { run.pause(!run.paused); sound.click(); if (run.paused) toast('잠깐 멈췄어요. ▶를 누르거나 도구를 잡으면 이어져요', 2600); };
    $('btnLite').onclick = () => { run.light(!run.lite); sound.click(); toast(run.lite ? '화면을 가볍게 했어요. 느릴 때 써요' : '화면을 다시 또렷하게 했어요', 2400); };
    this.root.addEventListener('click', (e) => { const b = e.target.closest('button, input'); if (b && !b.closest('#btnPause, #btnLite, #btnMute, #btnMission, #bReset, #rsCancel, .sg-todo')) run.pause(false); }, true);   // 다른 단추를 누르면 다시 움직임

    window.SimBridge.init(o.unit); this.demo = !!window.SimBridge.demo; this.dcp = {};
    const set = window.SimBridge.setState; window.SimBridge.setState = (s) => { if (!this.at || (s && s.simHints)) set.call(window.SimBridge, s); };   // 되돌아가 있는 동안에는 웹앱에 옛 상태를 보내지 않음
    this.save = new SimSave(o.unit, { version: o.version || 1 });
    window.SimBridge.onLock = () => this._lock();
    new MutationObserver(() => { if (document.documentElement.classList.contains('sim-locked')) this._lock(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  /* 휴대폰 앱: 머리줄을 한 줄로. 탭·소리·화면 가볍게·처음부터는 미션 창 안으로.
     앱이 { type: 'app-quiz', pend: [탭 ID] }로 아직 안 푼 확인 문제가 있는 탭을 알려 주면, 그 탭을 끝낸 뒤 [다음] 대신 [확인 문제]가 뜸. 다 풀면 [다음]으로 바뀜.
     쉼(rest, 2026-12-31): 미션을 해내면 그 장면을 잠그고 [미션 다시 하기]와 [다음]만 받음. 손을 떼고 움직임이 끝난 뒤에 잠금.
     마지막 장면은 [처음으로](실험을 처음부터)와 [메뉴](앱의 지도). 만진 횟수는 { type: 'app-op' }로 앱에 알림(별점) */
  _app() {
    this.pend = null; const p = $('missionPop'), row = document.createElement('div'); row.className = 'st-aprow'; ['btnMute', 'btnLite', 'bReset'].forEach((i, k) => { const b = $(i), l = document.createElement('label'); l.append(b, ['소리', '가볍게', '처음부터'][k]); row.append(l); });
    p.prepend($('stTabs')); p.append(row); document.querySelector('.st-brand a').onclick = (e) => { e.preventDefault(); this.saveNow(); up('app-back'); };
    window.addEventListener('message', (e) => { const d = e.data; if (!d || d.source !== 'science-shell' || d.type !== 'app-quiz') return; this.pend = d.pend; this._bar(); }); setInterval(() => this._tidy(), 220);
    const mn = document.createElement('button'); mn.className = 'st-nav'; mn.id = 'btnMenu'; mn.hidden = true; mn.textContent = '메뉴'; mn.onclick = () => { sound.click(); this.saveNow(); up('app-menu'); }; document.querySelector('.st-say').append(mn);
    let last = 0; const ui = (e) => e.target.closest && e.target.closest('.st-top, .st-say, .st-pop, .st-modal, .sg-bubble');
    const stop = (e) => { if (!(this.rest && this.locked) && !(this.hush && /^(pointerdown|click|keydown)$/.test(e.type)) || ui(e)) return false; e.stopPropagation(); e.preventDefault(); return true; };
    this.down = 0; addEventListener('pointerdown', (e) => { this.down++; if (stop(e)) { if (!this.rest) return; const b = $('btnAgain'); [b, $('btnNext')].forEach((q) => { if (q) { q.classList.remove('nudge'); void q.offsetWidth; q.classList.add('nudge'); } }); toast('다시 해 보려면 [미션 다시 하기]를 눌러요', 2000); return; } if (!ui(e) && !this.locked && performance.now() - last > 300) { last = performance.now(); up('app-op'); } }, true);
    ['pointerup', 'pointercancel'].forEach((k) => addEventListener(k, () => { this.down = Math.max(0, this.down - 1); }, true)); addEventListener('blur', () => { this.down = 0; });
    ['click', 'touchstart', 'wheel', 'input', 'change'].forEach((k) => addEventListener(k, stop, { capture: true, passive: false })); addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !stop(e) && !ui(e) && !this.locked && performance.now() - last > 300) { last = performance.now(); up('app-op'); } }, true);
    setInterval(() => this._rest(), 120);
  }
  /** 지금 탭을 다 해냈고 다시 하는 중도 아님 */
  _full() { const g = this.o.current(); return this.groupDone(g) && !this.o.missions.some((m) => m.tab === g && this.redo.has(m.id)); }
  _rest() {
    const h = this.hold, on = !this.booting && !this.moving && !this._lk && !this.at && !this.modalOpen && !!(h || this._full());
    const ok = on && (this.rest || (!this.down && ((!(this.o.busy && this.o.busy()) && (!h || performance.now() - h.t > 500)) || (h && performance.now() - h.t > 7000)))), was = this.rest; this.rest = ok;
    document.body.classList.toggle('rest', !this.booting && (ok || !!(this.at && this.at.mode !== 'redo'))); if (was !== ok) this.render(); else if (ok && h) this._bar();
  }
  /** 쉬는 동안 [미션 다시 하기]가 가리키는 미션: 막 해낸 것, 없으면 이 탭의 마지막 것 */
  _last() { const ms = this.o.missions, h = this.hold, g = this.o.current(); return h ? ms.findIndex((m) => m.id === h.id) : ms.reduce((k, m, i) => (m.tab === g ? i : k), 0); }
  /** 마지막 장면까지 모두 끝냄 */
  _fin() { const o = this.o; return APP && this.rest && !(this.pend && this.pend.length) && this.M.size === o.missions.length && o.current() === o.groups[o.groups.length - 1].id && this._full() && !(this.hold && this.hold.x && this._learn && this._learn.btn); }
  _again0() { this.redo = new Set(this.M); this.hold = null; this.rest = false; this._cur = this.o.current(); this.o.restart(); this.saveNow(); this.render(); toast('처음 장면부터 다시 해 봐요', 2200); }
  /** 휴대폰 앱: 글자를 키워 서로 겹치거나 화면 밖으로 나간 이름표를 조금 비켜 놓음(CSS translate라서 단원이 정한 transform은 그대로) */
  _tidy() {
    const q = $('stLearn'); q.classList.toggle('lng', q.textContent.length > 125);   // 영어판의 긴 글은 작게
    const W = innerWidth, H = innerHeight, L = []; document.querySelectorAll('#labels > .lb, #note').forEach((e) => { if (e.hidden || !e.offsetParent) return; const o = e._off || (e._off = [0, 0]), r = e.getBoundingClientRect(); if (r.width < 8 || (r.width > W * .8 && e.id !== 'note')) return; L.push({ e, o, x: r.left - o[0], y: r.top - o[1], w: r.width, h: r.height, dx: 0, dy: 0, note: e.id === 'note' }); });
    const hit = (a, b) => [Math.min(a.x + a.dx + a.w, b.x + b.dx + b.w) - Math.max(a.x + a.dx, b.x + b.dx), Math.min(a.y + a.dy + a.h, b.y + b.dy + b.h) - Math.max(a.y + a.dy, b.y + b.dy)];
    const keep = (a) => { if (a.note || a.w > W * .8 || a.x > W || a.x + a.w < 0 || a.y > H || a.y + a.h < 0) return; a.dx += Math.max(0, 6 - a.x - a.dx) - Math.max(0, a.x + a.dx + a.w - W + 6); a.dy += Math.max(0, 86 - a.y - a.dy) - Math.max(0, a.y + a.dy + a.h - H + 5); };
    L.forEach(keep); for (let k = 0; k < 5; k++) { let any = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], [x, y] = hit(a, b); if (x < 3 || y < 3) continue; any = true; const ka = .5, kb = .5;
      if (a.note || b.note) { const q = a.note ? b : a, z = a.note ? a : b; q.dy = z.y - 3 - q.y - q.h; } else if (x + 4 < y) { const s = a.x + a.w / 2 <= b.x + b.w / 2 ? 1 : -1; a.dx -= s * (x + 4) * ka; b.dx += s * (x + 4) * kb; } else { const s = a.y + a.h / 2 <= b.y + b.h / 2 ? 1 : -1; a.dy -= s * (y + 3) * ka; b.dy += s * (y + 3) * kb; } } L.forEach(keep); if (!any) break; }
    L.forEach((a) => { const c = (v) => Math.max(-90, Math.min(90, Math.round(v))), x = c(a.dx), y = c(a.dy); if (Math.abs(x - a.o[0]) < 2 && Math.abs(y - a.o[1]) < 2) return; a.o[0] = x; a.o[1] = y; a.e.style.translate = `${x}px ${y}px`; });
  }
  /** 지금 확인 문제를 풀 차례인가: 'quiz' | '' */
  _due() { if (!APP || !this.pend || !this.pend.length || !this.rest || !this._full() || (this.hold && this.hold.x && ((this._learn && this._learn.btn) || performance.now() - this.hold.t < 1500))) return ''; return this.pend.includes(this.o.current()) || this.M.size === this.o.missions.length ? 'quiz' : ''; }
  /** 휴대폰 앱: 막 해낸 장면을 보여 주는 동안([다음]을 누르기 전)에는 다음 미션의 질문·카드를 아직 꺼내지 않음. 단원의 Q()·PC()가 봄 */
  get hush() { return APP && !this.booting && !this.moving && (this.at ? this.at.mode !== 'redo' : !!(this.rest || this.hold)); }
  /** 제출 잠금이거나, 지난 미션을 보기만 하는 중 */
  get locked() { return this._lk || !!(this.at && (this.at.mode === 'view' || (APP && this.at.mode === 'done'))) || !!(APP && this.rest && !this.moving); }
  _lock() { if (this._lk) return; if (this.at) this.leave(); this.saveNow(); this._lk = true; this._bar(); this.save.paused = true; this.closePops(); if (this.onLock) this.onLock(); }
  _pop(id, btn) {
    const was = $(id).hidden; this.closePops();
    if (was) { $(id).hidden = false; this.render(); $(btn).setAttribute('aria-expanded', 'true'); sound.soft(); } else sound.softLow();
  }
  closePops() { for (const [p, b] of [['missionPop', 'btnMission'], ['restartPop', 'bReset']]) { $(p).hidden = true; $(b).setAttribute('aria-expanded', 'false'); } }

  /* 저장 */
  load() { const d = this.save.load(); const ids = new Set(this.o.missions.map((m) => m.id)); if (d) (d.missions || []).forEach((i) => ids.has(i) && this.M.add(i)); if (d) (d.redo || []).forEach((i) => this.M.has(i) && this.redo.add(i)); if (d && d.cp) { try { const T = d.st, g = (i) => (i >= 0 && T[i] ? { s: T[i], f: null } : null); for (const k in d.cp) if (ids.has(k)) this.cp[k] = { b: g(d.cp[k][0]), a: g(d.cp[k][1]), x: d.cp[k][2] || '' }; this.mark = g(d.mk); } catch (_) { this.cp = {}; } } this.saved = d; return d; }
  /** 지금 장면 {s: 저장해도 되는 것, f: 기기에 남기지 않는 것까지(o.whole, 이번에 연 동안에만)} */
  _state() { return { s: JSON.stringify(this.o.snapshot()), f: this.o.whole ? JSON.stringify(this.o.whole()) : null }; }
  _back(v) { this.o.restore(JSON.parse(v.f || v.s)); }
  /** [모두, 미션마다 간직한 장면을 뺀 것] — 저장 공간이 모자라면 뒤의 것 */
  _snap() {
    const base = { missions: [...this.M], redo: [...this.redo], ...(this.at ? JSON.parse(this.live.s) : this.o.snapshot()) }, st = [], ix = (s) => { if (!s) return -1; const i = st.indexOf(s.s); return i < 0 ? st.push(s.s) - 1 : i; }, cp = {};
    for (const k in this.cp) cp[k] = [ix(this.cp[k].b), ix(this.cp[k].a), this.cp[k].x]; const mk = ix(this.mark); return [{ ...base, st, cp, mk }, base];
  }
  saveSoon() { if (!this._lk && !this.booting) this.save.saveSoon(() => this._snap()); }
  saveNow() { if (!this._lk && !this.booting) this.save.saveNow(() => this._snap()); }

  /* 미션 */
  /** 이미 해낸 장면을 다시 할 때: 완료 기록은 그대로 두고, '지금 할 일'만 처음 것부터 차례로 안내(redo = 다시 할 미션) */
  _redo() {
    const cur = this.o.current(), was = [...this.redo], same = cur === this._cur;
    if (!same) { this._cur = cur; this.o.missions.forEach((m) => { if (this.groupDone(m.tab)) this.redo[m.tab === cur ? 'add' : 'delete'](m.id); }); }
    this.o.missions.forEach((m) => { if (this.redo.has(m.id) && m.ok()) this.redo.delete(m.id); });
    return same ? was.filter((i) => !this.redo.has(i)) : [];
  }
  done(id) { return this.M.has(id); }
  groupDone(id) { return this.o.missions.every((m) => m.tab !== id || this.M.has(m.id)); }
  check() {
    if (this.moving) return; if (this.at) { this._checkAt(); return; }
    const { missions, groups } = this.o, fresh = [];
    const before = groups.filter((g) => this.groupDone(g.id));
    if (!this.locked) missions.forEach((m) => { if (!this.M.has(m.id) && m.ok()) { this.M.add(m.id); fresh.push(m); } });
    const re = this._redo(), cur = this.o.current();
    if (this.late && !this.o.busy()) { const a = this._state(); this.late.forEach((k) => { const c = this.cp[k]; if (c) c.a = a; }); this.late = null; this.mark = a; }
    if (fresh.length && this.o.busy && this.o.busy()) this.late = (this.late || []).concat(fresh.map((m) => m.id));   // 장면이 움직이는 중이면 멈춘 뒤의 모습을 간직함
    if (fresh.length) { const a = this._state(); fresh.forEach((m) => { this.cp[m.id] = { b: this.mark || a, a, x: '' }; }); this.mark = a; } else if (cur !== this._mt || !this.mark) this.mark = this._mt === undefined && this.mark ? this.mark : this._state();
    this._mt = cur;
    if (!this.booting && (fresh.length || re.length)) this._hold(fresh.length ? fresh[fresh.length - 1].id : re[re.length - 1]);
    const extra = { ...(this.o.extra ? this.o.extra() : {}), bigMissions: groups.map((g, i) => '①②③④⑤⑥⑦⑧'[i] + (this.groupDone(g.id) ? '✓' : '○')).join(' ') };
    const key = [...this.M].join() + JSON.stringify(extra);
    if (key !== this.key && !this.locked) {
      this.key = key;
      const steps = {}, labels = {};
      missions.forEach((m) => { steps[m.id] = this.M.has(m.id); labels[m.id] = m.label; });
      window.SimBridge.progress(steps, labels, extra);
    }
    if (fresh.length && !this.booting) {
      const big = groups.find((g) => this.groupDone(g.id) && !before.includes(g));
      if (this.M.size === missions.length) { toast('🎉 모든 미션을 끝냈어요!', 3600); sound.bell(); }
      else if (big) { toast(`🏅 대미션 완료: ${big.name}`, 2800); sound.bell(); }
      else { toast(`✓ ${fresh[fresh.length - 1].label} 완료 (${this.M.size}/${missions.length})`, 2400); sound.chime(); }
      const c = $('btnMission'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
      this.saveNow();
    } else this.saveSoon();
    this.render();
  }
  render() {
    const { missions, groups } = this.o, cur = this.o.current(), n = this.M.size, N = missions.length;
    $('mCount').textContent = `${n}/${N}`; $('mpSum').textContent = `${n}/${N}`;
    const tk = groups.map((g) => [g.id === cur, this.o.open(g.id), this.groupDone(g.id)]).join();
    if (tk !== this._tk) {
      this._tk = tk;
      $('stTabs').innerHTML = groups.map((g) => `<button class="st-tab${this.groupDone(g.id) ? ' done' : ''}" data-g="${g.id}"${g.id === cur ? ' aria-current="step"' : ''}${this.demo || this.o.open(g.id) ? '' : ' disabled title="앞 장면을 끝내면 열려요"'}>${g.tab}</button>`).join('');
      $('stTabs').querySelectorAll('button').forEach((b) => { b.onclick = () => { if (this._lk) return; sound.click(); this.closeModal(); const g = b.dataset.g; this.hold = null; if (this.demo && !this.o.open(g)) { this.jump(this.o.missions.findIndex((m) => m.tab === g)); return; } if (this.at) { this.leave(); if (g === this.o.current()) return; } this.o.go(g); this._bar(); }; });
    }
    const next = this.guide ? this.guide.next() : null;
    if (!$('missionPop').hidden || !this._ml) {
      this._ml = true;
      $('mpList').innerHTML = groups.map((g) => { const ms = missions.filter((m) => m.tab === g.id), k = ms.filter((m) => this.M.has(m.id)).length, d = k === ms.length;
        return `<li class="st-mg${d ? ' done' : ''}"><div><span>${g.tab}</span><span>${d ? '🏅 완료!' : k + '/' + ms.length}</span></div><ol>` +
          ms.map((m) => { const i = missions.indexOf(m), d1 = this.M.has(m.id), here = this.at ? this.at.i === i : next && next.id === m.id, can = !this._lk && (d1 || this.demo || (this.at && !d1 && missions.findIndex((q) => !this.M.has(q.id)) === i)), t = `<i>${d1 ? '✓' : '○'}</i><span>${m.text}</span>`; return `<li class="${d1 ? 'done' : ''}${here ? ' next' : ''}">${can ? `<button data-i="${i}" title="${d1 || this.demo ? '이 미션으로 가기' : '하던 미션으로 돌아가기'}">${t}</button>` : t}</li>`; }).join('') + '</ol></li>'; }).join('');
    }
    if (this.guide) this.guide.refresh();
    this._bar();
  }

  /** 복원이 끝난 뒤 한 번 */
  start() {
    // 배운 점 문장이 떠 있으면 다음 장면의 힌트 대신 [다음] 단추를 가리키고, 지켜보는 동안에는 힌트를 띄우지 않음
    const next = () => this.guide.next(), btn = () => (this.at ? (this._mid() ? '다음' : '') : this._held() ? '다음' : this._learn && this._learn.btn);
    this.guide = new SimGuide({
      mount: '#todo', isDone: (id) => (this.at ? this.at.mode !== 'redo' || this.o.missions[this.at.i].id !== id : this.M.has(id) && !this.redo.has(id)), focus: () => this.o.current(),
      missions: this.o.missions.map((m) => ({ ...m, hint: () => (btn() ? { target: '#btnNext', action: 'click', text: `<b>${btn()}</b> 단추를 눌러요` } : typeof m.hint === 'function' ? m.hint() : m.hint) })),
      currentTab: () => (btn() && next() ? next().tab : this.o.current()), tabButton: (t) => $('stTabs').querySelector(`[data-g="${t}"]`), tabName: (t) => this.o.groups.find((g) => g.id === t).tab,
      sound: { hint: () => sound.sparkle() }, locked: () => this.locked || !!(this.at && this.at.mode === 'done') || !!(!this._held() && this._learn && !this._learn.btn),
      onShow: () => { if (!this.locked) window.SimBridge.setState({ simHints: { ...this.guide.count } }); },
    });
    this.booting = false; this.check(); this.saveNow(); if (this.demo) this._demo();
    if (APP) { const k = this.o.missions.findIndex((m) => m.id === new URLSearchParams(location.search).get('m')); up('app-ready', { map: Object.fromEntries(this.o.missions.map((m) => [m.id, m.tab])) }); if (k >= 0 && this.M.has(this.o.missions[k].id)) this.visit(k); }
    if (this.saved) { const t = new Date(this.saved.savedAt || Date.now()); setTimeout(() => toast(`저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분)`, 3000), 400); }
  }

  /* 말하기 */
  learn(html, btn, fn, btn2, fn2) {   // btn: 오른쪽 [다음] 자리에 쓸 말, btn2: 글 옆에 놓는 둘째 단추(선택)
    this._learn = html ? { html, btn: btn || '', fn, btn2, fn2 } : null; this._bar();
  }

  /* 미션을 막 해냈을 때: 그때 뜬 설명을 [다음]을 누르거나 다른 도구를 쓸 때까지 할 일 자리에 둠 */
  _hold(id) {
    const s = this.said, x = s && performance.now() - s.t < 250 ? s.html : ''; this.said = null;
    this.hold = { id, x, t: performance.now() }; if (x && this.cp[id]) this.cp[id].x = x; this._bar();
    const h = this.hold; if (!APP) setTimeout(() => { if (this.hold === h && !h.x) { this.hold = null; this.render(); } }, 2600);   // 남길 설명이 없으면 저절로 다음 할 일로
  }
  _mid() { const t = this.at, L = this._learn; return !!(t && t.mode === 'redo' && L && L.btn && !this.o.missions[t.i].ok()); }   // 다시 하는 중에 [다음]으로 거쳐 가는 장면
  _held() { const h = this.hold; return h && (h.x || !(this._learn && this._learn.btn)) ? h : null; }
  /** 도구를 새로 잡음(StageKit): 설명을 읽을 틈이 지났으면 다음 할 일로 */
  used(now) { this.said = null; if (APP) return; const h = this.hold; if (h) h.shut = true; /* 새 손동작 뒤에 나오는 말은 앞 미션의 설명이 아님 */ if (h && (now || performance.now() - h.t > 1500)) { this.hold = null; this.render(); } }

  /* 미션 오가기 */
  _pos() {
    const ms = this.o.missions, at = (id) => ms.findIndex((m) => m.id === id); if (this.at) return this.at.i; if (this.hold) return at(this.hold.id);
    const cur = this.o.current(), n = this.guide && this.guide.next(); if (this._learn && this._learn.btn && this.groupDone(cur)) return ms.reduce((k, m, i) => (m.tab === cur ? i : k), 0);
    return n ? at(n.id) : ms.length;
  }
  _prevAt() { for (let i = this._pos() - 1; i >= 0; i--) if (this.M.has(this.o.missions[i].id)) return i; return -1; }
  /** 장면을 되살리는 동안에는 미션 판정·저장을 쉼 */
  _put(f) { this.moving = true; this.hold = this.said = null; this._learn = null; this.closePops(); this.closeModal(); run.pause(false); try { f(); } catch (e) { console.error('장면 되살리기 실패', e); } this.moving = false; }
  _tab(t) { if (this.o.tabStart) this.o.tabStart(t); else this.o.restore({ sc: { g: t } }); }
  _begin(at) { if (!this.at) this.live = this._state(); this.at = at; }
  /** i번째 미션을 해냈을 때의 장면 보기. 간직한 장면이 없는 예전 기록이면 그 탭을 처음부터 다시 함 */
  visit(i) {
    if (this._lk) return; const ms = this.o.missions, c = this.cp[ms[i].id];
    if (!c || !c.a) { this._begin({ i: ms.findIndex((m) => m.tab === ms[i].tab), mode: 'redo' }); this._put(() => this._tab(ms[i].tab)); this._arm(); toast('이 장면을 처음부터 다시 해 봐요', 2400); return; }
    this._begin({ i, mode: 'view' }); this._put(() => this._back(c.a)); this.render();
  }
  /** 보고 있는 미션을 시작할 때의 장면으로 돌려 다시 함 */
  again() {
    if (this._lk || !(this.at || this.rest)) return; const i = this.at ? this.at.i : this._last(); if (!this.at) { this._begin({ i, mode: 'redo' }); this.rest = false; } const m = this.o.missions[i], c = this.cp[m.id]; this.at = { i, mode: 'redo' };
    this._put(() => (c && c.b ? this._back(c.b) : this._tab(m.tab))); if (this.guide) this.guide.cur = null; this._arm();
  }
  _arm() { const m = this.o.missions[this.at.i]; this.at.b = this._state(); this.at.ready = !m.ok(); this.render(); }
  /** 하던 장면으로 돌아옴 */
  leave() { const v = this.live; this._put(() => { this.at = this.live = null; this._back(v); }); this._cur = this._mt = this.o.current(); this.check(); }
  _checkAt() {
    const t = this.at, m = this.o.missions[t.i]; if (t.mode !== 'redo') return this.render(); const ok = m.ok(); if (!ok) t.ready = true;
    if (ok && t.ready) {
      const a = this._state(), s = this.said, c = this.cp[m.id] || (this.cp[m.id] = { b: t.b, a, x: '' }); if (s && performance.now() - s.t < 250) t.x = s.html; if (t.x && !c.x) c.x = t.x; t.mode = 'done'; t.t = performance.now();
      sound.chime(); toast(`✓ ${m.label} 다시 해냈어요`, 2200); this.saveSoon();
    }
    this.render();
  }
  /* 교사용 시연(?demo=1): 미션을 풀지 않아도 [다음]·탭·미션 목록으로 어느 미션이든 갈 수 있음.
     demo.json = 미션마다 시작할 때·해냈을 때의 장면(tools/record-demo.mjs로 만듦). 없으면 그 탭을 처음부터 보여 줌 */
  async _demo() {
    toast('시연 모드예요. 미션을 풀지 않아도 [다음]으로 넘어갈 수 있어요', 3600);
    try { const d = await (await fetch('demo.json')).json(), g = (i) => (i >= 0 ? { s: d.st[i], f: null } : null); if (d.v === this.save.version) for (const k in d.cp) this.dcp[k] = { b: g(d.cp[k][0]), a: g(d.cp[k][1]), x: d.cp[k][2] || '' }; } catch (_) { /* 기록이 없으면 탭의 처음부터 */ }
  }
  /** k번째 미션을 시작하는 장면으로: 그 앞의 못 끝낸 미션은 해낸 것으로 치고 넘어감(k = 미션 수면 모두 끝낸 장면) */
  jump(k) {
    if (this._lk || !this.demo) return; const ms = this.o.missions, q = ms[k], now = this.at ? this.live : this._state(), d = q && this.dcp[q.id], z = ms[ms.length - 1], e = this.dcp[z.id];
    ms.slice(0, k).forEach((m) => { if (!this.M.has(m.id)) { this.M.add(m.id); const c = this.dcp[m.id]; if (c) this.cp[m.id] = { ...c }; } });
    this.redo.clear(); this.late = null;
    this._put(() => { this.at = this.live = null; if (q) { if (d && d.b) this._back(d.b); if (!d || !d.b || this.o.current() !== q.tab) this._tab(q.tab); } else this._back(e && e.a ? e.a : now); });
    this._cur = this._mt = this.o.current(); this.mark = this._state(); if (this.guide) this.guide.cur = null; this.check(); if (!q) toast('마지막 미션이에요', 2400);
  }
  /** 시연 때 [다음]이 갈 미션 번호. 다른 까닭으로 이미 켜져 있거나 더 갈 곳이 없으면 -1 */
  _skipTo() { const ms = this.o.missions; if (!this.demo || this.booting || this.at || this._lk || this.M.size === ms.length) return -1; const i = this._pos(); for (let k = i + 1; k < ms.length; k++) if (!this.M.has(ms[k].id)) return k; return ms.length; }
  _next() {
    if (this._lk) return; sound.click(); const ms = this.o.missions, t = this.at, L = this._learn, due = this._due();
    if (due) { const g = this.o.current(); up('app-quiz', { g: this.M.size < ms.length && this.pend.includes(g) ? g : '' });   // '' = 남은 문제 모두(다 끝낸 뒤)
      return; } if (this._fin()) { this._again0(); return; }
    if (APP && this.rest && !(L && L.btn) && this._full()) { const G = this.o.groups, k = G.findIndex((g) => g.id === this.o.current()) + 1; this.hold = null; this.rest = false; if (k && k < G.length) this.o.go(G[k].id); else { const q = G.find((g) => !this.groupDone(g.id)); if (q) this.o.go(q.id); } this.render(); return; }
    this.rest = false;
    if (this._mid()) { L.fn(); this._bar(); }   // 다시 하는 도중에 거치는 장면
    else if (t) { const k = t.i + 1, q = ms[k]; if (!q || !this.M.has(q.id)) this.leave(); else if (this.cp[q.id] && this.cp[q.id].a) this.visit(k); else if (t.mode === 'done' && q.tab === ms[t.i].tab) { this.at = { i: k, mode: 'redo' }; this._arm(); } else this.visit(k); }
    else if (this._held()) { const id = this.hold.id; this.hold = null; if (APP) { this.clearBubbles(); if (this.o.onNext) this.o.onNext(id); } this.render(); }
    else if (this._learn && this._learn.btn) { this.hold = null; this._learn.fn(); this._bar(); }
    else { const k = this._skipTo(); if (k >= 0) this.jump(k); }
  }
  /** 할 일 자리: 지난 미션 보기 > 막 해낸 설명 > 배운 점 > 할 일 */
  _bar() {
    if (this.moving) return; const t = this.at, L = this._learn, h = !t && this._held(), m = t && this.o.missions[t.i], past = t && t.mode !== 'redo'; let html = '', say = '다음', on = false, nb = true;
    if (past) { html = `${LK}<span>✓ ${(L && L.btn && L.html) || t.x || (this.cp[m.id] && this.cp[m.id].x) || m.text}</span><button class="st-next" id="btnAgain">미션 다시 하기</button>`; on = true; nb = false; }
    else if (h) { html = `<span>✓ ${h.x || '해냈어요!'}</span>`; on = true; }
    else if (L && !(t && L.btn && m && m.ok())) { html = `<span>${L.html}</span>` + (L.btn2 ? `<button class="st-next" id="btnNext2">${L.btn2}</button>` : ''); on = !!L.btn; say = L.btn || say; nb = !L.btn2; }
    if (APP && this.rest && !t) { on = true; nb = false; html = `${LK}<span>✓ ${(h && h.x) || (L && L.html) || '해냈어요!'}</span>${L && L.btn2 && !(h && h.x) ? `<button class="st-next" id="btnNext2">${L.btn2}</button>` : ''}<button class="st-next" id="btnAgain">미션 다시 하기</button>`; }
    if (t && t.mode === 'redo' && !on) on = true;   // 이미 해낸 미션이라 그냥 지나갈 수도 있음
    if (!on && this._skipTo() >= 0) on = true;   // 교사용 시연: 풀지 않고 넘어가기
    if (APP && h && !this.rest && !t) on = false;   // 움직임이 끝나 잠길 때까지 잠깐 기다림
    const due = this._due(), fin = this._fin(); if (due) { on = true; say = '확인 문제'; } else if (fin) { on = true; say = '처음으로'; } if (APP) { $('btnMenu').hidden = !fin; document.body.classList.toggle('fin', fin); }
    const p = $('btnPrev'), n = $('btnNext'), e = $('stLearn'), i = this.booting ? -1 : this._prevAt(); p.disabled = this._lk || i < 0; n.disabled = this._lk || !on; if (APP) n.dataset.quiz = due ? '1' : ''; n.title = n.disabled ? '미션을 해내면 눌러요' : ''; const w = n.querySelector('span'); if (w.textContent !== say) w.textContent = say;
    if (html !== this._bh) {
      this._bh = html; const g = this.guide; if (g) { const q = g.next(); if (q) g.autoShown.delete(q.id); g.t0 = performance.now(); g.hide(); }
      e.innerHTML = html; e.hidden = !html; $('todo').hidden = !!html; e.classList.toggle('nobtn', nb); e.classList.toggle('past', !!(past || h));
      if ($('btnAgain')) $('btnAgain').onclick = () => { sound.click(); this.again(); };
      if ($('btnNext2')) $('btnNext2').onclick = () => { if (this._lk || (this.locked && !this.rest)) return; this.rest = false; this.hold = null; sound.click(); this._learn.fn2(); };
    }
    document.body.style.setProperty('--st-below', Math.round(e.parentElement.getBoundingClientRect().bottom + 12) + 'px');
  }
  /** 말풍선 글을 막 해낸 미션의 설명으로 간직함 */
  _said(html) {
    const now = performance.now(), x = html.replace(/<br\s*\/?>/g, ' '), t = this.at, h = this.hold; this.said = { html: x, t: now };
    if (h && !h.x && !h.shut && now - h.t < 2500) { h.x = x; if (this.cp[h.id] && !this.cp[h.id].x) this.cp[h.id].x = x; this._bar(); this.saveSoon(); }
    else if (t && t.mode === 'done' && !t.x && now - t.t < 2500) { t.x = x; this._bar(); }
  }
  bubble(x, y, html, ms = 1600) {
    if (!this.moving) this._said(html);
    const b = document.createElement('div'); b.className = 'st-bubble'; b.innerHTML = html; this.root.appendChild(b);
    const w = b.offsetWidth / 2 + 10; b.style.left = Math.max(w, Math.min(innerWidth - w, x)) + 'px'; b.style.top = Math.max(APP ? 130 : 190, y) + 'px';
    setTimeout(() => { b.style.opacity = 0; setTimeout(() => b.remove(), 300); }, ms);
    return b;
  }
  clearBubbles() { this.root.querySelectorAll('.st-bubble').forEach((b) => b.remove()); }
  modal(html) { $('stCard').innerHTML = html; $('stModal').hidden = false; }
  closeModal() { $('stModal').hidden = true; }
  get modalOpen() { return !$('stModal').hidden; }
}
export { sound, toast };
