// Esta dirección pasó a ser MANDO: borra solo su propia copia guardada y lleva allá. No toca los datos.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('previa-nido-')).map((x) => caches.delete(x)))).then(() => self.clients.claim()).then(() => self.clients.matchAll({ type: 'window' })).then((L) => { L.filter((c) => c.url.startsWith(self.registration.scope)).forEach((c) => c.navigate('../mando/').catch(() => {})); return self.registration.unregister(); })));
