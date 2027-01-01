#!/usr/bin/env node
/* 시작 화면 그림 만들기: 저장소 폴더에서 python3 -m http.server 8100 을 띄운 뒤 node tools/scenes/render.mjs [단원ID …](없으면 모두)
 *   app/img/start/<단원ID>.webp(820×820)를 만든다. 저장소에는 코드만 두고 그림은 올리지 않음 */
import { createRequire } from 'module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
let pw; for (const d of [import.meta.url, '/opt/', '/opt/node-tools/node_modules/']) { try { pw = createRequire(d)('playwright'); break; } catch { /* 다음 */ } }
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../app/img/start'), pick = process.argv.slice(2), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] }); fs.mkdirSync(out, { recursive: true });
const open = async () => { const p = await b.newPage(); p.on('requestfailed', (q) => console.log('없음', q.url())); p.on('pageerror', (e) => console.log('오류', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300))); await p.goto(`http://localhost:${process.env.PORT || 8100}/tools/scenes/index.html`); await p.waitForFunction('window.ok', null, { timeout: 12000 }); return p; };
const p0 = await open(), todo = pick.length ? pick : await p0.evaluate('names'), N = +(process.env.N || 3);
await Promise.all(Array.from({ length: Math.min(N, todo.length) }, async (_, i) => { const p = i ? await open() : p0; while (todo.length) { const n = todo.shift(); try { fs.writeFileSync(`${out}/${n}.webp`, Buffer.from((await p.evaluate((q) => window.draw(q), n)).split(',')[1], 'base64')); } catch (e) { console.log(n, e.message.slice(0, 300)); } } })); await b.close();
