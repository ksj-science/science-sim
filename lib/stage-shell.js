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
//   shell.locked, shell.done(id), shell.onLock = fn
import { SimGuide } from './sim-guide.js';
import { SimSave } from './sim-save.js';
import { sound } from './sound.js';
import { run } from './stage-run.js';
import { toast } from './utils.js';

const I = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>',
  on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M20 6q4 6 0 12"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5.5" y="4.5" width="4.6" height="15" rx="1.4"/><rect x="13.9" y="4.5" width="4.6" height="15" rx="1.4"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
  lite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 18a9 9 0 1 1 14.8 0M12 14l4.2-5"/><circle cx="12" cy="14" r="1.4" fill="currentColor"/></svg>',
  re: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/></svg>',
};
const $ = (id) => document.getElementById(id);

export class StageShell {
  constructor(o) {
    this.o = o; this.sound = sound; this.toast = toast;
    this.M = new Set(); this.redo = new Set(); this.locked = false; this.booting = true; this.onLock = null; this.key = '';
    this.root = $('stage');
    document.body.classList.add('stage');
    const ui = document.createElement('div');
    ui.innerHTML = `
      <header class="st-top">
        <div class="st-brand"><a class="st-round" href="../../index.html" aria-label="목록으로" title="목록으로">${I.back}</a>
          <h1>${o.title}<small>${o.unit}</small></h1></div>
        <nav class="st-tabs" id="stTabs" aria-label="장면 순서"></nav>
        <div class="st-right">
          <button class="st-count" id="btnMission" aria-haspopup="dialog" aria-expanded="false">미션 <b id="mCount"></b></button>
          <button class="st-round" id="btnPause"></button>
          <button class="st-round" id="btnLite" title="화면 가볍게(느릴 때)" aria-label="화면 가볍게(느릴 때)">${I.lite}</button>
          <button class="st-round" id="btnMute" title="소리 켜기/끄기" aria-label="소리 켜기/끄기"></button>
          <button class="st-round" id="bReset" title="처음부터" aria-label="처음부터" aria-haspopup="dialog" aria-expanded="false">${I.re}</button>
        </div>
      </header>
      <div class="st-say"><div id="todo"></div><div class="st-learn" id="stLearn" role="status" hidden></div></div>
      <div class="st-pop" id="missionPop" role="dialog" aria-label="미션 목록" hidden><h2>미션 <span id="mpSum"></span></h2><ol id="mpList"></ol></div>
      <div class="st-pop" id="restartPop" role="dialog" aria-label="처음부터 다시" hidden><h2>처음부터 다시</h2>
        <button class="st-opt" id="rsSim">실험만 처음으로<small>미션 기록은 그대로 남아요.</small></button>
        <button class="st-opt" id="rsAll">미션 기록까지 모두 지우기<small>완전히 새로 시작해요.</small></button>
        <button class="st-opt plain" id="rsCancel">취소</button></div>
      <div class="st-modal" id="stModal" hidden><div class="st-card" id="stCard" role="dialog" aria-modal="true"></div></div>`;
    while (ui.firstElementChild) this.root.appendChild(ui.firstElementChild);

    $('btnMission').onclick = () => this._pop('missionPop', 'btnMission');
    $('bReset').onclick = () => { if (!this.locked) this._pop('restartPop', 'bReset'); };
    $('rsCancel').onclick = () => { this.closePops(); sound.softLow(); };
    $('rsSim').onclick = () => { if (this.locked) return; this.closePops(); this.closeModal(); sound.reset(); this.redo = new Set(this.M); this._cur = o.current(); o.restart(); this.saveNow(); toast('실험을 처음으로 돌렸어요. 미션 기록은 그대로예요.', 2600); };
    $('rsAll').onclick = () => { if (this.locked) return; this.save.paused = true; this.save.clear(); location.reload(); };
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

    window.SimBridge.init(o.unit);
    this.save = new SimSave(o.unit, { version: o.version || 1 });
    window.SimBridge.onLock = () => this._lock();
    new MutationObserver(() => { if (document.documentElement.classList.contains('sim-locked')) this._lock(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  _lock() { if (this.locked) return; this.saveNow(); this.locked = true; this.save.paused = true; this.closePops(); if (this.onLock) this.onLock(); }
  _pop(id, btn) {
    const was = $(id).hidden; this.closePops();
    if (was) { $(id).hidden = false; this.render(); $(btn).setAttribute('aria-expanded', 'true'); sound.soft(); } else sound.softLow();
  }
  closePops() { for (const [p, b] of [['missionPop', 'btnMission'], ['restartPop', 'bReset']]) { $(p).hidden = true; $(b).setAttribute('aria-expanded', 'false'); } }

  /* 저장 */
  load() { const d = this.save.load(); const ids = new Set(this.o.missions.map((m) => m.id)); if (d) (d.missions || []).forEach((i) => ids.has(i) && this.M.add(i)); if (d) (d.redo || []).forEach((i) => this.M.has(i) && this.redo.add(i)); this.saved = d; return d; }
  _snap() { return { missions: [...this.M], redo: [...this.redo], ...this.o.snapshot() }; }
  saveSoon() { if (!this.locked && !this.booting) this.save.saveSoon(() => this._snap()); }
  saveNow() { if (!this.locked && !this.booting) this.save.saveNow(() => this._snap()); }

  /* 미션 */
  /** 이미 해낸 장면을 다시 할 때: 완료 기록은 그대로 두고, '지금 할 일'만 처음 것부터 차례로 안내(redo = 다시 할 미션) */
  _redo() {
    const cur = this.o.current();
    if (cur !== this._cur) { this._cur = cur; this.o.missions.forEach((m) => { if (this.groupDone(m.tab)) this.redo[m.tab === cur ? 'add' : 'delete'](m.id); }); }
    this.o.missions.forEach((m) => { if (this.redo.has(m.id) && m.ok()) this.redo.delete(m.id); });
  }
  done(id) { return this.M.has(id); }
  groupDone(id) { return this.o.missions.every((m) => m.tab !== id || this.M.has(m.id)); }
  check() {
    const { missions, groups } = this.o, fresh = [];
    const before = groups.filter((g) => this.groupDone(g.id));
    if (!this.locked) missions.forEach((m) => { if (!this.M.has(m.id) && m.ok()) { this.M.add(m.id); fresh.push(m); } });
    this._redo();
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
      $('stTabs').innerHTML = groups.map((g) => `<button class="st-tab${this.groupDone(g.id) ? ' done' : ''}" data-g="${g.id}"${g.id === cur ? ' aria-current="step"' : ''}${this.o.open(g.id) ? '' : ' disabled title="앞 장면을 끝내면 열려요"'}>${g.tab}</button>`).join('');
      $('stTabs').querySelectorAll('button').forEach((b) => { b.onclick = () => { if (this.locked) return; sound.click(); this.closeModal(); this.o.go(b.dataset.g); }; });
    }
    const next = this.guide ? this.guide.next() : null;
    if (!$('missionPop').hidden || !this._ml) {
      this._ml = true;
      $('mpList').innerHTML = groups.map((g) => { const ms = missions.filter((m) => m.tab === g.id), k = ms.filter((m) => this.M.has(m.id)).length, d = k === ms.length;
        return `<li class="st-mg${d ? ' done' : ''}"><div><span>${g.tab}</span><span>${d ? '🏅 완료!' : k + '/' + ms.length}</span></div><ol>` +
          ms.map((m) => `<li class="${this.M.has(m.id) ? 'done' : next && next.id === m.id ? 'next' : ''}"><i>${this.M.has(m.id) ? '✓' : '○'}</i><span>${m.text}</span></li>`).join('') + '</ol></li>'; }).join('');
    }
    if (this.guide) this.guide.refresh();
  }

  /** 복원이 끝난 뒤 한 번 */
  start() {
    // 배운 점 문장이 떠 있으면 다음 장면의 힌트 대신 [다음] 단추를 가리키고, 지켜보는 동안에는 힌트를 띄우지 않음
    const next = () => this.guide.next(), btn = () => this._learn && this._learn.btn;
    this.guide = new SimGuide({
      mount: '#todo', isDone: (id) => this.M.has(id) && !this.redo.has(id), focus: () => this.o.current(),
      missions: this.o.missions.map((m) => ({ ...m, hint: () => (btn() ? { target: '#btnNext', action: 'click', text: `<b>${btn()}</b> 단추를 눌러요` } : typeof m.hint === 'function' ? m.hint() : m.hint) })),
      currentTab: () => (btn() && next() ? next().tab : this.o.current()), tabButton: (t) => $('stTabs').querySelector(`[data-g="${t}"]`), tabName: (t) => this.o.groups.find((g) => g.id === t).tab,
      sound: { hint: () => sound.sparkle() }, locked: () => this.locked || !!(this._learn && !this._learn.btn),
      onShow: () => { if (!this.locked) window.SimBridge.setState({ simHints: { ...this.guide.count } }); },
    });
    this.booting = false; this.check(); this.saveNow();
    if (this.saved) { const t = new Date(this.saved.savedAt || Date.now()); setTimeout(() => toast(`저장된 기록을 불러왔어요(${t.getHours()}시 ${t.getMinutes()}분)`, 3000), 400); }
  }

  /* 말하기 */
  learn(html, btn, fn, btn2, fn2) {   // btn2: 왼쪽에 놓는 둘째 단추(선택)
    const g = this.guide, was = this._learn; this._learn = html ? { btn: btn || '' } : null;
    if (g && (was || html)) { const n = g.next(); if (n) g.autoShown.delete(n.id); g.t0 = performance.now(); g.hide(); }
    const e = $('stLearn'); e.hidden = !html; $('todo').hidden = !!html;
    if (!html) { e.innerHTML = ''; return; }
    e.classList.toggle('nobtn', !btn);
    e.innerHTML = `<span>${html}</span>` + (btn2 ? `<button class="st-next" id="btnNext2">${btn2}</button>` : '') + (btn ? `<button class="st-next" id="btnNext">${btn}</button>` : '');
    if (btn) $('btnNext').onclick = () => { if (this.locked) return; sound.click(); fn(); };
    if (btn2) $('btnNext2').onclick = () => { if (this.locked) return; sound.click(); fn2(); };
  }
  bubble(x, y, html, ms = 1600) {
    const b = document.createElement('div'); b.className = 'st-bubble'; b.innerHTML = html; this.root.appendChild(b);
    const w = b.offsetWidth / 2 + 10; b.style.left = Math.max(w, Math.min(innerWidth - w, x)) + 'px'; b.style.top = Math.max(190, y) + 'px';
    setTimeout(() => { b.style.opacity = 0; setTimeout(() => b.remove(), 300); }, ms);
    return b;
  }
  clearBubbles() { this.root.querySelectorAll('.st-bubble').forEach((b) => b.remove()); }
  modal(html) { $('stCard').innerHTML = html; $('stModal').hidden = false; }
  closeModal() { $('stModal').hidden = true; }
  get modalOpen() { return !$('stModal').hidden; }
}
export { sound, toast };
