// Das Blatt: Hintergrund und Ebenen. Zeichnen auf Canvas, Treffer suchen, Ausgabe als SVG.
import { compose } from './layout.js';
import { styleOf, hasFont } from './text.js';
import { formOf, thumb } from './shapes.js';
import { ornament, ornKey, bounds, pattern } from './ornaments.js';
import { inkOf, paperOf, ebru, brush, pathOf, copies, strokePath } from './paint.js';

export const SIZES = [['quadrat', 'Quadrat', 1000, 1000], ['45', 'Beitrag 4:5', 1000, 1250], ['916', 'Story 9:16', 1000, 1778], ['169', 'Bildschirm 16:9', 1600, 900], ['band', 'Banner', 1800, 700], ['a4h', 'A4 hoch', 1000, 1414], ['a4q', 'A4 quer', 1414, 1000], ['23', 'Poster 2:3', 1000, 1500], ['karte', 'Visitenkarte', 1500, 900], ['zeichen', 'Lesezeichen', 600, 1800]];
export const TXT = { text: '', style: 'thuluth', form: 'istif', comp: 'auto', lines: 0, kash: .5, dense: .5, seed: 1, weight: 0, orn: 'gold', frame: 'none', fill: 'none', marks: true, custom: null, edits: {}, split: false, raw: false };
export const LAYOUT = ['text', 'style', 'form', 'comp', 'lines', 'kash', 'dense', 'seed', 'marks', 'custom', 'split', 'fill', 'raw'];
export const BLENDS = [['', 'Normal'], ['multiply', 'Abdunkeln'], ['screen', 'Aufhellen'], ['overlay', 'Verstärken']];
let count = 0; export const uid = () => Date.now().toString(36) + (count++ % 1296).toString(36);
export const layer = (kind, p) => ({ id: uid(), kind, x: 500, y: 500, s: 1, r: 0, op: 1, ink: 'schwarz', ...p, ...(kind === 'text' ? { t: { ...TXT, ...p.t } } : {}) });

// ---------- images ----------
export const assets = new Map(); // id -> { src, el }
const monos = new Map(), mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
/** a photographed page turned into ink: dark becomes opaque, light becomes clear */
function mono(id, thr) {
  const k = id + thr; if (monos.has(k)) return monos.get(k); const el = assets.get(id).el, c = mk(el.naturalWidth || el.width, el.naturalHeight || el.height), x = c.getContext('2d'); x.drawImage(el, 0, 0); const im = x.getImageData(0, 0, c.width, c.height), a = im.data, lo = thr - .16, hi = thr + .16;
  for (let i = 0; i < a.length; i += 4) { const l = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / 255; a[i + 3] *= 1 - Math.max(0, Math.min(1, (l - lo) / (hi - lo))); a[i] = a[i + 1] = a[i + 2] = 0; }
  x.putImageData(im, 0, 0); if (monos.size > 6) monos.clear(); monos.set(k, c); return c;
}

// ---------- geometry ----------
const keys = new WeakMap(), scenes = new Map(), EMPTY = { pieces: [], deco: [], shape: '' };
export function scene(t) { let k = keys.get(t); if (!k) keys.set(t, k = JSON.stringify([...LAYOUT, 'quick'].map(f => t[f]))); let s = scenes.get(k); if (!s) { if (!hasFont(t.style)) return EMPTY; if (scenes.size > 90) scenes.delete(scenes.keys().next().value); scenes.set(k, s = compose(t)); } return s; }
export const edited = t => { const sc = scene(t), out = []; for (const p of sc.pieces) { const e = t.edits?.[p.id]; if (!e?.hide) out.push({ p, e, id: String(p.id) }); } for (const [id, e] of Object.entries(t.edits || {})) if (e.src !== undefined && !e.hide) { const p = sc.pieces.find(q => String(q.id) === String(e.src)); if (p) out.push({ p, e, id }); } return out; };
/** matrix that puts the middle [u, v] on [x, y] */
const about = (u, v, x, y, sx, sy, r) => { const c = Math.cos(r), n = Math.sin(r), a = c * sx, b = n * sx, d = -n * sy, e = c * sy; return [a, b, d, e, x - a * u - d * v, y - b * u - e * v]; }, RAD = Math.PI / 180;
export const mat = L => about(500, 500, L.x, L.y, L.s * (L.kx || 1) * (L.mx ? -1 : 1), L.s * (L.my ? -1 : 1), (L.r || 0) * RAD);
export const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const invert = m => { const D = m[0] * m[3] - m[1] * m[2]; return [m[3] / D, -m[1] / D, -m[2] / D, m[0] / D, (m[2] * m[5] - m[3] * m[4]) / D, (m[1] * m[4] - m[0] * m[5]) / D]; };
export const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
/** copies of a layer on the sheet: { a: turn, fx, fy: mirrored about cx cy, dx, dy }; the first one is the layer itself */
export function repeats(L) {
  const q = L.rep, o = [{ a: 0 }]; if (!q?.k) return o; const n = Math.round(q.n || 2), m = Math.round(q.m || 2);
  if (q.k === 'kreis') return Array.from({ length: n }, (_, i) => ({ a: 360 * i / n, fx: q.zick && i % 2 }));
  if (q.k === 'ecken') return [{ a: 0 }, { a: 0, fx: 1 }, { a: 0, fx: 1, fy: 1 }, { a: 0, fy: 1 }]; if (q.k === 'seiten') return [{ a: 0 }, { a: 0, fx: 1 }]; if (q.k === 'oben') return [{ a: 0 }, { a: 0, fy: 1 }];
  const side = i => (i % 2 ? 1 : -1) * Math.ceil(i / 2); if (q.k === 'reihe') return Array.from({ length: n }, (_, i) => ({ a: 0, dx: side(i) * q.d, dy: side(i) * (q.e || 0) })); if (q.k === 'gitter') return Array.from({ length: n * m }, (_, i) => { const x = side(i % n), y = side(Math.floor(i / n)); return { a: 0, dx: x * q.d + (q.zick && y & 1 ? q.d / 2 : 0), dy: y * (q.e || q.d) }; }); return o;
}
const repMat = (L, { a, fx, fy, dx, dy }) => { const { cx = 500, cy = 500 } = L.rep || {}, c = Math.cos(a * RAD), n = Math.sin(a * RAD), x = fx ? -1 : 1, y = fy ? -1 : 1; return [c * x, n * x, -n * y, c * y, cx - c * x * cx + n * y * cy + (dx || 0), cy - n * x * cx - c * y * cy + (dy || 0)]; };
/** where the layer stands on the sheet, once for every copy */
export const mats = L => L.rep?.k ? repeats(L).map(q => mul(repMat(L, q), mat(L))) : [mat(L)];
/** the copies as layers of their own */
export const unrep = L => repeats(L).map((q, i) => { const { rep, ...l } = structuredClone(L), [x, y] = apply(repMat(L, q), L.x, L.y), odd = !q.fx !== !q.fy; return { ...l, id: i ? uid() : L.id, x, y, mx: q.fx ? !L.mx : L.mx, my: q.fy ? !L.my : L.my, r: (odd ? -(L.r || 0) : L.r || 0) + q.a }; });
const place = (p, e) => { if (!e) return null; const x = (p.x0 + p.x1) / 2, y = (p.y0 + p.y1) / 2; return about(x, y, x + (e.dx || 0), y + (e.dy || 0), e.s || 1, e.s || 1, (e.r || 0) * RAD); };
export const pieceBox = ({ p, e }) => { const m = place(p, e) || [1, 0, 0, 1, 0, 0]; return [[p.x0, p.y0], [p.x1, p.y0], [p.x1, p.y1], [p.x0, p.y1]].map(q => apply(m, ...q)); };
export const imgSize = L => { const m = Math.max(L.iw, L.ih); return [1000 * L.iw / m, 1000 * L.ih / m]; };
const span = l => l.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]), boxes = new WeakMap(), decoBox = new WeakMap(), ornBox = new Map();
/** extent in the layer's own units */
export function box(L) {
  if (L.kind === 'img') { const [w, h] = imgSize(L); return [500 - w / 2, 500 - h / 2, 500 + w / 2, 500 + h / 2]; }
  if (L.kind === 'orn') { const k = ornKey(L); if (ornBox.size > 600) ornBox.clear(); if (!ornBox.has(k)) { const p = ornament(L); if (!p.length) return [350, 350, 650, 650]; ornBox.set(k, bounds(p)); } return ornBox.get(k); }
  if (L.kind === 'pen') { if (!L.strokes.length) return [400, 400, 600, 600]; let b = boxes.get(L.strokes); if (!b) { b = span(L.strokes.flatMap(s => copies(s.sym).flatMap(([a, m]) => { const M = about(500, 500, 500, 500, m ? -1 : 1, 1, a * RAD); return s.p.flatMap(q => { const [x, y] = apply(M, q[0], q[1]), w = s.w / 2; return [[x - w, y - w], [x + w, y + w]]; }); }))); boxes.set(L.strokes, b); } return b; }
  const sc = scene(L.t); if (!sc.pieces.length) return [350, 420, 650, 580]; let b = boxes.get(L.t); if (b?.sc === sc) return b.b; const pts = edited(L.t).flatMap(pieceBox); let d = decoBox.get(sc); if (!d) decoBox.set(sc, d = sc.deco.length ? bounds(sc.deco) : []); if (d.length) pts.push([d[0], d[1]], [d[2], d[3]]); if (sc.shape && (L.t.frame === 'line' || L.t.frame === 'solid')) { const q = bounds([{ d: sc.shape, w: 48 }]); pts.push([q[0], q[1]], [q[2], q[3]]); } boxes.set(L.t, b = { sc, b: span(pts) }); return b.b;
}
export const corners = L => { const [a, b, c, d] = box(L), m = mat(L); return [[a, b], [c, b], [c, d], [a, d]].map(q => apply(m, ...q)); };
/** scale and move a layer so that it fills the box around cx, cy */
export function fit(L, [cx, cy, w, h]) { const [a, b, c, d] = box(L), s = Math.min(w / (c - a), h / (d - b)), M = mat({ ...L, x: 0, y: 0, s }), q = apply(M, (a + c) / 2, (b + d) / 2); return { ...L, s, x: cx - q[0], y: cy - q[1] }; }

/** what a layer consists of: { d, f: filled, w: line, ink, m } plus ring, solid and img */
function ops(L) {
  if (L.kind === 'orn') return ornament(L).map(p => ({ d: p.d, w: p.w, f: !p.w || p.f, ink: L.ink }));
  if (L.kind === 'pen') return L.strokes.flatMap(s => copies(s.sym).map(([a, m]) => ({ d: strokePath(s), f: 1, w: 1.6, ink: s.c, m: a || m ? about(500, 500, 500, 500, m ? -1 : 1, 1, a * RAD) : null })));
  if (L.kind === 'img') return assets.get(L.asset)?.el ? [{ img: L, ink: L.ink }] : [];
  const t = L.t, sc = scene(t), out = [], b = (styleOf(t.style).bold || 0) + (t.weight || 0) * .055, body = edited(t).map(({ p, e }) => ({ d: p.d, f: 1, w: b * p.em, ink: e?.c || L.ink, m: place(p, e) })).concat(sc.deco.filter(d => d.k !== 'orn').map(d => ({ d: d.d, f: 1, ink: L.ink })));
  if (sc.shape && t.frame === 'solid') out.push({ solid: sc.shape, holes: body, ink: L.ink }); else { if (sc.shape && t.frame === 'line') out.push({ ring: sc.shape, ink: L.ink }); out.push(...body); }
  for (const d of sc.deco) if (d.k === 'orn') out.push({ d: d.d, f: 1, ink: t.orn }); return out;
}

// ---------- canvas ----------
const pool = []; const take = c => { const w = c.canvas.width, h = c.canvas.height, i = pool.findIndex(t => t.canvas.width === w && t.canvas.height === h); let x; if (i >= 0) { x = pool.splice(i, 1)[0]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.shadowColor = 'transparent'; x.clearRect(0, 0, w, h); } else x = mk(w, h).getContext('2d'); x.lineJoin = x.lineCap = 'round'; return x; }, give = x => { if (pool.length < 5 && x.canvas.width < 2000) pool.push(x); else x.canvas.width = 0; };
const stamp = (c, t) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t.canvas, 0, 0); c.restore(); };
function drawOp(c, o, g, col) {
  c.save(); if (o.m) c.transform(...o.m); const fill = col || brush(c, inkOf(o.ink)); c.fillStyle = c.strokeStyle = fill; c.lineJoin = 'round';
  if (o.img) picture(c, o.img, g, col);
  else if (o.solid) { const x = take(c); x.setTransform(c.getTransform()); x.fillStyle = x.strokeStyle = fill; const S = pathOf(o.solid); x.lineWidth = 48 + g; x.stroke(S); x.fill(S); if (!g) { x.globalCompositeOperation = 'destination-out'; for (const h of o.holes) drawOp(x, h, 0, '#000'); } stamp(c, x); give(x); }
  else if (o.ring) { const x = take(c); x.setTransform(c.getTransform()); x.fillStyle = x.strokeStyle = fill; const S = pathOf(o.ring); x.lineWidth = 48 + g; x.stroke(S); x.globalCompositeOperation = 'destination-out'; x.lineWidth = Math.max(1, 37 - g); x.stroke(S); x.fill(S); stamp(c, x); give(x); }
  else { const q = pathOf(o.d), w = (o.w || 0) + g / (o.m ? Math.hypot(o.m[0], o.m[1]) : 1); if (o.f) c.fill(q); if (w > .1) { c.lineWidth = w; c.stroke(q); } }
  c.restore();
}
function picture(c, L, g, col) {
  const el = L.mono ? mono(L.asset, L.thr ?? .55) : assets.get(L.asset).el, [w, h] = imgSize(L), x0 = 500 - w / 2, y0 = 500 - h / 2; if (L.form) { c.save(); c.translate(x0, y0); c.scale(w / 1000, h / 1000); c.clip(pathOf(thumb(formOf(L.form)))); c.scale(1000 / w, 1000 / h); c.translate(-x0, -y0); }
  if (L.mono || col) { const x = take(c); x.setTransform(c.getTransform()); if (g) for (let i = 0; i < 24; i++) x.drawImage(el, x0 + g / 2 * Math.cos(i * Math.PI / 12), y0 + g / 2 * Math.sin(i * Math.PI / 12), w, h); x.drawImage(el, x0, y0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = col || brush(x, inkOf(L.ink)); x.fillRect(x0 - 400, y0 - 400, w + 800, h + 800); stamp(c, x); give(x); } else c.drawImage(el, x0, y0, w, h);
  if (L.form) c.restore();
}
const rubbed = (c, L) => { if (!L.er?.length) return; c.save(); c.globalCompositeOperation = 'destination-out'; c.strokeStyle = c.fillStyle = '#000'; c.lineCap = c.lineJoin = 'round'; for (const s of L.er) { c.lineWidth = s.w; c.beginPath(); s.p.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (s.p.length === 1) c.lineTo(s.p[0][0] + .01, s.p[0][1]); c.stroke(); } c.restore(); };
const body = (c, L, m, g, col) => { const M = mats(L), O = ops(L); for (const q of M) { c.setTransform(...m); c.transform(...q); for (const o of O) drawOp(c, o, g, col); } if (L.er?.length) for (const q of M) { c.setTransform(...m); c.transform(...q); rubbed(c, L); } };
export const plain = L => !L.er?.length && !(L.op < 1) && !L.bl && !Object.values(L.ef || {}).some(v => typeof v === 'number' && v > 0);

function drawLayer(c, L, kids, m) {
  if (plain(L) && !kids.length) { c.save(); body(c, L, m, 0); c.restore(); return; }
  const k = Math.hypot(m[0], m[1]), ef = L.ef || {}, M = take(c), used = [M]; body(M, L, m, 0); M.setTransform(1, 0, 0, 1, 0, 0);
  if (kids.length) { const all = take(c); used.push(all); for (const K of kids) drawLayer(all, K, [], m); M.globalCompositeOperation = 'source-atop'; M.drawImage(all.canvas, 0, 0); M.globalCompositeOperation = 'source-over'; }
  if (ef.bev > 0) { const I = take(c); used.push(I); I.fillRect(0, 0, I.canvas.width, I.canvas.height); I.globalCompositeOperation = 'destination-out'; I.drawImage(M.canvas, 0, 0); const d = (1.5 + 4.5 * ef.bev) * k; M.globalCompositeOperation = 'source-atop'; M.shadowBlur = d * 1.4; for (const [q, v] of [['rgba(0,0,0,.75)', -d], ['rgba(255,255,255,.95)', d]]) { M.shadowColor = q; M.shadowOffsetX = M.shadowOffsetY = v; M.drawImage(I.canvas, 0, 0); } M.shadowColor = 'transparent'; M.globalCompositeOperation = 'source-over'; }
  let A = M; if (ef.ol > 0) { A = take(c); used.push(A); body(A, L, m, 2 * ef.ol / L.s, brush(A, inkOf(ef.olc || 'weiss'))); stamp(A, M); A.setTransform(1, 0, 0, 1, 0, 0); }
  const mixed = L.op < 1 || L.bl, B = mixed && (ef.gl > 0 || ef.sh > 0) ? take(c) : null; if (B) used.push(B);
  const put = x => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); if (ef.gl > 0) { x.shadowColor = inkOf(ef.glc || 'gold').c; x.shadowBlur = (12 + 60 * ef.gl) * k; x.drawImage(A.canvas, 0, 0); x.drawImage(A.canvas, 0, 0); } if (ef.sh > 0) { x.shadowColor = `rgba(0,0,0,${.3 + .5 * ef.sh})`; x.shadowBlur = 34 * ef.sh * k; x.shadowOffsetX = 12 * ef.sh * k; x.shadowOffsetY = 20 * ef.sh * k; } x.drawImage(A.canvas, 0, 0); x.restore(); };
  if (B) put(B); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (mixed) { c.globalAlpha *= L.op ?? 1; c.globalCompositeOperation = L.bl || 'source-over'; } if (B) c.drawImage(B.canvas, 0, 0); else put(c); c.restore(); used.forEach(give);
}
const cover = (c, el, W, H) => { const w = el.naturalWidth || el.width, h = el.naturalHeight || el.height, s = Math.max(W / w, H / h); c.drawImage(el, (W - w * s) / 2, (H - h * s) / 2, w * s, h * s); };
function ground(c, d) {
  const { w: W, h: H, bg } = d, p = paperOf(bg.paper), ph = bg.photo && assets.get(bg.photo)?.el;
  if (ph) { cover(c, ph, W, H); if (bg.dim) { c.fillStyle = `rgba(0,0,0,${bg.dim})`; c.fillRect(0, 0, W, H); } } else if (p.e) cover(c, ebru(p), W, H); else if (p.r) { const g = c.createRadialGradient(W / 2, H * .46, 0, W / 2, H * .46, Math.hypot(W, H) * .56); p.r.forEach((q, i) => g.addColorStop(i / (p.r.length - 1), q)); c.fillStyle = g; c.fillRect(0, 0, W, H); } else if (p.c) { c.fillStyle = p.c; c.fillRect(0, 0, W, H); }
  if (bg.pat) { const q = pattern(bg.pat, W, H), P = pathOf(q.d); c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.globalAlpha = bg.pato ?? .14; const i = inkOf(bg.patc || 'gold'); c.fillStyle = c.strokeStyle = i.g ? i.g[1] : i.c; if (q.w) { c.lineWidth = q.w; c.stroke(P); } else c.fill(P); c.restore(); }
  if (bg.vig) { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .55); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${bg.vig * .8})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
}
/** groups: a layer with the clipped ones above it */
const groups = d => { const out = []; for (const L of d.layers) { if (L.clip && out.length) out[out.length - 1].kids.push(L); else out.push({ L, kids: [] }); } return out; };
/** only: ids to draw; part 'below' or 'above' the layer 'id', or 'it' alone */
export function render(c, d, m, o = {}) {
  c.lineJoin = 'round'; const g = groups(d), i = o.id ? g.findIndex(x => x.L.id === o.id || x.kids.some(k => k.id === o.id)) : -1;
  if (!o.bare && o.part !== 'it' && o.part !== 'above') { c.save(); c.setTransform(...m); ground(c, d); c.restore(); }
  g.forEach(({ L, kids }, n) => { if (L.hide || o.part === 'below' && n >= i || o.part === 'it' && n !== i || o.part === 'above' && n <= i) return; c.save(); if (o.ghost && L.id !== o.ghost) c.globalAlpha = .22; drawLayer(c, L, kids.filter(k => !k.hide), m); c.restore(); });
}
/** can the sheet be split into three pictures while one layer moves? */
export const splits = (d, id) => { const g = groups(d), i = g.findIndex(x => x.L.id === id || x.kids.some(k => k.id === id)); return g.slice(i + 1).every(x => !x.L.bl || x.L.hide); };

const probe = () => probe.c ||= mk(1, 1).getContext('2d');
/** topmost layer at a point of the sheet */
export function hitLayer(d, x, y, tol) {
  const c = probe(); let near = null, area = 1e18; for (let i = d.layers.length - 1; i >= 0; i--) {
    const L = d.layers[i]; if (L.hide || L.lock) continue; const [a, b, e, f] = box(L), t = tol / L.s, O = L.kind === 'img' ? null : ops(L); for (const m of mats(L)) { const q = apply(invert(m), x, y); if (q[0] < a - t || q[0] > e + t || q[1] < b - t || q[1] > f + t) continue;
    if (L.kind === 'img') return L.id; c.setTransform(1, 0, 0, 1, 0, 0); for (const o of O) { c.setTransform(...(o.m || [1, 0, 0, 1, 0, 0])); const P = pathOf(o.d || o.solid || o.ring); c.lineWidth = (o.w || (o.ring || o.solid ? 48 : 0)) + t; if ((o.f || o.solid) && c.isPointInPath(P, ...q) || c.isPointInStroke(P, ...q)) return L.id; }
    const A = (e - a) * (f - b) * L.s * L.s; if (!(L.kind === 'orn' && /^[rkug]-/.test(L.orn)) && A < area) { area = A; near = L.id; } }
  } return near;
}
export function hitPiece(L, x, y, tol) {
  const c = probe(), q = apply(invert(mat(L)), x, y); let best = null, bd = 1e9; for (const it of edited(L.t).reverse()) { c.setTransform(...(place(it.p, it.e) || [1, 0, 0, 1, 0, 0])); const P = pathOf(it.p.d); if (c.isPointInPath(P, ...q)) return it.id; c.lineWidth = tol * 2 / L.s / (it.e?.s || 1); if (c.isPointInStroke(P, ...q)) { const b = pieceBox(it), d = Math.hypot((b[0][0] + b[2][0]) / 2 - q[0], (b[0][1] + b[2][1]) / 2 - q[1]); if (d < bd) { bd = d; best = it.id; } } }
  if (best === null) for (const it of edited(L.t)) { const b = pieceBox(it), xs = b.map(v => v[0]), ys = b.map(v => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), A = (x1 - x0) * (y1 - y0); if (q[0] > x0 && q[0] < x1 && q[1] > y0 && q[1] < y1 && A < bd) { bd = A; best = it.id; } } return best;
}

// ---------- svg ----------
export function toSVG(d) {
  const defs = [], seen = new Map(), n = v => +v.toFixed(3); let id = 0; const M = m => `transform="matrix(${m.map(n).join(' ')})"`, W = d.w, H = d.h, full = `x="-3000" y="-3000" width="8000" height="8000"`;
  const col = i => { const k = inkOf(i); if (!k.g) return k.c; if (!seen.has(k.id)) { const u = 'g' + id++; seen.set(k.id, u); defs.push(`<linearGradient id="${u}" gradientUnits="userSpaceOnUse" x1="80" y1="60" x2="920" y2="940">${k.g.map((h, j) => `<stop offset="${n(j / (k.g.length - 1))}" stop-color="${h}"/>`).join('')}</linearGradient>`); } return `url(#${seen.get(k.id)})`; };
  const mask = (b, white) => { const u = 'm' + id++; defs.push(`<mask id="${u}" maskUnits="userSpaceOnUse" ${full}>${white ? `<rect ${full} fill="#fff"/>` : ''}${b}</mask>`); return `mask="url(#${u})"`; };
  const op = (o, g, c) => {
    const f = c || col(o.ink); let b;
    if (o.img) { const L = o.img, [w, h] = imgSize(L), el = L.mono ? mono(L.asset, L.thr ?? .55) : null, src = el ? tint(el, c || L.ink) : assets.get(L.asset).src; let k = ''; if (L.form) { const u = 'c' + id++; defs.push(`<clipPath id="${u}"><path transform="translate(${n(500 - w / 2)} ${n(500 - h / 2)}) scale(${n(w / 1000)} ${n(h / 1000)})" d="${thumb(formOf(L.form))}"/></clipPath>`); k = ` clip-path="url(#${u})"`; } return `<image x="${n(500 - w / 2)}" y="${n(500 - h / 2)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="none" href="${src}"${k}/>`; }
    if (o.solid) b = `<path d="${o.solid}" fill="${f}" stroke="${f}" stroke-width="${48 + g}" ${g ? '' : mask(o.holes.map(h => op(h, 0, '#000')).join(''), 1)}/>`;
    else if (o.ring) b = `<path d="${o.ring}" fill="none" stroke="${f}" stroke-width="${48 + g}" ${mask(`<path d="${o.ring}" fill="#000" stroke="#000" stroke-width="${Math.max(1, 37 - g)}" stroke-linejoin="round"/>`, 1)}/>`;
    else { const w = (o.w || 0) + g / (o.m ? Math.hypot(o.m[0], o.m[1]) : 1); b = `<path d="${o.d}" fill="${o.f ? f : 'none'}"${w > .1 ? ` stroke="${f}" stroke-width="${n(w)}"` : ''}/>`; }
    return o.m ? `<g ${M(o.m)}>${b}</g>` : b;
  };
  const tint = (el, i) => { const c = mk(el.width, el.height), x = c.getContext('2d'); x.drawImage(el, 0, 0); x.globalCompositeOperation = 'source-in'; x.scale(el.width / 1000, el.height / 1000); x.fillStyle = i[0] === '#' && i.length < 5 ? i : brush(x, inkOf(i)); x.fillRect(0, 0, 1000, 1000); return c.toDataURL('image/png'); };
  const inner = (L, g, c) => { const Q = mats(L); let k = ops(L).map(o => op(o, g, c)).join(''); if (Q.length > 1) { const u = 'r' + id++; defs.push(`<g id="${u}">${k}</g>`); k = `<use href="#${u}"/>`; } let b = Q.map(q => `<g ${M(q)} stroke-linejoin="round" stroke-linecap="round">${k}</g>`).join(''); if (L.er?.length) b = `<g ${mask(Q.map(q => `<g ${M(q)}>${L.er.map(s => `<path fill="none" stroke="#000" stroke-width="${n(s.w)}" stroke-linecap="round" stroke-linejoin="round" d="M${s.p.map(p => n(p[0]) + ' ' + n(p[1])).join('L')}${s.p.length < 2 ? `L${n(s.p[0][0] + .01)} ${n(s.p[0][1])}` : ''}"/>`).join('')}</g>`).join(''), 1)}>${b}</g>`; return b; };
  const one = (L, kids) => {
    const ef = L.ef || {}; let b = inner(L, 0); if (kids.length) b += `<g ${mask(`<g style="filter:brightness(0) invert(1)">${inner(L, 0, '#fff')}</g>`)}>${kids.map(k => one(k, [])).join('')}</g>`;
    const fl = p => { const u = 'f' + id++; defs.push(`<filter id="${u}" filterUnits="userSpaceOnUse" x="-200" y="-200" width="${W + 400}" height="${H + 400}" color-interpolation-filters="sRGB">${p}</filter>`); return `filter="url(#${u})"`; };
    if (ef.bev > 0) { const e = 1.5 + 4.5 * ef.bev, side = (v, c, o, r) => `<feOffset in="i" dx="${v}" dy="${v}"/><feGaussianBlur stdDeviation="${n(e * .7)}"/><feComposite in2="SourceAlpha" operator="in" result="${r}a"/><feFlood flood-color="${c}" flood-opacity="${o}"/><feComposite in2="${r}a" operator="in" result="${r}"/>`; b = `<g ${fl(`<feComponentTransfer in="SourceAlpha" result="i"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>${side(n(-e), '#000', .75, 'd')}${side(n(e), '#fff', .95, 'l')}<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="d"/><feMergeNode in="l"/></feMerge>`)}>${b}</g>`; }
    if (ef.ol > 0) b = inner(L, 2 * ef.ol / L.s, col(ef.olc || 'weiss')) + b;
    if (ef.sh > 0 || ef.gl > 0) { let p = '', m = ''; if (ef.gl > 0) { p += `<feGaussianBlur in="SourceAlpha" stdDeviation="${n(6 + 30 * ef.gl)}"/><feComponentTransfer result="q"><feFuncA type="linear" slope="1.8"/></feComponentTransfer><feFlood flood-color="${inkOf(ef.glc || 'gold').c}"/><feComposite in2="q" operator="in" result="gl"/>`; m += '<feMergeNode in="gl"/>'; } if (ef.sh > 0) { p += `<feGaussianBlur in="SourceAlpha" stdDeviation="${n(17 * ef.sh)}"/><feOffset dx="${n(12 * ef.sh)}" dy="${n(20 * ef.sh)}" result="s"/><feFlood flood-color="#000" flood-opacity="${n(.3 + .5 * ef.sh)}"/><feComposite in2="s" operator="in" result="sh"/>`; m += '<feMergeNode in="sh"/>'; } b = `<g ${fl(p + `<feMerge>${m}<feMergeNode in="SourceGraphic"/></feMerge>`)}>${b}</g>`; }
    return L.op < 1 || L.bl ? `<g opacity="${n(L.op ?? 1)}"${L.bl ? ` style="mix-blend-mode:${L.bl}"` : ''}>${b}</g>` : b;
  };
  const p = paperOf(d.bg.paper), ph = d.bg.photo && assets.get(d.bg.photo), pic = src => `<image width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" href="${src}"/>`, rc = f => `<rect width="${W}" height="${H}" fill="${f}"/>`; let b = '';
  if (ph) b += pic(ph.src) + (d.bg.dim ? `<rect width="${W}" height="${H}" fill-opacity="${d.bg.dim}"/>` : ''); else if (p.e) b += pic(ebru(p).toDataURL('image/jpeg', .85)); else if (p.r) { defs.push(`<radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="${W / 2}" cy="${H * .46}" r="${n(Math.hypot(W, H) * .56)}">${p.r.map((c, i) => `<stop offset="${i / (p.r.length - 1)}" stop-color="${c}"/>`).join('')}</radialGradient>`); b += rc('url(#bg)'); } else if (p.c) b += rc(p.c);
  if (d.bg.pat) { const q = pattern(d.bg.pat, W, H), i = inkOf(d.bg.patc || 'gold'), c = i.g ? i.g[1] : i.c; b += `<path opacity="${d.bg.pato ?? .14}" ${q.w ? `fill="none" stroke="${c}" stroke-width="${q.w}" stroke-linejoin="round"` : `fill="${c}"`} d="${q.d}"/>`; }
  if (d.bg.vig) { defs.push(`<radialGradient id="vg" gradientUnits="userSpaceOnUse" cx="${W / 2}" cy="${H / 2}" r="${n(Math.hypot(W, H) * .55)}"><stop offset="${n(Math.min(W, H) * .35 / (Math.hypot(W, H) * .55))}" stop-opacity="0"/><stop offset="1" stop-opacity="${n(d.bg.vig * .8)}"/></radialGradient>`); b += rc('url(#vg)'); }
  for (const { L, kids } of groups(d)) if (!L.hide) b += one(L, kids.filter(k => !k.hide));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs.join('')}</defs>${b}</svg>`;
}

/** the strokes of a layer in writing order, for the film: outline or pen line, matrix on the sheet, extent */
export function traces(L) {
  const M = mats(L), glow = (L.ef?.ol || 0) / L.s; if (L.kind === 'pen') return M.flatMap(q => L.strokes.flatMap(s => copies(s.sym).map(([a, m]) => ({ line: s.p, w: s.w * 1.25 + 4 + 2 * glow, m: mul(q, about(500, 500, 500, 500, m ? -1 : 1, 1, a * RAD)) }))));
  if (L.kind !== 'text') return []; const key = i => String(i).split('.').map(Number), it = edited(L.t).map((o, i) => ({ ...o, i, k: key(o.e?.src ?? o.p.id) })); if (it.every(o => o.k.every(Number.isFinite))) it.sort((a, b) => a.k[0] - b.k[0] || (a.k[1] || 0) - (b.k[1] || 0) || a.i - b.i);
  const b = (styleOf(L.t.style).bold || 0) + (L.t.weight || 0) * .055; return M.flatMap(q => it.map(({ p, e }) => ({ d: p.d, x0: p.x0, x1: p.x1, y0: p.y0, y1: p.y1, pad: b * p.em / 2 + 3 + glow, m: e ? mul(q, place(p, e)) : q })));
}

/** sheets saved by the first version held one text and its pen strokes */
export function upgrade(o) {
  if (o?.v === 2) return o; if (!o?.text && !o?.strokes) return null; const { ink, paper, strokes, trace, ...t } = o, L = []; if (t.text) L.push(layer('text', { ink, hide: !!trace, t: { ...t, fill: t.fill === false ? 'none' : 'blumen' } })); if (strokes?.length) L.push(layer('pen', { name: 'Zeichnung', strokes }));
  return { v: 2, w: 1000, h: 1000, bg: { paper: paper || 'weiss' }, layers: L, a: t.text || '', b: '' };
}
