// 호흡과 광합성의 관계 — ① BTB 용액 속 검정말(맑은 날·흐린 날·밤) ② 하루 동안 드나드는 기체 ③ 엽록체와 미토콘드리아(물질과 에너지) (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rnd, rbox, rod, Vessel, Bubbles, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  pd: { t: ['B 파란색 · C 노란색', 'B 노란색 · C 파란색', 'B와 C 모두 파란색'], a: -1 },
  wb: { t: ['광합성으로 산소가 줄어서', '호흡으로 이산화 탄소가 늘어서', '광합성으로 이산화 탄소가 줄어서'], a: 2, w: ['광합성을 하면 산소는 줄어들까요, 늘어날까요?', '이산화 탄소가 늘면 용액은 노란색이 돼요. B는 무슨 색인가요?', ''] },
  wc: { t: ['빛이 없어 호흡만 해서', '빛이 없어 광합성만 해서', '빛이 없어 아무것도 안 해서'], a: 0, w: ['', '광합성에는 빛이 필요해요. 포일로 감싼 C는 빛을 받았나요?', '아무것도 하지 않았다면 A처럼 초록색 그대로일 거예요'] },
  cl: { t: ['호흡량이 광합성량보다 많아서', '광합성량과 호흡량이 비슷해서', '광합성과 호흡을 모두 멈춰서'], a: 1, w: ['호흡량이 더 많다면 이산화 탄소가 늘어 노란색이 될 거예요', '', '흐린 날에도 약한 빛이 있고, 호흡은 늘 일어나요'] },
  dq: { t: ['이산화 탄소', '아무것도 나오지 않아요', '산소'], a: 2, w: ['이산화 탄소는 들어가는 수가 더 많아요. 산소도 세어 봐요', '왼쪽 광합성과 오른쪽 호흡의 분자 수가 서로 같은가요?', ''] },
  nq: { t: ['호흡만 해요', '광합성만 해요', '광합성과 호흡을 모두 해요'], a: 0, w: ['', '왼쪽 광합성의 분자가 움직이고 있나요?', '왼쪽 광합성의 분자가 움직이고 있나요?'] },
  bq: { t: ['광합성과 호흡을 모두 멈춰서', '광합성량과 호흡량이 같아서', '호흡량이 광합성량보다 많아서'], a: 1, w: ['왼쪽과 오른쪽에서 분자가 움직이고 있어요', '', '왼쪽과 오른쪽의 분자 수를 견주어 봐요'] },
  en: { t: ['포도당을 만드는 데', '빛을 내는 데', '싹트고 자라는 데'], a: 2, w: ['포도당을 만드는 것은 광합성이에요. 이때는 빛에너지를 써요', '식물은 빛을 내지 않아요. 식물이 살아가는 데 필요한 일을 떠올려 봐요', ''] },
};
const fresh = () => ({ g: 'g1', fo: 0, w: 0, sh: -1, r: 0, pd: -1, wb: -1, wc: -1, cl: -1, h: 9, cu: 0, nv: 0, no: 0, dq: -1, ni: 0, nq: -1, ba: 0, bq: -1, o: [0, 0, 0, 0], so: [-1, -1, -1, -1, -1, -1], en: -1 });
/* fo: 포일로 C를 감쌈, w: 날씨(0 맑음 1 흐림 2 밤), sh: 지금 보이는 결과의 날씨(-1 처음 용액), r: 해 본 날씨(비트), pd·wb·wc·cl·dq·nq·bq·en: 카드 답, h: 시각, cu: ②에서 흐린 날, nv: 식물 밖에서 보기(실제로 드나드는 기체), no·ni·ba: 낮·밤·균형을 찾음, o: 옮긴 물질[포도당, 산소, 이산화 탄소, 물], so: 특징 카드의 자리(0 광합성 1 호흡) */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, run: null, k: S.sh < 0 ? 0 : 1, fl: 0, by: 0, dk: 0 }); let A = fr();
const WN = ['맑은 날', '흐린 날', '밤'], LW = [1, 1 / 3, 0], PM = 3, SF = ['엽록체가 있는 세포에서', '빛과 관계없이 항상', '에너지를 저장', '살아 있는 모든 세포에서', '빛이 있을 때만', '에너지를 방출'], SA = [0, 1, 0, 1, 0, 1], ON = ['포도당', '산소', '이산화 탄소', '물'];
/** 30분 동안 이산화 탄소 변화량(상대값): 호흡량 1, 광합성량 3 × 빛 */
const dC = (i, w) => (i === 0 ? 0 : (1 - PM * (i === 2 ? 0 : LW[w])) * 30), cN = (x) => (x <= -10 ? '파란색' : x >= 10 ? '노란색' : '초록색'), CC = { 파란색: '#2456C8', 초록색: '#2E9A50', 노란색: '#D9B21E' };
const lh = (h) => (h <= 6 || h >= 18 ? 0 : Math.sin(Math.PI * (h - 6) / 12) ** 1.144 * (S.cu ? 1 / 3 : 1)), PH = (h = S.h) => PM * lh(h), nP = () => Math.round(PH() * 2), eqH = () => Math.abs(PH() - 1) < .02, nvOn = () => !!S.nv && !Q(), hT = (h) => `${Math.floor(h)}시${h % 1 ? ' 30분' : ''}`;
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));


/* ───────── 검정말 ───────── */
const LEAF = new THREE.SphereGeometry(1, 10, 8);
/** 검정말 한 포기(높이 h, 잎 길이 l) */
function plant(h, l, seed = 3) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x23701C, roughness: .6 }), r = rnd(seed), n = Math.floor(h / (l * .52)), I = new THREE.InstancedMesh(LEAF, m, n * 6), o = new THREE.Object3D(), bend = (y) => Math.sin(y / h * 2.6) * h * .035; let k = 0;
  const st = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map((f) => new V3(bend(f * h), f * h, 0))), 24, l * .07, 8), m); g.add(st);
  for (let i = 0; i < n; i++) { const y = (i + .6) / n * h, top = i > n - 4 ? .7 : 1; for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283 + i * .5 + r() * .3, up = .55 + r() * .3 + (i / n) * .25, L = l * top * (.85 + r() * .3); o.position.set(bend(y) + Math.cos(a) * Math.cos(up) * L * .5, y + Math.sin(up) * L * .5, Math.sin(a) * Math.cos(up) * L * .5); o.rotation.set(0, -a, up - Math.PI / 2, 'YXZ'); o.rotation.set(0, 0, 0); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)).normalize()); o.scale.set(l * .13, L * .5, l * .13); o.updateMatrix(); I.setMatrixAt(k++, o.matrix); } } I.frustumCulled = false; I.castShadow = true; g.add(I); g.m = m; return g;
}
const tubeV = (r, h, col) => { const p = [[0, 0]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } p.push([r, h * .5], [r, h]); return new Vessel({ profile: p, liquid: col, wall: .025, blob: false }); };

/* ───────── ① BTB 시험관 ───────── */
const T1 = new THREE.Group(); lab.add(T1); const TX = [-1.5, 0, 1.5], TB_ = .3, TH = 2.6, TR = .36; const add1 = (v) => { T1.add(v); lab.vessels.includes(v) || lab.vessels.push(v); return v; };
const TU = TX.map((x, i) => { const v = add1(tubeV(TR, TH, 0x349650)); v.put(x, TB_, 0); v.lv = 2.05; v.L.u.uA.value = .78; if (i) { const p = plant(1.7, .34, 3 + i); p.position.y = .12; p.m.transparent = true; p.m.depthWrite = true; p.traverse((o) => { o.renderOrder = 7; }); v.inside.add(p); } return v; });
{ const wd = mat(0xB98A55, { roughness: .75 }); const b = rbox(4.5, .2, 1.1, .1, wd); T1.add(b, blob(2.6)); [-2.12, 2.12].forEach((x) => { const p = rbox(.16, 1.85, .5, .05, wd); p.position.set(x, .18, -.1); T1.add(p); }); const bar = rbox(4.3, .12, .22, .05, wd); bar.position.set(0, 1.75, -.5); T1.add(bar); TX.forEach((x) => { const t = mesh(new THREE.TorusGeometry(TR + .06, .035, 10, 48), steelMat, x, 1.8, 0); t.rotation.x = Math.PI / 2; T1.add(sh(t)); }); }
TX.forEach((x) => { const c = mesh(lathe([[0, .3], [.43, .3], [.45, .26], [.45, .06], [.35, .04], [.33, -.12], [0, -.12]], 40), mat(0x39413E, { roughness: .8 }), x, TB_ + TH); T1.add(sh(c)); });
const FM = new THREE.MeshStandardMaterial({ color: 0xDDE3E6, metalness: .92, roughness: .34, flatShading: true, side: THREE.DoubleSide }), FOIL = (() => { const g = new THREE.CylinderGeometry(TR + .08, TR + .08, 2.5, 34, 26, true), p = g.attributes.position, r = rnd(5); for (let i = 0; i < p.count; i++) { const f = 1 + (r() - .5) * .1, y = p.getY(i), e = clamp((-.85 - y) / .4, 0, 1); p.setX(i, p.getX(i) * f * (1 - e * .5)); p.setZ(i, p.getZ(i) * f * (1 - e * .5)); } g.computeVertexNormals(); const m = mesh(g, FM, TX[2], TB_ + 1.22); T1.add(sh(m)); return m; })();
const ROLL = new THREE.Group(); { const c = mesh(new THREE.CylinderGeometry(.24, .24, 1.3, 40), new THREE.MeshStandardMaterial({ color: 0xDDE3E6, metalness: .9, roughness: .3 })), i = mesh(new THREE.CylinderGeometry(.11, .11, 1.36, 24), mat(0xB08A5A)); c.rotation.z = i.rotation.z = Math.PI / 2; const s = mesh(new THREE.PlaneGeometry(1.3, .8, 12, 6), FM, 0, -.2, .42); s.rotation.x = -Math.PI / 2 + .1; [-.62, .62].forEach((x) => { const y = mesh(new THREE.TorusGeometry(.26, .045, 10, 36), yel(), x); y.rotation.y = Math.PI / 2; ROLL.add(y); }); ROLL.add(sh(c), i, sh(s)); T1.add(ROLL); }
const BUB = new Bubbles(30, .26); TU[1].inside.add(BUB); BUB.position.y = .3;
/** 창밖 하늘: 맑음·흐림·밤 */
const SKY = [0, 1, 2].map((k) => tex(640, 300, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h), q = [['#7CC4F0', '#D8F0FB'], ['#8E9BA6', '#C6CFD5'], ['#0E1836', '#2B3A66']][k]; g.addColorStop(0, q[0]); g.addColorStop(1, q[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rnd(4 + k), cl = (x, y, s, col) => { c.fillStyle = col; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(x + (i - 3) * s * .55, y - Math.sin(i / 6 * 3.14) * s * .5, s * (.45 + r() * .25), 0, 7); c.fill(); } };
  if (k === 0) { const s = c.createRadialGradient(120, 80, 10, 120, 80, 130); s.addColorStop(0, '#FFFDF0'); s.addColorStop(.25, 'rgba(255,244,190,.95)'); s.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); c.fillStyle = '#FFF3B8'; c.beginPath(); c.arc(120, 80, 34, 0, 7); c.fill(); cl(430, 90, 44, 'rgba(255,255,255,.92)'); cl(560, 160, 30, 'rgba(255,255,255,.8)'); }
  if (k === 1) { cl(120, 80, 70, '#B9C3CA'); cl(330, 70, 80, '#A9B4BC'); cl(530, 90, 74, '#BCC6CC'); c.strokeStyle = 'rgba(235,243,248,.75)'; c.lineWidth = 2.5; for (let i = 0; i < 70; i++) { const x = r() * w, y = 110 + r() * 190; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 18); c.stroke(); } }
  if (k === 2) { c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { c.globalAlpha = .4 + r() * .6; c.beginPath(); c.arc(r() * w, r() * h * .85, 1 + r() * 1.6, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#F6EEC4'; c.beginPath(); c.arc(130, 82, 34, 0, 7); c.fill(); c.fillStyle = '#121D3E'; c.beginPath(); c.arc(148, 72, 31, 0, 7); c.fill(); }
  c.fillStyle = ['#7DB66A', '#6F8C6C', '#16243A'][k]; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 20) c.lineTo(x, h - 34 - Math.sin(x / 70) * 14 - Math.sin(x / 31) * 5); c.lineTo(w, h); c.fill(); }));
const WIN = new THREE.Group(); { WIN.m = new THREE.MeshBasicMaterial({ map: SKY[0], toneMapped: false }); const p = mesh(new THREE.PlaneGeometry(6, 2.8), WIN.m); WIN.add(p); const wh = mat(0xF4F3EC, { roughness: .5 }); [[0, 1.45, 6.3, .18], [0, -1.45, 6.3, .18], [-3.05, 0, .18, 3], [3.05, 0, .18, 3], [0, 0, .12, 2.8]].forEach(([x, y, w, h]) => { const b = rbox(w, h, .16, .03, wh); b.position.set(x, y - h / 2, .05); WIN.add(b); }); WIN.position.set(0, 2.15, -2.3); T1.add(WIN); }

/* ───────── ② 나무와 드나드는 기체 ───────── */
const AM = { O: mat(0xD9342B, { roughness: .35 }), C: mat(0x33393B, { roughness: .4 }), H: mat(0xF4F5F1, { roughness: .35 }) }, SP = new THREE.SphereGeometry(1, 26, 18), at3 = (e, x, y, z = 0, r = 1) => { const m = mesh(SP, AM[e], x, y, z); m.scale.setScalar(r * (e === 'H' ? .17 : .24)); return m; };
function molec(k) { const g = new THREE.Group(); if (k === 'h2o') g.add(at3('O', 0, .05), at3('H', -.21, -.12), at3('H', .21, -.12)); else if (k === 'co2') g.add(at3('C', 0, 0), at3('O', -.33, 0), at3('O', .33, 0)); else if (k === 'o2') g.add(at3('O', -.17, 0), at3('O', .17, 0)); else { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, x = Math.cos(a) * .32, y = Math.sin(a) * .3; g.add(at3(i ? 'C' : 'O', x, y, 0, .8)); if (i) { g.add(at3(i % 2 ? 'O' : 'H', x * 1.75, y * 1.75, .06, .8)); g.add(at3('H', x * 1.4, y * 1.4, -.2, .7)); } } } g.traverse((m) => { m.castShadow = true; }); return g; }
const T2 = new THREE.Group(); lab.add(T2); const TREE = new THREE.Group(), LM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .75 }), GRD = new THREE.Group(); T2.add(TREE, GRD); {
  const bk = mat(0x8A5E3A, { roughness: .9 }), tr = mesh(lathe([[.5, 0], [.3, .25], [.24, .9], [.2, 1.7], [.12, 2.5], [0, 2.6]], 20), bk); TREE.add(sh(tr)); [[.75, 2.3, .5], [-.75, 2.25, -.55], [.2, 2.7, .1]].forEach(([x, y, r]) => { const b = mesh(new THREE.CylinderGeometry(.06, .13, 1.2, 10), bk, x * .45, y - .35); b.rotation.z = -r * 1.6; TREE.add(sh(b)); });
  const BL = [[0, 2.75, 0, 1.05], [-.95, 2.3, .1, .75], [.95, 2.35, .1, .78], [-.5, 3.3, -.1, .72], [.55, 3.35, -.1, .74], [0, 2.2, .5, .62]], g = new THREE.SphereGeometry(1, 6, 4), n = 900, I = new THREE.InstancedMesh(g, LM, n), r = rnd(8), o = new THREE.Object3D(), c = new THREE.Color(); BL.forEach(([x, y, z, s]) => { const b = mesh(new THREE.SphereGeometry(s * .9, 24, 18), mat(0x2F7A2C, { roughness: .9 }), x, y, z); TREE.add(sh(b)); });
  for (let i = 0; i < n; i++) { const b = BL[i % BL.length], a = r() * 6.283, u = r() * 1.8 - .8, q = Math.sqrt(1 - Math.min(1, u * u)), d = new V3(Math.cos(a) * q, u, Math.sin(a) * q).normalize(); o.position.set(b[0], b[1], b[2]).addScaledVector(d, b[3] * (.9 + r() * .16)); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d); o.rotateX(.5 + r() * .6); const k = .8 + r() * .5; o.scale.set(.1 * k, .025, .17 * k); o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i, c.set(['#3F9A38', '#58B148', '#2F8230', '#74C05A'][Math.floor(r() * 4)])); } I.castShadow = true; I.frustumCulled = false; TREE.add(I);
  const gr = mat(0x7DB95F, { roughness: 1 }), f = mesh(new THREE.CircleGeometry(30, 60), gr); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; GRD.add(f, blob(1.3)); [[-9, -9, 6, 1.9], [2, -12, 8, 2.2], [11, -10, 6, 1.7]].forEach(([x, z, w, h], i) => { const m = mesh(new THREE.SphereGeometry(1, 32, 16), mat([0x6DAE58, 0x64A555, 0x72B45C][i], { roughness: 1 }), x, 0, z); m.scale.set(w, h, 3); GRD.add(m); });
  const gI = new THREE.InstancedMesh(new THREE.ConeGeometry(.022, .22, 5), mat(0x5C9E45, { roughness: 1 }), 260); for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = 1 + r() * 6; o.position.set(Math.cos(a) * d, .09, Math.sin(a) * d * .5 + .5); o.rotation.set((r() - .5) * .5, 0, (r() - .5) * .5); o.scale.setScalar(.7 + r() * .7); o.updateMatrix(); gI.setMatrixAt(i, o.matrix); } GRD.add(gI); }
const glow = tex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,215,1)'); g.addColorStop(.3, 'rgba(255,232,150,.75)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const SUN = new THREE.Group(), MOON = new THREE.Group(); { SUN.m = new THREE.MeshBasicMaterial({ color: 0xFFD24A, toneMapped: false }); SUN.g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false })); SUN.g.scale.setScalar(2.4); SUN.add(mesh(new THREE.SphereGeometry(.42, 32, 24), SUN.m), SUN.g); MOON.add(mesh(new THREE.SphereGeometry(.34, 32, 24), new THREE.MeshBasicMaterial({ color: 0xF5EFC8, toneMapped: false }))); T2.add(SUN, MOON); }
const CLD = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0xE3E8EB, roughness: 1 }); [[-3.3, 4.35, .9], [-1.1, 4.7, 1.05], [1.4, 4.5, 1], [3.5, 4.6, .9]].forEach(([x, y, s]) => { [[0, 0, .5], [-.5, -.08, .36], [.5, -.06, .38], [.15, .2, .36]].forEach(([a, b, r]) => { const e = mesh(new THREE.SphereGeometry(r * s, 20, 14), m, x + a * s, y + b * s, -2.2); e.scale.z = .5; CLD.add(e); }); }); T2.add(CLD); }
/* 흐름 4개: 광합성(이산화 탄소 들어감, 산소 나감), 호흡(산소 들어감, 이산화 탄소 나감) — 분자 하나가 광합성량·호흡량 0.5 */
const FL = [['co2', -1, 2.15, 1], ['o2', -1, 3.15, 0], ['o2', 1, 3.15, 1], ['co2', 1, 2.15, 0]].map(([k, sd, y, inn]) => ({ sd, y, inn, m: Array.from({ length: sd < 0 ? 6 : 2 }, () => { const m = molec(k); m.scale.setScalar(.52); T2.add(m); return m; }) }));

/* ───────── ③ 엽록체와 미토콘드리아 ───────── */
const T3 = new THREE.Group(); lab.add(T3); const CY = 2.4, CHL = new THREE.Group(), MIT = new THREE.Group(); T3.add(CHL, MIT);
{ const sh_ = new THREE.SphereGeometry(1, 56, 36); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(sh_, new THREE.MeshPhysicalMaterial({ color: 0x6FBF4E, roughness: .25, transparent: true, opacity: s === THREE.BackSide ? .55 : .24, side: s, depthWrite: false })); m.scale.set(1.75, 1.02, .9); m.renderOrder = s === THREE.BackSide ? 1 : 7; CHL.add(m); } const gm = mat(0x2F8A2B, { roughness: .4 }), dg = new THREE.CylinderGeometry(.24, .24, .075, 32); [[-1.05, 0, 4], [-.5, .3, 5], [-.45, -.45, 4], [.1, -.05, 6], [.62, .38, 4], [.68, -.38, 5], [1.15, .02, 3]].forEach(([x, y, n]) => { for (let i = 0; i < n; i++) CHL.add(sh(mesh(dg, gm, x, y + (i - (n - 1) / 2) * .1, 0))); }); [[-.75, .1, .8], [-.2, .12, .8], [.35, .2, .7], [.4, -.25, .75], [.9, .2, .6]].forEach(([x, y, l]) => { const m = rbox(l, .03, .22, .01, gm); m.position.set(x, y, 0); CHL.add(m); }); }
{ const g = new THREE.SphereGeometry(1, 48, 32); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xF0905A, roughness: .3, transparent: true, opacity: s === THREE.BackSide ? .6 : .22, side: s, depthWrite: false })); m.scale.set(1.6, .95, .85); m.renderOrder = s === THREE.BackSide ? 1 : 7; MIT.add(m); }
  const pt = []; for (let i = 0; i <= 13; i++) { const x = -1.3 + i * .2, H_ = .8 * Math.sqrt(1 - (x / 1.6) ** 2); pt.push(new V3(x, (i % 2 ? .82 : -.82) * H_, 0)); } const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 220, .055, 8), mat(0xD9572F, { roughness: .45 })); m.scale.z = 5; MIT.add(sh(m)); }
const OBJ = ['glu', 'o2', 'co2', 'h2o'].map((k) => { const g = new THREE.Group(); g.add(molec(k)); g.y = mesh(new THREE.TorusGeometry(.62, .035, 10, 56), yel()); g.add(g.y); T3.add(g); return g; }), RAY = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false })); RAY.scale.setScalar(2.2); T3.add(RAY); const BST = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); T3.add(BST);

/* ───────── 상태 ───────── */
const sorted = () => S.so.every((v) => v >= 0);
const Q = () => (S.g === 'g1' ? (A.run ? null : S.fo && S.pd < 0 ? ['pd', 'pd'] : (S.r & 1) && S.wb !== 2 ? ['wb', 'wb'] : (S.r & 1) && S.wc !== 0 ? ['wc', 'wc'] : (S.r & 2) && S.cl !== 1 ? ['cl', 'cl'] : null) : S.g === 'g2' ? (S.no && S.dq !== 2 ? ['dq', 'dq'] : S.ni && S.nq !== 0 ? ['nq', 'nq'] : S.ba && S.bq !== 1 ? ['bq', 'bq'] : null) : sorted() && S.en !== 2 ? ['en', 'en'] : null);
const done = { g1: () => S.r === 7 && S.cl === 1 && S.wc === 0, g2: () => S.bq === 1, g3: () => S.en === 2 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });

const RP = () => (tall() ? [0, 2.7] : [3.1, .5]), rlP = () => at(RP()[0], .3, RP()[1]), tuP = (i) => at(TX[i], 1.6, 0);
const slG = () => (tall() ? { x0: 80, x1: 400, y: W.H - 74 } : { x0: W.W * .34 - 150, x1: W.W * .34 + 150, y: W.H - 60 }), wP = (i = S.w) => { const s = slG(); return { x: s.x0 + (s.x1 - s.x0) * i / 2, y: s.y }; }, goP = () => (tall() ? { x: W.W - 160, y: W.H - 62, w: 230, h: 54 } : { x: W.W * .34 + 330, y: W.H - 52, w: 210, h: 54 });
const GR = () => (tall() ? { x: 24, y: W.H - 262, w: W.W - 48, h: 244 } : { x: W.W * .13, y: W.H - 212, w: W.W * .74, h: 198 }), hX = (h) => { const r = GR(); return r.x + 74 + h / 24 * (r.w - 110); }, hP = (h = S.h) => ({ x: hX(h), y: GR().y + GR().h - 46 }), hOf = (x) => { const r = GR(); return clamp(Math.round((x - r.x - 74) / (r.w - 110) * 48) / 2, 0, 24); }, nvP = () => ({ ...cuP(), y: cuP().y + 56 }), cuP = () => (tall() ? { x: W.W - 104, y: W.top + 30, w: 168, h: 46 } : { x: W.W - 118, y: W.top + 26, w: 176, h: 46 });
const snX = () => (tall() ? 3 : 5.2), snPos = (h) => { const a = Math.PI * (h - 6) / 12; return [-Math.cos(a) * snX(), .4 + Math.sin(a) * 4.1]; }, snP = () => at(...snPos(S.h), -3);
const CX = () => (tall() ? 1.85 : 3.1), OP = (i) => { const k = tall() ? .62 : 1, y = [.85, -.85, .85, -.85][i] * (tall() ? 1.25 : 1); if (sorted() || (S.o[i] && !(i < 2 && S.o[2] && S.o[3]))) return null; return [(i < 2 ? -.85 : .85) * k, CY + y]; }, obP = (i) => { const p = OP(i); return p ? at(p[0], p[1], .5) : at(0, CY, .5); }, chP = () => at(-CX(), CY, 0), miP = () => at(CX(), CY, 0), avail = (i) => !!(!S.o[i] && (i < 2 || (S.o[0] && S.o[1])));
const chG = (i) => (tall() ? { x: W.W / 2 + (i % 2 ? 1 : -1) * 178, y: W.H - 176 + Math.floor(i / 2) * 62, w: 344, h: 52 } : { x: W.W / 2 + (i % 3 - 1) * 330, y: W.H - 108 + Math.floor(i / 3) * 62, w: 312, h: 52 }), bnG = (k) => (tall() ? { x: W.W / 2 + (k ? 178 : -178), y: W.H - 342, w: 344, h: 228 } : { x: W.W / 2 + (k ? 1 : -1) * W.W * .23, y: W.H - 262, w: W.W * .4, h: 196 }), srt = () => S.g === 'g3' && S.o[2] && S.o[3] && !sorted(), srtV = () => S.g === 'g3' && S.o[2] && S.o[3] && !Q();
function place_() { const T = tall(), s = T ? .68 : 1; CHL.position.set(-CX(), CY, 0); MIT.position.set(CX(), CY, 0); CHL.scale.setScalar(s); MIT.scale.setScalar(s); RAY.position.set(-CX(), CY + (T ? 1.7 : 1.75), -.6); BST.position.set(CX(), CY, 1); OBJ.forEach((g) => g.scale.setScalar(T ? .62 : .85)); }
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4, r = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - r, h: h - t - b - tp }, { snap, pitch: p });
  if (S.g === 'g1') return F({ x: T ? 0 : .5, y: 1.75, z: 0, w: T ? 6.4 : 8, h: 3.9 }, Q() ? (T ? 504 : 206) : T ? 290 : 104, .16, T ? 40 : 30, T ? 0 : w * .3);
  if (S.g === 'g2') return F({ x: 0, y: 2.45, z: 0, w: T ? 7.4 : 12.6, h: 4.9 }, Q() ? (T ? 340 : 200) : T ? 280 : 220, .1, T ? 60 : 0);
  F({ x: 0, y: CY + (T ? .1 : .15), z: 0, w: T ? 6.6 : 11, h: T ? 4.6 : 3.7 }, Q() ? (T ? 340 : 206) : srtV() ? (T ? 480 : 400) : T ? 160 : 60, .06, T ? 60 : 8);
}
W.onSize = () => { place_(); frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), btnH = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'click', text });
const runH = (w) => () => (A.run ? look(() => tuP(1), '용액의 색이 어떻게 달라지는지 지켜봐요') : S.w !== w ? H(() => wP(), () => wP(w), `손잡이를 '${WN[w]}'로 끌어요`) : btnH(goP, '이 단추를 누르면 30분이 지나요')), giv = (l, to, t) => () => { const i = l.find((k) => !S.o[k]) ?? l[0]; return H(() => obP(i), to, `${ON[i]}${t}`); };
const MISSIONS = [
  { id: 'foil', tab: 'g1', label: '포일감싸기', text: '세 시험관에 초록색 BTB 용액이 들어 있어요. 알루미늄 포일을 끌어 시험관 C를 감싸 보세요', ok: () => !!S.fo, hint: () => H(rlP, () => tuP(2), '포일을 시험관 C로 끌어요') },
  { id: 'pred', tab: 'g1', label: '예상', text: '햇빛 아래에 30분 두면 B와 C는 어떤 색이 될까요? 예상 카드를 끌어 놓아 보세요', ok: () => S.pd >= 0, hint: () => look(() => tuP(1), '빛을 받는 B와 빛을 받지 못하는 C를 견주어 봐요') },
  { id: 'sun', tab: 'g1', label: '맑은날', text: '맑은 날 창가에 30분 동안 두고, 용액의 색을 관찰해 보세요', ok: () => !!(S.r & 1), hint: runH(0) },
  { id: 'whyB', tab: 'g1', label: 'B의까닭', text: '빛을 받은 B는 왜 파란색이 되었을까요? 카드를 끌어 놓아 보세요', ok: () => S.wb === 2, hint: () => look(() => tuP(1), '파란색은 이산화 탄소가 적다는 뜻이에요') },
  { id: 'whyC', tab: 'g1', label: 'C의까닭', text: '빛을 받지 못한 C는 왜 노란색이 되었을까요? 카드를 끌어 놓아 보세요', ok: () => S.wc === 0, hint: () => look(() => tuP(2), '노란색은 이산화 탄소가 많다는 뜻이에요') },
  { id: 'cloud', tab: 'g1', label: '흐린날', text: '날씨 손잡이를 흐린 날로 끌고, 다시 30분 동안 두어 보세요', ok: () => !!(S.r & 2), hint: runH(1) },
  { id: 'whyL', tab: 'g1', label: '흐린날까닭', text: '흐린 날 B는 왜 초록색 그대로일까요? 카드를 끌어 놓아 보세요', ok: () => S.cl === 1, hint: () => look(() => tuP(1), 'B의 이산화 탄소가 거의 변하지 않았어요') },
  { id: 'dark', tab: 'g1', label: '밤', text: '이번에는 밤에 30분 동안 두고, B와 C를 견주어 보세요', ok: () => !!(S.r & 4), hint: runH(2) },
  { id: 'noon', tab: 'g2', label: '한낮', text: '해를 끌어 낮 12시로 옮기고, 드나드는 기체 분자의 수를 살펴보세요', ok: () => !!S.no, hint: () => (S.cu ? btnH(cuP, '맑은 날로 바꾸고 살펴봐요') : H(() => hP(), () => hP(12), '손잡이를 12시까지 끌어요')) },
  { id: 'dayQ', tab: 'g2', label: '낮의기체', text: '한낮에 식물 전체로 보면 밖으로 나오는 기체는 무엇일까요? 들어가고 나오는 수를 견주어 보세요', ok: () => S.dq === 2, hint: () => look(() => at(-2, 2.6, 0), '산소와 이산화 탄소가 몇 개씩 들어가고 나오는지 세어 봐요') },
  { id: 'night', tab: 'g2', label: '한밤', text: '손잡이를 끌어 해가 진 밤으로 옮겨 보세요', ok: () => !!S.ni, hint: () => H(() => hP(), () => hP(22), '손잡이를 오른쪽 밤 시각으로 끌어요') },
  { id: 'nigQ', tab: 'g2', label: '밤의작용', text: '밤에 식물은 무엇을 할까요? 카드를 끌어 놓아 보세요', ok: () => S.nq === 0, hint: () => look(() => at(2, 2.6, 0), '어느 쪽 분자가 움직이는지 봐요') },
  { id: 'even', tab: 'g2', label: '같은때', text: '맑은 날 낮에도 식물 밖에서 보면 기체가 드나들지 않는 것 같은 때가 있어요. 그 시각을 찾아보세요', ok: () => !!S.ba, hint: () => (S.cu ? btnH(cuP, '맑은 날로 바꾸고 찾아봐요') : H(() => hP(), () => hP(S.h > 12 ? 17.5 : 6.5), '아침이나 저녁 무렵에서 손잡이를 조금씩 끌어 봐요')) },
  { id: 'evenQ', tab: 'g2', label: '같은까닭', text: '이때 왜 기체가 드나들지 않는 것처럼 보일까요? 카드를 끌어 놓아 보세요', ok: () => S.bq === 1, hint: () => look(() => at(0, 2.6, 0), '왼쪽과 오른쪽의 분자 수를 견주어 봐요') },
  { id: 'give', tab: 'g3', label: '호흡재료', text: '엽록체에서 포도당과 산소가 만들어졌어요. 두 물질을 미토콘드리아로 끌어 호흡에 써 보세요', ok: () => !!(S.o[0] && S.o[1]), hint: giv([0, 1], miP, '을(를) 미토콘드리아로 끌어요') },
  { id: 'back', tab: 'g3', label: '광합성재료', text: '호흡으로 이산화 탄소와 물이 생기고 에너지가 나왔어요. 두 물질을 다시 엽록체로 보내 보세요', ok: () => !!(S.o[2] && S.o[3]), hint: giv([2, 3], chP, '을(를) 엽록체로 끌어요') },
  { id: 'sort', tab: 'g3', label: '특징나누기', text: '광합성과 호흡의 특징을 나누어 볼까요? 카드 6장을 알맞은 쪽으로 끌어 보세요', ok: sorted, hint: () => { const i = S.so.findIndex((v) => v < 0); return look(() => chG(Math.max(0, i)), '어느 쪽의 특징인지 생각하며 위 칸으로 끌어요'); } },
  { id: 'use', tab: 'g3', label: '에너지쓰임', text: '호흡으로 나온 에너지는 식물에서 어디에 쓰일까요? 카드를 끌어 놓아 보세요', ok: () => S.en === 2, hint: () => look(miP, '식물이 살아가는 데 필요한 일을 떠올려 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 BTB 실험', name: 'BTB 용액으로 비교하기' }, { id: 'g2', tab: '2 낮과 밤', name: '하루 동안 드나드는 기체' }, { id: 'g3', tab: '3 물질과 에너지', name: '광합성과 호흡 견주기' }];
const shell = new StageShell({
  unit: '22-2-5-2-01', title: '호흡과 광합성의 관계', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], weather: WN.filter((_, i) => S.r & (1 << i)).join('·') }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, foil: !!S.fo, weather: WN[S.w], colors: S.sh < 0 ? '' : [0, 1, 2].map((i) => cN(dC(i, S.sh))).join('·'), ran: WN.filter((_, i) => S.r & (1 << i)), predict: S.pd < 0 ? '' : QZ.pd.t[S.pd], running: !!A.run, hour: S.h, cloudy: !!S.cu, netView: !!S.nv, photosynthesis: +PH().toFixed(2), respiration: 1, moved: ON.filter((_, i) => S.o[i]), sorted: S.so.filter((v) => v >= 0).length });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); lab.home(); A = fr(); place_(); paint(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', `내 예상은 '${QZ.pd.t[S.pd] || '없음'}', 결과는 'B 파란색 · C 노란색'. 식물은 <b>빛이 있을 때만 광합성</b>을 하고, <b>호흡은 늘</b> 해요`, '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '<b>호흡은 하루 종일</b>, <b>광합성은 빛이 있을 때</b> 일어나요. 햇빛이 셀 때는 광합성량이 더 많아 산소가 나와요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '광합성은 빛에너지를 <b>포도당에 저장</b>하고, 호흡은 포도당을 분해해 <b>에너지를 얻어요</b>', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q], p = qS(); if (Z.a >= 0 && i !== Z.a) { wrong(); hi(tall() && S.g === 'g1' ? at(0, 1.5, .6) : { x: p.x, y: p.y - 76 }, Z.w[i], 3800); return; } S[s] = i; if (q === 'dq') S.nv = 1; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); }
function paint() { const w = A.run ? A.run.w : S.sh; TU.forEach((v, i) => { const x = w < 0 ? 0 : dC(i, w) * A.k, k = clamp(x / 20, -1, 1); v.color(k < 0 ? mix(0x34A050, 0x1C4FD0, -k) : mix(0x34A050, 0xE6BE12, k)); }); live = Math.max(live, .2); }
function start() { if (A.run) return; if (!S.fo) { wrong(); hi(tuP(2), '먼저 시험관 C를 포일로 감싸요', 2400); return; } A.run = { t: 0, w: S.w }; A.k = 0; S.sh = -1; paint(); shell.clearBubbles(); sound.tap(); lab.R.shadowMap.needsUpdate = true; }
const RT = ['B는 파란색, C는 노란색이 되었어요', 'B는 초록색 그대로, C는 노란색이에요', 'B도 C도 노란색이에요. 밤에는 둘 다 호흡만 해요'];
function setW(i) { if (i === S.w) return; S.w = i; if (S.sh >= 0) { S.sh = -1; A.k = 0; paint(); hi(tuP(0), '새 초록색 BTB 용액으로 갈았어요', 2200); } sound.tap(); lab.R.shadowMap.needsUpdate = true; }
/** ② 시각이 바뀐 뒤: 찾은 때를 기록 */
function atHour() { if (!S.no && S.h >= 11.5 && S.h <= 12.5 && !S.cu) { S.no = 1; sound.chime(); } else if (S.dq === 2 && !S.ni && PH() === 0) { S.ni = 1; sound.chime(); } else if (S.nq === 0 && !S.ba && eqH() && !S.cu) { S.ba = 1; sound.chime(); } }
function give(i) { S.o[i] = 1; sound.ding(); if (i < 2 && S.o[0] && S.o[1]) { A.by = 1; sound.chime(); hi({ x: miP().x, y: miP().y - 90 }, '호흡이 일어나 에너지가 나왔어요!', 3000); } if (i > 1 && S.o[2] && S.o[3]) { sound.chime(); hi({ x: chP().x, y: chP().y - 90 }, '빛에너지를 써서 다시 포도당과 산소를 만들어요', 3400); } }
const SW = ['엽록체가 없는 세포에서도 광합성이 일어날까요?', '밤에도 일어나는 것은 무엇이었나요?', '빛에너지를 받아 양분을 만드는 것은 무엇인가요?', '뿌리처럼 엽록체가 없는 세포도 살아 있어요', '밤에는 일어나지 않는 것은 무엇이었나요?', '포도당을 분해하는 것은 무엇인가요?'];
function sortTo(i, k) { if (k !== SA[i]) { wrong(); hi({ x: W.W / 2, y: bnG(0).y - bnG(0).h / 2 - 20 }, SW[i], 3400); return; } S.so[i] = k; if (sorted()) sound.chime(); else sound.ding(); shell.clearBubbles(); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, bo = (n, p, w, u, d) => (Math.abs(x - p.x) < w && y > p.y - u && y < p.y + d ? { n, x: p.x, y: p.y } : null), L = lab.u; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i))));
  if (S.g === 'g1') { if (A.run) return null; const s = slG(), m = wP(); return o([!S.fo && bo('fo', rlP(), L * .85, L * .45, L * .6), bx('go', goP()), x > s.x0 - 30 && x < s.x1 + 30 && Math.abs(y - s.y) < 32 ? { n: 'wt', x: m.x, y: m.y } : null]); }
  if (S.g === 'g2') { const p = hP(), s = snP(), r = GR(); return o([bx('cu', cuP()), (S.dq === 2 || shell.done('dayQ')) && bx('nv', nvP()), x > hX(0) - 26 && x < hX(24) + 26 && y > r.y && y < r.y + r.h ? { n: 'hr', x: p.x, y: p.y } : null, PH() > 0 && Math.hypot(x - s.x, y - s.y) < Math.max(34, L * .5) ? { n: 'sn', x: s.x, y: s.y } : null]); }
  if (srt()) return o(SF.map((_, i) => S.so[i] < 0 && bx('k' + i, chG(i)))); return o([0, 1, 2, 3].map((i) => avail(i) && Math.hypot(x - obP(i).x, y - obP(i).y) < L * (tall() ? .5 : .62) && { n: 'o' + i, x: obP(i).x, y: obP(i).y }));
}
function grab(d) { live = .3; if (d.n === 'hr') move(d); }
function setH(h) { if (h === S.h) return; S.h = h; live = .3; }
function move(d) { live = .3; if (d.n === 'wt') { const f = (d.x - wP(0).x) / (wP(1).x - wP(0).x); setW(clamp(Math.round(f), 0, 2)); } else if (d.n === 'hr') setH(hOf(d.x)); else if (d.n === 'sn') { const g = at(0, .4, -3), k = lab.pick(d.x, d.y, -3); setH(d.y > g.y ? (k.x > 0 ? 19 : 5) : clamp(Math.round((6 + Math.acos(clamp(-k.x / snX(), -1, 1)) / Math.PI * 12) * 2) / 2, 6.5, 17.5)); } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''), L = lab.u, near = (p, r) => Math.hypot(d.x - p.x, d.y - p.y) < r; if (n === 'wt') { talk(); push(); return; } if (n === 'hr' || n === 'sn') { atHour(); talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c' && n !== 'cu') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 76 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n === 'go') start();
  else if (n === 'cu') { S.cu = S.cu ? 0 : 1; sound.tap(); atHour(); if (S.cu && S.nq === 0 && !S.ba) hi(at(0, 1.2, 1), '맑은 날에서 시각을 바꾸며 찾아봐요', 2600); } else if (n === 'nv') { S.nv = S.nv ? 0 : 1; sound.tap(); }
  else if (n === 'fo') { const k = [0, 1, 2].find((q) => Math.abs(d.x - tuP(q).x) < L * .72 && d.y < at(0, 0).y + L * .3); if (k === 2) { S.fo = 1; sound.chime(); lab.R.shadowMap.needsUpdate = true; } else if (k !== undefined) { wrong(); hi(tuP(k), k ? 'B는 빛을 받게 그대로 두고, C를 감싸요' : 'A에는 검정말이 없어요. C를 감싸요', 2600); } else hi({ x: d.x, y: d.y - 60 }, '시험관 C 위로 끌어 놓아요', 1800); }
  else if (n[0] === 'o') { const to = i < 2 ? miP() : chP(), no = i < 2 ? chP() : miP(); if (near(to, L * 1.5)) give(i); else if (near(no, L * 1.3)) { wrong(); hi({ x: no.x, y: no.y - 80 }, i < 2 ? '포도당과 산소는 여기서 만들어졌어요. 호흡이 일어나는 곳으로 보내요' : '이산화 탄소와 물은 여기서 생겼어요. 광합성이 일어나는 곳으로 보내요', 3000); } else hi({ x: d.x, y: d.y - 70 }, i < 2 ? '미토콘드리아로 끌어 놓아요' : '엽록체로 끌어 놓아요', 1800); }
  else if (n[0] === 'k') { const k = [0, 1].find((q) => { const b = bnG(q); return Math.abs(d.x - b.x) < b.w / 2 && Math.abs(d.y - b.y) < b.h / 2 + 10; }); if (k !== undefined) sortTo(i, k); else hi({ x: W.W / 2, y: bnG(0).y - bnG(0).h / 2 - 20 }, '광합성이나 호흡 칸으로 끌어 놓아요', 1800); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { if (!S.fo) { S.fo = 1; sound.chime(); } else if (!A.run) { const w = [0, 1, 2].find((i) => !(S.r & (1 << i))) ?? (S.w + 1) % 3; setW(w); start(); } }
  else if (S.g === 'g2') { if (!S.no) { S.cu = 0; S.h = 12; } else if (!S.ni) S.h = 22; else if (!S.ba) { S.cu = 0; S.h = 7.5; } else S.h = (S.h + 1.5) % 24; atHour(); }
  else { const i = [0, 1, 2, 3].find(avail); if (i !== undefined) give(i); else if (srt()) { const k = S.so.findIndex((v) => v < 0); sortTo(k, SA[k]); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const dot = (n) => `<i style="display:inline-block;width:13px;height:13px;border-radius:50%;background:${CC[n]};margin-right:5px;vertical-align:-1px"></i>${n}`;
function table() { if (!S.r) return; const T = tall(), td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`; tag('tb', T ? { x: W.W / 2, y: W.H - (Q() ? 466 : 268) } : { x: W.W * .84, y: W.top + 190 }, 'name', `<table style="border-collapse:collapse;font-size:16px;font-weight:600"><tr style="color:#54655D">${td('30분 뒤')}${td('A')}${td('B')}${td('C')}</tr>${WN.map((n, w) => `<tr>${td(n, 'text-align:left')}${[0, 1, 2].map((i) => td(S.r & (1 << w) ? dot(cN(dC(i, w))) : '-')).join('')}</tr>`).join('')}${T ? `<tr><td colspan="4" style="padding:4px 9px;color:#54655D">파란색 = 이산화 탄소 적음 · 노란색 = 많음</td></tr>` : ''}</table>`); }
function sTube(V_, d, dt, idle) {
  const q = Q(), T = tall(), hd = (n) => d && d.n === n, R = A.run; ROLL.visible = !S.fo && !q; if (hd('fo')) { const p = lab.pick(d.x, d.y, 1); ROLL.position.set(p.x, Math.max(.28, p.y), 1); } else ROLL.position.set(RP()[0], .28, RP()[1]);
  if (R) { R.t += dt; A.k = clamp(R.t / 6, 0, 1); paint(); if (R.t >= 6.6) { A.run = null; S.sh = R.w; A.k = 1; const nw = !(S.r & (1 << R.w)); S.r |= 1 << R.w; sound.chime(); hi({ x: at(0, 0, 0).x, y: T ? at(0, 1.5, .6).y : at(0, 3.3, 0).y }, RT[R.w], nw ? 4200 : 2800); lab.R.shadowMap.needsUpdate = true; talk(); push(); } }
  const off = S.sh >= 0 && !R; FOIL.visible = !!S.fo; const fx = TX[2] + (off ? 1.12 : 0); FOIL.position.x = damp(FOIL.position.x, fx, 7, dt); FOIL.position.z = damp(FOIL.position.z, off ? -.75 : 0, 7, dt); if (Math.abs(FOIL.position.x - fx) > .01) { live = Math.max(live, .1); lab.R.shadowMap.needsUpdate = true; }
  const lt = LW[S.w]; BUB.tick(dt, R ? lt * .9 : 0, 1.55); if (R) live = Math.max(live, .05); if (WIN.m.map !== SKY[S.w]) { WIN.m.map = SKY[S.w]; WIN.m.needsUpdate = true; }
  TU.forEach((v, i) => tag('t' + i, at(TX[i], .1, .62), 'pill', ['A <small>검정말 없음</small>', 'B <small>검정말</small>', 'C <small>검정말+포일</small>'][i].replace(T || q ? /<small>.*/ : /^$/, ''), 0)); if (!S.fo && !q) tag('fo', at(RP()[0], 0, RP()[1] + .5), 'name', '알루미늄 포일', 0);
  if (R) tag('tm', T ? { x: W.W / 2, y: W.top + 62 } : { x: at(0, 0).x, y: W.top + 10 }, 'pill', `${Math.round(A.k * 30)}분 <small>${WN[R.w]}</small>`); table();
  tag('lg', T ? { x: W.W / 2, y: W.H - 206 } : { x: W.W * .84, y: W.top + 40 }, 'name', `BTB 용액의 색<br><small style="margin:0;color:#20312A">${dot('파란색')} 이산화 탄소 적음<br>${T ? '' : ''}${dot('노란색')} 이산화 탄소 많음</small>`); if (T && (q || S.r)) kit.L.lg && (kit.L.lg._on = false, kit.L.lg.hidden = true);
  V_.back = (c) => { if (q) return; const s = slG(); c.strokeStyle = '#fff'; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); c.strokeStyle = '#8FA29A'; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); WN.forEach((t, i) => { const p = wP(i); c.fillStyle = '#54655D'; c.beginPath(); c.arc(p.x, p.y, 6, 0, 7); c.fill(); c.fillStyle = '#20312A'; c.font = FN(17, i === S.w ? 700 : 500); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 34); }); const m = wP(); c.fillStyle = R ? '#A9B5AF' : '#F2B138'; c.beginPath(); c.arc(m.x, m.y, 17, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); btn(c, goP(), R ? '두는 중' : '30분 두기', 18, !!R); };
}
const PC = '#2F8A3A', RC = '#D8602E';
function hours(c, d) {
  const r = GR(), y0 = r.y + r.h - 46, y1 = r.y + 40, Y = (v) => y0 - v / 3.2 * (y0 - y1); c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 16); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); [[0, 6], [18, 24]].forEach(([a, b]) => { c.fillStyle = 'rgba(32,48,92,.12)'; c.fillRect(hX(a), y1, hX(b) - hX(a), y0 - y1); });
  c.textBaseline = 'middle'; c.font = FN(16, 700); c.textAlign = 'left'; c.fillStyle = PC; c.fillText('━ 광합성량', r.x + 20, r.y + 20); c.fillStyle = RC; c.fillText('━ 호흡량', r.x + 126, r.y + 20); c.fillStyle = '#54655D'; c.font = FN(14, 500); c.textAlign = 'right'; c.fillText(S.cu ? '흐린 날의 하루 · 분자 1개 = 0.5' : '맑은 날의 하루 · 분자 1개 = 0.5', r.x + r.w - 20, r.y + 20);
  c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = RC; c.beginPath(); c.moveTo(hX(0), Y(1)); c.lineTo(hX(24), Y(1)); c.stroke(); c.strokeStyle = PC; c.beginPath(); for (let h = 0; h <= 24; h += .25) { const y = Y(PH(h)); h ? c.lineTo(hX(h), y) : c.moveTo(hX(h), y); } c.stroke();
  c.strokeStyle = '#7C8A83'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hX(0), y1); c.lineTo(hX(0), y0); c.lineTo(hX(24), y0); c.stroke(); c.save(); c.translate(r.x + 34, (y0 + y1) / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillStyle = '#54655D'; c.font = FN(14, 500); c.fillText('양(상대값)', 0, 0); c.restore(); c.fillStyle = '#20312A'; c.font = FN(15, 600); c.textAlign = 'center'; for (let h = 0; h <= 24; h += 6) if (Math.abs(h - S.h) > 2.2) c.fillText(h + '시', hX(h), y0 + 30);
  const X = hX(S.h); c.setLineDash([5, 6]); c.strokeStyle = '#54655D'; c.beginPath(); c.moveTo(X, y1); c.lineTo(X, y0); c.stroke(); c.setLineDash([]); [[PH(), PC], [1, RC]].forEach(([v, col]) => { c.fillStyle = col; c.beginPath(); c.arc(X, Y(v), 7, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }); c.fillStyle = '#F2B138'; c.beginPath(); c.arc(X, y0, 17, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#20312A'; c.font = FN(16, 700); c.fillText(hT(S.h), clamp(X, r.x + 50, r.x + r.w - 50), y0 + 32);
}
function sTree(V_, d, dt, idle) {
  const q = Q(), T = tall(), n = nP(), day = S.h > 6 && S.h < 18, [x, y] = snPos(S.h); SUN.visible = day; SUN.position.set(x, y, -3); SUN.g.visible = !S.cu; SUN.m.color.set(S.cu ? 0xE9DFC0 : 0xFFD24A); MOON.visible = !day; const mh = S.h < 6 ? S.h + 24 : S.h, [mx, my] = snPos(6 + (mh - 18)); MOON.position.set(mx, my, -3); CLD.visible = !!S.cu;
  A.fl += dt * .22; const sc = T ? .8 : 1; const nv = nvOn(), df = n - 2; FL.forEach((f, j) => { const k = nv ? (j < 2 ? Math.max(0, df) : Math.max(0, -df)) : f.sd < 0 ? n : 2; f.m.forEach((m, i) => { m.visible = i < k; if (!m.visible) return; const u = (A.fl + i / k) % 1, v = f.inn ? 1 - u : u, a = 1.05 + v * (T ? 2.1 : 3.3), e = Math.min(1, u * 6, (1 - u) * 6); m.position.set(f.sd * a, f.y + (f.y > 2.6 ? 1 : -1) * v * .55 + Math.sin(u * 9 + i) * .05, .9); m.scale.setScalar(.52 * sc * e); m.rotation.z = u * 2; }); }); live = Math.max(live, .001);
  const lx = T ? 2.35 : 3.5; const io = (a, b, k) => `<small style="margin:0">${a} ${k}개 들어감<br>${b} ${k}개 나옴</small>`; if (nv) { tag('nt', T ? { x: W.W / 2, y: GR().y - 78 } : { x: W.W / 2, y: GR().y - 72 }, 'name', `<b>식물 밖에서 보면</b><br>${df > 0 ? io('이산화 탄소', '산소', df).replace('<br>', ' · ') : df < 0 ? io('산소', '이산화 탄소', -df).replace('<br>', ' · ') : `<small style="margin:0">${eqH() ? '드나드는 기체가 없는 것처럼 보여요' : '드나드는 기체가 아주 적어요'}</small>`}`); } else { tag('ph', at(-lx, 2.62, .9), 'name', `<b style="color:${PC}">광합성</b><br><small style="margin:0">${n ? `이산화 탄소 ${n}개 들어감<br>산소 ${n}개 나옴` : PH() > 0 ? '아주 조금 일어남' : '일어나지 않음'}</small>`, -40); tag('rs', at(lx, 2.62, .9), 'name', `<b style="color:${RC}">호흡</b><br><small style="margin:0">산소 2개 들어감<br>이산화 탄소 2개 나옴</small>`, -40); } if (q) tag('nw', T ? { x: W.W / 2, y: W.top + 66 } : { x: 110, y: W.top + 14 }, 'pill', `${hT(S.h)} <small>${S.cu ? '흐린 날' : day ? '맑은 날' : '밤'}</small>`);
  V_.back = (c) => { const ar = (s, y, inn, col, w) => { if (w <= 0) return; const a = at(s * (T ? 1.25 : 1.5), y, .9), b = at(s * (T ? 3.1 : 4.7), y + (y > 2.6 ? .5 : -.5), .9), [p, e] = inn ? [b, a] : [a, b], g = Math.atan2(e.y - p.y, e.x - p.x), z = 10 + w * 3; c.globalAlpha = .4; c.strokeStyle = c.fillStyle = col; c.lineWidth = 3 + w * 3; c.lineCap = 'butt'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(e.x - Math.cos(g) * z, e.y - Math.sin(g) * z); c.stroke(); c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x - Math.cos(g - .5) * z * 1.5, e.y - Math.sin(g - .5) * z * 1.5); c.lineTo(e.x - Math.cos(g + .5) * z * 1.5, e.y - Math.sin(g + .5) * z * 1.5); c.fill(); c.globalAlpha = 1; }; const a1 = nv ? Math.max(0, df) : n, a2 = nv ? Math.max(0, -df) : 2; ar(-1, 2.15, 1, '#5B2E2A', a1); ar(-1, 3.15, 0, '#D9342B', a1); ar(1, 3.15, 1, '#D9342B', a2); ar(1, 2.15, 0, '#5B2E2A', a2); if (q) return; hours(c, d); btn(c, cuP(), S.cu ? '맑은 날로' : '흐린 날로', 17); if (S.dq === 2 || shell.done('dayQ')) btn(c, nvP(), S.nv ? '작용별로 보기' : '식물 밖에서 보기', 17); };
}
function sCell(V_, d, dt, idle) {
  const q = Q(), T = tall(), hd = (n) => d && d.n === n, sv = srtV(); CHL.rotation.y = Math.sin(A.t * .4) * .12; MIT.rotation.y = Math.sin(A.t * .4 + 1) * .12; A.fc = ((A.fc || 0) + 1) % (W.low ? 3 : 2); if (!A.fc) live = Math.max(live, .001);
  const en = S.o[0] && S.o[1]; BST.visible = !!en; BST.material.opacity = en ? .45 + Math.sin(A.t * 3) * .15 : 0; BST.scale.setScalar((T ? 1.6 : 2.4) * (1 + Math.sin(A.t * 3) * .08)); RAY.material.opacity = .9; const cyc = S.o[2] && S.o[3];
  OBJ.forEach((g, i) => { const k = T ? .62 : .85, on = avail(i); g.y.visible = on && (idle || !!hd('o' + i)); if (cyc) { const u = (A.t * .16 + (i % 2) * .5) % 1, s = i < 2 ? 1 : -1, X = CX() * .62; g.visible = true; g.position.set((u * 2 - 1) * X * s, CY + (i < 2 ? 1 : -1) * (T ? 1.05 : .95) + Math.sin(u * 3.14) * (i < 2 ? .22 : -.22), .5); g.scale.setScalar(k * .8 * Math.min(1, u * 6, (1 - u) * 6) + 1e-4); return; } g.scale.setScalar(k); g.visible = on; if (!on) return; if (hd('o' + i)) { const p = lab.pick(d.x, d.y, 1); g.position.set(p.x, p.y, 1); } else { const [x, y] = OP(i); g.position.set(x, y, .5); } });
  if (!cyc) OBJ.forEach((g, i) => { if (avail(i) && !hd('o' + i)) tag('o' + i, at(OP(i)[0], OP(i)[1] - (T ? .4 : .55), .5), 'name', ON[i], 0); }); else if (!q) { tag('u', at(0, CY + (T ? 1.35 : 1.25), .5), 'name', '포도당 + 산소 →', -30 - (T ? 0 : lab.u * .32)); tag('v', at(0, CY - (T ? 1.35 : 1.25), .5), 'name', '← 이산화 탄소 + 물', T ? 0 : lab.u * .32); }
  const dn = CY - (T ? .75 : 1.08); tag('ch', at(-CX(), dn, .6), 'pill', sv && !T ? '엽록체' : '엽록체 <small>광합성</small>', 4); tag('mi', at(CX(), dn, .6), 'pill', sv && !T ? '미토콘드리아' : '미토콘드리아 <small>호흡</small>', 4); tag('ry', at(-CX(), RAY.position.y, -.6), 'name', '빛에너지', -14); if (en) tag('en', at(CX(), CY + (T ? .95 : 1.2), .6), 'name', '⚡ 생명 활동에 쓰는 에너지'.replace('생명 활동에 쓰는 ', S.en === 2 ? '생명 활동에 쓰는 ' : ''), -20);
  V_.back = (c) => { if (!sv) return; [0, 1].forEach((k) => { const b = bnG(k), hot = d && d.n[0] === 'k' && Math.abs(d.x - b.x) < b.w / 2 && Math.abs(d.y - b.y) < b.h / 2 + 10; c.beginPath(); c.roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 16); c.fillStyle = hot ? '#fff' : 'rgba(255,255,255,.9)'; c.fill(); c.strokeStyle = k ? RC : PC; c.lineWidth = 3; c.stroke(); c.fillStyle = k ? RC : PC; c.font = FN(20, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k ? '호흡' : '광합성', b.x, b.y - b.h / 2 + 24); let j = 0; SF.forEach((t, i) => { if (S.so[i] !== k) return; c.fillStyle = '#20312A'; c.font = FN(18, 600); c.fillText(t, b.x, b.y - b.h / 2 + 68 + j++ * 42); }); }); const h = d && d.n[0] === 'k' ? +d.n[1] : -1; SF.forEach((t, i) => { if (S.so[i] < 0 && i !== h) card(W, c, chG(i), t); }); };
  const h = d && d.n[0] === 'k' ? +d.n[1] : -1; if (h >= 0) V_.front = (c) => card(W, c, { ...chG(0), x: d.x, y: d.y }, SF[h]);
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
/* 배경: ① 실험실 ② 바깥 ③ 세포 속 */
const ROOM = lab.scene.children.filter((m) => m.isMesh), BG0 = lab.scene.background, SUNL = lab.scene.children.find((m) => m.isDirectionalLight), C0 = ROOM.map((m) => m.material.color.clone()), I0 = SUNL ? SUNL.intensity : 1, E0 = lab.scene.environmentIntensity; let bgk = '';
function backdrop() { const w = S.g === 'g1' ? S.w : 0, sk = S.g === 'g2' ? S.h + '|' + S.cu : '', k = S.g + w + sk; if (bgk === k) return; bgk = k; const f = S.g === 'g1' ? [1, .82, .5][w] : 1; ROOM.forEach((m, i) => { m.visible = S.g === 'g1'; m.material.color.copy(C0[i]).multiplyScalar(f); }); let li = f, bg = BG0;
  if (S.g === 'g2') { const u = S.h <= 5 || S.h >= 19 ? 0 : clamp(1 - Math.max(6 - S.h, S.h - 18, 0), 0, 1) * clamp(.35 + Math.sin(Math.PI * clamp((S.h - 6) / 12, 0, 1)) * 1.6, 0, 1); bg = mix(0x1B2750, S.cu ? 0xB9C6CE : 0xAEDDF6, u); li = .28 + u * (S.cu ? .5 : .75); } else if (S.g === 'g3') { bg = new THREE.Color(0xDDEBCB); li = 1; } lab.scene.background = bg; lab.scene.environmentIntensity = E0 * li; if (SUNL) SUNL.intensity = I0 * li; document.getElementById('stage').classList.toggle('night', S.g === 'g2' && li < .5); lab.touch(500); lab.R.shadowMap.needsUpdate = true; }
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  backdrop(); frame(); T1.visible = S.g === 'g1'; T2.visible = S.g === 'g2'; T3.visible = S.g === 'g3'; TU.forEach((v) => { v.visible = T1.visible; }); ({ g1: sTube, g2: sTree, g3: sCell })[S.g](V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, rlP, tuP, wP, goP, hP, cuP, snP, nvP, obP, chP, miP, chG, bnG } };   // 자동 점검용
