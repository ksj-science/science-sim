/**
 * 시뮬레이터 활동(미션) 수행 기록 + 교사용 활동 현황 + 학생명렬 정리
 *
 * 수업용 웹앱 프로젝트(학교 계정)에 새 파일 sim_progress.gs 로 붙여 넣습니다.
 * 함께 넣을 것: tools/gas/SimProgress.html(활동 현황 화면), tools/gas/sim_progress_client.html(학생 화면에 넣는 조각)
 * 설치 순서는 tools/gas/README-활동기록.md 를 보세요.
 *
 * 흐름
 *   시뮬레이터(github.io, 창 안) ─ SimBridge.progress() → postMessage(state.simProgress)
 *   → 학생 화면(웹앱 HTML)의 조각이 받아서, 단계 완료가 바뀔 때만 google.script.run.ccRecordSimProgress(unit, p)
 *   → 이 파일이 [활동기록] 탭에 (이메일, 단원ID)당 한 줄로 갱신 (처음 연 시각·마지막 시각·진행률·완료 시각·단계별 ✓)
 *   → 교사: 웹앱 주소 ?page=progress (&unit=단원ID) 에서 반별로 확인 / 시트 [활동기록] 탭에서도 확인
 *
 * 개인정보: 기록은 학교 시트에만 남습니다. 이 코드에는 학생 정보·정답이 없습니다.
 */
var CC_PROGRESS_SHEET = '활동기록';
var CC_PROGRESS_HEAD = ['이메일', '이름', '학년', '반', '번호', '단원ID', '처음시각', '마지막시각',
  '진행률', '완료', '완료시각', '단계', '핵심값', '진행JSON'];
var CC_ROSTER_PREFIX = '26'; // 올해 학번 앞 두 자리(학교 계정 이메일 26xxxx@). 해마다 바꿈

/** 학생 화면에서 호출: 활동 진행 상태 기록 */
function ccRecordSimProgress(unit, p) {
  unit = String(unit || '').trim();
  if (!unit || !p || typeof p !== 'object' || !p.steps) return { ok: false, why: 'empty' };
  var email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  if (!email) return { ok: false, why: 'no-user' };

  var steps = {}, labels = {};
  Object.keys(p.steps).slice(0, 20).forEach(function (k) {
    steps[k] = !!p.steps[k];
    labels[k] = String((p.labels && p.labels[k]) || k).slice(0, 20);
  });
  var keys = Object.keys(steps);
  var doneCount = keys.filter(function (k) { return steps[k]; }).length;
  var pct = keys.length ? Math.round(doneCount / keys.length * 100) : 0;
  var done = keys.length > 0 && doneCount === keys.length;
  var stepText = keys.map(function (k) { return labels[k] + (steps[k] ? '✓' : '·'); }).join(' ');
  var extra = {};
  if (p.extra && typeof p.extra === 'object') Object.keys(p.extra).slice(0, 8).forEach(function (k) {
    extra[String(k).slice(0, 12)] = String(p.extra[k]).slice(0, 30);
  });
  var extraText = Object.keys(extra).map(function (k) { return k + ' ' + extra[k]; }).join(', ');
  var json = JSON.stringify({ steps: steps, labels: labels });

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, why: 'busy' };
  try {
    var sh = ccProgressSheet_();
    var now = new Date();
    var rowNo = ccFindProgressRow_(sh, email, unit);
    if (rowNo) {
      var old = sh.getRange(rowNo, 1, 1, CC_PROGRESS_HEAD.length).getValues()[0];
      var firstAt = old[6] || now;
      // 한 번 완료한 단계는 되돌리지 않음(초기화·새로고침해도 기록 유지)
      try {
        var prev = JSON.parse(old[13] || '{}').steps || {};
        Object.keys(prev).forEach(function (k) { if (prev[k] && k in steps) steps[k] = true; });
        doneCount = keys.filter(function (k) { return steps[k]; }).length;
        pct = keys.length ? Math.round(doneCount / keys.length * 100) : 0;
        done = keys.length > 0 && doneCount === keys.length;
        stepText = keys.map(function (k) { return labels[k] + (steps[k] ? '✓' : '·'); }).join(' ');
        json = JSON.stringify({ steps: steps, labels: labels });
      } catch (e) {}
      var doneAt = old[10] || (done ? now : '');
      sh.getRange(rowNo, 7, 1, 8).setValues([[firstAt, now, pct, done ? '✅' : '', doneAt, stepText, extraText, json]]);
    } else {
      var who = ccRosterLookup_(email);
      sh.appendRow([email, who.name, who.grade, who.cls, who.no, unit, now, now,
        pct, done ? '✅' : '', done ? now : '', stepText, extraText, json]);
    }
    return { ok: true, pct: pct, done: done };
  } finally {
    lock.releaseLock();
  }
}

/** 교사용 활동 현황 데이터: 단원 하나(없으면 기록이 있는 단원 목록만) */
function ccGetSimProgress(unit) {
  ccAssertTeacher_();
  var sh = ccProgressSheet_();
  var rows = sh.getLastRow() >= 2 ? sh.getRange(2, 1, sh.getLastRow() - 1, CC_PROGRESS_HEAD.length).getValues() : [];
  var units = {};
  rows.forEach(function (r) { units[r[5]] = (units[r[5]] || 0) + 1; });
  var unitNames = ccUnitNames_();
  var out = {
    units: Object.keys(units).sort().map(function (u) { return { id: u, name: unitNames[u] || u, count: units[u] }; }),
    unit: unit || '', unitName: unitNames[unit] || unit || '', labels: [], students: []
  };
  if (!unit) return out;

  var rec = {};
  rows.forEach(function (r) {
    if (String(r[5]) !== unit) return;
    var j = {}; try { j = JSON.parse(r[13] || '{}'); } catch (e) {}
    if (j.labels && !out.labels.length) out.labels = Object.keys(j.labels).map(function (k) { return { id: k, label: j.labels[k] }; });
    rec[String(r[0]).toLowerCase()] = {
      first: ccFmt_(r[6]), last: ccFmt_(r[7]), pct: Number(r[8]) || 0, done: r[9] === '✅',
      doneAt: ccFmt_(r[10]), steps: j.steps || {}, extra: String(r[12] || '')
    };
  });
  // 명렬 기준으로 아직 안 연 학생도 보여 줌(그 단원 학년만)
  var grade = ccUnitGrade_(unit);
  var roster = ccRoster_().filter(function (s) { return !grade || s.grade === grade; });
  var seen = {};
  roster.forEach(function (s) {
    seen[s.email] = true;
    out.students.push({ grade: s.grade, cls: s.cls, no: s.no, name: s.name, r: rec[s.email] || null });
  });
  Object.keys(rec).forEach(function (e) { // 명렬에 없는 계정(교사·전학생 등)
    if (!seen[e]) out.students.push({ grade: 0, cls: 0, no: 0, name: e, r: rec[e] });
  });
  out.students.sort(function (a, b) { return a.grade - b.grade || a.cls - b.cls || a.no - b.no; });
  return out;
}

/** doGet 에서 ?page=progress 일 때 부름 */
function ccProgressPage_(e) {
  var t = HtmlService.createTemplateFromFile('SimProgress');
  t.unit = (e && e.parameter && e.parameter.unit) || '';
  return t.evaluate().setTitle('시뮬레이터 활동 현황')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * 학생명렬 정리(한 번 실행): 올해 학번(CC_ROSTER_PREFIX)이 아닌 줄을 [학생명렬_이전] 탭으로 옮김
 * 예) 1학년 1반에 섞여 있던 25학번 명렬 → 이전 탭으로. 지우지 않고 옮기므로 되돌릴 수 있음.
 */
function ccCleanupRoster() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('학생명렬') || ss.getSheetByName('[학생명렬]');
  var last = sh.getLastRow();
  if (last < 2) return;
  var width = sh.getLastColumn();
  var vals = sh.getRange(2, 1, last - 1, width).getValues();
  var keep = [], move = [];
  vals.forEach(function (r) {
    if (!String(r[0]).trim()) return;
    (String(r[0]).indexOf(CC_ROSTER_PREFIX) === 0 ? keep : move).push(r);
  });
  if (!move.length) { Logger.log('옮길 줄 없음'); return; }
  var old = ss.getSheetByName('학생명렬_이전') || ss.insertSheet('학생명렬_이전');
  if (old.getLastRow() === 0) old.appendRow(sh.getRange(1, 1, 1, width).getValues()[0]);
  old.getRange(old.getLastRow() + 1, 1, move.length, width).setValues(move);
  sh.getRange(2, 1, last - 1, width).clearContent();
  if (keep.length) sh.getRange(2, 1, keep.length, width).setValues(keep);
  Logger.log('옮김 ' + move.length + '줄, 남김 ' + keep.length + '줄 (학번 ' + CC_ROSTER_PREFIX + ')');
}

// ── 내부 ─────────────────────────────────────
function ccProgressSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(CC_PROGRESS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(CC_PROGRESS_SHEET);
    sh.appendRow(CC_PROGRESS_HEAD);
    sh.setFrozenRows(1);
  }
  return sh;
}

function ccFindProgressRow_(sh, email, unit) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var v = sh.getRange(2, 1, last - 1, 6).getValues();
  for (var i = v.length - 1; i >= 0; i--) {
    if (String(v[i][0]).toLowerCase() === email && String(v[i][5]) === unit) return i + 2;
  }
  return 0;
}

function ccRoster_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('cc_roster_v1');
  if (hit) return JSON.parse(hit);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('학생명렬') || ss.getSheetByName('[학생명렬]');
  var out = [];
  if (sh && sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
      var email = String(r[0]).trim().toLowerCase();
      if (!email || email.indexOf(CC_ROSTER_PREFIX) !== 0) return; // 올해 학번만
      out.push({ email: email, name: String(r[1]), grade: Number(r[2]) || 0, cls: Number(r[3]) || 0, no: Number(r[4]) || 0 });
    });
  }
  try { cache.put('cc_roster_v1', JSON.stringify(out), 600); } catch (e) {}
  return out;
}

function ccRosterLookup_(email) {
  var s = ccRoster_().filter(function (x) { return x.email === email; })[0];
  return s ? s : { name: email.split('@')[0], grade: '', cls: '', no: '' };
}

function ccUnitRows_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('단원설정') || ss.getSheetByName('[단원설정]');
  return sh && sh.getLastRow() >= 2 ? sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues() : [];
}
function ccUnitNames_() {
  var m = {}; ccUnitRows_().forEach(function (r) { m[String(r[0])] = String(r[1]); }); return m;
}
function ccUnitGrade_(unit) {
  var r = ccUnitRows_().filter(function (x) { return String(x[0]) === unit; })[0];
  return r ? Number(r[2]) || 0 : 0;
}

function ccAssertTeacher_() {
  var me = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  var owner = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  // 학생 계정(학번 6자리@)은 막음. 교사 계정·스크립트 주인만 봄
  if (!me || (me !== owner && /^\d{6}@/.test(me))) throw new Error('교사만 볼 수 있습니다.');
}

function ccFmt_(d) {
  if (!d) return '';
  if (!(d instanceof Date)) return String(d);
  return Utilities.formatDate(d, 'Asia/Seoul', 'M/d HH:mm');
}
