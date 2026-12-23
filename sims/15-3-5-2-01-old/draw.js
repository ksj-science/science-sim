// 15-3-5-2-01-old 그리기 도우미 — 완두·생식세포·바둑알·꽃·꼬투리·초파리를 SVG 문자열로 그림
// (교과서 그림을 따라 그리지 않고 설계서 글만 보고 새로 그림)

export const COL = {
  Y: '#E8C33A', Ys: '#a8841a', G: '#7DB44A', Gs: '#4d7f28',
  gam: '#cdeefe', gamS: '#3f97cf', leaf: '#5aa246', stem: '#3f8a35', pod: '#78b94f', podS: '#3e7b2b',
};

const f = v => Math.round(v * 10) / 10;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** SVG마다 다른 접두어로 그라데이션을 만듦(숨은 SVG의 defs를 참조하지 않게) */
export function makeDraw(P) {
  const defs = () => `<defs>
    <radialGradient id="${P}gY" cx="35%" cy="30%" r="78%"><stop offset="0" stop-color="#fff7cf"/><stop offset=".45" stop-color="#EDC943"/><stop offset="1" stop-color="#c39a1c"/></radialGradient>
    <radialGradient id="${P}gG" cx="35%" cy="30%" r="78%"><stop offset="0" stop-color="#eaf8d2"/><stop offset=".45" stop-color="#86bd52"/><stop offset="1" stop-color="#4b8327"/></radialGradient>
    <radialGradient id="${P}gW" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9edf2"/></radialGradient>
    <radialGradient id="${P}gB" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#6b6f78"/><stop offset=".5" stop-color="#26282d"/><stop offset="1" stop-color="#0c0d10"/></radialGradient>
    <radialGradient id="${P}gS" cx="38%" cy="32%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f1f2f4"/><stop offset="1" stop-color="#c7ccd3"/></radialGradient>
    <linearGradient id="${P}gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6f3df"/></linearGradient>
    <linearGradient id="${P}gPod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ccf6c"/><stop offset="1" stop-color="#5d9a3c"/></linearGradient>
    <linearGradient id="${P}gSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6b43"/><stop offset="1" stop-color="#6f4a2c"/></linearGradient>
    <filter id="${P}sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#1c2a3a" flood-opacity=".25"/></filter>
    <marker id="${P}ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#5b6b7d"/></marker>
    <marker id="${P}arB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#3f97cf"/></marker>
    <marker id="${P}arO" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#d9761f"/></marker>
  </defs>`;

  /** 주름진 완두 테두리(울퉁불퉁) */
  function blob(x, y, r, seed = 0) {
    let d = '';
    const n = 44;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2;
      const k = 0.9 + 0.07 * Math.cos(6 * t + seed) + 0.035 * Math.sin(11 * t + seed * 2) - 0.03 * Math.abs(Math.sin(3 * t));
      d += (i ? 'L' : 'M') + f(x + Math.cos(t) * r * k) + ' ' + f(y + Math.sin(t) * r * k * 0.96);
    }
    return d + 'Z';
  }

  /**
   * 완두 하나. o.w = 주름진, o.c = 'Y' 노란색 | 'G' 초록색 | 'E' 빈(칠하기 전)
   */
  function pea(x, y, r, o = {}) {
    const c = o.c || 'Y';
    const fill = c === 'E' ? `url(#${P}gW)` : c === 'G' ? `url(#${P}gG)` : `url(#${P}gY)`;
    const st = c === 'E' ? '#93a1b0' : c === 'G' ? COL.Gs : COL.Ys;
    const dash = c === 'E' ? ' stroke-dasharray="3 3"' : '';
    const cls = o.cls ? ` class="${o.cls}"` : '';
    const sw = Math.max(1, r * 0.09);
    if (!o.w) {
      return `<g${cls}><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="${st}" stroke-width="${f(sw)}"${dash}/>`
        + (c === 'E' ? '' : `<ellipse cx="${f(x - r * 0.32)}" cy="${f(y - r * 0.36)}" rx="${f(r * 0.28)}" ry="${f(r * 0.18)}" fill="#fff" opacity=".55" transform="rotate(-30 ${f(x - r * 0.32)} ${f(y - r * 0.36)})"/>`) + '</g>';
    }
    const s = (o.seed ?? (x * 0.37 + y * 0.11)) % 6;
    const cr = c === 'E' ? '' :
      `<path d="M${f(x - r * 0.45)} ${f(y - r * 0.1)} q${f(r * 0.25)} ${f(-r * 0.35)} ${f(r * 0.55)} ${f(-r * 0.1)}" stroke="${st}" stroke-width="${f(sw)}" fill="none" opacity=".75"/>`
      + `<path d="M${f(x - r * 0.15)} ${f(y + r * 0.42)} q${f(r * 0.3)} ${f(-r * 0.25)} ${f(r * 0.55)} ${f(r * 0.02)}" stroke="${st}" stroke-width="${f(sw)}" fill="none" opacity=".7"/>`
      + `<path d="M${f(x + r * 0.2)} ${f(y - r * 0.55)} q${f(r * 0.05)} ${f(r * 0.3)} ${f(r * 0.3)} ${f(r * 0.4)}" stroke="${st}" stroke-width="${f(sw * 0.8)}" fill="none" opacity=".6"/>`;
    return `<g${cls}><path d="${blob(x, y, r, s)}" fill="${fill}" stroke="${st}" stroke-width="${f(sw)}" stroke-linejoin="round"${dash}/>${cr}</g>`;
  }

  /** 생식세포(하늘색 원 + 유전자 글자) */
  function gam(x, y, r, txt, o = {}) {
    const fs = o.fs || Math.max(13, r * (txt.length > 2 ? 0.62 : 0.8));
    const fill = o.empty ? '#f7fbff' : COL.gam;
    const dash = o.empty ? ' stroke-dasharray="4 3"' : '';
    const st = o.stroke || COL.gamS;
    return `<g class="${o.cls || ''}"${o.attr || ''}><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="${st}" stroke-width="${o.sw || 2}"${dash}/>`
      + (txt ? `<text x="${f(x)}" y="${f(y)}" class="gt" font-size="${f(fs)}" dominant-baseline="central" text-anchor="middle">${esc(txt)}</text>` : '') + '</g>';
  }

  /** 바둑알: 흰 R, 검은 r */
  function stone(x, y, r, a) {
    const black = a === 'r';
    return `<g><ellipse cx="${f(x)}" cy="${f(y + r * 0.18)}" rx="${f(r)}" ry="${f(r * 0.86)}" fill="${black ? `url(#${P}gB)` : `url(#${P}gS)`}" stroke="${black ? '#000' : '#9aa1ab'}" stroke-width="1.2"/>`
      + `<text x="${f(x)}" y="${f(y + r * 0.2)}" font-size="${f(r * 1.05)}" font-weight="800" fill="${black ? '#fff' : '#1b2533'}" dominant-baseline="central" text-anchor="middle" font-family="Pretendard, 'Noto Sans KR', sans-serif">${a}</text></g>`;
  }

  /** 꼬투리 안 완두들. peas: [{w, c, tag}] */
  function pod(cx, cy, peas, r = 11, o = {}) {
    const n = Math.max(1, peas.length), gap = r * 2 + 5, w = n * gap + 22, h = r * 2 + 16;
    const x0 = cx - w / 2;
    let s = `<g${o.attr || ''}><path d="M${f(x0)} ${f(cy)} Q${f(cx)} ${f(cy - h)} ${f(x0 + w)} ${f(cy)} Q${f(cx)} ${f(cy + h)} ${f(x0)} ${f(cy)}Z" fill="url(#${P}gPod)" stroke="${COL.podS}" stroke-width="2"/>`
      + `<path d="M${f(x0 + 8)} ${f(cy)} Q${f(cx)} ${f(cy - h * 0.62)} ${f(x0 + w - 8)} ${f(cy)} Q${f(cx)} ${f(cy + h * 0.62)} ${f(x0 + 8)} ${f(cy)}Z" fill="#e6f3d6" stroke="#9fcb7d" stroke-width="1"/>`;
    peas.forEach((p, i) => {
      const x = x0 + 11 + gap * (i + 0.5);
      s += `<g class="podpea" data-i="${i}">${pea(x, cy, r, { w: p.w, c: p.c || 'Y', seed: i * 1.7 })}`
        + (p.tag ? `<text x="${f(x)}" y="${f(cy + r + 15)}" class="ptag" text-anchor="middle">${esc(p.tag)}</text>` : '') + '</g>';
    });
    return s + '</g>';
  }
  const podWidth = (n, r = 11) => n * (r * 2 + 5) + 22;

  /** 완두 꽃(확대 원 안): 꽃잎·수술·암술 */
  function flowerZoom(x, y, R, o = {}) {
    const pet = o.white ? '#fbfbff' : '#f3ecfb';
    let s = `<g class="fzoom"${o.attr || ''}><circle cx="${x}" cy="${y}" r="${R}" fill="#fffdf6" stroke="${o.ring || '#c9b98e'}" stroke-width="3" filter="url(#${P}sh)"/>`;
    // 꽃잎(뒤)
    s += `<path d="M${x - R * 0.7} ${y + R * 0.1} C${x - R * 0.8} ${y - R * 0.75} ${x + R * 0.8} ${y - R * 0.75} ${x + R * 0.7} ${y + R * 0.1} C${x + R * 0.3} ${y + R * 0.3} ${x - R * 0.3} ${y + R * 0.3} ${x - R * 0.7} ${y + R * 0.1}Z" fill="${pet}" stroke="#b9a8cf" stroke-width="1.5"/>`;
    // 수술 (꽃가루 = 노란 꽃밥)
    for (let i = 0; i < 5; i++) {
      const ax = x - R * 0.42 + i * R * 0.12, ay = y - R * 0.28 - (i % 2) * R * 0.06;
      s += `<path d="M${f(x - R * 0.1)} ${f(y + R * 0.45)} Q${f(ax - R * 0.05)} ${f(y)} ${f(ax)} ${f(ay)}" stroke="#c5b46a" stroke-width="1.6" fill="none"/>`
        + `<ellipse cx="${f(ax)}" cy="${f(ay)}" rx="${f(R * 0.06)}" ry="${f(R * 0.09)}" fill="#f2c227" stroke="#b78d10" stroke-width="1"/>`;
    }
    // 암술
    s += `<path d="M${f(x + R * 0.1)} ${f(y + R * 0.5)} Q${f(x + R * 0.2)} ${f(y)} ${f(x + R * 0.3)} ${f(y - R * 0.3)}" stroke="#5f9e3c" stroke-width="${f(R * 0.07)}" fill="none" stroke-linecap="round"/>`
      + `<circle cx="${f(x + R * 0.31)}" cy="${f(y - R * 0.34)}" r="${f(R * 0.07)}" fill="#7fc24c" stroke="#3f7b25" stroke-width="1.2"/>`;
    // 앞 꽃잎(용골판)
    s += `<path d="M${f(x - R * 0.35)} ${f(y + R * 0.45)} Q${f(x)} ${f(y + R * 0.85)} ${f(x + R * 0.4)} ${f(y + R * 0.45)} Q${f(x)} ${f(y + R * 0.6)} ${f(x - R * 0.35)} ${f(y + R * 0.45)}Z" fill="${pet}" stroke="#b9a8cf" stroke-width="1.2"/>`;
    s += `<text x="${f(x - R * 0.58)}" y="${f(y - R * 0.52)}" class="flab" text-anchor="middle">수술</text>`
      + `<text x="${f(x + R * 0.58)}" y="${f(y - R * 0.5)}" class="flab" text-anchor="middle">암술</text>`;
    return s + '</g>';
  }
  const anther = (x, y, R) => ({ x: x - R * 0.3, y: y - R * 0.3 });
  const stigma = (x, y, R) => ({ x: x + R * 0.31, y: y - R * 0.34 });

  /** 완두 그루(줄기·잎·덩굴손) — 꽃 확대 원 아래에서 땅까지 */
  function plant(x, top, ground) {
    const h = ground - top;
    let s = `<path d="M${x} ${ground} C${x - 10} ${ground - h * 0.35} ${x + 12} ${ground - h * 0.65} ${x} ${top}" stroke="${COL.stem}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    [0.25, 0.52, 0.78].forEach((k, i) => {
      const y = ground - h * k, dir = i % 2 ? 1 : -1;
      s += `<ellipse cx="${x + dir * 22}" cy="${f(y)}" rx="20" ry="10" fill="${COL.leaf}" stroke="#2f6e26" stroke-width="1.2" transform="rotate(${dir * -18} ${x + dir * 22} ${f(y)})"/>`
        + `<ellipse cx="${x - dir * 20}" cy="${f(y + 6)}" rx="16" ry="8" fill="#68b252" stroke="#2f6e26" stroke-width="1.2" transform="rotate(${dir * 18} ${x - dir * 20} ${f(y + 6)})"/>`
        + `<path d="M${x + dir * 4} ${f(y - 4)} q${dir * 22} -14 ${dir * 30} -2 q4 6 -4 8" stroke="#4f9a3c" stroke-width="1.6" fill="none"/>`;
    });
    return s;
  }

  /** 붓 (tip = 붓끝 좌표). loaded = 꽃가루 묻음 */
  function brush(x, y, loaded) {
    return `<g class="brush" transform="translate(${f(x)} ${f(y)}) rotate(-35)">
      <rect x="-5" y="-92" width="10" height="62" rx="4" fill="#b5652c" stroke="#7a3e14" stroke-width="1.2"/>
      <rect x="-6.5" y="-34" width="13" height="14" rx="2" fill="#c9ced6" stroke="#7d8692" stroke-width="1.2"/>
      <path d="M-6 -20 Q-7 -6 0 0 Q7 -6 6 -20Z" fill="${loaded ? '#f2c227' : '#f4ead7'}" stroke="${loaded ? '#b78d10' : '#b6a78a'}" stroke-width="1.2"/>
      ${loaded ? '<circle cx="-2" cy="-6" r="1.6" fill="#fff6c4"/><circle cx="2" cy="-11" r="1.4" fill="#fff6c4"/>' : ''}
    </g>`;
  }

  /** 주머니 */
  function bag(x, y, w, h, fill, edge, o = {}) {
    const x0 = x - w / 2, y0 = y - h / 2;
    return `<g class="bag"${o.attr || ''}>
      <ellipse cx="${x}" cy="${f(y0 + h + 4)}" rx="${f(w * 0.46)}" ry="9" fill="#1c2a3a" opacity=".13"/>
      <path d="M${f(x0 + w * 0.16)} ${f(y0 + h * 0.18)} C${f(x0 - w * 0.08)} ${f(y0 + h * 0.55)} ${f(x0 - w * 0.02)} ${f(y0 + h)} ${x} ${f(y0 + h)} C${f(x0 + w * 1.02)} ${f(y0 + h)} ${f(x0 + w * 1.08)} ${f(y0 + h * 0.55)} ${f(x0 + w * 0.84)} ${f(y0 + h * 0.18)}Z" fill="${fill}" stroke="${edge}" stroke-width="2.5"/>
      <path d="M${f(x0 + w * 0.12)} ${f(y0 + h * 0.4)} Q${x} ${f(y0 + h * 0.48)} ${f(x0 + w * 0.88)} ${f(y0 + h * 0.4)}" stroke="${edge}" stroke-width="1.2" fill="none" opacity=".35"/>
      <path d="M${f(x0 + w * 0.2)} ${f(y0 + h * 0.7)} Q${x} ${f(y0 + h * 0.78)} ${f(x0 + w * 0.8)} ${f(y0 + h * 0.7)}" stroke="${edge}" stroke-width="1.2" fill="none" opacity=".3"/>
      <path d="M${f(x0 + w * 0.16)} ${f(y0 + h * 0.18)} Q${x} ${f(y0 + h * 0.02)} ${f(x0 + w * 0.84)} ${f(y0 + h * 0.18)} Q${x} ${f(y0 + h * 0.3)} ${f(x0 + w * 0.16)} ${f(y0 + h * 0.18)}Z" fill="#2c2c34" opacity=".55"/>
      <path d="M${f(x0 + w * 0.2)} ${f(y0 + h * 0.24)} Q${x} ${f(y0 + h * 0.33)} ${f(x0 + w * 0.8)} ${f(y0 + h * 0.24)}" stroke="#efe4c8" stroke-width="3" fill="none"/>
      <path d="M${f(x0 + w * 0.78)} ${f(y0 + h * 0.25)} q14 10 6 26 M${f(x0 + w * 0.78)} ${f(y0 + h * 0.25)} q22 4 22 22" stroke="#efe4c8" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>`;
  }

  /** 초파리. wing: 'N' 정상 날개 | 'V' 흔적 날개 | 'E' 빈(칠하기 전) */
  function fly(x, y, s, wing = 'N') {
    const e = wing === 'E';
    const body = e ? '#f1f3f6' : '#c99a54', bodyS = e ? '#93a1b0' : '#6e4a1e', dash = e ? ' stroke-dasharray="3 2"' : '';
    let w = '';
    if (wing === 'N') {
      w = `<ellipse cx="${f(x - s * 0.55)}" cy="${f(y + s * 0.25)}" rx="${f(s * 0.32)}" ry="${f(s * 0.95)}" transform="rotate(25 ${f(x - s * 0.55)} ${f(y + s * 0.25)})" fill="#dff1ff" fill-opacity=".85" stroke="#6f93b3" stroke-width="1.2"/>`
        + `<ellipse cx="${f(x + s * 0.55)}" cy="${f(y + s * 0.25)}" rx="${f(s * 0.32)}" ry="${f(s * 0.95)}" transform="rotate(-25 ${f(x + s * 0.55)} ${f(y + s * 0.25)})" fill="#dff1ff" fill-opacity=".85" stroke="#6f93b3" stroke-width="1.2"/>`;
    } else if (wing === 'V') {
      w = `<path d="M${f(x - s * 0.2)} ${f(y - s * 0.1)} q${f(-s * 0.35)} ${f(s * 0.05)} ${f(-s * 0.3)} ${f(s * 0.35)} q${f(s * 0.12)} ${f(-s * 0.06)} ${f(s * 0.22)} ${f(-s * 0.05)}Z" fill="#dff1ff" stroke="#6f93b3" stroke-width="1.2"/>`
        + `<path d="M${f(x + s * 0.2)} ${f(y - s * 0.1)} q${f(s * 0.35)} ${f(s * 0.05)} ${f(s * 0.3)} ${f(s * 0.35)} q${f(-s * 0.12)} ${f(-s * 0.06)} ${f(-s * 0.22)} ${f(-s * 0.05)}Z" fill="#dff1ff" stroke="#6f93b3" stroke-width="1.2"/>`;
    }
    let legs = '';
    for (let i = -1; i <= 1; i++) {
      legs += `<path d="M${f(x - s * 0.15)} ${f(y + i * s * 0.12)} l${f(-s * 0.4)} ${f(i * s * 0.25 + s * 0.05)}" stroke="${bodyS}" stroke-width="1.2" fill="none"/>`
        + `<path d="M${f(x + s * 0.15)} ${f(y + i * s * 0.12)} l${f(s * 0.4)} ${f(i * s * 0.25 + s * 0.05)}" stroke="${bodyS}" stroke-width="1.2" fill="none"/>`;
    }
    const abd = `<ellipse cx="${x}" cy="${f(y + s * 0.55)}" rx="${f(s * 0.24)}" ry="${f(s * 0.42)}" fill="${body}" stroke="${bodyS}" stroke-width="1.2"${dash}/>`
      + (e ? '' : `<path d="M${f(x - s * 0.22)} ${f(y + s * 0.5)} h${f(s * 0.44)} M${f(x - s * 0.2)} ${f(y + s * 0.68)} h${f(s * 0.4)}" stroke="#4a2e10" stroke-width="${f(s * 0.07)}"/>`);
    return `<g>${legs}${abd}${w}
      <ellipse cx="${x}" cy="${f(y)}" rx="${f(s * 0.24)}" ry="${f(s * 0.22)}" fill="${body}" stroke="${bodyS}" stroke-width="1.2"${dash}/>
      <circle cx="${x}" cy="${f(y - s * 0.32)}" r="${f(s * 0.17)}" fill="${body}" stroke="${bodyS}" stroke-width="1.2"${dash}/>
      ${e ? '' : `<circle cx="${f(x - s * 0.12)}" cy="${f(y - s * 0.35)}" r="${f(s * 0.08)}" fill="#c8261d"/><circle cx="${f(x + s * 0.12)}" cy="${f(y - s * 0.35)}" r="${f(s * 0.08)}" fill="#c8261d"/>`}
      ${e ? `<ellipse cx="${f(x - s * 0.5)}" cy="${f(y + s * 0.2)}" rx="${f(s * 0.28)}" ry="${f(s * 0.7)}" transform="rotate(25 ${f(x - s * 0.5)} ${f(y + s * 0.2)})" fill="none" stroke="#b6c1cc" stroke-dasharray="3 3"/><ellipse cx="${f(x + s * 0.5)}" cy="${f(y + s * 0.2)}" rx="${f(s * 0.28)}" ry="${f(s * 0.7)}" transform="rotate(-25 ${f(x + s * 0.5)} ${f(y + s * 0.2)})" fill="none" stroke="#b6c1cc" stroke-dasharray="3 3"/>` : ''}
    </g>`;
  }

  return { defs, pea, gam, stone, pod, podWidth, flowerZoom, anther, stigma, plant, brush, bag, fly, blob };
}

/** 7가지 형질 카드 그림(작은 독립 SVG, 단색) */
export function traitIcon(id, k) {
  const W = (inner) => `<svg viewBox="0 0 44 44" width="34" height="34" aria-hidden="true">${inner}</svg>`;
  const peaFlat = (c, w) => {
    const fill = c === 'G' ? '#7DB44A' : '#E8C33A', st = c === 'G' ? '#4d7f28' : '#a8841a';
    if (!w) return `<circle cx="22" cy="22" r="14" fill="${fill}" stroke="${st}" stroke-width="1.6"/><ellipse cx="17" cy="16" rx="4" ry="2.6" fill="#fff" opacity=".55"/>`;
    let d = '';
    for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2, r = 14 * (0.9 + 0.08 * Math.cos(6 * t) + 0.04 * Math.sin(11 * t)); d += (i ? 'L' : 'M') + f(22 + Math.cos(t) * r) + ' ' + f(22 + Math.sin(t) * r); }
    return `<path d="${d}Z" fill="${fill}" stroke="${st}" stroke-width="1.6"/><path d="M15 21 q4 -5 9 -2 M19 29 q5 -4 9 0" stroke="${st}" stroke-width="1.4" fill="none"/>`;
  };
  const flower = (c) => {
    const fill = c === 'P' ? '#8f55c9' : '#fbfbff', st = c === 'P' ? '#5d2f8e' : '#8c96a3';
    return `<path d="M8 25 C6 8 38 8 36 25 C30 31 14 31 8 25Z" fill="${fill}" stroke="${st}" stroke-width="1.5"/><path d="M14 30 Q22 40 30 30 Q22 33 14 30Z" fill="${fill}" stroke="${st}" stroke-width="1.3"/><path d="M22 30 v10" stroke="#3f8a35" stroke-width="2"/>`;
  };
  const podI = (c, cons) => {
    const fill = c === 'Y' ? '#e4c64a' : '#78b94f', st = c === 'Y' ? '#9c7d12' : '#3e7b2b';
    const d = cons ? 'M4 22 Q8 13 13 18 Q17 12 22 18 Q27 12 31 18 Q36 13 40 22 Q36 31 31 26 Q27 32 22 26 Q17 32 13 26 Q8 31 4 22Z' : 'M4 22 Q22 8 40 22 Q22 36 4 22Z';
    return `<path d="${d}" fill="${fill}" stroke="${st}" stroke-width="1.6"/>`;
  };
  const stemFl = (axial) => {
    let s = '<path d="M22 42 V4" stroke="#3f8a35" stroke-width="2.6"/>';
    [12, 22, 32].forEach((y, i) => { s += `<ellipse cx="${i % 2 ? 29 : 15}" cy="${y}" rx="6" ry="3" fill="#5aa246"/>`; });
    const fl = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#8f55c9" stroke="#5d2f8e" stroke-width="1"/>`;
    if (axial) s += fl(10, 18) + fl(34, 28) + fl(10, 36);
    else s += fl(22, 4) + fl(17, 7) + fl(27, 7);
    return s;
  };
  const height = (tall) => {
    const top = tall ? 4 : 26;
    let s = `<path d="M4 42 H40" stroke="#8b5e34" stroke-width="2"/><path d="M22 42 V${top}" stroke="#3f8a35" stroke-width="2.6"/>`;
    const n = tall ? 4 : 2;
    for (let i = 0; i < n; i++) { const y = 38 - i * 9; s += `<ellipse cx="${i % 2 ? 29 : 15}" cy="${y}" rx="6" ry="3" fill="#5aa246"/>`; }
    return s;
  };
  const M = {
    seedShape: [peaFlat('Y', false), peaFlat('Y', true)],
    seedColor: [peaFlat('Y', false), peaFlat('G', false)],
    flowerColor: [flower('P'), flower('W')],
    podShape: [podI('G', false), podI('G', true)],
    podColor: [podI('G', false), podI('Y', false)],
    flowerPos: [stemFl(true), stemFl(false)],
    stemHeight: [height(true), height(false)],
  };
  return W(M[id][k]);
}
