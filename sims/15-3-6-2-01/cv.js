// 캔버스 도우미 — 크기 맞춤(devicePixelRatio), 화면 좌표 변환, 자주 쓰는 그리기
export function makeCanvas(cv, isLow) {
  const g = cv.getContext('2d');
  const o = { cv, g, W: 0, H: 0, dpr: 1, dirty: true, onResize: null };
  o.fit = () => {
    const r = cv.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const dpr = isLow() ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (cv.width !== w || cv.height !== h || o.dpr !== dpr) { cv.width = w; cv.height = h; }
    o.W = r.width; o.H = r.height; o.dpr = dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    o.dirty = true;
    if (o.onResize) o.onResize();
  };
  new ResizeObserver(() => o.fit()).observe(cv.parentElement);
  /** 캔버스 좌표 → 화면(client) 좌표 */
  o.client = (x, y) => { const r = cv.getBoundingClientRect(); return { x: r.left + x, y: r.top + y }; };
  /** 포인터 이벤트 → 캔버스 좌표 */
  o.local = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  o.visible = () => cv.offsetWidth > 0;
  return o;
}

export function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export const FONT = '"Pretendard", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
export function font(g, px, w = 700) { g.font = `${w} ${px}px ${FONT}`; }

export function text(g, s, x, y, { px = 13, w = 700, color = '#1b2533', align = 'center', base = 'middle', stroke = null } = {}) {
  font(g, px, w);
  g.textAlign = align; g.textBaseline = base;
  if (stroke) { g.lineWidth = 4; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
}

/** 둥근 꼬리표(글자 + 바탕) — 너비를 돌려줌 */
export function pill(g, s, x, y, { px = 13, bg = '#fff', fg = '#1b2533', border = null, align = 'center', padX = 8, h = null } = {}) {
  font(g, px, 700);
  const w = g.measureText(s).width + padX * 2, hh = h || px + 10;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  rr(g, x0, y - hh / 2, w, hh, hh / 2);
  g.fillStyle = bg; g.fill();
  if (border) { g.lineWidth = 1.5; g.strokeStyle = border; g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  g.fillText(s, x0 + w / 2, y + 0.5);
  return w;
}
