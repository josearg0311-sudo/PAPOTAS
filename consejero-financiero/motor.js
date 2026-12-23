/* CONSEJERO · motor
   Solo cuentas: no toca la pantalla ni guarda nada. Por eso se puede probar
   aparte (node pruebas.js). Todos los montos son mensuales y las tasas son
   anuales efectivas (TEA), en porcentaje. */
(function (raiz) {
  'use strict';
  const TOPE = 600;          // 50 años: más allá, «sin fecha»
  const TASA_CARA = 20;      // desde aquí una deuda se ataca antes que el fondo
  const NADA = 0.005;
  const suma = (l, k) => l.reduce((t, x) => t + (x[k] || 0), 0);
  const mensual = (tea) => Math.pow(1 + tea / 100, 1 / 12) - 1;

  /* «1,500.50», «1.500,50», «S/ 1 500»: se entienden todos. En una tasa un
     separador suelto siempre es decimal; en un monto, tres cifras detrás
     significan miles. */
  function leerNumero(txt, esTasa) {
    if (typeof txt === 'number') return isFinite(txt) && txt > 0 ? txt : 0;
    let s = String(txt == null ? '' : txt).replace(/[^\d.,]/g, '');
    const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0 && p >= 0) {
      const dec = c > p ? ',' : '.', mil = dec === ',' ? '.' : ',';
      s = s.split(mil).join('').replace(dec, '.');
    } else if (c >= 0 || p >= 0) {
      const sep = c >= 0 ? ',' : '.', partes = s.split(sep);
      const miles = partes.length > 2 ||
        (!esTasa && partes[1].length === 3 && /^[1-9]/.test(partes[0]));
      s = miles ? partes.join('') : partes.join('.');
    }
    const n = parseFloat(s);
    return isFinite(n) && n > 0 ? Math.min(n, esTasa ? 1000 : 1e12) : 0;
  }

  function resumen(e) {
    const ingreso = suma(e.ingresos, 'monto');
    const necesario = suma(e.gastos.filter((g) => g.tipo !== 'gusto'), 'monto');
    const gustos = suma(e.gastos.filter((g) => g.tipo === 'gusto'), 'monto');
    const vivas = e.deudas.filter((d) => d.saldo > NADA);
    const cuotas = suma(vivas, 'cuota');
    const basico = necesario + cuotas;
    return {
      ingreso, necesario, gustos, cuotas, basico, vivas,
      deuda: suma(vivas, 'saldo'),
      sobra: ingreso - necesario - gustos - cuotas,
      cobertura: basico > 0 ? e.fondo / basico : 0,
      mesesFondo: e.variable ? 6 : 3
    };
  }

  /* Un mes de deudas: interés y luego la cuota. Devuelve lo que sobró de las
     cuotas de las que ya se terminaron. */
  function pasarMes(ds) {
    let libre = 0, interes = 0;
    ds.forEach((d) => {
      if (d.saldo > NADA) {
        const i = d.saldo * mensual(d.tasa);
        interes += i; d.saldo += i;
      }
      const pago = Math.min(d.cuota, d.saldo);
      d.saldo -= pago; libre += d.cuota - pago;
      if (d.saldo <= NADA) d.saldo = 0;
    });
    return { libre, interes };
  }
  const copiar = (ds) => ds.map((d) => ({ ...d }));

  /* La ruta: a dónde va cada mes el dinero que sobra, en este orden:
     un mes de colchón → deudas caras → fondo completo → metas por fecha. */
  function ruta(e, extra) {
    const r = resumen(e), ds = copiar(r.vivas);
    const disponible = r.sobra + (extra || 0);
    let fondo = e.fondo;
    const metas = e.metas.filter((m) => m.total > 0)
      .map((m) => ({ ...m, falta: Math.max(0, m.total - m.guardado) }))
      .sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999'));
    const caras = ds.filter((d) => d.tasa >= TASA_CARA).sort((a, b) => b.tasa - a.tasa);
    const colchon = r.basico;
    const completo = () => (r.necesario + suma(ds.filter((d) => d.saldo > 0), 'cuota')) * r.mesesFondo;

    const hitos = [{ id: 'colchon', nombre: 'Un mes de colchón', ok: () => fondo >= colchon - NADA }];
    if (caras.length) hitos.push({ id: 'caras', nombre: 'Sin deudas caras', ok: () => caras.every((d) => !d.saldo) });
    hitos.push({ id: 'fondo', nombre: r.mesesFondo + ' meses de fondo',
      ok: () => fondo >= completo() - NADA && caras.every((d) => !d.saldo) });
    metas.forEach((m) => hitos.push({ id: 'meta', meta: m.id, nombre: m.nombre || 'Meta', ok: () => m.falta <= NADA }));
    if (ds.length) hitos.push({ id: 'deudas', nombre: 'Cero deudas', ok: () => ds.every((d) => !d.saldo) });
    hitos.forEach((h) => { h.mes = h.ok() ? 0 : null; });

    if (disponible >= 0 && r.ingreso > 0) {
      for (let m = 1; m <= TOPE && hitos.some((h) => h.mes === null); m++) {
        let bolsa = disponible + pasarMes(ds).libre;
        const echar = (falta) => { const x = Math.min(bolsa, Math.max(0, falta)); bolsa -= x; return x; };
        fondo += echar(colchon - fondo);
        caras.forEach((d) => { d.saldo -= echar(d.saldo); if (d.saldo <= NADA) d.saldo = 0; });
        fondo += echar(completo() - fondo);
        metas.forEach((x) => { x.falta -= echar(x.falta); });
        // Con todo cubierto, lo que quede adelanta las deudas baratas.
        ds.slice().sort((a, b) => b.tasa - a.tasa)
          .forEach((d) => { d.saldo -= echar(d.saldo); if (d.saldo <= NADA) d.saldo = 0; });
        hitos.forEach((h) => { if (h.mes === null && h.ok()) h.mes = m; });
      }
    }
    return hitos.map(({ ok, ...h }) => h);
  }

  /* Tres maneras de pagar. «minimos» no reaprovecha las cuotas que se liberan;
     las otras dos sí, y además meten el extra. */
  function pagar(deudas, extra, modo) {
    const ds = copiar(deudas.filter((d) => d.saldo > NADA));
    const total = () => suma(ds, 'saldo');
    const serie = [total()];
    let interes = 0, m = 0;
    while (total() > NADA && m < TOPE) {
      const p = pasarMes(ds);
      interes += p.interes; m++;
      if (modo !== 'minimos') {
        let bolsa = extra + p.libre;
        ds.filter((d) => d.saldo > 0)
          .sort((a, b) => modo === 'bola' ? a.saldo - b.saldo : b.tasa - a.tasa || a.saldo - b.saldo)
          .forEach((d) => { const x = Math.min(bolsa, d.saldo); d.saldo -= x; bolsa -= x; if (d.saldo <= NADA) d.saldo = 0; });
      }
      serie.push(total());
    }
    const acaba = total() <= NADA;
    return { meses: acaba ? m : null, interes: acaba ? interes : null, serie };
  }

  const noBaja = (d) => d.saldo > NADA && d.cuota <= d.saldo * mensual(d.tasa) + NADA;

  function cuotaDe(precio, tea, n) {
    const i = mensual(tea);
    n = Math.max(1, Math.round(n));
    return i > 0 ? precio * i / (1 - Math.pow(1 + i, -n)) : precio / n;
  }

  /* Interés compuesto con aporte a fin de mes. */
  function crecer(inicial, aporte, tea, anos) {
    const i = mensual(tea), con = [inicial], sin = [inicial];
    for (let m = 1; m <= anos * 12; m++) {
      con.push(con[m - 1] * (1 + i) + aporte);
      sin.push(sin[m - 1] + aporte);
    }
    return { con, sin };
  }

  /* Nota de 0 a 100: cuatro señales de 25 puntos cada una. */
  function salud(e) {
    const r = resumen(e), I = r.ingreso;
    const t = (x) => Math.round(25 * Math.max(0, Math.min(1, x)));
    const partes = [
      { id: 'sobra', nombre: 'Lo que te queda', valor: I ? r.sobra / I : 0, puntos: I ? t(r.sobra / I / 0.2) : 0 },
      { id: 'fondo', nombre: 'Fondo de emergencia', valor: r.cobertura, puntos: t(r.cobertura / r.mesesFondo) },
      { id: 'deuda', nombre: 'Peso de las cuotas', valor: I ? r.cuotas / I : 0, puntos: I ? t(1 - r.cuotas / I / 0.4) : 0 },
      { id: 'necesario', nombre: 'Gastos necesarios', valor: I ? r.necesario / I : 0, puntos: I ? t((0.8 - r.necesario / I) / 0.3) : 0 }
    ];
    return { total: suma(partes, 'puntos'), partes };
  }

  function compra(e, c) {
    const r = resumen(e), antes = ruta(e, 0).find((h) => h.id === 'fondo').mes;
    const cuota = c.modo === 'cuotas' ? cuotaDe(c.precio, c.tasa, c.n) : 0;
    const e2 = c.modo === 'cuotas'
      ? { ...e, deudas: e.deudas.concat({ id: 'x', nombre: 'Compra', saldo: c.precio, tasa: c.tasa, cuota }) }
      : { ...e, fondo: Math.max(0, e.fondo - c.precio) };
    const r2 = resumen(e2), despues = ruta(e2, 0).find((h) => h.id === 'fondo').mes;
    const falta = c.modo === 'contado' ? Math.max(0, c.precio - e.fondo) : 0;
    let nivel;
    if (c.modo === 'cuotas') {
      nivel = r2.sobra < 0 || r2.cuotas > 0.35 * r.ingreso ? 'no'
        : r2.sobra < 0.1 * r.ingreso || c.tasa >= TASA_CARA || r.cobertura < 1 ? 'ojo' : 'si';
    } else {
      nivel = falta > 0 || r2.cobertura < 1 ? 'no' : r2.cobertura < r.mesesFondo ? 'ojo' : 'si';
    }
    return { nivel, cuota, total: c.modo === 'cuotas' ? cuota * Math.max(1, Math.round(c.n)) : c.precio,
      sobra: r2.sobra, cobertura: r2.cobertura, pesoCuotas: r.ingreso ? r2.cuotas / r.ingreso : 0,
      falta, antes, despues, espera: r.sobra > 0 ? Math.ceil(c.precio / r.sobra) : null };
  }

  /* Meses que quedan hasta una fecha AAAA-MM-DD, contados por calendario. */
  function mesesHasta(fecha, hoy) {
    const m = /^(\d{4})-(\d\d)/.exec(fecha || '');
    return m ? (m[1] - hoy.getFullYear()) * 12 + (m[2] - 1 - hoy.getMonth()) : null;
  }

  /* Media mensual del respaldo de la app «Cuentas». El mes en curso está a
     medias, así que solo se usa si no hay otro. */
  function desdeCuentas(movs, hoy) {
    const este = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0');
    const buenos = movs.filter((t) => t && /^\d{4}-\d\d/.test(t.date) && +t.amount > 0);
    const todos = [...new Set(buenos.map((t) => t.date.slice(0, 7)))].filter((m) => m <= este).sort();
    const cerrados = todos.filter((m) => m < este);
    const meses = (cerrados.length ? cerrados : todos).slice(-3);
    const g = { Ingreso: {}, Gasto: {} };
    buenos.filter((t) => meses.includes(t.date.slice(0, 7))).forEach((t) => {
      const lado = g[t.type === 'Ingreso' ? 'Ingreso' : 'Gasto'];
      const c = String(t.cat || t.desc || 'Otros');
      lado[c] = (lado[c] || 0) + +t.amount;
    });
    const lista = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])
      .map(([nombre, v]) => ({ nombre, monto: Math.round(v / meses.length * 100) / 100 }));
    const gusto = /salida|ocio|entreten|suscrip|streaming|ropa|regalo|viaje|restaur|antojo|gusto|juego/i;
    return { meses, ingresos: lista(g.Ingreso),
      gastos: lista(g.Gasto).map((x) => ({ ...x, tipo: gusto.test(x.nombre) ? 'gusto' : 'necesario' })) };
  }

  const M = { TASA_CARA, leerNumero, resumen, ruta, pagar, noBaja, cuotaDe, crecer, salud, compra, mesesHasta, desdeCuentas, mensual };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else raiz.Motor = M;
})(typeof self !== 'undefined' ? self : this);
