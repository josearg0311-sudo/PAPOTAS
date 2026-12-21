/* Recordatorios · trabajador de servicio
   Tres trabajos:
   1. Que la app se pueda INSTALAR y abra SIN CONEXIÓN (primero la red, la
      copia guardada solo si no hay red).
   2. Recibir lo que se comparte desde otra app (Android: Compartir →
      Recordatorios): guarda los archivos un momento y abre la app, que los
      recoge y crea un recordatorio con ellos.
   3. Los botones de los avisos (Hecho / 10 min).
   Ojo: esto NO guarda tus recordatorios. Esos viven en IndexedDB. */

const CACHE = 'recordatorios-v2';
const BASICOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', (ev) => {
  self.skipWaiting();
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICOS)).catch(() => {}));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('recordatorios-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  const url = new URL(req.url);

  if (req.method === 'POST' && url.pathname.endsWith('/compartir')) {
    ev.respondWith(recibirCompartido(req));
    return;
  }
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  ev.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, {ignoreSearch: req.mode === 'navigate'}).then((hit) =>
        hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});

async function recibirCompartido(req) {
  try {
    const fd = await req.formData();
    const c = await caches.open('rec-compartido');
    const base = self.registration.scope + '_compartido/';
    let i = 0;
    for (const f of fd.getAll('archivos')) {
      if (!(f instanceof File) || !f.size) continue;
      await c.put(new Request(base + Date.now() + '-' + (i++)), new Response(f, {
        headers: {'Content-Type': f.type || 'application/octet-stream', 'X-Nombre': encodeURIComponent(f.name || 'archivo')},
      }));
    }
    const texto = {titulo: fd.get('titulo') || '', texto: fd.get('texto') || '', enlace: fd.get('enlace') || ''};
    if (texto.titulo || texto.texto || texto.enlace || i) {
      await c.put(new Request(base + '_texto'), new Response(JSON.stringify(texto), {headers: {'Content-Type': 'application/json'}}));
    }
  } catch (e) { /* si falla, al menos se abre la app */ }
  return Response.redirect(self.registration.scope + '?compartido=1', 303);
}

self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const id = ev.notification.data && ev.notification.data.id;
  const accion = ev.action || 'ver';
  ev.waitUntil((async () => {
    const lista = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    const cli = lista.find((c) => c.url.startsWith(self.registration.scope));
    if (cli) {
      cli.postMessage({tipo: 'aviso', id, accion});
      if (accion === 'ver' && 'focus' in cli) return cli.focus();
      return;
    }
    if (id && id !== 'prueba') {
      return self.clients.openWindow(self.registration.scope + '?r=' + encodeURIComponent(id) + '&a=' + accion);
    }
    return self.clients.openWindow(self.registration.scope);
  })());
});
