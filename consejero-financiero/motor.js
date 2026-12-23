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
    const necesario = suma(e.gastos.filter((g) => g.tipo !== 'gusto'), 'monto') +
      suma((e.cuentas || []).filter((c) => c.repite === 'mes'), 'monto');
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
    if (d.saldo > NADA && d.forma === 'fecha' && d.fecha) {
      const n = dias(hoy, d.fecha);
      return [{ deuda: d.id, mes: '', fecha: d.fecha, dias: n, falta: d.saldo, parcial: false, estado: n < 0 ? 'atrasado' : n === 0 ? 'hoy' : n <= 7 ? 'pronto' : 'luego' }];
    }
    if (!(d.saldo > NADA) || !(d.cuota > 0) || (d.forma && d.forma !== 'cuotas')) return [];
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

  /* --- Estrategia ---
     Simula el dinero día por día: entra lo que ganas, sale lo que gastas para
     vivir y se pagan cuentas y cuotas cuando vencen. Si no alcanza para todo,
     manda la prioridad: 1) lo que te cortan o pierdes, 2) cuotas y cuentas con
     mora, 3) lo que puede esperar. Antes de pagar algo se aparta lo más urgente
     que vence antes del próximo ingreso.
     Lo que sobra adelanta deudas, pero solo si los próximos tres meses aguantan.
       caja    → primero un mes de colchón, luego la deuda más cara
       interes → todo a la deuda más cara
       cuotas  → a la que libera más cuota por cada moneda pagada */
  const PRIO = { corta: 1, mora: 2, espera: 3 };
  function estrategia(e, hoy, o) {
    o = o || {};
    const N = o.dias || 5475, T0 = Date.parse(hoy + 'T00:00:00Z');
    const fecha = (i) => new Date(T0 + i * 864e5).toISOString().slice(0, 10);
    const este = hoy.slice(0, 7), nMeses = Math.ceil(N / 28) + 2;
    const entra = new Float64Array(N + 100), quien = {}, obl = {};
    const llega = (i, monto, nombre) => { if (i > 0 && i < N + 100 && monto > 0) { entra[i] += monto; (quien[i] = quien[i] || []).push([nombre, monto]); } };
    const toca = (i, x) => { if (i < N + 100) (obl[Math.max(0, i)] = obl[Math.max(0, i)] || []).push(x); };
    // Los ingresos cuentan desde mañana: lo de hoy ya está en tu bolsillo.
    e.ingresos.forEach((x) => { for (let k = 0; k < nMeses; k++) llega(dias(hoy, vence(masMes(este, k), x.dia)), x.monto, x.nombre || 'Ingreso'); });
    (e.posibles || []).filter((x) => x.tipo === 'seguro' || (x.tipo === 'probable' && o.probable))
      .forEach((x) => llega(x.fecha ? dias(hoy, x.fecha) : 30, x.monto, x.nombre || 'Dinero extra'));
    (e.cuentas || []).filter((c) => !c.pagada && c.monto > 0 && c.fecha).forEach((c) => {
      const x = { id: c.id, tipo: 'cuenta', nombre: c.nombre || 'Cuenta', prio: PRIO[c.clase] || 2, monto: c.monto };
      if (c.repite !== 'mes') return toca(dias(hoy, c.fecha), { ...x, fecha: c.fecha });
      for (let k = 0; k < nMeses; k++) { const f = vence(masMes(c.fecha.slice(0, 7), k), c.dia || +c.fecha.slice(8)); toca(dias(hoy, f), { ...x, fecha: f }); }
    });
    const ds = e.deudas.filter((d) => d.saldo > NADA).map((d) => ({ ...d, dia1: Math.pow(1 + d.tasa / 100, 1 / 365) }));
    ds.forEach((d) => {
      // Un trato a fecha fija vence entero ese día; uno «cuando pueda» no vence.
      if (d.forma === 'fecha' && d.fecha) toca(dias(hoy, d.fecha), { id: d.id, tipo: 'deuda', nombre: d.nombre || 'Deuda', prio: PRIO[d.clase] || 2, d, monto: Infinity, fecha: d.fecha });
      if ((d.forma && d.forma !== 'cuotas') || !(d.cuota > 0)) return;
      const pen = pendientes(d, e.pagos || [], hoy), x = { id: d.id, tipo: 'deuda', nombre: d.nombre || 'Deuda', prio: PRIO[d.clase] || 2, d };
      pen.forEach((p) => toca(p.dias, { ...x, monto: p.falta, fecha: p.fecha }));
      if (pen.length) for (let k = 1; k < nMeses; k++) { const f = vence(masMes(pen[pen.length - 1].mes, k), d.dia); toca(dias(hoy, f), { ...x, monto: d.cuota, fecha: f }); }
    });
    const vivir = suma(e.gastos, 'monto') / 30.4;
    const mesFijo = suma(e.gastos, 'monto') + suma(ds, 'cuota') + suma((e.cuentas || []).filter((c) => c.repite === 'mes'), 'monto');
    const piso = o.modo === 'caja' ? Math.max(mesFijo, o.piso || 0) : o.piso || 0;
    // Lo que costará dentro de n días: un saldo con interés sigue creciendo.
    const vale = (x, n) => x.d ? Math.min(x.monto, x.d.saldo * Math.pow(x.d.dia1, n || 0)) : x.monto;
    const elige = () => ds.filter((d) => d.saldo > NADA).sort((a, b) => o.modo === 'cuotas' ? b.cuota / b.saldo - a.cuota / a.saldo || a.saldo - b.saldo : b.tasa - a.tasa || a.saldo - b.saldo)[0];

    let caja = e.fondo + (o.suma || 0), cola = [], interes = 0, fin = null, minimo = caja, sinVivir = false;
    const acciones = [], faltas = [], serie = [], anota = (d, a) => { if (d <= 60) acciones.push({ dia: d, fecha: fecha(d), ...a }); };
    for (let d = 0; d < N; d++) {
      if (d) {
        ds.forEach((x) => { if (x.saldo) { const i = x.saldo * (x.dia1 - 1); x.saldo += i; interes += i; } });
        caja += entra[d] - vivir;
        (quien[d] || []).forEach(([nombre, monto]) => anota(d, { tipo: 'entra', nombre, monto }));
        if (caja < -NADA) { if (!sinVivir) faltas.push({ dia: d, fecha: fecha(d), id: '', nombre: 'tus gastos del día a día', falta: -caja, prio: 0 }); sinVivir = true; }
        if (caja < 0) caja = 0;
      }
      (obl[d] || []).forEach((x) => cola.push({ ...x }));
      if (cola.length) {
        cola.sort((a, b) => a.prio - b.prio || (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
        let sig = d + 1; while (sig < d + 31 && !entra[sig]) sig++;
        // Lo urgente que sigue sin pagarse también se aparta, hasta un mes.
        const antes = (prio) => { let t = prio > 1 ? vivir * (sig - d - 1) : 0; cola.forEach((x) => { if (x.prio < prio && x.visto && !x.listo && dias(x.fecha, fecha(d)) < 31) t += vale(x); }); for (let k = d + 1; k < sig; k++) (obl[k] || []).forEach((x) => { if (x.prio < prio) t += vale(x, k - d); }); return t; };
        cola = cola.filter((x) => {
          const m = vale(x); if (m <= NADA) return false;
          const libre = caja - antes(x.prio);
          if (libre + NADA < m) {
            if (!x.visto) { x.visto = true; faltas.push({ dia: d, fecha: fecha(d), id: x.id, tipo: x.tipo, nombre: x.nombre, falta: m - Math.max(0, libre), monto: m, prio: x.prio }); anota(d, { tipo: 'falta', id: x.id, clase: x.tipo, prio: x.prio, nombre: x.nombre, monto: m, falta: m - Math.max(0, libre), vence: x.fecha }); }
            return true;
          }
          x.listo = true; caja -= m; if (x.d) { x.d.saldo -= m; if (x.d.saldo < NADA) x.d.saldo = 0; }
          anota(d, { tipo: 'pagar', id: x.id, clase: x.tipo, prio: x.prio, nombre: x.nombre, monto: m, tarde: x.fecha < fecha(d), vence: x.fecha });
          return false;
        });
      }
      if (!cola.length && (!d || entra[d])) {
        let c = caja, bajo = caja;
        for (let k = d + 1; k <= d + 92; k++) { c += entra[k] - vivir; (obl[k] || []).forEach((x) => { c -= vale(x, k - d); }); if (c < bajo) bajo = c; }
        let sobra = Math.floor(bajo - piso), t;
        while (!o.sinExtra && sobra >= 10 && (t = elige())) {
          const m = Math.min(sobra, t.saldo); t.saldo -= m; if (t.saldo < NADA) t.saldo = 0; caja -= m; sobra -= Math.ceil(m);
          anota(d, { tipo: 'extra', id: t.id, clase: 'deuda', nombre: t.nombre || 'Deuda', monto: m, liquida: !t.saldo });
        }
      }
      if (d <= 60) { serie.push(caja); if (caja < minimo) minimo = caja; }
      if (fin === null && !cola.length && ds.every((x) => !x.saldo)) fin = d;
      if (d >= 60 && (fin !== null || cola.length > 40)) break;
    }
    return { modo: o.modo, fin, fechaFin: fin === null ? null : fecha(fin), interes: fin === null ? null : interes, acciones, faltas, serie, minimo, piso,
      margen: suma(e.ingresos, 'monto') - mesFijo };
  }

  /* Cuánto hay que conseguir hoy para que en 45 días no quede nada sin pagar. */
  function conseguir(e, hoy, o) {
    const f = (x) => estrategia(e, hoy, { ...o, dias: 46, suma: (o.suma || 0) + x }).faltas, base = f(0);
    if (!base.length) return { monto: 0, fecha: null };
    let a = 0, b = 100; while (f(b).length && b < 1e10) b *= 2;
    for (let i = 0; i < 45 && b - a > 0.01; i++) { const m = (a + b) / 2; if (f(m).length) a = m; else b = m; }
    return { monto: Math.ceil((b - 0.02) / 10) * 10, fecha: base[0].fecha, faltas: base };
  }

  /* Las tres estrategias y cuál recomiendo, con el motivo. */
  function asesorar(e, hoy, o) {
    const planes = ['caja', 'interes', 'cuotas'].map((modo) => estrategia(e, hoy, { ...o, modo }));
    const [caja, inte, cuo] = planes, falta = conseguir(e, hoy, { ...o, modo: 'caja' });
    const r = resumen(e), debe = r.deuda;
    let mejor = 'interes', motivo = 'ahorro';
    if (falta.monto) { mejor = 'caja'; motivo = 'hueco'; }
    else if (e.variable) { mejor = 'caja'; motivo = 'variable'; }
    else if (inte.interes === null) { mejor = 'caja'; motivo = 'nocierra'; }
    else if (cuo.interes !== null && cuo.interes - inte.interes < debe * 0.01 && e.deudas.filter((d) => d.saldo > NADA).length > 1) { mejor = 'cuotas'; motivo = 'alivio'; }
    return { planes, falta, mejor, motivo, caja };
  }

  const noBaja = (d) => (!d.forma || d.forma === 'cuotas') && d.saldo > NADA && d.cuota <= d.saldo * mensual(d.tasa) + NADA;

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

  const M = { estrategia, conseguir, asesorar, libro, pendientes, vence, masMes, dias, tasaDe, abono, TASA_CARA, RINDE, viaje, simulacro, palancas, leerNumero, resumen, ruta, pagar, noBaja, cuotaDe, crecer, salud, compra, mesesHasta, desdeCuentas, mensual };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else raiz.Motor = M;
})(typeof self !== 'undefined' ? self : this);
