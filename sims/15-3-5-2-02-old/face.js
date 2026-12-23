// 아이 얼굴 SVG (③ 모의 활동) — 혀 말기·이마선·보조개·귓불·색 구별 카드
// 성별은 카드 꼬리표로만 나타냄(머리 모양·옷 색은 모두 같게 — 고정관념을 만들지 않음)
// ph = { tongue:'dom'|'rec', hair, dimple, ear, cb:true|false }

const SKIN = '#f3cfae', SKIN_D = '#d39b74', HAIR = '#3a2a21';

function ear(side, free) {
  const s = side;            // -1 왼쪽, 1 오른쪽
  const x = 50 * s;
  const shell = `<path d="M${x} -24 C${x + 16 * s} -30 ${x + 20 * s} -4 ${x + 12 * s} 8 L${x + 2 * s} 12 Z" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>`
    + `<path d="M${x + 4 * s} -16 C${x + 12 * s} -18 ${x + 13 * s} -4 ${x + 7 * s} 2" fill="none" stroke="${SKIN_D}" stroke-width="1.6"/>`;
  const lobe = free
    // 분리형: 귓불이 아래로 둥글게 늘어짐(얼굴과 떨어짐)
    ? `<ellipse cx="${x + 9 * s}" cy="16" rx="7.5" ry="8" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/><path d="M${x + 2 * s} 14 L${x + 2 * s} 22" stroke="${SKIN_D}" stroke-width="1.5"/>`
    // 부착형: 귓불이 얼굴에 바로 붙음
    : `<path d="M${x + 12 * s} 6 L${x + 2 * s} 22 L${x + 1 * s} 8 Z" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2" stroke-linejoin="round"/>`;
  return shell + lobe;
}

export function faceSVG(ph) {
  const V = ph.hair === 'dom';
  const hairline = V
    ? 'L44 -36 Q20 -44 4 -40 L0 -26 L-4 -40 Q-20 -44 -44 -36'     // V자형: 이마 가운데가 아래로 뾰족
    : 'L44 -36 Q0 -42 -44 -36';                                   // 일자형
  const tongue = ph.tongue === 'dom'
    // 혀 말기 가능: 혀 양옆이 말려 올라간 U자
    ? `<path d="M-10 25 Q-13 42 0 44 Q13 42 10 25 Z" fill="#ef7f96" stroke="#c4506a" stroke-width="1.5"/>
       <path d="M-5 26 Q-6 38 0 39 Q6 38 5 26" fill="#d65a76" stroke="#b5425e" stroke-width="1.2"/>`
    // 불가능: 넓고 평평한 혀
    : `<ellipse cx="0" cy="33" rx="13" ry="9" fill="#ef7f96" stroke="#c4506a" stroke-width="1.5"/><path d="M0 27 L0 37" stroke="#c4506a" stroke-width="1.2"/>`;
  const dimple = ph.dimple === 'dom'
    ? `<path d="M-31 15 Q-28 22 -24 16" fill="none" stroke="#b97a55" stroke-width="2.2" stroke-linecap="round"/><path d="M31 15 Q28 22 24 16" fill="none" stroke="#b97a55" stroke-width="2.2" stroke-linecap="round"/>`
    : '';
  const card = ph.cb
    ? `<circle cx="-9" cy="0" r="7" fill="#958a52"/><circle cx="9" cy="0" r="7" fill="#8e8a5a"/>`
    : `<circle cx="-9" cy="0" r="7" fill="#e53935"/><circle cx="9" cy="0" r="7" fill="#2e9d46"/>`;
  return `<g class="face">
    <path d="M-72 92 Q-66 52 -26 44 L26 44 Q66 52 72 92 Z" fill="#9fb7d6" stroke="#7d97bb" stroke-width="2"/>
    <rect x="-12" y="30" width="24" height="20" fill="${SKIN}"/>
    ${ear(-1, ph.ear === 'dom')}${ear(1, ph.ear === 'dom')}
    <ellipse cx="0" cy="-6" rx="47" ry="54" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
    <path d="M-48 -18 Q-54 -70 0 -66 Q54 -70 48 -18 ${hairline} Z" fill="${HAIR}"/>
    <path d="M-25 -20 Q-17 -25 -9 -20 M9 -20 Q17 -25 25 -20" fill="none" stroke="${HAIR}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="-17" cy="-8" r="4.5" fill="#2b2b2b"/><circle cx="17" cy="-8" r="4.5" fill="#2b2b2b"/>
    <circle cx="-15.5" cy="-9.5" r="1.4" fill="#fff"/><circle cx="18.5" cy="-9.5" r="1.4" fill="#fff"/>
    <path d="M0 -2 Q-5 10 -1 12 L3 12" fill="none" stroke="${SKIN_D}" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="-27" cy="8" rx="7" ry="4" fill="#f3a6a0" opacity=".45"/><ellipse cx="27" cy="8" rx="7" ry="4" fill="#f3a6a0" opacity=".45"/>
    ${dimple}
    <path d="M-15 20 Q0 32 15 20 Q0 24 -15 20 Z" fill="#7a2a33"/>
    ${tongue}
    <g transform="translate(62 70)"><rect x="-21" y="-12" width="42" height="24" rx="6" fill="#fff" stroke="#9aa6b2" stroke-width="1.5"/>${card}</g>
  </g>`;
}

export function blankFaceSVG() {
  return `<g class="face blank">
    <path d="M-72 92 Q-66 52 -26 44 L26 44 Q66 52 72 92 Z" fill="#eef1f5" stroke="#c4ccd6" stroke-width="2" stroke-dasharray="5 4"/>
    <ellipse cx="0" cy="-6" rx="47" ry="54" fill="#f6f8fa" stroke="#c4ccd6" stroke-width="2" stroke-dasharray="5 4"/>
    <text y="8" text-anchor="middle" class="qmark">?</text>
  </g>`;
}
