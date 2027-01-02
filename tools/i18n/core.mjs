// 앱 번역 공통: 소스(.js·.html·.json)에서 한글 글귀를 뽑고, 사전(app/i18n/<말>/*.json)의 글로 바꾼 사본을 만든다.
//   js.low(정규식): 자리표 앞 글이 여기에 맞으면 넣는 값의 첫 글자를 소문자로(__lc — app/i18n/fit.js). 영어에서 이름표 낱말이 문장 가운데에 들어갈 때.
//   글귀 = 문자열·템플릿 안에서 블록 태그로 끊은 한 토막. ${식}은 {0}, {1}…로 적는다. 번역에서는 {0+6}(더하기)·{=식}(식 바꿔 쓰기)도 된다. 사전 열쇠는 한국어 글귀 그대로.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const req = createRequire(import.meta.url); let ts; try { ts = req('typescript'); } catch (_) { ts = req(execSync('npm root -g').toString().trim() + '/typescript'); }
export const KO = /[가-힣ㄱ-ㅎ]/;
const INL = /^<\/?(b|i|em|strong|sub|sup|br|u|small)(\s*\/?)>$/i;
/** 글(자리표는 \u0001번호\u0002)을 토막으로: [{a, b, k}] — a~b가 바꿀 범위, k가 열쇠, map이 자리표 번호 */
export function cut(s) {
  const out = [], add = (a, b) => { let t = s.slice(a, b); if (!KO.test(t)) return; const l = t.match(/^(\s|\\n|<br\s*\/?>)*/)[0].length; a += l; t = t.slice(l); t = t.replace(/(\s|\\n|<br\s*\/?>)*$/, ''); b = a + t.length; const map = []; const k = t.replace(/\u0001(\d+)\u0002/g, (_, n) => { map.push(+n); return `{${map.length - 1}}`; }); out.push({ a, b, k, map }); };
  const re = /<\/?[a-zA-Z](?:[^<>"']|"[^"]*"|'[^']*')*>/g; let m, p = 0;
  while ((m = re.exec(s))) { if (INL.test(m[0])) continue; add(p, m.index); p = m.index + m[0].length; if (KO.test(m[0])) { const r2 = /(=\s*")([^"]*)"|(=\s*')([^']*)'/g; let q; while ((q = r2.exec(m[0]))) { const v = q[2] ?? q[4], o = m.index + q.index + (q[1] ?? q[3]).length; add(o, o + v.length); } } }
  add(p, s.length); return out;
}
/** 문자열 리터럴의 실제 글 → 소스에 넣을 글 */
const esc = (s, q) => { s = s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\u2028/g, '\\u2028'); return q === '`' ? s.replace(/`/g, '\\`').replace(/\$\{/g, '\\${') : s.split(q).join('\\' + q); };
/** JS 훑기. tr(k, 정보) → 번역 또는 null(그대로). 돌려주는 값은 바뀐 소스 */
export function js(src, tr, file = 'x.js') {
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS), ed = [], K = ts.SyntaxKind;
  const ctx = (n) => { let p = n.parent; if (p && ts.isParenthesizedExpression(p)) p = p.parent; if (p && ts.isPropertyAccessExpression(p) && p.expression === n && ts.isCallExpression(p.parent)) return '.' + p.name.text + '(' + p.parent.arguments.map((a) => a.getText(sf)).join(',').slice(0, 20) + ')'; if (p && ts.isBinaryExpression(p) && /[=!]==?/.test(p.operatorToken.getText(sf))) return '=='; if (p && ts.isBinaryExpression(p) && p.operatorToken.kind === K.PlusToken) return '+'; if (p && ts.isPropertyAssignment(p) && p.name === n) return 'key'; if (p && ts.isElementAccessExpression(p)) return 'key'; if (p && ts.isCaseClause(p)) return '=='; return ''; };
  const text = (s, ex, n) => { if (/\b(vec[234]|gl_[A-Z]\w+|uniform|varying)\b/.test(s)) return s; /* 셰이더 */ let r = '', p = 0; for (const c of cut(s)) { const t = tr(c.k, { ctx: ctx(n), ex: c.map.map((i) => ex[i]), line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 }); r += s.slice(p, c.a) + (t == null ? s.slice(c.a, c.b) : t.replace(/\{=([^}]+)\}/g, '\u0001=$1\u0002').replace(/\{(\d+)(\+\d+)?\}/g, (_, i, p, at, all) => { if (!p && js.low && js.low.test(all.slice(0, at))) p = '~';  if (c.map[i] == null) throw new Error(`자리표 {${i}} 없음: ${c.k}`); return `\u0001${c.map[i]}${p || ''}\u0002`; })); p = c.b; } return r + s.slice(p); };
  const sub = (n) => { // 노드 안쪽(식)을 번역한 소스
    const at = ed.length, a = n.getStart(sf), b = n.end; walk(n); const mine = ed.splice(at); return apply(src.slice(a, b), mine, a); };
  const apply = (s, e, o = 0) => { e.sort((x, y) => y.a - x.a); for (const q of e) s = s.slice(0, q.a - o) + q.t + s.slice(q.b - o); return s; };
  function walk(n) {
    if (ts.isStringLiteral(n) || n.kind === K.NoSubstitutionTemplateLiteral) { if (KO.test(n.text) && !ts.isImportDeclaration(n.parent)) { const q = src[n.getStart(sf)], t = text(n.text, [], n); if (/\u0001/.test(t)) throw new Error(`{=식}은 템플릿 글에서만: ${n.text}`); if (t !== n.text) ed.push({ a: n.getStart(sf), b: n.end, t: q + esc(t, q) + q }); } return; }
    if (ts.isTemplateExpression(n)) { const ex = [], raw = []; let s = n.head.text; n.templateSpans.forEach((p, i) => { raw.push(p.expression.getText(sf)); s += `\u0001${i}\u0002` + p.literal.text; }); if (!KO.test(s) && !KO.test(n.getText(sf))) return; const tagged = ts.isTaggedTemplateExpression(n.parent); n.templateSpans.forEach((p) => ex.push(sub(p.expression))); const t = tagged ? s : text(s, raw, n); ed.push({ a: n.getStart(sf), b: n.end, t: '`' + t.split(/\u0001(\d+(?:\+\d+|~)?|=[^\u0002]+)\u0002/).map((v, i) => { if (!(i % 2)) return esc(v, '`'); if (v[0] === '=') return '${' + v.slice(1) + '}'; if (v.endsWith('~')) return '${__lc(' + ex[+v.slice(0, -1)] + ')}'; const [n, p] = v.split('+'); return '${' + (p ? `(${ex[n]}) + ${p}` : ex[n]) + '}'; }).join('') + '`' }); return; }
    if (ts.isIdentifier(n) && KO.test(n.text)) { const p = n.parent, t = () => tr(n.text, { ctx: 'key', ex: [], line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 }); if (ts.isPropertyAssignment(p) && p.name === n) { const v = t(); if (v != null) ed.push({ a: n.getStart(sf), b: n.end, t: JSON.stringify(v) }); } else if (ts.isPropertyAccessExpression(p) && p.name === n) { const v = t(); if (v != null) { const d = p.questionDotToken ? '?.' : ''; ed.push({ a: p.expression.end, b: n.end, t: `${d}[${JSON.stringify(v)}]` }); } } else console.log('한글 식별자', file, n.text); return; }
    if (n.kind === K.RegularExpressionLiteral && KO.test(n.text)) { const v = tr('re:' + n.text, { ctx: 'regex', ex: [], line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 }); if (v != null) ed.push({ a: n.getStart(sf), b: n.end, t: v }); return; }
    if (ts.isCallExpression(n) && /^console\./.test(n.expression.getText(sf))) return;
    ts.forEachChild(n, walk);
  }
  walk(sf); return apply(src, ed);
}
/** HTML: 글·속성, <script> 안은 js */
export function html(src, tr, file) { const P = []; let s = src.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, (m) => { const h = m.match(/^<[^>]*>/)[0]; if (/^<script/.test(h) && !/importmap|json/.test(h) && KO.test(m)) { const e = m.lastIndexOf('<'); m = h + js(m.slice(h.length, e), tr, file) + m.slice(e); } P.push(m); return `<\u0003${P.length - 1}>`; }); let r = '', p = 0; for (const c of cut(s.replace(/<\u0003/g, '<x'))) { const k = c.k, t = tr(k, { ctx: 'html', ex: [], line: 0 }); r += s.slice(p, c.a) + (t ?? s.slice(c.a, c.b)); p = c.b; } s = r + s.slice(p); return s.replace(/<\u0003(\d+)>/g, (_, i) => P[i]).replace(/<html lang="ko"/, '<html lang="' + (html.lang || 'ko') + '"'); }
/** JSON: 모든 글 값과 열쇠 */
export function json(src, tr) { const f = (v) => typeof v === 'string' ? (KO.test(v) ? (() => { let r = '', p = 0; for (const c of cut(v)) { r += v.slice(p, c.a) + (tr(c.k, { ctx: 'json', ex: [] }) ?? v.slice(c.a, c.b)); p = c.b; } return r + v.slice(p); })() : v) : Array.isArray(v) ? v.map(f) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [f(k), f(x)])) : v; return JSON.stringify(f(JSON.parse(src))); }
export const run = (file, src, tr) => (/\.m?js$/.test(file) ? js(src, tr, file) : /\.html$/.test(file) ? html(src, tr, file) : /\.json$/.test(file) ? json(src, tr) : src);
