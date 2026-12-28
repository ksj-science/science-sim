// people3d — 여러 단원이 함께 쓰는 3D 사람. 키 1.7, 발바닥이 y = 0, 앞(+z)을 봄. 크기는 scale로 맞춤
//   person({ shirt, pants, hair, pose, hands, elbows, … }) : 손·발 자리만 정하면 팔꿈치·무릎은 저절로 굽어, 팔다리가 몸에서 떨어지지 않는다.
//   head3(o)는 머리만(가운데가 원점), limb3·loft3는 팔다리·몸통 모양을 만드는 도구.
import * as THREE from 'three';
const V = THREE.Vector3, UP = new V(0, 1, 0), TAU = Math.PI * 2, v = (p) => (p.isVector3 ? p.clone() : new V(...p));
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(geo, m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; g.add(e); return e; };
/** 점들을 부드럽게 잇는 끝이 둥근 관. r(t)는 굵기(0~1) */
export function limb3(pts, r, m, n = 28, k = 16) {
  const c = new THREE.CatmullRomCurve3(pts.map(v), false, 'centripetal'), R = typeof r === 'function' ? r : () => r, g = new THREE.TubeGeometry(c, n, 1, k), p = g.attributes.position, q = new V(), o = new V();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const s = R(i / n); for (let j = 0; j <= k; j++) { const a = i * (k + 1) + j; q.fromBufferAttribute(p, a).sub(o).multiplyScalar(s).add(o); p.setXYZ(a, q.x, q.y, q.z); } }
  const e = new THREE.Mesh(g, m), G = new THREE.Group(); e.castShadow = e.receiveShadow = true; G.add(e); [0, 1].forEach((t) => { c.getPointAt(t, o); add(G, new THREE.SphereGeometry(R(t), k, 12), m, o.x, o.y, o.z); }); return G;
}
/** 타원 고리 [y, 가로 반지름, 앞뒤 반지름, 앞으로 민 거리]를 이어 만든 몸통 */
export function loft3(rings, m, n = 36, k = 44) {
  const cv = [1, 2, 3].map((i) => new THREE.CatmullRomCurve3(rings.map((q) => new V(q[i] || 0, q[0], 0)), false, 'centripetal')), pos = [], idx = [], o = new V();
  for (let i = 0; i <= n; i++) { const t = i / n, w = cv.map((c) => c.getPoint(t, o).x), y = cv[0].getPoint(t, o).y; for (let j = 0; j <= k; j++) { const a = j / k * TAU, cx = Math.cos(a), cz = Math.sin(a), f = 1 / Math.pow(Math.pow(Math.abs(cx), 2.35) + Math.pow(Math.abs(cz), 2.35), 1 / 2.35); pos.push(cx * f * Math.max(0, w[0]), y, cz * f * Math.max(0, w[1]) + w[2]); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (k + 1), b = a + k; o.fromBufferAttribute(N, a).add(new V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, o.x, o.y, o.z); N.setXYZ(b, o.x, o.y, o.z); }
  const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = true; return e;
}
/** 두 마디 굽히기: a에서 c까지 길이 l1·l2, 굽는 쪽 pole. [관절, 끝] */
export function bend(a, c, l1, l2, pole) { const d = c.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * .995); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return [a.clone().addScaledVector(d, x).addScaledVector(p, h), a.clone().addScaledVector(d, L)]; }
const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, ...o });
const RX = .132, RY = .162, RZ = .145;
/** 얼굴 겉면의 점: az 좌우(앞이 0), el 위아래(라디안), k 배율 */
const on = (az, el, k = 1) => new V(Math.sin(az) * Math.cos(el) * RX * k, Math.sin(el) * RY * k, Math.cos(az) * Math.cos(el) * RZ * k);
/** 머리: 가운데가 원점, 앞(+z)을 봄. style 'short' | 'bob' | 'long', face:false면 눈·입 없음 */
export function head3(o = {}) {
  const g = new THREE.Group(), T = o.mat || {}, sk = o.skinM || std(o.skin ?? 0xF0C6A4, { roughness: .62, ...T }), hr = std(o.hair ?? 0x33261F, { roughness: .82, side: THREE.DoubleSide, ...T }), dk = std(0x2A201C, { roughness: .25, ...T }), st = o.style || 'short';
  const s = add(g, new THREE.SphereGeometry(1, 40, 32), sk), p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, -y), z = p.getZ(i); p.setXYZ(i, p.getX(i) * RX * (1 - .2 * t * t), y * RY, z * RZ * (1 - .1 * t * t)); } s.geometry.computeVertexNormals();
  if (o.hair !== null) {   // 머리카락: 이마는 짧고 뒤통수는 목덜미까지
    const n = 60, k = 18, pos = [], idx = [], edge = (a) => { const f = Math.abs(a), S = (x, y) => { const u = Math.min(1, Math.max(0, (f - x) / (y - x))); return u * u * (3 - 2 * u); }, low = st === 'short' ? 2.12 : 2.45; return .98 + .06 * Math.sin(a * 2 + .7) + .05 * Math.cos(a * 9) * (1 - S(.7, 1.1)) + S(.75, 1.15) * .62 + S(1.75, 2.2) * (low - 1.6) + (st === 'short' ? 0 : S(1.0, 1.4) * .5 * (1 - S(1.75, 2.2))); };
    for (let i = 0; i <= n; i++) { const a = -Math.PI + i / n * TAU, E = edge(a); for (let j = 0; j <= k; j++) { const t = j / k, el = Math.PI / 2 - t * E, w = 1.115 - .125 * Math.pow(t, 7) + (st === 'short' ? 0 : .06 * t * Math.min(1, Math.abs(a))), q = on(a, el, w); pos.push(q.x, q.y + .004, q.z - .004); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals(); add(g, G, hr).receiveShadow = false;
    if (st === 'long') { const h = loft3([[-.33, .0, .0, -.085], [-.32, .07, .028, -.085], [-.2, .115, .05, -.085], [-.05, .138, .075, -.07], [.06, .12, .07, -.05]], hr, 20, 28); g.add(h); }
  }
  for (const x of [-1, 1]) { const e = add(g, new THREE.SphereGeometry(1, 18, 14), sk, x * RX * .99, -.012, -.006); e.scale.set(.016, .034, .022); e.rotation.y = x * -.35; }
  if (o.face !== false) {
    const put = (e, az, el, k = 1) => { const q = on(az, el, k); e.position.copy(q); e.lookAt(q.clone().multiply(new V(2.2, 1.4, 2.2))); g.add(e); e.castShadow = false; return e; }, M = (geo, m) => new THREE.Mesh(geo, m);
    for (const x of [-1, 1]) { put(M(new THREE.SphereGeometry(1, 18, 14), dk), x * .4, .06, .985).scale.set(.0135, .019, .008); put(M(new THREE.SphereGeometry(.0042, 8, 8), std(0xffffff, { roughness: .1, ...T })), x * .4 + .03, .11, 1.045); const b = put(M(new THREE.CapsuleGeometry(.0042, .026, 4, 8), std(o.hair ?? 0x33261F, T)), x * .41, .3, 1.005); b.rotateZ(Math.PI / 2 + x * -.02); put(M(new THREE.CircleGeometry(.021, 20), std(0xEFA08A, { transparent: true, opacity: .35, depthWrite: false })), x * .6, -.2, 1.012); }
    const n = add(g, new THREE.SphereGeometry(1, 16, 12), sk, 0, -.022, RZ * 1.0); n.scale.set(.015, .019, .02); n.castShadow = false;
    if (o.mouth !== false) { const c = new THREE.CatmullRomCurve3([-.22, -.11, 0, .11, .22].map((a) => on(a, -.46 - .06 * Math.cos(a * 7), .985))); g.add(M(new THREE.TubeGeometry(c, 14, .0042, 8), std(0xB4533F, T))); }
  }
  return g;
}
/** 손: 손목이 원점, 손끝이 -y, 엄지가 +z. grip이면 가볍게 쥔 손 */
export function hand3(m, grip = 0, s = 1) { const g = new THREE.Group(), p = add(g, new THREE.SphereGeometry(1, 18, 14), m, 0, -.034, 0); p.scale.set(.019, .038, .032); for (let i = 0; i < 4; i++) { const z = -.0225 + i * .015, L = [.032, .04, .043, .038][i]; g.add(limb3(grip ? [[0, -.055, z], [.006 * s, -.082, z], [-.018 * s, -.094, z], [-.034 * s, -.074, z]] : [[0, -.055, z], [-.002 * s, -.055 - L * .6, z], [-.008 * s, -.055 - L, z * .95]], .0088, m, 10, 8)); } g.add(limb3(grip ? [[0, -.022, .024], [-.018 * s, -.045, .036], [-.036 * s, -.066, .028]] : [[0, -.018, .024], [-.004 * s, -.04, .038], [-.007 * s, -.062, .041]], .0095, m, 10, 8)); return g; }
/** 사람 한 명. pose 'stand' | 'walk' | 'sit'(의자, seat 높이) | 'cross'(양반다리) | 'kneel'(무릎으로 섬), 또는 legs로 발 자리
 *  hands: [왼(-x), 오른(+x)] 손목 자리, elbows: 팔꿈치가 굽는 쪽, grip: 쥔 손, lean: 윗몸을 앞으로 숙임(라디안), turn: 고개 [숙임, 돌림, 갸웃] */
export function person(o = {}) {
  const g = new THREE.Group(), T = o.opacity ? { transparent: true, opacity: o.opacity } : {}, sk = std(o.skin ?? 0xF0C6A4, { roughness: .62, ...T }), sh = std(o.shirt ?? 0x2E7D6B, { roughness: .85, ...T }), pt = std(o.pants ?? 0x33456B, { roughness: .85, ...T }), so = std(o.shoes ?? 0xF1F1EC, { roughness: .6, ...T }), P = o.pose || 'stand';
  const hip = o.hip ?? ({ cross: .115, sit: (o.seat ?? .42) + .085, kneel: .5 }[P] || .83), dy = hip - .83, U = new THREE.Group(); U.position.y = hip; U.rotation.x = o.lean || 0; g.add(U); g.upper = U; const u = new THREE.Group(); u.position.y = -.83; U.add(u);
  u.add(loft3([[.765, .0, .0], [.768, .125, .085], [.82, .148, .104], [.93, .137, .096, .004], [1.06, .15, .1, .006], [1.17, .164, .1], [1.225, .16, .09, -.004], [1.262, .125, .076, -.006], [1.29, .068, .058, -.006], [1.3, .05, .05, -.004]], sh));
  if (!o.noLegs) u.add(loft3([[.7, .0, .0], [.703, .1, .07], [.76, .142, .1], [.82, .144, .1], [.86, .13, .09]], pt, 16));
  u.add(limb3([[0, 1.24, -.008], [0, 1.4, .0]], (t) => .054 - .006 * t, sk, 6)); { const c = add(u, new THREE.TorusGeometry(.058, .0105, 10, 30), sh, 0, 1.293, -.005); c.rotation.x = Math.PI / 2 + .12; }
  const H = head3({ ...o, skinM: sk, mat: T }), nk = new THREE.Group(); nk.position.set(0, 1.332, 0); H.position.set(0, .172, .014); nk.add(H); nk.rotation.set(...(o.turn || [0, 0, 0])); u.add(nk); g.head = H; g.neck = nk;
  U.updateMatrix(); u.updateMatrix(); const M = new THREE.Matrix4().multiplyMatrices(U.matrix, u.matrix);
  /* 팔: 손목 자리를 주면 어깨에서부터 이어 만듦 */
  g.arm = (s, hand, el, grip = 0, tw) => {
    const a = new V(s * .152, 1.203, -.004).applyMatrix4(M), w = v(hand || [s * .225, .775 + dy, .045]), [e, c] = bend(a, w, .245, .225, v(el || [s * .35, -.1, -1])), G = new THREE.Group(), mid = (p, q, t) => p.clone().lerp(q, t);
    G.add(limb3([a, mid(a, e, .5), mid(a, e, .86), mid(mid(a, e, .97), mid(e, c, .03), .5), mid(e, c, .14), mid(e, c, .5), c], (t) => .051 - .014 * t, sh, 40)); const d = c.clone().sub(e).normalize(), h = hand3(sk, grip, s), q = new THREE.Quaternion().setFromUnitVectors(new V(0, -1, 0), d); h.position.copy(c).addScaledVector(d, .004); h.quaternion.copy(q); if (tw) h.rotateY(tw); G.add(h); const k = add(G, new THREE.CylinderGeometry(.04, .038, .018, 20), sh); k.position.copy(c).addScaledVector(d, -.004); k.quaternion.copy(q); g.add(G); G.wrist = c; G.hand = h; return G;
  };
  if (!o.noArms) { const h = o.hands || [], e = o.elbows || [], r = [].concat(o.grip ?? 0), t = [].concat(o.twist ?? 0); g.arms = [-1, 1].map((s, i) => (h[i] === null ? null : g.arm(s, h[i], e[i], r[i] ?? r[0], t[i] ?? t[0]))); }
  /* 다리 */
  if (!o.noLegs) { const D = { stand: [[-.085, .075, 0], [.085, .075, 0]], walk: [[-.08, .075, .13], [.08, .1, -.15]], sit: [[-.1, .075, .43], [.1, .075, .43]], cross: [[.16, .06, .2], [-.16, .06, .3]], kneel: [[-.1, .055, -.42], [.1, .055, -.42]] }[P], L = o.legs || D, K = o.knees || { stand: [[-.1, 0, 1], [.1, 0, 1]], walk: [[0, 0, 1], [0, 0, 1]], sit: [[-.1, 1, .3], [.1, 1, .3]], cross: [[-1, .12, .35], [1, .12, .35]], kneel: [[0, -1, .5], [0, -1, .5]] }[P] || [[0, 0, 1], [0, 0, 1]];
    [-1, 1].forEach((s, i) => { const a = new V(s * .078, hip - .015, 0), [k, c] = bend(a, v(L[i]), .374, .372, v(K[i])), mid = (p, q, t) => p.clone().lerp(q, t); g.add(limb3([a, mid(a, k, .5), mid(a, k, .88), mid(mid(a, k, .98), mid(k, c, .02), .5), mid(k, c, .12), mid(k, c, .5), c], (t) => .083 - .034 * t, pt, 44)); const f = new THREE.Group(), b = add(f, new THREE.SphereGeometry(1, 22, 16), so, 0, -.03, .042); b.scale.set(.046, .04, .1); const l = add(f, new THREE.CylinderGeometry(1, 1, .02, 28), std(0xC9CEC9, T), 0, -.064, .042); l.scale.set(.047, 1, .1); f.position.copy(c); if (P === 'kneel') { f.rotation.x = 1.45; f.position.y += .02; } else if (P === 'cross') { f.rotation.set(-.2, s * -1.25, 0); f.position.y = .066; } else if (o.toes) f.rotation.set(...o.toes[i]); g.add(f); }); }
  if (o.scale) g.scale.setScalar(o.scale); return g;
}
