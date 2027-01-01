// 시작 화면 그림 — 실험 전에 보여 줄 생활 속 장면(단원마다 하나)을 3D로 만들어 그림으로 저장한다. tools/scenes/render.mjs가 띄움
import { THREE, RoomEnvironment, setup, fbm, sm } from './kit.js';
import { A } from './first.js'; import { B } from './s1.js'; import { D } from './s2.js'; import { E } from './s3.js';
const SC = { ...A, ...B, ...D, ...E };
window.draw = async (name, W = 820, H = 820) => {
  const R = window.R || (window.R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })); R.setPixelRatio(1); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.13; document.body.replaceChildren(R.domElement);
  let sd = 77; const rs = () => (sd = (sd * 16807) % 2147483647) / 2147483647, S = new THREE.Scene(); S.add = (...a) => (a.flat(9).forEach((e) => e && THREE.Scene.prototype.add.call(S, e)), S); S.environment = window.E || (window.E = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture); S.environmentIntensity = .28; setup(THREE, { fbm, rs, sm });
  const cam = new THREE.PerspectiveCamera(32, W / H, .1, 200), sun = new THREE.DirectionalLight(0xFFEFD2, 3.5), hemi = new THREE.HemisphereLight(0xCFE8FF, 0xBFA77A, .9); S.add(sun, sun.target, hemi); await SC[name](S, { rs, cam, sun, hemi }); sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -8; c.right = c.top = 8; c.far = 50; sun.position.multiplyScalar(1.5); sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; R.render(S, cam); return R.domElement.toDataURL('image/webp', .86);
};
window.names = Object.keys(SC); window.ok = true;
