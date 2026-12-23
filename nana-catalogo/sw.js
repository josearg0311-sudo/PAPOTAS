// Hace instalables el catálogo y la administración. Siempre intenta la red primero: lo guardado solo se usa sin conexión.
const V = 'nana-5', FOTOS = 'nana-fotos', BUZON = 'nana-buzon';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.allSettled(['./', 'tipos.js', 'catalogo.js', 'logo.png'].map(u => c.add(u))))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('nana-') && ![V, FOTOS, BUZON].includes(k)) await caches.delete(k);
  await clients.claim();
})()));
const red = async (r, nombre) => {
  const c = await caches.open(nombre);
  try { const x = await fetch(r); if (x.ok) c.put(r, x.clone()); return x; }
  catch (e) { const g = await c.match(r, { ignoreSearch: r.mode === 'navigate' }); if (g) return g; throw e; }
};
const guardada = async r => {
  const c = await caches.open(FOTOS), g = await c.match(r); if (g) return g;
  const x = await fetch(r); if (x.ok) { await c.put(r, x.clone()); const L = await c.keys(); if (L.length > 300) await Promise.all(L.slice(0, 60).map(k => c.delete(k))); }
  return x;
};
// Fotos que llegan con «Compartir» desde WhatsApp o la galería
const recibe = async r => {
  const f = await r.formData(), c = await caches.open(BUZON); for (const k of await c.keys()) await c.delete(k);
  await c.put('/buzon/texto', new Response([f.get('titulo'), f.get('texto')].filter(Boolean).join('\n')));
  for (const [n, x] of f.getAll('fotos').entries()) await c.put('/buzon/foto-' + n, new Response(x, { headers: { 'content-type': x.type } }));
  return Response.redirect('./editar/#compartido', 303);
};
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/editar/compartir')) return e.respondWith(recibe(r).catch(() => Response.redirect('./editar/', 303)));
  if (r.method !== 'GET') return;
  if (u.pathname.includes('/public/nana/')) { if (u.pathname.endsWith('-m.jpg') && r.mode === 'cors') e.respondWith(guardada(r)); return; }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(red(r, V));
  if (u.origin === location.origin || u.pathname.startsWith('/rest/v1/nana_')) e.respondWith(red(r, V));
});
