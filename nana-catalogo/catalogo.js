{
const SB = 'https://ipezqafjtlpvperazrex.supabase.co', K = 'sb_publishable_Fihjr1sqj6X8iYzrIQxAxw_SIlB7WWc'; // clave pública: solo deja leer lo que se ofrece
const $ = id => document.getElementById(id);
const foto = (id, chica) => `${SB}/storage/v1/object/public/nana/${id}${chica ? '-m' : ''}.jpg`;
const nombre = i => i.marca || i.prenda, valor = p => (aj.moneda || 'S/.') + (Number.isInteger(+p) ? +p : (+p).toFixed(2));
const datos = Tipos.corta;
let items = null, crudo = '', aj = {}, viendo = null, antes = '', cat = '', enlace = (location.hash.match(/^#p-([\w-]{36})$/) || [])[1];
// El pedido en curso: producto -> cuántas unidades
let pedido = new Map(); try { pedido = new Map(JSON.parse(localStorage.getItem('nana-pedido') || '[]').map(x => Array.isArray(x) ? x : [x, 1])); } catch {}
const recuerda = () => { try { localStorage.setItem('nana-pedido', JSON.stringify([...pedido])); } catch {} };
const cards = new Map();
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const img = (id, chica) => { const m = new Image(); m.crossOrigin = 'anonymous'; m.decoding = 'async'; m.alt = ''; m.src = foto(id, chica); return m; };
const lee = async q => { const r = await fetch(`${SB}/rest/v1/${q}`, { headers: { apikey: K } }); if (!r.ok) throw r.status; return r.json(); };
// Lo último que se vio queda en el celular: la próxima vez aparece al instante y solo se baja si algo cambió
const GUARDA = 'nana-visto-1';
const pone = (a, b) => {
  // Lo que ya está apartado para otros pedidos no se ofrece
  items = a.map(i => ({ ...i, quedan: i.cantidad - i.apartado, estado: i.estado === 'disponible' && i.cantidad <= i.apartado ? 'separado' : i.estado })); aj = b[0]?.datos || {};
  for (const [k, n] of pedido) { const i = items.find(x => x.id === k && x.estado === 'disponible'); if (!i) pedido.delete(k); else if (n > i.quedan) pedido.set(k, i.quedan); } recuerda();
  document.body.dataset.tema = aj.tema || 'nana'; $('con').textContent = aj.contacto || '';
  const ig = (aj.instagram || '').replace(/^.*instagram\.com\//, '').replace(/[^\w.]/g, ''); $('ig').hidden = !ig; $('ig').href = 'https://instagram.com/' + ig; $('ig').textContent = 'Instagram @' + ig;
  const L = (aj.pasos || '').split('\n').map(x => x.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
  $('pasos').hidden = !L.length; $('lp').replaceChildren(...L.map(x => el('li', '', x)));
  opciones('marca', 'Todas las marcas'); opciones('categoria', 'Todas las categorías'); opciones('talla', 'Todas las tallas'); categorias(); portada(); pinta();
  if (enlace) { const i = items.find(x => x.id === enlace); if (i) { enlace = null; history.replaceState(null, '', location.pathname); abre(i); } }
  else if (viendo) { const i = items.find(x => x.id === viendo); i ? abre(i) : $('de').close(); }
};
const parte = n => lee('nana_prendas?select=id,foto,fotos,marca,prenda,tipo,specs,categoria,color,talla,precio,antes,destacado,descripcion,estado,creado,cantidad,apartado&order=creado.desc,id&limit=1000&offset=' + n);
const trae = async () => {
  try {
    // La primera vez se pide todo junto para no esperar dos viajes; esa lectura se confirma en la vuelta siguiente
    const primera = !items, uno = primera ? parte(0) : null; uno?.catch(() => {});
    const b = await lee('nana_ajustes?select=datos,version'), s = JSON.stringify(b); if (s === antes) return;
    const a = []; for (let n = 0; n < 5000; n += 1000) { const x = await (n || !uno ? parte(n) : uno); a.push(...x); if (x.length < 1000) break; }
    if (!primera) { antes = s; try { localStorage.setItem(GUARDA, JSON.stringify({ a, b, s })); } catch { try { localStorage.removeItem(GUARDA); } catch {} } }
    if (primera || JSON.stringify(a) !== crudo || JSON.stringify(b[0]?.datos) !== JSON.stringify(aj)) { crudo = JSON.stringify(a); pone(a, b); }
    enlace = null;
  } catch { if (!items) { $('grid').replaceChildren(); $('vacio').hidden = false; $('vacio').textContent = 'No se pudo cargar el catálogo. Revisa tu conexión; lo intentaremos otra vez en un momento.'; } }
};
const lista = k => [...new Set(items.map(i => i[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
const opciones = (k, todas) => { const s = $(k), v = s.value, L = lista(k); s.replaceChildren(new Option(todas, ''), ...L.map(x => new Option(x, x))); s.value = L.includes(v) ? v : ''; s.parentElement.hidden = L.length < 2; };
const OFERTA = '\u0000oferta';
const categorias = () => {
  const L = [['', 'Todo', items[0]], ...Object.keys(Tipos.T).map(k => [k, Tipos.nombre(k), items.find(i => i.tipo === k)]).filter(l => l[2])], o = items.find(rebaja); if (o) L.push([OFERTA, 'Ofertas', o]);
  if (!L.some(l => l[0] === cat)) cat = ''; $('hist').hidden = L.length < 2;
  $('hist').replaceChildren(...L.map(([v, t, i]) => { const b = el('button'), r = el('i'); r.append(img(i.foto, true)); b.append(r, el('span', '', t)); b.setAttribute('aria-pressed', v === cat); b.onclick = () => { cat = v; $('tt').textContent = t; for (const x of $('hist').children) x.setAttribute('aria-pressed', x === b); desdeCero(); }; return b; }));
};
const rebaja = i => i.antes > i.precio;
let hayPortada = false;
const portada = () => {
  const D = items.filter(x => x.estado === 'disponible'), d = D.filter(x => x.destacado), L = [...d, ...D.filter(x => !x.destacado)].slice(0, 8); hayPortada = L.length > 2;
  $('carr').replaceChildren(...L.map((i, n) => { const b = el('button'), t = el('span', 't'), m = img(i.foto, true); if (n) m.loading = 'lazy'; else m.fetchPriority = 'high'; t.append(el('span', '', nombre(i)), el('span', 'v', valor(i.precio))); b.append(m, t); b.onclick = () => abre(i); return b; }));
};
const MAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', SI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const redondo = (b, i) => { const si = pedido.has(i.id); b.hidden = !aj.whatsapp || i.estado !== 'disponible'; b.innerHTML = si ? SI : MAS; b.classList.toggle('on', si); b.setAttribute('aria-label', (si ? 'Quitar del pedido ' : 'Agregar al pedido ') + nombre(i)); };
const boton = (b, i) => { const si = pedido.has(i.id), sep = i.estado !== 'disponible'; b.hidden = !aj.whatsapp; b.disabled = sep; b.textContent = i.estado === 'agotado' ? 'Agotado' : sep ? 'Separado' : si ? 'En tu pedido' : 'Agregar al pedido'; b.classList.toggle('on', si); };
const alterna = i => { pedido.has(i.id) ? pedido.delete(i.id) : pedido.set(i.id, 1); recuerda(); pinta(); };
// Se pintan de 60 en 60 mientras se baja
let tope = 60, hay = 0; const desdeCero = () => { tope = 60; pinta(); };
const pinta = () => {
  if (!items) return; if (!$('fi').open) Atras.sync();
  const q = $('q').value.toLowerCase().split(/\s+/).filter(Boolean), m = $('marca').value, t = $('talla').value, o = +$('orden').value;
  const nf = ['marca', 'talla', 'categoria'].filter(k => $(k).value).length; $('nf').hidden = !nf; $('nf').textContent = nf; $('nuevo').hidden = !hayPortada || !!(q.length || cat || nf || o);
  for (const x of [...$('grid').children]) if (x.className === 'esq') x.remove();
  let L = items.filter(i => (!m || i.marca === m) && (!t || i.talla === t) && (!cat || (cat === OFERTA ? rebaja(i) : i.tipo === cat)) && (!$('categoria').value || i.categoria === $('categoria').value) && q.every(p => `${i.marca} ${i.prenda} ${i.categoria} ${Tipos.nombre(i.tipo)} ${Tipos.lista(i).flat().join(' ')}`.toLowerCase().includes(p)));
  L = [...L].sort((a, b) => (a.estado === 'agotado') - (b.estado === 'agotado') || o * (a.precio - b.precio)); // lo agotado va al final
  hay = L.length; L = L.slice(0, tope); const usados = new Set(L.map(i => i.id)); for (const [id, c] of cards) if (!usados.has(id)) { c.e.remove(); cards.delete(id); }
  L.forEach((i, n) => {
    const s = JSON.stringify([i, aj.moneda]); let c = cards.get(i.id);
    if (!c || c.s !== s) {
      const e = el('article'), f = el('div', 'f'), fb = el('button'), im = img(i.foto, true), b = el('button', 'mas');
      im.loading = 'lazy'; fb.append(im); fb.setAttribute('aria-label', 'Ver ' + nombre(i)); fb.onclick = () => abre(i);
      f.append(fb, b);
      e.classList.toggle('ago', i.estado === 'agotado'); const marca = i.estado === 'agotado' ? 'Agotado' : i.estado === 'separado' ? 'Separado' : rebaja(i) ? `${Math.round((1 - i.precio / i.antes) * 100)}% menos` : Date.now() - i.creado < 5 * 864e5 ? 'Nuevo' : ''; if (marca) f.append(el('span', 'e', marca));
      b.onclick = () => alterna(i); e.append(f, el('h3', '', nombre(i))); if (i.marca && i.prenda) e.append(el('p', 'm', i.prenda));
      const d = el('p'); d.append(el('span', 'v', valor(i.precio))); if (rebaja(i)) d.append(el('s', '', valor(i.antes))); e.append(el('p', 'm', datos(i)), d);
      c?.e.remove(); c = { e, b, s }; cards.set(i.id, c);
    }
    redondo(c.b, i); if ($('grid').children[n] !== c.e) $('grid').insertBefore(c.e, $('grid').children[n] || null);
  });
  $('fv').textContent = hay ? `Ver ${hay} ${hay === 1 ? 'producto' : 'productos'}` : 'No hay productos así'; $('cuantos').textContent = hay ? `${hay} ${hay === 1 ? 'producto' : 'productos'}` : '';
  $('vacio').hidden = L.length > 0; $('vacio').textContent = items.length ? 'No encontramos productos con esa búsqueda.' : 'Pronto habrá novedades. Vuelve en unos días.';
  const { P, n, total } = cuenta(); $('pie').hidden = !P.length || !aj.whatsapp;
  if (P.length) $('pide').lastElementChild.textContent = `Ver mi pedido (${n}), ${valor(total)}`;
  if ($('pe').open) pintaPedido();
};
// ---------- mi pedido ----------
const MENOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>', F = $('fpe').elements, YO = 'nana-clienta', PEND = 'nana-porenviar';
const cuenta = () => { const P = items.filter(i => pedido.has(i.id)); return { P, n: P.reduce((a, i) => a + pedido.get(i.id), 0), total: Math.round(P.reduce((a, i) => a + i.precio * pedido.get(i.id), 0) * 100) / 100 }; };
const pintaPedido = () => {
  const { P, total } = cuenta(); if (!P.length && !$('fpe').hidden) return $('pe').close();
  $('pe-l').replaceChildren(...P.map(i => {
    const n = pedido.get(i.id), li = el('li'), t = el('div'), c = el('span', 'can'), m = el('button'), s = el('button'), k = (b, h, d, l) => { b.type = 'button'; b.innerHTML = h; b.setAttribute('aria-label', l + ' ' + nombre(i)); b.onclick = () => { const v = pedido.get(i.id) + d; v > 0 ? pedido.set(i.id, v) : pedido.delete(i.id); recuerda(); pinta(); }; };
    k(m, MENOS, -1, 'Quitar uno de'); k(s, MAS, 1, 'Agregar uno de'); s.disabled = n >= i.quedan;
    t.append(el('b', '', nombre(i)), el('p', 'm', [i.marca && i.prenda, datos(i)].filter(Boolean).join(', ')), el('p', 'v', valor(i.precio * n))); if (n >= i.quedan) t.append(el('p', 'm', i.quedan === 1 ? 'Queda 1' : `Quedan ${i.quedan}`));
    c.append(m, el('b', '', n), s); li.append(img(i.foto, true), t, c); return li;
  })); $('pe-t').textContent = valor(total);
};
// El pedido queda guardado en la app de administrar; si no hay señal se intenta otra vez al volver a abrir el catálogo
const porEnviar = () => { try { return JSON.parse(localStorage.getItem(PEND) || '[]'); } catch { return []; } }, ponPend = L => { try { localStorage.setItem(PEND, JSON.stringify(L.slice(-10))); } catch {} };
const envia = async o => {
  try { const r = await fetch(SB + '/functions/v1/nana', { method: 'POST', keepalive: true, body: JSON.stringify(o) }); if (r.ok || r.status === 409 || r.status === 400) ponPend(porEnviar().filter(x => x.id !== o.id)); } catch {}
};
$('pide').onclick = () => { $('fpe').hidden = false; $('pe-ok').hidden = true; try { const y = JSON.parse(localStorage.getItem(YO) || '{}'); for (const k of ['nombre', 'telefono', 'distrito']) if (!F[k].value) F[k].value = y[k] || ''; } catch {} pintaPedido(); $('pe').showModal(); $('pe').scrollTop = 0; };
$('fpe').onsubmit = e => {
  e.preventDefault(); const { P, total } = cuenta(); if (!P.length) return; const d = {}; for (const k of ['nombre', 'telefono', 'distrito', 'nota']) d[k] = F[k].value.trim();
  if (!d.nombre) { F.nombre.value = ''; return F.nombre.reportValidity(); }
  const o = { a: 'pide', id: crypto.randomUUID(), ...d, items: P.map(i => ({ id: i.id, n: pedido.get(i.id) })) }, cod = o.id.slice(0, 5).toUpperCase();
  const url = chat([`Hola, quiero hacer el pedido ${cod}:`, ...P.map(i => `• ${pedido.get(i.id)} x ${[i.marca, i.prenda, i.color, i.talla && 'talla ' + i.talla].filter(Boolean).join(', ')}: ${valor(i.precio * pedido.get(i.id))}`), 'Total: ' + valor(total), '', 'Nombre: ' + d.nombre, 'Celular: ' + d.telefono, 'Distrito: ' + d.distrito, d.nota && 'Nota: ' + d.nota].filter((x, n) => x || n === P.length + 2).join('\n'));
  // Todo en el mismo toque: así el celular deja abrir WhatsApp
  ponPend([...porEnviar(), o]); envia(o); window.open(url, '_blank', 'noopener');
  try { localStorage.setItem(YO, JSON.stringify({ nombre: d.nombre, telefono: d.telefono, distrito: d.distrito })); } catch {}
  $('pe-c').textContent = cod; $('pe-w').href = url; $('fpe').hidden = true; $('pe-ok').hidden = false; F.nota.value = ''; pedido.clear(); recuerda(); pinta(); $('pe').scrollTop = 0;
};
$('pe-x').onclick = $('pe-y').onclick = () => $('pe').close(); $('pe').onclick = e => { if (e.target === $('pe')) $('pe').close(); };
const chat = m => `https://wa.me/${String(aj.whatsapp).replace(/\D/g, '').replace(/^9\d{8}$/, '51$&')}?text=${encodeURIComponent(m)}`;
const PREG = { agotado: '¿Cuándo vuelve a haber?', separado: '¿Todavía está separado?' };
const abre = i => {
  const nuevo = viendo !== i.id; viendo = i.id; const F = [i.foto, ...(i.fotos || [])];
  if (nuevo || $('dg').children.length !== F.length) { $('dg').replaceChildren(...F.map(f => { const m = new Image(); m.alt = nombre(i); m.style.backgroundImage = `url(${foto(f, true)})`; m.src = foto(f); return m; })); $('dg').scrollLeft = 0; }
  $('df').textContent = F.length > 1 ? `${F.length} fotos: desliza para verlas` : '';
  $('dn').textContent = nombre(i); $('dp').textContent = i.marca ? i.prenda : ''; $('dc').textContent = [Tipos.nombre(i.tipo), i.categoria].filter(Boolean).join(', '); $('dl').replaceChildren(...Tipos.lista(i).flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)])); $('dv').textContent = valor(i.precio); $('da').textContent = rebaja(i) ? valor(i.antes) : ''; $('dd').textContent = i.descripcion;
  boton($('db'), i); $('db').onclick = () => { alterna(i); boton($('db'), i); };
  // Directo al WhatsApp de la tienda, con el producto y su enlace ya escritos
  $('dw').hidden = !aj.whatsapp; $('dw').classList.toggle('solo', i.estado !== 'disponible');
  if (aj.whatsapp) $('dw').href = chat(`Hola, vi este producto en el catálogo. ${PREG[i.estado] || 'Quiero más información.'}\n${[i.marca, i.prenda, i.color, i.talla && 'talla ' + i.talla, valor(i.precio)].filter(Boolean).join(', ')}\n${location.href.split('#')[0]}#p-${i.id}`);
  $('ds').textContent = 'Compartir'; $('ds').onclick = async () => {
    const url = location.href.split('#')[0] + '#p-' + i.id;
    try { if (navigator.share) return await navigator.share({ title: `${nombre(i)} en Nana Import`, url }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); $('ds').textContent = 'Enlace copiado'; } catch { prompt('Copia el enlace', url); }
  };
  if (!$('de').open) $('de').showModal();
};
$('de').onclose = () => { viendo = null; }; $('dx').onclick = () => $('de').close(); $('de').onclick = e => { if (e.target === $('de')) $('de').close(); };
addEventListener('hashchange', () => { const i = items?.find(x => '#p-' + x.id === location.hash); if (i) { history.replaceState(null, '', location.pathname); abre(i); } });
$('q').oninput = $('marca').onchange = $('categoria').onchange = $('talla').onchange = $('orden').onchange = desdeCero; new IntersectionObserver(e => { if (e[0].isIntersecting && tope < hay) { tope += 60; pinta(); } }, { rootMargin: '900px' }).observe($('fin')); $('bf').onclick = () => $('fi').showModal(); $('fi').onclick = e => { if (e.target === $('fi')) $('fi').close(); }; $('fq').onclick = () => { limpia(); $('fi').close(); }; $('quita').onclick = () => { pedido.clear(); recuerda(); pinta(); };
const FILTROS = ['q', 'marca', 'talla', 'categoria', 'orden'], limpia = () => { for (const k of FILTROS) $(k).value = ''; desdeCero(); };
Atras.capa(() => !!cat || FILTROS.some(k => $(k).value), () => { if (cat) $('hist').firstElementChild.click(); limpia(); scrollTo(0, 0); });
try { const g = JSON.parse(localStorage.getItem(GUARDA)); if (g?.a) { antes = g.s; crudo = JSON.stringify(g.a); pone(g.a, g.b); } } catch {}
for (const o of porEnviar()) envia(o);
trae(); setInterval(() => { if (!document.hidden) trae(); }, 20000); addEventListener('visibilitychange', () => { if (!document.hidden) trae(); });
}
