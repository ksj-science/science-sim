// 별까지의 거리 — ① 두 눈으로 재는 시차 ② 연주 시차 ③ 거리와 연주 시차 ④ 가까운 별들 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  wy: { t: ['별이 지구 둘레를 돌아서', '지구가 하루에 한 바퀴 자전해서', '지구가 태양 둘레를 공전해서'], a: 2, w: ['별은 그 자리에 있었어요. 무엇을 옮기며 사진을 찍었나요?', '두 사진은 6개월 간격으로 찍었어요', ''] },
  pc: { t: ['지구에서 태양까지의 거리', '연주 시차가 1″인 별까지의 거리', '빛이 1년 동안 가는 거리'], a: 1, w: ['표에서 1 pc인 별의 연주 시차를 찾아봐요', '', '빛이 1년 동안 가는 거리는 1광년이라고 해요'] },
  ag: { t: ['바로 오늘 밤', '1년 전', '약 25년 전'], a: 2, w: ['별빛이 지구까지 오는 데 시간이 얼마나 걸렸나요?', '표에서 직녀성까지의 거리를 광년으로 읽어 봐요', ''] },
};
const fresh = () => ({ g: 'g1', cv: 0, d: 60, ey: [0, 0, 0, 0, 0, 0], pr: [0, 0], th: 215, ph: [0, 0], ov: 0, fd: 0, an: 0, wy: -1, rn: 0, pi: 0, ms: [0, 0, 0], rl: [0, 0], pc: -1, so: [0, 0, 0, 0], lt: 0, ag: -1 });
/* cv: 가린 눈(-1 왼쪽, 1 오른쪽), d: 눈과 공 사이(cm), ey: 거리마다 왼쪽·오른쪽 눈으로 본 기록, pr: 시차 정리 / th: 지구의 자리(도, 180 = 1월, 0 = 7월), ph: 찍은 사진, ov: 겹침, fd: 움직인 별 찾음, an: 연주 시차 찾음 / rn: 공전 중, pi: 별까지 거리 번호, ms: 잰 거리, rl: 정리 / so: 놓은 별, lt: 빛이 다 닿음 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, ok: 0, tr: 0, ex: 0, ly: -1, d: 0, z: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const LC = 0xE0703A, RC = 0x3A7FC4, full = (a) => a.every(Boolean), f1 = (v) => v.toFixed(1), upV = new V3(0, 1, 0), SKIN = fl(0xF0C8A4, { roughness: .6, clearcoat: .1 }), WH = fl(0xF4F6F4), DEG = Math.PI / 180;
const PCS = { pr: { N: ['공이 가까울수록', '공이 멀수록'], C: ['시차가 같다', '시차가 작다', '시차가 크다'], a: [2, 1], w: ['표에서 30 cm일 때의 시차를 찾아봐요', '표에서 60 cm일 때의 시차를 찾아봐요'] }, rl: { N: ['별이 가까울수록', '별이 멀수록'], C: ['연주 시차가 작다', '연주 시차가 크다', '연주 시차가 같다'], a: [1, 0], w: ['표에서 1 pc인 별의 연주 시차를 찾아봐요', '표에서 5 pc인 별의 연주 시차를 찾아봐요'] } };
const PCk = () => (S.g === 'g1' && full(S.ey) && !full(S.pr) ? 'pr' : S.g === 'g3' && full(S.ms) && !full(S.rl) ? 'rl' : ''), PC = () => { const k = PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => { if (kit.d && kit.d.n[0] !== 'c') return null; const k = S.g === 'g2' ? (S.an && S.wy !== 2 ? 'wy' : '') : S.g === 'g3' ? (full(S.rl) && S.pc !== 1 ? 'pc' : '') : S.g === 'g4' ? (S.lt && S.ag !== 2 ? 'ag' : '') : ''; return k ? [k, k] : null; }, done = { g1: () => full(S.pr), g2: () => S.wy === 2, g3: () => S.pc === 1, g4: () => S.ag === 2 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 260 : 290), y: W.H - (tall() ? 172 : 122), w: 230, h: 52 }), c2G = (i, n = PC()?.C.length || 2) => { const g = tall() ? 236 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - 26, h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));

/* ───────── ① 두 눈 ───────── 1칸 = 5 cm. 두 눈 사이 6 cm, 눈에서 번호판까지 120 cm, 번호 사이 3 cm → 정면(6번)에서 벗어난 칸 수 = 120 ÷ 거리 − 1 */
const DS = [60, 40, 30], T1 = GP(), EY = 2.7, OX = -11.5, BD = 24, KN = (d) => 120 / d - 1, dI = () => DS.indexOf(S.d), pxA = (d) => 2 * Math.atan(3 / d) / DEG; lab.add(T1);
{ const t = rbc(29, .3, 9.4, .14, WOOD); t.position.set(.2, -.16, 0); T1.add(sh(t)); const r = rbc(12.6, .1, .7, .04, fl(0x8D99A0)); r.position.set(OX + 9, .06, 0); T1.add(r); DS.forEach((d) => { const m = rbc(.08, .04, 1.1, .01, fl(0x37444C)); m.position.set(OX + d / 5, .13, 0); T1.add(m); }); }
{ const g = GP(), hd = mesh(new THREE.SphereGeometry(1.45, 48, 36), SKIN, -1.25, 0); hd.scale.set(.95, 1.12, .92); const hr = mesh(new THREE.SphereGeometry(1.56, 48, 32, 0, 6.3, 0, 1.75), fl(0x3A2C24, { roughness: .8, clearcoat: .1 }), -1.5, .12); hr.rotation.z = .5; hr.scale.set(.98, 1.12, .96); const ns = mesh(new THREE.SphereGeometry(.2, 20, 14), SKIN, .16, -.35); ns.scale.y = 1.4; g.add(hd, hr, ns); [-1, 1].forEach((s) => { const e = mesh(new THREE.SphereGeometry(.24, 24, 18), WH, -.02, 0, s * .6), p = mesh(new THREE.SphereGeometry(.12, 20, 14), fl(0x20312A), .15, 0, s * .6), r = mesh(new THREE.SphereGeometry(.3, 20, 14), SKIN, -1.3, -.1, s * 1.36); r.scale.set(1, 1.4, .5); g.add(e, p, r); }); const b = mesh(new THREE.SphereGeometry(2, 40, 24, 0, 6.3, 0, 1.571), fl(0x2F7D6B, { roughness: .8 }), -1.5, -EY); b.scale.set(.85, .62, 1.5); const nk = mesh(new THREE.CylinderGeometry(.55, .6, 1, 28), SKIN, -1.4, -1.5); g.add(b, nk); g.position.set(OX, EY, 0); T1.add(sh(g)); }
const NBT = tex(1520, 480, (c, w, h) => { c.fillStyle = '#FFFDF4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#9AA7A0'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); for (let i = 1; i <= 11; i++) { const x = w / 2 + (i - 6) * 120; c.fillStyle = i === 6 ? '#20312A' : '#4A5C54'; c.font = FN(92, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i, x, 110); c.fillRect(x - 3, 190, 6, 250); } });
{ const g = GP(), b = rbc(.3, 2.8, 7.9, .05, fl(0x6A7880)); g.add(b); const f = mesh(new THREE.PlaneGeometry(7.6, 2.4), MM(0xffffff, { map: NBT })); f.rotation.y = -Math.PI / 2; f.position.x = -.24; g.add(f); g.position.set(OX + BD + .17, EY + .45, 0); [-2.6, 2.6].forEach((z) => { const p = rbc(.24, EY, .24, .04, fl(0x6A7880)); p.position.set(0, -EY / 2 - .7, z); g.add(p); }); T1.add(sh(g)); }
const BL = GP(); { const b = mesh(new THREE.CylinderGeometry(.62, .72, .24, 36), fl(0x37444C), 0, .26), p = mesh(new THREE.CylinderGeometry(.045, .045, EY - .3, 12), steel, 0, EY / 2 + .1), k = mesh(new THREE.SphereGeometry(.17, 28, 20), fl(0xD9372C), 0, EY); BL.add(sh(b), sh(p), sh(k)); BL.y = ring(1, .045); BL.y.rotation.x = -Math.PI / 2; BL.y.position.y = .2; BL.add(BL.y); T1.add(BL); }
const CVR = GP(); { const m = fl(0x4B5A6B), d = mesh(new THREE.CylinderGeometry(.62, .62, .1, 40), m), h = rbc(.1, 1.7, .22, .04, m); d.rotation.z = Math.PI / 2; h.position.set(0, -1.35, 0); CVR.add(sh(d), sh(h)); CVR.y = ring(.8, .045); CVR.y.rotation.y = Math.PI / 2; CVR.add(CVR.y); T1.add(CVR); }
const SL1 = [LC, RC].map((c) => { const m = bar(.05, c); T1.add(m); return m; }), SLd = [LC, RC].map((c) => { const m = mesh(new THREE.SphereGeometry(.2, 20, 14), MM(c)); T1.add(m); return m; });
const g1w = (x, y, z) => { T1.updateMatrixWorld(); const v = T1.localToWorld(new V3(x, y, z)); return [v.x, v.y, v.z]; }, at1 = (x, y, z) => at(...g1w(x, y, z)), CH = [OX + 3.6, 1.1, 3.5], cvAt = () => (S.cv ? [OX + .55, EY, S.cv * .6] : CH);
const inv1 = (x, y, h) => { const p = pk(x, y, h), v = T1.worldToLocal(new V3(p[0], h, p[1])); return [v.x, v.z]; };
const EC = new THREE.PerspectiveCamera(20, 2, .35, 60), pip = () => (tall() ? { x: W.W - 316, y: W.top + 92, w: 300, h: 130 } : { x: W.W - 392, y: W.H - (PC() ? 340 : 216), w: 372, h: 160 });
lab.after = (R) => { if (S.g !== 'g1' || !S.cv) return; const p = pip(), e = g1w(OX + .1, EY, -S.cv * .6), t = g1w(OX + BD, EY + .35, 0); EC.aspect = p.w / p.h; EC.fov = 2 * Math.atan(3.9 / BD / EC.aspect) / DEG; EC.updateProjectionMatrix(); EC.position.set(...e); EC.lookAt(...t); const v = [CVR.visible, SL1[0].visible, SL1[1].visible, SLd[0].visible, SLd[1].visible, BL.y.visible]; [CVR, ...SL1, ...SLd, BL.y].forEach((m) => { m.visible = false; }); R.setScissorTest(true); R.setScissor(p.x, W.H - p.y - p.h, p.w, p.h); R.setViewport(p.x, W.H - p.y - p.h, p.w, p.h); R.render(lab.scene, EC); R.setScissorTest(false); R.setViewport(0, 0, W.W, W.H); [CVR, ...SL1, ...SLd, BL.y].forEach((m, i) => { m.visible = v[i]; }); };

/* ───────── ②③ 태양·지구·별 ───────── 지구의 공전 궤도 반지름 R, 먼 별이 있는 배경은 태양에서 D. 별의 자리 = D ÷ (1 + 1.15 × 연주 시차) → 배경에서 움직인 폭이 연주 시차에 비례함 */
const T2 = GP(), OR = 2.8, BZ = 14, PX = [1, .5, .2], PD = [1, 2, 5], dz = (p) => BZ / (1 + 1.15 * p), SPC = GP(), WY = 1.1; lab.add(SPC, T2);
const BGS = (() => { const r = rnd(12), L = []; let k = 0; while (L.length < 17 && k++ < 400) { const x = (r() - .5) * 12, y = (r() - .5) * 2.1; if (L.every((q) => Math.hypot(q[0] - x, (q[1] - y) * 1.3) > 1) && !(Math.abs(y) < .5 && [-3.22, 0, 3.22].some((v) => Math.abs(x - v) < .9))) L.push([x, y, .06 + r() * .07, r() < .3 ? '#FFD2A0' : r() < .5 ? '#BFD8FF' : '#FFFFFF']); } return L; })(), WW = 13.4, WHT = 2.9;
const star2 = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r * 2.4); g.addColorStop(0, col); g.addColorStop(.42, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.4, 0, 7); c.fill(); };
const SKY = (() => { const t = tex(1340, 290, (c, w, h) => { c.fillStyle = '#142445'; c.fillRect(0, 0, w, h); BGS.forEach(([x, y, r, o]) => star2(c, w / 2 + x * 100, h / 2 - y * 100, r * 90, o)); c.strokeStyle = '#5B77AE'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); }), m = mesh(new THREE.PlaneGeometry(WW, WHT), MM(0xffffff, { map: t, toneMapped: false })); m.position.set(0, 0, -BZ); T2.add(m); return m; })();
{ const r = rnd(5), P = []; for (let i = 0; i < 320; i++) P.push((r() - .5) * 80, -9 - r() * 6, (r() - .5) * 60 - 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); SPC.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xAFC4EE, size: .09, transparent: true, opacity: .55 }))); }
const HALO = tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), glow = (c, s) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: c, transparent: true, depthWrite: false })); h.scale.set(s, s, 1); return h; }, ball = (r, c, s = 4) => { const g = GP(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 36, 26), MM(c, { toneMapped: false })), glow(c, r * s)); return g; };
const SUN = ball(.62, 0xFFC640, 4.6), OB = mesh(new THREE.TorusGeometry(OR, .025, 8, 120), MM(0x7FA6E8)), EAR = GP(), STR = ball(.24, 0xFF8A5C, 6), APP = ball(.12, 0xFFFFFF, 6), LS = bar(.03, 0xFFE29A), GL = [0, 1].map(() => bar(.018, 0x9FB4DC, { transparent: true, opacity: .8 })), GS = [0, 1].map(() => { const g = ball(.1, 0xFFE29A, 5); T2.add(g); return g; }), SP2 = bar(.018, 0xFFC640, { transparent: true, opacity: .8 }), SPOT = [180, 0].map((t) => { const r = mesh(new THREE.TorusGeometry(.5, .025, 8, 40), MM(0xDCE6FF)); r.rotation.x = Math.PI / 2; r.position.set(OR * Math.cos(t * DEG), 0, 0); T2.add(r); return r; }); OB.rotation.x = Math.PI / 2; T2.add(SUN, OB, EAR, STR, APP, LS, SP2, ...GL);
{ const e = mesh(new THREE.SphereGeometry(.34, 40, 30), new THREE.MeshStandardMaterial({ map: tex(512, 256, (c, w, h) => { c.fillStyle = '#2F78C8'; c.fillRect(0, 0, w, h); const r = rnd(8); c.fillStyle = '#5DA65A'; for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(r() * w, h * (.2 + r() * .6), 20 + r() * 46, 14 + r() * 26, r() * 3, 0, 7); c.fill(); } c.fillStyle = '#F2F7FA'; c.fillRect(0, 0, w, 20); c.fillRect(0, h - 22, w, 22); c.globalAlpha = .55; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(r() * w, r() * h, 34, 7, .1, 0, 7); c.fill(); } }), roughness: .7, emissive: 0x18324F, emissiveIntensity: .6 })); EAR.add(e); EAR.s = e; EAR.y = ring(.62, .045); EAR.y.rotation.x = Math.PI / 2; EAR.add(EAR.y); STR.y = ring(.62, .045); STR.y.rotation.x = Math.PI / 2; STR.add(STR.y); }
const sector = (a0, a1, r, c, o) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, a0, a1, false); s.lineTo(0, 0); const m = mesh(new THREE.ShapeGeometry(s, 24), MM(c, { transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = Math.PI / 2; T2.add(m); return m; }, ALP = Math.atan(OR / dz(1)), SEC = [(() => { const s = new THREE.Shape(); s.absarc(0, 0, 3.5, Math.PI / 2 - ALP, Math.PI / 2 + ALP, false); s.absarc(0, 0, 3.24, Math.PI / 2 + ALP, Math.PI / 2 - ALP, true); const m = mesh(new THREE.ShapeGeometry(s, 32), MM(0xC7A6FF, { side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = Math.PI / 2; T2.add(m); return m; })(), sector(Math.PI / 2 - ALP, Math.PI / 2, 2.5, 0x5FD0A0, .85)];
const LEAD = [0xC7A6FF, 0x5FD0A0].map((c) => { const m = bar(.03, c); T2.add(m); return m; }), sgW = (i) => (i ? [2.5, 0, -dz(1) + 1.3] : [-2.9, 0, -dz(1) + 2.5]); const RAIL = GP(); T2.add(RAIL); { const m = bar(.02, 0x9FB4DC, { transparent: true, opacity: .6 }); seg(m, [0, 0, -dz(1)], [0, 0, -dz(.2)]); RAIL.add(m); PX.forEach((p) => { const r = mesh(new THREE.TorusGeometry(.42, .025, 8, 36), MM(0x9FB4DC)); r.rotation.x = Math.PI / 2; r.position.z = -dz(p); RAIL.add(r); }); }
const eaP = (t = S.th) => [OR * Math.cos(t * DEG), 0, -OR * Math.sin(t * DEG)], app = (t, p) => { const e = eaP(t), s = dz(p); return -e[0] * (BZ - s) / (s + e[2]); }, spot = (t = S.th) => { const q = ((t % 360) + 360) % 360; return Math.abs(q - 180) < .5 ? 0 : q < .5 || q > 359.5 ? 1 : -1; }, mon = (t = S.th) => (Math.round((((t - 180) % 360) + 360) % 360 / 30) % 12) + 1, p2 = () => (S.g === 'g3' ? PX[S.pi] : 1);

/* ───────── ④ 가까운 별 ───────── */
const K4 = [{ n: '시리우스', p: '0.38', d: 2.6, y: 8.6, c: 0xDDE9FF, r: .3 }, { n: '직녀성<small>(베가)</small>', p: '0.13', d: 7.7, y: 25, c: 0xBFD6FF, r: .34 }, { n: '프록시마 센타우리', p: '0.77', d: 1.3, y: 4.2, c: 0xFF7A50, r: .18 }, { n: '견우성<small>(알타이르)</small>', p: '0.19', d: 5.1, y: 17, c: 0xFFFFFF, r: .28 }], R4 = [2, 0, 3, 1], T4 = GP(); lab.add(T4);
const SUN4 = ball(.45, 0xFFC640, 4.6), S4 = K4.map((k) => { const g = ball(k.r, k.c, 5.6); g.y = ring(.72, .045); g.y.rotation.x = Math.PI / 2; g.add(g.y); T4.add(g); return g; }), AX = bar(.025, 0x9FB4DC), PL4 = K4.map(() => { const g = ball(.13, 0xFFF3B0, 6); T4.add(g); return g; }), H4 = R4.map(() => { const r = mesh(new THREE.TorusGeometry(.6, .03, 8, 44), MM(0xDCE6FF)); r.rotation.x = Math.PI / 2; T4.add(r); return r; }), TK = Array.from({ length: 8 }, () => { const m = bar(.02, 0x9FB4DC); T4.add(m); return m; }); T4.add(SUN4, AX);
const ax = (d) => (tall() ? [-2.8, 0, 6.6 - d * 1.95] : [-7.6 + d * 1.85, 0, -1.4]), ho = (i) => (tall() ? [.6, 0, 6.4 - i * 3.9] : [-5.2 + i * 3.7, 0, 2.6]), ho4 = (r) => ax(K4[R4[r]].d);
const DGN = ['①', '②', '③', '④'];

/* ───────── 자리 ───────── */
const cvP = () => { const c = cvAt(); return at1(c[0], c[1], c[2]); }, eyP = (s) => at1(OX + .5, EY, s * .6), blP = (d = S.d) => at1(OX + d / 5, .5, 0), erP = (t = S.th) => at(...eaP(t)), stP = (i = S.pi) => at(0, 0, -dz(PX[i])), sgP = (i) => at(...sgW(i)), s4P = (i) => at(...(S.so[i] ? ho4(R4.indexOf(i)) : ho(i))), h4P = (r) => at(...ho4(r)), topP = () => ({ x: W.W / 2, y: W.top + 96 });
const phB = (i) => { const T = tall(), one = S.ov; return T ? (one ? { x: W.W / 2, y: W.top + 126, w: 540, h: 118 } : { x: W.W / 2 + (i ? 188 : -188), y: W.top + 120, w: 350, h: 78 }) : one ? { x: W.W - 236, y: W.top + 112, w: 440, h: 96 } : { x: W.W - 206, y: W.top + 100 + i * 134, w: 380, h: 84 }; }, fdP = (i = 0) => { const b = phB(0); return { x: b.x + app(i ? 0 : 180, 1) / WW * b.w, y: b.y }; };
const BT = () => (Q() || PC() ? [] : S.g === 'g2' ? (!S.ov && spot() >= 0 && !S.ph[spot()] ? [['n0', '사진 찍기', 0]] : []) : S.g === 'g3' ? [['n1', S.rn ? '공전 멈추기' : '공전 시작', S.rn]] : S.g === 'g4' && full(S.so) ? [['n2', S.lt ? '빛 다시 보내기' : '빛 보내기', A.ly >= 0]] : []), bP = (n) => { const L = BT(), i = Math.max(0, L.findIndex((b) => b[0] === n)); return { x: row(i, L.length || 1, 220), y: W.H - (tall() ? 60 : 36), w: 200, h: 46 }; };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), F = (f, b, pi, tp = T ? 80 : 10, rr = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - rr, h: h - t - b - tp }, { snap, pitch: pi }), b0 = q ? (T ? 300 : 145) : p ? (T ? 260 : 210) : 0;
  if (S.g === 'g1') return F(T ? { x: 0, y: 1, z: -.2, w: 10.4, h: 22 } : { x: 0, y: 1.2, z: 0, w: 26.5, h: 12.4 }, b0 || (T ? 30 : 20), T ? .72 : .5, T ? 240 : 40);
  if (S.g === 'g4') return F(T ? { x: 0, y: 0, z: -.6, w: 10.6, h: 15 } : { x: 0, y: 0, z: .5, w: 17.4, h: 6.6 }, b0 || (T ? 150 : 80), T ? .9 : .62, T ? 270 : 120);
  F({ x: 0, y: .1, z: -5.4, w: 14.6, h: 12.6 }, b0 || (T ? 100 : 74), .62, T ? (S.g === 'g3' ? 290 : 210) : 10, T ? 0 : 330);
}
W.onSize = () => { lab.y0 = S.g === 'g1' && !tall() ? -.42 : 0; lab.yaw = lab.y0; frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), cvH = (s) => H(cvP, () => eyP(s), `눈가리개를 끌어 ${s < 0 ? '왼쪽' : '오른쪽'} 눈을 가려요`), wtH = () => look(() => { const p = pip(); return { x: p.x + p.w / 2, y: p.y + p.h / 2 }; }, '공이 몇 번에 겹쳐 보이나요?'), eyH = (i) => { const d = DS[i >> 1], s = i % 2 ? -1 : 1; return S.d !== d ? H(blP, () => blP(d), `공을 ${d} cm 눈금으로 끌어요`) : S.cv !== s ? cvH(s) : wtH(); }, erH = (t) => H(erP, () => erP(t), `지구를 ${t ? '1월' : '7월'} 자리로 끌어요`);
const MISSIONS = [
  { id: 'cov', tab: 'g1', label: '한쪽눈', text: '눈가리개를 끌어 한쪽 눈을 가리고, 공이 몇 번에 겹쳐 보이는지 살펴보세요', ok: () => S.ey.some(Boolean), hint: () => (S.cv ? wtH() : cvH(-1)) },
  { id: 'both', tab: 'g1', label: '다른눈', text: '이번에는 다른 쪽 눈을 가려 보세요. 공이 보이는 자리가 달라지나요?', ok: () => [0, 2, 4].some((i) => S.ey[i] && S.ey[i + 1]), hint: () => { const i = dI() * 2; return eyH(S.ey[i] ? i + 1 : i); } },
  { id: 'dist', tab: 'g1', label: '세거리', text: '공을 눈 가까이 끌어 옮기며 60, 40, 30 cm에서 두 눈으로 모두 살펴보세요', ok: () => full(S.ey), hint: () => { const i = dI() * 2; return eyH(!S.ey[i] ? i : !S.ey[i + 1] ? i + 1 : Math.max(0, S.ey.indexOf(0))); } },
  { id: 'par', tab: 'g1', label: '시차', text: '보는 위치에 따라 달라지는 방향의 차이가 시차예요. 거리에 따라 시차는 어떻게 되나요?', ok: () => full(S.pr), hint: () => look(tbP, '표의 시차를 견주어 봐요') },
  { id: 'ph1', tab: 'g2', label: '첫사진', text: '지구를 끌어 1월이나 7월 자리에 놓고 주황색 별이 있는 쪽 하늘의 사진을 찍어 보세요', ok: () => S.ph.some(Boolean), hint: () => (spot() >= 0 ? btH('n0', '눌러서 사진을 찍어요') : erH(180)) },
  { id: 'ph2', tab: 'g2', label: '6개월뒤', text: '6개월 뒤의 지구에서 사진을 한 장 더 찍어 보세요', ok: () => full(S.ph), hint: () => (spot() === (S.ph[0] ? 1 : 0) ? btH('n0', '눌러서 사진을 찍어요') : erH(S.ph[0] ? 0 : 180)) },
  { id: 'over', tab: 'g2', label: '겹치기', text: '한 사진을 끌어 다른 사진 위에 겹쳐 보세요', ok: () => !!S.ov, hint: () => H(() => phB(1), () => phB(0), '사진을 끌어 겹쳐요') },
  { id: 'find', tab: 'g2', label: '별찾기', text: '겹친 사진에서 자리가 달라진 별을 찾아 눌러 보세요', ok: () => !!S.fd, hint: () => look(() => phB(0), '한 별만 두 곳에 찍혔어요') },
  { id: 'ann', tab: 'g2', label: '연주시차', text: '지구 공전 궤도의 양 끝에서 잰 시차의 절반이 연주 시차예요. 가와 나 가운데 연주 시차를 눌러 보세요', ok: () => !!S.an, hint: () => look(stP, '두 각의 크기를 견주어 봐요') },
  { id: 'why', tab: 'g2', label: '까닭', text: '연주 시차가 생기는 까닭은 무엇인가요?', ok: () => S.wy === 2, hint: () => look(erP, '사진을 찍을 때 무엇을 옮겼나요?') },
  { id: 'yr', tab: 'g3', label: '1년재기', text: '지구를 공전시켜 거리가 1 pc(파섹)인 별의 연주 시차를 재어 보세요', ok: () => !!S.ms[0], hint: () => (S.pi ? H(stP, () => stP(0), '별을 1 pc 자리로 끌어요') : S.rn ? look(() => at(0, 0, -BZ), '별이 배경에서 움직이는 폭을 봐요') : btH('n1', '눌러서 공전시켜요')) },
  { id: 'far', tab: 'g3', label: '먼별', text: '별을 2 pc, 5 pc 자리로 끌어 옮기며 연주 시차를 재어 보세요', ok: () => full(S.ms), hint: () => { const i = Math.max(0, S.ms.indexOf(0)); return S.ms[S.pi] ? H(stP, () => stP(i), `별을 ${PD[i]} pc 자리로 끌어요`) : S.rn ? look(() => at(0, 0, -BZ), '별이 배경에서 움직이는 폭을 봐요') : btH('n1', '눌러서 공전시켜요'); } },
  { id: 'rel', tab: 'g3', label: '관계', text: '별까지의 거리와 연주 시차는 어떤 관계가 있나요? 카드를 놓아 보세요', ok: () => full(S.rl), hint: () => look(tbB, '표의 연주 시차를 견주어 봐요') },
  { id: 'pc', tab: 'g3', label: '1파섹', text: '별까지의 거리를 나타내는 1 pc(파섹)은 어떤 거리인가요?', ok: () => S.pc === 1, hint: () => look(tbB, '표에서 거리와 연주 시차를 함께 읽어 봐요') },
  { id: 'order', tab: 'g4', label: '별놓기', text: '연주 시차를 견주어, 네 별을 태양에서 가까운 순서대로 끌어 놓아 보세요', ok: () => full(S.so), hint: () => { const r = R4.findIndex((i) => !S.so[i]); return H(() => s4P(Math.max(0, S.so.indexOf(0))), () => h4P(Math.max(0, r)), '연주 시차가 큰 별은 가까울까요, 멀까요?'); } },
  { id: 'light', tab: 'g4', label: '빛보내기', text: '네 별에서 동시에 빛을 보내, 태양계까지 오는 데 걸리는 시간을 견주어 보세요', ok: () => !!S.lt, hint: () => (A.ly >= 0 ? look(() => at(...ax(0)), '빛이 닿을 때까지 지켜봐요') : btH('n2', '눌러서 빛을 보내요')) },
  { id: 'ago', tab: 'g4', label: '별빛', text: '오늘 밤 우리가 보는 직녀성의 빛은 언제 별을 떠났나요?', ok: () => S.ag === 2, hint: () => look(tbP, '표에서 직녀성의 줄을 읽어 봐요') },
];
const tbB = () => ({ x: tbP().x, y: tbP().y + 100 }); const GROUPS = [{ id: 'g1', tab: '1 두 눈과 시차', name: '두 눈으로 시차 재기' }, { id: 'g2', tab: '2 연주 시차', name: '지구에서 연주 시차 재기' }, { id: 'g3', tab: '3 거리와 연주 시차', name: '거리와 연주 시차의 관계' }, { id: 'g4', tab: '4 가까운 별들', name: '가까운 별까지의 거리' }];
const shell = new StageShell({
  unit: '22-2-8-1-01', title: '별까지의 거리', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ eyes: S.ey.filter(Boolean).length + '/6', photos: S.ph.filter(Boolean).length + '/2', parallax: S.ms.map((v, i) => (v ? PX[i] : '-')).join('/'), stars: S.so.filter(Boolean).length + '/4' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc, rn: 0 }; enter(); },
});
shell.onLock = () => { kit.end_(true); };
function push() {
  if (!shell.locked) window.SimBridge.setState({ tab: String(G.indexOf(S.g) + 1), coveredEye: S.cv < 0 ? 'left' : S.cv > 0 ? 'right' : 'none', ballCm: S.d, eyesSeen: S.ey.filter(Boolean).length, earthMonth: mon(), photos: S.ph.filter(Boolean).length, overlaid: !!S.ov, orbiting: !!S.rn, starPc: PD[S.pi], measured: S.ms.filter(Boolean).length, starsPlaced: S.so.filter(Boolean).length, lightArrived: !!S.lt });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); if (g !== S.g) S.rn = 0; S.g = g; enter(); }
function enter() { document.body.classList.toggle('night', S.g !== 'g1'); W.size(); A = fr(); T1.rotation.y = tall() ? Math.PI / 2 : 0; [BL, CVR, STR, ...S4].forEach((g) => { g.p = null; }); lab.y0 = S.g === 'g1' && !tall() ? -.42 : 0; lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['보는 위치가 달라지면 물체가 보이는 방향도 달라져요. 물체가 가까울수록 <b>시차</b>가 커요', 'g2'], g2: ['지구가 공전하기 때문에 가까운 별은 먼 별을 배경으로 자리가 달라져 보여요. 6개월 간격으로 잰 시차의 절반이 <b>연주 시차</b>예요', 'g3'], g3: ['가까운 별일수록 <b>연주 시차</b>가 커요. 아주 먼 별은 연주 시차가 너무 작아서 이 방법으로 거리를 재기 어려워요', 'g4'], g4: ['연주 시차를 재면 별까지의 거리를 알 수 있어요. 별은 아주 멀어서 우리는 별의 <b>옛날 빛</b>을 보고 있어요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function bt(n) {
  if (n === 'n0') { const k = spot(); if (k < 0) return; S.ph[k] = 1; A.fl = 1; sound.click?.(); if (full(S.ph)) sound.chime(); else sound.ding(); } else if (n === 'n1') { S.rn = 1 - S.rn; if (S.rn) { A.tr = 0; A.ex = 0; } sound.tap(); } else if (n === 'n2') { A.ly = 0; A.ar = 0; sound.whoosh(); } live = 1;
}
function tapStar(x, y) { const b = phB(0), h = [0, 1].some((i) => Math.hypot(x - fdP(i).x, y - fdP(i).y) < 24), o = BGS.some(([a, c]) => Math.hypot(x - b.x - a / WW * b.w, y - b.y + c / WHT * b.h) < 20); if (h) { S.fd = 1; sound.chime(); shell.clearBubbles(); } else if (o) { wrong(); hi({ x: b.x, y: b.y + b.h / 2 + 90 }, '이 별은 두 사진에서 자리가 같아요', 2400); } else hi({ x: b.x, y: b.y + b.h / 2 + 90 }, '별을 눌러요', 1600); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  const b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b;
  if (S.g === 'g1') return best([nr('v0', cvP(), .9), nr('b0', blP(), 1, 2.4)]);
  if (S.g === 'g2') { if (full(S.ph) && !S.ov) { const q = o([1, 0].map((i) => bx('h' + i, phB(i)))); if (q) return q; } if (S.ov && !S.fd) { const q = bx('z0', phB(0)); return q && { n: 'z0', x, y }; } if (S.fd && !S.an) return best([0, 1].map((i) => nr('k' + i, sgP(i), .7))); return S.ov ? null : best([nr('e0', erP(), .8)]); }
  if (S.g === 'g3') return best([nr('t0', stP(), .9)]);
  return best(K4.map((_, i) => !S.so[i] && nr('a' + i, s4P(i), 1)));
}
function grab() { live = .3; }
function move(d) {
  live = .3; if (d.n === 'b0') { const c = inv1(d.x, d.y, .5)[0] - OX, v = clamp(c * 5, 27, 63), n = DS.reduce((p, q) => (Math.abs(q - v) < Math.abs(p - v) ? q : p)); A.dv = v; if (n !== S.d) { S.d = n; A.ok = 0; sound.tap(); } }
  else if (d.n === 'e0') { const p = pk(d.x, d.y, 0); let t = Math.atan2(-p[1], p[0]) / DEG; t = (t + 360) % 360; [0, 180, 360].forEach((s) => { if (Math.abs(t - s) < 8) t = s % 360; }); if (spot(t) >= 0 && spot() < 0) sound.tock(); S.th = t; }
  else if (d.n === 't0') { const z = clamp(-pk(d.x, d.y, 0)[1], dz(1), dz(.2)); A.zv = z; const i = PX.reduce((b, p, j) => (Math.abs(dz(p) - z) < Math.abs(dz(PX[b]) - z) ? j : b), 0); if (i !== S.pi) { S.pi = i; sound.tap(); } A.tr = 0; A.ex = 0; }
}
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''), nr = (p, r) => Math.hypot(d.x - p.x, d.y - p.y) < Math.max(34, lab.u * r); live = .6; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n === 'v0') { const s = [-1, 1].map((k) => [k, Math.hypot(d.x - eyP(k).x, d.y - eyP(k).y)]).sort((p, q) => p[1] - q[1])[0]; if (still && S.cv) { S.cv = -S.cv; sound.tap(); } else if (s[1] < Math.max(50, lab.u * 1.6)) { S.cv = s[0]; sound.tock(); } else if (still) hi({ x: d.x, y: d.y - 70 }, '한쪽 눈 앞으로 끌어요', 1800); else { S.cv = 0; } A.ok = 0; }
  else if (n === 'b0') { if (still) hi({ x: d.x, y: d.y - 120 }, '눈금을 따라 끌어요', 1800); A.ok = 0; }
  else if (n === 'e0') { if (still) hi({ x: d.x, y: d.y - 70 }, '궤도를 따라 끌어요', 1800); }
  else if (n === 't0') { if (still) hi({ x: d.x + 60, y: d.y - 60 }, '별을 앞뒤로 끌어요', 1800); }
  else if (n[0] === 'h') { const q = phB(1 - i); if (Math.abs(d.x - q.x) < q.w * .5 && Math.abs(d.y - q.y) < q.h * .8) { S.ov = 1; sound.chime(); } else hi({ x: q.x, y: q.y + q.h }, '다른 사진 위에 올려요', 1800); }
  else if (n === 'z0') tapStar(d.x, d.y);
  else if (n[0] === 'k') { if (i) { S.an = 1; sound.chime(); shell.clearBubbles(); } else { wrong(); hi(topP(), '이 각은 1월과 7월의 지구에서 잰 시차 전체예요', 3200); } }
  else if (n[0] === 'a') { const r = [0, 1, 2, 3].find((k) => !S.so[R4[k]] && nr(h4P(k), .95)); if (r === undefined) hi({ x: d.x, y: d.y - 70 }, still ? '별을 끌어 동그라미에 놓아요' : '비어 있는 동그라미에 놓아요', 1800); else if (R4[r] !== i) { wrong(); hi({ x: d.x, y: Math.max(W.top + 100, d.y - 80) }, '네 별의 연주 시차를 다시 견주어 봐요. 가까운 별일수록 어땠나요?', 3400); } else { S.so[i] = 1; shell.clearBubbles(); if (full(S.so)) sound.chime(); else sound.ding(); } }
  talk(); push();
}
function key() {
  const P = PC(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { const i = full(S.ey) ? -1 : S.ey.indexOf(0); if (i < 0) S.cv = -S.cv || -1; else { S.d = DS[i >> 1]; S.cv = i % 2 ? -1 : 1; } A.ok = 0; sound.tock(); }
  else if (S.g === 'g2') { if (!full(S.ph)) { const k = S.ph.indexOf(0); if (spot() !== k) { S.th = k ? 0 : 180; sound.tock(); } else bt('n0'); } else if (!S.ov) { S.ov = 1; sound.chime(); } else if (!S.fd) { S.fd = 1; sound.chime(); } else if (!S.an) { S.an = 1; sound.chime(); } }
  else if (S.g === 'g3') { if (!S.rn) bt('n1'); else if (S.ms[S.pi]) { const i = S.ms.indexOf(0); S.pi = i < 0 ? (S.pi + 1) % 3 : i; A.tr = 0; A.ex = 0; sound.tap(); } }
  else { const i = R4.find((k) => !S.so[k]); if (i !== undefined) { S.so[i] = 1; sound.ding(); } else bt('n2'); }
  live = .6; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
function go3(g, to, dt, k = 9) { if (!g.p) { g.p = 1; g.position.set(...to); } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]); if (mv > .02) live = Math.max(live, .1); g.position.set(...g.position.toArray().map((v, j) => damp(v, to[j], k, dt))); return mv; }
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const scl = (g, s, dt) => { g.sc = damp(g.sc ?? s, s, 9, dt); g.scale.setScalar(g.sc); }, tbP = () => (tall() ? (S.g === 'g1' ? { x: 200, y: W.top + 88 } : { x: W.W / 2, y: W.top + 88 }) : S.g === 'g1' ? { x: 206, y: W.top + 70 } : { x: W.W - 190, y: W.top + 74 });
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
function s1(V_, d, dt) {
  const T = tall(), q = Q(), P = PC(), fre = !P && !shell.locked, hv = d && d.n === 'v0', hb = d && d.n === 'b0', b = OX + (hb && A.dv ? A.dv : S.d) / 5; T1.rotation.y = T ? Math.PI / 2 : 0;
  const m1 = go3(BL, [b, 0, 0], dt, hb ? 40 : 12); let c = cvAt(); if (hv) { const e = lab.pick(d.x, d.y, g1w(OX + .5, 0, 0)[2]), v = T1.worldToLocal(new V3(e.x, e.y, e.z)); c = [OX + .9, clamp(v.y, .8, 5), v.z]; if (!T) { const k = inv1(d.x, d.y, EY); c = [Math.max(OX + .9, k[0]), EY, k[1]]; } } go3(CVR, c, dt, hv ? 40 : 12); CVR.rotation.z = damp(CVR.rotation.z, S.cv || hv ? 0 : 1.35, 10, dt); CVR.y.visible = fre && (!d || !!hv); BL.y.visible = fre && (!d || !!hb);
  if (!d && S.cv && m1 < .03) { A.ok += dt; if (A.ok > .7 && A.ok < 50) { A.ok = 99; const k = dI() * 2 + (S.cv > 0 ? 0 : 1); if (!S.ey[k]) { S.ey[k] = 1; const o = full(S.ey); if (o) sound.chime(); else sound.ding(); push(); talk(); } } else if (A.ok < 1) live = Math.max(live, .1); }
  const i0 = dI() * 2, both = S.ey[i0] && S.ey[i0 + 1] && !hb, bx_ = BL.position.x - OX; [-1, 1].forEach((s, j) => { const on = (S.cv === -s || both) && !hv; SL1[j].visible = SLd[j].visible = !!on; if (!on) return; const zz = -s * .6 * (BD / bx_ - 1); seg(SL1[j], [OX + .2, EY, s * .6], [OX + BD - .05, EY, zz]); SLd[j].position.set(OX + BD - .05, EY, zz); });
  const n = KN(S.d), num = S.cv < 0 ? 6 - n : 6 + n, p = pip(), b0 = V_.back; V_.back = (c) => { if (b0) b0(c); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.roundRect(p.x - 4, p.y - 4, p.w + 8, p.h + 8, 14); c.stroke(); if (!S.cv) { c.fillStyle = '#DDE6E2'; c.fillRect(p.x, p.y, p.w, p.h); } };
  nm('pp', { x: p.x + p.w / 2, y: p.y + p.h }, S.cv ? `<b style="color:${S.cv > 0 ? '#C4541E' : '#2B69A8'}">${S.cv > 0 ? '왼쪽' : '오른쪽'} 눈</b>으로 본 모습 ${S.ey[i0 + (S.cv > 0 ? 0 : 1)] ? ` · 공은 <b>${num}번</b>` : ' · 몇 번에 겹치나요?'}` : '한쪽 눈을 가리면 다른 눈으로 본 모습이 보여요', 12);
  tag('tb', tbP(), 'name', tb(thd(['공까지', '왼쪽 눈', '오른쪽 눈', '시차']) + DS.map((v, i) => { const k = KN(v), a = S.ey[i * 2], e = S.ey[i * 2 + 1]; return `<tr>${td(B_(v + ' cm'), S.d === v ? 'background:#E4F1EA' : '')}${td(a ? 6 + k + '번' : '', 'color:#C4541E')}${td(e ? 6 - k + '번' : '', 'color:#2B69A8')}${td(a && e ? B_(f1(pxA(v)) + '°') : '')}</tr>`; }).join(''), T ? 14 : 15));
  DS.forEach((v) => nm('d' + v, at1(OX + v / 5, 0, 1.4), v + ' cm', 0)); if (both) nm('an', at1(BL.position.x, EY + .3, 0), `시차 <b>${f1(pxA(S.d))}°</b>`, -34); if (!S.cv && !hv) nm('cv', at1(CH[0], 0, CH[2] + .5), '눈가리개', 4);
}
function photo(c, q, k, hot) {
  c.save(); c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, 10); c.fillStyle = '#142445'; c.globalAlpha = hot ? .82 : 1; c.fill(); c.globalAlpha = 1; c.clip(); const s = q.w / WW; BGS.forEach(([x, y, r, o]) => star2(c, q.x + x * s, q.y - y * q.h / WHT, r * 26 * (q.w / 440), o)); k.forEach((i) => { c.globalAlpha = k.length > 1 && !S.fd && (Math.floor(A.u / .8) + i) % 2 ? .25 : 1; star2(c, q.x + app(i ? 0 : 180, 1) * s, q.y, 2.9 * (q.w / 440), '#FF9468'); c.globalAlpha = 1; }); c.restore(); c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, 10); c.strokeStyle = hot !== undefined ? '#F2B138' : '#fff'; c.lineWidth = 4; c.stroke();
}
function s2(V_, d, dt) {
  const T = tall(), q = Q(), P = PC(), fre = !q && !P && !shell.locked, g3 = S.g === 'g3', p = p2(), he = d && d.n === 'e0', ht = d && d.n === 't0', hh = d && d.n[0] === 'h' ? +d.n[1] : -1;
  if (g3 && S.rn && !ht) { const o = S.th; S.th = (S.th + dt * 62) % 360; A.tr += dt * 62; run = .1; if (o < 180 && S.th >= 180) A.ex |= 1; if (S.th < o) A.ex |= 2; if (A.tr > 360 && A.ex === 3 && !S.ms[S.pi] && !shell.locked) { S.ms[S.pi] = 1; if (full(S.ms)) sound.chime(); else sound.ding(); push(); talk(); } }
  EAR.position.set(...eaP()); EAR.s.rotation.y = A.u * .8; run = .1; EAR.y.visible = fre && !g3 && !S.ov && (!d || !!he); RAIL.visible = g3; const z = ht && A.zv ? A.zv : dz(p); go3(STR, [0, 0, -z], dt, ht ? 40 : 12); STR.y.visible = fre && g3 && (!d || !!ht);
  const zs = -STR.position.z, e = eaP(), xa = -e[0] * (BZ - zs) / (zs + e[2]), an = S.fd && !g3; APP.position.set(xa, 0, -BZ + .12); LS.visible = APP.visible = !S.ov || g3; seg(LS, e, [xa, 0, -BZ + .1]); SPOT.forEach((r, i) => { r.visible = !g3; if (g3 || spot() !== i) nm('m' + i, at(i ? OR : -OR, 0, 0), i ? '7월' : '1월', T ? 20 : 26); });
  GL.forEach((m, i) => { const on = (g3 ? S.ms[S.pi] && !ht : S.ph[i]), t = i ? 0 : 180; m.visible = GS[i].visible = !!on; if (on) { const x = app(t, p); seg(m, eaP(t), [x, 0, -BZ + .08]); GS[i].position.set(x, 0, -BZ + .1); if (!g3) nm('g' + i, at(x, 0, -BZ), i ? '7월' : '1월', 12); } }); SP2.visible = !!an || (g3 && !!S.ms[S.pi] && !ht); if (SP2.visible) seg(SP2, [0, 0, 0], [0, 0, -BZ + .08]);
  SEC[0].visible = !!an; SEC[1].visible = !!an; SEC.forEach((m) => { m.position.set(0, .02, -dz(1)); }); SEC[1].position.y = .04; LEAD.forEach((m, i) => { m.visible = !!an; if (an) seg(m, i ? [.45, .05, -dz(1) + 1.7] : [-.95, .05, -dz(1) + 3.2], sgW(i)); });
  if (an) { if (!S.an) [0, 1].forEach((i) => tag('k' + i, sgP(i), 'pill', i ? '나' : '가', -14)); else { nm('k0', sgP(0), '<b style="color:#6A48A8">시차 2″</b>', -14); nm('k1', sgP(1), '<b style="color:#2F7D5D">연주 시차 1″</b>', -14); } }
  nm('sn', at(0, 0, 0), '태양', 26); if (!T || !Q()) nm('bg', at(-WW / 2 + 1.7, 1.45, -BZ), '아주 먼 별들', -30); if (!an) nm('st', at(g3 ? 1.75 : 1.5, 0, STR.position.z), g3 ? `별까지 <b>${PD[S.pi]} pc</b>` : '가까운 별', -14);
  if (g3) { PD.forEach((v, i) => { if (i !== S.pi) nm('r' + i, at(-1, 0, -dz(PX[i])), v + ' pc', -12); }); if (S.ms[S.pi] && !ht) nm('ps', at(app(180, p) / 2, 1.45, -BZ), `연주 시차 <b>${PX[S.pi]}″</b>`, -30); tag('tb', tbP(), 'name', tb(thd(['별까지의 거리', '6개월 시차', '연주 시차']) + PD.map((v, i) => `<tr>${td(B_(v + ' pc'), S.pi === i ? 'background:#E4F1EA' : '')}${td(S.ms[i] ? PX[i] * 2 + '″' : '')}${td(S.ms[i] ? B_(PX[i] + '″') : '')}</tr>`).join(''), T ? 15 : 16) + '<div style="font-size:14px;color:#54655D;padding-top:4px">1″(초)는 1도를 3600으로 나눈 각이에요<br>각도와 거리는 크게 과장해 그렸어요</div>'); }
  else { nm('mo', at(e[0], 0, e[2]), `지구 <b>${mon()}월</b>`, spot() >= 0 ? -44 : 22); const L = S.ov ? [[0, 1]] : [0, 1].filter((i) => S.ph[i]).map((i) => [i]), b0 = V_.back; V_.back = (c) => { if (b0) b0(c); L.forEach((k) => { if (hh === k[0]) return; photo(c, phB(k[0]), k, full(S.ph) && !S.ov ? false : undefined); }); if (S.fd) { const u = fdP(0), v = fdP(1), y = u.y; c.strokeStyle = '#7BE0B2'; c.lineWidth = 3; [u, v].forEach((o) => { c.beginPath(); c.arc(o.x, y, 13, 0, 7); c.stroke(); }); c.beginPath(); c.moveTo(Math.min(u.x, v.x) + 16, y); c.lineTo(Math.max(u.x, v.x) - 16, y); c.stroke(); } }; if (hh >= 0) V_.front = (c) => photo(c, { ...phB(hh), x: d.x, y: d.y }, [hh], true); L.forEach((k) => { if (hh !== k[0]) nm('f' + k[0], { x: phB(k[0]).x, y: phB(k[0]).y + phB(k[0]).h / 2 }, S.ov ? '1월과 7월 사진을 겹친 모습' : `${k[0] ? '7월' : '1월'}에 찍은 사진`, 8); }); }
  btns(V_);
}
function s4(V_, d, dt) {
  const T = tall(), q = Q(), fre = !q && !shell.locked; SUN4.position.set(...ax(0)); seg(AX, ax(0), ax(8.3)); TK.forEach((m, i) => { const a = ax(i + 1); seg(m, [a[0] - (T ? .18 : 0), 0, a[2] - (T ? 0 : .18)], [a[0] + (T ? .18 : 0), 0, a[2] + (T ? 0 : .18)]); }); const all = full(S.so);
  R4.forEach((i, r) => { H4[r].position.set(...ho4(r)); H4[r].visible = !S.so[i]; if (!S.so[i]) nm('h' + r, at(...ho4(r)), `<b>${r + 1}</b>`, -14); });
  K4.forEach((k, i) => { const h = d && d.n === 'a' + i, on = S.so[i]; let t = on ? ho4(R4.indexOf(i)) : ho(i); if (h) { const e = pk(d.x, d.y, 0); t = [e[0], .2, e[1]]; } go3(S4[i], t, dt, h ? 40 : 10); S4[i].y.visible = !on && fre && (!d || !!h); const up = on && !T && R4.indexOf(i) % 2; const lp = at(t[0] + (T && !on ? 2.9 : 0), 0, t[2]); if (T && on) lp.x -= 116; if (!h) nm('a' + i, lp, on ? `<b>${k.n}</b>${T ? ' ' : '<br>'}<b>${k.d} pc</b>` : `<b>${k.n}</b><br><small>연주 시차</small> ${k.p}″`, T ? (on ? -14 : -24) : up ? -78 : 34); });
  if (A.ly >= 0) { A.ly += dt * 3.6; run = .1; live = Math.max(live, .05); K4.forEach((k, i) => { const f = clamp(A.ly / k.y, 0, 1), on = f < 1; PL4[i].visible = on; const a = ax(k.d * (1 - f)); PL4[i].position.set(a[0], .12, a[2]); if (!on && !(A.ar & (1 << i))) { A.ar |= 1 << i; sound.ding(); } }); if (A.ly > 26) { A.ly = -1; if (!S.lt && !shell.locked) { S.lt = 1; sound.chime(); push(); talk(); } } } else PL4.forEach((m) => { m.visible = false; });
  nm('sn', at(...ax(0)), '태양계', T ? 26 : 34); if (A.ly >= 0) nm('yr', { x: W.W / 2, y: W.H - (T ? 130 : 110) }, `빛이 떠난 지 <b>${Math.min(25, Math.floor(A.ly))}년</b>`, 0);
  if (S.so.some(Boolean)) tag('tb', T ? tbP() : { x: W.W / 2, y: W.top + 66 }, 'name', tb(T ? thd(['별', '연주 시차', '거리']) + R4.filter((i) => S.so[i]).map((i) => `<tr>${td(B_(K4[i].n))}${td(K4[i].p + '″')}${td(`${K4[i].d} pc = 약 ${K4[i].y}광년`)}</tr>`).join('') : thd(['별', ...R4.map((i) => (S.so[i] ? B_(K4[i].n) : ''))]) + `<tr>${td('연주 시차')}${R4.map((i) => td(S.so[i] ? K4[i].p + '″' : '', 'min-width:120px')).join('')}</tr><tr>${td('거리')}${R4.map((i) => td(S.so[i] ? `${K4[i].d} pc = 약 ${K4[i].y}광년` : '')).join('')}</tr>`, T ? 14 : 15) + '<div style="font-size:14px;color:#54655D;padding-top:4px">1광년은 빛이 1년 동안 가는 거리예요</div>');
  btns(V_);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh), BGC = { g1: new THREE.Color(0xE9EFF0), g2: new THREE.Color(0x0E1A33), g3: new THREE.Color(0x0E1A33), g4: new THREE.Color(0x0E1A33) }; ROOM.forEach((m) => { m.visible = false; }); let bgk = '', mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt;
  if (bgk !== S.g) { bgk = S.g; lab.scene.background = BGC[S.g]; } const md = S.g + (Q() || '') + PCk(); if (md !== mdk) { mdk = md; live = 1; }
  frame(); T1.visible = S.g === 'g1'; T2.visible = S.g === 'g2' || S.g === 'g3'; T4.visible = S.g === 'g4'; SPC.visible = S.g !== 'g1'; ({ g1: s1, g2: s2, g3: s2, g4: s4 })[S.g](V_, d, dt);
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc, rn: 0 }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
lab.cam.far = 260; lab.cam.updateProjectionMatrix();
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, cvP, eyP, blP, erP, stP, sgP, s4P, h4P, phB, fdP, bP } };   // 자동 점검용
