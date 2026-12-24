// Tipos de producto y las especificaciones que se piden en cada uno. Lo usan el catálogo y la administración.
const Tipos = (() => {
const COL = ['color', ['Negro', 'Blanco', 'Gris', 'Beige', 'Azul', 'Rojo', 'Rosado', 'Verde']], GAR = ['Garantía', ['Sin garantía', '3 meses', '6 meses', '1 año']], EST = ['Condición', ['Nuevo sellado', 'Nuevo sin caja', 'Seminuevo']];
// «color» y «talla» son datos propios del producto; lo demás se guarda como [nombre, valor]
const T = {
  ropa: { n: 'Ropa', re: /polo|camis|blusa|pantal|jean|short|vestido|casaca|chompa|polera|falda|buzo|legging|chaqueta|abrigo|ropa|medias|pijama|\btops?\b|bividi|sudadera|hoodie|enterizo|bikini|sweater|su[eé]ter|cardigan|conjunto|leggin/, c: [['talla', ['XS', 'S', 'M', 'L', 'XL', 'XXL']], COL, ['Para', ['Mujer', 'Hombre', 'Unisex', 'Niños']], ['Material']] },
  calzado: { n: 'Zapatillas', re: /zapat|sandalia|bota|calzado|tacos|sneaker|croc/, c: [['talla', ['36', '37', '38', '39', '40', '41', '42']], COL, ['Para', ['Mujer', 'Hombre', 'Unisex', 'Niños']], ['Talla US']] },
  tecnologia: { n: 'Tecnología', re: /celular|iphone|samsung galaxy|laptop|tablet|ipad|aud[ií]fono|airpods|parlante|smartwatch|reloj inteligente|cargador|consola|c[aá]mara|mouse|teclado|xiaomi|memoria|usb/, c: [['Modelo'], ['Capacidad', ['64 GB', '128 GB', '256 GB', '512 GB']], COL, EST, GAR, ['Batería'], ['Compatible con']] },
  artefactos: { n: 'Artefactos', re: /licuadora|freidora|plancha|cafetera|olla|microondas|aspiradora|ventilador|batidora|hervidor|horno|tostadora|extractor|refriger|lavadora|televisor|\btv\b|secadora|artefacto/, c: [['Modelo'], ['Voltaje', ['110 V', '220 V', 'Bivolt']], ['Capacidad'], ['Potencia'], COL, ['Medidas'], EST, GAR] },
  accesorios: { n: 'Accesorios', re: /cartera|bolso|mochila|billetera|gorra|lentes|collar|aretes|pulsera|anillo|reloj|correa|morral|canguro|accesorio/, c: [COL, ['Material'], ['Medidas'], ['Para', ['Mujer', 'Hombre', 'Unisex', 'Niños']]] },
  belleza: { n: 'Belleza', re: /perfume|colonia|crema|maquillaje|labial|shampoo|splash|s[eé]rum|rubor|m[aá]scara|locion|loción|body/, c: [['Contenido', ['50 ml', '100 ml', '200 ml', '250 ml']], ['Tono o aroma'], ['Para', ['Mujer', 'Hombre', 'Unisex']], ['Vence']] },
  hogar: { n: 'Hogar y juguetes', re: /juguete|mu[ñn]ec|lego|s[aá]bana|toalla|vaso|termo|taza|decoraci|l[aá]mpara|edred|hogar/, c: [['Medidas'], ['Material'], COL, ['Edad recomendada']] },
  otros: { n: 'Otros', re: /(?!)/, c: [['Modelo'], COL, ['Medidas']] }
};
const adivina = t => { t = String(t).toLowerCase(); return Object.keys(T).find(k => T[k].re.test(t)) || ''; };
// Si nadie eligió el tipo, vale el que dice el nombre: «Camisa» es ropa y «Laptop» es tecnología
const completa = L => L.map(i => i.tipo ? i : { ...i, tipo: adivina(`${i.prenda} ${i.marca}`) });
const conTalla = t => t === 'ropa' || t === 'calzado';
// Todas las especificaciones de un producto, en orden, como [nombre, valor]
// Un producto con varias tallas o colores trae «variantes»: [{ t: talla, c: color, n: unidades, a: apartadas }]
const parte = s => { const ya = new Set(); return String(s ?? '').split(/[,;\n]/).map(x => x.trim()).filter(x => x && !ya.has(x.toLowerCase()) && ya.add(x.toLowerCase())); };
// Cruza tallas con colores. Con una sola talla y un solo color no hace falta: devuelve vacío.
const cruza = (T, C, cuantas) => T.length < 2 && C.length < 2 ? [] : (C.length ? C : ['']).flatMap(c => (T.length ? T : ['']).map(t => ({ t: t.slice(0, 20).trim(), c: c.slice(0, 40).trim() }))).map(v => ({ ...v, n: cuantas(v) }));
const libres = v => Math.max(0, v.n - (v.a || 0));
// Lo que se ofrece: las tallas o colores que todavía quedan (si no queda ninguno, todos)
const opciones = (i, k) => { const V = i.variantes || [], L = V.filter(v => libres(v) > 0), u = k === 't' ? i.talla : i.color; return V.length ? [...new Set((L.length ? L : V).map(v => v[k]).filter(Boolean))] : u ? [u] : []; };
const uno = (i, k, a, b) => { const L = opciones(i, k); return L.length && [L.length > 1 ? b : a, L.join(', ')]; };
const lista = i => [uno(i, 'c', 'Color', 'Colores'), uno(i, 't', 'Talla', 'Tallas'), ...(Array.isArray(i.specs) ? i.specs : [])].filter(Boolean);
const corta = i => [opciones(i, 'c').join(', '), (x => x && x.join(' '))(uno(i, 't', 'Talla', 'Tallas')), ...(i.specs || []).filter(s => !['Garantía', 'Para', 'Material'].includes(s[0])).map(s => s[1])].filter(Boolean).slice(0, 3).join(', ');
return { parte, cruza, libres, opciones, T, adivina, completa, conTalla, lista, corta, nombre: t => T[t]?.n || '' };
})();
