// Farben, Papiere, Federstriche.
import { nib, rng } from './layout.js';

export const INKS = [
  { id: 'schwarz', name: 'Rußtinte', c: '#14110f' }, { id: 'gold', name: 'Gold', g: ['#8a5a12', '#f7dc8a', '#b67d1e', '#fff0b8', '#a56a14', '#e9c25c'], c: '#c08a28' },
  { id: 'silber', name: 'Silber', g: ['#6d747c', '#f4f7fa', '#98a1aa', '#ffffff', '#7b848d', '#d5dbe1'], c: '#9aa3ab' }, { id: 'weiss', name: 'Weiß', c: '#ffffff' },
  { id: 'kobalt', name: 'Kobalt', c: '#143c9c' }, { id: 'tuerkis', name: 'Türkis', c: '#0b8a8f' }, { id: 'tomate', name: 'Iznik-Rot', c: '#d8351f' }, { id: 'granat', name: 'Granat', c: '#7d1230' },
  { id: 'smaragd', name: 'Smaragd', c: '#0c6b46' }, { id: 'sepia', name: 'Sepia', c: '#5b341b' }, { id: 'violett', name: 'Violett', c: '#5a2a8a' }, { id: 'rose', name: 'Rose', c: '#e0527e' },
  { id: 'altgold', name: 'Altgold', g: ['#5e4210', '#b98d35', '#7d5a18', '#d9b45e', '#6b4a12', '#a67c2a'], c: '#8f6a22' }, { id: 'rosegold', name: 'Roségold', g: ['#8f4a3a', '#f6cdbb', '#b56a55', '#ffe3d6', '#9c5242', '#e3a48e'], c: '#c17f69' },
  { id: 'kupfer', name: 'Kupfer', g: ['#5b2410', '#d98650', '#8c3d1a', '#f3b27f', '#6e2c12', '#c06a38'], c: '#a5532a' }, { id: 'meer', name: 'Meer', g: ['#0b3a86', '#0b8a8f', '#58c7b8'], c: '#0b6a8f' }, { id: 'abend', name: 'Abendrot', g: ['#7d1230', '#d8351f', '#f2a33a'], c: '#c4371f' },
];
export const PAPERS = [
  { id: 'weiss', name: 'Weiß', c: '#ffffff' }, { id: 'ahar', name: 'Poliertes Papier', c: '#f3e4c0' }, { id: 'himmel', name: 'Himmel', c: '#cfe9ee' }, { id: 'rosig', name: 'Rosenblatt', c: '#f8d5d8' },
  { id: 'tuerkis', name: 'Türkis', c: '#0d7c84' }, { id: 'kobalt', name: 'Kobalt', c: '#12327f' }, { id: 'nacht', name: 'Nacht', c: '#0c0c10' }, { id: 'granat', name: 'Granat', c: '#5f0f24' }, { id: 'smaragd', name: 'Smaragd', c: '#0b4534' },
  { id: 'tiefgruen', name: 'Tiefgrün', r: ['#12664c', '#04261b'] }, { id: 'nachtblau', name: 'Nachtblau', r: ['#1d3f7d', '#060f2a'] }, { id: 'burgund', name: 'Burgund', r: ['#82203a', '#2b0511'] }, { id: 'petrol', name: 'Petrol', r: ['#12838c', '#063138'] },
  { id: 'kohle', name: 'Kohle', r: ['#34343c', '#0a0a0d'] }, { id: 'pergament', name: 'Pergament', r: ['#fbf0d3', '#d9b97c'] }, { id: 'perle', name: 'Perle', r: ['#ffffff', '#d8dfe3'] },
  { id: 'ebru-blau', name: 'Marmor blau', e: ['#0c3f73', '#1f8f9d', '#e8f2ee', '#0a2a55', '#d2452f'] }, { id: 'ebru-rot', name: 'Marmor rot', e: ['#7a1430', '#d8553a', '#fbe9dc', '#3a0c24', '#e7a13a'] }, { id: 'ebru-hell', name: 'Marmor hell', e: ['#f2ece0', '#cfe3e0', '#ffffff', '#e9d2c4', '#a9cdd2'] },
  { id: 'ohne', name: 'Durchsichtig', c: null },
];
/** combinations that always work: paper, ink, ornament */
export const SETS = [['weiss', 'schwarz', 'tomate'], ['ahar', 'schwarz', 'tomate'], ['ahar', 'granat', 'kobalt'], ['kobalt', 'gold', 'weiss'], ['kobalt', 'weiss', 'tomate'], ['nacht', 'gold', 'tomate'], ['nacht', 'silber', 'tuerkis'], ['smaragd', 'gold', 'weiss'], ['granat', 'gold', 'weiss'], ['tuerkis', 'weiss', 'gold'], ['weiss', 'kobalt', 'tomate'], ['weiss', 'tuerkis', 'kobalt'], ['himmel', 'kobalt', 'tomate'], ['rosig', 'granat', 'gold'], ['ebru-hell', 'schwarz', 'tomate'], ['ebru-blau', 'weiss', 'gold'], ['ebru-rot', 'weiss', 'gold'], ['weiss', 'violett', 'rose'], ['tiefgruen', 'gold', 'altgold'], ['nachtblau', 'gold', 'silber'], ['burgund', 'rosegold', 'gold'], ['petrol', 'weiss', 'gold'], ['kohle', 'gold', 'altgold'], ['pergament', 'schwarz', 'altgold'], ['pergament', 'granat', 'altgold'], ['perle', 'meer', 'altgold']];
export const inkOf = id => { if (id?.[0] === '#') return { id, name: 'Eigene Farbe', c: id }; if (id?.startsWith?.('g:')) { const g = id.slice(2).split(','); return { id, name: 'Eigener Verlauf', g, c: g[0] }; } return INKS.find(i => i.id === id) || INKS[0]; };
export const paperOf = id => id?.[0] === '#' ? { id, name: 'Eigene Farbe', c: id } : PAPERS.find(p => p.id === id) || PAPERS[0];

const marble = {};
/** Ebru: colour drops drawn through each other */
export function ebru(p) {
  if (marble[p.id]) return marble[p.id]; const N = 640, c = Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d'), im = x.createImageData(N, N), r = rng(p.id.length * 7 + 3), col = p.e.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const G = Array.from({ length: 4 }, () => Float32Array.from({ length: 33 * 33 }, r)), noise = (k, u, v) => { u = ((u % 32) + 32) % 32; v = ((v % 32) + 32) % 32; const i = Math.floor(u), j = Math.floor(v), s = t => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), g = G[k]; return (g[j * 33 + i] * (1 - a) + g[j * 33 + i + 1] * a) * (1 - b) + (g[(j + 1) * 33 + i] * (1 - a) + g[(j + 1) * 33 + i + 1] * a) * b; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N * 5, v = j / N * 5, a = noise(0, u, v) + .5 * noise(1, u * 2.1, v * 2.1), b = noise(2, u + 3 * a, v + 2 * a), w = noise(3, u + 4 * b, v * 1.4 + 3 * a) * 9 + b * 4, k = Math.floor(w), f = w - k, A = col[k % col.length], B = col[(k + 1) % col.length], t = f < .86 ? 0 : (f - .86) / .14, o = (j * N + i) * 4;
    for (let q = 0; q < 3; q++) im.data[o + q] = A[q] + (B[q] - A[q]) * t; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return marble[p.id] = c;
}
export const paperTile = (p, s = 48) => { if (p.r) return `radial-gradient(${p.r.join(',')})`; if (!p.e) return p.c || 'repeating-conic-gradient(#cdd3d6 0 25%,#fff 0 50%) 0 0/14px 14px'; const c = Object.assign(document.createElement('canvas'), { width: s, height: s }); c.getContext('2d').drawImage(ebru(p), 0, 0, 320, 320, 0, 0, s, s); return `url(${c.toDataURL('image/jpeg', .8)}) center/cover`; };
export const inkTile = i => i.g ? `linear-gradient(135deg,${i.g.join(',')})` : i.c;

const paths = new Map(), P2 = d => { let p = paths.get(d); if (!p) { if (paths.size > 3000) paths.clear(); paths.set(d, p = new Path2D(d)); } return p; };
export const pathOf = P2;
export function brush(c, i) { if (!i.g) return i.c; const g = c.createLinearGradient(80, 60, 920, 940); i.g.forEach((h, k) => g.addColorStop(k / (i.g.length - 1), h)); return g; }
/** transforms of one pen stroke under the chosen symmetry: [angle, mirrored] */
export const copies = sym => { if (!sym || sym === '0') return [[0, 0]]; if (sym === 'm') return [[0, 0], [0, 1]]; const n = parseInt(sym), out = []; for (let i = 0; i < n; i++) { out.push([360 * i / n, 0]); if (/m/.test(sym)) out.push([360 * i / n, 1]); } return out; };
const drawn = new WeakMap();
export const strokePath = s => { let d = drawn.get(s); if (!d || d.n !== s.p.length) drawn.set(s, d = { n: s.p.length, d: nib(s.p, s.w, s.a) }); return d.d; };
