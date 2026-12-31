/* NIDO: une Dinero (CAJA), Deudas (CrediCero) y Agenda (FOCO). Cada parte trabaja en su marco; aquí se juntan. */
(() => {
const $ = (i) => document.getElementById(i), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, pon = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const I = { hoy: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', caja: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.500h18M7 15h3"/>', credi: '<ellipse cx="12" cy="6.500" rx="7" ry="2.800"/><path d="M5 6.500v5c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-5M5 11.500v5c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-5"/>', foco: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', busca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', ojo: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  out: '<path d="M7 17 17 7M9 7h8v8"/>', in: '<path d="M17 7 7 17M15 17H7V9"/>', vou: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', tr: '<path d="M4 9h15l-3.500-3.500M20 15H5l3.500 3.500"/>', ok: '<path d="m5 12.500 5 5L19 7"/>', reloj: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 3h5"/>', campana: '<path d="M6 17v-6a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', per: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20c1-4 4-6 7.500-6s6.500 2 7.500 6"/>', envia: '<path d="M12 19V5M6 11l6-6 6 6"/>', copia: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14"/>' };
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const NOM = { hoy: 'Hoy', caja: 'Dinero', credi: 'Deudas', foco: 'Agenda' }, PARTES = ['caja', 'credi', 'foco'];
const SUB = { caja: [['inicio', 'Cuentas'], ['movs', 'Historial'], ['vou', 'Vouchers'], ['ana', 'Análisis'], ['chat', 'Chat']], credi: [['hoy', 'Resumen'], ['debo', 'Yo debo'], ['medeben', 'Me deben'], ['plan', 'Plan'], ['pagos', 'Pagos'], ['tengo', 'Mis números']], foco: [['hoy', 'Mi día'], ['agenda', 'Calendario'], ['listas', 'Listas'], ['habitos', 'Hábitos'], ['fechas', 'Fechas']] };
const DE = { caja: 'inicio', credi: 'hoy', foco: 'hoy' }, F = {}, ve = { ...DE }; let sec = 'hoy', tP = 0, tPan = 0, elige = null, destino = '', cuentaYa = '';
const app = (k) => { try { const a = F[k] && F[k].contentWindow.APP; return a && a.lista() ? a : null; } catch (e) { return null; } };
const espera = (f, ms = 20000) => new Promise((ok, no) => { const t0 = Date.now(), v = () => { const r = f(); r ? ok(r) : Date.now() - t0 > ms ? no(new Error('tarda')) : setTimeout(v, 80); }; v(); });
const lista = (k) => espera(() => app(k));
const recarga = async (k) => { const w = F[k].contentWindow; try { delete w.APP; w.APP = null; } catch (e) {} F[k].src = k + '/index.html'; await lista(k); };

/* ---------- lo que las partes le cuentan a NIDO ---------- */
let enlaces = lee('nido-enlaces', []); const guardaE = () => pon('nido-enlaces', enlaces = enlaces.slice(-80));
const norma = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
window.NIDO = {
  cambio: () => { clearTimeout(tP); tP = setTimeout(junta, 250); },
  tapa: (si) => { document.body.classList.toggle('tapa', si); if (si) $('pan').hidden = true; },
  cuotasMes: (fijos) => { const c = app('credi'); if (!c) return 0; const n = new Set(fijos.map(norma)); try { return c.hastaFinDeMes().filter((x) => x.mon === 'PEN' && !n.has(norma(x.t))).reduce((a, x) => a + x.m, 0); } catch (e) { return 0; } },
  movio, quitados(ids) { const q = enlaces.filter((x) => x.ids.every((i) => ids.includes(i))); if (!q.length) return; enlaces = enlaces.filter((x) => !q.includes(x)); guardaE(); q.forEach((x) => app('caja')?.quita(x.mov)); },
  movQuitado(id) { const x = enlaces.find((y) => y.mov === id); if (!x) return; enlaces = enlaces.filter((y) => y !== x); guardaE(); app('credi')?.deshaz(x.ids); avisa('También lo quité de Deudas.'); },
  dinero: (a) => { va('caja'); app('caja')?.accion(a); }, avisos: hojaAvisos, cuenta: hojaCuenta, donde: (k, v) => { if (SUB[k].some((x) => x[0] === v)) { ve[k] = v; pintaTop(); } },
};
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
function pintaTop() {
  $('tit').textContent = sec === 'hoy' ? saludo() : NOM[sec]; $('bBus').hidden = !['caja', 'foco'].includes(sec); $('bOjo').hidden = sec !== 'caja';
  const h = sec === 'hoy' ? '' : SUB[sec].map(([v, t]) => `<button type="button" data-sub="${v}" aria-pressed="${ve[sec] === v}">${t}</button>`).join(''); if ($('sub').innerHTML !== h) { $('sub').innerHTML = h; $('sub').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  $('nav').innerHTML = ['hoy', 'caja', '+', 'credi', 'foco'].map((k) => k === '+' ? `<button type="button" class="mas" data-mas="1" aria-label="Agregar">${ic('mas')}</button>` : `<button type="button" data-sec="${k}" ${sec === k ? 'aria-current="page"' : ''}>${ic(k)}<span>${NOM[k]}</span></button>`).join('');
}
function va(k, v) {
  if (k !== sec) $('pan').hidden = true;
  if (k === 'credi' && !abierta && lee('nido-clave', null) !== 0) return conDeudas(() => va(k, v));
  sec = k; $('hoy').hidden = k !== 'hoy'; $('partes').classList.toggle('ve', k !== 'hoy'); PARTES.forEach((x) => { F[x].classList.toggle('ve', x === k); F[x].inert = x !== k; });
  if (k !== 'hoy') { v = v || ve[k]; ve[k] = v; app(k)?.vista(v); } else pintaHoy(); document.body.classList.remove('tapa'); pintaTop(); try { history.replaceState(null, '', '#' + k); } catch (e) {}
}

/* ---------- Hoy ---------- */
const dif = (f) => Math.round((new Date(f + 'T12:00') - new Date(new Date().toDateString()).getTime() - 432e5) / 864e5);
const cuando = (n) => n < -1 ? `Venció hace ${-n} días` : n === -1 ? 'Venció ayer' : n === 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : `En ${n} días`;
function pagos() {
  const c = app('caja'), d = app('credi'), L = []; if (d && verDeudas()) d.estado().prox.filter((x) => dif(x.f) <= 7).forEach((x) => L.push({ ...x, de: 'credi' }));
  if (c) { const ya = new Set(L.map((x) => norma(x.t))); c.estado().fijos.filter((x) => dif(x.f) <= 7 && !ya.has(norma(x.t))).forEach((x) => L.push({ ...x, de: 'caja' })); }
  return L.sort((a, b) => a.f < b.f ? -1 : 1).slice(0, 5);
}
let P_ = [];
function pintaHoy() {
  if (sec !== 'hoy') return; const c = app('caja'), d = app('credi'), f = app('foco'); if (!c || !d || !f) { if (!$('hoy').innerHTML) $('hoy').innerHTML = '<p class="vac">Abriendo…</p>'; return; }
  const C = c.estado(), D = d.estado(), A = f.estado(), m = (v, k) => esc(c.fmt(v, k));
  if (!lee('nido-ya', 0) && !C.cuentas.length && !D.debo && !A.hoy.length) return bienvenida();
  const p = C.plan, izq = p ? dial(p, A, c) : `<section class="c"><h3>Tu dinero</h3><p class="vac">Crea tu primera cuenta y te digo cuánto puedes gastar cada día.</p><button type="button" class="p o" data-act="cuentanueva">Crear una cuenta</button></section>`;
  const fichas = C.cuentas.length ? `<div class="fichas">${C.cuentas.map((x) => `<button type="button" data-ir="caja/inicio" style="--k:${esc(x.color)}"><span>${esc(x.nombre)}</span><b>${m(x.saldo, x.moneda)}</b></button>`).join('')}${verDeudas() && D.debo ? `<button type="button" class="deb" data-ir="credi"><span>Debes</span><b>${m(D.debo, D.mon || 'PEN')}</b></button>` : ''}</div>` : '';
  /* Una sola línea: pagos, tareas y eventos en el orden en que tocan. */
  P_ = pagos(); const L = [], now = A.min, hm = (x) => `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
  P_.forEach((x, i) => { const n = dif(x.f); L.push({ o: n < 0 ? 0 : n === 0 ? 1500 : 2000 + n, cl: 'pg' + (n < 0 ? ' r' : ''), h: n < 0 ? 'Tarde' : n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : new Date(x.f + 'T12:00').toLocaleDateString('es', { weekday: 'short', day: 'numeric' }).replace(/[.,]/g, ''), t: x.t, s: (x.mon ? m(x.m, x.mon) : esc(x.m)) + (n < 0 ? `, venció hace ${-n} ${n === -1 ? 'día' : 'días'}` : ''), ir: `data-ir="${x.de === 'credi' ? 'credi/debo' : 'caja'}"`, nodo: '<i class="no"></i>', b: `<button type="button" class="p" data-pagar="${i}" aria-label="Pagar ${esc(x.t)}">Pagar</button>` }); });
  const conHora = new Set(); A.linea.filter((x) => !x.done && (x.e > now || x.s > now)).forEach((x) => { conHora.add(x.id); const ya = x.s <= now; L.push({ o: 10 + x.s, cl: (x.tarea ? 'ta' : 'ev') + (ya ? ' ya' : ''), h: ya ? 'Ahora' : hm(x.s), t: x.t, s: ya ? (x.open ? `Desde las ${hm(x.s)}` : `Te quedan ${dura(x.e - now)}`) : `En ${dura(x.s - now)}`, ir: x.tarea ? `data-abre="${esc(x.id)}"` : 'data-ir="foco/agenda"', nodo: x.tarea ? `<button type="button" class="no" data-hecha="${esc(x.id)}" aria-label="Marcar hecha: ${esc(x.t)}"></button>` : '<i class="no"></i>', b: ya ? `<button type="button" class="p q" data-foco="${x.tarea ? esc(x.id) : ''}" aria-label="Empezar foco">${ic('reloj')}</button>` : '' }); });
  A.hoy.filter((x) => !conHora.has(x.id)).forEach((x) => L.push({ o: x.tarde ? 1 : x.h ? 5 : 1600, cl: 'ta' + (x.tarde || x.h ? ' r' : ''), h: x.tarde ? 'Tarde' : x.h || 'Hoy', t: x.t, s: x.tarde ? 'Quedó de otro día' : x.h ? 'Ya pasó la hora' : '', ir: `data-abre="${esc(x.id)}"`, nodo: `<button type="button" class="no" data-hecha="${esc(x.id)}" aria-label="Marcar hecha: ${esc(x.t)}"></button>`, b: '' }));
  L.sort((a, b) => a.o - b.o); const V = L.slice(0, 8);
  const sig = `<section class="c"><h3>Lo que sigue<button type="button" data-ir="foco/hoy">${L.length > 8 ? `${L.length - 8} más` : 'Mi día'}</button></h3>${V.length ? `<div class="lin">${V.map((x) => `<div class="li ${x.cl}"><span class="h">${esc(x.h)}</span>${x.nodo}<button type="button" class="t" ${x.ir}><b>${esc(x.t)}</b>${x.s ? `<small>${x.s}</small>` : ''}</button>${x.b}</div>`).join('')}</div>` : `<p class="vac">${A.hechas ? 'Terminaste todo lo de hoy.' : 'Nada pendiente. Escribe arriba lo que quieras anotar.'}</p>`}</section>`;
  const hab = A.habitos.length ? `<section class="c"><h3>Hábitos<button type="button" data-ir="foco/habitos">Ver semana</button></h3><div class="hab">${A.habitos.map((h) => `<button type="button" data-hab="${esc(h.id)}" aria-pressed="${h.ok}"><i>${esc(h.e)}</i><span>${esc(h.n)}</span></button>`).join('')}</div></section>` : '';
  const caja = $('cuerpo'), html = `<div>${izq}${fichas}</div><div>${sig}${hab}</div>`;
  if (!caja) $('hoy').innerHTML = `<form class="fr" id="frase" autocomplete="off"><input id="fIn" enterkeyhint="send" aria-label="Anota lo que sea" placeholder="Gasté 18 en menú · llamar a Ana 5pm"><button aria-label="Anotar">${ic('envia')}</button></form><div id="dest" hidden></div><div id="cuerpo" class="col">${html}</div>`;
  else if (caja._h !== html) caja.innerHTML = html; $('cuerpo')._h = html;
}
const dura = (n) => n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}`;
/* El dial: el aro es tu día (de 6 a 24 h) y el oro de la moneda es lo que te queda para gastar hoy. */
function dial(p, A, c) {
  const R = 142, Q = 112, ang = (x) => (135 + (Math.max(360, Math.min(1440, x)) - 360) / 1080 * 270) * Math.PI / 180, pt = (x, r) => `${(160 + r * Math.cos(ang(x))).toFixed(1)} ${(160 + r * Math.sin(ang(x))).toFixed(1)}`, arco = (a, b, r) => `M${pt(a, r)}A${r} ${r} 0 ${ang(b) - ang(a) > Math.PI ? 1 : 0} 1 ${pt(b, r)}`;
  const mal = p.sin || p.libre < 0, niv = p.sin ? 0 : p.dia > 0 ? Math.max(0, Math.min(1, p.libre / p.dia)) : 0, y = 160 + Q - 2 * Q * niv, now = A.min, txt = c.fmt(Math.abs(p.sin ? 0 : p.libre)), tam = Math.min(46, 306 / txt.length), d = new Date();
  const ola = niv >= 1 ? 'M-80 40H480V300H-80Z' : `M-280 ${y}${'q35 -7 70 0t70 0'.repeat(6)}V300H-280Z`;
  const letras = (k) => `<g class="${k}" text-anchor="middle"><text x="160" y="124" class="l1">${mal && !p.sin ? 'Hoy te pasaste por' : 'Hoy puedes gastar'}</text><text x="160" y="${168 + tam / 8}" class="l2" style="font-size:${tam.toFixed(1)}px">${esc(txt)}</text><text x="160" y="206" class="l1">${p.sin ? 'Lo demás ya tiene dueño' : `Gastaste ${esc(c.fmt(p.hoyG))}`}</text></g>`;
  const mar = A.linea.map((x) => x.tarea ? `<circle class="mt ${x.done ? 'ok' : ''}" cx="${pt(x.s, R).split(' ')[0]}" cy="${pt(x.s, R).split(' ')[1]}" r="5.5"/>` : `<path class="mv" d="${arco(x.s, Math.max(x.s + 12, x.e), R)}"/>`).join('');
  const horas = [6, 9, 12, 15, 18, 21, 24].map((h) => { const [x, z] = pt(h * 60, 126).split(' '); return `<text x="${x}" y="${+z + 4}" text-anchor="middle" class="hr">${h}</text>`; }).join('');
  return `<button type="button" class="dial ${mal ? 'mal' : ''}" data-ir="caja" aria-label="${mal && !p.sin ? 'Hoy te pasaste por' : 'Hoy puedes gastar'} ${esc(txt)}. Gastaste ${esc(c.fmt(p.hoyG))}."><svg viewBox="0 0 320 314" aria-hidden="true"><defs><linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6e1b4"/><stop offset=".5" stop-color="#d9b06a"/><stop offset="1" stop-color="#a97a30"/></linearGradient><clipPath id="cM"><circle cx="160" cy="160" r="92"/></clipPath><clipPath id="cO"><path class="ola" d="${ola}"/></clipPath></defs>
    <path class="ar" d="${arco(360, 1440, R)}"/>${now > 360 ? `<path class="ap" d="${arco(360, now, R)}"/>` : ''}${mar}${horas}
    <circle class="canto" cx="160" cy="160" r="101"/><circle class="fon" cx="160" cy="160" r="95"/>${letras('cl')}<g clip-path="url(#cM)"><g clip-path="url(#cO)"><circle cx="160" cy="160" r="92" fill="url(#oro)"/>${letras('os')}</g></g>
    <circle class="agf" cx="${pt(now, R).split(' ')[0]}" cy="${pt(now, R).split(' ')[1]}" r="10"/><circle class="ag" cx="${pt(now, R).split(' ')[0]}" cy="${pt(now, R).split(' ')[1]}" r="6"/>
    <text x="160" y="291" text-anchor="middle" class="ho">${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</text><text x="160" y="310" text-anchor="middle" class="fe">${d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</text></svg></button>${p.fo > 0 ? `<p class="apa">${p.sin ? 'Tus pagos del mes suman' : 'Aparté'} ${esc(c.fmt(p.fo))}${p.sin ? '' : ' para tus pagos del mes'}</p>` : ''}`;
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
  const t = $('fIn').value.trim(), d = $('dest'); d.hidden = !t; if (!t) { destino = ''; return; } const k = destino || adivina(t);
  d.innerHTML = [['caja', 'Movimiento'], ['foco', 'Tarea'], ['credi', 'Deuda']].map(([v, n]) => `<button type="button" data-dest="${v}" aria-pressed="${k === v}">${n}</button>`).join('');
}
async function frase() {
  const t = $('fIn').value.trim(); if (!t) return; const k = destino || adivina(t), limpia = () => { $('fIn').value = ''; $('fIn').blur(); verDest(); };
  if (k === 'foco') { limpia(); await app('foco').anota(t); return avisa('Agregado a tu agenda.'); }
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
const hojaMas = () => hoja('Agregar', `<h4>Dinero</h4><div class="r3">${bt('gasto', 'out', 'Gasto')}${bt('ingreso', 'in', 'Ingreso')}${bt('voucher', 'vou', 'Voucher')}${bt('transferir', 'tr', 'Transferir')}</div><h4>Deudas</h4><div class="r3">${bt('pago', 'ok', 'Pagué')}${bt('deuda', 'credi', 'Deuda')}${bt('porpagar', 'vou', 'Por pagar')}${bt('cobro', 'per', 'Me deben')}</div><h4>Agenda</h4><div class="r3">${bt('tarea', 'lista', 'Tarea')}${bt('evento', 'foco', 'Evento')}${bt('recordatorio', 'campana', 'Recordar')}${bt('habito', 'hoy', 'Hábito')}</div>`);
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
  if (x.de === 'caja') { await c.pagaFijo(x.id); junta(); return avisa(`${x.t}: pagado.`); }
  if (L.length) { const id = L.length === 1 ? L[0].id : await cualCuenta({ tipo: 'out', t: x.t, m: x.m, mon: x.mon }, L); if (id === null) return; cuentaYa = id; }
  app('credi').paga(x); cuentaYa = ''; junta();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) { if (e.target === $('velo')) cierra(null); return; } const d = b.dataset;
  if (b.id === 'hX') return cierra(null); if (d.cta !== undefined) return cierra(d.cta || ''); if (d.sec) return va(d.sec, d.sec === sec ? DE[sec] : undefined); if (d.sub) return va(sec, d.sub); if (d.mas) return hojaMas(); if (d.act) return void haz(d.act, b);
  if (d.ir) { const [k, v] = d.ir.split('/'); return va(k, v); } if (d.pagar) return void pagar(+d.pagar); if (d.dest) { destino = d.dest; return verDest(); }
  if (d.hecha) return void app('foco').hecha(d.hecha).then(junta).then(() => avisa('Tarea hecha.', async () => { await app('foco').hecha(d.hecha); junta(); })); if (d.hab) return void app('foco').habito(d.hab).then(junta);
  if (d.abre) { va('foco', 'hoy'); return app('foco').abre(d.abre); } if (d.foco !== undefined) { va('foco', 'hoy'); return app('foco').foco(d.foco); }
  if (b.id === 'bMas') return hojaMenu(); if (b.id === 'bBus') return sec === 'caja' ? va('caja', 'movs') : app('foco').busca(); if (b.id === 'bOjo') return app('caja').ojo();
});
document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'frase') return void frase(); if (e.target.id === 'fPin') return void clavePin(); if (e.target.id === 'fOlv') { clave(app('caja').sesion().email, $('oK').value).then(() => hojaClave('pone')).catch((x) => { $('msg').textContent = x.s === 0 ? 'No hay internet. Prueba otra vez.' : 'Esa contraseña no coincide.'; }); return; } if (e.target.id === 'fCta') { const b = e.target.querySelector('button'); b.disabled = true; entra($('cM').value.trim(), $('cK').value).catch((x) => { if ($('msg')) $('msg').textContent = x.s === 0 ? 'No hay internet. Prueba otra vez.' : x.s === 400 || x.codigo === 'invalid_credentials' ? 'El correo o la clave no coinciden.' : x.s === 429 ? 'Muchos intentos. Espera un minuto.' : 'No pude terminar. Toca Entrar otra vez.'; b.disabled = false; }); } });
document.addEventListener('input', (e) => { if (e.target.id === 'pVer') { pon('nido-verdeudas', e.target.checked); pintaHoy(); luegoAv(); } if (e.target.id === 'fIn') { destino = ''; verDest(); } if (e.target.dataset.av) { pon('nido-avisos', { ...PREF(), [e.target.dataset.av]: e.target.checked }); luegoAv(); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('hoja').hidden) cierra(null); if (e.key === 'Tab' && !$('hoja').hidden) { const L = [...$('hoja').querySelectorAll('button,input')], a = document.activeElement; if (e.shiftKey ? a === L[0] : a === L.at(-1)) { e.preventDefault(); (e.shiftKey ? L.at(-1) : L[0]).focus(); } } });

/* ---------- arranque ---------- */
$('bBus').innerHTML = ic('busca'); $('bOjo').innerHTML = ic('ojo'); $('bMas').innerHTML = ic('menu'); $('hX').innerHTML = ic('x');
PARTES.forEach((k) => { const f = document.createElement('iframe'); f.title = NOM[k]; f.allow = 'camera; microphone; clipboard-write; web-share'; f.addEventListener('load', () => lista(k).then(() => { if (sec === k) app(k).vista(ve[k]); junta(); if (k === 'credi') app('caja')?.pinta(); }).catch(() => {})); f.src = k + '/index.html'; F[k] = f; $('partes').append(f); });
const h0 = location.hash.slice(1); va(NOM[h0] && h0 !== 'credi' ? h0 : 'hoy');
setInterval(() => { if (!document.hidden) { pintaHoy(); if (sec === 'hoy') pintaTop(); } }, 30000); document.addEventListener('visibilitychange', () => { if (document.hidden) { subeAv().catch(() => {}); if (lee('nido-clave', null)) cierraDeudas(); } else junta(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { const habia = navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) { const p = $('pan'); avisa('Hay una versión nueva.', async () => location.reload()); p.querySelector('button').textContent = 'Actualizar'; } }); }
})();
