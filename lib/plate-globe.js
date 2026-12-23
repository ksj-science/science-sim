// 대륙이 움직이는 지구본과 대륙 퍼즐 조각 — 22-2-2-3-01 대륙 이동설, 22-2-2-3-02 화산과 지진의 분포가 함께 씀
import { THREE, tex, mat, lathe, blob } from './lab3d.js';
import { KEYS, ROT, PIECES } from './plates.js';
const DIR = new URL('./assets/earth/', import.meta.url).href, ld = new THREE.TextureLoader(), rad = Math.PI / 180;
const load = (f, srgb, cb) => { const t = ld.load(DIR + f, () => cb && cb()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** 경도·위도 → 지구본 위의 점(지구본 좌표, y = 북극, 경도 0° = +x) */
export const geo = (lon, lat, r = 1) => new THREE.Vector3(Math.cos(lat * rad) * Math.cos(lon * rad), Math.sin(lat * rad), -Math.cos(lat * rad) * Math.sin(lon * rad)).multiplyScalar(r);
/** 조각 k를 시각 u(0 = 판게아, 1 = 지금)에 돌리는 회전 */
export const spin = (k, u) => { const [x, y, z, a] = ROT[k]; return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, z, -y), a * (1 - u)); };
/** 지구본: time(u), mount(0~1 옛 산맥 보이기). 놋쇠 고리와 받침 포함. ball을 돌리면 지구가 돎 */
export function plateGlobe(R, onload, bound) {   // bound: 판의 경계 거리 지도도 씀 → line(보이기 0~1, 굵기 km), band(경계에서 몇 km까지 칠할지)
  const g = new THREE.Group(), ball = g.ball = new THREE.Group(), U = { uM: { value: KEYS.map(() => new THREE.Matrix3()) }, uP: { value: load('plates.png', false, onload) }, uE: { value: load('blue-marble.webp', true, onload) }, uMt: { value: 0 } }; if (bound) { Object.assign(U, { uB: { value: load('bounds.png', false, onload) }, uL: { value: 0 }, uLw: { value: 55 }, uK: { value: 0 } }); U.uB.value.wrapS = THREE.RepeatWrapping; U.uB.value.generateMipmaps = false; U.uB.value.minFilter = THREE.LinearFilter; }
  U.uP.value.minFilter = U.uP.value.magFilter = THREE.NearestFilter; U.uP.value.generateMipmaps = false; U.uE.value.generateMipmaps = false; U.uE.value.minFilter = THREE.LinearFilter;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, envMapIntensity: .8 }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vG; uniform mat3 uM[${KEYS.length}]; uniform sampler2D uP, uE; uniform float uMt;
    ${bound ? 'uniform sampler2D uB; uniform float uL, uLw, uK;' : ''}
    vec2 llUv(vec3 v){ return vec2(atan(-v.z, v.x) / 6.2831853 + .5, asin(clamp(v.y, -1., 1.)) / 3.1415927 + .5); }`).replace('#include <map_fragment>', `vec3 gd = normalize(vG); vec3 gc = mix(vec3(.045, .16, .30), vec3(.06, .22, .37), .5 + .5 * gd.y);
    for (int i = 0; i < ${KEYS.length}; i++) { vec2 q = llUv(uM[i] * gd); vec4 p = textureLod(uP, q, 0.); if (abs(p.r * 255. / 36. - float(i + 1)) < .3) { gc = pow(textureLod(uE, q, 0.).rgb, vec3(.86)) * 1.12; if (p.g > .5) gc = mix(gc, vec3(.72, .05, .03), uMt); } }
    ${bound ? 'float bd = textureLod(uB, llUv(gd), 0.).r * 1020.; if (uK > 0.) gc = mix(gc, vec3(1., .74, .38), smoothstep(uK + 14., uK - 14., bd) * .5); gc = mix(gc, vec3(1., .96, .86), smoothstep(uLw + 14., uLw - 14., bd) * uL);' : ''}
    diffuseColor.rgb = gc;`); };
  const e = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), m); e.castShadow = true; ball.add(e); ball.position.y = R + .42; g.add(ball);
  const br = new THREE.MeshStandardMaterial({ color: 0xC9A24E, metalness: .75, roughness: .32 }), ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.07, .04, 12, 90, Math.PI * 1.06), br); ring.position.y = R + .42; ring.rotation.set(0, Math.PI / 2 * 0, Math.PI * .97); ring.castShadow = true; const st = new THREE.Mesh(lathe([[0, 0], [R * .5, 0], [R * .5, .07], [R * .34, .13], [.1, .2], [.08, .42], [0, .42]], 48), mat(0x6B4A2E, { roughness: .45 })); st.castShadow = true; g.add(ring, st, blob(R * .8));
  g.time = (u) => { KEYS.forEach((k, i) => U.uM.value[i].setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(spin(k, u).invert()))); g.u = u; }; g.mount = (v) => { U.uMt.value = v; }; g.time(1);
  if (bound) { g.line = (v, w = 55) => { U.uL.value = v; U.uLw.value = w; }; g.band = (k) => { U.uK.value = k; }; }
  /** 조각 k의 (지금 경도, 위도)가 시각 u에 있는 곳(지구본 좌표) */
  g.at = (k, lon, lat, u = g.u) => geo(lon, lat, R).applyQuaternion(spin(k, u)); g.R = R; return g;
}
/** 퍼즐 조각(얇은 판). 좌표는 판게아 자리 그대로라 position·rotation이 0이면 제자리 */
let atlas = null;
export function piece(k, SC, h = .16, onload) {
  atlas = atlas || load('pangaea-pieces.webp', true, onload); const P = PIECES[k], [cx, cy, w] = P.box, i = Object.keys(PIECES).indexOf(k), s = new THREE.Shape(P.pts.map((q) => new THREE.Vector2(q[0] * SC, q[1] * SC))), g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: .025, bevelSize: .012, bevelSegments: 2, curveSegments: 1 }), uv = g.attributes.uv, p = g.attributes.position;
  for (let j = 0; j < p.count; j++) uv.setXY(j, (i % 3 + Math.min(.996, Math.max(.004, (p.getX(j) / SC - cx) / w + .5))) / 3, (1 - Math.floor(i / 3) + Math.min(.996, Math.max(.004, (p.getY(j) / SC - cy) / w + .5))) / 2);
  const e = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ map: atlas, roughness: .8 }), mat(0xA98C63, { roughness: .8 })]); e.castShadow = e.receiveShadow = true; e.rotation.x = -Math.PI / 2; const o = new THREE.Group(); o.add(e); o.e = e; o.k = k;
  const eg = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: .02, bevelSize: .055, bevelSegments: 1, curveSegments: 1 }); o.edge = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: 0xF2B138, toneMapped: false })); o.edge.rotation.x = -Math.PI / 2; o.edge.position.y = .01; o.add(o.edge); return o;   // edge: 끌 수 있는 조각의 노란 테두리
}
export const inside = (k, x, y) => { const P = PIECES[k].pts; let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
/** 바다 판(나무 테두리) */
export function tray(w, d) { const g = new THREE.Group(), wd = mat(0x8A6238, { roughness: .6 }), t = tex(512, 340, (c, W, H) => { const q = c.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * .6); q.addColorStop(0, '#5FA3C9'); q.addColorStop(1, '#3B7EA8'); c.fillStyle = q; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.2; for (let i = 1; i < 6; i++) { c.beginPath(); c.arc(W * .5, H * .45, i * 62, 0, 7); c.stroke(); } for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(W * .5, H * .45); c.lineTo(W * .5 + Math.cos(a) * 600, H * .45 + Math.sin(a) * 600); c.stroke(); } }), b = new THREE.Mesh(new THREE.BoxGeometry(w, .1, d), new THREE.MeshStandardMaterial({ map: t, roughness: .4 })); b.position.y = .05; b.receiveShadow = true; g.add(b); [[0, -d / 2, w + .3, .16], [0, d / 2, w + .3, .16], [-w / 2, 0, .16, d], [w / 2, 0, .16, d]].forEach(([x, z, a, c]) => { const e = new THREE.Mesh(new THREE.BoxGeometry(a, .24, c), wd); e.position.set(x, .12, z); e.castShadow = e.receiveShadow = true; g.add(e); }); return g; }
