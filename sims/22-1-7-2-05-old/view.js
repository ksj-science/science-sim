// 시야 창 그리기 — 맨눈 하늘 / 파인더 / 접안렌즈 / 투영판 (Canvas 2D)
// 시야 속 위치: dx = (A − A₀) × cos h₀, dy = h − h₀ (°)
//   맨눈 하늘: (dx, dy) 그대로 · 파인더·접안렌즈: (−dx, −dy) 상하좌우 바뀜 · 투영판: (−dx, dy) 좌우만 바뀜
import {
  DEG, BODIES, SCENES, SUN_AT_DUSK, BRIGHT_STARS, JUPITER_MOONS, SATURN_MOON, SCOPE,
  trueFov, FOCUS_STAR, blurPx, delta, wrap180, DIRS8_SHORT, faintStars, rng,
} from './model.js';

export const SKY_FOV = 40;          // 맨눈 하늘 창의 가로 시야(°)
export const SKY_MOON_SCALE = 6;  // 맨눈 하늘 창에서 달·태양을 크게 그리는 배수(보기 쉽게)

export function fieldRadius(tab, mm) {
  if (tab === 'finder') return SCOPE.finderFov / 2;
  return trueFov(mm) / 2;
}
export const ORIENT = { sky: [1, 1], finder: [-1, -1], eyepiece: [-1, -1], projection: [-1, 1] };

const scenesBodies = scene => Object.entries(BODIES).filter(([, b]) => b.scene === scene);

// 하늘 색 (장면·고도·방위)
function skyRGB(scene, alt, az) {
  const t = Math.max(0, Math.min(1, alt / 70));
  if (scene === 'day') return [172 - 88 * t, 208 - 62 * t, 240 - 22 * t];
  if (scene === 'dusk') {
    const w = Math.max(0, Math.cos((az - 262) * DEG)) ** 3 * Math.max(0, 1 - alt / 22);
    return [14 + 10 * (1 - t) + 120 * w, 24 + 18 * (1 - t) + 62 * w, 58 + 30 * (1 - t) + 10 * w];
  }
  return [4 + 6 * (1 - t), 7 + 8 * (1 - t), 16 + 10 * (1 - t)];
}
const rgb = (c, k = 1, a = 1) => `rgba(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)},${a})`;

function starDot(ctx, x, y, mag, tint, k = 1, scale = 1) {
  const b = Math.max(0.12, Math.min(1, (7.5 - mag) / 6)) * k;
  const r = Math.max(0.6, (2.6 - mag * 0.22)) * scale;
  const col = tint < 0.2 ? [255, 214, 170] : tint > 0.8 ? [190, 214, 255] : [255, 250, 240];
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
  g.addColorStop(0, rgb(col, 1, Math.min(1, b * 1.1)));
  g.addColorStop(0.35, rgb(col, 1, b * 0.6));
  g.addColorStop(1, rgb(col, 1, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, Math.PI * 2); ctx.fill();
}

// 지평선 나무·건물 실루엣 높이(°)
const TREE = (() => {
  const r = rng(77), a = new Float32Array(720);
  for (let i = 0; i < 720; i++) a[i] = r();
  return az => {
    const x = ((az % 360) + 360) % 360 * 2, i = Math.floor(x), f = x - i;
    const v = a[i % 720] * (1 - f) + a[(i + 1) % 720] * f;
    const rr = Math.sin(az * DEG * 3) * 0.4 + Math.sin(az * DEG * 7 + 1) * 0.3;
    let h = 0.5 + 1.1 * v + rr;
    const b = ((az - 318 + 540) % 360) - 180; // 북서쪽 학교 건물
    if (Math.abs(b) < 14) h = Math.max(h, 3.2 + (Math.abs(b) < 3 ? 1.2 : 0));
    return Math.max(0.15, h);
  };
})();

const CLOUDS = (() => {
  const r = rng(515), out = [];
  for (let i = 0; i < 26; i++) {
    const az = r() * 360; if (Math.abs(((az - 150 + 540) % 360) - 180) < 12) continue; // 태양 둘레는 맑게
    const c = { az, alt: 6 + r() * 50, w: 4 + r() * 7, h: 1.2 + r() * 1.4, puffs: [] };
    const n = 5 + Math.floor(r() * 5);
    for (let k = 0; k < n; k++) c.puffs.push([(r() - 0.5), (r() - 0.5) * 0.6, 0.6 + r() * 0.8]);
    out.push(c);
  }
  return out;
})();

// ── 맨눈 하늘 ────────────────────────────────
function drawSky(ctx, W, H, o, imgs) {
  const cx = W / 2, cy = H / 2, s = W / SKY_FOV, cosA = Math.cos(o.alt0 * DEG);
  const px = (az, alt) => { const d = delta(az, alt, o.az0, o.alt0); return [cx + d.dx * s, cy - d.dy * s]; };
  // 하늘 (세로 그라디언트 + 노을)
  const g = ctx.createLinearGradient(0, 0, 0, H);
  for (let k = 0; k <= 6; k++) {
    const y = k / 6 * H, alt = o.alt0 + (cy - y) / s;
    g.addColorStop(k / 6, rgb(skyRGB(o.scene, Math.max(0, alt), o.az0)));
  }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (o.scene === 'dusk') {
    const [gx, gy] = px(262, -4);
    const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 34 * s);
    rg.addColorStop(0, 'rgba(255,150,80,0.55)'); rg.addColorStop(0.35, 'rgba(200,110,90,0.22)'); rg.addColorStop(1, 'rgba(60,40,90,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  // 낮: 옅은 구름 (방위·고도에 고정)
  if (o.scene === 'day') {
    for (const c of CLOUDS) {
      const [x, y] = px(c.az, c.alt);
      const w = c.w * s, h = c.h * s;
      if (x < -w || x > W + w || y < -h * 2 || y > H + h * 2) continue;
      for (const p of c.puffs) {
        const gx = x + p[0] * w, gy = y + p[1] * h, rr = p[2] * h;
        const cg = ctx.createRadialGradient(gx, gy, 0, gx, gy, rr);
        cg.addColorStop(0, 'rgba(255,255,255,0.55)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(gx, gy, rr, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // 별
  if (o.scene !== 'day') {
    const lim = o.scene === 'dusk' ? 2.0 : 4.6;
    for (const st of BRIGHT_STARS) {
      if (st.mag > lim) continue;
      const [x, y] = px(st.az, st.alt);
      if (x < -5 || x > W + 5 || y < -5 || y > H + 5) continue;
      starDot(ctx, x, y, st.mag, st.tint, o.scene === 'dusk' ? 0.7 : 1, 0.9);
    }
  }
  // 천체
  let enlarged = false;
  for (const [id, b] of scenesBodies(o.scene)) {
    const [x, y] = px(b.az, b.alt);
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) continue;
    if (id === 'sun') {
      const r = b.diam * SKY_MOON_SCALE / 2 * s;
      const gl = ctx.createRadialGradient(x, y, 0, x, y, r * 9);
      gl.addColorStop(0, 'rgba(255,255,250,1)'); gl.addColorStop(0.12, 'rgba(255,252,225,0.95)');
      gl.addColorStop(0.3, 'rgba(255,245,200,0.35)'); gl.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, r * 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffef6'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      enlarged = true;
    } else if (id === 'moon') {
      const D = b.diam * SKY_MOON_SCALE * s;
      const gl = ctx.createRadialGradient(x, y, D * 0.3, x, y, D * 1.6);
      gl.addColorStop(0, 'rgba(230,235,255,0.18)'); gl.addColorStop(1, 'rgba(230,235,255,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, D * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(imgs.moon, x - D / 2, y - D / 2, D, D);
      enlarged = true;
    } else {
      starDot(ctx, x, y, id === 'jupiter' ? -2.4 : 0.4, id === 'jupiter' ? 0.5 : 0.1, 1, 1.25);
    }
    if (o.highlight === id) {
      ctx.strokeStyle = 'rgba(255,214,90,0.95)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '700 13px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillStyle = '#ffe08a'; ctx.textAlign = 'center';
      ctx.fillText(b.name, x, y - 22);
    }
  }
  // 땅·지평선 실루엣
  const yh = cy + o.alt0 * s;
  if (yh < H + 4) {
    const ground = o.scene === 'day' ? '#4f6b45' : o.scene === 'dusk' ? '#151a24' : '#07090e';
    const sil = o.scene === 'day' ? '#3d5636' : o.scene === 'dusk' ? '#0c1018' : '#040508';
    ctx.fillStyle = sil; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 3) {
      const az = o.az0 + (x - cx) / (s * cosA);
      ctx.lineTo(x, yh - TREE(az) * s);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ground; ctx.fillRect(0, yh, W, H - yh);
  }
  // 방위 글자
  ctx.font = '700 13px Pretendard, "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const ly = Math.min(H - 12, Math.max(14, yh + 14));
  for (let k = 0; k < 8; k++) {
    const x = cx + wrap180(k * 45 - o.az0) * cosA * s;
    if (x < 12 || x > W - 12) continue;
    const t = DIRS8_SHORT[k];
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    const tw = ctx.measureText(t).width + 10;
    ctx.beginPath(); ctx.roundRect(x - tw / 2, ly - 10, tw, 20, 6); ctx.fill();
    ctx.fillStyle = k === 4 ? '#ffd56a' : '#f2f5ff'; ctx.fillText(t, x, ly + 1);
  }
  // 경통이 향한 곳 (파인더 시야 6°)
  const fr = 3 * s;
  ctx.setLineDash([6, 5]); ctx.lineWidth = 1.6;
  ctx.strokeStyle = o.scene === 'day' ? 'rgba(20,40,80,0.75)' : 'rgba(255,230,140,0.8)';
  ctx.beginPath(); ctx.arc(cx, cy, fr, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath();
  for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(cx + ax * (fr - 7), cy + ay * (fr - 7)); ctx.lineTo(cx + ax * (fr + 7), cy + ay * (fr + 7)); }
  ctx.stroke();
  ctx.font = '600 12px Pretendard, "Noto Sans KR", sans-serif'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = o.scene === 'day' ? 'rgba(15,30,60,0.9)' : 'rgba(255,236,170,0.95)';
  ctx.fillText('경통 방향', cx, cy - fr - 6);
  return { enlarged };
}

// ── 망원경 시야 (파인더·접안렌즈·투영판) ─────────────
// o: { tab, scene, az0, alt0, mm, focus, filterOn, moonFilterOn, projectionOn, finderCapOn, zoom, photo }
export function renderView(ctx, W, H, o, imgs, layer) {
  const info = { msgs: [], enlarged: false };
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (o.tab === 'sky') { Object.assign(info, drawSky(ctx, W, H, o, imgs)); ctx.restore(); return info; }

  const cx = W / 2, cy = H / 2, zoom = o.photo ? o.zoom : 1;
  const Rc = (Math.min(W, H) / 2 - (o.photo ? 0 : 3)) * zoom;
  const fR = fieldRadius(o.tab, o.mm), ppd = Rc / fR;
  const [sx, sy] = ORIENT[o.tab];
  const proj = o.tab === 'projection';
  const sun = SCENES[o.scene].sunUp;

  // 바깥(시야 밖)
  ctx.fillStyle = proj ? (o.scene === 'day' ? '#cfd2cc' : o.scene === 'dusk' ? '#3c414d' : '#24272e') : '#000';
  ctx.fillRect(0, 0, W, H);
  if (proj) paperTexture(ctx, W, H, o.scene);

  if (o.tab === 'finder' && o.finderCapOn) {
    info.msgs.push('파인더 뚜껑이 닫혀 있어요');
    drawCross(ctx, cx, cy, Rc, true);
    ctx.restore(); return info;
  }

  // 밝기 배수
  let expo = 1, glare = false;
  const moonIn = o.scene === 'dusk' && (() => { const d = delta(BODIES.moon.az, BODIES.moon.alt, o.az0, o.alt0); return Math.hypot(d.dx, d.dy) < fR + 0.3; })();
  if (!proj && o.tab === 'eyepiece') {
    if (o.filterOn && !sun) { expo = 0.05; info.msgs.push('밤에 태양 필터를 끼우면 너무 어두워요'); }
    if (o.moonFilterOn) expo *= moonIn ? 1 : 0.6;
    else if (moonIn) { expo *= 1.6; glare = true; info.msgs.push('달은 밝아서 눈이 부실 수 있어요. 필터를 연결하거나 경통 앞 일부를 가려 보세요'); }
  }
  if (o.tab === 'finder' && moonIn) expo *= 1.15;

  // 배경(하늘)
  let bg = skyRGB(o.scene, o.alt0, o.az0);
  if (o.tab === 'eyepiece' && o.filterOn && sun) bg = [3, 2, 1];
  if (o.tab !== 'finder' && o.scene === 'day' && !o.filterOn) bg = bg.map(v => Math.min(255, v * 1.04));

  // 대상·별을 한 층에 그린 뒤 초점 흐림을 한 번에
  layer.width = ctx.canvas.width; layer.height = ctx.canvas.height;
  const lc = layer.getContext('2d');
  const dpr = ctx.canvas.width / W;
  lc.setTransform(dpr, 0, 0, dpr, 0, 0);
  lc.clearRect(0, 0, W, H);

  const onScreen = (dx, dy) => [cx + sx * dx * ppd, cy - sy * dy * ppd];
  const drawImg = (img, x, y, D) => {
    lc.save(); lc.translate(x, y); lc.scale(sx, sy); lc.drawImage(img, -D / 2, -D / 2, D, D); lc.restore();
  };
  // 별 (밤)
  if (o.scene === 'night' && !proj) {
    const lim = o.tab === 'finder' ? 7.6 : 11;
    for (const st of faintStars(o.az0, o.alt0, fR * 1.45 / zoom + 0.05, lim)) {
      const [x, y] = onScreen(st.dx, st.dy);
      if (Math.hypot(x - cx, y - cy) > Rc + 4) continue;
      starDot(lc, x, y, o.tab === 'finder' ? st.mag - 1.5 : st.mag - 2.5, st.tint, 1, 1);
    }
    for (const st of BRIGHT_STARS) {
      const d = delta(st.az, st.alt, o.az0, o.alt0);
      if (Math.hypot(d.dx, d.dy) > fR * 1.05) continue;
      const [x, y] = onScreen(d.dx, d.dy);
      starDot(lc, x, y, st.mag - 2, st.tint, 1, 1.4);
    }
  }
  if (o.scene === 'dusk' && !proj) {
    for (const st of faintStars(o.az0, o.alt0, fR * 1.05 / zoom + 0.05, o.tab === 'finder' ? 6.6 : 8.2)) {
      const [x, y] = onScreen(st.dx, st.dy);
      starDot(lc, x, y, st.mag - 1, st.tint, 0.55, 1);
    }
  }
  // 천체
  for (const [id, b] of scenesBodies(o.scene)) {
    const d = delta(b.az, b.alt, o.az0, o.alt0);
    const ext = (b.ringDiam || b.diam) / 2 + (id === 'jupiter' ? 0.12 : id === 'saturn' ? 0.06 : 0);
    if (Math.hypot(d.dx, d.dy) > fR + ext + 0.05) continue;
    const [x, y] = onScreen(d.dx, d.dy);
    if (id === 'sun') {
      if (proj) {
        const D = b.diam * ppd;
        lc.save();
        if (o.filterOn) lc.globalAlpha = 0.07;
        drawImg(imgs.sunProj, x, y, D);
        lc.restore();
      } else if (o.tab === 'eyepiece' && o.filterOn) {
        drawImg(imgs.sunFilter, x, y, b.diam * ppd);
      }
      continue;
    }
    if (id === 'moon') {
      const D = b.diam * ppd;
      if (proj) { lc.save(); lc.globalAlpha = 0.4; drawImg(imgs.moon, x, y, D); lc.restore(); }
      else drawImg(imgs.moon, x, y, D);
      continue;
    }
    if (proj) continue;
    if (id === 'jupiter') {
      const D = Math.max(b.diam * ppd, 1.6);
      if (D < 3) starDot(lc, x, y, -2.5, 0.5, 1, 1.1);
      drawImg(imgs.jupiter, x, y, D);
      for (const m of JUPITER_MOONS) {
        const [mx, my] = [x + sx * m.dx * ppd, y - sy * m.dy * ppd];
        starDot(lc, mx, my, o.tab === 'finder' ? 6.5 : 3.2, 0.5, 1, o.tab === 'finder' ? 0.7 : 0.9);
      }
    }
    if (id === 'saturn') {
      const D = Math.max(b.ringDiam * ppd, 1.6);
      if (D < 4) starDot(lc, x, y, 0, 0.1, 1, 1);
      drawImg(imgs.saturn, x, y, D);
      const [mx, my] = [x + sx * SATURN_MOON.dx * ppd, y - sy * SATURN_MOON.dy * ppd];
      starDot(lc, mx, my, o.tab === 'finder' ? 9 : 5.2, 0.3, 1, 0.85);
    }
  }

  // 초점 흐림
  let blur = 0;
  if (o.tab !== 'finder') {
    const fs = FOCUS_STAR[proj ? 'projection' : 'eyepiece'][o.mm];
    blur = blurPx(o.focus, fs, Rc * 2);
  }

  // 시야 원 안에 합성
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, Rc, 0, Math.PI * 2); ctx.clip();
  if (proj) {
    // 투영판: 시야를 지난 빛이 흰 판 위에 옅은 원으로
    const lightK = o.scene === 'day' ? (o.filterOn ? 0.03 : 0.16) : 0.03;
    const pg = ctx.createRadialGradient(cx, cy, Rc * 0.2, cx, cy, Rc);
    pg.addColorStop(0, `rgba(255,255,250,${lightK})`); pg.addColorStop(0.92, `rgba(255,255,250,${lightK * 0.9})`); pg.addColorStop(1, 'rgba(255,255,250,0)');
    ctx.fillStyle = pg; ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = rgb(bg, expo); ctx.fillRect(0, 0, W, H);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const fl = [];
  if (blur > 0.25) fl.push(`blur(${(blur * dpr).toFixed(2)}px)`);
  if (expo !== 1) fl.push(`brightness(${expo})`);
  ctx.filter = fl.length ? fl.join(' ') : 'none';
  ctx.drawImage(layer, 0, 0);
  if (glare) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55;
    ctx.filter = `blur(${Math.round(Rc * 0.09 * dpr + blur * dpr)}px) brightness(1.4)`;
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  ctx.filter = 'none';
  ctx.restore();
  if (glare) { ctx.fillStyle = 'rgba(235,240,255,0.10)'; ctx.fillRect(0, 0, W, H); }
  // 시야 가장자리 어둡게
  if (!proj) {
    const vg = ctx.createRadialGradient(cx, cy, Rc * 0.78, cx, cy, Rc);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  if (!o.photo) {
    ctx.strokeStyle = proj ? 'rgba(80,80,80,0.35)' : 'rgba(120,130,150,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, Rc, 0, Math.PI * 2); ctx.stroke();
  }
  if (o.tab === 'finder') drawCross(ctx, cx, cy, Rc, false);
  if (proj && o.filterOn && sun) info.msgs.push('필터를 끼우면 투영판의 상이 너무 어두워요');
  ctx.restore();
  return info;
}

function drawCross(ctx, cx, cy, Rc, dim) {
  ctx.strokeStyle = dim ? 'rgba(120,120,120,0.25)' : 'rgba(230,60,50,0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - Rc, cy); ctx.lineTo(cx - 5, cy); ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + Rc, cy);
  ctx.moveTo(cx, cy - Rc); ctx.lineTo(cx, cy - 5); ctx.moveTo(cx, cy + 5); ctx.lineTo(cx, cy + Rc);
  ctx.stroke();
  if (!dim) {
    ctx.beginPath(); ctx.arc(cx, cy, Rc * 0.1, 0, Math.PI * 2); ctx.stroke();
  }
}

let paper = null;
function paperTexture(ctx, W, H, scene) {
  if (!paper) {
    paper = document.createElement('canvas'); paper.width = paper.height = 128;
    const p = paper.getContext('2d'), r = rng(9), im = p.createImageData(128, 128);
    for (let i = 0; i < im.data.length; i += 4) { const v = 120 + r() * 30; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 18; }
    p.putImageData(im, 0, 0);
  }
  ctx.save(); ctx.fillStyle = ctx.createPattern(paper, 'repeat'); ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = scene === 'day' ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)'; ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, W - 6, H - 6); ctx.restore();
}

// 대상 판정: 시야(접안렌즈·투영판) 안에 중심이 있는 대상
export function targetInfo(o, tab) {
  const t = tab || (o.tab === 'projection' ? 'projection' : o.tab === 'finder' ? 'finder' : 'eyepiece');
  const fR = fieldRadius(t, o.mm);
  let best = null;
  for (const [id, b] of scenesBodies(o.scene)) {
    const d = delta(b.az, b.alt, o.az0, o.alt0), dist = Math.hypot(d.dx, d.dy);
    if (dist > fR) continue;
    if (!best || dist < best.dist) {
      const objR = (b.ringDiam || b.diam) / 2;
      const centerTol = t === 'finder' ? 0.3 : 0.15 * fR;
      best = { id, dist, fR, objR, centered: dist <= centerTol, inside: dist <= fR - objR };
    }
  }
  return best;
}
// 사진 범위(디지털 확대) 안에 다 들어 있는지
export function insideCrop(o, tab, zoom) {
  const fR = fieldRadius(tab, o.mm) / zoom;
  for (const [id, b] of scenesBodies(o.scene)) {
    const d = delta(b.az, b.alt, o.az0, o.alt0), dist = Math.hypot(d.dx, d.dy);
    const objR = (b.ringDiam || b.diam) / 2;
    if (dist <= fR - objR) return id;
  }
  return null;
}
export { SUN_AT_DUSK };
