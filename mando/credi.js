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
    /* Deshacer: si nada más cambió, vuelve todo como estaba; si no, se quita solo ese pago. */
    deshaz: (ids, antes) => { callado = true; try { const A = antes && JSON.parse(antes), hay = vivos(E); if (A && [...hay].filter((i) => !ids.includes(i)).length === vivos(A).size) { E = limpiar(A); previo = null; guardar(); pinta(); }
      else { if (E.pagos.some((p) => ids.includes(p.id))) quitaPagos((p) => ids.includes(p.id), 'Pago quitado.'); if (E.recibos.some((p) => ids.includes(p.id))) quitaRecibos((p) => ids.includes(p.id), 'Cobro quitado.'); if (E.movs.some((p) => ids.includes(p.id))) cambiar({ ...E, movs: E.movs.filter((p) => !ids.includes(p.id)) }, ''); } } finally { callado = false; } $('toast').hidden = true; },
    /* Lo que tienes sale de tus cuentas en Dinero. */
    fondo: (v) => { v = Math.max(0, Math.round(v * 100) / 100); if (E.ejemplo || E.moneda !== 'S/' || Math.abs(E.fondo - v) < .005 && E.fondoAl === hoyT()) return; E.fondo = v; E.fondoAl = hoyT(); guardar(); if (!document.activeElement.matches('input,select,textarea')) pinta(); },
    frase: (t) => { document.querySelector('[data-v=debo] [data-a=frase]').click(); const i = document.querySelector('dialog[open] textarea,dialog[open] input'); if (i) { i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); } },
    empieza: () => { if (E.ejemplo) { callado = true; E = limpiar(VACIO()); previo = null; guardar(); pinta(); callado = false; } },
    edita: (k, id) => ({ deuda: abreDeuda, cuenta: abreCuenta, cobro: abreCobro })[k](id),
    todas: () => { const cuo = (d) => { if (d.forma !== 'cuotas' || !(d.cuota > 0)) return {}; const n = d.n || Math.round(Math.max(d.base || 0, d.saldo) / d.cuota); return { n, ya: Math.max(0, Math.min(n, n - Math.ceil(d.saldo / d.cuota - .01))) }; }; if (E.ejemplo) return { debo: [], cobros: [] }; const P = proximas(400), pr = (id, k) => { const x = P.find((y) => y.id === id && (y.k || '') === k); return x ? { f: x.f, m: x.m, mes: x.mes } : null; };
      return { debo: [...E.deudas.filter((d) => d.saldo > 0).map((d) => ({ id: d.id, k: '', t: nomD(d), saldo: d.saldo, base: Math.max(d.base || 0, d.saldo), c: tinte(d.id), prox: pr(d.id, ''), ...cuo(d) })), ...E.cuentas.filter((x) => x.monto > 0).map((x) => ({ id: x.id, k: 'cuenta', t: x.nombre || 'Cuenta', saldo: x.monto, base: 0, c: tinte(x.id), prox: x.fecha ? { f: x.fecha, m: x.monto } : null }))].sort((a, b) => ((a.prox || {}).f || '9') < ((b.prox || {}).f || '9') ? -1 : 1), cobros: E.cobros.filter((x) => x.saldo > 0).map((x) => ({ id: x.id, t: x.nombre || 'Sin nombre', saldo: x.saldo })) }; },
    cobrale: (id) => abreMensaje('Mensaje para cobrar', 'Cámbialo a tu manera. En WhatsApp eliges a quién se lo mandas.', mensajeCobro(E.cobros.find((x) => x.id === id))),
    nueva: { deuda: () => abreDeuda(), cuenta: () => abreCuenta(), cobro: () => document.querySelector('[data-a=cobro]').click(), pago: () => abrePago() },
    agenda: () => (E.ejemplo ? [] : avisosLista().slice(0, 60).map((x) => ['credi', Math.round(new Date(x.f + 'T09:00:00').getTime() / 1000), x.f, x.t, x.c])),
    copia: () => JSON.parse(JSON.stringify(E)),
    /* Dividir una cuenta: cada quien queda anotado como que te debe su parte. */
    reparte: (L, nota) => { const h = hoyT(), N = L.map((x, i) => ({ id: 'div' + Date.now().toString(36) + i, nombre: x.n, saldo: x.m, base: x.m, forma: 'libre', fecha: '', desde: h, alta: h, conf: 'seguro', nota })); cambiar({ ...E, cobros: [...E.cobros, ...N] }); $('toast').hidden = true; return N.map((x) => x.id); },
    noReparte: (ids) => { cambiar({ ...E, cobros: E.cobros.filter((x) => !ids.includes(x.id)) }); $('toast').hidden = true; },
    entra: (c, k) => Nube.entrar(c, k), pone: (t) => { E = limpiar(JSON.parse(t)); guardar(); pinta(); },
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-a=deshacer]')) { const A = JSON.parse(JSON.stringify(E)); setTimeout(() => fueron(A), 0); } }, true);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a=mov],[data-a=avabre],[data-a=cuenta],[data-a=llego]'); if (!b) return;
    if (b.dataset.a === 'llego') return; e.preventDefault(); e.stopImmediatePropagation(); if (b.dataset.a === 'mov') N.dinero(b.dataset.t === 'ingreso' ? 'ingreso' : 'gasto'); else if (b.dataset.a === 'avabre') N.avisos(); else N.cuenta(); }, true);
  const tapa = () => N.tapa(!!document.querySelector('dialog[open]')); new MutationObserver(tapa).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
  addEventListener('hashchange', () => N.donde('credi', actual()));
  if (E.ejemplo) window.APP.empieza();
})();
