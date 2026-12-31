// 화산과 지진의 분포 — ① 지진대와 화산대 ② 판의 경계 긋기·가까운 정도 ③ 우리나라 둘레 (A안, 3D 지구본)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World, INK } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob } from '../../lib/lab3d.js';
import { plateGlobe, geo } from '../../lib/plate-globe.js';
import { QUAKES, VOLC, ATL, COAST, BNEAR } from '../../lib/quake-data.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, rad = Math.PI / 180;   // ts: 자동 점검용 빠르기
const QZ = {
  belt: { t: ['지구 전체에 고르게 퍼져 있다', '거의 같은 곳에 띠처럼 모여 있다', '서로 멀리 떨어져 있다'], a: 1, w: ['점이 거의 없는 넓은 곳도 있었어요. 돋보기로 센 수를 떠올려 봐요', '', '지진이 많은 곳에 화산이 있는지 지구본을 돌려 살펴봐요'] },
  bnd: { t: ['판의 경계 가까이', '판의 한가운데', '큰 대륙의 한가운데'], a: 0, w: ['', '띠 밖에 남은 회색 점이 얼마나 되는지 봐요', '대륙 한가운데에는 점이 거의 없었어요'] },
  why: { t: ['섬이 많아서', '둘레의 바다가 넓어서', '판의 경계에 더 가까이 있어서'], a: 2, w: ['섬이어도 지진이 거의 없는 곳이 있어요. 흰 선을 살펴봐요', '바다가 넓은 곳이라고 지진이 많지는 않았어요', ''] },
  safe: { t: ['지진이 일어날 수 있으니 대비해야 한다', '지진이 일어나지 않으니 괜찮다', '일본에서만 일어나니 괜찮다'], a: 0, w: ['', '경주와 포항에서 일어난 지진을 찾아봐요', '경주와 포항에서 일어난 지진을 찾아봐요'] },
};
const PLN = [['유라시아판', 80, 52], ['태평양판', -150, 5], ['북아메리카판', -100, 50], ['남아메리카판', -55, -18], ['아프리카판', 18, 4], ['인도-오스트레일리아판', 112, -26], ['남극판', 60, -72], ['나스카판', -90, -20], ['필리핀판', 134, 18]];
const HI = [55, 20], LK = { g1: 1000, g3: 400 }, NA = ATL.length - 1, RE = 6371;
const fresh = () => ({ g: 'g1', q: 0, v: 0, ln: null, hi: null, lo: null, qb: -1, tr: 0, km: 0, nr: 0, qd: -1, kr: null, jp: null, qw: -1, qs: -1 });
/* q·v: 지진·화산 자료를 놓음, ln: 돋보기 자리[경도, 위도], hi·lo: 많은 곳·적은 곳 [지진, 화산], tr: 그은 곳까지, km: 띠 너비, nr: 300 km까지 넓힘, kr·jp: 우리나라·일본 [지진, 화산], qb·qd·qw·qs: 카드 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ nq: 0, nv: 0, line: 0, px: 0, py: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z);

/* ───────── 지구본 ───────── */
const wake = () => { live = .4; lab.touch(500); }, R = 1.75, SC = 1.12, RG = R * SC;
const GL = lab.add(plateGlobe(R, wake, true)); GL.scale.setScalar(SC); const CY = GL.ball.position.y * SC, UP = new THREE.Vector3(0, 0, 1);
const toLab = (v) => v.applyEuler(GL.ball.rotation).add(GL.ball.position).multiplyScalar(SC), sp = (lon, lat, r = 1) => toLab(geo(lon, lat, R * r)), front = (lon, lat, m = .12) => geo(lon, lat).applyEuler(GL.ball.rotation).z > m, spx = (lon, lat, r = 1.02) => { const v = sp(lon, lat, r); return at(v.x, v.y, v.z); };
const sph = new THREE.Sphere(new THREE.Vector3(0, CY, 0), RG), hitV = new THREE.Vector3(), EU = new THREE.Quaternion();
function ll(x, y) { lab.pick(x, y, 0); if (!lab.ray.ray.intersectSphere(sph, hitV)) return null; EU.setFromEuler(GL.ball.rotation).invert(); const v = hitV.clone().sub(sph.center).applyQuaternion(EU).normalize(); return [Math.atan2(-v.z, v.x) / rad, Math.asin(clamp(v.y, -1, 1)) / rad]; }
const ang = (a, b) => geo(a[0], a[1]).angleTo(geo(b[0], b[1])) / rad;
/* 점: 지진(동그라미)·화산(세모) */
const dotTex = (tri) => tex(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.lineJoin = 'round'; c.beginPath(); if (tri) { c.moveTo(32, 9); c.lineTo(57, 53); c.lineTo(7, 53); c.closePath(); } else c.arc(32, 32, 25, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke(); c.fillStyle = tri ? '#E0322A' : '#5B2A9C'; c.fill(); });
function dots(L, tri) {
  const n = L.length, p = new Float32Array(n * 3), s = new Float32Array(n), k = new Float32Array(n); L.forEach((q, i) => { geo(q[0], q[1], R * 1.008).toArray(p, i * 3); s[i] = tri ? 1.12 : .72 + q[2] * .3; k[i] = q[3]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setAttribute('aD', new THREE.BufferAttribute(k, 1));
  const m = new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, map: dotTex(tri), alphaTest: .45, transparent: true, toneMapped: false }), U = { uKm: { value: 0 } };
  m.onBeforeCompile = (h) => { Object.assign(h.uniforms, U); h.vertexShader = h.vertexShader.replace('uniform float size;', 'uniform float size; uniform float uKm; attribute float aS, aD; varying float vF;').replace('gl_PointSize = size;', 'vF = uKm > 0. && aD > uKm ? 1. : 0.; gl_PointSize = size * aS;'); h.fragmentShader = h.fragmentShader.replace('uniform float opacity;', 'uniform float opacity; varying float vF;').replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\nif (vF > .5) diffuseColor.rgb = mix(vec3(.93), vec3(.36, .40, .42), step(diffuseColor.g, .6));'); };
  const o = new THREE.Points(g, m); o.near = (v) => { U.uKm.value = v; }; o.frustumCulled = false; GL.ball.add(o); return o;
}
const PQ = dots(QUAKES, false), PV = dots(VOLC, true); PV.renderOrder = 1;
/* 우리나라 둘레: 자세한 지도 조각 */
const BX = [108, 158, 20, 56], cw = 2048, ch = 1476, near = (() => {
  const t = tex(cw, ch, () => {}), c = t.image.getContext('2d'), X = (lo) => (lo - BX[0]) / 50 * cw, Y = (la) => (BX[3] - la) / 36 * ch, path = (p) => { c.beginPath(); p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); };
  const im = new Image(); im.onload = () => {
    c.fillStyle = '#4780A3'; c.fillRect(0, 0, cw, ch); c.save(); c.beginPath(); COAST.forEach((p) => p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](X(a), Y(b)))); c.fillStyle = '#7C9A55'; c.fill(); c.clip(); c.imageSmoothingQuality = 'high'; const k = im.width / 360; c.globalAlpha = .72; c.drawImage(im, (BX[0] + 180) * k, (90 - BX[3]) * k, 50 * k, 36 * k, 0, 0, cw, ch); c.restore();
    c.strokeStyle = 'rgba(40,60,50,.55)'; c.lineWidth = 2.4; COAST.forEach((p) => { path(p); c.closePath(); c.stroke(); }); c.lineJoin = c.lineCap = 'round'; for (const [w, s] of [[17, 'rgba(30,50,70,.35)'], [11, '#FFF5DC']]) { c.lineWidth = w; c.strokeStyle = s; BNEAR.forEach((p) => { path(p); c.stroke(); }); }
    c.globalCompositeOperation = 'destination-in'; for (const h of [1, 0]) { const g = h ? c.createLinearGradient(0, 0, cw, 0) : c.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.08, '#000'); g.addColorStop(.92, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch); } t.needsUpdate = true; wake();
  }; im.src = new URL('../../lib/assets/earth/blue-marble.webp', import.meta.url).href;
  const g = new THREE.PlaneGeometry(1, 1, 40, 30), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = geo(BX[0] + (p.getX(i) + .5) * 50, BX[2] + (p.getY(i) + .5) * 36, 1); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(R * 1.0025); p.setXYZ(i, v.x, v.y, v.z); }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .7, envMapIntensity: .8 })); GL.ball.add(m); return m; })();
/* 그은 선 */
const TRM = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xFFF5DC, side: THREE.DoubleSide, toneMapped: false })); GL.ball.add(TRM);
function ribbon(n) { if (TRM.n === n) return; TRM.n = n; const P = ATL.slice(0, n + 1).map((q) => geo(q[0], q[1], R * 1.012)), v = [], ix = []; P.forEach((p, i) => { const d = (P[i + 1] || p).clone().sub(P[i - 1] || p).cross(p).normalize().multiplyScalar(.022); v.push(p.x + d.x, p.y + d.y, p.z + d.z, p.x - d.x, p.y - d.y, p.z - d.z); if (i) { const a = i * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } }); TRM.geometry.dispose(); const g = TRM.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); }
/* 우리나라 지진(경주·포항) */
const KQ = [[129.19, 35.76], [129.37, 36.11]].map(([a, b]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.016, 24), new THREE.MeshBasicMaterial({ color: 0x5B2A9C, toneMapped: false })), w = new THREE.Mesh(new THREE.CircleGeometry(.021, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), g = new THREE.Group(); w.position.z = -.001; g.add(w, m); const v = geo(a, b, R * 1.01); g.position.copy(v); g.quaternion.setFromUnitVectors(UP, v.clone().normalize()); GL.ball.add(g); return g; });

/* ───────── 도구 ───────── */
const YE = 0xF2B138, tool = (g) => { g.p = new THREE.Vector3(); g.fresh = true; return lab.add(g); }, hoop = (g, r) => { const h = new THREE.Mesh(new THREE.RingGeometry(r, r + .07, 44), new THREE.MeshBasicMaterial({ color: YE, toneMapped: false })); h.rotation.x = -Math.PI / 2; h.position.y = .012; g.ring = h; g.add(h, blob(r * 1.1)); return tool(g); };
const drum = tex(256, 128, (c, w, h) => { c.fillStyle = '#F7F3E6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5B2A9C'; c.lineWidth = 3; for (let j = 0; j < 3; j++) { c.beginPath(); for (let i = 0; i <= w; i += 2) { const a = Math.exp(-(((i - 70 - j * 55) / 26) ** 2)) * 17; c.lineTo(i, 24 + j * 40 + Math.sin(i * .9) * a); } c.stroke(); } });
const TK = {
  q: (() => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(1.15, .16, .8), mat(0x7A5534, { roughness: .5 })), d = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .86, 36), [new THREE.MeshStandardMaterial({ map: drum, roughness: .7 }), mat(0xB58A45, { roughness: .4 }), mat(0xB58A45, { roughness: .4 })]); b.position.y = .1; d.position.y = .52; d.rotation.z = Math.PI / 2; const s = new THREE.Mesh(new THREE.BoxGeometry(.05, .5, .05), mat(0x555B60)); s.position.set(.5, .4, 0); const s2 = s.clone(); s2.position.x = -.5; b.castShadow = d.castShadow = true; g.add(b, d, s, s2); return hoop(g, .74); })(),
  v: (() => { const g = new THREE.Group(), c = new THREE.Mesh(lathe([[.62, 0], [.45, .16], [.28, .42], [.17, .66], [.12, .66], [.08, .58], [0, .58]], 30), mat(0x6A5648, { roughness: .9 })), l = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 12), new THREE.MeshStandardMaterial({ color: 0xE0482A, emissive: 0xC22A10, emissiveIntensity: .8 })); l.scale.y = .5; l.position.y = .64; c.position.y = .03; c.castShadow = true; g.add(c, l); for (let i = 0; i < 3; i++) { const a = [.4, 2.2, 4.1][i], f = new THREE.Mesh(new THREE.CapsuleGeometry(.035, .34, 4, 8), l.material); f.position.set(Math.cos(a) * .27, .43, Math.sin(a) * .27); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * .3, -.5, Math.sin(a) * .3).normalize()); g.add(f); } return hoop(g, .72); })(),
  l: (() => { const g = new THREE.Group(), m = mat(YE, { roughness: .35 }), t = new THREE.Mesh(new THREE.TorusGeometry(1.07, .075, 14, 60), m), h = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .9, 6, 14), m), gl = new THREE.Mesh(new THREE.CircleGeometry(1.02, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .13, depthWrite: false })); h.position.set(1.2, -1.2, 0); h.rotation.z = Math.PI / 4; g.add(t, h, gl); return tool(g); })(),
  p: (() => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .6, 6), mat(YE, { roughness: .4 })), w = new THREE.Mesh(new THREE.ConeGeometry(.055, .13, 6), mat(0xE9CFA4)), k = new THREE.Mesh(new THREE.ConeGeometry(.02, .05, 6), mat(0x2B2B2B)); b.position.y = .43; w.position.y = .065; w.rotation.x = k.rotation.x = Math.PI; k.position.y = .024; g.add(b, w, k); g.rotation.set(.75, 0, -.6); return tool(g); })(),
};

/* ───────── 자리 ───────── */
const tH = () => (tall() ? { x: 0, z: 2.75 } : { x: 3.55, z: .5 }), lensH = () => { if (S.g === 'g3') { const p = tall() ? { x: W.W - 90, y: W.top + 90 } : { x: W.W - 150, y: W.top + 150 }, r = lab.pick(p.x, p.y, RG + .1); return new THREE.Vector3(r.x, r.y, RG + .1); } return tall() ? new THREE.Vector3(1.9, .75, 2.2) : new THREE.Vector3(3.3, 1.5, .8); };
const lensOn = () => S.ln && front(S.ln[0], S.ln[1], .2), lensP = () => { const v = lensOn() ? sp(S.ln[0], S.ln[1], 1.03) : lensH(); return at(v.x, v.y, v.z); }, lensS = () => LK[S.g === 'g3' ? 'g3' : 'g1'] / RE * RG;
const qH = (i) => { const w = tall() ? 480 : 350; return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 16), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 80 } : { ...qH(1), y: qH(1).y - 68 });
const TL = () => { const w = Math.min(W.W - 150, 780); return { x: W.W / 2 - w / 2, y: W.H - 74, w }; }, tP = (k) => { const t = TL(); return { x: t.x + t.w * k / 500, y: t.y }; };
const glP = () => at(0, CY, 0), glR = () => RG * lab.u, low = () => ({ x: glP().x, y: glP().y + glR() * .86 }), penP = () => spx(...ATL[S.tr], 1.02);
const count = (L, k) => { const o = geo(L[0], L[1]), m = Math.cos(k / RE), n = (D) => D.reduce((a, q) => a + (geo(q[0], q[1]).dot(o) > m), 0); return [n(QUAKES), n(VOLC)]; }, pct = (D, k) => Math.round(D.filter((q) => q[3] <= k).length / D.length * 100);
const isK = (l) => l[0] > 124.5 && l[0] < 130 && l[1] > 33 && l[1] < 42.5, isJ = (l) => !isK(l) && l[0] > 129.5 && l[0] < 147 && l[1] > 30 && l[1] < 46;
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' && S.hi && S.lo && S.qb !== QZ.belt.a ? ['belt', 'qb'] : S.g === 'g2' && S.nr && S.qd !== QZ.bnd.a ? ['bnd', 'qd'] : S.g === 'g3' && S.kr && S.jp ? (S.qw !== QZ.why.a ? ['why', 'qw'] : S.qs !== QZ.safe.a ? ['safe', 'qs'] : null) : null);
const done1 = () => S.q && S.v && S.hi && S.lo && S.qb === QZ.belt.a, done2 = () => S.nr && S.qd === QZ.bnd.a, done3 = () => S.kr && S.jp && S.qw === QZ.why.a && S.qs === QZ.safe.a;
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), F = (f, b, p) => lab.frame(f, { x: 8, y: t + 6, w: w - 16, h: h - t - b }, { snap, pitch: p });
  if (S.g === 'g3') return F({ x: 0, y: CY, z: RG - .1, w: T ? 1.35 : 2.3, h: T ? 1.5 : q ? .86 : 1.12 }, q ? (T ? 330 : 172) : 30, .02);
  F({ x: 0, y: T && S.g === 'g1' && !q ? 2 : 2.35, z: 0, w: T ? 5.2 : S.g === 'g1' ? 9 : 5.2, h: T && S.g === 'g1' && !q ? 5.6 : 4.7 }, q ? (T ? 330 : 172) : S.g === 'g2' && S.tr >= NA ? (T ? 260 : 166) : T ? 120 : 52, .16);
}
W.onSize = () => { frame(true); lab.touch(600); };
const face = (lon, lat) => { let y = -(90 + lon) * rad; const o = A.yaw ?? y; while (y - o > Math.PI) y -= 2 * Math.PI; while (o - y > Math.PI) y += 2 * Math.PI; A.yaw = y; A.pit = lat * rad; };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), tkP = () => at(tH().x, .4, tH().z);
const MISSIONS = [
  { id: 'quake', tab: 'g1', label: '지진놓기', text: '지진계를 지구본으로 끌어, 지진이 일어난 곳을 모두 찍어 보세요', ok: () => !!S.q, hint: () => H(tkP, glP, '노란 고리가 있는 지진계를 지구본 위로 끌어요') },
  { id: 'volc', tab: 'g1', label: '화산놓기', text: '이번에는 화산을 지구본으로 끌어, 화산이 있는 곳을 모두 찍어 보세요', ok: () => !!S.v, hint: () => H(tkP, glP, '화산 모형을 지구본 위로 끌어요') },
  { id: 'count', tab: 'g1', label: '돋보기로세기', text: '돋보기를 지구본에 놓아, 지진과 화산이 많은 곳과 거의 없는 곳을 한 군데씩 찾아보세요', ok: () => !!(S.hi && S.lo), hint: () => H(lensP, () => ({ x: glP().x + (S.hi ? -40 : 30), y: glP().y - 20 }), S.hi ? '지구본을 돌려 점이 거의 없는 곳을 찾아, 돋보기를 옮겨 놓아요' : '점이 빽빽한 곳에 돋보기를 놓아요. 지구본은 끌면 돌아가요') },
  { id: 'belt', tab: 'g1', label: '지진대화산대', text: '지진이 많은 곳과 화산이 많은 곳은 어떻게 퍼져 있나요? 카드를 놓아 보세요', ok: () => S.qb === QZ.belt.a, hint: () => look(glP, '지구본을 돌려 보라색 점과 붉은 세모가 있는 곳을 견주어 봐요') },
  { id: 'trace', tab: 'g2', label: '경계긋기', text: '대서양 한가운데에 지진이 줄지어 있어요. 연필을 끌어 지진이 난 곳을 따라 선을 그어 보세요', ok: () => S.tr >= NA, hint: () => H(penP, () => spx(...ATL[Math.min(NA, S.tr + 14)]), '연필을 잡고 보라색 점이 이어진 쪽으로 천천히 끌어요') },
  { id: 'near', tab: 'g2', label: '경계가까이', text: '판의 경계에서 300 km까지 띠를 넓히며, 띠 안에 드는 지진과 화산의 비율을 살펴보세요', ok: () => !!S.nr, hint: () => H(() => tP(S.km), () => tP(300), '손잡이를 오른쪽으로 끌어 띠를 넓혀요') },
  { id: 'bnd', tab: 'g2', label: '많은곳', text: '지진과 화산은 어디에서 자주 일어날까요? 카드를 놓아 보세요', ok: () => S.qd === QZ.bnd.a, hint: () => look(glP, '색이 남아 있는 점이 흰 선에서 가까운지 먼지 봐요') },
  { id: 'korea', tab: 'g3', label: '두나라비교', text: '우리나라와 일본에 돋보기를 한 번씩 놓아, 지진의 수를 견주어 보세요', ok: () => !!(S.kr && S.jp), hint: () => H(lensP, () => (S.kr ? spx(140, 37.5) : spx(127.6, 36.6)), S.kr ? '돋보기를 일본으로 옮겨 놓아요' : '돋보기를 우리나라에 놓아요') },
  { id: 'why', tab: 'g3', label: '일본의까닭', text: '일본에 지진이 더 많은 까닭은 무엇일까요? 카드를 놓아 보세요', ok: () => S.qw === QZ.why.a, hint: () => look(() => spx(140, 37), '흰 선이 어느 나라 옆을 지나는지 봐요') },
  { id: 'safe', tab: 'g3', label: '지진대비', text: '경주와 포항에서는 어떤 일이 있었나요? 지도를 보고 우리가 할 일을 골라 보세요', ok: () => S.qs === QZ.safe.a, hint: () => look(() => spx(129.3, 36), '경주와 포항에서 무슨 일이 있었는지 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 지진대와 화산대', name: '지진대와 화산대 찾기' }, { id: 'g2', tab: '2 판의 경계', name: '판의 경계와 견주기' }, { id: 'g3', tab: '3 우리나라', name: '우리나라 둘레 살펴보기' }];
const shell = new StageShell({
  unit: '22-2-2-3-02', title: '화산과 지진의 분포', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ many: S.hi ? `지진 ${S.hi[0]}·화산 ${S.hi[1]}` : '', few: S.lo ? `지진 ${S.lo[0]}·화산 ${S.lo[1]}` : '', band: S.km ? S.km + ' km' : '', koreaJapan: S.kr && S.jp ? `${S.kr[0]}:${S.jp[0]}` : '' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) { const n = S.ln && S.g !== 'g2' ? count(S.ln, LK[S.g]) : [0, 0]; window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, quakesShown: !!S.q, volcanoesShown: !!S.v, lensQuakes: n[0], lensVolcanoes: n[1], traced: Math.round(S.tr / NA * 100), bandKm: S.km, quakesNearPct: S.km ? pct(QUAKES, S.km) : 0, volcanoesNearPct: S.km ? pct(VOLC, S.km) : 0, koreaQuakes: S.kr ? S.kr[0] : null, japanQuakes: S.jp ? S.jp[0] : null }); }
  lab.touch(600); shell.check();
}
function go(g) { kit.end_(true); S.ln = null; S.g = g; enter(); }
function enter() {
  W.size(); lab.home(); frame(true); A = fr(); if (S.qb !== QZ.belt.a) S.qb = -1; const n = S.g !== 'g1'; A.nq = n || S.q ? QUAKES.length : 0; A.nv = n || S.v ? VOLC.length : 0; A.line = S.g === 'g3' || S.tr >= NA ? 1 : 0;
  Object.values(TK).forEach((m) => { m.fresh = true; }); if (S.g === 'g1') face(150, 12); if (S.g === 'g2') S.tr >= NA ? face(170, 10) : face(-27, 8); if (S.g === 'g3') face(134.5, 38); A.y2 = A.yaw; A.p2 = A.pit; GL.ball.rotation.set(A.p2, A.y2, 0, 'XYZ');
  spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done1()) return say('g1', '지진이 자주 일어나는 <b>지진대</b>와 화산이 많은 <b>화산대</b>는 거의 겹쳐요. 태평양 둘레에 특히 많아요', '다음', () => go('g2'));
  if (S.g === 'g2' && done2()) return say('g2', '지구의 겉은 여러 조각의 <b>판</b>으로 되어 있고, 판은 조금씩 움직여요. 그래서 <b>판의 경계</b>에서 지진과 화산 활동이 자주 일어나요', '다음', () => go('g3'));
  if (S.g === 'g3' && done3()) return say('g3', '우리나라는 일본보다 판의 경계에서 멀지만 <b>지진이 일어날 수 있어요</b>. 미리 알고 대비해요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 2800) => { shell.clearBubbles(); shell.bubble(p.x, Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function put(k) { S[k] = 1; sound.ding(); hi(low(), k === 'q' ? '규모 6.5 이상의 큰 지진 2,303번을 지구본에 찍어요' : '화산 1,571개를 지구본에 찍어요', 3600); }
function setLens(l) {
  if (S.g === 'g3') l = isK(l) ? [127.8, 37.2] : isJ(l) ? [140, 37.5] : l;   // 나라 가까이에 놓으면 대표 자리로 붙음
  S.ln = l; const n = count(l, LK[S.g]);
  if (S.g === 'g1') { if (n[0] >= HI[0] && n[1] >= HI[1] && !S.hi) { S.hi = n; sound.ding(); } else if (n[0] + n[1] <= 10 && !S.lo) { S.lo = n; sound.ding(); } else if (!S.hi || !S.lo) { sound.tick?.(); hi(low(), n[0] + n[1] <= 10 || (n[0] >= HI[0] && n[1] >= HI[1]) ? (S.hi ? '이미 찾았어요. 점이 거의 없는 곳도 찾아봐요' : '이미 찾았어요. 점이 빽빽한 곳도 찾아봐요') : `이곳은 중간쯤이에요. 점이 더 ${S.hi ? '드문' : '빽빽한'} 곳을 찾아봐요`, 3000); } }
  if (S.g === 'g3') { const k = isK(l) ? 'kr' : isJ(l) ? 'jp' : ''; if (k && !S[k]) { S[k] = n; sound.ding(); } else if (k) S[k] = n; if (S.kr && S.jp && !done3()) S.ln = null; }
}
function ink(l) { const a = A.lp || ATL[S.tr], v0 = geo(...a), v1 = geo(...l), n = Math.ceil(v0.angleTo(v1) / rad / 2) || 1; for (let i = 1; i <= n; i++) { const v = v0.clone().lerp(v1, i / n).normalize(); while (S.tr < NA && v.angleTo(geo(...ATL[S.tr + 1])) / rad < 6) S.tr++; } A.lp = l; if (S.tr >= NA) traced(); else if (ang(l, ATL[S.tr]) > 16 && !A.far) { A.far = 1; hi(penP(), '점이 이어진 곳을 따라가요. 여기부터 다시 그어요', 2000); } }
function traced() { S.tr = NA; kit.end_(true); sound.chime(); face(-60, 10); hi(low(), '이런 선이 판의 경계예요. 지구의 겉은 여러 조각의 판으로 나뉘어 있어요', 4200); push(); }
function band(k) { if (k !== S.km) shell.clearBubbles(); S.km = k; if (k >= 300 && !S.nr) { S.nr = 1; kit.end_(true); S.km = 300; sound.ding(); hi(low(), `300 km 띠 안에 지진은 약 ${pct(QUAKES, 300)} %, 화산은 약 ${pct(VOLC, 300)} %가 들어요`, 3600); push(); } }
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i === Z.a) { S[s] = i; shell.clearBubbles(); sound.chime(); if (q === 'bnd') hi(low(), '하와이처럼 판의 안쪽에 있는 화산도 조금 있어요', 3600); } else { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3400); } }

/* ───────── 끌기 ───────── */
const lensUse = () => (S.g === 'g1' ? S.q && S.v && !Q() : S.g === 'g3' ? !Q() : false), next = () => (S.g === 'g1' ? (!S.q ? 'q' : !S.v ? 'v' : '') : '');
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null);
  if (Q()) for (let i = 0; i < 3; i++) { const q = qH(i); if (Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6) return { n: 'c' + i, x: q.x, y: q.y }; }
  if (S.g === 'g2' && S.tr >= NA && !Q()) { const r = it('tl', tP(S.km), 46); if (r) return r; }
  if (next()) { const r = it('t' + next(), tkP(), 66); if (r) return r; }
  if (lensUse()) { const p = lensP(), k = lensS() * lab.u, r = it('ln', p, k + 14) || it('ln', { x: p.x + k * 1.2, y: p.y + k * 1.2 }, k * .7); if (r) return { n: 'ln', x: p.x, y: p.y }; }
  if (S.g === 'g2' && S.tr < NA) { const p = penP(), r = it('pn', p, 46) || it('pn', { x: p.x + 22, y: p.y - 40 }, 40); if (r) return { n: 'pn', x: p.x, y: p.y }; }
  if (A.lg) for (const i of [0, 1]) if (Math.abs(x - A.lg[0]) < 110 && Math.abs(y - A.lg[1] - i * 36) < 18) return { n: i ? 'kv' : 'kq', x, y };
  if (Math.hypot(x - glP().x, y - glP().y) < glR() * 1.02 || S.g === 'g3') return { n: 'gl', x, y };
  return null;
}
function move(d, x, y) {
  live = .3; if (d.n === 'tl') { const t = TL(); band(Math.round(clamp((d.x - t.x) / t.w, 0, 1) * 50) * 10); }
  if (d.n === 'gl') { const lx = d.lx ?? d.x0, ly = d.ly ?? d.y0; A.yaw += (x - lx) / glR(); A.pit = clamp(A.pit + (y - ly) / glR(), -1.4, 1.4); if (S.g === 'g3') { A.yaw = clamp(A.yaw, -(90 + 148) * rad, -(90 + 122) * rad); A.pit = clamp(A.pit, 29 * rad, 46 * rad); } d.lx = x; d.ly = y; }
  if (d.n === 'pn') { const l = ll(d.x, d.y); if (l) ink(l); }
}
function drop(d, cancel) {
  A.lp = null; A.far = 0; if (cancel) { talk(); return; } const n = d.n; if (n[0] === 'k') { const h = 'h' + n[1]; A[h] = !A[h]; sound.tick?.(); }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(+n[1]); }
  if (n === 'tq' || n === 'tv') { if (Math.hypot(d.x - glP().x, d.y - glP().y) < glR() * 1.12) put(n[1]); }
  if (n === 'ln') { const l = ll(d.x, d.y); if (l) setLens(l); else S.ln = null; }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (next()) put(next());
  else if (S.g === 'g1') { if (!S.hi) { face(140, 36); setLens([141, 37]); } else if (!S.lo) { face(95, 58); setLens([90, 65]); } }
  else if (S.g === 'g2') { if (S.tr < NA) { S.tr = Math.min(NA, S.tr + 16); if (S.tr >= NA) traced(); } else band(Math.min(500, S.km + 100)); }
  else setLens(!S.kr ? [127.6, 36.6] : [140, 37.5]);
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
W.onTick = (dt) => { dt *= TS; const V = { tools: [], rings: [] }; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); scene(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
function scene(V, d, dt) {
  A.lg = null; const g = S.g, idle = !shell.locked && !d, T = tall(), G3 = g === 'g3'; Object.values(TK).forEach((m) => { m.visible = false; });
  A.y2 = damp(A.y2, A.yaw, d && d.n === 'gl' ? 24 : 5, dt); A.p2 = damp(A.p2, A.pit, d && d.n === 'gl' ? 24 : 5, dt); if (Math.abs(A.y2 - A.yaw) + Math.abs(A.p2 - A.pit) > .002) live = .15; GL.ball.rotation.set(A.p2, A.y2, 0, 'XYZ'); GL.ball.updateMatrixWorld(true);
  const grow = (k, n, on) => { const N = n.length; if (on && A[k] < N) { A[k] = Math.min(N, A[k] + dt * N / 3.2); live = .15; } }; grow('nq', QUAKES, S.q); grow('nv', VOLC, S.v); PQ.geometry.setDrawRange(0, Math.floor(A.nq)); PV.geometry.setDrawRange(0, Math.floor(A.nv)); PQ.visible = A.nq > 0 && !A.hq; PV.visible = A.nv > 0 && !A.hv && !(g === 'g2' && S.tr < NA); PQ.material.size = clamp(lab.u * (G3 ? .034 : .088), 8, 17); PV.material.size = clamp(lab.u * (G3 ? .036 : .088), 8, 18);
  const ln = G3 || (g === 'g2' && S.tr >= NA) ? 1 : 0; if (Math.abs(A.line - ln) > .004) { A.line = damp(A.line, ln, 2.2, dt); live = .15; } else A.line = ln; GL.line(A.line, G3 ? 28 : 55); const km = g === 'g2' && S.tr >= NA ? S.km : 0; GL.band(km); PQ.near(km); PV.near(km); near.visible = G3; TRM.visible = g === 'g2' && S.tr > 0 && A.line < .9; if (g === 'g2') ribbon(S.tr); const kq = G3 && S.qw === QZ.why.a; KQ.forEach((m) => { m.visible = kq; });
  GL.children.forEach((m) => { if (m !== GL.ball) m.visible = !G3; });
  ({ g1: s1, g2: s2, g3: s3 })[g](V, d, dt, idle); if (lensUse()) lens(d, dt);
  if (g !== 'g3') { const c = glP(), p = { x: T ? 110 : c.x - glR() * 1.12 - 110, y: T ? W.top + 44 : c.y - (g === 'g1' ? 100 : 30) }; tag('gt', p, 'name', '<small>지구본을 끌면<br>돌려 볼 수 있어요</small>'); }
  const q = Q(); if (q) { const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1, b0 = V.back; V.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; if (i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); }
}
function lens(d, dt) {
  const m = TK.l, h = d && d.n === 'ln', s = lensS(); m.visible = true; let l = null; if (h) { l = ll(d.x, d.y); const v = l ? sp(l[0], l[1], 1.03) : (() => { const r = lab.pick(d.x, d.y, S.g === 'g3' ? RG + .1 : .9); return new THREE.Vector3(r.x, r.y, r.z); })(); go3(m, v.x, v.y, v.z, 30, dt); } else { const v = lensOn() ? sp(S.ln[0], S.ln[1], 1.03) : lensH(); if (lensOn()) l = S.ln; go3(m, v.x, v.y, v.z, 14, dt); }
  m.scale.setScalar(s); const q = new THREE.Quaternion(); if (l) q.setFromUnitVectors(UP, geo(l[0], l[1]).applyEuler(GL.ball.rotation)); m.quaternion.copy(q);
  const p = at(m.p.x, m.p.y, m.p.z), k = s * lab.u; if (l) { const n = count(l, LK[S.g]); tag('ln', { x: p.x, y: p.y - k - 26 }, 'pill', `지진 ${n[0]} · 화산 ${n[1]}`); } else if (!h) tag('ln', { x: p.x, y: p.y + k + 40 }, 'name', `돋보기 <small>반지름 ${LK[S.g].toLocaleString()} km</small>`);
}
const rec = (id, p, a, n) => tag(id, p, 'name', `${a} ${n ? `<b>지진 ${n[0]} · 화산 ${n[1]}</b>` : '<small>아직 못 찾았어요</small>'}`);
function legend(x, y, v = true) { const o = (h, t) => (h ? `<span style="opacity:.4">${t}</span>` : t); kit.label('k1', x, y, 'name', o(A.hq, '<span style="color:#5B2A9C">●</span> 지진 <small>규모 6.5 이상, 1965~2016년</small>')); if (v) { kit.label('k2', x, y + 36, 'name', o(A.hv, '<span style="color:#E0322A">▲</span> 화산')); if (S.g !== 'g3') { kit.label('k0', x, y + 70, 'name', '<small>누르면 숨기거나 보여요</small>'); A.lg = [x, y]; } } }
function s1(V, d, dt, idle) {
  const k = next(), T = tall(), c = glP(), x = T ? 120 : c.x - glR() * 1.12 - 155;
  if (k) { const m = TK[k], h = d && d.n === 't' + k; m.visible = true; m.ring.visible = idle; if (h) { const r = lab.pick(d.x, d.y, 2.2); go3(m, r.x, r.y - .4, 2.2, 24, dt); } else { go3(m, tH().x, 0, tH().z, 9, dt); tag('tk', T ? at(tH().x, 0, tH().z + .7) : at(tH().x, 1.12, tH().z), 'name', k === 'q' ? '지진계' : '화산', T ? 4 : -4); } }
  if (S.q) legend(T ? W.W - 150 : x, T ? W.top + 36 : c.y - 24, !!S.v);
  if (S.v) { const q = T && Q(); rec('r1', { x: T ? 190 : x, y: T ? W.H - (q ? 345 : 150) : c.y + 92 }, '많은 곳', S.hi); rec('r2', { x: q ? W.W - 190 : T ? 190 : x, y: T ? W.H - (q ? 345 : 112) : c.y + 130 }, '거의 없는 곳', S.lo); }
}
function sliderDraw(V, k) { const t = TL(), p = tP(k); V.back = (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(t.x + t.w, t.y); c.stroke(); c.strokeStyle = '#2C7A63'; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(p.x, t.y); c.stroke(); c.lineCap = 'butt'; c.fillStyle = '#F2B138'; c.beginPath(); c.arc(p.x, p.y, 21, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = INK; c.font = W.font(20, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('↔', p.x, p.y + 1); }; for (const n of [0, 300, 500]) kit.label('s' + n, tP(n).x, t.y + 36, 'name', n ? n + ' km' : '경계'); kit.label('sl', clamp(p.x, 140, W.W - 140), t.y - 50, 'pill', k ? `경계에서 ${k} km까지` : '띠 넓히기'); }
function s2(V, d, dt, idle) {
  const c = glP(), T = tall(), ok = S.tr >= NA;
  if (!ok) { const m = TK.p, h = d && d.n === 'pn', l = h && ll(d.x, d.y), v = l ? sp(l[0], l[1], 1.015) : sp(...ATL[S.tr], 1.015); m.visible = true; go3(m, v.x, v.y, v.z, 30, dt); V.back = (c) => { c.fillStyle = 'rgba(255,245,220,.95)'; for (let i = S.tr + 2; i <= Math.min(NA, S.tr + 12); i += 2) { const q = spx(...ATL[i], 1.01); c.globalAlpha = 1 - (i - S.tr - 2) / 14; c.beginPath(); c.arc(q.x, q.y, 4, 0, 7); c.fill(); } c.globalAlpha = 1; }; if (!S.tr && !h) tag('p0', penP(), 'name', '여기부터', 26); if (front(...ATL[NA], .05)) tag('p1', spx(...ATL[NA]), 'name', '여기까지', 26); legend(T ? W.W - 150 : c.x + glR() * 1.12 + 130, T ? W.top + 36 : c.y - 30, false); return; }
  if (!Q()) sliderDraw(V, S.km); const x = T ? W.W - 150 : c.x + glR() * 1.12 + 150, y = T ? W.top + 60 : c.y - 20; if (S.km) kit.label('np', x, y, 'name', `<b>띠 안에 드는 비율</b><br><span style="color:#5B2A9C">●</span> 지진 약 <b>${pct(QUAKES, S.km)} %</b><br><span style="color:#E0322A">▲</span> 화산 약 <b>${pct(VOLC, S.km)} %</b>`); else legend(x, y);
  if (front(-155.5, 19.5, .3)) tag('hw', spx(-155.5, 19.5), 'name', '<small>하와이(판의 안쪽 화산)</small>', -22); if (A.line > .5) PLN.forEach(([n, a, b], i) => { if (front(a, b, .42)) tag('n' + i, spx(a, b), 'name', `<small>${n}</small>`); });
}
function s3(V, d, dt, idle) {
  V.back = (c) => { const h = W.top + 6, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(226,238,235,.96)'); g.addColorStop(.55, 'rgba(226,238,235,.8)'); g.addColorStop(1, 'rgba(226,238,235,0)'); c.fillStyle = g; c.fillRect(0, 0, W.W, h); };
  const T = tall(), nm = (id, a, b, t, cls = 'name') => { if (front(a, b, .5)) tag(id, spx(a, b, 1.003), cls, t); };
  legend(T ? 150 : 160, W.top + 40); kit.label('k3', T ? 150 : 160, W.top + 112, 'name', '<span style="color:#C9A55A">━</span> 판의 경계');
  if (!d || d.n !== 'ln') { if (!S.kr) nm('c1', 127.6, 37.4, '우리나라'); if (!S.jp) nm('c2', 138.3, 36.6, '일본'); }
  nm('p1', 119, 47, '<small>유라시아판</small>'); nm('p2', 149, 33, '<small>태평양판</small>'); nm('p3', 134.5, 27, '<small>필리핀판</small>');
  if (S.qw === QZ.why.a) { nm('q1', T ? 133 : 135, T ? 39.6 : 37.4, '경주 규모 5.8 <small>2016년</small><br>포항 규모 5.4 <small>2017년</small>'); nm('v1', 128.1, 43.1, '<small>백두산</small>'); nm('v2', 125.4, 32.6, '<small>한라산</small>'); }
  if (!Q()) { const y = W.H - (T ? 90 : 60); rec('r1', { x: W.W / 2 - 130, y }, '우리나라', S.kr); rec('r2', { x: W.W / 2 + 130, y }, '일본', S.jp); }
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, pos: { glP, tkP, lensP, penP, tP, qH, qS, spx, atl: (i) => spx(...ATL[i]) }, count };   // 자동 점검용
