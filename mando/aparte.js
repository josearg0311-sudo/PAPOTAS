try { const d = document.documentElement, e = JSON.parse(localStorage.getItem('nido-estilo')); d.dataset.paleta = !e || e === 'pantallas' ? { foco: 'papel', caja: 'cobalto', credi: 'vino' }[d.dataset.parte] : e; d.setAttribute('p', ''); d.toggleAttribute('m', /^(papel|cielo|cobalto|vino)$/.test(d.dataset.paleta)); d.toggleAttribute('n', !/^(joyas|neon|noche)$/.test(e)); } catch (e) {}
/* NIDO: corre antes que cada parte. Le da su propio cajón de datos y su propia nube,
   para que nada de aquí toque las apps CAJA, FOCO y CrediCero. */
(() => {
  const P = 'nido:', L = window.localStorage, app = document.documentElement.dataset.parte, N = window.parent !== window && window.parent.NIDO;
  if (!N) { location.replace('../'); return; }
  const mias = () => Object.keys(L).filter((k) => k.startsWith(P)).map((k) => k.slice(P.length));
  const caja = { getItem: (k) => L.getItem(P + k), setItem: (k, v) => { L.setItem(P + k, v); N.cambio(app, k); }, removeItem: (k) => L.removeItem(P + k), key: (i) => mias()[i] ?? null, clear: () => mias().forEach((k) => L.removeItem(P + k)) };
  Object.defineProperty(caja, 'length', { get: () => mias().length });
  Object.defineProperty(window, 'localStorage', { configurable: true, value: caja });
  try { sessionStorage.setItem('apertura', '1'); } catch (e) {}
  const S = { caja: { 'caja-tema': 'oscuro' }, foco: { 'foco-theme': 'agenda', 'foco-theme-v2': '1', 'foco-theme-v3': '1', 'foco-theme-v4': '1', 'foco-notif': '0' }, credi: { consejero_tema: 'oscuro' } }[app];
  for (const k in S) if (L.getItem(P + k) !== S[k]) L.setItem(P + k, S[k]);
  /* Lo que cambia otra ventana llega con el nombre que esta parte espera; lo de otras apps no llega. */
  addEventListener('storage', (e) => {
    if (e.nido) return; e.stopImmediatePropagation(); if (!e.key || !e.key.startsWith(P)) return;
    const n = new StorageEvent('storage', { key: e.key.slice(P.length), oldValue: e.oldValue, newValue: e.newValue, url: e.url }); n.nido = true; window.dispatchEvent(n); N.cambio(app, n.key);
  }, true);
  const D = window.indexedDB;
  if (D) Object.defineProperty(window, 'indexedDB', { configurable: true, value: { open: (n, v) => (v ? D.open(P + n, v) : D.open(P + n)), deleteDatabase: (n) => D.deleteDatabase(P + n), cmp: (a, b) => D.cmp(a, b) } });
  const NUBE = 'https://cuwrdlynglhyoidmawcb.supabase.co', va = window.fetch.bind(window), nada = (s = 200, b = '[]') => Promise.resolve(new Response(b, { status: s, headers: { 'Content-Type': 'application/json' } }));
  const TABLA = { caja_datos: 'nido_caja', foco_datos: 'nido_foco', libretas: 'nido_credi' };
  window.fetch = (u, o = {}) => {
    const t = typeof u === 'string' ? u : u && u.url; if (!t || !t.startsWith(NUBE)) return va(u, o);
    const r = t.slice(NUBE.length);
    let m = r.match(/^\/rest\/v1\/(caja_datos|foco_datos|libretas)(?=[?]|$)/); if (m) return va(NUBE + r.replace(m[1], TABLA[m[1]]), o);
    if (/^\/storage\/v1\/object\//.test(r)) {
      const b = /^(\/storage\/v1\/object\/(?:authenticated\/)?caja-fotos)\/([^/]+)\/(.+)$/, x = r.match(b);
      if (x) { const mia = `${NUBE}${x[1]}/${x[2]}/nido/${x[3]}`; if ((o.method || 'GET') !== 'GET') return va(mia, o); return va(mia, o).then((s) => (s.ok ? s : va(t, o))); }
      if (o.method === 'DELETE' && r === '/storage/v1/object/caja-fotos') { const { prefixes } = JSON.parse(o.body); return va(t, { ...o, body: JSON.stringify({ prefixes: prefixes.map((p) => p.replace('/', '/nido/')) }) }); }
      return nada(403, '{}');
    }
    if (/^\/auth\/v1\//.test(r)) return va(u, o);
    return nada();                                     // avisos y lo demás los lleva NIDO
  };
})();
