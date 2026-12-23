{
const $ = (i) => document.getElementById(i), M = window.Motor, CLAVE = 'consejero_v1';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const uid = () => Math.random().toString(36).slice(2, 9);
const hoy = () => new Date();
const MONEDAS = ['S/', '$', 'US$', 'RD$', 'MX$', 'COP$', '€', 'Q', 'L', 'C$', 'Bs', '₡', '₲'];
const X = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2.4"/></svg>';

/* --- Con quién es la deuda. Cada clase trae su forma de pago habitual, lo que
   suele pasar si no pagas y un grupo, que decide cómo conviene negociar. --- */
const TIPOS = [
  ['banco', 'Banco o financiera', 'banco', 'cuotas', 'mora'], ['tarjeta', 'Tarjeta de crédito', 'banco', 'cuotas', 'mora'], ['caja', 'Caja o cooperativa', 'banco', 'cuotas', 'mora'],
  ['tienda', 'Tienda o fiado', 'banco', 'cuotas', 'mora'], ['estudio', 'Colegio, instituto o universidad', 'banco', 'cuotas', 'mora'],
  ['persona', 'Familiar o amigo', 'persona', 'libre', 'espera'], ['trato', 'Trato o negocio con alguien', 'persona', 'fecha', 'mora'], ['proveedor', 'Proveedor o socio', 'persona', 'fecha', 'mora'],
  ['prestamista', 'Prestamista particular', 'persona', 'cuotas', 'mora'], ['junta', 'Junta o pandero', 'persona', 'cuotas', 'mora'], ['trabajo', 'Adelanto de sueldo', 'persona', 'cuotas', 'mora'],
  ['alquiler', 'Alquiler atrasado', 'casa', 'fecha', 'corta'], ['servicio', 'Luz, agua o teléfono atrasados', 'casa', 'fecha', 'corta'], ['hipoteca', 'Casa o terreno en cuotas', 'casa', 'cuotas', 'corta'], ['arreglo', 'Arreglos o cosas de la casa', 'casa', 'cuotas', 'mora'],
  ['vehiculo', 'Moto o carro', 'otro', 'cuotas', 'corta'], ['empeno', 'Empeño', 'otro', 'fecha', 'corta'], ['estado', 'Impuestos, municipalidad o multas', 'otro', 'fecha', 'mora'], ['salud', 'Clínica o salud', 'otro', 'fecha', 'mora'], ['otro', 'Otra', 'otro', 'cuotas', 'mora']];
const GRUPOS = [['persona', 'Con personas y tratos'], ['banco', 'Con bancos, cajas y tiendas'], ['casa', 'De la casa'], ['otro', 'Otras']];
const tipoDe = (d) => TIPOS.find((t) => t[0] === d.tipo) || TIPOS[0];
const CLASES = [['corta', 'Me lo cortan o lo pierdo'], ['mora', 'Me cobran mora o quedo mal'], ['espera', 'Puede esperar']];
const elegir = (l, i, k, ops, v, t) => `<label>${t}<select class="in" id="${l}-${E[l][i].id}-${k}" data-l="${l}" data-i="${i}" data-k="${k}">${ops.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;

/* --- Pagos: el libro manda --- */
const hoyT = () => { const f = hoy(); return f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0'); };
const local = (t) => { const [a, m, d] = t.split('-'); return new Date(a, m - 1, d || 1); };
const diaLargo = (t) => { const f = local(t); return f.getDate() + ' de ' + f.toLocaleDateString('es', { month: 'long' }) + (f.getFullYear() !== hoy().getFullYear() ? ' de ' + f.getFullYear() : ''); };
const nomD = (d) => d.nombre || 'Sin nombre';
/* El saldo de cada deuda nunca se escribe a mano: sale de su libro. */
function sync(e) { e.deudas.forEach((d) => { d.saldo = Math.round(M.libro(d, e.pagos).saldo * 100) / 100; }); return e; }
const EJEMPLO = () => {
  const f = hoy();
  const en = (m) => { const d = new Date(f.getFullYear(), f.getMonth() + m, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01'; };
  const mas = (n) => { const d = new Date(f.getFullYear(), f.getMonth(), f.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  return { ejemplo: true, moneda: 'S/', variable: false, fondo: 900,
    ingresos: [{ nombre: 'Sueldo', monto: 3200, dia: 30 }, { nombre: 'Ventas', monto: 700, dia: 15 }],
    gastos: [{ nombre: 'Comida', monto: 720 }, { nombre: 'Transporte', monto: 190 },
      { nombre: 'Salidas', monto: 310, tipo: 'gusto' }, { nombre: 'Suscripciones', monto: 85, tipo: 'gusto' }, { nombre: 'Ropa', monto: 125, tipo: 'gusto' }],
    deudas: [{ id: 'ejtarjeta', nombre: 'Tarjeta de crédito', tipo: 'tarjeta', base: 3300, desde: en(-5), alta: en(-5), tasa: 79, cuota: 270, dia: 28 }, { id: 'ejbanco', nombre: 'Préstamo del banco', base: 5200, desde: en(-5), alta: en(-5), tasa: 18, cuota: 230, dia: 5 }, { id: 'ejprima', nombre: 'Préstamo de mi prima', tipo: 'persona', forma: 'libre', clase: 'espera', base: 600, nota: 'Sin papel. Dijo que cuando pueda.' }, { id: 'ejtrato', nombre: 'Mercadería de Don Lucho', tipo: 'trato', forma: 'fecha', clase: 'mora', base: 850, fecha: mas(24) }],
    cuentas: [{ nombre: 'Alquiler', monto: 900, fecha: mas(9), clase: 'corta', repite: 'mes' }, { nombre: 'Luz y agua', monto: 130, fecha: mas(6), clase: 'corta', repite: 'mes' }, { nombre: 'Internet', monto: 80, fecha: mas(13), clase: 'mora', repite: 'mes' }],
    posibles: [{ nombre: 'Vender la bicicleta', monto: 350, fecha: mas(10), tipo: 'probable' }],
    pagos: [-5, -4, -3, -2, -1, 0].flatMap((m) => [['ejtarjeta', 'Tarjeta de crédito', 270, 28], ['ejbanco', 'Préstamo del banco', 230, 5]].map(([deuda, nombre, monto, dia]) => ({ id: uid(), deuda, nombre, monto, cuota: monto, mes: en(m).slice(0, 7), fecha: M.vence(en(m).slice(0, 7), dia) })))
      .concat({ id: uid(), deuda: 'ejtarjeta', nombre: 'Tarjeta de crédito', monto: 150, cuota: 270, mes: '', fecha: en(-2).slice(0, 8) + '15' }).filter((p) => p.fecha < hoyT()),
    metas: [{ nombre: 'Laptop nueva', total: 2500, guardado: 300, fecha: en(18) }, { nombre: 'Viaje a Cusco', total: 1800, guardado: 0, fecha: en(26) }],
    compra: { modo: 'cuotas', precio: 1500, n: 12, tasa: 45 }, crecer: { ini: 0, mes: 300, tasa: 6, anos: 10 },
    historial: [[-5, -8600, 48], [-4, -8150, 52], [-3, -8240, 51], [-2, -7300, 60], [-1, -6700, 65]].map(([m, neto, nota]) => ({ mes: en(m).slice(0, 7), neto, nota })) };
};
const VACIO = () => ({ moneda: E.moneda, ingresos: [{ nombre: 'Sueldo' }], gastos: ['Comida', 'Transporte'].map((nombre) => ({ nombre })).concat({ nombre: 'Salidas', tipo: 'gusto' }),
  compra: { modo: 'contado', n: 12 }, crecer: { mes: 100, tasa: 5, anos: 10 } });

const GOLPES = [['paro', 'Me quedo sin ingresos', 3, 60, 'meses'], ['gasto', 'Un gasto imprevisto', 3000, 1e9, ''], ['sube', 'Todo sube de precio', 10, 300, '%'], ['sueldo', 'Me aumentan el ingreso', 15, 300, '%']];
/* Todo lo que entra de fuera pasa por aquí: nada sin tipo llega a la pantalla. */
function limpiar(o) {
  o = o && typeof o === 'object' ? o : {};
  const n = (v, t) => M.leerNumero(v, t), s = (v) => String(v == null ? '' : v).slice(0, 60);
  const l = (k, f) => (Array.isArray(o[k]) ? o[k] : []).slice(0, 200).filter((x) => x && typeof x === 'object').map((x) => ({ id: ident(x.id), nombre: s(x.nombre), ...f(x) }));
  const usados = new Set(), ident = (v) => { const i = /^[a-z0-9]{3,16}$/.test(v) && !usados.has(v) ? v : uid(); usados.add(i); return i; };
  const fecha = (v, d) => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) ? v : d, dia = (v) => Math.min(31, Math.round(n(v))), clase = (v, d) => CLASES.some((c) => c[0] === v) ? v : d, cifra = (v) => v == null || !isFinite(v) ? null : Math.max(0, +v), h0 = hoyT();
  const c = o.compra || {}, g = o.crecer || {};
  return sync({ ejemplo: o.ejemplo === true, moneda: MONEDAS.includes(o.moneda) ? o.moneda : 'S/', variable: o.variable === true, fondo: n(o.fondo),
    piso: n(o.piso), probable: o.probable === true, fondoAl: fecha(o.fondoAl, h0) > h0 ? h0 : fecha(o.fondoAl, h0),
    ingresos: l('ingresos', (x) => ({ monto: n(x.monto), dia: dia(x.dia) })),
    cuentas: l('cuentas', (x) => { const f = fecha(x.fecha, ''); return { monto: n(x.monto), fecha: f, dia: dia(x.dia) || +f.slice(8), clase: clase(x.clase, 'mora'), repite: x.repite === 'mes' ? 'mes' : 'no' }; }),
    posibles: l('posibles', (x) => ({ monto: n(x.monto), fecha: fecha(x.fecha, ''), tipo: ['seguro', 'prestado'].includes(x.tipo) ? x.tipo : 'probable' })),
    gastos: l('gastos', (x) => ({ monto: n(x.monto), tipo: x.tipo === 'gusto' ? 'gusto' : 'necesario' })),
    orden: o.orden === 'bola' ? 'bola' : 'cara',
    deudas: l('deudas', (x) => ({ tipo: tipoDe(x)[0], forma: ['fecha', 'libre'].includes(x.forma) ? x.forma : 'cuotas', clase: clase(x.clase, 'mora'), fecha: fecha(x.fecha, ''), nota: String(x.nota || '').slice(0, 160), base: n(x.base == null ? x.saldo : x.base), desde: fecha(x.desde, h0), alta: fecha(x.alta, h0), dia: Math.min(31, Math.round(n(x.dia))), tasa: n(x.tasa, true), cuota: n(x.cuota) })),
    pagos: (Array.isArray(o.pagos) ? o.pagos : []).filter((p) => p && typeof p === 'object' && n(p.monto) > 0 && fecha(p.fecha, '')).slice(-5000)
      .map((p) => ({ id: ident(p.id), deuda: /^[a-z0-9]{3,16}$/.test(p.deuda) ? p.deuda : '', nombre: s(p.nombre), fecha: p.fecha, monto: n(p.monto), cuota: n(p.cuota), mes: /^\d{4}-(0[1-9]|1[0-2])$/.test(p.mes) ? p.mes : '', cerrado: p.cerrado === true, cuenta: p.cuenta === true, interes: cifra(p.interes), capital: cifra(p.capital) })),
    movs: l('movs', (x) => ({ monto: n(x.monto), fecha: fecha(x.fecha, h0), tipo: x.tipo === 'ingreso' ? 'ingreso' : 'gasto' })),
    metas: l('metas', (x) => ({ total: n(x.total), guardado: n(x.guardado), fecha: /^\d{4}-\d\d-\d\d$/.test(x.fecha) ? x.fecha : '' })),
    historial: (Array.isArray(o.historial) ? o.historial : []).filter((h) => h && /^\d{4}-(0[1-9]|1[0-2])$/.test(h.mes) && isFinite(h.neto) && isFinite(h.nota))
      .map((h) => ({ mes: h.mes, neto: +h.neto, nota: Math.round(+h.nota) })).sort((a, b) => a.mes.localeCompare(b.mes)).slice(-120),
    golpes: Object.fromEntries(GOLPES.map(([k, , def, max]) => { const g = (o.golpes || {})[k] || {}; return [k, { on: g.on === true, v: g.v == null ? def : Math.min(max, n(g.v, k !== 'gasto')) }]; })),
    dextra: o.dextra == null ? null : n(o.dextra),
    compra: { modo: c.modo === 'cuotas' ? 'cuotas' : 'contado', precio: n(c.precio), n: Math.min(600, n(c.n)), tasa: n(c.tasa, true) },
    crecer: { ini: n(g.ini), mes: n(g.mes), tasa: Math.min(100, n(g.tasa, true)), anos: Math.min(60, Math.round(n(g.anos))) } });
}

let E = null, extra = 0, puedeGuardar = true, previo = null, reloj;
try { const g = localStorage.getItem(CLAVE); if (g && Nube.vale(JSON.parse(g).cta)) E = limpiar(JSON.parse(g)); } catch (e) { puedeGuardar = false; }
if (!E) E = limpiar(EJEMPLO());
/* Al tocar el ejemplo pasa a ser tuyo: se van los pagos y el historial inventados. */
function mio() { if (E.ejemplo) { E.ejemplo = false; E.historial = []; E.pagos = []; const h = hoyT(); E.deudas.forEach((d) => { d.base = d.saldo; d.desde = d.alta = h; }); } }
function guardar() { if (Nube.ajena()) return; try { localStorage.setItem(CLAVE, JSON.stringify({ ...E, cta: Nube.duenio })); puedeGuardar = true; } catch (e) { puedeGuardar = false; } $('singuardar').hidden = puedeGuardar; Nube.cambio(); }

/* --- Textos --- */
const din = (n) => (n < 0 && Math.round(n) ? '−' : '') + E.moneda + '\u00a0' + Math.abs(Math.round(n)).toLocaleString('en-US');
const pct = (x) => Math.round(x * 100) + '\u00a0%';
const fechaEn = (m) => { const f = hoy(), d = new Date(f.getFullYear(), f.getMonth() + m, 1); return d.toLocaleDateString('es', { month: 'long' }) + ' de ' + d.getFullYear(); };
const corta = (m) => { const f = hoy(), d = new Date(f.getFullYear(), f.getMonth() + m, 1); return d.toLocaleDateString('es', { month: 'short' }).replace('.', '') + ' ' + d.getFullYear(); };
const dura = (m) => { if (m < 12) return m + (m === 1 ? ' mes' : ' meses'); const a = Math.floor(m / 12), r = m % 12; return a + (a === 1 ? ' año' : ' años') + (r ? ' y ' + r + (r === 1 ? ' mes' : ' meses') : ''); };
const meses1 = (x) => { const v = x >= 100 ? '100+' : (Math.floor(x * 10) / 10).toLocaleString('es'); return v + (v === '1' ? ' mes' : ' meses'); };
const tope = (el, max, v) => { el.max = max; el.step = max > 20000 ? 500 : max > 4000 ? 50 : 10; el.value = v; el.style.setProperty('--p', (max ? el.value / max * 100 : 0) + '%'); };

/* --- Quipu ---
   Del cordón principal cuelga un cordel por logro, en orden de fecha. Los nudos
   escriben el monto en base diez, como en los quipus: un grupo por cifra, las
   unidades en la punta y todos los cordeles alineados por posición.
   En el teléfono el cordón va de pie y los cordeles se tienden de lado. */
const LINEAS = [['fondo', 'Fondo'], ['deudas', 'Deudas'], ['metas', 'Metas'], ['inversion', 'Inversión']];
const color = (l) => `var(--l${LINEAS.findIndex((x) => x[0] === l) + 1})`;
const LUGAR = ['1', '10', '100', '1,000', '10 mil', '100 mil', '1 M', '10 M', '100 M', 'mil M', '10 mil M', '100 mil M', 'billón', '10 bill.', '100 bill.'];
let primera = true;
function rotulo(h) {
  const gana = h.antes && h.mes ? h.antes - h.mes : 0;
  return `<b>${esc(h.nombre)}</b><span>${h.mes === 0 ? 'Ya lo tienes' : h.mes === null ? 'Sin fecha' : corta(h.mes)}</span><span>${esc(din(h.vale))}</span>` +
    (gana > 0 ? `<em>${dura(gana)} antes</em>` : h.antes === null && h.mes ? '<em>Ahora sí llegas</em>' : '');
}
function mapa() {
  const caja = $('mapa'), W = caja.clientWidth; if (!W) return;
  const sin = M.ruta(E, 0), est = M.ruta(E, extra).map((h, i) => ({ ...h, antes: sin[i].mes })).filter((h) => h.vale >= 1);
  const L = [...est.filter((h) => h.mes === 0), ...est.filter((h) => h.mes !== 0).sort((a, b) => (a.mes || 9999) - (b.mes || 9999))], k = L.length;
  $('lins').innerHTML = LINEAS.filter(([id]) => L.some((h) => h.linea === id)).map(([id, n]) => `<li style="--k:${color(id)}">${n}</li>`).join('');
  if (!k) { caja.innerHTML = ''; caja.style.height = 0; return; }
  const cifras = L.map((h) => String(Math.round(h.vale)).split('').reverse().map(Number)), D = Math.max(4, ...cifras.map((c) => c.length));
  const H = W >= 700 && (W - 90) / k >= 118, cw = (W - 90) / k, A = 88;
  const F = H ? (D > 6 ? 42 : 54) : (W - 40) / D, paso = Math.min(H ? 5.6 : 6, (F - 7) / 9);
  // Hebra torcida: el color y encima un punteado oscuro que marca la vuelta.
  const hebra = (d, c, g) => `<path d="${d}" stroke="${c}" stroke-width="${g}"/><path d="${d}" stroke="#1a2227" stroke-opacity=".34" stroke-width="${g}" stroke-dasharray="1.6 ${g * .9}" stroke-linecap="butt"/>`;
  const nudo = (x, y, c) => `<ellipse cx="${x}" cy="${y}" rx="${H ? 7 : 3.3}" ry="${H ? 3.3 : 7}" fill="${c}" stroke="var(--hero)" stroke-width="1.1"/>`;
  let g = '', li = '';
  if (H) {
    const comba = (x) => 14 + 18 * Math.sin(Math.PI * x / W), base = 74, fin = base + D * F;
    caja.style.height = fin + 122 + 'px';
    for (let p = 0; p < D; p++) { const y = base + (D - 1 - p) * F + 4 * paso; g += `<text x="0" y="${y + 5}">${LUGAR[p] || ''}</text><path d="M74 ${y}H${W}" stroke="var(--riel)" stroke-opacity=".55"/>`; }
    let main = `M0 ${comba(0)}`; for (let x = 20; x < W; x += 20) main += `L${x} ${comba(x).toFixed(1)}`;
    main += `L${W} ${comba(W)}`;
    let nudos = '';
    L.forEach((h, i) => {
      const x = 90 + i * cw + 20, y0 = comba(x), c = color(h.linea);
      const n = cifras[i].map((d, p) => Array.from({ length: d }, (_, q) => nudo(x, base + (D - 1 - p) * F + q * paso, c)).join('')).join('');
      g += `<g${primera ? ` class="cuelga" style="animation-delay:${i * 70}ms"` : ''} opacity="${h.mes === null ? .5 : 1}">${hebra(`M${x} ${y0}V${fin}`, c, 3.4)}<path d="M${x} ${fin}l-3 9M${x} ${fin}l.5 10M${x} ${fin}l3.500 8" stroke="${c}" stroke-width="1.2"/>${n}</g>`;
      nudos += `<ellipse cx="${x}" cy="${y0}" rx="5" ry="8" fill="${c}" stroke="var(--hero)" stroke-width="1.5"/>`;
      li += `<li style="left:${x - 8}px;top:${fin + 18}px;width:${cw - 12}px">${rotulo(h)}</li>`;
    });
    g += hebra(main, '#a99a83', 8) + nudos;
  } else {
    const y0 = 24, der = W - 6; caja.style.height = y0 + k * A + 'px';
    g = hebra(`M9 4V${y0 + k * A - 8}`, '#a99a83', 7);
    for (let p = 0; p < D; p++) g += `<text x="${der - (p + .5) * F}" y="12" text-anchor="middle">${LUGAR[p] || ''}</text>`;
    L.forEach((h, i) => {
      const y = y0 + i * A + 66, c = color(h.linea);
      const n = cifras[i].map((d, p) => Array.from({ length: d }, (_, q) => nudo(der - (p + .5) * F - (d - 1) * paso / 2 + q * paso, y, c)).join('')).join('');
      g += `<g opacity="${h.mes === null ? .5 : 1}">${hebra(`M9 ${y}H${der}`, c, 3.2)}${n}</g><ellipse cx="9" cy="${y}" rx="8" ry="5" fill="${c}" stroke="var(--hero)" stroke-width="1.5"/>`;
      li += `<li class="h" style="left:26px;right:0;top:${y - 54}px">${rotulo(h)}</li>`;
    });
  }
  caja.innerHTML = `<svg aria-hidden="true" fill="none" stroke-linecap="round">${g}</svg><ol>${li}</ol>`;
  primera = false;
}

function hero() {
  const r = M.resumen(E), max = Math.max(200, Math.ceil(Math.max(r.ingreso * .3, -r.sobra * 1.5) / 50) * 50);
  extra = Math.min(extra, max); tope($('extra'), max, extra); extra = +$('extra').value;
  $('extra-o').textContent = '+ ' + din(extra);
  const f = (x) => M.ruta(E, x).find((h) => h.id === 'fondo').mes, b = f(0), a = f(extra);
  let t, s;
  if (!r.ingreso) { t = 'Pon tus números y dibujo tu ruta'; s = 'Empieza por lo que entra y lo que sale en un mes normal, en Tengo.'; }
  else if (a === null && r.sobra + extra < 0) { t = 'Cada mes te faltan ' + din(-r.sobra - extra); s = 'Mientras salga más de lo que entra, no hay avance. Mueve el control para ver cuánto hace falta.'; }
  else if (a === null) { t = 'A este ritmo no avanzas'; s = 'No queda dinero libre para alcanzar el siguiente logro. Mueve el control para ver qué cambia.'; }
  else if (a === 0) { t = 'Ya pisas terreno firme'; s = 'Tienes el fondo completo y ninguna deuda cara. Ahora cada mes empuja tus metas.'; }
  else { t = 'Pisas terreno firme en ' + fechaEn(a); s = `Ahí tendrás ${r.mesesFondo} meses de gastos guardados${r.vivas.some((d) => d.tasa >= M.TASA_CARA) ? ' y ninguna deuda cara' : ''}. Cuentas con ${din(r.sobra + extra)} libres al mes.`; }
  $('h-tit').textContent = t; $('h-baj').textContent = s;
  $('extra-p').textContent = !extra ? 'Mueve el nudo y mira cómo cambian las fechas.' : b && a && b > a ? `Llegas ${dura(b - a)} antes.` : b === null && a ? 'Con eso ya avanzas.' : a === null ? 'Todavía no alcanza para avanzar.' : 'Con eso no cambia esta fecha, pero sí las siguientes.';
}

/* --- Consejos: el primero siempre es lo más urgente --- */
function consejos() {
  const r = M.resumen(E), c = [], pon = (t, p) => c.push([t, p]);
  if (!r.ingreso) return [['Anota lo que entra', 'Con tus ingresos y gastos de un mes te digo qué hacer primero.']];
  const gusto = E.gastos.filter((g) => g.tipo === 'gusto' && g.monto).sort((a, b) => b.monto - a.monto)[0];
  const caras = r.vivas.filter((d) => d.tasa >= M.TASA_CARA).sort((a, b) => b.tasa - a.tasa);
  const nom = (d) => d.nombre || 'sin nombre';
  if (r.sobra < 0) pon('Cierra el hueco de ' + din(-r.sobra), gusto ? `Sale más de lo que entra. ${gusto.monto >= -r.sobra ? `Con recortar ${din(-r.sobra)} de «${gusto.nombre}» ya cuadra` : `Quitar «${gusto.nombre}» cubre ${din(gusto.monto)}, y el resto tiene que salir de otro gasto o de un ingreso más`}.` : 'Sale más de lo que entra y no hay gustos que recortar. Toca renegociar un gasto fijo, bajar una cuota o sumar un ingreso.');
  r.vivas.filter(M.noBaja).forEach((d) => pon(`«${nom(d)}» no baja nunca`, `La cuota de ${din(d.cuota)} no cubre el interés, que es de ${din(d.saldo * M.mensual(d.tasa))} al mes. Paga más que eso o pide refinanciarla.`));
  if (r.cobertura < 1 && r.sobra >= 0) pon(`Junta ${din(r.basico - E.fondo)} de colchón`, r.sobra > 0 ? `Es lo que falta para cubrir un mes de gastos necesarios y cuotas. Apartando los ${din(r.sobra)} que te quedan, tardas ${dura(Math.ceil((r.basico - E.fondo) / r.sobra))}. Así un imprevisto no acaba en la tarjeta.` : 'No te queda nada libre a fin de mes. Busca primero un gasto que bajar: hasta un poco al mes te pone en marcha.');
  if (caras.length) {
    const d = caras[0], min = M.pagar(r.vivas, 0, 'minimos'), av = M.pagar(r.vivas, Math.max(0, r.sobra), 'avalancha');
    pon(`Ataca «${nom(d)}»`, `Te cobra ${d.tasa}\u00a0% al año, y ninguna inversión segura rinde eso. ${r.sobra > 0 && av.interes !== null ? min.interes === null ? `Con ${din(r.sobra)} extra al mes sales de todas las deudas en ${dura(av.meses)}.` : `Meter ${din(r.sobra)} extra al mes te ahorra ${din(min.interes - av.interes)} de interés.` : 'Pregunta si otro banco te la compra con una tasa más baja.'}`);
  }
  if (r.cuotas > .35 * r.ingreso) pon('No tomes más deuda', `Las cuotas ya se llevan ${pct(r.cuotas / r.ingreso)} de lo que ganas. Por encima de 35 % cualquier bache aprieta.`);
  if (r.gustos > .3 * r.ingreso) pon(`Baja los gustos a ${din(.3 * r.ingreso)}`, `Hoy van ${din(r.gustos)}, el ${pct(r.gustos / r.ingreso)} de tus ingresos. Una guía común es no pasar de 30 %.`);
  if (r.necesario > .6 * r.ingreso) { const g = E.gastos.filter((x) => x.tipo !== 'gusto').sort((a, b) => b.monto - a.monto)[0]; pon('Revisa tu gasto más pesado', `Lo necesario se lleva ${pct(r.necesario / r.ingreso)} de lo que ganas. Empieza por «${g.nombre || 'sin nombre'}», que son ${din(g.monto)}.`); }
  if (r.cobertura >= 1 && r.cobertura < r.mesesFondo) pon(`Completa ${r.mesesFondo} meses de fondo`, `Tienes para ${meses1(r.cobertura)}. ${E.variable ? 'Como tus ingresos cambian, conviene llegar a seis.' : 'Guárdalo donde puedas sacarlo en un día, separado de la cuenta del gasto.'}`);
  const tarde = retrasadas()[0];
  if (tarde) pon(`«${tarde.nombre || 'Tu meta'}» no llega a su fecha`, tarde.mes === null ? 'Con lo que te queda hoy no hay fecha posible. Muévela o libera dinero en otro lado.' : `A tu ritmo la alcanzas en ${fechaEn(tarde.mes)}. Mueve la fecha, baja el monto o sube lo que apartas.`);
  if (!c.length) pon('Pon a trabajar lo que te queda', r.sobra > 0 ? `Tienes las bases cubiertas. Los ${din(r.sobra)} libres pueden ir a tus metas o a una inversión diversificada y de bajo costo, a cinco años o más.` : 'Tienes las bases cubiertas, pero no te queda dinero libre cada mes. Bajar un gasto le daría margen a tus metas.');
  return c.slice(0, 5);
}
function retrasadas() {
  return M.ruta(E, 0).filter((h) => h.id === 'meta' && h.mes !== 0).map((h) => ({ ...E.metas.find((m) => m.id === h.meta), mes: h.mes }))
    .filter((m) => m.fecha && (m.mes === null || m.mes > M.mesesHasta(m.fecha, hoy())));
}

const barra = (v, marca) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, v * 100))}%"></i>${marca == null ? '' : `<u style="left:${marca * 100}%"></u>`}</div>`;
function vRuta() {
  hero(); mapa();
  $('consejos').innerHTML = consejos().map(([t, p]) => `<li><h3>${esc(t)}</h3><p>${esc(p)}</p></li>`).join('');
  const s = M.salud(E), r = M.resumen(E);
  $('nota').innerHTML = s.total + ' <small>de 100</small>';
  const guia = { sobra: 'Bien: 20 % o más de lo que ganas', fondo: `Bien: ${r.mesesFondo} meses cubiertos`, deuda: 'Bien: cerca de cero. Desde 40 % no suma puntos', necesario: 'Bien: 50 % o menos de lo que ganas' };
  $('senales').innerHTML = s.partes.map((p) => `<div><p><span>${p.nombre}</span><span class="num">${p.id === 'fondo' ? meses1(p.valor) : pct(p.valor)}</span></p>${barra(p.puntos / 25)}<small>${p.puntos} de 25 puntos. ${guia[p.id]}.</small></div>`).join('');
  vAvance();
}

/* --- Avance --- */
const nomMes = (k) => { const [a, m] = k.split('-'); return new Date(a, m - 1, 1).toLocaleDateString('es', { month: 'short' }).replace('.', '') + ' ' + a; };
function vAvance() {
  const h = E.historial, u = h[h.length - 1], d = h.length > 1 ? u.neto - h[0].neto : 0;
  $('a-tit').textContent = !h.length ? 'Mide tu avance' : h.length === 1 ? 'Primera foto guardada' : Math.abs(d) < 1 ? 'Sigues igual que en ' + nomMes(h[0].mes) : `${d > 0 ? 'Mejoraste' : 'Bajaste'} ${din(Math.abs(d))} desde ${nomMes(h[0].mes)}`;
  $('a-tabla').innerHTML = h.length ? `<table class="hist"><tr><th>Mes</th><th>Neto</th><th>Nota</th><th><span class="soft">Quitar</span></th></tr>${h.slice(-6).reverse().map((x) => `<tr class="num"><td>${nomMes(x.mes)}</td><td>${din(x.neto)}</td><td>${x.nota}</td><td style="padding:0"><button class="x" data-a="olvidar" data-mes="${x.mes}" aria-label="Quitar ${nomMes(x.mes)}">${X}</button></td></tr>`).join('')}</table>` : '';
  const f = $('a-fig');
  if (h.length > 1) grafico(f, null, h.map((x) => x.neto), '', 'Neto', 'Tu patrimonio neto en cada mes guardado', { eje: (i) => nomMes(h[i].mes), tip: (i) => nomMes(h[i].mes), puntos: true });
  else { f.pinta = null; f.innerHTML = '<p class="soft">El gráfico aparece cuando tengas dos meses guardados.</p>'; }
}

/* --- Futuro --- */
let viajeAnos = 10, viajeMes = 60;
function vViaje() {
  const { serie } = M.viaje(E, 0), n = viajeAnos * 12, r = M.resumen(E);
  viajeMes = Math.min(viajeMes, n);
  const c = $('v-mes'); c.max = n; c.value = viajeMes; c.style.setProperty('--p', viajeMes / n * 100 + '%');
  document.querySelectorAll('[name=anos]').forEach((x) => { x.checked = +x.value === viajeAnos; });
  const f = serie[viajeMes];
  $('v-o').textContent = viajeMes ? 'en ' + dura(viajeMes) : 'hoy';
  $('v-tit').textContent = !r.ingreso ? 'Pon tus números y viajamos' : (viajeMes ? `En ${fechaEn(viajeMes)} ` : 'Hoy ') + (f.neto >= 0 ? (viajeMes ? 'tendrás ' : 'tienes ') + din(f.neto) : (viajeMes ? 'deberás ' : 'debes ') + din(-f.neto) + ' más de lo que tienes');
  $('v-baj').textContent = r.sobra < 0 ? `Cada mes te faltan ${din(-r.sobra)}, y eso se va acumulando.` : `Si sigues como hoy, apartando ${din(r.sobra)} al mes y sin gastar lo de tus metas.`;
  $('v-cif').innerHTML = [['Fondo', f.fondo, 1], ['Deudas', f.deuda + f.hueco, 2], ['Metas', f.metas, 3], ['Inversión', f.inv, 4]].map(([t, v, l]) => `<div style="--k:var(--l${l})">${t}<b>${din(v)}</b></div>`).join('');
  $('v-nota').textContent = `Supone que lo invertido rinde ${M.RINDE} % al año por encima de la inflación; no está garantizado. «Vivir de lo tuyo» llega con 25 años de gastos invertidos.`;
  grafico($('v-fig'), null, serie.slice(0, n + 1).map((x) => x.neto), '', 'Lo que tienes menos lo que debes', 'Patrimonio neto estimado mes a mes', { marca: viajeMes });
}
function vFuturo() {
  vViaje();
  const g = {}; GOLPES.forEach(([k]) => { if (E.golpes[k].on) g[k] = k === 'paro' ? Math.round(E.golpes[k].v) : E.golpes[k].v; });
  const s = M.simulacro(E, g), r = M.resumen(E), hay = Object.values(g).some((v) => v > 0), ra = [];
  let t;
  if (!r.ingreso) t = 'Faltan tus ingresos';
  else if (!hay) { t = 'Marca un golpe para probar'; ra.push(`Hoy tus ahorros cubren ${meses1(r.cobertura)} de gastos necesarios y cuotas.`); }
  else {
    t = s.sobra < 0 ? 'El mes deja de cerrar' : s.hueco >= 1 ? `Te faltarían ${din(s.hueco)}` : g.paro || g.gasto || g.sube ? 'Aguantas el golpe' : 'Vas más rápido';
    if (s.sobra < 0) ra.push(`Te faltarían ${din(-s.sobra)} cada mes, sin fecha de fin.`);
    else {
      if (s.hueco >= 1) ra.push('Es lo que tendrías que pedir prestado en el peor momento. Aquí se cuenta sin interés: con una tarjeta sería más.');
      else if (g.paro || g.gasto) ra.push(`En el peor momento te quedarían ${din(s.minimo)} de ahorros.`);
      if (s.despues === null) ra.push('No llegarías a terreno firme.');
      else if (s.antes === null) ra.push(`Llegarías a terreno firme en ${fechaEn(s.despues)}.`);
      else if (s.despues !== s.antes) ra.push(`Pisas terreno firme en ${fechaEn(s.despues)}: ${dura(Math.abs(s.despues - s.antes))} ${s.despues > s.antes ? 'más tarde' : 'antes'}.`);
      else ra.push('Tu fecha de terreno firme no cambia.');
      ra.push(`Después te quedarían ${din(s.sobra)} libres al mes.`);
    }
    if (g.paro && s.hueco >= 1) ra.push(`Para aguantar ${dura(g.paro)} sin ingresos, sin recortar nada, necesitas unos ${din((r.basico + r.gustos) * g.paro)} ahorrados.`);
  }
  $('z-res').innerHTML = `<p class="gran">${esc(t)}</p><ul class="raz">${ra.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  grafico($('z-fig'), hay ? s.normal.slice(0, 61).map((x) => x.neto) : null, s.con.slice(0, 61).map((x) => x.neto), 'Sin golpe', hay ? 'Con el golpe' : 'Como hoy', 'Patrimonio neto con y sin el golpe');
  vCrecer();
}

/* --- Números --- */
function vNumeros() {
  const r = M.resumen(E), I = r.ingreso || 1;
  $('n-tit').textContent = !r.ingreso ? 'Empieza por un mes normal' : r.sobra >= 0 ? `Te quedan ${din(r.sobra)} al mes` : `Te faltan ${din(-r.sobra)} al mes`;
  $('t-ing').textContent = din(r.ingreso); $('t-gas').textContent = din(E.gastos.reduce((a, g) => a + g.monto, 0)); $('t-pos').textContent = din(E.posibles.reduce((a, g) => a + g.monto, 0));
  if (document.activeElement !== $('fondo')) $('fondo').value = E.fondo || '';
  $('reparto').innerHTML = [['Necesario', r.necesario, .5, 'Guía: hasta 50 %'], ['Gustos', r.gustos, .3, 'Guía: hasta 30 %'], ['Cuotas de deudas', r.cuotas, .35, 'Tope prudente: 35 %'], ['Te queda', r.sobra, .2, 'Guía: 20 % o más']]
    .map(([n, v, g, t]) => `<div><p><span>${n}</span><span class="num">${din(v)}</span></p>${barra(r.ingreso ? v / I : 0, g)}<small>${r.ingreso ? pct(v / I) + ' de lo que entra. ' : ''}${t}.</small></div>`).join('');
  const p = M.palancas(E, .2), may = Math.max(1, ...p.lista.map((x) => x.ano));
  $('p-tit').textContent = p.lista.length ? 'Si recortas un 20 %, esto ganas al año' : '';
  $('palancas').innerHTML = p.lista.map((x) => `<div><p><span>${esc(x.nombre || 'Sin nombre')}</span><span class="num">${din(x.ano)}</span></p>${barra(x.ano / may)}<small>${din(x.recorte)} menos al mes. ${x.desbloquea ? 'Con eso ya avanzas.' : x.gana > 0 ? `Llegas a ${p.id === 'fondo' ? 'terreno firme' : '«Vivir de lo tuyo»'} ${dura(x.gana)} antes.` : 'Por sí solo no adelanta la fecha.'}</small></div>`).join('');
}
const inp = (l, i, k, v, t, extra2) => `<label${extra2 || ''}>${t}<input class="in${k === 'nombre' ? '' : ' der'}" id="${l}-${E[l][i].id}-${k}" data-l="${l}" data-i="${i}" data-k="${k}" value="${esc(v || '')}" autocomplete="off" ${k === 'nombre' ? 'maxlength="60"' : k === 'fecha' ? 'type="date"' : k === 'dia' ? 'inputmode="numeric" placeholder="Último"' : 'inputmode="decimal" placeholder="0"'}></label>`;
const quitar = (l, i) => `<button class="x" data-a="quitar" data-l="${l}" data-i="${i}" aria-label="Quitar ${esc(E[l][i].nombre || 'fila')}">${X}</button>`;
const FILA = {
  ingresos: (x, i) => `<div class="fila f7">${inp('ingresos', i, 'nombre', x.nombre, 'De dónde')}${inp('ingresos', i, 'monto', x.monto, 'Al mes')}${inp('ingresos', i, 'dia', x.dia, 'Día')}${quitar('ingresos', i)}</div>`,
  gastos: (x, i) => `<div class="fila f3">${inp('gastos', i, 'nombre', x.nombre, 'En qué')}<label class="sel">Tipo<select class="in" id="gastos-${x.id}-tipo" data-l="gastos" data-i="${i}" data-k="tipo"><option value="necesario">Necesario</option><option value="gusto"${x.tipo === 'gusto' ? ' selected' : ''}>Gusto</option></select></label>${inp('gastos', i, 'monto', x.monto, 'Al mes')}${quitar('gastos', i)}</div>`,
  posibles: (x, i) => `<div class="fila f6">${inp('posibles', i, 'nombre', x.nombre, 'De dónde', ' class="nom"')}${inp('posibles', i, 'monto', x.monto, 'Cuánto')}${inp('posibles', i, 'fecha', x.fecha, 'Cuándo')}${quitar('posibles', i)}<div class="res" style="display:block">${elegir('posibles', i, 'tipo', [['seguro', 'Es seguro que llega'], ['probable', 'Podría conseguirlo'], ['prestado', 'Sería prestado']], x.tipo, 'Qué tan seguro es')}</div></div>`,
  metas: (x, i) => `<div class="fila f4 fm">${inp('metas', i, 'nombre', x.nombre, 'Para qué', ' class="nom"')}${inp('metas', i, 'total', x.total, 'Cuesta')}${inp('metas', i, 'guardado', x.guardado, 'Ya tienes')}${inp('metas', i, 'fecha', x.fecha, 'Para cuándo', ' class="fe"')}${quitar('metas', i)}<div class="res" id="res-${x.id}"></div></div>`
};
const NADA = { ingresos: 'Todavía no hay ingresos.', gastos: 'Todavía no hay gastos.', posibles: 'Todavía no anotaste nada.', metas: 'Todavía no hay metas. Ponle nombre, precio y fecha a lo que quieres.' };
function listas() {
  for (const l in FILA) $('l-' + l).innerHTML = E[l].map(FILA[l]).join('') || `<p class="vacio">${NADA[l]}</p>`;
  $('z-lista').innerHTML = GOLPES.map(([k, t, , , u]) => `<div><label class="check"><input type="checkbox" id="z-${k}" data-g="${k}"${E.golpes[k].on ? ' checked' : ''}> ${t}${u ? ` (${u})` : ''}</label><input class="in der" id="z-${k}-v" data-g="${k}" inputmode="decimal" autocomplete="off" aria-label="${t}: cantidad" value="${E.golpes[k].v || ''}"></div>`).join('');
  $('variable').checked = E.variable; $('fondo').value = E.fondo || '';
  $('moneda').innerHTML = MONEDAS.map((m) => `<option${m === E.moneda ? ' selected' : ''}>${m}</option>`).join('');
  const c = E.compra, g = E.crecer;
  document.querySelectorAll('[name=modo]').forEach((x) => { x.checked = x.value === c.modo; });
  for (const [i, v] of [['c-precio', c.precio], ['c-n', c.n], ['c-tasa', c.tasa], ['g-ini', g.ini], ['g-mes', g.mes], ['g-tasa', g.tasa], ['g-anos', g.anos]]) $(i).value = v || '';
}

/* --- Gráfico de dos líneas: gris de contexto y color para la que importa --- */
const obs = new ResizeObserver((es) => es.forEach((e) => e.target.pinta && e.target.pinta()));
function grafico(caja, A, B, nA, nB, titulo, op) {
  op = op || {};
  caja.pinta = () => {
    const W = caja.clientWidth; if (!W) return;
    const H = 260, todo = A ? A.concat(B) : B, n = Math.max(A ? A.length : 0, B.length), max = Math.max(0, ...todo), min = Math.min(0, ...todo), rango = Math.max(max - min, 1);
    const p10 = 10 ** Math.floor(Math.log10(rango / 3)), pasoY = [1, 2, 5, 10].map((x) => x * p10).find((x) => rango / x <= 4.5);
    const hi = Math.max(Math.ceil(max / pasoY - 1e-9), min < 0 ? 0 : 1) * pasoY, lo = Math.floor(min / pasoY + 1e-9) * pasoY, mayor = Math.max(hi, -lo);
    const corto = (v) => (v < 0 ? '−' : '') + (!Math.round(v / pasoY) ? '0' : mayor >= 1e6 ? (Math.abs(v) / 1e6).toLocaleString('es', { maximumFractionDigits: 1 }) + ' M' : mayor >= 1e4 ? (Math.abs(v) / 1e3).toLocaleString('es', { maximumFractionDigits: 1 }) + ' mil' : Math.abs(v).toLocaleString('en-US'));
    const x0 = 58, x = (i) => x0 + i / Math.max(1, n - 1) * (W - x0 - 10), y = (v) => 10 + (hi - v) / (hi - lo) * (H - 40);
    const d = (S) => { const s = Math.max(1, Math.floor(S.length / 200)); return S.map((v, i) => i % s && i < S.length - 1 ? '' : (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(''); };
    let g = ''; for (let q = Math.round(lo / pasoY); q <= Math.round(hi / pasoY); q++) { const v = q * pasoY; g += `<line x1="${x0}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(${!q && lo < 0 ? '--gris' : '--line'})"/><text x="${x0 - 8}" y="${y(v) + 4}" text-anchor="end">${corto(v)}</text>`; }
    const cada = (op.eje ? [1, 2, 3, 6, 12, 24] : [3, 6, 12, 24, 60, 120, 240]).find((q) => (n - 1) / q <= Math.max(3, W / 110)) || 240;
    for (let i = 0; i < n; i += cada) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="${!i ? 'start' : x(i) > W - 30 ? 'end' : 'middle'}">${op.eje ? op.eje(i) : !i ? 'Hoy' : cada % 12 ? i + ' m' : i / 12 + (i === 12 ? ' año' : ' años')}</text>`;
    const pun = (i, v, c) => `<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="${c}" stroke="var(--panel)" stroke-width="2"/>`;
    if (op.marca != null) g += `<line x1="${x(op.marca)}" x2="${x(op.marca)}" y1="10" y2="${H - 30}" stroke="var(--ink)" stroke-width="1.5"/>`;
    caja.innerHTML = `<div class="ley"${A ? '' : ' hidden'}><span style="--k:var(--marca)">${nB}</span><span style="--k:var(--gris)">${nA}</span></div><div style="position:relative"><svg role="img" aria-label="${esc(titulo)}" fill="none">${g}${A ? `<path d="${d(A)}" stroke="var(--gris)" stroke-width="2" stroke-linejoin="round"/>${pun(A.length - 1, A[A.length - 1], 'var(--gris)')}` : ''}<path d="${d(B)}" stroke="var(--marca)" stroke-width="3" stroke-linejoin="round"/>${op.marca != null ? pun(op.marca, B[op.marca], 'var(--marca)') : op.puntos ? B.map((v, i) => pun(i, v, 'var(--marca)')).join('') : pun(B.length - 1, B[B.length - 1], 'var(--marca)')}<line class="cruz" y1="10" y2="${H - 30}" stroke="var(--ink)" visibility="hidden"/></svg><div class="tip" hidden></div></div>`;
    const svg = caja.querySelector('svg'), tip = caja.querySelector('.tip'), cruz = caja.querySelector('.cruz');
    svg.onpointermove = svg.onpointerdown = (ev) => {
      const i = Math.max(0, Math.min(n - 1, Math.round((ev.clientX - svg.getBoundingClientRect().left - x0) / (W - x0 - 10) * (n - 1))));
      const val = (S) => din(i < S.length ? S[i] : S[S.length - 1]);
      tip.innerHTML = `<b>${op.tip ? op.tip(i) : i ? 'En ' + dura(i) : 'Hoy'}</b><br>${nB}: ${esc(val(B))}${A ? `<br>${nA}: ${esc(val(A))}` : ''}`; tip.hidden = false;
      cruz.setAttribute('x1', x(i)); cruz.setAttribute('x2', x(i)); cruz.setAttribute('visibility', 'visible');
      tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x(i) + (x(i) > W / 2 ? -tip.offsetWidth - 12 : 12))) + 'px';
    };
    svg.onpointerleave = () => { tip.hidden = true; cruz.setAttribute('visibility', 'hidden'); };
  };
  caja.pinta(); obs.observe(caja);
}

/* Lana de cada grupo: luz, medio y sombra del hilo */
const TINTES = { persona: ['#f3e9d4', '#d3c4a5', '#8d7f63'], banco: ['#e3b655', '#bb8c2f', '#6f4f12'], casa: ['#c3d3a6', '#9bb07c', '#58693f'], otro: ['#d5e9e4', '#a5c8c1', '#587f78'], cuenta: ['#e0a07a', '#b87650', '#6b3d22'] };
/* --- El telar: cuerdas con peso. Cada una es algo que debes; el largo es el
   monto y los nudos, los pagos hechos. Se mueven solo cuando algo pasa y luego
   descansan, para no gastar batería. --- */
const Telar = (() => {
  const TINTE = TINTES;
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  let C, X, W = 0, H = 0, R = [], sel = '', sombra = '', raf = 0, t0 = 0, alElegir = () => {}, dedo = null;
  const forma = (r) => {
    const L = r.len, P = [], n = Math.max(6, Math.round(L / (r.g * .36)));
    for (let i = 0; i <= n; i++) { const s = i / n, q = Math.pow(s, 1.5); P.push([r.x + L * (r.a * q + r.b * Math.sin(s * Math.PI * 1.35) * .45), r.y + L * s * (1 - r.a * r.a * s * .35)]); }
    return P;
  };
  function cuerda(r) {
    const P = forma(r), g = r.g, L0 = r.len, [cl, me, os] = TINTE[r.k], n = P.length - 1;
    const linea = (dx, dy, w, c) => { X.beginPath(); P.forEach(([x, y], i) => i ? X.lineTo(x + dx, y + dy) : X.moveTo(x + dx, y + dy)); X.lineWidth = w; X.strokeStyle = c; X.stroke(); };
    X.globalAlpha = sel && sel !== r.id ? .5 : 1; X.lineCap = 'round'; X.lineJoin = 'round';
    linea(g * .55, g * .3, g, sombra); linea(0, 0, g * .96, os);
    const ang = (i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    // Cada vuelta del hilo: un óvalo inclinado con su luz.
    for (let i = 0; i <= n; i++) {
      X.save(); X.translate(P[i][0], P[i][1]); X.rotate(ang(i) + .62);
      X.beginPath(); X.ellipse(0, 0, g * .56, g * .2, 0, 0, 7); X.fillStyle = i % 3 ? me : cl; X.fill();
      X.beginPath(); X.ellipse(-g * .08, -g * .06, g * .34, g * .05, 0, 0, 7); X.fillStyle = cl; X.globalAlpha *= .75; X.fill(); X.restore();
    }
    // Fleco de la punta.
    const [fx, fy] = P[n], fa = ang(n); X.lineWidth = Math.max(1, g * .09);
    for (let q = -4; q <= 4; q++) { X.beginPath(); X.moveTo(fx + q * g * .1, fy); X.quadraticCurveTo(fx + q * g * .15 + Math.cos(fa) * g, fy + g * .8, fx + q * g * .2 + Math.cos(fa) * g * 1.6 - r.v * 30, fy + g * (1.7 - Math.abs(q) * .08)); X.strokeStyle = q % 2 ? me : cl; X.stroke(); }
    X.save(); X.translate(fx, fy); X.rotate(fa); X.fillStyle = os; X.fillRect(-g * .2, -g * .56, g * .34, g * 1.12); X.restore();
    // Nudos: cuatro vueltas gruesas atravesadas.
    const N = Math.min(r.n, Math.max(1, Math.floor(L0 * .8 / (g * 1.75))));
    for (let q = 0; q < N; q++) {
      const s = .1 + .78 * (N === 1 ? .5 : q / Math.max(N - 1, Math.min(5, L0 * .8 / (g * 1.75)))), i = Math.min(n, Math.round(s * n)), z = q === N - 1 ? 1 + r.ata : 1;
      X.save(); X.translate(P[i][0], P[i][1]); X.rotate(ang(i) + Math.PI / 2 - .14); X.scale(z, z);
      X.beginPath(); X.ellipse(g * .1, g * .16, g * .98, g * .78, 0, 0, 7); X.fillStyle = sombra; X.fill();
      [-.48, -.16, .16, .48].forEach((o, j) => { X.beginPath(); X.ellipse(0, o * g, g * (j % 3 ? .94 : .78), g * .23, 0, 0, 7); X.fillStyle = j % 2 ? me : cl; X.fill(); X.lineWidth = 1; X.strokeStyle = os; X.stroke(); });
      X.restore();
    }
    X.globalAlpha = 1;
  }
  function pinta() { if (!W) return; X.clearRect(0, 0, W, H); R.filter((r) => r.id !== sel).forEach(cuerda); R.filter((r) => r.id === sel).forEach(cuerda); }
  function paso(t) {
    const dt = Math.min(.034, (t - t0) / 1000 || .016); t0 = t; let vivo = false;
    R = R.filter((r) => r.y < H + 60);
    R.forEach((r) => {
      if (r.cae) { r.vy = (r.vy || 0) + 1500 * dt; r.y += r.vy * dt; r.a += dt * .5; vivo = true; return; }
      if (dedo) { const d = (r.x - dedo.x) / 70, f = Math.exp(-d * d) * Math.min(1, dedo.y / r.len + .2); r.v += dedo.v * f * .0009; }
      const k = 5200 / (r.len + 160); r.v += (-k * r.a - 1.05 * r.v) * dt; r.a = Math.max(-.6, Math.min(.6, r.a + r.v * dt)); r.b += (-r.v * .12 - r.b) * Math.min(1, dt * 7);
      r.len += (r.meta - r.len) * Math.min(1, dt * 4); r.ata *= Math.pow(.02, dt);
      if (Math.abs(r.v) > .004 || Math.abs(r.a) > .002 || Math.abs(r.meta - r.len) > .5 || r.ata > .02) vivo = true;
    });
    if (dedo) dedo.v *= .8; pinta(); raf = vivo ? requestAnimationFrame(paso) : 0;
  }
  const anda = () => { if (quieto.matches) { R = R.filter((r) => !r.cae); R.forEach((r) => { r.a = r.v = r.b = r.ata = 0; r.len = r.meta; }); return pinta(); } if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(paso); } };
  let L = [];
  function pon(lista, elegido) {
    sombra = getComputedStyle(document.documentElement).getPropertyValue('--sombra').trim(); C = C || $('lienzo'); X = X || C.getContext('2d'); sel = elegido; L = lista;
    W = C.clientWidth; H = C.clientHeight; if (!W) return;
    const z = Math.min(2, devicePixelRatio || 1); C.width = W * z; C.height = H * z; X.setTransform(z, 0, 0, z, 0, 0);
    const cabe = L.slice(0, Math.max(4, Math.min(14, Math.floor(W / 38)))), col = W / Math.max(cabe.length, 1), max = Math.max(1, ...cabe.map((x) => x.monto)), rot = col >= 78 && H >= 300 ? 78 : 6, g = Math.max(11, Math.min(30, col * .3));
    const antes = new Map(R.map((r) => [r.id, r])), nuevo = !R.length;
    const sigue = cabe.map((x, i) => {
      const meta = (H - rot - g * 2) * (.24 + .76 * Math.sqrt(x.monto / max)), r = antes.get(x.id), xx = col * (i + .5); antes.delete(x.id);
      if (!r || r.cae) return { id: x.id, k: x.k, n: x.n, x: xx, y: -4, g, meta, len: nuevo ? meta * .55 : 20, a: (i % 2 ? 1 : -1) * .2, v: 0, b: 0, ata: 0 };
      if (x.n > r.n) { r.ata = 1.4; r.v += .9; } if (Math.abs(r.meta - meta) > 3 && r.meta) r.v += .35;
      return Object.assign(r, { k: x.k, n: x.n, x: xx, g, meta });
    });
    R = sigue.concat([...antes.values()].filter((r) => r.y < H).map((r) => ({ ...r, cae: true, n: r.n })));
    $('manos').innerHTML = cabe.map((x, i) => `<button data-cuerda="${x.id}" aria-pressed="${x.id === sel}" style="left:${col * i}px;width:${col}px" aria-label="${esc(x.nombre)}: ${esc(din(x.monto))}">${rot > 50 ? `<span style="top:${Math.min(H - 70, sigue[i].meta + g * 1.9)}px"><b>${esc(din(x.monto))}</b>${esc(x.nombre.length > 24 ? x.nombre.slice(0, 22) + '…' : x.nombre)}</span>` : ''}</button>`).join('');
    anda();
  }
  addEventListener('load', () => {
    const T = $('telar');
    T.addEventListener('pointermove', (ev) => { const b = T.getBoundingClientRect(), x = ev.clientX - b.left; dedo = { x, y: ev.clientY - b.top, v: dedo ? Math.max(-900, Math.min(900, (x - dedo.x) * 60)) : 0 }; anda(); });
    T.addEventListener('pointerleave', () => { dedo = null; });
    T.addEventListener('click', (ev) => { const b = ev.target.closest('[data-cuerda]'); if (!b) return; const id = b.dataset.cuerda; alElegir(id === sel ? '' : id); const r = R.find((q) => q.id === id); if (r) { r.v += 1.1; anda(); } const nb = T.querySelector(`[data-cuerda="${id}"]`); if (nb) nb.focus({ preventScroll: true }); });
    let w0 = 0; new ResizeObserver(() => { if (T.clientWidth && T.clientWidth + T.clientHeight !== w0) { w0 = T.clientWidth + T.clientHeight; pon(L, sel); } }).observe(T);
  });
  return { pon, elegir: (f) => { alElegir = f; } };
})();

/* --- Todo lo que debes, junto y por fecha: deudas y cuentas por pagar --- */
const G5 = { persona: ['Personas y tratos'], banco: ['Bancos y tiendas'], casa: ['De la casa'], otro: ['Otras deudas'], cuenta: ['Cuentas por pagar'] };
function todo() {
  const h = hoyT();
  return E.deudas.filter((d) => d.saldo > 0).map((d) => { const p = M.pendientes(d, E.pagos, h), a = p.filter((x) => x.estado === 'atrasado').length; return { id: d.id, d, k: tipoDe(d)[2], nombre: nomD(d), monto: d.saldo, toca: p.length ? p[0].falta : 0, fecha: p.length ? p[0].fecha : '', atr: a, n: Math.min(7, E.pagos.filter((x) => x.deuda === d.id).length) }; })
    .concat(E.cuentas.filter((c) => c.monto > 0).map((c) => ({ id: c.id, c, k: 'cuenta', nombre: nomD(c), monto: c.monto, toca: c.monto, fecha: c.fecha, atr: c.fecha && c.fecha < h ? 1 : 0, n: 0 })))
    .sort((a, b) => (a.fecha || '9') < (b.fecha || '9') ? -1 : (a.fecha || '9') > (b.fecha || '9') ? 1 : b.monto - a.monto);
}
const plazo = (f) => { const n = M.dias(hoyT(), f); return cuando({ dias: n, fecha: f }); };
const botonPagar = (x, c) => x.c ? `<button class="bt ${c}" data-a="pagacuenta" data-d="${x.id}">Ya la pagué</button>` : x.toca ? `<button class="bt ${c}" data-a="pague" data-d="${x.id}">Ya pagué ${esc(din(x.toca))}</button><button class="bt" data-a="pago" data-d="${x.id}">Otro monto</button>` : `<button class="bt ${c}" data-a="pago" data-d="${x.id}">Anotar un pago</button>`;

/* --- Hoy --- */
let tocada = '';
Telar.elegir((id) => { tocada = id; vHoy(); });
/* Lo que puedes gastar hoy sin tocar lo que ya tiene dueño antes del próximo ingreso. */
function limite() {
  const p = M.estrategia(E, hoyT(), { modo: 'caja', piso: E.piso, dias: 35, sinExtra: true }), ing = p.acciones.find((a) => a.tipo === 'entra'), dias = ing ? ing.dia : 30, v = new Set();
  const debe = p.acciones.filter((a) => a.dia < dias && (a.tipo === 'pagar' || a.tipo === 'falta')).reduce((s, a) => { const k = a.id + a.vence; if (v.has(k)) return s; v.add(k); return s + a.monto; }, 0);
  const g = E.movs.filter((m) => m.tipo === 'gasto' && m.fecha === hoyT()).reduce((s, m) => s + m.monto, 0), vivir = E.gastos.reduce((s, x) => s + x.monto, 0) / 30.4;
  const tope = Math.max(0, (E.fondo + g - debe - E.piso) / dias);
  return { hay: Math.max(0, (vivir ? Math.min(vivir, tope) : tope) - g), g, pasado: g > (vivir ? Math.min(vivir, tope) : tope) + .5, hasta: ing && ing.fecha, justo: vivir > tope + .5, debe };
}
function vHoy() {
  const h = hoyT(), T = todo(), con = conDinero();
  if (tocada && !T.some((x) => x.id === tocada)) tocada = '';
  Telar.pon(T, tocada); $('telar').hidden = !T.length; llego();
  $('y-dia').hidden = !T.length || !con;
  const x = T.find((y) => y.id === tocada);
  $('y-ficha').innerHTML = x ? `<div class="fi"><p><b>${esc(x.nombre)}: ${esc(din(x.monto))}</b><small>${esc((x.fecha ? (x.d && x.toca < x.monto - .5 ? `${din(x.toca)}, ` : '') + plazo(x.fecha) : 'Sin fecha fija') + '. ' + (x.d ? tipoDe(x.d)[1] : 'Cuenta por pagar') + '.')}</small></p><div class="op">${botonPagar(x, 'p')}</div></div>`
    : T.length ? '<p class="pista">Cada cuerda es algo que debes: cuanto más larga, más debes. Cada nudo es un pago. Toca una para pagarla.</p>' : '';
  if (!T.length) {
    const fin = E.deudas.length || E.pagos.length; $('y-sobre').textContent = '';
    $('y-tit').textContent = fin ? 'No debes nada' : 'Vamos a sacarte de deudas'; $('y-baj').textContent = fin ? 'Ni una cuerda colgando. Lo que pagabas en cuotas ahora es tuyo.' : 'Anota lo que debes, a quien sea: banco, persona, casa. Luego me dices con cuánto cuentas y te digo qué pagar, cuándo y con qué.';
    $('y-bot').innerHTML = '<button class="bt p" data-a="nueva">Agregar una deuda</button><button class="bt" data-a="nuevacuenta">Agregar una cuenta por pagar</button>'; return;
  }
  if (!con) { $('y-sobre').textContent = `Debes ${din(T.reduce((a, y) => a + y.monto, 0))}`; $('y-tit').textContent = '¿Con cuánto cuentas?'; $('y-baj').textContent = 'Sigue agregando lo que debes o dime ya cuánto tienes y cuánto te entra. Con eso armo tu plan.';
    $('y-bot').innerHTML = '<a class="bt p" href="#tengo">Decir cuánto tengo</a><button class="bt" data-a="nueva">Agregar otra deuda</button>'; return; }
  const { A, p } = plan(), F = A.falta, hoyA = p.acciones.filter((a) => !a.dia && a.tipo !== 'entra'), pa = hoyA.find((a) => a.tipo === 'pagar') || hoyA.find((a) => a.tipo === 'extra'), fa = hoyA.find((a) => a.tipo === 'falta'), prox = p.acciones.find((a) => a.dia && a.tipo !== 'entra');
  $('y-sobre').textContent = F.monto ? `Te faltan ${din(F.monto)} para cubrirlo todo` : p.fin === null ? 'Alcanza este mes, pero la deuda no baja' : E.deudas.some((d) => d.saldo > 0) ? `Vas bien: terminas en ${mesLargo(p.fechaFin)}` : 'Vas bien: alcanza para todo';
  const bot = (a) => `<button class="bt p" data-a="hecho" data-c="${a.clase}" data-t="${a.tipo}" data-d="${a.id}" data-m="${a.monto}">Ya lo pagué</button>`;
  if (pa) { const d = E.deudas.find((y) => y.id === pa.id); $('y-tit').textContent = pa.tipo === 'extra' ? pa.liquida ? `Termina hoy «${pa.nombre}» con ${din(pa.monto)}` : `Adelanta ${din(pa.monto)} a «${pa.nombre}»` : `Paga hoy ${din(pa.monto)} de «${pa.nombre}»`;
    $('y-baj').textContent = pa.tipo === 'extra' ? `Es lo que te sobra después de apartar lo que vence y tus gastos.${d && d.tasa ? ` Esa deuda cobra ${Math.round(d.tasa)}\u00a0% al año.` : ''}` : pa.tarde ? 'Está atrasada y tienes con qué: hazlo ahora.' : 'Vence hoy y tienes con qué.';
    $('y-bot').innerHTML = bot(pa) + '<a class="bt" href="#plan">Ver el porqué</a>'; }
  else if (fa) { $('y-tit').textContent = `Habla hoy por «${fa.nombre}»`; $('y-baj').textContent = `Son ${din(fa.monto)} y no conviene pagarlo ahora: ese dinero hace falta para algo más urgente. Avisa y propón una fecha.`; $('y-bot').innerHTML = negocia(fa.id, fa.monto, fa.falta, fa.fecha, 'p') + '<a class="bt" href="#plan">De dónde sacarlo</a>'; }
  else { $('y-tit').textContent = 'Hoy no pagues nada'; $('y-baj').textContent = prox ? `Guarda. Lo próximo es «${prox.nombre}»: ${din(prox.monto)} el ${diaLargo(prox.fecha)}.` : 'No hay nada con fecha en los próximos dos meses.'; $('y-bot').innerHTML = '<a class="bt p" href="#plan">Ver mi plan</a>'; }
  const l = limite(); $('y-lim').textContent = din(l.hay); $('y-lim').className = 'enorme' + (l.hay < 1 ? ' mal' : '');
  $('y-limt').textContent = (l.pasado ? `Ya gastaste ${din(l.g)} y te pasaste. ` : l.g ? `Ya gastaste ${din(l.g)} hoy. ` : '') + (l.hay < 1 && !l.pasado ? `No queda margen: ${din(l.debe)} ya tienen dueño antes de tu próximo ingreso.` : l.justo ? `Es menos de lo que sueles gastar, pero así llegas ${l.hasta ? `al ${diaLargo(l.hasta)}` : 'a fin de mes'} con todo pagado.` : `Al día, ${l.hasta ? `hasta que cobres el ${diaLargo(l.hasta)}` : 'durante el mes'}, sin tocar lo de tus deudas.`);
  $('y-sem').innerHTML = lineas(p, p.acciones.filter((a) => a.dia && a.dia <= 7)) || '<li><p>Nada que pagar esta semana.</p></li>';
}

/* --- Debo --- */
let grupoD = '';
function vDebo() {
  const T = todo(), t = T.reduce((a, x) => a + x.monto, 0), h = hoyT(), hay = Object.keys(G5).filter((k) => T.some((x) => x.k === k)); if (!hay.includes(grupoD)) grupoD = '';
  $('d-tot').textContent = din(t); const cu = M.resumen(E).cuotas;
  $('d-baj').textContent = T.length ? `${T.length === 1 ? 'Es una cosa' : `Son ${T.length} cosas`}, de lo más urgente a lo que puede esperar.${cu ? ` En cuotas pagas ${din(cu)} al mes.` : ''}` : 'Aquí van tus deudas con cualquiera y tus cuentas por pagar.';
  $('d-filtro').innerHTML = hay.length < 2 ? '' : [['', 'Todo'], ...hay.map((k) => [k, G5[k][0]])].map(([k, n]) => `<label><input type="radio" name="grupo-d" value="${k}"${k === grupoD ? ' checked' : ''}><span>${n}</span></label>`).join('');
  const S = [['Atrasado', (x) => x.atr], ['En 7 días', (x) => x.fecha && !x.atr && M.dias(h, x.fecha) <= 7], ['En 30 días', (x) => x.fecha && !x.atr && M.dias(h, x.fecha) > 7 && M.dias(h, x.fecha) <= 30], ['Más adelante', (x) => x.fecha && !x.atr && M.dias(h, x.fecha) > 30], ['Sin fecha', (x) => !x.fecha]];
  const abiertas = new Set([...document.querySelectorAll('#d-lista details[open]')].map((e) => e.dataset.id)), V = T.filter((x) => !grupoD || x.k === grupoD);
  const fila = (x) => `<details data-id="${x.id}"${abiertas.has(x.id) ? ' open' : ''} style="--k:${TINTES[x.k][1]}"><summary><span><b>${esc(x.nombre)}</b><small>${esc(x.fecha ? (x.d && x.toca < x.monto - .5 ? `Cuota de ${din(x.toca)}, ` : '') + (x.atr > 1 ? `${x.atr} cuotas atrasadas` : plazo(x.fecha)) : x.d && x.d.forma === 'cuotas' && !x.d.cuota ? 'Falta la cuota' : x.c ? 'Falta la fecha' : 'Cuando puedas')}</small></span><strong class="num">${esc(din(x.monto))}</strong></summary><div>${x.d ? ficha(x.d) : `<p class="soft">Cuenta por pagar${x.c.repite === 'mes' ? ', cada mes' : ''}. Si no pagas: ${CLASES.find((c) => c[0] === x.c.clase)[1].toLowerCase()}.</p>${dobleCuenta(x.c)}`}<div class="op">${botonPagar(x, 'p')}<button class="bt" data-a="${x.d ? 'editar' : 'editacuenta'}" data-d="${x.id}">Editar</button>${negocia(x.id, x.toca, x.toca, x.fecha || h, '', !x.fecha)}<button class="bt" data-a="quitar" data-l="${x.d ? 'deudas' : 'cuentas'}" data-i="${E[x.d ? 'deudas' : 'cuentas'].indexOf(x.d || x.c)}">Quitar</button></div></div></details>`;
  const fin = E.deudas.filter((d) => !d.saldo);
  $('d-lista').innerHTML = S.map(([t2, f], i) => { const L = V.filter(f); return L.length ? `<div class="dg${i ? '' : ' t'}"><h3>${t2}</h3>${L.map(fila).join('')}</div>` : ''; }).join('') +
    (fin.length && !grupoD ? `<div class="dg"><h3>Terminadas</h3>${fin.map((d) => `<div class="dd"><b>${esc(nomD(d))}</b><button class="bt" data-a="quitar" data-l="deudas" data-i="${E.deudas.indexOf(d)}">Quitar de la lista</button></div>`).join('')}</div>` : '');
}
const dobleCuenta = (c) => c.repite === 'mes' && c.nombre && E.gastos.some((g) => g.monto && g.nombre.trim().toLowerCase() === c.nombre.trim().toLowerCase()) ? '<p class="mal">También está en tus gastos de «Tengo»: quítala de uno de los dos lados.</p>' : '';
const negocia = (id, monto, falta, fecha, c, tasa) => `<button class="bt ${c || ''}" data-a="negociar" data-d="${id}" data-m="${tasa ? 0 : monto}" data-t="${Math.max(0, Math.round(monto - falta))}" data-f="${fecha}">Mensaje para negociar</button>`;
function ficha(d) {
  const p = M.pagar([d], 0, 'minimos'), cu = d.forma === 'cuotas', nb = cu && d.cuota && M.noBaja(d), hechos = E.pagos.filter((x) => x.deuda === d.id).length;
  const e = nb ? `No baja: el interés es de ${din(d.saldo * M.mensual(d.tasa))} al mes y la cuota no lo cubre.` : cu && d.cuota && p.meses ? `Solo con la cuota acabas en ${fechaEn(p.meses)} y pagas ${din(p.interes)} de interés.` : !cu && d.tasa ? `Crece ${din(d.saldo * M.mensual(d.tasa))} al mes por interés.` : '';
  return `<p class="soft">${tipoDe(d)[1]}. ${d.tasa ? `Interés de ${(+d.tasa.toFixed(1)).toLocaleString('es')}\u00a0% al año` : 'Sin interés'}. ${hechos ? `${hechos} ${hechos === 1 ? 'pago hecho' : 'pagos hechos'}` : 'Sin pagos anotados'}.</p>${e ? `<p${nb ? ' class="mal"' : ''}>${esc(e)}</p>` : ''}${d.nota ? `<p>Acuerdo: ${esc(d.nota)}</p>` : ''}`;
}

/* --- Anotar rápido --- */
let movT = 'gasto', editaC = '';
function abreMov(t) { movT = t; $('f-mov').reset(); $('mv-tit').textContent = t === 'gasto' ? '¿Cuánto gastaste?' : '¿Cuánto te entró?'; $('mv-que').textContent = t === 'gasto' ? 'En qué (opcional)' : 'De dónde (opcional)'; notaMov(); $('dlg-mov').showModal(); $('mv-monto').focus(); }
function notaMov() { const m = M.leerNumero($('mv-monto').value), l = limite(); $('mv-nota').textContent = movT === 'gasto' ? !m ? `Hoy puedes gastar ${din(l.hay)}.` : m > l.hay + .5 ? `Te pasas ${din(m - l.hay)} de lo de hoy. Lo recupero de los días que siguen.` : `Te quedarían ${din(l.hay - m)} para hoy.` : `Tendrías ${din(E.fondo + m)} y rehago tu plan.`; }
const RAPIDAS = [['Alquiler', 'corta'], ['Luz', 'corta'], ['Agua', 'corta'], ['Gas', 'corta'], ['Internet', 'mora'], ['Celular', 'mora'], ['Colegio', 'mora'], ['Seguro', 'mora']];
function abreCuenta(id) {
  const c = E.cuentas.find((x) => x.id === id); editaC = c ? id : ''; $('f-cuenta').reset(); $('cu-tit').textContent = c ? 'Editar cuenta por pagar' : 'Nueva cuenta por pagar'; $('cu-nota').textContent = '';
  $('cu-rap').hidden = !!c; $('cu-rap').innerHTML = RAPIDAS.map(([n]) => `<button class="bt" type="button" data-a="rapida" data-n="${n}">${n}</button>`).join('');
  $('cu-clase').innerHTML = CLASES.map(([a, b]) => `<option value="${a}">${b}</option>`).join(''); $('cu-clase').value = c ? c.clase : 'mora'; marca('curep', c ? c.repite : 'mes');
  if (c) { $('cu-nombre').value = c.nombre; $('cu-monto').value = c.monto || ''; $('cu-fecha').value = c.fecha; }
  $('dlg-cuenta').showModal();
}

/* --- Plan --- */
let mas = 0, elegida = '', consejo = null;
const MODOS = { caja: ['Asegurar el mes', 'Primero junta un mes de gastos y luego adelanta la deuda más cara.'], interes: ['Pagar menos interés', 'Todo lo que sobre va a la deuda que más interés cobra.'], cuotas: ['Quitarme cuotas pronto', 'Cierra primero las deudas que liberan más dinero al mes.'] };
const POR = {
  hueco: () => 'Te recomiendo asegurar el mes: hoy no alcanza para todo y adelantar deudas te dejaría sin efectivo.',
  variable: () => 'Te recomiendo asegurar el mes: tus ingresos cambian, y un mes flojo sin efectivo te obliga a pedir prestado.',
  nocierra: () => 'Te recomiendo asegurar el mes: con lo que entra ahora las deudas no terminan. Antes hay que ganar más, gastar menos o renegociar.',
  alivio: () => 'Te recomiendo quitarte cuotas pronto: pagas casi el mismo interés y cada mes te queda más dinero libre.',
  ahorro: () => 'Te recomiendo pagar menos interés: tus pagos están cubiertos, así que conviene atacar lo que más te cobra.' };
/* Sin otra indicación, el plan nunca adelanta deudas con la última semana de gastos. */
const reserva = () => E.piso || Math.ceil(E.gastos.reduce((a, g) => a + g.monto, 0) / 43) * 10;
function opciones() { return { piso: reserva(), suma: mas, probable: E.probable }; }
const conDinero = () => E.fondo + mas > 0 || E.ingresos.some((x) => x.monto > 0);
function plan() { const A = consejo = M.asesorar(E, hoyT(), opciones()), modo = MODOS[elegida] ? elegida : A.mejor; return { A, p: A.planes.find((x) => x.modo === modo) }; }
function vPlan() {
  const h = hoyT(), hay = E.deudas.some((d) => d.saldo > 0) || E.cuentas.some((c) => c.monto > 0), s = (t) => t.reduce((x, y) => x + y, 0);
  for (const [i, v] of [['s-fondo', E.fondo], ['s-piso', E.piso]]) if (document.activeElement !== $(i)) $(i).value = v || '';
  $('s-prob').checked = E.probable; $('s-piso').placeholder = reserva(); $('s-planes').hidden = $('s-pasos').hidden = !(hay && conDinero()); $('s-din').hidden = !hay;
  if (!hay || !conDinero()) { $('s-sobre').textContent = ''; $('s-tit').textContent = hay ? 'Dime con cuánto cuentas' : 'Anota lo que debes y armo tu plan'; $('s-baj').textContent = hay ? 'Pon aquí lo que tienes hoy, y en Tengo lo que te entra cada mes.' : 'Usa el botón de anotar: sirve cualquier deuda o cuenta por pagar.'; return; }
  const { A, p } = plan(), F = A.falta, r = M.resumen(E), dd = (a) => a.dia <= 30, v = new Set();
  const vence = s(p.acciones.filter((a) => dd(a) && (a.tipo === 'pagar' || a.tipo === 'falta') && !v.has(a.id + a.vence) && v.add(a.id + a.vence)).map((a) => a.monto)), entra = s(p.acciones.filter((a) => dd(a) && a.tipo === 'entra').map((a) => a.monto));
  $('s-sobre').textContent = `En 30 días entran ${din(entra)} y vencen ${din(vence)}`;
  $('s-tit').textContent = F.monto ? `Te faltan ${din(F.monto)}` : p.fin === null ? 'Alcanza este mes, pero la deuda no baja' : p.fin === 0 ? 'Puedes terminar con todo hoy' : r.deuda ? `Sin deudas en ${mesLargo(p.fechaFin)}` : 'Alcanza para todas tus cuentas';
  $('s-baj').textContent = F.monto ? `El hueco empieza ${F.fecha <= h ? 'hoy' : 'el ' + diaLargo(F.fecha)}. Abajo tienes qué pagar primero, qué puede esperar y de dónde sacar lo que falta.` : p.margen < 0 ? `Cuidado: en un mes normal salen ${din(-p.margen)} más de lo que entra. Lo que tienes ahora lo tapa, pero se va gastando.` : 'Alcanza para cada pago en su fecha y lo que sobra adelanta tus deudas.';
  $('s-por').textContent = POR[A.motivo]();
  $('s-ops').innerHTML = A.planes.map((x) => `<label><input type="radio" name="modo-s" value="${x.modo}"${x === p ? ' checked' : ''}><b>${MODOS[x.modo][0]}</b>${x.modo === A.mejor ? '<em>La que te recomiendo</em>' : ''}<strong>${!r.deuda ? 'Sin deudas' : x.fin === null ? 'No termina así' : x.fin === 0 ? 'Terminas hoy' : mesLargo(x.fechaFin)}</strong><small>${x.interes === null || !r.deuda ? '' : esc(din(x.interes)) + ' de interés. '}Lo mínimo que tendrás en mano: ${esc(din(x.minimo))}.</small><small style="margin-top:8px">${MODOS[x.modo][1]}</small></label>`).join('');
  const pro = E.posibles.filter((x) => x.tipo === 'probable' && x.monto > 0 && (!x.fecha || x.fecha > h)), pS = s(pro.map((x) => x.monto));
  $('s-probl').hidden = !pro.length; $('s-probt').textContent = `Contar también con ${din(pS)} que podría conseguir`;
  pasos(p); saca(p, F, pro);
  const f0 = local(h), dia = (i) => { const f = new Date(f0.getFullYear(), f0.getMonth(), f0.getDate() + i); return f.getDate() + ' ' + f.toLocaleDateString('es', { month: 'short' }).replace('.', ''); };
  grafico($('s-fig'), null, p.serie, '', 'Tendrías', 'Dinero que tendrías en mano cada día durante los próximos 60 días', { eje: (i) => i ? dia(i) : 'Hoy', tip: (i) => i ? dia(i) : 'Hoy' });
}
const mesLargo = (t) => { const f = local(t); return f.toLocaleDateString('es', { month: 'long' }) + ' de ' + f.getFullYear(); };
function pasos(p) {
  $('s-pbaj').textContent = mas ? `Prueba con ${din(mas)} más. Borra esa cifra para volver a tu plan real.` : 'Los próximos 45 días, en orden. Marca lo que vayas haciendo y rehago el plan.';
  const L = p.acciones.filter((a) => a.dia <= 45);
  $('s-lista').innerHTML = (L[0] && !L[0].dia ? '' : '<li><h3>Hoy</h3><p>No pagues nada todavía.</p></li>') + lineas(p, L);
}
function lineas(p, lista) {
  const dias = [...new Set(lista.map((a) => a.fecha))], libre = !mas;
  const cuerpo = (a) => {
    const n = `«${esc(a.nombre)}»`, d = a.clase === 'deuda' && E.deudas.find((x) => x.id === a.id), m = esc(din(a.monto));
    if (a.tipo === 'entra') return `<p>Entran <b>${m}</b> de ${n}</p>`;
    if (a.tipo === 'falta') return `<p><b class="mal">No alcanza para ${n}</b><small>Son ${m}${a.vence < a.fecha ? `, venció el ${diaLargo(a.vence)},` : ''} y faltan ${esc(din(a.falta))}. ${a.prio === 3 ? 'Es lo que mejor puede esperar.' : a.prio === 1 ? 'Es lo más urgente: consíguelo antes que nada.' : a.vence < a.fecha ? 'Habla hoy mismo: cada día suma mora.' : 'Avisa antes de que venza, no después.'}</small></p><button class="bt" data-a="negociar" data-d="${a.id}" data-m="${a.monto}" data-t="${Math.max(0, Math.round(a.monto - a.falta))}" data-f="${a.fecha}">Mensaje para negociar</button>`;
    const porque = a.tipo === 'extra' ? (p.modo === 'cuotas' && d.cuota ? `Te libera ${din(d.cuota)} al mes cuando la cierres.` : d.tasa ? `Cobra ${Math.round(d.tasa)}\u00a0% al año, la que más de las que quedan.` : 'No cobra interés, pero ya no queda otra más cara.') : a.tarde ? 'Está atrasada: ponte al día con esto.' : a.prio === 1 ? 'Va primero: si no pagas, te lo cortan o lo pierdes.' : a.prio === 3 ? 'Puede esperar, pero te alcanza.' : 'Así evitas mora y quedar mal.';
    const btn = libre && a.dia <= (a.tipo === 'extra' ? 0 : 7) ? `<button class="bt" data-a="hecho" data-c="${a.clase}" data-t="${a.tipo}" data-d="${a.id}" data-m="${a.monto}">Ya lo pagué</button>` : '';
    return `<p>${a.tipo === 'extra' ? a.liquida ? `Termina ${n} con <b>${m}</b>` : `Adelanta <b>${m}</b> a ${n}` : `Paga <b>${m}</b> de ${n}`}<small>${esc(porque)}</small></p>${btn}`;
  };
  const hoyS = hoyT();
  return dias.map((f) => `<li><h3>${f === hoyS ? 'Hoy' : diaLargo(f).replace(/ de \d+$/, '')}</h3>${lista.filter((a) => a.fecha === f).map((a) => `<div class="paso">${cuerpo(a)}</div>`).join('')}</li>`).join('');
}
/* De dónde sacar lo que falta o, si no falta, cómo mejorar el plan. */
function saca(p, F, pro) {
  const L = [], h = hoyT(), gustos = E.gastos.filter((g) => g.tipo === 'gusto' && g.monto > 0), gS = gustos.reduce((a, g) => a + g.monto, 0);
  const caras = E.deudas.filter((d) => d.saldo > 0 && d.tasa >= 40).sort((a, b) => b.saldo * b.tasa - a.saldo * a.tasa), cara = caras[0];
  const base = consejo.planes.find((x) => x.modo === p.modo);
  if (F.monto) {
    if (!E.probable) pro.forEach((x) => { const q = M.conseguir({ ...E, posibles: [{ ...x, tipo: 'seguro' }, ...E.posibles.filter((y) => y.tipo === 'seguro')] }, h, { ...opciones(), modo: 'caja' }).monto; if (q < F.monto) L.push([`Consigue «${esc(x.nombre || 'dinero extra')}»`, `Son ${esc(din(x.monto))}. ${q ? `Lo que falta baja a ${esc(din(q))}` : 'Con eso cierras el hueco'}${x.fecha ? `, si llega el ${diaLargo(x.fecha)}` : ''}.`]); });
    if (gS) L.push([`Frena los gustos este mes`, `${gustos.slice(0, 3).map((g) => `«${esc(g.nombre || 'Sin nombre')}»`).join(', ')}: hasta ${esc(din(gS))} al mes.`]);
    const v = new Set(); F.faltas.filter((f) => f.id && !v.has(f.id) && v.add(f.id)).slice(0, 3).forEach((f) => { const d = E.deudas.find((x) => x.id === f.id); L.push([f.prio === 3 ? `Pide esperar con «${esc(f.nombre)}»` : `Negocia «${esc(f.nombre)}» ${f.fecha <= h ? 'hoy mismo' : 'antes del ' + diaLargo(f.fecha)}`, `${consejoTrato(d)}<br><button class="bt" data-a="negociar" data-d="${f.id}" data-m="${f.monto}" data-t="${Math.max(0, Math.round(f.monto - f.falta))}" data-f="${f.fecha}">Mensaje para negociar</button>`]); });
    L.push(['No lo tapes con otro préstamo caro', cara ? `«${esc(nomD(cara))}» ya te cobra ${Math.round(cara.tasa)}\u00a0% al año. Un préstamo nuevo solo sirve si cobra bastante menos y no alarga el problema.` : 'Pedir para pagar solo mueve el hueco al mes siguiente, y con interés.']);
  } else {
    if (!E.probable && pro.length) { const q = M.estrategia(E, h, { ...opciones(), modo: p.modo, probable: true }), g = (base.interes || 0) - (q.interes || 0);
      if (q.fin !== null && (base.fin === null || q.fin < base.fin - 15)) L.push(['Consigue el dinero extra', `Con lo que podrías conseguir terminas en ${mesLargo(q.fechaFin)}${base.fin !== null && g >= 1 ? ` y te ahorras ${esc(din(g))} de interés` : ''}.`]); }
    if (cara) { const q = M.estrategia({ ...E, deudas: E.deudas.map((d) => d === cara ? { ...d, tasa: d.tasa / 2 } : d) }, h, { ...opciones(), modo: p.modo }), g = base.interes === null ? 0 : base.interes - (q.interes || 0);
      L.push([`Renegocia «${esc(nomD(cara))}»`, `Te cobra ${Math.round(cara.tasa)}\u00a0% al año. ${g >= 1 ? `Si logras la mitad, te ahorras ${esc(din(g))}. ` : ''}${tipoDe(cara)[2] === 'banco' ? 'Pide cotización en otra entidad: a veces compran la deuda con menos interés.' : 'Ofrece pagar una parte ahora a cambio de menos interés.'}<br><button class="bt" data-a="negociar" data-d="${cara.id}" data-m="0" data-t="0">Mensaje para negociar</button>`]); }
    if (gS && p.fin) { const q = M.estrategia({ ...E, gastos: E.gastos.map((g) => g.tipo === 'gusto' ? { ...g, monto: g.monto / 2 } : g) }, h, { ...opciones(), modo: p.modo }); if (q.fin !== null && q.fin < p.fin - 15) L.push(['Baja los gustos a la mitad', `Serían ${esc(din(gS / 2))} más al mes: terminas en ${mesLargo(q.fechaFin)}.`]); }
    if (!L.length) L.push(['Mantén el rumbo', 'Actualiza tu dinero cuando cambie y revisa el plan cada semana.']);
  }
  E.deudas.filter((d) => d.saldo > 0 && d.forma === 'libre').slice(0, 1).forEach((d) => L.push([`Ponle fecha a «${esc(nomD(d))}»`, 'Queda para el final porque nadie te apura. Acuerda una fecha, aunque sea lejana: cuida la relación.']));
  const pre = E.posibles.filter((x) => x.tipo === 'prestado' && x.monto > 0);
  if (pre.length) L.push(['Sobre el dinero prestado', `No lo cuento en el plan, porque «${esc(pre[0].nombre || 'ese préstamo')}» también habría que devolverlo. ${cara ? `Solo conviene si te cobra menos de ${Math.round(cara.tasa)}\u00a0% al año y lo usas entero para bajar «${esc(nomD(cara))}».` : 'Tus deudas no son caras: no te conviene cambiarlas por otra.'}`]);
  $('s-saca').innerHTML = `<h2>${F.monto ? 'De dónde sacarlo' : 'Cómo salir antes'}</h2><ul class="saca">${L.map(([a, b]) => `<li><b>${a}</b><br>${b}</li>`).join('')}</ul>`;
}
function consejoTrato(d) {
  if (!d) return 'Pide unos días más o pagar en dos partes.';
  return { persona: d.tipo === 'junta' ? 'Avisa ya a quien organiza: pide cambiar tu turno o partir el aporte.' : d.tipo === 'prestamista' ? 'Ofrece una parte ahora y pide que el resto no siga sumando interés. Exige recibo de cada pago.' : 'Avísale antes de la fecha, dale una parte y propón un día exacto para el resto.',
    banco: 'Pide reprogramar o fraccionar antes de que venza. Pregunta cuánto terminarías pagando en total.', casa: 'Ofrece una parte ahora y el resto en fechas fijas. Pide que quede por escrito.', otro: 'Pregunta si puedes pagar en partes y qué recargo tiene.' }[tipoDe(d)[2]];
}
function mensaje(id, monto, tengo, fecha) {
  const d = E.deudas.find((x) => x.id === id), c = E.cuentas.find((x) => x.id === id), n = (d || c || {}).nombre || '', g = d ? tipoDe(d)[2] : 'casa';
  const ya = fecha && fecha <= hoyT(), cuandoes = ya ? 'que ya me toca' : `que vence el ${fecha ? diaLargo(fecha) : ''}`;
  const parte = tengo > 0 ? `Puedo pagar ${din(tengo)} ${ya ? 'ahora' : 'en esa fecha'} y el resto el [día que puedas cumplir].` : 'Propongo pagarlo el [día que puedas cumplir].';
  if (!monto) return g === 'banco' ? `Hola. Tengo una deuda con ustedes (${n}) por ${din(d.saldo)} al ${d.tasa}\u00a0% anual. Quiero terminar de pagarla y busco mejores condiciones. ¿Qué tasa me ofrecen si la refinancio? Envíenme, por favor, la nueva cuota, el plazo y el total que pagaría.` : `Hola. Quiero terminar de pagarte lo de «${n}» (${din(d.saldo)}). El interés se me está haciendo difícil. Si te adelanto [monto] ahora, ¿podemos bajarlo y dejar fechas fijas para el resto? Lo ponemos por escrito para que los dos estemos tranquilos.`;
  if (g === 'persona') return `Hola. Te escribo porque quiero cumplirte. ${ya ? 'Ya' : `El ${diaLargo(fecha)}`} me toca pagarte ${din(monto)} por «${n}» y no voy a llegar con todo. ${parte} ¿Te parece bien? Si quieres, lo dejamos por escrito.`;
  if (g === 'banco') return `Hola. Tengo un pago de ${din(monto)} por «${n}» ${cuandoes} y este mes no podré cubrirlo completo. Quiero mantenerme al día. ${parte} ¿Pueden reprogramarlo o fraccionarlo? Indíquenme, por favor, la nueva cuota, si hay recargos y el total que pagaría, por escrito.`;
  return `Hola. Tengo pendiente «${n}» por ${din(monto)}, ${cuandoes}. Este mes no llego a cubrirlo completo. ${parte} ¿Podemos acordarlo así, sin corte ni recargo? Les agradecería que me lo confirmen por escrito.`;
}
/* Dinero que ya debió llegar desde la última vez que se actualizó el efectivo. */
function llegados() {
  const h = hoyT(), L = [];
  E.ingresos.forEach((x) => { if (!x.monto) return; for (let m = E.fondoAl.slice(0, 7); m <= h.slice(0, 7); m = M.masMes(m, 1)) { const f = M.vence(m, x.dia); if (f > E.fondoAl && f <= h) L.push({ nombre: x.nombre || 'Ingreso', monto: x.monto, fecha: f }); } });
  E.posibles.forEach((x) => { if (x.tipo === 'seguro' && x.monto && x.fecha && x.fecha <= h) L.push({ nombre: x.nombre || 'Dinero extra', monto: x.monto, fecha: x.fecha }); });
  return L;
}
function llego() {
  const L = llegados(), n = M.dias(E.fondoAl, hoyT()), t = L.reduce((a, x) => a + x.monto, 0);
  $('s-llego').innerHTML = L.length ? `<p>Ya debió entrar ${esc(L.slice(0, 4).map((x) => `${din(x.monto)} de «${x.nombre}»`).join(', '))}${L.length > 4 ? ' y más' : ''}. ¿Lo sumo a tu dinero?</p><div class="op"><button class="bt p" data-a="llego" data-m="${t}">Sí, sumar ${esc(din(t))}</button><button class="bt" data-a="llego" data-m="0">Ya está contado</button></div>`
    : n >= 5 && E.fondo ? `<p class="baj">Tu dinero lo anotaste hace ${n} días. Confirma la cifra para que el plan sea exacto.</p>` : '';
}
/* Paga una cuenta: baja el efectivo, queda en el historial y, si es mensual, pasa al mes siguiente. */
function pagaCuenta(id) {
  const c = E.cuentas.find((x) => x.id === id); if (!c || !c.monto) return;
  const sig = c.repite === 'mes' ? M.vence(M.masMes(c.fecha.slice(0, 7), 1), c.dia) : '';
  cambiar({ ...E, fondo: Math.max(0, E.fondo - c.monto), cuentas: sig ? E.cuentas.map((x) => x === c ? { ...x, fecha: sig } : x) : E.cuentas.filter((x) => x !== c),
    pagos: E.pagos.concat({ id: uid(), deuda: c.id, nombre: c.nombre, fecha: hoyT(), monto: c.monto, cuota: 0, mes: '', cuenta: true, cerrado: true, interes: null, capital: null }) }, `Pagaste «${c.nombre || 'la cuenta'}». Te quedan ${din(Math.max(0, E.fondo - c.monto))} en mano.`);
}
/* --- Metas --- */
function vMetas() {
  const h = M.ruta(E, 0).filter((x) => x.id === 'meta'), r = M.resumen(E), tarde = retrasadas();
  const n = E.metas.filter((m) => m.total).length;
  $('m-tit').textContent = !n ? '¿A dónde quieres llegar?' : !tarde.length ? (n === 1 ? 'Tu meta va a tiempo' : `Tus ${n} metas van a tiempo`) : tarde.length === 1 ? `«${tarde[0].nombre || 'Tu meta'}» llega tarde` : `${tarde.length} metas llegan tarde`;
  E.metas.forEach((m) => { const el = $('res-' + m.id); if (!el) return; const x = h.find((y) => y.meta === m.id);
    if (!x) { el.className = 'res soft'; el.textContent = 'Pon cuánto cuesta.'; return; }
    const falta = Math.max(0, m.total - m.guardado), q = M.mesesHasta(m.fecha, hoy()), mal = tarde.some((t) => t.id === m.id);
    el.innerHTML = barra(Math.min(1, m.guardado / m.total)) + `<p class="${mal ? 'mal' : 'soft'}">` + esc(!falta ? 'Ya la tienes completa.' :
      `Faltan ${din(falta)}. ` + (q > 0 ? `Para llegar a la fecha: ${din(Math.ceil(falta / q))} al mes. ` : m.fecha ? 'La fecha ya llegó. ' : '') + (x.mes === null ? 'Con lo que te queda hoy no hay fecha estimada.' : `Por tu ruta llega en ${fechaEn(x.mes)}.`)) + '</p>'; });
}

/* --- Consultas --- */
function vCrecer() {
  const g = E.crecer;
  const s = M.crecer(g.ini, g.mes, g.tasa, g.anos), f = s.con[s.con.length - 1], p = s.sin[s.sin.length - 1];
  $('g-tit').textContent = g.anos && f ? `En ${dura(g.anos * 12)} serían ${din(f)}` : '¿Cuánto crece lo que ahorras?';
  $('g-fig').hidden = !(g.anos && f);
  if (g.anos && f) grafico($('g-fig'), s.sin, s.con, 'Lo que pones: ' + din(p), 'Con rendimiento: ' + din(f), 'Crecimiento del ahorro con y sin rendimiento');
}
function vConsultas() {
  const c = E.compra, r = M.resumen(E);
  document.querySelectorAll('.cu').forEach((e) => { e.hidden = c.modo !== 'cuotas'; });
  if (!c.precio || !r.ingreso) $('c-res').innerHTML = `<p class="soft">${r.ingreso ? 'Pon el precio y te digo cómo te deja.' : 'Antes necesito tus ingresos y gastos, en Tengo.'}</p>`;
  else {
    const v = M.compra(E, c), ra = [];
    if (c.modo === 'cuotas') {
      ra.push(`Cuota de ${din(v.cuota)} al mes; en total pagas ${din(v.total)}${v.total - c.precio >= 1 ? `, ${din(v.total - c.precio)} más que de contado` : ''}.`);
      ra.push(v.sobra < 0 ? `El mes dejaría de cerrar: te faltarían ${din(-v.sobra)}.` : `Te quedarían ${din(v.sobra)} libres al mes.`);
      ra.push(`Tus cuotas pasarían a ser el ${pct(v.pesoCuotas)} de lo que ganas.`);
      if (c.tasa >= M.TASA_CARA) ra.push('Es una deuda cara. Mejor juntar y pagar de contado.');
    } else ra.push(v.falta ? `Tus ahorros no alcanzan: faltan ${din(v.falta)}.` : `Tus ahorros pasarían de cubrir ${meses1(r.cobertura)} a cubrir ${meses1(v.cobertura)}.`);
    if (v.antes !== null && v.despues === null) ra.push('Tu ruta se quedaría sin fecha de llegada.');
    else if (v.despues > v.antes) ra.push(`Retrasa tu terreno firme ${dura(v.despues - v.antes)}.`);
    if (v.nivel !== 'si' && v.espera) ra.push(`Apartando los ${din(r.sobra)} que te quedan, lo juntas en ${dura(v.espera)} sin tocar los ahorros.`);
    $('c-res').innerHTML = `<p class="gran">${{ si: 'Sí, te lo puedes permitir', ojo: 'Puedes, pero te aprieta', no: 'Mejor espera' }[v.nivel]}</p><ul class="raz">${ra.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }
  const cara = r.vivas.slice().sort((a, b) => b.tasa - a.tasa)[0], abierto = [...$('preg').children].map((d) => d.open);
  const Q = [
    ['¿Ahorro o pago deudas?', !cara ? 'No tienes deudas: todo lo libre va a tu fondo y a tus metas.' : cara.tasa >= M.TASA_CARA ? `Primero un mes de colchón (${din(r.basico)})${r.cobertura >= 1 ? ', que ya tienes,' : ''} y después todo a «${cara.nombre}», que cobra ${cara.tasa}\u00a0% al año. Pagarla equivale a ganar ese interés sin riesgo.` : `Tus deudas cobran menos de ${M.TASA_CARA} % al año. Sigue con las cuotas y completa antes el fondo.`],
    ['¿Cuánto debo tener para emergencias?', `${din(r.basico * r.mesesFondo)}: ${r.mesesFondo} meses de lo necesario y las cuotas. ${E.variable ? 'Son seis porque tus ingresos cambian.' : 'Con ingresos que cambian cada mes serían seis.'} Hoy tienes ${din(E.fondo)}.`],
    ['¿Qué cuota nueva aguanto?', r.sobra <= 0 ? 'Ninguna por ahora: no te queda dinero libre.' : (() => { const m = Math.max(0, Math.min(r.sobra - .1 * r.ingreso, .35 * r.ingreso - r.cuotas)); return m > 0 ? `Hasta ${din(m)} al mes. Así todas tus cuotas no pasan de 35 % de lo que ganas y te sigue quedando un 10 % libre.` : 'Ninguna que sea prudente: pasarías de 35 % en cuotas o te quedarías con menos de un 10 % libre.'; })()],
    ['¿Cuándo empiezo a invertir?', r.vivas.some((d) => d.tasa >= M.TASA_CARA) || r.cobertura < r.mesesFondo ? 'Cuando tengas el fondo completo y ninguna deuda cara. Invertir antes te obliga a vender en mal momento si surge algo.' : 'Ya puedes, con dinero que no necesites en cinco años. Diversifica, compara comisiones y desconfía de quien prometa ganancias fijas altas.'],
    ['¿Y si me quedo sin ingresos?', r.basico ? `Tus ahorros cubren ${meses1(r.cobertura)} pagando lo necesario y las cuotas, sin gustos.` : 'Anota tus gastos y te lo calculo.']
  ];
  $('preg').innerHTML = Q.map(([q, a], i) => `<details${(abierto.length ? abierto[i] : !i) ? ' open' : ''}><summary>${q}</summary><p>${esc(a)}</p></details>`).join('');
}

/* Corregir el saldo cierra los pagos anteriores: ya están dentro de la cifra nueva. */
function fijar(d, saldo) {
  const det = M.libro(d, E.pagos).detalle;
  E.pagos.forEach((p) => { if (det[p.id]) { p.cerrado = true; p.interes = det[p.id].interes; p.capital = det[p.id].capital; } });
  d.base = d.saldo = saldo; d.desde = hoyT();
}
function detalles() {
  const t = {}; E.deudas.forEach((d) => Object.assign(t, M.libro(d, E.pagos).detalle));
  E.pagos.forEach((p) => { if (!t[p.id]) t[p.id] = { interes: p.interes, capital: p.capital }; });
  return t;
}
const todosPend = () => E.deudas.flatMap((d) => M.pendientes(d, E.pagos, hoyT())).sort((a, b) => a.fecha.localeCompare(b.fecha));
const cuando = (p) => p.dias < -1 ? `venció hace ${-p.dias} días` : p.dias === -1 ? 'venció ayer' : p.dias === 0 ? 'vence hoy' : p.dias === 1 ? 'vence mañana' : p.dias <= 14 ? `vence en ${p.dias} días` : `vence el ${diaLargo(p.fecha)}`;
let recien = '';

function anotar(id, monto, fecha, tipo, resta = true) {
  const d = E.deudas.find((x) => x.id === id), viejo = fecha < d.desde, nuevos = [];
  const base = { deuda: id, nombre: d.nombre, fecha, cuota: d.cuota };
  if (viejo) nuevos.push({ ...base, id: uid(), monto, mes: '', cerrado: true, interes: null, capital: null });
  else if (tipo === 'extra') nuevos.push({ ...base, id: uid(), monto, mes: '' });
  else {
    // Si paga varias cuotas atrasadas de una vez, cada una cubre su mes.
    const pen = M.pendientes(d, E.pagos, hoyT()), atr = pen.filter((p) => p.estado === 'atrasado');
    const cubre = atr.length ? atr.concat(pen.filter((p) => p.estado !== 'atrasado')) : pen.slice(0, 1);
    let resta = monto;
    cubre.forEach((p, i) => { if (resta <= 0.005) return; const x = i === cubre.length - 1 ? resta : Math.min(resta, p.falta); nuevos.push({ ...base, id: uid(), monto: x, mes: p.mes }); resta -= x; });
    if (!nuevos.length) nuevos.push({ ...base, id: uid(), monto, mes: '' });
  }
  recien = nuevos[nuevos.length - 1].id;
  cambiar({ ...E, fondo: resta ? Math.max(0, E.fondo - monto) : E.fondo, pagos: E.pagos.concat(nuevos) }, '');
  const y = E.deudas.find((x) => x.id === id), t = detalles(), s = (k) => nuevos.reduce((a, p) => a + (t[p.id][k] || 0), 0);
  const otra = objetivo();
  avisa(viejo ? 'Guardado en el historial. No resta del saldo, porque es anterior a la cifra que anotaste.'
    : !y.saldo ? `¡Terminaste «${nomD(y)}»!` + (otra && y.cuota ? ` Sus ${din(y.cuota)} al mes ahora pueden ir a «${nomD(otra)}».` : otra ? '' : ' Ya no debes nada.')
    : `Nudo atado. ${din(s('capital'))} bajaron tu deuda${s('interes') >= 1 ? ` y ${din(s('interes'))} fueron a interés` : ''}.`, true);
  setTimeout(() => { recien = ''; }, 900);
}
const objetivo = () => E.deudas.filter((d) => d.saldo > 0).sort((a, b) => b.tasa - a.tasa || a.saldo - b.saldo)[0];

/* --- Pagos --- */
let calMes = '', calDia = '', filtro = '';
function sucesos(mes) {
  const s = {}, pon = (f, x) => { if (f.startsWith(mes)) (s[f] = s[f] || []).push(x); }, este = hoyT().slice(0, 7);
  E.pagos.forEach((p) => pon(p.fecha, { tipo: 'p', nombre: p.nombre, monto: p.monto }));
  E.deudas.forEach((d) => {
    const pen = M.pendientes(d, E.pagos, hoyT()); if (!pen.length) return;
    pen.forEach((p) => pon(p.fecha, { tipo: p.estado === 'atrasado' ? 't' : 'v', nombre: d.nombre, monto: p.falta, d: d.id }));
    if (d.forma !== 'cuotas') return;
    const ult = pen[pen.length - 1].mes, n = M.pagar([d], 0, 'minimos').meses || 600;
    for (let i = 1, m = M.masMes(ult, 1); m <= mes && i < n - pen.length + 1; i++, m = M.masMes(m, 1)) if (m === mes && m > este) pon(M.vence(m, d.dia), { tipo: 'v', nombre: d.nombre, monto: d.cuota });
  });
  E.cuentas.filter((c) => c.monto && c.fecha).forEach((c) => {
    const x = (f) => pon(f, { tipo: f < hoyT() ? 't' : 'v', nombre: c.nombre, monto: c.monto });
    if (c.repite === 'mes') { if (mes >= c.fecha.slice(0, 7)) x(M.vence(mes, c.dia)); } else x(c.fecha);
  });
  return s;
}
function vPagos() {
  const h = hoyT(), a = h.slice(0, 4), t = detalles(), del = E.pagos.filter((p) => p.fecha.startsWith(a)), s = (k) => del.reduce((x, p) => x + (k === 'monto' ? p.monto : t[p.id][k] || 0), 0);
  const cue = del.filter((p) => p.cuenta).reduce((x, p) => x + p.monto, 0);
  $('q-tit').textContent = del.length ? `En ${a} llevas pagados ${din(s('monto'))}` : 'Todavía no hay pagos este año';
  $('q-baj').textContent = del.length ? `${din(s('capital'))} bajaron lo que debes y ${din(s('interes'))} se fueron en interés.${cue ? ` Otros ${din(cue)} fueron a cuentas por pagar.` : ''} El interés es un cálculo mío: tu banco puede cobrar además seguros o comisiones.` : 'Cada pago que anotes aparece aquí y en el calendario.';
  $('q-ics').hidden = window.self !== window.top || !(todosPend().length || E.cuentas.some((c) => c.fecha && c.monto));
  if (!calMes) calMes = h.slice(0, 7);
  const f = local(calMes), n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), hueco = (f.getDay() + 6) % 7, su = sucesos(calMes);
  const ti = f.toLocaleDateString('es', { month: 'long' }) + ' ' + f.getFullYear();
  $('q-mes').textContent = ti[0].toUpperCase() + ti.slice(1);
  const nom = { p: 'pagado', v: 'por pagar', t: 'atrasado' };
  $('q-cal').innerHTML = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'].map((x) => `<span>${x}</span>`).join('') + '<div></div>'.repeat(hueco) + Array.from({ length: n }, (_, i) => {
    const k = calMes + '-' + String(i + 1).padStart(2, '0'), x = su[k] || [];
    return `<button data-a="dia" data-f="${k}" class="${k === h ? 'hoy' : ''}" aria-pressed="${k === calDia}" aria-label="${diaLargo(k)}${x.length ? ': ' + x.map((y) => nom[y.tipo]).join(', ') : ''}">${i + 1}<br>${x.slice(0, 3).map((y) => `<i class="${y.tipo}"></i>`).join('')}</button>`;
  }).join('');
  const sel = calDia.startsWith(calMes) ? su[calDia] || [] : [];
  $('q-dia').innerHTML = !calDia.startsWith(calMes) ? '<p class="soft">Lleno: pagado. Vacío: por pagar. Rojo: atrasado. Toca un día para ver el detalle.</p>'
    : `<h3>${diaLargo(calDia)}</h3>` + (sel.map((x) => `<p>${x.tipo === 'p' ? 'Pagaste' : x.tipo === 't' ? 'Atrasado:' : 'Toca pagar'} ${esc(din(x.monto))} · ${esc(x.nombre || 'Sin nombre')}</p>`).join('') || '<p class="soft">Nada este día.</p>') +
      (calDia <= h && E.deudas.some((d) => d.saldo > 0) ? `<button class="bt mas" data-a="pago" data-f="${calDia}">Anotar un pago de este día</button>` : '');
  const ids = [...new Map(E.pagos.map((p) => [p.deuda, p.nombre || 'Sin nombre'])).entries()];
  if (!ids.some(([i]) => i === filtro)) filtro = '';
  $('q-filtro').innerHTML = '<option value="">Todas las deudas</option>' + ids.map(([i, nn]) => `<option value="${esc(i)}"${i === filtro ? ' selected' : ''}>${esc(nn)}</option>`).join('');
  $('q-lista').innerHTML = E.pagos.filter((p) => !filtro || p.deuda === filtro).sort((x, y) => y.fecha.localeCompare(x.fecha)).slice(0, 300).map((p) => {
    const q = t[p.id];
    return `<div class="pg"><b>${esc(p.nombre || 'Sin nombre')}</b><b class="num">${esc(din(p.monto))}</b><small>${diaLargo(p.fecha)}. ${p.cuenta ? 'Cuenta por pagar' : p.mes ? 'Cuota de ' + nomMes(p.mes) : 'Pago a la deuda'}${p.cuenta ? '' : q.interes == null ? ', anterior al saldo anotado' : `. ${esc(din(q.capital))} a la deuda, ${esc(din(q.interes))} de interés`}.</small><button class="x" data-a="borrapago" data-p="${p.id}" aria-label="Borrar pago de ${esc(din(p.monto))}">${X}</button></div>`;
  }).join('') || '<p class="vacio">Aquí verás cada pago que anotes.</p>';
}
/* Un archivo de calendario: el celular avisa aunque la app esté cerrada. */
function avisos() {
  const lim = (s) => String(s).replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' '), pl = (f) => f.replace(/-/g, ''), sello = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const al = (d, tr) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pagar ' + lim(nomD(d)), 'TRIGGER:' + tr, 'END:VALARM'];
  const evento = (d, f, monto, dd, n) => {
    const dia = !dd || dd === 31 ? 'BYMONTHDAY=-1' : dd > 28 ? 'BYMONTHDAY=' + Array.from({ length: dd - 27 }, (_, i) => 28 + i).join(',') + ';BYSETPOS=-1' : 'BYMONTHDAY=' + dd;
    return ['BEGIN:VEVENT', `UID:${d.id}@consejero`, 'DTSTAMP:' + sello, 'DTSTART;VALUE=DATE:' + pl(f), ...(n > 1 ? [`RRULE:FREQ=MONTHLY;COUNT=${n};${dia}`] : []), `SUMMARY:Pagar ${lim(nomD(d))}: ${lim(din(monto))}`, ...al(d, '-PT15H'), ...al(d, 'PT9H'), 'END:VEVENT'].join('\r\n');
  };
  const unico = (d, f, m) => evento(d, f, m, 0, 1);
  const ev = E.deudas.map((d) => {
    if (d.saldo > 0 && d.forma === 'fecha' && d.fecha >= hoyT()) return unico(d, d.fecha, d.saldo);
    const p = M.pendientes(d, E.pagos, hoyT()).find((x) => x.dias >= 0) || (d.saldo > 0 && d.cuota ? { fecha: M.vence(M.masMes(hoyT().slice(0, 7), 1), d.dia) } : null); if (!p) return '';
    return evento(d, p.fecha, d.cuota, d.dia, M.pagar([d], 0, 'minimos').meses || 120);
  }).concat(E.cuentas.filter((c) => c.monto && c.fecha >= hoyT()).map((c) => evento(c, c.fecha, c.monto, c.dia, c.repite === 'mes' ? 60 : 1))).filter(Boolean);
  const u = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Consejero//ES', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n'], { type: 'text/calendar' }));
  const l = document.createElement('a'); l.href = u; l.download = 'pagos.ics'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  avisa('Abre el archivo pagos.ics y acepta agregarlo. Te avisará el día antes y el mismo día.');
}

/* --- Fichas --- */
function abrePago(id, fecha) {
  const v = E.deudas.filter((d) => d.saldo > 0); if (!v.length) return E.deudas.length ? avisa('No te queda ninguna deuda por pagar.') : abreDeuda();
  const p = todosPend()[0];
  $('pg-deuda').innerHTML = v.map((d) => `<option value="${d.id}">${esc(nomD(d))}: debes ${esc(din(d.saldo))}</option>`).join('');
  $('pg-deuda').value = id || (p ? p.deuda : v[0].id);
  $('pg-fecha').max = hoyT(); $('pg-fecha').value = fecha || hoyT();
  document.querySelector('[name=pgtipo][value=cuota]').checked = true;
  $('pg-resta').checked = !fecha || fecha === hoyT(); sugiere(); $('dlg-pago').showModal(); $('pg-monto').select();
}
function sugiere() { const d = E.deudas.find((x) => x.id === $('pg-deuda').value), p = d && M.pendientes(d, E.pagos, hoyT())[0]; $('pg-monto').value = p ? Math.round(p.falta * 100) / 100 : ''; notaPago(); }
const tipoPago = () => document.querySelector('[name=pgtipo]:checked').value;
function notaPago() {
  const d = E.deudas.find((x) => x.id === $('pg-deuda').value), m = M.leerNumero($('pg-monto').value), f = $('pg-fecha').value, p = M.pendientes(d, E.pagos, hoyT())[0];
  $('pg-nota').textContent = !m ? 'Pon cuánto pagaste.' : f && f < d.desde ? `Esa fecha es anterior al saldo que anotaste el ${diaLargo(d.desde)}: lo guardo en el historial sin restarlo.`
    : tipoPago() === 'extra' ? 'Baja tu deuda, pero no cuenta como la cuota del mes.' : d.forma !== 'cuotas' ? m >= d.saldo ? 'Con esto la terminas.' : `Te quedarían ${din(d.saldo - m)}.` : p ? (m < p.falta - .5 ? `Cubre parte de ${nomMes(p.mes)}: te faltarían ${din(p.falta - m)}.` : `Cubre la cuota de ${nomMes(p.mes)}.`) : '';
}
let editando = '';
const marca = (n, v) => { document.querySelector(`[name=${n}][value=${v}]`).checked = true; }, cual = (n) => document.querySelector(`[name=${n}]:checked`).value;
function abreDeuda(id) {
  const d = E.deudas.find((x) => x.id === id); editando = d ? id : ''; $('f-deuda').reset();
  $('nd-tit').textContent = d ? 'Editar deuda' : 'Agregar una deuda';
  $('nd-tipo').innerHTML = GRUPOS.map(([g, t]) => `<optgroup label="${t}">${TIPOS.filter((x) => x[2] === g).map((x) => `<option value="${x[0]}">${x[1]}</option>`).join('')}</optgroup>`).join('');
  $('nd-clase').innerHTML = CLASES.map(([a, b]) => `<option value="${a}">${b}</option>`).join('');
  $('nd-tipo').value = d ? tipoDe(d)[0] : 'banco'; $('nd-atrc').hidden = !!d;
  if (d) {
    for (const [i, v] of [['nombre', d.nombre], ['saldo', d.saldo], ['cuota', d.cuota], ['dia', d.dia], ['fecha', d.fecha], ['tasa', +d.tasa.toFixed(2)], ['nota2', d.nota]]) $('nd-' + i).value = v || '';
    marca('ndforma', d.forma); marca('ndint', d.tasa ? 'tasa' : 'no'); $('nd-clase').value = d.clase;
  } else { marca('ndint', 'no'); porTipo(); }
  notaDeuda(); $('dlg-deuda').showModal(); if (!d) $('nd-tipo').focus();
}
function porTipo() { const t = TIPOS.find((x) => x[0] === $('nd-tipo').value); marca('ndforma', t[3]); $('nd-clase').value = t[4]; if (t[0] === 'prestamista') { marca('ndint', 'tasa'); $('nd-per').value = 'mes'; } }
function leeDeuda() {
  const f = cual('ndforma'), q = f !== 'cuotas' && cual('ndint') === 'n' ? 'no' : cual('ndint'), num = (i, t) => M.leerNumero($(i).value, t), saldo = num('nd-saldo'), veces = { mes: 1, quincena: 2, semana: 52 / 12, dia: 365 / 12 }[$('nd-cada').value];
  const cuota = f === 'cuotas' ? Math.round(num('nd-cuota') * veces * 100) / 100 : 0, n = Math.min(600, num('nd-n') / veces), t = num('nd-tasa', true);
  return { nombre: $('nd-nombre').value.trim(), tipo: $('nd-tipo').value, forma: f, clase: $('nd-clase').value, nota: $('nd-nota2').value.trim(), saldo, cuota, dia: Math.min(31, Math.round(num('nd-dia'))), fecha: f === 'fecha' ? $('nd-fecha').value : '',
    tasa: q === 'tasa' ? $('nd-per').value === 'mes' ? (Math.pow(1 + Math.min(100, t) / 100, 12) - 1) * 100 : t : q === 'n' ? M.tasaDe(saldo, cuota, Math.max(1, Math.round(n))) : 0, q, n, veces };
}
function notaDeuda() {
  const d = leeDeuda(), cu = d.forma === 'cuotas'; $('nd-cc').hidden = !cu; $('nd-cf').hidden = d.forma !== 'fecha'; $('nd-opn').hidden = !cu; $('nd-c1').hidden = d.q !== 'tasa'; $('nd-c2').hidden = d.q !== 'n';
  const p = d.saldo && d.cuota ? M.pagar([d], 0, 'minimos') : null, i = d.saldo * M.mensual(d.tasa), junta = d.veces !== 1 && d.cuota ? `Lo junto en ${din(d.cuota)} al mes para el plan. ` : '';
  $('nd-nota').textContent = junta + (!cu ? (d.tasa && d.saldo ? `Crece ${din(i)} al mes. ` : '') + (d.forma === 'libre' ? 'La pago con lo que sobre, después de lo que sí tiene fecha.' : d.fecha ? 'Voy apartando para llegar a esa fecha.' : 'Pon la fecha que acordaron.')
    : !p ? 'Pon la cuota y te digo cuándo terminas.' : d.q === 'n' && d.n && d.cuota * d.n < d.saldo * .999 ? 'Con esas cuotas no se cubre lo que debes. Revisa los números.'
      : M.noBaja(d) ? `Ojo: el interés es de ${din(i)} al mes y la cuota no lo cubre. Así nunca se acaba.` : p.meses === null ? 'Con esa cuota tardas más de 50 años.' : (d.q === 'n' && d.tasa ? `Eso equivale a ${d.tasa}\u00a0% de interés al año. ` : '') + `Terminas en ${fechaEn(p.meses)}, con ${din(p.interes)} de interés.`);
}

/* --- Navegación y pintado --- */
const VISTAS = { hoy: vHoy, debo: vDebo, tengo: vNumeros, plan: vPlan, pagos: vPagos, ruta: vRuta, metas: vMetas, futuro: vFuturo, consultas: vConsultas };
const actual = () => { const h = location.hash.slice(1); return VISTAS[h] ? h : 'hoy'; };
function pintar() { $('ejemplo').hidden = !E.ejemplo; vCta(); VISTAS[actual()](); }
function ver(sube) {
  const v = actual();
  document.querySelectorAll('[data-v]').forEach((d) => { d.hidden = d.dataset.v !== v; });
  const util = !['hoy', 'debo', 'tengo', 'plan'].includes(v); $('sub').hidden = !util;
  document.querySelectorAll('nav a').forEach((a) => a.hash === '#' + (util ? 'plan' : v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  pintar(); if (sube) scrollTo(0, 0);
}
function avisa(t, deshace) {
  const c = $('toast'); c.querySelector('p').textContent = t; c.querySelector('button').hidden = !deshace; c.hidden = false;
  clearTimeout(reloj); reloj = setTimeout(() => { c.hidden = true; }, 7000);
}
/* --- La cuenta: la nube vive en nube.js; aquí, lo que se ve --- */
let resuelve = null;
const AVISOS = { invalid_credentials: 'El correo o la clave no coinciden.', user_already_exists: 'Ese correo ya tiene cuenta. Elige «Ya tengo cuenta».', email_exists: 'Ese correo ya tiene cuenta. Elige «Ya tengo cuenta».',
  weak_password: 'Esa clave es muy fácil de adivinar. Prueba con otra más larga.', same_password: 'Esa ya es tu clave.', email_not_confirmed: 'Falta confirmar tu correo: abre el enlace que te llegó.', email_address_invalid: 'Ese correo no parece válido.', validation_failed: 'Revisa el correo y la clave.',
  email_address_not_authorized: 'La app todavía no puede enviar correos. Pídele ayuda a quien la administra.', over_email_send_rate_limit: 'La app todavía no puede enviar más correos por ahora. Prueba en una hora.', over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.', signup_disabled: 'Ahora no se pueden crear cuentas nuevas.',
  sin_red: 'No hay conexión con la nube. Revisa tu internet y prueba otra vez.', sin_guardar: 'Este navegador no deja guardar la sesión.', fuera: 'Tu sesión terminó. Vuelve a entrar.' };
async function prueba(b, nota, f) { b.disabled = true; try { await f(); } catch (e) { $(nota).textContent = AVISOS[e.codigo] || 'No se pudo. Prueba otra vez en un momento.'; } finally { b.disabled = false; } }
const vacio = (e) => !!e.ejemplo || !(e.fondo || e.deudas.length || e.cuentas.length || e.posibles.length || e.pagos.length || e.metas.length || e.movs.length || e.ingresos.concat(e.gastos).some((x) => x.monto));
function estadoCta() {
  const c = Nube.cuenta, s = Nube.estado; if (!c) return '';
  return s === 'fuera' ? 'Tu sesión terminó. Vuelve a entrar para seguir sincronizando.' : s === 'subiendo' ? 'Sincronizando…' : s === 'sinred' ? 'Sin conexión. Tus cambios están en este equipo y se subirán solos.' : s === 'falla' ? 'La nube no responde. Tus cambios están en este equipo y lo intento de nuevo en un momento.' : s === 'espera' ? 'Falta elegir con qué datos te quedas.' : Nube.pendiente() ? 'Subiendo tus últimos cambios…' : 'Todo está guardado en tu cuenta.';
}
function vCta() {
  const c = Nube.cuenta, dentro = c && !c.caduca, mal = c && ['fuera', 'sinred', 'falla', 'espera'].includes(Nube.estado);
  $('b-cta').hidden = $('t-cta').hidden = !Nube.hay;
  $('b-cta').setAttribute('aria-label', c ? 'Tu cuenta. ' + estadoCta() : 'Entrar o crear cuenta'); $('cta-punto').className = !c ? '' : mal ? 'mal' : 'bien';
  $('t-ctat').textContent = c ? `${c.correo}. ${estadoCta()}` : 'Con una cuenta, lo que anotas en el celular aparece en tus otros equipos y no se pierde si cambias de teléfono.';
  $('t-ctab').textContent = !c ? 'Entrar o crear cuenta' : dentro ? 'Ver mi cuenta' : 'Volver a entrar';
  $('t-copia').textContent = c ? 'Tus datos están en este equipo y en tu cuenta. Si quieres una copia aparte, copia el texto y guárdalo en una nota.' : 'Todo se guarda solo en este navegador y no se envía a ningún sitio. Si borras los datos del navegador, se pierde: copia el texto y guárdalo en una nota.';
  if ($('dlg-cta').open) { $('ct-fuera').hidden = !!dentro; $('ct-dentro').hidden = !dentro; if (dentro) { $('ct-quien').textContent = c.correo; if (!$('ct-salir').dataset.si && !$('ct-borra').dataset.si) $('ct-est').textContent = estadoCta(); } }
}
function modoCta() {
  const n = cual('ctmodo') === 'crear'; $('ct-tit').textContent = n ? 'Crea tu cuenta' : 'Entra a tu cuenta'; $('ct-ok').textContent = n ? 'Crear mi cuenta' : 'Entrar'; $('ct-olv').hidden = n;
  $('ct-clave').autocomplete = n ? 'new-password' : 'current-password'; $('ct-nota').textContent = n ? 'La clave, de 8 letras o más. Anótala en un lugar seguro.' : '';
  $('ct-para').textContent = n ? 'Tus datos se guardarán en la nube de esta app. Los demás usuarios no los ven; quien administra la app sí podría verlos.' : 'Verás aquí lo mismo que en tus otros equipos.';
}
function abreCta() {
  for (const [i, t] of [['ct-salir', 'Cerrar sesión'], ['ct-borra', 'Borrar mi cuenta']]) { delete $(i).dataset.si; $(i).textContent = t; }
  $('f-cta').reset(); $('f-clave').reset(); $('ct-clave').type = 'password'; $('ct-nota2').textContent = ''; if (Nube.cuenta) $('ct-correo').value = Nube.cuenta.correo || ''; modoCta(); $('dlg-cta').showModal(); vCta();
}
function cambiar(nuevo, texto) { previo = JSON.stringify(E); E = limpiar(nuevo); extra = 0; guardar(); listas(); ver(); if (texto) avisa(texto, true); }
function cargar(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { return avisa('Ese texto no es un respaldo. Tiene que estar completo.'); }
  const movs = Array.isArray(o) ? o : o && o.transactions;
  if (Array.isArray(movs)) {
    const d = M.desdeCuentas(movs, hoy());
    if (!d.meses.length) return avisa('El respaldo no tiene movimientos que pueda usar.');
    const base = E.ejemplo ? { moneda: E.moneda, compra: E.compra, crecer: E.crecer } : E;
    cambiar({ ...base, ejemplo: false, ingresos: d.ingresos, gastos: d.gastos }, `Listo: media de ${d.meses.length} ${d.meses.length === 1 ? 'mes' : 'meses'}. Quita de los gastos lo que anotes en Debo.`);
  } else if (o && Array.isArray(o.ingresos) && Array.isArray(o.gastos)) cambiar(o, 'Copia cargada.');
  else avisa('No reconozco ese respaldo.');
}

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const { a, l, i } = b.dataset;
  if (b.closest('#dlg-mas')) $('dlg-mas').close();
  if (a === 'mas') { const x = { id: uid(), nombre: '', monto: 0, dia: 0, clase: 'mora', repite: 'no', tipo: l === 'posibles' ? 'probable' : 'necesario', saldo: 0, tasa: 0, cuota: 0, total: 0, guardado: 0, fecha: '' }; E[l].push(x); guardar(); listas(); pintar(); $(`${l}-${x.id}-nombre`).focus(); }
  if (a === 'quitar') { const n = E[l][i].nombre; cambiar({ ...E, [l]: E[l].filter((_, j) => j !== +i) }, n ? `Quitaste «${n}».` : 'Fila quitada.'); }
  if (a === 'propio') { cambiar(VACIO(), 'Listo, agrega tu primera deuda.'); tocada = ''; location.hash = 'hoy'; abreDeuda(); }
  if (a === 'nueva') abreDeuda();
  if (a === 'pago') abrePago(b.dataset.d, b.dataset.f);
  if (a === 'pague') { const d = E.deudas.find((x) => x.id === b.dataset.d), p = M.pendientes(d, E.pagos, hoyT())[0]; if (p) anotar(d.id, Math.round(p.falta * 100) / 100, hoyT(), 'cuota'); }
  if (a === 'editar') abreDeuda(b.dataset.d);
  if (a === 'anotar') $('dlg-mas').showModal();
  if (a === 'nuevacuenta') abreCuenta();
  if (a === 'editacuenta') abreCuenta(b.dataset.d);
  if (a === 'mov') abreMov(b.dataset.t);
  if (a === 'rapida') { const q = RAPIDAS.find((x) => x[0] === b.dataset.n); $('cu-nombre').value = q[0]; $('cu-clase').value = q[1]; $('cu-monto').focus(); }
  if (a === 'pagacuenta') pagaCuenta(b.dataset.d);
  if (a === 'hecho') { if (b.dataset.c === 'cuenta') pagaCuenta(b.dataset.d); else anotar(b.dataset.d, Math.round(b.dataset.m * 100) / 100, hoyT(), b.dataset.t === 'extra' ? 'extra' : 'cuota'); }
  if (a === 'llego') { const h = hoyT(); cambiar({ ...E, fondo: E.fondo + +b.dataset.m, fondoAl: h, posibles: E.posibles.filter((x) => !(x.tipo === 'seguro' && x.fecha && x.fecha <= h)) }, 'Dinero actualizado.'); }
  if (a === 'negociar') { const D = b.dataset, d = E.deudas.find((x) => x.id === D.d); $('mj-txt').value = mensaje(D.d, +D.m, +D.t, D.f); $('mj-tip').textContent = consejoTrato(d) + ' Cambia lo que está entre corchetes.'; $('dlg-msj').showModal(); }
  if (a === 'copiamsj') { try { await navigator.clipboard.writeText($('mj-txt').value); $('dlg-msj').close(); avisa('Mensaje copiado.'); } catch (e) { $('mj-txt').select(); } }
  if (a === 'borrapago') { const p = E.pagos.find((x) => x.id === b.dataset.p); cambiar({ ...E, pagos: E.pagos.filter((x) => x !== p) }, p.cerrado ? 'Pago borrado del historial. Tu saldo no cambia.' : 'Pago borrado. Tu saldo vuelve a subir.'); }
  if (a === 'mes') { calMes = M.masMes(calMes, +b.dataset.n); vPagos(); }
  if (a === 'dia') { calDia = calDia === b.dataset.f ? '' : b.dataset.f; vPagos(); }
  if (a === 'avisos') avisos();
  if (a === 'cerrar') b.closest('dialog').close();
  if (a === 'cuenta') abreCta();
  if (a === 'sinc') { await Nube.sincroniza(); vCta(); }
  if (a === 'elige') { const f = resuelve; resuelve = null; $('dlg-elige').close(); f && f(b.dataset.q); }
  if (a === 'olvide') { const c = $('ct-correo').value.trim(); if (!c) { $('ct-nota').textContent = 'Escribe tu correo arriba y vuelve a tocar.'; $('ct-correo').focus(); } else await prueba(b, 'ct-nota', async () => { await Nube.olvide(c); $('ct-nota').textContent = 'Si ese correo tiene cuenta, te llegará un enlace para poner una clave nueva.'; }); }
  if (a === 'salir') { await Nube.sincroniza(); if (Nube.pendiente() && !b.dataset.si) { b.dataset.si = 1; b.textContent = 'Salir y perder lo no subido'; $('ct-est').textContent = 'Hay cambios que aún no llegan a tu cuenta. Si sales ahora, se pierden.'; } else await prueba(b, 'ct-est', async () => { await Nube.salir(); $('dlg-cta').close(); location.hash = 'hoy'; avisa('Sesión cerrada. Tus datos siguen en tu cuenta.'); }); }
  if (a === 'borracta') { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Sí, borrar todo para siempre'; $('ct-est').textContent = 'Se borran tu cuenta y todos tus datos, aquí y en la nube. No se puede deshacer.'; $('ct-est').scrollIntoView({ block: 'nearest' }); } else await prueba(b, 'ct-est', async () => { await Nube.borrarCuenta(); $('dlg-cta').close(); location.hash = 'hoy'; avisa('Tu cuenta y tus datos se borraron.'); }); }
  if (a === 'borrar') cambiar(VACIO(), 'Todo vacío.');
  if (a === 'foto') { const r = M.resumen(E), f = hoy(), mes = f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0');
    const x = { mes, neto: Math.round(M.viaje(E, 0).serie[0].neto), nota: M.salud(E).total };
    if (!r.ingreso) return avisa('Antes anota tus ingresos y gastos.');
    cambiar({ ...E, historial: E.historial.filter((h) => h.mes !== mes).concat(x) }, 'Mes guardado.'); }
  if (a === 'olvidar') cambiar({ ...E, historial: E.historial.filter((h) => h.mes !== b.dataset.mes) }, 'Mes quitado del historial.');
  if (a === 'cargar') cargar($('pegado').value);
  if (a === 'deshacer' && previo) { E = limpiar(JSON.parse(previo)); previo = null; guardar(); listas(); ver(); $('toast').hidden = true; }
  if (a === 'copiar') { const t = JSON.stringify({ app: 'consejero', version: 1, ...E }); try { await navigator.clipboard.writeText(t); avisa('Copiado. Pégalo en una nota y guárdala.'); } catch (e) { $('pegado').value = t; $('pegado').focus(); $('pegado').select(); avisa('No pude copiar. Te dejé el texto en el recuadro para copiarlo a mano.'); } }
});
document.addEventListener('input', (ev) => {
  const t = ev.target, { l, i, k } = t.dataset, v = t.value;
  if (t.closest('dialog')) { if (t.name === 'ctmodo') modoCta(); else if (t.id === 'ct-ver') $('ct-clave').type = t.checked ? 'text' : 'password'; else if (t.id === 'pg-deuda') sugiere(); else if (t.closest('#dlg-mov')) notaMov(); else if (t.closest('#dlg-pago')) notaPago(); else if (t.closest('#dlg-deuda')) { if (t.id === 'nd-tipo') porTipo(); notaDeuda(); } return; }
  if (t.id === 's-mas') { mas = M.leerNumero(v); return vPlan(); }
  if (t.name === 'grupo-d') { grupoD = v; vDebo(); document.querySelector('[name=grupo-d]:checked').focus(); return; }
  if (t.name === 'modo-s') { elegida = v; vPlan(); document.querySelector('[name=modo-s]:checked').focus(); return; }
  if (t.id === 'q-filtro') { filtro = v; return vPagos(); }
  if (l) {
    mio(); const x = E[l][i];
    x[k] = ['nombre', 'tipo', 'fecha', 'clase', 'repite'].includes(k) ? v : k === 'dia' ? Math.min(31, Math.round(M.leerNumero(v))) : M.leerNumero(v);
  }
  else if (t.id === 's-piso') { mio(); E.piso = M.leerNumero(v); }
  else if (t.id === 's-prob') E.probable = t.checked;
  else if (t.id === 'extra') { extra = +v; hero(); mapa(); return; }
  else if (t.id === 'fondo' || t.id === 's-fondo') { mio(); E.fondo = M.leerNumero(v); E.fondoAl = hoyT(); }
  else if (t.id === 'moneda') E.moneda = v;
  else if (t.id === 'v-mes') { viajeMes = +v; vViaje(); return; }
  else if (t.name === 'anos') { viajeAnos = +v; viajeMes = viajeAnos * 12; vViaje(); return; }
  else if (t.dataset.g) { const g = E.golpes[t.dataset.g]; if (t.type === 'checkbox') g.on = t.checked; else { g.v = Math.min(GOLPES.find((x) => x[0] === t.dataset.g)[3], M.leerNumero(v, t.dataset.g !== 'gasto')); g.on = g.v > 0; $('z-' + t.dataset.g).checked = g.on; } }
  else if (t.id === 'variable') E.variable = t.checked;
  else if (t.name === 'modo') E.compra.modo = v;
  else if (/^[cg]-/.test(t.id)) {
    const [q, c] = t.id.split('-'), n = M.leerNumero(v, c === 'tasa');
    (q === 'c' ? E.compra : E.crecer)[c] = c === 'anos' ? Math.min(60, Math.round(n)) : c === 'n' ? Math.min(600, Math.round(n)) : q === 'g' && c === 'tasa' ? Math.min(100, n) : n;
  } else return;
  guardar(); pintar();
});
$('archivo').addEventListener('change', async (ev) => { const f = ev.target.files[0]; if (f) cargar(await f.text()); ev.target.value = ''; });
$('f-pago').addEventListener('submit', (ev) => {
  ev.preventDefault(); const m = M.leerNumero($('pg-monto').value), f = $('pg-fecha').value;
  if (!m || !f || f > hoyT()) { $('pg-nota').textContent = !m ? 'Pon cuánto pagaste.' : 'La fecha no puede ser futura.'; return; }
  const id = $('pg-deuda').value, tipo = tipoPago(); $('dlg-pago').close(); anotar(id, m, f, tipo, $('pg-resta').checked);
});
$('f-cta').addEventListener('submit', (ev) => {
  ev.preventDefault(); const n = cual('ctmodo') === 'crear', c = $('ct-correo').value.trim(), k = $('ct-clave').value;
  if (n && k.length < 8) { $('ct-nota').textContent = 'La clave necesita 8 letras o más.'; return; }
  $('ct-nota').textContent = 'Un momento…';
  prueba($('ct-ok'), 'ct-nota', async () => {
    const ok = n ? await Nube.crear(c, k) : (await Nube.entrar(c, k), true); $('ct-clave').value = '';
    if (!ok) { document.querySelector('[name=ctmodo][value=entrar]').checked = true; modoCta(); $('ct-nota').textContent = 'Te enviamos un correo. Abre el enlace para activar tu cuenta y luego entra aquí.'; return; }
    $('dlg-cta').close(); ver(); avisa(Nube.estado === 'listo' ? 'Listo, tu cuenta ya se sincroniza.' : estadoCta());
  });
});
$('f-clave').addEventListener('submit', (ev) => {
  ev.preventDefault(); prueba(ev.submitter || ev.target.querySelector('button'), 'ct-nota2', async () => { await Nube.cambiaClave($('ct-nueva').value); $('f-clave').reset(); $('ct-nota2').textContent = 'Clave cambiada.'; });
});
$('dlg-elige').addEventListener('close', () => { if (resuelve) { const f = resuelve; resuelve = null; f(''); } });
/* Otra pestaña de este equipo cambió algo: se lee lo último guardado. */
addEventListener('storage', (ev) => { if (ev.key === CLAVE && ev.newValue) try { const g = JSON.parse(ev.newValue); if (!Nube.vale(g.cta)) return; E = limpiar(g); Nube.toma(g.cta); previo = null; $('toast').hidden = true; listas(); ver(); } catch (e) { /* se queda lo de aquí */ } });
$('f-mov').addEventListener('submit', (ev) => {
  ev.preventDefault(); const m = M.leerNumero($('mv-monto').value); if (!m) { $('mv-nota').textContent = 'Pon cuánto fue.'; return; }
  const g = movT === 'gasto', x = { id: uid(), fecha: hoyT(), monto: m, tipo: movT, nombre: $('mv-nombre').value.trim() }; $('dlg-mov').close();
  cambiar({ ...E, fondo: Math.max(0, E.fondo + (g ? -m : m)), fondoAl: g ? E.fondoAl : hoyT(), movs: E.movs.concat(x).slice(-200) }, '');
  avisa(g ? `Anotado. Hoy te quedan ${din(limite().hay)} para gastar.` : `Anotado. Tienes ${din(E.fondo)} y tu plan ya cuenta con eso.`, true);
});
$('f-cuenta').addEventListener('submit', (ev) => {
  ev.preventDefault(); const f = $('cu-fecha').value, x = { nombre: $('cu-nombre').value.trim(), monto: M.leerNumero($('cu-monto').value), fecha: f, dia: +f.slice(8), clase: $('cu-clase').value, repite: cual('curep') };
  if (!x.nombre || !x.monto || !f) { $('cu-nota').textContent = 'Falta el nombre, el monto o la fecha.'; return; }
  $('dlg-cuenta').close(); const e = E.ejemplo && !editaC ? VACIO() : E, C = e.cuentas || [];
  cambiar({ ...e, cuentas: editaC ? C.map((c) => c.id === editaC ? { ...c, ...x } : c) : C.concat({ id: uid(), ...x }) }, editaC ? 'Cambios guardados.' : `Agregaste «${x.nombre}».`);
});
$('f-deuda').addEventListener('submit', (ev) => {
  ev.preventDefault(); const { q, n, veces, ...d } = leeDeuda();
  if (!d.nombre || !d.saldo || (d.forma === 'cuotas' && !d.cuota) || (d.forma === 'fecha' && !d.fecha)) { $('nd-nota').textContent = `Falta ${!d.nombre ? 'el nombre' : !d.saldo ? 'cuánto debes' : d.forma === 'fecha' ? 'la fecha acordada' : 'la cuota'}.`; return; }
  if (q === 'n' && (!n || d.cuota * n < d.saldo * .999)) { $('nd-nota').textContent = 'Revisa cuántas cuotas faltan: no cubren lo que debes.'; return; }
  $('dlg-deuda').close();
  if (editando) {
    const copia = JSON.stringify(E); mio(); const x = E.deudas.find((y) => y.id === editando), { saldo, ...resto } = d;
    if (Math.abs(saldo - x.saldo) > .005 || Math.abs(resto.tasa - x.tasa) > .01) fijar(x, saldo);
    Object.assign(x, resto); E.pagos.forEach((p) => { if (p.deuda === x.id) p.nombre = d.nombre; });
    cambiar(E, 'Cambios guardados.'); previo = copia; return;
  }
  const h = hoyT(), atr = Math.min(120, Math.round(M.leerNumero($('nd-atr').value))), ult = M.vence(h.slice(0, 7), d.dia) < h ? h.slice(0, 7) : M.masMes(h.slice(0, 7), -1);
  const alta = atr && d.forma === 'cuotas' ? M.masMes(ult, 1 - atr) + '-01' : h;
  const antes = E.ejemplo ? VACIO() : E;
  cambiar({ ...antes, deudas: (antes.deudas || []).concat({ ...d, id: uid(), base: d.saldo, desde: h, alta }) }, `Agregaste «${d.nombre}».`);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) pintar(); });
addEventListener('hashchange', () => ver(true));
new ResizeObserver(() => { if (actual() === 'ruta') mapa(); }).observe(document.querySelector('[data-v=ruta] .hero .w'));

listas(); ver(); Nube.inicia({
  lee: () => E, limpia: limpiar, vacio: () => vacio(E), estado: vCta,
  ocupado: () => !!document.querySelector('dialog[open]:not(#dlg-cta)') || document.activeElement.matches('main select, main textarea, main input:not([type=radio],[type=checkbox],[type=range],[type=file])'),
  pon: (o) => { previo = null; $('toast').hidden = true; E = o; extra = 0; guardar(); listas(); ver(); },
  nuevo: () => { previo = null; E = limpiar(EJEMPLO()); extra = 0; guardar(); listas(); ver(); },
  elige: (m, o) => new Promise((f) => { resuelve = f; const c = (e) => `${e.deudas.length} ${e.deudas.length === 1 ? 'deuda' : 'deudas'} y ${e.cuentas.length} ${e.cuentas.length === 1 ? 'cuenta por pagar' : 'cuentas por pagar'}`; $('el-txt').textContent = `En este equipo tienes ${c(m)}. En tu cuenta hay ${c(o)}. ¿Con qué te quedas?`; $('dlg-elige').showModal(); }) });
guardar();
if (Nube.hay) Nube.delCorreo().then((t) => { if (t === 'recovery') { abreCta(); $('ct-nota2').textContent = 'Escribe tu clave nueva y guárdala.'; $('ct-nueva').focus(); } else if (t === 'signup') avisa('Correo confirmado. Tu cuenta ya se sincroniza.'); else if (t === 'vencido') avisa('Ese enlace ya no sirve. Pide otro.'); }).catch(() => avisa('No pude abrir ese enlace. Prueba otra vez.'));
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* sin sw.js: normal */ } }
}
