// ③ 주변의 에너지 전환 — 밤 캠핑장 장면에서 물건마다 전환 전·후 에너지 고르기
import { makeCanvas, rr, text, pill, font } from './cv.js';

export const ENERGY = [
  { id: 'mech', name: '역학적 에너지', short: '역학적' },
  { id: 'elec', name: '전기 에너지', short: '전기' },
  { id: 'light', name: '빛에너지', short: '빛' },
  { id: 'sound', name: '소리 에너지', short: '소리' },
  { id: 'heat', name: '열에너지', short: '열' },
  { id: 'chem', name: '화학 에너지', short: '화학' },
];
const BIT = Object.fromEntries(ENERGY.map((e, i) => [e.id, 1 << i]));
// 물건: 장면 위치(비율), 판정 비트 [전환 전 허용, 전환 후 꼭, 전환 후 더 골라도 됨]
export const OBJS = [
  { id: 'torch', n: 1, name: '손전등', x: 0.14, y: 0.6, k: [34, 4, 16],
    say: '건전지의 화학 에너지가 전기 에너지가 되고, 전구에서 다시 바뀌어요. 빛은 새로 생긴 게 아니라 다른 형태에서 바뀐 거예요.' },
  { id: 'clap', n: 2, name: '손뼉', x: 0.33, y: 0.5, k: [1, 8, 16], say: '손의 움직임이 바뀌어 나와요. 손바닥이 따뜻해지는 것도 에너지가 바뀐 거예요.' },
  { id: 'fire', n: 3, name: '모닥불', x: 0.5, y: 0.73, k: [32, 20, 0], say: '나무(연료) 속에 저장된 에너지가 한 가지가 아니라 여러 형태로 함께 바뀌어요.' },
  { id: 'guitar', n: 4, name: '기타 연주', short: '기타', x: 0.69, y: 0.52, k: [1, 8, 16], say: '줄을 튕기는 손의 움직임이 줄의 떨림을 거쳐 바뀌어 나와요.' },
  { id: 'dog', n: 5, name: '달리는 강아지', short: '강아지', x: 0.3, y: 0.85, k: [32, 1, 24], say: '먹은 음식 속에 저장된 에너지가 몸을 움직이는 데 쓰여요.' },
  { id: 'fan', n: 6, name: '휴대용 선풍기', short: '선풍기', x: 0.87, y: 0.66, k: [34, 1, 24], say: '전동기에서 전기 에너지가 바뀌어 날개가 돌아가요.' },
];

export function createCamp(ctx) {
  const { app, sfx, mark } = ctx;
  const $ = s => document.querySelector(s);
  const C = makeCanvas($('#campCv'), ctx.isLow);
  const S = { sel: null, before: '', after: [], scene: Object.fromEntries(OBJS.map(o => [o.id, ''])), picks: {}, time: 0 };
  const stars = Array.from({ length: 60 }, (_, i) => ({ x: (i * 0.6180339 * 997) % 1, y: ((i * 0.381966 * 613) % 1) * 0.42, r: (i % 3) * 0.5 + 0.7 }));
  const tries = {};
  const nOk = () => OBJS.filter(o => S.scene[o.id] === '맞음').length;
  const P = o => ({ x: o.x * C.W, y: o.y * C.H });

  /* ───── 그리기 ───── */
  function render() {
    if (!C.visible()) return;
    const g = C.g, W = C.W, H = C.H, low = ctx.isLow();
    C.dirty = false;
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0d1633'); sky.addColorStop(0.55, '#233263'); sky.addColorStop(0.56, '#1f3a2c'); sky.addColorStop(1, '#2d4a33');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    stars.forEach((s, i) => { g.fillStyle = `rgba(255,255,240,${0.5 + 0.4 * Math.sin(S.time * 1.5 + i)})`; g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#f4f1d0'; g.beginPath(); g.arc(W * 0.9, H * 0.12, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#233263'; g.beginPath(); g.arc(W * 0.9 + 8, H * 0.12 - 5, 16, 0, Math.PI * 2); g.fill();
    // 산·나무
    g.fillStyle = '#18253f'; g.beginPath(); g.moveTo(0, H * 0.56); g.lineTo(W * 0.18, H * 0.36); g.lineTo(W * 0.38, H * 0.56); g.lineTo(W * 0.62, H * 0.4); g.lineTo(W, H * 0.56); g.closePath(); g.fill();
    [[0.05, 0.56], [0.95, 0.56], [0.78, 0.55]].forEach(([x, y]) => { g.fillStyle = '#132a1f'; g.beginPath(); g.moveTo(x * W, y * H - 90); g.lineTo(x * W - 28, y * H); g.lineTo(x * W + 28, y * H); g.closePath(); g.fill(); });
    // 텐트
    g.fillStyle = '#d0603a'; g.beginPath(); g.moveTo(W * 0.56, H * 0.56); g.lineTo(W * 0.62, H * 0.38); g.lineTo(W * 0.68, H * 0.56); g.closePath(); g.fill();
    g.fillStyle = '#8a3a22'; g.beginPath(); g.moveTo(W * 0.605, H * 0.56); g.lineTo(W * 0.62, H * 0.46); g.lineTo(W * 0.635, H * 0.56); g.closePath(); g.fill();
    // 모닥불 빛
    const f = P(OBJS[2]), fl = low ? 1 : 0.85 + 0.15 * Math.sin(S.time * 9) * Math.sin(S.time * 5.3);
    if (!low) { const gr = g.createRadialGradient(f.x, f.y, 5, f.x, f.y, H * 0.45 * fl); gr.addColorStop(0, 'rgba(255,170,60,.38)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    drawTorch(g, P(OBJS[0]), W, H);
    drawPerson(g, P(OBJS[1]), '#5b8def', 'clap');
    drawFire(g, f, fl);
    drawPerson(g, P(OBJS[3]), '#e06b9a', 'guitar');
    drawDog(g, P(OBJS[4]));
    drawFan(g, P(OBJS[5]));
    // 배지(번호·✓)
    const obst = [];   // 꼬리표가 피할 곳: 배지·물체
    OBJS.forEach(o => {
      const p = P(o), bx = p.x + 30, by = p.y - 44;
      const ok = S.scene[o.id] === '맞음', sel = S.sel === o.id;
      if (sel) { g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.setLineDash([6, 4]); g.beginPath(); g.arc(p.x, p.y - 10, 48, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
      g.fillStyle = ok ? '#2f9a5c' : sel ? '#ffd34d' : '#fff'; g.strokeStyle = '#1b2533'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(bx, by, 12, 0, Math.PI * 2); g.fill(); g.stroke();
      text(g, ok ? '✓' : String(o.n), bx, by + 0.5, { px: 13, w: 800, color: ok ? '#fff' : '#1b2533' });
      obst.push({ x0: bx - 14, x1: bx + 14, y0: by - 14, y1: by + 14 }, { x0: p.x - 36, x1: p.x + 36, y0: p.y - 42, y1: p.y + 26 });
    });
    // 맞힌 물건의 꼬리표 '전환 전 → 전환 후' — 아래 → 위 → 오른쪽 → 왼쪽 중 화면 안이고 겹치지 않는 자리
    const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    OBJS.forEach(o => {
      if (S.scene[o.id] !== '맞음' || !S.picks[o.id]) return;
      const p = P(o), pk = S.picks[o.id], sh = id => ENERGY.find(e => e.id === id).short;
      const label = `${sh(pk.before)} → ${pk.after.map(sh).join('·')}`;
      font(g, 12, 700);
      const w = g.measureText(label).width + 16, h = 22;
      const cands = [[p.x, p.y + 44], [p.x - 8, p.y - 70], [p.x + 44 + w / 2, p.y + 10], [p.x - 44 - w / 2, p.y + 10], [p.x, p.y + 60]];
      const rect = ([cx, cy]) => ({ x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 });
      const inside = r => r.x0 >= 2 && r.x1 <= W - 2 && r.y0 >= 2 && r.y1 <= H - 2;
      let best = cands.find(c => { const r = rect(c); return inside(r) && !obst.some(b => hit(r, b)); });
      if (!best) { const c = cands[0]; best = [Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, c[0])), Math.min(H - h / 2 - 2, c[1])]; }
      obst.push(rect(best));
      pill(g, label, best[0], best[1], { px: 12, bg: 'rgba(255,255,255,.92)', fg: '#1f5e39', h });
    });
  }
  function drawPerson(g, p, col, kind) {
    const t = S.time;
    g.fillStyle = col; rr(g, p.x - 16, p.y - 14, 32, 40, 12); g.fill();
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(p.x, p.y - 26, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a2a1e'; g.beginPath(); g.arc(p.x, p.y - 30, 13, Math.PI, 0); g.fill();
    g.strokeStyle = '#f2c9a0'; g.lineWidth = 6; g.lineCap = 'round';
    if (kind === 'clap') {
      const s = ctx.isLow() ? 4 : 4 + Math.abs(Math.sin(t * 6)) * 8;
      g.beginPath(); g.moveTo(p.x - 12, p.y - 6); g.lineTo(p.x - s, p.y - 18); g.stroke();
      g.beginPath(); g.moveTo(p.x + 12, p.y - 6); g.lineTo(p.x + s, p.y - 18); g.stroke();
      if (s < 6) text(g, '짝!', p.x - 30, p.y - 32, { px: 13, w: 800, color: '#ffe680' });
    } else {
      g.fillStyle = '#b5712f'; g.beginPath(); g.ellipse(p.x + 6, p.y + 6, 14, 11, -0.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a2a1e'; g.beginPath(); g.arc(p.x + 6, p.y + 6, 4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#7a4a1e'; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x + 12, p.y); g.lineTo(p.x + 34, p.y - 20); g.stroke();
      g.strokeStyle = '#f2c9a0'; g.lineWidth = 6; g.beginPath(); g.moveTo(p.x - 12, p.y - 4); g.lineTo(p.x + 4, p.y + 6 + (ctx.isLow() ? 0 : Math.sin(t * 10) * 2)); g.stroke();
      if (!ctx.isLow()) text(g, '♪', p.x - 28 + Math.sin(t * 2) * 4, p.y - 34 - (t * 12 % 16), { px: 16, w: 800, color: '#ffe680' });
    }
    g.fillStyle = '#4a3a2a'; g.fillRect(p.x - 18, p.y + 24, 36, 7);
  }
  function drawTorch(g, p, W, H) {
    const d = P(OBJS[4]);
    if (!ctx.isLow()) {
      g.fillStyle = 'rgba(255,250,200,.22)';
      g.beginPath(); g.moveTo(p.x + 26, p.y - 8); g.lineTo(d.x - 34, d.y + 10); g.lineTo(d.x + 34, d.y + 14); g.closePath(); g.fill();
      const gr = g.createRadialGradient(d.x, d.y + 12, 2, d.x, d.y + 12, 44); gr.addColorStop(0, 'rgba(255,250,200,.4)'); gr.addColorStop(1, 'rgba(255,250,200,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(d.x, d.y + 12, 46, 16, 0, 0, Math.PI * 2); g.fill();
    }
    drawPersonBase(g, p, '#4caf7a');
    g.save(); g.translate(p.x + 16, p.y - 6); g.rotate(0.6);
    g.fillStyle = '#444b5c'; rr(g, -4, -5, 20, 10, 3); g.fill();
    g.fillStyle = '#fff6c0'; g.fillRect(14, -6, 4, 12); g.restore();
  }
  function drawPersonBase(g, p, col) {
    g.fillStyle = col; rr(g, p.x - 16, p.y - 14, 32, 40, 12); g.fill();
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(p.x, p.y - 26, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#20201a'; g.beginPath(); g.arc(p.x, p.y - 30, 13, Math.PI, 0); g.fill();
    g.strokeStyle = '#f2c9a0'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x + 10, p.y - 4); g.lineTo(p.x + 18, p.y - 6); g.stroke();
    g.fillStyle = '#4a3a2a'; g.fillRect(p.x - 18, p.y + 24, 36, 7);
  }
  function drawFire(g, p, fl) {
    g.fillStyle = '#6b3f1f'; g.save(); g.translate(p.x, p.y + 14);
    g.rotate(0.25); g.fillRect(-30, -5, 60, 10); g.rotate(-0.5); g.fillRect(-30, -5, 60, 10); g.restore();
    const h = 46 * fl;
    [['#ff7a1a', 1], ['#ffb020', 0.7], ['#fff2a0', 0.4]].forEach(([c, s]) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(p.x - 22 * s, p.y + 10); g.quadraticCurveTo(p.x - 20 * s, p.y - h * s * 0.5, p.x, p.y + 10 - h * s - 6);
      g.quadraticCurveTo(p.x + 20 * s, p.y - h * s * 0.5, p.x + 22 * s, p.y + 10); g.closePath(); g.fill();
    });
  }
  function drawDog(g, p) {
    const b = ctx.isLow() ? 0 : Math.sin(S.time * 12) * 3;
    g.fillStyle = '#c98b4a'; rr(g, p.x - 24, p.y - 12 + b, 44, 20, 10); g.fill();
    g.beginPath(); g.arc(p.x + 24, p.y - 16 + b, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(p.x + 20, p.y - 24 + b, 4, 8, -0.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(p.x + 33, p.y - 15 + b, 2.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#c98b4a'; g.lineWidth = 5; g.lineCap = 'round';
    [[-18, 1], [-8, -1], [8, 1], [16, -1]].forEach(([dx, s]) => { g.beginPath(); g.moveTo(p.x + dx, p.y + 4 + b); g.lineTo(p.x + dx + s * (ctx.isLow() ? 3 : Math.sin(S.time * 12) * 7), p.y + 18); g.stroke(); });
    g.beginPath(); g.moveTo(p.x - 24, p.y - 6 + b); g.lineTo(p.x - 34, p.y - 16 + b); g.stroke();
  }
  function drawFan(g, p) {
    g.fillStyle = '#8a6a4a'; g.fillRect(p.x - 34, p.y + 14, 68, 7); g.fillRect(p.x - 28, p.y + 21, 5, 22); g.fillRect(p.x + 23, p.y + 21, 5, 22);
    g.fillStyle = '#e8edf5'; g.fillRect(p.x - 4, p.y - 4, 8, 18); rr(g, p.x - 12, p.y + 8, 24, 7, 3); g.fill();
    g.strokeStyle = '#b8c3d6'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y - 14, 17, 0, Math.PI * 2); g.stroke();
    const a = ctx.isLow() ? 0 : S.time * 14;
    g.fillStyle = 'rgba(120,200,255,.85)';
    for (let i = 0; i < 3; i++) { const t = a + i * 2.094; g.beginPath(); g.ellipse(p.x + Math.cos(t) * 8, p.y - 14 + Math.sin(t) * 8, 8, 4, t, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#5b6577'; g.beginPath(); g.arc(p.x, p.y - 14, 3, 0, Math.PI * 2); g.fill();
  }

  /* ───── 패널 ───── */
  function renderPanel() {
    const o = OBJS.find(x => x.id === S.sel);
    $('#pickedName').innerHTML = o ? `고른 물건: <b>${o.n} ${o.name}</b>${S.scene[o.id] === '맞음' ? ' ✓' : ''}` : '고른 물건: <b>없음</b> — 장면이나 아래 단추에서 골라요';
    $('#pickSub').textContent = o ? '전환 전 하나, 전환 후 모두 고르고 [확인]' : '장면에서 물건을 눌러요';
    $('#beforeChips').innerHTML = ENERGY.map(e => `<button class="btn chip" data-e="${e.id}" aria-pressed="${S.before === e.id}" ${o ? '' : 'disabled'}>${e.name}</button>`).join('');
    $('#afterChips').innerHTML = ENERGY.map(e => `<button class="btn chip" data-e="${e.id}" aria-pressed="${S.after.includes(e.id)}" ${o ? '' : 'disabled'}>${e.name}</button>`).join('');
    $('#checkBtn').disabled = !(o && S.before && S.after.length);
    $('#objBar').innerHTML = '<span class="tl">물건 고르기:</span>' + OBJS.map(x => `<button class="btn${S.scene[x.id] === '맞음' ? ' ok' : ''}" data-o="${x.id}" aria-pressed="${S.sel === x.id}" title="${x.name}">${'①②③④⑤⑥'[x.n - 1]} ${x.short || x.name}</button>`).join('');
    $('#consSub').textContent = `맞힌 물건 ${nOk()}/6`;
    $('#consList').innerHTML = OBJS.map(x => {
      const ok = S.scene[x.id] === '맞음';
      const pk = S.picks[x.id], sh = id => ENERGY.find(e => e.id === id).short;
      return `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : '○'}</i><span>${x.name}${ok && pk ? ` : ${sh(pk.before)} → ${pk.after.map(sh).join('·')}` : ''}</span></li>`;
    }).join('');
    $('#consMsg').hidden = nOk() < 6;
  }
  function select(id) {
    if (app.locked) return;
    S.sel = id;
    const pk = S.picks[id] || tries[id];
    S.before = pk ? pk.before : ''; S.after = pk ? [...pk.after] : [];
    $('#campFb').textContent = ''; $('#campFb').className = 'fb';
    sfx.tok(); renderPanel(); C.dirty = true; mark();
  }
  function check() {
    const o = OBJS.find(x => x.id === S.sel); if (!o || !S.before || !S.after.length) return;
    const bm = S.after.reduce((a, id) => a | BIT[id], 0);
    const [bOk, need, opt] = o.k;
    const ok = (bOk & BIT[S.before]) && (bm & need) === need && (bm & ~(need | opt)) === 0;
    tries[o.id] = { before: S.before, after: [...S.after] };
    const fb = $('#campFb');
    if (ok) {
      S.scene[o.id] = '맞음'; S.picks[o.id] = { before: S.before, after: [...S.after] };
      fb.textContent = `✓ 맞아요! ${o.say}`; fb.className = 'fb good'; sfx.dingdong();
    } else {
      if (S.scene[o.id] !== '맞음') S.scene[o.id] = '틀림';
      fb.textContent = '다시 생각해 봐요 — 무엇이 저장되어 있다가 무엇으로 나오나요?'; fb.className = 'fb warn'; sfx.wrong();
    }
    renderPanel(); C.dirty = true; mark();
  }
  function init() {
    C.cv.addEventListener('pointerdown', e => {
      if (app.locked) return;
      const p = C.local(e);
      let best = null, bd = 1e9;
      OBJS.forEach(o => { const q = P(o), d = Math.hypot(q.x - p.x, q.y - 10 - p.y); if (d < bd) { bd = d; best = o; } });
      if (best && bd < 60) select(best.id);
    });
    C.cv.addEventListener('pointermove', e => {
      const p = C.local(e);
      C.cv.style.cursor = OBJS.some(o => { const q = P(o); return Math.hypot(q.x - p.x, q.y - 10 - p.y) < 60; }) ? 'pointer' : 'default';
    });
    $('#objBar').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) select(b.dataset.o); });
    $('#beforeChips').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b || app.locked) return;
      S.before = S.before === b.dataset.e ? '' : b.dataset.e; sfx.tok(); renderPanel(); mark();
    });
    $('#afterChips').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b || app.locked) return;
      const id = b.dataset.e; S.after = S.after.includes(id) ? S.after.filter(x => x !== id) : [...S.after, id];
      sfx.tok(); renderPanel(); mark();
    });
    $('#checkBtn').addEventListener('click', () => { if (!app.locked) check(); });
    renderPanel();
  }
  function step(dt) { S.time += dt; if (!ctx.isLow()) C.dirty = true; }
  function reset() {
    Object.assign(S, { sel: null, before: '', after: [], scene: Object.fromEntries(OBJS.map(o => [o.id, ''])), picks: {} });
    $('#campFb').textContent = ''; renderPanel(); C.dirty = true;
  }
  function bridge() { return { scene: { ...S.scene }, sceneDone: nOk() }; }
  function snapshot() { return { scene: S.scene, picks: S.picks }; }
  function restore(d) {
    if (!d) return;
    if (d.scene) OBJS.forEach(o => { if (['맞음', '틀림', ''].includes(d.scene[o.id])) S.scene[o.id] = d.scene[o.id]; });
    if (d.picks) S.picks = d.picks;
  }
  const objPoint = id => { const o = OBJS.find(x => x.id === id); if (!o || !C.visible()) return null; const p = P(o); return C.client(p.x, p.y - 10); };
  function onShow() { C.fit(); render(); }
  return { S, init, step, render, renderPanel, reset, bridge, snapshot, restore, objPoint, onShow, setQuality: () => C.fit(), C,
    isOk: id => S.scene[id] === '맞음', needsDraw: () => C.dirty };
}
