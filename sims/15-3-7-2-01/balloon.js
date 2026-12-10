// 탭 ①(풍선 실험)·탭 ③(시간 되감기) — Three.js 풍선 장면 하나를 두 탭이 함께 씀. 길이 단위: 1 = 1 cm
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { damp, clamp } from '../../lib/utils.js';

const DEG = Math.PI / 180;
export const STICKER_D = 1.5;                          // 붙임 딱지 지름 (cm) — 늘 같음
// 딱지 사이 중심각 (설계서): 1-2 = 30°, 2-3 = 40°, 1-3 = 60°
export const ANGLE = { '1-2': 30 * DEG, '1-3': 60 * DEG, '2-3': 40 * DEG };
/** 풍선 지름 D(cm)에서 두 딱지 중심 사이 표면 거리(큰 원의 호) = (D ÷ 2) × 중심각(라디안), 소수 첫째 자리 */
export const surfaceCm = (D, pair) => Math.round((D / 2) * ANGLE[pair] * 10) / 10;

// 딱지 1·3: 적도 위 경도 -30°·+30°, 딱지 2: 두 중심각(30°·40°)을 맞춘 위치(구면 삼각법)
function stickerDirs() {
  const r = Math.cos(30 * DEG) / Math.cos(40 * DEG);
  const lam = Math.atan((Math.cos(30 * DEG) * (1 - r)) / (Math.sin(30 * DEG) * (1 + r)));   // ≈ -6.06°
  const phi = -Math.acos(Math.cos(30 * DEG) / Math.cos(lam + 30 * DEG));                     // ≈ -18.64°
  const v = (la, lo) => new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
  const d = { 1: v(0, -30 * DEG), 2: v(phi, lam), 3: v(0, 30 * DEG) };
  // 세 딱지의 가운데가 화면 정면(+z)을 보도록 전체를 돌림(거리는 그대로)
  const c = d[1].clone().add(d[2]).add(d[3]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(c, new THREE.Vector3(0.05, 0.12, 1).normalize());
  for (const k of [1, 2, 3]) d[k].applyQuaternion(q);
  return d;
}
export const DIRS = stickerDirs();
// 번호 없는 장식 딱지(다른 은하) — 위도·경도(°), 색
const DECOR = [[38, -75, '#ff9f43'], [52, 48, '#ffd43b'], [-46, 70, '#ff9f43'], [12, 140, '#ffd43b'], [-28, -128, '#ff9f43']];
// 탭 ③ 은하 8개 (1·2·3은 딱지 자리와 같음)
const GAL_EXTRA = [[40, -60], [48, 55], [-48, 62], [15, 150], [-30, -125]];
export const STICKER_COLOR = { 1: '#ffd43b', 2: '#4dabf7', 3: '#ff922b' };

const fromLatLon = (la, lo) => new THREE.Vector3(Math.cos(la * DEG) * Math.sin(lo * DEG), Math.sin(la * DEG), Math.cos(la * DEG) * Math.cos(lo * DEG));

function stickerTexture(color, num) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2);
  g.fillStyle = color; g.fill();
  g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke();
  if (num) {
    g.fillStyle = '#1b1b1b'; g.font = 'bold 76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(num), S / 2, S / 2 + 4);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function blobTexture(inner, outer) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// 은하 무늬 (나선·타원) — 직접 그림
function galaxyTexture(kind, seed) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const core = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.22);
  core.addColorStop(0, 'rgba(255,244,214,1)'); core.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = core; g.fillRect(0, 0, S, S);
  if (kind === 'spiral') {
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 260; i++) {
        const t = i / 260, a = arm * Math.PI + t * 3.6 * Math.PI / 1.4, r = 6 + t * S * 0.42;
        const x = S / 2 + Math.cos(a) * r + (rnd() - 0.5) * 7, y = S / 2 + Math.sin(a) * r * 0.62 + (rnd() - 0.5) * 6;
        g.fillStyle = `rgba(${170 + rnd() * 80 | 0},${190 + rnd() * 60 | 0},255,${0.55 * (1 - t) + 0.15})`;
        g.beginPath(); g.arc(x, y, 1.2 + rnd() * 1.6, 0, Math.PI * 2); g.fill();
      }
    }
  } else {
    for (let i = 0; i < 380; i++) {
      const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 1.6) * S * 0.4;
      const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * 0.6;
      g.fillStyle = `rgba(255,${210 + rnd() * 40 | 0},${170 + rnd() * 50 | 0},${0.5 * (1 - r / (S * 0.4)) + 0.1})`;
      g.beginPath(); g.arc(x, y, 1 + rnd() * 1.3, 0, Math.PI * 2); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// 위도·경도 격자선(단위 구) — 풍선 표면 = 공간 표시
function gridLines(color, opacity) {
  const pts = [];
  for (let la = -60; la <= 60; la += 30) {
    for (let lo = 0; lo < 360; lo += 6) pts.push(fromLatLon(la, lo), fromLatLon(la, lo + 6));
  }
  for (let lo = 0; lo < 180; lo += 20) {
    for (let la = -84; la < 84; la += 6) {
      pts.push(fromLatLon(la, lo), fromLatLon(la + 6, lo));
      pts.push(fromLatLon(la, lo + 180), fromLatLon(la + 6, lo + 180));
    }
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts.map(p => p.multiplyScalar(1.004)));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
}

export function createBalloon(wrap, { isLocked, onStickerClick, onOrbit }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  wrap.insertBefore(renderer.domElement, wrap.firstChild);
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 'label-layer';
  wrap.appendChild(labelRenderer.domElement);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 900);
  const HOME = new THREE.Vector3(0, 2, 66), TARGET = new THREE.Vector3(0, -2.4, 0);
  camera.position.copy(HOME);
  const controls = new OrbitControls(camera, wrap);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 28; controls.maxDistance = 95;
  controls.target.copy(TARGET);
  controls.update();
  let dirty = true, tween = null;
  controls.addEventListener('change', () => { dirty = true; });
  controls.addEventListener('start', () => { tween = null; onOrbit && onOrbit(); });

  // ───────── 실험실 장면 (탭 ①) ─────────
  const lab = new THREE.Scene();
  lab.background = new THREE.Color('#141c33');
  lab.add(new THREE.HemisphereLight('#d6e2ff', '#2a2035', 0.9));
  const key = new THREE.DirectionalLight('#ffffff', 2.0); key.position.set(-25, 35, 40); lab.add(key);
  const rim = new THREE.DirectionalLight('#9ab8ff', 1.2); rim.position.set(30, 10, -30); lab.add(rim);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // 바닥 그림자(흐린 원)
  const floorY = -19.5;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: blobTexture('rgba(0,0,0,.55)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = floorY; lab.add(shadow);
  const desk = new THREE.Mesh(new THREE.CircleGeometry(60, 64),
    new THREE.MeshStandardMaterial({ color: '#232c48', roughness: 0.9, metalness: 0 }));
  desk.rotation.x = -Math.PI / 2; desk.position.y = floorY - 0.05; desk.visible = false; lab.add(desk);

  const balloon = new THREE.Group(); lab.add(balloon);
  const matHigh = new THREE.MeshPhysicalMaterial({
    color: '#6d28c9', roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.3,
    transparent: true, opacity: 0.95, envMapIntensity: 0.35,
  });
  // 낮음: 광택 반사 없이도 둥글게 보이도록 값싼 Phong 하이라이트
  const matLow = new THREE.MeshPhongMaterial({ color: '#7a35d6', shininess: 60, specular: '#5a4a80', transparent: true, opacity: 0.95 });
  const skinGeo = { high: new THREE.SphereGeometry(1, 72, 48), low: new THREE.SphereGeometry(1, 32, 22) };
  const skin = new THREE.Mesh(skinGeo.high, matHigh);
  balloon.add(skin);
  const grid = gridLines('#f1e4ff', 0.32); balloon.add(grid);
  // 주둥이 매듭(아래쪽)
  const knot = new THREE.Group(); lab.add(knot);
  const kMat = new THREE.MeshStandardMaterial({ color: '#7a3fc0', roughness: 0.5 });
  const neck = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 20, 1, true), kMat); neck.rotation.x = Math.PI; neck.position.y = -0.6; knot.add(neck);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.32, 10, 20), kMat); ring.rotation.x = Math.PI / 2; ring.position.y = -1.45; knot.add(ring);

  // 딱지 1·2·3, 점선 자리, 장식 딱지
  const stickerGeo = new THREE.CircleGeometry(STICKER_D / 2, 32);
  const stickers = {}, slots = {}, btns = {};
  for (const n of [1, 2, 3]) {
    const m = new THREE.Mesh(stickerGeo, new THREE.MeshStandardMaterial({ map: stickerTexture(STICKER_COLOR[n], n), roughness: 0.7, envMapIntensity: 0.15, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.visible = false; lab.add(m); stickers[n] = m;
    const sEl = document.createElement('div'); sEl.className = 'slot3d'; sEl.innerHTML = `<span>${n}</span>`;
    const so = new CSS2DObject(sEl); lab.add(so); slots[n] = so;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'stk3d'; b.dataset.n = n;
    b.setAttribute('aria-label', `딱지 ${n}`); b.textContent = n; b.style.setProperty('--c', STICKER_COLOR[n]);
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.addEventListener('click', e => { e.stopPropagation(); if (!isLocked()) onStickerClick && onStickerClick(n); });
    const bo = new CSS2DObject(b); bo.visible = false; lab.add(bo); btns[n] = bo;
  }
  const decor = DECOR.map(([la, lo, col], i) => {
    const m = new THREE.Mesh(stickerGeo, new THREE.MeshStandardMaterial({ map: stickerTexture(col, 0), roughness: 0.7, envMapIntensity: 0.15, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.userData.dir = fromLatLon(la, lo); m.userData.i = i; lab.add(m); return m;
  });

  // 줄자 (표면을 따라 휜 호)
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#ffe066', roughness: 0.45, emissive: '#5a4300', emissiveIntensity: 0.35 });
  let tapeMesh = null, tapeKey = '';
  // 줄자 이름표: 바깥 상자는 CSS2D가 줄자 가운데에 두고, 안쪽 이름표는 줄자와 직각 방향으로 비켜 놓음(끝 딱지 번호를 가리지 않게)
  const tapeBox = document.createElement('div'); tapeBox.className = 'tape-box';
  const tapeLblEl = document.createElement('div'); tapeLblEl.className = 'l3d tape'; tapeBox.appendChild(tapeLblEl);
  const tapeLbl = new CSS2DObject(tapeBox); tapeLbl.visible = false; lab.add(tapeLbl);
  let tapeSize = null, tapeOff = '';
  const tape = { pair: null, p: 1 };

  // 지름 치수선
  const dimGroup = new THREE.Group(); lab.add(dimGroup);
  const dimMat = new THREE.LineBasicMaterial({ color: '#9fd0ff' });
  const dimLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)]), dimMat);
  const tickGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.6, 0), new THREE.Vector3(0, 0.6, 0)]);
  const tickL = new THREE.Line(tickGeo, dimMat), tickR = new THREE.Line(tickGeo, dimMat);
  const guideMat = new THREE.LineDashedMaterial({ color: '#9fd0ff', dashSize: 0.6, gapSize: 0.5, transparent: true, opacity: 0.55 });
  const guideL = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)]), guideMat);
  const guideR = guideL.clone();
  dimGroup.add(dimLine, tickL, tickR, guideL, guideR);
  const dimEl = document.createElement('div'); dimEl.className = 'l3d dim';
  const dimLbl = new CSS2DObject(dimEl); dimGroup.add(dimLbl);

  // ───────── 우주 장면 (탭 ③) ─────────
  const cosmos = new THREE.Scene();
  cosmos.background = new THREE.Color('#070a16');
  cosmos.add(new THREE.AmbientLight('#8899cc', 0.8));
  const cKey = new THREE.DirectionalLight('#ffffff', 1.2); cKey.position.set(-20, 30, 40); cosmos.add(cKey);
  // 배경 별은 그리지 않음 — 풍선(우주) 바깥에 별이 있으면 '이미 있던 빈 공간 속 폭발'처럼 보이므로(과학 검수)
  const uni = new THREE.Group(); cosmos.add(uni);
  const uMat = new THREE.MeshPhysicalMaterial({ color: '#1b2a5c', roughness: 0.4, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 0.4, side: THREE.DoubleSide });
  const uGeo = { high: new THREE.SphereGeometry(1, 64, 40), low: new THREE.SphereGeometry(1, 28, 18) };
  const uSkin = new THREE.Mesh(uGeo.high, uMat); uni.add(uSkin);
  const uGrid = gridLines('#7fa8ff', 0.35); uni.add(uGrid);
  const galDirs = [DIRS[1], DIRS[2], DIRS[3], ...GAL_EXTRA.map(([la, lo]) => fromLatLon(la, lo))];
  const galaxies = galDirs.map((d, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: galaxyTexture(i % 3 === 1 ? 'elliptical' : 'spiral', i + 1), transparent: true, depthWrite: false, rotation: i * 0.7 }));
    sp.scale.set(2.6, 2.6, 1); sp.userData.dir = d; cosmos.add(sp);
    return sp;
  });
  const galLbls = [0, 1, 2].map(i => {
    const el = document.createElement('div'); el.className = 'l3d gal'; el.textContent = `은하 ${i + 1}`;
    const o = new CSS2DObject(el); cosmos.add(o); return o;
  });
  const bang = new THREE.Sprite(new THREE.SpriteMaterial({ map: blobTexture('rgba(255,250,220,1)', 'rgba(255,200,80,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  cosmos.add(bang);
  const bangEl = document.createElement('div'); bangEl.className = 'l3d bang'; bangEl.textContent = '대폭발';
  const bangLbl = new CSS2DObject(bangEl); bangLbl.position.set(0, -4.5, 0); cosmos.add(bangLbl);
  const uLblEl = document.createElement('div'); uLblEl.className = 'l3d uni'; uLblEl.innerHTML = '풍선 <b>표면</b> = 우주';
  const uLbl = new CSS2DObject(uLblEl); cosmos.add(uLbl);

  // ───────── 상태 ─────────
  let mode = 'lab', quality = 'high';
  let R = 6, Rt = 6;               // 지금 보이는 반지름, 목표 반지름 (탭 ①)
  let D = 12;                      // 표시 지름 (정수)
  let placed = new Set(), slotsOn = true;
  let uS = 1, uSt = 1;             // 탭 ③ 우주 크기 비율(보이는 값, 목표)
  let tPulse = 0;

  function setMode(m) {
    mode = m;
    wrap.dataset.scene = m;
    for (const o of [...Object.values(slots), ...Object.values(btns), tapeLbl, dimLbl]) o.element.style.display = m === 'lab' ? '' : 'none';
    for (const o of [...galLbls, bangLbl, uLbl]) o.element.style.display = m === 'cosmos' ? '' : 'none';
    frontView(true);
    dirty = true;
  }
  function setDiameter(d, instant = false) { D = d; Rt = d / 2; if (instant) R = Rt; dirty = true; }
  function setPlaced(set) { placed = new Set(set); dirty = true; }
  function setSlotsVisible(on) { slotsOn = on; dirty = true; }
  function setTape(pair, animate = true) {
    tape.pair = pair; tape.p = pair && animate ? 0 : 1; tapeKey = ''; dirty = true;
  }
  function setTapeText(html) { if (tapeLblEl.innerHTML !== html) { tapeLblEl.innerHTML = html; tapeSize = null; dirty = true; } }
  function setTapeMode(on) { wrap.classList.toggle('tape-on', on); }
  function setUniverse(s, instant = false) { uSt = Math.max(0, s / 100); if (instant) uS = uSt; dirty = true; }

  function frontView(instant = false) {
    const to = HOME.clone();
    if (instant) { camera.position.copy(to); controls.target.copy(TARGET); controls.update(); tween = null; }
    else tween = { from: camera.position.clone(), to, t: 0 };
    dirty = true;
  }

  // 화면 좌표 (클라이언트)
  const v3 = new THREE.Vector3();
  function toClient(p) {
    const r = renderer.domElement.getBoundingClientRect();
    v3.copy(p).project(camera);
    return { x: r.left + (v3.x + 1) / 2 * r.width, y: r.top + (1 - v3.y) / 2 * r.height };
  }
  function balloonScreen() {
    const c = toClient(new THREE.Vector3(0, 0, 0));
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(Rt);
    const e = toClient(right);
    // 원근으로 실제 윤곽은 조금 더 크지만 손끝 판정에는 충분
    return { x: c.x, y: c.y, r: Math.hypot(e.x - c.x, e.y - c.y) };
  }
  const slotPoint = n => toClient(DIRS[n].clone().multiplyScalar(Rt * 1.01));
  const facing = p => {
    const n = p.clone().normalize(), toCam = camera.position.clone().sub(p).normalize();
    return n.dot(toCam);
  };

  function buildTape() {
    const pair = tape.pair;
    if (!pair) { if (tapeMesh) { lab.remove(tapeMesh); tapeMesh.geometry.dispose(); tapeMesh = null; } tapeLbl.visible = false; return; }
    const key = `${pair}|${R.toFixed(3)}|${tape.p.toFixed(3)}|${quality}`;
    if (key === tapeKey) return;
    tapeKey = key;
    const [a, b] = pair.split('-').map(Number);
    const A = DIRS[a], B = DIRS[b], ang = A.angleTo(B);
    const n = 48, pts = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * tape.p;
      const s1 = Math.sin((1 - t) * ang) / Math.sin(ang), s2 = Math.sin(t * ang) / Math.sin(ang);
      pts.push(A.clone().multiplyScalar(s1).add(B.clone().multiplyScalar(s2)).normalize().multiplyScalar(R + 0.16));
    }
    if (tapeMesh) { lab.remove(tapeMesh); tapeMesh.geometry.dispose(); }
    const curve = new THREE.CatmullRomCurve3(pts);
    tapeMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.17, quality === 'high' ? 8 : 5, false), tapeMat);
    lab.add(tapeMesh);
    const mid = pts[Math.round(n / 2)].clone().normalize().multiplyScalar(R + 0.4);
    tapeLbl.position.copy(mid);
    tapeLbl.visible = tape.p >= 1;
  }

  function placeLab() {
    balloon.scale.setScalar(R);
    knot.position.set(0, -R, 0);
    shadow.scale.setScalar(R * 2.4);
    shadow.material.opacity = clamp(1.1 - (floorY + R) / -20, 0.35, 1);
    for (const n of [1, 2, 3]) {
      const p = DIRS[n].clone().multiplyScalar(R + 0.05);
      const st = stickers[n]; st.position.copy(p); st.lookAt(p.clone().multiplyScalar(2)); st.visible = placed.has(n);
      const f = facing(p);
      slots[n].position.copy(DIRS[n].clone().multiplyScalar(R + 0.1));
      slots[n].visible = slotsOn && !placed.has(n) && f > 0.15;
      btns[n].position.copy(DIRS[n].clone().multiplyScalar(R + 0.1));
      btns[n].visible = placed.has(n) && f > 0.2;
    }
    for (const m of decor) {
      const p = m.userData.dir.clone().multiplyScalar(R + 0.05);
      m.position.copy(p); m.lookAt(p.clone().multiplyScalar(2));
    }
    // 치수선: 카메라 쪽으로 돌린 수평선 (풍선 아래)
    const y = -R - 3.4;
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion); side.y = 0; side.normalize();
    dimLine.geometry.setFromPoints([side.clone().multiplyScalar(-R).setY(y), side.clone().multiplyScalar(R).setY(y)]);
    tickL.position.copy(side.clone().multiplyScalar(-R).setY(y)); tickR.position.copy(side.clone().multiplyScalar(R).setY(y));
    guideL.geometry.setFromPoints([side.clone().multiplyScalar(-R).setY(y + 0.6), side.clone().multiplyScalar(-R).setY(0)]);
    guideR.geometry.setFromPoints([side.clone().multiplyScalar(R).setY(y + 0.6), side.clone().multiplyScalar(R).setY(0)]);
    guideL.computeLineDistances(); guideR.computeLineDistances();
    dimLbl.position.set(0, y - 1.4, 0);
    const txt = `풍선 지름 <b>${D} cm</b>`;
    if (dimEl.innerHTML !== txt) dimEl.innerHTML = txt;
    buildTape();
    if (tape.pair) { tapeLbl.visible = tape.p >= 1 && facing(tapeLbl.position) > 0; if (tapeLbl.visible) placeTapeLabel(); }
  }

  // 장면 안 화면 좌표(px) — 캔버스 크기 캐시 사용(레이아웃을 읽지 않음)
  const v4 = new THREE.Vector3();
  const toLocal = p => { v4.copy(p).project(camera); return { x: (v4.x + 1) / 2 * W, y: (1 - v4.y) / 2 * H }; };
  function placeTapeLabel() {
    const [a, b] = tape.pair.split('-').map(Number), c = [1, 2, 3].find(k => k !== a && k !== b);
    const pa = toLocal(DIRS[a].clone().multiplyScalar(R)), pb = toLocal(DIRS[b].clone().multiplyScalar(R));
    const pc = toLocal(DIRS[c].clone().multiplyScalar(R)), pm = toLocal(tapeLbl.position);
    let dx = pb.x - pa.x, dy = pb.y - pa.y; const L = Math.hypot(dx, dy);
    let nx = 0, ny = -1;
    if (L > 4) { nx = -dy / L; ny = dx / L; }
    if ((pc.x - pm.x) * nx + (pc.y - pm.y) * ny > 0) { nx = -nx; ny = -ny; }   // 세 번째 딱지 반대쪽(삼각형 바깥)으로
    if (!tapeSize || !tapeSize.w) tapeSize = { w: tapeLblEl.offsetWidth, h: tapeLblEl.offsetHeight };
    const off = Math.abs(nx) * tapeSize.w / 2 + Math.abs(ny) * tapeSize.h / 2 + 22;
    const t = `translate(${(nx * off).toFixed(1)}px, ${(ny * off).toFixed(1)}px)`;
    if (t !== tapeOff) { tapeOff = t; tapeLblEl.style.transform = t; }
  }

  function placeCosmos() {
    const Ru = 15 * uS;
    uni.scale.setScalar(Math.max(0.001, Ru));
    uni.visible = Ru > 0.25;
    const fade = clamp((uS - 0.04) / 0.16, 0, 1);         // 아주 작아지면 은하 무늬는 흐려짐
    galaxies.forEach(g => { g.position.copy(g.userData.dir).multiplyScalar(Ru + 0.3); g.material.opacity = fade; g.visible = fade > 0.01; });
    galLbls.forEach((o, i) => { o.position.copy(galDirs[i]).multiplyScalar(Ru + 2.2); o.visible = fade > 0.5 && facing(o.position) > 0; });
    uLbl.position.set(0, Ru + 2.6, 0); uLbl.visible = uS > 0.35;
    const near0 = uS < 0.06;
    const pulse = 1 + 0.12 * Math.sin(tPulse * 3);
    const bs = near0 ? (6 + (0.06 - uS) * 120) * (quality === 'high' ? pulse : 1) : Math.max(0, 3 * (0.2 - uS) / 0.2);
    bang.scale.set(bs, bs, 1); bang.visible = bs > 0.05;
    bangLbl.visible = uSt === 0 && uS < 0.01;
  }

  function applyQuality(q) {
    quality = q;
    skin.material = q === 'high' ? matHigh : matLow;
    skin.geometry = skinGeo[q]; uSkin.geometry = uGeo[q];
    lab.environment = q === 'high' ? envTex : null;
    uMat.clearcoat = q === 'high' ? 0.4 : 0;
    resize();
    tapeKey = ''; dirty = true;
  }

  let W = 0, H = 0;                 // 장면 크기 캐시(매 프레임 clientWidth를 읽어 레이아웃을 강제하지 않도록)
  function resize() {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    W = w; H = h;
    if (!w || !h) return;
    // 낮음: 렌더 해상도를 절반 가까이로(저사양 크롬북 fps)
    const pr = quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : 0.55;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    // 세로로 좁은 화면에서는 풍선이 잘리지 않게 시야를 넓힘
    camera.fov = w / h < 1.1 ? 44 : 36;
    camera.updateProjectionMatrix();
    dirty = true;
  }

  function render(dt, paused) {
    if (!W) return;
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / 0.6);
      const k = 1 - Math.pow(1 - tween.t, 3);
      camera.position.lerpVectors(tween.from, tween.to, k);
      controls.target.copy(TARGET);
      if (tween.t >= 1) tween = null;
      dirty = true;
    }
    controls.update();
    if (mode === 'lab') {
      if (Math.abs(R - Rt) > 0.002) { R = damp(R, Rt, 10, dt); dirty = true; } else if (R !== Rt) { R = Rt; dirty = true; }
      if (tape.pair && tape.p < 1) { tape.p = Math.min(1, tape.p + dt / 0.55); dirty = true; }
      if (dirty) { placeLab(); renderer.render(lab, camera); labelRenderer.render(lab, camera); dirty = false; }
    } else {
      if (Math.abs(uS - uSt) > 0.0005) { uS = damp(uS, uSt, 14, dt); dirty = true; } else if (uS !== uSt) { uS = uSt; dirty = true; }
      if (!paused && quality === 'high' && uS < 0.06) { tPulse += dt; dirty = true; }
      if (dirty) { placeCosmos(); renderer.render(cosmos, camera); labelRenderer.render(cosmos, camera); dirty = false; }
    }
  }

  function setEnabled(on) { controls.enabled = on; }

  resize();
  setMode('lab');
  return {
    setMode, setDiameter, setPlaced, setSlotsVisible, setTape, setTapeText, setTapeMode, setUniverse,
    frontView, applyQuality, resize, render, setEnabled, balloonScreen, slotPoint,
    stickerBtn: n => btns[n].element, stickerVisible: n => btns[n].visible,
    tapeLabelEl: () => tapeLblEl, invalidate: () => { dirty = true; },
    get radius() { return R; },
  };
}
