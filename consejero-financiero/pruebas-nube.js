/* node pruebas-nube.js · lo que se anota en dos equipos no se pierde ni se pisa. */
const a = require('assert'), { juntar: J, huella } = require('./nube.js');
const e = (o) => ({ moneda: 'S/', fondo: 900, ingresos: [], gastos: [], cuentas: [], posibles: [], deudas: [], pagos: [], movs: [], metas: [], historial: [], ...o });
const ids = (l) => l.map((x) => x.id).sort().join();
const mv = (id, monto, tipo = 'gasto') => ({ id, monto, tipo, fecha: '2027-01-10' });
let b = e({ deudas: [{ id: 'd1', nombre: 'Banco', base: 100, dia: 5 }, { id: 'd2', nombre: 'Tía', base: 50 }] });
// Cada equipo agrega lo suyo: quedan las dos cosas.
let r = J(b, e({ deudas: b.deudas.concat({ id: 'd3' }) }), e({ deudas: b.deudas.concat({ id: 'd4' }) })); a.strictEqual(ids(r.deudas), 'd1,d2,d3,d4');
// Cambios en campos distintos de la misma deuda: valen ambos.
r = J(b, e({ deudas: [{ ...b.deudas[0], nombre: 'BCP' }, b.deudas[1]] }), e({ deudas: [{ ...b.deudas[0], dia: 9 }, b.deudas[1]] })); a.deepStrictEqual(r.deudas[0], { id: 'd1', nombre: 'BCP', base: 100, dia: 9 });
// Borrar en uno borra en el otro, salvo que allí lo hayan cambiado.
a.strictEqual(ids(J(b, e({ deudas: [b.deudas[0]] }), b).deudas), 'd1'); a.strictEqual(ids(J(b, b, e({ deudas: [b.deudas[0]] })).deudas), 'd1');
a.strictEqual(ids(J(b, e({ deudas: [b.deudas[0]] }), e({ deudas: [b.deudas[0], { ...b.deudas[1], base: 80 }] })).deudas), 'd1,d2');
// El dinero: dos gastos se restan los dos; un monto escrito a mano manda.
b = e(); r = J(b, e({ fondo: 850, movs: [mv('a', 50)] }), e({ fondo: 870, movs: [mv('b', 30)] })); a.strictEqual(r.fondo, 820);
a.strictEqual(J(b, e({ fondo: 500 }), e({ fondo: 870, movs: [mv('b', 30)] })).fondo, 470); a.strictEqual(J(b, e({ fondo: 500 }), e({ fondo: 505 })).fondo, 500);
a.strictEqual(J(b, e({ fondo: 750, pagos: [{ id: 'p', monto: 150, fecha: '2027-01-10' }] }), e({ fondo: 1000, movs: [mv('c', 100, 'ingreso')] })).fondo, 850);
a.strictEqual(J(b, b, e({ fondo: 10 })).fondo, 10); a.strictEqual(J(b, e({ fondo: 10 }), b).fondo, 10);
// El orden de los campos y el saldo calculado no cuentan como cambio.
a.strictEqual(huella({ a: 1, deudas: [{ id: 'x', saldo: 1, n: 2 }] }), huella({ deudas: [{ n: 2, saldo: 9, id: 'x' }], a: 1 }));
// Al azar: nada nuevo se pierde, nada borrado vuelve, y da igual quién junte primero.
let sem = 11; const az = (n) => { sem = (sem * 16807) % 2147483647; return sem % n; }; let n = 0;
for (let k = 0; k < 3000; k++) {
  const base = e({ pagos: Array.from({ length: az(6) }, (_, i) => ({ id: 'b' + i, monto: 1 + az(90), fecha: '2027-01-0' + (1 + az(9)) })) });
  const toca = (q) => { const nuevos = [], fuera = [], cambia = []; let l = base.pagos.map((x) => ({ ...x })); l = l.filter((x) => { if (az(4)) return true; fuera.push(x.id); return false; });
    l.forEach((x) => { if (!az(4)) { x['c' + q] = 1; cambia.push(x.id); } }); for (let i = az(3); i--;) { n++; nuevos.push('n' + q + n); l.push({ id: 'n' + q + n, monto: 5, fecha: '2027-01-15' }); } return { e: e({ pagos: l }), nuevos, fuera, cambia }; };
  const x = toca('x'), y = toca('y'), m = J(base, x.e, y.e), w = J(base, y.e, x.e), t = new Set(m.pagos.map((p) => p.id));
  a.strictEqual(t.size, m.pagos.length); x.nuevos.concat(y.nuevos).forEach((i) => a(t.has(i)));
  x.fuera.forEach((i) => a.strictEqual(t.has(i), y.cambia.includes(i))); y.fuera.forEach((i) => a.strictEqual(t.has(i), x.cambia.includes(i)));
  const s = (z) => huella({ pagos: z.pagos.slice().sort((p, q) => p.id < q.id ? -1 : 1) }); a.strictEqual(s(m), s(w));
}
{ // Un cobro anotado en un equipo y un pago en el otro: quedan los dos y el dinero cuadra.
  const b = { fondo: 100, pagos: [], movs: [], cobros: [{ id: 'c1', base: 50 }], recibos: [], historial: [] }, r = J(b, { ...b, fondo: 150, recibos: [{ id: 'r1', deuda: 'c1', monto: 50, fecha: '2027-01-02' }] }, { ...b, fondo: 80, pagos: [{ id: 'p1', monto: 20, fecha: '2027-01-02' }] });
  if (r.fondo !== 130 || r.recibos.length !== 1 || r.pagos.length !== 1 || r.cobros.length !== 1) throw new Error('cobros ' + JSON.stringify(r));
}
console.log('La nube junta bien');
