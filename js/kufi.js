// Quadrat-Kufi: Buchstaben aus gleich breiten Balken auf einem Raster, ohne Punkte wie im klassischen Vorbild.
// Je Buchstabe: b = Körper am Anfang und in der Mitte, e = am Ende, i = allein (sonst wie e). [Zeilen, Nummer der Grundlinienzeile]
const T = ['#/#/#', 2], F = {
  ا: { e: ['#/#/#/#/#', 4] }, ب: { b: T, e: ['....#/#...#/#####', 2] }, ج: { b: ['####/...#/...#/####', 3], e: ['####/...#/...#/####/#.../####', 3], i: ['####/...#/...#/####/#.../####', 3] },
  د: { e: ['####/...#/####', 2] }, ر: { e: ['.#/.#/.#/##', 1] }, س: { b: ['#.#.#/#.#.#/#####', 2], e: ['#...#.#.#/#...#.#.#/#########', 2] },
  ص: { b: ['#.####/#.#..#/######', 2], e: ['#...#.####/#...#.#..#/##########', 2] }, ط: { b: ['#.../#.../####/#..#/####', 4], e: ['#.../#.../####/#..#/####', 4] },
  ع: { b: ['###/#../###', 2], m: ['#####/.#.#./#####', 2], e: ['####/.#.#/####/#.../####', 2], i: ['###/#../###/#../####', 2] },
  ف: { b: ['###/#.#/###/.#./###', 4], e: ['....###/#...#.#/#######', 2] }, ق: { b: ['###/#.#/###/.#./###', 4], e: ['..###/..#.#/#.###/#...#/#####', 2] },
  ك: { b: ['#..../#####/....#/....#/#####', 4], e: ['#..../#####/....#/#...#/#####', 4] }, ل: { b: ['#/#/#/#/#', 4], e: ['...#/...#/...#/#..#/####', 4] },
  م: { b: ['###/#.#/###', 2], e: ['.###/.#.#/####/#.../#...', 2] }, ن: { b: T, e: ['#..#/#..#/#..#/####', 3] },
  ه: { b: ['#####/#.#.#/#####', 2], e: ['#../###/#.#/###', 3] }, و: { e: ['###/#.#/###/..#/###', 2] }, ي: { b: T, e: ['####/#.../####', 0], i: ['####/#.../####/...#/####', 2] }, ء: { e: ['###/#../###', 3] },
};
const SAME = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ت: 'ب', ث: 'ب', پ: 'ب', ٹ: 'ب', ح: 'ج', خ: 'ج', چ: 'ج', ذ: 'د', ڈ: 'د', ز: 'ر', ژ: 'ر', ڑ: 'ر', ش: 'س', ض: 'ص', ظ: 'ط', غ: 'ع', ڤ: 'ف', گ: 'ك', ک: 'ك', ة: 'ه', ہ: 'ه', ھ: 'ه', ؤ: 'و', ى: 'ي', ئ: 'ي', ی: 'ي', ے: 'ي' };
/** word (may hold ـ) to a bitmap {w, rows:Map y->Set x}; y 0 is the baseline, up is negative */
export function kufiWord(word) {
  const L = []; let ext = 0;
  for (const ch of word) { if (ch === 'ـ') { if (L.length) L[L.length - 1].ext++; continue; } const k = F[ch] ? ch : SAME[ch]; if (k) L.push({ k, ext: 0 }); }
  const cells = []; let x = 0, joined = false; // x runs to the left
  L.forEach((l, i) => {
    const f = F[l.k], next = i < L.length - 1 && f.b && L[i + 1].k !== 'ء', g = next ? (joined && f.m) || f.b : (joined ? f.e : f.i || f.e);
    const rows = g[0].split('/'), w = rows[0].length;
    if (i) { if (joined) for (let e = 0; e <= ext; e++) cells.push([x--, 0]); else x--; }
    rows.forEach((r, y) => { for (let c = 0; c < w; c++) if (r[w - 1 - c] === '#') cells.push([x - c, y - g[1]]); });
    x -= w; ext = l.ext; joined = next;
  });
  const min = x + 1; return { w: 1 - min, cells: cells.map(([a, b]) => [a - min, b]) };
}
/** outline of filled cells as closed loops of points */
export function outline(cells) {
  const has = new Set(cells.map(c => c[0] + ',' + c[1])), edges = new Map(), add = (a, b, c, d) => { const k = a + ',' + b; (edges.get(k) || edges.set(k, []).get(k)).push([c, d]); };
  for (const k of has) { const [x, y] = k.split(',').map(Number); if (!has.has(x + ',' + (y - 1))) add(x, y, x + 1, y); if (!has.has((x + 1) + ',' + y)) add(x + 1, y, x + 1, y + 1); if (!has.has(x + ',' + (y + 1))) add(x + 1, y + 1, x, y + 1); if (!has.has((x - 1) + ',' + y)) add(x, y + 1, x, y); }
  const out = [];
  while (edges.size) {
    const s = edges.keys().next().value; let k = s, p = s.split(',').map(Number), dir = null; const loop = [];
    do {
      const o = edges.get(k); let j = 0; if (o.length > 1 && dir) j = o.findIndex(q => (q[0] - p[0]) * -dir[1] + (q[1] - p[1]) * dir[0] > 0); if (j < 0) j = 0;
      const q = o.splice(j, 1)[0]; if (!o.length) edges.delete(k); const d = [q[0] - p[0], q[1] - p[1]];
      if (!dir || d[0] !== dir[0] || d[1] !== dir[1]) loop.push(p); dir = d; p = q; k = q[0] + ',' + q[1];
    } while (k !== s);
    out.push(loop);
  }
  return out;
}
