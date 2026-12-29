/* Mis rifas · abre sin internet. Primero la red; si falla o tarda, la copia.
   Las cachés se comparten con PAPOTAS y CrediCero: solo se borran las propias. */
const CACHE = 'rifas-v1';
const BASICOS = ['./', './manifest.webmanifest', './icono.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (ev) => {
  self.skipWaiting();
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICOS)));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('rifas-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const red = fetch(req).then((res) => {
    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {}); }
    return res;
  });
  const guardada = () => caches.match(req, { ignoreSearch: true })
    .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : undefined));
  ev.respondWith(Promise.race([
    red.catch(() => null),
    new Promise((k) => setTimeout(k, 3500)).then(guardada),
  ]).then((r) => r || guardada()).then((r) => r || red));
});
