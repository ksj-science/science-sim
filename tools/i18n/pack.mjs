// 번역 묶음의 파일 목록과 사전. 사전: app/i18n/<말>/<묶음>.json(단원 것이 먼저, 없으면 lib.json)
import fs from 'node:fs'; import path from 'node:path';
const walk = (d, b = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), b) : [path.join(d, e.name)]));
export const files = (root, k) => (k === 'lib' ? fs.readdirSync(path.join(root, 'lib')).filter((f) => /\.js$/.test(f)).map((f) => 'lib/' + f) : k === 'app' ? ['app/index.html', 'app/app.js', 'app/data.json', 'app/field.json'] : walk(path.join(root, 'sims', k)).filter((f) => /\.(m?js|html|json)$/.test(f) && !/demo\.json$/.test(f)).map((f) => path.relative(root, f)));
const J = (p) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {});
export const load = (root, lang, k) => { const d = path.join(root, 'app/i18n', lang), a = J(path.join(d, k + '.json')), b = J(path.join(d, 'lib.json')); return (s) => a[s] ?? b[s] ?? null; };
export const own = (root, lang, k) => { const a = J(path.join(root, 'app/i18n', lang, k + '.json')); return (s) => a[s] ?? null; };
