// ③ 오줌싸개 인형 — 왜 물이 뿜어져 나올까? (교과서 그림 Ⅵ-6 적용)
import { makeView, rrect, label, dragOn } from './view.js';

const VW = 880, VH = 640, TABLE = 560;
const HOT = { x0: 30, x1: 230, top: 330, surf: 352, T: 80 };
const COLD = { x0: 250, x1: 450, top: 330, surf: 352, T: 10 };
const ROOM = 20;
const SPOT = { hot: { x: 130, y: 552 }, cold: { x: 350, y: 552 }, tray: { x: 700, y: 474 }, table: { x: 505, y: TABLE } };
const TRAY = { x0: 560, x1: 872, y: 538 };
const KETTLE_REST = { x: 812, y: 196 };
const HOLE = { x: 31, y: -22 }, HOLE_IN = { x: 15, y: -22 };
const NP = 16;
const WHY = [
  { k: 'pour', t: '부은 뜨거운 물이 머리 속으로 들어가 물을 밀어서' },
  { k: 'air', t: '인형 속 공기 입자의 운동이 빨라져 공기의 부피가 커지면서 물을 밀어내서' },
  { k: 'grow', t: '인형 속 공기 입자가 커져서' },
  { k: 'boil', t: '인형 속 물이 끓어서' },
];

// 인형 속 빈 공간(국소 좌표: 발 아래 가운데가 0, 위쪽이 −)
const CAV_TOP = -173, CAV_BOT = -15;
function cavW(y) {
  let w = 0;
  const by = (y + 62) / 47; if (Math.abs(by) < 1) w = Math.max(w, 36 * Math.sqrt(1 - by * by));
  const hy = y + 140; if (Math.abs(hy) < 33) w = Math.max(w, Math.sqrt(33 * 33 - hy * hy));
  if (y >= -116 && y <= -100) w = Math.max(w, 13);
  return w;
}
const AREA = (() => {
  const a = []; let s = 0;
  for (let y = CAV_BOT; y >= CAV_TOP; y--) { s += 2 * cavW(y); a.push(s); }
  return { a, total: s };
})();
/** 물이 빈 공간의 frac만큼 찼을 때 물 높이(국소 y) */
function levelY(frac) {
  const want = frac * AREA.total;
  for (let i = 0; i < AREA.a.length; i++) if (AREA.a[i] >= want) return CAV_BOT - i;
  return CAV_TOP;
}
const shown = (w) => Math.min(0.92, w * 2);   // 화면 물 높이는 약 2배 과장

export function createDoll(C) {
  const $ = (s) => document.querySelector(s);
  const cv = $('#cvDoll');
  const v = makeView(cv, VW, VH);
  const S = {
    place: 'table', airT: ROOM, n: 1, w: 0, particles: false,
    whyAnswer: '', whyOk: false, whyTries: 0,
    hotDone: false, coldDone: false, squirtDone: false, squirtBase: 0, squirtOut: 0, everPoured: false,
  };
  const doll = { x: SPOT.table.x, y: SPOT.table.y, drag: null, anim: null };
  const kettle = { x: KETTLE_REST.x, y: KETTLE_REST.y, rot: 0, drag: null, anim: null };
  let pourBtn = false, pourKey = false, pouring = false, time = 0;
  let parts = [], bubbles = [], drops = [], pourDrops = [], puddle = 0, inflow = 0, outRate = 0;
  let lastBub = 0, lastGurgle = 0, lastHiss = 0, pourSnd = null;
  let dnAcc = 0;

  /* ───────── 입자 ───────── */
  const pSpeed = () => 30 + Math.max(0, S.airT - 5) * 1.25;   // 보기 쉽게 과장(온도가 높을수록 빠름)
  function freeSpot() {
    const lv = levelY(shown(S.w));
    for (let i = 0; i < 60; i++) {
      const y = CAV_TOP + 6 + Math.random() * (lv - CAV_TOP - 12);
      const x = (Math.random() * 2 - 1) * (cavW(y) - 6);
      if (y < lv - 5 && Math.abs(x) < cavW(y) - 5) return { x, y };
    }
    return { x: 0, y: -140 };
  }
  function addParticle(fade = true) {
    const p = freeSpot(), a = Math.random() * 6.28;
    parts.push({ ...p, dx: Math.cos(a), dy: Math.sin(a), f: 0.8 + Math.random() * 0.4, a: fade ? 0 : 1, leave: 0 });
  }
  function syncParticles() {
    const want = Math.max(0, Math.min(20, Math.round(NP * S.n)));
    const live = parts.filter((p) => !p.leave);
    if (live.length < want) for (let i = live.length; i < want; i++) addParticle(true);
    else if (live.length > want) {
      for (let i = 0; i < live.length - want; i++) {
        let best = live[0], bd = 1e9;
        for (const p of live) if (!p.leave) { const d = Math.hypot(p.x - HOLE_IN.x, p.y - HOLE_IN.y); if (d < bd) { bd = d; best = p; } }
        best.leave = 0.001;
      }
    }
  }

  /* ───────── 위치 ───────── */
  const submerged = () => S.place === 'hot' || S.place === 'cold';
  function zoneOf(x) {
    if (x >= HOT.x0 && x <= HOT.x1) return 'hot';
    if (x >= COLD.x0 && x <= COLD.x1) return 'cold';
    if (x >= TRAY.x0 - 10) return 'tray';
    return 'table';
  }
  function moveTo(place, anim = true) {
    if (C.locked()) return;
    const was = S.place;
    S.place = place;
    const to = SPOT[place];
    if (anim) doll.anim = { t: 0, ms: 520, from: { x: doll.x, y: doll.y }, to, arc: true };
    else { doll.x = to.x; doll.y = to.y; }
    if (place === 'hot' || place === 'cold') { if (was !== place) setTimeout(() => C.sfx.plop(), anim ? 420 : 0); }
    else C.sfx.tok();
    if (place === 'tray') { S.squirtBase = S.w; S.squirtOut = 0; }
    const msg = { hot: '뜨거운 물에 넣었어요. 구멍에서 무엇이 나오는지 봐요.', cold: '찬물에 넣었어요. 인형 속 공기는 어떻게 될까요?', tray: '쟁반 받침에 세웠어요. 주전자로 머리에 뜨거운 물을 부어 봐요.', table: '탁자 위에 놓았어요.' }[place];
    C.bubble($('#dollBubble'), msg, '', 2600);
    C.mark(); render();
  }

  /* ───────── 주전자 ───────── */
  const headTop = () => ({ x: doll.x, y: doll.y - 184 });
  function pourPose() { return { x: doll.x + 92, y: doll.y - 236 }; }
  function spoutTip() {
    const lx = -60, ly = -14, c = Math.cos(kettle.rot), s = Math.sin(kettle.rot);
    return { x: kettle.x + lx * c - ly * s, y: kettle.y + lx * s + ly * c };
  }
  function nearHead() { const t = spoutTip(), h = headTop(); return Math.abs(t.x - h.x) < 55 && t.y < h.y + 10 && t.y > h.y - 120; }
  function setPourBtn(on) {
    if (C.locked()) on = false;
    if (on === pourBtn) return;
    pourBtn = on;
    if (on) {
      if (S.place !== 'tray') { C.bubble($('#dollBubble'), '먼저 인형을 <b>쟁반 받침</b>에 세워요.', 'warn'); C.sfx.wrong(); pourBtn = false; return; }
      kettle.anim = { t: 0, ms: 300, from: { x: kettle.x, y: kettle.y, r: kettle.rot }, to: { ...pourPose(), r: -0.55 } };
    } else kettle.anim = { t: 0, ms: 380, from: { x: kettle.x, y: kettle.y, r: kettle.rot }, to: { ...KETTLE_REST, r: 0 } };
    $('#dPour').setAttribute('aria-pressed', pourBtn);
  }

  /* ───────── 끌기 ───────── */
  const kettleHit = (p) => Math.abs(p.x - kettle.x) < 62 && Math.abs(p.y - kettle.y) < 48;
  const dollHit = (p) => Math.abs(p.x - doll.x) < 50 && p.y < doll.y + 4 && p.y > doll.y - 188;
  const drag = dragOn(cv, v, {
    down: (p) => {
      if (C.locked()) return false;
      if (kettleHit(p)) { kettle.drag = { dx: kettle.x - p.x, dy: kettle.y - p.y }; kettle.anim = null; C.sfx.tok(); return true; }
      if (dollHit(p) && !doll.anim) { doll.drag = { dx: doll.x - p.x, dy: doll.y - p.y }; S.place = 'drag'; C.sfx.tok(); return true; }
      return false;
    },
    move: (p) => {
      if (kettle.drag) {
        kettle.x = Math.max(60, Math.min(VW - 50, p.x + kettle.drag.dx)); kettle.y = Math.max(50, Math.min(TABLE - 40, p.y + kettle.drag.dy));
        kettle.rot = nearHead() ? -0.55 : 0;
      } else if (doll.drag) { doll.x = Math.max(50, Math.min(VW - 50, p.x + doll.drag.dx)); doll.y = Math.max(200, Math.min(TABLE, p.y + doll.drag.dy)); C.mark(); }
    },
    up: () => {
      if (kettle.drag) { kettle.drag = null; kettle.anim = { t: 0, ms: 380, from: { x: kettle.x, y: kettle.y, r: kettle.rot }, to: { ...KETTLE_REST, r: 0 } }; }
      else if (doll.drag) { doll.drag = null; moveTo(zoneOf(doll.x)); }
    },
  });
  drag.hover((p) => { cv.style.cursor = kettleHit(p) || dollHit(p) ? 'grab' : 'default'; });

  /* ───────── 시간 흐름 ───────── */
  function update(dt0, mult) {
    const dt = dt0 * mult;
    time += dt;
    if (doll.anim) {
      const a = doll.anim; a.t += dt0 * 1000; const k = Math.min(1, a.t / a.ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      doll.x = a.from.x + (a.to.x - a.from.x) * e;
      doll.y = a.from.y + (a.to.y - a.from.y) * e - (a.arc ? Math.sin(Math.PI * k) * 70 : 0);
      if (k >= 1) doll.anim = null;
    }
    if (kettle.anim) {
      const a = kettle.anim; a.t += dt0 * 1000; const k = Math.min(1, a.t / a.ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      kettle.x = a.from.x + (a.to.x - a.from.x) * e; kettle.y = a.from.y + (a.to.y - a.from.y) * e; kettle.rot = a.from.r + (a.to.r - a.from.r) * e;
      if (k >= 1) kettle.anim = null;
    }
    if (pourBtn && S.place === 'tray' && !kettle.anim) { const pp = pourPose(); kettle.x = pp.x; kettle.y = pp.y; kettle.rot = -0.55; }
    const wasPouring = pouring;
    pouring = !doll.anim && S.place === 'tray' && ((kettle.drag && nearHead()) || ((pourBtn || pourKey) && !kettle.anim && nearHead()));
    if (pourKey && S.place === 'tray' && !pourBtn) setPourBtn(true);
    if (pouring && !wasPouring) { S.everPoured = true; pourSnd = C.sfx.pourStart(); }
    if (!pouring && wasPouring && pourSnd) { pourSnd.stop(); pourSnd = null; }
    if (kettle.drag && !nearHead() && S.place !== 'tray' && Math.hypot(spoutTip().x - headTop().x, spoutTip().y - headTop().y) < 90) {
      if (time - lastHiss > 3) { lastHiss = time; C.bubble($('#dollBubble'), '먼저 인형을 <b>쟁반 받침</b>에 세워요.', 'warn'); }
    }

    // 인형 속 공기 온도
    let env = ROOM, tau = 6;
    if (S.place === 'hot') { env = HOT.T; tau = 1.5; }
    else if (S.place === 'cold') { env = COLD.T; tau = 1.5; }
    else if (pouring) { env = 80; tau = 1.5; }
    S.airT += (env - S.airT) * (1 - Math.exp(-dt / tau));

    // 공기 부피(빈 공간=1, 실온 20 ℃에서 공기만 있을 때 1) ∝ 남은 공기의 양 × (273 + 온도)
    const k = (273 + S.airT) / (273 + ROOM);
    const V = S.n * k;
    const prevW = S.w, prevN = S.n;
    const flow = 1 - Math.exp(-dt / 0.35);
    if (submerged()) {
      const target = Math.max(0, 1 - V);
      S.w += (target - S.w) * flow;
      if (V > 1) S.n = 1 / k;                  // 넘치는 공기는 공기 방울로 나감
    } else {
      if (V > 1 - S.w) {                       // 공기가 커지면 먼저 물을 밀어냄
        const target = Math.max(0, 1 - V);
        S.w += (target - S.w) * flow;
        if (V > 1) S.n = 1 / k;                // 물이 없으면 공기가 구멍으로 빠져나감
      } else S.n = (1 - S.w) / k;              // 공기가 줄어든 만큼 바깥 공기가 들어옴
    }
    if (S.w < 1e-4) S.w = 0;
    const dw = S.w - prevW;
    outRate = submerged() ? 0 : Math.max(0, -dw / Math.max(dt, 1e-4));
    inflow = submerged() ? Math.max(0, dw / Math.max(dt, 1e-4)) : 0;
    if (pouring && S.place === 'tray' && dw < 0) S.squirtOut += -dw;
    const dn = S.n - prevN;
    if (submerged() && dn < 0) dnAcc += -dn * 70;

    // 미션 판정 상태(화면에 보이는 것과 같은 조건)
    if (S.place === 'hot' && S.airT > 75 && S.n < 0.97) S.hotDone = true;
    if (S.place === 'cold' && shown(S.w) > 0.3) S.coldDone = true;
    if (S.place === 'tray' && S.squirtBase > 0.03 && S.squirtOut / S.squirtBase > 0.5) S.squirtDone = true;

    // 효과(공기 방울·물 들어옴·물줄기)
    const hw = { x: doll.x + HOLE.x, y: doll.y + HOLE.y };
    while (dnAcc >= 1) {
      dnAcc -= 1;
      bubbles.push({ x: hw.x + 4, y: hw.y, r: 3 + Math.random() * 4, vy: -60 - Math.random() * 40, ph: Math.random() * 6 });
      if (time - lastBub > 0.18) { lastBub = time; C.sfx.blub(); }
    }
    const surf = S.place === 'hot' ? HOT.surf : COLD.surf;
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.y += b.vy * dt; b.x += Math.sin(time * 8 + b.ph) * 0.4; if (b.y < surf + 2 || !submerged()) bubbles.splice(i, 1); }
    if (inflow > 0.01 && time - lastGurgle > 0.35) { lastGurgle = time; C.sfx.gurgle(); }
    if (outRate > 0.02 && !doll.drag) {
      const n = Math.min(4, 1 + Math.floor(outRate * 6));
      for (let i = 0; i < n; i++) drops.push({ x: hw.x + 2, y: hw.y + (Math.random() - 0.5) * 2, vx: 60 + 380 * Math.min(0.7, outRate) + Math.random() * 15, vy: -20 - Math.random() * 20 });
      if (time - lastHiss > 0.3) { lastHiss = time; C.sfx.hiss(Math.min(1, outRate)); }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y > TRAY.y - 2) { drops.splice(i, 1); puddle = Math.min(1, puddle + 0.002); }
      else if (d.y > VH) drops.splice(i, 1);
    }
    if (pouring) {
      const t = spoutTip();
      for (let i = 0; i < 2; i++) pourDrops.push({ x: t.x + (Math.random() - 0.5) * 3, y: t.y, vx: -10 + Math.random() * 10, vy: 30 });
    }
    const ht = headTop();
    for (let i = pourDrops.length - 1; i >= 0; i--) {
      const d = pourDrops[i]; d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y > ht.y + 8) pourDrops.splice(i, 1);
    }
    if (pouring) puddle = Math.min(1, puddle + 0.05 * dt);

    // 입자
    syncParticles();
    const sp = pSpeed(), lv = levelY(shown(S.w));
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p.leave) {
        p.leave += dt;
        const tx = p.leave < 0.6 ? HOLE_IN.x : HOLE.x + 30, ty = HOLE.y;
        p.x += (tx - p.x) * Math.min(1, dt * 6); p.y += (ty - p.y) * Math.min(1, dt * 6);
        if (p.leave > 0.6) p.a = Math.max(0, p.a - dt * 2.5);
        if (p.leave > 1.1) parts.splice(i, 1);
        continue;
      }
      p.a = Math.min(1, p.a + dt * 2);
      const s = sp * p.f;
      const nx = p.x + p.dx * s * dt, ny = p.y + p.dy * s * dt;
      const ok = (x, y) => y > CAV_TOP + 5 && y < lv - 5 && Math.abs(x) < cavW(y) - 5;
      if (ok(nx, ny)) { p.x = nx; p.y = ny; }
      else if (ok(p.x - p.dx * s * dt, ny)) { p.dx = -p.dx; p.y = ny; }
      else if (ok(nx, p.y - p.dy * s * dt)) { p.dy = -p.dy; p.x = nx; }
      else { p.dx = -p.dx; p.dy = -p.dy; if (!ok(p.x, p.y)) { const q = freeSpot(); p.x = q.x; p.y = q.y; } }
    }
    C.mark();
  }

  /* ───────── 그리기 ───────── */
  function cavPath(c) {
    c.beginPath(); c.ellipse(0, -62, 36, 47, 0, 0, Math.PI * 2);
    c.moveTo(33, -140); c.arc(0, -140, 33, 0, Math.PI * 2);
    c.rect(-13, -118, 26, 20);
    c.rect(HOLE_IN.x - 2, HOLE.y - 3, HOLE.x - HOLE_IN.x + 2, 6);
  }
  function drawDoll(c) {
    c.save(); c.translate(doll.x, doll.y);
    if (doll.drag) c.rotate(Math.sin(time * 6) * 0.03);
    // 그림자
    if (!submerged() && !doll.drag) { c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(0, 0, 40, 6, 0, 0, Math.PI * 2); c.fill(); }
    // 몸(반투명 갈색 도자기)
    c.fillStyle = 'rgba(150,92,52,.78)';
    c.beginPath(); c.ellipse(-30, -4, 16, 7, 0, 0, Math.PI * 2); c.ellipse(30, -4, 16, 7, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(-44, -82, 11, 24, 0.5, 0, Math.PI * 2); c.ellipse(44, -82, 11, 24, -0.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(0, -62, 46, 58, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(0, -140, 42, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(95,55,28,.9)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, -62, 46, 58, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(0, -140, 42, 0, Math.PI * 2); c.stroke();
    // 속 빈 공간: 공기 + 물
    c.save(); cavPath(c); c.clip();
    c.fillStyle = S.particles ? 'rgba(236,248,255,.95)' : 'rgba(196,232,252,.95)'; c.fillRect(-50, -180, 100, 175);
    const lv = levelY(shown(S.w));
    if (S.w > 0) {
      const wg = c.createLinearGradient(0, lv, 0, CAV_BOT);
      wg.addColorStop(0, 'rgba(70,140,220,.9)'); wg.addColorStop(1, 'rgba(40,100,190,.95)');
      c.fillStyle = wg; c.fillRect(-50, lv, 100, CAV_BOT - lv + 8);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-50, lv, 100, 1.5);
    }
    c.restore();
    c.strokeStyle = 'rgba(95,55,28,.55)'; c.lineWidth = 1.2; cavPath(c); c.stroke();
    // 입자
    if (S.particles) {
      const r = C.isLow() ? 3.5 : 4.2;
      for (const p of parts) {
        c.globalAlpha = p.a; c.fillStyle = p.leave ? '#0f8a8f' : '#1aa3a8';
        c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
    }
    // 얼굴(머리 앞)
    c.fillStyle = '#3b2412';
    c.beginPath(); c.arc(-13, -150, 3.2, 0, Math.PI * 2); c.arc(13, -150, 3.2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3b2412'; c.lineWidth = 2; c.beginPath(); c.arc(0, -134, 9, 0.2, Math.PI - 0.2); c.stroke();
    c.fillStyle = 'rgba(240,120,110,.5)'; c.beginPath(); c.arc(-22, -136, 5, 0, Math.PI * 2); c.arc(22, -136, 5, 0, Math.PI * 2); c.fill();
    // 구멍
    c.fillStyle = '#2a170a'; c.beginPath(); c.ellipse(HOLE.x, HOLE.y, 2.6, 3.4, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    // 온도 표
    const side = S.place === 'tray' && !doll.anim;
    const tagY = side ? doll.y - 150 : submerged() ? Math.min(doll.y - 198, HOT.top - 14) : doll.y - 200;
    label(c, `🌡 인형 속 공기 ${Math.round(S.airT)} ℃`, side ? doll.x - 52 : doll.x, tagY, { align: side ? 'right' : 'center', size: 13.5, weight: 800, color: S.airT > 50 ? '#b0300c' : S.airT < 16 ? '#1f5fbf' : '#33404f', bg: 'rgba(255,255,255,.92)', pad: 5 });
  }
  function drawTub(c, tub, name, front) {
    const { x0, x1, top, surf } = tub, w = x1 - x0;
    if (!front) {
      c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse((x0 + x1) / 2, TABLE + 2, w / 2, 7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(235,245,250,.6)'; c.fillRect(x0, top, w, TABLE - top);
      return;
    }
    const hot = tub === HOT;
    const g = c.createLinearGradient(0, surf, 0, TABLE);
    g.addColorStop(0, hot ? 'rgba(240,150,110,.42)' : 'rgba(110,175,235,.42)'); g.addColorStop(1, hot ? 'rgba(225,110,80,.5)' : 'rgba(70,140,220,.5)');
    c.fillStyle = g; c.fillRect(x0 + 3, surf, w - 6, TABLE - surf - 3);
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath();
    for (let x = x0 + 3; x <= x1 - 3; x += 6) { const y = surf + Math.sin(x * 0.08 + time * 2) * 1.5; x === x0 + 3 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    c.strokeStyle = '#8ea6b6'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x0, top); c.lineTo(x0, TABLE - 2); c.lineTo(x1, TABLE - 2); c.lineTo(x1, top); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x0 + 6, top + 6, 5, TABLE - top - 14);
    if (!hot) {
      c.fillStyle = 'rgba(240,250,255,.9)'; c.strokeStyle = 'rgba(150,190,220,.9)'; c.lineWidth = 1.5;
      for (const [dx, r] of [[30, 0.2], [150, -0.3]]) { c.save(); c.translate(x0 + dx, surf + 4 + Math.sin(time + dx) * 1.5); c.rotate(r); rrect(c, -14, -12, 28, 24, 5); c.fill(); c.stroke(); c.restore(); }
    } else if (!C.isLow()) {
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const ph = (time * 0.5 + i / 4) % 1, x = x0 + 30 + i * 46, y0 = top - 4 - ph * 40;
        c.globalAlpha = 1 - ph; c.beginPath();
        for (let k = 0; k <= 8; k++) { const yy = y0 - k * 3, xx = x + Math.sin(k * 0.8 + time * 3 + i) * 4; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    label(c, name, (x0 + x1) / 2, top - 52, { size: 15, weight: 800, color: hot ? '#b0300c' : '#1f5fbf', bg: 'rgba(255,255,255,.9)', pad: 6 });
  }
  function drawTray(c) {
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse((TRAY.x0 + TRAY.x1) / 2, TABLE + 1, (TRAY.x1 - TRAY.x0) / 2, 6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b9c4cc'; c.beginPath(); c.moveTo(TRAY.x0, TRAY.y); c.lineTo(TRAY.x1, TRAY.y); c.lineTo(TRAY.x1 - 10, TABLE); c.lineTo(TRAY.x0 + 10, TABLE); c.closePath(); c.fill();
    c.strokeStyle = '#8b98a2'; c.lineWidth = 2; c.stroke();
    if (puddle > 0) { c.fillStyle = 'rgba(80,150,225,.55)'; c.beginPath(); c.ellipse(770, TRAY.y + 8, 30 + 70 * puddle, 4 + 3 * puddle, 0, 0, Math.PI * 2); c.fill(); }
    // 받침(시험관)
    c.fillStyle = '#8a6a48'; rrect(c, SPOT.tray.x - 34, TRAY.y - 30, 68, 30, 5); c.fill();
    c.fillStyle = 'rgba(225,240,248,.9)'; rrect(c, SPOT.tray.x - 8, SPOT.tray.y, 16, TRAY.y - 24 - SPOT.tray.y, 6); c.fill();
    c.strokeStyle = '#8ea6b6'; c.lineWidth = 1.5; c.stroke();
    label(c, '쟁반·받침', (TRAY.x0 + TRAY.x1) / 2 + 60, TABLE + 18, { size: 13, color: '#3b2a14' });
  }
  function drawKettle(c) {
    c.save(); c.translate(kettle.x, kettle.y); c.rotate(kettle.rot);
    c.fillStyle = '#c94f3d';
    c.beginPath(); c.moveTo(-34, -6); c.quadraticCurveTo(-52, -10, -62, -16); c.lineTo(-58, -8); c.quadraticCurveTo(-46, 4, -30, 14); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, 6, 40, 34, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#a73b2c'; rrect(c, -20, -34, 40, 10, 4); c.fill();
    c.strokeStyle = '#3a3f46'; c.lineWidth = 6; c.beginPath(); c.arc(0, -10, 34, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-14, -4, 10, 14, -0.4, 0, Math.PI * 2); c.fill();
    c.restore();
    if (!kettle.drag && !pourBtn) label(c, '주전자(뜨거운 물)', kettle.x, kettle.y + 56, { size: 13, weight: 700, color: '#7a2a1c', bg: 'rgba(255,255,255,.85)' });
  }
  function drawPour(c) {
    if (!pourDrops.length && !pouring) return;
    c.fillStyle = 'rgba(90,160,230,.85)';
    for (const d of pourDrops) { c.beginPath(); c.arc(d.x, d.y, 2.6, 0, Math.PI * 2); c.fill(); }
    if (pouring) {
      // 머리·몸 겉을 타고 흐르는 물
      c.strokeStyle = 'rgba(90,160,230,.55)'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.arc(doll.x, doll.y - 140, 44, -Math.PI / 2, Math.PI * 0.45); c.stroke();
      c.beginPath(); c.ellipse(doll.x, doll.y - 62, 48, 60, 0, -Math.PI * 0.42, Math.PI * 0.05); c.stroke();
      c.beginPath(); c.arc(doll.x, doll.y - 140, 44, Math.PI * 0.55, Math.PI * 1.5); c.stroke();
    }
  }
  function draw() {
    if (!v.visible() || !v.begin()) return;
    const c = v.ctx;
    const g = c.createLinearGradient(0, v.T, 0, TABLE); g.addColorStop(0, '#f4efe6'); g.addColorStop(1, '#e6ddcf');
    c.fillStyle = g; c.fillRect(v.L, v.T, v.R - v.L, TABLE - v.T);
    const t = c.createLinearGradient(0, TABLE, 0, v.B); t.addColorStop(0, '#9c7a55'); t.addColorStop(1, '#7f5f3e');
    c.fillStyle = t; c.fillRect(v.L, TABLE, v.R - v.L, v.B - TABLE);
    drawTub(c, HOT, '뜨거운 물(약 80 ℃)', false);
    drawTub(c, COLD, '찬물(약 10 ℃)', false);
    drawTray(c);
    drawDoll(c);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.strokeStyle = 'rgba(120,170,210,.9)'; c.lineWidth = 1.2;
    for (const b of bubbles) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill(); c.stroke(); }
    drawTub(c, HOT, '뜨거운 물(약 80 ℃)', true);
    drawTub(c, COLD, '찬물(약 10 ℃)', true);
    if (inflow > 0.01 && submerged()) {
      const hx = doll.x + HOLE.x, hy = doll.y + HOLE.y;
      c.strokeStyle = 'rgba(30,90,200,.9)'; c.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) { const k = ((time * 2 + i / 3) % 1); c.beginPath(); c.moveTo(hx + 26 - k * 22, hy - 4 + i * 4); c.lineTo(hx + 20 - k * 22, hy - 4 + i * 4); c.stroke(); }
      label(c, '물이 들어가요', hx + 34, hy - 16, { size: 12.5, weight: 800, color: '#1f5fbf', align: 'left', bg: 'rgba(255,255,255,.85)' });
    }
    c.fillStyle = 'rgba(60,130,215,.9)';
    for (const d of drops) { c.beginPath(); c.arc(d.x, d.y, 2.8, 0, Math.PI * 2); c.fill(); }
    drawPour(c);
    drawKettle(c);
  }

  /* ───────── 패널 ───────── */
  function stateText() {
    const water = shown(S.w);
    const wt = water > 0.6 ? '물이 많이' : water > 0.25 ? '물이 꽤' : water > 0.03 ? '물이 조금' : '';
    const where = { hot: '뜨거운 물 속', cold: '찬물 속', tray: '쟁반 받침 위', table: '탁자 위', drag: '옮기는 중' }[S.place];
    let s = `인형은 지금 <b>${where}</b>에 있어요. 인형 속에는 ${wt ? `<b>${wt}</b> 들어 있어요.` : '<b>공기만</b> 있어요.'}`;
    if (pouring && outRate > 0.02) s += ' 구멍에서 물이 뿜어져 나와요!';
    else if (submerged() && dnAcc > 0 && S.airT > 60 && S.n < 0.99 && S.airT < 79.5) s += ' 구멍에서 공기 방울이 나와요.';
    return s;
  }
  let lastText = '';
  function render() {
    $('#dAir').textContent = `인형 속 공기 ${Math.round(S.airT)} ℃`;
    const t = stateText(); if (t !== lastText) { $('#dState').innerHTML = t; lastText = t; }
    $('#dParticles').setAttribute('aria-pressed', S.particles);
    const open = S.squirtDone;
    $('#whyLock').hidden = open;
    $('#whyOpts').hidden = !open;
    document.querySelectorAll('#whyOpts [data-k]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.k === S.whyAnswer); b.disabled = !open || S.whyOk;
      b.classList.toggle('ok', S.whyOk && b.dataset.k === S.whyAnswer);
    });
    $('#dWhyCheck').disabled = !open || !S.whyAnswer || S.whyOk;
    $('#dWhyCheck').hidden = !open;
    if (S.whyOk && !$('#dWhyFb').textContent) { $('#dWhyFb').className = 'fb good'; $('#dWhyFb').textContent = '✓ 인형 속 공기 입자 운동이 빨라져 공기의 부피가 커지면서 물을 밀어냈어요.'; }
    ['#dHot', '#dCold', '#dTray'].forEach((id, i) => { $(id).classList.toggle('on', S.place === ['hot', 'cold', 'tray'][i]); });
    C.refresh && C.refresh();
  }
  let lastRender = 0;
  function tickRender() { const n = performance.now(); if (n - lastRender > 200) { lastRender = n; render(); } }

  function buildWhy() {
    $('#whyOpts').innerHTML = WHY.map((o, i) => `<button class="btn chip" data-k="${o.k}" aria-pressed="false">${i + 1}. ${o.t}</button>`).join('');
    $('#whyOpts').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b || C.locked() || S.whyOk || b.disabled) return;
      S.whyAnswer = b.dataset.k; $('#dWhyFb').textContent = ''; C.sfx.tok(); C.mark(); render();
    });
    $('#dWhyCheck').addEventListener('click', () => {
      if (C.locked() || !S.whyAnswer || S.whyOk) return;
      S.whyTries++;
      const fb = $('#dWhyFb');
      if (S.whyAnswer === 'air') { S.whyOk = true; fb.className = 'fb good'; fb.textContent = '✓ 인형 속 공기 입자 운동이 빨라져 공기의 부피가 커지면서 물을 밀어냈어요.'; C.sfx.ding(); }
      else { fb.className = 'fb warn'; fb.textContent = '[⚬ 입자로 보기]를 켜고 다시 부어 봐요. 그리고 다시 골라요.'; C.sfx.wrong(); }
      C.mark(); render();
    });
  }

  function snapshot() {
    return { place: S.place === 'drag' ? 'table' : S.place, airT: Math.round(S.airT * 10) / 10, n: +S.n.toFixed(4), w: +S.w.toFixed(4), particles: S.particles,
      whyAnswer: S.whyAnswer, whyOk: S.whyOk, whyTries: S.whyTries, hotDone: S.hotDone, coldDone: S.coldDone, squirtDone: S.squirtDone,
      squirtBase: +S.squirtBase.toFixed(4), squirtOut: +S.squirtOut.toFixed(4), everPoured: S.everPoured };
  }
  function restore(d) {
    if (!d) return;
    Object.assign(S, d);
    if (!SPOT[S.place]) S.place = 'table';
    doll.x = SPOT[S.place].x; doll.y = SPOT[S.place].y;
    parts = []; for (let i = 0; i < Math.round(NP * S.n); i++) addParticle(false);
  }
  function reset() {
    Object.assign(S, { place: 'table', airT: ROOM, n: 1, w: 0, particles: false, whyAnswer: '', whyOk: false, hotDone: false, coldDone: false, squirtDone: false, squirtBase: 0, squirtOut: 0, everPoured: false });
    doll.x = SPOT.table.x; doll.y = SPOT.table.y; doll.anim = null;
    kettle.x = KETTLE_REST.x; kettle.y = KETTLE_REST.y; kettle.rot = 0; kettle.anim = null;
    pourBtn = false; pourKey = false; bubbles = []; drops = []; pourDrops = []; puddle = 0;
    parts = []; for (let i = 0; i < NP; i++) addParticle(false);
    $('#dWhyFb').textContent = ''; render();
  }
  function bridge() {
    return { dollPlace: S.place === 'drag' ? 'table' : S.place, dollAirTemp: Math.round(S.airT), dollWater: Math.round(shown(S.w) * 100),
      squirted: S.squirtBase > 0 ? Math.round(Math.min(1, S.squirtOut / S.squirtBase) * 100) : 0,
      dollWhyAnswer: S.whyAnswer ? WHY.findIndex((o) => o.k === S.whyAnswer) + 1 : 0, dollWhyTries: S.whyTries };
  }
  const pt = {
    doll: () => v.toS(doll.x, doll.y - 90),
    head: () => v.toS(doll.x, doll.y - 150),
    tag: () => (S.place === 'tray' ? v.toS(doll.x - 120, doll.y - 150) : v.toS(doll.x, S.place === 'hot' || S.place === 'cold' ? Math.min(doll.y - 198, HOT.top - 14) : doll.y - 200)),
    hot: () => v.toS(130, 440), cold: () => v.toS(350, 440), stand: () => v.toS(SPOT.tray.x, SPOT.tray.y - 20),
    kettle: () => v.toS(kettle.x, kettle.y),
    headTop: () => v.toS(doll.x + 40, doll.y - 200),
  };
  function onKey(e) {
    if (e.code === 'Space' && !e.target.closest('input, textarea, select')) { e.preventDefault(); if (!e.repeat) { pourKey = true; setPourBtn(true); } }
  }
  function onKeyUp(e) { if (e.code === 'Space') { pourKey = false; setPourBtn(false); } }
  function init() {
    parts = []; for (let i = 0; i < Math.round(NP * S.n); i++) addParticle(false);
    buildWhy();
    $('#dHot').addEventListener('click', () => moveTo('hot'));
    $('#dCold').addEventListener('click', () => moveTo('cold'));
    $('#dTray').addEventListener('click', () => moveTo('tray'));
    $('#dParticles').addEventListener('click', () => { if (C.locked()) return; S.particles = !S.particles; S.particles ? C.sfx.on() : C.sfx.off(); C.mark(); render(); });
    const pb = $('#dPour');
    pb.addEventListener('pointerdown', (e) => { e.preventDefault(); try { pb.setPointerCapture(e.pointerId); } catch { /* 무시 */ } setPourBtn(true); });
    const off = () => setPourBtn(false);
    pb.addEventListener('pointerup', off); pb.addEventListener('pointercancel', off); pb.addEventListener('lostpointercapture', off);
    pb.addEventListener('click', (e) => { if (e.detail === 0) { setPourBtn(true); setTimeout(off, 1500); } });   // 키보드(Enter)로 누르면 1.5초 붓기
    render();
  }
  function onShow() { v.fit(); render(); }
  function onHide() { setPourBtn(false); pourKey = false; if (pourSnd) { pourSnd.stop(); pourSnd = null; } }
  function setQuality(q) { v.low = q === 'low'; v.fit(); }
  function cancelDrag() { drag.cancel(); if (doll.drag) { doll.drag = null; moveTo(zoneOf(doll.x), false); } kettle.drag = null; setPourBtn(false); }
  return { S, init, onShow, onHide, update: (dt, m) => { update(dt, m); tickRender(); }, draw, render, reset, snapshot, restore, bridge, onKey, onKeyUp, setQuality, cancelDrag, pt, v, water: () => shown(S.w), pouring: () => pouring };
}
