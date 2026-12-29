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

/** right half given from top to bottom, left half mirrored */
const sym = d => { const q = flat(d)[0]; return poly([...q, ...q.slice(1, -1).reverse().map(([x, y]) => [1000 - x, y])]); };
const pass = (n, R, r, off = -Math.PI / 2) => { const c = Array.from({ length: n }, (_, i) => [500 + R * Math.cos(off + i * 2 * Math.PI / n), 500 + R * Math.sin(off + i * 2 * Math.PI / n)]); return poly(Array.from({ length: 720 }, (_, i) => { const a = i * Math.PI / 360, u = Math.cos(a), v = Math.sin(a); let t = 0; for (const [x, y] of c) { const dx = x - 500, dy = y - 500, b = dx * u + dy * v, q = b * b - (dx * dx + dy * dy - r * r); if (q >= 0) t = Math.max(t, b + Math.sqrt(q)); } return [500 + t * u, 500 + t * v]; })); };
/** a band along a middle line p(u), u from left to right, with height h(u) */
const along = (p, h, n = 1, N = 160) => { const top = [], bot = []; for (let i = 0; i <= N; i++) { const u = i / N, [x, y] = p(u), [a, b] = p(Math.max(0, u - .004)), [c, d] = p(Math.min(1, u + .004)), l = Math.hypot(c - a, d - b) || 1, k = h(u) / 2; top.push([x + (d - b) / l * k, y - (c - a) / l * k]); bot.push([x - (d - b) / l * k, y + (c - a) / l * k]); } return { top, bot, n, d: poly([...top, ...bot.slice().reverse()]) }; };
const TAU = 2 * Math.PI, turnBand = (R, h, a0, a1, n = 1) => () => along(u => { const a = a0 + (a1 - a0) * u; return [500 + R * Math.cos(a), 500 + R * Math.sin(a)]; }, () => h, n);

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
  { id: 'istif-raute', name: 'Istif Raute', fit: 'istif', g: 'Komposition', it: [1.15, 1, 1.15] },
  { id: 'istif-breit', name: 'Istif breit', fit: 'istif', g: 'Komposition', it: [2.3, 1, 2] },
  { id: 'istif-saeule', name: 'Istif Säule', fit: 'istif', g: 'Komposition', it: [.5, 1, 6] },
  { id: 'ab', name: 'Absteigend', fit: 'free', rise: -.62, g: 'Komposition' },
  { id: 'tughra', name: 'Tughra', fit: 'tughra', g: 'Komposition' },
  { id: 'bruecke', name: 'Flacher Bogen', fit: 'strip', g: 'Schriftbänder', band: () => along(u => [40 + 920 * u, 560 - 150 * Math.sin(u * Math.PI)], () => 230) },
  { id: 'skurve', name: 'S-Linie', fit: 'strip', g: 'Schriftbänder', band: () => along(u => [50 + 900 * u, 500 + 170 * Math.cos(u * Math.PI)], u => 190 + 40 * Math.sin(u * Math.PI)) },
  { id: 'ranke', name: 'Doppelwelle', fit: 'strip', g: 'Schriftbänder', band: () => along(u => [40 + 920 * u, 500 + 80 * Math.sin(u * TAU * 2)], () => 180) },
  { id: 'fanfare', name: 'Wachsend', fit: 'strip', g: 'Schriftbänder', band: () => along(u => [40 + 920 * u, 500], u => 420 - 300 * u) },
  { id: 'fanfare2', name: 'Kleiner werdend', fit: 'strip', g: 'Schriftbänder', band: () => along(u => [40 + 920 * u, 500], u => 120 + 300 * u) },
  { id: 'bauch', name: 'Bauchig', fit: 'strip', g: 'Schriftbänder', band: () => along(u => [40 + 920 * u, 500], u => 130 + 320 * Math.sin(u * Math.PI)) },
  { id: 'taille', name: 'Tailliert', fit: 'strip', g: 'Schriftbänder', band: () => along(u => [40 + 920 * u, 500], u => 430 - 270 * Math.sin(u * Math.PI)) },
  { id: 'schraeg', name: 'Schräges Band', fit: 'strip', g: 'Schriftbänder', band: () => along(u => [90 + 820 * u, 250 + 500 * u], () => 230) },
  { id: 'halbring', name: 'Halbring', fit: 'strip', g: 'Schriftbänder', band: turnBand(350, 210, Math.PI, TAU) },
  { id: 'offenring', name: 'Offener Ring', fit: 'strip', g: 'Schriftbänder', band: turnBand(350, 190, Math.PI * .72, Math.PI * 2.28) },
  { id: 'faecher', name: 'Fächer', fit: 'strip', g: 'Schriftbänder', band: () => { const b = along(u => { const a = Math.PI * (1.2 + .6 * u); return [500 + 420 * Math.cos(a), 800 + 420 * Math.sin(a)]; }, () => 380, 2); return b; } },
  { id: 'spirale', name: 'Spirale', fit: 'strip', g: 'Schriftbänder', band: () => along(u => { const a = -Math.PI * .25 + TAU * 2.1 * u, q = 95 + 305 * u; return [500 + q * Math.cos(a), 500 + q * Math.sin(a)]; }, u => 88 + 34 * u, 1, 320) },
  { id: 'wiege', name: 'Mondwiege', fit: 'strip', g: 'Schriftbänder', band: () => along(u => { const a = Math.PI * (1.02 - 1.04 * u); return [500 + 390 * Math.cos(a), 330 + 390 * Math.sin(a)]; }, u => 40 + 260 * Math.sin(u * Math.PI)) },
  { id: 'kreis', name: 'Kreis', fit: 'rows', g: 'Rund', d: poly(ell(500, 500, 440, 440)) },
  { id: 'ring', name: 'Ring', fit: 'ring', g: 'Rund' },
  { id: 'rosette', name: 'Rosette', fit: 'rosette', g: 'Rund' },
  { id: 'oval', name: 'Oval', fit: 'rows', g: 'Rund', d: poly(ell(500, 500, 460, 310)) },
  { id: 'halbkreis', name: 'Halbkreis', fit: 'rows', g: 'Rund', d: poly([...ell(500, 730, 460, 460, Math.PI, 2 * Math.PI, 90)]) },
  { id: 'bluete', name: 'Vielpass', fit: 'rows', in: poly(ell(500, 500, 412, 412)), g: 'Rund', d: gear() },
  { id: 'mond', name: 'Halbmond', fit: 'strip', g: 'Rund', arc: { cx: 545, cy: 500, R: 450, ix: 755, iy: 500, r: 345 } },
  { id: 'schamse', name: 'Schamse', fit: 'rows', in: poly(ell(500, 500, 405, 405)), g: 'Rund', d: lobes(16, 400, 60, .5) },
  { id: 'ei', name: 'Ei', fit: 'rows', g: 'Rund', d: 'M500 45C690 45 830 330 830 580C830 810 690 955 500 955C310 955 170 810 170 580C170 330 310 45 500 45Z' },
  { id: 'mandorla', name: 'Mandorla', fit: 'rows', g: 'Rund', d: 'M500 30C700 190 800 340 800 500C800 660 700 810 500 970C300 810 200 660 200 500C200 340 300 190 500 30Z' },
  { id: 'linse', name: 'Linse', fit: 'rows', g: 'Rund', d: 'M25 500C190 300 340 215 500 215C660 215 810 300 975 500C810 700 660 785 500 785C340 785 190 700 25 500Z' },
  { id: 'dreipass', name: 'Dreipass', fit: 'rows', g: 'Rund', d: pass(3, 215, 250) },
  { id: 'vierpass', name: 'Vierpass', fit: 'rows', g: 'Rund', d: pass(4, 215, 245) },
  { id: 'fuenfpass', name: 'Fünfpass', fit: 'rows', g: 'Rund', d: pass(5, 260, 200) },
  { id: 'sechspass', name: 'Sechspass', fit: 'pack', g: 'Rund', d: pass(6, 285, 175) },
  { id: 'wellenkreis', name: 'Wellenkreis', fit: 'rows', in: poly(ell(500, 500, 396, 396)), g: 'Rund', d: poly(Array.from({ length: 720 }, (_, i) => { const a = i * Math.PI / 360, q = 425 + 28 * Math.cos(a * 20); return [500 + q * Math.cos(a), 500 + q * Math.sin(a)]; })) },
  { id: 'sonne', name: 'Sonne', fit: 'rows', in: poly(ell(500, 500, 398, 398)), g: 'Rund', d: star(24, 405, 468) },
  { id: 'schale-voll', name: 'Halbrund unten', fit: 'rows', g: 'Rund', d: poly(ell(500, 270, 460, 460, 0, Math.PI, 90)) },
  { id: 'viertel', name: 'Viertelkreis', fit: 'rows', g: 'Rund', d: poly([[930, 930], ...ell(930, 930, 860, 860, Math.PI, Math.PI * 1.5, 80)]) },
  { id: 'siegel', name: 'Siegel', fit: 'block', g: 'Tafel', d: 'M100 100L900 100L900 900L100 900Z' },
  { id: 'kartusche', name: 'Kartusche', fit: 'rows', g: 'Tafel', d: 'M190 300C230 330 270 330 310 310L690 310C730 330 770 330 810 300C850 300 870 340 860 380C930 400 965 450 975 500C965 550 930 600 860 620C870 660 850 700 810 700C770 670 730 670 690 690L310 690C270 670 230 670 190 700C150 700 130 660 140 620C70 600 35 550 25 500C35 450 70 400 140 380C130 340 150 300 190 300Z' },
  { id: 'medaillon', name: 'Medaillon', fit: 'rows', g: 'Tafel', d: 'M500 30C530 110 600 130 650 190C720 200 760 250 770 320C840 380 850 440 850 500C850 560 840 620 770 680C760 750 720 800 650 810C600 870 530 890 500 970C470 890 400 870 350 810C280 800 240 750 230 680C160 620 150 560 150 500C150 440 160 380 230 320C240 250 280 200 350 190C400 130 470 110 500 30Z' },
  { id: 'raute', name: 'Raute', fit: 'rows', g: 'Tafel', d: 'M500 40L900 500L500 960L100 500Z' },
  { id: 'achteck', name: 'Achteck', fit: 'rows', g: 'Tafel', d: gon(8, 450, Math.PI / 8) },
  { id: 'sechseck', name: 'Sechseck', fit: 'rows', g: 'Tafel', d: gon(6, 460, 0) },
  { id: 'khatim', name: 'Achtstern', fit: 'rows', g: 'Tafel', d: khatim() },
  { id: 'zwoelfstern', name: 'Zwölfstern', fit: 'rows', in: poly(ell(500, 500, 376, 376)), g: 'Tafel', d: star(12, 372, 460) },
  { id: 'zehnstern', name: 'Zehnstern', fit: 'rows', in: poly(ell(500, 500, 372, 372)), g: 'Tafel', d: star(10, 370, 465) },
  { id: 'sechzehnstern', name: 'Sechzehnstern', fit: 'rows', in: poly(ell(500, 500, 396, 396)), g: 'Tafel', d: star(16, 400, 468) },
  { id: 'kreuzfliese', name: 'Kreuzfliese', fit: 'pack', g: 'Tafel', d: 'M500 40L635 175L635 365L825 365L960 500L825 635L635 635L635 825L500 960L365 825L365 635L175 635L40 500L175 365L365 365L365 175Z' },
  { id: 'fuenfeck', name: 'Fünfeck', fit: 'rows', g: 'Tafel', d: gon(5, 470, -Math.PI / 2) },
  { id: 'dreieck', name: 'Dreieck', fit: 'rows', g: 'Tafel', d: 'M500 90L960 880L40 880Z' },
  { id: 'dreieck-ab', name: 'Dreieck nach unten', fit: 'rows', g: 'Tafel', d: 'M40 120L960 120L500 910Z' },
  { id: 'trapez', name: 'Trapez', fit: 'rows', g: 'Tafel', d: 'M260 220L740 220L960 780L40 780Z' },
  { id: 'sanduhr', name: 'Sanduhr', fit: 'rows', g: 'Tafel', d: 'M160 50L840 50C840 260 690 380 640 500C690 620 840 740 840 950L160 950C160 740 310 620 360 500C310 380 160 260 160 50Z' },
  { id: 'ansata', name: 'Tafel mit Griffen', fit: 'rows', in: 'M190 275L810 275L810 725L190 725Z', g: 'Tafel', d: 'M170 260L830 260L830 430L965 330L965 670L830 570L830 740L170 740L170 570L35 670L35 330L170 430Z' },
  { id: 'plakette', name: 'Plakette', fit: 'rows', in: 'M130 250L870 250L870 750L130 750Z', g: 'Tafel', d: 'M170 220L830 220C830 285 885 340 950 340L950 660C885 660 830 715 830 780L170 780C170 715 115 660 50 660L50 340C115 340 170 285 170 220Z' },
  { id: 'rundtafel', name: 'Runde Ecken', fit: 'rows', g: 'Tafel', d: 'M170 200L830 200C905 200 960 255 960 330L960 670C960 745 905 800 830 800L170 800C95 800 40 745 40 670L40 330C40 255 95 200 170 200Z' },
  { id: 'langrund', name: 'Langes Schild', fit: 'rows', g: 'Tafel', d: 'M230 320L770 320C880 320 965 400 965 500C965 600 880 680 770 680L230 680C120 680 35 600 35 500C35 400 120 320 230 320Z' },
  { id: 'spitztafel', name: 'Spitze Enden', fit: 'rows', g: 'Tafel', d: 'M200 310L800 310C840 400 900 460 980 500C900 540 840 600 800 690L200 690C160 600 100 540 20 500C100 460 160 400 200 310Z' },
  { id: 'banner', name: 'Schriftrolle', fit: 'rows', in: 'M185 300L815 300L815 670L185 670Z', g: 'Tafel', d: 'M30 330L160 330L160 280L840 280L840 330L970 330L905 510L970 690L160 690L160 720L840 720L840 690L30 690L95 510Z' },
  { id: 'schild', name: 'Wappenschild', fit: 'rows', g: 'Tafel', d: 'M130 90C260 130 390 120 500 60C610 120 740 130 870 90C900 420 860 760 500 960C140 760 100 420 130 90Z' },
  { id: 'buch', name: 'Offenes Buch', fit: 'rows', g: 'Tafel', d: 'M500 270C390 190 200 180 40 220L40 770C200 730 390 740 500 820C610 740 800 730 960 770L960 220C800 180 610 190 500 270Z' },
  { id: 'stele', name: 'Stele', fit: 'rows', g: 'Tafel', d: 'M250 950L250 330C250 160 360 50 500 50C640 50 750 160 750 330L750 950Z' },
  { id: 'mihrab', name: 'Spitzbogen', fit: 'rows', g: 'Bögen', d: 'M500 50C560 150 850 230 850 470L850 950L150 950L150 470C150 230 440 150 500 50Z' },
  { id: 'kiel', name: 'Kielbogen', fit: 'rows', g: 'Bögen', d: 'M500 40C515 130 600 170 700 220C810 275 850 350 850 450L850 955L150 955L150 450C150 350 190 275 300 220C400 170 485 130 500 40Z' },
  { id: 'hufeisen', name: 'Hufeisenbogen', fit: 'rows', g: 'Bögen', d: 'M230 955L230 640C120 540 110 330 220 190C290 95 400 45 500 45C600 45 710 95 780 190C890 330 880 540 770 640L770 955Z' },
  { id: 'vielpass', name: 'Vielpassbogen', fit: 'rows', g: 'Bögen', d: 'M150 955L150 520C95 490 95 400 160 380C120 310 170 230 245 240C240 160 320 110 385 145C405 70 460 40 500 40C540 40 595 70 615 145C680 110 760 160 755 240C830 230 880 310 840 380C905 400 905 490 850 520L850 955Z' },
  { id: 'kuppel', name: 'Kuppel', fit: 'rows', g: 'Bögen', d: 'M500 40C515 150 810 270 810 500C810 590 755 650 725 690L810 690L810 950L190 950L190 690L275 690C245 650 190 590 190 500C190 270 485 150 500 40Z' },
  { id: 'laterne', name: 'Laterne', fit: 'rows', g: 'Bögen', d: 'M500 40C520 60 530 90 530 120C620 150 690 210 700 290L745 290L745 345L815 640L725 790L745 790L745 850L640 955L360 955L255 850L255 790L275 790L185 640L255 345L255 290L300 290C310 210 380 150 470 120C470 90 480 60 500 40Z' },
  { id: 'rundbogen', name: 'Rundbogen', fit: 'rows', g: 'Bögen', d: 'M130 955L130 430C130 210 290 50 500 50C710 50 870 210 870 430L870 955Z' },
  { id: 'kleebogen', name: 'Kleeblattbogen', fit: 'rows', g: 'Bögen', d: sym('M500 45C610 45 690 125 690 235C690 265 685 290 675 315C800 320 880 400 880 510C880 570 855 620 815 650L815 955L500 955') },
  { id: 'persisch', name: 'Persischer Bogen', fit: 'rows', g: 'Bögen', d: sym('M500 90C640 150 780 200 850 300C875 340 880 380 880 430L880 955L500 955') },
  { id: 'osmanisch', name: 'Osmanischer Bogen', fit: 'rows', g: 'Bögen', d: sym('M500 40C510 110 560 130 590 180C660 180 700 220 715 285C785 295 830 350 840 430L840 955L500 955') },
  { id: 'schluesselloch', name: 'Schlüsselloch', fit: 'rows', g: 'Bögen', d: sym('M500 50C690 50 820 190 820 360C820 490 760 580 690 640L800 955L500 955') },
  { id: 'tor', name: 'Tor', fit: 'rows', g: 'Bögen', d: sym('M500 50C540 130 680 180 720 320L720 360L900 360L900 955L500 955') },
  { id: 'zwiebel', name: 'Zwiebelkuppel', fit: 'rows', g: 'Bögen', d: sym('M500 25C510 190 620 260 750 370C880 480 880 660 760 760C730 785 715 800 710 830L770 830L770 955L500 955') },
  { id: 'doppelkuppel', name: 'Drei Kuppeln', fit: 'rows', g: 'Bögen', d: sym('M500 40C512 160 690 230 690 400C690 440 680 470 665 500C700 500 735 495 760 440C775 495 905 530 905 640C905 670 895 690 880 705L940 705L940 950L500 950') },
  { id: 'moschee', name: 'Moschee', fit: 'pack', g: 'Bögen', d: sym('M500 80C508 190 700 260 700 430C700 470 690 500 675 530L770 530L770 590L840 590L840 330L820 315L855 285C858 230 870 190 885 130C900 190 912 230 915 285L950 315L930 330L930 940L500 940') },
  { id: 'minarett', name: 'Minarett', fit: 'rows', g: 'Bögen', d: sym('M500 20C512 110 575 160 590 230L590 300L640 300L640 350L600 380L600 600L660 600L660 655L615 690L615 880L680 880L680 975L500 975') },
  { id: 'kaaba', name: 'Kaaba', fit: 'pack', g: 'Bögen', d: 'M80 250L560 90L930 210L930 800L470 950L80 830Z' },
  { id: 'zelt', name: 'Zelt', fit: 'rows', g: 'Bögen', d: sym('M500 60C560 200 740 320 960 400L960 480C930 520 890 520 870 480L870 930L500 930') },
  { id: 'krone', name: 'Krone', fit: 'pack', g: 'Bögen', d: sym('M500 90C520 200 590 270 650 330C690 300 710 250 720 180C760 260 800 310 880 330C900 300 915 270 925 230C985 430 930 700 850 880L500 880') },
  { id: 'lotus', name: 'Lotus', fit: 'pack', g: 'Natur', d: sym('M500 90C590 180 630 280 640 370C700 290 770 240 850 215C860 320 840 410 800 480C860 470 920 475 975 495C920 690 760 830 500 850') },
  { id: 'knospe', name: 'Knospe', fit: 'rows', g: 'Natur', d: sym('M500 40C540 150 620 210 680 300C790 460 780 640 680 740C630 790 570 810 530 815L530 965L500 965') },
  { id: 'granatapfel', name: 'Granatapfel', fit: 'rows', g: 'Natur', d: sym('M500 95L530 130L575 50L600 150L660 85C650 160 640 190 620 215C790 250 890 390 890 570C890 790 730 950 500 950') },
  { id: 'mandel', name: 'Mandel', fit: 'rows', g: 'Natur', d: sym('M500 30C600 220 790 380 790 610C790 820 670 960 500 960') },
  { id: 'tropfen-ab', name: 'Tropfen nach unten', fit: 'rows', g: 'Natur', d: sym('M500 45C680 45 820 160 820 340C820 570 520 770 500 960') },
  { id: 'baum', name: 'Lebensbaum', fit: 'pack', g: 'Natur', d: sym('M500 30C570 30 620 75 630 135C710 130 780 190 775 270C860 290 900 370 870 450C920 520 890 620 800 645C770 720 680 745 610 710C580 735 560 745 540 750L545 860L620 960L500 960') },
  { id: 'feder', name: 'Schreibfeder', fit: 'pack', g: 'Natur', d: 'M930 50C960 230 900 430 770 560L650 600L700 650C620 730 500 790 380 800L330 790L345 830C300 850 250 870 200 880L100 965L70 935L160 840C150 700 230 540 340 420C500 240 720 100 930 50Z' },
  { id: 'wolke', name: 'Wolkenband', fit: 'pack', g: 'Natur', d: 'M60 640C30 540 110 460 210 480C200 350 330 270 440 330C490 210 670 200 730 320C850 300 940 390 910 500C990 540 980 660 880 690C800 760 700 740 650 700C590 780 450 790 390 720C300 790 100 770 60 640Z' },
  { id: 'berg', name: 'Berg', fit: 'rows', g: 'Natur', d: 'M500 90C560 150 600 250 680 330C720 370 760 370 800 440C860 550 900 740 970 880L30 880C100 740 150 600 220 520C260 480 300 470 330 400C390 270 440 150 500 90Z' },
  { id: 'doppelwelle', name: 'Woge', fit: 'pack', g: 'Natur', d: 'M30 760C140 640 190 420 330 270C480 110 740 110 880 280C780 260 690 300 660 380C620 490 720 600 970 600L970 800C700 860 300 860 30 760Z' },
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
  if (f.band) return f.band().d;
  if (f.bow) return arch(f.bow).d;
  if (f.it) { const [w, h, p] = f.it, k = Math.min(430 / w, 430), W = w * k, H = h * k, blob = (x, y, a, b) => poly(ell(500 + x * W, 500 + y * H, a * W, b * H, 0, 7, 24)); return p > 4 ? `M${500 - W} ${500 - H}L${500 + W} ${500 - H}L${500 + W} ${500 - H * .4}L${500 - W} ${500 - H * .4}ZM${500 - W} ${500 - H * .25}L${500 + W} ${500 - H * .25}L${500 + W} ${500 + H * .3}L${500 - W} ${500 + H * .3}ZM${500 - W} ${500 + H * .45}L${500 + W} ${500 + H * .45}L${500 + W} ${500 + H}L${500 - W} ${500 + H}Z` : blob(.28, -.5, .55, .3) + blob(-.35, -.05, .5, .28) + blob(.42, .12, .42, .3) + blob(-.05, .62, .6, .28); }
  if (f.id === 'ab') return 'M300 180L80 100L80 230L300 310ZM600 390L360 300L360 450L600 540ZM920 640L660 540L660 720L920 820Z';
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
