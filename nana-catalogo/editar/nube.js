// Habla con la base de Nana Import: acceso, productos, ventas, equipo y fotos.
const Nana = (() => {
const SB = 'https://ipezqafjtlpvperazrex.supabase.co', FN = SB + '/functions/v1/nana?forceFunctionRegion=sa-east-1', K = 'sb_publishable_Fihjr1sqj6X8iYzrIQxAxw_SIlB7WWc', LLAVE = 'nana-sesion', GUARDA = 'nana-datos-1';
const $ = id => document.getElementById(id);
let ultimo = null, antes = '', token = ''; try { token = localStorage.getItem(LLAVE) || ''; } catch {}
const olvida = () => { ultimo = null; antes = ''; try { localStorage.removeItem(GUARDA); } catch {} };
const ponToken = t => { if (t !== token) olvida(); token = t; try { t ? localStorage.setItem(LLAVE, t) : localStorage.removeItem(LLAVE); } catch {} };
const pide = async cuerpo => {
  const f = cuerpo instanceof FormData;
  let r; try { r = await fetch(FN, { method: 'POST', headers: { 'x-nana': token, ...(f ? {} : { 'content-type': 'application/json' }) }, body: f ? cuerpo : JSON.stringify(cuerpo) }); }
  catch { throw { code: 'red' }; }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { ponToken(''); puerta(); }
  if (!r.ok) throw { code: d.error || 'servidor', producto: d.producto };
  return d;
};
// ---------- entrar ----------
const codigo = () => location.hash.match(/^#(invita|clave)-([\w-]+)$/) || [];
let modo = 'entra', espera = false; // entra, crea u olvido. «espera»: el perfil existe y le falta la clave del equipo
const directo = async (f, q) => { let r; try { r = await fetch(`${SB}/rest/v1/rpc/${f}?apikey=${K}`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: typeof q === 'string' ? q : JSON.stringify(q) }); } catch { throw { code: 'red' }; } if (!r.ok) throw { code: 'servidor' }; return r.json(); };
const manda = async (f, q) => { const d = await directo(f, { t: token, ...q }); if (d !== 'ok') throw { code: d }; await trae(); };
const ponWhatsapp = async l => { const d = await directo('nana_pon_whatsapp', { t: token, l }); if (d !== 'ok') throw { code: d }; trae(); };
const ponEquipo = async clave => { const d = await directo('nana_pon_equipo', { t: token, clave }); if (d !== 'ok') throw { code: d }; trae(); };
const puerta = (nota = '') => {
  const [, q, c] = codigo(), cl = q === 'clave', nuevo = modo === 'crea' && !c, olvido = modo === 'olvido' && !c, f = !!c || nuevo || olvido;
  $('entrar').hidden = false; document.body.classList.add('fuera'); $('en-lu').hidden = cl; $('en-usuario').required = !cl; $('en-ln').hidden = !nuevo; const eq = nuevo || (espera && modo === 'entra' && !c); $('en-lq').hidden = !eq; $('en-equipo').required = eq; $('en-nombre').required = nuevo; $('en-e').textContent = '';
  $('en-lk').hidden = $('en-o').hidden = true; if (!c) { $('en-lk').hidden = !olvido; $('en-o').hidden = modo !== 'entra'; } $('en-codigo').required = olvido; $('en-kt').textContent = f || cl ? 'Clave nueva' : 'Clave';
  $('en-t').textContent = cl || olvido ? 'Nueva clave' : f ? 'Crea tu perfil' : 'Bienvenida';
  $('en-p').textContent = nota || (olvido ? 'Escribe tu código de recuperación y elige una clave nueva. Si no guardaste el código, pídele un enlace a la persona principal.' : cl ? 'Escribe una clave de 8 letras o números como mínimo.' : c ? 'Elige un usuario y una clave de 8 letras o números como mínimo. Con ellos entrarás desde cualquier celular o computadora.' : nuevo ? 'Escribe la clave del equipo y elige tu propio usuario y tu clave. Entras de inmediato.' : espera ? 'Tu perfil ya está creado. Escribe la clave del equipo para entrar.' : 'Escribe tu usuario y tu clave.');
  $('en-b').textContent = cl || olvido ? 'Guardar y entrar' : c ? 'Crear y entrar' : nuevo ? 'Crear y entrar' : 'Entrar'; $('en-c').hidden = !!c; $('en-c').textContent = nuevo ? 'Ya tengo perfil' : olvido ? 'Volver' : 'Crear mi perfil'; $('en-clave').autocomplete = f ? 'new-password' : 'current-password';
};
const pasa = () => { $('entrar').hidden = true; document.body.classList.remove('fuera'); trae(); };
$('en-c').onclick = () => { espera = false; modo = modo === 'entra' ? 'crea' : 'entra'; puerta(); }; $('en-o').onclick = () => { espera = false; modo = 'olvido'; puerta(); }; $('en-v').onchange = e => $('en-clave').type = e.target.checked ? 'text' : 'password';
$('fen').onsubmit = async e => {
  e.preventDefault(); const [, q, c] = codigo(), b = $('en-b'), nuevo = modo === 'crea' && !c, olvido = modo === 'olvido' && !c; b.disabled = true; $('en-e').textContent = '';
  try {
    const une = !c && !olvido && !$('en-lq').hidden, d = une ? await directo('nana_une', { equipo: $('en-equipo').value, nombre: nuevo ? $('en-nombre').value : '', usuario: $('en-usuario').value, clave: $('en-clave').value }) : await pide({ a: c ? 'registra' : olvido ? 'rescata' : 'entra', codigo: olvido ? $('en-codigo').value : c, nombre: $('en-nombre').value, usuario: q === 'clave' ? '-' : $('en-usuario').value, clave: $('en-clave').value });
    if (d.error) throw { code: d.error };
    $('en-clave').value = $('en-equipo').value = ''; espera = false;
    modo = 'entra'; $('en-codigo').value = ''; ponToken(d.token); if (c) history.replaceState(null, '', location.pathname); pasa();
  } catch (x) {
    if (x.code === 'pendiente') { espera = true; puerta(); $('en-equipo').focus(); }
    else $('en-e').textContent = { clave: 'El usuario o la clave no coinciden.', rescate: 'El usuario o el código no coinciden, o el código ya se usó.', codigo: 'Este enlace ya se usó o venció. Pide uno nuevo.', ocupado: 'Ese usuario ya existe. Elige otro.', corta: 'La clave necesita 8 letras o números como mínimo.', espera: 'Demasiados intentos. Espera 15 minutos.', equipo: 'La clave del equipo no es correcta. Pídela a la persona principal.', lleno: 'El equipo ya está completo. Avísale a la persona principal.', red: 'No hay conexión. Intenta otra vez.' }[x.code] || (nuevo ? 'No se pudo crear el perfil. Intenta otra vez.' : 'No se pudo entrar. Intenta otra vez.');
  }
  b.disabled = false;
};
const sale = async () => { await pide({ a: 'sale' }).catch(() => {}); ponToken(''); location.reload(); };
// ---------- datos ----------
let viaje = 0, oye = () => {}, falla = () => {};
// Lo último visto se guarda en este equipo para abrir al instante; se borra al cerrar sesión
const guarda = () => { try { localStorage.setItem(GUARDA, JSON.stringify(ultimo)); } catch { try { localStorage.removeItem(GUARDA); } catch {} } };
// La lectura va directo a la base, en un solo viaje: la función a veces está dormida y tarda en despertar.
// La primera ya la pidió la página apenas empezó a abrir (window.leePronto).
const lee = async () => {
  let r; try { const q = JSON.stringify({ t: token, v: antes }), l = window.leePronto; window.leePronto = null; r = l?.q === q && await l.r.catch(() => null) || await fetch(SB + '/rest/v1/rpc/nana_lee?apikey=' + K, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: q }); } catch { throw { code: 'red' }; }
  if (!r.ok) throw { code: 'servidor' }; const d = await r.json(); if (!d) { ponToken(''); puerta(); throw { code: 'sesion' }; } return d;
};
// Una vez por hora y sin hacer esperar: despierta la función, que además hace la copia del día y limpia la papelera
let cuido = 0; const cuida = () => { if (Date.now() - cuido < 36e5) return; cuido = Date.now(); pide({ a: 'lista', v: '' }).then(d => { if (d.lee) { sabe = true; if (ultimo) oye(ultimo); } }).catch(() => { cuido = 0; }); };
let sabe = false;
const trae = async () => {
  if (!token) return; const v = ++viaje;
  try { const d = await lee(); if (v !== viaje) return; falla(''); setTimeout(cuida, 300); if (!d.igual) { antes = d.v || ''; ultimo = d; oye(d); guarda(); } }
  catch (e) { if (v === viaje && e.code !== 'sesion') falla('Sin conexión con tu catálogo. Se volverá a intentar en un momento.'); }
};
// Los cambios de un producto se ven de inmediato; lo demás espera la lectura completa
const hace = async c => {
  const d = await pide(c), L = ultimo?.prendas;
  if (L && ['crea', 'cambia', 'borra'].includes(c.a)) {
    ultimo.prendas = c.a === 'borra' ? L.filter(x => x.id !== c.id) : c.a === 'crea' ? [d, ...L] : L.map(x => x.id === d.id ? d : x);
    oye(ultimo); trae();
  } else await trae();
  return d;
};
// Cada 8 segundos se mira solo la marca de cambio, que pesa casi nada; si otra persona cambió algo, recién se baja
let marca = '';
const mira = async () => {
  if (document.hidden || !token || !ultimo) return;
  try { const r = await fetch(SB + '/rest/v1/nana_ajustes?select=version&apikey=' + K), v = (await r.json())[0]?.version; if (v && v !== marca) { marca = v; await trae(); } } catch {}
};
setInterval(mira, 8000); setInterval(() => { if (!document.hidden) trae(); }, 45000);
addEventListener('visibilitychange', () => { if (!document.hidden) trae(); }); addEventListener('online', trae);
const chica = async b => {
  const i = await createImageBitmap(b), k = Math.min(1, 640 / Math.max(i.width, i.height)), c = document.createElement('canvas');
  c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .78));
};
const sube = async b => { const f = new FormData(); f.append('grande', b, 'g.jpg'); f.append('chica', await chica(b), 'c.jpg'); return (await pide(f)).id; };
return {
  // Pagos y plazos de los pedidos; «falta:…» dice qué producto no alcanza
  cobro: (a, q) => manda('nana_cobro', { a, ...q }).catch(e => { const m = /^falta:(.*)/.exec(e.code); throw m ? { code: 'falta', producto: m[1] } : e; }), verCaptura: id => directo('nana_cobro', { t: token, a: 'ver', id }),
  ponEquipo, ponWhatsapp, ponSecciones: (l, q = []) => manda('nana_pon_secciones', { l, q }), ponGrupo: g => manda('nana_pon_grupo', { g }), ponPagos: l => manda('nana_pon_pagos', { l }), deuda: (a, d) => manda('nana_deuda', { a, d }), vistas: () => directo('nana_vistas', token), sabeLeer: () => sabe, pide, hace, sube, sale, trae, foto: (id, ch) => `${SB}/storage/v1/object/public/nana/${id}${ch ? '-m' : ''}.jpg`,
  publico: new URL('../', location.href).href.split(/[#?]/)[0], tieneSesion: () => !!token,
  empieza: (f, g) => { oye = f; falla = g; if (token && !codigo()[2]) { try { const d = JSON.parse(localStorage.getItem(GUARDA)); if (d?.prendas && d.yo) { ultimo = d; antes = d.v || ''; oye(d); } } catch {} pasa(); } else puerta(); }, reabre: () => { if (codigo()[2]) puerta(); }
};
})();
addEventListener('hashchange', () => Nana.reabre());
