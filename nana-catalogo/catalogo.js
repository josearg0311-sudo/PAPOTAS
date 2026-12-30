{
const SB = 'https://ipezqafjtlpvperazrex.supabase.co', K = 'sb_publishable_Fihjr1sqj6X8iYzrIQxAxw_SIlB7WWc'; // clave pública: solo deja leer lo que se ofrece
const $ = id => document.getElementById(id);
const foto = (id, chica) => `${SB}/storage/v1/object/public/nana/${id}${chica ? '-m' : ''}.jpg`;
const nombre = i => i.marca || i.prenda, valor = p => (aj.moneda || 'S/.') + (Number.isInteger(+p) ? +p : (+p).toFixed(2));
const datos = Tipos.corta;
let items = null, crudo = '', aj = {}, viendo = null, antes = '', cat = '', enlace = (location.hash.match(/^#p-([\w-]{36})$/) || [])[1], irPago = (location.hash.match(/^#pago-([\w-]{36})$/) || [])[1];
// El pedido en curso: producto -> cuántas unidades
let pedido = new Map(); try { pedido = new Map(JSON.parse(localStorage.getItem('nana-pedido') || '[]').map(x => Array.isArray(x) ? x : [x, 1])); } catch {}
const recuerda = () => { try { localStorage.setItem('nana-pedido', JSON.stringify([...pedido])); } catch {} };
// Cada línea del pedido es un producto, o un producto con su talla y color
const llave = (i, v) => v ? [i.id, v.t, v.c].join('|') : i.id;
const linea = k => { const i = items.find(x => x.id === k.slice(0, 36) && x.estado === 'disponible'), V = i?.variantes || []; if (!i) return null; if (!V.length) return k === i.id ? { k, i, v: null, quedan: i.quedan } : null; const v = V.find(x => llave(i, x) === k), q = v && Tipos.libres(v); return q > 0 ? { k, i, v, quedan: q } : null; };
const enPedido = i => [...pedido.keys()].some(k => k.startsWith(i.id));
const varias = i => !!i.variantes?.length;
const cual = (i, v) => v ? [v.c, v.t && 'talla ' + v.t] : [i.color, i.talla && 'talla ' + i.talla];
const cards = new Map();
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const img = (id, chica) => { const m = new Image(); m.crossOrigin = 'anonymous'; m.decoding = 'async'; m.alt = ''; m.dataset.f = id; m.src = foto(id, chica);
  // La foto aparece ya cargada y acomodada, no a medio pintar
  if (!m.complete) { m.style.opacity = 0; m.onload = m.onerror = () => { m.style.opacity = ''; }; } return m; };
// La página ya pidió lo primero apenas empezó a abrir (window.leePronto); la clave va en la dirección para ahorrar un viaje
const lee = async q => { const u = `${SB}/rest/v1/${q}&apikey=${K}`, P = window.leePronto || {}, p = P[u]; delete P[u]; const r = p && await p.catch(() => null) || await fetch(u); if (!r.ok) throw r.status; return r.json(); };
// Lo último que se vio queda en el celular: la próxima vez aparece al instante y solo se baja si algo cambió
const GUARDA = 'nana-visto-1';
// Las promos con fecha se apagan solas al cambiar el día, aunque la página siga abierta
let promosHoy = {}, diaPromo = '', bajado = null; const otroDia = () => { if (!bajado || diaPromo === Promo.hoy()) return false; pone(...bajado); return true; };
const pone = (a, b) => {
  // Lo que ya está apartado para otros pedidos no se ofrece
  aj = b[0]?.datos || {}; bajado = [a, b]; diaPromo = Promo.hoy(); promosHoy = Promo.vivas(aj.promos); items = Tipos.completa(a).map(i => Promo.aplica(i, promosHoy)).map(i => ({ ...i, quedan: i.cantidad - i.apartado, estado: i.estado === 'disponible' && i.cantidad <= i.apartado ? 'separado' : i.estado }));
  for (const [k, n] of pedido) { const l = linea(k); if (!l) pedido.delete(k); else if (n > l.quedan) pedido.set(k, l.quedan); } recuerda();
  document.body.dataset.tema = aj.tema || 'nana'; $('con').textContent = aj.contacto || '';
  const ig = (aj.instagram || '').replace(/^.*instagram\.com\//, '').replace(/[^\w.]/g, ''); $('ig').hidden = !ig; $('ig').href = 'https://instagram.com/' + ig; $('ig').textContent = 'Instagram @' + ig;
  const L = (aj.pasos || '').split('\n').map(x => x.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
  if (!L.length && aj.whatsapp) L.push('Elige tus productos y agrégalos a tu pedido', 'Envía tu pedido por WhatsApp', 'Te confirmamos el stock y coordinamos la entrega'); $('pasos').hidden = !L.length; $('lp').replaceChildren(...L.map(x => el('li', '', x)));
  opciones('marca', 'Todas las marcas'); opciones('categoria', 'Todas las secciones'); menu(); opciones('talla', 'Todas las tallas'); categorias(); portada(); secciones(); pinta(); pintaVistos();
  pintaPend(); if (irPago) { const id = irPago; irPago = null; history.replaceState(null, '', location.pathname); abrePago(id); }
  if (enlace) { const i = items.find(x => x.id === enlace); if (i) { enlace = null; history.replaceState(null, '', location.pathname); abre(i); } }
  else if (viendo) { const i = items.find(x => x.id === viendo); i ? abre(i) : $('de').close(); }
};
const parte = n => lee('nana_prendas?select=id,foto,fotos,marca,prenda,tipo,specs,categoria,color,talla,precio,antes,destacado,descripcion,estado,creado,cantidad,apartado,variantes&order=creado.desc,id&limit=1000&offset=' + n);
const trae = async () => {
  try {
    // La primera vez se pide todo junto para no esperar dos viajes; esa lectura se confirma en la vuelta siguiente
    const primera = !items, uno = primera ? parte(0) : null; uno?.catch(() => {});
    const b = await lee('nana_ajustes?select=datos,version'), s = JSON.stringify(b); if (s === antes) return;
    const a = []; for (let n = 0; n < 5000; n += 1000) { const x = await (n || !uno ? parte(n) : uno); a.push(...x); if (x.length < 1000) break; }
    if (!primera) { antes = s; try { localStorage.setItem(GUARDA, JSON.stringify({ a, b, s })); } catch { try { localStorage.removeItem(GUARDA); } catch {} } }
    if (primera || JSON.stringify(a) !== crudo || JSON.stringify(b[0]?.datos) !== JSON.stringify(aj)) { crudo = JSON.stringify(a); pone(a, b); }
    enlace = null;
  } catch (e) { console.error(e); if (!items) { $('grid').replaceChildren(); $('vacio').hidden = false; $('vacio').textContent = 'No se pudo cargar el catálogo. Revisa tu conexión; lo intentaremos otra vez en un momento.'; } }
};
const lista = k => [...new Set(items.flatMap(i => k === 'talla' ? Tipos.opciones(i, 't') : i[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
const opciones = (k, todas) => { const s = $(k), v = s.value, L = lista(k); s.replaceChildren(new Option(todas, ''), ...L.map(x => new Option(x, x))); s.value = L.includes(v) ? v : ''; s.parentElement.hidden = L.length < 2; };
const OFERTA = '\u0000oferta', FAV = '\u0000fav', trazo = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, CORAZON = 'M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z';
// Cada categoría con su color y su dibujo
const CARA = { '': ['#fdeef1', 'M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z'], ropa: ['#ffd0da', 'M8.500 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5.500-3a3.500 3.500 0 0 1-7 0z'], calzado: ['#ffe0b0', 'M3 18V9.500l3.500.8L11 14l7 1.500c2 .5 3 1 3 2.500zM9.500 12.800l1.500-1.600M12.300 14.300l1.200-1.500'], tecnologia: ['#cfe2ff', 'M7 3h10v18H7zM10.800 18h2.400'], artefactos: ['#ccefdc', 'M6 5h10v7a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4zM16 7h3.500v5H16M5 20h12'], accesorios: ['#e5d8ff', 'M5 9h14l1 11H4zM8.500 9V7a3.500 3.500 0 0 1 7 0v2'], belleza: ['#ffcdeb', 'M7 11h10v10H7zM10 11V7.500h4V11M12 7.500V4h4'], hogar: ['#fff0ab', 'M4 11 12 4l8 7v9H4zM10 20v-6h4v6'], otros: ['#ebe6e8', 'm4 8 8-4 8 4v8.500l-8 4-8-4zM4 8l8 4 8-4M12 12v8.500'], [OFERTA]: ['#ffc2b0', 'M3 12V4h8l10 10-8 8zM7.500 8.500h.01'], [FAV]: ['#ffb3c4', CORAZON] };
// Favoritos y lo último visto: se guardan solo en el celular de la clienta
const memoria = k => { try { const L = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(L) ? L : []; } catch { return []; } }, anota = (k, L) => { try { localStorage.setItem(k, JSON.stringify(L)); } catch {} };
let favs = new Set(memoria('nana-favs')), vistos = memoria('nana-vistos');
const gusta = i => { favs.has(i.id) ? favs.delete(i.id) : favs.add(i.id); anota('nana-favs', [...favs]); categorias(); pinta(); };
const corazon = (b, i) => { const si = favs.has(i.id); b.classList.toggle('on', si); b.setAttribute('aria-pressed', si); b.setAttribute('aria-label', 'Guardar en favoritos ' + nombre(i)); };
const deCat = v => i => v === OFERTA ? rebaja(i) : v === FAV ? favs.has(i.id) : !v || i.tipo === v;
const categorias = () => {
  const L = [['', 'Todo'], [FAV, 'Favoritos'], [OFERTA, 'Ofertas'], ...Object.keys(Tipos.T).map(k => [k, Tipos.nombre(k)])].map(l => [...l, items.filter(deCat(l[0])).length]).filter(l => l[2]);
  if (!L.some(l => l[0] === cat)) { cat = ''; $('tt').textContent = 'Todo'; } $('hist').hidden = L.length < 2; const x0 = $('hist').scrollLeft;
  $('hist').replaceChildren(...L.map(([v, t, n]) => { const b = el('button'); b.style.setProperty('--c', CARA[v][0]); b.innerHTML = trazo(CARA[v][1]); b.append(el('span', '', t), el('small', '', n)); b.setAttribute('aria-pressed', v === cat); b.onclick = () => { cat = v; if ($('orden').value.startsWith('g:')) $('orden').value = ''; for (const x of $('hist').children) x.setAttribute('aria-pressed', x === b); desdeCero(); }; return b; })); $('hist').scrollLeft = x0;
};
const rebaja = i => i.antes > i.precio;
// Menú de la lista: ordenar, o ver solo una parte. Los grupos salen de lo que se escribe al administrar; lo que no tiene productos no aparece
const SOLO = { oferta: ['Con descuento', rebaja], portada: ['Destacados', i => i.destacado], pocas: ['Últimas unidades', i => i.estado === 'disponible' && i.quedan > 0 && i.quedan <= 2] };
const soloDe = v => v.startsWith('g:') ? i => i.categoria === v.slice(2) : v.startsWith('v:') ? SOLO[v.slice(2)][1] : () => true;
const menu = () => {
  const s = $('orden'), v = s.value, g = (t, L) => { const o = el('optgroup'); o.label = t; o.append(...L.map(([k, n]) => new Option(n, k))); return o; };
  const S = Object.entries(SOLO).filter(([, x]) => items.some(x[1])).map(([k, x]) => ['v:' + k, x[0]]), C = lista('categoria').map(x => ['g:' + x, x]);
  s.replaceChildren(g('Ordenar por', [['', 'Lo más nuevo'], ['1', 'Menor precio'], ['-1', 'Mayor precio'], ['az', 'Nombre (A-Z)']]), ...(S.length ? [g('Ver solo', S)] : []), ...(C.length ? [g('Secciones', C)] : []));
  s.value = [...s.options].some(o => o.value === v) ? v : '';
};
// Un botón con foto y precio. Si ya estaba, se usa el mismo: volver a crear la foto produce un parpadeo
const ficha = (caja, i, clase) => {
  let b = [...caja.children].find(x => x.dataset.k === i.id + i.foto); if (!b) { const m = img(i.foto, true); b = el('button'); b.dataset.k = i.id + i.foto; b.append(m, el('span', clase)); }
  b.setAttribute('aria-label', `Ver ${nombre(i)}, ${valor(i.precio)}`); b.lastElementChild.textContent = valor(i.precio); b.onclick = () => abre(i); return b;
};
const cambia = (caja, L) => { for (const x of [...caja.children]) if (!L.includes(x)) x.remove(); L.forEach((x, n) => { if (caja.children[n] !== x) caja.insertBefore(x, caja.children[n] || null); }); };
// La portada: tres fotos en abanico, primero las que Nana destacó
const portada = () => {
  const D = items.filter(x => x.estado === 'disponible'), L = [...D.filter(x => x.destacado), ...D.filter(x => !x.destacado)].slice(0, 3), P = L.length > 2 ? [['0%', '-2deg', 3], ['-62%', '-11deg', 1], ['62%', '9deg', 2]] : L.length > 1 ? [['-32%', '-7deg', 2], ['32%', '7deg', 1]] : [['0%', '-3deg', 1]];
  cambia($('carr'), L.map((i, n) => { const b = ficha($('carr'), i, 't'); if (!n) b.querySelector('img').fetchPriority = 'high'; b.style.cssText = `--x:${P[n][0]};--g:${P[n][1]};z-index:${P[n][2]}`; return b; }));
  const gr = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,40}$/.test(aj.grupo || '') ? aj.grupo : ''; for (const a of document.querySelectorAll('[data-grupo]')) { a.hidden = !gr; if (gr) a.href = gr; }
  // Un enlace de WhatsApp solo lleva texto: el QR sale como vista previa de /grupo y /catalogo, que por eso van primero (los arma _worker.js)
  for (const a of document.querySelectorAll('[data-cons]')) { const G = a.dataset.cons === 'grupo'; a.hidden = !aj.whatsapp || G && !gr; if (!a.hidden) a.href = chat(`${SALUDO}\n${G ? 'Quiero consultar por el grupo de WhatsApp.' : 'Quiero consultar por el catálogo.'}\n\nCódigo QR: ${location.origin}/${a.dataset.cons}\n${G ? 'Grupo' : 'Catálogo'}: ${G ? gr : location.origin}`); }
  for (const a of document.querySelectorAll('[data-chat]')) { a.hidden = !aj.whatsapp; if (aj.whatsapp) a.href = chat(`¡Hola, Nana Import!\nVi el catálogo y quiero hacer una consulta.\n\nCatálogo: ${location.origin}${gr ? `\nGrupo de WhatsApp: ${gr}` : ''}`); }
};
const tira = (caja, L) => cambia(caja, L.map(i => ficha(caja, i, '')));
// Una fila por cada sección que creó el equipo, en el orden que eligió
const promoDe = s => s && promosHoy[s] || null;
const PUESTO = s => { const k = (aj.secciones || []).indexOf(s); return k < 0 ? 99 : k; };
const verSeccion = s => { $('orden').value = 'g:' + s; desdeCero(); document.querySelector('.tit').scrollIntoView({ behavior: 'smooth' }); };
const secciones = () => {
  const G = lista('categoria').map(s => [s, items.filter(i => i.categoria === s && i.estado !== 'agotado')]).filter(g => g[1].length).sort((a, b) => PUESTO(a[0]) - PUESTO(b[0])), ya = new Map([...$('secs').children].map(x => [x.dataset.s, x]));
  cambia($('secs'), G.map(([s, L]) => {
    let x = ya.get(s); if (!x) { x = el('section'); x.dataset.s = s; const c = el('div', 'cs'), b = el('button'); b.onclick = () => verSeccion(s); const h = el('div'); h.append(el('h2', '', s), el('p', 'pro'), el('p', 'fin')); c.append(h, b); x.append(c, el('div', 'tira')); }
    x.querySelector('.pro').textContent = Promo.largo(promoDe(s), aj.moneda); x.querySelector('.fin').textContent = Promo.queda(promoDe(s)); const b = x.querySelector('.cs button'); b.textContent = `Ver todo (${L.length})`; b.setAttribute('aria-label', `Ver todo en ${s}`);
    const t = x.lastElementChild; cambia(t, L.slice(0, 12).map(i => { const f = ficha(t, i, ''); let n = f.querySelector('small'); if (!n) { n = el('small'); f.firstElementChild.after(n); f.firstElementChild.loading = 'lazy'; } n.textContent = nombre(i); return f; })); return x;
  }));
};
const pintaVistos = () => { const L = vistos.map(id => items.find(i => i.id === id)).filter(Boolean); $('vistos').hidden = L.length < 2; tira($('vl'), L); };
$('hn').onclick = () => document.querySelector('.tit').scrollIntoView({ behavior: 'smooth' });
const MAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', SI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const redondo = (b, i) => { const si = enPedido(i); b.hidden = !aj.whatsapp || i.estado !== 'disponible'; b.innerHTML = si ? SI : MAS; b.classList.toggle('on', si); b.setAttribute('aria-label', (varias(i) ? 'Elegir talla o color de ' : si ? 'Quitar del pedido ' : 'Agregar al pedido ') + nombre(i)); };
const boton = (b, i) => { const v = varias(i) && elegida(i), si = varias(i) ? !!v && pedido.has(llave(i, v)) : pedido.has(i.id), sep = i.estado !== 'disponible'; b.hidden = !aj.whatsapp; b.disabled = sep; b.textContent = i.estado === 'agotado' ? 'Agotado' : sep ? 'Separado' : si ? 'En tu pedido' : 'Agregar al pedido'; b.classList.toggle('on', si); };
const alterna = (i, v) => { const k = llave(i, v); pedido.has(k) ? pedido.delete(k) : pedido.set(k, 1); recuerda(); pinta(); };
// Elegir talla y color
let elige = { t: '', c: '' };
const valores = (i, k) => [...new Set(i.variantes.map(v => v[k]).filter(Boolean))], hayDe = (i, t, c) => i.variantes.some(v => (!t || v.t === t) && (!c || v.c === c) && Tipos.libres(v) > 0);
const faltaElegir = i => [['t', 'una talla'], ['c', 'un color']].filter(([k]) => valores(i, k).length && !elige[k]).map(x => x[1]);
const elegida = i => faltaElegir(i).length ? null : i.variantes.find(v => v.t === elige.t && v.c === elige.c) || null;
const pintaElige = i => {
  const D = $('dt'); D.hidden = !varias(i); if (D.hidden) return D.replaceChildren(); const foco = document.activeElement?.closest?.('#dt') && document.activeElement.dataset.v;
  D.replaceChildren(...[['c', 'Color'], ['t', 'Talla']].filter(([k]) => valores(i, k).length).map(([k, n]) => {
    const g = el('div'), o = el('div', 'op'), otro = k === 't' ? 'c' : 't'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', n);
    o.append(...valores(i, k).map(x => {
      const b = el('button', '', x), hay = k === 't' ? hayDe(i, x) : hayDe(i, '', x), junto = k === 't' ? hayDe(i, x, elige.c) : hayDe(i, elige.t, x); b.type = 'button'; b.dataset.v = k + x; b.disabled = !hay || i.estado !== 'disponible'; b.setAttribute('aria-pressed', elige[k] === x); if (!junto) { b.classList.add('no'); b.setAttribute('aria-label', x + (hay ? `, no queda con ${elige[otro]}` : ', agotado')); }
      b.onclick = () => { elige[k] = elige[k] === x ? '' : x; if (elige[k] && !hayDe(i, elige.t, elige.c)) elige[otro] = ''; abre(i); }; return b;
    })); g.append(el('b', '', elige[k] ? `${n}: ${elige[k]}` : n), o); return g;
  }), Object.assign(el('p', 'fal'), { id: 'dtf' })); $('dtf').setAttribute('role', 'alert'); if (foco) [...D.querySelectorAll('button')].find(b => b.dataset.v === foco)?.focus();
};
// «Nuevo» solo dice algo si no lo es casi todo
const reciente = i => Date.now() - i.creado < 5 * 864e5, esNuevo = i => reciente(i) && items.filter(reciente).length * 2 <= items.length;
// Se pintan de 60 en 60 mientras se baja
let tope = 60, hay = 0; const desdeCero = () => { tope = 60; pinta(); };
const pinta = () => {
  if (!items) return; if (!$('fi').open) Atras.sync();
  const q = $('q').value.toLowerCase().split(/\s+/).filter(Boolean), m = $('marca').value, t = $('talla').value, or = $('orden').value, o = +or || 0, solo = /^[gv]:/.test(or);
  const nf = ['marca', 'talla', 'categoria', 'tramo'].filter(k => $(k).value).length, [de, a] = ($('tramo').value || '0-1e9').split('-').map(Number); $('nf').hidden = !nf; $('nf').textContent = nf; $('nuevo').hidden = !!(q.length || cat || nf || solo); $('vistos').classList.toggle('no', !!(q.length || cat || nf || solo)); $('secs').hidden = !!(q.length || cat || nf || solo); $('tt').textContent = or.startsWith('g:') ? or.slice(2) : cat ? $('hist').querySelector('[aria-pressed=true] span')?.textContent || 'Todo' : 'Todo';
  for (const x of [...$('grid').children]) if (x.className === 'esq') x.remove();
  let L = items.filter(i => (!m || i.marca === m) && (!t || Tipos.opciones(i, 't').includes(t)) && deCat(cat)(i) && soloDe(or)(i) && i.precio >= de && i.precio <= a && (!$('categoria').value || i.categoria === $('categoria').value) && q.every(p => `${i.marca} ${i.prenda} ${i.categoria} ${Tipos.nombre(i.tipo)} ${Tipos.lista(i).flat().join(' ')}`.toLowerCase().includes(p)));
  L = [...L].sort((a, b) => (a.estado === 'agotado') - (b.estado === 'agotado') || (or === 'v:oferta' ? a.precio / a.antes - b.precio / b.antes : or === 'az' ? nombre(a).localeCompare(nombre(b), 'es') : o * (a.precio - b.precio))); // lo agotado va al final
  hay = L.length; L = L.slice(0, tope); const usados = new Set(L.map(i => i.id)); for (const [id, c] of cards) if (!usados.has(id)) { c.e.remove(); if (!items.some(i => i.id === id)) cards.delete(id); }
  L.forEach((i, n) => {
    const s = JSON.stringify([i, aj.moneda, esNuevo(i), promoDe(i.categoria)]); let c = cards.get(i.id);
    if (!c || c.s !== s) {
      const e = el('article'), f = el('div', 'f'), mia = c?.foto === i.foto, fb = mia ? c.fb : el('button'), b = el('button', 'mas'), h = el('button', 'cor');
      if (!mia) { const im = img(i.foto, true); if (n > 3) im.loading = 'lazy'; fb.append(im); } fb.setAttribute('aria-label', 'Ver ' + nombre(i)); fb.onclick = () => abre(i);
      h.innerHTML = trazo(CORAZON); h.onclick = () => gusta(i); f.append(fb, b, h);
      e.classList.toggle('ago', i.estado === 'agotado'); const marca = i.estado === 'agotado' ? 'Agotado' : i.estado === 'separado' ? 'Separado' : promoDe(i.categoria) && !Promo.suelto(promoDe(i.categoria)) ? Promo.corto(promoDe(i.categoria), aj.moneda) : rebaja(i) ? `${Math.round((1 - i.precio / i.antes) * 100)}% menos` : esNuevo(i) ? 'Nuevo' : ''; if (marca) f.append(el('span', 'e', marca));
      b.onclick = () => varias(i) ? abre(i) : alterna(i); e.append(f, el('h3', '', nombre(i))); if (i.marca && i.prenda) e.append(el('p', 'm', i.prenda));
      const d = el('p'); d.append(el('span', 'v', valor(i.precio))); if (rebaja(i)) d.append(el('s', '', valor(i.antes))); e.append(el('p', 'm', datos(i)), d);
      if (c?.e.isConnected) c.e.replaceWith(e); c = { e, b, h, s, fb, foto: i.foto }; cards.set(i.id, c);
    }
    corazon(c.h, i); redondo(c.b, i); if ($('grid').children[n] !== c.e) $('grid').insertBefore(c.e, $('grid').children[n] || null);
  });
  $('fv').textContent = hay ? `Ver ${hay} ${hay === 1 ? 'producto' : 'productos'}` : 'No hay productos así'; $('cuantos').textContent = hay ? `${hay} ${hay === 1 ? 'producto' : 'productos'}` : '';
  $('vacio').hidden = L.length > 0; $('vacio').textContent = items.length ? 'No encontramos productos con esa búsqueda.' : 'Pronto habrá novedades. Vuelve en unos días.';
  const { P, n, total } = cuenta(); $('pie').hidden = !P.length || !aj.whatsapp;
  if (P.length) $('pide').lastElementChild.textContent = `Ver mi pedido (${n}), ${valor(total)}`;
  if ($('pe').open) pintaPedido();
};
// ---------- mi pedido ----------
const MENOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>', F = $('fpe').elements, YO = 'nana-clienta', PEND = 'nana-porenviar';
const cuenta = () => { const P = [...pedido.keys()].map(linea).filter(Boolean); return { P, n: P.reduce((a, l) => a + pedido.get(l.k), 0), ...conPromos(P) }; };
// Las promos se cuentan por sección, juntando todo lo que lleva de ella
const nomPromo = x => { const c = Promo.corto(x.p, aj.moneda); return x.s.toLowerCase() === c.toLowerCase() ? `Promo ${c}` : `Promo ${x.s}, ${c}`; };
const conPromos = P => {
  const G = new Map(); for (const l of P) if (promoDe(l.i.categoria)) { const L = G.get(l.i.categoria) || []; for (let k = pedido.get(l.k); k--;) L.push(l.i.precio); G.set(l.i.categoria, L); }
  const promos = [...G].map(([s, L]) => ({ s, p: promoDe(s), ...Promo.cuenta(promoDe(s), L) })), menos = promos.reduce((a, x) => a + x.menos, 0);
  return { promos, total: Math.round((P.reduce((a, l) => a + l.i.precio * pedido.get(l.k), 0) - menos) * 100) / 100 };
};
const pintaPedido = () => {
  const { P, total, promos } = cuenta(); if (!P.length && !$('fpe').hidden) return $('pe').close();
  const ya = new Map([...$('pe-l').children].map(li => [li.dataset.k, li.querySelector('img')])); $('pe-l').replaceChildren(...P.map(({ k: clave, i, v, quedan }) => {
    const n = pedido.get(clave), li = el('li'), t = el('div'), c = el('span', 'can'), m = el('button'), s = el('button'), k = (b, h, d, l) => { b.type = 'button'; b.innerHTML = h; b.setAttribute('aria-label', [l, nombre(i), ...(v ? cual(i, v) : [])].filter(Boolean).join(' ')); b.onclick = () => { const x = pedido.get(clave) + d; x > 0 ? pedido.set(clave, x) : pedido.delete(clave); recuerda(); pinta(); }; };
    k(m, MENOS, -1, 'Quitar uno de'); k(s, MAS, 1, 'Agregar uno de'); s.disabled = n >= quedan;
    t.append(el('b', '', nombre(i)), el('p', 'm', [i.marca && i.prenda, ...(v ? cual(i, v) : [datos(i)])].filter(Boolean).join(', ').replace(/(talla) /i, '$1\u00a0')), el('p', 'v', valor(i.precio * n))); if (n >= quedan) t.append(el('p', 'm', quedan === 1 ? 'Queda 1' : `Quedan ${quedan}`));
    c.append(m, el('b', '', n), s); li.dataset.k = clave; li.append(ya.get(clave)?.dataset.f === i.foto ? ya.get(clave) : img(i.foto, true), t, c); return li;
  })); $('pe-t').textContent = valor(total);
  $('pe-pr').replaceChildren(...promos.flatMap(x => [x.menos > 0 && [nomPromo(x), '-' + valor(x.menos)], x.falta > 0 && [`Agrega ${x.falta} más de ${x.s}: ${Promo.largo(x.p, aj.moneda).toLowerCase()}`]]).filter(Boolean).map(([a, b]) => { const p = el('p', b ? 'des' : 'm'); p.append(el('span', '', a)); if (b) p.append(el('b', '', b)); return p; }));
};
// El pedido queda guardado en la app de administrar; si no hay señal se intenta otra vez al volver a abrir el catálogo
const porEnviar = () => { try { return JSON.parse(localStorage.getItem(PEND) || '[]'); } catch { return []; } }, ponPend = L => { try { localStorage.setItem(PEND, JSON.stringify(L.slice(-10))); } catch {} };
const envia = async o => {
  try { const r = await fetch(SB + '/functions/v1/nana', { method: 'POST', keepalive: true, body: JSON.stringify(o) }); if (r.ok || r.status === 409 || r.status === 400) ponPend(porEnviar().filter(x => x.id !== o.id)); } catch {}
};
$('pide').onclick = () => { $('fpe').hidden = false; $('pe-ok').hidden = true; try { const y = JSON.parse(localStorage.getItem(YO) || '{}'); for (const k of ['nombre', 'telefono', 'distrito']) if (!F[k].value) F[k].value = y[k] || ''; } catch {} abreModo(''); pintaPedido(); $('pe').showModal(); $('pe').scrollTop = 0; };
// Tres formas de cerrar: pagar de una vez, pedir que lo separen o solo pedir. Va al inicio de la nota y así lo lee la app de administrar
const medios = () => Array.isArray(aj.pagos) ? aj.pagos : [];
const plazo = () => { const h = aj.plazo ?? 24; return !h ? '' : h > 24 && h % 24 === 0 ? h / 24 + ' días' : h === 1 ? '1 hora' : h + ' horas'; };
const pintaModo = () => { const m = F.modo.value, L = medios(); $('pe-gu').textContent = plazo() ? `Te lo guardamos ${plazo()} para que pagues` : 'Pides que te lo guarden y coordinas el adelanto'; $('pe-ya').hidden = !L.length; $('pe-ya').querySelector('small').textContent = `Con ${[...new Set(L.map(p => p.t))].join(', ')}. Envías tu captura y queda separado`; $('pe-me').hidden = m !== 'paga' || L.length < 2; $('pe-en').textContent = m === 'paga' ? 'Ir a pagar' : m === 'separa' ? 'Pedir que lo separen' : 'Enviar pedido por WhatsApp'; };
const abreModo = m => { F.modo.value = m === 'paga' && !medios().length ? '' : m; F.medio.replaceChildren(...medios().map((p, n) => new Option(p.t, n))); $('pe-av').hidden = true; pintaModo(); };
$('pe-como').onchange = pintaModo;
// Los mensajes usan las negritas de WhatsApp; lo que escribe la gente va sin esos signos para no romperlas
const limpio = s => String(s ?? '').replace(/[*_~`]/g, ''), SALUDO = '¡Hola, Nana Import!', negra = s => `*${limpio(s).trim()}*`;
const enMensaje = (i, v, n) => [negra((n ? n + ' x ' : '') + [i.marca, i.prenda].filter(Boolean).join(' ')), limpio(cual(i, v).filter(Boolean).join(', ').replace(/^t/, 'T')), n > 1 ? `${valor(i.precio)} cada uno, ${valor(i.precio * n)}` : valor(i.precio)].filter(Boolean).join('\n');
const mensaje = ({ cod, P, promos, total, d, pago, modo, sub }) => [
  SALUDO, pago ? `Ya pagué mi pedido por ${negra(pago.t)}.` : modo === 'separa' ? 'Quiero separar estos productos.' : 'Quiero hacer este pedido.', '',
  negra('PEDIDO ' + cod), '', P.map(l => enMensaje(l.i, l.v, pedido.get(l.k))).join('\n\n'), '', ...promos.filter(x => x.menos > 0).map(x => `${limpio(nomPromo(x))}: -${valor(x.menos)}`), negra((pago ? 'TOTAL PAGADO: ' : 'TOTAL: ') + valor(total)), '',
  negra('MIS DATOS'), `Nombre: ${limpio(d.nombre)}`, `Celular: ${d.telefono}`, `Distrito: ${limpio(d.distrito)}`, ...(d.nota ? [`Nota: ${limpio(d.nota)}`] : []), '',
  sub ? 'Ya les mandé la captura del pago por la página.' : pago ? 'Te envío la captura del pago.' : modo === 'separa' ? '¿Hay stock? ¿Con cuánto de adelanto lo separo?' : '¿Me confirmas el stock y la entrega?', ...(P.length === 1 && !pago ? ['', enlaceDe(P[0].i.id)] : [])].join('\n');
$('fpe').onsubmit = async e => {
  e.preventDefault(); let { P, total, promos } = cuenta(); if (!P.length) return; const modo = F.modo.value, antesT = total + '|' + cuenta().n; const d = {}; for (const k of ['nombre', 'telefono', 'distrito', 'nota']) d[k] = F[k].value.trim();
  if (otroDia()) { pintaPedido(); $('pe-av').textContent = 'Una promo terminó o cambió. Revisa tu total y vuelve a tocar el botón.'; $('pe-av').hidden = false; return; }
  if (!d.nombre) { F.nombre.value = ''; return F.nombre.reportValidity(); }
  const pago = modo === 'paga' ? medios()[+F.medio.value || 0] : null;
  // Antes de pagar se mira otra vez el precio y el stock, para que nadie pague algo que se acaba de ir
  if (pago) { $('pe-en').disabled = true; await trae(); $('pe-en').disabled = false; if (!$('pe').open) return; ({ P, total, promos } = cuenta()); if (!P.length) return; if (total + '|' + cuenta().n !== antesT) { pintaPedido(); $('pe-av').textContent = 'Cambió el stock o el precio de un producto. Revisa tu pedido y vuelve a tocar el botón.'; $('pe-av').hidden = false; return; } }
  const ficha = pago ? `Paga ahora por ${pago.t.replace(/\./g, '')}` : modo === 'separa' ? 'Quiere separarlo' : '';
  const o = { a: 'pide', id: crypto.randomUUID(), ...d, nota: [ficha, d.nota].filter(Boolean).join('. '), items: P.map(l => ({ id: l.i.id, n: pedido.get(l.k), t: l.v ? l.v.t : l.i.talla, c: l.v ? l.v.c : l.i.color })) }, cod = o.id.slice(0, 5).toUpperCase();
  const url = chat(mensaje({ cod, P, promos, total, d, pago, modo }));
  acto = { id: o.id, cod, o, wa: chat(mensaje({ cod, P, promos, total, d, pago, modo, sub: true })) }; ponPorPagar({ id: o.id, cod, f: Date.now() });
  // Todo en el mismo toque: así el celular deja abrir WhatsApp
  ponPend([...porEnviar(), o]); envia(o); if (pago); else if (numeros().length > 1) aQuien(url); else window.open(url, '_blank', 'noopener');
  try { localStorage.setItem(YO, JSON.stringify({ nombre: d.nombre, telefono: d.telefono, distrito: d.distrito })); } catch {}
  $('pe-ok').classList.toggle('paga', !!pago); $('pe-m').textContent = pago ? 'Paga con estos datos y envía tu captura: tu pedido se separa al instante.' : 'Falta un paso: envía el mensaje que se abrió en WhatsApp. Si no se abrió, toca aquí.'; $('pe-w').textContent = pago ? 'Enviarla por WhatsApp' : 'Abrir WhatsApp'; $('pe-ca').hidden = !pago; $('pe-cm').textContent = '';
  pagar(total, pago); $('pe-w').hidden = false; $('pe-c').textContent = cod; $('pe-w').href = url; $('fpe').hidden = true; $('pe-ok').hidden = false; F.nota.value = ''; pedido.clear(); recuerda(); pinta(); $('pe').scrollTop = 0;
};
$('pe-x').onclick = $('pe-y').onclick = () => $('pe').close(); $('pe').onclick = e => { if (e.target === $('pe')) $('pe').close(); };
// WhatsApp en computadora cambia los emojis de un enlace por «�»: en estos mensajes no van, tampoco los que escriba la gente
const sinEmoji = m => m.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]+ ?/gu, '').replace(/ +$/gm, '').trim();
const chat = m => `https://wa.me/${String(aj.whatsapp).replace(/\D/g, '').replace(/^9\d{8}$/, '51$&')}?text=${encodeURIComponent(sinEmoji(m))}`;
// Con varios números, la clienta elige a quién escribir; el mensaje va igual a cualquiera
const numeros = () => Array.isArray(aj.whatsapps) ? aj.whatsapps : [];
const aQuien = url => {
  const m = url.slice(url.indexOf('?'));
  $('qwl').replaceChildren(...numeros().map((x, n) => { const a = el('a', n ? 'b' : 'b p'), t = el('span'); a.href = 'https://wa.me/' + x.n + m; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.300-4A8 8 0 1 1 8.300 18.900z"/><path d="M9.300 8.500c-.6 3.200 2.800 6.800 6.200 6.200l.5-1.700-2-1-1 .9a4.500 4.500 0 0 1-1.900-1.900l.9-1-1-2z"/></svg>'; t.append(el('b', '', x.q || (n ? 'Otro número' : 'Nana Import')), el('small', '', x.n.replace(/^51(9\d\d)(\d{3})(\d{3})$/, '$1 $2 $3'))); a.append(t); a.onclick = () => setTimeout(() => $('qw').close(), 300); return a; })); $('qw').showModal();
};
document.addEventListener('click', e => { const a = e.target.closest('a[href^="https://wa.me/"]'); if (a && !a.closest('#qw') && numeros().length > 1) { e.preventDefault(); aQuien(a.href); } });
$('qwx').onclick = () => $('qw').close(); $('qw').addEventListener('click', e => { if (e.target === $('qw')) $('qw').close(); });
// En la web propia, /p/… hace que el mensaje salga con la foto y el precio
const enlaceDe = id => location.href.split(/[#?]/)[0] + (/\.pages\.dev$/.test(location.hostname) ? 'p/' : '#p-') + id;
// Cuenta una vista por producto, celular y día. No se manda quién es, y no cuenta al equipo.
const mira = id => { const h = new Date().toDateString(); let m = {}; try { m = JSON.parse(localStorage.getItem('nana-miradas') || '{}'); if (localStorage.getItem('nana-sesion')) return; } catch {} if (m.h !== h) m = { h, l: [] }; if (m.l.includes(id)) return; m.l.push(id); try { localStorage.setItem('nana-miradas', JSON.stringify(m)); } catch {} fetch(`${SB}/rest/v1/rpc/nana_mira?apikey=${K}`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: id, keepalive: true }).catch(() => {}); };
const pagar = (total, uno, ya) => {
  const L = uno ? [uno] : medios(); $('pe-p').hidden = !L.length; if (!L.length) return; $('pe-pt').textContent = uno || ya ? `Total: ${valor(total)}` : `Total: ${valor(total)}. Espera a que te confirmemos el stock antes de pagar.`;
  $('pe-pl').replaceChildren(...L.map(p => { const li = el('li'), d = el('div'), b = el('button', '', 'Copiar'); b.type = 'button'; b.setAttribute('aria-label', 'Copiar ' + p.t); b.onclick = async () => { try { await navigator.clipboard.writeText(p.n.replace(/[ -]/g, '')); b.textContent = 'Copiado'; setTimeout(() => b.textContent = 'Copiar', 2000); } catch { prompt('Copia el número', p.n); } }; d.append(el('b', '', p.t), el('span', '', p.n), el('small', '', p.q || '')); li.append(d, b); return li; }));
};
// ---------- la captura del pago ----------
// Quien pide desde este celular puede volver a su pedido para pagar o subir la captura; también se abre con #pago-…
const PORPAGAR = 'nana-porpagar'; let acto = null;
const porPagar = () => { try { const x = JSON.parse(localStorage.getItem(PORPAGAR)); return x && Date.now() - x.f < 4 * 864e5 ? x : null; } catch { return null; } };
const pintaPend = () => { const x = porPagar(); $('pp').hidden = !x; if (x) $('pp').textContent = `Mi pedido ${x.cod}: ver o enviar captura`; };
const ponPorPagar = x => { try { x ? localStorage.setItem(PORPAGAR, JSON.stringify(x)) : localStorage.removeItem(PORPAGAR); } catch {} pintaPend(); };
const captura = async q => { const x = await fetch(`${SB}/rest/v1/rpc/nana_captura?apikey=${K}`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(q) }); if (!x.ok) throw x.status; return x.json(); };
const cuandoVence = v => new Date(v).toLocaleString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).replace(/\.?$/, '.');
const comoVa = s => {
  let t, paga = false, sube = false; const lleg = s.cobro === 'captura', conf = s.estado === 'confirmado';
  if (s.e) t = s.e === 'no existe' ? 'Todavía no encontramos ese pedido. Si acabas de hacerlo, intenta en un momento.' : 'Este pedido ya se cerró. Escríbenos por WhatsApp.';
  else if (s.estado === 'entregado') t = 'Este pedido ya se entregó. ¡Gracias por tu compra!';
  else if (s.estado === 'cancelado' && !s.vencido) t = 'Este pedido se canceló. Escríbenos por WhatsApp si tienes dudas.';
  else if (s.cobro === 'ok') t = 'Recibimos tu pago. Tu pedido está separado y te escribiremos para coordinar la entrega.';
  else if (s.cobro === 'parte') { sube = paga = true; t = `Recibimos ${valor(s.pagado)} y tu pedido está separado. Te falta pagar ${valor(Math.round((s.total - s.pagado) * 100) / 100)}.`; }
  else if (lleg) t = conf ? 'Recibimos tu captura. Tu pedido quedó separado a tu nombre mientras revisamos el pago.' : 'Recibimos tu captura, pero falta confirmar el stock. Escríbenos por WhatsApp para verlo contigo.';
  else { sube = true; paga = s.hay; t = !s.hay ? 'Lo que pediste ya no está disponible. No pagues todavía: escríbenos por WhatsApp. Si ya pagaste, envía tu captura.' : s.vencido ? 'Se venció el plazo, pero todavía está disponible. Paga y envía tu captura para separarlo.' : conf ? `Separado a tu nombre${s.vence ? ` hasta el ${cuandoVence(s.vence)} Paga y envía tu captura antes de esa hora.` : '. Paga y envía tu captura.'}` : 'Paga con estos datos y envía tu captura: tu pedido se separa al instante.'; }
  $('pe-m').textContent = t; $('pe-ca').hidden = !sube; if (paga) pagar(Math.round((s.total - (s.pagado || 0)) * 100) / 100, medios().length === 1 ? medios()[0] : null, true); else $('pe-p').hidden = true;
  $('pe-w').textContent = lleg ? 'Avisar por WhatsApp' : 'Escribir por WhatsApp'; if (!s.e && !sube && (s.cobro === 'ok' || s.estado === 'entregado' || s.estado === 'cancelado')) ponPorPagar(null);
};
const abrePago = async id => {
  const x = porPagar(); acto = { id, cod: x?.id === id ? x.cod : id.slice(0, 5).toUpperCase() }; const yo = acto;
  $('fpe').hidden = true; $('pe-ok').hidden = false; $('pe-ok').classList.add('paga'); $('pe-c').textContent = acto.cod; $('pe-m').textContent = 'Un momento…'; $('pe-cm').textContent = ''; $('pe-p').hidden = $('pe-ca').hidden = true;
  $('pe-w').hidden = !aj.whatsapp; $('pe-w').textContent = 'Escribir por WhatsApp'; $('pe-w').href = acto.wa = chat(`${SALUDO}\nTe escribo por mi ${negra('pedido ' + acto.cod)}.`); if (!$('pe').open) $('pe').showModal();
  try { const s = await captura({ p: id }); if (acto === yo) comoVa(s); } catch { if (acto === yo) $('pe-m').textContent = 'No se pudo abrir tu pedido. Revisa tu conexión e intenta otra vez.'; }
};
$('pp').onclick = () => { const x = porPagar(); x ? abrePago(x.id) : pintaPend(); };
// La captura se achica antes de subir: basta con que se lea
const achica = async f => {
  const b = await createImageBitmap(f);
  for (const [lado, q] of [[1300, .7], [1000, .6], [800, .5]]) { const k = Math.min(1, lado / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); const u = c.toDataURL('image/jpeg', q); if (u.length < 380000) return u; }
  throw 'grande';
};
$('pe-f').onchange = async e => {
  const f = e.target.files[0], yo = acto; e.target.value = ''; if (!f || !yo) return; const M = $('pe-cm'), L = $('pe-f').closest('label'); let i; L.classList.add('sube'); $('pe-f').disabled = true; M.textContent = 'Subiendo tu captura…';
  try { i = await achica(f); } catch { M.textContent = 'No se pudo abrir esa imagen. Prueba con una captura de pantalla.'; }
  if (i) try {
    let s; for (let n = 0; n < 4; n++) { s = await captura({ p: yo.id, i }); if (s.e !== 'no existe') break; if (yo.o) await envia(yo.o); await new Promise(z => setTimeout(z, 900)); }
    if (acto === yo) { if (s.e && s.e !== 'cerrado') M.textContent = 'No se pudo subir. Envíala por WhatsApp.'; else { M.textContent = ''; $('pe-w').href = yo.wa; comoVa(s); $('pe').scrollTop = 0; trae(); } }
  } catch { M.textContent = 'No se pudo subir. Revisa tu conexión e intenta otra vez.'; }
  L.classList.remove('sube'); $('pe-f').disabled = false;
};
// Quien abre el catálogo ayuda a soltar lo que se separó y no se pagó a tiempo
const suelta = () => { if (!document.hidden) fetch(`${SB}/rest/v1/rpc/nana_vence?apikey=${K}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => {}); };
const PREG = { agotado: '¿Cuándo vuelve a haber?', separado: '¿Todavía está separado?' };
const abre = i => {
  const nuevo = viendo !== i.id; viendo = i.id; if (nuevo) elige = { t: '', c: '' };
  // Lo que tiene una sola opción ya va elegido; lo que se acabó mientras miraba se suelta
  if (varias(i)) { for (const k of ['t', 'c']) { const L = valores(i, k); if (L.length === 1) elige[k] = L[0]; else if (!L.includes(elige[k])) elige[k] = ''; } if (!hayDe(i, elige.t, elige.c)) for (const k of ['t', 'c']) if (valores(i, k).length > 1) elige[k] = ''; } pintaElige(i); const F = [i.foto, ...(i.fotos || [])];
  if (nuevo || $('dg').children.length !== F.length) { $('dg').replaceChildren(...F.map(f => { const m = new Image(); m.alt = nombre(i); m.style.backgroundImage = `url(${foto(f, true)})`; m.src = foto(f); m.decode().then(() => { m.style.backgroundImage = 'none'; }).catch(() => {}); return m; })); $('dg').scrollLeft = 0; }
  $('df').textContent = F.length > 1 ? `${F.length} fotos: desliza para verlas` : '';
  $('dn').textContent = nombre(i); $('dp').textContent = i.marca ? i.prenda : ''; $('dc').textContent = [Tipos.nombre(i.tipo), i.categoria, promoDe(i.categoria) && Promo.largo(promoDe(i.categoria), aj.moneda), Promo.queda(promoDe(i.categoria))].filter(Boolean).join(', '); $('dl').replaceChildren(...Tipos.lista(i).filter(x => !varias(i) || !/^(Color|Talla)/.test(x[0])).flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)])); $('dv').textContent = valor(i.precio); $('da').textContent = rebaja(i) ? valor(i.antes) : ''; $('dd').textContent = i.descripcion;
  if (nuevo) { mira(i.id); // parecidos primero, y lo que miró queda anotado
    const O = items.filter(x => x.id !== i.id && x.estado === 'disponible'), R = [...O.filter(x => x.tipo === i.tipo), ...O.filter(x => x.tipo !== i.tipo)].slice(0, 8); $('rel').hidden = !R.length; tira($('rl'), R); $('rl').scrollLeft = 0; $('de').scrollTop = 0;
    vistos = [i.id, ...vistos.filter(x => x !== i.id)].slice(0, 12); anota('nana-vistos', vistos); pintaVistos();
  }
  corazon($('dfa'), i); $('dfa').onclick = () => { gusta(i); corazon($('dfa'), i); };
  if (!varias(i) && i.estado === 'disponible' && i.quedan === 1) $('df').textContent = ['Queda 1 unidad', $('df').textContent].filter(Boolean).join('. ');
  boton($('db'), i); $('db').onclick = () => {
    const f = varias(i) ? faltaElegir(i) : []; if (f.length) { $('dtf').textContent = 'Elige ' + f.join(' y '); return $('dt').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    alterna(i, varias(i) ? elegida(i) : null); boton($('db'), i); };
  // Directo a pagar o separar: lo suma al pedido si falta y abre el pedido con esa opción puesta
  $('dya').hidden = !aj.whatsapp || i.estado !== 'disponible'; $('dya').firstElementChild.hidden = !medios().length;
  $('dya').onclick = e => {
    const b = e.target.closest('[data-ya]'); if (!b) return; const f = varias(i) ? faltaElegir(i) : []; if (f.length) { $('dtf').textContent = 'Elige ' + f.join(' y '); return $('dt').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    const v = varias(i) ? elegida(i) : null; if (!pedido.has(llave(i, v))) alterna(i, v); $('de').close(); $('pide').onclick(); abreModo(b.dataset.ya);
  };
  // Directo al WhatsApp de la tienda, con el producto y su enlace ya escritos
  $('dw').hidden = !aj.whatsapp; $('dw').classList.toggle('solo', i.estado !== 'disponible');
  if (aj.whatsapp) $('dw').href = chat(`${SALUDO}\nMe interesa este producto:\n\n${enMensaje(i, varias(i) ? { t: elige.t, c: elige.c } : null)}\n\n${PREG[i.estado] || '¿Me das más información?'}\n\n${enlaceDe(i.id)}`);
  $('ds').textContent = 'Compartir'; $('ds').onclick = async () => {
    const url = enlaceDe(i.id);
    try { if (navigator.share) return await navigator.share({ title: `${nombre(i)} en Nana Import`, text: `Mira lo que encontré en Nana Import 😍\n\n${negra([i.marca, i.prenda].filter(Boolean).join(' '))}\n${valor(i.precio)}\n`, url }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); $('ds').textContent = 'Enlace copiado'; } catch { prompt('Copia el enlace', url); }
  };
  if (!$('de').open) $('de').showModal();
};
$('de').onclose = () => { viendo = null; }; $('dx').onclick = () => $('de').close(); $('de').onclick = e => { if (e.target === $('de')) $('de').close(); };
addEventListener('hashchange', () => { const g = location.hash.match(/^#pago-([\w-]{36})$/); if (g && items) { history.replaceState(null, '', location.pathname); return abrePago(g[1]); } const i = items?.find(x => '#p-' + x.id === location.hash); if (i) { history.replaceState(null, '', location.pathname); abre(i); } });
$('q').oninput = $('marca').onchange = $('categoria').onchange = $('talla').onchange = $('tramo').onchange = $('orden').onchange = desdeCero; new IntersectionObserver(e => { if (e[0].isIntersecting && tope < hay) { tope += 60; pinta(); } }, { rootMargin: '900px' }).observe($('fin')); $('bf').onclick = () => $('fi').showModal(); $('fi').onclick = e => { if (e.target === $('fi')) $('fi').close(); }; $('fq').onclick = () => { limpia(); $('fi').close(); }; $('quita').onclick = () => { pedido.clear(); recuerda(); pinta(); };
const FILTROS = ['q', 'marca', 'talla', 'categoria', 'orden', 'tramo'], limpia = () => { for (const k of FILTROS) $(k).value = ''; desdeCero(); };
Atras.capa(() => !!cat || FILTROS.some(k => $(k).value), () => { if (cat) $('hist').firstElementChild.click(); limpia(); scrollTo(0, 0); });
try { const g = JSON.parse(localStorage.getItem(GUARDA)); if (g?.a) { antes = g.s; crudo = JSON.stringify(g.a); pone(g.a, g.b); } } catch {}
for (const o of porEnviar()) envia(o);
trae().then(suelta); setInterval(suelta, 60000); setInterval(() => { if (items && !document.hidden && !otroDia()) secciones(); }, 60000); setInterval(() => { if (!document.hidden) trae(); }, 8000); addEventListener('visibilitychange', () => { if (!document.hidden) trae(); });
}
