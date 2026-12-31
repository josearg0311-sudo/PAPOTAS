/* Consejero · cuentas y nube.
   La app siempre trabaja con lo que hay en el equipo; aquí se lleva a la cuenta
   y se trae lo de los otros equipos. Si no hay red, no pasa nada: se sube luego.
   La clave de abajo es pública a propósito: solo dice a qué proyecto se llama.
   Lo que protege los datos son las reglas de la base (nube.sql). */
(function (raiz) {
'use strict';
const URL_NUBE = 'https://cuwrdlynglhyoidmawcb.supabase.co', LLAVE = 'sb_publishable_oi7snQPD1YRKYwihnx2DHw_9RfXulA2';
const CTA = 'consejero_cuenta', BASE = 'consejero_base', SIN = 'consejero_sin_cuenta', DATOS = 'consejero_v1';

/* --- Juntar lo de dos equipos ---
   base = lo último que ambos tenían igual. Lo que cambió uno solo, vale; lo que
   se anotó en cualquiera, se queda. Es puro: se prueba con Node. */
const orden = (v) => Array.isArray(v) ? v.map(orden) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, orden(v[k])])) : v;
const txt = (v) => JSON.stringify(orden(v)) || '';
/* El saldo se calcula del libro de pagos: no cuenta como cambio. */
const huella = (e) => { if (!e) return ''; const l = (k) => (e[k] || []).map(({ saldo, ...d }) => d); return txt({ ...e, deudas: l('deudas'), cobros: l('cobros') }); };
const LISTAS = { ingresos: 'id', gastos: 'id', cuentas: 'id', posibles: 'id', deudas: 'id', pagos: 'id', movs: 'id', metas: 'id', cobros: 'id', recibos: 'id', historial: 'mes' };
function campos(b, m, t) {
  const r = {};
  for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) { const v = txt(m[k]) !== txt(b[k]) ? m[k] : t[k]; if (v !== undefined) r[k] = v; }
  return r;
}
function lista(b, m, t, id) {
  const de = (l) => new Map((l || []).map((x) => [x[id], x])), B = de(b), Mi = de(m), T = de(t), r = [];
  for (const [k, x] of T) {
    const y = Mi.get(k), z = B.get(k);
    if (y) r.push(campos(z || {}, y, x));
    else if (!z || txt(z) !== txt(x)) r.push(x);        // nuevo allá, o cambió allá mientras aquí se borraba
  }
  for (const [k, y] of Mi) if (!T.has(k)) { const z = B.get(k); if (!z || txt(z) !== txt(y)) r.push(y); }
  return r;
}
function juntar(base, mio, otro) {
  const b = base || {}, r = campos(b, mio, otro);
  for (const k in LISTAS) r[k] = lista(b[k], mio[k], otro[k], LISTAS[k]);
  for (const k of ['pagos', 'movs', 'recibos']) r[k].sort((x, y) => String(x.fecha).localeCompare(String(y.fecha)));
  r.historial.sort((x, y) => String(x.mes).localeCompare(String(y.mes)));
  /* El dinero de hoy: si los dos anotaron gastos o pagos, se restan todos. Si
     uno escribió el monto a mano, ese manda y se le aplica lo que anotó el otro. */
  const f = b.fondo, a = mio.fondo, c = otro.fondo;
  if (base && a !== f && c !== f && a !== c) {
    const anotado = (e) => { const n = (l) => { const v = new Set((b[l] || []).map((x) => x.id)); return (e[l] || []).filter((x) => !v.has(x.id)); };
      const mv = n('movs').reduce((s, x) => s + (x.tipo === 'ingreso' ? x.monto : -x.monto), 0), pg = n('pagos').reduce((s, x) => s - x.monto, 0), rc = n('recibos').reduce((s, x) => s + x.monto, 0), d = e.fondo - f;
      return [0, pg, rc, pg + rc].some((x) => Math.abs(d - mv - x) < .01); };
    if (anotado(mio)) r.fondo = Math.max(0, c + a - f); else if (anotado(otro)) r.fondo = Math.max(0, a + c - f);
    r.fondo = Math.round(r.fondo * 100) / 100;
  }
  return r;
}
if (typeof module !== 'undefined') { module.exports = { juntar, huella }; return; }

/* --- La cuenta --- */
let duenio = '';                                                                      // de qué cuenta es lo que se ve en pantalla
let S = null, app = null, marcha = null, otra = false, reloj = 0, estado = 'quieto', ultima = 0;
const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const pon = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const graba = () => pon(CTA, S);
const dice = (e) => { estado = e; app && app.estado(); };
class Fallo extends Error { constructor(codigo, status, texto) { super(texto || codigo); this.codigo = codigo; this.status = status; } }

async function pide(ruta, { metodo = 'GET', cuerpo, acceso, prefer } = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  let r, j = null;
  try {
    r = await fetch(URL_NUBE + ruta, { method: metodo, signal: c.signal, cache: 'no-store', headers: { apikey: LLAVE, 'Content-Type': 'application/json', ...(acceso ? { Authorization: 'Bearer ' + acceso } : {}), ...(prefer ? { Prefer: prefer } : {}) }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
    const x = await r.text(); try { j = x ? JSON.parse(x) : null; } catch (e) { /* no era JSON */ }
  } catch (e) { throw new Fallo('sin_red', 0); } finally { clearTimeout(t); }
  if (!r.ok) throw new Fallo((j && (j.error_code || j.code || j.error)) || 'error', r.status, j && (j.msg || j.message));
  return j;
}
/* Una sola pestaña a la vez renueva o sincroniza. */
const turno = (n, f) => navigator.locks ? navigator.locks.request('consejero-' + n, f) : f();
const sesion = (r) => ({ acc: r.access_token, ref: r.refresh_token, vence: Date.now() + (r.expires_in || 3600) * 1000 });
async function acceso(fuerza) {
  if (!S) throw new Fallo('fuera', 401);
  if (!fuerza && S.vence - Date.now() > 60000) return S.acc;
  const viejo = S.acc;
  return turno('llave', async () => {
    const g = lee(CTA); if (!g || !S || g.uid !== S.uid) throw new Fallo('fuera', 401);
    if (g.acc !== viejo && g.vence - Date.now() > 60000) { Object.assign(S, { acc: g.acc, ref: g.ref, vence: g.vence }); return S.acc; }
    try { const r = await pide('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: g.ref } }); if (!S) throw new Fallo('fuera', 401); Object.assign(S, sesion(r)); graba(); return S.acc; }
    catch (e) { if ([400, 401, 403].includes(e.status) && S) { S.caduca = true; graba(); throw new Fallo('fuera', 401); } throw e; }
  });
}
async function conSesion(ruta, o) {
  try { return await pide(ruta, { ...o, acceso: await acceso() }); }
  catch (e) { if (e.status !== 401 || e.codigo === 'fuera') throw e; return pide(ruta, { ...o, acceso: await acceso(true) }); }
}

/* Cada guardado lleva el nombre de su cuenta. Si no es la que está dentro, no se abre. */
const vale = (marca) => !marca || marca === (lee(CTA) || {}).uid;
/* Una pestaña vieja que quedó con otra persona no puede escribir: se recarga. */
function ajena() { if (((lee(CTA) || {}).uid || '') === (S ? S.uid : '')) return false; location.reload(); return true; }

/* --- Sincronizar --- */
async function pasada() {
  const uid = S.uid, sigue = () => { if (!S || S.uid !== uid) throw new Fallo('fuera', 401); };
  if (ajena()) throw new Fallo('fuera', 401);
  { const g = lee(CTA); if (g && g.uid === uid) S.version = g.version; }       // otra pestaña pudo avanzar
  for (let i = 0; i < 6; i++) {
    const propio = duenio === uid; let base = propio ? lee(BASE) : null;
    const v = base ? S.version || 0 : 0;
    const [r] = await conSesion('/rest/v1/libretas?select=version,datos' + (v ? '&version=neq.' + v : ''));
    sigue();
    const borrado = !!(r && r.datos && r.datos.borrado);
    /* Se borró todo desde otro equipo: aquí también se limpia y no se vuelve a subir. */
    if (propio && borrado) { await calla(); sigue(); app.nuevo(); pon(SIN, null); pon(BASE, app.limpia({})); S.version = r.version; graba(); return; }
    const otro = r && !borrado ? app.limpia(r.datos) : null;
    if (!propio) {
      /* Cuenta nueva: se sube lo anotado aquí. Si la cuenta ya tenía datos, no
         se mezcla sin preguntar. */
      let q = 'nube';
      if (!app.vacio()) {
        q = !otro || huella(app.lee()) === huella(otro) ? 'equipo' : await app.elige(app.lee(), otro); sigue();
        if (!q) throw new Fallo('espera');
        if (q === 'nube') pon(SIN, app.lee());                                       // vuelve al cerrar sesión
      }
      duenio = uid;
      if (q === 'nube') otro ? app.pon(otro) : app.nuevo(); else app.pon(q === 'juntar' && otro ? juntar(null, app.lee(), otro) : app.lee());
    } else if (r) {
      const mio = app.lee(), h = huella(mio);
      if (h !== huella(otro)) { if (app.ocupado()) throw new Fallo('ocupado'); app.pon(h === huella(base) ? otro : app.limpia(juntar(base, mio, otro))); }
    }
    if (r) { base = otro || app.limpia({}); pon(BASE, base); S.version = r.version; graba(); }
    const mio = app.lee();
    if (mio.ejemplo) return;
    if (base && huella(mio) === huella(base)) return;
    if (duenio !== uid) return;
    const subir = { ...JSON.parse(JSON.stringify(mio)), cta: duenio };
    let q;
    try {
      q = S.version && base ? await conSesion('/rest/v1/libretas?select=version&user_id=eq.' + uid + '&version=eq.' + S.version, { metodo: 'PATCH', cuerpo: { datos: subir }, prefer: 'return=representation' })
        : await conSesion('/rest/v1/libretas?select=version', { metodo: 'POST', cuerpo: { datos: subir }, prefer: 'return=representation' });
    } catch (e) { if (e.status === 409) continue; throw e; }                       // otro equipo se adelantó: se vuelve a leer
    sigue();
    if (q && q[0]) { pon(BASE, app.limpia(subir)); S.version = q[0].version; graba(); }
  }
}
function sincroniza() {
  if (!S || S.caduca) return Promise.resolve();
  if (marcha) { otra = true; return marcha; }
  clearTimeout(reloj); dice('subiendo');
  marcha = turno('nube', pasada).then(() => { subeAvisos().catch(() => {}); cruza(); ultima = Date.now(); dice('listo'); }, (e) => {
    if (e.codigo === 'ocupado') { dice('listo'); luego(4000); }
    else if (e.codigo === 'espera') dice('espera');
    else if (e.codigo === 'fuera') dice('fuera');
    else { dice(e.codigo === 'sin_red' ? 'sinred' : 'falla'); luego(30000); }
  }).finally(() => { marcha = null; if (otra) { otra = false; luego(300); } });
  return marcha;
}
const luego = (ms) => { clearTimeout(reloj); reloj = setTimeout(sincroniza, ms); };
const pendiente = () => { if (!S) return false; const m = app.lee(), b = lee(BASE); return !m.ejemplo && (!b || huella(m) !== huella(b)); };

/* --- Entrar y salir --- */
async function adentro(r) {
  const u = r.user, antes = S;
  if (antes && antes.uid !== u.id) { await calla();                                              // entra otra persona: lo de la anterior no se le muestra ni se le sube
    if (pendiente()) pon('consejero_de_' + antes.uid, { datos: app.lee(), base: lee(BASE), version: antes.version });
    pon(BASE, null); duenio = ''; app.nuevo();
  }
  S = { uid: u.id, correo: u.email, version: antes && antes.uid === u.id ? antes.version : 0, ...sesion(r) };
  if (!graba()) { S = null; throw new Fallo('sin_guardar'); }
  const g = lee('consejero_de_' + u.id);
  if (g) { duenio = u.id; app.pon(app.limpia(g.datos)); pon(BASE, g.base); S.version = g.version; graba(); pon('consejero_de_' + u.id, null); }
  await sincroniza();
}
const entrar = async (correo, clave) => adentro(await pide('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email: correo, password: clave } }));
async function crear(correo, clave) {
  const r = await pide('/auth/v1/signup?redirect_to=' + encodeURIComponent(sitio()), { metodo: 'POST', cuerpo: { email: correo, password: clave } });
  if (!r.access_token) return false;                                                // falta confirmar el correo
  await adentro(r); return true;
}
const sitio = () => location.origin + location.pathname;
const olvide = (correo) => pide('/auth/v1/recover?redirect_to=' + encodeURIComponent(sitio()), { metodo: 'POST', cuerpo: { email: correo } });
const cambiaClave = (clave) => conSesion('/auth/v1/user', { metodo: 'PUT', cuerpo: { password: clave } });
function fuera() { S = null; pon(CTA, null); pon(BASE, null); clearTimeout(reloj); duenio = ''; const g = lee(SIN); pon(SIN, null); g ? app.pon(app.limpia(g)) : app.nuevo(); dice('quieto'); }
async function salir() { await calla(); try { if (!S.caduca) await pide('/auth/v1/logout?scope=local', { metodo: 'POST', acceso: await acceso() }); } catch (e) { /* sin red: igual se cierra aquí */ } fuera(); }
/* Solo lo de CrediCero: la cuenta sigue, porque CAJA y FOCO usan la misma. */
async function borrarDatos() { await conSesion('/rest/v1/rpc/borrar_mi_credicero', { metodo: 'POST', cuerpo: {} }); pon(SIN, null); await salir(); }

/* Vuelta desde un enlace del correo: se guarda la sesión y se limpia la dirección. */
async function delCorreo() {
  const p = new URLSearchParams(location.hash.slice(1)), tipo = p.get('type');
  if (p.get('error_code')) { history.replaceState(null, '', sitio()); return 'vencido'; }
  if (!p.get('access_token') || !['recovery', 'signup'].includes(tipo)) return '';
  const r = { access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: +p.get('expires_in') || 3600 };
  history.replaceState(null, '', sitio());
  r.user = await pide('/auth/v1/user', { acceso: r.access_token });
  await adentro(r); return tipo;
}

/* --- Avisos al celular ---
   La app deja en la cuenta la lista de avisos ya escrita; el servidor solo la
   envía en su día. Cualquier equipo con la cuenta la pone al día. */
const EQUIPO = 'consejero_equipo', LISTA = 'consejero_lista';
const puedeAvisar = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const registro = async () => { if (!puedeAvisar()) return null; const r = await navigator.serviceWorker.getRegistration(); return r ? navigator.serviceWorker.ready : null; };
const avisaAqui = () => { const e = lee(EQUIPO); return !!(S && !S.caduca && e && e.uid === S.uid && puedeAvisar() && Notification.permission === 'granted'); };
async function inscribe() {
  const r = await registro(); if (!r) throw new Fallo('sin_avisos');
  const { llave } = await conSesion('/functions/v1/avisar', { metodo: 'POST', cuerpo: { que: 'llave' } });
  const k = Uint8Array.from(atob(llave.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  let s = await r.pushManager.getSubscription();
  if (s && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) !== String(k)) { await s.unsubscribe(); s = null; }
  try { s = s || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); } catch (e) { throw new Fallo('sin_avisos'); }
  const j = s.toJSON(); await conSesion('/rest/v1/rpc/pon_equipo', { metodo: 'POST', cuerpo: { e: j.endpoint, p: j.keys.p256dh, a: j.keys.auth } });
  pon(EQUIPO, { uid: S.uid, e: j.endpoint, dia: new Date().toDateString() });
}
/* El permiso se pide antes que nada: el iPhone solo lo acepta justo al tocar. */
async function avisar() { if (!puedeAvisar()) throw new Fallo('sin_avisos'); if (await Notification.requestPermission() !== 'granted') throw new Fallo('sin_permiso'); await inscribe(); }
async function subeAvisos(fuerza) {
  if (!S || S.caduca) return;
  const q = lee(EQUIPO); if (avisaAqui() && q.dia !== new Date().toDateString()) await inscribe();   // la dirección del equipo puede cambiar
  const a = app.avisos(); if (!a) return;
  const c = { lista: a.lista, hora: a.hora, zona: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Lima' }, h = S.uid + txt(c);
  if (!fuerza && lee(LISTA) === h) return;
  await conSesion('/rest/v1/recordatorios?on_conflict=user_id', { metodo: 'POST', cuerpo: c, prefer: 'resolution=merge-duplicates,return=minimal' }); pon(LISTA, h);
}
/* Este equipo deja de recibir. Devuelve cuántos equipos de la cuenta siguen. */
async function calla() {
  const q = lee(EQUIPO); let n = null; if (!q) return n;
  pon(EQUIPO, null); pon(LISTA, null);
  try { if (S && !S.caduca && q.uid === S.uid) n = await conSesion('/rest/v1/rpc/quita_equipo', { metodo: 'POST', cuerpo: { e: q.e } }); } catch (e) { /* sin red: la dirección muere abajo */ }
  try { const r = await registro(), s = r && await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) { /* ya no estaba */ }
  return n;
}
const pruebaAviso = () => conSesion('/functions/v1/avisar', { metodo: 'POST', cuerpo: { que: 'prueba' } });

/* --- Puente con CAJA y FOCO: misma cuenta, cada app con sus propios datos ---
   CrediCero publica lo que vence y le cuenta a CAJA lo que pagas. CAJA le cuenta lo que pagas allá. */
const SALEN = 'consejero_salen', PROX = 'consejero_prox'; let puente = false;
const sale = (o) => { if (S && !S.caduca) pon(SALEN, (lee(SALEN) || []).concat(o).slice(-40)); };
async function cruza() {
  if (!S || S.caduca || puente || !app.puente || ajena()) return; puente = true;
  const uid = S.uid;
  try {
    const l = app.puente.lista(); if (!l) return;
    const h = uid + txt(l);
    if (lee(PROX) !== h) { await conSesion('/rest/v1/puente_proximos?on_conflict=user_id,app', { metodo: 'POST', cuerpo: { user_id: uid, app: 'credicero', lista: l, cambiado: new Date().toISOString() }, prefer: 'resolution=merge-duplicates,return=minimal' }); pon(PROX, h); }
    for (const x of lee(SALEN) || []) {
      const vive = app.puente.vive(x.p); let fin = false;
      if (vive && !x.ok) { const [c] = await conSesion('/rest/v1/puente_proximos?select=app&app=eq.caja'); if (!c) fin = true; else { await conSesion('/rest/v1/puente_pagos?on_conflict=id', { metodo: 'POST', cuerpo: { id: x.id, user_id: uid, para: 'caja', datos: x.datos }, prefer: 'resolution=ignore-duplicates,return=minimal' }); x.ok = 1; } }
      else if (!vive) { if (x.ok) await conSesion(`/rest/v1/puente_pagos?id=eq.${x.id}&tomado=is.null`, { metodo: 'DELETE' }); fin = true; }
      else if (Date.now() - x.t > 2 * 864e5) fin = true;
      pon(SALEN, (lee(SALEN) || []).flatMap((y) => y.id !== x.id ? [y] : fin ? [] : [x]));
    }
    const P = app.ocupado() ? [] : await conSesion('/rest/v1/puente_pagos?select=id,datos&para=eq.credicero&tomado=is.null&order=creado');
    for (const x of P) {
      if (!S || S.uid !== uid) return;
      const r = await conSesion(`/rest/v1/puente_pagos?id=eq.${x.id}&tomado=is.null&select=id`, { metodo: 'PATCH', cuerpo: { tomado: new Date().toISOString() }, prefer: 'return=representation' });
      if (r && r.length) app.puente.recibe(x.datos);
    }
  } catch (e) { /* se intenta en la próxima vuelta */ } finally { puente = false; }
}
const toma = (marca) => { duenio = S && marca === S.uid ? S.uid : ''; };
function inicia(a) {
  app = a; S = lee(CTA); if (S && !(S.uid && S.ref)) S = null;
  if (S && S.caduca) estado = 'fuera';
  toma((lee(DATOS) || {}).cta);
  addEventListener('pageshow', (ev) => { if (ev.persisted) location.reload(); });
  addEventListener('online', () => sincroniza());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sincroniza(); });
  document.addEventListener('focusout', () => { if (S && estado !== 'espera') luego(1500); });
  setInterval(() => { if (!document.hidden && estado !== 'espera') sincroniza(); }, 45000);
  addEventListener('storage', (ev) => {
    if (ev.key === CTA || ev.key === null) { S = lee(CTA); dice(S ? (S.caduca ? 'fuera' : 'listo') : 'quieto'); }
  });
  app.estado(); sincroniza();
}
raiz.Nube = { inicia, sale, vale, ajena, toma, get duenio() { return duenio; }, juntar, huella, sincroniza, entrar, crear, olvide, cambiaClave, salir, borrarDatos, delCorreo, pendiente, puedeAvisar, avisar, calla, subeAvisos, pruebaAviso, get avisaAqui() { return avisaAqui(); },
  cambio: () => { if (S && estado !== 'espera') luego(1500); },
  get cuenta() { return S; }, get estado() { return estado; }, get ultima() { return ultima; },
  /* La vista previa del artefacto no puede llamar afuera: allí no se ofrece la cuenta. */
  hay: /(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname) };
})(typeof window === 'undefined' ? globalThis : window);
