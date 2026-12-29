// Verzierungen als Pfade um den Punkt (500, 500). Teile: { d } gefüllt, { d, w } als Linie der Breite w.
import { ell, poly, thumb, formOf } from './shapes.js';
import { flower, nib, SIGNS } from './layout.js';
import { shapeWord, hasFont } from './text.js';

const F = v => +v.toFixed(1), P = (x, y) => F(x) + ' ' + F(y), TAU = Math.PI * 2;
/** apply f(x, y) to every point of an absolute path */
const map = (d, f) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => { const p = f(+x, +y); return P(p[0], p[1]); });
const put = (d, x, y, a = 0, s = 1, flip = 1) => { const c = Math.cos(a) * s, n = Math.sin(a) * s; return map(d, (u, v) => [x + u * flip * c - v * n, y + u * flip * n + v * c]); };
const around = (n, f, off = 0) => Array.from({ length: n }, (_, i) => f(off + i * TAU / n, i)).join('');
const ring = (r, w) => ({ d: poly(ell(500, 500, r, r, 0, TAU, 120)), w }), dot = (x, y, r) => poly(ell(x, y, r, r, 0, TAU, 20)), dia = (x, y, r) => `M${P(x, y - r)}L${P(x + r, y)}L${P(x, y + r)}L${P(x - r, y)}Z`;

// building blocks, foot at 0 0, growing upwards
const LEAF = 'M0 0C-26 -30 -28 -70 0 -110C28 -70 26 -30 0 0Z';
const RUMI = 'M0 0C-34 -26 -44 -78 -16 -128C-4 -150 22 -164 52 -160C30 -148 18 -130 18 -108C44 -118 66 -106 72 -82C52 -90 34 -82 26 -62C18 -40 14 -18 0 0Z';
const PALM = 'M0 0C-14 -40 -10 -90 0 -130C10 -90 14 -40 0 0ZM-6 -8C-30 -34 -44 -70 -36 -112C-16 -84 -8 -44 -6 -8ZM6 -8C30 -34 44 -70 36 -112C16 -84 8 -44 6 -8ZM-12 -4C-44 -14 -74 -42 -80 -82C-48 -68 -22 -38 -12 -4ZM12 -4C44 -14 74 -42 80 -82C48 -68 22 -38 12 -4ZM-16 2C-50 10 -86 -4 -104 -34C-68 -38 -36 -24 -16 2ZM16 2C50 10 86 -4 104 -34C68 -38 36 -24 16 2Z';
const TULIP = 'M0 0C-34 -10 -48 -46 -40 -92C-36 -112 -44 -130 -56 -146C-32 -138 -18 -122 -12 -102C-10 -124 -6 -142 0 -156C6 -142 10 -124 12 -102C18 -122 32 -138 56 -146C44 -130 36 -112 40 -92C48 -46 34 -10 0 0Z';
const LOTUS = 'M0 0C-20 -34 -20 -88 0 -128C20 -88 20 -34 0 0ZM-8 0C-44 -20 -62 -62 -54 -104C-26 -82 -10 -42 -8 0ZM8 0C44 -20 62 -62 54 -104C26 -82 10 -42 8 0ZM-14 4C-58 0 -96 -30 -104 -70C-64 -64 -30 -34 -14 4ZM14 4C58 0 96 -30 104 -70C64 -64 30 -34 14 4ZM-22 14C22 34 -22 34 22 14C10 4 -10 4 -22 14Z';
const CARN = 'M0 0C-20 -12 -26 -34 -22 -52L22 -52C26 -34 20 -12 0 0ZM-26 -60C-60 -72 -84 -102 -86 -136L-64 -122L-54 -148L-36 -124L-20 -154L0 -126L20 -154L36 -124L54 -148L64 -122L86 -136C84 -102 60 -72 26 -60Z';
const khatim = (x, y, R, off = 0) => 'M' + Array.from({ length: 16 }, (_, i) => { const a = off + i * Math.PI / 8 - Math.PI / 2, r = i % 2 ? R * .765 : R; return P(x + r * Math.cos(a), y + r * Math.sin(a)); }).join('L') + 'Z';
const girih = (n, k, R, w) => ({ d: Array.from({ length: n }, (_, i) => { const a = i * TAU / n - Math.PI / 2, b = (i + k) * TAU / n - Math.PI / 2; return `M${P(500 + R * Math.cos(a), 500 + R * Math.sin(a))}L${P(500 + R * Math.cos(b), 500 + R * Math.sin(b))}`; }).join(''), w });
const inner = (n, k, R) => R * Math.cos(Math.PI * k / n), glyph = (t, h, st = 'naskh') => { const w = shapeWord(st, t), s = h / Math.max(w.x1 - w.x0, w.y1 - w.y0), x = (w.x0 + w.x1) / 2, y = (w.y0 + w.y1) / 2; return [{ d: w.cs.map(c => 'M' + P(500 + (c.s[0] - x) * s, 500 + (c.s[1] - y) * s) + c.c.map(q => 'C' + [0, 2, 4].map(i => P(500 + (q[i] - x) * s, 500 + (q[i + 1] - y) * s)).join(' ')).join('') + 'Z').join('') }]; };

// a motif set along a rectangle, corners kept free
function along(W, H, m, step, f, gap = step * .5) { let o = ''; const x0 = 500 - W / 2 + m, x1 = 500 + W / 2 - m, y0 = 500 - H / 2 + m, y1 = 500 + H / 2 - m, run = (ax, ay, bx, by, a) => { const L = Math.hypot(bx - ax, by - ay) - 2 * gap, n = Math.max(1, Math.round(L / step)); for (let i = 0; i < n; i++) { const t = (gap + (i + .5) * L / n) / (L + 2 * gap); o += f(ax + (bx - ax) * t, ay + (by - ay) * t, a, L / n); } }; run(x0, y0, x1, y0, 0); run(x1, y0, x1, y1, Math.PI / 2); run(x1, y1, x0, y1, Math.PI); run(x0, y1, x0, y0, -Math.PI / 2); return o; }
const rect = (W, H, m, w) => { const a = W / 2 - m, b = H / 2 - m; return { d: `M${P(500 - a, 500 - b)}L${P(500 + a, 500 - b)}L${P(500 + a, 500 + b)}L${P(500 - a, 500 + b)}Z`, w }; };
const corners = (W, H, m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [500 + x * (W / 2 - m), 500 + y * (H / 2 - m), x, y]);
const scroll = (x, y, sx, sy, s) => { const g = d => map(d, (u, v) => [x + u * s * sx, y + v * s * sy]); return { fill: g(put(RUMI, 74, 70, 2.36, .8)) + g(put(LEAF, 150, 30, 1.75, .7)) + g(put(LEAF, 30, 150, 2.96, .7)) + g(put(LEAF, 96, 96, 2.36, .55)) + g(dot(34, 34, 11)) + g(dot(236, 22, 7)) + g(dot(22, 236, 7)), line: g('M20 250C16 150 40 90 100 100C140 108 132 158 100 150M250 20C150 16 90 40 100 100') }; };

/** id -> [name, group, build(L)]; build gets the layer, frames use L.w and L.h */
const R = {
  'r-doppel': ['Doppellinie', 'Rahmen', L => [rect(L.w, L.h, 34, 12), rect(L.w, L.h, 58, 4)]],
  'r-ecken': ['Rankenecken', 'Rahmen', L => { const s = Math.min(1, Math.min(L.w, L.h) / 1000) * .95, f = [], l = []; for (const [x, y, a, b] of corners(L.w, L.h, 52)) { const q = scroll(x, y, -a, -b, s); f.push(q.fill); l.push(q.line); } return [rect(L.w, L.h, 34, 7), { d: f.join('') }, { d: l.join(''), w: 6 * s }]; }],
  'r-khatim': ['Sternband', 'Rahmen', L => [rect(L.w, L.h, 24, 6), rect(L.w, L.h, 96, 6), { d: along(L.w, L.h, 60, 62, (x, y) => khatim(x, y, 24), 40) + corners(L.w, L.h, 60).map(([x, y]) => khatim(x, y, 30)).join('') }, { d: along(L.w, L.h, 60, 62, (x, y, a, s) => dia(x + Math.cos(a) * s / 2, y + Math.sin(a) * s / 2, 7), 40) }]],
  'r-maeander': ['Kufi-Band', 'Rahmen', L => [rect(L.w, L.h, 22, 8), rect(L.w, L.h, 98, 8), { d: along(L.w, L.h, 60, 76, (x, y, a, s) => put(`M${F(-s / 2)} 22L-26 22L-26 -20L22 -20L22 8L-4 8L-4 -4M22 22L${F(s / 2)} 22M22 8L22 22`, x, y, a), 40), w: 8 }]],
  'r-zopf': ['Flechtband', 'Rahmen', L => { const wave = k => along(L.w, L.h, 56, 64, (x, y, a, s) => put(`M${F(-s / 2)} ${22 * k}C${F(-s / 4)} ${22 * k} ${F(-s / 4)} ${-22 * k} 0 ${-22 * k}C${F(s / 4)} ${-22 * k} ${F(s / 4)} ${22 * k} ${F(s / 2)} ${22 * k}`, x, y, a), 44); return [rect(L.w, L.h, 22, 6), rect(L.w, L.h, 90, 6), { d: wave(1) + wave(-1), w: 9 }, { d: along(L.w, L.h, 56, 64, (x, y) => dot(x, y, 6), 44) + corners(L.w, L.h, 56).map(([x, y]) => flower(x, y, 27, 8)).join('') }]; }],
  'r-perlen': ['Perlen', 'Rahmen', L => [rect(L.w, L.h, 28, 5), rect(L.w, L.h, 70, 5), { d: along(L.w, L.h, 49, 32, (x, y) => dot(x, y, 9), 20) + corners(L.w, L.h, 49).map(([x, y]) => dia(x, y, 17)).join('') }]],
  'r-zinnen': ['Blattkranz', 'Rahmen', L => [rect(L.w, L.h, 74, 7), rect(L.w, L.h, 88, 3), { d: along(L.w, L.h, 70, 54, (x, y, a) => put(LEAF, x, y, a, .46) + put(LEAF, x, y, a - .75, .26) + put(LEAF, x, y, a + .75, .26), 30) + corners(L.w, L.h, 70).map(([x, y, a, b]) => put(LEAF, x, y, Math.atan2(b, a) + Math.PI / 2, .55)).join('') }]],
  'r-schild': ['Eingezogene Ecken', 'Rahmen', L => { const mk = (m, r, w) => { const a = L.w / 2 - m, b = L.h / 2 - m, c = r * .55; return { d: `M${P(500 - a + r, 500 - b)}L${P(500 + a - r, 500 - b)}C${P(500 + a - r, 500 - b + c)} ${P(500 + a - c, 500 - b + r)} ${P(500 + a, 500 - b + r)}L${P(500 + a, 500 + b - r)}C${P(500 + a - c, 500 + b - r)} ${P(500 + a - r, 500 + b - c)} ${P(500 + a - r, 500 + b)}L${P(500 - a + r, 500 + b)}C${P(500 - a + r, 500 + b - c)} ${P(500 - a + c, 500 + b - r)} ${P(500 - a, 500 + b - r)}L${P(500 - a, 500 - b + r)}C${P(500 - a + c, 500 - b + r)} ${P(500 - a + r, 500 - b + c)} ${P(500 - a + r, 500 - b)}Z`, w }; }; return [mk(34, 90, 10), mk(56, 84, 4), { d: corners(L.w, L.h, 62).map(([x, y]) => flower(x, y, 32, 8)).join('') }]; }],
  'r-bogen': ['Gebetsnische', 'Rahmen', L => { const a = L.w / 2 - 40, b = L.h / 2 - 40, x0 = 500 - a, x1 = 500 + a, y0 = 500 - b, y1 = 500 + b, m = 46, h = Math.min(b * .95, a * 1.05), sp = y0 + 60 + h, arc = `C${P(x0 + m, sp - h * .62)} ${P(500 - a * .22, y0 + 60 + h * .3)} ${P(500, y0 + 60)}C${P(500 + a * .22, y0 + 60 + h * .3)} ${P(x1 - m, sp - h * .62)} ${P(x1 - m, sp)}`, s = Math.min(1.1, a / 440); const t = (k, x) => { const q = scroll(x, y0 + 26, k, 1, s * .92); return q; }, l = t(1, x0 + 26), r = t(-1, x1 - 26); return [rect(L.w, L.h, 34, 8), { d: `M${P(x0 + m, y1)}L${P(x0 + m, sp)}${arc}L${P(x1 - m, y1)}`, w: 9 }, { d: l.fill + r.fill }, { d: l.line + r.line, w: 5 }]; }],


  'p-rechteck': ['Rechteck', 'Flächen', L => [{ d: rect(L.w, L.h, 0).d }]],
  ...Object.fromEntries([['kreis', 'Kreis'], ['oval', 'Oval'], ['kartusche', 'Kartusche'], ['medaillon', 'Medaillon'], ['achteck', 'Achteck'], ['khatim', 'Achtstern'], ['zwoelfstern', 'Zwölfstern'], ['schamse', 'Schamse'], ['bluete', 'Vielpass'], ['mihrab', 'Spitzbogen'], ['kiel', 'Kielbogen'], ['hufeisen', 'Hufeisenbogen'], ['vielpass', 'Vielpassbogen'], ['tropfen', 'Tropfen']].map(([i, n]) => ['p-' + i, [n, 'Flächen', () => [{ d: thumb(formOf(i)) }]]])),

  'k-doppel': ['Doppelring', 'Ringe', () => [ring(470, 12), ring(446, 4)]],
  'k-perlen': ['Perlenring', 'Ringe', () => [ring(478, 5), ring(430, 5), { d: around(60, a => dot(500 + 454 * Math.cos(a), 500 + 454 * Math.sin(a), 10)) }]],
  'k-zopf': ['Flechtring', 'Ringe', () => { const w = k => poly(Array.from({ length: 721 }, (_, i) => { const a = i * TAU / 720, r = 446 + k * 20 * Math.sin(a * 24); return [500 + r * Math.cos(a), 500 + r * Math.sin(a)]; })); return [ring(482, 6), ring(410, 6), { d: w(1) + w(-1), w: 8 }, { d: around(48, a => dot(500 + 446 * Math.cos(a), 500 + 446 * Math.sin(a), 4.5), TAU / 96) }]; }],
  'k-strahlen': ['Strahlenkranz', 'Ringe', () => [ring(392, 8), ring(376, 3), { d: around(32, (a, i) => { const x = 500 + 394 * Math.cos(a), y = 500 + 394 * Math.sin(a), q = i % 2 ? 62 : 92; return put(`M-5 0C-4 ${-q * .4} -2 ${-q * .7} 0 ${-q}C2 ${-q * .7} 4 ${-q * .4} 5 0Z`, x, y, a + Math.PI / 2) + (i % 2 ? '' : dot(500 + 452 * Math.cos(a), 500 + 452 * Math.sin(a), 8)); }) }]],
  'k-blatt': ['Blätterring', 'Ringe', () => [ring(396, 7), { d: around(36, a => put(LEAF, 500 + 402 * Math.cos(a), 500 + 402 * Math.sin(a), a + Math.PI / 2, .56)) + around(36, a => dot(500 + 452 * Math.cos(a), 500 + 452 * Math.sin(a), 6), TAU / 72) }]],
  'k-rumi': ['Rankenring', 'Ringe', () => [ring(480, 6), ring(354, 6), { d: around(18, a => put(RUMI, 500 + 372 * Math.cos(a), 500 + 372 * Math.sin(a), a + Math.PI / 2 + .35, .62)) }]],
  'k-stern': ['Sternring', 'Ringe', () => [{ d: khatim(500, 500, 480), w: 10 }, { d: khatim(500, 500, 452), w: 4 }, ring(338, 5)]],
  'k-vielpass': ['Bogenring', 'Ringe', () => { const g = (R, h) => poly(Array.from({ length: 721 }, (_, i) => { const a = i * TAU / 720, r = R + h * Math.abs(Math.sin(a * 8)) ** .55; return [500 + r * Math.cos(a), 500 + r * Math.sin(a)]; })); return [{ d: g(410, 66), w: 9 }, { d: g(388, 62), w: 4 }, { d: around(16, a => dia(500 + 438 * Math.cos(a), 500 + 438 * Math.sin(a), 11), TAU / 32) }]; }],

  'm-schamse': ['Schamse', 'Motive', () => [ring(300, 6), { d: flower(500, 500, 290, 16) + around(16, a => put(LEAF, 500 + 306 * Math.cos(a), 500 + 306 * Math.sin(a), a + Math.PI / 2, 1.1)) + around(16, a => dot(500 + 398 * Math.cos(a), 500 + 398 * Math.sin(a), 9), TAU / 32) }]],
  'm-rosette': ['Rosette', 'Motive', () => [{ d: flower(500, 500, 400, 12) }]],
  'm-girih8': ['Girih 8', 'Motive', () => [ring(440, 9), girih(8, 3, 440, 9), { d: khatim(500, 500, inner(8, 3, 440) * .86, Math.PI / 8) }]],
  'm-girih10': ['Girih 10', 'Motive', () => [ring(440, 9), girih(10, 3, 440, 8), girih(10, 4, 440, 5), { d: flower(500, 500, inner(10, 4, 440) * .85, 10) }]],
  'm-girih12': ['Girih 12', 'Motive', () => [ring(440, 9), girih(12, 5, 440, 7), girih(12, 4, 440, 7), { d: flower(500, 500, inner(12, 5, 440) * .85, 12) }]],
  'm-girih16': ['Girih 16', 'Motive', () => [ring(440, 8), girih(16, 7, 440, 5), girih(16, 5, 440, 5), { d: flower(500, 500, inner(16, 7, 440) * .85, 8) }]],
  'm-khatim': ['Achtstern', 'Motive', () => [{ d: khatim(500, 500, 420) }]],
  'm-khatim2': ['Achtstern offen', 'Motive', () => [{ d: khatim(500, 500, 420), w: 22 }, { d: khatim(500, 500, 340), w: 7 }, { d: flower(500, 500, 210, 8) }]],
  'm-arabeske': ['Arabeske', 'Motive', () => [{ d: around(8, a => put(RUMI, 500 + 90 * Math.cos(a), 500 + 90 * Math.sin(a), a + Math.PI / 2, 1.5) + put(RUMI, 500 + 90 * Math.cos(a), 500 + 90 * Math.sin(a), a + Math.PI / 2, 1.5, -1)) + flower(500, 500, 82, 8) + around(8, a => dia(500 + 372 * Math.cos(a), 500 + 372 * Math.sin(a), 14)) }]],
  'm-palmette': ['Palmette', 'Motive', () => [{ d: put(PALM, 500, 780, 0, 4) + dot(500, 830, 24) }]],
  'm-lotus': ['Lotus', 'Motive', () => [{ d: put(LOTUS, 500, 720, 0, 3.6) }]],
  'm-tulpe': ['Iznik-Tulpe', 'Motive', () => [{ d: put(TULIP, 500, 560, 0, 3) + put(LEAF, 500, 930, -.6, 2.9) + put(LEAF, 500, 930, .6, 2.9) }, { d: 'M500 540L500 935', w: 16 }]],
  'm-nelke': ['Nelke', 'Motive', () => [{ d: put(CARN, 500, 540, 0, 2.7) + put(LEAF, 500, 930, -.75, 2.5) + put(LEAF, 500, 930, .75, 2.5) }, { d: 'M500 530L500 935', w: 14 }]],
  'm-ecke': ['Eckranke', 'Motive', () => { const q = scroll(80, 80, 1, 1, 3.2); return [{ d: q.fill }, { d: q.line, w: 16 }]; }],
  'm-hilal': ['Halbmond', 'Motive', () => [{ d: thumb(formOf('mond')) }]],
  'm-hilalstern': ['Halbmond mit Stern', 'Motive', () => [{ d: put(map(thumb(formOf('mond')), (x, y) => [x - 500, y - 500]), 470, 500, -.45, .92) + khatim(640, 430, 95) }]],
  'm-alem': ['Alem', 'Motive', () => [{ d: put(map(thumb(formOf('mond')), (x, y) => [x - 500, y - 500]), 500, 210, -Math.PI / 2, .3) + 'M484 340L516 340L516 400C570 430 570 500 516 530L516 570C600 610 600 700 516 740L530 950L470 950L484 740C400 700 400 610 484 570L484 530C430 500 430 430 484 400Z' }]],
  'm-moschee': ['Moschee', 'Motive', () => { const mi = x => `M${x - 20} 860L${x - 20} 360L${x - 32} 348L${x + 32} 348L${x + 20} 360L${x + 20} 860ZM${x - 16} 340L${x - 16} 270C${x - 16} 230 ${x - 4} 210 ${x} 160C${x + 4} 210 ${x + 16} 230 ${x + 16} 270L${x + 16} 340Z`; return [{ d: mi(120) + mi(880) + 'M500 190C506 260 700 330 700 480C700 520 690 550 676 572L324 572C310 550 300 520 300 480C300 330 494 260 500 190ZM190 860L190 700C190 660 230 632 270 620L270 590L730 590L730 620C770 632 810 660 810 700L810 860L570 860L570 760C570 710 530 690 500 660C470 690 430 710 430 760L430 860Z' }]; }],
  'm-lampe': ['Moscheelampe', 'Motive', () => [{ d: 'M500 40L500 190M410 300L500 190L590 300', w: 9 }, { d: 'M390 290L610 290C590 350 560 390 560 430C660 460 720 540 720 630C720 740 630 800 560 820L590 900L410 900L440 820C370 800 280 740 280 630C280 540 340 460 440 430C440 390 410 350 390 290Z' + khatim(500, 625, 84).replace(/^M(.*)Z$/, (_, a) => 'M' + a.split('L').reverse().join('L') + 'Z') }]],

  't-raute': ['Linie mit Raute', 'Trenner', () => [{ d: 'M60 500L420 500M580 500L940 500', w: 6 }, { d: dia(500, 500, 30) + dia(436, 500, 12) + dia(564, 500, 12) + dot(56, 500, 9) + dot(944, 500, 9) }]],
  't-ranke': ['Ranke', 'Trenner', () => { let f = flower(500, 500, 46, 8), l = 'M80 500C160 430 240 570 330 500C370 470 410 480 440 500M920 500C840 430 760 570 670 500C630 470 590 480 560 500'; for (const [x, y, a] of [[130, 476, -.5], [200, 498, 2.5], [260, 524, 2.2], [330, 500, .4], [390, 482, -.3]]) f += put(LEAF, x, y, a, .5) + put(LEAF, 1000 - x, y, -a, .5); return [{ d: f + dot(76, 500, 10) + dot(924, 500, 10) }, { d: l, w: 6 }]; }],
  't-palmette': ['Palmettenlinie', 'Trenner', () => [{ d: 'M60 520L380 520M620 520L940 520', w: 6 }, { d: put(PALM, 500, 540, 0, .95) + dia(400, 520, 12) + dia(600, 520, 12) }]],
  't-rumi': ['Doppelranke', 'Trenner', () => [{ d: put(RUMI, 520, 512, 1.35, 1.7) + put(RUMI, 480, 512, -1.35, 1.7, -1) + dia(500, 510, 24) + dot(820, 500, 9) + dot(180, 500, 9) }]],
  't-punkte': ['Drei Punkte', 'Trenner', () => [{ d: dia(500, 500, 40) + dia(400, 500, 28) + dia(600, 500, 28) }]],
  't-sterne': ['Sternreihe', 'Trenner', () => [{ d: [140, 260, 380, 500, 620, 740, 860].map((x, i) => i % 2 ? dia(x, 500, 13) : khatim(x, 500, 32)).join('') }]],

  'z-salla': ['Segen ﷺ', 'Zeichen', () => glyph('ﷺ', 800)], 'z-jalla': ['Dschalla ﷻ', 'Zeichen', () => glyph('ﷻ', 800)], 'z-basmala': ['Basmala ﷽', 'Zeichen', () => glyph('﷽', 920)],
  'z-hizb': ['Hizb ۞', 'Zeichen', () => glyph('۞', 700)], 'z-ayah': ['Versrahmen', 'Zeichen', () => glyph('۝', 760)], 'z-kl1': ['Klammer rechts', 'Zeichen', () => glyph('﴿', 760)], 'z-kl2': ['Klammer links', 'Zeichen', () => glyph('﴾', 760)],
  'z-nuqta': ['Punkt', 'Zeichen', () => [{ d: nib([[500, 500]], 260, 0) }]], 'z-nuqta2': ['Zwei Punkte', 'Zeichen', () => [{ d: nib([[390, 500]], 200, 0) + nib([[610, 500]], 200, 0) }]], 'z-nuqta3': ['Drei Punkte', 'Zeichen', () => [{ d: nib([[390, 580]], 200, 0) + nib([[610, 580]], 200, 0) + nib([[500, 390]], 200, 0) }]],
  ...Object.fromEntries([['fatha', 'Fatha', 'َ'], ['damma', 'Damma', 'ُ'], ['sukun', 'Sukun', 'ْ'], ['schadda', 'Schadda', 'ّ'], ['tanwin', 'Tanwin', 'ً'], ['alif', 'Kleines Alif', 'ٰ'], ['madda', 'Madda', 'ٓ'], ['hamza', 'Hamza', 'ء']].map(([i, n, c]) => ['z-' + i, [n, 'Zeichen', () => glyph(c === 'ء' ? c : '\u00a0' + c, 420)]])),
  ...Object.fromEntries([['tirfil', 'Tirfil'], ['welle', 'Mizan'], ['haken', 'Haken']].map(([i, n]) => ['z-' + i, [n, 'Zeichen', () => [{ d: map(SIGNS[i](190), (x, y) => [x + 500, y + 500]) }]]])),
  ...Object.fromEntries([
    ['lang', 'Langer Zug', 'M930 430C780 520 560 560 360 540C220 526 120 500 60 440', 46], ['kelch', 'Kelch', 'M900 300C880 560 720 700 500 700C280 700 130 580 120 380C118 330 130 290 160 260', 54], ['schleife', 'Schleife', 'M940 380C760 600 420 700 220 600C100 530 130 380 260 390C400 402 380 600 180 720', 42], ['aufstrich', 'Aufstrich', 'M520 940C560 700 560 420 500 180C480 110 440 80 400 120', 62], ['peitsche', 'Peitsche', 'M940 240C820 420 640 520 440 520C300 520 180 480 60 560', 50], ['bogen', 'Großer Bogen', 'M80 300C120 620 380 780 620 700C800 640 900 480 930 260', 58],
  ].map(([i, n, d, w]) => ['s-' + i, [n, 'Schwünge', () => { const v = d.match(/-?\d+/g).map(Number), pts = []; let [x, y] = v; for (let k = 2; k < v.length; k += 6) { const [a, b, c, e, X, Y] = v.slice(k, k + 6); for (let q = pts.length ? 1 : 0; q <= 30; q++) { const t = q / 30, s = 1 - t; pts.push([s ** 3 * x + 3 * s * s * t * a + 3 * s * t * t * c + t ** 3 * X, s ** 3 * y + 3 * s * s * t * b + 3 * s * t * t * e + t ** 3 * Y]); } x = X; y = Y; } const L = pts.length - 1; return [{ d: nib(pts.map((p, k) => [...p, .18 + .82 * Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, .04 + .94 * k / L))) * 1.5)]), w, 52), w: 2, f: 1 }]; }]])),
};
export const ORNS = Object.entries(R).map(([id, [name, g]]) => ({ id, name, g })), isFrame = id => /^r-|^p-rechteck/.test(id);
const memo = new Map();
export function ornament(L) { const f = R[L.orn] || R['m-rosette'], k = L.orn + (isFrame(L.orn) ? `|${L.w}|${L.h}` : ''); if (/^z-/.test(L.orn) && !hasFont('naskh')) return []; if (!memo.has(k)) memo.set(k, f[2]({ w: L.w || 1000, h: L.h || 1000 })); return memo.get(k); }
/** 'v x0 y0 x1 y1' of all points, for the frame on screen and the colour run */
export function bounds(parts) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of parts) { const w = (p.w || 0) / 2; for (const m of p.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) { const x = +m[1], y = +m[2]; if (x - w < a) a = x - w; if (x + w > c) c = x + w; if (y - w < b) b = y - w; if (y + w > d) d = y + w; } } return a > c ? [0, 0, 1000, 1000] : [a, b, c, d]; }

/** tiled grounds for the whole sheet */
export const PATS = [['', 'Ohne'], ['stern', 'Sterne und Kreuze'], ['girih', 'Girih'], ['raute', 'Rauten'], ['schuppe', 'Schuppen'], ['bluete', 'Blüten'], ['blatt', 'Ranken'], ['punkt', 'Punkte']];
export function pattern(id, W, H) {
  const k = `${id}|${W}|${H}`; if (memo.has(k)) return memo.get(k); const S = { stern: 120, girih: 160, raute: 90, schuppe: 90, bluete: 130, blatt: 120, punkt: 48 }[id], nx = Math.ceil(W / S / 2) + 1, ny = Math.ceil(H / S / 2) + 1; let d = '', w = 0;
  for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) { const x = W / 2 + i * S, y = H / 2 + j * S, odd = (i + j) & 1;
    if (id === 'stern') { d += khatim(x, y, S * .541); w = 3; }
    else if (id === 'girih') { const a = S / 2, b = S * .2071; d += `M${P(x - b, y - a)}L${P(x + a, y + b)}M${P(x + b, y - a)}L${P(x - a, y + b)}M${P(x - a, y - b)}L${P(x + b, y + a)}M${P(x + a, y - b)}L${P(x - b, y + a)}` + khatim(x, y, S * .2); w = 3; }
    else if (id === 'raute') d += dia(x + (j & 1 ? S / 2 : 0), y, 9);
    else if (id === 'schuppe') { const X = x + (j & 1 ? S / 2 : 0); d += `M${P(X - S / 2, y)}C${P(X - S / 2, y + S * .62)} ${P(X - S * .12, y + S * .8)} ${P(X, y + S)}C${P(X + S * .12, y + S * .8)} ${P(X + S / 2, y + S * .62)} ${P(X + S / 2, y)}`; w = 3; }
    else if (id === 'bluete') d += odd ? dia(x, y, 8) : flower(x, y, 32, 8);
    else if (id === 'blatt') d += put(RUMI, x, y + 30, odd ? .6 : -.6, .55, odd ? 1 : -1) + dot(x + S / 2, y, 4);
    else d += dot(x + (j & 1 ? S / 2 : 0), y, 4); }
  const out = { d, w }; memo.set(k, out); return out;
}
