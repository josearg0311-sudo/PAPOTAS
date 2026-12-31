"""Arma NIDO con copias de CAJA, FOCO y CrediCero. No cambia las originales.
   Uso: python3 arma.py /ruta/caja /ruta/foco /ruta/consejero"""
import re,sys,shutil,colorsys
from pathlib import Path
A=Path(__file__).parent;C,F_,K=map(Path,sys.argv[1:4])
class F:
    def __init__(s,p):s.s=p.read_text('utf8')
    def r(s,a,b,n=1):
        assert s.s.count(a)==n,(s.s.count(a),a[:90]);s.s=s.s.replace(a,b)
def copia(o,d):
    shutil.rmtree(d,ignore_errors=True)
    shutil.copytree(o,d,ignore=lambda _,L:[x for x in L if x in('.git','.github','.nojekyll','sw.js','manifest.webmanifest','README.md','LEEME-INSTALAR.txt','_headers','_redirects') or re.search(r'-n\d+\.(png|svg)$',x) and not x.startswith('icon-192-n6') or x.startswith(('screenshot','icon-512','icon-maskable','apple-touch','icon-apple','icon.svg'))])
def noche(css):
    """Los verdes y turquesas pasan al azul noche; el dorado, los rojos y los azules se quedan."""
    def t(r,g,b):
        h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255);h*=360
        if s>.25 and 28<=h<62:r,g,b=colorsys.hls_to_rgb(241/360,min(.93,l*1.16) if l>.45 else l*.9,s if l>.45 else .35);return round(r*255),round(g*255),round(b*255)   # el dorado pasa al acento
        if s<.05 or not 62<=h<=205:return None
        r,g,b=colorsys.hls_to_rgb(218/360,l*.8 if l<.35 else l,.42 if l<.35 else .24);return round(r*255),round(g*255),round(b*255)
    def hx(m):
        x=m[1];y=x if len(x)>4 else ''.join(c*2 for c in x);v=t(*(int(y[i:i+2],16) for i in(0,2,4)));return m[0] if v is None else '#%02x%02x%02x'%v+y[6:]
    css=re.sub(r'(?<!&)#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])',hx,css)
    def rg(m):
        v=t(int(m[2]),int(m[4]),int(m[6]));return m[0] if v is None else f'{m[1]}({v[0]}{m[3]}{v[1]}{m[5]}{v[2]}'
    return re.sub(r'(rgba?)\((\d+)([ ,]+)(\d+)([ ,]+)(\d+)',rg,css)
def cabeza(f,parte):
    f.s=re.sub(r'<html\b',f'<html data-parte="{parte}"',f.s,count=1)
    f.s=re.sub(r'<link rel="manifest"[^>]*>','',f.s)
    f.s=re.sub(r'<head[^>]*>',lambda m:m[0]+'<script src="../aparte.js"></script>',f.s,count=1)
    i=f.s.rindex('</head>') if '</head>' in f.s else f.s.index('</style>',f.s.index('<body') if '<body' in f.s else 0)
    f.s=f.s[:i]+f'<link rel="stylesheet" href="../temas.css"><link rel="stylesheet" href="../{parte}.css">'+f.s[i:] if '</head>' in f.s else f.s.replace('<div class="app"',f'<link rel="stylesheet" href="../{parte}.css"><div class="app"',1)
def sin_sw(f):f.s=re.sub(r'if \("serviceWorker" in navigator && \(location\.protocol','if (false && (location.protocol',f.s)
TAPA='''  { const s = $("sheet"), ve = () => NIDO.tapa(!s.hidden); new MutationObserver(ve).observe(s, { attributes: true, attributeFilter: ["hidden"] }); }
'''
# ---------- Dinero
copia(C,A/'caja');f=F(C/'index.html');f.s=re.sub(r'<style>.*?</style>',lambda m:noche(m[0]),f.s,flags=re.S);cabeza(f,'caja');sin_sw(f)
f.r('url(letra/geist.woff2)','url(../letra/space-grotesk.woff2)');(A/'caja/letra/geist.woff2').unlink()
f.r('  const AVP = ','''  const NIDO = window.parent.NIDO;
'''+TAPA+'''  window.APP = {
    lista: () => !!store, vista: setVista, accion: runAction, ojo: () => $("eye").click(), oculto: () => document.body.classList.contains("privacy") || !!document.querySelector(".privacy"),
    estado: () => { const b = balances(); return { cuentas: cuentas.map((c) => ({ id: c.id, nombre: c.nombre, moneda: accCur(c.id), saldo: b[c.id] || 0, color: accColor(c.id) })), total: totalEn(), plan: cuentas.length ? planHoy() : null,
      fijos: fijoFechas(1).filter((x) => x.f.tipo === "out").map(({ f, d }) => ({ id: f.id, f: d, t: f.nombre, m: f.monto, mon: f.cur || accCur(f.cuenta) })), ult: movs.reduce((a, m) => (!a || m.ts > a.ts ? m : a), null) }; },
    futuro: (n) => ({ ritmo: ritmoDia(), fijos: cuentas.length ? fijoFechas(n).map(({ f, d }) => ({ id: f.id, f: d, t: f.nombre, m: f.monto, pen: toPEN(f.monto, f.cur || accCur(f.cuenta)), mon: f.cur || accCur(f.cuenta), tipo: f.tipo })) : [] }),
    dia: (d) => { const l = movs.filter((m) => puDia(0, new Date(m.ts)) === d && acc(m.cuenta)).sort((a, b) => a.ts - b.ts), s = (t) => l.filter((m) => m.tipo === t).reduce((a, m) => a + toPEN(m.monto, accCur(m.cuenta)), 0); return { l: l.map((m) => ({ id: m.id, t: m.desc, tipo: m.tipo, m: m.monto, mon: accCur(m.cuenta), c: (acc(m.cuenta) || {}).nombre || "", min: new Date(m.ts).getHours() * 60 + new Date(m.ts).getMinutes() })), g: s("out"), i: s("in") }; },
    meses(n) { const h = new Date(), R = [...Array(n)].map((_, i) => { const d = new Date(h.getFullYear(), h.getMonth() - n + 1 + i, 1); return { m: puDia(0, d).slice(0, 7), g: 0, i: 0 }; }); movs.forEach((m) => { if (m.tipo === "tr" || !acc(m.cuenta)) return; const z = R.find((y) => y.m === puDia(0, new Date(m.ts)).slice(0, 7)); if (z) z[m.tipo === "out" ? "g" : "i"] += toPEN(m.monto, accCur(m.cuenta)); }); return R; },
    grandes: (h) => movs.filter((m) => m.tipo === "out" && acc(m.cuenta) && puDia(0, new Date(m.ts)).slice(0, 7) === h).sort((a, b) => toPEN(b.monto, accCur(b.cuenta)) - toPEN(a.monto, accCur(a.cuenta))).slice(0, 5).map((m) => ({ id: m.id, t: m.desc, cat: m.cat, tipo: m.tipo, m: m.monto, mon: accCur(m.cuenta), f: puDia(0, new Date(m.ts)) })),
    semana(h) { const S = Array(7).fill(0); movs.forEach((m) => { const d = new Date(m.ts); if (m.tipo === "out" && acc(m.cuenta) && puDia(0, d).slice(0, 7) === h) S[(d.getDay() + 6) % 7] += toPEN(m.monto, accCur(m.cuenta)); }); return S; },
    porCat: (h = puDia().slice(0, 7)) => { const o = {}; movs.forEach((m) => { if (m.tipo === "out" && acc(m.cuenta) && puDia(0, new Date(m.ts)).slice(0, 7) === h) o[m.cat || "Otros"] = (o[m.cat || "Otros"] || 0) + toPEN(m.monto, accCur(m.cuenta)); }); return Object.entries(o).map(([c, v]) => ({ c, v })).sort((a, b) => b.v - a.v); },
    resumen: () => ({ mes: gastoMes(), fotos: movs.filter((m) => m.foto).length, n: movs.length }), aPEN: (v, c) => toPEN(v, c), edita: (id) => editMovSheet(id), cats: () => [...new Set([...CATS.map((c) => c.n), "Otros"])].filter((c) => c !== "Ingreso"),
    lista_: (n) => movs.slice().sort((a, b) => b.ts - a.ts).slice(0, n).map((m) => ({ id: m.id, t: m.desc, cat: m.tipo === "tr" ? "" : m.cat, tipo: m.tipo, m: m.monto, mon: accCur(m.tipo === "tr" ? m.desde : m.cuenta), c: m.tipo === "tr" ? `${accName(m.desde)} a ${accName(m.hacia)}` : accName(m.cuenta), f: puDia(0, new Date(m.ts)) })),
    uno: (id) => { const m = movs.find((x) => x.id === id), d = m && new Date(m.ts); return m ? { t: m.desc, cat: m.tipo === "tr" ? "" : m.cat, tipo: m.tipo, m: m.monto, mon: accCur(m.tipo === "tr" ? m.desde : m.cuenta), c: m.tipo === "tr" ? `${accName(m.desde)} a ${accName(m.hacia)}` : accName(m.cuenta), f: puDia(0, d), min: d.getHours() * 60 + d.getMinutes(), op: m.op || "", foto: !!m.foto } : null; },
    pasa: (m, desde, hacia) => store.add({ ts: Date.now(), tipo: "tr", monto: m, montoDest: null, orig: null, desc: "", cat: "Transferencia", texto: "", desde, hacia }),
    async creaCuenta(nombre, inicial, moneda) { if (cuentas.some((c) => window.parent.NIDO.norma(c.nombre) === window.parent.NIDO.norma(nombre))) return false; await store.save({ cuentas: [...cuentas, { id: newId(), nombre, inicial, moneda }] }); render(); return true; },
    busca: (q) => movs.filter((m) => !q || q.every((w) => window.parent.NIDO.norma([m.desc, m.cat, m.monto, (acc(m.cuenta) || {}).nombre].join(" ")).includes(w))).sort((a, b) => b.ts - a.ts).slice(0, 12).map((m) => ({ id: m.id, t: m.desc, m: m.monto, mon: accCur(m.cuenta), tipo: m.tipo, f: puDia(0, new Date(m.ts)), c: (acc(m.cuenta) || {}).nombre || "" })),
    metas: () => metas.map((g) => ({ ...g })), async ponMeta(g) { await store.save({ metas: g.id && metas.some((x) => x.id === g.id) ? metas.map((x) => (x.id === g.id ? { ...x, ...g } : x)) : [...metas, { id: newId(), ...g }] }); render(); }, async quitaMeta(id) { await store.save({ metas: metas.filter((x) => x.id !== id) }); render(); },
    presupuesto: () => presupuesto, limites: () => ({ ...limites }), async ponTopes(p, l) { await store.save({ presupuesto: p, limites: l }); render(); },
    frecuentes() { const d = Date.now() - 6048e6, o = {}; movs.forEach((m) => { if (m.tipo !== "out" || m.ts < d || !acc(m.cuenta) || !m.desc || esFijo(m)) return; const k = window.parent.NIDO.norma(m.desc), x = o[k] || (o[k] = { n: 0, ts: 0 }); x.n++; if (m.ts > x.ts) Object.assign(x, { ts: m.ts, t: m.desc, m: m.monto, mon: accCur(m.cuenta), cuenta: m.cuenta, cat: m.cat }); }); return Object.values(o).sort((a, b) => b.n - a.n || b.ts - a.ts).slice(0, 6); },
    crudo: (id) => { const m = movs.find((x) => x.id === id); return m ? { tipo: m.tipo, m: m.monto, t: m.desc, cat: m.cat, cuenta: m.cuenta, mon: accCur(m.cuenta) } : null; },
    fmt: (v, c = "PEN") => fmt(v, c), pagaFijo: (id) => fijoDone(id, true),
    async anota({ tipo, m, t, cat, cuenta, texto, f }) { const h = puDia(), ts = f && f < h ? new Date(f + "T12:00").getTime() : Date.now(); return store.add({ ts, tipo, monto: Math.round(m * 100) / 100, desc: t, cat: cat || catOf(t, tipo), texto: texto || t, cuenta }); },
    quita: async (id) => { if (movs.some((x) => x.id === id)) await store.remove(id); },
    lee: (t) => { try { return interpret(t); } catch (e) { return null; } }, chat: (t) => { setVista("chat", true); return handle(t); },
    agenda: () => pushAgenda().map((x) => ["caja", ...x]), entra: (j) => sbJoin(j, () => {}), token: sbToken, sesion: getSb, sale: () => setSb(null), pinta: render,
  };
  const AVP = ''')
f.r('else fi += v; }\n    const tot = totalEn()','else fi += v; }\n    fo += window.parent.NIDO.cuotasMes(fijos.map((f) => f.nombre));   // las cuotas de tus deudas también se apartan\n    const tot = totalEn()')
f.r('queda = tot + hoyG - fo,','queda = tot + hoyG - fo - metas.reduce((a, g) => a + g.ahorrado, 0),')   # lo apartado para metas no se gasta
f.r('const esFijo = (m) => ','const esFijo = (m) => m.cat === "Deudas" || m.cat === "Pagos" || ')
f.r('dia, libre: dia - hoyG,','dia, libre: window.parent.NIDO.tope(dia - hoyG),')
f.r('async remove(id) { movs = ','async remove(id) { window.parent.NIDO.movQuitado(id); movs = ')
f.r('async remove(id) { await col.doc(id).delete(); },','async remove(id) { window.parent.NIDO.movQuitado(id); await col.doc(id).delete(); },')
f.r('      await store.add(next); await store.remove(m.id); closeSheet(); buzz(15);','      window.parent.NIDO.movCambia(m.id, await store.add(next)); await store.remove(m.id); closeSheet(); buzz(15);')
f.s,n=re.subn(r'(  function setVista\((\w+)[^)]*\) \{)',r'\1 window.parent.NIDO.enVista("caja", \2);',f.s);assert n==1,n
f.s,n=re.subn(r'(  function startFlow\(kind[^)]*\) \{)',r'\1 window.parent.NIDO.enVista("caja", "chat");',f.s);assert n==1,n
f.r('  function runAction(a) {','  function runAction(a) { if (window.parent.NIDO.accion(a)) { closeSheet(); return; }')
f.r('      case "avisos": return avisosSheet();','      case "avisos": return window.parent.NIDO.avisos();')
f.r('      case "apariencia": return temaSheet();','      case "sincronizar": return window.parent.NIDO.cuenta();')
f.r('["Ajustes", ["avisos", "apariencia",','["Ajustes", ["avisos",')
f.s,n=re.subn(r'Desde Yape, Plin o tu banco toca «Compartir» y elige CAJA\. También puedes subir una captura con el botón de arriba\.','Sube una captura de Yape, Plin o tu banco con el botón de arriba.',f.s);print('voucher',n)
(A/'caja/index.html').write_text(f.s,'utf8')
# ---------- Agenda
copia(F_,A/'foco');f=F(F_/'index.html')
cabeza(f,'foco');sin_sw(f)
f.r('  // ---------- reminders (tasks with a time) ----------\n','''  const NIDO = window.parent.NIDO;
'''+TAPA+'''  window.APP = {
    lista: () => !!store, vista: (v) => { if (view === v && !openList) { $("main").scrollTop = 0; return render(true); } go(v); }, saluda: () => $("hello").textContent, sync: () => [$("sync").textContent, $("sync").className], elegido: () => calSel, mas: () => $("moreBtn").click(), busca: () => $("findBtn").click(),
    estado: () => { const t = today(), m = nowMin(), E = eventsOn(t).filter((e) => !e.done && (e.e > m || e.s > m)), c = E.filter((e) => e.s <= m).pop(), e = c || E.find((x) => x.s > m), x = e && e.kind === "t" ? tasks.find((y) => y.id === e.id) : null;
      return { ahora: e ? { id: x ? x.id : "", tarea: !!(x && isTodo(x)), t: e.title, ya: !!c, txt: c ? (e.open ? `Ahora, desde las ${fromMin(e.s)}` : `Ahora, te quedan ${durTxt(e.e - m)}`) : `A las ${fromMin(e.s)}, en ${durTxt(e.s - m)}` } : null,
        hoy: tasks.filter((y) => isTodo(y) && !y.done && y.due && y.due <= t).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : (a.time || "99") < (b.time || "99") ? -1 : 1)).map((y) => ({ id: y.id, t: y.title, tarde: y.due < t, h: y.time || "" })), hechas: tasks.filter((y) => y.done && y.due === t).length,
        min: m, linea: eventsOn(t).map((e) => { const y = e.kind === "t" ? tasks.find((z) => z.id === e.id) : null; return { id: e.id || "", t: e.title, s: e.s, e: e.e, open: !!e.open, done: !!(e.done || (y && y.done)), tarea: !!(y && (isTodo(y) || y.done)) }; }),
        habitos: habits.map((h) => ({ id: h.id, n: h.name, e: h.emoji || "✓", ok: !!(h.log || {})[t] })), dia: t }; },
    dia(d) {
      const t = today(), cae = (x) => { if (x.done || !x.rep || !x.due || x.due >= d || d < t) return false; let y = x.due, g = 0; while (y && y < d && g++ < 400) y = nextDue(y, x.rep, x.rday); return y === d; };
      const rp = tasks.filter(cae), L = eventsOn(d).map((e) => { const y = e.kind === "t" ? tasks.find((z) => z.id === e.id) : null; return { id: e.id || "", t: e.title, s: e.s, e: e.e, open: !!e.open, done: !!(e.done || (y && y.done)), tarea: !!(y && (isTodo(y) || y.done)), m: y ? y.monto || 0 : 0, mon: y ? y.moneda : "" }; });
      const ot = (x, r) => ({ id: x.id, t: x.title, h: x.time || "", done: x.done, rep: r, m: x.monto || 0, mon: x.moneda || "PEN" });
      return { linea: L, tareas: [...tasks.filter((x) => x.due === d && !x.time).map((x) => ot(x, false)), ...rp.map((x) => ot(x, true))], fechas: typeof diasOn === "function" ? diasOn(d).map((x) => x.title) : [] };
    },
    conMonto: () => tasks.filter((x) => x.monto && !x.done && x.due).map((x) => ({ id: x.id, t: x.title, f: x.due, m: x.monto, mon: x.moneda || "PEN" })),
    resumen: () => ({ pend: tasks.filter((x) => !x.done).length, listas: lists.length, habs: habits.length, fechas: dias.length }), abiertas: () => new Set(tasks.filter((x) => !x.done).map((x) => x.id)),
    busca: (q) => tasks.filter((x) => q.every((w) => NIDO.norma(x.title).includes(w))).sort((a, b) => a.done - b.done).slice(0, 12).map((x) => ({ id: x.id, t: x.title, done: x.done, f: x.due || "" })),
    aparta: async (title, monto, due, time) => { const id = uid("t"); await store.setTask({ id, title: cap1(title), kind: monto ? "pago" : "", list: null, monto: monto || null, moneda: "PEN", due: due || null, time: (due && time) || null, end: null, place: "", remind: time ? 10 : monto ? 1440 : 0, prio: false, rep: "", notes: "", sub: [], done: false, created: Date.now() }); return id; },
    hecha: async (id) => { await toggleTask(id); document.querySelectorAll(".toast").forEach((t) => t.remove()); }, habito: (id, d) => toggleHabit(id, d || today()),
    hechasEl: (d) => tasks.filter((y) => y.done && (y.doneAt ? ymd(new Date(y.doneAt)) : y.due) === d).length,
    minutos: () => focusLog[today()] || 0,
    listas: () => { const t = (l) => tasks.filter((x) => !x.done && isTodo(x) && (l ? x.list === l : !listOf(x.list))).sort((a, b) => ((a.due || "9") < (b.due || "9") ? -1 : 1)).map((x) => ({ id: x.id, t: x.title, f: x.due || "", h: x.time || "" })), s = t(""); return [...lists.map((l) => ({ id: l.id, n: l.name, L: t(l.id) })), ...(s.length ? [{ id: "-", n: "Sin lista", L: s }] : [])]; },
    async agrega(id, t) { const v = view, o = openList; view = "listas"; openList = id === "-" ? null : id; try { await quickAdd(t); } finally { view = v; openList = o; render(true); } document.querySelectorAll(".toast").forEach((x) => x.remove()); },
    fechas: () => upcomingDias(99).map((x) => ({ id: x.id, t: x.title, on: x.on, d: daysTo(x.on), k: (KIND[x.kind] || KIND.otro)[1] })), listaHoja: (id) => listSheet(id), fechaHoja: (id) => { view = "fechas"; diaSheet(id); },
    async agendar(L) { const antes = []; for (const y of L) { const x = tasks.find((z) => z.id === y.id); if (!x) continue; antes.push({ id: x.id, f: x.due || "", h: x.time || "", r: x.remind ?? 0 }); await store.setTask({ ...x, due: y.f || null, time: y.h || null, remind: y.r ?? (y.h ? 10 : 0) }); } render(true); return antes; },
    todas: () => tasks.filter((x) => !x.done).sort((a, b) => ((a.due || "9") + (a.time || "99") < (b.due || "9") + (b.time || "99") ? -1 : 1)).map((x) => ({ id: x.id, t: x.title, f: x.due || "", h: x.time || "", m: x.monto || 0, mon: x.moneda || "PEN", lista: (listOf(x.list) || {}).name || "" })), habitos: () => habits.map((h) => ({ id: h.id, n: h.name, e: h.emoji || "✓", log: h.log || {}, racha: streak(h) })), foco: (id) => { if (!timer.running) { timer.task = id || null; saveTimer(); } focusSheet(); }, abre: (id) => { const b = document.createElement("button"); b.dataset.edit = id; b.hidden = true; $("main").append(b); b.click(); b.remove(); },
    lee: (t) => parseQuick(t, null), anota: async (t) => { const v = view; view = "hoy"; try { await quickAdd(t); } finally { view = v; render(true); } },
    nueva: { tarea: () => { $("qaIn").focus(); }, recordatorio: () => avisoSheet(), evento: (d) => eventSheet({ due: d || today() }), lista: () => listSheet(null), habito: (id) => habitSheet(id || null), fecha: () => diaSheet(null) },
    agenda: () => pushAgenda().map((x) => ["foco", ...x]), sesion: getSb, sale: () => setSb(null),
    async entra(j) {
      sbKeep(j); let ok = false;
      for (let i = 0; i < 5 && !ok; i++) { const r = await sbLatest(), { next, added } = addLocal(r.docs); if (!r.none && !added) { ok = true; break; } ok = await sbPut(r, { app: SB_APP, w: rid(), docs: r.none ? { ...allDocs(), ...next } : next }); }
      if (!ok) { setSb(null); throw new Error("ocupado"); } localStorage.removeItem("foco-sync-cache");
    },
  };
  /* Una tarea con precio, al hacerse, también sale de tu cuenta. */
  { const de = toggleTask; toggleTask = async (id, el) => { const a = tasks.find((x) => x.id === id), era = a && a.done; await de(id, el); const x = tasks.find((y) => y.id === id); if (a && a.monto && !era && x && x.done) NIDO.tareaPagada({ id, t: a.title, m: a.monto, mon: a.moneda || "PEN" }); }; }
  // ---------- reminders (tasks with a time) ----------
''')
f.r('    renderTabs(); preview();\n','    renderTabs(); preview(); window.parent.NIDO.vistaFoco(view);\n')
f.r('const R = porRecordar(), t = today();','const t = today(), R = porRecordar().filter((x) => !x.monto || x.due <= t);   /* lo que cuesta plata sale en Hoy recién ese día */')
f.r('url(letra/manrope.woff2)','url(../letra/space-grotesk.woff2)');f.r('url(letra/space-grotesk.woff2)','url(../letra/space-grotesk.woff2)')
for a,b in {'#e3ad4f':'#b3b1ff','#7eaee0':'#a3a1ff','#a6b5d0':'#c6cfec','#04101d':'#070a16','#0f2138':'#171b39','#162d4a':'#272a58','#1d395c':'#363a76','#0a1728':'#131530','#102138':'#1f2149','#6f80a2':'#a3aed6','#eef3fb':'#ffffff','#abd0f3':'#d9d8ff','227 173 79':'179 177 255','126 174 224':'163 161 255'}.items():f.s=f.s.replace(a,b)
f.r('<span>FOCO</span>','<span>NIDO</span>')
for x in ('Deja que FOCO','Instalar FOCO','dentro de FOCO','con FOCO abierta'):f.s=f.s.replace(x,x.replace('FOCO','NIDO'))
f.s=re.sub(r'\bFOCO (esté cerrada|abierta|esté abierta|cerrada)',r'NIDO \1',f.s)
f.r('  async function setReminders(on) {\n','  async function setReminders(on) {\n    return window.parent.NIDO.avisos();\n')
f.s=re.sub(r'<link rel="preload" href="letra/[^>]*>\n?','',f.s);(A/'foco/index.html').write_text(f.s,'utf8');shutil.rmtree(A/'foco/letra')
# ---------- Deudas
copia(K,A/'credi');f=F(K/'index.html')
f.s=re.sub(r'<style>.*?</style>',lambda m:noche(m[0]),f.s,flags=re.S);cabeza(f,'credi')
(A/'credi/index.html').write_text(f.s,'utf8')
s=noche((K/'estilo.css').read_text('utf8'));s=re.sub(r'url\((["\']?)letra/[\w-]+\.woff2\1\)','url(../letra/space-grotesk.woff2)',s);(A/'credi/estilo.css').write_text(s,'utf8')
s=(K/'app.js').read_text('utf8');a="if ('serviceWorker' in navigator && location.protocol.startsWith('http'))";assert s.count(a)==1;assert s.rstrip().endswith('}');s=s.rstrip()[:-1]+(A/'credi.js').read_text('utf8')+'}\n'
(A/'credi/app.js').write_text(re.sub(r'elige: \(m, o\) => new Promise\(','elige: () => Promise.resolve("juntar"), elige0: (m, o) => new Promise(',s.replace(a,'if (false)')),'utf8')
sys.path.insert(0,str(A));sys.dont_write_bytecode=True;import paleta;paleta.todo()
print('NIDO armado')
