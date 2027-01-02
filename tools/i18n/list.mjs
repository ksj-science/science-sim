#!/usr/bin/env node
// 번역할 글귀 목록: node tools/i18n/list.mjs <말> <묶음…|all>  묶음 = 단원 ID · lib · app  → .work/i18n/<말>/<묶음>.todo.json, 화면에는 "번호|글귀"
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { run, KO } from './core.mjs'; import { files, load, own } from './pack.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), [lang, ...g] = process.argv.slice(2), q = g.includes('-q'), L = g.filter((x) => x !== '-q');
const dir = path.join(root, '.work/i18n', lang); fs.mkdirSync(dir, { recursive: true }); let N = 0, C = 0;
const all = () => ['lib', 'app', ...JSON.parse(fs.readFileSync(path.join(root, 'app/data.json'))).flatMap((x) => x.s.map((s) => s.id))];
if (L[0] === 'common') { // 세 묶음 넘게 나오는 글귀는 lib 사전에 먼저
  const n = {}; for (const k of all()) { const s = new Set(); for (const f of files(root, k)) run(f, fs.readFileSync(path.join(root, f), 'utf8'), (t) => { s.add(t); return null; }); s.forEach((t) => { n[t] = (n[t] || 0) + 1; }); }
  const D = load(root, lang, 'lib'), T = Object.keys(n).filter((t) => n[t] >= 3 && D(t) == null).sort(); T.forEach((t, i) => console.log(`${i + 1}|${t}`)); fs.writeFileSync(path.join(dir, 'lib.todo.json'), JSON.stringify(T)); process.exit(0);
}
for (const k of L[0] === 'all' ? all() : L) {
  const D = load(root, lang, k), O = own(root, lang, k), T = [], seen = new Set(); if (!q) console.log('@' + k);
  for (const f of files(root, k)) run(f, fs.readFileSync(path.join(root, f), 'utf8'), (s, i) => { if (D(s) != null && s.length < 3 && k !== 'lib' && !q && !seen.has(s) && O(s) == null) { seen.add(s); console.log(`·${s}=${D(s)}`); } if (D(s) != null || seen.has(s)) return null; seen.add(s); T.push(s); const ex = i.ex.map((e) => (e.length > 30 ? e.slice(0, 28) + '…' : e).replace(/\n/g, ' ')).join(' ; '); if (!q) console.log(`${T.length}|${s.replace(/\n/g, '\\n')}${i.ctx && i.ctx !== 'html' ? '  «' + i.ctx + '»' : ''}${ex ? '  ‹' + ex + '›' : ''}`); return null; });
  fs.writeFileSync(path.join(dir, k + '.todo.json'), JSON.stringify(T)); N += T.length; C += T.join('').length;
}
if (q) console.log(N, C);
