/* Consejero · abre sin conexión. Primero la red; la copia solo entra si no la hay.
   Tus datos no pasan por aquí: viven en el navegador y, si entras, en tu cuenta. */
const CACHE = 'consejero-v34';
const BASICOS = ['./', './index.html', './estilo.css', './app.js', './motor.js', './nube.js', './letra/400.woff2', './letra/500.woff2', './letra/700.woff2', './letra/900.woff2', './manifest.webmanifest', './icon-192-n3.png', './icon-512-n3.png', './icon-maskable-512-n3.png', './icon-apple-180-n3.png'];
self.addEventListener('install', (ev) => { self.skipWaiting(); ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICOS.map((u) => new Request(u, { cache: 'reload' }))))); });
/* Solo se borran las copias viejas de ESTA app: en la misma dirección pueden
   vivir PAPOTAS y Cuentas, con las suyas. */
self.addEventListener('activate', (ev) => ev.waitUntil((async () => {
  const ks = (await caches.keys()).filter((k) => k.startsWith('consejero-') && k !== CACHE);
  await Promise.all(ks.map((k) => caches.delete(k))); await self.clients.claim();
  // Hasta la 16 la página no sabía recargarse sola: se le ayuda una vez.
  if (ks.some((k) => +k.slice(11) < 17)) for (const c of await self.clients.matchAll({ type: 'window' })) if (c.url.startsWith(self.registration.scope)) c.navigate(c.url).catch(() => {});
})()));
const lentas = new Set();
async function abre(ev) {
  const c = await caches.open(CACHE), g = await c.match('./index.html');
  const red = fetch(ev.request.url, { cache: 'no-cache' }).catch(() => null);
  const r = await (g ? Promise.race([red, new Promise((ok) => setTimeout(ok, 700))]) : red);
  if (r && r.ok) { await c.put('./index.html', r.clone()); return r; }
  if (g) { lentas.add(ev.resultingClientId); return g; }
  return r || Response.error();
}
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Con la red lenta (más de 0,7 s) abre lo guardado, todo de la misma versión; lo nuevo entra cuando cambia CACHE.
  if (req.mode === 'navigate') { ev.respondWith(abre(ev)); return; }
  if (lentas.has(ev.clientId) && !req.url.includes('manifest.webmanifest')) { ev.respondWith(caches.match(req, { ignoreSearch: true }).then((g) => g || fetch(req))); return; }
  // «no-cache»: siempre pregunta si hay algo nuevo, en vez de fiarse de lo guardado.
  ev.respondWith(fetch(req.mode === 'navigate' ? req.url : req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {}); }
    return res;
  }).catch(async () => (await caches.match(req)) || (req.mode === 'navigate' && await caches.match('./index.html')) || Response.error()));
});
/* Avisos: llegan aunque la app esté cerrada. Al tocarlos se abre en Hoy. */
self.addEventListener('push', (ev) => {
  let a = {}; try { a = ev.data.json(); } catch (e) { /* aviso vacío */ }
  ev.waitUntil(self.registration.showNotification(a.t || 'CrediCero', { body: a.c || 'Tienes algo que ver hoy.', icon: 'icon-192-n3.png', badge: 'icon-aviso-n3.png', tag: 'credicero', renotify: true, lang: 'es', data: './index.html#hoy' }));
});
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const u = new URL(ev.notification.data || './index.html', self.registration.scope).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const c = l.find((x) => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow(u);
  }));
});
