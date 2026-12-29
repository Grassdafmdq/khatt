// Schriften laden, Wörter mit HarfBuzz in Umrisse verwandeln, Kaschida (Dehnung) einsetzen.
import * as hb from '../vendor/hb.js';
import { kufiWord, outline } from './kufi.js';

export const STYLES = [
  { id: 'thuluth', name: 'Thuluth', ar: 'ثلث', note: 'Die Königin der Schriften, für Moscheen und Titel', bold: .02, space: .16 },
  { id: 'naskh', name: 'Naskh', ar: 'نسخ', note: 'Klare Buchschrift', space: .2 },
  { id: 'ruqaa', name: 'Ruqʿa', ar: 'رقعة', note: 'Schnelle Alltagsschrift, kurz und kräftig', space: .16 },
  { id: 'nastaliq', name: 'Nastaliq', ar: 'نستعليق', note: 'Hängende persische Schrift', space: .1, kash: 0 },
  { id: 'kufi-alt', name: 'Altes Kufi', ar: 'كوفي', note: 'Schrift der ersten Handschriften', space: .12 },
  { id: 'kufi-neu', name: 'Neues Kufi', ar: 'كوفي', note: 'Schlicht und geometrisch', space: .16, wght: 700 },
  { id: 'quadrat', name: 'Quadrat-Kufi', ar: 'مربع', note: 'Nur rechte Winkel, ohne Punkte, wie auf Kacheln', space: 1 / 3 },
  { id: 'andalusi', name: 'Andalusisch', ar: 'أندلسي', note: 'Kufi mit verschlungenen Spitzen', bold: .012, space: .2 },
  { id: 'maschq', name: 'Maschq', ar: 'مشق', note: 'Lang gezogene frühe Schrift', space: .2 },
  { id: 'schwung', name: 'Schwungschrift', ar: 'سهل', note: 'Weit geneigt, mit großen Bögen', bold: .012, space: .1 },
  { id: 'sahel', name: 'Sahel', ar: 'سوداني', note: 'Kantiger Stil aus Westafrika', space: .14 },
  { id: 'plakat', name: 'Plakat', ar: 'إعلان', note: 'Schwerer Pinsel der Filmplakate', space: .14 },
  { id: 'fraktur', name: 'Fraktur', ar: 'فراكتور', note: 'Arabisch trifft deutsche Fraktur', space: .14, kash: 0 },
];
export const styleOf = id => STYLES.find(s => s.id === id) || STYLES[0];

const fonts = {}, cache = new Map();
export async function loadFont(id) {
  if (id === 'quadrat' || fonts[id]) return;
  const r = await fetch(new URL(`../fonts/${id}.ttf`, import.meta.url)); if (!r.ok) throw new Error('Schrift ' + id + ' fehlt');
  addFont(id, await r.arrayBuffer());
}
export const hasFont = id => id === 'quadrat' || !!fonts[id];
export function addFont(id, buf) {
  const face = new hb.Face(new hb.Blob(buf)), font = new hb.Font(face), s = styleOf(id); if (s.wght) font.setVariations([new hb.Variation('wght', s.wght)]);
  fonts[id] = { font, upem: face.upem, glyph: new Map() };
}

const lerp = (a, b, t) => a + (b - a) * t;
function split(c, p0, n, out) { // cubic in n equal parts
  let [x0, y0] = p0, [x1, y1, x2, y2, x3, y3] = c;
  for (let k = n; k > 1; k--) {
    const t = 1 / k, ax = lerp(x0, x1, t), ay = lerp(y0, y1, t), bx = lerp(x1, x2, t), by = lerp(y1, y2, t), cx = lerp(x2, x3, t), cy = lerp(y2, y3, t);
    const dx = lerp(ax, bx, t), dy = lerp(ay, by, t), ex = lerp(bx, cx, t), ey = lerp(by, cy, t), fx = lerp(dx, ex, t), fy = lerp(dy, ey, t);
    out.push([ax, ay, dx, dy, fx, fy]); x0 = fx; y0 = fy; x1 = ex; y1 = ey; x2 = cx; y2 = cy;
  }
  out.push([x1, y1, x2, y2, x3, y3]);
}
const STEP = .14; // longest piece, in em, so that bending stays smooth
function glyph(f, id) {
  if (f.glyph.has(id)) return f.glyph.get(id);
  const u = f.upem, cs = []; let c, x = 0, y = 0;
  const line = (X, Y) => { const n = Math.max(1, Math.ceil(Math.hypot(X - x, Y - y) / STEP)); split([lerp(x, X, 1 / 3), lerp(y, Y, 1 / 3), lerp(x, X, 2 / 3), lerp(y, Y, 2 / 3), X, Y], [x, y], n, c.c); x = X; y = Y; };
  for (const { type, values } of f.font.glyphToJson(id)) {
    const v = values.map((q, i) => i % 2 ? -q / u : q / u);
    if (type === 'M') { c = { s: [v[0], v[1]], c: [] }; cs.push(c); [x, y] = v; } else if (type === 'L') line(v[0], v[1]);
    else if (type === 'Q' || type === 'C') {
      const k = type === 'C' ? v : [lerp(x, v[0], 2 / 3), lerp(y, v[1], 2 / 3), lerp(v[2], v[0], 2 / 3), lerp(v[3], v[1], 2 / 3), v[2], v[3]];
      const n = Math.max(1, Math.ceil((Math.hypot(k[0] - x, k[1] - y) + Math.hypot(k[2] - k[0], k[3] - k[1]) + Math.hypot(k[4] - k[2], k[5] - k[3])) / STEP / 1.3)); split(k, [x, y], n, c.c); [x, y] = k.slice(4);
    } else if (type === 'Z' && c && (Math.abs(x - c.s[0]) + Math.abs(y - c.s[1]) > 1e-4)) line(...c.s);
  }
  f.glyph.set(id, cs); return cs;
}
/** {adv, cs:[contours], x0,x1,y0,y1} in em, y down, baseline 0 */
export function shapeWord(style, word) {
  const key = style + '|' + word; if (cache.has(key)) return cache.get(key);
  const cs = []; let adv = 0, ok = true;
  if (style === 'quadrat') {
    const k = kufiWord(word), U = 1 / 6; adv = k.w * U; ok = k.w > 0 && k.cells.length > 0;
    for (const loop of outline(k.cells)) { const p = loop.map(([a, b]) => [a * U, b * U]), c = { s: p[0], c: [] }; p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / U)); split([lerp(a[0], b[0], 1 / 3), lerp(a[1], b[1], 1 / 3), lerp(a[0], b[0], 2 / 3), lerp(a[1], b[1], 2 / 3), b[0], b[1]], a, n, c.c); }); cs.push(c); }
  } else {
    const f = fonts[style], b = new hb.Buffer(); b.addText(word.replace(/ٱ/g, 'ا')); b.guessSegmentProperties(); hb.shape(f.font, b); const I = b.getGlyphInfos(), P = b.getGlyphPositions(); let y = 0;
    I.forEach((g, i) => {
      if (!g.codepoint) { ok = false; return; } const p = P[i], ox = adv + p.xOffset / f.upem, oy = y - p.yOffset / f.upem;
      for (const c of glyph(f, g.codepoint)) cs.push({ s: [c.s[0] + ox, c.s[1] + oy], c: c.c.map(q => [q[0] + ox, q[1] + oy, q[2] + ox, q[3] + oy, q[4] + ox, q[5] + oy]) });
      adv += p.xAdvance / f.upem; y -= p.yAdvance / f.upem;
    });
  }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const see = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
  for (const c of cs) { see(...c.s); for (const q of c.c) see(q[4], q[5]); }
  if (x0 > x1) x0 = x1 = y0 = y1 = 0;
  const r = { adv, cs, x0, x1, y0, y1, ok: ok && cs.length > 0 }; if (cache.size > 4000) cache.clear(); cache.set(key, r); return r;
}

/** groups of contours that hang together: joined letters, single dots, single vowel signs */
export function comps(w) {
  if (w.comps) return w.comps; const n = w.cs.length, P = w.cs.map(c => [c.s, ...c.c.map(q => [q[4], q[5]])]), B = P.map(p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }), up = [...Array(n).keys()], root = i => up[i] === i ? i : (up[i] = root(up[i]));
  const inside = ([x, y], p) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; }, E = .004;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (root(i) === root(j)) continue; const a = B[i], b = B[j]; if (a[0] > b[2] + E || b[0] > a[2] + E || a[1] > b[3] + E || b[1] > a[3] + E) continue; if (P[i].some(q => inside(q, P[j])) || P[j].some(q => inside(q, P[i])) || P[i].some(q => P[j].some(k => Math.hypot(q[0] - k[0], q[1] - k[1]) < .012))) up[root(j)] = root(i); }
  const m = new Map(); for (let i = 0; i < n; i++) (m.get(root(i)) || m.set(root(i), []).get(root(i))).push(w.cs[i]); return w.comps = [...m.values()];
}

const MARK = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e8\u06ea-\u06ed]/, NOJOIN = new Set('اأإآٱدذرزوؤةىءژڑڈے');
export const strip = t => t.replace(new RegExp(MARK.source, 'g'), '').replace(/ـ/g, '');
/** places for a kashida: [index after which it goes, weight] best first */
export function slots(word, all) {
  const L = []; for (let i = 0; i < word.length; i++) { if (MARK.test(word[i]) || word[i] === 'ـ') { if (L.length) L[L.length - 1].end = i; } else L.push({ ch: word[i], end: i }); }
  if (!all && /^(و|ف|ب|ل|ت)?(ا|ٱ)?لله$/.test(strip(word))) return [];
  const out = [];
  for (let i = 0; i < L.length - 1; i++) {
    const a = L[i].ch, b = L[i + 1].ch, last = i === L.length - 2; if (NOJOIN.has(a) || !/[\u0620-\u06d3]/.test(a) || !/[\u0621-\u06d3]/.test(b) || b === 'ء') continue; if (a === 'ل' && /[اأإآٱ]/.test(b)) continue;
    let w = 1; if ('سشصض'.includes(a)) w = 6; else if (last && 'ةهدذ'.includes(b)) w = 5; else if ('اأإآكلطظ'.includes(b)) w = 4; else if (last) w = 3; else if ('بتثنيئ'.includes(a)) w = 1.6;
    if (i === 0 && a === 'ل') w *= .3; out.push([L[i].end, w + i * .05]);
  }
  return out.sort((a, b) => b[1] - a[1]);
}
/** word with k kashidas: mostly one long pull, a second one only when it gets very long */
export function pull(word, k, max = 7, all) {
  const s = slots(word, all); if (!k || !s.length) return word; const add = {}; let left = k;
  for (const [i] of s) { const n = Math.min(left, max); add[i] = n; left -= n; if (!left) break; }
  let o = ''; for (let i = 0; i < word.length; i++) { o += word[i]; if (add[i]) o += 'ـ'.repeat(add[i]); } return o;
}
const canPull = {};
export function pulls(style) { if (style in canPull) return canPull[style]; const s = styleOf(style); return canPull[style] = s.kash !== 0 && (style === 'quadrat' || shapeWord(style, 'سـم').ok); }
