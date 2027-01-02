#!/usr/bin/env node
// 번역 넣기: node tools/i18n/add.mjs <말> < 번역.txt  — "@묶음" 아래 "번호|번역"(번호는 마지막 list.mjs가 준 것). 자리표·태그·빠진 번호를 확인한다
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { KO } from './core.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), lang = process.argv[2], dir = path.join(root, 'app/i18n', lang); fs.mkdirSync(dir, { recursive: true });
let k, T, D, got, at = 0;   // 번호를 빼면 앞줄 다음 번호(10줄마다 번호를 적어 어긋남을 잡음)
 const bad = [], sig = (s, r) => (s.match(r) || []).sort().join(), end = () => { if (!k) return; const miss = T.map((_, i) => i).filter((i) => !got.has(i)); if (miss.length) bad.push(`@${k} 빠짐 ${miss.map((i) => i + 1).join(' ')}`); fs.writeFileSync(path.join(dir, k + '.json'), JSON.stringify(D, null, 0).replace(/(?<!:)","/g, '",\n"') + '\n'); };
for (const l of fs.readFileSync(0, 'utf8').split('\n')) { if (!l.trim()) continue; if (l[0] === '@') { end(); k = l.slice(1).trim(); T = JSON.parse(fs.readFileSync(path.join(root, '.work/i18n', lang, k + '.todo.json'))); const p = path.join(dir, k + '.json'); D = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p)) : {}; got = new Set(); at = 0; continue; }
  const m0 = l.match(/^(\d+)\|(.*)$/), m = m0 || [0, at + 1, l]; if (m0 && m0[1] - 1 !== at) bad.push(`@${k} 순서 어긋남: ${m0[1]}번 자리에 ${at + 1}번째 줄`); at = +m[1]; if (!m || !T[m[1] - 1]) { bad.push('형식 ' + l); continue; } const s = T[m[1] - 1], t = m[2].replace(/\\n/g, '\n'); got.add(m[1] - 1); if (t === '-') continue; if (t === '~') { D[s] = ''; continue; } /* 단원마다 따로 */ D[s] = t;
  const ph = new Set(s.match(/\{\d+\}/g)), pt = new Set(t.replace(/\+\d+\}/g, '}').match(/\{\d+\}/g)); if (KO.test(t) || (!t.includes('{=') && [...ph].some((x) => !pt.has(x))) || [...pt].some((x) => !ph.has(x)) || sig(s, /<\/?[a-z]+/g) !== sig(t, /<\/?[a-z]+/g)) bad.push(`@${k} ${m[1]}| ${s} → ${t}`); }
end(); console.log(bad.join('\n') || '모두 좋음');
