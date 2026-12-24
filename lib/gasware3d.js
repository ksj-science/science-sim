// gasware3d — 기체 단원이 함께 쓰는 3D 기구: 유리 종·받침·센서·펌프·밸브, 피스톤 원통, 추, 입자가 든 공. 길이 1 = 가상 좌표 100
import { THREE, V, me, soft, lathe, mat, glassL, blob, skin, GR, DK } from './gas3d.js';
import { rbox, rod } from './bench3d.js';
export function base3() { const g = new THREE.Group(); me(g, lathe([[0, 0], [1.7, 0], [1.8, .08], [1.8, .36], [0, .36]], 70), mat(DK, { roughness: .5 })); me(g, lathe([[0, .36], [2.3, .36], [2.34, .4], [2.34, .53], [2.28, .57], [0, .57]], 80), mat(GR, { roughness: .4, metalness: .2 })); g.add(blob(2.7)); return g; }
export function jar3() { const p = [[2.04, 0], [2.04, 3.4]]; for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI / 2; p.push([1.04 + Math.cos(a), 3.4 + Math.sin(a)]); } p.push([.2, 4.42], [0, 4.42]); const g = glassL(p, { min: .06, edge: .8 }); const k = soft(me(g, new THREE.SphereGeometry(.15, 24, 18), mat(0xDDE9E8, { transparent: true, opacity: .75, roughness: .1 }), 0, 4.55, 0)); k.renderOrder = 8; return g; }
export function sensor3() { const g = new THREE.Group(), b = rbox(.4, .4, .4, .07, mat(0x20312A, { roughness: .4 })); b.position.y = -.2; g.add(b); const f = me(g, new THREE.CylinderGeometry(.16, .16, .05, 30), mat(0xE2672E, { roughness: .4 }), 0, .215, 0); void f; me(g, new THREE.TorusGeometry(.16, .02, 8, 30), mat(0xF1F4F1), 0, .235, 0).rotation.x = Math.PI / 2; return g; }
/** 관(두 자리를 잇는 유리관) */
export function pipe3(a, b) { const L = b.x - a.x, g = new THREE.Group(), o = glassL([[.1, 0], [.1, L]], { min: .22, edge: .8, color: 0xCBD6D2 }); o.rotation.z = -Math.PI / 2; g.add(o); return g; }
/** 진공 펌프: 바닥이 원점, 유리통 윗면 높이 H. set(손잡이 높이) */
export function pump3(H) {
  const g = new THREE.Group(), m = mat(GR, { roughness: .35, metalness: .4 }); me(g, lathe([[0, 0], [.6, 0], [.62, .05], [.56, .16], [0, .16]], 50), m); g.add(blob(.95)); g.add((() => { const o = glassL([[.42, .16], [.42, H]], { min: .1, edge: .85 }); return o; })()); me(g, lathe([[.07, H - .06], [.48, H - .06], [.51, H], [.48, H + .1], [.07, H + .1]], 50), m);
  const r = new THREE.Group(), s = rod(.055, 1.5, mat(0xC3CBC8, { metalness: .85, roughness: .3 })); s.position.y = -.75; r.add(s); me(r, new THREE.CylinderGeometry(.4, .4, .18, 40), mat(DK, { roughness: .6 }), 0, -1.42, 0); const h = me(r, new THREE.CapsuleGeometry(.075, .6, 8, 20), mat(DK, { roughness: .5 }), 0, 0, 0); h.rotation.z = Math.PI / 2; g.add(r); g.set = (y) => { r.position.y = y; }; return g;
}
export function valve3() { const g = new THREE.Group(), s = new THREE.Group(); me(g, new THREE.SphereGeometry(.17, 30, 20), mat(GR, { metalness: .5, roughness: .35 })); me(s, new THREE.CylinderGeometry(.07, .07, .4, 20), mat(0xC3CBC8, { metalness: .8, roughness: .3 }), 0, .2, 0); me(s, new THREE.CylinderGeometry(.13, .13, .3, 30), mat(0xC2412D, { roughness: .4 }), 0, .4, 0); g.add(s); g.set = (v) => { s.position.y = v; }; return g; }
export const string3 = () => { const m = soft(new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1, 8), mat(0x8B9791))); m.set = (a, b) => { m.scale.y = a.distanceTo(b); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), a.clone().sub(b).normalize()); }; return m; };


/** 피스톤 원통(안쪽 반지름 r, 높이 h): set(피스톤 아랫면 높이) */
export function piston3(r, h, o = {}) {
  const g = new THREE.Group(), p = new THREE.Group(); g.add(glassL([[0, -.06], [r - .06, -.06], [r + .04, 0], [r + .04, h], [r + .1, h + .03]], { min: .07, edge: .85 })); g.add(blob(r * 1.4));
  me(p, new THREE.CylinderGeometry(r - .015, r - .015, .2, 64), mat(GR, { roughness: .4, metalness: .25 }), 0, .1, 0); for (const y of [.03, .17]) me(p, new THREE.TorusGeometry(r - .02, .022, 8, 64), mat(0x20312A), 0, y, 0).rotation.x = Math.PI / 2; if (o.rod) { const e = rod(.07, 1, mat(0xC3CBC8, { metalness: .85, roughness: .3 })); e.position.y = .7; p.add(e); } g.add(p); g.piston = p; g.set = (y) => { p.position.y = y; }; return g;
}
/** 쇠 추(높이 약 .62) */
export function weight3(s = 1) { const g = new THREE.Group(), m = mat(0x5E6E67, { metalness: .75, roughness: .35 }); me(g, lathe([[0, 0], [.27, 0], [.29, .03], [.27, .34], [.23, .38], [0, .38]], 40), m); me(g, new THREE.TorusGeometry(.12, .035, 12, 28, Math.PI), m, 0, .37, 0); me(g, new THREE.TorusGeometry(.282, .012, 6, 40), mat(0xC3CBC8, { metalness: .8, roughness: .3 }), 0, .2, 0).rotation.x = Math.PI / 2; g.scale.setScalar(s); return g; }
/** 입자가 든 풍선 공(반지름 1) */
export const ball3 = (col = 0xE88A4A) => { const m = soft(new THREE.Mesh(new THREE.SphereGeometry(1, 56, 40), skin(col, .2, .75))); m.renderOrder = 6; return m; };
/** 둥근 네모 판 */
export function card3(w, h, r, col = 0xffffff, op = .8) { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); const m = soft(new THREE.Mesh(new THREE.ShapeGeometry(s, 12), new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op, toneMapped: false }))); m.renderOrder = .5; return m; }
