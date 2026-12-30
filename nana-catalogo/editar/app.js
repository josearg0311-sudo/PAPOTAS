{
const $ = id => document.getElementById(id), todos = (q, e = document) => [...e.querySelectorAll(q)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const BASE = { extra: '', extraNavidad: 'Incluye bolsita navideña ❄️🎄', moneda: 'S/.', contacto: '', whatsapp: '', instagram: '', pasos: '', desc: false, tema: 'nana', porHoja: 3 };
let cfg = { ...BASE }, yo = null, items = [], ventas = null, movs = null, sabeLeer = false, equipo = null, actividad = null, papelera = null, pedidos = null, cargado = false, abierto = null, filtro = 'activo';
const sel = new Set(), cards = new Map();
const jefa = () => yo?.rol === 'principal', puede = k => jefa() || yo?.permisos?.[k] === true;

// ---------- utilidades ----------
let tt;
const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3500); };
const aviso = m => { $('aviso').hidden = !m; $('aviso').textContent = m || ''; };
// caja.nuevo = html: cambia solo lo distinto y conserva lo demás, así las fotos no parpadean cuando llega un dato
const iguala = (v, n) => {
  if (v.nodeType !== 1) { if (v.nodeValue !== n.nodeValue) v.nodeValue = n.nodeValue; return; }
  for (const x of [...v.attributes]) if (!n.hasAttribute(x.name) && !(v.tagName === 'DETAILS' && x.name === 'open')) v.removeAttribute(x.name);
  for (const x of n.attributes) if (v.getAttribute(x.name) !== x.value) v.setAttribute(x.name, x.value);
  empareja(v, n); if (v.tagName === 'OPTION') v.selected = n.hasAttribute('selected'); if (v.tagName === 'INPUT') { v.value = n.value; v.checked = n.checked; } if (v.tagName === 'BUTTON') v.disabled = n.disabled;
};
const empareja = (v, n) => {
  const V = [...v.childNodes], N = [...n.childNodes];
  N.forEach((y, k) => { const x = V[k]; if (!x) v.append(y); else if (x.nodeType === y.nodeType && x.nodeName === y.nodeName && x.id === y.id) iguala(x, y); else x.replaceWith(y); });
  V.slice(N.length).forEach(x => x.remove());
};
Object.defineProperty(HTMLElement.prototype, 'nuevo', { set(h) { const t = document.createElement('template'); t.innerHTML = h; empareja(this, document.importNode(t.content, true)); } });
const ERR = { red: 'No hay conexión. Intenta otra vez.', permiso: 'No tienes permiso para hacer esto.', stock: 'No quedan tantas unidades de este producto.', lleno: 'Tu equipo ya llegó a 10 personas.', 'no existe': 'Eso ya no existe.', actual: 'La clave actual no coincide.', apartado: 'Hay unidades apartadas para un pedido. Entrégalo o cancélalo primero.', cambio: 'Otra persona ya cambió este pedido.', adelanto: 'El adelanto no puede ser mayor que la venta.', variante: 'Elige la talla o el color que vendes.', muchas: 'Son demasiadas combinaciones: 60 como máximo.', espera: 'Demasiados intentos. Espera 15 minutos.', corta: 'La clave necesita 8 letras o números como mínimo.', demas: 'Es más de lo que debe.' };
const mal = e => toast(e?.code === 'falta' ? `No alcanza el stock de ${e.producto}. Escríbele al cliente o cancela el pedido.` : ERR[e?.code] || 'No se pudo guardar. Intenta otra vez.');
const num = v => { const m = String(v ?? '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
const valor = p => p == null ? '' : cfg.moneda + (Number.isInteger(+p) ? +p : (+p).toFixed(2));
const grande = p => (p <= -0.5 ? '-' : '') + cfg.moneda + Math.round(Math.abs(p)).toLocaleString('es-PE');
const titulo = i => i.marca || i.prenda || 'Sin nombre';
const completo = i => [i.marca, i.prenda, i.color, i.talla && 'talla ' + i.talla].filter(Boolean).join(', ') || 'Sin nombre';
// Con nombre y precio ya se publica; tipo y talla ayudan, pero no frenan
const falta = i => [!i.marca && !i.prenda && 'nombre', i.precio == null && 'precio'].filter(Boolean);
const seVe = i => i.estado !== 'vendido' && !i.oculto && i.cantidad > 0 && i.precio != null && !!(i.marca || i.prenda);
const activo = i => i.estado !== 'vendido';
// Mensajes con las negritas de WhatsApp; lo que escribe la gente va sin esos signos para no romperlas
const limpio = s => String(s ?? '').replace(/[*_~`]/g, '').trim(), hola = n => `¡Hola${limpio(n) ? ', ' + limpio(n) : ''}! `;
const texto = i => {
  const PV = Promo.vivas(cfg.promos), pro = PV[i.categoria]; i = Promo.aplica(i, PV);
  const l = [`✨ *${limpio([i.marca, i.prenda].filter(Boolean).join(' ') || titulo(i))}* ✨`, ''];
  for (const [a, b] of Tipos.lista(i)) l.push(`• ${a}: ${b}`); if (l.length > 2) l.push('');
  if (i.precio != null) l.push(i.antes > i.precio ? `💰 *${valor(i.precio)}*  ~${valor(i.antes)}~` : `💰 *${valor(i.precio)}*`);
  if (pro && !Promo.suelto(pro)) l.push(`*${limpio(i.categoria)}:* ${Promo.largo(pro, cfg.moneda)}`);
  if (pro?.h) l.push(`⏳ Hasta el ${fecha(pro.h)}`);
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
// En la web propia, /p/… muestra la foto y el precio en el mensaje; en otra dirección se usa el enlace simple
const deProducto = id => Nana.publico + (/\.pages\.dev$/.test(location.hostname) ? 'p/' : '#p-') + id;
const enlaza = async (url, title, text) => {
  if (tactil && navigator.share) { try { return await navigator.share({ title, url, ...(text ? { text } : {}) }); } catch (e) { if (e.name === 'AbortError') return; } }
  copia(url, 'Enlace copiado');
};
const confirma = (t, p, si, fn, no) => {
  $('co-no').hidden = !no; if (no) { $('co-no').textContent = no[0]; $('co-no').onclick = () => { $('co').close(); no[1](); }; }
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
// WhatsApp en computadora cambia los emojis de un enlace por «�»: en estos mensajes no van, tampoco los que escriba la gente
const sinEmoji = m => m.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]+ ?/gu, '').replace(/ +$/gm, '').trim();
const wa = (t, m) => { let n = String(t).replace(/\D/g, ''); if (/^9\d{8}$/.test(n)) n = '51' + n; return `https://wa.me/${n}?text=${encodeURIComponent(sinEmoji(m))}`; };

// ---------- secciones ----------
let deudas = null, vistas = {}; // vistas: veces que se abrió cada producto en 30 días
let donde = 'inicio', pes = 'perfil', ves = 'pedidos';
const ir = s => {
  donde = s; for (const x of ['inicio', 'productos', 'ventas', 'mas']) $('s-' + x).hidden = x !== s;
  todos('[data-ir]').forEach(b => b.dataset.ir === s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scrollTo(0, 0); pinta(); Atras.sync();
};
document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) { if (b.dataset.f) filtro = b.dataset.f; if (b.dataset.p) pes = b.dataset.p; if (b.dataset.v) ves = b.dataset.v; ir(b.dataset.ir); } if (e.target.closest('[data-cierra]')) Atras.cierra(e.target.closest('dialog')); });
Atras.capa(() => donde !== 'inicio', () => ir('inicio'));
todos('dialog').forEach(d => d.addEventListener('mousedown', e => { if (e.target === d && !d.querySelector('form')) d.close(); }));

// Si hay algo escrito sin guardar, se pregunta antes de cerrar
const comoEsta = d => d.id === 'wn' || d.id === 'pg' ? JSON.stringify(todos('li input', d).map(x => x.value)) : d.id === 'ed' ? JSON.stringify(leeForm()) : JSON.stringify([...new FormData(d.querySelector('form'))].filter(x => typeof x[1] === 'string')) + (d.id === 'mo' ? movC : d.id === 'pf' ? pfNueva?.u || pfFoto : '');
for (const k of ['ed', 've', 'pn', 'mo', 'pf', 'fl', 'wn', 'pg', 'nd', 'cb', 'sp', 'dz', 'gr']) {
  const d = $(k); d.addEventListener('abierto', () => d.base = comoEsta(d));
  d.addEventListener('cancel', e => {
    if (e.target !== d || comoEsta(d) === d.base) return; e.preventDefault();
    confirma('¿Guardar los cambios?', 'Todavía no guardas lo que escribiste.', 'Guardar', async () => { $('co').close(); const f = d.querySelector('form'); f.requestSubmit(f.querySelector('button.p:not([type=button])')); }, ['Salir sin guardar', () => {
      const i = k === 'ed' && items.find(x => x.id === abierto); if (i) for (const f of fotosEd) if (![i.foto, ...(i.fotos || [])].includes(f)) Nana.pide({ a: 'borrafoto', id: f }).catch(() => {});
      d.close();
    }]);
  });
}

// ---------- inicio ----------
let diasPd = 30; try { diasPd = +localStorage.getItem('nana-parados') || 30; } catch {}
const parado = i => i.estado === 'disponible' && Date.now() - i.creado > diasPd * 864e5, parados = () => items.filter(parado).sort((a, b) => a.creado - b.creado);
const ganancia = L => L.reduce((a, v) => a + (v.costo == null ? 0 : (v.precio - v.costo) * v.unidades), 0), suma = L => L.reduce((a, v) => a + v.precio * v.unidades, 0);
const deMes = (n = 0) => { const h = new Date(), a = new Date(h.getFullYear(), h.getMonth() - n, 1), b = new Date(h.getFullYear(), h.getMonth() - n + 1, 1); return (ventas || []).filter(v => new Date(v.fecha) >= a && new Date(v.fecha) < b); };
const deMesMov = (n = 0) => { const h = new Date(), k = dia(new Date(h.getFullYear(), h.getMonth() - n, 1)).slice(0, 7); return (movs || []).filter(m => m.fecha.startsWith(k)); };
// Lo que entra de una venta, sin el adelanto que ya se había anotado como ingreso
const neto = v => v.precio * v.unidades - (+v.anotado || 0);
const caja = n => { const v = deMes(n), m = deMesMov(n), t = q => m.filter(x => x.tipo === q).reduce((a, x) => a + x.monto, 0); return { v, m, entra: v.reduce((a, x) => a + neto(x), 0) + t('ingreso'), sale: t('gasto') }; };
const pintaInicio = () => {
  if (!cargado) return;
  $('hola').textContent = 'Hola, ' + yo.nombre; const A = items.filter(activo), F = A.filter(i => falta(i).length), S = items.filter(i => i.estado === 'separado'), hoy = dia(Date.now()), N = [];
  if (ventas) { const c = caja(0); N.push([grande(c.entra - c.sale), 'queda este mes'], [grande(c.entra), 'ingresos'], [grande(c.sale), 'gastos']); }
  const P = [], nue = (pedidos || []).filter(p => p.estado === 'nuevo'), porEn = (pedidos || []).filter(p => p.estado === 'confirmado').length;
  if (nue.length) P.push([nue.length === 1 ? `Pedido nuevo de ${nue[0].nombre}` : `${nue.length} pedidos nuevos`, 'Confírmalo para apartar los productos.', '<button data-ir="ventas" data-v="pedidos">Ver</button>']); if (porEn) P.push([`${porEn} por entregar`, porEn === 1 ? 'Pedido confirmado.' : 'Pedidos confirmados.', '<button data-ir="ventas" data-v="pedidos">Ver</button>']);
  const rev = (pedidos || []).filter(porRevisar); if (rev.length) P.unshift([rev.length === 1 ? `${rev[0].nombre} mandó su captura` : `${rev.length} pagos por revisar`, 'Ya está separado. Revisa que el dinero llegó.', '<button data-ir="ventas" data-v="pedidos">Ver</button>']);
  for (const s of equipo?.solicitudes || []) P.push([`${s.nombre} creó su perfil`, 'Quiere entrar a tu equipo.', '<button data-ir="mas" data-p="equipo">Revisar</button>']);
  if (yo.rescate === false) P.push(['Guarda tu código de recuperación', 'Es la forma de volver a entrar si olvidas tu clave.', '<button data-rescate>Crear</button>']);
  if (!items.length) P.push(['Sube tus primeras fotos', 'Puedes elegir varias a la vez.', '']);
  if (puede('ventas') && cfg.whatsapp && !cfg.pagos?.length) P.push(['Agrega tu Yape, Plin o cuentas', 'El cliente los ve al terminar su pedido.', '<button data-pagos>Agregar</button>']);
  const DD = ventas ? clientas().filter(c => c.debe > 0) : []; if (DD.length) P.push([`Te deben ${valor(plata(DD.reduce((a, c) => a + c.debe, 0)))}`, DD.length === 1 ? DD[0].nombre : `${DD.length} clientes`, '<button data-ir="ventas" data-v="clientas">Ver</button>']);
  const VM = A.filter(i => vistas[i.id]).sort((a, b) => vistas[b.id] - vistas[a.id]).slice(0, 5);
  for (const i of S.filter(i => i.separado?.hasta).sort((a, b) => a.separado.hasta.localeCompare(b.separado.hasta)).slice(0, 5)) P.push([completo(i), `${esc(i.separado.clienta || 'Separado')}${i.separado.hasta < hoy ? ', venció el ' : ', hasta el '}${fecha(i.separado.hasta)}`, `<button data-abre="${i.id}">Ver</button>`]);
  const viejos = parados().length; if (viejos) P.push([`${viejos} con más de ${diasPd} días sin venderse`, 'Pásalos a una sección o rebájalos.', '<button data-parados>Ver</button>']);
  if (ventas && tactil && ['falta', 'instala'].includes(Avisos.estado())) P.push(['Activa los avisos de pedidos', 'Tu celular te avisa cuando llega uno, aunque la app esté cerrada.', '<button data-avisar>Activar</button>']);
  const T = (c, at, d, n, k) => `<button ${at} style="--c:${c}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${n}${k ? `<b class="nb">${k}</b>` : ''}</button>`;
  $('resumen').nuevo = `<div class="sube"><button data-h="subir"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Subir productos</button>${puede('ventas') && !cfg.whatsapp ? '<button data-wa class="wsp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.300-4A8 8 0 1 1 8.300 18.900z"/></svg>Agregar WhatsApp para el catálogo</button>' : ''}${F.length ? `<button data-h="llena">Completar ${F.length === 1 ? '1 producto' : F.length + ' productos'}</button>` : ''}</div>${ventas ? `<div class="acc">${T('#ccefdc', 'data-ir="productos" data-f="disponible"', 'M3 12V4h8l10 10-8 8zM7.500 8.500h.01', 'Vender')}${T('#cfe2ff', 'data-ir="ventas" data-v="pedidos"', 'M5 9h14l1 11H4zM8.500 9V7a3.500 3.500 0 0 1 7 0v2', 'Pedidos', nue.length)}${T('#ffd0da', 'data-mov="gasto"', 'M12 4v14M6 12l6 6 6-6', 'Gasto')}${T('#e5d8ff', 'data-mov="ingreso"', 'M12 20V6M6 12l6-6 6 6', 'Ingreso')}</div>` : ''}${N.length ? `<div class="caja"><div class="nums">${N.map(([a, b]) => `<div><b>${esc(a)}</b><span>${b}</span></div>`).join('')}</div></div>` : ''}<div class="par"><div><h2>Pendientes</h2>${P.length ? `<ul class="li">${P.map(([a, b, c]) => `<li><div><b>${esc(a)}</b><p class="m">${b}</p></div>${c}</li>`).join('')}</ul>` : '<p class="m">Todo al día.</p>'}${actividad?.length ? `<details><summary>Lo último que hizo tu equipo</summary><ul class="li">${actividad.slice(0, 20).map(a => `<li><div>${esc(a.quien)} ${esc(a.que)}<p class="m">${cuando(a.cuando)}</p></div></li>`).join('')}</ul></details>` : ''}${VM.length ? `<h2 style="margin-top:26px">Lo más visto del mes</h2><ul class="li">${VM.map(i => `<li><img src="${Nana.foto(i.foto, true)}" crossorigin loading="lazy" alt=""><div><b>${esc(titulo(i))}</b><p class="m">${vistas[i.id]} ${vistas[i.id] === 1 ? 'vista' : 'vistas'}</p></div><button data-abre="${i.id}">Ver</button></li>`).join('')}</ul>` : ''}</div><div>${ventas ? '<h2>Ventas de los últimos 14 días</h2><div id="graf"></div>' : ''}</div></div>`;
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
const FILTROS = { activo: ['Todos', activo], disponible: ['Disponibles', i => i.estado === 'disponible'], falta: ['Por completar', i => activo(i) && falta(i).length > 0], separado: ['Separados', i => i.estado === 'separado'], oferta: ['Con descuento', i => activo(i) && i.antes > i.precio], agotado: ['Agotados', i => i.estado === 'agotado'], oculto: ['Ocultos', i => activo(i) && i.oculto], viejo: ['Parados', i => parado(i)], vendido: ['Vendidos', i => i.estado === 'vendido'] };
const visibles = () => {
  const q = $('busca').value.trim().toLowerCase().split(/\s+/).filter(Boolean), o = $('orden').value;
  const L = items.filter(i => FILTROS[filtro][1](i) && q.every(p => [i.marca, i.prenda, i.categoria, Tipos.nombre(i.tipo), Tipos.lista(i).flat().join(' '), i.descripcion, i.separado?.clienta].join(' ').toLowerCase().includes(p)));
  return L.sort({ nuevo: (a, b) => b.creado - a.creado, viejo: (a, b) => a.creado - b.creado, menor: (a, b) => (a.precio ?? 1e9) - (b.precio ?? 1e9), mayor: (a, b) => (b.precio ?? -1) - (a.precio ?? -1), vistos: (a, b) => (vistas[b.id] || 0) - (vistas[a.id] || 0) || b.creado - a.creado }[o]);
};
const TONO = { activo: '#fdeef1', disponible: '#ccefdc', falta: '#fff0ab', separado: '#e5d8ff', oferta: '#ffd0da', agotado: '#ffc2b0', oculto: '#ebe6e8', viejo: '#ffe0b0', vendido: '#cfe2ff' };
const historias = es => items.length ? Object.entries(FILTROS).map(([k, [n, f]]) => [k, n, items.filter(f).length]).filter(([k, , c]) => c || es(k)).map(([k, n, c]) => `<button data-filtro="${k}" aria-pressed="${es(k)}" style="--c:${TONO[k]}">${n}<b>${c}</b></button>`).join('') : '';
// Se pintan de 60 en 60 mientras se baja, para que el celular no se ponga lento
const LAPIZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>';
let tope = 60; const desdeCero = () => { tope = 60; pintaProductos(); };
new IntersectionObserver(e => { if (e[0].isIntersecting && tope < visibles().length) { tope += 60; pintaProductos(); } }, { rootMargin: '900px' }).observe($('fin'));
const pintaProductos = () => {
  const h = historias(k => k === filtro), sc = $('filtros').scrollLeft; if ($('filtros').dataset.h !== h) { $('filtros').dataset.h = h; $('filtros').innerHTML = h; $('filtros').scrollLeft = sc; }
  const todas = visibles(), ver = todas.slice(0, tope), ids = new Set(ver.map(i => i.id)), g = $('grid');
  for (const [id, c] of cards) if (!ids.has(id)) { c.el.remove(); if (!items.some(i => i.id === id)) cards.delete(id); }
  ver.forEach((i, n) => {
    const clave = JSON.stringify([i, sel.has(i.id), cfg.moneda, yo, vistas[i.id]]); let c = cards.get(i.id);
    if (!c) {
      c = { el: document.createElement('article') }; cards.set(i.id, c); c.el.dataset.id = i.id;
      c.el.innerHTML = '<div class="f"><button data-a="abre"><img loading="lazy" alt="" crossorigin></button><span class="e"></span><label><input type="checkbox" data-a="sel"></label></div><div class="info"></div><div class="ac"></div>';
    }
    if (c.clave !== clave) {
      c.clave = clave; const x = falta(i), q = s => c.el.querySelector(s);
      c.el.className = `c ${(seVe(i) && i.estado !== 'agotado') || falta(i).length && activo(i) && !i.oculto ? '' : 'gris'} ${sel.has(i.id) ? 'sel' : ''}`;
      q('.info').innerHTML = `<h3>${esc(titulo(i))}</h3>${i.marca && i.prenda ? `<p>${esc(i.prenda)}</p>` : ''}<p class="m">${esc([Tipos.corta(i), i.cantidad > 1 && i.cantidad + ' unidades', i.apartado && `${i.apartado} en pedidos`, vistas[i.id] && `${vistas[i.id]} ${vistas[i.id] === 1 ? 'vista' : 'vistas'}`].filter(Boolean).join(', '))}</p>` + (i.precio != null ? `<button class="v" data-a="rapido" aria-label="Cambiar precio de ${esc(completo(i))}, ${esc(valor(i.precio))}">${esc(valor(i.precio))}${LAPIZ}</button>` : '') + (x.length && activo(i) ? `<p class="falta">Falta ${x.join(', ')}</p>` : '');
      const b = (x.length && activo(i) ? '<button class="p" data-a="llena">Completar</button>' : i.estado === 'agotado' ? '<button data-a="vuelve">Ya hay stock</button>' : !activo(i) ? '<button data-a="vuelve">Volver a ofrecer</button>' : puede('ventas') ? '<button data-a="vende">Vender</button>' : '<button data-a="manda">Compartir</button>') + '<button class="r" data-a="rapido" aria-label="Más opciones"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/></svg></button>';
      if (c.b !== b) { c.b = b; q('.ac').innerHTML = b; }
      if (c.foto !== i.foto) { c.foto = i.foto; q('img').src = Nana.foto(i.foto, true); }
      q('.f button').setAttribute('aria-label', 'Abrir ' + completo(i)); const ck = q('.f input'); ck.checked = sel.has(i.id); ck.setAttribute('aria-label', 'Elegir ' + completo(i));
            const e = i.estado === 'vendido' ? 'Vendido' : i.oculto ? 'Oculto' : i.estado === 'agotado' ? 'Agotado' : i.estado === 'separado' ? 'Separado' + (i.separado?.clienta ? ' por ' + i.separado.clienta : '') : i.destacado ? 'En portada' : ''; q('.e').hidden = !e; q('.e').textContent = e;
    }
    if (g.children[n] !== c.el) g.insertBefore(c.el, g.children[n] || null);
  });
  $('vacio').hidden = ver.length > 0 || !cargado; $('vacio').innerHTML = items.length ? '<h2>Nada por aquí</h2><p>Cambia el filtro o la búsqueda.</p>' : '<h2>Aún no hay productos</h2><p>Toca Subir y elige las fotos que te llegaron.</p>';
  $('todo').disabled = !items.some(i => i.estado === 'disponible'); $('nsel').textContent = sel.size === 1 ? '1 elegido' : `${sel.size} elegidos`; $('borrar').textContent = sel.size > 1 ? `Eliminar ${sel.size}` : 'Eliminar';
};
$('filtros').onclick = e => { const b = e.target.closest('[data-filtro]'); if (b) { filtro = b.dataset.filtro; tope = 60; pinta(); } };
$('resumen').addEventListener('click', e => { const h = e.target.closest('[data-h]')?.dataset.h; if (h === 'subir') abreSubir(); if (h === 'llena') completa(items.filter(FILTROS.falta[1]).slice(0, 60)); });
$('grid').onclick = async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const i = items.find(x => x.id === b.closest('article').dataset.id), a = b.dataset.a; if (!i) return;
  if (a === 'sel') { b.checked ? sel.add(i.id) : sel.delete(i.id); pinta(); }
  if (a === 'abre') abre(i);
  if (a === 'llena') completa([i]);
  if (a === 'vende') vender(i);
  if (a === 'manda') manda([i], true);
  if (a === 'rapido') rapido(i);
  if (a === 'vuelve' && i.variantes?.length && !i.cantidad) { abre(i); $('e-var').scrollIntoView({ block: 'center' }); toast('Pon cuántas hay de cada una y toca Guardar'); }
  else if (a === 'vuelve') try { await Nana.hace({ a: 'cambia', id: i.id, datos: { estado: 'disponible', separado: null, cantidad: Math.max(1, i.cantidad) } }); toast('Otra vez disponible'); } catch (x) { mal(x); }
};
// Lo de todos los días sin abrir la ficha: precio, agotado, portada, ocultar
let qkI = null;
const rapido = i => {
  qkI = i.id; $('qk-f').src = Nana.foto(i.foto, true); $('qk-t').textContent = completo(i); $('qk-p').value = i.precio ?? ''; const v = activo(i);
  $('qk-dz').hidden = !v || i.precio == null; $('qk-dz').lastChild.textContent = i.antes > i.precio ? `Descuento: ${rebajado(i)}% menos` : 'Poner descuento'; $('qk-gr').hidden = !v; $('qk-gr').lastChild.textContent = i.categoria ? `Sección: ${i.categoria}` : 'Poner en una sección'; $('qk-se').hidden = !v || i.estado === 'agotado'; $('qk-se').lastChild.textContent = i.estado === 'separado' ? `Separado${i.separado?.clienta ? ' por ' + i.separado.clienta : ''}` : 'Separado por cliente'; $('qk-ag').hidden = !v; $('qk-ag').lastChild.textContent = i.estado === 'agotado' ? 'Ya hay stock' : 'Marcar agotado'; $('qk-de').lastChild.textContent = i.destacado ? 'Quitar de la portada' : 'Poner en la portada'; $('qk-oc').lastChild.textContent = i.oculto ? 'Mostrar en el catálogo' : 'Ocultar del catálogo';
  $('qk-de').hidden = $('qk-oc').hidden = !v; $('qk-en').hidden = !seVe(i) && !(i.estado === 'agotado' && !i.oculto && i.precio != null); $('qk-bo').hidden = !puede('borrar'); $('qk').showModal();
};
const qkHace = async (datos, msj) => { const B = todos('#qk button'); B.forEach(b => b.disabled = true); try { await Nana.hace({ a: 'cambia', id: qkI, datos }); $('qk').close(); toast(msj); } catch (e) { mal(e); } B.forEach(b => b.disabled = false); };
$('qk-fo').onsubmit = e => { e.preventDefault(); const p = num($('qk-p').value); if (p == null) return toast('Escribe el precio'); qkHace({ precio: p }, 'Precio cambiado'); };
$('qk').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'), i = items.find(x => x.id === qkI), q = b?.dataset.q; if (!q || !i) return;
  if (q === 'agotado' && i.estado !== 'agotado') { const ya = () => qkHace({ estado: 'agotado', separado: null }, 'Marcado como agotado'); return i.estado === 'separado' ? confirma('Marcar agotado', `Está separado${i.separado?.clienta ? ' para ' + i.separado.clienta : ''}. Si lo marcas agotado se borra esa separación.`, 'Marcar agotado', ya) : ya(); }
  if (q === 'portada') return qkHace({ destacado: !i.destacado }, i.destacado ? 'Ya no está en la portada' : 'Está en la portada');
  if (q === 'oculta') return qkHace({ oculto: !i.oculto }, i.oculto ? 'Los clientes ya lo ven' : 'Oculto para los clientes');
  $('qk').close(); if (q === 'separa') return separa(i); if (q === 'descuento') return descuenta([i]); if (q === 'grupo') return agrupa([i]);
  if (q === 'agotado') document.querySelector(`#grid article[data-id="${i.id}"] [data-a=vuelve]`)?.click();
  if (q === 'comparte') manda([i], true); if (q === 'enlace') enlaza(deProducto(i.id), completo(i), `✨ *${limpio([i.marca, i.prenda].filter(Boolean).join(' '))}*\n💰 *${valor(i.precio)}*\n\nMíralo y pídelo aquí 👇\n`); if (q === 'edita') abre(i); if (q === 'borra') borraUno(i);
});
$('busca').oninput = $('orden').onchange = desdeCero;
$('nada').onclick = () => { sel.clear(); pinta(); }; $('todas').onclick = () => { visibles().forEach(i => sel.add(i.id)); pinta(); };
const elegidos = () => items.filter(i => sel.has(i.id)).sort((a, b) => a.creado - b.creado);
$('copiar').onclick = () => copia(elegidos().map(texto).join('\n\n')); $('mandar').onclick = () => manda(elegidos());
$('csvp').onclick = () => { const c = puede('costos'); csv('productos-nana-import.csv', ['Tipo', 'Marca', 'Producto', 'Categoría', 'Color', 'Talla', 'Unidades por talla y color', 'Otras especificaciones', 'Precio', 'Precio anterior', ...(c ? ['Costo'] : []), 'Unidades', 'Estado', 'Separado por', 'Subido'], items.map(i => [Tipos.nombre(i.tipo), i.marca, i.prenda, i.categoria, i.color, i.talla, (i.variantes || []).map(v => `${[v.t, v.c].filter(Boolean).join(' ')}: ${v.n}`).join(', '), (i.specs || []).map(x => x.join(': ')).join(', '), i.precio, i.antes, ...(c ? [i.costo] : []), i.cantidad, i.estado, i.separado?.clienta, dia(i.creado)])); };
$('descontar').onclick = () => descuenta(elegidos()); $('agrupar').onclick = () => agrupa(elegidos()); $('cambiar').onclick = () => { $('fl').reset(); $('lot').textContent = `Cambiar ${sel.size} ${sel.size === 1 ? 'producto' : 'productos'}`; $('lo').showModal(); };
$('borrar').onclick = () => {
  const L = elegidos(), n = L.length, uno = n === 1, v = L.filter(i => i.estado === 'disponible' || i.estado === 'separado').length; if (!n) return;
  confirma(uno ? 'Eliminar 1 producto' : `Eliminar ${n} productos`, `${uno ? 'Pasa' : 'Pasan'} a la papelera, en Perfil. Ahí ${uno ? 'lo' : 'los'} puedes recuperar por 30 días.${v ? ` Ojo: ${v} ${v === 1 ? 'todavía está disponible o separado' : 'todavía están disponibles o separados'}.` : ''}`, 'Eliminar', async () => {
    let k = 0, mala; await aLaVez(L, async i => {
      try { await Nana.pide({ a: 'borra', id: i.id }); } catch (e) { mala = e; return; }
      sel.delete(i.id); $('co-si').textContent = `Eliminando ${++k} de ${n}`;
    });
    await Nana.trae(); pinta(); if (mala) aviso(`Se eliminaron ${k} de ${n}. Los demás siguen elegidos para que lo intentes otra vez.`); else toast(`${k} ${k === 1 ? 'producto eliminado' : 'productos eliminados'}, también del catálogo`);
  });
};
$('fl').elements.tipo.append(...Object.entries(Tipos.T).map(([k, t]) => new Option(t.n, k)));
$('fl').onsubmit = async e => {
  e.preventDefault(); const f = $('fl').elements, d = {}, s = f.pct.value.trim(); for (const k of ['tipo', 'categoria', 'marca', 'estado']) if (f[k].value.trim()) d[k] = f[k].value.trim(); if (f.oculto.value) d.oculto = f.oculto.value === '1';
  if (d.estado === 'disponible' || d.estado === 'agotado') d.separado = null;
  const pct = s ? Number(s.replace(/[%\s]/g, '').replace(',', '.')) : 0; if (Number.isNaN(pct) || pct < -90 || pct > 300) return toast('Escribe un porcentaje entre -90 y 300');
  if (!pct && !Object.keys(d).length) return toast('Llena al menos un cambio');
  e.submitter.disabled = true; try { for (const ids = [...sel]; ids.length;) { const p = ids.splice(0, 200); await Nana.pide({ a: 'varios', ids: p, datos: d, ...(pct ? { pct } : {}) }); p.forEach(x => sel.delete(x)); } await Nana.trae(); $('lo').close(); sel.clear(); pinta(); toast('Cambios guardados'); } catch (x) { mal(x); } e.submitter.disabled = false;
};

// ---------- subir ----------
// Saca los datos de un mensaje como «Adidas ✨ / Talla S / S/.89» o «Freidora Ninja / Voltaje: 110 V». Si trae varios precios no adivina.
const leeMensaje = t => {
  const o = {}, L = [...t.matchAll(/s\/\.?\s*(\d+(?:[.,]\d{1,2})?)/gi)].map(m => m[1]), p = new Set(L).size === 1 ? L[0] : ''; if (p) o.precio = num(p);
  const tipo = Tipos.adivina(t); if (tipo) o.tipo = tipo; if (L.length > 1) return o;
  const g = t.match(/(?:talla|tama[ñn]o)\s*:?\s*([^\n,]+?)(?=\s*(?:s\/|[\n,]|$))/i); if (g) o.talla = g[1].trim().slice(0, 60);
  const gs = t.match(/tallas?\s*:?\s*((?:XXL|XL|XS|S|M|L|\d{2})(?![\w/.])(?:\s*(?:,|\by\b)\s*(?:XXL|XL|XS|S|M|L|\d{2})(?![\w/.]))+)/i), cs = t.match(/colores\s*:?\s*([^\n]+?)(?=[,.\s]*(?:tallas?\b|s\/|\n|$))/i), une = s => Tipos.parte(s.replace(/\s+y\s+/gi, ',')).join(', ').slice(0, 300); if (gs) o.talla = une(gs[1]).toUpperCase();
  const c = t.match(/color\s*:?\s*([^\n,]+)/i); if (cs) o.color = une(cs[1]); else if (c) o.color = c[1].trim().slice(0, 80);
  const m = t.split(/[\n,]/)[0].replace(/[^\p{L}\p{N}&'. -]/gu, '').trim(); if (m && !/talla|tama|color|incluye|precio|^hola|^s\b/i.test(m)) { if (m.length <= 20 && !/\d{2}/.test(m) && !Tipos.adivina(m)) o.marca = m; else if (m.length <= 120) o.prenda = m; }
  const V = Tipos.cruza(Tipos.parte(o.talla), Tipos.parte(o.color), () => 1); if (V.length && V.length <= 60) o.variantes = V;
  o.specs = [...t.matchAll(/^[^\p{L}\n]*(\p{L}[\p{L} ]{2,28}?)\s*:\s*([^\n]{1,120})$/gmu)].map(x => [x[1][0].toUpperCase() + x[1].slice(1).toLowerCase(), x[2].trim()]).filter(x => !/^(tallas?|tama[ñn]o|color(es)?|precio|marca|producto)/i.test(x[0])).slice(0, 12);
  return o;
};
// Hace varias tareas a la vez, cuatro como máximo
const aLaVez = (L, f) => { let k = 0; return Promise.all([...Array(4)].map(async () => { while (k < L.length) { const n = k++; await f(L[n], n); } })); };
let subiendo = false, buzon = [];
const prepara = async (f, lado = 1400) => { const u = URL.createObjectURL(f); try { return await Hojas.aJpeg(await Hojas.imagen(u), lado); } finally { URL.revokeObjectURL(u); } };
const subir = async lista => {
  const fs = [...lista].filter(f => f.type.startsWith('image/') || !f.type); if (!fs.length || subiendo) return;
  if (!yo) return toast('Primero entra con tu usuario');
  subiendo = true; const datos = leeMensaje($('nota').value), junto = $('junto').checked && fs.length > 1, ids = []; let malas = 0, n = 0, codigo = ''; const nuevos = [], hora = Date.now();
  const crea = async (foto, fotos = [], k = 0) => { const id = crypto.randomUUID(); await Nana.pide({ a: 'crea', id, datos: { foto, fotos, estado: 'disponible', creado: hora - k, ...datos } }); nuevos[k] = id; };
  $('txtsube').textContent = `Subiendo ${fs.length} ${fs.length === 1 ? 'foto' : 'fotos'}`;
  await aLaVez(fs, async (f, k) => {
    let id;
    try { id = await Nana.sube(await prepara(f)); if (junto) ids[k] = id; else await crea(id, [], k); }
    catch (e) { malas++; codigo = e?.code || ''; if (id && !junto) Nana.pide({ a: 'borrafoto', id }).catch(() => {}); }
    $('txtsube').textContent = `Subidas ${++n} de ${fs.length}`;
  });
  const L = ids.filter(Boolean);
  if (junto && L.length) try { for (let k = 0; k < L.length; k += 6) await crea(L[k], L.slice(k + 1, k + 6), k); } catch { malas = fs.length; L.forEach(id => Nana.pide({ a: 'borrafoto', id }).catch(() => {})); }
  subiendo = false; $('txtsube').textContent = 'Elegir fotos'; $('fotos').value = $('camara').value = ''; buzon = []; $('llegaron').hidden = true; await Nana.trae();
  if (malas) aviso(codigo === 'red' ? `${malas} sin subir porque se fue la conexión. Vuelve a elegirlas.` : `${malas} ${malas === 1 ? 'foto no se pudo' : 'fotos no se pudieron'} subir. Prueba con JPG o PNG.`);
  else { aviso(''); $('nota').value = ''; $('junto').checked = false; }
  if (malas < fs.length) { $('su').close(); filtro = 'activo'; ir('productos'); completa(nuevos.map(id => items.find(i => i.id === id)).filter(Boolean)); }
};
const abreSubir = () => { if (!$('su').open) $('su').showModal(); };
$('bsubir').onclick = abreSubir; $('fotos').onchange = $('camara').onchange = e => subir(e.target.files);
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length && yo) { abreSubir(); subir(e.dataTransfer.files); } });
addEventListener('paste', e => { if (e.clipboardData?.files.length && yo && !$('ed').open) { abreSubir(); subir(e.clipboardData.files); } });
const abreBuzon = async () => {
  const c = await caches.open('nana-buzon'), F = [];
  for (const k of await c.keys()) { const r = await c.match(k); if (k.url.endsWith('texto')) $('nota').value = await r.text(); else F.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nombre') || '') || 'foto', { type: r.headers.get('content-type') })); await c.delete(k); }
  history.replaceState(null, '', location.pathname); if (!F.length) return; if (Chat.esChat(F)) { $('nota').value = ''; return abreChat(F); } buzon = F; const b = document.createElement('button'); b.className = 'p gde'; b.style.width = '100%';
  b.textContent = `Subir ${F.length === 1 ? 'la foto que compartiste' : `las ${F.length} fotos que compartiste`}`; b.onclick = () => subir(buzon); $('llegaron').replaceChildren(b); $('llegaron').hidden = false; abreSubir();
};

// ---------- traer del grupo de WhatsApp ----------
let chat = null, vistosCh = new Set(), subeCh = false; try { vistosCh = new Set(JSON.parse(localStorage.getItem('nana-chat-vistos') || '[]')); } catch {}
const anotaCh = L => { for (const p of L) vistosCh.add(marcaCh(p)); try { localStorage.setItem('nana-chat-vistos', JSON.stringify([...vistosCh].slice(-4000))); } catch {} };
// Las secciones las crea el equipo; las que ya tengan productos también cuentan
const secciones = () => { const L = [...(cfg.secciones || [])]; for (const i of items) if (i.categoria && !L.includes(i.categoria)) L.push(i.categoria); return L; };
// Si el mensaje nombra una de esas secciones, el producto va ahí: «Precio liquidación» con «Liquidación», «2 x 1» con «2x1»
const palabras = s => ` ${llana(s).replace(/(\d)\s*x\s*(?=\d)/g, '$1x').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
const seccionDe = t => { const p = palabras(t); return secciones().find(s => palabras(s).trim() && p.includes(palabras(s))) || ''; };
// Miniatura de 24 x 24 para comparar cómo se ven dos fotos, aunque WhatsApp haya cambiado el archivo
const minis24 = new Map(), mini24 = async (k, saca) => {
  if (minis24.has(k)) return minis24.get(k); let v = null;
  try { const b = await createImageBitmap(await saca(), { resizeWidth: 24, resizeHeight: 24, resizeQuality: 'high' }), c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close(); v = x.getImageData(0, 0, 24, 24).data; } catch { return null; }
  minis24.set(k, v); return v;
};
const igualFoto = (a, b) => { if (!a || !b) return false; let s = 0; for (let k = 0; k < a.length; k++) s += Math.abs(a[k] - b[k]); return s / 1728 < 4; };
let vezCh = 0, buscaCh = false;
const repetidos = async () => {
  const v = ++vezCh, L = enCh().filter(p => p.rep === undefined), I = [...items]; if (!L.length) { buscaCh = false; return cuentaCh(); } buscaCh = true; cuentaCh();
  const A = [], B = []; await aLaVez(I, async (i, k) => { A[k] = await mini24('i' + i.foto, async () => { const r = await fetch(Nana.foto(i.foto, true)); if (!r.ok) throw 0; return r.blob(); }); });
  await aLaVez(L, async (p, k) => { B[k] = await mini24(p.id, p.fotos[0].saca); }); if (v !== vezCh) return;
  // Contra lo ya subido y contra lo más nuevo del mismo chat
  const T = enCh(); L.forEach((p, k) => { const es = f => I.findIndex((i, j) => f(i) && (i.id === p.id || igualFoto(B[k], A[j]))), a = es(activo), n = a < 0 ? es(() => true) : a, o = n < 0 && T.slice(0, T.indexOf(p)).find(x => !x.rep && igualFoto(B[k], minis24.get(x.id))); p.repI = a < 0 ? '' : I[a].id; p.rep = n >= 0 && a < 0 ? 'Se parece a uno que ya vendiste' : n >= 0 ? `${suyo(p) ? 'Lo volvieron a publicar' : 'Parece repetido'}: ya lo tienes${I[n].precio != null ? ' a ' + valor(I[n].precio) : ''}` : o ? 'Parece repetido en este mismo chat' : ''; if (p.rep) p.va = false; });
  buscaCh = false; pintaCh(false);
};
const datosCh = p => {
  const { t, antes } = Chat.ordena(p.texto), d = leeMensaje(t); if (antes > d.precio) d.antes = antes; if (d.specs) d.specs = d.specs.filter(x => !/s\/\.?\s*\d/i.test(x[1]));
  const s = seccionDe(p.texto); if (s) d.categoria = s;
  if (!d.tipo && Tipos.parte(d.talla).some(x => /^(XXL|XL|XS|S|M|L)$/i.test(x))) d.tipo = 'ropa'; return d;
};
const filaCh = f => { const d = datosCh(f); return { ...f, id: f.fotos[0].id, d, marca: d.marca || '', prenda: d.prenda || '', precio: d.precio ?? '', talla: d.talla || '', va: d.precio != null }; };
const abreChat = async archivos => {
  if (subeCh) return; if (!yo) return toast('Primero entra con tu usuario'); const b = $('ch-b'), antes = b.textContent; b.textContent = 'Leyendo el chat'; abreSubir();
  try {
    const r = await Chat.lee(archivos); chat?.L.forEach(p => p.url && URL.revokeObjectURL(p.url));
    if (!r.L.length) throw { code: r.faltan ? 'sinfotos' : 'vacio' }; chat = { ...r, L: r.L.map(filaCh) };
    $('ch-v').checked = $('ch-o').checked = false; { const S = secciones(); $('ch-gl').hidden = !S.length; $('ch-g').replaceChildren(new Option('La que nombre el mensaje', ''), ...S.map(s => new Option(s, 's:' + s)), new Option('Ninguna', '-')); } $('ch-d').value = '3'; $('su').close(); pintaCh(); $('ch').showModal(); $('ch').scrollTop = 0;
  } catch (e) { toast({ sintexto: 'Ese archivo no es un chat exportado de WhatsApp.', sinfotos: 'El chat vino sin fotos. Expórtalo otra vez con «Incluir archivos».', vacio: 'No encontré fotos en ese chat.', enorme: 'El chat es demasiado grande. Exporta uno más corto.' }[e?.code] || 'No se pudo leer el chat. Expórtalo otra vez.'); }
  b.textContent = antes; $('ch-f').value = '';
};
// Un repetido puede traer otro precio: se ofrece cambiarlo en el producto que ya está, sin subirlo de nuevo
const suyo = p => items.find(i => i.id === p.id), marcaCh = p => suyo(p) ? `${p.id}:${p.hora}` : p.id;
const cambioCh = p => { const i = suyo(p), v = num(p.d.precio); return !!i && activo(i) && p.hora > i.creado && v != null && v !== +i.precio && !vistosCh.has(marcaCh(p)); };
const otroPrecio = p => { const i = p.rep && p.repI && items.find(x => x.id === p.repI), v = num(p.precio); return i && activo(i) && v != null && v !== +i.precio ? { i, v } : null; };
const ponPrecios = async L => { const bien = []; let malo = null; await aLaVez(L, async p => { const o = otroPrecio(p); if (!o) return; try { await Nana.pide({ a: 'cambia', id: o.i.id, datos: { precio: o.v, antes: o.v < o.i.precio ? Math.max(+o.i.antes || 0, +o.i.precio) : null } }); bien.push(p); } catch (x) { malo = x; } }); anotaCh(bien); await Nana.trae(); pintaCh(); if (malo) mal(malo); else toast(bien.length === 1 ? 'Precio cambiado' : `${bien.length} precios cambiados`); };
const yaCh = p => vistosCh.has(p.id) || items.some(i => i.id === p.id);
const enCh = () => { const n = +$('ch-d').value, desde = n ? chat.fin - n * 864e5 : 0; return chat.L.filter(p => p.hora >= desde && (cambioCh(p) || !yaCh(p) || $('ch-v').checked && !items.some(i => i.id === p.id))); };
const cuentaCh = () => {
  const L = enCh(), n = L.filter(p => p.va && !suyo(p)).length; $('ch-ok').textContent = buscaCh ? 'Buscando repetidos' : n ? `Subir ${n} ${n === 1 ? 'producto' : 'productos'}` : 'Elige qué subir'; $('ch-ok').disabled = !n || subeCh || buscaCh;
  $('ch-t').hidden = L.every(p => p.rep); $('ch-t').textContent = L.every(p => p.va || p.rep) ? 'Quitar todos' : 'Elegir todos';
};
const mira1 = new IntersectionObserver(V => { for (const v of V) if (v.isIntersecting) { mira1.unobserve(v.target); const p = chat?.L.find(x => x.id === v.target.closest('li')?.dataset.id); if (p) (p.url ? Promise.resolve() : p.fotos[0].saca().then(b => { p.url = URL.createObjectURL(b); })).then(() => { v.target.src = p.url; }).catch(() => {}); } }, { rootMargin: '600px' });
const pintaCh = (busca = true) => {
  const L = enCh(), n = +$('ch-d').value, desde = n ? chat.fin - n * 864e5 : 0, viejos = chat.L.filter(p => p.hora >= desde && vistosCh.has(p.id) && !items.some(i => i.id === p.id)).length, subidos = chat.L.filter(p => p.hora >= desde && items.some(i => i.id === p.id)).length;
  $('ch-vl').hidden = !viejos; $('ch-vl').lastChild.textContent = `Mostrar también ${viejos} que ya habías revisado`; const sin = L.filter(p => p.precio === '' && !p.rep).length, rep = L.filter(p => p.rep).length;
  $('ch-m').textContent = [L.length > rep ? `${L.length - rep} ${L.length - rep === 1 ? 'producto nuevo' : 'productos nuevos'}.` : 'No hay productos nuevos en esos días.', rep ? `${rep} ${rep === 1 ? 'parece repetido y quedó sin marcar' : 'parecen repetidos y quedaron sin marcar'}.` : '', subidos ? `${subidos} ya ${subidos === 1 ? 'estaba subido' : 'estaban subidos'}.` : '', sin ? `${sin} sin precio claro: revísalos y márcalos tú.` : '', chat.faltan ? `${chat.faltan} ${chat.faltan === 1 ? 'mensaje vino' : 'mensajes vinieron'} sin su foto o archivo.` : ''].filter(Boolean).join(' ');
  $('ch-l').innerHTML = L.map((p, k) => { const c = (n, r, v, x = '') => `<input data-k="${n}" aria-label="${r} del producto ${k + 1}" placeholder="${r}" value="${esc(v)}" ${x}>`; return `<li data-id="${p.id}" class="${p.va ? '' : 'no'}"><label class="ck"><input type="checkbox" data-va ${suyo(p) ? 'disabled' : ''} aria-label="Subir el producto ${k + 1}" ${p.va ? 'checked' : ''}></label><img alt="Foto ${k + 1}"><div>${c('marca', 'Marca', p.marca, 'maxlength="60"')}${c('prenda', 'Nombre', p.prenda, 'maxlength="120"')}<div class="libre">${c('precio', 'Precio', p.precio, 'inputmode="decimal"')}${c('talla', 'Talla', p.talla, 'maxlength="300"')}</div><p class="m">${esc([new Date(p.hora).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }), p.d.categoria, p.d.color, p.d.antes ? `antes ${valor(p.d.antes)}` : '', p.fotos.length > 1 ? `${p.fotos.length} fotos` : ''].filter(Boolean).join(', '))}</p>${p.rep ? `<p class="falta">${esc(p.rep)}</p>` : ''}${otroPrecio(p) ? `<button type="button" class="p" data-cp>Cambiar a ${esc(valor(num(p.precio)))}</button><button type="button" data-dp>Dejarlo como está</button>` : ''}${p.fotos.length > 1 ? '<button type="button" data-sep>Son productos distintos</button>' : ''}</div></li>`; }).join('');
  todos('#ch-l img').forEach(x => mira1.observe(x)); cuentaCh(); pintaOP(); if (busca) repetidos();
};
const deCh = e => chat?.L.find(p => p.id === e.target.closest('li')?.dataset.id);
$('ch-f').onchange = e => { if (e.target.files.length) abreChat([...e.target.files]); }; $('ch-d').onchange = $('ch-v').onchange = () => pintaCh();
$('ch-t').onclick = () => { const L = enCh(), v = !L.every(p => p.va || p.rep); L.forEach(p => { p.va = v && !p.rep; }); pintaCh(); };
$('ch-l').oninput = e => { const p = deCh(e); if (!p) return; if ('va' in e.target.dataset) p.va = e.target.checked; else { p[e.target.dataset.k] = e.target.value; if (e.target.dataset.k === 'precio') { p.va = !p.rep && num(e.target.value) != null; const cp = e.target.closest('li').querySelector('[data-cp]'), o = otroPrecio(p); if (cp) { cp.hidden = !o; if (o) cp.textContent = `Cambiar a ${valor(o.v)}`; } pintaOP(); e.target.closest('li').querySelector('[data-va]').checked = p.va; } } e.target.closest('li').classList.toggle('no', !p.va); cuentaCh(); };
const pintaOP = () => { const n = enCh().filter(otroPrecio).length; $('ch-pr').hidden = n < 2; $('ch-pr').textContent = `Cambiar ${n} precios`; };
$('ch-pr').onclick = () => { const L = enCh().filter(otroPrecio); confirma(`Cambiar ${L.length} precios`, L.slice(0, 12).map(p => { const o = otroPrecio(p); return `${titulo(o.i)}: de ${valor(o.i.precio)} a ${valor(o.v)}`; }).join('. ') + (L.length > 12 ? `, y ${L.length - 12} más` : '') + '.', 'Cambiar', () => ponPrecios(L)); };
$('ch-l').onclick = async e => {
  const cp = e.target.closest('[data-cp]'); if (cp) { cp.disabled = true; return ponPrecios([deCh(e)]); } if (e.target.closest('[data-dp]')) { anotaCh([deCh(e)]); return pintaCh(); }
  if (!e.target.closest('[data-sep]')) return; const p = deCh(e), k = chat.L.indexOf(p); chat.L.splice(k + 1, 0, ...p.fotos.splice(1).map(f => filaCh({ fotos: [f], texto: '', hora: p.hora, quien: p.quien }))); pintaCh(); };
// Arma lo que se guarda: si corrigieron la talla, el stock por talla se rehace
const fichaCh = p => {
  const d = { ...p.d, marca: p.marca.trim(), prenda: p.prenda.trim(), precio: num(p.precio), talla: p.talla.trim() }; const g = $('ch-g').value; if (g) d.categoria = g === '-' ? '' : g.slice(2); if (!d.tipo) d.tipo = Tipos.adivina(d.prenda); if (!(d.antes > d.precio)) delete d.antes;
  if (d.talla !== (p.d.talla || '')) { const V = Tipos.cruza(Tipos.parte(d.talla), Tipos.parte(d.color), () => 1); if (V.length && V.length <= 60) d.variantes = V; else delete d.variantes; }
  return d;
};
$('ch-fo').onsubmit = async e => {
  e.preventDefault(); if (subeCh) return; const T = enCh(), L = T.filter(p => p.va && !suyo(p)), no = T.filter(p => !p.va || suyo(p)), oculto = $('ch-o').checked; if (!L.length) return;
  const raro = L.find(p => num(p.precio) == null || !(p.marca.trim() || p.prenda.trim())); if (raro) { toast('A uno marcado le falta el precio o el nombre.'); document.querySelector(`#ch-l [data-id="${raro.id}"]`)?.scrollIntoView({ block: 'center' }); return; }
  subeCh = true; $('ch-fo').inert = true; let n = 0, codigo = ''; const bien = [], di = () => { $('ch-ok').textContent = `Subidos ${n} de ${L.length}`; }; di();
  await aLaVez(L, async (p, k) => {
    const ids = [];
    try {
      for (const f of p.fotos) ids.push(await Nana.sube(await prepara(await f.saca())));
      const datos = { ...fichaCh(p), foto: ids[0], fotos: ids.slice(1), estado: 'disponible', oculto, creado: Date.now() - k }; await Nana.pide({ a: 'crea', id: p.id, datos }).catch(x => { if (!papelera?.some(i => i.id === p.id)) throw x; return Nana.pide({ a: 'crea', id: crypto.randomUUID(), datos }); }); bien.push(p); n++; di();
    } catch (x) { codigo = x?.code || ''; if (codigo !== 'red') ids.forEach(id => Nana.pide({ a: 'borrafoto', id }).catch(() => {})); }
  });
  subeCh = false; $('ch-fo').inert = false; anotaCh(bien); await Nana.trae(); const mal = L.length - bien.length;
  if (mal) { pintaCh(); toast(codigo === 'red' ? `Se fue la conexión: ${mal} sin subir. Toca subir otra vez.` : `${mal} no se pudieron subir. Toca subir otra vez.`); return; }
  anotaCh(no); $('ch').close(); filtro = oculto ? 'oculto' : 'activo'; ir('productos'); toast(`${bien.length} ${bien.length === 1 ? 'producto subido' : 'productos subidos'}`);
};

// ---------- editar ----------
const TXT = ['marca', 'prenda', 'categoria', 'descripcion'], DIN = ['precio', 'antes', 'costo'];
let edI = null, cuantas = new Map(), fotosEd = [], elegida = 0, tipoEd = '', filas = []; const E = $('fe').elements;
// Los campos cambian según el tipo; lo ya escrito se conserva aunque se cambie de tipo
const VAR = ['talla', 'color'], tiene = (s, o) => Tipos.parte(s).some(x => x.toLowerCase() === o.toLowerCase());
const campo = (k, v, op = []) => { const n = k === 'color' ? 'Color' : k === 'talla' ? 'Talla' : k; return `<div class="esp ${op.length ? 't' : ''}"><label>${esc(n)}<input data-s="${esc(k)}" value="${esc(v)}" maxlength="${VAR.includes(k) ? 300 : 160}" ${VAR.includes(k) ? `placeholder="${k === 'talla' ? 'Una o varias: S, M, L' : 'Uno o varios: Negro, Rojo'}"` : ''}></label>${op.length ? `<div class="op">${op.map(o => `<button type="button" data-v="${esc(o)}" aria-pressed="${VAR.includes(k) ? tiene(v, o) : o === v}">${esc(o)}</button>`).join('')}</div>` : ''}</div>`; };
const libre = (a = '', b = '') => `<div class="libre t"><label>Especificación<input data-l maxlength="40" value="${esc(a)}" placeholder="Pantalla"></label><label>Detalle<input data-d maxlength="160" value="${esc(b)}" placeholder="6.7 pulgadas"></label></div>`;
const leeSpecs = () => {
  const o = { color: '', talla: '', specs: [] };
  for (const x of todos('#specs [data-s]')) { const v = x.value.trim(), k = x.dataset.s; if (k === 'color' || k === 'talla') o[k] = v; else if (v) o.specs.push([k, v]); }
  for (const x of todos('#specs .libre')) { const a = x.querySelector('[data-l]').value.trim(), b = x.querySelector('[data-d]').value.trim(); if (a && b) o.specs.push([a, b]); } return o;
};
const pintaSpecs = d => {
  $('e-mas').before($('e-var')); // se saca antes de volver a pintar y se pone justo debajo de talla y color
  $('e-tipos').innerHTML = Object.entries(Tipos.T).map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="${k === tipoEd}">${t.n}</button>`).join('');
  const C = Tipos.T[tipoEd]?.c || [], q = [...(d.specs || [])], usa = k => { if (k === 'color' || k === 'talla') return d[k] || ''; const n = q.findIndex(x => x[0].toLowerCase() === k.toLowerCase()); return n < 0 ? '' : q.splice(n, 1)[0][1]; };
  const L = C.map(([k, op]) => campo(k, usa(k), op)); for (const k of ['color', 'talla']) if (d[k] && !C.some(c => c[0] === k)) L.push(campo(k, d[k]));
  $('specs').innerHTML = L.join('') + q.map(([a, b]) => libre(a, b)).join('');
  todos('#specs [data-s="talla"], #specs [data-s="color"]').at(-1)?.closest('.esp').after($('e-var'));
};
$('e-tipos').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const d = leeSpecs(); tipoEd = b.dataset.t; pintaSpecs(d); };
$('specs').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const c = b.closest('.esp'), i = c.querySelector('input'); const v = b.dataset.v;
  if (VAR.includes(i.dataset.s)) { // se pueden marcar varias; las tallas conocidas quedan en su orden
    const O = todos('[data-v]', c).map(x => x.dataset.v), n = x => { const k = O.indexOf(x); return k < 0 ? 99 : k; }; let L = Tipos.parte(i.value); L = tiene(i.value, v) ? L.filter(x => x.toLowerCase() !== v.toLowerCase()) : [...L, v]; if (i.dataset.s === 'talla') L.sort((a, b) => n(a) - n(b)); i.value = L.join(', ');
  } else i.value = i.value === v ? '' : v; i.dispatchEvent(new Event('input', { bubbles: true })); };
$('specs').oninput = e => { const c = e.target.closest('.esp'); if (c) todos('[data-v]', c).forEach(b => b.setAttribute('aria-pressed', VAR.includes(e.target.dataset.s) ? tiene(e.target.value, b.dataset.v) : b.dataset.v === e.target.value.trim())); if (VAR.includes(e.target.dataset.s)) pintaVar(); };
$('e-mas').onclick = () => { $('specs').insertAdjacentHTML('beforeend', libre()); todos('#specs [data-l]').at(-1).focus(); };
// Cuántas hay de cada talla y color. Aparece solo cuando hay más de una.
const clave = v => v.t.toLowerCase() + '\n' + v.c.toLowerCase(), apartadas = v => edI?.variantes?.find(x => clave(x) === clave(v))?.a || 0;
const leeVar = () => { const s = leeSpecs(); return Tipos.cruza(Tipos.parte(s.talla), Tipos.parte(s.color), v => cuantas.get(clave(v)) ?? 1); };
const pintaVar = () => {
  const V = leeVar(), C = [...new Set(V.map(v => v.c))], conT = V.some(v => v.t); $('e-var').hidden = !V.length; $('l-cant').hidden = V.length > 0; E.cantidad.disabled = V.length > 0; if (!V.length) { $('e-varl').innerHTML = ''; const s = leeSpecs(); if (edI?.variantes?.length) E.cantidad.value = cuantas.get(clave({ t: s.talla, c: s.color })) ?? 1; return; }
  $('e-vart').textContent = `${V.reduce((a, v) => a + v.n, 0)} en total`;
  $('e-varl').innerHTML = C.map(c => `${conT && C.length > 1 ? `<h3>${esc(c)}</h3>` : ''}<ul>${V.map((v, k) => v.c !== c ? '' : `<li data-k="${k}"><b>${esc(conT ? v.t : v.c)}</b>${apartadas(v) ? `<small>${apartadas(v)} en pedidos</small>` : ''}<span class="can"><button type="button" data-d="-1" aria-label="Quitar una de ${esc(v.t + ' ' + v.c)}">${ICO.menos}</button><input inputmode="numeric" maxlength="4" value="${v.n}" aria-label="Unidades de ${esc(v.t + ' ' + v.c)}"><button type="button" data-d="1" aria-label="Agregar una de ${esc(v.t + ' ' + v.c)}">${ICO.mas}</button></span></li>`).join('')}</ul>`).join('');
};
const ICO = { menos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>', mas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' };
const ponVar = (li, n) => { const v = leeVar()[+li.dataset.k]; cuantas.set(clave(v), Math.min(9999, Math.max(0, n))); $('e-vart').textContent = `${leeVar().reduce((a, x) => a + x.n, 0)} en total`; };
$('e-varl').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const li = b.closest('li'), i = li.querySelector('input'), n = Math.min(9999, Math.max(0, (parseInt(i.value) || 0) + +b.dataset.d)); i.value = n; ponVar(li, n); };
$('e-varl').oninput = e => ponVar(e.target.closest('li'), parseInt(e.target.value) || 0); $('e-varl').onfocusin = e => { if (e.target.matches('input')) e.target.select(); };
const leeForm = () => {
  const o = {}; for (const k of TXT) o[k] = E[k].value.trim(); for (const k of DIN) o[k] = num(E[k].value);
  o.estado = E.estado.value; o.cantidad = Math.max(0, Math.round(+E.cantidad.value || 0)); if (o.estado !== 'vendido' && !o.cantidad) o.cantidad = 1; o.destacado = E.destacado.checked; o.oculto = E.oculto.checked;
  o.separado = o.estado === 'separado' ? { clienta: E.s_clienta.value.trim(), telefono: E.s_telefono.value.trim(), adelanto: num(E.s_adelanto.value), hasta: E.s_hasta.value } : null;
  Object.assign(o, leeSpecs()); o.tipo = tipoEd; o.foto = fotosEd[0]; o.fotos = fotosEd.slice(1);
  o.variantes = leeVar().map(v => ({ ...v, a: apartadas(v) }));
  if (o.variantes.length) { // sin ninguna unidad queda agotado, y vuelve a ofrecerse cuando le ponen
    o.talla = [...new Set(o.variantes.map(v => v.t))].filter(Boolean).join(', '); o.color = [...new Set(o.variantes.map(v => v.c))].filter(Boolean).join(', '); o.cantidad = o.variantes.reduce((a, v) => a + v.n, 0);
    if (!o.cantidad && o.estado === 'disponible') o.estado = 'agotado'; else if (o.cantidad && edI && !edI.cantidad && o.estado === edI.estado && o.estado !== 'separado') o.estado = 'disponible';
  } if (!puede('costos')) delete o.costo; return o;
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
// Lee la foto y propone los datos. Solo llena lo que está vacío; nada se guarda hasta que la vendedora lo acepta.
const leidas = new Map();
const lee = f => { if (!leidas.has(f)) { const p = Nana.pide({ a: 'lee', id: f }); leidas.set(f, p); p.catch(() => leidas.delete(f)); } return leidas.get(f); };
const llenaConFoto = async () => {
  const id = abierto, f = fotosEd[0], b = $('e-leer'), msg = $('e-lmsg'); b.disabled = true; msg.textContent = 'Leyendo la foto. Puedes ir escribiendo el precio.';
  let d, x; try { d = await lee(f); } catch (e) { x = e; }
  if (abierto !== id || !$('ed').open) return; b.disabled = false;
  if (!d) { msg.textContent = x.code === 'tope' ? 'Ya se leyeron muchas fotos hoy. Llena los datos a mano.' : 'No pude leer la foto. Intenta otra vez o llena los datos a mano.'; return; }
  for (const k of ['marca', 'prenda', 'descripcion']) if (!E[k].value.trim()) E[k].value = d[k];
  const s = leeSpecs(); if (!tipoEd) tipoEd = d.tipo; if (!s.color) s.color = d.color;
  for (const e of d.specs) if (!s.specs.some(y => y[0].toLowerCase() === e[0].toLowerCase())) s.specs.push(e);
  const foco = document.activeElement?.dataset?.s; pintaSpecs(s); if (foco) document.querySelector(`#specs [data-s="${CSS.escape(foco)}"]`)?.focus();
  msg.textContent = 'Datos llenados con la foto. Revísalos y completa lo que falte.';
};
$('e-leer').onclick = llenaConFoto;
// Lista rápida: todas las fotos en una pantalla, con lo mínimo para publicar
const completa = L => {
  if (L.length < 2) { if (L[0]) { abre(L[0]); if (sabeLeer && (!L[0].prenda || !L[0].tipo)) llenaConFoto(); } return; }
  filas = L.map(i => ({ i, tipo: i.tipo || '', d: {} }));
  $('rat').textContent = `${L.length} productos`; $('ra-tipos').innerHTML = Object.entries(Tipos.T).map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="false">${t.n}</button>`).join('');
  $('ra-l').innerHTML = filas.map(({ i }, n) => `<li data-n="${n}"><img src="${Nana.foto(i.foto, true)}" crossorigin loading="lazy" alt="Foto ${n + 1}"><div><input data-k="prenda" maxlength="120" aria-label="Nombre del producto ${n + 1}" placeholder="Nombre" value="${esc(i.prenda)}"><div class="libre"><input data-k="precio" inputmode="decimal" aria-label="Precio del producto ${n + 1}" placeholder="Precio" value="${esc(i.precio ?? '')}"><input data-k="talla" maxlength="300" aria-label="Talla del producto ${n + 1}" placeholder="Talla o S, M, L" value="${esc(i.talla)}"></div><p class="m"></p><button type="button" data-mas>Más datos</button></div></li>`).join('');
  filas.forEach((_, n) => pintaFila(n)); $('ra-t').value = $('ra-c').textContent = $('ra-precio').value = $('ra-talla').value = ''; $('ra').showModal(); $('ra').scrollTop = 0;
  if (sabeLeer) aLaVez(filas.filter(f => !f.i.prenda || !f.tipo), async f => {
    const n = filas.indexOf(f); if (n < 0) return; f.leyendo = true; pintaFila(n);
    try { f.d = await lee(f.i.foto); if (!f.tipo) f.tipo = f.d.tipo; const c = campoFila(n, 'prenda'); if (filas[n] === f && !c.value.trim()) c.value = f.d.prenda; } catch {}
    f.leyendo = false; if (filas[n] === f) pintaFila(n);
  });
};
const campoFila = (n, k) => $('ra-l').children[n].querySelector(`[data-k="${k}"]`);
const pintaFila = n => { const f = filas[n], li = $('ra-l').children[n]; li.querySelector('.m').textContent = f.leyendo ? 'Leyendo la foto' : [Tipos.nombre(f.tipo), f.i.marca || f.d.marca, f.i.color || f.d.color].filter(Boolean).join(', '); campoFila(n, 'talla').hidden = !!f.tipo && !Tipos.conTalla(f.tipo); };
const guardaFilas = () => aLaVez(filas, async (f, n) => {
  const { i, d } = f, c = {}, v = k => campoFila(n, k).value.trim(), nombre = v('prenda'), precio = num(v('precio'));
  if (nombre !== i.prenda) c.prenda = nombre; if (precio !== i.precio) c.precio = precio; if (!campoFila(n, 'talla').hidden && v('talla') !== i.talla) {
    c.talla = v('talla'); const V = i.variantes || [], ya = x => V.find(y => y.t === x.t && y.c === x.c), L = Tipos.cruza(Tipos.parte(c.talla), V.length ? [...new Set(V.map(x => x.c))].filter(Boolean) : Tipos.parte(i.color), x => ya(x)?.n ?? (!V.length && x.t === i.talla ? i.cantidad : 1)); if (L.length > 60) throw { code: 'muchas' };
    if (L.length || V.length) c.variantes = L.map(x => ({ ...x, ...(ya(x) ? { de: ya(x).n } : {}) }));
  } if (f.tipo !== i.tipo) c.tipo = f.tipo;
  for (const k of ['marca', 'color', 'descripcion']) if (!i[k] && d[k]) c[k] = d[k]; if (!(i.specs || []).length && d.specs?.length) c.specs = d.specs;
  if (Object.keys(c).length) { await Nana.pide({ a: 'cambia', id: i.id, datos: c }); Object.assign(i, c); }
});
$('ra-tipos').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; todos('button', $('ra-tipos')).forEach(x => x.setAttribute('aria-pressed', x === b)); filas.forEach((f, n) => { f.tipo = b.dataset.t; f.puesto = true; pintaFila(n); }); };
// «Polo Adidas 86 S, M» en una sola línea: nombre, precio y tallas
const deUna = s => { const m = String(s).trim().match(/^(.+?)[\s,]+(?:s\/\.?\s*)?(\d+(?:[.,]\d{1,2})?)(?:\s*soles)?(?:[\s,]+(?:tallas?\s*:?\s*)?((?:(?:XXL|XL|XS|S|M|L|[2-4]\d)(?:[\s,]+|\s+y\s+|$))+))?$/i); return m ? { prenda: m[1].replace(/\s*s\/\.?$/i, '').trim(), precio: m[2], talla: Tipos.parte((m[3] || '').replace(/\s+y\s+|\s+/gi, ',')).join(', ').toUpperCase() } : { prenda: String(s).trim(), precio: '', talla: '' }; };
const llenaFila = (n, s, todo) => { const d = deUna(s), f = filas[n], P = campoFila(n, 'precio'), T = campoFila(n, 'talla'); if (!todo && (!d.precio || P.value.trim())) return; campoFila(n, 'prenda').value = d.prenda; if (d.precio) P.value = d.precio; if (d.talla) T.value = d.talla; if (!f.puesto && !f.i.tipo) f.tipo = Tipos.adivina(d.prenda); pintaFila(n); };
$('ra-t').oninput = () => { const L = $('ra-t').value.split('\n').slice(0, filas.length); L.forEach((s, n) => { if (s.trim()) llenaFila(n, s, true); }); const k = L.filter(s => s.trim()).length; $('ra-c').textContent = k ? `${k} de ${filas.length} llenados` : ''; };
$('ra-l').addEventListener('change', e => { if (e.target.dataset.k === 'prenda') llenaFila(+e.target.closest('li').dataset.n, e.target.value); });
$('ra-l').onkeydown = e => { if (e.key !== 'Enter' || !e.target.dataset.k) return; e.preventDefault(); const n = +e.target.closest('li').dataset.n; if (e.target.dataset.k === 'prenda') llenaFila(n, e.target.value); (filas[n + 1] ? campoFila(n + 1, 'prenda') : $('ra-ok')).focus(); };
for (const k of ['precio', 'talla']) $('ra-' + k).onchange = e => { const v = e.target.value.trim(); if (v) filas.forEach((_, n) => { const c = campoFila(n, k); if (!c.value.trim() && !c.hidden) c.value = v; }); };
// El tipo sale del nombre mientras se escribe, salvo que lo hayan elegido
$('ra-l').addEventListener('input', e => { if (e.target.dataset.k !== 'prenda') return; const n = +e.target.closest('li').dataset.n, f = filas[n]; if (f.puesto || f.i.tipo) return; f.tipo = Tipos.adivina(e.target.value); pintaFila(n); });
$('ra-l').onclick = async e => { const b = e.target.closest('[data-mas]'); if (!b) return; const n = +b.closest('li').dataset.n; b.disabled = true; try { await guardaFilas(); await Nana.trae(); abre(items.find(x => x.id === filas[n].i.id) || filas[n].i); } catch (x) { mal(x); } b.disabled = false; };
// Al cerrar también se guarda lo escrito, para no perderlo
$('ra').onclose = () => { guardaFilas().then(Nana.trae).catch(mal); };
$('fr').onsubmit = async e => { e.preventDefault(); const b = $('ra-ok'); b.disabled = true; try { await guardaFilas(); await Nana.trae(); $('ra').close(); const q = filas.filter(f => falta(items.find(x => x.id === f.i.id) || f.i).length).length; toast(q ? `Guardado. ${q} todavía ${q === 1 ? 'está incompleto' : 'están incompletos'}` : 'Listo, todos guardados'); } catch (x) { mal(x); } b.disabled = false; };
function abre(i) {
  $('e-det').open = i.estado === 'separado';
  $('e-lee').hidden = !sabeLeer; $('e-leer').disabled = false; $('e-lmsg').textContent = ''; tipoEd = i.tipo || ''; pintaSpecs(i); abierto = i.id; edI = i; cuantas = new Map((i.variantes || []).map(v => [clave(v), v.n])); if (!cuantas.size && (i.talla || i.color)) cuantas.set(clave({ t: i.talla, c: i.color }), i.cantidad); pintaVar(); const s = i.separado || {}; for (const k of [...TXT, ...DIN]) E[k].value = i[k] ?? ''; E.estado.value = i.estado; E.cantidad.value = i.cantidad; E.destacado.checked = i.destacado; E.oculto.checked = i.oculto;
  E.s_clienta.value = s.clienta ?? ''; E.s_telefono.value = s.telefono ?? ''; E.s_adelanto.value = s.adelanto ?? ''; E.s_hasta.value = s.hasta ?? '';
  todos('[data-costo]').forEach(x => x.hidden = !puede('costos')); $('e-borra').hidden = !puede('borrar'); $('e-vende').hidden = !puede('ventas') || !activo(i) || i.estado === 'agotado'; $('e-agota').hidden = !activo(i); $('e-agota').textContent = i.estado === 'agotado' ? 'Ya hay stock' : 'Marcar agotado';
  fotosEd = [i.foto, ...(i.fotos || [])]; elegida = 0; minis(); previa(); if (!$('ed').open) $('ed').showModal(); $('ed').scrollTop = 0; $('ed').base = comoEsta($('ed'));
}
$('fe').oninput = previa; $('ed').onclose = () => { abierto = null; };
// Solo se envía lo que cambió, para no pisar lo que otra persona del equipo edite a la vez
const guardaEd = async () => {
  const i = items.find(x => x.id === abierto); if (!i) throw { code: 'no existe' }; const antes = edI?.id === i.id ? edI : i, d = leeForm(), c = {}; if (d.variantes.length > 60) throw { code: 'muchas' }; const V = d.variantes; delete d.variantes; const orden = o => o && typeof o === 'object' && !Array.isArray(o) ? JSON.stringify([o.clienta, o.telefono, o.adelanto, o.hasta]) : JSON.stringify(o ?? null);
  for (const k in d) if (orden(d[k]) !== orden(antes[k])) c[k] = d[k];
  // «de» es la cantidad que se veía al abrir: el servidor aplica solo la diferencia
  const viejas = antes.variantes || [], de = v => viejas.find(x => x.t === v.t && x.c === v.c)?.n, igual = L => JSON.stringify(L.map(v => [v.t, v.c, v.n]));
  if (igual(V) !== igual(viejas)) c.variantes = V.map(v => ({ t: v.t, c: v.c, n: v.n, ...(de(v) != null ? { de: de(v) } : {}) })); if (V.length) { delete c.talla; delete c.color; delete c.cantidad; }
  if (Object.keys(c).length) await Nana.hace({ a: 'cambia', id: i.id, datos: c });
  for (const f of [i.foto, ...(i.fotos || [])]) if (!fotosEd.includes(f)) Nana.pide({ a: 'borrafoto', id: f }).catch(() => {});
  return items.find(x => x.id === i.id);
};
$('fe').onsubmit = async e => { e.preventDefault(); const b = e.submitter; if (b) b.disabled = true; try { const d = leeForm(), id = abierto; await guardaEd(); $('ed').close(); toast(falta(d).length ? 'Guardado. Todavía falta: ' + falta(d).join(', ') : 'Guardado');
    if ($('ra').open) { const n = filas.findIndex(f => f.i.id === id), x = n >= 0 && items.find(x => x.id === filas[n].i.id); if (x) { Object.assign(filas[n], { i: x, tipo: x.tipo }); for (const k of ['prenda', 'precio', 'talla']) campoFila(n, k).value = x[k] ?? ''; pintaFila(n); } } } catch (x) { mal(x); } if (b) b.disabled = false; };
$('e-vende').onclick = async () => { try { const i = await guardaEd(); $('ed').close(); vender(i); } catch (x) { mal(x); } };
$('e-manda').onclick = () => manda([{ ...items.find(x => x.id === abierto), ...leeForm() }], true); $('e-copia').onclick = () => copia(texto(leeForm()));
$('e-agota').onclick = () => { if (E.estado.value === 'agotado' && leeVar().length && !leeForm().cantidad) { $('e-var').scrollIntoView({ block: 'center' }); return toast('Pon cuántas hay de cada una y toca Guardar'); } E.estado.value = E.estado.value === 'agotado' ? 'disponible' : 'agotado'; previa(); $('fe').requestSubmit(); };
$('e-dup').onclick = async () => { try { const d = await Nana.hace({ a: 'crea', id: crypto.randomUUID(), datos: { ...leeForm(), talla: '', ...(leeVar().length ? { color: '' } : {}), variantes: [], cantidad: 1, estado: 'disponible', separado: null, destacado: false, creado: Date.now() } }); const n = items.find(x => x.id === d.id); if (n) { abre(n); toast('Copia creada. Cambia lo que sea distinto.'); } } catch (x) { mal(x); } };
const borraUno = i => confirma('Eliminar producto', `${completo(i)} pasa a la papelera, en Perfil. Ahí lo puedes recuperar por 30 días.`, 'Eliminar', async () => { await Nana.hace({ a: 'borra', id: i.id }); sel.delete(i.id); if ($('ed').open) $('ed').close(); toast('Eliminado, también del catálogo'); });
$('e-borra').onclick = () => { const i = items.find(x => x.id === abierto); if (i) borraUno(i); };

// ---------- ventas ----------
let vende = null, mes = 0; const V = $('fv').elements;
const vendeVar = () => items.find(x => x.id === vende)?.variantes?.[V.variante.value];
V.variante.onchange = () => { const v = vendeVar(); V.unidades.max = v ? Math.max(1, Tipos.libres(v)) : 1; if (+V.unidades.value > +V.unidades.max) V.unidades.value = V.unidades.max; };
const vender = i => {
  vende = i.id; $('fv').reset(); const O = (i.variantes || []).map((v, k) => [v, k]).filter(([v]) => Tipos.libres(v) > 0), hay = !!i.variantes?.length; $('ve-var').hidden = !hay; V.variante.required = hay; V.variante.disabled = !hay;
  V.variante.replaceChildren(...(O.length === 1 ? [] : [new Option('Elige', '')]), ...O.map(([v, k]) => new Option(`${[v.t, v.c].filter(Boolean).join(', ')} (${Tipos.libres(v) === 1 ? 'queda 1' : 'quedan ' + Tipos.libres(v)})`, k))); $('ve-n').textContent = hay ? titulo(i) + (i.marca && i.prenda ? ', ' + i.prenda : '') : completo(i) + (i.cantidad > 1 || i.apartado ? `. Quedan ${i.cantidad - i.apartado}${i.apartado ? ' sin apartar' : ''}.` : ''); V.precio.value = Promo.aplica(i, Promo.vivas(cfg.promos)).precio ?? ''; V.unidades.value = 1; V.unidades.max = Math.max(1, i.cantidad - (i.apartado || 0)); V.clienta.value = i.separado?.clienta || ''; V.telefono.value = i.separado?.telefono || ''; const ad = i.separado?.adelanto; V.anotado.value = ad && movs?.some(m => m.tipo === 'ingreso' && m.categoria === 'Adelanto' && +m.monto === +ad && Date.parse(m.creado) >= i.creado) ? ad : ''; V.nota.value = i.separado?.adelanto ? `Dejó adelanto de ${valor(i.separado.adelanto)}` : ''; if (hay) V.variante.onchange(); $('ve').showModal(); };
// La venta va primero; si la deuda no llega a guardarse, se avisa para anotarla a mano
const quedaDebiendo = async (monto, nombre, telefono, concepto) => { if (!monto) return true; try { await Nana.deuda('nueva', { id: crypto.randomUUID(), m: monto, nombre, telefono, concepto }); return true; } catch { confirma('Falta anotar la deuda', `La venta se guardó, pero la deuda de ${nombre} por ${valor(monto)} no.`, 'Anotar deuda', async () => { const f = $('nd-f').elements; $('nd-f').reset(); f.nombre.value = nombre; f.monto.value = monto; f.telefono.value = telefono || ''; f.concepto.value = concepto; setTimeout(() => $('nd').showModal()); }); return false; } };
$('fv').onsubmit = async e => {
  e.preventDefault(); const p = num(V.precio.value), w = vendeVar(), debe = plata(num(V.debe.value) || 0), n = V.clienta.value.trim(), it = items.find(x => x.id === vende), u = +V.unidades.value; if (p == null) return toast('Escribe el precio');
  if (debe && !n) { V.clienta.focus(); return toast('Escribe quién quedó debiendo'); } if (debe > plata(p * u)) return toast('Debe más que el total de la venta');
  const b = e.submitter; b.disabled = true;
  try { await Nana.hace({ a: 'vende', id: vende, datos: { ...(w ? { talla: w.t, color: w.c } : {}), precio: p, unidades: u, clienta: n, telefono: V.telefono.value, pago: V.pago.value, nota: V.nota.value, anotado: num(V.anotado.value) || 0 } }); $('ve').close(); if (await quedaDebiendo(debe, n, V.telefono.value, [it?.marca, it?.prenda].filter(Boolean).join(', '))) toast(debe ? 'Venta y deuda anotadas' : 'Venta registrada'); } catch (x) { mal(x); } b.disabled = false;
};
const CATM = { gasto: ['Mercadería', 'Envíos', 'Aduana e impuestos', 'Movilidad', 'Publicidad', 'Empaques', 'Otros'], ingreso: ['Adelanto', 'Envío cobrado', 'Capital', 'Otros'] }; let movT = 'gasto', movC = '';
const M = $('fm').elements, pintaCat = () => $('m-cat').innerHTML = CATM[movT].map(c => `<button type="button" data-c="${c}" aria-pressed="${c === movC}">${c}</button>`).join('');
document.addEventListener('click', e => { const b = e.target.closest('[data-mov]'); if (!b) return; movT = b.dataset.mov; movC = CATM[movT][0]; $('fm').reset(); M.fecha.value = dia(Date.now()); $('mot').textContent = movT === 'gasto' ? 'Anotar gasto' : 'Anotar ingreso'; pintaCat(); $('mo').showModal(); });
$('m-cat').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { movC = b.dataset.c; pintaCat(); } };
$('fm').onsubmit = async e => { e.preventDefault(); const m = num(M.monto.value); if (!m) return toast('Escribe el monto'); e.submitter.disabled = true; try { await Nana.hace({ a: 'mueve', datos: { tipo: movT, monto: m, categoria: movC, concepto: M.concepto.value, pago: M.pago.value, fecha: M.fecha.value } }); $('mo').close(); toast('Guardado'); } catch (x) { mal(x); } e.submitter.disabled = false; };
// ---------- pedidos ----------
const EST = { nuevo: 'Nuevo', confirmado: 'Por entregar', entregado: 'Entregado', cancelado: 'Cancelado' }; let pver = 'abierto', entrego = null;
// Descuentos: se calculan siempre sobre el precio normal, así cambiar de 10% a 20% no rebaja dos veces
const rebajado = i => Math.round((1 - i.precio / i.antes) * 100), normal = i => i.antes > i.precio ? +i.antes : +i.precio;
const conPct = (b, p) => { const x = b * (1 - p / 100); return b >= 10 ? Math.max(1, Math.round(x)) : Math.max(.1, Math.round(x * 10) / 10); };
let dzL = [];
const dzMira = () => {
  const f = $('dz-f').elements, u = dzL.length === 1 && dzL[0], p = num(f.pct.value), x = u ? num(f.precio.value) : null; for (const b of $('dz-c').children) b.setAttribute('aria-pressed', +b.dataset.d === p);
  $('dz-v').textContent = u && x ? x < normal(u) ? `Antes ${valor(normal(u))}, ahora ${valor(x)}` : `Tiene que ser menor que ${valor(normal(u))}` : p ? p < 1 || p > 90 ? 'Entre 1% y 90%' : `Por ejemplo, ${completo(dzL[0])}: antes ${valor(normal(dzL[0]))}, ahora ${valor(conPct(normal(dzL[0]), p))}` : '';
};
const descuenta = L => {
  dzL = L.filter(i => activo(i) && i.precio != null); if (!dzL.length) return toast('Primero ponles precio'); const u = dzL.length === 1 && dzL[0], f = $('dz-f').elements; $('dz-f').reset();
  $('dz-n').textContent = u ? `${completo(u)}. Precio normal: ${valor(normal(u))}` : `${dzL.length} productos${dzL.length < L.length ? `. ${L.length - dzL.length} sin precio no ${L.length - dzL.length === 1 ? 'cambia' : 'cambian'}` : ''}`; $('dz-l').hidden = !u; f.precio.disabled = !u;
  if (u && u.antes > u.precio) f.precio.value = u.precio; $('dz-q').hidden = !dzL.some(i => i.antes > i.precio); dzMira(); $('dz').showModal();
};
$('dz-c').onclick = e => { const b = e.target.closest('[data-d]'), f = $('dz-f').elements; if (!b) return; f.pct.value = b.dataset.d; f.precio.value = ''; dzMira(); };
$('dz-f').oninput = e => { const f = $('dz-f').elements; if (e.target === f.pct) f.precio.value = ''; else f.pct.value = ''; dzMira(); };
const dzHace = async (L, cambio, msj) => {
  const B = todos('#dz button'); B.forEach(b => b.disabled = true); let k = 0, mala;
  await aLaVez(L, async i => { try { await Nana.pide({ a: 'cambia', id: i.id, datos: cambio(i) }); k++; } catch (x) { mala = x; } });
  await Nana.trae(); B.forEach(b => b.disabled = false); if (mala && !k) return mal(mala); $('dz').close(); sel.clear(); pinta(); toast(mala ? `Se cambiaron ${k} de ${L.length}. Intenta otra vez con los demás.` : msj);
};
$('dz-f').onsubmit = e => {
  e.preventDefault(); const f = $('dz-f').elements, u = dzL.length === 1 && dzL[0], p = num(f.pct.value), x = u ? num(f.precio.value) : null;
  if (x) { if (x >= normal(u)) return toast(`Tiene que ser menor que ${valor(normal(u))}`); } else if (!p || p < 1 || p > 90) return toast('Elige un descuento entre 1% y 90%');
  const L = x ? dzL : dzL.filter(i => conPct(normal(i), p) < normal(i)); if (!L.length) return toast('El descuento es muy chico para ese precio');
  dzHace(L, i => ({ precio: x || conPct(normal(i), p), antes: normal(i) }), L.length === 1 ? 'Descuento puesto, ya se ve en el catálogo' : `Descuento puesto en ${L.length} productos`);
};
$('dz-q').onclick = () => dzHace(dzL.filter(i => i.antes > i.precio), i => ({ precio: +i.antes, antes: null }), 'Volvió el precio normal');
// Grupos: el nombre que escriban sale como opción en el menú del catálogo
let grL = [];
const agrupa = L => {
  grL = L; if (!L.length) return; const f = $('gr-f').elements, S = secciones();
  $('gr-f').reset(); f.grupo.value = L.every(i => i.categoria === L[0].categoria) ? L[0].categoria || '' : ''; $('gr-n').textContent = L.length === 1 ? completo(L[0]) : `${L.length} productos`; $('gr-q').hidden = !L.some(i => i.categoria);
  $('gr-c').replaceChildren(...S.map(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.setAttribute('aria-pressed', f.grupo.value === x); b.onclick = () => { f.grupo.value = x; for (const y of $('gr-c').children) y.setAttribute('aria-pressed', y === b); }; return b; })); $('gr').showModal();
};
const grHace = async (g, msj) => { const B = todos('#gr button'); B.forEach(b => b.disabled = true); try { for (const ids = grL.map(i => i.id); ids.length;) await Nana.pide({ a: 'varios', ids: ids.splice(0, 200), datos: { categoria: g } }); await Nana.trae(); $('gr').close(); sel.clear(); pinta(); toast(msj); } catch (x) { mal(x); } B.forEach(b => b.disabled = false); };
$('gr-f').onsubmit = e => { e.preventDefault(); const f = $('gr-f').elements, t = f.grupo.value.trim().replace(/\s+/g, ' '), g = secciones().find(x => llana(x) === llana(t)) || t; if (!g) return toast('Escribe el nombre de la sección'); grHace(g, `En la sección ${g}`); };
$('gr-q').onclick = () => grHace('', 'Fuera de la sección');
// Secciones: crear, cambiar el nombre, ordenar, quitar y elegir qué va en cada una. Todo se guarda al momento
let scO = false, sxS = '', sxM = new Set();
const pintaSc = () => {
  const S = secciones(), n = s => items.filter(i => i.categoria === s && activo(i)).length;
  $('sc-m').textContent = S.length ? 'En el catálogo salen en este orden. Una sección sin productos no se muestra.' : 'Todavía no hay secciones. Crea la primera y elige sus productos.';
  $('sc-l').replaceChildren(...S.map((s, k) => { const li = document.createElement('li'); li.dataset.s = s; li.innerHTML = `<label>Nombre<input maxlength="40" value="${esc(s)}"></label><div class="fila"><button type="button" class="p" data-w="elige">${n(s) ? `Productos (${n(s)})` : 'Elegir productos'}</button><button type="button" data-w="promo">${cfg.promos?.[s] ? Promo.viva(cfg.promos[s]) ? `Promo: ${esc(Promo.corto(cfg.promos[s], cfg.moneda))}` : 'Promo terminada' : 'Poner promo'}</button><button type="button" class="cua" data-w="sube" aria-label="Subir ${esc(s)}" ${k ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button><button type="button" class="cua" data-w="baja" aria-label="Bajar ${esc(s)}" ${k < S.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button><button type="button" class="cua" data-w="quita" aria-label="Quitar ${esc(s)}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button></div>`; return li; }));
};
const guardaSc = async (L, quita, m) => { if (scO) return false; scO = true; $('sc').inert = true; let bien = false; try { await Nana.ponSecciones(L, quita); cfg.secciones = L.map(x => x.s); bien = true; if (m) toast(m); } catch (x) { mal(x); } scO = false; $('sc').inert = false; pintaSc(); return bien; };
const limpiaSc = s => s.trim().replace(/\s+/g, ' ').slice(0, 40).trim(), igualSc = (S, t) => S.find(x => llana(x) === llana(t));
document.addEventListener('click', e => { if (!e.target.closest('[data-secc]')) return; $('sc-n').value = ''; pintaSc(); $('sc').showModal(); $('sc').scrollTop = 0; });
$('sc-f').onsubmit = async e => { e.preventDefault(); const S = secciones(), t = limpiaSc($('sc-n').value); if (!t) return toast('Escribe el nombre de la sección'); if (igualSc(S, t)) return toast('Esa sección ya existe'); if (S.length >= 30) return toast('Ya tienes 30 secciones, que es el máximo'); if (await guardaSc([...S, t].map(s => ({ s })), [], `Sección ${t} creada`)) { $('sc-n').value = ''; eligeSc(t); } };
$('sc-l').onchange = e => { const s = e.target.closest('li').dataset.s, S = secciones(), t = limpiaSc(e.target.value); if (!t || t === s) return pintaSc(); if (igualSc(S.filter(x => x !== s), t)) { toast('Esa sección ya existe'); return pintaSc(); } guardaSc(S.map(x => x === s ? { s: t, de: s } : { s: x }), [], 'Nombre cambiado'); };
$('sc-l').onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } };
$('sc-l').onclick = e => {
  const w = e.target.closest('[data-w]')?.dataset.w; if (!w) return; const s = e.target.closest('li').dataset.s, S = secciones(), k = S.indexOf(s); if (k < 0) return;
  if (w === 'promo') return abrePr(s); if (w === 'elige') return eligeSc(s); if (w === 'quita') return confirma('Quitar sección', `Se quita «${s}» del catálogo. Sus productos no se borran: solo quedan sin sección.`, 'Quitar', async () => { if (!await guardaSc(S.filter(x => x !== s).map(x => ({ s: x })), [s], 'Sección quitada')) throw {}; });
  const j = k + (w === 'sube' ? -1 : 1); if (!S[j]) return; [S[k], S[j]] = [S[j], S[k]]; guardaSc(S.map(x => ({ s: x })), []);
};
// Productos parados: se eligen y de una vez pasan a una sección, se rebajan o las dos cosas
let pdM = new Set();
const cuentaPd = () => { const n = pdM.size, s = $('pd-s').value, p = num($('pd-p').value), P = parados(); $('pd-ok').disabled = !n || !s && !p; $('pd-ok').textContent = !n ? 'Elige productos' : !s && !p ? 'Elige una sección o una rebaja' : `${s ? 'Pasar' : 'Rebajar'} ${n} ${n === 1 ? 'producto' : 'productos'}`; $('pd-a').hidden = !P.length; $('pd-a').textContent = n && n === P.length ? 'Quitar todos' : 'Elegir todos'; };
const pintaPd = () => {
  const L = parados(); pdM = new Set([...pdM].filter(id => L.some(i => i.id === id))); $('pd-m').textContent = L.length ? `${L.length} ${L.length === 1 ? 'producto' : 'productos'}, del más antiguo al más nuevo. Toca los que quieras mover.` : 'No hay productos parados tanto tiempo. ¡Bien!'; $('pd-c').hidden = $('pd-ok').hidden = !L.length;
  $('pd-l').innerHTML = L.map(i => `<button type="button" data-i="${i.id}" aria-pressed="${pdM.has(i.id)}"><img src="${Nana.foto(i.foto, true)}" crossorigin loading="lazy" alt=""><b>${esc(titulo(i))}</b><small>${esc([valor(i.precio), `${Math.floor((Date.now() - i.creado) / 864e5)} días`, vistas[i.id] ? `${vistas[i.id]} ${vistas[i.id] === 1 ? 'vista' : 'vistas'}` : 'sin vistas', i.categoria].filter(Boolean).join(', '))}</small></button>`).join(''); cuentaPd();
};
document.addEventListener('click', e => { if (!e.target.closest('[data-parados]')) return; pdM = new Set(); $('pd-d').value = diasPd; $('pd-p').value = ''; $('pd-s').replaceChildren(new Option('No mover', ''), ...secciones().map(s => new Option(s, s))); pintaPd(); $('pd').showModal(); $('pd').scrollTop = 0; });
$('pd-d').onchange = e => { diasPd = +e.target.value; try { localStorage.setItem('nana-parados', diasPd); } catch {} pintaPd(); pinta(); }; $('pd-s').onchange = $('pd-p').oninput = cuentaPd;
$('pd-a').onclick = () => { const L = parados(); pdM = pdM.size === L.length ? new Set() : new Set(L.map(i => i.id)); pintaPd(); };
$('pd-l').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const id = b.dataset.i, v = !pdM.has(id); v ? pdM.add(id) : pdM.delete(id); b.setAttribute('aria-pressed', v); cuentaPd(); };
$('pd-f').onsubmit = async e => {
  e.preventDefault(); const L = items.filter(i => pdM.has(i.id)), s = $('pd-s').value, p = num($('pd-p').value); if (!L.length || !s && !p) return; if (p && (p < 1 || p > 90)) return toast('La rebaja va de 1 a 90 por ciento'); $('pd-ok').disabled = true;
  try {
    if (s) for (const ids = L.map(i => i.id); ids.length;) await Nana.pide({ a: 'varios', ids: ids.splice(0, 200), datos: { categoria: s } });
    if (p) await aLaVez(L.filter(i => i.precio != null), async i => Nana.pide({ a: 'cambia', id: i.id, datos: { precio: conPct(+i.precio, p), antes: Math.max(+i.antes || 0, +i.precio) } }));
    await Nana.trae(); $('pd').close(); pinta(); toast(`Listo, ${L.length} ${L.length === 1 ? 'producto' : 'productos'}${s ? ` en ${s}` : ''}${p ? ` con ${p}% menos` : ''}`);
  } catch (x) { mal(x); await Nana.trae(); } cuentaPd();
};
// Promo de una sección: se elige la forma y se escriben los números. Abajo se ve qué pagaría el cliente
const PROMOS = [['', 'Sin promo', 'Precio normal', []], ['nxm', 'Lleva y paga', '2x1, 3x2, 4x3 o la que quieras', [['n', 'Lleva', 2], ['m', 'Paga', 1]]], ['fijo', 'Varios por un precio', 'Por ejemplo, 2 por 100', [['n', 'Cuántos', 2], ['x', 'Precio por todos', 100]]], ['seg', 'El segundo más barato', 'Por ejemplo, el segundo a mitad de precio', [['x', 'Descuento del segundo (%)', 50]]], ['pct', 'Descuento en todo', 'Por ejemplo, 20% menos en toda la sección', [['x', 'Descuento (%)', 20]]], ['todo', 'Todo a un precio', 'Por ejemplo, todo a 49', [['x', 'Precio de cada uno', 49]]]];
let prS = '', prK = '';
const leePr = () => {
  const v = k => num($('pr-c').querySelector(`[name=${k}]`)?.value), n = v('n'), m = v('m'), x = v('x'), ent = (a, b, c) => Number.isInteger(a) && a >= b && a <= c;
  if (!prK) return { p: null }; const e = prK === 'nxm' ? !ent(n, 2, 10) ? 'Lleva: de 2 a 10.' : !ent(m, 1, n - 1) ? 'Lo que paga debe ser menos que lo que lleva.' : '' : prK === 'fijo' ? !ent(n, 2, 10) ? 'Cuántos: de 2 a 10.' : !(x > 0) ? 'Escribe el precio.' : '' : prK === 'seg' ? !ent(x, 1, 100) ? 'El descuento va de 1 a 100.' : '' : prK === 'pct' ? !ent(x, 1, 90) ? 'El descuento va de 1 a 90.' : '' : !(x > 0) ? 'Escribe el precio.' : '';
  const h = $('pr-h').value, malo = e || (h && h < Promo.hoy() ? 'Esa fecha ya pasó. Pon otra o déjala vacía.' : ''); if (malo) return { e: malo }; const y = h ? { h } : {};
  return { p: prK === 'nxm' ? { k: prK, n, m, ...y } : prK === 'fijo' ? { k: prK, n, x: plata(x), ...y } : { k: prK, x: prK === 'todo' ? plata(x) : x, ...y } };
};
const verPr = () => {
  const { p, e } = leePr(); $('pr-ok').disabled = !!e; if (e) { $('pr-e').textContent = e; return; } if (!p) { $('pr-e').textContent = 'Cada producto se cobra a su precio.'; return; }
  const n = Promo.suelto(p) ? 1 : p.k === 'seg' ? 2 : p.n, R = items.filter(i => i.categoria === prS && activo(i) && i.precio != null).map(i => +i.precio).slice(0, n), D = [89, 60, 45, 120, 75, 99, 50, 80, 65, 110], L = [...R, ...D].slice(0, n), s = plata(L.reduce((a, b) => a + b, 0)), t = Promo.suelto(p) ? Promo.aplica({ categoria: 's', precio: L[0] }, { s: p }).precio : plata(s - Promo.cuenta(p, L).menos);
  $('pr-e').textContent = `Ejemplo: si lleva ${n === 1 ? 'uno' : n} de ${L.map(valor).join(' + ')}, ${t < s ? `paga ${valor(t)} en vez de ${valor(s)}.` : `paga ${valor(s)}: con estos precios la promo no rebaja nada.`}${p.h ? ` ${Promo.queda(p)}.` : ''}`;
};
const pintaPr = p => {
  $('pr-o').replaceChildren(...PROMOS.map(([k, t, d]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', k === prK); b.innerHTML = `<b>${t}</b><small>${d}</small>`; return b; }));
  $('pr-hl').hidden = !prK; $('pr-c').innerHTML = PROMOS.find(x => x[0] === prK)[3].map(([k, t, v]) => `<label>${t}<input name="${k}" inputmode="decimal" value="${p?.[k] ?? v}"></label>`).join(''); verPr();
};
const abrePr = s => { prS = s; const p = cfg.promos?.[s]; prK = p?.k || ''; $('pr-h').value = p?.h || ''; $('pr-h').min = Promo.hoy(); $('pr-t').textContent = `Promo de ${s}`; pintaPr(p); $('pr').showModal(); $('pr').scrollTop = 0; };
$('pr-o').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; prK = b.dataset.k; const p = cfg.promos?.[prS]; pintaPr(p?.k === prK ? p : null); }; $('pr-c').oninput = $('pr-h').onchange = $('pr-h').oninput = verPr;
$('pr-f').onsubmit = async e => { e.preventDefault(); const { p, e: malo } = leePr(); if (malo) return; if (await guardaSc(secciones().map(x => x === prS ? { s: x, p } : { s: x }), [], p ? `${prS}: ${Promo.largo(p, cfg.moneda).toLowerCase()}` : `${prS} quedó sin promo`)) $('pr').close(); };
const cuentaSx = () => { $('sx-ok').textContent = sxM.size ? `Guardar con ${sxM.size} ${sxM.size === 1 ? 'producto' : 'productos'}` : 'Guardar sin productos'; };
const pintaSx = () => {
  const q = llana($('sx-q').value).split(/\s+/).filter(Boolean), A = items.filter(activo), L = A.filter(i => q.every(p => llana([i.marca, i.prenda, i.talla, i.color, i.categoria].join(' ')).includes(p)));
  $('sx-q').hidden = A.length < 10; $('sx-l').innerHTML = L.map(i => `<button type="button" data-i="${i.id}" aria-pressed="${sxM.has(i.id)}"><img src="${Nana.foto(i.foto, true)}" crossorigin loading="lazy" alt=""><b>${esc(titulo(i))}</b><small>${esc([valor(i.precio), i.categoria && i.categoria !== sxS ? `está en ${i.categoria}` : ''].filter(Boolean).join(', '))}</small></button>`).join('') || `<p>${A.length ? 'No hay productos con ese nombre.' : 'Todavía no hay productos. Súbelos y vuelve aquí.'}</p>`; cuentaSx();
};
const eligeSc = s => { sxS = s; sxM = new Set(items.filter(i => i.categoria === s && activo(i)).map(i => i.id)); $('sx-t').textContent = s; $('sx-q').value = ''; pintaSx(); $('sx').showModal(); $('sx').scrollTop = 0; };
$('sx-q').oninput = pintaSx; $('sx-l').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const id = b.dataset.i, v = !sxM.has(id); v ? sxM.add(id) : sxM.delete(id); b.setAttribute('aria-pressed', v); cuentaSx(); };
$('sx-f').onsubmit = async e => {
  e.preventDefault(); const mas = items.filter(i => sxM.has(i.id) && i.categoria !== sxS).map(i => i.id), menos = items.filter(i => activo(i) && i.categoria === sxS && !sxM.has(i.id)).map(i => i.id); $('sx-ok').disabled = true;
  try { for (const [ids, c] of [[mas, sxS], [menos, '']]) while (ids.length) await Nana.pide({ a: 'varios', ids: ids.splice(0, 200), datos: { categoria: c } }); await Nana.trae(); $('sx').close(); pintaSc(); pinta(); toast(`Sección ${sxS} guardada`); } catch (x) { mal(x); } $('sx-ok').disabled = false;
};
// Separar un producto para alguien, sin abrir la ficha
let spI = null;
const separa = i => {
  spI = i.id; const f = $('sp-f').elements, s = i.separado || {}, ya = i.estado === 'separado'; $('sp-f').reset(); f.clienta.value = s.clienta || ''; f.telefono.value = s.telefono || ''; f.adelanto.value = s.adelanto ?? ''; f.hasta.value = s.hasta || ''; f.hasta.min = ya ? '' : dia(Date.now()); if (!ya && plazo()) f.hasta.value = dia(Date.now() + (cfg.plazo ?? 24) * 36e5);
  $('sp-n').textContent = completo(i) + (i.cantidad > 1 ? `. Se separan las ${i.cantidad} unidades.` : ''); $('sp-q').hidden = !ya; if (ventas) $('l-clientas').replaceChildren(...clientas().filter(c => c.nombre).map(c => new Option(c.nombre))); $('sp').showModal();
};
$('sp-f').elements.clienta.onchange = e => { const c = ventas && clientas().find(x => llana(x.nombre) === llana(e.target.value)), t = $('sp-f').elements.telefono; if (c?.telefono && !t.value) t.value = c.telefono; };
const spHace = async (datos, msj) => { const B = todos('#sp button'); B.forEach(b => b.disabled = true); try { await Nana.hace({ a: 'cambia', id: spI, datos }); $('sp').close(); toast(msj); } catch (x) { mal(x); } B.forEach(b => b.disabled = false); };
$('sp-f').onsubmit = e => { e.preventDefault(); const f = $('sp-f').elements, n = f.clienta.value.trim(), a = num(f.adelanto.value); if (!n) { f.clienta.value = ''; return f.clienta.focus(); } if (f.adelanto.value.trim() && a == null) return toast('Revisa el adelanto'); spHace({ estado: 'separado', separado: { clienta: n, telefono: f.telefono.value.trim(), adelanto: a, hasta: f.hasta.value } }, `Separado por ${n}`); };
$('sp-q').onclick = () => spHace({ estado: 'disponible', separado: null }, 'Otra vez disponible');
// Lo que eligió la clienta al pedir viene al inicio de la nota
// Una unidad con promo guarda en «lista» su precio normal
const cobraX = x => x.lista > x.precio ? `${+x.precio ? valor(plata(x.precio * x.unidades)) : 'Gratis'} (promo, antes ${valor(plata(x.lista * x.unidades))})` : valor(x.precio * x.unidades);
const debePed = p => plata(p.total - (p.pagado || 0));
const porRevisar = p => p.cobro === 'captura' && p.estado === 'confirmado';
const modoDe = p => { const m = /^(Paga ahora por ([^.]+)|Quiere separarlo)(?:\. |$)/.exec(p.nota || ''); return m ? { paga: m[2] || '', separa: !m[2], nota: p.nota.slice(m[0].length) } : { nota: p.nota || '' }; };
const plazo = () => { const h = cfg.plazo ?? 24; return !h ? '' : h > 24 && h % 24 === 0 ? h / 24 + ' días' : h === 1 ? '1 hora' : h + ' horas'; }, caja2 = (t, d, c = '') => `<p class="modo ${c}"><b>${t}</b>${d}</p>`;
const avisoPed = p => {
  if (p.estado === 'cancelado' && p.quien === 'Plazo vencido') return caja2('Se venció el plazo', 'No pagó a tiempo y volvió a estar disponible.');
  if (p.cobro === 'captura' && p.estado === 'nuevo') return caja2('Mandó su captura', 'No se pudo separar solo: revisa el stock y el pago.', 'ojo');
  if (p.cobro === 'captura' && p.estado === 'confirmado') return caja2('Mandó su captura', 'Ya está separado a su nombre. Revisa que el dinero llegó.', 'paga');
  if (p.cobro === 'parte' && (p.estado === 'nuevo' || p.estado === 'confirmado')) return caja2(`Pagó ${esc(valor(p.pagado))}, falta ${esc(valor(debePed(p)))}`, 'Está separado a su nombre y no se libera solo.', 'paga');
  if (p.cobro === 'ok' && p.estado === 'confirmado') return caja2('Pagado', 'Está separado a su nombre, falta entregar.', 'paga');
  if (p.estado === 'confirmado' && p.vence) return caja2(`Separado por ${esc(p.nombre)}`, `Tiene hasta el ${esc(cuando(p.vence))} para pagar. Después se libera solo.`);
  const m = modoDe(p), a = p.estado === 'nuevo', c = p.estado === 'confirmado'; return m.paga && (a || c) ? `<p class="modo paga"><b>Pago por ${esc(m.paga)}</b>${a ? 'Todavía no sube su captura. Si te llegó por WhatsApp, toca Anotar pago.' : 'Pedido confirmado, falta entregar.'}</p>` : c ? `<p class="modo"><b>Separado por ${esc(p.nombre)}</b>Entrégalo o cancélalo para liberarlo.</p>` : m.separa && a ? '<p class="modo"><b>Quiere separarlo</b>Al confirmar queda guardado a su nombre.</p>' : ''; };
const llegaron = L => { const cap = pedidos && (L || []).find(p => p.cobro === 'captura' && pedidos.some(q => q.id === p.id && !q.cobro)); const ya = pedidos && new Set(pedidos.map(p => p.id)), n = ya && L ? L.filter(p => p.estado === 'nuevo' && !ya.has(p.id)) : []; pedidos = L; if (cap) toast(`${cap.nombre} mandó la captura de su pago`); else if (n.length) toast(n.length === 1 ? `Pedido nuevo de ${n[0].nombre}` : `${n.length} pedidos nuevos`); const c = (L || []).filter(p => p.estado === 'nuevo' || porRevisar(p)).length; $('npe').hidden = !c; $('npe').textContent = c; };
const dePago = p => `${Nana.publico}#pago-${p.id}`;
const saluda = p => {
  const m = modoDe(p), L = p.items.map(x => `• ${x.unidades} x ${limpio(x.nombre)}: ${cobraX(x)}`).join('\n'), T = `${L}\n\n*Total: ${valor(p.total)}*`, h = hola(p.nombre), c = `*pedido ${p.codigo}*`;
  return { nuevo: `${h}\nRecibimos tu ${c} en *Nana Import* \n\n${T}\n\n${p.cobro ? 'Ya tenemos la captura de tu pago. En un momento te confirmamos el stock.' : m.paga ? `Sube aquí la captura de tu pago por ${limpio(m.paga)} y tu pedido se separa al instante:\n${dePago(p)}` : m.separa ? 'En un momento te decimos si queda separado.' : 'En un momento te confirmamos el stock y la entrega.'}`,
    confirmado: `${h}\nTu ${c} está *confirmado* y guardado a tu nombre \n\n${T}${p.cobro === 'ok' ? '\n\nRecibimos tu pago, gracias.' : p.cobro === 'parte' ? `\n\nRecibimos *${valor(p.pagado)}*. Te falta pagar *${valor(debePed(p))}*.\nPuedes subir la otra captura aquí:\n${dePago(p)}` : p.cobro ? '\n\nRecibimos tu captura y estamos revisando el pago.' : `${p.vence ? `\n\nTe lo guardamos hasta el *${cuando(p.vence)}* y después vuelve a estar disponible para todos.` : ''}${cfg.pagos?.length ? `\n\n*Puedes pagar por:*\n${comoPagar()}` : ''}\n\nCuando pagues, sube tu captura aquí:\n${dePago(p)}`}${p.cobro ? '\n\n¿Qué día te queda bien la entrega?' : ''}`,
    entregado: `${h}\nGracias por tu compra en *Nana Import* \nEsperamos que te encante. Si necesitas algo, escríbenos por aquí.\n\nMira lo nuevo del catálogo:\n${Nana.publico}`, cancelado: `${h}\nTe escribimos de *Nana Import* por tu ${c}.` }[p.estado];
};
const pintaPedidos = () => {
  for (const b of $('vtab').children) b.setAttribute('aria-pressed', b.dataset.v === ves); const G = { abierto: p => p.estado === 'nuevo' || p.estado === 'confirmado', entregado: p => p.estado === 'entregado', cancelado: p => p.estado === 'cancelado' }, T = { abierto: 'Por atender', entregado: 'Entregados', cancelado: 'Cancelados' };
  const todos_ = pedidos || [], L = todos_.filter(G[pver]).sort((a, b) => pver === 'abierto' ? porRevisar(b) - porRevisar(a) || (b.estado === 'nuevo') - (a.estado === 'nuevo') || a.creado.localeCompare(b.creado) : b.cambio.localeCompare(a.cambio));
  $('pedidos').nuevo = `<div class="op">${Object.keys(G).map(k => `<button data-pv="${k}" aria-pressed="${k === pver}">${T[k]} (${todos_.filter(G[k]).length})</button>`).join('')}</div>` + (pver === 'abierto' ? `<div class="plz"><span>${plazo() ? `Plazo para pagar: <b>${plazo()}</b>` : 'Sin plazo para pagar'}</span><button data-plazo>Cambiar</button></div>` : '') + (L.length ? `<ul class="ped">${L.map(p => `<li><div class="cab"><div><b>${esc(p.nombre)}</b><p class="m">${esc([p.distrito, p.telefono].filter(Boolean).join(', '))}</p><p class="m">${esc(p.codigo)}, ${cuando(p.creado)}</p></div><span class="est ${p.estado}">${EST[p.estado]}</span></div>
<ul>${p.items.map(x => { const i = items.find(y => y.id === x.id); return `<li>${i ? `<img src="${Nana.foto(i.foto, true)}" crossorigin loading="lazy" alt="">` : ''}<span>${x.unidades} x ${esc(x.nombre)}</span>${esc(cobraX(x))}</li>`; }).join('')}</ul>${avisoPed(p)}${modoDe(p).nota ? `<p>${esc(modoDe(p).nota)}</p>` : ''}<p class="tot"><span>Total</span><span>${esc(valor(p.total))}</span></p>
<div class="fila">${G.abierto(p) && p.cobro === 'captura' ? `<button class="p" data-pe="ver" data-id="${p.id}">Ver el pago</button>` : G.abierto(p) && p.cobro !== 'ok' ? `<button data-pe="ver" data-id="${p.id}">Anotar pago</button>` : ''}${p.estado === 'nuevo' && !p.cobro ? `<button class="p" data-pe="confirma" data-id="${p.id}">Separar</button>` : p.estado === 'confirmado' && p.cobro !== 'captura' ? `<button class="p" data-pe="entrega" data-id="${p.id}">Entregado</button>` : ''}${p.estado === 'confirmado' && p.vence ? `<button data-pe="mas" data-id="${p.id}">Dar más tiempo</button>` : ''}${p.telefono ? `<a class="b" target="_blank" rel="noopener" href="${esc(wa(p.telefono, saluda(p)))}">WhatsApp</a>` : ''}${G.abierto(p) ? `<button data-pe="cancela" data-id="${p.id}">Cancelar</button>` : p.estado === 'cancelado' ? `<button data-pe="borra" data-id="${p.id}">Borrar</button>` : ''}</div></li>`).join('')}</ul>` : `<p style="margin-top:16px">${pver === 'abierto' ? 'No hay pedidos por atender. Cuando un cliente pida desde el catálogo, aparece aquí.' : 'Nada por aquí todavía.'}</p>`);
};
let caP = null;
const abrePago = async p => {
  caP = p.id; const cap = p.cobro === 'captura', f = $('ca-f').elements; $('ca-f').reset(); $('ca-t').textContent = cap ? 'Pago recibido' : 'Anotar pago'; $('ca-n').textContent = `${p.nombre}, pedido ${p.codigo}, ${valor(p.total)}.${+p.pagado ? ` Ya pagó ${valor(p.pagado)}.` : ''}`;
  $('ca-todo').textContent = `${+p.pagado ? 'Pagó lo que faltaba' : 'Pagó todo'}: ${valor(debePed(p))}`; $('ca-l').hidden = true; f.monto.disabled = true; $('ca-no').hidden = !cap; $('ca-i').hidden = true; $('ca-m').hidden = !cap; $('ca-m').textContent = 'Abriendo la captura…'; $('ca').showModal(); if (!cap) return;
  try { const u = await Nana.verCaptura(p.id); if (caP !== p.id) return; if (!/^data:image\/jpeg;base64,/.test(u)) throw 0; $('ca-i').src = u; $('ca-i').hidden = false; $('ca-m').textContent = 'Revisa en tu Yape o tu banco que el dinero llegó: una captura se puede editar.'; } catch { if (caP === p.id) $('ca-m').textContent = 'No se pudo abrir la captura. Intenta otra vez.'; }
};
$('ca-f').onchange = e => { if (e.target.name !== 'cuanto') return; const f = $('ca-f').elements, x = f.cuanto.value === 'parte'; $('ca-l').hidden = !x; f.monto.disabled = !x; if (x) f.monto.focus(); };
const caHace = async (a, q, msj) => { const B = todos('#ca button'); B.forEach(b => b.disabled = true); try { await Nana.cobro(a, { id: caP, ...q }); $('ca').close(); toast(msj); } catch (x) { mal(x); if (x?.code === 'cambio') Nana.trae(); } B.forEach(b => b.disabled = false); };
$('ca-f').onsubmit = e => {
  e.preventDefault(); const p = pedidos.find(x => x.id === caP), f = $('ca-f').elements; if (!p) return; if (f.cuanto.value !== 'parte') return caHace('pago', {}, 'Pagado y separado a su nombre');
  const m = plata(num(f.monto.value) || 0), d = debePed(p); if (!m) return f.monto.focus(); if (m > d) return toast(`Le falta pagar ${valor(d)}`); caHace('pago', { m }, m === d ? 'Pagado y separado a su nombre' : `Anotado. Falta ${valor(plata(d - m))}`);
};
$('ca-no').onclick = () => caHace('no', {}, 'Anotado: el pago no llegó');
$('ca').addEventListener('close', () => { $('ca-i').removeAttribute('src'); caP = null; });
// Plazo para pagar lo que se separa
document.addEventListener('click', e => { if (!e.target.closest('[data-plazo]')) return; const h = cfg.plazo ?? 24; for (const b of $('pz-o').children) b.setAttribute('aria-pressed', +b.dataset.h === h); $('pz').showModal(); });
$('pz-o').onclick = async e => { const b = e.target.closest('[data-h]'); if (!b) return; const B = [...$('pz-o').children]; B.forEach(x => x.disabled = true); try { await Nana.cobro('plazo', { h: +b.dataset.h }); cfg.plazo = +b.dataset.h; $('pz').close(); pinta(); toast(plazo() ? `Ahora tienen ${plazo()} para pagar` : 'Ahora no hay plazo'); } catch (x) { mal(x); } B.forEach(x => x.disabled = false); };
$('vtab').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { ves = b.dataset.v; pintaVentas(); } };
$('pedidos').onclick = async e => {
  const v = e.target.closest('[data-pv]'); if (v) { pver = v.dataset.pv; return pintaPedidos(); }
  const b = e.target.closest('[data-pe]'), p = b && pedidos.find(x => x.id === b.dataset.id); if (!p) return; const haz = que => Nana.hace({ a: 'pedido', id: p.id, que });
  if (b.dataset.pe === 'confirma') { b.disabled = true; try { await haz('confirma'); toast(plazo() ? `Separado. Tiene ${plazo()} para pagar` : 'Separado a su nombre'); } catch (x) { mal(x); b.disabled = false; if (x?.code === 'cambio') Nana.trae(); } }
  else if (b.dataset.pe === 'mas') { b.disabled = true; try { await Nana.cobro('mas', { id: p.id }); toast(`Le diste ${plazo() || '24 horas'} más`); } catch (x) { mal(x); } b.disabled = false; }
  else if (b.dataset.pe === 'ver') abrePago(p);
  else if (b.dataset.pe === 'entrega') { entrego = p.id; $('pn-f').reset(); { const m = modoDe(p).paga, s = $('pn-f').elements.pago; if (m) s.value = [...s.options].find(o => llana(o.value) === llana(m))?.value || 'Transferencia'; } $('pn-n').textContent = `${p.nombre}, pedido ${p.codigo}, ${valor(p.total)}.${p.cobro === 'parte' ? ` Ya pagó ${valor(p.pagado)}: cóbrale ${valor(debePed(p))}, o anótalo abajo si queda debiendo.` : p.cobro === 'ok' ? ' Ya está pagado.' : ''}`; $('pn').showModal(); }
  else if (b.dataset.pe === 'cancela') confirma('Cancelar pedido', p.cobro ? `${p.nombre} ya mandó su pago: si el dinero llegó, coordina antes la devolución.` : p.estado === 'confirmado' ? 'Los productos vuelven a estar disponibles en el catálogo.' : `El pedido de ${p.nombre} pasa a Cancelados.`, 'Cancelar pedido', async () => { await haz('cancela'); toast('Pedido cancelado'); });
  else confirma('Borrar pedido', 'Se borra para siempre, con los datos del cliente.', 'Borrar', async () => { await haz('borra'); toast('Borrado'); });
};
$('pn-f').onsubmit = async e => { e.preventDefault(); const b = e.submitter, f = $('pn-f').elements, pd = pedidos.find(x => x.id === entrego), debe = plata(num(f.debe.value) || 0); if (debe > +pd?.total) return toast('Debe más que el total del pedido'); b.disabled = true; try { await Nana.hace({ a: 'pedido', id: entrego, que: 'entrega', pago: f.pago.value, anotado: num(f.anotado.value) || 0 }); $('pn').close(); if (await quedaDebiendo(debe, pd.nombre, pd.telefono, 'Pedido ' + pd.codigo)) toast(debe ? 'Entregado y deuda anotada' : 'Entregado y registrado en Dinero'); } catch (x) { mal(x); } b.disabled = false; };
// ---------- clientas y deudas ----------
const plata = n => Math.round(n * 100) / 100, fono = t => String(t || '').replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, ''), llana = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
// Se juntan por número; quien no lo dejó se une a la única clienta con su mismo nombre
const clientas = () => {
  const R = [...(ventas || []).filter(v => v.clienta || v.telefono).map(v => ({ n: v.clienta, t: v.telefono, f: v.fecha, compra: v.precio * v.unidades })), ...(pedidos || []).filter(p => p.estado === 'nuevo' || p.estado === 'confirmado').map(p => ({ n: p.nombre, t: p.telefono, f: p.creado, pedido: 1 })), ...(deudas || []).map(d => ({ n: d.nombre, t: d.telefono, f: d.creado, d }))];
  const por = {}, M = new Map(); for (const x of R) if (fono(x.t)) (por[llana(x.n)] ||= new Set()).add(fono(x.t));
  for (const x of R) {
    const s = por[llana(x.n)], k = fono(x.t) || (s?.size === 1 ? [...s][0] : 'n:' + llana(x.n)), c = M.get(k) || { k, nombre: '', telefono: '', compras: 0, total: 0, pedidos: 0, debe: 0, deudas: [], ultima: '' };
    if (x.f > c.ultima) { c.ultima = x.f; if (x.n) c.nombre = x.n; } c.nombre ||= x.n || ''; c.telefono ||= x.t || ''; if (x.compra != null) { c.compras++; c.total += x.compra; } c.pedidos += x.pedido || 0; if (x.d) { c.deudas.push(x.d); c.debe = plata(c.debe + x.d.total - x.d.pagado); } M.set(k, c);
  }
  return [...M.values()].sort((a, b) => (b.debe > 0) - (a.debe > 0) || b.ultima.localeCompare(a.ultima));
};
const comoPagar = () => (cfg.pagos || []).map(p => `• *${limpio(p.t)}:* ${p.n}${p.q ? `\n   ${limpio(p.q)}` : ''}`).join('\n');
const recuerda = c => `${hola(c.nombre)}\nTe escribo de *Nana Import*. Te recuerdo tu saldo pendiente:\n\n*${valor(c.debe)}*${cfg.pagos?.length ? `\n\n*Puedes pagar por:*\n${comoPagar()}` : ''}\n\nCuando pagues, envíame la captura. ¡Gracias! `;
let cbK = null, clQ = '';
const listaClientas = () => {
  const q = llana(clQ), L = clientas().filter(c => !q || llana(c.nombre).includes(q) || (fono(clQ) && fono(c.telefono).includes(fono(clQ))));
  $('cl-l').nuevo = L.slice(0, 200).map(c => `<li><div><b>${esc(c.nombre || lindo(numero(c.telefono)) || c.telefono)}</b>${c.debe > 0 ? `<p class="debe">Debe ${esc(valor(c.debe))}</p>` : ''}<p class="m">${esc([c.compras && `${c.compras} ${c.compras === 1 ? 'compra' : 'compras'}, ${valor(plata(c.total))}`, c.pedidos && `${c.pedidos} ${c.pedidos === 1 ? 'pedido' : 'pedidos'} por atender`, `Última vez: ${cuando(c.ultima)}`].filter(Boolean).join('. '))}</p></div><div class="fila">${c.deudas.length ? `<button class="${c.debe > 0 ? 'p' : ''}" data-cb="${esc(c.k)}">${c.debe > 0 ? 'Cobrar' : 'Pagos'}</button>` : ''}${numero(c.telefono) ? `<a class="b" target="_blank" rel="noopener" href="${esc(wa(numero(c.telefono), c.debe > 0 ? recuerda(c) : `${hola(c.nombre)}\nTe escribo de *Nana Import* `))}">${c.debe > 0 ? 'Recordar' : 'WhatsApp'}</a>` : ''}</div></li>`).join('') || `<li><div>${q ? 'Nadie con ese nombre o número.' : 'Aquí aparecen solas las personas que te compran o hacen pedidos, si anotas su nombre.'}</div></li>`;
};
const pintaClientas = () => {
  const C = clientas(), D = C.filter(c => c.debe > 0);
  if (!$('cl-l')) { $('clientas').innerHTML = '<div class="caja"><div class="nums"><div><b id="cl-d"></b><span id="cl-n"></span></div><div><b id="cl-c"></b><span>clientes</span></div></div><div class="fila"><button class="p" id="cl-nd">Anotar deuda</button></div></div><input id="cl-q" type="search" placeholder="Buscar nombre o número" aria-label="Buscar cliente"><ul class="li" id="cl-l"></ul>'; $('cl-q').oninput = e => { clQ = e.target.value; listaClientas(); }; $('cl-nd').onclick = () => { $('nd-f').reset(); $('nd').showModal(); }; }
  $('cl-d').textContent = grande(D.reduce((a, c) => a + c.debe, 0)); $('cl-n').textContent = D.length ? `${D.length === 1 ? 'te debe' : 'te deben'} ${D.length} ${D.length === 1 ? 'cliente' : 'clientes'}` : 'nadie te debe'; $('cl-c').textContent = C.length; $('l-clientas').replaceChildren(...C.filter(c => c.nombre).map(c => new Option(c.nombre)));
  listaClientas(); if ($('cb').open) pintaCobro();
};
const pintaCobro = () => {
  const c = clientas().find(x => x.k === cbK); if (!c?.deudas.length) { if ($('cb').open) $('cb').close(); return; }
  $('cb-t').textContent = c.nombre; const L = [...c.deudas].sort((a, b) => (b.total > b.pagado) - (a.total > a.pagado) || a.creado.localeCompare(b.creado));
  $('cb-l').nuevo = L.map(d => `<div><div class="cab"><div><b>${esc(d.concepto || 'Deuda')}</b><p class="${d.total > d.pagado ? 'debe' : 'm'}">${d.total > d.pagado ? `Falta ${esc(valor(plata(d.total - d.pagado)))} de ${esc(valor(d.total))}` : `Pagado, ${esc(valor(d.total))}`}</p></div><button type="button" data-bd="${d.id}">Borrar</button></div><p class="m">${cuando(d.creado)}, anotó ${esc(d.quien)}</p>${d.pagos.map(p => `<p class="m">Pagó ${esc(valor(p.m))} por ${esc(p.p || 'otro medio')}, ${cuando(p.f)}</p>`).join('')}</div>`).join('');
  $('cb-p').hidden = $('cb-n').hidden = $('cb-ok').hidden = c.debe <= 0; $('cb-f').elements.monto.placeholder = String(c.debe);
};
$('clientas').addEventListener('click', e => { const b = e.target.closest('[data-cb]'); if (!b) return; cbK = b.dataset.cb; $('cb-f').reset(); pintaCobro(); $('cb').showModal(); });
$('cb-l').onclick = e => { const b = e.target.closest('[data-bd]'), d = b && deudas.find(x => x.id === b.dataset.bd); if (d) confirma('Borrar deuda', `Se borra la deuda de ${d.nombre}${d.concepto ? ' por ' + d.concepto : ''} con sus pagos. No se puede recuperar.`, 'Borrar', async () => { await Nana.deuda('borra', { id: d.id }); toast('Deuda borrada'); }); };
// Un pago cubre primero la deuda más antigua
$('cb-f').onsubmit = async e => {
  e.preventDefault(); const f = $('cb-f').elements, c = clientas().find(x => x.k === cbK), m = plata(num(f.monto.value) || 0), b = $('cb-ok'); if (!c || c.debe <= 0) return; if (!m) return toast('Escribe cuánto pagó'); if (m > c.debe) return toast(`Solo debe ${valor(c.debe)}`);
  b.disabled = true; let q = m, ya = 0; const medio = f.pago.value;
  try { for (const d of [...c.deudas].sort((a, b) => a.creado.localeCompare(b.creado))) { const x = plata(Math.min(q, d.total - d.pagado)); if (x <= 0) continue; await Nana.deuda('paga', { id: d.id, m: x, p: medio }); q = plata(q - x); ya = plata(ya + x); if (!q) break; } $('cb').close(); toast(m === c.debe ? 'Pagó todo' : `Pago anotado. Falta ${valor(plata(c.debe - m))}`); }
  catch (x) { if (ya) toast(`Se anotaron ${valor(ya)} de ${valor(m)}. Falta el resto.`); else mal(x); f.monto.value = ya ? plata(m - ya) : m; } b.disabled = false;
};
$('nd-f').elements.nombre.onchange = e => { const c = clientas().find(x => llana(x.nombre) === llana(e.target.value)), t = $('nd-f').elements.telefono; if (c?.telefono && !t.value) t.value = c.telefono; };
$('nd-f').onsubmit = async e => { e.preventDefault(); const f = $('nd-f').elements, m = plata(num(f.monto.value) || 0), b = e.submitter; if (!f.nombre.value.trim()) return f.nombre.focus(); if (!m) return toast('Escribe cuánto debe'); if (b) b.disabled = true; try { await Nana.deuda('nueva', { id: crypto.randomUUID(), m, nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), concepto: f.concepto.value.trim() }); $('nd').close(); toast('Deuda anotada'); } catch (x) { mal(x); } if (b) b.disabled = false; };
const pintaVentas = () => {
  if (!cargado) return; const S = $('dinero'); $('vtab').hidden = !ventas; $('pedidos').hidden = !ventas || ves !== 'pedidos'; S.hidden = !!ventas && ves !== 'dinero'; $('clientas').hidden = !ventas || ves !== 'clientas'; if (ventas) { pintaPedidos(); pintaClientas(); } if (!ventas) { S.innerHTML = '<p>La persona principal no te dio acceso a ventas, ingresos y gastos.</p>'; return; }
  const k = caja(mes), c = puede('costos'), O = [...Array(12)].map((_, n) => { const h = new Date(), d = new Date(h.getFullYear(), h.getMonth() - n, 1); return `<option value="${n}" ${n === mes ? 'selected' : ''}>${d.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })}</option>`; });
  const L = [...k.v.map(v => ({ v, d: dia(v.fecha), t: v.fecha })), ...k.m.map(m => ({ m, d: m.fecha, t: m.creado }))].sort((a, b) => b.d.localeCompare(a.d) || b.t.localeCompare(a.t)), G = {}; for (const m of k.m) if (m.tipo === 'gasto') G[m.categoria || 'Otros'] = (G[m.categoria || 'Otros'] || 0) + m.monto;
  S.nuevo = `<div class="fila" style="margin-bottom:12px"><select id="mes" aria-label="Mes" style="width:auto;flex:1">${O.join('')}</select><button id="csvv" ${L.length ? '' : 'disabled'}>Excel</button></div>
<div class="caja"><div class="nums"><div><b>${esc(grande(k.entra - k.sale))}</b><span>queda del mes: ingresos menos gastos</span></div><div><b>${esc(grande(k.entra))}</b><span>ingresos</span></div><div><b>${esc(grande(k.sale))}</b><span>gastos</span></div><div><b>${esc(grande(suma(k.v)))}</b><span>de ventas, ${k.v.reduce((a, v) => a + v.unidades, 0)} unidades</span></div>${c ? `<div><b>${esc(grande(ganancia(k.v)))}</b><span>ganancia de lo vendido${k.v.some(v => v.costo == null) ? ', solo con costo anotado' : ''}</span></div>` : ''}</div>
<div class="fila"><button class="p" data-mov="gasto">Anotar gasto</button><button data-mov="ingreso">Anotar ingreso</button></div></div>${Object.keys(G).length ? `<details><summary>En qué se gastó</summary><table>${Object.entries(G).sort((a, b) => b[1] - a[1]).map(([n, t]) => `<tr><td>${esc(n)}</td><td>${esc(valor(Math.round(t * 100) / 100))}</td></tr>`).join('')}</table></details>` : ''}` +
    (L.length ? `<ul class="li">${L.map(({ v, m }) => m ? `<li><span class="ic"><svg viewBox="0 0 24 24"><path d="${m.tipo === 'gasto' ? 'M12 5v14M6 13l6 6 6-6' : 'M12 19V5M6 11l6-6 6 6'}"/></svg></span><div><b>${esc(m.categoria || 'Otros')}</b>${m.concepto ? `<p>${esc(m.concepto)}</p>` : ''}<p class="m">${fecha(m.fecha)}, ${esc(m.pago)}, anotó ${esc(m.quien)}</p></div><div class="der"><span class="mon ${m.tipo === 'gasto' ? 'menos' : 'mas'}">${m.tipo === 'gasto' ? '-' : '+'}${esc(valor(m.monto))}</span><button data-bm="${m.id}">Borrar</button></div></li>`
      : `<li>${v.foto ? `<img src="${Nana.foto(v.foto, true)}" crossorigin loading="lazy" alt="">` : ''}<div><b>${esc(v.nombre || 'Producto')}</b><p>Venta${v.unidades > 1 ? ` de ${v.unidades} unidades` : ''}${v.clienta ? ' a ' + esc(v.clienta) : ''}${+v.anotado ? `. Total ${esc(valor(v.precio * v.unidades))}, menos ${esc(valor(v.anotado))} de adelanto ya anotado` : ''}</p><p class="m">${cuando(v.fecha)}, ${esc(v.pago)}, anotó ${esc(v.quien)}${v.nota ? '. ' + esc(v.nota) : ''}</p></div><div class="der"><span class="mon mas">+${esc(valor(neto(v)))}</span><div class="fila">${v.telefono ? `<a class="b" target="_blank" rel="noopener" href="${esc(wa(v.telefono, `${hola(v.clienta)}\nGracias por tu compra en *Nana Import* \n\n• ${v.unidades} x ${limpio(v.nombre)}: *${valor(v.precio * v.unidades)}*`))}">WhatsApp</a>` : ''}<button data-anula="${v.id}">Anular</button></div></div></li>`).join('')}</ul>` : '<p>Sin movimientos este mes.</p>');
  $('mes').onchange = e => { mes = +e.target.value; pintaVentas(); };
  $('csvv').onclick = () => csv('dinero-nana-import.csv', ['Fecha', 'Tipo', 'Detalle', 'Categoría', 'Ingreso', 'Gasto', 'Unidades', ...(c ? ['Costo por unidad'] : []), 'Pago', 'Cliente', 'WhatsApp', 'Nota', 'Anotó'], L.map(({ v, m, d }) => m ? [d, m.tipo === 'gasto' ? 'Gasto' : 'Ingreso', m.concepto, m.categoria, m.tipo === 'ingreso' ? m.monto : '', m.tipo === 'gasto' ? m.monto : '', '', ...(c ? [''] : []), m.pago, '', '', '', m.quien] : [d, 'Venta', v.nombre, +v.anotado ? `Total ${(v.precio * v.unidades).toFixed(2)}, adelanto ya anotado ${(+v.anotado).toFixed(2)}` : '', neto(v).toFixed(2), '', v.unidades, ...(c ? [v.costo] : []), v.pago, v.clienta, v.telefono, v.nota, v.quien]));
  todos('[data-anula]', S).forEach(b => b.onclick = () => confirma('Anular venta', 'Se borra del registro y el producto vuelve a estar disponible.', 'Anular venta', async () => { await Nana.hace({ a: 'anula', id: b.dataset.anula }); toast('Venta anulada'); }));
  todos('[data-bm]', S).forEach(b => b.onclick = () => confirma('Borrar movimiento', 'Se quitará de las cuentas del mes.', 'Borrar', async () => { await Nana.hace({ a: 'borramov', id: b.dataset.bm }); toast('Borrado'); }));
};

// ---------- equipo y ajustes ----------
const PERM = { ventas: 'Dinero', costos: 'Costos', borrar: 'Eliminar' };
const cara = p => p.foto ? `<img src="${Nana.foto(p.foto, true)}" crossorigin alt="">` : esc((p.nombre || p.usuario || 'N').trim()[0]?.toUpperCase());
const pintaEquipo = () => {
  if (!cargado) return; const n = equipo?.solicitudes?.length || 0; todos('.yo:not(#pf-v):not(.li .yo)').forEach(x => { const c = cara(yo); if (x.dataset.c !== c) { x.dataset.c = c; x.innerHTML = c; } });
  $('nb').hidden = !n; $('nb').textContent = n; $('tmas').textContent = yo.nombre; $('ymas').textContent = `@${yo.usuario}, ${jefa() ? 'principal' : 'ayudante'}`; if (!jefa()) pes = 'perfil';
  $('pest').hidden = !jefa(); for (const b of $('pest').children) { b.setAttribute('aria-pressed', b.dataset.p === pes); if (b.dataset.p === 'equipo') b.textContent = n ? `Equipo (${n})` : 'Equipo'; }
  $('m-perfil').hidden = pes !== 'perfil'; $('equipo').hidden = pes !== 'equipo'; $('ajustes').hidden = pes !== 'tienda';
  const P = Object.keys(PERM).filter(puede).map(k => PERM[k].toLowerCase()); $('puedo').textContent = jefa() ? '' : P.length ? `Puedes subir y editar productos, y usar: ${P.join(', ')}.` : 'Puedes subir y editar productos.';
  $('mipa').hidden = !puede('ventas'); $('mipa').lastElementChild.textContent = cfg.pagos?.length ? `Cómo te pagan: ${cfg.pagos.map(p => p.t).join(', ')}` : 'Agregar Yape, Plin o cuentas';
  $('miwa').hidden = !puede('ventas'); $('miwa').lastElementChild.textContent = numeros().length > 1 ? `WhatsApp de la tienda: ${numeros().length} números` : cfg.whatsapp ? `WhatsApp de la tienda: ${lindo(cfg.whatsapp)}` : 'Agregar WhatsApp de la tienda';
  $('papelera').hidden = !papelera; $('papelera').lastElementChild.textContent = papelera?.length ? `Papelera (${papelera.length})` : 'Papelera'; if ($('pa').open) pintaPa();
  if (!equipo) return;
  const ab = new Set(todos('#equipo details[open]').map(d => d.dataset.id));
  $('equipo').nuevo = `${n ? `<h2>Quieren entrar</h2><ul class="li" style="margin-bottom:26px">${equipo.solicitudes.map(s => `<li><i class="yo">${cara(s)}</i><div><b>${esc(s.nombre)}</b><p class="m">@${esc(s.usuario)}, ${cuando(s.creado)}</p></div><div class="fila"><button class="p" data-e="si" data-id="${s.id}">Aprobar</button><button data-e="no" data-id="${s.id}">Rechazar</button></div></li>`).join('')}</ul>` : ''}<div class="cab"><h2>Quiénes ayudan</h2><button class="p" id="invita">Invitar</button></div><p class="m">Con la clave del equipo cada persona crea su perfil en la pantalla de entrar y pasa de inmediato. Podrá subir y editar productos; lo demás lo activas tú aquí.</p><button id="cambiaqe">Cambiar la clave del equipo</button><ul class="li">${equipo.personas.map(p => `<li><i class="yo">${cara(p)}</i><div><b>${esc(p.nombre || p.usuario)}</b><p class="m">${p.rol === 'principal' ? 'Principal, controla todo' : p.activo ? 'Ayudante' : 'En pausa, no puede entrar'}${p.ultima ? `. Última vez: ${cuando(p.ultima)}` : ''}</p></div>${p.rol === 'ayudante' ? `<details data-id="${p.id}" style="flex-basis:100%" ${ab.has(p.id) ? 'open' : ''}><summary>Permisos y acceso</summary><div class="fila" style="gap:4px 18px;margin-bottom:8px">${Object.entries(PERM).map(([k, t]) => `<label class="ck"><input type="checkbox" data-perm="${k}" data-id="${p.id}" ${p.permisos[k] ? 'checked' : ''}>${t}</label>`).join('')}</div><div class="fila"><button data-e="clave" data-id="${p.id}">Nueva clave</button><button data-e="${p.activo ? 'pausa' : 'activa'}" data-id="${p.id}">${p.activo ? 'Pausar' : 'Reactivar'}</button><button data-e="quita" data-id="${p.id}">Quitar</button></div></details>` : ''}</li>`).join('')}${equipo.invitaciones.map(v => `<li><i class="yo">${cara(v)}</i><div><b>${esc(v.nombre)}</b><p class="m">Invitación pendiente, vence ${cuando(v.vence)}</p></div><button data-e="anula" data-id="${v.id}">Anular</button></li>`).join('')}</ul>`;
};
$('pest').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { pes = b.dataset.p; pintaEquipo(); } };
// mi perfil
let pfFoto = null, pfNueva = null;
const verPf = () => { $('pf-v').innerHTML = pfNueva ? `<img src="${pfNueva.u}" alt="">` : cara({ ...yo, foto: pfFoto }); $('pf-sin').hidden = !pfNueva && !pfFoto; };
const abrePf = () => { pfFoto = yo.foto || null; pfNueva = null; $('pf-foto').value = ''; $('fp').elements.nombre.value = yo.nombre; verPf(); $('pf').showModal(); };
$('editap').onclick = $('yof').onclick = abrePf;
$('pf-foto').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const b = await prepara(f, 600); pfNueva = { b, u: URL.createObjectURL(b) }; verPf(); } catch { toast('No se pudo abrir esa foto'); } };
$('pf-sin').onclick = () => { pfFoto = pfNueva = null; $('pf-foto').value = ''; verPf(); };
$('fp').onsubmit = async e => {
  e.preventDefault(); const b = e.submitter; b.disabled = true; let id = null;
  try { if (pfNueva) id = await Nana.sube(pfNueva.b); await Nana.hace({ a: 'perfil', nombre: $('fp').elements.nombre.value, foto: id || pfFoto }); $('pf').close(); toast('Perfil guardado'); }
  catch (x) { if (id) Nana.pide({ a: 'borrafoto', id }).catch(() => {}); mal(x); }
  b.disabled = false;
};
// Yape, Plin y cuentas que la clienta ve al terminar su pedido
const filaPg = (x = { t: '', n: '', q: '' }) => { const li = document.createElement('li'); li.innerHTML = `<div class="campos"><label>Medio<input data-w="t" list="l-pago" maxlength="30" placeholder="Yape" value="${esc(x.t)}"></label><label>Número o cuenta<input data-w="n" inputmode="tel" maxlength="40" placeholder="987 654 321" value="${esc(x.n)}"></label><label class="t">A nombre de<input data-w="q" maxlength="60" value="${esc(x.q)}"></label></div><p class="falta" role="alert"></p><div class="fila"><button type="button" data-w="quita">Quitar</button></div>`; $('pg-l').append(li); $('pg-m').hidden = $('pg-l').children.length > 7; };
document.addEventListener('click', e => { if (!e.target.closest('[data-pagos]')) return; $('pg-l').replaceChildren(); (cfg.pagos?.length ? cfg.pagos : [{ t: 'Yape', n: '', q: '' }]).forEach(x => filaPg(x)); $('pg').showModal(); });
$('pg-m').onclick = () => { filaPg(); $('pg-l').lastElementChild.querySelector('input').focus(); };
$('pg-l').oninput = e => { e.target.closest('li').querySelector('.falta').textContent = ''; };
$('pg-l').onclick = e => { if (e.target.closest('button')?.dataset.w !== 'quita') return; e.target.closest('li').remove(); if (!$('pg-l').children.length) filaPg(); $('pg-m').hidden = false; };
$('pg-f').onsubmit = async e => {
  e.preventDefault(); const L = [], b = $('pg-ok'); let malo = null;
  for (const li of $('pg-l').children) { const [t, n, q] = ['t', 'n', 'q'].map(k => li.querySelector(`[data-w=${k}]`).value.trim()); if (!n && !q) continue; const m = !t ? 'Escribe el medio: Yape, Plin o el banco.' : !/^[0-9][0-9 -]{5,38}[0-9]$/.test(n) ? 'Revisa el número: solo números, espacios o guiones.' : /^(yape|plin)$/i.test(t) && !numero(n) ? 'Revisa el celular: son 9 dígitos y empieza con 9.' : ''; li.querySelector('.falta').textContent = m; if (m) malo ||= li; else L.push({ t, n, q }); }
  if (malo) return malo.querySelector('[data-w=n]').focus();
  b.disabled = true; try { await Nana.ponPagos(L); cfg.pagos = L; $('pg').close(); pinta(); toast(L.length ? 'Guardado, el cliente lo verá al pedir' : 'Ya no se muestran medios de pago'); } catch (x) { mal(x); } b.disabled = false;
};
$('miqr').onclick = () => { $('qr-i').src = '../qr.png'; $('qr').showModal(); };
$('qr-b').onclick = $('wn-q').onclick = async () => { try { await entrega([new File([await (await fetch('../qr.png')).blob()], 'qr-nana-import.png', { type: 'image/png' })], `Mira el catálogo de Nana Import y haz tu pedido aquí:\n${location.origin}`); } catch { toast('No se pudo abrir el código. Revisa tu conexión.'); } };
// Grupo de WhatsApp: se guarda solo la invitación, sin lo que WhatsApp agrega detrás. El QR se dibuja aquí, igual al del catálogo
const grupoDe = v => { const m = String(v).match(/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{10,40})(?![A-Za-z0-9])/); return m ? 'https://chat.whatsapp.com/' + m[1] : ''; };
let qrG = null;
const dibujaQr = async (url, pie) => {
  if (!window.qrcode) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'qrcode.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const logo = new Image(); logo.src = '../logo.png'; await Promise.all([logo.decode(), document.fonts.load('120px Playball'), document.fonts.load('600 50px Figtree')]);
  const q = qrcode(0, 'H'); q.addData(url); q.make(); const n = q.getModuleCount(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1200; c.height = 1600;
  x.fillStyle = '#da2048'; x.fillRect(0, 0, 1200, 1600); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '120px Playball'; x.fillText('Nana Import', 600, 190); x.beginPath(); x.roundRect(120, 320, 960, 960, 80); x.fill();
  const t = Math.floor(800 / n), o = Math.round(600 - t * n / 2), y = Math.round(800 - t * n / 2); x.fillStyle = '#2b1018'; for (let f = 0; f < n; f++) for (let k = 0; k < n; k++) if (q.isDark(f, k)) x.fillRect(o + k * t, y + f * t, t, t);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(600, 800, 96, 0, 7); x.fill(); x.save(); x.beginPath(); x.arc(600, 800, 86, 0, 7); x.clip(); x.drawImage(logo, 514, 714, 172, 172); x.restore();
  x.font = '600 50px Figtree'; x.fillText(pie, 600, 1440); return new Promise(ok => c.toBlob(ok, 'image/png'));
};
const pintaG = async () => {
  const g = grupoDe($('wn-g').value); if (g && qrG?.g === g) return; qrG = { g }; const yo = qrG; $('wn-gq').hidden = true; if (!g) return;
  try { const b = await dibujaQr(g, 'Escanea y únete al grupo'); if (qrG !== yo) return; yo.b = b; const u = URL.createObjectURL(b); $('wn-gi').onload = () => URL.revokeObjectURL(u); $('wn-gi').src = u; $('wn-ga').href = g; $('wn-gq').hidden = false; } catch { if (qrG === yo) qrG = null; }
};
$('wn-g').oninput = () => { $('wn-ge').textContent = ''; pintaG(); };
$('wn-gc').onclick = () => copia(qrG.g, 'Enlace copiado'); $('wn-gb').onclick = () => entrega([new File([qrG.b], 'qr-grupo-nana-import.png', { type: 'image/png' })], `Únete a nuestro grupo de WhatsApp:\n${qrG.g}`);
// WhatsApp de la tienda: celular peruano de 9 dígitos, o de otro país con su código
const numero = v => { let n = String(v).replace(/\D/g, '').replace(/^00/, ''); if (/^9\d{8}$/.test(n)) n = '51' + n; return n.startsWith('51') ? (/^519\d{8}$/.test(n) ? n : '') : /^\d{10,15}$/.test(n) ? n : ''; };
const lindo = n => /^519\d{8}$/.test(n) ? n.slice(2).replace(/(...)(?=.)/g, '$1 ') : '+' + n;
// Hasta 5, cada uno con quién atiende. El primero es el principal
const numeros = () => cfg.whatsapps?.length ? cfg.whatsapps : cfg.whatsapp ? [{ n: numero(cfg.whatsapp) || String(cfg.whatsapp).replace(/\D/g, ''), q: '' }] : [];
const filaWa = (x = { n: '', q: '' }) => { const li = document.createElement('li'); li.innerHTML = `<div class="campos"><label>Quién atiende<input data-w="q" maxlength="30" placeholder="Nana, ventas" value="${esc(x.q)}"></label><label>Número<input data-w="n" type="tel" inputmode="tel" maxlength="20" placeholder="987 654 321" value="${x.n ? esc(lindo(x.n)) : ''}"></label></div><p class="falta" role="alert"></p><div class="fila"><a class="b" target="_blank" rel="noopener">Probar</a><button type="button" data-w="copia">Copiar enlace</button><button type="button" data-w="quita">Quitar</button></div>`; $('wn-l').append(li); mideWa(li); };
const mideWa = li => { const n = numero(li.querySelector('[data-w=n]').value), a = li.querySelector('a'); a.hidden = li.querySelector('[data-w=copia]').hidden = !n; if (n) a.href = wa(n, '¡Hola! Esta es una prueba del catálogo de *Nana Import* '); $('wn-m').hidden = $('wn-l').children.length > 4; };
const leeWa = () => [...$('wn-l').children].map(li => ({ li, v: li.querySelector('[data-w=n]').value.trim(), q: li.querySelector('[data-w=q]').value.trim() }));
document.addEventListener('click', e => { if (!e.target.closest('[data-wa]')) return; $('wn-l').replaceChildren(); const L = numeros(); (L.length ? L : [undefined]).forEach(x => filaWa(x)); $('wn-i').src = '../qr.png'; $('wn-g').value = cfg.grupo || ''; $('wn-ge').textContent = ''; pintaG(); $('wn').showModal(); $('wn').scrollTop = 0; });
$('wn-m').onclick = () => { filaWa(); $('wn-l').lastElementChild.querySelector('input').focus(); };
$('wn-l').oninput = e => { const li = e.target.closest('li'); li.querySelector('.falta').textContent = ''; mideWa(li); };
$('wn-l').onclick = e => { const q = e.target.closest('button')?.dataset.w, li = e.target.closest('li'); if (q === 'copia') copia('https://wa.me/' + numero(li.querySelector('[data-w=n]').value), 'Enlace copiado'); if (q === 'quita') { li.remove(); if (!$('wn-l').children.length) filaWa(); $('wn-m').hidden = false; } };
$('wn-f').onsubmit = async e => {
  e.preventDefault(); const L = [], b = $('wn-ok'); let malo = null;
  for (const { li, v, q } of leeWa()) { if (!v && !q) continue; const n = numero(v), m = !n ? 'Revisa el número: son 9 dígitos y empieza con 9. Si es de otro país, escribe también su código.' : L.some(x => x.n === n) ? 'Ese número ya está arriba.' : ''; li.querySelector('.falta').textContent = m; if (m) malo ||= li; else L.push({ n, q }); }
  if (malo) return malo.querySelector('[data-w=n]').focus();
  const tg = $('wn-g').value.trim(), g = grupoDe(tg); if (tg && !g) { $('wn-ge').textContent = 'Ese enlace no es de un grupo. En WhatsApp: Info del grupo, Enlace de invitación, Copiar.'; return $('wn-g').focus(); }
  b.disabled = true; try { if (g !== (cfg.grupo || '')) { await Nana.ponGrupo(g); cfg.grupo = g; } await Nana.ponWhatsapp(L); cfg.whatsapps = L; cfg.whatsapp = L[0]?.n || ''; $('wn').close(); pinta(); toast(L.length ? 'Guardado, ya está en el catálogo' : 'El catálogo quedó sin WhatsApp'); } catch (x) { mal(x); } b.disabled = false;
};
// papelera
const pintaPa = () => {
  const L = papelera || []; $('pa-v').hidden = !L.length;
  $('pa-l').nuevo = L.map(i => { const q = Math.max(0, 30 - Math.floor((Date.now() - new Date(i.borrado)) / 864e5)); return `<li><img src="${Nana.foto(i.foto, true)}" crossorigin loading="lazy" alt=""><div><b>${esc(completo(i))}</b><p class="m">${i.borrado_por ? `Lo eliminó ${esc(i.borrado_por)}. ` : ''}${q === 1 ? 'Queda 1 día' : `Quedan ${q} días`}</p></div><button data-r="${i.id}">Recuperar</button></li>`; }).join('') || '<li>No hay nada en la papelera.</li>';
};
$('papelera').onclick = () => { pintaPa(); $('pa').showModal(); };
$('pa-l').onclick = async e => { const b = e.target.closest('[data-r]'); if (!b) return; b.disabled = true; try { await Nana.hace({ a: 'recupera', id: b.dataset.r }); toast('Recuperado, ya está en Productos'); } catch (x) { mal(x); b.disabled = false; } };
$('pa-v').onclick = () => confirma('Vaciar papelera', `Se ${papelera.length === 1 ? 'borra 1 producto' : `borran ${papelera.length} productos`} para siempre, con sus fotos. Las ventas registradas se conservan.`, 'Borrar para siempre', async () => { while ((await Nana.pide({ a: 'vacia' })).n === 50); await Nana.trae(); toast('Papelera vacía'); });
// código para recuperar la clave
document.addEventListener('click', e => { if (!e.target.closest('[data-rescate]')) return; $('frs').reset(); $('rs-1').hidden = $('rs-b').hidden = false; $('rs-2').hidden = true; $('rs-c').textContent = ''; $('rs').showModal(); });
$('frs').onsubmit = async e => { e.preventDefault(); const b = $('rs-b'); if (b.hidden) return; b.disabled = true; try { const d = await Nana.hace({ a: 'rescate', clave: $('frs').elements.clave.value }); $('frs').reset(); $('rs-c').textContent = d.codigo; $('rs-1').hidden = b.hidden = true; $('rs-2').hidden = false; } catch (x) { mal(x); } b.disabled = false; };
$('rs-g').onclick = async () => { const t = `Código de recuperación de Nana Import\nUsuario: ${yo.usuario}\nCódigo: ${$('rs-c').textContent}`; if (tactil && navigator.share) { try { return await navigator.share({ text: t }); } catch (x) { if (x.name === 'AbortError') return; } } copia(t, 'Copiado'); };
$('fqe').onsubmit = async e => { e.preventDefault(); const b = e.submitter; b.disabled = true; try { await Nana.ponEquipo($('fqe').elements.clave.value); $('qe').close(); toast('Clave del equipo cambiada'); } catch (x) { mal(x); } b.disabled = false; };
$('clave').onclick = () => { $('fc').reset(); $('mc').showModal(); };
$('fc').onsubmit = async e => { e.preventDefault(); const b = e.submitter, f = $('fc').elements; b.disabled = true; try { await Nana.pide({ a: 'miclave', actual: f.actual.value, nueva: f.nueva.value }); $('mc').close(); toast('Clave cambiada'); } catch (x) { mal(x); } b.disabled = false; };
const muestraEnlace = (t, p, u) => { $('lit').textContent = t; $('li-p').textContent = p; $('li-u').textContent = u; $('li-b').onclick = () => enlaza(u, t); $('li').showModal(); };
const raiz = () => location.href.split(/[#?]/)[0];
$('equipo').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; if (b.id === 'invita') return abreIv(); if (b.id === 'cambiaqe') { $('fqe').reset(); return $('qe').showModal(); }
  const { e: q, id } = b.dataset, p = equipo.personas.find(x => x.id === id), n = p?.nombre || p?.usuario;
  if (!q) return; const s = equipo.solicitudes?.find(x => x.id === id); if (q === 'si') return abreIv(s);
  try {
    if (q === 'no') confirma('Rechazar a ' + s.nombre, 'Se borra su solicitud y no podrá entrar.', 'Rechazar', async () => { await Nana.hace({ a: 'miembro', que: 'quita', id }); toast('Listo'); });
    else if (q === 'clave') { const d = await Nana.hace({ a: 'clave', id }); muestraEnlace('Nueva clave para ' + n, 'Envíaselo solo a esa persona. Sirve una vez y vence en 7 días.', raiz() + '#clave-' + d.codigo); }
    else if (q === 'quita') confirma('Quitar a ' + n, 'Ya no podrá entrar. Lo que subió se conserva.', 'Quitar', async () => { await Nana.hace({ a: 'miembro', que: 'quita', id }); toast('Listo'); });
    else { await Nana.hace({ a: 'miembro', que: q, id }); toast('Listo'); }
  } catch (x) { mal(x); }
};
$('equipo').onchange = async e => { const { id, perm } = e.target.dataset; if (!perm) return; const p = equipo.personas.find(x => x.id === id); try { await Nana.hace({ a: 'miembro', que: 'permisos', id, permisos: { ...p.permisos, [perm]: e.target.checked } }); toast('Permisos guardados'); } catch (x) { mal(x); pintaEquipo(); } };
let aprueba = null;
const abreIv = s => { aprueba = s || null; $('fi').reset(); $('ivt').textContent = s ? 'Aprobar a ' + s.nombre : 'Invitar a tu equipo'; $('iv-n').hidden = !!s; $('fi').elements.nombre.value = s?.nombre || ''; $('iv-b').textContent = s ? 'Aprobar' : 'Crear invitación'; $('iv').showModal(); };
$('fi').onsubmit = async e => { e.preventDefault(); const f = $('fi').elements, n = f.nombre.value.trim(); const permisos = { ventas: f.ventas.checked, costos: f.costos.checked, borrar: f.borrar.checked }; e.submitter.disabled = true; try { if (aprueba) { await Nana.hace({ a: 'aprueba', id: aprueba.id, permisos }); $('iv').close(); toast(n + ' ya puede entrar'); e.submitter.disabled = false; return; } const d = await Nana.hace({ a: 'invita', nombre: n, permisos }); $('iv').close(); muestraEnlace('Invitación para ' + n, 'Envíasela solo a esa persona. Sirve una vez y vence en 7 días.', raiz() + '#invita-' + d.codigo); } catch (x) { mal(x); } e.submitter.disabled = false; };
let hechoAj = false;
const pintaAjustes = () => {
  if (!cargado || !jefa() || hechoAj) return; hechoAj = true; const c = (k, t, x = '') => `<label>${t}<input name="${k}" ${x}></label>`;
  $('ajustes').innerHTML = `<form id="fa"><button type="button" data-wa>Números de WhatsApp</button><button type="button" data-pagos>Yape, Plin y cuentas</button><button type="button" data-plazo>Plazo para pagar lo separado</button>${c('instagram', 'Instagram', 'placeholder="@nanaimport"')}<label>Cómo comprar (un paso por línea)<textarea name="pasos" rows="4"></textarea></label><label>Apariencia del catálogo<select name="tema"><option value="nana">Nana Import</option><option value="rojo">Rojo</option><option value="navidad">Navidad</option></select></label>${c('contacto', 'Contacto en el PDF y al pie de la web')}${c('extra', 'Línea final de cada texto (opcional)')}${c('extraNavidad', 'Línea extra, solo con la apariencia Navidad')}${c('moneda', 'Símbolo de precio')}<label class="ck"><input type="checkbox" name="desc">Incluir la descripción en los textos</label><button class="p">Guardar ajustes</button></form>`;
  const f = $('fa').elements, K = ['instagram', 'pasos', 'tema', 'contacto', 'extra', 'extraNavidad', 'moneda']; for (const k of K) f[k].value = cfg[k]; f.desc.checked = cfg.desc;
  $('fa').onsubmit = async e => {
    e.preventDefault(); const d = { ...cfg }; for (const k of K) d[k] = f[k].value.trim(); d.desc = f.desc.checked;
    e.submitter.disabled = true; try { await Nana.hace({ a: 'ajustes', datos: d }); toast('Ajustes guardados'); } catch (x) { mal(x); } e.submitter.disabled = false;
  };
};
$('salir').onclick = Nana.sale; $('enlace').onclick = () => enlaza(Nana.publico, 'Catálogo Nana Import', '🛍️ *Catálogo Nana Import*\nCompra fácil, recibe seguro.\n\nMira los productos y haz tu pedido aquí 👇\n'); $('ver').href = Nana.publico;

// ---------- catálogo en páginas ----------
let paginas = [], turno = 0;
const crear = async L => {
  if (L.length > 100) return toast('Son muchos para un PDF. Elige hasta 100 productos o comparte el enlace del catálogo.');
  const yoT = ++turno, t = Hojas.T[$('tema').value], n = +$('porhoja').value; crear.L = L; Hojas.usa(cfg); $('hojas').replaceChildren(); $('pdf').disabled = true; $('hop').textContent = 'Armando las páginas'; if (!$('ho').open) $('ho').showModal();
  try {
    await Promise.all(Hojas.FUENTES.map(f => document.fonts.load(f))).catch(() => {}); const bl = [], mete = async c => bl.push(await new Promise(r => c.toBlob(r, 'image/jpeg', .92))), im = i => Hojas.imagenDe(Nana.foto(i.foto));
    if (L.length > 1) { await mete(Hojas.portada(t, await Hojas.imagenDe('../logo.png'), await Promise.all(L.slice(0, 2).map(im)))); if (cfg.pasos.trim()) await mete(Hojas.pasos(t)); }
    for (let k = 0; k < L.length; k += n) { $('hop').textContent = `Armando ${Math.min(k + n, L.length)} de ${L.length} productos`; await mete(await Hojas.hoja(t, L.slice(k, k + n).map(i => Promo.aplica(i, Promo.vivas(cfg.promos))))); if (yoT !== turno) return; }
    if (yoT !== turno) return; paginas.forEach(p => URL.revokeObjectURL(p.url)); paginas = bl.map(b => ({ b, url: URL.createObjectURL(b) }));
    paginas.forEach((p, k) => { const d = document.createElement('div'), m = new Image(), b = document.createElement('button'); m.src = p.url; m.alt = 'Página ' + (k + 1); b.textContent = 'Guardar página ' + (k + 1); b.onclick = () => entrega([new File([p.b], `nana-import-${k + 1}.jpg`, { type: 'image/jpeg' })]); d.append(m, b); $('hojas').append(d); });
    const f = L.filter(i => falta(i).length).length; $('hop').textContent = (f ? `Ojo: ${f} ${f === 1 ? 'producto no tiene' : 'productos no tienen'} nombre o precio. ` : '') + 'Guarda las páginas y envíalas por WhatsApp.'; $('pdf').disabled = false;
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

// ---------- avisos al celular ----------
const Avisos = (() => {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), hay = 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator;
  let sub = null, visto = false; const manda = (s, mas) => { const k = s.toJSON(); return Nana.pide({ a: 'aviso', destino: k.endpoint, p256dh: k.keys.p256dh, auth: k.keys.auth, ...mas }); };
  const listo = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no({ code: 'listo' }), 10000))]);
  const estado = () => !hay ? (ios && Instalar.falta() ? 'instala' : 'no') : Notification.permission === 'denied' ? 'bloqueado' : sub && Notification.permission === 'granted' ? 'si' : 'falta';
  const pintaA = () => { $('avisar').hidden = !puede('ventas') || estado() === 'no'; $('avisar').lastElementChild.textContent = 'Avisos de pedidos' + (estado() === 'si' ? ': activados' : ''); };
  const pide = async () => {
    // El permiso se pide en el mismo toque; si no, el iPhone no lo muestra
    if (await Notification.requestPermission() !== 'granted') return toast('No diste permiso. Puedes activarlos cuando quieras desde Perfil.');
    const r = await listo(), { llave } = await Nana.pide({ a: 'llave' }), clave = Uint8Array.from(atob(llave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave }), d = await manda(s, { prueba: true }); sub = s; pinta(); pintaA();
    toast(d.llego >= 200 && d.llego < 300 ? 'Listo. Te acaba de llegar un aviso de prueba.' : 'Avisos activados, pero la prueba no salió. Intenta otra vez en un rato.');
  };
  const quita = async () => { const s = sub; if (!s) return; sub = null; await Nana.pide({ a: 'aviso', destino: s.endpoint, quita: true }).catch(() => {}); await s.unsubscribe().catch(() => {}); };
  const toca = async () => {
    const e = estado();
    if (e === 'instala') return confirma('Primero instala la app', 'En iPhone los avisos solo funcionan con la app instalada en la pantalla de inicio. Ábrela desde ahí y vuelve a tocar este botón.', 'Ver cómo instalar', async () => { $('co').close(); setTimeout(() => document.querySelector('[data-instala]')?.click()); });
    if (e === 'bloqueado') return confirma('Los avisos están bloqueados', 'Entra a los ajustes de tu celular, busca Nana Admin o tu navegador y permite las notificaciones.', 'Entendido', async () => {});
    if (e === 'si') return confirma('Desactivar avisos', 'Este celular ya no avisará cuando llegue un pedido.', 'Desactivar', async () => { await quita(); pinta(); pintaA(); toast('Avisos desactivados en este celular'); });
    $('avisar').disabled = true; try { await pide(); } catch { toast('No se pudieron activar los avisos. Intenta otra vez.'); } $('avisar').disabled = false;
  };
  document.addEventListener('click', e => { if (e.target.closest('#avisar, [data-avisar]')) toca(); });
  navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.ver === 'pedidos' && cargado && !document.querySelector('dialog[open]')) { ves = 'pedidos'; pver = 'abierto'; ir('ventas'); } if (e.data?.ver) Nana.trae(); });
  // Al abrir se vuelve a registrar este celular, por si cambió su dirección o la sesión
  const revisa = async () => { if (visto || !puede('ventas')) return; visto = true; pintaA(); if (!hay) return; try { sub = await (await listo()).pushManager.getSubscription(); if (sub && Notification.permission === 'granted') await manda(sub); } catch {} pintaA(); pinta(); };
  return { estado, revisa, pinta: pintaA, quita };
})();

// ---------- instalar y arrancar ----------
$('exporta').onclick = () => $('xp').showModal(); $('xp').addEventListener('click', e => { if (e.target.closest('.menu button')) $('xp').close(); }, true);
function pinta() {
  $('borrar').hidden = !puede('borrar'); $('borrar').classList.toggle('pri', filtro === 'agotado' || filtro === 'vendido'); // primero donde más se usa
  $('pie').hidden = !sel.size || donde !== 'productos'; ({ inicio: pintaInicio, productos: pintaProductos, ventas: pintaVentas, mas: () => { pintaEquipo(); pintaAjustes(); } })[donde]();
}
const primera = () => {
  $('tema').value = cfg.tema; const h = location.hash; if (h === '#compartido') abreBuzon().catch(() => {}); if (h === '#subir') { history.replaceState(null, '', location.pathname); abreSubir(); } if (h === '#ventas') ir('ventas');
};
ir('inicio');
// Las vistas se piden aparte y cada 5 minutos: así una clienta mirando no obliga a bajar todo de nuevo
let vistoA = 0; const traeVistas = () => { if (Date.now() - vistoA < 3e5) return; vistoA = Date.now(); Nana.vistas().then(v => { if (v && JSON.stringify(v) !== JSON.stringify(vistas)) { vistas = v; if (!document.querySelector('dialog[open]')) pinta(); } }).catch(() => { vistoA = 0; }); };
Nana.empieza(d => {
  yo = d.yo; items = Tipos.completa(d.prendas); ventas = d.ventas; movs = d.movimientos; sabeLeer = Nana.sabeLeer(); equipo = d.equipo; actividad = d.actividad; papelera = d.papelera || null; deudas = d.deudas || null; traeVistas(); llegaron(d.pedidos || null); cfg = { ...BASE, ...d.ajustes }; if (!Hojas.T[cfg.tema]) cfg.tema = 'nana'; Hojas.usa(cfg);
  const ids = new Set(items.map(i => i.id)); for (const k of sel) if (!ids.has(k)) sel.delete(k);
  for (const k of ['marca', 'categoria']) $('l-' + k).replaceChildren(...[...new Set(items.map(i => i[k]).filter(Boolean))].sort().map(v => new Option(v, v)));
  const p = !cargado; cargado = true; pintaEquipo(); pinta(); if (p) primera(); Avisos.pinta(); Avisos.revisa();
}, aviso);
}
