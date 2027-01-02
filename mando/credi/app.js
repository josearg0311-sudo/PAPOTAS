{
const $ = (i) => document.getElementById(i), M = window.Motor, CLAVE = 'consejero_v1';
/* El mismo plan lo usan varias partes de cada pantalla: con los mismos datos se
   calcula una sola vez. Si cambia cualquier dato, cambia la clave y se rehace. */
const recuerda = (f, tope = 60) => { const g = new Map(); return (...a) => { const k = JSON.stringify(a); let r = g.get(k); if (!r) { if (g.size >= tope) g.delete(g.keys().next().value); g.set(k, r = f(...a)); } return r; }; };
M.estrategia = recuerda(M.estrategia); M.asesorar = recuerda(M.asesorar);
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
/* El nombre del mes sale de aquí: pedirlo al navegador en cada fecha era lo más lento. */
const MES_L = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), MES_C = 'ene feb mar abr may jun jul ago sept oct nov dic'.split(' ');
const local = (t) => { const [a, m, d] = t.split('-'); return new Date(a, m - 1, d || 1); };
const diaLargo = (t) => { const f = local(t); return f.getDate() + ' de ' + MES_L[f.getMonth()] + (f.getFullYear() !== hoy().getFullYear() && Math.abs(f - hoy()) > 15e9 ? ' de ' + f.getFullYear() : ''); };
const nomD = (d) => d.nombre || 'Sin nombre';
/* El saldo de cada deuda nunca se escribe a mano: sale de su libro. */
/* Lo que debes hoy: el libro más el interés corrido desde el último movimiento. */
function sync(e) { const h = hoyT(); [...e.deudas, ...e.cobros].forEach((d) => { const l = M.libro(d, d.conf ? e.recibos : e.pagos); d.saldo = Math.round(l.saldo * Math.pow(1 + d.tasa / 100, Math.max(0, M.dias(l.al, h)) / 365) * 100) / 100; }); return e; }
/* «cuota» es siempre lo que sale al mes; «pago», lo que das cada vez. */
function ritmo(x, h) {
  const cada = M.porMes(x.cada) && x.cada ? x.cada : 'mes'; if (cada === 'mes') return { cada, pago: 0, ancla: '', cuota: x.cuota };
  const pago = x.pago || Math.round(x.cuota / M.porMes(cada) * 100) / 100; return { cada, pago, ancla: x.ancla || h, cuota: Math.round(pago * M.porMes(cada) * 100) / 100 };
}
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
    cobros: [{ id: 'ejbeto', nombre: 'Mi primo Beto', base: 200, forma: 'fecha', fecha: mas(12), conf: 'probable' }],
    posibles: [{ nombre: 'Vender la bicicleta', monto: 350, fecha: mas(10), tipo: 'probable' }],
    pagos: [-5, -4, -3, -2, -1, 0].flatMap((m) => [['ejtarjeta', 'Tarjeta de crédito', 270, 28], ['ejbanco', 'Préstamo del banco', 230, 5]].map(([deuda, nombre, monto, dia]) => ({ id: uid(), deuda, nombre, monto, cuota: monto, mes: en(m).slice(0, 7), fecha: M.vence(en(m).slice(0, 7), dia) })))
      .concat({ id: uid(), deuda: 'ejtarjeta', nombre: 'Tarjeta de crédito', monto: 150, cuota: 270, mes: '', fecha: en(-2).slice(0, 8) + '15' }).filter((p) => p.fecha < hoyT()),
    metas: [{ nombre: 'Laptop nueva', total: 2500, guardado: 300, fecha: en(18) }, { nombre: 'Viaje a Cusco', total: 1800, guardado: 0, fecha: en(26) }],
    compra: { modo: 'cuotas', precio: 1500, n: 12, tasa: 45 }, crecer: { ini: 0, mes: 300, tasa: 6, anos: 10 },
    historial: [[-5, -8600, 48], [-4, -8150, 52], [-3, -8240, 51], [-2, -7300, 60], [-1, -6700, 65]].map(([m, neto, nota]) => ({ mes: en(m).slice(0, 7), neto, nota })) };
};
const VACIO = () => ({ moneda: E.moneda, avisos: E.avisos, ingresos: [{ nombre: 'Sueldo' }], gastos: ['Comida', 'Transporte'].map((nombre) => ({ nombre })).concat({ nombre: 'Salidas', tipo: 'gusto' }),
  compra: { modo: 'contado', n: 12 }, crecer: { mes: 100, tasa: 5, anos: 10 } });

const NOMBRE_M = { 'S/': 'soles', $: 'pesos o dólares', US$: 'dólares', RD$: 'pesos dominicanos', MX$: 'pesos mexicanos', COP$: 'pesos colombianos', '€': 'euros', Q: 'quetzales', L: 'lempiras', C$: 'córdobas', Bs: 'bolivianos o bolívares', '₡': 'colones', '₲': 'guaraníes' };
const HORAS = [[7, '7 de la mañana'], [9, '9 de la mañana'], [12, 'Mediodía'], [18, '6 de la tarde'], [20, '8 de la noche']];
const GOLPES = [['paro', 'Me quedo sin ingresos', 3, 60, 'meses'], ['gasto', 'Un gasto imprevisto', 3000, 1e9, ''], ['sube', 'Todo sube de precio', 10, 300, '%'], ['sueldo', 'Me aumentan el ingreso', 15, 300, '%']];
/* Todo lo que entra de fuera pasa por aquí: nada sin tipo llega a la pantalla. */
function limpiar(o) {
  o = o && typeof o === 'object' ? o : {};
  const n = (v, t) => M.leerNumero(v, t), s = (v) => String(v == null ? '' : v).slice(0, 60);
  const l = (k, f) => (Array.isArray(o[k]) ? o[k] : []).slice(k === 'recibos' ? -2000 : 0, k === 'recibos' ? undefined : 200).filter((x) => x && typeof x === 'object').map((x) => ({ id: ident(x.id), nombre: s(x.nombre), ...f(x) }));
  const usados = new Set(), ident = (v) => { const i = /^[a-z0-9]{3,16}$/.test(v) && !usados.has(v) ? v : uid(); usados.add(i); return i; };
  const fecha = (v, d) => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) ? v : d, dia = (v) => Math.min(31, Math.round(n(v))), clase = (v, d) => CLASES.some((c) => c[0] === v) ? v : d, cifra = (v) => v == null || !isFinite(v) ? null : Math.max(0, +v), h0 = hoyT();
  const c = o.compra || {}, g = o.crecer || {}, a = o.avisos || {};
  const trato = (x) => ({ forma: ['fecha', 'libre'].includes(x.forma) ? x.forma : 'cuotas', fecha: fecha(x.fecha, ''), nota: String(x.nota || '').slice(0, 160), base: n(x.base == null ? x.saldo : x.base), desde: fecha(x.desde, h0), alta: fecha(x.alta, h0), previas: Math.min(2000, Math.round(n(x.previas))), previo: n(x.previo), dia: Math.min(31, Math.round(n(x.dia))), tasa: n(x.tasa, true), ...ritmo({ cada: x.cada, cuota: n(x.cuota), pago: n(x.pago), ancla: fecha(x.ancla, '') }, h0) });
  return sync({ ejemplo: o.ejemplo === true, moneda: MONEDAS.includes(o.moneda) ? o.moneda : 'S/', variable: o.variable === true, fondo: n(o.fondo),
    piso: n(o.piso), probable: o.probable === true, fondoAl: fecha(o.fondoAl, h0) > h0 ? h0 : fecha(o.fondoAl, h0),
    ingresos: l('ingresos', (x) => ({ monto: n(x.monto), dia: dia(x.dia) })),
    cuentas: l('cuentas', (x) => { const f = fecha(x.fecha, ''); return { monto: n(x.monto), fecha: f, dia: dia(x.dia) || +f.slice(8), clase: clase(x.clase, 'mora'), repite: x.repite === 'mes' ? 'mes' : 'no', ...(n(x.lleno) > n(x.monto) ? { lleno: n(x.lleno) } : {}) }; }),
    posibles: l('posibles', (x) => ({ monto: n(x.monto), fecha: fecha(x.fecha, ''), tipo: ['seguro', 'prestado'].includes(x.tipo) ? x.tipo : 'probable' })),
    gastos: l('gastos', (x) => ({ monto: n(x.monto), tipo: x.tipo === 'gusto' ? 'gusto' : 'necesario' })),
    orden: o.orden === 'bola' ? 'bola' : 'cara',
    deudas: l('deudas', (x) => ({ tipo: tipoDe(x)[0], clase: clase(x.clase, 'mora'), propuso: fecha(x.propuso, ''), ...trato(x) })),
    cobros: l('cobros', (x) => ({ conf: x.conf === 'seguro' ? 'seguro' : 'probable', ...trato(x) })),
    avisos: { on: a.on === true, hora: HORAS.some(([k]) => k === +a.hora) ? +a.hora : 9, monto: a.monto !== false },
    pagos: (Array.isArray(o.pagos) ? o.pagos : []).filter((p) => p && typeof p === 'object' && n(p.monto) > 0 && fecha(p.fecha, '')).slice(-5000)
      .map((p) => ({ id: ident(p.id), deuda: /^[a-z0-9]{3,16}$/.test(p.deuda) ? p.deuda : '', nombre: s(p.nombre), fecha: p.fecha, monto: n(p.monto), cuota: n(p.cuota), mes: /^\d{4}-(0[1-9]|1[0-2])(-\d\d)?$/.test(p.mes) ? p.mes : '', cerrado: p.cerrado === true, solo: p.solo === true, resta: n(p.resta), cuenta: p.cuenta === true, interes: cifra(p.interes), capital: cifra(p.capital) })),
    recibos: l('recibos', (x) => ({ deuda: /^[a-z0-9]{3,16}$/.test(x.deuda) ? x.deuda : '', fecha: fecha(x.fecha, h0), monto: n(x.monto), cuota: n(x.cuota), mes: /^\d{4}-(0[1-9]|1[0-2])(-\d\d)?$/.test(x.mes) ? x.mes : '', cerrado: x.cerrado === true, solo: x.solo === true, suma: n(x.suma) })).filter((x) => x.monto > 0),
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
function mio() { if (E.ejemplo) { E.ejemplo = false; E.historial = []; E.pagos = []; E.recibos = []; const h = hoyT(); [...E.deudas, ...E.cobros].forEach((d) => { d.base = d.saldo; d.desde = d.alta = h; }); } }
function guardar() { if (Nube.ajena()) return; try { localStorage.setItem(CLAVE, JSON.stringify({ ...E, cta: Nube.duenio })); puedeGuardar = true; } catch (e) { puedeGuardar = false; } $('singuardar').hidden = puedeGuardar; Nube.cambio(); }

/* --- Textos --- */
/* Con céntimos, solo donde importan. */
/* --- Monedas: todo se guarda en la tuya; las otras son para escribir y para mirar --- */
const COD = { 'S/': 'pen', US$: 'usd', '€': 'eur', RD$: 'dop', MX$: 'mxn', COP$: 'cop', Q: 'gtq', L: 'hnl', C$: 'nio', Bs: 'bob', '₡': 'crc', '₲': 'pyg' };
/* Cuánto de cada una da un sol. Este sirve sin internet; con internet se trae el del día. */
let cambio = { fecha: '2026-12-24', r: { pen: 1, usd: .28694214, eur: .26848667, dop: 17.42381415, mxn: 5.71491431, cop: 983.39295746, gtq: 2.19631514, hnl: 7.71128188, nio: 10.55831764, bob: 3.35431535, crc: 127.12387912, pyg: 1774.76309181 } }, miCambio = {}, enM = '';
const guardaM = (k, v) => { try { localStorage.setItem('consejero_' + k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { /* sin guardar */ } };
const cambioVale = (c) => !!c && /^\d{4}-\d\d-\d\d$/.test(c.fecha) && !!c.r && Object.values(COD).every((k) => c.r[k] > 0 && isFinite(c.r[k]));
try { const c = JSON.parse(localStorage.getItem('consejero_cambio')); if (cambioVale(c) && c.fecha >= cambio.fecha) cambio = c; miCambio = JSON.parse(localStorage.getItem('consejero_micambio')) || {}; enM = localStorage.getItem('consejero_ver') || ''; } catch (e) { /* se usa el de la app */ }
/* Cuánto de tu moneda cuesta una unidad de «m». Sin dato, 0: no se ofrece. */
const vale = (m) => !m || m === E.moneda ? 1 : miCambio.base === E.moneda && miCambio[m] > 0 ? miCambio[m] : COD[m] && COD[E.moneda] ? cambio.r[COD[E.moneda]] / cambio.r[COD[m]] : 0;
const verM = () => vale(enM) ? enM || E.moneda : E.moneda;
const opsM = () => COD[E.moneda] ? [...new Set([E.moneda, 'S/', 'US$', '€'])] : [E.moneda];
const enBase = (f) => { const v = enM; enM = ''; try { return f(); } finally { enM = v; } };
const NUM0 = new Intl.NumberFormat('en-US'), NUM2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cifra = (v, m, d) => (v < 0 && Math.abs(v) >= (d ? .005 : .5) ? '−' : '') + m + '\u00a0' + (d ? NUM2 : NUM0).format(Math.abs(d ? v : Math.round(v)));
const entero = (v) => Math.abs(v - Math.round(v)) < .005;
/* Con céntimos, solo donde importan: en otra moneda, los montos chicos. */
const din2 = (n) => { const v = n / vale(verM()); return cifra(v, verM(), !entero(v)); };
const din = (n) => { const m = verM(), v = n / vale(m); return cifra(v, m, m !== E.moneda && Math.abs(v) < 100 && !entero(v)); };
const pct = (x) => Math.round(x * 100) + '\u00a0%';
const fechaEn = (m) => { const f = hoy(), d = new Date(f.getFullYear(), f.getMonth() + m, 1); return MES_L[d.getMonth()] + ' de ' + d.getFullYear(); };
const corta = (m) => { const f = hoy(), d = new Date(f.getFullYear(), f.getMonth() + m, 1); return MES_C[d.getMonth()] + ' ' + d.getFullYear(); };
const dura = (m) => { if (m < 12) return m + (m === 1 ? ' mes' : ' meses'); const a = Math.floor(m / 12), r = m % 12; return a + (a === 1 ? ' año' : ' años') + (r ? ' y ' + r + (r === 1 ? ' mes' : ' meses') : ''); };
const meses1 = (x) => { const v = x >= 100 ? '100+' : (Math.floor(x * 10) / 10).toLocaleString('en-US'); return v + (v === '1' ? ' mes' : ' meses'); };
const tope = (el, max, v) => { el.max = max; el.step = max > 20000 ? 500 : max > 4000 ? 50 : 10; el.value = v; el.style.setProperty('--p', (max ? el.value / max * 100 : 0) + '%'); };

/* --- La ruta: un logro por parada, en orden de fecha --- */
const LINEAS = [['fondo', 'Fondo'], ['deudas', 'Deudas'], ['metas', 'Metas'], ['inversion', 'Inversión']];
const color = (l) => `var(--l${LINEAS.findIndex((x) => x[0] === l) + 1})`;
function rotulo(h) {
  const gana = h.antes && h.mes ? h.antes - h.mes : 0;
  return `<b>${esc(h.nombre)}</b><span>${h.mes === 0 ? 'Ya lo tienes' : h.mes === null ? 'Sin fecha' : corta(h.mes)}</span><span>${esc(din(h.vale))}</span>` +
    (gana > 0 ? `<em>${dura(gana)} antes</em>` : h.antes === null && h.mes ? '<em>Ahora sí llegas</em>' : '');
}
/* La ruta usa la misma estrategia del plan, y «Cero deudas» es su misma fecha. */
const modoAhora = () => plan().p.modo;
const enOrden = (modo) => ({ ...E, orden: modo || modoAhora() });
function rutaDe(x) {
  const modo = modoAhora(), R = M.ruta(enOrden(modo), x), d = R.find((h) => h.id === 'deudas'); if (!d || !d.mes) return R;
  const p = M.estrategia(x ? { ...E, ingresos: E.ingresos.concat({ id: 'mas', nombre: '', monto: x, dia: 1 }) } : E, hoyT(), { ...opciones(), modo });
  if (p.fin !== null && p.fechaFin) { d.mes = Math.max(0, (+p.fechaFin.slice(0, 4) - hoy().getFullYear()) * 12 + +p.fechaFin.slice(5, 7) - 1 - hoy().getMonth()); const c = R.find((h) => h.id === 'caras'); if (c && c.mes > d.mes) c.mes = d.mes; }
  return R;
}
function mapa() {
  const sin = rutaDe(0), est = rutaDe(extra).map((h, i) => ({ ...h, antes: sin[i].mes })).filter((h) => h.vale >= 1);
  const L = [...est.filter((h) => h.mes === 0), ...est.filter((h) => h.mes !== 0).sort((a, b) => (a.mes || 9999) - (b.mes || 9999))];
  $('lins').innerHTML = LINEAS.filter(([id]) => L.some((h) => h.linea === id)).map(([id, n]) => `<li style="--k:${color(id)}">${n}</li>`).join('');
  $('mapa').innerHTML = L.map((h) => `<li class="${h.mes === 0 ? 'ya' : h.mes === null ? 'no' : ''}" style="--k:${color(h.linea)}">${rotulo(h)}</li>`).join('');
}

function hero() {
  const r = M.resumen(E), max = Math.max(200, Math.ceil(Math.max(r.ingreso * .3, -r.sobra * 1.5) / 50) * 50);
  extra = Math.min(extra, max); tope($('extra'), max, extra); extra = +$('extra').value;
  $('extra-o').textContent = '+ ' + din(extra);
  const f = (x) => rutaDe(x).find((h) => h.id === 'fondo').mes, b = f(0), a = f(extra);
  let t, s;
  if (!r.ingreso) { t = 'Pon tus números y dibujo tu ruta'; s = 'Empieza por lo que entra y lo que sale en un mes normal, en Tengo.'; }
  else if (a === null && r.sobra + extra < 0) { t = 'Cada mes te faltan ' + din(-r.sobra - extra); s = 'Mientras salga más de lo que entra, no hay avance. Mueve el control para ver cuánto hace falta.'; }
  else if (a === null) { t = 'A este ritmo no avanzas'; s = 'No queda dinero libre para alcanzar el siguiente logro. Mueve el control para ver qué cambia.'; }
  else if (a === 0) { t = 'Ya pisas terreno firme'; s = 'Tienes el fondo completo y ninguna deuda cara. Ahora cada mes empuja tus metas.'; }
  else { t = 'Pisas terreno firme en ' + fechaEn(a); s = `Ahí tendrás ${r.mesesFondo} meses de gastos guardados${r.vivas.some((d) => d.tasa >= M.TASA_CARA) ? ' y ninguna deuda cara' : ''}. Cuentas con ${din(r.sobra + extra)} libres al mes.`; }
  $('h-tit').textContent = t; $('h-baj').textContent = s;
  $('extra-p').textContent = !extra ? 'Mueve el control y mira cómo cambian las fechas.' : b && a && b > a ? `Llegas ${dura(b - a)} antes.` : b === null && a ? 'Con eso ya avanzas.' : a === null ? 'Todavía no alcanza para avanzar.' : 'Con eso no cambia esta fecha, pero sí las siguientes.';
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
  const P = plan().p, antes = P.modo === 'caja' || !r.deuda, colchon = () => pon(`${antes ? 'Junta' : 'Después, junta'} ${din(r.basico - E.fondo)} de colchón`, r.sobra > 0 ? `Es lo que falta para cubrir un mes de gastos necesarios y cuotas. Apartando los ${din(r.sobra)} que te quedan, tardas ${dura(Math.ceil((r.basico - E.fondo) / r.sobra))}. Así un imprevisto no acaba en la tarjeta.` : 'No te queda nada libre a fin de mes. Busca primero un gasto que bajar: hasta un poco al mes te pone en marcha.');
  const faltaCol = r.cobertura < 1 && r.sobra >= 0; if (faltaCol && antes) colchon();
  if (caras.length) {
    const x = P.acciones.find((y) => y.tipo === 'extra'), d = caras.find((y) => x && y.id === x.id) || caras[0], min = M.pagar(r.vivas, 0, 'minimos'), av = M.pagar(r.vivas, Math.max(0, r.sobra), 'avalancha');
    pon(`Ataca «${nom(d)}»`, `Te cobra ${tasaTxt(d.tasa)}, y ninguna inversión segura rinde eso. ${r.sobra > 0 && av.interes !== null ? min.interes === null ? `Con ${din(r.sobra)} extra al mes sales de todas las deudas en ${dura(av.meses)}.` : `Meter ${din(r.sobra)} extra al mes te ahorra ${din(min.interes - av.interes)} de interés.` : 'Pregunta si otro banco te la compra con una tasa más baja.'}`);
  }
  if (faltaCol && !antes) colchon();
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
  return M.ruta(enOrden(), 0).filter((h) => h.id === 'meta' && h.mes !== 0).map((h) => ({ ...E.metas.find((m) => m.id === h.meta), mes: h.mes }))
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
const nomMes = (k) => { const [a, m] = k.split('-'); return MES_C[m - 1] + ' ' + a; };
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
  const { serie } = M.viaje(enOrden(), 0), n = viajeAnos * 12, r = M.resumen(E);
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
  const s = M.simulacro(enOrden(), g), r = M.resumen(E), hay = Object.values(g).some((v) => v > 0), ra = [];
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
  $('t-cob').textContent = din(E.cobros.reduce((a, c) => a + c.saldo, 0));
  const r = M.resumen(E), I = r.ingreso || 1;
  $('n-tit').textContent = !r.ingreso ? 'Empieza por un mes normal' : r.sobra >= 0 ? `Te quedan ${din(r.sobra)} al mes` : `Te faltan ${din(-r.sobra)} al mes`;
  $('t-ing').textContent = din(r.ingreso); $('t-gas').textContent = din(E.gastos.reduce((a, g) => a + g.monto, 0)); $('t-pos').textContent = din(E.posibles.reduce((a, g) => a + g.monto, 0));
  if (document.activeElement !== $('fondo')) $('fondo').value = E.fondo || '';
  $('reparto').innerHTML = [['Necesario', r.necesario, .5, 'Guía: hasta 50 %'], ['Gustos', r.gustos, .3, 'Guía: hasta 30 %'], ['Cuotas de deudas', r.cuotas, .35, 'Tope prudente: 35 %'], ['Te queda', r.sobra, .2, 'Guía: 20 % o más']]
    .map(([n, v, g, t]) => `<div><p><span>${n}</span><span class="num">${din(v)}</span></p>${barra(r.ingreso ? v / I : 0, g)}<small>${r.ingreso ? pct(v / I) + ' de lo que entra. ' : ''}${t}.</small></div>`).join('');
  const p = M.palancas(enOrden(), .2), may = Math.max(1, ...p.lista.map((x) => x.ano));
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
/* Cada campo de monto lleva su moneda. Quien lo lee recibe siempre tu moneda, y quien lo escribe la da igual. */
const VAL = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'), MONTOS = '#k-viv,#x-ex,#x-po,#x-pr,#x-cu,#s-fondo,#s-piso,#s-mas,#fondo,#g-ini,#g-mes,#c-precio,#mv-monto,#cu-monto,#pg-monto,#nd-cuota,#nd-saldo,#co-cuota,#co-saldo,#re-monto,#z-gasto-v,[data-k=monto],[data-k=total],[data-k=guardado]';
const cent = (n) => Math.round(n * 100) / 100;
function pintaM(c) {
  const m = c.mon || E.moneda, b = c.parentNode.querySelector('.mon'), q = c.parentNode.querySelector('.eq'), n = m === E.moneda ? 0 : M.leerNumero(c.value), t = n ? `Son ${enBase(() => din2(n))}` : '';
  b.hidden = opsM().length < 2; b.textContent = m; b.setAttribute('aria-label', `Moneda: ${NOMBRE_M[m]}. Cambiar`); c.parentNode.classList.toggle('sin', b.hidden); if (q.textContent !== t) q.textContent = t; q.hidden = !t;
}
function visteMontos(todos) {
  document.querySelectorAll(MONTOS).forEach((c) => {
    if (c.mon === undefined) {
      const caja = document.createElement('span'), v0 = VAL.get.call(c); caja.className = 'mto'; c.before(caja); caja.append(c); caja.insertAdjacentHTML('beforeend', '<button type="button" class="mon"></button><small class="eq" aria-live="polite" hidden></small>'); c.mon = '';
      Object.defineProperty(c, 'value', { configurable: true,
        get() { const t = VAL.get.call(c), k = vale(c.mon); if (!c.mon || c.mon === E.moneda || !k) return t; if (c.puesto && c.puesto[0] === t) return c.puesto[1]; const n = M.leerNumero(t); return n ? String(cent(n * k)) : ''; },
        set(v) { const k = vale(c.mon); c.tecleado = false; v = String(v == null ? '' : v); if (!c.mon || c.mon === E.moneda || !k) { c.puesto = null; VAL.set.call(c, v); } else { const n = M.leerNumero(v), t = n ? String(cent(n / k)) : ''; VAL.set.call(c, t); c.puesto = [t, v]; } pintaM(c); } });
      if (enM && v0) { c.mon = verM(); c.value = v0; } else c.mon = verM() === E.moneda ? '' : verM();
      c.addEventListener('input', () => { c.tecleado = true; pintaM(c); });
    } else if (todos) { const v = c.value; c.mon = verM() === E.moneda ? '' : verM(); c.value = v; }
    pintaM(c);
  });
  const h = $('b-mon'); h.hidden = opsM().length < 2; h.textContent = verM(); h.setAttribute('aria-label', `Ver todo en otra moneda. Ahora: ${NOMBRE_M[verM()]}`);
}
/* Si acabas de escribir el número, cambiar la moneda dice en qué está; si ya estaba, lo convierte. */
function monedaCampo(c, m) {
  if (m === E.moneda) m = ''; if (c.tecleado && VAL.get.call(c)) { c.mon = m; c.puesto = null; c.dispatchEvent(new Event('input', { bubbles: true })); }
  else { const v = c.value; c.mon = m; c.value = v; } pintaM(c);
}
const enCampo = (i, n) => cent(n / (vale($(i).mon) || 1)).toLocaleString('en-US');
let paraM = null;
const precioM = (m) => vale(m).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
function abreMoneda(c) {
  paraM = c; campo = null; const act = c ? c.mon || E.moneda : verM(), otras = opsM().filter((m) => m !== E.moneda), mio = miCambio.base === E.moneda && otras.some((m) => miCambio[m] > 0);
  $('op-tit').textContent = c ? '¿En qué moneda está?' : 'Ver todo en';
  $('op-cuerpo').innerHTML = `<div class="opc" role="radiogroup" aria-labelledby="op-tit">${opsM().map((m) => `<button type="button" role="radio" aria-checked="${m === act}" data-mon="${m}"><span>${m} · ${NOMBRE_M[m]}${m === E.moneda ? '' : ` <small>1 = ${E.moneda} ${precioM(m)}</small>`}</span>${m === act ? PALOMA : ''}</button>`).join('')}</div>` +
    `<p class="soft" style="margin-top:12px">${mio ? 'Usas el tipo de cambio que pusiste tú.' : `Tipo de cambio del ${diaLargo(cambio.fecha)}, de referencia. En un banco o casa de cambio varía un poco.`}</p>` +
    (c ? '' : `<details><summary>Poner mi tipo de cambio</summary><div>${otras.map((m) => `<label class="campo">1 ${m} en ${NOMBRE_M[E.moneda]}<input class="in der" data-tc="${m}" inputmode="decimal" autocomplete="off" value="${+vale(m).toFixed(3)}"></label>`).join('')}<div class="op"><button type="button" class="bt p" data-tcok>Guardar</button>${mio ? '<button type="button" class="bt" data-tcno>Usar el del día</button>' : ''}</div></div></details>`);
  const o = c && c.closest('[data-c]'); $('dlg-op').dataset.c = o ? o.dataset.c : 'verde'; $('dlg-op').showModal(); $('op-cuerpo').querySelector('[aria-checked=true]').focus({ preventScroll: true });
}
function repintaM() { visteMontos(true); listas(); ver(); }
/* Solo se pide la lista de precios del día: no se manda ningún dato tuyo. */
async function traeCambio() {
  if (cambio.fecha >= hoyT() || !window.fetch) return;
  for (const u of ['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/pen.min.json', 'https://latest.currency-api.pages.dev/v1/currencies/pen.min.json']) try {
    const x = await (await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' })).json(), c = { fecha: x.date, r: { ...x.pen, pen: 1 } };
    if (cambioVale(c) && c.fecha >= cambio.fecha) { cambio = { fecha: c.fecha, r: Object.fromEntries(Object.values(COD).map((k) => [k, c.r[k]])) }; guardaM('cambio', cambio); if (enM && !document.querySelector('dialog[open]') && !document.activeElement.matches('input,textarea')) repintaM(); }
    return;
  } catch (e) { /* sin internet: queda el último */ }
}
function listas() {
  for (const l in FILA) $('l-' + l).innerHTML = E[l].map(FILA[l]).join('') || `<p class="vacio">${NADA[l]}</p>`;
  $('z-lista').innerHTML = GOLPES.map(([k, t, , , u]) => `<div><label class="check"><input type="checkbox" id="z-${k}" data-g="${k}"${E.golpes[k].on ? ' checked' : ''}> ${t}${u ? ` (${u})` : ''}</label><input class="in der" id="z-${k}-v" data-g="${k}" inputmode="decimal" autocomplete="off" aria-label="${t}: cantidad" value="${E.golpes[k].v || ''}"></div>`).join('');
  $('variable').checked = E.variable; $('fondo').value = E.fondo || '';
  { let t = 'auto'; try { t = localStorage.getItem('consejero_tema') || t; } catch (e) { /* como el celular */ } $('tema').value = t; }
  $('moneda').innerHTML = MONEDAS.map((m) => `<option value="${m}"${m === E.moneda ? ' selected' : ''}>${m}${NOMBRE_M[m] ? ' · ' + NOMBRE_M[m] : ''}</option>`).join('');
  const c = E.compra, g = E.crecer;
  document.querySelectorAll('[name=modo]').forEach((x) => { x.checked = x.value === c.modo; });
  for (const [i, v] of [['c-precio', c.precio], ['c-n', c.n], ['c-tasa', c.tasa], ['g-ini', g.ini], ['g-mes', g.mes], ['g-tasa', g.tasa], ['g-anos', g.anos]]) $(i).value = v || '';
  visteMontos();
}

/* --- Gráfico de dos líneas: gris de contexto y color para la que importa --- */
const obs = new ResizeObserver((es) => es.forEach((e) => e.target.pinta && e.target.pinta()));
function grafico(caja, A, B, nA, nB, titulo, op) {
  op = op || {}; const kM = vale(verM()); if (kM !== 1) { A = A && A.map((v) => v / kM); B = B.map((v) => v / kM); }
  caja.pinta = () => {
    const W = caja.clientWidth; if (!W) return;
    const H = 260, todo = A ? A.concat(B) : B, n = Math.max(A ? A.length : 0, B.length), max = Math.max(0, ...todo), min = Math.min(0, ...todo), rango = Math.max(max - min, 1);
    const p10 = 10 ** Math.floor(Math.log10(rango / 3)), pasoY = [1, 2, 5, 10].map((x) => x * p10).find((x) => rango / x <= 4.5);
    const hi = Math.max(Math.ceil(max / pasoY - 1e-9), min < 0 ? 0 : 1) * pasoY, lo = Math.floor(min / pasoY + 1e-9) * pasoY, mayor = Math.max(hi, -lo);
    const corto = (v) => (v < 0 ? '−' : '') + (!Math.round(v / pasoY) ? '0' : mayor >= 1e6 ? (Math.abs(v) / 1e6).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' M' : mayor >= 1e4 ? (Math.abs(v) / 1e3).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' mil' : Math.abs(v).toLocaleString('en-US'));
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
      const val = (S) => din((i < S.length ? S[i] : S[S.length - 1]) * kM);
      tip.innerHTML = `<b>${op.tip ? op.tip(i) : i ? 'En ' + dura(i) : 'Hoy'}</b><br>${nB}: ${esc(val(B))}${A ? `<br>${nA}: ${esc(val(A))}` : ''}`; tip.hidden = false;
      cruz.setAttribute('x1', x(i)); cruz.setAttribute('x2', x(i)); cruz.setAttribute('visibility', 'visible');
      tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x(i) + (x(i) > W / 2 ? -tip.offsetWidth - 12 : 12))) + 'px';
    };
    svg.onpointerleave = () => { tip.hidden = true; cruz.setAttribute('visibility', 'hidden'); };
  };
  caja.pinta(); obs.observe(caja);
}

/* Metal de cada grupo: brillo, cuerpo y canto */
const COLORES = [['#ffdc8f', '#e3ad4b', '#8a5f17'], ['#cfe6f7', '#8fbfe0', '#3f6f91'], ['#f8c6aa', '#dd9168', '#7a4326'], ['#d9e8ba', '#a9c47c', '#5c6f3d'], ['#f6cfdc', '#dd9bb2', '#8a4860'], ['#ddd4f6', '#b3a3e0', '#5f4f91'], ['#cde6e1', '#8bb9af', '#365a53'], ['#fbf4e2', '#d9ccb0', '#94866b']];
/* Si quitas una, las demás no cambian más de lo necesario: el color sale del orden en que las anotaste. */
const tinte = (id) => { const T = [...E.deudas, ...E.cuentas], C = E.cobros, i = T.findIndex((x) => x.id === id), j = C.findIndex((x) => x.id === id); return (i >= 0 ? i : Math.max(0, j) + 3) % COLORES.length; };
/* --- Las pilas: cada una es algo que debes y su alto es el monto. Las monedas
   caen al abrir; al pagar, las de arriba saltan y la pila baja. Se mueven solo
   cuando algo pasa y luego descansan, para no gastar batería. --- */
const Pilas = (() => {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  let C, X, W = 0, H = 0, R = [], vuelo = [], sel = '', sombra = '', raf = 0, t0 = 0, L = [], alElegir = () => {};
  function moneda(x, y, r, h, [cl, me, os]) {
    const e = r * .34, lado = (a, k) => { X.beginPath(); X.moveTo(x - r, y); X.lineTo(x - r, y + a); X.ellipse(x, y + a, r, e, 0, Math.PI, 0, true); X.lineTo(x + r, y); X.closePath(); X.fillStyle = k; X.fill(); };
    lado(h, os); lado(h * .84, me);
    X.strokeStyle = os; X.lineWidth = Math.max(.8, r * .05); X.beginPath();
    for (let i = -4; i <= 4; i++) { const q = Math.sin(i * .36), yy = y + Math.sqrt(1 - q * q) * e; X.moveTo(x + q * r, yy + h * .12); X.lineTo(x + q * r, yy + h * .72); } X.stroke();
    const o = (a, b, k) => { X.beginPath(); X.ellipse(x, y + b, r * a, e * a, 0, 0, 7); X.fillStyle = k; X.fill(); };
    o(1, 0, cl); o(.8, e * .05, me); o(.74, e * .12, cl); o(.74, e * .2, me);
  }
  const cuantas = (r) => Math.max(1, Math.round(r.alto / (r.r * .44)));
  function pinta(t) {
    if (!W) return false; X.clearRect(0, 0, W, H); let vivo = false;
    R.forEach((p) => {
      const n = cuantas(p), h = p.alto / n; X.globalAlpha = sel && sel !== p.id ? .42 : 1;
      X.beginPath(); X.ellipse(p.x + p.r * .16, p.y + p.r * .1, p.r * 1.24, p.r * .42, 0, 0, 7); X.fillStyle = sombra; X.fill();
      for (let j = 0; j < n; j++) {
        const q = p.nace ? (t - p.nace - j * Math.min(26, 620 / n)) / 260 : 1; if (q < 0) { vivo = true; break; } if (q < 1) vivo = true;
        moneda(p.x + ((p.i * 7 + j * 5) % 5 - 2) * p.r * .022, p.y - (j + 1) * h - (q < 1 ? (1 - q * q) * 130 : 0) - (j === n - 1 ? p.salto : 0), p.r, h, COLORES[p.k]);
      }
    });
    vuelo.forEach((m) => { X.save(); X.globalAlpha = Math.min(1, m.vida * 2.5); X.translate(m.x, m.y); X.rotate(m.g); moneda(0, 0, m.r, m.r * .44, COLORES[m.k]); X.restore(); });
    X.globalAlpha = 1; return vivo;
  }
  function paso(t) {
    const dt = Math.min(.034, (t - t0) / 1000 || .016); t0 = t; let vivo = false;
    R.forEach((p) => {
      p.alto += (p.meta - p.alto) * Math.min(1, dt * 7); if (Math.abs(p.meta - p.alto) > .4) vivo = true; else p.alto = p.meta;
      if (p.salto > 0 || p.vs > 0) { p.vs -= 900 * dt; p.salto = Math.max(0, p.salto + p.vs * dt); if (!p.salto) p.vs = 0; vivo = true; }
    });
    vuelo = vuelo.filter((m) => { m.vida -= dt; m.vy += 1100 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.g += m.vg * dt; return m.vida > 0 && m.y < H + 60; });
    vivo = pinta(t) || vivo || vuelo.length; raf = vivo ? requestAnimationFrame(paso) : 0;
  }
  const anda = () => { if (quieto.matches) { vuelo = []; R.forEach((p) => { p.alto = p.meta; p.nace = p.salto = p.vs = 0; }); return pinta(0); } if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(paso); } };
  const lanza = (p, n) => { const h = p.alto / cuantas(p); for (let i = 0; i < n; i++) vuelo.push({ x: p.x, y: p.y - p.alto + i * h, r: p.r, k: p.k, vx: (i % 2 ? 1 : -1) * (60 + i * 22), vy: -330 - (n - i) * 26, g: 0, vg: (i % 2 ? 1 : -1) * 3.4, vida: 1.1 }); };
  function pon(lista, elegido) {
    sombra = getComputedStyle(document.documentElement).getPropertyValue('--sombra').trim(); C = C || $('lienzo'); X = X || C.getContext('2d'); sel = elegido; L = lista;
    W = C.clientWidth; H = C.clientHeight; if (!W) return 0;
    const z = Math.min(2, devicePixelRatio || 1); if (C.width !== Math.round(W * z) || C.height !== Math.round(H * z)) { C.width = Math.round(W * z); C.height = Math.round(H * z); } X.setTransform(z, 0, 0, z, 0, 0);
    const cabe = L.slice(0, Math.max(4, Math.min(12, Math.floor(W / 46)))), col = Math.min(132, W / Math.max(cabe.length, 1)), x0 = (W - col * cabe.length) / 2, max = Math.max(1, ...cabe.map((x) => x.monto));
    const r = Math.min(38, col * .41, H * .16), pie = H < 230 ? 26 : 44, base = H - pie - r * .4, libre = base - r * .34 - 30, ancho = col >= 74, antes = new Map(R.map((p) => [p.id, p])), t = performance.now();
    R = cabe.map((x, i) => {
      const meta = Math.max(r * .44, libre * Math.sqrt(x.monto / max)), p = antes.get(x.id), xx = x0 + col * (i + .5); antes.delete(x.id);
      if (!p) return { id: x.id, k: tinte(x.id), n: x.n, monto: x.monto, i, x: xx, y: base, r, meta, alto: meta, nace: t + i * 70, salto: 0, vs: 0 };
      if (x.monto < p.monto - .5) lanza(p, Math.min(6, Math.max(1, Math.round((p.alto - meta) / (r * .44)))));
      return Object.assign(p, { k: tinte(x.id), n: x.n, monto: x.monto, i, x: xx, y: base, r, meta });
    });
    if (!quieto.matches) antes.forEach((p) => { if (L.length && !L.some((x) => x.id === p.id) || !L.length) lanza(p, Math.min(12, cuantas(p))); });
    /* Una palabra que no cabe se abrevia con punto, no se corta a la mitad. */
    X.font = `${ancho ? 16 : 13}px Instrument`; const breve = (t) => t.split(/\s+/).map((w) => { if (X.measureText(w).width <= col - 4) return w; let k = w.length - 1; while (k > 2 && X.measureText(w.slice(0, k) + '.').width > col - 4) k--; return w.slice(0, k) + '.'; }).join(' ');
    $('manos').innerHTML = cabe.map((x, i) => `<button data-pila="${x.id}" aria-pressed="${x.id === sel}" style="left:${x0 + col * i}px;width:${col}px" aria-label="${esc(x.nombre)}: ${esc(din(x.monto))}"><b class="${ancho ? '' : 'c'}" style="top:${Math.max(0, base - R[i].meta - r * .34 - 28)}px">${esc(ancho ? din(x.monto) : Math.round(x.monto / vale(verM())).toLocaleString('en-US'))}</b><span class="${ancho ? '' : 'c'}" style="top:${H - pie + 4}px;-webkit-line-clamp:${H < 230 ? 1 : 2}">${esc(breve(x.nombre))}</span></button>`).join('');
    pinta(t); anda(); return cabe.length; // se pinta ya: agrandar el lienzo lo deja en blanco un instante
  }
  addEventListener('load', () => {
    const T = $('pilas');
    T.addEventListener('click', (ev) => { const b = ev.target.closest('[data-pila]'); if (!b) return; const id = b.dataset.pila; alElegir(id === sel ? '' : id); const p = R.find((q) => q.id === id); if (p) { p.vs = 210; anda(); } const nb = T.querySelector(`[data-pila="${id}"]`); if (nb) nb.focus({ preventScroll: true }); });
    let w0 = 0; new ResizeObserver(() => { if (T.clientWidth && T.clientWidth + T.clientHeight !== w0) { w0 = T.clientWidth + T.clientHeight; pon(L, sel); } }).observe(T);
  });
  return { pon, elegir: (f) => { alElegir = f; } };
})();

/* --- Todo lo que debes, junto y por fecha: deudas y cuentas por pagar --- */
const G5 = { persona: ['Personas y tratos'], banco: ['Bancos y tiendas'], casa: ['De la casa'], otro: ['Otras deudas'], cuenta: ['Cuentas por pagar'] };
function todo() {
  const h = hoyT();
  return E.deudas.filter((d) => d.saldo > 0).map((d) => { const p = M.pendientes(d, E.pagos, h), l = p.filter((x) => x.estado === 'atrasado'), a = l.length; return { id: d.id, d, atrS: l.reduce((t, x) => t + x.falta, 0), k: tipoDe(d)[2], nombre: nomD(d), monto: d.saldo, toca: p.length ? p[0].falta : 0, fecha: p.length ? p[0].fecha : '', atr: a, n: Math.min(7, E.pagos.filter((x) => x.deuda === d.id).length) }; })
    .concat(E.cuentas.filter((c) => c.monto > 0).map((c) => ({ id: c.id, c, k: 'cuenta', nombre: nomD(c), monto: c.monto, toca: c.monto, fecha: c.fecha, atr: c.fecha && c.fecha < h ? 1 : 0, n: 0 })))
    .sort((a, b) => (a.fecha || '9') < (b.fecha || '9') ? -1 : (a.fecha || '9') > (b.fecha || '9') ? 1 : b.monto - a.monto);
}
const plazo = (f) => { const n = M.dias(hoyT(), f); return cuando({ dias: n, fecha: f }); };
const botonPagar = (x, c) => x.c ? `<button class="bt ${c}" data-a="pagacuenta" data-d="${x.id}">Ya la pagué</button>` : x.toca ? `<button class="bt ${c}" data-a="pague" data-d="${x.id}">Ya pagué ${esc(din(x.toca))}</button><button class="bt" data-a="pago" data-d="${x.id}">Otro monto</button>${x.d && x.d.forma === 'cuotas' ? `<button class="bt" data-a="lista" data-d="${x.id}">Marcar cuotas</button>` : ''}` : `<button class="bt ${c}" data-a="pago" data-d="${x.id}">Anotar un pago</button>`;

/* --- Hoy --- */
let tocada = '';
Pilas.elegir((id) => { tocada = id; vHoy(); });
/* Lo que puedes gastar hoy sin tocar lo que ya tiene dueño antes del próximo ingreso. */
function limite() {
  const p = M.estrategia(E, hoyT(), { modo: 'caja', piso: E.piso, dias: 35, sinExtra: true }), v = new Set();
  const sale = p.acciones.filter((a) => { const k = a.id + a.vence; return (a.tipo === 'pagar' || a.tipo === 'falta') && !v.has(k) && v.add(k); }), entra = p.acciones.filter((a) => a.tipo === 'entra'), suma = (l, d) => l.reduce((s, a) => a.dia < d ? s + a.monto : s, 0);
  const g = E.movs.filter((m) => m.tipo === 'gasto' && m.fecha === hoyT()).reduce((s, m) => s + m.monto, 0), vivir = E.gastos.reduce((s, x) => s + x.monto, 0) / 30.4;
  /* Se mira cada tramo hasta el próximo dinero: manda el más apretado, así un
     cobro chico mañana no hace gastar lo que falta para fin de mes. */
  const tramos = [...new Set(entra.map((a) => a.dia).filter((d) => d < 30))].concat(30).map((d) => ({ d, debe: suma(sale, d), tope: Math.max(0, (E.fondo + g + suma(entra, d) - suma(sale, d) - E.piso) / d) }));
  const t = tramos.reduce((a, b) => b.tope < a.tope ? b : a), ing = entra.find((a) => a.dia === t.d), dia = vivir ? Math.min(vivir, t.tope) : t.tope;
  return { hay: Math.max(0, dia - g), g, pasado: g > dia + .5, hasta: ing && ing.fecha, justo: vivir > t.tope + .5, debe: t.debe };
}
/* Cuatro números que dicen cómo estás hoy; cada uno abre su pantalla. */
function vCifrasHoy(T) {
  const h = hoyT(), S = $('y-kpi'); S.hidden = !T.length; if (!T.length) return;
  const s = (l, f) => l.reduce((t, x) => t + (f(x) || 0), 0), w = T.filter((x) => x.toca && x.fecha && M.dias(h, x.fecha) <= 7), atr = w.filter((x) => x.fecha < h).length, me = (E.cobros || []).filter((c) => c.saldo > 0);
  const falta = s(w, (x) => x.toca), q = [['#pagos', 'Vence en 7 días', din(falta), atr ? `${atr} ${atr === 1 ? 'está atrasado' : 'están atrasados'}` : w.length ? `${w.length} ${w.length === 1 ? 'pago' : 'pagos'}` : 'Nada por ahora', atr ? 'mal' : ''],
    ['#tengo', 'Tienes hoy', din(E.fondo || 0), E.fondo >= falta ? 'Alcanza para esos pagos' : `Te faltan ${din(falta - (E.fondo || 0))}`, E.fondo >= falta ? '' : 'mal'], ['#medeben', 'Te deben', din(s(me, (c) => c.saldo)), 'Toca para ver quién']];
  S.firstElementChild.innerHTML = q.map(([u, a, b, c, k]) => `<a href="${u}" class="${k || ''}"><span>${a}</span><b>${esc(b)}</b><small>${esc(c)}</small></a>`).join('');
}
/* --- El camino: cada deuda es una etapa, en el orden en que se termina --- */
let simX = 0, simT = 'mes';
const caminoDe = (x) => { const p = plan().p; return x ? M.estrategia(simT === 'mes' ? { ...E, ingresos: E.ingresos.concat({ id: 'mas', nombre: '', monto: x, dia: 1 }) } : E, hoyT(), { ...opciones(), suma: mas + (simT === 'mes' ? 0 : x), modo: p.modo }) : p; };
const mesesDe = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5, 7) - +a.slice(5, 7);
function pintaCamino() {
  const v = E.deudas.filter((d) => d.saldo > 0), S = $('y-camino'); S.hidden = !v.length || !conDinero(); $('cm-nada').hidden = !S.hidden; if (S.hidden) return;
  const r = M.resumen(E), tot = v.reduce((t, d) => t + d.saldo, 0), max = simT === 'mes' ? Math.max(200, Math.ceil(r.ingreso * .4 / 50) * 50) : Math.max(200, Math.ceil(tot / 50) * 50);
  simX = Math.min(simX, max); tope($('cm-r'), max, simX); simX = +$('cm-r').value;
  document.querySelectorAll('[name=cm-t]').forEach((i) => { i.checked = i.value === simT; });
  const a = caminoDe(0), b = simX ? caminoDe(simX) : a, gana = a.fechaFin && b.fechaFin ? mesesDe(b.fechaFin, a.fechaFin) : 0, ah = a.interes !== null && b.interes !== null ? a.interes - b.interes : 0;
  $('cm-tit').textContent = b.fechaFin ? `Sin deudas en ${mesLargo(b.fechaFin)}` : 'Con esto la deuda aún no termina';
  $('cm-o').textContent = (simX ? '+ ' : '') + din(simX) + (simT === 'mes' ? ' al mes' : ' una vez');
  $('cm-res').innerHTML = !simX ? `<p>${b.fechaFin ? (b.modo === 'caja' ? 'Esta fecha cuenta con juntar primero un mes de colchón. ' : '') + 'Mueve el control y mira cómo se acercan las fechas.' : 'Mueve el control hasta que aparezca una fecha.'}</p>`
    : !b.fechaFin ? '<p>Todavía no alcanza para llegar a cero. Prueba con un poco más.</p>'
    : !a.fechaFin ? '<div><b>Ahora sí llegas</b><small>Antes no había fecha de salida</small></div>'
    : `<div><b>${gana > 0 ? dura(gana) + ' antes' : 'Misma fecha'}</b><small>${gana > 0 ? 'terminas de pagar' : 'cambia menos de un mes'}</small></div><div><b>${esc(din(Math.max(0, ah)))}</b><small>menos en intereses</small></div>`;
  const ya = E.deudas.filter((d) => !(d.saldo > 0) && E.pagos.some((p) => p.deuda === d.id)), orden = [...v].sort((x, y) => (b.termina[x.id] || '9') < (b.termina[y.id] || '9') ? -1 : (b.termina[x.id] || '9') > (b.termina[y.id] || '9') ? 1 : x.saldo - y.saldo);
  const E1 = ya.slice(-2).map((d) => ({ k: 'ya', id: d.id, n: nomD(d), s: 'Terminada' })).concat({ k: 'hoy', n: 'Estás aquí', s: `Debes ${din(tot)}` },
    orden.map((d, i) => { const f = b.termina[d.id], g = f && a.termina[d.id] && simX ? mesesDe(f, a.termina[d.id]) : 0, base = d.base || d.saldo; return { k: i ? 'et' : 'et sig', id: d.id, n: nomD(d), s: `Te falta ${din(d.saldo)}`, f: f ? mesLargo(f) : 'Sin fecha todavía', g: g > 0 ? `${dura(g)} antes` : '', p: Math.max(0, Math.min(1, 1 - d.saldo / base)) }; }),
    { k: 'meta', n: 'Cero deudas', s: b.fechaFin ? mesLargo(b.fechaFin).replace(/^./, (c) => c.toUpperCase()) : 'Aún sin fecha', f: r.cuotas > 0 ? `${din(r.cuotas)} al mes vuelven a ser tuyos` : '' });
  const H = 124, X = (i) => i % 2 ? 86 : 14, Y = (i) => i * H + H / 2, h = E1.findIndex((e) => e.k === 'hoy'), tramo = (i, j) => { let s = `M${X(i)} ${Y(i)}`; for (let q = i; q < j; q++) s += ` C${X(q)} ${Y(q) + H * .62} ${X(q + 1)} ${Y(q + 1) - H * .62} ${X(q + 1)} ${Y(q + 1)}`; return s; };
  $('cm-ruta').innerHTML = `<svg viewBox="0 0 100 ${E1.length * H}" preserveAspectRatio="none" aria-hidden="true" style="height:${E1.length * H}px"><path class="ca" d="${tramo(0, E1.length - 1)}"/><path class="ra" d="${tramo(0, E1.length - 1)}"/>${h ? `<path class="he" d="${tramo(0, h)}"/>` : ''}</svg><ol>${E1.map((e, i) => `<li class="${e.k}${i % 2 ? ' der' : ''}" style="height:${H}px">${e.id ? `<button type="button" data-cm="${e.id}">` : '<div>'}<i style="${e.id && e.k !== 'ya' ? `--k:${COLORES[tinte(e.id)][1]};` : ''}--p:${((e.p || 0) * 100).toFixed(0)}%"><span>${e.k === 'ya' ? '✓' : e.k === 'hoy' ? '' : e.k === 'meta' ? '0' : i - h}</span></i><span><b>${esc(e.n)}</b>${e.f ? `<strong>${esc(e.f)}</strong>` : ''}<small>${esc(e.s)}</small>${e.g ? `<em>${esc(e.g)}</em>` : ''}</span>${e.id ? '</button>' : '</div>'}</li>`).join('')}</ol>`;
}
{ let pend = 0; const S = $('y-camino'), va = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; pintaCamino(); }); };
  S.addEventListener('input', (ev) => { ev.stopPropagation(); if (ev.target.id === 'cm-r') { simX = +ev.target.value; ev.target.style.setProperty('--p', simX / ev.target.max * 100 + '%'); va(); } });
  S.addEventListener('change', (ev) => { ev.stopPropagation(); if (ev.target.name === 'cm-t') { simT = ev.target.value; simX = 0; pintaCamino(); } });
  S.addEventListener('click', (ev) => { const b = ev.target.closest('[data-cm],[data-cmx]'); if (!b) return; if (b.dataset.cmx) { simX = Math.min(+$('cm-r').max, simX + +b.dataset.cmx); pintaCamino(); return; } const id = b.dataset.cm; location.hash = 'debo'; setTimeout(() => { const t = document.querySelector(`#d-lista .tj[data-id="${CSS.escape(id)}"]`); if (t) { t.open = true; t.scrollIntoView({ block: 'center' }); } }, 80); }); }
/* --- Una deuda terminada se celebra --- */
function fiesta(d) {
  document.getElementById('fiesta')?.remove();
  const pag = E.pagos.filter((p) => p.deuda === d.id).reduce((t, p) => t + p.monto, 0), q = E.deudas.filter((x) => x.saldo > 0), otra = objetivo(), p = q.length && conDinero() ? plan().p : null, f = document.createElement('div');
  f.id = 'fiesta'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-labelledby', 'fi-t');
  f.innerHTML = `<canvas aria-hidden="true"></canvas><div class="fi-c"><i aria-hidden="true">✓</i><p>${q.length ? 'Una deuda menos' : 'Lo lograste'}</p><h2 id="fi-t">${q.length ? `Terminaste «${esc(nomD(d))}»` : 'Ya no debes nada'}</h2>
    <p class="fi-b">Le pagaste ${esc(din(pag))} en total.${q.length ? ` Te ${q.length === 1 ? 'queda 1 deuda' : `quedan ${q.length} deudas`}.` : ''}${otra && d.cuota ? ` Sus ${esc(din(d.cuota))} al mes ahora pueden empujar «${esc(nomD(otra))}».` : ''}${p && p.fechaFin ? p.modo === 'caja' ? ` Ahora toca juntar un colchón primero, y con eso llegas a cero en ${esc(mesLargo(p.fechaFin))}.` : ` Vas camino a cero en ${esc(mesLargo(p.fechaFin))}.` : ''}</p>
    <div><button class="bt p" data-fi="ok">${q.length ? 'Seguir mi camino' : 'Cerrar'}</button><button class="bt" data-fi="no">Fue un error, deshacer</button></div></div>`;
  document.body.append(f); const antes = document.activeElement; f.querySelector('.p').focus();
  const c = f.querySelector('canvas'), g = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight; let vivo = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  const M1 = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: -Math.random() * H, v: 2 + Math.random() * 4, r: 6 + Math.random() * 9, a: Math.random() * 6, w: .05 + Math.random() * .1 })), t0 = performance.now();
  const cae = (t) => { if (!vivo) return; g.clearRect(0, 0, W, H); const fin = t - t0 > 4200; let hay = 0; M1.forEach((m) => { m.y += m.v; m.a += m.w; if (m.y > H + 20 && !fin) { m.y = -20; m.x = Math.random() * W; } if (m.y < H + 20) hay = 1; g.save(); g.translate(m.x, m.y); g.scale(Math.max(.15, Math.abs(Math.cos(m.a))), 1); g.beginPath(); g.arc(0, 0, m.r, 0, 7); g.fillStyle = '#e9b95a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#b98528'; g.stroke(); g.restore(); }); if (hay) requestAnimationFrame(cae); }; if (vivo) requestAnimationFrame(cae);
  const cierra = () => { vivo = false; f.remove(); document.removeEventListener('keydown', tec, true); antes?.focus?.(); }, tec = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cierra(); } else if (e.key === 'Tab') { const l = [...f.querySelectorAll('button')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + 1) % l.length].focus(); } };
  document.addEventListener('keydown', tec, true); f.addEventListener('click', (e) => { const b = e.target.closest('[data-fi]'); if (!b) return; e.stopPropagation(); cierra(); if (b.dataset.fi === 'no') $('toast').querySelector('button').click(); });
  try { navigator.vibrate?.([30, 60, 30, 60, 90]); } catch (e) {}
}
function vHoy() {
  const h = hoyT(), T = todo(), con = conDinero();
  if (tocada && !T.some((x) => x.id === tocada)) tocada = '';
  $('pilas').hidden = !T.length; const caben = Pilas.pon(T, tocada); llego();
  $('y-dia').hidden = !T.length || !con;
  $('y-cob').innerHTML = cobrosHoy(); $('y-avisa').hidden = !Nube.hay || Nube.avisaAqui || E.ejemplo || !T.length;
  const K = asesor(); $('y-conse').hidden = !E.deudas.some((d) => d.saldo > 0); $('y-ctit').textContent = K.tit; $('y-cons').innerHTML = K.P.length ? K.P.map((t) => `<li>${esc(t)}</li>`).join('') : `<li>${esc(K.txt)}</li>`;
  vCifrasHoy(T); $('y-cab').hidden = !T.length; cifra2($('y-deb'), T.reduce((a, y) => a + y.monto, 0));
  vAvance();
  const x = T.find((y) => y.id === tocada);
  $('y-ficha').innerHTML = x ? `<div class="fi"><p><b>${esc(x.nombre)}: ${esc(din(x.monto))}</b><small>${esc((x.fecha ? (x.d && x.toca < x.monto - .5 ? `${din(x.toca)}, ` : '') + plazo(x.fecha) : 'Sin fecha fija') + '. ' + (x.d ? tipoDe(x.d)[1] : 'Cuenta por pagar') + '.')}</small></p><div class="op">${botonPagar(x, 'p')}</div></div>`
    : T.length ? `<p class="pista">Toca una pila para pagarla.${caben && caben < T.length ? ` Aquí ves ${caben} de ${T.length}; el resto está en Deudas.` : ''}</p>` : '';
  $('y-cam').hidden = true;
  if (!T.length) {
    const fin = E.deudas.length || E.pagos.length; $('y-sobre').textContent = '';
    $('y-tit').textContent = fin ? 'No debes nada' : 'Vamos a sacarte de deudas'; $('y-baj').textContent = fin ? 'Llegaste a cero. Lo que pagabas en cuotas ahora es tuyo.' : 'Anota lo que debes, a quien sea: banco, persona, casa. Luego me dices con cuánto cuentas y te digo qué pagar, cuándo y con qué.';
    $('y-bot').innerHTML = '<button class="bt p" data-a="nueva">Agregar una deuda</button><button class="bt" data-a="nuevacuenta">Agregar una cuenta por pagar</button>'; return;
  }
  if (!con) { $('y-sobre').textContent = 'Falta saber con cuánto cuentas'; $('y-tit').textContent = '¿Con cuánto cuentas?'; $('y-baj').textContent = 'Sigue agregando lo que debes o dime ya cuánto tienes y cuánto te entra. Con eso armo tu plan.';
    $('y-bot').innerHTML = '<a class="bt p" href="#tengo">Decir cuánto tengo</a><button class="bt" data-a="nueva">Agregar otra deuda</button>'; return; }
  const { A, p } = plan(), F = A.falta, hoyA = junta(p.acciones.filter((a) => !a.dia && a.tipo !== 'entra')), pa = hoyA.find((a) => a.tipo === 'pagar') || hoyA.find((a) => a.tipo === 'extra'), fa = hoyA.find((a) => a.tipo === 'falta'), prox = p.acciones.find((a) => a.dia && a.tipo !== 'entra');
  $('y-sobre').textContent = F.monto ? `Te faltan ${din(F.monto)} para cubrirlo todo` : p.fin === null ? 'Alcanza este mes, pero la deuda no baja' : E.deudas.some((d) => d.saldo > 0) ? `Vas bien: terminas en ${mesLargo(p.fechaFin)}` : 'Vas bien: alcanza para todo';
  { const vivas = E.deudas.filter((d) => d.saldo > 0), b = vivas.reduce((a, d) => a + Math.max(d.base || 0, d.saldo), 0), pg = vivas.reduce((a, d) => a + Math.max(d.base || 0, d.saldo) - d.saldo, 0), k = b ? pg / b * 100 : 0, llega = p.fin !== null && p.fin > 0;
    $('y-cam').hidden = !vivas.length || !llega; if (llega) $('y-cam').innerHTML = `<i><u style="width:${Math.max(3, k).toFixed(1)}%"></u></i><span>Meta: cero deudas en <b>${esc(mesLargo(p.fechaFin))}</b></span>`; }
  const bot = (a) => `<button class="bt p" data-a="hecho" data-c="${a.clase}" data-t="${a.tipo}" data-d="${a.id}" data-m="${a.monto}">Ya lo pagué</button>`;
  if (pa) { const d = E.deudas.find((y) => y.id === pa.id); $('y-tit').textContent = pa.tipo === 'extra' ? pa.liquida ? `Termina hoy «${pa.nombre}» con ${din(pa.monto)}` : `Adelanta ${din(pa.monto)} a «${pa.nombre}»` : `Paga hoy ${din(pa.monto)} de «${pa.nombre}»`;
    $('y-baj').textContent = pa.tipo === 'extra' ? `Es lo que te sobra después de apartar lo que vence y tus gastos.${d && d.tasa ? ` Esa deuda cobra ${Math.round(d.tasa)}\u00a0% al año.` : ''}` : pa.tarde ? pa.n > 1 ? `Son ${pa.n} cuotas atrasadas y tienes con qué: hazlo ahora.` : 'Está atrasada y tienes con qué: hazlo ahora.' : 'Vence hoy y tienes con qué.';
    if (pa.tarde && K.cortas && K.cortas.some((c) => c.id === pa.id)) $('y-baj').textContent = `${pa.n > 1 ? `Son ${pa.n} cuotas atrasadas.` : 'Está atrasada.'} Pero esa cuota no entra en tu sueldo: al pagarle, propón una más baja. Abajo te digo cuánto.`;
    $('y-bot').innerHTML = bot(pa) + '<a class="bt" href="#plan">Ver el porqué</a>'; }
  else if (fa) { $('y-tit').textContent = `Habla hoy por «${fa.nombre}»`; $('y-baj').textContent = `Son ${din(fa.monto)}${fa.n > 1 ? ` en ${fa.n} cuotas` : ''} y no conviene pagarlo ahora: ese dinero hace falta para algo más urgente. Avisa y propón una fecha.`; $('y-bot').innerHTML = negocia(fa.id, fa.monto, fa.falta, fa.fecha, 'p') + '<a class="bt" href="#plan">De dónde sacarlo</a>'; }
  else { $('y-tit').textContent = 'Hoy no pagues nada'; $('y-baj').textContent = prox ? `Guarda. Lo próximo es «${prox.nombre}»: ${din(prox.monto)} el ${diaLargo(prox.fecha)}.` : 'No hay nada con fecha en los próximos dos meses.'; $('y-bot').innerHTML = '<a class="bt p" href="#plan">Ver mi plan</a>'; }
  const l = limite(); $('y-lim').textContent = din(l.hay); $('y-lim').className = 'enorme' + (l.hay < 1 ? ' mal' : '');
  $('y-limt').textContent = (l.pasado ? `Ya gastaste ${din(l.g)} y te pasaste. ` : l.g ? `Ya gastaste ${din(l.g)} hoy. ` : '') + (l.hay < 1 && !l.pasado ? `No queda margen: ${din(l.debe)} ya tienen dueño antes de tu próximo ingreso.` : l.justo ? `Es menos de lo que sueles gastar, pero así llegas ${l.hasta ? `al ${diaLargo(l.hasta)}` : 'a fin de mes'} con todo pagado.` : `Al día, ${l.hasta ? `hasta que cobres el ${diaLargo(l.hasta)}` : 'durante el mes'}, sin tocar lo de tus deudas.`);
  $('y-sem').innerHTML = lineas(p, p.acciones.filter((a) => a.dia && a.dia <= 7)) || '<li><p>Nada que pagar esta semana.</p></li>';
}

/* --- Debo --- */
let grupoD = '';
/* La inicial con su color: la misma deuda se reconoce igual en todas las pantallas. */
const ini = (id, nombre, chica) => `<i class="ini${chica ? ' s' : ''}" style="--k:${COLORES[tinte(id)][1]}" aria-hidden="true">${esc(([...nombre.trim()][0] || '?').toUpperCase())}</i>`;
/* Una tarjeta por deuda o por persona que te debe. Cerrada dice lo justo; abierta, su lista. */
function tarjeta({ id, abierta, nombre, estado, mal, monto, hechas: a = 0, de = 0, cuerpo }) {
  return `<details class="tj" data-id="${id}"${abierta ? ' open' : ''} style="--k:${COLORES[tinte(id)][1]}"><summary>${ini(id, nombre)}<span><b>${esc(nombre)}</b><small${mal ? ' class="mal"' : ''}>${esc(estado)}</small></span><strong class="num">${esc(din(monto))}</strong>${de ? `<span class="av"><i class="bar"><i style="width:${a / de * 100}%"></i></i><small>${a} de ${de} cuotas</small></span>` : ''}</summary><div>${cuerpo}</div></details>`;
}
const avance = (d) => { if (d.forma !== 'cuotas' || !d.cuota) return {}; const c = cuotasDe(d), a = hechas(d); return c.acaba ? { hechas: a, de: a + c.lista.length } : {}; };
const cifra2 = (e, v) => { const t = din(v); e.textContent = t; e.style.setProperty('--n', t.length); };
const alDia = (d, P) => { const L = P.filter((x) => x.dias < 0); return d.forma === 'cuotas' && L.length > 1 ? `<div class="ojo"><p><b>${L.length} cuotas atrasadas: ${esc(din(L.reduce((a, x) => a + x.falta, 0)))}</b><small>¿No es así? Haz que las cuotas cuenten desde hoy.</small></p><button class="bt" data-a="aldia" data-d="${d.id}">Contar desde hoy</button></div>` : ''; };
const acciones = (id, edita) => `<div class="op acc"><button class="bt" data-a="${edita}" data-d="${id}">Editar</button><button class="bt borra" data-a="elimina" data-d="${id}">Eliminar</button></div>`;
/* Eliminar: una con sus opciones, o varias de una vez. Todo se puede deshacer. */
const LISTAS_B = ['deudas', 'cuentas', 'cobros'];
const buscaB = (id) => { const l = LISTAS_B.find((k) => E[k].some((x) => x.id === id)); return l ? { l, x: E[l].find((y) => y.id === id) } : null; };
const suyos = (l, id) => (l === 'cobros' ? E.recibos : E.pagos).filter((p) => p.deuda === id);
function abreElimina(id) {
  const q = buscaB(id); if (!q) return; const { l, x } = q, m = l === 'cuentas' ? x.monto : x.saldo, P = suyos(l, id), co = l === 'cobros', v = P.reduce((a, p) => a + ((co ? p.suma : p.resta) || 0), 0), n = `${P.length} ${P.length === 1 ? 'pago' : 'pagos'}`;
  const o = (c, a, t, sub) => `<button type="button" data-c="${c}" data-a="${a}" data-d="${id}"><b>${t}</b><small>${esc(sub)}</small></button>`;
  $('bo-tit').textContent = `¿Qué hago con «${x.nombre || 'Sin nombre'}»?`;
  $('bo-cuerpo').innerHTML = `<div class="elige">${m > 0 ? o('verde', 'saldada', co ? 'Ya me pagó todo' : 'Ya la pagué toda', co ? `Suma ${din(m)} a tu dinero y queda en cero.` : `Resta ${din(m)} de tu dinero y queda en cero.`) : ''}${P.length ? o('oro', 'borra1', 'Eliminar y guardar sus pagos', `Sale de la lista. ${co ? 'El dinero que ya cobraste no cambia.' : `${n === '1 pago' ? 'Su pago queda' : `Sus ${n} quedan`} en el historial.`}`) : ''}${o('cobre', 'borratodo', P.length ? 'Eliminar todo, con sus pagos' : 'Eliminar', P.length ? `Como si nunca la hubieras anotado. Borra ${n}${v ? ` y ${din(v)} ${co ? 'salen de' : 'vuelven a'} tu dinero` : ''}.` : 'La quita de la lista. Tu dinero no cambia.')}</div>`;
  $('bo-ok').hidden = true; $('dlg-borra').showModal(); $('dlg-borra').scrollTop = 0;
}
function abreVarias(co) {
  const L = co ? E.cobros : [...E.deudas, ...E.cuentas]; $('bo-tit').textContent = '¿Cuáles elimino?';
  $('bo-cuerpo').innerHTML = `<div class="varias">${L.map((x) => `<label class="check"><input type="checkbox" value="${x.id}">${ini(x.id, x.nombre || '?', 1)}<span>${esc(x.nombre || 'Sin nombre')}</span><b class="num">${esc(din(x.saldo ?? x.monto))}</b></label>`).join('')}</div><label class="check" style="margin-top:12px"><input type="checkbox" id="bo-pagos"> <span>Borrar también sus pagos y devolver ese dinero a como estaba</span></label>`;
  $('bo-ok').hidden = false; cuentaVarias(); $('dlg-borra').showModal(); $('dlg-borra').scrollTop = 0;
}
const marcadas = () => [...document.querySelectorAll('.varias :checked')].map((x) => x.value);
function cuentaVarias() { const n = marcadas().length; $('bo-ok').disabled = !n; $('bo-ok').textContent = n ? `Eliminar ${n}` : 'Elige cuáles'; }
function elimina(ids, conPagos) {
  const S = new Set(ids), N = ids.map(buscaB).filter(Boolean), de = (p) => S.has(p.deuda), t = (L, k) => L.filter(de).reduce((a, p) => a + (p[k] || 0), 0), v = conPagos ? t(E.pagos, 'resta') - t(E.recibos, 'suma') : 0;
  $('dlg-borra').close(); if (!N.length) return;
  const e = { ...E, fondo: Math.max(0, E.fondo + v) }; LISTAS_B.forEach((k) => { e[k] = E[k].filter((x) => !S.has(x.id)); });
  if (conPagos) { e.pagos = E.pagos.filter((p) => !de(p)); e.recibos = E.recibos.filter((p) => !de(p)); }
  cambiar(e, `${N.length === 1 ? `Eliminaste «${N[0].x.nombre || 'Sin nombre'}»` : `Eliminaste ${N.length}`}.${v ? ` ${din(Math.abs(v))} ${v > 0 ? 'vuelven a' : 'salen de'} tu dinero.` : ''}`);
}
function vDebo() {
  const yo = actual() !== 'medeben'; $('lado-d').hidden = !yo; $('lado-c').hidden = yo;
  document.querySelectorAll('.par a').forEach((a) => (a.hash === '#medeben') === !yo ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('d-varias').hidden = E.deudas.length + E.cuentas.length < 2; $('c-varias').hidden = E.cobros.length < 2;
  vCobros();
  const T = todo(), t = T.reduce((a, x) => a + x.monto, 0), h = hoyT(), hay = Object.keys(G5).filter((k) => T.some((x) => x.k === k)); if (!hay.includes(grupoD)) grupoD = '';
  cifra2($('d-tot'), t); const cu = M.resumen(E).cuotas;
  $('d-baj').textContent = T.length ? `${T.length === 1 ? 'Es una cosa' : `Son ${T.length} cosas`}, de lo más urgente a lo que puede esperar. Toca una para abrirla.${cu ? ` En cuotas pagas ${din(cu)} al mes.` : ''}` : 'Aquí van tus deudas con cualquiera y tus cuentas por pagar.';
  $('d-filtro').innerHTML = hay.length < 2 ? '' : [['', 'Todo'], ...hay.map((k) => [k, G5[k][0]])].map(([k, n]) => `<label><input type="radio" name="grupo-d" value="${k}"${k === grupoD ? ' checked' : ''}><span>${n}</span></label>`).join('');
  const abiertas = new Set([...document.querySelectorAll('#d-lista details[open]')].map((e) => e.dataset.id)), V = T.filter((x) => !grupoD || x.k === grupoD);
  const estado = (x) => x.fecha ? (x.d && x.toca < x.monto - .5 ? `Cuota de ${din(x.toca)}, ` : '') + (x.atr > 1 ? `${x.atr} atrasadas` : plazo(x.fecha)) : x.d && x.d.forma === 'cuotas' && !x.d.cuota ? 'Falta la cuota' : x.c ? 'Falta la fecha' : 'Cuando puedas';
  const fila = (x) => tarjeta({ id: x.id, abierta: abiertas.has(x.id), nombre: x.nombre, estado: estado(x).replace(/^./, (q) => q.toUpperCase()), mal: x.atr, monto: x.monto, ...(x.d ? avance(x.d) : {}), cuerpo: `${acciones(x.id, x.d ? 'editar' : 'editacuenta')}${x.d ? ficha(x.d) : `<p class="soft">Cuenta por pagar${x.c.repite === 'mes' ? ', cada mes' : ''}. Si no pagas: ${CLASES.find((c) => c[0] === x.c.clase)[1].toLowerCase()}.</p>${dobleCuenta(x.c)}`}<div class="op">${x.d ? `<button class="bt p" data-a="pago" data-d="${x.id}" data-t="interes">Pagué interés</button><button class="bt p" data-a="pago" data-d="${x.id}" data-t="otro">Pagué otro monto</button>` : botonPagar(x, 'p')}${negocia(x.id, x.toca, x.toca, x.fecha || h, '', !x.fecha)}</div>` });
  const fin = E.deudas.filter((d) => !d.saldo);
  $('d-lista').innerHTML = V.map(fila).join('') +
    (fin.length && !grupoD ? `<div class="dg"><h3>Terminadas</h3>${fin.map((d) => `<div class="dd"><b>${esc(nomD(d))}</b><button class="bt" data-a="quitar" data-l="deudas" data-i="${E.deudas.indexOf(d)}">Quitar de la lista</button></div>`).join('')}</div>` : '');
}
const dobleCuenta = (c) => c.repite === 'mes' && c.nombre && E.gastos.some((g) => g.monto && g.nombre.trim().toLowerCase() === c.nombre.trim().toLowerCase()) ? '<p class="mal">También está en tus gastos de «Dinero»: quítala de uno de los dos lados.</p>' : '';
const negocia = (id, monto, falta, fecha, c, tasa) => `<button class="bt ${c || ''}" data-a="negociar" data-d="${id}" data-m="${tasa ? 0 : monto}" data-t="${Math.max(0, Math.round(monto - falta))}" data-f="${fecha}">Mensaje para negociar</button>`;
/* Las cuotas que quedan de una deuda, con su total y su última fecha. */
function cuotasDe(d) { const c = M.cronograma(d, d.conf ? E.recibos : E.pagos, hoyT()), t = c.lista.reduce((a, x) => a + x.falta, 0), u = c.lista[c.lista.length - 1]; return { ...c, total: t, interes: Math.max(0, t - d.saldo), fin: u && u.fecha }; }
const cadaDe = (n) => { n = Math.min(365, Math.round(n)); return n === 1 ? 'dia' : n === 7 ? 'semana' : 'd' + Math.max(1, n || 30); }; // sin número todavía, uno cualquiera: no se guarda
const CADA = { mes: 'cada mes', quincena: 'cada quincena', semana: 'cada semana', dia: 'cada día' };
const cadaTxt = (c) => CADA[c] || (M.paso(c) ? `cada ${M.paso(c)} días` : CADA.mes);
const tasaTxt = (t) => t > 5e5 ? `${(+((Math.pow(1 + t / 100, 1 / 365) - 1) * 100).toFixed(1)).toLocaleString('en-US')}\u00a0% al día` : t > 300 ? `${(+(M.mensual(t) * 100).toFixed(1)).toLocaleString('en-US')}\u00a0% al mes` : `${(+t.toFixed(1)).toLocaleString('en-US')}\u00a0% al año`;
/* Si cambiaste desde cuándo cuentan las cuotas, la fecha de las que ya pagaste no se muestra. */
const deOtroCalendario = (p) => { const d = E.deudas.find((x) => x.id === p.deuda); return !!d && d.forma === 'cuotas' && p.mes < (d.cada === 'mes' ? d.alta.slice(0, 7) : d.ancla); };
const nomCuota = (k) => k.length > 7 ? local(k).getDate() + ' ' + nomMes(k) : nomMes(k);
/* Las cuotas ya pagadas enteras. Si la cuota cambió, vale la menor de las dos. */
function pagadas(d) {
  const s = {}, v = M.porVez(d); (d.conf ? E.recibos : E.pagos).forEach((p) => { if (p.deuda === d.id && p.mes) { const x = s[p.mes] = s[p.mes] || { mes: p.mes, t: 0, c: Math.min(p.cuota || v, v || p.cuota), dia: p.fecha }; x.t += p.monto; x.dia = p.fecha; } });
  return Object.values(s).filter((x) => x.t >= x.c - .5).sort((a, b) => a.mes.localeCompare(b.mes));
}
const hechas = (d) => pagadas(d).length + (d.previas || 0);
function resumeCuotas(d, c) {
  const n = c.lista.length, u = c.lista[n - 1], v = M.porVez(d), f = `el ${diaLargo(u.fecha)}`;
  return (n === 1 ? `Queda 1 cuota de ${din2(u.falta)}, ${f}.` : `Quedan ${n} cuotas de ${din2(v)}, ${cadaTxt(d.cada || 'mes')}${Math.abs(u.falta - v) >= 1 ? `; la última, de ${din(u.falta)},` : '. La última es'} ${f}.`) + ` En total ${d.conf ? 'te paga' : 'pagas'} ${din(c.total)}${c.interes >= 1 ? `, de eso ${din(c.interes)} es interés` : ''}.`;
}
const todas = new Set(), TOPE = 60, fCorta = (t) => { const f = local(t); return f.getDate() + ' ' + MES_C[f.getMonth()] + ' ' + f.getFullYear(); };
/* Lleva a la lista de cuotas de una deuda, ya abierta. */
let destino = '';
const bajaA = () => { const e = destino && document.querySelector(`#d-lista details[data-id="${destino}"], #c-lista details[data-id="${destino}"]`); if (e) { e.open = true; e.scrollIntoView({ block: 'start' }); } };
function muestraCuotas(id) {
  const mia = E.deudas.some((x) => x.id === id), t = mia ? 'debo' : 'medeben'; destino = id;
  if (mia) grupoD = ''; if (actual() !== t) location.hash = t; ver(); bajaA();
  setTimeout(() => { bajaA(); destino = ''; }, 250); // el cambio de sección sube la página; aquí vuelve a la lista
}
const CASILLA = '<i class="cas" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>';
/* La lista para marcar: toca una cuota cuando la pagues; tócala otra vez para quitarla. */
function listaCuotas(d, c) {
  const P = pagadas(d), L = c.acaba ? c.lista : c.lista.slice(0, 12), ya = P.length + (d.previas || 0), n = ya + L.length, ab = todas.has(d.id), de = c.acaba ? ` de ${n}` : '';
  const v = M.porVez(d), mensual = (d.cada || 'mes') === 'mes', dm = (f) => fCorta(f).replace(/ \d+$/, '');
  const fila = (si, k, sub, m, mes, mal, f) => `<button type="button" role="checkbox" aria-checked="${si}" data-a="marca" data-d="${d.id}" data-k="${mes}" data-m="${m}" aria-label="Cuota ${k}${de}, ${esc(din2(m))}, ${sub}"${mal ? ' class="mal"' : ''}><b>${k}</b><small>${si ? '✓ ' : ''}${dm(f)}</small>${Math.abs(m - v) >= .5 ? `<small>${esc(din2(m))}</small>` : ''}</button>`;
  // Las que pagaste antes de usar la app van primero, sin fecha.
  const antes = Array.from({ length: d.previas || 0 }, () => ({ mes: '', si: true, previa: true }));
  // En orden de fecha: marcar la 3 antes que la 2 no cambia los números.
  const T = antes.concat(P.map((x) => ({ ...x, si: true })), L).sort((a, b) => a.mes.localeCompare(b.mes));
  const F = T.map((x, i) => x.previa ? `<button type="button" role="checkbox" aria-checked="true" data-a="previa" data-d="${d.id}" aria-label="Cuota ${i + 1}${de}, pagada antes"><b>${i + 1}</b><small>✓ antes</small></button>` : x.si ? fila(true, i + 1, `Pagada ${fCorta(x.dia)}`, x.t, x.mes, false, x.dia) : fila(false, i + 1, `${x.dias < 0 ? 'Venció' : 'Vence'} ${fCorta(x.fecha)}${x.parcial ? ', lo que falta' : ''}`, x.falta, x.mes, x.dias < 0, x.fecha));
  const i0 = ab ? 0 : Math.max(0, T.findIndex((x) => !x.si) - 1), ini = ab || F.length <= TOPE ? 0 : i0, fin = ab || F.length <= TOPE ? F.length : i0 + TOPE,
    // Las pagadas del comienzo van juntas: su fecha de vencimiento ya no dice nada, y puede ser de un calendario anterior.
    lib = T.findIndex((x) => !x.si), grupo = (i) => lib < 0 || i < lib ? 'Ya pagadas' : mensual ? T[i].mes.slice(0, 4) : nomMes(T[i].mes.slice(0, 7)), pg = P.reduce((a, x) => a + x.t, 0) + (d.previo || 0);
  return `<div class="marcas"><p class="lleva"><b>${ya}${de} ${ya === 1 && !de ? 'cuota pagada' : 'cuotas pagadas'}</b><span>${ya ? `${d.conf ? 'Te pagó' : 'Pagaste'} ${esc(din2(pg))}. ` : ''}${d.conf ? 'Te debe' : 'Te falta'} ${esc(din2(d.saldo))}</span></p><div class="bar"><i style="width:${n ? ya / n * 100 : 0}%"></i></div>${!d.previas && P.length < 3 ? `<button type="button" class="bt" data-a="yapague" data-d="${d.id}">${d.conf ? 'Ya me había pagado algunas' : 'Ya había pagado algunas'}</button>` : ''}<h4>Cada cuota es de ${esc(din2(v))}. Toca la que ${d.conf ? 'te paguen' : 'pagues'}.</h4><div class="rejilla">${F.slice(ini, fin).map((x, i) => (i && grupo(ini + i) === grupo(ini + i - 1) ? '' : `<h5>${grupo(ini + i)}</h5>`) + x).join('')}</div>${F.length > TOPE ? `<button type="button" class="bt" data-a="todas" data-d="${d.id}">${ab ? 'Ver menos' : `Ver las ${F.length} cuotas`}</button>` : ''}</div>`;
}
/* Arriba de cada deuda: la cuota que sigue, con su botón, y cuánto antes terminas si subes la cuota. */
function sigueD(d, c) {
  const p = M.pendientes(d, E.pagos, hoyT())[0]; if (!c || !p) return '';
  const k = hechas(d) + 1, paso = Math.max(5, Math.round(M.porVez(d) * .2 / 10) * 10), q = c.acaba && c.lista.length > 2 ? M.cronograma({ ...d, cuota: d.cuota + M.porMes(d.cada) * paso, pago: d.pago ? d.pago + paso : d.pago }, E.pagos, hoyT()) : null, u = q && q.acaba && q.lista[q.lista.length - 1], g = u ? mesesDe(u.fecha, c.fin) : 0;
  return `<div class="sigue"><small>Cuota ${k}</small><b>${esc(din2(p.falta))} ${p.fecha < hoyT() ? `venció el ${diaLargo(p.fecha)}` : p.fecha === hoyT() ? 'hoy' : `el ${diaLargo(p.fecha)}`}</b><button class="bt p" data-a="pague" data-d="${d.id}">Ya la pagué</button></div>` +
    (g > 0 ? `<p class="masm"><b>Si pagas ${esc(din(paso))} más ${cadaTxt(d.cada || 'mes')}</b>Terminas ${dura(g)} antes.</p>` : '');
}
function ficha(d) {
  const cu = d.forma === 'cuotas' && d.cuota, c = cu && cuotasDe(d), i = d.saldo * M.mensual(d.tasa);
  const e = !cu ? d.tasa ? `Crece ${din(i)} al mes por interés.` : '' : c.acaba ? resumeCuotas(d, c) : `No termina: el interés es de ${din(i)} al mes y la cuota casi no baja la deuda. Toca «Editar» y revisa la cuota y el interés.`;
  const O = E.pagos.filter((p) => p.deuda === d.id && !p.mes).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return `<p class="soft">${tipoDe(d)[1]}. ${d.tasa ? `Interés de ${tasaTxt(d.tasa)}` : 'Sin interés'}.</p>${cu ? sigueD(d, c) : ''}${alDia(d, M.pendientes(d, E.pagos, hoyT()))}${e ? `<p${cu && !c.acaba ? ' class="mal"' : ''}>${esc(e)}</p>` : ''}${cu ? listaCuotas(d, c) : ''}` +
    (O.length ? `<div class="marcas"><h4>Interés y otros pagos</h4>${O.slice(0, 6).map((p) => `<button type="button" role="checkbox" aria-checked="true" data-a="borrapago" data-p="${p.id}">${CASILLA}<span>${p.solo ? 'Interés' : 'Pago a la deuda'}<small>${diaLargo(p.fecha)}</small></span><b class="num">${esc(din2(p.monto))}</b></button>`).join('')}</div>` : '') + (d.nota ? `<p>Acuerdo: ${esc(d.nota)}</p>` : '');
}

/* --- Anotar rápido --- */
let movT = 'gasto', editaC = '';
function abreMov(t) { movT = t; $('dlg-mov').dataset.c = t === 'gasto' ? 'cobre' : 'verde'; $('f-mov').reset(); $('mv-tit').textContent = t === 'gasto' ? '¿Cuánto gastaste?' : '¿Cuánto te entró?'; $('mv-que').textContent = t === 'gasto' ? 'En qué (opcional)' : 'De dónde (opcional)'; notaMov(); $('dlg-mov').showModal(); $('mv-monto').focus(); }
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
  $('s-prob').checked = E.probable; $('s-piso').placeholder = Math.round(reserva() / (vale($('s-piso').mon) || 1)); $('s-planes').hidden = $('s-pasos').hidden = !(hay && conDinero()); $('s-din').hidden = !hay;
  if (!hay || !conDinero()) { $('s-sobre').textContent = ''; $('s-tit').textContent = hay ? 'Dime con cuánto cuentas' : 'Anota lo que debes y armo tu plan'; $('s-baj').textContent = hay ? 'Pon aquí lo que tienes hoy, y en Dinero lo que te entra cada mes.' : 'Usa el botón de anotar: sirve cualquier deuda o cuenta por pagar.'; return; }
  const { A, p } = plan(), F = A.falta, r = M.resumen(E), dd = (a) => a.dia <= 30, v = new Set();
  const vence = s(p.acciones.filter((a) => dd(a) && (a.tipo === 'pagar' || a.tipo === 'falta') && !v.has(a.id + a.vence) && v.add(a.id + a.vence)).map((a) => a.monto)), entra = s(p.acciones.filter((a) => dd(a) && a.tipo === 'entra').map((a) => a.monto));
  $('s-sobre').textContent = `En 30 días entran ${din(entra)} y vencen ${din(vence)}`;
  $('s-tit').textContent = F.monto ? `Te faltan ${din(F.monto)}` : p.fin === null ? 'Alcanza este mes, pero la deuda no baja' : p.fin === 0 ? 'Puedes terminar con todo hoy' : r.deuda ? `Sin deudas en ${mesLargo(p.fechaFin)}` : 'Alcanza para todas tus cuentas';
  $('s-baj').textContent = F.monto ? `El hueco empieza ${F.fecha <= h ? 'hoy' : 'el ' + diaLargo(F.fecha)}. Abajo tienes qué pagar primero, qué puede esperar y de dónde sacar lo que falta.` : p.margen < 0 ? `Cuidado: en un mes normal salen ${din(-p.margen)} más de lo que entra. Lo que tienes ahora lo tapa, pero se va gastando.` : 'Alcanza para cada pago en su fecha y lo que sobra adelanta tus deudas.';
  $('s-por').textContent = POR[A.motivo]();
  $('s-ops').innerHTML = A.planes.map((x) => `<label><input type="radio" name="modo-s" value="${x.modo}"${x === p ? ' checked' : ''}><b>${MODOS[x.modo][0]}</b>${x.modo === A.mejor ? '<em>La que te recomiendo</em>' : ''}<strong>${!r.deuda ? 'Sin deudas' : x.fin === null ? 'No termina así' : x.fin === 0 ? 'Terminas hoy' : mesLargo(x.fechaFin)}</strong><small>${x.interes === null || !r.deuda ? '' : esc(din(x.interes)) + ' de interés. '}Lo mínimo que tendrás en mano: ${esc(din(x.minimo))}.</small><small style="margin-top:8px">${MODOS[x.modo][1]}</small></label>`).join('');
  const pro = E.posibles.filter((x) => x.tipo === 'probable' && x.monto > 0 && (!x.fecha || x.fecha > h)).concat(cobrosDudosos()), pS = s(pro.map((x) => x.monto));
  $('s-probl').hidden = !pro.length; $('s-probt').textContent = `Contar también con ${din(pS)} que podría conseguir`;
  pasos(p); saca(p, F, pro);
  const f0 = local(h), dia = (i) => { const f = new Date(f0.getFullYear(), f0.getMonth(), f0.getDate() + i); return f.getDate() + ' ' + MES_C[f.getMonth()]; };
  grafico($('s-fig'), null, p.serie, '', 'Tendrías', 'Dinero que tendrías en mano cada día durante los próximos 60 días', { eje: (i) => i ? dia(i) : 'Hoy', tip: (i) => i ? dia(i) : 'Hoy' });
}
const mesLargo = (t) => { const f = local(t); return MES_L[f.getMonth()] + ' de ' + f.getFullYear(); };
let todoPlan = false;
function pasos(p) {
  $('s-pbaj').textContent = mas ? `Prueba con ${din(mas)} más. Borra esa cifra para volver a tu plan real.` : 'Los próximos 45 días, en orden. Marca lo que vayas haciendo y rehago el plan.';
  const L = p.acciones.filter((a) => a.dia <= 45);
  $('s-lista').innerHTML = (L[0] && !L[0].dia ? '' : '<li><h3>Hoy</h3><p>No pagues nada todavía.</p></li>') + lineas(p, L);
  const n = $('s-lista').children.length; $('s-lista').classList.toggle('corto', !todoPlan); $('s-vermas').hidden = n < 5; $('s-vermas').textContent = todoPlan ? 'Ver menos' : 'Ver los 45 días';
}
/* Las cuotas iguales van en una sola línea: las atrasadas de una deuda, o una que se paga cada día. */
function junta(lista) {
  const R = [], U = {};
  lista.forEach((a) => {
    const k = [a.tipo, a.clase, a.id].join(), g = a.tipo === 'pagar' || a.tipo === 'falta' ? U[k] : null, d = g && E.deudas.find((x) => x.id === a.id);
    if (g && (a.fecha === g.fecha && a.fecha === g.hasta || g.dia && d && d.cada === 'dia' && M.dias(g.hasta, a.fecha) <= 1)) { const hay = Math.max(g.monto - (g.falta || 0), a.monto - (a.falta || 0)); g.n++; g.monto += a.monto; g.falta = a.tipo === 'falta' ? g.monto - hay : 0; g.hasta = a.fecha; return; }
    R.push(U[k] = { ...a, n: 1, uno: a.monto, hasta: a.fecha });
  });
  return R;
}
function lineas(p, lista0) {
  const lista = junta(lista0);
  const dias = [...new Set(lista.map((a) => a.fecha))], libre = !mas;
  const cuerpo = (a) => {
    const n = `«${esc(a.nombre)}»`, d = a.clase === 'deuda' && E.deudas.find((x) => x.id === a.id), m = esc(din(a.monto));
    if (a.tipo === 'entra') return `<p>Entran <b>${m}</b> de ${n}</p>`;
    if (a.tipo === 'falta') return `<p><b class="mal">No alcanza para ${a.n > 1 ? `${a.n} cuotas de ` : ''}${n}</b><small>Son ${m}${a.hasta > a.fecha ? `, hasta el ${diaLargo(a.hasta)},` : a.vence < a.fecha ? `, ${a.n > 1 ? 'la primera ' : ''}venció el ${diaLargo(a.vence)},` : ''} y faltan ${esc(din(a.falta))}. ${a.prio === 3 ? 'Es lo que mejor puede esperar.' : a.prio === 1 ? 'Es lo más urgente: consíguelo antes que nada.' : a.vence < a.fecha ? 'Habla hoy mismo: cada día suma mora.' : 'Avisa antes de que venza, no después.'}</small></p><button class="bt" data-a="negociar" data-d="${a.id}" data-m="${a.monto}" data-t="${Math.max(0, Math.round(a.monto - a.falta))}" data-f="${a.fecha}">Mensaje para negociar</button>`;
    const porque = a.tipo === 'extra' ? (p.modo === 'cuotas' && d.cuota ? `Te libera ${din(d.cuota)} al mes cuando la cierres.` : d.tasa ? `Cobra ${tasaTxt(d.tasa)}, la que más de las que quedan.` : 'No cobra interés, pero ya no queda otra más cara.') : a.hasta > a.fecha ? `Una cuota cada día hasta el ${diaLargo(a.hasta)}: ${din(a.monto)} en total.` : a.tarde ? a.n > 1 ? `Son ${a.n} cuotas atrasadas: ponte al día con esto.` : 'Está atrasada: ponte al día con esto.' : a.prio === 1 ? 'Va primero: si no pagas, te lo cortan o lo pierdes.' : a.prio === 3 ? 'Puede esperar, pero te alcanza.' : '';
    const btn = libre && a.dia <= (a.tipo === 'extra' ? 0 : 7) ? `<button class="bt" data-a="hecho" data-c="${a.clase}" data-t="${a.tipo}" data-d="${a.id}" data-m="${a.hasta > a.fecha ? a.uno : a.monto}">Ya ${a.hasta > a.fecha ? `pagué ${esc(din(a.uno))}` : 'lo pagué'}</button>` : '';
    return `<p>${a.tipo === 'extra' ? a.liquida ? `Termina ${n} con <b>${m}</b>` : `Adelanta <b>${m}</b> a ${n}` : `Paga <b>${a.hasta > a.fecha ? esc(din(a.uno)) + '</b> cada día' : m + '</b>'} de ${n}`}${porque ? `<small>${esc(porque)}</small>` : ''}</p>${btn}`;
  };
  const hoyS = hoyT();
  return dias.map((f) => `<li><h3>${f === hoyS ? 'Hoy' : diaLargo(f).replace(/ de \d+$/, '')}</h3>${lista.filter((a) => a.fecha === f).map((a) => `<div class="paso">${a.tipo === 'entra' ? '' : ini(a.id, a.nombre, 1)}${cuerpo(a)}</div>`).join('')}</li>`).join('');
}
/* De dónde sacar lo que falta o, si no falta, cómo mejorar el plan. */
function saca(p, F, pro) {
  const L = [], h = hoyT(), gustos = E.gastos.filter((g) => g.tipo === 'gusto' && g.monto > 0), gS = gustos.reduce((a, g) => a + g.monto, 0);
  const caras = E.deudas.filter((d) => d.saldo > 0 && d.tasa >= 40).sort((a, b) => b.saldo * b.tasa - a.saldo * a.tasa), cara = caras[0];
  const base = consejo.planes.find((x) => x.modo === p.modo);
  if (F.monto) {
    if (!E.probable) pro.forEach((x) => { const q = M.conseguir({ ...E, posibles: [{ ...x, tipo: 'seguro' }, ...E.posibles.filter((y) => y.tipo === 'seguro')], cobros: E.cobros.filter((y) => y.conf === 'seguro') }, h, { ...opciones(), modo: 'caja' }).monto; if (q < F.monto) L.push([x.cobro ? esc(x.nombre) : `Consigue «${esc(x.nombre || 'dinero extra')}»`, `Son ${esc(din(x.monto))}. ${q ? `Lo que falta baja a ${esc(din(q))}` : 'Con eso cierras el hueco'}${x.fecha ? `, si llega el ${diaLargo(x.fecha)}` : ''}.`]); });
    if (gS) L.push([`Frena los gustos este mes`, `${gustos.slice(0, 3).map((g) => `«${esc(g.nombre || 'Sin nombre')}»`).join(', ')}: hasta ${esc(din(gS))} al mes.`]);
    const v = new Set(); F.faltas.filter((f) => f.id && !v.has(f.id) && v.add(f.id)).slice(0, 3).forEach((f) => { const d = E.deudas.find((x) => x.id === f.id); L.push([f.prio === 3 ? `Pide esperar con «${esc(f.nombre)}»` : `Negocia «${esc(f.nombre)}» ${f.fecha <= h ? 'hoy mismo' : 'antes del ' + diaLargo(f.fecha)}`, `${consejoTrato(d)}<br><button class="bt" data-a="negociar" data-d="${f.id}" data-m="${f.monto}" data-t="${Math.max(0, Math.round(f.monto - f.falta))}" data-f="${f.fecha}">Mensaje para negociar</button>`]); });
    L.push(['No lo tapes con otro préstamo caro', cara ? `«${esc(nomD(cara))}» ya te cobra ${tasaTxt(cara.tasa)}. Un préstamo nuevo solo sirve si cobra bastante menos y no alarga el problema.` : 'Pedir para pagar solo mueve el hueco al mes siguiente, y con interés.']);
  } else {
    if (!E.probable && pro.length) { const q = M.estrategia(E, h, { ...opciones(), modo: p.modo, probable: true }), g = (base.interes || 0) - (q.interes || 0);
      if (q.fin !== null && (base.fin === null || q.fin < base.fin - 15)) L.push(['Consigue el dinero extra', `Con lo que podrías conseguir terminas en ${mesLargo(q.fechaFin)}${base.fin !== null && g >= 1 ? ` y te ahorras ${esc(din(g))} de interés` : ''}.`]); }
    if (cara) { const q = M.estrategia({ ...E, deudas: E.deudas.map((d) => d === cara ? { ...d, tasa: d.tasa / 2 } : d) }, h, { ...opciones(), modo: p.modo }), g = base.interes === null ? 0 : base.interes - (q.interes || 0);
      L.push([`Renegocia «${esc(nomD(cara))}»`, `Te cobra ${tasaTxt(cara.tasa)}. ${g >= 1 ? `Si logras la mitad, te ahorras ${esc(din(g))}. ` : ''}${tipoDe(cara)[2] === 'banco' ? 'Pide cotización en otra entidad: a veces compran la deuda con menos interés.' : 'Ofrece pagar una parte ahora a cambio de menos interés.'}<br><button class="bt" data-a="negociar" data-d="${cara.id}" data-m="0" data-t="0">Mensaje para negociar</button>`]); }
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
const mensaje = (...a) => enBase(() => mensaje0(...a)); // en tu moneda, no en la que estés mirando
function mensaje0(id, monto, tengo, fecha) {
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
  cambiar({ ...E, fondo: Math.max(0, E.fondo - c.monto), cuentas: sig ? E.cuentas.map((x) => x === c ? { ...x, monto: x.lleno || x.monto, lleno: 0, fecha: sig } : x) : E.cuentas.filter((x) => x !== c),
    pagos: E.pagos.concat({ id: uid(), deuda: c.id, nombre: c.nombre, fecha: hoyT(), monto: c.monto, cuota: 0, mes: '', cuenta: true, cerrado: true, interes: null, capital: null }) }, `Pagaste «${c.nombre || 'la cuenta'}». Te quedan ${din(Math.max(0, E.fondo - c.monto))} en mano.`);
}
/* --- Metas --- */
function vMetas() {
  const h = M.ruta(enOrden(), 0).filter((x) => x.id === 'meta'), r = M.resumen(E), tarde = retrasadas();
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
    const v = M.compra(enOrden(), c), ra = [];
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
    ['¿Ahorro o pago deudas?', !cara ? 'No tienes deudas: todo lo libre va a tu fondo y a tus metas.' : modoAhora() === 'caja' ? `Tu estrategia es ir sobre seguro: primero un mes de colchón (${din(r.basico)})${r.cobertura >= 1 ? ', que ya tienes,' : ''} y después todo a tus deudas.` : `Primero tus deudas, como en tu plan, sin bajar de ${din(plan().p.piso)} en mano. ${cara.tasa >= M.TASA_CARA ? `Pagar «${cara.nombre}», que cobra ${tasaTxt(cara.tasa)}, equivale a ganar ese interés sin riesgo. ` : ''}Al terminar, esas cuotas pasan a tu fondo.`],
    ['¿Cuánto debo tener para emergencias?', `${din(r.basico * r.mesesFondo)}: ${r.mesesFondo} meses de lo necesario y las cuotas. ${E.variable ? 'Son seis porque tus ingresos cambian.' : 'Con ingresos que cambian cada mes serían seis.'} Hoy tienes ${din(E.fondo)}.`],
    ['¿Qué cuota nueva aguanto?', r.sobra <= 0 ? 'Ninguna por ahora: no te queda dinero libre.' : (() => { const m = Math.max(0, Math.min(r.sobra - .1 * r.ingreso, .35 * r.ingreso - r.cuotas)); return m > 0 ? `Hasta ${din(m)} al mes. Así todas tus cuotas no pasan de 35 % de lo que ganas y te sigue quedando un 10 % libre.` : 'Ninguna que sea prudente: pasarías de 35 % en cuotas o te quedarías con menos de un 10 % libre.'; })()],
    ['¿Cuándo empiezo a invertir?', r.vivas.some((d) => d.tasa >= M.TASA_CARA) || r.cobertura < r.mesesFondo ? 'Cuando tengas el fondo completo y ninguna deuda cara. Invertir antes te obliga a vender en mal momento si surge algo.' : 'Ya puedes, con dinero que no necesites en cinco años. Diversifica, compara comisiones y desconfía de quien prometa ganancias fijas altas.'],
    ['¿Y si me quedo sin ingresos?', r.basico ? `Tus ahorros cubren ${meses1(r.cobertura)} pagando lo necesario y las cuotas, sin gustos.` : 'Anota tus gastos y te lo calculo.']
  ];
  $('preg').innerHTML = Q.map(([q, a], i) => `<details${(abierto.length ? abierto[i] : !i) ? ' open' : ''}><summary>${q}</summary><p>${esc(a)}</p></details>`).join('');
}

/* Corregir el saldo cierra los pagos anteriores: ya están dentro de la cifra nueva. */
function fijar(d, saldo, L = E.pagos) {
  const det = M.libro(d, L).detalle;
  L.forEach((p) => { if (det[p.id]) { p.cerrado = true; p.interes = det[p.id].interes; p.capital = det[p.id].capital; } });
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

const totales = (L, texto) => { const T = L.filter((x) => (x.saldo ?? x.monto) > 0); return T.length > 1 ? ` ${texto} ${din(T.reduce((a, x) => a + (x.saldo ?? x.monto), 0))}.` : ''; };
const qued = (d) => { const c = d.forma === 'cuotas' && d.cuota ? cuotasDe(d) : null; return c && c.acaba ? ` y ${c.lista.length === 1 ? 'te queda 1 cuota' : `te quedan ${c.lista.length} cuotas`}` : ''; };
/* Marcar y desmarcar una cuota de la lista. */
function marcaCuota(id, mes, monto, ya) {
  const c = E.cobros.find((x) => x.id === id);
  if (c) return ya ? quitaRecibos((p) => p.deuda === id && p.mes === mes, 'Cuota desmarcada.') : cobrar(id, Math.min(Math.round(monto * 100) / 100, c.saldo), hoyT(), true, { mes });
  if (!ya) return anotar(id, Math.min(Math.round(monto * 100) / 100, E.deudas.find((x) => x.id === id).saldo), hoyT(), 'cuota', true, mes);
  quitaPagos((p) => p.deuda === id && p.mes === mes, 'Cuota desmarcada.');
}
/* Al quitar un pago vuelve a tu dinero lo que se había restado. */
function quitaPagos(f, texto) {
  const L = E.pagos.filter(f), v = L.reduce((a, p) => a + (p.resta || 0), 0);
  cambiar({ ...E, fondo: E.fondo + v, pagos: E.pagos.filter((p) => !f(p)) }, `${texto} ${L.every((p) => p.cerrado) ? 'Tu saldo no cambia.' : 'Tu saldo vuelve a subir.'}${v ? ` ${din(v)} vuelven a tu dinero.` : ''}`);
}
function anotar(id, monto, fecha, tipo, resta = true, mes = '') {
  const d = E.deudas.find((x) => x.id === id), viejo = fecha < d.desde, nuevos = [];
  const base = { deuda: id, nombre: d.nombre, fecha, cuota: M.porVez(d) };
  if (viejo) nuevos.push({ ...base, id: uid(), monto, mes: '', cerrado: true, interes: null, capital: null });
  else if (tipo === 'interes') nuevos.push({ ...base, id: uid(), monto, mes: '', solo: true });
  else if (tipo === 'extra') nuevos.push({ ...base, id: uid(), monto, mes: '' });
  else if (mes) nuevos.push({ ...base, id: uid(), monto, mes });
  else M.reparte(d, E.pagos, hoyT(), monto).forEach((x) => nuevos.push({ ...base, id: uid(), monto: x.monto, mes: x.mes }));
  if (resta) { let hay = E.fondo; nuevos.forEach((p) => { p.resta = Math.min(hay, p.monto); hay -= p.resta; }); }
  recien = nuevos[nuevos.length - 1].id;
  cambiar({ ...E, fondo: resta ? Math.max(0, E.fondo - monto) : E.fondo, pagos: E.pagos.concat(nuevos) }, '');
  const y = E.deudas.find((x) => x.id === id), t = detalles(), s = (k) => nuevos.reduce((a, p) => a + (t[p.id][k] || 0), 0);
  const otra = objetivo();
  avisa(viejo ? 'Guardado en el historial. No resta del saldo, porque es anterior a la cifra que anotaste.'
    : !y.saldo ? `¡Terminaste «${nomD(y)}»!` + (otra && y.cuota ? ` Sus ${din(y.cuota)} al mes ahora pueden ir a «${nomD(otra)}».` : otra ? '' : ' Ya no debes nada.')
    : `Pago de ${din(monto)} anotado${s('interes') >= 1 ? ` (${din(s('interes'))} fueron a interés)` : ''}. A «${nomD(y)}» le debes ${din(y.saldo)}${qued(y)}.${totales([...E.deudas, ...E.cuentas], 'En total debes')}`, true);
  setTimeout(() => { recien = ''; }, 900);
  if (!viejo && !y.saldo && d.saldo > 0) fiesta(y);
}
const objetivo = () => E.deudas.filter((d) => d.saldo > 0).sort((a, b) => b.tasa - a.tasa || a.saldo - b.saldo)[0];

/* --- Pagos --- */
let calMes = '', calDia = '', filtro = '';
function sucesos(mes) {
  const s = {}, pon = (f, x) => { if (f.startsWith(mes)) (s[f] = s[f] || []).push(x); };
  E.pagos.forEach((p) => pon(p.fecha, { tipo: 'p', nombre: p.nombre, monto: p.monto }));
  E.deudas.forEach((d) => {
    const L = d.forma === 'cuotas' ? M.cronograma(d, E.pagos, hoyT()).lista : M.pendientes(d, E.pagos, hoyT());
    L.forEach((p) => pon(p.fecha, { tipo: p.estado === 'atrasado' ? 't' : 'v', nombre: d.nombre, monto: p.falta, d: d.id }));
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
  $('q-avi').hidden = !Nube.hay; $('q-ics').hidden = window.self !== window.top || !(todosPend().length || E.cuentas.some((c) => c.fecha && c.monto));
  if (!calMes) calMes = h.slice(0, 7);
  const f = local(calMes), n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), hueco = (f.getDay() + 6) % 7, su = sucesos(calMes);
  const ti = MES_L[f.getMonth()] + ' ' + f.getFullYear();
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
    return `<div class="pg"><b>${ini(p.deuda, p.nombre || '?', 1)} ${esc(p.nombre || 'Sin nombre')}</b><b class="num">${esc(din(p.monto))}</b><small>${diaLargo(p.fecha)}. ${p.cuenta ? 'Cuenta por pagar' : p.mes ? deOtroCalendario(p) ? 'Cuota' : (p.mes.length > 7 ? 'Cuota del ' : 'Cuota de ') + nomCuota(p.mes) : p.solo ? 'Solo interés' : 'Pago a la deuda'}${p.cuenta ? '' : q.interes == null ? ', anterior al saldo anotado' : `. ${esc(din(q.capital))} a la deuda, ${esc(din(q.interes))} de interés`}.</small><button class="x" data-a="borrapago" data-p="${p.id}" aria-label="Borrar pago de ${esc(din(p.monto))}">${X}</button></div>`;
  }).join('') || '<p class="vacio">Aquí verás cada pago que anotes.</p>';
}
/* Un archivo de calendario: el celular avisa aunque la app esté cerrada. */
function avisos() {
  const lim = (s) => String(s).replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' '), pl = (f) => f.replace(/-/g, ''), sello = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const al = (d, tr) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pagar ' + lim(nomD(d)), 'TRIGGER:' + tr, 'END:VALARM'];
  const evento = (d, f, monto, dd, n, regla) => {
    const dia = !dd || dd === 31 ? 'BYMONTHDAY=-1' : dd > 28 ? 'BYMONTHDAY=' + Array.from({ length: dd - 27 }, (_, i) => 28 + i).join(',') + ';BYSETPOS=-1' : 'BYMONTHDAY=' + dd;
    return ['BEGIN:VEVENT', `UID:${d.id}@consejero`, 'DTSTAMP:' + sello, 'DTSTART;VALUE=DATE:' + pl(f), ...(n > 1 ? [`RRULE:${regla || 'FREQ=MONTHLY'};COUNT=${n}${regla ? '' : ';' + dia}`] : []), `SUMMARY:Pagar ${lim(nomD(d))}: ${lim(din(monto))}`, ...al(d, '-PT15H'), ...al(d, 'PT9H'), 'END:VEVENT'].join('\r\n');
  };
  const unico = (d, f, m) => evento(d, f, m, 0, 1);
  const ev = E.deudas.flatMap((d) => {
    if (d.saldo > 0 && d.forma === 'fecha' && d.fecha >= hoyT()) return unico(d, d.fecha, d.saldo);
    const l = d.forma === 'cuotas' ? M.cronograma(d, E.pagos, hoyT()).lista.filter((x) => x.dias >= 0) : []; if (!l.length) return '';
    if (d.cada === 'quincena') return l.slice(0, 24).map((x) => unico({ ...d, id: d.id + '-' + x.mes }, x.fecha, x.falta));
    return evento(d, l[0].fecha, l.length > 1 ? M.porVez(d) : l[0].falta, d.dia, Math.min(l.length, 400), M.paso(d.cada) ? `FREQ=DAILY;INTERVAL=${M.paso(d.cada)}` : '');
  }).concat(E.cuentas.filter((c) => c.monto && c.fecha >= hoyT()).map((c) => evento(c, c.fecha, c.monto, c.dia, c.repite === 'mes' ? 60 : 1))).filter(Boolean);
  const u = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CrediCero//ES', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n'], { type: 'text/calendar' }));
  const l = document.createElement('a'); l.href = u; l.download = 'pagos.ics'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  avisa('Abre el archivo pagos.ics y acepta agregarlo. Te avisará el día antes y el mismo día.');
}

/* --- Lo que me deben ---
   Es el mismo cálculo de las deudas, visto del otro lado. */
const nomC = (c) => c.nombre || 'Sin nombre';
const tocaC = (c) => M.pendientes(c, E.recibos, hoyT());
const plazoC = (p) => p.dias < 0 ? `debió pagarte ${p.dias === -1 ? 'ayer' : `hace ${-p.dias} días`}` : p.dias === 0 ? 'te paga hoy' : p.dias === 1 ? 'te paga mañana' : p.dias <= 14 ? `te paga en ${p.dias} días` : `te paga el ${diaLargo(p.fecha)}`;
const cobrosDudosos = () => E.cobros.filter((c) => c.saldo > 0 && c.conf === 'probable').flatMap((c) => tocaC(c).filter((p) => p.dias > 0).map((p) => ({ cobro: true, nombre: 'Cobrarle a ' + nomC(c), monto: p.falta, fecha: p.fecha })));
const botonCobro = (c, p, dentro) => (c.forma === 'cuotas' && dentro ? `<button class="bt p" data-a="recibo" data-t="interes" data-d="${c.id}">Me pagó interés</button><button class="bt p" data-a="recibo" data-t="otro" data-d="${c.id}">Me pagó otro monto</button>`
  : p ? `<button class="bt p" data-a="mepago" data-d="${c.id}">Ya me pagó ${esc(din(p.falta))}</button><button class="bt" data-a="recibo" data-d="${c.id}">Otro monto</button>${c.forma === 'cuotas' ? `<button class="bt" data-a="lista" data-d="${c.id}">Marcar cuotas</button>` : ''}`
    : `<button class="bt p" data-a="recibo" data-d="${c.id}">Me pagó algo</button>`) + `<button class="bt" data-a="cobrale" data-d="${c.id}">Mensaje para cobrarle</button>`;
function cobrosHoy() {
  const L = E.cobros.filter((c) => c.saldo > 0).map((c) => [c, tocaC(c)[0]]).filter(([, p]) => p && p.dias <= 1).sort((a, b) => a[1].dias - b[1].dias);
  return L.slice(0, 3).map(([c, p]) => `<div class="fi">${ini(c.id, nomC(c))}<p><b>${esc(nomC(c))}: ${esc(din(p.falta))}</b><small>${plazoC(p)[0].toUpperCase() + esc(plazoC(p).slice(1))}.</small></p><div class="op">${botonCobro(c, p)}</div></div>`).join('') + (L.length > 3 ? `<p class="baj">Y ${L.length - 3} más en «Me deben».</p>` : '');
}
function vCobros() {
  const V = E.cobros.filter((c) => c.saldo > 0).map((c) => [c, tocaC(c)]).sort((a, b) => ((a[1][0] || {}).fecha || '9').localeCompare((b[1][0] || {}).fecha || '9')), F = E.cobros.filter((c) => !c.saldo);
  const ab = new Set([...document.querySelectorAll('#c-lista details[open]')].map((x) => x.dataset.id));
  cifra2($('c-tot'), V.reduce((a, [c]) => a + c.saldo, 0));
  $('c-baj').textContent = V.length ? 'Lo seguro ya cuenta en tu plan, en su fecha. Lo que no es seguro, no.' : 'Si prestaste dinero o te deben un trabajo, anótalo. Te aviso cuándo toca cobrar y te doy el mensaje listo.';
  $('c-lista').innerHTML = V.map(([c, P]) => {
    const p = P[0], atr = P.filter((x) => x.dias < 0), ya = E.recibos.filter((x) => x.deuda === c.id), q = c.forma === 'cuotas' ? cuotasDe(c) : null;
    const estado = !p ? 'Cuando pueda' : (p.falta < c.saldo - .5 ? `Cuota de ${din(p.falta)}, ` : '') + (atr.length > 1 ? `${atr.length} atrasadas` : plazoC(p));
    return tarjeta({ id: c.id, abierta: ab.has(c.id), nombre: nomC(c), estado: estado[0].toUpperCase() + estado.slice(1), mal: atr.length, monto: c.saldo, ...avance(c), cuerpo: `${acciones(c.id, 'editacobro')}<p class="soft">${c.conf === 'seguro' ? 'Pago seguro' : 'No es seguro que pague'}${c.tasa ? `. Le cobras ${tasaTxt(c.tasa)}` : ''}. ${ya.length ? `Ya te pagó ${esc(din(ya.reduce((a, x) => a + x.monto, 0)))}.` : 'Todavía no te paga nada.'}</p>${alDia(c, P)}${q && q.acaba ? `<p>${esc(resumeCuotas(c, q))}</p>` : ''}${c.nota ? `<p>Acuerdo: ${esc(c.nota)}</p>` : ''}${q && c.cuota ? listaCuotas(c, q) : ''}${otrosCobros(c, ya)}<div class="op">${botonCobro(c, p, true)}</div>` });
  }).join('') + F.map((c) => `<div class="dd"><b>${esc(nomC(c))}: ya te pagó todo</b><button class="bt" data-a="quitar" data-l="cobros" data-i="${E.cobros.indexOf(c)}">Quitar de la lista</button></div>`).join('');
}
function cobrar(id, monto, fecha, suma, { mes = '', solo = false } = {}) {
  const c = E.cobros.find((x) => x.id === id), base = { deuda: id, nombre: c.nombre, fecha, cuota: M.porVez(c) }, viejo = fecha < c.desde;
  const R = viejo ? [{ monto, mes: '', cerrado: true }] : solo ? [{ monto, mes: '', solo }] : mes ? [{ monto, mes }] : c.forma === 'libre' ? [{ monto, mes: '' }] : M.reparte(c, E.recibos, hoyT(), monto);
  cambiar({ ...E, fondo: suma ? E.fondo + monto : E.fondo, recibos: E.recibos.concat(R.map((x) => ({ ...base, id: uid(), monto: x.monto, mes: x.mes, cerrado: !!x.cerrado, solo: !!x.solo, suma: suma ? x.monto : 0 }))) }, '');
  const y = E.cobros.find((x) => x.id === id), k = y.forma === 'cuotas' && y.saldo ? cuotasDe(y) : null, q = k && k.acaba ? k.lista.length : 0;
  avisa(viejo ? 'Guardado. No baja lo que te debe, porque es anterior a la cifra que anotaste.' : y.saldo ? `Cobraste ${din(monto)}${solo ? ' de interés' : ''}. ${nomC(y)} te debe ${din(y.saldo)}${q ? ` en ${q} ${q === 1 ? 'cuota' : 'cuotas'}` : ''}.${totales(E.cobros, 'En total te deben')}` : `¡${nomC(y)} ya te pagó todo!`, true);
}
function quitaRecibos(f, texto) {
  const v = E.recibos.filter(f).reduce((a, p) => a + (p.suma || 0), 0);
  cambiar({ ...E, fondo: Math.max(0, E.fondo - v), recibos: E.recibos.filter((p) => !f(p)) }, `${texto} ${v ? `${din(v)} salen de tu dinero.` : 'Tu dinero no cambia: corrígelo en Tengo si hace falta.'}`);
}
/* Los cobros que no son una cuota entera: interés, montos sueltos o media cuota. */
function otrosCobros(c, ya) {
  const P = new Set(c.forma === 'cuotas' ? pagadas(c).map((x) => x.mes) : []), O = ya.filter((p) => !P.has(p.mes)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return O.length ? `<div class="marcas"><h4>${c.forma === 'cuotas' ? 'Interés y otros pagos' : 'Lo que te pagó'}</h4>${O.slice(0, 12).map((p) => `<button type="button" role="checkbox" aria-checked="true" data-a="borrarecibo" data-p="${p.id}">${CASILLA}<span>${p.solo ? 'Interés' : p.mes && c.forma === 'cuotas' ? 'Parte de una cuota' : 'Pago'}<small>${diaLargo(p.fecha)}</small></span><b class="num">${esc(din2(p.monto))}</b></button>`).join('')}</div>` : '';
}
let editaP = '', cobrando = '', cobraSolo = false, tocado = new Set();
const poneCada = (f, c) => { const x = /^d\d/.test(c); $(f + '-cada').value = x ? 'x' : c || 'mes'; $(f + '-cad').value = x ? M.paso(c) : ''; };
function abreCobro(id) {
  const c = E.cobros.find((x) => x.id === id); editaP = c ? id : ''; tocado = new Set(); $('f-cobro').reset(); $('co-tit').textContent = c ? 'Editar lo que te deben' : '¿Quién te debe?'; $('co-sale').closest('label').hidden = !!c;
  if (c) { const p = c.forma === 'cuotas' && tocaC(c)[0]; for (const [i, v] of [['nombre', c.nombre], ['saldo', c.saldo], ['fecha', p ? p.fecha : c.fecha], ['cuota', M.porVez(c)], ['n', c.forma === 'cuotas' && cuotasDe(c).acaba ? cuotasDe(c).lista.length + hechas(c) : ''], ['ya', c.forma === 'cuotas' ? hechas(c) : ''], ['cada', c.cada], ['tasa', c.tasa ? +(M.mensual(c.tasa) * 100).toFixed(2) : ''], ['nota', c.nota]]) $('co-' + i).value = v || ''; }
  if (c) poneCada('co', c.cada);
  marca('coforma', c ? c.forma : 'fecha'); marca('coconf', c ? c.conf : 'probable'); notaCobro(); $('dlg-cobro').showModal(); if (!c) $('co-nombre').focus();
}
/* Igual que en tus deudas: con el número y el monto sale el total; con el total, lo que falte. */
function leeCobro() {
  const f = cual('coforma'), cu = f === 'cuotas', num = (i, t) => M.leerNumero($('co-' + i).value, t), h = hoyT(), x = E.cobros.find((y) => y.id === editaP), xd = cu && $('co-cada').value === 'x', cada = !cu ? 'mes' : xd ? cadaDe(num('cad')) : $('co-cada').value, fe = f === 'libre' ? '' : $('co-fecha').value, t = num('tasa', true);
  const tot = cu ? Math.min(2000, Math.round(num('n'))) : 0, ya = cu ? Math.min(2000, Math.round(num('ya'))) : 0, n = !x || tocado.has('n') ? Math.max(0, tot - ya) : 0, v = cu ? num('cuota') : 0, s1 = num('saldo'), s0 = ya && n && v && Math.abs(s1 - tot * v) < 1 ? 0 : s1, suma = n && v && !s0 ? Math.round(n * v * 100) / 100 : 0, auto = n && !v, v0 = auto ? Math.max(.01, s0 / n) : v;
  const d = { id: editaP, nombre: $('co-nombre').value.trim(), forma: f, conf: cual('coconf'), nota: $('co-nota').value.trim(), saldo: suma || s0, fecha: f === 'fecha' ? fe : '', dia: cu && fe ? +fe.slice(8) : 0, alta: cu && fe ? fe : h,
    ...ritmo({ cada, cuota: cu && cada === 'mes' ? v0 : 0, pago: cu ? v0 : 0, ancla: fe }, h), tasa: suma ? 0 : t ? Math.round((Math.pow(1 + Math.min(100, t) / 100, 12) - 1) * 1e6) / 1e4 : 0 };
  if (x && cu && x.forma === f && x.cada === cada) { const p = tocaC(x)[0]; if (p && p.fecha === fe) Object.assign(d, { alta: x.alta, ancla: x.ancla, dia: x.dia }); }
  const dos = n && v && s0; if (dos && !t && v * n > s0 * 1.005) d.tasa = M.tasaDe(d, E.recibos, h, n);
  if (auto && s0) { const c = M.cuotaPara(d, E.recibos, h, n), y = ritmo({ cada, cuota: c, pago: c, ancla: d.ancla }, h); d.cuota = y.cuota; d.pago = y.pago; }
  const hay = x ? pagadas(x).length : 0; d.previas = Math.max(0, ya - hay); d.previo = x && x.previas === d.previas ? x.previo : Math.round(d.previas * M.porVez(d) * 100) / 100;
  return { d, fe, n, dos, tot, ya, mal: xd && !(num('cad') >= 1) ? 'Pon cada cuántos días te paga.' : cu ? malYa(tot, ya, hay) : '' };
}
function tecleaCobro(k) {
  if (k === 'ya') {
    const x = E.cobros.find((y) => y.id === editaP); if (x && x.tasa || !$('co-n').value) return; if (x && !$('co-cuota').value) $('co-cuota').value = M.porVez(x) || '';
    if ($('co-cuota').value) { tocado.add('n').add('cuota'); if (!tocado.has('saldo')) $('co-saldo').value = ''; } return;
  }
  if (!['n', 'cuota', 'tasa', 'saldo'].includes(k)) return; const x = E.cobros.find((y) => y.id === editaP), T = tocado; $('co-' + k).value ? T.add(k) : T.delete(k);
  if (k === 'n' && !T.has('cuota')) $('co-cuota').value = ''; if (k === 'cuota' && !T.has('n')) $('co-n').value = '';
  if (['n', 'cuota'].includes(k) && T.has('n') && T.has('cuota')) { if (!T.has('saldo')) $('co-saldo').value = ''; if (!T.has('tasa')) $('co-tasa').value = ''; }
  else if (k !== 'saldo' && x && !T.has('saldo') && !$('co-saldo').value) $('co-saldo').value = x.saldo;
}
function notaCobro() {
  const { d, fe, n, dos, tot, ya, mal } = leeCobro(), cu = d.forma === 'cuotas', v = M.porVez(d); $('co-cc').hidden = $('co-cada').closest('label').hidden = !cu; $('co-cad').closest('label').hidden = !cu || $('co-cada').value !== 'x'; $('co-fecha').closest('label').hidden = d.forma === 'libre'; $('co-fet').textContent = cu ? 'Próximo pago' : 'Fecha acordada';
  $('co-saldo').placeholder = !$('co-saldo').value && d.saldo ? enCampo('co-saldo', d.saldo) : cu ? 'Se calcula solo' : '';
  const c = cu && d.saldo && d.cuota ? cuotasDe(d) : null; $('co-salt').textContent = ya ? 'Cuánto te falta cobrar' : 'Cuánto te debe en total'; $('co-n').placeholder = c && c.acaba ? c.lista.length + ya : 'Ej. 12'; $('co-cuota').placeholder = c ? enCampo('co-cuota', v) : 'Ej. 150';
  $('co-nota2').textContent = mal ? mal : d.forma === 'libre' ? 'Sin fecha no lo cuento en tu plan. Mejor acuerden una, aunque sea lejana.' : cu && !c ? 'Pon cuántas cuotas son y de cuánto es cada una. El total sale solo.' : c && dos && v * n < d.saldo * .999 ? `${n} cuotas de ${din2(v)} suman ${din(v * n)} y te debe ${din(d.saldo)}. Revisa los números.`
    : c && !fe ? `Son ${din(d.saldo)} en total. Pon la fecha del próximo pago.` : c ? c.acaba ? dicePago(d, tot, ya, 'Ya te pagó') + (dos && d.tasa ? `Le cobras ${tasaTxt(d.tasa)}. ` : '') + resumeCuotas(d, c) : 'Con esa cuota nunca termina de pagarte.' : d.conf === 'seguro' ? 'Lo cuento en tu plan desde su fecha.' : 'No lo cuento en tu plan hasta que te pague.';
}
function abreRecibo(id, tipo) {
  const c = E.cobros.find((x) => x.id === id), p = tocaC(c)[0], i = tipo === 'interes', v = i ? c.saldo * M.mensual(c.tasa) : tipo === 'otro' ? 0 : p ? p.falta : 0; cobrando = id; cobraSolo = i; $('f-recibo').reset();
  $('re-tit').textContent = i ? `¿Cuánto interés te pagó ${nomC(c)}?` : `¿Cuánto te pagó ${nomC(c)}?`; $('re-monto').value = v ? Math.round(v * 100) / 100 : ''; $('re-fecha').max = $('re-fecha').value = hoyT(); $('re-suma').checked = true;
  $('re-nota').textContent = i ? `Es solo interés: te sigue debiendo ${din(c.saldo)}.` : `Te debe ${din(c.saldo)}.`; $('dlg-recibo').showModal(); $('re-monto').select();
}
const mensajeCobro = (...a) => enBase(() => mensajeCobro0(...a)); // en tu moneda, no en la que estés mirando
function mensajeCobro0(c) {
  const P = tocaC(c), p = P[0], atr = P.filter((x) => x.dias < 0), m = din(atr.length ? atr.reduce((a, x) => a + x.falta, 0) : p ? p.falta : c.saldo), n = c.nombre.split(' ')[0] || '';
  if (!p) return `Hola${n ? ' ' + n : ''}, ¿cómo estás? Te escribo por los ${m} que te presté. ¿Para cuándo crees que puedas? Si prefieres, me lo vas dando por partes. Dime una fecha y la dejamos así.`;
  if (p.dias >= 0) return `Hola${n ? ' ' + n : ''}, ¿cómo estás? Te recuerdo que ${p.dias === 0 ? 'hoy' : p.dias === 1 ? 'mañana' : `el ${diaLargo(p.fecha)}`} quedamos en que me pagabas ${m}. ¿Todo bien con esa fecha?`;
  return p.dias > -8 ? `Hola${n ? ' ' + n : ''}, ¿cómo estás? El ${diaLargo(p.fecha)} quedamos en que me pagabas ${m} y todavía no me llega. ¿Me lo puedes enviar hoy? Si se te complicó, dime qué día exacto.` : `Hola${n ? ' ' + n : ''}. Me debes ${m} desde el ${diaLargo(p.fecha)} y necesito ese dinero para mis propios pagos. Dime hoy qué día me pagas. Si no puedes todo, empieza con una parte esta semana y el resto con fecha fija.`;
}
function abreMensaje(tit, tip, txt) { $('mj-tit').textContent = tit; $('mj-tip').textContent = tip; $('mj-txt').value = txt; $('dlg-msj').showModal(); }

/* --- Avisos al celular --- */
const avisosLista = (...a) => enBase(() => avisosLista0(...a)); // en tu moneda, no en la que estés mirando
function avisosLista0() {
  const h = hoyT(), D = {}, max = new Date(Date.parse(h + 'T00:00:00Z') + 90 * 864e5).toISOString().slice(0, 10), mueve = (f, n) => new Date(Date.parse(f + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const pon = (f, x) => { if (f >= h && f <= max) (D[f] = D[f] || []).push(x); };
  const suma = (nombre, monto, f, cobro, diario) => { if (!diario) pon(mueve(f, -1), { c: 1, nombre, monto, cobro }); pon(f, { c: 0, nombre, monto, cobro }); if (!diario) pon(mueve(f, 1), { c: 2, nombre, monto, cobro }); };
  const L = (d, P) => (d.forma === 'cuotas' ? M.cronograma(d, P, h, 100).lista : M.pendientes(d, P, h)).filter((x) => x.fecha <= max);
  E.deudas.forEach((d) => L(d, E.pagos).forEach((x) => suma(nomD(d), x.falta, x.fecha, false, d.cada === 'dia')));
  E.cobros.forEach((d) => L(d, E.recibos).forEach((x) => suma(nomC(d), x.falta, x.fecha, true, d.cada === 'dia')));
  E.cuentas.filter((c) => c.monto && c.fecha).forEach((c) => { for (let k = 0; k < (c.repite === 'mes' ? 4 : 1); k++) suma(c.nombre || 'Cuenta', c.monto, k ? M.vence(M.masMes(c.fecha.slice(0, 7), k), c.dia) : c.fecha, false); });
  const G = [[0, false, 'Hoy pagas'], [1, false, 'Mañana vence'], [2, false, 'Ayer venció'], [0, true, 'Hoy te paga'], [1, true, 'Mañana te paga'], [2, true, 'Ayer debió pagarte']];
  return Object.keys(D).sort().map((f) => {
    const P = G.map(([c, k, t]) => [t, D[f].filter((x) => x.c === c && x.cobro === k)]).filter(([, l]) => l.length);
    if (!E.avisos.monto) return { f, t: 'Tienes algo que ver hoy', c: 'Abre CrediCero para ver qué vence o qué toca cobrar.' };
    const frase = ([t, l]) => `${t} ${l.slice(0, 3).map((x) => `${x.nombre}, ${din(x.monto)}`).join('; ')}${l.length > 3 ? ` y ${l.length - 3} más` : ''}`;
    const [p, ...r] = P; return { f, t: frase(p).slice(0, 118), c: r.map(frase).join('. ').slice(0, 390) || (p[0] === 'Ayer venció' ? 'Si ya lo pagaste, anótalo.' : p[1][0].cobro ? 'Toca para verlo o mandarle un mensaje.' : 'Toca para ver tu plan.') };
  });
}
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), INSTALADA = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function vAvisos(nota) {
  const c = Nube.cuenta && !Nube.cuenta.caduca, on = Nube.avisaAqui, no = !Nube.puedeAvisar(), neg = !no && Notification.permission === 'denied', ej = E.ejemplo, puede = c && !no && !neg && !ej;
  $('av-est').textContent = ej ? 'Primero anota lo tuyo: ahora ves datos de ejemplo y no hay nada que avisarte.' : !c ? 'Para avisarte con la app cerrada necesito que entres con tu cuenta.' : no ? IOS && !INSTALADA ? 'En iPhone primero instala la app: botón Compartir, «Agregar a inicio». Ábrela desde ese ícono y vuelve aquí.' : 'Este navegador no permite avisos. Prueba con Chrome, o usa tu calendario.'
    : neg ? 'Los avisos están bloqueados para esta página. Permítelos en los ajustes de notificaciones de tu celular o navegador y vuelve.' : on ? 'Activados en este equipo. Te aviso el día antes, el mismo día y si se pasó la fecha.' : 'Te aviso el día antes, el mismo día y si se pasó la fecha, aunque la app esté cerrada.';
  $('av-ops').hidden = !puede; $('av-hora').innerHTML = HORAS.map(([k, t]) => `<option value="${k}"${k === E.avisos.hora ? ' selected' : ''}>${t}</option>`).join(''); $('av-monto').checked = E.avisos.monto;
  $('av-bot').innerHTML = ej ? '' : !c ? '<button class="bt p" data-a="cuenta">Entrar o crear cuenta</button>' : !puede ? '' : on ? '<button class="bt p" data-a="avprueba">Mandarme uno de prueba</button><button class="bt" data-a="avno">Apagar en este equipo</button>' : '<button class="bt p" data-a="avsi">Activar avisos</button>';
  $('av-nota').textContent = nota || '';
}

/* --- Fichas --- */
/* Anotar con una frase: llena el formulario que toca y tú revisas antes de guardar. */
function leeFrase() {
  const r = M.entiende($('fr').value, [...E.deudas.filter((d) => d.saldo > 0), ...E.cobros].map((x) => x.nombre)), k = vale(r.moneda || verM()) || 1; r.cuota *= k; r.monto *= k;
  if (r.tipo === 'pago') { r.d = E.deudas.find((x) => x.saldo > 0 && x.nombre === r.nombre); if (!r.d) r.tipo = r.monto ? 'gasto' : ''; }
  r.sirve = r.tipo === 'pago' || !!r.tipo && !!(r.monto || r.cuota || r.n); return r;
}
function notaFrase() {
  const v = $('fr').value.trim(), r = leeFrase(), cu = r.cuota || r.n, q = r.nombre ? `«${r.nombre}»` : '', falta = r.cuota && r.n ? (r.n - r.ya) * r.cuota : 0;
  $('fr-ok').hidden = !r.sirve; $('fr-nota').hidden = v.length < 6;
  $('fr-nota').textContent = !r.sirve ? 'Sigue. Dime a quién, cuánto y cada cuánto, por ejemplo: «gasté 25 en almuerzo» o «Ana me debe 200».'
    : r.tipo === 'gasto' ? `Gasto de ${din2(r.monto)}${q && ' en ' + q}.` : r.tipo === 'ingreso' ? `Te entró ${din2(r.monto)}${q && ' por ' + q}.` : r.tipo === 'pago' ? `Pago ${r.monto ? `de ${din2(r.monto)} ` : ''}de tu deuda ${q}.`
      : (r.tipo === 'cobro' ? `Te debe ${q || 'alguien'}` : `Deuda ${q && 'con ' + q}`).trim() + (cu ? `: ${r.n ? `${r.n} cuotas` : 'en cuotas'}${r.cuota ? ` de ${din2(r.cuota)}` : ''}${r.cada ? `, ${cadaTxt(r.cada === 'x' ? 'd' + r.dias : r.cada)}` : ''}${r.ya ? `, ${r.ya} ya pagadas` : ''}.${falta ? ` ${r.tipo === 'cobro' ? 'Falta' : 'Te faltan'} ${din(falta)}.` : ''}` : `: ${din2(r.monto)}.`);
}
function sigueFrase() {
  const r = leeFrase(); if (!r.sirve) return notaFrase(); $('dlg-mas').close();
  const pon = (i, v) => { if (!v) return; $(i).value = v; $(i).dispatchEvent(new Event('input', { bubbles: true })); }, cu = r.cuota || r.n;
  if (r.tipo === 'gasto' || r.tipo === 'ingreso') { abreMov(r.tipo); pon('mv-monto', r.monto); pon('mv-nombre', r.nombre); return; }
  if (r.tipo === 'pago') { const suya = !r.monto || Math.abs(r.monto - M.porVez(r.d)) < .5; abrePago(r.d.id, '', suya ? '' : 'otro'); if (!suya) pon('pg-monto', r.monto); return; }
  const mia = r.tipo === 'deuda', f = mia ? 'nd-' : 'co-'; mia ? abreDeuda() : abreCobro();
  if (mia) pon('nd-tipo', r.banco ? /tarjeta|cmr/i.test($('fr').value) ? 'tarjeta' : 'banco' : r.nombre || r.pariente ? 'persona' : 'banco');
  pon(f + 'nombre', r.nombre);
  // Un monto suelto no dice cuándo se paga: «sin fecha» hasta que la persona lo diga.
  marca(mia ? 'ndforma' : 'coforma', cu ? 'cuotas' : 'libre'); if (cu && r.cada) { pon(f + 'cada', r.cada); if (r.cada === 'x') pon(f + 'cad', r.dias); }
  pon(f + 'n', r.n); pon(f + 'cuota', r.cuota); pon(f + 'ya', r.ya); pon(f + 'saldo', r.monto); mia ? notaDeuda() : notaCobro();
}
function abrePago(id, fecha, tipo) {
  const v = E.deudas.filter((d) => d.saldo > 0); if (!v.length) return E.deudas.length ? avisa('No te queda ninguna deuda por pagar.') : abreDeuda();
  const p = todosPend()[0];
  $('pg-deuda').innerHTML = v.map((d) => `<option value="${d.id}">${esc(nomD(d))}: debes ${esc(din(d.saldo))}</option>`).join('');
  $('pg-deuda').value = id || (p ? p.deuda : v[0].id);
  $('pg-fecha').max = hoyT(); $('pg-fecha').value = fecha || hoyT();
  $('pg-resta').checked = !fecha || fecha === hoyT(); sugiere(); if (tipo) { marca('pgtipo', tipo); montoPago(); } fechas(); $('dlg-pago').showModal(); $('dlg-pago').scrollTop = 0; if (tipo === 'otro') $('pg-monto').focus();
}
/* Qué pagaste: cuotas enteras, solo el interés, todo, o el monto que digas. */
let pgN = 1;
const deudaPg = () => E.deudas.find((x) => x.id === $('pg-deuda').value), tipoPago = () => cual('pgtipo');
const cuotasPg = (d) => d.forma === 'cuotas' ? M.cronograma(d, E.pagos, hoyT()).lista : [];
/* El interés de un mes, o el que se haya juntado si es más. */
function interesPg(d) { const l = M.libro(d, E.pagos); return Math.max(d.saldo - l.saldo, l.saldo * M.mensual(d.tasa)); }
function sugiere() {
  const d = deudaPg(), L = cuotasPg(d); pgN = 1; $('pg-cu').checked = true;
  $('pg-ocu').hidden = !L.length; $('pg-vcu').textContent = L.length ? (L[0].parcial ? 'Falta ' : '') + din2(L[0].falta) : ''; $('pg-edita').dataset.d = d.id; $('pg-edita').hidden = d.forma !== 'cuotas'; $('pg-lista').dataset.d = d.id; $('pg-lista').hidden = !L.length; $('pg-vin').textContent = d.tasa ? din2(interesPg(d)) : 'Tú pones cuánto'; $('pg-vto').textContent = din2(d.saldo);
  marca('pgtipo', L.length ? 'cuota' : d.forma === 'fecha' ? 'todo' : 'otro'); montoPago();
}
function montoPago(toca) {
  const d = deudaPg(), t = tipoPago(), L = cuotasPg(d); pgN = Math.max(1, Math.min(pgN, L.length));
  const m = t === 'cuota' ? L.slice(0, pgN).reduce((a, x) => a + x.falta, 0) : t === 'todo' ? d.saldo : t === 'interes' && d.tasa ? interesPg(d) : 0;
  $('pg-monto').value = m ? Math.round(m * 100) / 100 : ''; if (toca && !m) $('pg-monto').focus(); notaPago();
}
function notaPago() {
  const d = deudaPg(), t = tipoPago(), L = cuotasPg(d), m = M.leerNumero($('pg-monto').value), f = $('pg-fecha').value;
  $('pg-nc').hidden = t !== 'cuota' || L.length < 2; $('pg-n').textContent = pgN; $('pg-menos').disabled = pgN < 2; $('pg-mas').disabled = pgN >= L.length; $('pg-cuc').hidden = t !== 'otro' || !L.length;
  $('pg-nota').textContent = !m ? 'Pon cuánto pagaste.' : f && f < d.desde ? `Esa fecha es anterior al saldo que anotaste el ${diaLargo(d.desde)}: lo guardo en el historial sin restarlo.`
    : t === 'interes' ? `Es solo interés: sigues debiendo ${din(M.libro(d, E.pagos).saldo)}${L.length ? ' y la cuota queda pendiente' : ''}.` : m >= d.saldo - .005 ? 'Con esto la terminas.'
      : L.length && (t === 'cuota' || $('pg-cu').checked) ? `${L[0].parcial && t === 'cuota' && pgN === 1 ? 'Es lo que falta de una cuota que ya pagaste en parte. ' : ''}${cubre(d, m).trim()} Te quedarían ${din(d.saldo - m)}.` : `Te quedarían ${din(d.saldo - m)}.${L.length ? ' Tu cuota sigue pendiente.' : ''}`;
}
function cubre(d, m) {
  const r = M.reparte(d, E.pagos, hoyT(), m), u = r[r.length - 1], ok = r.filter((x) => x.monto >= x.falta - .5), nom = (x) => nomCuota(x.mes);
  return (ok.length ? `Cubre ${ok.length === 1 ? 'la cuota de ' + nom(ok[0]) : `${ok.length} cuotas: ${ok.slice(0, 4).map(nom).join(', ')}${ok.length > 4 ? '…' : ''}`}. ` : '') + (ok.length < r.length ? `De ${nom(u)} te faltarían ${din(u.falta - u.monto)}.` : u.monto - u.falta >= 1 ? `Los ${din(u.monto - u.falta)} que sobran bajan tu deuda.` : '');
}
let editando = '', tasaPuesta = '', saldoPuesto = '', escrito = new Set();
const marca = (n, v) => { document.querySelector(`[name=${n}][value=${v}]`).checked = true; }, cual = (n) => document.querySelector(`[name=${n}]:checked`).value;
function abreDeuda(id) {
  const d = E.deudas.find((x) => x.id === id); editando = d ? id : ''; $('f-deuda').reset();
  $('nd-tit').textContent = d ? 'Editar deuda' : 'Agregar una deuda';
  $('nd-tipo').innerHTML = GRUPOS.map(([g, t]) => `<optgroup label="${t}">${TIPOS.filter((x) => x[2] === g).map((x) => `<option value="${x[0]}">${x[1]}</option>`).join('')}</optgroup>`).join('');
  $('nd-clase').innerHTML = CLASES.map(([a, b]) => `<option value="${a}">${b}</option>`).join('');
  $('nd-tipo').value = d ? tipoDe(d)[0] : 'banco'; tasaPuesta = ''; saldoPuesto = d ? d.saldo : ''; escrito = new Set();
  if (d) {
    const pen = d.forma === 'cuotas' ? M.pendientes(d, E.pagos, hoyT()) : [], prox = d.cada === 'mes' ? '' : (pen.find((p) => p.dias >= 0) || {}).fecha;
    for (const [i, v] of [['nombre', d.nombre], ['saldo', d.saldo], ['cuota', M.porVez(d)], ['n', d.forma === 'cuotas' && cuotasDe(d).acaba ? cuotasDe(d).lista.length + hechas(d) : ''], ['ya', d.forma === 'cuotas' ? hechas(d) : ''], ['cada', d.cada], ['dia', d.dia], ['atr', pen.filter((p) => p.dias < 0).length], ['prox', prox], ['fecha', d.fecha], ['tasa', +d.tasa.toFixed(2)], ['nota2', d.nota]]) $('nd-' + i).value = v || '';
    marca('ndforma', d.forma); marca('ndint', d.tasa ? 'tasa' : 'no'); $('nd-clase').value = d.clase; tasaPuesta = $('nd-tasa').value; poneCada('nd', d.cada);
  } else { marca('ndint', 'no'); porTipo(); }
  $('nd-mas').open = !!(d && (d.tasa || d.nota)) || cual('ndint') === 'tasa'; notaDeuda(); $('dlg-deuda').showModal(); $('dlg-deuda').scrollTop = 0; if (!d) $('nd-nombre').blur();
}
function porTipo() { if (editando) return; const t = TIPOS.find((x) => x[0] === $('nd-tipo').value); marca('ndforma', t[3]); $('nd-clase').value = t[4]; if (t[0] === 'prestamista') { marca('ndint', 'tasa'); $('nd-per').value = 'mes'; $('nd-mas').open = true; } }
function leeDeuda() {
  const f = cual('ndforma'), cu = f === 'cuotas', q0 = cual('ndint'), num = (i, t) => M.leerNumero($(i).value, t), h = hoyT(), x = E.deudas.find((y) => y.id === editando);
  const xd = cu && $('nd-cada').value === 'x', cada = !cu ? 'mes' : xd ? cadaDe(num('nd-cad')) : $('nd-cada').value, tot = cu ? Math.min(2000, Math.round(num('nd-n'))) : 0, ya = cu ? Math.min(2000, Math.round(num('nd-ya'))) : 0, n = Math.max(0, tot - ya), t = num('nd-tasa', true), atr = cu ? Math.min(400, Math.round(num('nd-atr'))) : 0;
  // Cuántas cuotas y de cuánto: con una sale la otra. Si pones las dos, sale el interés.
  const dos = cu && n && num('nd-cuota') && (escrito.has('n') || !x), q = dos && (q0 === 'no' || !num('nd-saldo')) ? 'n' : q0, auto = cu && n && !num('nd-cuota');
  // Sin total: 40 cuotas de 40 son 1600, con el interés ya dentro.
  const puso = num('nd-saldo'), entero0 = ya && n && Math.abs(puso - tot * num('nd-cuota')) < 1; // puso el total de todas, con las pagadas
  const suma = cu && n && num('nd-cuota') && (!puso || entero0) ? Math.round(n * num('nd-cuota') * 100) / 100 : 0;
  const v0 = auto ? Math.max(.01, num('nd-saldo') / n) : num('nd-cuota');
  const d = { nombre: $('nd-nombre').value.trim(), tipo: $('nd-tipo').value, forma: f, clase: $('nd-clase').value, nota: $('nd-nota2').value.trim(), saldo: suma || num('nd-saldo'), dia: Math.min(31, Math.round(num('nd-dia'))), fecha: f === 'fecha' ? $('nd-fecha').value : '',
    ...ritmo({ cada, cuota: cu && cada === 'mes' ? v0 : 0, pago: cu ? v0 : 0, ancla: $('nd-prox').value }, M.periodo({ cada, ancla: h, alta: h }, 1).fecha) };
  // Si no tocas cuándo pagas, las cuotas siguen contando igual.
  const pen = x && x.forma === 'cuotas' ? M.pendientes(x, E.pagos, h) : [], prox = (pen.find((p) => p.dias >= 0) || {}).fecha;
  const igual = x && cu && x.forma === f && x.cada === cada && (cada === 'mes' ? x.dia === d.dia : !prox || prox === d.ancla) && atr === pen.filter((p) => p.dias < 0).length;
  Object.assign(d, { id: editando }, igual ? { alta: x.alta, ancla: x.ancla } : cu ? M.inicio({ ...d, id: editando, alta: h }, E.pagos, h, atr) : { alta: x ? x.alta : h });
  d.tasa = q === 'tasa' ? x && $('nd-per').value === 'ano' && $('nd-tasa').value === tasaPuesta ? x.tasa : $('nd-per').value === 'mes' ? (Math.pow(1 + Math.min(100, t) / 100, 12) - 1) * 100 : t : q === 'n' && v0 * n > d.saldo * 1.005 ? M.tasaDe(d, E.pagos, h, n) : 0;
  if (auto && d.saldo) { const c = M.cuotaPara(d, E.pagos, h, n), y = ritmo({ cada, cuota: c, pago: c, ancla: d.ancla }, h); d.cuota = y.cuota; d.pago = y.pago; }
  const hay = x ? pagadas(x).length : 0; d.previas = Math.max(0, ya - hay); d.previo = x && x.previas === d.previas ? x.previo : Math.round(d.previas * M.porVez(d) * 100) / 100;
  return { d, q, n, mal: xd && !(num('nd-cad') >= 1) ? 'Pon cada cuántos días pagas.' : malYa(tot, ya, hay), tot, ya };
}
/* Las ya pagadas tienen que caber en el total y contar las que marcaste en la lista. */
const malYa = (tot, ya, hay) => tot && ya >= tot ? `Son ${tot} cuotas y pusiste ${ya} pagadas. Revisa los números.` : ya < hay ? `En la lista ya hay ${hay} ${hay === 1 ? 'marcada' : 'marcadas'}. Para bajar de ahí, desmárcalas en la lista.` : '';
const dicePago = (d, tot, ya, t) => ya && tot > ya ? `${t} ${ya} de ${tot}. ` : '';
/* Lo que escribes manda: si cambias cuántas son, el monto viejo se borra y se calcula, y al revés. */
function tecleaDeuda(k) {
  if (k === 'atr') escrito.add('atr');
  if (k === 'ya') { // con las pagadas, la cuota queda igual y baja lo que falta
    const x = E.deudas.find((y) => y.id === editando);
    // Las que ya pagaste eran las más antiguas: dejan de estar atrasadas.
    if (x && x.forma === 'cuotas' && !escrito.has('atr')) $('nd-atr').value = Math.max(0, M.pendientes(x, E.pagos, hoyT()).filter((p) => p.dias < 0).length - Math.max(0, M.leerNumero($('nd-ya').value) - hechas(x))) || '';
    if (x && x.tasa || !$('nd-n').value) return; if (x && !$('nd-cuota').value) $('nd-cuota').value = M.porVez(x) || '';
    if ($('nd-cuota').value) { escrito.add('n').add('cuota'); if (!escrito.has('saldo')) $('nd-saldo').value = ''; } return;
  }
  if (!['n', 'cuota', 'tasa', 'saldo'].includes(k)) return; $('nd-' + k).value ? escrito.add(k) : escrito.delete(k);
  if (k === 'n' && !escrito.has('cuota')) $('nd-cuota').value = ''; if (k === 'cuota' && !escrito.has('n')) $('nd-n').value = '';
  if (['n', 'cuota'].includes(k) && escrito.has('n') && escrito.has('cuota') && !escrito.has('saldo')) $('nd-saldo').value = '';
  else if (k !== 'saldo' && !escrito.has('saldo') && !$('nd-saldo').value && saldoPuesto) $('nd-saldo').value = saldoPuesto; // vuelve el de antes
  if (k !== 'tasa' && escrito.has('n') && escrito.has('cuota') && !escrito.has('tasa')) marca('ndint', 'no');
}
function notaDeuda() {
  const { d, q, n, mal, tot, ya } = leeDeuda(), cu = d.forma === 'cuotas', mes = d.cada === 'mes'; $('nd-cc').hidden = $('nd-cq').hidden = !cu; $('nd-saldo').placeholder = !$('nd-saldo').value && d.saldo ? enCampo('nd-saldo', d.saldo) : cu ? 'Se calcula solo' : ''; $('nd-cf').hidden = d.forma !== 'fecha'; $('nd-c1').hidden = q !== 'tasa';
  $('nd-cad').closest('label').hidden = $('nd-cada').value !== 'x'; $('nd-dia').closest('label').hidden = !mes; $('nd-prox').closest('label').hidden = mes;
  const c = cu && d.saldo && d.cuota ? cuotasDe(d) : null, i = d.saldo * M.mensual(d.tasa), v = M.porVez(d);
  $('nd-salt').textContent = ya ? 'Cuánto te falta pagar' : 'Cuánto debes en total';
  $('nd-n').placeholder = c && c.acaba ? c.lista.length + ya : 'Ej. 12'; $('nd-cuota').placeholder = c ? enCampo('nd-cuota', v) : 'Ej. 150';
  $('nd-nota').textContent = cu && mal ? mal : !cu ? (d.tasa && d.saldo ? `Crece ${din(i)} al mes. ` : '') + (d.forma === 'libre' ? 'La pago con lo que sobre, después de lo que sí tiene fecha.' : d.fecha ? 'Voy apartando para llegar a esa fecha.' : 'Pon la fecha que acordaron.')
    : !c ? 'Pon cuántas cuotas son y de cuánto es cada una. El total sale solo.' : q === 'n' && v * n < d.saldo * .999 ? `${n} cuotas de ${din2(v)} suman ${din(v * n)} y debes ${din(d.saldo)}. Revisa los números.`
      : !c.acaba ? `Ojo: el interés es de ${din(i)} al mes y esa cuota casi no baja la deuda. Si no te cobran eso, elige «No, o no sé».`
        : q === 'n' && v * n > d.saldo * 2 ? `Revisa: ${n} cuotas de ${din2(v)} suman ${din(v * n)}, y debes ${din(d.saldo)}. Si es así, te cobran ${tasaTxt(d.tasa)}.` : dicePago(d, tot, ya, 'Ya pagaste') + (q === 'n' && d.tasa ? `Te cobran ${tasaTxt(d.tasa)}. ` : '') + resumeCuotas(d, c);
  const lt = c && c.acaba && !mal ? c.lista.filter((x) => x.dias < 0) : [], av = $('nd-late'); av.hidden = !lt.length; av.textContent = lt.length ? `${lt.length === 1 ? 'Tienes 1 cuota atrasada' : `Tienes ${lt.length} cuotas atrasadas`}: ${din2(lt.reduce((a, x) => a + x.falta, 0))}, desde el ${diaLargo(lt[0].fecha)}.` : '';
}

/* --- Navegación y pintado --- */
/* --- Consejos: cómo asumir las deudas, con montos --- */
const CADA_T = { mes: 'al mes', quincena: 'cada quincena', semana: 'cada semana', dia: 'al día' };
const cadaT = (c) => CADA_T[c] || (M.paso(c) ? cadaTxt(c) : CADA_T.mes);
const esBanco = (d) => tipoDe(d)[2] === 'banco', firmeD = (d) => esBanco(d) && d.forma !== 'libre';
const asumir = (op) => M.asumir(E, hoyT(), { firme: firmeD, ...op });
const atrasada = (d) => M.pendientes(d, E.pagos, hoyT()).some((x) => x.dias < 0);
const enMes = (m) => m <= 1 ? 'el próximo mes' : fechaEn(m), enF = (m) => m <= 1 ? 'el próximo mes' : 'en ' + fechaEn(m), nomsY = (L) => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];
function asesor() {
  const A = asumir(), de = (p) => E.deudas.find((d) => d.id === p.id), n = (p) => `«${nomD(de(p))}»`, cortas = A.partes.filter((p) => p.corto), meta = A.partes.find((p) => p.meta), P = []; let tit, txt;
  if (!A.partes.length) return { A, vacio: true, tit: 'No tienes deudas anotadas', txt: 'Anota lo que debes y te digo cómo asumirlo.', P };
  if (!E.ingresos.some((x) => x.monto > 0)) return { A, vacio: true, sinIngreso: true, tit: 'Dime cuánto te entra al mes', txt: 'Con eso te digo cuánto puedes pagar, a quién primero y qué propuesta hacerle a cada uno.', P };
  if (A.margen <= 0) { tit = 'Hoy tu sueldo no deja nada para las deudas'; txt = `Te entran ${din(A.ingreso)} y vivir te cuesta ${din(A.vivir)}. Antes de prometer pagos, hay que bajar gastos o sumar ingresos, y pedir una pausa a quienes les debes.`; }
  else if (A.cabe) { tit = A.piden ? 'Sí puedes con tus deudas' : 'Puedes pagarlas por partes'; txt = `Después de vivir te quedan ${din(A.margen)} al mes${A.piden ? ` y tus cuotas suman ${din(A.piden)}` : ''}. ${meta ? `Lo que sobra va entero a ${n(meta)}: una por una se acaban antes que repartiendo de a poquitos.` : 'Paga cada una en su fecha y no tomes más deuda.'}`; }
  else { tit = 'Tus cuotas son más grandes que tu sueldo'; txt = `Te piden ${din(A.piden)} al mes y, después de vivir, puedes dar ${din(A.para)}. No se arregla apretándote más: toca bajar la cuota de ${nomsY(cortas.map(n))}. Abajo tienes cuánto proponer.`; }
  const pf = conDinero() ? plan().p.fechaFin : '';
  if (A.margen > 0 && (pf || A.fin)) txt += ` Siguiendo esto terminas ${pf ? 'en ' + mesLargo(pf) : enF(A.fin)}, más o menos.`;
  cortas.sort((a, b) => b.pide - b.da - (a.pide - a.da)).slice(0, 2).forEach((p) => P.push(diasProp(de(p)) >= 3 ? `${n(p)} no te responde hace ${diasProp(de(p))} días. Vuelve a escribirle hoy.` : diasProp(de(p)) >= 0 ? `Ya le escribiste a ${n(p)}. Espera su respuesta y, si acepta, márcalo.` : p.vez ? `Propón a ${n(p)} pagar ${din(p.vez)} ${cadaT(de(p).cada)} en vez de ${din(de(p).pago || de(p).cuota)}.` : p.da >= 1 ? `Ofrece a ${n(p)} ${din(p.da)} este mes y el resto en partes.` : `Pide una pausa a ${n(p)}${p.empieza ? ` hasta ${enMes(p.empieza)}` : ''}.`));
  if (meta) P.push(`Pon ${din(meta.da)} al mes en ${n(meta)} hasta terminarla.`);
  if (A.estimado) P.push('Dime cuánto gastas en vivir: por ahora lo estoy suponiendo.'); else if (P.length < 3 && !A.cabe) P.push('No pidas otro préstamo para pagar estos.');
  return { A, tit, txt, P, de, meta, cortas };
}
/* --- Pregúntame: tres dudas de siempre, con sus números --- */
const filaR = (d, s, v) => `<li>${ini(d.id, nomD(d), 1)}<span>${esc(nomD(d))}<small>${esc(s)}</small></span><b class="num">${esc(din(v))}</b></li>`;
const filaG = (t, s, v) => `<li><i class="ini s" style="--k:#8fd19e" aria-hidden="true"></i><span>${t}<small>${s}</small></span><b class="num">${esc(din(v))}</b></li>`;
/* Dinero extra: un poco se guarda; lo demás va a lo atrasado que más duele, luego a la que más cobra y luego a la más chica. */
function repartoExtra(v) {
  const V = E.deudas.filter((d) => d.saldo > 0), h = hoyT(), da = new Map(), alto = (d) => d.clase === 'corta' || d.tasa >= 40 || firmeD(d), atr = new Map(V.map((d) => [d, Math.min(d.saldo, M.pendientes(d, E.pagos, h).filter((x) => x.dias < 0).reduce((a, x) => a + x.falta, 0))]));
  const guarda = Math.floor(v * .1), pon = (d, m) => { const y = Math.min(q, m, d.saldo - (da.get(d) || 0)); if (y >= .5) { da.set(d, (da.get(d) || 0) + y); q -= y; } }; let q = v - guarda;
  V.filter(alto).forEach((d) => pon(d, atr.get(d))); const caras = V.filter((d) => d.tasa >= M.TASA_CARA).sort((a, b) => b.tasa - a.tasa); caras.forEach((d) => pon(d, d.saldo));
  V.filter((d) => !alto(d)).sort((a, b) => a.saldo - b.saldo).forEach((d) => pon(d, atr.get(d))); V.slice().sort((a, b) => a.saldo - b.saldo).forEach((d) => pon(d, d.saldo));
  return { L: [...da].map(([d, m]) => ({ d, m, s: m >= d.saldo - .5 ? 'La terminas' : atr.get(d) >= .5 && m <= atr.get(d) + .5 ? 'Lo atrasado' : caras.includes(d) ? 'La que más te cobra' : 'Para bajarla' })), guarda: guarda + q };
}
function dudas() {
  const v = (i) => M.leerNumero($(i).value), pon = (i, h) => { if ($(i).innerHTML !== h) $(i).innerHTML = h; }, A = asumir(), p = (t) => `<p>${esc(t)}</p>`;
  const x = v('x-ex'); if (!x) pon('x-exr', ''); else { const R = repartoExtra(x), da = new Map(R.L.map((y) => [y.d.id, y.m])), B = M.asumir({ ...E, deudas: E.deudas.map((d) => ({ ...d, saldo: Math.max(0, d.saldo - (da.get(d.id) || 0)) })) }, hoyT(), { firme: firmeD }), g = A.fin && B.fin ? A.fin - B.fin : 0;
    pon('x-exr', `<ul class="kr">${R.L.map((y) => filaR(y.d, y.s, y.m)).join('')}${filaG('Guárdalo', 'Para un imprevisto', R.guarda)}</ul>` + (g > 0 ? p(`Con esto terminas ${dura(g)} antes.`) : '')); }
  const y = v('x-po'); if (!y) pon('x-por', ''); else { const B = asumir({ para: y }), de = (q) => E.deudas.find((d) => d.id === q.id), P = B.partes.filter((q) => q.pide >= 1 || q.da >= 1).sort((a, b) => b.firme - a.firme || b.da - a.da), sin = P.filter((q) => q.corto);
    pon('x-por', `<ul class="kr">${P.map((q) => filaR(de(q), q.corto ? `Te piden ${din(q.pide)} este mes: avísale` : q.pide < 1 ? 'Con lo que sobra' : 'Completa', q.da)).join('')}${B.queda >= (sin.length ? 10 : 1) ? filaG('Te queda', 'Guárdalo para el otro mes', B.queda) : ''}</ul>` + p(sin.length ? `Primero va lo que te cortan, lo que más cobra y los bancos. Escríbele hoy a ${nomsY(sin.map((q) => `«${nomD(de(q))}»`))}: avisar antes vale más que explicar después.` : 'Te alcanza para lo de este mes.')); }
  const pr = v('x-pr'), cu = v('x-cu'), nu = Math.round(v('x-nu')); if (!pr || !cu || !nu) pon('x-prr', ''); else { const debe = E.deudas.reduce((a, d) => a + d.saldo, 0), tot = cu * nu, cuesta = tot - pr, hoyC = A.interes, no = (t, w) => `<p class="gran mal">${t}</p>` + p(w), si = (t, w) => `<p class="gran">${t}</p>` + p(w);
    const base = `Devuelves ${din(tot)} por ${din(pr)}: ${din(cuesta)} de costo. `;
    pon('x-prr', cuesta < -.5 ? no('Revisa los números', `${nu} cuotas de ${din(cu)} suman ${din(tot)}, menos de lo que te prestan. Nadie presta así: confirma la cuota.`)
      : cu > A.para + .5 ? no('No lo tomes', base + `La cuota de ${din(cu)} no entra: después de vivir puedes dar ${din(A.para)} al mes.`)
      : pr < debe - .5 ? no('Así no conviene', base + `No cubre todo lo que debes (${din(debe)}): te quedarías con el préstamo y con parte de las deudas.`)
      : A.fin && cuesta > hoyC + 1 ? no(A.cabe ? 'No te conviene' : 'Solo como último recurso', base + `Siguiendo mis consejos tus deudas te costarían ${hoyC >= 1 ? din(hoyC) + ' de interés' : 'cero interés'}.${A.cabe ? '' : ' Primero propón las cuotas bajas; el préstamo, solo si no aceptan.'}`)
      : si('Puede convenirte', base + `${A.fin ? `Hoy tus deudas te costarían ${din(hoyC)} de interés.` : 'Hoy tus deudas no terminan con lo que puedes dar.'} Úsalo entero para cerrarlas todas el mismo día y no vuelvas a pedir. Pregunta por seguros y comisiones.`)); }
}
/* --- Mi avance: cuánto ya bajó y qué moneda sigue --- */
const MONEDAS_A = [10, 25, 50, 75, 100];
function vAvance() {
  const t = detalles(), ya = E.pagos.reduce((a, p) => a + (p.cuenta ? 0 : t[p.id].capital || 0), 0) + E.deudas.reduce((a, d) => a + (d.tasa ? 0 : d.previo || 0), 0), debe = E.deudas.reduce((a, d) => a + d.saldo, 0), k = ya + debe > 0 ? ya / (ya + debe) * 100 : 0, sig = MONEDAS_A.find((m) => k < m - .001), fin = E.deudas.filter((d) => !(d.saldo > 0)).length;
  $('y-ava').hidden = !(ya >= 1); if (ya < 1) return;
  $('y-avt').textContent = `Ya bajaste ${din(ya)}`;
  $('y-avb').innerHTML = barra(k / 100) + `<ul class="mons">${MONEDAS_A.map((m) => `<li class="${k >= m - .001 ? 'si' : ''}"><i role="img" aria-label="Moneda de ${m} %: ${k >= m - .001 ? 'ganada' : 'pendiente'}">${m}</i></li>`).join('')}</ul><p>${esc(`Llevas ${k < 1 ? 'menos de 1' : Math.floor(k)}\u00a0% del camino.${fin ? ` Terminaste ${fin} ${fin === 1 ? 'deuda' : 'deudas'}.` : ''}${sig ? ` Te faltan ${din(Math.max(1, sig / 100 * (ya + debe) - ya))} para la moneda de ${sig}\u00a0%.` : ' Ganaste todas las monedas.'}`)}</p>`;
}
const diasProp = (d) => d.propuso ? M.dias(d.propuso, hoyT()) : -1;
/* Un consejo por deuda: qué hacer, por qué, y el botón para hacerlo. */
function consejoDe(p, d, A) {
  const cada = cadaT(d.cada), ya = din(d.pago || d.cuota), termina = p.fin ? ` Terminas ${enF(p.fin)}.` : '', per = tipoDe(d)[2] === 'persona', msj = (m, t) => `<button class="bt p" data-a="proponle" data-d="${d.id}" data-m="${m}" data-e="${p.empieza || 0}">${t}</button>`; let t, x, b = '';
  if (p.corto && p.vez) { t = `Propón ${din(p.vez)} ${cada} en vez de ${ya}`; x = `Es lo que tu sueldo aguanta. ${per ? 'A una persona le sirve más un pago chico que llega siempre que uno grande que falla.' : 'Pide reprogramar antes de atrasarte más y pregunta cuánto pagarías en total.'}${atrasada(d) ? ' Lo atrasado, al final.' : ''}${termina}`; b = msj(p.vez, 'Mensaje con la propuesta') + `<button class="bt" data-a="acepta" data-d="${d.id}" data-m="${p.vez}">Ya aceptó</button>`; }
  else if (p.corto && p.da >= 1) { t = `Ofrece ${din(p.da)} este mes y el resto en partes`; x = consejoTrato(d) + termina; b = msj(Math.floor(p.da), 'Mensaje con la propuesta'); }
  else if (p.corto) { t = p.empieza ? `Pide una pausa hasta ${enMes(p.empieza)}` : 'Pide una pausa sin interés'; x = 'Ahora no te alcanza para esta. Dilo antes de fallar y da una fecha que sí puedas cumplir.'; b = msj(0, 'Mensaje para pedirla'); }
  else if (p.meta) { t = p.da >= d.saldo - 1 ? `Termínala este mes con ${din(p.da)}` : `Dale ${din(p.da)} al mes hasta terminarla`; x = (d.tasa >= M.TASA_CARA ? `Te cobra ${tasaTxt(d.tasa)}: es la que más te cuesta, por eso va primero.` : 'Es la más fácil de cerrar. Al terminarla, ese dinero pasa a la siguiente.') + termina; }
  else if (p.da >= 1) { t = p.extra ? `Dale ${din(p.da)} al mes` : d.forma === 'cuotas' ? `Sigue igual: ${ya} ${cada}` : `Aparta ${din(p.da)} al mes`; x = `Entra en tu sueldo. No la atrases.${termina}`; }
  else if (esBanco(d) && p.empieza) { t = `Pide reprogramar para empezar ${enF(p.empieza)}`; x = `Habla antes de dejar de pagar: una tienda o un banco puede cobrarte mora y reportarte. Pregunta la cuota nueva y el total.${termina}`; b = msj(0, 'Mensaje para pedirlo'); }
  else { t = p.empieza ? `Que espere hasta ${enMes(p.empieza)}` : 'Todavía no le prometas una fecha'; x = p.empieza ? `Primero cierra las otras. Avísale desde ahora cuándo empiezas: así confía y no te presiona.${termina}` : 'Con lo que entra hoy no alcanza. Primero sube lo que te queda al mes.'; if (p.empieza) b = msj(0, 'Mensaje para avisarle'); }
  if (d.tasa >= 40) x += ` ${esBanco(d) ? 'Pregunta en otra entidad si te la compran con menos interés.' : 'Pide que el interés no siga sumando mientras pagas, y exige recibo.'}`;
  else if (!d.tasa && esBanco(d)) { x += ' Ojo: dice «sin interés». Tiendas y bancos casi siempre cobran; revisa tu estado de cuenta y anótalo.'; b += `<button class="bt" data-a="editar" data-d="${d.id}">Poner el interés</button>`; }
  const dp = diasProp(d); if (/proponle/.test(b)) b += dp < 0 ? `<button class="bt" data-a="mande" data-d="${d.id}">Ya se lo mandé</button>` : `<button class="bt" data-a="mande" data-d="${d.id}" data-q="1">Quitar la marca</button>`;
  const seg = dp < 0 || !b ? '' : `<p class="segui${dp >= 3 ? ' ya' : ''}">${dp >= 3 ? `Se lo mandaste hace ${dp} días. Si no te respondió, escríbele otra vez.` : `Se lo mandaste ${dp ? dp === 1 ? 'ayer' : `hace ${dp} días` : 'hoy'}. Espera hasta 3 días y vuelve a escribirle.`}</p>`;
  return `<li data-id="k${d.id}">${ini(d.id, nomD(d))}<div><small>${esc(nomD(d))}, debes ${esc(din(d.saldo))}</small><h3>${esc(t)}</h3><p>${esc(x)}</p>${seg}${b ? `<div class="op">${b}</div>` : ''}</div></li>`;
}
function masRapido(R) {
  const { A, meta } = R, L = [], pon = (t, x, b) => L.push([t, x, b]), I = E.ingresos.reduce((a, x) => a + x.monto, 0), ex = Math.max(50, Math.round(I * .1 / 50) * 50), q = asumir({ extra: ex });
  if (q.fin && (!A.fin || q.fin < A.fin)) pon(`Consigue ${din(ex)} más al mes`, `Un trabajo de fin de semana, horas extra o vender algo por tu cuenta. ${A.fin ? `Terminas ${dura(A.fin - q.fin)} antes.` : 'Con eso las deudas ya tienen final.'}`);
  const G = E.gastos.filter((g) => g.tipo === 'gusto' && g.monto > 0).sort((a, b) => b.monto - a.monto), gs = G.reduce((a, g) => a + g.monto, 0);
  if (gs) { const w = asumir({ recorta: gs / 2 }); pon(`Baja tus gustos a ${din(gs / 2)}`, `Empieza por «${G[0].nombre || 'el más grande'}». ${w.fin && A.fin && w.fin < A.fin ? `Terminas ${dura(A.fin - w.fin)} antes.` : `Son ${din(gs / 2)} más al mes para tus deudas.`}`); }
  const C = E.cobros.filter((c) => c.saldo > 0), cs = C.reduce((a, c) => a + c.saldo, 0), chica = E.deudas.filter((d) => d.saldo > 0).sort((a, b) => a.saldo - b.saldo)[0];
  if (cs) pon('Cobra lo que te deben', `Son ${din(cs)}. Lo que te llegue, directo a ${`«${nomD(meta ? R.de(meta) : chica)}»`}, antes de que se vaya en otra cosa.`, '<a class="bt" href="#medeben">Ver quién me debe</a>');
  if (chica && chica.saldo <= I) pon('Vende algo que no uses', `Con ${din(chica.saldo)} cierras «${nomD(chica)}» de una vez y tienes una deuda menos.`);
  if (!A.cabe) pon('No tapes esto con otro préstamo', 'Un préstamo nuevo suma otra cuota al mismo sueldo. Solo sirve si junta las que tienes, con menos interés y una cuota que sí te alcance.');
  return L;
}
function vConsejo() {
  const R = asesor(), { A } = R; $('k-tit').textContent = R.tit; $('k-txt').textContent = R.txt; $('k-todo').hidden = R.vacio; $('k-bot').hidden = !R.vacio; $('k-bot').innerHTML = R.sinIngreso ? '<a class="bt p" href="#tengo">Poner lo que me entra</a>' : '<button class="bt p" data-a="nueva">Agregar una deuda</button>'; if (R.vacio) return;
  $('k-gasto').hidden = !A.estimado; $('k-supone').textContent = `No has anotado tus gastos. Por ahora supongo la mitad de lo que te entra: ${din(A.vivir)}. Pon el tuyo y corrijo todo.`;
  const fila = (i, t, s, v) => `<li>${i}<span>${esc(t)}<small>${esc(s)}</small></span><b class="num">${esc(din(v))}</b></li>`, pt = (k) => `<i class="ini s" style="--k:${k}" aria-hidden="true"></i>`;
  $('k-rep').innerHTML = fila(pt('#cfd8d2'), 'Para vivir', A.estimado ? 'Lo estimo yo: corrígelo arriba' : 'Comida, casa, pasajes y lo demás', A.vivir) + A.partes.map((p) => ({ p, d: R.de(p) })).sort((a, b) => b.p.da - a.p.da).map(({ p, d }) => fila(ini(d.id, nomD(d), 1), nomD(d), p.da < 1 ? 'Por ahora espera' : p.vez ? `${din(p.vez)} ${cadaT(d.cada)}, si acepta` : p.meta ? 'La que atacas primero' : p.pide ? 'Su cuota' : 'Con lo que sobra', p.da)).join('') + (A.margen > 0 ? fila(pt('#8fd19e'), 'Para guardar', 'Para un imprevisto, y no volver a pedir', A.aparta + A.queda) : '');
  $('k-reps').textContent = `De ${din(A.ingreso)} que te entran al mes.`;
  $('k-cada').innerHTML = A.partes.slice().sort((a, b) => b.corto - a.corto || b.meta - a.meta || b.da - a.da).map((p) => consejoDe(p, R.de(p), A)).join('');
  $('k-mas').innerHTML = masRapido(R).map(([t, x, b]) => `<li><b>${esc(t)}</b><br>${esc(x)}${b ? `<br>${b}` : ''}</li>`).join('');
  if (!$('x-pr').value && document.activeElement.id !== 'x-pr') $('x-pr').placeholder = Math.round(E.deudas.reduce((t, d) => t + d.saldo, 0) / vale(verM())); dudas();
}
const mensajeProp = (...a) => enBase(() => mensajeProp0(...a)); // en tu moneda, no en la que estés mirando
function mensajeProp0(d, v, m) {
  const per = tipoDe(d)[2] === 'persona', cu = d.forma === 'cuotas', c = cadaT(d.cada), cierre = per ? '¿Te parece bien? Si quieres, lo dejamos por escrito.' : '¿Pueden aprobarlo? Indíquenme, por favor, si hay recargos y el total que pagaría, por escrito.', qu = per ? `lo que te debo, ${din(d.saldo)}` : `mi deuda de ${din(d.saldo)} («${nomD(d)}»)`;
  if (v && cu) return `Hola. Quiero pagar completo ${qu}. La cuota de ${din(d.pago || d.cuota)} ${c} no me está alcanzando y prefiero decirlo antes que fallar. Propongo ${din(v)} ${c}, fijo, empezando ya, hasta terminar.${atrasada(d) ? ' Lo atrasado lo pago al final.' : ''} ${cierre}`;
  if (v) return `Hola. Quiero pagar completo ${qu}. Este mes puedo dar ${din(v)} y el resto en partes, con fechas fijas. ${cierre}`;
  return `Hola. No me olvido de ${qu}. Ahora estoy ordenando mis pagos y no quiero prometer algo que no pueda cumplir. ${m ? `Puedo empezar a pagar ${enF(+m)}` : 'Puedo empezar a pagar el [fecha que puedas cumplir]'}, por partes y sin fallar. ${cierre}`;
}
const VISTAS = { camino: pintaCamino, consejo: vConsejo, hoy: vHoy, debo: vDebo, medeben: vDebo, tengo: vNumeros, plan: vPlan, pagos: vPagos, ruta: vRuta, metas: vMetas, futuro: vFuturo, consultas: vConsultas };
const actual = () => { const h = location.hash.slice(1); return VISTAS[h] ? h : 'hoy'; };
/* Cambia solo lo que cambió. Borrar una lista y dibujarla entera en cada toque hace parpadear la pantalla. */
function iguala(a, b) {
  let x = a.firstChild;
  for (const y of [...b.childNodes]) {
    const k = y.nodeType === 1 && y.dataset.id;
    if (k) { const m = [...a.children].find((c) => c.dataset.id === k); if (!m) { a.insertBefore(y, x); continue; } if (m !== x) { a.insertBefore(m, x); x = m; } }
    if (!x) { a.append(y); continue; }
    const sig = x.nextSibling;
    if (x.nodeName !== y.nodeName || x.nodeType === 1 && !k && x.dataset.id) { a.insertBefore(y, x); if (!(x.nodeType === 1 && x.dataset.id)) { x.remove(); x = sig; } continue; }
    if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; } else {
      if (!x.isEqualNode(y)) {
        for (const t of [...x.attributes]) if (!y.hasAttribute(t.name)) x.removeAttribute(t.name);
        for (const t of y.attributes) if (x.getAttribute(t.name) !== t.value) x.setAttribute(t.name, t.value);
        iguala(x, y);
      }
      if (x.nodeName === 'INPUT') x.checked = y.defaultChecked;
    }
    x = sig;
  }
  while (x) { const q = x.nextSibling; x.remove(); x = q; }
}
const HTML = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
['y-cob', 'y-cons', 'k-bot', 'k-rep', 'k-cada', 'k-mas', 'y-avb', 'y-ficha', 'y-bot', 'y-sem', 'manos', 'd-filtro', 'd-lista', 'c-lista', 's-ops', 's-lista', 's-saca', 'q-cal', 'q-dia', 'q-lista', 'reparto', 'palancas', 'senales', 'consejos', 'lins', 'mapa'].forEach((i) => {
  Object.defineProperty($(i), 'innerHTML', { get() { return HTML.get.call(this); }, set(h) { const t = document.createElement('template'); t.innerHTML = h; iguala(this, t.content); } });
});
let diaVisto = '';
function pintar() { $('ejemplo').hidden = !E.ejemplo; vCta(); VISTAS[actual()](); fechas(); mide(); diaVisto = hoyT(); }
function ver(sube) {
  const v = actual(), cara = v === 'medeben' ? 'debo' : v;
  document.querySelectorAll('[data-v]').forEach((d) => { d.hidden = d.dataset.v !== cara; });
  const util = !['hoy', 'debo', 'tengo', 'plan'].includes(cara), deHoy = cara === 'camino'; $('sub').hidden = !util;
  const vuelve = $('sub').querySelector('a'); vuelve.href = deHoy ? '#hoy' : '#plan'; vuelve.textContent = deHoy ? '‹ Volver a Hoy' : '‹ Volver al plan';
  document.querySelectorAll('nav a').forEach((a) => a.hash === '#' + (deHoy ? 'hoy' : util ? 'plan' : cara) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  pintar(); if (sube) { scrollTo(0, 0); bajaA(); }
}
function avisa(t, deshace) {
  const c = $('toast'); c.querySelector('p').textContent = t; c.querySelector('button').hidden = !deshace; c.hidden = false;
  clearTimeout(reloj); reloj = setTimeout(() => { c.hidden = true; }, 7000);
}
/* --- La cuenta: la nube vive en nube.js; aquí, lo que se ve --- */
let resuelve = null;
const AVISOS = { sin_avisos: 'Este navegador no pudo activar los avisos. Prueba con Chrome o instala la app.', sin_permiso: 'No diste permiso. Toca Activar otra vez y elige «Permitir».', espera: 'Espera unos segundos y vuelve a probar.', invalid_credentials: 'El correo o la clave no coinciden.', user_already_exists: 'Ese correo ya tiene cuenta. Elige «Ya tengo cuenta».', email_exists: 'Ese correo ya tiene cuenta. Elige «Ya tengo cuenta».',
  weak_password: 'Esa clave es muy fácil de adivinar. Prueba con otra más larga.', same_password: 'Esa ya es tu clave.', email_not_confirmed: 'Falta confirmar tu correo: abre el enlace que te llegó.', email_address_invalid: 'Ese correo no parece válido.', validation_failed: 'Revisa el correo y la clave.',
  email_address_not_authorized: 'La app todavía no puede enviar correos. Pídele ayuda a quien la administra.', over_email_send_rate_limit: 'La app todavía no puede enviar más correos por ahora. Prueba en una hora.', over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.', signup_disabled: 'Ahora no se pueden crear cuentas nuevas.',
  sin_red: 'No hay conexión con la nube. Revisa tu internet y prueba otra vez.', sin_guardar: 'Este navegador no deja guardar la sesión.', fuera: 'Tu sesión terminó. Vuelve a entrar.' };
async function prueba(b, nota, f) { b.disabled = true; try { await f(); } catch (e) { $(nota).textContent = AVISOS[e.codigo] || 'No se pudo. Prueba otra vez en un momento.'; } finally { b.disabled = false; } }
const vacio = (e) => !!e.ejemplo || !(e.fondo || e.deudas.length || e.cuentas.length || e.posibles.length || e.cobros.length || e.pagos.length || e.metas.length || e.movs.length || e.ingresos.concat(e.gastos).some((x) => x.monto));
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
  for (const [i, t] of [['ct-salir', 'Cerrar sesión'], ['ct-borra', 'Borrar mis datos de CrediCero']]) { delete $(i).dataset.si; $(i).textContent = t; }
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
    cambiar({ ...base, ejemplo: false, ingresos: d.ingresos, gastos: d.gastos }, `Listo: media de ${d.meses.length} ${d.meses.length === 1 ? 'mes' : 'meses'}. Quita de los gastos lo que anotes en Deudas.`);
  } else if (o && Array.isArray(o.ingresos) && Array.isArray(o.gastos)) cambiar(o, 'Copia cargada.');
  else avisa('No reconozco ese respaldo.');
}

/* Una tarjeta abierta a la vez: así no se mezcla la lista de una deuda con la siguiente. */
document.addEventListener('click', (ev) => {
  const e = ev.target.closest('.tj>summary'), d = e && e.parentNode; if (!d || d.open) return;
  const L = [...d.parentNode.querySelectorAll('.tj[open]')]; L.forEach((x) => { x.open = false; }); if (L.length) requestAnimationFrame(() => d.scrollIntoView({ block: 'start' }));
});
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const { a, l, i } = b.dataset;
  if (b.closest('#dlg-mas')) $('dlg-mas').close();
  if (a === 'mas') { const x = { id: uid(), nombre: '', monto: 0, dia: 0, clase: 'mora', repite: 'no', tipo: l === 'posibles' ? 'probable' : 'necesario', saldo: 0, tasa: 0, cuota: 0, total: 0, guardado: 0, fecha: '' }; E[l].push(x); guardar(); listas(); pintar(); $(`${l}-${x.id}-nombre`).focus(); }
  if (a === 'quitar') { const n = E[l][i].nombre; cambiar({ ...E, [l]: E[l].filter((_, j) => j !== +i) }, n ? `Quitaste «${n}».` : 'Fila quitada.'); }
  if (a === 'propio') { cambiar(VACIO(), 'Listo, agrega tu primera deuda.'); tocada = ''; location.hash = 'hoy'; abreDeuda(); }
  if (a === 'elimina') abreElimina(b.dataset.d);
  if (a === 'varias') abreVarias(b.dataset.t === 'cobros');
  if (a === 'borra1' || a === 'borratodo') elimina([b.dataset.d], a === 'borratodo');
  if (a === 'borravarias') elimina(marcadas(), $('bo-pagos').checked);
  if (a === 'saldada') { const q = buscaB(b.dataset.d); $('dlg-borra').close(); if (q) q.l === 'cuentas' ? pagaCuenta(q.x.id) : q.l === 'cobros' ? cobrar(q.x.id, q.x.saldo, hoyT(), true) : anotar(q.x.id, q.x.saldo, hoyT(), 'extra'); }
  if (a === 'nueva') abreDeuda();
  if (a === 'pago') abrePago(b.dataset.d, b.dataset.f, b.dataset.t);
  if (a === 'lista') { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); muestraCuotas(b.dataset.d); }
  if (a === 'todas') { const k = b.dataset.d; todas.has(k) ? todas.delete(k) : todas.add(k); vDebo(); vCobros(); }
  if (a === 'marca') marcaCuota(b.dataset.d, b.dataset.k, +b.dataset.m, b.getAttribute('aria-checked') === 'true');
  if (a === 'pague') { const d = E.deudas.find((x) => x.id === b.dataset.d), p = M.pendientes(d, E.pagos, hoyT())[0]; if (p) anotar(d.id, Math.round(p.falta * 100) / 100, hoyT(), 'cuota'); }
  if (a === 'editar') { if ($('dlg-pago').open) $('dlg-pago').close(); abreDeuda(b.dataset.d); }
  if (a === 'anotar' || a === 'frase') { $('f-frase').reset(); $('fr-nota').hidden = $('fr-ok').hidden = true; $('dlg-mas').showModal(); $(a === 'frase' ? 'fr' : 'dlg-mas').focus(); }
  if (a === 'nuevacuenta') abreCuenta();
  if (a === 'editacuenta') abreCuenta(b.dataset.d);
  if (a === 'mov') abreMov(b.dataset.t);
  if (a === 'rapida') { const q = RAPIDAS.find((x) => x[0] === b.dataset.n); $('cu-nombre').value = q[0]; $('cu-clase').value = q[1]; $('cu-monto').focus(); }
  if (a === 'pagacuenta') pagaCuenta(b.dataset.d);
  if (a === 'hecho') { if (b.dataset.c === 'cuenta') pagaCuenta(b.dataset.d); else anotar(b.dataset.d, Math.round(b.dataset.m * 100) / 100, hoyT(), b.dataset.t === 'extra' ? 'extra' : 'cuota'); }
  if (a === 'llego') { const h = hoyT(); cambiar({ ...E, fondo: E.fondo + +b.dataset.m, fondoAl: h, posibles: E.posibles.filter((x) => !(x.tipo === 'seguro' && x.fecha && x.fecha <= h)) }, 'Dinero actualizado.'); }
  if (a === 'negociar') { const D = b.dataset, d = E.deudas.find((x) => x.id === D.d); abreMensaje('Mensaje para negociar', consejoTrato(d) + ' Cambia lo que está entre corchetes.', mensaje(D.d, +D.m, +D.t, D.f)); }
  if (a === 'cobro') abreCobro();
  if (a === 'proponle') { const d = E.deudas.find((x) => x.id === b.dataset.d); if (d) abreMensaje('Tu propuesta', 'Léelo y cámbialo a tu manera. No ofrezcas más de lo que puedas cumplir.', mensajeProp(d, +b.dataset.m, +b.dataset.e)); }
  if (a === 'mande') { const d = E.deudas.find((x) => x.id === b.dataset.d); if (d) cambiar({ ...E, deudas: E.deudas.map((y) => y === d ? { ...y, propuso: b.dataset.q ? '' : hoyT() } : y) }, b.dataset.q ? 'Marca quitada.' : `Anotado. Si «${nomD(d)}» no responde en 3 días, te lo recuerdo en Hoy.`); }
  if (a === 'acepta') { const h = hoyT(), v = +b.dataset.m, d = E.deudas.find((x) => x.id === b.dataset.d); if (d && v > 0) { const x = { ...d, pago: d.cada === 'mes' ? 0 : v, cuota: v * M.porMes(d.cada), alta: h, propuso: '' }; cambiar({ ...E, deudas: E.deudas.map((y) => y === d ? { ...x, ...M.inicio(x, E.pagos, h, 0) } : y) }, `Listo: «${nomD(d)}» queda en ${din(v)} ${cadaT(d.cada)}, desde hoy.`); } }
  if (a === 'gastovivir') { const v = M.leerNumero($('k-viv').value); if (v > 0) cambiar({ ...E, gastos: E.gastos.filter((g) => g.monto > 0).concat({ id: uid(), nombre: 'Gastos de vivir', monto: v, tipo: 'necesario' }) }, `Anotado: ${din(v)} al mes para vivir. Ya corregí tus consejos.`); else { avisa('Escribe cuánto gastas al mes.'); $('k-viv').focus(); } }
  if (a === 'yapague') { const mia = E.deudas.some((x) => x.id === b.dataset.d), i = mia ? 'nd-ya' : 'co-ya'; mia ? abreDeuda(b.dataset.d) : abreCobro(b.dataset.d); $(i).scrollIntoView({ block: 'center' }); $(i).focus(); $(i).select(); }
  if (a === 'previa') { const mia = E.deudas.some((x) => x.id === b.dataset.d), copia = JSON.stringify(E), x = E[mia ? 'deudas' : 'cobros'].find((y) => y.id === b.dataset.d);
    if (x && x.previas) { const v = x.previo / x.previas; fijar(x, Math.round((x.saldo + v) * 100) / 100, mia ? E.pagos : E.recibos); x.previas--; x.previo = Math.round((x.previo - v) * 100) / 100; cambiar(E, `Desmarcada. ${mia ? 'Te faltan' : 'Te debe'} ${din(x.saldo)}.`); previo = copia; } }
  if (a === 'aldia') { const k = b.dataset.d, l2 = E.deudas.some((x) => x.id === k) ? 'deudas' : 'cobros', L = l2 === 'deudas' ? E.pagos : E.recibos, h = hoyT();
    cambiar({ ...E, [l2]: E[l2].map((x) => x.id === k ? { ...x, ...M.inicio({ ...x, alta: h }, L, h, 0) } : x) }, 'Listo: las cuotas cuentan desde hoy.'); }
  if (a === 'editacobro') abreCobro(b.dataset.d);
  if (a === 'recibo') abreRecibo(b.dataset.d, b.dataset.t);
  if (a === 'mepago') { const p = tocaC(E.cobros.find((x) => x.id === b.dataset.d))[0]; if (p) cobrar(b.dataset.d, Math.round(p.falta * 100) / 100, hoyT(), true); }
  if (a === 'cobrale') abreMensaje('Mensaje para cobrar', 'Cámbialo a tu manera. En WhatsApp eliges a quién se lo mandas.', mensajeCobro(E.cobros.find((x) => x.id === b.dataset.d)));
  if (a === 'borrarecibo') { const k = b.dataset.p; quitaRecibos((x) => x.id === k, 'Cobro borrado.'); }
  if (a === 'whats') window.open('https://wa.me/?text=' + encodeURIComponent($('mj-txt').value), '_blank', 'noopener');
  if (a === 'avabre') { vAvisos(); $('dlg-avisos').showModal(); }
  if (a === 'avsi') await prueba(b, 'av-nota', async () => { await Nube.avisar(); E.avisos.on = true; guardar(); await Nube.subeAvisos(true); vAvisos('Listo. Manda uno de prueba para ver cómo llega.'); pintar(); });
  if (a === 'avno') await prueba(b, 'av-nota', async () => { if (await Nube.calla() === 0) { E.avisos.on = false; guardar(); } vAvisos('Este equipo ya no recibe avisos.'); pintar(); });
  if (a === 'avprueba') await prueba(b, 'av-nota', async () => { const r = await Nube.pruebaAviso(); $('av-nota').textContent = r.bien ? 'Enviado. Debe llegar en unos segundos.' : 'No llegó a ningún equipo. Apágalos y actívalos otra vez.'; });
  if (a === 'copiamsj') { try { await navigator.clipboard.writeText($('mj-txt').value); $('dlg-msj').close(); avisa('Mensaje copiado.'); } catch (e) { $('mj-txt').select(); } }
  if (a === 'borrapago') { const k = b.dataset.p; quitaPagos((x) => x.id === k, 'Pago borrado.'); }
  if (a === 'mes') { calMes = M.masMes(calMes, +b.dataset.n); vPagos(); }
  if (a === 'dia') { calDia = calDia === b.dataset.f ? '' : b.dataset.f; vPagos(); }
  if (a === 'avisos') avisos();
  if (a === 'pgn') { pgN += +b.dataset.n; montoPago(); }
  if (a === 'vermas') { todoPlan = !todoPlan; vPlan(); }
  if (a === 'cerrar') b.closest('dialog').close();
  if (a === 'cuenta') { $('dlg-avisos').close(); abreCta(); }
  if (a === 'sinc') { await Nube.sincroniza(); vCta(); }
  if (a === 'elige') { const f = resuelve; resuelve = null; $('dlg-elige').close(); f && f(b.dataset.q); }
  if (a === 'olvide') { const c = $('ct-correo').value.trim(); if (!c) { $('ct-nota').textContent = 'Escribe tu correo arriba y vuelve a tocar.'; $('ct-correo').focus(); } else await prueba(b, 'ct-nota', async () => { await Nube.olvide(c); $('ct-nota').textContent = 'Si ese correo tiene cuenta, te llegará un enlace para poner una clave nueva.'; }); }
  if (a === 'salir') { await Nube.sincroniza(); if (Nube.pendiente() && !b.dataset.si) { b.dataset.si = 1; b.textContent = 'Salir y perder lo no subido'; $('ct-est').textContent = 'Hay cambios que aún no llegan a tu cuenta. Si sales ahora, se pierden.'; } else await prueba(b, 'ct-est', async () => { await Nube.salir(); $('dlg-cta').close(); location.hash = 'hoy'; avisa('Sesión cerrada. Tus datos siguen en tu cuenta.'); }); }
  if (a === 'borracta') { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Sí, borrar para siempre'; $('ct-est').textContent = 'Se borra todo lo que anotaste en CrediCero, aquí, en la nube y en tus otros equipos. Tu correo y tu clave siguen sirviendo, y tus otras apps no se tocan. No se puede deshacer.'; $('ct-est').scrollIntoView({ block: 'nearest' }); } else await prueba(b, 'ct-est', async () => { await Nube.borrarDatos(); $('dlg-cta').close(); location.hash = 'hoy'; avisa('Tus datos de CrediCero se borraron.'); }); }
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
/* --- Elegir de una lista o una fecha ---
   En lugar del menú del celular, una ficha de la app. El campo real sigue
   debajo: guarda el valor y avisa del cambio igual que siempre. */
let campo = null, opMes = '', opAnos = false;
const PALOMA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const campoDe = (t) => { const l = t.closest && t.closest('label'); return l && l.querySelector('select.in,input[type=date]'); };
function abreCampo(c) {
  campo = c; const l = c.closest('label').cloneNode(true); l.querySelectorAll('select,input').forEach((x) => x.remove()); $('op-tit').textContent = l.textContent.trim();
  if (c.type === 'date') { opAnos = false; opMes = (c.value || hoyT()).slice(0, 7); pintaMes(); }
  else {
    const op = (o) => `<button type="button" role="radio" aria-checked="${o.selected}" data-op="${esc(o.value)}"><span>${esc(o.textContent)}</span>${o.selected ? PALOMA : ''}</button>`;
    $('op-cuerpo').innerHTML = `<div class="opc" role="radiogroup" aria-labelledby="op-tit">${[...c.children].map((x) => x.tagName === 'OPTGROUP' ? `<h3>${esc(x.label)}</h3>${[...x.children].map(op).join('')}` : op(x)).join('')}</div>`;
  }
  { const o = c.closest('[data-c]'); $('dlg-op').dataset.c = o ? o.dataset.c : 'verde'; } $('dlg-op').showModal(); const s = $('op-cuerpo').querySelector('[aria-checked=true],[aria-pressed=true]'); if (s) { s.scrollIntoView({ block: 'center' }); s.focus({ preventScroll: true }); }
}
function pintaMes() {
  const [a, m] = opMes.split('-').map(Number), h = hoyT(), max = campo.max || '9999', v = campo.value, MES = MES_L, mas = (n) => { const f = local(h); f.setDate(f.getDate() + n); return f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0'); };
  const cab = `<div class="tit"><button type="button" class="bt" data-paso="-1" aria-label="${opAnos ? 'Año' : 'Mes'} anterior">‹</button><button type="button" class="bt mesb" data-anos aria-live="polite">${opAnos ? a : MES[m - 1][0].toUpperCase() + MES[m - 1].slice(1) + ' ' + a}</button><button type="button" class="bt" data-paso="1" aria-label="${opAnos ? 'Año' : 'Mes'} siguiente">›</button></div>`;
  if (opAnos) { $('op-cuerpo').innerHTML = cab + `<div class="meses">${MES.map((t, i) => { const k = a + '-' + String(i + 1).padStart(2, '0'); return `<button type="button" data-mes="${k}" aria-pressed="${k === v.slice(0, 7)}"${k > max.slice(0, 7) ? ' disabled' : ''}>${t}</button>`; }).join('')}</div>`; return; }
  const n = new Date(a, m, 0).getDate(), va = (new Date(a, m - 1, 1).getDay() + 6) % 7, rap = (max < '9999' ? [['Hoy', 0], ['Ayer', -1], ['Hace una semana', -7]] : [['Hoy', 0], ['Mañana', 1], ['En una semana', 7]]);
  $('op-cuerpo').innerHTML = cab + `<div class="cal">${['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'].map((x) => `<span>${x}</span>`).join('')}${'<div></div>'.repeat(va)}${Array.from({ length: n }, (_, i) => { const k = opMes + '-' + String(i + 1).padStart(2, '0'); return `<button type="button" data-op="${k}" aria-pressed="${k === v}" aria-label="${diaLargo(k)}"${k === h ? ' class="hoy"' : ''}${k > max ? ' disabled' : ''}>${i + 1}</button>`; }).join('')}</div>` +
    `<div class="op" style="margin-top:14px">${rap.map(([t, x]) => `<button type="button" class="bt" data-op="${mas(x)}">${t}</button>`).join('')}${v && !campo.required ? '<button type="button" class="bt" data-op="">Sin fecha</button>' : ''}</div>`;
}
document.addEventListener('click', (ev) => { const b = ev.target.closest('.mon,#b-mon'); if (b) { ev.preventDefault(); abreMoneda(b.id ? null : b.parentNode.querySelector('input')); } });
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('close', () => d.querySelectorAll('input').forEach((c) => { if (c.mon !== undefined) { const v = c.value; c.mon = verM() === E.moneda ? '' : verM(); c.value = v; } })));
$('dlg-op').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.mon) { const c = paraM, m = b.dataset.mon; $('dlg-op').close(); if (c) monedaCampo(c, m); else { enM = m === E.moneda ? '' : m; guardaM('ver', enM); repintaM(); } }
  else if ('tcok' in b.dataset || 'tcno' in b.dataset) { miCambio = { base: E.moneda }; if ('tcok' in b.dataset) $('op-cuerpo').querySelectorAll('[data-tc]').forEach((i) => { const v = M.leerNumero(i.value, true); if (v > 0) miCambio[i.dataset.tc] = v; }); guardaM('micambio', miCambio); $('dlg-op').close(); repintaM(); avisa('Tipo de cambio guardado.'); }
});
$('dlg-op').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (ev.target === $('dlg-op')) return $('dlg-op').close(); if (!b) return; const D = b.dataset;
  if (D.paso) { if (opAnos) opMes = (+opMes.slice(0, 4) + +D.paso) + opMes.slice(4); else opMes = M.masMes(opMes, +D.paso); pintaMes(); $('op-cuerpo').querySelector(`[data-paso="${D.paso}"]`).focus(); }
  else if ('anos' in D) { opAnos = !opAnos; pintaMes(); }
  else if (D.mes) { opMes = D.mes; opAnos = false; pintaMes(); }
  else if ('op' in D) { const c = campo; $('dlg-op').close(); if (c.value !== D.op) { c.value = D.op; c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); } }
});
document.addEventListener('click', (ev) => { const c = campoDe(ev.target); if (c && !c.disabled) { ev.preventDefault(); abreCampo(c); } });
document.addEventListener('keydown', (ev) => {
  const t = ev.target; if (t.matches && t.matches('select.in,input[type=date]') && (ev.key === 'Enter' || ev.key === ' ' || t.tagName === 'SELECT' && /^Arrow(Up|Down)$/.test(ev.key))) { ev.preventDefault(); abreCampo(t); }
  const g = t.closest && t.closest('.opc'); if (g && /^Arrow(Up|Down)$/.test(ev.key)) { ev.preventDefault(); const L = [...g.querySelectorAll('button')], x = L[L.indexOf(t) + (ev.key === 'ArrowDown' ? 1 : -1)]; if (x) x.focus(); }
});
/* La fecha se lee en palabras. Solo donde el navegador deja escribir encima. */
if (/Chrome\//.test(navigator.userAgent)) document.documentElement.classList.add('fl');
function fechas() { document.querySelectorAll('input[type=date]').forEach((c) => { const v = c.value; c.dataset.t = v ? local(v).getDate() + ' ' + MES_C[local(v).getMonth()] + ' ' + v.slice(0, 4) : 'Elegir'; c.classList.toggle('nada', !v); }); }
for (const t of ['click', 'input', 'submit', 'keyup', 'hashchange', 'load']) addEventListener(t, () => { fechas(); requestAnimationFrame(fechas); });
/* Las cifras grandes se achican según su largo: caben igual S/ 80 que COP$ 1,075,667,856. */
const mide = () => document.querySelectorAll('.enorme,.cifras b,.tj>summary>strong').forEach((e) => {
  const n = e.textContent.length; e.style.setProperty('--n', Math.max(n, 4)); if (e.matches('strong')) e.parentNode.classList.toggle('largo', n > 9);
});
mide(); if (window.MutationObserver) new MutationObserver(mide).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
/* Toda ficha se cierra con la X de arriba a la derecha, aunque se haya bajado. */
document.querySelectorAll('dialog').forEach((d) => d.insertAdjacentHTML('afterbegin', `<button type="button" class="cierra" data-a="cerrar" aria-label="Cerrar">${X}</button>`));
/* En pantalla grande hay sitio: los bloques de «Dinero» salen abiertos. */
if (innerWidth >= 820) document.querySelectorAll('.bloque').forEach((d) => { d.open = true; });
$('fr').addEventListener('input', notaFrase); $('f-frase').addEventListener('submit', (ev) => { ev.preventDefault(); sigueFrase(); });
$('dlg-mas').addEventListener('click', (ev) => { if (ev.target === $('dlg-mas')) $('dlg-mas').close(); });
document.addEventListener('input', (ev) => {
  const t = ev.target, { l, i, k } = t.dataset, v = t.value;
  if (t.closest('dialog')) { if (t.closest('#dlg-borra')) cuentaVarias(); else if (t.name === 'ctmodo') modoCta(); else if (t.id === 'ct-ver') $('ct-clave').type = t.checked ? 'text' : 'password'; else if (t.id === 'pg-deuda') sugiere(); else if (t.closest('#dlg-cobro')) { tecleaCobro(t.id.slice(3)); notaCobro(); } else if (t.id === 'av-hora' || t.id === 'av-monto') { E.avisos.hora = +$('av-hora').value; E.avisos.monto = $('av-monto').checked; guardar(); Nube.subeAvisos().then(() => vAvisos('Guardado.'), () => vAvisos('Guardado aquí. Se sube cuando haya conexión.')); } else if (t.closest('#dlg-mov')) notaMov(); else if (t.name === 'pgtipo') { pgN = 1; montoPago(true); } else if (t.closest('#dlg-pago')) { if (t.id === 'pg-monto' && ['cuota', 'todo'].includes(tipoPago())) marca('pgtipo', 'otro'); notaPago(); } else if (t.closest('#dlg-deuda')) { if (t.id === 'nd-tipo') porTipo(); tecleaDeuda(t.id.slice(3)); notaDeuda(); } return; }
  if (/^x-/.test(t.id)) return dudas();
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
  else if (t.id === 'tema') { try { localStorage.setItem('consejero_tema', v); } catch (e) { /* sin guardar */ } const R = document.documentElement; if (v === 'auto') delete R.dataset.theme; else R.dataset.theme = v === 'oscuro' ? 'dark' : 'light'; ver(); return; }
  else if (t.id === 'moneda') { E.moneda = v; enM = ''; guardaM('ver', ''); visteMontos(true); }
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
  const id = $('pg-deuda').value, t0 = tipoPago(), tipo = t0 === 'todo' || t0 === 'otro' && !$('pg-cu').checked ? 'extra' : t0 === 'interes' ? t0 : 'cuota'; $('dlg-pago').close(); anotar(id, m, f, tipo, $('pg-resta').checked);
});
$('f-cobro').addEventListener('submit', (ev) => {
  ev.preventDefault(); const { d, fe, mal } = leeCobro(), h = hoyT(); if (mal) { notaCobro(); $('co-nota2').scrollIntoView({ block: 'center' }); return; }
  const falta = !d.nombre ? 'quién te debe' : d.forma === 'cuotas' && !d.saldo && !d.cuota ? 'cuántas cuotas son y de cuánto es cada una' : !d.saldo ? 'cuánto te debe en total' : d.forma === 'cuotas' && !d.cuota ? 'cuántas cuotas son' : d.forma !== 'libre' && !fe ? d.forma === 'cuotas' ? 'la fecha del próximo pago' : 'la fecha' : '';
  if (falta) { $('co-nota2').textContent = `Falta ${falta}.`; return; }
  $('dlg-cobro').close();
  if (editaP) {
    const copia = JSON.stringify(E); mio(); const x = E.cobros.find((y) => y.id === editaP), { saldo, id, ...resto } = d; if (Math.abs(resto.tasa - x.tasa) < .02) resto.tasa = x.tasa;
    if (Math.abs(saldo - x.saldo) > .005 || resto.tasa !== x.tasa) fijar(x, saldo, E.recibos);
    Object.assign(x, resto); cambiar(E, 'Cambios guardados.'); previo = copia; if (d.forma === 'cuotas') muestraCuotas(x.id); return;
  }
  const antes = E.ejemplo ? limpiar(VACIO()) : E, nid = uid(), sale = $('co-sale').checked;
  cambiar({ ...antes, fondo: sale ? Math.max(0, antes.fondo - d.saldo) : antes.fondo, cobros: antes.cobros.concat({ ...d, id: nid, base: d.saldo, desde: h }) }, `Anotado: ${d.nombre} te debe ${din(d.saldo)}.${d.forma === 'cuotas' ? ' Marca aquí cada cuota que te pague.' : ''}`); if (d.forma === 'cuotas') muestraCuotas(nid);
});
$('f-recibo').addEventListener('submit', (ev) => {
  ev.preventDefault(); const m = M.leerNumero($('re-monto').value), f = $('re-fecha').value; if (!m || !f || f > hoyT()) { $('re-nota').textContent = !m ? 'Pon cuánto te pagó.' : 'La fecha no puede ser futura.'; return; }
  $('dlg-recibo').close(); cobrar(cobrando, m, f, $('re-suma').checked, { solo: cobraSolo });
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
  ev.preventDefault(); const { d, q, n, mal } = leeDeuda(), h = hoyT(); if (d.forma === 'cuotas' && mal) { notaDeuda(); $('nd-nota').scrollIntoView({ block: 'center' }); return; }
  if (!d.nombre || !d.saldo || (d.forma === 'cuotas' && !d.cuota) || (d.forma === 'fecha' && !d.fecha)) { $('nd-nota').textContent = `Falta ${!d.nombre ? 'el nombre' : !d.saldo ? 'cuánto debes' : d.forma === 'fecha' ? 'la fecha acordada' : 'cuántas cuotas son o de cuánto es cada una'}.`; return; }
  if (q === 'n' && (!n || M.porVez(d) * n < d.saldo * .999)) { notaDeuda(); $('nd-nota').scrollIntoView({ block: 'center' }); return; }
  $('dlg-deuda').close();
  if (editando) {
    const copia = JSON.stringify(E); mio(); const x = E.deudas.find((y) => y.id === editando), { saldo, id, ...resto } = d;
    if (Math.abs(saldo - x.saldo) > .005 || Math.abs(resto.tasa - x.tasa) > .01) fijar(x, saldo);
    Object.assign(x, resto); E.pagos.forEach((p) => { if (p.deuda === x.id) p.nombre = d.nombre; });
    cambiar(E, 'Cambios guardados.'); previo = copia; if (d.forma === 'cuotas') muestraCuotas(id); return;
  }
  const antes = E.ejemplo ? VACIO() : E, nid = uid();
  cambiar({ ...antes, deudas: (antes.deudas || []).concat({ ...d, id: nid, base: d.saldo, desde: h }) }, d.forma === 'cuotas' ? `Agregaste «${d.nombre}». Marca aquí cada cuota que pagues.` : `Agregaste «${d.nombre}».`); if (d.forma === 'cuotas') muestraCuotas(nid);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && diaVisto !== hoyT() && !document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) pintar(); });
addEventListener('hashchange', () => ver(true));

listas(); ver(); traeCambio(); Nube.inicia({
  lee: () => E, limpia: limpiar, avisos: () => E.avisos.on && !E.ejemplo ? { lista: avisosLista(), hora: E.avisos.hora } : null, vacio: () => vacio(E), estado: vCta,
  ocupado: () => !!document.querySelector('dialog[open]:not(#dlg-cta)') || document.activeElement.matches('main select, main textarea, main input:not([type=radio],[type=checkbox],[type=range],[type=file])'),
  pon: (o) => { previo = null; $('toast').hidden = true; E = o; extra = 0; guardar(); listas(); ver(); },
  nuevo: () => { previo = null; E = limpiar(EJEMPLO()); extra = 0; guardar(); listas(); ver(); },
  elige: () => Promise.resolve("juntar"), elige0: (m, o) => new Promise((f) => { resuelve = f; const c = (e) => `${e.deudas.length} ${e.deudas.length === 1 ? 'deuda' : 'deudas'} y ${e.cuentas.length} ${e.cuentas.length === 1 ? 'cuenta por pagar' : 'cuentas por pagar'}`; $('el-txt').textContent = `En este equipo tienes ${c(m)}. En tu cuenta hay ${c(o)}. ¿Con qué te quedas?`; $('dlg-elige').showModal(); }) });
guardar();
if (Nube.hay) Nube.delCorreo().then((t) => { if (t === 'recovery') { abreCta(); $('ct-nota2').textContent = 'Escribe tu clave nueva y guárdala.'; $('ct-nueva').focus(); } else if (t === 'signup') avisa('Correo confirmado. Tu cuenta ya se sincroniza.'); else if (t === 'vencido') avisa('Ese enlace ya no sirve. Pide otro.'); }).catch(() => avisa('No pude abrir ese enlace. Prueba otra vez.'));
/* Se actualiza sola: mira si hay versión nueva al abrir y al volver a la app, y
   recarga cuando no estás escribiendo. Si no puede, lo avisa con un botón.
   Lo anotado ya está guardado. */
const MIA = +$('version').textContent.replace(/\D/g, '');
try { const v = +localStorage.getItem('consejero_version'); localStorage.setItem('consejero_version', MIA); if (v && v < MIA) avisa(`Listo, ya tienes la Versión ${MIA}.`); } catch (e) { /* sin guardar */ }
if (false) { try {
  const SW = navigator.serviceWorker; let nueva = false;
  const libre = () => !document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
  const recarga = () => { if (nueva && (document.hidden || libre()) && !document.querySelector('dialog[open]')) { nueva = false; location.reload(); } };
  const habia = !!SW.controller;
  if (SW.addEventListener) SW.addEventListener('controllerchange', () => { if (habia) { nueva = true; $('hay-nueva').hidden = false; recarga(); } });
  const mira = () => SW.getRegistration().then((r) => r && r.update()).catch(() => {});
  SW.register('sw.js', { updateViaCache: 'none' }).then(() => { document.addEventListener('visibilitychange', () => { if (!document.hidden) mira(); recarga(); }); }).catch(() => {});
  document.addEventListener('close', () => setTimeout(recarga, 1500), true); document.addEventListener('focusout', () => setTimeout(recarga, 1500));
  $('b-nueva').onclick = () => location.reload();
  /* El botón pregunta al servidor qué versión hay y, si es más nueva, la trae ya. */
  $('b-act').onclick = async () => {
    const b = $('b-act'); if (b.disabled) return; b.disabled = true; b.textContent = 'Buscando…';
    try {
      const r = await fetch('sw.js?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('red');
      const hay = +((await r.text()).match(/consejero-v(\d+)/) || [])[1]; if (!hay) throw new Error('red');
      if (hay <= MIA) { avisa(`Ya tienes la última: Versión ${MIA}.`); return; }
      b.textContent = `Bajando la Versión ${hay}…`; await mira();
      // Al terminar de bajar se recarga sola. Si tarda, se borra la copia vieja y se abre desde internet.
      await new Promise((ok) => setTimeout(ok, 12000));
      for (const k of await caches.keys()) if (k.startsWith('consejero-') && k !== 'consejero-v' + hay) await caches.delete(k);
      location.reload();
    } catch (e) { avisa('No pude buscar. Revisa tu internet y prueba otra vez.');
    } finally { b.disabled = false; b.textContent = 'Buscar actualización'; }
  };
} catch (e) { /* sin sw.js: normal */ } }
/* MANDO: lo que Deudas le cuenta al resto. */
(() => {
  const N = window.parent.NIDO, MON = { 'S/': 'PEN', 'US$': 'USD' };
  const vivos = (e) => new Set([...e.pagos, ...e.recibos, ...e.movs].map((x) => x.id));
  /* Lo que se quitó aquí también se quita de tu cuenta. */
  const fueron = (A) => { if (callado || A.ejemplo || E.ejemplo) return; const hay = vivos(E), l = [...A.pagos, ...A.recibos, ...(E.movs.length < A.movs.length ? A.movs : [])].map((x) => x.id).filter((i) => !hay.has(i)); if (l.length) N.quitados(l); };
  const cambia0 = cambiar; let callado = false;
  /* Un pago, un cobro o un gasto anotado aquí también se mueve en tu cuenta. */
  cambiar = (nuevo, texto) => {
    const a = JSON.stringify(E), A = JSON.parse(a), ya = vivos(A); cambia0(nuevo, texto); fueron(A);
    if (callado || A.ejemplo || E.ejemplo || !MON[E.moneda]) return;
    const n = (l) => E[l].filter((x) => !ya.has(x.id)), pg = n('pagos').filter((x) => x.cuenta || !x.cerrado), rc = n('recibos').filter((x) => x.suma > 0), mv = n('movs');
    if (pg.length + rc.length + mv.length > 12) return;
    const s = (l, k = 'monto') => l.reduce((t, x) => t + x[k], 0), manda = (l, tipo, m, t, cat) => { if (l.length && m > 0) N.movio({ tipo, m, t, cat, ids: l.map((x) => x.id), mon: MON[E.moneda], antes: a }); };
    manda(pg, 'out', s(pg), pg[0] && pg[0].nombre || 'Pago de deuda', 'Deudas');
    manda(rc, 'in', s(rc, 'suma'), rc[0] && rc[0].nombre || 'Me pagaron', 'Ingreso');
    mv.forEach((x) => manda([x], x.tipo === 'ingreso' ? 'in' : 'out', x.monto, x.nombre || (x.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'), ''));
  };
  const pinta = () => { listas(); ver(); };
  const lasDe = (d, P) => (d.forma === 'cuotas' ? M.cronograma(d, P, hoyT(), 60).lista : M.pendientes(d, P, hoyT())).filter((x) => x.falta > 0);
  const proximas = (dias) => { if (E.ejemplo) return []; const max = new Date(Date.parse(hoyT() + 'T00:00:00Z') + dias * 864e5).toISOString().slice(0, 10), L = [];
    E.deudas.filter((d) => d.saldo > 0).forEach((d) => lasDe(d, E.pagos).filter((x) => x.fecha && x.fecha <= max).forEach((x) => L.push({ id: d.id, mes: x.mes || '', f: x.fecha, t: nomD(d), m: x.falta, mon: MON[E.moneda] || '' })));
    E.cuentas.filter((c) => c.monto > 0 && c.fecha && c.fecha <= max).forEach((c) => L.push({ id: c.id, k: 'cuenta', f: c.fecha, t: c.nombre || 'Cuenta', m: c.monto, mon: MON[E.moneda] || '' }));
    return L.sort((a, b) => a.f < b.f ? -1 : 1); };
  window.APP = {
    lista: () => true, vista: (v) => { if (actual() === v) { scrollTo(0, 0); ver(); } else location.hash = v; }, donde: actual,
    estado: () => ({ ejemplo: E.ejemplo, mon: MON[E.moneda] || '', debo: E.ejemplo ? 0 : E.deudas.reduce((a, d) => a + d.saldo, 0) + E.cuentas.reduce((a, c) => a + (c.monto || 0), 0), meDeben: E.ejemplo ? 0 : E.cobros.reduce((a, c) => a + c.saldo, 0), prox: proximas(10), n: E.deudas.length,
      fin: !E.ejemplo && conDinero() && E.deudas.some((d) => d.saldo > 0) ? ((p) => p.fin > 0 && p.fechaFin ? mesLargo(p.fechaFin) : '')(plan().p) : '' }),
    /* En cuántos meses llegas a cero si pagas tus cuotas y además esto cada mes. */
    llego: (x) => { const V = E.deudas.filter((d) => d.saldo > 0); if (E.ejemplo || !V.length) return null; try { const r = M.pagar(V, x, 'avalancha'); return r.interes === null ? 0 : r.meses; } catch (e) { return null; } },
    futuro: (n) => proximas(n), abiertas: () => E.deudas.filter((d) => d.saldo > 0).map((d) => ({ t: nomD(d), m: d.saldo })),
    entradas: () => (E.ejemplo || E.moneda !== 'S/' ? [] : E.ingresos.filter((x) => x.monto > 0 && x.dia).map((x) => ({ t: x.nombre || 'Ingreso', m: x.monto, dia: x.dia }))),
    hastaFinDeMes: () => { const f = new Date(hoyT() + 'T12:00'), u = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(); return proximas(u - f.getDate()); },
    paga: (x) => { if (x.k === 'cuenta') pagaCuenta(x.id); else { const d = E.deudas.find((y) => y.id === x.id); if (d && d.saldo > 0) anotar(d.id, Math.round(Math.min(x.m, d.saldo) * 100) / 100, hoyT(), 'cuota', true, x.mes); } $('toast').hidden = true; },
    /* Un pago que no cubre todo: baja solo esa parte y lo demás sigue pendiente. */
    abona: (k, id, m, f) => { const h = hoyT(); m = Math.round(m * 100) / 100; f = f && f <= h ? f : h;
      if (k !== 'cuenta') { const d = E.deudas.find((x) => x.id === id); if (!d || !(m > 0)) return; anotar(id, Math.min(m, d.saldo), f < d.desde ? d.desde : f, d.forma === 'cuotas' ? 'cuota' : 'extra', true); }
      else { const c = E.cuentas.find((x) => x.id === id); if (!c || !(m > 0)) return; if (m >= c.monto - .005) pagaCuenta(id); else { const q = Math.round((c.monto - m) * 100) / 100;
        cambiar({ ...E, fondo: Math.max(0, E.fondo - m), cuentas: E.cuentas.map((x) => x !== c ? x : { ...c, monto: q, ...(c.repite === 'mes' ? { lleno: c.lleno || c.monto } : {}) }),
          pagos: E.pagos.concat({ id: uid(), deuda: c.id, nombre: c.nombre, fecha: f, monto: m, cuota: 0, mes: '', cuenta: true, cerrado: true, interes: null, capital: null }) }, ''); } }
      $('toast').hidden = true; },
    /* Me pagaron, todo o una parte. */
    meAbonan: (id, m, f) => { const c = E.cobros.find((x) => x.id === id), h = hoyT(); m = Math.round(m * 100) / 100; if (!c || !(m > 0)) return; f = f && f <= h ? f : h; cobrar(id, Math.min(m, c.saldo), f < c.desde ? c.desde : f, true); $('toast').hidden = true; },
    /* Quitar deudas, cuentas o cobros. Devuelve cómo dejarlo igual que antes. Nunca toca Dinero. */
    infoB: (id) => { const q = buscaB(id); if (!q) return null; const { l, x } = q, P = suyos(l, id), co = l === 'cobros'; return { l, t: x.nombre || 'Sin nombre', m: (l === 'cuentas' ? x.monto : x.saldo) || 0, mes: x.repite === 'mes', n: P.length, v: P.reduce((a, p) => a + ((co ? p.suma : p.resta) || 0), 0) }; },
    quitaB: (ids, con) => { const S = new Set(ids), de = (p) => S.has(p.deuda), K = { deudas: (x) => S.has(x.id), cuentas: (x) => S.has(x.id), cobros: (x) => S.has(x.id), ...(con ? { pagos: de, recibos: de } : {}) }, g = {}, f0 = E.fondo; for (const k in K) g[k] = JSON.parse(JSON.stringify(E[k].filter(K[k]))); callado = true; try { elimina(ids, con); } finally { callado = false; } $('toast').hidden = true; const df = E.fondo - f0;
      return () => { callado = true; try { const e = { ...E, fondo: Math.max(0, E.fondo - df) }; for (const k in g) { const ya = new Set(E[k].map((x) => x.id)); e[k] = [...E[k], ...g[k].filter((x) => !ya.has(x.id))]; } cambiar(e, ''); } finally { callado = false; } $('toast').hidden = true; }; },
    quitaPago: (id) => { const a = JSON.stringify(E), k = E.pagos.some((p) => p.id === id) ? 'pagos' : 'recibos'; if (!E[k].some((p) => p.id === id)) return null; callado = true; try { (k === 'pagos' ? quitaPagos : quitaRecibos)((p) => p.id === id, ''); } finally { callado = false; } $('toast').hidden = true; const b = JSON.stringify(E), x = JSON.parse(a)[k].find((p) => p.id === id);
      return () => { callado = true; try { if (JSON.stringify(E) === b) { E = limpiar(JSON.parse(a)); previo = null; guardar(); pinta(); } else cambiar({ ...E, [k]: [...E[k], x] }, ''); } finally { callado = false; } $('toast').hidden = true; }; },
    quitaCobro: (id) => { const c = E.cobros.find((x) => x.id === id); if (!c || c.saldo > 0) return; const a = JSON.stringify(E); cambiar({ ...E, cobros: E.cobros.filter((x) => x !== c) }, ''); $('toast').hidden = true; return () => { E = limpiar(JSON.parse(a)); previo = null; guardar(); pinta(); }; },
    /* Deshacer: si nada más cambió, vuelve todo como estaba; si no, se quita solo ese pago. */
    deshaz: (ids, antes) => { callado = true; try { const A = antes && JSON.parse(antes), hay = vivos(E); if (A && [...hay].filter((i) => !ids.includes(i)).length === vivos(A).size) { E = limpiar(A); previo = null; guardar(); pinta(); }
      else { if (E.pagos.some((p) => ids.includes(p.id))) quitaPagos((p) => ids.includes(p.id), 'Pago quitado.'); if (E.recibos.some((p) => ids.includes(p.id))) quitaRecibos((p) => ids.includes(p.id), 'Cobro quitado.'); if (E.movs.some((p) => ids.includes(p.id))) cambiar({ ...E, movs: E.movs.filter((p) => !ids.includes(p.id)) }, ''); } } finally { callado = false; } $('toast').hidden = true; },
    /* Cuánto tienes para pagar deudas: lo pones tú en Plan, no sale de Dinero. */
    fondo: (v, al = '') => { v = Math.max(0, Math.round(v * 100) / 100); if (E.ejemplo || E.moneda !== 'S/' || Math.abs(E.fondo - v) < .005 && E.fondoAl === hoyT()) return; E.fondo = v; E.fondoAl = al && al <= hoyT() ? al : hoyT(); guardar(); if (!document.activeElement.matches('input,select,textarea')) pinta(); },
    frase: (t) => { document.querySelector('[data-v=debo] [data-a=frase]').click(); const i = document.querySelector('dialog[open] textarea,dialog[open] input'); if (i) { i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); } },
    empieza: () => { if (E.ejemplo) { callado = true; E = limpiar(VACIO()); previo = null; guardar(); pinta(); callado = false; } },
    edita: (k, id) => { ({ deuda: abreDeuda, cuenta: abreCuenta, cobro: abreCobro })[k](id); fechas(); },
    todas: () => { const pag = (id) => Math.round(E.pagos.reduce((a, p) => a + (p.deuda === id ? p.monto : 0), 0) * 100) / 100, cuo = (d) => { const a = avance(d); return a.de ? { n: a.de, ya: a.hechas } : {}; }, atr = (d, P) => { const l = M.pendientes(d, P, hoyT()).filter((x) => x.dias < 0); return l.length ? { atr: { n: l.length, m: Math.round(l.reduce((t, x) => t + x.falta, 0) * 100) / 100, f: l[0].fecha } } : {}; }; const ulP = (L, id) => L.filter((p) => p.deuda === id).sort((a, b) => a.fecha < b.fecha ? 1 : -1).slice(0, 3).map((p) => ({ id: p.id, f: p.fecha, m: p.monto })); if (E.ejemplo) return { debo: [], cobros: [], listos: [], fin: [] }; const P = proximas(400), pr = (id, k) => { const x = P.find((y) => y.id === id && (y.k || '') === k); return x ? { f: x.f, m: x.m, mes: x.mes } : null; };
      return { fin: E.deudas.filter((d) => !(d.saldo > 0) && pag(d.id) > 0).map((d) => ({ id: d.id, t: nomD(d), pag: pag(d.id), ult: (ulP(E.pagos, d.id)[0] || {}).f || '' })), debo: [...E.deudas.filter((d) => d.saldo > 0).map((d) => ({ id: d.id, k: '', ul: ulP(E.pagos, d.id), t: nomD(d), saldo: d.saldo, base: Math.max(d.base || 0, d.saldo), pag: pag(d.id), tasa: d.tasa || 0, desde: d.desde, c: tinte(d.id), prox: pr(d.id, ''), ...atr(d, E.pagos), ...cuo(d) })), ...E.cuentas.filter((x) => x.monto > 0).map((x) => ({ id: x.id, k: 'cuenta', ul: ulP(E.pagos, x.id), t: x.nombre || 'Cuenta', saldo: x.monto, base: x.repite === 'mes' ? x.lleno || 0 : pag(x.id) + x.monto, pag: x.repite === 'mes' ? Math.max(0, (x.lleno || x.monto) - x.monto) : pag(x.id), tasa: 0, c: tinte(x.id), prox: x.fecha ? { f: x.fecha, m: x.monto } : null, ...(x.fecha && x.fecha < hoyT() ? { atr: { n: 1, m: x.monto, f: x.fecha } } : {}) }))].sort((a, b) => ((a.prox || {}).f || '9') < ((b.prox || {}).f || '9') ? -1 : 1), ...((rec) => ({ cobros: E.cobros.filter((x) => x.saldo > 0).map((x) => { const p = tocaC(x)[0]; return { id: x.id, t: x.nombre || 'Sin nombre', saldo: x.saldo, ul: ulP(E.recibos, x.id), tasa: x.tasa || 0, desde: x.desde, ...atr(x, E.recibos), ...cuo(x), ...rec(x.id), prox: p ? { f: p.fecha, m: p.falta } : null }; }).sort((a, b) => ((a.prox || {}).f || '9') < ((b.prox || {}).f || '9') ? -1 : 1), listos: E.cobros.filter((x) => !(x.saldo > 0)).map((x) => ({ id: x.id, t: x.nombre || 'Sin nombre', ...rec(x.id) })) }))((id) => { const L = E.recibos.filter((p) => p.deuda === id); return { pag: Math.round(L.reduce((a, p) => a + p.monto, 0) * 100) / 100, ult: L.reduce((a, p) => p.fecha > a ? p.fecha : a, '') }; }) }; },
    pagadoEntre: (a, b) => (E.ejemplo ? 0 : E.pagos.reduce((s, p) => s + (p.fecha >= a && p.fecha <= b ? +p.monto || 0 : 0), 0)),
    cobrosF: () => (E.ejemplo ? [] : E.cobros.filter((x) => x.saldo > 0 && x.fecha).map((x) => ({ id: x.id, t: x.nombre || 'Sin nombre', f: x.fecha, m: x.forma === 'cuotas' && x.cuota > 0 ? Math.min(x.cuota, x.saldo) : x.saldo, mon: MON[E.moneda] || 'PEN' }))),
    cobrale: (id) => abreMensaje('Mensaje para cobrar', 'Cámbialo a tu manera. En WhatsApp eliges a quién se lo mandas.', mensajeCobro(E.cobros.find((x) => x.id === id))),
    nueva: { deuda: () => { abreDeuda(); fechas(); }, cuenta: () => { abreCuenta(); fechas(); }, cobro: () => document.querySelector('[data-a=cobro]').click(), pago: () => { abrePago(); fechas(); } },
    agenda: () => (E.ejemplo ? [] : avisosLista().slice(0, 60).map((x) => ['credi', Math.round(new Date(x.f + 'T09:00:00').getTime() / 1000), x.f, x.t, x.c])),
    copia: () => JSON.parse(JSON.stringify(E)),
    /* Dividir una cuenta: cada quien queda anotado como que te debe su parte. */
    reparte: (L, nota) => { const h = hoyT(), N = L.map((x, i) => ({ id: 'div' + Date.now().toString(36) + i, nombre: x.n, saldo: x.m, base: x.m, forma: 'libre', fecha: '', desde: h, alta: h, conf: 'seguro', nota })); cambiar({ ...E, cobros: [...E.cobros, ...N] }); $('toast').hidden = true; return N.map((x) => x.id); },
    noReparte: (ids) => { cambiar({ ...E, cobros: E.cobros.filter((x) => !ids.includes(x.id)) }); $('toast').hidden = true; },
    entra: (c, k) => Nube.entrar(c, k), pone: (t) => { E = limpiar(JSON.parse(t)); guardar(); pinta(); },
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-a=deshacer]')) { const A = JSON.parse(JSON.stringify(E)); setTimeout(() => fueron(A), 0); } }, true);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a=avabre],[data-a=cuenta],[data-a=llego]'); if (!b) return;
    if (b.dataset.a === 'llego') return; e.preventDefault(); e.stopImmediatePropagation(); if (b.dataset.a === 'avabre') N.avisos(); else N.cuenta(); }, true);
  const tapa = () => N.tapa(!!document.querySelector('dialog[open]')); new MutationObserver(tapa).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
  addEventListener('hashchange', () => N.donde('credi', actual()));
  if (E.ejemplo) window.APP.empieza();
})();
}
