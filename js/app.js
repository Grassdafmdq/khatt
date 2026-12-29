// Oberfläche: Blatt mit Ebenen, Werkzeuge, Verlauf, Speichern.
import { STYLES, loadFont, pulls, styleOf } from './text.js';
import { FORMS, formOf, thumb } from './shapes.js';
import { COMPS } from './layout.js';
import { INKS, PAPERS, SETS, inkOf, inkTile, paperTile, paperOf } from './paint.js';
import { ORNS, ornament, isFrame, bounds, PATS, pattern } from './ornaments.js';
import { SIZES, TXT, LAYOUT, BLENDS, uid, layer, assets, scene, edited, pieceBox, mat, apply, invert, box, corners, fit, render, splits, hitLayer, hitPiece, toSVG, upgrade } from './doc.js';
import { TEMPLATES, make } from './templates.js';
import { PREVIEWS } from './previews.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pickOne = a => a[Math.floor(Math.random() * a.length)], luck = () => 1 + Math.floor(Math.random() * 1e5);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('khatt-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('khatt-' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const PEN = { w: 34, a: 55, c: 'schwarz', sym: '0', tool: 'pen', rub: 60, ...store.get('pen', {}) };
const PHRASES = [['الصبر مفتاح الفرج', 'Geduld ist der Schlüssel zur Erleichterung'], ['بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ', 'Basmala'], ['لا إله إلا الله محمد رسول الله', 'Glaubensbekenntnis'], ['الحمد لله', 'Lob sei Gott'], ['ما شاء الله', 'Wie Gott es wollte'], ['إن مع العسر يسرا', 'Mit der Erschwernis kommt Erleichterung'], ['رب اشرح لي صدري', 'Mein Herr, weite mir die Brust'], ['لا غالب إلا الله', 'Es gibt keinen Sieger außer Gott, Leitspruch der Alhambra'], ['سلام', 'Frieden'], ['نور', 'Licht'], ['حب', 'Liebe'], ['أمي', 'Meine Mutter'], ['رمضان كريم', 'Gesegneter Ramadan'], ['عيد مبارك', 'Gesegnetes Fest'], ['العلم نور', 'Wissen ist Licht']];
const TABS = [['tpl', 'Vorlagen'], ['add', 'Hinzufügen'], ['edit', 'Bearbeiten'], ['layers', 'Ebenen'], ['sheet', 'Blatt'], ['pen', 'Zeichnen'], ['album', 'Sammlung']];
const ICON = {
  undo: '<path d="M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M16 5l5 5-5 5M21 10H10a6 6 0 0 0 0 12h3"/>', dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 4H5a2 2 0 0 0-2 2v10"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  up: '<path d="M12 20V5M5 12l7-7 7 7"/>', down: '<path d="M12 4v15M5 12l7 7 7-7"/>', mid: '<path d="M12 2v20M2 12h20"/><circle cx="12" cy="12" r="5"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', open: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7-2.5"/>', ok: '<path d="M4 13l5 5L20 7"/>', vary: '<path d="M4 9h13l-4-4M20 15H7l4 4"/>',
}, icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

let doc, tab = 'tpl', sub = 'text', group = 'Rahmen', sel = null, part = null, deep = false, past = [], next = [], lasso = null, live = null, zoom = { z: 1, x: 0, y: 0 }, guides = [];
const cv = $('#cv'), cx = cv.getContext('2d'), panel = $('#panel');
const cur = () => doc.layers.find(l => l.id === sel), upd = (id, p) => { doc = { ...doc, layers: doc.layers.map(l => l.id === id ? { ...l, ...p } : l) }; };

// ---------- images kept on the device ----------
const db = new Promise(r => { try { const q = indexedDB.open('khatt', 1); q.onupgradeneeded = () => q.result.createObjectStore('img'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
const idb = async (mode, f) => { const d = await db; if (!d) return null; return new Promise(r => { try { const t = d.transaction('img', mode), q = f(t.objectStore('img')); t.oncomplete = () => r(q.result ?? true); t.onerror = t.onabort = () => r(null); } catch { r(null); } }); };
const uses = d => [...d.layers.filter(l => l.kind === 'img').map(l => l.asset), d.bg.photo].filter(Boolean);
async function decode(id, src) { const el = new Image(); el.src = src; try { await el.decode(); assets.set(id, { src, el }); return true; } catch { return false; } }
const fetchImgs = d => Promise.all([...new Set(uses(d))].filter(i => !assets.has(i)).map(async i => { const src = await idb('readonly', s => s.get(i)); if (typeof src === 'string') await decode(i, src); }));
/** any photo, made smaller; returns the asset id */
async function take(file) {
  const url = URL.createObjectURL(file), el = new Image(); el.src = url; try { await el.decode(); } catch { toast('Dieses Bild lässt sich nicht öffnen'); return null; }
  const k = Math.min(1, 1600 / Math.max(el.naturalWidth || 1000, el.naturalHeight || 1000)), w = Math.round((el.naturalWidth || 1000) * k), h = Math.round((el.naturalHeight || 1000) * k), c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').drawImage(el, 0, 0, w, h); URL.revokeObjectURL(url);
  const src = /png|webp|svg|gif/.test(file.type) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .88), id = 'i' + uid(); await decode(id, src); if (!await idb('readwrite', s => s.put(src, id))) toast('Das Bild bleibt nur bis zum Schließen erhalten'); return { id, w, h };
}

// ---------- history ----------
const snap = () => JSON.stringify(doc);
let last = '', full = false;
function commit() { const now = snap(); if (now === last) return; if (last) { past.push(last); if (past.length > 80) past.shift(); } next = []; last = now; if (!store.set('doc', doc) && !full) { full = true; toast('Der Speicher ist voll. Bitte in der Sammlung aufräumen.'); } bar(); }
async function back(from, to) { if (!from.length) return; to.push(last); last = from.pop(); doc = JSON.parse(last); if (!cur()) { sel = null; deep = false; } part = null; store.set('doc', doc); size(); bar(); view(); await refresh(); }
function bar() { $('#undo').disabled = !past.length; $('#redo').disabled = !next.length; }

// ---------- changing things ----------
/** 't.kash', 'ef.sh', 'bg.paper', 'pen.w' or a plain field of the chosen layer */
async function put(path, v) {
  const [a, b] = path.split('.'); if (a === 'pen') { PEN[b] = v; store.set('pen', PEN); return draw(); } if (a === 'bg') { doc = { ...doc, bg: { ...doc.bg, [b]: v } }; return draw(); }
  const L = cur(); if (!L) return; if (a === 'e') return edit(part, { [b]: v }); if (!b) { upd(sel, { [a]: v }); return draw(); }
  if (a === 't') { const re = LAYOUT.includes(b) && L.t[b] !== v; upd(sel, { t: { ...L.t, [b]: v, ...(re ? { edits: {} } : {}) } }); if (re) { part = null; return refresh(); } return draw(); } upd(sel, { [a]: { ...L[a], [b]: v } }); draw();
}
const edit = (id, p) => { const L = cur(); if (!L || id === null) return; upd(sel, { t: { ...L.t, edits: { ...L.t.edits, [id]: { ...L.t.edits[id], ...p } } } }); draw(); };
/** new layer in the middle, about half the sheet */
function add(L, share = .5) { if (!L.fixed) L = fit(L, [doc.w / 2, doc.h / 2, doc.w * share, doc.h * share]); delete L.fixed; const i = sel ? doc.layers.findIndex(l => l.id === sel) + 1 : doc.layers.length; doc = { ...doc, layers: [...doc.layers.slice(0, i), L, ...doc.layers.slice(i)] }; choose(L.id); commit(); draw(); return L; }
function choose(id) { if (sel !== id) { sel = id; part = null; deep = false; } tools(); }
function drop(id = sel) { doc = { ...doc, layers: doc.layers.filter(l => l.id !== id) }; if (sel === id) choose(null); commit(); view(); draw(); }
function twin() { const L = cur(); if (!L) return; const n = { ...structuredClone(L), id: uid(), x: L.x + 30, y: L.y + 30 }, i = doc.layers.indexOf(L) + 1; doc = { ...doc, layers: [...doc.layers.slice(0, i), n, ...doc.layers.slice(i)] }; choose(n.id); commit(); view(); draw(); }
function shift(d) { const i = doc.layers.findIndex(l => l.id === sel), j = i + d; if (i < 0 || j < 0 || j >= doc.layers.length) return; const a = [...doc.layers]; [a[i], a[j]] = [a[j], a[i]]; doc = { ...doc, layers: a }; commit(); view(); draw(); }
function align(k) { const L = cur(); if (!L) return; const c = corners(L), xs = c.map(p => p[0]), ys = c.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), m = 60, d = { c: [(doc.w - x0 - x1) / 2, (doc.h - y0 - y1) / 2], h: [(doc.w - x0 - x1) / 2, 0], v: [0, (doc.h - y0 - y1) / 2], l: [m - x0, 0], r: [doc.w - m - x1, 0], t: [0, m - y0], b: [0, doc.h - m - y1] }[k]; upd(sel, { x: L.x + d[0], y: L.y + d[1] }); commit(); draw(); }
function resize(w, h) { const fx = w / doc.w, fy = h / doc.h, k = Math.min(fx, fy); doc = { ...doc, w, h, layers: doc.layers.map(l => l.kind === 'orn' && isFrame(l.orn) && l.w === doc.w && l.h === doc.h ? { ...l, w, h, x: w / 2, y: h / 2 } : { ...l, x: l.x * fx, y: l.y * fy, s: l.s * k }) }; size(); commit(); draw(); }
/** paper, script, ornament; coloured areas behind the script take the paper colour */
function colours([p, i, o]) { const area = doc.layers.some(l => l.kind === 'orn' && /^p-/.test(l.orn)); const pc = paperOf(p); doc = { ...doc, bg: area ? { ...doc.bg, patc: o } : { ...doc.bg, paper: p, photo: null, patc: o }, layers: doc.layers.map(l => l.kind === 'text' ? { ...l, ink: i, t: { ...l.t, orn: o } } : l.kind === 'orn' ? { ...l, ink: /^p-/.test(l.orn) ? pc.r ? pc.r[1] : pc.c || pc.e?.[2] || '#ffffff' : o } : l) }; PEN.c = i; commit(); draw(); view(); }

let run = 0;
const hint = t => { $('#hint').textContent = t || ''; };
let toastT; const toast = t => { hint(t); clearTimeout(toastT); toastT = setTimeout(() => hint(''), 2800); };
const fonts = d => [...new Set([...d.layers.filter(l => l.kind === 'text').map(l => l.t.style), ...(d.layers.some(l => /^z-/.test(l.orn)) ? ['naskh'] : [])])];
async function refresh() {
  const me = ++run, wait = setTimeout(() => hint('Schrift wird geladen'), 250); let bad = false; await Promise.all(fonts(doc).map(f => loadFont(f).catch(() => { bad = true; }))); await fetchImgs(doc); clearTimeout(wait); if (me !== run) return;
  if (bad) toast('Eine Schrift ließ sich nicht laden. Bitte Verbindung prüfen.'); else if ($('#hint').textContent === 'Schrift wird geladen') hint(''); const L = cur(); if (L?.kind === 'text' && !scene(L.t).pieces.length) toast(L.t.form === 'eigen' && !L.t.custom ? 'Unter „Form“ die eigene Form zeichnen' : 'Hier fehlt noch ein arabisches Wort'); draw();
}

// ---------- sheet ----------
const px = () => cv.width / doc.w, view2 = () => { const k = px(), { z, x, y } = zoom; return [k * z, 0, 0, k * z, -x * k * z, -y * k * z]; };
function size() { $('#sheet').style.setProperty('--ar', (doc.w / doc.h).toFixed(4)); const r = cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2.5), w = Math.round(clamp(r.width * q, 200, 1900)), h = Math.round(w * doc.h / doc.w); if (r.width && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; still = null; now(); } }
function look(z, x, y) { z = clamp(z, 1, 8); zoom = { z, x: clamp(x, 0, doc.w * (1 - 1 / z)), y: clamp(y, 0, doc.h * (1 - 1 / z)) }; $('#whole').hidden = z < 1.02; still = null; draw(); }
let due = 0, still = null; const draw = () => { if (!due) due = requestAnimationFrame(() => { due = 0; now(); }); };
function now() {
  const m = view2(), base = () => { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); if (!doc.bg.photo && !Object.keys(paperOf(doc.bg.paper)).some(k => 'cer'.includes(k) && paperOf(doc.bg.paper)[k])) { const n = 14 * (devicePixelRatio || 1); for (let i = 0; i * n < cv.width; i++) for (let j = 0; j * n < cv.height; j++) { cx.fillStyle = (i + j) % 2 ? '#dde2e4' : '#fff'; cx.fillRect(i * n, j * n, n, n); } } };
  if (still && act && doc.layers.length > 1) { base(); cx.drawImage(still.a, 0, 0); render(cx, doc, m, { part: 'it', id: sel }); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(still.b, 0, 0); }
  else { base(); let d = doc; if (live) { const P = cur(), s = local(P, live); d = { ...doc, layers: doc.layers.map(l => l === P ? { ...l, strokes: [...l.strokes, s] } : l) }; } render(cx, d, m, { ghost: tab === 'pen' && PEN.ghost ? sel || 'x' : null }); }
  cx.setTransform(...m); const u = 1 / m[0] * (devicePixelRatio || 1);
  if (tab === 'pen' && PEN.guide) { cx.save(); cx.strokeStyle = '#0b8a8f'; cx.globalAlpha = .6; cx.lineWidth = 1.2 * u; for (const y of [.3, .5, .7]) line(0, doc.h * y, doc.w, doc.h * y); cx.setLineDash([6 * u, 6 * u]); line(doc.w / 2, 0, doc.w / 2, doc.h); cx.restore(); }
  if (guides.length) { cx.save(); cx.strokeStyle = '#e0527e'; cx.lineWidth = 1.5 * u; for (const [k, v] of guides) k ? line(0, v, doc.w, v) : line(v, 0, v, doc.h); cx.restore(); }
  if (lasso) { cx.save(); cx.fillStyle = '#ffffffd9'; cx.fillRect(0, 0, doc.w, doc.h); if (lasso.length > 1) { cx.beginPath(); lasso.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](...p)); cx.fillStyle = '#0b6d7533'; cx.strokeStyle = '#d8351f'; cx.lineWidth = 3 * u; cx.lineJoin = 'round'; cx.fill(); cx.stroke(); } cx.restore(); return; }
  if (tab === 'pen' || !sel) return; const f = frame(); if (!f) return; cx.save();
  if (deep) { const c = corners(cur()); cx.setLineDash([5 * u, 5 * u]); cx.strokeStyle = '#d8351f'; cx.lineWidth = 1.5 * u; ring(c); cx.setLineDash([]); }
  if (!deep || part !== null) { cx.strokeStyle = '#fff'; cx.lineWidth = 4 * u; ring(f.c); cx.strokeStyle = '#d8351f'; cx.lineWidth = 2 * u; ring(f.c); const k = knob(f, u); cx.fillStyle = '#d8351f'; cx.strokeStyle = '#fff'; cx.lineWidth = 2.5 * u; cx.beginPath(); cx.arc(...k, 10 * u, 0, 7); cx.fill(); cx.stroke(); } cx.restore();
}
const line = (a, b, c, d) => { cx.beginPath(); cx.moveTo(a, b); cx.lineTo(c, d); cx.stroke(); }, ring = c => { cx.beginPath(); c.forEach((p, j) => cx[j ? 'lineTo' : 'moveTo'](...p)); cx.closePath(); cx.stroke(); };
/** corner of the frame, kept on the visible part of the sheet */
const knob = (f, u) => { const m = 14 * u, { z, x, y } = zoom; return [clamp(f.c[2][0], x + m, x + doc.w / z - m), clamp(f.c[2][1], y + m, y + doc.h / z - m)]; };
function frame() { const L = cur(); if (!L || L.hide) return null; let c; if (deep && part !== null) { const it = edited(L.t).find(q => q.id === part); if (!it) return null; const m = mat(L); c = pieceBox(it).map(p => apply(m, ...p)); } else c = corners(L); return { c, X: (c[0][0] + c[2][0]) / 2, Y: (c[0][1] + c[2][1]) / 2 }; }
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * doc.w / zoom.z + zoom.x, (e.clientY - r.top) / r.height * doc.h / zoom.z + zoom.y]; }, unit = () => doc.w / zoom.z / cv.getBoundingClientRect().width;
/** a stroke given in sheet units, in the units of its layer */
const local = (L, s) => { const m = invert(mat(L)), k = Math.hypot(m[0], m[1]); return { ...s, w: +(s.w * k).toFixed(1), p: s.p.map(q => [...apply(m, q[0], q[1]).map(v => +v.toFixed(1)), ...q.slice(2)]) }; };
/** the drawing layer: the chosen one, else the topmost, else a new one */
function sheetOfPen() { let L = cur(); if (L?.kind === 'pen' && !L.lock) return L; L = [...doc.layers].reverse().find(l => l.kind === 'pen' && !l.lock && !l.hide); if (!L) { L = layer('pen', { name: 'Zeichnung', strokes: [], x: doc.w / 2, y: doc.h / 2 }); doc = { ...doc, layers: [...doc.layers, L] }; } sel = L.id; deep = false; part = null; return L; }

const ptr = new Map(); let act = null, tapT = 0;
const hold = () => { still = null; if (!sel || !splits(doc, sel)) return; const mk = p => { const c = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }); render(c.getContext('2d'), doc, view2(), { part: p, id: sel }); return c; }; still = { a: mk('below'), b: mk('above') }; };
const pinch = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
const state = () => { const L = cur(); if (deep && part !== null) { const q = L.t.edits[part] || {}; return { s: q.s || 1, r: q.r || 0, dx: q.dx || 0, dy: q.dy || 0 }; } return { s: L.s, r: L.r || 0, x: L.x, y: L.y }; };
/** move, turn and scale the chosen thing: distance in sheet units, factor, degrees; o = fixed point */
function shape(q, dx, dy, k = 1, r = 0, o) {
  const L = cur(); if (deep && part !== null) { const m = invert(mat({ ...L, x: 0, y: 0 })), z = apply(m, 0, 0), v = apply(m, dx, dy), f = (L.mx ? -1 : 1) * (L.my ? -1 : 1); return edit(part, { dx: q.dx + v[0] - z[0], dy: q.dy + v[1] - z[1], s: clamp(q.s * k, .1, 12), r: q.r + r * f }); }
  let ang = q.r + r; const near = Math.round(ang / 45) * 45; if (r && Math.abs(ang - near) < 2.5) ang = near; k = clamp(q.s * k, .02, 20) / q.s; let x = q.x, y = q.y; if (o) { const a = (ang - q.r) * Math.PI / 180, u = (x - o[0]) * k, v = (y - o[1]) * k; x = o[0] + u * Math.cos(a) - v * Math.sin(a); y = o[1] + u * Math.sin(a) + v * Math.cos(a); } upd(sel, { x: x + dx, y: y + dy, s: q.s * k, r: ang }); draw();
}
function snapTo(f, dx, dy) { guides = []; const t = 7 * unit(), X = f.X + dx, Y = f.Y + dy, xs = [doc.w / 2], ys = [doc.h / 2]; if (!deep) for (const l of doc.layers) if (l.id !== sel && !l.hide) { const c = corners(l); xs.push((c[0][0] + c[2][0]) / 2); ys.push((c[0][1] + c[2][1]) / 2); } for (const v of xs) if (Math.abs(X - v) < t) { dx += v - X; guides.push([0, v]); break; } for (const v of ys) if (Math.abs(Y - v) < t) { dy += v - Y; guides.push([1, v]); break; } return [dx, dy]; }
cv.addEventListener('pointerdown', e => {
  if (e.button) return; const p = at(e); e.preventDefault(); if (document.activeElement?.matches?.('textarea,input')) document.activeElement.blur(); cv.setPointerCapture(e.pointerId); if (lasso) { lasso = [p]; act = { k: 'lasso' }; return draw(); }
  ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size > 2) return;
  if (ptr.size === 2) { live = null; const q = pinch(), r = cv.getBoundingClientRect(); if (act?.k === 'rub' || act?.k === 'era') { doc = JSON.parse(last); } if (tab === 'pen' || !sel || !act?.on || act.fresh) { if (act?.fresh) { choose(null); view(); } act = { k: 'zoom', ...q, r, z0: { ...zoom } }; still = null; } else { act = { k: 'two', ...q, q: state(), r }; if (!still) hold(); } return draw(); }
  if (tab === 'pen') { if (PEN.tool === 'rub') { act = { k: 'rub' }; return rub(p); } if (PEN.tool === 'era') { const L = cur(); if (!L || L.lock) { const id = hitLayer(doc, ...p, 12 * unit()); if (!id) return toast('Zum Radieren eine Ebene antippen'); choose(id); } act = { k: 'era', p: [p] }; return wipe(p); } sheetOfPen(); live = { p: [p.map(v => +v.toFixed(1))], w: PEN.w, a: PEN.a, c: PEN.c, sym: PEN.sym }; act = { k: 'pen', s: p, pen: e.pointerType === 'pen' }; return draw(); }
  const f = sel && (!deep || part !== null) && frame(), u = unit(); if (f && !cur().lock) { const k = knob(f, u); if (Math.hypot(k[0] - p[0], k[1] - p[1]) < 24 * u) { act = { k: 'turn', on: 1, q: state(), X: f.X, Y: f.Y, d: Math.max(20 * u, Math.hypot(k[0] - f.X, k[1] - f.Y)), a: Math.atan2(k[1] - f.Y, k[0] - f.X) }; return hold(); } }
  const was = sel + '|' + part; if (deep) { const L = cur(), id = hitPiece(L, ...p, 14 * u); if (id) part = id; else if (part !== null) part = null; else { const c = corners(L), q = apply(invert(mat(L)), ...p), b = box(L); if (!c || q[0] < b[0] || q[0] > b[2] || q[1] < b[1] || q[1] > b[3]) choose(hitLayer(doc, ...p, 14 * u)); } } else choose(hitLayer(doc, ...p, 14 * u));
  if (sel && (!deep || part !== null)) { act = { k: 'drag', on: 1, fresh: was !== sel + '|' + part, p, q: state(), f: frame(), far: false }; hold(); } else if (zoom.z > 1.01) act = { k: 'pan', c: [e.clientX, e.clientY], z0: { ...zoom } }; else act = { k: 'none' };
  if (was !== sel + '|' + part) { if (sel && tab !== 'edit' && tab !== 'layers') { tab = 'edit'; } view(); } draw();
});
cv.addEventListener('pointermove', e => {
  if (!act) return; const p = at(e); if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (act.k === 'lasso') { const q = lasso[lasso.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 7) { lasso.push(p); draw(); } }
  else if (act.k === 'rub') rub(p); else if (act.k === 'era') wipe(p);
  else if (act.k === 'pen' && live) { for (const m of e.getCoalescedEvents?.() || [e]) { const q = at(m), s = act.s; s[0] += (q[0] - s[0]) * .5; s[1] += (q[1] - s[1]) * .5; const l = live.p[live.p.length - 1]; if (Math.hypot(s[0] - l[0], s[1] - l[1]) > 2.5 / zoom.z) live.p.push([+s[0].toFixed(1), +s[1].toFixed(1), ...(act.pen ? [+(.45 + m.pressure).toFixed(2)] : [])]); } draw(); }
  else if (act.k === 'drag') { let dx = p[0] - act.p[0], dy = p[1] - act.p[1]; if (!act.far && Math.hypot(dx, dy) < 4 * unit()) return; act.far = true; if (act.f) [dx, dy] = snapTo(act.f, dx, dy); shape(act.q, dx, dy); }
  else if (act.k === 'turn') shape(act.q, 0, 0, Math.max(.02, Math.hypot(p[0] - act.X, p[1] - act.Y) / act.d), (Math.atan2(p[1] - act.Y, p[0] - act.X) - act.a) * 180 / Math.PI, deep ? null : [act.X, act.Y]);
  else if (act.k === 'pan') { const u = unit(); look(zoom.z, act.z0.x - (e.clientX - act.c[0]) * u, act.z0.y - (e.clientY - act.c[1]) * u); }
  else if ((act.k === 'two' || act.k === 'zoom') && ptr.size === 2) { const q = pinch(), u = unit(), r = act.r; if (act.k === 'two') shape(act.q, (q.m[0] - act.m[0]) * u, (q.m[1] - act.m[1]) * u, q.d / act.d, (q.a - act.a) * 180 / Math.PI, deep ? null : [(act.m[0] - r.left) * u + zoom.x, (act.m[1] - r.top) * u + zoom.y]); else { const z = clamp(act.z0.z * q.d / act.d, 1, 8), k0 = doc.w / r.width / act.z0.z, k1 = doc.w / r.width / z; look(z, act.z0.x + (act.m[0] - r.left) * k0 - (q.m[0] - r.left) * k1, act.z0.y + (act.m[1] - r.top) * k0 - (q.m[1] - r.top) * k1); } }
});
const lift = e => {
  ptr.delete(e.pointerId); if (!act) return; const a = act, k = a.k; if ((k === 'two' || k === 'zoom') && ptr.size) { act = { k: 'none' }; still = null; guides = []; commit(); draw(); return; } act = null; still = null; guides = [];
  if (k === 'lasso') { if (lasso.length < 12) { lasso = []; return toast('Die Form bitte in einem Zug umfahren'); } const L = lasso, n = L.length, xs = L.map(p => p[0]), ys = L.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, s = 900 / Math.max(w, h), c = L.map((p, i) => [0, 1].map(j => (L[(i + n - 1) % n][j] + 2 * p[j] + L[(i + 1) % n][j]) / 4)).map(([x, y]) => [+(500 + (x - x0 - w / 2) * s).toFixed(1), +(500 + (y - y0 - h / 2) * s).toFixed(1)]); lasso = null; hint(''); const T = cur(); upd(sel, { t: { ...T.t, custom: c, form: 'eigen', edits: {} } }); view(); refresh().then(commit); return; }
  if (k === 'pen' && live) { if (e.type === 'pointerup') { live.p = live.p.map((q, i, b) => i && i < b.length - 1 ? [+((b[i - 1][0] + 2 * q[0] + b[i + 1][0]) / 4).toFixed(1), +((b[i - 1][1] + 2 * q[1] + b[i + 1][1]) / 4).toFixed(1), ...q.slice(2)] : q); const L = cur(); upd(sel, { strokes: [...L.strokes, local(L, live)] }); hint(''); } live = null; }
  if (k === 'drag' && !a.far && e.type === 'pointerup') { const t = Date.now(); if (t - tapT < 380 && cur()?.kind === 'text' && !deep) { tab = 'edit'; sub = 'text'; view(); setTimeout(() => $('#txt')?.focus(), 30); tapT = 0; } else tapT = t; }
  commit(); draw(); tools(); if (['drag', 'turn', 'two', 'pen', 'rub', 'era'].includes(k) && (a.far || k !== 'drag')) view();
};
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => { e.preventDefault(); const p = at(e); if (sel && tab !== 'pen' && !e.ctrlKey && (!deep || part !== null) && !cur().lock) { shape(state(), 0, 0, Math.exp(-e.deltaY / 700)); clearTimeout(cv.t); cv.t = setTimeout(() => { commit(); view(); }, 300); return; } const z = clamp(zoom.z * Math.exp(-e.deltaY / 400), 1, 8), k = zoom.z / z; look(z, p[0] - (p[0] - zoom.x) * k, p[1] - (p[1] - zoom.y) * k); }, { passive: false });
$('#whole').addEventListener('click', () => look(1, 0, 0));
function rub([x, y]) { for (const L of doc.layers) { if (L.kind !== 'pen' || L.hide || L.lock) continue; const [u, v] = apply(invert(mat(L)), x, y), n = L.strokes.filter(s => { const near = (a, b) => s.p.some(q => Math.hypot(q[0] - a, q[1] - b) < s.w * .5 + 10 / L.s), k = parseInt(s.sym) || 1, m = /m/.test(s.sym || ''); for (let i = 0; i < k; i++) { const a = -2 * Math.PI * i / k, X = (u - 500) * Math.cos(a) - (v - 500) * Math.sin(a), Y = (u - 500) * Math.sin(a) + (v - 500) * Math.cos(a); if (near(500 + X, 500 + Y) || m && near(500 - X, 500 + Y)) return false; } return true; }); if (n.length !== L.strokes.length) { upd(L.id, { strokes: n }); draw(); } } }
function wipe(p) { const L = cur(); if (!L) return; const m = invert(mat(L)), q = apply(m, ...p).map(v => +v.toFixed(1)), er = [...(L.er || [])]; if (act.n) er[er.length - 1] = { ...er[er.length - 1], p: [...er[er.length - 1].p, q] }; else { er.push({ w: +(PEN.rub * Math.hypot(m[0], m[1])).toFixed(1), p: [q] }); act.n = 1; } upd(sel, { er }); draw(); }

// ---------- building blocks ----------
const btn = (cls, k, v, label, on, extra = '') => `<button class="${cls}" data-k="${k}" data-v="${esc(v)}" aria-pressed="${!!on}" ${extra}>${label}</button>`, act2 = (d, label, extra = '') => `<button class="chip" data-do="${d}" ${extra}>${label}</button>`;
const FMT = { p: v => Math.round(v * 100) + ' %', d: v => Math.round(v) + '°', n: v => Math.round(v), l: v => +v || 'frei' };
const slide = (path, name, min, max, step, val, f = 'p') => `<label class="sl"><span>${name}</span><input type="range" data-p="${path}" data-f="${f}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${FMT[f](val)}</output></label>`;
const check = (path, name, on) => `<label class="ck"><input type="checkbox" data-p="${path}" ${on ? 'checked' : ''}><span>${name}</span></label>`;
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#c08a28', own = (path, v) => `<label class="pickc"><input type="color" data-p="${path}" value="${hex(v)}"><span>Eigene Farbe</span></label>`;
const swatches = (k, list, now, tile) => `<div class="row">${list.map(i => btn('sw', k, i.id, '', i.id === now, `title="${i.name}" aria-label="${i.name}" style="background:${esc(tile(i))}"`)).join('')}</div>`;
const inks = (path, v) => `${swatches(path, INKS, v, inkTile)}<div class="row" style="margin-top:8px">${own(path, inkOf(v).c)}</div>`;
const svgOf = parts => { const [a, b, c, d] = bounds(parts), m = Math.max(c - a, d - b) * .04 + 4; return `<svg viewBox="${[a - m, b - m, c - a + 2 * m, d - b + 2 * m].map(Math.round).join(' ')}" aria-hidden="true">${parts.map(p => `<path d="${p.d}"${p.w ? ` stroke="currentColor" stroke-width="${p.w}" stroke-linejoin="round"${p.f ? '' : ' fill="none"'}` : ''}/>`).join('')}</svg>`; };
const ornTiles = {}, tilesOf = g => ornTiles[g] ||= ORNS.filter(o => o.g === g).map(o => `<button class="card" data-orn="${o.id}">${svgOf(ornament({ orn: o.id, w: 1000, h: 1000 }))}${o.name}</button>`).join('');
const nameOf = L => L.name || (L.kind === 'text' ? L.t.text.slice(0, 28) || 'Leerer Text' : L.kind === 'orn' ? ORNS.find(o => o.id === L.orn)?.name : L.kind === 'img' ? 'Bild' : 'Zeichnung'), KIND = { text: 'Text', orn: 'Verzierung', img: 'Bild', pen: 'Feder' };
const phrases = k => `<div class="swipe" aria-label="Vorschläge">${PHRASES.map(([a, d]) => `<button class="chip" lang="ar" data-${k}="${esc(a)}" title="${esc(d)}" aria-label="${esc(d)}">${a}</button>`).join('')}</div>`;
const setTiles = () => setTiles.c ||= SETS.map(([p, i, o], n) => `<button data-set="${n}" aria-label="${esc(`${paperOf(p).name}, ${inkOf(i).name}, ${inkOf(o).name}`)}" style="background:${esc(paperTile(paperOf(p), 64))}"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 10C10 34 30 34 36 8C34 40 6 42 4 10Z" fill="${inkOf(i).c}"/><path d="M20 4l5 6-5 6-5-6z" fill="${inkOf(o).c}"/></svg></button>`).join('');
const canPull = s => { try { return pulls(s); } catch { return true; } }, isArea = f => !['free', 'ring', 'rosette', 'tughra', 'block', 'istif'].includes(formOf(f).fit);
const SHOWN = FORMS.filter(f => f.g), CLIPS = ['kreis', 'oval', 'halbkreis', 'achteck', 'khatim', 'zwoelfstern', 'medaillon', 'kartusche', 'mihrab', 'kiel', 'hufeisen', 'vielpass', 'tropfen', 'schamse'];

// ---------- panels ----------
const SUBS = {
  text: L => `<div><label for="txt"><h2>Text auf Arabisch</h2></label><textarea id="txt" lang="ar" dir="rtl" rows="1" maxlength="400" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(L.t.text)}</textarea></div>${phrases('say')}
    <div><h2>Schriftart</h2><div class="grid">${STYLES.map(s => btn('card', 't.style', s.id, `<svg viewBox="${PREVIEWS[s.id].v}" aria-hidden="true"><path stroke="currentColor" stroke-width="${PREVIEWS[s.id].b}" d="${PREVIEWS[s.id].d}"/></svg>${s.name}`, s.id === L.t.style, `title="${esc(s.note)}"`)).join('')}</div><p class="note" style="margin-top:8px">${styleOf(L.t.style).note}.</p></div>
    <div>${slide('t.kash', 'Dehnung', 0, 1, .05, L.t.kash)}${slide('t.weight', 'Strichstärke', 0, 1, .05, L.t.weight)}${check('t.marks', 'Vokalzeichen zeigen', L.t.marks)}</div>${canPull(L.t.style) ? '' : '<p class="note">Diese Schrift kennt keine gedehnten Buchstaben.</p>'}`,
  form: L => `${[...new Set(SHOWN.map(f => f.g))].map(g => `<div><h2>${g}</h2><div class="grid forms">${SHOWN.filter(f => f.g === g).map(f => btn('card', 'form', f.id, `<svg viewBox="0 0 1000 1000" aria-hidden="true"><path d="${thumb(f, L.t.custom)}"/></svg>${f.name}`, f.id === L.t.form)).join('')}</div></div>`).join('')}
    <div class="row">${act2('lasso', L.t.custom ? 'Eigene Form neu zeichnen' : 'Eigene Form zeichnen')}</div>
    ${isArea(L.t.form) ? `<div><h2>Füllung</h2><div class="row">${COMPS.map(([id, n]) => btn('chip', 't.comp', id, n, id === L.t.comp)).join('')}</div></div>` : ''}
    <div>${slide('t.lines', 'Zeilen', 0, 10, 1, L.t.lines, 'l')}${isArea(L.t.form) ? slide('t.dense', 'Dichte', 0, 1, .05, L.t.dense) : ''}</div>
    <div><h2>Lücken füllen</h2><div class="row">${[['none', 'Leer'], ['blumen', 'Blüten und Punkte'], ['zeichen', 'Füllzeichen']].map(([id, n]) => btn('chip', 't.fill', id, n, id === (L.t.fill === true ? 'blumen' : L.t.fill || 'none'))).join('')}</div></div>
    ${scene(L.t).shape ? `<div><h2>Umriss der Form</h2><div class="row">${[['none', 'Ohne'], ['line', 'Linie'], ['solid', 'Ausgefüllt']].map(([id, n]) => btn('chip', 't.frame', id, n, id === L.t.frame)).join('')}</div></div>` : ''}`,
  teile: L => { const e = part !== null && (L.t.edits[part] || {}); return `<div class="row">${act2('deep', deep ? 'Fertig' : 'Einzelne Teile bewegen')}</div>${check('t.split', 'Buchstaben und Punkte einzeln statt ganzer Wörter', L.t.split)}
    ${!deep ? '<p class="note">Damit lässt sich jedes Wort, jeder Buchstabe und jeder Punkt für sich verschieben, drehen, vergrößern und färben.</p>' : part === null ? '<p>Ein Teil auf dem Blatt antippen.</p>' : `<div>${slide('e.s', 'Größe', .1, 4, .02, e.s || 1)}${slide('e.r', 'Drehung', -180, 180, 1, turn(e.r || 0), 'd')}</div><div><h2>Farbe dieses Teils</h2>${inks('e.c', e.c || L.ink)}</div><div class="row">${act2('pdup', 'Verdoppeln')}${act2('phide', 'Entfernen')}${act2('pone', 'Zurücksetzen')}</div>`}
    <div class="row">${act2('pall', 'Alle Teile zurück an ihren Platz', Object.keys(L.t.edits).length ? '' : 'disabled')}</div>`; },
  farbe: L => L.kind === 'pen' ? `<p class="note">Jeder Strich behält die Tinte, mit der er gezeichnet wurde.</p><div><h2>Alle Striche färben</h2>${inks('strokes', L.strokes[0]?.c)}</div>` : L.kind === 'img' && !L.mono ? `<p>Ein Foto behält seine Farben.</p><div class="row">${act2('mono', 'Als Tinte verwenden')}</div><p class="note">Damit wird Dunkles zu Tinte und helles Papier durchsichtig. Gut für eigene Kalligrafien auf Papier.</p>`
    : `<div><h2>${L.kind === 'text' ? 'Tinte' : 'Farbe'}</h2>${inks('ink', L.ink)}</div><div><h2>Eigener Verlauf</h2><div class="row">${[0, 1, 2].map(i => `<input type="color" data-g="${i}" aria-label="Farbe ${i + 1}" value="${hex((inkOf(L.ink).g || [])[i] || ['#8a5a12', '#fff0b8', '#b67d1e'][i])}">`).join('')}${act2('grad', 'Anwenden')}</div></div>${L.kind === 'text' && L.t.fill !== 'none' || L.kind === 'text' && scene(L.t).grid ? `<div><h2>Füllung der Lücken</h2>${inks('t.orn', L.t.orn)}</div>` : ''}`,
  effekt: L => { const f = L.ef || {}; return `<div class="row">${[['kein', 'Ohne'], ['gold', 'Relief'], ['weich', 'Weicher Schatten'], ['glut', 'Leuchten'], ['kontur', 'Kontur'], ['alles', 'Schild']].map(([id, n]) => btn('chip', 'fx', id, n)).join('')}</div>
    <div>${slide('ef.bev', 'Relief', 0, 1, .05, f.bev || 0)}${slide('ef.sh', 'Schatten', 0, 1, .05, f.sh || 0)}${slide('ef.gl', 'Leuchten', 0, 1, .05, f.gl || 0)}${slide('ef.ol', 'Kontur', 0, 40, 1, f.ol || 0, 'n')}</div>
    ${f.gl > 0 ? `<div><h2>Farbe des Leuchtens</h2>${inks('ef.glc', f.glc || 'gold')}</div>` : ''}${f.ol > 0 ? `<div><h2>Farbe der Kontur</h2>${inks('ef.olc', f.olc || 'weiss')}</div>` : ''}`; },
  lage: L => `<div>${slide('s', 'Größe', .05, 3, .01, L.s)}${slide('r', 'Drehung', -180, 180, 1, turn(L.r || 0), 'd')}${slide('kx', 'Breite', .4, 2.5, .02, L.kx || 1)}${slide('op', 'Deckkraft', 0, 1, .02, L.op ?? 1)}${L.kind === 'orn' && isFrame(L.orn) ? slide('w', 'Rahmenbreite', 200, 2400, 10, L.w, 'n') + slide('h', 'Rahmenhöhe', 200, 2400, 10, L.h, 'n') : ''}</div>
    <div><h2>Ausrichten</h2><div class="row">${[['c', 'Mitte'], ['h', 'Waagrecht mittig'], ['v', 'Senkrecht mittig'], ['t', 'Oben'], ['b', 'Unten'], ['l', 'Links'], ['r', 'Rechts']].map(([k, n]) => btn('chip', 'align', k, n)).join('')}</div></div>
    <div><h2>Spiegeln</h2><div class="row">${btn('chip', 'flip', 'mx', 'Seitlich', L.mx)}${btn('chip', 'flip', 'my', 'Kopfüber', L.my)}${act2('mirror', 'Spiegelbild daneben')}</div></div>
    <div><h2>Mischen</h2><div class="row">${BLENDS.map(([id, n]) => btn('chip', 'bl', id, n, (L.bl || '') === id)).join('')}</div></div>
    <div>${check('clip', 'Nur auf der Ebene darunter zeigen', L.clip)}</div><p class="note">So füllt zum Beispiel ein Foto oder Muster genau die Buchstaben darunter.</p>${L.er?.length ? `<div class="row">${act2('unrub', 'Radiertes zurückholen')}</div>` : ''}`,
  bild: L => `<div>${check('mono', 'Als Tinte verwenden', L.mono)}${L.mono ? slide('thr', 'Schwelle', .1, .95, .01, L.thr ?? .55) : ''}</div><p class="note">Dunkles wird zu Tinte, helles Papier durchsichtig. Gut für eigene Kalligrafien auf Papier.</p>
    <div><h2>Zuschneiden</h2><div class="grid forms">${btn('card', 'cut', '', '<svg viewBox="0 0 1000 1000" aria-hidden="true"><path d="M100 100H900V900H100Z"/></svg>Ganz', !L.form)}${CLIPS.map(id => btn('card', 'cut', id, `<svg viewBox="0 0 1000 1000" aria-hidden="true"><path d="${thumb(formOf(id))}"/></svg>${formOf(id).name}`, L.form === id)).join('')}</div></div>`,
};
const turn = r => (((r + 180) % 360) + 360) % 360 - 180, SUBNAMES = { text: 'Text', form: 'Form', teile: 'Teile', bild: 'Bild', farbe: 'Farbe', effekt: 'Effekt', lage: 'Lage' }, subsOf = L => L.kind === 'text' ? ['text', 'form', 'farbe', 'effekt', 'teile', 'lage'] : L.kind === 'img' ? ['bild', 'farbe', 'effekt', 'lage'] : ['farbe', 'effekt', 'lage'];
const VIEWS = {
  tpl: () => `<div><label for="ta"><h2>Ihr Text auf Arabisch</h2></label><textarea id="ta" lang="ar" dir="rtl" rows="1" maxlength="400" autocomplete="off" spellcheck="false">${esc(doc.a || '')}</textarea></div>${phrases('main')}
    <div><label for="tb"><h2>Kleine zweite Zeile, wenn gewünscht</h2></label><input type="text" id="tb" lang="ar" dir="rtl" maxlength="120" autocomplete="off" value="${esc(doc.b || '')}"></div>
    <div><h2>Vorlagen</h2><div class="grid tpls">${TEMPLATES.map(t => `<button data-tpl="${t.id}"><span class="ph">${shots.get(t.id) ? `<img src="${shots.get(t.id)}" alt="">` : ''}</span>${t.name}</button>`).join('')}</div></div><p class="note">Eine Vorlage ersetzt das Blatt. „Rückgängig“ holt es zurück.</p>`,
  add: () => `<div class="row">${act2('text', 'Text')}${act2('img', 'Bild oder Foto')}${act2('pen', 'Zeichnen')}</div><div class="swipe subs2">${[...new Set(ORNS.map(o => o.g))].map(g => btn('chip', 'group', g, g, g === group)).join('')}</div><div class="grid orns">${tilesOf(group)}</div>${group === 'Zeichen' ? '<p class="note">Vokalzeichen ändern die Aussprache. Bei Koranversen bitte nur setzen, was dort steht.</p>' : ''}`,
  edit: () => { const L = cur(); if (!L) return `<p>Etwas auf dem Blatt antippen, dann lässt es sich hier ändern.</p><div class="row">${act2('text', 'Text hinzufügen')}${act2('toadd', 'Verzierung hinzufügen')}</div>`; const S = subsOf(L); if (!S.includes(sub)) sub = S[0]; return `<div class="swipe subs">${S.map(s => btn('chip', 'sub', s, SUBNAMES[s], s === sub)).join('')}</div>${SUBS[sub](L)}`; },
  layers: () => doc.layers.length ? `<div>${[...doc.layers].reverse().map(L => `<div class="lay${L.clip ? ' clip' : ''}" data-on="${L.id === sel}"><button data-pick="${L.id}"><b dir="auto">${esc(nameOf(L))}</b><small>${KIND[L.kind]}</small></button><button data-eye="${L.id}" class="${L.hide ? 'off' : ''}" aria-pressed="${!L.hide}" aria-label="Sichtbar">${icon('eye')}</button><button data-lock="${L.id}" class="${L.lock ? '' : 'off'}" aria-pressed="${!!L.lock}" aria-label="Gesperrt">${icon(L.lock ? 'lock' : 'open')}</button></div>`).join('')}</div>
    <p class="note">Oben in der Liste liegt vorne. Die Pfeile unter dem Blatt verschieben die gewählte Ebene.</p><div class="row">${act2('clean', 'Alle Ebenen entfernen')}</div>` : `<p>Das Blatt ist leer.</p><div class="row">${act2('text', 'Text hinzufügen')}${act2('toadd', 'Verzierung hinzufügen')}</div>`,
  sheet: () => { const b = doc.bg; return `<div><h2>Format</h2><div class="row">${SIZES.map(([id, n, w, h]) => btn('chip', 'size', id, n, w === doc.w && h === doc.h)).join('')}</div></div><div><h2>Passende Farben</h2><div class="grid sets">${setTiles()}</div></div>
    <div><h2>Papier</h2>${swatches('bg.paper', PAPERS, b.photo ? '' : b.paper, paperTile)}<div class="row" style="margin-top:8px">${own('bg.paper', b.paper)}</div></div>
    <div class="row">${act2('photo', b.photo ? 'Anderes Foto' : 'Foto als Hintergrund')}${b.photo ? act2('nophoto', 'Foto entfernen') : ''}</div>${b.photo ? slide('bg.dim', 'Abdunkeln', 0, .9, .05, b.dim || 0) : ''}
    <div><h2>Muster im Grund</h2><div class="grid pats">${PATS.map(([id, n]) => btn('card', 'bg.pat', id, `<svg viewBox="0 0 400 300" aria-hidden="true">${id ? (q => `<path d="${q.d}"${q.w ? ` fill="none" stroke="currentColor" stroke-width="${q.w * 1.6}"` : ''}/>`)(pattern(id, 400, 300)) : ''}</svg>${n}`, (b.pat || '') === id)).join('')}</div></div>
    ${b.pat ? `<div>${slide('bg.pato', 'Stärke', .02, 1, .02, b.pato ?? .14)}</div><div>${inks('bg.patc', b.patc || 'gold')}</div>` : ''}<div>${slide('bg.vig', 'Dunkler Rand', 0, 1, .05, b.vig || 0)}</div>`; },
  pen: () => `<div class="row">${[['pen', 'Rohrfeder'], ['rub', 'Strich löschen'], ['era', 'Radiergummi']].map(([id, n]) => btn('chip', 'pen.tool', id, n, PEN.tool === id)).join('')}</div>
    <p class="note">${{ pen: 'Ziehen schreibt, kurz tippen setzt einen Punkt (Nuqta). Zwei Finger vergrößern das Blatt.', rub: 'Einen Federstrich berühren, um ihn ganz zu löschen.', era: sel && cur() ? `Radiert auf der Ebene „${esc(nameOf(cur()))}“. Eine andere lässt sich unter „Ebenen“ wählen.` : 'Die Ebene antippen, auf der radiert werden soll.' }[PEN.tool]}</p>
    ${PEN.tool === 'era' ? `<div>${slide('pen.rub', 'Größe', 8, 260, 2, PEN.rub, 'n')}</div>` : `<div>${slide('pen.w', 'Federbreite', 4, 120, 1, PEN.w, 'n')}${slide('pen.a', 'Federwinkel', 0, 90, 1, PEN.a, 'd')}</div><div><h2>Tinte</h2>${inks('pen.c', PEN.c)}</div>
    <div><h2>Symmetrie</h2><div class="row">${[['0', 'Ohne'], ['m', 'Spiegel'], ['4m', '4-fach'], ['6m', '6-fach'], ['8m', '8-fach'], ['8', '8-fach gedreht'], ['12m', '12-fach']].map(([id, n]) => btn('chip', 'pen.sym', id, n, PEN.sym === id)).join('')}</div></div>`}
    <div>${check('pen.ghost', 'Andere Ebenen blass zeigen, zum Nachziehen', PEN.ghost)}${check('pen.guide', 'Hilfslinien', PEN.guide)}</div>`,
  album: () => { const a = store.get('album', []); return a.length ? `<div class="grid shots">${a.map(x => `<div class="shot"><button data-open="${x.id}" aria-label="Öffnen"><img src="${esc(x.t)}" alt=""></button><button class="x" data-del="${x.id}" aria-label="Löschen"><span>×</span></button></div>`).join('')}</div><p class="note">Die Sammlung liegt nur auf diesem Gerät.</p>` : '<p>Noch leer. „Merken“ legt das aktuelle Blatt hier ab, damit es später weiterbearbeitet werden kann.</p>'; },
};
function view() {
  $('nav').querySelectorAll('button').forEach(b => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && view.t !== tab) $('nav').scrollTo({ left: b.offsetLeft - ($('nav').clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }); view.t = tab; document.body.classList.toggle('big-sheet', !!lasso || tab === 'pen' || tab === 'layers' || tab === 'edit' && (deep || sub === 'lage')); cv.className = lasso || tab === 'pen' ? 'pen' : '';
  const key = tab + (tab === 'edit' ? sub + sel : tab === 'add' ? group : ''), same = panel.dataset.key === key, top = same ? panel.scrollTop : 0, sw = [...panel.querySelectorAll('.swipe')].map(e => e.scrollLeft), f = document.activeElement?.closest?.('#panel') ? document.activeElement : null, fk = f && (f.id ? '#' + f.id : f.dataset.k ? `[data-k="${f.dataset.k}"][data-v="${CSS.escape(f.dataset.v)}"]` : f.dataset.p ? `[data-p="${f.dataset.p}"]` : '');
  panel.innerHTML = VIEWS[tab](); panel.dataset.key = key; panel.scrollTop = top; panel.querySelectorAll('.swipe').forEach((e, i) => { e.scrollLeft = sw[i] || 0; }); if (fk) panel.querySelector(fk)?.focus({ preventScroll: true }); tools(); if (tab === 'tpl') tplShots();
}
/** the row under the sheet: tools for the chosen layer, otherwise chance */
function tools() {
  const L = cur(), g = $('#go'); g.className = L ? 'tools' : ''; const b = (d, i, n, x = '') => `<button data-go="${d}" aria-label="${n}" title="${n}" ${x}>${icon(i)}</button>`; const h = L ? `${L.kind === 'text' ? b('vary', 'vary', 'Andere Fassung') : ''}${b('dup', 'dup', 'Verdoppeln')}${b('up', 'up', 'Nach vorne')}${b('down', 'down', 'Nach hinten')}${b('mid', 'mid', 'In die Mitte')}${b('del', 'del', 'Löschen')}${b('ok', 'ok', 'Auswahl aufheben')}` : '<button class="hot" data-go="dice">Überrasch mich</button><button data-go="text">Text hinzufügen</button>'; if (tools.h !== h) g.innerHTML = tools.h = h;
}
$('nav').innerHTML = TABS.map(([id, n]) => `<button role="tab" data-tab="${id}">${n}</button>`).join('');
function go(t) { tab = t; if (lasso) { lasso = null; hint(''); } if (t !== 'edit') { deep = false; part = null; } if (t === 'pen' && PEN.tool !== 'era' && cur()?.kind !== 'pen') choose(null); view(); draw(); }
$('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); });
$('nav').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = TABS.findIndex(t => t[0] === tab); go(TABS[(i + d + TABS.length) % TABS.length][0]); $('nav [aria-selected=true]').focus(); });

// small pictures of all templates with the person's own words, one after the other
const shots = new Map(); let shotKey = '', shotRun = 0;
async function tplShots() {
  const key = (doc.a || '') + '|' + (doc.b || ''); if (key === shotKey) return; shotKey = key; shots.clear(); const me = ++shotRun;
  for (const T of TEMPLATES) { await new Promise(r => setTimeout(r, 30)); while (act) await new Promise(r => setTimeout(r, 200)); if (me !== shotRun) return; if (tab !== 'tpl') { shotKey = ''; return; } try { const d = await make(T, doc.a || 'خط', doc.b, { quick: true }), k = 300 / Math.max(d.w, d.h), c = Object.assign(document.createElement('canvas'), { width: d.w * k, height: d.h * k }); render(c.getContext('2d'), d, [k, 0, 0, k, 0, 0]); if (me !== shotRun) return; shots.set(T.id, c.toDataURL('image/jpeg', .85)); const q = panel.querySelector(`[data-tpl="${T.id}"] .ph`); if (q) q.innerHTML = `<img src="${shots.get(T.id)}" alt="">`; } catch { /* the name alone is enough */ } }
}
async function useTpl(T, p = {}) { const d = await make(T, doc.a || 'خط', doc.b, { seed: luck(), ...p }); doc = d; PEN.c = d.layers.find(l => l.kind === 'text')?.ink || PEN.c; choose(null); zoom = { z: 1, x: 0, y: 0 }; $('#whole').hidden = true; size(); commit(); view(); draw(); }

let typing;
const words = (id, v) => { if (id === 'ta') { const was = doc.a; doc = { ...doc, a: v, layers: doc.layers.map(l => l.kind === 'text' && l.t.text === was && was ? { ...l, t: { ...l.t, text: v, edits: {} } } : l) }; } else { const was = doc.b; doc = { ...doc, b: v, layers: was ? doc.layers.map(l => l.kind === 'text' && l.t.text === was ? { ...l, t: { ...l.t, text: v || was, edits: {} } } : l) : doc.layers }; } };
panel.addEventListener('input', e => {
  const t = e.target, p = t.dataset.p, v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value, o = t.closest('.sl')?.querySelector('output'); if (o) o.textContent = FMT[t.dataset.f](v);
  if (t.id === 'txt') { clearTimeout(typing); typing = setTimeout(() => put('t.text', v).then(commit), 220); } else if (t.id === 'ta' || t.id === 'tb') { clearTimeout(typing); typing = setTimeout(async () => { words(t.id, v); await refresh(); commit(); tplShots(); }, 350); }
  else if (p === 'strokes') recolour(v); else if (p && t.type === 'range' && LAYOUT.includes(p.slice(2)) && p[0] === 't') { clearTimeout(typing); typing = setTimeout(() => put(p, v), 50); } else if (p) { if (p === 'kx' || p === 's' || p === 'r') keepMid(p, v); else put(p, v); if (p === 'bg.paper' && doc.bg.photo) put('bg.photo', null); if (p === 'pen.w' || p === 'pen.a') sample(); }
});
/** size, turn and width from the sliders keep the middle of the layer in place */
const keepMid = (p, v) => { const L = cur(), f = frame(); if (!L) return; upd(sel, { [p]: v }); part = null; const g = frame(); if (f && g) { const M = cur(); upd(sel, { x: M.x + f.X - g.X, y: M.y + f.Y - g.Y }); } draw(); };
const recolour = v => { const L = cur(); upd(sel, { strokes: L.strokes.map(s => ({ ...s, c: v })) }); draw(); };
function sample() { const d = doc, s = sel; const w = doc.w / 2, h = doc.h / 2; sheetOfPen(); live = { p: [[-120, 0], [-80, -30], [-20, -20], [40, 20], [100, 20], [140, -20]].map(([x, y]) => [w + x, h + y]), w: PEN.w, a: PEN.a, c: PEN.c, sym: '0' }; now(); live = null; doc = d; sel = s; clearTimeout(cv.p); cv.p = setTimeout(draw, 700); }
panel.addEventListener('change', e => { const t = e.target; if (t.dataset.p) setTimeout(() => { commit(); if (t.type !== 'color' || t.dataset.p !== 'strokes') view(); }, t.type === 'range' ? 90 : 0); });
const FX = { kein: {}, gold: { bev: .6, sh: .4 }, weich: { sh: .55 }, glut: { gl: .5 }, kontur: { ol: 8, olc: 'weiss' }, alles: { bev: .5, ol: 10, olc: 'schwarz', sh: .5 } };
const ask = (b, f) => { if (b.dataset.sure) return f(); b.dataset.sure = 1; const h = b.innerHTML; b.textContent = 'Wirklich?'; setTimeout(() => { if (b.isConnected) { b.innerHTML = h; delete b.dataset.sure; } }, 2500); };
let wants = null; const pick = w => { wants = w; $('#file').value = ''; $('#file').click(); };
$('#file').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; const a = await take(f); if (!a) return; if (wants === 'photo') { doc = { ...doc, bg: { ...doc.bg, photo: a.id } }; commit(); draw(); view(); } else { add(layer('img', { asset: a.id, iw: a.w, ih: a.h, ink: 'schwarz' }), .7); tab = 'edit'; sub = 'bild'; view(); } });
const newText = async () => { await loadFont('thuluth'); add(layer('text', { ink: doc.layers.find(l => l.kind === 'text')?.ink || 'schwarz', t: { ...TXT, text: PHRASES[8][0], form: 'zeile' } }), .4); tab = 'edit'; sub = 'text'; view(); $('#txt').focus(); $('#txt').select(); };
const DO = {
  text: newText, img: () => pick('img'), photo: () => pick('photo'), nophoto: () => { doc = { ...doc, bg: { ...doc.bg, photo: null } }; commit(); draw(); view(); }, pen: () => go('pen'), toadd: () => go('add'),
  lasso: () => { lasso = []; look(1, 0, 0); hint('Die Form in einem Zug umfahren'); view(); draw(); }, deep: () => { deep = !deep; part = null; view(); draw(); }, mono: () => { upd(sel, { mono: true }); commit(); view(); draw(); },
  pdup: () => { const L = cur(), id = 'd' + uid(), o = L.t.edits[part] || {}; edit(id, { ...o, src: o.src ?? part, dx: (o.dx || 0) + 40, dy: (o.dy || 0) + 40 }); part = id; commit(); view(); }, phide: () => { edit(part, { hide: true }); part = null; commit(); view(); },
  pone: () => { const L = cur(), x = { ...L.t.edits }, src = x[part]?.src; delete x[part]; upd(sel, { t: { ...L.t, edits: x } }); if (src !== undefined) part = null; commit(); view(); draw(); }, pall: () => { const L = cur(); upd(sel, { t: { ...L.t, edits: {} } }); part = null; commit(); view(); draw(); },
  grad: () => { put('ink', 'g:' + [...panel.querySelectorAll('[data-g]')].map(i => i.value).join(',')); commit(); view(); }, unrub: () => { upd(sel, { er: [] }); commit(); view(); draw(); },
  mirror: () => { const L = cur(), c = corners(L), x2 = Math.max(...c.map(p => p[0])), n = { ...structuredClone(L), id: uid(), mx: !L.mx, r: -(L.r || 0) }, q = corners(n), a = Math.min(...q.map(p => p[0])); n.x += doc.w - x2 - a; doc = { ...doc, layers: doc.layers.flatMap(l => l === L ? [L, n] : [l]) }; choose(n.id); commit(); view(); draw(); },
};
panel.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset, d = b.dataset.do, L = cur();
  if (d === 'clean') return ask(b, () => { doc = { ...doc, layers: [] }; choose(null); commit(); view(); draw(); }); if (d) return DO[d]();
  if (b.dataset.tpl) return useTpl(TEMPLATES.find(t => t.id === b.dataset.tpl)); if (b.dataset.main) { words('ta', b.dataset.main); view(); await refresh(); return commit(); } if (b.dataset.say) { await put('t.text', b.dataset.say); commit(); return view(); }
  if (b.dataset.orn) { const o = b.dataset.orn, tone = doc.layers.find(l => l.kind === 'orn' && !/^p-/.test(l.orn))?.ink || doc.layers.find(l => l.kind === 'text')?.ink || 'gold'; if (/^z-/.test(o)) await loadFont('naskh'); const n = layer('orn', { orn: o, ink: tone, w: doc.w, h: doc.h, x: doc.w / 2, y: doc.h / 2, fixed: isFrame(o) }); if (o === 'p-rechteck') { n.w = doc.w * .7; n.h = doc.h * .5; } add(n, /^k-|^p-/.test(o) ? .9 : /^z-/.test(o) ? .16 : /^t-|^s-/.test(o) ? .55 : .4); toast('Hinzugefügt. Auf dem Blatt ziehen, um es zu verschieben.'); return; }
  if (b.dataset.pick) { choose(b.dataset.pick === sel ? null : b.dataset.pick); view(); return draw(); } if (b.dataset.eye) { const x = doc.layers.find(l => l.id === b.dataset.eye); upd(x.id, { hide: !x.hide }); commit(); view(); return draw(); } if (b.dataset.lock) { const x = doc.layers.find(l => l.id === b.dataset.lock); upd(x.id, { lock: !x.lock }); commit(); return view(); }
  if (b.dataset.set) return colours(SETS[b.dataset.set]);
  if (k === 'group') { group = v; if (v === 'Zeichen') await loadFont('naskh').catch(() => {}); return view(); } if (k === 'sub') { sub = v; if (v !== 'teile') { deep = false; part = null; } view(); return draw(); } if (k === 'size') { const s = SIZES.find(q => q[0] === v); look(1, 0, 0); resize(s[2], s[3]); return view(); }
  if (k === 'align') return align(v); if (k === 'flip') { const f = frame(); upd(sel, { [v]: !L[v] }); const g = frame(), M = cur(); upd(sel, { x: M.x + f.X - g.X, y: M.y + f.Y - g.Y }); commit(); view(); return draw(); } if (k === 'fx') { upd(sel, { ef: FX[v] }); commit(); view(); return draw(); } if (k === 'cut') { upd(sel, { form: v || null }); commit(); view(); return draw(); } if (k === 'strokes') { recolour(v); commit(); return view(); }
  if (k === 'form') { if (v === 'eigen' && !L.t.custom) return DO.lasso(); const f = frame(); upd(sel, { t: { ...L.t, form: v, comp: 'auto', lines: 0, edits: {} } }); part = null; await refresh(); if (f && scene(cur().t).pieces.length) { const w = Math.hypot(f.c[1][0] - f.c[0][0], f.c[1][1] - f.c[0][1]), h = Math.hypot(f.c[3][0] - f.c[0][0], f.c[3][1] - f.c[0][1]), a = Math.sqrt(w * h), M = cur(), q = box(M), z = Math.sqrt((q[2] - q[0]) * (q[3] - q[1])); upd(sel, { s: clamp(a / z, .05, Math.min(doc.w * .96 / (q[2] - q[0]), doc.h * .96 / (q[3] - q[1]))) }); const g = frame(), N = cur(); upd(sel, { x: N.x + f.X - g.X, y: N.y + f.Y - g.Y }); } commit(); draw(); return view(); }
  if (k) { await put(k, v); if (k === 'bg.paper' && doc.bg.photo) await put('bg.photo', null); commit(); return view(); }
  if (b.dataset.open) { const x = store.get('album', []).find(a => a.id === b.dataset.open), n = x && upgrade(x.d || x.s); if (n) { doc = n; choose(null); look(1, 0, 0); size(); await refresh(); commit(); toast('Geöffnet'); } } else if (b.dataset.del) { if (b.dataset.sure) { store.set('album', store.get('album', []).filter(q => q.id !== b.dataset.del)); full = false; view(); } else { b.dataset.sure = 1; b.innerHTML = '<span style="width:auto;border-radius:13px;padding:0 8px;font-size:13px">Löschen?</span>'; b.style.width = 'auto'; setTimeout(() => { if (b.isConnected) view(); }, 2500); } }
});

// ---------- the row under the sheet ----------
let lastTpl = '';
async function dice() {
  let T; do T = pickOne(TEMPLATES); while (T.id === lastTpl || T.id === doc.tpl); lastTpl = T.id; const style = T.id === 'siegel' ? 'quadrat' : T.id === 'chalipa' ? 'nastaliq' : T.id === 'tughra' ? pickOne(['thuluth', 'naskh', 'ruqaa']) : pickOne(['thuluth', 'thuluth', ...STYLES.map(s => s.id)].filter(s => s !== 'quadrat')); await useTpl(T, { style });
  if (Math.random() < .6) { colours(pickOne(SETS)); past.pop(); bar(); } toast(`${T.name}, ${styleOf(style).name}`);
}
async function vary() { const L = cur(); if (L?.kind !== 'text') return; const key = () => scene(cur().t).pieces.map(p => p.d.length + ':' + p.x0.toFixed(0) + ':' + p.y0.toFixed(0)).join(), was = key(), t = { ...L.t, edits: {} }; part = null; for (let i = 0; i < 6; i++) { upd(sel, { t: { ...t, seed: luck() } }); if (key() !== was) break; } if (key() === was) upd(sel, { t: { ...t, kash: +(.1 + Math.random() * .85).toFixed(2) } }); commit(); draw(); if (tab === 'edit') view(); }
const GO = { dice, vary, text: newText, dup: () => deep && part !== null ? DO.pdup() : twin(), up: () => shift(1), down: () => shift(-1), mid: () => align('c'), del: () => deep && part !== null ? DO.phide() : drop(), ok: () => { choose(null); view(); draw(); } };
$('#go').addEventListener('click', e => { const b = e.target.closest('button'); if (b) GO[b.dataset.go](); });
$('#undo').innerHTML = icon('undo'); $('#redo').innerHTML = icon('redo'); $('#undo').addEventListener('click', () => back(past, next)); $('#redo').addEventListener('click', () => back(next, past));
addEventListener('keydown', e => {
  if (e.target.matches?.('textarea,input[type=text]') || $('#dlg').open) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (c && k === 'z') { e.preventDefault(); return e.shiftKey ? back(next, past) : back(past, next); } if (c && k === 'y') { e.preventDefault(); return back(next, past); } if (!sel || e.target.matches?.('input')) return;
  if (c && k === 'd') { e.preventDefault(); return GO.dup(); } if (k === 'delete' || k === 'backspace') { e.preventDefault(); return GO.del(); } if (k === 'escape') return GO.ok(); const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (d && !e.target.closest?.('nav') && !cur().lock) { e.preventDefault(); const n = e.shiftKey ? 20 : 3; shape(state(), d[0] * n, d[1] * n); clearTimeout(cv.t); cv.t = setTimeout(commit, 300); }
});

// ---------- keep and save ----------
function shot(n, bare) { const k = n / Math.max(doc.w, doc.h), c = Object.assign(document.createElement('canvas'), { width: Math.round(doc.w * k), height: Math.round(doc.h * k) }); render(c.getContext('2d'), doc, [k, 0, 0, k, 0, 0], { bare }); return c; }
$('#keep').addEventListener('click', () => { const s = shot(300), t = Object.assign(document.createElement('canvas'), { width: s.width, height: s.height }), x = t.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, t.width, t.height); x.drawImage(s, 0, 0); const a = store.get('album', []); a.unshift({ id: uid(), d: doc, t: t.toDataURL('image/jpeg', .82) }); toast(store.set('album', a) ? 'In der Sammlung abgelegt' : 'Der Speicher ist voll. Bitte ältere Blätter löschen.'); if (tab === 'album') view(); });
const dlg = $('#dlg'); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
let dl; const host = () => dl ||= (window.claude?.use ? Promise.race([window.claude.use('downloads').catch(() => null), new Promise(r => setTimeout(r, 8000, null))]) : Promise.resolve(null)); host();
const blob = c => new Promise(r => c.toBlob(r, 'image/png')), fname = x => `khatt-${doc.tpl || 'blatt'}.${x}`;
async function give(data, name) {
  const d = await host(); if (d) { try { await d.save({ filename: name, data }); dlg.close(); toast('Gespeichert'); } catch (e) { if (e?.code !== 'declined') $('#dmsg').textContent = 'Das Speichern ging nicht. Das Bild oben lässt sich gedrückt halten oder mit rechts anklicken und sichern.'; } return; }
  const f = new File([data], name, { type: data.type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); dlg.close(); } catch (e) { if (e.name !== 'AbortError') link(data, name); } return; } link(data, name);
}
function link(data, name) { const u = URL.createObjectURL(data), a = Object.assign(document.createElement('a'), { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3e4); dlg.close(); toast('Gespeichert'); }
$('#save').addEventListener('click', () => {
  dlg.innerHTML = `<h2>Bild speichern</h2><img alt="Vorschau" style="max-height:42dvh;object-fit:contain"><button class="big" data-s="png">Als Bild (PNG, 3000 Punkte lang)</button><button class="big alt" data-s="clear">Ohne Papier (PNG, durchsichtig)</button><button class="big alt" data-s="svg">Für Druck und Plotter (SVG)</button><p class="note" id="dmsg" role="status"></p><button class="chip" data-s="">Schließen</button>`;
  dlg.querySelector('img').src = shot(1200).toDataURL('image/png'); dlg.showModal();
  dlg.onclick = async e => { const b = e.target.closest('[data-s]'); if (!b) return; const s = b.dataset.s; if (!s) return dlg.close(); $('#dmsg').textContent = 'Einen Moment'; await new Promise(r => setTimeout(r, 30)); if (s === 'svg') await give(new Blob([toSVG(doc)], { type: 'image/svg+xml' }), fname('svg')); else await give(await blob(shot(3000, s === 'clear')), fname('png')); if ($('#dmsg')?.textContent === 'Einen Moment') $('#dmsg').textContent = ''; };
});

// ---------- start ----------
async function start(h) {
  doc = upgrade(h?.doc || store.get('doc', null) || store.get('state', null)) || { v: 2, w: 1414, h: 1000, bg: { paper: 'tiefgruen' }, layers: [], a: PHRASES[0][0], b: PHRASES[5][0] }; const fresh = !doc.layers.length && !store.get('doc', null); if (h?.tab) tab = h.tab;
  size(); new ResizeObserver(size).observe(cv); view(); bar(); if (fresh) { try { doc = await make(TEMPLATES[0], doc.a, doc.b); } catch { toast('Die Schriften ließen sich nicht laden. Bitte Verbindung prüfen.'); } size(); view(); } last = snap(); await refresh(); if (fresh) hint('');
  const keep = new Set([doc, ...store.get('album', []).map(a => a.d).filter(Boolean)].flatMap(uses)); for (const k of await idb('readonly', s => s.getAllKeys()) || []) if (!keep.has(k) && !assets.has(k)) idb('readwrite', s => s.delete(k));
}
window.khatt = { get doc() { return doc; }, set doc(d) { doc = d; choose(null); size(); refresh(); }, get sel() { return sel; }, get part() { return part; }, toSVG: () => toSVG(doc), take };
window.claude?.hot?.snapshot?.(() => ({ doc, tab })); if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
if ('serviceWorker' in navigator && /^(https:|http:\/\/localhost)/.test(location.href) && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
