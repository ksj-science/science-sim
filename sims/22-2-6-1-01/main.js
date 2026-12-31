// 영양소 — ① 홈 판에서 검출하기(녹말·단백질·지방) ② 당 검출(베네딕트 용액, 가열)과 수수께끼 음식 ③ 영양소의 종류와 하는 일 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rnd, rbox, rod, Vessel, Bubbles, Steam, HotPlate, beaker, steelMat } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  rq: { t: ['단백질', '지방', '녹말'], a: 2, w: ['단백질이 있으면 보라색으로 변해요. 쌀 음료 칸에 보라색이 있나요?', '지방이 있으면 선홍색으로 변해요. 쌀 음료 칸을 세로로 살펴봐요', ''] },
  sq: { t: ['단백질과 지방', '녹말과 단백질', '녹말과 지방'], a: 0, w: ['', '두유 칸에서 아이오딘 용액의 색이 변했나요?', '두유 칸에서 아이오딘 용액의 색이 변했나요?'] },
  wq: { t: ['다른 음식을 묽게 하려고', '색이 변했는지 견주려고', '시약을 씻어 내려고'], a: 1, w: ['증류수를 다른 음식에 넣었나요?', '', '증류수 칸에도 시약을 떨어뜨렸어요. 증류수 칸의 색은 어땠나요?'] },
  bq: { t: ['증류수', '쌀 음료', '식용유'], a: 1, w: ['증류수 시험관은 지금 무슨 색인가요?', '', '식용유 시험관은 지금 무슨 색인가요?'] },
  xq: { t: ['녹말과 지방', '단백질과 지방', '단백질과 당'], a: 2, w: ['아이오딘 용액과 수단 Ⅲ 용액은 색이 변했나요?', '수단 Ⅲ 용액은 어떤 색인가요? ①에서 증류수에 넣었을 때와 견주어 봐요', ''] },
  pq: { t: ['단백질', '탄수화물', '바이타민'], a: 0, w: ['', '탄수화물은 주로 에너지원으로 쓰여요. 근육을 이루는 주된 성분일까요?', '바이타민은 에너지원으로 쓰이나요?'] },
  vq: { t: ['에너지를 많이 내기 때문에', '뼈를 이루기 때문에', '몸의 기능을 조절하기 때문에'], a: 2, w: ['바이타민은 어느 쟁반에 놓였나요?', '뼈를 이루는 것은 무기염류예요', ''] },
  hq: { t: ['에너지를 저장해서', '영양소와 노폐물을 운반해서', '적은 양으로 에너지를 내서'], a: 1, w: ['물은 에너지원 쟁반에 놓였나요?', '', '물은 몸에서 가장 많은 부분을 차지해요. 에너지원인지도 생각해 봐요'] },
};
const O4 = () => [0, 0, 0, 0], fresh = () => ({ g: 'g1', w: [O4(), O4(), O4()], rq: -1, sq: -1, wq: -1, b: O4(), ht: 0, bq: -1, x: O4(), xh: 0, xq: -1, f: [-1, -1, -1, -1, -1, -1], pq: -1, vq: -1, hq: -1 });
/* w: 홈 판[시약][음식], b: 베네딕트 용액을 넣은 시험관, ht: 가열함, x: 음식 X에 넣은 시약, xh: 음식 X의 베네딕트 시험관을 가열함, f: 음식이 놓인 쟁반(0 에너지원 1 아님), 나머지: 카드 답 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, run: null, out: 0 }); let A = fr();
const FO = ['증류수', '쌀 음료', '두유', '식용유'], FC = [0xDFF0F8, 0xF6F0E2, 0xF1E4C2, 0xF3DC74], HAS = [[], [0, 3], [1, 2], [2]], XH = [1, 3];   // 0 녹말 1 단백질 2 지방 3 당
const RN = ['아이오딘 용액', '수산화 나트륨 + 황산 구리', '수단 Ⅲ 용액', '베네딕트 용액'], RT = ['녹말', '단백질', '지방', '당(포도당, 엿당 등)'], RNG = [0xC98F3C, 0x86B6E6, 0xF2AFA4, 0x2F86D6], RPS = [0x1E2A6E, 0x7440AC, 0xDE2F1C, 0xD4501C], CN = ['청람색', '보라색', '선홍색', '황적색'];
const FD = ['쌀밥', '달걀', '식용유', '귤', '소금', '물'], NU = ['탄수화물', '단백질', '지방', '바이타민', '무기염류', '물'], NF = ['주로 에너지원으로 쓰임', '에너지원, 근육 등 몸을 구성', '에너지원, 에너지를 저장', '적은 양으로 몸의 기능 조절', '뼈와 혈액 등을 구성', '영양소와 노폐물 운반, 체온 조절'], FA = [0, 0, 0, 1, 1, 1], TN = ['에너지원으로 쓰여요', '에너지원이 아니에요'];
const FW = ['밥을 먹으면 힘이 나는 까닭을 생각해 봐요', '달걀을 먹어도 힘을 낼 수 있을까요?', '기름진 음식은 열량이 높아요. 에너지를 낼 수 있을까요?', '바이타민은 적은 양만 필요해요. 에너지를 내는 물질일까요?', '소금만 먹으면 에너지를 얻을 수 있을까요?', '물만 마시면 에너지를 얻을 수 있을까요?'];
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const mix = (a, b, f) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(f, 0, 1));


const tubeV = (r, h, col) => { const p = [[0, 0]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } p.push([r, h * .5], [r, h]); return new Vessel({ profile: p, liquid: col, wall: .025, blob: false }); };

/* ───────── 스포이트와 시약병 ───────── */
const GLS = new THREE.MeshPhysicalMaterial({ color: 0xF2FAFC, transparent: true, opacity: .42, roughness: .08, clearcoat: 1, depthWrite: false });
function dropper(col) { const g = new THREE.Group(), y = new THREE.MeshStandardMaterial({ color: YE, roughness: .45 }); g.y = y; const t = mesh(lathe([[.018, 0], [.035, .1], [.075, .28], [.085, .95], [.06, 1], [0, 1]], 24), GLS), l = mesh(lathe([[0, .02], [.02, .05], [.055, .28], [.062, .62], [0, .62]], 24), mat(col, { roughness: .3 })), h = mesh(lathe([[.1, .92], [.12, .96], [.11, 1.06], [.14, 1.18], [.16, 1.36], [.13, 1.52], [.05, 1.6], [0, 1.61]], 28), y); t.renderOrder = 8; g.add(l, t, sh(h)); return g; }
const bottle = (col) => { const g = new THREE.Group(), b = mesh(lathe([[0, 0], [.27, 0], [.3, .05], [.3, .48], [.22, .6], [.15, .64], [.15, .74], [.17, .75]], 36), new THREE.MeshPhysicalMaterial({ color: 0xE6F1F3, transparent: true, opacity: .4, roughness: .1, clearcoat: 1, depthWrite: false })), l = mesh(new THREE.CylinderGeometry(.275, .265, .4, 36), mat(col, { roughness: .35 }), 0, .23); b.renderOrder = 8; g.add(l, b, blob(.4)); l.castShadow = true; return g; };

/* ───────── ① 홈 판 ───────── */
const T1 = new THREE.Group(); lab.add(T1); const WX = [-1.95, -.65, .65, 1.95], WZ = [-1.15, .15, 1.45], PT = .3, BX = -3.55;
{ const p = rbox(5.5, .2, 4.1, .22, new THREE.MeshPhysicalMaterial({ color: 0xF7FAFB, roughness: .25, clearcoat: .6 })); p.position.z = .15; T1.add(sh(p)); }
const cupG = lathe([[0, .02], [.36, .02], [.44, .1], [.46, .2], [.5, .2], [.49, .06], [.42, 0]], 44), cupM = new THREE.MeshPhysicalMaterial({ color: 0xFFFFFF, roughness: .22, clearcoat: .7, side: THREE.DoubleSide }), DRG = new THREE.SphereGeometry(.07, 14, 10);
const WL = WZ.map((z, r) => WX.map((x, f) => { const c = mesh(cupG, cupM, x, .19, z), m = mat(FC[f], { roughness: .12 }), l = mesh(new THREE.CylinderGeometry(.452, .43, .02, 44), m, x, .19 + .14, z), dr = mesh(DRG, mat(RNG[r], { roughness: .2 }), x, 1, z); c.castShadow = c.receiveShadow = true; l.receiveShadow = true; dr.visible = false; T1.add(c, l, dr); return { m, dr, k: 0 }; }));
const FB = WX.map((x, f) => { const g = new THREE.Group(), b = mesh(lathe([[0, 0], [.3, 0], [.34, .04], [.38, .55], [.36, .56], [.32, .06], [0, .05]], 40), GLS), l = mesh(new THREE.CylinderGeometry(.35, .315, .42, 40), mat(FC[f], { roughness: .15 }), 0, .27); b.renderOrder = 8; l.castShadow = true; g.add(l, b, blob(.5)); g.position.set(x, 0, -2.75); T1.add(g); return g; });
const B1 = WZ.map((z, r) => { const g = bottle(RNG[r]); g.position.set(BX, 0, z); T1.add(g); return g; }), D1 = WZ.map((z, r) => { const g = dropper(RNG[r]); T1.add(g); return g; });

/* ───────── ② 시험관과 뜨거운 물 ───────── */
const T2 = new THREE.Group(); lab.add(T2); const TX = [-3.2, -2.3, -1.4, -.5], TB_ = .22, TR = .27, TH = 1.75, HX = () => (tall() ? .9 : 2.1), add2 = (v) => { T2.add(v); lab.vessels.includes(v) || lab.vessels.push(v); if (v.blob) T2.add(v.blob); return v; };
{ const wd = mat(0xB98A55, { roughness: .75 }), b = rbox(3.9, .16, .9, .1, wd); b.position.x = -1.85; T2.add(sh(b)); [-3.72, .02].forEach((x) => { const p = rbox(.14, 1.25, .5, .05, wd); p.position.set(x, .14, -.1); T2.add(sh(p)); }); const bar = rbox(3.8, .1, .16, .04, wd); bar.position.set(-1.85, 1.2, -.42); T2.add(sh(bar)); TX.forEach((x) => { const t = mesh(new THREE.TorusGeometry(TR + .05, .03, 10, 44), steelMat, x, 1.25, 0); t.rotation.x = Math.PI / 2; T2.add(sh(t)); }); }
const HP = new HotPlate(2.5); T2.add(HP); const BK = add2(beaker(1.02, 1.3, { marks: null, liquid: 0x9CD0E6 })); BK.lv = .95; BK.L.u.uA.value = .34; const BB = new Bubbles(18, .8), STM = new Steam(14, .8); BK.inside.add(BB); T2.add(STM);
const TUL = (() => { const r = TR - .012, p = [[0, 0]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } p.push([r, 1], [0, 1]); return lathe(p, 36); })(), TU = TX.map((x) => { const v = add2(tubeV(TR, TH, 0xDFF0F8)); v.L.u.uA.value = .86; v.lv = 0; v.k = 0; v.sol = mesh(TUL, mat(0xDFF0F8, { roughness: .25 })); v.sol.position.y = .012; v.add(v.sol); v.rg = mesh(new THREE.TorusGeometry(TR + .05, .035, 10, 40), yel(), 0, TH - .1); v.rg.rotation.x = Math.PI / 2; v.add(v.rg); return v; });
const B2 = [0, 1, 2, 3].map((r) => { const g = bottle(RNG[r]); T2.add(g); return g; }), D2 = [0, 1, 2, 3].map((r) => { const g = dropper(RNG[r]); T2.add(g); return g; }), DR = TX.map(() => { const m = mesh(DRG, mat(0x2F86D6, { roughness: .2 })); m.visible = false; T2.add(m); return m; });

/* ───────── ③ 음식과 쟁반 ───────── */
const T3 = new THREE.Group(); lab.add(T3); const TRY = [0x2F7F6A, 0x5E7FB0].map((c) => { const g = new THREE.Group(), p = mesh(lathe([[0, 0], [1.6, 0], [1.78, .1], [1.84, .12], [1.8, .04], [1.62, -.05], [0, -.05]], 64), new THREE.MeshPhysicalMaterial({ color: c, roughness: .4, clearcoat: .4, side: THREE.DoubleSide })); p.position.y = .06; g.add(sh(p), blob(2.2)); T3.add(g); return g; });
const WHT = new THREE.MeshPhysicalMaterial({ color: 0xFBFAF6, roughness: .28, clearcoat: .7, side: THREE.DoubleSide }), FM = [0, 1, 2, 3, 4, 5].map((k) => { const g = new THREE.Group(), r = rnd(k + 3), o = new THREE.Object3D();
  const many = (n, geo, m, fn) => { const I = new THREE.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) { fn(o, i); o.updateMatrix(); I.setMatrixAt(i, o.matrix); } g.add(I); };
  if (k === 0) { g.add(mesh(lathe([[0, .02], [.2, .02], [.22, .06], [.4, .22], [.5, .44], [.47, .44], [.36, .22], [0, .12]], 44), WHT)); many(420, new THREE.SphereGeometry(1, 7, 5), mat(0xFFFDF4, { roughness: .5 }), (o) => { const d = Math.sqrt(r()) * .45, a = r() * 6.283; o.position.set(Math.cos(a) * d, .38 + (1 - (d / .46) ** 2) * .2 + r() * .03, Math.sin(a) * d); o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.set(.05, .024, .024); }); g.add(mesh(new THREE.SphereGeometry(.44, 28, 12, 0, 6.283, 0, Math.PI / 2), mat(0xF4F0E2), 0, .36)); g.children[2].scale.y = .42; }
  if (k === 1) { const e = lathe([[0, -.4], [.16, -.36], [.29, -.2], [.32, 0], [.27, .2], [.16, .38], [.06, .46], [0, .47]], 36), m = mesh(e, mat(0xE7B88C, { roughness: .6 }), -.22, .32); m.rotation.z = 1.2; g.add(m); const h = new THREE.Group(), w = mesh(new THREE.SphereGeometry(.32, 32, 20, 0, 6.283, 0, Math.PI / 2), mat(0xFEFCF4, { roughness: .35 })), y = mesh(new THREE.SphereGeometry(.16, 24, 16), mat(0xF0962A, { roughness: .5 })), c = mesh(new THREE.CircleGeometry(.32, 36), mat(0xFEFCF4, { roughness: .4 })); w.rotation.x = Math.PI; y.scale.y = .3; c.rotation.x = -Math.PI / 2; h.add(w, y, c); h.scale.set(1.2, 1, 1); h.rotation.x = .75; h.position.set(.34, .28, .22); g.add(h); }
  if (k === 2) { const b = mesh(lathe([[0, 0], [.26, 0], [.29, .04], [.29, .68], [.24, .82], [.11, .95], [.1, 1.12]], 40), GLS), l = mesh(lathe([[0, .02], [.26, .02], [.265, .62], [0, .62]], 40), new THREE.MeshPhysicalMaterial({ color: 0xF0C93C, roughness: .1, clearcoat: 1 })), c = mesh(new THREE.CylinderGeometry(.13, .13, .15, 28), mat(0x3E8E57), 0, 1.15); b.renderOrder = 8; g.add(l, b, c); }
  if (k === 3) { const p = mat(0xF08A24, { roughness: .55 }), lf = mat(0x3F8F3A), a = mesh(new THREE.SphereGeometry(.33, 32, 22), p, -.22, .28), s = mesh(new THREE.SphereGeometry(.3, 32, 22), p, .34, .25, .12); a.scale.y = s.scale.y = .84; const q = mesh(new THREE.SphereGeometry(.17, 16, 10), lf, -.12, .56); q.scale.set(1, .1, .45); q.rotation.z = .3; g.add(a, s, q, mesh(new THREE.CylinderGeometry(.025, .03, .07, 10), lf, -.22, .57)); }
  if (k === 4) { g.add(mesh(lathe([[0, .02], [.3, .02], [.46, .12], [.5, .13], [.32, 0], [0, 0]], 44), mat(0x6E8FA8, { roughness: .4, side: THREE.DoubleSide }))); many(520, new THREE.BoxGeometry(1, 1, 1), mat(0xFFFFFF, { roughness: .3 }), (o) => { const d = Math.sqrt(r()) * .36, a = r() * 6.283; o.position.set(Math.cos(a) * d, .05 + (1 - (d / .37) ** 2) * .24 * (.55 + r() * .45), Math.sin(a) * d); o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.setScalar(.03 + r() * .018); }); const c = mesh(new THREE.ConeGeometry(.34, .26, 32), mat(0xF4F6F6), 0, .15); g.add(c); }
  if (k === 5) { const b = mesh(lathe([[0, 0], [.27, 0], [.3, .04], [.36, .78], [.34, .78], [.28, .07], [0, .06]], 44), GLS), l = mesh(lathe([[0, .07], [.27, .07], [.325, .58], [0, .58]], 44), new THREE.MeshPhysicalMaterial({ color: 0x9FD6F0, transparent: true, opacity: .75, roughness: .05, clearcoat: 1 })); l.renderOrder = 6; b.renderOrder = 8; g.add(l, b); }
  sh(g); const y = mesh(new THREE.TorusGeometry(.58, .03, 10, 56), yel()); y.rotation.x = Math.PI / 2; y.position.y = .03; g.y = y; g.add(y, g.b = blob(.62)); T3.add(g); return g; });

/* ───────── 상태 ───────── */
const X2 = () => S.bq === 1, full = (a) => a.every(Boolean), allF = () => S.f.every((v) => v >= 0), g1F = () => S.w.every(full);
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (!g1F() ? null : S.rq !== 2 ? ['rq', 'rq'] : S.sq !== 0 ? ['sq', 'sq'] : S.wq !== 1 ? ['wq', 'wq'] : null) : S.g === 'g2' ? (A.run ? null : S.ht && !X2() ? ['bq', 'bq'] : S.xh && full(S.x) && S.xq !== 2 ? ['xq', 'xq'] : null) : !allF() ? null : S.pq !== 0 ? ['pq', 'pq'] : S.vq !== 2 ? ['vq', 'vq'] : S.hq !== 1 ? ['hq', 'hq'] : null);
const done = { g1: () => S.wq === 1, g2: () => S.xq === 2, g3: () => S.hq === 1 };
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const wP = (r, f) => at(WX[f], .35, WZ[r]), d1P = (r) => at(BX, 1.1, WZ[r]), dZ = () => 2.3, dX = (r) => (X2() ? TX[r] : -1.85), d2P = (r) => at(dX(r), 1.1, dZ()), tuP = (i) => at(TX[i], 1.75, 0), hwP = () => at(HX(), 1.9, 0);
const canB = () => !A.run && !Q() && (X2() ? S.x[3] && !S.xh : full(S.b) && !S.ht), mov = (i) => (X2() ? i === 3 : true);
const HM = (i) => (tall() ? [(i % 3 - 1) * 1.9, 0, i < 3 ? 1.95 : 4.3] : [(i - 2.5) * 1.55, 0, 2.3]), TP = (k) => (tall() ? [(k ? 1 : -1) * 1.95, 0, -1.2] : [(k ? 1 : -1) * 2.6, 0, -.7]), slt = (i) => { const k = S.f[i], n = FA.slice(0, i).filter((v) => v === k).length, p = TP(k); return [p[0] + (n - 1) * 1.04, .1, p[2] + (n === 1 ? -.55 : .35)]; }, foP = (i) => at(HM(i)[0], .35, HM(i)[2]), trP = (k) => at(TP(k)[0], .1, TP(k)[2]);
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4, r = 0) => lab.frame(f, { x: 8, y: t + tp, w: w - 16 - r, h: h - t - b - tp }, { snap, pitch: p });
  if (S.g === 'g1') return F({ x: T ? -1.4 : -1.5, y: .1, z: -.2, w: 8.4, h: T ? 5.4 : 4.9 }, T ? (Q() ? 484 : 300) : Q() ? 140 : 16, .85, T ? 40 : 26, T ? 0 : w * .25);
  if (S.g === 'g2') return F({ x: T ? -.95 : -.35, y: .45, z: .4, w: T ? 6.6 : 7.8, h: T ? 4.6 : 4.1 }, T ? (Q() ? 392 : 330) : Q() ? 150 : 40, .46, T ? 60 : 10, T ? 0 : w * .27);
  F({ x: 0, y: .3, z: T ? (Q() ? .2 : 1) : .6, w: T ? 7.6 : 10.4, h: T ? (Q() ? 5.2 : 7.2) : 4.6 }, Q() ? (T ? 340 : 150) : T ? 60 : 24, .62, T ? 60 : 20);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const nx = (a) => Math.max(0, a.findIndex((v) => !v)), rowM = (id, r, label, q) => ({ id, tab: 'g1', label, text: q, ok: () => full(S.w[r]), hint: () => H(() => d1P(r), () => wP(r, nx(S.w[r])), '스포이트를 같은 줄의 칸 위로 끌고 지나가요') });
const heatH = (i) => () => (A.run ? look(hwP, '10분 동안 색이 어떻게 달라지는지 지켜봐요') : H(() => tuP(i), hwP, '시험관을 뜨거운 물로 끌어 넣어요'));
const MISSIONS = [
  rowM('iod', 0, '녹말검출', '아이오딘 용액이 든 스포이트를 첫째 줄로 끌어, 네 음식에 모두 떨어뜨려 보세요'),
  rowM('biu', 1, '단백질검출', '단백질을 찾을 차례예요. 수산화 나트륨과 황산 구리 수용액을 둘째 줄에 떨어뜨려 보세요'),
  rowM('sud', 2, '지방검출', '지방을 찾을 차례예요. 수단 Ⅲ 용액을 셋째 줄에 떨어뜨려 보세요'),
  { id: 'riceQ', tab: 'g1', label: '쌀음료', text: '쌀 음료에서 찾은 영양소는 무엇인가요? 카드를 끌어 놓아 보세요', ok: () => S.rq === 2, hint: () => look(() => wP(1, 1), '쌀 음료 칸을 세로로 살펴봐요') },
  { id: 'soyQ', tab: 'g1', label: '두유', text: '두유에서 찾은 영양소는 무엇인가요? 카드를 끌어 놓아 보세요', ok: () => S.sq === 0, hint: () => look(() => wP(1, 2), '두유 칸을 세로로 살펴봐요') },
  { id: 'ctlQ', tab: 'g1', label: '비교', text: '영양소가 없는 증류수에도 시약을 떨어뜨린 까닭은 무엇일까요?', ok: () => S.wq === 1, hint: () => look(() => wP(1, 0), '증류수 칸은 시약을 넣어도 시약의 색만 보여요') },
  { id: 'ben', tab: 'g2', label: '베네딕트', text: '당을 찾을 차례예요. 베네딕트 용액을 시험관 4개에 떨어뜨려 보세요', ok: () => full(S.b), hint: () => H(() => d2P(3), () => tuP(nx(S.b)), '스포이트를 시험관 위로 끌고 지나가요') },
  { id: 'heat', tab: 'g2', label: '가열', text: '베네딕트 용액은 가열해야 색이 변해요. 시험관을 뜨거운 물에 넣어 보세요', ok: () => !!S.ht, hint: heatH(3) },
  { id: 'benQ', tab: 'g2', label: '당검출', text: '당이 들어 있는 음식은 무엇인가요? 카드를 끌어 놓아 보세요', ok: X2, hint: () => look(() => ({ x: (tuP(1).x + tuP(2).x) / 2, y: tuP(1).y }), '황적색으로 변한 시험관을 찾아봐요') },
  { id: 'xre', tab: 'g2', label: '음식X', text: '수수께끼 음식 X예요. 시약 4가지를 앞에 있는 시험관에 하나씩 떨어뜨려 보세요', ok: () => full(S.x), hint: () => H(() => d2P(nx(S.x)), () => tuP(nx(S.x)), '스포이트를 바로 뒤 시험관으로 끌어요') },
  { id: 'xheat', tab: 'g2', label: 'X가열', text: '음식 X에서 가열해야 하는 시험관은 어느 것일까요? 뜨거운 물에 넣어 보세요', ok: () => !!S.xh, hint: () => (A.run ? heatH(3)() : look(hwP, '시약 가운데 가열해야 색이 변하는 것이 있었어요. 그 시험관을 여기에 넣어요')) },
  { id: 'xQ', tab: 'g2', label: 'X의영양소', text: '음식 X에 들어 있는 영양소는 무엇인가요? 카드를 끌어 놓아 보세요', ok: () => S.xq === 2, hint: () => look(() => ({ x: (tuP(1).x + tuP(2).x) / 2, y: tuP(1).y }), '시약의 원래 색과 달라진 시험관을 찾아봐요') },
  ...[0, 1].map((k) => ({ id: ['eng', 'non'][k], tab: 'g3', label: ['에너지원', '조절·구성'][k], text: ['쌀밥, 달걀, 식용유의 영양소는 몸에서 에너지원으로 쓰일까요? 알맞은 쟁반에 놓아 보세요', '귤, 소금, 물의 영양소는 어떨까요? 알맞은 쟁반에 놓아 보세요'][k], ok: () => [0, 1, 2].every((i) => S.f[i + k * 3] >= 0), hint: () => { const i = [0, 1, 2].map((j) => j + k * 3).find((j) => S.f[j] < 0) ?? 0; return look(() => foP(i), FW[i]); } })),
  { id: 'proQ', tab: 'g3', label: '몸구성', text: '근육과 같은 몸을 주로 이루면서 에너지원으로도 쓰이는 영양소는 무엇일까요?', ok: () => S.pq === 0, hint: () => look(() => ({ x: (trP(0).x + trP(1).x) / 2, y: trP(0).y }), '에너지원 쟁반에 있는 영양소 가운데 하나예요') },
  { id: 'vitQ', tab: 'g3', label: '바이타민', text: '바이타민은 에너지원이 아닌데 왜 꼭 먹어야 할까요? 카드를 끌어 놓아 보세요', ok: () => S.vq === 2, hint: () => look(() => trP(1), '바이타민이 놓인 쟁반을 떠올려 봐요') },
  { id: 'watQ', tab: 'g3', label: '물의일', text: '물은 우리 몸의 약 60~70 %를 차지해요. 물이 꼭 필요한 까닭은 무엇일까요?', ok: () => S.hq === 1, hint: () => look(() => trP(1), '몸속에서 물질이 어떻게 옮겨 다니는지 생각해 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 색으로 찾기', name: '음식 속 영양소 찾기' }, { id: 'g2', tab: '2 음식 X', name: '당을 찾고 음식 X 알아내기' }, { id: 'g3', tab: '3 하는 일', name: '영양소가 하는 일' }];
const shell = new StageShell({
  unit: '22-2-6-1-01', title: '영양소', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ wells: S.w.flat().filter(Boolean).length, foodX: S.xq === 2 ? '단백질·당' : '', sorted: S.f.filter((v) => v >= 0).length }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, wells: S.w.flat().filter(Boolean).length, benedict: S.b.filter(Boolean).length, heating: !!A.run, heated: !!S.ht, foodXReagents: S.x.filter(Boolean).length, foodXHeated: !!S.xh, energyFoods: FD.filter((_, i) => S.f[i] === 0), otherFoods: FD.filter((_, i) => S.f[i] === 1) });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; enter(); }
function enter() { W.size(); lab.home(); A = fr(); WL.forEach((q, r) => q.forEach((o, f) => { o.k = S.w[r][f]; })); TU.forEach((v) => { v.k = -1; v.h = -1; v.p = null; }); FM.forEach((g) => { g.p = null; }); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); lab.R.shadowMap.needsUpdate = true; }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '<b>녹말</b>은 아이오딘 용액, <b>단백질</b>은 수산화 나트륨과 황산 구리 수용액, <b>지방</b>은 수단 Ⅲ 용액으로 찾아요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '음식 X는 <b>탈지우유</b>였어요. <b>당</b>은 베네딕트 용액을 넣고 가열하면 황적색으로 변해요. 녹말과 당은 모두 <b>탄수화물</b>이에요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '<b>탄수화물·단백질·지방</b>은 에너지원이고, <b>바이타민·무기염류·물</b>은 몸을 구성하거나 기능을 조절해요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); };

/* ───────── 사건 ───────── */
const wP_ = () => (tall() ? (S.g === 'g3' ? { x: W.W / 2, y: qS().y - 60 } : { x: W.W / 2, y: qS().y - 252 }) : { x: qS().x, y: qS().y - 72 });
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i !== Z.a) { wrong(); hi(wP_(), Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime(); if (q === 'bq') { A.sw = 1; TU.forEach((v) => { v.k = 0; v.h = 0; }); } }
function dripW(r, f) { if (S.w[r][f]) return; S.w[r][f] = 1; WL[r][f].k = 0; live = 1.6; sound.tap(); if (full(S.w[r])) sound.chime(); shell.clearBubbles(); push(); }
function dripT(r, i) { const a = X2() ? S.x : S.b; if (a[i]) return; if (X2() && r !== i) return; a[i] = 1; TU[i].k = 0; live = 1.6; sound.tap(); if (full(a)) sound.chime(); shell.clearBubbles(); push(); }
function heat() { A.run = { t: 0, x: X2() }; shell.clearBubbles(); sound.tap(); }
function put(i, k) { if (k !== FA[i]) { wrong(); hi({ x: trP(k).x, y: trP(k).y - 90 }, FW[i], 3800); return; } S.f[i] = k; if (allF()) sound.chime(); else sound.ding(); shell.clearBubbles(); }

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, L = lab.u; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i))));
  if (S.g === 'g1') return o(D1.map((_, r) => { const p = d1P(r); return Math.abs(x - p.x) < L * .42 && Math.abs(y - p.y) < L * .62 ? { n: 'r' + r, x: p.x, y: p.y + L * .4 } : null; }));
  if (S.g === 'g2') { if (A.run) return null; return o([...D2.map((_, r) => { const p = d2P(r); return (X2() || r === 3) && Math.abs(x - p.x) < L * .4 && y > p.y - L * .75 && y < p.y + L * 1.1 ? { n: 's' + r, x: p.x, y: p.y + L * .5 } : null; }), ...TU.map((_, i) => { const p = tuP(i); return Math.abs(x - p.x) < L * .36 && y > p.y - L * .3 && y < p.y + L * 1.6 ? { n: 't' + i, x: p.x, y: p.y } : null; })]); }
  return o(FM.map((_, i) => { const p = foP(i); return S.f[i] < 0 && Math.abs(x - p.x) < L * .7 && Math.abs(y - p.y) < L * .75 ? { n: 'f' + i, x: p.x, y: p.y } : null; }));
}
function grab(d) { live = .3; }
const near = (d, p, k) => Math.abs(d.x - p.x) < lab.u * k && Math.abs(d.y - p.y) < lab.u * k;
function move(d) { live = .3; const i = +d.n[1]; if (d.n[0] === 'r') { const f = WX.findIndex((_, f) => near(d, wP(i, f), .46)); if (f >= 0) dripW(i, f); } else if (d.n[0] === 's') { const k = TX.findIndex((_, k) => Math.abs(d.x - tuP(k).x) < lab.u * .36 && d.y < tuP(k).y + lab.u * .7); if (k >= 0) dripT(i, k); } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''); if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 72 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n[0] === 'r') { const r = WZ.findIndex((_, r) => r !== i && WX.some((_, f) => near(d, wP(r, f), .46))); if (still) hi({ x: d.x + 120, y: d.y - 60 }, '같은 줄의 칸 위로 끌고 지나가요', 2200); else if (r >= 0 && !full(S.w[i])) hi(wP(r, 1), `이 줄은 ${RT[r]}을 찾는 줄이에요. ${i + 1}째 줄에 떨어뜨려요`.replace('1째', '첫째').replace('2째', '둘째').replace('3째', '셋째'), 2800); }
  else if (n[0] === 's') { const k = TX.findIndex((_, k) => Math.abs(d.x - tuP(k).x) < lab.u * .36 && d.y < tuP(k).y + lab.u * .7); if (still) hi({ x: d.x, y: d.y - 130 }, '시험관 위로 끌고 가면 용액이 떨어져요', 2200); else if (X2() && k >= 0 && k !== i && !S.x[i]) hi(tuP(k), '시약을 섞지 않게 바로 뒤에 있는 시험관에 넣어요', 2600); }
  else if (n[0] === 't') { const p = hwP(), on = Math.abs(d.x - p.x) < lab.u * 1.3 && d.y < p.y + lab.u * 1.9; if (!on) { if (still) hi(tuP(i), canB() ? '시험관을 뜨거운 물로 끌어 넣어요' : S.g === 'g2' && !X2() && S.ht ? '이미 가열했어요' : '먼저 시약을 모두 떨어뜨려요', 2200); } else if (X2() && S.xh) hi(p, '이미 가열했어요', 1800); else if (!(X2() ? full(S.x) : full(S.b))) { wrong(); hi(p, '먼저 시약을 모두 떨어뜨려요', 2200); } else if (X2() && i !== 3) { wrong(); hi(p, ['①에서 아이오딘 용액은 가열하지 않고 썼어요', '①에서 이 시약은 가열하지 않고 썼어요', '①에서 수단 Ⅲ 용액은 가열하지 않고 썼어요'][i], 2800); } else if (canB()) heat(); }
  else if (n[0] === 'f') { const k = [0, 1].find((k) => { const p = trP(k); return Math.abs(d.x - p.x) < lab.u * 1.95 && Math.abs(d.y - p.y) < lab.u * 1.5; }); if (k !== undefined) put(i, k); else hi({ x: d.x, y: d.y - 70 }, '두 쟁반 가운데 알맞은 곳에 놓아요', 2000); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); } else if (A.run) return;
  else if (S.g === 'g1') { const r = S.w.findIndex((a) => !full(a)); if (r >= 0) dripW(r, nx(S.w[r])); }
  else if (S.g === 'g2') { const a = X2() ? S.x : S.b; if (!full(a)) dripT(X2() ? nx(a) : 3, nx(a)); else if (canB()) heat(); }
  else { const i = S.f.indexOf(-1); if (i >= 0) put(i, FA[i]); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const td = (h, s = '') => `<td style="padding:4px 7px;${s}">${h}</td>`, OK = (c) => `<b style="color:${c}">○</b>`, hx = (n) => '#' + n.toString(16).padStart(6, '0'), ord = ['단백질', '지방'];
function table() { const T = tall(), q = Q(), bn = S.g === 'g2', row = (t, r, on) => `<tr>${td(t, 'text-align:left')}${FO.map((_, f) => td(on(f) ? (HAS[f].includes(r) ? OK(hx(RPS[r])) : '–') : '')).join('')}</tr>`;
  tag('tb', T ? { x: W.W / 2, y: W.H - (q ? (bn ? 374 : 482) : 268) } : { x: W.W * .855, y: W.top + 24 }, 'name', `<table style="border-collapse:collapse;font-size:16px;font-weight:600"><tr style="color:#54655D">${td('찾는 영양소', 'text-align:left;font-size:15px')}${['증류수', '쌀음료', '두유', '식용유'].map((f) => td(f, 'font-size:14px;padding:4px 4px')).join('')}</tr>${T && q && bn ? '' : [0, 1, 2].map((r) => row(RT[r], r, (f) => S.w[r][f] && WL[r][f].k > .9)).join('')}${bn ? row('당', 3, () => S.ht) : ''}${T && q && bn ? '' : `<tr><td colspan="5" style="color:#54655D;font-size:14px;padding-top:5px">○ 색이 변함　– 시약 색 그대로<br>음식마다 대표 영양소만 나타냈어요</td></tr>`}</table>`); }
function dropAt(g, p, L, dt, hd) { if (!g.p) { g.p = 1; g.position.set(...p); } const k = hd ? 40 : 10; g.position.set(damp(g.position.x, p[0], k, dt), damp(g.position.y, p[1], k, dt), damp(g.position.z, p[2], k, dt)); if (Math.abs(g.position.x - p[0]) + Math.abs(g.position.y - p[1]) > .02) live = Math.max(live, .1); }
function sWell(V_, d, dt, idle) {
  const q = Q(), T = tall(), nr = S.w.findIndex((a) => !full(a));
  WL.forEach((a, r) => a.forEach((o, f) => { const to = S.w[r][f]; if (o.k < to) { o.k = Math.min(1, o.k + dt / 1.3); live = Math.max(live, .1); } if (!to) o.k = 0; const u = o.k / .22; o.dr.visible = !!to && u < 1; if (o.dr.visible) o.dr.position.y = .95 - u * u * .6; const p = HAS[f].includes(r); o.m.color.copy(mix(FC[f], p ? RPS[r] : mix(FC[f], RNG[r], .62), clamp((o.k - .22) / .6, 0, 1))); }));
  D1.forEach((g, r) => { const hd = d && d.n === 'r' + r; let p = [BX, .12, WZ[r]]; if (hd) { const c = lab.pick(d.x, d.y, WZ[r] + .2); p = [c.x, Math.max(.55, c.y + .15), WZ[r] + .2]; } dropAt(g, p, 0, dt, hd); const on = !q && (idle || hd) && !full(S.w[r]); g.y.color.set(on ? YE : 0x8C9893); g.y.emissive.set(on ? 0x4A3208 : 0); });
  FO.forEach((t, f) => tag('f' + f, at(WX[f], .5, -2.95), T && q ? 'name' : 'pill', t, T && q ? -26 : -34)); RN.forEach((t, r) => { if (r < 3 && !(T && q)) tag('r' + r, at(BX - (T ? .9 : .98), .35, WZ[r]), 'name', `<span style="font-size:${T ? 14 : 15}px">${['아이오딘<br>용액', T ? '수산화<br>나트륨 +<br>황산 구리' : '수산화 나트륨<br>+ 황산 구리', '수단 Ⅲ<br>용액'][r]}</span>`, T && r === 1 ? -34 : -24); }); table();
}
function sTube(V_, d, dt, idle) {
  const q = Q(), T = tall(), x2 = X2(), R = A.run, hd = d && d.n[0] === 't' ? +d.n[1] : -1, a = x2 ? S.x : S.b; if (R) { R.t += dt; live = Math.max(live, .1); if (R.t > 5.2) { if (R.x) S.xh = 1; else S.ht = 1; A.run = null; sound.chime(); talk(); push(); } }
  HP.position.set(HX(), 0, 0); BK.put(HX(), .5, 0); BB.tick(dt, .9, .35); STM.position.set(HX(), 1.5, 0); STM.tick(dt, .6); HP.heat(.6); A.fc = ((A.fc || 0) + 1) % (W.low ? 3 : 2); if (!A.fc) live = Math.max(live, .001);
  const ti = R ? clamp((R.t - 1) / 3.2, 0, 1) : 0;
  TU.forEach((v, i) => { const mine = mov(i), c4 = [[-.36, -.36], [.36, -.36], [-.36, .36], [.36, .36]][i]; let p = [TX[i], TB_, 0], k = 8; if (R && mine && R.t < 4.4) p = R.t < .5 ? [HX() + (x2 ? 0 : c4[0]), 2.1, x2 ? 0 : c4[1]] : [HX() + (x2 ? 0 : c4[0]), .62, x2 ? 0 : c4[1]]; else if (R && mine) p = R.t < 4.8 ? [HX() + (x2 ? 0 : c4[0]), 2.1, 0] : p; else if (hd >= 0 && canB() && (x2 ? i === hd : true)) { const c = lab.pick(d.x, d.y, .9); p = [c.x + (x2 ? 0 : c4[0]), Math.max(TB_, c.y - TH + .1), .9 + (x2 ? 0 : c4[1])]; k = 24; } if (!v.p) v.p = p; v.p = v.p.map((s, j) => damp(s, p[j], k, dt)); v.put(...v.p); if (Math.abs(v.p[0] - p[0]) + Math.abs(v.p[1] - p[1]) > .02) live = Math.max(live, .1);
    if (v.k < 0) v.k = a[i]; if (v.h < 0) v.h = x2 ? S.xh : S.ht; if (a[i] && v.k < 1) { v.k = Math.min(1, v.k + dt / 1.3); live = Math.max(live, .1); } const r = x2 ? i : 3, has = x2 ? XH.includes(r) : HAS[i].includes(3), base = x2 ? 0xF7F4EA : FC[i]; if (R && mine) v.h = ti; else if (!R) v.h = (x2 ? S.xh && i === 3 : S.ht) ? 1 : 0;
    const kk = clamp((v.k - .22) / .6, 0, 1), ng = mix(base, RNG[r], .72); let col = r === 3 ? ng : has ? new THREE.Color(RPS[r]) : ng; if (r === 3 && has) col = v.h < .5 ? mix(RNG[3], 0x5AA25A, v.h * 2) : mix(0x5AA25A, RPS[3], v.h * 2 - 1); v.sol.material.color.copy(mix(base, col, kk)); v.sol.scale.y = .8 + kk * .14; const m = DR[i], u = v.k / .22; m.visible = !!a[i] && u < 1 && !R; m.material.color.set(RNG[r]); if (m.visible) m.position.set(TX[i], 1.95 - u * u * 1, 0); v.rg.visible = !!(idle && canB() && (!x2 || true));
    if (!R && hd < 0 && !x2) tag('t' + i, at(TX[i], 0, .5), 'name', FO[i], 2); });
  if (x2) tag('xx', at(-1.85, 2.05, 0), 'pill', '음식 X', -40);
  D2.forEach((g, r) => { const vis = !!(x2 || r === 3), h = d && d.n === 's' + r; g.visible = B2[r].visible = vis; if (!vis) return; const X = dX(r); B2[r].position.set(X, 0, dZ()); let p = [X, .12, dZ()]; if (h) { const c = lab.pick(d.x, d.y, .5); p = [c.x, Math.max(.6, c.y - .1), .5]; const k = TX.findIndex((_, k) => Math.abs(d.x - tuP(k).x) < lab.u * .36 && d.y < tuP(k).y + lab.u * .7); if (k >= 0) p = [TX[k], 2.02, 0]; } dropAt(g, p, 0, dt, h); const on = !q && !R && (idle || h) && !(x2 ? a[r] : full(a)); g.y.color.set(on ? YE : 0x8C9893); g.y.emissive.set(on ? 0x4A3208 : 0); if (!q || !T) tag('d' + r, at(X, 0, dZ() + .3), 'name', x2 ? ['아이오딘<br>용액', T ? '수산화<br>나트륨 +<br>황산 구리' : '수산화 나트륨<br>+ 황산 구리', '수단 Ⅲ<br>용액', '베네딕트<br>용액'][r] : `${RN[3]} <small>포도당 같은 당을 찾아요</small>`, 0); });
  tag('hw', at(HX(), 0, 1.1), 'name', R ? `뜨거운 물에서 <b>${Math.round(ti * 10)}분</b>` : '뜨거운 물 <small>약 90 ℃</small>', 0);
  if (x2) { const rs = (r) => (S.x[r] && TU[r].k > .9 && (r < 3 || S.xh) ? (XH.includes(r) ? `${OK(hx(RPS[r]))} ${CN[r]}` : '– 시약 색 그대로') : ''); if (T && q) tag('tb', { x: W.W / 2, y: W.H - 374 }, 'name', `<table style="border-collapse:collapse;font-size:16px;font-weight:600"><tr style="color:#54655D">${['녹말', '단백질', '지방', '당'].map((t) => td(t)).join('')}</tr><tr>${RT.map((_, r) => td(rs(r))).join('')}</tr></table>`); else tag('tb', T ? { x: W.W / 2, y: W.H - (q ? 470 : 268) } : { x: W.W * .855, y: W.top + 24 }, 'name', `<table style="border-collapse:collapse;font-size:16px;font-weight:600"><tr>${td('찾는 영양소', 'text-align:left;font-size:15px;color:#54655D')}${td('음식 X', 'min-width:120px;color:#54655D')}</tr>${RT.map((t, r) => `<tr>${td(['녹말', '단백질', '지방', '당'][r], 'text-align:left')}${td(rs(r))}</tr>`).join('')}</table>`); } else table();
}
function sFood(V_, d, dt, idle) {
  const q = Q(), T = tall(); TRY.forEach((g, k) => { const p = TP(k); g.position.set(p[0], 0, p[2]); g.scale.setScalar(T ? 1 : 1.05); tag('y' + k, at(p[0], .1, p[2] - 1.7), 'pill', TN[k], -56); });
  FM.forEach((g, i) => { const hd = d && d.n === 'f' + i, on = S.f[i] >= 0; let to = on ? slt(i) : HM(i), k = 9; if (hd) { const c = lab.pick(d.x, d.y, HM(i)[2] * .6); to = [c.x, Math.max(.2, c.y - .2), HM(i)[2] * .6]; k = 40; } if (!g.p) { g.p = 1; g.position.set(...to); } const mv = Math.abs(g.position.x - to[0]) + Math.abs(g.position.y - to[1]) + Math.abs(g.position.z - to[2]); g.position.set(damp(g.position.x, to[0], k, dt), damp(g.position.y, to[1], k, dt), damp(g.position.z, to[2], k, dt)); if (mv > .02) { live = Math.max(live, .1); lab.R.shadowMap.needsUpdate = true; } g.scale.setScalar(on ? .85 : 1.05); g.y.visible = !on && !q && (idle || !!hd); g.b.visible = !on && !hd;
    if (!hd && !on) tag('n' + i, at(HM(i)[0], 0, HM(i)[2] + .6), 'name', i === 5 ? '물' : `${FD[i]} <small>${NU[i]}</small>`, 0); });
  [0, 1].forEach((k) => { const L = [0, 1, 2].map((j) => j + k * 3).filter((i) => S.f[i] >= 0); if (!L.length) return; const hide = (i) => (i === 1 && S.pq !== 0) || (i === 3 && S.vq !== 2) || (i === 5 && S.hq !== 1), p = TP(k); tag('l' + k, at(p[0], 0, p[2] + 1.55), 'name', `<div style="text-align:left;font-size:${T ? 15 : 16}px;line-height:1.5">${L.map((i) => `<b>${NU[i]}</b> <small style="margin:0">${hide(i) ? '하는 일 ?' : NF[i]}</small>`).join('<br>')}</div>`, 0); });
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  frame(); T1.visible = S.g === 'g1'; T2.visible = S.g === 'g2'; T3.visible = S.g === 'g3'; [...TU, BK].forEach((v) => { v.visible = S.g === 'g2'; }); ({ g1: sWell, g2: sTube, g3: sFood })[S.g](V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; if (live > 0) lab.R.shadowMap.needsUpdate = true; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, wP, d1P, d2P, tuP, hwP, foP, trP } };   // 자동 점검용
