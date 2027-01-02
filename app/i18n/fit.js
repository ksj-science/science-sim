/* 다른 말 사본에만 넣는 조각(tools/build-app.mjs): 물체에 붙이는 그림 글이 번역으로 길어져 그림 밖으로 나가면 글자를 줄여 맞춘다 */
{ const P = CanvasRenderingContext2D.prototype; for (const m of ['fillText', 'strokeText']) { const o = P[m]; P[m] = function (t, x, y, ...a) {
  if (this.canvas.isConnected || a.length || !/[A-Za-z]{3}/.test(t)) return o.call(this, t, x, y, ...a);
  const M = this.getTransform(), k = Math.hypot(M.a, M.b) || 1; if (Math.abs(M.b) > .01 * k) return o.call(this, t, x, y);
  const W = this.canvas.width, w = this.measureText(t).width * k, X = M.a * x + M.e, g = this.textAlign, pad = Math.min(W * .04, 12), room = g === 'center' ? 2 * (Math.min(X, W - X) - pad) : g === 'right' || g === 'end' ? X - pad : W - X - pad;
  if (w <= room || room < 20) return o.call(this, t, x, y);
  const f = this.font, s = Math.max(.35, room / w); this.font = f.replace(/([\d.]+)px/, (_, n) => (n * s).toFixed(2) + 'px'); o.call(this, t, x, y); this.font = f; }; } }
/* 문장 가운데에 들어간 이름표 낱말의 첫 글자를 소문자로(고유 이름은 그대로) */
window.__lc = (v) => (typeof v !== 'string' ? v : v.replace(/^((?:<[^>]+>)*)([A-Z])(?=([a-z]{2,}))/, (m, t, c, r) => (/^(Earth|Sun(day)?|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Polaris|Orion|Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpius|Sagittarius|Capricorn(us)?|Aquarius|Pisces|Pegasus|Aquila|Cassiopeia|Big|Little|Milky|Korean?|Japan|Hawaii|India|Africa|Antarctica|Australia|South|North|Eurasian?|Pacific|Atlantic|Philippine|Nazca|Pangaea|Mt|Gyeongju|Pohang|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December|Benedict|Biuret|Sudan|Bowman|Mendel|Ohm|Hubble|Sirius|Vega|Betelgeuse|Rigel|Deneb|Altair|Alpha|Proxima|Barnard|Lunar|Chuseok|Grade|Dad|Mom)$/.test(c + (lcWord(v.slice(t.length)))) ? t + c : t + c.toLowerCase())));
function lcWord(s) { return s.slice(1).match(/^[a-z]*/)[0]; }
