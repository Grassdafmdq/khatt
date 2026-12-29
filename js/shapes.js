// Silhouetten in einem Feld von 1000 × 1000. fit: rows = Zeilen, strip = Band, pack = dicht gestreut, line = Umrisslinien.
const ell = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 160) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const poly = p => 'M' + p.map(q => q.map(v => +v.toFixed(1)).join(' ')).join('L') + 'Z';
const mirror = p => { const q = flat(p)[0]; return poly([...q, ...q.slice().reverse().map(([x, y]) => [1000 - x, y])]); };
const star = (n, r, R = 450, off = -Math.PI / 2) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = off + i * Math.PI / n, q = i % 2 ? r : R; return [500 + q * Math.cos(a), 500 + q * Math.sin(a)]; }));
const khatim = () => star(8, 450 * 0.7654, 450, -Math.PI / 2);
const gear = () => poly(Array.from({ length: 361 }, (_, i) => { const a = i * Math.PI / 180, r = 405 + 45 * Math.abs(Math.cos(a * 4)) ** .7; return [500 + r * Math.cos(a), 500 + r * Math.sin(a)]; }));

const gon = (n, R, off) => poly(Array.from({ length: n }, (_, i) => [500 + R * Math.cos(off + i * 2 * Math.PI / n), 500 + R * Math.sin(off + i * 2 * Math.PI / n)]));
const lobes = (n, R, h, e) => poly(Array.from({ length: 721 }, (_, i) => { const a = i * Math.PI / 360, q = R + h * Math.abs(Math.sin(a * n / 2)) ** e; return [500 + q * Math.cos(a), 500 + q * Math.sin(a)]; }));

/** absolute M L C Q Z paths to polygons */
export function flat(d) {
  const out = []; let cur, x = 0, y = 0;
  for (const m of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const v = (m[2].match(/-?[\d.]+/g) || []).map(Number);
    if (m[1] === 'M') { cur = [[v[0], v[1]]]; out.push(cur); [x, y] = v; for (let i = 2; i < v.length; i += 2) cur.push([x = v[i], y = v[i + 1]]); }
    else if (m[1] === 'L') for (let i = 0; i < v.length; i += 2) {
      const X = v[i], Y = v[i + 1], n = Math.max(1, Math.ceil(Math.hypot(X - x, Y - y) / 20)); for (let k = 1; k <= n; k++) cur.push([x + (X - x) * k / n, y + (Y - y) * k / n]); x = X; y = Y;
    } else if (m[1] === 'C') for (let i = 0; i < v.length; i += 6) {
      const [a, b, c, e, X, Y] = v.slice(i, i + 6); for (let k = 1; k <= 28; k++) { const t = k / 28, s = 1 - t; cur.push([s * s * s * x + 3 * s * s * t * a + 3 * s * t * t * c + t * t * t * X, s * s * s * y + 3 * s * s * t * b + 3 * s * t * t * e + t * t * t * Y]); } x = X; y = Y;
    }
  }
  return out;
}

export const FORMS = [
  { id: 'zeile', name: 'Freie Zeile', fit: 'free', g: 'Komposition' },
  { id: 'rechteck', name: 'Stapel', fit: 'rows', g: 'Komposition', d: 'M60 200L940 200L940 800L60 800Z' },
  { id: 'istif', name: 'Istif rund', fit: 'istif', g: 'Komposition', it: [1, 1, 2] },
  { id: 'istif-oval', name: 'Istif oval', fit: 'istif', g: 'Komposition', it: [1.6, 1, 2] },
  { id: 'istif-hoch', name: 'Istif hoch', fit: 'istif', g: 'Komposition', it: [.72, 1, 2] },
  { id: 'istif-tafel', name: 'Istif Tafel', fit: 'istif', g: 'Komposition', it: [1.5, 1, 6] },
  { id: 'istif-quadrat', name: 'Istif Quadrat', fit: 'istif', g: 'Komposition', it: [1, 1, 6] },
  { id: 'auf', name: 'Aufsteigend', fit: 'free', rise: .62, g: 'Komposition' },
  { id: 'bogenzeile', name: 'Bogenzeile', fit: 'strip', g: 'Komposition', bow: [1, 250] },
  { id: 'schale', name: 'Schale', fit: 'strip', g: 'Komposition', bow: [-1, 250] },
  { id: 'tughra', name: 'Tughra', fit: 'tughra', g: 'Komposition' },
  { id: 'kreis', name: 'Kreis', fit: 'rows', g: 'Rund', d: poly(ell(500, 500, 440, 440)) },
  { id: 'ring', name: 'Ring', fit: 'ring', g: 'Rund' },
  { id: 'rosette', name: 'Rosette', fit: 'rosette', g: 'Rund' },
  { id: 'oval', name: 'Oval', fit: 'rows', g: 'Rund', d: poly(ell(500, 500, 460, 310)) },
  { id: 'halbkreis', name: 'Halbkreis', fit: 'rows', g: 'Rund', d: poly([...ell(500, 730, 460, 460, Math.PI, 2 * Math.PI, 90)]) },
  { id: 'bluete', name: 'Vielpass', fit: 'rows', g: 'Rund', d: gear() },
  { id: 'mond', name: 'Halbmond', fit: 'strip', g: 'Rund', arc: { cx: 545, cy: 500, R: 450, ix: 755, iy: 500, r: 345 } },
  { id: 'schamse', name: 'Schamse', fit: 'rows', g: 'Rund', d: lobes(16, 400, 60, .5) },
  { id: 'siegel', name: 'Siegel', fit: 'block', g: 'Tafel', d: 'M100 100L900 100L900 900L100 900Z' },
  { id: 'kartusche', name: 'Kartusche', fit: 'rows', g: 'Tafel', d: 'M190 300C230 330 270 330 310 310L690 310C730 330 770 330 810 300C850 300 870 340 860 380C930 400 965 450 975 500C965 550 930 600 860 620C870 660 850 700 810 700C770 670 730 670 690 690L310 690C270 670 230 670 190 700C150 700 130 660 140 620C70 600 35 550 25 500C35 450 70 400 140 380C130 340 150 300 190 300Z' },
  { id: 'medaillon', name: 'Medaillon', fit: 'rows', g: 'Tafel', d: 'M500 30C530 110 600 130 650 190C720 200 760 250 770 320C840 380 850 440 850 500C850 560 840 620 770 680C760 750 720 800 650 810C600 870 530 890 500 970C470 890 400 870 350 810C280 800 240 750 230 680C160 620 150 560 150 500C150 440 160 380 230 320C240 250 280 200 350 190C400 130 470 110 500 30Z' },
  { id: 'raute', name: 'Raute', fit: 'rows', g: 'Tafel', d: 'M500 40L900 500L500 960L100 500Z' },
  { id: 'achteck', name: 'Achteck', fit: 'rows', g: 'Tafel', d: gon(8, 450, Math.PI / 8) },
  { id: 'sechseck', name: 'Sechseck', fit: 'rows', g: 'Tafel', d: gon(6, 460, 0) },
  { id: 'khatim', name: 'Achtstern', fit: 'rows', g: 'Tafel', d: khatim() },
  { id: 'zwoelfstern', name: 'Zwölfstern', fit: 'rows', g: 'Tafel', d: star(12, 372, 460) },
  { id: 'mihrab', name: 'Spitzbogen', fit: 'rows', g: 'Bögen', d: 'M500 50C560 150 850 230 850 470L850 950L150 950L150 470C150 230 440 150 500 50Z' },
  { id: 'kiel', name: 'Kielbogen', fit: 'rows', g: 'Bögen', d: 'M500 40C515 130 600 170 700 220C810 275 850 350 850 450L850 955L150 955L150 450C150 350 190 275 300 220C400 170 485 130 500 40Z' },
  { id: 'hufeisen', name: 'Hufeisenbogen', fit: 'rows', g: 'Bögen', d: 'M230 955L230 640C120 540 110 330 220 190C290 95 400 45 500 45C600 45 710 95 780 190C890 330 880 540 770 640L770 955Z' },
  { id: 'vielpass', name: 'Vielpassbogen', fit: 'rows', g: 'Bögen', d: 'M150 955L150 520C95 490 95 400 160 380C120 310 170 230 245 240C240 160 320 110 385 145C405 70 460 40 500 40C540 40 595 70 615 145C680 110 760 160 755 240C830 230 880 310 840 380C905 400 905 490 850 520L850 955Z' },
  { id: 'kuppel', name: 'Kuppel', fit: 'rows', g: 'Bögen', d: 'M500 40C515 150 810 270 810 500C810 590 755 650 725 690L810 690L810 950L190 950L190 690L275 690C245 650 190 590 190 500C190 270 485 150 500 40Z' },
  { id: 'laterne', name: 'Laterne', fit: 'rows', g: 'Bögen', d: 'M500 40C520 60 530 90 530 120C620 150 690 210 700 290L745 290L745 345L815 640L725 790L745 790L745 850L640 955L360 955L255 850L255 790L275 790L185 640L255 345L255 290L300 290C310 210 380 150 470 120C470 90 480 60 500 40Z' },
  { id: 'tropfen', name: 'Tropfen', fit: 'rows', g: 'Natur', d: 'M500 40C520 230 820 430 820 660C820 840 680 955 500 955C320 955 180 840 180 660C180 430 480 230 500 40Z' },
  { id: 'blatt', name: 'Blatt', fit: 'rows', g: 'Natur', d: 'M500 40C680 190 800 420 780 610C760 790 640 880 516 905L512 985L488 985L484 905C360 880 240 790 220 610C200 420 320 190 500 40Z' },
  { id: 'zypresse', name: 'Zypresse', fit: 'rows', g: 'Natur', d: 'M500 30C560 200 690 470 680 680C672 820 590 880 522 890L522 975L478 975L478 890C410 880 328 820 320 680C310 470 440 200 500 30Z' },
  { id: 'tulpe', name: 'Tulpe', fit: 'rows', g: 'Natur', d: 'M500 60C560 130 600 200 610 290C660 220 740 150 830 110C860 330 850 560 730 690C660 765 560 790 520 795L520 960L480 960L480 795C440 790 340 765 270 690C150 560 140 330 170 110C260 150 340 220 390 290C400 200 440 130 500 60Z' },
  { id: 'boteh', name: 'Paisley', fit: 'pack', g: 'Natur', d: 'M300 70C520 30 650 160 765 360C865 540 865 760 745 870C625 980 400 970 285 850C175 720 205 560 320 480C430 405 520 380 510 270C503 190 420 150 330 190C285 205 235 150 300 70Z' },
  { id: 'birne', name: 'Birne', fit: 'rows', g: 'Natur', d: 'M500 80C590 80 640 170 640 280C640 420 820 500 820 695C820 865 680 950 500 950C320 950 180 865 180 695C180 500 360 420 360 280C360 170 410 80 500 80Z' },
  { id: 'flamme', name: 'Flamme', fit: 'rows', g: 'Natur', d: 'M545 40C560 200 800 380 810 640C815 840 680 955 500 955C320 955 190 840 195 660C200 520 290 440 330 320C380 370 400 420 405 470C480 380 560 220 545 40Z' },
  { id: 'herz', name: 'Herz', fit: 'rows', g: 'Natur', d: 'M500 930C380 800 70 620 70 340C70 180 190 80 320 80C410 80 470 130 500 210C530 130 590 80 680 80C810 80 930 180 930 340C930 620 620 800 500 930Z' },
  { id: 'welle', name: 'Welle', fit: 'strip', g: 'Natur', wave: 1 },
  { id: 'eigen', name: 'Eigene Form', fit: 'pack', g: 'Eigene' },
  // nicht mehr in der Auswahl, damit ältere gemerkte Blätter sich noch öffnen lassen
  { id: 'apfel', name: 'Apfel', fit: 'rows', g: '', d: 'M500 230C560 160 700 130 800 200C930 300 900 560 820 730C750 880 640 960 570 940C530 928 470 928 430 940C360 960 250 880 180 730C100 560 70 300 200 200C300 130 440 160 500 230Z' },
  { id: 'vogel', name: 'Vogel', fit: 'pack', g: '', d: 'M60 345L165 290C205 205 315 185 380 245C425 288 440 340 485 370C515 230 640 100 850 50C840 200 775 330 700 420C790 455 880 465 975 440C915 545 810 610 705 628C630 770 445 800 330 705C235 625 215 500 190 385Z' },
  { id: 'fisch', name: 'Fisch', fit: 'pack', g: '', d: 'M50 500C200 260 480 225 690 425C770 350 860 280 955 255C900 400 895 600 955 745C860 715 770 655 690 575C480 775 200 740 50 500Z' },
  { id: 'falter', name: 'Falter', fit: 'pack', g: '', d: mirror('M500 330C560 180 720 70 860 90C960 110 950 300 900 420C870 490 800 520 760 530C850 570 880 680 830 780C780 880 640 880 570 760C540 700 515 660 500 640') },
  { id: 'katze', name: 'Katze', fit: 'pack', g: '', d: 'M300 60C340 80 370 115 392 150C430 142 470 142 508 150C530 115 560 80 600 60C625 130 632 210 618 280C612 350 580 395 545 420C660 500 730 620 742 790C800 800 838 760 836 690C834 610 770 570 780 500C786 450 850 440 880 490C950 620 930 860 800 930C770 945 740 950 700 950L240 950C225 900 250 870 290 865C262 720 285 540 355 420C320 395 288 350 282 280C268 210 275 130 300 60Z' },
  { id: 'vase', name: 'Vase', fit: 'rows', g: '', d: 'M370 55L630 55C650 90 620 130 590 165C575 260 600 330 685 400C805 500 835 620 785 740C740 830 680 870 625 890L650 955L350 955L375 890C320 870 260 830 215 740C165 620 195 500 315 400C400 330 425 260 410 165C380 130 350 90 370 55Z' },
  { id: 'kanne', name: 'Kaffeekanne', fit: 'pack', g: '', d: 'M470 50L520 50L530 120C590 145 625 200 630 262L790 262C900 300 885 620 742 715L716 668C805 585 818 385 758 330L640 330C645 400 625 440 645 490C725 570 765 690 745 810C738 865 722 905 742 955L248 955C268 905 253 865 246 810C230 690 285 570 350 490C362 440 352 420 344 395C250 340 170 330 60 262C170 240 290 240 366 262C372 200 402 145 460 120Z' },
  { id: 'schiff', name: 'Segelschiff', fit: 'pack', g: '', d: 'M530 40C710 240 800 440 830 610L548 640L548 690L955 690C910 850 810 935 690 945L320 945C200 935 95 850 45 690L502 690L502 625L200 575C300 380 430 190 530 40Z' },
  { id: 'stern', name: 'Stern', fit: 'pack', g: '', d: star(5, 225, 480) },
];
export const formOf = id => FORMS.find(f => f.id === id) || FORMS[0];

/** little picture for the form buttons */
export function thumb(f, custom) {
  if (f.id === 'eigen') return custom ? poly(custom) : 'M200 620C120 380 380 120 600 220C860 330 900 700 640 800C480 860 260 800 200 620Z';
  if (f.arc) return moon(f.arc).d;
  if (f.wave) { const s = wave(); return poly([...s.top, ...s.bot.slice().reverse()]); }
  if (f.bow) return arch(f.bow).d;
  if (f.it) { const [w, h, p] = f.it, k = Math.min(430 / w, 430), W = w * k, H = h * k, blob = (x, y, a, b) => poly(ell(500 + x * W, 500 + y * H, a * W, b * H, 0, 7, 24)); return p > 4 ? `M${500 - W} ${500 - H}L${500 + W} ${500 - H}L${500 + W} ${500 - H * .4}L${500 - W} ${500 - H * .4}ZM${500 - W} ${500 - H * .25}L${500 + W} ${500 - H * .25}L${500 + W} ${500 + H * .3}L${500 - W} ${500 + H * .3}ZM${500 - W} ${500 + H * .45}L${500 + W} ${500 + H * .45}L${500 + W} ${500 + H}L${500 - W} ${500 + H}Z` : blob(.28, -.5, .55, .3) + blob(-.35, -.05, .5, .28) + blob(.42, .12, .42, .3) + blob(-.05, .62, .6, .28); }
  if (f.id === 'auf') return 'M700 180L920 100L920 230L700 310ZM400 390L640 300L640 450L400 540ZM80 640L340 540L340 720L80 820Z';
  if (f.id === 'zeile') return 'M80 560C200 700 320 600 420 560C520 700 700 700 920 520L920 600C700 790 520 780 420 650C320 720 180 780 80 640Z';
  if (f.id === 'ring') return poly(ell(500, 500, 430, 430)) + poly(ell(500, 500, 250, 250).reverse());
  if (f.id === 'rosette') return Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return poly(ell(500 + 270 * Math.cos(a), 500 + 270 * Math.sin(a), 130, 130, 0, 7, 24)); }).join('');
  if (f.id === 'tughra') return 'M430 120L470 120L470 560L430 560ZM530 90L570 90L570 560L530 560ZM630 120L670 120L670 560L630 560ZM60 520C120 330 330 360 430 520L950 470L950 520L720 580L720 820L420 820C240 820 20 760 60 520ZM150 550C140 690 280 740 420 740L420 610C360 480 200 420 150 550Z';
  if (f.id === 'siegel') return 'M100 100L900 100L900 900L100 900ZM190 190L190 810L810 810L810 190ZM270 270L450 270L450 730L270 730ZM540 270L730 270L730 450L540 450ZM540 540L730 540L730 730L540 730Z';
  return f.d;
}
/** crescent as a band: the inner arc carries the baseline, the tips reach the outer arc */
export function moon(a) {
  const d = Math.hypot(a.ix - a.cx, a.iy - a.cy), x = (d * d + a.R * a.R - a.r * a.r) / (2 * d), h = Math.sqrt(a.R * a.R - x * x);
  const A = Math.atan2(h, x), B = Math.atan2(h, x - d), n = 120;
  // clockwise from the lower horn over the left side to the upper horn, letters stand outwards
  const top = ell(a.cx, a.cy, a.R, a.R, A, 2 * Math.PI - A, 120), bot = ell(a.ix, a.iy, a.r, a.r, B, 2 * Math.PI - B, 120);
  return { top, bot, n: 1, d: poly([...top, ...bot.slice().reverse()]) };
}
/** a line on an arch: bow[0] 1 = feet inwards on top of the circle, -1 = hanging bowl; bow[1] = letter height */
export function arch([dir, h]) {
  const R = 560, top = [], bot = [], cy = dir > 0 ? 940 : 60, n = 100, A = .7;
  for (let i = 0; i <= n; i++) { const a = (-1 + 2 * i / n) * A, p = r => [500 + r * Math.sin(a), cy - dir * r * Math.cos(a)]; if (dir > 0) { top.push(p(R + h / 2)); bot.push(p(R - h / 2)); } else { top.push(p(R - h / 2)); bot.push(p(R + h / 2)); } }
  return { top, bot, n: 1, d: poly([...top, ...bot.slice().reverse()]) };
}
export function wave() {
  const top = [], bot = [];
  for (let i = 0; i <= 120; i++) { const u = i / 120, x = 40 + 920 * u, m = 500 + 130 * Math.sin(u * Math.PI * 2), t = 105 + 75 * Math.sin(u * Math.PI); top.push([x, m - t]); bot.push([x, m + t]); }
  return { top, bot, d: poly([...top, ...bot.slice().reverse()]) };
}
export { poly, ell };
