// 지권의 층상 구조 — ① 지구를 갈라 탐사선 내리기 ② 층의 이름과 상태 ③ 대륙·해양 지각 뚫기 ④ 층 꺼내 부피 견주기 (A안, 3D)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp, damp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB as GREY, MAIN } from '../../lib/heat-world.js';
import { card, slot } from '../../lib/stage-draw.js';
import { Lab3D } from '../../lib/lab3d.js';
import { LAY, layerAt, vol, Globe, shell as half, probe, CrustBlock, Drill, KM, BZ, SEA, onLoad } from './earth.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv); W.clear = true;
const lab = new Lab3D(document.getElementById('gl'), W, { busy: () => !!kit.d || shell.locked }); lab.R.localClippingEnabled = true; onLoad(() => lab.touch(600));
const arrow = (d) => svg(60, 60, `<path d="${d}" fill="none" stroke="#20312A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`);
ART.lr = arrow('M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12'); ART.ud = arrow('M30 12v36M18 22L30 10l12 12M18 38l12 12 12-12');
const R = 1.75, CY = 2.2, TH = 1.16, ST = [0, 0, 1, 0], SN = ['고체', '액체'], STATE = ['고체', '고체', '액체', '고체'], NAMES = [2, 0, 3, 1], VO = [1, 3, 0, 2], THICK = ['대륙 지각과 해양 지각의 두께는 같다', '해양 지각이 대륙 지각보다 두껍다', '대륙 지각이 해양 지각보다 두껍다'], THA = 2, BASE = [35, 5], CR = 26;

const fresh = () => ({ g: 'g1', cut: 0, d: 0, mx: 0, liq: false, nm: [0, 0, 0, 0], st: [0, 0, 0, 0], dr: [0, 0], ok: [false, false], th: -1, pl: 0, pd: false, vo: [0, 0, 0, 0] });
let S = fresh(), spoken = '', cutV = 0, dV = 0, plV = 0, snd = 0, acc = 0, cost = .016, drew = false;   // cutV·dV·plV: 화면에 보이는 값(부드럽게 따라감)
const opened = () => S.cut >= 1, named = () => S.nm.every(Boolean), stated = () => S.st.every(Boolean), wrong = () => sound.softLow();

/* ───────── 3D ───────── */
const E = lab.add(new Globe(R, CY)), PB = lab.add(probe()), BK = lab.add(new CrustBlock()), D0 = lab.add(new Drill()), D1 = lab.add(new Drill()), SH = [0, 1, 2, 3].map((j) => lab.add(half(j, 1.5)));
const ALL = [E, PB, BK, D0, D1, ...SH], show = (...l) => ALL.forEach((m) => { m.visible = l.includes(m); });

/* ───────── 자리 ───────── */
const tall = () => W.tall, at = (x, y, z = 0) => lab.px(x, y, z), LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const cutX = (t) => at(-R * .25 + t * R * 1.28, CY + R * .12, R * (1 - t * .75)), cutP = () => cutX(S.cut), cutE = () => cutX(1), depY = (d) => CY + R * (1 - d / 6400), pbP = () => { const p = at(0, depY(S.d)); return { x: p.x, y: p.y - 6 }; }, pbA = (d) => at(0, depY(d));
/** 층 j를 가리키는 점(오른쪽 자른 면 위) */
const MID = [.998, .78, .38, .1], lp = (j) => { const r = R * MID[j], a = [.62, .3, -.05, -.3][j]; return at(Math.sin(TH) * r * Math.cos(a), CY + r * Math.sin(a), Math.cos(TH) * r * Math.cos(a)); };
const CW = () => (tall() ? 150 : 170), nS = (j) => (tall() ? { x: W.W - 235, y: at(0, CY + R).y + 6 + j * 78 * 1.0, w: 140, h: 54 } : { x: at(R * 1.32, 0).x + 95, y: W.top + 70 * W.k + j * 100 * W.k, w: 160, h: 54 }), sS = (j) => { const q = nS(j); return { x: q.x + q.w / 2 + (tall() ? 66 : 76), y: q.y, w: tall() ? 112 : 124, h: 54 }; };
const nH = (i) => (tall() ? { x: W.W / 2 + (i - 1.5) * 170, y: W.H - 110, w: CW(), h: 58 } : { x: W.W / 2 + (i - 1.5) * 190, y: W.H - 50, w: CW(), h: 56 }), sH = (i) => ({ x: W.W / 2 + (i - .5) * 220, y: nH(0).y, w: 180, h: 58 });
const DX = [-1.75, 1.75], top0 = (j) => (j ? SEA : 0), drY = (j, km) => BK.Y(top0(j) + km), drP = (j) => at(DX[j], drY(j, S.dr[j]) + .02, BZ + .06), drE = (j) => at(DX[j], drY(j, BASE[j] + 1), BZ + .06);
const tH = (i) => { const w = tall() ? 460 : Math.min(410, W.W * .31); return tall() ? { x: W.W / 2, y: W.H - 210 + i * 70, w, h: 56 } : { x: W.W / 2 + (i - 1) * (w + 14), y: W.H - 44, w, h: 56 }; }, tS = () => (tall() ? { ...tH(0), y: tH(0).y - 78 } : { ...tH(1), y: tH(1).y - 72 });
const PX = [-3.55, -.25, 2.55, 4.25], pX = (j) => (tall() ? [-1.6, 1.6, -1.3, 1.4][j] : PX[j]), pY = (j) => (tall() ? (j < 2 ? 4.6 : .95) : 1.7), plA = (t) => at((tall() ? .5 : 0) + 1.5 * (tall() ? 1 : 1) + t * (tall() ? 1.3 : 2.7), tall() ? 2.9 : 1.7, .3), plP = () => plA(S.pl), plE = () => plA(1);
const vS = (j) => { const p = at(pX(j), pY(j) - (tall() && j > 1 ? 1 : 1.62)); return { x: p.x, y: p.y + (tall() ? 34 : 40), w: 130, h: 52 }; }, vH = (i) => ({ x: W.W / 2 + (i - 1.5) * 166, y: W.H - (tall() ? 90 : 78), w: 146, h: 56 });
function frame(snap) {
  const w = W.W, h = W.H, t = W.top;
  if (S.g === 'g1') lab.frame({ x: 0, y: 2, w: 4.4, h: 4.55 }, tall() ? { x: 20, y: t + 20, w: w - 40, h: h - t - 260 } : { x: w * .12, y: t, w: w * .62, h: h - t - 52 }, { snap, pitch: .3 });
  if (S.g === 'g2') lab.frame({ x: 0, y: 2.1, w: 4, h: 4.3 }, tall() ? { x: 0, y: t + 10, w: w - 330, h: h - t - 220 } : { x: w * .06, y: t, w: w * .52, h: h - t - 92 }, { snap, pitch: .3 });
  if (S.g === 'g3') lab.frame({ x: 0, y: 1.9, w: 7.3, h: 4.6 }, tall() ? { x: 44, y: t + 20, w: w - 52, h: h - t - 330 } : { x: 10, y: t - 6, w: w - 20, h: h - t - (S.ok[0] && S.ok[1] ? 130 : 30) }, { snap, pitch: .3 });
  if (S.g === 'g4') lab.frame({ x: tall() ? 0 : -.1, y: tall() ? 2.75 : 1.6, w: tall() ? 7 : 10.8, h: tall() ? 7 : 4.3 }, { x: 6, y: t, w: w - 12, h: h - t - 130 }, { snap, pitch: .3 });
}
W.onSize = () => { frame(true); lab.touch(600); };

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (p, text) => ({ target: '#scene', point: kit.at(p), action: 'look', text });
const MISSIONS = [
  { id: 'cut', tab: 'g1', label: '지구가르기', text: '지구 속은 어떻게 생겼을까요? 손잡이를 끌어 지구를 갈라 보세요', ok: opened, hint: () => H(cutP, cutE, '손잡이를 오른쪽 끝까지 끌어요') },
  { id: 'deep', tab: 'g1', label: '중심까지', text: '상상의 탐사선을 지구 중심까지 내려 보내며, 몇 개의 층을 지나는지 살펴보세요', ok: () => S.mx >= 6390, hint: () => H(pbP, () => pbA(6400), '탐사선을 아래로 끝까지 끌어요. 층이 바뀔 때마다 이름표를 봐요') },
  { id: 'liquid', tab: 'g1', label: '액체층찾기', text: '네 층 가운데 하나만 액체예요. 탐사선을 액체인 층에 세워 보세요', ok: () => S.liq, hint: () => look(pbP, '탐사선을 천천히 움직이며 이름표의 상태를 봐요. 물질이 흐르는 층이 있나요?') },
  { id: 'name', tab: 'g2', label: '층이름', text: '지구 속 네 층의 이름은 무엇일까요? 이름 카드를 빈칸에 놓아 보세요', ok: named, hint: () => look(() => nS(Math.max(0, S.nm.indexOf(0))), '아래 카드를 끌어 놓아요. 맨 바깥층부터 차례로 떠올려 봐요') },
  { id: 'state', tab: 'g2', label: '층의상태', text: '층마다 고체일까요, 액체일까요? 상태 카드를 빈칸에 놓아 보세요', ok: stated, hint: () => look(() => sS(Math.max(0, S.st.indexOf(0))), '아래 카드를 끌어 놓아요. 탐사선이 지나갈 때 물질이 흐르던 층은 어디였나요?') },
  { id: 'land', tab: 'g3', label: '대륙뚫기', text: '지각을 크게 잘라 냈어요. 대륙에서 맨틀에 닿을 때까지 뚫어 보세요', ok: () => S.ok[0], hint: () => H(() => drP(0), () => drE(0), '왼쪽 시추 막대를 아래로 끌어요') },
  { id: 'sea', tab: 'g3', label: '바다뚫기', text: '이번에는 바다 밑에서 맨틀에 닿을 때까지 뚫어 보세요', ok: () => S.ok[1], hint: () => H(() => drP(1), () => drE(1), '오른쪽 시추 막대를 아래로 끌어요') },
  { id: 'thick', tab: 'g3', label: '두께비교', text: '두 지각의 두께를 비교하면 어떨까요? 알맞은 카드를 놓아 보세요', ok: () => S.th === THA, hint: () => look(() => at(0, BK.Y(20), BZ), '두 막대가 맨틀에 닿은 깊이를 견주어 봐요') },
  { id: 'pull', tab: 'g4', label: '층꺼내기', text: '지구를 반으로 잘랐어요. 손잡이를 끌어 네 층을 하나씩 꺼내 보세요', ok: () => S.pd, hint: () => H(plP, plE, '손잡이를 오른쪽 끝까지 끌어요') },
  { id: 'vol', tab: 'g4', label: '부피비교', text: '지구 전체 부피를 100 %라고 하면, 층마다 몇 %일까요? 카드를 놓아 보세요', ok: () => S.vo.every(Boolean), hint: () => look(() => vS(S.vo[1] ? Math.max(0, S.vo.indexOf(0)) : 1), '가장 큰 층부터 골라요. 지각은 얇지만 아주 넓게 퍼져 있어요') },
];
const GROUPS = [{ id: 'g1', tab: '1 지구 속', name: '지구 속으로' }, { id: 'g2', tab: '2 이름과 상태', name: '층의 이름과 상태' }, { id: 'g3', tab: '3 지각', name: '지각의 두께' }, { id: 'g4', tab: '4 층의 크기', name: '층의 크기' }];
const shell = new StageShell({
  unit: '22-2-2-1-01', title: '지권의 층상 구조', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ depth: Math.round(S.mx) + ' km', layers: S.nm.filter(Boolean).length + '/4', states: S.st.filter(Boolean).length + '/4', volume: S.vo.filter(Boolean).length + '/4' }),
  snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, opened: opened(), depth: Math.round(S.d), maxDepth: Math.round(S.mx), layer: opened() ? LAY[layerAt(S.d)].n : '', liquidFound: S.liq, names: S.nm.filter(Boolean).length, states: S.st.filter(Boolean).length, landDrill: Math.round(S.dr[0]), seaDrill: Math.round(S.dr[1] * 10) / 10, thickness: S.th < 0 ? '' : THICK[S.th], pulled: S.pd, volumes: S.vo.filter(Boolean).length });
  lab.touch(600); shell.check();
}
const KEYS = { g1: ['cut', 'd', 'mx', 'liq'], g2: ['nm', 'st'], g3: ['dr', 'ok', 'th'], g4: ['pl', 'pd', 'vo'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() { W.size(); lab.home(); frame(true); if (S.th !== THA) S.th = -1; cutV = S.cut; dV = S.d; plV = S.pl; spoken = ''; shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.liq) return say('g1', '지구 속은 <b>지각, 맨틀, 외핵, 내핵</b>의 층으로 이루어져 있고, 그 가운데 <b>외핵</b>만 액체예요', '다음', () => go('g2'));
  if (S.g === 'g2' && stated()) return say('g2', '지각, 맨틀, 내핵은 <b>고체</b>, 외핵은 <b>액체</b> 상태예요. 맨틀은 붉게 그렸지만 녹아 있는 것이 아니에요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.th === THA) return say('g3', '지각은 <b>대륙 쪽이 두껍고</b> 해양 쪽이 얇아요. 사람이 실제로 뚫어 본 깊이는 약 12 km뿐이에요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.vo.every(Boolean)) return say('g4', '지구 부피의 약 80 %는 <b>맨틀</b>이에요. 우리가 사는 지각은 아주 얇은 겉껍질이에요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2800) => { shell.clearBubbles(); shell.bubble(x, Math.max(y, W.top + 60), t, ms); };

/* ───────── 끌기 ───────── */
function pick(x, y) {
  const it = (n, p, r) => (Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 6 ? { n, x: q.x, y: q.y } : null), any = (N, f) => { for (let i = 0; i < N; i++) { const r = f(i); if (r) return r; } return null; };
  if (S.g === 'g1') return !opened() ? it('ct', cutP(), 60) : it('pb', pbP(), 60);
  if (S.g === 'g2') return !named() ? any(4, (i) => (S.nm[NAMES[i]] ? null : box('n' + i, nH(i)))) : stated() ? null : any(2, (i) => box('s' + i, sH(i)));
  if (S.g === 'g3') return S.ok[0] && S.ok[1] ? (S.th === THA ? null : any(3, (i) => box('t' + i, tH(i)))) : any(2, (j) => (S.ok[j] ? null : it('d' + j, drP(j), 58)));
  return !S.pd ? it('pl', plP(), 60) : any(4, (i) => (S.vo[VO[i]] ? null : box('v' + i, vH(i))));
}
function move(d) {
  const f = (a, b) => clamp((d.x - a.x) / (b.x - a.x), 0, 1);
  if (d.n === 'ct') { S.cut = f(cutX(0), cutX(1)); if (S.cut > .97) { S.cut = 1; kit.end_(); } }
  if (d.n === 'pb') { const a = pbA(0), b = pbA(6400), o = layerAt(S.d), t = d.y + 6 - a.y, v = t < CR ? 20 : 35 + clamp((t - CR) / (b.y - a.y - CR), 0, 1) * 6365; S.d = v > 6330 ? 6400 : t < 3 ? 0 : Math.round(v / 10) * 10;   // 지각은 실제 비율로 1픽셀뿐이라 처음 CR픽셀을 지각에 줌
    S.mx = Math.max(S.mx, S.d); if (layerAt(S.d) !== o) sound.ding(); }
  if (d.n[0] === 'd') { const j = +d.n[1], a = at(DX[j], drY(j, 0), BZ), b = at(DX[j], drY(j, 40), BZ), v = clamp((d.y - a.y) / (b.y - a.y), 0, 1) * 40; if (v > S.dr[j]) { S.dr[j] = v; if (W.t - snd > .16) { snd = W.t; sound.tap(); } } if (S.dr[j] >= BASE[j] + .6) { S.dr[j] = BASE[j] + .6; S.ok[j] = true; sound.chime(); kit.end_(); } }
  if (d.n === 'pl') { S.pl = f(plA(0), plA(1)); if (S.pl > .97) { S.pl = 1; S.pd = true; sound.chime(); kit.end_(); } }
}
function drop(d, cancel) {
  const n = d.n, i = +n[1]; if (!cancel) shell.clearBubbles();
  if (n === 'pb' && !cancel) land(); if (n === 'ct' && opened()) sound.chime();
  if (!cancel) {
    const near = (N, f, w) => { let b = -1, r = w || 95; for (let j = 0; j < N; j++) { const q = LEN(d, f(j)); if (q < r) { r = q; b = j; } } return b; };
    if (n[0] === 'n') { const j = near(4, nS); if (j >= 0 && !S.nm[j]) name(i, j); } if (n[0] === 's') { const j = near(4, sS); if (j >= 0 && !S.st[j]) state(i, j); }
    if (n[0] === 't') { const q = tS(); if (Math.abs(d.x - q.x) < q.w * .6 && Math.abs(d.y - q.y) < 56) thick(i); } if (n[0] === 'v') { const j = near(4, vS, 120); if (j >= 0 && !S.vo[j]) volume(i, j); }
  }
  talk(); push();
}
function land() { if (S.mx < 6390 || S.liq || !shell.done('deep')) return; const j = layerAt(S.d), p = pbP(); if (j === 2) { S.liq = true; sound.chime(); } else if (S.d > 0 && S.d < 6400) { wrong(); hi(p.x, p.y + 60, `${LAY[j].n}은 고체예요. 물질이 흐르는 층을 찾아봐요`); } }
function name(i, j) { if (NAMES[i] === j) { S.nm[j] = 1; sound.ding(); } else { wrong(); const q = nS(j); hi(q.x, q.y + 44, j === 0 ? '맨 바깥, 우리가 딛고 사는 얇은 층이에요' : j === 1 ? '지각 바로 아래, 가장 두꺼운 층이에요' : j === 2 ? '핵은 둘로 나뉘어요. 바깥쪽 핵은?' : '핵은 둘로 나뉘어요. 안쪽 핵은?'); } }
function state(i, j) { if (ST[j] === i) { S.st[j] = 1; sound.ding(); } else { wrong(); const q = sS(j); hi(q.x, q.y + 44, i ? '이 층의 물질이 흐르고 있었나요?' : '그림에서 이 층의 물질은 가만히 있나요?'); } }
function thick(i) { S.th = i; if (i === THA) sound.chime(); else { wrong(); const q = tS(); hi(q.x, q.y - 80, '대륙은 약 35 km, 해양은 약 5 km에서 맨틀에 닿았어요'); S.th = -1; } }
function volume(i, j) { if (VO[i] === j) { S.vo[j] = 1; sound.ding(); } else { wrong(); const q = vS(j); hi(q.x, q.y - 90, vol(VO[i]) > vol(j) ? '그만큼 크지는 않아요' : '그보다는 커요'); } }
function key() {
  const nx = (k, n) => (key[k] = ((key[k] ?? -1) + 1) % n);
  if (S.g === 'g1') { if (!opened()) { S.cut = 1; sound.chime(); } else if (S.mx < 6390) { S.d = [35, 2900, 5100, 6400].find((v) => v > S.d) || 6400; S.mx = Math.max(S.mx, S.d); sound.ding(); } else { S.d = [6000, 4000, 1000][nx('p', 3)]; land(); } }
  else if (S.g === 'g2') { if (!named()) { const j = S.nm.indexOf(0), f = NAMES.map((_, i) => i).filter((i) => !S.nm[NAMES[i]]); name(f[nx('n', f.length)], j); } else if (!stated()) state(nx('s', 2), S.st.indexOf(0)); }
  else if (S.g === 'g3') { const j = S.ok.indexOf(false); if (j >= 0) { S.dr[j] = BASE[j] + .6; S.ok[j] = true; sound.chime(); } else if (S.th !== THA) thick(nx('t', 3)); }
  else if (!S.pd) { S.pl = 1; S.pd = true; sound.chime(); } else { const j = S.vo.indexOf(0), f = [0, 1, 2, 3].filter((i) => !S.vo[VO[i]]); if (j >= 0) volume(f[nx('v', f.length)], j); }
  talk(); push();
}

/* ───────── 그림 ───────── */
const tag = (id, x, y, z, cls, t, dy = 0) => { const p = at(x, y, z); kit.label(id, p.x, p.y + dy, cls, t); }, idle = () => !shell.locked, big = () => 30 * Math.max(.9, W.k);
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; frame();
  cutV = damp(cutV, S.cut, 12, dt); dV = damp(dV, S.d, 14, dt); plV = damp(plV, S.pl, 9, dt); ({ g1, g2, g3, g4 })[S.g](V, d); kit.end(); W.V = V; 
  const mv = Math.abs(cutV - S.cut) + Math.abs(dV - S.d) / 6400 + Math.abs(plV - S.pl) > .002, sw = S.g !== 'g3' && !(S.g === 'g1' && cutV < .01), lv = !!d || mv; acc += dt; if (drew) cost += (dt - cost) * .3;   // 외핵 소용돌이만 움직일 때는 1초에 20번쯤(느린 기기는 더 드물게), 그림자는 다시 그리지 않음
  const go1 = lv || lab.hot > 0; lab.R.shadowMap.autoUpdate = go1; const pulse = sw && !go1 && acc > Math.max(.048, cost * 6); drew = pulse; if (go1 || pulse) acc = 0; lab.render(dt, lv || pulse);
};
function g1(V, d) {
  show(E, ...(opened() && cutV > .9 ? [PB] : [])); E.open(cutV * TH); const j = layerAt(S.d), l = LAY[j]; E.tick(lab.t, opened() && S.d > 0 ? j : -1); PB.position.set(0, depY(dV), 0);
  if (!opened()) { V.tools.push({ ...cutP(), r: big(), art: 'lr', held: kit.held('ct') }); if (!d) kit.note('빈 곳을 끌면 돌려 보고, 두 번 누르면 처음 각도로 돌아와요'); return; }
  V.back = (c) => { const a = pbA(0), b = pbA(6400); c.setLineDash([5, 7]); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a.x, a.y - 40 * W.k); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); };
  V.tools.push({ x: pbP().x + 46 * W.k, y: pbP().y, r: big() * .86, art: 'ud', held: kit.held('pb') });
  const q = tall() ? { x: W.W / 2, y: W.H - 170 } : { x: W.W * .84, y: W.top + 60 * W.k }; kit.label('d', q.x, q.y, 'pill', `깊이 <b>${S.d.toLocaleString()} km</b>`);
  if (S.d > 0) kit.label('l', q.x, q.y + 58, 'name', `<b>${l.n}</b> · <b>${l.s}</b><br><small>깊이 약 ${['0~35', '35~2900', '2900~5100', '5100~6400'][j]} km</small><br><small>${l.m}</small>`); else kit.label('l', q.x, q.y + 58, 'name', '지표에 있어요');
  if (S.mx > 0) { const n = LAY.slice(0, layerAt(S.mx) + 1), t = n.map((e, i) => `${i + 1} <b>${e.n}</b>`); if (tall()) kit.label('p', q.x, q.y - 52, 'name', '지나온 층 &nbsp;' + t.join(' &nbsp;→ &nbsp;')); else kit.label('p', q.x, q.y + 176 * Math.max(.9, W.k), 'name', '<small>지나온 층</small><br>' + t.join('<br>')); }
}
function g2(V, d) {
  show(E); E.open(TH); const h = d ? d.n[0] : '', i = d ? +d.n[1] : -1; E.tick(lab.t, -1);
  V.back = (c) => {
    LAY.forEach((l, j) => { const q = nS(j), p = lp(j); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x - q.w / 2, q.y); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(p.x, p.y, 5, 0, 7); c.fill(); if (S.nm[j]) card(W, c, q, l.n, true); else slot(c, q, h === 'n'); if (named() && !(HS() && !stated())) { const s = sS(j); if (S.st[j]) card(W, c, s, l.s, true); else slot(c, s, h === 's'); } });
    if (!named()) NAMES.forEach((j, n) => { if (!S.nm[j] && !(h === 'n' && i === n)) card(W, c, nH(n), LAY[j].n); }); else if (!stated() && !HS()) SN.forEach((t, n) => card(W, c, sH(n), t));
  };
  if (h) V.front = (c) => card(W, c, { ...(h === 'n' ? nH(0) : sH(0)), x: d.x, y: d.y }, h === 'n' ? LAY[NAMES[i]].n : SN[i]);
}
function g3(V, d) {
  show(BK, D0, D1); [D0, D1].forEach((D, j) => D.put(DX[j], 0, drY(j, S.dr[j]), BZ + .06, j ? BK.Y(0) + .06 : BK.Y(0) + .2));
  const a = (km) => at(-3.1, BK.Y(km), BZ), ti = d && d.n[0] === 't' ? +d.n[1] : -1, both = S.ok[0] && S.ok[1];
  V.back = (c) => { c.font = W.font(15); c.textAlign = 'right'; c.textBaseline = 'middle'; for (let k = 0; k <= 40; k += 10) { const p = a(k); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x - 12, p.y); c.lineTo(p.x, p.y); c.stroke(); c.fillStyle = INK; c.fillText(k ? k : '0 km', p.x - 16, p.y); }
    if (both && !(HS() && S.th !== THA)) { if (S.th === THA) card(W, c, tS(), THICK[THA], true); else { slot(c, tS(), ti >= 0); THICK.forEach((t, i) => { if (i !== ti) card(W, c, tH(i), t); }); } } };
  if (ti >= 0) V.front = (c) => card(W, c, { ...tH(0), x: d.x, y: d.y }, THICK[ti]);
  if (!both) [0, 1].forEach((j) => { if (!S.ok[j]) V.tools.push({ x: drP(j).x + 48 * W.k, y: drP(j).y - 4, r: big() * .86, art: 'ud', held: kit.held('d' + j) }); });
  tag('n0', -2.62, BK.Y(9), BZ, 'name', '대륙 지각<br><small>주로 화강암</small>', -14); tag('n1', 2.35, BK.Y(SEA + 2.5), BZ, 'name', '해양 지각 <small>주로 현무암</small>', -2); tag('n2', .3, BK.Y(41), BZ, 'name', '맨틀', -14); tag('n3', .9, BK.Y(2), BZ, 'name', '바닷물', -14);
  [0, 1].forEach((j) => { if (S.dr[j] > .2) tag('k' + j, DX[j] + (j ? 0 : 0), drY(j, S.dr[j]), BZ, 'pill', S.ok[j] ? `두께 약 <b>${BASE[j]} km</b>` : `<b>${S.dr[j].toFixed(j ? 1 : 0)} km</b>`, 12); });
  if (S.dr[0] > 12 && !S.ok[0] && kit.held('d0')) kit.note('사람이 실제로 가장 깊이 판 구멍은 약 12 km예요'); else if (!both && !d) kit.note('위아래 길이는 실제보다 크게 나타냈어요');
}
function g4(V, d) {
  show(...SH); const e = plV * plV * (3 - 2 * plV), c0 = tall() ? { x: 0, y: 3.2 } : { x: -.1, y: 1.75 }; SH.forEach((m, j) => { m.position.set(c0.x + (pX(j) - c0.x) * e, c0.y + (pY(j) - c0.y) * e, 0); m.rotation.y = -.55; m.cut.uniforms.uT.value = lab.t; });
  if (S.pd && plV > .93 && !d) kit.note('지각의 두께를 모두 35 km로 보고 계산한 값이에요');
  const vi = d && d.n[0] === 'v' ? +d.n[1] : -1; if (!S.pd) { V.tools.push({ ...plP(), r: big(), art: 'lr', held: kit.held('pl') }); return; } if (plV < .93) return;
  LAY.forEach((l, j) => { const q = vS(j); kit.label('n' + j, q.x, q.y - 66, 'name', `<b>${l.n}</b>`); }); const f = (j) => `약 ${vol(j).toFixed(1)} %`;
  V.back = (c) => { if (HS() && !S.vo.every(Boolean)) return; LAY.forEach((l, j) => (S.vo[j] ? card(W, c, vS(j), f(j), true) : slot(c, vS(j), vi >= 0))); VO.forEach((j, i) => { if (!S.vo[j] && i !== vi) card(W, c, vH(i), f(j)); }); }; if (vi >= 0) V.front = (c) => card(W, c, { ...vH(0), x: d.x, y: d.y }, f(VO[vi]));
}

try { const v = shell.load(); if (v && v.sc && G.includes(v.sc.g)) S = { ...fresh(), ...v.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, pos: { cutP, cutE, pbP, pbA, nS, nH, sS, sH, drP, drE, tH, tS, plP, plE, vS, vH } };   // 자동 점검용
