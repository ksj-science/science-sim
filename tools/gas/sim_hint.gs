/**
 * 시뮬레이터 힌트(튜토리얼) 켜기·끄기 — 클로드 코드가 추가(2026-12-02)
 *
 * 흐름: 교사 결과 대시보드(Dashboard.html, sim_hint_dashboard.html 조각)에서 단원별로 [💡 힌트 켬/끔]·생각할 시간 선택
 *   → setSimHint(unit, on, delay) → 스크립트 속성 'simHint:<단원ID>' = {on, delay, at}
 *   → 학생 화면(Student.html, sim_hint_student.html 조각)이 시작할 때와 20초마다 getSimHint(unit)로 읽어
 *     시뮬레이터 창에 postMessage {source:'science-shell', type:'hint-config', on, delay}
 *   → 시뮬레이터 lib/sim-guide.js가 작은 미션 시작 delay초 뒤 힌트(강조·손가락)를 띄움(0이면 바로)
 * 읽기는 캐시(5분)를 먼저 보므로 학생이 많아도 속성 읽기 할당량을 거의 쓰지 않는다. 바꾸면 캐시도 바로 바꾼다.
 */
const HINT_KEY_ = 'simHint:';
const HINT_DELAYS = [0, 10, 20, 30, 60, 90, 120, 180];

function normHint_(o) {
  o = o || {};
  let d = Number(o.delay);
  if (!isFinite(d)) d = 30;
  d = Math.max(0, Math.min(600, Math.round(d)));
  return { on: !!o.on, delay: d, at: o.at || '' };
}

function hintUnit_(unitId) {
  const u = String(unitId || '').trim();
  return /^[A-Za-z0-9_-]{1,40}$/.test(u) ? u : '';
}

/** 학생·교사 화면에서 호출: 단원의 힌트 설정 */
function getSimHint(unitId) {
  const unit = hintUnit_(unitId);
  if (!unit) return normHint_(null);
  const cache = CacheService.getScriptCache();
  const c = cache.get(HINT_KEY_ + unit);
  if (c) { try { return JSON.parse(c); } catch (e) { /* 아래에서 다시 읽음 */ } }
  const raw = PropertiesService.getScriptProperties().getProperty(HINT_KEY_ + unit);
  let cfg;
  try { cfg = normHint_(raw ? JSON.parse(raw) : null); } catch (e) { cfg = normHint_(null); }
  cache.put(HINT_KEY_ + unit, JSON.stringify(cfg), 300);
  return cfg;
}

/** 교사 대시보드에서 호출: 켜기·끄기·생각할 시간(초) */
function setSimHint(unitId, on, delay) {
  if (!hintIsTeacher_()) throw new Error('힌트 설정은 교사 계정만 바꿀 수 있어요.');
  const unit = hintUnit_(unitId);
  if (!unit) throw new Error('단원 ID가 올바르지 않아요.');
  const cfg = normHint_({ on: on, delay: delay, at: Utilities.formatDate(new Date(), APP.TIMEZONE, 'MM-dd HH:mm') });
  PropertiesService.getScriptProperties().setProperty(HINT_KEY_ + unit, JSON.stringify(cfg));
  CacheService.getScriptCache().put(HINT_KEY_ + unit, JSON.stringify(cfg), 300);
  return cfg;
}

/** 교사 대시보드: 힌트를 켜 둔 단원 목록 { 단원ID: {on, delay, at} } */
function getSimHintAll() {
  if (!hintIsTeacher_()) return {};
  const all = PropertiesService.getScriptProperties().getProperties();
  const out = {};
  Object.keys(all).forEach(k => {
    if (k.indexOf(HINT_KEY_) !== 0) return;
    try { const c = normHint_(JSON.parse(all[k])); if (c.on) out[k.slice(HINT_KEY_.length)] = c; } catch (e) { /* 무시 */ }
  });
  return out;
}

/** 학생 계정(학번 숫자@)이 아니면 교사로 본다 */
function hintIsTeacher_() {
  const email = String(currentEmail_() || '').toLowerCase();
  return !!email && !/^\d+@/.test(email);
}
