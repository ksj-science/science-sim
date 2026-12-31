// 아이콘 PNG 만들기: node app/android/icon.mjs <출력 res 폴더> (둥근 옛 아이콘 + 안드로이드 8부터 쓰는 두 겹 아이콘의 앞 그림)
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const out = process.argv[2], b = await chromium.launch();
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) for (const [f, n, s] of [['icon.html', 'ic_launcher', 48 * k], ['icon-fg.html', 'ic_fg', 108 * k]]) {
  const p = await b.newPage({ viewport: { width: s, height: s } }); await p.goto(new URL(f, import.meta.url).href); fs.mkdirSync(`${out}/mipmap-${d}`, { recursive: true }); await p.screenshot({ path: `${out}/mipmap-${d}/${n}.png`, omitBackground: true }); await p.close(); }
await b.close();
