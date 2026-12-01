/**
 * 시뮬레이터 활동(미션) 수행 기록 — 클로드 코드가 추가(2026-12-01)
 *
 * 흐름: 시뮬레이터 SimBridge.progress() → 창(iframe) postMessage(state.simProgress)
 *   → Student.html 이 단계 완료가 바뀔 때(핵심값만 바뀌면 1분에 한 번) recordSimProgress(unit, p) 호출
 *   → [활동기록] 탭에 (이메일, 단원ID)당 한 줄 갱신 → 교사 대시보드(getDashboardData().progress)에 표시
 * 한 번 완료한 단계는 새로고침·초기화해도 완료로 남긴다. 교사 시연(demo=1)은 기록하지 않는다(Student.html).
 */
const PROGRESS_SHEET = '활동기록';
const PROGRESS_HEAD = ['이메일', '이름', '학년', '반', '번호', '단원ID', '처음시각', '마지막시각',
  '진행률', '완료', '완료시각', '단계', '핵심값', '진행JSON'];

/** 학생 화면에서 호출 */
function recordSimProgress(unitId, p) {
  const email = currentEmail_().toLowerCase();
  const unit = String(unitId || '').trim();
  if (!email || !unit || !p || typeof p !== 'object' || !p.steps || typeof p.steps !== 'object') return { ok: false };
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(unit)) return { ok: false };

  const steps = {}, labels = {};
  Object.keys(p.steps).slice(0, 20).forEach(k => {
    const key = String(k).slice(0, 30);
    steps[key] = !!p.steps[k];
    labels[key] = String((p.labels && p.labels[k]) || key).slice(0, 20);
  });
  const extra = {};
  if (p.extra && typeof p.extra === 'object') Object.keys(p.extra).slice(0, 8).forEach(k => {
    extra[String(k).slice(0, 12)] = String(p.extra[k]).slice(0, 30);
  });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, busy: true };
  try {
    const sh = progressSheet_();
    const now = new Date();
    const row = findProgressRow_(sh, email, unit);
    let old = null;
    if (row) {
      old = sh.getRange(row, 1, 1, PROGRESS_HEAD.length).getValues()[0];
      const prev = safeJson_(old[13]).steps || {};
      Object.keys(prev).forEach(k => { if (prev[k] && k in steps) steps[k] = true; }); // 완료는 되돌리지 않음
    }
    const keys = Object.keys(steps);
    const doneCount = keys.filter(k => steps[k]).length;
    const pct = keys.length ? Math.round(doneCount / keys.length * 100) : 0;
    const done = keys.length > 0 && doneCount === keys.length;
    const stepText = keys.map(k => labels[k] + (steps[k] ? '✓' : '·')).join(' ');
    const extraText = Object.keys(extra).map(k => k + ' ' + extra[k]).join(', ');
    const json = JSON.stringify({ steps: steps, labels: labels });
    if (row) {
      const doneAt = old[10] || (done ? now : '');
      sh.getRange(row, 7, 1, 8).setValues([[old[6] || now, now, pct, done ? '✅' : '', doneAt, stepText, extraText, json]]);
    } else {
      const who = identifyStudent_(email);
      sh.appendRow([email, who.name || '', who.grade || '', who.cls || '', who.num || '', unit, now, now,
        pct, done ? '✅' : '', done ? now : '', stepText, extraText, json]);
    }
    return { ok: true, pct: pct, done: done };
  } finally {
    lock.releaseLock();
  }
}

/** 대시보드용: 단원 하나의 활동 기록 { labels:[{id,label}], byEmail:{email:{...}} } */
function getProgressForUnit_(unitId) {
  const out = { labels: [], byEmail: {} };
  const sh = ss_().getSheetByName(PROGRESS_SHEET);
  if (!sh || sh.getLastRow() < 2) return out;
  const fmt = d => d instanceof Date ? Utilities.formatDate(d, APP.TIMEZONE, 'MM-dd HH:mm') : String(d || '');
  sh.getRange(2, 1, sh.getLastRow() - 1, PROGRESS_HEAD.length).getValues().forEach(r => {
    if (String(r[5]).trim() !== unitId) return;
    const j = safeJson_(r[13]);
    if (j.labels && Object.keys(j.labels).length > out.labels.length) {
      out.labels = Object.keys(j.labels).map(k => ({ id: k, label: j.labels[k] }));
    }
    out.byEmail[String(r[0]).trim().toLowerCase()] = {
      first: fmt(r[6]), last: fmt(r[7]), pct: Number(r[8]) || 0, done: r[9] === '✅', doneAt: fmt(r[10]),
      steps: j.steps || {}, extra: String(r[12] || ''),
    };
  });
  return out;
}

function progressSheet_() {
  const ss = ss_();
  let sh = ss.getSheetByName(PROGRESS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(PROGRESS_SHEET);
    sh.getRange(1, 1, 1, PROGRESS_HEAD.length).setValues([PROGRESS_HEAD]).setFontWeight('bold').setBackground('#e8eef7');
    sh.setFrozenRows(1);
  }
  return sh;
}

function findProgressRow_(sh, email, unit) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const v = sh.getRange(2, 1, last - 1, 6).getValues();
  for (let i = v.length - 1; i >= 0; i--) {
    if (String(v[i][0]).trim().toLowerCase() === email && String(v[i][5]).trim() === unit) return i + 2;
  }
  return 0;
}

/**
 * 올해 학번 앞 두 자리(학년도 기준: 3월~이듬해 2월). 2026-03 ~ 2027-02 → '26'
 * [학생명렬]에서 학번 형식(숫자 6자리@) 계정은 이 앞자리만 쓴다(지난 학년도 명렬이 섞여도 무시).
 */
function currentYearPrefix_() {
  const now = new Date();
  const y = Number(Utilities.formatDate(now, APP.TIMEZONE, 'yyyy'));
  const m = Number(Utilities.formatDate(now, APP.TIMEZONE, 'M'));
  return String((m >= 3 ? y : y - 1) % 100).padStart(2, '0');
}
