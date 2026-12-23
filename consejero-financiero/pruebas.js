/* node pruebas.js */
const a = require('assert'), M = require('./motor.js');
const cerca = (x, y, t = 0.01) => a(Math.abs(x - y) <= t, x + ' ≠ ' + y);
const base = (o) => ({ ingresos: [{ monto: 1000 }], gastos: [{ monto: 600, tipo: 'necesario' }], deudas: [], metas: [], fondo: 0, variable: false, ...o });

for (const [t, v] of [['1,500', 1500], ['1.500', 1500], ['1,500.50', 1500.5], ['1.500,50', 1500.5], ['S/ 1 500', 1500],
  ['12,5', 12.5], ['0.125', 0.125], ['1,234,567', 1234567], ['', 0], ['abc', 0]]) a.strictEqual(M.leerNumero(t), v, t);
a.strictEqual(M.leerNumero('12.125', true), 12.125);

// Ruta sin deudas: 400 al mes; 600 de colchón → mes 2; 1800 de fondo → mes 5.
let h = M.ruta(base(), 0);
a.deepStrictEqual(h.map((x) => x.mes), [2, 5]);
a.deepStrictEqual(M.ruta(base(), 200).map((x) => x.mes), [1, 3]);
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
console.log('Todas las pruebas pasan');
