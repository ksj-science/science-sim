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
      });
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
  window.SimBridge = bridge;
})();
