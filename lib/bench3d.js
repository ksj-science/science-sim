// Bench — 화면 좌표(px)로 적은 실험 장면을 3D 실험대에 놓아 주는 틀(lib/lab3d.js 위에서 씀)
//   b = new Bench(document.getElementById('gl'), W, { busy }); W.onTick에서 b.begin(dt, live); 그리는 동안(V.back) b.glass(x, y, w, h, o)처럼 부름.
//   x = 가운데, y = 앞쪽 바닥(px), w·h = 크기(px) — 평면 그림(lib/stage-draw.js)과 같은 자리·같은 뜻. 부른 것만 그 프레임에 보임.
//   전열기 위·그릇 속에 놓인 그릇은 자리로 스스로 알아차림. 빈 곳을 끌면 돌려 보고, 놓으면 제자리로 돌아옴(이름표가 늘 맞게).
import { Lab3D, Vessel, HotPlate, Grains, GEO, Steam, Bubbles, heap, mound, lathe, mat, glassMat, rbox, rod, steelMat, blob, THREE } from './lab3d.js';
export { THREE, Grains, GEO, heap, mound, lathe, mat, glassMat, rbox, rod, steelMat, blob };
const PIT = .24, SN = Math.sin(PIT), CS = Math.cos(PIT), css = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return [s, .5]; const a = m[1].split(',').map(Number); return [(Math.round(a[0]) << 16) | (Math.round(a[1]) << 8) | Math.round(a[2]), a[3] ?? .6]; };
const beakerP = (r, h) => [[0, 0], [r * .84, 0], [r * .96, .04], [r, .12], [r, h * .5], [r, h]], tubeP = (r, h) => { const p = [[0, 0]]; for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } return [...p, [r, h * .6], [r, h]]; }, flaskP = (r, h) => [[0, 0], [r - .1, 0], [r - .02, .04], [r, .12], [r * .34, h * .66], [r * .3, h * .72], [r * .3, h]];
export class Bench {
  constructor(cv, W, o = {}) {
    this.W = W; W.clear = true; W.shadow = () => {}; this.lab = new Lab3D(cv, W, { busy: o.busy }); this.pool = new Map(); this.use = new Map(); this.objs = new Map(); this.held = false; this.t = 0; this.new_ = true;
    W.cv.addEventListener('pointerdown', () => { this.held = !(o.busy && o.busy()); setTimeout(() => { if (o.busy && o.busy()) this.held = false; }, 0); }); for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, () => { this.held = false; });
  }
  /** 길이 1 = u px */
  get u() { return 150 * this.W.k; }
  /** 앞 프레임에 놓은 것을 그리고, 새로 놓을 준비를 함 */
  begin(dt) {
    const L = this.lab, W = this.W, U = this.u; this.dt = dt; this.t += dt; const mov = L.yaw || L.pit || L.zoom !== 1; if (!this.held) { const f = Math.min(1, dt * 7); L.yaw -= L.yaw * f; L.pit -= L.pit * f; L.zoom += (1 - L.zoom) * f; if (Math.abs(L.yaw) + Math.abs(L.pit) < .002) L.yaw = L.pit = 0; if (Math.abs(L.zoom - 1) < .002) L.zoom = 1; }
    const tn = Math.abs(L.yaw) + Math.abs(L.pit) > .04 || Math.abs(L.zoom - 1) > .04; if (tn !== this.turn) { this.turn = tn; document.body.classList.toggle('bench-turn', tn); }   // 돌려 보는 동안에는 2D 이름표를 옅게
    L.frame({ x: 0, y: (W.ty + 40 * W.k - W.H / 2) / U / CS, w: W.W / U, h: W.H / U }, { x: 0, y: 0, w: W.W, h: W.H }, { snap: true, pitch: PIT }); if (!this.new_) L.render(dt, this.anim || this.anim0 /* 움직이던 것이 사라진 장면도 한 번 새로 그림 */ || this.sig !== this.sig0 || this.held || mov); this.new_ = false; this.sig0 = this.sig; this.sig = ''; this.anim0 = this.anim; this.anim = false;
    for (const [, a] of this.pool) a.forEach((e) => { e.visible = false; }); for (const [, e] of this.objs) e.visible = false; this.use.clear(); this.last = this.hp = null; this.seen = []; const y = L.yaw, p = L.pit, z = L.zoom; L.yaw = L.pit = 0; L.zoom = 1; L.aim(); this.back = () => { L.yaw = y; L.pit = p; L.zoom = z; };   // 자리를 정하는 동안에는 정면에서 본 화면으로 셈함
    queueMicrotask(() => this.back());
  }
  get(sig, make) { const a = this.pool.get(sig) || this.pool.set(sig, []).get(sig), n = this.use.get(sig) || 0; this.use.set(sig, n + 1); if (!a[n]) { a[n] = make(); this.lab.add(a[n]); } a[n].visible = true; return a[n]; }
  /** 이름으로 하나만 두는 물건 */
  obj(key, make, still) { if (still) this.sig += key; else this.anim = true; let e = this.objs.get(key); if (!e) { e = make(); this.objs.set(key, e); this.lab.add(e); } e.visible = true; return e; }
  /** 화면 점 아래의 책상 자리 {x, z} */
  desk(x, y) { const L = this.lab, a = L.pick(x, y, 0), b = L.pick(x, y, -1), k = a.y / (a.y - b.y); return { x: a.x + (b.x - a.x) * k, z: -k }; }
  /** 깊이 z인 세로 면에서의 자리 */
  pt(x, y, z = 0) { return this.lab.pick(x, y, z); }
  /** 자리 p에서 길이 1의 화면 크기(px) */
  su(p) { const a = this.lab.px(p.x, p.y, p.z), b = this.lab.px(p.x + 1, p.y, p.z); return b.x - a.x; }
  vessel(kind, x, y, w, h, o) {
    this.sig += `${kind}${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)},${(o.lv || 0).toFixed(1)},${(o.lv2 || 0).toFixed(1)},${o.col},${!!o.halo},${o.pile ? o.pile.h.toFixed(1) + o.pile.col : ''}|`; if (o.ice) this.anim = true;
    const U = this.u, r = w / 2 / U, H = h / U / CS, k = this.W.k, hp = this.hp, near = hp && Math.abs(hp.px - x) < hp.pw * .3 && Math.abs(hp.py - y) < 24 * k, par = o.in3 || this.seen.find((s) => Math.abs(x - s.px) + w / 2 < s.pw / 2 && y <= s.py + 4 && y > s.py - s.ph * .7), rs = r.toFixed(2), hs = H.toFixed(2);
    const v = this.get(`${kind}|${rs}|${hs}|${par ? 1 : 0}${o.bare ? 'b' : ''}`, () => { const e = new Vessel({ profile: { b: beakerP, t: tubeP, f: flaskP }[kind](+rs, +hs), wall: Math.min(.035, r * .1), blob: par ? false : undefined, glass: o.bare ? { own: true, min: .03, edge: .55 } : par ? { own: true, min: .2, edge: 1 } : undefined }); if (par) e.traverse((m) => { if (m.isMesh && m.renderOrder) m.renderOrder = 5.1 + m.renderOrder * .05; }); return e; });
    let p; if (o.hand) p = this.pt(x, y, 1.3); else if (o.z !== undefined) p = { x: this.pt(x, y, o.z).x, y: o.y ?? 0, z: o.z }; else if (par) { const q = this.pt(x, y - r * SN * U, par.position.z); p = { x: q.x, y: Math.max(par.position.y + .03, q.y), z: par.position.z + .001 }; } else if (near) p = { x: this.pt(x, y, hp.position.z).x, y: hp.topY, z: hp.position.z }; else { const q = this.desk(x, y - r * SN * U); p = { x: q.x, y: 0, z: q.z }; }
    v.put(p.x, p.y, p.z); v.lv = Math.min(+hs * .98, Math.max(0, o.lv || 0) / U / CS); if (o.col) { const [c, a] = css(o.col); v.color(c); v.L.u.uA.value = Math.min(.8, a * .8); } v.halo.visible = !!o.halo; if (o.solid) v.L.u.uA.value = .97; if (o.col2) { const [c, a] = css(o.col2); v.layer(c); v.lv2 = Math.min(+hs * .98, (o.lv2 || 0) / U / CS); v.L2.u.uA.value = Math.min(.8, a * .8); } else if (v.L2) v.lv2 = 0; Object.assign(v, { px: x, py: y, pw: w, ph: h, r, kind, par: !!par }); this.last = v; if (!par) this.seen.push(v);
    if (o.pile) this.pile(v, o.pile); if (o.fizz > .02) this.fizz(v, o.fizz); if (o.ice) this.ice(v, o.ice); return v;
  }
  /** 비커·시험관. o = {lv: 액체 높이(px), col, q: 바닥 둥글기(px), pile: {h, col, dot, geo}, fizz: 0~1, ice: 개수, halo} */
  glass(x, y, w, h, o = {}) { return this.vessel((o.q ?? 0) >= w * .4 ? 't' : 'b', x, y, w, h, o); }
  flask(x, y, w, h, o = {}) { return this.vessel('f', x, y, w, h, o); }
  /** 바닥에 쌓인 고체 */
  pile(v, q) {
    const h = q.h / this.u / CS; if (h < .004) return; const R = v.r * (q.w ?? .9), key = `${q.geo || 'salt'}|${q.dot}|${q.n || 150}`, g = this.get('pile|' + key, () => new Grains(GEO[q.geo || 'salt'], q.n || 150, [q.col, q.dot, q.col], { seed: 6, mat: { roughness: .35, emissive: q.col, emissiveIntensity: .12 } })), m = this.get('mound|' + q.col + v.r.toFixed(2), () => { const e = mound(q.col, v.r * .9); e.renderOrder = 3; return e; });
    m.position.copy(v.position); m.position.y += .012; m.set(h * .8); const tube = v.H > v.r * 6 ? .5 : 1; for (let i = 0; i < g.n; i++) { const p = heap(g.u[i], R, h); g.at(i, p[0], p[1] + .02, p[2], (q.s ?? .034) * (.7 + .3 * Math.min(1, h * 4)) * (tube < 1 ? .8 : 1)); } g.position.copy(v.position); g.flush();
  }
  /** 온도 센서: 그릇 v에 꽂은 막대(머리 색 col) */
  probe(v, col, up = .22, lo = v.r * .45) { const L = v.H - lo - v.r * .15, e = this.obj(`probe${col}${L.toFixed(1)}`, () => { const g = new THREE.Group(), a = rod(.018, L + up, mat(0x2B3733, { metalness: .4 })), h = rod(.055, .26, mat(col)); a.position.y = (L + up) / 2; h.position.y = L + up + .1; g.add(a, h); g.traverse((m) => { m.renderOrder = 3; }); return g; }, 1); e.position.copy(v.position); e.position.y += lo; return e; }
  /** 액체 속 기포: e = 많은 정도 0~1 */
  fizz(v, e, s = 1, hot) { this.anim = true; const b = this.get(`fizz|${v.kind}${v.r.toFixed(2)}`, () => new Bubbles(60, v.r * (v.kind === 'f' ? .8 : .82))); b.material.emissive.set(0xffffff); b.material.emissiveIntensity = hot ? .2 : .5; b.material.opacity = hot ? .5 : .95; b.size = hot ? .85 : 1; b.taper = v.kind === 'f' ? Math.min(.8, v.lv / v.H * 1.1) : 0; b.position.copy(v.position); b.position.y += .03; b.scale.setScalar(1); b.tick(this.dt * .55 * s, e, Math.max(.02, v.lv - .05)); b.renderOrder = v.par ? 5.42 : 5.05; return b; }
  ice(v, n) { for (let i = 0; i < n; i++) { const m = this.get('ice', () => { const e = new THREE.Mesh(new THREE.BoxGeometry(.24, .22, .24), mat(0xF1FAFF, { transparent: true, opacity: .78, roughness: .1 })); e.renderOrder = 4.6; return e; }), a = i * 2.4 + .6, r = v.r * (.5 + (i % 3) * .14); m.position.set(v.position.x + Math.cos(a) * r, v.position.y + v.lv - .05 + Math.sin(this.t * 1.3 + i) * .012, v.position.z + Math.sin(a) * r); m.rotation.set(i * .4 + Math.sin(this.t + i) * .05, i * 1.3, i * .7); } }
  boil(n = 14) { if (this.last) this.fizz(this.last, Math.min(1, n / 14) * .6, 2.2, true); }
  /** 김: 마지막에 놓은 그릇 입구에서 */
  steam(f = 1, v = this.last) { if (!v) return; this.anim = true; const s = this.get('steam|' + v.r.toFixed(1), () => new Steam(10, Math.min(.5, v.r * .7))); s.position.set(v.position.x, v.position.y + Math.max(v.lv, v.H * .85), v.position.z); s.tick(this.dt, f); }
  /** 전열기: y = 윗면(px) */
  plate(x, y, w, on) { this.sig += `p${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${!!on}|`; const U = this.u, k = this.W.k, s = w / U / 1.9, e = this.get(`plate|${w.toFixed(0)}`, () => new HotPlate(1.9)), p = this.desk(x, y + 62 * k - s * .78 * SN * U); e.scale.set(s, .84, s); e.position.set(p.x, 0, p.z); e.heat(on ? 1 : 0); e.blob.visible = true; Object.assign(e, { px: x, py: y, pw: w, topY: .41 }); this.hp = e; return e; }
  /** 전열기 자리에 놓는 다른 판(냉각판·저울): make(폭, 윗면 높이) */
  slab(key, x, y, w, make) { const U = this.u, k = this.W.k, W = w / U, e = this.obj(key + W.toFixed(2), () => make(W, .41), 1), p = this.desk(x, y + 62 * k - W * .41 * SN * U); this.sig += `${x.toFixed(1)},${y.toFixed(1)}`; e.position.set(p.x, 0, p.z); Object.assign(e, { px: x, py: y, pw: w, topY: .41 }); this.hp = e; return e; }
  /** 도구 동그라미에 넣을 그림(그림 이름 → 3D 모형) */
  static thumb(make, o = {}) {
    if (!Bench.tr) { const r = Bench.tr = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(256, 256, false); r.toneMapping = THREE.NeutralToneMapping; clearTimeout(Bench.tm); Bench.tm = setTimeout(() => { Bench.tr.dispose(); Bench.tr.forceContextLoss(); Bench.tr = null; }, 4000); }
    const s = new THREE.Scene(), g = make(), l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(-3, 6, 6); s.add(g, l, new THREE.HemisphereLight(0xffffff, 0xCFC4B0, 1.6)); g.updateMatrixWorld(true); g.traverse((e) => { if (e instanceof Vessel) e.sync(0); }); const b = new THREE.Box3().setFromObject(g), m = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), R = Math.max(z.x, z.y) * .56, c = new THREE.OrthographicCamera(-R, R, R, -R, .1, 60), a = o.pitch ?? .3, y = o.yaw ?? 0; c.position.set(m.x + Math.sin(y) * Math.cos(a) * 20, m.y + Math.sin(a) * 20, m.z + Math.cos(y) * Math.cos(a) * 20); c.lookAt(m); Bench.tr.render(s, c); const i = new Image(); i.src = Bench.tr.domElement.toDataURL(); return i;
  }
}
/** 이름표 없는 작은 모형들 */
export const makeTube = (r, h, lv, col, a = .6) => { const v = new Vessel({ profile: tubeP(r, h), wall: r * .1, blob: false }); v.lv = lv; v.color(col); v.L.u.uA.value = a; return v; };
