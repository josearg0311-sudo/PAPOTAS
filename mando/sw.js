// MANDO: abre sin internet y muestra los avisos. Solo toca lo que está en su carpeta.
const V = 'mando-9', LIB = 'mando-lib', B = {'index.html': '14e56310a0e4', 'nido.css': '236d81991cca', 'color/inicio.css': '170e3a9a8c35', 'color/foco.css': '087c4254a236', 'color/caja.css': '4507c78b1efd', 'color/credi.css': '4de3dbe313b6', 'estilo.css': 'be73e21717c8', 'nido.js': 'deb44eb10846', 'aparte.js': '5543cfe990a1', 'caja.css': '927aa1acc2e7', 'foco.css': '172b04db3542', 'credi.css': 'b86c7a5977bb', 'partes.css': '6409c388d10f', 'manifest.webmanifest': '718eaa34544c', 'icono-192.png': '3cfff17373b5', 'caja/index.html': '92520918e85d', 'letra/space-grotesk.woff2': '0640890476fc', 'caja/textura/metal.webp': 'd97e0b3e7e5b', 'foco/index.html': '3d14c42dbc55', 'credi/index.html': '4a68710ec265', 'credi/app.js': '2614d91a802a', 'credi/motor.js': '01f000470a0f', 'credi/nube.js': '8fda4c15fcf6', 'credi/estilo.css': '0345e7c794a5'};
const huella = async (r) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
/* Lo que no cambió se toma de lo ya guardado; lo nuevo se baja una sola vez y se comprueba. */
async function guarda(c, viejos, u, h) {
  const k = new Request(`${u}?h=${h}`); if (await c.match(k)) return;
  for (const v of viejos) { const g = await v.match(k); if (g) return c.put(k, g); }
  for (const cache of ['default', 'no-cache', 'reload']) { const r = await fetch(new Request(u, { cache })); if (r.ok && await huella(r.clone()) === h) return c.put(k, r); }
  throw new Error('aún no llega ' + u);
}
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const K = (await caches.keys()).filter((x) => /^mando-\d+$/.test(x) && x !== V), c = await caches.open(V), viejos = await Promise.all(K.map((x) => caches.open(x)));
  await Promise.all(Object.entries(B).map(([u, h]) => guarda(c, viejos, u, h)));
  if (K.some((x) => +x.slice(6) < 9)) self.skipWaiting(); // las versiones de antes no saben pedir el cambio
})()));
self.addEventListener('message', (e) => { if (e.data === 'ya') self.skipWaiting(); });
/* El lector de vouchers y los exportadores pesan: se bajan al usarlos y no se borran al actualizar. */
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const L = await caches.open(LIB);
  for (const x of (await caches.keys()).filter((x) => /^mando-\d+$/.test(x) && x !== V)) { const o = await caches.open(x); for (const q of await o.keys()) if (q.url.includes('/lib/') && !(await L.match(q))) await L.put(q, await o.match(q)); await caches.delete(x); }
  await self.clients.claim();
})()));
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
  e.respondWith((async () => {
    const lib = u.pathname.includes('/lib/'), c = await caches.open(lib ? LIB : V), g = await c.match(u.pathname.endsWith('/') ? new URL('index.html', u).href : e.request, { ignoreSearch: true }); if (g) return g;
    const r = await fetch(e.request); if (r.ok && r.status === 200) e.waitUntil(c.put(e.request, r.clone())); return r;
  })());
});
self.addEventListener('push', (e) => { let o = {}; try { o = e.data.json(); } catch (x) {} e.waitUntil(self.registration.showNotification(o.k === 'prueba' ? 'MANDO' : String(o.t || 'MANDO'), { body: String(o.b || ''), icon: 'icono-192.png', badge: 'icono-192.png', tag: 'mando-' + (o.k || 'x'), lang: 'es' })); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((L) => { for (const c of L) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus(); return self.clients.openWindow('./'); })); });
