// 22-1-3-1-02 열평형 — 3D 모형(통·금속 컵·주전자·네모 수조·생활 속 물체). 길이 1 = 150k px
import { THREE, Grains, mat, glassMat, lathe, rbox, rod, steelMat } from '../../lib/bench3d.js';
import { Vessel, tex } from '../../lib/lab3d.js';
import { me, soft, tube } from '../../lib/heat3d.js';
const TAU = Math.PI * 2, V = THREE.Vector3, YEL = () => new THREE.MeshBasicMaterial({ color: 0xF2B138, side: THREE.BackSide, toneMapped: false });
const lt = (p, a, l, n = 60) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n, a, l);

/** 금속 컵: 앞쪽은 안의 물이 비쳐 보이게 옅게 그림. set(물 높이, 물 색, 노란 테) */
export function cup3(r, h) {
  const g = new THREE.Group(), a = .82, m = new THREE.MeshStandardMaterial({ color: 0xC3CCC9, metalness: .75, roughness: .32, side: THREE.DoubleSide }), w = .05, wall = [[r - .03, 0], [r, .04], [r, h], [r - w, h], [r - w, .05]];
  me(g, lt(wall, a, TAU - a * 2), m); me(g, lathe([[0, 0], [r - .03, 0], [r, .04], [r - w, .05], [0, .05]], 60), m);
  const f = soft(me(g, lt([[r - .02, 0], [r, .04], [r, h]], -a, a * 2, 30), new THREE.MeshStandardMaterial({ color: 0xAEBBB7, metalness: .5, roughness: .3, transparent: true, opacity: .2, depthWrite: false }))); f.renderOrder = 5.6; const rim = me(g, new THREE.TorusGeometry(r - w / 2, w / 2, 10, 70), m, 0, h, 0); rim.rotation.x = Math.PI / 2;
  const v = g.water = new Vessel({ profile: [[0, 0], [r - w - .03, 0], [r - w - .005, .03], [r - w - .005, h - .06]], wall: .01, blob: false, glass: { own: true, min: 0, edge: .02 } }); v.position.y = .05; v.traverse((e) => { if (e.isMesh && e.renderOrder) e.renderOrder = 5.1 + e.renderOrder * .05; }); g.add(v);
  const gl = soft(me(g, lathe([[0, -.03], [r, -.03], [r + .035, .02], [r + .035, h + .03], [r - w, h + .035]], 60), YEL()));
  g.set = (lv, col, a_, glow) => { v.lv = Math.min(h - .1, lv); v.color(col); v.L.u.uA.value = a_; gl.visible = !!glow; }; return g;
}
/** 뚜껑과 온도계 두 개(찬물·뜨거운 물). y는 통 입구에서부터 */
export function lid3(R, dc, dh, cx, C, H) {
  const g = new THREE.Group(); me(g, lathe([[0, 0], [R - .05, 0], [R - .05, .02], [R + .05, .02], [R + .05, .09], [R + .02, .11], [0, .11]], 70), mat(0xEDF1EE, { roughness: .7 }));
  [[cx, C, dc], [0, H, dh]].forEach(([x, c, d]) => { const a = rod(.022, d + .2, mat(0x2B3733, { metalness: .4 })); a.position.set(x, .2 - (d + .2) / 2, 0); const b = rod(.085, .34, mat(c, { roughness: .4 })); b.position.set(x, .3, 0); g.add(a, b); }); return g;
}
/** 주전자: 가운데 바닥이 원점, 부리는 왼쪽 */
export function pot3() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xD3DBD8, metalness: .7, roughness: .25 }), k = mat(0x2F3B36, { roughness: .5 });
  me(g, lathe([[0, 0], [.4, 0], [.46, .05], [.45, .2], [.37, .46], [.25, .56], [0, .58]], 60), m); me(g, lathe([[0, .57], [.23, .57], [.2, .63], [.05, .66], [.05, .7], [.07, .74], [0, .77]], 40), k);
  const s = me(g, tube([[-.38, .16, 0], [-.56, .27, 0], [-.63, .43, 0], [-.74, .53, 0]], .055, 40), m); void s; me(g, tube([[.3, .5, 0], [.36, .84, 0], [0, .98, 0], [-.3, .84, 0], [-.27, .52, 0]], .04, 60), k); return g;
}
export const SPOUT = [-.75, .54];
/** 물줄기: 원점에서 아래로 길이 1 */
export function stream3() { const g = new THREE.Group(), e = soft(me(g, new THREE.CylinderGeometry(.03, .024, 1, 16), new THREE.MeshStandardMaterial({ color: 0x9CC8DC, roughness: .08, transparent: true, opacity: .85 }), 0, -.5, 0)); e.renderOrder = 5.7; return g; }

/** 네모 수조: 폭 w·높이 h·깊이 d. set(물 색, 노란 테) */
export function tank3(w, h, d) {
  const g = new THREE.Group(), lv = h * .82, gm = glassMat({ own: true, min: .13, edge: .6 }), ed = new THREE.MeshStandardMaterial({ color: 0xE9F6F5, roughness: .15, transparent: true, opacity: .8 }), t = .025;
  const wm = new THREE.MeshStandardMaterial({ roughness: .1, transparent: true, opacity: .74, depthWrite: false }), wt = new THREE.MeshStandardMaterial({ roughness: .05, transparent: true, opacity: .85, depthWrite: false }), W = soft(me(g, new THREE.BoxGeometry(w - t * 2, lv, d - t * 2), wm, 0, lv / 2 + t, 0)); W.renderOrder = 4; const top = soft(me(g, new THREE.PlaneGeometry(w - t * 2, d - t * 2), wt, 0, lv + t + .002, 0)); top.rotation.x = -Math.PI / 2; top.renderOrder = 4.2;
  me(g, new THREE.BoxGeometry(w, t, d), mat(0xCFE0DF, { roughness: .3 }), 0, t / 2, 0);
  [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]].forEach(([x, z, l, r], i) => { const e = soft(me(g, new THREE.PlaneGeometry(l, h), gm, x, h / 2, z)); e.rotation.y = [0, Math.PI, Math.PI / 2, -Math.PI / 2][i]; e.renderOrder = i ? 2 : 8; void r; });
  const bar = (x, y, z, a, b, c) => { const e = soft(me(g, new THREE.BoxGeometry(a, b, c), ed, x, y, z)); e.renderOrder = 8.1; };
  for (const x of [-1, 1]) { for (const z of [-1, 1]) bar(x * (w / 2 - t / 2), h / 2, z * (d / 2 - t / 2), t, h, t); bar(x * (w / 2 - t / 2), h, 0, t, t, d); } for (const z of [-1, 1]) bar(0, h, z * (d / 2 - t / 2), w, t, t);
  const sh = soft(me(g, new THREE.PlaneGeometry(w * 1.12, d * 1.25), new THREE.MeshBasicMaterial({ color: 0x5A3D1E, transparent: true, opacity: .16, depthWrite: false }), 0, .004, 0)); sh.rotation.x = -Math.PI / 2;
  g.set = (c, glow) => { wm.color.set(c); wt.color.set(c).lerp(new THREE.Color(0xffffff), .35); ed.color.set(glow ? 0xF2B138 : 0xE9F6F5); ed.opacity = glow ? 1 : .8; }; return g;
}

/* ───────── 생활 속 물체: 길이 1 = 동그라미 반지름 R, 바닥이 y=0 ───────── */
function melon() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ roughness: .38, map: tex(1024, 256, (c) => { c.fillStyle = '#3E9150'; c.fillRect(0, 0, 1024, 256); for (let i = 0; i < 10; i++) { const x = i * 102.4 + 51; c.fillStyle = '#17502B'; c.beginPath(); for (let y = 0; y <= 256; y += 8) c.lineTo(x - 17 + Math.sin(y * .16 + i) * 9 + Math.sin(y * .41 + i * 3) * 5, y); for (let y = 256; y >= 0; y -= 8) c.lineTo(x + 17 + Math.sin(y * .19 + i * 2) * 9 + Math.sin(y * .37 + i) * 5, y); c.fill(); } }) }), e = me(g, new THREE.SphereGeometry(.62, 48, 32), m, 0, .62, 0); e.scale.set(1.1, 1, 1); e.rotation.set(.25, .3, .5); const s = me(g, tube([[-.26, 1.17, .1], [-.32, 1.28, .1], [-.24, 1.36, .12]], .025, 20), mat(0x6B7F3A)); void s; return g; }
/** 계곡물: 돌로 둘러싸인 흐르는 물. 가운데가 원점 */
function creek() {
  const g = new THREE.Group(), RX = 1.95, RZ = .95, bed = soft(me(g, new THREE.CircleGeometry(1, 60), mat(0x4E8FA8, { roughness: .9 }), 0, .02, 0)); bed.rotation.x = -Math.PI / 2; bed.scale.set(RX, RZ, 1);
  const w = soft(me(g, new THREE.CircleGeometry(1, 60), new THREE.MeshStandardMaterial({ color: 0x7CC3DD, roughness: .06, metalness: .1, transparent: true, opacity: .72 }), 0, .26, 0)); w.rotation.x = -Math.PI / 2; w.scale.set(RX, RZ, 1); w.renderOrder = 4;
  const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V(p.getX(i), p.getY(i), p.getZ(i)), k = 1 + Math.sin(v.x * 3.1 + 1) * Math.cos(v.z * 2.7) * .12; p.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } geo.computeVertexNormals();
  const n = 34, C = [0x8B9791, 0x9FA8A2, 0x75827C, 0xAAA79A]; for (let i = 0; i < n; i++) { const a = i / n * TAU, s = .17 + (i * 7 % 5) * .022, e = me(g, geo, mat(C[i * 5 % 4], { roughness: .85 }), Math.cos(a) * (RX + .04), .15, Math.sin(a) * (RZ + .04)); e.scale.set(s * 1.15, s * (Math.sin(a) > .3 ? .95 : 1.35), s); e.rotation.y = i * 1.7; }
  const st = [...Array(9)].map((_, i) => { const e = soft(me(g, new THREE.CapsuleGeometry(.012, .34, 4, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }))); e.rotation.z = Math.PI / 2; e.scale.z = .3; e.renderOrder = 4.3; e.z0 = -.72 + i * .18; e.o = i * .37 % 1; return e; });
  g.tick = (t) => st.forEach((e) => { const u = (e.o + t * .16) % 1, L = RX * Math.sqrt(1 - (e.z0 / RZ) ** 2) - .3; e.position.set(-L + u * L * 2, .275, e.z0); e.material.opacity = Math.sin(u * Math.PI) * .75; }); return g;
}
/** 체온계: 가운데가 원점, 끝(재는 곳)은 오른쪽 */
function thermo() { const g = new THREE.Group(), a = new THREE.Group(), w = mat(0xFBFCFA, { roughness: .3 }); const b = rbox(.86, .26, .14, .07, w); b.position.set(-.3, -.13, 0); a.add(b); const n = me(a, lathe([[.055, 0], [.1, .42], [.1, .46], [0, .46]], 24), w, .56, 0, 0); n.rotation.z = Math.PI / 2; const t = me(a, new THREE.CapsuleGeometry(.05, .16, 6, 16), steelMat ? new THREE.MeshStandardMaterial({ color: 0xC6CFCC, metalness: .85, roughness: .2 }) : w, .64, 0, 0); t.rotation.z = Math.PI / 2; const s = rbox(.4, .15, .02, .02, mat(0xA9CDB9, { roughness: .2 })); s.position.set(-.3, -.075, .115); a.add(s); const k = me(a, new THREE.CylinderGeometry(.055, .055, .03, 24), mat(0x1F6F5C), -.62, 0, .125); k.rotation.x = Math.PI / 2; a.rotation.z = .22; g.add(a); return g; }
/** 사람 윗몸: 왼쪽 겨드랑이가 체온계 끝 자리 */
function body() {
  const g = new THREE.Group(), sk = mat(0xF0C6A4, { roughness: .6 }), sh = mat(0x1F6F5C, { roughness: .8 }), hr = mat(0x3B2F2A, { roughness: .9 }), dk = mat(0x2B2420);
  const t = me(g, lathe([[0, 0], [.5, 0], [.52, .1], [.5, .5], [.53, .82], [.46, 1.0], [.2, 1.1], [0, 1.1]], 60), sh); t.scale.z = .62; me(g, new THREE.CylinderGeometry(.13, .15, .24, 30), sk, 0, 1.16, 0);
  me(g, new THREE.SphereGeometry(.35, 40, 30), sk, 0, 1.55, 0).scale.set(.94, 1.05, .95); const h = me(g, new THREE.SphereGeometry(.375, 40, 24, 0, TAU, 0, 1.62), hr, 0, 1.6, -.04); h.rotation.x = -.42; h.scale.set(.98, 1, 1);
  for (const x of [-1, 1]) { me(g, new THREE.SphereGeometry(.032, 14, 10), dk, x * .12, 1.55, .325); me(g, new THREE.SphereGeometry(.06, 16, 12), sk, x * .33, 1.53, 0); }
  soft(me(g, new THREE.TorusGeometry(.08, .012, 8, 20, 2.2), dk, 0, 1.45, .32)).rotation.z = -Math.PI / 2 - 1.1 + .0 + .0; const arm = (p, r, m) => me(g, tube(p, r, 40), m);
  arm([[-.42, .92, 0], [-.68, .76, .02], [-.8, .5, .06]], .135, sh); arm([[-.8, .52, .06], [-.76, .26, .2], [-.6, .12, .3]], .095, sk); me(g, new THREE.SphereGeometry(.12, 20, 16), sk, -.54, .12, .33); arm([[.42, .92, 0], [.62, .72, .02], [.67, .4, .06]], .135, sh); arm([[.67, .42, .06], [.68, .2, .12], [.62, .08, .18]], .095, sk); me(g, new THREE.SphereGeometry(.12, 20, 16), sk, .6, .1, .2); return g;
}
function fish() {
  const g = new THREE.Group(), a = new THREE.Group(), b = new THREE.SphereGeometry(1, 48, 32), p = b.attributes.position, col = [], A = new THREE.Color(0x527E9C), M = new THREE.Color(0xA9C3D1), D = new THREE.Color(0xF0F5F7), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = x > 0 ? 1 - x * x * .35 : 1; q.copy(A).lerp(M, Math.min(1, Math.max(0, .55 - y * 1.6))).lerp(D, Math.min(1, Math.max(0, -y * 1.8 - .1))); col.push(q.r, q.g, q.b); p.setXYZ(i, x * .82, y * .34 * k, p.getZ(i) * .17 * k); } b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); b.computeVertexNormals(); me(a, b, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .3 }));
  const fin = (pts, x, y, z = 0) => { const s = new THREE.Shape(); pts.forEach(([u, v], i) => (i ? s.lineTo(u, v) : s.moveTo(u, v))); return me(a, new THREE.ExtrudeGeometry(s, { depth: .03, bevelSize: .015, bevelThickness: .012, bevelSegments: 2 }), mat(0x46708C, { roughness: .5 }), x, y, z - .015); };
  fin([[0, .06], [.36, .32], [.28, 0], [.36, -.32], [0, -.06]], .72, 0); fin([[0, 0], [.2, .2], [.46, .06], [.5, 0]], -.24, .29); fin([[0, 0], [.12, -.16], [.26, 0]], .05, -.3); const f = fin([[0, .05], [.26, .1], [.24, -.1], [0, -.05]], -.3, -.06, .17); f.rotation.y = -.2;
  me(a, new THREE.SphereGeometry(.05, 20, 14), mat(0xF5F7F5, { roughness: .2 }), -.6, .07, .1); me(a, new THREE.SphereGeometry(.03, 16, 12), mat(0x16201C, { roughness: .1 }), -.612, .07, .135); const gi = soft(me(a, new THREE.TorusGeometry(.2, .01, 8, 24, 1.7), mat(0x54758A), -.6, 0, .14)); gi.rotation.set(0, .1, -.85); a.rotation.x = -.85; a.position.y = .21; a.scale.setScalar(.82); g.add(a); return g;
}
/** 얼음을 가득 담은 상자. 가운데가 원점 */
function icebox() {
  const g = new THREE.Group(), W = 3.5, D = 1.6, m = mat(0xDDE6E3, { roughness: .5 }), t = .07, h = .42; me(g, new THREE.BoxGeometry(W, .05, D), m, 0, .025, 0); [[0, D / 2, W, t], [0, -D / 2, W, t], [W / 2, 0, t, D + t], [-W / 2, 0, t, D + t]].forEach(([x, z, a, b]) => me(g, new THREE.BoxGeometry(a, h, b), m, x, h / 2, z)); me(g, new THREE.BoxGeometry(W - .1, .36, D - .1), mat(0xB9DDEB, { roughness: .4 }), 0, .2, 0);
  const n = 150, I = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xE3F5FC, roughness: .12, transparent: true, opacity: .86, emissive: 0xA9D8EA, emissiveIntensity: .2 }), n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const u = (i * .618034) % 1, v = (i * .754878) % 1, x = (u - .5) * (W - .4), z = (v - .5) * (D - .35); o.position.set(x, .42 + (i % 3) * .05 + Math.max(0, 1 - ((x - .9) / 1) ** 2) * .22 * (1 - Math.abs(z)), z); o.rotation.set(i * 1.3, i * 2.1, i * .7); o.scale.setScalar(.2 + (i % 4) * .025); o.updateMatrix(); I.setMatrixAt(i, o.matrix); } I.castShadow = I.receiveShadow = true; I.renderOrder = 3; g.add(I); return g;
}
export const LIFE3 = { melon, creek, thermo, body, fish, icep: icebox };
void Grains;
