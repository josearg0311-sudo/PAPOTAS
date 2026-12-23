/* CONSEJERO · motor
   Solo cuentas: no toca la pantalla ni guarda nada. Por eso se puede probar
   aparte (node pruebas.js). Todos los montos son mensuales y las tasas son
   anuales efectivas (TEA), en porcentaje. */
(function (raiz) {
  'use strict';
  const TOPE = 600;          // 50 años: más allá, «sin fecha»
  const TASA_CARA = 20;      // desde aquí una deuda se ataca antes que el fondo
  const RINDE = 4;           // % anual por encima de la inflación, para la línea de inversión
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

  /* Un simulacro cambia el punto de partida: «sube» encarece los gastos y
     «sueldo» mejora los ingresos, los dos en % y para siempre. */
  function conCambios(e, g) {
    const por = (l, x) => l.map((v) => ({ ...v, monto: v.monto * (1 + (x || 0) / 100) }));
    return g ? { ...e, ingresos: por(e.ingresos, g.sueldo), gastos: por(e.gastos, g.sube) } : e;
  }

  /* El viaje mes a mes. El dinero que sobra va, en este orden: tapar huecos →
     un mes de colchón → deudas caras → fondo completo → metas por fecha →
     resto de deudas → inversión.
     golpe = { paro: meses sin ingresos, gasto: imprevisto del primer mes,
               sube: %, sueldo: % }. Lo que no se puede cubrir queda en «hueco». */
  function viaje(e0, extra, golpe) {
    const g = golpe || {}, e = conCambios(e0, golpe);
    const r = resumen(e), ds = copiar(r.vivas), disponible = r.sobra + (extra || 0);
    let fondo = e.fondo, inv = 0, hueco = 0;
    const metas = e.metas.filter((m) => m.total > 0)
      .map((m) => ({ ...m, falta: Math.max(0, m.total - m.guardado) }))
      .sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999'));
    const caras = ds.filter((d) => d.tasa >= TASA_CARA).sort((a, b) => b.tasa - a.tasa);
    const porTasa = ds.slice().sort((a, b) => b.tasa - a.tasa);
    const colchon = r.basico, libre = 300 * (r.necesario + r.gustos);   // 25 años de gastos
    const completo = () => (r.necesario + suma(ds.filter((d) => d.saldo > 0), 'cuota')) * r.mesesFondo;
    const sinCaras = () => caras.every((d) => !d.saldo);
    const firme = () => hueco <= NADA && fondo >= completo() - NADA && sinCaras();

    // «monto» es lo que cuesta cada logro; se fija el mes en que se alcanza.
    const debia = { caras: suma(caras, 'saldo'), todas: suma(ds, 'saldo') };
    const hitos = [{ id: 'colchon', linea: 'fondo', nombre: 'Un mes de colchón', monto: () => colchon, ok: () => fondo >= colchon - NADA }];
    if (caras.length) hitos.push({ id: 'caras', linea: 'deudas', nombre: 'Sin deudas caras', monto: () => debia.caras, ok: sinCaras });
    hitos.push({ id: 'fondo', linea: 'fondo', nombre: r.mesesFondo + ' meses de fondo', monto: completo, ok: firme });
    metas.forEach((m) => hitos.push({ id: 'meta', linea: 'metas', meta: m.id, nombre: m.nombre || 'Meta', monto: () => m.total, ok: () => m.falta <= NADA }));
    if (ds.length) hitos.push({ id: 'deudas', linea: 'deudas', nombre: 'Cero deudas', monto: () => debia.todas, ok: () => ds.every((d) => !d.saldo) });
    hitos.push({ id: 'libre', linea: 'inversion', nombre: 'Vivir de lo tuyo', monto: () => libre, ok: () => libre > 0 && inv >= libre });
    hitos.forEach((h) => { h.mes = h.ok() ? 0 : null; h.vale = h.monto(); });

    const foto = () => {
      const deuda = suma(ds, 'saldo'), met = metas.reduce((t, m) => t + Math.max(m.guardado, m.total - m.falta), 0);
      return { fondo, deuda, metas: met, inv, hueco, firme: firme(), neto: fondo + met + inv - deuda - hueco };
    };
    const serie = [foto()], i = mensual(RINDE);
    for (let m = 1; m <= TOPE; m++) {
      let bolsa = (m <= (g.paro || 0) ? r.sobra - r.ingreso : disponible) + pasarMes(ds).libre - (m === 1 ? g.gasto || 0 : 0);
      inv *= 1 + i;
      if (bolsa < 0) {
        // Primero se gastan los ahorros, luego lo invertido; el resto es hueco.
        const f = Math.min(fondo, -bolsa); fondo -= f; bolsa += f;
        const v = Math.min(inv, -bolsa); inv -= v; bolsa += v;
        hueco -= bolsa; bolsa = 0;
      }
      const echar = (falta) => { const x = Math.min(bolsa, Math.max(0, falta)); bolsa -= x; return x; };
      const abonar = (d) => { d.saldo -= echar(d.saldo); if (d.saldo <= NADA) d.saldo = 0; };
      hueco -= echar(hueco);
      fondo += echar(colchon - fondo);
      caras.forEach(abonar);
      fondo += echar(completo() - fondo);
      metas.forEach((x) => { x.falta -= echar(x.falta); });
      porTasa.forEach(abonar);
      inv += bolsa;
      // Si el mes no cierra de forma permanente, no se promete ninguna fecha.
      if (disponible >= 0 && r.ingreso > 0 && hueco <= NADA) hitos.forEach((h) => { if (h.mes === null && h.ok()) { h.mes = m; h.vale = h.monto(); } });
      serie.push(foto());
    }
    return { hitos: hitos.map(({ ok, monto, ...h }) => h), serie };
  }
  const ruta = (e, extra) => viaje(e, extra).hitos;

  function simulacro(e, golpe) {
    const n = viaje(e, 0), g = viaje(e, 0, golpe);
    const desde = (s) => { let i = s.length; while (i && s[i - 1].firme) i--; return i < s.length ? i : null; };
    return { normal: n.serie, con: g.serie, hueco: Math.max(...g.serie.slice(0, 121).map((x) => x.hueco)),
      minimo: Math.min(...g.serie.slice(0, 25).map((x) => x.fondo)),
      antes: desde(n.serie), despues: desde(g.serie), sobra: resumen(conCambios(e, golpe)).sobra };
  }

  /* Cuánto acerca la ruta recortar una parte de cada gasto. */
  function palancas(e, parte) {
    const base = ruta(e, 0), id = base.find((h) => h.id === 'fondo').mes === 0 ? 'libre' : 'fondo';
    const antes = base.find((h) => h.id === id).mes;
    return { id, lista: e.gastos.filter((g) => g.monto > 0).sort((a, b) => b.monto - a.monto).slice(0, 5).map((g) => {
      const mes = ruta({ ...e, gastos: e.gastos.map((x) => x === g ? { ...x, monto: x.monto * (1 - parte) } : x) }, 0).find((h) => h.id === id).mes;
      return { nombre: g.nombre, recorte: g.monto * parte, ano: g.monto * parte * 12, gana: antes === null || mes === null ? null : antes - mes, desbloquea: antes === null && mes !== null };
    }) };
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

  /* --- Control de pagos ---
     Las fechas son textos AAAA-MM-DD y los meses AAAA-MM: se comparan como
     texto y no dependen de la zona horaria. */
  const dias = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const masMes = (mes, n) => { const [a, m] = mes.split('-').map(Number), t = a * 12 + m - 1 + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
  /* Día 31 en un mes de 30 vence el 30. Sin día puesto, el último del mes. */
  function vence(mes, dia) {
    const [a, m] = mes.split('-').map(Number), fin = new Date(Date.UTC(a, m, 0)).getUTCDate();
    return mes + '-' + String(Math.min(dia || 31, fin)).padStart(2, '0');
  }

  /* El libro de una deuda: parte del saldo que dijiste (base, en la fecha
     «desde») y aplica los pagos uno a uno. El interés corre por días. Los pagos
     «cerrados» ya estaban dentro del saldo cuando lo corregiste: no restan. */
  function libro(d, pagos) {
    let saldo = d.base, al = d.desde;
    const detalle = {};
    pagos.map((p, i) => [p, i]).filter(([p]) => p.deuda === d.id && !p.cerrado)
      .sort((a, b) => a[0].fecha.localeCompare(b[0].fecha) || a[1] - b[1]).forEach(([p]) => {
        const interes = saldo * (Math.pow(1 + d.tasa / 100, Math.max(0, dias(al, p.fecha)) / 365) - 1);
        const debe = saldo + interes;
        saldo = Math.max(0, debe - p.monto);
        if (saldo < 0.01) saldo = 0;
        if (p.fecha > al) al = p.fecha;
        detalle[p.id] = { interes: Math.min(interes, p.monto), capital: Math.max(0, Math.min(p.monto, debe) - interes), saldo };
      });
    return { saldo, al, detalle };
  }

  /* Cuotas sin cubrir de una deuda: todas las atrasadas y la siguiente. */
  function pendientes(d, pagos, hoy) {
    if (!(d.saldo > NADA) || !(d.cuota > 0)) return [];
    const este = hoy.slice(0, 7), res = [];
    let mes = d.alta.slice(0, 7);
    if (vence(mes, d.dia) < d.alta) mes = masMes(mes, 1);
    const tocaria = d.saldo * (1 + mensual(d.tasa));
    for (let i = 0; i < 600; i++, mes = masMes(mes, 1)) {
      const suyos = pagos.filter((p) => p.deuda === d.id && p.mes === mes);
      // Cada mes se mide con la cuota que había cuando se pagó.
      const cuota = suyos.length && suyos[0].cuota ? suyos[0].cuota : d.cuota;
      const falta = cuota - suma(suyos, 'monto');
      if (falta > 0.5) {
        const fecha = vence(mes, d.dia), n = dias(hoy, fecha);
        res.push({ deuda: d.id, mes, fecha, dias: n, falta: Math.min(falta, tocaria), parcial: suyos.length > 0,
          estado: n < 0 ? 'atrasado' : n === 0 ? 'hoy' : n <= 7 ? 'pronto' : 'luego' });
        if (mes >= este) break;
      }
    }
    return res;
  }

  /* La tasa que explica un préstamo del que solo sabes cuota y cuotas que faltan. */
  function tasaDe(saldo, cuota, n) {
    if (!(saldo > 0 && cuota > 0 && n >= 1) || cuota * n <= saldo * 1.0001) return 0;
    let a = 0, b = 1000;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (cuotaDe(saldo, m, n) < cuota) a = m; else b = m; }
    return Math.round(a * 100) / 100;
  }

  /* Qué consigue un pago extra hoy en una deuda concreta. */
  function abono(deudas, id, monto) {
    const vivas = deudas.filter((d) => d.saldo > NADA), antes = pagar(vivas, 0, 'avalancha');
    const despues = pagar(vivas.map((d) => d.id === id ? { ...d, saldo: Math.max(0, d.saldo - monto) } : d), 0, 'avalancha');
    // Una deuda liquidada libera su cuota: se sigue usando para las demás.
    const d = vivas.find((x) => x.id === id);
    if (d && monto >= d.saldo) {
      const r = pagar(vivas.filter((x) => x.id !== id), d.cuota, 'avalancha');
      return { ahorra: antes.interes === null || r.interes === null ? null : antes.interes - r.interes, meses: antes.meses === null || r.meses === null ? null : antes.meses - r.meses, liquida: true };
    }
    return { ahorra: antes.interes === null || despues.interes === null ? null : antes.interes - despues.interes,
      meses: antes.meses === null || despues.meses === null ? null : antes.meses - despues.meses, liquida: false };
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

  const M = { libro, pendientes, vence, masMes, dias, tasaDe, abono, TASA_CARA, RINDE, viaje, simulacro, palancas, leerNumero, resumen, ruta, pagar, noBaja, cuotaDe, crecer, salud, compra, mesesHasta, desdeCuentas, mensual };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else raiz.Motor = M;
})(typeof self !== 'undefined' ? self : this);
