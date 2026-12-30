// SimGuide — "지금 할 일" 한 줄 안내 + 교사가 켜는 힌트(게임 튜토리얼처럼 강조·손가락 움직임)
//
// 1) 지금 할 일 한 줄: 미션 버튼을 누르지 않아도 다음 미션 문장이 화면 위 띠에 늘 보입니다.
// 2) 힌트: 수업용 웹앱 결과 대시보드에서 교사가 단원별로 켜고 끕니다(SimBridge 'hint-config').
//    대기 시간 delay초 — 작은 미션이 시작된 뒤 delay초 동안 못 끝내면 힌트가 저절로 나옵니다(0이면 바로).
//    그 전에는 [💡 n초] 단추가 잠겨 있고, 시간이 지나면 [💡 힌트]로 언제든 다시 볼 수 있습니다.
// 3) 힌트 모양: 눌러야 할 곳만 밝게 남기고 나머지를 어둡게(스포트라이트) + 반짝이는 테두리 +
//    손가락(👆)이 누르기·끌기·밀기 동작을 반복해서 보여 줌 + 짧은 말풍선.
//
// 사용법(시뮬레이터 main.js) — lib/sim-guide.js의 SimGuide를 가져와서:
//   const guide = new SimGuide({
//     mount: '#todo',                         // 한 줄 안내를 넣을 빈 요소(위 띠·단계 목록 옆 등)
//     missions: MISSIONS,                     // [{ id, text, tab?, hint? }] — 미션 목록과 같은 배열
//     isDone: id => MDONE.has(id),
//     prefix: m => TABNUM[m.tab] || '',       // (선택) 문장 앞 표시(대미션 번호 등)
//     currentTab: () => app.tab,              // (선택) 탭이 여럿일 때 — 지금 탭에 남은 미션을 먼저 보여 줌
//     focus: () => curGroup,                  // (선택) 탭은 아니지만 학생이 고른 묶음(반응·실험 대상 등)이 있을 때 그 묶음의 남은 미션을 먼저
//     tabButton: tab => document.querySelector(`.tab[data-tab="${tab}"]`),
//     tabName: tab => GROUPS.find(g => g.tab === tab).name,
//     sound: { hint: () => sfx.hint() },      // (선택) 힌트가 나올 때 소리
//     locked: () => app.locked,
//     onShow: (m, count) => {},               // (선택) 힌트를 볼 때마다(교사 기록용 setState 등)
//     restMs: 800,                            // (선택) 다음 미션으로 바뀐 뒤 힌트가 저절로 뜨기 전 쉬는 시간(ms, 기본 0.8초)
//   });
//   guide.refresh();   // 미션 완료·탭 바꿈·조작 뒤마다 부름(가벼움) — renderMissions() 안에서 부르면 됨
//
// 미션의 hint (객체 또는 그때 상태에 맞는 객체를 돌려주는 함수, null이면 문장만 보여 줌)
//   { target: '#btnCross' | Element | () => Element,   // 강조할 곳
//     at: [0.3, 0.5] | point: () => ({ x, y }),         // (선택) target 안 한 점(비율) 또는 화면 좌표 — 캔버스 속 물체
//     action: 'click' | 'drag' | 'slide' | 'type' | 'look',  // 손가락 동작(look=손가락 없이 보기만)
//     to: '#slot' | Element | () => Element, toAt: [x, y] | toPoint: () => ({ x, y }),  // drag 도착점
//     text: '붓을 끌어 오른쪽 꽃의 암술에 놓아요',       // 말풍선(없으면 미션 문장)
//     bubble: 'above' }                                  // (선택) 말풍선을 강조한 곳 위쪽에(아래 설명을 가리지 않게)
//   - 미션의 탭이 지금 탭과 다르면 자동으로 그 탭 단추를 먼저 가리킵니다.
//   - target이 안 보이면(숨김·크기 0) 한 줄 안내 옆에 말풍선만 띄웁니다.
//   - 힌트가 떠 있는 동안에도 아래 화면을 그대로 조작할 수 있습니다(가리지 않음). 아무 곳이나 누르면 사라짐.
//
// 웹앱 밖에서 시험: 주소 끝에 ?hint=0 (바로) / ?hint=20 (20초 뒤)

const CSS = `
.sg-todo{display:flex;align-items:center;gap:8px;min-width:0;min-height:36px;padding:3px 6px 3px 12px;border-radius:999px;
  background:#fff8e1;border:1px solid #f3d48a;color:#4a3500;font-size:14px;line-height:1.25}
.sg-todo .sg-k{flex:none;font-weight:800;color:#a15c00;white-space:nowrap}
.sg-todo .sg-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.sg-todo.sg-flash{animation:sgFlash .9s ease}
.sg-todo.sg-all{background:#e8f7ee;border-color:#9fd7b5;color:#14532d}
.sg-todo.sg-all .sg-k{color:#1a8f5a}
@keyframes sgFlash{0%{box-shadow:0 0 0 0 rgba(245,166,35,.7)}100%{box-shadow:0 0 0 12px rgba(245,166,35,0)}}
.sg-hbtn{flex:none;min-height:32px;padding:3px 12px;border-radius:999px;border:1px solid #f0b429;background:#ffd666;color:#5a3d00;
  font:inherit;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap}
.sg-hbtn[disabled]{background:#fff;border-color:#e6d3a3;color:#9a8550;opacity:1;cursor:default}
.sg-hbtn.sg-ready{animation:sgPulse 1.6s ease-in-out infinite}
@keyframes sgPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.sg-layer{position:fixed;inset:0;z-index:9000;pointer-events:none}
.sg-layer svg{position:absolute;inset:0;width:100%;height:100%}
.sg-ring{position:fixed;border:3px solid #ffc53d;border-radius:14px;box-shadow:0 0 0 4px rgba(255,197,61,.35),0 0 18px rgba(255,197,61,.8);
  animation:sgRing 1.2s ease-in-out infinite;pointer-events:none}
@keyframes sgRing{0%,100%{opacity:1}50%{opacity:.45}}
.sg-finger{position:fixed;left:0;top:0;font-size:42px;line-height:1;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35));
  will-change:transform}
.sg-bubble{position:fixed;max-width:300px;padding:10px 12px 10px 14px;border-radius:14px;background:#1f2937;color:#fff;font-size:14px;
  line-height:1.4;box-shadow:0 8px 24px rgba(0,0,0,.3);pointer-events:auto;display:flex;gap:10px;align-items:flex-start}
.sg-bubble .sg-bt{word-break:keep-all;overflow-wrap:anywhere}
.sg-bubble b{color:#ffd666}
.sg-bubble button{flex:none;min-height:32px;padding:3px 10px;border-radius:9px;border:0;background:#ffd666;color:#3d2a00;font:inherit;
  font-size:13px;font-weight:800;cursor:pointer}
@media (prefers-reduced-motion: reduce){.sg-ring,.sg-hbtn.sg-ready,.sg-todo.sg-flash{animation:none}}
`;

const $el = (t) => {
  try {
    if (!t) return null;
    if (typeof t === 'function') t = t();
    if (typeof t === 'string') t = document.querySelector(t);
    return t instanceof Element ? t : null;
  } catch { return null; }
};
const visible = (el) => {
  if (!el || !el.isConnected || el.closest('[hidden]')) return false;
  const r = el.getBoundingClientRect(), s = getComputedStyle(el);
  return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05;
};
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export class SimGuide {
  constructor(opt) {
    this.o = opt;
    this.cfg = (window.SimBridge && window.SimBridge.hint) || { on: false, delay: 0 };
    this.cur = null;          // 지금 미션 id
    this.t0 = performance.now();
    this.autoShown = new Set();
    this.count = {};          // 미션별 힌트 본 횟수
    this.shown = null;        // 떠 있는 힌트 { spec, start }
    if (!document.getElementById('sg-style')) {
      const st = document.createElement('style'); st.id = 'sg-style'; st.textContent = CSS; document.head.appendChild(st);
    }
    this.box = $el(opt.mount);
    if (this.box) {
      this.box.classList.add('sg-todo');
      this.box.setAttribute('role', 'status');
      this.box.innerHTML = '<span class="sg-k">👉 지금 할 일</span><span class="sg-t"></span><button type="button" class="sg-hbtn" hidden>💡 힌트</button>';
      this.tEl = this.box.querySelector('.sg-t');
      this.hBtn = this.box.querySelector('.sg-hbtn');
      this.hBtn.addEventListener('click', (e) => { e.stopPropagation(); this.show(true); });
      // 교사용 시연(?demo=1): 미션을 풀지 않아도 할 일을 앞뒤로 넘김(새 틀은 StageShell이 맡음)
      if (window.SimBridge && window.SimBridge.demo && !window.__stage) {
        this.box.insertAdjacentHTML('beforeend', '<button type="button" class="sg-hbtn sg-nav" data-n="-1">◀ 이전</button><button type="button" class="sg-hbtn sg-nav" data-n="1">다음 미션 ▶</button>');
        this.box.querySelectorAll('.sg-nav').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this._skip(+b.dataset.n); }));
      }
    }
    window.addEventListener('sim-hint', (e) => this.setConfig(e.detail));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.hide(); });
    document.addEventListener('pointerdown', () => { this.touch = performance.now(); }, true);
    document.addEventListener('pointerdown', (e) => {
      if (!this.shown || e.target.closest('.sg-bubble, .sg-hbtn')) return;
      this.hide();
    }, true);
    window.addEventListener('resize', () => this.shown && this._place());
    setInterval(() => this._tick(), 500);
  }

  setConfig(cfg) {
    const was = this.cfg.on;
    this.cfg = { on: !!(cfg && cfg.on), delay: Math.max(0, Number(cfg && cfg.delay) || 0) };
    if (!this.cfg.on) this.hide();
    if (this.cfg.on && !was) { this.t0 = performance.now(); this.autoShown.clear(); }
    this._renderBtn();
  }

  /** 시연: 지금 할 일을 건너뛰거나(1) 건너뛴 것으로 되돌아감(-1). 그 미션의 탭도 함께 엶 */
  _skip(d) {
    if (this._locked()) return; const o = this.o, ms = o.missions, m = this.next();
    let i = (m ? ms.indexOf(m) : ms.length) + d; i = Math.max(0, Math.min(ms.length, i));
    this.pick = i; this.hide(); const q = ms[i];
    if (q && this._tabFirst(q)) { const b = o.tabButton(q.tab); if (b && !b.disabled) b.click(); }
    if (q && o.onSkip) o.onSkip(q);   // 장면이 한 줄로 이어진 단원: 그 미션의 장면으로 바꿈
    this.pick = i; this.pickId = null; this.pickTab = o.currentTab ? o.currentTab() : null; this.refresh();
  }

  /** 다음 미션: 지금 탭(또는 focus 묶음)에 남은 첫 미션, 없으면 목록에서 아직 안 끝난 첫 미션 */
  next() {
    const o = this.o, left = o.missions.filter((m) => !o.isDone(m.id));
    if (this.pick != null) {   // 시연에서 고른 미션: 해내거나 다른 탭으로 가면 고르기를 풂
      const q = o.missions[this.pick], t = o.currentTab ? o.currentTab() : null;
      if (this.pick >= o.missions.length) return null;
      if (this.pickDone === undefined || this.pickId !== q.id) { this.pickId = q.id; this.pickDone = o.isDone(q.id); }
      if ((this.pickDone || !o.isDone(q.id)) && (t == null || t === q.tab || t === this.pickTab)) return q;
      if (o.isDone(q.id) && !this.pickDone) { const k = o.missions.findIndex((m, j) => j > this.pick && !o.isDone(m.id)); if (k >= 0) { this.pick = k; this.pickTab = t; return o.missions[k]; } }
      this.pick = null;
    }
    let g = null;
    try { g = o.focus ? o.focus() : o.currentTab ? o.currentTab() : null; } catch { g = null; }
    return (g != null && left.find((m) => m.tab === g)) || left[0] || null;
  }

  refresh() {
    const m = this.next();
    const id = m ? m.id : '__all';
    if (id !== this.cur) {
      const first = this.cur === null;
      this.cur = id; this.t0 = performance.now();
      this.hide();
      if (this.box && !first) { this.box.classList.remove('sg-flash'); void this.box.offsetWidth; this.box.classList.add('sg-flash'); }
    }
    if (this.box) {
      const all = !m;
      this.box.classList.toggle('sg-all', all);
      this.box.querySelector('.sg-k').textContent = all ? '🎉 모든 미션 완료!' : '👉 지금 할 일';
      const txt = all ? '잘했어요. 확인 문제를 풀어 보세요.' : `${this.o.prefix ? this.o.prefix(m) + ' ' : ''}${m.text}`;
      if (this.tEl.textContent !== txt) { this.tEl.textContent = txt; this.box.title = txt; }
    }
    this._renderBtn();
    if (this.shown) this.shown.spec = this._spec();
  }

  /** 지금 미션의 힌트 내용(탭이 다르면 탭 단추부터) */
  _spec() {
    const m = this.next();
    if (!m) return null;
    const o = this.o;
    if (this._tabFirst(m)) {
      const name = o.tabName ? o.tabName(m.tab) : m.tab;
      return { target: o.tabButton(m.tab), action: 'click', text: `먼저 위쪽 <b>${name}</b> 탭을 눌러요.` };
    }
    let h = m.hint;
    try { if (typeof h === 'function') h = h(); } catch (e) { console.warn('hint', e); h = null; }
    return { ...(h || { action: 'look' }), text: (h && h.text) || m.text };
  }

  _tabFirst(m) { const o = this.o; return !!(m.tab && o.currentTab && o.tabButton && o.currentTab() !== m.tab); }

  _left() { return Math.max(0, this.cfg.delay - (performance.now() - this.t0) / 1000); }

  _renderBtn() {
    if (!this.hBtn) return;
    const m = this.next(), on = this.cfg.on && m && !this._locked();
    this.hBtn.hidden = !on;
    if (!on) return;
    const left = Math.ceil(this._left());
    this.hBtn.disabled = left > 0;
    this.hBtn.textContent = left > 0 ? `💡 ${left}초 뒤 힌트` : '💡 힌트';
    this.hBtn.title = left > 0 ? '조금 더 생각해 보고, 시간이 지나면 힌트를 볼 수 있어요' : '어디를 조작하면 되는지 보여 줘요';
    this.hBtn.classList.toggle('sg-ready', left <= 0 && !this.shown);
  }

  _locked() {
    return document.documentElement.classList.contains('sim-locked') || (this.o.locked && this.o.locked());
  }

  _tick() {
    this.refresh();   // 탭·묶음을 바꾸는 것만으로도 지금 할 일이 바뀌게(가벼움)
    if (this._locked()) { this.hide(); this._renderBtn(); return; }
    this._renderBtn();
    const m = this.next();
    if (!this.cfg.on || !m || this.shown || document.visibilityState === 'hidden') return;
    // 막 완료 알림이 뜬 직후에는 0.8초 쉬고 띄움
    const key = m.id + (this._tabFirst(m) ? ':tab' : '');
    const now = performance.now();
    if (this.cfg.manual && now - Math.max(this.t0, this.touch || 0) < 25000) return;   // 앱: 25초 동안 손대지 않으면 한 번 보여 줌
    if (this._left() <= 0 && !this.autoShown.has(key) && now - this.t0 > (this.o.restMs ?? 800) && now - (this.hiddenAt || 0) > 700) {
      this.autoShown.add(key);
      this.show(false);
    }
  }

  /** 힌트 보이기 (user=true: 학생이 [💡 힌트]를 누름) */
  show(user = false) {
    const m = this.next();
    if (!m || !this.cfg.on || this._locked()) return;
    if (user && this._left() > 0) return;
    const spec = this._spec();
    if (!spec) return;
    this.hide();
    this.count[m.id] = (this.count[m.id] || 0) + 1;
    try { this.o.sound && this.o.sound.hint && this.o.sound.hint(); } catch { /* 무시 */ }
    try { this.o.onShow && this.o.onShow(m, this.count[m.id]); } catch { /* 무시 */ }
    const layer = document.createElement('div');
    layer.className = 'sg-layer';
    layer.innerHTML = `<svg aria-hidden="true"><defs><mask id="sgMask"><rect width="100%" height="100%" fill="#fff"/><g class="sg-holes"></g></mask></defs>
      <rect width="100%" height="100%" fill="rgba(15,23,42,.42)" mask="url(#sgMask)"/></svg>
      <div class="sg-ring"></div><div class="sg-ring sg-ring2" hidden></div><div class="sg-finger" aria-hidden="true">👆</div>
      <div class="sg-bubble" role="note"><span class="sg-bt"></span><button type="button">알겠어요</button></div>`;
    document.body.appendChild(layer);
    layer.querySelector('.sg-bubble button').addEventListener('click', () => this.hide());
    this.shown = { spec, start: performance.now(), layer };
    this._renderBtn();
    const loop = () => { if (!this.shown || this.shown.layer !== layer) return; this._place(); this.raf = requestAnimationFrame(loop); };
    loop();
  }

  hide() {
    if (!this.shown) return;
    cancelAnimationFrame(this.raf);
    this.shown.layer.remove();
    this.shown = null;
    this.hiddenAt = performance.now();
    this._renderBtn();
  }

  /** 점(화면 좌표)과 강조 사각형 구하기 */
  _pt(target, at, point) {
    if (point) { try { const p = point(); if (p) return { x: p.x, y: p.y, r: null }; } catch { /* 무시 */ } }
    const el = $el(target);
    if (!visible(el)) return null;
    const r = el.getBoundingClientRect();
    if (at) return { x: r.left + at[0] * r.width, y: r.top + at[1] * r.height, r: null };
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
  }

  _place() {
    const { spec, start, layer } = this.shown;
    const holes = layer.querySelector('.sg-holes');
    const ring = layer.querySelector('.sg-ring'), ring2 = layer.querySelector('.sg-ring2');
    const finger = layer.querySelector('.sg-finger'), bub = layer.querySelector('.sg-bubble');
    const bt = layer.querySelector('.sg-bt');
    if (bt.innerHTML !== spec.text) bt.innerHTML = spec.text;
    const a = this._pt(spec.target, spec.at, spec.point);
    const act = spec.action || 'click';
    const b = act === 'drag' ? this._pt(spec.to, spec.toAt, spec.toPoint) : null;
    const box = (p, pad = 8) => p.r
      ? { x: p.r.left - pad, y: p.r.top - pad, w: p.r.width + pad * 2, h: p.r.height + pad * 2 }
      : { x: p.x - 38, y: p.y - 38, w: 76, h: 76 };
    const setRing = (el, bx) => { el.hidden = false; Object.assign(el.style, { left: bx.x + 'px', top: bx.y + 'px', width: bx.w + 'px', height: bx.h + 'px' }); };
    let html = '';
    const hole = (bx) => `<rect x="${bx.x}" y="${bx.y}" width="${bx.w}" height="${bx.h}" rx="14" fill="#000"/>`;
    let anchor = null;
    if (a) { const ba = box(a); html += hole(ba); setRing(ring, ba); anchor = ba; } else ring.hidden = true;
    if (b) { const bb = box(b); html += hole(bb); setRing(ring2, bb); } else ring2.hidden = true;
    if (holes.innerHTML !== html) holes.innerHTML = html;
    const dim = layer.querySelector('svg > rect'), fill = a ? 'rgba(15,23,42,.42)' : 'rgba(15,23,42,0)';
    if (dim.getAttribute('fill') !== fill) dim.setAttribute('fill', fill);   // 같은 값을 다시 넣으면 화면 전체를 다시 그리므로

    // 손가락 움직임 (손끝이 점에 오도록 이모지 위치 보정)
    const t = (performance.now() - start) / 1000;
    let fx = 0, fy = 0, sc = 1, show = !!a && act !== 'look';
    if (show) {
      if (act === 'drag' && b) {
        const T = 2.2, k = (t % T) / T;           // 0~.15 누르기, .15~.75 이동, .75~1 놓기
        const m = k < 0.15 ? 0 : k > 0.75 ? 1 : ease((k - 0.15) / 0.6);
        fx = a.x + (b.x - a.x) * m; fy = a.y + (b.y - a.y) * m; sc = k < 0.12 || k > 0.85 ? 1.08 : 0.92;
      } else if (act === 'slide') {
        const w = a.r ? a.r.width * 0.32 : 50;
        fx = a.x + Math.sin(t * 2.4) * w; fy = a.y; sc = 0.95;
      } else {                                   // click·type: 톡톡 누르기
        const k = (t % 1.1) / 1.1;
        fx = a.x; fy = a.y + (k < 0.35 ? 14 * Math.sin(k / 0.35 * Math.PI) : 0); sc = k < 0.35 ? 0.9 : 1;
      }
    }
    finger.style.display = show ? '' : 'none';
    finger.style.transform = `translate(${fx - 16}px, ${fy - 4}px) scale(${sc})`;

    // 말풍선: 강조한 곳 아래(공간 없으면 위), 없으면 한 줄 안내 아래
    const W = innerWidth, H = innerHeight, bw = Math.min(300, W - 24);
    if (bub.style.maxWidth !== bw + 'px') bub.style.maxWidth = bw + 'px';
    // 말풍선 크기는 글·너비가 바뀔 때만 다시 잼(매 프레임 레이아웃을 강제하지 않도록)
    const bkey = spec.text + '|' + bw;
    if (!this._bsz || this._bsz.key !== bkey || !this._bsz.w) { const r0 = bub.getBoundingClientRect(); this._bsz = { key: bkey, w: r0.width, h: r0.height }; }
    const br = { width: this._bsz.w, height: this._bsz.h };
    let ref = anchor;
    if (!ref && this.box) { const r = this.box.getBoundingClientRect(); ref = { x: r.left, y: r.top, w: r.width, h: r.height }; }
    if (!ref) ref = { x: W / 2 - 1, y: 60, w: 2, h: 2 };
    let x = ref.x + ref.w / 2 - br.width / 2, y = ref.y + ref.h + 52;
    if (spec.bubble === 'above' && anchor) y = ref.y - br.height - 14;   // 힌트에 bubble:'above'면 말풍선을 위쪽에
    if (y + br.height > H - 8) y = ref.y - br.height - 14;
    if (y < 8) y = Math.min(H - br.height - 8, ref.y + ref.h + 14);
    x = Math.max(12, Math.min(W - br.width - 12, x));
    bub.style.left = x + 'px'; bub.style.top = y + 'px';
  }
}
