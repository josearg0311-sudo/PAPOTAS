// Solo atiende /p/<producto>: así el enlace que se manda por WhatsApp sale con la foto, el nombre y el precio.
// Lee lo mismo que ve cualquier clienta; un producto oculto o vendido lleva al catálogo sin mostrar nada.
const SB = 'https://ipezqafjtlpvperazrex.supabase.co', K = 'sb_publishable_Fihjr1sqj6X8iYzrIQxAxw_SIlB7WWc';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export default {
  async fetch(req, env) {
    const u = new URL(req.url), id = u.pathname.match(/^\/p\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/?$/)?.[1];
    if (!u.pathname.startsWith('/p/')) return env.ASSETS.fetch(req);
    if (!id) return Response.redirect(u.origin + '/', 302);
    let i, m = 'S/.';
    try {
      const pide = q => fetch(`${SB}/rest/v1/${q}&apikey=${K}`, { signal: AbortSignal.timeout(4000) }).then(r => r.ok ? r.json() : []);
      const [p, a] = await Promise.all([pide(`nana_prendas?select=foto,categoria,marca,prenda,color,talla,precio,antes,estado&id=eq.${id}`), pide('nana_ajustes?select=datos')]);
      i = p[0]; m = a[0]?.datos?.moneda || m;
      const pr = a[0]?.datos?.promos?.[i?.categoria], o = pr?.h && pr.h < new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }) ? null : pr, c = i && Math.round(i.precio * 100), n = o?.k === 'pct' ? Math.round(c * (100 - o.x) / 100) : o?.k === 'todo' ? Math.round(o.x * 100) : c; // igual que Promo.aplica
      if (i && n < c) { i.antes = Math.max(i.antes || 0, +i.precio); i.precio = n / 100; }
    } catch {}
    const valor = p => m + (Number.isInteger(+p) ? +p : (+p).toFixed(2)), nombre = i ? [i.marca, i.prenda].filter(Boolean).join(' ') : 'Nana Import';
    const t = i ? `${nombre}, ${valor(i.precio)}` : 'Nana Import', d = i ? [i.estado === 'agotado' ? 'Agotado por ahora' : i.antes > i.precio && `Antes ${valor(i.antes)}`, i.color, i.talla && 'Talla ' + i.talla, 'Compra fácil, recibe seguro'].filter(Boolean).join('. ') : 'Compra fácil, recibe seguro';
    const foto = i ? `${SB}/storage/v1/object/public/nana/${i.foto}-m.jpg` : u.origin + '/logo.png', va = u.origin + '/' + (i ? '#p-' + id : '');
    return new Response(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(t)}</title><meta name="description" content="${esc(d)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Nana Import"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}"><meta property="og:image" content="${esc(foto)}"><meta property="og:image:type" content="image/${i ? 'jpeg' : 'png'}"><meta property="og:url" content="${u.origin}/p/${id}"><meta name="twitter:card" content="summary_large_image"><script>location.replace(${JSON.stringify(va)})</script><meta http-equiv="refresh" content="1;url=${va}"></head><body><a href="${va}">Ver ${esc(nombre)} en Nana Import</a></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
  },
};
