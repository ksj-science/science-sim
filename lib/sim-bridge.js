/*
 * SimBridge — 시뮬레이터와 Apps Script 웹앱(껍데기) 사이의 통신
 *
 * 시뮬레이터 쪽 사용법
 *   SimBridge.init('22-2-3-1-01');         // 단원 ID (개정연도-학년-대단원-중단원-순번)
 *   SimBridge.setState({ volume: 40 });     // 현재 조작 상태·측정값 (덮어쓰기 병합)
 *   SimBridge.log({ t: 30, temp: 42.1 });   // 측정 기록 한 줄 추가 (표·그래프용)
 *   SimBridge.progress(                     // 활동(미션) 수행 여부 — 모든 시뮬레이터 공통 형식
 *     { m1: true, m2: false },              //   단계 ID → 완료 여부 (순서대로)
 *     { m1: '부품 익히기', m2: '태양 관측' }, //   단계 이름(교사 대시보드에 그대로 보임)
 *     { 사진: 5 });                         //   (선택) 교사가 볼 핵심 값 몇 개, 짧게
 *   → state.simProgress = { v:1, steps, labels, doneCount, total, pct, done, extra }
 *     웹앱(수업용)이 이 키를 [활동기록] 탭에 학생별로 남기고 교사용 활동 현황에 보여 줌
 *
 * 웹앱 쪽에서 받는 메시지 (window 'message' 이벤트, origin은 https://ksj-science.github.io)
 *   { source: 'science-sim', type: 'ready' | 'state', unit, payload }
 *   payload(state) = { state: {...}, log: [...] }
 * 웹앱이 보내는 메시지
 *   { source: 'science-shell', type: 'get-state' }  → 즉시 'state'로 응답
 *   { source: 'science-shell', type: 'lock' }       → 제출 후 조작 잠금
 *   { source: 'science-shell', type: 'hint-config', on: true, delay: 30 }
 *                                                   → 교사가 켠 힌트 설정(lib/sim-guide.js가 씀)
 *     on=false면 힌트 없음, delay=작은 미션 시작 후 힌트까지 기다리는 초(0이면 바로)
 *     SimBridge.hint = { on, delay }, window 'sim-hint' 이벤트로 알림
 *     웹앱 밖에서 시험할 때: 주소 끝에 ?hint=0 (바로) / ?hint=20 (20초 뒤)
 *
 *   { source: 'science-shell', type: 'demo' }       → 교사용 시연: 미션을 풀지 않아도 다음 미션으로 갈 수 있음
 *     주소 끝의 ?demo=1 과 같음(SimBridge.demo = true). 저장 기록도 학생용과 따로 둠(lib/sim-save.js)
 *
 * 웹앱 밖에서 단독으로 열어도 그대로 동작합니다(메시지만 보내지 않음).
 */
(function () {
  var embedded = window.parent && window.parent !== window;
  var bridge = {
    unit: null,
    state: {},
    records: [],
    locked: false,
    onLock: null,
    demo: /[?&]demo=1(&|$)/.test(location.search),
    app: /[?&]app=1(&|$)/.test(location.search),   // 휴대폰 앱(app/) 안에서 열림 → 작은 화면 배치, 힌트는 늘 켜짐
    hint: (function () {
      var m = /[?&]hint=(\d+)/.exec(location.search);
      if (/[?&]app=1(&|$)/.test(location.search)) return { on: true, delay: 0, manual: true };   // 앱: 누를 때, 또는 한참 멈춰 있을 때만
      return m ? { on: true, delay: Math.min(600, +m[1]) } : { on: false, delay: 0 };
    })(),

    setHint: function (cfg) {
      this.hint = { on: !!(cfg && cfg.on), delay: Math.max(0, Math.min(600, Number(cfg && cfg.delay) || 0)) };
      try { window.dispatchEvent(new CustomEvent('sim-hint', { detail: this.hint })); } catch (e) { /* 옛 브라우저 */ }
    },

    init: function (unit) {
      this.unit = unit;
      var self = this;
      window.addEventListener('message', function (e) {
        var d = e.data;
        if (!d || d.source !== 'science-shell') return;
        if (d.type === 'get-state') self._send('state');
        if (d.type === 'lock') {
          self.locked = true;
          document.documentElement.classList.add('sim-locked');
          if (typeof self.onLock === 'function') self.onLock();
        }
        if (d.type === 'hint-config') self.setHint(d);
        if (d.type === 'demo' && !self.demo) { self.demo = true; location.replace(location.pathname + (location.search ? location.search + '&' : '?') + 'demo=1' + location.hash); }
      });
      try {   // 학년별 화면(grade1.html 등)에서 들어왔으면 '목록으로' 단추도 그 화면으로
        var home = sessionStorage.getItem('science-sim:home');
        if (/^grade[1-3]\.html$/.test(home)) document.querySelectorAll('a[href="../../index.html"]').forEach(function (l) { l.href = '../../' + home; });
      } catch (e) { /* 저장이 막힌 브라우저 */ }
      this._send('ready');
    },

    setState: function (obj) {
      for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) this.state[k] = obj[k];
      this._send('state');
    },

    progress: function (steps, labels, extra) {
      var keys = Object.keys(steps || {});
      var doneCount = keys.filter(function (k) { return !!steps[k]; }).length;
      var total = keys.length;
      var st = {}, lb = {};
      keys.forEach(function (k) { st[k] = !!steps[k]; lb[k] = (labels && labels[k]) || k; });
      this.setState({ simProgress: {
        v: 1, steps: st, labels: lb, doneCount: doneCount, total: total,
        pct: total ? Math.round(doneCount / total * 100) : 0,
        done: total > 0 && doneCount === total,
        extra: extra || {}
      } });
    },

    log: function (row) {
      this.records.push(row);
      this._send('state');
    },

    clearLog: function () {
      this.records = [];
      this._send('state');
    },

    _send: function (type) {
      if (!embedded) return;
      window.parent.postMessage({
        source: 'science-sim',
        type: type,
        unit: this.unit,
        payload: { state: this.state, log: this.records }
      }, '*');
    }
  };
  if (bridge.app) document.documentElement.classList.add('app');
  window.SimBridge = bridge;
})();
