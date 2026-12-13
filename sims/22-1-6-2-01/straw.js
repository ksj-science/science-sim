// ① 빨대 실험 — 기체의 온도와 부피 관계 알아보기 (교과서 디지털+탐구를 가상으로)
import { makeView, rrect, label, dragOn } from './view.js';

export const TEMPS = [50, 45, 40, 35, 30, 25];
/** 빨대 속 기체의 눈금 수(개) — 압력 일정, 내부 계산은 샤를 법칙(50 ℃에서 80.0 눈금) */
export const gasL = (t) => 80 * (273 + t) / 323;
/** 다른 모둠 자료(미리 만든 값, 측정 흔들림 조금) */
export const GROUPS_DATA = {
  g2: { name: '2모둠', color: '#e0781f', v: [70.0, 69.0, 67.7, 66.8, 65.6, 64.6] },
  g3: { name: '3모둠', color: '#8a4fc9', v: [60.0, 59.0, 58.2, 57.1, 56.3, 55.4] },
};
const GROUP_OPTS = [
  { k: 'same', t: '세 모둠의 눈금 수가 모든 온도에서 같다' },
  { k: 'line', t: '온도가 높을수록 빨대 속 기체의 눈금 수가 많아지고, 점들이 거의 한 직선 위에 있다' },
  { k: 'double', t: '온도가 2배가 되면 눈금 수도 2배가 된다' },
  { k: 'less', t: '온도가 높을수록 눈금 수가 적어진다' },
];

const VW = 880, VH = 640, TABLE = 600;
const CX = 380, PX = 4.8, IW = 30;           // 눈금실린더 가운데·눈금 1칸(px)·안쪽 반너비
const my = (m) => 560 - m * PX;              // 눈금 m의 높이
const ROD = 600;
const HOLD = { x: 150, yc: 568 };            // 빨대 꽂이(막힌 끝이 아래일 때 막힌 끝 높이)
const PEN_REST = { x: 742, y: 586 };
const LENS_REST = { x: 760, y: 440 }, LR = 80, ZOOM = 4;
const START_T = 60, ROOM_T = 20, END_T = 22;
const round1 = (x) => Math.round(x * 10) / 10;
const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function createStraw(C) {
  const $ = (s) => document.querySelector(s);
  const cv = $('#cvStraw');
  const v = makeView(cv, VW, VH);
  const S = {
    fixed: false, closedUp: true, flipTries: 0,
    waterT: START_T, gasT: ROOM_T, heatK: 1, waiting: null, marks: {},
    table: {}, tableStat: {}, tableTries: 0, lensUsed: false,
    pts: {}, graphOk: false, graphTries: 0,
    groupsShown: false, groupsAnswer: '', groupsOk: false, groupsTries: 0,
  };
  // 움직이는 물체(저장 안 함)
  const straw = { x: HOLD.x, yc: HOLD.yc, drag: null, anim: null };
  const pen = { x: PEN_REST.x, y: PEN_REST.y, drag: null, anim: null };
  const lens = { x: LENS_REST.x, y: LENS_REST.y, drag: null, anim: null };
  let time = 0, blink = {}, gDirty = true;

  /* ───────── 빨대 모양 ───────── */
  // 빨대 위 한 점: 막힌 끝에서 s 눈금 떨어진 곳의 y
  const dir = () => (S.closedUp && !S.fixed ? 1 : -1);
  const sy = (s) => straw.yc + dir() * s * PX;
  const freeYc = () => (S.closedUp ? HOLD.yc - 102 * PX : HOLD.yc);
  const L = () => gasL(S.gasT);
  const dropY = () => (S.fixed ? my(10 + L()) : sy(L()));

  function strawHit(p) {
    const y1 = sy(-1.5), y2 = sy(102), top = Math.min(y1, y2), bot = Math.max(y1, y2);
    return Math.abs(p.x - straw.x) < 20 && p.y > top - 6 && p.y < bot + 6;
  }

  /* ───────── 조작 ───────── */
  function tweenObj(o, to, ms, done) {
    const from = { x: o.x, y: o.y ?? o.yc }; const key = 'yc' in o ? 'yc' : 'y';
    o.anim = { t: 0, ms, from, to, key, done };
  }
  function insert() {
    if (S.fixed || C.locked()) return;
    if (S.closedUp) {
      S.flipTries++;
      C.sfx.wrong();
      C.bubble($('#strawBubble'), '빨대는 <b>막힌 부분을 아래로</b> 해서 고정해야 해요. [↕ 뒤집기]를 눌러 봐요.', 'warn');
      tweenObj(straw, { x: HOLD.x, y: freeYc() }, 380);
      C.mark(); return;
    }
    tweenObj(straw, { x: CX, y: my(10) }, 520, () => {
      S.fixed = true; S.heatK = 0; S.gasT = ROOM_T;
      C.sfx.clack();
      C.bubble($('#strawBubble'), '집게가 빨대를 잡았어요. 빨대 속 공기가 뜨거운 물 온도가 되면서 방울이 올라가요.', 'ok');
      setTimeout(() => C.sfx.boop(), 500);
      C.mark(); render();
    });
    C.mark();
  }
  function flip() {
    if (S.fixed || C.locked()) { if (S.fixed) C.bubble($('#strawBubble'), '빨대는 이미 고정했어요.'); return; }
    S.closedUp = !S.closedUp;
    straw.anim = null; straw.x = HOLD.x; straw.yc = freeYc();
    C.sfx.flip();
    C.bubble($('#strawBubble'), S.closedUp ? '막힌 끝(납작한 쪽)이 <b>위</b>에 있어요.' : '막힌 끝(납작한 쪽)이 <b>아래</b>에 있어요.');
    C.mark(); render();
  }
  function doMark() {
    if (S.waiting == null || C.locked()) return;
    const t = S.waiting;
    S.marks[t] = Math.round(L() * 1000) / 1000;
    S.waiting = null;
    C.sfx.scribble();
    C.bubble($('#strawBubble'), `${t} ℃ 위치를 표시했어요. ${Object.keys(S.marks).length < 6 ? '물이 다시 식어요.' : '6곳을 모두 표시했어요!'}`, 'ok', 2600);
    C.mark(); render(); gDirty = true;
  }
  function lensCenter() {
    const ks = TEMPS.filter((t) => t in S.marks);
    const y = ks.length ? my(10 + S.marks[ks[ks.length - 1]]) : S.fixed ? dropY() : my(50);
    tweenObj(lens, { x: CX + 6, y }, 450, () => { S.lensUsed = true; C.mark(); });
    C.sfx.tok(); C.mark();
  }

  const drag = dragOn(cv, v, {
    dbl: (p) => { if (!S.fixed && strawHit(p)) { flip(); return true; } return false; },
    down: (p) => {
      if (C.locked()) return false;
      if (Math.hypot(p.x - lens.x, p.y - lens.y) < LR + 4 || Math.hypot(p.x - (lens.x + LR * 0.9), p.y - (lens.y + LR * 0.9)) < 30) {
        lens.drag = { dx: lens.x - p.x, dy: lens.y - p.y }; lens.anim = null; C.sfx.tok(); return true;
      }
      if (Math.abs(p.x - pen.x) < 60 && Math.abs(p.y - pen.y) < 16) { pen.drag = { dx: pen.x - p.x, dy: pen.y - p.y }; pen.anim = null; C.sfx.tok(); return true; }
      if (!S.fixed && !straw.anim && strawHit(p)) { straw.drag = { dx: straw.x - p.x, dy: straw.yc - p.y }; C.sfx.tok(); return true; }
      return false;
    },
    move: (p) => {
      if (lens.drag) { lens.x = Math.max(LR * 0.5, Math.min(VW - LR * 0.5, p.x + lens.drag.dx)); lens.y = Math.max(LR * 0.5, Math.min(VH - 20, p.y + lens.drag.dy)); }
      else if (pen.drag) { pen.x = p.x + pen.drag.dx; pen.y = p.y + pen.drag.dy; }
      else if (straw.drag) { straw.x = p.x + straw.drag.dx; straw.yc = p.y + straw.drag.dy; }
    },
    up: () => {
      if (lens.drag) {
        lens.drag = null;
        if (Math.abs(lens.x - CX) < 70 && lens.y > 60 && lens.y < 580) S.lensUsed = true;
        C.mark();
      } else if (pen.drag) {
        pen.drag = null;
        const tipX = pen.x - 58, tipY = pen.y;   // 펜 끝(왼쪽)
        const nearCyl = Math.abs(tipX - (CX + IW + 6)) < 40 && tipY > 60 && tipY < 580;
        if (S.waiting != null && nearCyl && Math.abs(tipY - dropY()) < 14) doMark();
        else if (nearCyl && S.waiting == null) C.bubble($('#strawBubble'), '목표 온도(50·45·40·35·30·25 ℃)가 되어 온도가 멈추면 표시해요.');
        else if (nearCyl) C.bubble($('#strawBubble'), '펜 끝을 <b>방울 아래쪽 경계</b> 높이에 대요.', 'warn');
        tweenObj(pen, PEN_REST, 380);
      } else if (straw.drag) {
        straw.drag = null;
        if (Math.abs(straw.x - CX) < 90 && straw.yc < 620) insert();
        else tweenObj(straw, { x: HOLD.x, y: freeYc() }, 380);
      }
    },
  });
  drag.hover((p) => {
    const over = Math.hypot(p.x - lens.x, p.y - lens.y) < LR || (Math.abs(p.x - pen.x) < 60 && Math.abs(p.y - pen.y) < 16) || (!S.fixed && strawHit(p));
    cv.style.cursor = over ? 'grab' : 'default';
  });

  /* ───────── 시간 흐름 ───────── */
  function update(dt, mult) {
    time += dt;
    for (const o of [straw, pen, lens]) if (o.anim) {
      const a = o.anim; a.t += dt * 1000; const k = easeIO(Math.min(1, a.t / a.ms));
      o.x = a.from.x + (a.to.x - a.from.x) * k; o[a.key] = a.from.y + (a.to.y - a.from.y) * k;
      if (a.t >= a.ms) { o.anim = null; a.done && a.done(); }
    }
    if (!S.fixed) return;
    if (S.heatK < 1) { S.heatK = Math.min(1, S.heatK + dt / 2); }
    else if (S.waiting == null) {
      const next = TEMPS.find((t) => !(t in S.marks));
      if (next != null) {
        const nt = S.waterT - 0.5 * mult * dt;
        if (nt <= next) {
          S.waterT = next; S.waiting = next; C.sfx.beep();
          C.bubble($('#strawBubble'), `<b>${next}.0 ℃</b> — 방울 위치를 표시해요`, 'ok', 5000);
          render();
        } else S.waterT = nt;
      } else if (S.waterT > END_T) S.waterT = Math.max(END_T, S.waterT - 0.1 * mult * dt);
    }
    S.gasT = ROOM_T + (S.waterT - ROOM_T) * easeIO(S.heatK);
    C.mark();
  }

  /* ───────── 그리기 ───────── */
  function drawBg(c) {
    const g = c.createLinearGradient(0, v.T, 0, TABLE);
    g.addColorStop(0, '#eef4f8'); g.addColorStop(1, '#dde7ee');
    c.fillStyle = g; c.fillRect(v.L, v.T, v.R - v.L, TABLE - v.T);
    const t = c.createLinearGradient(0, TABLE, 0, v.B);
    t.addColorStop(0, '#c9a77c'); t.addColorStop(1, '#a8845a');
    c.fillStyle = t; c.fillRect(v.L, TABLE, v.R - v.L, v.B - TABLE);
    c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(v.L, TABLE, v.R - v.L, 3);
  }
  function drawStand(c, z) {
    // 받침·막대
    c.fillStyle = '#2a2f36'; rrect(c, ROD - 70, TABLE - 14, 170, 14, 4); c.fill();
    c.fillStyle = '#9aa4ae'; c.fillRect(ROD - 4, 18, 8, TABLE - 30);
    c.fillStyle = '#c3cbd3'; c.fillRect(ROD - 4, 18, 3, TABLE - 30);
    // 위 집게(온도계)
    c.fillStyle = '#7b858f'; c.fillRect(CX + 20, 30, ROD - CX - 20, 6);
    c.fillStyle = '#4a525b'; rrect(c, ROD - 9, 25, 18, 16, 3); c.fill();
    // 아래 집게(빨대)
    c.fillStyle = '#7b858f'; c.fillRect(CX + 6, my(106) - 3, ROD - CX - 6, 6);
    c.fillStyle = '#4a525b'; rrect(c, ROD - 9, my(106) - 8, 18, 16, 3); c.fill();
    c.fillStyle = '#5b636c';
    if (S.fixed || straw.anim) { rrect(c, CX + 5, my(106) - 7, 8, 14, 2); c.fill(); rrect(c, CX - 13, my(106) - 7, 8, 14, 2); c.fill(); }
    else { rrect(c, CX + 12, my(106) - 7, 8, 14, 2); c.fill(); rrect(c, CX - 20, my(106) - 7, 8, 14, 2); c.fill(); }
    // 온도계 탐침
    c.fillStyle = '#c8ced4'; c.fillRect(CX + 17, 22, 6, my(40) - 22);
    c.fillStyle = '#8f979f'; c.beginPath(); c.arc(CX + 20, my(40), 3, 0, Math.PI); c.fill();
    c.strokeStyle = '#222'; c.lineWidth = 3 / z; c.beginPath(); c.moveTo(CX + 20, 22); c.bezierCurveTo(CX + 20, 6, 640, 4, 650, 30); c.stroke();
  }
  function drawLCD(c) {
    c.fillStyle = '#ffd34d'; rrect(c, 640, 26, 200, 88, 12); c.fill();
    c.strokeStyle = '#b8901a'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#1f2a22'; rrect(c, 652, 36, 176, 52, 7); c.fill();
    label(c, `${S.waterT.toFixed(1)} ℃`, 740, 63, { size: 30, weight: 800, color: S.waiting != null ? '#ffe680' : '#9cf5b5', font: 'ui-monospace, Menlo, Consolas, monospace' });
    label(c, '디지털 온도계', 740, 102, { size: 13, color: '#5a4300' });
  }
  function drawCylinder(c, z, front) {
    const x0 = CX - IW, x1 = CX + IW, top = my(104), bot = my(-3);
    if (!front) {
      // 받침·물
      c.fillStyle = '#d7e4ec'; c.beginPath(); c.moveTo(CX - 64, TABLE); c.lineTo(CX - 50, bot + 12); c.lineTo(CX + 50, bot + 12); c.lineTo(CX + 64, TABLE); c.closePath(); c.fill();
      c.strokeStyle = '#9fb5c4'; c.lineWidth = 1.5 / z; c.stroke();
      const hot = Math.max(0, Math.min(1, (S.waterT - 20) / 40));
      const wg = c.createLinearGradient(0, my(99), 0, bot);
      wg.addColorStop(0, `rgba(${150 + 40 * hot},${205 - 5 * hot},${240 - 15 * hot},.55)`); wg.addColorStop(1, `rgba(${105 + 35 * hot},${168 - 5 * hot},${228 - 15 * hot},.62)`);
      c.fillStyle = wg; c.fillRect(x0, my(99), IW * 2, bot - my(99));
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x0, my(99) - 1, IW * 2, 2 / z);
      return;
    }
    // 유리 벽
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x0 - 3, top, IW * 2 + 6, bot - top);
    c.strokeStyle = '#7d98aa'; c.lineWidth = 2.5 / z;
    c.beginPath(); c.moveTo(x0 - 3, top - 2); c.lineTo(x0 - 3, bot + 3); c.lineTo(x1 + 3, bot + 3); c.lineTo(x1 + 3, top - 2); c.stroke();
    c.beginPath(); c.moveTo(x0 - 6, top - 2); c.lineTo(x0 + 2, top - 2); c.moveTo(x1 - 2, top - 2); c.lineTo(x1 + 8, top - 4); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x1 - 7, top + 6, 3, bot - top - 12);
    // 눈금(왼쪽 안쪽, 1칸마다)
    c.strokeStyle = '#1f2d3a';
    for (let m = 0; m <= 100; m++) {
      const len = m % 10 === 0 ? 18 : m % 5 === 0 ? 13 : 8;
      c.lineWidth = (m % 10 === 0 ? 1.6 : 1) / z * (z > 1 ? 1.4 : 1);
      c.beginPath(); c.moveTo(x0, my(m)); c.lineTo(x0 + len, my(m)); c.stroke();
    }
    const fs = z > 1 ? 13 * 1.4 / z : 13;
    for (let m = 0; m <= 100; m += 10) label(c, String(m), x0 - 6 / (z > 1 ? z / 1.4 : 1), my(m), { size: fs, weight: 700, color: '#1f2d3a', align: 'right' });
    if (z === 1) label(c, '100 mL 눈금실린더', CX, bot + 26 > TABLE - 4 ? TABLE + 18 : bot + 26, { size: 13, color: '#3d4c58', weight: 600 });
  }
  function drawMarks(c, z) {
    const ks = TEMPS.filter((t) => t in S.marks);
    const xr = CX + IW + 3;
    c.strokeStyle = '#111'; c.lineWidth = 2.2 / z;
    for (const t of ks) { const y = my(10 + S.marks[t]); c.beginPath(); c.moveTo(xr, y); c.lineTo(xr + 13, y); c.stroke(); }
    if (z > 1) {
      for (const t of ks) label(c, `${t} ℃`, xr + 15, my(10 + S.marks[t]), { size: 12.5 / z * 1.3, weight: 800, color: '#111', align: 'left' });
      return;
    }
    // 글씨는 겹치지 않게 펼쳐 놓고 가는 선으로 이음
    const items = ks.map((t) => ({ t, y: my(10 + S.marks[t]) })).sort((a, b) => a.y - b.y);
    const gap = 18, lys = items.map((it) => it.y);
    for (let it = 0; it < 30; it++) {
      for (let i = 1; i < lys.length; i++) if (lys[i] - lys[i - 1] < gap) { const d = (gap - (lys[i] - lys[i - 1])) / 2; lys[i] += d; lys[i - 1] -= d; }
    }
    items.forEach((it, i) => {
      c.strokeStyle = 'rgba(17,17,17,.45)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(xr + 13, it.y); c.lineTo(xr + 34, lys[i]); c.lineTo(xr + 40, lys[i]); c.stroke();
      label(c, String(it.t), xr + 43, lys[i], { size: 14, weight: 800, color: '#111', align: 'left' });
    });
  }
  function drawStraw(c, z) {
    const x = straw.x, w = 6;
    const yA = sy(-1.6), yC = sy(0), yO = sy(102);
    const top = Math.min(yC, yO), bot = Math.max(yC, yO);
    // 몸통(투명 플라스틱)
    c.fillStyle = 'rgba(235,246,255,.75)'; c.fillRect(x - w, top, w * 2, bot - top);
    // 글리세롤 방울(아래 경계 = 막힌 끝에서 L 눈금)
    const Lg = L(), g1 = sy(Lg), g2 = sy(Lg + 3.2);
    c.fillStyle = '#2459d8'; c.fillRect(x - w + 1.5, Math.min(g1, g2), w * 2 - 3, Math.abs(g2 - g1));
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w + 2.5, Math.min(g1, g2), 2 / z * (z > 1 ? 1.5 : 1), Math.abs(g2 - g1));
    c.strokeStyle = '#5f7f96'; c.lineWidth = 1.6 / z;
    c.beginPath(); c.moveTo(x - w, top); c.lineTo(x - w, bot); c.moveTo(x + w, top); c.lineTo(x + w, bot); c.stroke();
    // 열린 끝
    c.beginPath(); c.ellipse(x, yO, w, 1.6, 0, 0, Math.PI * 2); c.stroke();
    // 밀봉기로 막은 끝(납작)
    c.fillStyle = '#c4cdd4'; const yy = Math.min(yA, yC);
    c.beginPath(); c.moveTo(x - w, yC); c.lineTo(x - w - 2.5, yA); c.lineTo(x + w + 2.5, yA); c.lineTo(x + w, yC); c.closePath(); c.fill();
    c.strokeStyle = '#7f8c96'; c.stroke();
    c.strokeStyle = 'rgba(80,90,100,.6)'; c.lineWidth = 0.8 / z;
    for (let i = 1; i < 4; i++) { const y = yy + i * Math.abs(yA - yC) / 4; c.beginPath(); c.moveTo(x - w - 1, y); c.lineTo(x + w + 1, y); c.stroke(); }
  }
  function drawHolder(c) {
    c.fillStyle = '#6d8fa6'; rrect(c, HOLD.x - 30, TABLE - 30, 60, 30, 6); c.fill();
    c.fillStyle = '#56788f'; rrect(c, HOLD.x - 12, TABLE - 34, 24, 8, 3); c.fill();
    label(c, '빨대 꽂이', HOLD.x, TABLE + 18, { size: 13, color: '#3b2a14' });
  }
  function drawPen(c) {
    c.save(); c.translate(pen.x, pen.y);
    if (pen.drag) c.rotate(-0.25);
    c.fillStyle = 'rgba(0,0,0,.12)'; rrect(c, -56, 6, 118, 6, 3); c.fill();
    c.fillStyle = '#20252b'; rrect(c, -40, -7, 100, 14, 6); c.fill();
    c.fillStyle = '#e7ecef'; c.fillRect(-10, -7, 46, 14);
    label(c, '유성펜', 13, 0, { size: 11.5, color: '#20252b', weight: 800 });
    c.fillStyle = '#4b535b'; c.beginPath(); c.moveTo(-40, -6); c.lineTo(-54, -2); c.lineTo(-58, 0); c.lineTo(-54, 2); c.lineTo(-40, 6); c.closePath(); c.fill();
    c.restore();
  }
  function drawSteam(c) {
    if (C.isLow()) return;
    const a = Math.max(0, Math.min(1, (S.waterT - 28) / 32));
    if (a <= 0) return;
    c.strokeStyle = `rgba(255,255,255,${0.75 * a})`; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 0.6 + i / 3) % 1, x = CX - 18 + i * 18, y0 = my(104) - 4 - ph * 34;
      c.globalAlpha = 1 - ph;
      c.beginPath(); for (let k = 0; k <= 10; k++) { const yy = y0 - k * 2.4; const xx = x + Math.sin(k * 0.7 + time * 3 + i) * 3; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
    }
    c.globalAlpha = 1;
  }
  function drawLegend(c) {
    if (S.fixed) return;
    // 화면이 작아 글씨가 12px보다 작아지면, 왼쪽 빈 여백(세로 화면)에 크게 그림
    const w = 122, H = 150;
    let k = Math.min(2.2, Math.max(1, 12 / (13 * v.s))), ox = 196, oy = 232;
    if (k > 1.05) {
      const room = -v.L - 16;
      if (room >= w * 1.05) { k = Math.min(k, room / w); ox = v.L + (room - w * k) / 2 + 6; oy = Math.min(232, TABLE - 16 - H * k); }
      else k = 1;
    }
    c.save(); c.translate(ox, oy); c.scale(k, k);
    const x = 0, y = 0;
    c.fillStyle = 'rgba(255,255,255,.88)'; rrect(c, x, y, w, 150, 10); c.fill();
    c.strokeStyle = '#c9d4de'; c.lineWidth = 1; c.stroke();
    label(c, '빨대 살펴보기', x + w / 2, y + 16, { size: 13, weight: 800, color: '#33404f' });
    const items = [
      ['drop', '글리세롤 방울'], ['air', '빨대 속 기체'], ['seal', '막힌 끝(밀봉)'], ['open', '열린 끝'],
    ];
    items.forEach(([k, t], i) => {
      const yy = y + 42 + i * 28, xx = x + 16;
      if (k === 'drop') { c.fillStyle = '#2459d8'; c.fillRect(xx - 6, yy - 7, 12, 14); }
      if (k === 'air') { c.fillStyle = 'rgba(235,246,255,1)'; c.fillRect(xx - 6, yy - 9, 12, 18); c.strokeStyle = '#5f7f96'; c.lineWidth = 1.5; c.strokeRect(xx - 6, yy - 9, 12, 18); }
      if (k === 'seal') { c.fillStyle = '#c4cdd4'; c.beginPath(); c.moveTo(xx - 6, yy - 6); c.lineTo(xx - 9, yy + 6); c.lineTo(xx + 9, yy + 6); c.lineTo(xx + 6, yy - 6); c.closePath(); c.fill(); c.strokeStyle = '#7f8c96'; c.stroke(); }
      if (k === 'open') { c.strokeStyle = '#5f7f96'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(xx - 6, yy + 9); c.lineTo(xx - 6, yy - 4); c.moveTo(xx + 6, yy + 9); c.lineTo(xx + 6, yy - 4); c.stroke(); c.beginPath(); c.ellipse(xx, yy - 4, 6, 2, 0, 0, Math.PI * 2); c.stroke(); }
      label(c, t, xx + 16, yy, { size: 13, weight: 700, color: '#33404f', align: 'left' });
    });
    c.restore();
  }
  function drawWorld(c, z) {
    drawBg(c);
    if (z === 1) drawHolder(c);
    drawStand(c, z);
    drawCylinder(c, z, false);
    drawStraw(c, z);
    drawCylinder(c, z, true);
    drawMarks(c, z);
  }
  function drawLens(c) {
    const { x, y } = lens;
    // 손잡이
    c.strokeStyle = '#6b4423'; c.lineWidth = 14; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + LR * 0.72, y + LR * 0.72); c.lineTo(x + LR * 1.15, y + LR * 1.15); c.stroke();
    c.save();
    c.beginPath(); c.arc(x, y, LR, 0, Math.PI * 2); c.clip();
    c.translate(x, y); c.scale(ZOOM, ZOOM); c.translate(-x, -y);
    drawWorld(c, ZOOM);
    c.restore();
    c.fillStyle = 'rgba(190,225,255,.10)'; c.beginPath(); c.arc(x, y, LR, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3a3f46'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, LR, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, LR - 5, -2.4, -1.4); c.stroke();
    label(c, '🔍 4배', x, y - LR - 12, { size: 13, color: '#1d2433', bg: 'rgba(255,255,255,.85)' });
  }
  function draw() {
    if (!v.visible()) return;
    if (!v.begin()) return;
    const c = v.ctx;
    drawWorld(c, 1);
    drawSteam(c);
    drawLCD(c);
    if (!S.fixed) {
      // 실린더 안내
      label(c, S.closedUp ? '막힌 끝이 위에 있어요' : '막힌 끝이 아래에 있어요', HOLD.x, 52, { size: 13, color: S.closedUp ? '#a14a00' : '#1f6a3c', bg: 'rgba(255,255,255,.85)' });
    }
    if (S.waiting != null && !C.isLow()) {
      const y = dropY(), a = 0.5 + 0.5 * Math.sin(time * 6);
      c.strokeStyle = `rgba(255,170,0,${0.4 + 0.5 * a})`; c.lineWidth = 2; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(CX - IW - 10, y); c.lineTo(CX + IW + 16, y); c.stroke(); c.setLineDash([]);
    }
    drawLegend(c);
    if (S.fixed) {
      // 교과서 그림처럼: 막힌 끝(눈금 10)부터 방울 아래 경계까지 = 빨대 속 기체가 차지하는 부분
      const xa = 304, y1 = my(10), y2 = dropY();
      c.strokeStyle = '#d9541f'; c.fillStyle = '#d9541f'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(xa, y1); c.lineTo(xa, y2); c.stroke();
      for (const [y, d] of [[y1, 1], [y2, -1]]) { c.beginPath(); c.moveTo(xa, y); c.lineTo(xa - 5, y - 9 * d); c.lineTo(xa + 5, y - 9 * d); c.closePath(); c.fill(); }
      c.save(); c.translate(xa - 13, (y1 + y2) / 2); c.rotate(-Math.PI / 2);
      label(c, '빨대 속 기체가 차지하는 눈금 개수', 0, 0, { size: 13, weight: 800, color: '#b0400f' }); c.restore();
    }
    drawPen(c);
    drawLens(c);
    if (!S.lensUsed && !lens.drag) label(c, '끌어서 실린더에 대 보세요', lens.x, lens.y + LR + 62 > TABLE - 10 ? lens.y - LR - 34 : lens.y + LR + 14, { size: 12.5, weight: 700, color: '#4a5563', bg: 'rgba(255,255,255,.85)' });
    if (gDirty || Object.keys(blink).length) drawGraph();
  }

  /* ───────── 기록표 ───────── */
  const recT = $('#recTable');
  function buildTable() {
    const hr = recT.querySelector('thead tr'), br = recT.querySelector('tbody tr');
    TEMPS.forEach((t) => {
      const th = document.createElement('th'); th.textContent = t; hr.appendChild(th);
      const td = document.createElement('td');
      td.innerHTML = `<input type="number" inputmode="decimal" step="0.1" min="0" max="100" data-t="${t}" aria-label="${t} ℃일 때 빨대 속 기체의 눈금 수(개)" disabled />`;
      br.appendChild(td);
    });
    recT.addEventListener('input', (e) => {
      const i = e.target.closest('input'); if (!i || C.locked()) return;
      const t = +i.dataset.t, val = i.value.trim() === '' ? null : round1(parseFloat(i.value));
      S.table[t] = Number.isFinite(val) ? val : null;
      delete S.tableStat[t]; C.mark(); render();
    });
    recT.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); checkTable(); } });
    $('#sRecCheck').addEventListener('click', () => checkTable());
  }
  function checkTable() {
    if (C.locked()) return;
    S.tableTries++;
    let bad = 0, empty = 0;
    for (const t of TEMPS) {
      const val = S.table[t];
      if (val == null || !(t in S.marks)) { empty++; delete S.tableStat[t]; continue; }
      const ok = Math.abs(val - S.marks[t]) <= 0.5 + 1e-9;
      S.tableStat[t] = ok ? 'ok' : 'bad';
      if (!ok) bad++;
    }
    const fb = $('#sRecFb');
    if (!bad && !empty) { fb.className = 'fb good'; fb.textContent = '✓ 기록표를 모두 채웠어요! 이제 그래프에 점을 찍어요.'; C.sfx.ding(); }
    else if (bad) { fb.className = 'fb warn'; fb.textContent = '주황 칸은 막힌 빨대 끝(눈금 10)부터 표시 선까지 다시 세어 봐요.'; C.sfx.wrong(); }
    else { fb.className = 'fb'; fb.textContent = `맞은 칸 ✓ · 아직 ${empty}칸이 비었거나 표시하지 않았어요.`; C.sfx.tok(); }
    C.mark(); render(); gDirty = true;
  }
  const tableOk = () => TEMPS.filter((t) => S.tableStat[t] === 'ok').length;

  /* ───────── 그래프 ───────── */
  const gcv = $('#graph'), gctx = gcv.getContext('2d');
  const GX = { lo: 25, hi: 50 }, GY = { lo: 50, hi: 85 };
  let gw = 0, gh = 0, gdrag = null;
  function gGeom(w, h) {
    const l = 52, r = 12, t = 12, b = 36;
    return { l, r, t, b, w, h, x0: l + 26, x1: w - r - 6, y0: h - b - 20, y1: t + 6 };
  }
  const gx = (G, t) => G.x0 + (t - GX.lo) / (GX.hi - GX.lo) * (G.x1 - G.x0);
  const gy = (G, y) => G.y0 - (y - GY.lo) / (GY.hi - GY.lo) * (G.y0 - G.y1);
  function fitGraph() {
    const r = gcv.parentElement.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return false;
    const d = C.isLow() ? 1 : Math.min(2, devicePixelRatio || 1);
    gw = r.width; gh = r.height; gcv.width = Math.round(gw * d); gcv.height = Math.round(gh * d);
    gctx.setTransform(d, 0, 0, d, 0, 0); gDirty = true; return true;
  }
  try { new ResizeObserver(() => { fitGraph(); drawGraph(); }).observe(gcv.parentElement); } catch { /* 무시 */ }
  function paintGraph(c, w, h, { interactive = true } = {}) {
    const G = gGeom(w, h);
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    // 격자
    for (let y = GY.lo; y <= GY.hi; y++) {
      c.strokeStyle = y % 5 === 0 ? '#c9d3dc' : '#edf1f4'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(G.x0, gy(G, y)); c.lineTo(G.x1, gy(G, y)); c.stroke();
    }
    for (const t of TEMPS) { c.strokeStyle = '#c9d3dc'; c.beginPath(); c.moveTo(gx(G, t), G.y1); c.lineTo(gx(G, t), G.y0); c.stroke(); }
    // 축 (0에서 시작, ≈로 끊음)
    const ax = G.l, ay = h - G.b;
    c.strokeStyle = '#33404f'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(ax, G.y1 - 4); c.lineTo(ax, ay); c.lineTo(G.x1 + 4, ay); c.stroke();
    c.fillStyle = '#fff'; c.fillRect(ax - 6, ay - 16, 12, 8); c.fillRect(ax + 10, ay - 5, 8, 10);
    c.strokeStyle = '#33404f'; c.lineWidth = 1.3;
    for (const d of [0, 4]) {
      c.beginPath(); c.moveTo(ax - 5, ay - 16 + d + 2); c.lineTo(ax + 5, ay - 18 + d + 2); c.stroke();
      c.beginPath(); c.moveTo(ax + 10 + d, ay + 5); c.lineTo(ax + 12 + d, ay - 5); c.stroke();
    }
    label(c, '0', ax - 6, ay + 8, { size: 12, weight: 600, color: '#33404f', align: 'right' });
    for (const t of TEMPS) label(c, String(t), gx(G, t), ay + 11, { size: 12.5, weight: 600, color: '#33404f' });
    // 세로축 숫자: 라벨 사이가 16px보다 좁으면 10칸마다만 적어 겹치지 않게
    const ystep = (gy(G, GY.lo) - gy(G, GY.lo + 5)) >= 16 ? 5 : 10;
    for (let y = GY.lo; y <= GY.hi; y += 5) if ((y - GY.lo) % ystep === 0) label(c, String(y), ax - 5, gy(G, y), { size: 12.5, weight: 600, color: '#33404f', align: 'right' });
    label(c, '온도(℃)', G.x1, h - 8, { size: 12.5, weight: 700, color: '#33404f', align: 'right' });
    c.save(); c.translate(13, (G.y0 + G.y1) / 2); c.rotate(-Math.PI / 2);
    label(c, '빨대 속 기체의 눈금 수(개)', 0, 0, { size: 12.5, weight: 700, color: '#33404f' }); c.restore();
    // 다른 모둠
    if (S.groupsShown) for (const g of Object.values(GROUPS_DATA)) {
      c.strokeStyle = g.color; c.lineWidth = 2; c.beginPath();
      TEMPS.forEach((t, i) => { const px = gx(G, t), py = gy(G, g.v[i]); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke();
      c.fillStyle = g.color; TEMPS.forEach((t, i) => { c.beginPath(); c.rect(gx(G, t) - 4, gy(G, g.v[i]) - 4, 8, 8); c.fill(); });
    }
    // 우리 모둠
    const ks = TEMPS.filter((t) => S.pts[t] != null).sort((a, b) => a - b);
    if (S.graphOk && ks.length) {
      c.strokeStyle = '#1f6feb'; c.lineWidth = 2.4; c.beginPath();
      ks.forEach((t, i) => { const px = gx(G, t), py = gy(G, S.pts[t]); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke();
    }
    const now = performance.now();
    for (const t of ks) {
      const on = !(blink[t] && blink[t] > now && Math.floor(now / 180) % 2 === 0);
      if (!on) continue;
      c.fillStyle = blink[t] > now ? '#e06a12' : '#1f6feb';
      c.beginPath(); c.arc(gx(G, t), gy(G, S.pts[t]), interactive && gdrag && gdrag.t === t ? 7 : 5.5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
    }
    for (const t of Object.keys(blink)) if (blink[t] <= now) delete blink[t];
    // 범례
    if (S.groupsShown) {
      let lx = G.x0 + 6;
      const items = [{ name: '우리 모둠', color: '#1f6feb' }, ...Object.values(GROUPS_DATA)];
      for (const it of items) {
        c.fillStyle = it.color; c.fillRect(lx, G.y1 + 2, 14, 4);
        label(c, it.name, lx + 18, G.y1 + 4, { size: 12, weight: 700, color: it.color, align: 'left' });
        c.font = '700 12px sans-serif'; lx += 26 + c.measureText(it.name).width;
      }
    }
    return G;
  }
  function drawGraph() {
    if (!gw && !fitGraph()) return;
    paintGraph(gctx, gw, gh);
    gDirty = false;
    const sp = $('#sheetPop');
    if (!sp.hidden) drawSheet();
  }
  function gPoint(e) {
    const r = gcv.getBoundingClientRect(), G = gGeom(gw, gh);
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const step = (G.x1 - G.x0) / 5;
    let best = null, bd = 1e9;
    for (const t of TEMPS) { const d = Math.abs(gx(G, t) - x); if (d < bd) { bd = d; best = t; } }
    const val = round1(GY.lo + (G.y0 - y) / (G.y0 - G.y1) * (GY.hi - GY.lo));
    return { t: bd <= step * 0.6 ? best : null, y: Math.max(GY.lo - 0, Math.min(GY.hi, val)), x, py: y, G };
  }
  gcv.addEventListener('pointerdown', (e) => {
    if (C.locked() || S.graphOk) { if (S.graphOk) C.bubble($('#strawBubble'), '그래프를 확인했어요. 점을 더 고칠 필요는 없어요.'); return; }
    const p = gPoint(e);
    if (p.t == null || p.py < p.G.y1 - 10 || p.py > p.G.y0 + 14) return;
    gdrag = { t: p.t, id: e.pointerId };
    S.pts[p.t] = p.y; delete blink[p.t];
    try { gcv.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    C.sfx.dot((p.y - GY.lo) / (GY.hi - GY.lo));
    C.mark(); render(); gDirty = true; e.preventDefault();
  });
  gcv.addEventListener('pointermove', (e) => {
    if (!gdrag || gdrag.id !== e.pointerId) return;
    const p = gPoint(e);
    if (p.t != null && p.t !== gdrag.t && S.pts[p.t] == null) { delete S.pts[gdrag.t]; gdrag.t = p.t; }
    S.pts[gdrag.t] = p.y; gDirty = true; C.mark();
  });
  const gEnd = (e) => { if (!gdrag || gdrag.id !== e.pointerId) return; gdrag = null; gDirty = true; render(); C.mark(); };
  gcv.addEventListener('pointerup', gEnd); gcv.addEventListener('pointercancel', gEnd);

  function checkGraph() {
    if (C.locked()) return;
    const fb = $('#sGraphFb');
    if (tableOk() < 6) { fb.className = 'fb warn'; fb.textContent = '기록표를 먼저 채워요. (기록표 6칸이 모두 ✓이어야 해요)'; C.sfx.wrong(); return; }
    S.graphTries++;
    const bad = TEMPS.filter((t) => S.pts[t] == null || Math.abs(S.pts[t] - S.table[t]) > 0.8 + 1e-9);
    if (!bad.length) {
      S.graphOk = true; fb.className = 'fb good'; fb.textContent = '✓ 그래프 완성! 점을 이은 선을 봐요. 다른 모둠 결과와도 비교해 봐요.'; C.sfx.ding();
    } else {
      const until = performance.now() + 1800; bad.forEach((t) => { blink[t] = until; });
      fb.className = 'fb warn'; fb.textContent = '깜박이는 점을 기록표 값과 비교해 다시 찍어요.'; C.sfx.wrong();
    }
    gDirty = true; C.mark(); render();
  }

  /* ───────── 모둠 비교 ───────── */
  function buildGroups() {
    const box = $('#groupOpts');
    box.innerHTML = GROUP_OPTS.map((o, i) => `<button class="btn chip" data-k="${o.k}" aria-pressed="false">${i + 1}. ${o.t}</button>`).join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b || C.locked() || S.groupsOk) return;
      S.groupsAnswer = b.dataset.k; C.sfx.tok(); $('#sGroupFb').textContent = ''; C.mark(); render();
    });
    $('#sGroupCheck').addEventListener('click', () => {
      if (C.locked() || !S.groupsAnswer || S.groupsOk) return;
      S.groupsTries++;
      const fb = $('#sGroupFb');
      if (S.groupsAnswer === 'line') {
        S.groupsOk = true; fb.className = 'fb good';
        fb.innerHTML = '✓ 일정한 압력에서 기체의 온도를 높이면 부피가 일정한 비율로 커져요 — <b>샤를 법칙</b>';
        C.sfx.ding();
      } else { fb.className = 'fb warn'; fb.textContent = '50 ℃와 25 ℃의 눈금 수를 비교해 봐요. 다시 골라요.'; C.sfx.wrong(); }
      C.mark(); render();
    });
  }
  function toggleGroups() {
    if (C.locked() || !S.graphOk) return;
    S.groupsShown = !S.groupsShown || S.groupsOk ? true : false;
    C.sfx.whoosh(); gDirty = true; C.mark(); render();
  }

  /* ───────── 공유 스프레드시트처럼 보기 ───────── */
  const scv = $('#sheetGraph'), sctx = scv.getContext('2d');
  function drawSheet() {
    const tb = $('#sheetTable');
    const our = TEMPS.map((t) => (S.table[t] != null ? S.table[t].toFixed(1) : ''));
    const rows = [['우리 모둠', our, '#1f6feb']];
    for (const g of Object.values(GROUPS_DATA)) rows.push([g.name, S.groupsShown ? g.v.map((x) => x.toFixed(1)) : TEMPS.map(() => '—'), g.color]);
    tb.innerHTML = `<thead><tr><th>모둠 \\ 온도(℃)</th>${TEMPS.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th style="color:${r[2]}">${r[0]}</th>${r[1].map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody>`;
    const r = scv.parentElement.getBoundingClientRect();
    if (r.width < 10) return;
    const d = Math.min(2, devicePixelRatio || 1);
    scv.width = Math.round(r.width * d); scv.height = Math.round(r.height * d); sctx.setTransform(d, 0, 0, d, 0, 0);
    paintGraph(sctx, r.width, r.height, { interactive: false });
  }
  function openSheet() {
    if (!S.graphOk) return;
    const p = $('#sheetPop'); p.hidden = !p.hidden;
    if (!p.hidden) { requestAnimationFrame(drawSheet); C.sfx.tok(); } else C.sfx.softLow();
  }
  $('#sheetClose').addEventListener('click', () => { $('#sheetPop').hidden = true; C.sfx.softLow(); });

  /* ───────── 패널 그리기 ───────── */
  function render() {
    const inputs = recT.querySelectorAll('input');
    inputs.forEach((i) => {
      const t = +i.dataset.t, marked = t in S.marks;
      i.disabled = !marked || C.locked();
      i.dataset.off = marked ? '0' : '1';
      i.placeholder = marked ? '?' : '';
      const want = S.table[t] == null ? '' : String(S.table[t]);
      if (document.activeElement !== i && i.value !== want) i.value = want;
      const td = i.parentElement; td.classList.toggle('ok', S.tableStat[t] === 'ok'); td.classList.toggle('bad', S.tableStat[t] === 'bad');
    });
    $('#sRecCheck').disabled = !TEMPS.some((t) => S.table[t] != null) || C.locked();
    $('#sInsert').disabled = S.fixed; $('#sFlip').disabled = S.fixed;
    $('#sMark').disabled = S.waiting == null;
    $('#sMark').classList.toggle('pulse', S.waiting != null);
    const np = TEMPS.filter((t) => S.pts[t] != null).length;
    $('#sGraphCheck').disabled = np < 6 || S.graphOk;
    $('#gHelp').textContent = S.graphOk ? '확인 완료 — 점을 이은 선' : `온도 칸을 눌러 점을 찍어요 · 끌어서 고쳐요 (${np}/6)`;
    $('#sGroups').disabled = !S.graphOk;
    $('#sGroups').setAttribute('aria-pressed', S.groupsShown);
    $('#sSheet').disabled = !S.graphOk;
    $('#groupCard').hidden = !S.groupsShown;
    document.querySelectorAll('#groupOpts [data-k]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.k === S.groupsAnswer);
      b.classList.toggle('ok', S.groupsOk && b.dataset.k === S.groupsAnswer);
      b.disabled = S.groupsOk;
    });
    $('#sGroupCheck').disabled = !S.groupsAnswer || S.groupsOk;
    if (S.groupsOk && !$('#sGroupFb').textContent) { const fb = $('#sGroupFb'); fb.className = 'fb good'; fb.innerHTML = '✓ 일정한 압력에서 기체의 온도를 높이면 부피가 일정한 비율로 커져요 — <b>샤를 법칙</b>'; }
    if (S.graphOk && !$('#sGraphFb').textContent) { const fb = $('#sGraphFb'); fb.className = 'fb good'; fb.textContent = '✓ 그래프 완성! 축이 0부터 이어지지 않고 ≈로 끊겨 있는 것도 봐 두어요.'; }
    if (tableOk() === 6 && !$('#sRecFb').textContent) { const fb = $('#sRecFb'); fb.className = 'fb good'; fb.textContent = '✓ 기록표를 모두 채웠어요!'; }
    $('#tableCard').classList.toggle('done', tableOk() === 6);
    $('#graphCard').classList.toggle('grouped', S.groupsShown);
    gDirty = true;
    C.refresh && C.refresh();
  }

  /* ───────── 키보드 ───────── */
  function onKey(e) {
    if (e.code === 'Space' && !e.target.closest('input, textarea, select')) { e.preventDefault(); doMark(); }
  }

  /* ───────── 저장·복원 ───────── */
  function snapshot() {
    return { fixed: S.fixed, closedUp: S.closedUp, flipTries: S.flipTries, waterT: round1(S.waterT), heatK: S.heatK, waiting: S.waiting, marks: S.marks,
      table: S.table, tableStat: S.tableStat, tableTries: S.tableTries, lensUsed: S.lensUsed, pts: S.pts, graphOk: S.graphOk, graphTries: S.graphTries,
      groupsShown: S.groupsShown, groupsAnswer: S.groupsAnswer, groupsOk: S.groupsOk, groupsTries: S.groupsTries };
  }
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    S.marks = d.marks || {}; S.table = d.table || {}; S.tableStat = d.tableStat || {}; S.pts = d.pts || {};
    if (S.fixed) { straw.x = CX; straw.yc = my(10); S.heatK = 1; S.gasT = S.waterT; }
    else { straw.x = HOLD.x; straw.yc = freeYc(); S.gasT = ROOM_T; }
  }
  function reset() {
    Object.assign(S, { fixed: false, closedUp: true, waterT: START_T, gasT: ROOM_T, heatK: 1, waiting: null, marks: {}, table: {}, tableStat: {}, lensUsed: false,
      pts: {}, graphOk: false, groupsShown: false, groupsAnswer: '', groupsOk: false });
    straw.x = HOLD.x; straw.yc = freeYc(); straw.anim = null;
    pen.x = PEN_REST.x; pen.y = PEN_REST.y; lens.x = LENS_REST.x; lens.y = LENS_REST.y;
    ['#sRecFb', '#sGraphFb', '#sGroupFb'].forEach((s) => { $(s).textContent = ''; $(s).className = 'fb'; });
    $('#sheetPop').hidden = true;
    render();
  }
  function bridge() {
    const marks = {}; TEMPS.forEach((t) => { if (t in S.marks) marks[t] = round1(S.marks[t]); });
    const table = {}; TEMPS.forEach((t) => { table[t] = S.table[t] ?? null; });
    const gp = {}; TEMPS.forEach((t) => { if (S.pts[t] != null) gp[t] = S.pts[t]; });
    return {
      strawFixed: S.fixed, strawFlipTries: S.flipTries, waterTemp: round1(S.waterT), gasTicks: round1(L()), marks,
      table, tableOk: tableOk(), tableTries: S.tableTries, graphPoints: gp, graphOk: S.graphOk,
      groupsShown: S.groupsShown, groupsAnswer: S.groupsAnswer ? GROUP_OPTS.findIndex((o) => o.k === S.groupsAnswer) + 1 : 0, groupsTries: S.groupsTries,
    };
  }

  /* ───────── 힌트용 위치 ───────── */
  const pt = {
    straw: () => v.toS(straw.x, (sy(0) + sy(102)) / 2),
    cylinder: () => v.toS(CX, my(55)),
    thermo: () => v.toS(740, 63),
    lens: () => v.toS(lens.x, lens.y),
    firstMark: () => { const ks = TEMPS.filter((t) => t in S.marks); return v.toS(CX + IW + 10, ks.length ? my(10 + S.marks[ks[0]]) : my(50)); },
    graphCol: () => {
      const t = TEMPS.find((x) => S.pts[x] == null); if (t == null || !gw) return null;
      const r = gcv.getBoundingClientRect(), G = gGeom(gw, gh);
      const yv = S.table[t] != null ? S.table[t] : 70;
      return { x: r.left + gx(G, t), y: r.top + gy(G, yv) };
    },
  };

  function init() {
    buildTable(); buildGroups();
    $('#sInsert').addEventListener('click', () => { if (!C.locked()) { straw.drag = null; insert(); } });
    $('#sFlip').addEventListener('click', () => flip());
    $('#sMark').addEventListener('click', () => doMark());
    $('#sLens').addEventListener('click', () => { if (!C.locked()) lensCenter(); });
    $('#sGraphCheck').addEventListener('click', () => checkGraph());
    $('#sGroups').addEventListener('click', () => toggleGroups());
    $('#sSheet').addEventListener('click', () => openSheet());
    if (!S.fixed) { straw.x = HOLD.x; straw.yc = freeYc(); }
    render();
  }
  function onShow() { v.fit(); fitGraph(); render(); }
  function setQuality(q) { v.low = q === 'low'; v.fit(); fitGraph(); }
  function cancelDrag() { drag.cancel(); straw.drag = pen.drag = lens.drag = null; gdrag = null; }

  return { S, init, onShow, update, draw, render, reset, snapshot, restore, bridge, onKey, setQuality, cancelDrag, pt, tableOk, v };
}
