// 22-2-7-1-01-old 마찰 전기 — 대전·전기력 모형 (설계서 '대전·전기력 모형' 그대로)
// 전하는 '모형 개수'(전자 1개 = 1). 대전 상태 q = (+)전하 수 − 전자 수. (+)전하 수는 바뀌지 않음.

export const STRAW_MAX = 6;   // 빨대가 얻을 수 있는 전자 한도(q = −6에서 포화)
export const COMB_MAX = 8;    // 빗 한도(q = −8)
export const LEAK_SEC = 1.5;  // 습한 날: 1.5초에 1씩 중성 쪽으로

/** 처음 상태: 털가죽 (+)16·전자16, 빨대 ㉠·㉡ (+)8·전자8, 고양이 털 (+)16·전자16, 빗 (+)10·전자10 */
export const INIT = { fur: 16, A: 8, B: 8, cat: 16, comb: 10 };
export function makeCharges() {
  const C = {};
  for (const k of Object.keys(INIT)) C[k] = { pos: INIT[k], el: INIT[k] };
  return C;
}
export const qOf = (o) => o.pos - o.el;

/**
 * 털가죽으로 빨대를 한 번 문지름: 털가죽 → 빨대로 전자 1개.
 * count = 이 빨대를 문지른 횟수(이번 것 포함). 습한 날은 짝수 번째 문지름만 이동.
 * @returns 'moved' | 'humid' | 'full' | 'empty'
 */
export function rubOnce(C, straw, count, humid) {
  if (humid && count % 2 === 1) return 'humid';
  if (qOf(C[straw]) <= -STRAW_MAX) return 'full';
  if (C.fur.el <= 0) return 'empty';
  C.fur.el -= 1; C[straw].el += 1;
  return 'moved';
}

/** 빗으로 고양이 털을 한 번 빗음: 털 → 빗으로 전자 1개 (빗 한도 −8) */
export function brushOnce(C, count, humid) {
  if (humid && count % 2 === 1) return 'humid';
  if (qOf(C.comb) <= -COMB_MAX) return 'full';
  if (C.cat.el <= 0) return 'empty';
  C.cat.el -= 1; C.comb.el += 1;
  return 'moved';
}

/**
 * 습한 날 전하 빠짐 한 단계: 대전된 빨대(빗)는 남는 전자 1개를 공기로, 털가죽(고양이 털)은 공기에서 전자 1개를 받음.
 * 두 물체가 함께 줄어 합 0을 유지. 바뀐 물체 이름 목록을 돌려줌.
 */
export function leakStep(C, group) {
  const changed = [];
  if (group === 'rub') {
    for (const k of ['A', 'B']) {
      if (qOf(C[k]) < 0 && qOf(C.fur) > 0) { C[k].el -= 1; C.fur.el += 1; changed.push(k, 'fur'); }
    }
  } else if (qOf(C.comb) < 0 && qOf(C.cat) > 0) { C.comb.el -= 1; C.cat.el += 1; changed.push('comb', 'cat'); }
  return [...new Set(changed)];
}

/* ───── 전기력 (화면에는 화살표·회전만, 숫자 없음) ─────
 * 크기 모형 F = K · |q₁ · q₂| ÷ (d² + d₀²) — 내부 계산용(쿨롱 법칙은 화면·문항에 쓰지 않음).
 * d = 장면 좌표 거리(px), d₀ = 30 px. K는 q₁·q₂ = 9, d = 60 px일 때 ㉠이 약 40° 돌도록 맞춤.
 */
export const D0 = 30;
export const K_FORCE = 1000;
export const WEAK_RATIO = 1 / 6;   // 한쪽만 대전: 보통 끌림의 1/6

/** 'repel' | 'attract' | 'weak' | 'none' */
export function forceKind(q1, q2) {
  const p = q1 * q2;
  if (p > 0) return 'repel';
  if (p < 0) return 'attract';
  if (q1 !== 0 || q2 !== 0) return 'weak';
  return 'none';
}
export function forceMag(q1, q2, d) {
  const kind = forceKind(q1, q2), den = d * d + D0 * D0;
  if (kind === 'none') return 0;
  if (kind === 'weak') { const qq = q1 || q2; return K_FORCE * qq * qq * WEAK_RATIO / den; }
  return K_FORCE * Math.abs(q1 * q2) / den;
}

/** 대전 상태 말 */
export function chargeWords(q) {
  if (q === 0) return '전기적으로 중성';
  return q < 0 ? `전자를 ${-q}개 얻음 · (−)전하를 띰` : `전자를 ${q}개 잃음 · (+)전하를 띰`;
}
export const signed = (q) => (q > 0 ? `+${q}` : q < 0 ? `−${-q}` : '0');
