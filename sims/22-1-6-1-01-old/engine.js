// 22-1-6-1-01-old 공통 입자 엔진 — 2D 입자, 벽과만 탄성 충돌(입자끼리 충돌은 무시), 충돌 반짝임·화살표
export const W = 880, H = 620;          // 장면(세계) 좌표 크기
export const SPEED = 140;               // 평균 속력(px/s) — 온도 일정, 모든 장면 같음
export const rand = (a, b) => a + Math.random() * (b - a);

/** 같은 속력 분포(±25 %) 무작위 방향 속도 */
export function randVel(dirX = null, dirY = null) {
  const s = SPEED * (1 + rand(-0.25, 0.25));
  let a = Math.random() * Math.PI * 2;
  if (dirX != null) a = Math.atan2(dirY, dirX) + rand(-0.5, 0.5);
  return { vx: Math.cos(a) * s, vy: Math.sin(a) * s };
}
/** kind: 'gas'(병 속 기체) · 'in'(풍선 속) · 'n2'·'o2'(공기, 이원자 분자 모양) · 'esc'(병에서 빠져나간 기체) */
export function makeP(x, y, kind, dirX = null, dirY = null) {
  const v = randVel(dirX, dirY);
  return { x, y, vx: v.vx, vy: v.vy, kind, ang: Math.random() * 6.283, spin: rand(-2.5, 2.5), life: 0 };
}
export const airKind = () => (Math.random() < 0.79 ? 'n2' : 'o2');   // 공기: 질소 약 4 : 산소 약 1

export function move(p, dt) {
  p.x += p.vx * dt; p.y += p.vy * dt; p.ang += p.spin * dt; p.life += dt;
}

/* ───── 충돌 (hit.nx, ny = 입자가 벽을 '미는' 방향) ───── */
function reflect(p, nx, ny) {            // n 쪽으로 튀어 나가게(안쪽 법선)
  const d = p.vx * nx + p.vy * ny;
  if (d < 0) { p.vx -= 2 * d * nx; p.vy -= 2 * d * ny; }
}
/** 둥근 위 모서리가 있는 상자 안에 가두기. b={x0,y0,x1,y1,rt}(rt=위 모서리 반지름). open(x)=true이면 그 x의 천장은 열림 */
export function keepIn(p, b, r, hits, open = null) {
  let hit = null;
  if (p.x < b.x0 + r) { p.x = b.x0 + r; reflect(p, 1, 0); hit = { x: b.x0, y: p.y, nx: -1, ny: 0 }; }
  else if (p.x > b.x1 - r) { p.x = b.x1 - r; reflect(p, -1, 0); hit = { x: b.x1, y: p.y, nx: 1, ny: 0 }; }
  if (p.y > b.y1 - r) { p.y = b.y1 - r; reflect(p, 0, -1); hit = { x: p.x, y: b.y1, nx: 0, ny: 1, floor: true }; }
  else if (p.y < b.y0 + r && !(open && open(p.x))) { p.y = b.y0 + r; reflect(p, 0, 1); hit = { x: p.x, y: b.y0, nx: 0, ny: -1 }; }
  const R = b.rt || 0;
  if (R > 0 && p.y < b.y0 + R) {
    const cx = p.x < b.x0 + R ? b.x0 + R : p.x > b.x1 - R ? b.x1 - R : null;
    if (cx != null) {
      const cy = b.y0 + R, dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
      if (d > R - r) {
        const nx = dx / d, ny = dy / d;
        p.x = cx + nx * (R - r); p.y = cy + ny * (R - r); reflect(p, -nx, -ny);
        hit = { x: cx + nx * R, y: cy + ny * R, nx, ny };
      }
    }
  }
  if (hit && hits) hits.push(hit);
  return hit;
}
/** 상자 장애물 밖으로 밀어내기 (바깥 입자가 병·컵 겉면에 부딪힘) */
export function keepOutRect(p, b, r, hits) {
  const x0 = b.x0 - r, x1 = b.x1 + r, y0 = b.y0 - r, y1 = b.y1 + r;
  if (p.x <= x0 || p.x >= x1 || p.y <= y0 || p.y >= y1) return null;
  const dl = p.x - x0, dr = x1 - p.x, dt = p.y - y0, db = y1 - p.y, m = Math.min(dl, dr, dt, db);
  let hit;
  if (m === dl) { p.x = x0; reflect(p, -1, 0); hit = { x: b.x0, y: p.y, nx: 1, ny: 0 }; }
  else if (m === dr) { p.x = x1; reflect(p, 1, 0); hit = { x: b.x1, y: p.y, nx: -1, ny: 0 }; }
  else if (m === dt) { p.y = y0; reflect(p, 0, -1); hit = { x: p.x, y: b.y0, nx: 0, ny: 1 }; }
  else { p.y = y1; reflect(p, 0, 1); hit = { x: p.x, y: b.y1, nx: 0, ny: -1 }; }
  if (hits) hits.push(hit);
  return hit;
}
/** 원 안에 가두기 (풍선 속 입자) */
export function keepInCircle(p, cx, cy, R, r, hits) {
  const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
  if (d <= R - r) return null;
  const nx = dx / d, ny = dy / d;
  p.x = cx + nx * (R - r); p.y = cy + ny * (R - r); reflect(p, -nx, -ny);
  const hit = { x: cx + nx * R, y: cy + ny * R, nx, ny };
  if (hits) hits.push(hit);
  return hit;
}
/** 원 밖으로 밀어내기 (풍선 겉면·머리) */
export function keepOutCircle(p, cx, cy, R, r, hits) {
  const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
  if (d >= R + r) return null;
  const nx = dx / d, ny = dy / d;
  p.x = cx + nx * (R + r); p.y = cy + ny * (R + r); reflect(p, nx, ny);
  const hit = { x: cx + nx * R, y: cy + ny * R, nx: -nx, ny: -ny };
  if (hits) hits.push(hit);
  return hit;
}
/** 둥근 위 모서리 상자 장애물 = 아래 상자 + 위 가운데 상자 + 모서리 원 두 개 */
export function keepOutRound(p, b, r, hits) {
  const R = b.rt || 0;
  if (p.x < b.x0 - r - 2 || p.x > b.x1 + r + 2 || p.y < b.y0 - r - 2 || p.y > b.y1 + r + 2) return null;
  if (!R) return keepOutRect(p, b, r, hits);
  if (p.y >= b.y0 + R) return keepOutRect(p, { x0: b.x0, x1: b.x1, y0: b.y0 + R, y1: b.y1 }, r, hits);
  if (p.x >= b.x0 + R && p.x <= b.x1 - R) return keepOutRect(p, { x0: b.x0 + R, x1: b.x1 - R, y0: b.y0, y1: b.y1 }, r, hits);
  const cx = p.x < b.x0 + R ? b.x0 + R : b.x1 - R;
  return keepOutCircle(p, cx, b.y0 + R, R, r, hits);
}
/** 바깥 세계 경계(화면 가장자리·바닥) — 효과 없음 */
export const BOUNDS = { x0: 0, x1: W };   // 화면이 장면보다 넓으면 좌우 여백까지 공기가 퍼지게(main.js가 맞춤)
export function keepInWorld(p, r, floorY = H) {
  if (p.x < BOUNDS.x0 + r) { p.x = BOUNDS.x0 + r; p.vx = Math.abs(p.vx); }
  else if (p.x > BOUNDS.x1 - r) { p.x = BOUNDS.x1 - r; p.vx = -Math.abs(p.vx); }
  if (p.y < r) { p.y = r; p.vy = Math.abs(p.vy); }
  else if (p.y > floorY - r) { p.y = floorY - r; p.vy = -Math.abs(p.vy); }
}

/* ───── 효과(반짝임·화살표) ───── */
export class FX {
  constructor() { this.sp = []; this.ar = []; }
  clear() { this.sp.length = 0; this.ar.length = 0; }
  add(hit, color, arrows, strong = 1) {
    if (this.sp.length < 260) this.sp.push({ x: hit.x, y: hit.y, t: 0, c: color, s: strong });
    if (arrows && this.ar.length < 220) this.ar.push({ x: hit.x, y: hit.y, nx: hit.nx, ny: hit.ny, t: 0, c: color, s: strong });
  }
  step(dt) {
    for (const s of this.sp) s.t += dt;
    for (const a of this.ar) a.t += dt;
    this.sp = this.sp.filter(s => s.t < 0.25);
    this.ar = this.ar.filter(a => a.t < 0.6);
  }
  draw(g, low) {
    for (const s of this.sp) {
      const k = 1 - s.t / 0.25, rr = (3 + 7 * (1 - k)) * s.s;
      g.globalAlpha = Math.max(0, k) * (0.55 + 0.45 * s.s);
      g.strokeStyle = s.c; g.lineWidth = 2;
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 4;
        g.moveTo(s.x + Math.cos(a) * rr * 0.35, s.y + Math.sin(a) * rr * 0.35);
        g.lineTo(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr);
        g.moveTo(s.x - Math.cos(a) * rr * 0.35, s.y - Math.sin(a) * rr * 0.35);
        g.lineTo(s.x - Math.cos(a) * rr, s.y - Math.sin(a) * rr);
      }
      g.stroke();
      if (!low) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, 2.2 * k + 0.5, 0, 6.283); g.fill(); }
    }
    for (const a of this.ar) {
      const k = 1 - a.t / 0.6, L = 16 * a.s;
      g.globalAlpha = Math.max(0, k);
      arrow(g, a.x, a.y, a.x + a.nx * L, a.y + a.ny * L, a.c, 2.6);
    }
    g.globalAlpha = 1;
  }
}
export function arrow(g, x0, y0, x1, y1, color, w = 2.5) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = Math.min(7, L * 0.5);
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * h * 0.6, y1 - uy * h * 0.6); g.stroke();
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * h - uy * h * 0.6, y1 - uy * h + ux * h * 0.6);
  g.lineTo(x1 - ux * h + uy * h * 0.6, y1 - uy * h - ux * h * 0.6); g.closePath(); g.fill();
}

/* ───── 입자 그리기 ───── */
export const COLORS = {
  gas: ['#2f8fe0', '#bfe1ff'],     // 병 속 기체 입자 — 하늘색
  in: ['#ef7d1a', '#ffd7ad'],      // 풍선 속 기체 입자 — 주황
  n2: ['#1fae9f', '#b9efe8'],      // 질소 — 청록
  o2: ['#e5484d', '#ffc9cb'],      // 산소 — 빨강
  esc: ['#2f8fe0', '#bfe1ff'],
};
const sprites = new Map();
function sprite(kind, r, dpr) {
  const key = kind + '|' + r.toFixed(1) + '|' + dpr;
  let c = sprites.get(key);
  if (c) return c;
  const two = kind === 'n2' || kind === 'o2';
  const sz = Math.ceil((two ? r * 3.2 : r * 2.4) * dpr) + 4;
  c = document.createElement('canvas'); c.width = c.height = sz;
  const g = c.getContext('2d'), m = sz / 2;
  g.scale(dpr, dpr);
  const [col, hi] = COLORS[kind];
  const ball = (x, y, rr) => {
    const gr = g.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.1, x, y, rr);
    gr.addColorStop(0, hi); gr.addColorStop(0.55, col); gr.addColorStop(1, col);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 0.8; g.stroke();
  };
  const mm = m / dpr;
  if (two) { const rr = r * 0.78; ball(mm - r * 0.55, mm, rr); ball(mm + r * 0.55, mm, rr); }
  else ball(mm, mm, r);
  sprites.set(key, c);
  return c;
}
/** 입자 하나 그리기. s = 화면 배율(스프라이트 해상도용) */
export function drawP(g, p, r, dpr, low, alpha = 1) {
  const two = p.kind === 'n2' || p.kind === 'o2';
  if (low) {
    g.globalAlpha = alpha;
    g.fillStyle = COLORS[p.kind][0];
    if (two) {
      const c = Math.cos(p.ang) * r * 0.55, s = Math.sin(p.ang) * r * 0.55;
      g.beginPath(); g.arc(p.x - c, p.y - s, r * 0.78, 0, 6.283); g.arc(p.x + c, p.y + s, r * 0.78, 0, 6.283); g.fill();
    } else { g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill(); }
    g.globalAlpha = 1;
    return;
  }
  const sp = sprite(p.kind, r, dpr), w = sp.width / dpr;
  g.globalAlpha = alpha;
  if (two) {
    g.save(); g.translate(p.x, p.y); g.rotate(p.ang); g.drawImage(sp, -w / 2, -w / 2, w, w); g.restore();
  } else g.drawImage(sp, p.x - w / 2, p.y - w / 2, w, w);
  g.globalAlpha = 1;
}

/** 빈 곳에 무작위 위치(검사 함수가 true인 곳) */
export function spawnWhere(ok, x0 = 0, y0 = 0, x1 = W, y1 = H, tries = 400) {
  for (let i = 0; i < tries; i++) {
    const x = rand(x0, x1), y = rand(y0, y1);
    if (ok(x, y)) return { x, y };
  }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

/** 압력계(바늘 다이얼). v=바늘 값, max=눈금 끝, label=아래 글 */
export function gauge(g, x, y, R, v, max, label, opt = {}) {
  const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
  g.save();
  g.fillStyle = '#fff'; g.strokeStyle = opt.ring || '#4b5563'; g.lineWidth = 3;
  if (!opt.low) { g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 6; g.shadowOffsetY = 2; }
  g.beginPath(); g.arc(x, y, R, 0, 6.283); g.fill(); g.shadowColor = 'transparent'; g.stroke();
  g.lineWidth = 1.5; g.strokeStyle = '#6b7280'; g.fillStyle = '#374151';
  g.font = `700 ${Math.round(R * 0.26)}px Pretendard, 'Noto Sans KR', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= max; i++) {
    const a = a0 + (a1 - a0) * i / max;
    g.beginPath(); g.moveTo(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78); g.lineTo(x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.92); g.stroke();
    g.fillText(String(i), x + Math.cos(a) * R * 0.58, y + Math.sin(a) * R * 0.58);
  }
  const a = a0 + (a1 - a0) * Math.max(0, Math.min(1.02, v / max));
  g.strokeStyle = opt.needle || '#dc2626'; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R * 0.82, y + Math.sin(a) * R * 0.82); g.stroke();
  g.fillStyle = '#111827'; g.beginPath(); g.arc(x, y, 3.5, 0, 6.283); g.fill();
  if (label) {
    g.font = `800 ${opt.fs || 15}px Pretendard, 'Noto Sans KR', sans-serif`;
    const tw = g.measureText(label).width + 14, ty = y + R + 14;
    g.fillStyle = opt.tagBg || 'rgba(255,255,255,.95)'; g.strokeStyle = opt.ring || '#4b5563'; g.lineWidth = 1.2;
    roundRect(g, x - tw / 2, ty - 11, tw, 22, 8); g.fill(); g.stroke();
    g.fillStyle = opt.tagInk || '#111827'; g.fillText(label, x, ty + 0.5);
  }
  g.restore();
}
export function roundRect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function tag(g, x, y, text, opt = {}) {
  g.save();
  g.font = `${opt.w || 700} ${opt.fs || 14}px Pretendard, 'Noto Sans KR', sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(text).width + (opt.pad || 14), h = (opt.fs || 14) + 9;
  if (opt.bg !== null) {
    g.fillStyle = opt.bg || 'rgba(255,255,255,.92)'; roundRect(g, x - tw / 2, y - h / 2, tw, h, h / 2); g.fill();
    if (opt.border) { g.strokeStyle = opt.border; g.lineWidth = 1.2; g.stroke(); }
  }
  g.fillStyle = opt.ink || '#1f2937'; g.fillText(text, x, y + 0.5);
  g.restore();
}
/** 0.1 단위 반올림 기압 값 */
export const atm = v => Math.round(v * 10) / 10;
export const fmtAtm = v => `약 ${atm(v).toFixed(1)} 기압`;
