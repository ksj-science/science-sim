// gas3d — '기체의 성질' 단원의 평면 장면(가상 좌표)을 3D 실험대(lib/bench3d.js)에 세워 놓는 틀: 입자 공, 유리 기구, 풍선 막
//   const G3 = new Stage3(BN, W, { cx: 440, floor: 560 }); 그리는 동안 G3.begin(T)(T = {s, ox, oy}: 화면 = o + s × 가상 좌표) → G3.obj(이름, 만드는 함수) · G3.balls(입자들, …)
//   모형의 길이 1 = 가상 좌표 100. 움직임은 평면(깊이 0)에서 계산하고, 입자마다 깊이만 조금씩 달리해 돌려 볼 때 부피가 보이게 함
import { THREE, glassMat, lathe, mat, blob } from './bench3d.js';
import { COLORS } from './gas.js';
import { me, soft } from './heat3d.js';
export const GR = 0x54655D, DK = 0x3F4F48;
export const V = THREE.Vector3, BALL = new THREE.SphereGeometry(1, 14, 10);
export class Stage3 {
  constructor(B, W, o = {}) { this.B = B; this.W = W; this.cx = o.cx ?? 440; this.fl = o.floor ?? 560; this.map = new Map(); this.g = new THREE.Group(); B.lab.add(this.g); this.im = new Map(); }
  begin(T) {
    const { B, g } = this, X = (x) => T.ox + x * T.s, Y = (y) => T.oy + y * T.s, d = B.desk(X(this.cx), Y(this.fl)), z = d.z, at = (x, y) => B.pt(X(x), Y(y), z), p0 = at(this.cx, this.fl), a = at(this.cx, this.fl - 250).y - p0.y, b = at(this.cx, this.fl - 500).y - p0.y; B.anim = true; g.visible = true;
    // 비스듬히 보는 원근 때문에 위로 갈수록 조금씩 달라지는 눈금을 이차식으로 맞춤
    this.k = (at(this.cx + 200, this.fl - 250).x - at(this.cx - 200, this.fl - 250).x) / 4; this.q2 = (b - 2 * a) / (2 * 2.5 * 2.5) / this.k; this.q1 = a / 2.5 / this.k - this.q2 * 2.5; const w = (h) => (at(this.cx + 200, this.fl - h).x - at(this.cx - 200, this.fl - h).x) / 4 / this.k; this.w0 = w(0); this.w1 = (w(500) - w(0)) / 5; g.position.set(p0.x, p0.y, z); g.scale.setScalar(this.k); for (const [, e] of this.map) e.visible = false; for (const [, e] of this.im) e.count = 0; this.z = z;
  }
  h(y) { const v = (this.fl - y) / 100; return this.q1 * v + this.q2 * v * v; }
  /** 가상 좌표 → 모형 자리(깊이 z는 모형 길이) */
  L(x, y, z = 0) { return new V((x - this.cx) / 100 * (this.w0 + this.w1 * (this.fl - y) / 100), this.h(y), z); }
  obj(key, make) { let e = this.map.get(key); if (!e) { e = make(); this.map.set(key, e); this.g.add(e); } e.visible = true; return e; }
  put(key, make, x, y, z = 0) { const e = this.obj(key, make); e.position.copy(this.L(x, y, z)); return e; }
  /** 곧게 선 물건: 아래 끝 (x, y0)에 놓고 화면에서 똑바로 서 보이게 기울임. 위 끝 y1까지의 길이를 돌려줌 */
  stand(e, x, y0, y1) { const a = this.L(x, y0), d = this.L(x, y1).sub(a), l = d.length(); e.position.copy(a); e.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); return l; }
  /** 공 하나: 색, 자리(모형), 반지름(모형), 투명도 */
  dot(col, p, r, op = 1) {
    const k = col + '|' + op; let m = this.im.get(k); if (!m) { m = new THREE.InstancedMesh(BALL, new THREE.MeshStandardMaterial({ color: col, roughness: .28, emissive: col, emissiveIntensity: .18, transparent: op < 1, opacity: op }), 1200); m.frustumCulled = false; m.count = 0; this.im.set(k, m); this.g.add(m); } if (m.count >= 1200) return; const i = m.count++, a = m.instanceMatrix.array, o = i * 16; a.fill(0, o, o + 16); a[o] = a[o + 5] = a[o + 10] = r; a[o + 12] = p.x; a[o + 13] = p.y; a[o + 14] = p.z; a[o + 15] = 1; m.instanceMatrix.needsUpdate = true;
  }
  /** 기체 입자들. r: 반지름(가상 좌표), zf(p, u): 깊이(모형 길이), u = 입자마다 정해진 -1~1 */
  balls(list, r, zf = (p, u) => u * .6, op = 1) { for (const p of list) { if (p.zu === undefined) p.zu = Math.random() * 2 - 1; const c = COLORS[p.kind][0], q = this.L(p.x, p.y, zf(p, p.zu)), R = r / 100; if (p.kind === 'n2' || p.kind === 'o2') { const x = Math.cos(p.ang) * R * .55, y = Math.sin(p.ang) * R * .55, X = q.x, Y = q.y; q.x = X - x; q.y = Y + y; this.dot(c, q, R * .78, op); q.x = X + x; q.y = Y - y; this.dot(c, q, R * .78, op); } else this.dot(c, q, R, op); } }
}
/** 가장자리가 진한 얇은 막 */
export function skin(color, min = .22, edge = .7) { const m = new THREE.MeshPhysicalMaterial({ color, roughness: .25, transparent: true, depthWrite: false, clearcoat: .8, emissive: color, emissiveIntensity: .12 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fz = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.); diffuseColor.a = clamp(${min.toFixed(3)} + fz * ${edge.toFixed(3)}, 0., 1.);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => `skin${min}|${edge}`; return m; }
/** 풍선: set(각도마다의 반지름 r[], cos[], sin[](모형 길이, y는 아래쪽이 +), 가운데 깊이 반지름) */
export function balloon3(K, col = 0xE88A4A, M = 14) {
  const g = new THREE.BufferGeometry(), P = new Float32Array((K + 1) * (M + 1) * 3), I = []; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); for (let j = 0; j < M; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i, b = a + K + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(I); const m = soft(new THREE.Mesh(g, skin(col, .12))); m.material.side = THREE.DoubleSide; m.renderOrder = 6; m.frustumCulled = false;
  m.set = (r, cs, sn, s = .01) => { let R = 0; for (let i = 0; i < K; i++) R += r[i] / K; for (let j = 0; j <= M; j++) { const f = (j / M - .5) * Math.PI, c = Math.cos(f), z = Math.sin(f) * R * s; for (let i = 0; i <= K; i++) { const n = i % K, o = (j * (K + 1) + i) * 3, q = (r[n] * c + 0) * s; P[o] = cs[n] * q; P[o + 1] = -sn[n] * q; P[o + 2] = z; } } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }; return m;
}
/** 회전체 유리 겉면(점 목록 [반지름, 높이]) */
export const glassL = (p, o = {}) => { const g = new THREE.Group(), G = lathe(p, 72); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = soft(me(g, G, glassMat({ own: true, min: o.min ?? .1, edge: o.edge ?? .85, side: s, color: o.color }))); m.renderOrder = o.order ?? (s === THREE.BackSide ? 2 : 8); } g.geo = G; return g; };
/** 액체 기둥(반지름 r, 색, 진하기). set(높이) */
export function liquid(r, col, op = .6, ord = 4) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: op, roughness: .15, depthWrite: false }), b = soft(me(g, new THREE.CylinderGeometry(r, r, 1, 64, 1, true), m, 0, .5, 0)), t = soft(me(g, new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({ color: new THREE.Color(col).lerp(new THREE.Color(0xffffff), .3), transparent: true, opacity: Math.min(1, op + .1), roughness: .08, depthWrite: false }))); t.rotation.x = -Math.PI / 2; b.renderOrder = ord; t.renderOrder = ord + .1; g.set = (h) => { h = Math.max(.001, h); b.scale.y = h; b.position.y = h / 2; t.position.y = h; }; return g; }
export { THREE, me, soft, lathe, mat, glassMat, blob, COLORS };
