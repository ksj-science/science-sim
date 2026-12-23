// 3D 지구 모형 — 갈라지는 지구(Globe), 층 껍질(shell), 지각 덩어리(CrustBlock), 시추 막대(Drill), 탐사선(Probe)
import { THREE, mat, rod, tex, rnd, rbox, blob } from '../../lib/lab3d.js';
const V3 = THREE.Vector3;
export const RE = 6400, LAY = [
  { k: 'crust', n: '지각', s: '고체', r: 1, i: 6365 / RE, m: '여러 가지 암석' },
  { k: 'mantle', n: '맨틀', s: '고체', r: 6365 / RE, i: 3500 / RE, m: '지각보다 밀도가 큰 암석' },
  { k: 'outer', n: '외핵', s: '액체', r: 3500 / RE, i: 1300 / RE, m: '철, 니켈 등' },
  { k: 'inner', n: '내핵', s: '고체', r: 1300 / RE, i: 0, m: '철, 니켈 등' },
];
export const layerAt = (d) => (d < 35 ? 0 : d < 2900 ? 1 : d < 5100 ? 2 : 3), vol = (j) => 100 * (LAY[j].r ** 3 - LAY[j].i ** 3);
const L = new THREE.TextureLoader(), earthTex = (f, srgb) => { const t = L.load(new URL('../../lib/assets/earth/' + f, import.meta.url).href, () => earthTex.on && earthTex.on()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const onLoad = (f) => { earthTex.on = f; };
const map = earthTex('blue-marble.webp', true), bumpMap = earthTex('topology.webp');
export const landMat = (o = {}) => new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 2.2, roughness: .62, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .32, ...o });

/** 자른 면: 반지름 비율로 층을 칠함. 외핵만 천천히 소용돌이침(액체). uHi = 밝힐 층(-1이면 모두) */
export function cutMat() {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uR: { value: 1 }, uHi: { value: -1 }, uS: { value: 1 } },
    vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform float uT,uR,uHi,uS;
      float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5); }
      float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 q){ return n(q)*.55+n(q*2.1+3.)*.3+n(q*4.3+7.)*.15; }
      void main(){
        float r=length(p)/uR; vec2 q=p/uR; vec3 c; float j;
        float e=fwidth(r)*1.2;
        vec3 cr=vec3(.42,.29,.19), mt=mix(vec3(.93,.45,.20),vec3(.62,.17,.09),smoothstep(.54,1.,r)); mt*=.84+.32*fb(q*9.);
        vec3 oc=vec3(1.,.72,.2); if(r<.56 && r>.19){ float a=uT*.16; vec2 w=q+.05*vec2(sin(q.y*13.+uT*.9),cos(q.x*13.-uT*.7)); w=mat2(cos(a),-sin(a),sin(a),cos(a))*w; float f=fb(w*13.+fb(w*8.+uT*.12)*2.6);
        oc=mix(vec3(.98,.55,.06),vec3(1.,.88,.36),smoothstep(.28,.72,f)); }
        vec3 ic=mix(vec3(1.,.97,.80),vec3(.98,.86,.55),r/.203)*(.93+.1*n(q*60.));
        c=ic; j=3.; float k=smoothstep(.2031-e,.2031+e,r); c=mix(c,oc,k); if(r>.2031) j=2.; k=smoothstep(.5469-e,.5469+e,r); c=mix(c,mt,k); if(r>.5469) j=1.; k=smoothstep(.9945-e,.9945,r); c=mix(c,cr,k); if(r>.9945) j=0.;
        if(uHi>-.5 && abs(j-uHi)>.5) c=mix(c,vec3(.80,.82,.80),.62);
        gl_FragColor=vec4(pow(c*uS,vec3(2.2)),1.);
#include <colorspace_fragment>

      }` });
}
/** 갈라지는 지구. open(θ): 앞쪽을 좌우로 θ(라디안)만큼 벌려 떼어 냄 */
export class Globe extends THREE.Group {
  constructor(R, cy) {
    super(); this.R = R; this.cy = cy; this.P = [new THREE.Plane(new V3(1, 0, 0), 0), new THREE.Plane(new V3(-1, 0, 0), 0)];
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), landMat({ clippingPlanes: this.P, clipIntersection: true })); this.ball.position.y = cy; this.ball.rotation.y = -Math.PI * .5 - 2.22; this.ball.castShadow = true; this.add(this.ball);
    this.air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.025, 64, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: 'varying vec3 n,v; void main(){ n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 n,v; void main(){ float f=pow(clamp(1.-abs(dot(n,v))*.9,0.,1.),1.5); gl_FragColor=vec4(.42,.68,.95,(1.-f)*.9); }' })); this.air.position.y = cy; this.add(this.air);
    this.cm = cutMat(); this.cm.uniforms.uR.value = R; const g = new THREE.CircleGeometry(R * .9995, 96, -Math.PI / 2, Math.PI); this.F = [0, 1].map((i) => { const m = new THREE.Mesh(g, i ? this.cm.clone() : this.cm); m.position.y = cy; this.add(m); return m; }); this.F[1].material.uniforms.uS.value = .9;
    const st = mat(0x4B5D57, { roughness: .35, metalness: .3 }), base = new THREE.Mesh(new THREE.CylinderGeometry(R * .5, R * .56, .12, 64), st), cup = new THREE.Mesh(new THREE.TorusGeometry(R * .34, .045, 16, 64), st), leg = new THREE.Mesh(new THREE.CylinderGeometry(R * .1, R * .2, cy - R + .02, 40), st); base.position.y = .06; leg.position.y = (cy - R) / 2; cup.rotation.x = Math.PI / 2; cup.position.y = cy - R * .94; this.add(base, leg, cup, blob(R * 1.05)); [base, leg].forEach((m) => { m.castShadow = true; });
    this.open(0);
  }
  open(t) { const s = Math.sin(t), c = Math.cos(t); this.th = t; this.P[0].normal.set(c, 0, -s); this.P[1].normal.set(-c, 0, -s); this.F[0].rotation.y = t - Math.PI / 2; this.F[1].rotation.y = -t - Math.PI / 2; this.F.forEach((f) => { f.visible = t > .004; }); }
  tick(t, hi = -1) { this.F.forEach((f) => { f.material.uniforms.uT.value = t; f.material.uniforms.uHi.value = hi; }); }
}
/** 층 하나를 반으로 자른 껍질(뒤쪽 반) */
export function shell(j, R) {
  const g = new THREE.Group(), l = LAY[j], half = (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 72, 48, Math.PI, Math.PI), m), col = [0x7A5638, 0xB8431F, 0xF09A20, 0xFFE9A8][j];
  const out = half(R * l.r, j ? mat(col, { roughness: .7, side: THREE.DoubleSide }) : landMat({ side: THREE.FrontSide })); out.castShadow = true; g.add(out); if (l.i) g.add(half(R * l.i * .9999, mat(col, { roughness: .8, side: THREE.DoubleSide }))); const c = cutMat(); c.uniforms.uR.value = R; const f = new THREE.Mesh(l.i ? new THREE.RingGeometry(R * l.i, R * l.r, 96) : new THREE.CircleGeometry(R * l.r, 64), c); g.add(f); g.cut = c; return g;
}
/** 탐사선 */
export function probe() { const g = new THREE.Group(), w = mat(0xF4F7F5, { roughness: .3, metalness: .2 }), b = new THREE.Mesh(new THREE.CapsuleGeometry(.09, .16, 8, 20), w), t = new THREE.Mesh(new THREE.ConeGeometry(.09, .16, 20), mat(0x2C6E8F, { roughness: .3 })), r = new THREE.Mesh(new THREE.TorusGeometry(.095, .022, 10, 28), mat(0x2C6E8F)); b.position.y = .2; t.rotation.x = Math.PI; t.position.y = .04; r.rotation.x = Math.PI / 2; r.position.y = .2; g.add(b, t, r); g.traverse((m) => { if (m.isMesh) { m.material.depthTest = false; m.renderOrder = 20; } }); return g; }

/* ───────── 지각 덩어리: 1 km = KM ───────── */
export const KM = .062, BW = 3.1, BZ = 1.1, BOT = 50, SEA = 4;
const rock = (base, dots, seed) => tex(512, 512, (c, w, h) => { const r = rnd(seed); c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = dots[Math.floor(r() * dots.length)]; c.globalAlpha = .25 + r() * .5; const s = 1 + r() * 4.5; c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (.5 + r() * .5), r() * 3, 0, 7); c.fill(); } });
export class CrustBlock extends THREE.Group {
  constructor() {
    super(); const Y = (km) => (BOT - km) * KM, S = (p) => { const s = new THREE.Shape(); p.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]))); return s; };
    const slab = (p, t, z = BZ, o = {}) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.42, .42); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(S(p), { depth: z * 2, bevelEnabled: false }), mat(0xffffff, { map: t, roughness: .85, ...o })); m.position.z = -z; m.castShadow = m.receiveShadow = true; this.add(m); return m; };
    const cv = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [a + (b - a) * u, f(u)]; }), sm = (u) => u * u * (3 - 2 * u), hill = (x) => (x < -1.05 ? .12 + .1 * Math.sin(x * 4.2) + .05 * Math.sin(x * 9) : 0);
    const top = cv(-BW, -.55, 40, (u) => Y(0) + .02 + hill(-BW + (BW - .55) * u) * sm(Math.min(1, (1 - u) * 5))), slope = cv(-.55, .35, 14, (u) => Y(0) + .02 - (SEA * KM + .02) * sm(u)), bl = cv(.35, -.9, 18, (u) => Y(SEA + 5) - (35 - SEA - 5) * KM * sm(u));
    slab([...top, ...slope, ...bl, [-BW, Y(35)]], rock('#C9B39A', ['#EFE3D2', '#9C8570', '#D9A68E', '#6D5F55', '#F6EFE4'], 5)); this.sea = slab([[.35, Y(SEA)], [BW, Y(SEA)], [BW, Y(SEA + 5)], [.35, Y(SEA + 5)]], rock('#4F5554', ['#363B3B', '#6D7573', '#2A2F30', '#808884'], 8));
    slab([[-BW, 0], [BW, 0], [BW, Y(SEA + 5)], ...bl, [-BW, Y(35)]], rock('#C9552E', ['#E0743E', '#A63E1E', '#EE9254', '#8E3218'], 11), BZ, { emissive: 0x7A2408, emissiveIntensity: .35 });
    const wt = new THREE.Mesh(new THREE.ExtrudeGeometry(S([...slope.slice(3).map((q) => [q[0], q[1] + .004]), [BW, Y(SEA) + .004], [BW, slope[3][1]]]), { depth: BZ * 2 - .02, bevelEnabled: false }), new THREE.MeshPhysicalMaterial({ color: 0x3E93C8, transparent: true, opacity: .62, roughness: .08 })); wt.position.z = -BZ + .01; wt.renderOrder = 3; this.add(wt);
    const gr = slab([...top.map((q) => [q[0], q[1] + .035]), ...top.slice().reverse()], tex(64, 64, (c) => { c.fillStyle = '#6FA35A'; c.fillRect(0, 0, 64, 64); }), BZ); gr.renderOrder = 1; const r = rnd(4), leaf = mat(0x3F7F4C, { roughness: .9 }), tr = new THREE.ConeGeometry(.055, .17, 9); for (let i = 0; i < 34; i++) { const x = -BW + .1 + r() * 2.1, z = (r() - .5) * BZ * 1.8, m = new THREE.Mesh(tr, leaf); if (Math.abs(x + 1.75) < .35 && z > -.1) continue; m.position.set(x, Y(0) + .13 + hill(x), z); m.scale.setScalar(.7 + r() * .6); m.castShadow = true; this.add(m); }
    this.hill = hill; this.add(blob(BW * 1.1)); this.Y = Y;
  }
}
/** 시추 막대와 탑. put(x, y0, y1): 땅 y0에서 y1까지 뚫음 */
export class Drill extends THREE.Group {
  constructor() { super(); const y = mat(0x3C5F78, { roughness: .4, metalness: .3 }); this.rig = new THREE.Group(); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = rod(.018, .74, y); l.position.set(a * .1, .35, b * .1); l.rotation.set(-b * .2, 0, a * .2); this.rig.add(l); }); const p = rbox(.5, .05, .42, .05, y), t = rbox(.16, .07, .16, .03, y); p.position.y = 0; t.position.y = .7; this.rig.add(p, t); this.pipe = rod(.035, 1); this.bit = new THREE.Mesh(new THREE.ConeGeometry(.085, .17, 18), mat(0xE7ECEA, { metalness: .7, roughness: .3 })); this.bit.rotation.x = Math.PI; this.add(this.rig, this.pipe, this.bit); }
  put(x, y0, y1, z, rigY) { this.position.set(x, 0, z); this.rig.position.set(0, rigY, -.26); const top = rigY + .68; this.pipe.scale.y = Math.max(.01, top - y1 - .1); this.pipe.position.y = (top + y1 + .1) / 2; this.bit.position.y = y1 + .085; this.pipe.position.z = this.bit.position.z = 0; }
}
