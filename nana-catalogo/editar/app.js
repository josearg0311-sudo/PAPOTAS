{
const $ = id => document.getElementById(id), todos = (q, e = document) => [...e.querySelectorAll(q)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const BASE = { extra: '', extraNavidad: 'Incluye bolsita navideña ❄️🎄', moneda: 'S/.', contacto: '', whatsapp: '', instagram: '', pasos: '', desc: false, tema: 'nana', porHoja: 3 };
let cfg = { ...BASE }, yo = null, items = [], ventas = null, equipo = null, actividad = null, cargado = false, abierto = null, filtro = 'activo';
const sel = new Set(), cards = new Map();
const jefa = () => yo?.rol === 'principal', puede = k => jefa() || yo?.permisos?.[k] === true;

// ---------- utilidades ----------
let tt;
const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3500); };
const aviso = m => { $('aviso').hidden = !m; $('aviso').textContent = m || ''; };
const ERR = { red: 'No hay conexión. Intenta otra vez.', permiso: 'No tienes permiso para hacer esto.', stock: 'No quedan tantas unidades de este producto.', lleno: 'Tu equipo ya llegó a 10 personas.', 'no existe': 'Ese producto ya no existe.' };
const mal = e => toast(ERR[e?.code] || 'No se pudo guardar. Intenta otra vez.');
const num = v => { const m = String(v ?? '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
const valor = p => p == null ? '' : cfg.moneda + (Number.isInteger(+p) ? +p : (+p).toFixed(2));
const grande = p => (p < 0 ? '-' : '') + cfg.moneda + Math.abs(Math.round(p)).toLocaleString('es-PE');
const titulo = i => i.marca || i.prenda || 'Sin nombre';
const completo = i => [i.marca, i.prenda, i.color, i.talla && 'talla ' + i.talla].filter(Boolean).join(', ') || 'Sin nombre';
const falta = i => ['precio', 'talla', !i.marca && !i.prenda && 'marca'].filter(k => k && (i[k] == null || i[k] === ''));
const seVe = i => i.estado !== 'vendido' && !i.oculto && i.cantidad > 0 && i.precio != null && !!(i.marca || i.prenda);
const activo = i => i.estado !== 'vendido';
const texto = i => {
  const l = [`*${titulo(i)}* ✨`];
  if (i.marca && i.prenda) l.push(i.prenda);
  if (i.color) l.push('Color: ' + i.color);
  if (i.talla) l.push('Talla ' + i.talla);
  if (i.precio != null) l.push(i.antes > i.precio ? `${valor(i.precio)} (antes ${valor(i.antes)})` : valor(i.precio));
  if (cfg.desc && i.descripcion) l.push('', i.descripcion);
  for (const s of [cfg.extra, cfg.tema === 'navidad' && cfg.extraNavidad]) if (s) l.push('', s);
  return l.join('\n');
};
const copia = async (t, m = 'Texto copiado') => {
  try { await navigator.clipboard.writeText(t); }
  catch { const a = document.createElement('textarea'); a.value = t; (document.querySelector('dialog[open]') || document.body).append(a); a.select(); document.execCommand('copy'); a.remove(); }
  toast(m);
};
const tactil = matchMedia('(pointer:coarse)').matches;
// En el celular abre «Compartir», de ahí sale directo a WhatsApp; en la computadora descarga
const entrega = async (archivos, t) => {
  if (tactil && navigator.canShare?.({ files: archivos })) {
    try { return await navigator.share({ files: archivos, ...(t ? { text: t } : {}) }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  for (const f of archivos) { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); await new Promise(r => setTimeout(r, 250)); }
  if (t) copia(t, 'Fotos guardadas y texto copiado');
};
const slug = s => s.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'producto';
const fotoDe = async (i, id = i.foto, n = '') => new File([await (await fetch(Nana.foto(id))).blob()], slug(completo(i)) + n + '.jpg', { type: 'image/jpeg' });
const manda = async (L, conTexto) => {
  if (L.length > 10) toast('WhatsApp recibe de 10 en 10: van las primeras 10');
  L = L.slice(0, 10);
  try { await entrega(await Promise.all(L.length === 1 ? [L[0].foto, ...(L[0].fotos || [])].map((f, n) => fotoDe(L[0], f, n ? '-' + (n + 1) : '')) : L.map((i, n) => fotoDe(i, i.foto, '-' + (n + 1)))), conTexto ? L.map(texto).join('\n\n') : ''); }
  catch { toast('No se pudieron abrir las fotos'); }
};
const enlaza = async (url, title) => {
  if (tactil && navigator.share) { try { return await navigator.share({ title, url }); } catch (e) { if (e.name === 'AbortError') return; } }
  copia(url, 'Enlace copiado');
};
const confirma = (t, p, si, fn) => {
  $('cot').textContent = t; $('co-p').textContent = p; $('co-si').textContent = si; $('co').showModal();
  $('co-si').onclick = async () => { $('co-si').disabled = true; try { await fn(); $('co').close(); } catch (e) { mal(e); } $('co-si').disabled = false; };
};
const csv = (nombre, cab, filas) => {
  const c = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  entrega([new File(['\ufeff' + [cab, ...filas].map(f => f.map(c).join(';')).join('\r\n')], nombre, { type: 'text/csv' })]);
};
const dia = d => { d = new Date(d); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const cuando = f => new Date(f).toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const fecha = s => new Date(s + 'T12:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
const wa = (t, m) => { let n = String(t).replace(/\D/g, ''); if (/^9\d{8}$/.test(n)) n = '51' + n; return `https://wa.me/${n}?text=${encodeURIComponent(m)}`; };

// ---------- secciones ----------
let donde = 'inicio';
const ir = s => {
  donde = s; for (const x of ['inicio', 'productos', 'ventas', 'mas']) $('s-' + x).hidden = x !== s;
  todos('[data-ir]').forEach(b => b.dataset.ir === s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scrollTo(0, 0); pinta();
};
document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) { if (b.dataset.f) filtro = b.dataset.f; ir(b.dataset.ir); } if (e.target.closest('[data-cierra]')) e.target.closest('dialog').close(); });
todos('dialog').forEach(d => d.addEventListener('mousedown', e => { if (e.target === d && !d.querySelector('form')) d.close(); }));

// ---------- inicio ----------
const ganancia = L => L.reduce((a, v) => a + (v.costo == null ? 0 : (v.precio - v.costo) * v.unidades), 0), suma = L => L.reduce((a, v) => a + v.precio * v.unidades, 0);
const deMes = (n = 0) => { const h = new Date(), a = new Date(h.getFullYear(), h.getMonth() - n, 1), b = new Date(h.getFullYear(), h.getMonth() - n + 1, 1); return (ventas || []).filter(v => new Date(v.fecha) >= a && new Date(v.fecha) < b); };
const pintaInicio = () => {
  if (!cargado) return;
  $('hola').textContent = 'Hola, ' + yo.nombre; const A = items.filter(activo), F = A.filter(i => falta(i).length), S = items.filter(i => i.estado === 'separado'), hoy = dia(Date.now()), N = [];
  if (ventas) { const m = deMes(); N.push([grande(suma(m)), 'vendido este mes'], [m.reduce((a, v) => a + v.unidades, 0), 'unidades este mes']); if (puede('costos')) N.push([grande(ganancia(m)), 'ganancia este mes' + (m.some(v => v.costo == null) ? ', solo ventas con costo' : '')]); }
  N.push([A.filter(seVe).length, 'productos a la vista']); if (!ventas) N.push([S.length, 'separados'], [F.length, 'por completar']);
  const P = [];
  if (!items.length) P.push(['Sube tus primeras fotos', 'Con el botón Subir puedes elegir varias a la vez.', '']);
  if (F.length) P.push([`${F.length} por completar`, 'Sin precio y nombre las clientas no los ven.', '<button data-ir="productos" data-f="falta">Completar</button>']);
  if (jefa() && !cfg.whatsapp) P.push(['Falta tu WhatsApp', 'Sin él las clientas no pueden enviarte pedidos.', '<button data-ir="mas">Agregar</button>']);
  for (const i of S.filter(i => i.separado?.hasta).sort((a, b) => a.separado.hasta.localeCompare(b.separado.hasta)).slice(0, 5)) P.push([completo(i), `${esc(i.separado.clienta || 'Separado')}${i.separado.hasta < hoy ? ', venció el ' : ', hasta el '}${fecha(i.separado.hasta)}`, `<button data-abre="${i.id}">Ver</button>`]);
  const viejos = A.filter(i => i.estado === 'disponible' && Date.now() - i.creado > 45 * 864e5).length; if (viejos) P.push([`${viejos} con más de 45 días sin venderse`, 'Quizás les ayude una rebaja.', '<button data-ir="productos" data-f="viejo">Ver</button>']);
  $('resumen').innerHTML = `<div class="nums">${N.map(([a, b]) => `<div><b>${esc(a)}</b><span>${b}</span></div>`).join('')}</div><div class="hist">${historias(() => false)}</div><div class="par"><div>${ventas ? '<h2>Ventas de los últimos 14 días</h2><div id="graf"></div>' : ''}</div><div><h2>Pendientes</h2>${P.length ? `<ul class="li">${P.map(([a, b, c]) => `<li><div><b>${esc(a)}</b><p class="m">${b}</p></div>${c}</li>`).join('')}</ul>` : '<p class="m">Todo al día.</p>'}${actividad?.length ? `<details><summary>Lo último que hizo tu equipo</summary><ul class="li">${actividad.slice(0, 20).map(a => `<li><div>${esc(a.quien)} ${esc(a.que)}<p class="m">${cuando(a.cuando)}</p></div></li>`).join('')}</ul></details>` : ''}</div></div>`;
  if (ventas) grafico();
};
const grafico = () => {
  const D = [...Array(14)].map((_, k) => { const d = new Date(); d.setDate(d.getDate() - 13 + k); const L = ventas.filter(v => dia(v.fecha) === dia(d)); return { d, t: suma(L), n: L.reduce((a, v) => a + v.unidades, 0) }; });
  const max = Math.max(...D.map(d => d.t)), g = $('graf'); if (!max) { g.innerHTML = '<p class="m">Cuando registres una venta aparecerá aquí.</p>'; return; }
  const p = 10 ** Math.floor(Math.log10(max)), tope = [1, 2, 5, 10].map(k => k * p).find(k => k >= max), w = 560, h = 230, a = 52, y = v => 200 - v / tope * 180, paso = (w - a) / 14, corto = d => d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }), mejor = D.findIndex(d => d.t === max);
  g.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Ventas por día">${[0, tope / 2, tope].map(v => `<line x1="${a}" x2="${w}" y1="${y(v)}" y2="${y(v)}"/><text x="${a - 8}" y="${y(v) + 4}" text-anchor="end">${v.toLocaleString('es-PE')}</text>`).join('')}${D.map((d, k) => {
    const x = a + k * paso + (paso - 20) / 2, r = Math.min(4, 200 - y(d.t)); return `<g tabindex="0" data-k="${k}"><rect x="${a + k * paso}" y="10" width="${paso}" height="190" fill="transparent"/>${d.t ? `<path class="col" d="M${x} 200V${y(d.t) + r}q0-${r} ${r}-${r}h${20 - 2 * r}q${r} 0 ${r} ${r}V200z"/>` : ''}${k === mejor ? `<text class="fuerte" x="${x + 10}" y="${y(d.t) - 6}" text-anchor="middle">${esc(grande(d.t))}</text>` : ''}</g>${k % 3 === 1 ? `<text x="${x + 10}" y="220" text-anchor="middle">${corto(d.d)}</text>` : ''}`; }).join('')}</svg><div id="tip" hidden></div><details><summary>Ver en tabla</summary><table><tr><th>Día</th><th>Unidades</th><th>Total</th></tr>${D.filter(d => d.n).reverse().map(d => `<tr><td>${corto(d.d)}</td><td>${d.n}</td><td>${esc(valor(d.t))}</td></tr>`).join('')}</table></details>`;
  const t = $('tip'), ve = e => { const q = e.target.closest('g'); t.hidden = !q; if (!q) return; const k = +q.dataset.k, s = g.querySelector('svg').getBoundingClientRect().width / w; t.textContent = `${corto(D[k].d)}: ${valor(D[k].t)}, ${D[k].n} ${D[k].n === 1 ? 'unidad' : 'unidades'}`; t.style.top = (y(D[k].t) - 10) * s + 'px'; t.style.left = '0'; const m = t.offsetWidth / 2; t.style.left = Math.min(w * s - m, Math.max(m, (a + (k + .5) * paso) * s)) + 'px'; };
  g.onpointerover = g.onfocusin = ve; g.onpointerleave = g.onfocusout = () => t.hidden = true;
};
document.addEventListener('click', e => { const b = e.target.closest('[data-abre]'), i = b && items.find(x => x.id === b.dataset.abre); if (i) abre(i); });

// ---------- productos ----------
const FILTROS = { activo: ['Todos', activo], disponible: ['Disponibles', i => i.estado === 'disponible'], falta: ['Por completar', i => activo(i) && falta(i).length > 0], separado: ['Separados', i => i.estado === 'separado'], oculto: ['Ocultos', i => activo(i) && i.oculto], viejo: ['Más de 45 días', i => i.estado === 'disponible' && Date.now() - i.creado > 45 * 864e5], vendido: ['Vendidos', i => i.estado === 'vendido'] };
const visibles = () => {
  const q = $('busca').value.trim().toLowerCase().split(/\s+/).filter(Boolean), o = $('orden').value;
  const L = items.filter(i => FILTROS[filtro][1](i) && q.every(p => [i.marca, i.prenda, i.categoria, i.color, i.talla, i.descripcion, i.separado?.clienta].join(' ').toLowerCase().includes(p)));
  return L.sort({ nuevo: (a, b) => b.creado - a.creado, viejo: (a, b) => a.creado - b.creado, menor: (a, b) => (a.precio ?? 1e9) - (b.precio ?? 1e9), mayor: (a, b) => (b.precio ?? -1) - (a.precio ?? -1) }[o]);
};
const historias = es => items.length ? Object.entries(FILTROS).map(([k, [t, f]]) => [k, t, items.filter(f)]).filter(([k, , L]) => L.length || es(k)).map(([k, t, L]) => `<button data-filtro="${k}" aria-pressed="${es(k)}"><i>${L[0] ? `<img src="${Nana.foto(L[0].foto, true)}" crossorigin alt="">` : ''}<b>${L.length}</b></i>${t}</button>`).join('') : '';
const pintaProductos = () => {
  const h = historias(k => k === filtro), sc = $('filtros').scrollLeft; if ($('filtros').dataset.h !== h) { $('filtros').dataset.h = h; $('filtros').innerHTML = h; $('filtros').scrollLeft = sc; }
  const ver = visibles(), ids = new Set(ver.map(i => i.id)), g = $('grid');
  for (const [id, c] of cards) if (!ids.has(id) && !c.escribe) { c.el.remove(); cards.delete(id); }
  ver.forEach((i, n) => {
    const clave = JSON.stringify([i, sel.has(i.id), cfg.moneda, yo]); let c = cards.get(i.id);
    if (!c) {
      c = { el: document.createElement('article') }; cards.set(i.id, c); c.el.dataset.id = i.id;
      c.el.innerHTML = '<div class="f"><button data-a="abre"><img loading="lazy" alt="" crossorigin></button><span class="e"></span><label><input type="checkbox" data-a="sel"></label></div><div class="info"></div><div class="ac"></div>';
    }
    if (c.clave !== clave) {
      c.clave = clave; const x = falta(i), q = s => c.el.querySelector(s);
      c.el.className = `c ${seVe(i) || falta(i).length && activo(i) && !i.oculto ? '' : 'gris'} ${sel.has(i.id) ? 'sel' : ''}`;
      q('.info').innerHTML = `<h3>${esc(titulo(i))}</h3>${i.marca && i.prenda ? `<p>${esc(i.prenda)}</p>` : ''}<p class="m">${esc([i.color, i.talla && 'Talla ' + i.talla, i.cantidad > 1 && i.cantidad + ' unidades'].filter(Boolean).join(', '))}</p>` + (i.precio != null ? `<p class="v">${esc(valor(i.precio))}</p>` : '') + (x.length && activo(i) ? `<p class="falta">Falta ${x.join(', ')}</p>` : '');
      const b = x.length && activo(i) ? '<div class="rap">' + x.slice().reverse().map(k => `<label>${k[0].toUpperCase() + k.slice(1)}<input data-q="${k}" ${k === 'precio' ? 'inputmode="decimal"' : k === 'marca' ? 'list="l-marca"' : ''}></label>`).join('') + '</div>' : activo(i) ? (puede('ventas') ? '<button data-a="vende">Vender</button><button class="r" data-a="manda" aria-label="Compartir"><svg viewBox="0 0 24 24"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/></svg></button>' : '<button data-a="manda">Compartir</button>') : '<button data-a="vuelve">Volver a ofrecer</button>';
      if (c.b !== b && !c.escribe) { c.b = b; q('.ac').innerHTML = b; }
      if (c.foto !== i.foto) { c.foto = i.foto; q('img').src = Nana.foto(i.foto, true); }
      q('.f button').setAttribute('aria-label', 'Abrir ' + completo(i)); const ck = q('.f input'); ck.checked = sel.has(i.id); ck.setAttribute('aria-label', 'Elegir ' + completo(i));
            const e = i.estado === 'vendido' ? 'Vendido' : i.oculto ? 'Oculto' : i.estado === 'separado' ? 'Separado' + (i.separado?.clienta ? ': ' + i.separado.clienta : '') : i.destacado ? 'En portada' : ''; q('.e').hidden = !e; q('.e').textContent = e;
    }
    if (g.children[n] !== c.el) g.insertBefore(c.el, g.children[n] || null);
  });
  $('vacio').hidden = ver.length > 0 || !cargado; $('vacio').innerHTML = items.length ? '<h2>Nada por aquí</h2><p>Cambia el filtro o la búsqueda.</p>' : '<h2>Aún no hay productos</h2><p>Toca Subir y elige las fotos que te llegaron.</p>';
  $('todo').disabled = !items.some(i => i.estado === 'disponible'); $('nsel').textContent = sel.size === 1 ? '1 elegido' : `${sel.size} elegidos`;
};
$('filtros').onclick = e => { const b = e.target.closest('[data-filtro]'); if (b) { filtro = b.dataset.filtro; pintaProductos(); } };
$('resumen').addEventListener('click', e => { const b = e.target.closest('[data-filtro]'); if (b) { filtro = b.dataset.filtro; ir('productos'); } });
$('grid').onclick = async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const i = items.find(x => x.id === b.closest('article').dataset.id), a = b.dataset.a; if (!i) return;
  if (a === 'sel') { b.checked ? sel.add(i.id) : sel.delete(i.id); pinta(); }
  if (a === 'abre') abre(i);
  if (a === 'vende') vender(i);
  if (a === 'manda') manda([i], true);
  if (a === 'vuelve') try { await Nana.hace({ a: 'cambia', id: i.id, datos: { estado: 'disponible', separado: null, cantidad: Math.max(1, i.cantidad) } }); toast('Otra vez disponible'); } catch (x) { mal(x); }
};
$('grid').onchange = async e => {
  const k = e.target.dataset.q; if (!k) return; const v = k === 'precio' ? num(e.target.value) : e.target.value.trim(); if (v == null || v === '') return;
  try { await Nana.hace({ a: 'cambia', id: e.target.closest('article').dataset.id, datos: { [k]: v } }); } catch (x) { mal(x); }
};
$('grid').addEventListener('focusin', e => { if (e.target.dataset.q) { const c = cards.get(e.target.closest('article').dataset.id); if (c) c.escribe = true; } });
$('grid').addEventListener('focusout', e => { const id = e.target.closest('article')?.dataset.id; if (e.target.dataset.q) setTimeout(() => { const c = cards.get(id); if (c && !(c.escribe = c.el.querySelector('.ac').contains(document.activeElement))) { c.clave = ''; pinta(); } }, 50); });
$('busca').oninput = $('orden').onchange = pintaProductos;
$('nada').onclick = () => { sel.clear(); pinta(); }; $('todas').onclick = () => { visibles().forEach(i => sel.add(i.id)); pinta(); };
const elegidos = () => items.filter(i => sel.has(i.id)).sort((a, b) => a.creado - b.creado);
$('copiar').onclick = () => copia(elegidos().map(texto).join('\n\n')); $('mandar').onclick = () => manda(elegidos());
$('csvp').onclick = () => { const c = puede('costos'); csv('productos-nana-import.csv', ['Marca', 'Prenda', 'Categoría', 'Color', 'Talla', 'Precio', 'Precio anterior', ...(c ? ['Costo'] : []), 'Unidades', 'Estado', 'Separado por', 'Subido'], items.map(i => [i.marca, i.prenda, i.categoria, i.color, i.talla, i.precio, i.antes, ...(c ? [i.costo] : []), i.cantidad, i.estado, i.separado?.clienta, dia(i.creado)])); };
$('cambiar').onclick = () => { $('fl').reset(); $('lot').textContent = `Cambiar ${sel.size} ${sel.size === 1 ? 'producto' : 'productos'}`; $('lo').showModal(); };
$('fl').onsubmit = async e => {
  e.preventDefault(); const f = $('fl').elements, d = {}, s = f.pct.value.trim(); for (const k of ['categoria', 'marca', 'estado']) if (f[k].value.trim()) d[k] = f[k].value.trim(); if (f.oculto.value) d.oculto = f.oculto.value === '1';
  if (d.estado === 'disponible') d.separado = null;
  const pct = s ? Number(s.replace(/[%\s]/g, '').replace(',', '.')) : 0; if (Number.isNaN(pct) || pct < -90 || pct > 300) return toast('Escribe un porcentaje entre -90 y 300');
  if (!pct && !Object.keys(d).length) return toast('Llena al menos un cambio');
  e.submitter.disabled = true; try { await Nana.hace({ a: 'varios', ids: [...sel], datos: d, ...(pct ? { pct } : {}) }); $('lo').close(); sel.clear(); pinta(); toast('Cambios guardados'); } catch (x) { mal(x); } e.submitter.disabled = false;
};

// ---------- subir ----------
// Saca marca, talla y precio de un mensaje como «Adidas ✨ / Talla S / S/.89». Si trae varios precios no adivina.
const leeMensaje = t => {
  const o = {}, L = [...t.matchAll(/s\/\.?\s*(\d+(?:[.,]\d{1,2})?)/gi)].map(m => m[1]), p = new Set(L).size === 1 ? L[0] : ''; if (p) o.precio = num(p);
  if (L.length > 1) return o;
  const g = t.match(/(?:talla|tama[ñn]o)\s*:?\s*([^\n,]+?)(?=\s*(?:s\/|[\n,]|$))/i); if (g) o.talla = g[1].trim().slice(0, 60);
  const c = t.match(/color\s*:?\s*([^\n,]+)/i); if (c) o.color = c[1].trim().slice(0, 80);
  const m = t.split(/[\n,]/)[0].replace(/[^\p{L}\p{N}&'. -]/gu, '').trim(); if (m && m.length <= 40 && !/talla|tama|color|incluye|^s\b|\d{2}/i.test(m)) o.marca = m;
  return o;
};
let subiendo = false, buzon = [];
const prepara = async f => { const u = URL.createObjectURL(f); try { return await Hojas.aJpeg(await Hojas.imagen(u), 1600); } finally { URL.revokeObjectURL(u); } };
const subir = async lista => {
  const fs = [...lista].filter(f => f.type.startsWith('image/') || !f.type); if (!fs.length || subiendo) return;
  if (!yo) return toast('Primero entra con tu usuario');
  subiendo = true; const datos = leeMensaje($('nota').value), junto = $('junto').checked && fs.length > 1, ids = []; let malas = 0, n = 0, codigo = '';
  const crea = (foto, fotos = []) => Nana.pide({ a: 'crea', id: crypto.randomUUID(), datos: { foto, fotos, estado: 'disponible', creado: Date.now(), ...datos } });
  for (const f of fs) {
    $('txtsube').textContent = `Subiendo ${++n} de ${fs.length}`; let id;
    try { id = await Nana.sube(await prepara(f)); if (junto) ids.push(id); else await crea(id); }
    catch (e) { malas++; codigo = e?.code || ''; if (id && !junto) Nana.pide({ a: 'borrafoto', id }).catch(() => {}); }
  }
  if (junto && ids.length) try { for (let k = 0; k < ids.length; k += 6) await crea(ids[k], ids.slice(k + 1, k + 6)); } catch { malas = fs.length; ids.forEach(id => Nana.pide({ a: 'borrafoto', id }).catch(() => {})); }
  subiendo = false; $('txtsube').textContent = 'Elegir fotos'; $('fotos').value = ''; buzon = []; $('llegaron').hidden = true; await Nana.trae();
  if (malas) aviso(codigo === 'red' ? `${malas} sin subir porque se fue la conexión. Vuelve a elegirlas.` : `${malas} ${malas === 1 ? 'foto no se pudo' : 'fotos no se pudieron'} subir. Prueba con JPG o PNG.`);
  else { aviso(''); $('nota').value = ''; $('junto').checked = false; toast('Fotos guardadas. Completa los datos que falten.'); }
  if (malas < fs.length) { $('su').close(); filtro = items.some(FILTROS.falta[1]) ? 'falta' : 'activo'; ir('productos'); }
};
const abreSubir = () => { if (!$('su').open) $('su').showModal(); };
$('bsubir').onclick = abreSubir; $('fotos').onchange = e => subir(e.target.files);
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length && yo) { abreSubir(); subir(e.dataTransfer.files); } });
addEventListener('paste', e => { if (e.clipboardData?.files.length && yo && !$('ed').open) { abreSubir(); subir(e.clipboardData.files); } });
const abreBuzon = async () => {
  const c = await caches.open('nana-buzon'), F = [];
  for (const k of await c.keys()) { const r = await c.match(k); if (k.url.endsWith('texto')) $('nota').value = await r.text(); else F.push(new File([await r.blob()], 'foto', { type: r.headers.get('content-type') })); await c.delete(k); }
  history.replaceState(null, '', location.pathname); if (!F.length) return; buzon = F; const b = document.createElement('button'); b.className = 'p gde'; b.style.width = '100%';
  b.textContent = `Subir ${F.length === 1 ? 'la foto que compartiste' : `las ${F.length} fotos que compartiste`}`; b.onclick = () => subir(buzon); $('llegaron').replaceChildren(b); $('llegaron').hidden = false; abreSubir();
};

// ---------- editar ----------
const TXT = ['marca', 'prenda', 'categoria', 'color', 'talla', 'descripcion'], DIN = ['precio', 'antes', 'costo'];
let fotosEd = [], elegida = 0; const E = $('fe').elements;
const leeForm = () => {
  const o = {}; for (const k of TXT) o[k] = E[k].value.trim(); for (const k of DIN) o[k] = num(E[k].value);
  o.estado = E.estado.value; o.cantidad = Math.max(0, Math.round(+E.cantidad.value || 0)); if (o.estado !== 'vendido' && !o.cantidad) o.cantidad = 1; o.destacado = E.destacado.checked; o.oculto = E.oculto.checked;
  o.separado = o.estado === 'separado' ? { clienta: E.s_clienta.value.trim(), telefono: E.s_telefono.value.trim(), adelanto: num(E.s_adelanto.value), hasta: E.s_hasta.value } : null;
  o.foto = fotosEd[0]; o.fotos = fotosEd.slice(1); if (!puede('costos')) delete o.costo; return o;
};
const previa = () => { const d = leeForm(); $('fsep').hidden = d.estado !== 'separado'; $('margen').textContent = d.precio && d.costo != null ? `Ganas ${valor(d.precio - d.costo)}, ${Math.round((1 - d.costo / d.precio) * 100)}% del precio` : ''; };
const minis = () => {
  elegida = Math.min(elegida, fotosEd.length - 1); $('edf').src = Nana.foto(fotosEd[elegida]);
  $('minis').innerHTML = fotosEd.map((f, n) => `<button type="button" data-n="${n}" class="${n === elegida ? 'on' : ''}" aria-label="Foto ${n + 1}"><img src="${Nana.foto(f, true)}" crossorigin alt=""></button>`).join('') + (fotosEd.length < 6 ? '<label aria-label="Agregar foto">+<input class="vh" type="file" accept="image/*" multiple></label>' : '') + (elegida ? '<div class="fila"><button type="button" data-m="1">Usar como principal</button><button type="button" data-m="0">Quitar foto</button></div>' : '');
};
$('minis').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n) elegida = +b.dataset.n; else { const [f] = fotosEd.splice(elegida, 1); if (b.dataset.m === '1') { fotosEd.unshift(f); } elegida = 0; } minis(); };
$('minis').onchange = async e => {
  const fs = [...e.target.files].slice(0, 6 - fotosEd.length), id = abierto; toast('Subiendo la foto');
  try { for (const f of fs) { const n = await Nana.sube(await prepara(f)); if (abierto !== id) return; fotosEd.push(n); } elegida = fotosEd.length - 1; minis(); toast('Toca Guardar para terminar'); } catch (x) { mal(x); }
};
function abre(i) {
  abierto = i.id; const s = i.separado || {}; for (const k of [...TXT, ...DIN]) E[k].value = i[k] ?? ''; E.estado.value = i.estado; E.cantidad.value = i.cantidad; E.destacado.checked = i.destacado; E.oculto.checked = i.oculto;
  E.s_clienta.value = s.clienta ?? ''; E.s_telefono.value = s.telefono ?? ''; E.s_adelanto.value = s.adelanto ?? ''; E.s_hasta.value = s.hasta ?? '';
  todos('[data-costo]').forEach(x => x.hidden = !puede('costos')); $('e-borra').hidden = !puede('borrar'); $('e-vende').hidden = !puede('ventas') || !activo(i);
  fotosEd = [i.foto, ...(i.fotos || [])]; elegida = 0; minis(); previa(); if (!$('ed').open) $('ed').showModal(); $('ed').scrollTop = 0;
}
$('fe').oninput = previa; $('ed').onclose = () => { abierto = null; };
// Solo se envía lo que cambió, para no pisar lo que otra persona del equipo edite a la vez
const guardaEd = async () => {
  const i = items.find(x => x.id === abierto); if (!i) throw { code: 'no existe' }; const d = leeForm(), c = {}; const orden = o => o && typeof o === 'object' && !Array.isArray(o) ? JSON.stringify([o.clienta, o.telefono, o.adelanto, o.hasta]) : JSON.stringify(o ?? null);
  for (const k in d) if (orden(d[k]) !== orden(i[k])) c[k] = d[k];
  if (Object.keys(c).length) await Nana.hace({ a: 'cambia', id: i.id, datos: c });
  for (const f of [i.foto, ...(i.fotos || [])]) if (!fotosEd.includes(f)) Nana.pide({ a: 'borrafoto', id: f }).catch(() => {});
  return items.find(x => x.id === i.id);
};
$('fe').onsubmit = async e => { e.preventDefault(); const b = e.submitter; if (b) b.disabled = true; try { await guardaEd(); $('ed').close(); toast('Guardado'); } catch (x) { mal(x); } if (b) b.disabled = false; };
$('e-vende').onclick = async () => { try { const i = await guardaEd(); $('ed').close(); vender(i); } catch (x) { mal(x); } };
$('e-manda').onclick = () => manda([{ ...items.find(x => x.id === abierto), ...leeForm() }], true); $('e-copia').onclick = () => copia(texto(leeForm()));
$('e-dup').onclick = async () => { try { const d = await Nana.hace({ a: 'crea', id: crypto.randomUUID(), datos: { ...leeForm(), talla: '', cantidad: 1, estado: 'disponible', separado: null, destacado: false, creado: Date.now() } }); const n = items.find(x => x.id === d.id); if (n) { abre(n); toast('Copia creada. Escribe la otra talla.'); } } catch (x) { mal(x); } };
$('e-borra').onclick = () => { const i = items.find(x => x.id === abierto); if (i) confirma('Eliminar producto', `${completo(i)} se borrará con sus fotos. Las ventas ya registradas se conservan.`, 'Eliminar', async () => { await Nana.hace({ a: 'borra', id: i.id }); sel.delete(i.id); $('ed').close(); for (const f of [i.foto, ...(i.fotos || [])]) Nana.pide({ a: 'borrafoto', id: f }).catch(() => {}); toast('Eliminado'); }); };

// ---------- ventas ----------
let vende = null, mes = 0; const V = $('fv').elements;
const vender = i => { vende = i.id; $('fv').reset(); $('ve-n').textContent = completo(i) + (i.cantidad > 1 ? `. Quedan ${i.cantidad}.` : ''); V.precio.value = i.precio ?? ''; V.unidades.value = 1; V.unidades.max = i.cantidad; V.clienta.value = i.separado?.clienta || ''; V.telefono.value = i.separado?.telefono || ''; V.nota.value = i.separado?.adelanto ? `Dejó adelanto de ${valor(i.separado.adelanto)}` : ''; $('ve').showModal(); };
$('fv').onsubmit = async e => {
  e.preventDefault(); const p = num(V.precio.value); if (p == null) return toast('Escribe el precio'); e.submitter.disabled = true;
  try { await Nana.hace({ a: 'vende', id: vende, datos: { precio: p, unidades: +V.unidades.value, clienta: V.clienta.value, telefono: V.telefono.value, pago: V.pago.value, nota: V.nota.value } }); $('ve').close(); toast('Venta registrada'); } catch (x) { mal(x); } e.submitter.disabled = false;
};
const pintaVentas = () => {
  if (!cargado) return; if (!ventas) { $('s-ventas').innerHTML = '<h1>Ventas</h1><p>La persona principal no te dio acceso a las ventas.</p>'; return; }
  const L = deMes(mes), M = [...Array(12)].map((_, k) => { const h = new Date(), d = new Date(h.getFullYear(), h.getMonth() - k, 1); return `<option value="${k}" ${k === mes ? 'selected' : ''}>${d.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })}</option>`; }), c = puede('costos'), pagos = {}; for (const v of L) pagos[v.pago || 'Otro'] = (pagos[v.pago || 'Otro'] || 0) + v.precio * v.unidades;
  $('s-ventas').innerHTML = `<div class="cab"><h1>Ventas</h1><div class="fila"><select id="mes" aria-label="Mes" style="width:auto">${M.join('')}</select><button id="csvv" ${L.length ? '' : 'disabled'}>Descargar Excel</button></div></div><div class="nums"><div><b>${esc(grande(suma(L)))}</b><span>vendido</span></div><div><b>${L.reduce((a, v) => a + v.unidades, 0)}</b><span>unidades</span></div>${c ? `<div><b>${esc(grande(ganancia(L)))}</b><span>ganancia${L.some(v => v.costo == null) ? ', solo ventas con costo' : ''}</span></div>` : ''}${Object.entries(pagos).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `<div><b>${esc(grande(v))}</b><span>por ${esc(k)}</span></div>`).join('')}</div>` +
    (L.length ? `<ul class="li" style="margin-top:20px">${L.map(v => `<li>${v.foto ? `<img src="${Nana.foto(v.foto, true)}" crossorigin loading="lazy" alt="">` : ''}<div><b>${esc(v.nombre || 'Producto')}</b><p>${v.unidades > 1 ? v.unidades + ' unidades, ' : ''}${esc(valor(v.precio * v.unidades))}${v.pago ? ', ' + esc(v.pago) : ''}${v.clienta ? ', ' + esc(v.clienta) : ''}</p><p class="m">${cuando(v.fecha)}, registró ${esc(v.quien)}${v.nota ? '. ' + esc(v.nota) : ''}</p></div><div class="fila">${v.telefono ? `<a class="b" target="_blank" rel="noopener" href="${esc(wa(v.telefono, `Hola${v.clienta ? ' ' + v.clienta : ''}, gracias por tu compra en Nana Import.\n${v.nombre}: ${valor(v.precio * v.unidades)}`))}">WhatsApp</a>` : ''}<button data-anula="${v.id}">Anular</button></div></li>`).join('')}</ul>` : '<p style="margin-top:20px">Sin ventas este mes. Regístralas con el botón Vender de cada producto.</p>');
  $('mes').onchange = e => { mes = +e.target.value; pintaVentas(); };
  $('csvv').onclick = () => csv('ventas-nana-import.csv', ['Fecha', 'Producto', 'Unidades', 'Precio por unidad', 'Total', ...(c ? ['Costo por unidad'] : []), 'Pago', 'Clienta', 'WhatsApp', 'Nota', 'Registró'], L.map(v => [dia(v.fecha), v.nombre, v.unidades, v.precio, (v.precio * v.unidades).toFixed(2), ...(c ? [v.costo] : []), v.pago, v.clienta, v.telefono, v.nota, v.quien]));
  todos('[data-anula]', $('s-ventas')).forEach(b => b.onclick = () => confirma('Anular venta', 'Se borra del registro y el producto vuelve a estar disponible.', 'Anular venta', async () => { await Nana.hace({ a: 'anula', id: b.dataset.anula }); toast('Venta anulada'); }));
};

// ---------- equipo y ajustes ----------
const PERM = { ventas: 'Ventas', costos: 'Costos', borrar: 'Eliminar' };
const pintaEquipo = () => {
  if (!cargado) return; $('nmas').textContent = jefa() ? 'Equipo' : 'Cuenta'; $('tmas').textContent = jefa() ? 'Equipo y ajustes' : 'Tu cuenta'; $('clave').hidden = !jefa();
  if (!equipo) { $('equipo').innerHTML = `<p>Entraste como ${esc(yo.nombre)}. ${Object.keys(PERM).some(puede) ? 'También puedes usar: ' + Object.keys(PERM).filter(puede).map(k => PERM[k].toLowerCase()).join(', ') + '.' : ''} Para cambiar tu clave, pídele un enlace a la persona principal.</p>`; return; }
  $('equipo').innerHTML = `<div class="cab"><h2>Quiénes ayudan</h2><button class="p" id="invita">Invitar a alguien</button></div><ul class="li">${equipo.personas.map(p => `<li><div><b>${esc(p.nombre || p.usuario)}</b><p class="m">${p.rol === 'principal' ? 'Principal, controla todo' : p.activo ? 'Ayudante' : 'En pausa, no puede entrar'}${p.ultima ? `. Última vez: ${cuando(p.ultima)}` : ''}</p>${p.rol === 'ayudante' ? `<div class="fila" style="justify-content:flex-start;gap:4px 18px">${Object.entries(PERM).map(([k, t]) => `<label class="ck"><input type="checkbox" data-perm="${k}" data-id="${p.id}" ${p.permisos[k] ? 'checked' : ''}>${t}</label>`).join('')}</div>` : ''}</div>${p.rol === 'ayudante' ? `<div class="fila"><button data-e="clave" data-id="${p.id}">Nueva clave</button><button data-e="${p.activo ? 'pausa' : 'activa'}" data-id="${p.id}">${p.activo ? 'Pausar' : 'Reactivar'}</button><button data-e="quita" data-id="${p.id}">Quitar</button></div>` : ''}</li>`).join('')}${equipo.invitaciones.map(v => `<li><div><b>${esc(v.nombre)}</b><p class="m">Invitación pendiente, vence ${cuando(v.vence)}</p></div><button data-e="anula" data-id="${v.id}">Anular</button></li>`).join('')}</ul>`;
};
const muestraEnlace = (t, p, u) => { $('lit').textContent = t; $('li-p').textContent = p; $('li-u').textContent = u; $('li-b').onclick = () => enlaza(u, t); $('li').showModal(); };
const raiz = () => location.href.split(/[#?]/)[0];
$('equipo').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; if (b.id === 'invita') { $('fi').reset(); return $('iv').showModal(); }
  const { e: q, id } = b.dataset, p = equipo.personas.find(x => x.id === id), n = p?.nombre || p?.usuario;
  try {
    if (q === 'clave') { const d = await Nana.hace({ a: 'clave', id }); muestraEnlace('Nueva clave para ' + n, 'Envíaselo solo a esa persona. Sirve una vez y vence en 7 días.', raiz() + '#clave-' + d.codigo); }
    else if (q === 'quita') confirma('Quitar a ' + n, 'Ya no podrá entrar. Lo que subió se conserva.', 'Quitar', async () => { await Nana.hace({ a: 'miembro', que: 'quita', id }); toast('Listo'); });
    else { await Nana.hace({ a: 'miembro', que: q, id }); toast('Listo'); }
  } catch (x) { mal(x); }
};
$('equipo').onchange = async e => { const { id, perm } = e.target.dataset; if (!perm) return; const p = equipo.personas.find(x => x.id === id); try { await Nana.hace({ a: 'miembro', que: 'permisos', id, permisos: { ...p.permisos, [perm]: e.target.checked } }); toast('Permisos guardados'); } catch (x) { mal(x); pintaEquipo(); } };
$('fi').onsubmit = async e => { e.preventDefault(); const f = $('fi').elements, n = f.nombre.value.trim(); e.submitter.disabled = true; try { const d = await Nana.hace({ a: 'invita', nombre: n, permisos: { ventas: f.ventas.checked, costos: f.costos.checked, borrar: f.borrar.checked } }); $('iv').close(); muestraEnlace('Invitación para ' + n, 'Envíasela solo a esa persona. Sirve una vez y vence en 7 días.', raiz() + '#invita-' + d.codigo); } catch (x) { mal(x); } e.submitter.disabled = false; };
$('clave').onclick = () => confirma('Cambiar mi clave', 'Escribirás una nueva y se cerrará tu sesión en los demás equipos.', 'Continuar', async () => { const d = await Nana.pide({ a: 'clave', id: yo.id }); location.hash = 'clave-' + d.codigo; });
let hechoAj = false;
const pintaAjustes = () => {
  if (!cargado || !jefa() || hechoAj) return; hechoAj = true; const c = (k, t, x = '') => `<label>${t}<input name="${k}" ${x}></label>`;
  $('ajustes').innerHTML = `<h2>Ajustes de la tienda</h2><form id="fa">${c('whatsapp', 'WhatsApp para recibir pedidos', 'inputmode="tel" placeholder="987654321"')}${c('instagram', 'Instagram', 'placeholder="@nanaimport"')}<label>Cómo comprar (un paso por línea)<textarea name="pasos" rows="4"></textarea></label><label>Apariencia del catálogo<select name="tema"><option value="nana">Nana Import</option><option value="rojo">Rojo</option><option value="navidad">Navidad</option></select></label>${c('contacto', 'Contacto en el PDF y al pie de la web')}${c('extra', 'Línea final de cada texto (opcional)')}${c('extraNavidad', 'Línea extra, solo con la apariencia Navidad')}${c('moneda', 'Símbolo de precio')}<label class="ck"><input type="checkbox" name="desc">Incluir la descripción en los textos</label><button class="p">Guardar ajustes</button></form>`;
  const f = $('fa').elements, K = ['whatsapp', 'instagram', 'pasos', 'tema', 'contacto', 'extra', 'extraNavidad', 'moneda']; for (const k of K) f[k].value = cfg[k]; f.desc.checked = cfg.desc;
  $('fa').onsubmit = async e => {
    e.preventDefault(); const d = { ...cfg }; for (const k of K) d[k] = f[k].value.trim(); d.desc = f.desc.checked; d.whatsapp = d.whatsapp.replace(/\D/g, ''); if (/^9\d{8}$/.test(d.whatsapp)) d.whatsapp = '51' + d.whatsapp;
    e.submitter.disabled = true; try { await Nana.hace({ a: 'ajustes', datos: d }); toast('Ajustes guardados'); } catch (x) { mal(x); } e.submitter.disabled = false;
  };
};
$('salir').onclick = Nana.sale; $('enlace').onclick = () => enlaza(Nana.publico, 'Catálogo Nana Import'); $('ver').href = Nana.publico;

// ---------- catálogo en páginas ----------
let paginas = [], turno = 0;
const crear = async L => {
  const yoT = ++turno, t = Hojas.T[$('tema').value], n = +$('porhoja').value; crear.L = L; Hojas.usa(cfg); $('hojas').replaceChildren(); $('pdf').disabled = true; $('hop').textContent = 'Armando las páginas'; if (!$('ho').open) $('ho').showModal();
  try {
    await Promise.all(Hojas.FUENTES.map(f => document.fonts.load(f))).catch(() => {}); const bl = [], mete = async c => bl.push(await new Promise(r => c.toBlob(r, 'image/jpeg', .92))), im = i => Hojas.imagenDe(Nana.foto(i.foto));
    if (L.length > 1) { await mete(Hojas.portada(t, await Hojas.imagenDe('../logo.png'), await Promise.all(L.slice(0, 2).map(im)))); if (cfg.pasos.trim()) await mete(Hojas.pasos(t)); }
    for (let k = 0; k < L.length; k += n) { $('hop').textContent = `Armando ${Math.min(k + n, L.length)} de ${L.length} productos`; await mete(await Hojas.hoja(t, L.slice(k, k + n))); if (yoT !== turno) return; }
    if (yoT !== turno) return; paginas.forEach(p => URL.revokeObjectURL(p.url)); paginas = bl.map(b => ({ b, url: URL.createObjectURL(b) }));
    paginas.forEach((p, k) => { const d = document.createElement('div'), m = new Image(), b = document.createElement('button'); m.src = p.url; m.alt = 'Página ' + (k + 1); b.textContent = 'Guardar página ' + (k + 1); b.onclick = () => entrega([new File([p.b], `nana-import-${k + 1}.jpg`, { type: 'image/jpeg' })]); d.append(m, b); $('hojas').append(d); });
    const f = L.filter(i => falta(i).length).length; $('hop').textContent = (f ? `Ojo: ${f} ${f === 1 ? 'producto no tiene' : 'productos no tienen'} talla, precio o marca. ` : '') + 'Guarda las páginas y envíalas por WhatsApp.'; $('pdf').disabled = false;
  } catch { if (yoT === turno) $('hop').textContent = 'No se pudo armar el catálogo porque una foto no cargó. Revisa tu conexión e intenta otra vez.'; }
};
$('hacer').onclick = () => crear(elegidos()); $('todo').onclick = () => crear(items.filter(i => i.estado === 'disponible' && !i.oculto)); $('ho').onclose = () => { turno++; }; $('tema').onchange = $('porhoja').onchange = () => crear(crear.L);
$('pdf').onclick = async () => {
  const b = $('pdf'); b.disabled = true;
  try {
    if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'jspdf.umd.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const { W, H } = Hojas, d = new jspdf.jsPDF({ unit: 'px', format: [W, H], hotfixes: ['px_scaling'] });
    for (const [n, p] of paginas.entries()) { if (n) d.addPage([W, H]); d.addImage(new Uint8Array(await p.b.arrayBuffer()), 'JPEG', 0, 0, W, H); }
    await entrega([new File([d.output('blob')], 'catalogo-nana-import.pdf', { type: 'application/pdf' })]);
  } catch { toast('No se pudo crear el PDF. Guarda las páginas una por una.'); }
  b.disabled = false;
};

// ---------- instalar y arrancar ----------
let ins; const ios = /iP(hone|ad)/.test(navigator.userAgent) && !navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ins = e; $('instala').hidden = false; }); addEventListener('appinstalled', () => $('instala').hidden = true);
$('instala').hidden = !ios; $('instala').onclick = () => ins ? ins.prompt() : aviso('En Safari toca el botón Compartir y elige “Agregar a inicio”.');
navigator.serviceWorker?.register('../sw.js').catch(() => {});
function pinta() {
  $('pie').hidden = !sel.size || donde !== 'productos'; ({ inicio: pintaInicio, productos: pintaProductos, ventas: pintaVentas, mas: () => { pintaEquipo(); pintaAjustes(); } })[donde]();
}
const primera = () => {
  $('tema').value = cfg.tema; const h = location.hash; if (h === '#compartido') abreBuzon().catch(() => {}); if (h === '#subir') { history.replaceState(null, '', location.pathname); abreSubir(); } if (h === '#ventas') ir('ventas');
};
ir('inicio');
Nana.empieza(d => {
  yo = d.yo; items = d.prendas; ventas = d.ventas; equipo = d.equipo; actividad = d.actividad; cfg = { ...BASE, ...d.ajustes }; if (!Hojas.T[cfg.tema]) cfg.tema = 'nana'; Hojas.usa(cfg);
  const ids = new Set(items.map(i => i.id)); for (const k of sel) if (!ids.has(k)) sel.delete(k);
  for (const k of ['marca', 'categoria']) $('l-' + k).replaceChildren(...[...new Set(items.map(i => i[k]).filter(Boolean))].sort().map(v => new Option(v, v)));
  const p = !cargado; cargado = true; $('nmas').textContent = jefa() ? 'Equipo' : 'Cuenta'; pinta(); if (p) primera();
}, aviso);
}
