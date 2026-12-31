// 주기율표 — ① 원소 블록 배치하기 ② 원소를 물에 넣어 보고 무리 짓기 ③ 자리로 성질 추리하기 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, bowl, glassMat, rnd, Steam } from '../../lib/lab3d.js';
import { NM, SY, place, state, kind, USE, SAM, LOOSE } from './data.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const QZ = {
  rule: { t: ['이름의 가나다 차례', '양성자 수의 차례', '발견된 차례'], a: 1, w: ['수소 다음은 헬륨, 리튬이에요. 가나다 차례가 아니에요', '', '블록에는 발견된 때가 적혀 있지 않아요. 블록의 수를 봐요'] },
  where: { t: ['같은 가로줄(주기)', '같은 세로줄(족)', '표 전체에 흩어져 있어요'], a: 1, w: ['리튬, 나트륨, 칼륨이 놓인 자리를 이어 봐요. 가로인가요, 세로인가요?', '', '색칠된 블록끼리 이어 봐요. 줄을 이루고 있어요'] },
  rb: { t: ['아무 변화가 없을 거예요', '물과 반응할 거예요', '짐작할 수 없어요'], a: -1 },
};
const TRY = 6, RB = 6, fresh = () => ({ g: 'g1', pl: 0, rl: -1, all: 0, mg: 1, r1: 0, n1: 0, ts: 0, so: [-1, -1, -1, -1, -1, -1], wh: -1, vw: 0, qr: -1, rt: 0, x1: 0, x2: 0, hl: 0 });
/* pl: 자리를 찾은 블록(비트), rl: 규칙 카드, all: 118개를 모두 보임, mg: 돋보기가 놓인 원소, r1·n1: 찾기, ts: 물에 넣어 본 시료(비트), so: 무리(0 반응함, 1 반응하지 않음), wh: 자리 카드, vw: 다 끝낸 뒤 1 실험대·0 주기율표, qr: 루비듐 예상, rt: 루비듐을 넣어 봄, x1·x2: 숨은 원소, hl: 색으로 보기 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, jt: 0, rx: null, pop: S.all ? 9 : 0, fly: 9, seen: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const L20 = LOOSE, has = (z) => { const i = L20.indexOf(z); return i < 0 || !!(S.pl & (1 << i)); }, jong = (t) => (t.charCodeAt(t.length - 1) - 0xAC00) % 28;   // 받침 번호

/* ───────── 주기율표 판 ───────── */
const CW = .78, CH = .62, HX = .44, HY = .4, GP = .2, BW = HX + 18 * CW + .1, BHt = HY + 9 * CH + GP + .1, AW = 150, AH = 120, PX = AW / CW, BD = new THREE.Group(); lab.add(BD);
const cx = (c) => -BW / 2 + HX + (c - .5) * CW, cy = (r) => BHt / 2 - HY - (r - .5) * CH - (r > 7 ? GP : 0), PL = [null, ...Array.from({ length: 118 }, (_, i) => place(i + 1))];
const AT = document.createElement('canvas'); AT.width = Math.round(BW * PX); AT.height = Math.round(BHt * PX); const ac = AT.getContext('2d'), atx = new THREE.CanvasTexture(AT); atx.colorSpace = THREE.SRGBColorSpace; atx.anisotropy = 8;
const TINT = ['#FBFCF8', '#F7C3B5', '#BBD6F7', '#BFE3D4'];
/** 원소 칸 하나: (x, y)는 왼쪽 위 */
function cell(c, z, x, y, w, h, col, big) {
  c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, w * .07); c.fill(); c.fillStyle = '#20312A'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = FN(h * (big ? .24 : .33), 700); c.fillText(z, x + w * .07, y + h * (big ? .17 : .21)); c.textAlign = 'center'; c.font = FN(h * (big ? .42 : .46), 700); c.fillText(SY[z], x + w / 2 + (big ? 0 : w * .06), y + h * (big ? .47 : .58)); if (!big) return; c.font = FN(h * .22, 600); c.fillText(NM[z], x + w / 2, y + h * .82, w * .94);
}
const hues = (z) => { const q = PL[z], i = SAM.findIndex((s) => s[0] === z); if (S.g === 'g2' && i >= 0 && i < 6 && S.so[i] >= 0) return S.so[i] ? 2 : 1; switch (S.hl) { case 1: return q.g === 1 && !q.f ? 3 : 0; case 2: return q.g === 18 ? 3 : 0; case 3: return state(z) === '기체' ? 3 : 0; case 4: return state(z) === '액체' ? 3 : 0; case 5: return kind(z) === '금속' ? 3 : 0; case 6: return kind(z) === '비금속' ? 3 : 0; default: return 0; } }, HL = ['그대로', '1족', '18족', '기체', '액체', '금속', '비금속'];
let akey = '';
function atlas() {
  const T = tall(), k = [S.all, S.pl, S.hl, S.g, S.so.join(''), T].join(); if (k === akey) return; akey = k; ac.clearRect(0, 0, AT.width, AT.height); const u = PX, X = (x) => (x + BW / 2) * u, Y = (y) => (BHt / 2 - y) * u; ac.fillStyle = '#F3F8F5'; ac.textAlign = 'center'; ac.textBaseline = 'middle'; ac.font = FN(T ? 60 : 44, 700);
  for (let c = 1; c <= 18; c++) ac.fillText(c, X(cx(c)), HY * u * .52); for (let r = 1; r <= (S.all ? 7 : 4); r++) ac.fillText(r, HX * u * .48, Y(cy(r)));
  for (let z = 1; z <= 118; z++) { const q = PL[z], w = CW * u * .93, h = CH * u * .92, x = X(cx(q.col)) - w / 2, y = Y(cy(q.row)) - h / 2; if (!has(z)) { ac.setLineDash([12, 9]); ac.strokeStyle = '#D6E8E1'; ac.lineWidth = 5; ac.beginPath(); ac.roundRect(x + 4, y + 4, w - 8, h - 8, 10); ac.stroke(); ac.setLineDash([]); ac.fillStyle = '#D6E8E1'; ac.font = FN(58, 700); ac.textAlign = 'center'; ac.fillText('?', x + w / 2, y + h / 2); } else if (S.all || z <= 20) cell(ac, z, x, y, w, h, TINT[hues(z)], !T); }
  if (S.all) { ac.fillStyle = '#D6E8E1'; ac.font = FN(32, 600); ac.textAlign = 'center'; for (const [r, t] of [[6, '57~71'], [7, '89~103']]) ac.fillText(t, X(cx(3)), Y(cy(r))); }
  atx.needsUpdate = true; lab.R.shadowMap.needsUpdate = true; lab.touch(600);
}
const BLK = new THREE.InstancedMesh(new THREE.BoxGeometry(CW * .93, CH * .92, .14), mat(0xDDE6DF, { roughness: .5 }), 118), FACE = mesh(new THREE.PlaneGeometry(BW, BHt), new THREE.MeshStandardMaterial({ map: atx, transparent: true, roughness: .55, envMapIntensity: .5 }), 0, 0, .215); BLK.castShadow = BLK.receiveShadow = true; BLK.frustumCulled = false; FACE.renderOrder = 1;
{ const b = mesh(new THREE.BoxGeometry(BW + .3, BHt + .3, .14), mat(0x2C6B5B, { roughness: .6 })), f = mat(0xB98650, { roughness: .6 }); BD.add(b, BLK, FACE); for (const d of [-1, 1]) BD.add(mesh(new THREE.BoxGeometry(BW + .6, .16, .26), f, 0, d * (BHt / 2 + .2)), mesh(new THREE.BoxGeometry(.16, BHt + .56, .26), f, d * (BW / 2 + .22))); b.receiveShadow = true; }
const SHF = mesh(new THREE.BoxGeometry(9.6, .12, .9), mat(0xB98650, { roughness: .6 }), 0, -1.86, .55); SHF.castShadow = SHF.receiveShadow = true; BD.add(SHF); BD.rotation.x = -.1; BD.position.set(0, BHt / 2 + .25, -1.2);
const mm = new THREE.Matrix4(), v0 = new V3(), q0 = new THREE.Quaternion(), v1 = new V3(), loc = (x, y, z = .2) => { BD.updateMatrixWorld(); v0.set(x, y, z).applyMatrix4(BD.matrixWorld); return at(v0.x, v0.y, v0.z); }, cP = (z) => loc(cx(PL[z].col), cy(PL[z].row));
/** 화면 점에 가장 가까운 원소 */
const near = (x, y, max = 1e9) => { let b = 0, d = max; for (let z = 1; z <= 118; z++) { const p = cP(z), q = Math.hypot((p.x - x) / CW, (p.y - y) / CH) * .7; if (q < d) { d = q; b = z; } } return b; };
/** 손에 들 수 있는 원소 블록 */
function tile(z, col = TINT[0]) { const g = new THREE.Group(), t = tex(360, 286, (c) => { c.fillStyle = col; c.fillRect(0, 0, 360, 286); cell(c, z, 0, 0, 360, 286, col, 1); }); g.add(mesh(new THREE.BoxGeometry(CW * .93, CH * .92, .14), mat(0xDDE6DF)), mesh(new THREE.PlaneGeometry(CW * .93, CH * .92), new THREE.MeshStandardMaterial({ map: t, roughness: .5, envMapIntensity: .5 }), 0, 0, .072)); const r = mesh(new THREE.BoxGeometry(CW * .93 + .1, CH * .92 + .1, .1), yel(), 0, 0, -.01); g.r = r; g.add(r); sh(g); g.z_ = z; return g; }
const LS = L20.map((z) => { const g = tile(z); BD.add(g); return g; }), lsX = (i) => (i - 2.5) * 1.5, lsP = (i) => loc(lsX(i), -1.45, .75);

/* ───────── 실험대 ───────── */
const LB = new THREE.Group(); lab.add(LB); const TK = bowl(1.75, 1.35, { liquid: 0x74BCE0 }); LB.add(TK); lab.vessels.includes(TK) || lab.vessels.push(TK); if (TK.blob) LB.add(TK.blob); const TKB = TK.blob;
const silver = new THREE.MeshStandardMaterial({ color: 0xDDE3E6, metalness: .75, roughness: .34, flatShading: true }), LUMP = (() => { const g = new THREE.IcosahedronGeometry(.2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .16 * Math.sin(p.getX(i) * 31 + p.getY(i) * 17); p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * .75, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
const SG = SAM.map(([z, metal]) => {   // 시료: 석유 속 금속 조각 / 유리병 속 기체
  const g = new THREE.Group(), it = new THREE.Group(); if (metal) { const pr = [[0, 0], [.42, 0], [.46, .05], [.46, .74], [.36, .86], [.36, .98]]; for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(lathe(pr, 40), glassMat({ side: s, min: .05 })); m.renderOrder = s === THREE.BackSide ? 2 : 8; g.add(m); } const oil = mesh(new THREE.CylinderGeometry(.43, .43, .55, 40), new THREE.MeshPhysicalMaterial({ color: 0xE9C46A, transparent: true, opacity: .45, roughness: .1, depthWrite: false }), 0, .3); oil.renderOrder = 4; g.add(oil); it.add(mesh(LUMP, silver)); it.position.y = .2; }
  else { const pr = [[0, 0], [.2, 0], [.44, .16], [.5, .42], [.42, .68], [.16, .86], [.14, 1.12]]; for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(lathe(pr, 40), glassMat({ side: s, min: .06, edge: .9 })); m.renderOrder = s === THREE.BackSide ? 5 : 8; it.add(m); } it.add(mesh(new THREE.CylinderGeometry(.15, .13, .2, 24), mat(0x9A6B43, { roughness: .9 }), 0, 1.16)); }
  const y = mesh(new THREE.TorusGeometry(.54, .045, 10, 48), yel(), 0, .03); y.rotation.x = Math.PI / 2; g.y = y; g.it = it; g.add(it, y, blob(.7)); sh(it); g.metal = metal; LB.add(g); return g;
});
const LMP = mesh(LUMP, silver.clone()); LMP.castShadow = true; const BUB = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xFFFFFF, transparent: true, opacity: .7, roughness: .1, depthWrite: false }), 90); BUB.renderOrder = 6; BUB.frustumCulled = false; const STM = new Steam(12, .5); STM.position.set(0, .9, 0);
const FT = tex(64, 96, (c) => { const g = c.createRadialGradient(32, 62, 2, 32, 56, 38); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(32, 2); c.bezierCurveTo(40, 34, 60, 44, 56, 68); c.bezierCurveTo(52, 94, 12, 94, 8, 68); c.bezierCurveTo(4, 44, 24, 34, 32, 2); c.fill(); }), FLA = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FT, transparent: true, depthWrite: false, blending: THREE.NormalBlending })); s.renderOrder = 11; LB.add(s); return s; }), GL = new THREE.PointLight(0xD9A8FF, 0, 6); LB.add(LMP, BUB, STM, GL);
const SCR = mesh(new THREE.BoxGeometry(4.6, 2.5, .05), glassMat({ min: .05, edge: .25 }), 0, 1.4, 2.05); SCR.renderOrder = 12; const SCF = new THREE.Group(); { const m = mat(0x54736A, { roughness: .5 }); for (const d of [-1, 1]) SCF.add(mesh(new THREE.BoxGeometry(.09, 2.6, .1), m, d * 2.32, 1.38, 2.05), mesh(new THREE.BoxGeometry(.16, .12, .7), m, d * 2.32, .06, 2.05)); SCF.add(mesh(new THREE.BoxGeometry(4.7, .09, .1), m, 0, 2.66, 2.05)); sh(SCF); } LB.add(SCR, SCF);
/* 무리 짓기 */
const ST = new THREE.Group(); lab.add(ST); const TRY_ = [0, 1].map((i) => { const g = new THREE.Group(), w = mat(i ? 0x8FB6E8 : 0xEFA08C, { roughness: .6 }); g.add(mesh(new THREE.BoxGeometry(4.4, .1, 2.3), w, 0, .05)); for (const d of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(4.4, .3, .1), w, 0, .15, d * 1.15), mesh(new THREE.BoxGeometry(.1, .3, 2.4), w, d * 2.2, .15)); sh(g); ST.add(g); return g; });
const SK = SAM.slice(0, 6).map(([z]) => { const g = tile(z); ST.add(g); return g; }), MIX = [4, 0, 2, 5, 1, 3];   // MIX: 섞은 차례(시료 번호 → 자리)
const surf = .92, HM = [];
/** 시료 자리: 마지막 자유 실험에서는 7개, 루비듐만 넣을 때는 1개, 처음에는 6개 */
function samPlace() {
  const T = tall(), all = S.g === 'g3' && S.vw, L = [0, 1, 2, RB, 3, 4, 5]; SAM.forEach((_, i) => { const k = all ? L.indexOf(i) : i, p = i === RB && !all ? (T ? [-2.4, 0, 3.6] : [-3.6, 0, .6]) : T ? [all ? (k - 3) * 1.07 : (i - 2.5) * 1.22, 0, 4.3] : all && (i < 3 || i === RB) ? [-5.85 + k * 1.1, 0, .7] : i < 3 ? [-5.7 + i * 1.35, 0, .7] : [3 + (i - 3) * 1.35, 0, .7]; SG[i].position.set(...p); HM[i] = SG[i].position.clone(); });
}
function place_() {
  const T = tall(); TK.put(0, 0, 0); TK.lv = surf; TKB.position.set(0, .006, 0); samPlace();
  TRY_.forEach((g, i) => { g.position.set((i ? 1 : -1) * (T ? 1.78 : 2.6), 0, T ? -.4 : -.6); g.scale.setScalar(T ? .76 : 1); });
  const s = T ? 1.9 : 1.05; LS.forEach((g) => { g.s0 = s; }); SHF.scale.x = T ? 1.4 : 1;
}

/* ───────── 상태 ───────── */
const placed = () => S.pl === 63, tested = () => S.ts === 63, sorted = () => S.so.every((v) => v >= 0);
const view = () => (A.jt ? (A.sj ? 'sort' : 'lab') : A.rb ? 'lab' : view0()), view0 = () => (S.g === 'g1' ? 'board' : S.g === 'g2' ? (S.wh === 1 ? (S.vw ? 'lab' : 'board') : !tested() ? 'lab' : sorted() ? 'board' : 'sort') : S.qr >= 0 && (!S.rt || S.vw) ? 'lab' : 'board');
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (placed() && S.rl !== 1 ? ['rule', 'rl'] : null) : S.g === 'g2' ? (view() === 'board' && S.wh !== 1 ? ['where', 'wh'] : null) : S.qr < 0 ? ['rb', 'qr'] : null);
const done = { g1: () => !!S.n1, g2: () => S.wh === 1, g3: () => !!S.x2 }, lens = () => view() === 'board' && !!S.all && !Q() && (S.g !== 'g2' || S.wh === 1), chips = () => lens() && (done[S.g]() || S.g === 'g1'), swOn = () => (S.g === 'g2' && S.wh === 1) || (S.g === 'g3' && !!S.rt && !A.rb);
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const samP = (i) => { const p = HM[i]; return at(p.x, SG[i].metal ? .35 : .5, p.z); }, tkP = () => at(0, surf, 0), skP = (i) => { const p = SK[i].position; return at(p.x, p.y, p.z); }, tryP = (i) => at(TRY_[i].position.x, .2, TRY_[i].position.z), hlP = (i) => { const w = tall() ? 100 : 104, n = 7, W2 = W.W / 2 + (tall() ? 0 : swOn() ? -110 : 0); return { x: W2 + (i - 3) * (w + 5), y: W.H - (tall() ? 90 : 34), w, h: 44 }; }, swP = () => (view() !== 'board' || tall() ? { x: W.W / 2, y: W.H - 34, w: 220, h: 46 } : { x: W.W / 2 + 415, y: W.H - 34, w: 210, h: 44 });
const skHome = (i) => { const k = MIX[i], T = tall(); return S.so[i] < 0 ? [(k - 2.5) * (T ? 1.16 : 1.5), .52, T ? 2.6 : 2] : (() => { const L = S.so.map((v, j) => [v, j]).filter((q) => q[0] === S.so[i]).map((q) => q[1]), j = L.indexOf(i), g = TRY_[S.so[i]].position, s = T ? .76 : 1; return [g.x + ((j % 3) - 1) * 1.36 * s, .5 * s + .12, g.z + .1 + (j > 2 ? .6 : 0)]; })(); };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4) => lab.frame(f, { x: 8, y: t + tp, w: w - 16, h: h - t - b - tp }, { snap, pitch: p }), q = Q() ? (T ? 300 : 146) : 0, v = view(), by = BD.position.y;
  if (v === 'board') return S.all ? F({ x: 0, y: by - .05, z: -1, w: BW + (T ? .3 : 1), h: BHt + .8 }, q || (chips() || swOn() ? (T ? 130 : 66) : 20), .06, T ? 200 : 4) : F({ x: 0, y: by + (T ? .4 : .85), z: -1, w: BW + (T ? .3 : .8), h: T ? 6 : 4.9 }, q || 16, .06, T ? 40 : 4);
  if (v === 'sort') return F(T ? { x: 0, y: .7, z: .8, w: 7.6, h: 5 } : { x: 0, y: .6, z: .6, w: 12, h: 4.4 }, T ? 60 : 30, .5);
  F(T ? { x: 0, y: .9, z: 1.6, w: 7.7, h: 5.4 } : { x: 0, y: 1.25, z: .4, w: 13, h: 4.3 }, swOn() ? 76 : 40, T ? .3 : .22);
}
W.onSize = () => { place_(); frame(true); akey = ''; lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), mg = (z, t) => H(() => cP(S.mg), () => cP(z), t), btnH = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'click', text });
const mgL = (z, t) => (view() === 'lab' ? btnH(swP, '여기를 눌러 주기율표로 돌아가요') : mg(z, t)), inLab = (f) => () => (view() === 'lab' ? f() : swOn() ? btnH(swP, '여기를 눌러 실험대로 가요') : look(() => ({ x: W.W / 2, y: W.H / 2 }), '화면을 살펴봐요')), nextS = (a, b) => { for (let i = a; i < b; i++) if (!(S.ts & (1 << i))) return i; return a; };
const MISSIONS = [
  { id: 'place', tab: 'g1', label: '블록놓기', text: '선반의 원소 블록을 주기율표의 빈칸 가운데 알맞은 자리에 놓아 보세요', ok: placed, hint: () => { const i = Math.max(0, L20.findIndex((_, k) => !(S.pl & (1 << k)))); return H(() => lsP(i), () => loc(0, cy(2)), '블록 왼쪽 위의 수를 보고, 이웃한 블록의 수와 이어지는 빈칸을 찾아요'); } },
  { id: 'rule', tab: 'g1', label: '배치규칙', text: '원소는 어떤 차례로 놓여 있나요? 표를 살펴보고 알맞은 카드를 놓아 보세요', ok: () => S.rl === 1, hint: () => look(() => cP(11), '왼쪽에서 오른쪽으로 갈수록 무엇이 하나씩 커지는지 봐요') },
  { id: 'row', tab: 'g1', label: '주기와족', text: '가로줄은 주기, 세로줄은 족이에요. 돋보기를 옮겨 3주기 17족 원소를 찾아보세요', ok: () => !!S.r1, hint: () => mg(S.mg === 7 ? 8 : 7, '왼쪽의 수는 주기, 위쪽의 수는 족이에요. 돋보기를 끌어요') },
  { id: 'num', tab: 'g1', label: '79번찾기', text: '이번에는 원자 번호 79번 원소를 찾아보세요. 우리가 잘 아는 물질이에요', ok: () => !!S.n1, hint: () => mg(S.mg === 26 ? 29 : 26, '원자 번호는 블록 왼쪽 위에 있어요. 돋보기를 끌어 79번을 찾아요') },
  { id: 'metal', tab: 'g2', label: '금속넣기', text: '석유 속에 보관하는 리튬, 나트륨, 칼륨 조각을 하나씩 물에 넣어 보세요', ok: () => (S.ts & 7) === 7, hint: inLab(() => H(() => samP(nextS(0, 3)), tkP, '금속 조각을 물이 든 그릇으로 끌어요')) },
  { id: 'gas', tab: 'g2', label: '기체넣기', text: '이번에는 헬륨, 네온, 아르곤 기체가 든 병을 하나씩 물속에 넣어 보세요', ok: () => (S.ts & 56) === 56, hint: inLab(() => H(() => samP(nextS(3, 6)), tkP, '기체가 든 병을 물이 든 그릇으로 끌어요')) },
  { id: 'sort', tab: 'g2', label: '무리짓기', text: '물에 넣었을 때 어땠는지 떠올려 원소 블록 6개를 두 무리로 나누어 보세요', ok: sorted, hint: () => { const i = MIX.map((_, k) => k).find((k) => S.so[k] < 0) ?? 0; return H(() => skP(i), () => ({ x: W.W / 2, y: tryP(0).y }), '블록을 끌어 두 상자 가운데 알맞은 곳에 놓아요'); } },
  { id: 'where', tab: 'g2', label: '자리보기', text: '성질이 비슷한 원소들은 주기율표의 어디에 모여 있나요? 카드를 놓아 보세요', ok: () => S.wh === 1, hint: () => look(() => cP(11), '같은 색 블록끼리 이어 봐요') },
  { id: 'rb', tab: 'g3', label: '성질예상', text: '루비듐(Rb)은 1족 5주기 원소예요. 물에 넣으면 어떻게 될까요? 예상한 카드를 놓아 보세요', ok: () => S.qr >= 0, hint: () => look(() => cP(37), '루비듐과 같은 세로줄에 있는 원소들을 떠올려 봐요') },
  { id: 'test', tab: 'g3', label: '예상확인', text: '루비듐 조각을 물에 넣어 예상이 맞는지 확인해 보세요', ok: () => !!S.rt, hint: inLab(() => H(() => samP(RB), tkP, '루비듐 조각을 물이 든 그릇으로 끌어요')) },
  { id: 'x1', tab: 'g3', label: '숨은원소1', text: '숨은 원소: 실온에서 기체이고 다른 물질과 거의 반응하지 않아요. 5주기에 있어요. 돋보기로 찾아보세요', ok: () => !!S.x1, hint: () => mgL(S.mg === 46 ? 45 : 46, '5주기를 따라가며, 헬륨·네온·아르곤과 같은 세로줄을 찾아요') },
  { id: 'x2', tab: 'g3', label: '숨은원소2', text: '숨은 원소: 칼로 잘리는 무른 금속이고 물과 아주 격렬하게 반응해요. 6주기에 있어요. 돋보기로 찾아보세요', ok: () => !!S.x2, hint: () => mgL(S.mg === 77 ? 78 : 77, '6주기를 따라가며, 리튬·나트륨·칼륨과 같은 세로줄을 찾아요') },
];
const GROUPS = [{ id: 'g1', tab: '1 원소 배치하기', name: '주기율표가 어떻게 놓였는지 알아보기' }, { id: 'g2', tab: '2 비슷한 원소 찾기', name: '성질이 비슷한 원소의 자리 찾기' }, { id: 'g3', tab: '3 성질 추리하기', name: '자리로 원소의 성질 추리하기' }];
const shell = new StageShell({
  unit: '22-2-4-1-02', title: '주기율표', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ lens: `${S.mg} ${NM[S.mg]}`, sorted: S.so.filter((v) => v >= 0).length, guess: S.qr < 0 ? '' : QZ.rb.t[S.qr] }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
const bits = (n) => n.toString(2).replace(/0/g, '').length;
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, placed: bits(S.pl), ruleFound: S.rl === 1, lensElement: SY[S.mg], tested: SAM.filter((_, i) => (i < 6 ? S.ts & (1 << i) : S.rt)).map((s) => SY[s[0]]), sorted: S.so.filter((v) => v >= 0).length, groupFound: S.wh === 1, rubidiumGuess: S.qr < 0 ? '' : QZ.rb.t[S.qr], hidden: S.x1 + S.x2, highlight: HL[S.hl] });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; S.hl = 0; enter(); }
function enter() { W.size(); lab.home(); if (S.g !== 'g1' || S.rl === 1) S.all = 1; if (S.g !== 'g1') { S.pl = 63; S.rl = 1; } if (S.g === 'g2') S.hl = 0; A = fr(); A.vw = view(); place_(); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '주기율표는 원소를 <b>양성자의 수(원자 번호)</b> 차례대로 놓은 표예요. 가로줄은 <b>주기</b>, 세로줄은 <b>족</b>이에요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '<b>같은 족</b>에 있는 원소는 <b>성질이 비슷</b>해요. 18족은 다른 물질과 거의 반응하지 않아요. 수소는 1족이지만 금속이 아니어서 달라요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '원소의 <b>자리(족)</b>를 알면 성질을 짐작할 수 있어요. 아래 단추로 여러 원소의 자리를 색으로 살펴봐요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); }, upP = () => (view() === 'board' ? (S.all ? { x: W.W / 2 + (tall() ? 0 : 60), y: loc(0, cy(1) + .2).y + (tall() ? -20 : 0) } : loc(0, cy(5) + .1)) : at(0, 2.5, 0));

/* ───────── 사건 ───────── */
function quiz(i) {
  const [q, s] = Q(), Z = QZ[q]; if (Z.a < 0) { S[s] = i; sound.ding(); S.vw = 0; return; } if (i !== Z.a) { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); sound.chime();
  if (q === 'rule') { S.all = 1; A.pop = 0; S.mg = 1; } if (q === 'where') S.mg = 11;
}
function putTile(i, z) {
  const t = L20[i]; if (t === z) { S.pl |= 1 << i; sound.chime(); hi(loc(cx(PL[z].col), cy(PL[z].row) - .75), `${NM[z]}: 양성자가 ${z}개예요`, 1800); return; }
  wrong(); hi(loc(0, cy(5)), `${NM[t]}의 수는 ${t}${t % 10 === 9 ? '예요' : '이에요'}. ${t - 1}번과 ${t + 1}번 사이의 빈칸을 찾아봐요`, 3400);
}
function lensDrop() {
  const z = S.mg, q = PL[z]; if (S.g === 'g1' && !S.r1) { if (z === 17) { S.r1 = 1; sound.chime(); hi(upP2(), '3주기 17족, 염소를 찾았어요!', 2400); } } else if (S.g === 'g1' && !S.n1) { if (z === 79) { S.n1 = 1; sound.chime(); hi(upP2(), '79번은 금이에요!', 2600); } }
  else if (S.g === 'g3' && S.rt && !S.x2) { const a = !S.x1, t = a ? 54 : 55; if (z === t) { S[a ? 'x1' : 'x2'] = 1; sound.chime(); hi(upP2(), a ? '맞아요! 18족인 제논은 반응을 거의 하지 않아요' : '맞아요! 1족인 세슘은 물과 아주 격렬하게 반응해요', 3000); } else if (q.f || q.g !== (a ? 18 : 1)) hi(upP2(), a ? '반응을 거의 하지 않는 원소는 어느 족에 모여 있었나요?' : '물과 잘 반응하는 금속은 어느 족에 모여 있었나요?', 2600); else hi(upP2(), `족은 맞아요. ${a ? 5 : 6}주기는 왼쪽 수가 ${a ? 5 : 6}인 가로줄이에요`, 2600); }
}
const upP2 = () => ({ x: W.W / 2, y: loc(0, cy(8) + .55).y });
function dunk(i) { A.rx = { i, t: 0, n: 0 }; sound.ding(); if (SAM[i][1]) sound.softLow?.(); hi(at(0, tall() ? 2.75 : 3.2, 0), SAM[i][4], SAM[i][3] * 1000 + 1800); if (i < 6) { const f = tested(); S.ts |= 1 << i; if (tested() && !f) A.jt = A.t + SAM[i][3] + 1.6; } else { const f = !S.rt; if (f) { A.rb = A.t + SAM[i][3] + 2; } } }
function sortTo(i, k) { const m = SAM[i][1] ? 0 : 1; if (m !== k) { wrong(); hi(at(0, 1.6, -1), `${NM[SAM[i][0]]}${jong(NM[SAM[i][0]]) ? '을' : '를'} 물에 넣었을 때 어땠는지 떠올려 봐요`, 2800); return; } S.so[i] = k; sound.ding(); if (sorted()) { A.jt = A.t + 1.4; A.sj = 1; } }

/* ───────── 끌기 ───────── */
const canS = (i) => view() === 'lab' && !A.rx && !A.jt && !A.rb && (S.g === 'g3' ? i === RB || (S.vw && i < 6) : i < 6 && (S.wh === 1 || i < 3 || (S.ts & 7) === 7));
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 3 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null; if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i)))); if (swOn()) { const q = bx('sw', swP()); if (q) return q; }
  const v = view(); if (v === 'board') { if (!S.all) return o(L20.map((_, i) => { if (S.pl & (1 << i)) return null; const p = lsP(i), s = LS[i].s0 * lab.u; return Math.abs(x - p.x) < s * CW * .5 + 6 && Math.abs(y - p.y) < s * CH * .5 + 8 ? { n: 'b' + i, x: p.x, y: p.y } : null; })); if (chips()) { const q = o(HL.map((_, i) => bx('h' + i, hlP(i)))); if (q) return q; } if (lens()) { const p = cP(S.mg); if (Math.hypot(x - p.x, y - p.y) < LR() + 12 || Math.hypot(x - p.x - LR() * 1.1, y - p.y - LR() * 1.1) < 24) return { n: 'mg', x: p.x, y: p.y }; const z = near(x, y); const c = cP(z), u = lab.u; if (Math.abs(x - c.x) < CW * u * .5 && Math.abs(y - c.y) < CH * u * .5) return { n: 'go' + z, x: c.x, y: c.y }; } return null; }
  if (v === 'sort') { if (sorted()) return null; let b = null, d = lab.u * .62; SK.forEach((_, i) => { if (S.so[i] >= 0) return; const p = skP(i), q = Math.hypot(x - p.x, y - p.y); if (q < d) { d = q; b = { n: 'k' + i, x: p.x, y: p.y }; } }); return b; }
  let b = null, d = lab.u * .75; SAM.forEach((_, i) => { if (!canS(i)) return; const p = samP(i), q = Math.hypot(x - p.x, y - p.y); if (q < d) { d = q; b = { n: 's' + i, x: p.x, y: p.y }; } }); if (!b) SAM.forEach((_, i) => { if (!SG[i].visible) return; const p = samP(i); if (Math.hypot(x - p.x, y - p.y) < lab.u * .6) b = { n: 'x' + i, x, y }; }); return b;
}
const LR = () => clamp(lab.u * .68, 38, 66);
function grab(d) { live = .3; if (d.n[0] === 'x') { wrong(); hi({ x: d.x, y: d.y - 70 }, A.rx || A.jt || A.rb ? '반응이 끝나면 넣을 수 있어요' : '금속 조각 3개를 먼저 넣어 봐요', 2000); } }
function move(d) { live = .3; if (d.n === 'mg') { const z = near(d.x, d.y); if (z !== S.mg) { S.mg = z; sound.tick?.(z / 118); } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, ''); if (cancel) { talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); }
  else if (n[0] === 'b') { let z = 0, m = lab.u * (tall() ? 1.1 : .8); for (const t of L20) if (!has(t)) { const p = cP(t), q = Math.hypot(d.x - p.x, d.y - p.y); if (q < m) { m = q; z = t; } } if (z) putTile(i, z); else if (!still) hi({ x: d.x, y: d.y - 60 }, '물음표가 있는 빈칸에 놓아요', 1800); }
  else if (n === 'mg') lensDrop(); else if (n.startsWith('go')) { if (still) { S.mg = i; lensDrop(); } } else if (n[0] === 'h') { if (still) { S.hl = i; sound.tap(); } } else if (n === 'sw') { if (still) { S.vw = S.vw ? 0 : 1; samPlace(); A.rx = null; sound.tap(); shell.clearBubbles(); } }
  else if (n[0] === 's') { const p = tkP(); if (Math.abs(d.x - p.x) < lab.u * 1.9 && Math.abs(d.y - p.y) < lab.u * 1.3) dunk(i); else if (!still) hi({ x: d.x, y: d.y - 70 }, '물이 든 그릇에 넣어요', 1600); }
  else if (n[0] === 'k') { const k = [0, 1].find((j) => { const p = tryP(j), s = TRY_[j].scale.x; return Math.abs(d.x - p.x) < lab.u * 2.3 * s && Math.abs(d.y - p.y) < lab.u * 1.3; }); if (k !== undefined) sortTo(i, k); else if (!still) hi({ x: d.x, y: d.y - 70 }, '두 상자 가운데 하나에 놓아요', 1600); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); } else { const v = view(); if (v === 'board') { if (!S.all) { const i = L20.findIndex((_, k) => !(S.pl & (1 << k))); putTile(i, L20[i]); } else { S.mg = S.g === 'g1' ? (!S.r1 ? 17 : !S.n1 ? 79 : S.mg % 118 + 1) : S.g === 'g3' ? (!S.x1 ? 54 : !S.x2 ? 55 : S.mg % 118 + 1) : S.mg % 118 + 1; lensDrop(); } } else if (v === 'sort') { const i = S.so.indexOf(-1); if (i >= 0) sortTo(i, SAM[i][1] ? 0 : 1); } else { const i = S.g === 'g3' && !S.rt ? RB : (key.i = ((key.i ?? -1) + 1) % 6, S.wh === 1 ? key.i : nextS(0, 6)); if (canS(i)) dunk(i); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17, on) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = on ? '#1F6F5C' : '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = on ? '#fff' : '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
function info(z) { const q = PL[z]; return `<div style="text-align:left;font-weight:600;font-size:16px;line-height:1.5"><b style="font-size:24px">${NM[z]} ${SY[z]}</b> &nbsp;원자 번호 <b>${z}</b><br>양성자 ${z}개 · <b>${q.p}주기 ${q.f ? '3족' : q.g + '족'}</b>${q.f ? '(따로 뺀 줄)' : ''}<br>실온에서 ${state(z)} · ${kind(z)}${USE[z] ? `<br><small style="margin:0">${USE[z]}</small>` : ''}</div>`; }
function sBoard(V_, d, dt, idle) {
  atlas(); A.pop += dt; if (A.pop < 2.6) live = Math.max(live, .1); const T = tall(); SHF.visible = !S.all; FACE.visible = !S.all || A.pop > 1.9;
  for (let z = 1; z <= 118; z++) { const q = PL[z], on = has(z) && (S.all || z <= 20), k = z <= 20 && S.all ? 1 : S.all ? ss(0, 1, (A.pop - z * .013) / .4) : 1, l = lens() && z === S.mg ? .03 : 0; v0.set(cx(q.col), cy(q.row), .14 + (1 - k) * 1.6 + l - (on ? 0 : 5)); v1.setScalar(on && k > .01 ? 1 : 1e-4); mm.compose(v0, q0, v1); BLK.setMatrixAt(z - 1, mm); } BLK.instanceMatrix.needsUpdate = true;
  LS.forEach((g, i) => { const h = d && d.n === 'b' + i; g.visible = !S.all && !(S.pl & (1 << i)); if (!g.visible) return; g.r.visible = idle || h; const u = g.s0; if (h) { BD.worldToLocal(v0.copy(lab.pick(d.x, d.y, BD.position.z + 1))); g.position.set(v0.x, v0.y, 1.05); g.rotation.x = 0; } else { g.position.set(lsX(i) * (T ? 1.6 : 1), -1.8 + CH * .46 * u, .62); g.rotation.x = -.12; } g.scale.setScalar(u); });
  if (S.all && !Q() && lens()) { const p = T ? { x: W.W / 2, y: W.top + 66 } : loc(cx(7.5), cy(1) + .24); tag('info', p, 'name', info(S.mg)); }
  if (!S.all && !Q()) tag('sh', loc(0, -1.92, 1.05), 'name', '블록의 수 = 양성자의 수', 2); if (S.g === 'g2' && S.wh !== 1) tag('l1', T ? { x: W.W / 2, y: W.top + 76 } : loc(cx(7.5), cy(1.6)), 'name', '<span style="color:#C2452D">■</span> 물과 반응해요 &nbsp; <span style="color:#2F6FC0">■</span> 반응하지 않아요'); if (S.g === 'g3' && Q()) { const p = cP(37); V_.ring = p; }
  V_.back = (c) => { if (chips()) HL.forEach((t, i) => btn(c, hlP(i), t, 16, S.hl === i)); if (swOn()) btn(c, swP(), '실험 다시 하기'); if (V_.ring) { const p = V_.ring, u = lab.u; c.strokeStyle = '#D8432F'; c.lineWidth = 5; c.beginPath(); c.roundRect(p.x - CW * u * .55, p.y - CH * u * .55, CW * u * 1.1, CH * u * 1.1, 9); c.stroke(); } };
  if (lens() && FACE.visible) V_.front = (c) => { const h = d && d.n === 'mg', p = h ? { x: d.x, y: d.y } : cP(S.mg), R = LR(), z = S.mg; c.lineCap = 'round'; c.strokeStyle = '#8A5A2B'; c.lineWidth = 13; c.beginPath(); c.moveTo(p.x + R * .74, p.y + R * .74); c.lineTo(p.x + R * 1.35, p.y + R * 1.35); c.stroke(); c.save(); c.beginPath(); c.arc(p.x, p.y, R, 0, 7); c.fillStyle = '#FBFCF8'; c.fill(); c.clip(); const w = R * 1.72, hh = R * 1.36; cell(c, z, p.x - w / 2, p.y - hh / 2, w, hh, TINT[hues(z)], 1); c.restore(); c.strokeStyle = '#F2B138'; c.lineWidth = 7; c.beginPath(); c.arc(p.x, p.y, R + 2, 0, 7); c.stroke(); };
}
const qI = new THREE.Quaternion(), BS = Array.from({ length: 90 }, (_, i) => { const r = rnd(i + 9); return [r(), r(), r(), r()]; });
function sLab(V_, d, dt, idle) {
  const x = A.rx, T = tall(); SCR.visible = SCF.visible = !T; let met = 0, fi = 0, stm = 0; const sam = x && SAM[x.i];
  SAM.forEach(([z], i) => { const g = SG[i], on = S.g === 'g3' ? i === RB || S.vw : i < 6, h = d && d.n === 's' + i, use = x && x.i === i; g.visible = !!on; if (!on) return; g.y.visible = canS(i) && idle; g.it.visible = !(use && g.metal); const p = g.it.position; if (h) { const q = lab.pick(d.x, d.y, g.position.z + .3); p.set(q.x - g.position.x, q.y - (g.metal ? 0 : .5), .3); } else if (use && !g.metal) { const f = Math.min(1, x.t / .4); p.set(-g.position.x * f, .25 * f + .6 * Math.sin(f * 3.14), -g.position.z * f); g.it.rotation.z = -1.9 * ss(.3, .7, x.t); } else { p.set(0, g.metal ? .2 : 0, 0); g.it.rotation.z = 0; } tag('s' + i, at(g.position.x, 0, g.position.z + .55), 'name', `${NM[z]}${T ? '' : ` <small>${SY[z]}</small>`}${i < 6 && S.ts & (1 << i) || (i === RB && S.rt) ? ' ✓' : ''}`, 6); });
  if (x) { x.t += dt; live = Math.max(live, .1); const dur = sam[3], f = clamp(x.t / dur, 0, 1), i = x.i; if (sam[1]) { met = f < 1 ? 1 : 0; const sp = [1.1, 0, 0, 3.4][0] * (i === 0 ? .6 : i === 1 ? 2.6 : i === 2 ? 4 : 5), R = i === 0 ? .25 : .85 * Math.min(1, x.t * 2), s = (1 - f) ** .5; LMP.position.set(Math.cos(x.t * sp) * R + Math.sin(x.t * sp * 1.7) * .16, surf + .03 - (i === RB ? .12 : 0), Math.sin(x.t * sp * .83) * R * .8); LMP.scale.setScalar(Math.max(.05, s)); LMP.rotation.y = x.t * 3; fi = i === 2 ? 1 : i === RB ? 1.9 : 0; stm = i === 0 ? .3 : i === 1 ? .8 : 1; stm *= f < 1 ? 1 : Math.max(0, 1 - (x.t - dur)); if (f >= 1) fi = 0; } if (x.t > dur + 1.2) { A.rx = null; talk(); push(); } }
  LMP.visible = !!met; const n = x ? sam[2] : 0, me = x && sam[1], act = x && x.t < sam[3]; BUB.visible = !!x; BS.forEach((b, k) => { let on = act && k < n, X, Y, Z, s; if (me) { const p = (A.t * (1.2 + b[0]) + b[1]) % 1, a = b[2] * 6.28, r = .1 + p * (.18 + b[3] * .35); X = LMP.position.x + Math.cos(a) * r; Z = LMP.position.z + Math.sin(a) * r; Y = surf + .015 + (x.i > 1 ? Math.sin(p * 3.14) * b[3] * (x.i === RB ? 1.1 : .4) : 0); s = (.03 + b[0] * .045) * (1 - p * .7); } else { const p = (A.t * (.9 + b[0] * .5) + b[1]) % 1; X = .45 + (b[2] - .5) * .4 + Math.sin(p * 9 + k) * .05; Z = (b[3] - .5) * .3; Y = .3 + p * (surf - .3); s = (.03 + b[0] * .04) * Math.min(1, p * 6); on = on && x.t > .7; } v0.set(X, Y, Z); v1.setScalar(on ? s : 1e-4); mm.compose(v0, qI, v1); BUB.setMatrixAt(k, mm); }); BUB.instanceMatrix.needsUpdate = true;
  FLA.forEach((s, k) => { s.visible = fi > 0; if (fi) { const w = .5 + .2 * Math.sin(A.t * 23 + k * 2); s.material.color.set(['#C98BFF', '#F3B6FF', '#FFE6C0'][k]); s.scale.set((.42 - k * .1) * fi, (.9 - k * .24 + w * .24) * fi, 1); s.position.set(LMP.position.x + Math.sin(A.t * 17 + k) * .03, surf + .3 * fi - k * .06, LMP.position.z + k * .02); } }); GL.position.copy(LMP.position).setY(1.6); GL.intensity = fi * (6 + Math.sin(A.t * 30) * 2); STM.position.set(met ? LMP.position.x * .6 : 0, surf, 0); STM.tick(dt, stm);
  if (!x || x.t > 90) tag('w', at(0, 0, T ? 1.6 : 2.1), 'name', '물', 6); if (!T) tag('sf', at(0, 2.68, 2.05), 'name', `<small style="margin:0">안전 가림막 · ${S.g === 'g3' ? '루비듐은 매우 위험해서 교실에서는 실험하지 않아요' : '실제로는 위험해서 선생님만 할 수 있어요'}</small>`, -34); else tag('sf', { x: W.W / 2, y: W.top + 66 }, 'name', `<small style="margin:0">${S.g === 'g3' ? '루비듐은 매우 위험해서 교실에서는 실험하지 않아요' : '실제로는 위험해서 선생님만 할 수 있는 실험이에요'}</small>`); V_.back = (c) => { if (swOn()) btn(c, swP(), '주기율표 보기'); };
}
function sSort(V_, d, dt, idle) {
  SK.forEach((g, i) => { const h = d && d.n === 'k' + i, p = skHome(i), T = tall(); g.r.visible = S.so[i] < 0 && (idle || !!h); g.scale.setScalar((T ? 1.36 : 1.65) * (S.so[i] >= 0 && T ? .78 : S.so[i] >= 0 ? .95 : 1)); if (h) { const q = lab.pick(d.x, d.y, 1.6); g.position.set(q.x, q.y, 1.6); } else { for (const [k, j] of [['x', 0], ['y', 1], ['z', 2]]) { const v = damp(g.position[k], p[j], 9, dt); if (Math.abs(v - g.position[k]) > .002) live = Math.max(live, .1); g.position[k] = v; } } g.rotation.x = -.45; });
  tag('t0', at(TRY_[0].position.x, 0, TRY_[0].position.z - 1.3), 'name', '물과 반응해요', -46); tag('t1', at(TRY_[1].position.x, 0, TRY_[1].position.z - 1.3), 'name', '반응하지 않아요', -46); V_.back = () => {};
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; if (i >= 0) V_.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); }
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  if (A.jt && A.t > A.jt && !d && !window.__stage?.hush) { A.jt = 0; A.sj = 0; A.rx = null; shell.clearBubbles(); talk(); push(); }
  if (A.rb && A.t > A.rb && !d) { A.rb = 0; S.rt = 1; S.vw = 0; sound.chime(); hi({ x: W.W / 2, y: W.H / 2 }, (S.qr === 1 ? '예상대로예요! ' : '예상과 달라요! ') + '1족 금속인 루비듐도 물과 반응해요', 3400); talk(); push(); }
  const v = view(); if (v !== A.vw) { A.vw = v; lab.home(); if (v === 'sort') SK.forEach((g, i) => { const p = skHome(i); g.position.set(p[0], p[1] + 1, p[2]); }); frame(true); live = .5; } frame();
  BD.visible = v === 'board'; LB.visible = v === 'lab'; TK.visible = v === 'lab'; ST.visible = v === 'sort'; (v === 'board' ? sBoard : v === 'lab' ? sLab : sSort)(V_, d, dt, idle); if (v === 'board') cards(V_, d); kit.end(); W.V = V_; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, view, pos: { qH, qS, lsP, cP, samP, tkP, skP, tryP, hlP, swP } };   // 자동 점검용
