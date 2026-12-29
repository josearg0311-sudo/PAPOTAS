// Lee un chat exportado de WhatsApp (un .zip, o el .txt con sus fotos) y saca los productos: cada foto con su mensaje.
// Todo pasa dentro del celular: del chat solo se suben los productos que se eligen.
const Chat = (() => {
const IMG = /\.(jpe?g|png|webp)$/i, MAX = 6, JUNTAS = 3 * 60e3;
const TABLA = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (let k = 0; k < b.length; k++) c = TABLA[(c ^ b[k]) & 255] ^ (c >>> 8); return ~c >>> 0; };
const hex = n => (n >>> 0).toString(16).padStart(8, '0');
// Con la huella de la foto sale siempre el mismo id: la misma foto nunca se sube dos veces, ni desde otro celular
const idDe = (c, t) => { const a = hex(t); return `${hex(c)}-${a.slice(0, 4)}-4${a.slice(4, 7)}-8${a[7]}00-6e616e610000`; };
const tipoDe = n => /png$/i.test(n) ? 'image/png' : /webp$/i.test(n) ? 'image/webp' : 'image/jpeg';

// Abre el zip leyendo solo el índice; cada foto se saca recién cuando hace falta
const zip = async f => {
  const cola = new DataView(await f.slice(Math.max(0, f.size - 65557)).arrayBuffer()); let p = cola.byteLength - 22;
  while (p >= 0 && cola.getUint32(p, true) !== 0x06054b50) p--; if (p < 0) throw { code: 'zip' };
  const n = cola.getUint16(p + 10, true), largo = cola.getUint32(p + 12, true), desde = cola.getUint32(p + 16, true); if (desde === 0xffffffff || n === 0xffff) throw { code: 'enorme' };
  const b = await f.slice(desde, desde + largo).arrayBuffer(), d = new DataView(b), L = []; let q = 0;
  for (let k = 0; k < n; k++) {
    if (d.getUint32(q, true) !== 0x02014b50) throw { code: 'zip' };
    const modo = d.getUint16(q + 10, true), c = d.getUint32(q + 16, true), z = d.getUint32(q + 20, true), t = d.getUint32(q + 24, true), nl = d.getUint16(q + 28, true), en = d.getUint32(q + 42, true);
    const nombre = new TextDecoder().decode(new Uint8Array(b, q + 46, nl)).split('/').pop(); q += 46 + nl + d.getUint16(q + 30, true) + d.getUint16(q + 32, true);
    const saca = async () => {
      const h = new DataView(await f.slice(en, en + 30).arrayBuffer()), i = en + 30 + h.getUint16(26, true) + h.getUint16(28, true), x = f.slice(i, i + z);
      if (modo === 0) return new Blob([x], { type: tipoDe(nombre) }); if (modo !== 8) throw { code: 'zip' };
      return new Blob([await new Response(x.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()], { type: tipoDe(nombre) });
    };
    if (nombre) L.push({ nombre, id: idDe(c, t), saca });
  }
  return L;
};
const suelto = async f => ({ nombre: f.name, id: IMG.test(f.name) ? idDe(crc(new Uint8Array(await f.arrayBuffer())), f.size) : '', saca: async () => f });
const esZip = f => /zip/i.test(f.type) || /\.zip$/i.test(f.name), esTexto = f => /\.txt$/i.test(f.name) || f.type === 'text/plain';

// «28/12/2026, 11:25 p. m. - Nana: …» en Android, «[28/12/26, 11:25:03 p. m.] Nana: …» en iPhone
const CABEZA = /^\[?(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(?:([ap])\.?\s*m\.?)?\]?\s*(?:-\s+)?(.*)$/i;
const mensajes = t => {
  const M = []; let m = null;
  for (const l of t.replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g, '').replace(/[\u202f\u00a0]/g, ' ').split(/\r?\n/)) {
    const c = l.match(CABEZA); if (!c) { if (m) m.t += '\n' + l; continue; }
    const q = c[8].match(/^([^:]{1,80}): ?(.*)$/); m = q ? { f: c, quien: q[1], t: q[2] } : null; if (m) M.push(m); // sin nombre es un aviso del grupo
  }
  const gringo = M.some(x => +x.f[2] > 12 && +x.f[1] <= 12) && !M.some(x => +x.f[1] > 12); // mes/día/año
  for (const x of M) {
    let [, a, b, c, h, mi, s, ap] = x.f; h = +h; if (ap) h = h % 12 + (/p/i.test(ap) ? 12 : 0);
    const [y, mes, d] = a.length === 4 ? [a, b, c] : gringo ? [c, a, b] : [c, b, a]; x.hora = new Date(+y < 100 ? 2000 + +y : +y, mes - 1, d, h, mi, s || 0).getTime();
  }
  return M;
};
// Prepara el texto para leeMensaje: precio de antes aparte, «1,299» y «89 soles» como se debe
const S = '(?:s\\/\\.?|soles)', ANTES = new RegExp(`(?:antes|precio\\s+(?:normal|regular|anterior|original|de lista))[^\\d\\n]{0,24}(\\d+(?:\\.\\d{1,2})?)(?:\\s*soles)?`, 'i');
const ordena = t => {
  t = t.replace(/<[^<>\n]*edit[^<>\n]*>/gi, '').replace(/[*_~`]/g, '').replace(/(\d)[.,](\d{3})(?!\d)/g, '$1$2').trim(); let antes = null;
  const a = t.match(ANTES); if (a && new RegExp(S, 'i').test(t.replace(a[0], ''))) { antes = +a[1]; t = t.replace(a[0], ''); }
  t = t.replace(/(^|[^\d/.])(\d+(?:\.\d{1,2})?)\s*soles\b/gi, '$1S/$2'); return { t: t.replace(/\n{2,}/g, '\n').trim(), antes };
};
const conPrecio = t => /s\/\.?\s*\d|\d\s*soles\b/i.test(t);

const lee = async archivos => {
  let E = []; for (const f of archivos) E.push(...(esZip(f) ? await zip(f) : [await suelto(f)]));
  const doc = E.filter(x => /\.txt$/i.test(x.nombre)); if (!doc.length) throw { code: 'sintexto' };
  const F = new Map(E.filter(x => IMG.test(x.nombre) && !/^STK-|sticker/i.test(x.nombre)).map(x => [x.nombre.toLowerCase(), x])), L = []; let faltan = 0, fin = 0;
  for (const x of doc) {
    let ult = null, solas = [];
    const pone = (fotos, m, t) => { ult = { fotos, texto: t, hora: m.hora, quien: m.quien }; L.push(ult); }, suelta = () => { if (solas.length) for (const s of solas) pone([s.foto], s, ''); solas = []; };
    for (const m of mensajes(await (await x.saca()).text())) {
      fin = Math.max(fin, m.hora);
      const n = m.t.match(/([^\s<>:/()]+\.(?:jpe?g|png|webp))\s*[()>]/i) || m.t.match(/^([^\s<>:/()]+\.(?:jpe?g|png|webp))\s*$/im), foto = n && F.get(n[1].toLowerCase());
      const t = m.t.split('\n').filter(l => !(n && l.includes(n[1]))).join('\n').trim();
      if (n && !foto || /^<[^<>]*(omitid|omitted)[^<>]*>/i.test(m.t)) { faltan++; if (solas.length) suelta(); ult = null; continue; }
      const cerca = y => y && y.quien === m.quien && m.hora - y.hora <= JUNTAS;
      if (foto && t) { suelta(); pone([foto], m, t); }
      else if (foto) { if (!solas.length && cerca(ult) && ult.texto && ult.fotos.length < MAX) ult.fotos.push(foto); else { if (solas.length && !cerca(solas.at(-1))) suelta(); solas.push({ foto, hora: m.hora, quien: m.quien }); } }
      else if (solas.length && cerca(solas.at(-1)) && conPrecio(t)) { const f = solas.map(s => s.foto); solas = []; for (let k = 0; k < f.length; k += MAX) pone(f.slice(k, k + MAX), m, t); }
      else { suelta(); ult = null; }
    }
    suelta();
  }
  // Si repitió la publicación, vale la última
  const U = new Map(); for (const p of L) { const k = p.fotos[0].id; U.delete(k); U.set(k, p); }
  return { L: [...U.values()].reverse(), faltan, fin };
};
return { lee, ordena, mensajes, esChat: F => F.some(f => esZip(f) || esTexto(f)) };
})();
