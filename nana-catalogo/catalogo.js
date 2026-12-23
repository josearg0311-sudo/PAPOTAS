{
const SB = 'https://ipezqafjtlpvperazrex.supabase.co', K = 'sb_publishable_Fihjr1sqj6X8iYzrIQxAxw_SIlB7WWc'; // clave pública: solo deja leer lo que se ofrece
const $ = id => document.getElementById(id);
const foto = (id, chica) => `${SB}/storage/v1/object/public/nana/${id}${chica ? '-m' : ''}.jpg`;
const nombre = i => i.marca || i.prenda, valor = p => (aj.moneda || 'S/.') + (Number.isInteger(+p) ? +p : (+p).toFixed(2));
const datos = Tipos.corta;
let items = null, aj = {}, viendo = null, antes = '', cat = '', enlace = (location.hash.match(/^#p-([\w-]{36})$/) || [])[1];
let pedido = new Set(); try { pedido = new Set(JSON.parse(localStorage.getItem('nana-pedido') || '[]')); } catch {}
const recuerda = () => { try { localStorage.setItem('nana-pedido', JSON.stringify([...pedido])); } catch {} };
const cards = new Map();
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const img = (id, chica) => { const m = new Image(); m.crossOrigin = 'anonymous'; m.decoding = 'async'; m.alt = ''; m.src = foto(id, chica); return m; };
const lee = async q => { const r = await fetch(`${SB}/rest/v1/${q}`, { headers: { apikey: K } }); if (!r.ok) throw r.status; return r.json(); };
// Lo último que se vio queda en el celular: la próxima vez aparece al instante y solo se baja si algo cambió
const GUARDA = 'nana-visto-1';
const pone = (a, b) => {
  items = a; aj = b[0]?.datos || {};
  for (const p of pedido) if (!items.some(i => i.id === p && i.estado === 'disponible')) pedido.delete(p); recuerda();
  document.body.dataset.tema = aj.tema || 'nana'; $('con').textContent = aj.contacto || '';
  const ig = (aj.instagram || '').replace(/^.*instagram\.com\//, '').replace(/[^\w.]/g, ''); $('ig').hidden = !ig; $('ig').href = 'https://instagram.com/' + ig; $('ig').textContent = 'Instagram @' + ig;
  const L = (aj.pasos || '').split('\n').map(x => x.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
  $('pasos').hidden = !L.length; $('lp').replaceChildren(...L.map(x => el('li', '', x)));
  opciones('marca', 'Todas las marcas'); opciones('categoria', 'Todas las categorías'); opciones('talla', 'Todas las tallas'); categorias(); portada(); pinta();
  if (enlace) { const i = items.find(x => x.id === enlace); if (i) { enlace = null; history.replaceState(null, '', location.pathname); abre(i); } }
  else if (viendo) { const i = items.find(x => x.id === viendo); i ? abre(i) : $('de').close(); }
};
const parte = n => lee('nana_prendas?select=id,foto,fotos,marca,prenda,tipo,specs,categoria,color,talla,precio,antes,destacado,descripcion,estado,creado&order=creado.desc,id&limit=1000&offset=' + n);
const trae = async () => {
  try {
    // La primera vez se pide todo junto para no esperar dos viajes; esa lectura se confirma en la vuelta siguiente
    const primera = !items, uno = primera ? parte(0) : null; uno?.catch(() => {});
    const b = await lee('nana_ajustes?select=datos,version'), s = JSON.stringify(b); if (s === antes) return;
    const a = []; for (let n = 0; n < 5000; n += 1000) { const x = await (n || !uno ? parte(n) : uno); a.push(...x); if (x.length < 1000) break; }
    if (!primera) { antes = s; try { localStorage.setItem(GUARDA, JSON.stringify({ a, b, s })); } catch { try { localStorage.removeItem(GUARDA); } catch {} } }
    if (primera || JSON.stringify(a) !== JSON.stringify(items) || JSON.stringify(b[0]?.datos) !== JSON.stringify(aj)) pone(a, b);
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
const alterna = i => { pedido.has(i.id) ? pedido.delete(i.id) : pedido.add(i.id); recuerda(); pinta(); };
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
  const P = items.filter(i => pedido.has(i.id)); $('pie').hidden = !P.length || !aj.whatsapp;
  if (P.length) {
    const total = P.reduce((a, i) => a + +i.precio, 0); $('pide').lastElementChild.textContent = `Pedir ${P.length} por WhatsApp, ${valor(total)}`;
    $('pide').href = `https://wa.me/${String(aj.whatsapp).replace(/\D/g, '')}?text=` + encodeURIComponent('Hola, quiero pedir:\n' + P.map(i => '• ' + [i.marca, i.prenda, i.color, i.talla && 'talla ' + i.talla, valor(i.precio)].filter(Boolean).join(', ')).join('\n') + (P.length > 1 ? '\nTotal: ' + valor(total) : ''));
  }
};
const abre = i => {
  const nuevo = viendo !== i.id; viendo = i.id; const F = [i.foto, ...(i.fotos || [])];
  if (nuevo || $('dg').children.length !== F.length) { $('dg').replaceChildren(...F.map(f => { const m = new Image(); m.alt = nombre(i); m.style.backgroundImage = `url(${foto(f, true)})`; m.src = foto(f); return m; })); $('dg').scrollLeft = 0; }
  $('df').textContent = F.length > 1 ? `${F.length} fotos: desliza para verlas` : '';
  $('dn').textContent = nombre(i); $('dp').textContent = i.marca ? i.prenda : ''; $('dc').textContent = [Tipos.nombre(i.tipo), i.categoria].filter(Boolean).join(', '); $('dl').replaceChildren(...Tipos.lista(i).flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)])); $('dv').textContent = valor(i.precio); $('da').textContent = rebaja(i) ? valor(i.antes) : ''; $('dd').textContent = i.descripcion;
  boton($('db'), i); $('db').onclick = () => { alterna(i); boton($('db'), i); };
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
try { const g = JSON.parse(localStorage.getItem(GUARDA)); if (g?.a) { antes = g.s; pone(g.a, g.b); } } catch {}
trae(); setInterval(() => { if (!document.hidden) trae(); }, 20000); addEventListener('visibilitychange', () => { if (!document.hidden) trae(); });
}
