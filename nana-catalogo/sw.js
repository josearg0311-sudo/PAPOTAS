// Hace instalables el catálogo y la administración, y los abre al instante.
// F: huella de cada archivo de la app. Se escribe con «python3 servidor/sella.py» antes de publicar; así cada versión se guarda completa y nunca mezclada.
const F = {"./": "a2846e655d", "editar/": "707d357002", "tipos.js": "2c2835e52d", "instalar.js": "9c72a7fdf9", "catalogo.js": "99b3411be4", "logo.webp": "b43e8621ce", "letra/figtree.woff2": "4ba7d3d096", "letra/playball.woff2": "4211c69e4c", "editar/estilo.css": "cda3ef2af2", "editar/nube.js": "c28c421c59", "editar/hojas.js": "657fe3bdc2", "editar/chat.js": "60518ca6b2", "editar/app.js": "c934c5d33e"};
const V = 'nana-app-' + Object.values(F).join('').replace(/(..)......../g, '$1'), FOTOS = 'nana-fotos', BUZON = 'nana-buzon', DATOS = 'nana-lectura';
const huella = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 10);
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.allSettled(Object.entries(F).map(async ([u, h]) => {
  const x = await fetch(u, { cache: 'reload' }); if (x.ok && await huella(await x.clone().arrayBuffer()) === h) await c.put(u, x); // si llegó otra versión no se guarda: se pide a la red
})))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('nana-') && ![V, FOTOS, BUZON, DATOS].includes(k)) await caches.delete(k);
  await clients.claim();
})()));
const red = async (r, nombre) => {
  const c = await caches.open(nombre);
  try { const x = await fetch(r); if (x.ok) c.put(r, x.clone()); return x; }
  catch (e) { const g = await c.match(r, { ignoreSearch: r.mode === 'navigate' }); if (g) return g; throw e; }
};
const propia = async r => await (await caches.open(V)).match(r, { ignoreSearch: r.mode === 'navigate' }) || red(r, DATOS);
const guardada = async r => {
  const c = await caches.open(FOTOS), g = await c.match(r); if (g) return g;
  const x = await fetch(r); if (x.ok) { await c.put(r, x.clone()); const L = await c.keys(); if (L.length > 300) await Promise.all(L.slice(0, 60).map(k => c.delete(k))); }
  return x;
};
// Fotos que llegan con «Compartir» desde WhatsApp o la galería
const recibe = async r => {
  const f = await r.formData(), c = await caches.open(BUZON); for (const k of await c.keys()) await c.delete(k);
  await c.put('/buzon/texto', new Response([f.get('titulo'), f.get('texto')].filter(Boolean).join('\n')));
  for (const [n, x] of f.getAll('fotos').entries()) await c.put('/buzon/foto-' + n, new Response(x, { headers: { 'content-type': x.type || 'application/octet-stream', 'x-nombre': encodeURIComponent(x.name || '') } }));
  return Response.redirect('./editar/#compartido', 303);
};
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/editar/compartir')) return e.respondWith(recibe(r).catch(() => Response.redirect('./editar/', 303)));
  if (r.method !== 'GET') return;
  if (u.pathname.includes('/public/nana/')) { if (u.pathname.endsWith('-m.jpg') && r.mode === 'cors') e.respondWith(guardada(r)); return; }
  if (u.origin === location.origin) return e.respondWith(propia(r));
  if (u.pathname.startsWith('/rest/v1/nana_')) e.respondWith(red(r, DATOS));
});

// Aviso de pedido nuevo, aunque la app esté cerrada
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(registration.showNotification(m.t || 'Pedido nuevo', { body: m.c || 'Toca para verlo.', tag: 'pedido-' + (m.id || ''), icon: 'editar/icono-192.png', badge: 'editar/aviso.png', vibrate: [200, 100, 200], data: { ver: m.id === 'prueba' ? '' : 'pedidos' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const base = new URL('editar/', registration.scope).href, { ver } = e.notification.data || {};
  e.waitUntil((async () => {
    const c = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).find(x => x.url.startsWith(base));
    if (c) { if (ver) c.postMessage({ ver }); return c.focus(); }
    return clients.openWindow(base + (ver ? '#ventas' : ''));
  })());
});
