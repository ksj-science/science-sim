#!/usr/bin/env node
// 사전 글 고치기: node tools/i18n/set.mjs en < 파일 — "묶음<탭>한국어 글귀<탭>번역" 한 줄에 하나(없는 글귀면 알려 줌)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../app/i18n', process.argv[2]), lib = JSON.parse(fs.readFileSync(path.join(dir, 'lib.json'), 'utf8'));
for (const l of fs.readFileSync(0, 'utf8').split('\n')) { if (!l.trim()) continue; const [k, a, b] = l.split('\t'), f = path.join(dir, k + '.json'), j = JSON.parse(fs.readFileSync(f, 'utf8')); if (b === undefined || !(a in j || a in lib)) { console.log('없음:', l); continue; } j[a] = b; fs.writeFileSync(f, '{' + Object.entries(j).map(([x, y]) => JSON.stringify(x) + ':' + JSON.stringify(y)).join(',\n') + '}\n'); }
