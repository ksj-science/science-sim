#!/usr/bin/env node
/* 휴대폰 앱 묶기: node tools/build-app.mjs [--quiz 폴더]
 *   app/data.json(섬·역 목록)과 app/quiz.json(연습 문제 — .gitignore, 저장소에 올리지 않음)을 만들고
 *   app/start.json(시작 화면의 질문·예상 보기·알아낸 것, 저장소에 올리지 않음)도 만들고
 *   .work/app/www/ 에 앱·v3 시뮬레이터·공통 파일만 모은다. APK는 app/android/build.sh
 * 문제 원본: .work/app/quiz/*.txt — "@단원ID" 아래 한 줄에 하나: 미션ID|질문|정답|오답|오답[|오답]|까닭 (드라이브 문항 대기열에 백업) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import * as tl from './i18n/core.mjs'; import { files, load } from './i18n/pack.mjs'; import { FIELD, TOPIC } from './islands/fields.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(root, ...p), R = 'ⅠⅡⅢⅣⅤⅥⅦⅧ';
const v3 = JSON.parse(fs.readFileSync(at('units.json'), 'utf8')).filter((u) => u.title.endsWith('_v3')), D = [];
for (const u of v3) {
  const [big, mid] = u.chapter.split(' · '), r = big[0], n = big.slice(2).trim(), k = u.grade + r; let x = D.find((q) => q.k === k); if (!x) D.push(x = { k, g: u.grade, r, n, s: [] });
  x.s.push({ id: u.id, n: u.title.replace(/^[\d-]+\. /, '').replace(/_v3$/, '').replace(/: 변이와.*/, ''), d: u.summary, c: mid, o: +mid[0] * 1000 + (u.page || 0) });
}
D.sort((a, b) => a.g - b.g || R.indexOf(a.r) - R.indexOf(b.r)); D.forEach((x) => { x.s.sort((a, b) => a.o - b.o || a.id.localeCompare(b.id)); x.s.forEach((s) => delete s.o); delete x.k; });
fs.writeFileSync(at('app/data.json'), JSON.stringify(D));
{ const a = TOPIC.flatMap((t) => t.s), miss = v3.filter((u) => a.filter((i) => i === u.id).length !== 1).map((u) => u.id), no = a.filter((i) => !v3.some((u) => u.id === i)); if (miss.length || no.length) throw new Error('분야별 지도(tools/islands/fields.js)에 한 번씩 있어야 함: ' + [...miss, ...no].join(' ')); }
fs.writeFileSync(at('app/field.json'), JSON.stringify({ n: FIELD.map((f) => f.n), s: TOPIC.map(({ k, g, n, s }) => ({ k, g, n, s })) }));
const qd = at('.work/app/quiz'), Q = {}; let cur = null, no = 0;
if (fs.existsSync(qd)) {
  for (const f of fs.readdirSync(qd).filter((q) => q.endsWith('.txt')).sort()) for (const l of fs.readFileSync(path.join(qd, f), 'utf8').split('\n')) {
    if (!l.trim()) continue; if (l[0] === '@') { cur = Q[l.slice(1).trim()] = []; continue; } const p = l.split('|'); if (p.length < 6) throw new Error('문제 형식: ' + l);
    const o = p.slice(2, -1), a = o[0], h = [...p[1]].reduce((v, c) => (v * 31 + c.codePointAt(0)) % 9973, no++) % o.length, r = o.slice(1); r.splice(h, 0, a); cur.push({ m: p[0], q: p[1], o: r, a: h, w: p[p.length - 1] });   // 정답 자리를 고르게 섞음
  }
  fs.writeFileSync(at('app/quiz.json'), JSON.stringify(Q));
}
const sf = at('.work/app/start/start.txt'), ST = {};   // 단원ID|질문|예상 질문|정답|오답|오답|알아볼 것|알아낸 것|까닭 (드라이브 문항 대기열에 백업)
if (fs.existsSync(sf)) {
  fs.readFileSync(sf, 'utf8').split('\n').filter((l) => l.trim()).forEach((l, i) => { const p = l.split('|'); if (p.length !== 9) throw new Error('시작 화면 형식: ' + l); const h = [...p[2]].reduce((v, c) => (v * 31 + c.codePointAt(0)) % 9973, i) % 3, o = [p[4], p[5]]; o.splice(h, 0, p[3]); ST[p[0]] = { h: p[1], p: p[2], o, a: h, l: p[6], r: p[7], w: p[8] }; });
  fs.writeFileSync(at('app/start.json'), JSON.stringify(ST));
}
const ns = v3.filter((u) => !ST[u.id] || !fs.existsSync(at('app/img/start', u.id + '.webp'))).map((u) => u.id); if (ns.length) throw new Error('시작 화면 글이나 그림이 없음(.work/app/start/start.txt, tools/scenes/render.mjs): ' + ns.join(' '));
const ct = at('.work/app/contact.txt'); if (fs.existsSync(ct)) fs.writeFileSync(at('app/about.json'), JSON.stringify({ mail: fs.readFileSync(ct, 'utf8').trim() })); else console.log('문의 이메일 없음: .work/app/contact.txt에 적으면 첫 화면에 나옴');
const isl = fs.existsSync(at('app/isl.json')) ? JSON.parse(fs.readFileSync(at('app/isl.json'), 'utf8')) : {}, bad = [...D.map((x) => ({ k: x.g + x.r, s: x.s })), ...TOPIC].filter((x) => !isl[x.k] || isl[x.k].st.length !== x.s.length || !fs.existsSync(at('app/img/isl', isl[x.k].f + '.webp'))).map((x) => x.k); if (bad.length) throw new Error('섬 그림이 없거나 역 수가 다름(tools/islands/render.mjs로 만들 것): ' + bad.join(' '));
const out = at('.work/app/www'); fs.rmSync(out, { recursive: true, force: true }); const cp = (p) => fs.cpSync(at(p), path.join(out, p), { recursive: true, filter: (s) => !/\/(android|i18n|demo\.json)$|\.md$/.test(s) });
cp('app'); v3.forEach((u) => cp('sims/' + u.id)); fs.readdirSync(at('lib')).filter((f) => f !== 'vendor').forEach((f) => cp('lib/' + f));
['ibm-plex-sans-kr-5.3.1', 'jua-5.3.0', 'latin-plus-6.0.3', 'three-0.170.0'].forEach((f) => cp('lib/vendor/' + f)); if (v3.some((u) => /chartjs/.test(fs.readFileSync(at('sims', u.id, 'index.html'), 'utf8')))) cp('lib/vendor/chartjs-4.4.6');
const miss = v3.filter((u) => (Q[u.id] || []).length < 5).map((u) => u.id); console.log(`섬 ${D.length}, 역 ${v3.length}, 문제 ${no}${miss.length ? ' / 문제 모자람: ' + miss.join(' ') : ''}`);
/* 다른 말: app/i18n/<말>/의 사전으로 번역해 바뀐 파일만 www/<말>/ 에 둔다(없는 파일은 앱이 한국어판 것으로 답함 — MainActivity.answer, tools/serve-app.mjs).
 *   문제·시작 화면 글: .work/app/quiz-<말>/*.txt(같은 차례, 미션ID 없이 질문|정답|오답…|까닭)·start/start.<말>.txt. 답을 번호로 기록하므로 정답 자리는 한국어판과 같게 둔다 */
const NM = { vi: 'Tiếng Việt', zh: '简体中文', es: 'Español', ja: '日本語' }, LS = fs.readdirSync(at('app/i18n')).filter((f) => !/\./.test(f) && (!process.env.LANGS || process.env.LANGS.split(',').includes(f)));   // LANGS=en,vi: 그 말만 담기
{ const p = path.join(out, 'app/index.html'), t = `<script>window.__langs=${JSON.stringify(LS.filter((l) => NM[l]).map((l) => [l, NM[l]]))}</script>`; const s = fs.readFileSync(p, 'utf8'); fs.writeFileSync(p, s.replace(/<head>/, () => '<head>\n' + t)); var LT = t; }
for (const L of LS) {
  tl.html.lang = L; tl.js.low = /^(en|vi|es)$/.test(L) ? /[\p{Ll},;] (?:<[^>]+>)*$/u : null; const dir = path.join(out, L), put = (f, s) => { const p = path.join(dir, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); }, left = new Set(), nq = []; let n = 0;
  for (const k of ['lib', 'app', ...v3.map((u) => u.id)]) { const d = load(root, L, k), tr = (s) => { const t = d(s); if (t == null) left.add(`${k}: ${s.slice(0, 60)}`); return t; }; for (const f of files(root, k)) { const a = fs.readFileSync(at(f), 'utf8'); if (!tl.KO.test(a)) continue; let b = tl.run(f, a, tr); if (/^(sims|app).*index\.html$/.test(f)) b = b.replace(/<head>/, () => '<head>\n' + (k === 'app' ? LT : '') + '<script>' + fs.readFileSync(at('app/i18n/fit.js'), 'utf8') + '</script>'); if (b !== a) { put(f, b); n++; } } }
  const PX = 'lib/vendor/ibm-plex-sans-kr-5.3.1/plex.css', JU = 'lib/vendor/jua-5.3.0/jua.css', rd = (f) => fs.readFileSync(at(f), 'utf8');   // 말마다 글꼴·줄바꿈
  if (/^(vi|es)$/.test(L)) { put(PX, rd(PX) + rd('lib/vendor/latin-plus-6.0.3/plex.css')); put(JU, rd(JU) + rd('lib/vendor/latin-plus-6.0.3/title.css')); }
  if (/^(zh|ja)$/.test(L)) put(PX, rd(PX) + '\n* { word-break: normal !important; overflow-wrap: anywhere; line-break: strict; }\n');   // 한자·가나는 기기 글꼴
  const qf = at('.work/app/quiz-' + L), E = {}; let c = null, id = ''; if (fs.existsSync(qf)) for (const f of fs.readdirSync(qf).sort()) for (const l of fs.readFileSync(path.join(qf, f), 'utf8').split('\n')) { if (!l.trim()) continue; if (l[0] === '@') { c = E[id = l.slice(1).trim()] = []; continue; } const p = l.split('|'), k = (Q[id] || [])[c.length], o = p.slice(1, -1); if (!k || o.length !== k.o.length) throw new Error(`${L} 문제가 한국어와 안 맞음(${id}): ${l}`); const a = o.shift(); o.splice(k.a, 0, a); c.push({ m: k.m, q: p[0], o, a: k.a, w: p[p.length - 1] }); }
  for (const u of v3) if ((E[u.id] || []).length !== (Q[u.id] || []).length) nq.push(u.id); put('app/quiz.json', JSON.stringify(E));
  const sf2 = at('.work/app/start', `start.${L}.txt`), T = {}; if (fs.existsSync(sf2)) for (const l of fs.readFileSync(sf2, 'utf8').split('\n').filter((q) => q.trim())) { const p = l.split('|'), k = ST[p[0]]; if (p.length !== 9 || !k) throw new Error(`${L} 시작 화면 형식: ` + l); const o = [p[4], p[5]]; o.splice(k.a, 0, p[3]); T[p[0]] = { h: p[1], p: p[2], o, a: k.a, l: p[6], r: p[7], w: p[8] }; }
  for (const u of v3) if (!T[u.id]) nq.push(u.id + '(시작)'); put('app/start.json', JSON.stringify(T));
  console.log(`${L}: 번역한 파일 ${n}${left.size ? ` / 번역 없는 글 ${left.size}: ${[...left].slice(0, 5).join(' · ')}` : ''}${nq.length ? ' / 문제·시작 글 없음: ' + nq.join(' ') : ''}`);
}
