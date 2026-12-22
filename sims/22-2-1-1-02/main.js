// 밀도 — ① 질량과 부피로 밀도 찾기 ② 액체 속에서 뜨고 가라앉기 ③ 달걀과 소금물 ④ 기체의 밀도(풍선·가스 경보기) (A안)
import { StageShell, sound } from '../../lib/stage-shell.js';
import { StageKit } from '../../lib/stage-kit.js';
import { clamp } from '../../lib/utils.js';
import { World, ART, svg, INK, SUB, TOOL, MAIN } from '../../lib/heat-world.js';

const TAU = Math.PI * 2, G = ['g1', 'g2', 'g3', 'g4'], cv = document.getElementById('scene'), W = new World(cv);
const bottle = (col, cap) => svg(60, 90, `<path d="M22 8h16v14q12 8 12 22v36q0 6-6 6H16q-6 0-6-6V44q0-14 12-22z" fill="#fff" stroke="#54655D" stroke-width="3"/><path d="M12 42h36v38q0 4-4 4H16q-4 0-4-4z" fill="${col}"/><path d="M21 4h18v10H21z" fill="${cap}"/>`);
const tankArt = (col) => svg(60, 90, `<path d="M12 34q0-14 18-14t18 14v48q0 4-4 4H16q-4 0-4-4z" fill="${col}" stroke="#54655D" stroke-width="3"/><path d="M25 8h10v12H25z" fill="#54655D"/><path d="M18 8h24" stroke="#54655D" stroke-width="5" stroke-linecap="round"/><path d="M19 38v36" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`);
Object.assign(ART, {
  gly: bottle('#BFD9C4', '#54655D'), wat: bottle('#8FC7DB', '#1C6AA3'), oil: bottle('#EFC95B', '#A9741A'), he: tankArt('#D98CA8'), co2: tankArt('#7FA0B8'),
  wood: svg(80, 56, '<path d="M6 18l14-10h54v30L62 50H6z" fill="#B9793C"/><path d="M6 18h56v32H6z" fill="#D29A5C"/><path d="M12 27q22-6 44 1M12 39q20 6 44-2" fill="none" stroke="#A56A30" stroke-width="3" stroke-linecap="round"/>'),
  pla: svg(80, 56, '<path d="M10 18h60v32H10z" fill="#D8483B"/><path d="M17 8h12v10H17zM34 8h12v10H34zM51 8h12v10H51z" fill="#B93A2F"/><path d="M16 25h48" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>'),
  rub: svg(80, 56, '<path d="M20 8h52L60 48H8z" fill="#5A6A9A"/><path d="M20 8h24L32 48H8z" fill="#fff"/><path d="M20 8h52L60 48H8z" fill="none" stroke="#3E4B75" stroke-width="3" stroke-linejoin="round"/>'),
  stone: svg(80, 56, '<path d="M8 38Q6 22 24 14T58 10q16 8 15 24-2 15-22 16H24Q10 50 8 38z" fill="#8D8D86"/><path d="M22 22q12-8 26-6" fill="none" stroke="#C2C2BA" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="34" r="3" fill="#6E6E68"/><circle cx="34" cy="38" r="2.5" fill="#6E6E68"/>'),
  salt: svg(76, 60, '<path d="M30 30L70 8" stroke="#54655D" stroke-width="7" stroke-linecap="round"/><ellipse cx="22" cy="36" rx="18" ry="12" fill="#9AA8A1" stroke="#54655D" stroke-width="3"/><path d="M7 33q6-16 15-16t15 16q-15 8-30 0z" fill="#fff" stroke="#C9D3CE" stroke-width="2"/>'),
  egg: svg(80, 60, '<ellipse cx="40" cy="30" rx="36" ry="27" fill="#E9BE93" stroke="#B98A5D" stroke-width="2.5"/><ellipse cx="28" cy="20" rx="11" ry="6" fill="#fff" opacity=".5"/>'),
  bell: svg(60, 60, '<rect x="8" y="12" width="44" height="36" rx="9" fill="#fff" stroke="#54655D" stroke-width="3.5"/><circle cx="22" cy="30" r="7" fill="#C2412D"/><path d="M36 22h9M36 30h9M36 38h9" stroke="#54655D" stroke-width="3.5" stroke-linecap="round"/>'),
  ask: svg(60, 60, '<path d="M20 22q0-12 11-12t11 11q0 7-7 10-5 2-5 8" fill="none" stroke="#1F6F5C" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="50" r="4.6" fill="#1F6F5C"/>'),
  pen: svg(60, 60, '<path d="M12 48l4-14L40 10l10 10-24 24z" fill="#1F6F5C"/><path d="M12 48l4-14 10 10z" fill="#F0D3B0"/><path d="M12 48l2-6 4 4z" fill="#20312A"/>'),
});
/* 20 ℃ 밀도 g/cm³ */
const RHO = { al: 2.7, fe: 7.87 }, NAME = { al: '알루미늄', fe: '철' }, COL = { al: ['#C9D3D9', '#E4EAED', '#A2AFB7', '#1C6AA3'], fe: ['#868F93', '#A6AEB1', '#626B70', '#A8421F'], x: ['#5C7FB0', '#87A3CB', '#43618C', '#6A3FA0'] };
const CUBE = [['al', 3], ['al', 2], ['fe', 3], ['fe', 2]], vol = (i) => (i === 4 ? 12 : CUBE[i][1] ** 3), mass = (i) => (i === 4 ? 12 * RHO.al : vol(i) * RHO[CUBE[i][0]]);
const LIQ = [['gly', '글리세린', 1.26, '#C6DCCB'], ['wat', '물', 1, '#A5D2E4'], ['oil', '식용유', .92, '#F0CF6C']];      // 아래층부터
const OBJ = [['stone', '돌', 2.6], ['wood', '나무', .6], ['rub', '고무', 1.15], ['pla', '플라스틱', .95]], CARD = [1.15, 2.6, .95, .6];
const EGG = 1.07, brine = () => { const w = S.salt / (S.wat + S.salt); return .998 + .71 * w; };
const GAS = { he: ['헬륨', .2], co2: ['이산화 탄소', 1.8] }, ROOM = [['LNG', .7, 'hi'], ['LPG', 1.8, 'lo']];   // 1 L의 질량 g
const MIXQ = ['달걀의 질량이 달라져서', '소금과 물이 섞인 비율이 달라져서', '물의 온도가 달라져서'], MIXA = 1;

const fresh = () => ({ g: 'g1', wt: [0, 0, 0, 0], pan: -1, al: false, fe: false, x: false, same: false, lq: 0, ob: [0, 0, 0, 0], dn: [0, 0, 0, 0], salt: 0, wat: 400, flo: false, snk: false, mix: -1, bal: '', up: false, rm: ['', ''] });
let S = fresh(), spoken = '', oy = [0, 0, 0, 0], ey = 1, by = 0, leak = [0, 0], dust = [];
const all4 = () => S.wt.every(Boolean), wrong = () => sound.softLow();

/* ───────── 자리 ───────── */
const U = () => 33 * W.k, tall = () => W.tall;
const gbox = () => (tall() ? { x: 34, y: W.ty + 196 * W.k, w: W.W - 68, h: W.H - W.ty - 196 * W.k - 30 } : { x: W.W * .5, y: W.top + 14, w: W.W * .5 - 34, h: W.H - W.top - 50 });
const scale = () => ({ x: W.W * (tall() ? .5 : .25), y: W.ty - 62 * W.k });
const home = (i) => { const k = W.k, m = i === 4; return { x: W.W * (tall() ? (m ? .3 : [.15, .4, .62, .86][i]) : m ? .15 : [.075, .195, .3, .42][i]), y: (tall() ? W.ty + 152 * k : W.H - 42 * k) }; };
const big = (i) => (i === 4 ? [2, 3, 2] : Array(3).fill(CUBE[i][1])), mid = (i, p) => ({ x: p.x, y: p.y - big(i)[1] * U() / 2 });
const X_ = () => W.graphXY(gr()), pt = (v, m) => { const q = X_(); return { x: q.X(v), y: q.Y(m) }; };
const gr = () => ({ ...gbox(), tMax: 30, lo: 0, hi: 240, xStep: 5, yStep: 40, xName: '부피(cm³)', yName: '질량(g)', series: [] });
const askHome = () => { const h = home(4); return { x: W.W * (tall() ? .66 : .33), y: h.y - 44 * W.k }; }, ringAt = (m) => pt(m === 'al' ? 21 : 24, (m === 'al' ? 21 : 24) * RHO[m]);
const cyl = () => { const k = W.k, y0 = W.top + 34 * k, y1 = W.ty + 14 * k; return { x: W.W * (tall() ? .36 : .29), w: 250 * k, y0, y1, h: (y1 - y0 - 56 * k) / 3 }; };
const tray = (i, n) => { const k = W.k, gap = (tall() ? (n === 3 ? 208 : 172) : 188) * k; return tall() ? { x: W.W / 2 + (i - (n - 1) / 2) * gap, y: W.ty + (W.H - W.ty) * .42 } : { x: W.W * .75 + (n === 4 ? (i % 2 - .5) * 200 * k : (i - (n - 1) / 2) * gap), y: W.top + (n === 4 ? 110 + Math.floor(i / 2) * 170 : 190) * k }; };
const cardAt = (i) => ({ ...tray(i, 4), w: 148 * W.k, h: 56 * W.k }), slotX = (i) => { const c = cyl(); return c.x + (i - 1.5) * c.w * .235; };
const OH = () => 44 * W.k, surf = () => { const c = cyl(); return c.y1 - c.h * S.lq; };
/** 떠 있는 높이: 밀어낸 액체의 무게가 물체의 무게와 같아지는 자리(물체 윗면 y) */
const rest = (i) => { const c = cyl(), h = OH(), r = OBJ[i][2], push_ = (y) => { let s = 0; LIQ.slice(0, S.lq).forEach((L, n) => { const b = c.y1 - n * c.h, a = b - c.h; s += L[2] * Math.max(0, Math.min(y + h, b) - Math.max(y, a)); }); return s; }; let lo = surf() - h, hi = c.y1 - h; if (push_(hi) < r * h) return hi; for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (push_(m) < r * h) lo = m; else hi = m; } return hi; };
const objAt = (i) => ({ x: slotX(i), y: oy[i] + OH() / 2 });
const bk = () => { const k = W.k, h = 300 * k; return { x: W.W * (tall() ? .5 : .33), w: 350 * k, y: W.ty + 20 * k, h, lv: h * (.52 + (S.wat - 400) / 100 * .1) }; };
const kitS = (i) => (tall() ? { x: W.W * [.33, .67][i], y: W.ty + (W.H - W.ty) * .42 } : { x: W.W * .72 + (i - .5) * 190 * W.k, y: W.top + 210 * W.k });
const qBox = (i) => { const k = W.k, w = Math.min(430, W.W * .44), h = 52; return tall() ? { x: W.W / 2, y: W.ty + 196 * k + i * 62, w: 430, h } : { x: W.W * .75, y: W.top + 200 * k + i * 68, w, h }; }, qSlot = () => { const q = qBox(0); return { ...q, y: q.y - 80 }; };
const bal = () => { const a = W.top + 105 * W.k, b = W.ty - 78 * W.k; return { x: W.W * (tall() ? .5 : .36), y: a + (b - a) * (.5 + by * .5) }; };
const room = (i) => { const w = W.W * (tall() ? .455 : .4), m = tall() ? .25 : .27; return { x: W.W * (i ? 1 - m : m) - w / 2, y: W.top + 30 * W.k, w, h: W.ty + 36 * W.k - W.top - 30 * W.k }; };
const spotR = (i, p) => { const r = room(i); return { x: r.x + r.w * .8, y: p === 'hi' ? r.y + 48 * W.k : r.y + r.h - 48 * W.k, r: 34 * W.k }; }, bellHome = () => ({ x: W.W * (tall() ? .5 : .58), y: W.H - (tall() ? 120 : 66) * W.k });
const part = () => (S.up ? 'room' : 'bal'), ri = () => (S.rm[0] !== 'hi' ? 0 : S.rm[1] !== 'lo' ? 1 : -1);

/* ───────── 미션 ───────── */
const kit = new StageKit({ canvas: cv, world: W, shell: () => shell, pick, move, drop, key });
const H = (...a) => kit.hint(...a), look = (at, text) => ({ target: '#scene', point: kit.at(at), action: 'look', text });
const nextCube = () => Math.max(0, S.wt.indexOf(0)), pan = (i) => () => { const s = scale(); return { x: s.x, y: s.y - big(i)[1] * U() / 2 }; }, nextLine = () => (S.fe ? 'al' : 'fe');
const inCyl = () => ({ x: cyl().x, y: cyl().y0 + 40 * W.k });
const MISSIONS = [
  { id: 'weigh', tab: 'g1', label: '질량재기', text: '네 조각을 하나씩 저울에 올려 질량을 재 보세요', ok: all4, hint: () => H(() => mid(nextCube(), home(nextCube())), pan(nextCube()), '조각을 끌어 저울 위에 놓아요') },
  { id: 'line', tab: 'g1', label: '직선긋기', text: '연필을 0에서 끌어, 같은 물질의 두 점을 지나는 직선을 하나씩 그어 보세요', ok: () => S.al && S.fe, hint: () => H(() => pt(0, 0), () => pt(28.5, 28.5 * RHO[nextLine()]), '0에서 시작해 색이 같은 두 점을 지나게 끌어요') },
  { id: 'mystery', tab: 'g1', label: '수수께끼', text: '페인트를 칠한 조각은 어떤 물질일까요? 질량을 재고 물음표를 알맞은 직선에 놓아 보세요', ok: () => S.same, hint: () => (!S.x ? H(() => mid(4, home(4)), pan(4), '먼저 조각을 저울에 올려요') : look(() => pt(12, mass(4)), '새 점이 어느 직선 위에 있는지 살펴봐요')) },
  { id: 'layers', tab: 'g2', label: '액체쌓기', text: '밀도가 큰 액체부터 차례로 부어 층을 쌓아 보세요', ok: () => S.lq === 3, hint: () => look(inCyl, '병마다 적힌 밀도를 견주어 보고, 가장 큰 것부터 이 통으로 끌어요') },
  { id: 'drop', tab: 'g2', label: '넣어보기', text: '네 물체를 액체에 넣고 어디에 머무는지 관찰해 보세요', ok: () => S.ob.every(Boolean), hint: () => { const i = Math.max(0, S.ob.indexOf(0)); return H(() => tray(i, 4), inCyl, '물체를 끌어 통에 넣어요'); } },
  { id: 'dens', tab: 'g2', label: '밀도찾기', text: '물체가 머문 자리를 보고, 밀도 카드를 알맞은 물체에 놓아 보세요', ok: () => S.dn.every(Boolean), hint: () => look(() => objAt(1), '물체 둘레에 있는 액체의 밀도와 견주어 봐요') },
  { id: 'salt', tab: 'g3', label: '달걀띄우기', text: '물에 가라앉은 달걀을 띄워 보세요. 소금을 한 숟가락씩 녹여요', ok: () => S.flo, hint: () => H(() => kitS(0), () => ({ x: bk().x, y: bk().y - bk().h }), '소금 숟가락을 비커 위로 끌어요. 여러 번 넣어요') },
  { id: 'sink', tab: 'g3', label: '다시가라앉히기', text: '이번에는 떠 있는 달걀을 다시 가라앉혀 보세요. 무엇을 더 넣을까요?', ok: () => S.snk, hint: () => look(() => ({ x: bk().x, y: bk().y - bk().h - 40 * W.k }), '소금물의 밀도를 작게 하려면 무엇을 더 넣어야 할까요?') },
  { id: 'mixq', tab: 'g3', label: '까닭', text: '소금물의 밀도가 달라진 까닭은 무엇일까요?', ok: () => S.mix === MIXA, hint: () => look(qSlot, '소금을 넣을 때와 물을 넣을 때 무엇이 달라졌는지 떠올리고, 카드를 이 빈칸에 놓아요') },
  { id: 'balloon', tab: 'g4', label: '풍선띄우기', text: '풍선을 띄우려면 어떤 기체를 넣어야 할까요? 기체 통을 풍선으로 끌어 보세요', ok: () => S.up, hint: () => look(bal, '같은 부피의 공기와 질량을 견주어 보고 통을 골라요') },
  { id: 'lng', tab: 'g4', label: 'LNG경보기', text: 'LNG가 새면 어디에 모일까요? 가스 경보기를 달 곳에 놓아 보세요', ok: () => S.rm[0] === 'hi', hint: () => look(() => ({ x: spotR(0, 'hi').x, y: (spotR(0, 'hi').y + spotR(0, 'lo').y) / 2 }), '공기와 LNG의 밀도를 견주어 보고, 위와 아래 가운데 골라요') },
  { id: 'lpg', tab: 'g4', label: 'LPG경보기', text: '이번에는 LPG예요. 가스 경보기를 달 곳에 놓아 보세요', ok: () => S.rm[1] === 'lo', hint: () => look(() => ({ x: spotR(1, 'hi').x, y: (spotR(1, 'hi').y + spotR(1, 'lo').y) / 2 }), '공기와 LPG의 밀도를 견주어 보고, 위와 아래 가운데 골라요') },
];
const GROUPS = [{ id: 'g1', tab: '1 질량과 부피', name: '질량과 부피' }, { id: 'g2', tab: '2 뜨고 가라앉기', name: '뜨고 가라앉기' }, { id: 'g3', tab: '3 달걀 띄우기', name: '달걀 띄우기' }, { id: 'g4', tab: '4 기체의 밀도', name: '기체의 밀도' }];
const shell = new StageShell({
  unit: '22-2-1-1-02', title: '밀도', version: 1, groups: GROUPS, missions: MISSIONS,
  current: () => S.g, open: (g) => { const i = G.indexOf(g); return i === 0 || shell.groupDone(G[i - 1]) || MISSIONS.some((m) => m.tab === g && shell.done(m.id)); }, go,
  extra: () => ({ salt: S.salt ? S.salt + ' g' : '', brine: S.salt ? brine().toFixed(2) : '' }),
  snapshot: () => ({ sc: { ...S } }), restart: () => { kit.end_(true); S = fresh(); enter(); },
});
shell.onLock = () => kit.end_(true);

/* ───────── 장면 ───────── */
function push() {
  if (!shell.locked) window.SimBridge.setState({ stage: G.indexOf(S.g) + 1, weighed: S.wt.filter(Boolean).length, lines: (S.al ? 1 : 0) + (S.fe ? 1 : 0), mystery: S.same, layers: S.lq, dropped: S.ob.filter(Boolean).length, densityMatched: S.dn.filter(Boolean).length, saltGram: S.salt, waterGram: S.wat, brineDensity: +brine().toFixed(3), eggFloats: brine() > EGG, balloonGas: S.bal, alarms: S.rm.slice() });
  shell.check();
}
const KEYS = { g1: ['wt', 'pan', 'al', 'fe', 'x', 'same'], g2: ['lq', 'ob', 'dn'], g3: ['salt', 'wat', 'flo', 'snk', 'mix'], g4: ['bal', 'up', 'rm'] };
function go(g) { kit.end_(true); const f = fresh(); if (shell.groupDone(g)) KEYS[g].forEach((k) => { S[k] = f[k]; }); S.g = g; enter(); }
function enter() {
  const dk = { g1: .42, g2: .68, g3: .54, g4: .72 }[S.g], dw = S.g === 'g1' ? .69 : .78; if (W.deskTall !== dk || W.deskWide !== dw) { W.deskTall = dk; W.deskWide = dw; W.size(); }
  spoken = ''; dust = []; leak = [S.rm[0] ? 1 : 0, S.rm[1] ? 1 : 0]; by = S.bal ? (S.bal === 'he' ? -1 : 1) : 0; ey = brine() > EGG ? 0 : 1; OBJ.forEach((_, i) => { oy[i] = S.ob[i] ? rest(i) : 0; });
  shell.clearBubbles(); shell.closeModal(); shell.learn(null); talk(); push();
}
function say(k, ...a) { if (spoken === k) return; spoken = k; shell.learn(...a); }
function talk() {
  if (S.g === 'g1' && S.same) return say('g1', '<b>밀도 = 질량 ÷ 부피</b>예요. 크기가 달라도 같은 물질이면 밀도가 같아서, 밀도로 물질을 구별할 수 있어요', '다음', () => go('g2'));
  if (S.g === 'g2' && S.dn.every(Boolean)) return say('g2', '물체는 자기보다 <b>밀도가 큰</b> 액체에서는 뜨고, <b>밀도가 작은</b> 액체에서는 가라앉아요', '다음', () => go('g3'));
  if (S.g === 'g3' && S.mix === MIXA) return say('g3', '순물질은 밀도가 일정하지만, 소금물 같은 <b>혼합물</b>은 섞인 비율에 따라 밀도가 달라져요', '다음', () => go('g4'));
  if (S.g === 'g4' && ri() < 0) return say('g4', '기체도 밀도가 달라요. <b>공기보다 밀도가 작으면</b> 위로, <b>크면</b> 아래로 모여요', '처음 장면으로', () => go('g1'));
  if (spoken) { spoken = ''; shell.learn(null); }
}
const hi = (x, y, t, ms = 2600) => { shell.clearBubbles(); shell.bubble(x, y, t, ms); };

/* ───────── 끌기 ───────── */
const LEN = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function pick(x, y) {
  const on = (p, r) => Math.hypot(x - p.x, y - p.y) < (r || W.tr * 1.1), it = (n, p, r) => (on(p, r) ? { n, x: p.x, y: p.y } : null), box = (n, q) => (Math.abs(x - q.x) < q.w / 2 + 4 && Math.abs(y - q.y) < q.h / 2 + 4 ? { n, x: q.x, y: q.y } : null);
  if (S.g === 'g1') {
    if (!all4() || (S.al && S.fe && !S.x)) { for (const i of all4() ? [4] : [0, 1, 2, 3]) { if (S.pan === i) continue; const p = mid(i, home(i)), r = it('c' + i, p, Math.max(40, big(i)[1] * U() * .72)); if (r) return r; } return null; }
    if (!(S.al && S.fe)) return it('pen', pt(0, 0), 52);
    return S.same ? null : it('ask', askHome());
  }
  if (S.g === 'g2') { if (S.lq < 3) { for (let i = 0; i < 3; i++) if (!poured(i)) { const r = it('l' + i, tray(i, 3)); if (r) return r; } return null; } for (let i = 0; i < 4; i++) { const r = !S.ob.every(Boolean) ? (S.ob[i] ? null : it('o' + i, tray(i, 4))) : S.dn[cardObj(i)] ? null : box('d' + i, cardAt(i)); if (r) return r; } return null; }
  if (S.g === 'g3') { if (S.snk) { if (S.mix === MIXA) return null; for (let i = 0; i < 3; i++) { const r = box('q' + i, qBox(i)); if (r) return r; } return null; } return it('salt', kitS(0)) || (S.flo ? it('water', kitS(1)) : null); }
  if (part() === 'bal') return S.bal ? null : it('he', kitS(0)) || it('co2', kitS(1));
  return ri() < 0 || leak[ri()] > 0 ? null : it('bell', bellHome());
}
const POUR = [1, 2, 0], poured = (i) => POUR[i] < S.lq, cardObj = (i) => OBJ.findIndex((o) => o[2] === CARD[i]);   // 병은 물·식용유·글리세린 순서로 놓음
function move() {}
const overCyl = (d) => { const c = cyl(); return Math.abs(d.x - c.x) < c.w * .75 && d.y > c.y0 - 90 * W.k && d.y < c.y1 + 30 * W.k; };
function drop(d, cancel) {
  if (cancel) return; const n = d.n, k = W.k; shell.clearBubbles();
  if (n[0] === 'c' && n !== 'co2') { const i = +n[1], s = scale(); if (Math.abs(d.x - s.x) < 150 * k && d.y > s.y - 230 * k && d.y < s.y + 90 * k) { S.pan = i; if (i < 4) S.wt[i] = 1; else S.x = true; sound.ding(); } }
  else if (n === 'pen') line({ x: d.x, y: d.y });
  else if (n === 'ask') { const m = ['al', 'fe'].find((q) => LEN(d, ringAt(q)) < 70 * k); if (m === 'al') { S.same = true; sound.chime(); } else if (m) { wrong(); hi(ringAt(m).x, ringAt(m).y + 50 * k, '새 점은 이 직선 위에 있지 않아요'); } }
  else if (n[0] === 'l') { if (overCyl(d)) pour(+n[1]); }
  else if (n[0] === 'o') { if (overCyl(d)) dropIn(+n[1], d.y); }
  else if (n[0] === 'd') { let b = -1; OBJ.forEach((_, j) => { if (!S.dn[j] && LEN(d, objAt(j)) < 62 * k && (b < 0 || LEN(d, objAt(j)) < LEN(d, objAt(b)))) b = j; }); if (b >= 0) match(+n[1], b); }
  else if (n === 'salt' || n === 'water') { const b = bk(); if (Math.abs(d.x - b.x) < b.w * .65 && d.y > b.y - b.h - 110 * k && d.y < b.y + 20 * k) add(n); }
  else if (n[0] === 'q') { if (LEN(d, qSlot()) < 90 || LEN(d, { x: d.x0 - d.dx, y: d.y0 - d.dy }) < 6) answer(+n[1]); }
  else if (n === 'he' || n === 'co2') { if (LEN(d, bal()) < 130 * k) blow(n); }
  else if (n === 'bell') { const i = ri(), p = ['hi', 'lo'].find((q) => LEN(d, spotR(i, q)) < 90 * k); if (p) alarm(i, p); }
  talk(); push();
}
function line(p) {   // 0에서 놓은 곳까지의 직선이 같은 물질의 큰 점을 지나는지
  const o = pt(0, 0), L = LEN(o, p); if (L < 90) return; const m = ['al', 'fe'].find((q) => { const a = pt(27, 27 * RHO[q]), D = LEN(o, a), t = ((a.x - o.x) * (p.x - o.x) + (a.y - o.y) * (p.y - o.y)) / L; return Math.abs((a.x - o.x) * (p.y - o.y) - (a.y - o.y) * (p.x - o.x)) / L < 26 && t > 0 && L > D * .85; });
  if (!m) { wrong(); return hi(p.x, Math.max(W.top + 20, p.y - 60), '0에서 색이 같은 두 점을 모두 지나게 길게 그어요'); } if (!S[m]) { S[m] = true; sound.ding(); }
}
function pour(i) { const j = POUR[i]; if (j === S.lq) { S.lq++; sound.soft(); return; } wrong(); hi(tray(i, 3).x, tray(i, 3).y - W.tr - 60 * W.k, '밀도가 더 큰 액체가 남아 있어요'); }
function dropIn(i, y = cyl().y0) { S.ob[i] = 1; oy[i] = Math.min(y, surf() - OH()); sound.soft(); }
function match(i, j) { if (OBJ[j][2] === CARD[i]) { S.dn[j] = 1; sound.ding(); } else { wrong(); hi(cyl().x, cyl().y1 + 24 * W.k, `${OBJ[j][1]} 둘레에 있는 액체의 밀도와 견주어 봐요`); } }
function add(n) {
  const b = bk(); if (n === 'salt') { if (S.flo) { wrong(); return hi(b.x, b.y - b.h - 116 * W.k, '소금을 더 넣으면 밀도가 더 커져서 계속 떠 있어요'); } S.salt += 10; dust = Array.from({ length: 26 }, (_, i) => ({ x: (i * 61.8 % 100) / 100 - .5, y: -.15 - (i % 7) * .03, v: .5 + (i % 5) * .1 })); } else { if (S.wat >= 800) return; S.wat += 100; }
  sound.soft(); const f = brine() > EGG; if (f && !S.flo) { S.flo = true; sound.chime(); } if (!f && S.flo && !S.snk) { S.snk = true; sound.chime(); } if (!f && n === 'water' && S.wat >= 800) S.wat = 800;
}
function answer(i) { S.mix = i; if (i === MIXA) sound.chime(); else { wrong(); S.mix = -1; hi(qSlot().x, qBox(2).y + 66, ['달걀의 질량은 그대로예요', '', '물의 온도는 그대로 두었어요'][i]); } }
function blow(n) { S.bal = n; by = 0; sound.soft(); }
function alarm(i, p) { S.rm[i] = p; leak[i] = .001; sound.soft(); }
function key() {
  if (S.g === 'g1') { if (!all4()) { S.pan = nextCube(); S.wt[S.pan] = 1; sound.ding(); } else if (!(S.al && S.fe)) line(pt(28.5, 28.5 * RHO[nextLine()])); else if (!S.x) { S.pan = 4; S.x = true; sound.ding(); } else if (!S.same) { S.same = true; sound.chime(); } }
  else if (S.g === 'g2') { if (S.lq < 3) pour(POUR.indexOf(S.lq)); else if (!S.ob.every(Boolean)) dropIn(S.ob.indexOf(0)); else { const i = CARD.findIndex((_, q) => !S.dn[cardObj(q)]); if (i >= 0) match(i, cardObj(i)); } }
  else if (S.g === 'g3') { if (!S.flo) add('salt'); else if (!S.snk) add('water'); else if (S.mix !== MIXA) { key.n = ((key.n ?? -1) + 1) % 3; answer(key.n); } }
  else if (part() === 'bal') { if (!S.bal) { key.b = !key.b; blow(key.b ? 'co2' : 'he'); } }
  else if (ri() >= 0 && !leak[ri()]) { key.r = !key.r; alarm(ri(), key.r === !ri() ? 'lo' : 'hi'); }
  talk(); push();
}

/* ───────── 그림 ───────── */
function block(c, i, x, y, on) {   // x = 가운데, y = 바닥. 1 cm³ 칸이 보이는 조각
  const [nx, ny, nz] = big(i), u = U(), w = nx * u, h = ny * u, q = nz * u * .3, l = x - w / 2 - q / 2, t = y - h, C = i === 4 ? COL.x : COL[CUBE[i][0]];
  const face = (p, f) => { c.beginPath(); p.forEach((a, n) => (n ? c.lineTo(...a) : c.moveTo(...a))); c.closePath(); c.fillStyle = f; c.fill(); }, out = [[l, t], [l + q, t - q], [l + q + w, t - q], [l + q + w, y - q], [l + w, y], [l, y]];
  if (on) { c.beginPath(); out.forEach((a, n) => (n ? c.lineTo(...a) : c.moveTo(...a))); c.closePath(); c.strokeStyle = TOOL; c.lineWidth = 13 * W.k; c.lineJoin = 'round'; c.stroke(); }
  face([[l, t], [l + w, t], [l + w, y], [l, y]], C[0]); face([[l, t], [l + q, t - q], [l + q + w, t - q], [l + w, t]], C[1]); face([[l + w, t], [l + w + q, t - q], [l + w + q, y - q], [l + w, y]], C[2]);
  c.strokeStyle = 'rgba(32,49,42,.45)'; c.lineWidth = 1.4; c.beginPath(); for (let n = 0; n <= nx; n++) { c.moveTo(l + n * u, y); c.lineTo(l + n * u, t); c.lineTo(l + n * u + q, t - q); } for (let n = 0; n <= ny; n++) { c.moveTo(l, t + n * u); c.lineTo(l + w, t + n * u); c.lineTo(l + w + q, t + n * u - q); } for (let n = 0; n <= nz; n++) { const e = q * n / nz; c.moveTo(l + e, t - e); c.lineTo(l + w + e, t - e); c.lineTo(l + w + e, y - e); } c.stroke();
}
function card(c, q, t, on, ok) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, q.h / 2); c.fill(); c.strokeStyle = ok ? MAIN : TOOL; c.lineWidth = 4.5; c.stroke(); c.fillStyle = INK; c.font = W.font(Math.max(16, 18 * W.k)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, q.x, q.y + 1); }
const slotD = (c, q, hot) => { c.setLineDash([9, 7]); c.fillStyle = hot ? '#fff' : 'rgba(255,255,255,.55)'; c.strokeStyle = hot ? MAIN : SUB; c.lineWidth = 3; c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, q.h / 2); c.fill(); c.stroke(); c.setLineDash([]); };
const img = (c, a, x, y, w, h) => { const m = ART[a]; if (m.complete && m.width) c.drawImage(m, x - w / 2, y - h / 2, w, h); };
W.onTick = (dt) => { const V = { tools: [], rings: [] }, k = W.k; kit.begin(); if (kit.d && shell.locked) kit.end_(true); const d = kit.d; ({ g1, g2, g3, g4 })[S.g](V, dt, d, k); kit.end(); W.V = V; };
function g1(V, dt, d, k) {
  const s = scale(), g = gr(), X = X_(), both = S.al && S.fe, m = S.pan >= 0 ? mass(S.pan) : 0, L = both ? [4] : [0, 1, 2, 3], hold = d && /^c\d/.test(d.n) ? +d.n[1] : -1;
  V.back = (c) => {
    W.shadow(s.x, W.ty + 16 * k, 170 * k); c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(s.x - 140 * k, s.y, 280 * k, 13 * k, 6 * k); c.fill(); c.fillStyle = '#8B9791'; c.fillRect(s.x - 26 * k, s.y + 12 * k, 52 * k, 12 * k); c.fillStyle = '#E9EEEA'; c.beginPath(); c.roundRect(s.x - 150 * k, s.y + 22 * k, 300 * k, 56 * k, 13 * k); c.fill(); c.fillStyle = INK; c.beginPath(); c.roundRect(s.x - 74 * k, s.y + 29 * k, 148 * k, 42 * k, 8 * k); c.fill();
    c.fillStyle = '#BFF0D2'; c.font = W.font(27 * k, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.toFixed(1) + ' g', s.x, s.y + 51 * k);
    W.graph(g); c.save(); c.beginPath(); c.rect(g.x, g.y + 30, g.w, g.h - 30); c.clip();
    const seg = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); };
    ['al', 'fe'].forEach((q) => { if (S[q]) seg(pt(0, 0), pt(29.6, 29.6 * RHO[q]), COL[q][3], 4.5); }); if (kit.held('pen')) seg(pt(0, 0), d, MAIN, 4.5); c.restore();
    const dot = (i, col) => { const q = pt(vol(i), mass(i)); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, 9, 0, TAU); c.fill(); c.stroke(); }; S.wt.forEach((v, i) => { if (v) dot(i, COL[CUBE[i][0]][3]); }); if (S.x) { dot(4, COL.x[3]); }
    if (S.pan >= 0 && S.pan !== hold && (L.includes(S.pan) || !both)) block(c, S.pan, s.x, s.y);
    L.forEach((i) => { if (S.pan === i || hold === i) return; const h = home(i); c.fillStyle = 'rgba(80,58,28,.2)'; c.beginPath(); c.ellipse(h.x, h.y, big(i)[0] * U() * .7, 7 * k, 0, 0, TAU); c.fill(); block(c, i, h.x, h.y, !(i < 4 && all4()) && !shell.locked); });
  };
  L.forEach((i) => { if (S.pan === i || hold === i) return; const h = home(i); kit.label('c' + i, h.x, h.y + 4 * k, 'name', `${i === 4 ? '칠한 조각' : NAME[CUBE[i][0]]} <small>${vol(i)} cm³</small>`); });
  ['al', 'fe'].forEach((q) => { if (S[q]) { const v = q === 'al' ? 15 : 16, p = pt(v, v * RHO[q]); kit.label('r' + q, p.x + (q === 'al' ? 92 : -112), p.y + (q === 'al' ? 16 : -30), 'name', `<span style="color:${COL[q][3]}">${NAME[q]} ${RHO[q].toFixed(1)} g/cm³</span>`); } else S.wt.forEach((w, i) => { if (w && CUBE[i][0] === q && CUBE[i][1] === 3) { const p = pt(27, mass(i)); kit.label('n' + q, p.x - 14, p.y + (q === 'al' ? -46 : 16), 'name', `<span style="color:${COL[q][3]}">${NAME[q]}</span>`); } }); });
  if (S.x && !S.same) { const p = pt(12, mass(4)); kit.label('nx', p.x, p.y - 46, 'name', `<span style="color:${COL.x[3]}">칠한 조각</span>`); ['al', 'fe'].forEach((q) => { const r = ringAt(q); if (kit.held('ask')) V.rings.push({ ...r, r: 34 * k, hot: LEN(d, r) < 70 * k }); }); V.tools.push({ ...(kit.held('ask') ? d : askHome()), art: 'ask', held: kit.held('ask') }); }
  if (all4() && !both) { const p = kit.held('pen') ? d : pt(0, 0); V.tools.push({ x: p.x, y: p.y, r: 30, art: 'pen', held: kit.held('pen') }); }
  if (hold >= 0) V.front = (c) => block(c, hold, d.x, d.y + big(hold)[1] * U() / 2, true);
}
function g2(V, dt, d, k) {
  const c0 = cyl(), h = OH(); OBJ.forEach((_, i) => { if (S.ob[i]) { const t = rest(i); oy[i] += (t - oy[i]) * Math.min(1, dt * 3.2); if (Math.abs(t - oy[i]) < .4) oy[i] = t; } });
  V.back = (c) => {
    W.shadow(c0.x, c0.y1 + 8 * k, c0.w * .62); LIQ.slice(0, S.lq).forEach((L, n) => { const b = c0.y1 - n * c0.h; c.fillStyle = L[3]; c.beginPath(); if (n) c.rect(c0.x - c0.w / 2, b - c0.h, c0.w, c0.h + 1); else c.roundRect(c0.x - c0.w / 2, b - c0.h, c0.w, c0.h, [0, 0, 22 * k, 22 * k]); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(c0.x - c0.w / 2, b - c0.h, c0.w, 3); });
    OBJ.forEach((o, i) => { if (S.ob[i]) img(c, o[0], slotX(i), oy[i] + h / 2, h * 1.3, h); });
    const path = () => { const l = c0.x - c0.w / 2, r = c0.x + c0.w / 2, q = 24 * k; c.beginPath(); c.moveTo(l, c0.y0); c.lineTo(l, c0.y1 - q); c.quadraticCurveTo(l, c0.y1, l + q, c0.y1); c.lineTo(r - q, c0.y1); c.quadraticCurveTo(r, c0.y1, r, c0.y1 - q); c.lineTo(r, c0.y0); }; path(); c.strokeStyle = '#fff'; c.lineWidth = 9 * k; c.lineCap = 'round'; c.stroke(); path(); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 1.6; c.stroke();
    if (S.ob.every(Boolean)) CARD.forEach((v, i) => { if (!S.dn[cardObj(i)] && !kit.held('d' + i)) card(c, cardAt(i), v.toFixed(2) + ' g/cm³'); });
  };
  if (d && d.n[0] === 'd') V.front = (c) => { OBJ.forEach((_, j) => { if (!S.dn[j]) { const p = objAt(j); c.setLineDash([8, 7]); c.strokeStyle = LEN(d, p) < 62 * k ? MAIN : SUB; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 38 * k, 0, TAU); c.stroke(); c.setLineDash([]); } }); card(c, { ...cardAt(0), x: d.x, y: d.y }, CARD[+d.n[1]].toFixed(2) + ' g/cm³'); };
  LIQ.slice(0, S.lq).forEach((L, n) => kit.label('L' + n, c0.x + c0.w / 2 + 92 * k, c0.y1 - (n + .5) * c0.h - 16, 'name', `${L[1]} <small>${L[2].toFixed(2)} g/cm³</small>`));
  OBJ.forEach((o, i) => { if (S.dn[i]) kit.label('D' + i, c0.x - c0.w / 2 - 100 * k, oy[i] + h / 2 - 16, 'name', `${o[1]} <small>${o[2].toFixed(2)} g/cm³</small>`); });
  if (S.lq < 3) [0, 1, 2].forEach((i) => { if (poured(i)) return; const L = LIQ[POUR[i]], n = 'l' + i, p = kit.held(n) ? d : tray(i, 3); V.tools.push({ x: p.x, y: p.y, art: L[0], held: kit.held(n) }); if (!kit.held(n)) kit.label('t' + i, p.x, p.y + W.tr + 10, 'name', `${L[1]} <small>${L[2].toFixed(2)} g/cm³</small>`); });
  else if (!S.ob.every(Boolean)) OBJ.forEach((o, i) => { if (S.ob[i]) return; const n = 'o' + i, p = kit.held(n) ? d : tray(i, 4); V.tools.push({ x: p.x, y: p.y, art: o[0], held: kit.held(n), r: W.tr * .95 }); if (!kit.held(n)) kit.label('u' + i, p.x, p.y + W.tr + 8, 'name', o[1]); });
  kit.note('글리세린과 물은 저으면 잘 섞여요. 여기서는 섞이기 전에 층을 이룬 모습이에요. (20 ℃)');
}
function g3(V, dt, d, k) {
  const b = bk(), r = brine(), f = r > EGG, ew = 124 * k, eh = 93 * k, sy = b.y - b.lv, tgt = f ? 0 : 1; ey += (tgt - ey) * Math.min(1, dt * 1.6);
  const yt = sy - eh * Math.max(.08, 1 - EGG / r) + eh / 2, yb = b.y - eh / 2 - 6 * k, y = yt + (yb - yt) * ey + Math.sin(W.t * 1.6) * 2 * k * (1 - ey); dust.forEach((p) => { p.y += p.v * dt; }); dust = dust.filter((p) => p.y < 1);
  V.back = (c) => {
    W.shadow(b.x, b.y + 4 * k, b.w * .6); const l = b.x - b.w / 2, q = 30 * k, path = (t) => { c.beginPath(); c.moveTo(l, t); c.lineTo(l, b.y - q); c.quadraticCurveTo(l, b.y, l + q, b.y); c.lineTo(l + b.w - q, b.y); c.quadraticCurveTo(l + b.w, b.y, l + b.w, b.y - q); c.lineTo(l + b.w, t); };
    path(sy); c.closePath(); c.fillStyle = 'rgba(132,194,220,.55)'; c.fill(); img(c, 'egg', b.x - 46 * k, y, ew, eh); path(sy); c.closePath(); c.fillStyle = 'rgba(132,194,220,.22)'; c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(l + 5 * k, sy, b.w - 10 * k, 4 * k); c.fillStyle = '#fff'; dust.forEach((p) => { c.globalAlpha = clamp(1.2 - p.y * 1.3, 0, 1); c.beginPath(); c.arc(b.x + p.x * b.w * .5, sy + p.y * b.lv, 4 * k, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    path(b.y - b.h); c.strokeStyle = '#fff'; c.lineWidth = 10 * k; c.lineCap = 'round'; c.stroke(); path(b.y - b.h); c.strokeStyle = 'rgba(84,101,93,.5)'; c.lineWidth = 1.6; c.stroke();
    if (S.snk) { const ok = S.mix === MIXA; if (ok) card(c, qSlot(), MIXQ[MIXA], 0, 1); else { slotD(c, qSlot(), d && LEN(d, qSlot()) < 90); MIXQ.forEach((t, i) => { if (!kit.held('q' + i)) card(c, qBox(i), t); }); } }
  };
  if (d && d.n[0] === 'q') V.front = (c) => card(c, { ...qBox(0), x: d.x, y: d.y }, MIXQ[+d.n[1]]);
  kit.label('r', b.x, b.y - b.h - 62 * k, 'pill', `${S.salt ? '소금물' : '물'} ${r.toFixed(2)} g/cm³`); kit.label('e', b.x + (tall() ? 104 : 98) * k, y - 14, 'name', `달걀 <small>${EGG.toFixed(2)} g/cm³</small>`); if (!(tall() && S.snk)) kit.label('m', b.x, b.y + 16 * k, 'name', `물 ${S.wat} g · 소금 ${S.salt} g`);
  if (S.snk) kit.label('q', qSlot().x, qSlot().y - 68, 'name', '소금물의 밀도가 달라진 까닭은');
  else ['salt', 'water'].forEach((n, i) => { if (i && !S.flo) return; const p = kit.held(n) ? d : kitS(i); V.tools.push({ x: p.x, y: p.y, art: i ? 'wat' : 'salt', held: kit.held(n) }); if (!kit.held(n)) kit.label('k' + i, p.x, p.y + W.tr + 10, 'name', i ? '물 <small>100 g</small>' : '소금 <small>10 g</small>'); });
  kit.note('달걀의 밀도는 1.07 g/cm³로 일정하다고 보았어요. 온도는 20 ℃예요.');
}
function g4(V, dt, d, k) {
  if (part() === 'bal') {
    if (S.bal) { by += (S.bal === 'he' ? -1 : 1) * dt * .75; if (Math.abs(by) >= 1.25) { if (S.bal === 'he') { S.up = true; sound.chime(); } else { S.bal = ''; hi(bal().x, W.ty - 40 * k, '공기보다 밀도가 커서 가라앉았어요. 다른 기체로 해 봐요'); } by = 0; talk(); push(); } }
    const q = { ...bal() }; q.y = Math.max(W.top + 80 * k, Math.min(W.ty - 78 * k, q.y)); const R = (S.bal ? 66 : 34) * k;
    V.back = (c) => { c.strokeStyle = SUB; c.lineWidth = 2.5; c.beginPath(); c.moveTo(q.x, q.y + R * 1.1); c.quadraticCurveTo(q.x + 14 * k, q.y + R * 1.5, q.x, q.y + R * 1.1 + 60 * k); c.stroke(); c.fillStyle = '#D8483B'; c.beginPath(); c.ellipse(q.x, q.y, R * .92, R * 1.1, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(q.x - 8 * k, q.y + R * 1.2); c.lineTo(q.x + 8 * k, q.y + R * 1.2); c.lineTo(q.x, q.y + R * 1.05); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(q.x - R * .36, q.y - R * .45, R * .16, R * .28, .5, 0, TAU); c.fill(); };
    kit.label('air', W.W * (tall() ? .5 : .72), tall() ? W.ty + 30 * k : W.top + 60 * k, 'pill', '공기 1 L의 질량 1.2 g'); if (!S.bal) ['he', 'co2'].forEach((n, i) => { const p = kit.held(n) ? d : kitS(i); V.tools.push({ x: p.x, y: p.y, art: n, held: kit.held(n) }); if (!kit.held(n)) kit.label('h' + i, p.x, p.y + W.tr + 10, 'name', `${GAS[n][0]} <small>1 L에 ${GAS[n][1]} g</small>`); });
    kit.note('같은 부피(1 L)의 질량이 클수록 밀도가 커요. 풍선 고무의 질량은 아주 작다고 보았어요.'); return;
  }
  const a = ri(); [0, 1].forEach((i) => { const bad = S.rm[i] && S.rm[i] !== ROOM[i][2]; if (leak[i] > 0 && leak[i] < (bad ? 2 : 1)) { const o = leak[i]; leak[i] = Math.min(bad ? 2 : 1, o + dt * .42); if (o < 1 && leak[i] >= 1 && bad) { const s = spotR(i, S.rm[i]); wrong(); hi(s.x - 20 * k, S.rm[i] === 'hi' ? s.y + 50 * k : s.y - 100 * k, `가스가 ${i ? '아래' : '위'}쪽에 모여 경보기가 울리지 않아요`, 3200); } if (leak[i] >= (bad ? 2 : 1)) { const p = S.rm[i], s = spotR(i, p); if (p === ROOM[i][2]) { sound.ding(); sound.chime(); hi(s.x - 20 * k, p === 'hi' ? s.y + 92 * k : s.y - 100 * k, '삐뽀삐뽀! 가스를 찾았어요'); } else { S.rm[i] = ''; leak[i] = 0; } talk(); push(); } } });
  V.back = (c) => [0, 1].forEach((i) => {
    const r = room(i), lit = i === a || S.rm[i]; c.globalAlpha = lit ? 1 : .55; c.fillStyle = '#54655D'; c.beginPath(); c.roundRect(r.x - 9 * k, r.y - 9 * k, r.w + 18 * k, r.h + 18 * k, 14 * k); c.fill(); c.fillStyle = '#F4EFE4'; c.fillRect(r.x, r.y, r.w, r.h); c.fillStyle = '#C9B48F'; c.fillRect(r.x, r.y + r.h - 12 * k, r.w, 12 * k);
    c.fillStyle = '#BFDDE6'; c.fillRect(r.x + r.w * .12, r.y + r.h * .24, r.w * .3, r.h * .24); c.strokeStyle = '#fff'; c.lineWidth = 6 * k; c.strokeRect(r.x + r.w * .12, r.y + r.h * .24, r.w * .3, r.h * .24); c.beginPath(); c.moveTo(r.x + r.w * .27, r.y + r.h * .24); c.lineTo(r.x + r.w * .27, r.y + r.h * .48); c.stroke(); const sx = r.x + r.w * .26, fy = r.y + r.h - 12 * k, sh = r.h * .36, sw = r.w * .34; c.fillStyle = '#8B9791'; c.fillRect(sx - sw / 2, fy - sh, sw, sh); c.fillStyle = '#6B7872'; c.fillRect(sx - sw * .38, fy - sh * .74, sw * .76, sh * .56); c.fillStyle = INK; c.fillRect(sx - sw * .3, fy - sh - 9 * k, sw * .6, 9 * k);
    if (leak[i] > 0) { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); const hiG = ROOM[i][2] === 'hi', y0 = fy - sh - 12 * k; for (let n = 0; n < 90; n++) { const t = clamp(Math.min(1, leak[i]) * 2.1 - (n / 90) * 1.05, 0, 1), e = t * t * (3 - 2 * t); if (!t) continue; const u = (n * 61.8 % 100) / 100, w = (n * 75.49 % 100) / 100, tx = r.x + 12 * k + u * (r.w - 24 * k), ty = hiG ? r.y + 8 * k + w * w * r.h * .24 : fy - 6 * k - w * w * r.h * .24, x = sx + (tx - sx) * e + Math.sin(W.t * .9 + n) * 4 * k, y = y0 + (ty - y0) * Math.min(1, e * 1.15) + Math.cos(W.t * .8 + n * 2) * 3 * k; c.fillStyle = i ? 'rgba(150,84,30,.6)' : 'rgba(72,82,170,.55)'; c.beginPath(); c.arc(x, y, 5 * k, 0, TAU); c.fill(); } c.restore(); }
    ['hi', 'lo'].forEach((p) => { const s = spotR(i, p); if (S.rm[i] === p) { if (leak[i] >= 1 && p === ROOM[i][2]) { c.strokeStyle = '#C2412D'; c.lineWidth = 4 * k; const z = (W.t * 1.2) % 1; c.globalAlpha = 1 - z; c.beginPath(); c.arc(s.x, s.y, (32 + z * 26) * k, 0, TAU); c.stroke(); c.globalAlpha = 1; } img(c, 'bell', s.x, s.y, 58 * k, 58 * k); } else if (i === a && !S.rm[i]) W.ring({ ...s, hot: d && LEN(d, s) < 90 * k }); }); c.globalAlpha = 1;
  });
  [0, 1].forEach((i) => { const r = room(i); kit.label('R' + i, r.x + r.w / 2, r.y + r.h + 14 * k, 'name', `${ROOM[i][0]} <small>${i ? '주성분 프로페인' : '주성분 메테인'}, 1 L에 ${ROOM[i][1]} g</small>`); }); kit.label('air', W.W * (tall() ? .5 : .46), tall() ? W.ty + 84 * k : W.H - 84 * k, 'pill', '공기 1 L에 1.2 g');
  if (a >= 0 && !leak[a]) V.tools.push({ ...(kit.held('bell') ? { x: d.x, y: d.y } : bellHome()), art: 'bell', r: W.tr * .85, held: kit.held('bell') });
}

window.__sim = { S: () => S, pos: { mid, home, scale, pt, ringAt, askHome, tray, cyl, inCyl, objAt, cardAt, kitS, bk, qBox, qSlot, bal, bellHome, spotR, pan }, RHO, CARD, cardObj, leak: () => leak };
const sv = shell.load(); if (sv && sv.sc) S = { ...fresh(), ...sv.sc }; if (S.pan > 3 && !S.x) S.pan = -1; if (!S.up) S.bal = ''; S.rm = S.rm.map((v, i) => (v === ROOM[i][2] ? v : ''));
shell.start(); enter();
