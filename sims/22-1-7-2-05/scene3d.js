// 3D 관측 마당과 굴절 망원경 (Three.js) — 부품 고르기, 경통 방향, 장치 끼우기, 하늘(낮·저녁·밤)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DEG, BODIES, SUN_AT_DUSK, BRIGHT_STARS, DIRS8_SHORT, vec, rng } from './model.js';

const SKY_R = 90;
const PIVOT_Y = 1.36;
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function glowTex(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,240,200,0.4)') {
  return canvasTex(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, inner); r.addColorStop(0.18, inner); r.addColorStop(0.32, mid); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
}
function textSprite(text, color = '#ffffff', bg = 'rgba(10,16,36,0.55)') {
  const tex = canvasTex(160, 80, (g, w, h) => {
    g.font = '700 44px Pretendard, "Noto Sans KR", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width + 28;
    g.fillStyle = bg; g.beginPath(); g.roundRect((w - tw) / 2, 8, tw, h - 16, 18); g.fill();
    g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 2);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  s.scale.set(4.4, 2.2, 1);
  return s;
}

export class Scene3D {
  constructor(container, opts) {
    this.el = container;
    this.opts = opts;
    this.quality = 'high';
    this.paused = false;
    this.dirty = true;
    this.az = 180; this.alt = 35;
    this.hover = null;
    this.partsMode = false;
    this.highlight = null; this.highlightUntil = 0;
    this.flashUntil = 0;
    this.camTween = null;
    this.t = 0;

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.domElement.className = 'gl';
    container.appendChild(r.domElement);

    const scene = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.6;

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.05, 400);
    this.camera.position.set(-1.9, 1.95, -1.55);
    const ctl = this.controls = new OrbitControls(this.camera, r.domElement);
    ctl.target.set(0.05, 1.25, 0.25);
    ctl.enableDamping = true; ctl.dampingFactor = 0.09;
    ctl.minDistance = 0.9; ctl.maxDistance = 9;
    ctl.maxPolarAngle = Math.PI * 0.495;
    ctl.enablePan = false;
    ctl.addEventListener('change', () => { this.dirty = true; });
    ctl.addEventListener('start', () => { this.camTween = null; });

    this._buildSky();
    this._buildGround();
    this._buildScope();
    this._buildLights();
    this._buildLabels();
    this._bindPointer();
    this.setScene('day');
    this.setPointing(180, 35);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
    this._last = performance.now();
    const loop = now => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this._last) / 1000); this._last = now;
      this._frame(dt, now);
    };
    requestAnimationFrame(loop);
  }

  // ── 하늘 ─────────────────────────────
  _buildSky() {
    const u = this.skyU = {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, ground: { value: new THREE.Color() },
      glowDir: { value: new THREE.Vector3(0, 0, 1) }, glowCol: { value: new THREE.Color() }, glowK: { value: 0 },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunK: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top, horizon, ground, glowCol, glowDir, sunDir; uniform float glowK, sunK; varying vec3 vP;
        void main(){ vec3 d = normalize(vP); float h = d.y;
          vec3 c = mix(horizon, top, pow(clamp(h,0.0,1.0), 0.55));
          float g = pow(max(dot(normalize(vec3(d.x,0.0,d.z)), glowDir), 0.0), 3.0) * pow(1.0-clamp(h,0.0,1.0), 6.0);
          c += glowCol * g * glowK;
          float s = max(dot(d, sunDir), 0.0);
          c += vec3(1.0,0.97,0.88) * (pow(s, 24.0)*0.35 + pow(s, 400.0)*0.8) * sunK;
          if (h < 0.0) c = mix(c, ground, clamp(-h*12.0, 0.0, 1.0));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 48, 24), mat);
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);

    // 별 (맨눈 하늘 창과 같은 목록)
    const n = BRIGHT_STARS.length, pos = new Float32Array(n * 3), size = new Float32Array(n), col = new Float32Array(n * 3), mag = new Float32Array(n), ph = new Float32Array(n);
    BRIGHT_STARS.forEach((s, i) => {
      const p = vec(s.az, s.alt);
      pos.set([p[0] * (SKY_R - 2), p[1] * (SKY_R - 2), p[2] * (SKY_R - 2)], i * 3);
      size[i] = Math.max(1.2, 4.6 - s.mag * 0.75);
      const c = s.tint < 0.2 ? [1, 0.85, 0.7] : s.tint > 0.8 ? [0.78, 0.86, 1] : [1, 1, 0.97];
      col.set(c, i * 3); mag[i] = s.mag; ph[i] = s.tint * 40;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
    g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    this.starU = { time: { value: 0 }, limit: { value: 5 }, px: { value: 1 } };
    const sm = new THREE.ShaderMaterial({
      uniforms: this.starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float size; attribute float mag; attribute float ph; attribute vec3 color; uniform float time, limit, px;
        varying vec3 vC; varying float vA;
        void main(){ vC = color; float tw = 0.82 + 0.18*sin(time*2.3 + ph);
          vA = mag < limit ? clamp((limit - mag)/2.2, 0.0, 1.0) * tw : 0.0;
          gl_PointSize = size * px; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord-0.5; float d = length(q);
        float a = smoothstep(0.5, 0.0, d); a = a*a; if (vA*a < 0.01) discard; gl_FragColor = vec4(vC, vA*a); }`,
    });
    this.stars = new THREE.Points(g, sm);
    this.stars.renderOrder = -9;
    this.scene.add(this.stars);

    // 천체
    this.sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,248,1)', 'rgba(255,236,170,0.35)'), depthWrite: false, transparent: true, fog: false }));
    this.sunSprite.scale.set(16, 16, 1);
    this.moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, transparent: true, fog: false }));
    this.moonSprite.scale.set(7.5, 7.5, 1);
    this.moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(200,210,255,0.0)', 'rgba(200,210,255,0.12)'), depthWrite: false, transparent: true, fog: false }));
    this.moonGlow.scale.set(16, 16, 1);
    this.jupSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,250,235,1)', 'rgba(255,240,210,0.3)'), depthWrite: false, transparent: true, fog: false }));
    this.jupSprite.scale.set(3.4, 3.4, 1);
    this.satSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,236,190,1)', 'rgba(255,225,160,0.28)'), depthWrite: false, transparent: true, fog: false }));
    this.satSprite.scale.set(2.5, 2.5, 1);
    this.ringSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (c, w) => {
      c.strokeStyle = 'rgba(255,214,90,1)'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 8, 0, Math.PI * 2); c.stroke();
    }), depthWrite: false, depthTest: false, transparent: true, fog: false }));
    this.ringSprite.scale.set(7, 7, 1); this.ringSprite.visible = false;
    const place = (s, az, alt, r = SKY_R - 6) => { const p = vec(az, alt); s.position.set(p[0] * r, p[1] * r, p[2] * r); };
    place(this.sunSprite, BODIES.sun.az, BODIES.sun.alt);
    place(this.moonSprite, BODIES.moon.az, BODIES.moon.alt, SKY_R - 7);
    place(this.moonGlow, BODIES.moon.az, BODIES.moon.alt, SKY_R - 6);
    place(this.jupSprite, BODIES.jupiter.az, BODIES.jupiter.alt);
    place(this.satSprite, BODIES.saturn.az, BODIES.saturn.alt);
    for (const s of [this.sunSprite, this.moonGlow, this.moonSprite, this.jupSprite, this.satSprite, this.ringSprite]) { s.renderOrder = -8; this.scene.add(s); }
    this._place = place;

    // 방위 글자
    this.dirLabels = new THREE.Group();
    DIRS8_SHORT.forEach((t, k) => {
      const s = textSprite(t, k === 4 ? '#ffe07a' : '#ffffff', 'rgba(6,10,26,0.82)');
      const p = vec(k * 45, 0);
      s.position.set(p[0] * 20, 1.1, p[2] * 20); s.scale.set(3.3, 1.65, 1);
      this.dirLabels.add(s);
    });
    this.scene.add(this.dirLabels);
  }
  setMoonTexture(canvas) {
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
    this.moonSprite.material.map = t; this.moonSprite.material.needsUpdate = true; this.dirty = true;
  }

  // ── 땅 ─────────────────────────────
  _buildGround() {
    const grass = canvasTex(256, 256, (g, w) => {
      const r = rng(3);
      g.fillStyle = '#56713f'; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 2600; i++) {
        const x = r() * w, y = r() * w, l = 30 + r() * 30;
        g.fillStyle = `hsla(${88 + r() * 22},${35 + r() * 20}%,${l}%,0.35)`; g.fillRect(x, y, 1.5, 3 + r() * 3);
      }
    });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(40, 40); grass.anisotropy = 4;
    this.grassMat = new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95, metalness: 0 });
    const gm = new THREE.Mesh(new THREE.CircleGeometry(80, 48), this.grassMat);
    gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true; this.scene.add(gm);

    const tiles = canvasTex(256, 256, (g, w) => {
      const r = rng(8);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const l = 66 + r() * 10; g.fillStyle = `hsl(30,6%,${l}%)`; g.fillRect(x * 64, y * 64, 64, 64);
        for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(x * 64 + r() * 64, y * 64 + r() * 64, 2, 2); }
      }
      g.strokeStyle = 'rgba(70,60,50,0.55)'; g.lineWidth = 2;
      for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, w); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); }
    });
    tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(3, 3); tiles.anisotropy = 4;
    const pave = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.85 }));
    pave.rotation.x = -Math.PI / 2; pave.position.y = 0.005; pave.receiveShadow = true; this.scene.add(pave);
    const curb = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.05, 6, 64), new THREE.MeshStandardMaterial({ color: 0x9c9890, roughness: 0.9 }));
    curb.rotation.x = -Math.PI / 2; curb.position.y = 0.02; this.scene.add(curb);

    // 둘레 나무·학교 건물
    const r = rng(77);
    const trunk = new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: 1 });
    this.leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5a2c, roughness: 1 });
    const treeG = new THREE.ConeGeometry(1, 2.4, 7), trunkG = new THREE.CylinderGeometry(0.12, 0.16, 1, 6);
    for (let i = 0; i < 46; i++) {
      const az = r() * 360; if (Math.abs(((az - 318 + 540) % 360) - 180) < 16) continue;
      const d = 22 + r() * 14, s = 1.4 + r() * 1.6, p = vec(az, 0);
      const t = new THREE.Mesh(treeG, this.leafMat); t.scale.set(s, s * (0.9 + r() * 0.6), s);
      t.position.set(p[0] * d, 1 + s * 1.2, p[2] * d);
      const tr = new THREE.Mesh(trunkG, trunk); tr.position.set(p[0] * d, 0.5, p[2] * d);
      this.scene.add(t, tr);
    }
    this.bldMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.9 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(22, 7, 7), this.bldMat);
    const p = vec(318, 0); b.position.set(p[0] * 40, 3.5, p[2] * 40); b.lookAt(0, 3.5, 0); this.scene.add(b);
    this.winMat = new THREE.MeshStandardMaterial({ color: 0x4d6a86, roughness: 0.3, emissive: 0x000000 });
    for (let k = 0; k < 2; k++) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(19, 1, 0.1), this.winMat);
      w.position.set(0, -1.2 + k * 2.6, 3.56); b.add(w);
    }
    this.scene.fog = new THREE.Fog(0xbfd6ee, 40, 110);
  }

  // ── 망원경 ───────────────────────────
  _buildScope() {
    this.pickables = [];
    this.partMats = {};
    const mats = id => {
      if (!this.partMats[id]) this.partMats[id] = [];
      return m => { this.partMats[id].push(m); return m; };
    };
    const std = (id, p) => mats(id)(new THREE.MeshStandardMaterial(p));
    const add = (parent, geo, mat, id, pos, rot) => {
      const m = new THREE.Mesh(geo, mat);
      if (pos) m.position.set(...pos);
      if (rot) m.rotation.set(...rot);
      m.castShadow = true; m.receiveShadow = true;
      if (id) { m.userData.part = id; this.pickables.push(m); }
      parent.add(m); return m;
    };
    const cylZ = (r1, r2, len, seg = 32, open = false) => { const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1, open); g.rotateX(Math.PI / 2); return g; };
    const cylX = (r, len, seg = 24) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateZ(Math.PI / 2); return g; };

    const root = this.scopeRoot = new THREE.Group(); this.scene.add(root);
    // 삼각대
    const legMat = std('tripod', { color: 0xc9ced6, metalness: 0.85, roughness: 0.3 });
    const legTop = std('tripod', { color: 0x2b2f36, metalness: 0.4, roughness: 0.5 });
    for (let k = 0; k < 3; k++) {
      const a = k * 2 * Math.PI / 3 + Math.PI / 6;
      const top = new THREE.Vector3(Math.cos(a) * 0.08, 1.0, Math.sin(a) * 0.08);
      const foot = new THREE.Vector3(Math.cos(a) * 0.62, 0.0, Math.sin(a) * 0.62);
      const mid = top.clone().lerp(foot, 0.5);
      const len = top.distanceTo(foot);
      const up = add(root, new THREE.CylinderGeometry(0.024, 0.024, len * 0.55, 12), legTop, 'tripod');
      up.position.copy(top.clone().lerp(foot, 0.27)); up.lookAt(foot); up.rotateX(Math.PI / 2);
      const lo = add(root, new THREE.CylinderGeometry(0.017, 0.017, len * 0.55, 12), legMat, 'tripod');
      lo.position.copy(top.clone().lerp(foot, 0.72)); lo.lookAt(foot); lo.rotateX(Math.PI / 2);
      add(root, new THREE.SphereGeometry(0.03, 12, 8), legTop, 'tripod', [foot.x, 0.02, foot.z]);
      void mid;
    }
    const tray = add(root, new THREE.CylinderGeometry(0.2, 0.2, 0.015, 3), legTop, 'tripod', [0, 0.48, 0]);
    tray.rotation.y = Math.PI / 6;
    add(root, new THREE.CylinderGeometry(0.11, 0.12, 0.06, 32), legTop, 'tripod', [0, 1.0, 0]);

    // 가대 (적도의 모양, 방위로 돌아감)
    const yaw = this.yaw = new THREE.Group(); yaw.position.y = 1.03; root.add(yaw);
    const white = std('mount', { color: 0xf2f2ee, metalness: 0.1, roughness: 0.35 });
    const dark = std('mount', { color: 0x30343b, metalness: 0.5, roughness: 0.4 });
    add(yaw, new THREE.CylinderGeometry(0.085, 0.09, 0.07, 32), white, 'mount', [0, 0.035, 0]);
    const polar = add(yaw, new THREE.BoxGeometry(0.12, 0.13, 0.3), white, 'mount', [0, 0.17, -0.02]);
    polar.rotation.x = -37 * DEG;
    add(yaw, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 20), dark, 'mount', [0, 0.27, -0.14], [Math.PI / 2 - 37 * DEG, 0, 0]);
    add(yaw, cylX(0.055, 0.2), white, 'mount', [0, PIVOT_Y - 1.03, 0]);
    add(yaw, cylX(0.058, 0.02), dark, 'mount', [0.1, PIVOT_Y - 1.03, 0]);
    // 균형추 막대(아래로)
    const cw = new THREE.Group(); cw.position.set(-0.1, PIVOT_Y - 1.03, 0); cw.rotation.z = 0.62; yaw.add(cw);
    const cwMat = std('counterweight', { color: 0xd6d9de, metalness: 0.95, roughness: 0.18 });
    const cwW = std('counterweight', { color: 0x3a3e45, metalness: 0.6, roughness: 0.35 });
    add(cw, new THREE.CylinderGeometry(0.012, 0.012, 0.5, 12), cwMat, 'counterweight', [0, -0.25, 0]);
    add(cw, new THREE.CylinderGeometry(0.065, 0.065, 0.085, 28), cwW, 'counterweight', [0, -0.36, 0]);
    add(cw, new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12), cwMat, 'counterweight', [0, -0.505, 0]);

    // 경통 (고도로 돌아감) — 앞 = +Z
    const pitch = this.pitch = new THREE.Group(); pitch.position.y = PIVOT_Y - 1.03; yaw.add(pitch);
    const TY = 0.135;
    add(pitch, new THREE.BoxGeometry(0.045, 0.02, 0.38), dark, 'mount', [0, 0.065, 0]);
    const tubeMat = std('tube', { color: 0x16181c, metalness: 0.35, roughness: 0.32, envMapIntensity: 1 });
    add(pitch, cylZ(0.055, 0.055, 0.84, 40), tubeMat, 'tube', [0, TY, 0]);
    const ringMat = std('tube', { color: 0xeeeeea, metalness: 0.2, roughness: 0.35 });
    for (const z of [-0.13, 0.15]) {
      add(pitch, cylZ(0.063, 0.063, 0.03, 32), ringMat, 'tube', [0, TY, z]);
      add(pitch, new THREE.BoxGeometry(0.02, 0.06, 0.03), ringMat, 'tube', [0, TY - 0.07, z]);
    }
    const shieldMat = std('objective', { color: 0xf4f4f1, metalness: 0.15, roughness: 0.3 });
    this.shieldMat = shieldMat;
    add(pitch, cylZ(0.068, 0.066, 0.3, 40, true), shieldMat, 'objective', [0, TY, 0.53]).material.side = THREE.DoubleSide;
    add(pitch, cylZ(0.0655, 0.0655, 0.29, 32, true), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1, side: THREE.BackSide }), null, [0, TY, 0.53]);
    const lensMat = std('objective', { color: 0x0c2a3a, metalness: 0.9, roughness: 0.04, envMapIntensity: 2.2 });
    add(pitch, new THREE.CircleGeometry(0.058, 40), lensMat, 'objective', [0, TY, 0.43]);
    add(pitch, cylZ(0.061, 0.061, 0.025, 32), std('objective', { color: 0x222222, metalness: 0.4, roughness: 0.5 }), 'objective', [0, TY, 0.425]);
    add(pitch, cylZ(0.058, 0.058, 0.03, 32), ringMat, 'tube', [0, TY, -0.425]);
    // 초점 조절 장치
    const focMat = std('focuser', { color: 0xe8e8e4, metalness: 0.25, roughness: 0.35 });
    const knobMat = std('focuser', { color: 0x1c1c1c, metalness: 0.3, roughness: 0.6 });
    add(pitch, new THREE.BoxGeometry(0.075, 0.06, 0.09), focMat, 'focuser', [0, TY - 0.03, -0.48]);
    const draw = this.drawtube = add(pitch, cylZ(0.027, 0.027, 0.09, 24), std('focuser', { color: 0xbfc4cc, metalness: 0.95, roughness: 0.2 }), 'focuser', [0, TY, -0.52]);
    this.knobs = [];
    for (const sx of [-1, 1]) {
      const k = add(pitch, cylX(0.022, 0.032, 24), knobMat, 'focuser', [sx * 0.058, TY - 0.045, -0.48]);
      add(pitch, cylX(0.012, 0.03, 12), focMat, 'focuser', [sx * 0.04, TY - 0.045, -0.48]);
      this.knobs.push(k);
    }
    // 접안렌즈 (경통 뒤 끝에 곧게 꽂음)
    const ep = this.eyepiece = new THREE.Group(); ep.position.set(0, TY, -0.565); pitch.add(ep);
    const chrome = std('eyepiece', { color: 0xd9dde3, metalness: 1, roughness: 0.15 });
    const epBody = std('eyepiece', { color: 0x1b1d21, metalness: 0.4, roughness: 0.45 });
    const rubber = std('eyepiece', { color: 0x0e0e0e, metalness: 0, roughness: 0.9 });
    add(ep, cylZ(0.017, 0.017, 0.04, 20), chrome, 'eyepiece', [0, 0, -0.02]);
    this.epBody = add(ep, cylZ(0.024, 0.022, 0.06, 24), epBody, 'eyepiece', [0, 0, -0.07]);
    add(ep, cylZ(0.026, 0.024, 0.035, 24), rubber, 'eyepiece', [0, 0, -0.115]);
    this.epBand = add(ep, cylZ(0.0245, 0.0245, 0.008, 24), std('eyepiece', { color: 0x2fb36a, roughness: 0.5 }), 'eyepiece', [0, 0, -0.06]);
    // 달 필터 (접안렌즈 아래쪽에 끼우는 초록빛 테)
    this.moonFilter = add(ep, cylZ(0.0205, 0.0205, 0.012, 20), new THREE.MeshStandardMaterial({ color: 0x6f9c86, metalness: 0.5, roughness: 0.25 }), null, [0, 0, -0.002]);
    // 파인더
    const finderMat = std('finder', { color: 0xf0f0ec, metalness: 0.15, roughness: 0.35 });
    const finderDark = std('finder', { color: 0x1d1f24, metalness: 0.4, roughness: 0.45 });
    const FY = TY + 0.115;
    for (const z of [-0.28, -0.14]) {
      add(pitch, new THREE.BoxGeometry(0.018, 0.07, 0.022), finderDark, 'finder', [0, TY + 0.075, z]);
      add(pitch, cylZ(0.026, 0.026, 0.018, 20), finderDark, 'finder', [0, FY, z]);
    }
    add(pitch, cylZ(0.019, 0.019, 0.24, 24), finderMat, 'finder', [0, FY, -0.21]);
    add(pitch, cylZ(0.025, 0.02, 0.06, 24), finderMat, 'finder', [0, FY, -0.06]);
    add(pitch, new THREE.CircleGeometry(0.022, 24), std('finder', { color: 0x10303f, metalness: 0.9, roughness: 0.05, envMapIntensity: 2 }), 'finder', [0, FY, -0.029]);
    add(pitch, cylZ(0.012, 0.012, 0.05, 16), finderDark, 'finder', [0, FY, -0.355]);
    // 파인더 뚜껑
    this.finderCap = add(pitch, cylZ(0.029, 0.029, 0.022, 24), new THREE.MeshStandardMaterial({ color: 0xc23a2e, roughness: 0.55 }), null, [0, FY, -0.022]);
    // 태양 필터 (경통 앞 끝에 씌움)
    const sf = this.solarFilter = new THREE.Group(); sf.position.set(0, TY, 0.695); pitch.add(sf);
    add(sf, cylZ(0.074, 0.074, 0.03, 40, true), new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide }), null);
    add(sf, new THREE.CircleGeometry(0.072, 40), new THREE.MeshStandardMaterial({ color: 0x1a1208, metalness: 0.95, roughness: 0.08, emissive: 0x2a1300, envMapIntensity: 2.5 }), null, [0, 0, 0.012]);
    // 태양 투영판 (접안렌즈 뒤 막대 + 흰 판)
    const pj = this.projector = new THREE.Group(); pitch.add(pj);
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xbfc4cc, metalness: 0.9, roughness: 0.25 });
    for (const sx of [-1, 1]) add(pj, cylZ(0.006, 0.006, 0.42, 10), rodMat, null, [sx * 0.045, TY - 0.03, -0.73]);
    add(pj, new THREE.BoxGeometry(0.14, 0.012, 0.012), rodMat, null, [0, TY - 0.03, -0.53]);
    this.boardMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f4, roughness: 0.8, emissive: 0x000000 });
    add(pj, new THREE.BoxGeometry(0.26, 0.26, 0.008), this.boardMat, null, [0, TY - 0.03, -0.94]);
    this.boardSpot = add(pj, new THREE.CircleGeometry(0.06, 32), new THREE.MeshBasicMaterial({ color: 0xffffee, transparent: true, opacity: 0.9 }), null, [0, TY - 0.03, -0.935]);
    add(pj, new THREE.BoxGeometry(0.3, 0.3, 0.006), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.7 }), null, [0, TY - 0.03, -0.45]).visible = false;

    // 경통 방향 안내선
    const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, TY, 0.75), new THREE.Vector3(0, TY, 70)]);
    this.beam = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: 0xffe28a, dashSize: 0.5, gapSize: 0.45, transparent: true, opacity: 0.55, fog: false }));
    this.beam.computeLineDistances();
    pitch.add(this.beam);

    // 부품 이름표 기준점
    this.anchors = {
      objective: [pitch, new THREE.Vector3(0, TY + 0.075, 0.6)],
      tube: [pitch, new THREE.Vector3(0, TY + 0.06, 0.2)],
      finder: [pitch, new THREE.Vector3(0, FY + 0.03, -0.2)],
      mount: [yaw, new THREE.Vector3(0.09, 0.2, 0)],
      eyepiece: [pitch, new THREE.Vector3(0, TY + 0.03, -0.69)],
      focuser: [pitch, new THREE.Vector3(0.07, TY - 0.06, -0.48)],
      tripod: [root, new THREE.Vector3(0.3, 0.5, 0.2)],
      counterweight: [cw, new THREE.Vector3(0.07, -0.36, 0)],
    };
    for (const list of Object.values(this.partMats)) for (const m of list) m.userData.baseEm = m.emissive.clone();
  }

  _buildLights() {
    this.hemi = new THREE.HemisphereLight(0xcfe3ff, 0x55644a, 1);
    this.scene.add(this.hemi);
    const d = this.dir = new THREE.DirectionalLight(0xffffff, 2);
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    const c = d.shadow.camera; c.left = -2.2; c.right = 2.2; c.top = 2.2; c.bottom = -2.2; c.near = 0.5; c.far = 30;
    d.shadow.bias = -0.0004; d.shadow.normalBias = 0.02;
    d.target.position.set(0, 0.8, 0);
    this.scene.add(d, d.target);
    this.fill = new THREE.PointLight(0xffd8b0, 0, 6, 1.6);
    this.fill.position.set(-1.2, 1.9, -1.4);
    this.scene.add(this.fill);
  }

  _buildLabels() {
    this.labelLayer = document.createElement('div');
    this.labelLayer.className = 'labels3d';
    this.el.appendChild(this.labelLayer);
    this.labels = {};
  }
  setPinned(ids, names) {
    for (const id of Object.keys(this.labels)) if (!ids.includes(id)) { this.labels[id].remove(); delete this.labels[id]; }
    for (const id of ids) if (!this.labels[id]) {
      const d = document.createElement('div'); d.className = 'lbl3d'; d.textContent = names[id];
      this.labelLayer.appendChild(d); this.labels[id] = d;
    }
    this.dirty = true;
  }

  // ── 상태 ─────────────────────────────
  setScene(key) {
    this.sceneKey = key;
    const u = this.skyU;
    const sunV = v3(vec(BODIES.sun.az, BODIES.sun.alt));
    const duskV = v3(vec(262, 0)).setY(0).normalize();
    if (key === 'day') {
      u.top.value.set(0x3f7fd0); u.horizon.value.set(0xb9d6f2); u.ground.value.set(0x6f8a5c);
      u.glowK.value = 0; u.sunK.value = 1; u.sunDir.value.copy(sunV);
      this.starU.limit.value = -5;
      this.hemi.color.set(0xd6e8ff); this.hemi.groundColor.set(0x5d6b4c); this.hemi.intensity = 1.1;
      this.dir.color.set(0xfff3e0); this.dir.intensity = 2.6;
      this.dir.position.copy(sunV.clone().multiplyScalar(12)).add(new THREE.Vector3(0, 0.8, 0));
      this.scene.fog.color.set(0xb9d6f2);
      this.scene.environmentIntensity = 0.6;
      this.renderer.toneMappingExposure = 1.0;
      this.fill.intensity = 0;
      this.winMat.emissive.set(0x000000);
      this.beam.material.color.set(0x1d3b7a); this.beam.material.opacity = 0.45;
    } else if (key === 'dusk') {
      u.top.value.set(0x0b1838); u.horizon.value.set(0x2e3f72); u.ground.value.set(0x141a22);
      u.glowDir.value.copy(duskV); u.glowCol.value.set(0xff8a48); u.glowK.value = 0.9; u.sunK.value = 0;
      this.starU.limit.value = 2.2;
      this.hemi.color.set(0x5a6aa8); this.hemi.groundColor.set(0x1c2028); this.hemi.intensity = 0.55;
      this.dir.color.set(0xff9c6a); this.dir.intensity = 0.55;
      this.dir.position.copy(v3(vec(SUN_AT_DUSK.az, 6)).multiplyScalar(12)).add(new THREE.Vector3(0, 0.8, 0));
      this.scene.fog.color.set(0x253260);
      this.scene.environmentIntensity = 0.25;
      this.renderer.toneMappingExposure = 1.15;
      this.fill.intensity = 0.9;
      this.winMat.emissive.set(0x6a5a30);
      this.beam.material.color.set(0xffe28a); this.beam.material.opacity = 0.5;
    } else {
      u.top.value.set(0x02050e); u.horizon.value.set(0x0d1630); u.ground.value.set(0x07090d);
      u.glowK.value = 0; u.sunK.value = 0;
      this.starU.limit.value = 5.2;
      this.hemi.color.set(0x3c4a7a); this.hemi.groundColor.set(0x111318); this.hemi.intensity = 0.5;
      this.dir.color.set(0x9fb4ff); this.dir.intensity = 0.35;
      this.dir.position.copy(v3(vec(200, 55)).multiplyScalar(12)).add(new THREE.Vector3(0, 0.8, 0));
      this.scene.fog.color.set(0x0b1226);
      this.scene.environmentIntensity = 0.2;
      this.renderer.toneMappingExposure = 1.2;
      this.fill.intensity = 1.2;
      this.winMat.emissive.set(0x4a4024);
      this.beam.material.color.set(0xffe28a); this.beam.material.opacity = 0.5;
    }
    this.sunSprite.visible = key === 'day';
    this.moonSprite.visible = this.moonGlow.visible = key === 'dusk';
    this.jupSprite.visible = this.satSprite.visible = key === 'night';
    this.stars.visible = key !== 'day';
    this.dirty = true;
  }
  setPointing(az, alt) {
    this.az = az; this.alt = alt;
    this.yaw.rotation.y = Math.PI - az * DEG;
    this.pitch.rotation.x = -alt * DEG;
    this.dirty = true;
  }
  setDevices(d) {
    this.finderCap.visible = !!d.finderCapOn;
    this.solarFilter.visible = !!d.filterOn;
    this.projector.visible = !!d.projectionOn;
    this.moonFilter.visible = !!d.moonFilterOn;
    this.epBand.material.color.set(d.eyepiece === 10 ? 0xf08a24 : 0x2fb36a);
    this.epBody.scale.z = d.eyepiece === 10 ? 0.75 : 1;
    this.boardSpot.visible = !!d.projectionOn && this.sceneKey === 'day' && d.sunAimed && !d.filterOn;
    this.dirty = true;
  }
  setFocus(f) {
    this.drawtube.position.z = -0.5 - f * 0.0006;
    this.eyepiece.position.z = -0.565 - f * 0.0006;
    for (const k of this.knobs) k.rotation.x = f * 0.25;
    this.dirty = true;
  }
  setBeam(on) { this.beam.visible = on; this.dirty = true; }
  setHighlight(id) {
    this.highlight = id; this.highlightUntil = performance.now() + 3000;
    const b = BODIES[id]; this._place(this.ringSprite, b.az, b.alt, SKY_R - 8);
    this.ringSprite.visible = true; this.dirty = true;
  }
  setPartsMode(on) { this.partsMode = on; if (!on) this._setHover(null); this.el.classList.toggle('pickable', on); }
  flashViolation() { this.flashUntil = performance.now() + 1500; }
  setPaused(p) { this.paused = p; this.dirty = true; }
  setQuality(q) {
    this.quality = q;
    this.renderer.setPixelRatio(q === 'low' ? Math.min(1, devicePixelRatio || 1) * 0.85 : Math.min(devicePixelRatio || 1, 1.75));
    this.renderer.shadowMap.enabled = q !== 'low';
    this.dir.castShadow = q !== 'low';
    this.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    this.resize();
  }
  camPreset(kind) {
    const from = { p: this.camera.position.clone(), t: this.controls.target.clone() };
    let p, t;
    if (kind === 'sky') {
      const d = v3(vec(this.az, this.alt));
      const piv = new THREE.Vector3(0, PIVOT_Y, 0);
      p = piv.clone().addScaledVector(d, -2.6).add(new THREE.Vector3(0, 0.55, 0));
      if (p.y < 0.4) p.y = 0.4;
      t = piv.clone().addScaledVector(d, 6);
    } else {
      p = new THREE.Vector3(-1.9, 1.95, -1.55); t = new THREE.Vector3(0.05, 1.25, 0.25);
      const yawA = Math.PI - this.az * DEG;
      const rot = new THREE.Matrix4().makeRotationY(yawA - Math.PI);
      p.applyMatrix4(rot); t.applyMatrix4(rot);
    }
    this.camTween = { from, p, t, k: 0 };
  }

  // ── 고르기 ───────────────────────────
  _bindPointer() {
    const el = this.renderer.domElement;
    this.ray = new THREE.Raycaster();
    const pick = e => {
      const r = el.getBoundingClientRect();
      const m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(m, this.camera);
      const hit = this.ray.intersectObjects(this.pickables, false)[0];
      return hit ? hit.object.userData.part : null;
    };
    let down = null;
    el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    el.addEventListener('pointermove', e => {
      if (!this.partsMode || e.pointerType !== 'mouse' || e.buttons) return;
      const id = pick(e);
      if (id !== this.hover) { this._setHover(id); this.opts.onHover && this.opts.onHover(id, e); }
      else if (id && this.opts.onHoverMove) this.opts.onHoverMove(e);
    });
    el.addEventListener('pointerleave', () => { if (this.partsMode && this.hover) { this._setHover(null); this.opts.onHover && this.opts.onHover(null); } });
    el.addEventListener('pointerup', e => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 8 || !this.partsMode) return;
      const id = pick(e);
      if (e.pointerType !== 'mouse') this._setHover(id);
      this.opts.onPick && this.opts.onPick(id, e);
    });
  }
  _setHover(id) {
    this.hover = id;
    for (const [pid, list] of Object.entries(this.partMats)) {
      for (const m of list) {
        if (pid === id) m.emissive.setRGB(0.18, 0.38, 0.85);
        else m.emissive.copy(m.userData.baseEm);
      }
    }
    this.el.style.cursor = id ? 'pointer' : '';
    this.dirty = true;
  }
  wobble(id) { this.wob = { id, until: performance.now() + 450 }; }
  screenOf(id) {
    const [obj, local] = this.anchors[id];
    const p = obj.localToWorld(local.clone()).project(this.camera);
    const r = this.el.getBoundingClientRect();
    return { x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height, behind: p.z > 1 };
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = w + 'px'; this.renderer.domElement.style.height = h + 'px';
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1.1 ? 52 : 45;
    this.camera.updateProjectionMatrix();
    this.starU.px.value = this.renderer.getPixelRatio();
    this.dirty = true;
  }

  _frame(dt, now) {
    let anim = false;
    if (this.camTween) {
      const tw = this.camTween; tw.k = Math.min(1, tw.k + dt / 0.9);
      const e = easeInOut(tw.k);
      this.camera.position.lerpVectors(tw.from.p, tw.p, e);
      this.controls.target.lerpVectors(tw.from.t, tw.t, e);
      if (tw.k >= 1) this.camTween = null;
      anim = true;
    }
    if (this.controls.update()) anim = true;
    if (!this.paused) { this.t += dt; this.starU.time.value = this.t; if (this.sceneKey !== 'day') anim = true; }
    // 하이라이트 고리
    if (this.ringSprite.visible) {
      if (now > this.highlightUntil) { this.ringSprite.visible = false; this.opts.onHighlightEnd && this.opts.onHighlightEnd(); }
      else { const s = 7 + Math.sin(now / 160) * 0.8; this.ringSprite.scale.set(s, s, 1); }
      anim = true;
    }
    // 안전 위반 — 경통 앞이 빨갛게 깜빡임
    if (this.flashUntil > now) {
      const on = Math.floor((this.flashUntil - now) / 180) % 2 === 0;
      this.shieldMat.emissive.setRGB(on ? 0.9 : 0.15, 0.02, 0.02);
      anim = true;
    } else if (this.shieldMat.emissive.r > 0.1 && this.hover !== 'objective') { this.shieldMat.emissive.copy(this.shieldMat.userData.baseEm); anim = true; }
    // 오답 흔들림
    if (this.wob) {
      const left = this.wob.until - now;
      const [obj] = this.anchors[this.wob.id];
      if (left > 0) { this.scopeRoot.position.x = Math.sin(now / 22) * 0.012 * (left / 450); anim = true; }
      else { this.scopeRoot.position.x = 0; this.wob = null; anim = true; }
      void obj;
    }
    // 달 그림 방향: 밝은 쪽이 태양 쪽(맨눈 하늘과 같게)
    if (this.moonSprite.visible) {
      const P = this.moonSprite.position.clone().project(this.camera);
      const up = v3(vec(BODIES.moon.az, BODIES.moon.alt + 1)).multiplyScalar(SKY_R - 7).project(this.camera);
      const ang = Math.atan2(up.y - P.y, (up.x - P.x) * this.camera.aspect);
      this.moonSprite.material.rotation = ang - Math.PI / 2;
    }
    if (!anim && !this.dirty) return;
    if (this.paused && !this.dirty && !this.camTween && !this.flashUntil) return;
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
    // 이름표
    const r = this.el.getBoundingClientRect();
    for (const [id, d] of Object.entries(this.labels)) {
      const s = this.screenOf(id);
      d.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -120%)`;
      d.style.visibility = s.behind || s.x < 0 || s.y < 0 || s.x > r.width || s.y > r.height ? 'hidden' : 'visible';
    }
    if (this.opts.onFrame) this.opts.onFrame();
  }
}
