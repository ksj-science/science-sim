// 캔버스 하나를 가상 좌표(VW×VH)에 맞춰 그리는 도우미 — 크기가 바뀌면 가운데 맞춤으로 늘이고 줄임
export function makeView(canvas, VW, VH, opt = {}) {
  const ctx = canvas.getContext('2d');
  const v = { canvas, ctx, VW, VH, s: 1, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0, low: false, L: 0, R: VW, T: 0, B: VH };
  v.fit = () => {
    const box = canvas.parentElement.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) return false;
    v.dpr = v.low ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(box.width * v.dpr), h = Math.round(box.height * v.dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    v.cw = box.width; v.ch = box.height;
    const al = opt.align || 'center';
    v.s = Math.min(box.width / VW, box.height / VH);
    v.ox = (box.width - VW * v.s) / 2;
    v.oy = al === 'top' ? 0 : (box.height - VH * v.s) / 2;
    v.L = -v.ox / v.s; v.R = (box.width - v.ox) / v.s; v.T = -v.oy / v.s; v.B = (box.height - v.oy) / v.s;
    return true;
  };
  v.begin = () => {
    if (!v.cw && !v.fit()) return false;
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    ctx.clearRect(0, 0, v.cw, v.ch);
    ctx.setTransform(v.dpr * v.s, 0, 0, v.dpr * v.s, v.dpr * v.ox, v.dpr * v.oy);
    return true;
  };
  /** 화면(client) 좌표 → 가상 좌표 */
  v.toV = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left - v.ox) / v.s, y: (e.clientY - r.top - v.oy) / v.s }; };
  /** 가상 좌표 → 화면(client) 좌표 (힌트 손가락 위치) */
  v.toS = (x, y) => { const r = canvas.getBoundingClientRect(); return { x: r.left + v.ox + x * v.s, y: r.top + v.oy + y * v.s }; };
  v.visible = () => canvas.offsetWidth > 0 && !canvas.closest('[hidden]');
  try { new ResizeObserver(() => { v.fit(); v.dirty = true; }).observe(canvas.parentElement); } catch { window.addEventListener('resize', () => v.fit()); }
  return v;
}

export function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function label(ctx, text, x, y, { size = 14, weight = 700, color = '#1d2433', align = 'center', base = 'middle', bg = null, pad = 4, font = null } = {}) {
  ctx.font = `${weight} ${size}px ${font || '"Pretendard","Noto Sans KR","Malgun Gothic",system-ui,sans-serif'}`;
  ctx.textAlign = align; ctx.textBaseline = base;
  if (bg) {
    const w = ctx.measureText(text).width;
    const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    const y0 = base === 'middle' ? y - size / 2 : base === 'top' ? y : y - size;
    ctx.fillStyle = bg; rrect(ctx, x0 - pad, y0 - pad * 0.6, w + pad * 2, size + pad * 1.2, 5); ctx.fill();
  }
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

export function arrow(ctx, x1, y1, x2, y2, { color = '#f2b705', w = 4, head = 10 } = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * head * 0.8, y2 - Math.sin(a) * head * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.45) * head, y2 - Math.sin(a - 0.45) * head);
  ctx.lineTo(x2 - Math.cos(a + 0.45) * head, y2 - Math.sin(a + 0.45) * head);
  ctx.closePath(); ctx.fill();
}

/** 끌기 도우미: 포인터를 잡아 move/up 호출 (마우스·터치 공통) */
export function dragOn(canvas, v, { down, move, up, dbl }) {
  let id = null, lastTap = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (document.documentElement.classList.contains('sim-locked')) return;
    const p = v.toV(e);
    const now = performance.now();
    if (dbl && now - lastTap < 320 && dbl(p)) { lastTap = 0; return; }
    lastTap = now;
    if (down(p, e) === false) return;
    id = e.pointerId;
    try { canvas.setPointerCapture(id); } catch { /* 무시 */ }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = v.toV(e);
    if (id === e.pointerId) move && move(p, e);
    else if (opt_hover) opt_hover(p);
  });
  let opt_hover = null;
  const end = (e) => { if (id !== e.pointerId) return; id = null; up && up(v.toV(e), e); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  return { hover(fn) { opt_hover = fn; }, active: () => id !== null, cancel() { id = null; } };
}
