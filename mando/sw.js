// MANDO: abre sin internet y muestra los avisos. Solo toca lo que está en su carpeta.
const V = 'mando-57', LIB = 'mando-lib', B = {'index.html': '7b4dee8061a6', 'nido.css': '236d81991cca', 'color/inicio.css': '1e6eccf8d520', 'color/foco.css': '071d5cddd6db', 'color/caja.css': 'b5e885379cba', 'color/credi.css': 'c7e59aa3b3a1', 'estilo.css': '0a829e17ccd1', 'orden.css': '07ee4e69433e', 'nido.js': '28ee2a7be71b', 'aparte.js': '03c70c94d6e1', 'caja.css': 'd4d89bd004f5', 'foco.css': '8634d9ceb2ab', 'credi.css': '0b88a2d8a684', 'partes.css': 'f1923336a534', 'manifest.webmanifest': 'a7b6c743e940', 'logo-192.png': 'e883cd0eeae4', 'arte/manana.webp': '9ad828cc98d2', 'arte/tarde.webp': 'e6aecafd7d5b', 'arte/noche.webp': '76889ec5cd37', 'arte/manana-v.webp': 'd53d4080539d', 'arte/tarde-v.webp': '2b608b2133cc', 'arte/noche-v.webp': '4b4149ef60ce', 'arte/acero.webp': '9843f83788b0', 'arte/papel.webp': 'e070c9f110c2', 'arte/oro-v.webp': '12efb07c8a20', 'arte/oro.webp': '6a9e9b5c894e', 'arte/sube-v.webp': '09b88f5f3467', 'arte/sube.webp': 'df3a7aa788ea', 'caja/index.html': '59b371209739', 'caja/app.js': '5b036d07a363', 'letra/space-grotesk.woff2': '0640890476fc', 'caja/textura/metal.webp': 'd97e0b3e7e5b', 'foco/index.html': 'e8f5ddc28722', 'foco/app.js': 'd3790d02abc4', 'credi/index.html': '9e8efcd218f4', 'credi/app.js': '2a75067edb64', 'credi/motor.js': '01f000470a0f', 'credi/nube.js': '8fda4c15fcf6', 'credi/estilo.css': '0345e7c794a5'};
const huella = async (r) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
/* Lo que no cambió se toma de lo ya guardado; lo nuevo se baja una sola vez y se comprueba. */
async function guarda(c, viejos, u, h) {
  const k = new Request(`${u}?h=${h}`); if (await c.match(k)) return;
  for (const v of viejos) { const g = await v.match(k); if (g) return c.put(k, g); }
  for (const [x, cache] of [[`?h=${h}`, 'default'], ['', 'no-cache'], [`?h=${h}&t=${Date.now()}`, 'reload']]) { const r = await fetch(new Request(u + x, { cache })); if (r.ok && await huella(r.clone()) === h) return c.put(k, r); }
  throw new Error('aún no llega ' + u);
}
self.addEventListener('install', (e) => e.waitUntil((async () => {
  if ((await caches.keys()).some((x) => /^mando-\d+$/.test(x) && +x.slice(6) > +V.slice(6))) throw new Error('ya hay una más nueva'); // una copia atrasada del servidor no hace retroceder
  const K = (await caches.keys()).filter((x) => /^mando-\d+$/.test(x) && x !== V), c = await caches.open(V), viejos = await Promise.all(K.map((x) => caches.open(x)));
  await Promise.all(Object.entries(B).map(([u, h]) => guarda(c, viejos, u, h)));
  self.skipWaiting(); // entra sin esperar a que se cierren todas las pestañas; la página decide cuándo recargarse
})()));
self.addEventListener('message', (e) => { if (e.data === 'ya') self.skipWaiting(); });
/* El lector de vouchers y los exportadores pesan: se bajan al usarlos y no se borran al actualizar. */
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const L = await caches.open(LIB), antes = (await caches.keys()).some((x) => /^mando-\d+$/.test(x) && x !== V);
  for (const x of (await caches.keys()).filter((x) => /^mando-\d+$/.test(x) && x !== V)) { const o = await caches.open(x); for (const q of await o.keys()) if (q.url.includes('/lib/') && !(await L.match(q))) await L.put(q, await o.match(q)); await caches.delete(x); }
  if (!antes) await self.clients.claim(); // al actualizar no hace falta, y cortaba la pantalla que estaba abriendo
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
let caja;
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'POST' && e.request.url === self.registration.scope + 'share') return e.respondWith(comparte(e.request));
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope) || /\/(sw\.js|actualiza\.html)$/.test(u.pathname)) return;
  e.respondWith((async () => {
    const lib = u.pathname.includes('/lib/'), c = await (lib ? caches.open(LIB) : (caja ||= caches.open(V))), n = u.href.split(/[?#]/)[0].slice(self.registration.scope.length), k = !n || n.endsWith('/') ? n + 'index.html' : n,
      /* Se pide por su nombre exacto: buscar ignorando la versión obliga a revisar todo lo guardado en cada archivo. */
      g = (!lib && B[k] && await c.match(new Request(`${k}?h=${B[k]}`))) || await c.match(u.pathname.endsWith('/') ? new URL('index.html', u).href : e.request, { ignoreSearch: true }); if (g) return g;
    const r = await fetch(e.request); if (r.ok && r.status === 200) e.waitUntil(c.put(e.request, r.clone())); return r;
  })());
});
self.addEventListener('push', (e) => { let o = {}; try { o = e.data.json(); } catch (x) {} e.waitUntil(self.registration.showNotification(o.k === 'prueba' ? 'MANDO' : String(o.t || 'MANDO'), { body: String(o.b || ''), icon: 'logo-192.png', badge: 'logo-192.png', tag: 'mando-' + (o.k || 'x'), lang: 'es' })); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((L) => { for (const c of L) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus(); return self.clients.openWindow('./'); })); });
