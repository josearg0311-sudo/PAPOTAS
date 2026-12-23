/* Consejero · abre sin conexión. Primero la red; la copia solo entra si no la hay.
   Tus datos no pasan por aquí: viven en el navegador y, si entras, en tu cuenta. */
const CACHE = 'consejero-v12';
const BASICOS = ['./', './index.html', './estilo.css', './app.js', './motor.js', './nube.js', './letra/400.woff2', './letra/500.woff2', './letra/700.woff2', './letra/900.woff2', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-apple-180.png'];
self.addEventListener('install', (ev) => { self.skipWaiting(); ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICOS))); });
/* Solo se borran las copias viejas de ESTA app: en la misma dirección pueden
   vivir PAPOTAS y Cuentas, con las suyas. */
self.addEventListener('activate', (ev) => ev.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('consejero-') && k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  ev.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {}); }
    return res;
  }).catch(async () => (await caches.match(req)) || (req.mode === 'navigate' && await caches.match('./index.html')) || Response.error()));
});
