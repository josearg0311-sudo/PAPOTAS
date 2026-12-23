// Habla con la base de Nana Import: acceso, productos, ventas, equipo y fotos.
const Nana = (() => {
const SB = 'https://ipezqafjtlpvperazrex.supabase.co', FN = SB + '/functions/v1/nana', LLAVE = 'nana-sesion';
const $ = id => document.getElementById(id);
let token = ''; try { token = localStorage.getItem(LLAVE) || ''; } catch {}
const ponToken = t => { token = t; try { t ? localStorage.setItem(LLAVE, t) : localStorage.removeItem(LLAVE); } catch {} };
const pide = async cuerpo => {
  const f = cuerpo instanceof FormData;
  let r; try { r = await fetch(FN, { method: 'POST', headers: { 'x-nana': token, ...(f ? {} : { 'content-type': 'application/json' }) }, body: f ? cuerpo : JSON.stringify(cuerpo) }); }
  catch { throw { code: 'red' }; }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { ponToken(''); puerta(); }
  if (!r.ok) throw { code: d.error || 'servidor' };
  return d;
};
// ---------- entrar ----------
const codigo = () => location.hash.match(/^#(invita|clave)-([\w-]+)$/) || [];
const puerta = () => {
  const [, q, c] = codigo(), cl = q === 'clave';
  $('entrar').hidden = false; document.body.classList.add('fuera'); $('en-lu').hidden = cl; $('en-usuario').required = !cl;
  $('en-t').textContent = cl ? 'Nueva clave' : c ? 'Crea tu acceso' : 'Bienvenida';
  $('en-p').textContent = cl ? 'Escribe una clave de 8 letras o números como mínimo.' : c ? 'Elige un usuario y una clave de 8 letras o números como mínimo. Con ellos entrarás desde cualquier celular o computadora.' : 'Escribe tu usuario y tu clave.';
  $('en-b').textContent = cl ? 'Guardar y entrar' : c ? 'Crear y entrar' : 'Entrar'; $('en-clave').autocomplete = c ? 'new-password' : 'current-password';
};
const pasa = () => { $('entrar').hidden = true; document.body.classList.remove('fuera'); trae(); };
$('fen').onsubmit = async e => {
  e.preventDefault(); const [, q, c] = codigo(), b = $('en-b'); b.disabled = true; $('en-e').textContent = '';
  try {
    const d = await pide({ a: c ? 'registra' : 'entra', codigo: c, usuario: q === 'clave' ? '-' : $('en-usuario').value, clave: $('en-clave').value });
    ponToken(d.token); $('en-clave').value = ''; if (c) history.replaceState(null, '', location.pathname); pasa();
  } catch (x) {
    $('en-e').textContent = { clave: 'El usuario o la clave no coinciden.', codigo: 'Este enlace ya se usó o venció. Pide uno nuevo.', ocupado: 'Ese usuario ya existe. Elige otro.', corta: 'La clave necesita 8 letras o números como mínimo.', espera: 'Demasiados intentos. Espera 15 minutos.', red: 'No hay conexión. Intenta otra vez.' }[x.code] || 'No se pudo entrar. Intenta otra vez.';
  }
  b.disabled = false;
};
const sale = async () => { await pide({ a: 'sale' }).catch(() => {}); ponToken(''); location.reload(); };
// ---------- datos ----------
let viaje = 0, antes = '', oye = () => {}, falla = () => {};
const trae = async () => {
  if (!token) return; const v = ++viaje;
  try { const d = await pide({ a: 'lista' }); if (v !== viaje) return; falla(''); const s = JSON.stringify(d); if (s !== antes) { antes = s; oye(d); } }
  catch (e) { if (v === viaje && e.code !== 'sesion') falla('Sin conexión con tu catálogo. Se volverá a intentar en un momento.'); }
};
const hace = async c => { const d = await pide(c); await trae(); return d; };
setInterval(() => { if (!document.hidden) trae(); }, 30000);
addEventListener('visibilitychange', () => { if (!document.hidden) trae(); }); addEventListener('online', trae);
const chica = async b => {
  const i = await createImageBitmap(b), k = Math.min(1, 800 / Math.max(i.width, i.height)), c = document.createElement('canvas');
  c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .8));
};
const sube = async b => { const f = new FormData(); f.append('grande', b, 'g.jpg'); f.append('chica', await chica(b), 'c.jpg'); return (await pide(f)).id; };
return {
  pide, hace, sube, sale, trae, foto: (id, ch) => `${SB}/storage/v1/object/public/nana/${id}${ch ? '-m' : ''}.jpg`,
  publico: new URL('../', location.href).href.split(/[#?]/)[0], tieneSesion: () => !!token,
  empieza: (f, g) => { oye = f; falla = g; if (token && !codigo()[2]) pasa(); else puerta(); }, reabre: () => { if (codigo()[2]) puerta(); }
};
})();
addEventListener('hashchange', () => Nana.reabre());
