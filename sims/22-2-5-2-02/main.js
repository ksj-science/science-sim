// 광합성으로 만들어진 양분의 저장과 이용 — ① 하루 동안의 양분(포도당·녹말·설탕) ② 저장 기관 찾기 ③ 겨울나기와 정리 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rnd, rbox } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  lq: { t: ['포도당', '설탕', '녹말'], a: 2, w: ['포도당은 여러 개가 길게 이어져 다른 물질로 바뀌었어요', '설탕은 두 개가 붙은 모양이에요. 잎에 쌓인 것은 어떤 모양인가요?', ''], r: '녹말은 물에 잘 녹지 않아 잎에 모아 두기 좋아요' },
  mq: { t: ['설탕으로 바뀌어 이동해요', '녹말 그대로 이동해요', '모두 사라져요'], a: 0, w: ['', '줄기를 지나는 것은 두 개씩 붙은 모양이에요. 녹말과 모양이 같은가요?', '땅속의 저장 기관이 커진 것을 봐요'], r: '설탕은 물에 잘 녹아 식물의 여러 곳으로 옮기기 좋아요' },
  tq: { t: ['물관', '체관', '기공'], a: 1, w: ['줄기 속 파란 통로는 물관이에요. 설탕은 어느 색 통로로 지나갔나요?', '', '기공은 잎에서 기체가 드나드는 구멍이에요'] },
  uq: { t: ['잎에 녹말로 남아 있어요', '흙 속으로 빠져나갔어요', '호흡과 몸을 만드는 데 쓰였어요'], a: 2, w: ['오른쪽 표에서 잎 속 녹말의 수를 봐요', '오른쪽 표에서 줄지 않고 늘어난 것을 찾아봐요', ''] },
  fq: { t: ['기관과 형태가 모두 같아요', '기관도 형태도 다를 수 있어요', '기관은 같고 형태만 달라요'], a: 1, w: ['고구마와 사탕수수의 이름표를 견주어 봐요', '', '고구마는 뿌리에 저장해요. 양파도 뿌리에 저장하나요?'] },
  eq: { t: ['저장해 둔 양분에서', '눈 속의 물에서', '잎의 광합성에서'], a: 0, w: ['', '물에는 에너지로 쓸 양분이 없어요. 땅속에서 작아진 것을 떠올려 봐요', '겨울에는 잎이 모두 졌어요'] },
};
const fresh = () => ({ g: 'g1', h: 6, d1: 0, n1: 0, f1: 0, lq: -1, mq: -1, tq: -1, uq: -1, pl: [0, 0, 0, 0, 0], fq: -1, sd: 3, wn: 0, tr: 0, eq: -1, fl: [0, 0, 0] });
/* h: 시각(6~30, 30은 다음 날 6시), d1·n1·f1: 저녁·한밤·다음 날 아침까지 봄, lq·mq·tq·uq·fq·eq: 카드 답, pl: 제자리를 찾은 식물, sd: 여름 날수, tr: 겨울을 보낸 횟수, wn: 봄에 싹이 틈, fl: 순서 칸[만들어짐, 잎에 저장, 이동] */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, win: null, lf: 1, sp: 0, use: 0, dead: 0, f2: 0 }); let A = fr();
/** 하루 동안의 양분(포도당 개수): 만든 양, 잎 속 녹말, 호흡, 몸 구성, 저장 */
const FL_ = (h = S.h) => { const d = Math.min(h, 18) - 6, n = Math.max(0, h - 18); return { made: 10 * d, starch: 8 * d - 8 * n, resp: 2 * d + 2 * n, grow: 2 * n, store: 4 * n }; };
const SDAY = 48, WD = 6, hT = (h) => (h >= 24 ? `다음 날 ${h - 24 ? h - 24 + '시' : '0시'}` : `${h}시`), day = () => S.h < 18;
const PN = ['고구마', '감자', '사탕수수', '양파', '깨'], PO = [3, 2, 2, 1, 0], PF = ['뿌리 · 녹말', '땅속줄기 · 녹말', '줄기 · 설탕', '비늘잎 · 포도당', '씨 · 지방, 단백질'], ONM = ['씨', '잎', '줄기', '뿌리'], PW = ['고구마는 땅속에서 자라고, 겉에 잔뿌리가 나 있어요', '감자 겉에는 눈이 여러 개 나 있어요. 눈이 마디마다 달리는 기관은 어디일까요?', '사탕수수는 땅 위로 길게 자라고 마디가 있어요', '양파를 까면 두꺼운 겹이 포개져 있어요. 자라면 겹 끝이 초록색이 돼요', '깨는 심으면 싹이 터서 새 식물이 돼요'];
const FN_ = ['녹말', '설탕', '포도당'], FS = ['광합성으로 만들어짐', '잎에 잠시 저장', '체관으로 이동'], FA = [2, 0, 1];
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));



/* ───────── 잎·양분 알갱이 ───────── */
const VEIN = tex(256, 128, (c, w, h) => { c.fillStyle = '#4E9E3C'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(20,70,20,.35)'); g.addColorStop(.5, 'rgba(150,210,110,.25)'); g.addColorStop(1, 'rgba(20,70,20,.35)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(200,232,160,.8)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.lineWidth = 1.8; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(12 + i * 26, h / 2); c.quadraticCurveTo(30 + i * 26, h / 2 + s * 30, 58 + i * 26, h / 2 + s * 60); c.stroke(); } });
/** 잎 한 장: +x로 뻗음 */
function leafG(L, wd, bend = .25) { const g = new THREE.PlaneGeometry(1, 1, 24, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) * 2, w = Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), .8) * wd / 2; p.setXYZ(i, u * L, -bend * L * u * u, v * w); p.setY(i, p.getY(i) + Math.abs(v) * w * .28); } g.computeVertexNormals(); return g; }
const LMt = new THREE.MeshStandardMaterial({ map: VEIN, roughness: .55, side: THREE.DoubleSide }), GST = mat(0x6BA544, { roughness: .6 });
const HX = (() => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .5236, x = Math.cos(a) * .1, y = Math.sin(a) * .1; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 3 }); g.translate(0, 0, -.025); return g; })(), GM = mat(0xE8703A, { roughness: .4 }), SM = mat(0x7A56C0, { roughness: .4 }), UM = mat(0xE04F86, { roughness: .4 });
const sugar = (k) => { const g = new THREE.Group(), n = [1, 6, 2][k], m = [GM, SM, UM][k]; for (let i = 0; i < n; i++) g.add(mesh(HX, m, (i - (n - 1) / 2) * .2, 0, 0)); if (n > 1) { const b = mesh(new THREE.BoxGeometry((n - 1) * .2, .03, .03), m); g.add(b); } return g; };

/* ───────── ①③ 땅속이 보이는 감자밭 ───────── */
const T1 = new THREE.Group(); lab.add(T1); const SOIL = tex(512, 256, (c, w, h) => { c.fillStyle = '#8A6238'; c.fillRect(0, 0, w, h); const r = rnd(6); for (let i = 0; i < 900; i++) { c.fillStyle = ['rgba(60,38,18,.35)', 'rgba(190,150,100,.35)', 'rgba(110,76,44,.5)'][i % 3]; c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); c.fill(); } const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(40,24,10,.45)'); g.addColorStop(.25, 'rgba(40,24,10,0)'); g.addColorStop(1, 'rgba(30,18,8,.4)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
SOIL.wrapS = SOIL.wrapT = THREE.RepeatWrapping; SOIL.repeat.set(5, 4); const GRS = mat(0x7DB95F, { roughness: 1 }), HIL = [], SNW = new THREE.Group(); { const f = mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ map: SOIL, roughness: 1 }), 0, -10, -.28); f.receiveShadow = true; T1.add(f); const t = mesh(new THREE.BoxGeometry(40, .14, 24), GRS, 0, -.07, -12.27); t.receiveShadow = true; T1.add(t); [[-8, -10, 6, 1.7], [3, -12, 8, 2.1], [12, -10, 6, 1.6]].forEach(([x, z, w, h]) => { const m = mesh(new THREE.SphereGeometry(1, 32, 16), mat(0x6DAE58, { roughness: 1 }), x, 0, z); m.scale.set(w, h, 3); T1.add(m); HIL.push(m); });
  const r = rnd(5), I = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 110); SNW.I = I; SNW.p = Array.from({ length: 110 }, () => [r() * 14 - 7, r() * 6, r() * -2 + .6, .5 + r() * .6]); I.frustumCulled = false; SNW.add(I); T1.add(SNW); }
const TOP = new THREE.Group(), ST = []; T1.add(TOP); {   // 줄기(반투명, 속에 물관과 체관), 잎
  const g = new THREE.CylinderGeometry(.2, .24, 2.9, 32, 1, true); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x8CC25A, roughness: .3, transparent: true, opacity: s === THREE.BackSide ? .7 : .28, side: s, depthWrite: false }), 0, 1.35); m.renderOrder = s === THREE.BackSide ? 1 : 7; TOP.add(m); } const x = mesh(new THREE.CylinderGeometry(.045, .045, 2.9, 16), mat(0x3F8FE0), 0, 1.35), y = [-1, 1].map((d) => mesh(new THREE.CylinderGeometry(.045, .045, 2.9, 16), mat(0xF3A766), d * .125, 1.35)); TOP.add(x, ...y);
  [[2.75, .3, 1.5, .8, .5], [2.75, 2.6, 1.4, .75, .5], [2.3, -.5, 1.7, .9, .2], [1.9, .75, 1.5, .8, .1], [2.8, -1.4, 1.2, .7, .5], [1.2, -.35, 1.5, .8, .1], [2.45, 3.6, 1.3, .7, .3]].forEach(([y, a, L, w, up]) => { const m = mesh(leafG(L, w), LMt, 0, y, 0), h = new THREE.Group(); m.rotation.set(.7, 0, up); h.rotation.y = a; h.position.set(0, 0, 0); h.add(m); m.position.x = .1; TOP.add(sh(h)); }); sh(TOP); }
/* 큰 잎: 양분이 보이는 곳 */
const BL = new THREE.Group(); { const m = mesh(leafG(3.5, 2.1, .04), LMt); m.rotation.set(1.0, 0, 0); m.position.z = 0; BL.add(sh(m)); const p = mesh(new THREE.CylinderGeometry(.06, .08, .7, 16), GST, -.28, 0, 0); p.rotation.z = Math.PI / 2; BL.add(sh(p)); BL.position.set(-.5, 1.25, .35); BL.rotation.y = Math.PI; BL.rotation.z = -.12; T1.add(BL); }
const bP = (u, v) => [-.75 - u * 2.75, 1.3 + u * .32 + v * .62, .95 + v * -.3], CHN = [0, 1, 2, 3].map(() => { const g = sugar(1); T1.add(g); return g; }), GLU = Array.from({ length: 5 }, () => { const g = sugar(0); T1.add(g); return g; }), SUC = Array.from({ length: 6 }, () => { const g = sugar(2); g.scale.setScalar(.85); T1.add(g); return g; });
const noisy = (g, k, sd) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + k * (Math.sin(v.x * 5 + sd) * Math.cos(v.y * 6 + sd * 2) + Math.sin(v.z * 7 + sd)); p.setXYZ(i, v.x * f, v.y * f, v.z * f); } g.computeVertexNormals(); return g; };
const POT = tex(256, 128, (c, w, h) => { c.fillStyle = '#C99F62'; c.fillRect(0, 0, w, h); const r = rnd(3); for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(140,98,50,.28)' : 'rgba(230,195,140,.3)'; c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); c.fill(); } for (let i = 0; i < 9; i++) { const x = 14 + r() * 230, y = 24 + r() * 80; c.fillStyle = 'rgba(92,58,24,.75)'; c.beginPath(); c.ellipse(x, y, 6, 3, .3, 0, 7); c.fill(); } }), PMt = new THREE.MeshStandardMaterial({ map: POT, roughness: .85 }), tuber = (sd) => { const m = mesh(noisy(new THREE.SphereGeometry(1, 40, 28), .035, sd), PMt); return sh(m); };
const TB = [[.95, -1.15, .15, 1], [-.75, -1.2, .1, .8], [.1, -1.75, .2, .7]].map(([x, y, z, k], i) => { const m = tuber(i * 2.1); m.position.set(x, y, z); m.k = k; T1.add(m); return m; }), ROOT = new THREE.Group(); { const br = mat(0xD9C08E, { roughness: .8 }), L = [[[0, 0], [.35, -.55], [.8, -1]], [[0, -.05], [-.3, -.6], [-.6, -1.05]], [[0, -.1], [0, -.8], [.08, -1.5]]], R = [[[0, 0], [.6, -.3], [1.5, -.7], [1.9, -1.3]], [[0, 0], [-.6, -.25], [-1.4, -.6], [-1.8, -1.2]], [[0, -.1], [-.2, -1], [-.35, -2]], [[0, -.1], [.35, -1.1], [.6, -2.1]]]; L.forEach((q) => { q.c = new THREE.CatmullRomCurve3(q.map(([x, y]) => new V3(x, y, .05))); ROOT.add(mesh(new THREE.TubeGeometry(q.c, 24, .055, 10), GST)); }); R.forEach((q) => ROOT.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(([x, y]) => new V3(x, y, -.1))), 24, .025, 8), br))); ROOT.L = L; T1.add(sh(ROOT)); }
const glow = tex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,215,1)'); g.addColorStop(.3, 'rgba(255,232,150,.75)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const SPK = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false })); T1.add(s); return s; }), SPR = new THREE.Group(); { const a = mesh(new THREE.CylinderGeometry(.05, .07, 1, 14), mat(0xA8D070), 0, .5); SPR.add(a); [0, 2.1, 4.2].forEach((r) => { const h = new THREE.Group(), m = mesh(leafG(.7, .4), LMt, .03, .95); m.rotation.z = .6; h.rotation.y = r; h.add(m); SPR.add(h); }); sh(SPR); T1.add(SPR); }

/* ───────── ② 저장 기관 ───────── */
const T2 = new THREE.Group(); lab.add(T2); const MOD = new THREE.Group(); T2.add(MOD); {
  const wd = mat(0xB98A55, { roughness: .75 }), b = mesh(new THREE.CylinderGeometry(1, 1.08, .16, 56), wd, 0, .08), po = mesh(new THREE.CylinderGeometry(.05, .05, 1.1, 16), mat(0x9AA6A1, { metalness: .8, roughness: .35 }), -.55, .65, -.3); MOD.add(sh(b), sh(po), blob(1.5)); const so = mesh(new THREE.CylinderGeometry(.95, .95, .07, 56), mat(0x8A6238, { roughness: 1 }), 0, 1.22); MOD.add(sh(so)); const st = mesh(new THREE.CylinderGeometry(.09, .13, 2.4, 20), GST, 0, 2.4); MOD.add(sh(st)); const br = mat(0xD9C08E, { roughness: .8 }); [[.55, .55], [-.6, .5], [.2, .35], [-.2, .4], [.8, .8]].forEach(([x, y], i) => { const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, 1.2, 0), new V3(x * .35, .95, (i % 3 - 1) * .2), new V3(x, y, (i % 3 - 1) * .4)]), 20, .035, 8), br); MOD.add(sh(m)); }); const tp = mesh(new THREE.CylinderGeometry(.13, .06, .55, 20), br, 0, .96); MOD.add(sh(tp));
  { const s = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, 1.3, 0), new V3(.3, 1.02, .1), new V3(.8, .9, .15), new V3(1.2, .82, .15)]), 28, .06, 12), GST); MOD.add(sh(s)); }   // 땅속으로 뻗은 줄기
  [[2, 0], [2.3, 2.4], [2.7, 4.4], [2.95, 1.2], [3.15, 3.3]].forEach(([y, r], i) => { const h = new THREE.Group(), m = mesh(leafG(1.25 - i * .1, .72), LMt, .05, y); m.rotation.set(.8, 0, .45); h.rotation.y = r; h.add(m); MOD.add(sh(h)); }); const pd = mat(0x9CB65A, { roughness: .6 }); [[0, 3.8, 0], [.22, 3.62, -.45], [-.22, 3.62, .45]].forEach(([x, y, r]) => { const m = mesh(new THREE.SphereGeometry(1, 20, 16), pd, x, y); m.scale.set(.1, .24, .1); m.rotation.z = r; MOD.add(sh(m)); }); }
const ringM = () => { const m = mesh(new THREE.TorusGeometry(.5, .03, 10, 56), yel()); m.rotation.x = Math.PI / 2; m.position.y = .03; return m; };
const PR = [0, 1, 2, 3, 4].map((k) => { const g = new THREE.Group(), o = new THREE.Group(); g.add(o); g.o = o;
  if (k === 0) { const m = mesh(noisy(lathe([[0, -.62], [.05, -.55], [.16, -.36], [.25, -.05], [.22, .25], [.1, .48], [.03, .6], [0, .62]].map(([r, y]) => [r, y]), 36), .04, 1), mat(0xA3475C, { roughness: .75 })); m.rotation.z = 1.45; m.position.y = .25; o.add(m); }
  if (k === 1) { const m = tuber(1); m.scale.set(.42, .3, .32); m.position.y = .3; o.add(m); }
  if (k === 2) { const c = mat(0xA9B85C, { roughness: .5 }), n = mat(0x7E8A3C, { roughness: .6 }), e = mat(0xF1EBC6); [-.18, .18].forEach((z, j) => { const h = new THREE.Group(); [-.42, 0, .42].forEach((x) => { const s = mesh(new THREE.CylinderGeometry(.12, .12, .4, 24), c, x); s.rotation.z = Math.PI / 2; h.add(s); }); [-.63, -.21, .21, .63].forEach((x, i) => { const s = mesh(new THREE.CylinderGeometry(i % 3 ? .135 : .12, i % 3 ? .135 : .12, .045, 24), i % 3 ? n : e, x); s.rotation.z = Math.PI / 2; h.add(s); }); h.position.set(0, .13 + j * .02, z); h.rotation.y = j ? .12 : -.05; o.add(h); }); }
  if (k === 3) { const t = tex(256, 64, (c, w, h) => { c.fillStyle = '#C67A38'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? 'rgba(120,60,18,.4)' : 'rgba(238,178,110,.4)'; c.fillRect(i * 6.4, 0, 2.2, h); } }); o.add(mesh(lathe([[0, 0], [.12, .02], [.3, .14], [.37, .32], [.3, .5], [.14, .62], [.07, .74], [.05, .92], [0, .93]], 40), new THREE.MeshStandardMaterial({ map: t, roughness: .4 }))); const hf = mesh(new THREE.SphereGeometry(.3, 32, 20, 0, 6.283, 0, Math.PI / 2), mat(0xF3EEDC), .48, .3, .25); hf.rotation.x = 1.2; hf.scale.y = .5; o.add(hf); [.1, .17, .24].forEach((r) => { const q = mesh(new THREE.TorusGeometry(r, .012, 6, 40), mat(0xB9C98A), 0, .01); q.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.add(q); w.position.set(.48, .3, .25); w.rotation.x = 1.2 - Math.PI; o.add(w); }); }
  if (k === 4) { o.add(mesh(lathe([[0, .02], [.3, .03], [.44, .16], [.47, .16], [.33, 0], [0, 0]], 40), mat(0xF4F1E8, { side: THREE.DoubleSide }))); const I = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mat(0xE6D6A8, { roughness: .6 }), 260), r = rnd(3), q = new THREE.Object3D(); for (let i = 0; i < 260; i++) { const d = Math.sqrt(r()) * .36, a = r() * 6.283; q.position.set(Math.cos(a) * d, .06 + (1 - (d / .38) ** 2) * .2 * (.6 + r() * .4), Math.sin(a) * d); q.rotation.set(r() * 3, r() * 3, r() * 3); q.scale.set(.032, .018, .024); q.updateMatrix(); I.setMatrixAt(i, q.matrix); } o.add(I); }
  sh(o); g.y = ringM(); g.b = blob(.6); g.add(g.y, g.b); T2.add(g); return g; });

/* ───────── 상태 ───────── */
const allP = () => S.pl.every(Boolean), allF = () => S.fl.every(Boolean), flw = () => S.g === 'g3' && S.eq === 0;
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (S.d1 && S.lq !== 2 ? ['lq', 'lq'] : S.n1 && S.mq !== 0 ? ['mq', 'mq'] : S.n1 && S.tq !== 1 ? ['tq', 'tq'] : S.f1 && S.uq !== 2 ? ['uq', 'uq'] : null) : S.g === 'g2' ? (allP() && S.fq !== 1 ? ['fq', 'fq'] : null) : S.wn && !A.win && S.eq !== 0 ? ['eq', 'eq'] : null);
const done = { g1: () => S.uq === 2, g2: () => S.fq === 1, g3: allF };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const slG = () => (tall() ? { x0: 70, x1: W.W - 70, y: W.H - 66 } : { x0: W.W * .1, x1: W.W * .62, y: W.H - 56 }), hX = (h) => { const s = slG(); return s.x0 + (h - 6) / 24 * (s.x1 - s.x0); }, hP = (h = S.h) => ({ x: hX(h), y: slG().y }), stP = () => at(0, .9, .2), lfP = () => at(-2.1, 1.5, 1), tbP = () => at(.95, -1.15, .3);
const suG = () => (tall() ? { x0: 80, x1: 440, y: W.H - 66 } : { x0: W.W * .2, x1: W.W * .5, y: W.H - 56 }), sdP = (n = S.sd) => { const s = suG(); return { x: s.x0 + (n - 1) / 7 * (s.x1 - s.x0), y: s.y }; }, wiP = () => (tall() ? { x: W.W - 146, y: W.H - 58, w: 220, h: 54 } : { x: W.W * .66, y: W.H - 52, w: 220, h: 54 });
const OG = [[0, 3.75], [-.75, 2.75], [0, 2], [0, .8]], ogP = (i) => at(OG[i][0], OG[i][1], .1), HM = (i) => (tall() ? [(i - 2) * 1.32, 0, 2] : [[-5, 0, .9], [-3.55, 0, .9], [-2.1, 0, .9], [2.7, 0, .9], [4.4, 0, .9]][i]), PT = () => (tall() ? [[-2.15, .75, .3], [1.55, .78, .15], [1.85, 2.3, 0], [-2, 2.35, 0], [1.6, 3.5, 0]] : [[-1.95, 1, .3], [1.6, .78, .15], [1.5, 2.55, 0], [-2.1, 2.3, 0], [1.3, 3.6, 0]]), prP = (i) => at(HM(i)[0], .3, HM(i)[2]);
const fsG = (i) => ({ x: W.W / 2 + (i - 1) * (tall() ? 236 : 340), y: W.H - (tall() ? 200 : 154), w: tall() ? 206 : 260, h: 56 }), fcG = (i) => ({ x: W.W / 2 + (i - 1) * (tall() ? 236 : 340), y: W.H - (tall() ? 66 : 46), w: tall() ? 206 : 260, h: 54 });
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4, r = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - r, h: h - t - b - tp }, { snap, pitch: p });
  if (S.g === 'g2') return F({ x: 0, y: T ? 1.7 : 1.95, z: 0, w: T ? 7 : 12, h: T ? 5.4 : 4.5 }, Q() ? (T ? 340 : 200) : T ? 90 : 30, .16, T ? 60 : 0);
  F({ x: T ? -.7 : -.5, y: T && Q() && S.g === 'g1' ? .72 : .55, z: 0, w: T ? 6.6 : 8, h: T && Q() && S.g === 'g1' ? 4.9 : 5.2 }, Q() ? (T ? 512 : 200) : flw() ? (T ? 290 : 240) : T ? 320 : 104, .07, T ? 50 : 0, T ? 0 : w * .27);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), btnH = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'click', text });
const hh = (h, t) => () => H(() => hP(), () => hP(h), t), pm = (id, i, q) => ({ id, tab: 'g2', label: PN[i], text: q, ok: () => !!S.pl[i], hint: () => look(() => prP(i), PW[i]) });
const MISSIONS = [
  { id: 'day', tab: 'g1', label: '낮동안', text: '아침 6시예요. 시각 손잡이를 저녁 6시까지 끌어, 낮 동안 잎에 무엇이 쌓이는지 보세요', ok: () => !!S.d1, hint: hh(18, '손잡이를 저녁 6시(18시)까지 끌어요') },
  { id: 'leafQ', tab: 'g1', label: '잎의양분', text: '포도당은 무엇으로 바뀌어 잎에 쌓였을까요? 모양을 보고 카드를 끌어 놓아 보세요', ok: () => S.lq === 2, hint: () => look(lfP, '여러 개가 길게 이어진 모양을 찾아봐요') },
  { id: 'night', tab: 'g1', label: '밤동안', text: '손잡이를 밤 0시까지 끌어, 잎에 쌓인 녹말이 어떻게 되는지 보세요', ok: () => !!S.n1, hint: hh(24, '손잡이를 0시까지 끌어요') },
  { id: 'moveQ', tab: 'g1', label: '이동형태', text: '밤에 잎 속 녹말은 어떻게 될까요? 카드를 끌어 놓아 보세요', ok: () => S.mq === 0, hint: () => look(stP, '줄기를 지나는 양분의 모양을 봐요') },
  { id: 'wayQ', tab: 'g1', label: '이동통로', text: '설탕은 줄기의 어느 통로로 이동할까요? 카드를 끌어 놓아 보세요', ok: () => S.tq === 1, hint: () => look(stP, '설탕이 지나간 통로의 색을 살펴봐요') },
  { id: 'full', tab: 'g1', label: '하루', text: '손잡이를 다음 날 아침 6시까지 끌어, 하루를 마쳐 보세요', ok: () => !!S.f1, hint: hh(30, '손잡이를 오른쪽 끝까지 끌어요') },
  { id: 'useQ', tab: 'g1', label: '양분쓰임', text: '하루에 만든 포도당 120개 중 48개만 저장됐어요. 나머지는 어떻게 되었을까요?', ok: () => S.uq === 2, hint: () => look(() => (tall() ? { x: W.W / 2, y: W.H - 440 } : { x: W.W * .86, y: W.top + 130 }), '표에서 늘어난 것을 찾아봐요') },
  pm('sweet', 0, '고구마는 양분을 어느 기관에 저장할까요? 고구마를 모형 식물의 알맞은 곳에 놓아 보세요'),
  pm('potato', 1, '감자는 어느 기관이 굵어진 것일까요? 감자를 모형 식물의 알맞은 곳에 놓아 보세요'),
  pm('cane', 2, '사탕수수는 양분을 어느 기관에 저장할까요? 알맞은 곳에 놓아 보세요'),
  pm('onion', 3, '양파의 먹는 부분은 어느 기관일까요? 알맞은 곳에 놓아 보세요'),
  pm('sesame', 4, '깨는 양분을 어디에 저장할까요? 알맞은 곳에 놓아 보세요'),
  { id: 'formQ', tab: 'g2', label: '저장형태', text: '양분을 저장하는 기관과 형태는 식물마다 어떤가요? 이름표를 보고 카드를 끌어 놓아 보세요', ok: () => S.fq === 1, hint: () => look(() => ogP(2), '이름표에 적힌 기관과 양분을 견주어 봐요') },
  { id: 'win', tab: 'g3', label: '겨울나기', text: '여름에 양분을 저장하는 날수를 정하고 겨울을 보내, 봄에 감자 싹이 트게 해 보세요', ok: () => !!S.wn, hint: () => (A.win ? look(tbP, '땅속 감자가 어떻게 달라지는지 봐요') : S.tr && S.sd < WD ? H(() => sdP(), () => sdP(Math.min(8, S.sd + 2)), '손잡이를 끌어 저장하는 날을 늘려요') : btnH(wiP, '이 단추를 누르면 겨울이 지나가요')) },
  { id: 'engQ', tab: 'g3', label: '겨울에너지', text: '잎이 없는 겨울에 감자는 에너지를 어디에서 얻었을까요? 카드를 끌어 놓아 보세요', ok: () => S.eq === 0, hint: () => look(tbP, '겨울 동안 작아진 것을 떠올려 봐요') },
  { id: 'flow', tab: 'g3', label: '양분의길', text: '양분은 어떤 형태로 바뀌었나요? 카드 3장을 순서에 맞게 놓아 보세요', ok: allF, hint: () => look(() => fsG(Math.max(0, S.fl.findIndex((v) => !v))), '낮과 밤에 본 양분의 모양을 떠올려 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 하루 동안', name: '하루 동안 양분 따라가기' }, { id: 'g2', tab: '2 저장 기관', name: '양분을 저장하는 기관 찾기' }, { id: 'g3', tab: '3 겨울나기', name: '저장한 양분으로 겨울나기' }];
const shell = new StageShell({
  unit: '22-2-5-2-02', title: '양분의 저장과 이용', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ placed: PN.filter((_, i) => S.pl[i]).join('·'), summerDays: S.sd, winterTries: S.tr }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  const f = FL_(); if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, hour: S.h, made: f.made, leafStarch: f.starch, respired: f.resp, grown: f.grow, stored: f.store, placed: PN.filter((_, i) => S.pl[i]), summerDays: S.sd, winterRunning: !!A.win, winterTries: S.tr, sprouted: !!S.wn, order: S.fl.filter(Boolean).length });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); lab.home(); A = fr(); if (S.g === 'g3' && S.wn) { A.sp = 1; A.dead = 1; A.use = WD; } frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '잎의 <b>녹말</b>은 밤에 <b>설탕</b>으로 바뀌어 <b>체관</b>으로 이동해 호흡과 성장에 쓰이고, 남은 것은 다시 <b>녹말</b> 등으로 저장돼요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '식물은 남은 양분을 <b>뿌리·줄기·잎·씨</b>에 <b>녹말·설탕·포도당·지방·단백질</b> 등으로 저장해요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '<b>포도당 → 녹말 → 설탕</b>으로 바뀌며 이동한 양분은 저장되었다가, 필요할 때 <b>에너지원</b>으로 쓰여요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
const wP_ = () => (tall() ? (S.g === 'g2' ? ogP(2) : at(-.6, .2, 0)) : { x: qS().x, y: qS().y - 76 });
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(wP_(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); if (Z.r) hi(tall() ? at(-.6, .2, 0) : lfP(), Z.r, 4600); }
function atHour() { if (!S.d1 && S.h >= 18) { S.d1 = 1; S.h = 18; sound.chime(); } else if (S.lq === 2 && !S.n1 && S.h >= 24) { S.n1 = 1; sound.chime(); } else if (S.tq === 1 && !S.f1 && S.h >= 30) { S.f1 = 1; sound.chime(); } }
/** 아직 카드로 알아보지 않은 시각까지는 넘어가지 않게 */
const hMax = () => (S.d1 && S.lq === 2 ? (S.n1 && S.tq === 1 ? 30 : 24) : 18);
function setH(h) { h = clamp(Math.round(h), 6, hMax()); if (h !== S.h) { S.h = h; live = .3; } }
function place(i, k) { if (k !== PO[i]) { wrong(); hi({ x: ogP(k).x, y: ogP(k).y - 40 }, PW[i], 4200); return; } S.pl[i] = 1; A['p' + i] = 0; if (allP()) sound.chime(); else sound.ding(); shell.clearBubbles(); }
function winter() { if (A.win) return; A.win = { t: 0 }; A.sp = 0; A.use = 0; shell.clearBubbles(); sound.tap(); }
const FW = ['광합성으로 처음 만들어지는 것은 한 개짜리 모양이었어요', '낮 동안 잎에 길게 이어진 모양으로 쌓인 것을 떠올려 봐요', '밤에 줄기를 지나던 두 개짜리 모양을 떠올려 봐요'];
function putF(c, i) { if (S.fl[i]) return; if (FA[i] !== c) { wrong(); hi({ x: W.W / 2, y: fsG(0).y - (tall() ? 90 : 84) }, FW[i], 3600); return; } S.fl[i] = 1; if (allF()) sound.chime(); else sound.ding(); shell.clearBubbles(); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i))));
  if (S.g === 'g1') { const s = slG(); return x > s.x0 - 30 && x < s.x1 + 30 && Math.abs(y - s.y) < 34 ? { n: 'hr', x: hP().x, y: s.y } : null; }
  if (S.g === 'g2') return o(PR.map((_, i) => { const p = prP(i); return !S.pl[i] && Math.abs(x - p.x) < L * .68 && y > p.y - L * .75 && y < p.y + L * .5 ? { n: 'p' + i, x: p.x, y: p.y } : null; }));
  if (flw() && !allF()) return o(FN_.map((_, i) => !S.fl[FA.indexOf(i)] && bx('f' + i, fcG(i)))); if (A.win || flw() && !allF()) return null; const s = suG(); return o([bx('wi', wiP()), x > s.x0 - 28 && x < s.x1 + 28 && Math.abs(y - s.y) < 34 ? { n: 'sd', x: sdP().x, y: s.y } : null]);
}
function grab(d) { live = .3; }
function move(d) { live = .3; if (d.n === 'hr') { const s = slG(); setH(6 + (d.x - s.x0) / (s.x1 - s.x0) * 24); } else if (d.n === 'sd') { const s = suG(), v = clamp(Math.round(1 + (d.x - s.x0) / (s.x1 - s.x0) * 7), 1, 8); if (v !== S.sd) { S.sd = v; A.sp = 0; A.use = 0; A.dead = 0; sound.tap(); } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''), L = lab.u; if (n === 'hr') { atHour(); talk(); push(); return; } if (n === 'sd') { talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 76 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n === 'wi') winter();
  else if (n[0] === 'p') { let k = -1, b = L * .85; [...OG, [1, .9]].forEach((g, j) => { const p = at(g[0], g[1], .1), e = Math.hypot(d.x - p.x, d.y - p.y); if (e < b) { b = e; k = j > 3 ? 2 : j; } }); if (k >= 0) place(i, k); else hi({ x: d.x, y: d.y - 70 }, '모형 식물의 씨·잎·줄기·뿌리 가운데 알맞은 곳에 놓아요', 2400); }
  else if (n[0] === 'f') { const k = [0, 1, 2].find((j) => { const b = fsG(j); return Math.abs(d.x - b.x) < b.w * .55 && Math.abs(d.y - b.y) < 52; }); if (k !== undefined) putF(i, k); else hi({ x: W.W / 2, y: fsG(0).y - (tall() ? 90 : 84) }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') { S.h = !S.d1 ? 18 : !S.n1 ? 24 : !S.f1 ? 30 : S.h >= 30 ? 6 : S.h + 3; atHour(); live = .3; }
  else if (S.g === 'g2') { const i = S.pl.findIndex((v) => !v); if (i >= 0) place(i, PO[i]); }
  else if (flw() && !allF()) { const i = S.fl.findIndex((v) => !v); putF(FA[i], i); } else if (!A.win) { if (S.tr && !S.wn) S.sd = Math.min(8, Math.max(WD, S.sd + 1)); winter(); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const bar = (v, m, col) => `<i style="display:inline-block;height:12px;border-radius:6px;width:${Math.round(v / m * 90) + 2}px;background:${col};vertical-align:-1px"></i>`;
const hexI = (n, col) => `<svg width="${n * 13 + 3}" height="16" style="vertical-align:-3px;margin-right:5px">${Array.from({ length: n }, (_, i) => `<path d="M${8 + i * 13} 1l6 3.5v7l-6 3.5l-6-3.5v-7z" fill="${col}"/>`).join('')}</svg>`;
const HC = ['#E8703A', '#7A56C0', '#E04F86'];
function field(d, dt) {   // ①③이 함께 쓰는 감자밭
  const T = tall(), g1 = S.g === 'g1', f = FL_(), up = g1 || (!A.win && !A.dead); TOP.visible = BL.visible = up; [...CHN, ...GLU, ...SUC].forEach((g) => { g.visible = false; }); const st = g1 ? 30 + f.store : Math.max(0, (S.sd * SDAY - Math.min(A.use, S.sd) * SDAY)) * .32 + 8, k = .24 + Math.cbrt(st) * .1; TB.forEach((m) => { m.sc = damp(m.sc ?? k, k, 6, dt); if (Math.abs(m.sc - k) > .002) live = Math.max(live, .05); m.scale.set(m.sc * 1.2 * m.k, m.sc * .85 * m.k, m.sc * .85 * m.k); });
  SPK.forEach((s) => { s.visible = false; }); SPR.visible = !g1 && A.sp > .02; if (SPR.visible) { SPR.position.set(.95, -.85, .1); SPR.scale.set(1, .1 + A.sp * 1.5, 1); } A.fc = ((A.fc || 0) + 1) % (W.low ? 3 : 2); if (!A.fc) live = Math.max(live, .001); return { f, T, up };
}
function sDay(V_, d, dt, idle) {
  const q = Q(), { f, T } = field(d, dt), dy = day() && S.h > 5.9, n = Math.round(f.starch / 4);
  CHN.forEach((g, i) => { const c = clamp(n - i * 6, 0, 6); g.visible = c > 0; const [x, y, z] = bP(.42 + (i % 2) * .06, (1.5 - i) * .42); g.position.set(x, y, z); g.scale.setScalar(1.25); g.children.forEach((m, j) => { m.visible = j < 6 ? j < c : c > 5; }); });
  if (dy) GLU.forEach((g, i) => { const u = (A.t * .22 + i / 5) % 1, [x, y, z] = bP(.92 - u * .5, Math.sin(i * 2.4) * .75 * (1 - u * .4)); g.visible = true; g.position.set(x, y, z + .06); g.scale.setScalar(1.3 * Math.min(1, u * 5, (1 - u) * 5) + 1e-4); g.rotation.z = u * 2; });
  else if (S.h > 18) SUC.forEach((g, i) => { if (S.h >= 30) return; const u = (A.t * .13 + i / 6) % 1, L = ROOT.L[i % 3].c, sd = i % 2 ? .125 : -.125; let x, y, z = .3; if (u < .25) { const v = u / .25; x = -2 + v * (2 + sd); y = 1.55 - v * .3; z = .95 - v * .65; } else if (u < .7) { x = sd; y = 1.25 - (u - .25) / .45 * 1.3; } else { const p = L.getPoint((u - .7) / .3); x = p.x; y = p.y; z = .32; } g.visible = true; g.position.set(x, y, z); g.rotation.z = u < .25 ? 0 : u < .7 ? Math.PI / 2 : -.8; g.scale.setScalar(.85 * Math.min(1, u * 9, (1 - u) * 9) + 1e-4); });
  const sp = [[.3, 2.7, .5], [.95, -1.15, .7], [-1, .9, .6]]; SPK.forEach((s, i) => { const u = (A.t * .5 + i * .33) % 1; s.visible = true; s.position.set(...sp[i]); s.scale.setScalar(.35 + u * .5); s.material.opacity = (1 - u) * .8; });
  const td = (h, s = '') => `<td style="padding:4px 7px;${s}">${h}</td>`, rw = (t, v, col) => `<tr>${td(t, 'text-align:left')}${td(bar(v, 120, col), 'text-align:left;width:96px')}${td(`<b>${v}</b>`, 'text-align:right')}</tr>`;
  tag('tb', T ? { x: W.W / 2, y: W.H - (q ? 498 : 312) } : { x: W.W * .855, y: W.top + 14 }, 'name', `<table style="border-collapse:collapse;font-size:16px;font-weight:600"><tr>${td('포도당 수로 나타낸 양분(개)', 'color:#54655D;font-size:15px').replace('<td', '<td colspan="3"')}</tr>${rw('만든 포도당', f.made, HC[0])}${rw('잎 속 녹말', f.starch, HC[1])}${rw('호흡에 씀', f.resp, '#D9A21E')}${rw('몸을 만듦', f.grow, '#4E9E3C')}${rw('땅속에 저장', f.store, '#B98A55')}</table>`);
  if (!T) tag('lg', { x: W.W * .855, y: W.top + 236 }, 'name', `<div style="text-align:left;font-size:16px;line-height:1.7">${hexI(1, HC[0])}포도당<br>${hexI(4, HC[1])}${S.lq === 2 ? '녹말' : '?'}<br>${hexI(2, HC[2])}${S.mq === 0 ? '설탕' : '?'}</div>`);
  if (!q) tag('lf', at(-2.3, .72, .9), 'name', S.lq === 2 ? (dy ? '포도당 → 녹말' : S.h >= 30 ? '잎' : S.mq === 0 ? '녹말 → 설탕' : '녹말') : dy ? '잎 <small>광합성으로 포도당이 생겨요</small>' : '잎', 0); if (!q || q[0] === 'tq') { tag('x1', at(1.25, .62, .2), 'name', '<span style="color:#2F78C8">■</span> 물관', 0); tag('x2', at(1.25, .62, .2), 'name', `<span style="color:#E58F45">■</span> ${S.tq === 1 ? '체관' : '?'}`, 34); } if (!T || !q) tag('tu', at(.95, -1.7, .2), 'name', S.mq === 0 && S.h > 18 && S.h < 30 ? '감자 <small>도착한 설탕이 다시 녹말로 바뀌어요</small>' : '감자', 0); tag('tm', T ? { x: W.W / 2, y: W.top + 58 } : { x: at(-.5, 0).x, y: W.top + 8 }, 'pill', `${hT(S.h)} <small>${dy ? '낮' : S.h === 18 ? '해 질 무렵' : S.h >= 30 ? '아침' : '밤'}</small>`);
  V_.back = (c) => { if (q) return; const s = slG(); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 18; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); c.lineWidth = 9; c.strokeStyle = '#8CCBEF'; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(hX(18), s.y); c.stroke(); c.strokeStyle = '#33437A'; c.beginPath(); c.moveTo(hX(18), s.y); c.lineTo(s.x1, s.y); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; [6, 12, 18, 24, 30].forEach((h) => { const t = ['6시', '12시', '18시', '0시', '다음 날 6시'][h / 6 - 1]; c.font = FN(16, 700); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t, hX(h), s.y + 34); c.fillStyle = '#20312A'; c.fillText(t, hX(h), s.y + 34); }); const m = hP(); c.fillStyle = '#F2B138'; c.beginPath(); c.arc(m.x, m.y, 18, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); };
}
function sOrgan(V_, d, dt, idle) {
  const q = Q(), T = tall(), hd = (i) => d && d.n === 'p' + i, pt = PT(), hold = d && d.n[0] === 'p'; let mv = 0;
  PR.forEach((g, i) => { let to = S.pl[i] ? pt[i] : HM(i), s = S.pl[i] ? .8 : T ? .92 : 1.15, k = 9; if (hd(i)) { const p = lab.pick(d.x, d.y, 1.4); to = [p.x, p.y - .25, 1.4]; k = 40; } if (!g.in) { g.in = 1; g.position.set(...to); } mv += Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); g.position.set(damp(g.position.x, to[0], k, dt), damp(g.position.y, to[1], k, dt), damp(g.position.z, to[2], k, dt)); g.scale.setScalar(damp(g.scale.x, s, 9, dt)); g.y.visible = !S.pl[i] && !q && (idle || !!hd(i)); g.b.visible = !S.pl[i] && !hd(i); if (S.pl[i]) tag('p' + i, at(pt[i][0], pt[i][1] - .12, pt[i][2]), 'name', `${PN[i]}<br><small style="margin:0">${PF[i]}</small>`, 0); else if (!hd(i)) tag('p' + i, at(HM(i)[0], 0, HM(i)[2] + .6), 'name', PN[i], 0); }); if (mv > .02) { live = Math.max(live, .1); lab.R.shadowMap.needsUpdate = true; }
  if (!q) ONM.forEach((t, i) => tag('o' + i, i === 1 ? at(-1.05, 3.05, 0) : i === 0 ? at(-.55, 3.85, 0) : i === 2 ? at(-.5, 1.75, .3) : at(-.75, .85, .5), 'pill', `<span style="font-size:19px">${t}</span>`, -16));
  V_.back = (c) => { if (!hold) return; [...OG, [1, .9]].forEach((g) => { const p = at(g[0], g[1], .1); c.setLineDash([8, 7]); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, lab.u * .42, 0, 7); c.stroke(); c.setLineDash([]); }); };
}
function sWinter(V_, d, dt, idle) {
  const q = Q(), { T } = field(d, dt), R = A.win, F_ = flw() && !allF() && !window.__stage?.hush; if (R) { R.t += dt; live = Math.max(live, .05); A.dead = 1; const D = Math.min(WD, Math.max(0, R.t - .8)); A.use = D; if (D >= S.sd && S.sd < WD) { A.win = null; A.use = S.sd; S.tr++; sound.softLow(); A.fail = 1; hi(at(-.6, 1.2, 0), `겨울 ${S.sd}일째에 저장한 양분을 다 썼어요. 싹이 트지 못했어요`, 4600); talk(); push(); } else if (D >= WD) { A.fail = 0; A.sp = Math.min(1, A.sp + dt / 1.8); if (A.sp >= 1) { A.win = null; S.tr++; S.wn = 1; sound.chime(); hi(at(-.6, 1.6, 0), '봄이 왔어요! 저장한 양분으로 싹이 텄어요', 4200); talk(); push(); } } }
  const snow = !!R && A.use < WD; SNW.visible = snow; if (snow) { const o = SNW.o || (SNW.o = new THREE.Object3D()); SNW.p.forEach((p, i) => { o.position.set(p[0] + Math.sin(A.t + i) * .15, 5 - ((A.t * p[3] + p[1]) % 5.2), p[2]); o.updateMatrix(); SNW.I.setMatrixAt(i, o.matrix); }); SNW.I.instanceMatrix.needsUpdate = true; }
  SPK.forEach((s, i) => { const u = (A.t * .6 + i * .33) % 1; s.visible = !!R && i < 2 && A.use < S.sd; s.position.set(i ? -.75 : .95, -1.15, .7); s.scale.setScalar(.4 + u * .6); s.material.opacity = (1 - u) * .8; });
  const left = Math.max(0, S.sd - A.use) * SDAY; if (!F_) { tag('st', T ? { x: W.W / 2, y: W.H - (q ? 440 : 262) } : { x: W.W * .855, y: W.top + 30 }, 'name', `<div style="font-size:17px;line-height:1.7;text-align:left">여름에 저장한 양분 <b>${S.sd * SDAY}개</b> <small style="margin:0">하루 48개씩 ${S.sd}일</small><br>겨울에 쓴 양분 <b>${Math.round(Math.min(A.use, S.sd) * SDAY)}개</b> <small style="margin:0">하루 48개씩${S.tr ? ` ${WD}일이 지나면 봄` : ''}</small><br>남은 양분 <b>${Math.round(left)}개</b> ${bar(left, 384, '#B98A55')}</div>`); }
  tag('tu', at(.95, -1.7, .2), 'name', '감자', 0); tag('tm', T ? { x: W.W / 2, y: W.top + 58 } : { x: at(-.5, 0).x, y: W.top + 8 }, 'pill', R ? (A.use < WD ? `겨울 ${Math.floor(A.use) + 1}일째` : '봄') : A.sp >= 1 ? '봄' : A.dead ? '겨울' : '여름');
  if (F_ || (flw() && allF() && false)) FS.forEach((t, i) => { const b = fsG(i); tag('fs' + i, { x: b.x, y: b.y - b.h / 2 - 38 }, 'name', t, 0); });
  const h = d && d.n[0] === 'f' ? +d.n[1] : -1; V_.back = (c) => { if (q) return; if (F_) { FS.forEach((_, i) => { const b = fsG(i); if (S.fl[i]) card(W, c, b, FN_[FA[i]], true); else slot(c, b, h >= 0); if (i < 2) { c.fillStyle = '#fff'; c.font = FN(30, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('→', (b.x + fsG(i + 1).x) / 2, b.y); } }); FN_.forEach((t, i) => { if (i !== h && !S.fl[FA.indexOf(i)]) card(W, c, fcG(i), t); }); return; }
    const s = suG(); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 16; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); c.strokeStyle = '#8FA29A'; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; const tx = (t, x, y, f = 16) => { c.font = FN(f, 700); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t, x, y); c.fillStyle = '#20312A'; c.fillText(t, x, y); }; for (let i = 1; i <= 8; i++) { const p = sdP(i); c.fillStyle = '#54655D'; c.beginPath(); c.arc(p.x, p.y, 5, 0, 7); c.fill(); tx(i, p.x, p.y + 32); } tx('여름에 저장하는 날수(일)', (s.x0 + s.x1) / 2, s.y - 36); const m = sdP(); c.fillStyle = R ? '#A9B5AF' : '#F2B138'; c.beginPath(); c.arc(m.x, m.y, 18, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); btn(c, wiP(), R ? '겨울 지나는 중' : '겨울 보내기', 18, !!R); }; if (h >= 0) V_.front = (c) => card(W, c, { ...fcG(0), x: d.x, y: d.y }, FN_[h]);
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
/* 배경: 바깥(낮·밤·겨울), 실험실(②) */
const ROOM = lab.scene.children.filter((m) => m.isMesh), BG0 = lab.scene.background, SUNL = lab.scene.children.find((m) => m.isDirectionalLight), I0 = SUNL ? SUNL.intensity : 1, E0 = lab.scene.environmentIntensity; let bgk = '';
function backdrop() { const w = S.g === 'g3' ? (A.dead && A.sp < .3 ? 1 : 0) : S.g === 'g1' ? S.h : 0, k = S.g + w; if (bgk === k) return; bgk = k; ROOM.forEach((m) => { m.visible = S.g === 'g2'; }); let li = 1, bg = BG0;
  if (S.g === 'g1') { const u = S.h <= 17 ? clamp(.55 + (S.h - 6) * .2, 0, 1) : S.h === 18 ? .6 : S.h === 19 ? .2 : S.h >= 30 ? .5 : 0; bg = mix(0x1B2750, 0xAEDDF6, u); li = .34 + u * .66; } else if (S.g === 'g3') bg = new THREE.Color(w ? 0xCFDCE6 : 0xAEDDF6); const wh = S.g === 'g3' && w; GRS.color.set(wh ? 0xF2F6F8 : 0x7DB95F); HIL.forEach((m) => m.material.color.set(wh ? 0xE4ECF1 : 0x6DAE58)); lab.scene.background = bg; lab.scene.environmentIntensity = E0 * li; if (SUNL) SUNL.intensity = I0 * li; document.getElementById('stage').classList.toggle('night', li < .5); lab.touch(500); lab.R.shadowMap.needsUpdate = true; }
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  backdrop(); frame(); T1.visible = S.g !== 'g2'; T2.visible = S.g === 'g2'; SNW.visible = false; ({ g1: sDay, g2: sOrgan, g3: sWinter })[S.g](V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, hP, prP, ogP, sdP, wiP, fsG, fcG } };   // 자동 점검용
