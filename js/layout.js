// Setzt Wörter in Formen. Ergebnis: { pieces:[{id,d,x0,x1,y0,y1,em}], deco:[{d,k}], shape:'pfad' }, alles in 1000 × 1000.
import { shapeWord, styleOf, pull, pulls, slots, strip, comps } from './text.js';
import { formOf, flat, moon, wave, arch, poly, ell } from './shapes.js';
import { kufiWord, outline } from './kufi.js';

export function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), F = v => v.toFixed(1);

/** bend every contour of a word with f(x, y) -> [X, Y] */
let SPLIT = false;
function warp(w, f, id, em) {
  const p = bend(w, f, id, em); if (SPLIT && w.adv !== undefined) { const c = comps(w); if (c.length > 1) p.parts = c.map((cs, i) => bend({ cs }, f, id + '.' + i, em)); } return p;
}
const loose = list => list.flatMap(p => p.parts || p);
function bend(w, f, id, em) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, d = '';
  const P = (x, y) => { const p = f(x, y); if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; return F(p[0]) + ' ' + F(p[1]); };
  for (const c of w.cs) { d += 'M' + P(...c.s); for (const q of c.c) d += 'C' + P(q[0], q[1]) + ' ' + P(q[2], q[3]) + ' ' + P(q[4], q[5]); d += 'Z'; }
  return { id, d, x0, x1, y0, y1, em };
}

// ---------- one line ----------
const BINS = 72;
function build(style, words, gap = 1) {
  const sp = styleOf(style).space * gap, items = []; let x = 0;
  for (const t of words) { const w = shapeWord(style, t.s); if (!w.ok && !w.cs.length) continue; x -= w.adv; items.push({ w, x, t }); x -= sp; }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const { w, x } of items) { x0 = Math.min(x0, x + w.x0); x1 = Math.max(x1, x + w.x1); y0 = Math.min(y0, w.y0); y1 = Math.max(y1, w.y1); }
  if (!items.length) { x0 = 0; x1 = 1; y0 = -1; y1 = 0; }
  const W = x1 - x0, H = Math.max(.2, y1 - y0), top = new Float32Array(BINS).fill(1), bot = new Float32Array(BINS).fill(1);
  for (const { w, x } of items) for (const c of w.cs) { let px = c.s[0], py = c.s[1]; for (const q of c.c) {
    const a = clamp(Math.floor((Math.min(px, q[4]) + x - x0) / W * BINS) - 1, 0, BINS - 1), b = clamp(Math.floor((Math.max(px, q[4]) + x - x0) / W * BINS) + 1, 0, BINS - 1), t = (Math.min(py, q[5]) - y0) / H, u = (y1 - Math.max(py, q[5])) / H;
    for (let i = a; i <= b; i++) { if (t < top[i]) top[i] = t; if (u < bot[i]) bot[i] = u; } px = q[4]; py = q[5];
  } }
  return { items, words, x0, x1, y0, y1, W, H, a: W / H, top, bot };
}
/** pull letters until the line reaches the wanted proportion */
function stretch(style, line, aim, rnd, cap = 9) {
  if (!pulls(style) || aim <= line.a * 1.04) return line;
  const ws = line.words.map(t => ({ ...t, k: 0, best: (slots(t.s)[0] || [0, 0])[1] })), raw = ws.map(t => t.s), can = ws.filter(t => t.best); if (!can.length) return line;
  can.forEach(t => { t.best *= .75 + rnd() * .5; }); let cur = line; const lim = cap * can.length;
  for (let n = 0; n < lim; n++) {
    can.sort((a, b) => b.best / (1 + b.k * .45) - a.best / (1 + a.k * .45)); const t = can.find(c => c.k < cap * 1.6); if (!t) break; t.k++; const next = build(style, ws.map((q, i) => ({ ...q, s: pull(raw[i], q.k) })));
    if (next.a > aim * 1.03 && n) break; cur = next; if (cur.a >= aim) break;
  }
  return cur;
}
/** cut the words into n lines so that every line suits its width */
function breaks(len, wid) {
  const m = len.length, n = wid.length, sum = [0]; len.forEach((l, i) => sum.push(sum[i] + l)); const c = sum[m] / wid.reduce((a, b) => a + b, 0);
  const D = [new Float64Array(m + 1).fill(1e18)], B = [null]; D[0][0] = 0;
  for (let i = 1; i <= n; i++) { D[i] = new Float64Array(m + 1).fill(1e18); B[i] = new Int32Array(m + 1); for (let j = i; j <= m - (n - i); j++) for (let k = i - 1; k < j; k++) { const e = Math.log((sum[j] - sum[k]) / (wid[i - 1] * c)), v = D[i - 1][k] + e * e; if (v < D[i][j]) { D[i][j] = v; B[i][j] = k; } } }
  const out = []; let j = m; for (let i = n; i > 0; i--) { const k = B[i][j]; out.unshift([k, j]); j = k; } return { cut: out, bad: Math.sqrt(D[n][m] / n) };
}
/** heights of the lines: same letter size everywhere, neighbours slide into each other's gaps */
function balance(lines, g, gap) {
  const n = lines.length, T = g.Y1 - g.Y0; let h = lines.map(() => T / n), y = [], ov = [];
  const place = () => {
    ov = lines.map((l, i) => { if (i === n - 1) return 0; const m = lines[i + 1]; let q = 1e9; for (let b = 0; b < BINS; b++) q = Math.min(q, l.bot[b] * h[i] + m.top[b] * h[i + 1]); return clamp(q - gap, -gap, .42 * Math.min(h[i], h[i + 1])); });
    const f = (T + ov.reduce((a, b) => a + b, 0)) / h.reduce((a, b) => a + b, 0); h = h.map(v => v * f); ov = ov.map(v => v * f); let p = g.Y0; y = h.map((v, i) => { const a = p; p += v - ov[i]; return [a, a + v]; });
    const over = y[n - 1][1] - g.Y1; y = y.map(([a, b]) => [a - over * (a - g.Y0) / T, b - over * (b - g.Y0) / T]);
  };
  place(); let wid;
  for (let it = 0; it < 14; it++) { wid = y.map(([a, b]) => (g.w(lerp(a, b, .2)) + g.w(lerp(a, b, .5)) + g.w(lerp(a, b, .8))) / 3); const want = lines.map((l, i) => wid[i] / l.a), m = want.reduce((a, b) => a + b, 0) / n; h = h.map((v, i) => lerp(v, clamp(want[i], m * .4, m * 2.4) * T / m / n, .6)); place(); }
  const k = lines.map((l, i) => wid[i] / (y[i][1] - y[i][0]) / l.a); return { y, k: Math.exp(k.reduce((a, b) => a + Math.log(b), 0) / n), ks: k };
}
function fit(style, words, g, o, rnd) {
  let best; const base = words.length, maxR = o.once ? 1 : Math.max(1, Math.ceil((o.lines || 1) / base), base > 14 ? 1 : 7), jit = Array.from({ length: 40 }, () => 1 + (rnd() - .5) * .5);
  for (let r = 1; r <= maxR; r++) {
    const W = []; for (let i = 0; i < r; i++) words.forEach((s, j) => W.push({ s, id: i * base + j })); const nat = W.map(t => shapeWord(style, t.s).adv + styleOf(style).space);
    const lo = o.lines ? Math.min(o.lines, W.length) : 1, hi = o.lines ? lo : Math.min(W.length, 13);
    for (let n = lo; n <= hi; n++) {
      const wid = Array.from({ length: n }, (_, i) => g.w(lerp(g.Y0, g.Y1, (i + .5) / n))), b = breaks(nat, wid), lines = b.cut.map(([a, z]) => build(style, W.slice(a, z))), q = balance(lines, g, o.gap);
      const c = ((q.k < 1 ? 1.9 : pulls(style) ? o.kw ?? .62 : 1.1) * Math.abs(Math.log(q.k)) + b.bad * .5 + (o.rep ?? .15) * (r - 1) + .012 * n) * jit[n] + .02; if (!best || c < best.c) best = { c, lines, q, r, n };
    }
    if (base > 14) break;
  }
  const kash = o.kash ?? .5, k = best.q.k; let lines = best.lines.map((l, i) => stretch(style, l, l.a * Math.max(1, best.q.ks[i]) ** Math.min(1, kash * 1.9) * (1 + Math.max(0, kash - .5) * 1.2), rnd));
  return { lines, q: balance(lines, g, o.gap), k };
}

// ---------- silhouette with lines ----------
function geometry(polys, half) {
  const N = 1000, L = new Float32Array(N + 1).fill(NaN), R = new Float32Array(N + 1).fill(NaN), T = new Float32Array(N + 1).fill(NaN), B = new Float32Array(N + 1).fill(NaN);
  const scan = (A, Z, ix) => { for (const p of polys) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], [lo, hi] = a[ix] < b[ix] ? [a, b] : [b, a]; for (let k = Math.max(0, Math.ceil(lo[ix])); k <= Math.min(N, hi[ix]); k++) { const v = lerp(lo[1 - ix], hi[1 - ix], hi[ix] === lo[ix] ? 0 : (k - lo[ix]) / (hi[ix] - lo[ix])); if (!(A[k] <= v)) A[k] = v; if (!(Z[k] >= v)) Z[k] = v; } } };
  scan(L, R, 1); scan(T, B, 0);
  if (half) for (let i = 0; i <= N; i++) if (L[i] === L[i]) { L[i] = Math.max(L[i], 500 + 4); if (R[i] < 506) R[i] = 506; }
  let a = 0, b = N; while (!(L[a] === L[a]) && a < N) a++; while (!(L[b] === L[b]) && b > 0) b--; let mw = 0; for (let i = a; i <= b; i++) mw = Math.max(mw, R[i] - L[i]);
  const soft = A => { const o = A.slice(); for (let i = a; i <= b; i++) { let s = 0, c = 0; for (let k = -22; k <= 22; k++) { const j = i + k; if (j >= a && j <= b) { s += A[j]; c++; } } o[i] = s / c; } return o; }; const l = soft(L), r = soft(R); let tau = mw * .2;
  // blunt ends start on a wide chord and bulge out to the edge, pointed ends start near the tip
  const from = (i, d) => { let j = i; while (r[j] - l[j] < tau && j > a - 1 && j < b + 1) j += d; while (r[j] - l[j] < mw * .6 && Math.abs(j - i) < (b - a) * .075) j += d; return j; };
  const Y0 = from(a, 1), Y1 = from(b, -1);
  const at = (A, y) => { y = clamp(y, a, b); const i = Math.floor(y); return lerp(A[i], A[Math.min(b, i + 1)], y - i); };
  return { Y0, Y1, a, b, w: y => at(r, y) - at(l, y), l: y => at(l, y), top: x => { const i = clamp(Math.round(x), 0, N); return T[i] === T[i] ? T[i] : Y0; }, bot: x => { const i = clamp(Math.round(x), 0, N); return B[i] === B[i] ? B[i] : Y1; } };
}
function rows(style, words, polys, o, rnd) {
  const g = geometry(polys, o.mirror), { lines, q } = fit(style, words, g, o, rnd), out = [];
  lines.forEach((l, i) => { const [ya, yb] = q.y[i], first = !i, last = i === lines.length - 1, h = yb - ya, inset = 3;
    const map = (x, y) => {
      const v = clamp((y - l.y0) / l.H, 0, 1), u = (x - l.x0) / l.W, Y = lerp(ya, yb, v), M = lerp(Y, (ya + yb) / 2, .3), X = g.l(M) + inset + u * (g.w(M) - 2 * inset); let Z = Y;
      if (first) Z += clamp(g.top(X) - g.Y0, -h * .75, h * .5) * (1 - v) ** 1.7; if (last) Z += clamp(g.bot(X) - g.Y1, -h * .5, h * .6) * v ** 1.7; return [X, Z];
    };
    for (const { w, x, t } of l.items) { const p = warp(w, (a, b) => map(a + x, b), t.id, h / l.H); out.push(p); }
  });
  if (!o.mirror) return out;
  const half = []; for (let y = g.a; y <= g.b; y += 4) half.push([g.l(y) + g.w(y), y]); o.sym = poly([...half, ...half.slice().reverse().map(([x, y]) => [1000 - x, y])]);
  const half2 = loose(out); return [...half2, ...half2.map((p, i) => { const d = p.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => F(1000 - x) + ' ' + y); return { ...p, d, x0: 1000 - p.x1, x1: 1000 - p.x0, id: 'm' + p.id }; })];
}

// ---------- bands ----------
const pick = (P, u) => { const t = clamp(u, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(t)), f = t - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; };
const long = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
function band(style, words, s, o, rnd) {
  let T = 0; const n = s.top.length; for (let i = 0; i < n; i++) T += Math.hypot(s.top[i][0] - s.bot[i][0], s.top[i][1] - s.bot[i][1]) / n;
  const g = { Y0: 0, Y1: T * 1.12, w: y => lerp(long(s.top), long(s.bot), clamp(y / T, 0, 1)) }, { lines, q } = fit(style, words, g, { ...o, rep: .02, kw: 1.3, lines: o.lines || s.n || 0 }, rnd), out = [];
  lines.forEach((l, i) => { const [a, b] = q.y[i]; for (const { w, x, t } of l.items) out.push(warp(w, (X, Y) => { const u = lerp(.012, .988, (X + x - l.x0) / l.W), v = lerp(a, b, (Y - l.y0) / l.H) / g.Y1, A = pick(s.top, u), B = pick(s.bot, u); return [lerp(A[0], B[0], v), lerp(A[1], B[1], v)]; }, t.id, (b - a) / l.H)); });
  return out;
}

// ---------- free line ----------
function free(style, words, o, rnd) {
  if (o.rise) return stairs(style, words, o, rnd);
  const W = words.map((s, id) => ({ s, id })), n = o.lines ? Math.min(o.lines, W.length) : 1, nat = W.map(t => shapeWord(style, t.s).adv + styleOf(style).space), b = breaks(nat, Array(n).fill(1));
  let ls = b.cut.map(([a, z]) => build(style, W.slice(a, z))); const kash = o.kash ?? .5, m = Math.max(...ls.map(l => l.W)); ls = ls.map(l => stretch(style, l, l.a * (n > 1 ? m / l.W : 1) * (1 + kash * .7), rnd));
  const M = Math.max(...ls.map(l => l.W)), sum = ls.reduce((a, l) => a + l.H * 1.04, 0), s = Math.min(900 / M, 860 / sum); let y = 500 - sum * s / 2; const out = [];
  for (const l of ls) { for (const { w, x, t } of l.items) out.push(warp(w, (X, Y) => [500 + (X + x - (l.x0 + l.x1) / 2) * s, y + (Y - l.y0) * s], t.id, s)); y += l.H * 1.04 * s; } return out;
}

/** every word one step higher than the one before, tucked under its neighbour */
function stairs(style, words, o, rnd) {
  const kash = o.kash ?? .5, sp = -.25, L = words.map((s, id) => ({ id, w: shapeWord(style, pull(s, Math.round(kash * 3 * (.5 + rnd())))) })).filter(t => t.w.cs.length); let x = 0, y = 0; const up = Math.sign(o.rise) * Math.max(Math.abs(o.rise), L.reduce((a, t) => a + t.w.adv, 0) / L.length * .5); for (const t of L) { x -= t.w.adv; t.x = x; t.y = y; x -= sp; y -= up * (.75 + rnd() * .5); }
  return settle(L);
}
/** scale and centre freely placed words: 0.9 of the sheet, or the given radius */
function settle(L) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const { w, x, y } of L) { x0 = Math.min(x0, x + w.x0); x1 = Math.max(x1, x + w.x1); y0 = Math.min(y0, y + w.y0); y1 = Math.max(y1, y + w.y1); }
  const s = Math.min(900 / (x1 - x0), 900 / (y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; return L.map(({ w, x, y, id }) => warp(w, (a, b) => [500 + (a + x - cx) * s, 500 + (b + y - cy) * s], id, s));
}

// ---------- istif: whole words, one pen width, pushed together like the stones of a wall ----------
function istif(style, words, o, rnd) {
  const [ax, ay, pw] = o.it, kash = o.kash ?? .5, base = words.map((s, id) => ({ s, id })).filter(t => shapeWord(style, t.s).cs.length); if (!base.length) return { pieces: [] };
  const G = 200, C = G / 2, best = { v: -1 }, runs = o.quick ? 4 : base.length > 14 ? 5 : base.length > 7 ? 14 : 30, t0 = performance.now(), norm = (x, y) => ((Math.abs(x) / ax) ** pw + (Math.abs(y) / ay) ** pw) ** (1 / pw), masks = new Map();
  const ink = (s, q) => { const k = s + '|' + q.toFixed(2); if (masks.has(k)) return masks.get(k); const w = shapeWord(style, s), mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2, d = bend(w, (x, y) => [500 + (x - mx) * q * U, 500 + (y - my) * q * U], 0, 1).d, p = new Path2D(d), m = raster(c => { c.fill(p); c.lineWidth = 9; c.stroke(p); }), pts = []; for (let i = 0; i < m.length; i++) if (m[i]) pts.push((i % N) - N / 2, Math.floor(i / N) - N / 2); for (let i = 0; i < Math.min(80, pts.length / 2); i++) { const j = Math.floor(rnd() * pts.length / 2); [pts[2 * i], pts[2 * j]] = [pts[2 * j], pts[2 * i]]; [pts[2 * i + 1], pts[2 * j + 1]] = [pts[2 * j + 1], pts[2 * i + 1]]; } const r = { w, mx, my, pts }; masks.set(k, r); return r; };
  for (let run = 0; run < runs && (performance.now() - t0 < 600 || !run); run++) {
    const T = base.map(t => ({ ...t, s: pull(t.s, rnd() < .25 + kash * .5 ? Math.round(rnd() * (1 + kash * 5)) : 0) })), W = T.map(t => shapeWord(style, t.s)), area = W.reduce((a, w) => a + (w.x1 - w.x0) * (w.y1 - w.y0), 0), R = Math.sqrt(area * .8 / (4 * ax * ay)), wide = Math.max(...W.map(w => w.x1 - w.x0));
    const q = Math.min(62 / (R * Math.max(ax, ay)), 150 / wide), rows = o.lines ? Math.min(o.lines, T.length) : Math.max(1, Math.min(T.length, Math.round(Math.sqrt(T.length * ay / ax * 1.5) + (rnd() - .5) * 1.8)));
    const cut = breaks(W.map(w => w.adv + .1), Array(rows).fill(1)).cut, H = R * ay * q, B = R * ax * q, goal = [], line = []; cut.forEach(([a, z], i) => { const y = rows === 1 ? 0 : (-.72 + 1.44 * i / (rows - 1)) * H, sum = W.slice(a, z).reduce((p, w) => p + w.adv, 0); let x = sum / 2; for (let k = a; k < z; k++) { line[k] = i; goal[k] = [Math.max(-B, Math.min(B, (x - W[k].adv / 2) * q)), y]; x -= W[k].adv; } });
    const used = new Uint8Array(G * G), put = [], free = (p, X, Y) => { for (let i = 0; i < p.length; i += 2) { const x = p[i] + X, y = p[i + 1] + Y; if (x < 0 || y < 0 || x >= G || y >= G || used[y * G + x]) return false; } return true; }, stamp = (p, X, Y, v) => { for (let i = 0; i < p.length; i += 2) { const x = p[i] + X, y = p[i + 1] + Y; if (v) used[y * G + x]++; else used[y * G + x]--; } };
    const seat = (k, m) => { // the free place that keeps the outline tight; reading order is a hard rule: lines from top to bottom, words from right to left
      const p = m.pts, n = Math.min(60, p.length / 2), g = goal[k]; let hit, hv = 1e9; const step = 3, look = (x0, x1, y0, y1, st) => { for (let Y = y0; Y <= y1; Y += st) for (let X = x0; X <= x1; X += st) {
        let v = .011 * Math.hypot(X - C - g[0], (Y - C - g[1]) * 1.25); if (v >= hv) continue; let wrong = 0; for (const o of put) { const d = o.k < k ? 1 : -1, dx = (o.X - X) * d, dy = (Y - o.Y) * d; if (line[o.k] !== line[k] ? dy < .4 * q * Math.abs(line[o.k] - line[k]) : dx < .2 * q + .15 * (W[o.k].x1 - W[o.k].x0 + W[k].x1 - W[k].x0) * q || Math.abs(dy) > .62 * q) { wrong = 1; break; } } if (wrong) continue;
        let a = 0, mx = 0; for (let i = 0; i < n; i++) { const r = norm(p[2 * i] + X - C, p[2 * i + 1] + Y - C) / (R * q); a += r * r; if (r > mx) mx = r; } v += a / n * .7 + mx * .9; if (v < hv && free(p, X, Y)) { hv = v; hit = [X, Y]; } } };
      look(C - 80, C + 80, C - 80, C + 80, step); if (hit) look(hit[0] - 2, hit[0] + 2, hit[1] - 2, hit[1] + 2, 1); return hit; };
    let bad = 0; const M = T.map(t => ink(t.s, q)); for (let k = 0; k < T.length && !bad; k++) { const h = seat(k, M[k]); if (!h) { bad = 1; break; } stamp(M[k].pts, ...h, 1); put.push({ k, X: h[0], Y: h[1] }); } if (bad) continue;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < put.length; i++) { const e = put[i]; stamp(M[e.k].pts, e.X, e.Y, 0); put.splice(i, 1); const h = seat(e.k, M[e.k]) || [e.X, e.Y]; put.splice(i, 0, { k: e.k, X: h[0], Y: h[1] }); stamp(M[e.k].pts, ...h, 1); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, cells = 0; for (const e of put) { const p = M[e.k].pts; cells += p.length / 2; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i] + e.X); x1 = Math.max(x1, p[i] + e.X); y0 = Math.min(y0, p[i + 1] + e.Y); y1 = Math.max(y1, p[i + 1] + e.Y); } }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let mx = 0; for (const e of put) { const p = M[e.k].pts; for (let i = 0; i < p.length; i += 2) mx = Math.max(mx, norm(p[i] + e.X - cx, p[i + 1] + e.Y - cy)); } const v = cells / (mx * mx) * (.94 + rnd() * .12); if (v > best.v) Object.assign(best, { v, put, M, T, q, cx, cy, mx });
  }
  if (best.v < 0) return { pieces: free(style, words, { ...o, rise: 0, lines: Math.max(1, Math.round(Math.sqrt(base.length * ay / ax * 1.4))) }, rnd) };
  const S = 432 / Math.max(ax, ay) / best.mx, pieces = best.put.map(e => { const m = best.M[e.k], s = S * best.q; return warp(m.w, (x, y) => [500 + (x - m.mx) * s + (e.X - best.cx) * S, 500 + (y - m.my) * s + (e.Y - best.cy) * S], best.T[e.k].id, s); }); pieces.sort((a, b) => a.id - b.id);
  const rr = 432 / Math.max(ax, ay) * 1.02, shape = pw > 4 ? poly([[500 - ax * rr, 500 - ay * rr], [500 + ax * rr, 500 - ay * rr], [500 + ax * rr, 500 + ay * rr], [500 - ax * rr, 500 + ay * rr]]) : poly(Array.from({ length: 120 }, (_, i) => { const a = i * Math.PI / 60, c = Math.cos(a), n = Math.sin(a), e = 2 / pw; return [500 + ax * rr * Math.sign(c) * Math.abs(c) ** e, 500 + ay * rr * Math.sign(n) * Math.abs(n) ** e]; })); return { pieces, shape };
}

// ---------- circles ----------
function ringLine(style, words, R, aim, rnd, kash) {
  const len = words.length; let best;
  for (let r = 1; r <= 14; r++) { const W = []; for (let i = 0; i < r; i++) words.forEach((s, j) => W.push({ s, id: i * len + j })); const l = build(style, W, 1.4), a = l.a * (1 + .06), h = 2 * Math.PI * R / (a + Math.PI), c = Math.abs(Math.log(h / aim)) * (h > aim ? 2 : 1); if (!best || c < best.c) best = { c, l, h, r }; else if (h < aim * .4) break; }
  if (best.h > aim * 1.15) { const l = stretch(style, best.l, 2 * Math.PI * R / aim - Math.PI, rnd, 12); best.l = l; best.h = Math.min(best.h, 2 * Math.PI * R / (l.a * 1.06 + Math.PI), aim * 1.5); }
  return best;
}
function ring(style, words, o, rnd) {
  const out = [], deco = []; let R = 465, id = 0, aim = (o.dense ? 190 - o.dense * 80 : 150) * (1 + (rnd() - .5) * .5) + 40; const max = o.lines || (rnd() < .4 ? 1 : 2);
  for (let k = 0; k < max && R > 170; k++) {
    const { l, h } = ringLine(style, words, R, Math.min(aim, R * .62), rnd, o.kash), pad = .97; const off = rnd() * 6.28;
    for (const { w, x, t } of l.items) out.push(warp(w, (X, Y) => { const a = off + 2 * Math.PI * pad * (X + x - l.x0) / l.W, r = R - h * (Y - l.y0) / l.H; return [500 + r * Math.cos(a), 500 + r * Math.sin(a)]; }, id + t.id, h / l.H));
    id += 1000; R -= h + 22;
  }
  const q = clamp(R * .8, 20, 230); deco.push({ k: 'orn', d: flower(500, 500, q, 8 + 4 * Math.floor(rnd() * 3)) }); return { pieces: out, deco };
}
function rosette(style, words, o, rnd) {
  const l0 = build(style, words.map((s, id) => ({ s, id }))), rin = 70 + rnd() * 60, rout = 468, h = rout - rin, mid = 2 * Math.PI * (rout * .72); let n = o.lines ? o.lines + 3 : clamp(Math.round(mid / (h * .62 * l0.a) * (.8 + rnd() * .5)), 3, 14);
  const l = stretch(style, l0, mid / n / h * 1.35, rnd), twist = (rnd() < .55 ? 0 : (rnd() < .5 ? -1 : 1) * (.25 + rnd() * .55)), out = [];
  // letters stand with their feet on the rim, the tips meet around the centre
  for (let i = 0; i < n; i++) for (const { w, x, t } of l.items) out.push(warp(w, (X, Y) => { const v = (Y - l.y0) / l.H, a = 2 * Math.PI / n * (i - .965 * (X + x - l.x0) / l.W) + twist * (1 - v), r = rin + h * v; return [500 + r * Math.cos(a), 500 + r * Math.sin(a)]; }, i * words.length + t.id, h / l.H));
  return { pieces: out, deco: [{ k: 'orn', d: flower(500, 500, rin * .72, n) }] };
}
/** small rosette with a hole pattern */
export function flower(x, y, r, n = 8) {
  let d = ''; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, w = Math.PI / n * .82, p = (q, b) => F(x + r * q * Math.cos(a + b)) + ' ' + F(y + r * q * Math.sin(a + b)); d += `M${p(.42, 0)}C${p(.6, w * 1.3)} ${p(.82, w)} ${p(1, 0)}C${p(.82, -w)} ${p(.6, -w * 1.3)} ${p(.42, 0)}Z`; }
  return d + poly(ell(x, y, r * .27, r * .27, 0, Math.PI * 2, 24));
}

// ---------- raster helpers ----------
const N = 250, U = 1000 / N; let cv;
function raster(draw) { cv ||= Object.assign(document.createElement('canvas'), { width: N, height: N }); const c = cv.getContext('2d', { willReadFrequently: true }); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, N, N); c.scale(1 / U, 1 / U); c.fillStyle = c.strokeStyle = '#000'; c.lineJoin = 'round'; draw(c); const p = c.getImageData(0, 0, N, N).data, o = new Uint8Array(N * N); for (let i = 0; i < o.length; i++) o[i] = p[i * 4 + 3] > 100 ? 1 : 0; return o; }
/** distance to the nearest 0 cell */
function dist(m) {
  const D = new Float32Array(N * N), INF = 1e6; for (let i = 0; i < D.length; i++) D[i] = m[i] ? INF : 0; const q = 1.4142;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!D[i]) continue; const e = x === 0 || y === 0 || x === N - 1; let v = e ? 1 : Math.min(D[i], D[i - 1] + 1, D[i - N] + 1, D[i - N - 1] + q, D[i - N + 1] + q); D[i] = v; }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (!D[i]) continue; const e = x === 0 || y === N - 1 || x === N - 1; D[i] = e ? 1 : Math.min(D[i], D[i + 1] + 1, D[i + N] + 1, D[i + N + 1] + q, D[i + N - 1] + q); }
  return D;
}

// ---------- scattered, big to small ----------
function pack(style, words, d, o, rnd) {
  const P = new Path2D(d), free = raster(c => { c.fill(P); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 10; c.stroke(P); }), area = free.reduce((a, b) => a + b, 0); if (area < 400) return [];
  const uniq = [...new Set(words)], out = [], kash = o.kash ?? .5, turn = style === 'quadrat' ? (rnd() < .5 ? [0] : [0, 0, 90, -90]) : [[0], [0, 0, -12, 12], [0, 0, 0, 90, -90], [-24]][Math.floor(rnd() * 4)]; let id = 0;
  const cand = []; if (words.length > 1 && words.length < 9) { // the whole phrase, stacked, once in the middle
    const n = Math.max(1, Math.round(Math.sqrt(words.length * .8))), W = words.map(s => ({ s })), b = breaks(W.map(t => shapeWord(style, t.s).adv + .2), Array(n).fill(1)), ls = b.cut.map(([a, z]) => build(style, W.slice(a, z))), cs = []; let y = 0; const parts = [];
    for (const l of ls) { for (const { w, x } of l.items) parts.push({ w, ox: x - (l.x0 + l.x1) / 2, oy: y - l.y0 }); y += l.H * .92; } parts.forEach(p => { p.oy -= y / 2; }); cand.push({ parts, whole: 1 });
  }
  const single = uniq.flatMap(s => [0, 1, 3, 6].slice(0, pulls(style) && slots(s).length ? 2 + Math.round(kash * 2) : 1).map(k => { const w = shapeWord(style, pull(s, k)); return { parts: [{ w, ox: -(w.x0 + w.x1) / 2, oy: -(w.y0 + w.y1) / 2 }] }; })).filter(c => c.parts[0].w.cs.length); if (!single.length) return [];
  const mask = (c, s, rot) => { const co = Math.cos(rot), si = Math.sin(rot), pts = []; let d = ''; for (const { w, ox, oy } of c.parts) d += warp(w, (x, y) => { const X = (x + ox) * s, Y = (y + oy) * s; return [500 + X * co - Y * si, 500 + X * si + Y * co]; }).d; const m = raster(k => { const p = new Path2D(d); k.fill(p); k.lineWidth = U; k.stroke(p); }); for (let i = 0; i < m.length; i++) if (m[i]) pts.push((i % N) - N / 2, Math.floor(i / N) - N / 2); return pts; };
  const min = lerp(40, 13, o.dense ?? .5), gap = 1; let whole = cand[0], placed = 0; const D = dist(free); let cx = 0, cy = 0, cw = 0; for (let i = 0; i < D.length; i++) { const w = D[i] ** 3; cx += w * (i % N); cy += w * Math.floor(i / N); cw += w; } cx /= cw; cy /= cw;
  const put = (c, s, rot, X, Y) => { const co = Math.cos(rot), si = Math.sin(rot); for (const { w, ox, oy } of c.parts) out.push(warp(w, (x, y) => { const a = (x + ox) * s, b = (y + oy) * s; return [(X + .5) * U + a * co - b * si, (Y + .5) * U + a * si + b * co]; }, id++, s)); };
  const stamp = (pts, X, Y) => { for (let i = 0; i < pts.length; i += 2) for (let a = -gap; a <= gap; a++) for (let b = -gap; b <= gap; b++) { const x = pts[i] + X + a, y = pts[i + 1] + Y + b; if (x >= 0 && y >= 0 && x < N && y < N) free[y * N + x] = 0; } };
  const ok = (pts, X, Y) => { for (let i = 0; i < pts.length; i += 2) { const x = pts[i] + X, y = pts[i + 1] + Y; if (x < 0 || y < 0 || x >= N || y >= N || !free[y * N + x]) return false; } return true; };
  const shuffle = pts => { const n = pts.length / 2; for (let i = 0; i < Math.min(60, n); i++) { const j = Math.floor(rnd() * n); [pts[2 * i], pts[2 * j]] = [pts[2 * j], pts[2 * i]]; [pts[2 * i + 1], pts[2 * j + 1]] = [pts[2 * j + 1], pts[2 * i + 1]]; } return pts; };
  if (!whole) whole = single[Math.floor(rnd() * single.length)];
  for (let s = 420; s > 24; s *= .93) { const pts = shuffle(mask(whole, s, 0)); let hit; for (let t = 0; t < 500 && !hit; t++) { const q = Math.min(1, t / 250) * 45, X = Math.round(cx + (rnd() - .5) * q * 2), Y = Math.round(cy + (rnd() - .5) * q * 2); if (ok(pts, X, Y)) hit = [X, Y]; } if (hit) { put(whole, s * .985, 0, ...hit); stamp(pts, ...hit); placed = s; break; } }
  let s = Math.max(min, placed * .62); const t0 = performance.now();
  while (s >= min && performance.now() - t0 < 1600) {
    let got = 0, tries = s > 60 ? 10 : 16; for (let k = 0; k < tries; k++) {
      const c = single[Math.floor(rnd() * single.length)], rot = turn[Math.floor(rnd() * turn.length)] * Math.PI / 180, pts = shuffle(mask(c, s, rot)), cells = []; for (let i = 0; i < free.length; i++) if (free[i]) cells.push(i); if (!cells.length) return out;
      let n = 0; for (let t = 0; t < 700 && n < (s < 40 ? 5 : 2); t++) { const i = cells[Math.floor(rnd() * cells.length)], X = i % N, Y = Math.floor(i / N); if (ok(pts, X, Y)) { put(c, s * .985, rot, X, Y); stamp(pts, X, Y); n++; got++; } }
    }
    if (!got || rnd() < .4) s *= .86;
  }
  return out;
}

// ---------- text along the outline, ring by ring ----------
function contour(D, lev) {
  const seg = new Map(), g = (x, y) => D[y * N + x] - lev, key = p => p[0].toFixed(3) + ',' + p[1].toFixed(3), add = (a, b) => { seg.set(key(a), [a, b]); };
  for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) {
    const a = g(x, y), b = g(x + 1, y), c = g(x + 1, y + 1), d = g(x, y + 1), k = (a > 0) | (b > 0) << 1 | (c > 0) << 2 | (d > 0) << 3; if (!k || k === 15) continue;
    const T = [x + a / (a - b), y], R = [x + 1, y + b / (b - c)], B = [x + d / (d - c), y + 1], L = [x, y + a / (a - d)];
    // inside to the right of the direction, so loops run clockwise on screen
    const M = { 1: [[L, T]], 2: [[T, R]], 3: [[L, R]], 4: [[R, B]], 5: [[L, T], [R, B]], 6: [[T, B]], 7: [[L, B]], 8: [[B, L]], 9: [[B, T]], 10: [[T, R], [B, L]], 11: [[B, R]], 12: [[R, L]], 13: [[R, T]], 14: [[T, L]] }[k]; for (const [p, q] of M) add(p, q);
  }
  const out = []; while (seg.size) { const [k0, s] = seg.entries().next().value; let c = s; const loop = []; let k = k0; while (c) { loop.push([(c[0][0] + .5) * U, (c[0][1] + .5) * U]); seg.delete(k); k = key(c[1]); c = seg.get(k); } if (loop.length > 12) out.push(loop); } return out;
}
function even(P, n, closed = true) { const Q = closed ? [...P, P[0]] : P, L = long(Q), out = []; let i = 0, s = 0, seg = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]); for (let k = 0; k < n; k++) { const t = L * k / (closed ? n : n - 1); while (s + seg < t && i < Q.length - 2) { s += seg; i++; seg = Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]); } const f = seg ? (t - s) / seg : 0; out.push([lerp(Q[i][0], Q[i + 1][0], f), lerp(Q[i][1], Q[i + 1][1], f)]); } return out; }
const smooth = (P, r) => P.map((_, i) => { let x = 0, y = 0, n = 0; for (let k = -r; k <= r; k++) { const q = P[(i + k + P.length) % P.length], w = r + 1 - Math.abs(k); x += q[0] * w; y += q[1] * w; n += w; } return [x / n, y / n]; });
function lines(style, words, d, o, rnd) {
  const P = new Path2D(d), D = dist(raster(c => c.fill(P))), h = lerp(120, 48, o.dense ?? .5) * (1 + (rnd() - .5) * .2), out = []; let id = 0;
  const base = words.map((s, j) => ({ s, id: j })), one = build(style, base), sp = styleOf(style).space / one.H;
  for (let k = 0; k < 12; k++) {
    const loops = contour(D, (h * .5 + k * h * .93) / U); if (!loops.length) break;
    for (const lp of loops) {
      let C = even(lp, 400); const L0 = long([...C, C[0]]); if (L0 < h * 2.2) continue; C = even(smooth(C, Math.round(clamp(h * .55 / (L0 / 400), 2, 40))), 400); const L = long([...C, C[0]]); if (L < h * 2) continue;
      const nr = C.map((_, i) => { const a = C[(i + 397) % 400], b = C[(i + 3) % 400], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; }), full = L / (h * .94);
      let r = Math.max(0, Math.floor(full / (one.a + sp) + .25)), W; if (r) { W = []; for (let i = 0; i < r; i++) W.push(...base.map(t => ({ ...t, id: i * words.length + t.id }))); } else { W = []; let a = 0; for (const t of base) { const q = build(style, [...W, t]).a; if (q > full * 1.15 && W.length) break; W.push(t); a = q; } if (a > full * 1.5 || a < full * .3 && one.a > full) continue; }
      let l = build(style, W); l = stretch(style, l, full - sp, rnd, 6); const off = rnd(), pad = l.a / (l.a + sp);
      for (const { w, x, t } of l.items) out.push(warp(w, (X, Y) => { const u = (((off + pad * (X + x - l.x0) / l.W) % 1) + 1) % 1 * 400, i = Math.floor(u) % 400, j = (i + 1) % 400, f = u - Math.floor(u), v = (.5 - (Y - l.y0) / l.H) * h * .94; return [lerp(C[i][0], C[j][0], f) + lerp(nr[i][0], nr[j][0], f) * v, lerp(C[i][1], C[j][1], f) + lerp(nr[i][1], nr[j][1], f) * v]; }, id + t.id, h / l.H)); id += 500;
    }
  }
  return out;
}

// ---------- square seal ----------
function block(words, o, rnd) {
  const K = words.map(s => ({ s, max: slots(s, true).length })), bm = (ws, W) => { // one line, exactly W cells wide
    const ks = ws.map(() => 0), wid = () => ws.reduce((a, w, i) => a + kufiWord(pull(w.s, ks[i], 99, true)).w, 0) + (ws.length - 1); let g = 0; while (wid() < W && g++ < 200) { const c = ws.map((w, i) => i).filter(i => ws[i].max); if (!c.length) break; ks[c[Math.floor(rnd() * c.length)]]++; } if (wid() > W) return null;
    let rest = W - wid(); const cells = []; let x = W; ws.forEach((w, i) => { const k = kufiWord(rnd() < .5 ? pull(w.s, ks[i], 99, true) : pull(w.s, ks[i], Math.max(2, Math.ceil(ks[i] / Math.max(1, w.max))), true)); x -= k.w; for (const [a, b] of k.cells) cells.push([a + x, b, w.id]); x--; if (i < ws.length - 1) { const q = Math.round(rest / (ws.length - 1 - i)); x -= q; rest -= q; } }); return cells;
  };
  const out = [], deco = [], put = (cells, s, ox, oy, id) => { let d = ''; for (const l of outline(cells)) d += 'M' + l.map(([a, b]) => F(ox + a * s) + ' ' + F(oy + b * s)).join('L') + 'Z'; const X = cells.map(c => c[0]), Y = cells.map(c => c[1]); out.push({ id, d, x0: ox + Math.min(...X) * s, x1: ox + (Math.max(...X) + 1) * s, y0: oy + Math.min(...Y) * s, y1: oy + (Math.max(...Y) + 1) * s, em: s * 6 }); };
  const nat = K.reduce((a, w) => a + kufiWord(w.s).w + 1, -1); let S, all = [], best;
  if (words.length <= 2 && nat <= 26 && o.lines !== 1) { // the same words on all four sides
    for (let t = 0; t < 30; t++) { const c0 = bm(K, nat + Math.floor(rnd() * 5)); if (!c0) continue; const w = Math.max(...c0.map(c => c[0])) + 1, a = Math.min(...c0.map(c => c[1])), h = Math.max(...c0.map(c => c[1])) + 1 - a, n = Math.max(w + h + 1, 2 * h + 1), fill = c0.length * 4 / (n * n); if (!best || fill > best.fill) best = { fill, n, h, c: c0.map(([x, y, id]) => [x + n - h - 1 - w, y - a, id]) }; }
    if (best) { S = best.n; const turn = ([x, y], k) => { for (let i = 0; i < k; i++) [x, y] = [S - 1 - y, x]; return [x, y]; }; for (let k = 0; k < 4; k++) for (const c of best.c) all.push([...turn(c, k), k * 100 + c[2]]); const hole = S - 2 * best.h - 2; best.hole = hole; }
  }
  if (!best) {
    const rep = words.length < 3 ? 3 : 1, W0 = []; for (let r = 0; r < rep; r++) K.forEach((k, i) => W0.push({ ...k, id: r * K.length + i })); W0.forEach((w, i) => { w.id = i; }); const len = W0.map(w => kufiWord(w.s).w + 1);
    for (let n = o.lines || 1; n <= (o.lines || Math.min(W0.length, 14)); n++) { const cut = breaks(len, Array(Math.min(n, W0.length)).fill(1)).cut, w0 = Math.max(...cut.map(([a, b]) => len.slice(a, b).reduce((p, q) => p + q, -1)));
      for (let t = 0, T = Math.max(6, Math.round(160 / W0.length)); t < Math.min(40, T); t++) { const W = w0 + Math.floor(rnd() * 5), cells = [], has = new Set(); let base = 0, fail = 0;
        cut.forEach(([a, b], i) => { if (fail) return; let bestL; for (let q = 0; q < 7; q++) { const L = bm(W0.slice(a, b), W); if (!L) { fail = 1; return; } let dy = i ? base + 2 : 0; if (i) while (L.some(([x, y]) => { for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) if (has.has((x + u) + ',' + (y + dy + v))) return true; return false; })) dy++; if (!bestL || dy < bestL.dy) bestL = { L, dy }; } base = bestL.dy; for (const [x, y, id] of bestL.L) { cells.push([x, y + base, id]); has.add(x + ',' + (y + base)); } });
        if (fail) continue; const y0 = Math.min(...cells.map(c => c[1])), H = Math.max(...cells.map(c => c[1])) + 1 - y0, c = Math.abs(Math.log(W / H)) - cells.length / (W * H) * .8; if (!best || c < best.c) best = { c, W, H, cells: cells.map(([x, y, id]) => [x, y - y0, id]) }; } }
    if (!best) return { pieces: [], deco }; S = Math.max(best.W, best.H); all = best.cells;
  }
  const w = best.W || S, h = best.H || S, m = 3, s = 860 / (Math.max(w, h) + 2 * m - 2), ox = 500 - w * s / 2, oy = 500 - h * s / 2, by = new Map(); for (const c of all) (by.get(c[2]) || by.set(c[2], []).get(c[2])).push(c); for (const [id, c] of by) put(c, s, ox, oy, id);
  const a = ox - 2 * s, b = oy - 2 * s, W = (w + 4) * s, H = (h + 4) * s, box = (x, y, w, h) => `M${F(x)} ${F(y)}L${F(x + w)} ${F(y)}L${F(x + w)} ${F(y + h)}L${F(x)} ${F(y + h)}Z`, rev = (x, y, w, h) => `M${F(x)} ${F(y)}L${F(x)} ${F(y + h)}L${F(x + w)} ${F(y + h)}L${F(x + w)} ${F(y)}Z`; deco.push({ k: 'frame', d: box(a, b, W, H) + rev(a + s, b + s, W - 2 * s, H - 2 * s) });
  const cell = (x, y, n) => box(ox + x * s, oy + y * s, n * s, n * s), hol = (x, y, n) => rev(ox + x * s, oy + y * s, n * s, n * s), used = new Set(all.map(c => c[0] + ',' + c[1]));
  if (best.hole > 0) for (let q = best.hole, p = best.h + 1; q > 0; q -= 4, p += 2) { deco.push({ k: 'orn', d: cell(p, p, q) + (q > 2 ? hol(p + 1, p + 1, q - 2) : '') }); for (let x = p; x < p + q; x++) for (let y = p; y < p + q; y++) used.add(x + ',' + y); }
  if (o.fill) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let ok = 1; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (used.has((x + i) + ',' + (y + j))) ok = 0; if (ok) { deco.push({ k: 'orn', d: cell(x, y, 1) }); used.add(x + ',' + y); } }
  return { pieces: out, deco, grid: 1, shape: box(a - s, b - s, W + 2 * s, H + 2 * s) };
}

// ---------- pen ----------
/** area a broad nib covers along the points */
export function nib(P, w, deg) {
  const a = deg * Math.PI / 180; let d = '';
  const at = p => { const q = w * (p[2] ?? 1) / 2; return [p[0] - Math.cos(a) * q, p[1] + Math.sin(a) * q, p[0] + Math.cos(a) * q, p[1] - Math.sin(a) * q]; };
  if (P.length === 1) { const [x, y] = P[0], s = w * .5; return `M${F(x)} ${F(y - s * 1.1)}L${F(x + s)} ${F(y)}L${F(x)} ${F(y + s * 1.1)}L${F(x - s)} ${F(y)}Z`; }
  for (let i = 1; i < P.length; i++) { const p = at(P[i - 1]), q = at(P[i]), c = [p[0], p[1], p[2], p[3], q[2], q[3], q[0], q[1]], area = (c[4] - c[0]) * (c[7] - c[3]) - (c[6] - c[2]) * (c[5] - c[1]); const o = area > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]; d += 'M' + o.map(k => F(c[k * 2]) + ' ' + F(c[k * 2 + 1])).join('L') + 'Z'; }
  return d;
}
function tughra(style, words, o, rnd) {
  const pen = (d, w, a = 62, f) => { const P = even(flat(d)[0], 90, false); return nib(P.map((p, i) => [...p, f ? f(i / 89) : 1]), w, a); }, taper = t => .35 + .65 * Math.sin(Math.PI * clamp(t, .06, .94)) ** .5, tip = t => .25 + .75 * Math.min(1, (1 - t) * 4), deco = [];
  const add = d => deco.push({ k: 'pen', d });
  // the text heap (sere) under the arms
  const heap = 'M350 615C480 590 640 585 800 598C815 700 780 810 690 890C580 940 450 930 360 880C325 800 325 700 350 615Z', p = rows(style, words, flat(heap), { ...o, mirror: false, once: words.length > 1, gap: 2 }, rnd);
  const j = (rnd() - .5) * 30;
  // three shafts with their pennants
  [[455, 128 + j], [545, 78], [635, 122 - j]].forEach(([x, y], i) => { add(pen(`M${x} ${y}C${x + 10} ${y + 130} ${x + 6} 400 ${x - 4} 598`, 25, 20, t => .55 + .45 * t)); add(pen(`M${x + 2} ${y + 6}C${x + 74} ${y + 66} ${x + 40} ${y + 170} ${x + 78} ${y + 236}C${x + 104} ${y + 296} ${x + 86} ${y + 372} ${x + 58} ${y + 420}`, 17, 70, tip)); });
  // two loops to the left and the arms to the right
  add(pen('M372 850C240 905 60 840 48 650C38 480 190 380 340 420C470 456 600 540 760 566C850 578 930 560 975 520', 27, 58, taper));
  add(pen('M372 790C280 830 135 780 130 655C126 540 235 475 345 502C470 532 600 590 750 612C840 622 915 606 958 572', 22, 58, taper));
  add(pen('M640 895C780 870 850 770 838 640', 18, 40, t => 1 - t * .7));
  for (const [x, y] of [[205, 650], [262, 650], [234, 690]]) deco.push({ k: 'orn', d: nib([[x, y]], 26, 0) });
  return { pieces: p, deco };
}

// ---------- fill the gaps with small marks ----------
/** neutral filler signs of the old masters; they carry no vowel, so the reading stays the same */
export const SIGNS = {
  tirfil: r => nib([[-r * .9, -r * .7], [-r * .5, -r * .1], [-r * .1, r * .6], [r * .1, r * .1], [r * .35, -r * .5], [r, -r]], r * .5, 35),
  welle: r => nib([[-r * 1.3, r * .1], [-r * .8, -r * .35], [-r * .2, -r * .05], [r * .4, r * .3], [r * .9, r * .1], [r * 1.3, -r * .35]], r * .5, 60),
  haken: r => nib([[-r * .5, -r * .8], [-r * .75, -r * .1], [-r * .3, r * .55], [r * .35, r * .45], [r * .8, -r * .15]], r * .45, 50),
};
function marks(sc, d, style, rnd, kind) {
  const S = d && new Path2D(d), m = raster(c => { if (S) c.fill(S); else c.fillRect(0, 0, 1000, 1000); c.globalCompositeOperation = 'destination-out'; for (const p of [...sc.pieces, ...sc.deco]) c.fill(new Path2D(p.d)); }), D = dist(m), out = [], sq = style === 'quadrat', em = sc.pieces.map(p => p.em).sort((a, b) => a - b)[sc.pieces.length >> 1] || 100, cap = clamp(em * .075, 5, 26);
  const c = []; for (let i = 0; i < D.length; i++) if (D[i] * U > cap * 1.45) c.push(i); c.sort((a, b) => D[b] - D[a]); const put = [];
  for (const i of c) { const x = (i % N + .5) * U, y = (Math.floor(i / N) + .5) * U, r = Math.min(cap, D[i] * U * .52); if (put.length > (kind === 'zeichen' ? 22 : 45)) break; if (put.some(q => Math.hypot(q[0] - x, q[1] - y) < cap * (kind === 'zeichen' ? 9 : 6.6))) continue; put.push([x, y]); const big = D[i] * U > cap * 4;
    if (kind === 'zeichen' && !sq) { const n = Object.keys(SIGNS), f = SIGNS[n[Math.floor(rnd() * n.length)]](r * 1.5); out.push({ k: 'orn', d: f.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => F(+a + x) + ' ' + F(+b + y)) }); continue; }
    out.push({ k: 'orn', d: sq ? `M${F(x - r)} ${F(y - r)}L${F(x + r)} ${F(y - r)}L${F(x + r)} ${F(y + r)}L${F(x - r)} ${F(y + r)}Z` : big ? flower(x, y, cap * 2.1, 6 + 2 * Math.floor(rnd() * 2)) : nib([[x, y]], r * 1.8, 0) }); }
  return out;
}

export const COMPS = [['auto', 'Automatisch'], ['rows', 'Zeilen'], ['mirror', 'Gespiegelt'], ['pack', 'Dicht gestreut'], ['line', 'Umrisslinien']];
/** state -> scene */
export function compose(st) {
  const f = formOf(st.form), rnd = rng(st.seed || 1), words = (st.raw ? st.text : st.marks ? st.text.replace(/ـ/g, '') : strip(st.text)).split(/\s+/).filter(w => /[\u0620-\u06d3]/.test(w)).slice(0, 80), empty = { pieces: [], deco: [], shape: '' }; if (!words.length) return empty;
  SPLIT = false; const o = { quick: st.quick, rise: f.rise, it: f.it, lines: st.lines || 0, kash: st.kash, gap: 7, dense: st.dense ?? .5, fill: st.fill }, style = st.style; let sc, shape = f.d; SPLIT = !!st.split;
  if (f.id === 'eigen') { if (!st.custom) return empty; shape = poly(st.custom); }
  const fitn = f.fit, area = !['free', 'ring', 'rosette', 'tughra', 'block', 'istif'].includes(fitn), c = area && st.comp !== 'auto' ? st.comp : fitn;
  if (f.arc || f.wave || f.bow || f.band) { const s = f.band ? f.band() : f.arc ? moon(f.arc) : f.bow ? arch(f.bow) : wave(); shape = s.d; if (c === 'strip' || c === 'rows' || c === 'mirror') sc = { pieces: band(style, words, s, o, rnd), deco: [] }; }
  if (!sc) {
    if (c === 'istif') { sc = istif(style, words, o, rnd); sc.deco = []; } else if (c === 'free') sc = { pieces: free(style, words, o, rnd), deco: [] }; else if (c === 'ring') sc = ring(style, words, o, rnd); else if (c === 'rosette') sc = rosette(style, words, o, rnd); else if (c === 'tughra') sc = tughra(style, words, o, rnd);
    else if (c === 'block') sc = style === 'quadrat' ? block(words, o, rnd) : { pieces: rows(style, words, flat(shape), o, rnd), deco: [{ k: 'frame', d: 'M60 60L940 60L940 940L60 940ZM78 78L78 922L922 922L922 78Z' }], shape: 'M44 44L956 44L956 956L44 956Z' };
    else if (c === 'pack') sc = { pieces: pack(style, words, shape, o, rnd), deco: [] }; else if (c === 'line') sc = { pieces: lines(style, words, shape, o, rnd), deco: [] };
    else { const q = { ...o, mirror: c === 'mirror' }; sc = { pieces: rows(style, words, flat(f.in || shape), q, rnd), deco: [], shape: q.sym }; }
  }
  sc.pieces = loose(sc.pieces); SPLIT = false; sc.shape = sc.shape || (area ? shape : fitn === 'ring' || fitn === 'rosette' ? poly(ell(500, 500, 474, 474)) : ''); if (st.fill && st.fill !== 'none' && c !== 'free' && c !== 'tughra' && !sc.grid) sc.deco.push(...marks(sc, area || sc.shape ? sc.shape : null, style, rnd, st.fill));
  sc.area = area; return sc;
}
