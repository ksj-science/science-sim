// 유전 계산 도우미 — 가계도(①·②)와 모의 활동(③)이 함께 씀
// 유전자형 글자 → 대립유전자 배열, 자녀 경우 세기, 표현형 정하기

/** 'Aa' → ['A','a'], "X′Y" → ['X′','Y'], 'BO' → ['B','O'] */
export function alleles(g) {
  return String(g || '').match(/X′|X|Y|[A-Za-z]/g) || [];
}

const ORDER = { A: 0, B: 1, O: 2, 'X': 0, 'X′': 1, 'Y': 2 };
/** 두 대립유전자를 교과서 표기 순서로 합침 (우성 대문자 먼저, A·B·O 순, X·X′·Y 순) */
export function joinGeno(kind, a, b) {
  let p = [a, b];
  if (kind === 'abo' || kind === 'color' || kind === 'sex') p.sort((x, y) => ORDER[x] - ORDER[y]);
  else p.sort((x, y) => (x === x.toUpperCase() ? 0 : 1) - (y === y.toUpperCase() ? 0 : 1));
  return p.join('');
}

/** 표현형 */
export function pheno(kind, g) {
  const al = alleles(g);
  if (kind === 'tongue') return al.includes('A') ? 'roll' : 'no';
  if (kind === 'abo') {
    const A = al.includes('A'), B = al.includes('B');
    return A && B ? 'AB' : A ? 'A' : B ? 'B' : 'O';
  }
  if (kind === 'color' || kind === 'sex') {
    const male = al.includes('Y');
    const xs = al.filter(a => a !== 'Y');
    const cb = male ? xs[0] === 'X′' : xs.every(a => a === 'X′');
    return { male, cb };
  }
  // 모의 활동 상염색체 (R·V·B·D): 대문자가 하나라도 있으면 우성
  return al.some(a => a === a.toUpperCase()) ? 'dom' : 'rec';
}

/** 부·모가 줄 수 있는 생식세포를 짝지은 4가지 경우 [{f, m, child}] */
export function crosses(kind, fatherG, motherG) {
  const out = [];
  for (const f of alleles(fatherG)) for (const m of alleles(motherG)) out.push({ f, m, child: joinGeno(kind, f, m) });
  return out;
}

/** 경우 세기로 구한 확률(%) — 조건 pred(childGeno)를 만족하는 경우 수 ÷ 4 × 100 */
export function chance(kind, fatherG, motherG, pred) {
  const cs = crosses(kind, fatherG, motherG);
  return Math.round(cs.filter(c => pred(c.child)) .length / cs.length * 100);
}

/** 무작위 자녀 하나 (각 부모가 대립유전자 하나를 50 %씩) */
export function randomChild(kind, fatherG, motherG, rnd = Math.random) {
  const F = alleles(fatherG), M = alleles(motherG);
  const f = F[rnd() < 0.5 ? 0 : 1], m = M[rnd() < 0.5 ? 0 : 1];
  return { f, m, child: joinGeno(kind, f, m) };
}

/** 자녀 유전자형이 부·모에게서 무엇을 받았는지 (가능한 나눔이 하나뿐이면 {f, m}, 아니면 null) */
export function splitFrom(childG, fatherG, motherG) {
  const c = alleles(childG), F = alleles(fatherG), M = alleles(motherG);
  const set = new Set();
  const opts = [];
  for (const [x, y] of [[c[0], c[1]], [c[1], c[0]]]) {
    if (F.includes(x) && M.includes(y) && !set.has(x + '|' + y)) { set.add(x + '|' + y); opts.push({ f: x, m: y }); }
  }
  return opts.length === 1 ? opts[0] : null;
}
