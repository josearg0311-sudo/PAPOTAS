/* Consejero · abre al instante y sin conexión, con la copia guardada.
   Tus datos no pasan por aquí: viven en el navegador y, si entras, en tu cuenta. */
const CACHE = 'consejero-v53';
const BASICOS = ['./', './index.html', './estilo.css', './app.js', './motor.js', './nube.js', './letra/instrument.woff2', './manifest.webmanifest', './icon-192-n6.png', './icon-512-n6.png', './icon-maskable-512-n6.png', './icon-apple-180-n6.png'];
self.addEventListener('install', (ev) => { self.skipWaiting(); ev.waitUntil(caches.open(CACHE).then((c) => Promise.all(BASICOS.map(async (u) => {
  // La versión en la dirección evita que el servidor entregue un archivo viejo.
  const r = await fetch(u + '?v=' + CACHE.slice(10), { cache: 'reload' }); if (!r.ok) throw new Error(u); await c.put(u, r);
})))); });
/* Solo se borran las copias viejas de ESTA app: en la misma dirección pueden
   vivir PAPOTAS y Cuentas, con las suyas. */
self.addEventListener('activate', (ev) => ev.waitUntil((async () => {
  const ks = (await caches.keys()).filter((k) => k.startsWith('consejero-') && k !== CACHE);
  await Promise.all(ks.map((k) => caches.delete(k))); await self.clients.claim();
  // Hasta la 16 la página no sabía recargarse sola: se le ayuda una vez.
  if (ks.some((k) => +k.slice(11) < 17)) for (const c of await self.clients.matchAll({ type: 'window' })) if (c.url.startsWith(self.registration.scope)) c.navigate(c.url).catch(() => {});
})()));
/* Abre siempre lo guardado, al instante y todo de la misma versión. Lo nuevo entra
   cuando cambia CACHE: se baja completo, y la página se recarga sola. */
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (new URL(req.url).pathname.endsWith('/sw.js')) return; // «Buscar actualización» pregunta al servidor
  ev.respondWith((async () => {
    const c = await caches.open(CACHE), g = req.mode === 'navigate' ? await c.match('./index.html') : await c.match(req, { ignoreSearch: true });
    if (g) return g;
    const r = await fetch(req); if (r.ok && req.mode !== 'navigate') c.put(req, r.clone()).catch(() => {});
    return r;
  })());
});
/* Avisos: llegan aunque la app esté cerrada. Al tocarlos se abre en Hoy. */
self.addEventListener('push', (ev) => {
  let a = {}; try { a = ev.data.json(); } catch (e) { /* aviso vacío */ }
  ev.waitUntil(self.registration.showNotification(a.t || 'CrediCero', { body: a.c || 'Tienes algo que ver hoy.', icon: 'icon-192-n6.png', badge: 'icon-aviso-n6.png', tag: 'credicero', renotify: true, lang: 'es', data: './index.html#hoy' }));
});
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const u = new URL(ev.notification.data || './index.html', self.registration.scope).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const c = l.find((x) => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow(u);
  }));
});
