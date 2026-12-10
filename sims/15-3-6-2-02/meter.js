// 검류계(가운데 0, −20 ~ +20 눈금) 그리기 + 바늘 스프링 애니메이션 (①·③ 공용)
import { shownG, fmtSigned } from './induct.js';

const NS = 'http://www.w3.org/2000/svg';
export const svgEl = (tag, attrs = {}, parent = null, text = null) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
};

const SPAN = 52 * Math.PI / 180;   // ±20 눈금 → ±52°

/**
 * parent 안 (x, y)에 w×h 크기 검류계를 그림
 * @returns {{ g, set(G), update(dt), terminals: {minus:[x,y], plus:[x,y]}, shown: number }}
 */
export function createMeter(parent, { x, y, w = 250, h = 200, label = '검류계', cls = 'meter', onEdge = null, showReadout = true } = {}) {
  const g = svgEl('g', { class: cls, transform: `translate(${x} ${y})` }, parent);
  const s = w / 250;   // 글자·선 굵기 비율
  // 몸통(비스듬한 상자 느낌: 아래쪽이 넓은 사다리꼴 받침 + 앞면)
  svgEl('path', { d: `M ${w * 0.04} ${h} L ${w * 0.96} ${h} L ${w * 0.9} ${h * 0.84} L ${w * 0.1} ${h * 0.84} Z`, fill: '#1f2a37' }, g);
  svgEl('rect', { x: 0, y: 0, width: w, height: h * 0.88, rx: 16 * s, fill: 'url(#meterBody)', stroke: '#18212c', 'stroke-width': 2 }, g);
  // 눈금판
  const fx = w * 0.07, fy = h * 0.07, fw = w * 0.86, fh = h * 0.6;
  svgEl('rect', { x: fx, y: fy, width: fw, height: fh, rx: 10 * s, fill: '#fbfaf3', stroke: '#9aa3ad', 'stroke-width': 1.5 }, g);
  const cx = w / 2, cy = fy + fh * 1.02, r = fh * 0.84;
  const pt = (ang, rr) => [cx + rr * Math.sin(ang), cy - rr * Math.cos(ang)];
  // 눈금 호와 눈금
  const a0 = pt(-SPAN, r), a1 = pt(SPAN, r);
  svgEl('path', { d: `M ${a0[0]} ${a0[1]} A ${r} ${r} 0 0 1 ${a1[0]} ${a1[1]}`, fill: 'none', stroke: '#333', 'stroke-width': 1.6 }, g);
  for (let v = -20; v <= 20; v += 2) {
    const ang = (v / 20) * SPAN, big = v % 10 === 0;
    const p0 = pt(ang, r), p1 = pt(ang, r - (big ? 13 : 7) * s);
    svgEl('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: '#222', 'stroke-width': big ? 2 : 1 }, g);
    // 작은 검류계는 숫자가 겹치지 않게 −10을 빼고 씀
    if (big && !(s < 0.9 && v === -10)) {
      const pl = pt(ang, r - 26 * s);
      svgEl('text', { x: pl[0], y: pl[1] + 5 * s, 'text-anchor': 'middle', class: 'm-num', 'font-size': s >= 0.9 ? 17 * s : 13 }, g, v === 0 ? '0' : v > 0 ? String(v) : '−' + Math.abs(v));
    }
  }
  svgEl('text', { x: fx + 16 * s, y: fy + fh - 10 * s, class: 'm-g', 'font-size': 18 * s }, g, 'G');
  // 바늘
  const needle = svgEl('g', { transform: `translate(${cx} ${cy}) rotate(0)` }, g);
  svgEl('line', { x1: 0, y1: 6 * s, x2: 0, y2: -(r - 4), stroke: '#111', 'stroke-width': 2.6 * s, 'stroke-linecap': 'round' }, needle);
  svgEl('circle', { cx, cy: cy, r: 7 * s, fill: '#333', stroke: '#111' }, g);
  // 지금 눈금 글자
  let readout = null;
  if (showReadout) {
    readout = svgEl('text', { x: cx, y: fy + fh + 26 * s, 'text-anchor': 'middle', class: 'm-read', 'font-size': 18 * Math.max(0.85, s) }, g, '지금 눈금 0');
  }
  // 단자 −·+
  const ty = h * 0.8;
  const tm = [w * 0.24, ty], tp = [w * 0.76, ty];
  svgEl('circle', { cx: tm[0], cy: tm[1], r: 9 * s, fill: '#222', stroke: '#000' }, g);
  svgEl('circle', { cx: tp[0], cy: tp[1], r: 9 * s, fill: '#d23b3b', stroke: '#8a1f1f' }, g);
  svgEl('text', { x: tm[0] - 18 * s, y: tm[1] + 5 * s, 'text-anchor': 'middle', class: 'm-term', 'font-size': 17 * Math.max(0.9, s) }, g, '−');
  svgEl('text', { x: tp[0] + 18 * s, y: tp[1] + 5 * s, 'text-anchor': 'middle', class: 'm-term', 'font-size': 17 * Math.max(0.9, s) }, g, '+');
  if (label) svgEl('text', { x: cx, y: h + 20 * Math.max(0.8, s), 'text-anchor': 'middle', class: 'lbl' }, g, label);

  const st = { th: 0, vel: 0, target: 0, shown: 0, edgeT: 0 };
  const api = {
    g,
    terminals: { minus: [x + tm[0], y + tm[1]], plus: [x + tp[0], y + tp[1]] },
    get shown() { return st.shown; },
    get theta() { return st.th; },
    /** 목표 눈금 G(실수) */
    set(G) {
      st.target = Math.max(-21, Math.min(21, G));
      st.shown = shownG(G);
      if (readout) readout.textContent = `지금 눈금 ${fmtSigned(st.shown)}`;
    },
    /** 감쇠 진동으로 바늘이 목표를 따라감(약 0.25초, 살짝 넘쳤다 돌아옴) */
    update(dt) {
      const w0 = 2 * Math.PI * 2.6, z = 0.5;
      const tgt = st.shown === 0 ? 0 : st.target;
      const n = Math.max(1, Math.ceil(dt / 0.008)), h2 = dt / n;
      for (let i = 0; i < n; i++) {
        st.vel += (w0 * w0 * (tgt - st.th) - 2 * z * w0 * st.vel) * h2;
        st.th += st.vel * h2;
        if (Math.abs(st.th) > 21) {
          st.th = Math.sign(st.th) * 21;
          if (Math.abs(st.vel) > 25 && onEdge && performance.now() - st.edgeT > 250) { st.edgeT = performance.now(); onEdge(); }
          st.vel = -st.vel * 0.3;
        }
      }
      needle.setAttribute('transform', `translate(${cx} ${cy}) rotate(${(st.th / 20) * SPAN * 180 / Math.PI})`);
    },
    reset() { st.th = 0; st.vel = 0; api.set(0); api.update(0); },
  };
  api.set(0); api.update(0);
  return api;
}

/** 공용 그라디언트·마커 — 숨겨진 탭(display:none) 안의 defs는 다른 탭에서 쓸 수 없으므로 문서에 한 번만, 늘 보이는 0 크기 svg에 둠.
 *  돌려주는 값은 그 svg 자신의 <defs>(클립 경로 등 탭 전용) */
let shared = false;
export function addDefs(svg) {
  if (!shared) {
    shared = true;
    const holder = document.createElementNS(NS, 'svg');
    holder.setAttribute('width', '0'); holder.setAttribute('height', '0'); holder.setAttribute('aria-hidden', 'true');
    holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    const defs = svgEl('defs', {}, holder);
    defs.innerHTML = `
    <linearGradient id="meterBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5866"/><stop offset="1" stop-color="#2b3540"/></linearGradient>
    <linearGradient id="copper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3b27a"/><stop offset=".45" stop-color="#c8733a"/><stop offset="1" stop-color="#7a3f17"/></linearGradient>
    <linearGradient id="copperBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7643a"/><stop offset="1" stop-color="#5c2f12"/></linearGradient>
    <linearGradient id="magN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f07a7a"/><stop offset=".5" stop-color="#E04848"/><stop offset="1" stop-color="#a82b2b"/></linearGradient>
    <linearGradient id="magS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c9ff0"/><stop offset=".5" stop-color="#3F6FD8"/><stop offset="1" stop-color="#2a4ea3"/></linearGradient>
    <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dde3"/><stop offset=".5" stop-color="#8d98a3"/><stop offset="1" stop-color="#5a646e"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset=".3" stop-color="#d9ecf7" stop-opacity=".35"/><stop offset="1" stop-color="#a9c7da" stop-opacity=".45"/></linearGradient>
    <linearGradient id="bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9c2a0"/><stop offset="1" stop-color="#b8996e"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#fff8c8" stop-opacity="1"/><stop offset=".35" stop-color="#ffe066" stop-opacity=".8"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient>
    <linearGradient id="beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff3a8" stop-opacity=".85"/><stop offset="1" stop-color="#fff3a8" stop-opacity="0"/></linearGradient>
    <marker id="arrOrange" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#f08a24"/></marker>
    <marker id="arrOrangeS" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#f08a24" stroke="#fff" stroke-width="1"/></marker>
    <marker id="arrGray" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1 L9 5 L0 9 z" fill="#7b8794"/></marker>
  `;
    document.body.appendChild(holder);
  }
  return svgEl('defs', {}, svg);
}
