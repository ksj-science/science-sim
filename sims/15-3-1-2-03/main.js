// 기체 반응 법칙 — ① 물 합성 장치 ② 부피 상자 ③ 부피와 분자의 수 ④ 남는 기체 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
/* 원자: 색·반지름(모양을 알아보기 위한 견줌 값) */
const EL = { H: { c: 0xE9EDF0, r: .3, t: '#33413B' }, O: { c: 0xDE4B3C, r: .42, t: '#fff' }, N: { c: 0x3F78D0, r: .43, t: '#fff' }, Cl: { c: 0x7DBE4E, r: .5, t: '#1E2B24' } };
/* 분자 모형: [원자, 오른쪽, 위, 앞] */
const MO = { O2: { n: '산소', f: 'O₂', c: 0xDE4B3C, a: [['O', -.31, 0, 0], ['O', .31, 0, 0]] }, H2: { n: '수소', f: 'H₂', c: 0x8FA0AA, a: [['H', -.22, 0, 0], ['H', .22, 0, 0]] }, N2: { n: '질소', f: 'N₂', c: 0x3F78D0, a: [['N', -.31, 0, 0], ['N', .31, 0, 0]] }, Cl2: { n: '염소', f: 'Cl₂', c: 0x6FAE42, a: [['Cl', -.36, 0, 0], ['Cl', .36, 0, 0]] },
  H2O: { n: '수증기', f: 'H₂O', c: 0x1F7A56, a: [['O', 0, .1, 0], ['H', -.4, -.2, .06], ['H', .4, -.2, .06]] }, HCl: { n: '염화 수소', f: 'HCl', c: 0x1F7A56, a: [['Cl', .14, 0, 0], ['H', -.48, 0, .05]] }, NH3: { n: '암모니아', f: 'NH₃', c: 0x1F7A56, a: [['N', 0, .08, 0], ['H', -.43, -.14, .1], ['H', .43, -.14, .1], ['H', 0, -.36, .2]] },
  N2H6: { a: [['N', -.3, .06, 0], ['N', .3, .06, 0], ['H', -.72, -.1, .1], ['H', -.45, -.4, .15], ['H', -.45, .46, 0], ['H', .72, -.1, .1], ['H', .45, -.4, .15], ['H', .45, .46, 0]] }, NH: { a: [['N', -.14, 0, 0], ['H', .42, 0, .05]] }, MIX: { a: [['N', -.31, .3, -.1], ['N', .31, .3, -.1], ['H', -.22, -.46, .1], ['H', .22, -.46, .1]] } };
/* 반응: 반응물질 둘과 계수, 생성물질과 계수. 3은 ④에서 쓰는 암모니아 */
const RX = [{ m: ['H2', 'O2', 'H2O'], k: [2, 1, 2] }, { m: ['H2', 'Cl2', 'HCl'], k: [1, 1, 2] }, { m: ['N2', 'H2', 'NH3'], k: [1, 3, 2] }, { m: ['N2', 'H2', 'NH3'], k: [1, 3, 2] }], CM = ['NH', 'NH3', 'MIX', 'N2H6'], fm = (v) => String(+v.toFixed(1));
const QZ = {
  gas: { t: ['수소 기체', '산소 기체', '생성된 수증기'], a: 1, w: ['관 속에 남은 분자 모형을 살펴봐요', '', '수증기는 식어서 물방울이 되었어요. 관 속의 분자 모형을 봐요'] },
  rt: { t: ['1 : 1', '1 : 2', '2 : 1'], a: 2, w: ['남은 기체가 없는 실험을 표에서 찾아봐요', '수소와 산소의 순서를 다시 봐요', ''] },
  sum: { t: ['반응에 따라 다르다', '늘 같다', '늘 작아진다'], a: 0, w: ['', '표에서 수증기가 생기는 반응을 봐요', '표에서 염화 수소가 생기는 반응을 봐요'] },
  sm: { t: ['분자가 클수록 적다', '분자가 클수록 많다', '기체의 종류와 관계없이 같다'], a: 2, w: ['질소가 든 상자와 수소가 든 상자를 견주어 봐요', '질소가 든 상자와 수소가 든 상자를 견주어 봐요', ''] },
  pr: { t: ['9 부피', '4 부피', '2 부피'], a: 1, w: ['질소와 수소가 그대로 더해지는 것이 아니에요', '', '수소 3 부피가 반응하면 암모니아가 몇 부피 생기나요? 수소는 6 부피예요'] },
};
const fresh = () => ({ g: 'g1', v: 6, o: 0, h: 0, vo: 1, dr: 0, rec: [], fs: [0, 0, 0], gas: -1, rt: -1, r: 0, bx: [[0, 0], [0, 0], [0, 0], [0, 0]], rd: [0, 0, 0, 0], ok: [0, 0, 0], sum: -1, am: [0, 0], sm: -1, lw: [0, 0], pr: -1, mk: 0 });
/* v: 주사기 부피, o·h: 관 속 산소·수소(mL), vo: 주입구 열림, dr: 물방울, rec: [수소, 산소, 남은 부피, 남은 기체], fs: 6 mL씩 넣음·점화함·모두 반응함 / r: 고른 반응, bx: 놓은 상자 수, rd: 반응시킴, ok: 남김없이 반응함 / am: 빈 상자를 채움 / mk: ④에서 확인함 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, pv: S.o + S.h, ex: 0, ij: 0, ik: 'o', r: S.rd.map((v) => v) }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), cnt = (a) => a.filter(Boolean).length;
const PCS = { lw: { N: ['기체의 부피비와 계수의 비는', '기체의 부피비와 질량비는'], C: ['항상 1 : 1이다', '서로 같다', '서로 다르다'], a: [1, 2], w: ['표에서 계수의 줄과 부피의 줄을 견주어 봐요', '표 아래에 있는 물의 부피비와 질량비를 견주어 봐요'] } };
const PCk = () => (S.g === 'g3' && S.sm === 2 && !full(S.lw) ? 'lw' : ''), PC = () => { const k = PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => { if (kit.d && kit.d.n[0] !== 'c') return null; const k = S.g === 'g1' ? (A.ex ? '' : S.fs[1] && S.gas !== 1 ? 'gas' : S.fs[2] && S.gas === 1 && S.rt !== 2 ? 'rt' : '') : S.g === 'g2' ? (full(S.ok) && S.sum !== 0 && A.r[S.r] > .98 ? 'sum' : '') : S.g === 'g3' ? (full(S.am) && S.sm !== 2 ? 'sm' : '') : S.g === 'g4' ? (S.pr !== 1 ? 'pr' : '') : ''; return k ? [k, k] : null; }, done = { g1: () => S.rt === 2, g2: () => S.sum === 0, g3: () => full(S.lw), g4: () => !!S.mk };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const row = (i, n, g) => W.W / 2 + (i - (n - 1) / 2) * g, b2G = (i) => ({ x: row(i, 2, tall() ? 260 : 290), y: W.H - (tall() ? 172 : 122), w: 230, h: 52 }), c2G = (i, n = PC()?.C.length || 3) => { const g = tall() ? 236 : 240; return { x: row(i, n, g), y: W.H - (tall() ? 74 : 42), w: g - 26, h: 54 }; };
const pk = (x, y, h = .3) => { lab.pick(x, y); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return [r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k]; };
const MM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), seg = (m, p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(upV, new V3(d[0] / l, d[1] / l, d[2] / l)); }, bar = (r, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), MM(c, o));

/* ───────── 원자 그리기: 원소마다 InstancedMesh(알갱이·글자) ───────── */
const MAXA = 220, INS = {}, TX = (e) => tex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.fillStyle = EL[e].t; x.font = FN(e.length > 1 ? 74 : 88, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70); }), AT = GP(); lab.add(AT);
Object.keys(EL).forEach((e) => { const g = new THREE.SphereGeometry(EL[e].r, 30, 22), q = new THREE.PlaneGeometry(EL[e].r * 1.1, EL[e].r * 1.1), I = (geo, m, s) => { const x = new THREE.InstancedMesh(geo, m, MAXA); x.frustumCulled = false; x.castShadow = !!s; x.count = 0; AT.add(x); return x; }; INS[e] = { s: I(g, new THREE.MeshPhysicalMaterial({ color: EL[e].c, roughness: .3, clearcoat: .7, clearcoatRoughness: .25 }), 1), h: I(g, new THREE.MeshPhysicalMaterial({ color: e === 'H' ? 0x9FB0BA : EL[e].c, roughness: .6, transparent: true, opacity: .38, depthWrite: false })), t: I(q, MM(0xffffff, { map: TX(e), transparent: true, depthWrite: false })), n: [0, 0, 0] }; INS[e].h.renderOrder = 1; INS[e].t.renderOrder = 3; });
const DM = new THREE.Object3D(), CD = new V3(); function a0() { Object.values(INS).forEach((o) => { o.n = [0, 0, 0]; }); lab.cam.getWorldDirection(CD); } function a1() { Object.values(INS).forEach((o) => [o.s, o.h, o.t].forEach((m, i) => { m.count = Math.min(MAXA, o.n[i]); m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; })); }
function atom(e, p, s = 1, gh = 0) { const o = INS[e], k = gh ? 1 : 0; if (s < .02 || o.n[k] >= MAXA) return; DM.position.set(...p); DM.quaternion.identity(); DM.scale.setScalar(s); DM.updateMatrix(); (gh ? o.h : o.s).setMatrixAt(o.n[k]++, DM.matrix); if (gh) return; const r = EL[e].r * s * 1.01; DM.position.set(p[0] - CD.x * r, p[1] - CD.y * r, p[2] - CD.z * r); DM.quaternion.copy(lab.cam.quaternion); DM.updateMatrix(); o.t.setMatrixAt(o.n[2]++, DM.matrix); }
const cy = .72, sy = .69, off = ([, x, u, f]) => [x, u * cy + f * sy, f * cy - u * sy], MW = (m) => Math.max(...MO[m].a.map(([e, x]) => Math.abs(x) + EL[e].r)), LIFT = (m) => Math.max(...MO[m].a.map((q) => EL[q[0]].r - off(q)[1])), mol = (m, p, s = 1, gh = 0) => MO[m].a.forEach((q) => { const o = off(q); atom(q[0], [p[0] + o[0] * s, p[1] + (LIFT(m) + o[1]) * s, p[2] + o[2] * s], s, gh); });

/* ───────── ① 물 합성 장치 ───────── */
const T1 = GP(), X0 = -7.4, KX = .4, TY = 3.15, TR = .85, VX = (v) => X0 + v * KX, MXV = 20; lab.add(T1); { const t = rbc(19.6, .3, 8.6, .14, WOOD); t.position.set(.4, -.15, .9); T1.add(sh(t)); const g = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, MXV * KX + .5, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xDDEFF4, transparent: true, opacity: .26, roughness: .08, depthWrite: false, side: 2 })); g.rotation.z = Math.PI / 2; g.position.set(X0 + (MXV * KX + .5) / 2, TY, 0); g.renderOrder = 6; T1.add(g); const hd = mesh(new THREE.CylinderGeometry(TR + .1, TR + .1, .5, 56), fl(0x59656B), X0 - .25, TY); hd.rotation.z = Math.PI / 2; T1.add(sh(hd)); const er = mesh(new THREE.TorusGeometry(TR + .03, .08, 14, 56), fl(0x59656B), X0 + MXV * KX + .5, TY); er.rotation.y = Math.PI / 2; T1.add(sh(er)); [-6.4, .2].forEach((x) => { const b = rbc(.6, 2.3, 1.5, .06, BLK); b.position.set(x, 1.14, 0); T1.add(sh(b)); const f = rbc(1.3, .18, 2.2, .06, BLK); f.position.set(x, .08, 0); T1.add(sh(f)); });
  for (let i = 0; i <= MXV; i++) { const m = bar(i % 5 ? .012 : .022, 0x33453D); const h = i % 5 ? .22 : .4; seg(m, [VX(i), TY - TR * .55 - h / 2, TR * .86], [VX(i), TY - TR * .55 + h / 2, TR * .9]); T1.add(m); } }
const PST = GP(); { const d = mesh(new THREE.CylinderGeometry(TR - .04, TR - .04, .3, 48), fl(0x26332D), .15, 0), r = mesh(new THREE.CylinderGeometry(.13, .13, 8.5, 20), steel, 4.5, 0), k = mesh(new THREE.CylinderGeometry(.55, .55, .22, 36), fl(0x59656B), 8.8, 0); [d, r, k].forEach((m) => { m.rotation.z = Math.PI / 2; PST.add(sh(m)); }); PST.position.y = TY; T1.add(PST); }
const PRT = GP(), COCK = rbc(.9, .18, .26, .06, fl(0x2F8F6B)); { const n = mesh(new THREE.CylinderGeometry(.17, .22, .9, 28), fl(0xE4EAEC), 0, .3), v = mesh(new THREE.CylinderGeometry(.26, .26, .5, 28), fl(0xE4EAEC), 0, .35, .1); v.rotation.x = Math.PI / 2; COCK.position.set(0, .35, .45); PRT.add(sh(n), sh(v), sh(COCK)); PRT.y = ring(.42, .05); PRT.y.rotation.x = Math.PI / 2; PRT.y.position.y = .8; PRT.y.material = MM(0x2F8F6B); PRT.add(PRT.y); PRT.position.set(X0 + .75, TY + TR, 0); T1.add(PRT); }
const IGN = GP(); { const b = rbc(1.5, .5, 1.1, .12, fl(0x2C3A44)); b.position.y = .25; const k = mesh(new THREE.CylinderGeometry(.3, .32, .28, 32), fl(0xD2402F), 0, .58); IGN.k = k; IGN.add(sh(b), sh(k)); IGN.y = ring(.46, .05); IGN.y.rotation.x = Math.PI / 2; IGN.y.position.y = .53; IGN.add(IGN.y); IGN.position.set(-7.1, 0, 3); T1.add(IGN); T1.add(sh(pipeG([[-7.6, .2, 2.5], [-8.6, .3, 1.4], [-8.7, 2.2, .4], [X0 - .45, TY - .3, 0]], .05, fl(0xB23327)))); const e = (z) => { const m = bar(.03, 0x8C989D); seg(m, [X0, TY - .25, z], [X0 + .55, TY - .1, z * .5]); T1.add(m); }; e(.22); e(-.22); }
const syr = (c) => { const g = GP(), b = mesh(new THREE.CylinderGeometry(.42, .42, 2.1, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xE6F2F5, transparent: true, opacity: .4, roughness: .1, depthWrite: false, side: 2 }), 0, 1.55), n = mesh(new THREE.CylinderGeometry(.12, .07, .5, 20), fl(c), 0, .25), t = mesh(new THREE.CylinderGeometry(.42, .16, .18, 36), fl(c), 0, .52), p = GP(), d = mesh(new THREE.CylinderGeometry(.38, .38, .14, 32), BLK), r = mesh(new THREE.CylinderGeometry(.09, .09, 2.1, 16), fl(0xF4F6F5), 0, 1.05), h = mesh(new THREE.CylinderGeometry(.4, .4, .1, 32), fl(0xF4F6F5), 0, 2.1), f = mesh(new THREE.CylinderGeometry(.6, .6, .08, 36), fl(0xE4EAEC), 0, 2.6), gs = mesh(new THREE.CylinderGeometry(.36, .36, 1, 32), MM(c, { transparent: true, opacity: .22, depthWrite: false })); p.add(sh(d), sh(r), sh(h)); g.add(sh(n), sh(t), gs, b, p, sh(f)); b.renderOrder = 4; g.p = p; g.s = gs; g.y = ring(.72, .05); g.y.rotation.x = Math.PI / 2; g.y.position.y = 1.5; g.add(g.y); T1.add(g); return g; }, SYR = { o: syr(0xDE4B3C), h: syr(0x8FA0AA) }, syX = { o: [3.2, .1, 2.6], h: [6.2, .1, 2.6] };
Object.values(syX).forEach((p) => { const b = mesh(new THREE.CylinderGeometry(.62, .72, .34, 40), fl(0xC9D5CF), p[0], .1, p[2]); T1.add(sh(b)); });
const FOG = mesh(new THREE.CylinderGeometry(TR - .06, TR - .06, 1, 40), MM(0xffffff, { transparent: true, opacity: 0, depthWrite: false })), FLS = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(.3, 'rgba(255,190,90,.8)'); g.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); FOG.rotation.z = Math.PI / 2; FOG.renderOrder = 5; FLS.renderOrder = 8; T1.add(FOG, FLS);
const DRP = Array.from({ length: 12 }, (_, i) => { const q = rnd(i + 5), m = mesh(new THREE.SphereGeometry(.1 + q() * .05, 18, 12), new THREE.MeshPhysicalMaterial({ color: 0x6FB9E6, roughness: .1, clearcoat: 1, transparent: true, opacity: .9 })); const t = (q() - .5) * 1.5; m.position.set(VX(.6 + i * .8), TY - Math.cos(t) * (TR - .08), Math.sin(t) * (TR - .08)); m.scale.set(1.2, .7, 1); T1.add(m); return m; });
const MP = Array.from({ length: 44 }, (_, i) => { const q = rnd(i * 3 + 11); return [q(), q(), q(), q()]; });

/* ───────── ②~④ 부피 상자 ───────── */
const T2 = GP(), BS = 1.02, BP = 1.14, TX_ = 4.55, TW = 7.5; lab.add(T2); { const t = rbc(19, .3, 10.4, .14, WOOD); t.position.set(0, -.26, .6); T2.add(sh(t)); [-1, 1].forEach((s) => { const b = rbc(TW, .16, 5, .1, fl(s < 0 ? 0xDCE8F6 : 0xF7E6D6)); b.position.set(s * TX_, -.08, -1.5); const r = rbc(TW + .24, .12, 5.24, .06, fl(s < 0 ? 0x5E8CC4 : 0xD08B54)); r.position.set(s * TX_, -.14, -1.5); T2.add(sh(b), sh(r)); }); const p = new THREE.Shape(); [[-.5, -.18], [.05, -.18], [.05, -.45], [.55, 0], [.05, .45], [.05, .18], [-.5, .18]].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: .14, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), fl(0x33453D)); m.rotation.x = -Math.PI / 2; m.position.set(0, -.02, -1.5); T2.add(sh(m)); }
const BG_ = new THREE.BoxGeometry(1, 1, 1), EG_ = new THREE.EdgesGeometry(BG_), CUB = Array.from({ length: 52 }, () => { const g = GP(), m = new THREE.Mesh(BG_, new THREE.MeshPhysicalMaterial({ transparent: true, opacity: .2, roughness: .1, depthWrite: false })), l = new THREE.LineSegments(EG_, new THREE.LineBasicMaterial({ color: 0x33453D })); m.renderOrder = 4; l.renderOrder = 5; g.m = m; g.l = l; g.add(m, l); T2.add(g); return g; }); let cb = 0;
/* 상자 하나 그리기: p는 바닥 가운데 */
function cube(p, m, s = 1, gh = 0) { if (s < .03 || cb >= CUB.length) return; const c = CUB[cb++], z = BS * s, col = m ? MO[m]?.c || 0x1F7A56 : 0x54655D; c.visible = true; c.position.set(p[0], p[1] + z / 2, p[2]); c.scale.setScalar(z); c.m.material.color.setHex(col); c.m.material.opacity = gh ? .05 : .17; c.l.material.color.setHex(col); c.l.material.transparent = true; c.l.material.opacity = gh ? .35 : 1; if (m && !gh) mol(m, [p[0], p[1] + .2 * s, p[2]], .6 * s); }
const SPX = (k) => [-5.9 + k * 2.7, .05, 3.2], SPR = [0, 1].map(() => { const r = ring(.86, .05); r.rotation.x = Math.PI / 2; T2.add(r); return r; });
const cr = () => (S.g === 'g4' ? 3 : S.r), bL = (k, i) => [-TX_ - TW / 2 + .85 + i * BP, .02, k ? .1 : -2.35], bR = (i) => [TX_ - TW / 2 + .85 + (i % 6) * BP, .02, i > 5 ? -1.45 : -2.6], bX = (i, n) => [TX_ - TW / 2 + .85 + i * Math.min(BP, 6 / Math.max(1, n - 1)), .02, .35];
const nR = (r = cr()) => Math.min(Math.floor(S.bx[r][0] / RX[r].k[0]), Math.floor(S.bx[r][1] / RX[r].k[1])), lf = (r = cr()) => [0, 1].map((k) => S.bx[r][k] - nR(r) * RX[r].k[k]);
/* ③ 자리 */
const L3 = (i) => [[-7, .02, -1.5], [-4.9, .02, -1.5], [-3.55, .02, -1.5], [-2.2, .02, -1.5]][i], R3 = (i) => [3.5 + i * 2.1, .02, -1.5], C3 = (i) => [(i - 1.5) * 3.4, .05, 3.2], PAD = [0, 1, 2, 3].map(() => { const g = GP(), d = mesh(new THREE.CylinderGeometry(1.1, 1.18, .2, 48), fl(0xC9D5CF), 0, -.02); g.y = ring(1.14, .05); g.y.rotation.x = Math.PI / 2; g.y.position.y = .1; g.add(sh(d), g.y); T2.add(g); return g; }); PAD.forEach((g, i) => g.position.set(...C3(i)));

/* ───────── 자리 ───────── */
const slG = () => ({ x: W.W / 2, y: W.H - (tall() ? 150 : 96), w: tall() ? 360 : 420 }), slP = (v = S.v) => ({ x: slG().x + ((v - 1) / 9 - .5) * slG().w, y: slG().y }), slOn = () => S.g === 'g1' && !Q() && !A.ex;
const P3 = (v, d = 0) => at(v[0], v[1] + d, v[2]), syP = (k) => P3(syX[k], 1.5), poP = () => at(PRT.position.x, TY + TR + .9, 0), igP = () => P3([-7.1, .5, 3]), spP = (k) => P3(SPX(k), .5), trP = (s) => at(s * TX_, .1, -1.5), bxP = (k, i) => P3(bL(k, i), .5), c3P = (i) => P3(C3(i), .5), r3P = (i) => P3(R3(i), .5), topP = () => ({ x: W.W / 2, y: W.top + (tall() ? 300 : 150) });
const BT = () => { if (Q() || PC() || A.ex) return []; if (S.g === 'g1') return [['n1', S.vo ? '주입구 닫기' : '주입구 열기'], ['n2', '점화하기'], ['n3', '장치 비우기']]; if (S.g === 'g3') return []; const r = cr(), l = [['n4', S.rd[r] ? '반응 전으로' : '반응시키기'], ['n5', '상자 비우기']]; if (S.g === 'g2') [0, 1, 2].forEach((i) => l.push(['n' + (i + 6), (S.ok[i] ? '✓ ' : '') + MO[RX[i].m[2]].n, S.r === i ? 1 : 0])); return l; };
const bP = (n) => { const L = BT(), T = tall(), i = Math.max(0, L.findIndex((b) => b[0] === n)), w = L.length > 3 ? (T ? 138 : 170) : 170; return { x: row(i, L.length || 1, w + 12), y: W.H - (T ? 54 : 34), w, h: 46 }; };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), b0 = q ? (T ? 300 : 145) : p ? (T ? 260 : 200) : 0, F = (f, b, pi, tp, rr = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - rr, h: h - t - b - tp }, { snap, pitch: pi });
  if (S.g === 'g1') return F({ x: .3, y: 2.2, z: 1, w: T ? 18.6 : 19.6, h: 6.6 }, b0 || (T ? 214 : 150), .3, T ? 230 : 70);
  F({ x: 0, y: .2, z: .5, w: T ? 18 : 19, h: T ? 9 : 7.6 }, b0 || (T ? 100 : 66), .74, T ? 336 : 76, T || S.g === 'g4' ? 0 : 220);
}
W.onSize = () => { lab.y0 = 0; lab.yaw = 0; frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), slH = (v, t) => H(() => slP(), () => slP(v), t), tbB = () => ({ x: tbP().x, y: tbP().y + 40 });
const inH = (k, v) => (S.v !== v ? slH(v, '좌우로 끌어 주사기에 담을 부피를 정해요') : !S.vo ? btH('n1', '눌러서 주입구를 열어요') : H(() => syP(k), poP, (k === 'o' ? '산소' : '수소') + ' 주사기를 주입구로 끌어요')), fiH = () => (S.vo ? btH('n1', '점화하기 전에 주입구를 닫아요') : btH('n2', '눌러서 점화해요')), emH = () => btH('n3', '눌러서 장치를 비우고 다시 해요');
const f1H = () => (![0, 6].includes(S.o) || ![0, 6].includes(S.h) ? emH() : !S.o ? inH('o', 6) : !S.h ? inH('h', 6) : fiH()), f2H = () => { const n = S.o * 2 - S.h; return !S.o && !S.h ? inH('o', 6) : !S.o || n < 0 || n % 1 ? emH() : n ? inH('h', Math.min(10, S.o === 3 ? 6 : n)) : fiH(); };
const boH = (tg) => { const r = cr(), b = S.bx[r], K = RX[r].k; if (S.rd[r]) return btH('n4', '눌러서 반응 전으로 되돌려요'); const k = tg ? 0 : Math.max(1, Math.ceil(b[0] / K[0]), Math.ceil(b[1] / K[1])), g = tg || K.map((v) => v * k); if (g.some((v, i) => v > 6 || b[i] > v)) return btH('n5', '눌러서 상자를 비워요'); const i = b.findIndex((v, j) => v < g[j]); return i < 0 ? btH('n4', '눌러서 반응시켜요') : H(() => spP(i), () => trP(-1), '상자를 반응 전 쟁반에 끌어 놓아요'); };
const bxM = (i, id, label, text) => ({ id, tab: 'g2', label, text, ok: () => !!S.ok[i], hint: () => (S.r !== i ? btH('n' + (i + 6), '눌러서 이 반응을 골라요') : boH()) });
const MISSIONS = [
  { id: 'fill', tab: 'g1', label: '기체넣기', text: '산소 기체 6 mL와 수소 기체 6 mL를 주사기로 장치에 넣어 보세요', ok: () => !!S.fs[0], hint: f1H },
  { id: 'fire', tab: 'g1', label: '점화', text: '주입구를 닫고 점화해 보세요. 남은 기체는 몇 mL인가요?', ok: () => !!S.fs[1], hint: f1H },
  { id: 'gas', tab: 'g1', label: '남은기체', text: '점화한 뒤 관 속에 남은 기체는 무엇일까요?', ok: () => S.gas === 1, hint: () => look(() => at(VX(1.5), TY, 0), '관 속에 남은 분자 모형을 살펴봐요') },
  { id: 'fire2', tab: 'g1', label: '모두반응', text: '수소 기체를 더 넣고 다시 점화해, 남는 기체가 없게 해 보세요', ok: () => !!S.fs[2], hint: f2H },
  { id: 'ratio', tab: 'g1', label: '부피비', text: '남김없이 반응하는 수소 기체와 산소 기체의 부피비(수소 : 산소)는 얼마인가요?', ok: () => S.rt === 2, hint: () => look(tbB, '남은 기체가 0 mL인 줄을 찾아봐요') },
  bxM(0, 'wa', '수증기', '상자 하나는 기체 1 부피예요. 수소와 산소를 쟁반에 놓고, 남김없이 반응시켜 수증기를 만들어 보세요'),
  bxM(1, 'hc', '염화수소', '이번에는 수소와 염소를 남김없이 반응시켜 염화 수소를 만들어 보세요'),
  bxM(2, 'am', '암모니아', '질소와 수소를 남김없이 반응시켜 암모니아를 만들어 보세요'),
  { id: 'sum', tab: 'g2', label: '부피의합', text: '반응 전과 후에 기체의 부피의 합은 어떠한가요?', ok: () => S.sum === 0, hint: () => look(tbB, '세 반응의 부피의 합을 견주어 봐요') },
  { id: 'nh3', tab: 'g3', label: '분자모형', text: '암모니아가 든 상자 2개에 알맞은 분자 모형을 하나씩 넣어 보세요', ok: () => full(S.am), hint: () => look(() => at(0, .5, 3.2), '질소 원자와 수소 원자의 수가 반응 전과 같아지도록 골라 봐요') },
  { id: 'same', tab: 'g3', label: '분자의수', text: '온도와 압력이 같을 때, 같은 부피 속에 든 분자의 수는 어떠한가요?', ok: () => S.sm === 2, hint: () => look(() => P3(L3(1), .5), '상자마다 분자가 몇 개씩 들어 있나요?') },
  { id: 'law', tab: 'g3', label: '정리', text: '기체의 부피비를 계수의 비, 질량비와 견주어 정리해 보세요', ok: () => full(S.lw), hint: () => look(tbB, '표의 값을 견주어 봐요') },
  { id: 'pred', tab: 'g4', label: '예상', text: '질소 3 부피와 수소 6 부피를 반응시키면 암모니아는 몇 부피 생길까요?', ok: () => S.pr === 1, hint: () => look(eqP, '반응식의 계수를 살펴봐요') },
  { id: 'made', tab: 'g4', label: '확인', text: '질소 3 부피와 수소 6 부피를 쟁반에 놓고 반응시켜 확인해 보세요', ok: () => !!S.mk, hint: () => boH([3, 6]) },
];
const GROUPS = [{ id: 'g1', tab: '1 물 합성 장치', name: '수소와 산소의 부피비' }, { id: 'g2', tab: '2 부피 상자', name: '여러 기체 반응의 부피비' }, { id: 'g3', tab: '3 분자의 수', name: '부피비와 분자의 수' }, { id: 'g4', tab: '4 남는 기체', name: '부피비로 예상하기' }];
const shell = new StageShell({
  unit: '15-3-1-2-03', title: '기체 반응 법칙', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ fires: S.rec.length, h2o2Ratio: S.rt === 2 ? '2:1' : '', reactions: cnt(S.ok) }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) { const r = cr(), l = S.rec[S.rec.length - 1]; window.SimBridge.setState({ tab: String(G.indexOf(S.g) + 1), syringe: S.v, valveOpen: !!S.vo, o2: S.o, h2: S.h, gasVolume: +fm(S.o + S.h), labLog: S.rec.map((v) => `H2 ${v[0]}/O2 ${v[1]}/left ${v[2]}`).join(', '), lastLeft: l ? l[2] : null, reaction: MO[RX[r].m[2]].n, boxA: S.bx[r][0], boxB: S.bx[r][1], boxProduct: S.rd[r] ? nR(r) * 2 : null, applied: full(S.am) }); }
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); A = fr(); lab.y0 = 0; lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['수소와 산소는 <b>2 : 1</b>의 부피비로 반응해요. 생긴 수증기는 식어서 물방울이 되었어요. 다른 기체의 반응에도 규칙이 있을까요?', 'g2'], g2: ['온도와 압력이 일정할 때, 반응하는 기체와 생성되는 기체의 부피 사이에 간단한 정수비가 성립해요. 이를 <b>기체 반응 법칙</b>이라고 해요', 'g3'], g3: ['같은 부피에는 같은 수의 분자가 있어서, 반응식의 <b>계수의 비 = 분자 수의 비 = 부피비</b>예요. 이제 결과를 예상해 볼까요?', 'g4'], g4: ['질소 2 부피와 수소 6 부피가 반응하고 질소 1 부피가 남았어요. 기체 반응 법칙은 프랑스의 과학자 <b>게이뤼삭</b>이 발견했어요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g4' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function inject(k) { if (!S.vo) { wrong(); hi(poP(), '주입구가 닫혀 있어요. 먼저 열어요', 2400); return; } if (S.o + S.h + S.v > MXV) { wrong(); hi(poP(), `장치에는 ${MXV} mL까지 넣을 수 있어요`, 2600); return; } S[k] += S.v; A.ij = .9; A.ik = k; sound.whoosh(); if (S.o === 6 && S.h === 6) S.fs[0] = 1; }
function fire() { if (S.vo) { wrong(); hi(poP(), '주입구를 닫고 점화해요', 2400); return; } if (!S.o || !S.h) { wrong(); hi(topP(), S.o || S.h ? '산소와 수소가 모두 있어야 반응해요' : '먼저 기체를 넣어요', 2600); return; } A.ex = .001; A.b = [S.h, S.o]; sound.thud?.(); sound.pop?.(); }
function burn() { const [h, o] = A.b, x = Math.min(o, h / 2), l = +(h - 2 * x + o - x).toFixed(2); S.h = +(h - 2 * x).toFixed(2); S.o = +(o - x).toFixed(2); S.dr = Math.min(12, S.dr + Math.ceil(x)); S.rec.push([h, o, l, S.o ? 'o' : S.h ? 'h' : '']); if (S.rec.length > 4) S.rec.shift(); if (h === 6 && o === 6) S.fs[1] = 1; if (!l) { S.fs[2] = 1; } A.ex = 0; sound.ding(); hi(at(VX(5), TY + 1.4, 0), l ? `기체가 ${fm(l)} mL 남았어요` : '기체가 남김없이 반응했어요', 3400); talk(); push(); }
function react() { const r = cr(), m = RX[r].m, l = lf(r), n = nR(r); if (S.rd[r]) { S.rd[r] = 0; A.r[r] = 0; sound.tock(); return; } if (!S.bx[r][0] || !S.bx[r][1]) { wrong(); hi(trP(-1), '두 기체를 모두 놓아야 반응해요', 2400); return; } if (!n) { wrong(); const k = l[0] < RX[r].k[0] ? 0 : 1; hi(trP(-1), `${MO[m[k]].n} 상자가 모자라서 반응하지 못해요`, 2800); return; } S.rd[r] = 1; A.r[r] = 0; A.rn = 1; sound.whoosh(); }
function made() { const r = cr(), l = lf(r), m = RX[r].m, k = l[0] ? 0 : 1; if (l[0] || l[1]) { sound.ding(); hi(trP(1), `${[0, 1].filter((i) => l[i]).map((i) => `${MO[m[i]].n} ${l[i]} 부피`).join('와 ')}가 남았어요`, 3600); } else { sound.chime(); if (r < 3) S.ok[r] = 1; } if (r === 3 && S.bx[3][0] === 3 && S.bx[3][1] === 6) S.mk = 1; talk(); push(); }
function bt(n) { const i = +n[1]; if (i === 1) { S.vo = S.vo ? 0 : 1; sound.tock(); } else if (i === 2) fire(); else if (i === 3) { S.o = S.h = 0; S.dr = 0; S.vo = 1; sound.whoosh(); } else if (i === 4) react(); else if (i === 5) { const r = cr(); S.bx[r] = [0, 0]; S.rd[r] = 0; A.r[r] = 0; sound.tock(); } else { S.r = i - 6; sound.tock(); } live = 1.4; }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  if (A.ex) return null; const b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b;
  if (S.g === 'g1') { const k = slP(); if (Math.hypot(x - k.x, y - k.y) < 34) return { n: 's0', x: k.x, y: k.y }; return best([nr('io', syP('o'), .75, 1.7), nr('ih', syP('h'), .75, 1.7), nr('b0', igP(), .8), nr('b1', at(PRT.position.x, TY + TR + .35, .3), .6)]); }
  if (S.g === 'g3') return full(S.am) ? null : best([0, 1, 2, 3].map((i) => nr('m' + i, c3P(i), 1.2)));
  const r = cr(), l = [nr('u0', spP(0), .95), nr('u1', spP(1), .95)]; if (!S.rd[r]) [0, 1].forEach((k) => { for (let i = 0; i < S.bx[r][k]; i++) l.push(nr('x' + k + i, bxP(k, i), .6)); }); return best(l);
}
function grab() { live = .3; }
function move(d) { live = .3; if (d.n === 's0') { const g = slG(), v = clamp(Math.round(((d.x - g.x) / g.w + .5) * 9) + 1, 1, 10); if (v !== S.v) { S.v = v; sound.tap(); } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1], nq = (p, rx, ry = rx) => Math.abs(d.x - p.x) < Math.max(56, lab.u * rx) && Math.abs(d.y - p.y) < Math.max(56, lab.u * ry); live = .8; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n === 'b0') { if (still) fire(); } else if (n === 'b1') { if (still) bt('n1'); }
  else if (n[0] === 'i') { const p = poP(); if (Math.abs(d.x - p.x) < 100 && d.y - p.y < 150 && d.y - p.y > -260) inject(n[1]); else hi({ x: d.x, y: d.y - 100 }, still ? '장치 위쪽의 주입구로 끌어요' : '주입구 위까지 끌어요', 2000); }
  else if (n[0] === 'u') { const r = cr(); if (nq(trP(-1), TW / 2, 2.6)) { if (S.bx[r][i] > 5) { wrong(); hi(trP(-1), '한 기체는 6 부피까지 놓을 수 있어요', 2200); } else { S.rd[r] = 0; A.r[r] = 0; S.bx[r][i]++; sound.tock(); } } else hi({ x: d.x, y: d.y - 80 }, '반응 전 쟁반까지 끌어요', 1800); }
  else if (n[0] === 'x') { const r = cr(); if (!nq(trP(-1), TW / 2, 2.4)) { S.bx[r][i]--; sound.tock(); } else if (still) hi({ x: d.x, y: d.y - 80 }, '쟁반 밖으로 끌면 뺄 수 있어요', 1800); }
  else if (n[0] === 'm') { const k = [0, 1].find((j) => nq(r3P(j), 1.1)); if (k === undefined) hi({ x: d.x, y: d.y - 90 }, '빈 상자 안까지 끌어요', 1800); else if (S.am[k]) hi(r3P(k), '이 상자는 이미 채웠어요', 1800); else if (CM[i] === 'NH3') { S.am[k] = 1; sound.ding(); if (full(S.am)) sound.chime(); } else { wrong(); hi(r3P(k), ['이대로 두 상자를 채우면 수소 원자가 모자라요', '', '질소와 수소가 결합하지 않았어요', '이대로 두 상자를 채우면 원자의 수가 반응 전보다 많아져요'][i], 3200); } }
  talk(); push();
}
function key() {
  if (A.ex) return; const P = PC(); if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { const f = S.o * 2 - S.h; if (S.o && S.h && (!S.fs[1] || f <= 0)) { if (S.vo) bt('n1'); else fire(); } else { S.vo = 1; if (S.o + S.h + 6 > MXV) bt('n3'); S.v = 6; inject(S.o ? 'h' : 'o'); } }
  else if (S.g === 'g3') { const k = S.am.indexOf(0); if (k >= 0) { S.am[k] = 1; sound.ding(); } }
  else { const r = cr(); if (r < 3 && S.ok[S.r] && S.ok.includes(0)) bt('n' + (S.ok.indexOf(0) + 6)); else if (S.rd[r]) react(); else { const g = r === 3 ? [3, 6] : RX[r].k, i = S.bx[r].findIndex((v, j) => v < g[j]); if (i < 0) react(); else { S.bx[r][i]++; sound.tock(); } } }
  live = 1.2; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const tbP = () => (tall() ? { x: W.W / 2, y: W.top + (S.g === 'g1' ? 140 : S.g === 'g4' ? 150 : 196) } : { x: W.W - (S.g === 'g1' ? 150 : 138), y: W.top + (S.g === 'g1' ? 88 : 150) }), HL = 'background:#E4F1EA', nt = (t) => `<div style="font-size:14px;color:#54655D;padding-top:5px;text-align:center;line-height:1.45">${t}</div>`, eqP = () => ({ x: tall() ? W.W / 2 : lab.px(0, 0, 0).x, y: W.top + (tall() ? 96 : 66) });
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; }, slid = (V_, a, b, col) => { if (!slOn()) return; const g = slG(), k = slP(); under(V_, (c) => { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = col ? (() => { const q = c.createLinearGradient(g.x - g.w / 2, 0, g.x + g.w / 2, 0); q.addColorStop(0, '#FFF2C8'); q.addColorStop(.25, '#E08A4A'); q.addColorStop(1, '#4C6FD0'); return q; })() : '#51648F'; c.beginPath(); c.moveTo(g.x - g.w / 2, g.y); c.lineTo(g.x + g.w / 2, g.y); c.stroke(); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(k.x, k.y, 17, 0, 7); c.fill(); c.stroke(); }); nm('sa', { x: g.x - g.w / 2 - 60, y: g.y }, a, -15); nm('sb', { x: g.x + g.w / 2 + 60, y: g.y }, b, -15); };
function s1(V_, d, dt) {
  const T = tall(), fre = !Q() && !shell.locked && !A.ex; let tv = S.o + S.h, sp = 7; if (A.ex) { run = .1; A.ex += dt; const [h, o] = A.b, x = Math.min(o, h / 2), l = h + o - 3 * x; tv = A.ex < .4 ? Math.min(MXV, h + o + 3) : l; sp = A.ex < .4 ? 16 : 4; if (A.ex > 2.3) burn(); }
  A.pv = damp(A.pv, tv, sp, dt); if (Math.abs(A.pv - tv) > .02) live = Math.max(live, .1); PST.position.x = VX(A.pv); if (A.ij > 0) { A.ij -= dt; live = Math.max(live, .1); }
  const ex = A.ex; FLS.visible = ex > 0 && ex < .5; if (FLS.visible) { FLS.position.set(VX(A.pv * .4), TY, 0); FLS.scale.set(10 * Math.sin(ex / .5 * Math.PI) + .1, 6 * Math.sin(ex / .5 * Math.PI) + .1, 1); } FOG.visible = ex > .3; if (FOG.visible) { FOG.material.opacity = .5 * Math.min(1, (ex - .3) * 4) * clamp((2.2 - ex) * 1.1, 0, 1); FOG.scale.y = Math.max(.05, A.pv * KX); FOG.position.set(VX(A.pv / 2), TY, 0); }
  const nd = S.dr + (ex > 1 ? Math.floor((ex - 1) * Math.min(A.b[1], A.b[0] / 2)) : 0); DRP.forEach((m, i) => { m.visible = i < nd; });
  const no = ex > .3 ? Math.max(0, A.b[1] - A.b[0] / 2) : S.o, nh = ex > .3 ? Math.max(0, A.b[0] - A.b[1] * 2) : S.h, ln = Math.max(.01, A.pv * KX - .5); a0(); let c = 0; const mm = (m, n) => { for (let i = 0; i < Math.round(n * 2) && c < MP.length; i++, c++) { const q = MP[c], u = A.u * .25, t = q[1] * 6.28 + u * (q[3] - .5) * 3, rr = .18 + q[2] * .34, w = Math.abs(((q[0] + u * (q[3] - .5) * .25) % 1 + 1) % 1 * 2 - 1); mol(m, [VX(0) + .3 + w * ln, TY - .14 + Math.sin(t) * rr, Math.cos(t) * rr], .36); } }; mm('O2', no); mm('H2', nh); if (no + nh > 0) run = .1; a1();
  COCK.rotation.z = damp(COCK.rotation.z, S.vo ? Math.PI / 2 : 0, 12, dt); COCK.material.color.setHex(S.vo ? 0x2F8F6B : 0xC2372B); PRT.y.visible = fre && !!d && d.n[0] === 'i'; IGN.y.visible = fre && !S.vo && !!S.o && !!S.h && !d; IGN.k.position.y = ex && ex < .3 ? .48 : .58;
  Object.entries(SYR).forEach(([k, g]) => { const dr = d && d.n === 'i' + k, ij = A.ij > 0 && A.ik === k, f = S.v / 10 * (ij ? A.ij / .9 : 1); if (ij) g.position.set(PRT.position.x, TY + TR + .75, 0); else if (dr) { const q = lab.pick(d.x, d.y, 1); g.position.set(q.x, Math.max(.1, q.y - 1.5), 1); } else g.position.set(...syX[k]); g.y.visible = fre && (!d || dr) && !ij; g.p.position.y = .68 + f * 1.8; g.s.scale.y = Math.max(.01, f * 1.8); g.s.position.y = .62 + f * .9; });
  nm('so', at(syX.o[0], .1, 3.3), `산소 기체 <b>${S.v} mL</b>`, 14); nm('sh', at(syX.h[0], .1, 3.3), `수소 기체 <b>${S.v} mL</b>`, 14); for (let i = 0; i <= MXV; i += 5) nm('k' + i, at(VX(i), TY - TR, .7), String(i), 10); nm('pv', at(VX(A.pv) + 2.2, TY + TR, 0), ex ? '움직이는 중' : `기체의 부피 <b>${fm(S.o + S.h)} mL</b>`, -22); if (!ex && !Q()) nm('vo', at(PRT.position.x - .3, TY + TR + .9, 0), S.vo ? '주입구 열림' : '주입구 닫힘', -18); if (!Q()) nm('ig', at(-7.1, 0, 3.6), '점화기', 14); if (nd && !ex) nm('dr', at(VX(3), TY - TR, .4), '물방울', 40);
  const R_ = S.rec; tag('tb', tbP(), 'name', tb(thd(['수소(mL)', '산소(mL)', '남은 기체(mL)']) + (R_.length ? R_ : [null]).map((v, i) => `<tr style="${v && i === R_.length - 1 ? HL : ''}">${v ? td(B_(fm(v[0]))) + td(B_(fm(v[1]))) + td(B_(fm(v[2]))) : td('&nbsp;') + td('') + td('')}</tr>`).join(''), T ? 15 : 14));
  if (slOn()) { slid(V_, '1 mL', '10 mL'); nm('sl', { x: slG().x, y: slG().y - 34 }, `주사기에 담을 부피 <b>${S.v} mL</b>`, 0); } btns(V_);
}
const EQ = (r, k) => RX[r].m.map((m, i) => (k && RX[r].k[i] > 1 ? `<b style="color:#1F7A56">${RX[r].k[i]}</b>` : '') + (k ? MO[m].f : MO[m].n)), eqT = (r, k) => { const e = EQ(r, k); tag('eq', eqP(), 'name', `<span style="font-size:${k ? 26 : 20}px;font-weight:700;white-space:nowrap">${e[0]} + ${e[1]} &nbsp;→&nbsp; ${e[2]}</span>`); };
function s2(V_, d, dt) {
  const T = tall(), r = cr(), m = RX[r].m, k = RX[r].k, b = S.bx[r], n = nR(r), l = lf(r), fre = !Q() && !shell.locked; if (A.r[r] < S.rd[r]) { run = .1; A.r[r] = Math.min(1, A.r[r] + dt * .8); if (A.r[r] >= 1 && A.rn) { A.rn = 0; made(); } } const u = A.r[r], es = (v) => v * v * (3 - 2 * v); a0(); PAD.forEach((g) => { g.visible = false; });
  const gp = d && 'ux'.includes(d.n[0]) ? pk(d.x, d.y, .7) : null;
  [0, 1].forEach((j) => { for (let i = 0; i < b[j]; i++) { const p = bL(j, i), used = i < n * k[j]; if (d && d.n === 'x' + j + i) { cube([gp[0], .5, gp[1]], m[j]); continue; } if (!S.rd[r]) cube(p, m[j]); else { cube(p, m[j], 1, 1); if (used) { const e = es(clamp(u * 2, 0, 1)); if (e < 1) cube([p[0] + (0 - p[0]) * e, .02 + Math.sin(e * 3.14) * .8, p[2] + (-1.5 - p[2]) * e], m[j], 1 - e * .5); } else { const li = i - n * k[j] + (j ? l[0] : 0), q = bX(li, l[0] + l[1]), e = es(u); cube([p[0] + (q[0] - p[0]) * e, .02 + Math.sin(e * 3.14) * 1.6, p[2] + (q[2] - p[2]) * e], m[j]); } } } });
  if (S.rd[r]) for (let i = 0; i < n * k[2]; i++) { const e = es(clamp(u * 2 - 1, 0, 1)), q = bR(i); if (e > .02) cube([q[0] * e, .02 + Math.sin(e * 3.14) * .8, -1.5 + (q[2] + 1.5) * e], m[2], .4 + e * .6); }
  [0, 1].forEach((j) => { const p = SPX(j); SPR[j].visible = fre && (!d || d.n === 'u' + j); SPR[j].position.set(p[0], .06, p[2]); cube(p, m[j]); nm('sp' + j, at(p[0], 0, p[2] + .8), MO[m[j]].n, 4); if (d && d.n === 'u' + j) cube([gp[0], .5, gp[1]], m[j]); }); a1();
  const e = u > .98 && S.rd[r]; nm('tl', at(-TX_, 0, -4.1), '반응 전', -30); nm('tr', at(TX_, 0, -4.1), '반응 후', -30); [0, 1].forEach((j) => b[j] && nm('v' + j, at(-TX_ - TW / 2 + 1.3, 0, j ? .95 : -1.5), `${MO[m[j]].n} <b>${b[j]} 부피</b>`, 0)); if (e) { nm('vp', at(TX_ - TW / 2 + 1.2, 0, n * k[2] > 6 ? -.55 : -1.75), `${MO[m[2]].n} <b>${n * k[2]} 부피</b>`, 0); if (l[0] || l[1]) nm('vl', at(TX_ - TW / 2 + 1.5, 0, 1.2), '남은 ' + [0, 1].filter((i) => l[i]).map((i) => `${MO[m[i]].n} <b>${l[i]} 부피</b>`).join(', '), 0); }
  eqT(r, S.g === 'g4'); if (S.g === 'g2') tag('tb', tbP(), 'name', tb(thd(['생성물', '부피비', '합 전 → 후']) + [0, 1, 2].map((i) => { const q = RX[i].k; return `<tr style="${S.r === i ? HL : ''}">${td(MO[RX[i].m[2]].n, 'color:#54655D')}${td(S.ok[i] ? B_(q.join(' : ')) : '', 'min-width:52px')}${td(S.ok[i] ? B_(`${q[0] + q[1]} → ${q[2]}`) : '')}</tr>`; }).join(''), 14) + nt('부피비는 왼쪽 물질부터 차례로<br>' + (S.r ? '온도와 압력은 일정해요' : '수증기가 식지 않는 높은 온도예요'))); btns(V_);
}
function s3(V_, d) {
  const T = tall(), fre = !Q() && !PC() && !full(S.am) && !shell.locked, F_ = full(S.am); a0(); SPR.forEach((r) => { r.visible = false; }); ['N2', 'H2', 'H2', 'H2'].forEach((m, i) => cube(L3(i), m, 1.25)); [0, 1].forEach((i) => cube(R3(i), S.am[i] ? 'NH3' : '', 1.4));
  PAD.forEach((g, i) => { g.visible = !F_; g.y.visible = fre && (!d || d.n === 'm' + i); if (F_) return; const p = C3(i); if (!(d && d.n === 'm' + i)) mol(CM[i], [p[0], .15, p[2]], 1); else { const q = pk(d.x, d.y, .7); mol(CM[i], [q[0], .5, q[1]], 1); } }); a1();
  nm('tl', at(-TX_, 0, -4.1), '반응 전', -30); nm('tr', at(TX_, 0, -4.1), '반응 후', -30); nm('a', at(-7, 0, -.4), '질소 <b>1 부피</b>', 0); nm('b', at(-3.55, 0, -.4), '수소 <b>3 부피</b>', 0); nm('c', at(4.55, 0, -.2), '암모니아 <b>2 부피</b>', 0); eqT(2, 1);
  tag('tb', tbP(), 'name', tb(thd(['', 'N₂', 'H₂', 'NH₃']) + [['계수', [1, 3, 2]], ['분자(개)', [1, 3, F_ ? 2 : '?']], ['부피', [1, 3, 2]]].map(([t, v]) => `<tr>${td(t, 'color:#54655D')}${v.map((x) => td(B_(x))).join('')}</tr>`).join(''), 15) + (S.sm === 2 ? nt('물이 생길 때 수소 : 산소<br>부피비 2 : 1, 질량비 1 : 8') : nt('상자마다 분자 모형을<br>하나만 나타냈어요'))); btns(V_);
}
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt; cb = 0;
  const md = S.g + (Q() || '') + PCk(); if (md !== mdk) { mdk = md; live = 1; }
  frame(); T1.visible = S.g === 'g1'; T2.visible = S.g !== 'g1'; ({ g1: s1, g2: s2, g3: s3, g4: s2 })[S.g](V_, d, dt * TS); for (let i = cb; i < CUB.length; i++) CUB[i].visible = false;
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
lab.cam.far = 260; lab.cam.updateProjectionMatrix();
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, syP, poP, igP, spP, trP, bxP, c3P, r3P, slP, bP } };   // 자동 점검용
