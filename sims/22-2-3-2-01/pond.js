// 3D 물결 연못 — 높이장 물결 위에서 제자리 진동하는 오리·나뭇잎·물 알갱이 (길이 단위 m, 물결 높이 cm)
import { THREE } from '../../lib/lab3d.js';
import { clamp } from '../../lib/utils.js';
import { Wave2D, POND_R, STEP } from './wave2d.js';
export { POND_R };
const VSCALE = .028;   // 수면 높이 1 cm → .028 (보기 쉽게 약 3배 키움)

export class Pond {
  constructor(R) {
    this.g = new THREE.Group(); this.acc = 0; this.moving = false; this.duck = { x: .45, z: .05 }; this.leaf = { x: -.56, z: .3 }; this.falling = []; this.lands = [];
    this.buildWorld(R); this.setGrid(120);
  }
  buildWorld(r) {
    const S = this.g;
    // 하늘빛 환경맵 (물 표면 반사용)
    const sky = new THREE.Scene();
    const g = new THREE.SphereGeometry(10, 32, 16);
    const col = [];
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 10;
      const c = y > 0 ? new THREE.Color(0xeaf6ff).lerp(new THREE.Color(0x5aa6e0), Math.pow(y, 0.6)) : new THREE.Color(0x7fae6a).lerp(new THREE.Color(0x3d6b35), -y);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    sky.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(r);
    if (0) 0;
    this.envTex = pm.fromScene(sky, 0.02).texture;
    // 땅 (연못 둘레 풀밭)
    const ground = new THREE.Mesh(new THREE.RingGeometry(POND_R * 0.99, 30, 96, 1),
      new THREE.MeshStandardMaterial({ color: 0x5E8F4A, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = 0.035; ground.receiveShadow = true;
    S.add(ground);
    // 연못 둑과 바닥
    const bank = new THREE.Mesh(new THREE.CylinderGeometry(POND_R, POND_R * 0.9, 0.3, 96, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x6b5a3e, roughness: 1, side: THREE.BackSide }));
    bank.position.y = -0.115; S.add(bank);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(POND_R * 0.92, 64),
      new THREE.MeshStandardMaterial({ color: 0x8d7b55, roughness: 1 }));
    bottom.rotation.x = -Math.PI / 2; bottom.position.y = -0.26; bottom.receiveShadow = true;
    S.add(bottom);
    // 바닥 자갈
    const pebG = new THREE.IcosahedronGeometry(1, 0);
    const pebM = new THREE.MeshStandardMaterial({ color: 0x9c9384, roughness: 1, flatShading: true });
    const peb = new THREE.InstancedMesh(pebG, pebM, 40);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.85;
      ps.set(Math.cos(a) * rr, -0.255, Math.sin(a) * rr);
      const s = 0.015 + rnd() * 0.03; sc.set(s, s * 0.5, s * 1.2);
      q.setFromEuler(new THREE.Euler(0, rnd() * 3, 0));
      peb.setMatrixAt(i, m4.compose(ps, q, sc));
    }
    S.add(peb);

    // 가장자리 돌
    const stoneM = new THREE.MeshStandardMaterial({ color: 0xa39e93, roughness: 0.9, flatShading: true });
    const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), stoneM, 34);
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + rnd() * 0.08;
      const rr = POND_R + 0.03 + rnd() * 0.05;
      ps.set(Math.cos(a) * rr, 0.02, Math.sin(a) * rr);
      const s = 0.06 + rnd() * 0.05; sc.set(s * 1.3, s * 0.65, s);
      q.setFromEuler(new THREE.Euler(rnd() * 0.5, -a + rnd(), rnd() * 0.4));
      stones.setMatrixAt(i, m4.compose(ps, q, sc));
    }
    stones.castShadow = true; stones.receiveShadow = true;
    S.add(stones);

    // 풀 (저다각형 원뿔 무더기)
    const grassM = new THREE.MeshStandardMaterial({ color: 0x3F7A33, roughness: 0.9, flatShading: true });
    const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 1, 4), grassM, 260);
    for (let i = 0; i < 260; i++) {
      const clump = Math.floor(i / 10), a0 = clump * 2.399 + 0.3;
      const a = a0 + (rnd() - 0.5) * 0.12, rr = POND_R + 0.14 + (clump % 4) * 0.12 + rnd() * 0.08;
      const hgt = 0.08 + rnd() * 0.12;
      ps.set(Math.cos(a) * rr, 0.035 + hgt / 2, Math.sin(a) * rr);
      sc.set(1, hgt, 1);
      q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5));
      grass.setMatrixAt(i, m4.compose(ps, q, sc));
    }
    grass.castShadow = true;
    S.add(grass);

    // 연잎 (가장자리 흡수 띠 쪽에 떠 있음)
    this.pads = [];
    const padM = new THREE.MeshStandardMaterial({ color: 0x3A7F3C, roughness: 0.6, side: THREE.DoubleSide });
    [[0.1, 0.82, 0.13], [0.55, 0.7, 0.1], [-0.75, -0.45, 0.12], [-0.2, -0.82, 0.09]].forEach(([x, z, r], i) => {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(r, 24, 0.35, Math.PI * 2 - 0.35), padM);
      pad.rotation.x = -Math.PI / 2; pad.rotation.z = i * 1.7;
      pad.position.set(x, 0.004, z); pad.receiveShadow = true;
      S.add(pad); this.pads.push(pad);
      if (i === 0) { // 연꽃 하나
        const fl = new THREE.Group();
        const petM = new THREE.MeshStandardMaterial({ color: 0xf7b6cf, roughness: 0.5, flatShading: true });
        for (let k = 0; k < 6; k++) {
          const pet = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 4), petM);
          pet.position.set(Math.cos(k) * 0.018, 0.025, Math.sin(k) * 0.018);
          pet.rotation.set(Math.sin(k) * 0.5, 0, -Math.cos(k) * 0.5);
          fl.add(pet);
        }
        fl.position.set(x + 0.02, 0.01, z - 0.02); fl.castShadow = true;
        S.add(fl); this.flower = fl;
      }
    });


    this.duckG = this.makeDuck(); this.leafG = this.makeLeaf(); S.add(this.duckG, this.leafG);
    this.dotPos = []; for (let i = 0; i < 26; i++) { const a = i * 2.399 + .4, q = .16 + .66 * Math.sqrt((i + .5) / 26); this.dotPos.push([Math.cos(a) * q, Math.sin(a) * q]); }
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.012, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4, emissive: 0x777777 }), 26); S.add(this.dots);
    this.dropM = new THREE.MeshPhysicalMaterial({ color: 0x6FC3EA, roughness: .05, clearcoat: 1, transparent: true, opacity: .92, envMap: this.envTex }); this.dropG = new THREE.SphereGeometry(1, 20, 14);
    this.balls = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(this.dropG, this.dropM); m.visible = false; S.add(m); return m; });
  }
  makeDuck() {
    const g = new THREE.Group();
    const yel = new THREE.MeshStandardMaterial({ color: 0xffd12e, roughness: 0.45 });
    const ora = new THREE.MeshStandardMaterial({ color: 0xff8a1f, roughness: 0.5 });
    const blk = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), yel);
    body.scale.set(1.35, 0.8, 1); body.position.y = 0.025;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 12), yel);
    tail.position.set(0.075, 0.055, 0); tail.rotation.z = -1.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.038, 20, 14), yel);
    head.position.set(-0.05, 0.1, 0);
    const beak = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 10), ora);
    beak.scale.set(1.5, 0.5, 1); beak.position.set(-0.088, 0.093, 0);
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 6), blk); e1.position.set(-0.075, 0.112, 0.022);
    const e2 = e1.clone(); e2.position.z = -0.022;
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf2bd18, roughness: 0.5 }));
    wing.scale.set(1.4, 0.6, 0.5); wing.position.set(0.012, 0.04, 0.05);
    const wing2 = wing.clone(); wing2.position.z = -0.05;
    [body, tail, head, beak, e1, e2, wing, wing2].forEach(m => { m.castShadow = true; g.add(m); });
    g.rotation.y = 0.5;
    g.userData.pick = true;
    const inner = new THREE.Group(); inner.add(g);
    inner.userData.body = g;
    return inner;
  }

  makeLeaf() {
    const s = new THREE.Shape();
    s.moveTo(-0.08, 0);
    s.quadraticCurveTo(-0.02, 0.055, 0.075, 0);
    s.quadraticCurveTo(-0.02, -0.055, -0.08, 0);
    const geo = new THREE.ShapeGeometry(s, 10);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6cb33f, roughness: 0.55, side: THREE.DoubleSide }));
    m.position.y = 0.004; m.castShadow = true;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.002, 0.004), new THREE.MeshStandardMaterial({ color: 0x3f7a22 }));
    rib.position.set(-0.005, 0.006, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.04, 6), new THREE.MeshStandardMaterial({ color: 0x5a3e1f }));
    stem.rotation.z = Math.PI / 2; stem.position.set(-0.095, 0.006, 0);
    const g = new THREE.Group(); g.add(m, rib, stem); g.rotation.y = -0.7; g.scale.setScalar(1.4);
    const inner = new THREE.Group(); inner.add(g); inner.userData.body = g;
    return inner;
  }


  setGrid(n) {
    const old = this.wave;
    this.wave = new Wave2D(n);
    if (old) { // 지금 물결을 새 격자로 옮김
      const w = this.wave;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = -w.L + i * w.dx, z = -w.L + j * w.dx, id = j * n + i;
        if (!w.inside[id]) continue;
        w.cur[id] = old.heightAt(x, z);
        w.prev[id] = w.cur[id];
      }
      w.sources = old.sources;
    }
    if (this.water) { this.g.remove(this.water); this.water.geometry.dispose(); }
    const w = this.wave, N = n * n;
    const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let x = -w.L + i * w.dx, z = -w.L + j * w.dx;
      const r = Math.hypot(x, z);
      if (r > POND_R) { x *= POND_R / r; z *= POND_R / r; } // 가장자리 점은 원 위로 당겨 둥근 테두리
      const id = (j * n + i) * 3;
      pos[id] = x; pos[id + 2] = z; nor[id + 1] = 1;
    }
    const idx = [];
    const lim = POND_R + w.dx * 1.5;
    const inR = (i, j) => Math.hypot(-w.L + i * w.dx, -w.L + j * w.dx) < lim;
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      if (!(inR(i, j) && inR(i + 1, j) && inR(i, j + 1) && inR(i + 1, j + 1))) continue;
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3).fill(1), 3));
    geo.setIndex(idx);
    if (!this.waterMat) this.waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x3a9cc0, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.8, envMapIntensity: 1.1, vertexColors: true, envMap: this.envTex,
      clearcoat: 0.6, clearcoatRoughness: 0.1,
    });
    this.water = new THREE.Mesh(geo, this.waterMat);
    this.water.receiveShadow = true;
    this.g.add(this.water);
    this.updateWaterMesh();
  }

  updateWaterMesh() {
    const w = this.wave, n = w.n, h = w.cur;
    const pos = this.water.geometry.attributes.position.array, nor = this.water.geometry.attributes.normal.array;
    const col = this.water.geometry.attributes.color.array;
    const k = VSCALE / (2 * w.dx);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const id = j * n + i, p = id * 3;
      pos[p + 1] = h[id] * VSCALE;
      const nx = -(h[id + 1] - h[id - 1]) * k, nz = -(h[id + n] - h[id - n]) * k;
      const l = 1 / Math.sqrt(nx * nx + 1 + nz * nz);
      nor[p] = nx * l; nor[p + 1] = l; nor[p + 2] = nz * l;
      // 마루는 밝게, 골은 어둡게 (물결 고리가 잘 보이도록)
      const b = 1 + clamp(h[id] * 0.16, -0.32, 0.32);
      col[p] = b; col[p + 1] = b; col[p + 2] = Math.min(1.25, b * 1.02);
    }
    this.water.geometry.attributes.position.needsUpdate = true;
    this.water.geometry.attributes.normal.needsUpdate = true;
    this.water.geometry.attributes.color.needsUpdate = true;
  }


  /** (x, z) 위에서 물방울이 떨어짐. s: 세기(cm) */
  drip(x, z, s, h = .42) { if (this.falling.length < 6) this.falling.push({ x, z, s, h, t: 0 }); }
  h(o) { return this.wave.heightAt(o.x, o.z); }
  step(dt) {
    const T = Math.sqrt; for (const f of this.falling) { f.t += dt; f.y = f.h - 2.2 * f.t * f.t; if (f.y <= 0) { f.dead = true; this.wave.drop(f.x, f.z, f.s); this.lands.push(f); } } this.falling = this.falling.filter((f) => !f.dead);
    this.balls.forEach((b, i) => { const f = this.falling[i]; b.visible = !!f; if (f) { const r = .02 + T(f.s) * .006; b.position.set(f.x, Math.max(0, f.y), f.z); b.scale.set(r * .85, r * 1.2, r * .85); } });
    const live = this.falling.length > 0 || this.wave.sources.length > 0 || this.wave.energy > .0006; if (live) { this.acc += dt; let n = 0; while (this.acc >= STEP && n++ < 40) { this.wave.step(); this.acc -= STEP; } if (n >= 40) this.acc = 0; this.updateWaterMesh(); } else if (this.moving) { this.wave.clear(); this.updateWaterMesh(); }
    const m4 = this.m4 || (this.m4 = new THREE.Matrix4()); if (live || this.moving || !this.once) { this.once = true; this.dotPos.forEach(([x, z], i) => { m4.makeTranslation(x, this.wave.heightAt(x, z) * VSCALE + .006, z); this.dots.setMatrixAt(i, m4); }); this.dots.instanceMatrix.needsUpdate = true; }
    for (const [o, g] of [[this.duck, this.duckG], [this.leaf, this.leafG]]) { const [a, b] = this.wave.slopeAt(o.x, o.z); g.position.set(o.x, this.h(o) * VSCALE, o.z); g.rotation.set(clamp(b * VSCALE * .6, -.35, .35), 0, clamp(-a * VSCALE * .6, -.35, .35)); }
    this.pads.forEach((p) => { p.position.y = this.wave.heightAt(p.position.x, p.position.z) * VSCALE + .006; }); this.moving = live; return live;
  }
}
Pond.V = VSCALE;
