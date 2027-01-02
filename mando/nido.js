/* MANDO: une Dinero (CAJA), Deudas (CrediCero) y Agenda (FOCO). Cada parte trabaja en su marco; aquí se juntan. */
(() => {
const $ = (i) => document.getElementById(i), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, pon = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const I = { alerta: '<path d="M12 4 3 19.500h18zM12 10v4.500M12 17v.01"/>', sig: '<path d="m9 5 7 7-7 7"/>', agenda: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>', dinero: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10.500h18"/>', hoy: '<path d="M4 11 12 4l8 7v8.500H4z"/>', caja: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.500h18M7 15h3"/>', credi: '<ellipse cx="12" cy="6.500" rx="7" ry="2.800"/><path d="M5 6.500v5c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-5M5 11.500v5c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-5"/>', foco: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
  pin: '<path d="M9 4h6l-1 6 3.500 3.500h-11L10 10z"/><path d="M12 13.500V20"/>', comp: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 12H5v8h14v-8h-1"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>', mes: '<path d="M3 17c3 0 3-6 6-6s3 4 6 4 3-9 6-9"/><circle cx="9" cy="11" r="1.600"/><circle cx="15" cy="15" r="1.600"/>', todo: '<rect x="4" y="4" width="7" height="9" rx="2"/><rect x="13" y="4" width="7" height="5" rx="2"/><rect x="13" y="11" width="7" height="9" rx="2"/><rect x="4" y="15" width="7" height="5" rx="2"/>', candado: '<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', gra: '<path d="M5 20v-6M12 20V6M19 20v-9"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>', fuego: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1.500 2 2 2 .5-3-.5-5 1-8z"/>', estrella: '<path d="m12 4 2.400 5 5.600.700-4 3.900 1 5.400-5-2.700L7 19l1-5.400-4-3.900 5.600-.700z"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', busca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', ojo: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  out: '<path d="M7 17 17 7M9 7h8v8"/>', in: '<path d="M17 7 7 17M15 17H7V9"/>', vou: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', tr: '<path d="M4 9h15l-3.500-3.500M20 15H5l3.500 3.500"/>', ok: '<path d="m5 12.500 5 5L19 7"/>', reloj: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 3h5"/>', campana: '<path d="M6 17v-6a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', per: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20c1-4 4-6 7.500-6s6.500 2 7.500 6"/>', envia: '<path d="M12 19V5M6 11l6-6 6 6"/>', copia: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14"/>' };
Object.assign(I, { comida: '<path d="M7 4v16M4.500 4v5a2.500 2.500 0 0 0 5 0V4M17 20V4c-3 1.500-3.500 5-3.500 8H17"/>', auto: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2"/>', bolsa: '<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/>', copa: '<path d="M6 4h12l-1 6a5 5 0 0 1-10 0zM12 15v5M8.500 20h7"/>', rayo: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>', salud: '<path d="M12 5v14M5 12h14"/><rect x="3" y="3" width="18" height="18" rx="5"/>', avion: '<path d="m3 13 18-8-6 15-3.500-6z"/>', libro: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>', punto: '<circle cx="12" cy="12" r="8"/><path d="M8.500 12h7"/>', reloj: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>', borra: '<path d="M9 6h11v12H9l-6-6zM12.500 9.500l4 5M16.500 9.500l-4 5"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>', puntos: '<path stroke-width="3" d="M12 5.500v.01M12 12v.01M12 18.500v.01"/>', sube: '<path d="M12 19V5M6 11l6-6 6 6"/>', nfc: '<path d="M7 9a6 6 0 0 1 0 6M11 7a10 10 0 0 1 0 10M15 5a14 14 0 0 1 0 14"/>' });
const ICAT = { comida: 'comida', mercado: 'bolsa', compras: 'bolsa', transporte: 'auto', viajes: 'avion', casa: 'hoy', servicios: 'rayo', suscripciones: 'rayo', salidas: 'copa', salud: 'salud', educacion: 'libro', deudas: 'credi', pagos: 'credi', ingreso: 'in' }, TINTA = { comida: '#eab437', mercado: '#3cc18b', compras: '#f4d160', transporte: '#4a8fe6', viajes: '#25b3cc', casa: '#5f85dd', servicios: '#cfa23c', suscripciones: '#82a8f0', salidas: '#4873d8', salud: '#4cc9d8', educacion: '#3a9cc4', gaming: '#5279d2', familia: '#f6dd94', deudas: '#e0566a', pagos: '#d19a24', ingreso: '#34cb8c', otros: '#7f97bd' }, tinta = (c) => TINTA[norma(c || '')] || '#a9bbdc',
  TI = { in: '#4fd1a5', ok: '#4fd1a5', gra: '#7db4ff', agenda: '#7db4ff', menu: '#7db4ff', credi: '#ffbe5c', estrella: '#ffbe5c', meta: '#ffbe5c', reloj: '#ffbe5c', out: '#ff8a78', fuego: '#ff8a78', campana: '#ff8a78', candado: '#7db4ff', copia: '#b9a2ff', vou: '#b9a2ff', tr: '#5cc8ea', mic: '#ffbe5c', mas: '#7db4ff', bus: '#5cc8ea' },
  tq = (i, c) => `<i class="tq ca_" style="--c:${c || TI[i] || '#7db4ff'}">${ic(i)}</i>`, icat = (x) => x.tipo === 'tr' ? tq('tr') : x.tipo === 'in' ? tq('in', '#56e3ae') : tq(ICAT[norma(x.cat || '')] || 'punto', tinta(x.cat)), MCOL = ['rgb(var(--hb3b1ff))'];
Object.assign(I, { meta: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".600"/>', varita: '<path d="m5 19 10-10M13 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.700 1.300L21 13l-1.300.700L19 15l-.700-1.300L17 13l1.300-.700z"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>', luna: '<path d="M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500z"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>', ojo: '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.600"/>' });
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const NOM = { hoy: 'Hoy', agenda: 'Agenda', dinero: 'Dinero', deudas: 'Deudas', mas: 'Más', busca: 'Buscar', caja: 'Dinero ', credi: 'Deudas ', foco: 'Agenda ', analisis: 'Análisis', semana: 'Tu semana' }, PARTES = ['caja', 'credi', 'foco'];
const SUB = { caja: [['inicio', 'Cuentas'], ['movs', 'Historial'], ['vou', 'Vouchers'], ['ana', 'Análisis'], ['chat', 'Chat']], credi: [['hoy', 'Resumen'], ['debo', 'Yo debo'], ['medeben', 'Me deben'], ['plan', 'Plan'], ['pagos', 'Pagos'], ['tengo', 'Mis números']], foco: [['avisos', 'Recordatorios'], ['listas', 'Listas'], ['habitos', 'Hábitos'], ['fechas', 'Fechas']] };
const DE = { caja: 'inicio', credi: 'hoy', foco: 'listas' }, F = {}, ve = { ...DE }; let sec = 'hoy', tP = 0, tPan = 0, elige = null, destino = '', cuentaYa = null;
const app = (k) => { try { const a = F[k] && F[k].contentWindow.APP; return a && a.lista() ? a : null; } catch (e) { return null; } };
const espera = (f, ms = 20000) => new Promise((ok, no) => { const t0 = Date.now(), v = () => { const r = f(); r ? ok(r) : Date.now() - t0 > ms ? no(new Error('tarda')) : setTimeout(v, 80); }; v(); });
const lista = (k) => espera(() => app(k));
const recarga = async (k) => { const w = F[k].contentWindow; try { delete w.APP; w.APP = null; } catch (e) {} F[k].src = k + '/index.html'; await lista(k); };

/* ---------- lo que las partes le cuentan a MANDO ---------- */
let enlaces = lee('nido-enlaces', []); const guardaE = () => pon('nido-enlaces', enlaces = enlaces.slice(-80));
const norma = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
let mide = false;
window.NIDO = {
  /* Lo que puedes gastar hoy nunca pasa de lo que necesitas para llegar al próximo mes. */
  tope: (v) => { if (mide || v <= 0 || !app('caja') || !app('credi') || !app('foco')) return v; mide = true; try { return Math.min(v, Math.max(0, ...[Math.min(...futuro().D.map((x) => x.v)) - app('caja').enFija(apartado(fija().id))])); } catch (e) { return v; } finally { mide = false; } },
  partes: (k) => app(k), fotosT: () => app('foco')?.fotos?.() || [], domingo: () => domingoH(),
  cambio: () => { clearTimeout(tP); tP = setTimeout(junta, 250); },
  /* FOCO cambió de pantalla por dentro: la barra lo sigue. */
  vistaFoco: (v) => { if (mEst !== 'foco') return; const k = v === 'hoy' || v === 'agenda' ? v : 'foco'; if (k === 'foco') ve.foco = v; if (k !== sec) { k === 'foco' ? cam.push([sec]) : cam = []; sec = k; marcos(); try { history.replaceState(null, '', '#' + k); } catch (e) {} } pintaTop(); },
  tapa: (si) => { if (!flo && mEst === 'foco') { alto(si); if (si) $('pan').hidden = true; else junta(); return; } if (flo) { clearTimeout(floT); if (si) flo.ab = true; else if (flo.ab) floT = setTimeout(finFlo, 380); return; } document.body.classList.toggle('tapa', si); if (si) $('pan').hidden = true; },
  accion: (a) => { const n = { gasto: 'gasto', ingreso: 'ingreso', transferir: 'transferir', nuevacuenta: 'cuentanueva', nuevofijo: 'fijonuevo' }[a]; if (n) { finFlo(); setTimeout(() => haz(n), 0); } return !!n; },
  enVista: (k, v) => { if (!flo || flo.k !== k) return; finFlo(); ve[k] = v; if (sec !== k) setTimeout(() => va(k, v), 0); }, movCambia: (a, b) => { const x = enlaces.find((y) => y.mov === a); if (x) { x.mov = b; guardaE(); } },
  /* Lo apartado en tareas con precio. Las deudas van aparte: no tocan Dinero. */
  cuotasMes: () => { const hoy = new Date(), fin = ymd(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)); try { return app('foco').conMonto().filter((x) => x.mon === 'PEN' && x.f <= fin).reduce((a, x) => a + x.m, 0); } catch (e) { return 0; } },
  caraHoy, giraHoy: () => giraCara('hoy'), sorteo: () => hojaSorteo(),
  retosH, reto: tocaReto, norma, async tareaPagada(o) { const x = await alGasto({ tipo: 'out', t: o.t, m: o.m, mon: o.mon, cat: 'Pagos' }); if (x) { enlaces.push({ mov: x.mov, ids: [], tarea: o.id }); guardaE(); avisa(`${o.t}: hecho, y salió de ${x.n}.`, async () => { enlaces = enlaces.filter((y) => y.mov !== x.mov); guardaE(); await app('caja').quita(x.mov); await app('foco').hecha(o.id); junta(); }); } junta(); },
  movio, quitados(ids) { const q = enlaces.filter((x) => x.ids.length && x.ids.every((i) => ids.includes(i))); if (!q.length) return; enlaces = enlaces.filter((x) => !q.includes(x)); guardaE(); q.forEach((x) => app('caja')?.quita(x.mov)); },
  movQuitado(id) { const x = enlaces.find((y) => y.mov === id); if (!x) return; enlaces = enlaces.filter((y) => y !== x); guardaE(); if (!x.ids.length) return; app('credi')?.deshaz(x.ids); avisa('También lo quité de tus deudas.'); },
  hueco: hojaHueco, haz: (a) => haz(a), dinero: (a) => hojaMovNuevo(a === 'ingreso' ? 'in' : 'out'), avisos: hojaAvisos, cuenta: hojaCuenta, donde: (k, v) => { if (SUB[k].some((x) => x[0] === v)) { ve[k] = v; if (sec === k) pintaTop(); } },
};
async function alGasto(o) { const c = app('caja'), L = c.estado().cuentas.filter((x) => x.moneda === o.mon); if (!L.length) return null; const id = L.length === 1 ? L[0].id : await cualCuenta(o, L); if (!id) return null; return { mov: await c.anota({ ...o, cuenta: id }), n: L.find((x) => x.id === id).nombre }; }
/* Deudas lleva su propia cuenta: un pago o un cobro ahí no mueve nada en Dinero. */
function movio(o) {
  junta(); avisa(o.cat === 'Deudas' || o.tipo === 'in' ? dicePago(o) : `${o.t}: anotado en Deudas.`, () => { app('credi').deshaz(o.ids, o.antes); junta(); });
}
const corto = (t, n = 30) => t.length > n ? t.slice(0, n - 1).trim() + '…' : t;
function dicePago(o) {
  const c = app('credi'), L = c.todas(), E = c.copia(), pa = o.cat === 'Deudas', r = (pa ? E.pagos : E.recibos).find((x) => x.id === o.ids[0]) || {}, y = (pa ? L.debo : L.cobros).find((x) => x.id === r.deuda), m = FM(o.m, o.mon), t = corto(o.t);
  if (!pa) return y ? `${t} te pagó ${m}. Te debe ${FM(y.saldo, o.mon)}.` : `${t} ya te pagó todo.`;
  return `Pagaste ${m} de ${t}${t.endsWith('…') ? '' : '.'} ${!y ? 'Ya no la debes.' : y.k === 'cuenta' && !y.pag ? `La próxima es ${corta(y.prox.f).toLowerCase()}.` : `Te faltan ${FM(y.saldo, o.mon)}.`}`;
}
function cualCuenta(o, L) {
  const c = app('caja'); return new Promise((ok) => { elige = ok; hoja(o.tipo === 'out' ? '¿De qué cuenta salió?' : '¿A qué cuenta entró?', `<p>${esc(o.t)}, ${esc(c.fmt(o.m, o.mon))}</p>${L.map((x) => `<button type="button" class="op" data-cta="${esc(x.id)}" style="--k:${esc(x.color)}"><i></i><span>${esc(x.nombre)}<small>Tienes ${esc(c.fmt(x.saldo, x.moneda))}</small></span></button>`).join('')}<button type="button" class="lnk an" data-cta="">De ninguna</button>`); });
}
/* Antes Deudas copiaba tu total de Dinero. Una sola vez por equipo vuelve la cifra que pusiste en CrediCero. */
let fondoP = false;
async function fondoSuyo() {
  if (fondoP || lee('mando-fondo', 0)) return; const c = app('caja'), d = app('credi'); if (!c || !d) return; if (!c.sesion()) { if (!vacia()) { d.fondo(0); pon('mando-fondo', 1); } return; }
  fondoP = true; try { const [r] = await nube('GET', '/rest/v1/libretas?select=fondo:datos->fondo,al:datos->fondoAl', undefined, await c.token()); d.fondo(+(r && r.fondo) || 0, r && r.al); pon('mando-fondo', 1); if (sec === 'deudas') pintaHoy(); } catch (e) { setTimeout(() => { fondoP = false; }, 6e4); }
}
function junta() {
  const c = app('caja'); fondoSuyo();
  const f = app('foco'); if (c && f && enlaces.some((x) => x.tarea)) { const ab = f.abiertas(), q = enlaces.filter((x) => x.tarea && ab.has(x.tarea)); if (q.length) { enlaces = enlaces.filter((x) => !q.includes(x)); guardaE(); q.forEach((x) => c.quita(x.mov)); } }
  if (!flo) pintaHoy(); pintaRetos(); luegoAv();
}

/* ---------- lo que engancha: tres de hoy, racha de cuentas y la siguiente deuda en caer ---------- */
const sinGasto = () => lee('mando-cero', []), anotoHoy = (f = hoyF()) => sinGasto().includes(f) || !!app('caja')?.dia(f).l.length;
let retAnt = null;
function retos() {
  const f = app('foco'); if (!f) return null; const h = hoyF(), { n, ok, hay } = f.habHoy();
  return [{ k: 't', ok: f.hechasEl(h) > 0, t: 'Cierra una tarea', y: 'Tarea cerrada', i: 'ok' }, { k: 'h', ok: hay > 0 && ok === n, t: hay ? `Hábitos ${ok} de ${n}` : 'Crea un hábito', y: n ? 'Hábitos listos' : 'Hoy sin hábitos', i: 'fuego' }, { k: 'g', ok: anotoHoy(h), t: 'Anota tu plata', y: 'Cuentas al día', i: 'dinero' }];
}
/* La racha sale de tus datos: no se pierde al cambiar de equipo ni al borrar el navegador. */
const lleno = (d) => { const f = app('foco'); return f.hechasEl(d) > 0 && f.habEl(d) && anotoHoy(d); };
const rachaH = () => { if (!app('foco') || !app('caja')) return 0; let n = 0, d = hoyF(); if (!lleno(d)) d = mas_(d, -1); while (n < 400 && lleno(d)) { n++; d = mas_(d, -1); } return n; };
function retosH() {
  const R = retos(); if (!R) return ''; const n = R.filter((x) => x.ok).length, r = rachaH();
  return `<div class="ret ${n === 3 ? 'full' : ''}"><p><b>${n === 3 ? '¡Día completo!' : 'Tus 3 de hoy'}</b><span>${r ? `Racha de ${r} ${r === 1 ? 'día' : 'días'}` : `${n} de 3`}</span></p><div>${R.map((x) => `<button type="button" data-reto="${x.k}" class="${x.ok ? 'ok' : ''}" aria-label="${x.ok ? x.y + ', listo' : x.t}"><i>${ic(x.ok ? 'ok' : x.i)}</i>${x.ok ? x.y : x.t}</button>`).join('')}</div>${app('foco').estado().hoy.length > 1 ? `<button type="button" class="sob" data-reto="r">${ic('rayo')}<span><b>¿Por dónde empiezo?</b><small>Elijo una tarea por ti</small></span></button>` : ''}</div>`;
}
function pintaRetos() {
  const R = retos(); if (!R || !app('caja')?.lista()) return; const n = R.filter((x) => x.ok).length, h = hoyF();
  if (n === 3 && retAnt !== null && retAnt < 3 && sec === 'hoy' && lee('mando-fiesta', '') !== h) { pon('mando-fiesta', h); chispas(innerWidth / 2, innerHeight * .4, 44, 190); avisa(`Día completo. Racha de ${rachaH()} ${rachaH() === 1 ? 'día' : 'días'}.`); } retAnt = n;
  try { const d = F.foco.contentDocument.querySelector('.dayinfo'); if (d && !d.querySelector('.pts')) d.innerHTML = app('foco').cabeza(); } catch (e) {}
  try { const e = F.foco.contentDocument.getElementById('retos'), x = retosH(); if (e && e.innerHTML !== x && e._x !== x) { e.innerHTML = x; e._x = x; } } catch (e) {}
}
function tocaReto(k) {
  const E = app('foco').estado(), D = F.foco.contentDocument, baja = (q) => { const e = D.querySelector(q); if (e) e.scrollIntoView({ behavior: ANIM.matches ? 'auto' : 'smooth', block: 'center' }); return !!e; };
  if (k === 'r') return hojaSorteo(); if (k === 'v') return va('foco', 'avisos'); if (k === 'g') return haz('gasto'); if (k === 'h') return E.habitos.length && baja('.hab-bub') ? 0 : haz('habito'); return E.hoy.length && baja('.task') ? 0 : haz('tarea');
}
/* Siete días de cuentas: el que no gastó también cuenta. */
/* Dial de la deuda: 100 marcas, una por cada 1% que ya pagaste. */
function rachaPlata() {
  const c = app('caja'), S = new Set([...c.lista_(1500).map((x) => x.f), ...sinGasto()]), h = hoyF(), hoy = S.has(h); let n = 0, f = hoy ? h : mas_(h, -1); while (S.has(f) && n < 999) { n++; f = mas_(f, -1); }
  return `<div class="rac"><div><b>${n ? `${n} ${n === 1 ? 'día' : 'días'} llevando tus cuentas` : 'Empieza tu racha hoy'}</b><small>${hoy ? 'Hoy ya está. Vuelve mañana.' : n ? 'Anota algo hoy y no la pierdas.' : 'Anota un gasto y prende el primer día.'}</small></div><p>${[6, 5, 4, 3, 2, 1, 0].map((i) => { const d = mas_(h, -i), s = S.has(d); return `<span class="${s ? 'ok' : ''} ${i ? '' : 'hy'}"><i></i>${'DLMXJVS'[new Date(d + 'T12:00').getDay()]}</span>`; }).join('')}</p>${hoy ? '' : '<button type="button" class="p" data-act="singasto">Hoy no gasté nada</button>'}</div>`;
}
/* El pulso: lo que entró y salió este mes y cuánto gastaste cada día de la semana. */
function pulso() {
  const c = app('caja'), h = hoyF(), D = [6, 5, 4, 3, 2, 1, 0].map((i) => ({ f: mas_(h, -i), v: 0 })); let e = 0, s = 0;
  const F = fija(); c.lista_(1e5).forEach((x) => { if (x.ci !== F.id) return; const v = x.m, d = x.tipo === 'out' && D.find((y) => y.f === x.f); if (d) d.v += v; if (x.f.slice(0, 7) === h.slice(0, 7)) { if (x.tipo === 'in') e += v; else if (x.tipo === 'out') s += v; } });
  const mx = Math.max(1, ...D.map((x) => x.v)); return `<button type="button" class="pul" data-ir="semana"><span class="pt"><span>Entró este mes<b>${R0(e, F.moneda)}</b></span><span>Salió este mes<b>${R0(s, F.moneda)}</b></span></span><span class="pb">${D.map((x) => `<span class="${x.f === h ? 'hy' : ''}"><em>${x.v ? oc() ? '•' : x.v >= 1e4 ? `${+(x.v / 1000).toFixed(x.v < 1e5 ? 1 : 0)}k` : Math.round(x.v).toLocaleString('en') : '0'}</em><u><i style="--a:${x.v ? Math.max(9, x.v / mx * 100).toFixed(0) : 0}%"></i></u>${x.f === h ? 'Hoy' : 'DLMXJVS'[new Date(x.f + 'T12:00').getDay()]}</span>`).join('')}</span></button>`;
}
/* Los tres datos de Deudas: lo que vence esta semana, lo que falta este mes y lo que te deben. */
function trio(L, m) {
  const s = (V) => V.reduce((a, x) => a + x.m, 0), cu = (V, z) => V.length ? `${V.length} ${V.length === 1 ? 'pago' : 'pagos'}` : z, A = app('credi').futuro(7), B = app('credi').hastaFinDeMes(), d = L.cobros.reduce((a, x) => a + x.saldo, 0), n = L.cobros.length;
  return `<div class="tri"><p><small>Vence en 7 días</small><b>${m(s(A))}</b><span>${cu(A, 'Semana libre')}</span></p><p><small>Falta este mes</small><b>${m(s(B))}</b><span>${cu(B, 'Mes al día')}</span></p><p><small>Te deben</small><b>${m(d)}</b><span>${n ? `${n} ${n === 1 ? 'persona' : 'personas'}` : 'Nadie'}</span></p></div>`;
}
/* Calendario de pagos de Deudas: aparte del de Dinero. */
function hojaVence() {
  const V = app('credi').futuro(92), D = app('credi').estado(), m = (v) => M(v, D.mon || 'PEN'); let q = '';
  hoja('Calendario de pagos', V.length ? V.slice(0, 40).map((x, j) => { const i = P_.push({ ...x, de: 'credi', tipo: 'out' }) - 1, k = x.f.slice(0, 7), t = k !== q ? `<h3 class="vm_">${esc(mayus(fTxt(x.f, { month: 'long' })))}<b>${m(V.filter((y) => y.f.slice(0, 7) === k).reduce((a, y) => a + y.m, 0))}</b></h3>` : ''; q = k; return `${t}<div class="fi ${dif(x.f) < 0 ? 'ro' : ''}">${ficha(x.f)}<span class="t"><b>${esc(x.t)}</b><small>${dif(x.f) < 0 ? 'Venció' : 'Vence'} ${esc(corta(x.f).toLowerCase())}</small></span><span class="m">${m(x.m)}</span>${V.findIndex((y) => y.id === x.id) === j ? `<button type="button" class="p oro" data-pagar="${i}" aria-label="Pagar ${esc(x.t)}">Pagar</button>` : ''}</div>`; }).join('') : '<p>No tienes pagos con fecha en los próximos 3 meses.</p>');
}
function caeH(L, m) {
  const x = L.debo.slice().sort((a, b) => a.saldo - b.saldo)[0]; if (!x) return ''; const b = Math.max(x.base || x.saldo, x.saldo), p = Math.round((1 - x.saldo / b) * 100), q = L.debo.length - 1, i = x.prox ? P_.push({ ...x.prox, id: x.id, k: x.k, t: x.t, mon: app('credi').estado().mon, de: 'credi', tipo: 'out' }) - 1 : -1;
  return `<div class="cae"><p><small>La siguiente en caer</small><b>${esc(x.t)}</b></p><div class="vd" role="img" aria-label="Falta el ${100 - p}%">${[...Array(12)].map((_, k) => `<i class="${k < Math.ceil((100 - p) / 100 * 12) ? 'on' : ''}"></i>`).join('')}</div><p><span>Le faltan <b>${m(x.saldo)}</b>${q ? `. Después te ${q === 1 ? 'queda 1' : `quedan ${q}`}.` : '. Y quedas en cero.'}</span>${i >= 0 ? `<button type="button" class="p oro" data-pagar="${i}" aria-label="Pagar ${esc(x.t)}, la siguiente en caer">Pagar</button>` : ''}</p></div>`;
}
/* Al entrar, el número grande sube hasta su valor. */
const nAnt = {};
function rueda(k, v) { const a = nAnt[k]; nAnt[k] = v; if (a === undefined || Math.abs(a - v) < .005 || CARA[k]) return; const e = $('dh')?.querySelector('.nu'); if (!e) return; sube(e, a); if (!ANIM.matches) $('dh').parentNode.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.018)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); }
function sube(e, de = 0) {
  if (!e || ANIM.matches || oc()) return; const t = [...e.childNodes].find((x) => x.nodeType === 3 && /\d/.test(x.data)); if (!t) return; const fin = t.data, g = fin.match(/[\d,]+/); if (!g) return; const v = +g[0].replace(/,/g, ''), t0 = performance.now(); if (v < 10) return; if (Math.sign(de) < 0 || /[−-]/.test(e.textContent)) de = 0;
  const paso = (z) => { if (!t.isConnected) return; const k = Math.min(1, (z - t0) / 480), y = 1 - (1 - k) ** 3; t.data = k < 1 ? fin.replace(g[0], Math.round(de + (v - de) * y).toLocaleString('en-US')) : fin; if (k < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso);
}

/* ---------- Deudas en privado: no salen en Hoy, se abren con clave y no se nombran fuera ---------- */
const verDeudas = () => lee('nido-verdeudas', false); let abierta = false, pideP = null, paso1 = '';
const huella = async (p, sal) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + p)))].map((x) => x.toString(16).padStart(2, '0')).join('');
const cierraDeudas = () => { abierta = false; if (sec === 'credi' || sec === 'deudas') va('hoy'); };
function hojaClave(modo, n = '') {
  const T = { abre: ['Tus deudas son privadas', 'Escribe tu clave de 4 números.', 'Abrir'], pone: ['Ponle clave a tus deudas', 'Así nadie que agarre tu celular las ve. Elige 4 números.', 'Seguir'], otra: ['Repite tu clave', 'Escribe otra vez los 4 números.', 'Guardar clave'] }[modo];
  hoja(T[0], `<p>${T[1]}</p><form id="fPin" data-modo="${modo}"><label class="ca">Clave<input id="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required></label><p id="msg" role="status">${n}</p><button class="p o an">${T[2]}</button></form>${modo === 'abre' ? '<button type="button" class="lnk an" data-act="olvide">Olvidé mi clave</button>' : modo === 'pone' ? '<button type="button" class="lnk an" data-act="sinclave">Ahora no</button>' : ''}`); $('pin').focus();
}
async function clavePin() {
  const p = $('pin').value, modo = $('fPin').dataset.modo, g = lee('nido-clave', null); if (!/^\d{4}$/.test(p)) return void ($('msg').textContent = 'Son 4 números.');
  if (modo === 'pone') { paso1 = p; return hojaClave('otra'); }
  if (modo === 'otra') { if (p !== paso1) return hojaClave('pone', 'No eran iguales. Empieza otra vez.'); const sal = Math.random().toString(36).slice(2); pon('nido-clave', { sal, h: await huella(p, sal), mal: 0, hasta: 0 }); }
  else { if (Date.now() < g.hasta) return void ($('msg').textContent = 'Muchos intentos. Espera un minuto.'); if (await huella(p, g.sal) !== g.h) { g.mal++; if (g.mal >= 5) { g.mal = 0; g.hasta = Date.now() + 6e4; } pon('nido-clave', g); $('pin').value = ''; return void ($('msg').textContent = 'Esa no es tu clave.'); } pon('nido-clave', { ...g, mal: 0, hasta: 0 }); }
  abierta = true; const f = pideP; pideP = null; cierra(); if (f) f(); else hojaPriv();
}
function conDeudas(f) { const c = lee('nido-clave', null); if (abierta || c === 0) return f(); pideP = f; hojaClave(c ? 'abre' : 'pone'); }
function hojaPriv() {
  const c = lee('nido-clave', null); hoja('Privacidad', `<label class="op"><span>Mostrar deudas en Hoy<small>Apagado: Hoy no dice cuánto ni a quién debes</small></span><input type="checkbox" id="pVer" ${verDeudas() ? 'checked' : ''}></label>${c ? '<button type="button" class="p an" data-act="quitaclave">Quitar la clave de Deudas</button>' : '<button type="button" class="p o an" data-act="ponclave">Poner clave a Deudas</button>'}<p>Tus datos solo se abren con tu cuenta. Si pasas el enlace de MANDO, la otra persona la ve vacía.</p>`);
}

/* ---------- barra, títulos y secciones ---------- */
const HIJA = ['busca', 'analisis', 'mas', 'semana'], saludo = () => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; };
let cam = [], mEst = '', insig = -1; const TITS = { caja: { movs: 'Movimientos', vou: 'Vouchers', ana: 'Análisis de gastos', chat: 'Asistente', inicio: 'Cuentas' }, credi: { hoy: 'Resumen', plan: 'Plan', pagos: 'Pagos hechos', tengo: 'Mis números', debo: 'Lo que debes', medeben: 'Te deben' }, foco: { listas: 'Listas', fechas: 'Fechas importantes', habitos: 'Hábitos', avisos: 'Recordatorios' } };
const PISTA = { hoy: 'Ej: pagar luz mañana 6pm', dinero: 'Ej: gasté 18 en menú, 5 en taxi', deudas: 'Ej: le debo 200 a Ana' };
const vacia = () => { const c = app('caja'), d = app('credi'), f = app('foco'); if (!c || !d || !f) return !(f && lee('mando-lleno', 0)); const v = !lee('nido-ya', 0) && !c.estado().cuentas.length && !d.estado().debo && !f.resumen().pend; if (!!lee('mando-lleno', 0) === v) pon('mando-lleno', v ? null : 1); return v; };
/* Hoy y Agenda son FOCO de verdad; Dinero y Deudas se pintan aquí con su mismo estilo. */
const marco = (k) => k === 'hoy' || k === 'agenda' ? (vacia() ? '' : 'foco') : PARTES.includes(k) ? k : '', vistaDe = (k) => PARTES.includes(k) ? ve[k] : k;
/* ---------- pantallas que se deslizan ---------- */
const ORD = ['hoy', 'agenda', 'dinero', 'deudas'], CARA = { hoy: 0, din: 0, deu: 0 }, conDedo = new WeakSet();
function corre(s) {
  if (!s || ANIM.matches) return; for (const e of [$('hoy'), $('partes')]) e.animate([{ transform: `translateX(${s * 22}px)`, opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 150, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
/* Deslizar a un lado pasa a la pantalla vecina; no molesta a lo que ya se mueve con el dedo. */
function dedo(d) {
  if (!d || conDedo.has(d)) return; conDedo.add(d); let z = null; const V = d.defaultView;
  const suyo = (e) => { if (!e.closest || e.closest('input,textarea,select,#linea,.task,[draggable=true],.tl,.rue,#hoja,#sheet,.sheet,dialog,#nav,svg[role]')) return true; for (let x = e; x && x !== d.body; x = x.parentElement) if (x.scrollWidth > x.clientWidth + 4 && /auto|scroll/.test(V.getComputedStyle(x).overflowX)) return true; return false; };
  d.addEventListener('touchstart', (e) => { const t = e.touches[0]; z = e.touches.length > 1 || !ORD.includes(sec) || flo || !$('hoja').hidden || document.body.classList.contains('tapa') || F.foco.classList.contains('alto') || suyo(e.target) ? null : { x: t.clientX, y: t.clientY, t: Date.now() }; }, { passive: true });
  d.addEventListener('touchend', (e) => { const a = z; z = null; if (!a) return; const t = e.changedTouches[0], x = t.clientX - a.x, y = t.clientY - a.y; if (Math.abs(x) < 64 || Math.abs(x) < Math.abs(y) * 2 || Date.now() - a.t > 650) return; const k = ORD[ORD.indexOf(sec) + (x < 0 ? 1 : -1)]; if (k) { navigator.vibrate?.(6); irA(k); } }, { passive: true });
  d.addEventListener('touchcancel', () => { z = null; }, { passive: true });
}

/* ---------- tarjetas principales con varias caras ---------- */
const puntos = (k, n) => `<button type="button" class="pts" data-act="cara" data-k="${k}" aria-label="Ver otro dato. Vas en el ${CARA[k] % n + 1} de ${n}">${[...Array(n)].map((_, i) => `<i class="${i === CARA[k] % n ? 'on' : ''}"></i>`).join('')}${lee('mando-cara', 0) ? '' : '<span>Toca para ver más</span>'}</button>`;
const caras = (k, L) => L[CARA[k] % L.length] + (L.length > 1 ? puntos(k, L.length) : '');
function giraCara(k) {
  CARA[k]++; pon('mando-cara', 1); navigator.vibrate?.(6); let e;
  if (k === 'hoy') { const d = F.foco.contentDocument; e = d.querySelector('.dayinfo'); if (!e) return; e.style.minHeight = e.offsetHeight + 'px'; e.innerHTML = app('foco').cabeza(); } else { const h = $('dh').parentNode; h.style.minHeight = h.offsetHeight + 'px'; pintaHoy(); e = $('dh'); sube(e.querySelector('.nu')); }
  if (!ANIM.matches) for (const x of e.children) if (!x.matches('.pts')) x.animate([{ transform: 'translateY(9px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
function caraHoy(reloj) {
  if (!app('foco')) return reloj; const E = app('foco').estado(), T = E.hechas + E.hoy.length, r = rachaH(), c = (a, b, t, x = '') => `<span class="date">${a}</span><b class="or-clock ${x}">${b}</b><span class="msg">${t}</span>`;
  return caras('hoy', [reloj, c('Lo que sigue', esc(E.ahora ? E.ahora.t : 'Tiempo libre'), esc(E.ahora ? E.ahora.txt : 'No tienes nada más agendado hoy.'), 'tx_'), c('Tareas de hoy', `${E.hechas} de ${T}`, !T ? 'Agrega una y empieza el día.' : E.hoy.length ? `Te ${E.hoy.length === 1 ? 'falta 1' : `faltan ${E.hoy.length}`}. Empieza por: ${esc(E.hoy[0].t)}.` : 'Cerraste todo lo de hoy.'), c('Tu racha', `${r} ${r === 1 ? 'día' : 'días'}`, r ? 'Seguidos con tus 3 de hoy completos.' : 'Completa tus 3 de hoy y suma el primero.')]);
}

/* ---------- ¿por dónde empiezo? ---------- */
let tSor = 0;
function hojaSorteo() {
  const L = app('foco').estado().hoy.slice(0, 7); if (!L.length) return avisa('No te queda nada para hoy.'); if (L.length === 1) return abreFlo('tarea:' + L[0].id);
  hoja('¿Por dónde empiezo?', `<p id="soP" role="status">Elijo una de tus ${L.length} por ti.</p><div class="sor">${L.map((x) => `<p data-so="${esc(x.id)}"><b>${esc(x.t)}</b><small>${x.tarde ? 'Atrasada' : x.h ? `Hoy, ${esc(x.h)}` : 'Hoy'}</small></p>`).join('')}</div><div class="dosc" id="soB" hidden><button type="button" class="p" data-act="sorteo">Otra</button><button type="button" class="p o" id="soV">Empezar esta</button></div>`);
  const e = [...document.querySelectorAll('.sor p')], fin = Math.floor(Math.random() * e.length), pasos = ANIM.matches ? 0 : e.length * 2 + fin; let i = 0; clearTimeout(tSor);
  const paso = () => { if (!e[0].isConnected) return; e.forEach((x, k) => x.classList.toggle('on', k === (pasos ? i % e.length : fin))); if (i < pasos) { navigator.vibrate?.(3); i++; tSor = setTimeout(paso, 55 + (i / pasos) ** 3 * 230); return; } const q = L[fin]; e[fin].classList.add('fi_'); $('soP').textContent = `Empieza por «${q.t}».`; $('soB').hidden = false; $('soV').onclick = () => { cierra(); flota('foco', (c) => c.foco(q.id)); }; navigator.vibrate?.(16); const r = e[fin].getBoundingClientRect(); chispas(r.left + r.width / 2, r.top + r.height / 2, 12, 60); }; paso();
}

/* ---------- ponte a prueba: preguntas con tus propios datos ---------- */
/* Una vuelta por día: se guarda en cuál vas para no repetir. */
const pruE = () => { const t = lee('mando-prueba', { b: 0, n: 0 }), h = hoyF(); return t.f === h ? t : { ...t, f: h, i: 0, r: null }; };
const DIAL = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
function preguntas() {
  const c = app('caja'), h = hoyF(), P = [], mez = (L, s) => L.map((x, i) => [x, Math.sin((i + 1) * 97 + s * 31) * 1e4 % 1]).sort((a, b) => a[1] - b[1]).map((x) => x[0]), s = +h.slice(8);
  const K = c.porCat(); if (K.length > 1 && K[0].v > K[1].v) { const T = K.reduce((a, x) => a + x.v, 0); P.push({ q: '¿En qué se te fue más este mes?', o: mez(K.slice(0, 3).map((x) => ({ t: x.c, p: Math.round(x.v / T * 100), s: `${Math.round(x.v / T * 100)} %`, ok: x === K[0] })), s), f: `${K[0].c} se lleva ${Math.round(K[0].v / T * 100)} de cada 100 soles.` }); }
  const S = c.semana(h.slice(0, 7)).map((v, i) => ({ v, i })).filter((x) => x.v).sort((a, b) => b.v - a.v); if (S.length > 2 && S[0].v > S[1].v) { const T = S.reduce((a, x) => a + x.v, 0); P.push({ q: '¿Qué día de la semana gastas más?', o: mez(S.slice(0, 3).map((x) => ({ t: mayus(DIAL[x.i]), p: Math.round(x.v / T * 100), s: `${Math.round(x.v / T * 100)} %`, ok: x === S[0] })), s + 1), f: `Los ${DIAL[S[0].i].replace(/o$/, 'os')} son tu día más caro de este mes.` }); }
  const ds = mas_(h, -6), Q = c.lista_(400).filter((x) => x.tipo === 'out'), n = Q.filter((x) => x.f >= ds && x.f <= h).length; if (n > 2) P.push({ q: '¿Cuántos gastos anotaste en los últimos 7 días?', o: [Math.max(1, n - 2), n, n + 3].map((x) => ({ t: String(x), p: Math.round(x / (n + 3) * 100), s: x === n ? 'Exacto' : '', ok: x === n })), f: `Fueron ${n}. Llevas bien la cuenta.` });
  const a = mas_(h, -7), v = (d, g) => Q.filter((x) => x.f >= d && x.f <= g).reduce((t, x) => t + (c.aPEN(x.m, x.mon) || 0), 0), v1 = v(ds, h), v0 = v(mas_(a, -6), a); if (v0 && v1 && Math.abs(v1 - v0) > 1) { const d = Math.round((v1 / v0 - 1) * 100), mx = Math.max(v0, v1); P.push({ q: 'Estos 7 días, ¿gastaste más o menos que los 7 anteriores?', o: [{ t: 'Más', p: Math.round(v1 / mx * 100), s: '', ok: v1 > v0 }, { t: 'Menos', p: Math.round(v0 / mx * 100), s: '', ok: v1 < v0 }], f: d > 300 ? 'Gastaste bastante más que la semana anterior.' : `Gastaste ${Math.abs(d)} % ${d > 0 ? 'más' : 'menos'}.` }); }
  return P;
}
function pruebaH() {
  const P = preguntas(); if (!P.length) return ''; const t = pruE(), x = P[(+hoyF().slice(8) + t.i) % P.length], r = t.r !== null && x.o[t.r] ? t.r : null, hay = t.i + 1 < P.length;
  return `<section class="pru"><header><h2>Ponte a prueba</h2>${t.n ? `<span>${t.b} de ${t.n} bien</span>` : ''}</header><p>${x.q}</p><div class="po ${r === null ? '' : 'ya'}">${x.o.map((o, i) => `<button type="button" data-prueba="${i}" ${r === null ? '' : 'disabled'} class="${r === null ? '' : o.ok ? 'ok' : r === i ? 'no' : ''}" style="--w:${o.p}%"><b>${esc(o.t)}</b>${r === null ? '' : `<span>${o.s}</span>${o.ok ? ic('ok') : ''}`}</button>`).join('')}</div>${r === null ? '' : `<footer role="status"><span><b>${x.o[r].ok ? 'Así es.' : 'Casi.'}</b> ${esc(x.f)}</span>${hay ? '<button type="button" class="p" data-act="otrapru">Otra</button>' : '<small>Mañana hay más</small>'}</footer>`}</section>`;
}
function prueba(i, b) {
  const P = preguntas(), t = pruE(), x = P[(+hoyF().slice(8) + t.i) % P.length]; if (!x?.o[i]) return; const ok = x.o[i].ok; pon('mando-prueba', { ...t, r: i, b: t.b + (ok ? 1 : 0), n: t.n + 1 }); if (ok) festeja(b); else navigator.vibrate?.([8, 40, 8]); pinta('dj_', pruebaH());
}

function marcos() {
  colorea(estilo); mEst = marco(sec); $('hoy').hidden = !!mEst; $('partes').classList.toggle('ve', !!mEst); PARTES.forEach((x) => { F[x].classList.toggle('ve', x === mEst); F[x].inert = x !== mEst; });
  try { F.foco.contentDocument.documentElement.classList.toggle('nq', sec === 'hoy'); dedo(document); dedo(F.foco.contentDocument); } catch (e) {} $('barra').hidden = !PISTA[sec] || vacia();
}
/* Cuando FOCO abre una hoja ocupa toda la pantalla, sin que nada se mueva. */
function alto(si) { const w = F.foco, d = w.contentDocument.documentElement, r = $('partes').getBoundingClientRect(); if (si && !w.classList.contains('alto')) { d.style.setProperty('--ar', r.top + 'px'); d.style.setProperty('--ab', innerHeight - r.bottom + 'px'); d.style.setProperty('--al', r.left + 'px'); } w.classList.toggle('alto', si); d.classList.toggle('alto', si); }
function pintaTop() {
    const hija = PARTES.includes(sec) || HIJA.includes(sec), f = app('foco'); const pr = ['agenda', 'dinero', 'deudas'].includes(sec); document.body.dataset.sec = sec; { const k = new Date().getHours(); document.body.dataset.tod = k < 6 || k >= 19 ? 'night' : k < 12 ? 'morning' : 'afternoon'; } $('tit').textContent = pr ? NOM[sec] : !hija ? (f && f.saluda()) || saludo() : HIJA.includes(sec) ? NOM[sec] : sec === 'foco' ? '' : TITS[sec][ve[sec]] || 'Detalle';
  $('bAtr').hidden = !hija; $('logo').hidden = $('quien').hidden = hija; $('bBus').hidden = sec === 'busca'; $('bMas').hidden = sec === 'mas'; $('bIns').hidden = hija || !instala; $('top').classList.toggle('sube', hija);
  if (f) { const [t, k] = f.sync(); $('est').textContent = t; $('est').className = k; } if (document.activeElement !== $('fIn')) $('fIn').placeholder = PISTA[sec] || '';
  const on = ['hoy', 'agenda', 'dinero', 'deudas'].includes(sec) ? sec : { caja: 'dinero', analisis: 'dinero', credi: 'deudas' }[sec] || '', n = f ? f.estado().hoy.length : 0; if (n !== insig) { insig = n; try { (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch(() => {}); } catch (e) {} } pinta('nav', ['hoy', 'agenda', '+', 'dinero', 'deudas'].map((k) => k === '+' ? `<button type="button" class="mas" data-mas="1" aria-label="Agregar">${ic('mas')}</button>` : `<button type="button" data-sec="${k}" ${on === k ? 'aria-current="page"' : ''}><i>${ic({ hoy: 'sol', deudas: 'credi' }[k] || k)}</i><span>${NOM[k]}</span>${k === 'hoy' && n ? `<b class="bdg" aria-label="${n} por hacer">${n}</b>` : ''}</button>`).join(''));
}
function va(k, v, atras) {
  pideS = '';
  finFlo(); cierraH(); if (k !== sec) $('pan').hidden = true;
  if (['credi', 'deudas'].includes(k) && !abierta && lee('nido-clave', null) !== 0) return conDeudas(() => va(k, v, atras));
  const hija = PARTES.includes(k) || HIJA.includes(k), otra = sec !== k; if (!atras) { if (!hija) cam = []; else if (otra) cam.push([sec, ve[sec]]); }
  if (mEst === 'foco') alto(false); const deA = ORD.indexOf(sec), aA = ORD.indexOf(k); sec = k; if (otra) { CARA.din = CARA.deu = 0; corre(deA < 0 || aA < 0 ? 0 : Math.sign(aA - deA)); } if (v && PARTES.includes(k)) ve[k] = v; marcos();
  if (mEst) app(mEst)?.vista(vistaDe(k)); else { if (otra) $('hoy').innerHTML = ''; pintaHoy(); if (otra) { $('hoy').scrollTop = 0; sube($('hoy').querySelector('.hero .nu')); } }
  document.body.classList.remove('tapa'); pintaTop(); try { history.replaceState(null, '', '#' + k); } catch (e) {}
}
/* El botón responde al instante; la pantalla se arma en el cuadro siguiente. */
let pideS = '';
function yaVa() { const k = pideS; if (!k) return; pideS = ''; va(k, undefined, k === 'hoy'); }
function irA(k) { if (k === 'hoy') sel = hoyF(); if (k === sec || !ORD.includes(k)) return va(k, undefined, k === 'hoy'); pideS = k; document.querySelectorAll('#nav [data-sec]').forEach((b) => b.dataset.sec === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); const f = () => { if (pideS === k) yaVa(); }; if (document.hidden) f(); else requestAnimationFrame(() => setTimeout(f, 0)); }
const vuelveA = () => { const x = cam.pop() || ['hoy']; va(x[0], x[1], true); };

/* ---------- Hoy ---------- */
const dif = (f) => Math.round((new Date(f + 'T12:00') - new Date(new Date().toDateString()).getTime() - 432e5) / 864e5);
const cuando = (n) => n < -1 ? `Venció hace ${-n} días` : n === -1 ? 'Venció ayer' : n === 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : `En ${n} días`;

/* ---------- plata y tiempo en una sola línea ---------- */
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, hoyF = () => ymd(new Date()), mas_ = (f, n) => { const d = new Date(f + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
const fTxt = (f, o) => new Date(f + 'T12:00').toLocaleDateString('es', o).replace(',', ''), mayus = (t) => t[0].toUpperCase() + t.slice(1);
const nomDia = (f, corto) => { const n = dif(f); if (!corto && n >= -1 && n <= 1) return ['Ayer', 'Hoy', 'Mañana'][n + 1]; const t = fTxt(f, { weekday: 'long', day: 'numeric', ...(Math.abs(n) > 20 ? { month: 'long' } : {}) }); return corto ? t : mayus(t); }, corta = (f) => { const n = dif(f); return n >= -1 && n <= 1 ? nomDia(f) : mayus(fTxt(f, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')); };
const NDIAS = 31; let sel = hoyF(), fd = hoyF(), P_ = [], nMov = 5;
/* Cada día, de hoy a un mes: lo que entra, lo que sale y con cuánto te quedas. */
function futuro(S = null) {
  const c = app('caja'), a = app('foco'), C = c.estado(), h = hoyF(), fu = c.futuro(2), D = [...Array(NDIAS)].map((_, i) => ({ f: mas_(h, i), L: [], sale: 0, entra: 0 })), pone = (f, x) => { const i = f < h ? 0 : dif(f); if (i < 0 || i >= NDIAS) return; const z = D[i]; z.L.push({ ...x, f }); if (x.mia === false) return; if (x.tipo === 'in') z.entra += f < h ? 0 : x.pen; else z.sale += x.pen; };
  const pen = (v, k) => c.enFija(v, k || 'PEN');
  fu.fijos.forEach((x) => pone(x.f, { ...x, de: 'caja', tipo: x.tipo === 'in' ? 'in' : 'out' })); a.conMonto().forEach((x) => pone(x.f, { ...x, de: 'foco', tipo: 'out', pen: pen(x.m, x.mon) }));
  let v = C.total; D.forEach((z, i) => { v += z.entra - z.sale - (i ? fu.ritmo : Math.max(0, fu.ritmo - (C.plan ? C.plan.hoyG : 0))) - (S && S.m && z.f === S.f ? S.m : 0); z.v = v; }); return { D, ritmo: fu.ritmo, hay: C.cuentas.length > 0, total: C.total };
}
const oc = () => !!lee('nido-ojo', 0), FM = (v, k) => oc() ? (k === 'USD' ? 'US$ ' : 'S/ ') + '••••' : app('caja').fmt(v, k), M = (v, k) => esc(FM(v, k)).replace(/ /g, '\u00a0'), R0 = (v, k) => M(Math.round(v), k).replace(/\.00$/, ''), fija = () => app('caja').estado().fija || { id: '', nombre: 'tu cuenta', moneda: 'PEN' }, KF = () => fija().moneda, visible = (x) => x.de !== 'credi' || x.tipo === 'in' || verDeudas();
const dura = (n) => n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}`, hm = (x) => `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
const cen = (h) => h.replace(/>([^<>]*\d)(\.\d\d)<\/(span|b|p)>/g, '>$1<i class="ce">$2</i></$3>'), pinta = (id, h) => { h = cen(h); const e = $(id); if (e && e._h !== h) { e.innerHTML = h; e._h = h; } }, fila = (ir, t, s, der = '', izq = '') => `<div class="fi">${izq}<button type="button" class="t" ${ir}><b>${esc(t)}</b>${s ? `<small>${s}</small>` : ''}</button>${der}</div>`, chk = (id, t, ok, precio) => `<button type="button" class="ck ${ok ? 'ok' : ''}" data-hecha="${esc(id)}" ${precio ? 'data-precio="1"' : ''} aria-label="${ok ? 'Desmarcar' : 'Marcar hecha'}: ${esc(t)}"><i>${ic('ok')}</i></button>`, TB = [[/^Mov/, '#8c9bff'], [/gastos? m|^Gastos/, '#ff8ab8'], [/^Lo que viene/, '#86adff'], [/^En qué/, '#ff8ab8'], [/^Qué día/, '#b39dff'], [/^Presu|^Te deben|^Hábitos/, '#56e3ae'], [/^También|^Archivos/, '#4bd8d4'], [/^Tu día|^Tareas/, '#86adff'], [/^Tus cosas/, '#b39dff'], [/^Ajustes/, '#ff8ab8']], bloque = (t, h, der = '') => `<section style="--t:${(TB.find(([x]) => x.test(t)) || [0, '#86adff'])[1]}"><h2>${t}${der}</h2><div class="cj">${h}</div></section>`;
const cosas = (f) => app('foco').dia(f).linea.filter((x) => !x.m), ANIM = matchMedia('(prefers-reduced-motion:reduce)');
let tEnt; const aparece = () => { const h = $('hoy'); h.classList.add('ent'); clearTimeout(tEnt); tEnt = setTimeout(() => h.classList.remove('ent'), 900); };
const VISTA = { set v(h) { $('hoy').innerHTML = h; aparece(); } };
function pintaHoy() {
  if (marco(sec) !== mEst) { marcos(); if (mEst) { $('hoy').innerHTML = ''; app(mEst)?.vista(vistaDe(sec)); } }
  if (mEst) return pintaTop(); const c = app('caja'), d = app('credi'), f = app('foco'); if (!c || !d || !f) { if (!$('hoy').innerHTML) $('hoy').innerHTML = '<p class="vac">Abriendo…</p>'; return; }
  if (vacia()) { if (sec !== 'hoy') { sec = 'hoy'; cam = []; marcos(); } pintaTop(); return bienvenida(); } $('barra').hidden = !PISTA[sec];
  ({ dinero: pintaDinero, deudas: pintaDeudas, mas: pintaMas, busca: pintaBusca, analisis: pintaAnalisis, semana: pintaSemana })[sec](c.estado(), f.estado()); pintaTop();
}
/* La tarjeta azul de FOCO: qué, cuánto y el anillo. */
const anillo = (p, t) => `<div class="ani" style="--p:${p}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="on" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${p > 0 ? Math.max(1, Math.min(100, p)) : 0} 100"/></svg><b>${p}<i>%</i></b><small>${t}</small></div>`;
const frente = (a, v, b, p, t, mal) => `${anillo(p, t)}<p class="fe">${a}</p><p class="nu ${mal ? 'r' : ''}" style="--n:${v.replace(/&nbsp;/g, ' ').length}">${v}</p><p class="de_">${b}</p>`;
/* Al marcar algo salta una chispa; al terminar todo, llueve. */
function chispas(x, y, n = 16, lejos = 70) { if (ANIM.matches) return; const K = ['#f6d795', '#d8a02c', getComputedStyle(document.documentElement).getPropertyValue('--d2').trim() || '#86adff', '#fff', '#cf9c40']; for (let i = 0; i < n; i++) { const e = document.createElement('i'), a = Math.random() * 6.28, r = lejos * (.4 + Math.random() * .8); e.className = 'chi'; e.style.cssText = `left:${x}px;top:${y}px;background:${K[i % 5]}`; document.body.append(e); e.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + lejos * .5}px) rotate(${r * 5}deg) scale(.3)`, opacity: 0 }], { duration: 520 + Math.random() * 420, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => e.remove(); } }
const ratito = (n) => new Promise((k) => setTimeout(k, n));
function festeja(b) { const r = b.getBoundingClientRect(); chispas(r.left + r.width / 2, r.top + r.height / 2); navigator.vibrate?.(12); }
/* ---------- te arma el día ---------- */
const sueltas = (A) => A.hoy.filter((x) => !x.h || x.tarde || +x.h.slice(0, 2) * 60 + +x.h.slice(3) < A.min - 45);
let paso = 45;
function hojaArma() {
  const A = app('foco').estado(), S = sueltas(A); if (!S.length) return hoja('Armar mi día', '<p>No tienes tareas sin hora. Anota algunas y las acomodo en tus ratos libres.</p><button type="button" class="p o an" data-act="tarea">Nueva tarea</button>');
  const O = app('foco').dia(hoyF()).linea.filter((x) => !x.done && !S.some((y) => y.id === x.id)).map((x) => [x.s, x.e]), ini = Math.max(420, Math.ceil((A.min + 5) / 15) * 15), R = S.map((x) => { for (let t = ini; t + paso <= 1380; t += 15) if (!O.some(([a, b]) => t < b && t + paso > a)) { O.push([t, t + paso]); return { ...x, a: t }; } return { ...x, a: null }; }), ok = R.filter((x) => x.a !== null).sort((a, b) => a.a - b.a), no = R.filter((x) => x.a === null);
  hoja('Armar mi día', `<p>Acomodé tus tareas en los ratos libres. Cambia lo que quieras.</p><div class="seg" role="group" aria-label="Tiempo para cada una">${[[30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1 h 30']].map(([v, t]) => `<button type="button" data-paso="${v}" aria-pressed="${v === paso}">${t}</button>`).join('')}</div><form id="fArm">${ok.map((x) => `<div class="fi"><input type="checkbox" checked aria-label="Incluir ${esc(x.t)}" data-id="${esc(x.id)}"><span class="t"><b>${esc(x.t)}</b></span><input type="time" value="${hm(x.a)}" aria-label="Hora de ${esc(x.t)}" required></div>`).join('')}${no.length ? `<p class="no">No entran hoy: ${esc(no.map((x) => x.t).join(', '))}. Ciérralas para mañana.</p>` : ''}${ok.length ? '<button class="p o an">Guardar mi día</button>' : '<button type="button" class="p o an" data-act="cierre">Pasar a mañana</button>'}</form>`);
}
function hojaCierre() {
  const f = app('foco'), A = f.estado(), P = A.hoy, H = f.habitos().filter((h) => !h.log[hoyF()]), T = A.hechas, m = mas_(hoyF(), 1), L = [...f.dia(m).linea, ...f.dia(m).tareas].filter((x) => !x.m);
  hoja('Cerrar el día', `<p>${T ? `Hoy hiciste <b>${T} ${T === 1 ? 'cosa' : 'cosas'}</b>.` : 'Hoy no marcaste tareas.'} ${L.length ? `Mañana ya tienes ${L.length}.` : 'Mañana está libre.'}</p>${H.length ? `<div class="has">${H.map((h) => `<button type="button" class="ha" data-hab="${esc(h.id)}" data-cie="1"><b>${esc(h.n)}</b><small>¿Lo cumpliste?</small></button>`).join('')}</div>` : ''}<form id="fCie">${P.map((x) => `<label class="fi"><input type="checkbox" ${A.min >= 1200 || x.tarde || !x.h ? 'checked' : ''} data-id="${esc(x.id)}"><span class="t"><b>${esc(x.t)}</b><small>${x.tarde ? 'Atrasada' : esc(x.h || 'Sin hora')}</small></span></label>`).join('')}${P.length ? '<button class="p o an">Pasar a mañana</button>' : '<p>No te queda nada pendiente. Descansa.</p>'}</form><button type="button" class="p an" data-act="comparte">Compartir lo de mañana</button>`);
}
async function reagenda(L, t) { if (!L.length) return void ($('msg') || 0); cierra(); const f = app('foco'), antes = await f.agendar(L); junta(); avisa(t, async () => { await f.agendar(antes); junta(); }); }
async function comparte() { const m = mas_(hoyF(), 1), B = app('foco').dia(m), T = [`Mi día, ${fTxt(m, { weekday: 'long', day: 'numeric', month: 'long' })}`, ...B.linea.filter((x) => !x.m).map((x) => `${hm(x.s)} ${x.t}`), ...B.tareas.filter((x) => !x.m).map((x) => `- ${x.t}`)]; if (T.length < 2) T.push('Libre'); const text = T.join('\n'); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); avisa('Copiado. Pégalo donde quieras.'); } } catch (e) { if (e.name !== 'AbortError') avisa('No se pudo compartir.'); } }
/* ---------- dictado ---------- */
const VOZ = window.SpeechRecognition || window.webkitSpeechRecognition; let voz = null;
function dicta() {
  if (!VOZ) return void ($('dest').textContent = 'Este navegador no tiene dictado. Usa el micrófono de tu teclado.'); if (voz) return voz.stop(); const b = $('bMic'), i = $('fIn'); voz = new VOZ(); voz.lang = 'es-PE'; voz.interimResults = true; b.classList.add('on'); i.placeholder = 'Te escucho…'; let falla = '';
  voz.onresult = (e) => { i.value = [...e.results].map((r) => r[0].transcript).join(''); destino = ''; verDest(); }; voz.onerror = (e) => { falla = e.error === 'not-allowed' ? 'Dale permiso al micrófono para dictar.' : e.error === 'no-speech' ? 'No te escuché. Toca el micrófono otra vez.' : e.error === 'aborted' ? '' : 'El dictado falló. Prueba otra vez.'; }; voz.onend = () => { voz = null; b.classList.remove('on'); i.placeholder = PISTA[sec] || ''; if (falla && $('dest')) $('dest').textContent = falla; }; try { voz.start(); } catch (e) { voz = null; b.classList.remove('on'); }
}
/* El número grande: hoy, lo que puedes gastar; otro día, lo que tendrías. */
function cabeza(C, FU, A) {
  if (!C.plan) return;
  const p = C.plan, n = dif(fd), z = FU.D[n], falta = FU.D.find((x) => x.v < 0), peor = Math.min(...FU.D.map((x) => x.v)); let a, v, b, mal = false;
  if (n === 0) { const u = FU.D[30].v; mal = u < 0; a = mal ? 'En 30 días te faltarían' : 'En 30 días tendrías'; v = Math.abs(Math.round(u)); b = 'Desliza la línea para ver otro día'; }
  else if (n > 0) { mal = z.v < 0; a = mal ? 'Te faltarían' : 'Tendrías'; v = Math.abs(Math.round(z.v)); b = [z.entra ? `Entran ${M(z.entra, C.fija.moneda)}` : '', z.sale ? `Salen ${M(z.sale, C.fija.moneda)}` : ''].filter(Boolean).join(', ') || 'Sin pagos este día'; }
  else { const g = app('caja').dia(fd, C.fija.id); a = 'Gastaste'; v = g.g; b = g.i ? `Entraron ${M(g.i, C.fija.moneda)}` : 'Sin ingresos este día'; }
  const [e, d] = FM(v, C.fija.moneda).split(/(?=\.\d\d$)/); pinta('cab', `<p class="et">${a}</p><p class="num ${mal ? 'r' : ''}">${esc(e).replace(' ', '\u00a0')}<span>${n < 0 ? esc(d || '') : ''}</span></p><p class="ba">${b}</p>`);
}
/* Tu plata los próximos 30 días. Se arrastra para cambiar de día. */
function trazo(D, W, H, base) { const vs = [...D, ...(base || [])].map((x) => x.v), hi = Math.max(1, ...vs), lo = Math.min(0, ...vs), X = (i) => +(W * .03 + i * W * .94 / (D.length - 1)).toFixed(1), Y = (v) => +(8 + (hi - v) / (hi - lo) * (H - 16)).toFixed(1); return { X, Y, lo, d: (L) => L.map((x, i) => i ? `H${X(i)}V${Y(x.v)}` : `M${X(0)} ${Y(x.v)}`).join('') }; }
/* Los últimos 7 días, contados hacia atrás desde lo que tienes hoy. */
let nAtras = 0;
/* Cuánto mueve un movimiento el saldo de una sola cuenta. */
const toca = (x, id) => x.tipo === 'tr' ? (x.ha === id ? x.md : 0) - (x.de === id ? x.m : 0) : x.ci === id ? (x.tipo === 'in' ? x.m : -x.m) : 0;
function atras(total) {
  const K = fija().id, c = app('caja'), h = hoyF(), N = {}; let pri = h; c.lista_(1e5).forEach((x) => { if (x.f < pri) pri = x.f; if (dif(x.f) >= -7) N[x.f] = (N[x.f] || 0) + toca(x, K); });
  const k = Math.min(7, Math.max(0, -dif(pri))), L = []; let v = total; for (let i = 0; i < k; i++) { v -= N[mas_(h, -i)] || 0; L.unshift({ f: mas_(h, -i - 1), v, L: [] }); } nAtras = k; return L;
}
function linea(FU) {
  $('curva').hidden = !FU.hay; if (!FU.hay) return; const D = FU.D, n = dif(fd), P = atras(FU.total), k0 = P.length, T = trazo([...P, ...D], 360, 150), i = Math.max(0, n), z = D[i], X = (k) => T.X(k + k0), dd = (L, k) => 'M' + L.map((x, j) => `${T.X(k + j)} ${T.Y(x.v)}`).join('L'), t = (k, a, f) => `<text x="${X(k)}" y="170" text-anchor="${a}">${f}</text>`;
  pinta('linea', `<svg viewBox="0 0 360 176" aria-hidden="true"><defs><linearGradient id="gc" x2="0" y2="1"><stop stop-color="#58a6ff" stop-opacity=".36"/><stop offset="1" stop-color="#58a6ff" stop-opacity="0"/></linearGradient></defs><path class="gr_" d="M11 38H349M11 76H349M11 114H349"/><path d="${dd([...P, ...D], 0)}V150H11Z" fill="url(#gc)"/><path class="g0" d="M11 ${T.Y(0)}H349"/>${k0 ? `<path class="gp" d="${dd([...P, D[0]], 0)}"/>` : ''}<path class="g1" d="${dd(D, k0)}"/>${D.map((x, k) => x.L.some((y) => y.tipo === 'out' && y.mia !== false && visible(y)) && k !== i ? `<circle class="g3" cx="${X(k)}" cy="${T.Y(x.v)}" r="2.600"/>` : '').join('')}<path class="g4" d="M${X(i)} 0V150"/><circle class="g5 ${z.v < 0 ? 'mal' : ''}" cx="${X(i)}" cy="${T.Y(z.v)}" r="5.500"/>${k0 > 5 ? t(-k0, 'start', fTxt(P[0].f, { day: 'numeric', month: 'short' })) : ''}${t(0, k0 > 1 ? 'middle' : 'start', 'Hoy')}${t(15, 'middle', fTxt(D[15].f, { day: 'numeric', month: 'short' }))}${t(30, 'end', fTxt(D[30].f, { day: 'numeric', month: 'short' }))}</svg>`);
  $('linea').setAttribute('aria-valuenow', i); $('linea').setAttribute('aria-valuetext', `${nomDia(z.f)}, ${app('caja').fmt(Math.round(z.v), KF())}`);
  pinta('pie', `<button type="button" class="p" data-sim="abre">Probar un gasto</button><span>${D[30].v >= 0 ? `Cerrarías con ${R0(D[30].v, KF())}` : 'Estimado a 30 días'}</span>`); pinta('cvT', `${esc(mayus(nomDia(z.f, n > 1)))}: ${R0(z.v, KF())}`);
}
function ponFd(f) { if (f === fd || !$('linea')) return; fd = f; const FU = futuro(); cabeza(app('caja').estado(), FU); linea(FU); }
/* ---------- probar un gasto ---------- */
function hojaSim(m = '') { const h = hoyF(); hoja('Probar un gasto', `<div class="dosc"><label class="ca">Monto<input id="siM" type="number" inputmode="decimal" min="1" step="any" value="${m}" placeholder="0"></label><label class="ca">Día<input id="siF" type="date" min="${h}" max="${mas_(h, 30)}" value="${dif(fd) >= 0 ? fd : h}"></label></div><div id="siG"></div><p id="siT" role="status"></p><form id="fApa"><label class="ca">¿Para qué es?<input id="aN" maxlength="60" placeholder="Zapatillas" required></label><button class="p o an">Apartar esta plata</button></form>`); $('siM').focus(); simula(); }
function simula() {
  const m = +$('siM').value || 0, f = $('siF').value || hoyF(), O = futuro(), S = futuro({ m, f }), T = trazo(S.D, 360, 96, O.D), mal = S.D.find((x) => x.v < 0), antes = O.D.find((x) => x.v < 0), fin = S.D[30];
  $('siG').innerHTML = `<svg viewBox="0 0 360 96" aria-hidden="true"><path class="g0" d="M11 ${T.Y(0)}H349"/><path class="g1 ap" d="${T.d(O.D)}"/><path class="g2" d="${T.d(S.D)}"/></svg>`; $('fApa').hidden = !(m > 0);
  $('siT').innerHTML = !(m > 0) ? 'Escribe un monto y te digo si llegas a fin de mes.' : mal && !antes ? `<b class="r">No te alcanza.</b> El ${esc(nomDia(mal.f, 1))} te faltarían ${R0(-mal.v, KF())}.` : mal ? '<b class="r">Ya estás corto este mes.</b> Este gasto lo empeora.' : `<b>Te alcanza.</b> En ${esc(fija().nombre)} cerrarías con ${R0(fin.v, KF())} en vez de ${R0(O.D[30].v, KF())}.`;
}
async function aparta() { const t = $('aN').value.trim(), m = +$('siM').value, f = $('siF').value; if (!t || !(m > 0) || !f) return; cierra(); await app('foco').aparta(t, Math.round(app('caja').aPEN(m, KF()) * 100) / 100, f); app('caja').pinta(); junta(); avisa(`Apartaste ${app('caja').fmt(m, KF())} para ${t}.`); }

/* ---------- Dinero ---------- */
/* La fichita de fecha de CAJA: día y mes, como hoja de calendario. */
const ficha = (f) => { const k = dif(f); return `<span class="fch ${k < 0 ? 've' : k < 2 ? 'ya' : ''}" aria-hidden="true"><b>${+f.slice(8)}</b><small>${esc(fTxt(f, { month: 'short' }).replace('.', '').slice(0, 3))}</small></span>`; };
function movsPorDia(L) { let d = ''; return L.map((x) => { const t = x.f !== d ? `<h3>${esc(corta(x.f))}</h3>` : ''; d = x.f; return t + fila(`data-mov="${esc(x.id)}"`, x.t || 'Transferencia', [esc(x.cat), esc(x.c)].filter(Boolean).join(', '), `<span class="m ${x.tipo === 'in' ? 'mas_' : ''}">${x.tipo === 'in' ? '+' : x.tipo === 'out' ? '−' : ''}${M(x.m, x.mon)}</span>`, icat(x)); }).join(''); }
function proximos(FU) {
  const L = FU.D.flatMap((z) => z.L.map((x) => x)).filter((x) => !x.quiza), V = L.filter((x) => visible(x) && x.de !== 'foco'), oc = L.some((x) => !visible(x)); if (!V.length && !oc) return '';
  return bloque('Lo que viene', V.slice(0, 5).map((x) => { const i = P_.push(x) - 1, en = x.tipo === 'in', k = dif(x.f); return `<div class="fi ${k < 0 && !en ? 'ro' : ''}">${ficha(x.f)}<button type="button" class="t" data-ir="${x.de === 'credi' ? 'deudas' : x.de === 'foco' ? 'agenda' : 'dinero'}"><b>${esc(x.t)}</b><small>${k < 0 ? en ? 'Debía entrar' : 'Venció' : en ? 'Entra' : 'Vence'} ${esc(corta(x.f).toLowerCase())}</small></button><span class="m">${M(x.m, x.mon || 'PEN')}</span>${en && k > 0 ? '' : `<button type="button" class="p oro" data-pagar="${i}" aria-label="${en ? 'Ya entró' : 'Pagar'} ${esc(x.t)}">${en ? 'Entró' : 'Pagar'}</button>`}</div>`; }).join('') + (oc ? `<button type="button" class="prv" data-ir="deudas">${ic('candado')}Hay pagos privados</button>` : ''));
}
/* La billetera de CAJA, que se desliza: la tarjeta del frente manda en lo que ves debajo y en dónde se anota. */
let cta = '';
/* Cada cuenta con el color de su banco; las que no conozco toman uno que no se repita. */
const TJS = [[/yape/, '#6a1fb0', '#12b5a6'], [/plin/, '#0673c4', '#1fd6c9'], [/bcp|cr[eé]dito/, '#0a41b5', '#3f86e8'], [/interbank/, '#07834a', '#1c63d6'], [/bbva|continental/, '#0a2c86', '#27c9d1'], [/scotia/, '#b5121f', '#ff8a5c'], [/naci[oó]n/, '#9c1b30', '#e8bb62'], [/efectivo|billetera|cash/, '#a96d12', '#ffd873'], [/d[oó]lar|usd/, '#1b6d63', '#b9e08a'], [/ahorro/, '#0c7787', '#8ff0dc'], [/./, '#4a3fc4', '#58c4ff'], [/./, '#b3324f', '#ffb36b'], [/./, '#23527f', '#7fe3ff'], [/./, '#7c3a9e', '#ff9ac0']];
function tintes(L) { const U = new Set(); return L.map((x) => { const n = (x.nombre + ' ' + x.moneda).toLowerCase(); let i = TJS.findIndex(([r], j) => j < 10 && r.test(n)); if (i < 0 || U.has(i)) { const z = TJS.findIndex((_, j) => j > 9 && !U.has(j)); i = z < 0 ? i < 0 ? 10 : i : z; } U.add(i); return TJS[i]; }); }
function pila(C) {
  const L = C.cuentas; if (!L.length) return '<button type="button" class="p o an" data-act="cuentanueva">Crear mi primera cuenta</button>'; if (!L.some((x) => x.id === cta)) cta = C.fija.id;
  const TT = tintes(L), una = L.length < 2; return `<div class="rue" role="group" aria-label="Tus cuentas">${L.map((x, j) => { const [e, d] = FM(x.saldo, x.moneda).split(/(?=\.\d\d$)/); return `<button type="button" class="tj fr_" data-carta="${esc(x.id)}" style="--k:${TT[j][1]};--k2:${TT[j][2]}" aria-label="${esc(x.nombre)}, ${esc(FM(x.saldo, x.moneda))}"><span class="tn">${!una && x.id === C.fija.id ? ic('pin') : ''}${esc(x.nombre)}</span>${ic('nfc')}<svg class="chip" viewBox="0 0 48 36"><rect x="1" y="1" width="46" height="34" rx="7"/><path d="M1 12h15M1 24h15M32 12h15M32 24h15M16 1v34M32 1v34M16 18h16"/></svg><span class="ts">${esc(e)}<small>${esc(d || '')}</small></span></button>`; }).join('')}<button type="button" class="tj nva" data-act="cuentanueva">${ic('mas')}<span>Agregar cuenta</span></button></div>`;
}
/* Cuánto cambió tu plata en una semana. */
const tend = (t) => { const A = atras(t); if (!A.length) return ''; const v = Math.round(t - A[0].v); return v ? `<p class="te_ ${v > 0 ? 'su' : ''}">${ic('out')}${R0(Math.abs(v), KF())} ${v > 0 ? 'más' : 'menos'} en ${A.length} ${A.length === 1 ? 'día' : 'días'}</p>` : ''; };
const cartas = () => [...document.querySelectorAll('#d0 [data-carta]')];
function marcaCarta() { cartas().forEach((b) => { const on = b.dataset.carta === cta; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }); }
/* Deslizas las tarjetas y la del frente manda en lo de abajo. */
function ponCarta(id) { if (!id || id === cta) return; cta = id; marcaCarta(); navigator.vibrate?.(8); pinta('dq', deCuenta(app('caja').estado())); }
function alFrente(b = cartas().find((x) => x.dataset.carta === cta), suave) { const r = b?.parentNode; if (r) r.scrollTo({ left: b.offsetLeft - r.firstElementChild.offsetLeft, behavior: suave && !ANIM.matches ? 'smooth' : 'instant' }); }
function rueda_() { let t; $('d0').addEventListener('scroll', (e) => { const r = e.target; if (!r.classList?.contains('rue')) return; clearTimeout(t); t = setTimeout(() => { if (r.scrollLeft > r.scrollWidth - r.clientWidth - 4 && r.scrollWidth > r.clientWidth + 8) return ponCarta(cartas().at(-1)?.dataset.carta); const b = cartas().sort((a, z) => Math.abs(a.offsetLeft - r.firstElementChild.offsetLeft - r.scrollLeft) - Math.abs(z.offsetLeft - r.firstElementChild.offsetLeft - r.scrollLeft))[0]; ponCarta(b?.dataset.carta); }, 90); }, { capture: true, passive: true }); }
/* Pestañas de una pantalla: en celular se ve una parte a la vez. */
const PES = { din: 'mov', deu: 'debo' };
function tabs(k, L) { document.body.dataset[k] = PES[k]; return `<div class="tabs" role="group" aria-label="Partes de esta pantalla" data-k="${k}">${L.map(([v, t]) => `<button type="button" data-tab="${v}" aria-pressed="${v === PES[k]}">${t}</button>`).join('')}</div>`; }
function ponTab(k, v, quieto) { if (PES[k] === v) return; PES[k] = v; document.body.dataset[k] = v; document.querySelectorAll(`.tabs[data-k=${k}] button`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === v)); navigator.vibrate?.(6); if (k === 'deu') { CARA.deu = 0; pintaHoy(); } if (!ANIM.matches && !quieto) document.querySelectorAll(k === 'din' ? `#hoy [data-t=${v}]` : '#dm_').forEach((e) => e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' })); }
let filM = '', filC = '';
function movsH(c) {
  const T = c.lista_(1e5), L = T.filter((x) => (!filM || x.tipo === filM) && (!filC || x.tipo === 'out' && x.cat === filC)), V = L.slice(0, nMov);
  const ch = T.length ? `<div class="fils" role="group" aria-label="Filtrar movimientos">${filC ? `<button type="button" data-fil="" aria-pressed="true" aria-label="Quitar el filtro ${esc(filC)}">${esc(filC)} ×</button>` : [['', 'Todos'], ['out', 'Gastos'], ['in', 'Ingresos']].map(([v, t]) => `<button type="button" data-fil="${v}" aria-pressed="${v === filM}">${t}</button>`).join('')}</div>` : '';
  return bloque('Movimientos', ch + (V.length ? movsPorDia(V) + (L.length > nMov ? '<button type="button" class="pie" data-act="masmov">Ver más</button>' : '') : `<p class="vac">${T.length ? 'Nada con ese filtro.' : 'Aquí aparecerán tus gastos e ingresos.'}</p>`), T.length ? '<button type="button" data-ir="caja/movs">Ver todos</button>' : '');
}
/* Lo que se movió este mes en la tarjeta del frente. */
function deCuenta(C) {
  const x = C.cuentas.find((y) => y.id === cta); if (!x) return ''; const c = app('caja'), me = hoyF().slice(0, 7), L = c.lista_(1e5).filter((y) => y.ci === x.id || y.de === x.id || y.ha === x.id), s = (t) => L.reduce((a, y) => a + (y.tipo === t && y.f.slice(0, 7) === me ? y.m : 0), 0), n = L.filter((y) => y.f.slice(0, 7) === me).length, m = (v) => M(v, x.moneda).replace(/\.00$/, '');
  return `<section class="deq"><header><h2>En ${esc(x.nombre)} este mes</h2><span class="acc_">${C.cuentas.length < 2 ? '' : x.id === C.fija.id ? `<em>${ic('pin')}Fijada</em>` : `<button type="button" data-act="fija" data-id="${esc(x.id)}">${ic('pin')}Fijar</button>`}<button type="button" data-flo="cuentas">Editar</button></span></header><div class="tr3"><p><small>Entró</small><b>${m(s('in'))}</b></p><p><small>Salió</small><b>${m(s('out'))}</b></p><p><small>Movimientos</small><b>${n}</b></p></div>${L.slice(0, 2).map((y) => fila(`data-mov="${esc(y.id)}"`, y.t || 'Transferencia', `${esc(corta(y.f))}${y.cat ? `, ${esc(y.cat)}` : ''}`, `<span class="m ${y.tipo === 'in' ? 'mas_' : ''}">${y.tipo === 'in' ? '+' : y.tipo === 'out' ? '−' : ''}${M(y.m, y.mon)}</span>`, icat(y))).join('')}</section>`;
}
function enQue(c) {
  const F = fija(), L = c.porCat(undefined, F.id), t = L.reduce((a, x) => a + x.v, 0); if (!(t > 0)) return ''; const R = L.length > 5 ? [...L.slice(0, 4), { c: 'Lo demás', v: L.slice(4).reduce((a, x) => a + x.v, 0) }] : L;
  return bloque(`En qué se va lo de ${esc(F.nombre)}`, `<div class="cba">${R.map((x, i) => `<i style="flex:${Math.max(x.v, t * .03).toFixed(2)};background:${tinta(x.c)}"></i>`).join('')}</div>${R.map((x, i) => `<${x.c === 'Lo demás' ? 'div' : `button type="button" data-filc="${esc(x.c)}"`} class="cq"><i style="background:${tinta(x.c)}"></i><span>${esc(x.c)}</span><small>${Math.round(x.v / t * 100)} %</small><b>${M(x.v, F.moneda)}</b></${x.c === 'Lo demás' ? 'div' : 'button'}>`).join('')}`, '<button type="button" data-ir="analisis">Ver más</button>');
}
function pintaDinero(C) {
  const c = app('caja'), R = c.resumen();
  const FU = futuro(); if (dif(fd) < 0) fd = hoyF(); P_ = [];
  if (!$('d1')) { VISTA.v = `<div class="col"><div><div class="hero din"><div id="dh"></div></div><div id="d1"></div><div id="d0"></div><div id="dq"></div><div id="da"></div>${tabs('din', [['mov', 'Movimientos'], ['mes', 'Este mes'], ['fut', 'Lo que viene']])}<div id="dx" data-t="mov"></div><div id="curva" data-t="fut"><h2 id="cvH"></h2><div id="cab"></div><div id="linea" role="slider" tabindex="0" aria-label="Tu plata por día" aria-valuemin="0" aria-valuemax="30"></div><div id="pie"></div></div><div id="dz" data-t="mes"></div><div id="dr" data-t="mes"></div><div id="dk" data-t="mes"></div><div id="dm" data-t="fut"></div><div id="dj_" data-t="fut"></div><div id="d3" data-t="mov"></div></div><div><div id="dp" data-t="mes"></div><div id="d2" data-t="fut"></div><div id="de_" data-t="mes"></div><div id="d4"></div></div></div>`; rueda_(); $('d0').addEventListener('click', (e) => { const b = e.target.closest('[data-carta]'); if (b) { if (b.dataset.carta === cta) abreFlo('cuentas'); else { ponCarta(b.dataset.carta); alFrente(b, true); } } }); const z = $('linea'), mv = (e) => { const b = z.getBoundingClientRect(); ponFd(mas_(hoyF(), Math.max(0, Math.min(NDIAS - 1, Math.round((e.clientX - b.left - b.width * .03) / (b.width * .94) * (NDIAS - 1 + nAtras)) - nAtras)))); }; z.onpointerdown = (e) => { z.setPointerCapture(e.pointerId); mv(e); }; z.onpointermove = (e) => { if (e.buttons) mv(e); }; z.onkeydown = (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); { const f = mas_(fd, k); if (dif(f) >= 0 && dif(f) < NDIAS) ponFd(f); } } }; }
  cabeza(C, FU); linea(FU); const F = C.fija, K = F?.moneda; $('cvH').textContent = F ? `Próximos 30 días en ${F.nombre}` : '';
  const p = C.plan, mal = p && !p.sin && p.libre < 0, falta = FU.D.find((x) => x.v < 0), usado = p && p.dia > 0 ? Math.min(100, Math.round(p.hoyG / p.dia * 100)) : p && p.hoyG > 0 ? 100 : 0;
  const tt = M(C.total, K).replace(/\.00$/, ''); const ojo_ = `<button type="button" class="oj" data-act="ojo" aria-pressed="${oc()}" aria-label="${oc() ? 'Mostrar montos' : 'Ocultar montos'}">${ic('ojo')}</button>`, caD = (a, v, l, r) => `<p class="fe">${a}${ojo_}</p><p class="nu ${r ? 'r' : ''}" style="--n:${v.replace(/<[^>]*>/g, '').length}">${v}</p>${l}`, li = (x) => `<p class="te_">${x}</p>`, S0 = (v) => M(v, K).replace(/\.00$/, ''), MS = c.meses(2, F?.id), ri = c.futuro(0).ritmo || 0;
  pinta('dh', p ? caras('din', [caD(C.cuentas.length > 1 ? `<button type="button" class="fij" data-act="fijas" aria-label="Tienes en ${esc(F.nombre)}. Cambiar la cuenta fijada">${ic('pin')}<span>Tienes en ${esc(F.nombre)}</span></button>` : `Tienes en ${esc(F.nombre)}`, tt, tend(C.total), C.total < 0), caD(mal ? 'Hoy te pasaste por' : 'Hoy puedes gastar', S0(p.sin ? 0 : Math.abs(p.libre)), li(p.hoyG > 0 ? `Ya gastaste ${S0(p.hoyG)} hoy` : 'Hoy no gastaste nada'), mal), caD('Gastaste este mes', S0(MS[1].g), li(MS[0].g ? `El mes pasado cerró en ${S0(MS[0].g)}` : `Entraron ${S0(MS[1].i)}`)), caD('Gastas al día', S0(ri), li(`En una semana serían ${S0(ri * 7)}`))]) : '<p class="fe">Tu dinero</p><p class="de_">Crea tu primera cuenta y te digo cuánto puedes gastar cada día.</p>'); rueda('din', C.total);
  const h0 = $('d0')._h; pinta('d0', pila(C)); if ($('d0')._h !== h0) { marcaCarta(); alFrente(); } pinta('dq', deCuenta(C)); pinta('dx', C.cuentas.length ? radarH() : ''); pinta('dj_', C.cuentas.length ? pruebaH() : '');
  pinta('d1', `<div class="cua ac4">${[['voucher', 'vou', 'Voucher'], ['gasto', 'out', 'Gasto'], ['ingreso', 'in', 'Ingreso'], ['transferir', 'tr', 'Transferir']].map(([a, i, t]) => `<button type="button" data-act="${a}"><i>${ic(i)}</i>${t}</button>`).join('')}</div>${p ? `<div class="gx ${mal ? 'mal' : ''}"><p><span>${mal ? 'Hoy te pasaste por' : 'Hoy puedes gastar'}${C.cuentas.length > 1 ? `<small>De ${esc(F.nombre)}</small>` : ''}</span><b class="${mal ? 'r' : ''}">${M(p.sin ? 0 : Math.abs(p.libre), K)}</b></p><i role="img" aria-label="${usado}% usado hoy" style="--p:${usado}%"></i></div>` : ''}`);
  pinta('dz', C.cuentas.length ? pulso() : ''); pinta('dr', C.cuentas.length ? rachaPlata() : ''); pinta('dk', C.cuentas.length ? calendario() : ''); pinta('da', falta ? `<button type="button" class="al" data-fd="${falta.f}">${ic('alerta')}<span>El ${esc(nomDia(falta.f, 1))} no te alcanza en ${esc(F.nombre)}. Faltarían ${R0(-Math.min(...FU.D.map((x) => x.v)), K)}.</span></button>` : K && K !== 'PEN' && !C.tc ? `<button type="button" class="al" data-act="tc">${ic('alerta')}<span>Pon el tipo de cambio para descontar aquí tus pagos en soles.</span></button>` : '');
  pinta('d3', movsH(c));
  pinta('dm', C.cuentas.length ? metasH(c) : ''); pinta('dp', C.cuentas.length ? presuH(c) : ''); pinta('d2', proximos(FU)); pinta('de_', enQue(c)); pinta('d4', `${bloque('También aquí', (C.cuentas.length ? fila('data-act="divide"', 'Dividir una cuenta', 'Pagas tú y anoto quién te debe', ic('sig'), tq('tr')) + fila('data-act="cuadra"', 'Cuadrar una cuenta', 'Pon lo que tienes de verdad y listo', ic('sig'), tq('ok')) : '') + (C.cuentas.some((x) => x.moneda !== 'PEN') ? fila('data-act="tc"', 'Tipo de cambio', C.tc ? `Un dólar vale S/ ${C.tc.toFixed(2)}` : 'Ponle cuánto vale el dólar', ic('sig'), tq('tr')) : '') + fila('data-act="cuentanueva"', 'Agregar una cuenta', '', '', tq('mas')) + fila('data-ir="analisis"', 'Análisis de gastos', 'En qué se va tu plata', ic('sig'), tq('gra')) + fila('data-ir="caja/vou"', 'Vouchers', `${R.fotos} ${R.fotos === 1 ? 'guardado' : 'guardados'}`, ic('sig'), tq('vou')) + fila('data-flo="fijos"', 'Pagos y cobros fijos', 'Lo que se repite cada mes', ic('sig'), tq('reloj')))}`);
}
function hojaMov(id) {
  const x = app('caja').uno(id); if (!x) return; hoja(x.t || 'Transferencia', `<p class="num">${x.tipo === 'in' ? '+' : x.tipo === 'out' ? '−' : ''}${M(x.m, x.mon)}</p><dl><dt>Fecha</dt><dd>${esc(fTxt(x.f, { weekday: 'long', day: 'numeric', month: 'long' }))}, ${hm(x.min)}</dd><dt>Cuenta</dt><dd>${esc(x.c)}</dd>${x.cat ? `<dt>Categoría</dt><dd>${esc(x.cat)}</dd>` : ''}${x.op ? `<dt>Operación</dt><dd>${esc(x.op)}</dd>` : ''}</dl><div class="dosc"><button type="button" class="p" data-act="movedita" data-id="${esc(id)}">Editar</button><button type="button" class="p" data-act="movquita" data-id="${esc(id)}">Eliminar</button></div><button type="button" class="p an" data-act="movcomp" data-id="${esc(id)}">${ic('comp')}${x.foto ? 'Compartir voucher' : 'Compartir constancia'}</button>${x.tipo === 'tr' ? '' : `<button type="button" class="p o an" data-act="repite" data-id="${esc(id)}">Repetir hoy</button>`}${x.foto ? '<button type="button" class="p an" data-ir="caja/vou">Ver sus vouchers</button>' : ''}`);
}
const TACTO = matchMedia('(pointer:coarse)').matches, sim = () => { const c = $('mC') && app('caja').estado().cuentas.find((x) => x.id === $('mC').value); if (c) document.querySelector('.gm span').textContent = c.moneda === 'USD' ? '$' : 'S/'; };
/* Mientras escribes el monto, ves qué provoca. */
const cuent = (id) => app('caja').estado().cuentas.find((x) => x.id === $(id)?.value);
function vivo() {
  const f = $('fMov'), v = $('viv'); if (!f || !v) return; const c = app('caja'), C = c.estado(), a = cuent('mC'), m = monto(), tipo = f.dataset.tipo; if (!a) return; const p = m, P = C.plan; let A = 0, B = 0, t = '', mal = false;
  if (oc()) t = m ? 'Listo para guardar' : 'Montos ocultos';
  else if (tipo === 'out') { const hay = P && !P.sin && P.dia > 0 && a.id === C.fija.id, L = hay ? P.dia : a.saldo, u = hay ? P.hoyG : 0, q = hay ? P.libre - p : a.saldo - m, T = Math.max(L, u + (hay ? p : m), 1), hoy = !$('mF') || $('mF').value === hoyF(); A = u / T * 100; B = (hay ? p : m) / T * 100; mal = q < 0; t = !hoy ? `Se anota el ${esc(corta($('mF').value).toLowerCase())}` : hay ? mal ? `Te pasas por ${M(-q, a.moneda)} de lo que podías gastar hoy` : m ? `Te quedarían ${M(q, a.moneda)} para hoy` : `Puedes gastar ${M(q, a.moneda)} hoy` : mal ? `En ${esc(a.nombre)} te faltarían ${M(-q, a.moneda)}` : `En ${esc(a.nombre)} quedarían ${M(q, a.moneda)}`; }
  else if (tipo === 'in') { const s = a.saldo, T = Math.max(s + p, 1); A = Math.max(0, s) / T * 100; B = p / T * 100; t = m ? `${esc(a.nombre)} pasa de ${R0(s, a.moneda)} a ${R0(s + p, a.moneda)}` : `En ${esc(a.nombre)} tienes ${R0(s, a.moneda)}`; }
  else { const T = Math.max(a.saldo, m, 1); A = Math.max(0, a.saldo - m) / T * 100; B = m / T * 100; mal = m > a.saldo; const b = cuent('mH'); t = mal ? `A ${esc(a.nombre)} le faltarían ${M(m - a.saldo, a.moneda)}` : `${esc(a.nombre)} queda con ${M(a.saldo - m, a.moneda)}${b && b.id !== a.id && b.moneda === a.moneda ? `, ${esc(b.nombre)} con ${M(b.saldo + m, b.moneda)}` : ''}`; }
  const Su = /\+\d/.test($('mM').value), gu = f.querySelector('.p.an'); if (gu) gu.textContent = m ? `Guardar ${M(m, a.moneda).replace(/\.00$/, '')}` : 'Guardar'; $('mM').classList.toggle('su_', $('mM').value.length > 7); if (Su) t = `<b class="sut">Suman ${M(m, a.moneda)}</b> ${t}`;
  v.classList.toggle('mal', mal); v.innerHTML = `<i aria-hidden="true"><u style="width:${A.toFixed(1)}%"></u><s style="width:${B.toFixed(1)}%"></s></i><p>${t}</p>`;
}
const monto = () => Math.round($('mM').value.replace(/,/g, '.').split('+').reduce((a, x) => a + (+x || 0), 0) * 100) / 100;
function tecla(k) {
  const e = $('mM'), i = e.value.lastIndexOf('+') + 1, antes = e.value.slice(0, i); let v = e.value.slice(i), t;
  if (k === 'x') t = e.value.slice(0, -1); else if (k === 'C') t = ''; else if (k === '+') t = v && e.value.length < 22 ? e.value.replace(/\.$/, '') + '+' : e.value;
  else { if (k === '.') { if (!v.includes('.')) v = (v || '0') + '.'; } else for (const d of k) if (!/\.\d\d$/.test(v) && v.length < 9) v = v === '0' ? d : v === '' && k === '00' ? '0' : v + d; t = antes + v; }
  sucia = 1; e.value = t; $('msg').textContent = ''; navigator.vibrate?.(6); vivo(); }
function hojaMovNuevo(tipo) {
  const C = app('caja').estado().cuentas; if (!C.length) return hojaCuentaNueva(); const op_ = C.map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}${x.moneda === 'USD' ? ' ($)' : ''}</option>`).join(''), tr = tipo === 'tr';
  hoja({ out: 'Nuevo gasto', in: 'Nuevo ingreso', tr: 'Transferir' }[tipo], `<form id="fMov" data-tipo="${tipo}">${tipo === 'out' && !oc() ? ((L) => L.length ? `<div class="ata" role="group" aria-label="Gastos frecuentes">${L.map((x) => `<button type="button" style="--c:${tinta(x.cat)}" data-ata="${esc(JSON.stringify([x.t, x.m, x.cuenta]))}">${esc(x.t)}<b>${M(x.m, x.mon).replace(/\.00$/, '')}</b></button>`).join('')}</div>` : '')(app('caja').frecuentes()) : ''}<label class="gm"><span>S/</span><input id="mM" type="text" inputmode="${TACTO ? 'none' : 'text'}" maxlength="24" autocomplete="off" placeholder="0" aria-label="Monto"></label><div id="viv" role="status"></div>${TACTO ? `<div class="tec">${[1, 2, 3, 'x', 4, 5, 6, '+', 7, 8, 9, 'C', '.', 0, '00'].map((k) => `<button type="button" data-tec="${k}" aria-label="${{ x: 'Borrar', '.': 'Punto', '+': 'Sumar otro monto', C: 'Borrar todo' }[k] || k}">${k === 'x' ? ic('borra') : k}</button>`).join('')}</div>` : ''}${tr ? '' : `${tipo === 'out' ? '<div class="dosc">' : ''}<label class="ca">${tipo === 'out' ? '¿En qué?' : '¿De qué?'}<input id="mT" maxlength="60" autocomplete="off" list="mTs" placeholder="${tipo === 'out' ? 'Menú' : 'Sueldo'}" required></label><datalist id="mTs">${oc() ? '' : [...new Map(app('caja').lista_(400).filter((x) => x.tipo === tipo && x.t).map((x) => [norma(x.t), x.t])).values()].slice(0, 40).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>${tipo === 'out' ? `<label class="ca">Categoría<select id="mK"><option value="">Automática</option>${[...new Set([...app('caja').porCat().map((x) => x.c).filter((x) => app('caja').cats().includes(x)), ...app('caja').cats()])].map((k) => `<option>${esc(k)}</option>`).join('')}</select></label></div>` : ''}`}<div class="dosc"><label class="ca">${tr ? 'De' : 'Cuenta'}<select id="mC">${op_}</select></label>${tr ? `<label class="ca">A<select id="mH">${op_}</select></label>` : `<label class="ca">Fecha<input id="mF" type="date" max="${hoyF()}" value="${dif(sel) < 0 && sec === 'hoy' ? sel : hoyF()}"></label>`}</div><p id="msg" role="status"></p><button class="p o an">Guardar</button></form>`); $('hoja').dataset.tipo = tipo; $('mC').value = sec === 'dinero' && C.some((x) => x.id === cta) ? cta : fija().id; sim(); if (tr && C[1]) $('mH').value = C.find((x) => x.id !== $('mC').value).id; vivo(); $('mM').focus();
}
async function guardaMov() {
  const f = $('fMov'), tipo = f.dataset.tipo, c = app('caja'), C = c.estado().cuentas, m = monto(), a = C.find((x) => x.id === $('mC').value); if (!(m > 0)) return void ($('msg').textContent = 'Escribe el monto.'); let id, t;
  if (tipo === 'tr') { const b = C.find((x) => x.id === $('mH').value); if (a.id === b.id) return void ($('msg').textContent = 'Elige dos cuentas distintas.'); if (a.moneda !== b.moneda) return void ($('msg').textContent = 'Son monedas distintas. Usa Más, Asistente: «pasé 100 de BCP a Dólares».'); cierra(); id = await c.pasa(m, a.id, b.id); t = `${c.fmt(m, a.moneda)} de ${a.nombre} a ${b.nombre}.`; }
  else { const o = { tipo, m, t: $('mT').value.trim(), cat: tipo === 'out' ? $('mK').value : 'Ingreso', cuenta: a.id, f: $('mF').value }; cierra(); id = await c.anota(o); t = `${o.t}, ${c.fmt(m, a.moneda)}. Guardado.`; }
  junta(); avisa(t, async () => { await c.quita(id); junta(); });
}
/* Pago o ingreso que se repite cada mes */
function hojaFijo() {
  const C = app('caja').estado().cuentas; if (!C.length) return hojaCuentaNueva();
  hoja('Nuevo pago fijo', `<form id="fFij"><div class="seg" role="group" aria-label="Tipo"><button type="button" data-ft="out" aria-pressed="true">Gasto</button><button type="button" data-ft="in" aria-pressed="false">Ingreso</button></div><label class="ca">¿Qué es?<input id="jT" maxlength="60" autocomplete="off" placeholder="Alquiler" required></label><div class="dosc"><label class="ca">Cuánto<input id="jM" inputmode="decimal" autocomplete="off" maxlength="12" placeholder="0.00" required></label><label class="ca">Día de cada mes<input id="jD" type="number" inputmode="numeric" min="1" max="31" step="1" placeholder="${new Date().getDate()}" required></label></div><label class="ca">Cuenta<select id="jC">${C.map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join('')}</select></label><label class="ya_"><input type="checkbox" id="jY"><span>Este mes ya está anotado</span></label><p id="msg" role="status"></p><button class="p o an">Guardar</button></form>`);
  const s = $('fFij').querySelector('.seg'), mon = () => { $('jM').parentNode.dataset.m = C.find((x) => x.id === $('jC').value)?.moneda === 'USD' ? 'US$' : 'S/'; };
  s.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; s.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('jT').placeholder = b.dataset.ft === 'in' ? 'Sueldo' : 'Alquiler'; }; $('jC').onchange = mon; mon(); $('jT').focus();
}
async function guardaFijo() {
  const t = $('jT').value.trim(), m = Math.round(aNum($('jM').value) * 100) / 100, dia = +$('jD').value, c = app('caja'); if (!t) return void ($('msg').textContent = 'Escribe qué es.'); if (!(m > 0)) return void ($('msg').textContent = 'Escribe cuánto es.'); if (!(dia >= 1 && dia <= 31 && dia % 1 === 0)) return void ($('msg').textContent = 'El día va del 1 al 31.');
  const o = { t, m, dia, cuenta: $('jC').value, ya: $('jY').checked, tipo: $('fFij').querySelector('[data-ft][aria-pressed=true]').dataset.ft }; cierra(); const id = await c.ponFijo(o); junta(); avisa(`${t} quedó fijo el día ${dia} de cada mes.`, async () => { await c.quitaFijo(id); junta(); });
}
/* La cuenta fijada es la que se ve grande y la que usan tu gasto del día y tu pronóstico. */
function hojaFija() {
  const C = app('caja').estado(); hoja('Fijar una cuenta', `<p>La que elijas se ve grande. Tus cuentas no se suman entre sí.</p>${C.cuentas.map((x) => `<button type="button" class="op fjo" data-act="fija" data-id="${esc(x.id)}" aria-pressed="${x.id === C.fija.id}">${ic(x.id === C.fija.id ? 'ok' : 'pin')}<span>${esc(x.nombre)}</span><b>${M(x.saldo, x.moneda)}</b></button>`).join('')}`);
}
function hojaCuentaNueva() { hoja('Nueva cuenta', '<form id="fNue"><label class="ca">Nombre<input id="nN" maxlength="30" placeholder="BCP, Yape, Efectivo" required></label><div class="dosc"><label class="ca">Tiene ahora<input id="nM" type="number" inputmode="decimal" step="0.01" placeholder="0.00"></label><label class="ca">Moneda<select id="nC"><option value="PEN">Soles</option><option value="USD">Dólares</option></select></label></div><p id="msg" role="status"></p><button class="p o an">Crear cuenta</button></form>'); $('nN').focus(); }
function hojaTarea(h = '') { hoja('Nueva tarea', `<form id="fTar"><label class="ca">¿Qué tienes que hacer?<input id="tT" maxlength="90" autocomplete="off" placeholder="Llamar al contador" required></label>${diasQ()}<div class="dosc"><label class="ca">Día<input id="tF" type="date" value="${diaAg()}"></label><label class="ca">Hora<input id="tH" type="time" value="${h}"></label></div><label class="ca">Cuánto cuesta (opcional)<input id="tM" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00"></label><label class="fot_"><input type="file" id="tFo" accept="image/*"><span id="tFoT">Agregar una foto</span></label><details class="masop"><summary>Dividir en pasos<small>para tareas grandes</small></summary><label class="ca">Un paso por línea<textarea id="tP" rows="4" maxlength="1500" placeholder="Juntar papeles&#10;Sacar copia&#10;Ir al banco"></textarea></label></details><p id="msg" role="status"></p><button class="p o an">Guardar</button></form>`); $('tFo').onchange = (e) => { $('tFoT').textContent = e.target.files[0] ? 'Foto lista. Toca para cambiarla' : 'Agregar una foto'; }; $('tT').focus(); }

/* ---------- Plantillas: un grupo de tareas que repites, cargado con un toque ---------- */
const PLEJ = [{ n: 'Día de trabajo', L: [{ t: 'Revisar correos', h: '09:00' }, { t: 'Lo más importante del día', h: '10:00' }, { t: 'Llamadas pendientes', h: '15:00' }, { t: 'Dejar listo lo de mañana', h: '18:00' }] }, { n: 'Domingo en casa', L: [{ t: 'Lavar ropa', h: '' }, { t: 'Hacer compras', h: '11:00' }, { t: 'Ordenar cuarto', h: '' }, { t: 'Revisar mi semana', h: '19:00' }] }];
const cuantas = (n) => `${n} ${n === 1 ? 'tarea' : 'tareas'}`;
function hojaPlants() {
  const L = app('foco').plantillas(), hoy_ = app('foco').deDia(diaAg()).length;
  hoja('Plantillas', `<p>${L.length ? 'Elige una y carga todas sus tareas en el día que quieras.' : 'Guarda un grupo de tareas que repites y cárgalas juntas con un toque.'}</p>${L.map((x) => `<div class="pl_"><button type="button" class="t" data-act="pledita" data-id="${esc(x.id)}" aria-label="Editar ${esc(x.n)}"><b>${esc(x.n)}</b><small>${cuantas(x.L.length)}. Toca para editar</small></button><button type="button" class="p o" data-act="plusa" data-id="${esc(x.id)}" aria-label="Cargar ${esc(x.n)}">Cargar</button></div>`).join('')}${L.length ? '' : `<p class="lb_">Empieza con un ejemplo</p>${PLEJ.map((x, i) => `<div class="pl_"><button type="button" class="t" data-act="pleje" data-n="${i}"><b>${x.n}</b><small>${x.L.map((y) => y.t).join(', ')}</small></button></div>`).join('')}`}${hoy_ ? `<button type="button" class="p an" data-act="pldia">Guardar ${hoy_ === 1 ? 'la tarea' : `las ${hoy_} tareas`} ${diaAg() === hoyF() ? 'de hoy' : 'de ese día'}</button>` : ''}<button type="button" class="p an ${L.length ? '' : 'o'}" data-act="plnueva">+ Nueva plantilla</button>`);
}
function hojaPlantEd(id, pre) {
  const x = id ? app('foco').plantillas().find((y) => y.id === id) : pre || { n: '', L: [] }; if (!x) return;
  hoja(id ? 'Editar plantilla' : 'Nueva plantilla', `<form id="fPla" data-id="${esc(id)}"><label class="ca">Nombre<input id="plN" maxlength="60" autocomplete="off" placeholder="Lunes de trabajo" value="${esc(x.n)}" required></label><label class="ca">Una tarea por línea<textarea id="plL" rows="7" maxlength="4000" placeholder="Revisar correos 9am&#10;Reunión de equipo 11:30&#10;Ir al gym 7pm">${esc(x.L.map((y) => y.t + (y.h ? ' ' + y.h : '')).join('\n'))}</textarea></label><p class="ay_">Si una tarea tiene hora, ponla al final.</p>${id ? `<button type="button" class="p an r" data-act="plquita" data-id="${esc(id)}">Eliminar plantilla</button>` : ''}<p id="msg" role="status"></p><button class="p o an">Guardar</button></form>`); if (!id && !pre) $('plN').focus();
}
function leePaso(t) {
  const m = t.match(/^(.*?\S)\s+(?:a\s+las?\s+)?(\d{1,2})(?:[:.](\d\d))?\s*(am|pm|a\.\s?m\.|p\.\s?m\.)?$/i); if (!m || !m[3] && !m[4]) return { t, h: '' }; let h = +m[2]; const p = (m[4] || '')[0]?.toLowerCase(), mi = +(m[3] || 0); if (h > 23 || mi > 59 || p && (h > 12 || !h)) return { t, h: '' }; if (p === 'p' && h < 12) h += 12; if (p === 'a' && h === 12) h = 0; return { t: m[1], h: `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}` };
}
async function guardaPlant() {
  const id = $('fPla').dataset.id, n = $('plN').value.trim(), L = $('plL').value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40).map(leePaso), f = app('foco'); if (!n) return void ($('msg').textContent = 'Ponle un nombre.'); if (!L.length) return void ($('msg').textContent = 'Escribe al menos una tarea.');
  const P = f.plantillas(), x = { id: id || 'p' + Date.now().toString(36), n, L }; await f.ponPlantillas(id ? P.map((y) => y.id === id ? x : y) : [...P, x]); hojaPlants(); avisa(`Plantilla ${n} guardada.`);
}
async function quitaPlant(b) { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Toca otra vez para eliminarla'; return; } const f = app('foco'), P = f.plantillas(); await f.ponPlantillas(P.filter((x) => x.id !== b.dataset.id)); cierra(); avisa('Plantilla eliminada.', () => f.ponPlantillas(P)); }
function hojaPlantUsa(id) { const x = app('foco').plantillas().find((y) => y.id === id); if (!x) return; hoja(x.n, `<form id="fPlu" data-id="${esc(id)}">${diasQ()}<label class="ca">¿Para qué día?<input id="puF" type="date" value="${diaAg()}" required></label><div class="pls">${x.L.map((y, i) => `<label class="fi"><input type="checkbox" data-i="${i}" checked><span class="t">${esc(y.t)}</span>${y.h ? `<small>${y.h}</small>` : ''}</label>`).join('')}</div><p id="msg" role="status"></p><button class="p o an">Cargar tareas</button></form>`); }
async function cargaPlant(id) {
  const f = app('foco'), x = f.plantillas().find((y) => y.id === id), d = $('puF').value, L = [...document.querySelectorAll('#fPlu [data-i]:checked')].map((e) => x.L[+e.dataset.i]); if (!d) return; if (!L.length) return void ($('msg').textContent = 'Marca al menos una tarea.');
  cierra(); const ids = []; for (const y of L) ids.push(await f.aparta(y.t, 0, d, y.h)); junta(); avisa(`Cargué ${cuantas(ids.length)} para ${nomDia(d).toLowerCase()}.`, async () => { for (const i of ids) await f.borra(i); junta(); });
}
/* ---------- El domingo y el lunes, MANDO te ofrece tu resumen (sin montos en Hoy) ---------- */
const domK = () => { const d = new Date(), k = d.getDay(); return mas_(hoyF(), k === 1 ? -1 : -k); };
const domingoH = () => { const k = new Date().getDay(); return k > 1 || lee('mando-semana', '') === domK() ? '' : `<button type="button" class="dom_" data-haz="semana"><i>${ic('gra')}</i><span><b>Tu resumen de la semana</b><small>Lo que lograste y lo que viene</small></span>${ic('sig')}</button>`; };
function vieneH() {
  const f = app('foco'), h = hoyF(), D = [...Array(7)].map((_, i) => mas_(h, i + 1)), V = { ...mesPlata(h.slice(0, 7), 1).V, ...(D[6].slice(0, 7) !== h.slice(0, 7) ? mesPlata(D[6].slice(0, 7), 1).V : {}) };
  return bloque('Lo que viene', D.map((d) => { const x = f.dia(d), E = x.linea.filter((y) => !y.done && !y.m), T = x.tareas.filter((y) => !y.done && !y.m), P = V[d] || [], t = [...x.fechas, ...E.map((y) => `${hm(y.s)} ${y.t}`), ...T.map((y) => y.t)]; return t.length || P.length ? `<div class="fi vn_">${ficha(d)}<span class="t"><b>${esc(mayus(nomDia(d)))}</b>${t.length ? `<small>${esc(t.slice(0, 4).join(', '))}${t.length > 4 ? ` y ${t.length - 4} más` : ''}</small>` : ''}${P.map((y) => `<small class="${y.tipo === 'in' ? 'en_' : 'pg_'}">${y.tipo === 'in' ? 'Entra' : 'Pagas'} ${esc(y.t)}, ${M(y.m, y.mon || 'PEN')}</small>`).join('')}</span></div>` : ''; }).join('') || '<p class="vac">Semana libre por ahora.</p>');
}

/* ---------- metas, presupuesto y atajos ---------- */
const apartado = (id) => app('caja').metas().reduce((a, x) => a + (!id || x.cuenta === id ? x.ahorrado : 0), 0);
const sinApartar = (id) => { const c = app('caja'), x = c.estado().cuentas.find((y) => y.id === id); return x ? c.aPEN(x.saldo, x.moneda) - apartado(id) : 0; };
function metasH(c) {
  const L = c.metas(), A = L.reduce((a, x) => a + x.ahorrado, 0);
  return `<section style="--t:#ff8ab8"><h2>Mis metas${A && new Set(L.map((x) => x.cuenta)).size < 2 ? `<em>${R0(A)} apartado</em>` : ''}</h2><div class="mt ${L.length ? '' : 'sin'}">${L.map((x, i) => { const p = Math.min(100, Math.floor(x.ahorrado / x.objetivo * 100)); return `<button type="button" data-meta="${esc(x.id)}" style="--c:${p >= 100 ? '#56e3ae' : MCOL[0]}">${anillo(p, '')}<b class="n">${esc(x.nombre)}</b><small class="q">${p >= 100 ? '¡Lo lograste!' : `${R0(x.ahorrado)} de ${R0(x.objetivo)}`}</small></button>`; }).join('')}<button type="button" class="nv" data-act="meta">${ic('mas')}${L.length ? 'Nueva meta' : 'Ahorra para algo que quieres'}</button></div></section>`;
}
function presuH(c) {
  const t = c.presupuesto(), g = c.resumen().mes, L = c.limites(), G = Object.fromEntries(c.porCat().map((x) => [x.c, x.v])), h = new Date(), q = new Date(h.getFullYear(), h.getMonth() + 1, 0).getDate() - h.getDate() + 1, K = Object.keys(L);
  const f = (n, v, m, col) => { const p = v / m * 100, k = p > 100 ? '#ff7d73' : p >= 80 ? '#f6c14b' : col; return `<button type="button" class="pr" data-act="presu"><p><span>${esc(n)}</span><b>${R0(v)}</b><small>de ${R0(m)}</small></p><i><u style="width:${Math.min(100, p).toFixed(1)}%;--c:${k}"></u></i><small>${p > 100 ? `Te pasaste por ${R0(v - m)}` : n === 'Este mes' ? `Quedan ${R0(m - v)}${q > 1 ? `, ${R0((m - v) / q)} por día` : ' para hoy, último día del mes'}` : `Quedan ${R0(m - v)}`}</small></button>`; };
  return bloque('Presupuesto', t || K.length ? (t ? f('Este mes', g, t, 'rgb(var(--hb3b1ff))') : '') + K.map((k) => f(k, G[k] || 0, L[k], 'rgb(var(--hb3b1ff))')).join('') : fila('data-act="presu"', 'Ponle un tope a tu mes', 'Te digo cuánto te queda por día', ic('sig'), tq('gra')), t || K.length ? '<button type="button" data-act="presu">Editar</button>' : '');
}
/* Lee un monto escrito a mano: "1,200" y "1.200" son miles; "12,50" son céntimos. */
const aNum = (v) => { let s = String(v ?? '').trim().replace(/^(?:s\/\.?|us\$|\$)\s*/i, '').replace(/\s/g, ''); if (!/^-?[\d.,]*\d[.,]?$/.test(s)) return NaN; const c = s.lastIndexOf(','), q = s.lastIndexOf('.'); if (c >= 0 && q >= 0) { const d = c > q ? ',' : '.'; s = s.split(d === ',' ? '.' : ',').join('').replace(d, '.'); } else if (c >= 0 || q >= 0) { const P = s.split(c >= 0 ? ',' : '.'); s = P.length > 2 || (P[1].length === 3 && /^-?[1-9]/.test(P[0])) ? P.join('') : P.join('.'); } return +s; };
const num_ = (id) => Math.round((aNum($(id).value) || 0) * 100) / 100;
function hojaMeta(id = '') {
  const x = app('caja').metas().find((y) => y.id === id); if (!x) { hoja('Nueva meta', '<form id="fMeta"><label class="ca">¿Para qué ahorras?<input id="eN" maxlength="40" autocomplete="off" placeholder="Viaje a Cusco" required></label><div class="dosc"><label class="ca">¿Cuánto cuesta?<input id="eO" type="number" inputmode="decimal" min="1" step="0.01" placeholder="0.00" required></label><label class="ca">Ya tienes<input id="eA" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00"></label></div>' + ((C) => C.length > 1 ? `<label class="ca">¿En qué cuenta la guardas?<select id="eC">${C.map((y) => `<option value="${esc(y.id)}" ${y.id === fija().id ? 'selected' : ''}>${esc(y.nombre)}</option>`).join('')}</select></label>` : '')(app('caja').estado().cuentas) + '<p>Lo que apartas sigue en tu cuenta. Solo lo descuento de lo que puedes gastar cada día.</p><p id="msg" role="status"></p><button class="p o an">Crear meta</button></form>'); return $('eN').focus(); }
  const f = Math.max(0, x.objetivo - x.ahorrado), C = app('caja').estado(), pon_ = [10, 50, 100].filter((v) => v < f);
  hoja(x.nombre, `<p class="num">${M(x.ahorrado)}</p><p>${f ? `Te faltan <b>${M(f)}</b> de ${M(x.objetivo)}. Con ${R0(Math.ceil(f / 12))} por semana llegas en 3 meses.` : `<b>¡Llegaste a los ${M(x.objetivo)}!</b>`}</p>${f && pon_.length ? `<div class="ata">${[...pon_, f].map((v) => `<button type="button" style="--c:#56e3ae" data-aho="${v}">${v === f ? 'Todo lo que falta' : `+ ${app('caja').fmt(v).replace(/\.00$/, '')}`}</button>`).join('')}</div>` : ''}<form id="fAho" data-id="${esc(id)}"><label class="ca">Monto<input id="aM" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="0.00" required></label><p id="msg" role="status"></p><div class="dosc"><button class="p" data-s="-1" ${x.ahorrado ? '' : 'disabled'}>Sacar</button><button class="p o" data-s="1">Apartar</button></div></form><button type="button" class="lnk an" data-act="metaquita" data-id="${esc(id)}">Eliminar meta</button>`);
}
async function guardaMeta() { const n = $('eN').value.trim(), o = num_('eO'), a = num_('eA'); if (!n || !(o > 0)) return; const K = $('eC')?.value || fija().id; if (a > 0 && a > sinApartar(K)) return void ($('msg').textContent = 'No tienes tanto sin apartar en esa cuenta.'); cierra(); await app('caja').ponMeta({ nombre: n, objetivo: o, ahorrado: a, cuenta: K }); junta(); avisa(`Meta ${n} creada.`); }
async function ahorra(id, s) {
  const c = app('caja'), x = c.metas().find((y) => y.id === id), v = num_('aM'), era = x.ahorrado; if (!(v > 0)) return void ($('msg').textContent = 'Escribe el monto.');
  if (s > 0 && v > sinApartar(x.cuenta)) return void ($('msg').textContent = `Solo te quedan ${R0(Math.max(0, sinApartar(x.cuenta))).replace(/&nbsp;/g, ' ')} sin apartar.`); if (s < 0 && v > era) return void ($('msg').textContent = 'Es más de lo que apartaste.');
  cierra(); await c.ponMeta({ ...x, ahorrado: Math.round((era + s * v) * 100) / 100 }); junta(); if (s > 0 && era < x.objetivo && era + v >= x.objetivo) chispas(innerWidth / 2, innerHeight * .35, 60, 240);
  avisa(s > 0 ? `Apartaste ${c.fmt(v)} para ${x.nombre}.` : `Sacaste ${c.fmt(v)} de ${x.nombre}.`, async () => { const y = c.metas().find((z) => z.id === id); if (y) await c.ponMeta({ ...y, ahorrado: Math.max(0, Math.round((y.ahorrado - s * v) * 100) / 100) }); junta(); });
}
function hojaPresu() {
  const c = app('caja'), L = c.limites(), t = c.presupuesto(), V = c.meses(4).slice(0, 3).map((x) => x.g).filter((x) => x > 0), pr = V.length ? Math.ceil(V.reduce((a, x) => a + x, 0) / V.length / 10) * 10 : 0, K = [...new Set([...Object.keys(L), ...c.porCat().map((x) => x.c), ...c.cats()])];
  hoja('Presupuesto', `<form id="fPre"><label class="ca">Máximo para todo el mes<input id="pT" type="number" inputmode="decimal" min="0" step="0.01" value="${t || ''}" placeholder="Sin tope"></label>${pr && !oc() ? `<p>En los últimos meses gastaste cerca de <b>${R0(pr)}</b> al mes.</p>` : ''}<p>Tope por categoría (opcional)</p>${K.map((k) => `<label class="top">${tq(ICAT[norma(k)] || 'punto', tinta(k))}<span>${esc(k)}</span><input type="number" inputmode="decimal" min="0" step="0.01" data-top="${esc(k)}" value="${L[k] || ''}" placeholder="Sin tope"></label>`).join('')}<button class="p o an">Guardar</button></form>`);
}
async function guardaPresu() { const l = {}, n = (v) => Math.round((+v || 0) * 100) / 100, t = n($('pT').value); document.querySelectorAll('[data-top]').forEach((e) => { const v = n(e.value); if (v > 0) l[e.dataset.top] = v; }); cierra(); await app('caja').ponTopes(t > 0 ? t : 0, l); junta(); avisa('Presupuesto guardado.'); }
/* ---------- tu semana ---------- */
let semA = 0;
function pintaSemana() {
  const h = hoyF(), d0 = new Date(h + 'T12:00'), lu = mas_(h, -((d0.getDay() + 6) % 7) - semA * 7), D = [...Array(7)].map((_, i) => mas_(lu, i)), c = app('caja'), f = app('foco'), G = D.map((d) => d > h ? 0 : c.dia(d).g), T = D.map((d) => f.hechasEl(d)), H = f.habitos(), s = (L) => L.reduce((a, x) => a + x, 0), N = D.filter((d) => d <= h).length, hb = H.reduce((a, x) => a + D.filter((d) => x.log[d]).length, 0);
  const dp = verDeudas() ? app('credi').pagadoEntre?.(lu, mas_(lu, 6)) || 0 : 0;
  const an = s([...Array(N)].map((_, i) => c.dia(mas_(lu, i - 7)).g)), g = s(G), dv = an ? Math.round((g / an - 1) * 100) : null, S = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], bar = (L, col, t) => { const X = Math.max(1, ...L); return `<div class="sm">${L.map((v, i) => `<div class="${D[i] === h ? 'hy' : ''}"><b>${v ? t(v) : ''}</b><i><u style="--c:${col};height:${v ? Math.max(7, v / X * 100).toFixed(0) : 0}%"></u></i><small>${S[i]}</small></div>`).join('')}</div>`; };
  if (!$('se')) VISTA.v = '<div id="se"></div>';
  pinta('se', `<div class="seg" role="group" aria-label="Semana"><button type="button" data-semana="1" aria-pressed="${semA === 1}">Semana pasada</button><button type="button" data-semana="0" aria-pressed="${!semA}">Esta semana</button></div><div class="col"><div><div class="gr"><div style="--c:#86adff"><b>${s(T)}</b><small>${s(T) === 1 ? 'tarea hecha' : 'tareas hechas'}</small></div><div style="--c:#56e3ae"><b>${H.length ? Math.round(hb / (H.length * N) * 100) + '%' : '0'}</b><small>de tus hábitos</small></div><div style="--c:#ff8ab8"><b>${R0(g)}</b><small>gastado</small></div>${dp > 0 ? `<div style="--c:#f4c55c"><b>${M(dp, app('credi').estado().mon || 'PEN').replace(/\.00$/, '')}</b><small>menos de deuda</small></div>` : ''}</div>${semA ? '' : vieneH()}${bloque('Tareas hechas', s(T) ? bar(T, '#86adff', String) : '<p class="vac">Cuando marques una tarea, la verás aquí en su día.</p>')}${H.length ? bloque('Hábitos', `<div class="hb"><span></span>${S.map((x) => `<small>${x}</small>`).join('')}</div>` + H.map((x) => `<div class="hb"><span>${esc(x.n)}</span>${D.map((d) => `<i class="${x.log[d] ? 'ok' : d > h ? 'fu' : ''}" role="img" aria-label="${x.log[d] ? 'Cumplido' : d > h ? 'Falta llegar' : 'Sin marcar'}">${x.log[d] ? ic('ok') : ''}</i>`).join('')}</div>`).join('')) : ''}</div><div>${bloque('Gastos por día', bar(G, '#ff8ab8', (v) => oc() ? '' : String(Math.round(v))) + (dv !== null ? `<p class="vac">${dv === 0 ? 'Vas igual que' : dv > 0 ? `Gastaste ${dv} % más que` : `Gastaste ${-dv} % menos que`} la semana anterior, a esta altura.</p>` : ''))}</div></div>`);
}

/* ---------- Deudas ---------- */
/* Mueve cuánto puedes poner de más y mira en qué mes terminas. */
let lle = 0;
function llegas() {
  const c = app('credi'), n = c.llego(lle), n0 = c.llego(0), v = $('lleV'); if (!v) return; const mes = (k) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + Math.max(0, k - 1)); return mayus(d.toLocaleDateString('es', { month: 'long', year: 'numeric' }).replace(' de ', ' ')); }, m = (x) => M(x, c.estado().mon || 'PEN').replace(/\.00$/, '');
  v.innerHTML = `<p>${lle ? `Tus cuotas y ${m(lle)} más al mes` : 'Solo con tus cuotas de siempre'}</p><b class="lm">${n ? `${mes(n)}` : 'Sin fecha'}</b><div class="lc" aria-hidden="true">${[...Array(24)].map((_, i) => `<i class="${n && i < n ? 'on' : n0 && i < n0 ? 'ya' : ''}"></i>`).join('')}</div><p>${!n ? 'Con eso no baja la deuda. Mueve el control.' : `${n === 1 ? 'Un mes de pagos' : `${n} meses de pagos`}${n0 > n ? `. Terminas ${n0 - n} ${n0 - n === 1 ? 'mes' : 'meses'} antes` : ''}`}</p>`;
}
function llegasH(D) { if (!D.n || app('credi').llego(0) === null) return ''; const T = Math.max(100, Math.ceil(D.debo / 100) * 50); lle = Math.min(lle, T); return bloque('¿Cuándo llegas a cero?', `<div id="lleV" role="status"></div><input type="range" id="lleR" min="0" max="${T}" step="10" value="${lle}" aria-label="Cuánto más puedes pagar al mes"><div class="lr"><span>Solo cuotas</span><span>Poner más</span></div>`); }
/* Las pilas de CrediCero. Cada moneda es una cuota (o su parte del total) y la que pagas queda como hueco. */
let sd = '', antesM = {}; const caen = (id, r) => { const a = antesM[id] || { r, v: 0, t: 0 }; if (a.r !== r) { a.v = Math.max(0, a.r - r); a.t = Date.now(); a.r = r; } antesM[id] = a; return Date.now() - a.t < 1200 ? a.v : 0; };
/* Cada deuda con su color; la elegida se abre y muestra cuotas y botones. */
const DCOL = [['#a8700f', '#f0b43c'], ['#164fa8', '#4aa3f0'], ['#0d6e4e', '#3fc48f'], ['#55309c', '#a07cf0'], ['#8a2a62', '#e57fb4'], ['#0f6374', '#45bdd1']];
function pintaDeudas() {
  const c = app('credi'), D = c.estado(), L = c.todas(), m = (v) => M(v, D.mon || 'PEN'), mc = (v) => m(v).replace(/\.00$/, ''); P_ = [];
  const B = L.debo.reduce((a, x) => a + (x.base || x.saldo), 0), pa = B ? Math.max(0, Math.round((1 - D.debo / B) * 100)) : 0, q = L.debo.find((x) => x.prox), chica = L.debo.slice().sort((a, b) => a.saldo - b.saldo)[0];
  if (!$('dt')) { VISTA.v = `<div class="col"><div><div class="hero deu"><div id="dh"></div></div>${tabs('deu', [['debo', 'Lo que debo'], ['cobro', 'Me deben']])}<div id="da_"></div><div id="dt"></div><div id="dm_"></div></div><div><div id="dn"></div><div id="dl"></div><div id="de"></div></div></div>`; $('dm_').onclick = (e) => { const b = e.target.closest('[data-pila]'); if (b && b.dataset.pila !== (PES.deu === 'cobro' ? sc : sd)) { if (PES.deu === 'cobro') sc = b.dataset.pila; else sd = b.dataset.pila; navigator.vibrate?.(8); pintaDeudas(); document.querySelector('.dk.on [data-pila]')?.focus({ preventScroll: true }); } }; }
  if (PES.deu === 'cobro') return pintaCobros(D, L, m, mc);
  if (!L.debo.some((x) => x.id === sd)) sd = (q || L.debo[0])?.id || '';
  const caV = (a, v, l) => `<p class="fe">${a}</p><p class="nu" style="--n:${v.replace(/<[^>]*>/g, '').length}">${v}</p><p class="de_">${l}</p>`, nL = D.debo ? c.llego(0) : 0;
  pinta('dh', D.debo ? caras('deu', [`<p class="fe">Debes en total</p><p class="nu" style="--n:${mc(D.debo).replace(/<[^>]*>/g, '').length}">${mc(D.debo)}</p><p class="de_">${pa ? `Ya pagaste <b>${mc(Math.max(0, B - D.debo))}</b>` : q && q.atr ? `Atrasado: <b>${esc(corto(q.t))}</b>, ${m(q.atr.m)}` : q ? `Lo próximo: <b>${esc(q.t)}</b>, ${esc(corta(q.prox.f).toLowerCase())}` : 'Ponles fecha y te aviso antes'}</p>`, caV('Ya pagaste', mc(Math.max(0, B - D.debo)), pa ? `Es el <b>${pa} %</b> de lo que debías` : 'Tu primer pago empieza a moverlo'), ...(nL ? [caV('Te faltan', `${nL} ${nL === 1 ? 'mes' : 'meses'}`, D.fin ? `Llegas a cero en <b>${esc(D.fin)}</b>` : 'Con tus cuotas de siempre')] : []), ...(q ? [caV('Tu próximo pago', mc(q.prox.m), `<b>${esc(q.t)}</b>, ${esc(corta(q.prox.f).toLowerCase())}`)] : [])]) : '<p class="fe">Tus deudas</p><p class="nu">Cero</p><p class="de_">No debes nada. Así se hace.</p>'); rueda('deu', D.debo);
  pinta('da_', `<div class="a4">${[['data-flo="pago"', 'ok', 'Pagué'], ['data-abona="out"', 'vou', 'Pago parcial'], ['data-act="deuda"', 'mas', 'Debo'], ['data-ir="credi/plan"', 'estrella', 'Plan']].map(([a, i, t]) => `<button type="button" ${a}><i>${ic(i)}</i>${t}</button>`).join('')}</div>${L.debo.length ? `<section class="ava"><p><span>${D.fin ? `Cero deudas en ${esc(D.fin)}` : 'Avance hasta cero'}</span><b>${pa}<small>%</small></b></p><i role="img" aria-label="${pa}% pagado" style="--p:${pa}%"></i></section>` : ''}`);
  if (document.activeElement?.id !== 'lleR') { pinta('dl', llegasH(D)); llegas(); }
  pinta('dt', trio(L, m)); const pg = (x) => x.prox ? P_.push({ ...x.prox, id: x.id, k: x.k, t: x.t, mon: D.mon, de: 'credi', tipo: 'out' }) - 1 : -1;
  const f = (x, n) => {
    const on = x.id === sd, v = x.prox && dif(x.prox.f) < 0, bs = Math.max(x.base || x.saldo, x.saldo), p = x.n > 1 ? Math.round(x.ya / x.n * 100) : bs > 0 ? Math.round((1 - x.saldo / bs) * 100) : 0, i = on ? pg(x) : -1, C = DCOL[n % DCOL.length], r = L.debo.length - 1;
    const ab = x.pag > 0 && !(x.n > 1) ? `<p>Ya pagaste <b>${m(x.pag)}</b>. Te faltan <b>${m(x.saldo)}</b>.</p>` : '', cuo = x.n > 1 && x.n <= 12 ? `<i class="cuo" role="img" aria-label="${x.ya} de ${x.n} cuotas pagadas">${Array.from({ length: x.n }, (_, k) => `<u class="${k < x.ya ? `si${k >= x.ya - caen(x.id, x.n - x.ya) ? ' nu_' : ''}` : ''}"></u>`).join('')}</i>` : `<i class="bar" role="img" aria-label="${p}% pagado"><u style="width:${p}%"></u></i>`, cu = x.prox ? `${v ? 'Venció' : 'Vence'} ${esc(corta(x.prox.f).toLowerCase())}` : 'Sin fecha de pago', nc = x.atr && x.n > 1 ? `<span class="atr_">${nAtr(x)}</span>` : x.n > 1 ? `${x.ya} de ${x.n} cuotas` : p ? `${p}% pagado` : 'Un solo pago';
    return `<div class="dk ${x.prox && dif(x.prox.f) < 8 ? 'ya' : ''} ${on ? 'on' : ''} ${v ? 've' : ''}" style="--k:${C[0]};--k2:${C[1]}"><button type="button" class="dk_" data-pila="${esc(x.id)}" aria-expanded="${on}"><b>${esc(x.t)}</b><b class="m">${m(x.saldo)}</b><small>${cu}</small><small>${nc}</small></button>${on ? `<div id="dj">${cuo}${x.n > 1 && (x.atr || x.n > 12) ? `<p>Vas <b>${x.ya} de ${x.n}</b> cuotas.</p>` : ''}${atrH(x, m, 'out')}${ab}${x.prox && Math.abs(x.prox.m - x.saldo) > .5 || r && chica.id === x.id ? `<p>${x.prox && Math.abs(x.prox.m - x.saldo) > .5 ? `Esta cuota es de <b>${m(x.prox.m)}</b>.` : ''}${r && chica.id === x.id ? ` Es la más chica: si la pagas, te ${r === 1 ? 'queda 1' : `quedan ${r}`}.` : ''}</p>` : ''}<div class="jb">${i >= 0 ? `<button type="button" class="p oro" data-pagar="${i}" aria-label="Pagar ${esc(x.t)}">${x.n > 1 ? x.atr ? 'Pagar 1 cuota' : 'Pagar cuota' : 'Ya lo pagué'}</button>` : ''}<button type="button" class="p ${i < 0 ? 'oro' : ''}" data-abona="out:${esc(x.id)}">Una parte</button></div><button type="button" class="lnk an" data-flo="${x.k === 'cuenta' ? 'cuenta' : 'deuda'}:${esc(x.id)}">Ver detalle o editar</button></div>` : ''}</div>`;
  };
  pinta('dm_', `<h2 class="dh2">Tus deudas${L.debo.length ? `<em>${L.debo.length}</em>` : ''}<button type="button" data-act="deuda">+ Nueva</button></h2>${atrasoH(L.debo, m)}${L.debo.map(f).join('') || '<p class="vac">Nada por aquí.</p>'}`); pinta('dn', chica && chica.id !== sd && L.debo.length > 2 ? caeH(L, m) : '');
  const h = (a, i, t, d = '') => fila(a, t, d, ic('sig'), tq(i));
  pinta('de', `${bloque('También aquí', h('data-act="porpagar"', 'mas', 'Agregar una cuenta por pagar') + h('data-act="vence"', 'agenda', 'Calendario de pagos') + h('data-ir="credi/plan"', 'estrella', 'Plan para salir de deudas') + h('data-ir="credi/pagos"', 'vou', 'Historial de pagos') + h('data-ir="credi/medeben"', 'per', 'Detalle de lo que te deben') + h('data-ir="credi/tengo"', 'dinero', 'Mis ingresos y gastos') + h('data-act="priv"', 'candado', 'Privacidad y clave'))}`);
}
const nAtr = (x) => x.n > 1 ? `${x.atr.n} ${x.atr.n === 1 ? 'cuota atrasada' : 'cuotas atrasadas'}` : 'Atrasado';
/* Lo atrasado de una deuda o de un cobro, con su botón para ponerlo al día. */
const atrH = (x, m, q) => x.atr && (x.n > 1 || q === 'in') ? `<div class="atrb"><p><b>${nAtr(x)}</b><small>Desde el ${esc(corta(x.atr.f).toLowerCase())}</small></p><b class="m">${m(x.atr.m)}</b>${x.atr.n > 1 ? `<button type="button" class="p" data-abona="${q}:${esc(x.id)}:atr">${q === 'out' ? 'Pagar lo atrasado' : 'Me pagó lo atrasado'}</button>` : ''}</div>` : '';
/* Todo lo atrasado junto, arriba de la lista. */
function atrasoH(L, m, cob) {
  const V = L.filter((x) => x.atr); if (!V.length) return ''; const n = V.reduce((a, x) => a + x.atr.n, 0);
  return `<button type="button" class="atrt" data-pila="${esc(V[0].id)}">${ic('alerta')}<span><b>${cob ? 'Atrasado por cobrar' : 'Tienes atrasado'}</b><small>${n} ${n === 1 ? 'pago' : 'pagos'}${V.length > 1 ? ` en ${V.length} ${cob ? 'personas' : 'deudas'}` : ` de ${esc(corto(V[0].t))}`}</small></span><b class="m">${m(V.reduce((a, x) => a + x.atr.m, 0))}</b></button>`;
}
/* Lo que te deben: mismo orden que tus deudas, y a un toque «ya me pagó» o «me pagó una parte». */
let sc = '';
function pintaCobros(D, L, m, mc) {
  const C = L.cobros, t = C.reduce((a, x) => a + x.saldo, 0), ya = [...C, ...L.listos].reduce((a, x) => a + x.pag, 0), q = C.find((x) => x.prox), nu = (a, v, l) => `<p class="fe">${a}</p><p class="nu" style="--n:${v.replace(/<[^>]*>/g, '').length}">${v}</p><p class="de_">${l}</p>`, per = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`;
  if (!C.some((x) => x.id === sc)) sc = (q || C[0])?.id || '';
  pinta('dh', C.length ? caras('deu', [nu('Te deben en total', mc(t), q ? `Toca cobrar: <b>${esc(q.t)}</b>, ${esc(corta(q.prox.f).toLowerCase())}` : per(C.length)), nu('Ya te pagaron', mc(ya), C.length ? `Falta que te pague${C.length > 1 ? 'n' : ''} ${per(C.length)}` : '')]) : nu('Te deben', mc(0), ya ? `Ya te pagaron <b>${mc(ya)}</b>` : 'Nadie te debe'));
  pinta('da_', `<div class="a4">${[[C.length ? 'data-abona="in"' : 'data-act="cobro"', 'ok', 'Me pagaron'], ['data-act="cobro"', 'mas', 'Anotar'], ['data-ir="credi/medeben"', 'per', 'Detalle'], ['data-act="divide"', 'tr', 'Dividir']].map(([a, i, x]) => `<button type="button" ${a}><i>${ic(i)}</i>${x}</button>`).join('')}</div>`);
  for (const x of ['dt', 'dn', 'dl']) pinta(x, '');
  pinta('dm_', `<h2 class="dh2">Te deben${C.length ? `<em>${C.length}</em>` : ''}<button type="button" data-act="cobro">+ Nuevo</button></h2>${atrasoH(C, m, 1)}${C.map((x) => { const on = x.id === sc, v = x.prox && dif(x.prox.f) < 0, T = x.pag + x.saldo, p = Math.round(x.pag / T * 100); return `<div class="dk co_ ${x.prox && dif(x.prox.f) < 8 ? 'ya' : ''} ${on ? 'on' : ''} ${v ? 've' : ''}"><button type="button" class="dk_" data-pila="${esc(x.id)}" aria-expanded="${on}"><b>${esc(x.t)}</b><b class="m">${m(x.saldo)}</b><small>${x.prox ? `${v ? 'Debió pagarte' : 'Te paga'} ${esc(corta(x.prox.f).toLowerCase())}` : 'Sin fecha'}</small><small>${x.atr ? `<span class="atr_">${nAtr(x)}</span>` : p ? `${p}% pagado` : 'Aún no paga'}</small></button>${on ? `<div id="dj"><i class="bar" role="img" aria-label="${p}% pagado"><u style="width:${p}%"></u></i>${atrH(x, m, 'in')}${x.pag ? `<p>Ya te pagó <b>${m(x.pag)}</b>. Le falta <b>${m(x.saldo)}</b>.</p>` : ''}<div class="jb"><button type="button" class="p oro" data-abona="in:${esc(x.id)}:todo">Ya me pagó</button><button type="button" class="p" data-abona="in:${esc(x.id)}">Una parte</button></div><div class="jb"><button type="button" class="p" data-cobra="${esc(x.id)}" aria-label="Cobrar a ${esc(x.t)} por WhatsApp">Cobrarle</button><button type="button" class="p" data-flo="cobro:${esc(x.id)}">Editar</button></div></div>` : ''}</div>`; }).join('') || '<p class="vac">Nadie te debe ahora. Si prestas o te deben un trabajo, anótalo aquí.</p>'}`);
  pinta('de', (L.listos.length ? bloque('Ya te pagaron', L.listos.map((x) => `<div class="fi">${tq('ok')}<span class="t"><b>${esc(x.t)}</b><small>${x.ult ? `Terminó ${esc(corta(x.ult).toLowerCase())}` : 'Pagado'}</small></span><span class="m mas_">${m(x.pag)}</span><button type="button" class="p wa" data-listo="${esc(x.id)}" aria-label="Quitar a ${esc(x.t)} de la lista">Quitar</button></div>`).join('')) : '') + bloque('También aquí', [['data-ir="credi/medeben"', 'per', 'Detalle de lo que te deben'], ['data-act="divide"', 'tr', 'Dividir una cuenta'], ['data-act="vence"', 'agenda', 'Calendario de pagos'], ['data-act="priv"', 'candado', 'Privacidad y clave']].map(([a, k, x]) => fila(a, x, '', ic('sig'), tq(k))).join('')));
}
/* Anotar un pago hecho o recibido, entero o una parte. */
function hojaAbono(q, r = '') {
  const c = app('credi'), pa = q === 'out', todo = r.endsWith(':todo'), alD = r.endsWith(':atr'), id = r.replace(/:(todo|atr)$/, ''), L = pa ? c.todas().debo : c.todas().cobros; if (!L.length) return avisa(pa ? 'No tienes deudas pendientes.' : 'Nadie te debe ahora.');
  const mon = c.estado().mon || 'PEN', x0 = L.find((x) => x.id === id) || L.find((x) => x.id === (pa ? sd : sc)) || L[0];
  hoja(pa ? 'Pago parcial' : 'Me pagaron', `<form id="fAbo" data-q="${q}">${L.length > 1 ? `<label class="ca">${pa ? '¿Qué deuda?' : '¿Quién te pagó?'}<select id="aQ">${L.map((x) => `<option value="${esc(x.id)}">${esc(x.t)}</option>`).join('')}</select></label>` : `<p class="abq"><b>${esc(x0.t)}</b></p>`}<label class="ca">${pa ? '¿Cuánto pagaste?' : '¿Cuánto te pagó?'}<input id="aM" inputmode="decimal" autocomplete="off" maxlength="12" placeholder="0.00" required></label><div class="pas" id="aR" role="group" aria-label="Montos rápidos"></div><div id="aV" role="status"></div><label class="ca">${pa ? '¿Cuándo lo pagaste?' : '¿Cuándo te pagó?'}<input id="mF" type="date" max="${hoyF()}" value="${hoyF()}" required></label><p id="msg" role="status"></p><button class="p o an">Guardar</button></form>`, 'v');
  const el = () => L.find((x) => x.id === ($('aQ') ? $('aQ').value : x0.id)) || x0, mm = (v) => M(v, mon).replace(/\.00$/, '');
  const ve_ = () => { const x = el(), v = Math.round(aNum($('aM').value) * 100) / 100 || 0, re = Math.max(0, x.saldo - v), T = Math.max(x.base || 0, x.saldo + (x.pag || 0)), viejo = x.desde && $('mF').value < x.desde, a = Math.max(0, T - x.saldo) / T * 100, b = Math.min(v, x.saldo) / T * 100, mas = v > x.saldo + .005;
    $('aV').innerHTML = `<i aria-hidden="true"><u style="width:${a.toFixed(1)}%"></u><s style="width:${b.toFixed(1)}%"></s></i><p>${mas ? `Es más de lo que ${pa ? 'debes' : 'te debe'}: ${mm(x.saldo)}.` : !v ? `${pa ? 'Debes' : 'Te debe'} ${mm(x.saldo)}` : re < .005 ? pa ? 'Con esto la terminas de pagar' : 'Con esto te paga todo' : `${pa ? 'Te faltarían' : 'Te quedaría debiendo'} ${x.tasa ? 'cerca de ' : ''}${mm(re)}`}</p>${viejo ? `<p class="nt_">Lo anotaste el ${esc(corta(x.desde).toLowerCase())}. El pago se guarda con esa fecha para que baje ${pa ? 'tu deuda' : 'lo que te debe'}.</p>` : ''}`; $('aV').classList.toggle('mal', mas); };
  const ra = () => { const x = el(), q_ = [...(x.prox && x.prox.m < x.saldo - .5 ? [['Una cuota', x.prox.m]] : []), ...(x.atr && x.atr.n > 1 && x.atr.m < x.saldo - .5 ? [['Lo atrasado', x.atr.m]] : [])], V = [...q_, ...(q_.length > 1 ? [] : [['La mitad', Math.round(x.saldo * 50) / 100]]), ['Todo', x.saldo]]; $('aR').innerHTML = V.map(([t, v]) => `<button type="button" data-v="${v}"><span>${t}</span><small>${mm(v)}</small></button>`).join(''); ve_(); };
  $('aR').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $('aM').value = (+b.dataset.v).toFixed(2).replace(/\.00$/, ''); sucia = 1; $('aR').querySelectorAll('button').forEach((y) => y.setAttribute('aria-pressed', y === b)); navigator.vibrate?.(6); ve_(); };
  $('aM').oninput = () => { $('aR').querySelectorAll('button').forEach((y) => y.setAttribute('aria-pressed', false)); $('msg').textContent = ''; ve_(); }; $('mF').addEventListener('input', ve_); if ($('aQ')) { $('aQ').value = x0.id; $('aQ').addEventListener('change', () => { $('aM').value = ''; ra(); }); }
  ra(); const bA = alD && [...$('aR').children].find((b) => +b.dataset.v === x0.atr?.m); if (todo || bA) (bA || $('aR').lastElementChild).click(); else $('aM').focus();
}
function guardaAbono() {
  const q = $('fAbo').dataset.q, c = app('credi'), L = q === 'out' ? c.todas().debo : c.todas().cobros, x = $('aQ') ? L.find((y) => y.id === $('aQ').value) : L.length === 1 ? L[0] : null, v = Math.round(aNum($('aM').value) * 100) / 100, f = $('mF').value; if (!x) return;
  if (!(v > 0)) return void ($('msg').textContent = 'Escribe cuánto fue.'); if (v > x.saldo + .005) return void ($('msg').textContent = `Es más de lo que ${q === 'out' ? 'debes' : 'te debe'}.`); if (!f || f > hoyF()) return void ($('msg').textContent = 'La fecha no puede ser futura.');
  cierra(); navigator.vibrate?.(8); if (q === 'out') { sd = x.id; c.abona(x.k, x.id, v, f); } else { sc = x.id; c.meAbonan(x.id, v, f); if (v > x.saldo - .005 && !ANIM.matches) chispas(innerWidth / 2, innerHeight / 3); } junta();
}

/* ---------- Paletas ---------- */
let estilo = 'pantallas'; const JG = { pantallas: '', joyas: 'd', neon: 'b', noche: 'c' }, PALS = { pantallas: 'Escritorio', joyas: 'Equilibrio', neon: 'Glaciar', noche: 'Medianoche', marino: 'Marino', titanio: 'Titanio', oro: 'Oro', petroleo: 'Petróleo', burdeos: 'Burdeos' };
let tCol;
function colorea(k) {
  if (!PALS[k]) k = 'pantallas'; estilo = k; const jg = JG[k] || '', uno = (s) => !(k in JG) ? k : { agenda: 'cielo', dinero: 'cobalto', caja: 'cobalto', analisis: 'cobalto', deudas: 'vino', credi: 'vino' }[s] || 'papel', pn = (e, x) => { if (!e) return; if ((e.dataset.juego || '') !== jg) e.dataset.juego = jg; if (e.dataset.paleta !== x) e.dataset.paleta = x; for (const [a, v] of [['p', true], ['n', !jg], ['m', k in JG]]) if (e.hasAttribute(a) !== v) e.toggleAttribute(a, v); }; { const H = new Date().getHours(); document.documentElement.dataset.tod = H < 6 || H >= 19 ? 'night' : H < 12 ? 'morning' : 'afternoon'; }
  pn(document.documentElement, uno(sec)); PARTES.forEach((x) => { const y = uno(x === 'foco' && sec === 'agenda' ? 'agenda' : x); try { pn(F[x].contentDocument.documentElement, y); F[x].style.colorScheme = 'dark'; } catch (e) {} });
  clearTimeout(tCol); tCol = setTimeout(() => { const he = getComputedStyle(document.documentElement).getPropertyValue('--hero').trim(); document.querySelector('meta[name=theme-color]').content = k in JG && /^#/.test(he) && innerWidth < 960 ? he : getComputedStyle(document.body).getPropertyValue('--h070a16').trim().replace(/^(\S+) (\S+) (\S+)$/, 'rgb($1,$2,$3)') || '#070a16'; }, 220); return k;
}
const MUESTRA = {'pantallas':['#d8a02c','Cada pantalla con su propio color',['#243658','#040a17','#d8a02c'],['#063e47','#000d10','#0a7f9f'],['#1c3f2a','#020d06','#0b8252'],['#4c0a18','#160406','#a81230']],'joyas':['#f2c65c','Noche, azul, verde y petróleo',['#292d44','#070915'],['#1f3044','#040b14'],['#1a3629','#020d07'],['#103539','#000d0f']],'neon':['#9ccdf0','Azules fríos con celeste',['#1f3046','#040a15'],['#173244','#010b14'],['#0d353d','#000d11'],['#2a2d46','#080915']],'noche':['#e2c279','Casi negro, el más sobrio',['#2b2f38','#080a0f'],['#293038','#070a0f'],['#27322d','#060c09'],['#253233','#050b0c']],'marino':['#f2c65c','Azul marino con dorado',['#1d2f4b','#030a18']],'titanio':['#9ccdf0','Acero con celeste',['#2a3036','#080a0e']],'oro':['#f2c65c','Negro con oro',['#2e2f32','#090a0c']],'petroleo':['#f2c65c','Petróleo con dorado',['#103539','#000d0f']],'burdeos':['#e6cda0','Vino con champán',['#44242a','#140508']]};
const estH = (L) => `<div class="ests">${L.map((k) => { const [a, d, ...S] = MUESTRA[k]; return `<button type="button" data-pal="${k}" aria-pressed="${k === estilo}"><span class="pv" style="--a:${a}" aria-hidden="true">${S.map(([x, y, z]) => `<u style="--x:${x};--y:${y}${z ? `;--a:${z}` : ''}"></u>`).join('')}</span><b>${PALS[k]}</b><small>${d}</small>${ic('ok')}</button>`; }).join('')}</div>`;
const paletas = () => bloque('Estilo', `<p class="esg">Cada pantalla con su color</p>${estH(Object.keys(JG))}<p class="esg">Un solo color en toda la app</p>${estH(Object.keys(PALS).filter((k) => !(k in JG)))}`);

/* ---------- Más ---------- */
function pintaMas() {
  const s = app('caja').sesion(), f = app('foco').resumen(), l = (a, i, t, d) => fila(a, t, d, ic('sig'), tq(i)), E = app('foco').estado(), c2 = (a, i, t, d) => `<button type="button" ${a}>${ic(i)}<b>${t}</b><small>${d}</small></button>`, cu = (t, h) => `<section><h2>${t}</h2><div class="cua2">${h}</div></section>`; if (!$('ma')) VISTA.v = '<div id="ma"></div>';
  pinta('ma', `<div class="col"><div>${paletas()}${cu('Tu día', c2('data-ir="semana"', 'gra', 'Tu semana', 'Todo en una vista') + c2('data-act="arma"', 'reloj', 'Armar mi día', 'Tareas en tus ratos libres') + c2('data-act="plantillas"', 'copia', 'Plantillas', 'Carga un día con un toque') + c2('data-act="cierre"', 'ok', 'Cerrar el día', 'Lo que quedó pasa a mañana') + c2('data-act="hueco"', 'agenda', 'Buscar un hueco', 'Te digo cuándo entra') + c2('data-act="calen"', 'dinero', 'Calendario de plata', 'Qué pagas y qué entra') + c2('data-act="preg"', 'busca', 'Pregúntale', 'Cuánto gasté, qué tengo') + c2('data-flo="foco"', 'estrella', 'Modo foco', '25 min sin distracciones'))}${cu('Tus cosas', c2('data-ir="foco/avisos"', 'campana', 'Recordatorios', `${f.pend} ${f.pend === 1 ? 'pendiente' : 'pendientes'}`) + c2('data-ir="foco/listas"', 'menu', 'Listas', 'Compras, trabajo y más') + c2('data-ir="foco/habitos"', 'fuego', 'Hábitos', E.habitos.length ? `${E.habitos.length} en marcha` : 'Empieza uno') + c2('data-ir="foco/fechas"', 'agenda', 'Fechas', f.fechas ? `${f.fechas} ${f.fechas === 1 ? 'guardada' : 'guardadas'}` : 'Cumpleaños y más') + c2('data-ir="caja/chat"', 'mic', 'Asistente de dinero', 'Escríbele y lo anota'))}</div><div>${bloque('Ajustes', l('data-act="cuenta"', 'candado', 'Cuenta', s ? esc(s.email) : 'Sin iniciar sesión') + l('data-act="avisos"', 'campana', 'Avisos', avOn() ? 'Activos en este equipo' : 'Apagados') + l('data-act="priv"', 'candado', 'Privacidad', lee('nido-clave', null) ? 'Deudas con clave' : 'Deudas sin clave') + (instala ? l('data-act="instalar"', 'copia', 'Instalar MANDO', 'Con su propio ícono') : ''))}${bloque('Archivos', l('data-act="copia"', 'copia', 'Copia de todo', haceDias()) + l('data-flo="opcaja"', 'copia', 'Exportar y presupuesto', 'PDF, Excel y respaldo de tu plata') + l('data-act="mFoco"', 'menu', 'Más opciones de tu día', 'Respaldo, horario y sonidos') + l('data-act="actualiza"', 'repite', 'Buscar actualización', `Tienes la versión ${VER.slice(6)}`))}</div></div>`);
}

/* ---------- Buscar en todo ---------- */
function pintaBusca() {
  if (!$('bIn')) { $('hoy').innerHTML = `<form class="fr" id="fBus" autocomplete="off"><input id="bIn" type="search" enterkeyhint="search" aria-label="Buscar en todo" placeholder="Buscar gastos, tareas o personas"></form><div id="bRes"></div>`; $('bIn').focus({ preventScroll: true }); }
  const q = norma($('bIn').value).split(/\s+/).filter(Boolean), L = q.length ? app('caja').busca(q) : [], T = q.length ? app('foco').busca(q) : [], D = q.length && abierta ? app('credi').abiertas().filter((x) => q.every((w) => norma(x.t).includes(w))) : [];
  pinta('bRes', (L.length ? bloque('Movimientos', L.map((x) => fila(`data-mov="${esc(x.id)}"`, x.t, `${esc(corta(x.f))}, ${esc(x.c)}`, `<span class="m">${x.tipo === 'in' ? '+' : '−'}${M(x.m, x.mon)}</span>`)).join('')) : '') + (T.length ? bloque('Tareas', T.map((x) => fila(`data-flo="tarea:${esc(x.id)}"`, x.t, x.done ? 'Hecha' : x.f ? esc(corta(x.f)) : 'Sin fecha')).join('')) : '') + (D.length ? bloque('Deudas', D.map((x) => fila('data-ir="deudas"', x.t, '', `<span class="m">${M(x.m)}</span>`)).join('')) : '') || `<p class="vac">${q.length ? 'No encontré nada con eso.' : 'Busca por nombre, monto, categoría o cuenta.'}</p>`);
}

/* ---------- formularios que flotan sobre la pantalla ---------- */
let flo = null, floT = 0; const diaAg = () => { const f = sec === 'agenda' && app('foco') ? app('foco').elegido() : hoyF(); return f < hoyF() ? hoyF() : f; };
function flota(k, f) { finFlo(); if (mEst === k) { cierraH(); $('pan').hidden = true; return f(app(k)); } flo = { k, ab: false }; const w = F[k], d = w.contentDocument.documentElement; d.classList.add('solo'); w.classList.add('flo'); w.inert = false; $('pan').hidden = true; try { f(app(k)); } catch (e) { finFlo(); throw e; } w.focus(); floT = setTimeout(() => { if (flo && !flo.ab) finFlo(); }, 1200); }
function finFlo() { clearTimeout(floT); if (!flo) return; const w = F[flo.k]; flo = null; w.classList.remove('flo'); w.inert = true; w.contentDocument.documentElement.classList.remove('solo'); junta(); }
const FLO = { tarea: ['foco', (a, i) => a.abre(i)], habito: ['foco', (a, i) => a.nueva.habito(i)], foco: ['foco', (a) => a.foco('')], evento: ['foco', (a) => a.nueva.evento(diaAg())], lista: ['foco', (a, i) => a.listaHoja(i)], fecha: ['foco', (a, i) => a.fechaHoja(i)], recordatorio: ['foco', (a) => a.nueva.recordatorio()], cuentas: ['caja', (a) => a.accion('cuentas')], fijos: ['caja', (a) => a.accion('fijos')], opcaja: ['caja', (a) => a.accion('mas')], movedita: ['caja', (a, i) => a.edita(i)], comparte: ['caja', (a, i) => a.comparteMov(i)], deuda: ['credi', (a, i) => a.edita('deuda', i)], cuenta: ['credi', (a, i) => a.edita('cuenta', i)], cobro: ['credi', (a, i) => a.edita('cobro', i)], pago: ['credi', (a) => a.nueva.pago()] };
function abreFlo(t) { const i = t.indexOf(':'), k = i < 0 ? t : t.slice(0, i), [p, f] = FLO[k]; flota(p, (a) => f(a, i < 0 ? undefined : t.slice(i + 1))); }
/* ---------- Análisis ---------- */
let anaM = '', anaC = ''; const MK = (v, k) => M(v, k), RK = (v, k) => R0(v, k);
function pintaAnalisis() {
  const c = app('caja'), CC = c.estado().cuentas; if (anaC !== 'todas' && !CC.some((x) => x.id === anaC)) anaC = CC.length ? fija().id : 'todas'; const Z = anaC === 'todas' ? '' : anaC, KA = Z ? CC.find((x) => x.id === Z).moneda : 'PEN', R0 = (v) => RK(v, KA), M = (v, k = KA) => MK(v, k), B = c.meses(6, Z), h = hoyF().slice(0, 7); if (!B.some((x) => x.m === anaM)) anaM = h; const x = B.find((y) => y.m === anaM), an = B[B.indexOf(x) - 1], X = Math.max(1, ...B.map((y) => y.g)), L = c.porCat(anaM, Z), T = x.g, R = L.length > 6 ? [...L.slice(0, 5), { c: 'Lo demás', v: L.slice(5).reduce((a, y) => a + y.v, 0) }] : L, nm = (m, o) => mayus(fTxt(m + '-01', { month: o || 'long' }).replace('.', '')); if (!$('an')) VISTA.v = '<div id="an"></div>';
  let g = 0; const arc = R.map((y, i) => { const v = y.v / T * 100, s = `<circle cx="60" cy="60" r="48" pathLength="100" stroke="${tinta(y.c)}" stroke-dasharray="${Math.max(.6, v - 1.4).toFixed(2)} 100" stroke-dashoffset="${(-g).toFixed(2)}"/>`; g += v; return s; }).join(''), dv = an && an.g ? Math.round((T / an.g - 1) * 100) : null, G = c.grandes(anaM, Z), S = c.semana(anaM, Z), SX = Math.max(1, ...S), pk = S.indexOf(Math.max(...S));
  pinta('an', `${CC.length > 1 ? `<div class="chi_" role="group" aria-label="De qué cuenta">${[...CC.map((x) => [x.id, x.nombre]), ['todas', 'Todas']].map(([a, b]) => `<button type="button" data-anac="${esc(a)}" aria-pressed="${a === anaC}">${esc(b)}</button>`).join('')}</div>` : ''}<div class="col"><div><div class="ms">${B.map((y) => `<button type="button" data-ana="${y.m}" aria-pressed="${y.m === anaM}" aria-label="${nm(y.m)}, ${M(y.g)}"><i><u style="height:${y.g ? Math.max(4, y.g / X * 100).toFixed(0) : 0}%"></u></i><small>${nm(y.m, 'short')}</small></button>`).join('')}</div><div class="do"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="48" class="b"/>${T ? arc : ''}</svg><div><small>${anaM === h ? 'Gastaste este mes' : `Gastaste en ${nm(anaM).toLowerCase()}`}</small><b>${R0(T)}</b>${dv !== null ? `<span>${dv === 0 ? 'Igual que' : `${Math.abs(dv)} % ${dv > 0 ? 'más' : 'menos'} que`} ${nm(an.m).toLowerCase()}</span>` : ''}</div></div>${R.length ? bloque('En qué se fue', R.map((y, i) => `<div class="ct"><p><span>${esc(y.c)}</span><small>${Math.round(y.v / T * 100)} %</small><b>${M(y.v)}</b></p><i><u style="width:${(y.v / R[0].v * 100).toFixed(1)}%;background:${tinta(y.c)}"></u></i></div>`).join('')) : '<p class="vac">No hay gastos ese mes.</p>'}</div><div>${ritmoMes(c, anaM, Z, KA)}${T ? bloque('Qué día gastas más', `<div class="sm">${S.map((v, i) => `<div><i><u class="${i === pk ? 'pk' : ''}" style="height:${v ? Math.max(5, v / SX * 100).toFixed(0) : 0}%;--i:${i}"></u></i><small>${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][i]}</small></div>`).join('')}</div>`) + bloque('Tus gastos más grandes', G.map((y) => fila(`data-mov="${esc(y.id)}"`, y.t, esc(corta(y.f)), `<span class="m">${M(y.m, y.mon)}</span>`, icat(y))).join('')) : ''}<div class="bjo"><button type="button" class="p" data-act="entro">Entró ${R0(x.i)}</button><button type="button" class="p" data-flo="opcaja">Exportar</button></div>${T ? '<button type="button" class="p oro an" data-act="imagen">Tu mes en una imagen</button>' : ''}</div></div>`);
}
function bienvenida() {
  $('hoy').innerHTML = `<div class="bien"><h2>Tu día y tus cosas, en un solo lugar.</h2><p>Entra con el mismo correo y clave de CAJA, FOCO y CrediCero. Traigo una copia de lo que tienes ahí. Tus otras apps no cambian.</p><button type="button" class="p o an" data-act="cuenta">Entrar y traer mis datos</button><button type="button" class="p an" data-act="local">Copiar lo de este equipo, sin cuenta</button><button type="button" class="lnk an" data-act="cero">Empezar de cero</button></div>`;
}

/* ---------- una frase: decide si es dinero o tarea ---------- */
const PLATA = /\b(gast[eé]|pagu[eé]|compr[eé]|cobr[eé]|recib[ií]|me (pagaron|yapearon|depositaron|entr[oó])|yape[eé]?|sueldo|soles|d[oó]lares|s\/|\$)/i, DEBE = /\b(le debo|debo|me debe|me prestaron|prest[eé])\b/i;
/* «gasté 18 en menú, 5 en taxi y 30 en farmacia»: cada parte es un movimiento. */
function varios(t) {
  const c = app('caja'); if (!c || !PLATA.test(t) || DEBE.test(t) || /\bcada\b|\b(mañana|pasado mañana)\b/i.test(t)) return null;
  let P = t.split(/\s*[;\n]\s*|\s*,(?!\d)\s*/).filter(Boolean); P = P.flatMap((x) => x.split(P.length > 1 ? /\s+y\s+(?=\D*\d)/i : /\s+y\s+(?=(?:s\/\s*)?\d+(?:[.,]\d{1,2})?\s+(?:soles|en|de|para)\b)/i)); if (P.length < 2 || P.length > 12 || !P.every((x) => /\d/.test(x))) return null;
  const v = (P[0].match(PLATA) || [''])[0]; if (!v || !/[a-z]{3}/i.test(v)) return null; const L = P.map((x) => { const y = PLATA.test(x) && /^\s*[a-zé]/i.test(x) ? x : `${v} ${x}`, r = c.lee(y); return r && r.cmd === 'mov' && r.monto > 0 && !r.future && r.tipo !== 'tr' ? { r, y } : null; });
  return L.every(Boolean) && new Set(L.map((x) => x.r.cur || 'PEN')).size === 1 ? L : null;
}
const totales = (L) => ['out', 'in'].map((k) => [k, L.filter((x) => x.r.tipo === k)]).filter((x) => x[1].length).map(([k, X]) => `${X.length} ${k === 'out' ? (X.length === 1 ? 'gasto' : 'gastos') : X.length === 1 ? 'ingreso' : 'ingresos'}, ${app('caja').fmt(X.reduce((a, x) => a + x.r.monto, 0), X[0].r.cur || 'PEN')}`).join(' y ');
async function anotaVarios(L) {
  const c = app('caja'), C = c.estado().cuentas, mon = L[0].r.cur || 'PEN', K = C.filter((x) => x.moneda === mon); if (!K.length) return avisa('Primero crea una cuenta.');
  let id = K.length === 1 ? K[0].id : ''; if (!id && L.some((x) => !x.r.ids?.[0])) { id = await cualCuenta({ tipo: L[0].r.tipo, t: `${L.length} movimientos`, m: L.reduce((a, x) => a + x.r.monto, 0), mon }, K); if (!id) return; }
  const H = []; for (const { r, y } of L) { const p = r.ids?.[0], cu = K.some((x) => x.id === p) ? p : id || K[0].id; H.push(await c.anota({ tipo: r.tipo, m: r.monto, t: r.desc || (r.tipo === 'out' ? 'Gasto' : 'Ingreso'), cat: r.cat, texto: y, cuenta: cu, f: r.when ? new Date(r.when - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : '' })); }
  junta(); avisa(`Anoté ${totales(L)}.`, async () => { for (const x of H) await c.quita(x); junta(); });
}
/* Cuadrar: pones lo que tienes de verdad y anoto la diferencia. */
/* Buscar la versión nueva a mano, desde Más. */
const VER = 'mando-54', act = { pedido: false };
async function actualiza() {
  const S = navigator.serviceWorker, n = VER.slice(6), ult = async () => Math.max(0, ...(await caches.keys()).map((x) => +(/^mando-(\d+)$/.exec(x) || [0, 0])[1])); if (!S) return location.reload(); avisa('Buscando la versión nueva…');
  try { const r = await S.getRegistration(); if (!r) return location.reload(); act.pedido = true; await r.update(); const w = r.installing || r.waiting; if (!w) { act.pedido = false; if (S.controller && await ult() > +n) return location.reload(); return avisa(`Ya tienes la última versión: ${n}.`); } if (w.state === 'installed') w.postMessage('ya'); w.addEventListener('statechange', () => { if (w.state === 'redundant') { act.pedido = false; avisa('La versión nueva todavía está llegando. Prueba en unos minutos.'); } }); } catch (e) { act.pedido = false; avisa('No pude buscar. Revisa tu internet.'); }
}
/* El dólar en soles: con esto los pagos en la otra moneda se descuentan de la cuenta fijada. */
function hojaTC() { const v = app('caja').estado().tc; hoja('Tipo de cambio', `<p>¿A cuántos soles está el dólar?</p><form id="fTC"><label class="ca">Un dólar vale<input id="tcM" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="3.45" value="${v || ''}" required></label><p id="msg" role="status"></p><button class="p o an">Guardar</button></form>`); $('tcM').focus(); }
async function guardaTC() { const v = +$('tcM').value.replace(',', '.').replace(/[^\d.]/g, ''); if (!(v > 1 && v < 20)) { $('msg').textContent = 'Ese número se ve raro. Ejemplo: 3.45'; return $('tcM').focus(); } await app('caja').ponTC(v); cierra(); junta(); avisa(`Listo, dólar a S/ ${v.toFixed(2)}.`); }
function hojaCuadra() { const C = app('caja').estado().cuentas; if (!C.length) return hojaCuentaNueva(); hoja('Cuadrar una cuenta', `<p>Mira cuánto tienes de verdad en tu banco o en el bolsillo y escríbelo.</p><form id="fCua"><label class="ca">Cuenta<select id="uC">${C.map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join('')}</select></label><label class="ca">Tengo de verdad<input id="uM" inputmode="decimal" autocomplete="off" maxlength="12" placeholder="0.00" required></label><p id="msg" role="status"></p><button class="p o an">Cuadrar</button></form>`); cuadra(); $('uM').focus(); }
function cuadra() {
  const c = app('caja'), x = c.estado().cuentas.find((y) => y.id === $('uC').value), t = ($('uM').parentNode.dataset.m = x.moneda === 'USD' ? 'US$' : 'S/', $('uM').value.trim()), v = t === '' ? NaN : aNum(t), d = Math.round((v - x.saldo) * 100) / 100, m = $('msg');
  m.innerHTML = !isFinite(v) ? `Aquí figura ${esc(c.fmt(x.saldo, x.moneda))}.` : !d ? '<b>Cuadra exacto.</b> No falta anotar nada.' : d < 0 ? `Te faltó anotar <b>${esc(c.fmt(-d, x.moneda))}</b> de gastos.` : `Te faltó anotar <b>${esc(c.fmt(d, x.moneda))}</b> que entró.`; return { x, v, d };
}
async function guardaCuadra() {
  const c = app('caja'), { x, v, d } = cuadra(); if (!isFinite(v)) return void ($('msg').textContent = 'Escribe cuánto tienes.'); cierra(); if (!d) return avisa(`${x.nombre} cuadra exacto.`);
  const id = await c.anota({ tipo: d < 0 ? 'out' : 'in', m: Math.abs(d), t: d < 0 ? 'Gastos sin anotar' : 'Ingreso sin anotar', cat: d < 0 ? 'Otros' : 'Ingreso', cuenta: x.id }); junta(); avisa(`${x.nombre} ya cuadra: ${c.fmt(v, x.moneda)}.`, async () => { await c.quita(id); junta(); });
}
/* ---------- Dividir una cuenta: pagas todo y cada quien te debe su parte ---------- */
const nombres = (t) => [...new Set(t.split(/\s*,\s*|\s+y\s+|\s+e\s+(?=I|Hi)/i).map((x) => x.trim()).filter((x) => x && !/^(yo|mi)$/i.test(x)).map((x) => mayus(x).slice(0, 40)))].slice(0, 12);
/* «dividí 90 en pizza con Ana y Luis» */
function parte(t) { const r = /^\s*(?:divid[a-záéíóú]*|repart[a-záéíóú]*|partimos|parte)\s+(?:s\/\.?\s*)?(\d[\d.,]*\d|\d)\s*(?:soles)?\s*(?:(?:en|de|por|para)\s+(.+?))?\s+(?:con|entre)\s+(.+)$/i.exec(t); return r && { m: aNum(r[1]), t: mayus((r[2] || 'Cuenta dividida').trim()), P: nombres(r[3]).join(', ') }; }
function hojaDivide(v = {}) {
  const C = app('caja').estado().cuentas.filter((x) => x.moneda === 'PEN'); if (!C.length) return hojaCuentaNueva();
  hoja('Dividir una cuenta', `<p>Tú pagas todo y yo anoto cuánto te debe cada quien.</p><form id="fDiv"><div class="dosc"><label class="ca">Pagaste<input id="vM" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="0.00" value="${v.m || ''}" required></label><label class="ca">¿En qué?<input id="vT" maxlength="50" autocomplete="off" placeholder="Pizza" value="${esc(v.t || '')}"></label></div><label class="ca">¿Con quiénes?<input id="vP" maxlength="200" autocomplete="off" placeholder="Ana, Luis" value="${esc(v.P || '')}" required></label><label class="ca">Salió de<select id="vC">${C.map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join('')}</select></label><div id="vR"></div><p id="msg" role="status"></p><button class="p o an">Guardar</button></form>`); divide(); $(v.m ? 'vC' : 'vM').focus();
}
function divide() {
  const m = Math.round(aNum($('vM').value) * 100) / 100, P = nombres($('vP').value), n = P.length + 1, u = Math.floor(m * 100 / n) / 100, yo = Math.round((m - u * P.length) * 100) / 100, ok = m > 0 && P.length > 0 && u > 0;
  $('vR').innerHTML = ok ? `<ul class="vr"><li><span>Tú</span><b>${M(yo)}</b></li>${P.map((x) => `<li><span>${esc(x)}</span><b>${M(u)}</b></li>`).join('')}</ul>` : ''; return { m, P, u, ok };
}
async function guardaDivide() {
  const { m, P, u, ok } = divide(); if (!ok) return void ($('msg').textContent = m > 0 ? 'Escribe con quiénes la divides.' : 'Escribe cuánto pagaste.'); const t = $('vT').value.trim() || 'Cuenta dividida', cuenta = $('vC').value; cierra();
  const c = app('caja'), d = app('credi'), id = await c.anota({ tipo: 'out', m, t, cuenta, texto: `${t}, dividido con ${P.join(', ')}` }), ids = d.reparte(P.map((n) => ({ n, m: u })), t); junta();
  avisa(`Guardado. ${P.length === 1 ? `${P[0]} te debe` : 'Te deben'} ${c.fmt(u * P.length)}.`, async () => { await c.quita(id); d.noReparte(ids); junta(); });
}

/* ---------- Tu mes en un calendario: cuánto salió cada día y qué se paga ---------- */
let calM = 0, calD = '';
/* Lo que falta pagar o entrar en un mes: pagos fijos y tareas con precio. Las deudas solo van en «Tu semana», si dejas verlas. */
function mesPlata(pf, con) {
  const c = app('caja'), V = {}; let sale = 0, entra = 0;
  const pone = (x) => { if (!x.f || !x.f.startsWith(pf)) return; (V[x.f] = V[x.f] || []).push(x); if (x.mia === false) return; const v = c.enFija(x.m, x.mon || 'PEN') || 0; if (x.tipo === 'in') entra += v; else sale += v; };
  c.futuro(13).fijos.forEach((x) => pone({ ...x, de: 'caja', tipo: x.tipo === 'in' ? 'in' : 'out' })); app('foco').conMonto().forEach((x) => pone({ ...x, de: 'foco', tipo: 'out' }));
  if (con && verDeudas()) app('credi').futuro(14).forEach((x) => pone({ ...x, de: 'credi', tipo: 'out' }));
  return { V, sale, entra };
}
const tpl = (x) => x.tipo === 'in' ? 'in' : x.de === 'credi' ? 'de' : 'ga';
function calendario() {
  const c = app('caja'), h = hoyF(), b = new Date(h + 'T12:00'), a = new Date(b.getFullYear(), b.getMonth() + calM, 1, 12), pf = `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, '0')}`, n = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(), va_ = (a.getDay() + 6) % 7, G = {}, { V, sale, entra } = mesPlata(pf), F = fija(), K = F.moneda; let tot = 0;
  c.lista_(1e5).forEach((x) => { if (x.f.startsWith(pf) && toca(x, F.id)) { (G[x.f] = G[x.f] || { s: 0, L: [] }).L.push(x); if (x.tipo === 'out') { G[x.f].s += x.m; tot += x.m; } } });
  if (!calD.startsWith(pf)) calD = h.startsWith(pf) ? h : Object.keys(V).sort()[0] || ''; const mx = Math.max(1, ...Object.values(G).map((x) => x.s)), g = calD && G[calD], w = calD && V[calD];
  const dia = (i) => { const f = `${pf}-${String(i).padStart(2, '0')}`, s = G[f]?.s || 0, k = s ? Math.max(1, Math.ceil(Math.sqrt(s / mx) * 4)) : 0, P = [...new Set((V[f] || []).map(tpl))]; return `<button type="button" data-cal="${f}" class="k${k} ${f === h ? 'hy' : ''} ${f > h ? 'fu' : ''}" aria-pressed="${f === calD}" aria-label="${esc(fTxt(f, { weekday: 'long', day: 'numeric', month: 'long' }))}${s ? `, salió ${FM(s, K)}` : ''}${V[f] ? `, ${V[f].length} por venir` : ''}">${i}${P.length ? `<span class="pts">${P.map((t) => `<i class="p_${t}"></i>`).join('')}</span>` : ''}</button>`; };
  const pend = (x) => { const k = dif(x.f), en = x.tipo === 'in', i = x.de === 'caja' && x.f.slice(0, 7) > h.slice(0, 7) || x.de === 'foco' || x.cob || x.quiza || en && k > 0 ? -1 : P_.push(x) - 1, bo = x.de === 'foco' ? `<button type="button" class="p oro" data-hecha="${esc(x.id)}" data-precio="1" aria-label="Pagar ${esc(x.t)}">Pagar</button>` : x.cob ? `<button type="button" class="p" data-flo="cobro:${esc(x.id)}" aria-label="Ver lo que te debe ${esc(x.t)}">Ver</button>` : i >= 0 ? `<button type="button" class="p oro" data-pagar="${i}" aria-label="${en ? 'Ya entró' : 'Pagar'} ${esc(x.t)}">${en ? 'Entró' : 'Pagar'}</button>` : ''; return `<div class="pv"><i class="p_${tpl(x)}"></i><span><b>${esc(x.t)}</b><small>${en ? x.cob ? 'Te debe' : k < 0 ? 'Debía entrar' : 'Entra' : k < 0 ? 'Venció' : x.de === 'credi' ? 'Deuda por pagar' : x.de === 'foco' ? 'Tarea con pago' : 'Pago fijo'}</small></span><b class="m">${M(x.m, x.mon || 'PEN')}</b>${bo}</div>`; };
  const t3 = [tot ? ['Ya salió', tot, ''] : 0, sale ? ['Por pagar', sale, 'ga'] : 0, entra ? ['Por entrar', entra, 'in'] : 0].filter(Boolean);
  return `<section id="calen"><h2>${mayus(fTxt(pf + '-01', { month: 'long' }))}${c.estado().cuentas.length > 1 ? ` en ${esc(F.nombre)}` : ''}${calM > 0 && a.getFullYear() !== b.getFullYear() || calM < 0 && a.getFullYear() !== b.getFullYear() ? ` ${a.getFullYear()}` : ''}<span class="cn">${calM ? '<button type="button" class="hoy_" data-cm="0">Hoy</button>' : ''}<button type="button" data-cm="-1" aria-label="Mes anterior">${ic('sig')}</button><button type="button" data-cm="1" aria-label="Mes siguiente" ${calM >= 12 ? 'disabled' : ''}>${ic('sig')}</button></span></h2><div class="cj cal">${t3.length ? `<div class="t3_">${t3.map(([t, v, k]) => `<p class="${k}"><small>${t}</small><b>${R0(v, K)}</b></p>`).join('')}</div>` : ''}<div class="cg">${'LMXJVSD'.split('').map((x) => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(va_)}${[...Array(n)].map((_, i) => dia(i + 1)).join('')}</div><p class="ley"><span><i class="p_ga"></i>Pago</span><span><i class="p_in"></i>Entra</span></p>${calD ? `<div class="cd"><p><b>${esc(mayus(fTxt(calD, { weekday: 'long', day: 'numeric' })))}</b><span>${g?.s ? `Salió ${M(g.s, K)}` : w ? '' : calD > h ? 'Sin pagos' : 'Sin gastos'}</span></p>${(w || []).map(pend).join('')}${(g?.L || []).slice(0, 8).map((x) => `<button type="button" data-mov="${esc(x.id)}"><span>${esc(x.t || 'Transferencia')}</span><b>${x.tipo === 'in' ? '+' : x.tipo === 'out' ? '−' : ''}${M(x.m, x.mon)}</b></button>`).join('')}</div>` : ''}</div></section>`;
}
function irCalen() { calM = 0; calD = ''; if (sec !== 'dinero') va('dinero'); ponTab('din', 'mes', 1); setTimeout(() => $('calen')?.scrollIntoView({ behavior: ANIM.matches ? 'auto' : 'smooth', block: 'start' }), 260); }

/* ---------- Copia de todo: un solo archivo con dinero, vouchers, agenda y deudas ---------- */
const haceDias = () => { const f = lee('mando-copia', ''); if (app('caja')?.sesion()) return 'Se guarda sola cada domingo'; if (!f) return 'Un solo archivo con todo. Aún no tienes'; const n = -dif(f); return `La última fue ${n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`}`; };
let copiaP = null;
const armaCopia = async () => ({ app: 'MANDO', version: 1, fecha: new Date().toISOString(), caja: await app('caja').copia(), foco: app('foco').copia(), credi: app('credi').copia() });
function hojaCopia() {
  hoja('Copia de todo', `<section class="cpn" id="copN"></section><h3>En un archivo</h3><p>Guarda dinero, vouchers, agenda, hábitos y deudas para tenerlo tú.</p><div class="dosc"><button type="button" class="p o" data-act="copiabaja">Descargar</button><button type="button" class="p" data-act="copiaenvia">Enviar</button></div><p id="msg" role="status">Cualquiera con el archivo puede ver tus datos. Guárdalo en un lugar tuyo.</p><label class="ca re">Recuperar desde un archivo<input type="file" id="copF" accept=".json,.txt,application/json,text/plain"></label><div id="copR"></div>`);
  copiaP = armaCopia().then((x) => JSON.stringify(x)); copiaP.catch(() => {}); copiasNube();
}
/* Copias en la nube: el servidor guarda una cada domingo, aunque MANDO esté cerrada. */
const copD = (f) => mayus(new Date(f).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }));
async function copiasNube(ya) {
  const e = () => $('copN'), t0 = '<h3>En tu nube</h3>'; if (!e()) return;
  if (!app('caja').sesion()) return void (e().innerHTML = `${t0}<p>Entra con tu cuenta y se guarda una copia sola cada domingo.</p><button type="button" class="p an" data-act="cuenta">Entrar</button>`);
  if (!ya) e().innerHTML = `${t0}<p>Buscando tus copias…</p>`; let L;
  try { L = await nube('GET', '/rest/v1/mando_copias?select=id,creado,visto,auto,movs,tareas&order=creado.desc', undefined, await app('caja').token()); } catch (x) { if (e()) e().innerHTML = `${t0}<p>${x.s === 0 ? 'No hay internet. Tus copias siguen guardadas.' : 'No pude ver tus copias. Prueba en un rato.'}</p>`; return; }
  if (!e()) return; const cu = (k, a, b) => `${k} ${k === 1 ? a : b}`;
  e().innerHTML = `${t0}<p>Se guarda sola cada domingo, aunque no abras MANDO. Si no cambió nada, se queda la anterior.</p>${L.map((x, i) => `<div class="cpf"><p><b>${esc(copD(x.creado))}</b><small>${cu(x.movs, 'movimiento', 'movimientos')}, ${cu(x.tareas, 'tarea', 'tareas')}${i === 0 && x.visto.slice(0, 10) !== x.creado.slice(0, 10) ? `. Sin cambios hasta el ${new Date(x.visto).toLocaleDateString('es', { day: 'numeric', month: 'long' })}` : ''}</small></p><button type="button" class="p" data-copid="${x.id}" aria-label="Recuperar la copia del ${esc(copD(x.creado))}">Recuperar</button></div>`).join('') || '<p>Todavía no hay ninguna.</p>'}<button type="button" class="p an" data-act="copiaya">Guardar una ahora</button>`;
}
async function copiaYa(b) {
  b.disabled = true; b.textContent = 'Guardando…';
  try { await nube('POST', '/rest/v1/rpc/mando_copiar', {}, await app('caja').token()); await copiasNube(1); $('msg').textContent = 'Listo, tu copia está en la nube.'; } catch (x) { b.disabled = false; b.textContent = 'Guardar una ahora'; $('msg').textContent = x.s === 0 ? 'No hay internet. Prueba otra vez.' : 'No se pudo guardar. Prueba en un rato.'; }
}
async function copiaDeNube(id, b) {
  b.disabled = true;
  try { const [r] = await nube('GET', `/rest/v1/mando_copias?select=creado,caja,foco,credi&id=eq.${+id}`, undefined, await app('caja').token()); if (!r) throw 0; muestraCopia({ app: 'MANDO', fecha: r.creado, caja: r.caja, foco: r.foco, credi: r.credi || app('credi').copia() }); $('copR').scrollIntoView({ block: 'center' }); } catch (x) { $('msg').textContent = 'No pude traer esa copia. Revisa tu internet.'; } b.disabled = false;
}
async function sacaCopia(envia) {
  let t; try { t = await copiaP; } catch (e) { return void ($('msg').textContent = 'No pude armar la copia. Cierra y vuelve a intentar.'); } const n = `MANDO-copia-${hoyF()}`;
  if (envia) { const f = new File([t], n + '.txt', { type: 'text/plain' }); if (!navigator.canShare?.({ files: [f] })) return void ($('msg').textContent = 'Este equipo no deja enviar el archivo. Usa Descargar.'); try { await navigator.share({ files: [f], title: 'Copia de MANDO' }); } catch (e) { return e.name === 'AbortError' ? 0 : void ($('msg').textContent = 'No se pudo enviar. Usa Descargar.'); } }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = n + '.json'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  pon('mando-copia', hoyF()); $('msg').textContent = 'Listo, tu copia está guardada.'; if (sec === 'mas') pintaMas();
}
let copiaJ = null; const esObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
async function leeCopia(f) {
  copiaJ = null; $('copR').innerHTML = ''; let j; try { j = JSON.parse((await f.text()).replace(/^\uFEFF/, '').trim()); } catch (e) {}
  muestraCopia(j);
}
function muestraCopia(j) {
  copiaJ = null; if (!esObj(j) || j.app !== 'MANDO' || !esObj(j.caja?.docs) || !esObj(j.foco?.docs) || !esObj(j.credi) || !Array.isArray(j.credi.deudas)) return void ($('msg').textContent = 'Ese archivo no es una copia de MANDO.');
  copiaJ = j; const k = Object.keys(j.caja.docs).filter((x) => /^m/.test(x)).length, q = Object.keys(j.foco.docs).filter((x) => x.startsWith('t_')).length;
  $('msg').textContent = ''; $('copR').innerHTML = `<p>Copia del ${esc(new Date(j.fecha).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }))}: ${k} movimientos, ${q} tareas y ${j.credi.deudas.length} ${j.credi.deudas.length === 1 ? 'deuda' : 'deudas'}.</p><button type="button" class="p an" data-act="copiapone">Reemplazar lo de ahora con esta copia</button>`;
}
const ponCopia = async (j) => { await app('caja').repone(j.caja); await app('foco').repone(j.foco); app('credi').pone(JSON.stringify(j.credi)); junta(); };
async function recupera(b) {
  if (!copiaJ) return; if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Toca otra vez para reemplazar todo'; return; } b.disabled = true; b.textContent = 'Recuperando…'; const j = copiaJ; let antes;
  try { antes = await armaCopia(); } catch (e) { b.disabled = false; return void ($('msg').textContent = 'No pude guardar lo que tienes ahora, así que no cambié nada.'); }
  try { await ponCopia(j); cierra(); avisa('Recuperé tu copia.', () => ponCopia(antes)); } catch (e) { try { await ponCopia(antes); } catch (x) {} b.disabled = false; $('msg').textContent = 'No se pudo recuperar. Dejé todo como estaba.'; }
}

function adivina(t) {
  if (parte(t)) return 'caja';
  if (varios(t)) return 'caja';
  { const x = /\d/.test(t) && app('caja')?.lee(t); if (x && x.cmd === 'fix' && x.monto > 0 && (!x.word || app('caja').lista_(1e5).some((y) => norma(y.t).includes(norma(x.word))))) return 'caja'; }
  if (DEBE.test(t) && /\d/.test(t)) return 'credi'; const r = /\d/.test(t) && app('caja')?.lee(t); if (r && r.cmd === 'mov' && r.monto > 0 && !r.future && (PLATA.test(t) || !app('foco')?.lee(t).due)) return 'caja'; return 'foco';
}
/* Lo que entendí de la frase, antes de guardar. */
function resume(k, t) { try { if (k === 'caja') { const X = app('caja').lee(t); if (X && X.cmd === 'fix') return `Corregir a ${M(X.monto)}`; const Q = parte(t); if (Q) return `Dividir ${M(Q.m)} con ${esc(Q.P)}`; const V = varios(t); if (V) return esc(totales(V)); const r = app('caja').lee(t); return r && r.monto > 0 ? `${r.tipo === 'in' ? 'Entra' : 'Sale'} ${M(r.monto, r.cur || 'PEN')}` : ''; } if (k === 'foco') { const r = app('foco').lee(t); return [r.due ? esc(corta(r.due)) : 'Sin fecha', esc(r.time || '')].filter(Boolean).join(', '); } } catch (e) {} return ''; }
function verDest() {
  const t = $('fIn').value.trim(), d = $('dest'); if (!t) { destino = ''; d.innerHTML = ''; return; } if (!destino && pregunta(t)) return void (d.innerHTML = `<b class="pq">${ic('busca')}Te respondo al enviar</b>`); const k = destino || adivina(t);
  d.innerHTML = [['caja', 'Movimiento'], ['foco', 'Tarea'], ['credi', 'Deuda']].map(([v, n]) => `<button type="button" data-dest="${v}" aria-pressed="${k === v}">${n}</button>`).join('') + `<span>${resume(k, t)}</span>`;
}
async function frase() {
  let t = $('fIn').value.trim(); if (!t) return; const Pq = !destino && pregunta(t); if (Pq) { $('fIn').value = ''; $('fIn').blur(); verDest(); return responde(Pq, t); } const k = destino || adivina(t), limpia = () => { destino = ''; $('fIn').value = ''; $('fIn').blur(); verDest(); cierra(); };
  if (k === 'foco') { if (/^\s*(pagar|comprar|cobrar)\b/i.test(t) && !app('foco').lee(t).monto) t = t.replace(/(\s)(\d[\d.,]*\d|\d)(?=\s|$)(?!\s*(am|pm|h\b|de |:))/i, '$1$2 soles'); limpia(); await app('foco').anota(t); junta(); return avisa('Agregado a tu día.'); }
  if (k === 'credi') { limpia(); return conDeudas(() => flota('credi', (a) => a.frase(t))); }
  const Q = parte(t); if (Q) { limpia(); return hojaDivide(Q); } const V = varios(t); if (V) { limpia(); return anotaVarios(V); }
  const c = app('caja'), r = c.lee(t), L = c.estado().cuentas;
  if (!r || r.cmd !== 'mov' || !(r.monto > 0)) { limpia(); va('caja', 'chat'); return c.chat(t); }
  if (!L.length) return avisa('Primero crea una cuenta.');
  let id = (r.ids && r.ids[0]) || (L.length === 1 ? L[0].id : ''); const x = L.find((y) => y.id === id);
  if (x && r.cur && r.cur !== x.moneda) { limpia(); va('caja', 'chat'); return c.chat(t); }
  limpia(); const o = { tipo: r.tipo, m: r.monto, t: r.desc || (r.tipo === 'out' ? 'Gasto' : 'Ingreso'), cat: r.cat, texto: t, mon: r.cur || 'PEN', f: r.when ? new Date(r.when - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : '' };
  if (!id) id = await cualCuenta(o, L.filter((y) => y.moneda === o.mon)); if (!id) return; const mov = await c.anota({ ...o, cuenta: id });
  junta(); avisa(`${o.tipo === 'out' ? 'Gasto' : 'Ingreso'} de ${c.fmt(o.m, o.mon)} en ${L.find((y) => y.id === id).nombre}.`, async () => { await c.quita(mov); junta(); });
}

/* ---------- Radar: lo que se ve en tus números y conviene saber hoy ---------- */
let R_ = [];
function radar() {
  const c = app('caja'), h = hoyF(), me = h.slice(0, 7), dd = +h.slice(8), L = c.lista_(1e5), O = L.filter((x) => x.tipo === 'out' && !['Deudas', 'Pagos'].includes(x.cat)), no = lee('mando-radar', {}), S = [], p1 = new Date(h + 'T12:00'); p1.setDate(0); const mp = ymd(p1).slice(0, 7), PEN = (x) => c.aPEN(x.m, x.mon) || 0;
  /* Dos anotaciones iguales el mismo día. */
  const V = {}; for (const x of O) { if (dif(x.f) < -1) break; const k = [norma(x.t), x.m, x.mon, x.c, x.f].join('|'); if (V[k]) { S.push({ k: 'dup' + x.id, i: 'copia', t: `¿Anotaste dos veces ${x.t}?`, s: `${corta(x.f)}, ${FM(x.m, x.mon)} cada una`, b: 'Quitar una', de: x.id, f: x.f, a: 'dup' }); break; } V[k] = 1; }
  /* Un gasto que cae todos los meses y aún no está como pago fijo. */
  const G = {}, ya = c.fijosN().map(norma); O.forEach((x) => { const n = norma(x.t); if (n && x.f >= mas_(h, -130)) (G[n] = G[n] || []).push(x); });
  for (const n in G) { const X = G[n], M_ = new Set(X.map((x) => x.f.slice(0, 7))), u = X[0]; if (M_.size < 2 || X.length !== M_.size || ![me, mp].includes(u.f.slice(0, 7)) || ya.some((y) => y.includes(n) || n.includes(y))) continue; const D = X.map((x) => +x.f.slice(8)), A = X.map((x) => x.m); if (Math.max(...D) - Math.min(...D) > 4 || Math.max(...A) > Math.min(...A) * 1.2 || /sin anotar|^gasto$/.test(n)) continue; S.push({ k: 'fijo' + n, i: 'reloj', t: `${u.t} se repite cada mes`, s: `${FM(u.m, u.mon)}, cerca del ${D[0]}. Si lo pongo fijo, lo cuento en lo que viene`, b: 'Ponerlo fijo', a: 'fijo', de: u.id, dia: D[0], ya: u.f.startsWith(me) }); }
  /* A esta altura del mes, contra el mes pasado. */
  if (dd >= 5) { const at = {}, ah = {}; let ta = 0, th = 0; O.forEach((x) => { const v = PEN(x), m = x.f.slice(0, 7); if (m === me) { ah[x.cat] = (ah[x.cat] || 0) + v; th += v; } else if (m === mp && +x.f.slice(8) <= dd) { at[x.cat] = (at[x.cat] || 0) + v; ta += v; } });
    const z = Object.keys(ah).filter((k) => at[k] > 0).map((k) => [k, ah[k] - at[k], ah[k] / at[k]]).filter((y) => y[1] >= 30 && y[2] >= 1.35).sort((a, b) => b[1] - a[1])[0]; if (z) S.push({ k: `cat${z[0]}${me}`, i: 'gra', t: `${z[0]} va más rápido`, s: `${FM(Math.round(z[1]))} más que a esta altura del mes pasado`.replace('.00', ''), b: 'Ver', a: 'ana' });
    else if (ta > 0 && ta - th >= 20) S.push({ k: 'bien' + me, i: 'ok', t: 'Vas mejor que el mes pasado', s: `${FM(Math.round(ta - th))} menos gastado a esta altura`.replace('.00', ''), b: 'Ver', a: 'ana' }); }
  return S.filter((x) => !no[x.k]).slice(0, 3);
}
const radarH = () => { R_ = radar(); return R_.length ? `<section class="rad"><h2>Radar<em>${R_.length}</em></h2><div class="cj">${R_.map((x, i) => `<div class="rd"><i>${ic(x.i)}</i><p><b>${esc(x.t)}</b><small>${esc(x.s)}</small></p><button type="button" class="p" data-radar="${i}" aria-label="${esc(x.b)}: ${esc(x.t)}">${x.b}</button><button type="button" class="rx" data-radno="${i}" aria-label="No mostrar más: ${esc(x.t)}">${ic('x')}</button></div>`).join('')}</div></section>` : ''; };
const radNo = (i) => { const x = R_[i]; if (!x) return; const g = Object.fromEntries(Object.entries({ ...lee('mando-radar', {}), [x.k]: hoyF() }).slice(-60)); pon('mando-radar', g); pinta('dx', radarH()); };
async function radSi(i) {
  const x = R_[i], c = app('caja'); if (!x) return; if (x.a === 'ana') return va('analisis');
  const y = c.crudo(x.de); if (!y) return; if (x.a === 'dup') { await c.quita(x.de); junta(); return avisa(`Quité una anotación de ${y.t}.`, async () => { await c.anota({ ...y, f: x.f }); junta(); }); }
  const id = await c.ponFijo({ t: y.t, m: y.m, dia: x.dia, cuenta: y.cuenta, ya: x.ya }); junta(); avisa(`${y.t} quedó fijo el día ${x.dia} de cada mes.`, async () => { await c.quitaFijo(id); junta(); });
}
/* ---------- Pregúntale: la barra también contesta ---------- */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
function rango(q) {
  const h = hoyF(), d = new Date(h + 'T12:00'), lu = mas_(h, -((d.getDay() + 6) % 7)), mes = (y, m) => [ymd(new Date(y, m, 1)), ymd(new Date(y, m + 1, 0))]; let r;
  if (/\bhoy\b/.test(q)) return [h, h, 'hoy']; if (/\bayer\b/.test(q)) return [mas_(h, -1), mas_(h, -1), 'ayer']; if (/semana pasada/.test(q)) return [mas_(lu, -7), mas_(lu, -1), 'la semana pasada']; if (/semana/.test(q)) return [lu, h, 'esta semana']; if (/mes pasado/.test(q)) return [...mes(d.getFullYear(), d.getMonth() - 1), 'el mes pasado']; if (/\b(este ano|ano)\b/.test(q)) return [`${d.getFullYear()}-01-01`, h, 'este año'];
  const i = MESES.findIndex((m) => new RegExp(`\\b${m}\\b`).test(q.replace('septiembre', 'setiembre'))); if (i >= 0) return [...mes(d.getFullYear() - (i > d.getMonth() ? 1 : 0), i), `en ${MESES[i]}`]; return [mes(d.getFullYear(), d.getMonth())[0], h, 'este mes'];
}
function pregunta(t) {
  const q = norma(t).replace(/[¿?¡!.]/g, '').replace(/\s+/g, ' ').trim(); let r;
  if (r = /^me alcanza (?:para|si gasto)\b.*?(\d+(?:[.,]\d+)?)/.exec(q)) return { a: 'sim', m: +r[1].replace(',', '.') };
  if (/^(cuando (estoy|tengo) libre|busca(me)? (un )?hueco|que hora tengo libre)/.test(q)) return { a: 'hueco' };
  if (/^cuanto (debo|me deben)\b/.test(q)) return { a: 'deudas' };
  if (/^que (tengo|me toca|hay)\b(?! que)/.test(q)) return { a: 'dia', f: /\b(manana|pasado|lunes|martes|miercoles|jueves|viernes|sabado|domingo|\d+)\b/.test(q) ? app('foco')?.lee(t.replace(/[¿?¡!.]/g, '').trim().replace(/^qu[eé] (tengo|me toca|hay)( para)?/i, 'cosa')).due || hoyF() : hoyF() };
  if (/^cuanto (tengo|hay|me queda)\b/.test(q)) return { a: 'saldo', q: q.replace(/^cuanto (tengo|hay|me queda)( (en|de))?/, '').trim() };
  if (r = /^(?:cuanto|en que)\b.*?\b(gast\w*|pag\w*|fue|salio|entr\w*|gan\w*|cobr\w*|recib\w*)\b(.*)$/.exec(q)) return { a: 'mov', tipo: /^(entr|gan|cobr|recib)/.test(r[1]) ? 'in' : 'out', R: rango(q), q: r[2].replace(/\b(hoy|ayer|(la |esta )?semana( pasada)?|(el |este )?mes( pasado)?|este ano|septiembre|en|de|a|con|por|el|la|los|las|mi|me|se)\b/g, ' ').replace(new RegExp(`\\b(${MESES.join('|')})\\b`, 'g'), ' ').replace(/\s+/g, ' ').trim() };
  return null;
}
function responde(P, t = '') {
  const c = app('caja'), T = mayus(t.replace(/^[¿\s]+|[?\s]+$/g, '')) || 'Pregúntale a MANDO', H = (n, s, x = '') => hoja(`¿${T}?`, `<p class="num">${n}</p><p>${s}</p>${x}`);
  if (P.a === 'sim') return c.estado().cuentas.length ? hojaSim(P.m) : hojaCuentaNueva(); if (P.a === 'hueco') return hojaHueco(); if (P.a === 'deudas') return va('deudas');
  if (P.a === 'dia') { const D = app('foco').dia(P.f), L = [...D.linea.map((x) => [hm(x.s), x.t]), ...D.tareas.map((x) => ['', x.t]), ...D.fechas.map((x) => ['', x])]; return H(`${L.length} ${L.length === 1 ? 'cosa' : 'cosas'}`, esc(nomDia(P.f)), L.length ? `<ul class="vr">${L.map(([a, b]) => `<li><span>${esc(b)}</span><b>${a}</b></li>`).join('')}</ul>` : '<p>No tienes nada. Día libre.</p>'); }
  if (P.a === 'saldo') {
    const C = c.estado(); if (!C.fija) return hojaCuentaNueva(); const Q = P.q ? C.cuentas.filter((x) => norma(x.nombre).includes(P.q)) : [], L = Q.length ? Q : C.cuentas, z = L.find((x) => x.id === C.fija.id) || L[0];
    return H(M(z.saldo, z.moneda), P.q && !Q.length ? `No tienes una cuenta llamada «${esc(P.q)}». Esto es lo que tienes en ${esc(z.nombre)}.` : `Es lo que tienes en ${esc(z.nombre)}.`, L.length > 1 ? `<ul class="vr">${L.map((x) => `<li><span>${esc(x.nombre)}</span><b>${M(x.saldo, x.moneda)}</b></li>`).join('')}</ul>` : '');
  }
  const [a, b, n] = P.R, W = P.q.split(' ').filter((x) => x.length > 2).map((x) => x.replace(/(es|s)$/, '')), L = c.lista_(1e5).filter((x) => x.tipo === P.tipo && x.f >= a && x.f <= b && W.every((w) => norma(`${x.t} ${x.cat} ${x.c}`).includes(w))), s = L.reduce((z, x) => z + (c.aPEN(x.m, x.mon) || 0), 0);
  hoja(`¿${T}?`, `<p class="num">${M(s)}</p><p>${L.length ? `${L.length} ${L.length === 1 ? 'movimiento' : 'movimientos'} ${n}${W.length ? ` con «${esc(P.q)}»` : ''}.` : `No encontré ${P.tipo === 'in' ? 'ingresos' : 'gastos'}${W.length ? ` con «${esc(P.q)}»` : ''} ${n}.`}</p>${L.slice(0, 8).map((x) => fila(`data-mov="${esc(x.id)}"`, x.t, `${esc(corta(x.f))}${x.cat ? `, ${esc(x.cat)}` : ''}`, `<span class="m">${M(x.m, x.mon)}</span>`, icat(x))).join('')}`);
}
const PREGS = ['¿Cuánto gasté esta semana?', '¿Cuánto gasté en comida?', '¿Cuánto me entró este mes?', '¿Cuánto tengo?', '¿Qué tengo mañana?', '¿Cuándo tengo libre?', '¿Me alcanza para 300?'];
const hojaPreg = () => hoja('Pregúntale a MANDO', `<p>Escribe tu pregunta en la barra de abajo, en Hoy o en Dinero. Prueba con estas:</p>${PREGS.map((x) => `<button type="button" class="op" data-preg="${esc(x)}">${ic('busca')}<span>${esc(x)}</span></button>`).join('')}`);
/* ---------- Buscar un hueco: dime cuánto dura y te digo cuándo entra ---------- */
let hueD = 60, hueT = 't', hueE = '';
function huecos(d, t) {
  const h = hoyF(), [A, B] = { t: [480, 1320], m: [480, 720], a: [720, 1140], n: [1140, 1380] }[t], n = new Date(), ya = Math.ceil((n.getHours() * 60 + n.getMinutes() + 5) / 15) * 15, R = [];
  for (let i = 0; i < 14 && R.length < 6; i++) { const f = mas_(h, i), O = app('foco').dia(f).linea.filter((x) => !x.done).map((x) => [x.s, Math.max(x.e, x.s + 30)]).sort((x, y) => x[0] - y[0]); let p = Math.max(A, i ? A : ya), k = 0; for (const [a, b] of [...O, [B, B]]) { if (k < 2 && Math.min(a, B) - p >= d) { R.push({ f, s: p, l: Math.min(a, B) - p }); k++; } p = Math.max(p, b); } } return R.slice(0, 6);
}
function hojaHueco() {
  const n = $('huN')?.value || '', L = huecos(hueD, hueT); if (!L.some((x) => x.f + x.s === hueE)) hueE = L[0] ? L[0].f + L[0].s : '';
  hoja('Buscar un hueco', `<form id="fHue"><label class="ca">¿Para qué?<input id="huN" maxlength="80" autocomplete="off" placeholder="Reunión con Ana" value="${esc(n)}" required></label><div class="seg" role="group" aria-label="Cuánto dura">${[[30, '30 min'], [60, '1 h'], [90, '1 h 30'], [120, '2 h']].map(([v, t]) => `<button type="button" data-hud="${v}" aria-pressed="${v === hueD}">${t}</button>`).join('')}</div><div class="seg" role="group" aria-label="A qué hora prefieres">${[['t', 'Todo'], ['m', 'Mañana'], ['a', 'Tarde'], ['n', 'Noche']].map(([v, t]) => `<button type="button" data-hut="${v}" aria-pressed="${v === hueT}">${t}</button>`).join('')}</div><div class="hue">${L.map((x) => `<button type="button" data-hue="${x.f + x.s}" aria-pressed="${x.f + x.s === hueE}"><b>${esc(nomDia(x.f))}</b><span>${hm(x.s)} a ${hm(x.s + hueD)}</span><small>${dura(x.l)} libres</small></button>`).join('') || '<p class="vac">No encontré un hueco así en dos semanas.</p>'}</div><p id="msg" role="status"></p>${L.length ? '<button class="p o an">Agendar ahí</button>' : ''}</form>`);
}
async function guardaHueco() { const t = $('huN').value.trim(), f = hueE.slice(0, 10), s = +hueE.slice(10); if (!t || !hueE) return; const a = app('foco'), id = await a.evento({ t, f, h: hm(s), e: hm(s + hueD) }); cierra(); junta(); if (mEst === 'foco') a.vista(vistaDe(sec)); avisa(`${t}: ${corta(f).toLowerCase()}, ${hm(s)}.`, async () => { await a.borra(id); junta(); }); }
/* ---------- Cómo va el mes, día por día, contra el anterior ---------- */
function ritmoMes(c, m, Z = '', KA = 'PEN') {
  const R0 = (v) => RK(v, KA);
  const h = hoyF(), es = m === h.slice(0, 7), [y, k] = m.split('-').map(Number), ant = ymd(new Date(y, k - 2, 1)).slice(0, 7), n = new Date(y, k, 0).getDate(), A = Array(n + 1).fill(0), B = Array(n + 1).fill(0); c.lista_(1e5).forEach((x) => { if (x.tipo !== 'out' || Z && x.ci !== Z) return; const v = Z ? x.m : c.aPEN(x.m, x.mon) || 0, d = Math.min(n, +x.f.slice(8)); if (x.f.startsWith(m)) A[d] += v; else if (x.f.startsWith(ant)) B[d] += v; });
  for (let i = 1; i <= n; i++) { A[i] += A[i - 1]; B[i] += B[i - 1]; } const d = es ? +h.slice(8) : n; if (!A[d] && !B[n]) return ''; const F_ = es ? c.futuro(1) : null, ri = !es ? 0 : Z === fija().id ? F_.ritmo : A[d] / d, fin = es ? A[d] + ri * (n - d) + F_.fijos.filter((x) => x.tipo === 'out' && x.f.startsWith(m) && (!Z || x.cuenta === Z)).reduce((a, x) => a + (Z && x.mon === KA ? x.m : x.sol), 0) : A[n], X = Math.max(1, fin, B[n], Z ? 0 : c.presupuesto() || 0), px = (i) => (10 + i / n * 340).toFixed(1), py = (v) => (112 - v / X * 100).toFixed(1), ln = (L, q) => 'M' + L.slice(0, q + 1).map((v, i) => `${px(i)} ${py(v)}`).join('L'), P = Z ? 0 : c.presupuesto();
  return bloque(es ? 'Cómo va el mes' : 'Cómo fue el mes', `<div class="rmo"><p><span>${es ? 'A este ritmo cerrarías en' : 'Cerraste en'}</span><b>${R0(fin)}</b></p><svg viewBox="0 0 360 132" role="img" aria-label="Gasto acumulado del mes comparado con el anterior"><path class="ra" d="${ln(B, n)}"/>${P ? `<path class="rp" d="M10 ${py(P)}H350"/>` : ''}<path class="rf" d="${ln(A, d)}L${px(d)} 112L10 112Z"/><path class="rh" d="${ln(A, d)}"/>${es && d < n ? `<path class="rg" d="M${px(d)} ${py(A[d])}L350 ${py(fin)}"/>` : ''}<circle cx="${px(d)}" cy="${py(A[d])}" r="4.500"/><text x="10" y="128">1</text><text x="350" y="128" text-anchor="end">${n}</text></svg><div class="rl"><span><i></i>${mayus(MESES[k - 1])}</span>${B[n] ? `<span><i class="a"></i>${mayus(MESES[(k + 10) % 12])}</span>` : ''}${P ? '<span><i class="t"></i>Tu tope</span>' : ''}</div></div>`);
}
/* ---------- Tu mes en una imagen, sin montos salvo que tú quieras ---------- */
let imaB = null;
async function hojaImagen() {
  hoja('Tu mes en una imagen', `<img id="imI" alt="Resumen de tu mes" width="1080" height="1350"><label class="op"><span>Mostrar montos<small>Apagado: solo salen porcentajes</small></span><input type="checkbox" id="imM"></label><p id="msg" role="status"></p><div class="dosc"><button type="button" class="p" data-act="imabaja">Descargar</button><button type="button" class="p o" data-act="imaenvia">Compartir</button></div>`); await dibujaMes();
}
async function dibujaMes() {
  const c = app('caja'), m = anaM || hoyF().slice(0, 7), si = $('imM').checked, L = c.porCat(m), T = L.reduce((a, x) => a + x.v, 0), n = new Set(c.lista_(1e5).filter((x) => x.f.startsWith(m)).map((x) => x.f)).size, z = c.meses(7), an = z[z.findIndex((x) => x.m === m) - 1], k = document.createElement('canvas'), g = k.getContext('2d'), f = (w, s) => `${w} ${s}px "Space Grotesk",system-ui,sans-serif`; k.width = 1080; k.height = 1350; try { await document.fonts.ready; } catch (e) {}
  const G = g.createLinearGradient(0, 0, 0, 1350); G.addColorStop(0, '#0f3a25'); G.addColorStop(.5, '#0a2116'); G.addColorStop(1, '#06120c'); g.fillStyle = G; g.fillRect(0, 0, 1080, 1350); g.strokeStyle = '#e2c48055'; g.lineWidth = 3; g.beginPath(); g.roundRect(36, 36, 1008, 1278, 48); g.stroke();
  const tx = (t, x, y, q, col, al = 'left', mx) => { g.font = q; g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y, mx); }; tx(`Mi ${MESES[+m.slice(5) - 1]}`, 96, 176, f(700, 84), '#ffffff'); tx(m.slice(0, 4), 984, 176, f(600, 48), '#e2c480', 'right');
  const dv = an && an.g ? Math.round((T / an.g - 1) * 100) : null; tx(si ? c.fmt(Math.round(T)).replace(/\.00$/, '') : dv === null ? `${L.length} categorías` : dv === 0 ? 'Igual que antes' : `${Math.abs(dv)}% ${dv > 0 ? 'más' : 'menos'}`, 96, 330, f(700, 120), '#e2c480', 'left', 890); tx(si ? 'gastado en el mes' : dv === null ? 'en mis gastos del mes' : 'de gasto que el mes anterior', 96, 392, f(500, 38), '#d2ddd5');
  const pasoY = Math.min(170, 690 / Math.min(6, L.length || 1)); L.slice(0, 6).forEach((x, i) => { const y = 510 + i * pasoY, p = T ? x.v / T : 0; tx(x.c, 96, y, f(600, 40), '#fff', 'left', 560); tx(si ? c.fmt(Math.round(x.v)).replace(/\.00$/, '') : `${Math.round(p * 100)}%`, 984, y, f(700, 40), '#fff', 'right'); g.fillStyle = '#ffffff1f'; g.beginPath(); g.roundRect(96, y + 22, 888, 20, 10); g.fill(); g.fillStyle = tinta(x.c); g.beginPath(); g.roundRect(96, y + 22, Math.max(20, 888 * p), 20, 10); g.fill(); });
  tx(`${n} ${n === 1 ? 'día' : 'días'} llevando mis cuentas`, 96, 1246, f(600, 36), '#d2ddd5'); tx('MANDO', 984, 1246, f(700, 36), '#e2c480', 'right'); if (!$('imI')) return; $('imI').src = k.toDataURL('image/png'); imaB = await new Promise((r) => k.toBlob(r, 'image/png'));
}
async function sacaImagen(envia) {
  if (!imaB) return; const n = `MANDO-${anaM || hoyF().slice(0, 7)}.png`, F1 = new File([imaB], n, { type: 'image/png' }); if (envia && navigator.canShare?.({ files: [F1] })) { try { await navigator.share({ files: [F1] }); } catch (e) { if (e.name !== 'AbortError') $('msg').textContent = 'No se pudo compartir. Usa Descargar.'; } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(imaB); a.download = n; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); $('msg').textContent = 'Imagen descargada.';
}

/* ---------- hojas ---------- */
let foco0 = null; const cierraH = () => { if (!$('hoja').hidden && !elige) { $('hoja').hidden = $('velo').hidden = true; } };
/* Cada hoja se viste según lo que anota: cuaderno, calendario, banco o talonario. */
const TEMA_ = { fTar: 'h', fPlu: 'h', fPla: 'h', fHue: 'a', fMov: 'd', fMeta: 'd', fNue: 'd', fFij: 'd', fPre: 'd', fCua: 'd', fDiv: 'd', fApa: 'd', fPin: 'v' }, temaDe = (q) => TEMA_[q.querySelector('form')?.id] || { agenda: 'a', dinero: 'd', caja: 'd', analisis: 'd', deudas: 'v', credi: 'v' }[sec] || 'h';
let sucia = 0;
function hoja(t, h, q) { yaVa(); sucia = 0; if ($('hoja').hidden) foco0 = document.activeElement; $('pan').hidden = true; $('hTit').textContent = t; $('hCue').innerHTML = h; $('hoja').dataset.tema = q || temaDe($('hCue')); delete $('hoja').dataset.tipo; $('hoja').hidden = $('velo').hidden = false; $('hoja').scrollTop = 0; pule(); $('hX').focus({ preventScroll: true }); }
/* Todos los formularios iguales: moneda a la vista y Cancelar junto a guardar, siempre abajo. */
function pastillas(s) {
  const ca = s.closest('label.ca'); if (!ca || s.options.length > 6 && s.id !== 'mK') return; const c = document.createElement('div'), ti = ca.firstChild.textContent.trim(), g = document.createElement('div'); c.className = 'ca cpa'; c.append(...ca.childNodes); ca.replaceWith(c);
  g.className = 'pas'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', ti); s.classList.add('so_'); s.tabIndex = -1; s.setAttribute('aria-label', ti); s.before(g);
  const C = app('caja')?.estado().cuentas || [], saldo = ['mC', 'mH', 'jC'].includes(s.id) && !oc();
  g.innerHTML = [...s.options].map((o) => { const x = saldo && C.find((y) => y.id === o.value); return `<button type="button" data-v="${esc(o.value)}" ${s.id === 'mK' && o.value ? `style="--c:${tinta(o.value)}"` : ''}>${s.id === 'mK' ? ic(o.value ? ICAT[norma(o.value)] || 'punto' : 'estrella') : ''}<span>${esc(o.textContent)}</span>${x ? `<small>${app('caja').fmt(Math.round(x.saldo), x.moneda).replace(/\.00$/, '')}</small>` : ''}</button>`; }).join('');
  const P = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value'), y = (ve) => { const v = P.get.call(s); for (const b of g.children) { const on = b.dataset.v === v; b.setAttribute('aria-pressed', on); if (on && ve) g.scrollLeft = b.offsetLeft - g.offsetLeft - 60; } };
  Object.defineProperty(s, 'value', { configurable: true, get() { return P.get.call(s); }, set(v) { P.set.call(s, v); y(1); } }); s.addEventListener('change', () => y()); g.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; s.value = b.dataset.v; for (const t of ['input', 'change']) s.dispatchEvent(new Event(t, { bubbles: true })); navigator.vibrate?.(6); }; y();
}
/* Hoy y Ayer a un toque; los demás días, con el calendario del celular. */
function diasP(i) {
  const ca = i.closest('label.ca'), c = document.createElement('div'), g = document.createElement('div'), h = hoyF(), L = [['Hoy', h], ['Ayer', mas_(h, -1)]]; c.className = 'ca cpa'; c.append(...ca.childNodes); ca.replaceWith(c); g.className = 'pas'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Fecha');
  g.innerHTML = L.map(([t, f]) => `<button type="button" data-v="${f}"><span>${t}</span></button>`).join('') + `<span class="ot_">${ic('agenda')}<span></span></span>`; i.before(g); const o = g.lastChild; o.append(i); i.setAttribute('aria-label', 'Otra fecha');
  const y = () => { const v = i.value, e = L.some((x) => x[1] === v); g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); o.classList.toggle('on', !e && !!v); o.querySelector('span').textContent = e || !v ? 'Otro día' : corta(v); };
  g.onclick = (e) => { const b = e.target.closest('button'); if (b) { i.value = b.dataset.v; i.dispatchEvent(new Event('input', { bubbles: true })); y(); } else if (e.target === i) try { i.showPicker(); } catch (x) {} }; i.addEventListener('input', y); i.addEventListener('change', y); y();
}
function pule() {
  const h = $('hCue'); h.querySelectorAll('select').forEach(pastillas); if ($('mF')) diasP($('mF'));
  h.querySelectorAll('.ca>input[inputmode=decimal]').forEach((i) => { const s = document.createElement('span'); s.className = 'mto_'; s.dataset.m = 'S/'; i.before(s); s.append(i); });
  h.querySelectorAll('form:last-child>button.p.an:last-child').forEach((b) => { const d = document.createElement('div'); d.className = 'pie_'; b.before(d); d.innerHTML = '<button type="button" class="p no_">Cancelar</button>'; d.firstChild.onclick = () => $('hX').click(); d.prepend(b); });
  const c = h.querySelector('#nC'); if (c) c.onchange = () => { $('nM').parentNode.dataset.m = c.value === 'USD' ? 'US$' : 'S/'; };
  const f = h.querySelector('.cq'); if (f) { const e = f.parentNode.querySelector('input[type=date]'), y = () => f.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.fq === e.value)); f.onclick = (x) => { const b = x.target.closest('button'); if (b) { e.value = b.dataset.fq; y(); } }; e.addEventListener('change', y); y(); }
}
/* Días a un toque para no abrir el calendario. */
function diasQ() { const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return iso_(x); }, l = (8 - new Date().getDay()) % 7 || 7; return `<div class="cq" role="group" aria-label="Día rápido">${[['Hoy', 0], ['Mañana', 1], ...(l > 1 ? [['Lunes', l]] : []), ['En 7 días', 7]].filter((x, i, A) => A.findIndex((y) => y[1] === x[1]) === i).map(([t, n]) => `<button type="button" data-fq="${d(n)}">${t}</button>`).join('')}</div>`; }
const iso_ = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
function cierra(v = '') {
  const f = $('hCue').querySelector('form'), g = v === null && sucia && !elige && !pideP && f && /^f(Mov|Fij|Tar|Pla|Meta|Nue|Pre|Cua|Div|Hue|Abo)$/.test(f.id) && { s: sec, t: $('hTit').textContent, n: [...$('hCue').childNodes], d: { ...$('hoja').dataset } }; sucia = 0;
  if (g) setTimeout(() => avisa('Cerraste sin guardar.', () => { if (sec !== g.s) va(g.s); $('hCue').replaceChildren(...g.n); $('hTit').textContent = g.t; delete $('hoja').dataset.tipo; Object.assign($('hoja').dataset, g.d); $('hoja').hidden = $('velo').hidden = false; sucia = 1; return true; }, 'Recuperar'));
  if (v === null) pideP = null; $('hoja').hidden = $('velo').hidden = true; const e = elige; elige = null; if (e) e(v); try { foco0 && foco0.focus({ preventScroll: true }); } catch (x) {} }
function avisa(t, deshace, bo = 'Deshacer') { const p = $('pan'), b = p.querySelector('button'); p.querySelector('span').textContent = t; b.hidden = !deshace; b.textContent = bo; b.onclick = async () => { p.hidden = true; if (await deshace() !== true) avisa('Listo, lo deshice.'); }; p.style.paddingRight = deshace ? '' : '16px'; p.hidden = false; clearTimeout(tPan); tPan = setTimeout(() => { p.hidden = true; }, deshace ? 7000 : 3600); }
const bt = (a, i, t) => `<button type="button" data-act="${a}"><i style="--c:${TI[i] || '#7db4ff'}">${ic(i)}</i><span>${t}</span></button>`;
const MASG = {
  hoy: ['Para tu día', 'h', [['tarea', 'ok', 'Tarea'], ['recordatorio', 'campana', 'Aviso'], ['habito', 'fuego', 'Hábito'], ['plantillas', 'copia', 'Plantilla']]],
  agenda: ['En tu agenda', 'a', [['evento', 'agenda', 'Evento'], ['hueco', 'busca', 'Hueco'], ['fecha', 'estrella', 'Fecha']]],
  dinero: ['De tu dinero', 'd', [['gasto', 'out', 'Gasto'], ['ingreso', 'in', 'Ingreso'], ['voucher', 'vou', 'Voucher'], ['transferir', 'tr', 'Transferir'], ['divide', 'per', 'Dividir'], ['meta', 'meta', 'Meta'], ['presu', 'gra', 'Presupuesto']]],
  deudas: ['De tus deudas', 'v', [['deuda', 'credi', 'Deuda'], ['porpagar', 'agenda', 'Por pagar'], ['cobro', 'per', 'Me deben']]]
};
const hojaMas = () => { const a = { caja: 'dinero', analisis: 'dinero', credi: 'deudas' }[sec] || (MASG[sec] ? sec : 'hoy'), g = (k, p) => { const [t, c, L] = MASG[k]; return `<section class="mg ${p ? 'pri' : ''}" data-t="${c}"><h3>${t}</h3><div>${L.map(([x, i, n]) => `<button type="button" data-act="${x}"><i>${ic(i)}</i><span>${n}</span></button>`).join('')}</div></section>`; }; hoja('Agregar', g(a, 1) + Object.keys(MASG).filter((k) => k !== a).map((k) => g(k)).join(''), MASG[a][1]); };
const op = (a, i, t, s) => `<button type="button" class="op" data-act="${a}">${ic(i)}<span>${t}<small>${s}</small></span></button>`;
function hojaCuenta() {
  const s = app('caja')?.sesion(); if (s) return hoja('Mi cuenta', `<p>Entraste con ${esc(s.email)}. MANDO guarda sus datos aparte de CAJA, FOCO y CrediCero.</p><p id="msg" role="status"></p><button type="button" class="p an" data-act="salir">Cerrar sesión en MANDO</button>`);
  const m = [lee('caja-supa', 0)?.email, lee('foco-supa', 0)?.email, lee('consejero_cuenta', 0)?.correo].find(Boolean) || '';
  hoja('Entrar', `<p>Usa el correo y la clave de CAJA, FOCO y CrediCero. La primera vez copio tus datos aquí, y tus otras apps no cambian.</p><form id="fCta"><label class="ca">Correo<input id="cM" type="email" autocomplete="username" value="${esc(m)}" required></label><label class="ca">Clave<input id="cK" type="password" autocomplete="current-password" minlength="6" required></label><p id="msg" role="status"></p><button class="p o an">Entrar</button></form>`);
}

/* ---------- la nube de MANDO ---------- */
const URL_ = 'https://cuwrdlynglhyoidmawcb.supabase.co', KEY = 'sb_publishable_oi7snQPD1YRKYwihnx2DHw_9RfXulA2';
async function nube(m, r, b, tok, h = {}) {
  let q; try { q = await fetch(URL_ + r, { method: m, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}), ...h }, body: b === undefined ? undefined : JSON.stringify(b) }); } catch (e) { throw Object.assign(new Error('red'), { s: 0 }); }
  const t = await q.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!q.ok) throw Object.assign(new Error('nube'), { s: q.status, c: (j && (j.error_code || j.code)) || '' }); return j;
}
const clave = (email, password) => nube('POST', '/auth/v1/token?grant_type=password', { email, password });
async function entra(correo, k) {
  const di = (t) => { if ($('msg')) $('msg').textContent = t; };
  di('Entrando…'); const j = await clave(correo, k); di('Copiando tus datos…'); await copiaLocal(true); await nube('POST', '/rest/v1/rpc/nido_traer', {}, j.access_token);
  di('Preparando Dinero…'); await app('caja').entra(j); di('Preparando Agenda…'); await app('foco').entra(await clave(correo, k)); di('Preparando Deudas…'); await app('credi').entra(correo, k);
  pon('mando-fondo', 1); pon('nido-ya', 1); await Promise.all(['caja', 'foco'].map(recarga)); app('credi').empieza(); app('caja').pinta(); cierra(); va('hoy'); avisa('Listo, aquí está todo.'); luegoAv();
}
async function sale() {
  await avOff(); try { await app('credi').sale?.(); } catch (e) {}
  for (const k of Object.keys(localStorage)) if (/^nido[:-]|^mando-(cero|fiesta|racha|lleno|copia)$/.test(k)) localStorage.removeItem(k);
  try { indexedDB.deleteDatabase('nido:caja-fotos'); } catch (e) {} location.reload();
}
/* Copia lo que hay en este equipo. soloSueltas: solo las apps que aún no usan cuenta. */
async function copiaLocal(soloSueltas) {
  let n = 0; const K = { caja: ['caja-supa', ['caja-v5', 'caja-libro', 'caja-sel', 'caja-avisos-pref']], foco: ['foco-supa', ['foco-v1', 'foco-name', 'foco-stats', 'foco-lvl', 'foco-badges']], credi: ['consejero_cuenta', ['consejero_v1']] }, con = [];
  for (const p of PARTES) {
    const [s, L] = K[p]; if (localStorage.getItem(s)) { con.push(NOM[p]); continue; } const v = localStorage.getItem(L[0]); if (!v || localStorage.getItem('nido:' + L[0]) && soloSueltas && lee('nido-ya', 0)) continue;
    if (p === 'credi') { const e = lee(L[0]); if (!e || e.ejemplo) continue; delete e.cta; app('credi').pone(JSON.stringify(e)); n++; continue; }
    F[p].contentWindow.APP = null; L.forEach((k) => { const x = localStorage.getItem(k); if (x != null) localStorage.setItem('nido:' + k, x); }); await recarga(p); n++;
  }
  await copiaFotos().catch(() => {}); return { n, con };
}
async function copiaFotos() {
  if (!indexedDB.databases || !(await indexedDB.databases()).some((d) => d.name === 'caja-fotos')) return;
  const abre = (n) => new Promise((ok, no) => { const r = indexedDB.open(n); r.onsuccess = () => ok(r.result); r.onerror = no; }), A = await abre('caja-fotos'), B = await abre('nido:caja-fotos');
  try { if (![A, B].every((d) => d.objectStoreNames.contains('fotos'))) return; const L = await new Promise((ok, no) => { const l = [], r = A.transaction('fotos').objectStore('fotos').openCursor(); r.onsuccess = () => { const c = r.result; c ? (l.push([c.key, c.value]), c.continue()) : ok(l); }; r.onerror = no; });
    await new Promise((ok, no) => { const t = B.transaction('fotos', 'readwrite'), s = t.objectStore('fotos'); L.forEach(([k, v]) => s.keyPath ? s.put(v) : s.put(v, k)); t.oncomplete = ok; t.onerror = no; }); } finally { A.close(); B.close(); }
}

/* ---------- avisos con la app cerrada ---------- */
let tAv = 0, huAv = ''; const PREF = () => ({ caja: true, credi: true, foco: true, ...lee('nido-avisos', {}) });
const avOn = () => { const g = lee('mando-push', null), s = app('caja')?.sesion(); return !!(g && s && g.uid === s.uid && 'Notification' in window && Notification.permission === 'granted'); };
const luegoAv = () => { clearTimeout(tAv); tAv = setTimeout(() => subeAv().catch(() => {}), 5000); };
async function suscrip(crea) {
  const g = await Promise.race([navigator.serviceWorker.ready, new Promise((_, n) => setTimeout(() => n(new Error('sw')), 8000))]); const s = await g.pushManager.getSubscription(); if (s || !crea) return s;
  const { llave } = await nube('GET', '/functions/v1/gym-avisar'); return g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(llave.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) });
}
async function subeAv(fuerza) {
  if (!avOn()) return; const s = await suscrip(true), j = s.toJSON(), P = PREF(), ya = Date.now() / 1000 + 30, L = PARTES.filter((k) => P[k]).flatMap((k) => app(k)?.agenda() || []).concat(P.foco ? [0, 7].map((n) => { const f = mas_(hoyF(), (7 - new Date().getDay()) % 7 + n); return ['nido', Math.round(new Date(f + 'T19:00:00').getTime() / 1000), f, 'Tu resumen de la semana', 'Mira lo que lograste y lo que viene.']; }) : []).map((x) => x[0] === 'credi' && !verDeudas() ? [x[0], x[1], x[2], 'MANDO', 'Tienes algo pendiente. Ábrela para verlo.'] : x).filter((x) => x[1] > ya).sort((a, b) => a[1] - b[1]).slice(0, 150).map((x) => [x[1], String(x[0][0] + x[2]).slice(0, 20), String(x[3]).slice(0, 80), String(x[4] || '').slice(0, 200)]), h = s.endpoint + JSON.stringify(L);
  if (h === huAv && !fuerza) return; const u = app('caja').sesion().uid;
  await nube('POST', '/rest/v1/gym_avisos?on_conflict=user_id,endpoint', { user_id: u, endpoint: s.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, agenda: L }, await app('caja').token(), { Prefer: 'resolution=merge-duplicates,return=minimal' }); huAv = h;
}
async function avActiva() {
  if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone) return 'En iPhone primero instala MANDO: en Safari toca Compartir y «Agregar a inicio». Luego ábrela desde su ícono.';
  if (!('PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator)) return 'Este navegador no permite avisos. Prueba con Chrome.';
  const s = app('caja')?.sesion(); if (!s) return 'Primero entra con tu cuenta, en Más, Cuenta.'; const p = await Notification.requestPermission(); if (p === 'denied') return 'Los avisos están bloqueados. Ábrelos en los ajustes de tu celular, en Notificaciones.'; if (p !== 'granted') return 'Falta tu permiso. Toca otra vez y elige «Permitir».';
  try { pon('mando-push', { uid: s.uid }); await subeAv(true); return ''; } catch (e) { pon('mando-push', null); return e.s === 0 ? 'No hay internet. Prueba cuando tengas señal.' : 'Tu equipo no dejó activarlos. Prueba otra vez en un momento.'; }
}
async function avOff() { const s = 'serviceWorker' in navigator && 'PushManager' in window && lee('mando-push', null) ? await suscrip(false).catch(() => null) : null; pon('mando-push', null); huAv = ''; if (!s) return; try { const c = app('caja'); await nube('DELETE', `/rest/v1/gym_avisos?user_id=eq.${c.sesion().uid}&endpoint=eq.${encodeURIComponent(s.endpoint)}`, undefined, await c.token()); } catch (e) {} await s.unsubscribe().catch(() => {}); }
async function avPrueba() { try { await subeAv(true); const s = await suscrip(false); await nube('POST', '/functions/v1/gym-avisar', { endpoint: s.endpoint, app: 'nido' }, await app('caja').token()); return 'Te mandé uno de prueba. Llega en unos segundos.'; } catch (e) { return e.s === 429 ? 'Espera unos segundos y prueba otra vez.' : 'No se pudo enviar. Apágalos y actívalos otra vez.'; } }
function hojaAvisos(n) {
  const P = PREF(), on = avOn(), c = (k, t, s) => `<label class="op"><span>${t}<small>${s}</small></span><input type="checkbox" data-av="${k}" ${P[k] ? 'checked' : ''}></label>`;
  hoja('Avisos', `<p>${on ? 'Activos en este equipo.' : 'Llegan a tu celular aunque MANDO esté cerrada.'}</p>${c('caja', 'Dinero', 'Pagos fijos y anotar tus gastos')}${c('credi', 'Deudas', 'Un día antes, el día que vence y si se pasó')}${c('foco', 'Agenda', 'Tareas, eventos y fechas')}<p id="msg" role="status">${typeof n === 'string' ? esc(n) : ''}</p>${on ? '<button type="button" class="p o an" data-act="avPrueba">Enviar una prueba</button><button type="button" class="p an" data-act="avOff">Apagar</button>' : '<button type="button" class="p o an" data-act="avOn">Activar avisos</button>'}`);
}

/* ---------- toques ---------- */
let instala = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instala = e; pintaTop(); });
const CAJA_A = ['gasto', 'ingreso', 'voucher', 'transferir'];
async function haz(a, b) {
  yaVa();
  if (a === 'cara') return giraCara(b.dataset.k); if (a === 'sorteo') return hojaSorteo(); if (a === 'otrapru') { const t = pruE(); pon('mando-prueba', { ...t, i: t.i + 1, r: null }); return pinta('dj_', pruebaH()); }
  if (a === 'meta') return hojaMeta(); if (a === 'presu') return hojaPresu(); if (a === 'metaquita') { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Toca otra vez para eliminarla'; return; } const c = app('caja'), x = c.metas().find((y) => y.id === b.dataset.id); cierra(); await c.quitaMeta(x.id); junta(); return avisa('Meta eliminada.', async () => { await c.ponMeta(x); junta(); }); }
  if (a === 'plantillas') return app('foco').plantillas ? hojaPlants() : avisa('Cierra y abre MANDO para terminar de actualizar.'); if (a === 'plnueva') return hojaPlantEd(''); if (a === 'pldia') return hojaPlantEd('', { n: '', L: app('foco').deDia(diaAg()) }); if (a === 'pleje') return hojaPlantEd('', PLEJ[+b.dataset.n]); if (a === 'pledita') return hojaPlantEd(b.dataset.id); if (a === 'plusa') return hojaPlantUsa(b.dataset.id); if (a === 'plquita') return quitaPlant(b); if (a === 'semana') { semA = new Date().getDay() === 1 ? 1 : 0; pon('mando-semana', domK()); return va('semana'); } if (a === 'calen') { cierra(); return irCalen(); } if (a === 'vence') return hojaVence(); if (a === 'fijonuevo') return hojaFijo(); if (a === 'hueco') return hojaHueco(); if (a === 'preg') return hojaPreg(); if (a === 'imagen') return hojaImagen(); if (a === 'imabaja') return sacaImagen(); if (a === 'imaenvia') return sacaImagen(1);
  if (a === 'repite') { const c = app('caja'), x = c.crudo(b.dataset.id); cierra(); if (!x) return; const id = await c.anota(x); junta(); return avisa(`${x.t}, ${c.fmt(x.m, x.mon)}. Anotado hoy.`, async () => { await c.quita(id); junta(); }); }
  if (a === 'arma') return hojaArma(); if (a === 'cierre') return hojaCierre(); if (a === 'comparte') return comparte(); if (a === 'dicta') return dicta(); if (a === 'entro') { nMov = 5; return va('dinero'); } if (a === 'listanueva') return flota('foco', (c) => c.nueva.lista()); if (a === 'fecha') { cierra(); return flota('foco', (c) => c.nueva.fecha()); }; if (a === 'hueco') return hojaTarea(b.dataset.h);
  if (a === 'enfoque') { const A = app('foco').estado(), x = cosas(hoyF()).find((y) => y.tarea && !y.done && y.s <= A.min && y.e > A.min); return flota('foco', (c) => c.foco(x ? x.id : '')); } if (a === 'ojo') { pon('nido-ojo', oc() ? 0 : 1); tapa(); return pintaHoy(); }
  if (a === 'gasto' || a === 'ingreso' || a === 'transferir') return hojaMovNuevo({ gasto: 'out', ingreso: 'in', transferir: 'tr' }[a]);
  if (a === 'voucher') { cierra(); va('caja', 'chat'); return app('caja').accion('voucher'); }
  if (a === 'tarea') return hojaTarea(); if (a === 'masmov') { nMov += 25; return pintaHoy(); }
  if (['pago', 'deuda', 'porpagar', 'cobro'].includes(a)) { cierra(); return conDeudas(() => flota('credi', (c) => c.nueva[{ pago: 'pago', deuda: 'deuda', porpagar: 'cuenta', cobro: 'cobro' }[a]]())); }
  if (['evento', 'recordatorio', 'habito'].includes(a)) { cierra(); return flota('foco', (c) => a === 'habito' ? c.nueva.habito() : a === 'evento' ? c.nueva.evento(diaAg()) : c.nueva.recordatorio()); }
  if (a === 'movcomp') { cierra(); return abreFlo('comparte:' + b.dataset.id); }
  if (a === 'fijas') return hojaFija(); if (a === 'fija') { const c = app('caja'), x = c.estado().cuentas.find((y) => y.id === b.dataset.id); cierra(); if (!x) return; cta = x.id; await c.ponFija(x.id); junta(); navigator.vibrate?.(8); return avisa(`${x.nombre} es tu cuenta fijada.`); }
  if (a === 'movedita') { cierra(); return abreFlo('movedita:' + b.dataset.id); } if (a === 'movquita') { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Confirmar'; b.classList.add('r'); return; } cierra(); await app('caja').quita(b.dataset.id); junta(); return avisa('Movimiento eliminado.'); }
  if (a === 'priv') return lee('nido-clave', null) ? conDeudas(hojaPriv) : hojaPriv();
  if (a === 'ponclave') { pideP = null; return hojaClave('pone'); } if (a === 'quitaclave') { pon('nido-clave', 0); return hojaPriv(); }
  if (a === 'sinclave') { const f = pideP; pideP = null; pon('nido-clave', 0); cierra(); return f && f(); }
  if (a === 'olvide') { const s = app('caja')?.sesion(); return hoja('Olvidé mi clave', s ? `<p>Escribe la contraseña de tu cuenta (${esc(s.email)}) y eliges otra clave.</p><form id="fOlv"><label class="ca">Contraseña<input id="oK" type="password" autocomplete="current-password" required></label><p id="msg" role="status"></p><button class="p o an">Seguir</button></form>` : '<p>Sin cuenta no hay cómo comprobar que eres tú. Puedes vaciar MANDO en este equipo y empezar de nuevo. Se pierde lo anotado aquí.</p><p id="msg" role="status"></p><button type="button" class="p an" data-act="salir">Vaciar MANDO</button>'); }
  if (a === 'actualiza') return actualiza(); if (a === 'cuadra') return hojaCuadra(); if (a === 'tc') return hojaTC(); if (a === 'divide') return hojaDivide(); if (a === 'copia') return conDeudas(hojaCopia); if (a === 'copiabaja') return sacaCopia(); if (a === 'copiaenvia') return sacaCopia(true); if (a === 'copiapone') return recupera(b); if (a === 'copiaya') return copiaYa(b); if (a === 'singasto') { const h = hoyF(); pon('mando-cero', [...sinGasto().filter((x) => x !== h), h].slice(-400)); if (b) festeja(b); junta(); return avisa('Listo, hoy cuenta como día sin gastos.', async () => { pon('mando-cero', sinGasto().filter((x) => x !== h)); junta(); }); } if (a === 'cuentanueva') { pon('nido-ya', 1); return hojaCuentaNueva(); }
  if (a === 'cuenta') return hojaCuenta(); if (a === 'avisos') return hojaAvisos(); if (a === 'mFoco') return flota('foco', (c) => c.mas());
  if (a === 'instalar') { cierra(); const i = instala; instala = null; return i ? i.prompt() : avisa('Ya está instalada, o instálala desde el menú de tu navegador.'); }
  if (a === 'cero') { pon('nido-ya', 1); return pintaHoy(); }
  if (a === 'local') { b.disabled = true; b.textContent = 'Copiando…'; const { n, con } = await copiaLocal(); if (!n) { b.disabled = false; b.textContent = 'Copiar lo de este equipo, sin cuenta'; return con.length ? hojaCuenta() : avisa('No encontré datos en este equipo.'); } pon('nido-ya', 1); junta(); return avisa(con.length ? `Copié lo de este equipo. Lo de ${con.join(' y ')} está en tu cuenta: entra para traerlo.` : 'Listo, copié tus datos.'); }
  if (a === 'salir') { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Toca otra vez para salir'; $('msg').textContent = 'MANDO se vacía en este equipo. Lo guardado en la nube vuelve cuando entres.'; return; } b.disabled = true; return sale(); }
  const di = (t) => { if ($('msg')) $('msg').textContent = t; };
  if (a === 'avOn') { di('Activando…'); const m = await avActiva(); if (m) return di(m); hojaAvisos('Activados.'); return di(await avPrueba()); } if (a === 'avPrueba') { di('Enviando…'); return di(await avPrueba()); } if (a === 'avOff') { di('Apagando…'); await avOff(); return hojaAvisos('Apagados en este equipo.'); }
}
async function pagar(i) {
  const x = P_[i], c = app('caja'); if (!x) return;
  if (x.de === 'caja') { await c.pagaFijo(x.id); junta(); return avisa(`${x.t}: ${x.tipo === 'in' ? 'ya entró' : 'pagado'}.`); }
  if (!$('hoja').hidden) cierra(); app('credi').paga(x); junta();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) { if (e.target === $('velo')) cierra(null); return; } const d = b.dataset;
  if (b.id === 'hX') return cierra(null); if (d.cta !== undefined) return cierra(d.cta || ''); if (d.sec) return irA(d.sec); if (d.sub) return va(sec, d.sub); if (d.mas) { if (largo) return void (largo = 0); return hojaMas(); } if (d.act) return void haz(d.act, b);
  if (d.tab) return ponTab(b.parentNode.dataset.k, d.tab); if (d.fil !== undefined) { filM = d.fil; filC = ''; nMov = 5; navigator.vibrate?.(6); return pintaHoy(); } if (d.filc) { filC = d.filc; filM = ''; nMov = 15; ponTab('din', 'mov', 1); pintaHoy(); return $('d3').scrollIntoView({ block: 'center', behavior: ANIM.matches ? 'auto' : 'smooth' }); } if (d.abona !== undefined) { const [q, ...r] = d.abona.split(':'); return hojaAbono(q, r.join(':')); } if (d.listo) { const f = app('credi').quitaCobro(d.listo); junta(); return f && avisa('Quitado de la lista.', () => { f(); junta(); }); }
  if (d.ir) { const [k, v] = d.ir.split('/'); return va(k, v); } if (d.pagar) { if (Date.now() - tPag < 900) return; tPag = Date.now(); return void pagar(+d.pagar); } if (d.dest) { destino = d.dest; return verDest(); }
  if (d.prueba) return prueba(+d.prueba, b); if (d.copid) return copiaDeNube(d.copid, b);
  if (d.hecha) { if (!b.classList.contains('ok')) { b.classList.add('ok'); festeja(b); } const q = app('foco').estado().hoy.length; return void ratito(120).then(() => app('foco').hecha(d.hecha)).then(junta).then(() => { if (q === 1 && !app('foco').estado().hoy.length) chispas(innerWidth / 2, innerHeight * .35, 60, 240); }).then(() => d.precio || avisa('Tarea hecha.', async () => { await app('foco').hecha(d.hecha); junta(); })); } if (d.hab && b.getAttribute('aria-pressed') !== 'true') festeja(b); if (d.hab) return void app('foco').habito(d.hab, d.hd).then(junta).then(() => d.cie && hojaCierre()); if (d.flo) { const c = /^(deuda|cuenta|cobro):/.test(d.flo); return c ? conDeudas(() => abreFlo(d.flo)) : abreFlo(d.flo); } if (d.mov) return hojaMov(d.mov); if (d.fd) { if (b.closest('#da')) { ponTab('din', 'fut', 1); $('curva').scrollIntoView({ block: 'center', behavior: ANIM.matches ? 'auto' : 'smooth' }); } return ponFd(d.fd); } if (d.ana) { anaM = d.ana; return pintaHoy(); } if (d.anac) { anaC = d.anac; return pintaHoy(); } if (d.paso) { paso = +d.paso; return hojaArma(); } if (d.tec) return tecla(d.tec); 
  
  if (d.cal || d.cm) { if (d.cm) { calM = +d.cm ? Math.max(-24, Math.min(12, calM + +d.cm)) : 0; calD = ''; } else calD = d.cal; return pinta('dk', calendario()); }
  if (b.id === 'bBus') return va('busca'); if (b.id === 'bMas') return va('mas'); if (b.id === 'bIns') return void haz('instalar'); if (b.id === 'bAtr') return vuelveA(); if (d.radar) return void radSi(+d.radar); if (d.radno) return radNo(+d.radno); if (d.preg) return responde(pregunta(d.preg), d.preg); if (d.hud) { hueD = +d.hud; return hojaHueco(); } if (d.hut) { hueT = d.hut; return hojaHueco(); } if (d.hue) { hueE = d.hue; return document.querySelectorAll('[data-hue]').forEach((x) => x.setAttribute('aria-pressed', x === b)); } if (d.pal) { colorea(d.pal); pon('nido-estilo', estilo); return pintaMas(); } if (d.sim) return hojaSim(); if (d.meta) return hojaMeta(d.meta); if (d.aho) { $('aM').value = d.aho; return $('aM').focus(); } if (d.semana) { semA = +d.semana; return pintaHoy(); } if (d.cobra) return conDeudas(() => flota('credi', (c) => c.cobrale(d.cobra))); if (d.ata) { const [t, m, c] = JSON.parse(d.ata); $('mT').value = t; $('mM').value = m; $('mC').value = c; $('msg').textContent = ''; sim(); return vivo(); }
});
let tPag = 0;
/* Un segundo toque muy seguido no anota dos veces. */
document.addEventListener('submit', (e) => { e.preventDefault(); if ($('hoja').hidden && $('hoja').contains(e.target)) return; if (e.target.id === 'frase') return void frase(); if (e.target.id === 'fApa') return void aparta(); if (e.target.id === 'fPla') return void guardaPlant(); if (e.target.id === 'fTC') return void guardaTC(); if (e.target.id === 'fAbo') return void guardaAbono(); if (e.target.id === 'fPlu') return void cargaPlant(e.target.dataset.id); if (e.target.id === 'fFij') return void guardaFijo(); if (e.target.id === 'fHue') return void guardaHueco(); if (e.target.id === 'fArm') return void reagenda([...e.target.querySelectorAll('.fi')].filter((x) => x.querySelector('[data-id]').checked).map((x) => ({ id: x.querySelector('[data-id]').dataset.id, f: hoyF(), h: x.querySelector('[type=time]').value })), 'Tu día quedó armado.'); if (e.target.id === 'fCie') return void reagenda([...e.target.querySelectorAll('[data-id]:checked')].map((x) => ({ id: x.dataset.id, f: mas_(hoyF(), 1), h: '' })), 'Listo, pasaron a mañana.'); if (e.target.id === 'fMov') return void guardaMov(); if (e.target.id === 'fCua') return void guardaCuadra(); if (e.target.id === 'fDiv') return void guardaDivide(); if (e.target.id === 'fMeta') return void guardaMeta(); if (e.target.id === 'fPre') return void guardaPresu(); if (e.target.id === 'fAho') return void ahorra(e.target.dataset.id, +(e.submitter?.dataset.s || 1)); if (e.target.id === 'fNue') { const n = $('nN').value.trim(); if (!n) return; const m = +$('nM').value || 0, c = $('nC').value; return void app('caja').creaCuenta(n, m, c).then((ok) => { if (!ok) return void ($('msg').textContent = 'Ya tienes una cuenta con ese nombre.'); cierra(); junta(); avisa(`Cuenta ${n} creada.`); }); } if (e.target.id === 'fTar') { const t = $('tT').value.trim(), m = +$('tM').value || 0; if (!t) return; const a = [t, Math.round(m * 100) / 100, $('tF').value, $('tH').value, $('tP').value.split('\n').map((x) => x.trim().slice(0, 120)).filter(Boolean).slice(0, 30)], fo = $('tFo').files[0]; cierra(); return void (fo ? app('caja').fotoNueva(fo).catch(() => { avisa('No pude abrir esa foto. Guardé la tarea sin ella.'); return ''; }) : Promise.resolve('')).then((k) => app('foco').aparta(...a, k)).then(() => { app('caja').pinta(); junta(); avisa('Tarea guardada.'); }); } if (e.target.id === 'fBus') return void $('bIn').blur(); if (e.target.id === 'fPin') return void clavePin(); if (e.target.id === 'fOlv') { clave(app('caja').sesion().email, $('oK').value).then(() => hojaClave('pone')).catch((x) => { $('msg').textContent = x.s === 0 ? 'No hay internet. Prueba otra vez.' : 'Esa contraseña no coincide.'; }); return; } if (e.target.id === 'fCta') { const b = e.target.querySelector('button'); b.disabled = true; entra($('cM').value.trim(), $('cK').value).catch((x) => { if ($('msg')) $('msg').textContent = x.s === 0 ? 'No hay internet. Prueba otra vez.' : x.s === 400 || x.codigo === 'invalid_credentials' ? 'El correo o la clave no coinciden.' : x.s === 429 ? 'Muchos intentos. Espera un minuto.' : 'No pude terminar. Toca Entrar otra vez.'; b.disabled = false; }); } });
document.addEventListener('input', (e) => { if (e.target.closest('#hoja')) sucia = 1; if (['uM', 'uC'].includes(e.target.id)) return void cuadra(); if (['vM', 'vP'].includes(e.target.id)) return void divide(); if (e.target.id === 'imM') return void dibujaMes(); if (e.target.id === 'copF') return void (e.target.files[0] && leeCopia(e.target.files[0])); if (['mM', 'mC', 'mH', 'mF'].includes(e.target.id)) vivo(); if (e.target.id === 'lleR') { lle = +e.target.value; return llegas(); } if (e.target.id === 'bIn') return pintaBusca(); if (['siM', 'siF'].includes(e.target.id)) return simula(); if (e.target.id === 'mC') return sim(); if (e.target.id === 'pVer') { pon('nido-verdeudas', e.target.checked); pintaHoy(); luegoAv(); } if (e.target.id === 'fIn') { destino = ''; verDest(); } if (e.target.dataset.av) { pon('nido-avisos', { ...PREF(), [e.target.dataset.av]: e.target.checked }); luegoAv(); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('hoja').hidden) cierra(null); if (e.key === 'Tab' && !$('hoja').hidden) { const L = [...$('hoja').querySelectorAll('button,input,select')], a = document.activeElement; if (e.shiftKey ? a === L[0] : a === L.at(-1)) { e.preventDefault(); (e.shiftKey ? L.at(-1) : L[0]).focus(); } } });

$('hoy').addEventListener('click', (e) => { const h = e.target.closest('.hero'); if (h && !e.target.closest('button')) h.querySelector('.pts')?.click(); });
/* ---------- mantener presionado el + ---------- */
let largo = 0, tLar = 0; const DIR = { agenda: ['evento', 'Evento'], dinero: ['gasto', 'Gasto'], caja: ['gasto', 'Gasto'], analisis: ['gasto', 'Gasto'], deudas: ['deuda', 'Deuda'], credi: ['deuda', 'Deuda'] }, dir = () => DIR[sec] || ['tarea', 'Tarea'];
$('nav').addEventListener('pointerdown', (e) => { const b = e.target.closest('.mas'); largo = 0; clearTimeout(tLar); if (b) tLar = setTimeout(() => { largo = 1; navigator.vibrate?.(18); void haz(dir()[0], b); setTimeout(() => { largo = 0; }, 900); }, 450); });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('nav').addEventListener(t, () => clearTimeout(tLar)); $('nav').addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- arranque ---------- */
$('bAtr').innerHTML = ic('atras'); $('bBus').innerHTML = ic('busca'); $('bMas').innerHTML = ic('puntos'); $('bIns').innerHTML = ic('copia'); $('bMic').innerHTML = ic('mic'); $('bEnv').innerHTML = ic('sube'); $('hX').innerHTML = ic('x');
estilo = PALS[lee('nido-estilo', '')] ? lee('nido-estilo', '') : 'pantallas'; colorea(estilo);
/* Ocultar montos tambien dentro de las tres partes: solo cambia lo que se ve, nunca el dato. */
const RM = /((?:S\/|US\$|\$)[\s\u00a0]*[−-]?)(\d[\d.,]*\d|\d)/g, TM = /^\s*[+−-]?\s*(?:S\/|US\$|\$)?\s*[+−-]?\s*\d[\d,]*(?:\.\d+)?\s*(?:mil|k|M)?\s*$/, CM = /^\s*[+−-]?\s*(?:S\/|US\$|\$)\s*[+−-]?\s*[\d,]+(?:\.\d+)?\s*$/, tapas = new Map();
function tapaN(n) {
  const e = n.parentElement, t = n.data; if (!e || !/\d/.test(t) || /^(SCRIPT|STYLE|TEXTAREA|OPTION|X-M)$/.test(e.tagName) || e.closest('x-m')) return; const d = n.ownerDocument;
  let si = /^\s*[+−-]?\s*(\d{1,3}(,\d{3})*\.\d\d|\.\d\d|\d{1,3}(,\d{3})+)\s*$/.test(t); if (!si && TM.test(t) && !/\$|S\//.test(t)) for (let x = e, i = 0; x && i < 3 && !si; x = x.parentElement, i++) { const c = x.textContent; if (c.length > 30) break; si = CM.test(c); }
  if (e.namespaceURI !== 'http://www.w3.org/1999/xhtml') { const v = t.trim().replace(/,/g, ''); if (si || /(S\/|\$)\s*[−-]?\d/.test(t) || (/^[−-]?\d+(\.\d+)?\s*(mil|M|k)?$/.test(v) && !(/^\d{1,2}$/.test(v) || /^(19|20)\d\d$/.test(v)))) e.setAttribute('data-xm', ''); return; }
  if (si) { const x = d.createElement('x-m'); n.replaceWith(x); x.append(n); return; }
  RM.lastIndex = 0; if (!RM.test(t)) return; RM.lastIndex = 0; const f = d.createDocumentFragment(); let i = 0, m; while ((m = RM.exec(t))) { f.append(t.slice(i, m.index) + m[1]); const x = d.createElement('x-m'); x.textContent = m[2]; f.append(x); i = m.index + m[0].length; } if (i < t.length) f.append(t.slice(i));
  if (/flex|grid/.test(d.defaultView.getComputedStyle(e).display)) { const y = d.createElement('x-t'); y.append(f); n.replaceWith(y); } else n.replaceWith(f);
}
function tapaE(r) { if (r.nodeType === 3) return tapaN(r); if (r.nodeType !== 1) return; const w = r.ownerDocument.createTreeWalker(r, 4), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(tapaN); }
function tapaD(d, raiz) {
  if (!d || !raiz) return; const si = oc(); d.documentElement.toggleAttribute('data-ojo', si); const v = tapas.get(raiz); if (!si) { if (v) { v.disconnect(); tapas.delete(raiz); } return; } if (v) return;
  if (!d.getElementById('xmE')) { const s = d.createElement('style'); s.id = 'xmE'; s.textContent = '[data-ojo] x-m{-webkit-text-security:disc;letter-spacing:.02em}[data-ojo] [data-xm]{fill:transparent!important}[data-ojo] main input[inputmode=decimal]:not(:focus,dialog *){-webkit-text-security:disc}[data-ojo] main input[inputmode=decimal]:not(:focus,dialog *)::placeholder{color:transparent!important}'; d.head.append(s); }
  tapaE(raiz); const o = new (d.defaultView.MutationObserver)((L) => L.forEach((m) => { if (m.type === 'characterData') { if (m.target.isConnected) tapaN(m.target); } else m.addedNodes.forEach((n) => { if (n.isConnected) tapaE(n); }); })); o.observe(raiz, { childList: true, subtree: true, characterData: true }); tapas.set(raiz, o);
}
function tapa() { PARTES.forEach((k) => { try { const d = F[k].contentDocument; if (d.URL !== 'about:blank') tapaD(d, d.body); } catch (e) {} }); tapaD(document, $('hoja')); tapaD(document, $('pan')); }
PARTES.forEach((k) => { const f = document.createElement('iframe'); f.title = NOM[k]; f.allow = 'camera; microphone; clipboard-write; web-share'; f.addEventListener('load', () => colorea(estilo)); f.addEventListener('load', tapa); f.addEventListener('load', () => lista(k).then(() => { if (mEst === k) { marcos(); app(k).vista(vistaDe(sec)); } junta(); if (k === 'credi') app('caja')?.pinta(); }).catch(() => {})); F[k] = f; $('partes').append(f); });
const h0 = location.hash.slice(1), q0 = new URLSearchParams(location.search), a0 = q0.get('a'), abreP = (k) => { if (!F[k].getAttribute('src')) { F[k].src = k + '/index.html'; vigila(k, 1); } };
const reciente = (() => { try { const x = sessionStorage.getItem('mando-nueva'); sessionStorage.removeItem('mando-nueva'); return !!x; } catch (e) { return false; } })();
/* Si la versión nueva entra justo cuando una parte está abriendo, el navegador la deja en blanco: se vuelve a abrir sola. */
function vigila(k, n) { setTimeout(() => { let u = ''; try { u = F[k].contentWindow.location.href; } catch (e) {} if (u !== 'about:blank') return; F[k].src = k + '/index.html?r=' + n; if (n < 4) vigila(k, n + 1); }, (reciente ? 1500 : navigator.serviceWorker?.controller ? 3000 : 9000) * n); }
if (a0 || q0.has('share')) try { history.replaceState(null, '', location.pathname); } catch (e) {}
va(['agenda', 'dinero'].includes(h0) ? h0 : 'hoy');
if (sec === 'hoy' && !a0 && !q0.has('share') && lee('mando-lleno', 0)) { let ya = 0; const resto = () => { if (!ya) { ya = 1; abreP('caja'); setTimeout(() => abreP('credi'), 60); } }; abreP('foco'); lista('foco').then(() => requestAnimationFrame(() => setTimeout(resto, 0)), resto); setTimeout(resto, 1500); document.addEventListener('pointerdown', resto, { once: true, capture: true }); } else PARTES.forEach(abreP);
/* Lo que compartes desde Yape o la galería, y los atajos del ícono. */
if (q0.has('share')) lista('caja').then(() => { va('caja', 'chat'); return app('caja').comparte(); }).catch(() => {});
else if (['gasto', 'ingreso', 'voucher', 'tarea'].includes(a0)) Promise.all(PARTES.map(lista)).then(() => a0 === 'tarea' ? 0 : espera(() => app('caja').estado().cuentas.length, 6000).catch(() => 0)).then(() => { if (!vacia()) haz(a0); }).catch(() => {});
setInterval(() => { if (!document.hidden && !flo && sec === 'hoy') { pintaHoy(); pintaTop(); } }, 30000); document.addEventListener('visibilitychange', () => { if (document.hidden) { subeAv().catch(() => {}); if (lee('nido-clave', null)) cierraDeudas(); } else junta(); });
/* Versión nueva: se baja callada y entra sola. Si no has tocado nada, se aplica al instante; si estás usando la app, te avisa y entra al salir. */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const S = navigator.serviceWorker, habia = S.controller; let lista_ = false, yendo = false;
  const libre = () => !flo && $('hoja').hidden && !$('fIn').value, quieto = () => !!navigator.userActivation && !navigator.userActivation.hasBeenActive, entra = () => { if (yendo) return; yendo = true; try { sessionStorage.setItem('mando-nueva', '1'); } catch (e) {} location.reload(); };
  const mira = () => { if (!lista_ || yendo) return; if (act.pedido || libre() && (document.hidden || quieto())) entra(); };
  S.addEventListener('controllerchange', () => { if (!habia && !act.pedido) return; lista_ = true; mira(); if (!yendo) { avisa('Hay una versión nueva.', async () => { entra(); return true; }, 'Actualizar'); clearTimeout(tPan); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(() => { if (document.hidden) mira(); }, 800); });
  const revisa = (r) => { if (r.waiting) r.waiting.postMessage('ya'); r.update().catch(() => {}); };
  Promise.race([Promise.all(PARTES.map(lista)), ratito(5000)]).catch(() => {}).then(() => S.register('sw.js', { updateViaCache: 'none' })).then((r) => {
    revisa(r); document.addEventListener('visibilitychange', () => { if (!document.hidden) revisa(r); }); setInterval(() => { if (!document.hidden) revisa(r); }, 1200000);
  }).catch(() => {});
}
})();

/* En Hoy el paisaje se apaga al bajar, para que mande el texto. */
{ let r = false; const baja = (y) => { const b = y > 70 || !document.getElementById('bAtr').hidden; if (b !== r) { r = b; document.body.toggleAttribute('data-baja', b); } }, oye = (d) => d.addEventListener('scroll', (e) => { const x = e.target; if (x === d || x.clientHeight > innerHeight * .4) baja(x === d ? d.scrollingElement?.scrollTop || 0 : x.scrollTop); }, { capture: true, passive: true });
  oye(document); const mira = () => document.querySelectorAll('#partes iframe').forEach((f) => { const d = f.contentDocument; if (d && d.body && !f._oye && d.URL !== 'about:blank') { f._oye = 1; oye(d); } }); new MutationObserver(mira).observe(document.getElementById('partes'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); mira(); const hija = () => !document.getElementById('bAtr').hidden, mide = () => { const f = document.querySelector('#partes.ve iframe.ve'), x = f ? f.contentDocument?.querySelector('main') : document.getElementById('hoy'); baja(hija() ? 999 : x?.scrollTop || 0); }; let tm = 0; new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(mide, 30); }).observe(document.body, { attributes: true, attributeFilter: ['data-sec'] }); new MutationObserver(mide).observe(document.getElementById('bAtr'), { attributes: true, attributeFilter: ['hidden'] }); }
