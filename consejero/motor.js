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
      /* «orden» es la estrategia elegida en el plan: con ella, primero las deudas
         y después el fondo y las metas. Solo «caja» junta antes un mes de gastos. */
      if (!e.orden || e.orden === 'caja') fondo += echar(colchon - fondo);
      (!e.orden ? caras : e.orden === 'cuotas' ? ds.slice().sort((a, b) => a.saldo / (a.cuota || 1e-9) - b.saldo / (b.cuota || 1e-9)) : porTasa).forEach(abonar);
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
  // Las mismas fechas se piden miles de veces: cada una se convierte una sola vez.
  const dia0 = new Map(), nDia = (t) => { let n = dia0.get(t); if (n === undefined) { if (dia0.size > 30000) dia0.clear(); dia0.set(t, n = Date.parse(t + 'T00:00:00Z') / 864e5); } return n; };
  const dias = (a, b) => Math.round(nDia(b) - nDia(a));
  const masMes = (mes, n) => { const [a, m] = mes.split('-').map(Number), t = a * 12 + m - 1 + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
  /* Día 31 en un mes de 30 vence el 30. Sin día puesto, el último del mes. */
  function vence(mes, dia) {
    const a = +mes.slice(0, 4), m = +mes.slice(5, 7), fin = m === 2 ? (a % 4 ? 28 : a % 100 ? 29 : a % 400 ? 28 : 29) : m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31;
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
        if (p.solo) { // Pagó solo el interés: la deuda queda igual, salvo que haya dado bastante menos.
          if (interes > p.monto * 1.1) saldo += interes - p.monto;
          if (p.fecha > al) al = p.fecha;
          detalle[p.id] = { interes: p.monto, capital: 0, saldo }; return;
        }
        const debe = saldo + interes;
        saldo = Math.max(0, debe - p.monto);
        if (saldo < 0.01) saldo = 0;
        if (p.fecha > al) al = p.fecha;
        detalle[p.id] = { interes: Math.min(interes, p.monto), capital: Math.max(0, Math.min(p.monto, debe) - interes), saldo };
      });
    return { saldo, al, detalle };
  }

  /* --- Cuotas ---
     Una sola lista manda en toda la app: qué cuota toca, cuándo y de cuánto.
     Las mensuales se nombran por su mes; las demás, por su fecha. */
  const porVez = (d) => (d.cada && d.cada !== 'mes' ? d.pago : d.cuota) || 0;
  /* Cada cuántos días toca: «d10» es cada diez días. */
  const paso = (c) => c === 'dia' ? 1 : c === 'semana' ? 7 : /^d[1-9]\d{0,2}$/.test(c || '') ? Math.min(365, +c.slice(1)) : 0;
  const porMes = (c) => ({ mes: 1, quincena: 2, semana: 52 / 12 })[c || 'mes'] || (paso(c) ? 365 / 12 / paso(c) : 0);
  const masDias = (f, n) => new Date(Date.parse(f + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  /* La cuota número k desde el inicio; con k negativo, las de antes. */
  function periodo(d, k) {
    if (paso(d.cada)) { const f = masDias(d.ancla, k * paso(d.cada)); return { mes: f, fecha: f }; }
    if (d.cada === 'quincena') {
      // Dos al mes con quince días entre una y otra: 5 y 20, 15 y 30…
      const m = d.ancla.slice(0, 7), D = +d.ancla.slice(8), fin = d.ancla === vence(m, 31), t = k + (D > 15 ? 1 : 0), q = Math.floor(t / 2);
      const b = fin ? 31 : D > 15 ? D : D + 15, f = vence(masMes(m, q), t - q * 2 ? b : Math.min(15, b - 15));
      return { mes: f, fecha: f };
    }
    let m = d.alta.slice(0, 7); if (vence(m, d.dia) < d.alta) m = masMes(m, 1);
    m = masMes(m, k); return { mes: m, fecha: vence(m, d.dia) };
  }
  /* Lo que falta de cada cuota. Si la cuota cambió después de pagar, vale la menor:
     corregirla de 1200 a 49 no deja debiendo el resto de la vieja. */
  function lector(d, pagos) {
    const s = {}; pagos.forEach((p) => { if (p.deuda === d.id && p.mes) { const x = s[p.mes] = s[p.mes] || { t: 0, c: p.cuota }; x.t += p.monto; } });
    return (k) => { const x = periodo(d, k), y = s[x.mes]; return { ...x, k, falta: (y && y.c ? Math.min(y.c, porVez(d) || y.c) : porVez(d)) - (y ? y.t : 0), parcial: !!y }; };
  }
  /* Cuánto se paga de un saldo: un resto menor que el 5 % de la cuota se cobra
     en la misma, para no inventar una cuota de céntimos. */
  const toma = (monto, saldo) => monto >= saldo || saldo - monto <= Math.max(0.5, monto * 0.05) ? saldo : monto;
  const estado = (n) => n < 0 ? 'atrasado' : n === 0 ? 'hoy' : n <= 7 ? 'pronto' : 'luego';
  /* Todas las cuotas que quedan hasta terminar, atrasadas incluidas. */
  function cronograma(d, pagos, hoy, tope) {
    const lista = []; let s = d.saldo, al = 0;
    if (!(s > NADA) || !(porVez(d) > 0) || (d.forma && d.forma !== 'cuotas')) return { lista, acaba: !(s > NADA) };
    const lee = lector(d, pagos || []), dia1 = Math.pow(1 + d.tasa / 100, 1 / 365), max = tope || (paso(d.cada) && paso(d.cada) < 7 ? 3000 : 700);
    for (let k = 0; k < 8000 && lista.length < max; k++) {
      const x = lee(k); if (x.falta <= 0.5) continue;
      const n = dias(hoy, x.fecha); if (n > al) { s *= Math.pow(dia1, n - al); al = n; }
      const falta = toma(x.falta, s); s -= falta;
      lista.push({ deuda: d.id, mes: x.mes, fecha: x.fecha, k, dias: n, falta, parcial: x.parcial, estado: estado(n) });
      if (s <= 0.005) return { lista, acaba: true };
    }
    return { lista, acaba: false };
  }
  /* Lo que toca ahora: todas las atrasadas y la siguiente. */
  function pendientes(d, pagos, hoy) {
    if (d.saldo > NADA && d.forma === 'fecha' && d.fecha) { const n = dias(hoy, d.fecha); return [{ deuda: d.id, mes: '', fecha: d.fecha, dias: n, falta: d.saldo, parcial: false, estado: estado(n) }]; }
    let n = 8, l; do { l = cronograma(d, pagos, hoy, n).lista; n *= 4; } while (l.length === n / 4 && l[l.length - 1].dias < 0 && n < 4e4);
    const i = l.findIndex((x) => x.dias >= 0); return i < 0 ? l : l.slice(0, i + 1);
  }
  /* A qué cuotas va un pago. Primero lo atrasado; después, solo cuotas
     completas. Lo que sobra se queda en la última y baja la deuda. */
  function reparte(d, pagos, hoy, monto) {
    const l = d.forma === 'fecha' ? pendientes(d, pagos, hoy) : cronograma(d, pagos, hoy).lista, r = []; let queda = monto;
    for (const p of l) {
      if (queda <= 0.005 || (r.length && p.dias >= 0 && queda < p.falta - 0.5)) break;
      const x = Math.min(queda, p.falta); r.push({ mes: p.mes, monto: x, falta: p.falta }); queda -= x;
    }
    if (!r.length) return [{ mes: '', monto, falta: 0 }];
    if (queda > 0) r[r.length - 1].monto += queda;
    return r;
  }
  /* Desde cuándo contar para que haya justo «atr» cuotas atrasadas. */
  function inicio(d, pagos, hoy, atr) {
    const x = { ...d };
    if (!x.cada || x.cada === 'mes') { const este = hoy.slice(0, 7); x.alta = (vence(este, d.dia) >= hoy ? este : masMes(este, 1)) + '-01'; }
    else for (let i = 0; i < 4000 && x.ancla < hoy; i++) x.ancla = periodo(x, 1).fecha;
    const lee = lector(x, pagos); let k = 0;
    for (let n = 0; n < atr && k > -4000;) { k--; if (lee(k).falta > 0.5) n++; }
    const p = periodo(x, k); return x.cada && x.cada !== 'mes' ? { alta: d.alta || hoy, ancla: p.fecha } : { alta: p.mes + '-01', ancla: '' };
  }

  /* La tasa anual con la que n cuotas, en sus fechas, pagan justo el saldo. */
  /* De cuánto sale cada cuota si dices cuántas son. */
  function cuotaPara(d, pagos, hoy, n) {
    if (!(d.saldo > 0 && n >= 1)) return 0;
    let v = d.saldo / n;
    if (d.tasa) { const x = { ...d, cuota: v, pago: v }, lee = lector(x, pagos), g = Math.log(1 + d.tasa / 100) / 365; let s = 0, i = 0; for (let k = 0; i < n && k < 8000; k++) { const y = lee(k); if (y.falta > Math.min(0.5, v / 2)) { s += Math.exp(-g * Math.max(0, dias(hoy, y.fecha))); i++; } } if (s) v = d.saldo / s; }
    return Math.ceil(v * 100 - 1e-6) / 100;
  }
  function tasaDe(d, pagos, hoy, n) {
    const c = porVez(d); if (!(d.saldo > 0 && c > 0 && n >= 1) || c * n <= d.saldo * 1.0001) return 0;
    const lee = lector(d, pagos), f = []; for (let k = 0; f.length < n && k < 8000; k++) { const x = lee(k); if (x.falta > 0.5) f.push([Math.max(0, dias(hoy, x.fecha)), x.falta]); }
    let a = 0, b = 0.3;
    for (let i = 0; i < 60; i++) { const g = (a + b) / 2; if (f.reduce((t, [q, x]) => t + x * Math.exp(-g * q), 0) > d.saldo) a = g; else b = g; }
    return Math.round((Math.exp(a * 365) - 1) * 1e6) / 1e4;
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
    const F = [], fecha = (i) => F[i] || (F[i] = new Date(T0 + i * 864e5).toISOString().slice(0, 10));
    const este = hoy.slice(0, 7), nMeses = Math.ceil(N / 28) + 2;
    const entra = new Float64Array(N + 100), quien = {}, obl = {};
    const llega = (i, monto, nombre) => { if (i > 0 && i < N + 100 && monto > 0) { entra[i] += monto; (quien[i] = quien[i] || []).push([nombre, monto]); } };
    const toca = (i, x) => { if (i < N + 100) (obl[Math.max(0, i)] = obl[Math.max(0, i)] || []).push(x); };
    // Los ingresos cuentan desde mañana: lo de hoy ya está en tu bolsillo.
    e.ingresos.forEach((x) => { for (let k = 0; k < nMeses; k++) llega(dias(hoy, vence(masMes(este, k), x.dia)), x.monto, x.nombre || 'Ingreso'); });
    (e.posibles || []).filter((x) => x.tipo === 'seguro' || (x.tipo === 'probable' && o.probable))
      .forEach((x) => llega(x.fecha ? dias(hoy, x.fecha) : 30, x.monto, x.nombre || 'Dinero extra'));
    // Lo que te deben: solo lo que aún no vence. Lo atrasado no se da por hecho.
    (e.cobros || []).filter((c) => c.saldo > NADA && (c.conf === 'seguro' || o.probable)).forEach((c) =>
      (c.forma === 'fecha' ? pendientes(c, [], hoy) : cronograma(c, e.recibos || [], hoy).lista).forEach((x) => llega(x.dias, x.falta, 'Cobro a ' + (c.nombre || 'alguien'))));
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
      const lee = lector(d, e.pagos || []), x = { id: d.id, tipo: 'deuda', nombre: d.nombre || 'Deuda', prio: PRIO[d.clase] || 2, d };
      for (let k = 0; k < 12000; k++) { const p = lee(k), i = dias(hoy, p.fecha); if (i >= N + 100) break; if (p.falta > 0.5) toca(i, { ...x, monto: p.falta, fecha: p.fecha }); }
    });
    const vivir = suma(e.gastos, 'monto') / 30.4;
    const mesFijo = suma(e.gastos, 'monto') + suma(ds, 'cuota') + suma((e.cuentas || []).filter((c) => c.repite === 'mes'), 'monto');
    const piso = o.modo === 'caja' ? Math.max(mesFijo, o.piso || 0) : o.piso || 0;
    // Lo que costará dentro de n días: un saldo con interés sigue creciendo.
    const vale = (x, n) => x.d ? toma(x.monto, x.d.saldo * Math.pow(x.d.dia1, n || 0)) : x.monto;
    // Varias cuotas seguidas de una deuda no pueden sumar más de lo que se debe.
    const tanda = () => { const r = new Map(); return (x, n) => { if (!x.d) return x.monto; const f = Math.pow(x.d.dia1, n || 0), s = (r.has(x.d) ? r.get(x.d) : x.d.saldo) * f, v = toma(x.monto, s); r.set(x.d, (s - v) / f); return v; }; };
    const elige = () => ds.filter((d) => d.saldo > NADA).sort((a, b) => o.modo === 'cuotas' ? b.cuota / b.saldo - a.cuota / a.saldo || a.saldo - b.saldo : b.tasa - a.tasa || a.saldo - b.saldo)[0];

    let caja = e.fondo + (o.suma || 0), cola = [], interes = 0, fin = null, termina = {}, minimo = caja, sinVivir = false;
    const acciones = [], faltas = [], serie = [], baja = [], anota = (d, a) => { if (d <= 60) acciones.push({ dia: d, fecha: fecha(d), ...a }); };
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
        const antes = (prio) => { const cuesta = tanda(); let t = prio > 1 ? vivir * (sig - d - 1) : 0; cola.forEach((x) => { if (x.prio < prio && x.visto && !x.listo && dias(x.fecha, fecha(d)) < 31) t += cuesta(x); }); for (let k = d + 1; k < sig; k++) (obl[k] || []).forEach((x) => { if (x.prio < prio) t += cuesta(x, k - d); }); return t; };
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
        const holgura = () => { let c = caja, bajo = caja; const cuesta = tanda(); for (let k = d + 1; k <= d + 92; k++) { c += entra[k] - vivir; (obl[k] || []).forEach((x) => { c -= cuesta(x, k - d); }); if (c < bajo) bajo = c; } return bajo - piso; };
        let sobra = o.sinExtra ? 0 : Math.floor(holgura()), t;
        while (sobra >= 10 && (t = elige())) {
          const s0 = t.saldo, c0 = caja; let m = Math.min(sobra, s0), h = 0;
          // Al adelantar cambia la última cuota: compruebo que lo apartado siga alcanzando.
          for (let v = 0; v < 6; v++) { t.saldo = s0 - m < NADA ? 0 : s0 - m; caja = c0 - m; h = holgura(); if (h >= -0.01 || m < 10) break; m = Math.floor(m + h); }
          if (h < -0.01 || m < 10 && m < s0) { t.saldo = s0; caja = c0; break; }
          sobra = Math.min(sobra - Math.ceil(m), Math.floor(h));
          anota(d, { tipo: 'extra', id: t.id, clase: 'deuda', nombre: t.nombre || 'Deuda', monto: m, liquida: !t.saldo });
        }
      }
      if (d % 30 === 0) baja.push(suma(ds, 'saldo'));
      if (d <= 60) { serie.push(caja); if (caja < minimo) minimo = caja; }
      ds.forEach((x) => { if (!x.saldo && termina[x.id] === undefined) termina[x.id] = fecha(d); });
      if (fin === null && !cola.length && ds.every((x) => !x.saldo)) fin = d;
      if (d >= 60 && (fin !== null || cola.length > 40)) break;
    }
    return { modo: o.modo, fin, fechaFin: fin === null ? null : fecha(fin), termina, interes: fin === null ? null : interes, acciones, faltas, serie, baja, minimo, piso,
      margen: suma(e.ingresos, 'monto') - mesFijo };
  }

  /* Cuánto hay que conseguir hoy para que en 45 días no quede nada sin pagar. */
  function conseguir(e, hoy, o) {
    const f = (x) => estrategia(e, hoy, { ...o, dias: 46, suma: (o.suma || 0) + x }).faltas, base = f(0);
    if (!base.length) return { monto: 0, fecha: null };
    let a = 0, b = 100; while (f(b).length && b < 1e10) b *= 2;
    const decena = (x) => Math.ceil((x - 0.02) / 10); // se redondea a decenas: al coincidir, seguir no cambia nada
    for (let i = 0; i < 45 && b - a > 0.01 && decena(a) !== decena(b); i++) { const m = (a + b) / 2; if (f(m).length) a = m; else b = m; }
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

  /* Cómo asumir las deudas: cuánto puede dar el sueldo al mes y cuánto le toca a cada una.
     Lo que corta un servicio, cobra caro o es de un banco va completo primero; a las demás se
     les reparte lo que queda. Lo que sobra ataca una sola deuda, y al terminarla, la siguiente. */
  const baja = (n) => { const p = n >= 500 ? 10 : n >= 50 ? 5 : 1; return n < 1 ? 0 : Math.floor((n + 1e-6) / p) * p; };
  function asumir(e, hoy, op) {
    op = op || {};
    const firme = op.firme || (() => false), ingreso = suma(e.ingresos, 'monto') + (op.extra || 0), fijo = suma(e.cuentas.filter((c) => c.repite === 'mes'), 'monto'), anotado = suma(e.gastos, 'monto');
    const estimado = !(anotado > 0), vivir = (estimado ? Math.max(0, suma(e.ingresos, 'monto') / 2 - fijo) : anotado - (op.recorta || 0)) + fijo, margen = op.para == null ? ingreso - vivir : op.para;
    const D = e.deudas.filter((d) => d.saldo > NADA).map((d) => ({ d, id: d.id, saldo: d.saldo, i: mensual(d.tasa), firme: d.clase === 'corta' || d.tasa >= 40 || !!firme(d), plazo: d.forma === 'fecha' && d.fecha ? Math.max(1, Math.ceil(dias(hoy, d.fecha) / 30.4)) : 1, fin: null, empieza: null }));
    const pide = (x, m) => x.d.forma === 'cuotas' && x.d.cuota ? Math.min(x.d.cuota, x.saldo) : x.d.forma === 'fecha' ? x.saldo / Math.max(1, x.plazo - m + 1) : 0;
    const piden = D.reduce((t, x) => t + pide(x, 1), 0), aparta = op.para == null ? Math.max(0, Math.min(ingreso * .05, margen * .1)) : 0, cabe = margen > 0 && piden <= margen + NADA, para = Math.max(0, cabe ? Math.max(piden, margen - aparta) : margen - aparta);
    const reparte1 = (m) => {
      const V = D.filter((x) => x.saldo > NADA), da = new Map(V.map((x) => [x, 0])); let queda = para;
      for (const g of [V.filter((x) => x.firme), V.filter((x) => !x.firme)]) { const t = g.reduce((a, x) => a + pide(x, m), 0), k = t > 0 ? Math.min(1, queda / t) : 0; g.forEach((x) => da.set(x, pide(x, m) * k)); queda = Math.max(0, queda - t * k); }
      let meta = null;
      V.slice().sort((a, b) => (b.d.tasa >= TASA_CARA ? b.d.tasa : 0) - (a.d.tasa >= TASA_CARA ? a.d.tasa : 0) || (b.d.forma === 'libre') - (a.d.forma === 'libre') || a.saldo - b.saldo).forEach((x) => { const y = Math.min(queda, x.saldo - da.get(x)); if (y > 1) { da.set(x, da.get(x) + y); queda -= y; meta = meta || x; } });
      return { da, meta, queda };
    };
    const uno = reparte1(1), partes = D.map((x) => {
      const p = pide(x, 1), cu = x.d.forma === 'cuotas' && x.d.cuota > 0; let da = uno.da.get(x) || 0, vez = 0; const corto = p > 0 && da < p - 1;
      if (cu && corto) { vez = baja(da / porMes(x.d.cada)); da = vez * porMes(x.d.cada); }
      return { id: x.id, pide: p, da, vez, corto, extra: !corto && da > p + 1, meta: uno.meta === x, firme: x.firme, x };
    });
    let fin = null, interes = 0;
    for (let m = 1; m <= 360 && D.length; m++) {
      const { da } = reparte1(m);
      D.forEach((x) => { if (!(x.saldo > NADA)) return; const y = da.get(x); if (y > 1 && x.empieza === null) x.empieza = m; x.saldo -= y; if (x.saldo <= NADA) { x.saldo = 0; x.fin = m; } else { interes += x.saldo * x.i; x.saldo *= 1 + x.i; } });
      if (D.every((x) => !x.saldo)) { fin = m; break; }
    }
    partes.forEach((p) => { p.fin = p.x.fin; p.empieza = p.x.empieza; delete p.x; });
    const dado = partes.reduce((t, p) => t + p.da, 0);
    return { ingreso, vivir, estimado, margen, piden, cabe, para, aparta: Math.max(0, Math.min(aparta, margen - dado)), queda: Math.max(0, margen - dado - Math.min(aparta, Math.max(0, margen - dado))), partes, fin, interes };
  }

  /* Entiende una frase escrita o dictada: «le debo a Juan 68 cuotas de 40, ya pagué 18, cada 10 días».
     Solo llena el formulario: quien guarda es la persona, después de verlo. «hay» son los nombres ya anotados. */
  const NUMS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, treinta: 30 };
  function entiende(texto, hay) {
    const llano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let t = ' ' + llano(texto).replace(/\s+/g, ' ').replace(/(\d)[ ](?=000\b)/g, '$1') + ' '; const r = { tipo: '', nombre: '', cuota: 0, n: 0, ya: 0, monto: 0, cada: '', dias: 0, moneda: '' };
    t = t.replace(/\b(un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|quince|veinte|treinta)(?= (cuotas?|dias?|soles|mil|semanas|pagos|letras)\b)/g, (x) => NUMS[x]).replace(/\b(\d+(?:\.\d+)?) mil\b/g, (x, a) => a * 1000);
    if (/\b(dolar|dolares|usd)\b|\$/.test(t)) r.moneda = 'US$'; else if (/\beuros?\b|€/.test(t)) r.moneda = '€'; else if (/\bsoles?\b|s\//.test(t)) r.moneda = 'S/';
    t = t.replace(/us\$|s\/\.?|\$|€/g, ' ').replace(/ +/g, ' ');
    const saca = (re, f) => { const m = t.match(re); if (m) { f(m); t = t.replace(m[0], ' ; '); } return !!m; }, N = '(\\d[\\d.,]*\\d|\\d)', num = (x) => leerNumero(x), C = '(?:cuotas?|letras?|pagos)';
    const cada = [[/\bcada (\d+) dias?\b/, (m) => { r.dias = Math.min(365, +m[1]); r.cada = r.dias === 1 ? 'dia' : r.dias === 7 ? 'semana' : 'x'; }], [/\bcada (\d+) semanas\b/, (m) => { r.dias = Math.min(365, m[1] * 7); r.cada = r.dias === 7 ? 'semana' : 'x'; }],
      [/\b(cada quincena|quincenal(es|mente)?|por quincena)\b/, () => { r.cada = 'quincena'; }], [/\b(cada semana|semanal(es|mente)?|por semana|a la semana)\b/, () => { r.cada = 'semana'; }], [/\b(cada dia|diari[oa]s?|diariamente|por dia|al dia|todos los dias)\b/, () => { r.cada = 'dia'; }], [/\b(cada mes|mensual(es|mente)?|al mes|por mes)\b/, () => { r.cada = 'mes'; }]];
    for (const [re, f] of cada) if (saca(re, f)) break;
    const pagado = '(?:(?:ya )?(?:le |me |les |se )?(?:he |ha |han )?(?:pague|pagado|pago|pagaron|di|abone))';
    // Qué quiere anotar, antes de ir quitando pedazos.
    const debe = /\bme (debe|deben|quedo debiendo|tiene que pagar)\b|\b(le|les) preste\b|^ ?preste\b/.test(t), debo = /\b(debo|adeudo|me presto|me prestaron|saque un prestamo)\b/.test(t), entra = /\b(me entro|me entraron|cobre|gane|recibi|me depositaron|me pagaron|me pago|vendi)\b/.test(t), sale = /\b(gaste|compre)\b/.test(t), pague = /\b(pague|abone|pago)\b/.test(t), cu = new RegExp('\\b' + C + '\\b').test(t);
    r.tipo = debe ? 'cobro' : debo ? 'deuda' : sale ? 'gasto' : cu && /\d/.test(t) && !(pague && !/\d+ de (las )?\d+/.test(t)) ? 'deuda' : entra ? 'ingreso' : pague ? 'pago' : '';
    if (r.tipo === 'deuda' || r.tipo === 'cobro') {
      // «18 de 68» son las pagadas; «68 cuotas de 40», cuántas y de cuánto.
      const van = (m) => { r.ya = +m[1]; r.n = +m[2]; }, par = t.match(/\b(\d+) de (?:las |los |un total de )?(\d+)\b(?! ?(?:soles|dolares|euros)|[.,]\d)/), parC = t.match(new RegExp(`\\b${pagado} (\\d+) ${C} de (?:las |los |un total de )?(\\d+)\\b(?! ?(?:soles|dolares|euros)|[.,]\\d)`));
      for (const m of [parC, par]) if (m && +m[1] < +m[2]) { van(m); t = t.replace(m[0], ' ; '); break; }
      saca(new RegExp(`\\b(\\d+) ${C} (?:ya )?(?:estan |fueron )?pagad[ao]s\\b`), (m) => { r.ya = r.ya || +m[1]; });
      saca(new RegExp(`\\b(\\d+) ${C} de ${N}(?! dias)`), (m) => { r.n = r.n || +m[1]; r.cuota = num(m[2]); });
      if (!r.cuota) saca(new RegExp(`\\b${C} (?:es |son |sale |salen )?(?:de |a |en )?${N}(?! ${C})`), (m) => { r.cuota = num(m[1]); });
      if (!r.ya) saca(new RegExp(`\\b${pagado} (?:las primeras )?(\\d+)(?! soles| dolares| euros|[.,]?\\d)`), (m) => { r.ya = +m[1]; });
      if (!r.ya) saca(/\b(?:van|llevo|lleva) (\d+)\b/, (m) => { r.ya = +m[1]; });
      if (!r.n) saca(new RegExp(`\\b(\\d+) ${C}\\b`), (m) => { r.n = +m[1]; });
      if (r.ya && r.n && r.ya >= r.n) r.ya = 0;
    }
    saca(new RegExp('\\b' + N + '(?: soles?| dolares| euros)?\\b(?! ?%)'), (m) => { r.monto = num(m[1]); });
    if (r.cuota && r.cuota === r.monto) r.monto = 0;
    // El nombre: primero alguien ya anotado; si no, lo que sigue a «a», «debe», «en»…
    const plano = ' ' + llano(texto).replace(/[^a-z0-9ñ ]+/g, ' ') + ' ', sab = (hay || []).filter((x) => x && plano.includes(' ' + llano(x) + ' ')).sort((a, b) => b.length - a.length)[0];
    if (sab) r.nombre = sab; else {
      const G = '(?:mi |la |el |un |una |al |su )*(?:(amig[oa]|herman[oa]|prim[oa]|ti[oa]|vecin[oa]|cunad[oa]|soci[oa]|jef[ea]|compadre|comadre|suegr[oa]) )?', W = "([a-zñ]{2,}(?: [a-zñ]{2,}){0,2})", limpio = plano, B = r.tipo === 'gasto' ? [' (?:en|para|de) ', ' (?:compre) '] : r.tipo === 'ingreso' ? [' (?:de|por) '] : [' (?:debo a|debo al|preste a|preste al|pague a|pague al|abone a) ', ' me deben? ', ' (?:presto|prestaron) ', ' (?:a|al|con) ', ' (?:de|por|en) '];
      const FIN = /^(cuotas?|soles?|dolares|euros|de|del|que|y|e|desde|cada|en|pague|ya|le|me|por|para|son|es|un|una|hoy|ayer|dias?|debo|debe|deben|letras?|pagos?|total|mes|semana|quincena|con|al|a|la|el|las|los|mil|solo|falta|faltan|plata|dinero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|quince|veinte|treinta|mensual|mensuales|semanal|semanales|quincenal|quincenales|diario|diarias|menos|mas)$/;
      const corta = (s) => { const o = []; for (const w of s.trim().split(' ')) { if (FIN.test(w)) break; o.push(w); } return o.join(' '); };
      for (const b of B) { const m = limpio.match(new RegExp(b + G + W)); const s = m && (corta(m[2]) || m[1] || ''); if (s) { r.nombre = s; r.pariente = !!m[1]; break; } }
      if (!r.nombre && r.tipo === 'cobro') { const m = limpio.match(/^ (?:mi |el |la )*(?:amig[oa] |prim[oa] |herman[oa] )?([a-zñ]{2,}(?: [a-zñ]{2,})?) me debe/); if (m) r.nombre = m[1]; }
      // Como lo escribió, con sus tildes, y con mayúscula al comienzo.
      const pos = r.nombre ? llano(texto).indexOf(r.nombre) : -1; if (pos >= 0 && llano(texto).length === texto.length) r.nombre = texto.substr(pos, r.nombre.length);
      if (r.nombre === r.nombre.toUpperCase()) r.nombre = r.nombre.toLowerCase();
      r.nombre = r.tipo === 'gasto' || r.tipo === 'ingreso' ? r.nombre.charAt(0).toUpperCase() + r.nombre.slice(1) : r.nombre.replace(/(^| )(\S)/g, (x, a, b) => a + b.toUpperCase());
    }
    r.banco = /\b(banco|bcp|bbva|interbank|scotiabank|financiera|tarjeta|caja|cmr|ripley|falabella)\b/.test(plano);
    return r;
  }
  const M = { entiende, asumir, porMes, paso, estrategia, conseguir, asesorar, libro, porVez, periodo, cronograma, cuotaPara, reparte, inicio, pendientes, vence, masMes, dias, tasaDe, abono, TASA_CARA, RINDE, viaje, simulacro, palancas, leerNumero, resumen, ruta, pagar, noBaja, cuotaDe, crecer, salud, compra, mesesHasta, desdeCuentas, mensual };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else raiz.Motor = M;
})(typeof self !== 'undefined' ? self : this);
