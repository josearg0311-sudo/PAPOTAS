/* NIDO: une Dinero (CAJA), Deudas (CrediCero) y Agenda (FOCO). Cada parte trabaja en su marco; aquí se juntan. */
(() => {
const $ = (i) => document.getElementById(i), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, pon = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const I = { hoy: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', caja: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.500h18M7 15h3"/>', credi: '<ellipse cx="12" cy="6.500" rx="7" ry="2.800"/><path d="M5 6.500v5c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-5M5 11.500v5c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-5"/>', foco: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>', mes: '<path d="M3 17c3 0 3-6 6-6s3 4 6 4 3-9 6-9"/><circle cx="9" cy="11" r="1.600"/><circle cx="15" cy="15" r="1.600"/>', todo: '<rect x="4" y="4" width="7" height="9" rx="2"/><rect x="13" y="4" width="7" height="5" rx="2"/><rect x="13" y="11" width="7" height="9" rx="2"/><rect x="4" y="15" width="7" height="5" rx="2"/>', candado: '<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', gra: '<path d="M5 20v-6M12 20V6M19 20v-9"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>', fuego: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1.500 2 2 2 .5-3-.5-5 1-8z"/>', estrella: '<path d="m12 4 2.400 5 5.600.700-4 3.900 1 5.400-5-2.700L7 19l1-5.400-4-3.900 5.600-.700z"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', busca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', ojo: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  out: '<path d="M7 17 17 7M9 7h8v8"/>', in: '<path d="M17 7 7 17M15 17H7V9"/>', vou: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', tr: '<path d="M4 9h15l-3.500-3.500M20 15H5l3.500 3.500"/>', ok: '<path d="m5 12.500 5 5L19 7"/>', reloj: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 3h5"/>', campana: '<path d="M6 17v-6a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', per: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20c1-4 4-6 7.500-6s6.500 2 7.500 6"/>', envia: '<path d="M12 19V5M6 11l6-6 6 6"/>', copia: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14"/>' };
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const NOM = { hoy: 'Hoy', mes: 'Tu mes', todo: 'Todo', busca: 'Buscar', caja: 'Dinero', credi: 'Deudas', foco: 'Agenda' }, PARTES = ['caja', 'credi', 'foco'];
const SUB = { caja: [['inicio', 'Cuentas'], ['movs', 'Historial'], ['vou', 'Vouchers'], ['ana', 'Análisis'], ['chat', 'Chat']], credi: [['hoy', 'Resumen'], ['debo', 'Yo debo'], ['medeben', 'Me deben'], ['plan', 'Plan'], ['pagos', 'Pagos'], ['tengo', 'Mis números']], foco: [['hoy', 'Mi día'], ['agenda', 'Calendario'], ['listas', 'Listas'], ['habitos', 'Hábitos'], ['fechas', 'Fechas']] };
const DE = { caja: 'inicio', credi: 'hoy', foco: 'hoy' }, F = {}, ve = { ...DE }; let sec = 'hoy', tP = 0, tPan = 0, elige = null, destino = '', cuentaYa = '';
const app = (k) => { try { const a = F[k] && F[k].contentWindow.APP; return a && a.lista() ? a : null; } catch (e) { return null; } };
const espera = (f, ms = 20000) => new Promise((ok, no) => { const t0 = Date.now(), v = () => { const r = f(); r ? ok(r) : Date.now() - t0 > ms ? no(new Error('tarda')) : setTimeout(v, 80); }; v(); });
const lista = (k) => espera(() => app(k));
const recarga = async (k) => { const w = F[k].contentWindow; try { delete w.APP; w.APP = null; } catch (e) {} F[k].src = k + '/index.html'; await lista(k); };

/* ---------- lo que las partes le cuentan a NIDO ---------- */
let enlaces = lee('nido-enlaces', []); const guardaE = () => pon('nido-enlaces', enlaces = enlaces.slice(-80));
const norma = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
let mide = false;
window.NIDO = {
  /* Lo que puedes gastar hoy nunca pasa de lo que necesitas para llegar al próximo mes. */
  tope: (v) => { if (mide || v <= 0 || !app('caja') || !app('credi') || !app('foco')) return v; mide = true; try { return Math.min(v, Math.max(0, ...[Math.min(...futuro().D.map((x) => x.v))])); } catch (e) { return v; } finally { mide = false; } },
  cambio: () => { clearTimeout(tP); tP = setTimeout(junta, 250); },
  tapa: (si) => { document.body.classList.toggle('tapa', si); if (si) $('pan').hidden = true; },
  cuotasMes: (fijos) => { const c = app('credi'), hoy = new Date(), fin = ymd(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)); let ta = 0; try { ta = app('foco').conMonto().filter((x) => x.mon === 'PEN' && x.f <= fin).reduce((a, x) => a + x.m, 0); } catch (e) {} if (!c) return ta; const n = new Set(fijos.map(norma)); try { return c.hastaFinDeMes().filter((x) => x.mon === 'PEN' && !n.has(norma(x.t))).reduce((a, x) => a + x.m, ta); } catch (e) { return ta; } },
  norma, async tareaPagada(o) { const x = await alGasto({ tipo: 'out', t: o.t, m: o.m, mon: o.mon, cat: 'Pagos' }); if (x) { enlaces.push({ mov: x.mov, ids: [], tarea: o.id }); guardaE(); avisa(`${o.t}: hecho, y salió de ${x.n}.`, async () => { enlaces = enlaces.filter((y) => y.mov !== x.mov); guardaE(); await app('caja').quita(x.mov); await app('foco').hecha(o.id); junta(); }); } junta(); },
  movio, quitados(ids) { const q = enlaces.filter((x) => x.ids.length && x.ids.every((i) => ids.includes(i))); if (!q.length) return; enlaces = enlaces.filter((x) => !q.includes(x)); guardaE(); q.forEach((x) => app('caja')?.quita(x.mov)); },
  movQuitado(id) { const x = enlaces.find((y) => y.mov === id); if (!x) return; enlaces = enlaces.filter((y) => y !== x); guardaE(); if (!x.ids.length) return; app('credi')?.deshaz(x.ids); avisa('También lo quité de tus deudas.'); },
  dinero: (a) => { va('caja'); app('caja')?.accion(a); }, avisos: hojaAvisos, cuenta: hojaCuenta, donde: (k, v) => { if (SUB[k].some((x) => x[0] === v)) { ve[k] = v; pintaTop(); } },
};
async function alGasto(o) { const c = app('caja'), L = c.estado().cuentas.filter((x) => x.moneda === o.mon); if (!L.length) return null; const id = L.length === 1 ? L[0].id : await cualCuenta(o, L); if (!id) return null; return { mov: await c.anota({ ...o, cuenta: id }), n: L.find((x) => x.id === id).nombre }; }
/* Un movimiento de Deudas pasa a tu cuenta. Si tienes varias, se pregunta de cuál. */
async function movio(o) {
  const c = app('caja'); if (!c) return; const L = c.estado().cuentas.filter((x) => x.moneda === o.mon); if (!L.length) return junta();
  let id = cuentaYa; cuentaYa = ''; if (!L.some((x) => x.id === id)) id = L.length === 1 ? L[0].id : await cualCuenta(o, L); if (!id) { junta(); return avisa(o.tipo === 'out' ? 'Anotado en Deudas. No salió de ninguna cuenta.' : 'Anotado en Deudas. No entró a ninguna cuenta.'); }
  const mov = await c.anota({ ...o, ...(!verDeudas() && o.cat === 'Deudas' ? { t: 'Pago', cat: 'Pagos' } : {}), cuenta: id }); enlaces.push({ mov, ids: o.ids }); guardaE(); junta();
  const n = L.find((x) => x.id === id).nombre; avisa(o.cat === 'Deudas' ? `Pagaste ${o.t}. Bajó tu deuda y salió de ${n}.` : `${o.t}: ${o.tipo === 'out' ? 'salió de' : 'entró a'} ${n}.`, async () => { enlaces = enlaces.filter((x) => x.mov !== mov); guardaE(); await c.quita(mov); app('credi').deshaz(o.ids, o.antes); junta(); });
}
function cualCuenta(o, L) {
  const c = app('caja'); return new Promise((ok) => { elige = ok; hoja(o.tipo === 'out' ? '¿De qué cuenta salió?' : '¿A qué cuenta entró?', `<p>${esc(o.t)}, ${esc(c.fmt(o.m, o.mon))}</p>${L.map((x) => `<button type="button" class="op" data-cta="${esc(x.id)}" style="--k:${esc(x.color)}"><i></i><span>${esc(x.nombre)}<small>Tienes ${esc(c.fmt(x.saldo, x.moneda))}</small></span></button>`).join('')}<button type="button" class="lnk an" data-cta="">De ninguna</button>`); });
}
function junta() {
  const c = app('caja'), d = app('credi'); if (c && d) { const e = c.estado(); if (e.cuentas.length) d.fondo(e.total); }
  const f = app('foco'); if (c && f && enlaces.some((x) => x.tarea)) { const ab = f.abiertas(), q = enlaces.filter((x) => x.tarea && ab.has(x.tarea)); if (q.length) { enlaces = enlaces.filter((x) => !q.includes(x)); guardaE(); q.forEach((x) => c.quita(x.mov)); } }
  pintaHoy(); luegoAv();
}

/* ---------- Deudas en privado: no salen en Hoy, se abren con clave y no se nombran fuera ---------- */
const verDeudas = () => lee('nido-verdeudas', false); let abierta = false, pideP = null, paso1 = '';
const huella = async (p, sal) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + p)))].map((x) => x.toString(16).padStart(2, '0')).join('');
const cierraDeudas = () => { abierta = false; if (sec === 'credi') va('hoy'); };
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
  const c = lee('nido-clave', null); hoja('Privacidad', `<label class="op"><span>Mostrar deudas en Hoy<small>Apagado: Hoy no dice cuánto ni a quién debes</small></span><input type="checkbox" id="pVer" ${verDeudas() ? 'checked' : ''}></label>${c ? '<button type="button" class="p an" data-act="quitaclave">Quitar la clave de Deudas</button>' : '<button type="button" class="p o an" data-act="ponclave">Poner clave a Deudas</button>'}<p>Tus datos solo se abren con tu cuenta. Si pasas el enlace de NIDO, la otra persona la ve vacía.</p>`);
}

/* ---------- barra, títulos y secciones ---------- */
const saludo = () => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; };
let prev = 'hoy'; const mia = (k) => !PARTES.includes(k);
function pintaTop() {
  const m = mia(sec); $('tit').textContent = sec === 'hoy' ? (sel === hoyF() ? saludo() : nomDia(sel)) : m ? NOM[sec] : sec === 'credi' ? 'Mis deudas' : ({ inicio: 'Cuentas', movs: 'Movimientos', vou: 'Vouchers', ana: 'En qué se va', chat: 'Chat', hoy: 'Mi día', agenda: 'Calendario', listas: 'Listas', habitos: 'Hábitos', fechas: 'Fechas' })[ve[sec]]; $('bAtr').hidden = m; $('bBus').hidden = sec !== 'foco'; $('bOjo').hidden = sec !== 'caja';
  const h = sec !== 'credi' ? '' : SUB[sec].map(([v, t]) => `<button type="button" data-sub="${v}" aria-pressed="${ve[sec] === v}">${t}</button>`).join(''); if ($('sub').innerHTML !== h) { $('sub').innerHTML = h; $('sub').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  const on = m ? sec : 'todo', n = { hoy: 'Hoy', mes: 'Mes', busca: 'Buscar', todo: 'Todo' }; $('nav').innerHTML = ['hoy', 'mes', '+', 'busca', 'todo'].map((k) => k === '+' ? `<button type="button" class="mas" data-mas="1" aria-label="Agregar">${ic('mas')}</button>` : `<button type="button" data-sec="${k}" ${on === k ? 'aria-current="page"' : ''}>${ic(k)}<span>${n[k]}</span></button>`).join('');
}
function va(k, v) {
  if (k !== sec) $('pan').hidden = true;
  if (k === 'credi' && !abierta && lee('nido-clave', null) !== 0) return conDeudas(() => va(k, v));
  if (mia(sec) && !mia(k)) prev = sec; const otra = sec !== k; sec = k; $('hoy').hidden = !mia(k); $('partes').classList.toggle('ve', !mia(k)); PARTES.forEach((x) => { F[x].classList.toggle('ve', x === k); F[x].inert = x !== k; });
  if (!mia(k)) { v = v || ve[k]; ve[k] = v; app(k)?.vista(v); } else { if (otra) $('hoy').innerHTML = ''; pintaHoy(); if (otra) $('hoy').scrollTop = 0; } document.body.classList.remove('tapa'); pintaTop(); try { history.replaceState(null, '', '#' + k); } catch (e) {}
}

/* ---------- Hoy ---------- */
const dif = (f) => Math.round((new Date(f + 'T12:00') - new Date(new Date().toDateString()).getTime() - 432e5) / 864e5);
const cuando = (n) => n < -1 ? `Venció hace ${-n} días` : n === -1 ? 'Venció ayer' : n === 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : `En ${n} días`;

/* ---------- plata y tiempo en una sola línea ---------- */
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, hoyF = () => ymd(new Date()), mas_ = (f, n) => { const d = new Date(f + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
const nomDia = (f, corto) => { const n = dif(f); if (!corto && n === 0) return 'Hoy'; if (!corto && n === 1) return 'Mañana'; if (!corto && n === -1) return 'Ayer'; const t = new Date(f + 'T12:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric' }).replace(',', ''); return corto ? t : t[0].toUpperCase() + t.slice(1); };
const NDIAS = 31; let sel = hoyF(), P_ = [], sim = { m: 0, f: mas_(hoyF(), 2) };
/* Cada día, de hoy a un mes: lo que entra, lo que sale y con cuánto te quedas. */
function futuro(S = null) {
  const c = app('caja'), d = app('credi'), a = app('foco'), C = c.estado(), h = hoyF(), fu = c.futuro(2), D = [...Array(NDIAS)].map((_, i) => ({ f: mas_(h, i), L: [], sale: 0, entra: 0 })), pone = (f, x) => { const i = f < h ? 0 : dif(f); if (i < 0 || i >= NDIAS) return; const z = D[i]; z.L.push({ ...x, f }); if (x.tipo === 'in') z.entra += f < h ? 0 : x.pen; else z.sale += x.pen; };
  const pen = (v, k) => c.aPEN(v, k || 'PEN'), deu = d.futuro(NDIAS), nd = new Set(deu.map((x) => norma(x.t)));
  fu.fijos.forEach((x) => { if (x.tipo === 'in' || !nd.has(norma(x.t))) pone(x.f, { ...x, de: 'caja', tipo: x.tipo === 'in' ? 'in' : 'out' }); });
  deu.forEach((x) => pone(x.f, { ...x, de: 'credi', tipo: 'out', pen: pen(x.m, x.mon) })); a.conMonto().forEach((x) => pone(x.f, { ...x, de: 'foco', tipo: 'out', pen: pen(x.m, x.mon) }));
  if (!fu.fijos.some((x) => x.tipo === 'in')) d.entradas().forEach((x) => D.slice(1).forEach((z) => { const y = new Date(z.f + 'T12:00'), u = new Date(y.getFullYear(), y.getMonth() + 1, 0).getDate(); if (y.getDate() === Math.min(x.dia, u)) pone(z.f, { t: x.t, m: x.m, pen: x.m, mon: 'PEN', de: 'credi', tipo: 'in', quiza: 1 }); }));
  let v = C.total; D.forEach((z, i) => { v += z.entra - z.sale - (i ? fu.ritmo : Math.max(0, fu.ritmo - (C.plan ? C.plan.hoyG : 0))) - (S && S.m && z.f === S.f ? S.m : 0); z.v = v; }); return { D, ritmo: fu.ritmo, hay: C.cuentas.length > 0, total: C.total };
}
const M = (v, k) => esc(app('caja').fmt(v, k)).replace(/ /g, '\u00a0'), R0 = (v) => M(Math.round(v)).replace(/\.00$/, '');
function pintaHoy() {
  if (!mia(sec)) return; const c = app('caja'), d = app('credi'), f = app('foco'); if (!c || !d || !f) { if (!$('hoy').innerHTML) $('hoy').innerHTML = '<p class="vac">Abriendo…</p>'; return; }
  const C = c.estado(), A = f.estado(); if (!lee('nido-ya', 0) && !C.cuentas.length && !d.estado().debo && !A.hoy.length) { if (sec !== 'hoy') { sec = 'hoy'; pintaTop(); } return bienvenida(); }
  if (sec === 'mes') return pintaMes(); if (sec === 'todo') return pintaTodo(C, A); if (sec === 'busca') return pintaBusca();
  if (dif(sel) < -7 || dif(sel) >= NDIAS) sel = hoyF(); const FU = futuro(), izq = C.plan ? dial(C, A, FU) : `<section class="c"><h3>Tu dinero</h3><p class="vac">Crea tu primera cuenta y te digo cuánto puedes gastar cada día.</p><button type="button" class="p o" data-act="cuentanueva">Crear una cuenta</button></section>`;
  const hoy = dif(sel) === 0, hab = hoy && A.habitos.length ? `<section class="c"><h3>Hábitos<button type="button" data-ir="foco/habitos">Ver semana</button></h3><div class="hab">${A.habitos.map((h) => `<button type="button" data-hab="${esc(h.id)}" aria-pressed="${h.ok}"><i>${esc(h.e)}</i><span>${esc(h.n)}</span></button>`).join('')}</div></section>` : '';
  const caja = $('cuerpo'), html = `<div>${tira(FU)}${izq}</div><div>${lineaDia(FU, A)}${hab}</div>`; if (caja && caja._h === html) return; const x = $('tira') ? $('tira').scrollLeft : null;
  if (!caja) $('hoy').innerHTML = `<div id="cuerpo" class="col">${html}</div>`; else caja.innerHTML = html; $('cuerpo')._h = html;
  const t = $('tira'); if (x !== null) t.scrollLeft = x; const b = t.querySelector('[aria-pressed=true]'); if (b && (x === null || b.offsetLeft < t.scrollLeft || b.offsetLeft + b.offsetWidth > t.scrollLeft + t.clientWidth)) t.scrollLeft = b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2;
}
/* La tira: cada día es una moneda más llena o más vacía, según lo que tendrías. */
function tira(FU) {
  const f = app('foco'), top = Math.max(1, ...FU.D.map((x) => x.v)), h = hoyF(); return `<div id="tira" role="group" aria-label="Elige un día">${[...Array(NDIAS + 7)].map((_, i) => { const n = i - 7, y = mas_(h, n), z = FU.D[n], A = f.dia(y), k = (A.linea.length || A.tareas.some((x) => !x.m) ? '<s></s>' : '') + (z && z.L.some((x) => x.tipo === 'out' && visible(x)) ? '<s class="o"></s>' : ''); const d = new Date(y + 'T12:00');
    return `<button type="button" data-dia="${y}" aria-pressed="${y === sel}" class="${n < 0 ? 'pas' : ''} ${z && FU.hay && z.v < 0 ? 'mal' : ''}" aria-label="${esc(nomDia(y))}"><small>${n === 0 ? 'Hoy' : 'dlmmjvs'[d.getDay()].toUpperCase()}</small><i style="--n:${z && FU.hay ? Math.round(Math.max(0, z.v / top) * 100) : 0}%"><b>${d.getDate()}</b></i><span>${k}</span></button>`; }).join('')}</div>`;
}
const visible = (x) => x.de !== 'credi' || x.tipo === 'in' || verDeudas();
const dura = (n) => n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}`, hm = (x) => `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
/* Todo lo de un día junto: pagos, tareas, eventos y lo que gastaste. */
function lineaDia(FU, A) {
  const n = dif(sel), c = app('caja'), B = app('foco').dia(sel), z = FU.D[n], L = [], now = A.min, hoy = n === 0; P_ = [];
  const nodo = (id, t, ok, pre) => `<button type="button" class="no ${ok ? 'ok' : ''}" data-hecha="${esc(id)}" ${pre ? 'data-precio="1"' : ''} aria-label="${ok ? 'Desmarcar' : 'Marcar hecha'}: ${esc(t)}"></button>`;
  if (z) z.L.filter((x) => visible(x) && x.de !== 'foco').forEach((x) => { const k = dif(x.f), i = P_.push(x) - 1; L.push({ o: k < 0 ? 0 : 1500, cl: 'pg' + (x.tipo === 'in' ? ' en' : k < 0 ? ' r' : ''), h: x.tipo === 'in' ? (k < 0 ? '¿Entró?' : 'Entra') : k < 0 ? 'Tarde' : 'Paga', t: x.t, s: M(x.m, x.mon || 'PEN') + (k < 0 ? `, ${x.tipo === 'in' ? 'te tocaba' : 'venció'} hace ${-k} ${k === -1 ? 'día' : 'días'}` : x.quiza ? ', según tus ingresos' : ''), ir: `data-ir="${x.de === 'credi' ? (x.tipo === 'in' ? 'credi/tengo' : 'credi/debo') : 'caja/inicio'}"`, nodo: '<i class="no"></i>', b: x.tipo === 'in' ? (x.quiza || k > 0 ? '' : `<button type="button" class="p" data-pagar="${i}" aria-label="Ya entró ${esc(x.t)}">Entró</button>`) : `<button type="button" class="p" data-pagar="${i}" aria-label="Pagar ${esc(x.t)}">Pagar</button>` }); });
  const ya = new Set(); B.linea.forEach((x) => { if (hoy && !x.done && x.e <= now && x.s <= now && x.tarea) return; if (hoy && x.done && x.tarea === false) return; ya.add(x.id); const v = hoy && x.s <= now && x.e > now && !x.done; if (hoy && !x.done && x.e <= now) return; L.push({ o: 10 + x.s, cl: (x.tarea ? 'ta' : 'ev') + (v ? ' ya' : '') + (x.done ? ' he' : ''), h: v ? 'Ahora' : hm(x.s), t: x.t, s: [x.m ? M(x.m, x.mon || 'PEN') : '', x.done ? 'Hecha' : v ? (x.open ? `Desde las ${hm(x.s)}` : `Te quedan ${dura(x.e - now)}`) : hoy ? `En ${dura(x.s - now)}` : x.open ? '' : `Hasta las ${hm(x.e)}`].filter(Boolean).join(', '), ir: x.tarea ? `data-abre="${esc(x.id)}"` : 'data-ir="foco/agenda"', nodo: x.tarea ? nodo(x.id, x.t, x.done, x.m) : '<i class="no"></i>', b: v ? `<button type="button" class="p q" data-foco="${x.tarea ? esc(x.id) : ''}" aria-label="Empezar foco">${ic('reloj')}</button>` : '' }); });
  const pr = new Map(app('foco').conMonto().map((x) => [x.id, x])), una = (x) => { const m = pr.get(x.id) || (x.m ? x : null); L.push({ o: x.tarde ? 1 : x.h ? 5 : 1600, cl: 'ta' + (x.tarde || (hoy && x.h && !x.done) ? ' r' : '') + (x.done ? ' he' : ''), h: x.tarde ? 'Tarde' : x.h || (x.done ? 'Listo' : 'Día'), t: x.t, s: [m ? M(m.m, m.mon) : '', x.tarde ? 'Quedó de otro día' : hoy && x.h && !x.done ? 'Ya pasó la hora' : x.rep ? 'Se repite' : ''].filter(Boolean).join(', '), ir: `data-abre="${esc(x.id)}"`, nodo: x.rep ? '<i class="no"></i>' : nodo(x.id, x.t, x.done, m), b: '' }); };
  if (hoy) { A.hoy.filter((x) => !ya.has(x.id)).forEach(una); B.tareas.filter((x) => x.done).forEach(una); } else B.tareas.forEach(una);
  if (n <= 0) c.dia(sel).l.filter((x) => x.tipo === 'out' || x.tipo === 'in').forEach((x) => L.push({ o: n < 0 ? 10 + x.min : 1700 + x.min / 1e4, cl: 'mo' + (x.tipo === 'in' ? ' en' : ''), h: hm(x.min), t: x.t, s: x.c, ir: 'data-ir="caja/movs"', nodo: '<i class="no"></i>', b: `<span class="m">${x.tipo === 'in' ? '+' : '−'}${M(x.m, x.mon)}</span>` }));
  L.sort((a, b) => a.o - b.o); const sg = hoy && !L.length && FU.D.slice(1).find((y) => y.L.some(visible) || app('foco').dia(y.f).tareas.length || app('foco').dia(y.f).linea.length), oc = z && z.L.filter((x) => !visible(x)).length;
  return `<section class="c"><h3>${hoy ? 'Tu día' : n < 0 ? 'Lo que pasó' : 'Lo que viene'}${hoy ? '' : `<button type="button" data-dia="${hoyF()}">Volver a hoy</button>`}</h3>${B.fechas.length ? `<p class="fec">${ic('estrella')}${esc(B.fechas.join(', '))}</p>` : ''}${L.length ? `<div class="lin">${L.map((x) => `<div class="li ${x.cl}"><span class="h">${esc(x.h)}</span>${x.nodo}<button type="button" class="t" ${x.ir}><b>${esc(x.t)}</b>${x.s ? `<small>${x.s}</small>` : ''}</button>${x.b}</div>`).join('')}</div>` : `<p class="vac">${n < 0 ? 'No anotaste nada ese día.' : hoy ? 'Nada pendiente para hoy.' : 'Día libre: nada que hacer ni que pagar.'}</p>`}${sg ? `<button type="button" class="lnk" data-dia="${sg.f}">Lo próximo es ${esc(nomDia(sg.f).toLowerCase())}</button>` : ''}${oc ? `<button type="button" class="prv" data-act="priv">${ic('candado')}Hay pagos privados este día</button>` : ''}</section>`;
}
function ponDia(f) { sel = f; if (sec !== 'hoy') return va('hoy'); pintaHoy(); pintaTop(); }
/* El dial: el aro es el día (de 6 a 24 h) y el oro, tu plata. Hoy: lo que puedes gastar. Otro día: lo que tendrías. */
function dial(C, A, FU) {
  const falta = FU.D.find((x) => x.v < 0), peor = Math.min(...FU.D.map((x) => x.v)), p = C.plan, c = app('caja'), n = dif(sel), hoy = n === 0, z = FU.D[n], B = app('foco').dia(sel), R = 142, Q = 92, ang = (x) => (135 + (Math.max(360, Math.min(1440, x)) - 360) / 1080 * 270) * Math.PI / 180, pt = (x, r) => `${(160 + r * Math.cos(ang(x))).toFixed(1)} ${(160 + r * Math.sin(ang(x))).toFixed(1)}`, arco = (a, b, r) => `M${pt(a, r)}A${r} ${r} 0 ${ang(b) - ang(a) > Math.PI ? 1 : 0} 1 ${pt(b, r)}`;
  let mal, niv, a1, v, a2; if (hoy) { mal = p.sin || p.libre < 0; niv = p.sin ? 0 : p.dia > 0 ? p.libre / p.dia : 0; a1 = mal && !p.sin ? 'Hoy te pasaste por' : 'Hoy puedes gastar'; v = p.sin ? 0 : p.libre; a2 = p.sin ? 'Lo demás ya tiene dueño' : `Gastaste ${c.fmt(p.hoyG)}`; }
  else if (n > 0) { mal = z.v < 0; niv = z.v / Math.max(1, ...FU.D.map((x) => x.v)); a1 = mal ? 'Te faltarían' : 'Ese día tendrías'; v = Math.round(z.v); a2 = z.sale && z.entra ? `Entran ${c.fmt(z.entra)}` : z.sale ? `Salen ${c.fmt(z.sale)}` : z.entra ? `Entran ${c.fmt(z.entra)}` : 'Sin pagos ese día'; }
  else { const g = c.dia(sel); mal = false; niv = g.g / Math.max(1, p.dia, g.g); a1 = 'Ese día gastaste'; v = g.g; a2 = g.i ? `Entraron ${c.fmt(g.i)}` : 'No entró plata'; }
  niv = Math.max(0, Math.min(1, niv)); let y = 160 + Q - 2 * Q * niv; if (y > 134 && y < 188) y = y < 161 ? 134 : 188; const now = hoy ? A.min : n < 0 ? 1440 : 0, txt = c.fmt(Math.abs(v)), tam = Math.min(46, 306 / txt.length), d = new Date();
  const ola = niv >= 1 ? 'M-80 40H480V300H-80Z' : `M-280 ${y}${'q35 -7 70 0t70 0'.repeat(6)}V300H-280Z`, letras = (k) => `<g class="${k}" text-anchor="middle"><text x="160" y="124" class="l1">${a1}</text><text x="160" y="${168 + tam / 8}" class="l2" style="font-size:${tam.toFixed(1)}px">${esc(txt)}</text><text x="160" y="206" class="l1">${esc(a2)}</text></g>`;
  const mar = B.linea.map((x) => x.tarea ? `<circle class="mt ${x.done ? 'ok' : ''}" cx="${pt(x.s, R).split(' ')[0]}" cy="${pt(x.s, R).split(' ')[1]}" r="5.5"/>` : `<path class="mv" d="${arco(x.s, Math.max(x.s + 12, x.e), R)}"/>`).join(''), horas = [6, 9, 12, 15, 18, 21, 24].map((h) => { const [x, w] = pt(h * 60, 126).split(' '); return `<text x="${x}" y="${+w + 4}" text-anchor="middle" class="hr">${h}</text>`; }).join(''), [nx, ny] = pt(now, R).split(' ');
  return `<button type="button" class="dial ${mal ? 'mal' : ''}" id="dial" data-ir="mes" aria-label="${a1} ${esc(txt)}. ${esc(a2)}. Ver tu mes."><svg viewBox="0 0 320 314" aria-hidden="true"><defs><linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6e1b4"/><stop offset=".5" stop-color="#d9b06a"/><stop offset="1" stop-color="#a97a30"/></linearGradient><clipPath id="cM"><circle cx="160" cy="160" r="92"/></clipPath><clipPath id="cO"><path class="ola" d="${ola}"/></clipPath></defs>
    <path class="ar" d="${arco(360, 1440, R)}"/>${now > 360 ? `<path class="ap" d="${arco(360, now, R)}"/>` : ''}${mar}${horas}<circle class="canto" cx="160" cy="160" r="101"/><circle class="fon" cx="160" cy="160" r="95"/>${letras('cl')}<g clip-path="url(#cM)"><g clip-path="url(#cO)"><circle cx="160" cy="160" r="92" fill="url(#oro)"/>${letras('os')}</g></g>
    ${hoy ? `<circle class="agf" cx="${nx}" cy="${ny}" r="10"/><circle class="ag" cx="${nx}" cy="${ny}" r="6"/>` : ''}<text x="160" y="291" text-anchor="middle" class="ho">${hoy ? hm(A.min) : esc(nomDia(sel))}</text><text x="160" y="310" text-anchor="middle" class="fe">${hoy ? d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '') : n > 0 ? 'estimado' : ''}</text></svg></button>${hoy && falta && !p.sin ? `<p class="apa r">El ${esc(nomDia(falta.f, 1))} te quedas sin plata: faltarían ${R0(-peor)}</p>` : hoy && p.fo > 0 ? `<p class="apa">${p.sin ? 'Tus pagos del mes suman' : 'Aparté'} ${esc(c.fmt(p.fo))}${p.sin ? '' : ' para tus pagos del mes'}</p>` : '<p class="apa"></p>'}`;
}
{ let x0 = null, y0 = 0; document.addEventListener('pointerdown', (e) => { x0 = e.target.closest('#dial') ? e.clientX : null; y0 = e.clientY; }); document.addEventListener('click', (e) => { if (x0 === null || !e.target.closest('#dial')) return; const dx = e.clientX - x0; if (Math.abs(dx) > 34) { e.stopImmediatePropagation(); e.preventDefault(); pasa(dx); } }, true);
  document.addEventListener('touchend', (e) => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0; x0 = null; if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(t.clientY - y0)) { e.preventDefault(); pasa(dx); } }, { passive: false }); }
function pasa(dx) { const f = mas_(sel, dx < 0 ? 1 : -1), n = dif(f); if (n >= -7 && n < NDIAS) ponDia(f); }

/* ---------- Mes: el río de tu plata, con tu agenda encima ---------- */
let mI = 0;
function pintaMes() {
  const A0 = futuro(); if (!A0.hay) { $('hoy').innerHTML = `<section class="c"><h3>Tu mes en una línea</h3><p class="vac">Con una cuenta creada te muestro cuánta plata tendrías cada día y qué toca hacer.</p><button type="button" class="p o" data-act="cuentanueva">Crear una cuenta</button></section>`; return; }
  if (!$('rio')) { mI = Math.max(0, dif(sel)); $('hoy').innerHTML = `<div class="col"><div><section class="c rio"><p id="rT"></p><div id="rio" role="slider" tabindex="0" aria-label="Día del mes" aria-valuemin="0" aria-valuemax="${NDIAS - 1}"></div><div id="rD"></div></section></div><div><section class="c"><h3>¿Y si gasto…?</h3><div class="sim"><b id="simM"></b><input type="range" id="simR" min="0" max="${Math.max(200, Math.ceil(A0.total / 50) * 50)}" step="10" value="${sim.m}" aria-label="Monto a probar"><p id="simT" role="status"></p><div class="bts"><button type="button" class="p" data-sim="cero">Quitar</button><button type="button" class="p o" data-sim="aparta">Apartar esta plata</button></div></div></section><p class="nota" id="rN"></p></div></div>`; const z = $('rio'), mv = (e) => { const b = z.getBoundingClientRect(); ponMes((e.clientX - b.left - b.width * 10 / 360) / (b.width * 340 / 360) * (NDIAS - 1)); }; z.onpointerdown = (e) => { z.setPointerCapture(e.pointerId); mv(e); }; z.onpointermove = (e) => { if (e.buttons) mv(e); }; z.onkeydown = (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); ponMes(mI + k); } }; }
  dibuja();
}
function ponMes(i) { i = Math.max(0, Math.min(NDIAS - 1, Math.round(i))); if (i === mI) return; mI = i; dibuja(); }
function dibuja() {
  const O = futuro(), f = O.D[mI].f; sim.f = f; const S = sim.m ? futuro(sim) : O, D = S.D, vs = [...O.D, ...D].map((x) => x.v), hi = Math.max(1, ...vs), lo = Math.min(0, ...vs), X = (i) => 10 + i * 340 / (NDIAS - 1), Y = (v) => 14 + (hi - v) / (hi - lo) * 150, camino = (L) => L.map((x, i) => i ? `H${X(i).toFixed(1)}V${Y(x.v).toFixed(1)}` : `M${X(0)} ${Y(x.v).toFixed(1)}`).join(''), fo = app('foco');
  const mon = D.map((z, i) => { const p = z.L.filter(visible); return p.length ? `<circle class="${p.some((x) => x.tipo === 'out') ? 'mo' : 'mi'}" cx="${X(i)}" cy="${Y(z.v).toFixed(1)}" r="5.5"/>` : ''; }).join(''), ag = D.map((z, i) => { const a = fo.dia(z.f), n = Math.min(3, a.linea.length + a.tareas.filter((x) => !x.m).length); return [...Array(n)].map((_, k) => `<circle class="${k < a.linea.length ? 'e' : 't'}" cx="${X(i)}" cy="${186 + k * 8}" r="2.800"/>`).join(''); }).join('');
  const sem = D.map((z, i) => (i === 0 || new Date(z.f + 'T12:00').getDay() === 1) && i < NDIAS - 2 && !(i > 0 && i < 4) ? `<text x="${X(i)}" y="222" text-anchor="${i ? 'middle' : 'start'}">${i ? new Date(z.f + 'T12:00').getDate() : 'Hoy'}</text>` : '').join(''), z = D[mI], bajo = D.reduce((a, x) => x.v < a.v ? x : a, D[0]), fin = D[NDIAS - 1];
  $('rT').innerHTML = bajo.v < 0 ? `<b class="r">Te faltarían ${R0(-bajo.v)}</b><span>el ${esc(nomDia(D.find((x) => x.v < 0).f, 1))} es cuando te quedas sin plata</span>` : `<b>Llegarías con ${R0(fin.v)}</b><span>al ${esc(new Date(fin.f + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'long' }))}. Lo más bajo: ${R0(bajo.v)}, el ${esc(nomDia(bajo.f, 1))}</span>`;
  $('rio').setAttribute('aria-valuenow', mI); $('rio').setAttribute('aria-valuetext', `${nomDia(z.f)}, ${app('caja').fmt(Math.round(z.v))}`);
  $('rio').innerHTML = `<svg viewBox="0 0 360 226" aria-hidden="true"><defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e6c78c" stop-opacity=".5"/><stop offset="1" stop-color="#e6c78c" stop-opacity=".03"/></linearGradient></defs><path d="${camino(D)}V${Y(0)}H10Z" fill="url(#ag)"/>${lo < 0 ? `<path class="ce" d="M10 ${Y(0)}H350"/>` : ''}${sim.m ? `<path class="an" d="${camino(O.D)}"/>` : ''}<path class="li0" d="${camino(D)}"/>${mon}${ag}${sem}<path class="cu" d="M${X(mI)} 6V206"/><circle class="cp" cx="${X(mI)}" cy="${Y(z.v).toFixed(1)}" r="8"/></svg>`;
  const a = fo.dia(z.f), it = [...z.L.filter((x) => visible(x)).map((x) => `${x.tipo === 'in' ? (x.f < hoyF() ? '¿Entró?' : 'Entra') : 'Paga'} ${esc(x.t)}, ${M(x.m, x.mon || 'PEN')}`), ...a.linea.map((x) => `${hm(x.s)} ${esc(x.t)}`), ...a.tareas.filter((x) => !x.m).map((x) => esc(x.t))];
  $('rD').innerHTML = `<button type="button" data-dia="${z.f}"><span><b>${esc(nomDia(z.f))}</b><small>${it.length ? it.slice(0, 3).join('<br>') + (it.length > 3 ? `<br>y ${it.length - 3} más` : '') : 'Nada anotado'}</small></span><strong class="${z.v < 0 ? 'r' : ''}">${R0(z.v)}</strong></button>`;
  $('simM').textContent = app('caja').fmt(sim.m); $('simR').style.setProperty('--n', sim.m / $('simR').max * 100 + '%'); const mal = D.find((x) => x.v < 0), malO = O.D.some((x) => x.v < 0);
  $('simT').innerHTML = !sim.m ? `Mueve la barra y mira qué pasa si gastas ${esc(nomDia(f).toLowerCase())}.` : mal && !malO ? `<b class="r">Mejor no.</b> El ${esc(nomDia(mal.f, 1))} te quedarías sin plata.` : mal ? 'Ya ibas justo: este gasto lo empeora.' : `<b class="v">Sí te alcanza.</b> Llegarías con ${R0(fin.v)} en vez de ${R0(O.D[NDIAS - 1].v)}.`;
  document.querySelector('.sim .bts').hidden = !sim.m; $('rN').innerHTML = `Es un estimado: ${O.ritmo > 0 ? `cuenta tu gasto normal de ${R0(O.ritmo)} al día, tus pagos y lo que te entra` : 'cuenta tus pagos y lo que te entra. Cuando tengas más gastos anotados, sumará también tu gasto de cada día'}.${!verDeudas() && O.D.some((x) => x.L.some((y) => !visible(y))) ? ' Incluye tus pagos privados sin nombrarlos.' : ''}`;
}
function simula(a) {
  if (a === 'mueve') sim.m = +$('simR').value; if (a === 'cero') { sim.m = 0; $('simR').value = 0; }
  if (a === 'aparta') return hoja('Apartar plata', `<p>Aparto ${M(sim.m)} para ${esc(nomDia(sim.f).toLowerCase())}. Sale en ese día y ya no cuenta como plata libre.</p><form id="fApa"><label class="ca">¿Para qué es?<input id="aN" maxlength="60" placeholder="Zapatillas" required></label><button class="p o an">Apartar</button></form>`), $('aN').focus(); dibuja();
}
async function aparta() { const t = $('aN').value.trim(), m = sim.m, f = sim.f; if (!t) return; cierra(); await app('foco').aparta(t, m, f); sim.m = 0; $('simR').value = 0; app('caja').pinta(); junta(); avisa(`Aparté ${app('caja').fmt(m)} para ${t}.`); }

/* ---------- Buscar en todo ---------- */
function pintaBusca() {
  if (!$('bIn')) { $('hoy').innerHTML = `<form class="fr" id="fBus" autocomplete="off"><input id="bIn" type="search" enterkeyhint="search" aria-label="Buscar en todo" placeholder="Un gasto, una tarea, una persona…"></form><div id="bRes"></div>`; $('bIn').focus({ preventScroll: true }); }
  const q = norma($('bIn').value).split(/\s+/).filter(Boolean), c = app('caja'), L = c.busca(q), T = q.length ? app('foco').busca(q) : [], D = q.length && abierta ? app('credi').abiertas().filter((x) => q.every((w) => norma(x.t).includes(w))) : [], fila = (ir, t, s, b = '') => `<div class="f"><button type="button" class="t" ${ir}><b>${esc(t)}</b><small>${s}</small></button>${b}</div>`, f1 = (f) => f ? esc(new Date(f + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'short' })) : 'Sin fecha', bl = (t, l) => l.length ? `<section class="c"><h3>${t}</h3>${l.join('')}</section>` : '';
  const h = bl(q.length ? 'Plata' : 'Últimos movimientos', L.map((x) => fila(dif(x.f) >= -7 ? `data-dia="${x.f}"` : 'data-ir="caja/movs"', x.t, `${f1(x.f)}, ${esc(x.c)}`, `<span class="m ${x.tipo === 'in' ? 'v' : ''}">${x.tipo === 'in' ? '+' : '−'}${M(x.m, x.mon)}</span>`))) + bl('Agenda', T.map((x) => fila(`data-abre="${esc(x.id)}"`, x.t, x.done ? 'Hecha' : f1(x.f)))) + bl('Deudas', D.map((x) => fila('data-ir="credi/debo"', x.t, 'Te falta', `<span class="m">${M(x.m)}</span>`)));
  $('bRes').innerHTML = h || `<p class="vac">${q.length ? 'No encontré nada con eso.' : 'Aquí buscas gastos, tareas y personas a la vez.'}</p>`;
}

/* ---------- Todo: cada cosa por lo que es, con su dato al día ---------- */
function pintaTodo(C, A) {
  const c = app('caja').resumen(), f = app('foco').resumen(), D = app('credi').estado(), ok = A.habitos.filter((x) => x.ok).length, pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, l = (ir, i, t, s, k = '') => `<button type="button" class="lo ${k}" data-ir="${ir}">${ic(i)}<b>${t}</b><small>${s}</small></button>`;
  const h = `<div class="col"><div><section><h2 class="gr">Tu plata</h2><div class="fichas">${C.cuentas.map((x) => `<button type="button" data-ir="caja/inicio" style="--k:${esc(x.color)}"><span>${esc(x.nombre)}</span><b>${M(x.saldo, x.moneda)}</b></button>`).join('')}<button type="button" class="deb" data-act="cuentanueva"><span>Nueva cuenta</span><b>+</b></button></div><div class="los">${l('caja/movs', 'tr', 'Movimientos', `${M(c.mes)} este mes`, 'an2')}${l('caja/ana', 'gra', 'En qué se va', 'Por categoría')}${l('caja/vou', 'vou', 'Vouchers', pl(c.fotos, 'guardado', 'guardados'))}</div></section>
    <section><h2 class="gr">Lo que debes</h2><div class="los">${verDeudas() ? l('credi/debo', 'credi', 'Deudas', D.debo ? M(D.debo, D.mon || 'PEN') : 'Ninguna') + l('credi/medeben', 'per', 'Me deben', D.meDeben ? M(D.meDeben, D.mon || 'PEN') : 'Nadie') + l('credi/plan', 'mes', 'Salir de deudas', D.fin ? `En ${esc(D.fin)}` : 'Tu plan', 'an2') : l('credi/hoy', 'candado', 'Privado', 'Solo tú lo abres', 'an2')}</div></section></div>
    <div><section><h2 class="gr">Tu tiempo</h2><div class="los">${l('foco/agenda', 'cal', 'Calendario', A.ahora ? `${esc(A.ahora.t)}` : 'Semana y mes', 'an2')}${l('foco/listas', 'lista', 'Listas', pl(f.pend, 'pendiente', 'pendientes'))}${l('foco/habitos', 'fuego', 'Hábitos', f.habs ? `${ok} de ${A.habitos.length} hoy` : 'Crea el primero')}${l('foco/fechas', 'estrella', 'Fechas', f.fechas ? pl(f.fechas, 'guardada', 'guardadas') : 'Cumpleaños y más')}${l('caja/chat', 'per', 'Chat', 'Pregunta por tu plata')}</div></section></div></div>`;
  if ($('hoy')._t !== h || !$('hoy').querySelector('.los')) { $('hoy').innerHTML = h; $('hoy')._t = h; }
}
function bienvenida() {
  $('hoy').innerHTML = `<div class="bien"><h2>Tu dinero, tus deudas y tu día, juntos.</h2><p>Entra con el mismo correo y clave de CAJA, FOCO y CrediCero. Traigo una copia de lo que tienes ahí. Tus otras apps no cambian.</p><button type="button" class="p o an" data-act="cuenta">Entrar y traer mis datos</button><button type="button" class="p an" data-act="local">Copiar lo de este equipo, sin cuenta</button><button type="button" class="lnk an" data-act="cero">Empezar de cero</button></div>`;
}

/* ---------- una frase: decide si es dinero o tarea ---------- */
const PLATA = /\b(gast[eé]|pagu[eé]|compr[eé]|cobr[eé]|recib[ií]|me (pagaron|yapearon|depositaron|entr[oó])|yape[eé]?|sueldo|soles|d[oó]lares|s\/|\$)/i, DEBE = /\b(le debo|debo|me debe|me prestaron|prest[eé])\b/i;
function adivina(t) {
  if (DEBE.test(t) && /\d/.test(t)) return 'credi'; const r = /\d/.test(t) && app('caja')?.lee(t); if (r && r.cmd === 'mov' && r.monto > 0 && !r.future && (PLATA.test(t) || !app('foco')?.lee(t).due)) return 'caja'; return 'foco';
}
function verDest() {
  const t = $('fIn').value.trim(), d = $('dest'); if (!t) { destino = ''; d.innerHTML = 'También: «llamar a Ana 5pm», «pagar luz 90 el viernes».'; return; } const k = destino || adivina(t);
  d.innerHTML = [['caja', 'Movimiento'], ['foco', 'Tarea'], ['credi', 'Deuda']].map(([v, n]) => `<button type="button" data-dest="${v}" aria-pressed="${k === v}">${n}</button>`).join('');
}
async function frase() {
  let t = $('fIn').value.trim(); if (!t) return; const k = destino || adivina(t), limpia = () => { destino = ''; cierra(); };
  if (k === 'foco') { if (/^\s*(pagar|comprar|cobrar)\b/i.test(t) && !app('foco').lee(t).monto) t = t.replace(/(\s)(\d+(?:[.,]\d{1,2})?)(?=\s|$)(?!\s*(am|pm|h\b|de |:))/i, '$1$2 soles'); limpia(); await app('foco').anota(t); junta(); return avisa('Agregado a tu día.'); }
  if (k === 'credi') { limpia(); return conDeudas(() => { va('credi', 'debo'); app('credi').frase(t); }); }
  const c = app('caja'), r = c.lee(t), L = c.estado().cuentas;
  if (!r || r.cmd !== 'mov' || !(r.monto > 0)) { limpia(); va('caja', 'chat'); return c.chat(t); }
  if (!L.length) return avisa('Primero crea una cuenta en Dinero.');
  let id = (r.ids && r.ids[0]) || (L.length === 1 ? L[0].id : ''); const x = L.find((y) => y.id === id);
  if (x && r.cur && r.cur !== x.moneda) { limpia(); va('caja', 'chat'); return c.chat(t); }
  limpia(); const o = { tipo: r.tipo, m: r.monto, t: r.desc || (r.tipo === 'out' ? 'Gasto' : 'Ingreso'), cat: r.cat, texto: t, mon: r.cur || 'PEN', f: r.when ? new Date(r.when - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : '' };
  if (!id) id = await cualCuenta(o, L.filter((y) => y.moneda === o.mon)); if (!id) return; const mov = await c.anota({ ...o, cuenta: id });
  junta(); avisa(`${o.tipo === 'out' ? 'Gasto' : 'Ingreso'} de ${c.fmt(o.m, o.mon)} en ${L.find((y) => y.id === id).nombre}.`, async () => { await c.quita(mov); junta(); });
}

/* ---------- hojas ---------- */
let foco0 = null;
function hoja(t, h) { if ($('hoja').hidden) foco0 = document.activeElement; $('pan').hidden = true; $('hTit').textContent = t; $('hCue').innerHTML = h; $('hoja').hidden = $('velo').hidden = false; $('hoja').scrollTop = 0; $('hX').focus({ preventScroll: true }); }
function cierra(v = '') { if (v === null) pideP = null; $('hoja').hidden = $('velo').hidden = true; const e = elige; elige = null; if (e) e(v); try { foco0 && foco0.focus({ preventScroll: true }); } catch (x) {} }
function avisa(t, deshace) { const p = $('pan'), b = p.querySelector('button'); p.querySelector('span').textContent = t; b.hidden = !deshace; b.onclick = async () => { p.hidden = true; await deshace(); avisa('Listo, lo deshice.'); }; p.style.paddingRight = deshace ? '' : '16px'; p.hidden = false; clearTimeout(tPan); tPan = setTimeout(() => { p.hidden = true; }, deshace ? 7000 : 3600); }
const bt = (a, i, t) => `<button type="button" data-act="${a}">${ic(i)}<span>${t}</span></button>`;
const hojaMas = () => { hoja('¿Qué anoto?', `<form class="fr" id="frase" autocomplete="off"><input id="fIn" enterkeyhint="send" aria-label="Anota lo que sea" placeholder="Gasté 18 en menú"><button aria-label="Anotar">${ic('envia')}</button></form><p id="dest" class="ej">También: «llamar a Ana 5pm», «pagar luz 90 el viernes».</p><h4>Dinero</h4><div class="r3">${bt('gasto', 'out', 'Gasto')}${bt('ingreso', 'in', 'Ingreso')}${bt('voucher', 'vou', 'Voucher')}${bt('transferir', 'tr', 'Transferir')}</div><h4>Deudas</h4><div class="r3">${bt('pago', 'ok', 'Pagué')}${bt('deuda', 'credi', 'Deuda')}${bt('porpagar', 'vou', 'Por pagar')}${bt('cobro', 'per', 'Me deben')}</div><h4>Agenda</h4><div class="r3">${bt('tarea', 'lista', 'Tarea')}${bt('evento', 'foco', 'Evento')}${bt('recordatorio', 'campana', 'Recordar')}${bt('habito', 'fuego', 'Hábito')}</div>`); destino = ''; $('fIn').focus(); };
const op = (a, i, t, s) => `<button type="button" class="op" data-act="${a}">${ic(i)}<span>${t}<small>${s}</small></span></button>`;
const hojaMenu = () => { const s = app('caja')?.sesion(); hoja('Menú', op('cuenta', 'per', 'Mi cuenta', s ? esc(s.email) : 'Guarda NIDO en la nube') + op('avisos', 'campana', 'Avisos', avOn() ? 'Activos en este equipo' : 'Pagos y tareas, con la app cerrada') + op('priv', 'ojo', 'Privacidad', lee('nido-clave', null) ? 'Deudas con clave' : 'Quién puede ver tus deudas') + (instala ? op('instalar', 'copia', 'Instalar NIDO', 'Con su propio ícono') : '') + op('mCaja', 'caja', 'Opciones de Dinero', 'Cuentas, pagos fijos, presupuesto, PDF y Excel') + op('mCredi', 'credi', 'Números de Deudas', 'Sueldo, gastos y moneda') + op('mFoco', 'foco', 'Opciones de Agenda', 'Respaldo, sonidos y más')); };
function hojaCuenta() {
  const s = app('caja')?.sesion(); if (s) return hoja('Mi cuenta', `<p>Entraste con ${esc(s.email)}. NIDO guarda sus datos aparte de CAJA, FOCO y CrediCero.</p><p id="msg" role="status"></p><button type="button" class="p an" data-act="salir">Cerrar sesión en NIDO</button>`);
  const m = [lee('caja-supa', 0)?.email, lee('foco-supa', 0)?.email, lee('consejero_cuenta', 0)?.correo].find(Boolean) || '';
  hoja('Entrar', `<p>Usa el correo y la clave de CAJA, FOCO y CrediCero. La primera vez copio tus datos aquí, y tus otras apps no cambian.</p><form id="fCta"><label class="ca">Correo<input id="cM" type="email" autocomplete="username" value="${esc(m)}" required></label><label class="ca">Clave<input id="cK" type="password" autocomplete="current-password" minlength="6" required></label><p id="msg" role="status"></p><button class="p o an">Entrar</button></form>`);
}

/* ---------- la nube de NIDO ---------- */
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
  pon('nido-ya', 1); await Promise.all(['caja', 'foco'].map(recarga)); app('credi').empieza(); app('caja').pinta(); cierra(); va('hoy'); avisa('Listo, aquí está todo.'); luegoAv();
}
async function sale() {
  await avOff(); try { await app('credi').sale?.(); } catch (e) {}
  for (const k of Object.keys(localStorage)) if (k.startsWith('nido:') || k.startsWith('nido-')) localStorage.removeItem(k);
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
const avOn = () => { const g = lee('nido-push', null), s = app('caja')?.sesion(); return !!(g && s && g.uid === s.uid && 'Notification' in window && Notification.permission === 'granted'); };
const luegoAv = () => { clearTimeout(tAv); tAv = setTimeout(() => subeAv().catch(() => {}), 5000); };
async function suscrip(crea) {
  const g = await Promise.race([navigator.serviceWorker.ready, new Promise((_, n) => setTimeout(() => n(new Error('sw')), 8000))]); const s = await g.pushManager.getSubscription(); if (s || !crea) return s;
  const { llave } = await nube('GET', '/functions/v1/gym-avisar'); return g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(llave.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) });
}
async function subeAv(fuerza) {
  if (!avOn()) return; const s = await suscrip(true), j = s.toJSON(), P = PREF(), ya = Date.now() / 1000 + 30, L = PARTES.filter((k) => P[k]).flatMap((k) => app(k)?.agenda() || []).map((x) => x[0] === 'credi' && !verDeudas() ? [x[0], x[1], x[2], 'NIDO', 'Tienes algo pendiente. Ábrela para verlo.'] : x).filter((x) => x[1] > ya).sort((a, b) => a[1] - b[1]).slice(0, 150).map((x) => [x[1], String(x[0][0] + x[2]).slice(0, 20), String(x[3]).slice(0, 80), String(x[4] || '').slice(0, 200)]), h = s.endpoint + JSON.stringify(L);
  if (h === huAv && !fuerza) return; const u = app('caja').sesion().uid;
  await nube('POST', '/rest/v1/gym_avisos?on_conflict=user_id,endpoint', { user_id: u, endpoint: s.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, agenda: L }, await app('caja').token(), { Prefer: 'resolution=merge-duplicates,return=minimal' }); huAv = h;
}
async function avActiva() {
  if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone) return 'En iPhone primero instala NIDO: en Safari toca Compartir y «Agregar a inicio». Luego ábrela desde su ícono.';
  if (!('PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator)) return 'Este navegador no permite avisos. Prueba con Chrome.';
  const s = app('caja')?.sesion(); if (!s) return 'Primero entra con tu cuenta, en Menú, Mi cuenta.'; const p = await Notification.requestPermission(); if (p === 'denied') return 'Los avisos están bloqueados. Ábrelos en los ajustes de tu celular, en Notificaciones.'; if (p !== 'granted') return 'Falta tu permiso. Toca otra vez y elige «Permitir».';
  try { pon('nido-push', { uid: s.uid }); await subeAv(true); return ''; } catch (e) { pon('nido-push', null); return e.s === 0 ? 'No hay internet. Prueba cuando tengas señal.' : 'Tu equipo no dejó activarlos. Prueba otra vez en un momento.'; }
}
async function avOff() { const s = 'serviceWorker' in navigator && 'PushManager' in window && lee('nido-push', null) ? await suscrip(false).catch(() => null) : null; pon('nido-push', null); huAv = ''; if (!s) return; try { const c = app('caja'); await nube('DELETE', `/rest/v1/gym_avisos?user_id=eq.${c.sesion().uid}&endpoint=eq.${encodeURIComponent(s.endpoint)}`, undefined, await c.token()); } catch (e) {} await s.unsubscribe().catch(() => {}); }
async function avPrueba() { try { await subeAv(true); const s = await suscrip(false); await nube('POST', '/functions/v1/gym-avisar', { endpoint: s.endpoint, app: 'nido' }, await app('caja').token()); return 'Te mandé uno de prueba. Llega en unos segundos.'; } catch (e) { return e.s === 429 ? 'Espera unos segundos y prueba otra vez.' : 'No se pudo enviar. Apágalos y actívalos otra vez.'; } }
function hojaAvisos(n) {
  const P = PREF(), on = avOn(), c = (k, t, s) => `<label class="op"><span>${t}<small>${s}</small></span><input type="checkbox" data-av="${k}" ${P[k] ? 'checked' : ''}></label>`;
  hoja('Avisos', `<p>${on ? 'Activos en este equipo.' : 'Llegan a tu celular aunque NIDO esté cerrada.'}</p>${c('caja', 'Dinero', 'Pagos fijos y anotar tus gastos')}${c('credi', 'Deudas', 'Un día antes, el día que vence y si se pasó')}${c('foco', 'Agenda', 'Tareas, eventos y fechas')}<p id="msg" role="status">${typeof n === 'string' ? esc(n) : ''}</p>${on ? '<button type="button" class="p o an" data-act="avPrueba">Enviar una prueba</button><button type="button" class="p an" data-act="avOff">Apagar</button>' : '<button type="button" class="p o an" data-act="avOn">Activar avisos</button>'}`);
}

/* ---------- toques ---------- */
let instala = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instala = e; });
const CAJA_A = ['gasto', 'ingreso', 'voucher', 'transferir'];
async function haz(a, b) {
  if (CAJA_A.includes(a)) { cierra(); va('caja'); return app('caja').accion(a); }
  if (['pago', 'deuda', 'porpagar', 'cobro'].includes(a)) { cierra(); return conDeudas(() => { va('credi', a === 'cobro' ? 'medeben' : 'debo'); app('credi').nueva[{ pago: 'pago', deuda: 'deuda', porpagar: 'cuenta', cobro: 'cobro' }[a]](); }); }
  if (['tarea', 'evento', 'recordatorio', 'habito'].includes(a)) { cierra(); va('foco', a === 'habito' ? 'habitos' : a === 'evento' ? 'agenda' : 'hoy'); F.foco.focus(); return app('foco').nueva[a](); }
  if (a === 'priv') return lee('nido-clave', null) ? conDeudas(hojaPriv) : hojaPriv();
  if (a === 'ponclave') { pideP = null; return hojaClave('pone'); } if (a === 'quitaclave') { pon('nido-clave', 0); return hojaPriv(); }
  if (a === 'sinclave') { const f = pideP; pideP = null; pon('nido-clave', 0); cierra(); return f && f(); }
  if (a === 'olvide') { const s = app('caja')?.sesion(); return hoja('Olvidé mi clave', s ? `<p>Escribe la contraseña de tu cuenta (${esc(s.email)}) y eliges otra clave.</p><form id="fOlv"><label class="ca">Contraseña<input id="oK" type="password" autocomplete="current-password" required></label><p id="msg" role="status"></p><button class="p o an">Seguir</button></form>` : '<p>Sin cuenta no hay cómo comprobar que eres tú. Puedes vaciar NIDO en este equipo y empezar de nuevo. Se pierde lo anotado aquí.</p><p id="msg" role="status"></p><button type="button" class="p an" data-act="salir">Vaciar NIDO</button>'); }
  if (a === 'cuentanueva') { pon('nido-ya', 1); va('caja'); return app('caja').accion('nuevacuenta'); }
  if (a === 'cuenta') return hojaCuenta(); if (a === 'avisos') return hojaAvisos(); if (a === 'mCaja') { cierra(); va('caja'); return app('caja').accion('mas'); } if (a === 'mCredi') { cierra(); return va('credi', 'tengo'); } if (a === 'mFoco') { cierra(); va('foco'); return app('foco').mas(); }
  if (a === 'instalar') { cierra(); const i = instala; instala = null; return i.prompt(); }
  if (a === 'cero') { pon('nido-ya', 1); return pintaHoy(); }
  if (a === 'local') { b.disabled = true; b.textContent = 'Copiando…'; const { n, con } = await copiaLocal(); if (!n) { b.disabled = false; b.textContent = 'Copiar lo de este equipo, sin cuenta'; return con.length ? hojaCuenta() : avisa('No encontré datos en este equipo.'); } pon('nido-ya', 1); junta(); return avisa(con.length ? `Copié lo de este equipo. Lo de ${con.join(' y ')} está en tu cuenta: entra para traerlo.` : 'Listo, copié tus datos.'); }
  if (a === 'salir') { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Toca otra vez para salir'; $('msg').textContent = 'NIDO se vacía en este equipo. Lo guardado en la nube vuelve cuando entres.'; return; } b.disabled = true; return sale(); }
  const di = (t) => { if ($('msg')) $('msg').textContent = t; };
  if (a === 'avOn') { di('Activando…'); const m = await avActiva(); if (m) return di(m); hojaAvisos('Activados.'); return di(await avPrueba()); } if (a === 'avPrueba') { di('Enviando…'); return di(await avPrueba()); } if (a === 'avOff') { di('Apagando…'); await avOff(); return hojaAvisos('Apagados en este equipo.'); }
}
async function pagar(i) {
  const x = P_[i], c = app('caja'); if (!x) return; const L = c.estado().cuentas.filter((y) => y.moneda === x.mon);
  if (x.de === 'caja') { await c.pagaFijo(x.id); junta(); return avisa(`${x.t}: ${x.tipo === 'in' ? 'ya entró' : 'pagado'}.`); }
  if (L.length) { const id = L.length === 1 ? L[0].id : await cualCuenta({ tipo: 'out', t: x.t, m: x.m, mon: x.mon }, L); if (id === null) return; cuentaYa = id; }
  app('credi').paga(x); cuentaYa = ''; junta();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) { if (e.target === $('velo')) cierra(null); return; } const d = b.dataset;
  if (b.id === 'hX') return cierra(null); if (d.cta !== undefined) return cierra(d.cta || ''); if (d.sec) return va(d.sec, undefined, d.sec === 'hoy' && (sel = hoyF())); if (d.sub) return va(sec, d.sub); if (d.mas) return hojaMas(); if (d.act) return void haz(d.act, b);
  if (d.ir) { const [k, v] = d.ir.split('/'); return va(k, v); } if (d.pagar) return void pagar(+d.pagar); if (d.dest) { destino = d.dest; return verDest(); }
  if (d.hecha) return void app('foco').hecha(d.hecha).then(junta).then(() => d.precio || avisa('Tarea hecha.', async () => { await app('foco').hecha(d.hecha); junta(); })); if (d.hab) return void app('foco').habito(d.hab).then(junta);
  if (d.abre) { va('foco', 'hoy'); return app('foco').abre(d.abre); } if (d.foco !== undefined) { va('foco', 'hoy'); return app('foco').foco(d.foco); }
  if (b.id === 'bMas') return hojaMenu(); if (b.id === 'bBus') return va('busca'); if (b.id === 'bAtr') return va(prev); if (d.dia) return ponDia(d.dia); if (d.sim) return simula(d.sim); if (b.id === 'bOjo') return app('caja').ojo();
});
document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'frase') return void frase(); if (e.target.id === 'fApa') return void aparta(); if (e.target.id === 'fBus') return void $('bIn').blur(); if (e.target.id === 'fPin') return void clavePin(); if (e.target.id === 'fOlv') { clave(app('caja').sesion().email, $('oK').value).then(() => hojaClave('pone')).catch((x) => { $('msg').textContent = x.s === 0 ? 'No hay internet. Prueba otra vez.' : 'Esa contraseña no coincide.'; }); return; } if (e.target.id === 'fCta') { const b = e.target.querySelector('button'); b.disabled = true; entra($('cM').value.trim(), $('cK').value).catch((x) => { if ($('msg')) $('msg').textContent = x.s === 0 ? 'No hay internet. Prueba otra vez.' : x.s === 400 || x.codigo === 'invalid_credentials' ? 'El correo o la clave no coinciden.' : x.s === 429 ? 'Muchos intentos. Espera un minuto.' : 'No pude terminar. Toca Entrar otra vez.'; b.disabled = false; }); } });
document.addEventListener('input', (e) => { if (e.target.id === 'bIn') return pintaBusca(); if (e.target.id === 'simR') return simula('mueve'); if (e.target.id === 'pVer') { pon('nido-verdeudas', e.target.checked); pintaHoy(); luegoAv(); } if (e.target.id === 'fIn') { destino = ''; verDest(); } if (e.target.dataset.av) { pon('nido-avisos', { ...PREF(), [e.target.dataset.av]: e.target.checked }); luegoAv(); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('hoja').hidden) cierra(null); if (e.key === 'Tab' && !$('hoja').hidden) { const L = [...$('hoja').querySelectorAll('button,input')], a = document.activeElement; if (e.shiftKey ? a === L[0] : a === L.at(-1)) { e.preventDefault(); (e.shiftKey ? L.at(-1) : L[0]).focus(); } } });

/* ---------- arranque ---------- */
$('bAtr').innerHTML = ic('atras'); $('bBus').innerHTML = ic('busca'); $('bOjo').innerHTML = ic('ojo'); $('bMas').innerHTML = ic('menu'); $('hX').innerHTML = ic('x');
PARTES.forEach((k) => { const f = document.createElement('iframe'); f.title = NOM[k]; f.allow = 'camera; microphone; clipboard-write; web-share'; f.addEventListener('load', () => lista(k).then(() => { if (sec === k) app(k).vista(ve[k]); junta(); if (k === 'credi') app('caja')?.pinta(); }).catch(() => {})); f.src = k + '/index.html'; F[k] = f; $('partes').append(f); });
const h0 = location.hash.slice(1); va(NOM[h0] && h0 !== 'credi' ? h0 : 'hoy');
setInterval(() => { if (!document.hidden && sec === 'hoy') { pintaHoy(); pintaTop(); } }, 30000); document.addEventListener('visibilitychange', () => { if (document.hidden) { subeAv().catch(() => {}); if (lee('nido-clave', null)) cierraDeudas(); } else junta(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { const habia = navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) { const p = $('pan'); avisa('Hay una versión nueva.', async () => location.reload()); p.querySelector('button').textContent = 'Actualizar'; } }); }
})();
