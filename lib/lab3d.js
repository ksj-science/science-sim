// Lab3D — 3D 실험대 공통 부품(Three.js): 책상·조명·유리 기구·기울어지는 액체·가루와 결정·거름 장치·전열기·김
//   2D 캔버스(#scene: 도구·그래프·카드, lib/heat-world.js World)는 그대로 위에 겹치고, 기구는 아래 #gl 캔버스에 3D로 그린다.
//   길이 1 = 화면의 기구 크기 기준(비커 높이 약 1.5). y = 0이 책상 윗면.
//     const W = new World(cv); W.clear = true; const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => 끌고 있나 });
//     lab.frame({ x, y, w, h }, { x, y, w, h })   // 세상의 이 네모가 화면의 이 네모에 들어오게
//     lab.px(x, y, z) → 화면 좌표,  lab.pick(px, py, z) → 그 깊이의 세상 좌표
//     매 프레임: lab.render(dt)   — 빈 곳을 끌면 돌려 보기, 휠·두 손가락으로 확대
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, damp } from './utils.js';
export { THREE };
const V3 = THREE.Vector3, TAU = Math.PI * 2, YEL = 0xF2B138;
export const rnd = (seed) => { let s = (seed * 7919 + 13) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const tex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const lathe = (p, seg = 56) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(Math.max(0, q[0]), q[1])), seg);
const soft = tex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });

/* ───────── 재질 ───────── */
/** 유리: 가장자리로 갈수록 또렷해지는 투명 재질(굴절 계산이 없어 크롬북에서도 가볍다) */
export function glassMat(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xF4FBFB, roughness: .06, metalness: 0, transparent: true, opacity: 1, depthWrite: false, side: o.side ?? THREE.FrontSide, envMapIntensity: 1.25, clearcoat: .6, clearcoatRoughness: .05 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fz = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
    float hl = smoothstep(.75, 1.5, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)));
    outgoingLight = mix(outgoingLight * vec3(.86, .94, .94), vec3(.36, .5, .5), fz * .62);
    diffuseColor.a = clamp(${(o.min ?? .07).toFixed(3)} + fz * ${(o.edge ?? .78).toFixed(3)} + hl * .35, 0., 1.);
    #include <opaque_fragment>`); };
  if (o.own) m.customProgramCacheKey = () => `glass${o.min}|${o.edge}`;   // own: 다른 유리와 셰이더를 나눠 쓰지 않음(min·edge가 그대로 먹음)
  return m;
}
/** 액체: 세상 높이 uY 위는 잘라 낸다 → 그릇을 기울여도 수면은 늘 수평 */
function liquidMats(col) {
  const u = { uY: { value: -99 }, uC: { value: new THREE.Color(col) }, uA: { value: .5 }, uT: { value: 0 }, uB: { value: -99 } };
  const mk = (back) => new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: back ? THREE.BackSide : THREE.FrontSide,
    vertexShader: 'varying vec3 vW, vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW, vN; uniform float uY, uA, uT, uB; uniform vec3 uC;
      void main(){ if (vW.y < uB || vW.y > uY + sin(vW.x * 7. + uT * 2.2) * .003) discard; vec3 v = normalize(cameraPosition - vW); float f = 1. - abs(dot(normalize(vN), v));
      ${back ? 'vec3 c = mix(uC, vec3(1.), .34); float a = uA * .82; float d = uY - vW.y; c = mix(c, vec3(1.), smoothstep(.03, .0, d) * .6); a = mix(a, .95, smoothstep(.03, .0, d) * .6);'
        : 'float d = uY - vW.y; vec3 c = uC * (.82 + .3 * smoothstep(1.4, 0., d)); c = mix(c, uC * .62, pow(f, 3.) * .7); float a = uA * (.55 + .6 * pow(f, 1.6)); c = mix(c, vec3(1.), smoothstep(.028, .0, d) * .75); a = mix(a, .95, smoothstep(.028, .0, d) * .75);'}
      gl_FragColor = vec4(c, clamp(a, 0., 1.)); #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`.replace('; #include', ';\n#include') });
  return { u, back: mk(true), front: mk(false) };
}
/** 끌 수 있는 기구의 노란 빛 테두리: 옆모습 가장자리만 빛남 */
const haloMat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec3 vN, vV; uniform float uT; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float a = smoothstep(.5, .86, f); gl_FragColor = vec4(.949, .694, .22, a * (.86 + .14 * sin(uT * 4.))); }' });
const haloRing = new THREE.MeshBasicMaterial({ color: YEL, toneMapped: false });
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });

/* ───────── 그릇(비커·접시·수조) ───────── */
/** 안쪽 윤곽 [[r, y]…](바닥 가운데 → 입구)으로 만든 유리 그릇. level(높이)·pour(기울기)·halo·scale 눈금 */
export class Vessel extends THREE.Group {
  constructor(o) {
    super(); const p = o.profile, t = o.wall ?? .035, top = p[p.length - 1]; this.R = top[0]; this.H = top[1]; this.o = o; this.lv = 0; this.lip = null;
    const out = p.map(([r, y], i) => [i === 0 ? 0 : r + t, i < 2 ? -t : y]); const g = lathe([...out, [top[0] + t * 1.9, top[1] + t * .5], [top[0] + t, top[1] + t * 1.2], [top[0], top[1] + t * .4], ...[...p].reverse()]);
    if (o.opaque) { const m = new THREE.Mesh(g, o.opaque); m.castShadow = m.receiveShadow = true; this.add(m); }
    else for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(g, glassMat({ side: s, min: s === THREE.BackSide ? .03 : .06, edge: s === THREE.BackSide ? .4 : .8, ...o.glass })); m.renderOrder = s === THREE.BackSide ? 2 : 8; this.add(m); }
    const L = this.L = liquidMats(o.liquid ?? 0x9CD0E6), lg = lathe([...p.map(([r, y]) => [r * .985, y + .004]), [0, top[1]]]);
    this.lg = lg; [L.back, L.front].forEach((m, i) => { const e = new THREE.Mesh(lg, m); e.renderOrder = 4 + i; e.frustumCulled = false; this.add(e); });
    this.inside = new THREE.Group(); this.add(this.inside);
    this.halo = new THREE.Group(); const h = new THREE.Mesh(lathe(out.slice(1).map(([r, y]) => [r + .05, y])), haloMat); h.renderOrder = 10; this.halo.add(h);
    for (const [r, y] of [[top[0] + .07, top[1] + .02], [out[1][0] + .06, .01]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(r, .024, 8, 56), haloRing); q.rotation.x = Math.PI / 2; q.position.y = y; q.renderOrder = 10; this.halo.add(q); } this.halo.visible = false; this.add(this.halo);
    if (o.marks) { const n = o.marks, tx = tex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.fillStyle = c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 5; c.font = '600 26px sans-serif'; c.textBaseline = 'middle'; for (let i = 1; i <= n.length; i++) { const y = 256 - i * 256 / (n.length + .6); c.beginPath(); c.moveTo(24, y); c.lineTo(84, y); c.moveTo(24, y + 256 / (n.length + .6) / 2); c.lineTo(58, y + 256 / (n.length + .6) / 2); c.stroke(); c.fillText(n[i - 1], 96, y); } });
      const r = p[2][0] + t + .006, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, this.H * .8, 24, 1, true, -.15, .95), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); m.position.y = this.H * .44; m.renderOrder = 9; this.add(m); }
    this.blob = o.blob === false ? null : blob(top[0] * 1.5); this.pos = new V3();
  }
  color(c) { this.L.u.uC.value.set(c); return this; }
  /** 아래 액체(lv) 위에 떠 있는 둘째 액체 층. lv2 = 둘째 층 윗면 높이(0이면 없음) */
  layer(c) { if (!this.L2) { this.L2 = liquidMats(c); this.lv2 = 0; [this.L2.back, this.L2.front].forEach((m, i) => { const e = new THREE.Mesh(this.lg, m); e.renderOrder = 4 + i; e.frustumCulled = false; this.add(e); }); } this.L2.u.uC.value.set(c); return this; }
  /** 부피 비율 f(0~1)만큼 채웠을 때의 높이(그릇 모양대로) */
  level(f) { if (!this.tb) { const p = this.o.profile, R = (y) => { for (let i = 1; i < p.length; i++) if (y <= p[i][1] && p[i][1] > p[i - 1][1]) return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]); return p[p.length - 1][0]; }; let v = 0; this.tb = [0]; for (let i = 1; i <= 120; i++) { v += R(i / 120 * this.H) ** 2; this.tb.push(v); } } const T = this.tb, v = clamp(f, 0, 1) * T[120]; let i = 1; while (i < 120 && T[i] < v) i++; return (i - 1 + (v - T[i - 1]) / (T[i] - T[i - 1])) / 120 * this.H; }
  /** 바닥 가운데의 자리 */
  put(x, y, z = 0) { this.position.set(x, y + (this.o.wall ?? .035) + .004, z); this.rotation.z = 0; this.lip = null; return this; }
  /** 입술(오른쪽 위 끝)을 (x, y)에 두고, 남은 양 L(높이, 음수면 거의 빔)만큼 오른쪽으로 기울여 따름 */
  pour(x, y, z, L) { const a = L >= this.H ? 0 : Math.min(1.5, Math.atan((this.H - L) / this.R)), c = Math.cos(a), s = Math.sin(a); this.rotation.z = -a; this.position.set(x - (this.R * c + this.H * s), y - (-this.R * s + this.H * c), z); this.lip = a > 0 ? y : null; return a; }
  sync(t) {   // 액체 높이를 세상 좌표로
    this.updateMatrixWorld(); const u = this.L.u, c = Math.cos(this.rotation.z); u.uT.value = t; const w = this.getWorldPosition(this.pos).y;
    u.uY.value = this.lv <= .002 ? -99 : this.lip !== null ? this.lip - .012 : w + this.lv * c * this.scale.y;
    if (this.L2) { const q = this.L2.u, on = this.lv2 > this.lv + .002; q.uT.value = t; q.uY.value = !on ? -99 : this.lip !== null ? this.lip - .012 : w + this.lv2 * c * this.scale.y; if (on && this.lip !== null && this.lv > .002) u.uY.value = q.uY.value - (this.lv2 - this.lv); q.uB.value = this.lv > .002 ? u.uY.value : -99; }
    if (this.blob) { const y = this.position.y; this.blob.visible = this.visible && y > -.01 && y < 3; this.blob.position.set(this.position.x, .006, this.position.z); this.blob.material.opacity = .5 * Math.max(.1, 1 - y * .5); this.blob.scale.setScalar(1 + y * .2); }
  }
}
export const blob = (r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: soft, color: 0x3A2A12, transparent: true, opacity: .5, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.renderOrder = 1; return m; };
export const beaker = (r, h, o = {}) => new Vessel({ profile: [[0, 0], [r - .12, 0], [r - .03, .05], [r, .14], [r, h * .5], [r, h]], marks: ['50', '100', '150'], ...o });
export const bowl = (r, h, o = {}) => new Vessel({ profile: [[0, 0], [r * .55, 0], [r * .8, h * .12], [r * .95, h * .4], [r, h * .75], [r, h]], ...o });
export const dish = (r, h, o = {}) => new Vessel({ profile: [[0, 0], [r * .35, .01], [r * .66, h * .24], [r * .88, h * .6], [r, h]], opaque: new THREE.MeshPhysicalMaterial({ color: 0xFBFAF6, roughness: .28, clearcoat: .7, side: THREE.DoubleSide }), wall: .04, blob: false, ...o });

/* ───────── 가루·결정 ───────── */
export const GEO = {
  sand: new THREE.IcosahedronGeometry(1, 0), salt: new THREE.BoxGeometry(1.5, 1.5, 1.5),
  needle: (() => { const g = new THREE.CylinderGeometry(.62, .7, 6, 6); const c = new THREE.ConeGeometry(.62, 1.3, 6); c.translate(0, 3.65, 0); return merge(g, c); })(),
};
function merge(a, b) { const A = a.toNonIndexed(), B = b.toNonIndexed(), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const x = A.attributes[k].array, y = B.attributes[k].array, f = new Float32Array(x.length + y.length); f.set(x); f.set(y, x.length); g.setAttribute(k, new THREE.BufferAttribute(f, 3)); } return g; }
/** 알갱이 n개. at(i, x, y, z, 크기)로 자리를 주고 flush() */
export class Grains extends THREE.InstancedMesh {
  constructor(geo, n, colors, o = {}) {
    super(geo, new THREE.MeshStandardMaterial({ roughness: .55, flatShading: true, ...o.mat }), n); this.n = n; this.frustumCulled = false; this.castShadow = !!o.shadow; const r = rnd(o.seed ?? 5), c = new THREE.Color();
    this.q = Array.from({ length: n }, () => new THREE.Quaternion().setFromEuler(new THREE.Euler(o.flat ? Math.PI / 2 + (r() - .5) * .5 : r() * 6, r() * 6, o.flat ? r() * 6 : r() * 6))); this.k = Array.from({ length: n }, () => .7 + r() * .6); this.u = Array.from({ length: n }, () => [r(), r(), r(), r()]);
    for (let i = 0; i < n; i++) this.setColorAt(i, c.set(colors[Math.floor(r() * colors.length)]).multiplyScalar(.9 + r() * .2)); this._m = new THREE.Matrix4(); this._p = new V3(); this._s = new V3();
  }
  at(i, x, y, z, s) { this._p.set(x, y, z); this._s.setScalar(Math.max(1e-5, s * this.k[i])); this._m.compose(this._p, this.q[i], this._s); this.setMatrixAt(i, this._m); }
  flush() { this.instanceMatrix.needsUpdate = true; }
}
/** 둥글게 쌓인 더미 속 i번째 알갱이 자리: R 반지름, h 가운데 높이 */
export const heap = (u, R, h) => { const r = Math.sqrt(u[0]) * R, a = u[1] * TAU, top = h * (.35 + .65 * (1 - (r / R) ** 2)); return [Math.cos(a) * r, top * (.35 + .65 * u[2]), Math.sin(a) * r]; };
/** 더미 속을 채우는 덩어리 */
export function mound(col, R) { const p = [[0, 1]]; for (let i = 1; i <= 8; i++) { const f = i / 8; p.push([R * f, .35 + .65 * (1 - f * f)]); } p.push([R, 0]); const m = new THREE.Mesh(lathe(p.reverse(), 40), mat(col, { roughness: .95, side: THREE.DoubleSide })); m.set = (h) => { m.visible = h > .004; m.scale.y = Math.max(.001, h * .86); }; return m; }

/* ───────── 기구 ───────── */
export const steelMat = mat(0xC3CBC8, { metalness: .85, roughness: .32 });
export const rod = (r, h, m = steelMat) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m); e.castShadow = true; return e; };
export function rbox(w, h, d, r, m) { const s = new THREE.Shape(), x = w / 2, z = d / 2; s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z); const b = Math.min(.05, h * .2), g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = true; return e; }
/** 거름 장치(스탠드 + 유리 깔때기 + 거름종이). mouth = 깔때기 입구 높이, tip = 관 끝 높이 */
export class FunnelStand extends THREE.Group {
  constructor() {
    super(); this.mouth = 2.5; this.tip = 1.2; const R = .82, ty = this.mouth, by = 1.68; this.by = by;
    const base = rbox(1.7, .1, 1.1, .16, mat(0x43514B, { roughness: .45, metalness: .3 })); base.position.set(.62, 0, -.42); this.add(base);
    const p = rod(.045, 3); p.position.set(1.2, 1.55, -.62); this.add(p); const arm = rod(.032, .95); arm.rotation.z = Math.PI / 2; arm.rotation.y = .72; arm.position.set(.86, 2.1, -.33); this.add(arm);
    const cl = rbox(.2, .2, .2, .04, mat(0x2F3B36)); cl.position.set(1.2, 2.1, -.62); this.add(cl); const ring = new THREE.Mesh(new THREE.TorusGeometry(.49, .034, 10, 48), steelMat); ring.rotation.x = Math.PI / 2; ring.position.y = 2.1; ring.castShadow = true; this.add(ring);
    const t = .03, prof = [[.055, this.tip], [.055, by], [R, ty], [R + .05, ty + .03], [R + t, ty - .02], [.055 + t, by - .03], [.055 + t, this.tip + .06], [.055, this.tip]]; const g = lathe(prof);
    for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(g, glassMat({ side: s, min: .05, edge: s === THREE.BackSide ? .4 : .8 })); m.renderOrder = s === THREE.BackSide ? 2 : 8; this.add(m); }
    const pg = lathe([[.01, by + .05], [R * .9, ty - .04]], 40), pp = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0xFBF6EA, roughness: .95, side: THREE.DoubleSide, transparent: true, opacity: .9 })); pp.renderOrder = 3; this.paper = pp; this.add(pp);
    this.liquid = new Vessel({ profile: [[0, by + .1], [.03, by + .1], [R * .88, ty - .06]], blob: false }); this.liquid.children.slice(0, 2).forEach((m) => { m.visible = false; }); this.add(this.liquid);
    this.res = new THREE.Group(); this.res.position.y = by + .1; this.add(this.res); this.slope = (R * .9) / (ty - by - .09);
    this.drops = new Grains(new THREE.SphereGeometry(1, 10, 8), 5, ['#BFE0EE'], { mat: { roughness: .1, flatShading: false } }); this.add(this.drops);
  }
  /** 깔때기 속 더미의 i번째 자리(원뿔 안쪽), h = 쌓인 높이 */
  cone(u, h) { const y = Math.cbrt(u[2]) * h, r = Math.sqrt(u[0]) * y * this.slope * .92; return [Math.cos(u[1] * TAU) * r, y * .96 + .02, Math.sin(u[1] * TAU) * r]; }
  /** 거르는 중 방울: on, t 시간, y0 받는 액체 높이 */
  drip(on, t, y0) { this.drops.visible = on; if (!on) return; for (let i = 0; i < 5; i++) { const f = (t * 1.5 + i / 5) % 1; this.drops.at(i, 0, this.tip - .03 - f * f * (this.tip - y0), 0, .035); } this.drops.flush(); }
}
/** 전열기. top = 윗면 높이 */
export class HotPlate extends THREE.Group {
  constructor(w = 1.9) {
    super(); this.top = .5; this.add(rbox(w, .4, w * .8, .16, mat(0xEDF1EE, { roughness: .38 }))); const p = new THREE.Mesh(new THREE.CylinderGeometry(w * .39, w * .4, .08, 48), mat(0x3C4743, { roughness: .4 })); p.position.y = .44; p.castShadow = p.receiveShadow = true; this.add(p);
    this.coil = new THREE.Mesh(new THREE.RingGeometry(w * .1, w * .36, 48), new THREE.MeshBasicMaterial({ color: 0xFF5A26, transparent: true, opacity: 0, depthWrite: false })); this.coil.rotation.x = -Math.PI / 2; this.coil.position.y = .485; this.coil.renderOrder = 1; this.add(this.coil);
    const k = new THREE.Mesh(new THREE.CylinderGeometry(.13, .14, .08, 24), mat(0x54655D)); k.rotation.x = Math.PI / 2; k.position.set(w * .3, .21, w * .41); this.add(k); this.led = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshBasicMaterial({ color: 0xA9B6B0 })); this.led.position.set(w * .1, .21, w * .405); this.add(this.led); this.blob = blob(w * .85); this.add(this.blob);
  }
  heat(f) { this.coil.material.opacity = f * .8; this.led.material.color.set(f > .05 ? 0xFF5A26 : 0xA9B6B0); }
}
/** 유리관: 점들을 잇는 관 */
export const pipe = (pts, r, o = {}) => { const g = new THREE.Group(), c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'catmullrom', .08); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(new THREE.TubeGeometry(c, 48, r, 16), glassMat({ side: s, min: o.min ?? .12, edge: .8 })); m.renderOrder = s === THREE.BackSide ? 3 : 8; g.add(m); } g.curve = c; return g; };
/** 분별 깔때기(스탠드 + 배 모양 유리 + 꼭지). body = 액체를 담는 Vessel, mouth 입구·tip 관 끝·tapY 꼭지 높이 */
export class SepFunnel extends THREE.Group {
  constructor() {
    super(); this.y0 = 1.5; this.tip = 1.2; this.tapY = 1.42; const y0 = this.y0;
    const base = rbox(1.7, .1, 1.1, .16, mat(0x43514B, { roughness: .45, metalness: .3 })); base.position.set(.62, 0, -.42); this.add(base); const p = rod(.045, 3.1); p.position.set(1.2, 1.6, -.62); this.add(p); const arm = rod(.032, 1.05); arm.rotation.z = Math.PI / 2; arm.rotation.y = .6; arm.position.set(.8, 2.05, -.35); this.add(arm); const cl = rbox(.2, .2, .2, .04, mat(0x2F3B36)); cl.position.set(1.2, 1.96, -.62); this.add(cl); const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .032, 10, 48), steelMat); ring.rotation.x = Math.PI / 2; ring.position.y = 2.05; ring.castShadow = true; this.add(ring);
    this.body = new Vessel({ profile: [[0, 0], [.045, 0], [.055, .08], [.16, .22], [.36, .5], [.52, .82], [.54, 1], [.46, 1.2], [.28, 1.36], [.17, 1.44], [.17, 1.62]], wall: .028, blob: false }).layer(0xE9CF55); this.body.position.y = y0; this.add(this.body); this.mouth = y0 + 1.62;
    this.add(pipe([[0, y0, 0], [0, this.tip, 0]], .052)); const k = this.knob = new THREE.Group(), kb = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .3, 20), mat(0xF4F7F5, { roughness: .3 })); kb.rotation.x = Math.PI / 2; k.add(kb); const kh = rbox(.34, .07, .06, .02, mat(0x54655D)); kh.position.set(0, -.035, .17); k.add(kh); k.position.y = this.tapY; this.add(k); this.tap(0);
  }
  /** 꼭지 열기 0~1 */
  tap(f) { this.knob.rotation.z = f * Math.PI / 2; }
}
/** 증류 장치: 전열기 위 둥근 플라스크 + 가지 + 냉각기 → tx에서 아래로 떨어짐. close(true)면 온도계 마개를 끼움 */
export class Distiller extends THREE.Group {
  constructor() {
    super(); this.tx = 2.6; this.tip = 1.25; this.hp = new HotPlate(1.5); this.add(this.hp); const pr = [[0, 0], [.16, 0]]; for (let i = 3; i <= 17; i++) { const a = -Math.PI / 2 + i / 20 * Math.PI; pr.push([Math.cos(a) * .58, .56 + Math.sin(a) * .58]); } pr.push([.15, 1.2], [.15, 1.72]); this.flask = new Vessel({ profile: pr, wall: .028, blob: false }); this.flask.position.y = .53; this.add(this.flask); this.mouth = .53 + 1.72;
    this.path = pipe([[.12, 2.0, 0], [.5, 1.98, 0], [2.42, 1.6, 0], [2.58, 1.5, 0], [2.6, this.tip, 0]], .045); this.add(this.path); const j = new THREE.Group(); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, 1.3, 28, 1, true), glassMat({ side: s, min: .14, edge: .8, color: 0xCDE9F5 })); m.renderOrder = s === THREE.BackSide ? 3 : 8; j.add(m); } [-.65, .65].forEach((y) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .08, 24), mat(0x54655D)); c.position.y = y; j.add(c); }); j.position.set(1.46, 1.79, 0); j.rotation.z = Math.PI / 2 - .196; this.add(j);
    const p = rod(.04, 2.3); p.position.set(1.7, 1.15, -.5); this.add(p); const b = rbox(1, .08, .7, .12, mat(0x43514B, { roughness: .45, metalness: .3 })); b.position.set(1.7, 0, -.45); this.add(b); const c = rod(.03, .5); c.rotation.x = Math.PI / 2; c.position.set(1.7, 1.75, -.27); this.add(c);
    this.stop = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(.17, .13, .2, 24), mat(0x8A5A3C, { roughness: .8 })); st.position.y = this.mouth; this.stop.add(st); this.th = thermometer(1.1); this.th.position.y = 1.93; this.stop.add(this.th); this.add(this.stop); this.bub = new Bubbles(26, .36); this.bub.position.y = .58; this.add(this.bub); this.dr = new Grains(new THREE.SphereGeometry(1, 10, 8), 16, ['#A9D6EA'], { mat: { roughness: .1, flatShading: false } }); this.add(this.dr);
  }
  close(on) { this.stop.visible = on; }
  /** 끓음 f 0~1, 플라스크 액체 높이 h, 받는 액체 높이 y1 */
  run(dt, t, f, h, y1) { this.hp.heat(f); this.th.set(.25 + .65 * f); this.bub.tick(dt, f, h); this.dr.visible = f > .3; if (f > .3) { for (let i = 0; i < 16; i++) { const u = (t * .22 + i / 16) % 1; if (u < .8) { const p = this.path.curve.getPoint(u / .8); this.dr.at(i, p.x, p.y - .02, p.z, .012 + .016 * u); } else { const q = (u - .8) / .2; this.dr.at(i, this.tx, this.tip - q * q * (this.tip - y1), 0, .034); } } this.dr.flush(); } }
}
/** 손에 드는 도구: 뜰채·숟가락. glow = 끌 수 있을 때 노란 테 */
export function ladle(net) {
  const g = new THREE.Group(), R = net ? .5 : .26, h = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 12, 0, TAU, Math.PI / 2, Math.PI / 2), net ? new THREE.MeshStandardMaterial({ color: 0x8FA29A, wireframe: true }) : new THREE.MeshStandardMaterial({ color: 0xC3CBC8, metalness: .85, roughness: .3, side: THREE.DoubleSide })); h.scale.y = net ? .7 : .55; g.add(h); const t = new THREE.Mesh(new THREE.TorusGeometry(R, net ? .03 : .015, 10, 40), steelMat); t.rotation.x = Math.PI / 2; g.add(t);
  const k = rod(.032, 1.5, net ? mat(0x9A7048) : steelMat); k.rotation.z = -.85 * (net ? 1 : 1.05); k.position.set(R + .55, .5, 0); g.add(k); g.glow = new THREE.Mesh(new THREE.TorusGeometry(R + .06, .028, 8, 48), haloRing); g.glow.rotation.x = Math.PI / 2; g.glow.renderOrder = 10; g.glow.visible = false; g.add(g.glow); g.traverse((m) => { if (m.isMesh && m !== g.glow) m.castShadow = true; }); return g;
}
const e3 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** 그릇 v를 st에서 들어 to = {x, y 입구, z, low 물줄기 끝, dx}에 따르고 home으로 돌아옴. t 0~1 → 따른 비율. st·home·to는 {x, y, z} */
export function pourInto(v, t, st, to, home, L0, sm) {
  const f = clamp((t - .28) / .42, 0, 1), H = v.H, z = to.z || 0, lip = { x: to.x - (to.dx ?? .12), y: to.y + .28 }, mx = (a, b, q) => a + (b - a) * q; v.rem = 1 - f;
  if (t < .18) { const q = e3(t / .18), a = Math.sin(q * Math.PI) * .25; v.put(mx(st.x, lip.x - v.R, q), mx(st.y, lip.y - H, Math.min(1, q * 1.25)) + a, mx(st.z, z, q)); }
  else if (t < .78) v.pour(lip.x, lip.y, z, t < .28 ? H + (L0 - H) * e3((t - .18) / .1) : L0 - (L0 + 2.6) * f ** 1.4);
  else { const q = e3((t - .78) / .22); v.pour(lip.x, lip.y, z, -2.6); const a = v.rotation.z, x = v.position.x, y = v.position.y; v.put(mx(x, home.x, q), mx(y, home.y, q), mx(z, home.z, q)); v.rotation.z = a * (1 - q); }
  sm.set(t > .29 && f < .97, lip.x + .05, lip.y, to.low, z); return f;
}
/** 온도계. set(0~1) */
export function thermometer(h = 2.1) { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, h, 16), glassMat({ min: .3 })); o.position.y = h / 2; o.renderOrder = 9; g.add(o); const red = mat(0xD8321E, { roughness: .3 }), b = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), red); b.position.y = .04; g.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 10), red); g.add(c); g.set = (f) => { const l = h * (.2 + .7 * f); c.scale.y = l; c.position.y = .04 + l / 2; }; g.set(.2); return g; }
/** 따르는 물줄기: (x, z)에서 y1 → y0 */
export function stream(col = 0xBFE0EE) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.036, .024, 1, 14), new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: .75, roughness: .05 })); m.renderOrder = 7; m.set = (on, x, y1, y0, z) => { m.visible = on; if (on) { m.scale.y = Math.max(.01, y1 - y0); m.position.set(x, (y1 + y0) / 2, z); } }; m.visible = false; return m; }
/** 김: at(x, y, z), 세기 0~1 */
export class Steam extends THREE.Group {
  constructor(n = 12, w = .5) { super(); this.w = w; this.t = 0; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0 })); s.renderOrder = 12; this.add(s); } }
  tick(dt, f) { this.t += dt; this.visible = f > .01; this.children.forEach((s, i) => { const p = (this.t * .32 + i * .618) % 1, a = i * 2.4; s.position.set(Math.cos(a) * this.w * (.3 + p * .5) + Math.sin(this.t + i) * .06, p * 1.5, Math.sin(a) * this.w * .3); s.scale.setScalar(.25 + p * .7); s.material.opacity = Math.sin(p * Math.PI) * .42 * f; }); }
}
/** 끓는 거품: 반지름 R, 높이 h 안에서 올라옴 */
export class Bubbles extends Grains {
  constructor(n = 26, R = .5) { super(new THREE.SphereGeometry(1, 10, 8), n, ['#FFFFFF'], { mat: { transparent: true, opacity: .75, roughness: .1, flatShading: false, depthWrite: false } }); this.R = R; this.t = 0; this.renderOrder = 6; }
  tick(dt, f, h) { this.t += dt; this.visible = f > .01; if (!this.visible) return; for (let i = 0; i < this.n; i++) { const u = this.u[i], p = (this.t * (.6 + u[3] * .6) + u[2]) % 1, r = Math.sqrt(u[0]) * this.R * (1 - (this.taper || 0) * p), a = u[1] * TAU; this.at(i, Math.cos(a) * r, p * h, Math.sin(a) * r, i < this.n * f ? (.018 + p * .03) * (this.size || 1) : 0); } this.flush(); }
}

/* ───────── 실험실 ───────── */
export class Lab3D {
  constructor(cv, W, o = {}) {
    this.cv = cv; this.W = W; this.o = o; this.t = 0; this.yaw = this.pit = 0; this.zoom = 1; this.cur = null; this.hot = 1; const T = THREE;
    const R = this.R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    const S = this.scene = new T.Scene(), pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .03).texture; S.environmentIntensity = .55; pm.dispose(); this.cam = new T.PerspectiveCamera(17, 1, 2, 400);
    const L = new T.DirectionalLight(0xFFF3DF, 2.3); L.position.set(-5, 9, 6); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -7, right: 7, top: 6, bottom: -5, near: 1, far: 26 }); L.shadow.radius = 6; L.shadow.bias = -.0006; L.shadow.normalBias = .02; S.add(L, new T.HemisphereLight(0xEAF6F4, 0xC9AE86, .9));
    const wood = tex(1024, 512, (c, w, h) => { const r = rnd(3); c.fillStyle = '#C9AA7E'; c.fillRect(0, 0, w, h); for (let p = 0; p < 4; p++) { const y = p * h / 4; c.fillStyle = `hsl(${32 + r() * 5},${36 + r() * 8}%,${61 + r() * 7}%)`; c.fillRect(0, y, w, h / 4); for (let i = 0; i < 46; i++) { const yy = y + r() * h / 4, a = 2 + r() * 7; c.strokeStyle = `rgba(${108 + r() * 30},${72 + r() * 22},36,${.05 + r() * .12})`; c.lineWidth = .6 + r() * 2; c.beginPath(); c.moveTo(0, yy); c.bezierCurveTo(w * .3, yy - a, w * .65, yy + a, w, yy); c.stroke(); } c.fillStyle = 'rgba(80,52,22,.32)'; c.fillRect(0, y, w, 2); } }); wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(7, 6);
    const D = new T.Mesh(new T.PlaneGeometry(80, 40), new T.MeshStandardMaterial({ map: wood, roughness: .5, envMapIntensity: .5 })); D.rotation.x = -Math.PI / 2; D.position.z = 15.6; D.receiveShadow = true; S.add(D);
    // 뒷벽: 작게 그려 늘린 흐린 실험실(창·선반·유리병)
    const wall = tex(320, 128, (c, w, h) => { let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#C6DAD6'); g.addColorStop(1, '#E3EFEB'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.filter = 'blur(1.6px)'; [[34, 34], [76, 34]].forEach(([x, y]) => { g = c.createLinearGradient(0, y, 0, y + 58); g.addColorStop(0, '#F6FCFF'); g.addColorStop(1, '#E2F2EC'); c.fillStyle = '#fff'; c.fillRect(x - 2, y - 2, 42, 62); c.fillStyle = g; c.fillRect(x, y, 38, 58); });
      const r = rnd(9), col = ['#7FB0C6', '#C99A5B', '#8DB58D', '#D6DEDB', '#B97B6A', '#A9C4CF']; for (const y of [66, 92]) { c.fillStyle = '#B79C74'; c.fillRect(212, y, 92, 3); for (let x = 216; x < 298;) { const b = 5 + r() * 6, H = 9 + r() * 12; c.fillStyle = col[Math.floor(r() * 6)]; c.globalAlpha = .75; c.fillRect(x, y - H, b, H); c.fillRect(x + b * .3, y - H - 3, b * .4, 3); c.globalAlpha = 1; x += b + 2 + r() * 5; } } c.filter = 'none'; c.fillStyle = 'rgba(226,238,234,.45)'; c.fillRect(0, 0, w, h); });
    const B = new T.Mesh(new T.PlaneGeometry(22, 8.8), new T.MeshBasicMaterial({ map: wall, toneMapped: false })); B.position.set(0, 3.9, -4.4); S.add(B); [-1, 1].forEach((d) => { const e = B.clone(); e.scale.x = -1; e.material = B.material.clone(); e.material.side = T.DoubleSide; e.position.x = d * 22; S.add(e); }); const up = new T.Mesh(new T.PlaneGeometry(80, 12), new T.MeshBasicMaterial({ color: 0xCFE0DC, toneMapped: false })); up.position.set(0, 14.2, -4.42); S.add(up); this.wall = B; const sk = new T.Mesh(new T.PlaneGeometry(80, .5), new T.MeshBasicMaterial({ color: 0xBFD0CA, toneMapped: false })); sk.position.set(0, .25, -4.38); S.add(sk);
    this.vessels = []; this.ray = new T.Raycaster(); this.v = new V3(); this.orbit(W.cv);
  }
  add(...e) { e.forEach((m) => { this.scene.add(m); m.traverse((n) => { if (n instanceof Vessel) { this.vessels.push(n); if (n.blob) this.scene.add(n.blob); } }); }); return e[0]; }
  /** 화면 틀: 세상 네모(가운데 x, y, 너비 w, 높이 h)를 화면 네모(px)에 맞춤. pitch = 내려다보는 각 */
  frame(w, r, o = {}) { this.to = { x: w.x, y: w.y, z: w.z || 0, p: Math.min(r.w / w.w, r.h / w.h), rx: r.x + r.w / 2, ry: r.y + r.h / 2, a: o.pitch ?? .36 }; if (!this.cur || o.snap) this.cur = { ...this.to }; this.aim(); }
  aim() {
    if (!this.cur) return; const c = this.cur, W = this.W, m = this.cam, H = W.H, d = H / (2 * Math.tan(m.fov * Math.PI / 360) * c.p) / this.zoom, a = clamp(c.a + this.pit, .04, .95), y = this.yaw; m.aspect = W.W / H; m.setViewOffset(W.W, H, W.W / 2 - c.rx, H / 2 - c.ry, W.W, H);
    m.position.set(c.x + Math.sin(y) * Math.cos(a) * d, c.y + Math.sin(a) * d, c.z + Math.cos(y) * Math.cos(a) * d); m.lookAt(c.x, c.y, c.z); m.updateMatrixWorld(); m.updateProjectionMatrix();
  }
  px(x, y, z = 0) { const v = this.v.set(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * this.W.W, y: (1 - v.y) / 2 * this.W.H }; }
  /** 화면 점이 가리키는 곳(깊이 z인 세로 면 위) */
  pick(x, y, z = 0) { this.ray.setFromCamera(new THREE.Vector2(x / this.W.W * 2 - 1, 1 - y / this.W.H * 2), this.cam); const r = this.ray.ray, k = (z - r.origin.z) / r.direction.z; return { x: r.origin.x + r.direction.x * k, y: r.origin.y + r.direction.y * k, z }; }
  /** 길이 1의 화면 크기(px) */
  get u() { return this.cur.p * this.zoom; }
  touch(ms = 300) { this.hot = Math.max(this.hot, ms / 1000); }
  home() { this.yaw = this.y0 || 0; this.pit = 0; this.zoom = 1; this.touch(); this.aim(); }
  orbit(cv) {   // StageKit 다음에 듣도록 한 박자 늦게 등록
    const P = new Map(); let pin = 0; const free = () => !this.o.busy || !this.o.busy();
    setTimeout(() => {
      cv.addEventListener('pointerdown', (e) => { if (!free()) return; P.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 이미 놓음 */ } });
      cv.addEventListener('pointermove', (e) => { const q = P.get(e.pointerId); if (!q) return; if (!free()) { P.clear(); return; } if (P.size === 1) { this.yaw = clamp(this.yaw - (e.clientX - q[0]) * .005, -(this.o.turn || .75), this.o.turn || .75); this.pit = clamp(this.pit + (e.clientY - q[1]) * .004, -.2, .6); cv.style.cursor = 'move'; } q[0] = e.clientX; q[1] = e.clientY; if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) this.zoom = clamp(this.zoom * d / pin, .8, 1.8); pin = d; } this.touch(); this.aim(); });
      for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => { P.delete(e.pointerId); pin = 0; });
      cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(-e.deltaY * .001), .8, 1.8); this.touch(); this.aim(); }, { passive: false });
      cv.addEventListener('dblclick', () => this.home());
    }, 0);
  }
  /** 바뀌는 것이 있을 때만 그림(live) */
  render(dt, live) {
    this.t += dt; const W = this.W, q = Math.min(devicePixelRatio || 1, W.q), c = this.cur, g = this.to; if (!c) return;
    if (this.sw !== W.W || this.sh !== W.H || this.sq !== q) { this.sw = W.W; this.sh = W.H; this.sq = q; this.R.setPixelRatio(q); this.R.setSize(W.W, W.H, false); this.R.shadowMap.needsUpdate = true; this.touch(); live = true; }   // 크기를 바꾸면 화면이 지워지므로 이번 프레임에 꼭 다시 그림
    let mv = 0; for (const k of ['x', 'y', 'z', 'p', 'rx', 'ry', 'a']) { const n = damp(c[k], g[k], 7, dt); mv += Math.abs(n - c[k]) / (k === 'p' || k[0] === 'r' ? 200 : 1); c[k] = Math.abs(g[k] - n) < .0005 ? g[k] : n; } if (mv > 1e-5) { this.touch(100); live = true; } this.aim();
    this.hot -= dt; if (!live && this.hot < 0) return; haloMat.uniforms.uT.value = this.t; this.vessels.forEach((v) => v.sync(this.t)); this.R.render(this.scene, this.cam); if (this.after) this.after(this.R);   // after: 작은 창에 다른 카메라로 한 번 더
  }
}
