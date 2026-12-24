// Space3D — '지구와 달' 단원 공통 3D 우주: 태양·지구(기울어진 자전축, 관측자)·달·별자리 띠를 Three.js로 그려 2D 캔버스에 얹음
//   const sp = new Space3D(); sp.view = { x, y, R, yaw, pitch };  // 화면에서 반지름 1이 R px쯤 되게
//   sp.P(x, y, z) → 화면 자리, sp.ray(x, y) → 기준면(y = 0)의 {x, z}, sp.draw(ctx, dpr) → 그리기
//   황경 l(°)은 북극 위에서 볼 때 시계 반대 방향: (cos l, 0, -sin l)
import * as THREE from 'three';
export { THREE };
const D = Math.PI / 180, V3 = THREE.Vector3, F = 26;
const url = (f) => new URL('./assets/earth/' + f, import.meta.url).href;
export const dir = (l, r = 1, y = 0) => new V3(Math.cos(l * D) * r, y, -Math.sin(l * D) * r);
const glow = (a, b) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
function moonTex() { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#D9D4C6'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i++) { const x = r() * 1024, y = 120 + r() * 240, w = 30 + r() * 60; for (let j = 0; j < 7; j++) { g.fillStyle = 'rgba(120,116,112,.16)'; g.beginPath(); g.ellipse(x + (r() - .5) * w * 1.6, y + (r() - .5) * w, w * (.4 + r() * .5), w * (.3 + r() * .4), r() * 3, 0, 7); g.fill(); } }
  for (let i = 0; i < 260; i++) { const x = r() * 1024, y = 30 + r() * 452, q = 2 + r() ** 3 * 14; g.fillStyle = 'rgba(110,106,100,.35)'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,252,240,.5)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, q, 2.4, 5.2); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export class Space3D {
  constructor(pad = 1.18) {
    this.pad = pad;
    this.cv = document.createElement('canvas'); this.r = new THREE.WebGLRenderer({ canvas: this.cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(F, 1, .1, 60);
    this.view = { x: 0, y: 0, R: 100, yaw: 0, pitch: 50 }; this.look = new V3(); this.v = new V3(); this.dirty = true; this.key = ''; this.rc = new THREE.Raycaster(); this.pl = new THREE.Plane(new V3(0, 1, 0), 0);
    this.scene.add(this.amb = new THREE.AmbientLight(0x8FA8D8, .32));
    this.lost = false; this.cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); this.cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.key = ''; });
  }
  add(...e) { e.forEach((m) => this.scene.add(m)); return e[0]; }
  /** 스스로 빛나는 태양(반지름 r) + 사방으로 나가는 빛 */
  sun(r) { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshBasicMaterial({ color: 0xFFA552 })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow('rgba(255,214,150,.95)', 'rgba(255,150,70,0)'), depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.setScalar(r * 5.4); g.add(s, h, new THREE.PointLight(0xFFF4E4, 7.5, 0, 0)); return this.add(g); }
  /** 지구: g.tilt(자전축 기울기) > g.spin(자전). 우리나라 표시 점 g.pin(보일지는 g.pin.visible) */
  earth(r, tilt = 23.44) {
    const g = new THREE.Group(), t = g.tilt = new THREE.Group(), s = g.spin = new THREE.Group(); g.r = r; t.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(0, Math.cos(tilt * D), -Math.sin(tilt * D)));   // 하지(황경 90°)에 태양 쪽으로 기울어짐
    const map = new THREE.TextureLoader().load(url('blue-marble.webp'), () => { this.key = ''; }); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 56, 36), new THREE.MeshStandardMaterial({ map, roughness: .85, color: 0xffffff, emissive: 0x5C7CC0, emissiveMap: map, emissiveIntensity: .9 }));
    const la = 37.5 * D, lo = 127 * D, p = g.pin = new THREE.Mesh(new THREE.SphereGeometry(r * .13, 16, 12), new THREE.MeshBasicMaterial({ color: 0xE4432B })); p.position.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).multiplyScalar(r * 1.04); s.add(e, p);
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(r * .035, r * .035, r * 2.7, 8), new THREE.MeshBasicMaterial({ color: 0xDDE6FF })); g.ax = ax; t.add(s, ax);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow('rgba(120,180,255,.5)', 'rgba(80,140,255,0)'), depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.setScalar(r * 3.4); g.add(t, h); return this.add(g);
  }
  /** 달(반지름 1, 크기는 scale로). plain이면 무늬 없는 스타이로폼 공 */
  ball(plain) {
    if (!this.mt) this.mt = [moonTex(), null]; const m = new THREE.MeshStandardMaterial({ map: plain ? null : this.mt[0], color: plain ? 0xFFFDF4 : 0xffffff, roughness: 1 }); return this.add(new THREE.Mesh(this.bg || (this.bg = new THREE.SphereGeometry(1, 44, 30)), m));
  }
  /** 나란히 들어오는 햇빛(황경 l 쪽에서) */
  rays(l = 0, k = 3.4) { const e = new THREE.DirectionalLight(0xFFF6E6, k); e.position.copy(dir(l, 5)); this.add(e, e.target); return e; }
  /** 우리나라가 황경 l 쪽을 보게 자전시킴(자전축이 기울어 있어 축에 수직인 방향으로 맞춤) */
  face(g, l) { const d = dir(l).applyQuaternion(g.tilt.quaternion.clone().invert()); g.spin.rotation.y = Math.atan2(-d.z, d.x) - 127 * D; }
  place() {
    const q = this.view, c = this.cam, d = 1 / Math.tan(F / 2 * D) * this.pad, p = Math.min(89.9, q.pitch) * D, y = q.yaw * D; c.up.set(-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)); c.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d).add(this.look); c.lookAt(this.look); c.updateMatrixWorld(); this.s = q.R * this.pad;
  }
  P(x, y, z) { const v = x.isVector3 ? this.v.copy(x) : this.v.set(x, y, z); v.project(this.cam); return { x: this.view.x + v.x * this.s, y: this.view.y - v.y * this.s, z: v.z }; }
  /** 자리 p에서 반지름 r인 공이 화면에서 차지하는 반지름(px) */
  px(p, r) { return r / this.cam.position.distanceTo(p) / Math.tan(F / 2 * D) * this.s; }
  ray(x, y, pl = this.pl) { this.rc.setFromCamera(new THREE.Vector2((x - this.view.x) / this.s, (this.view.y - y) / this.s), this.cam); const o = new V3(); return this.rc.ray.intersectPlane(pl, o) ? { x: o.x, y: o.y, z: o.z } : null; }
  /** key가 바뀌었을 때만 다시 그림 */
  draw(c, dpr, key) {
    const n = Math.max(2, Math.round(this.s * 2 * Math.min(dpr, 2))), k = `${key}|${n}|${this.view.yaw.toFixed(2)}|${this.view.pitch.toFixed(2)}`; if (this.lost) return;
    if (k !== this.key) { if (this.n !== n) { this.n = n; this.r.setPixelRatio(1); this.r.setSize(n, n, false); } this.r.render(this.scene, this.cam); this.key = k; }
    c.drawImage(this.cv, this.view.x - this.s, this.view.y - this.s, this.s * 2, this.s * 2);
  }
}
