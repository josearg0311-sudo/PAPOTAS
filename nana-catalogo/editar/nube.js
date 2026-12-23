// Une el editor con la base de Nana Import: acceso con usuario y clave, productos, fotos y guardado de archivos.
{
const SB = 'https://ipezqafjtlpvperazrex.supabase.co', FN = SB + '/functions/v1/nana', LLAVE = 'nana-sesion';
const $ = id => document.getElementById(id);
let token = ''; try { token = localStorage.getItem(LLAVE) || ''; } catch {}
const ponToken = t => { token = t; try { t ? localStorage.setItem(LLAVE, t) : localStorage.removeItem(LLAVE); } catch {} };
window.nanaFoto = (id, chica) => `${SB}/storage/v1/object/public/nana/${id}${chica ? '-m' : ''}.jpg`;
window.nanaPublico = new URL('../', location.href).href.split('#')[0];

const pide = async cuerpo => {
  const f = cuerpo instanceof FormData;
  let r; try { r = await fetch(FN, { method: 'POST', headers: { 'x-nana': token, ...(f ? {} : { 'content-type': 'application/json' }) }, body: f ? cuerpo : JSON.stringify(cuerpo) }); }
  catch { throw { code: 'unavailable' }; }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { ponToken(''); puerta(); }
  if (!r.ok) throw { code: d.error || 'servidor' };
  return d;
};

// ---------- entrar ----------
let abrir; const abierta = new Promise(r => abrir = r);
const codigo = () => (location.hash.match(/^#invita-([\w-]+)$/) || [])[1];
const puerta = () => {
  const c = codigo();
  $('entrar').hidden = false; document.body.classList.add('fuera');
  $('en-t').textContent = c ? 'Crea tu acceso' : 'Entra a tu catálogo';
  $('en-p').textContent = c ? 'Elige un usuario y una clave de 8 letras o números como mínimo. Con ellos entrarás desde cualquier celular o computadora.' : 'Escribe tu usuario y tu clave.';
  $('en-b').textContent = c ? 'Crear y entrar' : 'Entrar'; $('en-clave').autocomplete = c ? 'new-password' : 'current-password';
};
const pasa = () => { $('entrar').hidden = true; document.body.classList.remove('fuera'); abrir(); trae(); };
$('fen').onsubmit = async e => {
  e.preventDefault(); const c = codigo(), b = $('en-b'); b.disabled = true; $('en-e').textContent = '';
  try {
    const d = await pide({ a: c ? 'registra' : 'entra', codigo: c, usuario: $('en-usuario').value, clave: $('en-clave').value });
    ponToken(d.token); $('en-clave').value = ''; if (c) history.replaceState(null, '', location.pathname); pasa();
  } catch (x) {
    $('en-e').textContent = { clave: 'El usuario o la clave no coinciden.', codigo: 'Esta invitación ya se usó o venció. Pide una nueva.', corta: 'La clave necesita 8 letras o números como mínimo.', espera: 'Demasiados intentos. Espera 15 minutos.', unavailable: 'No hay conexión. Intenta otra vez.' }[x.code] || 'No se pudo entrar. Intenta otra vez.';
  }
  b.disabled = false;
};
$('salir').onclick = async () => { await pide({ a: 'sale' }).catch(() => {}); ponToken(''); location.reload(); };

// ---------- datos ----------
let filas = null, ajustes = null, viaje = 0; const oyeP = [], oyeA = [];
const META = { fromCache: false };
const avisaP = () => filas && oyeP.forEach(f => f({ docs: filas.map(x => ({ id: x.id, data: () => x })), metadata: META }));
const avisaA = () => ajustes && oyeA.forEach(f => f({ exists: Object.keys(ajustes).length > 0, data: () => ajustes, metadata: META }));
const trae = async () => {
  if (!token) return; const v = ++viaje;
  try { const d = await pide({ a: 'lista' }); if (v !== viaje) return; // hubo un cambio mientras tanto
    const igual = JSON.stringify([filas, ajustes]) === JSON.stringify([d.prendas, d.ajustes]);
    filas = d.prendas; ajustes = d.ajustes; if (!igual) { avisaA(); avisaP(); }
  } catch {}
};
setInterval(() => { if (!document.hidden) trae(); }, 45000);
addEventListener('visibilitychange', () => { if (!document.hidden) trae(); });
const pon = x => { viaje++; filas = [x, ...(filas || []).filter(y => y.id !== x.id)].sort((a, b) => b.creado - a.creado); avisaP(); };
const doc = ruta => {
  const [col, id] = ruta.split('/');
  if (col === 'ajustes') return { set: async d => { await pide({ a: 'ajustes', datos: d }); viaje++; ajustes = d; avisaA(); }, onSnapshot: f => { oyeA.push(f); avisaA(); } };
  return {
    id,
    set: async d => pon(await pide({ a: 'crea', id, datos: d })),
    update: async d => pon(await pide({ a: 'cambia', id, datos: d })),
    delete: async () => { await pide({ a: 'borra', id }); viaje++; filas = filas.filter(x => x.id !== id); avisaP(); }
  };
};
const db = { doc, collection: c => ({ doc: () => doc(c + '/' + crypto.randomUUID()), onSnapshot: f => { oyeP.push(f); avisaP(); } }) };

const chica = async b => {
  const i = await createImageBitmap(b), k = Math.min(1, 640 / Math.max(i.width, i.height) * 1.25), c = document.createElement('canvas');
  c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .8));
};
const assets = {
  upload: async b => { const f = new FormData(); f.append('grande', b, 'g.jpg'); f.append('chica', await chica(b), 'c.jpg'); return pide(f); },
  delete: id => pide({ a: 'borrafoto', id })
};
// En el celular abre «Compartir» (de ahí sale directo a WhatsApp); en la computadora descarga
const downloads = { save: async ({ filename, data }) => {
  const f = new File([data], filename, { type: filename.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
} };
const piezas = { db, assets, downloads };
window.claude = { use: async n => { await abierta; return piezas[n] || null; } };
if (token && !codigo()) pasa(); else puerta();
}
