/* node pruebas.js */
const a = require('assert'), M = require('./motor.js');
const cerca = (x, y, t = 0.01) => a(Math.abs(x - y) <= t, x + ' ≠ ' + y);
const base = (o) => ({ ingresos: [{ monto: 1000 }], gastos: [{ monto: 600, tipo: 'necesario' }], deudas: [], metas: [], fondo: 0, variable: false, ...o });

for (const [t, v] of [['1,500', 1500], ['1.500', 1500], ['1,500.50', 1500.5], ['1.500,50', 1500.5], ['S/ 1 500', 1500],
  ['12,5', 12.5], ['0.125', 0.125], ['1,234,567', 1234567], ['', 0], ['abc', 0]]) a.strictEqual(M.leerNumero(t), v, t);
a.strictEqual(M.leerNumero('12.125', true), 12.125);

// Ruta sin deudas: 400 al mes; 600 de colchón → mes 2; 1800 de fondo → mes 5.
let h = M.ruta(base(), 0);
a.deepStrictEqual(h.slice(0, 2).map((x) => x.mes), [2, 5]);
a.deepStrictEqual(M.ruta(base(), 200).slice(0, 2).map((x) => x.mes), [1, 3]);
// Meta detrás del fondo: 1800 + 400 → mes 6.
a.strictEqual(M.ruta(base({ metas: [{ id: 'm', nombre: 'X', total: 400, guardado: 0 }] }), 0)[2].mes, 6);
// Si el mes no cierra no hay fechas; con un extra que lo tapa, sí.
const roto = base({ gastos: [{ monto: 1100 }] });
a(M.ruta(roto, 0).every((x) => x.mes === null));
a(M.ruta(roto, 300).every((x) => x.mes > 0));

// Deuda al 0 %: 1000 en cuotas de 100 son 10 meses justos, sin interés.
let p = M.pagar([{ saldo: 1000, tasa: 0, cuota: 100 }], 0, 'minimos');
a.strictEqual(p.meses, 10); cerca(p.interes, 0);
a.strictEqual(M.pagar([{ saldo: 1000, tasa: 0, cuota: 100 }], 100, 'avalancha').meses, 5);
// Una cuota que no cubre el interés no acaba nunca.
const eterna = { saldo: 1000, tasa: 100, cuota: 50 };
a(M.noBaja(eterna)); a.strictEqual(M.pagar([eterna], 0, 'minimos').meses, null);
// Avalancha nunca paga más interés que bola de nieve.
const dos = [{ saldo: 3000, tasa: 80, cuota: 300 }, { saldo: 1000, tasa: 15, cuota: 80 }];
a(M.pagar(dos, 200, 'avalancha').interes <= M.pagar(dos, 200, 'bola').interes);

// La cuota calculada termina la deuda exactamente en n meses.
const c = M.cuotaDe(1200, 40, 12);
a.strictEqual(M.pagar([{ saldo: 1200, tasa: 40, cuota: c + 1e-6 }], 0, 'minimos').meses, 12);
cerca(M.cuotaDe(1200, 0, 12), 100);
cerca(M.crecer(1000, 0, 10, 2).con[24], 1210);
cerca(M.crecer(0, 100, 0, 1).con[12], 1200);

a.strictEqual(M.compra(base({ fondo: 5000 }), { modo: 'contado', precio: 500 }).nivel, 'si');
a.strictEqual(M.compra(base({ fondo: 1500 }), { modo: 'contado', precio: 500 }).nivel, 'ojo');
a.strictEqual(M.compra(base({ fondo: 300 }), { modo: 'contado', precio: 500 }).nivel, 'no');
a.strictEqual(M.compra(base({ fondo: 5000 }), { modo: 'cuotas', precio: 9000, tasa: 0, n: 12 }).nivel, 'no');

a.strictEqual(M.salud(base({ ingresos: [] })).partes[0].puntos, 0);
a.strictEqual(M.mesesHasta('2027-03-01', new Date(2026, 11, 23)), 3);
const im = M.desdeCuentas([
  { date: '2026-10-02', type: 'Ingreso', amount: 1000, cat: 'Sueldo' }, { date: '2026-11-02', type: 'Ingreso', amount: 2000, cat: 'Sueldo' },
  { date: '2026-11-05', type: 'Gasto', amount: 300, cat: 'Salidas' }, { date: '2026-12-05', type: 'Gasto', amount: 999, cat: 'Renta' }], new Date(2026, 11, 23));
a.strictEqual(im.ingresos[0].monto, 1500); a.deepStrictEqual(im.gastos, [{ nombre: 'Salidas', monto: 150, tipo: 'gusto' }]);
// La serie cuadra: sin deudas ni inversión rentable, el neto sube 400 al mes.
let v = M.viaje(base(), 0).serie; cerca(v[3].neto, 1200); cerca(v[5].fondo, 1800); cerca(v[5].inv, 200);
// Con deudas, el neto cambia en lo que sobra más la cuota menos el interés.
const cd = base({ deudas: [{ saldo: 1000, tasa: 50, cuota: 100 }] }); v = M.viaje(cd, 0).serie;
cerca(v[1].neto - v[0].neto, 400 - 1000 * M.mensual(50));
// Vivir de lo tuyo: 300 × 600 = 180 000 invertidos.
const lib = M.viaje(base(), 0); const ml = lib.hitos.find((x) => x.id === 'libre').mes;
a(lib.serie[ml].inv >= 180000 && lib.serie[ml - 1].inv < 180000);
// Dos meses sin ingresos con 1000 ahorrados y 600 de gasto: faltan 200.
let z = M.simulacro(base({ fondo: 1000 }), { paro: 2 }); cerca(z.hueco, 200); cerca(z.minimo, 0);
a(z.despues > z.antes);
z = M.simulacro(base({ fondo: 1800 }), {}); a.strictEqual(z.hueco, 0); a.strictEqual(z.antes, 0); a.strictEqual(z.despues, 0);
a.strictEqual(M.simulacro(base(), { sube: 100 }).despues, null);
a.strictEqual(M.palancas(base(), 0.2).lista[0].gana, 2);  // 520 al mes: fondo de 1440 en 3 meses, no en 5
a.deepStrictEqual(M.ruta(cd, 0).map((x) => Math.round(x.vale)), [700, 1000, 1800, 1000, 180000]);

// --- Control de pagos
a.strictEqual(M.vence('2027-02', 31), '2027-02-28'); a.strictEqual(M.vence('2028-02', 0), '2028-02-29');
a.strictEqual(M.masMes('2026-12', 1), '2027-01'); a.strictEqual(M.masMes('2027-01', -1), '2026-12');
const dd = { id: 'a', base: 1000, desde: '2026-01-01', alta: '2026-01-01', tasa: 21, cuota: 100, dia: 15, saldo: 1000 };
let lb = M.libro(dd, [{ id: 'p', deuda: 'a', fecha: '2027-01-01', monto: 310 }]);  // un año justo al 21 %
cerca(lb.saldo, 900); cerca(lb.detalle.p.interes, 210); cerca(lb.detalle.p.capital, 100);
// El orden en que se anotan no cambia el resultado, y un pago cerrado no resta.
const p1 = { id: '1', deuda: 'a', fecha: '2026-02-01', monto: 100 }, p2 = { id: '2', deuda: 'a', fecha: '2026-03-01', monto: 50 };
cerca(M.libro(dd, [p1, p2]).saldo, M.libro(dd, [p2, p1]).saldo, 1e-9);
a.strictEqual(M.libro(dd, [{ ...p1, cerrado: true }]).saldo, 1000);
a.strictEqual(M.libro(dd, [{ ...p1, monto: 5000 }]).saldo, 0);
a.strictEqual(M.libro(dd, [{ ...p1, deuda: 'otra' }]).saldo, 1000);
// Pendientes: enero y febrero atrasados, marzo es el siguiente.
let pe = M.pendientes(dd, [], '2026-03-10');
a.deepStrictEqual(pe.map((x) => [x.mes, x.estado]), [['2026-01', 'atrasado'], ['2026-02', 'atrasado'], ['2026-03', 'pronto']]);
const en = { deuda: 'a', mes: '2026-01', monto: 100, cuota: 100 };
a.deepStrictEqual(M.pendientes(dd, [en, { ...en, mes: '2026-02', monto: 40 }], '2026-02-10').map((x) => [x.mes, x.falta, x.parcial]), [['2026-02', 60, true]]);
a.deepStrictEqual(M.pendientes(dd, [en], '2026-01-10').map((x) => x.mes), ['2026-02']);   // al día: enseña la próxima
a.strictEqual(M.pendientes(dd, [], '2026-01-15')[0].estado, 'hoy');
a.strictEqual(M.pendientes({ ...dd, alta: '2026-01-20' }, [], '2026-01-20')[0].mes, '2026-02');
a.strictEqual(M.pendientes({ ...dd, saldo: 0 }, [], '2026-03-10').length, 0);
// Subir la cuota no convierte en atrasados los meses ya pagados.
a.strictEqual(M.pendientes({ ...dd, cuota: 200 }, [en], '2026-02-01')[0].mes, '2026-02');
a.strictEqual(M.tasaDe({ ...dd, saldo: 1200, cuota: 100 }, [], '2026-01-01', 12), 0);
const ab = M.abono([{ id: 'x', saldo: 1000, tasa: 0, cuota: 100 }], 'x', 300); a.strictEqual(ab.meses, 3); cerca(ab.ahorra, 0);
a(M.abono(dos.map((d, i) => ({ ...d, id: i })), 0, 500).ahorra > 0); a(M.abono(dos.map((d, i) => ({ ...d, id: i })), 1, 1000).liquida);

// --- Estrategia. Hoy 1 de enero de 2027; sin gastos salvo que se diga.
const H = '2027-01-01', est = (o) => ({ ingresos: [], gastos: [], deudas: [], cuentas: [], posibles: [], pagos: [], metas: [], fondo: 0, variable: false, ...o });
const deu = (o) => ({ id: 'd', nombre: 'D', saldo: 1000, base: 1000, desde: H, alta: H, tasa: 0, cuota: 100, dia: 10, ...o });
const cta = (o) => ({ id: 'c', nombre: 'C', monto: 100, fecha: '2027-01-05', clase: 'mora', repite: 'no', ...o });
// Con dinero de sobra liquida todo hoy.
let q = M.estrategia(est({ fondo: 5000, deudas: [deu()] }), H, { modo: 'interes' });
a.strictEqual(q.fin, 0); a.strictEqual(q.acciones[0].tipo, 'extra'); a(q.acciones[0].liquida);
// Pero si una cuenta de 4800 vence el día 5, la aparta: y también tres cuotas: sobran 150.
q = M.estrategia(est({ fondo: 5250, deudas: [deu()], cuentas: [cta({ monto: 4800 })] }), H, { modo: 'interes' });
cerca(q.acciones[0].monto, 150); a.strictEqual(q.faltas.filter((x) => x.dia < 35).length, 0);
// Lo que te cortan va antes: 100 en mano, hoy vence algo que espera y el 5 la luz.
q = M.estrategia(est({ fondo: 100, cuentas: [cta({ id: 'h', fecha: H, clase: 'espera' }), cta({ id: 'l', clase: 'corta' })] }), H, { dias: 40 });
a.deepStrictEqual(q.acciones.map((x) => [x.tipo, x.id]), [['falta', 'h'], ['pagar', 'l']]);
// Cuánto conseguir: 300 por pagar con 120 en mano son 180.
let cg = M.conseguir(est({ fondo: 120, cuentas: [cta({ monto: 300 })] }), H, {}); a.strictEqual(cg.monto, 180); a.strictEqual(cg.fecha, '2027-01-05');
// El dinero probable solo cuenta si se pide; el prestado nunca.
const conP = (tipo) => est({ cuentas: [cta({ fecha: '2027-01-20' })], posibles: [{ nombre: 'P', monto: 500, fecha: '2027-01-10', tipo }] });
a.strictEqual(M.conseguir(conP('probable'), H, {}).monto, 100); a.strictEqual(M.conseguir(conP('probable'), H, { probable: true }).monto, 0);
a.strictEqual(M.conseguir(conP('seguro'), H, {}).monto, 0); a.strictEqual(M.conseguir(conP('prestado'), H, { probable: true }).monto, 100);
// El dinero cuadra: lo que entra menos lo que sale es lo que queda.
const real = est({ fondo: 1800, ingresos: [{ monto: 2000, dia: 30 }], gastos: [{ monto: 912 }], deudas: [deu({ tasa: 40 }), deu({ id: 'e', saldo: 3000, base: 3000, tasa: 80, cuota: 250, dia: 20 })], cuentas: [cta({ repite: 'mes', monto: 90 })] });
q = M.estrategia(real, H, { modo: 'interes', piso: 100 });
const flujo = q.acciones.reduce((t, x) => t + (x.tipo === 'entra' ? x.monto : x.tipo === 'falta' ? 0 : -x.monto), 1800) - 30 * 60;
cerca(q.serie[60], flujo, 0.01); a.strictEqual(q.faltas.length, 0); a(q.minimo >= 100 - 31);
const as = M.asesorar(real, H, { piso: 100 }), por = Object.fromEntries(as.planes.map((x) => [x.modo, x]));
a(por.interes.interes <= por.cuotas.interes + 0.01 && por.interes.interes <= por.caja.interes + 0.01);
a.strictEqual(M.asesorar(est({ deudas: [deu()] }), H, {}).mejor, 'caja');
a.strictEqual(M.estrategia(est({ deudas: [deu()] }), H, { modo: 'interes' }).fin, null);
// Tratos con personas: a fecha fija vence todo junto; «cuando pueda» no vence nunca.
const trato = (o) => est({ fondo: 0, ingresos: [{ monto: 300, dia: 15 }], deudas: [deu({ cuota: 0, saldo: 500, base: 500, ...o })] });
q = M.estrategia(trato({ forma: 'fecha', fecha: '2027-01-20' }), H, { modo: 'caja' });
a.strictEqual(q.faltas[0].fecha, '2027-01-20'); a.strictEqual(M.conseguir(trato({ forma: 'fecha', fecha: '2027-01-20' }), H, {}).monto, 200);
q = M.estrategia(trato({ forma: 'libre' }), H, { modo: 'interes' }); a.strictEqual(q.faltas.length, 0); a.strictEqual(q.fechaFin, '2027-02-15');
// Una deuda con garantía pasa antes que otra que puede esperar.
q = M.estrategia(est({ fondo: 100, deudas: [deu({ id: 'x', forma: 'fecha', fecha: H, saldo: 100, base: 100, clase: 'espera' }), deu({ id: 'y', forma: 'fecha', fecha: '2027-01-03', saldo: 100, base: 100, clase: 'corta' })] }), H, { dias: 30 });
a.deepStrictEqual(q.acciones.map((x) => [x.tipo, x.id]), [['falta', 'x'], ['pagar', 'y']]);
a.strictEqual(M.conseguir(est({ cuentas: [cta({ monto: 300 })] }), H, { suma: 300 }).monto, 0);
// Al azar: adelantar deudas nunca puede dejar sin pagar algo que sin adelantar sí se pagaba.
let sem = 7; const az = (n) => { sem = (sem * 16807) % 2147483647; return sem % n; }, fe = () => '2027-0' + (1 + az(2)) + '-' + String(1 + az(27)).padStart(2, '0'), cl = () => ['corta', 'mora', 'espera'][az(3)];
let conExtra = 0;
for (let k = 0; k < 400; k++) {
  const e = est({ fondo: az(3000), ingresos: [{ monto: 500 + az(3000), dia: az(32) }, { monto: az(900), dia: az(32) }], gastos: [{ monto: az(900) }],
    deudas: Array.from({ length: 1 + az(4) }, (_, i) => { const s = 100 + az(4000); return deu({ id: 'd' + i, nombre: 'D' + i, saldo: s, base: s, tasa: az(90), cuota: 30 + az(300), dia: az(32), clase: cl(), forma: ['cuotas', 'cuotas', 'fecha', 'libre'][az(4)], fecha: fe() }); }),
    cuentas: Array.from({ length: az(4) }, (_, i) => cta({ id: 'c' + i, monto: 20 + az(700), fecha: fe(), clase: cl(), repite: az(2) ? 'mes' : 'no' })) });
  const sin = M.estrategia(e, H, { modo: 'interes', sinExtra: true, dias: 61 });
  for (const modo of ['caja', 'interes', 'cuotas']) {
    const x = M.estrategia(e, H, { modo, dias: 61 }); a(x.serie.every((v) => v >= -0.01));
    if (x.acciones.some((y) => y.tipo === 'extra')) conExtra++;
    if (!sin.faltas.length) a.strictEqual(x.faltas.length, 0, `caso ${k} ${modo}: ` + JSON.stringify(x.faltas[0]));
  }
  const g = M.conseguir(e, H, { modo: 'caja' }); a.strictEqual(M.conseguir(e, H, { modo: 'caja', suma: g.monto }).monto, 0);
}
a(conExtra > 300);
const t0 = Date.now(); M.asesorar(real, H, { piso: 100 }); M.asesorar(est({ deudas: [deu(), deu({ id: 'z' })], cuentas: [cta({ repite: 'mes' })] }), H, {}); a(Date.now() - t0 < 1500, 'lento');

// --- Cuotas: lo que se ve, lo que se paga y lo que baja tienen que cuadrar.
const C = '2027-01-05', cu = (o) => ({ id: 'q', nombre: 'Q', saldo: 1200, base: 1200, desde: C, alta: C, tasa: 0, cuota: 100, dia: 10, cada: 'mes', ...o }), tot = (l) => l.reduce((x, y) => x + y.falta, 0);
let cr = M.cronograma(cu(), [], C); a.strictEqual(cr.lista.length, 12); a.strictEqual(tot(cr.lista), 1200); a.strictEqual(cr.lista[11].fecha, '2027-12-10');
a.deepStrictEqual(M.cronograma(cu({ saldo: 250 }), [], C).lista.map((x) => x.falta), [100, 100, 50]);
a.strictEqual(M.cronograma(cu({ saldo: 1000, cuota: 333.33 }), [], C).lista.length, 3);   // sin cuota de un céntimo
const sem1 = cu({ cada: 'semana', pago: 50, cuota: 216.67, ancla: '2027-01-08', saldo: 200 });
a.deepStrictEqual(M.cronograma(sem1, [], C).lista.map((x) => [x.fecha, x.falta]), [['2027-01-08', 50], ['2027-01-15', 50], ['2027-01-22', 50], ['2027-01-29', 50]]);
const fq = (ancla) => [-1, 0, 1, 2, 3].map((k) => M.periodo({ cada: 'quincena', ancla }, k).fecha);
a.deepStrictEqual(fq('2027-01-15'), ['2026-12-30', '2027-01-15', '2027-01-30', '2027-02-15', '2027-02-28']); a.deepStrictEqual(fq('2027-01-20'), ['2027-01-05', '2027-01-20', '2027-02-05', '2027-02-20', '2027-03-05']); a.deepStrictEqual(fq('2027-01-31'), ['2027-01-15', '2027-01-31', '2027-02-15', '2027-02-28', '2027-03-15']);
// Dos cuotas juntas son dos cuotas; lo que no llega a otra completa baja la deuda.
a.deepStrictEqual(M.reparte(cu(), [], C, 200).map((x) => [x.mes, x.monto]), [['2027-01', 100], ['2027-02', 100]]);
a.deepStrictEqual(M.reparte(cu(), [], C, 230).map((x) => [x.mes, x.monto]), [['2027-01', 100], ['2027-02', 130]]);
a.deepStrictEqual(M.reparte(cu({ alta: '2026-11-01' }), [], C, 150).map((x) => [x.mes, x.monto]), [['2026-11', 100], ['2026-12', 50]]);
// Las atrasadas nunca suman más de lo que se debe.
a.strictEqual(tot(M.pendientes(cu({ alta: '2026-01-01', saldo: 250 }), [], C)), 250);
for (const n of [0, 1, 3]) { a.strictEqual(M.pendientes({ ...cu(), ...M.inicio(cu(), [], C, n) }, [], C).filter((x) => x.dias < 0).length, n); a.strictEqual(M.pendientes({ ...sem1, ...M.inicio(sem1, [], C, n) }, [], C).filter((x) => x.dias < 0).length, n); }
// Un prestamista: 1000 que se devuelven en 24 pagos diarios de 50.
const gota = cu({ cada: 'dia', pago: 50, cuota: 1520.83, ancla: '2027-01-06', saldo: 1000 }); gota.tasa = M.tasaDe(gota, [], C, 24); a(gota.tasa > 1000);
cr = M.cronograma(gota, [], C); a.strictEqual(cr.lista.length, 24); cerca(tot(cr.lista), 1200, 3);
// Al azar: pagar cada cuota en su fecha quita justo una y termina en cero.
for (let k = 0; k < 300; k++) {
  const cada = ['mes', 'quincena', 'semana', 'dia', 'd10'][az(5)], saldo = 200 + az(5000), n = 2 + az(30), extra = az(3) ? 1 + az(40) / 100 : 1, c = Math.round(saldo * extra / n * 100) / 100 + .01;
  const d = cu({ base: saldo, saldo, cada, pago: c, cuota: c, dia: az(32), ancla: '2027-01-' + String(6 + az(20)).padStart(2, '0') }); d.tasa = M.tasaDe(d, [], C, n);
  const pagos = []; let hoy = C, quedan = M.cronograma(d, pagos, hoy).lista; a.strictEqual(quedan.length, n, `cuotas ${k} ${cada} ${n} ${quedan.length}`); const plan = tot(quedan); let di = 0;
  for (let i = n; i > 0; i--) {
    const p = quedan[0]; di = M.dias(C, p.fecha); hoy = p.fecha; const l0 = M.libro(d, pagos); d.saldo = l0.saldo * Math.pow(1 + d.tasa / 100, M.dias(l0.al, hoy) / 365);
    M.reparte(d, pagos, hoy, M.pendientes(d, pagos, hoy)[0].falta).forEach((x) => pagos.push({ id: 'g' + pagos.length, deuda: 'q', fecha: hoy, monto: x.monto, mes: x.mes, cuota: c }));
    d.saldo = Math.round(M.libro(d, pagos).saldo * 100) / 100; quedan = M.cronograma(d, pagos, hoy).lista; a.strictEqual(quedan.length, i - 1, `caso ${k} ${cada}: quedan ${quedan.length}, no ${i - 1}`);
  }
  a.strictEqual(d.saldo, 0); cerca(pagos.reduce((x, y) => x + y.monto, 0), plan, 0.5);
  // El plan sin adelantos termina el mismo día que la última cuota.
  if (k < 60) { const e = cu({ base: saldo, saldo, cada, pago: c, cuota: c, dia: d.dia, ancla: d.ancla, tasa: d.tasa }); a.strictEqual(M.estrategia(est({ fondo: 1e5, deudas: [e] }), C, { modo: 'interes', sinExtra: true }).fin, di, 'plan ' + k); }
}
// --- Lo que me deben: lo seguro entra en su fecha; lo dudoso, solo si se pide; lo atrasado, nunca.
const co = (o) => cu({ id: 'c', nombre: 'Beto', saldo: 300, base: 300, forma: 'fecha', fecha: '2027-01-08', cuota: 0, conf: 'seguro', ...o });
const entra1 = (c, o) => M.estrategia(est({ deudas: [cu()], cobros: [c], recibos: [] }), C, { modo: 'caja', dias: 40, ...o }).acciones.filter((x) => x.tipo === 'entra').map((x) => [x.fecha, x.monto]);
a.deepStrictEqual(entra1(co()), [['2027-01-08', 300]]); a.deepStrictEqual(entra1(co({ conf: 'probable' })), []); a.deepStrictEqual(entra1(co({ conf: 'probable' }), { probable: true }), [['2027-01-08', 300]]);
a.deepStrictEqual(entra1(co({ fecha: '2027-01-02' })), []); a.deepStrictEqual(entra1(co({ forma: 'libre' })), []);
a.deepStrictEqual(entra1(co({ forma: 'cuotas', cada: 'semana', pago: 150, cuota: 650, ancla: '2027-01-01' })), [['2027-01-08', 150]]);
// --- La ruta larga sigue la estrategia del plan: primero las deudas, luego fondo y metas.
{ const e = base({ fondo: 0, deudas: [{ saldo: 900, tasa: 60, cuota: 50 }, { saldo: 600, tasa: 5, cuota: 50 }], metas: [{ id: 'm', nombre: 'x', total: 500, guardado: 0 }] });
  const m = (o, id) => M.ruta({ ...e, orden: o }, 0).find((h) => h.id === id).mes;
  for (const o of ['interes', 'cuotas']) { a.ok(m(o, 'deudas') <= m(o, 'colchon'), o); a.ok(m(o, 'deudas') < m(o, 'meta'), o); }
  a.ok(m('caja', 'colchon') <= m('caja', 'deudas') && m('caja', 'deudas') < m('caja', 'meta')); a.ok(m('interes', 'deudas') <= m(undefined, 'deudas')); }
// --- Corregir la cuota después de pagar no deja debiendo el resto de la vieja (1225.67 - 49 = 1176.67).
{ const d = { id: 'aaa', base: 2169, saldo: 2120, desde: '2026-12-01', alta: '2026-12-01', cada: 'mes', cuota: 49, dia: 28, tasa: 0, forma: 'cuotas' }, g = (cuota, monto) => [{ id: 'p1', deuda: 'aaa', fecha: '2026-12-10', monto, cuota, mes: '2026-12' }];
  const f = (p, h = '2026-12-23') => M.pendientes(d, p, h)[0]; a.equal(f(g(1225.67, 49)).falta, 49); a.equal(f(g(1225.67, 49)).mes, '2027-01'); a.equal(f(g(49, 20)).falta, 29); a.equal(f(g(30, 30)).mes, '2027-01'); }
// --- Pagar solo el interés no baja la deuda, pero deja el interés al día.
{ const d = { id: 'aaa', base: 1000, desde: '2026-01-01', tasa: 60 }, p = (monto) => M.libro(d, [{ id: 'p1', deuda: 'aaa', fecha: '2026-02-01', monto, solo: true }]);
  a.equal(p(40).saldo, 1000); a.equal(p(40).al, '2026-02-01'); a.equal(p(40).detalle.p1.capital, 0); a.ok(p(10).saldo > 1000); a.equal(p(300).saldo, 1000); }
// --- Dices cuántas cuotas son y sale el monto; el cronograma da justo ese número.
for (const cada of ['mes', 'quincena', 'semana', 'dia', 'd2', 'd10', 'd45']) for (const n of [1, 2, 7, 12, 49]) for (const tasa of [0, 24, 161]) {
  const d = { id: 'a', saldo: 2120, base: 2120, desde: '2026-12-23', alta: '2026-12-01', ancla: '2026-12-28', dia: 16, cada, tasa, forma: 'cuotas' }, v = M.cuotaPara(d, [], '2026-12-23', n), c = M.cronograma({ ...d, cuota: v, pago: v }, [], '2026-12-23');
  a.ok(c.acaba && c.lista.length === n, [cada, n, tasa, v, c.lista.length].join()); }
// --- Asumir las deudas: nunca reparte más de lo que entra, lo que corta va primero y todo cuadra.
{ let sem = 7; const az = (n) => (sem = (sem * 16807) % 2147483647) % n, CA = ['mes', 'quincena', 'semana', 'dia', 'd10', 'd45'];
  for (let v = 0; v < 400; v++) {
    const deudas = Array.from({ length: 1 + az(5) }, (_, i) => { const cada = CA[az(6)], pago = 5 + az(300); return { id: 'd' + i, saldo: 50 + az(6000), tasa: [0, 0, 30, 90][az(4)], cada, pago, cuota: Math.round(pago * M.porMes(cada) * 100) / 100, forma: ['cuotas', 'cuotas', 'libre', 'fecha'][az(4)], fecha: '2027-02-10', clase: ['mora', 'corta', 'espera'][az(3)] }; });
    const e = { ingresos: [{ monto: az(5000) }], gastos: az(3) ? [{ monto: az(3000), tipo: 'necesario' }] : [], cuentas: [], deudas }, r = M.asumir(e, '2026-12-23'), t = r.partes.reduce((x, p) => x + p.da, 0);
    a.ok(r.partes.every((p) => p.da >= 0 && isFinite(p.da) && (p.vez === 0 || p.da <= p.pide + .01)), 'partes ' + v); a.ok(t <= Math.max(0, r.margen) + .01, 'pasa ' + v);
    if (r.margen > 0) a.ok(Math.abs(r.vivir + t + r.aparta + r.queda - r.ingreso) < .02, 'cuadra ' + v);
    if (r.partes.some((p) => p.firme && p.corto)) a.ok(r.partes.every((p) => p.firme || p.da < 1), 'orden ' + v);
    if (r.cabe) a.ok(!r.partes.some((p) => p.corto), 'cabe ' + v);
    const m = M.asumir(e, '2026-12-23', { extra: 500 }); a.ok(!r.fin || m.fin && m.fin <= r.fin, 'extra ' + v);
  } }
console.log('Todas las pruebas pasan');

/* Frases escritas o dictadas. */
{ const e = (t, q, hay) => { const r = M.entiende(t, hay); for (const k in q) a.strictEqual(r[k], q[k], `${t} → ${k}: ${JSON.stringify(r)}`); };
  const J = { tipo: 'deuda', nombre: 'Juan', cuota: 40, n: 68, ya: 18 };
  e('LE DEBO A MI AMIGO JUAN CUOTAS DE 40 SOLES. 18 DE 68 YA LE PAGUÉ', J);
  e('le debo a Juan 68 cuotas de 40, ya pagué 18, cada 10 días', { ...J, cada: 'x', dias: 10, monto: 0 });
  e('Debo 68 cuotas de S/ 40 a Juan y ya le pagué 18 cuotas cada semana', { ...J, cada: 'semana' });
  e('debo a juan 68 cuotas de 40 soles, 18 cuotas pagadas', J);
  e('Debo 40 cuotas de 40 soles a Juan', { ...J, n: 40, ya: 0 });
  e('debo 1,500 al BCP', { tipo: 'deuda', nombre: 'Bcp', monto: 1500, n: 0, cuota: 0, banco: true });
  e('Debo 2 mil soles a mi prima Rosa', { tipo: 'deuda', nombre: 'Rosa', monto: 2000 });
  e('debo 300 dólares a Luis', { tipo: 'deuda', nombre: 'Luis', monto: 300, moneda: 'US$' });
  e('Ana me debe 200 soles', { tipo: 'cobro', nombre: 'Ana', monto: 200 });
  e('me debe José 12 cuotas de 50, ya me pagó 2, cada 15 días', { tipo: 'cobro', nombre: 'José', n: 12, cuota: 50, ya: 2, dias: 15 });
  e('le presté 500 a Carlos', { tipo: 'cobro', nombre: 'Carlos', monto: 500 });
  e('gasté 25 en almuerzo', { tipo: 'gasto', nombre: 'Almuerzo', monto: 25 });
  e('gaste 12.50 en pasajes', { tipo: 'gasto', nombre: 'Pasajes', monto: 12.5 });
  e('me pagaron 1200 de sueldo', { tipo: 'ingreso', nombre: 'Sueldo', monto: 1200 });
  e('pagué 40 a Juan', { tipo: 'pago', nombre: 'JUAN', monto: 40 }, ['JUAN', 'Ana']);
  e('le pagué una cuota a Juan', { tipo: 'pago', nombre: 'Juan' }, ['Juan']);
  e('debo a Juan 12 cuotas de 50', { n: 12, cuota: 50, ya: 0 }); e('pagué 18 cuotas de 68 a Juan, le debo cuotas de 40', J);
  e('Debo a mi hermano 300', { tipo: 'deuda', monto: 300, nombre: 'Hermano' }); e('debo 600 de alquiler', { tipo: 'deuda', monto: 600 });
  e('debo 850 a la tarjeta', { tipo: 'deuda', nombre: 'Tarjeta', banco: true, monto: 850 }); e('Pedro me debe 80', { tipo: 'cobro', nombre: 'Pedro', monto: 80 });
  e('debo a María diez cuotas de 100 mensuales', { nombre: 'María', n: 10, cuota: 100, cada: 'mes' }); e('gasté 30 soles en el mercado', { tipo: 'gasto', nombre: 'Mercado', monto: 30 });
  e('debo 600 de alquiler', { nombre: 'Alquiler' }); e('pagué 30 de taxi', { tipo: 'pago', nombre: 'Taxi', monto: 30 });
  e('hola qué tal', { tipo: '', monto: 0 }); e('', { tipo: '' });
}
