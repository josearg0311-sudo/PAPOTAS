// MANDO: abre sin internet y muestra los avisos. Solo toca lo que está en su carpeta.
const V = 'mando-1', B = ['./', 'index.html', 'nido.css', 'color/inicio.css', 'color/foco.css', 'color/caja.css', 'color/credi.css', 'estilo.css', 'nido.js', 'aparte.js', 'caja.css', 'foco.css', 'credi.css', 'partes.css', 'manifest.webmanifest', 'icono-192.png', 'caja/index.html', 'letra/space-grotesk.woff2', 'caja/textura/metal.webp', 'foco/index.html', 'credi/index.html', 'credi/app.js', 'credi/motor.js', 'credi/nube.js', 'credi/estilo.css'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(B.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('mando-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
/* Compartir desde Yape, Plin o la galería: deja la imagen en el cajón de Dinero y abre la app, que la lee. */
const base = (v) => new Promise((ok, no) => { const r = v ? indexedDB.open('nido:caja-fotos', v) : indexedDB.open('nido:caja-fotos'); r.onupgradeneeded = () => { for (const s of ['fotos', 'share']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function comparte(q) {
  try {
    const d = await q.formData(), F = d.getAll('vouchers').filter((f) => f && typeof f === 'object' && f.size > 0 && f.size < 40e6).slice(0, 10), t = ['title', 'text', 'url'].map((k) => d.get(k)).filter((v, i, a) => typeof v === 'string' && v.trim() && a.indexOf(v) === i).join('\n').slice(0, 2e5);
    if (F.length || t) { let b = await base(); if (!b.objectStoreNames.contains('share') || !b.objectStoreNames.contains('fotos')) { const v = b.version + 1; b.close(); b = await base(v); } await new Promise((ok, no) => { const x = b.transaction('share', 'readwrite'), s = x.objectStore('share'); F.forEach((f, i) => s.put(f, 's' + Date.now() + '-' + i)); if (t) s.put(t, 't' + Date.now()); x.oncomplete = ok; x.onerror = () => no(x.error); }); b.close(); }
  } catch (e) {}
  return Response.redirect(new URL('./?share=1', self.registration.scope).href, 303);
}
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'POST' && e.request.url === self.registration.scope + 'share') return e.respondWith(comparte(e.request));
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(V).then(async (c) => { const g = await c.match(e.request, { ignoreSearch: true }); if (g) return g; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
});
self.addEventListener('push', (e) => { let o = {}; try { o = e.data.json(); } catch (x) {} e.waitUntil(self.registration.showNotification(o.k === 'prueba' ? 'MANDO' : String(o.t || 'MANDO'), { body: String(o.b || ''), icon: 'icono-192.png', badge: 'icono-192.png', tag: 'mando-' + (o.k || 'x'), lang: 'es' })); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((L) => { for (const c of L) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus(); return self.clients.openWindow('./'); })); });
