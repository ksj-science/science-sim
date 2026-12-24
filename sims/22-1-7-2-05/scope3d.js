// 3D 굴절 망원경과 관측 마당 — 경통은 지구 자전축에 나란한 축(적도의)을 중심으로 동 → 남 → 서로 돌아감
//   좌표: 가대의 축 = (0, 0, 0), 왼쪽(-x) 동, 뒤쪽(-z) 남, 오른쪽(+x) 서, 위 +y. 길이 1 = 부품 좌표 100
import { Space3D, THREE } from '../../lib/space3d.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { THREE };
const D = Math.PI / 180, V3 = THREE.Vector3;
export const TILT = 37.5 * D, H0 = 1.45, GR = 2.35;   // TILT: 천체가 지나는 길이 남쪽으로 기운 정도(우리나라 위도), H0: 축의 높이, GR: 바닥의 반지름
export const aimDir = (a) => new V3(Math.cos(a * D), Math.sin(a * D) * Math.cos(TILT), -Math.sin(a * D) * Math.sin(TILT));
/** 경통이 천체가 지나는 길에서 남쪽(-)으로 벗어난 각(적위)을 더한 방향 */
export const skyDir = (a, dec = 0) => aimDir(a).multiplyScalar(Math.cos(dec * D)).addScaledVector(new V3(0, Math.sin(TILT), Math.cos(TILT)), Math.sin(dec * D));
export const ROLL = (a) => { const t = Math.min(1, Math.max(0, (a - 82) / 16)); return Math.PI * t * t * (3 - 2 * t); };   // 경통이 반대쪽으로 넘어가면 파인더가 늘 위에 오게 돌림
const M = (color, metalness = .1, roughness = .4, o = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...o });
const col = { white: [0xF3F2EC, .1, .35], dark: [0x2B3036, .4, .45], metal: [0xC5CBD3, .85, .25], glass: [0x2C7FA8, .7, .08], black: [0x15171A, .1, .85] }, mat = (k, o) => M(...col[k], o);
const mesh = (g, geo, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(geo, m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; g.add(e); return e; };
/** x축을 따라 누운 원통: 앞 반지름 a, 뒤 반지름 b, 길이 l */
const rod = (g, a, b, l, m, x = 0, y = 0, z = 0, open = false) => { const e = mesh(g, new THREE.CylinderGeometry(a, b, l, 40, 1, open), m, x, y, z); e.rotation.z = -Math.PI / 2; return e; };
const disc = (g, r, m, x, y = 0) => { const e = mesh(g, new THREE.CircleGeometry(r, 40), m, x, y); e.rotation.y = Math.PI / 2; return e; };
/** 부품(가운데 = 끼우는 자리) */
const PARTS = {
  obj(g) { rod(g, .27, .255, .62, mat('white', { side: THREE.DoubleSide }), .04, 0, 0, true); rod(g, .262, .247, .6, new THREE.MeshStandardMaterial({ color: 0x0A0B0D, roughness: 1, side: THREE.BackSide }), .04, 0, 0, true); rod(g, .25, .25, .1, mat('dark'), -.24); disc(g, .24, mat('glass', { emissive: 0x0F4766, emissiveIntensity: 1 }), .3); rod(g, .275, .275, .04, mat('dark', { side: THREE.DoubleSide }), .34, 0, 0, true); },
  fin(g) { rod(g, .075, .075, .62, mat('white'), -.03); rod(g, .11, .085, .16, mat('white', { side: THREE.DoubleSide }), .32, 0, 0, true); disc(g, .1, mat('glass', { emissive: 0x0F4766, emissiveIntensity: .7 }), .36); rod(g, .055, .055, .16, mat('black'), -.41); for (const x of [-.18, .14]) { rod(g, .1, .1, .05, mat('dark'), x); mesh(g, new THREE.BoxGeometry(.06, .2, .06), mat('dark'), x, -.15); } },
  foc(g) { mesh(g, new THREE.BoxGeometry(.26, .16, .22), mat('metal'), 0, .06); for (const k of [-1, 1]) { const e = mesh(g, new THREE.CylinderGeometry(.1, .1, .1, 30), mat('black'), 0, 0, k * .24), n = mesh(g, new THREE.CylinderGeometry(.045, .045, .12, 20), mat('metal'), 0, 0, k * .16), t = mesh(g, new THREE.TorusGeometry(.085, .016, 8, 30), mat('metal'), 0, 0, k * .29); e.rotation.x = n.rotation.x = Math.PI / 2; } },
  eye(g) { rod(g, .07, .07, .16, mat('metal'), .13); rod(g, .1, .11, .2, mat('dark'), -.03); rod(g, .112, .112, .03, M(0x2FB36A, .1, .5), .03); rod(g, .11, .125, .1, mat('black'), -.17); disc(g, .07, mat('glass', { side: THREE.DoubleSide }), -.225); },
  cap(g) { rod(g, .13, .13, .12, M(0xC23A2E, .05, .55)); },
  fil(g) { rod(g, .3, .3, .14, M(0xE88A2A, .3, .35, { side: THREE.DoubleSide }), 0, 0, 0, true); disc(g, .295, M(0xE88A2A, .5, .2, { side: THREE.DoubleSide, emissive: 0x9A4A08, emissiveIntensity: .5 }), .03); },
  sun(g) { for (const k of [-1, 1]) { const e = mesh(g, new THREE.CylinderGeometry(.15, .15, .03, 36), mat('black', { roughness: .15, metalness: .5 }), k * .18, 0, 0); e.rotation.x = Math.PI / 2; e.scale.z = .82; mesh(g, new THREE.BoxGeometry(.02, .025, .4), mat('dark'), k * .33, .05, -.2); } mesh(g, new THREE.BoxGeometry(.66, .035, .035), mat('dark'), 0, .1); },
};
const AT = { obj: [1.5, 0], fin: [-.46, .36], eye: [-1.46, 0], foc: [-.98, -.22], cap: [-.04, .36], fil: [1.9, 0] };
const env = (sp, k) => { const p = new THREE.PMREMGenerator(sp.r); sp.scene.environment = p.fromScene(new RoomEnvironment(), .04).texture; sp.scene.environmentIntensity = k; p.dispose(); sp.r.toneMapping = THREE.ACESFilmicToneMapping; };
function paving() { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `hsl(36,8%,${66 + r() * 9}%)`; g.fillRect(x * 64, y * 64, 64, 64); } g.strokeStyle = 'rgba(70,64,56,.45)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export function buildScope() {
  const sp = new Space3D(3), sc = sp.scene; env(sp, .55); sp.r.shadowMap.enabled = true; sp.r.shadowMap.type = THREE.PCFSoftShadowMap; sp.amb.intensity = .3;
  const L = sp.add(new THREE.DirectionalLight(0xffffff, 2)); sp.add(L.target); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 }); L.shadow.bias = -.0006; L.shadow.normalBias = .01;
  // 바닥: 돌을 깐 마당과 풀밭 가장자리
  const gr = mesh(sc, new THREE.CylinderGeometry(GR, GR, .08, 90), M(0x5E8148, 0, 1), 0, -H0 - .045), pv = mesh(sc, new THREE.CircleGeometry(GR * .93, 90), new THREE.MeshStandardMaterial({ map: paving(), roughness: .9, metalness: 0, envMapIntensity: .45 }), 0, -H0); pv.rotation.x = -Math.PI / 2; gr.castShadow = pv.castShadow = false; const sw = mesh(sc, new THREE.CircleGeometry(GR, 90), new THREE.ShadowMaterial({ opacity: .4 }), 0, -H0 + .006); sw.rotation.x = -Math.PI / 2; sw.castShadow = false;
  // 삼각대와 가대: 축은 북쪽 하늘(앞쪽 위)을 향함
  const n = new V3(0, Math.sin(TILT), Math.cos(TILT)), hub = n.clone().multiplyScalar(-.62), top = new V3(0, hub.y - .16, hub.z); for (let i = 0; i < 3; i++) { const a = (i * 120 + 90) * D, f = new V3(Math.cos(a) * .82, -H0, hub.z + Math.sin(a) * .82), b = top.clone().add(new V3(Math.cos(a) * .09, 0, Math.sin(a) * .09)), leg = (p, q, r, m) => { const e = mesh(sc, new THREE.CylinderGeometry(r, r, p.distanceTo(q), 14), m); e.position.copy(p).add(q).multiplyScalar(.5); e.quaternion.setFromUnitVectors(new V3(0, 1, 0), q.clone().sub(p).normalize()); }; leg(b, b.clone().lerp(f, .6), .055, mat('dark')); leg(b.clone().lerp(f, .5), f, .036, mat('metal')); mesh(sc, new THREE.SphereGeometry(.06, 16, 10), mat('black'), f.x, -H0 + .03, f.z); }
  mesh(sc, new THREE.CylinderGeometry(.16, .18, .14, 36), mat('dark'), top.x, top.y + .02, top.z); const ax = (r, l, m, k) => { const e = mesh(sc, new THREE.CylinderGeometry(r, r, l, 36), m); e.position.copy(n).multiplyScalar(k); e.quaternion.setFromUnitVectors(new V3(0, 1, 0), n); }; ax(.14, .5, mat('white'), -.6); ax(.155, .06, mat('dark'), -.36); ax(.11, .2, mat('metal'), -.27);
  // 경통
  const eq = sp.add(new THREE.Group()), arm = new THREE.Group(), roll = new THREE.Group(), dc = new THREE.Group(), wt = new THREE.Group(); eq.rotation.x = -TILT; eq.add(arm); arm.add(dc, wt); dc.add(roll); wt.position.z = -.235; mesh(wt, new THREE.CylinderGeometry(.035, .035, .8, 16), mat('metal'), 0, -.44); mesh(wt, new THREE.CylinderGeometry(.13, .13, .2, 36), mat('dark'), 0, -.68); mesh(arm, new THREE.BoxGeometry(.5, .12, .08), mat('dark'), 0, 0, -.235);
  rod(roll, .19, .19, 2.02, mat('white'), .11); rod(roll, .2, .2, .05, mat('dark'), -.88); for (const x of [-.17, .17]) rod(roll, .212, .212, .07, mat('dark'), x); rod(roll, .075, .075, .3, mat('metal'), -1.1); rod(roll, .1, .1, .1, mat('dark'), -1.24);
  const P = {}; for (const k in AT) { const g = P[k] = new THREE.Group(); PARTS[k](g); g.position.set(AT[k][0], AT[k][1], 0); roll.add(g); g.traverse((e) => { if (e.isMesh) e.userData.o = e.material; }); }
  const ghost = new THREE.MeshStandardMaterial({ color: 0xBFD6EE, transparent: true, opacity: .2, depthWrite: false });
  return { sp, plane: new THREE.Plane(n.clone(), 0), pose({ a, dec = 0, put, cap, fil, day }) {
    arm.rotation.z = a * D; dc.rotation.y = -dec * D; const f = Math.cos(ROLL(a)); wt.scale.y = Math.abs(f) < .02 ? .02 : f; roll.rotation.x = ROLL(a); P.cap.visible = !!cap; P.fil.visible = !!fil;
    for (const k of ['obj', 'fin', 'eye', 'foc']) { const on = put.includes(k); P[k].traverse((e) => { if (e.isMesh) { e.material = on ? e.userData.o : ghost; e.castShadow = on; } }); }
    if (day) { L.position.copy(day).multiplyScalar(8); L.color.set(0xFFF3DC); L.intensity = 3.6; sc.environmentIntensity = .5; sp.amb.intensity = 0; pv.material.envMapIntensity = .12; } else { L.position.set(-3, 5, 5); L.color.set(0xC4D4FF); L.intensity = 1.3; sc.environmentIntensity = .4; sp.amb.intensity = .3; pv.material.envMapIntensity = .45; }
  } };
}
/** 끌 도구 그림: 부품마다 한 번 그려 둠 */
const TH = {}; let ts = null;
export function thumbs(k) {
  if (TH[k]) return TH[k]; if (!ts) { ts = new Space3D(1.05); env(ts, 1); const l = ts.add(new THREE.DirectionalLight(0xffffff, 2.2)); l.position.set(2, 5, 6); Object.assign(ts.view, { x: 0, y: 0, R: 122, yaw: k === 'sun' ? 0 : 28, pitch: 16 }); }
  const g = ts.add(new THREE.Group()); PARTS[k](g); const R = { obj: .46, fin: .52, eye: .3, foc: .36, cap: .2, fil: .36, sun: .42 }[k]; g.scale.setScalar(.92 / R); ts.view.yaw = { sun: 14, fil: 52, cap: 38 }[k] || 28; ts.view.R = 122; ts.place(); const e = document.createElement('canvas'); e.width = e.height = 256; const x = e.getContext('2d'); x.translate(128, 128); ts.key = ''; ts.draw(x, 1, k); ts.scene.remove(g); return (TH[k] = e);
}
