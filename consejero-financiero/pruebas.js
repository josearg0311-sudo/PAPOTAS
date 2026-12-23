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
cerca(M.tasaDe(1200, M.cuotaDe(1200, 40, 12), 12), 40, 0.02); a.strictEqual(M.tasaDe(1200, 100, 12), 0);
const ab = M.abono([{ id: 'x', saldo: 1000, tasa: 0, cuota: 100 }], 'x', 300); a.strictEqual(ab.meses, 3); cerca(ab.ahorra, 0);
a(M.abono(dos.map((d, i) => ({ ...d, id: i })), 0, 500).ahorra > 0); a(M.abono(dos.map((d, i) => ({ ...d, id: i })), 1, 1000).liquida);
console.log('Todas las pruebas pasan');
