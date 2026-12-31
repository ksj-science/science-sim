#!/usr/bin/env node
/* 앱 지도의 섬 그림 만들기: 저장소 폴더에서 python3 -m http.server 8100 을 띄운 뒤 node tools/islands/render.mjs [학년+대단원 …](예: 2Ⅲ, 없으면 모두)
 *   app/img/isl/<학년>-<번호>.webp(780px 너비)와 app/isl.json(높이·역 자리)을 만든다. 역 수가 바뀌면 다시 만들 것 */
import { createRequire } from 'module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { PLAN } from './plan.js';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), D = JSON.parse(fs.readFileSync(path.join(root, 'app/data.json'))), J = path.join(root, 'app/isl.json'), out = fs.existsSync(J) ? JSON.parse(fs.readFileSync(J)) : {}, pick = process.argv.slice(2);
fs.mkdirSync(path.join(root, 'app/img/isl'), { recursive: true }); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('오류', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 200)));
await p.goto(`http://localhost:${process.env.PORT || 8100}/tools/islands/index.html`); await p.waitForFunction('window.ready');
for (const g of [1, 2, 3]) for (const [i, x] of D.filter((q) => q.g === g).entries()) { const k = g + x.r; if (pick.length && !pick.includes(k)) continue; const r = await p.evaluate((o) => window.draw(o, 2), { n: x.s.length, seed: g * 10 + i + 1, ...PLAN[k] }), f = `${g}-${i + 1}`; fs.writeFileSync(path.join(root, `app/img/isl/${f}.webp`), Buffer.from(r.url.split(',')[1], 'base64')); out[k] = { f, h: r.h, st: r.st, b: r.base }; console.log(k, x.n, r.h, Math.round(r.url.length / 1370) + 'KB'); }
await b.close(); fs.writeFileSync(J, JSON.stringify(out));
