// 다양한 방법으로 혼합물 분리하기 — ① 볍씨 고르기(밀도) ② 분별 깔때기 ③ 네 물질 나누기 ④ 나만의 혼합물 설계 ⑤ 생활 속 분리 (A안, 3D 실험대)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB as GREY, TOOL, MAIN } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D, Grains, GEO, heap, mound, beaker, dish, FunnelStand, SepFunnel, Distiller, HotPlate, ladle, stream, Steam, Bubbles, pourInto, THREE } from '../../lib/lab3d.js';
import { ORDER, SUB, METHOD, wet, solids, pure, name, run } from './chem.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4', 'g5'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked });
ART.lr = svg(60, 60, '<path d="M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>');
/* ① 덜 여문 볍씨 14개, 잘 여문 볍씨 18개의 밀도(g/mL) — 모형 값. 소금 5 g씩 물 100 g에 */
const BR = [1.02, 1.04, 1.06, 1.07, 1.09, 1.1, 1.11], NB = 14, NG = 18, NS = NB + NG, BAD = (i) => BR[i % 7], RHO = [1, 1.03, 1.06, 1.09, 1.12], WHY = ['덜 여문 볍씨 = 소금물 = 잘 여문 볍씨', '잘 여문 볍씨 < 소금물 < 덜 여문 볍씨', '덜 여문 볍씨 < 소금물 < 잘 여문 볍씨'], WHYA = 2;
const LAY = ['물 · 1.00 g/mL', '식용유 · 0.91 g/mL'], V0 = 40, OIL = 60, CW = '#5FB4DC', CO = '#EBB41A', CE = '#C9D8F2', CX = '#D8CE8C';
const BIN = ['밀도 차', '용해도 차', '끓는점 차'], USE = [['바닷물에서 마실 물 얻기', 2], ['바다에 쏟아진 기름 걷기', 0], ['커피 가루에서 커피 우려내기', 1], ['신선한 달걀 고르기', 0], ['액체 공기에서 산소 얻기', 2], ['질산 칼륨 재결정하기', 1]];
const MIX3 = () => [{ i: ['water', 'oil', 'salt', 'sand'], w: false }, null, null, null];

const fresh = () => ({ g: 'g1', a: 0, sl: 0, net: false, why: -1, p: false, ly: [0, 0], w: V0, lost: 0, dr: false, b3: MIX3(), l3: [], pk: [], b4: null, l4: [], us: Array(6).fill(0) });
let S = fresh(), spoken = '', an = 1, open = 0, from = null, A = null;   // an: 진행 중인 움직임 0~1, open: 꼭지 열린 정도, A: ③④에서 진행 중인 분리
const wrong = () => sound.softLow(), layered = () => S.ly.every(Boolean), rho = () => RHO[S.sl], e3 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), mix = (a, b, q) => ({ x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, z: a.z + (b.z - a.z) * q });
const K3 = () => (S.g === 'g3' ? 'b3' : 'b4'), got = (k, b = S.b3) => b.some((c) => pure(c) && c.i[0] === k), all4 = () => !!S.b4 && S.pk.every((k) => got(k, S.b4));

/* ───────── 3D 기구 ───────── */
const SANDC = ['#C9A36A', '#B98D50', '#E0C28E', '#9A7340', '#D8B57C'], WH = ['#FFFFFF', '#F2F7FA', '#E6EFF4'], cm = { roughness: .3, emissive: 0x9FB3BC, emissiveIntensity: .28 }, ball = new THREE.SphereGeometry(1, 12, 9), seedG = new THREE.SphereGeometry(1, 14, 10); seedG.scale(1, .46, .5);
/** 섞인 것을 담는 비커: draw(내용, 채운 비율 f) */
function pot(seed) {
  const v = lab.add(beaker(.6, 1.2)).layer(CO), sd = new Grains(GEO.sand, 260, SANDC, { seed, shadow: true }), sm = mound('#B98D50', .55), sa = new Grains(GEO.salt, 170, WH, { seed: seed + 1, mat: cm }), st = new Grains(ball, 24, ['#FFFFFF', '#F4F6F5'], { seed: seed + 2, mat: { roughness: .8, flatShading: false }, shadow: true }); v.inside.add(sd, sm, sa, st); v.key = '';
  v.draw = (c, f = 1, o = {}) => {
    const has = (k) => !!c && c.i.includes(k), W1 = c && wet(c), sand = has('sand') ? .2 * f : 0, dry = has('salt') && !W1 ? 1 : 0, sal = Math.max(dry, o.salt || 0) * f, aq = ((W1 ? .34 : 0) + (has('eth') ? .3 : 0)) * f, oil = has('oil') ? .26 * f : 0, base = sand * .6 + sal * .06, up = !W1 && has('eth');   // up: 에탄올이 기름 위
    const ac = W1 ? (has('eth') ? '#A9D0EC' : CW) : CE, l1 = up && oil ? oil : aq || oil, l2 = aq && oil ? (up ? aq : oil) : 0; v.color(aq && !(up && oil) ? ac : CO); v.layer(up ? ac : CO); v.lv = l1 ? base + l1 : 0; v.lv2 = l2 ? v.lv + l2 : 0; v.top = Math.max(v.lv, v.lv2); { const lo = aq && !(up && oil); v.L.u.uA.value = lo ? .66 : 1; v.L2.u.uA.value = up ? .66 : 1; }
    const k = [sand.toFixed(3), sal.toFixed(3), has('styro') && f.toFixed(2), v.top.toFixed(3)].join(); if (k === v.key) return; v.key = k; sd.visible = sand > 0; sm.set(sand * .72); sa.visible = sal > 0; st.visible = has('styro') && f > 0;
    if (sand) { for (let i = 0; i < sd.n; i++) { const p = heap(sd.u[i], .53, sand); sd.at(i, p[0], p[1], p[2], .034); } sd.flush(); }
    if (sal) { for (let i = 0; i < sa.n; i++) { const p = heap(sa.u[i], .52, .12 + sand * .9); sa.at(i, p[0], p[1] + .02 + sand * .3, p[2], .026 * clamp(sal * 1.6 - sa.u[i][3] * .6, 0, 1)); } sa.flush(); }
    if (st.visible) { for (let i = 0; i < 24; i++) { const n = i < 17 ? 0 : 1, q = n ? i - 17 : i, m = n ? 7 : 17, r = Math.sqrt((q + .5) / m) * (n ? .3 : .47), a = q * 2.4, y = (v.top || base + sal * .06 + .04) + (v.top ? .035 : .07) + n * .13; st.at(i, Math.cos(a) * r, y, Math.sin(a) * r, i < 24 * f ? .092 : 0); } st.flush(); }
    lab.touch(120);
  };
  return v;
}
const PT = [11, 21, 31, 41].map(pot), J = lab.add(beaker(.46, 1.05, { liquid: CW })), F = lab.add(new FunnelStand()), SF = lab.add(new SepFunnel()), DI = lab.add(new Distiller()), HP = lab.add(new HotPlate(1.7)), D = lab.add(dish(.82, .38, { liquid: CW })), NT = lab.add(ladle(true)), SP = lab.add(ladle(false)), ST = lab.add(stream()), VP = lab.add(new Steam(12, .5)), BU = lab.add(new Bubbles(26, .5));
const JAR = lab.add(beaker(1.25, 2.25, { liquid: CW, marks: null })), SD = lab.add(dish(.72, .3)), BD = lab.add(dish(.72, .3)), seeds = lab.add(new Grains(seedG, NS, ['#D9A23C', '#C98F2C', '#E0B050'], { seed: 6, shadow: true, mat: { flatShading: false, roughness: .6 } })), fallS = lab.add(new Grains(GEO.salt, 70, WH, { seed: 19, mat: cm })), spS = new Grains(GEO.salt, 90, WH, { seed: 23, mat: cm }); SP.add(spS); for (let i = 0; i < 90; i++) { const p = heap(spS.u[i], .2, .13); spS.at(i, p[0], p[1] - .05, p[2], .022); } spS.flush();
{ const c = new THREE.Color(); for (let i = 0; i < NS; i++) seeds.setColorAt(i, c.set(i < NB ? '#E9DDAE' : ['#C98A22', '#B97A18', '#D49A34'][i % 3]).multiplyScalar(.94 + seeds.u[i][0] * .12)); }
const emu = [PT[0], SF.body].map((v, n) => { const g = new Grains(ball, 90, [CO, '#F2DC7A', '#BFE0EE'], { seed: 50 + n, mat: { roughness: .1, flatShading: false, transparent: true, opacity: .8, depthWrite: false } }); g.renderOrder = 5; v.inside.add(g); return g; });
const rS = new Grains(GEO.sand, 330, SANDC, { seed: 4 }), rW = new Grains(GEO.salt, 200, WH, { seed: 8, mat: cm }), rP = new Grains(ball, 18, ['#FFFFFF'], { seed: 9, mat: { roughness: .8, flatShading: false } }); F.res.add(rS, rW, rP);
const dS = new Grains(GEO.salt, 260, WH, { seed: 13, mat: cm }); D.inside.add(dS); const kS = new Grains(GEO.salt, 200, WH, { seed: 15, mat: cm }); DI.flask.inside.add(kS); const nP = new Grains(ball, 20, ['#FFFFFF'], { seed: 16, mat: { roughness: .8, flatShading: false } }); NT.add(nP);
const PROPS = [...PT, J, F, SF, DI, HP, D, NT, SP, ST, VP, BU, JAR, SD, BD, seeds, fallS], show = (...l) => PROPS.forEach((m) => { m.visible = l.includes(m); });
const setRes = (g, f, h, s) => { g.visible = f > 0; if (f > 0) { for (let i = 0; i < g.n; i++) { const p = F.cone(g.u[i], h); g.at(i, p[0], p[1], p[2], i < g.n * f ? s : 0); } g.flush(); } };
const crust = (g, f, R, y, H) => { g.visible = f > 0; if (f > 0) { for (let i = 0; i < g.n; i++) { const u = g.u[i], r = Math.sqrt(u[0]) * R, a = u[1] * TAU; g.at(i, Math.cos(a) * r, y + (r / R) ** 2 * H + u[2] * .03, Math.sin(a) * r, .027 * clamp(f * 1.7 - u[3] * .7, 0, 1)); } g.flush(); } };
const mist = (g, f, R, y0, h) => { g.visible = f > .02; if (f > .02) { for (let i = 0; i < g.n; i++) { const u = g.u[i], a = u[1] * TAU + lab.t * .4 * (u[3] - .5), r = Math.sqrt(u[0]) * R, up = i % 3 === 2 ? 0 : 1; g.at(i, Math.cos(a) * r, y0 + h * clamp(u[2] + (up - u[2]) * (1 - f) + Math.sin(lab.t * 2 + i) * .02, .04, .96), Math.sin(a) * r, .04 * Math.min(1, f * 2)); } g.flush(); } };

/* ───────── 자리 ───────── */
const tall = () => W.tall, LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), at = (x, y, z = 0) => lab.px(x, y, z), low = () => lab.u * 1.4;
const X1 = { t: -2.75, b: -2.75 }, H1 = () => at(X1.t, S.a && S.sl > 3 ? .95 : .3, .3), T1 = () => at(0, 2.4), X2 = { m: -2.5, s: .1 }, XS = [-2.5, -.6, 1.3, 3.2], ZF = 3, ZB = -.7, AP = { filter: -4.1, funnel: -1.75, distill: .7, evap: 4.95 }, TL = { pour: { x: -4.7, z: ZF - .3 }, skim: { x: 5.2, z: ZF - .5 } };
const cH = (i) => { const w = tall() ? 440 : Math.min(400, W.W * .3), h = 56; return tall() ? { x: W.W / 2, y: W.H - 206 + i * 66, w, h } : { x: W.W * .815, y: W.top + 210 * W.k + i * 76, w, h }; }, qS = () => ({ ...cH(0), y: cH(0).y - 84 });
const tap0 = () => at(X2.s, SF.tapY, .2), ck = () => ({ x: tap0().x + 90 * W.k * open, y: tap0().y }), H2 = () => at(X2.m, .6), sfT = () => at(X2.s, SF.mouth), fillY = (v) => SF.y0 + SF.body.level(v / (V0 + OIL) * .84), laS = (i) => ({ x: at(X2.s, 0).x + (tall() ? 176 : 250) * W.k, y: (i ? at(X2.s, fillY(V0) * .5 + SF.y0 * .5 + .12).y + 10 : at(X2.s, (fillY(V0) + fillY(V0 + OIL)) / 2).y - 10), w: 220, h: 54 }), laH = (i) => (tall() ? { x: W.W / 2 + (i - .5) * 250, y: W.H - 150, w: 220, h: 56 } : { x: W.W * .84, y: W.top + 190 * W.k + i * 78, w: 220, h: 56 });
const bkP = (i) => at(XS[i], .6, ZF), apP = (m) => (TL[m] ? at(TL[m].x, m === 'skim' ? .5 : .5, TL[m].z) : at(AP[m] + (m === 'distill' ? 1.1 : 0), { filter: 2.2, funnel: 2.3, distill: 1.5, evap: .7 }[m], ZB));
const sbH = (i) => { const n = 3, w = tall() ? 236 : 320, h = 96; return { x: W.W / 2 + (i % n - 1) * (w + 14), y: W.H - (tall() ? 260 : 196) + Math.floor(i / n) * 108, w, h }; }, mxT = () => at(0, .9);
const bin = (i) => { const k = W.k, m = tall() ? 14 : W.W * .05, w = (W.W - m * 2 - 36) / 3; return { x: m + i * (w + 18), y: W.top + 18 * k, w, h: W.H * .62 - W.top - 6 * k }; }, binC = (i) => { const b = bin(i); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }, uH = (i) => { const w = tall() ? 330 : 300, n = tall() ? 2 : 3; return { x: W.W / 2 + ((i % n) - (n - 1) / 2) * (w + 24), y: (tall() ? W.H * .62 + 90 : W.H - 164 * W.k) + Math.floor(i / n) * 74, w, h: 56 }; };
function frame(snap) {
  const w = W.W, h = W.H, t = W.top; if (S.g === 'g1') lab.frame({ x: -.95, y: 1.5, w: 5.6, h: 4.3 }, tall() ? { x: 10, y: t + 30, w: w - 20, h: h - t - 420 } : { x: 10, y: t + 6, w: w * .62, h: h - t - 76 }, { snap });
  if (S.g === 'g2') lab.frame({ x: tall() ? -.5 : -.75, y: 1.8, w: 5.4, h: 4.35 }, tall() ? { x: 10, y: t, w: w - 20, h: h - t - 220 } : { x: 10, y: t, w: w * .66, h: h - t - 50 }, { snap });
  if (S.g === 'g3' || S.g === 'g4' && S.b4) lab.frame({ x: .3, y: .95, w: 12.1, h: 5.9 }, { x: 4, y: t, w: w - 8, h: h - t - (tall() ? 190 : S.g === 'g4' ? 100 : 50) }, { snap, pitch: tall() ? .56 : .36 });
  if (S.g === 'g4' && !S.b4) lab.frame({ x: 0, y: .75, w: 3, h: 2 }, { x: 10, y: t + 10, w: w - 20, h: h - t - (tall() ? 370 : 310) }, { snap }); if (S.g === 'g5') lab.frame({ x: 0, y: 1.5, w: 9, h: 4 }, { x: 0, y: t, w, h: h - t }, { snap });
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text }), idx = (f, b) => Math.max(0, (b || []).findIndex((c) => c && f(c)));
const see = (k, text) => () => look(() => bkP(idx((c) => c.i.length > 1, S.b3)), text);
const MISSIONS = [
  { id: 'sink', tab: 'g1', label: '볍씨넣기', text: '잘 여문 볍씨만 골라 심으려고 해요. 볍씨를 물에 넣어 보세요', ok: () => S.a > 0 && an >= 1, hint: () => H(H1, T1, '볍씨 그릇을 물이 든 통 위로 끌어요') },
  { id: 'salt', tab: 'g1', label: '소금넣기', text: '물에서는 모두 가라앉아요. 덜 여문 볍씨가 모두 떠오를 때까지 소금을 넣어 보세요', ok: () => S.sl === 4 && an >= 1, hint: () => H(H1, T1, '소금 숟가락을 통 위로 끌고, 볍씨의 움직임을 살펴봐요') },
  { id: 'scoop', tab: 'g1', label: '건져내기', text: '떠오른 볍씨를 뜰채로 건져 내세요', ok: () => S.net && an >= 1, hint: () => H(H1, T1, '뜰채를 물 위로 끌어요') },
  { id: 'why', tab: 'g1', label: '밀도비교', text: '세 가지의 밀도를 비교하면 어떻게 될까요? 카드를 놓아 보세요', ok: () => S.why === WHYA, hint: () => look(() => at(0, .4), '물체는 액체보다 밀도가 작으면 뜨고, 크면 가라앉아요') },
  { id: 'pour', tab: 'g2', label: '깔때기에붓기', text: '물과 식용유를 섞었어요. 분별 깔때기에 부으면 어떻게 될까요?', ok: () => S.p && an >= 1, hint: () => H(H2, sfT, '비커를 깔때기 위쪽 입구로 끌어요') },
  { id: 'layer', tab: 'g2', label: '층알아내기', text: '두 층은 각각 무엇일까요? 밀도를 보고 카드를 놓아 보세요', ok: layered, hint: () => look(() => at(X2.s, fillY(V0)), '밀도가 큰 액체는 어느 쪽으로 내려갈까요?') },
  { id: 'drain', tab: 'g2', label: '물받기', text: '꼭지를 끌어 열어 물만 받아 내세요. 두 층의 경계가 꼭지에 닿으면 손을 떼세요', ok: () => S.dr, hint: () => H(ck, () => ({ x: tap0().x + 60 * W.k, y: tap0().y }), '꼭지를 오른쪽으로 끌면 열리고, 손을 떼면 닫혀요. 조금만 열면 천천히 나와요') },
  { id: 's1', tab: 'g3', label: '첫째분리', text: '네 물질이 섞여 있어요. 비커를 장치로 끌어 하나씩 나누어 보세요', ok: () => got('sand') && an >= 1, hint: see('b3', '비커 속을 봐요. 액체에 녹지 않은 고체가 있나요?') },
  { id: 's2', tab: 'g3', label: '둘째분리', text: '이제 물, 소금, 식용유가 남았어요. 이번에는 비커를 어느 장치로 옮길까요?', ok: () => got('oil') && an >= 1, hint: see('b3', '비커 속 액체가 몇 층으로 보이나요?') },
  { id: 's3', tab: 'g3', label: '셋째분리', text: '소금물이 남았어요. 물과 소금을 둘 다 얻으려면 어느 장치를 쓸까요?', ok: () => got('water') && got('salt') && an >= 1, hint: see('b3', '끓일 때 나온 수증기가 어디로 갈지 두 장치를 견주어 봐요') },
  { id: 'make', tab: 'g4', label: '혼합물만들기', text: '나만의 혼합물을 만들어요. 물질 카드 3장을 골라 비커에 넣어 보세요', ok: () => !!S.b4, hint: () => H(() => sbH(idx((k) => !S.pk.includes(k), ORDER)), mxT, '마음에 드는 물질 카드를 비커로 끌어요') },
  { id: 'plan', tab: 'g4', label: '분리설계', text: '분리 순서를 직접 정해, 세 물질을 비커에 하나씩 따로 담아 보세요', ok: () => all4() && an >= 1, hint: () => look(() => bkP(idx((c) => c.i.length > 1, S.b4)), '가라앉은 고체, 뜬 고체, 나뉜 층 가운데 무엇이 보이나요?') },
  { id: 'use', tab: 'g5', label: '예나누기', text: '어떤 물질의 특성을 이용한 분리일까요? 카드를 알맞은 상자에 넣어 보세요', ok: () => S.us.every(Boolean), hint: () => look(() => uH(Math.max(0, S.us.indexOf(0))), '뜨고 가라앉나요, 녹는 정도가 다른가요, 아니면 기체로 만드나요?') },
];
const GROUPS = [{ id: 'g1', tab: '1 볍씨', name: '볍씨 고르기' }, { id: 'g2', tab: '2 두 액체', name: '분별 깔때기' }, { id: 'g3', tab: '3 네 물질', name: '네 물질 나누기' }, { id: 'g4', tab: '4 내 혼합물', name: '나만의 혼합물' }, { id: 'g5', tab: '5 생활', name: '생활 속으로' }];
const shell = new StageShell({
  unit: '22-2-1-2-03', title: '다양한 방법으로 혼합물 분리하기', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ separated: ['sand', 'oil', 'water', 'salt'].filter((k) => got(k)).length + '/4', mixture: S.pk.map((k) => SUB[k].n).join('+'), uses: S.us.filter(Boolean).length + '/6' }),
  snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
const steps = (l) => l.map((e) => METHOD[e[0]]).join(' → ');
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, seeds: S.a > 0, saltGrams: S.sl * 5, density: rho(), scooped: S.net, densityOrder: S.why < 0 ? '' : WHY[S.why], poured: S.p, layers: S.ly.filter(Boolean).length, waterLeft: Math.round(S.w), drained: S.dr, methods: steps(S.l3), mixture: S.pk.map((k) => SUB[k].n).join('+'), planMethods: steps(S.l4), planDone: all4(), uses: S.us.filter(Boolean).length });
  lab.touch(600); shell.check();
}
const KEYS = { g1: ['a', 'sl', 'net', 'why'], g2: ['p', 'ly', 'w', 'lost', 'dr'], g3: ['b3', 'l3'], g4: ['pk', 'b4', 'l4'], g5: ['us'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  W.size(); lab.home(); frame(true); A = null; from = null; fl.length = 0; PT.forEach((p) => { p.key = ''; });
  if (S.why !== WHYA) S.why = -1; if (S.p && !S.dr) { S.w = V0; S.lost = 0; } spoken = ''; an = 1; open = 0; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.why === WHYA) return say('g1', '두 물질의 중간 <b>밀도</b>인 액체에 넣으면, 하나는 뜨고 하나는 가라앉아 나눌 수 있어요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.dr) return say('g2', '서로 섞이지 않는 액체는 <b>밀도 차</b>로 층을 이뤄요. 위층의 식용유는 위쪽 입구로 따라 내요', '다음', () => go('g3'));
  if (S.g === 'g3' && got('water') && got('salt') && an >= 1) return say('g3', '여러 물질이 섞여 있으면, 물질의 특성에 맞는 방법을 <b>차례로</b> 써서 나누어요', '다음', () => go('g4'));
  if (S.g === 'g4' && all4() && an >= 1) return say('g4' + S.pk, `성공! ${S.l4.map((e) => `${METHOD[e[0]]}(<b>${e[1].split(' 차')[0]}</b>)`).join(' → ')}${S.pk.includes('eth') && S.l4.some((e) => e[0] === 'distill') ? '<br><small>실제로는 증류한 에탄올에 물이 조금 섞여 나와요</small>' : ''}`, '다음', () => go('g5'), '다른 혼합물', () => { Object.assign(S, { pk: [], b4: null, l4: [] }); enter(); });
  if (S.g === 'g5' && S.us.every(Boolean)) return say('g5', '밀도, 용해도, 끓는점처럼 <b>물질마다 다른 특성</b>이 혼합물을 나누는 열쇠예요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, Math.max(y, W.top + 70), t, ms); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), any = (N, f) => { for (let i = 0; i < N; i++) { const r = f(i); if (r) return r; } return null; };
  if (an < 1) return null; const R = Math.max(40, lab.u * .8);
  if (S.g === 'g1') return !S.net ? it('go', H1(), R) : S.why === WHYA ? null : any(3, (i) => box('h' + i, cH(i)));
  if (S.g === 'g2') return !S.p ? it('po', H2(), R) : !layered() ? any(2, (i) => (S.ly[i] ? null : box('l' + i, laH(i)))) : S.dr ? null : it('ck', ck(), 60);
  if (S.g === 'g5') return any(6, (i) => (S.us[i] ? null : box('u' + i, uH(i))));
  if (S.g === 'g4' && !S.b4) return any(6, (i) => (S.pk.includes(ORDER[i]) ? null : box('k' + i, sbH(i))));
  const b = S[K3()]; return any(4, (i) => (b[i] && !pure(b[i]) ? it('b' + i, bkP(i), R) : null)) || (S.g === 'g4' && !all4() ? it('tp', apP('pour'), R) || it('ts', apP('skim'), R) : null);
}
const near = (d, L, f) => { let m = null, r = Math.max(70, low() * 1.05); L.forEach((k) => { const q = LEN(d, f(k)); if (q < r) { r = q; m = k; } }); return m; };
const aps = ['filter', 'funnel', 'distill', 'evap'], dropAp = (d) => near(d, aps, apP), dropBk = (d) => near(d, [0, 1, 2, 3].filter((i) => S[K3()][i]), bkP);
function move(d) { if (d.n === 'ck') open = clamp((d.x - tap0().x) / (90 * W.k), 0, 1); }
const heldAt = (d, h, z) => { const p = lab.pick(d.x, d.y, z); return { x: p.x, y: Math.max(0, p.y - h), z }; };
function drop(d, cancel) {
  const n = d.n, i = +n[1], k = W.k; if (n === 'ck') { open = 0; if (S.w < V0 - .5) endD(); talk(); push(); return; } if (cancel) return; shell.clearBubbles();
  if (n === 'go' && LEN(d, T1()) < low() * 1.2) { from = heldAt(d, .3, .3); next1(); } if (n === 'po' && LEN(d, sfT()) < low()) { from = heldAt(d, .6, 0); S.p = true; an = 0; sound.soft(); }
  if (n[0] === 'h') { const q = qS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) why(i); }
  if (n[0] === 'l') { const j = Math.abs(d.y - laS(0).y) < Math.abs(d.y - laS(1).y) ? 0 : 1; if (Math.abs(d.x - laS(j).x) < 240 * k && Math.abs(d.y - laS(j).y) < 90 * k) lay(i, j); }
  if (n[0] === 'b') { const m = dropAp(d); if (m) { from = heldAt(d, .6, ZF); act(m, i); } }
  if (n === 'tp' || n === 'ts') { const b = dropBk(d); if (b !== null) { from = heldAt(d, .5, ZF); act(n === 'tp' ? 'pour' : 'skim', b); } }
  if (n[0] === 'k' && LEN(d, mxT()) < Math.max(130, low())) take(i);
  if (n[0] === 'u') [0, 1, 2].forEach((b) => { const q = bin(b); if (d.x > q.x && d.x < q.x + q.w && d.y < q.y + q.h + 20 * k) use(i, b); });
  talk(); push();
}
function next1() { if (an < 1 || S.net) return; an = 0; sound.soft(); if (!S.a) S.a = 1; else if (S.sl < 4) S.sl++; else S.net = true; }
function endD() { if (S.dr) return; const p = at(X2.s, 3.2); if (S.lost > 3) { S.w = V0; S.lost = 0; wrong(); hi(p.x, p.y, '식용유까지 내려왔어요. 다시 부어 둘게요', 3200); } else if (S.w <= 4) { S.w = 0; S.lost = 0; S.dr = true; sound.chime(); } else hi(p.x, p.y, '아직 물이 남아 있어요. 더 받아 봐요'); }
function why(i) { S.why = i; if (i === WHYA) sound.chime(); else { wrong(); const q = cH(2); hi(q.x, tall() ? qS().y - 76 : q.y + 84, i ? '소금물에 뜬 것은 어느 쪽이었나요?' : '밀도가 같다면 뜨거나 가라앉을까요?'); S.why = -1; } }
function lay(i, j) { if (j === 1 - i) { S.ly[i] = 1; sound.chime(); } else { wrong(); hi(laS(j).x, laS(j).y + 60, j ? '아래층은 밀도가 큰 쪽일까요, 작은 쪽일까요?' : '위층은 밀도가 큰 쪽일까요, 작은 쪽일까요?'); } }
function use(i, b) { if (b === USE[i][1]) { S.us[i] = 1; sound.ding(); } else { wrong(); hi(binC(b).x, bin(b).y + bin(b).h - 34 * W.k, ['뜨고 가라앉아 나뉜 걸까요?', '녹는 정도가 달라서일까요?', '끓는 온도가 달라서일까요?'][b]); } }
function take(i) { const k = ORDER[i]; if (S.pk.includes(k) || S.pk.length > 2) return; S.pk.push(k); sound.soft(); if (S.pk.length === 3) { S.b4 = [{ i: ORDER.filter((q) => S.pk.includes(q)), w: false }, null, null, null]; S.l4 = []; sound.chime(); frame(); } }
/** ③④: 비커 s에 방법 m */
function act(m, s) {
  if (an < 1) return; const B = S[K3()], c = B[s], r = run(m, c); if (r.no) { wrong(); const p = TL[m] || !aps.includes(m) ? bkP(s) : apP(m); hi(p.x, p.y - lab.u * 1.1, r.no, 3000); return; }
  const free = [0, 1, 2, 3].filter((i) => !B[i]), to = r.out.map(() => free.shift()); A = { m, s, c, ...r, to }; an = 0; sound.soft();
  if (r.lost && r.lost.length) return;   // 날려 보낸 물질은 되돌려 놓음(상태를 바꾸지 않음)
  B[s] = r.stay; r.out.forEach((o, i) => { if (o.i.length) B[to[i]] = o; }); S[S.g === 'g3' ? 'l3' : 'l4'].push([m, r.by, [r.stay, ...r.out].filter(pure).map(name).join(', ')]);
}
function key() {
  if (an < 1) return;
  if (S.g === 'g1') { if (!S.net) next1(); else if (S.why !== WHYA) { key.h = ((key.h ?? -1) + 1) % 3; why(key.h); } }
  else if (S.g === 'g2') { if (!S.p) { S.p = true; from = null; an = 0; sound.soft(); } else if (!layered()) { const i = S.ly.indexOf(0); key.l = !key.l; lay(i, key.l ? i : 1 - i); } else if (!S.dr) { S.w = S.w > 20 ? S.w - 20 : 2; endD(); } }
  else if (S.g === 'g4' && !S.b4) take(ORDER.findIndex((k) => !S.pk.includes(k)));
  else if (S.g === 'g3' || S.g === 'g4') { from = null; const b = S[K3()], M = ['skim', 'filter', 'funnel', 'pour', 'distill'].filter((m) => S.g === 'g4' || aps.includes(m)); for (const m of M) { const s = b.findIndex((c) => c && !run(m, c).no); if (s >= 0) { act(m, s); break; } } }
  else { const i = S.us.indexOf(0); if (i >= 0) { key.u = ((key.u ?? -1) + 1) % 3; use(i, key.u); } }
  talk(); push();
}

/* ───────── 그림 ───────── */
let live = false; const fl = [];
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; live = !!d || an < 1; frame(); PROPS.forEach((m) => { if (m.halo) m.halo.visible = false; if (m.glow) m.glow.visible = false; }); emu.forEach((g) => { g.visible = false; }); F.drip(false); DI.run(dt, lab.t, 0, 0, 0); HP.heat(0); SF.tap(0); ST.visible = false;
  if (an < 1) { const T = S.g === 'g1' ? (S.net ? 3.2 : S.sl ? 1.7 : 3) : S.g === 'g2' ? 4.6 : A ? { pour: 2.8, skim: 3.2, filter: 5, funnel: 6.5, distill: A.out.length > 1 ? 9 : 7, evap: 6 }[A.m] : 1; an = Math.min(1, an + dt / T); if (an >= 1) finish(); }
  ({ g1, g2, g3: bench, g4: S.b4 ? bench : make, g5 })[S.g](V, dt, d, k); kit.end(); W.V = V; lab.render(dt, live);
};
function finish() { sound.chime(); const a = A; A = null; from = null; if (a && a.lost && a.lost.length) { wrong(); const p = bkP(a.s); hi(p.x, p.y - lab.u * 1.1, `${a.lost.map((k) => SUB[k].n).join(', ')}이 날아가 버렸어요. 다시 담아 둘게요. 둘 다 얻으려면?`, 4200); } talk(); push(); }
const tag = (id, x, y, z, cls, t, dy = 0) => { const p = at(x, y, z); kit.label(id, p.x, p.y + dy, cls, t); };
const ring = (V, T, hot) => V.rings.push({ ...T, r: Math.max(34, lab.u * .4), hot });
const idle = () => !shell.locked && an >= 1;

/* ① 볍씨 */
const LV = 1.62;
function g1(V, dt, d) {
  const h = kit.held('go'), t = an, R = S.a, stp = !R ? 0 : S.sl < 4 || S.sl === 4 && t < 1 && !S.net ? 1 : 2, home = { x: X1.t, y: 0, z: .3 }, col = new THREE.Color(CW).lerp(new THREE.Color('#BCD6DA'), S.sl / 5);
  show(JAR, seeds, ...(!R || R && !S.sl && t < 1 ? [SD] : []), ...(R && stp === 1 ? [SP] : []), ...(stp === 2 && (!S.net || t < .98) ? [NT] : []), ...(S.sl === 4 && (t >= 1 || S.net) ? [BD] : []), ...(S.sl && t < 1 && !S.net ? [fallS] : [])); JAR.put(0, 0, 0); JAR.lv = LV; JAR.color(col); JAR.L.u.uA.value = .34; BD.put(X1.t - .1, 0, 1.75); nP.visible = false;
  /* 볍씨 그릇 */
  let sd = home; if (h && !R) sd = heldAt(d, .15, .3); else if (R === 1 && !S.sl && t < 1) { const s = from || home, up = { x: -.95, y: 2.75, z: 0 }; sd = t < .22 ? mix(s, up, e3(t / .22)) : t < .62 ? up : mix(up, home, e3((t - .62) / .3)); } SD.put(sd.x, sd.y, sd.z); const tl = R && t < 1 && !S.sl ? e3(seg(t, .2, .34)) * (1 - e3(seg(t, .58, .72))) : 0; SD.rotation.z = -tl * 1.05;
  /* 볍씨 자리: v = 0 바닥, 1 수면 */
  if (fl.length !== NS) for (let i = 0; i < NS; i++) fl[i] = i < NB && rho() > BAD(i) ? 1 : 0;
  const inJ = (i, f) => { const u = seeds.u[i], a = u[1] * TAU, r = Math.sqrt(u[0]) * .98, q = (i % NB + .5) / NB, a2 = i * 2.4, r2 = Math.sqrt(q) * .95; return { x: Math.cos(a) * r * (1 - f) + Math.cos(a2) * r2 * f, y: .1 + (i % 3) * .1 * (1 - r * .5) + (LV - .02 - .1) * f + (f > .98 ? Math.sin(lab.t * 1.8 + i) * .012 : 0), z: Math.sin(a) * r * (1 - f) + Math.sin(a2) * r2 * f }; };
  let bob = false; for (let i = 0; i < NS; i++) {
    const u = seeds.u[i], bad = i < NB, f1 = bad && rho() > BAD(i) ? 1 : 0; if (R && (S.sl === 0 || t > .5)) { const o = fl[i]; fl[i] = clamp(o + clamp(f1 - o, -dt * .5, dt * (.35 + u[3] * .3)), 0, 1); if (fl[i] !== o) live = true; } if (fl[i] > .98) bob = true; let p;
    const inD = () => { const a = i * 2.4, r = Math.sqrt((i + .5) / NS) * .46, q = new THREE.Vector3(Math.cos(a) * r, .1 + r * .12 + (i % 2) * .05, Math.sin(a) * r).applyAxisAngle(new THREE.Vector3(0, 0, 1), SD.rotation.z); return { x: sd.x + q.x, y: sd.y + q.y + .04, z: sd.z + q.z }; };
    if (!R) p = inD(); else if (!S.sl && t < 1) { const r0 = .3 + u[2] * .24, q = seg(t, r0, r0 + .36), e = inJ(i, 0); if (t < r0) p = inD(); else { const s = { x: -.35 + u[0] * .3, y: 2.7, z: (u[1] - .5) * .6 }, w = q < .3 ? q / .3 * .5 : .5 + (q - .3) / .7 * .5; p = { x: s.x + (e.x - s.x) * e3(w), y: s.y + (e.y - s.y) * (q < .3 ? (q / .3) ** 2 * .42 : .42 + (q - .3) / .7 * .58), z: s.z + (e.z - s.z) * e3(w) }; } }
    else if (bad && S.net) { const n = netAt(t), g0 = .2 + (i / NB) * .3, a = i * 2.4, r = Math.sqrt((i + .5) / NB), end = { x: X1.t - .1 + Math.cos(a) * r * .45, y: .14 + r * .06 + (i % 2) * .05, z: 1.75 + Math.sin(a) * r * .45 }; if (t >= 1) p = end; else if (t < g0) p = inJ(i, 1); else if (t < .84) p = { x: n.x + Math.cos(a) * r * .3, y: n.y - .2 + r * .1, z: n.z + Math.sin(a) * r * .3 }; else { const q = seg(t, .84, .97); p = mix({ x: n.x + Math.cos(a) * r * .3, y: n.y - .2, z: n.z + Math.sin(a) * r * .3 }, end, q * q); } }
    else p = inJ(i, e3(fl[i]));
    seeds.at(i, p.x, p.y, p.z, (bad ? .125 : .15) / seeds.k[i] * (.92 + u[3] * .16));
  } seeds.flush(); if (bob) live = true;
  /* 소금 숟가락 */
  if (SP.visible) { let p = { x: X1.t, y: .2, z: .3 }, r = 0; if (h) p = heldAt(d, 0, .3); else if (S.sl && t < 1) { const s = from || p, up = { x: -.3, y: 2.75, z: 0 }; p = t < .25 ? mix(s, up, e3(t / .25)) : t < .6 ? up : mix(up, { x: X1.t, y: .2, z: .3 }, e3((t - .6) / .4)); r = e3(seg(t, .22, .36)) * (1 - e3(seg(t, .56, .7))); } SP.position.set(p.x, Math.max(.2, p.y), p.z); SP.rotation.z = -r * 1.5; spS.visible = !(S.sl && t < 1 && t > .33) || t > .92; SP.glow.visible = idle() && !h; }
  if (fallS.visible) { for (let i = 0; i < fallS.n; i++) { const u = fallS.u[i], q = seg(t, .28 + u[2] * .2, .56 + u[2] * .3); fallS.at(i, -.05 + (u[0] - .5) * (.2 + q * 1.1), 2.65 - 2.1 * (q < .3 ? q * q / .3 : q), (u[1] - .5) * (.2 + q), q > 0 ? .03 * (1 - e3(seg(q, .5, 1))) : 0); } fallS.flush(); }
  if (NT.visible) { const p = S.net ? netAt(t) : h ? heldAt(d, 0, .3) : { x: X1.t, y: .5, z: .3 }; NT.position.set(p.x, Math.max(.42, p.y), p.z); NT.rotation.z = 0; NT.glow.visible = idle() && !h; }
  if (!R && idle()) { SD.halo.visible = true; }
  const ok = S.why === WHYA, hh = d && d.n[0] === 'h' ? +d.n[1] : -1; V.back = (c) => { if (S.net && an >= 1 && !(HS() && !ok)) { if (ok) card(W, c, qS(), WHY[WHYA], true); else { slot(c, qS(), hh >= 0); WHY.forEach((x, i) => { if (i !== hh) card(W, c, cH(i), x); }); } } };
  if (S.net && an >= 1 && !(HS() && !ok)) kit.label('q', qS().x, qS().y - 70, 'name', '밀도 비교'); tag('r', 0, 0, 1.3, 'pill', `${S.sl ? `소금물 <small>물 100 g + 소금 ${S.sl * 5} g</small>` : '물 <small>100 g</small>'} · <small>밀도</small> ${rho().toFixed(2)} g/mL`, 6);
  if (S.sl === 4 && an >= 1 && !S.net) tag('u', 1.9, LV, 0, 'name', '덜 여문 볍씨', -14); if (S.net) { tag('gd', 1.9, .3, 0, 'name', '잘 여문 볍씨', -14); if (an >= 1) tag('bd', X1.t - .1, 1.15, 2.5, 'name', '덜 여문 볍씨', -14); }
  if (!S.net && !h && an >= 1) tag('t', X1.t - (S.sl > 3 ? .85 : 0), S.sl > 3 ? .7 : 0, .95, 'name', !R ? '볍씨' : S.sl < 4 ? '소금 5 g' : '뜰채', 8); if (h) ring(V, T1(), LEN(d, T1()) < low() * 1.2); if (!R && !h) if (S.g === 'g1') kit.note('빈 곳을 끌면 돌려 보고, 두 번 누르면 처음 각도로 돌아와요');
  if (hh >= 0) V.front = (c) => card(W, c, { ...cH(0), x: d.x, y: d.y }, WHY[hh]);
}
function netAt(t) { const s = from || { x: X1.t, y: .5, z: .3 }, a = { x: -.75, y: LV + .1, z: 0 }, b = { x: .7, y: LV + .08, z: 0 }, c = { x: .3, y: 2.9, z: 0 }, e = { x: X1.t - .1, y: 1, z: 1.75 }; return t < .16 ? mix(s, { ...a, y: 2.7 }, e3(t / .16)) : t < .22 ? mix({ ...a, y: 2.7 }, a, e3((t - .16) / .06)) : t < .52 ? mix(a, b, (t - .22) / .3) : t < .64 ? mix(b, c, e3((t - .52) / .12)) : mix(c, e, e3(seg(t, .64, .84))); }

/* ② 분별 깔때기 */
const sepFill = (y1, y2) => { const b = SF.body; b.lv = Math.max(0, y1 - SF.y0); b.lv2 = y2 > y1 + .001 ? y2 - SF.y0 : 0; };
function g2(V, dt, d, k) {
  if (kit.held('ck') && open > .05 && !S.dr) { const q = open * 12 * dt; if (S.w > 0) S.w = Math.max(0, S.w - q); else S.lost += q; if (S.lost > 3.6) { kit.end_(true); open = 0; endD(); push(); } }
  const h = kit.held('po'), li = d && d.n[0] === 'l' ? +d.n[1] : -1, M = PT[0], R = PT[1], B = SF.body, got2 = S.p ? V0 - S.w : 0, home = { x: X2.m, y: 0, z: 0 }; show(M, SF, R); SF.position.set(X2.s, 0, 0); R.put(X2.s, 0, 0); R.draw(null); R.color(CW); R.layer(CO); R.lv = got2 * .0095; R.lv2 = S.lost > .2 ? R.lv + Math.max(.03, S.lost * .0095) : 0; R.key = ''; SF.tap(open); B.color(CW); B.layer(CO); B.L.u.uA.value = B.L2.u.uA.value = .78;
  M.draw(null); M.key = ''; M.color(CX); M.put(home.x, 0, 0); let f = S.p ? 1 : 0; if (!S.p || an < 1) { const L0 = .82; M.lv = L0; if (S.p) { f = an < .5 ? pourInto(M, an / .5, from || home, { x: X2.s, y: SF.mouth, z: 0, low: SF.y0 + .5, dx: .07 }, home, L0, ST) : 1; if (f >= 1) M.lv = 0; } else if (h) { const p = heldAt(d, .6, 0); M.put(p.x, p.y, 0); } if (!S.p) mist(emu[0], 1, .5, .03, L0 - .05); }
  if (S.p) { const mx = an < 1 ? 1 - seg(an, .45, 1) : 0, tot = (S.w + OIL - S.lost) * f, y2 = fillY(tot), y1 = fillY(S.w * f); if (mx > 0) { B.color(new THREE.Color(CX).lerp(new THREE.Color(CW), 1 - mx)); B.layer(new THREE.Color(CX).lerp(new THREE.Color(CO), 1 - mx)); } sepFill(S.w * f > .3 ? y1 : SF.y0, y2); if (S.w * f <= .3) { B.lv = y2 - SF.y0; B.lv2 = 0; B.color(CO); } mist(emu[1], mx, .3, .22, Math.max(.05, y2 - SF.y0 - .25)); } else B.lv = B.lv2 = 0;
  if (open > .05 && (S.w > 0 || S.lost < 3.6)) { ST.set(true, X2.s, SF.tip, Math.max(R.lv, .05), 0); ST.material.color.set(S.w > 0 ? '#BFE0EE' : CO); live = true; } else ST.material.color.set(S.p && an < 1 ? CX : '#BFE0EE'); if (!S.p && idle()) M.halo.visible = true;
  V.back = (c) => { if (HS()) return; if (S.p && an >= 1) [0, 1].forEach((j) => { const i = 1 - j, q = laS(j), y = at(X2.s, j ? (SF.y0 + fillY(V0)) / 2 + .1 : (fillY(V0) + fillY(V0 + OIL)) / 2).y; if (layered()) return; c.strokeStyle = GREY; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x - q.w / 2, q.y); c.lineTo(at(X2.s + (j ? .3 : .42), 0).x, y); c.stroke(); if (S.ly[i]) card(W, c, q, LAY[i], true); else slot(c, q, li >= 0); }); if (S.p && an >= 1) LAY.forEach((t, i) => { if (!S.ly[i] && li !== i) card(W, c, laH(i), t); }); };
  tag('b', X2.s, 0, .7, 'name', got2 > .5 ? `받은 액체 <b>${Math.round(got2 + S.lost)} mL</b>` : '빈 비커', 8); tag('f', X2.s - 1.25, 3.2, 0, 'name', '분별 깔때기'); if (S.p && an < 1 && an > .45) tag('m', X2.s - 1.4, 2.4, 0, 'name', '층이 나뉘고 있어요'); if (S.p && an >= 1 && !layered() && !HS()) kit.label('q', tall() ? W.W / 2 : laH(0).x, laH(0).y - (tall() ? 62 : 84), 'name', '<small>숫자는 밀도예요</small>');
  if (layered()) { const yo = S.dr ? (SF.y0 + fillY(OIL)) / 2 + .2 : (fillY(S.w) + fillY(S.w + OIL - S.lost)) / 2; tag('o', X2.s - 1, yo, 0, 'name', '식용유', -16); if (S.w > 8) tag('w', X2.s - 1, (SF.y0 + fillY(S.w)) / 2, 0, 'name', '물', -8); }
  if (!S.p) { if (!h) tag('t', X2.m, 0, .75, 'name', '물 40 mL + 식용유 60 mL', 8); else ring(V, sfT(), LEN(d, sfT()) < low()); } else if (layered() && !S.dr) V.tools.push({ ...ck(), r: 30 * Math.max(.9, k), art: 'lr', held: kit.held('ck') });
  if (li >= 0) V.front = (c) => card(W, c, { ...laH(0), x: d.x, y: d.y }, LAY[li]);
}

/* ③④ 분리 실험대: 비커를 장치로 끌어다 놓음 */
const fillS = (lo, up, cu, cl) => { const T = 1.05, B = SF.body, y = (v) => SF.y0 + B.level(v / T * .84); B.color(cl); B.layer(cu); if (lo > .004) sepFill(y(lo), y(lo + up)); else { B.lv = up > .004 ? y(up) - SF.y0 : 0; B.lv2 = 0; B.color(cu); } };
const colOf = (c) => (wet(c) ? (c.i.includes('eth') ? '#A9D0EC' : CW) : c.i.includes('eth') ? CE : CO), volOf = (c) => (wet(c) ? .34 : 0) + (c.i.includes('eth') ? .3 : 0) + (c.i.includes('oil') ? .26 : 0);
function bench(V, dt, d, k) {
  const B = S[K3()], g4 = S.g === 'g4', a = A, t = an, hb = d && d.n[0] === 'b' ? +d.n[1] : -1, ht = d && d.n[0] === 't' ? d.n : '', P = (i) => ({ x: XS[i], y: 0, z: ZF }), vis = [0, 1, 2, 3].filter((i) => B[i] || a && (a.to.includes(i) || a.s === i));
  show(...vis.map((i) => PT[i]), F, SF, DI, HP, D, ...(g4 ? [J, NT] : [])); F.position.set(AP.filter, 0, ZB); SF.position.set(AP.funnel, 0, ZB); DI.position.set(AP.distill, 0, ZB); HP.position.set(AP.evap, 0, ZB); D.put(AP.evap, HP.top, ZB); D.lv = 0; DI.close(true); DI.flask.lv = 0; SF.body.lv = SF.body.lv2 = 0; F.liquid.visible = rS.visible = rW.visible = rP.visible = dS.visible = kS.visible = nP.visible = false; SF.body.L.u.uA.value = SF.body.L2.u.uA.value = .78; ST.material.color.set('#BFE0EE');
  J.put(TL.pour.x, 0, TL.pour.z); J.lv = .8; NT.position.set(TL.skim.x, .42, TL.skim.z);
  vis.forEach((i) => { if (a && (i === a.s || a.to.includes(i))) return; PT[i].put(XS[i], 0, ZF); PT[i].draw(B[i]); if (B[i] && !pure(B[i]) && idle()) PT[i].halo.visible = true; });
  if (hb >= 0) { const p = heldAt(d, .6, ZF); PT[hb].put(p.x, p.y, ZF); } if (ht === 'tp') { const p = heldAt(d, .5, ZF); J.put(p.x, p.y, ZF); } if (ht === 'ts') { const p = heldAt(d, 0, ZF); NT.position.set(p.x, Math.max(.42, p.y), ZF); }
  if (g4 && idle() && !all4()) { J.halo.visible = ht !== 'tp'; NT.glow.visible = ht !== 'ts'; }
  if (a) {
    const v = PT[a.s], Hm = P(a.s), st = from || Hm, L = a.out.map((_, i) => PT[a.to[i]]), key = a.lost && a.lost.length ? a.c : a.stay, slide = (i, x, y0, z0, q) => { const p = mix({ x, y: y0, z: z0 }, P(a.to[i]), e3(q)); L[i].put(p.x, p.y + Math.sin(e3(q) * Math.PI) * .25, p.z); }, back = (q) => { v.put(Hm.x, 0, Hm.z); v.draw(key, q); };
    const pour = (q, to) => { v.draw(a.c); const L0 = Math.max(.35, v.top), f = q < 1 ? pourInto(v, q, st, { z: ZB, ...to }, Hm, L0, ST) : 1; v.draw(a.c, 1 - f); if (q < 1 && f < 1 && v.top) { const r = L0 / Math.max(.01, v.top); v.lv *= r; v.lv2 *= r; } ST.material.color.set(a.c.i.includes('oil') && !wet(a.c) ? CO : '#BFE0EE'); return f; };
    if (a.m === 'pour') { const f = pourInto(J, t, from || { x: TL.pour.x, y: 0, z: TL.pour.z }, { x: Hm.x, y: 1.2, z: ZF, low: .3 }, { x: TL.pour.x, y: 0, z: TL.pour.z }, .8, ST); J.lv = f < 1 ? .8 : t > .97 ? .8 : 0; v.put(Hm.x, 0, Hm.z); const w = seg(t, .34, .9); v.draw(a.stay, 1, { salt: a.stay.i.includes('salt') ? 1 - w : 0 }); if (f < 1) { v.draw(a.c); const t0 = v.top; if (f > .02) { v.draw(a.stay, 1, { salt: a.stay.i.includes('salt') ? 1 - w : 0 }); const n = t0 + (v.top - t0) * f; if (v.lv2) { v.lv = Math.max(.01, n - (v.lv2 - v.lv)); v.lv2 = n; } else v.lv = Math.max(.03, n); } } }
    if (a.m === 'skim') { const s = from || { x: TL.skim.x, y: .42, z: TL.skim.z }, up = { x: Hm.x, y: 1.9, z: ZF }, T2 = P(a.to[0]), dn = { x: Hm.x, y: .95, z: ZF }, o2 = { x: T2.x, y: 1.75, z: ZF }, p = t < .2 ? mix(s, up, e3(t / .2)) : t < .32 ? mix(up, dn, e3((t - .2) / .12)) : t < .46 ? mix(dn, up, e3((t - .32) / .14)) : t < .66 ? mix(up, o2, e3((t - .46) / .2)) : t < .82 ? o2 : mix(o2, { x: TL.skim.x, y: .42, z: TL.skim.z }, e3((t - .82) / .18)), dp = seg(t, .68, .8); NT.position.set(p.x, p.y, p.z); v.put(Hm.x, 0, Hm.z); v.draw(t < .34 ? a.c : a.stay); L[0].put(T2.x, 0, T2.z); L[0].draw(a.out[0], dp); nP.visible = t > .34 && dp < 1; if (nP.visible) { for (let i = 0; i < nP.n; i++) { const r = Math.sqrt((i + .5) / nP.n) * .36, q = i * 2.4; nP.at(i, Math.cos(q) * r, -.2 + r * .25 + (i % 2) * .08 - dp * 1.2, Math.sin(q) * r, dp > i / nP.n ? 0 : .092); } nP.flush(); } }
    if (a.m === 'filter') { const f = pour(t / .48, { x: AP.filter, y: F.mouth, low: 2.1 }), r = seg(t, .18, .6), x = seg(t, .88, 1), n = a.stay.i, c0 = Math.min(f * 3, 1) * (1 - seg(t, .42, .6)); L[0].draw(a.out[0], r); slide(0, AP.filter, 0, ZB, seg(t, .64, .84)); F.drip(t > .18 && t < .62, lab.t, L[0].lv); F.liquid.visible = c0 > .01; F.liquid.color(colOf(a.out[0])); F.liquid.lv = F.by + .1 + .6 * c0; const q = f * (1 - x); if (n.includes('sand')) setRes(rS, q, .5, .034); if (n.includes('salt')) setRes(rW, q, .42, .028); if (n.includes('styro')) setRes(rP, q, .66, .09); if (t > .48) back(x); }
    if (a.m === 'funnel') { const f = pour(t / .36, { x: AP.funnel, y: SF.mouth, low: 2, dx: .07 }), lo = a.out[0], r = seg(t, .52, .72), x = seg(t, .9, 1), vl = volOf(lo) * f * (1 - r), vu = volOf(a.stay) * f * (1 - x); fillS(vl, vu, colOf(a.stay), colOf(lo)); mist(emu[1], f > 0 ? 1 - seg(t, .3, .5) : 0, .28, .2, Math.max(.05, Math.max(SF.body.lv, SF.body.lv2) - .24)); const op = r > 0 && r < 1 ? 1 : 0; SF.tap(op); L[0].draw(lo, r); if (op) { ST.set(true, AP.funnel, SF.tip, Math.max(.05, L[0].lv), ZB); ST.material.color.set(colOf(lo)); } slide(0, AP.funnel, 0, ZB, seg(t, .74, .9)); if (t > .36) back(x); }
    if (a.m === 'distill') { const f = pour(t / .3, { x: AP.distill, y: DI.mouth, low: 1, dx: .06 }), n = a.out.length, x = seg(t, .9, 1), t0 = .34, w = .54 / n; DI.close(t > .3); let left = volOf(a.c) * f; const on = t > t0 && t < .86 ? 1 : 0; let y1 = 0; a.out.forEach((o, i) => { const s0 = t0 + w * i, r = seg(t, s0 + w * .12, s0 + w * .68); left -= volOf(o) * r; L[i].draw(o, r); L[i].visible = i === 0 || t > s0; if (t >= s0) { slide(i, AP.distill + DI.tx, 0, ZB, seg(t, s0 + w * .74, s0 + w)); y1 = L[i].lv; } }); const F0 = DI.flask, q = volOf(a.stay) ? left / .85 : left / .85; F0.color(colOf(a.c)); F0.L.u.uA.value = .6; F0.lv = q > .004 ? F0.level(q * .62 * (1 - (volOf(a.stay) ? x : 0))) : 0; DI.run(dt, lab.t, on, Math.max(.05, F0.lv - .06), y1); if (a.stay.i.includes('salt')) crust(kS, seg(t, .6, .86) * (1 - x), .36, .02, .14); if (t > .3) back(x); }
    if (a.m === 'evap') { const f = pour(t / .34, { x: AP.evap, y: HP.top + .38, low: HP.top + .15 }), on = t > .36 && t < .84 ? 1 : 0, ev = seg(t, .42, .8), x = seg(t, .88, 1); D.color(colOf(a.c)); D.lv = f * .3 * (1 - ev); HP.heat(on); VP.visible = BU.visible = true; VP.position.set(AP.evap, HP.top + .3, ZB); VP.tick(dt, on); BU.position.set(AP.evap, HP.top + .05, ZB); BU.tick(dt, on && D.lv > .05 ? 1 : 0, D.lv); if (a.stay.i.includes('salt')) crust(dS, seg(ev, .4, 1) * (1 - x), .62, .035, .2); if (t > .34) back(x); }
  }
  const ap = hb >= 0 ? dropAp(d) : a && !TL[a.m] ? a.m : null; aps.forEach((m) => { const p = m === 'distill' ? [AP.distill + 1.5, 2.55] : m === 'evap' ? [AP.evap, 1.7] : m === 'filter' ? [AP.filter, 3.05] : [AP.funnel, 3.45]; tag('a' + m, p[0], p[1] + (tall() ? .4 : 0), ZB, ap === m ? 'pill' : 'name', { filter: '거름 장치', funnel: '분별 깔때기', distill: '증류 장치', evap: '증발 접시' }[m], -14); });
  vis.forEach((i) => { if (i === hb || a && (i === a.s || a.to.includes(i))) return; const c = B[i], p = at(XS[i], 0, ZF + .65); kit.label('b' + i, p.x, p.y + 6, 'name', pure(c) ? `<b>✓ ${name(c)}</b>` : name(c).replace(/^([^+]+ \+ [^+]+) \+ (?=.*\+)/, '$1 +<br>')); });
  if (g4) { if (ht !== 'tp') tag('jp', TL.pour.x, 0, TL.pour.z + .5, 'name', '넣을 물', 6); if (ht !== 'ts' && (!a || a.m !== 'skim')) tag('js', TL.skim.x, 0, TL.skim.z + .5, 'name', '뜰채', 6); }
  const lg = S[g4 ? 'l4' : 'l3'], tx = lg.length ? lg.map((e, i) => `${i + 1}. ${METHOD[e[0]]} <small>${e[1]}${e[2] ? ` · ${e[2]}` : ''}</small>`).reduce((x, y, i) => x + (i ? (tall() && i === 2 ? ' →<br>' : ' → ') : '') + y, '') : '', w2 = W.W / 2; if (tx) kit.label('lg', w2, W.H - (tall() ? 88 : g4 ? 94 : 46), 'pill', tx); if (g4) kit.label('pp', w2, W.H - (tall() ? 184 : 40), 'name', S.pk.map((q) => `<b>${SUB[q].n}</b> <small>${SUB[q].a}</small>`).join(tall() ? '<br>' : ' &nbsp;|&nbsp; ') + (['water', 'eth', 'oil'].every((q) => S.pk.includes(q)) ? `${tall() ? '<br>' : ' &nbsp;|&nbsp; '}<b>물+에탄올 용액</b> <small>밀도 약 0.93 g/mL</small>` : ''));
  if (hb >= 0) aps.forEach((m) => ring(V, apP(m), ap === m)); if (ht) { const m = dropBk(d); [0, 1, 2, 3].forEach((i) => { if (B[i]) ring(V, bkP(i), m === i); }); }
}
/* ④ 물질 카드 3장 고르기 */
function make(V, dt, d) {
  const h = d && d.n[0] === 'k' ? +d.n[1] : -1, v = PT[0]; show(v); v.put(0, 0, 0); v.draw({ i: S.pk, w: false });
  const cd = (c, q, i) => { const s = SUB[ORDER[i]]; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, 20); c.fill(); c.strokeStyle = TOOL; c.lineWidth = 4.5; c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.font = W.font(20, 700); c.fillText(`${s.n} (${s.s})`, q.x, q.y - 28); const f = tall() ? 14.5 : 16; c.font = W.font(f); c.fillText(s.a, q.x, q.y + 2); c.fillStyle = '#41524A'; c.fillText(s.b, q.x, q.y + 27); };
  V.back = (c) => ORDER.forEach((k, i) => { const q = sbH(i); if (S.pk.includes(k)) slot(c, { ...q, h: 60 }, false); else if (i !== h) cd(c, q, i); }); if (h >= 0) { V.front = (c) => cd(c, { ...sbH(0), x: d.x, y: d.y }, h); ring(V, mxT(), LEN(d, mxT()) < Math.max(130, low())); }
  tag('n', 0, 0, .7, 'name', S.pk.length ? S.pk.map((k) => SUB[k].n).join(' + ') : '빈 비커', 6); kit.label('c', Math.min(at(1.5, 1).x, W.W - 60), at(1.5, 1.1).y, 'pill', `${S.pk.length} / 3장`);
}
/* ⑤ 생활 속 분리 */
function g5(V, dt, d, k) {
  if (seeds.visible || PT[0].visible || F.visible) lab.touch(400); show(); const h = d && d.n[0] === 'u' ? +d.n[1] : -1; V.back = (c) => { [0, 1, 2].forEach((i) => { const b = bin(i), hot = h >= 0 && d.x > b.x && d.x < b.x + b.w && d.y < b.y + b.h + 20 * k; c.fillStyle = hot ? '#fff' : 'rgba(255,255,255,.78)'; c.strokeStyle = [MAIN, '#1C6AA3', '#C2412D'][i]; c.lineWidth = hot ? 7 : 4; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 24 * k); c.fill(); c.stroke(); let j = 0; USE.forEach((u, m) => { if (u[1] !== i) return; const y = b.y + 110 * k + (j++ + .5) * (b.h - 130 * k) / 2; if (S.us[m]) card(W, c, { x: b.x + b.w / 2, y, w: Math.min(320, b.w - 12), h: 54 }, u[0], true); }); }); USE.forEach((u, i) => { if (!S.us[i] && h !== i) card(W, c, uH(i), u[0]); }); };
  [0, 1, 2].forEach((i) => kit.label('b' + i, binC(i).x, bin(i).y + 12 * k, 'pill', BIN[i])); if (h >= 0) V.front = (c) => card(W, c, { ...uH(0), x: d.x, y: d.y }, USE[h][0]);
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, an: () => an, busy: () => an < 1, USE, run, pos: { H1, T1, cH, qS, H2, sfT, laH, laS, ck, ckO: () => ({ x: tap0().x + 90 * W.k, y: tap0().y }), bkP, apP, sbH, mxT, uH, binC } };   // 자동 점검용
