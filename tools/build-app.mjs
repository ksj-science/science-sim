#!/usr/bin/env node
/* 휴대폰 앱 묶기: node tools/build-app.mjs [--quiz 폴더]
 *   app/data.json(섬·역 목록)과 app/quiz.json(연습 문제 — .gitignore, 저장소에 올리지 않음)을 만들고
 *   app/start.json(시작 화면의 질문·예상 보기·알아낸 것, 저장소에 올리지 않음)도 만들고
 *   .work/app/www/ 에 앱·v3 시뮬레이터·공통 파일만 모은다. APK는 app/android/build.sh
 * 문제 원본: .work/app/quiz/*.txt — "@단원ID" 아래 한 줄에 하나: 미션ID|질문|정답|오답|오답[|오답]|까닭 (드라이브 문항 대기열에 백업) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { FIELD, TOPIC } from './islands/fields.js';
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
const out = at('.work/app/www'); fs.rmSync(out, { recursive: true, force: true }); const cp = (p) => fs.cpSync(at(p), path.join(out, p), { recursive: true, filter: (s) => !/\/(android|demo\.json)$|\.md$/.test(s) });
cp('app'); v3.forEach((u) => cp('sims/' + u.id)); fs.readdirSync(at('lib')).filter((f) => f !== 'vendor').forEach((f) => cp('lib/' + f));
['ibm-plex-sans-kr-5.3.1', 'jua-5.3.0', 'three-0.170.0'].forEach((f) => cp('lib/vendor/' + f)); if (v3.some((u) => /chartjs/.test(fs.readFileSync(at('sims', u.id, 'index.html'), 'utf8')))) cp('lib/vendor/chartjs-4.4.6');
const miss = v3.filter((u) => (Q[u.id] || []).length < 5).map((u) => u.id); console.log(`섬 ${D.length}, 역 ${v3.length}, 문제 ${no}${miss.length ? ' / 문제 모자람: ' + miss.join(' ') : ''}`);
