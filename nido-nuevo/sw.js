// NIDO: abre sin internet y muestra los avisos. Solo toca lo que está en su carpeta.
const V = 'previa-nido-1', B = ['./', 'index.html', 'nido.css', 'temas.css', 'pantallas.css', 'estilo.css', 'nido.js', 'aparte.js', 'caja.css', 'foco.css', 'credi.css', 'partes.css', 'manifest.webmanifest', 'icono-192.png', 'caja/index.html', 'letra/space-grotesk.woff2', 'foco/icon-192-n6.png', 'caja/textura/metal.webp', 'foco/index.html', 'credi/index.html', 'credi/app.js', 'credi/motor.js', 'credi/nube.js', 'credi/estilo.css'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(B.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('previa-nido-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(V).then(async (c) => { const g = await c.match(e.request, { ignoreSearch: true }); if (g) return g; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
});
self.addEventListener('push', (e) => { let o = {}; try { o = e.data.json(); } catch (x) {} e.waitUntil(self.registration.showNotification(o.k === 'prueba' ? 'NIDO' : String(o.t || 'NIDO'), { body: String(o.b || ''), icon: 'icono-192.png', badge: 'icono-192.png', tag: 'nido-' + (o.k || 'x'), lang: 'es' })); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((L) => { for (const c of L) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus(); return self.clients.openWindow('./'); })); });
