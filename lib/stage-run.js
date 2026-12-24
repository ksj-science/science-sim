// stageRun — 장면 일시정지·화면 가볍게(품질 낮춤): 머리줄 단추(lib/stage-shell.js)와 장면(lib/heat-world.js 등)이 함께 보는 상태
//   run.paused, run.lite, run.pause(bool), run.light(bool), run.on(fn)   // fn('pause' | 'lite')
//   clock() = 멈춘 동안에는 흐르지 않는 시각(ms), later(fn, ms) = 멈춘 동안에는 기다리는 setTimeout
const KEY = 'science-sim:lite', fns = new Set(); let off = 0, at = 0, lite = false;
try { lite = localStorage.getItem(KEY) === '1'; } catch (_) { /* 저장을 막은 브라우저 */ }
const tell = (k) => fns.forEach((f) => f(k));
export const run = {
  paused: false, lite,
  on(f) { fns.add(f); },
  pause(v) { if (v === this.paused) return; if (v) at = performance.now(); else off += performance.now() - at; this.paused = v; tell('pause'); },
  light(v) { if (v === this.lite) return; this.lite = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (_) { /* 기억만 못 함 */ } tell('lite'); },
};
export const clock = () => (run.paused ? at : performance.now()) - off;
export const later = (fn, ms) => { const end = clock() + ms, f = () => { const d = end - clock(); if (d <= 1) fn(); else setTimeout(f, run.paused ? 60 : d); }; setTimeout(f, ms); };
