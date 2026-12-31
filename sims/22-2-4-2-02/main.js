// 이온 — ① 원자가 전자를 잃거나 얻어 이온 만들기 ② 이온식으로 나타내기 ③ 전류를 흘려 이온의 이동 관찰하기 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, glassMat, rnd, rbox, steelMat } from '../../lib/lab3d.js';
import { EL, KEY, sup, ion, ionName, SHELL, SOL, SALT } from './data.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const ROOM = lab.scene.children.filter((m) => m.isMesh), BG = tex(512, 512, (c) => { const g = c.createRadialGradient(256, 256, 20, 256, 256, 330); g.addColorStop(0, '#F3FAFB'); g.addColorStop(1, '#BCD8DC'); c.fillStyle = g; c.fillRect(0, 0, 512, 512); });
const QZ = {
  ch: { t: ['전기적으로 중성', '(+)전하', '(−)전하'], a: 1, w: ['리튬 원자는 중성이었지만, 전자가 1개 줄었어요. 짝이 없는 전하가 있나요?', '', '줄어든 것은 (−)전하를 띠는 전자예요. 무엇이 더 많이 남았나요?'] },
  nu: { t: ['양성자의 수', '전자의 수', '원자핵의 전하량'], a: 1, w: ['원자핵 속 양성자는 끌어낸 적이 없어요', '', '원자핵에 적힌 수가 달라졌는지 떠올려 봐요'] },
  nm: { t: ['염소 이온', '염화 이온', '염산 이온'], a: 1, w: ['산소의 이온은 산소 이온이 아니라 산화 이온이었어요', '', '염산은 염화 수소를 물에 녹인 물질의 이름이에요'] },
  rd: { t: ['전자 2개를 잃었어요', '전자 2개를 얻었어요', '양성자 2개를 얻었어요'], a: 0, w: ['', '전자를 얻으면 (−)전하가 더 많아져요. 기호 옆의 부호를 봐요', '이온이 될 때 양성자의 수는 변하지 않아요'] },
  pd: { t: ['(+)극 쪽으로', '(−)극 쪽으로', '움직이지 않아요'], a: -1 },
  wy: { t: ['(+)전하를 띠어서', '(−)전하를 띠어서', '색을 띠어서'], a: 0, w: ['', '푸른색은 (−)극 쪽으로 움직였어요. 서로 끌어당기는 전하를 떠올려 봐요', '색이 없는 이온들도 함께 움직이고 있었어요'] },
};
const fresh = () => ({ g: 'g1', at: 'Li', e: 3, l: 0, ch: -1, f: 0, mg: 0, nu: -1, s1: 0, s2: 0, nm: -1, rd: -1, dx: [], cu: null, mn: null, tc: 0, tm: 0, V: 0, sw: 0, d1: 0, pd: -1, run: 0, see: 0, wy: -1, d2: 0, mr: 0, s0: 0, mb: 0, sr: 0, w0: 0, oc: 0, om: 0, fc: 0, fm: 0, vi: '' });
/* at: 지금 원자, e: 전자 수, l·f·mg: 리튬·플루오린·마그네슘을 이온으로, ch·nu·nm·rd·pd·wy: 카드 답, s1·s2: 나트륨·산화 이온의 이온식, dx: 만든 이온, cu·mn: 푸른색·보라색의 자리(mm, 오른쪽 +, null = 없음), tc·tm: 떨어뜨린 뒤 시간(분), V: 전압, sw: 전극을 바꾸어 연결, d1·d2: 떨어뜨린 적, run·mr·sr: 이동을 확인, see: 돋보기, s0: 바꾼 적, mb: 바꾼 뒤 움직인 거리, vi: 돋보기로 보는 수용액 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, jt: 0, P: [], rot: 0, ph: '', lx: null, z: 0, pk: '' }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, at = (x, y, z = 0) => lab.px(x, y, z), mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, yel = () => new THREE.MeshStandardMaterial({ color: YE, roughness: .4, emissive: YE, emissiveIntensity: .3 }), FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
const YE_ = '#F2B138', V0 = 15, MM = .06, XM = 30, neg = () => (S.sw ? 1 : -1);   // neg: (−)극이 있는 쪽(-1 왼쪽)

/* ───────── ①② 원자 모형 ───────── */
const AG = new THREE.Group(); lab.add(AG); const CY = 2.62, R0 = 2.05, ER = .17;
const spr = (t, col, w = 128, s = 78) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, map: tex(w, 128, (c) => { c.fillStyle = col; c.font = `700 ${s}px "IBM Plex Sans KR", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, 68); }) })); m.renderOrder = 7; return m; };
const NUC = mesh(new THREE.SphereGeometry(.4, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0xE2574C, roughness: .35, clearcoat: .5 }), 0, CY), NL = {}; AG.add(NUC); for (const [k, v] of Object.entries(EL)) { NL[k] = spr('+' + v[1], '#fff', 160, 82); NL[k].material.depthTest = false; NL[k].renderOrder = 9; NL[k].scale.set(.7 * 1.25, .7, 1); AG.add(NL[k]); }
const EM = new THREE.MeshPhysicalMaterial({ color: 0x2F6FC4, roughness: .3, clearcoat: .6 }), EG = new THREE.SphereGeometry(ER, 22, 16), MINUS = spr('−', '#fff', 128, 120).material; const el = () => { const g = new THREE.Group(), m = mesh(EG, EM), s = new THREE.Sprite(MINUS); s.scale.setScalar(ER * 1.9); s.renderOrder = 7; g.add(m, s); g.s = s; g.r = ER; return g; };
const EP = Array.from({ length: 24 }, () => { const m = el(); AG.add(m); return m; }), EH = el(); EH.visible = false; EH.scale.setScalar(1.25); lab.add(EH);
const RING = SHELL.map(([, r]) => { const m = mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshBasicMaterial({ color: 0x4F93AE, transparent: true, opacity: .1, depthWrite: false }), 0, CY); m.renderOrder = 1; AG.add(m); return m; });
const DISH = new THREE.Group(); { const b = mesh(lathe([[0, .02], [.6, .02], [.88, .36], [.94, .36], [.66, -.02], [0, -.02]], 60), mat(0xFBFAF6, { roughness: .3, side: THREE.DoubleSide }), 0, .02), y = mesh(new THREE.TorusGeometry(.915, .045, 12, 64), yel(), 0, .39); y.rotation.x = Math.PI / 2; DISH.y = y; DISH.L = []; for (let j = 0; j < 14; j++) { const m = el(), a = j * 2.4, d = Math.sqrt((j + .3) / 14) * .6; m.position.set(Math.cos(a) * d, .22 + d * .12, Math.sin(a) * d * .9); m.scale.setScalar(1.2); DISH.L.push(m); DISH.add(m); } DISH.add(sh(b), y, blob(1.05)); lab.add(DISH); }
/** i번째 전자의 자리(전자 n개) */
function ePos(i, n) { let s = 0, k = i; while (k >= SHELL[s][0]) k -= SHELL[s++][0]; const before = i - k, m = Math.min(SHELL[s][0], n - before), r = SHELL[s][1], y = m < 3 ? 0 : 1 - (k + .5) / m * 2, q = Math.sqrt(1 - y * y), a = m < 3 ? k * Math.PI + s * .9 : k * 2.4 + s; return [Math.cos(a) * q * r, y * r, Math.sin(a) * q * r, s]; }

/* ───────── ③ 거름종이와 전원 장치 ───────── */
const TB = new THREE.Group(); lab.add(TB); const PW = 4.5, PD = 2, PX = 228, LZ = { cu: -.42, mn: .42 };
{ const g = rbox(5.5, .1, 2.5, .12, new THREE.MeshPhysicalMaterial({ color: 0xCFE6E4, roughness: .08, transparent: true, opacity: .6 })); TB.add(g, blob(3)); }
const pc = document.createElement('canvas'); pc.width = PW * PX; pc.height = PD * PX; const PT = new THREE.CanvasTexture(pc); PT.colorSpace = THREE.SRGBColorSpace; PT.anisotropy = 8; const PAP = mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: PT, roughness: .85 }), 0, .125); PAP.rotation.x = -Math.PI / 2; PAP.receiveShadow = true; TB.add(PAP);
/** 거름종이: 눈금과 번진 색 */
function paper() {
  const k = `${S.cu === null ? '-' : S.cu.toFixed(1) + S.tc.toFixed(1)}|${S.mn === null ? '-' : S.mn.toFixed(1) + S.tm.toFixed(1)}`; if (A.pk === k) return; A.pk = k; const c = pc.getContext('2d'), w = pc.width, h = pc.height, mm = MM * PX, cx = w / 2; c.fillStyle = '#F1F1EA'; c.fillRect(0, 0, w, h); const r = rnd(6); c.fillStyle = 'rgba(120,130,120,.06)'; for (let i = 0; i < 900; i++) c.fillRect(r() * w, r() * h, 2 + r() * 9, 1.5);
  c.strokeStyle = '#7C8A83'; c.fillStyle = '#44534C'; c.font = '700 34px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; for (let i = -35; i <= 35; i++) { const x = cx + i * mm; c.lineWidth = i % 5 ? 1.5 : 3; c.beginPath(); c.moveTo(x, h); c.lineTo(x, h - (i % 10 ? i % 5 ? 10 : 16 : 22)); c.stroke(); if (i % 10 === 0) c.fillText(Math.abs(i), x, h - 28); }
  c.setLineDash([8, 7]); c.lineWidth = 2; c.strokeStyle = '#9AA8A1'; c.beginPath(); c.moveTo(cx, 14); c.lineTo(cx, h - 60); c.stroke(); c.setLineDash([]);
  for (const n of ['cu', 'mn']) { if (S[n] === null) continue; const t = n === 'cu' ? S.tc : S.tm, [R, G_, B] = SOL[n].c, sg = Math.sqrt(9 + .4 * Math.min(60, n === 'cu' ? S.fc : S.fm)), a = clamp(1.15 - sg * .06, .55, .9), y = h / 2 + LZ[n] * PX, x = cx + S[n] * mm, rr = Math.min(sg * mm * 1.7, 96); if (Math.abs(S[n]) > 1) { const g = c.createLinearGradient(cx, 0, x, 0); g.addColorStop(0, `rgba(${R},${G_},${B},.06)`); g.addColorStop(1, `rgba(${R},${G_},${B},.3)`); c.fillStyle = g; c.beginPath(); c.roundRect(Math.min(cx, x), y - rr * .42, Math.abs(x - cx), rr * .84, rr * .3); c.fill(); }
    const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${R},${G_},${B},${a})`); g.addColorStop(.5, `rgba(${R},${G_},${B},${a * .6})`); g.addColorStop(1, `rgba(${R},${G_},${B},0)`); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rr, rr * .92, 0, 0, 7); c.fill(); }
  PT.needsUpdate = true; lab.touch(120);
}
const RED = mat(0xC8372D, { roughness: .4 }), BLK = mat(0x2B3230, { roughness: .4 }), CX = 2.42, CZ = .72, SZ = -2.1;
const ELD = [-1, 1].map((d) => { const m = rbox(.2, .12, 2.2, .04, steelMat); m.position.set(d * CX, .12, 0); TB.add(m); return m; });
/** 집게: 색(극)과 노란 손잡이 */
const CLIP = [RED, BLK].map((m) => { const g = new THREE.Group(), b = rbox(.24, .2, .62, .06, m), y = mesh(new THREE.TorusGeometry(.2, .05, 12, 32), yel(), 0, .16, .3); g.y = y; g.add(b, y); TB.add(sh(g)); return g; });
const PS = new THREE.Group(); { const b = rbox(3, 1.35, .9, .1, mat(0x4C5D66, { roughness: .5 })), f = mesh(new THREE.PlaneGeometry(2.8, 1.12), mat(0xE8EDEA, { roughness: .6 }), 0, .7, .505), tr = rbox(1.5, .05, .05, .02, BLK); tr.position.set(.35, .34, .53); PS.add(b, f, tr); [[-1.12, RED], [-.76, BLK]].forEach(([x, m]) => { const t = mesh(new THREE.CylinderGeometry(.09, .09, .16, 20), m, x, .34, .56); t.rotation.x = Math.PI / 2; PS.add(t); }); PS.position.set(0, 0, SZ); PS.add(blob(2)); TB.add(sh(PS)); PS.children.at(-1).castShadow = false; }
const vc = document.createElement('canvas'); vc.width = 256; vc.height = 96; const VT = new THREE.CanvasTexture(vc); VT.colorSpace = THREE.SRGBColorSpace; const LCD = mesh(new THREE.PlaneGeometry(1.1, .41), new THREE.MeshBasicMaterial({ map: VT, toneMapped: false }), .35, .92, SZ + .52); TB.add(LCD); const KNB = mesh(new THREE.CylinderGeometry(.15, .15, .14, 32), yel(), 0, .36, SZ + .62); KNB.rotation.x = Math.PI / 2; KNB.castShadow = true; TB.add(KNB);
const WIRE = [0, 1].map((s) => { const g = new THREE.Group(); [[-1.12, RED, s ? -1 : 1], [-.76, BLK, s ? 1 : -1]].forEach(([x, m, d], i) => { const w = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, .34, SZ + .62], [x + (d > 0 ? .1 : -.15), .2 + i * .08, SZ + .82], [d * 1.6, .16 + i * .09, -1.5], [d * 2.95, .14, -1], [d * 2.98, .16, .3], [d * CX, .34, CZ + .2]].map((q) => new V3(...q))), 60, .04, 12), m); w.castShadow = true; g.add(w); }); TB.add(g); return g; });
/** 스포이트 병 */
function dropper(n) { const [r, g_, b] = SOL[n].c, col = new THREE.Color(`rgb(${r},${g_},${b})`), g = new THREE.Group(), top = new THREE.Group(), lq = new THREE.MeshPhysicalMaterial({ color: col, roughness: .15, transparent: true, opacity: .85 }); g.add(mesh(new THREE.CylinderGeometry(.33, .33, .5, 36), lq, 0, .28)); for (const s of [THREE.BackSide, THREE.FrontSide]) { const m = mesh(lathe([[0, 0], [.34, 0], [.37, .05], [.37, .62], [.2, .78], [.2, .9]], 40), glassMat({ side: s, min: .07, edge: .9 })); m.renderOrder = s === THREE.BackSide ? 2 : 8; g.add(m); }
  top.add(mesh(new THREE.CylinderGeometry(.05, .02, .62, 16), lq, 0, -.32), mesh(new THREE.CylinderGeometry(.23, .23, .16, 28), BLK, 0, .06), mesh(lathe([[.12, .1], [.17, .3], [.15, .5], [.07, .62], [0, .64]], 28), yel())); sh(top); g.add(top, blob(.55)); g.top = top; top.home = .92; top.position.y = .92; return g; }
const DR = { cu: dropper('cu'), mn: dropper('mn') }; TB.add(DR.cu, DR.mn);
const ZG = new THREE.Group(); lab.add(ZG); const ZY = 2.6; let ZM = [], zk = '';
const IB = new THREE.SphereGeometry(1, 28, 20); function fill(v) { if (zk === v) return; zk = v; ZG.clear(); const r = rnd(8); ZM = []; [...SOL[v].L, ...SALT].forEach(([t, q, c, R, n]) => { for (let i = 0; i < n; i++) { const g = new THREE.Group(), m = mesh(IB, new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: .5 })), s = spr(t, c === 0xE4E9E6 ? '#33413B' : '#fff', 256, 92); m.scale.setScalar(R); s.scale.set(R * 1.9, R * .95, 1); g.add(m, s); g.s = s; g.r = R; ZG.add(g); ZM.push({ g, q, x: 0, y: 0, h: r() * 6.28 }); } }); const n = ZM.length, o = ZM.map((_, i) => i).sort((a, b) => ((a * 7) % n) - ((b * 7) % n)); o.forEach((j, i) => { const a = i * 2.4, d = Math.sqrt((i + .5) / n) * 2.75; ZM[j].x = Math.cos(a) * d; ZM[j].y = Math.sin(a) * d; ZM[j].g.position.z = (i % 3) * .5 - .5; }); }

/* ───────── 상태 ───────── */
const free = () => (S.g === 'g1' && S.nu === 1) || (S.g === 'g2' && S.rd === 0), qOf = () => EL[S.at][1] - S.e, isIon = () => qOf() === EL[S.at][2];
/** 지금 단계의 원자와 처음 전자 수 */
const plan = () => (S.g === 'g1' ? (!S.l ? ['Li', 3] : S.ch !== 1 ? ['Li', 2] : !S.f ? ['F', 9] : !S.mg ? ['Mg', 12] : S.nu !== 1 ? ['Mg', 10] : null) : S.g === 'g2' ? (!S.s1 ? ['Na', 10] : !S.s2 ? ['O', 10] : S.nm !== 1 ? ['Cl', 18] : S.rd !== 0 ? ['Ca', 18] : null) : null);
function stage() { const p = plan(), k = p ? S.g + p.join('') : S.g; if (A.ph === k) return; A.ph = k; if (p) { S.at = p[0]; S.e = p[1]; } sync(); }
const fillOn = () => S.g === 'g2' && (!S.s2 || !!A.fd);
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (A.jt ? null : S.g === 'g1' ? (S.l && S.ch !== 1 ? ['ch', 'ch'] : S.mg && S.nu !== 1 ? ['nu', 'nu'] : null) : S.g === 'g2' ? (S.s2 && S.nm !== 1 ? ['nm', 'nm'] : S.nm === 1 && S.rd !== 0 ? ['rd', 'rd'] : null) : S.vi ? null : S.d1 && S.pd < 0 ? ['pd', 'pd'] : S.see && S.wy !== 0 ? ['wy', 'wy'] : null);
const done = { g1: () => S.nu === 1, g2: () => S.rd === 0, g3: () => !!S.sr }, cardy = () => Q() || fillOn(), hide = () => S.g === 'g2' && S.nm === 1 && S.rd !== 0 && !A.jt;
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const nH = (i) => { const w = tall() ? 160 : 190; return { x: W.W / 2 + (i - 1.5) * (w + 14), y: W.H - (tall() ? 90 : 46), w, h: 58 }; }, NT = ['+', '2+', '−', '2−'], NQ = [1, 2, -1, -2], fS = () => { const s = tall() ? 90 : 80; return { x: W.W / 2 - s * .3, y: W.H - (tall() ? 260 : 156), s, bx: W.W / 2 + s * .72, by: W.H - (tall() ? 260 : 156) - s * .3, bw: s * .74, bh: s * .56 }; }, numP = () => { const q = fS(); return { x: q.bx, y: q.by }; };
const ctr = () => at(0, CY), Rpx = () => lab.u * R0, dsP = () => { const p = DISH.position; return at(p.x, .35, p.z); }, offP = () => ({ x: ctr().x + Rpx() * 1.25, y: ctr().y + Rpx() * .3 }), swP = () => ({ x: W.W / 2, y: W.H - 36, w: 230, h: 50 }), elH = (i) => { const T = tall(), w = T ? 84 : 78; return { x: W.W / 2 + (i - 3.5) * (w + 8), y: W.H - 34, w, h: 46 }; }, atP = (i) => { const p = A.P[i]; return at(p.x, p.y, p.z); };
const kX = (v) => .35 + (v / V0 - .5) * 1.3, knP = () => at(kX(S.V), .36, SZ + .7), k15 = () => at(kX(12), .36, SZ + .7), drP = (n) => { const p = DR[n].position; return at(p.x, 1, p.z); }, laP = (n) => at((S[n] || 0) * MM, .13, LZ[n]), cp = (i) => { const d = i ? neg() : -neg(); return at(d * CX, .3, CZ + .15); }, npP = () => (tall() ? { x: 120, y: W.H - 44, w: 190, h: 46 } : { x: W.W - 130, y: W.top + 40, w: 190, h: 46 }), lnP = () => (A.lx ? A.lx : { x: W.W - (tall() ? 130 : 130), y: W.H - (tall() ? 130 : 120) }), LR = () => clamp(lab.u * .5, 40, 66);
function place_() { const T = tall(); DISH.position.set(T ? 1.5 : 3.5, 0, T ? 2.1 : 1.2); DR.cu.position.set(T ? -1.5 : -4.7, 0, T ? 4 : .75); DR.mn.position.set(T ? .3 : -3.45, 0, T ? 4 : .75); }
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p, tp = T ? 56 : 4) => lab.frame(f, { x: 8, y: t + tp, w: w - 16, h: h - t - b - tp }, { snap, pitch: p });
  if (S.g === 'g3') { if (S.vi) return F({ x: 0, y: ZY, z: 0, w: 6.2, h: 6.2 }, T ? 190 : 84, .04, T ? 150 : 8); return F({ x: 0, y: T ? .1 : .85, z: 0, w: T ? 6.4 : 10.7, h: T ? 5.6 : 3.7 }, Q() ? (T ? 340 : 196) : T ? 170 : 50, .62, T ? 80 : 14); }
  if (cardy()) return F({ x: 0, y: CY, z: 0, w: 4.4, h: 4.3 }, Q() ? (T ? 300 : 146) : T ? 330 : 222, .12, T ? 190 : 44);
  F(T ? { x: 0, y: 2.05, z: .4, w: 5.2, h: 5.4 } : { x: 0, y: 2.05, z: .4, w: 9.8, h: 5.2 }, T ? (free() ? 130 : 80) : free() ? 92 : 34, .16, T ? 190 : 44);
}
W.onSize = () => { place_(); frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key, grab });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), btnH = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'click', text });
const front = () => { let b = 0, z = -9; A.P.forEach((p, i) => { if (i >= S.e - 1 && p.z > z - 3) { z = p.z; b = i; } }); return Math.max(0, b); };
const toward = () => { const n = plan()[1], g = EL[S.at][1] - EL[S.at][2]; return S.e > g ? H(() => atP(front()), offP, '전자를 잡아 바깥으로 끌어내요') : H(dsP, ctr, '그릇의 전자를 원자 안으로 끌어 넣어요'); }, backH = () => btnH(swP, '실험대로 돌아가요'), dropH = (n) => H(() => drP(n), () => at(0, .13, LZ[n]), '스포이트를 끌어 거름종이 가운데에 떨어뜨려요'), voltH = () => H(knP, k15, '전원 장치의 손잡이를 오른쪽으로 밀어요');
const runH = (n) => () => (S.vi ? backH() : S[n] === null ? dropH(n) : S.V < 1 ? voltH() : look(() => laP(n), '색이 처음 자리에서 어느 쪽으로 움직이는지 지켜봐요')), signH = () => look(numP, '짝이 없는 전하를 세어, 알맞은 조각을 이 칸으로 끌어요');
const MISSIONS = [
  { id: 'li', tab: 'g1', label: '리튬이온', text: '리튬 원자는 양성자와 전자가 3개씩이에요. 전자 1개를 바깥으로 끌어내 보세요', ok: () => !!S.l, hint: toward },
  { id: 'chg', tab: 'g1', label: '이온전하', text: '전자를 잃은 리튬은 어떤 전하를 띨까요? 카드를 끌어 놓아 보세요', ok: () => S.ch === 1, hint: () => look(ctr, '(+)와 (−)를 하나씩 짝지어, 남는 전하를 찾아봐요') },
  { id: 'f', tab: 'g1', label: '음이온', text: '이번에는 플루오린 원자예요. 그릇의 전자 1개를 원자에 넣어 보세요', ok: () => !!S.f, hint: toward },
  { id: 'mg', tab: 'g1', label: '마그네슘', text: '마그네슘 원자에서 전자 2개를 끌어내, 전하가 어떻게 되는지 보세요', ok: () => !!S.mg, hint: toward },
  { id: 'same', tab: 'g1', label: '변하는것', text: '원자가 이온이 될 때 달라지는 것은 무엇일까요? 카드를 끌어 놓아 보세요', ok: () => S.nu === 1, hint: () => look(ctr, '이온이 되기 전과 뒤의 개수를 견주어 봐요') },
  { id: 'na', tab: 'g2', label: '양이온식', text: '전자 1개를 잃은 나트륨 이온이에요. 기호 오른쪽 위에 전하를 놓아 이온식을 완성해 보세요', ok: () => !!S.s1, hint: signH },
  { id: 'ox', tab: 'g2', label: '음이온식', text: '산소 원자가 전자 2개를 얻으면 산화 이온이 돼요. 이온식을 완성해 보세요', ok: () => !!S.s2, hint: signH },
  { id: 'name', tab: 'g2', label: '이름', text: '염소 원자가 전자 1개를 얻은 이온이에요. 이름은 무엇일까요? 카드를 끌어 놓아 보세요', ok: () => S.nm === 1, hint: () => look(ctr, '산소가 전자를 얻었을 때의 이름을 떠올려 봐요') },
  { id: 'read', tab: 'g2', label: '식읽기', text: '칼슘 이온 Ca²⁺은 칼슘 원자가 어떻게 되어 만들어졌을까요? 카드를 끌어 놓아 보세요', ok: () => S.rd === 0, hint: () => look(ctr, '오른쪽 위의 수와 부호가 무엇을 뜻하는지 떠올려 봐요') },
  { id: 'cu', tab: 'g3', label: '구리떨구기', text: '스포이트로 푸른색 황산 구리(Ⅱ) 수용액을 거름종이 가운데에 떨어뜨려 보세요', ok: () => !!S.d1, hint: () => dropH('cu') },
  { id: 'pred', tab: 'g3', label: '예상', text: '푸른색은 구리 이온(Cu²⁺)의 색이에요. 전류가 흐르면 어디로 움직일까요? 예상 카드를 끌어 놓아 보세요', ok: () => S.pd >= 0, hint: () => look(() => laP('cu'), '구리 이온의 전하와 두 전극을 견주어 봐요') },
  { id: 'run', tab: 'g3', label: '구리이동', text: '전원 장치의 전압을 올려, 푸른색이 어느 쪽으로 움직이는지 확인해 보세요', ok: () => !!S.run, hint: () => runH('cu')() },
  { id: 'see', tab: 'g3', label: '이온보기', text: '돋보기를 푸른색 자리에 놓아, 이온들이 가는 쪽을 살펴본 뒤 실험대로 돌아오세요', ok: () => !!S.see, hint: () => (S.vi ? (A.t - (A.z0 || 0) < 6 ? look(() => at(0, ZY), '이온마다 어느 쪽으로 움직이는지 살펴봐요') : backH()) : S.cu === null || S.V < 1 ? runH('cu')() : H(lnP, () => laP('cu'), '돋보기를 끌어 푸른색 위에 놓아요')) },
  { id: 'why', tab: 'g3', label: '이동까닭', text: '구리 이온은 왜 (−)극 쪽으로 움직였을까요? 카드를 끌어 놓아 보세요', ok: () => S.wy === 0, hint: () => (S.vi ? backH() : look(() => laP('cu'), '서로 다른 전하 사이에는 끌어당기는 힘이 작용해요')) },
  { id: 'mn', tab: 'g3', label: '보라이동', text: '보라색은 과망가니즈산 이온(MnO₄⁻)의 색이에요. 떨어뜨리고 어느 쪽으로 가는지 보세요', ok: () => !!S.mr, hint: () => runH('mn')() },
  { id: 'swap', tab: 'g3', label: '전극바꾸기', text: '전극에 물린 집게를 반대쪽으로 끌어 바꾸어 연결하면, 색은 어떻게 움직일까요?', ok: () => !!S.sr, hint: () => (S.vi ? backH() : S.sw === S.w0 ? H(() => cp(0), () => cp(1), '집게를 끌어 반대쪽 전극에 놓아요') : S.cu === null && S.mn === null ? dropH('mn') : S.V < 1 ? voltH() : look(() => laP(S.mn === null ? 'cu' : 'mn'), '색이 움직이는 쪽이 달라졌는지 지켜봐요')) },
];
const GROUPS = [{ id: 'g1', tab: '1 이온 만들기', name: '전자를 잃거나 얻어 이온 만들기' }, { id: 'g2', tab: '2 이온식', name: '이온을 이온식으로 나타내기' }, { id: 'g3', tab: '3 이온의 이동', name: '전류를 흘려 이온의 이동 관찰하기' }];
const shell = new StageShell({
  unit: '22-2-4-2-02', title: '이온', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ ions: S.dx.join(' '), predict: S.pd < 0 ? '' : QZ.pd.t[S.pd] }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, atom: S.at, electrons: S.e, charge: qOf(), ionsMade: S.dx, formulas: [S.s1 && 'Na+', S.s2 && 'O2-'].filter(Boolean), predictCu: S.pd < 0 ? '' : QZ.pd.t[S.pd], voltage: S.V, minusPole: S.sw ? '오른쪽' : '왼쪽', blueMm: S.cu === null ? null : Math.round(S.cu), purpleMm: S.mn === null ? null : Math.round(S.mn), viewing: S.vi ? SOL[S.vi].nm : '' });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; S.vi = ''; enter(); }
function enter() { W.size(); lab.home(); A = fr(); place_(); stage(); A.P.forEach((p, i) => { [p.x, p.y, p.z] = tgt(i); }); frame(true); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '원자가 전자를 잃으면 (+)전하를 띠는 <b>양이온</b>, 전자를 얻으면 (−)전하를 띠는 <b>음이온</b>이 돼요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '<b>이온식</b>은 원소 기호 오른쪽 위에 잃거나 얻은 전자의 수와 전하의 부호를 써요(1은 쓰지 않아요)', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '전류를 흘려 주면 <b>양이온은 (−)극</b> 쪽으로, <b>음이온은 (+)극</b> 쪽으로 움직여요. 이온이 전하를 띠기 때문이에요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 190, W.W - 190), Math.max(p.y, W.top + 60), t, ms); }, upP = () => (Q() ? { x: W.W / 2, y: qS().y - 76 } : fillOn() ? { x: W.W / 2, y: fS().y - fS().s * .95 } : { x: ctr().x, y: ctr().y + Rpx() * 1.12 });

/* ───────── 사건 ───────── */
const tgt = (i) => { const [x, y, z] = ePos(i, S.e), c = Math.cos(A.rot), s = Math.sin(A.rot); return [x * c + z * s, CY + y, -x * s + z * c]; };
function sync(from) { while (A.P.length > S.e) A.P.pop(); while (A.P.length < S.e) A.P.push(from ? { ...from } : { x: 0, y: CY, z: 0 }); A.mv = 1.5; lab.R.shadowMap.needsUpdate = true; }
function quiz(i) {
  const [q, s] = Q(), Z = QZ[q], p = qS(); if (Z.a >= 0 && i !== Z.a) { wrong(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3800); return; } S[s] = i; shell.clearBubbles(); if (Z.a < 0) sound.ding(); else sound.chime(); if (q === 'nm') { A.jt = A.t + 2.4; S.dx.includes('Cl') || S.dx.push('Cl'); return; } if (q === 'rd' && !S.dx.includes('Ca')) S.dx.push('Ca'); stage();
}
/** 전자 수가 바뀐 뒤 판정(inn: 넣음) */
function judge(inn) {
  const q = qOf(), u = EL[S.at][2], nm = EL[S.at][0]; if (isIon() && !S.dx.includes(S.at)) S.dx.push(S.at);
  if (isIon()) { sound.chime(); if (S.g === 'g1' && S.at === 'Li' && !S.l) { S.l = 1; stage(); return; } if (S.at === 'F' && !S.f) { S.f = 1; A.jt = A.t + 3; } if (S.at === 'Mg' && !S.mg) { S.mg = 1; A.jt = A.t + 2.6; } hi(upP(), `${ionName(S.at)}이 됐어요!`, 2400); return; }
  if (inn) sound.ding(); else sound.tap(); if (!q) hi(upP(), '양성자와 전자의 수가 같아서 전기적으로 중성이에요', 2600); else if (q * u < 0 || Math.abs(q) > Math.abs(u)) { wrong(); const T = nm + ((nm.charCodeAt(nm.length - 1) - 0xAC00) % 28 ? '은' : '는'); hi(upP(), `${T} 보통 전자 ${Math.abs(u)}개를 ${u > 0 ? '잃어요' : '얻어요'}`, 2600); }
}
function gain(from) { if (qOf() <= -3) { wrong(); hi(upP(), '전자를 더 넣지 않아도 돼요. 바깥으로 끌어내 봐요', 2400); return; } S.e++; sync(from); judge(true); }
function settle() { A.jt = 0; A.fd = ''; stage(); shell.clearBubbles(); }
function sign(i) {
  const u = EL[S.at][2], q = NQ[i]; if (q !== u) { wrong(); hi(upP(), q * u < 0 ? '양성자와 전자 가운데 어느 쪽이 더 많은가요?' : '짝이 없는 전하는 몇 개인가요?', 2800); return; } A.fd = S.at; if (S.at === 'Na') S.s1 = 1; else S.s2 = 1; if (!S.dx.includes(S.at)) S.dx.push(S.at); A.jt = A.t + 2.8; sound.chime(); if (S.at === 'Na') hi(upP(), '1은 쓰지 않고 +만 써요', 2600);
}
function put(n) { if (n === 'mn' && S.wy !== 0) { wrong(); hi(drP(n), '먼저 푸른색 황산 구리(Ⅱ) 수용액으로 실험해요', 2400); return; } S[n] = 0; for (const k of n === 'cu' ? ['tc', 'oc', 'fc'] : ['tm', 'om', 'fm']) S[k] = 0; if (n === 'cu') S.d1 = 1; else S.d2 = 1; sound.ding(); A.pk = ''; }
function see(n) { S.vi = n; A.lx = null; A.z = 0; sound.chime(); shell.clearBubbles(); frame(true); A.z0 = A.t; if (S.V < 1) hi({ x: W.W / 2, y: W.top + 120 }, '전류가 흐르지 않아서 한쪽으로 움직이지 않아요', 3200); }
function swap() { if (S.V > 0) A.off = 1; S.V = 0; S.sw = S.sw ? 0 : 1; S.s0 = 1; S.mb = S.tc = S.tm = 0; S.oc = S.cu || 0; S.om = S.mn || 0; sound.tap(); hi(cp(0), A.off ? '전원을 끄고 바꾸어 연결했어요. 전압을 다시 올려 봐요' : '바꾸어 연결했어요', 2600); A.off = 0; }
/** 전류가 흐르는 동안 색 있는 이온이 움직임(1초 = 실험 1분) */
function flow(dt) {
  if (S.V <= 0 || Q()) return; let m = 0; for (const n of ['cu', 'mn']) { if (S[n] === null) continue; const o = SOL[n], x = clamp(S[n] + o.q * neg() * o.k * S.V * dt, -XM, XM); if (x === S[n]) continue; m = Math.max(m, Math.abs(x - S[n])); S[n] = x; S[n === 'cu' ? 'tc' : 'tm'] += dt; S[n === 'cu' ? 'fc' : 'fm'] += dt; } if (!m) return; S.mb += m; live = Math.max(live, .1);
  let ok = 0; if (!S.run && S.pd >= 0 && S.cu !== null && Math.abs(S.cu) >= 8) { ok = S.run = 1; hi({ x: laP('cu').x, y: laP('cu').y - 84 }, `내 예상은 '${QZ.pd.t[S.pd]}', 결과는 '(−)극 쪽'이에요`, 4200); } if (!S.mr && S.wy === 0 && S.mn !== null && Math.abs(S.mn) >= 8) { ok = S.mr = 1; S.w0 = S.sw; S.mb = 0; } if (!S.sr && S.mr && S.sw !== S.w0 && S.mb >= 8) ok = S.sr = 1; if (ok) { sound.chime(); talk(); push(); } else if ((A.sv = (A.sv || 0) + dt) > 3) { A.sv = 0; push(); }
}

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 5 && Math.abs(y - q.y) < q.h / 2 + 5 ? { n, x: q.x, y: q.y } : null), o = (a) => a.find(Boolean) || null, ci = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null); if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i))));
  if (S.g === 'g3') { if (S.vi) return bx('sw', swP()); return o([ci('ln', lnP(), LR() + 14), bx('np', npP()), ci('v', knP(), 40), ...['cu', 'mn'].map((n) => { const p = drP(n), r = lab.u; return Math.abs(x - p.x) < r * .5 && y > p.y - r * .75 && y < p.y + r * .95 ? { n: 'd' + n, x: p.x, y: p.y, k: n } : null; }), ci('p0', cp(0), 46), ci('p1', cp(1), 46)]); }
  if (fillOn()) return A.fd ? null : o(NT.map((_, i) => bx('n' + i, nH(i)))); if (free()) { const b = o(KEY.map((_, i) => bx('k' + i, elH(i)))); if (b) return b; } if (A.jt) return null;
  let b = null, z = 1e9; A.P.forEach((p, i) => { const q = at(p.x, p.y, p.z), r = Math.hypot(x - q.x, y - q.y) - p.z * 8; if (Math.hypot(x - q.x, y - q.y) < Math.max(44, lab.u * ER * 1.6) && r < z) { z = r; b = { n: 'a' + i, x: q.x, y: q.y, i }; } }); if (b) return b; const p = dsP(); return Math.abs(x - p.x) < lab.u * 1.05 && Math.abs(y - p.y) < lab.u * .6 + 12 ? { n: 't', x, y } : null;
}
function grab(d) { live = .3; if (d.n[0] === 'a') { A.P.splice(Math.min(d.i, A.P.length - 1), 1); S.e--; sync(); } if (d.n === 'v') d.v0 = S.V; }
function volt(x) { const a = at(kX(0), .36, SZ + .7).x, b = at(kX(V0), .36, SZ + .7).x; return Math.round(clamp((x - a) / (b - a), 0, 1) * V0); }
function move(d) { live = .3; if (d.n === 'ln') A.lx = { x: d.x, y: d.y }; if (d.n === 'v') { const v = volt(d.x); if (v !== S.V) { S.V = v; sound.tick ? sound.tick() : sound.tap(); } } }
function drop(d, cancel) {
  const n = d.n, still = Math.hypot(d.x - d.x0 + d.dx, d.y - d.y0 + d.dy) < 12, i = +n.replace(/\D+/, '');
  if (n[0] === 'a' || n === 't') { const c = ctr(), q = lab.pick(d.x, d.y, 0), f = { x: q.x, y: q.y, z: .3 }, inn = Math.hypot(d.x - c.x, d.y - c.y) < Rpx() * 1.02; if (n === 't') { if (!cancel) { if (inn) gain(f); else hi({ x: d.x, y: d.y - 70 }, '원자 안으로 끌어 넣어요', 1800); } } else if (cancel || inn) { S.e++; sync(f); } else if (qOf() > 3 || S.e < 1) { S.e++; sync(f); wrong(); hi(upP(), '전자를 더 떼어 내지 않아도 돼요', 2200); } else judge(false); talk(); push(); return; }
  if (cancel) { A.lx = null; talk(); return; }
  if (n[0] === 'c') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(i); else if (still) hi({ x: q.x, y: q.y - 76 }, '카드를 점선 칸으로 끌어 놓아요', 2000); }
  else if (n === 'np') { if (still) { S.cu = S.mn = null; S.V = 0; S.mb = 0; sound.tap(); hi(npP(), '새 거름종이로 바꾸고 전원을 껐어요', 2000); } }
  else if (n[0] === 'n') { const p = numP(); if (Math.hypot(d.x - p.x, d.y - p.y) < 95) sign(i); else hi({ x: d.x, y: d.y - 60 }, '기호 오른쪽 위의 점선 칸으로 끌어 놓아요', 1800); }
  else if (n[0] === 'k') { if (still) { S.at = KEY[i]; S.e = EL[S.at][1]; A.P = []; sync(); sound.tap(); } }
  else if (n[0] === 'd') { const p = at(0, .13, 0); if (Math.abs(d.x - p.x) < lab.u * 2.3 && Math.abs(d.y + lab.u * .35 - p.y) < lab.u * 1.25) put(d.k); else hi({ x: d.x, y: d.y - 90 }, '거름종이 위로 끌어요', 1800); }
  else if (n[0] === 'p' && !S.mr) { hi(cp(i), '보라색이 움직이는 쪽까지 확인한 뒤에 바꾸어 연결해요', 2600); }
  else if (n[0] === 'p') { const p = lab.pick(d.x, d.y, CZ), o = i ? neg() : -neg(); if (p.x * o < 0) swap(); else if (!still) hi(cp(i), '반대쪽 전극으로 끌어요', 1800); }
  else if (n === 'ln') { let b = '', m = lab.u * .85; for (const k of ['cu', 'mn']) { if (S[k] === null) continue; const p = laP(k), q = Math.hypot(d.x - p.x, d.y - p.y); if (q < m) { m = q; b = k; } } if (b) see(b); else { A.lx = null; if (!still) hi({ x: d.x, y: d.y - 80 }, S.cu === null && S.mn === null ? '먼저 수용액을 떨어뜨려요' : '색이 있는 자리에 놓아요', 1800); } }
  else if (n === 'sw') { if (still) { S.vi = ''; if (S.V >= 1) S.see = 1; sound.tap(); shell.clearBubbles(); frame(true); } }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g3') { if (S.vi) { S.vi = ''; if (S.V >= 1) S.see = 1; frame(true); } else if (S.cu === null) put('cu'); else if (S.V < 1) { S.V = 12; sound.tap(); } else if (S.run && !S.see) see('cu'); else if (S.wy === 0 && S.mn === null) put('mn'); else if (S.mr) swap(); }
  else if (fillOn()) { if (!A.fd) sign(NQ.indexOf(EL[S.at][2])); }
  else if (!A.jt) { if (free() && isIon()) { S.at = KEY[(KEY.indexOf(S.at) + 1) % 8]; S.e = EL[S.at][1]; A.P = []; sync(); } else if (qOf() < EL[S.at][2]) { S.e--; sync(); judge(false); } else gain({ x: 1.6, y: CY - .6, z: .3 }); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t), btn = (c, p, t, s = 17) => { c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#1F6F5C'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); };
const big = (t) => `<span style="font-size:32px;font-weight:700;line-height:1.3">${t}</span>`, cd = new V3(), v0 = new V3();
function faceCam(m) { m.getWorldPosition(v0); cd.copy(lab.cam.position).sub(v0).normalize().multiplyScalar(m.r * 1.03); m.s.position.copy(cd); }
/** 전하 짝짓기: 위 (+) 양성자, 아래 (−) 전자 */
function pairs(c) {
  const T = tall(), z = EL[S.at][1], n = Math.max(z, S.e), per = T ? 20 : 10, r = T ? 14 : 14, st = T ? 33 : 34, rows = Math.ceil(n / per), w = Math.max(Math.min(n, per) * st + 30, 230), L = T ? W.W / 2 : Math.max(w / 2 + 20, (W.W / 2 - Rpx()) / 2), rh = 80, y0 = T ? W.top + 104 : ctr().y - rows * rh / 2 + 8, x0 = L - Math.min(n, per) * st / 2 + st / 2;
  c.beginPath(); c.roundRect(L - w / 2, y0 - 26, w, rows * rh + 4, 18); c.fillStyle = 'rgba(255,255,255,.93)'; c.fill(); const dot = (x, y, p, lone) => { if (lone) { c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.fillStyle = p ? '#F6C9C4' : '#C5DAF5'; c.fill(); } c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = p ? '#E2574C' : '#2F6FC4'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + 6, y); if (p) { c.moveTo(x, y - 6); c.lineTo(x, y + 6); } c.stroke(); };
  for (let i = 0; i < n; i++) { const x = x0 + (i % per) * st, y = y0 + Math.floor(i / per) * rh, a = i < z, b = i < S.e; if (a && b) { c.strokeStyle = '#A9B6B0'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 34); c.stroke(); } if (a) dot(x, y, true, !b); if (b) dot(x, y + 34, false, !a); }
  const q = qOf(); tag('pr', { x: L, y: y0 - 30 }, 'name', `양성자 <b style="color:#B93A30">${z}개</b> · 전자 <b style="color:#245AA3">${S.e}개</b>`, -36); if (S.ch === 1 && !T && !fillOn()) tag('pq', { x: L, y: y0 + rows * rh - 14 }, 'name', q ? `전체 전하 <b>${q > 0 ? '+' : '−'}${Math.abs(q)}</b>` : '전체 전하 <b>0</b> (중성)');
}
function sAtom(V_, d, dt, idle) {
  const T = tall(), q = Q(), fo = fillOn(), hid = hide(), fz = free(); AG.visible = !hid; DISH.visible = !q && !fo; DISH.y.visible = DISH.visible && !A.jt && (idle || !!(d && d.n === 't')); if (DISH.visible) { DISH.L.forEach(faceCam); const p = DISH.position; tag('ds', at(p.x, 0, p.z + .95), 'name', '전자', -2); }
  A.rot += dt * .2; A.fc = ((A.fc || 0) + 1) % (W.low ? 3 : 2); if (!A.fc) live = Math.max(live, .001); if (A.mv > 0) { A.mv -= dt; live = Math.max(live, .05); }
  if (hid) { tag('nm', ctr(), 'name', `<span style="font-size:64px;font-weight:700;line-height:1.3">${ion('Ca')}</span>`); }
  else {
    NUC.scale.setScalar(.85 + EL[S.at][1] * .012); for (const k in NL) { NL[k].visible = k === S.at; } cd.copy(lab.cam.position).sub(NUC.position).normalize().multiplyScalar(.47); NL[S.at].position.copy(NUC.position).add(cd); const top = S.e ? ePos(S.e - 1, S.e)[3] : 0; RING.forEach((m, i) => { m.visible = i <= top; });
    EP.forEach((m, i) => { const p = A.P[i]; m.visible = !!p; if (!p) return; const [x, y, z] = tgt(i), f = A.mv > 0 ? 8 : 30; p.x = damp(p.x, x, f, dt); p.y = damp(p.y, y, f, dt); p.z = damp(p.z, z, f, dt); m.position.set(p.x, p.y, p.z); m.s.position.set(0, 0, 0); v0.copy(m.position); cd.copy(lab.cam.position).sub(v0).normalize().multiplyScalar(ER * 1.03); m.s.position.copy(cd); });
    const w = qOf(), I = isIon(), nm = EL[S.at][0], up = at(0, CY + SHELL[top][1] + .12), known = !(q && q[0] === 'nm') && !(q && q[0] === 'ch'); tag('nm', up, I || !w ? 'pill' : 'name', !w ? `${nm} 원자 ${S.at} <small>전기적으로 중성</small>` : !known ? (q[0] === 'nm' ? `${ion('Cl')}` : '전자를 잃은 리튬') : I ? (fo && !A.fd ? ionName(S.at) : `${ionName(S.at)} ${ion(S.at)} <small>${w > 0 ? '양이온' : '음이온'}</small>`) : `전자 ${Math.abs(w)}개를 ${w > 0 ? '잃음' : '얻음'}`, -8);
  }
  EH.visible = !!d && (d.n[0] === 'a' || d.n === 't'); if (EH.visible) { const p = lab.pick(d.x, d.y, 1); EH.position.set(p.x, p.y, 1); faceCam(EH); }
  if (fz) tag('dx', T ? { x: W.W / 2, y: W.H - 100 } : { x: W.W / 2 + Rpx() + 200, y: W.top + 44 }, 'name', `<b>만든 이온 ${S.dx.length}/8</b>${T ? ' &nbsp;' : '<br>'}${KEY.map((k, i) => `<span style="font-size:17px;font-weight:700;color:${S.dx.includes(k) ? '#1F6F5C' : '#9AA8A1'}">${S.dx.includes(k) ? ion(k) : '?'}</span>${!T && i === 3 ? '<br>' : ' &nbsp;'}`).join('')}`);
  const pl = plan(); V_.back = (c) => { if (!hid) pairs(c); if (pl && !q && !fo && idle && !hid && !A.jt && S.e > EL[S.at][1] - EL[S.at][2]) { const p = atP(front()); c.strokeStyle = YE_; c.lineWidth = 5; c.beginPath(); c.arc(p.x, p.y, lab.u * ER + 5, 0, 7); c.stroke(); } if (EH.visible) { const p = ctr(); c.setLineDash([12, 9]); c.strokeStyle = '#1F6F5C'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, Rpx(), 0, 7); c.stroke(); c.setLineDash([]); } if (fz) KEY.forEach((k, i) => { const p = elH(i); btn(c, p, k, 19); if (k === S.at) { c.fillStyle = '#1F6F5C'; c.fill(); c.fillStyle = '#fff'; c.fillText(k, p.x, p.y + 1); } }); if (fo) formula(c, d); };
  if (fo && d && d.n[0] === 'n') V_.front = (c) => card(W, c, { ...nH(0), x: d.x, y: d.y }, NT[+d.n[1]]);
}
/** 이온식 칠판: 기호와 전하를 놓을 칸 */
function formula(c, d) {
  const q = fS(), s = q.s; c.beginPath(); c.roundRect(W.W / 2 - s * 1.5, q.y - s * .74, s * 3, s * 1.42, 18); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); c.fillStyle = '#20312A'; c.font = FN(s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(S.at, q.x - s * .1, q.y + 5);
  if (A.fd) { c.font = FN(s * .5, 700); c.fillStyle = '#1F6F5C'; c.fillText(NT[NQ.indexOf(EL[S.at][2])], q.bx, q.by + 2); } else { c.setLineDash([7, 6]); c.strokeStyle = d ? '#D88A00' : '#5E7269'; c.lineWidth = 3; c.beginPath(); c.roundRect(q.bx - q.bw / 2, q.by - q.bh / 2, q.bw, q.bh, 8); c.stroke(); c.setLineDash([]); NT.forEach((t, i) => { if (!(d && d.n === 'n' + i)) card(W, c, nH(i), t); }); }
}
const POLE = (i) => (i ? '<b>(−)극</b>' : '<b style="color:#B93A30">(+)극</b>'), ln_ = (c, x, o, t) => (x === null ? '' : `<br>${c} <b>${Math.floor(t)}분</b> 동안 <b>${Math.round(Math.abs(x - o))} mm</b>${Math.abs(x) >= XM && Math.abs(x - o) >= 1 ? ' <small>끝까지 감</small>' : ''}`);
function sPaper(V_, d, dt, idle) {
  const q = Q(), T = tall(); paper(); flow(dt); WIRE[0].visible = !S.sw; WIRE[1].visible = !!S.sw; CLIP.forEach((g, i) => { const o = i ? neg() : -neg(), hd = d && d.n === 'p' + i, p = hd ? lab.pick(d.x, d.y, CZ) : null; g.position.set(hd ? p.x : o * CX, hd ? Math.max(.3, p.y) : .24, CZ); g.y.visible = !q && (idle || !!hd) && !!S.mr; if (!hd) tag('e' + i, at(o * (CX + .1), .12, 1.2), 'name', POLE(i), 0); });
  if (A.vv !== S.V) { A.vv = S.V; const c = vc.getContext('2d'); c.fillStyle = '#1B2B26'; c.fillRect(0, 0, 256, 96); c.fillStyle = S.V ? '#8CF0C4' : '#5B7A6E'; c.font = '700 66px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(S.V + ' V', 128, 52); VT.needsUpdate = true; live = Math.max(live, .1); } KNB.position.x = kX(S.V); KNB.material.emissiveIntensity = q ? 0 : .3;
  for (const n of ['cu', 'mn']) { const g = DR[n], hd = d && d.n === 'd' + n; g.visible = !q; if (hd) { const p = lab.pick(d.x, d.y, g.position.z), k = at(0, .13, 0); g.top.position.set(p.x - g.position.x, Math.max(.9, p.y + .1), Math.abs(d.y - k.y) < lab.u * 1.6 ? 0 : 0); } else g.top.position.set(0, .92, 0); const bl = g.top.children[2]; bl.userData.m ??= bl.material; bl.material = n === 'mn' && S.wy !== 0 ? GR : bl.userData.m; if (!q) tag('d' + n, at(g.position.x, 0, g.position.z + .45), 'name', `${SOL[n].nm.replace(' 수용액', '')}<br>수용액`, 0); }
  if (!q) { tag('pp', at(0, 0, 1.3), 'name', '<small style="margin:0">질산 칼륨 수용액을 적신 거름종이 (눈금 mm)</small>', 2); if (S.cu !== null || S.mn !== null) tag('tm', T ? { x: W.W / 2, y: W.top + 62 } : { x: 176, y: W.top + 44 }, 'name', `<b>${S.s0 && S.sw !== S.w0 ? '바꾼 뒤 ' : ''}움직인 거리</b> <small>실제보다 60배 빠르게</small>${ln_('푸른색', S.cu, S.oc, S.tc)}${ln_('보라색', S.mn, S.om, S.tm)}`); }
  V_.back = (c) => { if (!q) btn(c, npP(), '새 거름종이'); }; V_.front = (c) => { if (Q()) return; const p = lnP(), R = LR(); c.lineCap = 'round'; c.strokeStyle = '#8A5A2B'; c.lineWidth = 15; c.beginPath(); c.moveTo(p.x + R * .74, p.y + R * .74); c.lineTo(p.x + R * 1.3, p.y + R * 1.3); c.stroke(); c.beginPath(); c.arc(p.x, p.y, R, 0, 7); c.fillStyle = 'rgba(214,240,246,.45)'; c.fill(); c.strokeStyle = '#F2B138'; c.lineWidth = 8; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.beginPath(); c.arc(p.x, p.y, R * .74, 3.5, 4.4); c.stroke(); };
}
const GR = mat(0x8B958F, { roughness: .6 });
function sZoom(V_, d, dt) {
  const v = S.vi; fill(v); A.z = Math.min(1, A.z + dt * 1.8); A.fc = ((A.fc || 0) + 1) % (W.low ? 3 : 2); if (!A.fc || A.z < 1) live = Math.max(live, .001); const pop = 1 - (1 - A.z) ** 3, sp = S.V / 12 * .62; flow(dt * .25);
  ZM.forEach((m) => { m.x += m.q * neg() * sp * dt; if (m.x > 3.5) m.x = -3.5; if (m.x < -3.5) m.x = 3.5; m.g.position.x = m.x + Math.sin(A.t * 1.7 + m.h) * .09; m.g.position.y = ZY + m.y + Math.cos(A.t * 1.4 + m.h * 2) * .09; m.g.scale.setScalar(pop); faceCam(m.g); });
  const T = tall(), C = at(0, ZY), R = lab.u * 3.02, o = SOL[v]; tag('zi', T ? { x: W.W / 2, y: W.top + 62 } : { x: C.x + R + (W.W - C.x - R) / 2, y: C.y + 30 }, 'name', `<div style="width:${T ? 560 : Math.min(290, (W.W - 2 * R) / 2 - 60)}px;white-space:normal;word-break:keep-all;text-align:left;font-weight:600;line-height:1.5"><b style="font-size:20px">${o.nm}</b><br>${o.tx}</div>`);
  tag('zs', T ? { x: W.W / 2, y: C.y + R + 26 } : { x: (C.x - R) / 2, y: C.y + 30 }, 'name', '<div style="white-space:normal;word-break:keep-all;width:' + (T ? 560 : 230) + 'px;text-align:left;font-weight:600;line-height:1.5">거름종이에 적신 질산 칼륨의 K<sup>+</sup>, NO<sub>3</sub><sup>−</sup>도 있어요. 모두 색이 없어요</div>');
  [0, 1].forEach((i) => { const e = i ? neg() : -neg(); tag('zp' + i, T ? { x: C.x + e * R * .72, y: C.y + R * .86 } : { x: C.x + e * (R + (W.W / 2 - R) / 2), y: C.y - 60 }, 'pill', `${e < 0 ? '← ' : ''}${i ? '(−)극 쪽' : '(+)극 쪽'}${e > 0 ? ' →' : ''}`); });
  V_.back = (c) => { c.save(); c.beginPath(); c.rect(0, 0, W.W, W.H); c.moveTo(C.x + R, C.y); c.arc(C.x, C.y, R, 0, Math.PI * 2); c.fillStyle = '#D5E4DF'; c.fill('evenodd'); c.restore(); c.strokeStyle = '#20312A'; c.lineWidth = 12; c.beginPath(); c.arc(C.x, C.y, R, 0, 7); c.stroke(); c.strokeStyle = '#7C9189'; c.lineWidth = 3; c.beginPath(); c.arc(C.x, C.y, R - 6, 0, 7); c.stroke(); btn(c, swP(), '실험대로 돌아가기'); };
}
function cards(V_, d) { const q = Q(), b0 = V_.back; if (!q) return; const Z = QZ[q[0]], i = d && d.n[0] === 'c' ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; V_.front = i >= 0 ? (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]) : null; }
let zoomed = null;
W.onTick = (dt) => {
  dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d, idle = !shell.locked && !d; A.t += dt; live = Math.max(0, live - dt);
  if (A.jt && A.t > A.jt && !d && !window.__stage?.hush) { settle(); talk(); push(); }
  frame(); const g3 = S.g === 'g3', z = g3 && !!S.vi; if (zoomed !== z) { zoomed = z; ROOM.forEach((m) => { m.visible = !z; }); lab.scene.background = z ? BG : null; lab.touch(500); lab.R.shadowMap.needsUpdate = true; }
  AG.visible = !g3; if (g3) { DISH.visible = false; EH.visible = false; } TB.visible = g3 && !z; ZG.visible = z; (g3 ? (z ? sZoom : sPaper) : sAtom)(V_, d, dt, idle);
  cards(V_, d); kit.end(); W.V = V_; lab.render(dt, !!d || live > 0);
};

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, lab, W, pos: { qH, qS, nH, numP, ctr, atP, front: () => atP(front()), off: offP, dsP, knP, vP: (v) => at(kX(v), .36, SZ + .7), drP, laP, mid: () => at(0, .5, 0), cp, lnP, npP, swP, elH } };   // 자동 점검용
