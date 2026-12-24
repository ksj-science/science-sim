// 22-1-6-1-01 기체의 압력과 대기압 — 3D 모형(페트병·뚜껑·유리 종·펌프·센서·컵·빨대·마시는 사람). 길이 1 = 가상 좌표 100
import { THREE, V, me, soft, lathe, mat, glassL, liquid, blob } from '../../lib/gas3d.js';
import { rbox, rod } from '../../lib/bench3d.js';
import { tube } from '../../lib/heat3d.js';
const TAU = Math.PI * 2, GR = 0x54655D, DK = 0x3F4F48;
const bez = (a, b, c, d, n = 12) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
/** 페트병: 바닥이 원점. set(눌린 정도 0~1) */
export function pet3(water) {
  const g = new THREE.Group(), side = Array.from({ length: 16 }, (_, i) => [1.07, .3 + (i + 1) / 16 * 3.34]), o = glassL([[0, .06], [.4, .05], [.6, 0], [.86, 0], [1, .05], [1.07, .3], ...side, ...bez([1.07, 3.64], [1.07, 4.32], [.27, 4.32], [.27, 4.56]), [.27, 4.62], [.33, 4.63], [.33, 4.68], [.27, 4.69], [.27, 4.8]], { min: .08, edge: .8 }), base = o.geo.attributes.position.array.slice(), p = o.geo.attributes.position; g.add(o);
  const w = soft(me(g, lathe([[0, .08], [.85, .04], [.97, .08], [1.03, .3], [1.03, water], [0, water]], 64), new THREE.MeshStandardMaterial({ color: 0x8FC6E2, transparent: true, opacity: .55, roughness: .12, depthWrite: false }))); w.renderOrder = 4; const t = soft(me(g, new THREE.CircleGeometry(1.03, 60), new THREE.MeshStandardMaterial({ color: 0xDDF1FA, transparent: true, opacity: .6, roughness: .08, depthWrite: false }), 0, water + .004, 0)); t.rotation.x = -Math.PI / 2; t.renderOrder = 4.1; g.add(blob(1.35));
  let d0 = 0; g.set = (d) => { if (Math.abs(d - d0) < .002) return; d0 = d; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; p.setX(i, x * (1 - .33 * d * Math.exp(-(((y - 2.98) / .45) ** 2)))); } p.needsUpdate = true; o.geo.computeVertexNormals(); }; return g;
}
export function cap3() { const g = new THREE.Group(), m = mat(0x1F6F5C, { roughness: .45 }); me(g, new THREE.CylinderGeometry(.34, .36, .42, 40), m, 0, 0, 0); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, e = me(g, new THREE.BoxGeometry(.035, .34, .035), mat(0x2F8A73, { roughness: .45 }), Math.sin(a) * .355, 0, Math.cos(a) * .355); e.rotation.y = a; } me(g, new THREE.CylinderGeometry(.3, .34, .04, 40), m, 0, .23, 0); return g; }

/* ───────── ② ───────── */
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

/* ───────── ③ ───────── */
export const cup3 = (h) => { const g = glassL([[0, .03], [1.4, .03], [1.6, .09], [1.65, .26], [1.65, h], [1.69, h + .02]], { min: .08, edge: .8 }); g.add(blob(2)); return g; };
/** 컵 뚜껑: 가운데(x) 구멍 */
export function lid3(x) { const s = new THREE.Shape(); s.absarc(0, 0, 1.76, 0, TAU); const h = new THREE.Path(); h.absarc(x, 0, .31, 0, TAU, true); s.holes.push(h); const g = new THREE.Group(), e = me(g, new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, curveSegments: 40 }), mat(0x1F6F5C, { roughness: .5 })); e.rotation.x = -Math.PI / 2; const r = me(g, new THREE.TorusGeometry(.31, .045, 10, 40), mat(0x174F42), x, .22, 0); r.rotation.x = Math.PI / 2; return g; }
export function straw3(L) { return glassL([[.25, 0], [.25, L]], { min: .2, edge: 1, color: 0x5FC2A2, order: 5.8 }); }
export const juice3 = (r, op, ord) => liquid(r, 0xB5542E, op, ord);
/** 빨대를 문 사람(머리 가운데가 원점, 왼쪽을 봄) */
export function drinker3() {
  const g = new THREE.Group(), f = new THREE.Group(), sk = mat(0xF0C6A4, { roughness: .6 }), hr = mat(0x3B2F2A, { roughness: .9 }), sh = mat(0x2F6FA8, { roughness: .85 }); me(f, new THREE.SphereGeometry(.5, 44, 32), sk).scale.set(.97, 1.03, .92); const h = me(f, new THREE.SphereGeometry(.535, 44, 28, 0, TAU, 0, 1.75), hr, .035, .05, 0); h.rotation.z = -.62; h.scale.set(1, 1, .96); me(f, new THREE.SphereGeometry(.09, 20, 16), sk, -.5, -.03, 0).scale.set(1.1, .8, .8);
  for (const z of [-1, 1]) { me(f, new THREE.SphereGeometry(.045, 16, 12), mat(0x20312A, { roughness: .2 }), -.42, .1, z * .2); me(f, new THREE.SphereGeometry(.1, 20, 16), sk, .06, -.03, z * .46).scale.set(.8, 1.1, .5); const c = me(f, new THREE.SphereGeometry(.09, 18, 14), mat(0xEBA98C, { roughness: .7 }), -.35, -.13, z * .28); c.scale.set(.6, .7, .5); }
  const l = me(f, new THREE.TorusGeometry(.085, .04, 12, 30), mat(0xB4533F, { roughness: .5 }), -.44, -.25, 0); l.rotation.y = Math.PI / 2; l.rotation.x = 0; f.rotation.z = .5; g.add(f);
  me(g, tube([[.18, -.3, -.02], [.36, -.62, -.35], [.5, -1.0, -.8]], .2), sk); const t = me(g, lathe([[0, 0], [.95, 0], [1, .5], [1, 1.5], [.82, 2.05], [.3, 2.35], [0, 2.38]], 50), sh); t.scale.z = .6; t.position.set(.62, -3.3, -1.35); t.rotation.x = .16; return g;
}
export function space3() {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 1024; c.height = 512; const q = c.getContext('2d'), G = q.createLinearGradient(0, 0, 0, 512); G.addColorStop(0, '#0E1730'); G.addColorStop(1, '#2A3A5E'); q.fillStyle = G; q.fillRect(0, 0, 1024, 512); for (let i = 0; i < 260; i++) { q.globalAlpha = .4 + (i % 7) / 10; q.fillStyle = '#fff'; q.beginPath(); q.arc(i * 618.03 % 1024, i * 381.97 * 1.3 % 512, .6 + i % 3 * .5, 0, TAU); q.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const b = soft(me(g, new THREE.PlaneGeometry(34, 14), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 5, -4.4)); void b; const m = document.createElement('canvas'); m.width = m.height = 512; const k = m.getContext('2d'); k.fillStyle = '#9BA3A8'; k.fillRect(0, 0, 512, 512); for (let i = 0; i < 90; i++) { const x = i * 331 % 512, y = i * 197 % 512, r = 4 + i % 9 * 3; k.fillStyle = 'rgba(70,78,86,.28)'; k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); k.strokeStyle = 'rgba(235,240,242,.4)'; k.lineWidth = 2; k.beginPath(); k.arc(x, y, r, 2.4, 5.4); k.stroke(); } const mt = new THREE.CanvasTexture(m); mt.colorSpace = THREE.SRGBColorSpace; mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(8, 6);
  const f = me(g, new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: mt, roughness: 1 }), 0, 0, 10.6); f.rotation.x = -Math.PI / 2; f.castShadow = false; return g;
}
