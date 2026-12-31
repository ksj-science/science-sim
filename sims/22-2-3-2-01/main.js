// 파동의 발생과 전달 — ① 물결 연못 ② 용수철 파동 재기 ③ 조건에 맞는 파동 만들기 (A안, 3D)
import { limb3 } from '../../lib/people3d.js';
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, rbox } from '../../lib/lab3d.js';
import { Pond, POND_R } from './pond.js';

const G = ['g1', 'g2', 'g3'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, V3 = THREE.Vector3;   // ts: 자동 점검용 빠르기
const ROOM = lab.scene.children.filter((m) => m.isMesh);   // 연못에서는 실험실 책상·벽을 감춤
const QZ = {
  guess: { t: ['물결을 따라 밀려가요', '제자리에서 위아래로 움직여요', '물방울 쪽으로 끌려와요'], a: -1 },
  energy: { t: ['물', '물방울', '에너지'], a: 2, w: ['흰 물 알갱이는 나뭇잎까지 갔나요, 제자리에 있었나요?', '물방울은 떨어진 곳에 그대로 섞였어요', ''] },
  same: { t: ['파장이 길어져요', '파장이 짧아져요', '파장은 그대로예요'], a: 2, w: ['점선(처음 파동)과 마루의 가로 자리를 견주어 봐요', '점선(처음 파동)과 마루의 가로 자리를 견주어 봐요', ''] },
  freq: { t: ['진동수가 작아져요', '진동수가 커져요', '진동수는 그대로예요'], a: 1, w: ['주기 옆에 적힌 진동수를 다시 견주어 봐요', '', '주기 옆에 적힌 진동수를 다시 견주어 봐요'] },
};
const ME = [['소리', 0, '꽹과리 소리는 공기가 진동해서 귀까지 전해져요'], ['빛', 1, '햇빛은 아무것도 없는 우주를 지나 지구에 와요'], ['물결파', 0, '물결은 물이 진동해서 퍼져 나갔어요'], ['전파', 1, '우주에 있는 인공위성과도 전파로 통신해요'], ['지진파', 0, '지진은 땅이 진동해서 전해져요']];
const VT = [.6, 1, 1.5], VN = ['느슨하게', '보통', '팽팽하게'], CO = [['파장 0.5 m', 'L'], ['진폭 0.5 m', 'A'], ['주기 0.5초', 'T']], LEN = 3;
const fresh = () => ({ g: 'g1', gu: -1, n: 0, duck: 0, leaf: 0, far: 0, dk: [.45, .05], lf: [-.42, .26], rain: null, qe: -1, me: [-1, -1, -1, -1, -1], shake: 0, L: 0, Am: 0, Pd: 0, r: [[.62, -.55], [1.16, -.55]], m: [.5, 1.2], A: .3, T: .8, v: 1, rx: 1.2, A0: .3, up: 0, qs: -1, ph: [null, null, null], ts: [.8], qf: -1, pz: 0 });
/* gu: 예상, n: 떨어뜨린 수, duck: 오리를 봄, leaf: 도착 시간(초), far: 나뭇잎을 옮김, dk·lf: 자리(m), rain: 스포이트 자리, me: 나눈 칸, shake: 손으로 흔듦, L·Am·Pd: 잰 파장·진폭·주기, r: 자의 두 끝(m), m: 그래프의 두 선(초), A·T·v: 진폭·주기·팽팽함, rx: 빨간 고리 자리, up: 진폭을 바꿔 봄, ph: 찍은 사진 [A, T, v, 위상], ts: 써 본 주기, pz: 멈춤 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ t: 0, t0: -1, x0: 0, z0: 0, wait: 0, hs: [], dh: [], hy: 0, rv: 0, dir: 0, n5: 0, ex: 0, act: 0, f: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, YE = 0xF2B138, RC = '#D8432F', BC = '#2F5FB3', at = (x, y, z = 0) => lab.px(x, y, z), m2 = (v) => v.toFixed(2);
const gp = (x, y, h = 0) => { lab.ray.setFromCamera(new THREE.Vector2(x / W.W * 2 - 1, 1 - y / W.H * 2), lab.cam); const r = lab.ray.ray, k = (h - r.origin.y) / r.direction.y; return { x: r.origin.x + r.direction.x * k, z: r.origin.z + r.direction.z * k }; };
const sh = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; }, mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); return e; };
const ring = (g, r, y = .02) => { const h = mesh(new THREE.RingGeometry(r, r + .08, 44), new THREE.MeshBasicMaterial({ color: YE, toneMapped: false }), 0, y); h.rotation.x = -Math.PI / 2; g.ring = h; g.add(h); return g; }, tool = (g) => { g.p = new V3(); g.fresh = true; return lab.add(g); };

/* ───────── ① 연못 ───────── */
const PS = 2.6, GY = .035 * PS, pond = new Pond(lab.R); pond.g.scale.setScalar(PS); lab.add(pond.g); const SKY = new THREE.Color(0xCFE6EE), PG = [pond.g];
const dropGeo = lathe([[0, 0], [.1, .02], [.18, .09], [.21, .19], [.18, .3], [.1, .44], [.03, .58], [0, .64]], 40);
const DROP = [.62, 1].map((k) => { const g = new THREE.Group(), m = mesh(dropGeo, pond.dropM, 0, .16); m.scale.setScalar(k); m.castShadow = true; g.add(m, blob(.24 * k)); g.m = m; return tool(ring(g, .34)); });
const PIP = (() => { const g = new THREE.Group(), b = new THREE.Group(), gl = new THREE.MeshPhysicalMaterial({ color: 0xE4F4FA, roughness: .05, transparent: true, opacity: .55 }); b.add(mesh(lathe([[.02, 0], [.05, .12], [.09, .2], [.09, .62]], 28), gl), mesh(lathe([[.012, .02], [.04, .12], [.07, .2], [.07, .48], [0, .48]], 24), pond.dropM), mesh(lathe([[.1, .6], [.12, .66], [.17, .78], [.17, .95], [.09, 1.08], [0, 1.1]], 32), mat(0xD8573F, { roughness: .45 }))); b.position.y = .12; g.b = b; sh(b); g.add(b, blob(.22)); return tool(ring(g, .34)); })();
const LAND = lab.add(mesh(new THREE.RingGeometry(.2, .26, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthWrite: false }))); LAND.rotation.x = -Math.PI / 2; LAND.renderOrder = 9;
const DR = lab.add(ring(new THREE.Group(), .34, 0)), LR = lab.add(ring(new THREE.Group(), .36, 0));
const SRC = [8, 16, 14], shelfP = (k) => (tall() ? { x: -1.5 + k * 1.5, z: 4.15 } : { x: 4.05, z: -2.35 + k * 2.08 }), pw = (o, h = 0) => at(o.x * PS, h, o.z * PS), D2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* ───────── ②③ 용수철 실험대 ───────── */
const K = 2.7, YC = 2.62, X0 = -LEN * K / 2, wx = (x) => X0 + x * K, wy = (y) => YC + y * K, BZ = -.3, LG = new THREE.Group(); lab.add(LG);
{ const pw_ = 3.2, ph_ = 1.44, k = 400, bd = mesh(new THREE.PlaneGeometry(pw_ * K, ph_ * K), new THREE.MeshStandardMaterial({ roughness: .85, map: tex(pw_ * k, ph_ * k, (c, w, h) => {
  c.fillStyle = '#FBFDFC'; c.fillRect(0, 0, w, h); const px = (x) => (x + .1) * k, py = (y) => h / 2 - y * k; for (let i = 0; i <= 30; i++) { c.fillStyle = i % 5 ? '#C3D9E1' : '#6FA5BB'; c.fillRect(px(i / 10) - (i % 5 ? 1 : 2), 0, i % 5 ? 2 : 4, h); } for (let j = -7; j <= 7; j++) { c.fillStyle = j % 5 ? '#C3D9E1' : '#6FA5BB'; c.fillRect(0, py(j / 10) - (j % 5 ? 1 : 2), w, j % 5 ? 2 : 4); }
  c.fillStyle = '#33535F'; c.font = '700 34px sans-serif'; c.textAlign = 'center'; for (let i = 0; i <= 6; i++) c.fillText((i / 2).toFixed(1) + (i === 6 ? ' m' : ''), px(i / 2) - (i === 6 ? 26 : 0), h - 14); c.setLineDash([22, 14]); c.strokeStyle = '#33535F'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); }) }), 0, YC, BZ); bd.receiveShadow = true; bd.material.map.anisotropy = 8;
  const fm = mat(0x7C9AA3, { roughness: .45 }), fr_ = rbox(pw_ * K + .2, ph_ * K + .2, .1, .04, fm); fr_.geometry.computeBoundingBox(); const q = fr_.geometry.boundingBox.getCenter(new V3()); fr_.position.set(-q.x, YC - q.y, BZ - .03 - fr_.geometry.boundingBox.max.z); LG.add(bd, fr_); for (const d of [-1, 1]) LG.add(mesh(new THREE.BoxGeometry(.22, .72, .1), fm, d * 3, .36, BZ - .1), mesh(new THREE.BoxGeometry(.3, .08, 1), fm, d * 3, .04, BZ)); sh(fr_); }
const NR = 280, COIL = new THREE.InstancedMesh(new THREE.TorusGeometry(.125, .017, 7, 20), mat(0x8FA3B4, { metalness: .75, roughness: .28 }), NR); COIL.castShadow = true; COIL.frustumCulled = false; LG.add(COIL);
const RIB = new THREE.Group(); { const m = mat(0xD8432F, { roughness: .5 }), r = mesh(new THREE.TorusGeometry(.14, .04, 12, 30), m); r.rotation.y = Math.PI / 2; RIB.add(r); for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.09, 18, 12), m, s * .1, .2, .02); e.scale.set(1.25, .75, .5); e.rotation.z = s * .5; const t = mesh(new THREE.BoxGeometry(.05, .2, .02), m, s * .06, -.24, .03); t.rotation.z = s * .28; RIB.add(e, t); } RIB.add(mesh(new THREE.SphereGeometry(.055, 14, 10), m, 0, .19, .04)); sh(RIB); LG.add(RIB); }
const hand = (d) => { const g = new THREE.Group(), w = mat(0xF0C6A4, { roughness: .65 }), c = mat(0x3B78B8, { roughness: .8 }), L = (p, r) => g.add(limb3(p, r, w, 24, 16)), p = mesh(new THREE.SphereGeometry(1, 28, 20), w, d * .04, .0, -.17); p.scale.set(.25, .2, .12); g.add(p);
  for (let i = 0; i < 4; i++) { const R = .18 + [0, .012, .008, -.012][i]; L([2.7, 2.0, 1.3, .6, 0, -.55].map((a) => [d * (-.15 + i * .108), Math.sin(a) * R, Math.cos(a) * R]), (t) => .06 - .008 * t); }
  L([[d * .2, -.1, -.14], [d * .2, -.2, .02], [d * .1, -.21, .15], [d * -.05, -.17, .21]], (t) => .078 - .018 * t); L([[d * .06, -.03, -.17], [d * .24, -.1, -.13], [d * .48, -.2, -.08]], (t) => .15 - .045 * t);
  g.add(limb3([[d * .46, -.19, -.085], [d * .52, -.22, -.08], [d * .85, -.36, -.03], [d * 1.25, -.54, .04]], (t) => .145 + .07 * t, c, 24, 28)); sh(g); LG.add(g); return g; };
const HL = hand(-1), HR = hand(1);
const MET = (() => { const g = new THREE.Group(), wd = mat(0x9B5E3B, { roughness: .45 }), b = mesh(new THREE.CylinderGeometry(.3, .62, 1.5, 4), wd, 0, .87); b.rotation.y = Math.PI / 4; const f = mesh(new THREE.PlaneGeometry(.42, 1.1), mat(0xF3E6CF), 0, .88, .335); f.rotation.x = -.15; g.add(mesh(new THREE.BoxGeometry(1.02, .12, 1.02), mat(0x6E3F26), 0, .06), b, f); const r = new THREE.Group(); r.add(mesh(new THREE.CylinderGeometry(.018, .018, 1.75, 12), mat(0xB9C3C6, { metalness: .8, roughness: .3 }), 0, .875)); const w = mesh(lathe([[0, -.13], [.17, -.12], [.13, .12], [0, .13]], 4), mat(YE, { roughness: .35 })); w.rotation.y = Math.PI / 4; w.scale.z = .6; r.add(w); r.position.set(0, .28, .46); r.rotation.x = -.05; g.r = r; g.w = w; g.add(r, blob(.8)); sh(g); return lab.add(g); })();
const metP = () => (tall() ? { x: 2.9, z: 2.9 } : { x: 6.45, z: .6 }), wt = (T = S.T) => .5 + (T - .25) / 1.75 * 1.05, pull = () => (S.v - 1) * .22;
/* 손의 높이 기록 → 파동 */
const HZ = 200, HB = new Float32Array(HZ * 6); let hi_ = 0, hp = 0, ph = 0, amp = 0, acc = 0, since = 0; const rec = (h) => { hi_ = (hi_ + 1) % HB.length; HB[hi_] = h; };
const Hs = (s) => { const n = s * HZ, i = Math.floor(n); if (i >= HB.length - 2) return 0; const f = n - i, a = HB[(hi_ - i + HB.length) % HB.length], b = HB[(hi_ - i - 1 + HB.length) % HB.length]; return a + (b - a) * f; }, V = () => VT[S.v], yAt = (x) => Hs(x / V()), calm = () => { HB.fill(0); ph = 0; amp = 0; since = 0; A.hs = []; };
const LAM = () => V() * S.T, full = () => since > LEN / V() + S.T * .3;
/** 멈춘 파동에서 마루·골과 그 아래 '진동의 중심' */
function marks() { const o = [], N = 600; let a = yAt(0), b = yAt(LEN / N); for (let i = 2; i <= N; i++) { const c = yAt(i * LEN / N), x = (i - 1) * LEN / N; if (Math.abs(b) > .05 && x > .06 && x < LEN - .06) { if (b >= a && b > c) o.push({ x, y: b, k: 1 }); if (b <= a && b < c) o.push({ x, y: b, k: -1 }); } a = b; b = c; } return o; }

/* ───────── 자리·상태 ───────── */
const med = () => S.me.filter((v) => v >= 0).length, photos = () => S.ph.filter(Boolean).length, rul = () => (S.g === 'g2' && S.shake && (!S.L || !S.Am) && A.f) || (S.g === 'g3' && S.pz && !Q()), gph = () => S.g === 'g2' && S.L && S.Am;
const done = { g1: () => med() === 5, g2: () => !!S.Pd, g3: () => S.qf === QZ.freq.a };
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' ? (S.gu < 0 ? ['guess', 'gu'] : S.leaf && S.qe !== 2 ? ['energy', 'qe'] : null) : S.g === 'g3' ? (S.up && S.qs !== 2 ? ['same', 'qs'] : photos() === 3 && S.qf !== 1 ? ['freq', 'qf'] : null) : null), bins = () => S.g === 'g1' && A.n5 > 0, M5 = () => !window.__stage?.hush && S.g === 'g1' && S.qe === 2 && med() < 5;
const qH = (i) => { const w = tall() ? 480 : 340; return tall() ? { x: W.W / 2, y: W.H - 190 + i * 66, w, h: 54 } : { x: W.W / 2 + (i - 1) * (w + 22), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 76 } : { ...qH(1), y: qH(1).y - 68 });
const mH = (i) => (tall() ? { x: W.W / 2 + (i < 3 ? i - 1 : i - 3.5) * 170, y: W.H - 118 + (i < 3 ? 0 : 66), w: 150, h: 54 } : { x: W.W / 2 + (i - 2) * 172, y: W.H - 42, w: 154, h: 54 });
const bin = (j) => { const T = tall(), w = T ? 356 : 400, h = 128; return { x: W.W / 2 + (j ? 1 : -1) * (w / 2 + 10), y: T ? W.H - 236 : W.H - 150, w, h }; };
const wb = (i) => (tall() ? { x: i ? W.W - 82 : 82, y: W.H - 86, w: 146, h: 50 } : { x: 24 + 71 + i * 150, y: W.H - 182, w: 142, h: 48 });   // ① 잠깐 멈춤·잔잔하게
const cond = (i) => (tall() ? { x: W.W / 2 + (i - 1) * 244, y: W.H - 76, w: 232, h: 128 } : { x: W.W / 2 + 74 + (i - 1) * 262, y: W.H - 68, w: 250, h: 120 }), camP = () => (tall() ? { x: 90, y: W.H - 200 } : { x: W.W / 2 - 266 - 90, y: W.H - 68 }), pzP = () => (tall() ? { x: 270, y: W.H - 200 } : { x: 130, y: W.H - 68 });
const GR = () => { const T = tall(), w = T ? W.W - 60 : Math.min(980, W.W - 80), h = T ? 300 : 206; return { x: (W.W - w) / 2, y: W.H - h - 12, w, h, a: 118, b: 92, c: 16, d: 34 }; }, TM = 3.2, gx = (t) => { const g = GR(); return g.x + g.a + (g.w - g.a - g.b) * t / TM; }, gy = (y) => { const g = GR(); return g.y + g.c + (g.h - g.c - g.d) * (.5 - y / .8); };
const rP = (i) => at(wx(S.r[i][0]), wy(S.r[i][1]), 0), rib = () => at(wx(S.rx), wy(yAt(S.rx)), 0), ampP = () => at(X0 - .28, wy(S.A), .1), wtP = () => { const p = metP(); return at(p.x, .28 + wt(), p.z + .46); }, hrP = () => at(X0 + LEN * K + .28 + pull(), YC, 0), hlP = () => at(X0 - .2, wy(A.hy), .1);
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), F = (f, b, p) => lab.frame(f, { x: 8, y: t + (T ? 56 : 2), w: w - 16, h: h - t - b - (T ? 56 : 2) }, { snap, pitch: p });
  if (S.g === 'g1') return F(T ? { x: 0, y: 0, z: .9, w: 6.6, h: 6.4 } : { x: .2, y: .1, z: 0, w: 9.6, h: 4.6 }, M5() || bins() ? (T ? 310 : 226) : Q() ? (T ? 300 : 150) : T ? 170 : 14, .66);
  if (S.g === 'g2') return F({ x: 0, y: YC - .08, z: 0, w: 10.4, h: gph() && !T ? 4.35 : 4.9 }, gph() ? GR().h + 18 : 20, .1);
  F(T ? { x: 0, y: 2.1, z: .8, w: 10.4, h: 6.6 } : { x: .7, y: 2.45, z: 0, w: 12.4, h: 5 }, T ? (Q() ? 320 : 262) : 142, .13);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), spt = (k) => { const s = shelfP(k); return at(s.x, .4, s.z); };
const MISSIONS = [
  { id: 'guess', tab: 'g1', label: '예상하기', text: '연못에 물방울이 떨어지면 오리는 어떻게 될까요? 예상한 카드를 빈칸에 놓아 보세요', ok: () => S.gu >= 0, hint: () => look(() => qS(), '셋 가운데 하나를 골라 빈칸으로 끌어요') },
  { id: 'duck', tab: 'g1', label: '오리관찰', text: '물방울을 연못에 떨어뜨리고, 오리가 어떻게 움직이는지 보세요', ok: () => !!S.duck, hint: () => H(() => spt(1), () => at(0, 0, 0), '물방울을 연못 위로 끌어다 놓아요') },
  { id: 'leaf', tab: 'g1', label: '나뭇잎', text: '나뭇잎을 연못 가장자리로 옮기고, 물방울을 떨어뜨려 언제 흔들리는지 보세요', ok: () => S.leaf > 0, hint: () => (isFar() ? H(() => spt(1), () => at(.8, 0, -.3), '나뭇잎에서 먼 곳에 물방울을 떨어뜨려요') : H(() => pw(pond.leaf), () => at(-.72 * PS, 0, .28 * PS), '나뭇잎을 가장자리로 끌어요')) },
  { id: 'energy', tab: 'g1', label: '전달된것', text: '물결은 나뭇잎까지 무엇을 전달했을까요? 카드를 놓아 보세요', ok: () => S.qe === 2, hint: () => look(() => pw(pond.leaf), '물에 뜬 흰 알갱이가 어디에 있는지 살펴봐요') },
  { id: 'medium', tab: 'g1', label: '매질구분', text: '매질이 있어야 전달되는 파동과, 없어도 전달되는 파동으로 나누어 보세요', ok: () => med() === 5, hint: () => { const i = S.me.indexOf(-1); return look(() => mH(Math.max(0, i)), '물·공기·땅이 없는 곳에서도 전달될지 생각해 봐요'); } },
  { id: 'shake', tab: 'g2', label: '흔들기', text: '왼손을 위아래로 흔들어 용수철에 파동을 만들고, 빨간 리본을 보세요', ok: () => !!S.shake, hint: () => H(hlP, () => at(X0 - .2, wy(.4), .1), '왼손을 위아래로 여러 번 끌어요') },
  { id: 'lambda', tab: 'g2', label: '파장재기', text: '자의 두 끝을 이웃한 두 마루에 대어 파장을 재 보세요', ok: () => S.L > 0, hint: () => (A.f ? H(() => rP(0), () => { const m = marks().find((q) => q.k > 0) || { x: .4, y: .3 }; return at(wx(m.x), wy(m.y), 0); }, '자의 끝을 가장 높은 곳에 대요') : look(() => at(0, YC, 0), '파동이 끝까지 퍼질 때까지 기다려요')) },
  { id: 'amp', tab: 'g2', label: '진폭재기', text: '이번에는 진동의 중심에서 마루까지, 자를 세로로 대어 진폭을 재 보세요', ok: () => S.Am > 0, hint: () => H(() => rP(0), () => { const m = marks().find((q) => q.k > 0) || { x: .4 }; return at(wx(m.x), wy(0), 0); }, '한 끝은 점선 위에, 다른 끝은 바로 위 마루에 대요') },
  { id: 'period', tab: 'g2', label: '주기재기', text: '리본의 위치 그래프에서 두 선을 이웃한 두 마루에 맞추어 주기를 재 보세요', ok: () => S.Pd > 0, hint: () => (A.wait ? look(() => rib(), '그래프가 다 그려질 때까지 기다려요') : H(() => ({ x: gx(S.m[0]), y: gy(-.3) }), () => ({ x: gx(Math.max(.1, S.m[0] - .15)), y: gy(-.3) }), '노란 선을 좌우로 끌어요')) },
  { id: 'same', tab: 'g3', label: '진폭바꾸기', text: '진폭만 더 크게 바꾸고, 파장이 달라지는지 점선과 견주어 보세요', ok: () => S.qs === 2, hint: () => (S.pz ? { target: '#scene', point: kit.at(pzP), action: 'click', text: '다시 흔들어야 파동을 바꿀 수 있어요' } : S.up ? look(() => at(0, YC, 0), '점선과 마루의 가로 자리를 견주어 봐요') : H(ampP, () => at(X0 - .28, wy(.5), .1), '노란 손잡이를 위로 끌어요')) },
  ...[['ct', 2, '주기사진', '주기가 0.5초인 파동을 만들어 사진을 찍어 보세요'], ['ca', 1, '진폭사진', '진폭이 0.5 m인 파동을 만들어 사진을 찍어 보세요'], ['cl', 0, '파장사진', '파장이 0.5 m인 파동을 만들어 사진을 찍어 보세요']].map(([id, i, label, text]) => ({ id, tab: 'g3', label, text, ok: () => !!S.ph[i], hint: () => (S.pz && !(condOk(i) && full()) ? { target: '#scene', point: kit.at(pzP), action: 'click', text: '다시 흔들어야 파동을 바꿀 수 있어요' } : condOk(i) ? H(camP, () => at(0, YC, 0), '사진기를 모눈판으로 끌어요') : i === 2 ? H(wtP, () => { const p = metP(); return at(p.x, .28 + wt(.5), p.z + .46); }, '박자기의 노란 추를 위아래로 끌어요') : i === 1 ? H(ampP, () => at(X0 - .28, wy(.5), .1), '노란 손잡이를 끌어 높이를 맞춰요') : H(wtP, () => { const p = wtP(); return { x: p.x, y: p.y + 40 }; }, '주기나 팽팽함을 바꾸고, 멈춰서 자로 재 봐요')) })),
  { id: 'freq', tab: 'g3', label: '진동수', text: '주기를 짧게 하면 진동수는 어떻게 될까요? 카드를 놓아 보세요', ok: () => S.qf === 1, hint: () => look(wtP, '추를 움직이며 주기와 진동수를 함께 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 물결 연못', name: '물결이 전달하는 것 알아보기' }, { id: 'g2', tab: '2 파동 재기', name: '파장·진폭·주기 재기' }, { id: 'g3', tab: '3 파동 만들기', name: '조건에 맞는 파동 만들기' }];
const shell = new StageShell({
  unit: '22-2-3-2-01', title: '파동의 발생과 전달', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ guess: S.gu < 0 ? '' : QZ.guess.t[S.gu], measured: S.L ? `파장 ${m2(S.L)} m, 진폭 ${m2(S.Am)} m, 주기 ${m2(S.Pd)}초` : '', photos: S.ph.map((p, i) => (p ? CO[i][0] : '')).filter(Boolean).join(', ') }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, guess: S.gu < 0 ? '' : QZ.guess.t[S.gu], drops: S.n, duckSideShiftCm: 0, leafArriveSec: S.leaf, sorted: med(), shaken: !!S.shake, wavelengthM: S.L, amplitudeM: S.Am, periodS: S.Pd, setAmplitude: S.A, setPeriod: S.T, frequencyHz: +(1 / S.T).toFixed(2), tension: VN[S.v], photos: photos() });
  lab.touch(800); shell.check();
}
function go(g) { kit.end_(true); S.g = g; if (g === 'g3') { S.pz = 0; if (S.qs !== 2) { S.v = 2; S.A = S.A0; S.T = .8; } } enter(); }
function enter() {
  lab.y0 = 0; W.size(); lab.home(); A = fr(); calm(); if (S.g === 'g2') { S.A = .3; S.T = .8; S.v = 1; S.rx = 1.2; } since = 0; if (S.g !== 'g1' && (S.g === 'g3' || S.shake)) for (let i = 0; i < HZ * 5.6; i++) tick(1 / HZ); if (S.g === 'g2' && S.shake) { A.f = !gph(); if (gph()) startG(); } if (S.g === 'g3' && S.pz) A.f = 1;
  Object.assign(pond.duck, { x: S.dk[0], z: S.dk[1] }); Object.assign(pond.leaf, { x: S.lf[0], z: S.lf[1] }); pond.falling = []; pond.wave.clear(); pond.moving = true; frame(true); [...DROP, PIP].forEach((m) => { m.fresh = true; }); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '한곳에서 생긴 진동이 퍼져 나가는 것이 <b>파동</b>, 파동을 전달하는 물질이 <b>매질</b>이에요. 매질은 제자리에서 진동하고 <b>에너지</b>가 전달돼요', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '이웃한 마루 사이의 거리가 <b>파장</b>, 진동의 중심에서 마루까지가 <b>진폭</b>, 한 번 진동하는 데 걸리는 시간이 <b>주기</b>예요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '진폭만 바꾸면 파장은 그대로예요. 1초 동안 진동하는 횟수인 <b>진동수</b>는 주기가 짧을수록 커져요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 3000) => { shell.clearBubbles(); shell.bubble(clamp(p.x, 180, W.W - 180), Math.max(p.y, W.top + 60), t, ms); }, up = () => (gph() ? { x: W.W / 2, y: GR().y - 158 } : at(0, wy(-.5), 0));

/* ───────── 사건 ───────── */
function wet(k, x, z) { S.n++; A.pz = 0; quiet(2); pond.drip(x, z, SRC[k], .42); if (k < 2) sound.tap(); }
/** 도착 시간을 재는 동안에는 잔잔한 물에서 시작(앞 물결을 도착으로 잘못 보지 않게) */
const quiet = (auto) => { if (auto && !(S.duck && !S.leaf && (auto > 1 || !trk()))) return; pond.wave.clear(); if (auto > 1) { pond.falling = []; A.t0 = -1; } if (!auto) { pond.falling = []; S.rain = null; A.t0 = -1; A.pz = 0; A.dA = 0; A.tr = 0; } };
const isFar = () => Math.hypot(...S.lf) > .55, trk = () => A.t0 >= 0 && !A.arr && A.t - A.t0 < 6;   // trk: 물결이 나뭇잎에 닿기를 기다리는 중
function landed(f) { sound.bubble(); if (S.duck && !S.leaf && trk()) return; A.t0 = A.t; A.x0 = f.x; A.z0 = f.z; A.dm = 0; A.arr = 0; A.dA = 0; }
function quiz(i) {
  const [q, s] = Q(), Z = QZ[q]; if (Z.a < 0) { S[s] = i; sound.ding(); return; } if (i === Z.a) { S[s] = i; shell.clearBubbles(); sound.chime(); } else { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3400); }
}
function sort(i, j) { const b = bin(0), p = { x: W.W / 2, y: b.y - b.h / 2 - 56 }; if (ME[i][1] === j) { S.me[i] = j; if (med() === 5) A.n5 = 3; sound.chime(); hi(p, ME[i][2], 2800); } else { wrong(); hi(p, j ? ['공기가 없으면 소리가 전해질까요?', '', '물이 없으면 물결이 생길까요?', '', '무엇이 흔들려 지진이 전해지나요?'][i] : ['', '해와 지구 사이에는 무엇이 있을까요?', '', '우주에 있는 인공위성과는 어떻게 통신할까요?', ''][i], 3200); } }
function measure() {
  const M = marks(), a = S.r.map(([x, y]) => { const m = M.find((q) => Math.abs(q.x - x) < .012 && Math.abs(q.y - y) < .012); return m ? { ...m } : Math.abs(y) < .012 ? { x, y: 0, k: 0 } : null; }), [p, q] = a, dx = Math.abs(S.r[0][0] - S.r[1][0]), dy = Math.abs(S.r[0][1] - S.r[1][1]); if (!p || !q || dx + dy < .05) return;
  if (S.g !== 'g2') return; const c = up();
  if (!S.L) { if (p.k && p.k === q.k) { const n = Math.round(dx / LAM()); if (n === 1) { S.L = +dx.toFixed(2); sound.chime(); hi(c, p.k > 0 ? `맞아요! 이웃한 두 마루 사이의 거리, 파장은 ${m2(S.L)} m예요` : `골에서 이웃한 골까지도 파장이에요. ${m2(S.L)} m`, 3800); } else { wrong(); hi(c, `이웃한 마루를 건너뛰었어요. 파장의 ${n}배예요`); } } else if (p.k && q.k) { wrong(); hi(c, dx < LAM() * .75 ? '마루에서 골까지는 파장의 절반이에요' : '한쪽은 마루, 한쪽은 골이에요. 마루끼리 대 봐요'); } return; }
  if (!S.Am) { if ((p.k && !q.k) || (q.k && !p.k)) { if (dx < .02) { S.Am = +dy.toFixed(2); sound.chime(); hi(c, `맞아요! 진폭은 ${m2(S.Am)} m예요`, 2600); A.f = 0; startG(); frame(); } else { wrong(); hi(c, '비스듬해요. 진동의 중심까지 똑바로 세워요'); } } else if (p.k && q.k && p.k !== q.k) { wrong(); hi(c, '마루에서 골까지가 아니라, 진동의 중심에서 재요'); } }
}
function startG() { A.wait = 1; A.hs = []; A.gt = 0; A.f = 0; since = 9; }
function gMeasure() {
  if (S.Pd || A.wait) return; const T = S.T, f = (k) => S.m.map((t) => gPk(k).find((p) => Math.abs(p - t) < .02)), a = f(1), b = f(-1), ok = (v) => v.every((q) => q !== undefined), lo = !ok(a), e = lo ? b : a; if (!ok(e)) { if (S.m.every((t, i) => a[i] !== undefined || b[i] !== undefined)) { wrong(); hi({ x: gx(TM / 2), y: GR().y - 62 }, '한쪽은 마루, 한쪽은 골이에요. 마루끼리 맞춰요'); } return; } const d = Math.abs(e[0] - e[1]), n = Math.round(d / T), p = { x: gx(TM / 2), y: GR().y - 62 }; if (n === 1) { S.Pd = +d.toFixed(2); sound.chime(); hi(p, `${lo ? '골에서 이웃한 골까지도 주기예요.' : '맞아요!'} 리본이 한 번 진동하는 데 ${m2(S.Pd)}초 걸렸어요`, 3600); } else if (n > 1) { wrong(); hi(p, '하나를 건너뛰었어요. 이웃한 것끼리 맞춰요'); }
}
const gPk = (k = 1) => { const h = A.hs, o = []; for (let i = 1; i < h.length - 1; i++) if (h[i][1] * k > .1 && h[i][1] * k >= h[i - 1][1] * k && h[i][1] * k > h[i + 1][1] * k) o.push(h[i][0]); return o; };
const condOk = (i) => Math.abs([LAM(), S.A, S.T][i] - .5) <= .011;
function photo() {
  if (S.up && S.qs !== 2) return; const c = up(); if (!full()) { wrong(); hi(c, A.f ? '새 파동이 아직 다 퍼지지 않았어요. 다시 흔들고 기다렸다가 찍어요' : '새 파동이 끝까지 퍼진 뒤에 찍어요'); return; }
  A.fl = 1; sound.click?.(); const ok = [0, 1, 2].filter((i) => condOk(i)), nw = ok.filter((i) => !S.ph[i]); ok.forEach((i) => { S.ph[i] = [S.A, S.T, S.v, +(ph % (Math.PI * 2)).toFixed(2)]; });
  if (nw.length) { sound.chime(); hi(c, `찰칵! ${nw.map((i) => CO[i][0]).join(', ')} 조건에 맞아요`, 3000); } else if (ok.length) { sound.ding(); hi(c, `${ok.map((i) => CO[i][0]).join(', ')} 사진을 새로 바꿨어요`, 2400); } else { wrong(); hi(c, '맞는 조건이 없어요. [멈추고 재기]로 파동을 재 볼까요?', 3200); }
}
function setA(a, end) { a = clamp(Math.round(a * 20) / 20, .1, .6); if (a !== S.A) { S.A = a; since = 0; sound.tick?.(); } if (end && S.g === 'g3' && S.qs !== 2) { if (S.A - S.A0 >= .099) A.uw = 1; } }
function setT(t) { t = clamp(Math.round(t * 20) / 20, .25, 2); if (t !== S.T) { S.T = t; since = 0; sound.tick?.(); } }
function setV(v) { if (v === S.v) return; S.v = v; calm(); sound.tap(); }
const pause = () => { S.pz = S.pz ? 0 : 1; A.f = S.pz; sound.tap(); };

/* ───────── 끌기 ───────── */
const fq = () => S.g === 'g3' && (Q() || [])[0] === 'freq';   // 진동수 카드 때는 추를 움직여 볼 수 있음
const keepA = () => S.qs === 2;   // 진폭만 바꿔 보는 동안에는 주기·팽팽함은 그대로
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null), o = (a) => a.find(Boolean) || null, bx = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null);
  if (Q()) return o([0, 1, 2].map((i) => bx('c' + i, qH(i))).concat(fq() ? [it('wt', wtP(), 46)] : [])); if (M5()) { const c = o(S.me.map((v, i) => v < 0 && bx('m' + i, mH(i)))); if (c) return c; }
  if (S.g === 'g1') return M5() || bins() ? null : o([bx('b0', wb(0)), bx('b1', wb(1)), ...[0, 1].map((k) => it('w' + k, spt(k), 46)), it('w2', S.rain ? at(S.rain[0] * PS, .75, S.rain[1] * PS) : at(shelfP(2).x, .7, shelfP(2).z), 52), it('lf', pw(pond.leaf), 46), S.duck && it('dk', pw(pond.duck, .2), 46)]);
  if (rul()) { const c = o([it('r1', rP(1), 40), it('r0', rP(0), 40)]); if (c) return c; }
  if (S.g === 'g2') { if (gph() && !A.wait) { const g = GR(); if (y > g.y && y < g.y + g.h - g.d + 20) { const c = [0, 1].map((i) => ({ i, d: Math.abs(x - gx(S.m[i])) })).sort((a, b) => a.d - b.d)[0]; if (c.d < 34) return { n: 'g' + c.i, x: gx(S.m[c.i]), y }; } } return !S.shake || done.g2() ? it('hl', hlP(), 70) : null; }
  return o([it('cam', camP(), 46), bx('pz', { ...pzP(), w: 190, h: 54 }), !A.f && it('am', ampP(), 46), keepA() && !A.f && it('wt', wtP(), 46), keepA() && !A.f && it('hr', hrP(), 62), !A.f && it('rb', rib(), 36)]);
}
const lim = (p) => { const x = p.x / PS, z = p.z / PS, r = Math.hypot(x, z), m = .8; return r > m ? [x * m / r, z * m / r] : [x, z]; };
function move(d) {
  live = .3; const n = d.n; if (n === 'lf' || n === 'dk') { const q = lim(gp(d.x, d.y)), o = n === 'lf' ? pond.leaf : pond.duck; o.x = q[0]; o.z = q[1]; if (n === 'lf') S.lf = q; else { S.dk = q; A.tr = 0; A.dA = 0; } A.t0 = -1; }
  if (n === 'hl') { const y = clamp((lab.pick(d.x, d.y, .1).y - YC) / K, -.55, .55), s = Math.sign(y - A.hy); if (Math.abs(y - A.hy) > .02) { if (s && s !== A.dir) { A.rv++; A.dir = s; } A.ex = Math.max(A.ex, Math.abs(y)); } A.hy = y; }
  if (n === 'r0' || n === 'r1') { const q = lab.pick(d.x, d.y, 0), i = +n[1]; let x = clamp((q.x - X0) / K, 0, LEN), y = clamp((q.y - YC) / K, -.68, .68), b = null, bd = .075; for (const m of marks()) for (const [mx, my, w] of [[m.x, m.y, 1], [m.x, 0, 1.2]]) { const e = Math.hypot(mx - x, my - y) * w; if (e < bd) { bd = e; b = [mx, my]; } } const o = b || [x, Math.abs(y) < .04 ? 0 : y]; if (b && (S.r[i][0] !== o[0] || S.r[i][1] !== o[1])) sound.tick?.(); S.r[i] = o; }
  if (n === 'g0' || n === 'g1') { const g = GR(), i = +n[1]; let t = clamp((d.x - g.x - g.a) / (g.w - g.a - g.b) * TM, 0, TM); const p = [...gPk(), ...gPk(-1)].find((q) => Math.abs(q - t) < .06); S.m[i] = p ?? t; }
  if (n === 'am') setA((lab.pick(d.x, d.y, .1).y - YC) / K); if (n === 'wt') { const p = metP(), y = lab.pick(d.x, d.y, p.z + .46).y - .28; setT(.25 + (y - .5) / 1.05 * 1.75); } if (n === 'hr') setV(clamp(Math.round(1 + (d.x - hr0) / 46), 0, 2)); if (n === 'rb') { S.rx = clamp(Math.round((lab.pick(d.x, d.y, 0).x - X0) / K * 10) / 10, .2, 2.8); A.tr = 0; }
}
let hr0 = 0;
function drop(d, cancel) {
  const n = d.n; if (cancel) { talk(); return; }
  if (/^c\d$/.test(n)) { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(+n[1]); }
  else if (/^m\d$/.test(n)) { for (const j of [0, 1]) { const b = bin(j); if (Math.abs(d.x - b.x) < b.w / 2 && Math.abs(d.y - b.y) < b.h / 2 + 16) sort(+n[1], j); } }
  else if (n === 'b0' || n === 'b1') { const q = wb(+n[1]); if (Math.abs(d.x - q.x) < q.w / 2 && Math.abs(d.y - q.y) < 36) { if (n === 'b0') A.pz = A.pz ? 0 : 1; else quiet(); sound.tap(); } }
  else if (n[0] === 'w' && n !== 'wt') { const k = +n[1], p = gp(d.x, d.y), x = p.x / PS, z = p.z / PS, inn = Math.hypot(x, z) < .93; if (k === 2) { S.rain = inn ? [x, z] : null; A.rn = 0; sound.tap(); } else if (inn) wet(k, x, z); else hi(at(0, 1, 0), '연못 위에서 놓아 봐요', 2000); }
  else if (n === 'lf') { sound.tap(); } else if (n === 'dk') sound.tap();
  else if (n[0] === 'r' && n !== 'rb') { sound.tap(); measure(); } else if (n === 'g0' || n === 'g1') { sound.tap(); gMeasure(); }
  else if (n === 'am') setA(S.A, 1); else if (n === 'wt') { if (!S.ts.includes(S.T)) S.ts.push(S.T); } else if (n === 'cam') { if (d.y < W.H - (tall() ? 262 : 142)) photo(); else if (Math.hypot(d.x - camP().x, d.y - camP().y) < 12) photo(); } else if (n === 'pz') { const q = pzP(); if (Math.abs(d.x - q.x) < 60 && Math.abs(d.y - q.y) < 40) pause(); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (M5()) { const i = S.me.indexOf(-1); sort(i, ME[i][1]); }
  else if (S.g === 'g1') { if (S.duck && !isFar()) { S.lf = [-.74, .28]; Object.assign(pond.leaf, { x: -.74, z: .28 }); } if (!trk()) wet(1, .1, -.05); }
  else if (S.g === 'g2') { const M = marks().filter((m) => m.k > 0); if (!S.shake) A.auto = 1.6; else if (A.f && !S.L && M[1]) { S.r = [[M[0].x, M[0].y], [M[1].x, M[1].y]]; measure(); } else if (A.f && !S.Am && M[0]) { S.r = [[M[0].x, 0], [M[0].x, M[0].y]]; measure(); } else if (!A.wait && !S.Pd) { const p = gPk(); if (p[1]) { S.m = [p[0], p[1]]; gMeasure(); } } }
  else if (S.qs !== 2) setA(.5, 1); else { const i = [2, 1, 0].find((j) => !S.ph[j]); if (i === undefined) setT(S.T > .5 ? .5 : 1); else if (!condOk(i)) { if (i === 1) setA(.5); else { setT(.5); if (!i) setV(1); } } else photo(); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
W.onTick = (dt) => { dt *= TS; const V_ = {}; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); A.t += S.g === 'g1' && A.pz ? 0 : dt; const g1 = S.g === 'g1'; ROOM.forEach((m) => { m.visible = !g1; }); lab.scene.background = g1 ? SKY : null; pond.g.visible = g1; LG.visible = !g1; [...DROP, PIP, LAND, DR, LR, MET].forEach((m) => { m.visible = false; });
  (g1 ? s1 : s2)(V_, d, dt, !shell.locked && !d); cards(V_, d); kit.end(); W.V = V_; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
const line = (c, L, col, w, dash, bg = 'rgba(255,255,255,.92)') => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [a, b] of [[bg, w + 4], [col, w]]) { c.setLineDash(dash || []); c.strokeStyle = a; c.lineWidth = b; c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); } c.setLineDash([]); };
const arrow = (c, a, b, col, w = 5) => { line(c, [a, b], col, w); const q = Math.atan2(b.y - a.y, b.x - a.x); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x + Math.cos(q) * 13, b.y + Math.sin(q) * 13); for (const s of [2.4, -2.4]) c.lineTo(b.x + Math.cos(q + s) * 14, b.y + Math.sin(q + s) * 14); c.closePath(); c.stroke(); c.fill(); };
const dot = (c, p, r = 14) => { c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); }, FN = (s, w = 600) => `${w} ${s < 22 && window.SimBridge?.app ? s * 1.12 : s}px "IBM Plex Sans KR", sans-serif`;
function cards(V_, d) {
  const q = Q(), b0 = V_.back, f0 = V_.front; if (q) { const Z = QZ[q[0]], i = d && /^c\d$/.test(d.n) ? +d.n[1] : -1; V_.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; if (i >= 0) V_.front = (c) => { if (f0) f0(c); card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); }; return; }
  if (S.g !== 'g1' || (!M5() && !bins())) return; const i = d && /^m\d$/.test(d.n) ? +d.n[1] : -1, dn = med() === 5;
  V_.back = (c) => { if (b0) b0(c); [0, 1].forEach((j) => { const b = bin(j), dy = dn ? (tall() ? 0 : 0) : 0; c.fillStyle = 'rgba(255,255,255,.88)'; c.strokeStyle = i >= 0 ? '#1F6F5C' : '#54655D'; c.lineWidth = 3; c.setLineDash(dn ? [] : [9, 7]); c.beginPath(); c.roundRect(b.x - b.w / 2, b.y - b.h / 2 + dy, b.w, b.h, 22); c.fill(); c.stroke(); c.setLineDash([]); c.fillStyle = '#20312A'; c.font = FN(18, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(j ? '매질이 없어도 전달돼요' : '매질이 있어야 전달돼요', b.x, b.y - 38); let n = 0; const m = S.me.filter((v) => v === j).length; S.me.forEach((v, e) => { if (v === j) card(W, c, { x: b.x + (n++ - (m - 1) / 2) * 114, y: b.y + 20, w: 106, h: 46 }, ME[e][0], 1); }); }); S.me.forEach((v, e) => { if (v < 0 && e !== i) card(W, c, mH(e), ME[e][0]); }); };
  if (i >= 0) V_.front = (c) => card(W, c, { ...mH(0), x: d.x, y: d.y }, ME[i][0]);
}
function s1(V_, d, dt, idle) {
  A.n5 = Math.max(0, A.n5 - dt); const N = Math.max(1, Math.round(dt / .017)), qz = Q() || M5() || bins(); if (S.rain && !A.pz) { A.rn = (A.rn ?? 0) - dt; if (A.rn <= 0) { A.rn = 1; quiet(1); pond.drip(S.rain[0], S.rain[1], SRC[2], .3); S.n++; } }
  let mv = false; if (!A.pz) for (let i = 0; i < N; i++) mv = pond.step(dt / N) || mv; pond.lands.splice(0).forEach(landed); if (mv) live = Math.max(live, .15);
  const h = pond.h(pond.duck), hl = pond.h(pond.leaf), since0 = A.t0 < 0 ? 0 : A.t - A.t0; A.dA = Math.max(A.dA || 0, Math.abs(h)); if (mv || A.dh.length < 2) A.dh.push([A.t, h]); while (A.dh.length && A.t - A.dh[0][0] > 6) A.dh.shift();
  A.tr = Math.max(A.tr || 0, Math.abs(h)); const p0 = pw(pond.duck);
  if (!S.duck && S.gu >= 0 && A.t0 >= 0 && since0 > 2.6 && A.dA > .12) { S.duck = 1; sound.ding(); hi(at(0, 1.2, 0), S.gu === 1 ? '예상대로예요! 오리는 제자리에서 위아래로만 움직였어요' : '예상과 달라요! 오리는 제자리에서 위아래로만 움직였어요', 4200); talk(); push(); }
  if (A.t0 >= 0 && !A.arr && Math.abs(hl) > .1 && since0 > .15) { A.arr = 1; const far = Math.hypot(pond.leaf.x - A.x0, pond.leaf.z - A.z0); A.at = since0; if (S.duck && !S.leaf) { if (!isFar()) hi(at(0, 1.2, 0), '나뭇잎을 연못 가장자리로 옮기고 다시 해 봐요', 2800); else if (far > .6) { S.leaf = +since0.toFixed(1); sound.ding(); hi(at(0, 1.2, 0), `물방울이 떨어지고 ${S.leaf}초 뒤, 물결이 닿자 나뭇잎이 흔들렸어요`, 3800); A.lw = 1.6; setTimeout(() => { talk(); push(); }, 0); } else hi(at(0, 1.2, 0), '나뭇잎에서 더 먼 곳에 떨어뜨려 봐요', 2600); } }
  if (S.duck && !S.leaf && A.t0 >= 0 && !A.arr && since0 >= 5.5) { A.t0 = -1; hi(at(0, 1.2, 0), isFar() ? '물결이 너무 약해졌어요. 큰 물방울을 떨어뜨려 봐요' : '나뭇잎을 연못 가장자리로 옮기고 다시 해 봐요', 2800); }
  const tools = !qz && !bins(); DROP.forEach((m, k) => { const s = shelfP(k), on = d && d.n === 'w' + k; m.visible = tools; m.ring.visible = !!idle && !shell.locked; m.m.scale.setScalar([.62, 1][k]); if (on) { const p = gp(d.x, d.y); go3(m, p.x, .75, p.z, 40, dt); land(p); } else { go3(m, s.x, GY, s.z, 40, dt); if (tools) tag('w' + k, at(s.x, 0, s.z), 'name', k ? '큰 물방울' : '작은 물방울', 14); } });
  { const s = shelfP(2), on = d && d.n === 'w2'; PIP.visible = tools; PIP.ring.visible = !!idle && !S.rain; if (on) { const p = gp(d.x, d.y); go3(PIP, p.x, .7, p.z, 40, dt); land(p); } else if (S.rain) go3(PIP, S.rain[0] * PS, .75, S.rain[1] * PS, 20, dt); else { go3(PIP, s.x, GY, s.z, 40, dt); if (tools) tag('w2', at(s.x, 0, s.z), 'name', '계속 떨어뜨리기', 14); } }
  LR.visible = !!(idle && tools && S.duck); LR.position.set(pond.leaf.x * PS, GY * .3 + hl * Pond.V * PS + .03, pond.leaf.z * PS); if (S.duck && !qz) tag('lf', pw(pond.leaf), 'name', A.arr && mv ? '흔들려요!' : '나뭇잎', 26);
  if (A.t0 >= 0 && since0 < 1.6) tag('src', at(A.x0 * PS, .1, A.z0 * PS), 'name', '파원', -46);
  if (!qz && A.tr > .1) tag('dk', p0, 'name', `옆으로 움직인 거리 <b>0 cm</b>`, 30);
  V_.back = (c) => {
    if (A.t0 >= 0 && A.dA > .1 && !qz) { const L = pond.duck.x * PS + .5, z = pond.duck.z * PS, k = Pond.V * PS, a = at(L, A.tr * k, z), b = at(L, -A.tr * k, z), e = Math.max(16, (b.y - a.y) / 2), m = (a.y + b.y) / 2; arrow(c, { x: a.x, y: m }, { x: a.x, y: m - e }, '#1D8A4C', 4); arrow(c, { x: a.x, y: m }, { x: a.x, y: m + e }, '#1D8A4C', 4); const u = Math.atan2(pond.duck.z - A.z0, pond.duck.x - A.x0), R = Math.min(.5, .16 + since0 * .16), q = (r) => at((A.x0 + Math.cos(u) * r) * PS, .12, (A.z0 + Math.sin(u) * r) * PS); if (D2(pond.duck, { x: A.x0, z: A.z0 }) > .2 && since0 < 4) arrow(c, q(.08), q(Math.min(R, D2(pond.duck, { x: A.x0, z: A.z0 }) - .12)), RC, 4); }
    if (!qz) [A.pz ? '▶ 이어 보기' : '❚❚ 잠깐 멈춤', '잔잔하게'].forEach((t, i) => btn(c, wb(i), t));
    if (!qz) { const T = tall(), w = T ? 440 : 292, x = T ? (W.W - w) / 2 : 24, y = W.H - 152, hh = 132; c.fillStyle = 'rgba(255,255,255,.93)'; c.beginPath(); c.roundRect(x, y, w, hh, 16); c.fill(); c.fillStyle = '#20312A'; c.font = FN(16, 700); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('오리의 높이', x + 14, y + 20); c.strokeStyle = '#8CA39A'; c.lineWidth = 1.5; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x + 14, y + 80); c.lineTo(x + w - 14, y + 80); c.stroke(); c.setLineDash([]); c.strokeStyle = '#1D8A4C'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); A.dh.forEach(([t, v], i) => { const X = x + w - 14 - (A.t - t) / 6 * (w - 28), Y = y + 80 - clamp(v * 9, -40, 40); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); c.fillStyle = '#54655D'; c.font = FN(14); c.textAlign = 'right'; c.fillText('시간 →', x + w - 14, y + 20); }
  };
}
const land = (p) => { if (Math.hypot(p.x, p.z) < .93 * PS) { LAND.visible = true; LAND.position.set(p.x, .1, p.z); } };
/** 손을 흔들고 기록함 */
function tick(st, hold) {
  if (S.g === 'g2' && (!S.shake || (hold && hold.n === 'hl'))) { if (A.auto > 0) { A.auto -= st; A.hy = A.auto > 0 ? .35 * Math.sin((1.6 - A.auto) / .8 * Math.PI * 2) : 0; } else if (!hold) A.hy = damp(A.hy, 0, 8, st); hp = damp(hp, A.hy, 30, st); amp = 0; ph = 0; since = 0; }
  else { ph += st / S.T * Math.PI * 2; amp = damp(amp, S.A, 9, st); hp = damp(hp, amp * Math.sin(ph), 90, st) * 0 + amp * Math.sin(ph); A.hy = hp; }
  rec(hp); since += st;
}
const pv = new V3(), qv = new THREE.Quaternion(), sv = new V3(1, 1, 1), mm = new THREE.Matrix4(), eu = new THREE.Euler();
function s2(V_, d, dt, idle) {
  const g3 = S.g === 'g3', q = Q(); if (!A.f) { live = Math.max(live, .1); acc += dt; while (acc > 1 / HZ) { acc -= 1 / HZ; tick(1 / HZ, d); if (!g3 && S.shake && !gph() && since > LEN / V() + .9 && (!d || d.n !== 'hl') && Math.abs((ph / (Math.PI * 2)) % 1 - .06) < .01) { A.f = 1; acc = 0; sound.ding(); push(); break; } if (A.wait) { A.gt += 1 / HZ; if (Math.round(A.gt * HZ) % 4 === 0) A.hs.push([A.gt, yAt(S.rx)]); if (A.gt >= TM) { A.wait = 0; A.f = done.g2() ? 0 : 1; sound.ding(); } } } }
  const pl = g3 ? pull() : 0; for (let i = 0; i < NR; i++) { const x = (i + .5) / NR * LEN, y = yAt(x), s = (yAt(Math.min(LEN, x + .01)) - yAt(Math.max(0, x - .01))) / .02, a = Math.atan(s); pv.set(wx(x) + pl * x / LEN, wy(y), 0); eu.set(0, Math.PI / 2 - .32, 0); qv.setFromEuler(eu); mm.makeRotationZ(a * .95); const r = new THREE.Quaternion().setFromRotationMatrix(mm); r.multiply(qv); mm.compose(pv, r, sv); COIL.setMatrixAt(i, mm); } COIL.instanceMatrix.needsUpdate = true;
  const ry = yAt(S.rx); RIB.position.set(wx(S.rx) + pl * S.rx / LEN, wy(ry), 0); HL.position.set(X0 - .1, wy(A.hy), 0); HR.position.set(X0 + LEN * K + .1 + pl, YC, 0);
  if (!A.f) A.tr = Math.max((A.tr || 0) * (1 - dt * .25), Math.abs(ry)); const free = !A.f && idle && !q;
  if (!g3 && !S.shake) { if (A.rv >= 2 && A.ex > .2 && A.tr > .12) { S.shake = 1; sound.chime(); hi(up(), '빨간 리본은 옆으로 가지 않고 제자리에서 진동했어요', 3600); since = 0; talk(); push(); } if (A.auto > 0 && A.tr > .2) { A.rv = 2; A.ex = 1; } }
  if (g3 && A.uw && full()) { A.uw = 0; S.up = 1; sound.ding(); talk(); push(); } if (S.g === 'g2' && done.g2() && A.f && !A.wait && !A.rs) { A.rs = 1; setTimeout(() => { A.f = 0; A.rs = 0; }, 2500); }
  const M = A.f && !gph() ? marks() : [], ms = rul(), hb = g3 && !q;
  if (!S.shake && !g3) tag('hl', at(X0 - .5, wy(A.hy) + .3, .1), 'name', '↕ 왼손', -42); if (!g3 && S.shake && !gph() && !A.f) tag('wt', at(0, wy(-.74), 0), 'name', '손이 일정하게 흔들고 있어요. 파동이 끝까지 퍼지면 멈출게요', -10);
  if (!g3 || A.f) tag('ce', at(X0 + LEN * K + .45 + pl, YC - .3, 0), 'name', '진동의 중심', g3 ? (tall() ? 46 : 26) : 6); if (!A.f && since < 6 && !g3) tag('go', at(wx(2.2), wy(.62), 0), 'name', '파동이 퍼지는 방향 →', -14);
  if (M.length) { const a = M.find((m) => m.k > 0), b = M.find((m) => m.k < 0); if (a) tag('m1', at(wx(a.x), wy(a.y), 0), 'name', '마루', -44); if (b) tag('m2', at(wx(b.x), wy(b.y), 0), 'name', '골', 16); }
  if (g3) { const p = metP(); MET.visible = true; MET.position.set(p.x, 0, p.z); MET.w.position.y = wt(); MET.r.rotation.z = A.f ? MET.r.rotation.z : -.36 * Math.sin(ph); live = A.f ? live : .2; tag('pt', at(p.x, 0, p.z), 'name', `주기 <b>${m2(S.T)}초</b><br>진동수 <b>${m2(1 / S.T)} Hz</b>`, tall() ? -8 : 2); tag('at', at(X0 - .28, wy(S.A), .1), 'name', `진폭 <b>${m2(S.A)} m</b>`, -50); tag('vt', at(X0 + LEN * K + .55 + pl, wy(-.17), 0), 'name', keepA() && free ? `← ${VN[S.v]} →` : VN[S.v], 0); }
  const r2 = S.r.map((_, i) => rP(i)), dx = Math.abs(S.r[0][0] - S.r[1][0]), dy = Math.abs(S.r[0][1] - S.r[1][1]); if (ms) { const x = (r2[0].x + r2[1].x) / 2, y = Math.max(r2[0].y, r2[1].y); tag('rl', { x, y }, 'pill', g3 ? `가로 ${m2(dx)} m · 세로 ${m2(dy)} m` : S.L && !(dy < .03 && Math.abs(dx - S.L) < .03) ? `세로 ${m2(dy)} m` : `가로 ${m2(dx)} m`, 22); }
  if (gph() && !A.wait) { const g = GR(); tag('gt', { x: (gx(S.m[0]) + gx(S.m[1])) / 2, y: g.y + 4 }, 'pill', `${m2(Math.abs(S.m[0] - S.m[1]))}초`, -46); }
  V_.back = (c) => {
    if (A.tr > .06 && !A.f) { const X = wx(S.rx) + pl * S.rx / LEN; line(c, [at(X + .26, wy(A.tr), 0), at(X + .26, wy(-A.tr), 0)], '#1D8A4C', 3); }
    if (g3 && S.qs !== 2 && Math.abs(S.A - S.A0) > .04) { const L = []; for (let i = 0; i <= 150; i++) { const x = i / 150 * LEN; L.push(at(wx(x), wy(yAt(x) * S.A0 / S.A), .1)); } line(c, L, BC, 3, [9, 8]); }
    if (g3) { const x = X0 - .28, a = at(x, wy(.6), .1), b = at(x, wy(-.6), .1); line(c, [a, b], '#54655D', 3); const t = at(x, wy(-S.A), .1); line(c, [{ x: t.x - 12, y: t.y }, { x: t.x + 12, y: t.y }], '#54655D', 4); if (hb && !A.f) dot(c, ampP(), 15); else { const p = ampP(); line(c, [{ x: p.x - 12, y: p.y }, { x: p.x + 12, y: p.y }], '#54655D', 4); } if (((hb && keepA()) || fq()) && !A.f) { if (hb) dot(c, hrP(), 13); const w = wtP(); c.strokeStyle = '#F2B138'; c.lineWidth = 5; c.beginPath(); c.arc(w.x, w.y, 26, 0, 7); c.stroke(); } }
    for (const m of M) { const p = at(wx(m.x), wy(m.y), 0); c.fillStyle = m.k > 0 ? RC : BC; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(p.x, p.y, 6, 0, 7); c.fill(); c.stroke(); }
    if (ms) { line(c, r2, '#20312A', 5); r2.forEach((p) => { const a = Math.atan2(r2[1].y - r2[0].y, r2[1].x - r2[0].x) + Math.PI / 2; line(c, [{ x: p.x - Math.cos(a) * 15, y: p.y - Math.sin(a) * 15 }, { x: p.x + Math.cos(a) * 15, y: p.y + Math.sin(a) * 15 }], '#20312A', 4); }); r2.forEach((p) => { c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(p.x, p.y, 15, 0, 7); c.stroke(); c.strokeStyle = '#F2B138'; c.lineWidth = 6; c.beginPath(); c.arc(p.x, p.y, 15, 0, 7); c.stroke(); }); }
    if (!g3 && (!S.shake || done.g2()) && idle) { const p = hlP(); c.strokeStyle = '#F2B138'; c.lineWidth = 5; c.beginPath(); c.arc(p.x - 6, p.y, Math.max(30, lab.u * .42), 0, 7); c.stroke(); }
    if (hb && !A.f && idle) { const p = rib(); c.strokeStyle = '#F2B138'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, 25, 0, 7); c.stroke(); }
    if (gph()) graph(c); if (g3 && !q) slots(c, d); if (A.fl > 0) { A.fl -= dt * 3; const a = at(X0, wy(.7), 0), b = at(-X0, wy(-.7), 0); c.fillStyle = `rgba(255,255,255,${clamp(A.fl, 0, 1) * .85})`; c.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); }
  };
  if (d && d.n === 'cam') V_.front = (c) => camera(c, d.x, d.y, 1);
}
function graph(c) {
  const g = GR(); c.fillStyle = 'rgba(255,255,255,.96)'; c.beginPath(); c.roundRect(g.x, g.y, g.w, g.h, 18); c.fill(); const y1 = g.y + g.c, y2 = g.y + g.h - g.d; c.font = FN(16); c.textBaseline = 'middle'; c.fillStyle = '#20312A';
  for (let t = 0; t <= TM + .01; t += .2) { const X = gx(t), M = Math.round(t * 10) % 10 === 0; c.strokeStyle = M ? '#9DB6AE' : '#DDE7E3'; c.lineWidth = M ? 2 : 1; c.beginPath(); c.moveTo(X, y1); c.lineTo(X, y2); c.stroke(); if (M ) { c.textAlign = 'center'; c.fillText(String(Math.round(t)), X, y2 + 18); } } c.textAlign = 'right'; c.fillText('시간(초)', g.x + g.w - 14, y2);
  for (const [v, t] of [[.3, '마루'], [0, '진동의 중심'], [-.3, '골']]) { c.strokeStyle = v ? '#DDE7E3' : '#54655D'; c.setLineDash(v ? [] : [8, 6]); c.lineWidth = v ? 1.5 : 2; c.beginPath(); c.moveTo(gx(0), gy(v)); c.lineTo(gx(TM), gy(v)); c.stroke(); c.setLineDash([]); c.textAlign = 'right'; c.fillText(t, gx(0) - 12, gy(v)); }
  c.strokeStyle = RC; c.lineWidth = 3.5; c.lineJoin = 'round'; c.beginPath(); A.hs.forEach(([t, y], i) => (i ? c.lineTo(gx(t), gy(y)) : c.moveTo(gx(t), gy(y)))); c.stroke(); const e = A.hs[A.hs.length - 1]; if (A.wait && e) { c.fillStyle = RC; c.beginPath(); c.arc(gx(e[0]), gy(e[1]), 8, 0, 7); c.fill(); }
  if (!A.wait) for (const t of S.m) { const X = gx(t); line(c, [{ x: X, y: y1 }, { x: X, y: y2 }], '#F2B138', 5); c.fillStyle = '#F2B138'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect(X - 15, y2 - 16, 30, 30, 9); c.fill(); c.stroke(); }
}
function btn(c, p, t) { c.fillStyle = '#fff'; c.strokeStyle = '#1F6F5C'; c.lineWidth = 3.5; c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2); c.fill(); c.stroke(); c.fillStyle = '#20312A'; c.font = FN(p.w < 160 ? 17 : 18, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x, p.y + 1); }
function camera(c, x, y, held) { const k = held ? 1.1 : 1; c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#fff'; c.strokeStyle = '#F2B138'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 42, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#20312A'; c.beginPath(); c.roundRect(-25, -14, 50, 34, 7); c.roundRect(-11, -21, 22, 10, 4); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 3, 12, 0, 7); c.fill(); c.fillStyle = '#4F8FB0'; c.beginPath(); c.arc(0, 3, 8.5, 0, 7); c.fill(); c.restore(); }
function slots(c, d) {
  if (!(d && d.n === 'cam')) camera(c, camP().x, camP().y); btn(c, { ...pzP(), w: 184, h: 52 }, S.pz ? '▶ 다시 흔들기' : '❚❚ 멈추고 재기');
  CO.forEach(([t], i) => { const b = cond(i), p = S.ph[i], x = b.x - b.w / 2, y = b.y - b.h / 2; c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = p ? '#1F6F5C' : '#54655D'; c.lineWidth = p ? 4 : 2.5; c.setLineDash(p ? [] : [9, 7]); c.beginPath(); c.roundRect(x, y, b.w, b.h, 16); c.fill(); c.stroke(); c.setLineDash([]); c.fillStyle = '#20312A'; c.font = FN(18, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((p ? '✓ ' : '') + t, b.x, y + 20); const X = x + 12, Y = y + 38, w = b.w - 24, h = b.h - 50; c.fillStyle = '#EEF4F2'; c.fillRect(X, Y, w, h); if (!p) { c.fillStyle = '#54655D'; c.font = FN(16); c.fillText('사진 자리', b.x, Y + h / 2); return; }
    const [a, T, v, f] = p, k = w / LEN; c.strokeStyle = '#A9C4CF'; c.lineWidth = 1; for (let e = 0; e <= 6; e++) { c.beginPath(); c.moveTo(X + e * .5 * k, Y); c.lineTo(X + e * .5 * k, Y + h); c.stroke(); } c.strokeStyle = '#4A6478'; c.lineWidth = 3; c.beginPath(); for (let e = 0; e <= 120; e++) { const u = e / 120 * LEN, yy = Y + h / 2 - a * Math.sin(f - u / VT[v] / T * Math.PI * 2) * h / 1.35; e ? c.lineTo(X + u * k, yy) : c.moveTo(X + u * k, yy); } c.stroke(); });
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
cv.addEventListener('pointerdown', () => { hr0 = hrP().x - (S.v - 1) * 46; }, true);
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, marks, full, pos: { qH, qS, mH, bin, cond, camP, pzP, rP, rib, ampP, wtP, hlP, hrP, spt, w: (x, y, z = 0) => at(x, y, z), pd: (x, z) => at(x * PS, 0, z * PS), lf: () => pw(pond.leaf), dk: () => pw(pond.duck, .2), wb, hy: (y) => at(X0 - .2, wy(y), .1), sp: (x, y) => at(wx(x), wy(y), 0), ay: (a) => at(X0 - .28, wy(a), .1), wy: (T) => { const p = metP(); return at(p.x, .28 + wt(T), p.z + .46); }, gm: (t) => ({ x: gx(t), y: gy(-.3) }), pk: (i) => ({ x: gx(gPk()[i]), y: gy(-.3) }) } };   // 자동 점검용
