// 빛의 반사와 굴절 — ① 거울에서 반사 ② 공기에서 물질 속으로 ③ 물질에서 공기로 ④ 숨은 동전 (A안, 3D 실험대)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World, INK } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, THREE, tex, mat, lathe, blob, stream } from '../../lib/lab3d.js';

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }), TS = +new URLSearchParams(location.search).get('ts') || 1, rad = Math.PI / 180;   // ts: 자동 점검용 빠르기
const M = { w: { n: 1.33, t: '물', v: '약 22.5만 km/s', c: 0x4FA8DC, o: .5, d: '#2F86C1' }, g: { n: 1.5, t: '유리', v: '약 20만 km/s', c: 0x9FD8C4, o: .55, d: '#2E9C7C' }, d: { n: 2.42, t: '다이아몬드', v: '약 12만 km/s', c: 0xC9B8F2, o: .6, d: '#8A5FD0' } }, MK = ['w', 'g', 'd'];
const QZ = {
  law: { t: ['입사각보다 크다', '입사각과 같다', '입사각보다 작다'], a: 1, w: ['기록한 두 각을 나란히 견주어 봐요', '', '기록한 두 각을 나란히 견주어 봐요'] },
  why: { t: ['물질마다 색이 달라서', '물질마다 무게가 달라서', '물질마다 빛의 빠르기가 달라서'], a: 2, w: ['물질의 색이 아니라 빛의 점의 간격을 봐요', '빛의 점이 물질 속에서 어떻게 되는지 봐요', ''] },
  coin: { t: ['실제보다 얕은 곳', '실제와 같은 곳', '실제보다 깊은 곳'], a: 0, w: ['', '점선이 가리키는 곳과 실제 동전을 견주어 봐요', '점선은 위와 아래 가운데 어느 쪽을 가리키나요?'] },
};
const STAR = 50;
const fresh = () => ({ g: 'g1', a: 25, rc: [], ht: 0, ql: -1, m: '', sn: {}, nm: 0, gp: [], sp: 0, sv: 0, qy: -1, rv: 0, tr: 0, ts: {}, h: 0, cs: 0, qc: -1 });
/* a: 레이저 자리(위 0°, 왼쪽 90°, 아래 180°), rc: 반사 기록(입사각), ht: 별 맞힘, m: 놓은 물질, sn: 본 물질, nm: 수직 입사, gp: 굴절 기록 [물질, 입사각], sp: 느린 카메라, sv: 빠르기 봄, rv: 물질→공기, tr: 전반사, ts: 전반사를 본 물질, h: 물 높이(0~1), cs: 동전 보임, q*: 카드 */
let S = fresh(), spoken = '', live = 0; const fr = () => ({ sv: 0, pt: 0, pr: 0 }); let A = fr();
const wrong = () => sound.softLow(), tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), V3 = THREE.Vector3;

/* ───────── 각도기판 ───────── */
const CY = 2.5, BR = 1.95, LR = 2.2, DR = 1.32, ZB = .2, BD = lab.add(new THREE.Group());
{ const t = tex(1024, 1024, (c, w) => { const o = w / 2, r = o * .985; c.fillStyle = '#F7FAF7'; c.beginPath(); c.arc(o, o, o, 0, 7); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let d = 0; d < 360; d++) { const a = d * rad, L = d % 10 ? (d % 5 ? 14 : 24) : 36, s = Math.sin(a), k = -Math.cos(a); c.strokeStyle = d % 10 ? '#8FA19B' : '#31443E'; c.lineWidth = d % 10 ? 2 : 3.4; c.beginPath(); c.moveTo(o + s * r, o + k * r); c.lineTo(o + s * (r - L), o + k * (r - L)); c.stroke(); if (d % 10 === 0) { let n = d % 180; if (n > 90) n = 180 - n; c.fillStyle = '#31443E'; c.font = '600 27px "IBM Plex Sans KR", sans-serif'; c.fillText(n, o + s * (r - 58), o + k * (r - 58)); } } c.strokeStyle = 'rgba(49,68,62,.18)'; c.lineWidth = 2; c.beginPath(); c.arc(o, o, r - 86, 0, 7); c.stroke(); c.setLineDash([16, 12]); c.strokeStyle = '#5C6F68'; c.lineWidth = 4; c.beginPath(); c.moveTo(o, 88); c.lineTo(o, w - 88); c.stroke(); });
  const e = new THREE.Mesh(new THREE.CylinderGeometry(BR + .06, BR + .06, .12, 90), mat(0xC9D3CE, { roughness: .5 })); e.rotation.x = Math.PI / 2; e.position.set(0, CY, -.07); e.castShadow = true; const f = new THREE.Mesh(new THREE.CircleGeometry(BR, 90), new THREE.MeshStandardMaterial({ map: t, roughness: .75 })); f.position.set(0, CY, 0); f.receiveShadow = true;
  const st = new THREE.Mesh(new THREE.BoxGeometry(.34, CY, .16), mat(0x8E6B45, { roughness: .6 })); st.position.set(0, CY / 2, -.24); const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, .14, 1), mat(0x8E6B45, { roughness: .6 })); b.position.set(0, .08, -.1); st.castShadow = b.castShadow = true; BD.add(e, f, st, b); const s = blob(1.5); s.position.y = .01; BD.add(s); }
const MIR = new THREE.Group(); { const a = new THREE.Mesh(new THREE.BoxGeometry(2.5, .07, .42), new THREE.MeshStandardMaterial({ color: 0xE9F3F6, metalness: 1, roughness: .06, envMapIntensity: 1.5 })), b = new THREE.Mesh(new THREE.BoxGeometry(2.5, .15, .42), mat(0x5E6D74)); a.position.y = -.035; b.position.y = -.145; a.castShadow = b.castShadow = true; MIR.add(a, b); MIR.position.set(0, CY, .22); lab.add(MIR); }
/* 반원 물질 */
const half = (r, d) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.absarc(0, 0, r, Math.PI, Math.PI * 2, false); s.lineTo(-r, 0); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2, curveSegments: 48 }); };
const HG = half(DR, .36), YE = 0xF2B138, tool = (g) => { g.p = new V3(); g.fresh = true; return lab.add(g); };
const BL = {}; MK.forEach((k) => { const g = new THREE.Group(), m = new THREE.Mesh(HG, new THREE.MeshPhysicalMaterial({ color: M[k].c, transparent: true, opacity: M[k].o, roughness: .08, clearcoat: 1, clearcoatRoughness: .08, depthWrite: false })), l = new THREE.LineSegments(new THREE.EdgesGeometry(HG, 40), new THREE.LineBasicMaterial({ color: M[k].d })), e = new THREE.LineSegments(l.geometry, new THREE.LineBasicMaterial({ color: YE, toneMapped: false })); m.renderOrder = 4; g.edge = e; g.line = l; g.add(m, l, e); const rim = new THREE.Mesh(half(DR + .07, .02), new THREE.MeshBasicMaterial({ color: YE, toneMapped: false })); rim.position.set(0, .035, -.04); g.rim = rim; g.add(rim); BL[k] = tool(g); });
/* 물질 선반 */
const SH = new THREE.Group(); { const m = mat(0xA97F52, { roughness: .6 }); for (const y of [.62, 1.86, 3.1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, .08, .7), m); b.position.y = y - .62 + .1; b.castShadow = b.receiveShadow = true; SH.add(b); } for (const x of [-.82, .82]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.07, 3.5, .6), m); b.position.set(x, 1.75, 0); b.castShadow = true; SH.add(b); } lab.add(SH); }
/* 레이저(끌 수 있음 = 노랑) */
const LZ = (() => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .82, 28), mat(YE, { roughness: .35 })), n = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, .14, 24), mat(0x39424A, { metalness: .6, roughness: .3 })), k = new THREE.Mesh(new THREE.CylinderGeometry(.152, .152, .1, 28), mat(0x39424A)), o = new THREE.Mesh(new THREE.BoxGeometry(.09, .16, .06), mat(0xD43A2A)); b.position.y = .42; n.position.y = -.06; k.position.y = .8; o.position.set(0, .45, .16); b.castShadow = true; g.add(b, n, k, o); g.scale.setScalar(.82); return lab.add(g); })();
/* 빛줄기: 심과 둘레 빛 */
const bg = new THREE.CylinderGeometry(1, 1, 1, 12), BM = Array.from({ length: 6 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xFF2414, transparent: true, toneMapped: false })), b = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xFF5A3C, transparent: true, opacity: .25, depthWrite: false, toneMapped: false })); a.scale.set(.022, 1, .022); b.scale.set(.06, 1, .06); a.renderOrder = 6; b.renderOrder = 5; g.a = a; g.b = b; g.add(a, b); return lab.add(g); });
let bn = 0; const UPV = new V3(0, 1, 0); function beam(x0, y0, x1, y1, z, f = 1) { const g = BM[bn++], d = new V3(x1 - x0, y1 - y0, 0), l = d.length(); g.visible = true; g.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); g.quaternion.setFromUnitVectors(UPV, d.normalize()); g.scale.y = l; g.a.material.opacity = f; g.b.material.opacity = f * .26; }
const PU = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 40); PU.renderOrder = 8; lab.add(PU); const m4 = new THREE.Matrix4();
const ST = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .1 : .23, a = i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const e = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), mat(0x3E8FD0, { roughness: .35 })); e.castShadow = true; return lab.add(e); })();
/* 느린 카메라 */
const ring = (g, r) => { const h = new THREE.Mesh(new THREE.RingGeometry(r, r + .07, 44), new THREE.MeshBasicMaterial({ color: YE, toneMapped: false })); h.rotation.x = -Math.PI / 2; h.position.y = .012; g.ring = h; g.add(h, blob(r * 1.1)); return tool(g); };
const CAM = (() => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(.86, .58, .4), mat(0x3D4A52, { roughness: .5 })), l = new THREE.Mesh(new THREE.CylinderGeometry(.21, .23, .26, 32), mat(0x20282D, { roughness: .3 })), q = new THREE.Mesh(new THREE.CircleGeometry(.15, 30), new THREE.MeshPhysicalMaterial({ color: 0x5C86A8, roughness: .05, clearcoat: 1 })), t = new THREE.Mesh(new THREE.BoxGeometry(.3, .12, .26), mat(0x3D4A52)), r = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 10), new THREE.MeshBasicMaterial({ color: 0xE84A34 })); b.position.y = .33; l.rotation.x = Math.PI / 2; l.position.set(0, .33, .3); q.position.set(0, .33, .435); t.position.set(-.16, .67, 0); r.position.set(.31, .53, .21); b.castShadow = true; g.add(b, l, q, t, r); return ring(g, .62); })();
/* ④ 그릇·동전·눈·주전자 */
const CX = .7, CR = 1.5, CH = 1.62, CB = .16, COX = CX - .02, EYE = { x: -3.4, y: 4.05 }, C4 = lab.add(new THREE.Group());
const cut = (p, m, r = 0) => { const e = new THREE.Mesh(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), 48, Math.PI / 2, Math.PI), m); e.castShadow = true; e.renderOrder = r; return e; };
{ const m = new THREE.MeshStandardMaterial({ color: 0xE8E2D3, roughness: .55, side: THREE.DoubleSide }), b = cut([[0, .02], [CR + .12, .02], [CR + .12, CH + CB], [CR, CH + CB], [CR, CB], [0, CB]], m), s = new THREE.Shape([[-CR - .12, .02], [CR + .12, .02], [CR + .12, CH + CB], [CR, CH + CB], [CR, CB], [-CR, CB], [-CR, CH + CB], [-CR - .12, CH + CB]].map((q) => new THREE.Vector2(...q))), f = new THREE.Mesh(new THREE.ShapeGeometry(s), mat(0xC9BFA6, { roughness: .7 })); f.position.z = .004; C4.add(b, f); const bl = blob(CR * 1.2); bl.position.y = .008; C4.add(bl); C4.position.set(CX, 0, 0); }
const WM = new THREE.MeshPhysicalMaterial({ color: 0x57ADDF, transparent: true, opacity: .45, roughness: .05, depthWrite: false, side: THREE.DoubleSide }), WT = new THREE.Group(), WC = cut([[0, 0], [CR - .01, 0], [CR - .01, 1], [0, 1]], WM, 4), WF = new THREE.Mesh(new THREE.PlaneGeometry(CR * 2 - .02, 1), WM); WC.castShadow = false; WF.position.set(0, .5, .002); WF.renderOrder = 4; WT.add(WC, WF); WT.position.set(CX, CB, 0); lab.add(WT);
const coin = (o) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .05, 40), new THREE.MeshStandardMaterial({ color: 0xD9A441, metalness: .75, roughness: .3, transparent: o < 1, opacity: o })); return lab.add(e); }, CO = coin(1), CG = coin(.5); CO.position.set(COX, CB + .03, 0);
const EY = (() => { const g = new THREE.Group(), w = new THREE.Mesh(new THREE.SphereGeometry(.36, 40, 30), mat(0xFFFFFF, { roughness: .25 })), i = new THREE.Mesh(new THREE.SphereGeometry(.361, 40, 20, 0, Math.PI * 2, 0, .46), mat(0x6B4A2E, { roughness: .3 })), p = new THREE.Mesh(new THREE.SphereGeometry(.363, 30, 14, 0, Math.PI * 2, 0, .22), mat(0x111111, { roughness: .1 })); w.castShadow = true; g.add(w, i, p); g.position.set(EYE.x, EYE.y, 0); return lab.add(g); })();
const JG = (() => { const g = new THREE.Group(), gl = new THREE.Mesh(lathe([[0, 0], [.4, 0], [.44, .06], [.42, .9], [.47, 1.02]], 40), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .3, roughness: .05, side: THREE.DoubleSide, depthWrite: false })), w = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .72, 36), new THREE.MeshPhysicalMaterial({ color: 0x57ADDF, transparent: true, opacity: .65, roughness: .05 })), h = new THREE.Mesh(new THREE.TorusGeometry(.27, .05, 12, 30, Math.PI), mat(YE, { roughness: .35 })); w.position.y = .39; h.rotation.z = -Math.PI / 2; h.position.set(.42, .52, 0); gl.renderOrder = 5; g.w = w; g.add(gl, w, h); return ring(g, .62); })(), SM = lab.add(stream(0x6FB9E2));

/* ───────── 자리·계산 ───────── */
const P2 = (a, r) => ({ x: -Math.sin(a * rad) * r, y: CY + Math.cos(a * rad) * r }), p2 = (a, r, z = ZB) => { const q = P2(a, r); return at(q.x, q.y, z); }, ctr = () => at(0, CY, ZB), lzP = (a = S.a) => p2(a, LR + .35);
const bh = (k) => { const i = MK.indexOf(k); return tall() ? { x: (i - 1) * 1.75, y: .42, z: 2.9, s: .5 } : { x: 4.15, y: [2.72, 1.48, .24][i] + .5, z: .1, s: .46 }; }, bhP = (k) => { const q = bh(k); return at(q.x, q.y - .28, q.z); };
const camH = () => (tall() ? { x: 2.3, z: .3 } : { x: -3.75, z: .7 }), camP = () => at(camH().x, .35, camH().z), jugH = () => (tall() ? { x: -1.75, z: 1.7 } : { x: 3.9, z: .5 }), jugP = () => at(jugH().x, .5, jugH().z), cupP = () => at(CX, CH + CB + .5, 0);
const qH = (i) => { const w = tall() ? 480 : 350; return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 16), y: W.H - 42, w, h: 54 }; }, qS = () => (tall() ? { ...qH(0), y: qH(0).y - 80 } : { ...qH(1), y: qH(1).y - 68 });
/** 지금 빛: i 입사각, r 나가는 각, tir, up(빛이 위에서 옴) */
function ray(a = S.a, m = S.m) { const up = a <= 90, i = up ? a : 180 - a; if (S.g === 'g1') return { up: true, i: a, r: a, mir: true }; if (!m) return { up, i, r: i, none: true }; const n = M[m].n, s = up ? Math.sin(i * rad) / n : Math.sin(i * rad) * n; return s >= 1 ? { up, i, r: i, tir: true, n } : { up, i, r: Math.asin(s) / rad, n }; }
const fres = (q) => { if (q.tir || q.mir) return 1; if (q.none) return 0; const a = Math.cos(q.i * rad), b = Math.cos(q.r * rad), n1 = q.up ? 1 : q.n, n2 = q.up ? q.n : 1; return (((n1 * a - n2 * b) / (n1 * a + n2 * b)) ** 2 + ((n1 * b - n2 * a) / (n1 * b + n2 * a)) ** 2) / 2; };
const DP = 1.34, depth = (h = S.h) => h * DP;
/** 동전에서 나와 눈으로 가는 빛이 수면을 지나는 곳. ok = 그릇 벽에 안 가림 */
function coinRay(h) {
  const d = depth(h), y0 = CB + .055, ys = CB + d, E = EYE, rx = CX - CR, ry = CB + CH; if (d < .06) { const k = (ry - y0) / (E.y - y0), x = COX + (E.x - COX) * k; return { sx: COX, sy: y0, ok: x > rx, app: y0, xr: x }; }
  let lo = E.x, hi = COX; for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2, s1 = (COX - x) / Math.hypot(COX - x, ys - y0) * 1.33, s2 = (x - E.x) / Math.hypot(x - E.x, E.y - ys); if (s1 > s2) lo = x; else hi = x; }
  const x = (lo + hi) / 2, k = (ry - ys) / (E.y - ys), xr = x + (E.x - x) * k, sl = (E.y - ys) / (E.x - x); return { sx: x, sy: ys, ok: xr > rx && x > rx, app: ys + sl * (COX - x), xr };
}
const Q = () => (window.__stage?.hush ? null : Q_()), Q_ = () => (S.g === 'g1' && S.rc.length >= 3 && S.ql !== QZ.law.a ? ['law', 'ql'] : S.g === 'g2' && S.sv && S.qy !== QZ.why.a ? ['why', 'qy'] : S.g === 'g4' && S.cs && S.qc !== QZ.coin.a ? ['coin', 'qc'] : null);
const all3 = () => MK.every((k) => S.sn[k]), done = { g1: () => S.ql === QZ.law.a && S.ht, g2: () => S.nm && all3() && S.qy === QZ.why.a, g3: () => S.rv && S.tr, g4: () => S.cs && S.qc === QZ.coin.a };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top, T = tall(), q = Q(), b = q ? (T ? 330 : 172) : T ? 60 : 26, F = (f, p) => lab.frame(f, { x: 8, y: t + 6, w: w - 16, h: h - t - b }, { snap, pitch: p });
  if (S.g === 'g4') return F(T ? { x: -.7, y: 2.3, z: 0, w: 6.8, h: q ? 4.9 : 6 } : { x: .15, y: 2.25, z: 0, w: 9.6, h: 4.8 }, .16);
  F(T ? { x: 0, y: q ? 2.7 : 2.35, z: 0, w: 6.3, h: q ? 5.6 : 6.6 } : { x: 0, y: 2.72, z: 0, w: 10.2, h: 5.5 }, .1);
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), lzH = (a, t) => H(() => lzP(), () => lzP(a), t);
const MISSIONS = [
  { id: 'law', tab: 'g1', label: '각재기', text: '레이저를 끌어 입사각을 세 번 바꿔, 입사각과 반사각을 재어 보세요', ok: () => S.rc.length >= 3, hint: () => lzH([25, 45, 65].find((a) => !near(a)) ?? 35, '노란 레이저를 다른 각도로 옮기고 놓아요') },
  { id: 'lawq', tab: 'g1', label: '반사법칙', text: '반사각의 크기는 어떤가요? 카드를 놓아 보세요', ok: () => S.ql === QZ.law.a, hint: () => look(() => ({ x: ctr().x - 200, y: ctr().y }), '기록한 입사각과 반사각을 견주어 봐요') },
  { id: 'hit', tab: 'g1', label: '별맞히기', text: '반사된 빛이 파란 별에 닿도록 레이저를 옮겨 보세요', ok: () => !!S.ht, hint: () => look(() => p2(-STAR, LR), '별이 법선에서 몇 도 떨어져 있는지 각도기 눈금을 읽어요') },
  { id: 'bend', tab: 'g2', label: '꺾임보기', text: '물이 든 반원 그릇을 각도기판 가운데로 끌어, 빛이 어떻게 나아가는지 보세요', ok: () => Object.keys(S.sn).length > 0, hint: () => (S.m ? lzH(45, '레이저를 비스듬히 비춰요') : H(() => bhP('w'), ctr, '반원 그릇을 각도기판 가운데로 끌어요')) },
  { id: 'normal', tab: 'g2', label: '수직입사', text: '레이저를 0°로 옮겨, 똑바로 들어가는 빛도 꺾이는지 보세요', ok: () => !!S.nm, hint: () => lzH(0, '레이저를 맨 위로 옮겨요') },
  { id: 'compare', tab: 'g2', label: '물질비교', text: '물, 유리, 다이아몬드를 바꿔 놓고 비스듬히 비춰, 꺾이는 정도를 견주어 보세요', ok: all3, hint: () => { const k = MK.find((q) => !S.sn[q]); return S.m !== k ? H(() => bhP(k), ctr, '아직 안 본 물질을 가운데로 끌어요') : lzH(50, '레이저를 비스듬히 비춰요'); } },
  { id: 'speed', tab: 'g2', label: '빠르기', text: '느린 카메라를 각도기판에 놓아, 빛의 점이 나아가는 빠르기를 견주어 보세요', ok: () => !!S.sv, hint: () => (S.sp ? look(ctr, '빛의 점 사이의 간격을 봐요') : H(camP, ctr, '느린 카메라를 각도기판으로 끌어요')) },
  { id: 'why', tab: 'g2', label: '꺾이는까닭', text: '빛이 두 물질의 경계에서 꺾이는 까닭은 무엇일까요? 카드를 놓아 보세요', ok: () => S.qy === QZ.why.a, hint: () => look(ctr, '경계를 지나면서 빛의 점에 무엇이 달라지는지 봐요') },
  { id: 'reverse', tab: 'g3', label: '반대로', text: '레이저를 아래쪽으로 옮겨, 빛을 물에서 공기로 보내 보세요', ok: () => !!S.rv, hint: () => lzH(150, '레이저를 판의 왼쪽 둘레를 따라 아래로 옮겨요') },
  { id: 'tir', tab: 'g3', label: '전반사', text: '입사각을 조금씩 키우며, 빛이 공기로 나가지 못하는 때를 찾아보세요', ok: () => !!S.tr, hint: () => lzH(118, '레이저를 법선에서 조금씩 멀어지게 옮겨요') },
  { id: 'coin', tab: 'g4', label: '동전보기', text: '그릇 벽에 가려 동전이 안 보여요. 물을 부어 동전이 보이게 해 보세요', ok: () => !!S.cs, hint: () => H(jugP, cupP, '물이 든 컵을 그릇 위로 끌고 잠시 기다려요') },
  { id: 'coinq', tab: 'g4', label: '떠보이는동전', text: '물속의 동전은 어디에 있는 것처럼 보이나요? 카드를 놓아 보세요', ok: () => S.qc === QZ.coin.a, hint: () => look(() => at(COX, CB + .5, 0), '눈으로 들어온 빛을 곧게 이은 점선을 따라가 봐요') },
];
const GROUPS = [{ id: 'g1', tab: '1 반사', name: '거울에서 반사되는 빛' }, { id: 'g2', tab: '2 굴절', name: '물질 속으로 꺾이는 빛' }, { id: 'g3', tab: '3 물에서 공기로', name: '물에서 공기로 나가는 빛' }, { id: 'g4', tab: '4 숨은 동전', name: '물속의 동전 보기' }];
const shell = new StageShell({
  unit: '22-2-3-1-01', title: '빛의 반사와 굴절', version: 3, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ reflect: S.rc.map((a) => a + '°').join('·'), compared: MK.filter((k) => S.sn[k]).map((k) => M[k].t).join('·'), tirSeen: Object.keys(S.ts).map((k) => M[k].t + '→공기').join(', ') }),
  snapshot: () => ({ sc: JSON.parse(JSON.stringify(S)) }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) { const q = ray(), b = S.g === 'g4'; window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, incidence: b ? null : q.i, reflection: b || q.none ? null : q.i, refraction: b || q.mir || q.tir || q.none ? '' : Math.round(q.r), medium1: b ? '' : q.up ? '공기' : S.m ? M[S.m].t : '공기', medium2: b ? '' : q.mir ? '거울' : q.up ? (S.m ? M[S.m].t : '공기') : '공기', totalReflection: !b && !!q.tir, tirSeen: Object.keys(S.ts).map((k) => M[k].t + '→공기').join(', '), slowCamera: !!S.sp, waterLevel: Math.round(S.h * 100), coinSeen: !!S.cs }); }
  lab.touch(600); shell.check();
}
function go(g) { kit.end_(true); S.g = g; S.a = g === 'g1' ? 25 : 40; if (g === 'g3') S.m = 'w'; if (g === 'g2' && !S.sn.w && !S.sn.g && !S.sn.d) S.m = ''; enter(); }
function enter() { W.size(); lab.home(); frame(true); A = fr(); A.a = S.a; A.h = S.h; Object.values(BL).concat(CAM, JG).forEach((m) => { m.fresh = true; }); spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && done.g1()) return say('g1', '빛이 거울에서 <b>반사</b>될 때 <b>입사각과 반사각은 늘 같아요</b>', '다음', () => go('g2'));
  if (S.g === 'g2' && done.g2()) return say('g2', '빛은 물질마다 빠르기가 달라서 경계에서 꺾여요. 이것을 <b>굴절</b>이라고 해요. 느려지는 쪽으로 들어가면 <b>법선 쪽</b>으로 꺾여요', '다음', () => go('g3'));
  if (S.g === 'g3' && done.g3()) return say('g3', '물에서 공기로 나갈 때는 빛이 빨라져 <b>법선에서 멀어지게</b> 꺾여요. 모두 반사되는 <b>전반사</b>는 광섬유에 쓰여요', '다음', () => go('g4'));
  if (S.g === 'g4' && done.g4()) return say('g4', '물속에서 나온 빛은 <b>굴절</b>해서 눈에 들어와요. 그래서 물속의 물체는 실제보다 <b>얕은 곳</b>에 있는 것처럼 보여요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (p, t, ms = 2800) => { shell.clearBubbles(); shell.bubble(p.x, Math.max(p.y, W.top + 60), t, ms); }, low = () => at(0, CY - BR * 1.12, ZB);

/* ───────── 사건 ───────── */
const near = (a) => S.rc.some((b) => Math.abs(a - b) < 8);
function aim(a) {   // 레이저를 놓음
  S.a = a; const q = ray();
  if (S.g === 'g1') { if (a >= 5 && !near(a) && S.rc.length < 5) { S.rc.push(a); sound.ding(); } if (S.rc.length >= 3 && S.ql === QZ.law.a && !S.ht && Math.abs(a - STAR) <= 1) { S.ht = 1; sound.chime(); hi(p2(-STAR, LR - .5), '별에 꼭 맞았어요!', 1800); } }
  else { see(q); if (S.g === 'g3' && q.tir && !S.rv) hi(low(), '빛이 공기로 나가지 못했어요. 먼저 레이저를 법선 쪽으로 옮겨 봐요', 3400); }
}
function see(q = ray()) {
  if (!S.m) return; if (S.g === 'g2') { if (q.i === 0 && !S.nm) { S.nm = 1; sound.ding(); hi(low(), '똑바로 들어가는 빛은 꺾이지 않아요', 2400); } if (q.i >= 15) { if (!S.sn[S.m]) { S.sn[S.m] = 1; sound.ding(); } if (!S.gp.some((g) => g[0] === S.m && Math.abs(g[1] - q.i) < 4)) { S.gp.push([S.m, q.i]); if (S.gp.length > 24) S.gp.shift(); } } }
  if (S.g === 'g3' && !q.up && q.i >= 8 && !q.tir && !S.rv) { S.rv = 1; sound.ding(); }
}
function setM(k) { S.m = k; sound.ding(); see(); }
function tir() { if (S.ts[S.m] && !(S.rv && !S.tr)) return; S.ts[S.m] = 1; if (S.rv && !S.tr) { S.tr = 1; sound.chime(); hi(at(tall() ? 0 : 1.2, CY + BR * .95, ZB), '빛이 모두 반사돼요! 이것을 전반사라고 해요', 3400); push(); } else sound.ding(); }
function quiz(i) { const [q, s] = Q(), Z = QZ[q]; if (i === Z.a) { S[s] = i; shell.clearBubbles(); sound.chime(); } else { wrong(); const p = qS(); hi({ x: p.x, y: p.y - 76 }, Z.w[i], 3400); } }

/* ───────── 끌기 ───────── */
const shelf = () => (S.g === 'g2' || (S.g === 'g3' && S.tr)) && !(tall() && Q()), camOn = () => S.g === 'g2' && all3() && S.nm && !S.sp && !Q(), jugOn = () => S.g === 'g4' && !Q() && S.h < 1;
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < r ? { n, x: p.x, y: p.y } : null);
  if (Q()) for (let i = 0; i < 3; i++) { const q = qH(i); if (Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6) return { n: 'c' + i, x: q.x, y: q.y }; }
  if (S.g === 'g4') return jugOn() ? it('jg', jugP(), 70) : null;
  const r = it('lz', lzP(), 54) || it('lz', p2(S.a, LR), 40); if (r) return { n: 'lz', x: r.x, y: r.y };
  if (camOn()) { const c = it('cm', camP(), 60); if (c) return c; }
  if (shelf()) for (const k of MK) if (S.m !== k) { const c = it('b' + k, bhP(k), 56); if (c) return c; }
  return null;
}
function move(d) {
  live = .3; if (d.n !== 'lz') return; const p = lab.pick(d.x, d.y, ZB); let a = Math.atan2(-p.x, p.y - CY) / rad; if (a < 0) a = a < -90 && S.g === 'g3' ? 180 : 0; a = Math.round(a); if (a < 3) a = 0; if (S.g !== 'g3') a = Math.min(a, 80); else { if (a > 80 && a < 100) a = a < 90 ? 80 : 100; if (a > 177) a = 180; }
  if (a !== S.a) { S.a = a; if (S.g === 'g3' && ray().tir) tir(); }
}
function drop(d, cancel) {
  const n = d.n; if (n === 'lz') { aim(S.a); talk(); push(); return; } if (cancel) { talk(); return; }
  if (n[0] === 'c' && n !== 'cm') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) quiz(+n[1]); }
  const on = Math.hypot(d.x - ctr().x, d.y - ctr().y) < BR * lab.u; if (n[0] === 'b' && on) setM(n[1]); if (n === 'cm' && on) { S.sp = 1; A.sv = 0; sound.ding(); hi(low(), '빛이 나아가는 모습을 아주 느리게 보여 줘요', 2600); }
  talk(); push();
}
function key() {
  if (Q()) { key.q = ((key.q ?? -1) + 1) % 3; quiz(key.q); }
  else if (S.g === 'g1') aim(S.rc.length < 3 ? [20, 40, 60, 75, 10].find((a) => !near(a)) : STAR);
  else if (S.g === 'g2') { if (!S.m) setM('w'); else if (!Object.keys(S.sn).length) aim(45); else if (!S.nm) aim(0); else if (!all3()) { S.a = 45; setM(MK.find((k) => !S.sn[k])); } else if (!S.sp) { S.sp = 1; A.sv = 0; } }
  else if (S.g === 'g3') { if (!S.rv) aim(150); else { S.a = Math.max(100, (S.a > 90 ? S.a : 150) - 12); if (ray().tir) tir(); aim(S.a); } }
  else if (!S.cs) fill(.35);
  talk(); push();
}
function fill(v) { S.h = Math.min(1, S.h + v); if (!S.cs && seen(coinRay(S.h)) > .85) { S.cs = 1; kit.end_(true); sound.chime(); hi(at(COX, CB + CH + .5, 0), '동전이 보여요!', 2200); talk(); push(); } }

/* ───────── 그림 ───────── */
const tag = (id, p, cls, t, dy = 0) => kit.label(id, p.x, p.y + dy, cls, t);
W.onTick = (dt) => { dt *= TS; const V = { tools: [], rings: [] }; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame(); live = Math.max(0, live - dt); scene(V, d, dt); kit.end(); W.V = V; lab.render(dt, !!d || live > 0); };
const go3 = (o, x, y, z, r, dt) => { if (o.fresh) { o.p.set(x, y, z); o.fresh = false; } else { if (Math.abs(o.p.x - x) + Math.abs(o.p.y - y) + Math.abs(o.p.z - z) > .003) live = Math.max(live, .12); o.p.set(damp(o.p.x, x, r, dt), damp(o.p.y, y, r, dt), damp(o.p.z, z, r, dt)); } o.position.copy(o.p); };
function scene(V, d, dt) {
  const g = S.g, idle = !shell.locked && !d, b4 = g === 'g4'; bn = 0; BM.forEach((m) => { m.visible = false; }); PU.visible = false; BD.visible = LZ.visible = !b4; MIR.visible = ST.visible = g === 'g1'; ST.visible = g === 'g1' && S.ql === QZ.law.a; SH.visible = !!shelf() && !tall(); CAM.visible = JG.visible = SM.visible = false; [C4, WT, CO, CG, EY].forEach((m) => { m.visible = b4; }); Object.values(BL).forEach((m) => { m.visible = false; });
  b4 ? s4(V, d, dt, idle) : s123(V, d, dt, idle);
  const q = Q(); if (q) { const Z = QZ[q[0]], i = d && d.n[0] === 'c' && d.n !== 'cm' ? +d.n[1] : -1, b0 = V.back; V.back = (c) => { if (b0) b0(c); slot(c, qS(), i >= 0); Z.t.forEach((t, j) => { if (j !== i) card(W, c, qH(j), t); }); }; if (i >= 0) V.front = (c) => card(W, c, { ...qH(0), x: d.x, y: d.y }, Z.t[i]); }
}
function arc(c, a0, a1, r, col) { if (Math.abs(a1 - a0) < 2) return; c.beginPath(); for (let i = 0; i <= 24; i++) { const p = p2(a0 + (a1 - a0) * i / 24, r, ZB + .2); c[i ? 'lineTo' : 'moveTo'](p.x, p.y); } c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke(); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); }
const CI = '#C2571A', CR_ = '#7A4FB0', CT = '#1F7F5C';
function s123(V, d, dt, idle) {
  const g = S.g, T = tall(), h = d && d.n === 'lz'; A.a = damp(A.a ?? S.a, S.a, h ? 40 : 10, dt); if (Math.abs(A.a - S.a) > .05) live = .15; else A.a = S.a; const a = A.a, q = ray(a), L = P2(a, LR), D = q.up ? DR : 0; LZ.position.set(L.x, L.y, ZB); LZ.rotation.z = a * rad;
  beam(L.x, L.y, 0, CY, ZB); const o = [], s = q.up ? 1 : -1, back = q.up ? -q.i : -(180 - q.i); let out = null, F = fres(q);
  if (!q.mir && !q.tir) { out = q.up ? 180 + (q.none ? -q.i : -q.r) * -1 : -q.r; out = q.up ? -(180 - (q.none ? q.i : q.r)) : -(q.none ? q.i : q.r); const e = P2(out, BR * .97); beam(0, CY, e.x, e.y, ZB, Math.max(.25, 1 - F)); }
  if (F > .001) { const star = g === 'g1' && S.ql === QZ.law.a, e = P2(back, star ? LR - .1 : BR * .97); beam(0, CY, e.x, e.y, ZB, q.mir || q.tir ? 1 : clamp(.16 + F * 1.2, .16, .8)); }
  if (g === 'g1') { const e = P2(-STAR, LR); ST.position.set(e.x, e.y, ZB - .02); ST.rotation.y = S.ht ? W.t * 1.4 : 0; if (S.ht) live = .1; }
  // 물질
  if (shelf()) SH.position.set(4.15, 0, 0);
  if (g !== 'g1') MK.forEach((k) => { const m = BL[k], on = S.m === k, hd = d && d.n === 'b' + k, H_ = bh(k); if (!on && !shelf()) { m.fresh = true; return; } m.visible = true; m.rim.visible = m.edge.visible = !on && idle; m.line.visible = on || !idle; const sc = on ? 1 : hd ? .8 : H_.s; m.sc = m.fresh ? sc : damp(m.sc ?? sc, sc, 12, dt); if (Math.abs(m.sc - sc) > .003) live = Math.max(live, .1); m.scale.setScalar(m.sc); if (hd) { const p = lab.pick(d.x, d.y, .7); go3(m, p.x, p.y + .3, .7, 30, dt); } else if (on) go3(m, 0, CY, .02, 14, dt); else { go3(m, H_.x, H_.y, H_.z, 12, dt); tag('b' + k, at(H_.x, H_.y - .28, H_.z + .3), 'name', M[k].t + (S.sn[k] && g === 'g2' ? ' ✓' : '')); } });
  // 느린 카메라
  if (camOn()) { const hd = d && d.n === 'cm'; CAM.visible = true; CAM.ring.visible = idle; if (hd) { const p = lab.pick(d.x, d.y, 1); go3(CAM, p.x, p.y - .3, 1, 26, dt); } else { go3(CAM, camH().x, 0, camH().z, 10, dt); tag('cm', at(camH().x, .95, camH().z), 'name', '느린 카메라', -6); } } else CAM.fresh = true;
  if (S.sp && g === 'g2') { live = .1; A.pt += dt; if (!S.sv) { A.sv += dt; if (A.sv > 3) { S.sv = 1; sound.ding(); shell.clearBubbles(); push(); } } PU.visible = true; const v1 = .8, sp = .34, v2 = v1 / (S.m && q.up ? M[S.m].n : 1), n1 = LR, n2 = BR * .97, t1 = n1 / v1, tt = t1 + n2 / v2, dtp = sp / v1; let j = 0; for (let t = A.pt % dtp; t < tt && j < 40; t += dtp) { const u = t < t1 ? P2(a, n1 - t * v1) : P2(out, (t - t1) * v2); m4.makeTranslation(u.x, u.y, ZB + .03); PU.setMatrixAt(j++, m4); } PU.count = j; PU.instanceMatrix.needsUpdate = true; const vp = (i) => (T ? { x: W.W - 125, y: at(0, CY + BR + .2, 0).y + i * 40 } : { x: at(-3.35, 0, 0).x, y: at(0, CY - .55, 0).y + i * 40 }); tag('v1', vp(0), 'name', '<small>공기 속 빛</small> <b>약 30만 km/s</b>'); tag('v3', { x: vp(0).x, y: vp(0).y + (S.m ? 78 : 40) }, 'name', '<small>견주려고 점으로 그렸어요</small>'); if (S.m) tag('v2', vp(1), 'name', `<small>${M[S.m].t} 속 빛</small> <b>${M[S.m].v}</b>`); }
  // 각
  const y0 = q.up ? 0 : 180; V.back = (c) => { arc(c, y0, a, .62, CI); if (!q.none && (q.mir || q.tir)) arc(c, y0 ? -180 : 0, back, .62, CR_); if (out !== null && !q.none) arc(c, q.up ? -180 : 0, out, .62, CT); if (g !== 'g1' && !T) plot(c); };
  const lb = (id, m, r, n, v, col) => { const p = p2(m, r, ZB + .2), o = p2(0, 0, ZB + .2).x; if (q.mir || q.tir) p.x = o + Math.sign(p.x - o) * Math.max(Math.abs(p.x - o), T ? 54 : 62); /* 두 각의 이름표가 겹치지 않게 */ tag(id, p, 'name', `<span style="color:${col}">${n} <b>${Math.round(v)}°</b></span>`); }, wd = (x) => Math.max(x, 26);
  if (q.i > 1) lb('i', y0 + (q.up ? 1 : -1) * wd(q.i / 2), 1.08, '입사각', q.i, CI); else tag('i', p2(q.up ? 26 : 154, 1), 'name', `<span style="color:${CI}">입사각 <b>0°</b></span>`);
  if (q.mir || q.tir) { if (q.i > 1) lb('r', q.up ? -wd(q.i / 2) : -180 + wd(q.i / 2), 1.08, '반사각', q.i, CR_); } else if (!q.none) lb('r', q.up ? -180 + wd(q.r / 2) : -wd(q.r / 2), q.up ? 1.0 : 1.08, '굴절각', q.r, CT);
  tag('nl', p2(0, BR + .16), 'name', '<small><b>법선</b>(면에 수직인 선)</small>'); if (g !== 'g1') { tag('m1', p2(-66, BR * .72), 'name', '공기'); if (S.m && !(d && d.n[0] === 'b')) tag('m2', p2(-106, DR * .82), 'name', M[S.m].t); } else tag('m1', p2(-93, 1.05), 'name', '거울', 24);
  if (g === 'g1') { const x = T ? W.W / 2 : at(-4.1, 0, 0).x, y = T ? (Q() ? W.H - 396 : at(0, 0, .6).y + 40) : at(0, CY + .4, 0).y; tag('tb', { x: T && Q() ? 130 : x, y }, 'name', S.rc.length ? (T ? `<b>입사각</b> ${S.rc.map((v) => v + '°').join(' · ')}<br><b>반사각</b> ${S.rc.map((v) => v + '°').join(' · ')}` : `<b>입사각 → 반사각</b><br>${S.rc.map((v) => `${v}° → ${v}°`).join('<br>')}`) : '<small>레이저를 놓으면<br>잰 각을 적어 줘요</small>'); }
  if (g !== 'g1' && F > .001 && !q.tir && q.i > 12 && !(T && Q())) tag('fr', p2(back, BR * 1.06), 'name', '<small>일부는 반사</small>');
  if (g === 'g2' && T && S.gp.length && !Q()) { const L = S.gp.slice(-4); tag('gp', { x: W.W / 2, y: W.H - 36 }, 'name', '<small>입사각 → 굴절각</small> ' + L.map(([m, i]) => `<span style="color:${M[m].d}">${M[m].t} ${i}° → <b>${Math.round(ray2(i, m))}°</b></span>`).join(' · ')); }
  if (q.tir) tag('tir', at(0, CY + BR * .62, ZB), 'pill', '전반사');
}
/* 입사각-굴절각 기록 그래프(②·③) */
function plot(c) {
  if (S.g !== 'g2' || !S.gp.length) return; const p = at(-4.25, CY + 1.95, 0), w = Math.min(230, p.x * 2 - 24, lab.u * 2.1), h = w * .86, x = Math.max(12, p.x - w / 2), y = p.y, l = 38, b = 34, X = (v) => x + l + v / 80 * (w - l - 14), Y = (v) => y + h - b - v / 60 * (h - b - 34);
  c.fillStyle = 'rgba(255,255,255,.94)'; c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill(); c.strokeStyle = '#D5DFDA'; c.lineWidth = 1; c.fillStyle = '#5C6F68'; c.font = W.font(12, 500); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let v = 0; v <= 80; v += 20) { c.beginPath(); c.moveTo(X(v), Y(0)); c.lineTo(X(v), Y(60)); c.stroke(); c.fillText(v, X(v), Y(0) + 11); if (v <= 60) { c.beginPath(); c.moveTo(X(0), Y(v)); c.lineTo(X(80), Y(v)); c.stroke(); c.fillText(v, X(0) - 13, Y(v)); } } c.fillText('입사각(°)', X(40), y + h - 9); c.textAlign = 'left'; c.fillStyle = INK; c.font = W.font(13, 700); c.fillText('굴절각(°)', x + 10, y + 15); const sm = w < 205; let k = x + (sm ? 72 : 78); for (const m of MK) if (S.gp.some((q) => q[0] === m)) { c.fillStyle = M[m].d; c.font = W.font(12, 700); c.fillText((sm ? '' : '●') + (m === 'd' ? '다이아' : M[m].t), k, y + 15); k += m === 'd' ? 52 : (sm ? 7 : 14) + M[m].t.length * 13; }
  for (const [m, i] of S.gp) { c.fillStyle = M[m].d; c.beginPath(); c.arc(X(i), Y(ray2(i, m)), 5, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
}
const ray2 = (i, m) => Math.asin(Math.sin(i * rad) / M[m].n) / rad;
function s4(V, d, dt, idle) {
  const T = tall(), hd = d && d.n === 'jg', over = hd && Math.abs(lab.pick(d.x, d.y, 0).x - CX) < CR + .3 && lab.pick(d.x, d.y, 0).y > CH * .6; A.h = damp(A.h ?? S.h, S.h, 9, dt); if (Math.abs(A.h - S.h) > .002) live = .15; const dp = Math.max(.001, depth(A.h)); WT.visible = A.h > .004; WT.scale.y = dp;
  if (jugOn()) { JG.visible = true; JG.ring.visible = idle; JG.w.scale.y = 1 - S.h * .6; JG.w.position.y = .03 + .36 * (1 - S.h * .6); A.pr = damp(A.pr, over ? 1 : 0, 9, dt); if (hd) { const p = lab.pick(d.x, d.y, .35); go3(JG, over ? CX + .9 : p.x, over ? CB + CH + .55 : p.y - .5, .35, 16, dt); if (over && A.pr > .8) fill(dt * .22 / Math.max(1, TS / 2)); } else { go3(JG, jugH().x, 0, jugH().z, 10, dt); tag('jg', at(jugH().x, 1.2, jugH().z), 'name', '물이 든 컵', -8); } JG.rotation.z = A.pr * 1.25; const on = !!over && A.pr > .7 && S.h < 1; SM.set(on, CX - .1, CB + CH + .98, CB + dp, .35); if (on) live = .1; } else { JG.fresh = true; A.pr = 0; }
  const r = coinRay(A.h), K = CB + .055; let ex = EYE.x + .3, ey = EYE.y - .2; EY.lookAt(r.sx, r.sy, 2.4); EY.children.forEach((m, i) => { if (i) m.rotation.x = Math.PI / 2; });
  if (r.ok) { beam(COX, K, r.sx, r.sy, .03); beam(r.sx, r.sy, ex, ey, .03); } else { const wx = CX - CR, D = r.sy > K + .01, sx = r.sx, sy = r.sy, k = sx > wx ? (wx - sx) / (EYE.x - sx) : 0; if (D && sx > wx) r.end = [[COX, K, sx, sy], [sx, sy, wx, sy + (EYE.y - sy) * k]]; else r.end = [[COX, K, wx, K + (EYE.y - K) * (COX - wx) / (COX - EYE.x)]]; r.end.forEach((e) => beam(...e, .03, .8)); const e = r.end[r.end.length - 1]; tag('bk', at(e[2] - .1, e[3], 0), 'name', '<small>벽에 막혀요</small>', -24); }
  CG.visible = r.ok && A.h > .1; if (CG.visible) CG.position.set(COX, r.app, 0); { const L = r.ok ? [r.sx, r.sy, ex, ey] : r.end[r.end.length - 1], f = r.ok ? .62 : .5, p = at(L[0] + (L[2] - L[0]) * f, L[1] + (L[3] - L[1]) * f, 0); tag('cl', p, 'name', '<small>동전에서 온 빛</small>', r.ok ? -46 : 14); }; tag('co', at(COX - .52, CB + .06, .1), 'name', '동전'); tag('ey', at(EYE.x, EYE.y - .55, 0), 'name', '눈', 6); if (A.h > .15) tag('wa', at(CX - CR * .76, CB + dp * .22, 0), 'name', '물');
  if (CG.visible && S.qc === QZ.coin.a) tag('cg', at(T ? CX + .88 : CX + CR + .1, r.app, 0), 'name', '<small>← 동전이 여기에<br>있는 것처럼 보여요</small>');
  V.back = (c) => { if (CG.visible) { const a = at(r.sx, r.sy, .03), b = at(COX, r.app, .03); c.setLineDash([8, 7]); c.strokeStyle = '#C2341A'; c.lineWidth = 3; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); } const L = r.ok ? [[COX, K, r.sx, r.sy], [r.sx, r.sy, ex, ey]] : r.end; L.forEach(([x0, y0, x1, y1]) => { const p = at(x0, y0, .03), q = at(x1, y1, .03), l = Math.hypot(q.x - p.x, q.y - p.y); if (l < 34) return; const ux = (q.x - p.x) / l, uy = (q.y - p.y) / l, mx = p.x + ux * l * .55, my = p.y + uy * l * .55; c.fillStyle = '#E0301C'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(mx + ux * 15, my + uy * 15); c.lineTo(mx - ux * 10 - uy * 12, my - uy * 10 + ux * 12); c.lineTo(mx - ux * 10 + uy * 12, my - uy * 10 - ux * 12); c.closePath(); c.fill(); c.stroke(); }); eyeView(c, r); };
  { const p = evC(); tag('ev', { x: p.x, y: p.y + p.r + 16 }, 'name', '눈에 보이는 모습'); }
}
const evC = () => (tall() ? { x: W.W - 120, y: W.top + 100, r: 84 } : { x: Math.min(at(2.9, 0, 0).x, W.W - 150), y: at(0, 3.7, 0).y, r: Math.min(100, lab.u * .82) });
const seen = (r) => (r.ok ? clamp((r.xr - (CX - CR)) / .16, .2, 1) : 0);
function eyeView(c, r) {   // 비스듬히 내려다본 그릇: 앞쪽 벽이 동전을 가림
  const { x, y, r: R } = evC(), u = R / 100, vis = seen(r); c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.fillStyle = '#DCE9E6'; c.fill(); c.clip(); c.fillStyle = '#D9BE94'; c.fillRect(x - R, y + 5 * u, R * 2, R); c.fillStyle = '#CFC6AF'; c.beginPath(); c.ellipse(x, y - 8 * u, 78 * u, 36 * u, 0, 0, Math.PI, true); c.lineTo(x - 66 * u, y + 90 * u); c.lineTo(x + 66 * u, y + 90 * u); c.lineTo(x + 78 * u, y - 8 * u); c.fill(); c.fillStyle = '#B9AF96'; c.beginPath(); c.ellipse(x, y - 8 * u, 70 * u, 30 * u, 0, 0, 7); c.fill(); c.save(); c.beginPath(); c.ellipse(x, y - 8 * u, 70 * u, 30 * u, 0, 0, 7); c.clip(); if (A.h > .02) { c.fillStyle = `rgba(87,173,223,${.25 + .4 * A.h})`; c.beginPath(); c.ellipse(x, y + (18 - 22 * A.h) * u, 72 * u, 32 * u, 0, 0, 7); c.fill(); } const cy = y + (30 - 24 * vis) * u; if (vis > 0) { c.fillStyle = '#D9A441'; c.strokeStyle = '#A87420'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, cy, 17 * u, 7.5 * u, 0, 0, 7); c.fill(); c.stroke(); } c.restore(); c.strokeStyle = '#EFE9DA'; c.lineWidth = 7 * u; c.beginPath(); c.ellipse(x, y - 8 * u, 74 * u, 33 * u, 0, 0, 7); c.stroke(); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, A: () => A, pos: { ctr, lzP, bhP, camP, jugP, cupP, qH, qS }, ray, coinRay };   // 자동 점검용
