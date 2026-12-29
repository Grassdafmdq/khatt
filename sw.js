// Offline: Programmdateien zuerst aus dem Netz, Schriften zuerst aus dem Speicher.
const V = 'khatt-app-4', FONTS = 'khatt-fonts-1'; // FONTS erhöhen, wenn sich Dateien in fonts/ oder vendor/ ändern
const APP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'icon-180.png', 'icon-192.png', 'icon-512.png', ...['app', 'text', 'kufi', 'shapes', 'layout', 'paint', 'previews', 'ornaments', 'doc', 'templates', 'mock', 'film'].map(f => `js/${f}.js`)];
const BIG = ['vendor/hb.js', 'vendor/harfbuzz.js', 'vendor/harfbuzz.wasm', 'fonts/readex-latin.woff2', 'fonts/readex-ext.woff2', ...['thuluth', 'naskh', 'ruqaa', 'nastaliq', 'kufi-alt', 'kufi-neu', 'andalusi', 'maschq', 'schwung', 'sahel', 'plakat', 'fraktur'].map(f => `fonts/${f}.ttf`)];
self.addEventListener('install', e => e.waitUntil((async () => { await (await caches.open(V)).addAll(APP.map(u => new Request(u, { cache: 'reload' }))); const c = await caches.open(FONTS); await Promise.all(BIG.map(async u => { if (!await c.match(u)) await c.add(u); })); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('khatt-') && ![V, FONTS].includes(k)) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    if (/\/(fonts|vendor)\//.test(u.pathname)) { const c = await caches.open(FONTS), hit = await c.match(q); if (hit) return hit; const r = await fetch(q); if (r.ok) c.put(q, r.clone()); return r; }
    const c = await caches.open(V); try { const r = await fetch(q); if (r.ok) c.put(q, r.clone()); return r; } catch (x) { const old = await c.match(q, { ignoreSearch: true }) || (q.mode === 'navigate' ? await c.match('index.html') : null); if (old) return old; throw x; }
  })());
});
