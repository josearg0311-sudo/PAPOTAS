// Dibuja las páginas del catálogo para el PDF.
const Hojas = (() => {
let cfg = {};
const imagen = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('imagen')); i.src = src; });
// Se lee como blob para que el lienzo se pueda exportar
const imagenDe = async url => {
  try { const r = await fetch(url); if (!r.ok) throw 0; const u = URL.createObjectURL(await r.blob()); try { return await imagen(u); } finally { URL.revokeObjectURL(u); } }
  catch { return imagen(url); }
};
const aJpeg = (img, max) => new Promise((ok, no) => {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  c.toBlob(b => b ? ok(b) : no(new Error('jpeg')), 'image/jpeg', .88);
});

const titulo = i => i.marca || i.prenda || 'Sin nombre';
// ---------- páginas del catálogo ----------
const W = 1080, H = 1350;
const T = {
  nana: { f: '#fdeef1', n: '#2a1219', s: '#7a5a64', c: '#b31237' },
  rojo: { f: '#fff5f7', n: '#2a1219', s: '#7a5a64', c: '#b31237', tapa: { f: '#cf1b42', n: '#fff', s: '#ffe3e9', c: '#fff' } },
  navidad: { f: '#0f4035', n: '#ffffff', s: '#d5e8e1', c: '#ffffff' }
};
const TIT = '400 #px Playball, cursive', BOD = '700 #px Figtree, sans-serif', FIG = '400 #px Figtree, sans-serif', FIGB = '700 #px Figtree, sans-serif';
const estrella = (x, cx, cy, r, color, giro) => {
  x.save(); x.translate(cx, cy); x.rotate(giro); x.fillStyle = color; x.beginPath();
  for (let k = 0; k < 16; k++) { const q = k % 2 ? r * .36 : r * [1, .8, .95, .75][k / 2 % 4], g = k * Math.PI / 8; x.lineTo(Math.cos(g) * q, Math.sin(g) * q); }
  x.fill(); x.restore();
};
// Escribe y achica la letra hasta que entre
const linea = (x, s, a, y, max, tam, fuente) => { do x.font = fuente.replace('#', tam); while (x.measureText(s).width > max && --tam > 16); x.fillText(s, a, y); };
const parrafo = (x, s, max) => { const o = ['']; for (const p of s.split(/\s+/)) { const n = (o.at(-1) + ' ' + p).trim(); if (x.measureText(n).width > max && o.at(-1)) o.push(p); else o[o.length - 1] = n; } return o; };
const base = t => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = t.f; x.fillRect(0, 0, W, H); return [c, x];
};
// Foto recortada para llenar su espacio; r = radio de cada esquina
const foto = (x, img, a, b, w, h, r) => {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / k, sh = h / k;
  x.save(); x.beginPath(); x.roundRect(a, b, w, h, r); x.clip(); x.fillStyle = '#fff'; x.fillRect(a, b, w, h);
  x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) * .3, sw, sh, a, b, w, h); x.restore();
};
// La etiqueta del logo, con el precio adentro
const etiqueta = (x, s, der, cy, tam) => {
  x.font = FIGB.replace('#', tam); const h = tam * 1.9, p = h * .42, w = x.measureText(s).width + p + tam * 1.55, a = der - w;
  x.save(); x.translate(der, cy); x.rotate(-.05); x.translate(-der, -cy);
  x.fillStyle = '#d91f47'; x.strokeStyle = '#fff'; x.lineWidth = tam * .12; x.lineJoin = 'round'; x.beginPath();
  x.moveTo(a, cy); x.lineTo(a + p, cy - h / 2); x.lineTo(der, cy - h / 2); x.lineTo(der, cy + h / 2); x.lineTo(a + p, cy + h / 2); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(a + p * 1.05, cy, tam * .16, 0, 7); x.fill();
  x.fillText(s, a + p + tam * .75, cy + tam * .36); x.restore();
};
const pie = (x, t) => {
  if (t === T.navidad) {
    for (let k = -40; k < W; k += 60) { x.fillStyle = '#fff'; x.fillRect(k, H - 18, 60, 18); x.fillStyle = '#d91f47'; x.beginPath(); x.moveTo(k, H); x.lineTo(k + 15, H - 18); x.lineTo(k + 45, H - 18); x.lineTo(k + 30, H); x.fill(); }
  }
  x.fillStyle = t.c; linea(x, 'Nana Import', 70, H - 40, 300, 36, TIT);
  if (cfg.contacto) { x.fillStyle = t.s; x.textAlign = 'right'; linea(x, cfg.contacto, W - 70, H - 42, 560, 25, FIG); x.textAlign = 'left'; }
};
const portada = (t, logo, fotos) => {
  const m = t === T.navidad; t = t.tapa || t;
  const [c, x] = base(t);
  foto(x, fotos[0], 420, 60, 600, 860, 300);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(250, 720, 202, 0, 7); x.fill(); foto(x, fotos[1], 62, 532, 376, 376, 188);
  x.drawImage(logo, 62, 62, 320, 320);
  if (m) { estrella(x, 1000, 860, 74, '#d91f47', .3); estrella(x, 960, 1130, 46, '#7fb069', .5); }
  x.fillStyle = t.c; linea(x, 'Catálogo', 56, 1150, 960, 250, TIT);
  x.fillStyle = t.s; linea(x, 'Compra fácil, recibe seguro', 70, 1222, 800, 36, FIG); pie(x, t); return c;
};
const pasos = t => {
  const [c, x] = base(t); x.fillStyle = t.c; linea(x, 'Cómo comprar', 66, 220, 940, 130, TIT);
  const L = cfg.pasos.split('\n').map(s => s.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean); let tam = 44, r;
  do { x.font = FIG.replace('#', tam); r = L.map(s => parrafo(x, s, 820)); } while (r.flat().length * tam * 1.35 + r.length * 46 > 900 && --tam > 18);
  let y = 350;
  r.forEach((g, k) => { x.fillStyle = t.c; linea(x, String(k + 1), 72, y + 6, 80, Math.round(tam * 1.7), BOD); x.fillStyle = t.n; x.font = FIG.replace('#', tam); for (const s of g) { x.fillText(s, 170, y); y += tam * 1.35; } y += 46; });
  pie(x, t); return c;
};
// Cada diseño: foto (a, b, w, h), inicio del texto (ty) y tamaños de letra
const ACOMODO = {
  1: () => ({ a: 0, b: 0, w: W, h: 930, r: 0, tx: 70, ty: 1032, max: 940, g: 70, m: 36, e: 58, d: 70 }),
  2: k => ({ a: 70 + k * 485, b: 70 + k * 70, w: 455, h: 780, r: 34, ty: 930 + k * 70, g: 50, m: 31, e: 42 }),
  3: k => k ? { a: 630, b: 70 + (k - 1) * 600, w: 380, h: 390, r: 34, ty: 522 + (k - 1) * 600, g: 38, m: 26, e: 32 } : { a: 70, b: 70, w: 520, h: 900, r: 34, ty: 1046, g: 54, m: 32, e: 46 },
  4: k => ({ a: 70 + k % 2 * 485, b: 60 + (k >> 1) * 605, w: 455, h: 400, r: 34, ty: 514 + (k >> 1) * 605, g: 38, m: 26, e: 34 }),
  6: k => ({ a: 60 + k % 3 * 330, b: 60 + (k / 3 | 0) * 605, w: 300, h: 400, r: 34, ty: 512 + (k / 3 | 0) * 605, g: 34, m: 24, e: 27 })
};
const hoja = async (t, grupo) => {
  const [c, x] = base(t), n = grupo.length === 5 ? 6 : grupo.length;
  for (const [k, i] of grupo.entries()) {
    const p = ACOMODO[n](k), tx = p.tx ?? p.a + 4, max = p.max ?? p.w - 8;
    foto(x, await imagenDe(Nana.foto(i.foto)), p.a, p.b, p.w, p.h, p.r);
    if (i.precio != null) etiqueta(x, cfg.moneda + i.precio.toFixed(2), p.a + p.w - (p.d ?? -8), p.b + p.h - p.e * 1.7, p.e);
    let y = p.ty; x.fillStyle = t.n; linea(x, titulo(i), tx, y, max, p.g, BOD);
    x.fillStyle = t.s; x.font = FIG.replace('#', p.m); y += p.m * .15;
    const L = []; if (i.marca && i.prenda) { const q = parrafo(x, i.prenda, max); L.push(...(q.length > 2 ? [q[0], q.slice(1).join(' ')] : q)); }
    for (const [a, b] of Tipos.lista(i).slice(0, n === 1 ? 5 : 3)) L.push(a + ': ' + b);
    for (const s of L) { y += p.m * 1.32; linea(x, s, tx, y, max, p.m, FIG); }
  }
  pie(x, t); return c;
};
const FUENTES = [TIT, BOD, FIG, FIGB].map(f => f.replace('#', 40));
return { W, H, T, portada, pasos, hoja, imagenDe, aJpeg, imagen, FUENTES, usa: c => cfg = c };
})();
