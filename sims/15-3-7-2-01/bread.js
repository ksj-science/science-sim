// 탭 ② — 건포도 빵 속 일부를 확대한 창 (2D 캔버스). 길이 단위: cm
// 창은 늘 '내 은하'(기준 건포도) 둘레를 비춤. 반죽은 모든 방향으로 같은 비율 k배로 부풂.
// 반죽은 창 밖으로도 계속 이어짐(가장자리 없음) — 이름(글자) 있는 건포도 16개 둘레에 같은 무늬의 이름 없는 건포도가 이어져 있음.

export const NAMES = ['가', '나', '다', '라', '마', '바', '사', '아', '자', '차', '카', '타', '파', '하', '거', '너'];
const PX = 14.4, PY = 12.8;          // 무늬 한 칸(가로·세로, cm) — 4×4 건포도
export const RAISINS = (() => {
  let s = 12345;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = (c - 1.5) * (PX / 4) + (rnd() - 0.5) * 1.3;
    const y = (r - 1.5) * (PY / 4) + (rnd() - 0.5) * 1.2;
    out.push({ id: NAMES[r * 4 + c], x: +x.toFixed(2), y: +y.toFixed(2) });
  }
  return out;
})();
export const byName = id => RAISINS.find(r => r.id === id);
/** 반죽일 때(1배) 두 건포도 사이 거리(cm, 소수 첫째 자리) */
export const dist0 = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 10) / 10;

export function createBread(canvas, { onPick, onDecor, isLocked, getState }) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, ppc = 36, quality = 'high';
  let view = { x: 0, y: 0 }, pan = null;   // 창 가운데(반죽 좌표, cm)
  let doughPat = null;

  function layout() {
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2) * (quality === 'high' ? 1 : 0.75);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // 창 가로에 반죽 약 24 cm가 보이게(좁은 화면은 세로 기준 18 cm)
    ppc = Math.max(22, Math.min(W / 24, H / 17));
    makePattern();
    draw();
  }

  function makePattern() {
    const S = 160, c = document.createElement('canvas'); c.width = c.height = S;
    const p = c.getContext('2d');
    p.fillStyle = '#eccf9c'; p.fillRect(0, 0, S, S);
    let s = 99;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const n = quality === 'high' ? 260 : 90;
    for (let i = 0; i < n; i++) {
      p.fillStyle = rnd() < 0.5 ? `rgba(255,246,222,${0.25 + rnd() * 0.3})` : `rgba(196,150,90,${0.12 + rnd() * 0.18})`;
      p.beginPath(); p.ellipse(rnd() * S, rnd() * S, 1 + rnd() * 3, 0.6 + rnd() * 1.6, rnd() * 3, 0, Math.PI * 2); p.fill();
    }
    doughPat = g.createPattern(c, 'repeat');
  }

  // 반죽 좌표(cm) → 화면(px): 창 가운데 view를 기준으로 k배
  const toScr = (x, y, k) => ({ x: W / 2 + (x - view.x) * k * ppc, y: H / 2 + (y - view.y) * k * ppc });

  function setView(id, animate) {
    const r = byName(id);
    if (!r) return;
    if (animate) pan = { fx: view.x, fy: view.y, tx: r.x, ty: r.y, t: 0 };
    else { view = { x: r.x, y: r.y }; pan = null; }
  }

  function raisin(x, y, rad, named) {
    g.fillStyle = 'rgba(80,45,20,.25)';
    g.beginPath(); g.ellipse(x + 1.5, y + 2, rad * 1.1, rad * 0.8, 0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = named ? '#5b2c1a' : '#6d3a24';
    g.beginPath(); g.ellipse(x, y, rad * 1.05, rad * 0.82, 0.4, 0, Math.PI * 2); g.fill();
    if (quality === 'high') {
      g.strokeStyle = 'rgba(30,10,4,.55)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x - rad * 0.5, y - rad * 0.1); g.quadraticCurveTo(x, y + rad * 0.3, x + rad * 0.55, y - rad * 0.05); g.stroke();
      g.fillStyle = 'rgba(255,220,200,.35)';
      g.beginPath(); g.ellipse(x - rad * 0.35, y - rad * 0.35, rad * 0.32, rad * 0.18, -0.5, 0, Math.PI * 2); g.fill();
    }
  }

  function arrow(x0, y0, x1, y1) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 6) return;
    const ux = (x1 - x0) / L, uy = (y1 - y0) / L, h = Math.min(10, L * 0.45);
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8); g.stroke();
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * h - uy * h * 0.55, y1 - uy * h + ux * h * 0.55);
    g.lineTo(x1 - ux * h + uy * h * 0.55, y1 - uy * h - ux * h * 0.55); g.closePath(); g.fill();
  }

  function draw() {
    if (!W) return;
    const st = getState();
    const k = st.k, obs = st.obs ? byName(st.obs) : null;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 반죽 (가장자리 없이 창 전체)
    const tx = (W / 2 - view.x * k * ppc), ty = (H / 2 - view.y * k * ppc);
    if (doughPat && doughPat.setTransform) doughPat.setTransform(new DOMMatrix().translate(tx, ty).scale(k * 0.9));
    g.fillStyle = doughPat || '#eccf9c';
    g.fillRect(0, 0, W, H);
    // 격자(반죽에 그린 좌표선, 2 cm 간격) — 반죽과 함께 늘어남
    const step = 2;
    g.strokeStyle = 'rgba(150,105,55,.28)'; g.lineWidth = 1;
    const x0 = view.x - W / 2 / (k * ppc), x1 = view.x + W / 2 / (k * ppc);
    const y0 = view.y - H / 2 / (k * ppc), y1 = view.y + H / 2 / (k * ppc);
    g.beginPath();
    for (let x = Math.floor(x0 / step) * step; x <= x1; x += step) { const p = toScr(x, 0, k); g.moveTo(p.x, 0); g.lineTo(p.x, H); }
    for (let y = Math.floor(y0 / step) * step; y <= y1; y += step) { const p = toScr(0, y, k); g.moveTo(0, p.y); g.lineTo(W, p.y); }
    g.stroke();

    const rad = 7;
    // 이름 없는 건포도(같은 무늬가 이어짐)
    const ci0 = Math.floor((x0 - PX / 2) / PX) - 1, ci1 = Math.ceil((x1 + PX / 2) / PX) + 1;
    const cj0 = Math.floor((y0 - PY / 2) / PY) - 1, cj1 = Math.ceil((y1 + PY / 2) / PY) + 1;
    for (let i = ci0; i <= ci1; i++) for (let j = cj0; j <= cj1; j++) {
      if (i === 0 && j === 0) continue;
      for (const r of RAISINS) {
        const p = toScr(r.x + i * PX, r.y + j * PY, k);
        if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) continue;
        raisin(p.x, p.y, rad, false);
      }
    }
    // 화살표: 처음 자리(흐린 동그라미) → 지금 자리, 길이 = 늘어난 거리
    if (obs && k > 1.001) {
      for (const r of RAISINS) {
        if (r === obs) continue;
        const a = toScr(r.x, r.y, 1), b = toScr(r.x, r.y, k);
        const ga = { x: W / 2 + (a.x - W / 2), y: H / 2 + (a.y - H / 2) };
        if (ga.x < -10 || ga.y < -10 || ga.x > W + 10 || ga.y > H + 10) continue;
        g.strokeStyle = 'rgba(91,44,26,.45)'; g.setLineDash([3, 3]); g.lineWidth = 1.4;
        g.beginPath(); g.arc(ga.x, ga.y, rad, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
        const ux = b.x - ga.x, uy = b.y - ga.y, L = Math.hypot(ux, uy) || 1;
        arrow(ga.x + ux / L * (rad + 2), ga.y + uy / L * (rad + 2), b.x - ux / L * (rad + 3), b.y - uy / L * (rad + 3));
      }
    }
    // 잰 건포도까지 점선
    if (obs) {
      const o = toScr(obs.x, obs.y, k);
      for (const row of st.rows) {
        const r = byName(row.id); if (!r) continue;
        const p = toScr(r.x, r.y, k);
        g.strokeStyle = 'rgba(30,90,200,.75)'; g.lineWidth = 2; g.setLineDash([6, 5]);
        g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(p.x, p.y); g.stroke(); g.setLineDash([]);
      }
    }
    // 이름 있는 건포도
    g.font = '700 13px "Noto Sans KR", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    for (const r of RAISINS) {
      const p = toScr(r.x, r.y, k);
      if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) continue;
      const measured = st.rows.some(x => x.id === r.id);
      if (st.measure && obs && r !== obs) {
        g.strokeStyle = 'rgba(30,90,200,.8)'; g.lineWidth = 2;
        g.beginPath(); g.arc(p.x, p.y, rad + 7, 0, Math.PI * 2); g.stroke();
      }
      raisin(p.x, p.y, rad, true);
      const lbl = r.id;
      const tw = g.measureText(lbl).width + 8;
      g.fillStyle = measured ? 'rgba(30,90,200,.9)' : 'rgba(255,255,255,.88)';
      g.beginPath(); g.roundRect(p.x - tw / 2, p.y + rad + 3, tw, 18, 6); g.fill();
      g.fillStyle = measured ? '#fff' : '#4a2a10';
      g.fillText(lbl, p.x, p.y + rad + 4);
    }
    // 내 은하
    if (obs) {
      const o = toScr(obs.x, obs.y, k);
      const glow = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, 30);
      glow.addColorStop(0, 'rgba(255,214,80,.55)'); glow.addColorStop(1, 'rgba(255,214,80,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(o.x, o.y, 30, 0, Math.PI * 2); g.fill();
      raisin(o.x, o.y, rad, true);
      g.strokeStyle = '#f5b400'; g.lineWidth = 3.5;
      g.beginPath(); g.arc(o.x, o.y, rad + 5, 0, Math.PI * 2); g.stroke();
      const t = `★ 내 은하 (${obs.id})`;
      g.font = '800 14px "Noto Sans KR", sans-serif';
      const tw = g.measureText(t).width + 14;
      g.fillStyle = '#f5b400'; g.beginPath(); g.roundRect(o.x - tw / 2, o.y - rad - 32, tw, 24, 8); g.fill();
      g.fillStyle = '#2b1d00'; g.textBaseline = 'middle'; g.fillText(t, o.x, o.y - rad - 20);
    }
    // 위쪽 부푼 정도 띠
    const bw = Math.min(290, W - 40), bx = W - bw - 16, by = 14;
    g.fillStyle = 'rgba(40,24,10,.72)'; g.beginPath(); g.roundRect(bx - 10, by - 6, bw + 20, 46, 10); g.fill();
    g.font = '700 13px "Noto Sans KR", sans-serif'; g.textBaseline = 'top'; g.fillStyle = '#ffe9c2';
    g.textAlign = 'left'; g.fillText('반죽 1배', bx, by);
    g.textAlign = 'right'; g.fillText('빵 2배', bx + bw, by);
    g.textAlign = 'center'; g.fillStyle = '#ffd666'; g.fillText(`사이 길이 ${k.toFixed(1)}배`, bx + bw / 2, by);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(bx, by + 22, bw, 8, 4); g.fill();
    g.fillStyle = '#f5b400'; g.beginPath(); g.roundRect(bx, by + 22, bw * (k - 1), 8, 4); g.fill();
    // 창 이름
    g.textAlign = 'left'; g.font = '700 13px "Noto Sans KR", sans-serif';
    g.fillStyle = 'rgba(40,24,10,.72)'; g.beginPath(); g.roundRect(12, 12, 236, 26, 8); g.fill();
    g.fillStyle = '#ffe9c2'; g.textBaseline = 'middle'; g.fillText('🔍 빵 속 일부를 확대한 창', 22, 25);
  }

  function tick(dt, paused) {
    if (pan && !paused) {
      pan.t = Math.min(1, pan.t + dt / 0.5);
      const e = 1 - Math.pow(1 - pan.t, 3);
      view = { x: pan.fx + (pan.tx - pan.fx) * e, y: pan.fy + (pan.ty - pan.fy) * e };
      if (pan.t >= 1) pan = null;
      draw();
    }
  }

  function pointOf(id) {
    const r = byName(id); if (!r || !W) return null;
    const c = canvas.getBoundingClientRect(), p = toScr(r.x, r.y, getState().k);
    if (p.x < 8 || p.y < 8 || p.x > W - 8 || p.y > H - 8) return null;
    return { x: c.left + p.x, y: c.top + p.y };
  }
  /** 화면 안에 보이는 이름 있는 건포도 (기준에서 거리 순) */
  function visibleNamed() {
    const st = getState(), k = st.k;
    return RAISINS.filter(r => { const p = toScr(r.x, r.y, k); return p.x > 30 && p.y > 60 && p.x < W - 30 && p.y < H - 30; });
  }

  canvas.addEventListener('pointerdown', e => {
    if (isLocked()) return;
    const c = canvas.getBoundingClientRect(), mx = e.clientX - c.left, my = e.clientY - c.top, k = getState().k;
    let best = null, bd = 24;
    for (const r of RAISINS) { const p = toScr(r.x, r.y, k), d = Math.hypot(p.x - mx, p.y - my); if (d < bd) { bd = d; best = r; } }
    if (best) { onPick(best.id); return; }
    // 이름 없는 건포도를 눌렀는지
    const xs = view.x + (mx - W / 2) / (k * ppc), ys = view.y + (my - H / 2) / (k * ppc);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      if (!i && !j) continue;
      for (const r of RAISINS) if (Math.hypot(r.x + i * PX - xs, r.y + j * PY - ys) * k * ppc < 18) { onDecor(); return; }
    }
  });

  function setQuality(q) { quality = q; layout(); }

  return { layout, draw, tick, setView, pointOf, visibleNamed, setQuality, get panning() { return !!pan; } };
}
