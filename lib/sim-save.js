// SimSave — 학생 활동 기록을 이 기기 브라우저(localStorage)에 자동 저장·복원
//   새로고침하거나 창을 닫았다 다시 열어도 미션 진행·사진·기록표가 그대로 남게 합니다.
//
// 사용법
//   (시뮬레이터 main.js 첫머리에서 lib/sim-save.js의 SimSave를 가져옴)
//   const save = new SimSave('22-1-7-2-05', { version: 1 });
//   const data = save.load();          // 저장된 기록(없으면 null)
//   save.saveSoon(() => snapshot());   // 조작할 때마다(2초 모아서) 저장
//   save.saveNow(() => snapshot());    // 미션 완료 등 중요한 순간 바로 저장
//   save.clear();                      // 처음부터 다시
//
// - 같은 github.io 주소를 여러 시뮬레이터가 함께 쓰므로(저장 공간 약 5 MB 공유),
//   snapshot이 너무 크면 fallback(가벼운 기록)으로 다시 시도합니다.
// - 저장이 막힌 브라우저(시크릿 창 등)에서는 조용히 저장 없이 동작합니다.
// - 같은 크롬 프로필(학생 계정) 안에서만 남습니다. 다른 기기·다른 계정에는 옮겨지지 않습니다.

export class SimSave {
  constructor(unit, { version = 1, delay = 2000 } = {}) {
    this.key = `science-sim:save:${unit}` + (window.SimBridge && window.SimBridge.demo ? ':demo' : '') + ((location.pathname.match(/^\/([a-z]{2})\//) || [0, ''])[1].replace(/^(?=.)/, ':'));   // 교사용 시연 기록은 따로
    this.version = version;
    this.delay = delay;
    this.timer = null;
    this.pending = null;
    this.paused = false;
    this.lastSavedAt = null;
    // 창을 닫거나 새로고침하기 직전에 남은 것 저장
    const flush = () => { if (this.pending) this.saveNow(this.pending); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  }

  load() {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== this.version) return null;
      return d;
    } catch { return null; }
  }

  /** getSnapshot(): 저장할 객체, 또는 [큰 기록, 가벼운 기록, …] 배열(앞에서부터 용량이 되는 것을 저장) */
  saveNow(getSnapshot) {
    clearTimeout(this.timer); this.timer = null; this.pending = null;
    if (this.paused) return false;
    let snap;
    try { snap = getSnapshot(); } catch (e) { console.warn('SimSave snapshot 실패', e); return false; }
    const tries = Array.isArray(snap) ? snap : [snap];
    for (const data of tries) {
      try {
        localStorage.setItem(this.key, JSON.stringify({ ...data, v: this.version, savedAt: Date.now() }));
        this.lastSavedAt = Date.now();
        return true;
      } catch { /* 용량 초과 → 다음(가벼운) 기록으로 */ }
    }
    return false;
  }

  saveSoon(getSnapshot) {
    this.pending = getSnapshot;
    if (this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; if (this.pending) this.saveNow(this.pending); }, this.delay);
  }

  clear() {
    clearTimeout(this.timer); this.timer = null; this.pending = null;
    try { localStorage.removeItem(this.key); } catch { /* 무시 */ }
  }
}
