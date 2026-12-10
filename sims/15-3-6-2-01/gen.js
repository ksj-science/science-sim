// ② 손발전기 — 손발전기 A·B 사이에 (스위치 1 + 꼬마전구), (스위치 2 + 버저)를 병렬로 연결
//  모형(설계서 '시뮬레이터 → 수치'): A에 넣어 준 역학적 에너지 = 100(상대값, 10회 기준)
//  나뉨 [열에너지, 빛에너지, 소리 에너지, B의 역학적 에너지] — 스위치 조합별 표
//  B가 돈 횟수 = A 돌린 횟수 × (B의 역학적 에너지 ÷ 100)
import { makeCanvas, rr, text, pill, font } from './cv.js';

export const COMBOS = ['둘 다 연다', '1만 닫는다', '2만 닫는다', '둘 다 닫는다'];
export const SPLIT = [[20, 0, 0, 80], [20, 40, 0, 40], [20, 0, 20, 60], [20, 35, 15, 30]];
export const CHIPS = ['빛에너지', '소리 에너지', '역학적 에너지', '화학 에너지', '열에너지'];
const SLOT_NAMES = ['꼬마전구', '버저', '손발전기 B'];
const FLOW_TITLE = '에너지 흐름도 — A를 10회 돌릴 때 (상대값)';
const TURN = 360, FULL = 3600, AUTO_DEG_S = 450;   // 자동: 1바퀴 0.8초

export function createGen(ctx) {
  const { app, sfx, sound, mark, bubble } = ctx;
  const $ = s => document.querySelector(s);
  const C = makeCanvas($('#genCv'), ctx.isLow);
  const S = {
    sw1: false, sw2: false, ang: 0, auto: false, speed: 0, rec: [null, null, null, null],
    labels: ['', '', ''], sel: null, flowShown: 0, phase: 0, newRec: -1,
  };
  const combo = () => (S.sw1 ? (S.sw2 ? 3 : 1) : (S.sw2 ? 2 : 0));
  const split = () => SPLIT[combo()];
  const turning = () => S.ang > 0 && S.ang < FULL;
  const aTurns = () => Math.floor(S.ang / TURN + 1e-9);
  /** 화면 표시: A·B 모두 소수 첫째 자리(같은 방식) */
  const aShow = () => (Math.floor(S.ang / TURN * 10 + 1e-6) / 10).toFixed(1);
  const bTurns = () => Math.round((S.ang / TURN) * split()[3] / 100 * 10) / 10;
  const allRec = () => S.rec.every(v => v != null);
  /** 흐름도 글자: [덧셈 줄 1, 덧셈 줄 2, 열에너지 이름] */
  const flowEq = () => {
    const [heat, light, snd, bm] = split();
    return [`역학적 에너지 100 = 열에너지 ${heat} + 전기 에너지 ${100 - heat}`,
      `전기 에너지 ${100 - heat} = 꼬마전구에서 ${light} + 버저에서 ${snd} + 손발전기 B에서 ${bm}`,
      `열에너지 ${heat} (손발전기·전선)`];
  };

  /* ───── 배치 ───── */
  let L = null;
  function layout() {
    const W = C.W, H = C.H, cH = Math.round(H * 0.55);
    L = { W, H, cH, top: cH * 0.2, bot: cH * 0.9, xA: W * 0.13, xB: W * 0.87, x1: W * 0.40, x2: W * 0.60,
      gy: cH * 0.55, R: Math.max(26, Math.min(44, cH * 0.15)) };
    L.bodyW = Math.max(60, Math.min(86, W * 0.1)); L.bodyH = (L.bot - L.top) * 0.62;
    L.swY = cH * 0.36; L.devY = cH * 0.68;
    // 흐름도 — 머리 줄(제목·덧셈 줄 1) / 그림 / 바닥 줄(열에너지·덧셈 줄 2). 글자끼리 겹치지 않게 너비를 재서 줄을 나눔
    const fy = cH + 6, fH = H - fy;
    const eqs = flowEq();
    const g = C.g, wOf = (s, px, w) => { font(g, px, w); return g.measureText(s).width; };
    const wTitle = wOf(FLOW_TITLE, 13.5, 800), wEq1 = wOf(eqs[0], 13, 700), wEq2 = wOf(eqs[1], 13, 700), wHeat = wOf(eqs[2], 13, 700);
    const xA = W * 0.15;
    const heatX = xA - 10;                       // 열에너지 띠 왼쪽(대략)
    const rows = { eq1Top: wTitle + wEq1 + 40 <= W, eq2Bot: heatX + wHeat + wEq2 + 30 <= W };
    let top = fy + 4 + 18, bot = H - 4;
    if (!rows.eq1Top) top += 18;                  // 덧셈 줄 1을 제목 아래 줄로
    if (!rows.eq2Bot) top += 18;                  // 덧셈 줄 2를 머리 쪽으로
    bot -= 20;                                    // 바닥 줄(열에너지 이름)
    const dh = Math.max(60, bot - top);
    L.f = { y0: fy, h: fH, rows, top, bot, k: Math.min(dh * 0.34, 64) / 100, ym: top + dh * 0.5,
      x0: W * 0.02, xA, xL: W * 0.33, xZ: W * 0.39, xB: W * 0.70,
      yL: top + 16, yZ: top + dh - 16, xLn: W * 0.465, xZn: W * 0.515, end: W * 0.985 };
    L.slots = [
      { x: W * 0.575, y: L.f.yL, w: W * 0.135, h: 30 },
      { x: W * 0.60, y: L.f.yZ, w: W * 0.135, h: 30 },
      { x: W * 0.80, y: L.f.ym, w: W * 0.135, h: 30 },
    ];
  }
  C.onResize = layout;

  /* ───── 그리기 ───── */
  function render() {
    if (!C.visible()) return;
    layout();
    const g = C.g, { W, H } = L;
    C.dirty = false;
    g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, L.cH);
    bg.addColorStop(0, '#f6f8fd'); bg.addColorStop(1, '#e9eef8');
    g.fillStyle = bg; g.fillRect(0, 0, W, L.cH);
    g.fillStyle = '#fbfcff'; g.fillRect(0, L.cH, W, H - L.cH);
    g.strokeStyle = '#d6dce8'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, L.cH + 0.5); g.lineTo(W, L.cH + 0.5); g.stroke();
    drawCircuit(g);
    drawFlow(g);
  }

  function wire(g, pts, live) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = '#e2b52c'; g.lineWidth = 4;
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    if (live && S.speed > 5 && !ctx.isLow()) {
      g.setLineDash([2, 16]); g.lineDashOffset = -S.phase;
      g.strokeStyle = '#3657c9'; g.lineWidth = 4;
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      g.setLineDash([]);
    }
  }

  function drawCircuit(g) {
    const { xA, xB, x1, x2, top, bot, gy, bodyH } = L;
    const gTop = gy - bodyH / 2, gBot = gy + bodyH / 2;
    // 전선(병렬): 위·아래 줄
    wire(g, [[xA, gTop], [xA, top], [xB, top], [xB, gTop]], true);
    wire(g, [[xA, gBot], [xA, bot], [xB, bot], [xB, gBot]], true);
    // 갈래 1·2
    [[x1, S.sw1], [x2, S.sw2]].forEach(([x, on]) => {
      wire(g, [[x, top], [x, L.swY - 18]], on);
      wire(g, [[x, L.swY + 18], [x, L.devY - 20]], on);
      wire(g, [[x, L.devY + 20], [x, bot]], on);
    });
    [[xA, top], [xB, top], [x1, top], [x2, top], [xA, bot], [xB, bot], [x1, bot], [x2, bot]].forEach(([x, y]) => { g.fillStyle = '#b48a12'; g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); });
    drawSwitch(g, x1, L.swY, S.sw1, '스위치 1');
    drawSwitch(g, x2, L.swY, S.sw2, '스위치 2');
    drawLamp(g, x1, L.devY);
    drawBuzzer(g, x2, L.devY);
    drawGen(g, xA, gy, S.ang, 'A', true);
    drawGen(g, xB, gy, S.ang * split()[3] / 100, 'B', false);
    // 위 꼬리표
    pill(g, `A 돌린 횟수 ${aShow()}/10회`, xA + 20, top - 20, { px: 13, bg: '#23409e', fg: '#fff' });
    pill(g, `B가 돈 횟수 ${bTurns().toFixed(1)}회`, xB - 20, top - 20, { px: 13, bg: '#b24a12', fg: '#fff' });
    text(g, '병렬 연결', (x1 + x2) / 2, top - 20, { px: 12.5, w: 700, color: '#6b778c' });
  }

  function drawSwitch(g, x, y, on, name) {
    const a = on ? 0 : -0.75;
    g.fillStyle = '#7a8597'; g.beginPath(); g.arc(x, y - 18, 4.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x, y + 18, 4.5, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(x, y + 18); g.rotate(a);
    g.strokeStyle = on ? '#2f7d4f' : '#c0392b'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -38); g.stroke();
    g.fillStyle = '#26324d'; g.beginPath(); g.arc(0, -40, 5, 0, Math.PI * 2); g.fill();
    g.restore();
    text(g, name, x + 14, y - 4, { px: 13, w: 800, color: '#26324d', align: 'left' });
    pill(g, on ? '닫힘' : '열림', x + 14 + 30, y + 16, { px: 12, bg: on ? '#2f9a5c' : '#eef1f6', fg: on ? '#fff' : '#5b6577' });
  }

  function drawLamp(g, x, y) {
    const lit = S.sw1 && S.speed > 5 ? Math.min(1, S.speed / 500) : 0;
    if (lit > 0 && !ctx.isLow()) {
      const r = 22 + 30 * lit, gr = g.createRadialGradient(x, y - 4, 2, x, y - 4, r);
      gr.addColorStop(0, `rgba(255,240,140,${0.9 * lit})`); gr.addColorStop(1, 'rgba(255,220,80,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y - 4, r, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#9aa3b5'; g.fillRect(x - 8, y + 8, 16, 12);
    g.fillStyle = lit > 0 ? `rgba(255,${235 + 20 * lit},${150 - 60 * lit},.95)` : 'rgba(230,238,250,.9)';
    g.strokeStyle = '#7d8aa3'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(x, y - 4, 15, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = lit > 0 ? '#d97706' : '#7d8aa3'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x - 5, y + 8); g.lineTo(x - 4, y - 6); g.lineTo(x, y - 1); g.lineTo(x + 4, y - 6); g.lineTo(x + 5, y + 8); g.stroke();
    text(g, '꼬마전구', x - 24, y, { px: 13, w: 800, color: '#26324d', align: 'right' });
  }

  function drawBuzzer(g, x, y) {
    const on = S.sw2 && S.speed > 5 ? Math.min(1, S.speed / 500) : 0;
    if (on > 0) {
      g.strokeStyle = `rgba(26,150,160,${0.6 * on})`; g.lineWidth = 2;
      for (let i = 1; i <= 3; i++) { const r = 20 + i * 7 + ((S.phase / 4) % 7); g.beginPath(); g.arc(x, y, r, -0.6, 0.6); g.stroke(); g.beginPath(); g.arc(x, y, r, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); }
    }
    const jx = on > 0 ? Math.sin(S.phase * 1.7) * 1.2 * on : 0;
    g.fillStyle = '#2a3142'; g.beginPath(); g.arc(x + jx, y, 17, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#444d63'; g.beginPath(); g.arc(x + jx, y, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#11151f'; g.beginPath(); g.arc(x + jx, y, 3.5, 0, Math.PI * 2); g.fill();
    text(g, '버저', x + 26, y, { px: 13, w: 800, color: '#26324d', align: 'left' });
  }

  function drawGen(g, x, y, angDeg, name, isA) {
    const w = L.bodyW, h = L.bodyH, R = L.R;
    // 몸통(노란 투명)
    rr(g, x - w / 2, y - h / 2, w, h, 14);
    g.fillStyle = 'rgba(255,214,90,.55)'; g.fill(); g.strokeStyle = '#c99a17'; g.lineWidth = 2; g.stroke();
    // 속 톱니
    const ga = angDeg * Math.PI / 180 * 3;
    g.save(); g.translate(x, y + h * 0.18); g.rotate(ga);
    g.fillStyle = 'rgba(150,110,20,.55)';
    for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.fillRect(-3, -15, 6, 6); }
    g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.fill();
    g.restore();
    text(g, `손발전기 ${name}`, x, y + h / 2 + 15, { px: 13.5, w: 800, color: isA ? '#23409e' : '#8a3a0e' });
    // 손잡이 궤도
    const cx = x, cy = y - h * 0.12;
    g.setLineDash([4, 5]); g.strokeStyle = isA ? 'rgba(54,87,201,.55)' : 'rgba(140,90,40,.4)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    const a = angDeg * Math.PI / 180 - Math.PI / 2;
    const kx = cx + Math.cos(a) * R, ky = cy + Math.sin(a) * R;
    g.strokeStyle = '#2f6b3a'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(kx, ky); g.stroke();
    g.fillStyle = '#2f6b3a'; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4caf50'; g.strokeStyle = '#1f5a28'; g.lineWidth = 2;
    g.beginPath(); g.arc(kx, ky, 11, 0, Math.PI * 2); g.fill(); g.stroke();
    if (isA && S.ang === 0 && !S.auto) {
      // 돌리는 방향 화살표
      g.strokeStyle = '#e0901a'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, R + 12, -Math.PI / 2 + 0.25, -Math.PI / 2 + 1.25); g.stroke();
      const ea = -Math.PI / 2 + 1.25, ex = cx + Math.cos(ea) * (R + 12), ey = cy + Math.sin(ea) * (R + 12);
      g.fillStyle = '#e0901a'; g.beginPath(); g.moveTo(ex + 6, ey - 4); g.lineTo(ex - 2, ey + 8); g.lineTo(ex - 7, ey - 4); g.closePath(); g.fill();
    }
    if (isA) { L.knob = { x: kx, y: ky }; L.cc = { x: cx, y: cy }; }
  }

  /* 흐름도: 띠 폭 = 에너지 상대값 */
  function band(g, x1, y1, x2, y2, th, color) {
    // (x1,y1)·(x2,y2) = 띠 윗변 시작·끝, 가로 방향 접선
    if (th <= 0) return;
    const mx = (x1 + x2) / 2;
    g.beginPath();
    g.moveTo(x1, y1); g.bezierCurveTo(mx, y1, mx, y2, x2, y2);
    g.lineTo(x2, y2 + th); g.bezierCurveTo(mx, y2 + th, mx, y1 + th, x1, y1 + th);
    g.closePath(); g.fillStyle = color; g.fill();
  }
  function arrowHead(g, x, y, th, color) {
    const s = Math.max(8, th * 0.6);
    g.fillStyle = color; g.beginPath(); g.moveTo(x, y - th / 2 - s * 0.4); g.lineTo(x + s, y); g.lineTo(x, y + th / 2 + s * 0.4); g.closePath(); g.fill();
  }
  function node(g, x, y, label, w, h, col) {
    rr(g, x - w / 2, y - h / 2, w, h, 9); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
    text(g, label, x, y, { px: 13, w: 800, color: '#26324d' });
  }
  function drawFlow(g) {
    const F = L.f, k = F.k, [heat, light, snd, bm] = split();
    const PINK = '#e8689a', GREEN = '#59b84d', GREY = '#a3abb9', ORANGE = '#f29a2e', TEAL = '#25a5a8';
    const eqs = flowEq();
    text(g, FLOW_TITLE, 10, F.y0 + 14, { px: 13.5, w: 800, color: '#263a73', align: 'left' });
    let hy = F.y0 + 14;
    if (F.rows.eq1Top) text(g, eqs[0], L.W - 10, hy, { px: 13, w: 700, color: '#33405a', align: 'right' });
    else { hy += 18; text(g, eqs[0], L.W - 10, hy, { px: 13, w: 700, color: '#33405a', align: 'right' }); }
    if (F.rows.eq2Bot) text(g, eqs[1], L.W - 10, L.H - 13, { px: 13, w: 700, color: '#2f6b2a', align: 'right' });
    else { hy += 18; text(g, eqs[1], L.W - 10, hy, { px: 13, w: 700, color: '#2f6b2a', align: 'right' }); }
    const p = Math.max(0, Math.min(1, S.flowShown));
    const draw = (alpha) => {
      g.globalAlpha = alpha;
      const t100 = 100 * k, t80 = (100 - heat) * k, ym = F.ym;
      const nW = Math.max(64, L.W * 0.085), nH = Math.max(30, t100 + 8);
      // 역학적 에너지 → A
      g.fillStyle = PINK; g.fillRect(F.x0, ym - t100 / 2, F.xA - F.x0 - nW / 2, t100);
      // A → 열에너지(아래)
      const ht = heat * k, hx = F.xA - ht / 2;
      g.fillStyle = GREY; g.fillRect(hx, ym + nH / 2 - 2, ht, F.bot + 2 - (ym + nH / 2));
      // A → 전기 에너지
      const eTop = ym - t80 / 2;
      g.fillStyle = GREEN;
      g.fillRect(F.xA + nW / 2, eTop, F.xL - F.xA - nW / 2, t80);
      // 빛 갈래(위) / 남은 띠
      const lt = light * k, st = snd * k, bt = bm * k;
      band(g, F.xL, eTop, F.xLn - 40, F.yL - lt / 2, lt, GREEN);
      g.fillStyle = GREEN; g.fillRect(F.xL, eTop + lt, F.xZ - F.xL, t80 - lt);
      band(g, F.xZ, eTop + t80 - st, F.xZn - 30, F.yZ - st / 2, st, GREEN);
      const bTop = eTop + lt;
      band(g, F.xZ, bTop, F.xB - 46, ym - bt / 2, bt, GREEN);
      // 출력 화살표
      const out = (x1, x2, y, th, col) => { if (th <= 0) return; g.fillStyle = col; g.fillRect(x1, y - th / 2, x2 - x1 - 8, th); arrowHead(g, x2 - 10, y, th, col); };
      out(F.xLn + 32, L.slots[0].x - 4, F.yL, Math.max(lt, 0), ORANGE);
      out(F.xZn + 26, L.slots[1].x - 4, F.yZ, Math.max(st, 0), TEAL);
      out(F.xB + 46, L.slots[2].x - 4, ym, Math.max(bt, 0), PINK);
      g.globalAlpha = 1;
    };
    // 흐린 전체 → 돌린 만큼 진하게(왼쪽부터 차오름)
    draw(0.18);
    if (p > 0) { g.save(); g.beginPath(); g.rect(0, F.top - 30, F.x0 + (L.W - F.x0) * p, L.H); g.clip(); draw(1); g.restore(); }
    // 마디·이름
    const nW = Math.max(64, L.W * 0.085), ym = F.ym;
    node(g, F.xA, ym, '손발전기 A', nW + 10, Math.max(30, 100 * k + 8), '#23409e');
    node(g, F.xLn, F.yL, '꼬마전구', 64, 28, light ? '#d48a12' : '#c4cad6');
    node(g, F.xZn, F.yZ, '버저', 52, 28, snd ? '#1e8e91' : '#c4cad6');
    node(g, F.xB, ym, '손발전기 B', nW + 10, 34, '#8a3a0e');
    text(g, '역학적 에너지 100', F.x0 + 4, ym - 100 * k / 2 - 10, { px: 13, w: 800, color: '#b23a6c', align: 'left' });
    text(g, eqs[2], F.xA - heat * k / 2, L.H - 13, { px: 13, w: 700, color: '#5b6577', align: 'left' });
    // 전기 에너지 이름: A와 갈래 사이 띠 위(흰 테두리 글자)
    text(g, `전기 에너지 ${100 - heat}`, (F.xA + nW / 2 + 5 + F.xL) / 2, ym, { px: 13, w: 800, color: '#1f5e1b', stroke: 'rgba(255,255,255,.92)' });
    // 빈칸(이름표 자리)
    const vals = [light, snd, bm], cols = ['#d48a12', '#1e8e91', '#c2477a'];
    L.slots.forEach((s, i) => {
      const lab = S.labels[i];
      rr(g, s.x, s.y - s.h / 2, s.w, s.h, 8);
      if (lab) { g.fillStyle = '#fff'; g.fill(); g.strokeStyle = cols[i]; g.lineWidth = 2; g.stroke(); }
      else {
        g.fillStyle = S.sel != null && allRec() ? '#fff5d6' : '#f7f8fb'; g.fill();
        g.setLineDash([5, 4]); g.strokeStyle = S.sel != null && allRec() ? '#e0901a' : '#9aa6bd'; g.lineWidth = 1.6; g.stroke(); g.setLineDash([]);
      }
      text(g, lab || '?', s.x + s.w / 2, s.y, { px: 13, w: 800, color: lab ? cols[i] : '#7b879c' });
      text(g, String(vals[i]), s.x + s.w + 6, s.y, { px: 13.5, w: 800, color: vals[i] ? '#1d2b4f' : '#9aa6bd', align: 'left' });
    });
  }

  /* ───── 패널 ───── */
  function renderPanel() {
    $('#sw1Btn').setAttribute('aria-pressed', S.sw1); $('#sw2Btn').setAttribute('aria-pressed', S.sw2);
    $('#sw1St').textContent = S.sw1 ? '닫힘' : '열림'; $('#sw2St').textContent = S.sw2 ? '닫힘' : '열림';
    $('#swSub').textContent = turning() ? '다 돌린 뒤 바꿔요' : `지금: ${COMBOS[combo()]}`;
    $('#aCount').textContent = `${aShow()}/10회`;
    $('#aBar').style.width = `${Math.min(100, S.ang / FULL * 100)}%`;
    $('#bCount').textContent = `${bTurns().toFixed(1)}회`;
    $('#autoBtn').textContent = S.auto ? '⏸ 자동 멈추기' : '↻ 10회 자동으로 돌리기';
    $('#autoBtn').disabled = S.ang >= FULL;
    $('#againBtn').disabled = S.ang === 0;
    const c = combo();
    $('#recBody').innerHTML = COMBOS.map((n, i) => `<tr class="${i === c ? 'cur' : ''}"><th>${n}</th><td class="${S.rec[i] == null ? 'dim' : ''}${i === S.newRec ? ' new' : ''}">${S.rec[i] == null ? '-' : S.rec[i] + '회'}</td></tr>`).join('');
    S.newRec = -1;
    // 이름표
    const on = allRec(), tray = $('#chipTray');
    tray.classList.toggle('off', !on);
    $('#trayLabel').textContent = on ? '이름표를 흐름도의 ? 칸에 끌어 놓아요' : '🔒 네 조합을 모두 해 보면 열려요';
    const used = new Set(S.labels.filter(Boolean));
    $('#tchips').innerHTML = CHIPS.map(n => `<button class="echip${used.has(n) ? ' used' : ''}" data-chip="${n}" aria-pressed="${S.sel === n}" ${on && !used.has(n) ? '' : 'disabled'}>${n}</button>`).join('');
  }

  /* ───── 돌리기 ───── */
  function addAngle(d) {
    if (d <= 0 || S.ang >= FULL || app.locked) return;
    const before = S.ang, bBefore = before * split()[3] / 100;
    S.ang = Math.min(FULL, S.ang + d);
    const bAfter = S.ang * split()[3] / 100;
    if (Math.floor(S.ang / TURN) > Math.floor(before / TURN)) sfx.ratchet();
    if (Math.floor(bAfter / TURN) > Math.floor(bBefore / TURN)) sfx.btick();
    if (S.ang >= FULL) complete();
    C.dirty = true; mark();
  }
  function complete() {
    S.auto = false;
    const c = combo();
    S.rec[c] = Math.round(10 * SPLIT[c][3] / 100);
    S.newRec = c;
    sfx.ding();
    bubble($('#genBubble'), `A를 10회 돌렸어요 — 기록표 '${COMBOS[c]}' 칸에 B가 돈 횟수가 들어갔어요`, 'ok', 3200);
    renderPanel(); mark();
  }
  let buzz = null;
  function step(dt) {
    if (S.auto) addAngle(AUTO_DEG_S * dt);
    const target = S.auto ? AUTO_DEG_S : S.dragRate || 0;
    S.dragRate = (S.dragRate || 0) * Math.exp(-dt * 8);
    S.speed += (target - S.speed) * (1 - Math.exp(-dt * 10));
    if (S.speed < 1) S.speed = 0;
    S.phase += S.speed * dt * 0.12;
    const fs = S.ang / FULL;
    if (Math.abs(S.flowShown - fs) > 0.001) { S.flowShown += (fs - S.flowShown) * (1 - Math.exp(-dt * 8)); C.dirty = true; }
    const want = S.sw2 && S.speed > 20;
    if (want && !buzz) buzz = ctx.loop({ freq: 620, type: 'square', lp: 2400 });
    if (buzz) { if (want) buzz.set(Math.min(1, S.speed / 450) * 0.35, 620); else { buzz.stop(); buzz = null; } }
    if (S.speed > 0) C.dirty = true;
    $('#bCount').textContent = `${bTurns().toFixed(1)}회`;
    if (S.speed > 0 || S.auto) { $('#aCount').textContent = `${aShow()}/10회`; $('#aBar').style.width = `${Math.min(100, S.ang / FULL * 100)}%`; }
  }
  function stopLoops() { if (buzz) { buzz.stop(); buzz = null; } }
  function resetTurns(quiet) {
    S.ang = 0; S.auto = false; S.speed = 0; S.flowShown = 0;
    if (!quiet) { sound.softLow(); }
    renderPanel(); C.dirty = true; mark();
  }
  function toggleSw(i) {
    if (turning()) { sfx.wrong(); bubble($('#genBubble'), '돌리는 중에는 스위치를 바꿀 수 없어요 — 다 돌린 뒤 바꿔요', 'warn', 2600); return; }
    if (i === 1) S.sw1 = !S.sw1; else S.sw2 = !S.sw2;
    sound.switchClick();
    if (S.ang > 0) resetTurns(true);
    renderPanel(); C.dirty = true; mark();
  }

  /* ───── 이름표 놓기 ───── */
  function place(chip, i) {
    if (!allRec() || S.labels[i]) return false;
    const ok = (i === 0 && chip === CHIPS[0]) || (i === 1 && chip === CHIPS[1]) || (i === 2 && chip === CHIPS[2]);
    if (ok) {
      S.labels[i] = chip; S.sel = null; sfx.ding();
      bubble($('#genBubble'), `${SLOT_NAMES[i]}에서 ${chip}로 전환돼요`, 'ok', 2400);
    } else {
      sfx.wrong();
      bubble($('#genBubble'), `다시 생각해 봐요 — ${SLOT_NAMES[i]}에서는 어떤 에너지가 나오나요?`, 'warn', 2600);
    }
    renderPanel(); C.dirty = true; mark();
    return ok;
  }
  function slotAt(p) { return L ? L.slots.findIndex(s => p.x >= s.x - 6 && p.x <= s.x + s.w + 6 && p.y >= s.y - s.h / 2 - 8 && p.y <= s.y + s.h / 2 + 8) : -1; }

  let drag = null;   // 손잡이 끌기
  let cdrag = null;  // 이름표 끌기
  function init() {
    $('#sw1Btn').addEventListener('click', () => !app.locked && toggleSw(1));
    $('#sw2Btn').addEventListener('click', () => !app.locked && toggleSw(2));
    $('#autoBtn').addEventListener('click', () => {
      if (app.locked || S.ang >= FULL) return;
      S.auto = !S.auto; sfx.tok();
      if (S.auto && app.paused) ctx.unpause();
      renderPanel(); mark();
    });
    $('#againBtn').addEventListener('click', () => { if (!app.locked) { resetTurns(); bubble($('#genBubble'), 'A 돌린 횟수를 0으로 돌렸어요', '', 1600); } });
    const cv = C.cv;
    cv.addEventListener('pointerdown', e => {
      if (app.locked || !L) return;
      const p = C.local(e);
      // 이름표 고른 뒤 빈칸 누르기
      const si = slotAt(p);
      if (si >= 0 && S.sel) { place(S.sel, si); return; }
      // 스위치 누르기
      for (const [x, i] of [[L.x1, 1], [L.x2, 2]]) if (Math.abs(p.x - x) < 34 && Math.abs(p.y - L.swY) < 34) { toggleSw(i); return; }
      // A 손잡이
      const dx = p.x - L.cc.x, dy = p.y - L.cc.y, r = Math.hypot(dx, dy);
      if (r < L.R + 34) {
        if (S.ang >= FULL) { bubble($('#genBubble'), '10회를 다 돌렸어요 — [다시 하기]를 누르거나 스위치를 바꿔요', '', 2400); sound.softLow(); return; }
        S.auto = false;
        drag = { id: e.pointerId, a: Math.atan2(dy, dx), t: performance.now() };
        cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing';
        if (app.paused) ctx.unpause();
        renderPanel();
      }
    });
    cv.addEventListener('pointermove', e => {
      if (!L) return;
      if (!drag) {
        const p = C.local(e), r = L.cc ? Math.hypot(p.x - L.cc.x, p.y - L.cc.y) : 999;
        cv.style.cursor = r < L.R + 34 || (S.sel && slotAt(p) >= 0) || [L.x1, L.x2].some(x => Math.abs(p.x - x) < 34 && Math.abs(p.y - L.swY) < 34) ? 'pointer' : 'default';
        return;
      }
      if (e.pointerId !== drag.id) return;
      const p = C.local(e), a = Math.atan2(p.y - L.cc.y, p.x - L.cc.x);
      let d = a - drag.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      drag.a = a;
      const now = performance.now(), dtm = Math.max(8, now - drag.t); drag.t = now;
      if (d > 0) { const deg = d * 180 / Math.PI; addAngle(deg); S.dragRate = Math.min(900, deg / (dtm / 1000)); }
    });
    const end = e => { if (drag && e.pointerId === drag.id) { drag = null; C.cv.style.cursor = 'default'; renderPanel(); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('keydown', e => {
      if (app.locked) return;
      if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); if (S.ang < FULL) { addAngle(30); S.dragRate = 400; renderPanel(); } }
    });
    // 이름표 끌기·고르기
    $('#tchips').addEventListener('pointerdown', e => {
      const b = e.target.closest('.echip'); if (!b || b.disabled || app.locked) return;
      e.preventDefault();
      cdrag = { chip: b.dataset.chip, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, id: e.pointerId, btn: b };
      try { b.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    });
    $('#tchips').addEventListener('pointermove', e => {
      if (!cdrag || e.pointerId !== cdrag.id) return;
      if (!cdrag.moved && Math.hypot(e.clientX - cdrag.x0, e.clientY - cdrag.y0) > 6) {
        cdrag.moved = true;
        const gh = cdrag.btn.cloneNode(true); gh.classList.add('ghost'); document.body.appendChild(gh); cdrag.ghost = gh; sfx.tok();
      }
      if (cdrag.ghost) { cdrag.ghost.style.left = `${e.clientX - 50}px`; cdrag.ghost.style.top = `${e.clientY - 20}px`; }
    });
    const cend = e => {
      if (!cdrag || e.pointerId !== cdrag.id) return;
      const d = cdrag; cdrag = null;
      if (d.ghost) d.ghost.remove();
      if (d.moved) {
        const r = C.cv.getBoundingClientRect(), si = slotAt({ x: e.clientX - r.left, y: e.clientY - r.top });
        if (si >= 0) place(d.chip, si); else { sound.softLow(); }
      } else {
        S.sel = S.sel === d.chip ? null : d.chip; sfx.tok();
        if (S.sel) bubble($('#genBubble'), `'${S.sel}' 이름표를 골랐어요 — 흐름도의 ? 칸을 눌러 놓아요`, '', 2400);
        renderPanel(); C.dirty = true;
      }
    };
    $('#tchips').addEventListener('pointerup', cend); $('#tchips').addEventListener('pointercancel', cend);
    layout(); renderPanel();
  }
  function onKey(e) {
    if (e.target.closest('button, input, summary, canvas')) return;
    if (e.key === 'ArrowRight' && S.ang < FULL) { e.preventDefault(); addAngle(30); S.dragRate = 400; renderPanel(); }
  }
  function reset() {
    stopLoops();
    Object.assign(S, { sw1: false, sw2: false, ang: 0, auto: false, speed: 0, rec: [null, null, null, null], labels: ['', '', ''], sel: null, flowShown: 0 });
    renderPanel(); C.dirty = true;
  }
  function bridge() {
    return { sw1: S.sw1, sw2: S.sw2, aTurns: aTurns(), bTurns: bTurns(), rec0: S.rec[0], rec1: S.rec[1], rec2: S.rec[2], rec3: S.rec[3], flowLabels: [...S.labels] };
  }
  function snapshot() { return { sw1: S.sw1, sw2: S.sw2, rec: S.rec, labels: S.labels }; }
  function restore(d) {
    if (!d) return;
    S.sw1 = !!d.sw1; S.sw2 = !!d.sw2;
    if (Array.isArray(d.rec)) S.rec = [0, 1, 2, 3].map(i => (d.rec[i] == null ? null : +d.rec[i]));
    if (Array.isArray(d.labels)) S.labels = [0, 1, 2].map(i => d.labels[i] || '');
  }
  const ready = () => L && C.visible();
  const knobPoint = () => (ready() && L.knob ? C.client(L.knob.x, L.knob.y) : null);
  const knobOpp = () => (ready() && L.cc ? C.client(L.cc.x + L.R, L.cc.y) : null);
  const slotPoint = i => (ready() ? C.client(L.slots[i].x + L.slots[i].w / 2, L.slots[i].y) : null);
  function onShow() { C.fit(); render(); }
  return { S, init, step, render, renderPanel, onKey, reset, bridge, snapshot, restore, onShow, setQuality: () => C.fit(), C, stopLoops,
    combo, allRec, knobPoint, knobOpp, slotPoint, needsDraw: () => C.dirty || S.speed > 0 || S.auto };
}
