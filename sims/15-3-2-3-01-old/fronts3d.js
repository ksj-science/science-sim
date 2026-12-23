// ③ 전선 만들기 — Three.js 3D 장면 (③ 탭을 처음 열 때만 불러옴)
// 잘라 낸 땅 덩어리 + 반투명 기단 부피 + 전선면 곡면 + 전선 기호 + 따뜻한 공기 흐름 + 구름(구 입자 덩어리) + 비 + 관측 마을
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { X_MIN, X_MAX, Z_HALF, TOP, FRONT, frontX, develop, growth, rainAmt, surfH, baseSlope, bands } from './fronts-model.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const GROUND_D = 4.6;           // 땅 덩어리 두께
const VILLAGE_Z = -6.5;         // 관측 마을 앞뒤 위치 (단면을 잘라도 보이게 뒤쪽 절반)
const COLD_COL = 0x3f8cff, WARM_COL = 0xff8c42;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* 단면 모양(x마다 아래·위 높이)을 앞뒤(z)로 늘인 판 — 기단 부피와 전선면에 씀. 정점 수는 고정, 위치만 바꿈 */
class Slab {
  constructor(n, material) {
    this.n = n;
    const nv = 8 * n + 8;
    this.pos = new Float32Array(nv * 3);
    const idx = [];
    const F = 0, B = 2 * n, T = 4 * n, U = 6 * n, C = 8 * n;
    for (let i = 0; i < n - 1; i++) {
      const a = 2 * i, b = a + 1, c = a + 2, d = a + 3;
      idx.push(F + a, F + c, F + b, F + b, F + c, F + d);
      idx.push(B + a, B + b, B + c, B + b, B + d, B + c);
      idx.push(T + a, T + b, T + c, T + b, T + d, T + c);
      idx.push(U + a, U + c, U + b, U + b, U + c, U + d);
    }
    idx.push(C + 0, C + 2, C + 1, C + 1, C + 2, C + 3, C + 4, C + 5, C + 6, C + 5, C + 7, C + 6);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }
  update(xs, bot, top, zA, zB) {
    const n = this.n, p = this.pos;
    const put = (vi, x, y, z) => { p[vi * 3] = x; p[vi * 3 + 1] = y; p[vi * 3 + 2] = z; };
    for (let i = 0; i < n; i++) {
      const x = xs[i], lo = bot[i], hi = Math.max(top[i], lo);
      put(2 * i, x, lo, zB); put(2 * i + 1, x, hi, zB);
      put(2 * n + 2 * i, x, lo, zA); put(2 * n + 2 * i + 1, x, hi, zA);
      put(4 * n + 2 * i, x, hi, zA); put(4 * n + 2 * i + 1, x, hi, zB);
      put(6 * n + 2 * i, x, lo, zA); put(6 * n + 2 * i + 1, x, lo, zB);
    }
    const C = 8 * n, L = 0, R = n - 1;
    put(C, xs[L], bot[L], zA); put(C + 1, xs[L], Math.max(top[L], bot[L]), zA); put(C + 2, xs[L], bot[L], zB); put(C + 3, xs[L], Math.max(top[L], bot[L]), zB);
    put(C + 4, xs[R], bot[R], zA); put(C + 5, xs[R], Math.max(top[R], bot[R]), zA); put(C + 6, xs[R], bot[R], zB); put(C + 7, xs[R], Math.max(top[R], bot[R]), zB);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

export class Fronts3D {
  constructor(host, { quality = 'high', onVillage = () => {} } = {}) {
    this.host = host; this.quality = quality; this.onVillage = onVillage;
    this.state = { type: 'cold', p: 0, cut: false, vx: 22 };
    this.key = ''; this.t = 0; this.tween = null; this.dragging = false; this.hoverV = false;

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: quality === 'high', powerPreference: 'high-performance' });
    r.setPixelRatio(quality === 'high' ? Math.min(2, devicePixelRatio || 1) : 1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.localClippingEnabled = true;   // 단면 자르기: 전선 기호만 평면으로 자름(구름·비·흐름은 앞 절반을 숨김)
    r.domElement.className = 'gl';
    host.appendChild(r.domElement);
    this.cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.05);

    const scene = this.scene = new THREE.Scene();
    scene.background = canvasTex(4, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#6fa6dc'); gr.addColorStop(0.55, '#b9d6ef'); gr.addColorStop(1, '#eaf2f8');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    scene.fog = new THREE.Fog(0xdce9f5, 110, 260);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
    const ctl = this.controls = new OrbitControls(this.camera, r.domElement);
    ctl.enableDamping = true; ctl.dampingFactor = 0.08;
    ctl.enablePan = false; ctl.minDistance = 24; ctl.maxDistance = 130;
    ctl.maxPolarAngle = Math.PI / 2 - 0.04; ctl.minPolarAngle = 0.08;
    ctl.addEventListener('start', () => { this.tween = null; });

    // 빛
    scene.add(new THREE.HemisphereLight(0xd6e8ff, 0x6b5a40, 1.15));
    const sun = this.sun = new THREE.DirectionalLight(0xfff3df, 2.1);
    sun.position.set(-26, 44, 30); sun.castShadow = quality === 'high';
    const sc = sun.shadow.camera; sc.left = -42; sc.right = 42; sc.top = 32; sc.bottom = -32; sc.near = 5; sc.far = 130;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    scene.add(sun);

    this._buildGround();
    this._buildAir();
    this._buildSymbols();
    this._buildArrow();
    this._buildVillage();
    this._buildClouds();
    this._buildRain();
    this._buildFlow();

    this._bindPointer();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host);
    this.resize();
    this.camTo('oblique', true);
    this.setQuality(quality);
  }

  /* ───────── 땅 덩어리 ───────── */
  _buildGround() {
    const W = X_MAX - X_MIN, D = 2 * Z_HALF;
    const grass = canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = '#6fae4f'; g.fillRect(0, 0, w, h);
      const R = rng(11);
      for (let i = 0; i < 9000; i++) {
        const x = R() * w, y = R() * h, k = R();
        g.fillStyle = k < 0.5 ? `rgba(60,120,40,${0.25 + R() * 0.3})` : `rgba(170,210,110,${0.15 + R() * 0.25})`;
        g.fillRect(x, y, 2 + R() * 3, 2 + R() * 3);
      }
      for (let i = 0; i < 40; i++) { // 들판 얼룩
        const x = R() * w, y = R() * h, rr = 30 + R() * 80;
        const gr = g.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, R() < 0.5 ? 'rgba(130,180,80,.35)' : 'rgba(70,130,50,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
    });
    const soil = canvasTex(1024, 128, (g, w, h) => {
      const bandsC = [['#5e8f3c', 0.09], ['#7a5634', 0.22], ['#8d6640', 0.2], ['#6f4b2c', 0.2], ['#9a7652', 0.16], ['#5f4128', 0.13]];
      let y = 0; for (const [c, f] of bandsC) { g.fillStyle = c; g.fillRect(0, y, w, f * h + 1); y += f * h; }
      const R = rng(5);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,25,10' : '200,170,120'},${0.15 + R() * 0.25})`; g.fillRect(R() * w, 0.1 * h + R() * 0.9 * h, 2 + R() * 3, 1.5 + R() * 2); }
      for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(160,150,140,.8)'; g.beginPath(); g.ellipse(R() * w, 0.3 * h + R() * 0.7 * h, 3 + R() * 5, 2 + R() * 3, 0, 0, 7); g.fill(); }
    });
    const soilSide = soil.clone(); soilSide.repeat.set(0.4, 1); soilSide.wrapS = THREE.RepeatWrapping; soilSide.needsUpdate = true;
    const mSide = new THREE.MeshStandardMaterial({ map: soil, roughness: 1 });
    const mSide2 = new THREE.MeshStandardMaterial({ map: soilSide, roughness: 1 });
    const mTop = new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 });
    const mBot = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 1 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(W, GROUND_D, D), [mSide2, mSide2, mTop, mBot, mSide, mSide]);
    box.position.y = -GROUND_D / 2; box.receiveShadow = true;
    this.ground = new THREE.Group(); this.ground.add(box);
    // 뒤쪽 가장자리 나무
    const R = rng(21);
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 });
    const leafM = new THREE.MeshStandardMaterial({ color: 0x3f8a3a, roughness: 0.9, flatShading: true });
    const trunkG = new THREE.CylinderGeometry(0.12, 0.16, 0.9, 6), leafG = new THREE.ConeGeometry(0.75, 1.9, 7);
    for (let i = 0; i < 14; i++) {
      const t = new THREE.Group(), s = 0.7 + R() * 0.6;
      const tr = new THREE.Mesh(trunkG, trunkM); tr.position.y = 0.45; const lf = new THREE.Mesh(leafG, leafM); lf.position.y = 1.7;
      tr.castShadow = lf.castShadow = true; t.add(tr, lf); t.scale.setScalar(s);
      t.position.set(X_MIN + 2 + i * ((W - 4) / 13) + (R() - 0.5) * 2, 0, -Z_HALF + 1.2 + R() * 1.6);
      this.ground.add(t);
    }
    this.scene.add(this.ground);
  }

  /* ───────── 기단 부피·전선면 ───────── */
  _buildAir() {
    const N = this.N = 141;
    this.xs = new Float32Array(N); this.b0 = new Float32Array(N); this.b1 = new Float32Array(N); this.b2 = new Float32Array(N); this.b3 = new Float32Array(N);
    const mk = (col, op) => new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
    this.coldM = mk(COLD_COL, 0.3); this.warmM = mk(WARM_COL, 0.2);
    this.cold = new Slab(N, this.coldM); this.warm = new Slab(N, this.warmM);
    this.warm.mesh.renderOrder = 1; this.cold.mesh.renderOrder = 2;
    const NS = this.NS = 70; this.sx = new Float32Array(NS); this.s0 = new Float32Array(NS); this.s1 = new Float32Array(NS);
    this.sheetM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    this.sheet = new Slab(NS, this.sheetM); this.sheet.mesh.renderOrder = 3;
    this.scene.add(this.warm.mesh, this.cold.mesh, this.sheet.mesh);
    // 전선면 테두리(앞 단면) 굵은 선
    this.edgeM = new LineMaterial({ color: 0xffffff, linewidth: 4, transparent: true, opacity: 0.95, depthTest: false });
    this.edge = new Line2(new LineGeometry(), this.edgeM); this.edge.renderOrder = 5; this.edge.frustumCulled = false;
    this.scene.add(this.edge);
    // 경사 각도 호 (단면 보기)
    this.arcM = new LineMaterial({ color: 0xffd34d, linewidth: 4, depthTest: false, transparent: true });
    this.arc = new Line2(new LineGeometry(), this.arcM); this.arc.renderOrder = 6; this.arc.frustumCulled = false;
    this.scene.add(this.arc);
    // 공기 상자 테두리
    const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(X_MAX - X_MIN, TOP, 2 * Z_HALF));
    this.boxLine = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
    this.boxLine.position.y = TOP / 2; this.scene.add(this.boxLine);
  }

  _updateAir() {
    const { type, p, cut } = this.state, xf = frontX(type, p), N = this.N;
    const zA = -Z_HALF, zB = cut ? 0 : Z_HALF;
    const nL = Math.max(2, Math.round((N - 1) * (xf - X_MIN) / (X_MAX - X_MIN))), nR = N - 1 - nL;
    for (let i = 0; i <= nL; i++) { const u = 1 - i / nL; this.xs[i] = xf - (xf - X_MIN) * Math.pow(u, 1.7); }
    for (let j = 1; j <= nR; j++) this.xs[nL + j] = xf + (X_MAX - xf) * Math.pow(j / nR, 1.7);
    for (let i = 0; i < N; i++) {
      const h = surfH(type, p, this.xs[i]);
      const hh = Math.max(0.04, h);             // 땅 윗면과 겹쳐 깜빡이지 않게 살짝 띄움
      this.b0[i] = 0.04; this.b1[i] = hh;       // 찬 기단: 땅 ~ 전선면
      this.b2[i] = hh; this.b3[i] = TOP;        // 따뜻한 기단: 전선면 ~ 위
    }
    this.cold.update(this.xs, this.b0, this.b1, zA, zB);
    this.warm.update(this.xs, this.b2, this.b3, zA, zB);
    // 전선면 판 (찬 공기 쪽, 면이 솟는 부분)
    const NS = this.NS, f = FRONT[type];
    let xa, xb;
    if (type === 'cold') { const L = 0.22 + (f.L - 0.22) * develop(p); xa = Math.max(X_MIN, xf - Math.min(3.6 * L + 0.3, 12)); xb = xf; }
    else { xa = xf; xb = X_MAX; }
    const pts = [];
    for (let i = 0; i < NS; i++) {
      const u = i / (NS - 1), x = type === 'cold' ? xb - (xb - xa) * Math.pow(1 - u, 1.6) : xa + (xb - xa) * Math.pow(u, 1.6);
      const h = surfH(type, p, x); this.sx[i] = x; this.s0[i] = h - 0.02; this.s1[i] = h + 0.04;
      pts.push(x, h + 0.05, zB + 0.03);
    }
    this.sheet.update(this.sx, this.s0, this.s1, zA, zB);
    const col = type === 'cold' ? 0x1d5fe0 : 0xe0432a;
    this.sheetM.color.setHex(col); this.sheetM.emissive.setHex(col);
    this.edgeM.color.setHex(type === 'cold' ? 0x0b3fb0 : 0xc0271a);
    this.edge.geometry.dispose(); const lg = new LineGeometry(); lg.setPositions(pts); this.edge.geometry = lg;
    // 경사 호
    const ang = Math.atan(baseSlope(type, p)), rA = 4, ap = [];
    for (let i = 0; i <= 20; i++) {
      const a = (ang * i) / 20, dx = (type === 'cold' ? -1 : 1) * Math.cos(a) * rA;
      ap.push(xf + dx, Math.sin(a) * rA + 0.08, zB + 0.06);
    }
    this.arc.geometry.dispose(); const ag = new LineGeometry(); ag.setPositions(ap); this.arc.geometry = ag;
    this.arc.visible = cut && develop(p) > 0.85;
    this.slopeAnchor = new THREE.Vector3(xf + (type === 'cold' ? -9 : 9), -1.6, zB);
    // 상자 테두리·땅 (단면이면 뒤 절반만)
    const zs = cut ? 0.5 : 1, zc = cut ? -Z_HALF / 2 : 0;
    this.boxLine.scale.z = zs; this.boxLine.position.z = zc;
    this.ground.children[0].scale.z = zs; this.ground.children[0].position.z = zc;
  }

  /* ───────── 전선 기호 ───────── */
  _buildSymbols() {
    this.symG = new THREE.Group();
    const lineGeo = new THREE.BoxGeometry(0.28, 0.1, 2 * Z_HALF);
    this.symLineM = new THREE.MeshBasicMaterial({ color: 0x1e5ae0 });
    this.symLine = new THREE.Mesh(lineGeo, this.symLineM); this.symLine.position.y = 0.06;
    const tri = [], semi = [];
    for (let z = -Z_HALF + 1.5; z <= Z_HALF - 1; z += 3) {
      tri.push(0, 0.07, z - 0.85, 1.35, 0.07, z, 0, 0.07, z + 0.85);
      const n = 14;
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI / 2 + (Math.PI * i) / n, a1 = -Math.PI / 2 + (Math.PI * (i + 1)) / n, r = 0.85;
        semi.push(0, 0.07, z, Math.cos(a1) * r, 0.07, z + Math.sin(a1) * r, Math.cos(a0) * r, 0.07, z + Math.sin(a0) * r);
      }
    }
    const mk = (arr, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); };
    this.symTri = mk(tri, 0x1e5ae0); this.symSemi = mk(semi, 0xe0321e);
    this.symG.add(this.symLine, this.symTri, this.symSemi);
    this.scene.add(this.symG);
  }

  /* ───────── 움직이는 기단 화살표 ───────── */
  _buildArrow() {
    const g = this.arrow = new THREE.Group();
    this.arrowM = new THREE.MeshStandardMaterial({ color: COLD_COL, roughness: 0.4, metalness: 0.1, emissive: COLD_COL, emissiveIntensity: 0.35 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 4.6, 16), this.arrowM); shaft.rotation.z = -Math.PI / 2; shaft.position.x = -0.6;
    const head = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.9, 20), this.arrowM); head.rotation.z = -Math.PI / 2; head.position.x = 2.6;
    shaft.castShadow = head.castShadow = true;
    g.add(shaft, head); this.scene.add(g);
  }

  /* ───────── 관측 마을 ───────── */
  _buildVillage() {
    const v = this.village = new THREE.Group();
    const wallM = new THREE.MeshStandardMaterial({ color: 0xf3e6cf, roughness: 0.8 });
    const roofs = [0xc8452c, 0x2f6fb0, 0xd08a2a];
    const spots = [[-0.9, 0.2, 1], [0.8, -0.5, 0.85], [0.2, 0.9, 0.75]];
    spots.forEach(([x, z, s], i) => {
      const h = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 1), wallM); body.position.y = 0.42;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.75, 4), new THREE.MeshStandardMaterial({ color: roofs[i], roughness: 0.6 }));
      roof.position.y = 1.2; roof.rotation.y = Math.PI / 4;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.02), new THREE.MeshStandardMaterial({ color: 0x6b4a2e })); door.position.set(0, 0.21, 0.51);
      body.castShadow = roof.castShadow = true; body.receiveShadow = true;
      h.add(body, roof, door); h.position.set(x, 0, z); h.scale.setScalar(s); h.rotation.y = (i - 1) * 0.3;
      v.add(h);
    });
    const ring = this.vRing = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.3, 40), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; v.add(ring);
    this.vHit = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.2, 12), new THREE.MeshBasicMaterial({ visible: false }));
    this.vHit.position.y = 1.4; v.add(this.vHit);
    v.position.set(this.state.vx, 0, VILLAGE_Z);
    this.scene.add(v);
  }

  /* ───────── 구름 (여러 구 입자 덩어리) ───────── */
  _buildClouds() {
    const geo = this.cloudGeoHi = new THREE.IcosahedronGeometry(1, 2);
    this.cloudGeoLo = new THREE.IcosahedronGeometry(1, 1);   // 품질 낮음: 면 수 1/4
    // 투명 기단 부피 뒤에 그려 기단 색이 구름에 덧칠되지 않게(transparent + renderOrder)
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xc4ccd8, emissiveIntensity: 0.5, transparent: true, opacity: 1 });
    const R = rng(7);
    // 적운형: 앞뒤로 늘어선 탑 4개 + 밑동 띠. (dx: 전선 기준 x, 높이 y, z, 반지름 r, 납작함 fy, 자라는 순서 thr)
    const cold = [];
    const towers = [[-8.6, 14.6], [-3.0, 12.6], [2.7, 14.2], [8.4, 11.8]];
    for (const [zc, topY] of towers) {
      const base = 4.6, n = 44;
      for (let i = 0; i < n; i++) {
        const u = Math.pow(R(), 0.85), y = base + (topY - base) * u;
        const anvil = y > topY - 2.2 ? 1 : 0;
        const rad = 1.5 + 0.5 * Math.sin(u * 3) + anvil * 2.6;
        const dx = -1.5 + (R() - 0.5) * 2 * rad * 0.75 + anvil * 1.4;
        const dz = zc + (R() - 0.5) * 2 * (2.1 + anvil * 0.9);
        const r = (anvil ? 1.05 : 1.15) + R() * 0.8;
        cold.push({ dx, y, z: clamp(dz, -Z_HALF + 1, Z_HALF - 1), r, fy: anvil ? 0.6 : 0.95, thr: u * 0.82 + R() * 0.06, ph: R() * 6, shade: u });
      }
    }
    for (let i = 0; i < 26; i++) {
      const z = -Z_HALF + 1 + (2 * Z_HALF - 2) * (i / 25) + (R() - 0.5);
      cold.push({ dx: -1.4 + (R() - 0.5) * 3.2, y: 4.8 + R() * 0.8, z, r: 1.2 + R() * 0.6, fy: 0.7, thr: R() * 0.15, ph: R() * 6, shade: 0 });
    }
    // 층운형: 전선면 위로 길고 넓게 (dy: 전선면 위 높이)
    const warm = [];
    for (let i = 0; i < 260; i++) {
      const u = Math.pow(R(), 1.25), dx = 0.9 + 25 * u, th = 3.0 * (1 - u) + 0.8;
      warm.push({ dx, dy: 1.0 + R() * th, z: -Z_HALF + 1 + R() * (2 * Z_HALF - 2), r: 1.5 + R() * 1.1, fy: 0.5, thr: u * 0.9, ph: R() * 6, shade: 1 - u });
    }
    const mk = list => {
      const m = new THREE.InstancedMesh(geo, mat, list.length); m.castShadow = true; m.frustumCulled = false; m.renderOrder = 10;
      list.forEach((c, i) => { const g = c.shade, col = new THREE.Color().setRGB(0.78 + 0.22 * g, 0.8 + 0.2 * g, 0.84 + 0.16 * g); m.setColorAt(i, col); });
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); return m;
    };
    // 층운형은 앞쪽(전선 가까이)이 짙은 회색 비구름
    warm.forEach(c => { c.shade = 0.45 + 0.55 * (1 - c.shade); });
    cold.forEach(c => { c.shade = 0.5 + 0.5 * c.shade; });
    this.cloudSets = { cold: { list: cold, mesh: mk(cold) }, warm: { list: warm, mesh: mk(warm) } };
    this._m4 = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._v = new THREE.Vector3();
    this.cloudBox = new THREE.Box3();
  }
  _updateClouds() {
    const { type, p } = this.state, xf = frontX(type, p), g = growth(p), hq = this.quality === 'high';
    for (const k of ['cold', 'warm']) {
      const set = this.cloudSets[k], m = set.mesh, show = k === type && g > 0.001;
      m.visible = show; if (!show) continue;
      const n = hq ? set.list.length : Math.ceil(set.list.length / 2);
      m.count = n;
      const box = this.cloudBox.makeEmpty();
      for (let i = 0; i < n; i++) {
        const c = set.list[hq ? i : i * 2] || set.list[i];
        const s = (this.state.cut && c.z > 0.3 ? 0 : 1) * smooth(c.thr, c.thr + 0.16, g) * (1 + 0.035 * Math.sin(this.t * 0.9 + c.ph)) * (hq ? 1 : 1.2);
        const x = xf + c.dx, y = k === 'cold' ? c.y : surfH(k, p, x) + c.dy;
        this._v.set(x, y, c.z); this._qI = this._qI || new THREE.Quaternion(); this._s.set(c.r * s * (k === 'warm' ? 1.6 : 1), c.r * s * c.fy, c.r * s * (k === 'warm' ? 1.45 : 1));
        this._m4.compose(this._v, this._qI, this._s); m.setMatrixAt(i, this._m4);
        if (s > 0.3) box.expandByPoint(this._v);
      }
      m.instanceMatrix.needsUpdate = true;
      this.cloudBoxValid = !box.isEmpty();
      if (this.cloudBoxValid) box.expandByScalar(1.2);
    }
    if (g <= 0.001) this.cloudBoxValid = false;
  }

  /* ───────── 비 ───────── */
  _buildRain() {
    const N = this.rainN = 760, R = rng(3);
    this.drops = Array.from({ length: N }, () => ({ u: R(), z: -Z_HALF + 0.6 + R() * (2 * Z_HALF - 1.2), y: R() * 12, sp: 0.8 + R() * 0.4 }));
    this.rainPos = new Float32Array(N * 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.rainM = new THREE.LineBasicMaterial({ color: 0x7fb0ea, transparent: true, opacity: 0.8 });
    this.rain = new THREE.LineSegments(g, this.rainM); this.rain.frustumCulled = false; this.rain.renderOrder = 9; this.scene.add(this.rain);
  }
  _updateRain(dt) {
    const { type, p } = this.state, amt = rainAmt(p), b = bands(type, p), hq = this.quality === 'high';
    const cold = type === 'cold', N = Math.round((cold ? 520 : this.rainN) * (hq ? 1 : 0.5) * amt);
    this.rain.visible = N > 0; if (!N) return;
    const len = cold ? 1.0 : 0.5, sp = cold ? 24 : 12, slant = cold ? 0.25 : 0.08, R = Math.random;
    this.rainM.opacity = cold ? 0.85 : 0.65; this.rainM.color.setHex(cold ? 0x6f9fe0 : 0x93bce8);
    const P = this.rainPos;
    for (let i = 0; i < N; i++) {
      const d = this.drops[i];
      const x = b.rain[0] + (b.rain[1] - b.rain[0]) * d.u;
      const top = cold ? 5.2 : Math.max(1.2, surfH(type, p, x) + 0.8);
      d.y -= sp * d.sp * dt;
      if (d.y < 0 || d.y > top) { d.y = top * (0.6 + 0.4 * R()); d.u = R(); }
      const o = i * 6;
      const z = this.state.cut ? -Math.abs(d.z) : d.z;
      P[o] = x; P[o + 1] = d.y; P[o + 2] = z; P[o + 3] = x + slant; P[o + 4] = Math.min(top, d.y + len); P[o + 5] = z;
    }
    this.rain.geometry.setDrawRange(0, N * 2);
    this.rain.geometry.attributes.position.needsUpdate = true;
  }

  /* ───────── 따뜻한 공기 흐름 (노란 화살표 입자) ───────── */
  _buildFlow() {
    const N = this.flowN = 72, R = rng(9);
    const geo = new THREE.ConeGeometry(0.36, 1.15, 10); geo.translate(0, 0.25, 0);
    this.flowM = new THREE.MeshBasicMaterial({ color: 0xffc928, transparent: true, opacity: 1 });
    this.flow = new THREE.InstancedMesh(geo, this.flowM, N); this.flow.frustumCulled = false; this.flow.renderOrder = 11;
    this.flow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.parts = Array.from({ length: N }, (_, i) => ({ s: i / N, z: -Z_HALF + 1.2 + R() * (2 * Z_HALF - 2.4), j: (R() - 0.5) * 0.7 }));
    this.scene.add(this.flow);
    this.path = []; this.pathLen = 1;
  }
  _buildPath() {
    const { type, p } = this.state, xf = frontX(type, p), f = FRONT[type], pts = [];
    if (type === 'cold') {
      const L = 0.22 + (f.L - 0.22) * develop(p);
      pts.push([xf + 9, 0.7], [xf + 1.2, 0.75]);
      let lastX = xf + 1;
      for (let y = 1.2; y <= 5.4; y += 0.6) { const d = -L * Math.log(1 - Math.min(y, f.H * 0.97) / f.H); lastX = xf + 0.9 - d; pts.push([lastX, y]); }
      pts.push([lastX - 0.2, 9], [lastX - 0.3, 14]);
    } else {
      pts.push([xf - 9, 0.7], [xf - 0.4, 0.75]);
      for (let x = xf + 0.6; x <= Math.min(X_MAX - 1.2, xf + 27); x += 1.2) pts.push([x, surfH(type, p, x) + 0.85]);
    }
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.path = pts; this.pathAcc = acc; this.pathLen = acc[acc.length - 1];
  }
  _pathAt(s, out) {
    const L = s * this.pathLen, A = this.pathAcc, P = this.path;
    let i = 1; while (i < A.length - 1 && A[i] < L) i++;
    const t = clamp((L - A[i - 1]) / Math.max(1e-6, A[i] - A[i - 1]), 0, 1);
    out[0] = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t; out[1] = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t;
    out[2] = P[i][0] - P[i - 1][0]; out[3] = P[i][1] - P[i - 1][1];
  }
  _updateFlow(dt) {
    const { type, p } = this.state, hq = this.quality === 'high';
    const on = smooth(0.05, 0.2, p), n = hq ? this.flowN : this.flowN / 2;
    this.flow.visible = on > 0.01; if (!this.flow.visible) return;
    this.flow.count = n;
    const speed = type === 'cold' ? 7.5 : 2.2;           // 화면용 빠르기 (한랭: 빠름, 온난: 느림)
    const ds = (speed * dt) / this.pathLen, o = [0, 0, 0, 0], up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const q = this.parts[i]; q.s = (q.s + ds) % 1;
      this._pathAt(q.s, o);
      const fade = smooth(0, 0.06, q.s) * (1 - smooth(0.9, 1, q.s)) * on;
      dir.set(o[2], o[3], 0).normalize(); this._q.setFromUnitVectors(up, dir);
      this._v.set(o[0] + q.j * 0.4, o[1] + q.j * 0.5, this.state.cut ? -Math.abs(q.z) : q.z); this._s.setScalar(fade);
      this._m4.compose(this._v, this._q, this._s); this.flow.setMatrixAt(i, this._m4);
    }
    this.flow.instanceMatrix.needsUpdate = true;
  }

  /* ───────── 조작 ───────── */
  set(st) { Object.assign(this.state, st); }
  setQuality(q) {
    this.quality = q;
    this.renderer.setPixelRatio(q === 'high' ? Math.min(2, devicePixelRatio || 1) : Math.min(1, devicePixelRatio || 1) * 0.8);
    this.sun.castShadow = q === 'high';
    for (const k of ['cold', 'warm']) { const m = this.cloudSets[k].mesh; m.geometry = q === 'high' ? this.cloudGeoHi : this.cloudGeoLo; m.castShadow = q === 'high'; }
    this.resize();
  }
  camPreset(name) {
    const aspect = Math.max(0.5, this.camera.aspect), fit = Math.max(1, 1.62 / aspect);
    if (name === 'front') return { pos: new THREE.Vector3(0, 12, 55 * fit), tgt: new THREE.Vector3(0, 4.6, 0) };
    const d = new THREE.Vector3(-0.34, 0.44, 0.86).normalize().multiplyScalar(66 * fit);
    return { pos: d.add(new THREE.Vector3(-1, 4, 0)), tgt: new THREE.Vector3(-1, 4, 0) };
  }
  camTo(name, instant = false) {
    const P = this.camPreset(name); this.camName = name;
    if (instant) { this.camera.position.copy(P.pos); this.controls.target.copy(P.tgt); this.controls.update(); this.tween = null; return; }
    this.tween = { t: 0, from: this.camera.position.clone(), ft: this.controls.target.clone(), to: P.pos, tt: P.tgt };
  }
  resize() {
    const w = Math.max(10, this.host.clientWidth), h = Math.max(10, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const res = new THREE.Vector2(w, h); this.edgeM.resolution.copy(res); this.arcM.resolution.copy(res);
    this.w = w; this.h = h;
  }
  project(x, y, z) {
    this._v.set(x, y, z).project(this.camera);
    return { x: (this._v.x * 0.5 + 0.5) * this.w, y: (-this._v.y * 0.5 + 0.5) * this.h, ok: this._v.z < 1 && this._v.z > -1 };
  }
  /** 화면에 띄울 이름표 자리(3D 점) */
  anchors() {
    const { type, p, cut, vx } = this.state, xf = frontX(type, p), zF = cut ? 0 : Z_HALF, cold = type === 'cold';
    const a = {
      cold: cold ? [Math.max(X_MIN + 5, xf - 13), 2.6, zF] : [Math.min(X_MAX - 4, xf + 19), 1.6, zF],
      warm: cold ? [Math.min(X_MAX - 5, xf + 12), 6.5, zF] : [Math.max(X_MIN + 5, xf - 11), 9.5, zF],
      surface: cold ? [xf - 2.6, surfH(type, p, xf - 2.6) + 1.2, zF] : [xf + 9, surfH(type, p, xf + 9) + 1.6, zF],
      front: cut ? [xf, -1.6, zF] : [xf, 0, zF + 2.2],
      village: [vx, 3.4, VILLAGE_Z],
      arrow: [this.arrow.position.x, this.arrow.position.y + 1.8, this.arrow.position.z],
      slope: this.slopeAnchor ? this.slopeAnchor.toArray() : [xf, 1, zF],
    };
    if (this.cloudBoxValid) { const b = this.cloudBox; a.cloud = [(b.min.x + b.max.x) / 2, b.max.y + 0.6, (b.min.z + b.max.z) / 2]; }
    return a;
  }
  /** 구름이 화면에서 차지하는 사각형 (이름표 끌어 놓기 판정) */
  cloudRect() {
    if (!this.cloudBoxValid) return null;
    const b = this.cloudBox; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
      const q = this.project(x, y, z); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
    }
    return { x0, y0, x1, y1 };
  }

  _bindPointer() {
    const el = this.renderer.domElement, ray = new THREE.Raycaster(), nd = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    const toNdc = e => { const r = el.getBoundingClientRect(); nd.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(nd, this.camera); };
    const onV = e => { toNdc(e); return ray.intersectObject(this.vHit, false).length > 0; };
    el.addEventListener('pointerdown', e => {
      if (this.locked || !onV(e)) return;
      e.stopImmediatePropagation(); e.preventDefault();
      this.dragging = true; this.controls.enabled = false; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing';
      this.onVillage(this.state.vx, 'start');
    }, { capture: true });
    el.addEventListener('pointermove', e => {
      if (this.dragging) {
        toNdc(e);
        if (ray.ray.intersectPlane(plane, hit)) {
          // 마을은 z = VILLAGE_Z 줄 위에서만 움직임: 땅 평면과 만나는 점의 x를 씀
          this.onVillage(clamp(hit.x, X_MIN + 3, X_MAX - 3), 'move');
        }
        return;
      }
      const h = !this.locked && onV(e); if (h !== this.hoverV) { this.hoverV = h; el.style.cursor = h ? 'grab' : ''; }
    });
    const end = () => { if (!this.dragging) return; this.dragging = false; this.controls.enabled = !this.locked; el.style.cursor = ''; this.onVillage(this.state.vx, 'end'); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  setLocked(on) { this.locked = on; this.controls.enabled = !on; if (on && this.dragging) { this.dragging = false; } }

  /** 한 프레임: running이면 흐름·비·구름이 움직임 (멈춤 중에도 카메라 돌리기·화면은 그림) */
  frame(dt, running) {
    if (running) this.t += dt;
    const { type, p, cut, vx } = this.state;
    const key = `${type}|${p.toFixed(4)}|${cut}`;
    if (key !== this.key) { this.key = key; this._updateAir(); this._buildPath(); }
    const xf = frontX(type, p);
    // 기호
    this.symG.position.x = xf;
    this.symTri.visible = type === 'cold'; this.symSemi.visible = type === 'warm';
    this.symLineM.color.setHex(type === 'cold' ? 0x1e5ae0 : 0xe0321e);
    // 움직이는 기단 화살표
    const bob = running ? Math.sin(this.t * 3) * 0.25 : 0;
    this.arrow.position.set(Math.max(X_MIN + 3.5, xf - 10) + bob, type === 'cold' ? 3.0 : 10.5, cut ? -1.2 : 6);
    this.arrowM.color.setHex(type === 'cold' ? COLD_COL : WARM_COL); this.arrowM.emissive.setHex(type === 'cold' ? COLD_COL : WARM_COL);
    // 마을
    this.village.position.x += (vx - this.village.position.x) * (1 - Math.exp(-dt * 18));
    this.vRing.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() * 0.004);
    this._updateClouds();
    this._updateRain(running ? dt : 0);
    this._updateFlow(running ? dt : 0);
    // 단면 자르기
    if (this.cutOn !== cut) {
      this.cutOn = cut;
      for (const m of [this.symLineM, this.symTri.material, this.symSemi.material]) { m.clippingPlanes = cut ? [this.cutPlane] : null; m.needsUpdate = true; }
    }
    // 카메라 이징
    if (this.tween) {
      const tw = this.tween; tw.t = Math.min(1, tw.t + dt / 1.1); const k = easeIO(tw.t);
      this.camera.position.lerpVectors(tw.from, tw.to, k); this.controls.target.lerpVectors(tw.ft, tw.tt, k);
      if (tw.t >= 1) this.tween = null;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
