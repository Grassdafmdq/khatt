// Video: das Blatt entsteht nach und nach. Jeder Schritt blendet zwischen zwei fertig gezeichneten Zuständen über, das letzte Bild ist genau das Blatt.
import { render, traces } from './doc.js';

const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), rest = () => new Promise(r => setTimeout(r));
export const KINDS = [['schreiben', 'Schreiben'], ['aufbau', 'Ebene für Ebene'], ['bluehen', 'Aufblühen'], ['glanz', 'Gold glänzt'], ['zoom', 'Kamerafahrt']];
/** layers in groups that appear together; texts and pen drawings stand alone */
function steps(d, each, max) {
  const g = []; for (const L of d.layers) { if (L.hide) continue; const solo = each || L.kind === 'text' || L.kind === 'pen'; if (L.clip && g.length) g[g.length - 1].l.push(L); else if (solo || !g.length || g[g.length - 1].solo) g.push({ l: [L], solo }); else g[g.length - 1].l.push(L); }
  while (g.length > max) { let k = 0, b = 1e9; for (let i = 0; i + 1 < g.length; i++) { const n = g[i].l.length + g[i + 1].l.length + (g[i].solo && !each ? 5 : 0) + (g[i + 1].solo && !each ? 5 : 0); if (n < b) { b = n; k = i; } } g.splice(k, 2, { l: [...g[k].l, ...g[k + 1].l], solo: false }); } return g.map(x => x.l);
}
/** prepares all pictures; returns { w, h, draw(c, t) } with t from 0 to 1, drawn in rising order */
export async function film(d, kind, long = 1080) {
  const k = long / Math.max(d.w, d.h), w = Math.round(d.w * k / 2) * 2, h = Math.round(d.h * k / 2) * 2, m = [w / d.w, 0, 0, h / d.h, 0, 0], shot = (doc, z = 1, o) => { const c = mk(Math.round(w * z), Math.round(h * z)), x = c.getContext('2d'); if (!o?.bare) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } render(x, doc, [m[0] * z, 0, 0, m[3] * z, 0, 0], o); return c; };
  if (kind === 'zoom') { const big = shot(d, 1.9); return { w, h, draw(c, t) { const e = ease(t / .86), z = 1.9 - .9 * e, W = w / z, H = h / z, fx = .5 + .16 * (1 - e) * Math.cos(e * 3), fy = .46 + .04 * e + .1 * (1 - e) * Math.sin(e * 3); c.imageSmoothingQuality = 'high'; c.drawImage(big, clampTo(fx * w - W / 2, w - W) * 1.9, clampTo(fy * h - H / 2, h - H) * 1.9, W * 1.9, H * 1.9, 0, 0, w, h); } }; }
  if (kind === 'glanz') { const all = shot(d), ink = shot(d, 1, { bare: true }), tmp = mk(w, h), x = tmp.getContext('2d'); return { w, h, draw(c, t) { c.drawImage(all, 0, 0); for (const s of [t * 1.5 - .12, t * 1.5 - .72]) { if (s < -.05 || s > 1.05) continue; const p = s * (w + h * .5) , b = w * .17; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); const g = x.createLinearGradient(p - b, 0, p + b, b * .7); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,250,225,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(ink, 0, 0); c.drawImage(tmp, 0, 0); } } }; }
  const g = steps(d, kind === 'aufbau', kind === 'bluehen' ? 1 : kind === 'aufbau' ? 12 : 9), S = [shot({ ...d, layers: [] })]; for (let i = 0; i < g.length; i++) { await rest(); const on = new Set(g.slice(0, i + 1).flat().map(l => l.id)); S.push(shot({ ...d, layers: d.layers.filter(l => on.has(l.id)) })); }
  const tr = g.map(l => kind === 'schreiben' ? l.flatMap(traces) : []), cost = g.map((l, i) => kind !== 'schreiben' ? 1 : tr[i].length ? 1.6 + Math.min(4, tr[i].length * .32) : .8), sum = cost.reduce((a, b) => a + b, 0) || 1, end = .84, from = []; cost.reduce((a, b) => (from.push(a), a + b), 0);
  const mask = mk(w, h), X = mask.getContext('2d'), tmp = mk(w, h), T = tmp.getContext('2d'); let at = -1, last = -1;
  const reveal = (i, p) => { // everything written up to p on the mask
    if (at !== i || p < last) { X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, w, h); at = i; } last = p; const l = tr[i], n = l.length, lap = Math.min(2.2, 1 + n * .06), q = p * (n - 1 + lap);
    l.forEach((s, j) => { const a = (q - j) / lap; if (a <= 0 || a > 1.6 && s.done === i + '|1') return; const e = Math.min(1, a); X.save(); X.setTransform(...m); X.transform(...s.m); X.fillStyle = X.strokeStyle = '#000'; X.lineCap = X.lineJoin = 'round'; if (s.line) { const c = Math.max(1, Math.ceil(e * s.line.length)); X.lineWidth = s.w; X.beginPath(); s.line.slice(0, c).forEach((v, b) => X[b ? 'lineTo' : 'moveTo'](v[0], v[1])); if (c === 1) X.lineTo(s.line[0][0] + .1, s.line[0][1]); X.stroke(); } else { const W = s.x1 - s.x0 + 2 * s.pad, H = s.y1 - s.y0 + 2 * s.pad, sl = H * .25, x = s.x1 + s.pad + sl - (W + 2 * sl) * e; X.beginPath(); X.moveTo(x + sl, s.y0 - s.pad); X.lineTo(s.x1 + s.pad + 2 * sl, s.y0 - s.pad); X.lineTo(s.x1 + s.pad + 2 * sl, s.y1 + s.pad); X.lineTo(x - sl, s.y1 + s.pad); X.closePath(); X.clip(); const P = s.path ||= new Path2D(s.d); X.fill(P); X.lineWidth = s.pad * 2; X.stroke(P); } X.restore(); });
  };
  return { w, h, draw(c, t) {
    c.globalAlpha = 1; if (!g.length || t >= end) { c.drawImage(S[S.length - 1], 0, 0); return; } const q = t / end * sum; let i = 0; while (i + 1 < g.length && q >= from[i + 1]) i++; const p = Math.min(1, (q - from[i]) / cost[i]); c.drawImage(S[i], 0, 0);
    if (kind === 'bluehen') { const R = Math.hypot(w, h) * .56, r = ease(p) * R * 1.25; T.globalCompositeOperation = 'source-over'; T.clearRect(0, 0, w, h); T.drawImage(S[i + 1], 0, 0); T.globalCompositeOperation = 'destination-in'; const f = T.createRadialGradient(w / 2, h / 2, Math.max(0, r - R * .25), w / 2, h / 2, Math.max(1, r)); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); T.fillStyle = f; T.fillRect(0, 0, w, h); c.drawImage(tmp, 0, 0); return; }
    if (tr[i].length) { reveal(i, Math.min(1, p / .86)); T.globalCompositeOperation = 'source-over'; T.clearRect(0, 0, w, h); T.drawImage(S[i + 1], 0, 0); T.globalCompositeOperation = 'destination-in'; T.drawImage(mask, 0, 0); c.drawImage(tmp, 0, 0); if (p > .84) { c.globalAlpha = ease((p - .84) / .16); c.drawImage(S[i + 1], 0, 0); c.globalAlpha = 1; } return; }
    c.globalAlpha = ease(p); c.drawImage(S[i + 1], 0, 0); c.globalAlpha = 1;
  } };
}
const clampTo = (v, m) => Math.max(0, Math.min(m, v));
const TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
export const videoType = () => typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? null : TYPES.find(t => MediaRecorder.isTypeSupported(t)) || null;
/** plays the film on the canvas; with rec it is recorded and the file returned. stop() ends it early */
export function play(c, F, secs, rec, tick) {
  const x = c.getContext('2d'); let raf = 0, over = false, done; const p = new Promise(r => { done = r; }); let R = null; const parts = [];
  if (rec) { const type = videoType(); R = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 9e6 }); R.ondataavailable = e => e.data.size && parts.push(e.data); R.onstop = () => done(over === 'cut' ? null : new Blob(parts, { type: type.split(';')[0] })); R.onerror = () => { over = 'cut'; cancelAnimationFrame(raf); done(null); }; }
  const finish = why => { if (over) return; over = why; cancelAnimationFrame(raf); if (R && R.state !== 'inactive') R.stop(); else done(null); };
  x.setTransform(1, 0, 0, 1, 0, 0); F.draw(x, 0); if (R) R.start(500); let t0 = 0; const step = now => { t0 ||= now; const t = Math.min(1, (now - t0) / 1000 / secs); x.setTransform(1, 0, 0, 1, 0, 0); F.draw(x, t); tick?.(t); if (t >= 1) setTimeout(() => finish('end'), R ? 200 : 0); else raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
  return { done: p, stop: () => finish('cut') };
}
