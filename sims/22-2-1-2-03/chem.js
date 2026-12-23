// 혼합물 분리 규칙(화면과 무관) — 비커 하나 = { i: [물질…], w: 넣어 준 물이 있나 }
//   넣어 준 물만 남은 비커(i가 빈 것)는 화면에서 치운다
//   run(방법, 비커) → { no: '안 되는 까닭' } | { stay: 원래 비커에 남는 것, out: [새 비커에 담기는 것…], by: 이용한 특성, lost: [날아간 물질…] }
export const ORDER = ['water', 'eth', 'oil', 'salt', 'sand', 'styro'];
export const SUB = {
  water: { n: '물', s: '액체', a: '밀도 1.00 g/mL · 끓는점 100 ℃', b: '에탄올과 섞이고 소금을 녹여요' },
  eth: { n: '에탄올', s: '액체', a: '밀도 0.79 g/mL · 끓는점 78 ℃', b: '물과 섞이고 소금은 거의 못 녹여요' },
  oil: { n: '식용유', s: '액체', a: '밀도 0.91 g/mL', b: '물, 에탄올과 섞이지 않아요' },
  salt: { n: '소금', s: '고체', a: '밀도 2.16 g/cm³', b: '물에만 잘 녹아요' },
  sand: { n: '모래', s: '고체', a: '밀도 약 2.6 g/cm³', b: '어느 액체에도 녹지 않아요' },
  styro: { n: '스타이로폼', s: '고체', a: '밀도 약 0.03 g/cm³', b: '물, 에탄올, 식용유에 녹지 않아요' },
};
export const METHOD = { pour: '물 붓기', skim: '뜰채로 건지기', filter: '거르기', funnel: '분별 깔때기', distill: '증류', evap: '증발' };
const has = (c, k) => c.i.includes(k), mk = (i, w) => ({ i: ORDER.filter((k) => i.includes(k)), w: !!w });
export const wet = (c) => has(c, 'water') || c.w, liquid = (c) => wet(c) || has(c, 'eth') || has(c, 'oil');
export const solids = (c) => c.i.filter((k) => k === 'sand' || k === 'styro' || k === 'salt' && !wet(c));   // 녹지 않은 고체
export const pure = (c) => !!c && c.i.length === 1 && (!c.w || c.i[0] === 'water');
export const name = (c) => (c.i.length ? c.i.map((k) => SUB[k].n).join(' + ') + (c.w ? ' + 넣은 물' : '') : '넣은 물');
export function run(m, c) {
  const S = solids(c), aq = c.i.filter((k) => k === 'water' || k === 'eth' || k === 'salt'), D = '밀도 차', Y = '용해도 차', T = '끓는점 차', rest = (a) => c.i.filter((k) => !a.includes(k));
  if (pure(c)) return { no: '이미 한 가지 물질만 있어요' }; if (!c.i.length) return { no: '넣어 준 물이에요' };
  if (m === 'pour') return liquid(c) && (wet(c) || !has(c, 'salt')) ? { no: '이미 액체가 들어 있어요' } : { stay: mk(c.i, true), out: [], by: has(c, 'salt') ? Y : D };
  if (m === 'skim') return !has(c, 'styro') ? { no: '떠 있는 고체가 없어요' } : !liquid(c) ? { no: '모두 바닥에 쌓여 있어요. 뜨게 하려면 무엇이 필요할까요?' } : { stay: mk(rest(['styro']), c.w), out: [mk(['styro'])], by: D };
  if (m === 'filter') return !liquid(c) ? { no: '모두 고체라서 그대로 거름종이에 남아요' } : !S.length ? { no: '거름종이에 남을 고체가 없어요' } : { stay: mk(S), out: [mk(rest(S), c.w)], by: Y };
  const lay = has(c, 'oil') && (wet(c) || has(c, 'eth'));
  if (m === 'funnel') { if (S.length) return { no: '고체가 꼭지 구멍을 막아요' }; if (!lay) return { no: '층이 나뉘지 않아요' }; const A = mk(aq, c.w), O = mk(['oil']), low = wet(c); return { stay: low ? O : A, out: [low ? A : O], by: D }; }
  if (!liquid(c)) return { no: '끓일 액체가 없어요' };
  if (m === 'distill' && S.length) return { no: '녹지 않은 고체가 있어요. 고체부터 빼내요' }; if (lay) return { no: '두 층으로 나뉘어 있어요. 층부터 나누어요' }; if (has(c, 'oil')) return { no: '식용유는 끓기 전에 타 버려요' };
  const V = ['eth', 'water'].filter((k) => has(c, k)), R = rest(V);
  if (m === 'distill') { const out = V.map((k) => mk([k])); if (c.w) out.push(mk([], true)); return R.length ? { stay: mk(R), out, by: T } : { stay: out.pop(), out, by: T }; }
  if (m === 'evap') return !R.length ? { no: '끓이면 모두 날아가 버려요' } : { stay: mk(R), out: [], by: T, lost: V };
}
