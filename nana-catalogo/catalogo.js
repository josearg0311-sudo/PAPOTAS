{
const SB = 'https://ipezqafjtlpvperazrex.supabase.co', K = 'sb_publishable_Fihjr1sqj6X8iYzrIQxAxw_SIlB7WWc'; // clave pública: solo deja leer lo que se ofrece
const $ = id => document.getElementById(id);
const foto = (i, chica) => `${SB}/storage/v1/object/public/nana/${i.foto}${chica ? '-m' : ''}.jpg`;
const nombre = i => i.marca || i.prenda, valor = p => (aj.moneda || 'S/.') + (Number.isInteger(+p) ? +p : (+p).toFixed(2));
let items = null, aj = {}, viendo = null, antes = ''; const pedido = new Set(), cards = new Map();
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const lee = async q => { const r = await fetch(`${SB}/rest/v1/${q}`, { headers: { apikey: K }, cache: 'no-store' }); if (!r.ok) throw r.status; return r.json(); };
const trae = async () => {
  try {
    const [a, b] = await Promise.all([lee('nana_prendas?select=id,foto,marca,prenda,color,talla,precio,descripcion,estado,creado&order=creado.desc&limit=1000'), lee('nana_ajustes?select=datos')]);
    const s = JSON.stringify([a, b]); if (s === antes) return; antes = s;
    items = a; aj = b[0]?.datos || {};
    for (const p of pedido) if (!items.some(i => i.id === p && i.estado === 'disponible')) pedido.delete(p);
    document.body.dataset.tema = aj.tema || 'nana'; $('con').textContent = aj.contacto || '';
    const L = (aj.pasos || '').split('\n').map(x => x.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
    $('pasos').hidden = !L.length; $('lp').replaceChildren(...L.map(x => el('li', '', x)));
    opciones('marca', 'Todas las marcas'); opciones('talla', 'Todas las tallas'); pinta();
    if (viendo) { const i = items.find(x => x.id === viendo); i ? abre(i) : $('de').close(); }
  } catch { if (!items) $('vacio').textContent = 'No se pudo cargar el catálogo. Revisa tu conexión; lo intentaremos otra vez en un momento.'; }
};
const opciones = (k, todas) => {
  const s = $(k), v = s.value, L = [...new Set(items.map(i => i[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  s.replaceChildren(new Option(todas, ''), ...L.map(x => new Option(x, x))); s.value = L.includes(v) ? v : ''; s.hidden = L.length < 2;
};
const boton = (b, i) => { const si = pedido.has(i.id), sep = i.estado === 'separado'; b.hidden = !aj.whatsapp; b.disabled = sep; b.textContent = sep ? 'Separado' : si ? 'En tu pedido' : 'Agregar al pedido'; b.classList.toggle('on', si); };
const alterna = i => { pedido.has(i.id) ? pedido.delete(i.id) : pedido.add(i.id); pinta(); };
const pinta = () => {
  if (!items) return;
  const q = $('q').value.toLowerCase().split(/\s+/).filter(Boolean), m = $('marca').value, t = $('talla').value, o = +$('orden').value;
  let L = items.filter(i => (!m || i.marca === m) && (!t || i.talla === t) && q.every(p => `${i.marca} ${i.prenda} ${i.color} ${i.talla}`.toLowerCase().includes(p)));
  if (o) L = [...L].sort((a, b) => o * (a.precio - b.precio));
  const usados = new Set(L.map(i => i.id)); for (const [id, c] of cards) if (!usados.has(id)) { c.e.remove(); cards.delete(id); }
  L.forEach((i, n) => {
    const s = JSON.stringify([i, aj.moneda]); let c = cards.get(i.id);
    if (!c || c.s !== s) {
      const e = el('article'), f = el('div', 'f'), fb = el('button'), im = el('img'), b = el('button');
      im.loading = 'lazy'; im.alt = ''; im.src = foto(i, true); fb.append(im); fb.setAttribute('aria-label', 'Ver ' + nombre(i)); fb.onclick = () => abre(i);
      f.append(fb, el('span', 'v', valor(i.precio))); if (i.estado === 'separado') f.append(el('span', 'e', 'Separado'));
      b.onclick = () => alterna(i); e.append(f, el('h3', '', nombre(i))); if (i.marca && i.prenda) e.append(el('p', '', i.prenda));
      e.append(el('p', 'm', [i.color, i.talla && 'Talla ' + i.talla].filter(Boolean).join(', ')), b);
      c?.e.remove(); c = { e, b, s }; cards.set(i.id, c);
    }
    boton(c.b, i); if ($('grid').children[n] !== c.e) $('grid').insertBefore(c.e, $('grid').children[n] || null);
  });
  $('vacio').hidden = L.length > 0; $('vacio').textContent = items.length ? 'No encontramos productos con esa búsqueda.' : 'Pronto habrá novedades. Vuelve en unos días.';
  const P = items.filter(i => pedido.has(i.id)); $('pie').hidden = !P.length || !aj.whatsapp;
  if (P.length) {
    $('pide').textContent = `Pedir ${P.length} por WhatsApp`;
    $('pide').href = `https://wa.me/${String(aj.whatsapp).replace(/\D/g, '')}?text=` + encodeURIComponent('Hola, quiero pedir:\n' + P.map(i => '• ' + [i.marca, i.prenda, i.color, i.talla && 'talla ' + i.talla, valor(i.precio)].filter(Boolean).join(', ')).join('\n'));
  }
};
const abre = i => {
  viendo = i.id; $('df').style.backgroundImage = `url(${foto(i, true)})`; $('df').src = foto(i); $('df').alt = nombre(i); $('dn').textContent = nombre(i); $('dp').textContent = i.marca ? i.prenda : '';
  $('dc').textContent = [i.color, i.talla && 'Talla ' + i.talla].filter(Boolean).join(', '); $('dv').textContent = valor(i.precio); $('dd').textContent = i.descripcion;
  boton($('db'), i); $('db').onclick = () => { alterna(i); boton($('db'), i); }; if (!$('de').open) $('de').showModal();
};
$('de').onclose = () => viendo = null; $('dx').onclick = () => $('de').close(); $('de').onclick = e => { if (e.target === $('de')) $('de').close(); };
$('q').oninput = $('marca').onchange = $('talla').onchange = $('orden').onchange = pinta; $('quita').onclick = () => { pedido.clear(); pinta(); };
trae(); setInterval(() => { if (!document.hidden) trae(); }, 45000); addEventListener('visibilitychange', () => { if (!document.hidden) trae(); });
}
