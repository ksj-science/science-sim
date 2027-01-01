#!/usr/bin/env node
/* 시작 화면 그림 만들기: 저장소 폴더에서 python3 -m http.server 8100 을 띄운 뒤 node tools/scenes/render.mjs <나올 폴더> [장면 이름 …] */
import { createRequire } from 'module'; import fs from 'node:fs'; let pw; for (const d of [import.meta.url, '/opt/', '/opt/node-tools/node_modules/']) { try { pw = createRequire(d)('playwright'); break; } catch { /* 다음 */ } }
const [out, ...pick] = process.argv.slice(2), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('오류', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
await p.goto(`http://localhost:${process.env.PORT || 8100}/tools/scenes/index.html`); await p.waitForFunction('window.ok', null, { timeout: 15000 }); fs.mkdirSync(out, { recursive: true });
for (const n of pick.length ? pick : await p.evaluate('names')) fs.writeFileSync(`${out}/${n}.png`, Buffer.from((await p.evaluate((q) => window.draw(q), n)).split(',')[1], 'base64')); await b.close();
