// ① 자석 낙하 — 코일 없는 관 (가)와 코일을 감은 관 (나)에 같은 자석을 동시에 떨어뜨림
//  모형(설계서 '시뮬레이터 → 수치'): m = 0.05 kg, 낙하 거리 1.0 m, g = 9.8 m/s²
//  코일 구간(관 위 끝에서 0.45~0.85 m)에서만 가속도 a = 9.8 − b·v, b = 0(코일 없음·LED 끊음) / 2(보통) / 4(많이) s⁻¹
//  위치 에너지 = 9.8 × m × 높이, 운동 에너지 = ½ × m × v², 전기 에너지 = Σ b·m·v²·dt (표시는 0.49 − 역학적)
import { makeCanvas, rr, text, pill, font } from './cv.js';

export const M = 0.05, G = 9.8, H0 = 1.0, E0 = G * M * H0;   // 0.49 J
const C1 = 0.45, C2 = 0.85;                                 // 코일 구간(깊이, m)
const B_OF = { 보통: 2, 많이: 4 };
const LED_ON_W = 0.05;                                      // LED가 켜졌다고 보는 전환 빠르기(W)
const SAMPLE = 0.0005;                                      // 궤적 저장 간격(s)
export const COND_KEYS = ['보통·연결', '보통·끊음', '많이·연결', '많이·끊음'];

/** 낙하 궤적을 미리 계산 (dt = 0.01 ms, 0.5 ms마다 저장) */
export function simulate(b) {
  const dt = 1e-5, every = Math.round(SAMPLE / dt);
  let y = 0, v = 0, t = 0, E = 0, k = 0;
  const ys = [0], vs = [0], es = [0];
  for (;;) {
    const inC = y >= C1 && y < C2;
    const a = G - (inC ? b * v : 0);
    if (inC) E += b * M * v * v * dt;
    const py = y, pv = v;
    v += a * dt; y += v * dt; t += dt; k++;
    if (y >= H0) {
      const f = (H0 - py) / (y - py);
      return { ys, vs, es, tArr: t - dt + f * dt, vArr: pv + (v - pv) * f, eArr: E };
    }
    if (k % every === 0) { ys.push(y); vs.push(v); es.push(E); }
  }
}
function at(tr, t) {
  if (t >= tr.tArr) return { y: H0, v: tr.vArr, e: tr.eArr, done: true };
  const i = t / SAMPLE, i0 = Math.floor(i), f = i - i0;
  const n = tr.ys.length - 1;
  if (i0 >= n) return { y: tr.ys[n], v: tr.vs[n], e: tr.es[n], done: false };
  return { y: tr.ys[i0] + (tr.ys[i0 + 1] - tr.ys[i0]) * f, v: tr.vs[i0] + (tr.vs[i0 + 1] - tr.vs[i0]) * f, e: tr.es[i0] + (tr.es[i0 + 1] - tr.es[i0]) * f, done: false };
}
const r2 = x => Math.round(x * 100) / 100;
/** 후보 문장 중 maxW 안에 드는 첫 문장 */
function fitText(g, list, maxW, px, w) { font(g, px, w); return list.find(t => g.measureText(t).width <= maxW) || list[list.length - 1]; }
/** 화면 표시용 에너지(J, 소수 둘째) — 전기 에너지는 '0.49 − 역학적'으로 맞춤 */
export function energies(y, v) {
  const pe = G * M * Math.max(0, H0 - y), ke = 0.5 * M * v * v;
  const mech = r2(pe + ke);
  return { pe: r2(pe), ke: r2(ke), mech, elec: Math.max(0, r2(E0 - mech)) };
}

export function createDrop(ctx) {
  const { app, sfx, sound, mark, bubble } = ctx;
  const $ = s => document.querySelector(s);
  const C = makeCanvas($('#dropCv'), ctx.isLow);
  const S = {
    predLed: '', predFirst: '', predOpen: true,
    turns: '보통', led: true, slow: false,
    phase: 'ready', t: 0, run: null,
    last: null,            // 마지막으로 끝난 실험 { cond, tA, tB, vA, vB, mechA, mechB, elecB, led }
    runs: {},              // 조건별 기록 { '보통·연결': { cond, tB, vB, mechB, elecB, led } }
    did: { p2: false, p3: false, p4: false, p5: false },
    glow: 0,
  };
  let hum = null, wind = null;

  /* ───── 배치 ───── */
  let L = null;
  function layout() {
    const W = C.W, H = C.H;
    const floorY = H - 82, topY = Math.max(78, H * 0.15);
    const gB = { x: W * 0.725, w: W * 0.26 };
    L = {
      W, H, floorY, topY, len: floorY - topY,
      // (나) 관 오른쪽의 발광 다이오드·'회로 끊김' 꼬리표가 (나) 막대 판에 가리지 않게 판에서 떨어뜨림
      xA: W * 0.34, xB: Math.min(W * 0.585, gB.x - 124), tubeW: Math.max(26, Math.min(36, W * 0.04)),
      gA: { x: W * 0.025, w: W * 0.2 }, gB,
      magH: Math.max(24, Math.min(34, (floorY - topY) * 0.07)),
    };
    L.magW = L.tubeW - 8;
    L.barTop = floorY - L.len * 0.9;
  }
  C.onResize = layout;
  const yOf = depth => L.topY + depth * L.len;    // 자석 아랫면의 화면 y

  /* ───── 상태 ───── */
  const bOf = () => (S.led ? B_OF[S.turns] : 0);
  const condKey = (c = S) => `${c.turns}·${c.led ? '연결' : '끊음'}`;
  function cur() {
    if (S.phase === 'ready' || !S.run) return { a: { y: 0, v: 0, e: 0, done: false }, b: { y: 0, v: 0, e: 0, done: false } };
    return { a: at(S.run.trA, S.t), b: at(S.run.trB, S.t) };
  }
  const powerB = (s) => {
    if (!S.run || !S.run.b) return 0;
    const inC = s.y >= C1 && s.y < C2 && !s.done;
    return inC ? S.run.b * M * s.v * s.v : 0;
  };

  function start() {
    if (app.locked) return;
    if (S.phase === 'running') { lift(); return; }
    const b = bOf();
    S.run = { trA: simulate(0), trB: simulate(b), b, cond: { turns: S.turns, led: S.led }, slowAll: true, coil: false, maxP: 0, arrA: false, arrB: false, ledSaid: false };
    S.t = 0; S.phase = 'running';
    sound.swishDown();
    stopLoops();
    wind = sound.sweep(); wind.set(0.05);
    bubble($('#dropBubble'), '두 자석을 같은 순간에 놓았어요!', '', 1600);
    render(); mark();
  }
  function lift() {
    stopLoops();
    const was = S.phase;
    S.phase = 'ready'; S.t = 0; S.run = null; S.glow = 0;
    if (was === 'running') { sound.swishUp(); bubble($('#dropBubble'), '자석을 다시 관 위로 올렸어요', '', 1600); }
    render(); mark();
  }
  function stopLoops() { if (wind) { wind.stop(); wind = null; } if (hum) { hum.stop(); hum = null; } }

  function step(dt) {
    if (S.phase !== 'running') { if (S.glow > 0.001) { S.glow *= Math.exp(-dt * 1.6); if (S.glow < 0.01) S.glow = 0; C.dirty = true; } return; }
    const R = S.run;
    S.t += dt * (S.slow ? 0.1 : 1);
    const a = at(R.trA, S.t), b = at(R.trB, S.t);
    const inC = b.y >= C1 && b.y < C2 && !b.done;
    if (inC) { R.coil = true; if (!S.slow) R.slowAll = false; }
    const P = powerB(b);
    R.maxP = Math.max(R.maxP, P);
    // LED 밝기: 전환 빠르기에 비례 + 잔광(보통 빠르기에서도 눈에 보이게 실제 시간으로 천천히 꺼짐)
    const now = Math.min(1, P / 1.6);
    S.glow = Math.max(P > LED_ON_W ? Math.max(0.65, now) : now, S.glow * Math.exp(-dt * 1.6));
    if (P > LED_ON_W && !R.ledSaid) { R.ledSaid = true; sound.pling(5); }
    if (P > 0.01) {
      if (!hum) hum = ctx.loop({ freq: 110, type: 'sawtooth', lp: 380 });
      hum.set(Math.min(1, P / 1.6) * 0.5, 100 + P * 30);
    } else if (hum) { hum.stop(); hum = null; }
    if (wind) wind.set(Math.min(1, Math.max(a.v, b.v) / 4.5) * 0.5);
    if (a.done && !R.arrA) { R.arrA = true; ctx.sfx.land(0); }
    if (b.done && !R.arrB) { R.arrB = true; ctx.sfx.land(1); }
    if (R.arrA && R.arrB) finish();
    C.dirty = true;
    mark();
  }

  function finish() {
    const R = S.run;
    stopLoops();
    S.phase = 'done';
    const eA = energies(H0, R.trA.vArr), eB = energies(H0, R.trB.vArr);
    const led = R.maxP > LED_ON_W;
    S.last = { cond: condKey(R.cond), tA: r2(R.trA.tArr), tB: r2(R.trB.tArr), vA: r2(R.trA.vArr), vB: r2(R.trB.vArr), mechA: eA.mech, mechB: eB.mech, elecB: eB.elec, led };
    const k = condKey(R.cond);
    S.runs[k] = { cond: k, tB: S.last.tB, vB: S.last.vB, mechB: S.last.mechB, elecB: S.last.elecB, led };
    S.newKey = k;
    if (R.cond.turns === '보통' && R.cond.led) S.did.p2 = true;
    if (R.slowAll && R.coil) S.did.p3 = true;
    if (!R.cond.led) S.did.p4 = true;
    if (R.cond.turns === '많이' && R.cond.led) S.did.p5 = true;
    bubble($('#dropBubble'), '두 자석이 모두 바닥에 닿았어요 — 결과 표와 에너지 막대를 살펴봐요', 'ok', 3600);
    renderPanel(); render(); mark();
  }

  /* ───── 그리기 ───── */
  function render() {
    if (!C.visible()) return;
    if (!L || L.W !== C.W) layout();
    const g = C.g, { W, H } = L;
    C.dirty = false;
    g.clearRect(0, 0, W, H);
    // 배경: 실험실 벽과 실험대
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#f4f7fd'); bg.addColorStop(1, '#e6ebf5');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#d9cbb3'; g.fillRect(0, L.floorY, W, H - L.floorY);
    g.fillStyle = '#c4b292'; g.fillRect(0, L.floorY, W, 3);

    const s = cur();
    drawScale(g);
    drawTube(g, L.xA, '(가) 코일 없는 관', false, s.a);
    drawTube(g, L.xB, '(나) 코일을 감은 관', true, s.b);
    drawBars(g, L.gA, '(가)', s.a, false);
    drawBars(g, L.gB, '(나)', s.b, true);
    drawWatch(g, L.xA, s.a, 0);
    drawWatch(g, L.xB, s.b, 1);
    // 모형값 안내(0.49 J의 출처)
    const mx = (L.gA.x + L.gA.w + L.gB.x) / 2, mw = L.gB.x - (L.gA.x + L.gA.w) - 16;
    text(g, fitText(g, ['자석 질량 50 g · 낙하 높이 1.0 m · 공기 마찰 없음 (모형값)', '자석 50 g · 높이 1.0 m · 마찰 없음 (모형값)'], mw, 12.5, 700), mx, H - 12, { px: 12.5, w: 700, color: '#5a4a2e' });
    if (S.slow) { pill(g, '🐢 느리게 보기', (L.xA + L.xB) / 2, yOf(0.12), { px: 12.5, bg: '#2d3a5e', fg: '#fff' }); text(g, '화면 시간 1/10', (L.xA + L.xB) / 2, yOf(0.12) + 20, { px: 12, color: '#2d3a5e' }); }
  }

  function drawScale(g) {
    const x = L.xA - L.tubeW / 2 - 30;
    g.strokeStyle = '#8a96ad'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, L.topY); g.lineTo(x, L.floorY); g.stroke();
    for (let i = 0; i <= 10; i++) {
      const y = yOf(i / 10), big = i % 5 === 0;
      g.beginPath(); g.moveTo(x - (big ? 8 : 5), y); g.lineTo(x, y); g.stroke();
      if (big) text(g, (1 - i / 10).toFixed(1), x - 11, y, { px: 12, align: 'right', color: '#4d5a72' });
    }
    text(g, '높이(m)', x - 4, L.topY - 16, { px: 12, color: '#4d5a72' });
  }

  function drawTube(g, x, label, coil, st) {
    const tw = L.tubeW, top = L.topY - L.magH - 14, bot = L.floorY;
    text(g, label, x, top - 30, { px: 13.5, w: 800, color: coil ? '#7a3d0a' : '#263a73' });
    // 받침
    g.fillStyle = '#ffffff'; g.strokeStyle = '#c3cad8'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x - tw * 0.9, bot); g.lineTo(x - tw * 0.55, bot - 18); g.lineTo(x + tw * 0.55, bot - 18); g.lineTo(x + tw * 0.9, bot); g.closePath(); g.fill(); g.stroke();
    // 코일(뒤쪽 절반)
    if (coil) drawCoil(g, x, false);
    // 관
    const tg = g.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0);
    tg.addColorStop(0, 'rgba(190,215,240,.55)'); tg.addColorStop(0.25, 'rgba(255,255,255,.75)'); tg.addColorStop(0.6, 'rgba(210,228,245,.35)'); tg.addColorStop(1, 'rgba(160,190,225,.55)');
    g.fillStyle = tg; g.fillRect(x - tw / 2, top, tw, bot - 18 - top);
    g.strokeStyle = 'rgba(110,140,180,.8)'; g.lineWidth = 1.4;
    g.strokeRect(x - tw / 2, top, tw, bot - 18 - top);
    // 위 끝 날개 받침
    g.fillStyle = '#4f8fe0';
    g.beginPath(); g.moveTo(x - tw / 2 - 16, top + 2); g.lineTo(x - tw / 2, top - 6); g.lineTo(x + tw / 2, top - 6); g.lineTo(x + tw / 2 + 16, top + 2); g.lineTo(x + tw / 2, top + 6); g.lineTo(x - tw / 2, top + 6); g.closePath(); g.fill();
    // 자석
    drawMagnet(g, x, yOf(st.y), st.done);
    // 코일(앞쪽 절반) + LED
    if (coil) { drawCoil(g, x, true); drawLeds(g, x); }
  }

  function drawMagnet(g, x, yb, landed) {
    const w = L.magW, h = L.magH, y0 = Math.min(yb, L.floorY - 18) - h;
    rr(g, x - w / 2, y0, w, h / 2, 3); g.fillStyle = '#2f6fd8'; g.fill();
    rr(g, x - w / 2, y0 + h / 2, w, h / 2, 3); g.fillStyle = '#e04a3c'; g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.strokeRect(x - w / 2, y0, w, h);
    text(g, 'S', x, y0 + h / 4, { px: 12, w: 800, color: '#fff' });
    text(g, 'N', x, y0 + h * 0.75, { px: 12, w: 800, color: '#fff' });
    if (landed && !ctx.isLow()) { g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(x, y0 + h + 1, w * 0.7, 3, 0, 0, Math.PI * 2); g.fill(); }
  }

  function drawCoil(g, x, front) {
    const many = S.turns === '많이';
    const y1 = yOf(C1), y2 = yOf(C2), n = many ? 26 : 15, rx = L.tubeW / 2 + (many ? 9 : 5);
    g.lineWidth = many ? 3.2 : 2.6;
    for (let i = 0; i <= n; i++) {
      const y = y1 + (y2 - y1) * i / n;
      g.strokeStyle = front ? (i % 2 ? '#c06a2b' : '#d98a45') : '#8a4a1c';
      g.beginPath();
      if (front) g.ellipse(x, y, rx, 3.2, 0, 0, Math.PI); else g.ellipse(x, y, rx, 3.2, 0, Math.PI, Math.PI * 2);
      g.stroke();
    }
    if (front) {
      // 꼬리표
      const lx = x - rx - 8;
      text(g, '코일(구리선)', lx, y1 + 8, { px: 12.5, w: 800, color: '#8a4a1c', align: 'right' });
      text(g, '자석에 붙지 않아요', lx, y1 + 25, { px: 12, w: 600, color: '#7d6a58', align: 'right' });
    }
  }

  function drawLeds(g, x) {
    const many = S.turns === '많이', rx = L.tubeW / 2 + (many ? 9 : 5);
    const y1 = yOf(C1), y2 = yOf(C2), lx = x + rx + 30;
    const glow = S.led ? S.glow : 0;
    // 전선: 코일 위·아래 끝 → LED 기둥
    g.strokeStyle = '#4a5568'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x + rx, y1); g.lineTo(lx + 12, y1); g.lineTo(lx + 12, y1 + 10); g.stroke();
    g.beginPath(); g.moveTo(x + rx, y2); g.lineTo(lx + 12, y2);
    if (S.led) g.lineTo(lx + 12, y2 - 10);
    else { g.lineTo(lx + 12, y2 - 6); }
    g.stroke();
    if (!S.led) {
      // 벌어진 스위치
      const sy = y2 - 6;
      g.strokeStyle = '#d0453a'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(lx + 12, sy); g.lineTo(lx + 28, sy - 14); g.stroke();
      g.fillStyle = '#4a5568'; g.beginPath(); g.arc(lx + 12, sy, 3, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(lx + 12, sy - 20, 3, 0, Math.PI * 2); g.fill();
      pill(g, '회로 끊김', lx + 14, y2 + 18, { px: 12, bg: '#fde7e4', fg: '#a0281d', border: '#e7a39b' });
    }
    g.strokeStyle = '#4a5568'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(lx + 12, y1 + 10); g.lineTo(lx + 12, S.led ? y2 - 10 : y2 - 26); g.stroke();
    for (let i = 0; i < 4; i++) {
      const y = y1 + (y2 - y1) * (0.16 + i * 0.23);
      if (glow > 0.02 && !ctx.isLow()) {
        const r = 10 + 26 * glow;
        const gr = g.createRadialGradient(lx, y, 1, lx, y, r);
        gr.addColorStop(0, `rgba(255,236,120,${0.95 * glow})`); gr.addColorStop(1, 'rgba(255,220,80,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(lx, y, r, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = glow > 0.02 ? `rgb(255,${Math.round(200 + 50 * glow)},${Math.round(60 + 60 * glow)})` : '#c9ced8';
      g.strokeStyle = glow > 0.02 ? '#d9a514' : '#8a93a6'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(lx, y, 6.5, Math.PI, 0); g.lineTo(lx + 6.5, y + 6); g.lineTo(lx - 6.5, y + 6); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#4a5568'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(lx + 6.5, y + 2); g.lineTo(lx + 12, y + 2); g.stroke();
    }
    text(g, '발광 다이오드', lx + 2, y1 - 14, { px: 12, w: 800, color: '#6b5a10' });
  }

  function drawBars(g, grp, name, st, withElec) {
    const e = energies(st.y, st.v);
    const items = [['위치', e.pe, '#1aa3a3'], ['운동', e.ke, '#ef8a22'], ['역학적', e.mech, '#7a4fd0']];
    if (withElec) items.push(['전기', e.elec, '#4cb848']);
    const n = items.length, gap = 8, bw = Math.min(46, (grp.w - gap * (n - 1)) / n);
    const totalW = bw * n + gap * (n - 1), x0 = grp.x + (grp.w - totalW) / 2;
    const base = L.floorY, top = L.barTop, hMax = base - top;
    // 판
    rr(g, grp.x - 6, top - 46, grp.w + 12, base - top + (withElec ? 124 : 106), 12);
    g.fillStyle = 'rgba(255,255,255,.86)'; g.fill(); g.strokeStyle = '#d3dae7'; g.lineWidth = 1; g.stroke();
    text(g, `${name}의 에너지 (J)`, grp.x + grp.w / 2, top - 32, { px: 13.5, w: 800, color: '#263a73' });
    // 처음 역학적 에너지 점선
    g.setLineDash([5, 4]); g.strokeStyle = '#7a4fd0'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x0 - 4, top); g.lineTo(x0 + totalW + 4, top); g.stroke(); g.setLineDash([]);
    text(g, '처음 역학적 에너지 0.49 J', grp.x + grp.w / 2, top - 12, { px: 12, w: 700, color: '#5b3aa8' });
    items.forEach(([lab, v, col], i) => {
      const x = x0 + i * (bw + gap), h = hMax * Math.min(1, v / E0);
      g.fillStyle = '#eef1f7'; g.fillRect(x, top, bw, hMax);
      if (lab === '역학적') {
        // 역학적 = 위치 + 운동 (겹친 색)
        const hp = hMax * (e.pe / E0), hk = hMax * (e.ke / E0);
        g.fillStyle = '#1aa3a3'; g.fillRect(x, base - hp, bw, hp);
        g.fillStyle = '#ef8a22'; g.fillRect(x, base - hp - hk, bw, hk);
        g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(x + 1.5, base - h + 1.5, bw - 3, Math.max(0, h - 3));
      } else { g.fillStyle = col; g.fillRect(x, base - h, bw, h); }
      text(g, v.toFixed(2), x + bw / 2, base + 14, { px: 13, w: 800, color: '#1d2b4f' });
      text(g, lab, x + bw / 2, base + 31, { px: 12.5, w: 700, color: col === '#7a4fd0' ? '#5b3aa8' : col === '#4cb848' ? '#2f7d2a' : col === '#1aa3a3' ? '#137777' : '#b0600a' });
    });
    if (withElec) {
      text(g, `합계(역학적 + 전기) = ${(e.mech + e.elec).toFixed(2)} J`, grp.x + grp.w / 2, base + 50, { px: 12.5, w: 800, color: '#1d2b4f' });
      text(g, fitText(g, ['전기 = 전환된 양 (LED에서 빛·열로 바뀜)', '전기 = 전환된 양 (LED 빛·열로)', '전기 = 전환된 양'], grp.w + 6, 12, 600), grp.x + grp.w / 2, base + 67, { px: 12, w: 600, color: '#2f7d2a' });
    }
    else text(g, `역학적 에너지 = ${e.mech.toFixed(2)} J`, grp.x + grp.w / 2, base + 50, { px: 12.5, w: 800, color: '#1d2b4f' });
  }

  function drawWatch(g, x, st, i) {
    const R = S.run;
    const t = !R ? 0 : st.done ? (i ? R.trB.tArr : R.trA.tArr) : S.t;
    const v = !R ? 0 : st.v;
    const y = L.floorY + 24, w = 96, h = 40;
    let bgc = '#1f2a44', flag = '';
    if (R && st.done) {
      const ta = R.trA.tArr, tb = R.trB.tArr, same = Math.abs(ta - tb) < 0.005;
      const first = same || (i === 0 ? ta < tb : tb < ta);
      bgc = first ? '#1f8a4c' : '#d0731b'; flag = same ? '동시' : first ? '먼저' : '나중';
    }
    rr(g, x - w / 2, y - h / 2, w, h, 9); g.fillStyle = bgc; g.fill();
    text(g, `${['(가)', '(나)'][i]} ${t.toFixed(2)} s`, x, y - 8, { px: 13.5, w: 800, color: '#fff' });
    text(g, `${v.toFixed(2)} m/s`, x, y + 10, { px: 12.5, w: 700, color: '#dfe7ff' });
    if (flag) pill(g, `🚩 ${flag}`, x + w / 2 - 2, y - h / 2 - 12, { px: 12, bg: '#fff', fg: bgc, border: bgc, align: 'center' });
  }

  /* ───── 패널 ───── */
  const fmt2 = v => (v == null ? '-' : `${v.toFixed(2)}`);
  function renderPanel() {
    // 예상
    document.querySelectorAll('#predLed .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.predLed));
    document.querySelectorAll('#predFirst .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.predFirst));
    const both = S.predLed && S.predFirst;
    $('#predAsk').hidden = !!both && !S.predOpen;
    $('#predDone').hidden = !both || S.predOpen;
    $('#predLine').textContent = both ? `내 예상: 발광 다이오드 ${S.predLed} · 먼저 도착 ${S.predFirst}` : '';
    $('#predSub').textContent = S.last ? '실험 결과와 비교해 봐요' : '실험 전에 내 생각을 골라요';
    // 조건
    const run = S.phase === 'running';
    $('#tNormal').setAttribute('aria-pressed', S.turns === '보통'); $('#tMany').setAttribute('aria-pressed', S.turns === '많이');
    $('#ledOnBtn').setAttribute('aria-pressed', S.led); $('#ledOffBtn').setAttribute('aria-pressed', !S.led);
    ['#tNormal', '#tMany', '#ledOnBtn', '#ledOffBtn'].forEach(s => { $(s).disabled = run; });
    $('#slowBtn').setAttribute('aria-pressed', S.slow);
    const db = $('#dropBtn');
    db.classList.toggle('lift', run);
    db.innerHTML = run ? '⟲ 자석 다시 올리기' : S.slow ? '▶ 느리게 떨어뜨리기 <small class="kbd">스페이스</small>' : S.phase === 'done' ? '▶ 다시 떨어뜨리기 <small class="kbd">스페이스</small>' : '▶ 동시에 떨어뜨리기 <small class="kbd">스페이스</small>';
    $('#condSub').textContent = run ? '떨어지는 중에는 바꿀 수 없어요' : `지금 조건: 감은 수 ${S.turns} · ${S.led ? '연결' : '끊음'}`;
    // 결과(마지막 실험 또는 진행 중)
    const R = S.run, live = run && R;
    const A = live ? (R.arrA ? { t: r2(R.trA.tArr), v: r2(R.trA.vArr), m: energies(H0, R.trA.vArr).mech, e: 0 } : null) : S.last ? { t: S.last.tA, v: S.last.vA, m: S.last.mechA, e: 0 } : null;
    const B = live ? (R.arrB ? (() => { const e = energies(H0, R.trB.vArr); return { t: r2(R.trB.tArr), v: r2(R.trB.vArr), m: e.mech, e: e.elec }; })() : null) : S.last ? { t: S.last.tB, v: S.last.vB, m: S.last.mechB, e: S.last.elecB } : null;
    const put = (id, v, unit, d = 2) => { const el = $(id); el.textContent = v == null ? (live ? '…' : '-') : `${v.toFixed(d)} ${unit}`; el.classList.toggle('dim', v == null); };
    put('#rAt', A && A.t, 's'); put('#rAv', A && A.v, 'm/s'); put('#rAm', A && A.m, 'J'); put('#rAe', A && A.e, 'J');
    put('#rBt', B && B.t, 's'); put('#rBv', B && B.v, 'm/s'); put('#rBm', B && B.m, 'J'); put('#rBe', B && B.e, 'J');
    $('#resSub').textContent = live ? `떨어지는 중 · ${condKey(R.cond)}` : S.last ? `마지막 실험: 감은 수 ${S.last.cond.replace('·', ' · ')}` : '떨어뜨리면 나타나요 · 공기 마찰 없음';
    // 기록표
    const nowKey = condKey();
    $('#runBody').innerHTML = COND_KEYS.map(k => {
      const r = S.runs[k], fl = k === S.newKey ? ' class="new"' : '';
      const cells = r ? [`${fmt2(r.tB)} s`, `${r.vB.toFixed(2)} m/s`, `${fmt2(r.mechB)} J`, `${fmt2(r.elecB)} J`, r.led ? '💡 켜짐' : '꺼짐'] : ['-', '-', '-', '-', '-'];
      return `<tr class="${k === nowKey ? 'cur' : ''}"><th>${k}</th>${cells.map(c => `<td${r ? fl : ' class="dim"'}>${c}</td>`).join('')}</tr>`;
    }).join('');
    S.newKey = null;
  }

  /* ───── 조작 ───── */
  const guard = fn => (...a) => { if (!app.locked) fn(...a); };
  function setCond(k, v) {
    if (S.phase === 'running' || S[k] === v) return;
    S[k] = v;
    if (S.phase === 'done') { S.phase = 'ready'; S.run = null; S.t = 0; }
    sfx.tok(); renderPanel(); render(); mark();
  }
  function pickPred(k, v) {
    S[k] = v; sfx.tok();
    if (S.predLed && S.predFirst) S.predOpen = false;
    renderPanel(); mark();
  }
  function init() {
    $('#predLed').addEventListener('click', guard(e => { const b = e.target.closest('.chip'); if (b) pickPred('predLed', b.dataset.v); }));
    $('#predFirst').addEventListener('click', guard(e => { const b = e.target.closest('.chip'); if (b) pickPred('predFirst', b.dataset.v); }));
    $('#predEdit').addEventListener('click', guard(() => { S.predOpen = true; sfx.tok(); renderPanel(); }));
    $('#tNormal').addEventListener('click', guard(() => setCond('turns', '보통')));
    $('#tMany').addEventListener('click', guard(() => setCond('turns', '많이')));
    $('#ledOnBtn').addEventListener('click', guard(() => { setCond('led', true); }));
    $('#ledOffBtn').addEventListener('click', guard(() => { setCond('led', false); }));
    $('#slowBtn').addEventListener('click', guard(() => {
      S.slow = !S.slow; sfx.tok();
      if (S.slow && S.phase !== 'running') {
        bubble($('#dropBubble'), '🐢 느리게 보기를 켰어요 — [▶ 느리게 떨어뜨리기]를 누르면 1/10 빠르기로 떨어져요', '', 3200);
        const db = $('#dropBtn'); db.classList.remove('nudge'); void db.offsetWidth; db.classList.add('nudge');
      } else if (S.slow) bubble($('#dropBubble'), '🐢 지금부터 1/10 빠르기로 보여요', '', 1800);
      renderPanel(); render(); mark();
    }));
    $('#dropBtn').addEventListener('click', guard(() => { start(); renderPanel(); }));
    // 무대를 눌러도 떨어뜨리기(관 위 자석 근처)
    C.cv.addEventListener('pointerdown', guard(e => {
      const p = C.local(e);
      if (S.phase !== 'running' && p.y < L.topY + 30 && p.y > L.topY - 80 && (Math.abs(p.x - L.xA) < 40 || Math.abs(p.x - L.xB) < 40)) { start(); renderPanel(); }
    }));
    layout(); renderPanel();
  }
  let kbdNav = false;   // 마지막으로 포커스를 옮긴 것이 Tab 키인지
  window.addEventListener('keydown', e => { if (e.key === 'Tab') kbdNav = true; }, true);
  window.addEventListener('pointerdown', () => { kbdNav = false; }, true);
  function onKey(e) {
    if (e.code !== 'Space' || e.repeat) return;
    const t = e.target;
    if (t.closest && t.closest('input, textarea, select, summary')) return;
    const btn = t.closest && t.closest('button');
    // 키보드(Tab)로 고른 단추는 그 단추를 누르고, 마우스·손가락으로 누른 뒤 남은 포커스는 무시하고 떨어뜨리기
    if (btn && kbdNav) return;
    e.preventDefault(); if (btn) btn.blur();
    start(); renderPanel();
  }
  function reset() {
    lift();
    Object.assign(S, { turns: '보통', led: true, slow: false, last: null, runs: {}, phase: 'ready', run: null, t: 0 });
    renderPanel(); render();
  }

  /* ───── 상태·저장 ───── */
  function bridge() {
    const l = S.last;
    return {
      predLed: S.predLed, predFirst: S.predFirst, turnsLevel: S.turns, ledConnected: S.led, slowView: S.slow,
      dropRunning: S.phase === 'running',
      tA: l ? l.tA : null, tB: l ? l.tB : null, vA: l ? l.vA : null, vB: l ? l.vB : null,
      mechB: l ? l.mechB : null, elecB: l ? l.elecB : null, totalB: l ? r2(l.mechB + l.elecB) : null, ledOn: l ? l.led : false,
      runs: COND_KEYS.filter(k => S.runs[k]).map(k => { const { cond, ...r } = S.runs[k]; return { 조건: k, ...r }; }),
    };
  }
  function snapshot() { return { predLed: S.predLed, predFirst: S.predFirst, turns: S.turns, led: S.led, slow: S.slow, runs: S.runs, last: S.last, did: S.did }; }
  function restore(d) {
    if (!d) return;
    ['predLed', 'predFirst', 'turns', 'led', 'slow'].forEach(k => { if (d[k] !== undefined) S[k] = d[k]; });
    if (!B_OF[S.turns]) S.turns = '보통';
    S.runs = d.runs || {}; S.last = d.last || null; S.did = { ...S.did, ...(d.did || {}) };
    S.predOpen = !(S.predLed && S.predFirst);
  }
  /** 화면 좌표: 코일 가운데, 관 위 자석 */
  const coilPoint = () => (L && C.visible() ? C.client(L.xB, (yOf(C1) + yOf(C2)) / 2) : null);
  function setQuality() { C.fit(); }
  function onShow() { C.fit(); render(); }
  function pause(p) { if (p) { if (wind) wind.pause(true); if (hum) hum.set(0, 110); } else if (wind) wind.pause(false); }

  return { S, lay: () => L, init, step, render, renderPanel, onKey, reset, bridge, snapshot, restore, coilPoint, setQuality, onShow, pause, C, stopLoops,
    needsDraw: () => C.dirty || S.phase === 'running' };
}
