// 섬 그리기 — 휴대폰 앱 지도의 섬(대단원)을 3D로 만들어 그림으로 저장한다(tools/islands/render.mjs가 띄움).
//   좌표: 가로 390칸 지도, 39칸 = 길이 1. 직교 카메라가 앞쪽 위에서 내려다봄. y = 0이 물 높이(하늘·우주 섬은 떠 있음).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PROPS, setup } from './props.js';
const U = 39, PT = 44 * Math.PI / 180, SI = Math.sin(PT), CO = Math.cos(PT), GH = .55, V3 = THREE.Vector3;
/* 노이즈 */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; };
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const layout = (n) => { const RH = 158, H = Math.max(560, n * RH + 190), y0 = (H - (n - 1) * RH) / 2, st = []; for (let i = 0; i < n; i++) st.push([i % 2 ? 279 : 111, Math.round(H - y0 - i * RH + 6)]); return { H, st }; };
const C = (h) => new THREE.Color(h);
const LOOK = {
  meadow: { g: ['#6FA645', '#93C254', '#558B3A'], s: '#F0DCA6', r: '#8D8069', p: '#E3C793', base: 'sea' },
  tropic: { g: ['#5FAE4F', '#8CCB57', '#3F8F4B'], s: '#F8E6B4', r: '#9A8A6E', p: '#F2DDA8', base: 'sea' },
  lava: { g: ['#8C7B5B', '#A89367', '#6C6B4A'], s: '#6A5F57', r: '#5B4B44', p: '#C6AD84', base: 'sea' },
  rock: { g: ['#A5A35C', '#C0B26C', '#80904C'], s: '#E7CFA0', r: '#A4775A', p: '#E9CF9F', base: 'sea' },
  crystal: { g: ['#7FB79A', '#A0CDA8', '#6AA39A'], s: '#EFE3D2', r: '#8A83A8', p: '#EFE0CB', base: 'sea' },
  savanna: { g: ['#B7B356', '#D0C267', '#8FA24A'], s: '#F3DDA4', r: '#A98660', p: '#EAD2A0', base: 'sea' },
  sky: { g: ['#7CBB5B', '#A2D46D', '#5CA05A'], s: '#C9B58C', r: '#94806A', p: '#F1E2BC', base: 'sky' },
  snow: { g: ['#EAF2F6', '#FFFFFF', '#CFE0EA'], s: '#B9C7CF', r: '#7F8C99', p: '#C9B79B', base: 'sky' },
  moon: { g: ['#A9A6B8', '#C4C1D0', '#8B889E'], s: '#8A879C', r: '#5E5B78', p: '#E4DFEA', base: 'space' },
  mars: { g: ['#C27A55', '#D99669', '#A45F45'], s: '#99583F', r: '#7A4637', p: '#F0C9A0', base: 'space' },
};
window.layout = layout; window.LOOK = LOOK;
window.draw = async (o, scale = 2) => {   // { k, n, look, land:[큰 소품…], small:[작은 소품…], seed }
  const L = LOOK[o.look], lo = layout(o.n), H = lo.H + (L.base === 'sea' ? 0 : 90), st = lo.st, W = 390, sea = L.base === 'sea', w = W / U, d = H / U / SI, seed = o.seed || 1, rs = (() => { let s = seed * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const R = window.__R || (window.__R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })); R.setPixelRatio(1); R.setSize(W * scale, H * scale); R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .98;
  document.body.innerHTML = ''; document.body.appendChild(R.domElement); const S = new THREE.Scene(), pm = window.__E || (window.__E = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture); S.environment = pm; S.environmentIntensity = L.base === 'space' ? .22 : .26; setup(THREE, { fbm, rs, sm });
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, H / U / 2, -H / U / 2, 1, 200), G0 = new V3(0, 0, 0); cam.position.set(0, SI * 60, CO * 60); cam.lookAt(G0); cam.updateMatrixWorld();
  /* 땅 위(높이 h)의 점 ↔ 지도 칸 */
  const toW = (x, y, h = GH) => [(x - W / 2) / U, (y - H / 2 + h * CO * U) / U / SI], P = st.map(([x, y]) => toW(x, y + 16)), hz = d / 2;
  const path = []; { const c = new THREE.CatmullRomCurve3((P.length > 1 ? P : [[P[0][0] - .1, P[0][1] + 3.4], P[0], [2.2, P[0][1] - 2.6]]).map((p) => new V3(p[0], 0, p[1])), false, 'centripetal'); for (let i = 0; i <= P.length * 40 + 60; i++) { const p = c.getPoint(i / (P.length * 40 + 60)); path.push([p.x, p.z]); } }
  const seg = (x, z) => { let m = 99; for (let i = 0; i < path.length; i += 2) { const a = x - path[i][0], b = z - path[i][1], q = a * a + b * b; if (q < m) m = q; } return Math.sqrt(m); }, stD = (x, z) => { let m = 99; for (const p of P) m = Math.min(m, Math.hypot(x - p[0], z - p[1])); return m; };
  const mg = sea ? .95 : .75, bot = sea ? 1.5 : 5, X0 = w / 2 - mg, Z0 = -hz + 2.6, Z1 = hz - bot;
  const inside = (x, z) => { /* 바닷가까지의 거리(안쪽이 +) */ const zc = (Z0 + Z1) / 2, zl = (Z1 - Z0) / 2, r = 2.5, qx = Math.abs(x) - (X0 - r), qz = Math.abs(z - zc) - (zl - r), sd = Math.min(Math.max(qx, qz), 0) + Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - r; return -sd + (fbm(x * .55 + seed * 9, z * .55 + seed * 3) - .47) * 1.9 + (fbm(x * 2 + seed, z * 2) - .47) * .4; };
  const ground = (x, z) => { const e = inside(x, z), f = Math.min(sm(.35, .95, stD(x, z)), 1), p = sm(.2, .55, seg(x, z)); let y;
    if (sea) { y = e < 0 ? Math.max(-1.6, e * .55) : sm(0, 1.5, e) * GH + (o.cliff ? 0 : 0); } else y = e < 0 ? Math.max(-5.4, -Math.pow(-e, .6) * 9.5 + (fbm(x * 3, z * 3 + e * 4) - .5) * .9 * Math.min(1, -e * 4)) : GH - (1 - sm(0, .5, e)) * .12;
    if (e > .4) y += (fbm(x * .8 + 4, z * .8 + seed) - .47) * .55 * sm(.4, 1.8, e) * f * p + (fbm(x * 5, z * 5) - .47) * .055 * f; if (o.look === 'moon' || o.look === 'mars') for (const c of cr) { const q = Math.hypot(x - c[0], z - c[1]) / c[2]; if (q < 1.5 && e > .1) y += (q < 1 ? (q * q - 1) * .22 + .08 : (1.5 - q) * .16) * c[2] * f * p; }
    return y - (1 - p) * .03 * f; };
  const cr = Array.from({ length: Math.round(d * 1.6) }, () => [(rs() - .5) * w * .9, Z0 + rs() * (Z1 - Z0), .3 + rs() * rs() * .8]);
  /* 땅 */
  const st0 = .036, nx = Math.ceil(w / st0), nz = Math.ceil(d / st0 / 1.1), g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); const ps = g.attributes.position, col = new Float32Array(ps.count * 3), c = new THREE.Color(), t = new THREE.Color(), gA = L.g.map(C), sA = C(L.s), rA = C(L.r), pA = C(L.p); const HM = new Float32Array(ps.count);
  for (let i = 0; i < ps.count; i++) HM[i] = ground(ps.getX(i), ps.getZ(i));
  for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i), y = HM[i], e = inside(x, z); ps.setY(i, y); const q = fbm(x * 1.3 + 8, z * 1.3), q2 = vn(x * 14, z * 14), sl = i > nx + 1 && i < ps.count - nx - 2 ? Math.hypot(HM[i + 1] - HM[i - 1], HM[i + nx + 1] - HM[i - nx - 1]) / (2 * st0) : 0;
    c.copy(gA[0]).lerp(gA[1], sm(.42, .66, q)).lerp(gA[2], sm(.5, .3, q) * .8).multiplyScalar(.9 + q2 * .2); const sandE = sea ? 1 - sm(.42, .78, e + (q - .5) * .8) : 0; t.copy(sA).multiplyScalar(.93 + q2 * .12); if (sea && y < .07) t.multiplyScalar(mix(.72, 1, sm(-.02, .07, y))); c.lerp(t, sandE);
    if (!sea) { const k = sm(.05, -.12, e); t.copy(rA).multiplyScalar(.72 + .5 * fbm(x * 2.2, y * 5 + z) + (Math.sin(y * 9 + fbm(x * 2, z * 2) * 5) * .07)); c.lerp(t, k); } else { t.copy(rA).multiplyScalar(.8 + q2 * .3); c.lerp(t, sm(.75, 1.3, sl) * (e > .2 ? 1 : 0)); }
    const pd = seg(x, z) + (fbm(x * 4, z * 4) - .47) * .22; t.copy(pA).multiplyScalar(.9 + q2 * .16); c.lerp(t, (1 - sm(.24, .36, pd)) * (e > .1 ? 1 : 0)); c.toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const land = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); land.receiveShadow = land.castShadow = true; if (!sea) { land.material.transparent = true; land.material.premultipliedAlpha = true; land.renderOrder = -1; } S.add(land);
  if (sea) land.material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (vY < -.02) discard;'); };
  else land.material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (vY < -3.6) discard; gl_FragColor.a *= smoothstep(-3.5, -1.6, vY); gl_FragColor.rgb *= gl_FragColor.a;'); };
  if (sea) { /* 얕은 바다: 가장자리로 갈수록 투명해져 앱의 바다와 이어짐 */
    const wg = new THREE.PlaneGeometry(w, d, 300, Math.round(300 * d / w)); wg.rotateX(-Math.PI / 2); const wp = wg.attributes.position, a = new Float32Array(wp.count * 4), A = C('#8DEBDD'), B = C('#1FA3BF'), F = C('#FFFFFF');
    for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i), e = -inside(x, z) + (fbm(x * 1.6, z * 1.6) - .5) * .25, k = sm(0, 1.1, e); c.copy(A).lerp(B, k); const f1 = Math.exp(-Math.pow((e - .05) / .06, 2)) * .95, f2 = Math.exp(-Math.pow((e - .33 - (vn(x * 2.4, z * 2.4) - .5) * .2) / .035, 2)) * .5; c.lerp(F, Math.min(1, f1 + f2)); a.set([c.r, c.g, c.b, e < -.12 ? 0 : Math.max((1 - sm(.35, 1.25, e)) * .78, f1, f2 * .9) * sm(0, .5, Math.min(w / 2 - Math.abs(x), hz - Math.abs(z)))], i * 4); }
    wg.setAttribute('color', new THREE.BufferAttribute(a, 4)); const m = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); m.position.y = .015; S.add(m); }
  /* 빛 */
  const sun = new THREE.DirectionalLight(L.base === 'space' ? 0xFFF3E0 : 0xFFEFD2, L.base === 'space' ? 3.3 : 3.5); sun.position.set(-9, 15, 7); sun.castShadow = true; const sc = sun.shadow.camera, m = Math.max(w, d) * .62; sc.left = sc.bottom = -m; sc.right = sc.top = m; sc.near = .1; sc.far = 60; sun.position.multiplyScalar(1.4); sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 4; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; S.add(sun, new THREE.HemisphereLight(L.base === 'space' ? 0x9FB4FF : 0xCDEBFF, L.base === 'space' ? 0x5B4A78 : 0x8A9A5B, .55));
  /* 소품 놓기 */
  const used = P.map((p) => [p[0], p[1] + .25, 1.12]), free = (x, z, r) => inside(x, z) > r * .75 + .3 && used.every((u) => Math.hypot(x - u[0], z - u[1]) > u[2] + r) && seg(x, z) > r * .8 + .22;
  const put = (name, x, z, s = 1, ry = 0, ...a) => { const q = PROPS[name](...a); q.position.set(x, ground(x, z) - .02, z); q.scale.setScalar(s); q.rotation.y = ry; q.traverse((e) => { if (e.isMesh && !e.userData.noShadow) e.castShadow = e.receiveShadow = true; }); S.add(q); return q; };
  if (!o.hero) P.forEach((p) => put('plaza', p[0], p[1])); else for (const [n, x, z, s, ry, ...a] of o.hero) { put(n, x, z, s, ry || 0, ...a); used.push([x, z, s * .85]); }
  const big = o.land.map((q) => (typeof q === 'string' ? { p: q } : q)); let bi = 0; for (let i = 0; i < Math.max(big.length, st.length + 1) && bi < big.length; i++) {   // 역의 반대쪽마다 큰 소품 하나
    const q = big[bi], k = i < st.length ? i : i, sx = i % 2 ? -1 : 1, base = i < st.length ? P[i] : [P[st.length - 1][0], P[st.length - 1][1] - 158 / U / SI * (i - st.length + 1)], r = q.r || 1.1; let best = null; for (let t = 0; t < 260; t++) { const x = sx * (1.7 + rs() * 1.7), z = base[1] + (rs() - .35) * 2.4; if (free(x, z, r * (t < 160 ? 1 : .8))) { best = [x, z]; break; } } if (!best) { bi++; continue; }
    used.push([...best, r]); put(q.p, best[0], best[1], q.s || 1, q.ry ?? (rs() - .5) * .5, ...(q.a || [])); bi++; }
  const area = w * (Z1 - Z0); for (const [name, dens, r, s0, s1, ...a] of o.small) for (let i = 0, k = 0; k < dens * area / 40 && i < 4000; i++) { const x = (rs() - .5) * w, z = Z0 + rs() * (Z1 - Z0), s = mix(s0, s1, rs()), ry = /flag|hut|panel/.test(name) ? (rs() - .5) * .9 : rs() * 6.3; if (!free(x, z, r * s)) continue; used.push([x, z, r * s * .9]); put(name, x, z, s, ry, ...a); k++; }
  /* 풀·조약돌 */
  if (o.grass !== 0) { const n = Math.round(area * (o.grass || 26)), b = new THREE.BufferGeometry(); const v = []; for (let k = 0; k < 5; k++) { const a = k * 1.3, dx = Math.cos(a) * .045, dz = Math.sin(a) * .045; v.push(dx - .016, 0, dz, dx + .016, 0, dz, dx * 2.4, .13 + k * .012, dz * 2.4); } b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const im = new THREE.InstancedMesh(b, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }), n), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(); let k = 0;
    for (let i = 0; i < n * 6 && k < n; i++) { const x = (rs() - .5) * w, z = Z0 + rs() * (Z1 - Z0); if (inside(x, z) < (sea ? .85 : .2) || seg(x, z) < .36 || stD(x, z) < .8 || fbm(x * 1.7, z * 1.7 + 5) < .4) continue; const s = .7 + rs() * .9; M.compose(new V3(x, ground(x, z) - .01, z), Q.setFromEuler(E.set(0, rs() * 6, 0)), new V3(s, s * (.8 + rs() * .5), s)); im.setMatrixAt(k, M); im.setColorAt(k++, c.copy(gA[rs() * 3 | 0]).multiplyScalar(1.15 + rs() * .6)); } im.count = k; im.receiveShadow = true; S.add(im); }
  if (o.sea) for (const [name, x, yy, s, ry] of o.sea) { const [wx, wz] = toW(x, yy < 0 ? H + yy : yy, 0), q = PROPS[name](); q.position.set(wx, 0, wz); q.scale.setScalar(s || 1); q.rotation.y = ry || 0; q.traverse((e) => { if (e.isMesh) e.castShadow = e.receiveShadow = true; }); S.add(q); }
  R.render(S, cam); const url = await new Promise((r) => R.domElement.toBlob((b) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }, 'image/webp', .86)); S.traverse((e) => { if (e.geometry) e.geometry.dispose(); }); return { url, h: H, st, base: L.base };
};
window.ready = true;
