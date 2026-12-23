// 순환계 — ① 심장의 박동과 혈관 ② 적혈구가 되어 혈액 순환 경로 따라가기 ③ 혈액의 구성과 맥박 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  oq: { t: ['심방', '심실', '판막'], a: 1, w: ['심방에는 어떤 혈관이 이어져 있나요? 혈액이 들어오는 곳인지 나가는 곳인지 살펴봐요', '', '판막은 혈액이 지나는 길에 있는 얇은 막이에요'] },
  vq: { t: ['혈액이 한쪽으로만 흐르게 해요', '혈액에 산소를 넣어 줘요', '심장을 더 빨리 뛰게 해요'], a: 0, w: ['', '심장을 지나는 동안 혈액의 색이 바뀌었나요?', '심실을 쥐었을 때 심방 쪽 판막이 어떻게 되었는지 떠올려 봐요'] },
  tq: { t: ['산소를 많이 저장하려고', '혈액을 천천히 흐르게 하려고', '높은 압력을 견디려고'], a: 2, w: ['산소는 혈액이 운반해요. 심실에서 나온 혈액은 어떤 힘을 받을까요?', '심실이 수축하면 혈액이 세게 밀려 나와요', ''] },
  pq: { t: ['산소가 적은 혈액', '산소가 많은 혈액', '산소가 전혀 없는 혈액'], a: 0, w: ['', '폐동맥은 허파에 가기 전인가요, 다녀온 뒤인가요?', '온몸을 돌고 온 혈액에도 산소가 조금은 남아 있어요'] },
  mq: { t: ['18회', '36회', '72회'], a: 2, w: ['18회는 15초 동안 뛴 횟수예요', '1분은 15초의 몇 배인가요?', ''] },
  xq: { t: ['혈액의 양을 늘리려고', '세포에 산소와 영양소를 빨리 보내려고', '몸을 차갑게 하려고'], a: 1, w: ['혈액의 양은 거의 그대로예요. 근육 세포가 더 필요로 하는 것은 무엇일까요?', '', '운동할 때 근육 세포가 더 필요로 하는 것은 무엇일까요?'] },
};
const O4 = () => [0, 0, 0, 0], fresh = () => ({ g: 'g1', b: 0, oq: -1, vq: -1, v: [0, 0, 0], tq: -1, u: 0, x: O4(), pq: -1, n: O4(), c: O4(), ex: 0, r: [0, 0], mq: -1, xq: -1 });
/* b: 심실을 끝까지 쥔 횟수, v: 혈관 이름, u: 적혈구의 자리(0~1), x: 주고받은 물질(산소 받기·이산화 탄소 내보내기·산소와 영양소 주기·이산화 탄소와 노폐물 받기), n: 혈관 이름표, c: 혈액 성분이 간 곳, ex: 0 쉴 때 1 운동 뒤, r: 맥박을 잰 것, 나머지: 카드 답 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, run: null, h: 0, hh: 0, pk: 0, vo: 1, ph: 0, bt: 0 }); let A = fr();
const BPM = [72, 120], cnt = (i) => BPM[i] / 4, RT = 10, HX_ = ['편안히 쉴 때', '운동한 뒤'];
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));


function gut(pts, rf, m, n = 80, k = 26) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), F = c.computeFrenetFrames(n), P = [], I = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), r = rf(i / n); for (let j = 0; j <= k; j++) { const a = j / k * 6.2832, s = Math.sin(a) * r, q = -Math.cos(a) * r; P.push(p.x + q * F.normals[i].x + s * F.binormals[i].x, p.y + q * F.normals[i].y + s * F.binormals[i].y, p.z + q * F.normals[i].z + s * F.binormals[i].z); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.c = c; return e; }
const noisy = (g, k, sd) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + k * (Math.sin(v.x * 5 + sd) * Math.cos(v.y * 6 + sd * 2) + Math.sin(v.z * 7 + sd)); p.setXYZ(i, v.x * f, v.y * f, v.z * f); } g.computeVertexNormals(); return g; };
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o }), BLU = 0x4B5FB8, RED = 0xD2323A, bl = mat(BLU, { roughness: .35 }), rd = mat(RED, { roughness: .35 }), VB = fl(0x6F80CE), VR = fl(0xDE5A58);

/* ───────── 심장(앞쪽을 잘라 안을 본 모습) ───────── */
const HT = new THREE.Group(); lab.add(HT); const ell = (cx, cy, rx, ry, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return new THREE.Vector2(cx + Math.cos(t) * rx, cy + Math.sin(t) * ry); });
/** 심방과 심실이 이어진 빈 곳의 테두리. k = 심실이 줄어든 정도 0~1, d = 안쪽으로 줄임 */
const cav = (R, k, d = 0) => { const s = 1 - k * .42, q = 1 + k * .1, P = Math.PI, a = R ? [-.98, 1.22, .62 * q - d, .52 * q - d] : [.98, 1.26, .55 * q - d, .46 * q - d], v = R ? [-.66, -.22 + k * .1, (.6 * s) - d, .8 * (1 - k * .22) - d] : [.62, -.3 + k * .1, (.44 * s) - d, .88 * (1 - k * .22) - d]; return [...ell(a[0], a[1], a[2], a[3], -P / 2 + .42, P * 1.5 - .42, 26), ...ell(v[0], v[1], v[2], v[3], P / 2 + .45, P * 2.5 - .45, 30)]; };
const OUT = (() => { const s = new THREE.Shape(); s.moveTo(-.1, 1.85); s.bezierCurveTo(-.6, 2.15, -1.75, 2.05, -1.85, 1.25); s.bezierCurveTo(-1.95, .5, -1.62, -.4, -1.15, -1.0); s.bezierCurveTo(-.7, -1.5, -.1, -1.8, .5, -1.85); s.bezierCurveTo(1.2, -1.85, 1.6, -.8, 1.72, .1); s.bezierCurveTo(1.8, .8, 1.9, 1.5, 1.5, 1.85); s.bezierCurveTo(1.0, 2.2, .3, 2.1, -.1, 1.85); return s; })();
const MUS = fl(0xB5434A), mG = [], bG = [[], []], LV_ = 8, geo = (l) => { if (!mG[l]) { const k = l / LV_, s = OUT.clone(); s.holes = [1, 0].map((R) => new THREE.Path(cav(R, k))); mG[l] = new THREE.ExtrudeGeometry(s, { depth: .7, bevelEnabled: true, bevelSize: .05, bevelThickness: .08, bevelSegments: 4, curveSegments: 26 }); [0, 1].forEach((R) => { bG[R][l] = new THREE.ExtrudeGeometry(new THREE.Shape(cav(R, k, -.02)), { depth: .3, bevelEnabled: false }); }); } return l; };
geo(0); const mus = mesh(mG[0], MUS, 0, 0, -.35), blo = [0, 1].map((R) => mesh(bG[R][0], new THREE.MeshPhysicalMaterial({ color: R ? 0x5B6BC0 : 0xDB4A4E, roughness: .3, clearcoat: .6 }), 0, 0, -.3)); { const bk = mesh(new THREE.ExtrudeGeometry(OUT, { depth: .25, bevelEnabled: true, bevelSize: .12, bevelThickness: .2, bevelSegments: 5, curveSegments: 30 }), fl(0x9C343C), 0, 0, -.62); HT.add(sh(bk), sh(mus), ...blo); blo.forEach((m) => { m.receiveShadow = true; }); }
const hk = (k) => { const l = geo(Math.round(clamp(k, 0, 1) * LV_)); if (mus.geometry !== mG[l]) { mus.geometry = mG[l]; blo.forEach((m, R) => { m.geometry = bG[R][l]; }); live = Math.max(live, .1); } };
/* 심방·심실 사이의 판막(두 장씩) */
const FLP = [-.82, .8].map((x, i) => [-1, 1].map((s) => { const g = new THREE.Group(), m = mesh(new THREE.BoxGeometry(.3, .055, .3), fl(0xF7E9D8), -s * .14, 0, 0); g.add(m); g.position.set(x + s * .28, .72 - i * .02, .2); g.s = s; HT.add(sh(g)); return g; }));
/* 심장에 이어진 혈관(장면 ①·③) */
const AT = new THREE.Group(); HT.add(AT); { const g = (p, r, m, n = 50) => AT.add(sh(gut(p, () => r, m, n))); g([[.42, .42, .2], [.3, 1.2, .2], [.05, 2.0, .15], [.1, 2.75, 0], [.6, 3.1, -.2], [1.15, 2.85, -.5]], .24, VR); g([[-.4, .5, .3], [-.28, 1.1, .55], [-.12, 1.75, .6], [.15, 2.3, .5], [.9, 2.62, .3], [1.9, 2.75, .1]], .23, VB); g([[-1.05, 1.5, 0], [-1.12, 2.1, -.05], [-1.15, 3.0, -.1]], .24, VB, 20); g([[-1.15, 1.0, -.3], [-1.75, .3, -.4], [-1.7, -.8, -.4], [-1.6, -1.7, -.4]], .22, VB); [1.45, 1.0].forEach((y) => g([[1.25, y, 0], [1.9, y + .12, -.05], [2.6, y + .22, -.1]], .15, VR, 20)); }
/* 심장 속을 흐르는 혈구 */
const HP_ = [[[-1.15, 3.0, .1], [-1.1, 2.1, .2], [-.98, 1.25, .25], [-.8, .7, .25], [-.62, -.2, .25], [-.42, .45, .4], [-.2, 1.4, .8], [.3, 2.35, .75], [1.9, 2.75, .35]], [[2.6, 1.4, .15], [1.7, 1.25, .2], [.98, 1.25, .25], [.82, .7, .25], [.62, -.3, .25], [.45, .45, .4], [.22, 1.4, .42], [.05, 2.5, .3], [1.0, 3.0, .1]]].map((p) => new THREE.CatmullRomCurve3(p.map((q) => new V3(...q))));
const RBC = lathe([[0, .035], [.05, .045], [.1, .085], [.145, .08], [.17, .03], [.17, -.03], [.145, -.08], [.1, -.085], [.05, -.045], [0, -.035]], 26), CELL = [0, 1].flatMap((k) => { const r = rnd(k * 9 + 5); return Array.from({ length: 28 }, (_, i) => { const m = mesh(RBC, mat(k ? 0xF0605E : 0x7D8CE0, { roughness: .35 })); m.scale.setScalar(.62); m.k = k; m.p = i % 4; m.j = [r() - .5, r() - .5, r() - .3]; m.rotation.set(r() * 6, r() * 6, 0); HT.add(sh(m)); return m; }); });
function flow(dh) { if (!dh) return; CELL.forEach((m) => { if (dh > 0 && m.p >= 2) m.p += dh; if (dh < 0 && m.p < 2) m.p = Math.min(2, m.p - dh); if (m.p >= 3.999) m.p -= 4; }); live = Math.max(live, .1); }
function setCells(k) { CELL.forEach((m) => { const v = HP_[m.k].getPoint(clamp(m.p / 4, 0, 1)), a = Math.abs(m.p - 2), b = Math.abs(m.p - 1), w = a < .5 ? [.62 * (1 - k * .4), .9 * (1 - k * .2)] : b < .4 ? [.7, .5] : [.2, .12]; if (!m.k && a < .5) w[0] *= 1; m.position.set(v.x + m.j[0] * w[0], v.y + m.j[1] * w[1], v.z + m.j[2] * .15); }); }
/* 쥐는 손잡이와 초시계 */
const GRP_ = new THREE.Group(); { const y = yel(); GRP_.add(mesh(new THREE.TorusGeometry(.2, .06, 14, 40), y)); [0, 1].forEach((i) => { const c = mesh(new THREE.ConeGeometry(.13, .2, 20), y, 0, .42 + i * .22); GRP_.add(c); }); sh(GRP_); HT.add(GRP_); }

/* ───────── ① 혈관 견주기(왼쪽부터 정맥·동맥·모세혈관) ───────── */
const T1 = new THREE.Group(); lab.add(T1); const VX = () => (tall() ? [-2.15, 0, 2.15] : [-3, 0, 3]), tubeC = (ro, ri, h, m, mi) => { const o = new THREE.Group(), a = .95, f = (r, e) => new THREE.LatheGeometry([new THREE.Vector2(r, 0), new THREE.Vector2(r, h)], 48, a, 6.2832 - a * 2); const cap = (y) => { const s = new THREE.RingGeometry(ri, ro, 48, 1, -Math.PI / 2 + a, 6.2832 - a * 2), e = mesh(s, m, 0, y, 0); e.rotation.x = -Math.PI / 2; return e; }; o.add(mesh(f(ro), m), mesh(f(ri), mi), cap(h), cap(0)); [-1, 1].forEach((s) => { const e = mesh(new THREE.PlaneGeometry(ro - ri, h), m, Math.sin(a) * s * (ro + ri) / 2, h / 2, Math.cos(a) * (ro + ri) / 2); e.rotation.y = -Math.PI / 2 + s * a + (s > 0 ? 0 : Math.PI); o.add(e); }); return sh(o); };
const VE = [0, 1, 2].map((i) => { const g = i === 0 ? tubeC(.72, .62, 2.6, fl(0x8C97CF), fl(0xAEB6E2)) : i === 1 ? tubeC(.78, .46, 2.6, fl(0xD9605C), fl(0xEE9A90)) : tubeC(.3, .27, 2.6, fl(0xE59A9A), fl(0xF0BDB8)), r = rnd(i * 4 + 3); for (let j = 0; j < (i === 2 ? 7 : 22); j++) { const c = mesh(RBC, i ? rd : bl), w = i === 0 ? .42 : i === 1 ? .28 : 0; c.position.set((r() - .5) * 2 * w, .2 + (i === 2 ? j * .36 : r() * 2.2), (r() - .5) * w); c.rotation.set(r() * 6, 0, i === 2 ? 1.57 : r() * 6); c.scale.setScalar(i === 2 ? 1.1 : .8); g.add(sh(c)); } if (!i) [-1, 1].forEach((s) => { const e = mesh(new THREE.SphereGeometry(.42, 24, 16, 0, 6.2832, 1.75, 1.1), fl(0xF4E3D2), s * .32, 1.62, .05); e.rotation.z = s * -.35; g.add(sh(e)); }); if (i === 2) for (let j = 0; j < 6; j++) { const n = mesh(new THREE.SphereGeometry(.07, 14, 10), mat(0x8C5AA0), (j % 2 ? 1 : -1) * .27, .25 + j * .42, .02); n.scale.x = .5; g.add(n); } T1.add(g); return g; });

/* ───────── ② 혈액이 도는 길 ───────── */
const T2 = new THREE.Group(); lab.add(T2); const LP = [[-.42, 2.15, .4], [-.3, 2.9, .5], [-.2, 3.8, .5], [-.6, 4.45, .35], [-1.7, 4.75, .25], [-2.3, 5.2, .2], [-1.6, 5.55, .3], [0, 5.6, .35], [1.6, 5.55, .3], [2.3, 5.2, .2], [1.95, 4.65, .3], [1.6, 4, .35], [1.25, 3.3, .35], [.62, 3.12, .4], [.5, 2.7, .4], [.4, 2.1, .4], [.3, 2.7, .3], [.12, 3.6, .1], [.35, 4.2, -.2], [1.7, 4.35, -.4], [2.85, 3.8, -.3], [3.1, 2.1, 0], [2.95, .4, 0], [2.4, -.3, .1], [1.5, -.5, .3], [0, -.5, .35], [-1.5, -.5, .3], [-2.4, -.3, .1], [-2.95, .4, 0], [-3.1, 2.1, 0], [-2.85, 3.45, 0], [-1.8, 3.9, .1], [-.95, 3.75, .25], [-.62, 3.08, .4]], NP = 330, LC_ = new THREE.CatmullRomCurve3(LP.map((q) => new V3(...q)), false, 'centripetal'), PT = Array.from({ length: NP + 1 }, (_, i) => LC_.getPoint(i / NP)), iU = (k) => k / (LP.length - 1), uP = (u) => { const x = clamp(u, 0, 1) * NP, i = Math.min(NP - 1, Math.floor(x)); return PT[i].clone().lerp(PT[i + 1], x - i); };
const U = [iU(7), iU(13), iU(25), 1], ST = [['우심실', 1], ['폐동맥', 6], ['허파의 모세혈관', 8.4], ['폐정맥', 12.4], ['좌심방', 14], ['좌심실', 16], ['대동맥', 24], ['온몸의 모세혈관', 26.4], ['대정맥', 32.3], ['우심방', 99]], seg = (u = S.u) => ST.findIndex((s) => u <= iU(s[1]) + 1e-6);
{ const g = (i, j, r, m) => { const p = []; for (let k = 0; k <= 26; k++) { const v = uP(iU(i + (j - i) * k / 26)); p.push([v.x, v.y, v.z]); } T2.add(sh(gut(p, () => r, m, 90, 22))); }; g(1.3, 6.1, .15, VB); g(7.9, 12.6, .15, VR); g(16.6, 24.1, .16, VR); g(25.9, 32.8, .16, VB); [[5.55, 1], [-.5, -1]].forEach(([y, up]) => { for (let k = 0; k < 6; k++) { const o = (k - 2.5) * .2, c = (s) => [0, 1, 2, 3, 4, 5].map((t) => { const x = s * 1.62 * (1 - t / 5), f = 1 - (x / 1.62) ** 2; return [x, y + o * f * 1.25 + .05 * Math.sin(t * 2 + k), .28 + (k % 2) * .12]; }); T2.add(sh(gut(c(-1), () => .045, VB, 30, 10)), sh(gut(c(1), () => .045, VR, 30, 10))); } }); }
{ [-1, 1].forEach((s) => { const m = mesh(noisy(new THREE.SphereGeometry(1, 44, 32), .05, s + 2), fl(0xF0A8A6, { transparent: true, opacity: .62, depthWrite: false }), s * 1.12, 5.85, -.25); m.scale.set(1.02, .95, .3); m.rotation.z = s * .25; T2.add(sh(m)); }); const tr = gut([[0, 7.0, -.35], [0, 6.5, -.35], [0, 6.2, -.35]], () => .13, fl(0xF3E1D6), 20); T2.add(sh(tr)); }
const TC = Array.from({ length: 9 }, (_, i) => { const g = new THREE.Group(), b = rbox(.78, .3, .62, .2, fl(0xF2C3A0)); b.rotation.x = Math.PI / 2; g.add(b, mesh(new THREE.SphereGeometry(.12, 20, 14), mat(0x8C5AA0), .05, 0, .3)); g.position.set((i % 5 - 2 + (i > 4 ? .5 : 0)) * .84, i > 4 ? -2.05 : -1.4, 0); T2.add(sh(g)); return g; });
const ME = new THREE.Group(); { const m = mesh(RBC, mat(BLU, { roughness: .35 })); m.scale.setScalar(1.35); m.rotation.x = 1.2; ME.m = m; ME.y = mesh(new THREE.TorusGeometry(.33, .035, 12, 50), yel()); ME.add(sh(m), ME.y); T2.add(ME); }
const RO = mat(0xE04436, { roughness: .35 }), CK = mat(0x3C4245, { roughness: .4 }), OG = mat(0xE8703A, { roughness: .4 }), GN = mat(0x9AA83A, { roughness: .4 }), bal = (m, x, y, r = .13) => mesh(new THREE.SphereGeometry(r, 22, 16), m, x, y);
const GAS = [0, 1, 2, 3].map((k) => { const g = new THREE.Group(); if (k % 2 === 0) g.add(bal(RO, -.1, k ? .1 : 0), bal(RO, .1, k ? .1 : 0)); else g.add(bal(CK, 0, k > 1 ? .1 : 0, .12), bal(RO, -.19, k > 1 ? .1 : 0, .11), bal(RO, .19, k > 1 ? .1 : 0, .11)); if (k === 2) { const h = mesh(new THREE.CylinderGeometry(.13, .13, .1, 6), OG, 0, -.15); h.rotation.x = 1.57; g.add(h); } if (k === 3) g.add(bal(GN, 0, -.14, .1)); g.y = mesh(new THREE.TorusGeometry(.38, .03, 10, 50), yel()); g.add(g.y); T2.add(sh(g)); return g; });

/* ───────── ③ 혈액의 구성 ───────── */
const T3 = new THREE.Group(); lab.add(T3); const KX = () => (tall() ? .74 : 1), BV = new THREE.Group(); T3.add(BV); { const h = 9.6, a = 1.0, m = fl(0xDB6A64), i_ = fl(0xF2B3A8), f = (r, mm) => { const e = mesh(new THREE.LatheGeometry([new THREE.Vector2(r, -h / 2), new THREE.Vector2(r, h / 2)], 48, a, 6.2832 - a * 2), mm); e.rotation.z = Math.PI / 2; e.rotation.order = 'XYZ'; return e; }; BV.add(f(1.25, m), f(1.12, i_)); [-1, 1].forEach((s) => { const e = mesh(new THREE.BoxGeometry(h, .13, .05), m, 0, Math.sin(a) * s * 1.185, Math.cos(a) * 1.185); e.rotation.x = -s * .6; BV.add(e); }); sh(BV); const r = rnd(8); for (let j = 0; j < 46; j++) { const c = mesh(RBC, rd, (r() - .5) * 9, (r() - .5) * 1.5, -.5 + r() * .5); c.rotation.set(r() * 6, r() * 6, 0); c.scale.setScalar(.95); BV.add(sh(c)); } }
const GERM = new THREE.Group(); { const m = mat(0x5E9E48, { roughness: .5 }); for (let i = 0; i < 3; i++) { const c = mesh(new THREE.CapsuleGeometry(.09, .22, 8, 16), m, (i - 1) * .3, (i % 2) * .22 - .1, 0); c.rotation.z = i * 1.1; GERM.add(c); } T3.add(sh(GERM)); }
const WND = new THREE.Group(); { WND.add(mesh(new THREE.SphereGeometry(.3, 24, 16), mat(0x8E1D22))); WND.children[0].scale.set(1.25, .4, .7); for (let i = 0; i < 4; i++) WND.add(mesh(RBC, rd, -.35 + i * .24, .3 + (i % 2) * .2, .1)); const cl = new THREE.Group(); for (let i = 0; i < 16; i++) { const e = mesh(new THREE.IcosahedronGeometry(.1, 0), mat(0xEAC66B), (i % 6 - 2.5) * .15, .02 + (i % 3) * .06, .1 + (i % 2) * .15); e.rotation.set(i, i, 0); cl.add(e); } WND.add(cl); WND.cl = cl; T3.add(sh(WND)); }
const NC = [0, 1].map(() => { const g = new THREE.Group(), m = fl(0xC9C2BC), b = rbox(1.5, .4, .8, .3, m); b.rotation.x = Math.PI / 2; g.m = m; g.add(b, mesh(new THREE.SphereGeometry(.17, 20, 14), mat(0x8C5AA0), .1, 0, .38)); T3.add(sh(g)); return g; });
const BC = [0, 1, 2, 3].map((k) => { const g = new THREE.Group(); if (k === 0) { const m = mesh(RBC, rd); m.scale.setScalar(2.2); m.rotation.x = 1.1; g.add(m); } else if (k === 1) { g.add(mesh(noisy(new THREE.SphereGeometry(.42, 36, 26), .1, 3), fl(0xF4F1EA))); [[-.12, .08], [.12, .1], [.02, -.13]].forEach(([x, y]) => g.add(mesh(new THREE.SphereGeometry(.14, 18, 14), mat(0x7A4FA0), x, y, .32))); } else if (k === 2) for (let i = 0; i < 6; i++) { const e = mesh(new THREE.IcosahedronGeometry(.12, 0), mat(0xEAC66B), Math.cos(i * 1.05) * .24, Math.sin(i * 1.05) * .22, (i % 2) * .1); e.rotation.set(i, i * 2, 0); g.add(e); } else { const e = mesh(new THREE.SphereGeometry(.42, 30, 22), new THREE.MeshPhysicalMaterial({ color: 0xF1DB9A, transparent: true, opacity: .5, roughness: .15, depthWrite: false })); e.renderOrder = 7; const h = mesh(new THREE.CylinderGeometry(.11, .11, .08, 6), OG, -.12, .08); h.rotation.x = 1.57; g.add(e, h, bal(GN, .13, -.1, .08), bal(OG, .1, .16, .06)); } g.y = mesh(new THREE.TorusGeometry(.56, .035, 12, 54), yel()); g.add(g.y); T3.add(sh(g)); return g; });
const WT = new THREE.Group(); { const f = mesh(new THREE.CylinderGeometry(.46, .46, .12, 48), mat(0xFFFFFF)); f.rotation.x = Math.PI / 2; WT.add(f, mesh(new THREE.TorusGeometry(.48, .06, 16, 60), yel()), mesh(new THREE.BoxGeometry(.16, .16, .1), yel(), 0, .6)); for (let i = 0; i < 12; i++) { const t = mesh(new THREE.BoxGeometry(.025, .07, .02), mat(0x54655D), Math.sin(i * .5236) * .37, Math.cos(i * .5236) * .37, .07); t.rotation.z = -i * .5236; WT.add(t); } const n = new THREE.Group(); n.add(mesh(new THREE.BoxGeometry(.035, .34, .03), mat(0xC2504A), 0, .15, .09)); WT.n = n; WT.add(n); lab.add(sh(WT)); }

/* ───────── 상태 ───────── */
const full = (a) => a.every(Boolean), vesS = () => S.g === 'g1' && S.vq === 0 && S.tq !== 2, gas = () => (Math.abs(S.u - U[0]) < 1e-4 ? [0, 1] : Math.abs(S.u - U[2]) < 1e-4 ? [2, 3] : []).filter((k) => !S.x[k]), gate = () => (!(S.x[0] && S.x[1]) ? U[0] : S.u < U[1] - 1e-5 ? U[1] : !(S.x[2] && S.x[3]) ? U[2] : 1), nmS = () => S.g === 'g2' && S.pq === 0 && !full(S.n), blS = () => S.g === 'g3' && !full(S.c), plS = () => S.g === 'g3' && full(S.c);
const Q = () => (A.run ? null : S.g === 'g1' ? (S.b < 2 || (A.h > .05 && S.oq !== 1) ? null : S.oq !== 1 ? ['oq', 'oq'] : S.vq !== 0 ? ['vq', 'vq'] : full(S.v) && S.tq !== 2 ? ['tq', 'tq'] : null) : S.g === 'g2' ? (S.u >= 1 && S.pq !== 0 ? ['pq', 'pq'] : null) : plS() ? (S.r[0] && S.mq !== 2 ? ['mq', 'mq'] : S.r[1] && S.mq === 2 && S.xq !== 1 ? ['xq', 'xq'] : null) : null), done = { g1: () => S.tq === 2, g2: () => full(S.n), g3: () => S.xq === 1 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const HC = () => (S.g === 'g2' ? [0, 2.28, .62] : S.g === 'g3' ? [tall() ? .5 : -.4, 2.1, 1] : [0, 1.9, 1]), hL = (x, y, z = .4) => { const [a, b, s] = HC(); return at(a + x * s, b + y * s, z * s); }, hdL = (h = A.h) => [.05, -2.35 + h * .95], hdP = (h = A.h) => hL(...hdL(h));
const VY = () => (tall() ? 1.1 : .9), fsG = (i) => ({ x: at(VX()[i], 0).x, y: at(0, VY(), .6).y + 58, w: tall() ? 190 : 230, h: 52 }), fcG = (i) => ({ ...fsG(i), y: W.H - (tall() ? 80 : 44) }), VN = ['동맥', '모세혈관', '정맥'], VA = [2, 0, 1];
const meP = () => { const p = uP(S.u); return at(p.x, p.y, p.z + .3); }, GH = [[1.15, 6.25, .5], [-.75, 5.5, .8], [.75, -.55, .8], [-1.0, -1.45, .6]], gP = (k) => at(...GH[k]), gT = (k) => (k === 0 || k === 3 ? meP() : k === 1 ? at(-1.15, 6.2, .5) : at(.85, -1.45, .5));
const NQ = [[-2.95, 4.62], [2.95, 4.75], [3.55, 1.6], [-3.55, 1.6]], NN = ['대정맥', '폐동맥', '대동맥', '폐정맥'], NA = [1, 3, 2, 0], nsG = (i) => { const p = at(...NQ[i], .2), w = tall() ? 118 : 128; return { x: clamp(p.x, w / 2 + 6, W.W - w / 2 - 6), y: p.y, w, h: 44 }; }, ncG = (i) => (tall() ? { x: W.W / 2 + (i - 1.5) * 180, y: W.H - 60, w: 166, h: 54 } : { x: W.W - 118, y: W.H * .36 + i * 72, w: 180, h: 54 });
const cH = (k) => [(k - 1.5) * (tall() ? 1.75 : 2.3), -1.5, .6], cP = (k) => at(...cH(k)), spL = (k) => [[-3.2, .2, .4], [-1.0, 2.35, .55], [1.35, 3.5, .5], [3.1, .2, .4]].map(([x, y, z]) => [x * KX(), y, z])[k], spP = (k) => at(...spL(k)), wtH = () => (tall() ? [-2.6, .5, .9] : [2.9, 1.1, .9]), wtP = () => at(...wtH());
const slG = () => (tall() ? { x0: 230, x1: 540, y: W.H - 80 } : { x0: W.W * .4, x1: W.W * .6, y: W.H - 62 }), slP = (i = S.ex) => { const s = slG(); return { x: i ? s.x1 : s.x0, y: s.y }; };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4, r = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - r, h: h - t - b - tp }, { snap, pitch: p }), q = Q(), qb = q ? (T ? 340 : 145) : 10;
  if (vesS()) return F({ x: 0, y: 2.1, z: 0, w: T ? 6.6 : 9.4, h: 3.4 }, q ? qb : T ? 330 : 175, .18, T ? 60 : 50);
  if (S.g === 'g1') return F({ x: .3, y: 2.2, z: 0, w: T ? 5.6 : 7, h: q ? 5.2 : 6.2 }, qb, .06, T ? 70 : 8);
  if (S.g === 'g2') return F({ x: 0, y: 2.12, z: 0, w: T ? 8.2 : 9.4, h: 9.8 }, q ? qb : T ? (nmS() ? 110 : 150) : 6, .05, T ? 40 : 6);
  if (blS()) return F({ x: 0, y: .95, z: 0, w: T ? 7.6 : 10.4, h: 7.5 }, T ? 60 : 10, .16, T ? 60 : 10);
  F({ x: 0, y: 2.3, z: 0, w: T ? 6.8 : 9, h: q ? 5.4 : 6 }, q ? qb : T ? 330 : 100, .06, T ? 60 : 8);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const goH = (t) => () => H(meP, () => { const p = uP(Math.min(gate(), S.u + .06)); return at(p.x, p.y, p.z + .3); }, t), gaH = (a, t) => () => { const k = !S.x[a] ? a : a + 1; return H(() => gP(k), () => gT(k), t[k - a]); }, bcH = (k, t) => () => look(() => cP(k), t);
const plH = () => (A.run ? look(() => hL(0, 0), '박동 수를 세는 동안 기다려요') : H(wtP, () => hL(0, 0), '초시계를 심장으로 끌어요'));
const MISSIONS = [
  { id: 'pump', tab: 'g1', label: '심장박동', text: '심장의 심실을 쥐었다 놓아 보세요. 손잡이를 위로 끌면 심실이 수축해요 (2번)', ok: () => S.b >= 2, hint: () => H(() => hdP(), () => hdP(1), '손잡이를 위로 끝까지 끌었다가 놓아요') },
  { id: 'outQ', tab: 'g1', label: '심실', text: '심장에서 혈액을 밖으로 내보내는 곳은 어디인가요? 카드를 끌어 놓아 보세요', ok: () => S.oq === 1, hint: () => look(() => hL(0, .6), '쥐었을 때 혈액이 어디에서 나갔는지 떠올려 봐요') },
  { id: 'valvQ', tab: 'g1', label: '판막', text: '심방과 심실 사이, 심실과 동맥 사이에는 판막이 있어요. 판막은 어떤 일을 할까요?', ok: () => S.vq === 0, hint: () => look(() => hL(0, .72), '심실을 쥐었을 때 혈액이 심방으로 되돌아갔나요?') },
  { id: 'vess', tab: 'g1', label: '혈관이름', text: '심장과 이어진 혈관 세 가지를 잘라 보았어요. 알맞은 이름 카드를 놓아 보세요', ok: () => full(S.v), hint: () => look(() => fsG(Math.max(0, S.v.indexOf(0))), '혈액이 어디에서 어디로 흐르는지 읽어 봐요') },
  { id: 'artQ', tab: 'g1', label: '동맥벽', text: '동맥은 정맥보다 벽이 두껍고 탄력이 커요. 왜 그럴까요?', ok: () => S.tq === 2, hint: () => look(() => at(VX()[1], 2.2), '동맥에는 심실이 수축하며 밀어낸 혈액이 흘러요') },
  { id: 'toLun', tab: 'g2', label: '허파로', text: '나는 우심실에 있는 적혈구예요. 끌어서 허파의 모세혈관까지 가 보세요', ok: () => S.u >= U[0] - 1e-4, hint: goH('적혈구를 혈관을 따라 끌어요') },
  { id: 'gasL', tab: 'g2', label: '산소받기', text: '허파예요. 산소는 받고, 이산화 탄소는 허파로 내보내 보세요', ok: () => !!(S.x[0] && S.x[1]), hint: gaH(0, ['산소를 적혈구로 끌어요', '이산화 탄소를 허파 쪽으로 끌어요']) },
  { id: 'toLA', tab: 'g2', label: '좌심방으로', text: '산소를 받았어요. 심장의 좌심방까지 돌아가 보세요', ok: () => S.u >= U[1] - 1e-4, hint: goH('적혈구를 혈관을 따라 끌어요') },
  { id: 'toBod', tab: 'g2', label: '온몸으로', text: '좌심실을 지나 온몸의 모세혈관까지 가 보세요', ok: () => S.u >= U[2] - 1e-4, hint: goH('적혈구를 좌심실 쪽으로 끌어요') },
  { id: 'gasB', tab: 'g2', label: '물질교환', text: '온몸의 세포예요. 산소와 영양소를 주고, 이산화 탄소와 노폐물을 받아 보세요', ok: () => !!(S.x[2] && S.x[3]), hint: gaH(2, ['산소와 영양소를 세포로 끌어요', '이산화 탄소와 노폐물을 혈액으로 끌어요']) },
  { id: 'toRA', tab: 'g2', label: '우심방으로', text: '심장의 우심방까지 돌아가 한 바퀴를 마쳐 보세요', ok: () => S.u >= 1, hint: goH('적혈구를 혈관을 따라 끌어요') },
  { id: 'paQ', tab: 'g2', label: '폐동맥', text: '폐동맥에는 어떤 혈액이 흐를까요? 카드를 끌어 놓아 보세요', ok: () => S.pq === 0, hint: () => look(() => at(...NQ[0]), '이 혈관을 지난 다음에 어디로 갔나요?') },
  { id: 'name', tab: 'g2', label: '혈관이름표', text: '혈관 이름표가 떨어졌어요. 알맞은 혈관에 이름을 붙여 보세요', ok: () => full(S.n), hint: () => look(() => nsG(Math.max(0, S.n.indexOf(0))), '심장에서 나가는 혈관인지, 심장으로 들어가는 혈관인지 살펴봐요') },
  { id: 'rbc', tab: 'g3', label: '적혈구', text: '적혈구에는 산소와 결합하는 붉은 색소가 있어요. 적혈구를 필요한 곳으로 끌어 보세요', ok: () => !!S.c[0], hint: bcH(0, '산소와 관계있는 곳을 찾아봐요') },
  { id: 'wbc', tab: 'g3', label: '백혈구', text: '백혈구는 모양을 바꾸며 움직이고 작은 것을 잡아먹어요. 백혈구가 필요한 곳은 어디일까요?', ok: () => !!S.c[1], hint: bcH(1, '우리 몸을 지켜야 하는 곳을 찾아봐요') },
  { id: 'plt', tab: 'g3', label: '혈소판', text: '혈소판은 모이면 서로 엉겨 붙어요. 혈소판이 필요한 곳은 어디일까요?', ok: () => !!S.c[2], hint: bcH(2, '막아야 하는 곳을 찾아봐요') },
  { id: 'pla', tab: 'g3', label: '혈장', text: '혈장은 여러 물질이 녹아 있는 액체예요. 혈장이 필요한 곳은 어디일까요?', ok: () => !!S.c[3], hint: bcH(3, '혈장 속에 녹아 있는 것을 살펴봐요') },
  { id: 'rest', tab: 'g3', label: '쉴때맥박', text: '심장이 뛸 때마다 손목에서 맥박이 느껴져요. 초시계를 심장에 대어 15초 동안 세어 보세요', ok: () => !!S.r[0], hint: plH },
  { id: 'minQ', tab: 'g3', label: '1분맥박', text: '15초 동안 18회 뛰었어요. 1분 동안에는 몇 회 뛸까요?', ok: () => S.mq === 2, hint: () => look(() => hL(0, 0), '1분은 60초예요') },
  { id: 'exer', tab: 'g3', label: '운동뒤맥박', text: '손잡이를 운동한 뒤로 옮기고, 다시 15초 동안 세어 보세요', ok: () => !!S.r[1], hint: () => (S.ex ? plH() : H(() => slP(), () => slP(1), '손잡이를 오른쪽으로 끌어요')) },
  { id: 'exQ', tab: 'g3', label: '빨라진까닭', text: '운동한 뒤 심장이 더 빨리 뛰는 까닭은 무엇일까요?', ok: () => S.xq === 1, hint: () => look(() => hL(0, 0), '혈액은 온몸의 세포에 무엇을 가져다주나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 심장과 혈관', name: '심장과 혈관 알아보기' }, { id: 'g2', tab: '2 순환 경로', name: '혈액이 도는 길 따라가기' }, { id: 'g3', tab: '3 혈액과 맥박', name: '혈액이 하는 일과 맥박 알아보기' }];
const shell = new StageShell({
  unit: '22-2-6-1-03', title: '순환계', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ beats: S.b, at: ST[seg()][0], restPulse: S.r[0] ? BPM[0] : '', exercisePulse: S.r[1] ? BPM[1] : '' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, beats: S.b, vessels: S.v.filter(Boolean).length, cellAt: ST[seg()][0], exchanged: S.x.filter(Boolean).length, names: S.n.filter(Boolean).length, blood: S.c.filter(Boolean).length, state: HX_[S.ex], measuring: !!A.run, pulseRest: S.r[0] ? cnt(0) : null, pulseExercise: S.r[1] ? cnt(1) : null });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); lab.home(); A = fr(); GAS.forEach((g) => { g.p = null; }); BC.forEach((g) => { g.p = null; }); WT.p = null; ME.p = null; frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '<b>심방</b>은 혈액을 받아들이고 <b>심실</b>은 내보내요. 혈액은 <b>동맥 → 모세혈관 → 정맥</b>으로 흘러요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '<b>허파순환</b>에서는 허파에서 산소를 받고, <b>온몸순환</b>에서는 온몸의 세포에 산소와 영양소를 줘요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '혈액은 <b>혈장</b>과 <b>혈구</b>(적혈구·백혈구·혈소판)로 이루어져요. 운동하면 심장이 빨리 뛰어 물질을 빨리 날라요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
const wP_ = () => (tall() ? { x: W.W / 2, y: qS().y - 60 } : { x: qS().x, y: qS().y - 66 });
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(wP_(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); if (q === 'pq') hi({ x: W.W / 2, y: W.top + 90 }, '심장에서 나가는 혈관이라 동맥이지만, 산소가 적은 혈액이 흘러요', 4200); }
const VF = ['심장으로 <b>들어가는</b> 혈액이 흘러요', '심장에서 <b>나가는</b> 혈액이 흘러요', '동맥과 정맥을 이어요'], VT = ['벽이 얇고 판막이 있어요', '벽이 두껍고 탄력이 커요', '벽이 세포 한 층이라 물질을 주고받기 쉬워요'], VW = ['이 혈관의 혈액은 심장으로 들어가요', '이 혈관의 혈액은 심장에서 나가요', '이 혈관은 매우 가늘어 적혈구가 한 줄로 지나가요'];
function putV(c, i) { if (S.v[i]) return; if (VA[i] !== c) { wrong(); hi({ x: fsG(i).x, y: fsG(i).y - 62 }, VW[i], 3200); return; } S.v[i] = 1; if (full(S.v)) sound.chime(); else sound.ding(); shell.clearBubbles(); }
const NW = ['우심실에서 허파로 가는 혈관이에요', '허파에서 좌심방으로 오는 혈관이에요', '좌심실에서 온몸으로 가는 혈관이에요', '온몸에서 우심방으로 오는 혈관이에요'];
function putN(c, i) { if (S.n[i]) return; if (NA[i] !== c) { wrong(); hi({ x: nsG(i).x, y: nsG(i).y - 56 }, NW[i], 3200); return; } S.n[i] = 1; if (full(S.n)) sound.chime(); else sound.ding(); shell.clearBubbles(); }
function useG(k) { S.x[k] = 1; live = 1; if (gas().length) sound.ding(); else { sound.chime(); hi({ x: meP().x, y: meP().y + (k < 2 ? 80 : -70) }, k < 2 ? '산소가 많은 혈액이 되었어요' : '산소가 적은 혈액이 되었어요', 3000); } }
const SW = ['산소가 모자란 세포예요', '몸에 들어온 세균이 있어요', '상처에서 혈액이 새고 있어요', '영양소가 모자란 세포예요'], CF = ['적혈구가 산소를 날라다 주었어요', '백혈구가 세균을 잡아먹었어요', '혈소판이 혈액을 굳혀 출혈을 막았어요', '혈장이 영양소를 가져다주고 노폐물을 실어 가요'];
function useB(k, s) { if (S.c[k]) return; const p = spP(s); if (k !== s) { wrong(); hi({ x: p.x, y: p.y - 80 }, `${SW[s]}. ${['적혈구는 산소를 날라요', '백혈구는 무엇을 잡아먹을까요?', '혈소판은 서로 엉겨 붙어요', '혈장에 녹아 있는 것을 살펴봐요'][k]}`, 3200); return; } S.c[k] = 1; live = 1.2; hi({ x: p.x, y: p.y - 80 }, CF[k], 3000); if (full(S.c)) sound.chime(); else sound.ding(); }
function meas() { A.run = { t: 0 }; A.bt = 0; shell.clearBubbles(); sound.tap(); push(); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < Math.max(28, L * r) ? { n, x: p.x, y: p.y } : null); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (A.run) return null;
  if (vesS()) return o(VN.map((_, i) => !S.v[VA.indexOf(i)] && bx('m' + i, fcG(i)))); if (S.g === 'g1') return nr('h0', hdP(), .6);
  if (S.g === 'g2') return nmS() ? o(NN.map((_, i) => !S.n[NA.indexOf(i)] && bx('l' + i, ncG(i)))) : o([...gas().map((k) => nr('x' + k, gP(k), .45)), S.u < 1 && nr('f0', meP(), .42)]);
  if (blS()) return o([0, 1, 2, 3].map((k) => !S.c[k] && nr('b' + k, cP(k), .65))); const s = slG(); if (S.mq === 2 && x > s.x0 - 50 && x < s.x1 + 50 && Math.abs(y - s.y) < 34) return { n: 'e0', x: slP().x, y: s.y }; return nr('w0', wtP(), .7);
}
function grab(d) { live = .3; if (d.n === 'f0' && gas().length) hi({ x: meP().x, y: meP().y + 70 }, '먼저 이곳에서 물질을 주고받아요', 2200); }
function move(d) {
  live = .3; if (d.n === 'h0') { const a = hdP(0).y, b = hdP(1).y, h = clamp((d.y - a) / (b - a), 0, 1); A.h = h; if (h > .94 && !A.pk) { A.pk = 1; S.b++; sound.tap(); push(); } if (h < .15) A.pk = 0; }
  else if (d.n === 'e0') { const v = d.x > (slP(0).x + slP(1).x) / 2 ? 1 : 0; if (v !== S.ex) { S.ex = v; sound.tap(); } }
  else if (d.n === 'f0' && !gas().length) { const g = gate(), x0 = S.u, o = (u) => { const p = uP(u), q = at(p.x, p.y, p.z + .3); return Math.hypot(q.x - d.x, q.y - d.y); }; let b = o(x0), u = x0; for (let v = x0; v <= Math.min(g, x0 + .035); v += .002) { const e = o(v); if (e < b - .3) { b = e; u = v; } } if (g - u < .004) u = g; if (u !== x0) { const s0 = seg(x0); S.u = u; if (seg(u) !== s0) sound.tap(); if (u === g) { sound.ding(); push(); } } }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''); live = .5; if (n === 'h0' || n === 'e0' || n === 'f0') { A.pk = 0; if (still && n === 'h0') hi({ x: hdP().x, y: hdP().y - 60 }, '손잡이를 위로 끝까지 끌었다가 놓아요', 2200); if (still && n === 'f0' && !gas().length) hi({ x: meP().x, y: meP().y - 50 }, '적혈구를 혈관을 따라 끌어요', 2000); talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'm') { const k = [0, 1, 2].find((j) => { const b = fsG(j); return Math.abs(d.x - b.x) < b.w * .55 && d.y < b.y + 46 && d.y > W.top; }); if (k !== undefined) putV(i, k); else hi({ x: W.W / 2, y: fsG(0).y - 62 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'l') { let k = -1, b = 110; NQ.forEach((_, j) => { const q = nsG(j), e = Math.hypot(d.x - q.x, d.y - q.y); if (e < b) { b = e; k = j; } }); if (k >= 0) putN(i, k); else hi({ x: d.x, y: d.y - 60 }, '이름표를 혈관 옆 점선 칸에 놓아요', 2000); }
  else if (n[0] === 'x') { const p = gT(i); if (Math.hypot(d.x - p.x, d.y - p.y) < lab.u * 1.1) useG(i); else hi({ x: d.x, y: d.y - 50 }, ['적혈구로 끌어 봐요', '허파 쪽으로 끌어 봐요', '아래의 세포로 끌어 봐요', '혈액 쪽으로 끌어 봐요'][i], 2000); }
  else if (n[0] === 'b') { let k = -1, b = lab.u * 1.25; [0, 1, 2, 3].forEach((j) => { const q = spP(j), e = Math.hypot(d.x - q.x, d.y - q.y); if (e < b && !S.c[j]) { b = e; k = j; } }); if (k >= 0) useB(i, k); else hi({ x: d.x, y: d.y - 60 }, '이름표가 있는 네 곳 가운데 한 곳으로 끌어 봐요', 2200); }
  else if (n[0] === 'w') { const p = hL(0, 0); if (Math.hypot(d.x - p.x, d.y - p.y) < lab.u * 2.1 && !still) meas(); else hi({ x: d.x, y: d.y - 70 }, '초시계를 심장으로 끌어요', 2000); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); } else if (A.run) return;
  else if (vesS()) { const i = S.v.indexOf(0); if (i >= 0) putV(VA[i], i); } else if (S.g === 'g1') { A.au = 1; }
  else if (S.g === 'g2') { if (nmS()) { const i = S.n.indexOf(0); putN(NA[i], i); } else if (gas().length) useG(gas()[0]); else if (S.u < 1) S.u = gate(); }
  else if (blS()) { const k = S.c.indexOf(0); useB(k, k); } else { if (S.mq === 2 && !S.r[1]) S.ex = 1; meas(); }
  live = .5; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r) => `<table style="border-collapse:collapse;font-size:16px;font-weight:600">${r}</table>`;
function heart(dt, h) { const dh = h - A.hh; A.hh = h; flow(dh); hk(h); setCells(h); const op = h > .06 && dh >= 0 ? 0 : 1; if (dh || Math.abs(A.vo - op) > .01) { A.vo = damp(A.vo, op, 16, dt); live = Math.max(live, .05); } FLP.flat().forEach((g) => { g.rotation.z = g.s * (.12 + A.vo * 1.15); }); }
function sHeart(V_, d, dt, idle) {
  const q = Q(), T = tall(), H_ = d && d.n === 'h0'; if (A.au) { A.h = Math.min(1, A.h + dt * 3); if (A.h >= 1) { A.au = 0; S.b++; sound.tap(); push(); } } else if (!H_ && A.h > 0) { A.h = Math.max(0, A.h - dt * 2.2); live = Math.max(live, .1); if (A.h === 0) push(); }
  heart(dt, A.h); const [x, y] = hdL(); GRP_.position.set(x, y, .5); GRP_.visible = !q && (idle || H_ || A.h > 0);
  if (!(q && T)) [['우심방', -1.0, 1.35], ['우심실', -.72, -.15], ['좌심방', 1.05, 1.32], ['좌심실', .66, -.25]].forEach(([t, a, b]) => tag('h' + t, hL(a, b, .5), 'name', t));
  if (!q) { tag('va', hL(0, .74, .6), 'name', '<small>판막</small>'); tag('ar', hL(1.9, 3.05), 'name', '동맥 <small>심장에서 나가요</small>', -8); tag('ve', hL(-1.25, 3.2), 'name', T ? '정맥' : '정맥 <small>심장으로 들어와요</small>', -8); tag('ve2', hL(2.7, 1.2), 'name', '정맥', 0); }
  if (!q && !T) tag('lg', { x: W.W * .86, y: W.H * .62 }, 'name', `<div style="font-size:15px;line-height:1.9;text-align:left"><b style="color:#D2323A">●</b> 산소가 많은 혈액<br><b style="color:#4B5FB8">●</b> 산소가 적은 혈액<br><small style="margin:0">그림에서 정한 색이에요</small></div>`);
  if (!q && !T) tag('bt', { x: W.W * .14, y: W.H * .5 }, 'name', A.h > .06 && H_ ? '심실이 <b>수축</b>했어요' : A.h > 0 ? '심실이 <b>이완</b>해요' : `심실을 쥔 횟수 <b>${S.b}</b>`);
}
function sVes(V_, d) {
  const q = Q(), T = tall(), h = d && d.n[0] === 'm' ? +d.n[1] : -1; VE.forEach((g, i) => { g.position.set(VX()[i], VY(), 0); tag('vf' + i, at(VX()[i], VY() + 2.6, 0), 'name', `<span style="font-size:${T ? 14 : 16}px">${T ? VF[i].replace(' 혈액', '<br>혈액') : VF[i]}</span>${i === 2 ? '<br><small style="margin:0">크게 확대한 모습</small>' : ''}`, -38); if (S.v[i] && !(q && T)) tag('vt' + i, q ? { x: at(VX()[i], VY(), .6).x, y: at(0, VY(), .6).y + 14 } : { x: fsG(i).x, y: fsG(i).y + 46 }, 'name', `<span style="font-size:${T ? 13 : 15}px">${q ? `<b>${VN[VA[i]]}</b>` : T ? VT[i].replace(/(고|라) /, '$1<br>') : VT[i]}</span>`); });
  V_.back = (c) => { if (q) return; [0, 1, 2].forEach((i) => { if (S.v[i]) card(W, c, fsG(i), VN[VA[i]], true); else slot(c, fsG(i), h >= 0); }); VN.forEach((t, i) => { if (i !== h && !S.v[VA.indexOf(i)]) card(W, c, fcG(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...fcG(0), x: d.x, y: d.y }, VN[h]);
}
function sLoop(V_, d, dt, idle) {
  const q = Q(), T = tall(), N = nmS(), sg = seg(), gs = gas(), red = S.x[0] && S.x[1] ? !(S.x[2] && S.x[3]) : false, p = uP(S.u); A.h = 0; heart(dt, 0); GRP_.visible = false; ME.position.set(p.x, p.y, p.z + .3); ME.m.material.color.set(red ? 0xF03A38 : 0x3D4FB0); ME.y.visible = !!((idle || (d && d.n === 'f0')) && !q && !gs.length && S.u < 1); ME.visible = !(N || full(S.n)) || S.u < 1;
  GAS.forEach((g, k) => { const hd = d && d.n === 'x' + k, on = gs.includes(k), fly = S.x[k] && g.p; if (!on && !fly) { g.visible = false; g.p = null; return; } let to = GH[k], kk = 10; if (hd) { const c = lab.pick(d.x, d.y, .8); to = [c.x, c.y, .8]; kk = 40; } else if (fly) { const c = k === 0 || k === 3 ? [p.x, p.y, p.z + .3] : k === 1 ? [-1.15, 6.2, .3] : [.85, -1.45, .3]; to = c; g.k = (g.k || 0) + dt; if (g.k > .5) { g.p = null; g.k = 0; g.visible = false; return; } live = Math.max(live, .1); } g.visible = true; if (!g.p) { g.p = 1; g.k = 0; g.position.set(...to); } g.position.set(damp(g.position.x, to[0], kk, dt), damp(g.position.y, to[1], kk, dt), damp(g.position.z, to[2], kk, dt)); g.y.visible = on && (idle || !!hd) && !q; if (on && !hd) tag('g' + k, at(...GH[k]), 'name', ['산소', '이산화 탄소', '산소 · 영양소', '이산화 탄소 · 노폐물'][k], k === 2 ? -44 : 34); });
  const fs = T ? 13 : 15, tg = (id, x, y, t, on, dy = 0) => tag(id, at(x, y, .3), on ? 'pill' : 'name', `<span style="font-size:${fs}px">${t}</span>`, dy); if (!(q && T)) { [[-1.05, 3.0, 9], [-.95, 1.95, 0], [1.05, 2.95, 4], [.95, 1.75, 5]].forEach(([x, y, k]) => tg('s' + k, x, y, ST[k][0], sg === k)); if (!gs.length) { tg('s2', 0, 6.35, '허파의 모세혈관', sg === 2); tg('s7', 0, -.98, '온몸의 모세혈관', sg === 7); } tg('lu', 1.5, 6.75, '허파', false); tg('ce', 0, -2.05, '온몸의 세포', false); }
  [1, 3, 6, 8].forEach((k, i) => { if (!N && !(q && (T || i === 0))) tg('s' + k, ...NQ[i], ST[k][0], sg === k); });
  if (!N && !q) { const a = [0, 1, 2, 3, 4], b = [5, 6, 7, 8, 9], ln = (t, L, c) => `<b style="color:${c}">${t}</b><br>${L.map((k) => (sg >= k ? `<span style="${sg === k && S.u < 1 ? 'font-weight:800' : ''}">${ST[k][0]}</span>` : '<span style="color:#A9B5AF">?</span>')).join(T ? ' → ' : '<br>↓ ')}`; if (T) tag('pa', { x: W.W / 2, y: W.H - 76 }, 'name', `<div style="font-size:14px;line-height:1.7">${ln('허파순환', a, '#1F6F5C')}<br>${ln('온몸순환', b, '#1F6F5C')}</div>`); else { tag('pa', { x: W.W * .115, y: W.H * .5 }, 'name', `<div style="font-size:15px;line-height:1.75">${ln('허파순환', a, '#1F6F5C')}</div>`); tag('pb', { x: W.W * .885, y: W.H * .5 }, 'name', `<div style="font-size:15px;line-height:1.75">${ln('온몸순환', b, '#1F6F5C')}</div>`); } }
  const h = d && d.n[0] === 'l' ? +d.n[1] : -1; V_.back = (c) => { if (!N || q) return; NQ.forEach((_, i) => { if (S.n[i]) card(W, c, nsG(i), NN[NA[i]], true); else slot(c, nsG(i), h >= 0); }); NN.forEach((t, i) => { if (i !== h && !S.n[NA.indexOf(i)]) card(W, c, ncG(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...ncG(0), x: d.x, y: d.y }, NN[h]);
}
function sBlood(V_, d, dt, idle) {
  const T = tall(), kx = KX(); BV.position.set(0, 2.3, -.2); BV.scale.set(kx, 1, 1); GERM.position.set(...spL(1)); WND.position.set(...spL(2)); GERM.visible = !S.c[1]; WND.cl.visible = !!S.c[2]; WND.children.forEach((m, i) => { if (i > 0 && i < 5) m.visible = !S.c[2]; }); NC.forEach((g, i) => { g.position.set(...spL(i * 3)); g.scale.setScalar(T ? .8 : 1); g.m.color.set(S.c[i * 3] ? 0xF5B48E : 0xC9C2BC); });
  const nm = ['적혈구', '백혈구', '혈소판', '혈장'], ds = ['가운데가 오목해요', '핵이 있어요', '가장 작은 조각이에요', '노란색 액체예요']; BC.forEach((g, k) => { const hd = d && d.n === 'b' + k; let to = cH(k), kk = 9; if (hd) { const c = lab.pick(d.x, d.y, 1.2); to = [c.x, c.y, 1.2]; kk = 40; } else if (S.c[k]) { to = spL(k); to = k === 0 || k === 3 ? [to[0], 1.0, .6] : k === 1 ? [to[0], to[1], .7] : to; } g.visible = !(k === 2 && S.c[2]); if (!g.p) { g.p = 1; g.position.set(...to); } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); if (mv > .02) live = Math.max(live, .1); g.position.set(damp(g.position.x, to[0], kk, dt), damp(g.position.y, to[1], kk, dt), damp(g.position.z, to[2], kk, dt)); g.y.visible = !S.c[k] && (idle || !!hd); if (!hd && !S.c[k]) tag('b' + k, at(cH(k)[0], cH(k)[1] - .55, .6), 'name', `${nm[k]}<br><small style="margin:0">${ds[k]}</small>`, 16); });
  ['산소가 모자란 세포', '세균', '상처', '영양소가 모자란 세포'].forEach((t, k) => { const p = spL(k); tag('p' + k, at(p[0], p[1] + [-.42, .45, .75, -.42][k], p[2]), 'name', `<span style="font-size:${T ? 14 : 16}px">${S.c[k] ? ['산소를 받은 세포', '백혈구가 세균을 잡아먹음', '혈액이 굳은 상처', '영양소를 받은 세포'][k] : t}</span>`, k === 1 || k === 2 ? -6 : 12); });
}
function sPulse(V_, d, dt, idle) {
  const q = Q(), T = tall(), R = A.run, hw = d && d.n === 'w0'; let k = 0; if (R) { R.t += dt; live = Math.max(live, .1); const st = Math.min(15, R.t * 15 / RT), b = st * BPM[S.ex] / 60; A.ph = b % 1; const n = Math.min(cnt(S.ex), Math.floor(b + .001)); if (n !== A.bt) { A.bt = n; sound.tap(); } k = A.ph < .3 ? A.ph / .3 : A.ph < .6 ? 1 - (A.ph - .3) / .3 : 0; if (st >= 15) { S.r[S.ex] = 1; A.run = null; k = 0; sound.chime(); talk(); push(); } }
  A.h = R ? k : Math.max(0, A.h - dt * 3); heart(dt, A.h); GRP_.visible = false; WT.visible = !q; let to = wtH(), kk = 9; if (hw) { const c = lab.pick(d.x, d.y, 1.2); to = [c.x, c.y, 1.2]; kk = 40; } if (!WT.p) { WT.p = 1; WT.position.set(...to); } WT.position.set(damp(WT.position.x, to[0], kk, dt), damp(WT.position.y, to[1], kk, dt), damp(WT.position.z, to[2], kk, dt)); WT.n.rotation.z = R ? -Math.min(15, R.t * 15 / RT) / 60 * 6.2832 : 0;
  if (!hw && !q) tag('wt', wtP(), 'name', R ? `<b>${Math.floor(Math.min(15, R.t * 15 / RT))}초</b> · ${A.bt}회` : '초시계', lab.u * .62 + 14);
  tag('tb', T ? { x: W.W / 2, y: W.H - (q ? 410 : 230) } : { x: W.W * .855, y: W.top + 20 }, 'name', tb(`<tr style="color:#54655D;font-size:15px">${td('')}${td('15초')}${td('1분')}</tr>${[0, 1].map((i) => `<tr>${td(HX_[i], 'text-align:left')}${td(S.r[i] ? cnt(i) + '회' : '')}${td(S.r[i] && S.mq === 2 ? BPM[i] + '회' : '')}</tr>`).join('')}`));
  V_.back = (c) => { if (q || S.mq !== 2) return; const s = slG(); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 16; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); c.strokeStyle = '#8FA29A'; c.lineWidth = 3; c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; HX_.forEach((t, i) => { const p = slP(i); c.font = FN(17, 700); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t, p.x, p.y + 36); c.fillStyle = '#20312A'; c.fillText(t, p.x, p.y + 36); }); const p = slP(); c.fillStyle = R ? '#A9B5AF' : '#F2B138'; c.beginPath(); c.arc(p.x, p.y, 18, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); };
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh), BGC = { g1: new THREE.Color(0xDCEBE6), g2: new THREE.Color(0xE4ECF1), g3: new THREE.Color(0xF7E3DC) }; ROOM.forEach((m) => { m.visible = false; }); let bgk = '', mdk = '';
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  if (bgk !== S.g) { bgk = S.g; lab.scene.background = BGC[S.g]; } const v = vesS(), b = blS(), md = S.g + v + b; if (md !== mdk) { mdk = md; live = 1; frame(true); }
  frame(); T1.visible = v; T2.visible = S.g === 'g2'; T3.visible = b; HT.visible = !v && !b; AT.visible = S.g !== 'g2'; CELL.forEach((m) => { m.visible = S.g !== 'g2'; }); if (S.g !== 'g3' || b) WT.visible = false; { const [x, y, s] = HC(); HT.position.set(x, y, 0); HT.scale.setScalar(s); }
  (S.g === 'g1' ? (v ? sVes : sHeart) : S.g === 'g2' ? sLoop : b ? sBlood : sPulse)(V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, hdP, hL, fsG, fcG, meP, gP, gT, nsG, ncG, cP, spP, wtP, slP, U, uQ: (u) => { const p = uP(u); return at(p.x, p.y, p.z + .3); } } };   // 자동 점검용
