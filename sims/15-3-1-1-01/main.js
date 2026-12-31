// 화학 반응식 만들기 — ① 물질과 화학식 ② 계수 맞추기 ③ 화학식은 그대로 ④ 계수비와 분자 수의 비 ⑤ 여러 반응 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, glassMat, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4', 'g5'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
/* 원자: 색·반지름(모양을 알아보기 위한 견줌 값) */
const EL = { H: { c: 0xE9EDF0, r: .3, t: '#33413B' }, C: { c: 0x4A5157, r: .44, t: '#fff' }, O: { c: 0xDE4B3C, r: .42, t: '#fff' }, N: { c: 0x3F78D0, r: .43, t: '#fff' }, Cu: { c: 0xD0803F, r: .5, t: '#2A1405' }, Mg: { c: 0xA9B4BC, r: .52, t: '#26332D' }, Cl: { c: 0x7DBE4E, r: .5, t: '#1E2B24' } };
/* 분자 모형: [원자, 오른쪽, 위, 앞] — 앞은 보는 쪽 */
const MO = {
  CH4: { n: '메테인', f: 'CH₄', a: [['C', 0, 0, 0], ['H', -.4, -.1, .34], ['H', .48, -.08, .1], ['H', 0, .5, -.06], ['H', .02, -.46, .2]] },
  CO: { n: '일산화 탄소', f: 'CO', a: [] }, O2: { n: '산소', f: 'O₂', a: [['O', -.31, 0, 0], ['O', .31, 0, 0]] }, CO2: { n: '이산화 탄소', f: 'CO₂', a: [['C', 0, 0, 0], ['O', -.64, 0, 0], ['O', .64, 0, 0]] },
  H2O: { n: '물', f: 'H₂O', a: [['O', 0, .1, 0], ['H', -.4, -.2, .06], ['H', .4, -.2, .06]] }, H2O2: { n: '과산화 수소', f: 'H₂O₂', a: [['O', -.3, 0, 0], ['O', .3, 0, 0], ['H', -.6, .3, .06], ['H', .6, -.3, .06]] },
  N2: { n: '질소', f: 'N₂', a: [['N', -.31, 0, 0], ['N', .31, 0, 0]] }, H2: { n: '수소', f: 'H₂', a: [['H', -.22, 0, 0], ['H', .22, 0, 0]] }, NH3: { n: '암모니아', f: 'NH₃', a: [['N', 0, .08, 0], ['H', -.43, -.14, .1], ['H', .43, -.14, .1], ['H', 0, -.36, .2]] },
  Cu: { n: '구리', f: 'Cu', a: [['Cu', 0, 0, 0]] }, CuO: { n: '산화 구리(Ⅱ)', f: 'CuO', a: [['Cu', -.36, 0, 0], ['O', .44, 0, 0]] },
  Mg: { n: '마그네슘', f: 'Mg', a: [['Mg', 0, 0, 0]] }, HCl: { n: '염산', f: 'HCl', a: [['Cl', .12, 0, 0], ['H', -.5, 0, .05]] }, MgCl2: { n: '염화 마그네슘', f: 'MgCl₂', a: [['Mg', 0, 0, 0], ['Cl', -.8, 0, 0], ['Cl', .8, 0, 0]] },
};
const RX = { me: { L: ['CH4', 'O2'], R: ['CO2', 'H2O'], n: '메테인의 연소' }, wa: { L: ['H2', 'O2'], R: ['H2O'], n: '물의 생성' }, am: { L: ['N2', 'H2'], R: ['NH3'], n: '암모니아의 생성' }, cu: { L: ['Cu', 'O2'], R: ['CuO'], n: '구리의 가열' }, mg: { L: ['Mg', 'HCl'], R: ['MgCl2', 'H2'], n: '마그네슘과 염산' }, hp: { L: ['H2O2'], R: ['H2O', 'O2'], n: '과산화 수소의 분해' } }, R5 = ['cu', 'mg', 'hp'];
const NA = ['이산화 탄소', '산소', '불꽃', '메테인', '물'], NM = ['CO2', 'O2', '', 'CH4', 'H2O'], FA = ['H2O', 'CO', 'CH4', 'CO2', 'H2O2', 'O2'];   // ① 카드
const QZ = {
  cf: { t: ['수소 원자가 2개 있다', '물 분자가 2개 있다', '산소 원자가 2개 붙어 있다'], a: 1, w: ['오른쪽 쟁반에서 물 분자의 수를 세어 봐요', '', '오른쪽 쟁반에서 물 분자의 수를 세어 봐요'] },
  wy: { t: ['원자가 사라지기 때문이다', '식이 너무 길어지기 때문이다', '다른 물질이 되기 때문이다'], a: 2, w: ['원자의 수는 그대로예요. 물질의 이름을 다시 봐요', '물질의 이름이 어떻게 달라졌나요?', ''] },
};
const fresh = () => ({ g: 'g1', nm: [-1, -1, -1, -1], fm: [0, 0, 0, 0], c: { me: [1, 1, 1, 1], wa: [1, 1, 1], am: [1, 1, 1], cu: [1, 1, 1], mg: [1, 1, 1, 1], hp: [1, 1, 1] }, rd: 0, cf: -1, sb: 0, wy: -1, ok: { me: 0, wa: 0, am: 0, cu: 0, mg: 0, hp: 0 }, k: 1, nn: [0, 0, 0], rt: [0, 0], r5: 'cu', un: 0 });
/* nm·fm: ①의 칸에 놓은 이름·화학식 / c: 반응마다 계수, ok: 식을 완성했나, rd: 메테인 식대로 반응시켜 봄, sb: 남은 산소를 물에 붙임, k·nn: 반응한 횟수와 해 본 횟수, rt: 정리, r5: ⑤에서 고른 반응, un: 맞지 않은 채 반응시켜 봄 */
let S = fresh(), spoken = '', live = 0, run = 0; const fr = () => ({ u: 0, r: 0, to: 0, sc: {}, say: '' }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const fl = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .5, clearcoatRoughness: .4, side: THREE.DoubleSide, ...o });
const ring = (r, t = .035) => mesh(new THREE.TorusGeometry(r, t, 12, 52), yel()), GP = () => new THREE.Group();
const steel = steelMat, WOOD = fl(0xC79A66, { roughness: .7, clearcoat: .15 }), BLK = fl(0x3A444A), CU = fl(0x2F8F7B), pipeG = (P, r, m, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'catmullrom', .12), n, r, 16), m);
const rbc = (w, h, ...o) => { const m = rbox(w, h, ...o); m.geometry.translate(0, -h / 2, 0); return m; };
const DG = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = FN(66, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; return q; };
const full = (a) => a.every(Boolean), upV = new V3(0, 1, 0), cnt = (a) => a.filter(Boolean).length, gcd = (p, q) => (q ? gcd(q, p % q) : p);
const rx = () => ({ g2: 'me', g3: 'wa', g4: 'am' })[S.g] || S.r5, rs = (k = rx()) => [...RX[k].L, ...RX[k].R], sd = (i, k = rx()) => (i < RX[k].L.length ? 0 : 1), kk = () => (S.g === 'g4' && S.ok.am ? S.k : 1);
const atoms = (k = rx()) => { const o = {}; rs(k).forEach((m, i) => MO[m].a.forEach(([e]) => { (o[e] ||= [0, 0])[sd(i, k)] += S.c[k][i]; })); return o; }, even = (k = rx()) => Object.values(atoms(k)).every(([p, q]) => p === q), simp = (k = rx()) => S.c[k].reduce(gcd) === 1, subM = () => S.g === 'g3' && S.wy !== 2;
const PCS = { rt: { N: ['계수의 비로 알 수 있는 것은', '반응 전과 후에 분자의 수는'], C: ['늘 같다', '분자 수의 비', '달라질 수 있다'], a: [1, 2], w: ['표에서 분자의 수를 가장 간단한 비로 나타내 봐요', '표에서 반응 전과 후의 분자 수를 더해 견주어 봐요'] } };
const PCk = () => (S.g === 'g4' && full(S.nn) && !full(S.rt) && !A.go ? 'rt' : ''), PC = () => (window.__stage?.hush ? null : PC_()), PC_ = () => { const k = PCk(); return k ? { k, ...PCS[k] } : null; };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => { if (kit.d && kit.d.n[0] !== 'c') return null; const k = S.g === 'g2' ? (S.rd && S.cf !== 1 && !A.go ? 'cf' : '') : S.g === 'g3' ? (S.sb && S.wy !== 2 ? 'wy' : '') : ''; return k ? [k, k] : null; }, done = { g1: () => full(S.fm), g2: () => S.cf === 1, g3: () => !!S.ok.wa, g4: () => full(S.rt), g5: () => R5.every((k) => S.ok[k]) };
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

/* ───────── 실험대: 쟁반 둘과 분자 접시 ───────── */
const TT = GP(), TX_ = 4.9, TW = 7.4, TD = 6.9, TZ = -1.1; lab.add(TT); { const t = rbc(19.6, .3, 11.3, .14, WOOD); t.position.set(0, -.26, .75); TT.add(sh(t)); [-1, 1].forEach((s) => { const b = rbc(TW, .16, TD, .1, fl(s < 0 ? 0xDCE8F6 : 0xF7E6D6)); b.position.set(s * TX_, -.08, TZ); const r = rbc(TW + .24, .12, TD + .24, .06, fl(s < 0 ? 0x5E8CC4 : 0xD08B54)); r.position.set(s * TX_, -.14, TZ); TT.add(sh(b), sh(r)); }); const p = new THREE.Shape(); [[-.75, -.22], [.1, -.22], [.1, -.55], [.8, 0], [.1, .55], [.1, .22], [-.75, .22]].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: .14, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), fl(0x33453D)); m.rotation.x = -Math.PI / 2; m.position.set(0, -.02, TZ); TT.add(sh(m)); }
const PAD = [0, 1, 2, 3].map(() => { const g = GP(), d = mesh(new THREE.CylinderGeometry(.98, 1.06, .2, 48), fl(0xB9CBC4), 0, -.02); g.y = ring(1.02, .05); g.y.rotation.x = Math.PI / 2; g.y.position.y = .1; g.add(sh(d), g.y); TT.add(g); return g; });
const padX = (i, k = rx()) => { const s = sd(i, k), n = s ? RX[k].R.length : RX[k].L.length, j = s ? i - RX[k].L.length : i; return [(s ? 1 : -1) * TX_ + (n > 1 ? (j - .5) * 3.5 : 0), .1, 4.2]; };
const MS = 1.25, cell = (i, j, k = rx()) => { const s = sd(i, k), n = s ? RX[k].R.length : RX[k].L.length, z = s ? i - RX[k].L.length : i, w = MW(rs(k)[i]) * 2 * MS + .16, col = Math.max(1, Math.floor((TW - .5) / w)), dz = n > 1 ? 1.15 : 1.6, r = Math.floor(j / col), c = j % col; return [(s ? 1 : -1) * TX_ - (TW - .5) / 2 + w * (c + .5), .02, TZ - TD / 2 + 1.35 + (n > 1 ? z * (TD / 2 - .15) : .3) + r * dz]; };

/* ───────── 배경 기구 ───────── */
const flame = (s) => { const g = GP(), M = (c, o) => MM(c, { transparent: true, opacity: o, depthWrite: false, toneMapped: false }); [[.34, 1.3, 0x3F7BFF, .45], [.2, .8, 0x9FD0FF, .75]].forEach(([r, h, c, o]) => { const m = mesh(new THREE.ConeGeometry(r * s, h * s, 24, 1, true), M(c, o), 0, h * s / 2); g.add(m); }); return g; };
const STV = GP(), FLM = []; { const b = rbc(4.6, .7, 3.2, .16, fl(0x59656B)); b.position.y = .35; const k = mesh(new THREE.CylinderGeometry(1.05, 1.2, .3, 48), BLK, 0, .84); STV.add(sh(b), sh(k)); for (let i = 0; i < 16; i++) { const f = flame(.62), t = i / 16 * 6.283; f.position.set(Math.cos(t) * .98, .92, Math.sin(t) * .98); f.rotation.set(Math.sin(t) * .35, 0, -Math.cos(t) * .35); FLM.push(f); STV.add(f); } const n = mesh(new THREE.CylinderGeometry(.24, .24, .22, 28), steel, 1.7, .36, 1.66); n.rotation.x = Math.PI / 2; STV.add(sh(n)); lab.add(STV); }
const PRP = { cu: GP(), mg: GP(), hp: GP() }, BUB = []; Object.values(PRP).forEach((g) => lab.add(g)); { const b = mesh(new THREE.CylinderGeometry(.2, .5, 1, 32), steel, 0, .4); PRP.cu.add(sh(b)); PRP.cu.f = flame(1.1); PRP.cu.f.position.y = .85; PRP.cu.add(PRP.cu.f); const p = rbc(1.5, .1, 1, .03, fl(0xC4703A, { metalness: .6, roughness: .35 })); p.position.set(0, 2.1, 0); p.rotation.z = .1; PRP.cu.add(sh(p)); PRP.cu.p = p;
  const q = beaker(.95, 1.9); PRP.mg.add(q); const lq = mesh(new THREE.CylinderGeometry(.86, .86, 1.2, 40), new THREE.MeshPhysicalMaterial({ color: 0xCFE6EE, transparent: true, opacity: .5, depthWrite: false }), 0, .68); PRP.mg.add(lq); const r = rbc(.24, 1.9, .05, .02, fl(0xC3CBD0, { metalness: .7, roughness: .4 })); r.position.set(.1, 1.3, 0); r.rotation.z = .25; PRP.mg.add(sh(r)); for (let i = 0; i < 26; i++) { const m = mesh(new THREE.SphereGeometry(.05, 10, 8), fl(0xffffff, { transparent: true, opacity: .8 })); m.s = i / 26; PRP.mg.add(m); BUB.push(m); }
  const o = mesh(lathe([[0, 0], [.75, 0], [.8, .08], [.8, 1.4], [.32, 1.85], [.32, 2.15], [0, 2.15]], 48), fl(0x8A5226, { transparent: true, opacity: .92 })), c = mesh(new THREE.CylinderGeometry(.38, .38, .34, 32), fl(0xF3F4F2), 0, 2.28); PRP.hp.add(sh(o), sh(c)); Object.values(PRP).forEach((g) => { g.position.set(0, -.1, 4); g.scale.setScalar(.95); }); }

/* ───────── 자리 ───────── */
const SX = [-7.2, -2.6, 2.6, 7.2], sl4 = (i) => { const T = tall(), g = T ? 184 : 270; return { x: row(i, 4, g), y: W.H - (T ? 178 : 124), w: T ? 144 : 190, h: 54 }; }, ca5 = (i) => { const T = tall(), n = CA().length, g = T ? (n > 5 ? 124 : 148) : 190; return { x: row(i, n, g), y: W.H - (T ? 78 : 42), w: g - 14, h: 54 }; }, g1f = () => S.nm.every((v) => v >= 0), g1d = () => g1f() && !(window.__stage?.hush && !S.fm.some(Boolean)) /* 휴대폰 앱: [다음] 전에는 이름 칸 그대로 */, CA = () => (g1d() ? FA.map((m) => MO[m].f) : NA), used = (i) => (g1d() ? S.fm.some((v, k) => v && NM[S.nm[k]] === FA[i]) : S.nm.includes(i));
const pdP = (i) => { const p = padX(i); return at(p[0], .6, p[2]); }, trP = (s) => at(s * TX_, .2, TZ), mlP = (i, j) => { const p = cell(i, j); return at(p[0], .4, p[2]); }, topP = () => ({ x: eqP().x, y: W.top + (tall() ? 300 : 196) }), lfP = () => { const p = cell(1, 0); return at(p[0] + .39, .5, p[2]); }, h2P = () => { const p = cell(2, 0); return at(p[0], .4, p[2]); };
const drg = () => S.g !== 'g1' && !subM() && !Q() && !PC() && !(S.g === 'g4' && S.ok.am) && !A.go;
const BT = () => { if (S.g === 'g1' || Q() || PC() || subM()) return []; if (S.g === 'g4' && S.ok.am) return [1, 2, 3].map((k) => ['n' + k, k + '번 반응', S.k === k && A.to ? 1 : 0]); const L = [['n0', A.to ? '반응 전으로' : '반응시키기', 0]]; if (S.g === 'g5') R5.forEach((k, i) => L.push(['n' + (i + 5), (S.ok[k] ? '✓ ' : '') + RX[k].n, S.r5 === k ? 1 : 0])); return L; };
const bP = (n) => { const L = BT(), T = tall(), i = Math.max(0, L.findIndex((b) => b[0] === n)), w = L.length > 3 ? (T ? 170 : 210) : 180; return { x: row(i, L.length || 1, w + 14), y: W.H - (T ? 60 : 36), w, h: 46 }; };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), p = PC(), b0 = q ? (T ? 300 : 145) : p ? (T ? 260 : 200) : 0, F = (f, b, pi, tp, rr = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - rr, h: h - t - b - tp }, { snap, pitch: pi });
  if (S.g === 'g1') return F({ x: 0, y: 1.2, z: 0, w: 19, h: T ? 9 : 6.2 }, T ? 240 : 190, .5, T ? 60 : 60);
  F({ x: 0, y: .1, z: .85, w: T ? 18.6 : 19, h: T ? 12 : 8.5 }, b0 || (T ? 110 : 72), T ? .95 : .82, (T ? 250 : 124) + (S.g === 'g4' && S.ok.am && T ? 40 : 0), T || subM() ? 0 : 250);
}
W.onSize = () => { lab.y0 = 0; lab.yaw = 0; frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text, o = {}) => ({ target: '#scene', point: kit.at(p), action: 'look', text, ...o }), clkH = (p, text) => ({ ...look(p, text), action: 'click' }), btH = (n, t) => ({ ...clkH(() => bP(n), t), bubble: 'above' }), tbB = () => ({ x: tbP().x, y: tbP().y + 60 });
const KC = { me: [1, 2, 1, 2], wa: [2, 1, 2], am: [1, 3, 2], cu: [2, 1, 2], mg: [1, 2, 1, 1], hp: [2, 2, 1] }, balH = () => { if (A.to) return btH('n0', '눌러서 반응 전으로 되돌려요'); if (even()) return look(tbB, '모든 계수를 같은 수로 나눌 수 있어요. 분자를 빼서 더 간단하게 만들어요'); const c = S.c[rx()], K = KC[rx()], m = [1, 2, 3].find((v) => K.every((k, i) => k * v <= 6 && c[i] <= k * v)); if (!m) { const r = c.map((v, i) => v / K[i]), i = r.indexOf(Math.max(...r)); return H(() => mlP(i, c[i] - 1), () => pdP(i), '이 분자가 많아요. 쟁반 밖으로 끌어 빼 봐요'); } const i = K.findIndex((k, q) => c[q] < k * m); return H(() => pdP(i), () => trP(sd(i) ? 1 : -1), '표에서 원자의 수를 견주며, 분자를 쟁반에 더해요'); };
const MISSIONS = [
  { id: 'nm', tab: 'g1', label: '이름', text: '메테인이 산소와 만나 타면 이산화 탄소와 물이 생겨요. 물질의 이름을 알맞은 칸에 놓아 보세요', ok: g1f, hint: () => ({ ...look(() => ca5(Math.max(0, NM.findIndex((m, i) => m && !S.nm.includes(i)))), '반응 전 물질은 화살표 왼쪽, 생긴 물질은 오른쪽 칸으로 끌어요'), bubble: 'above' }) },
  { id: 'fm', tab: 'g1', label: '화학식', text: '모형에서 원자의 종류와 수를 세어, 물질의 이름을 화학식으로 바꾸어 보세요', ok: () => full(S.fm), hint: () => look(() => at(SX[Math.max(0, S.fm.indexOf(0))], 1.2, 1.6), '원자의 종류와 수를 세고, 맞는 화학식을 아래 칸에 놓아요') },
  { id: 'bal', tab: 'g2', label: '계수', text: '화살표 양쪽 원자의 종류와 수가 같아지도록, 분자를 쟁반에 끌어 더하거나 쟁반 밖으로 빼 보세요', ok: () => !!S.ok.me, hint: balH },
  { id: 'run', tab: 'g2', label: '반응시키기', text: '[반응시키기]를 눌러 원자들이 어떻게 되는지 살펴보세요', ok: () => !!S.rd, hint: () => btH('n0', '눌러서 반응시켜요') },
  { id: 'cf', tab: 'g2', label: '계수의뜻', text: '반응식의 2H₂O에서 앞에 붙은 2는 무엇을 뜻할까요?', ok: () => S.cf === 1, hint: () => look(() => trP(1), '물 분자가 몇 개 있나요?') },
  { id: 'sub', tab: 'g3', label: '첨자바꾸기', text: '산소 원자가 하나 남았어요. 남은 원자를 물 분자에 끌어 붙이면 무엇이 될까요?', ok: () => !!S.sb, hint: () => H(lfP, h2P, '남은 산소 원자를 물 분자로 끌어요') },
  { id: 'wy', tab: 'g3', label: '까닭', text: '원자의 수를 맞추려고 화학식을 바꾸면 안 되는 까닭은 무엇일까요?', ok: () => S.wy === 2, hint: () => look(h2P, '어떤 물질이 되었는지 이름을 봐요') },
  { id: 'wb', tab: 'g3', label: '물반응식', text: '화학식은 그대로 두고, 분자의 수를 바꾸어 물이 생기는 반응식을 완성해 보세요', ok: () => !!S.ok.wa, hint: balH },
  { id: 'ab', tab: 'g4', label: '암모니아', text: '질소와 수소가 반응하면 암모니아가 생겨요. 반응식을 완성해 보세요', ok: () => !!S.ok.am, hint: balH },
  { id: 'n3', tab: 'g4', label: '여러번', text: '완성한 식대로 1번, 2번, 3번 반응시켜 분자의 수를 견주어 보세요', ok: () => full(S.nn), hint: () => btH('n' + (Math.max(0, S.nn.indexOf(0)) + 1), '눌러서 반응시켜요') },
  { id: 'rt', tab: 'g4', label: '계수비', text: '표를 보고 알 수 있는 것은 무엇인가요? 카드를 놓아 보세요', ok: () => full(S.rt), hint: () => look(tbB, '표의 분자 수를 견주어 봐요') },
  ...[['cu', '구리', '구리를 가열하면 산소와 반응해 검은색 산화 구리(Ⅱ)가 돼요. 반응식을 완성해 보세요'], ['mg', '마그네슘', '마그네슘을 염산에 넣으면 염화 마그네슘과 수소가 생겨요. 반응식을 완성해 보세요'], ['hp', '과산화수소', '과산화 수소가 분해되면 물과 산소가 생겨요. 반응식을 완성해 보세요']].map(([k, l, t], i) => ({ id: k, tab: 'g5', label: l, text: t, ok: () => !!S.ok[k], hint: () => (S.r5 !== k ? btH('n' + (i + 5), '눌러서 이 반응을 골라요') : balH()) })),
];
const GROUPS = [{ id: 'g1', tab: '1 물질과 화학식', name: '이름과 화학식으로 나타내기' }, { id: 'g2', tab: '2 계수 맞추기', name: '계수 맞추기' }, { id: 'g3', tab: '3 화학식은 그대로', name: '화학식을 바꾸지 않는 까닭' }, { id: 'g4', tab: '4 계수의 비', name: '계수의 비와 분자 수의 비' }, { id: 'g5', tab: '5 여러 반응', name: '여러 가지 반응식 완성하기' }];
const shell = new StageShell({
  unit: '15-3-1-1-01', title: '화학 반응식 만들기', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ solved: cnt(Object.values(S.ok)) + '/6', equation: eqT(), subscript: S.sb ? 'O' : 'X' }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => { kit.end_(true); };
const eqT = (k = rx()) => { const c = (m, i) => (S.c[k][i] > 1 ? S.c[k][i] : '') + MO[m].f, n = RX[k].L.length; return RX[k].L.map(c).join(' + ') + ' → ' + RX[k].R.map((m, i) => c(m, i + n)).join(' + '); };
function push() {
  if (!shell.locked) { const o = atoms(), k = rx(); window.SimBridge.setState({ tab: String(G.indexOf(S.g) + 1), reaction: k, coefs: S.c[k].join(','), equation: eqT(), balanced: even(), simplest: simp(), atomsLeft: Object.keys(o).map((e) => e + ':' + o[e][0]).join(','), atomsRight: Object.keys(o).map((e) => e + ':' + o[e][1]).join(','), reacted: !!A.to, runCount: S.k, subscriptTried: !!S.sb, unbalancedRunTried: !!S.un, namesPlaced: S.nm.filter((v) => v >= 0).length, formulasPlaced: cnt(S.fm), solved: Object.keys(S.ok).filter((x) => S.ok[x]).join(',') }); }
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); A = fr(); lab.y0 = 0; lab.home(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); live = .5; lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  const nx = { g1: ['반응 전 물질(<b>반응물질</b>)은 화살표 왼쪽, 생긴 물질(<b>생성물질</b>)은 오른쪽에 써요. 이제 원자의 수를 맞춰 볼까요?', 'g2'], g2: ['화학식 앞의 수가 <b>계수</b>예요. 원자는 새로 생기거나 없어지지 않으므로 양쪽 원자의 종류와 수가 같아요', 'g3'], g3: ['화학식 속 아래 첨자를 바꾸면 다른 물질이 돼요. 원자의 수는 <b>계수</b>로 맞추고, 계수 1은 쓰지 않아요', 'g4'], g4: ['화학 반응식의 <b>계수의 비는 분자 수의 비</b>와 같아요', 'g5'], g5: ['반응 전후 <b>원자의 종류와 수가 같도록</b> 여섯 가지 반응식을 모두 완성했어요', 'g1'] }[S.g];
  if (done[S.g]()) return say(S.g, nx[0], S.g === 'g5' ? '처음 장면으로' : '다음', () => go(nx[1])); if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(topP(), Z.w[i], 3800); return; } S[s] = i; if (s === 'wy') { A.r = A.to = 0; } shell.clearBubbles(); sound.chime(); }
function put(i, k) { const P = PC(); if (!P || S[P.k][k]) return; if (P.a[k] !== i) { wrong(); hi({ x: W.W / 2, y: b2G(0).y - 100 }, P.w[k], 3600); return; } S[P.k][k] = 1; if (full(S[P.k])) { sound.chime(); shell.clearBubbles(); } else sound.ding(); }
function place(i, k) {
  const s = k < 2 ? 0 : 1, no = (t) => { wrong(); hi({ x: sl4(k).x, y: sl4(k).y - 100 }, t, 3400); };
  if (!g1f()) { if (S.nm[k] >= 0) return; const m = NM[i]; if (!m) return no('불꽃은 물질이 아니라서 반응식에 쓰지 않아요'); if (RX.me.L.includes(m) !== !s) return no(s ? '화살표 오른쪽에는 반응으로 생긴 물질을 써요' : '화살표 왼쪽에는 반응하기 전의 물질을 써요'); S.nm[k] = i; if (g1f()) sound.chime(); else sound.ding(); }
  else { if (S.fm[k]) return; const m = NM[S.nm[k]]; if (FA[i] !== m) return no(`이 칸의 모형에서 원자의 종류와 수를 다시 세어 봐요`); S.fm[k] = 1; if (full(S.fm)) sound.chime(); else sound.ding(); }
  shell.clearBubbles();
}
function chg(i, v) {
  const k = rx(), c = S.c[k]; if (v > 0 && c[i] >= 6) { hi(trP(sd(i) ? 1 : -1), '한 물질은 6개까지 놓을 수 있어요. 다른 분자를 빼 봐요'); return; } if (v < 0 && c[i] <= 1) { hi(trP(sd(i) ? 1 : -1), '이 반응에 꼭 있어야 하는 물질이라 1개는 남겨요'); return; }
  c[i] += v; A.r = A.to = 0; if (v > 0) sound.tock(); else sound.tap(); live = 1; if (even()) { if (simp()) { if (!S.ok[k]) sound.chime(); S.ok[k] = 1; shell.clearBubbles(); } else hi(topP(), `원자의 수는 같아요. 그런데 모든 계수를 ${c.reduce(gcd)}(으)로 나눌 수 있어요`.replace('(으)로', [3, 6].includes(c.reduce(gcd)) ? '으로' : '로'), 4200); }
}
function react() { if (A.to) { A.to = 0; A.r = 0; live = 1; sound.whoosh(); return; } A.to = 1; A.r = 0; A.go = 1; sound.whoosh(); live = 1; if (!even()) S.un = 1; }
function reacted() { A.go = 0; if (even()) { sound.chime(); if (S.g === 'g2' && S.ok.me && simp()) S.rd = 1; if (S.g === 'g4' && S.ok.am) S.nn[S.k - 1] = 1; } else { sound.softLow(); { const o = atoms(), T_ = (f, w) => { const l = Object.keys(o).filter((e) => f(o[e]) > 0).map((e) => `${e} ${f(o[e])}개`); return l.length ? `${l.join(', ')}가 ${w}` : ''; }; hi(topP(), [T_(([p, q]) => p - q, '남고'), T_(([p, q]) => q - p, '모자라요')].filter(Boolean).join(' ').replace(/남고$/, '남아요') + '. 원자는 새로 생기거나 없어지지 않아요', 5200); }; } talk(); push(); }
function bt(n) { const i = +n[1]; if (n === 'n0') react(); else if (i < 4) { S.k = i; A.to = 0; react(); } else { S.r5 = R5[i - 5]; A.r = A.to = A.go = 0; A.sc = {}; sound.tock(); live = 1; } }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u, nr = (n, p, r, s = r) => (Math.abs(x - p.x) < Math.max(28, L * r) && Math.abs(y - p.y) < Math.max(26, L * s) ? { n, x: p.x, y: p.y, e: Math.hypot(x - p.x, y - p.y) } : null), best = (a) => a.filter(Boolean).sort((p, q) => p.e - q.e)[0] || null, P = PC(); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (P) return o(P.C.map((_, i) => bx('p' + i, c2G(i))));
  if (A.go) return null; const b = o(BT().map((b) => bx(b[0], bP(b[0])))); if (b) return b;
  if (S.g === 'g1') return full(S.fm) ? null : o(CA().map((_, i) => !used(i) && bx('a' + i, ca5(i))));
  if (subM()) return S.sb ? null : best([nr('o0', lfP(), .7)]);
  if (!drg()) return null; const m = []; rs().forEach((_, i) => { for (let j = 0; j < S.c[rx()][i]; j++) m.push(nr('m' + i + j, mlP(i, j), .55)); }); return best(rs().map((_, i) => nr('s' + i, pdP(i), 1))) || (A.to ? null : best(m));
}
function grab() { live = .3; }
function move() { live = .3; }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n[1]; live = .6; if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 66 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'p') { const k = [0, 1].find((j) => Math.abs(d.x - b2G(j).x) < 135 && Math.abs(d.y - b2G(j).y) < 46); if (k !== undefined) put(i, k); else hi({ x: W.W / 2, y: b2G(0).y - 100 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'n') bt(n);
  else if (n[0] === 'a') { const k = [0, 1, 2, 3].find((j) => Math.abs(d.x - sl4(j).x) < sl4(j).w / 2 + 14 && Math.abs(d.y - sl4(j).y) < 46); if (k !== undefined) place(i, k); else hi({ x: W.W / 2, y: sl4(0).y - 90 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'o') { const p = h2P(); if (Math.hypot(d.x - p.x, d.y - p.y) < Math.max(60, lab.u * 1.6)) { S.sb = 1; sound.softLow(); live = 1; } else hi({ x: d.x, y: d.y - 80 }, '오른쪽 쟁반의 물 분자까지 끌어요', 2200); }
  else { const s = sd(i), p = pk(d.x, d.y, .3), inn = Math.abs(p[0] - (s ? 1 : -1) * TX_) < TW / 2 + .4 && Math.abs(p[1] - TZ) < TD / 2 + .4, oth = Math.abs(p[0] + (s ? 1 : -1) * TX_) < TW / 2 && Math.abs(p[1] - TZ) < TD / 2; if (n[0] === 's') { if (inn) chg(i, 1); else if (oth) { wrong(); hi({ x: d.x, y: d.y - 80 }, s ? '이 물질은 반응으로 생긴 물질이라 오른쪽 쟁반에 놓아요' : '이 물질은 반응 전의 물질이라 왼쪽 쟁반에 놓아요', 2800); } else if (still) hi({ x: d.x, y: d.y - 80 }, '위쪽 쟁반으로 끌어 놓아요', 1800); } else if (!inn) chg(i, -1); else if (still) hi({ x: d.x, y: d.y - 70 }, '빼려면 쟁반 밖으로 끌어요', 1800); }
  talk(); push();
}
function key() {
  const P = PC(); if (A.go) return; if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (P) { const k = S[P.k].indexOf(0); if (k >= 0) put(P.a[k], k); }
  else if (S.g === 'g1') { if (!g1f()) { const k = S.nm.indexOf(-1), m = NM.findIndex((v, i) => v && !S.nm.includes(i) && RX.me.L.includes(v) === (k < 2)); place(m, k); } else { const k = S.fm.indexOf(0); if (k >= 0) place(FA.indexOf(NM[S.nm[k]]), k); else sound.tap(); } }
  else if (subM()) { S.sb = 1; sound.softLow(); }
  else if (S.g === 'g4' && S.ok.am) bt('n' + (full(S.nn) ? S.k % 3 + 1 : S.nn.indexOf(0) + 1));
  else if (S.g === 'g5' && S.ok[S.r5] && R5.some((k) => !S.ok[k])) bt('n' + (R5.findIndex((k) => !S.ok[k]) + 5));
  else if (even() || A.to) react();
  else { const o = atoms(), e = Object.keys(o).find((x) => o[x][0] !== o[x][1] && x !== 'O') || 'O', s = o[e][0] < o[e][1] ? 0 : 1; chg(rs().findLastIndex((m, j) => sd(j) === s && MO[m].a.some((q) => q[0] === e)), 1); }
  live = .6; talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 9px;${s}">${h}</td>`, tb = (r, f = 16) => `<table style="border-collapse:collapse;font-size:${f}px;font-weight:600">${r}</table>`, nm = (id, p, h, dy = 0, k = 'name') => tag(id, p, k, `<span style="font-size:${tall() ? 14 : 16}px">${h}</span>`, dy);
const QA = new THREE.Quaternion(), face = (y) => { y.parent.getWorldQuaternion(QA).invert(); y.quaternion.copy(QA).multiply(lab.cam.quaternion); }, thd = (a) => `<tr style="color:#54655D">${a.map((t) => td(t)).join('')}</tr>`, B_ = (v) => `<b>${v}</b>`;
const tbP = () => (tall() ? { x: W.W / 2, y: W.top + 150 } : { x: S.g === 'g4' && S.ok.am ? W.W - 194 : W.W - 140, y: W.top + 74 }), eqP = () => ({ x: W.W / 2 - (tall() || subM() ? 0 : 125), y: W.top + (tall() ? 88 : 84) }), HL = 'background:#E4F1EA';
const btns = (V_) => { const L = BT(); if (!L.length) return; const b = V_.back; V_.back = (c) => { if (b) b(c); L.forEach((q) => btn(c, bP(q[0]), q[1], 16, !!q[2])); }; };
const under = (V_, f) => { const b = V_.back; V_.back = (c) => { if (b) b(c); f(c); }; };
function s1(V_, d) {
  const T = tall(), f = g1d(), h = d && d.n[0] === 'a' ? +d.n[1] : -1, C = CA(); STV.position.set(0, -.1, f ? -4.5 : -.6); FLM.forEach((m, i) => { m.scale.y = 1 + Math.sin(A.u * 9 + i * 1.7) * .12; }); run = .1; a0(); if (f) S.nm.forEach((v, k) => mol(NM[v], [SX[k], .1, 1.6], 1.75)); a1();
  if (!f) { nm('bn', at(0, 0, 1.4), '가스레인지에서 타는 메테인', 10); } else S.nm.forEach((v, k) => nm('q' + k, at(SX[k], 0, 2.6), `<b>${MO[NM[v]].n}</b>`, T ? 2 : -4));
  under(V_, (c) => { [0, 1, 2, 3].forEach((k) => { const v = S.nm[k], t = S.fm[k] ? MO[NM[v]].f : !f && v >= 0 ? NA[v] : ''; if (t) card(W, c, sl4(k), t, true); else slot(c, sl4(k), h >= 0); }); c.fillStyle = '#20312A'; c.font = FN(30, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; ['+', '→', '+'].forEach((t, k) => c.fillText(t, (sl4(k).x + sl4(k + 1).x) / 2, sl4(0).y)); if (!full(S.fm) && !window.__stage?.hush) C.forEach((t, i) => { if (i !== h && !used(i)) card(W, c, ca5(i), t); }); }); if (h >= 0) V_.front = (c) => card(W, c, { ...ca5(0), x: d.x, y: d.y }, C[h]);
  nm('bl', { x: (sl4(0).x + sl4(1).x) / 2, y: sl4(0).y - 58 }, '반응물질 <small>(반응 전)</small>'); nm('br', { x: (sl4(2).x + sl4(3).x) / 2, y: sl4(0).y - 58 }, '생성물질 <small>(반응 후)</small>');
}
const eas = (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function lab2(V_, d, dt) {
  const T = tall(), k = rx(), N = rs(), C = S.c[k], sub = subM(), m = kk(), hs = d && d.n[0] === 's' ? +d.n[1] : -1, hm = d && d.n[0] === 'm' ? d.n.slice(1) : '', ho = d && d.n === 'o0', fre = drg() && !shell.locked;
  if (A.to && A.r < 1) { A.r = Math.min(1, A.r + dt / 2.6); live = Math.max(live, .1); if (A.r >= 1 && A.go) reacted(); } if (sub) A.r = 1; const r = A.r;
  PAD.forEach((g, i) => { g.visible = i < N.length && !sub && !(S.g === 'g4' && S.ok.am); if (g.visible) { const p = padX(i); g.position.set(p[0], -.02, p[2]); g.y.visible = fre && (!d || hs === i); } });
  a0(); if (PAD[0].visible) N.forEach((q, i) => { const p = padX(i); mol(q, [p[0], .1, p[2]], 1.05); });
  /* 쟁반의 원자: 왼쪽은 알갱이, 오른쪽은 생길 자리(흐린 모형) → 반응하면 왼쪽 원자가 같은 원소의 자리로 옮겨 감 */
  const LA = {}, RA = {}; N.forEach((q, i) => { const s = sd(i); for (let j = 0; j < C[i] * m; j++) { const key_ = i + '_' + j; if (A.sc[key_] === undefined) A.sc[key_] = live > .4 || A.u > .5 ? .2 : 1; if (A.sc[key_] < .995) { A.sc[key_] = damp(A.sc[key_], 1, 9, dt); live = Math.max(live, .1); } const z = A.sc[key_] * MS, p = cell(i, j), q2 = s && sub && S.sb ? 'H2O2' : q; if (hm === i + '' + j) continue; MO[q2].a.forEach((e) => { const o = off(e); (s ? RA : LA)[e[0]] ||= []; (s ? RA : LA)[e[0]].push({ p: [p[0] + o[0] * z, p[1] + (LIFT(q2) + o[1]) * z, p[2] + o[2] * z], z }); }); } }); Object.keys(A.sc).forEach((x) => { const [i, j] = x.split('_'); if (+i >= N.length || +j >= C[i] * m) delete A.sc[x]; });
  Object.keys({ ...LA, ...RA }).forEach((e) => { const p = LA[e] || [], q = RA[e] || []; q.forEach((x) => atom(e, x.p, x.z, r < 1 || !p[q.indexOf(x)] ? 1 : 0)); p.forEach((x, i) => { const y = q[i]; if (!r || !y) { const left = r > .9 && !y; if (sub && S.sb) return; if (sub && left) { atom(e, ho ? [...(() => { const g = pk(d.x, d.y, .9); return [g[0], .9, g[1]]; })()] : x.p, 1); return; } atom(e, x.p, x.z * (left ? 1 + Math.sin(A.u * 7) * .12 : 1)); if (left) run = .1; return; } atom(e, x.p, x.z, 1); const t = eas(clamp((r * 1.25 - (i % 7) * .035), 0, 1)), v = [0, 1, 2].map((c) => x.p[c] + (y.p[c] - x.p[c]) * t); v[1] += Math.sin(t * Math.PI) * 2.1; atom(e, v, 1); }); });
  if (hs >= 0 || hm) { const g = pk(d.x, d.y, .6); mol(N[hs >= 0 ? hs : +hm[0]], [g[0], .5, g[1]], MS); } a1(); LFR.visible = !!(sub && !S.sb && !shell.locked); if (LFR.visible) { const p = cell(1, 0), o = off(MO.O2.a[1]); if (ho) { const g = pk(d.x, d.y, .9); LFR.position.set(g[0], .9, g[1]); } else LFR.position.set(p[0] + o[0] * MS, p[1] + (LIFT('O2') + o[1]) * MS, p[2] + o[2] * MS); face(LFR); }
  Object.keys(PRP).forEach((x) => { PRP[x].visible = S.g === 'g5' && x === k; }); if (S.g === 'g5') { run = .1; if (k === 'cu') { PRP.cu.f.scale.y = 1 + Math.sin(A.u * 10) * .1; PRP.cu.p.material.color.setHex(0xC4703A).lerp(new THREE.Color(0x2A2320), r); } if (k === 'mg') BUB.forEach((b, i) => { const t = (b.s + A.u * .35) % 1; b.position.set(.1 + Math.sin(i * 7.1) * .3 - t * .1, .3 + t * .95, Math.cos(i * 3.7) * .3); }); }
  /* 글자 */
  const q2 = (q, i) => { const bad = sub && S.sb && i === N.length - 1; return `${C[i] > 1 ? `<b style="color:#1F7A56">${C[i]}</b>` : ''}<span style="${bad ? 'color:#C2372B' : ''}">${bad ? 'H₂O₂' : MO[q].f}</span>`; }, nl = RX[k].L.length; tag('eq', eqP(), 'name', `<span style="font-size:${T ? 25 : 28}px;font-weight:700;white-space:nowrap">${RX[k].L.map(q2).join(' + ')} &nbsp;→&nbsp; ${RX[k].R.map((q, i) => q2(q, i + nl)).join(' + ')}</span>`);
  if (sub) nm('sn', at(cell(2, 0)[0], 0, cell(2, 0)[2] + .5), S.sb ? '<b>과산화 수소</b>' : '<b>물</b>', 8); if (sub && !S.sb && !d) nm('so', lfP(), '남은 산소 원자', 24);
  if (PAD[0].visible) N.forEach((q, i) => nm('pd' + i, at(padX(i)[0], 0, padX(i)[2] + .9), `${MO[q].f} <small>${MO[q].n}</small>`, T ? 2 : 0));
  nm('tl', at(-TX_ * 1.25, 0, TZ - TD / 2 - .2), '반응 전', T ? -34 : -38); nm('tr', at(TX_ * (T ? 1.25 : 1.4), 0, TZ - TD / 2 - .2), r === 1 || sub ? '반응 후' : '반응 후 <small>생길 자리</small>', T ? -34 : -38);
  if (S.g === 'g4' && S.ok.am) { const R_ = (v, i) => `<tr style="${S.k === v ? HL : ''}">${td(v + '번 반응', 'color:#54655D')}${N.map((_, j) => td(S.nn[i] ? B_(C[j] * v + '개') : '', 'min-width:58px')).join('')}${td(S.nn[i] ? `${B_((C[0] + C[1]) * v)} → ${B_(C[2] * v)}개` : '', 'min-width:86px')}</tr>`; tag('tb', tbP(), 'name', tb(thd(['분자 수', ...N.map((q) => MO[q].f), '반응 전 → 후']) + [1, 2, 3].map(R_).join(''), 15)); }
  else if (!sub) { const o = atoms(), E = Object.keys(o); tag('tb', tbP(), 'name', tb(thd(['원자 수', ...E]) + [0, 1].map((s) => `<tr>${td(s ? '화살표 오른쪽' : '화살표 왼쪽', 'color:#54655D')}${E.map((e) => td(B_(o[e][s] + '개'), 'min-width:44px;' + (o[e][0] === o[e][1] ? HL : 'background:#FBE6E2'))).join('')}</tr>`).join(''), T ? 15 : 16) + (S.g === 'g5' && k !== 'hp' ? `<div style="font-size:13px;color:#54655D;padding-top:5px;text-align:center;line-height:1.4">분자가 아닌 물질은<br>화학식 하나를 모형 하나로 나타냈어요</div>` : '')); }
  btns(V_);
}
const LFR = ring(.68, .05); lab.add(LFR);
function board(V_, d) { const P = PC(); if (!P) return; const a = S[P.k], h = d && d.n[0] === 'p' ? +d.n[1] : -1, b0 = V_.back; P.N.forEach((t, i) => tag('sn' + i, { x: b2G(i).x, y: b2G(i).y - 56 }, 'name', t)); V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((i) => { if (a[i]) card(W, c, b2G(i), P.C[P.a[i]], true); else slot(c, b2G(i), h >= 0); }); P.C.forEach((t, i) => { if (i !== h) card(W, c, c2G(i), t); }); }; if (h >= 0) V_.front = (c) => card(W, c, { ...c2G(0), x: d.x, y: d.y }, P.C[h]); }
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
const ROOM = lab.scene.children.filter((m) => m.isMesh); ROOM.forEach((m) => { m.visible = false; }); lab.scene.background = new THREE.Color(0xE9EFF0); let mdk = '';
W.onTick = (dt) => {
  const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = Math.max(0, live - dt); run = 0; A.u += dt;
  const md = S.g + (Q() || '') + PCk() + subM() + S.r5; if (md !== mdk) { mdk = md; live = 1; }
  frame(); const g1 = S.g === 'g1'; STV.visible = g1; TT.visible = !g1; LFR.visible = false; Object.values(PRP).forEach((g) => { g.visible = false; }); if (g1) s1(V_, d); else lab2(V_, d, dt * TS);
  board(V_, d); cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; A.rt = (A.rt || 0) + dt; const go_ = !!d || live > 0 || (run > 0 && A.rt > .035); if (go_) A.rt = 0; lab.render(dt, go_);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
lab.cam.far = 260; lab.cam.updateProjectionMatrix();
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, b2G, c2G, sl4, ca5, pdP, trP, mlP, lfP, h2P, bP } };   // 자동 점검용
