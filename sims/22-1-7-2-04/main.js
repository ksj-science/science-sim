// 일식과 월식 관측소 — ① 해를 가린 달 ② 일식 ③ 월식 ④ 매달 일어나지 않는 까닭 (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { MAIN, TOOL } from '../../lib/heat-world.js';
import '../../lib/stage-icons.js';
import { SkyWorld } from '../../lib/sky-world.js';
import { Space3D, THREE } from '../../lib/space3d.js';
const HS = () => window.__stage?.hush;   // 휴대폰 앱: [다음]을 누르기 전에는 다음 질문·카드를 숨김

const TAU = Math.PI * 2, D = Math.PI / 180, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new SkyWorld(cv), END = 1.8, NEAR = .06, hidT = { t: -9 };
const BODY = ['달', '태양', '지구'], QZ = {
  size: { t: '태양과 달이 비슷한 크기로 보이는 까닭은', a: ['두 천체의 실제 크기가 같아서', '달이 태양보다 훨씬 커서', '태양이 훨씬 크지만 훨씬 멀리 있어서'], ok: 3, no: '눈에서 달까지, 태양까지의 거리를 견주어 보세요' },
  what: { t: '월식 때 달을 가리는 것은', a: ['지구의 그림자', '태양', '구름'], ok: 1, no: '그림에서 달이 어디로 들어갔는지 보세요' },
  tilt: { t: '일식과 월식이 매달 일어나지 않는 까닭은', a: ['달이 한 달에 한 바퀴를 못 돌아서', '달이 지나는 길이 기울어져 있어서', '달의 크기가 달라져서'], ok: 2, no: '달이 지나는 길을 기울였을 때와 아닐 때를 떠올려 보세요' },
};

/* ───────── 상태 ───────── */
const fresh = () => ({ g: 'g1', m: .62, hid: false, size: 0, us: -1.55, sMax: 0, sTot: false, os: ['', '', ''], osOk: false, sEnd: false, ul: -1.55, lMax: 0, lTot: false, ol: ['', '', ''], olOk: false, lEnd: false, what: 0, tl: 0, tOff: false, tOn: false, tilt: 0, n: 0, miss: 0 });
let S = fresh(), spoken = '', vis = 0;

/* ───────── 자리와 모형 ───────── */
const lay = () => { const t = W.tall, w = W.W, h = W.H, y0 = W.top + 4; return t ? { x: 14, y: y0, w: w - 28, h: (h - y0) * .4, px: 16, py: y0 + (h - y0) * .4, pw: w - 32, ph: (h - y0) * .6 - 40 } : { x: 22, y: y0, w: w * .58, h: h - y0 - 44, px: w * .58 + 36, py: y0, pw: w * .42 - 56, ph: h - y0 - 44 }; };
const cy = () => { const q = lay(); return q.y + q.h * (W.tall ? .52 : .5); }, U = () => { const q = lay(); return Math.min(q.w / 780, q.h / 400); };
// ① 눈 — 달 — 태양
const one = () => { const q = lay(), u = U(), ex = q.x + 46, sx = q.x + q.w - 100 * u, Rs = 88 * u; return { ex, sx, Rs, rm: Rs * .22, y: cy(), ds: sx - ex }; }, mx1 = (m = S.m) => { const o = one(); return pt(o.ex + o.ds * m, o.y); }, ratio = (m = S.m) => .22 / m;
// ② 일식: 지구(왼쪽) — 달 — 태양(오른쪽). 관측자는 지구에서 태양을 마주 보는 곳
const sol = () => { const q = lay(), u = U(), ex = q.x + 92 * u, sx = q.x + q.w - 74 * u, Re = 66 * u, Rs = 50 * u, Ro = (sx - ex) * .38, as = Rs / (sx - ex - Re), am = as * 1.06; return { ex, sx, Re, Rs, Ro, as, am, rm: am * (Ro - Re), y: cy() }; };
const fS = (u) => { const o = sol(), d = u * (o.as + o.am), dx = o.Ro - o.Re, y = Math.tan(d) * dx, c = Math.sqrt(Math.max(0, o.Ro * o.Ro - y * y)); return { x: o.ex + c, y: o.y - y }; }, sPos = (u) => { const p = fS(u); return pt(p.x, p.y); };
// ③ 월식: 달(왼쪽) — 지구 — 태양
const lun = () => { const q = lay(), u = U(), ex = q.x + q.w * .52, sx = q.x + q.w - 66 * u, Re = 52 * u, Rs = 62 * u, Ro = ex - q.x - 60 * u, rm = 17 * u, sh = Re - Ro * (Rs - Re) / (sx - ex); return { ex, sx, Re, Rs, Ro, rm, sh, rho: sh / rm, y: cy() }; };
const fL = (u) => { const o = lun(), y = -u * (o.sh + o.rm), c = Math.sqrt(o.Ro * o.Ro - y * y); return { x: o.ex - c, y: o.y - y }; }, lPos = (u) => { const p = fL(u); return pt(p.x, p.y); };
// ④ 옆에서 본 달의 길. tl: 기울기(-1~1)
const fT = (t = S.tl, s = 1) => { const q = lay(), o = lun(), R = Math.min(q.w * .3, o.Ro), a = t * 24 * D; return { x: q.x + q.w * .44 + s * R * Math.cos(a), y: o.y - s * R * Math.sin(a), ex: q.x + q.w * .44, R }; }, tip = (t, s) => { const p = fT(t, s); return pt(p.x, p.y); };
/* 위의 x·y는 '평평한 그림'의 자리. ①~③은 달이 도는 면에, ④는 세로로 선 면에 옮긴 뒤 비스듬히 봄 */
const SP = new Space3D(1.42), RV = () => lay().w / 2, w3 = (x, y) => { const q = lay(), k = RV(), X = (x - q.x - q.w / 2) / k, Y = (y - cy()) / k; return S.g === 'g4' ? new THREE.Vector3(X, -Y, 0) : new THREE.Vector3(X, 0, Y); }, ZPL = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
let yaw = 0, pit = 40; const PIT = { g1: 24, g2: 54, g3: 66, g4: 7 };
const cam = () => { const q = lay(), v = SP.view; v.x = q.x + q.w / 2; v.y = cy(); v.R = RV(); v.yaw = yaw; v.pitch = pit; SP.place(); }, pt = (x, y) => { const v = w3(x, y); cam(); const p = SP.P(v); return { x: p.x, y: p.y, k: SP.px(v, 1) / RV() }; };
/** 화면 자리 → 평평한 그림의 자리 */
const flat = (x, y) => { cam(); const q = lay(), k = RV(), o = SP.ray(x, y, S.g === 'g4' ? ZPL : undefined); return o && { x: q.x + q.w / 2 + o.x * k, y: cy() + (S.g === 'g4' ? -o.y : o.z) * k }; };
/** 두 원이 겹친 넓이 ÷ 첫째 원 넓이. r: 둘째 반지름, d: 중심 사이(첫째 반지름 = 1) */
const over = (r, d) => { d = Math.abs(d); if (d >= 1 + r) return 0; if (d <= Math.abs(r - 1)) return r >= 1 ? 1 : r * r; const a = Math.acos((d * d + 1 - r * r) / (2 * d)), b = Math.acos((d * d + r * r - 1) / (2 * d * r)); return (a + r * r * b - .5 * Math.sqrt((-d + 1 + r) * (d + 1 - r) * (d - 1 + r) * (d + 1 + r))) / Math.PI; };
const cs = (u) => over(1.06, u * 2.06), cl = (u) => over(lun().rho, u * (lun().rho + 1));
const wins = () => { const q = lay(), two = S.g === 'g4', r = Math.min(q.pw * (two ? .22 : .32), q.ph * (W.tall ? .21 : W.H < 700 && ordering() ? .205 : .26)); return two ? [-1, 1].map((s) => ({ x: q.px + q.pw / 2 + s * q.pw * .25, y: q.py + r + 54, r })) : [{ x: q.px + q.pw / 2, y: q.py + r + (W.tall ? 46 : 54), r }]; };
const quiz = () => { const k = quiz_(); return k && HS() && S[k] !== QZ[k].ok ? '' : k; }, quiz_ = () => (S.g === 'g1' && S.hid && W.t - hidT.t > 2 ? 'size' : S.g === 'g3' && S.olOk && S.what !== 1 ? 'what' : S.g === 'g4' && S.tOn ? 'tilt' : ''), asking = () => { const k = quiz(); return k && S[k] !== QZ[k].ok ? k : ''; };
const ordering = () => (HS() ? '' : S.g === 'g2' && S.sTot && !S.osOk ? 'os' : S.g === 'g3' && S.lTot && !S.olOk ? 'ol' : ''), oKey = () => (S.g === 'g2' ? 'os' : 'ol'), oBase = () => { const q = lay(), v = wins()[0]; return Math.min(Math.max(v.y + v.r + 100, q.py + q.ph * .68), W.H - 146); };
const oSlot = (i) => { const q = lay(), w = Math.min(128, q.pw / 3 - 16); return { x: q.px + q.pw / 2 + (i - 1) * (w + 16), y: oBase(), w, h: 52 }; }, oCard = (i) => ({ ...oSlot(i), y: oBase() + (W.tall ? 66 : 74) });
const ans = () => { const q = lay(), w = Math.min(q.pw - 8, 420); return { x: q.px + q.pw / 2, y: q.py + (W.tall ? 60 : q.ph * .2), w, h: 54 }; }, opt = (i) => { const a = ans(); return { ...a, y: a.y + 84 + i * (W.tall ? 60 : 68), h: 50 }; };

/* ───────── 틀 ───────── */
let shell;
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (f, t, x) => kit.hint(f, t, x), look = (f, text) => ({ target: '#scene', point: kit.at(f), action: 'look', text }), qHint = () => look(ans, '알맞은 카드를 골라 이 빈칸에 놓아요');
const oHint = (k) => () => look(() => oSlot(Math.max(0, S[k].findIndex((b) => !b))), '그림의 왼쪽부터 차례로, 아래 카드를 하나씩 이 빈칸에 놓아요');
const MISSIONS = [
  { id: 'sReal', tab: 'g1', label: '해가리기', text: '작은 달이 커다란 태양을 가릴 수 있을까요? 달을 끌어 태양을 완전히 가려 보세요', ok: () => S.hid, hint: () => H(() => mx1(), () => mx1(Math.max(.16, S.m - .2)), '달을 눈 쪽으로 끌며, 눈에 보이는 모습을 봐요') },
  { id: 'size', tab: 'g1', label: '크기거리', text: '실제로는 태양이 달보다 훨씬 커요. 그런데 왜 하늘에서 비슷한 크기로 보일까요?', ok: () => S.size === 3, hint: qHint },
  { id: 'sStart', tab: 'g2', label: '일식시작', text: '달을 화살표 방향으로 끌어 보세요. 지구에서 본 태양은 어떻게 되나요?', ok: () => S.sMax > .05, hint: () => H(() => sPos(S.us), () => sPos(S.us + .7), '달을 화살표 방향으로 천천히 끌어요') },
  { id: 'sTotal', tab: 'g2', label: '개기일식', text: '태양 전체가 가려지는 곳에 달을 놓아 보세요', ok: () => S.sTot, hint: () => look(() => wins()[0], '이 창에서 태양이 모두 가려질 때까지 달을 조금씩 끌어요') },
  { id: 'oSolar', tab: 'g2', label: '일식순서', text: '일식 때 세 천체는 어떤 차례로 놓였나요? 카드를 끌어 빈칸에 차례로 놓아 보세요', ok: () => S.osOk, hint: oHint('os') },
  { id: 'sEnd', tab: 'g2', label: '일식끝', text: '달을 계속 끌어 보세요. 태양은 어느 쪽부터 다시 드러나나요?', ok: () => S.sEnd, hint: () => H(() => sPos(S.us), () => sPos(S.us + .7), '달을 가던 방향으로 계속 끌어요') },
  { id: 'lStart', tab: 'g3', label: '월식시작', text: '이번에는 보름달이에요. 달을 화살표 방향으로 끌어 보세요. 달은 어떻게 되나요?', ok: () => S.lMax > .05, hint: () => H(() => lPos(S.ul), () => lPos(S.ul + .7), '달을 화살표 방향으로 천천히 끌어요') },
  { id: 'lTotal', tab: 'g3', label: '개기월식', text: '달 전체가 가려지는 곳에 달을 놓아 보세요', ok: () => S.lTot, hint: () => look(() => wins()[0], '이 창에서 달이 모두 가려질 때까지 달을 조금씩 끌어요') },
  { id: 'oLunar', tab: 'g3', label: '월식순서', text: '월식 때 세 천체는 어떤 차례로 놓였나요? 카드를 끌어 빈칸에 차례로 놓아 보세요', ok: () => S.olOk, hint: oHint('ol') },
  { id: 'what', tab: 'g3', label: '가리는것', text: '월식 때 달을 가린 것은 무엇인가요?', ok: () => S.what === 1, hint: qHint },
  { id: 'lEnd', tab: 'g3', label: '월식끝', text: '달을 계속 끌어 보세요. 달은 어느 쪽부터 다시 드러나나요?', ok: () => S.lEnd, hint: () => H(() => lPos(S.ul), () => lPos(S.ul + .7), '달을 가던 방향으로 계속 끌어요') },
  { id: 'fHeight', tab: 'g4', label: '기울이기', text: '달이 지나는 길을 옆에서 본 모습이에요. 달을 위아래로 끌어, 일식도 월식도 일어나지 않게 해 보세요', ok: () => S.tOff, hint: () => H(() => tip(), () => tip(.8), '달을 위나 아래로 끌어 길을 기울여요') },
  { id: 'fSolar', tab: 'g4', label: '다시한줄', text: '이번에는 일식과 월식이 모두 일어날 수 있게 달을 놓아 보세요', ok: () => S.tOn, hint: () => look(() => wins()[0], '두 창에서 일식과 월식이 모두 일어날 때까지 달을 끌어요') },
  { id: 'tilt', tab: 'g4', label: '매달아님', text: '달은 매달 지구를 한 바퀴 돌아요. 그런데 왜 일식과 월식은 매달 일어나지 않을까요?', ok: () => S.tilt === 2, hint: qHint },
];
const GROUPS = [{ id: 'g1', tab: '1 해를 가린 달', name: '해를 가린 달' }, { id: 'g2', tab: '2 일식', name: '일식' }, { id: 'g3', tab: '3 월식', name: '월식' }, { id: 'g4', tab: '4 왜 가끔?', name: '가끔 일어나는 까닭' }];
shell = new StageShell({
  unit: '22-1-7-2-04', title: '일식과 월식 관측소', version: 2, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ 일식최대: `${Math.round(S.sMax * 100)}%`, 월식최대: `${Math.round(S.lMax * 100)}%`, 순서틀림: S.miss }), snapshot: () => ({ sc: { ...S, os: S.osOk ? S.os : ['', '', ''], ol: S.olOk ? S.ol : ['', '', ''] } }), restart: () => { kit.end_(true); S = fresh(); enter(); }, restore: (v) => { kit.end_(true); S = { ...fresh(), ...v.sc }; enter(); },
});
shell.onLock = () => kit.end_(true);
const now = () => (S.g === 'g2' ? cs(S.us) : S.g === 'g3' ? cl(S.ul) : 0), stateOf = () => { const c = now(), s = S.g === 'g2' ? 'Solar' : 'Lunar'; return c <= 0 ? 'none' : (c >= .999 ? 'total' : 'partial') + s; };
function push() {
  if (!shell.locked) window.SimBridge.setState({ mode: ['size', 'solar', 'lunar', 'tilt'][G.indexOf(S.g)], moonLooks: Math.round(ratio(S.m) * 100) / 100, coverPct: Math.round(now() * 1000) / 10, maxCoverPct: Math.round((S.g === 'g3' ? S.lMax : S.sMax) * 1000) / 10, eclipseState: stateOf(), firstCoveredSideSolar: S.sMax > .05 ? '오른쪽(서)' : '', firstCoveredSideLunar: S.lMax > .05 ? '왼쪽(동)' : '', orderSolar: S.osOk ? S.os.join('-') : '', orderLunar: S.olOk ? S.ol.join('-') : '', orderTried: S.n, moonHeight: Math.round(S.tl * 50) / 10, viewedSolar: S.sTot, viewedLunar: S.lTot, realScaleViewed: S.hid });
  shell.check();
}
const KEYS = { g1: ['m', 'hid', 'size'], g2: ['us', 'sMax', 'sTot', 'os', 'osOk', 'sEnd'], g3: ['ul', 'lMax', 'lTot', 'ol', 'olOk', 'what', 'lEnd'], g4: ['tl', 'tOff', 'tOn', 'tilt'] };
function go(g) { kit.end_(true); if (shell.groupDone(g)) { const f = fresh(); KEYS[g].forEach((k) => { S[k] = f[k]; }); } S.g = g; enter(); }
const val = () => ({ g1: S.m, g2: S.us, g3: S.ul, g4: S.tl })[S.g];
function enter() { yaw = 0; pit = PIT[S.g]; spoken = ''; W.setMode('night'); vis = val(); shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push(); }
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.size === 3) return say('g1', '달은 작지만 <b>가까이</b> 있어서 태양과 비슷한 크기로 보여요. 그래서 태양을 가릴 수 있어요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.sEnd) return say('g2', '<b>일식</b>은 달이 태양을 가리는 현상이에요. <b>오른쪽(서쪽)부터</b> 가려지고, 달의 그림자가 닿는 곳에서만 보여요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.lEnd) return say('g3', '<b>월식</b>은 달이 <b>지구의 그림자</b> 속으로 들어가 가려지는 현상이에요. <b>왼쪽(동쪽)부터</b> 가려져요', '다음', () => go('g4'));
  if (S.g === 'g4' && S.tilt === 2) return say('g4', '달은 대부분 태양과 지구를 잇는 선의 <b>위나 아래로 비껴</b> 지나가요. <b>일직선</b>이 될 때만 일식이나 월식이 일어나요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}

/* ───────── 그리기 ───────── */
W.onTick = (dt) => {
  const V = { tools: [], rings: [] }, d = kit.d; kit.begin(); if (d && shell.locked) kit.end_(true);
  vis += (val() - vis) * Math.min(1, dt * 14); if (Math.abs(vis - val()) < .002) vis = val();
  V.back = (c) => { if (S.g === 'g1') eyeView(c); else if (S.g === 'g2') solar(c); else if (S.g === 'g3') lunar(c); else side(c); }; panel(d); V.front = (c) => front(c, d); kit.end(); W.V = V;
};
/* 3D 천체와 그림자. 자리·크기는 위의 평평한 그림에서 가져옴 */
SP.amb.intensity = .3;
const bas = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o }), SUN3 = SP.sun(.1), EA = SP.earth(.1); EA.pin.visible = false; EA.ax.scale.y = .82; SUN3.children[1].scale.setScalar(.4);
const mU = { uS: { value: 0 }, uX: { value: 0 } }, moon3 = () => { const m = SP.ball(false); m.material = m.material.clone(); m.material.emissive.set(0x9FB0D8); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = .07;   // 지구 그림자(x축을 따라 뻗은 원뿔) 안에 든 부분만 붉고 어둡게
  m.material.onBeforeCompile = (e) => { Object.assign(e.uniforms, mU); e.vertexShader = e.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;'); e.fragmentShader = e.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uS, uX;').replace('#include <opaque_fragment>', 'if (uS > 0. && vWP.x < uX) { float q = smoothstep(uS * .97, uS * 1.01, length(vWP.yz)); outgoingLight = mix(vec3(.3, .075, .035) + outgoingLight * vec3(.35, .1, .06), outgoingLight, q); }\n#include <opaque_fragment>'); }; return m; }, MO = moon3(), MF = moon3();
/** 원뿔 겉면: a(반지름 ra, 진하기 oa) → b(rb, ob) */
const cone3 = (col, n = 64) => { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array((n + 1) * 8), 4)); for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(I); const m = SP.add(new THREE.Mesh(g, bas({ vertexColors: true }))), C = new THREE.Color(col), t = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), UP = new THREE.Vector3(.01, 1, .02).normalize(); m.frustumCulled = false;
  m.set = (a, ra, b, rb, oa, ob) => { t.copy(b).sub(a).normalize(); e1.crossVectors(t, UP).normalize(); e2.crossVectors(t, e1); const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i <= n; i++) { const A = i / n * TAU, u = Math.cos(A), v = Math.sin(A); [[a, ra, oa], [b, rb, ob]].forEach(([o, r, q], k) => { p.setXYZ(i * 2 + k, o.x + (e1.x * u + e2.x * v) * r, o.y + (e1.y * u + e2.y * v) * r, o.z + (e1.z * u + e2.z * v) * r); c.setXYZW(i * 2 + k, C.r, C.g, C.b, q); }); } p.needsUpdate = c.needsUpdate = true; m.visible = true; }; return m; };
const UMB = cone3(0x000006), PEN = cone3(0x01020C), SEE = cone3(0xFFD9A0); [PEN, UMB, SEE].forEach((e, i) => { e.renderOrder = 4 + i; });
/** 달 그림자가 지구에 닿은 자리(가운데가 진한 얼룩) */
const SPT = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(0,0,8,.95)'); q.addColorStop(.05, 'rgba(0,0,8,.9)'); q.addColorStop(.1, 'rgba(0,0,8,.62)'); q.addColorStop(.7, 'rgba(0,0,8,.3)'); q.addColorStop(1, 'rgba(0,0,8,0)'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); const t = new THREE.CanvasTexture(c), h = SP.add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, TAU, 0, .76), bas({ map: t, side: THREE.FrontSide }))); h.renderOrder = 3; return h; })();
const EYE = SP.add(new THREE.Group()), sph = (r, col, x, o = {}) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshStandardMaterial({ color: col, roughness: .25, emissive: col, emissiveIntensity: .25, ...o })); m.position.x = x; EYE.add(m); return m; }; sph(1, 0xffffff, 0); sph(.62, 0x2F6FC2, .5); sph(.34, 0x0B1020, .82, { emissiveIntensity: 0 });
const OBS = SP.add(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xE4432B }))), RING = SP.add(new THREE.Mesh(new THREE.TorusGeometry(1, .005, 8, 160), new THREE.MeshBasicMaterial({ color: 0x9CC7FF }))), ARC = SP.add(new THREE.Mesh(new THREE.TorusGeometry(1, .004, 8, 80, 1.3), bas({ color: 0xffffff, opacity: .5 }))); 
const DISC = SP.add(new THREE.Mesh(new THREE.CircleGeometry(1, 80), bas({ color: 0x9CC7FF, opacity: .1 }))), AXL = cone3(0xFFD9A0, 8); AXL.renderOrder = 2;
const RAY = SP.rays(0, 2.6);
function space(c) {
  const g = S.g, k = RV(), o = g === 'g1' ? one() : g === 'g2' ? sol() : lun(), u = U(), y0 = o.y, m = g === 'g1' ? { x: o.ex + o.ds * vis, y: y0 } : g === 'g2' ? fS(vis) : g === 'g3' ? fL(vis) : fT(vis), M = w3(m.x, m.y), rm = (g === 'g4' ? o.rm * .95 : o.rm) / k, sunV = w3(o.sx, y0), Rs = o.Rs / k, E = w3(g === 'g4' ? fT(0).ex : o.ex, y0), Re = g === 'g1' ? 0 : (g === 'g4' ? o.Re * .72 : o.Re) / k;
  cam(); [UMB, PEN, SEE, SPT, EYE, OBS, RING, ARC, DISC, AXL, MF].forEach((e) => { e.visible = false; }); SUN3.position.copy(sunV); SUN3.scale.setScalar(Rs / .1); SUN3.children[2].visible = false; EA.visible = g !== 'g1'; MO.position.copy(M); MO.scale.setScalar(rm); MO.rotation.y = g === 'g3' ? 0 : Math.PI; mU.uS.value = 0;
  if (EA.visible) { EA.position.copy(E); EA.scale.setScalar(Re / .1); SP.face(EA, g === 'g3' ? 180 : 0); }
  if (g === 'g1') { EYE.visible = true; EYE.position.copy(E); EYE.scale.setScalar(32 / k); const a = Math.asin(o.Rs / o.ds), t = o.ds * Math.cos(a) ** 2 / k, r1 = o.ds * Math.cos(a) * Math.sin(a) / k; SEE.set(new THREE.Vector3(E.x + 28 / k, 0, 0), 0, new THREE.Vector3(E.x + t, 0, 0), r1, .3, .2); }
  const back = M.clone().sub(sunV).normalize(), L = M.distanceTo(sunV);
  if (g === 'g2') { const len = (m.x - o.ex) / k; UMB.set(M, rm, M.clone().addScaledVector(back, len), Math.max(0, rm - len * (Rs - rm) / L), .8, .8); PEN.set(M, rm, M.clone().addScaledVector(back, len), rm + len * (Rs + rm) / L, .45, .14);
    const v = M.clone().sub(E), b = v.dot(back), q = b * b - v.lengthSq() + Re * Re; if (q > 0) { const H = v.addScaledVector(back, -b - Math.sqrt(q)); SPT.visible = true; SPT.position.copy(E); SPT.scale.setScalar(Re * 1.012); SPT.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), H.normalize()); }
    OBS.visible = ARC.visible = true; OBS.position.set(E.x + Re, 0, E.z); OBS.scale.setScalar(8 / k); ARC.position.copy(E); ARC.scale.setScalar(o.Ro / k); ARC.rotation.set(Math.PI / 2, .65, 0, 'YXZ'); }
  if (g === 'g3' || g === 'g4') { const len = (g === 'g3' ? o.Ro + 60 * u : fT(0).R * 1.2) / k, f = (x) => Re - x * (Rs - Re) / (sunV.x - E.x); UMB.set(E, Re, new THREE.Vector3(E.x - len, 0, 0), Math.max(0, f(len)), .5, .34); mU.uS.value = Math.max(0, f(E.x - (g === 'g3' ? M.x : fT(vis, -1).x / k - (lay().x + lay().w / 2) / k))); mU.uX.value = E.x; }
  if (g === 'g3') { ARC.visible = true; ARC.position.copy(E); ARC.scale.setScalar(o.Ro / k); ARC.rotation.set(Math.PI / 2, .65 + Math.PI, 0, 'YXZ'); }
  if (g === 'g4') { const b = fT(vis, -1), R = fT(0).R / k; MF.visible = true; MF.position.copy(w3(b.x, b.y)); MF.scale.setScalar(rm); RING.visible = DISC.visible = true; [RING, DISC].forEach((e) => { e.position.copy(E); e.scale.setScalar(R); e.rotation.set(Math.PI / 2, 0, vis * 24 * D, 'ZYX'); }); AXL.set(new THREE.Vector3(-1, 0, 0), .003, sunV, .003, .8, .8); }
  SP.draw(c, W.d, `${g}|${vis.toFixed(4)}|${W.W}|${W.H}|${W.top}`);
}
/** 원뿔의 옆선 두 개를 화면에 긋기 */
function sides(c, a, ra, b, rb, col) { const t = b.clone().sub(a).normalize(), n = SP.cam.position.clone().sub(a).cross(t).normalize(); c.strokeStyle = col; c.lineWidth = 1.5; [1, -1].forEach((s) => { const p = SP.P(a.clone().addScaledVector(n, s * ra)), q = SP.P(b.clone().addScaledVector(n, s * rb)); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }); }
const glow = (c, p, r) => { c.strokeStyle = TOOL; c.lineWidth = kit.held('moon') ? 9 : 7; c.beginPath(); c.arc(p.x, p.y, r * p.k + 9, 0, TAU); c.stroke(); };
function arrow(p, r, up) { const s = up ? -1 : 1; W.arrow(p.x + r * p.k + 28, p.y - s * 16, p.x + r * p.k + 28, p.y + s * 28, 7, '#fff'); }
const name = (t, p, dy, px = 18) => W.text(t, p.x, p.y + dy, px, '#fff'), sub = (t, x, y, col = '#C9D6F2') => W.text(t, x, y, 15, col, 'center', 600);
function eyeView(c) {
  const o = one(), m = mx1(vis), e = pt(o.ex, o.y); space(c); if (!S.hid) glow(c, m, o.rm); name('태양', pt(o.sx, o.y), 0); name('달', m, o.rm * m.k + 28, 17); name('눈', e, 52, 17);
}
function solar(c) {
  const o = sol(), m = sPos(vis), e = pt(o.ex, o.y); space(c); if (moonAt()) { glow(c, m, o.rm); if (S.sMax < .05 || S.osOk) arrow(m, o.rm, true); }
  name('태양', pt(o.sx, o.y), 0); name('지구', { x: e.x - 6, y: e.y }, o.Re * e.k * 1.22 + 18); name('달', m, -o.rm * m.k - 24); { const q = SP.P(OBS.position); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(q.x, q.y, 7, 0, TAU); c.stroke(); sub('보는 곳', q.x + 40, q.y - 16, '#fff'); } if (cs(vis) > 0) sub('달의 그림자', (m.x + e.x + o.Re) / 2, m.y + o.rm + 34);
}
function lunar(c) {
  const o = lun(), m = lPos(vis), e = pt(o.ex, o.y), k = RV(), len = o.Ro + 60 * U(); space(c); sides(c, w3(o.ex, o.y), o.Re / k, w3(o.ex - len, o.y), (o.Re - len * (o.Rs - o.Re) / (o.sx - o.ex)) / k, 'rgba(170,190,230,.6)');
  if (moonAt()) { glow(c, m, o.rm); if (S.lMax < .05 || S.olOk) arrow(m, o.rm, false); } name('태양', pt(o.sx, o.y), 0); name('지구', e, o.Re * e.k * 1.22 + 18); name('달', { x: m.x - 4, y: m.y }, -o.rm * m.k - 26); sub('지구의 그림자', (e.x + m.x) / 2, e.y + o.Re + 16);
}
function side(c) {   // 옆에서 본 모습
  const o = lun(), a = tip(vis), b = tip(vis, -1), f = fT(vis), e = pt(f.ex, o.y), Re = o.Re * .72, rm = o.rm * .95, k = RV(), len = f.R * 1.2; space(c); sides(c, w3(f.ex, o.y), Re / k, w3(f.ex - len, o.y), Math.max(0, Re - len * (o.Rs - Re) / (o.sx - f.ex)) / k, 'rgba(170,190,230,.6)');
  if (!S.tOn) { glow(c, a, rm); if (!S.tOff) { W.arrow(a.x, a.y - rm - 22, a.x, a.y - rm - 66, 7, '#fff'); W.arrow(a.x, a.y + rm + 22, a.x, a.y + rm + 66, 7, '#fff'); } }
  name('태양', pt(o.sx, o.y), 0); name('지구', e, Re * 1.3 + 18, 17); const up = vis > .1; W.text('삭', a.x + (S.tOff ? 0 : 38), a.y + (S.tOff ? (up ? -1 : 1) * (rm + 26) : 24), 17, '#fff'); W.text('보름달(망)', b.x, b.y + (up ? 1 : -1) * (rm + 20), 17, '#fff'); sub('달이 지나는 길', e.x, e.y - Re - 42, '#9CC7FF');
}
/* 하늘 창 */
function disc(c, v, sky) { c.fillStyle = sky; c.beginPath(); c.arc(v.x, v.y, v.r, 0, TAU); c.fill(); }
const rim = (c, v) => { c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(v.x, v.y, v.r, 0, TAU); c.stroke(); }, mix = (a, b, t) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join()})`;
function sunWin(c, v, dx, dy, k) {   // 태양 반지름 1 = R. dx·dy: 달의 자리(태양 반지름 단위), k: 달 크기 비
  const R = v.r * .42, t = over(k, Math.hypot(dx, dy)), full = t >= .999, col = [mix([111, 178, 224], [10, 18, 44], full ? 1 : t ** 4 * .75)][0]; c.save(); disc(c, v, col); c.beginPath(); c.arc(v.x, v.y, v.r, 0, TAU); c.clip();
  const g = c.createRadialGradient(v.x, v.y, R * .8, v.x, v.y, R * 2.1); g.addColorStop(0, full ? 'rgba(255,255,255,.95)' : 'rgba(255,236,190,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(v.x, v.y, R * 2.1, 0, TAU); c.fill(); c.fillStyle = '#FFB057'; c.beginPath(); c.arc(v.x, v.y, R, 0, TAU); c.fill();
  if (full) { c.fillStyle = '#141B30'; c.beginPath(); c.arc(v.x + dx * R, v.y + dy * R, R * k, 0, TAU); c.fill(); } c.save(); c.beginPath(); c.arc(v.x, v.y, R, 0, TAU); c.clip(); c.fillStyle = '#141B30'; c.beginPath(); c.arc(v.x + dx * R, v.y + dy * R, R * k, 0, TAU); c.fill(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.setLineDash([4, 5]); c.beginPath(); c.arc(v.x + dx * R, v.y + dy * R, R * k, 0, TAU); c.stroke(); c.restore(); rim(c, v);
}
function moonWin(c, v, dx, dy, rho) {   // 달 반지름 1 = R. dx·dy: 지구 그림자의 자리
  const R = v.r * .4, t = over(rho, Math.hypot(dx, dy)); c.save(); disc(c, v, '#0B1430'); c.beginPath(); c.arc(v.x, v.y, v.r, 0, TAU); c.clip(); W.moon(v.x, v.y, R, 180); c.save(); c.beginPath(); c.arc(v.x, v.y, R + .5, 0, TAU); c.clip(); c.fillStyle = t >= .999 ? 'rgba(110,42,26,.82)' : 'rgba(34,14,16,.9)'; c.beginPath(); c.arc(v.x + dx * R, v.y + dy * R, R * rho, 0, TAU); c.fill(); c.restore(); c.strokeStyle = 'rgba(170,190,230,.5)'; c.lineWidth = 1.5; c.setLineDash([5, 6]); c.beginPath(); c.arc(v.x + dx * R, v.y + dy * R, R * rho, 0, TAU); c.stroke(); c.restore(); rim(c, v);
}
function panel(d) {
  const v = wins(), w = v[0], ty = w.y - w.r - 46, by = w.y + w.r + 12, k = quiz();
  if (S.g === 'g1' && !k) { kit.label('w', w.x, ty, 'name', '눈에 보이는 모습'); kit.label('n', w.x, by, 'pill', S.hid ? '태양이 완전히 가려졌어요!' : '달이 가까울수록 크게 보여요'); }
  if (S.g === 'g2') { kit.label('w', w.x, ty, 'name', '보는 곳에서 본 태양(남쪽 하늘)'); const t = cs(vis); kit.label('n', w.x, by, 'pill', t <= 0 ? '태양이 다 보여요' : t >= .999 ? '개기 일식: 태양 전체가 가려짐' : vis < 0 ? '부분 일식: 오른쪽(서)부터 가려져요' : '부분 일식: 오른쪽(서)부터 드러나요'); }
  if (S.g === 'g3' && !k) { kit.label('w', w.x, ty, 'name', '남쪽 하늘의 달'); const t = cl(vis); kit.label('n', w.x, by, 'pill', t <= 0 ? '둥근 보름달이 보여요' : t >= .999 ? '개기 월식: 달 전체가 가려짐' : vis < 0 ? '부분 월식: 왼쪽(동)부터 가려져요' : '부분 월식: 왼쪽(동)부터 드러나요'); }
  if (S.g === 'g4' && !k) { kit.label('w', w.x, ty, 'name', '삭일 때 태양'); kit.label('w2', v[1].x, ty, 'name', '보름일 때 달'); kit.label('n', w.x, by, 'name', over(1.06, vis * 6) > 0 ? '<b>일식</b>이 일어나요' : '일식이 없어요'); kit.label('n2', v[1].x, by, 'name', over(2.4, vis * 9) > 0 ? '<b>월식</b>이 일어나요' : '월식이 없어요'); }
  if (k) kit.label('q', ans().x, ans().y - 74, 'name', QZ[k].t);
  if (S.g === 'g4' && S.tilt === 2) kit.label('day', ans().x, ans().y + 60, 'name', '우리나라에서 볼 날: 월식 <b>2032년 4월 25일</b> 밤, 일식 <b>2035년 9월 2일</b>');
  kit.note('빈 곳을 끌면 돌려 볼 수 있어요. ' + (S.g === 'g1' || S.g === 'g2' ? '태양은 일식 때에도 맨눈으로 보면 안 돼요. 크기와 거리는 실제와 달라요.' : S.g === 'g4' ? '실제 달의 길은 늘 약 5° 기울어져 있어요. 삭이나 보름의 달이 태양과 지구를 잇는 선 위에 올 때만, 한 해에 몇 번 일식이나 월식이 일어나요.' : '크기와 거리는 실제와 달라요.'));
}
const dash = (c, a, hot) => { c.fillStyle = hot ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.3)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.roundRect(a.x - a.w / 2, a.y - a.h / 2, a.w, a.h, a.h / 2); c.fill(); c.stroke(); c.setLineDash([]); };
function front(c, d) {
  const v = wins(), k = quiz(), h = (n) => d && d.n === n; if (S.g === 'g1' && !k) sunWin(c, v[0], 0, 0, ratio(vis)); if (S.g === 'g2') sunWin(c, v[0], -vis * 2.06, 0, 1.06); if (S.g === 'g3' && !k) moonWin(c, v[0], vis * (lun().rho + 1), 0, lun().rho); if ((S.g === 'g2' || S.g === 'g3') && !k) { const f = W.tall ? 34 : 36; W.text('동', v[0].x - v[0].r - f, v[0].y, 17, '#DCE6FA'); W.text('서', v[0].x + v[0].r + f, v[0].y, 17, '#DCE6FA'); } if (S.g === 'g4' && !k) { sunWin(c, v[0], 0, -vis * 6, 1.06); moonWin(c, v[1], 0, -vis * 9, 2.4); }
  if (k) { const a = ans(), z = QZ[k]; if (S[k] === z.ok) W.tag(a, z.a[z.ok - 1], false, MAIN); else { dash(c, a, d && d.n[0] === 'q' && on(d, a)); z.a.forEach((t, i) => { if (!h('q' + i)) W.tag(opt(i), t); }); if (d && d.n[0] === 'q') W.tag({ ...opt(0), x: d.x, y: d.y }, z.a[+d.n[1]], true); } }
  const o = ordering(); if (o) { [0, 1, 2].forEach((i) => { const s = oSlot(i); if (S[o][i]) W.tag(s, S[o][i], false, MAIN); else dash(c, s, d && d.n[0] === 'o' && on(d, s)); }); if (ordering()) { BODY.forEach((b, i) => { if (!S[o].includes(b) && !h('o' + i)) W.tag(oCard(i), b); }); if (d && d.n[0] === 'o') W.tag({ ...oCard(0), x: d.x, y: d.y }, BODY[+d.n[1]], true); } }
}

/* ───────── 끌기 ───────── */
const on = (d, a) => Math.abs(d.x - a.x) < a.w / 2 + 10 && Math.abs(d.y - a.y) < a.h * .8;
const moonAt = () => (S.g === 'g1' ? !S.hid && mx1() : S.g === 'g2' ? (!S.sTot || (S.osOk && !S.sEnd)) && sPos(S.us) : S.g === 'g3' ? (!S.lTot || (S.what === 1 && !S.lEnd)) && lPos(S.ul) : !S.tOn && tip());
function pick(x, y) { const p = pickT(x, y), q = lay(); return p || (x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h ? { n: 'view', x, y, yaw, pit } : null); }
function pickT(x, y) {
  const bx = (n, o) => (Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.h / 2 + 5 ? { n, x: o.x, y: o.y } : null); if (asking()) for (const i of [0, 1, 2]) { const r = bx('q' + i, opt(i)); if (r) return r; } const o = ordering(); if (o) for (const i of [0, 1, 2]) { if (S[o].includes(BODY[i])) continue; const r = bx('o' + i, oCard(i)); if (r) return r; }
  const m = moonAt(); return m && Math.hypot(x - m.x, y - m.y) < 46 ? { n: 'moon', x: m.x, y: m.y } : null;
}
function move(d) {
  if (d.n === 'view') { yaw = clamp(d.yaw - (d.px - d.x0) * .15, -24, 24); pit = clamp(d.pit + (d.py - d.y0) * .2, S.g === 'g4' ? 3 : 14, S.g === 'g4' ? 25 : 85); return; } if (d.n !== 'moon') return; const f = flat(d.x, d.y); if (!f) return;
  if (S.g === 'g1') { const o = one(); set(clamp((f.x - o.ex) / o.ds, .14, .8)); } else if (S.g === 'g2') { const o = sol(); set(Math.atan((o.y - f.y) / (o.Ro - o.Re)) / (o.as + o.am)); } else if (S.g === 'g3') { const o = lun(); set((f.y - o.y) / (o.sh + o.rm)); } else { const o = fT(); set((lun().y - f.y) / (o.R * Math.sin(24 * D))); }
}
function set(u) {   // 끄는 동안. 한가운데 가까이에서는 딱 맞음
  if (S.g === 'g1') { S.m = u; return; } if (S.g === 'g4') { S.tl = clamp(Math.abs(u) < NEAR * 1.5 ? 0 : u, -1, 1); return; }
  u = clamp(Math.abs(u) < (S.g === 'g2' ? .15 : NEAR) ? 0 : u, -END, END); if (S.g === 'g2') { S.us = u; const c = cs(u), first = S.sMax <= .05 && c > .05; S.sMax = Math.max(S.sMax, c); if (first) { sound.tock(); push(); } } else { S.ul = u; const c = cl(u), first = S.lMax <= .05 && c > .05; S.lMax = Math.max(S.lMax, c); if (first) { sound.tock(); push(); } }
}
function drop(d, cancel) {
  const n = d.n; if (n === 'view') { if (!(Math.hypot(d.px - d.x0, d.py - d.y0) >= 6)) { yaw = 0; pit = PIT[S.g]; } return; } if (n === 'moon') { settle(); return void push(); } if (cancel) return void sound.softLow(); const j = +n[1]; if (n[0] === 'q') { if (on(d, ans()) || d.px === undefined || Math.hypot(d.px - d.x0, d.py - d.y0) < 6) answer(j); else sound.softLow(); return; } const i = [0, 1, 2].findIndex((s) => on(d, oSlot(s))); if (i < 0 && Math.hypot(d.px - d.x0, d.py - d.y0) < 6) { const e = S[ordering()].findIndex((x) => !x); return void order(e, j); } if (i < 0) sound.softLow(); else order(i, j);
}
function settle() {
  if (S.g === 'g2' && S.osOk && !S.sEnd && S.us >= 1) { S.sEnd = true; sound.chime(); talk(); } if (S.g === 'g3' && S.what === 1 && !S.lEnd && S.ul >= 1) { S.lEnd = true; sound.chime(); talk(); }
  if (S.g === 'g1' && !S.hid && ratio() >= 1) { S.m = .22 / 1.04; S.hid = true; hidT.t = W.t; sound.chime(); } if (S.g === 'g2' && !S.sTot && cs(S.us) >= .999) { S.us = 0; S.sTot = true; shell.clearBubbles(); sound.chime(); } if (S.g === 'g3' && !S.lTot && cl(S.ul) >= .999) { S.ul = 0; S.lTot = true; shell.clearBubbles(); sound.chime(); }
  if (S.g === 'g4') { if (!S.tOff) { if (over(1.06, S.tl * 6) <= 0 && over(2.4, S.tl * 9) <= 0) { S.tOff = true; sound.chime(); } } else if (!S.tOn && over(1.06, S.tl * 6) > 0 && over(2.4, S.tl * 9) > 0) { S.tl = 0; S.tOn = true; sound.chime(); } }
}
function answer(i) { const k = asking(); if (!k) return; const z = QZ[k]; S[k] = i + 1; S.n++; if (i + 1 === z.ok) { if (k === 'tilt') S.tl = .7; shell.clearBubbles(); sound.chime(); talk(); } else { sound.off(); shell.bubble(ans().x, ans().y + 6, z.no, 2400); } push(); }
function order(i, j) {
  const k = ordering(); if (!k) return; const L = [...S[k]]; if (L[i]) return void sound.softLow(); L[i] = BODY[j]; S[k] = L; sound.tock(); if (L.some((x) => !x)) return void push(); S.n++; const mid = k === 'os' ? '달' : '지구';
  if (L[1] === mid) { S[k + 'Ok'] = true; shell.clearBubbles(); sound.chime(); talk(); } else { S.miss++; S[k] = ['', '', '']; sound.off(); shell.bubble(oSlot(1).x, oSlot(1).y - 40, '그림에서 가운데에 있는 천체를 찾아보세요', 2400); } push();
}
function key() {
  const k = asking(), o = ordering(); if (k) return answer(S.n % 3); if (o) { const e = S[o].findIndex((x) => !x), L = [0, 1, 2].filter((i) => !S[o].includes(BODY[i])); return order(e, L[(S.n + e) % L.length]); } if (!moonAt()) return;
  if (S.g === 'g1') S.m = Math.max(.2, S.m - .15); else if (S.g === 'g4') S.tl = S.tOff ? 0 : .7; else { const u = S.g === 'g2' ? S.us : S.ul, z = S.g === 'g2' ? S.sTot : S.lTot; set(z ? u + 1.1 : Math.min(0, u + .8)); } sound.ding(); settle(); push();
}
W.onSize = () => { if (kit.d) kit.end_(true); };

try { const d = shell.load(); if (d && d.sc && G.includes(d.sc.g)) S = { ...fresh(), ...d.sc }; } catch (e) { console.warn('저장된 기록 복원 실패', e); S = fresh(); }
enter(); shell.start();
window.__sim = { S: () => S, W, SP, view: () => [yaw, pit], BODY, pos: { lay, mx1, sPos, lPos, tip, ans, opt, oSlot, oCard, wins, lun, sol } };   // 자동 점검용
